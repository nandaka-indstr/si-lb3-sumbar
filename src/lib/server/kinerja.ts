import "server-only";
import { prisma } from "@/lib/db";
import { bulanKey, duaBelasBulan } from "@/lib/waktu";

export type Kinerja = {
  pengelolaId: number;
  orderSelesai: number;
  orderDiangkut: number;
  tonaseKg: number;
  ketepatanPersen: number;
  leadTimeJam: number;
  kesesuaianPersen: number;
  tren: { bulan: string; order: number; tonaseKg: number; ketepatan: number; kesesuaian: number }[];
};

/** KPI kinerja pengelola dari riwayat transaksi (dipakai K3 dan kartu kinerja P1). */
export async function hitungKinerja(pengelolaIds?: number[], now = new Date()): Promise<Map<number, Kinerja>> {
  const rows = await prisma.permintaan.findMany({
    where: {
      ...(pengelolaIds ? { pengelolaId: { in: pengelolaIds } } : {}),
      dijemputAt: { not: null },
    },
    select: {
      pengelolaId: true,
      status: true,
      diajukanAt: true,
      dijemputAt: true,
      terlambat: true,
      verifikasi: { select: { hasil: true, beratAktualKg: true, waktu: true } },
      serahTerima: { where: { tahap: "PENJEMPUTAN" }, select: { beratTerukurKg: true } },
    },
  });
  const bulan = duaBelasBulan(now);
  const hasil = new Map<number, Kinerja>();
  const ids = pengelolaIds ?? [...new Set(rows.map((r) => r.pengelolaId))];
  for (const id of ids) {
    const rs = rows.filter((r) => r.pengelolaId === id);
    const terverifikasi = rs.filter((r) => r.verifikasi);
    const sesuai = terverifikasi.filter((r) => r.verifikasi!.hasil !== "TIDAK_SESUAI");
    const tepat = rs.filter((r) => !r.terlambat);
    const lead = rs.map((r) => (r.dijemputAt!.getTime() - r.diajukanAt.getTime()) / 3_600_000);
    const tren = bulan.map((b) => {
      const di = rs.filter((r) => bulanKey(r.dijemputAt!) === b);
      const ver = di.filter((r) => r.verifikasi);
      return {
        bulan: b,
        order: di.length,
        tonaseKg: di.reduce((s, r) => s + (r.verifikasi?.beratAktualKg ?? r.serahTerima[0]?.beratTerukurKg ?? 0), 0),
        ketepatan: di.length ? (di.filter((r) => !r.terlambat).length / di.length) * 100 : 0,
        kesesuaian: ver.length ? (ver.filter((r) => r.verifikasi!.hasil !== "TIDAK_SESUAI").length / ver.length) * 100 : 0,
      };
    });
    hasil.set(id, {
      pengelolaId: id,
      orderSelesai: rs.filter((r) => r.status === "SELESAI" || r.status === "DIVERIFIKASI").length,
      orderDiangkut: rs.length,
      tonaseKg: terverifikasi.reduce((s, r) => s + r.verifikasi!.beratAktualKg, 0),
      ketepatanPersen: rs.length ? (tepat.length / rs.length) * 100 : 0,
      leadTimeJam: lead.length ? lead.reduce((s, x) => s + x, 0) / lead.length : 0,
      kesesuaianPersen: terverifikasi.length ? (sesuai.length / terverifikasi.length) * 100 : 0,
      tren,
    });
  }
  return hasil;
}
