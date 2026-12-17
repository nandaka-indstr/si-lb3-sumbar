import { NextResponse } from "next/server";
import { getSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sinkronPerjalanan, statusPerjalanan } from "@/lib/server/perjalanan";
import { LABEL_JENIS_KENDARAAN } from "@/lib/domain/konstanta";

export const dynamic = "force-dynamic";

/** K5: posisi seluruh kendaraan pengelola (simulasi GPS). */
export async function GET() {
  const s = await getSesi();
  if (!s || s.peran !== "PENGELOLA") return NextResponse.json({ error: "Tidak berhak" }, { status: 403 });
  await sinkronPerjalanan();
  const [pg, kendaraan] = await Promise.all([
    prisma.pengelola.findUniqueOrThrow({ where: { id: s.pengelolaId! } }),
    prisma.kendaraan.findMany({
      where: { pengelolaId: s.pengelolaId! },
      include: {
        perjalanan: {
          orderBy: { waktuBerangkat: "desc" },
          take: 1,
          include: { fasilitas: true, permintaan: { include: { items: true, penugasan: { include: { pengemudi: true } }, penghasil: true } } },
        },
      },
      orderBy: { nopol: "asc" },
    }),
  ]);
  const data = kendaraan.map((k) => {
    const pj = k.perjalanan[0];
    const aktif = pj && (k.status === "DALAM_PERJALANAN" || k.status === "TIBA") ? pj : null;
    let lat = pg.lat;
    let lng = pg.lng;
    let terlambat = false;
    let progress: number | null = null;
    let rute: [number, number][] | null = null;
    if (aktif) {
      if (aktif.status === "TIBA") {
        lat = aktif.fasilitas.lat;
        lng = aktif.fasilitas.lng;
      } else {
        const st = statusPerjalanan(aktif);
        lat = st.posisi.lat;
        lng = st.posisi.lng;
        terlambat = st.sim.terlambat;
        progress = st.sim.progress;
        rute = st.rute;
      }
    }
    const p = aktif?.permintaan[0];
    return {
      id: k.id,
      nopol: k.nopol,
      jenis: LABEL_JENIS_KENDARAAN[k.jenis],
      kapasitasKg: k.kapasitasKg,
      status: k.status,
      lat,
      lng,
      terlambat,
      progress,
      rute,
      muatanKg: aktif ? aktif.permintaan.reduce((a, x) => a + x.items.reduce((b, i) => b + i.beratKgDiminta, 0), 0) : 0,
      pengemudi: p?.penugasan?.pengemudi.nama ?? null,
      order: p ? { id: p.id, kode: p.kode, penghasil: p.penghasil.nama } : null,
      tujuan: aktif?.fasilitas.nama ?? null,
    };
  });
  return NextResponse.json({ depot: { lat: pg.lat, lng: pg.lng, nama: pg.nama }, kendaraan: data });
}
