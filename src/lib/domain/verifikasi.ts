import { BATAS_CATATAN_BERAT_PERSEN, TOLERANSI_BERAT_PERSEN } from "@/config/regulasi";
import type { HasilVerifikasi, KondisiKemasan } from "./konstanta";
import { bulatkan } from "./geo";

export function selisihPersen(acuan: number, aktual: number): number {
  if (acuan <= 0) return aktual > 0 ? 100 : 0;
  return bulatkan(((aktual - acuan) / acuan) * 100, 2);
}

export type InputVerifikasi = {
  jenisSesuai: boolean;
  karakteristikSesuai: boolean;
  beratPermintaanKg: number;
  beratManifesKg: number; // hasil timbang saat serah terima #1
  beratAktualKg: number;
  jumlahKemasanDokumen: number;
  jumlahKemasanAktual: number;
  kondisiKemasan: KondisiKemasan;
  toleransiPersen?: number;
  batasCatatanPersen?: number;
};

const urut: HasilVerifikasi[] = ["SESUAI", "SESUAI_DENGAN_CATATAN", "TIDAK_SESUAI"];
const terburuk = (a: HasilVerifikasi, b: HasilVerifikasi) => (urut.indexOf(a) >= urut.indexOf(b) ? a : b);

/**
 * Aturan:
 *  |selisih| ≤ 5% → SESUAI; 5–10% → SESUAI_DENGAN_CATATAN; > 10% → TIDAK_SESUAI.
 *  Selisih dihitung terhadap data permintaan DAN manifes; yang terbesar dipakai.
 *  Jenis/karakteristik berbeda atau kemasan BOCOR → TIDAK_SESUAI.
 *  Kemasan RUSAK / label tidak lengkap / jumlah kemasan berbeda → minimal SESUAI_DENGAN_CATATAN.
 */
export function tentukanHasilVerifikasi(i: InputVerifikasi) {
  const tol = i.toleransiPersen ?? TOLERANSI_BERAT_PERSEN;
  const batas = i.batasCatatanPersen ?? BATAS_CATATAN_BERAT_PERSEN;
  const vsPermintaan = selisihPersen(i.beratPermintaanKg, i.beratAktualKg);
  const vsManifes = selisihPersen(i.beratManifesKg, i.beratAktualKg);
  const selisih = Math.abs(vsPermintaan) >= Math.abs(vsManifes) ? vsPermintaan : vsManifes;
  const abs = Math.abs(selisih);
  const alasan: string[] = [];
  let hasil: HasilVerifikasi = "SESUAI";

  const absTeks = abs.toFixed(1).replace(".", ",");
  if (abs > batas) {
    hasil = "TIDAK_SESUAI";
    alasan.push(`Selisih berat ${absTeks}% melebihi ${batas}%`);
  } else if (abs > tol) {
    hasil = "SESUAI_DENGAN_CATATAN";
    alasan.push(`Selisih berat ${absTeks}% di atas toleransi ${tol}%`);
  }
  if (!i.jenisSesuai) {
    hasil = "TIDAK_SESUAI";
    alasan.push("Jenis (kode) limbah tidak sesuai dokumen");
  }
  if (!i.karakteristikSesuai) {
    hasil = "TIDAK_SESUAI";
    alasan.push("Karakteristik limbah tidak sesuai dokumen");
  }
  if (i.kondisiKemasan === "BOCOR") {
    hasil = "TIDAK_SESUAI";
    alasan.push("Kemasan bocor");
  } else if (i.kondisiKemasan === "RUSAK" || i.kondisiKemasan === "LABEL_TIDAK_LENGKAP") {
    hasil = terburuk(hasil, "SESUAI_DENGAN_CATATAN");
    alasan.push(i.kondisiKemasan === "RUSAK" ? "Kemasan rusak" : "Label kemasan tidak lengkap");
  }
  if (i.jumlahKemasanAktual !== i.jumlahKemasanDokumen) {
    hasil = terburuk(hasil, "SESUAI_DENGAN_CATATAN");
    alasan.push(`Jumlah kemasan ${i.jumlahKemasanAktual} (dokumen ${i.jumlahKemasanDokumen})`);
  }
  if (alasan.length === 0) alasan.push("Seluruh data sesuai dalam toleransi");
  return { hasil, selisihPersen: selisih, selisihVsPermintaan: vsPermintaan, selisihVsManifes: vsManifes, alasan };
}

/** Selisih berat > toleransi saat serah terima #1 → notifikasi ketidaksesuaian (tidak memblokir). */
export function perluNotifSelisihPenjemputan(beratDiminta: number, beratTimbang: number, tol = TOLERANSI_BERAT_PERSEN) {
  return Math.abs(selisihPersen(beratDiminta, beratTimbang)) > tol;
}
