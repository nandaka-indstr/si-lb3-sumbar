import "server-only";
import { z } from "zod";
import { JENIS_KEGIATAN, KATEGORI_LIMBAH } from "@/lib/domain/sertifikasi";
import { dariHariKey, tambahHari } from "@/lib/waktu";

const tgl = (pesan: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, pesan);

export const skemaSertifikasi = z
  .object({
    nomor: z.string().trim().min(3, "Nomor izin/sertifikat minimal 3 karakter").max(80, "Nomor izin/sertifikat terlalu panjang"),
    jenisKegiatan: z.enum(JENIS_KEGIATAN, { message: "Jenis kegiatan sertifikasi wajib dipilih" }),
    kategoriLimbah: z.array(z.enum(KATEGORI_LIMBAH)).min(1, "Pilih minimal satu kategori limbah yang dicakup sertifikasi"),
    penerbit: z.string().trim().min(3, "Instansi penerbit wajib diisi").max(120),
    tanggalTerbit: tgl("Tanggal terbit wajib diisi"),
    berlakuSampai: tgl("Tanggal berlaku sampai wajib diisi"),
  })
  .refine((d) => d.berlakuSampai > d.tanggalTerbit, { message: "Tanggal berlaku sampai harus setelah tanggal terbit", path: ["berlakuSampai"] })
  .refine((d) => dariHariKey(d.tanggalTerbit) <= new Date(), { message: "Tanggal terbit tidak boleh di masa depan", path: ["tanggalTerbit"] });

/** Baca field sertifikasi dari FormData (prefix opsional, mis. "sert_" di form pendaftaran). */
export function bacaSertifikasi(fd: FormData, prefix = "") {
  return skemaSertifikasi.safeParse({
    nomor: fd.get(`${prefix}nomor`) ?? "",
    jenisKegiatan: fd.get(`${prefix}jenisKegiatan`) ?? "",
    kategoriLimbah: fd.getAll(`${prefix}kategoriLimbah`).map(String),
    penerbit: fd.get(`${prefix}penerbit`) ?? "",
    tanggalTerbit: fd.get(`${prefix}tanggalTerbit`) ?? "",
    berlakuSampai: fd.get(`${prefix}berlakuSampai`) ?? "",
  });
}

/** Ubah hasil validasi ke kolom Prisma. Berlaku sampai = akhir hari (WIB) tanggal tsb. */
export function keDataSertifikasi(d: z.infer<typeof skemaSertifikasi>) {
  return {
    nomor: d.nomor,
    jenisKegiatan: d.jenisKegiatan,
    kategoriLimbah: JSON.stringify(d.kategoriLimbah),
    penerbit: d.penerbit,
    tanggalTerbit: dariHariKey(d.tanggalTerbit),
    berlakuSampai: new Date(tambahHari(dariHariKey(d.berlakuSampai), 1).getTime() - 1000),
  };
}
