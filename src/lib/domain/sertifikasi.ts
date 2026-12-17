/**
 * Sertifikasi/perizinan pengelola limbah B3 — fungsi murni (tanpa akses DB).
 */
import { parseJsonArray } from "./konstanta";

export const JENIS_KEGIATAN = ["PENGANGKUTAN", "PENGUMPULAN", "PEMANFAATAN", "PENGOLAHAN", "PENIMBUNAN"] as const;
export type JenisKegiatan = (typeof JENIS_KEGIATAN)[number];
export const LABEL_KEGIATAN: Record<JenisKegiatan, string> = {
  PENGANGKUTAN: "Pengangkutan",
  PENGUMPULAN: "Pengumpulan",
  PEMANFAATAN: "Pemanfaatan",
  PENGOLAHAN: "Pengolahan",
  PENIMBUNAN: "Penimbunan",
};

export const KATEGORI_LIMBAH = ["MEDIS", "BATERAI", "OLI_BEKAS", "ELEKTRONIK", "KIMIA_LAB", "KEMASAN_TERKONTAMINASI", "SLUDGE"] as const;
export type KategoriLimbah = (typeof KATEGORI_LIMBAH)[number];
export const LABEL_KATEGORI: Record<KategoriLimbah, string> = {
  MEDIS: "Limbah medis fasilitas kesehatan",
  BATERAI: "Baterai/aki (termasuk berbahan litium)",
  OLI_BEKAS: "Oli/minyak pelumas bekas",
  ELEKTRONIK: "Limbah elektronik & lampu TL",
  KIMIA_LAB: "Limbah kimia laboratorium",
  KEMASAN_TERKONTAMINASI: "Kemasan & bahan terkontaminasi B3",
  SLUDGE: "Sludge/lumpur IPAL",
};

/** Pemetaan kode limbah (katalog aplikasi) → kategori sertifikasi. */
export const KATEGORI_KODE: Record<string, KategoriLimbah> = {
  "A337-1": "MEDIS",
  "A337-2": "MEDIS",
  "A337-5": "MEDIS",
  "B337-2": "MEDIS",
  A102d: "BATERAI",
  B105d: "OLI_BEKAS",
  B107d: "ELEKTRONIK",
  "B353-1": "ELEKTRONIK",
  "A337-3": "KIMIA_LAB",
  B104d: "KEMASAN_TERKONTAMINASI",
  A108d: "KEMASAN_TERKONTAMINASI",
  B110d: "KEMASAN_TERKONTAMINASI",
  "B323-5": "SLUDGE",
};

export function kategoriUntukKode(kode: string): KategoriLimbah | null {
  return KATEGORI_KODE[kode] ?? null;
}

export const STATUS_SERTIFIKASI = ["MENUNGGU", "TERVERIFIKASI", "DITOLAK", "KEDALUWARSA"] as const;
export type StatusSertifikasi = (typeof STATUS_SERTIFIKASI)[number];
export const LABEL_STATUS_SERTIFIKASI: Record<StatusSertifikasi, string> = {
  MENUNGGU: "Menunggu verifikasi",
  TERVERIFIKASI: "Terverifikasi",
  DITOLAK: "Ditolak",
  KEDALUWARSA: "Kedaluwarsa",
};
export const WARNA_STATUS_SERTIFIKASI: Record<StatusSertifikasi, "yellow" | "green" | "red" | "gray"> = {
  MENUNGGU: "yellow",
  TERVERIFIKASI: "green",
  DITOLAK: "red",
  KEDALUWARSA: "gray",
};

type SertLike = { status: string; berlakuSampai: Date; kategoriLimbah: string; jenisKegiatan?: string };

/** Status efektif: KEDALUWARSA otomatis bila tanggal berlaku sudah lewat (kecuali sudah DITOLAK). */
export function statusEfektif(s: { status: string; berlakuSampai: Date }, now = new Date()): StatusSertifikasi {
  if (s.status === "DITOLAK") return "DITOLAK";
  if (s.berlakuSampai.getTime() < now.getTime()) return "KEDALUWARSA";
  return s.status === "TERVERIFIKASI" ? "TERVERIFIKASI" : "MENUNGGU";
}

export function sertifikasiAktif<T extends SertLike>(daftar: T[], now = new Date()): T[] {
  return daftar.filter((s) => statusEfektif(s, now) === "TERVERIFIKASI");
}

/** Kategori yang dicakup oleh seluruh sertifikasi aktif (Terverifikasi & masih berlaku). */
export function kategoriTercakup(daftar: SertLike[], now = new Date()): Set<KategoriLimbah> {
  const set = new Set<KategoriLimbah>();
  for (const s of sertifikasiAktif(daftar, now)) for (const k of parseJsonArray<KategoriLimbah>(s.kategoriLimbah)) set.add(k);
  return set;
}

/** Kode limbah yang TIDAK tercakup sertifikasi aktif. Kode tanpa kategori dianggap tidak tercakup. */
export function kodeTidakTercakup(kode: string[], daftar: SertLike[], now = new Date()): string[] {
  const cakup = kategoriTercakup(daftar, now);
  return kode.filter((k) => {
    const kat = kategoriUntukKode(k);
    return !kat || !cakup.has(kat);
  });
}

export function tersertifikasi(daftar: SertLike[], now = new Date()): boolean {
  return sertifikasiAktif(daftar, now).length > 0;
}
