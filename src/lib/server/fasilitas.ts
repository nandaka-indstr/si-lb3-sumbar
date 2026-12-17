import "server-only";
import { prisma } from "@/lib/db";
import { hitungKapasitasArea } from "@/lib/domain/kapasitas";
import { kelompokAreaUntuk } from "@/config/regulasi";

export async function kapasitasFasilitas() {
  const fas = await prisma.fasilitas.findMany({
    include: { wilayah: true, area: { include: { batch: { select: { beratKg: true, status: true, tanggalPenerimaan: true, tanggalProses: true } } } } },
    orderBy: { id: "asc" },
  });
  return fas.map((f) => {
    const area = f.area.map((a) => ({ ...a, kap: hitungKapasitasArea(a.kapasitasKg, a.batch) }));
    const kapasitasKg = area.reduce((s, a) => s + a.kapasitasKg, 0);
    const terpakai = area.reduce((s, a) => s + a.kap.terpakai, 0);
    return { ...f, area, kapasitasKg, terpakai, tersisa: kapasitasKg - terpakai, persen: kapasitasKg ? (terpakai / kapasitasKg) * 100 : 0 };
  });
}

/** Kebutuhan ruang per kelompok area untuk item suatu permintaan (diskalakan ke berat aktual). */
export function kebutuhanPerKelompok(items: { beratKgDiminta: number; jenisLimbah: { kode: string } }[], beratAktual: number) {
  const total = items.reduce((s, i) => s + i.beratKgDiminta, 0) || 1;
  const m: Record<string, number> = {};
  for (const i of items) {
    const k = kelompokAreaUntuk(i.jenisLimbah.kode);
    m[k] = (m[k] ?? 0) + (i.beratKgDiminta / total) * beratAktual;
  }
  return m;
}
