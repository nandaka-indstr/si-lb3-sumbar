import { TZ } from "./waktu";

export function rupiah(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "-";
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export function angka(n: number | null | undefined, d = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "-";
  return n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
}

export function berat(kg: number | null | undefined): string {
  if (kg === null || kg === undefined) return "-";
  if (Math.abs(kg) >= 1000) return `${angka(kg / 1000, 2)} ton`;
  return `${angka(kg, kg % 1 === 0 ? 0 : 1)} kg`;
}

export function persen(n: number | null | undefined, d = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "-";
  return `${angka(n, d)}%`;
}

export function tanggal(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });
}

export function tanggalPendek(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" });
}

export function tanggalWaktu(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleString("id-ID", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " WIB";
}

export function jam(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleTimeString("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
}

export function hariNama(d: Date): string {
  return d.toLocaleDateString("id-ID", { timeZone: TZ, weekday: "long", day: "numeric", month: "short" });
}

export function namaBulan(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" });
}

export function relatif(d: Date | string): string {
  const ms = Date.now() - new Date(d).getTime();
  const m = Math.round(ms / 60000);
  if (Math.abs(m) < 1) return "baru saja";
  if (m < 60 && m > 0) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 24 && h > 0) return `${h} jam lalu`;
  const dd = Math.round(h / 24);
  if (dd < 30 && dd > 0) return `${dd} hari lalu`;
  return tanggalPendek(d);
}

export function durasi(menit: number): string {
  const j = Math.floor(menit / 60);
  const m = Math.round(menit % 60);
  return j > 0 ? `${j} j ${m} m` : `${m} menit`;
}
