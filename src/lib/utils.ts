import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type HasilAksi = { ok: boolean; pesan: string; redirect?: string; data?: unknown } | null;

export function pesanError(e: unknown): string {
  if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
  if (e instanceof Error) return e.message;
  return "Terjadi kesalahan tak terduga.";
}

/** Paginasi sederhana di sisi server. */
export function paginasi<T>(rows: T[], halaman: number, perHalaman = 10) {
  const total = rows.length;
  const jumlahHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const h = Math.min(Math.max(1, halaman || 1), jumlahHalaman);
  return { rows: rows.slice((h - 1) * perHalaman, h * perHalaman), total, halaman: h, jumlahHalaman, perHalaman };
}

export function str(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",;\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function keCsv(header: string[], rows: unknown[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n");
}
