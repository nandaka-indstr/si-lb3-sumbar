import { FAKTOR_KELOK_JALAN } from "@/config/regulasi";

export type Titik = { lat: number; lng: number };

/** Jarak garis lurus (km) dengan rumus haversine. */
export function haversineKm(a: Titik, b: Titik): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Perkiraan jarak jalan = haversine × faktor kelok (1,3). */
export function jarakJalanKm(a: Titik, b: Titik): number {
  return haversineKm(a, b) * FAKTOR_KELOK_JALAN;
}

export function bulatkan(n: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}
