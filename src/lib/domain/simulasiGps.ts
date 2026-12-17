import { AMBANG_TERLAMBAT_MENIT, KECEPATAN_RATA_KMJ } from "@/config/regulasi";
import { haversineKm, jarakJalanKm, type Titik } from "./geo";

export type Koordinat = [number, number]; // [lat, lng]

/**
 * Membuat polyline rute simulasi dari asal ke tujuan dengan sedikit lengkungan
 * (supaya tidak terlihat seperti garis lurus), n titik.
 */
export function buatRuteSimulasi(titik: Titik[], perSegmen = 12): Koordinat[] {
  const hasil: Koordinat[] = [];
  for (let s = 0; s < titik.length - 1; s++) {
    const a = titik[s];
    const b = titik[s + 1];
    const dLat = b.lat - a.lat;
    const dLng = b.lng - a.lng;
    const amp = 0.08; // proporsi lengkungan
    for (let i = 0; i <= perSegmen; i++) {
      if (s > 0 && i === 0) continue;
      const t = i / perSegmen;
      const off = Math.sin(t * Math.PI) * amp * (s % 2 === 0 ? 1 : -1);
      hasil.push([a.lat + dLat * t - dLng * off, a.lng + dLng * t + dLat * off]);
    }
  }
  return hasil;
}

export function panjangPolylineKm(rute: Koordinat[]): number {
  let t = 0;
  for (let i = 0; i < rute.length - 1; i++) t += haversineKm({ lat: rute[i][0], lng: rute[i][1] }, { lat: rute[i + 1][0], lng: rute[i + 1][1] });
  return t;
}

/** Durasi rencana (menit simulasi) berdasarkan jarak jalan & kecepatan rata-rata. */
export function durasiRencanaMenit(asal: Titik, tujuan: Titik): number {
  return Math.max(10, (jarakJalanKm(asal, tujuan) / KECEPATAN_RATA_KMJ) * 60);
}

export type StatusSimulasi = {
  progress: number; // 0..1
  menitSimulasiBerlalu: number;
  durasiEfektifMenit: number;
  etaRencana: Date; // waktu nyata
  etaPerkiraan: Date; // waktu nyata
  terlambatMenit: number; // menit simulasi melewati rencana (0 bila belum)
  terlambat: boolean; // > ambang 30 menit
  tiba: boolean;
};

/**
 * progress = (sekarang − waktuBerangkat) × SIMULASI_KECEPATAN / durasi
 * Skenario terlambat: durasi efektif = durasi × 1,5.
 */
export function hitungSimulasi(params: {
  now: Date;
  waktuBerangkat: Date;
  durasiRencanaMenit: number;
  kecepatanSimulasi: number;
  skenarioTerlambat: boolean;
}): StatusSimulasi {
  const { now, waktuBerangkat, durasiRencanaMenit: dur, kecepatanSimulasi: k, skenarioTerlambat } = params;
  const durasiEfektif = dur * (skenarioTerlambat ? 1.5 : 1);
  const menitNyata = Math.max(0, (now.getTime() - waktuBerangkat.getTime()) / 60_000);
  const menitSim = menitNyata * k;
  const progress = Math.min(1, menitSim / durasiEfektif);
  const etaRencana = new Date(waktuBerangkat.getTime() + (dur / k) * 60_000);
  const etaPerkiraan = new Date(waktuBerangkat.getTime() + (durasiEfektif / k) * 60_000);
  const terlambatMenit = Math.max(0, Math.min(menitSim, durasiEfektif) - dur);
  return {
    progress,
    menitSimulasiBerlalu: menitSim,
    durasiEfektifMenit: durasiEfektif,
    etaRencana,
    etaPerkiraan,
    terlambatMenit,
    terlambat: terlambatMenit > AMBANG_TERLAMBAT_MENIT,
    tiba: progress >= 1,
  };
}

/** Interpolasi posisi sepanjang polyline berdasarkan progress (proporsional jarak). */
export function posisiPadaRute(rute: Koordinat[], progress: number): { lat: number; lng: number; bearing: number } {
  if (rute.length === 0) return { lat: 0, lng: 0, bearing: 0 };
  if (rute.length === 1 || progress <= 0) return { lat: rute[0][0], lng: rute[0][1], bearing: bearing(rute[0], rute[1] ?? rute[0]) };
  const seg: number[] = [];
  for (let i = 0; i < rute.length - 1; i++) seg.push(haversineKm({ lat: rute[i][0], lng: rute[i][1] }, { lat: rute[i + 1][0], lng: rute[i + 1][1] }));
  const total = seg.reduce((s, x) => s + x, 0);
  if (progress >= 1 || total === 0) {
    const n = rute.length - 1;
    return { lat: rute[n][0], lng: rute[n][1], bearing: bearing(rute[n - 1], rute[n]) };
  }
  let target = total * progress;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i]) {
      const t = seg[i] === 0 ? 0 : target / seg[i];
      const a = rute[i];
      const b = rute[i + 1];
      return { lat: a[0] + (b[0] - a[0]) * t, lng: a[1] + (b[1] - a[1]) * t, bearing: bearing(a, b) };
    }
    target -= seg[i];
  }
  const n = rute.length - 1;
  return { lat: rute[n][0], lng: rute[n][1], bearing: 0 };
}

function bearing(a: Koordinat, b: Koordinat): number {
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
}

/** Log tracking paling sering 1 titik per menit nyata. */
export function perluLogBaru(terakhir: Date | null, now: Date): boolean {
  return !terakhir || now.getTime() - terakhir.getTime() >= 60_000;
}
