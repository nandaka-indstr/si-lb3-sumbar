"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSesi } from "@/lib/auth";
import { TIPE_PENGHASIL } from "@/lib/domain/konstanta";
import { JENIS_KEGIATAN } from "@/lib/domain/sertifikasi";
import { catatPercobaan, ipKlien, terlaluBanyak } from "@/lib/server/batasPercobaan";
import { masukkanSesi } from "@/lib/server/sesiCookie";
import { notifDlh } from "@/lib/server/notif";
import { simpanUpload } from "@/lib/server/upload";
import { bacaSertifikasi, keDataSertifikasi } from "@/lib/server/sertifikasiForm";
import { pesanError, type HasilAksi } from "@/lib/utils";

const BATAS = { latMin: -3.6, latMax: 1.0, lngMin: 98.5, lngMax: 102.0 };

const skemaUmum = z
  .object({
    peran: z.enum(["PENGHASIL", "PENGELOLA"], { message: "Pilih jenis akun" }),
    nama: z.string().trim().min(3, "Nama instansi/perusahaan minimal 3 karakter").max(120, "Nama terlalu panjang"),
    alamat: z.string().trim().min(10, "Alamat minimal 10 karakter").max(250, "Alamat terlalu panjang"),
    wilayahId: z.coerce.number({ message: "Kabupaten/kota wajib dipilih" }).int().positive("Kabupaten/kota wajib dipilih"),
    lat: z.coerce.number({ message: "Titik lokasi wajib dipilih di peta" }).min(BATAS.latMin, "Titik lokasi harus di Sumatera Barat").max(BATAS.latMax, "Titik lokasi harus di Sumatera Barat"),
    lng: z.coerce.number({ message: "Titik lokasi wajib dipilih di peta" }).min(BATAS.lngMin, "Titik lokasi harus di Sumatera Barat").max(BATAS.lngMax, "Titik lokasi harus di Sumatera Barat"),
    penanggungJawab: z.string().trim().min(3, "Nama penanggung jawab minimal 3 karakter").max(80),
    telepon: z
      .string()
      .transform((s) => s.replace(/[\s.-]/g, ""))
      .pipe(z.string().regex(/^(\+62|62|0)[2-9]\d{6,12}$/, "Nomor telepon tidak valid (contoh: 081234567890)")),
    email: z.string().trim().toLowerCase().max(120).email("Format email tidak valid"),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter")
      .max(72, "Kata sandi maksimal 72 karakter")
      .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf")
      .regex(/\d/, "Kata sandi harus mengandung angka"),
    konfirmasi: z.string(),
    setuju: z.literal("ya", { message: "Centang pernyataan kebenaran data" }),
  })
  .refine((d) => d.password === d.konfirmasi, { message: "Konfirmasi kata sandi tidak sama", path: ["konfirmasi"] });

const skemaPenghasil = z.object({
  tipe: z.enum(TIPE_PENGHASIL, { message: "Jenis instansi/usaha wajib dipilih" }),
  sektor: z.string().trim().max(80).optional(),
});
const skemaPengelola = z.object({
  jenisKegiatan: z.array(z.enum(JENIS_KEGIATAN)).min(1, "Pilih minimal satu jenis kegiatan"),
});

const kosong = (v: FormDataEntryValue | null) => (v === null ? "" : v);

export async function daftarAction(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  let tujuan = "/";
  try {
    if (await getSesi()) return { ok: false, pesan: "Anda sudah masuk. Keluar dulu untuk mendaftarkan akun lain." };
    const ip = await ipKlien();
    if (await terlaluBanyak([{ kunci: `daftar:ip:${ip}`, maks: 5 }], 60)) return { ok: false, pesan: "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi dalam 1 jam." };

    const u = skemaUmum.safeParse({
      peran: kosong(fd.get("peran")),
      nama: kosong(fd.get("nama")),
      alamat: kosong(fd.get("alamat")),
      wilayahId: kosong(fd.get("wilayahId")),
      lat: fd.get("lat") || undefined,
      lng: fd.get("lng") || undefined,
      penanggungJawab: kosong(fd.get("penanggungJawab")),
      telepon: kosong(fd.get("telepon")),
      email: kosong(fd.get("email")),
      password: kosong(fd.get("password")),
      konfirmasi: kosong(fd.get("konfirmasi")),
      setuju: fd.get("setuju") ?? "",
    });
    const pesan: string[] = u.success ? [] : u.error.issues.map((i) => i.message);
    const peran = fd.get("peran");
    const ph = peran === "PENGHASIL" ? skemaPenghasil.safeParse({ tipe: kosong(fd.get("tipe")), sektor: (fd.get("sektor") as string) || undefined }) : null;
    const pg = peran === "PENGELOLA" ? skemaPengelola.safeParse({ jenisKegiatan: fd.getAll("jenisKegiatan").map(String) }) : null;
    const sert = peran === "PENGELOLA" ? bacaSertifikasi(fd, "sert_") : null;
    if (ph && !ph.success) pesan.push(...ph.error.issues.map((i) => i.message));
    if (pg && !pg.success) pesan.push(...pg.error.issues.map((i) => i.message));
    if (sert && !sert.success) pesan.push(...sert.error.issues.map((i) => `Sertifikasi: ${i.message}`));
    const dokumen = fd.get("sert_dokumen") as File | null;
    if (peran === "PENGELOLA" && (!dokumen || typeof dokumen === "string" || dokumen.size === 0)) pesan.push("Sertifikasi: dokumen pendukung wajib diunggah");
    if (pesan.length || !u.success) return { ok: false, pesan: [...new Set(pesan)].join("\n") };

    const d = u.data;
    if (!(await prisma.wilayah.findUnique({ where: { id: d.wilayahId } }))) return { ok: false, pesan: "Kabupaten/kota tidak dikenal" };
    if (await prisma.user.findUnique({ where: { email: d.email } })) return { ok: false, pesan: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." };

    await catatPercobaan([`daftar:ip:${ip}`]);
    const passwordHash = await bcrypt.hash(d.password, 10);
    const dok = d.peran === "PENGELOLA" ? await simpanUpload(dokumen, "sert-daftar") : null;

    const user = await prisma.$transaction(async (tx) => {
      if (d.peran === "PENGHASIL") {
        const org = await tx.penghasil.create({
          data: { nama: d.nama, tipe: ph!.data!.tipe, sektor: ph!.data!.sektor ?? "", alamat: d.alamat, wilayahId: d.wilayahId, lat: d.lat, lng: d.lng, kontak: d.telepon, penanggungJawab: d.penanggungJawab },
        });
        return tx.user.create({ data: { nama: d.penanggungJawab, email: d.email, passwordHash, peran: "PENGHASIL", penghasilId: org.id } });
      }
      const org = await tx.pengelola.create({
        data: {
          nama: d.nama,
          alamat: d.alamat,
          wilayahId: d.wilayahId,
          lat: d.lat,
          lng: d.lng,
          kontak: d.telepon,
          penanggungJawab: d.penanggungJawab,
          jenisKegiatan: JSON.stringify(pg!.data!.jenisKegiatan),
          sertifikasi: { create: { ...keDataSertifikasi(sert!.data!), status: "MENUNGGU", dokumenUrl: dok?.url ?? null, dokumenNama: dok?.nama ?? null } },
        },
      });
      return tx.user.create({ data: { nama: d.penanggungJawab, email: d.email, passwordHash, peran: "PENGELOLA", pengelolaId: org.id } });
    });

    if (d.peran === "PENGELOLA") {
      await notifDlh({ tipe: "SERTIFIKASI", judul: "Pengelola baru mendaftar", pesan: `${d.nama} mendaftar dan mengajukan sertifikasi ${sert!.data!.nomor}. Mohon diperiksa.`, link: "/dlh/sertifikasi" });
    }
    await masukkanSesi({ userId: user.id, peran: user.peran as "PENGHASIL" | "PENGELOLA", nama: user.nama, penghasilId: user.penghasilId, pengelolaId: user.pengelolaId });
    tujuan = d.peran === "PENGHASIL" ? "/penghasil?selamat=1" : "/pengelola/sertifikasi";
  } catch (e) {
    const msg = pesanError(e);
    if (/Unique constraint/i.test(msg)) return { ok: false, pesan: "Email sudah terdaftar." };
    return { ok: false, pesan: msg };
  }
  redirect(tujuan);
}
