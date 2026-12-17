/** Simple Additive Weighting (SAW) dengan normalisasi min-max. */

export type KriteriaSaw = "biaya" | "jarak" | "ketepatan" | "kesesuaian";
export const JENIS_KRITERIA: Record<KriteriaSaw, "cost" | "benefit"> = {
  biaya: "cost",
  jarak: "cost",
  ketepatan: "benefit",
  kesesuaian: "benefit",
};
export const LABEL_KRITERIA: Record<KriteriaSaw, string> = {
  biaya: "Biaya total",
  jarak: "Jarak",
  ketepatan: "Ketepatan waktu",
  kesesuaian: "Kesesuaian verifikasi",
};

export type AlternatifSaw = { id: number | string } & Record<KriteriaSaw, number>;
export type Bobot = Record<KriteriaSaw, number>;
export type HasilSaw = {
  id: number | string;
  nilai: Record<KriteriaSaw, number>;
  normal: Record<KriteriaSaw, number>;
  kontribusi: Record<KriteriaSaw, number>;
  skor: number;
  peringkat: number;
};

const KRITERIA: KriteriaSaw[] = ["biaya", "jarak", "ketepatan", "kesesuaian"];

export function normalisasiBobot(b: Bobot): Bobot {
  const total = KRITERIA.reduce((s, k) => s + Math.max(0, b[k]), 0);
  if (total === 0) return { biaya: 0.25, jarak: 0.25, ketepatan: 0.25, kesesuaian: 0.25 };
  return Object.fromEntries(KRITERIA.map((k) => [k, Math.max(0, b[k]) / total])) as Bobot;
}

/**
 * Normalisasi min-max:
 *  cost    → (max − x) / (max − min)
 *  benefit → (x − min) / (max − min)
 * Bila max = min, nilai normal = 1.
 */
export function hitungSaw(alternatif: AlternatifSaw[], bobotMentah: Bobot): HasilSaw[] {
  const bobot = normalisasiBobot(bobotMentah);
  const minMax = Object.fromEntries(
    KRITERIA.map((k) => {
      const vals = alternatif.map((a) => a[k]);
      return [k, { min: Math.min(...vals), max: Math.max(...vals) }];
    }),
  ) as Record<KriteriaSaw, { min: number; max: number }>;

  const hasil = alternatif.map((a) => {
    const normal = {} as Record<KriteriaSaw, number>;
    const kontribusi = {} as Record<KriteriaSaw, number>;
    for (const k of KRITERIA) {
      const { min, max } = minMax[k];
      const r = max === min ? 1 : JENIS_KRITERIA[k] === "cost" ? (max - a[k]) / (max - min) : (a[k] - min) / (max - min);
      normal[k] = r;
      kontribusi[k] = r * bobot[k];
    }
    const skor = KRITERIA.reduce((s, k) => s + kontribusi[k], 0);
    const nilai = Object.fromEntries(KRITERIA.map((k) => [k, a[k]])) as Record<KriteriaSaw, number>;
    return { id: a.id, nilai, normal, kontribusi, skor, peringkat: 0 };
  });
  hasil.sort((x, y) => y.skor - x.skor);
  hasil.forEach((h, i) => (h.peringkat = i + 1));
  return hasil;
}
