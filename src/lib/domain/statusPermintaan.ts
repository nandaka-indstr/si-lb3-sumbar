import type { Peran, StatusManifes, StatusPermintaan } from "./konstanta";

type Transisi = { dari: StatusPermintaan[]; ke: StatusPermintaan; peran: Peran[] | "SISTEM" };

/** State machine permintaan penjemputan (bagian 5.6). */
export const TRANSISI_PERMINTAAN: Transisi[] = [
  { dari: ["DIAJUKAN"], ke: "DITERIMA", peran: ["PENGELOLA"] },
  { dari: ["DIAJUKAN"], ke: "DITOLAK", peran: ["PENGELOLA"] },
  { dari: ["DIAJUKAN", "DITERIMA"], ke: "DIBATALKAN", peran: ["PENGHASIL"] },
  { dari: ["DITERIMA", "DIJADWALKAN"], ke: "DIJADWALKAN", peran: ["PENGELOLA"] },
  { dari: ["DIJADWALKAN"], ke: "DIJEMPUT", peran: ["PENGELOLA"] },
  { dari: ["DIJEMPUT"], ke: "DALAM_PERJALANAN", peran: ["PENGELOLA"] },
  { dari: ["DALAM_PERJALANAN"], ke: "TIBA_DI_FASILITAS", peran: "SISTEM" },
  { dari: ["TIBA_DI_FASILITAS"], ke: "DIVERIFIKASI", peran: ["DLH"] },
  { dari: ["TIBA_DI_FASILITAS"], ke: "TIDAK_SESUAI", peran: ["DLH"] },
  { dari: ["DIVERIFIKASI"], ke: "SELESAI", peran: ["DLH"] },
];

export class TransisiError extends Error {}

export function bolehTransisi(dari: string, ke: StatusPermintaan, peran: Peran | "SISTEM"): boolean {
  return TRANSISI_PERMINTAAN.some(
    (t) => t.ke === ke && t.dari.includes(dari as StatusPermintaan) && (t.peran === "SISTEM" ? peran === "SISTEM" : peran === "SISTEM" || t.peran.includes(peran)),
  );
}

export function validasiTransisi(dari: string, ke: StatusPermintaan, peran: Peran | "SISTEM"): void {
  if (!bolehTransisi(dari, ke, peran)) {
    throw new TransisiError(`Perubahan status dari ${dari} ke ${ke} tidak diizinkan untuk peran ${peran}`);
  }
}

/** Kolom timestamp untuk tiap status (untuk timeline). */
export const KOLOM_WAKTU: Partial<Record<StatusPermintaan, string>> = {
  DIAJUKAN: "diajukanAt",
  DITERIMA: "diterimaAt",
  DITOLAK: "ditolakAt",
  DIBATALKAN: "dibatalkanAt",
  DIJADWALKAN: "dijadwalkanAt",
  DIJEMPUT: "dijemputAt",
  DALAM_PERJALANAN: "berangkatAt",
  TIBA_DI_FASILITAS: "tibaAt",
  DIVERIFIKASI: "diverifikasiAt",
  TIDAK_SESUAI: "tidakSesuaiAt",
  SELESAI: "selesaiAt",
};

export const URUTAN_TIMELINE: StatusPermintaan[] = [
  "DIAJUKAN",
  "DITERIMA",
  "DIJADWALKAN",
  "DIJEMPUT",
  "DALAM_PERJALANAN",
  "TIBA_DI_FASILITAS",
  "DIVERIFIKASI",
  "SELESAI",
];

type TransisiManifes = { dari: StatusManifes[]; ke: StatusManifes; peran: Peran[] };
export const TRANSISI_MANIFES: TransisiManifes[] = [
  { dari: ["DRAFT"], ke: "MENUNGGU_PERSETUJUAN_PENGIRIM", peran: ["PENGELOLA"] },
  { dari: ["MENUNGGU_PERSETUJUAN_PENGIRIM"], ke: "DISETUJUI_PENGIRIM", peran: ["PENGHASIL"] },
  { dari: ["DISETUJUI_PENGIRIM"], ke: "DITERIMA_PENERIMA", peran: ["DLH"] },
  { dari: ["DISETUJUI_PENGIRIM"], ke: "DITOLAK_PENERIMA", peran: ["DLH"] },
];

export function validasiTransisiManifes(dari: string, ke: StatusManifes, peran: Peran): void {
  const ok = TRANSISI_MANIFES.some((t) => t.ke === ke && t.dari.includes(dari as StatusManifes) && t.peran.includes(peran));
  if (!ok) throw new TransisiError(`Status manifes tidak dapat diubah dari ${dari} ke ${ke} oleh ${peran}`);
}
