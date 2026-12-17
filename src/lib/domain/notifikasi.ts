/** Helper murni untuk mesin notifikasi: pembuat kunci unik (idempoten). */

export const kunci = {
  batasSimpan: (stokId: number, label: string) => `BATAS_SIMPAN:${stokId}:${label}`,
  terlambatJemput: (permintaanId: number) => `TERLAMBAT_JEMPUT:${permintaanId}`,
  terlambatPerjalanan: (perjalananId: number) => `TERLAMBAT_PERJALANAN:${perjalananId}`,
  jadwal: (permintaanId: number, label: "DIJADWALKAN" | "H-1" | "H-0") => `JADWAL:${permintaanId}:${label}`,
  dokumenPersonel: (dokId: number, label: "SEGERA" | "KEDALUWARSA") => `DOK:${dokId}:${label}`,
  izinKendaraan: (kendaraanId: number, label: "SEGERA" | "KEDALUWARSA") => `IZIN_KENDARAAN:${kendaraanId}:${label}`,
  kapasitas: (areaId: number, hariKey: string) => `KAPASITAS:${areaId}:${hariKey}`,
  tiba: (permintaanId: number) => `TIBA:${permintaanId}`,
};

export function labelPengingat(label: string): string {
  if (label === "LEWAT") return "telah melewati batas simpan";
  if (label === "H-0") return "jatuh tempo hari ini";
  if (label.startsWith("H-")) return `jatuh tempo ${label.slice(2)} hari lagi`;
  return `jatuh tempo dalam ${label}`;
}
