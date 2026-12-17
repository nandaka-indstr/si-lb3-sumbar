import { AMBANG_KAPASITAS_KUNING, AMBANG_KAPASITAS_MERAH, KENDARAAN_INFEKSIUS, KODE_INFEKSIUS, PERINGATAN_DOKUMEN_HARI } from "@/config/regulasi";

const HARI = 86_400_000;

export function levelKapasitas(persen: number): "AMAN" | "KUNING" | "MERAH" {
  if (persen >= AMBANG_KAPASITAS_MERAH) return "MERAH";
  if (persen >= AMBANG_KAPASITAS_KUNING) return "KUNING";
  return "AMAN";
}

export function hitungKapasitasArea(kapasitasKg: number, batch: { beratKg: number; status: string }[]) {
  const terpakai = batch.filter((b) => b.status === "DITERIMA" || b.status === "DIPROSES").reduce((s, b) => s + b.beratKg, 0);
  const persen = kapasitasKg > 0 ? (terpakai / kapasitasKg) * 100 : 0;
  return { kapasitasKg, terpakai, tersisa: Math.max(0, kapasitasKg - terpakai), persen, level: levelKapasitas(persen) };
}

/** Cek apakah penerimaan tambahan akan melebihi kapasitas area. */
export function cekPenerimaan(kapasitasKg: number, terpakai: number, tambahanKg: number) {
  const setelah = terpakai + tambahanKg;
  const persenSetelah = kapasitasKg > 0 ? (setelah / kapasitasKg) * 100 : 100;
  return { setelah, persenSetelah, melebihi: setelah > kapasitasKg, level: levelKapasitas(persenSetelah) };
}

/** Terpakai pada tanggal d (untuk tren). */
export function terpakaiPadaTanggal(
  d: Date,
  batch: { beratKg: number; tanggalPenerimaan: Date; status: string; tanggalProses: Date | null }[],
) {
  return batch
    .filter((b) => b.tanggalPenerimaan <= d && !(b.status === "SELESAI" && b.tanggalProses && b.tanggalProses <= d))
    .reduce((s, b) => s + b.beratKg, 0);
}

export type StatusDokumen = "BERLAKU" | "SEGERA" | "KEDALUWARSA";
export function statusDokumen(berlakuSampai: Date, now: Date): { status: StatusDokumen; sisaHari: number } {
  const sisaHari = Math.floor((berlakuSampai.getTime() - now.getTime()) / HARI);
  if (berlakuSampai.getTime() < now.getTime()) return { status: "KEDALUWARSA", sisaHari };
  if (sisaHari <= PERINGATAN_DOKUMEN_HARI) return { status: "SEGERA", sisaHari };
  return { status: "BERLAKU", sisaHari };
}

export const DOKUMEN_WAJIB: Record<string, string[][]> = {
  // setiap elemen = salah satu dari (OR), semua elemen wajib (AND)
  PENGEMUDI: [["SIM_B1_UMUM", "SIM_B2_UMUM"], ["SERTIFIKAT_PENGANGKUTAN_B3"]],
  PETUGAS: [["SERTIFIKAT_PENGANGKUTAN_B3", "SERTIFIKAT_TANGGAP_DARURAT"]],
};

/** Personel bisa ditugaskan pada tanggal tertentu bila dokumen wajib berlaku. */
export function cekKelayakanPersonel(
  p: { jenis: string; aktif: boolean; dokumen: { jenis: string; berlakuSampai: Date }[] },
  tanggal: Date,
): string[] {
  const err: string[] = [];
  if (!p.aktif) err.push("Personel tidak aktif");
  for (const grup of DOKUMEN_WAJIB[p.jenis] ?? []) {
    const ok = p.dokumen.some((d) => grup.includes(d.jenis) && d.berlakuSampai.getTime() >= tanggal.getTime());
    if (!ok) err.push(`Dokumen ${grup.map((g) => g.replaceAll("_", " ")).join(" / ")} tidak ada atau kedaluwarsa`);
  }
  return err;
}

export type KendaraanCek = {
  id: number;
  jenis: string;
  kapasitasKg: number;
  jenisLimbahDiizinkan: string[];
  izinAngkutBerlakuSampai: Date;
  status: string;
};

export function cekKelayakanKendaraan(k: KendaraanCek, tanggal: Date, kodeLimbah: string[], muatanHariItuKg: number, beratBaruKg: number): string[] {
  const err: string[] = [];
  if (k.status === "PERAWATAN") err.push("Kendaraan sedang perawatan");
  if (k.izinAngkutBerlakuSampai.getTime() < tanggal.getTime()) err.push("Izin angkut kendaraan kedaluwarsa pada tanggal jemput");
  const tidakDiizinkan = kodeLimbah.filter((c) => !k.jenisLimbahDiizinkan.includes(c));
  if (tidakDiizinkan.length) err.push(`Jenis limbah tidak diizinkan: ${tidakDiizinkan.join(", ")}`);
  if (kodeLimbah.includes(KODE_INFEKSIUS) && !KENDARAAN_INFEKSIUS.includes(k.jenis))
    err.push("Limbah infeksius (A337-1) wajib box berpendingin / truk box tertutup");
  if (muatanHariItuKg + beratBaruKg > k.kapasitasKg)
    err.push(`Kapasitas terlampaui: ${Math.round(muatanHariItuKg + beratBaruKg)} kg > ${k.kapasitasKg} kg`);
  return err;
}

export type PenugasanLain = { kendaraanId: number; pengemudiId: number; petugasId: number; beratKg: number };

/** Validasi lengkap form penugasan (double-booking, kapasitas, izin, dokumen kompetensi). */
export function validasiPenugasan(params: {
  tanggal: Date;
  kodeLimbah: string[];
  beratKg: number;
  kendaraan: KendaraanCek;
  pengemudi: { id: number; jenis: string; aktif: boolean; dokumen: { jenis: string; berlakuSampai: Date }[] };
  petugas: { id: number; jenis: string; aktif: boolean; dokumen: { jenis: string; berlakuSampai: Date }[] };
  penugasanLainHariItu: PenugasanLain[];
}): string[] {
  const { tanggal, kodeLimbah, beratKg, kendaraan, pengemudi, petugas, penugasanLainHariItu: lain } = params;
  const err: string[] = [];
  const muatan = lain.filter((l) => l.kendaraanId === kendaraan.id).reduce((s, l) => s + l.beratKg, 0);
  err.push(...cekKelayakanKendaraan(kendaraan, tanggal, kodeLimbah, muatan, beratKg));
  if (pengemudi.jenis !== "PENGEMUDI") err.push("Personel yang dipilih sebagai pengemudi bukan pengemudi");
  if (petugas.jenis !== "PETUGAS") err.push("Personel yang dipilih sebagai petugas bukan petugas");
  err.push(...cekKelayakanPersonel(pengemudi, tanggal).map((e) => `Pengemudi: ${e}`));
  err.push(...cekKelayakanPersonel(petugas, tanggal).map((e) => `Petugas: ${e}`));
  // double-booking: personel yang sama di kendaraan lain pada hari yang sama
  if (lain.some((l) => l.kendaraanId !== kendaraan.id && (l.pengemudiId === pengemudi.id || l.petugasId === pengemudi.id)))
    err.push("Pengemudi sudah bertugas di kendaraan lain pada tanggal tersebut (double-booking)");
  if (lain.some((l) => l.kendaraanId !== kendaraan.id && (l.pengemudiId === petugas.id || l.petugasId === petugas.id)))
    err.push("Petugas sudah bertugas di kendaraan lain pada tanggal tersebut (double-booking)");
  return err;
}

/** Utilisasi armada = muatan terjadwal ÷ kapasitas kendaraan per hari. */
export function utilisasiArmada(kapasitasTotalKg: number, muatanTerjadwalKg: number) {
  return kapasitasTotalKg > 0 ? (muatanTerjadwalKg / kapasitasTotalKg) * 100 : 0;
}

/** Tanggal jemput tercepat (≥ tanggal diminta) di mana ada kendaraan cocok dengan sisa kapasitas. */
export function jadwalTercepat(params: {
  mulai: Date; // awal hari WIB
  kodeLimbah: string[];
  beratKg: number;
  kendaraan: KendaraanCek[];
  muatanPerKendaraanPerHari: (kendaraanId: number, hariKey: string) => number;
  hariKey: (d: Date) => string;
  maksHari?: number;
}): Date | null {
  const maks = params.maksHari ?? 14;
  for (let i = 0; i < maks; i++) {
    const d = new Date(params.mulai.getTime() + i * HARI);
    const ok = params.kendaraan.some(
      (k) => cekKelayakanKendaraan(k, d, params.kodeLimbah, params.muatanPerKendaraanPerHari(k.id, params.hariKey(d)), params.beratKg).length === 0,
    );
    if (ok) return d;
  }
  return null;
}
