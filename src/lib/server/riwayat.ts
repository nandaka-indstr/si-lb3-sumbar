import "server-only";
import { prisma } from "@/lib/db";
import { dariHariKey, tambahHari } from "@/lib/waktu";

type Params = Record<string, string | string[] | undefined>;
const s = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Riwayat permintaan dengan filter (dipakai halaman P3 & ekspor CSV). */
export async function riwayatPermintaan(where: { penghasilId?: number; pengelolaId?: number }, sp: Params) {
  const dari = s(sp.dari);
  const sampai = s(sp.sampai);
  const status = s(sp.status);
  const jenis = s(sp.jenis);
  const pengelola = Number(s(sp.pengelola)) || undefined;
  const penghasil = Number(s(sp.penghasil)) || undefined;
  const q = s(sp.q).toLowerCase();
  const rows = await prisma.permintaan.findMany({
    where: {
      ...where,
      ...(status ? { status } : {}),
      ...(pengelola ? { pengelolaId: pengelola } : {}),
      ...(penghasil ? { penghasilId: penghasil } : {}),
      ...(jenis ? { items: { some: { jenisLimbah: { kode: jenis } } } } : {}),
      ...(dari || sampai
        ? { diajukanAt: { ...(dari ? { gte: dariHariKey(dari) } : {}), ...(sampai ? { lt: tambahHari(dariHariKey(sampai), 1) } : {}) } }
        : {}),
    },
    include: {
      pengelola: { select: { nama: true } },
      penghasil: { select: { nama: true } },
      items: { include: { jenisLimbah: { select: { kode: true } } } },
      verifikasi: { select: { beratAktualKg: true, hasil: true } },
      batch: { select: { status: true, proses: true } },
      manifes: { select: { nomor: true, status: true } },
    },
    orderBy: { diajukanAt: "desc" },
  });
  const filtered = q ? rows.filter((r) => `${r.kode} ${r.manifes?.nomor ?? ""} ${r.pengelola.nama} ${r.penghasil.nama}`.toLowerCase().includes(q)) : rows;
  return filtered.map((r) => ({
    ...r,
    beratDiminta: r.items.reduce((a, i) => a + i.beratKgDiminta, 0),
    beratAkhir: r.verifikasi?.beratAktualKg ?? r.items.reduce((a, i) => a + i.beratKgDiminta, 0),
    kodeJenis: [...new Set(r.items.map((i) => i.jenisLimbah.kode))],
    statusAkhir: r.batch.length ? (r.batch.every((b) => b.status === "SELESAI") ? "Selesai dikelola" : "Dalam pengelolaan") : r.status === "TIDAK_SESUAI" ? "Ditahan (tidak sesuai)" : "-",
  }));
}
export type RiwayatRow = Awaited<ReturnType<typeof riwayatPermintaan>>[number];
