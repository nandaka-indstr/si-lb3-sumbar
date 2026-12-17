"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { denganPesan } from "@/components/Flash";
import { prisma } from "@/lib/db";
import { sesiAksi } from "@/lib/auth";
import { validasiTransisi, validasiTransisiManifes } from "@/lib/domain/statusPermintaan";
import { perluNotifSelisihPenjemputan, selisihPersen } from "@/lib/domain/verifikasi";
import { buatRuteSimulasi, durasiRencanaMenit } from "@/lib/domain/simulasiGps";
import { haversineKm } from "@/lib/domain/geo";
import { AMBANG_TERLAMBAT_MENIT } from "@/config/regulasi";
import { JENIS_DOKUMEN, JENIS_KENDARAAN, JENIS_PERSONEL, KONDISI_KEMASAN, STATUS_KENDARAAN } from "@/lib/domain/konstanta";
import { notifDlh, notifPengelola, notifPenghasil } from "@/lib/server/notif";
import { nomorManifesBaru } from "@/lib/server/kode";
import { manifesDariToken, tokenBaru } from "@/lib/server/qr";
import { saranPenugasan, validasiPenugasanDb } from "@/lib/server/penugasan";
import { hitungRuteHari } from "@/lib/server/rute";
import { simpanUpload } from "@/lib/server/upload";
import { kodeTidakTercakup } from "@/lib/domain/sertifikasi";
import { awalHari, dariHariKey, hariKey } from "@/lib/waktu";
import { berat, jam, persen, tanggal, tanggalWaktu } from "@/lib/format";
import { pesanError, type HasilAksi } from "@/lib/utils";

const err = (e: unknown): HasilAksi => ({ ok: false, pesan: pesanError(e) });
const zodPesan = (e: z.ZodError) => e.issues.map((i) => i.message).join("\n");

async function permintaanMilik(pengelolaId: number, id: number) {
  const p = await prisma.permintaan.findFirst({ where: { id, pengelolaId }, include: { penghasil: true, pengelola: true, items: true, manifes: true, penugasan: { include: { kendaraan: true } } } });
  if (!p) throw new Error("Permintaan tidak ditemukan");
  return p;
}

function tambahRiwayat(riwayat: string, status: string, oleh: string) {
  const r = JSON.parse(riwayat) as unknown[];
  r.push({ status, waktu: new Date(), oleh });
  return JSON.stringify(r);
}

// ---------------- K1: terima / tolak ----------------
export async function terimaPermintaan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const p = await permintaanMilik(s.pengelolaId!, Number(fd.get("id")));
    validasiTransisi(p.status, "DITERIMA", "PENGELOLA");
    const [sert, jenis] = await Promise.all([
      prisma.sertifikasi.findMany({ where: { pengelolaId: s.pengelolaId! } }),
      prisma.jenisLimbah.findMany({ where: { id: { in: p.items.map((i) => i.jenisLimbahId) } }, select: { kode: true } }),
    ]);
    const takTercakup = kodeTidakTercakup(jenis.map((j) => j.kode), sert);
    if (takTercakup.length) return { ok: false, pesan: `Tidak bisa menerima: sertifikasi aktif Anda tidak mencakup ${takTercakup.join(", ")}. Perbarui sertifikasi di menu Sertifikasi atau tolak permintaan ini.` };
    const nomor = await nomorManifesBaru();
    await prisma.$transaction([
      prisma.permintaan.update({ where: { id: p.id }, data: { status: "DITERIMA", diterimaAt: new Date() } }),
      prisma.manifes.create({ data: { nomor, permintaanId: p.id, qrToken: tokenBaru(), status: "DRAFT", riwayat: JSON.stringify([{ status: "DRAFT", waktu: new Date(), oleh: p.pengelola.nama }]) } }),
    ]);
    await notifPenghasil(p.penghasilId, {
      tipe: "STATUS_DOKUMEN",
      judul: "Permintaan diterima pengelola",
      pesan: `${p.pengelola.nama} menerima ${p.kode}. Manifes ${nomor} dibuat (DRAFT); jadwal penjemputan segera ditetapkan.`,
      link: `/penghasil/permintaan/${p.id}`,
    });
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Permintaan diterima. Manifes ${nomor} (DRAFT) terbentuk.` };
  } catch (e) {
    return err(e);
  }
}

export async function tolakPermintaan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const alasan = String(fd.get("alasan") ?? "").trim();
    if (alasan.length < 5) return { ok: false, pesan: "Alasan penolakan wajib diisi (minimal 5 karakter)" };
    const p = await permintaanMilik(s.pengelolaId!, Number(fd.get("id")));
    validasiTransisi(p.status, "DITOLAK", "PENGELOLA");
    await prisma.$transaction([
      prisma.permintaan.update({ where: { id: p.id }, data: { status: "DITOLAK", ditolakAt: new Date(), alasanTolak: alasan } }),
      prisma.stokTPS.updateMany({ where: { id: { in: p.items.map((i) => i.stokTpsId).filter((x): x is number => !!x) } }, data: { status: "TERSIMPAN" } }),
    ]);
    await notifPenghasil(p.penghasilId, { tipe: "STATUS_DOKUMEN", judul: "Permintaan ditolak", pesan: `${p.pengelola.nama} menolak ${p.kode}. Alasan: ${alasan}. Stok dikembalikan ke TPS.`, link: `/penghasil/permintaan/${p.id}` });
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Permintaan ditolak." };
  } catch (e) {
    return err(e);
  }
}

// ---------------- K4: penjadwalan ----------------
export async function saranOtomatis(permintaanId: number, tanggalKey: string) {
  try {
    const s = await sesiAksi("PENGELOLA");
    await permintaanMilik(s.pengelolaId!, permintaanId);
    return await saranPenugasan(s.pengelolaId!, permintaanId, dariHariKey(tanggalKey));
  } catch (e) {
    return { ok: false as const, pesan: pesanError(e) };
  }
}

const skemaJadwal = z.object({
  id: z.coerce.number().int().positive(),
  kendaraanId: z.coerce.number({ message: "Pilih kendaraan" }).int().positive("Pilih kendaraan"),
  pengemudiId: z.coerce.number({ message: "Pilih pengemudi" }).int().positive("Pilih pengemudi"),
  petugasId: z.coerce.number({ message: "Pilih petugas" }).int().positive("Pilih petugas"),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal jemput wajib diisi"),
  jamEta: z.string().regex(/^\d{2}:\d{2}$/, "Jam perkiraan jemput tidak valid"),
});

export async function jadwalkanPermintaan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const v = skemaJadwal.safeParse(Object.fromEntries(fd.entries()));
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const d = v.data;
    const p = await permintaanMilik(s.pengelolaId!, d.id);
    validasiTransisi(p.status, "DIJADWALKAN", "PENGELOLA");
    const tgl = dariHariKey(d.tanggal);
    if (tgl < awalHari(new Date())) return { ok: false, pesan: "Tanggal jemput tidak boleh sebelum hari ini" };
    const errs = await validasiPenugasanDb({ pengelolaId: s.pengelolaId!, permintaanId: p.id, kendaraanId: d.kendaraanId, pengemudiId: d.pengemudiId, petugasId: d.petugasId, tanggal: tgl });
    if (errs.length) return { ok: false, pesan: "Penugasan tidak valid:\n• " + errs.join("\n• ") };
    const eta = new Date(`${d.tanggal}T${d.jamEta}:00+07:00`);
    const data = { kendaraanId: d.kendaraanId, pengemudiId: d.pengemudiId, petugasId: d.petugasId, tanggalJemput: tgl, etaJemput: eta };
    await prisma.$transaction([
      prisma.penugasan.upsert({ where: { permintaanId: p.id }, create: { permintaanId: p.id, ...data }, update: { ...data, urutanRute: null } }),
      prisma.permintaan.update({ where: { id: p.id }, data: { status: "DIJADWALKAN", dijadwalkanAt: p.dijadwalkanAt ?? new Date() } }),
    ]);
    const k = await prisma.kendaraan.findUniqueOrThrow({ where: { id: d.kendaraanId } });
    await notifPenghasil(p.penghasilId, {
      tipe: "JADWAL_PENJEMPUTAN",
      judul: p.status === "DIJADWALKAN" ? "Jadwal penjemputan diubah" : "Penjemputan dijadwalkan",
      pesan: `${p.kode} dijemput ${tanggal(tgl)} sekitar ${jam(eta)} WIB dengan ${k.nopol}. Siapkan QR serah terima di halaman detail permintaan.`,
      link: `/penghasil/permintaan/${p.id}`,
    });
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Dijadwalkan ${tanggal(tgl)} ${jam(eta)} WIB dengan ${k.nopol}.` };
  } catch (e) {
    return err(e);
  }
}

// ---------------- Optimasi rute ----------------
export async function terapkanRute(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const tanggalKey = String(fd.get("tanggal") ?? "");
    const tgl = dariHariKey(tanggalKey);
    const { hasil, permintaan } = await hitungRuteHari(s.pengelolaId!, tgl);
    const catatan: string[] = [];
    let diterapkan = 0;
    for (const r of hasil.rute) {
      for (const t of r.urutan) {
        const p = permintaan.find((x) => x.id === t.id)!;
        if (p.penugasan) {
          await prisma.penugasan.update({ where: { id: p.penugasan.id }, data: { urutanRute: t.urutan, etaJemput: t.eta, kendaraanId: r.kendaraanId } });
          diterapkan++;
        } else {
          const saran = await saranPenugasan(s.pengelolaId!, p.id, tgl, r.kendaraanId);
          if (!saran.ok) {
            catatan.push(`${p.kode}: ${saran.pesan}`);
            continue;
          }
          await prisma.$transaction([
            prisma.penugasan.create({ data: { permintaanId: p.id, kendaraanId: r.kendaraanId, pengemudiId: saran.pengemudiId, petugasId: saran.petugasId, tanggalJemput: tgl, urutanRute: t.urutan, etaJemput: t.eta } }),
            prisma.permintaan.update({ where: { id: p.id }, data: { status: "DIJADWALKAN", dijadwalkanAt: new Date() } }),
          ]);
          diterapkan++;
        }
        await notifPenghasil(p.penghasilId, {
          tipe: "JADWAL_PENJEMPUTAN",
          judul: "Jadwal penjemputan ditetapkan",
          pesan: `${p.kode}: urutan #${t.urutan}, ETA ${tanggalWaktu(t.eta)} (hasil optimasi rute).`,
          link: `/penghasil/permintaan/${p.id}`,
        });
      }
    }
    for (const x of hasil.takTeralokasi) catatan.push(`${permintaan.find((p) => p.id === x.titik.id)?.kode}: ${x.alasan}`);
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Rute diterapkan untuk ${diterapkan} titik jemput (hemat ${hasil.ringkasan.hematKm} km / ${persen(hasil.ringkasan.hematPersen)}).${catatan.length ? "\nCatatan:\n• " + catatan.join("\n• ") : ""}` };
  } catch (e) {
    return err(e);
  }
}

// ---------------- K2: scan QR #1 & mulai perjalanan ----------------
const skemaJemput = z.object({
  token: z.string().min(5),
  beratTerukurKg: z.coerce.number({ message: "Berat timbang wajib angka" }).positive("Berat timbang harus > 0"),
  jumlahKemasan: z.coerce.number().int().min(1, "Jumlah kemasan minimal 1"),
  kondisiKemasan: z.enum(KONDISI_KEMASAN, { message: "Kondisi kemasan wajib dipilih" }),
  catatan: z.string().trim().max(300).optional(),
});

export async function konfirmasiPenjemputan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const v = skemaJemput.safeParse({ token: fd.get("token"), beratTerukurKg: fd.get("beratTerukurKg"), jumlahKemasan: fd.get("jumlahKemasan"), kondisiKemasan: fd.get("kondisiKemasan"), catatan: (fd.get("catatan") as string) || undefined });
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const hasilToken = await manifesDariToken(v.data.token);
    if ("error" in hasilToken) return { ok: false, pesan: hasilToken.error ?? "Token tidak valid" };
    const p = await prisma.permintaan.findUnique({ where: { id: hasilToken.manifes.permintaanId }, include: { penghasil: true, pengelola: true, items: true, penugasan: true, manifes: true } });
    if (!p) return { ok: false, pesan: "Permintaan tidak ditemukan" };
    if (p.pengelolaId !== s.pengelolaId) return { ok: false, pesan: "QR ini bukan untuk order perusahaan Anda." };
    if (p.status !== "DIJADWALKAN") return { ok: false, pesan: `Scan #1 hanya untuk order berstatus DIJADWALKAN (status saat ini: ${p.status}).` };
    validasiTransisi(p.status, "DIJEMPUT", "PENGELOLA");
    validasiTransisiManifes(p.manifes!.status, "MENUNGGU_PERSETUJUAN_PENGIRIM", "PENGELOLA");
    const foto = await simpanUpload(fd.get("foto") as File | null, `jemput-${p.kode}`);
    const now = new Date();
    const terlambat = (p.penugasan?.etaJemput && now.getTime() > p.penugasan.etaJemput.getTime() + AMBANG_TERLAMBAT_MENIT * 60_000) || (p.penugasan ? hariKey(now) > hariKey(p.penugasan.tanggalJemput) : false);
    const diminta = p.items.reduce((a, i) => a + i.beratKgDiminta, 0);
    await prisma.$transaction([
      prisma.serahTerima.create({ data: { permintaanId: p.id, tahap: "PENJEMPUTAN", olehUserId: s.userId, waktu: now, beratTerukurKg: v.data.beratTerukurKg, jumlahKemasan: v.data.jumlahKemasan, kondisiKemasan: v.data.kondisiKemasan, catatan: v.data.catatan, fotoUrl: foto?.url } }),
      prisma.permintaan.update({ where: { id: p.id }, data: { status: "DIJEMPUT", dijemputAt: now, terlambat: !!terlambat } }),
      prisma.manifes.update({ where: { id: p.manifes!.id }, data: { status: "MENUNGGU_PERSETUJUAN_PENGIRIM", riwayat: tambahRiwayat(p.manifes!.riwayat, "MENUNGGU_PERSETUJUAN_PENGIRIM", p.pengelola.nama) } }),
      prisma.stokTPS.updateMany({ where: { id: { in: p.items.map((i) => i.stokTpsId).filter((x): x is number => !!x) } }, data: { status: "DISERAHKAN" } }),
    ]);
    await notifPenghasil(p.penghasilId, {
      tipe: "STATUS_DOKUMEN",
      judul: "Manifes menunggu persetujuan Anda",
      pesan: `Limbah ${p.kode} telah dimuat (timbang ${berat(v.data.beratTerukurKg)}). Setujui manifes ${p.manifes!.nomor} agar kendaraan dapat berangkat.`,
      link: `/penghasil/permintaan/${p.id}`,
    });
    let pesanTambahan = "";
    if (perluNotifSelisihPenjemputan(diminta, v.data.beratTerukurKg)) {
      const sel = selisihPersen(diminta, v.data.beratTerukurKg);
      const d = { tipe: "KETIDAKSESUAIAN_DATA" as const, judul: "Selisih berat saat penjemputan", pesan: `${p.kode}: berat timbang ${berat(v.data.beratTerukurKg)} vs permintaan ${berat(diminta)} (selisih ${persen(sel)}, toleransi ±5%).` };
      await notifPenghasil(p.penghasilId, { ...d, link: `/penghasil/permintaan/${p.id}` });
      await notifPengelola(p.pengelolaId, { ...d, link: `/pengelola/order/${p.id}` });
      pesanTambahan = `\nSelisih berat ${persen(sel)} > 5%: notifikasi ketidaksesuaian dikirim ke penghasil & pengelola.`;
    }
    revalidatePath("/", "layout");
    redirect(denganPesan(`/pengelola/order/${p.id}`, `Serah terima #1 tercatat. Status ${p.kode}: DIJEMPUT, manifes menunggu persetujuan pengirim.${pesanTambahan}`));
  } catch (e) {
    return err(e);
  }
}

export async function mulaiPerjalanan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const p = await permintaanMilik(s.pengelolaId!, Number(fd.get("id")));
    if (p.manifes?.status !== "DISETUJUI_PENGIRIM") return { ok: false, pesan: "Manifes belum disetujui pengirim." };
    validasiTransisi(p.status, "DALAM_PERJALANAN", "PENGELOLA");
    if (!p.penugasan) return { ok: false, pesan: "Order belum memiliki penugasan kendaraan" };
    const fasilitas = await prisma.fasilitas.findMany();
    const fas = fasilitas.reduce((b, f) => (haversineKm(p.penghasil, f) < haversineKm(p.penghasil, b) ? f : b), fasilitas[0]);
    const rute = buatRuteSimulasi([p.penghasil, fas]);
    const now = new Date();
    const skenarioTerlambat = fd.get("skenarioTerlambat") === "on";
    await prisma.$transaction(async (tx) => {
      const pj = await tx.perjalanan.create({
        data: { kendaraanId: p.penugasan!.kendaraanId, fasilitasId: fas.id, rute: JSON.stringify(rute), waktuBerangkat: now, durasiRencanaMenit: durasiRencanaMenit(p.penghasil, fas), skenarioTerlambat, status: "BERJALAN" },
      });
      await tx.logTracking.create({ data: { perjalananId: pj.id, lat: rute[0][0], lng: rute[0][1], waktu: now, keterangan: "Berangkat dari lokasi penghasil" } });
      await tx.permintaan.update({ where: { id: p.id }, data: { status: "DALAM_PERJALANAN", berangkatAt: now, perjalananId: pj.id } });
      await tx.manifes.update({ where: { id: p.manifes!.id }, data: { fasilitasId: fas.id } });
      await tx.kendaraan.update({ where: { id: p.penugasan!.kendaraanId }, data: { status: "DALAM_PERJALANAN" } });
    });
    const d = { tipe: "STATUS_DOKUMEN" as const, judul: "Limbah dalam perjalanan", pesan: `${p.kode} (${p.penugasan.kendaraan.nopol}) berangkat menuju ${fas.nama}.` };
    await notifPenghasil(p.penghasilId, { ...d, link: `/penghasil/permintaan/${p.id}` });
    await notifDlh({ ...d, judul: "Kendaraan menuju fasilitas", link: "/dlh/verifikasi" });
    revalidatePath("/", "layout");
    return { ok: true, pesan: `Perjalanan dimulai menuju ${fas.nama}${skenarioTerlambat ? " (skenario terlambat aktif)" : ""}.` };
  } catch (e) {
    return err(e);
  }
}

// ---------------- K6: personel & dokumen ----------------
const skemaPersonel = z.object({
  id: z.coerce.number().int().optional(),
  nama: z.string().trim().min(3, "Nama minimal 3 karakter"),
  nik: z.string().trim().regex(/^\d{16}$/, "NIK harus 16 digit angka"),
  jenis: z.enum(JENIS_PERSONEL, { message: "Jenis personel tidak valid" }),
  noHp: z.string().trim().regex(/^08\d{8,12}$/, "No. HP harus diawali 08 (10–14 digit)"),
  aktif: z.boolean(),
});

export async function simpanPersonel(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const v = skemaPersonel.safeParse({ id: fd.get("id") || undefined, nama: fd.get("nama"), nik: fd.get("nik"), jenis: fd.get("jenis"), noHp: fd.get("noHp"), aktif: fd.get("aktif") !== "off" && fd.get("aktif") !== null });
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const { id, ...data } = v.data;
    if (id) {
      const ada = await prisma.personel.findFirst({ where: { id, pengelolaId: s.pengelolaId! } });
      if (!ada) return { ok: false, pesan: "Personel tidak ditemukan" };
      await prisma.personel.update({ where: { id }, data });
    } else {
      const baru = await prisma.personel.create({ data: { ...data, pengelolaId: s.pengelolaId! } });
      revalidatePath("/pengelola", "layout");
      return { ok: true, pesan: "Personel ditambahkan. Lengkapi dokumen kompetensinya.", redirect: `/pengelola/personel/${baru.id}` };
    }
    revalidatePath("/pengelola", "layout");
    return { ok: true, pesan: "Data personel disimpan." };
  } catch (e) {
    return err(e);
  }
}

export async function tambahDokumen(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const v = z
      .object({
        personelId: z.coerce.number().int().positive(),
        jenis: z.enum(JENIS_DOKUMEN, { message: "Jenis dokumen tidak valid" }),
        nomor: z.string().trim().min(3, "Nomor dokumen minimal 3 karakter"),
        berlakuSampai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal berlaku wajib diisi"),
      })
      .safeParse(Object.fromEntries([...fd.entries()].filter(([k]) => k !== "file")));
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const per = await prisma.personel.findFirst({ where: { id: v.data.personelId, pengelolaId: s.pengelolaId! } });
    if (!per) return { ok: false, pesan: "Personel tidak ditemukan" };
    const file = await simpanUpload(fd.get("file") as File | null, `dok-${per.id}`);
    await prisma.dokumenKompetensi.create({ data: { personelId: per.id, jenis: v.data.jenis, nomor: v.data.nomor, berlakuSampai: new Date(`${v.data.berlakuSampai}T23:59:59+07:00`), fileUrl: file?.url } });
    revalidatePath("/pengelola", "layout");
    return { ok: true, pesan: "Dokumen kompetensi ditambahkan." };
  } catch (e) {
    return err(e);
  }
}

export async function hapusDokumen(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const id = Number(fd.get("id"));
    const d = await prisma.dokumenKompetensi.findFirst({ where: { id, personel: { pengelolaId: s.pengelolaId! } } });
    if (!d) return { ok: false, pesan: "Dokumen tidak ditemukan" };
    await prisma.dokumenKompetensi.delete({ where: { id } });
    revalidatePath("/pengelola", "layout");
    return { ok: true, pesan: "Dokumen dihapus." };
  } catch (e) {
    return err(e);
  }
}

// ---------------- K6 pendukung: kendaraan & tarif ----------------
const skemaKendaraan = z.object({
  id: z.coerce.number().int().optional(),
  nopol: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2} \d{1,4} [A-Z]{1,3}$/, "Format nopol mis. BA 8123 AL"),
  jenis: z.enum(JENIS_KENDARAAN, { message: "Jenis kendaraan tidak valid" }),
  kapasitasKg: z.coerce.number().min(100, "Kapasitas minimal 100 kg").max(30000, "Kapasitas maksimal 30.000 kg"),
  izinAngkutBerlakuSampai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal izin angkut wajib diisi"),
  status: z.enum(STATUS_KENDARAAN),
  jenisLimbahDiizinkan: z.array(z.string()).min(1, "Pilih minimal satu jenis limbah yang diizinkan"),
});

export async function simpanKendaraan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const v = skemaKendaraan.safeParse({
      id: fd.get("id") || undefined,
      nopol: fd.get("nopol"),
      jenis: fd.get("jenis"),
      kapasitasKg: fd.get("kapasitasKg"),
      izinAngkutBerlakuSampai: fd.get("izinAngkutBerlakuSampai"),
      status: fd.get("status") || "SIAGA",
      jenisLimbahDiizinkan: fd.getAll("jenisLimbahDiizinkan").map(String),
    });
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const { id, izinAngkutBerlakuSampai, jenisLimbahDiizinkan, ...rest } = v.data;
    if (jenisLimbahDiizinkan.includes("A337-1") && rest.jenis === "TRUK_BAK_TERTUTUP") return { ok: false, pesan: "A337-1 (infeksius) hanya boleh diangkut box berpendingin / truk box tertutup." };
    const data = { ...rest, izinAngkutBerlakuSampai: new Date(`${izinAngkutBerlakuSampai}T23:59:59+07:00`), jenisLimbahDiizinkan: JSON.stringify(jenisLimbahDiizinkan) };
    const dup = await prisma.kendaraan.findFirst({ where: { nopol: data.nopol, ...(id ? { id: { not: id } } : {}) } });
    if (dup) return { ok: false, pesan: "Nopol sudah terdaftar" };
    if (id) {
      const ada = await prisma.kendaraan.findFirst({ where: { id, pengelolaId: s.pengelolaId! } });
      if (!ada) return { ok: false, pesan: "Kendaraan tidak ditemukan" };
      if (ada.status === "DALAM_PERJALANAN" && data.status !== "DALAM_PERJALANAN") return { ok: false, pesan: "Kendaraan sedang dalam perjalanan; status tidak dapat diubah manual." };
      await prisma.kendaraan.update({ where: { id }, data });
    } else {
      await prisma.kendaraan.create({ data: { ...data, pengelolaId: s.pengelolaId! } });
    }
    revalidatePath("/pengelola", "layout");
    return { ok: true, pesan: "Data kendaraan disimpan.", redirect: "/pengelola/kendaraan" };
  } catch (e) {
    return err(e);
  }
}

export async function hapusKendaraan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const id = Number(fd.get("id"));
    const k = await prisma.kendaraan.findFirst({ where: { id, pengelolaId: s.pengelolaId! }, include: { _count: { select: { penugasan: true, perjalanan: true } } } });
    if (!k) return { ok: false, pesan: "Kendaraan tidak ditemukan" };
    if (k._count.penugasan || k._count.perjalanan) return { ok: false, pesan: "Kendaraan memiliki riwayat penugasan; ubah status menjadi PERAWATAN alih-alih menghapus." };
    await prisma.kendaraan.delete({ where: { id } });
    revalidatePath("/pengelola", "layout");
    return { ok: true, pesan: "Kendaraan dihapus." };
  } catch (e) {
    return err(e);
  }
}

export async function simpanTarif(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const angkut = Number(fd.get("biayaAngkutPerKm"));
    const minimum = Number(fd.get("biayaMinimum"));
    if (!(angkut > 0) || !(minimum >= 0)) return { ok: false, pesan: "Biaya angkut per km harus > 0 dan biaya minimum ≥ 0" };
    const jenis = await prisma.jenisLimbah.findMany();
    const ops = [];
    for (const j of jenis) {
      const raw = String(fd.get(`harga_${j.id}`) ?? "").trim();
      const aktif = fd.get(`aktif_${j.id}`) === "on";
      if (!raw) {
        ops.push(prisma.tarifLayanan.updateMany({ where: { pengelolaId: s.pengelolaId!, jenisLimbahId: j.id }, data: { aktif: false } }));
        continue;
      }
      const harga = Number(raw);
      if (!(harga > 0)) return { ok: false, pesan: `Harga ${j.kode} tidak valid` };
      ops.push(prisma.tarifLayanan.upsert({ where: { pengelolaId_jenisLimbahId: { pengelolaId: s.pengelolaId!, jenisLimbahId: j.id } }, create: { pengelolaId: s.pengelolaId!, jenisLimbahId: j.id, hargaPerKg: harga, aktif }, update: { hargaPerKg: harga, aktif } }));
    }
    ops.push(prisma.pengelola.update({ where: { id: s.pengelolaId! }, data: { biayaAngkutPerKm: angkut, biayaMinimum: minimum } }));
    await prisma.$transaction(ops);
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Tarif layanan disimpan." };
  } catch (e) {
    return err(e);
  }
}
