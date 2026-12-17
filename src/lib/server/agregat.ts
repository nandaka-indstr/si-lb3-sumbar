import "server-only";
import { prisma } from "@/lib/db";
import { bulanKey } from "@/lib/waktu";

export type BarisSetoran = {
  permintaanId: number;
  tanggal: Date;
  bulan: string;
  penghasilId: number;
  penghasil: string;
  tipe: string;
  wilayahId: number;
  wilayah: string;
  pengelolaId: number;
  pengelola: string;
  fasilitasId: number | null;
  fasilitas: string | null;
  kode: string;
  nama: string;
  kategori: number;
  beratKg: number;
  hasil: string;
};

/**
 * Data setoran tingkat item (limbah yang sudah diverifikasi DLH, termasuk TIDAK_SESUAI bila diminta).
 * Berat item diskalakan ke berat aktual hasil verifikasi.
 */
export async function dataSetoran(f: { dari?: Date; sampai?: Date; wilayahId?: number; kode?: string; termasukTidakSesuai?: boolean } = {}): Promise<BarisSetoran[]> {
  const rows = await prisma.permintaan.findMany({
    where: {
      status: { in: f.termasukTidakSesuai ? ["DIVERIFIKASI", "SELESAI", "TIDAK_SESUAI"] : ["DIVERIFIKASI", "SELESAI"] },
      verifikasi: { waktu: { ...(f.dari ? { gte: f.dari } : {}), ...(f.sampai ? { lt: f.sampai } : {}) } },
      ...(f.wilayahId ? { penghasil: { wilayahId: f.wilayahId } } : {}),
    },
    include: {
      penghasil: { include: { wilayah: true } },
      pengelola: true,
      items: { include: { jenisLimbah: true } },
      verifikasi: true,
      manifes: { include: { fasilitas: true } },
    },
  });
  const out: BarisSetoran[] = [];
  for (const p of rows) {
    const total = p.items.reduce((s, i) => s + i.beratKgDiminta, 0) || 1;
    const faktor = (p.verifikasi?.beratAktualKg ?? total) / total;
    for (const i of p.items) {
      if (f.kode && i.jenisLimbah.kode !== f.kode) continue;
      out.push({
        permintaanId: p.id,
        tanggal: p.verifikasi!.waktu,
        bulan: bulanKey(p.verifikasi!.waktu),
        penghasilId: p.penghasilId,
        penghasil: p.penghasil.nama,
        tipe: p.penghasil.tipe,
        wilayahId: p.penghasil.wilayahId,
        wilayah: p.penghasil.wilayah.nama,
        pengelolaId: p.pengelolaId,
        pengelola: p.pengelola.nama,
        fasilitasId: p.manifes?.fasilitasId ?? null,
        fasilitas: p.manifes?.fasilitas?.nama ?? null,
        kode: i.jenisLimbah.kode,
        nama: i.jenisLimbah.nama,
        kategori: i.jenisLimbah.kategori,
        beratKg: i.beratKgDiminta * faktor,
        hasil: p.verifikasi!.hasil,
      });
    }
  }
  return out;
}

export function jumlahkan<T>(rows: T[], key: (r: T) => string, nilai: (r: T) => number) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + nilai(r));
  return m;
}
