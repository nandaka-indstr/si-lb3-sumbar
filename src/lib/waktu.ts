/** Utilitas waktu zona Asia/Jakarta (WIB, UTC+7, tanpa DST). */
export const TZ = "Asia/Jakarta";
const OFFSET = 7 * 3600_000;
export const HARI_MS = 86_400_000;

/** 'YYYY-MM-DD' menurut WIB. */
export function hariKey(d: Date): string {
  return new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
}

/** Awal hari WIB (00:00 WIB) untuk tanggal d. */
export function awalHari(d: Date): Date {
  const k = hariKey(d);
  return new Date(`${k}T00:00:00+07:00`);
}

/** Parse 'YYYY-MM-DD' sebagai awal hari WIB. */
export function dariHariKey(k: string): Date {
  return new Date(`${k}T00:00:00+07:00`);
}

export function tambahHari(d: Date, n: number): Date {
  return new Date(d.getTime() + n * HARI_MS);
}

/** 'YYYY-MM' menurut WIB. */
export function bulanKey(d: Date): string {
  return hariKey(d).slice(0, 7);
}

/** Awal minggu (Senin) WIB. */
export function awalMinggu(d: Date): Date {
  const a = awalHari(d);
  const dow = new Date(a.getTime() + OFFSET).getUTCDay(); // 0 = Minggu
  const geser = (dow + 6) % 7;
  return tambahHari(a, -geser);
}

/** 12 bulan terakhir (termasuk bulan ini) sebagai 'YYYY-MM'. */
export function duaBelasBulan(now: Date): string[] {
  const [y, m] = bulanKey(now).split("-").map(Number);
  const out: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(dt.toISOString().slice(0, 7));
  }
  return out;
}

/** 'YYYY-MM-DDTHH:mm' untuk input datetime-local (WIB). */
export function keInputDatetime(d: Date): string {
  return new Date(d.getTime() + OFFSET).toISOString().slice(0, 16);
}
export function dariInputDatetime(s: string): Date {
  return new Date(`${s}:00+07:00`);
}
