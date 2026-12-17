import "server-only";
import { prisma } from "@/lib/db";

function tahunWib(d = new Date()) {
  return new Date(d.getTime() + 7 * 3600_000).getUTCFullYear();
}

async function berikutnya(prefix: "REQ" | "MNF" | "BTH", ambil: (awalan: string) => Promise<string | null>) {
  const y = tahunWib();
  const awalan = prefix === "BTH" ? "BTH-" : `${prefix}-${y}-`;
  const terakhir = await ambil(awalan);
  const n = terakhir ? Number(terakhir.slice(awalan.length)) + 1 : 1;
  return `${awalan}${String(n).padStart(5, "0")}`;
}

export function kodePermintaanBaru() {
  return berikutnya("REQ", async (a) => (await prisma.permintaan.findFirst({ where: { kode: { startsWith: a } }, orderBy: { kode: "desc" }, select: { kode: true } }))?.kode ?? null);
}
export function nomorManifesBaru() {
  return berikutnya("MNF", async (a) => (await prisma.manifes.findFirst({ where: { nomor: { startsWith: a } }, orderBy: { nomor: "desc" }, select: { nomor: true } }))?.nomor ?? null);
}
export function kodeBatchBaru() {
  return berikutnya("BTH", async (a) => (await prisma.batchPengelolaan.findFirst({ where: { kode: { startsWith: a } }, orderBy: { kode: "desc" }, select: { kode: true } }))?.kode ?? null);
}
