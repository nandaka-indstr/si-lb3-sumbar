import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

/** IP klien (Vercel mengisi x-forwarded-for). */
export async function ipKlien(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "lokal").trim().slice(0, 64);
}

/**
 * Pembatasan percobaan berbasis tabel (bekerja di serverless karena tidak bergantung memori proses).
 * Mengembalikan true bila salah satu kunci sudah mencapai batas dalam jendela waktu.
 */
export async function terlaluBanyak(kunci: { kunci: string; maks: number }[], jendelaMenit: number): Promise<boolean> {
  const sejak = new Date(Date.now() - jendelaMenit * 60_000);
  for (const k of kunci) {
    const n = await prisma.percobaanLogin.count({ where: { kunci: k.kunci, waktu: { gte: sejak } } });
    if (n >= k.maks) return true;
  }
  return false;
}

export async function catatPercobaan(kunci: string[]) {
  await prisma.percobaanLogin.createMany({ data: kunci.map((k) => ({ kunci: k })) });
  // bersihkan catatan lama sesekali
  if (Math.random() < 0.05) await prisma.percobaanLogin.deleteMany({ where: { waktu: { lt: new Date(Date.now() - 24 * 3600_000) } } });
}

export async function hapusPercobaan(kunci: string) {
  await prisma.percobaanLogin.deleteMany({ where: { kunci } });
}
