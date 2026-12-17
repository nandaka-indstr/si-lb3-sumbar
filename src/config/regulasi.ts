/**
 * Nilai regulasi & parameter operasional yang dapat dikonfigurasi.
 * Rujukan: PP 22/2021 (Lampiran IX & ketentuan penyimpanan limbah B3) dan
 * Permen LHK P.56/2015 (pengelolaan limbah B3 fasilitas pelayanan kesehatan).
 * CATATAN: nilai pada prototipe ini dapat disesuaikan.
 */

export type AturanBatasSimpan = {
  kode: string;
  kondisi: string;
  hari: number;
  rujukan: string;
};

export const ATURAN_BATAS_SIMPAN: AturanBatasSimpan[] = [
  {
    kode: "INFEKSIUS_SUHU_RUANG",
    kondisi: "Limbah infeksius fasyankes (A337-1), suhu > 0°C",
    hari: 2,
    rujukan: "Permen LHK P.56/2015",
  },
  {
    kode: "INFEKSIUS_PENDINGIN",
    kondisi: "Limbah infeksius fasyankes (A337-1), disimpan di pendingin ≤ 0°C",
    hari: 90,
    rujukan: "Permen LHK P.56/2015",
  },
  {
    kode: "TIMBULAN_BESAR",
    kondisi: "Timbulan ≥ 50 kg/hari",
    hari: 90,
    rujukan: "PP 22/2021",
  },
  {
    kode: "KATEGORI_1_KECIL",
    kondisi: "Timbulan < 50 kg/hari, kategori 1",
    hari: 180,
    rujukan: "PP 22/2021",
  },
  {
    kode: "KATEGORI_2_KECIL",
    kondisi: "Timbulan < 50 kg/hari, kategori 2 (sumber tidak spesifik / spesifik umum)",
    hari: 365,
    rujukan: "PP 22/2021",
  },
  {
    kode: "KATEGORI_2_SPESIFIK_KHUSUS",
    kondisi: "Kategori 2 dari sumber spesifik khusus",
    hari: 365,
    rujukan: "PP 22/2021",
  },
];

export const KODE_INFEKSIUS = "A337-1";
export const AMBANG_TIMBULAN_BESAR_KG_HARI = 50;

/** Jadwal pengingat (dalam jam sebelum batas). 0 = hari H, negatif = lewat batas. */
export const PENGINGAT_PANJANG = [
  { label: "H-30", jam: 30 * 24 },
  { label: "H-7", jam: 7 * 24 },
  { label: "H-3", jam: 3 * 24 },
  { label: "H-1", jam: 24 },
  { label: "H-0", jam: 0 },
];
export const PENGINGAT_PENDEK = [
  { label: "24 jam", jam: 24 },
  { label: "6 jam", jam: 6 },
];

/** Ambang warna status masa simpan. */
export const AMBANG_WARNA = {
  kuningHari: 30,
  merahHari: 7,
  merahJamInfeksius: 24,
};

/** Perhitungan jarak & biaya */
export const FAKTOR_KELOK_JALAN = 1.3;
export const KECEPATAN_RATA_KMJ = 40;
export const WAKTU_MUAT_MENIT = 20;
export const JAM_MULAI_OPERASI = 8; // 08:00 WIB

/** Verifikasi kesesuaian */
export const TOLERANSI_BERAT_PERSEN = 5;
export const BATAS_CATATAN_BERAT_PERSEN = 10;

/** Kapasitas fasilitas */
export const AMBANG_KAPASITAS_KUNING = 80;
export const AMBANG_KAPASITAS_MERAH = 95;

/** Dokumen kompetensi / izin */
export const PERINGATAN_DOKUMEN_HARI = 30;

/** Keterlambatan */
export const AMBANG_TERLAMBAT_MENIT = 30;

/** Kepatuhan setor */
export const KEPATUHAN = {
  hariTidakPernahSetor: 90,
  bulanRealisasi: 6,
  persenRealisasiMinimum: 50,
};

/** Jenis kendaraan yang boleh mengangkut limbah infeksius. */
export const KENDARAAN_INFEKSIUS = ["BOX_BERPENDINGIN", "TRUK_BOX"];

/** Pengelompokan area penyimpanan fasilitas berdasarkan kode limbah. */
export const KELOMPOK_AREA: Record<string, "INFEKSIUS" | "CAIR" | "PADAT"> = {
  "A337-1": "INFEKSIUS",
  B105d: "CAIR",
  "B323-5": "CAIR",
  "B337-2": "CAIR",
};
export function kelompokAreaUntuk(kode: string): "INFEKSIUS" | "CAIR" | "PADAT" {
  return KELOMPOK_AREA[kode] ?? "PADAT";
}

/** SAW: bobot default (persen). */
export const BOBOT_SAW_DEFAULT = { biaya: 40, jarak: 25, ketepatan: 20, kesesuaian: 15 };
