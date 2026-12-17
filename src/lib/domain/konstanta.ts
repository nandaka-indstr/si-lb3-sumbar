export const PERAN = ["PENGHASIL", "PENGELOLA", "DLH"] as const;
export type Peran = (typeof PERAN)[number];

export const LABEL_PERAN: Record<Peran, string> = {
  PENGHASIL: "Penghasil Limbah B3",
  PENGELOLA: "Pengelola Limbah B3",
  DLH: "Dinas Lingkungan Hidup",
};

export const KARAKTERISTIK = [
  "MUDAH_MELEDAK",
  "MUDAH_MENYALA",
  "REAKTIF",
  "INFEKSIUS",
  "KOROSIF",
  "BERACUN",
] as const;
export type Karakteristik = (typeof KARAKTERISTIK)[number];
export const LABEL_KARAKTERISTIK: Record<Karakteristik, string> = {
  MUDAH_MELEDAK: "Mudah meledak",
  MUDAH_MENYALA: "Mudah menyala",
  REAKTIF: "Reaktif",
  INFEKSIUS: "Infeksius",
  KOROSIF: "Korosif",
  BERACUN: "Beracun",
};

export const STATUS_PERMINTAAN = [
  "DIAJUKAN",
  "DITERIMA",
  "DITOLAK",
  "DIBATALKAN",
  "DIJADWALKAN",
  "DIJEMPUT",
  "DALAM_PERJALANAN",
  "TIBA_DI_FASILITAS",
  "DIVERIFIKASI",
  "TIDAK_SESUAI",
  "SELESAI",
] as const;
export type StatusPermintaan = (typeof STATUS_PERMINTAAN)[number];
export const LABEL_STATUS: Record<StatusPermintaan, string> = {
  DIAJUKAN: "Diajukan",
  DITERIMA: "Diterima",
  DITOLAK: "Ditolak",
  DIBATALKAN: "Dibatalkan",
  DIJADWALKAN: "Dijadwalkan",
  DIJEMPUT: "Dijemput",
  DALAM_PERJALANAN: "Dalam perjalanan",
  TIBA_DI_FASILITAS: "Tiba di fasilitas",
  DIVERIFIKASI: "Diverifikasi",
  TIDAK_SESUAI: "Tidak sesuai",
  SELESAI: "Selesai",
};

export const STATUS_MANIFES = [
  "DRAFT",
  "MENUNGGU_PERSETUJUAN_PENGIRIM",
  "DISETUJUI_PENGIRIM",
  "DITERIMA_PENERIMA",
  "DITOLAK_PENERIMA",
] as const;
export type StatusManifes = (typeof STATUS_MANIFES)[number];
export const LABEL_STATUS_MANIFES: Record<StatusManifes, string> = {
  DRAFT: "Draft",
  MENUNGGU_PERSETUJUAN_PENGIRIM: "Menunggu persetujuan pengirim",
  DISETUJUI_PENGIRIM: "Disetujui pengirim",
  DITERIMA_PENERIMA: "Diterima penerima",
  DITOLAK_PENERIMA: "Ditolak penerima",
};

export const JENIS_KENDARAAN = ["TRUK_BOX", "TRUK_BAK_TERTUTUP", "BOX_BERPENDINGIN"] as const;
export const LABEL_JENIS_KENDARAAN: Record<string, string> = {
  TRUK_BOX: "Truk box",
  TRUK_BAK_TERTUTUP: "Truk bak tertutup",
  BOX_BERPENDINGIN: "Box berpendingin",
};
export const STATUS_KENDARAAN = ["SIAGA", "DALAM_PERJALANAN", "TIBA", "PERAWATAN"] as const;
export const LABEL_STATUS_KENDARAAN: Record<string, string> = {
  SIAGA: "Siaga",
  DALAM_PERJALANAN: "Dalam perjalanan",
  TIBA: "Tiba di fasilitas",
  PERAWATAN: "Perawatan",
};

export const JENIS_PERSONEL = ["PENGEMUDI", "PETUGAS"] as const;
export const LABEL_JENIS_PERSONEL: Record<string, string> = { PENGEMUDI: "Pengemudi", PETUGAS: "Petugas" };

export const JENIS_DOKUMEN = [
  "SIM_B1_UMUM",
  "SIM_B2_UMUM",
  "SERTIFIKAT_PENGANGKUTAN_B3",
  "SERTIFIKAT_TANGGAP_DARURAT",
] as const;
export const LABEL_JENIS_DOKUMEN: Record<string, string> = {
  SIM_B1_UMUM: "SIM B1 Umum",
  SIM_B2_UMUM: "SIM B2 Umum",
  SERTIFIKAT_PENGANGKUTAN_B3: "Sertifikat Pengangkutan B3",
  SERTIFIKAT_TANGGAP_DARURAT: "Sertifikat Tanggap Darurat",
};

export const KONDISI_KEMASAN = ["BAIK", "RUSAK", "BOCOR", "LABEL_TIDAK_LENGKAP"] as const;
export type KondisiKemasan = (typeof KONDISI_KEMASAN)[number];
export const LABEL_KONDISI: Record<string, string> = {
  BAIK: "Baik",
  RUSAK: "Rusak",
  BOCOR: "Bocor",
  LABEL_TIDAK_LENGKAP: "Label tidak lengkap",
};

export const JENIS_KEMASAN = ["Drum 200 L", "Jerigen 20 L", "Jumbo bag", "Kantong plastik kuning", "Safety box", "Kardus/karton", "IBC tank", "Kotak plastik"] as const;

export const HASIL_VERIFIKASI = ["SESUAI", "SESUAI_DENGAN_CATATAN", "TIDAK_SESUAI"] as const;
export type HasilVerifikasi = (typeof HASIL_VERIFIKASI)[number];
export const LABEL_HASIL: Record<string, string> = {
  SESUAI: "Sesuai",
  SESUAI_DENGAN_CATATAN: "Sesuai dengan catatan",
  TIDAK_SESUAI: "Tidak sesuai",
};

export const PROSES_PENGELOLAAN = [
  "PENYIMPANAN_SEMENTARA",
  "INSINERASI",
  "STABILISASI_SOLIDIFIKASI",
  "PEMANFAATAN_DAUR_ULANG",
  "DISERAHKAN_KE_PENGOLAH_LANJUTAN",
  "PENIMBUNAN",
] as const;
export const LABEL_PROSES: Record<string, string> = {
  PENYIMPANAN_SEMENTARA: "Penyimpanan sementara",
  INSINERASI: "Insinerasi",
  STABILISASI_SOLIDIFIKASI: "Stabilisasi/solidifikasi",
  PEMANFAATAN_DAUR_ULANG: "Pemanfaatan/daur ulang",
  DISERAHKAN_KE_PENGOLAH_LANJUTAN: "Diserahkan ke pengolah lanjutan",
  PENIMBUNAN: "Penimbunan",
};
export const STATUS_BATCH = ["DITERIMA", "DIPROSES", "SELESAI"] as const;
export const LABEL_STATUS_BATCH: Record<string, string> = { DITERIMA: "Diterima", DIPROSES: "Diproses", SELESAI: "Selesai" };

export const TIPE_NOTIFIKASI = [
  "JADWAL_PENJEMPUTAN",
  "KETERLAMBATAN",
  "KETIDAKSESUAIAN_DATA",
  "STATUS_DOKUMEN",
  "BATAS_SIMPAN",
  "PERMINTAAN_BARU",
  "DOKUMEN_PERSONEL",
  "KAPASITAS_FASILITAS",
  "PENGINGAT_KEPATUHAN",
  "SERTIFIKASI",
] as const;
export type TipeNotifikasi = (typeof TIPE_NOTIFIKASI)[number];
export const LABEL_TIPE_NOTIFIKASI: Record<TipeNotifikasi, string> = {
  JADWAL_PENJEMPUTAN: "Jadwal penjemputan",
  KETERLAMBATAN: "Keterlambatan",
  KETIDAKSESUAIAN_DATA: "Ketidaksesuaian data",
  STATUS_DOKUMEN: "Status dokumen",
  BATAS_SIMPAN: "Batas simpan",
  PERMINTAAN_BARU: "Permintaan baru",
  DOKUMEN_PERSONEL: "Dokumen personel/kendaraan",
  KAPASITAS_FASILITAS: "Kapasitas fasilitas",
  PENGINGAT_KEPATUHAN: "Pengingat kepatuhan",
  SERTIFIKASI: "Sertifikasi",
};

export const TIPE_PENGHASIL = ["RUMAH_SAKIT", "PUSKESMAS", "KLINIK", "LABORATORIUM", "INDUSTRI", "BENGKEL", "LAINNYA"] as const;
export type TipePenghasil = (typeof TIPE_PENGHASIL)[number];
export const LABEL_TIPE_PENGHASIL: Record<string, string> = {
  RUMAH_SAKIT: "Rumah sakit",
  PUSKESMAS: "Puskesmas",
  KLINIK: "Klinik",
  LABORATORIUM: "Laboratorium",
  INDUSTRI: "Industri",
  BENGKEL: "Bengkel",
  LAINNYA: "Lainnya",
};
/** Fasilitas pelayanan kesehatan (dipakai untuk pengelompokan grafik/peta). */
export const isFasyankes = (tipe: string) => tipe === "RUMAH_SAKIT" || tipe === "PUSKESMAS" || tipe === "KLINIK";

export function parseJsonArray<T = string>(s: string | null | undefined): T[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}
