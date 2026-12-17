"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sesiAksi } from "@/lib/auth";
import { notifDlh, notifPengelola } from "@/lib/server/notif";
import { simpanUpload } from "@/lib/server/upload";
import { bacaSertifikasi, keDataSertifikasi } from "@/lib/server/sertifikasiForm";
import { pesanError, type HasilAksi } from "@/lib/utils";

const zodPesan = (e: z.ZodError) => e.issues.map((i) => i.message).join("\n");

function segarkan() {
  revalidatePath("/pengelola", "layout");
  revalidatePath("/dlh/sertifikasi", "layout");
  revalidatePath("/");
}

/** Pengelola menambah sertifikasi baru → status Menunggu verifikasi DLH. */
export async function tambahSertifikasi(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const v = bacaSertifikasi(fd);
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const file = fd.get("dokumen") as File | null;
    if (!file || typeof file === "string" || file.size === 0) return { ok: false, pesan: "Dokumen pendukung (PDF/JPG/PNG) wajib diunggah" };
    const dok = await simpanUpload(file, `sert-${s.pengelolaId}`);
    const pg = await prisma.pengelola.findUniqueOrThrow({ where: { id: s.pengelolaId! }, select: { nama: true } });
    await prisma.sertifikasi.create({ data: { pengelolaId: s.pengelolaId!, ...keDataSertifikasi(v.data), status: "MENUNGGU", dokumenUrl: dok?.url ?? null, dokumenNama: dok?.nama ?? null } });
    await notifDlh({ tipe: "SERTIFIKASI", judul: "Sertifikasi baru menunggu verifikasi", pesan: `${pg.nama} mengajukan sertifikasi ${v.data.nomor}.`, link: "/dlh/sertifikasi" });
    segarkan();
    return { ok: true, pesan: "Sertifikasi tersimpan dan menunggu verifikasi DLH." };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}

/** Pengelola memperbarui sertifikasi (mis. perpanjangan/revisi) → kembali Menunggu verifikasi. */
export async function perbaruiSertifikasi(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGELOLA");
    const id = Number(fd.get("id"));
    const lama = await prisma.sertifikasi.findUnique({ where: { id } });
    if (!lama || lama.pengelolaId !== s.pengelolaId) return { ok: false, pesan: "Sertifikasi tidak ditemukan" };
    const v = bacaSertifikasi(fd);
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const dok = await simpanUpload(fd.get("dokumen") as File | null, `sert-${s.pengelolaId}`);
    if (!dok && !lama.dokumenUrl) return { ok: false, pesan: "Dokumen pendukung wajib diunggah" };
    const pg = await prisma.pengelola.findUniqueOrThrow({ where: { id: s.pengelolaId! }, select: { nama: true } });
    await prisma.sertifikasi.update({
      where: { id },
      data: { ...keDataSertifikasi(v.data), status: "MENUNGGU", alasanTolak: null, diperiksaOlehId: null, diperiksaAt: null, contoh: false, ...(dok ? { dokumenUrl: dok.url, dokumenNama: dok.nama } : {}) },
    });
    await notifDlh({ tipe: "SERTIFIKASI", judul: "Sertifikasi diperbarui", pesan: `${pg.nama} memperbarui sertifikasi ${v.data.nomor}; perlu diperiksa ulang.`, link: "/dlh/sertifikasi" });
    segarkan();
    return { ok: true, pesan: "Perubahan tersimpan. Sertifikasi kembali menunggu verifikasi DLH." };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}

const skemaPeriksa = z
  .object({
    id: z.coerce.number().int().positive(),
    keputusan: z.enum(["TERVERIFIKASI", "DITOLAK"], { message: "Pilih verifikasi atau tolak" }),
    alasan: z.string().trim().max(400).optional(),
  })
  .refine((d) => d.keputusan !== "DITOLAK" || (d.alasan && d.alasan.length >= 5), { message: "Alasan penolakan wajib diisi (minimal 5 karakter)", path: ["alasan"] });

/** DLH memverifikasi atau menolak sertifikasi. */
export async function periksaSertifikasi(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("DLH");
    const v = skemaPeriksa.safeParse({ id: fd.get("id"), keputusan: fd.get("keputusan"), alasan: (fd.get("alasan") as string) || undefined });
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const sert = await prisma.sertifikasi.findUnique({ where: { id: v.data.id } });
    if (!sert) return { ok: false, pesan: "Sertifikasi tidak ditemukan" };
    if (v.data.keputusan === "TERVERIFIKASI" && sert.berlakuSampai < new Date()) return { ok: false, pesan: "Sertifikasi sudah kedaluwarsa sehingga tidak bisa diverifikasi." };
    const tolak = v.data.keputusan === "DITOLAK";
    await prisma.sertifikasi.update({
      where: { id: sert.id },
      data: { status: v.data.keputusan, alasanTolak: tolak ? v.data.alasan! : null, diperiksaOlehId: s.userId, diperiksaAt: new Date() },
    });
    await notifPengelola(sert.pengelolaId, {
      tipe: "SERTIFIKASI",
      judul: tolak ? "Sertifikasi ditolak" : "Sertifikasi terverifikasi",
      pesan: tolak ? `Sertifikasi ${sert.nomor} ditolak DLH: ${v.data.alasan}` : `Sertifikasi ${sert.nomor} telah diverifikasi DLH. Perusahaan Anda kini dapat menerima permintaan untuk kategori limbah yang dicakup.`,
      link: "/pengelola/sertifikasi",
    });
    segarkan();
    return { ok: true, pesan: tolak ? "Sertifikasi ditolak dan pengelola sudah diberi tahu." : "Sertifikasi terverifikasi." };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}
