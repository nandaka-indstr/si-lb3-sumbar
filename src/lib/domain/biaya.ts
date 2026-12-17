import { bulatkan, jarakJalanKm, type Titik } from "./geo";

export type ItemBiaya = { kode: string; nama?: string; beratKg: number };
export type RincianBiaya = {
  perJenis: { kode: string; nama?: string; beratKg: number; hargaPerKg: number; subtotal: number }[];
  biayaLimbah: number;
  jarakKm: number;
  biayaAngkutPerKm: number;
  biayaAngkut: number;
  subtotal: number;
  biayaMinimum: number;
  minimumDiterapkan: boolean;
  total: number;
};

/**
 * biayaLimbah = Σ (beratKg_i × hargaPerKg[jenis_i])
 * jarakKm     = haversine × 1,3
 * biayaAngkut = jarakKm × 2 × biayaAngkutPerKm
 * total       = max(biayaLimbah + biayaAngkut, biayaMinimum)
 */
export function hitungBiaya(params: {
  items: ItemBiaya[];
  tarif: Record<string, number>;
  asal: Titik;
  depot: Titik;
  biayaAngkutPerKm: number;
  biayaMinimum: number;
}): RincianBiaya {
  const { items, tarif, asal, depot, biayaAngkutPerKm, biayaMinimum } = params;
  const perJenis = items.map((it) => {
    const harga = tarif[it.kode];
    if (harga === undefined) throw new Error(`Tarif untuk ${it.kode} tidak tersedia`);
    return { kode: it.kode, nama: it.nama, beratKg: it.beratKg, hargaPerKg: harga, subtotal: Math.round(it.beratKg * harga) };
  });
  const biayaLimbah = perJenis.reduce((s, p) => s + p.subtotal, 0);
  const jarakKm = bulatkan(jarakJalanKm(asal, depot), 1);
  const biayaAngkut = Math.round(jarakKm * 2 * biayaAngkutPerKm);
  const subtotal = biayaLimbah + biayaAngkut;
  const total = Math.max(subtotal, biayaMinimum);
  return {
    perJenis,
    biayaLimbah,
    jarakKm,
    biayaAngkutPerKm,
    biayaAngkut,
    subtotal,
    biayaMinimum,
    minimumDiterapkan: subtotal < biayaMinimum,
    total,
  };
}
