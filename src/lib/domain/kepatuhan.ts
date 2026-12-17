import { KEPATUHAN } from "@/config/regulasi";

const HARI = 86_400_000;

export type InputKepatuhan = {
  now: Date;
  tanggalTerdaftar: Date;
  setoran: { tanggal: Date; beratKg: number }[]; // permintaan SELESAI/DIVERIFIKASI
  profil: { estimasiKgPerBulan: number; batasSimpanHari: number }[];
};

export type AturanKepatuhan = { kode: "TIDAK_PERNAH" | "JARANG" | "REALISASI_RENDAH"; label: string; alasan: string };

export function evaluasiKepatuhan(i: InputKepatuhan) {
  const aturan: AturanKepatuhan[] = [];
  const hariTerdaftar = Math.floor((i.now.getTime() - i.tanggalTerdaftar.getTime()) / HARI);
  const terakhir = i.setoran.reduce<Date | null>((m, s) => (!m || s.tanggal > m ? s.tanggal : m), null);
  const hariSejakTerakhir = terakhir ? Math.floor((i.now.getTime() - terakhir.getTime()) / HARI) : null;
  const batasTerpendek = i.profil.length ? Math.min(...i.profil.map((p) => p.batasSimpanHari)) : null;

  const tidakPernah = hariTerdaftar > KEPATUHAN.hariTidakPernahSetor && i.setoran.length === 0;
  if (tidakPernah) {
    aturan.push({
      kode: "TIDAK_PERNAH",
      label: "Tidak pernah setor",
      alasan: `Terdaftar ${hariTerdaftar} hari (> ${KEPATUHAN.hariTidakPernahSetor} hari) tanpa setoran selesai`,
    });
  }
  if (hariSejakTerakhir !== null && batasTerpendek !== null && hariSejakTerakhir > batasTerpendek) {
    aturan.push({
      kode: "JARANG",
      label: "Jarang setor",
      alasan: `${hariSejakTerakhir} hari sejak setoran terakhir, melebihi batas simpan terpendek ${batasTerpendek} hari`,
    });
  }
  const awal6 = new Date(i.now.getTime() - KEPATUHAN.bulanRealisasi * 30 * HARI);
  const realisasiKg = i.setoran.filter((s) => s.tanggal >= awal6).reduce((s, x) => s + x.beratKg, 0);
  // estimasi dihitung proporsional bila terdaftar < 6 bulan
  const bulanEfektif = Math.min(KEPATUHAN.bulanRealisasi, Math.max(0, hariTerdaftar / 30));
  const estimasiKg = i.profil.reduce((s, p) => s + p.estimasiKgPerBulan, 0) * bulanEfektif;
  const realisasiPersen = estimasiKg > 0 ? (realisasiKg / estimasiKg) * 100 : null;
  if (!tidakPernah && realisasiPersen !== null && realisasiPersen < KEPATUHAN.persenRealisasiMinimum) {
    aturan.push({
      kode: "REALISASI_RENDAH",
      label: "Realisasi rendah",
      alasan: `Setoran 6 bulan ${Math.round(realisasiKg).toLocaleString("id-ID")} kg = ${realisasiPersen.toFixed(0)}% dari estimasi ${Math.round(estimasiKg).toLocaleString("id-ID")} kg (< ${KEPATUHAN.persenRealisasiMinimum}%)`,
    });
  }
  const level: "TINGGI" | "SEDANG" | "RENDAH" = tidakPernah || aturan.length >= 2 ? "TINGGI" : aturan.length === 1 ? "SEDANG" : "RENDAH";
  return { aturan, level, hariTerdaftar, hariSejakTerakhir, terakhir, batasTerpendek, realisasiKg, estimasiKg, realisasiPersen };
}

export const SKOR_LEVEL = { TINGGI: 3, SEDANG: 2, RENDAH: 1 } as const;
