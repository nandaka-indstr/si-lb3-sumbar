export type MarkerPeta = {
  id: string;
  lat: number;
  lng: number;
  warna: string;
  label?: string;
  popup?: string[];
  radius?: number;
  jenis?: "titik" | "truk";
};

export type GarisPeta = {
  id: string;
  titik: [number, number][];
  warna: string;
  tebal?: number;
  opasitas?: number;
  putus?: boolean;
  label?: string;
};

export type PetaProps = {
  markers?: MarkerPeta[];
  garis?: GarisPeta[];
  center?: [number, number];
  zoom?: number;
  tinggi?: number;
  fit?: boolean;
  fitKey?: string;
  legenda?: { warna: string; label: string }[];
};

export const WARNA_PETA = {
  industri: "#2563eb",
  rs: "#db2777",
  pengelola: "#3ddc97",
  fasilitas: "#7c3aed",
  siaga: "#16a34a",
  jalan: "#f59e0b",
  tiba: "#2563eb",
  terlambat: "#dc2626",
};
