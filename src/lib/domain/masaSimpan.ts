import {
  AMBANG_TIMBULAN_BESAR_KG_HARI,
  AMBANG_WARNA,
  ATURAN_BATAS_SIMPAN,
  KODE_INFEKSIUS,
  PENGINGAT_PANJANG,
  PENGINGAT_PENDEK,
} from "@/config/regulasi";

export type InputBatasSimpan = {
  kode: string;
  kategori: number;
  sumber: string;
  disimpanDiPendingin: boolean;
  timbulanHarianKg: number;
};

const JAM = 3600_000;
const HARI = 24 * JAM;

/** Menentukan aturan batas simpan yang berlaku (lihat src/config/regulasi.ts). */
export function tentukanAturanBatasSimpan(i: InputBatasSimpan) {
  const pick = (kode: string) => ATURAN_BATAS_SIMPAN.find((a) => a.kode === kode)!;
  if (i.kode === KODE_INFEKSIUS) {
    return pick(i.disimpanDiPendingin ? "INFEKSIUS_PENDINGIN" : "INFEKSIUS_SUHU_RUANG");
  }
  if (i.timbulanHarianKg >= AMBANG_TIMBULAN_BESAR_KG_HARI) return pick("TIMBULAN_BESAR");
  if (i.kategori === 1) return pick("KATEGORI_1_KECIL");
  if (/khusus/i.test(i.sumber)) return pick("KATEGORI_2_SPESIFIK_KHUSUS");
  return pick("KATEGORI_2_KECIL");
}

export function hitungBatasSimpan(tanggalDihasilkan: Date, i: InputBatasSimpan) {
  const aturan = tentukanAturanBatasSimpan(i);
  return { batas: new Date(tanggalDihasilkan.getTime() + aturan.hari * HARI), hari: aturan.hari, aturan };
}

export type LevelMasaSimpan = "HIJAU" | "KUNING" | "MERAH" | "LEWAT";

export function statusMasaSimpan(now: Date, tanggalDihasilkan: Date, batas: Date) {
  const total = batas.getTime() - tanggalDihasilkan.getTime();
  const sisaMs = batas.getTime() - now.getTime();
  const sisaJam = sisaMs / JAM;
  const sisaHari = sisaMs / HARI;
  const persenSisa = total > 0 ? Math.max(0, Math.min(100, (sisaMs / total) * 100)) : 0;
  const pendek = total <= 2 * HARI + 1;
  let level: LevelMasaSimpan;
  if (sisaMs <= 0) level = "LEWAT";
  else if (pendek) level = sisaJam <= AMBANG_WARNA.merahJamInfeksius ? "MERAH" : "HIJAU";
  else if (sisaHari <= AMBANG_WARNA.merahHari) level = "MERAH";
  else if (sisaHari <= AMBANG_WARNA.kuningHari) level = "KUNING";
  else level = "HIJAU";
  return { sisaMs, sisaJam, sisaHari, persenSisa, persenTerpakai: 100 - persenSisa, level, pendek };
}

/** Daftar titik pengingat untuk suatu masa simpan. */
export function jadwalPengingat(batasHari: number) {
  const daftar = batasHari >= 90 ? PENGINGAT_PANJANG : batasHari <= 2 ? PENGINGAT_PENDEK : PENGINGAT_PANJANG.filter((p) => p.jam < batasHari * 24);
  return [...daftar, { label: "LEWAT", jam: -0.0001 }];
}

/**
 * Mengembalikan label pengingat TERAKHIR yang sudah jatuh tempo (atau null).
 * Hanya label terakhir yang dikirim supaya item lama tidak memicu banyak notifikasi sekaligus.
 */
export function pengingatJatuhTempo(now: Date, batas: Date, batasHari: number): string | null {
  const sisaJam = (batas.getTime() - now.getTime()) / JAM;
  let terakhir: string | null = null;
  for (const p of jadwalPengingat(batasHari)) {
    if (sisaJam <= p.jam) terakhir = p.label;
  }
  return terakhir;
}

export function teksSisa(sisaMs: number): string {
  if (sisaMs <= 0) {
    const lewatHari = Math.floor(-sisaMs / HARI);
    const lewatJam = Math.floor(-sisaMs / JAM);
    return lewatHari >= 1 ? `Lewat ${lewatHari} hari` : `Lewat ${Math.max(1, lewatJam)} jam`;
  }
  if (sisaMs < 2 * HARI) {
    const j = Math.floor(sisaMs / JAM);
    const m = Math.floor((sisaMs % JAM) / 60000);
    return `Sisa ${j} jam ${m} menit`;
  }
  return `Sisa ${Math.ceil(sisaMs / HARI)} hari`;
}
