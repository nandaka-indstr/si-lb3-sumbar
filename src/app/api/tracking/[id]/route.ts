import { NextResponse } from "next/server";
import { getSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sinkronPerjalanan, statusPerjalanan } from "@/lib/server/perjalanan";
import { LABEL_JENIS_KENDARAAN } from "@/lib/domain/konstanta";

export const dynamic = "force-dynamic";

/** Posisi kendaraan (simulasi GPS lazy) untuk satu permintaan — dipoll tiap 5 detik (P5). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSesi();
  if (!s) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });
  const { id } = await ctx.params;
  await sinkronPerjalanan();
  const p = await prisma.permintaan.findUnique({
    where: { id: Number(id) },
    include: {
      penghasil: true,
      pengelola: true,
      penugasan: { include: { kendaraan: true, pengemudi: true } },
      perjalanan: { include: { fasilitas: true, logs: { orderBy: { waktu: "asc" } } } },
      manifes: { include: { fasilitas: true } },
    },
  });
  if (!p) return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });
  const boleh = s.peran === "DLH" || (s.peran === "PENGHASIL" && s.penghasilId === p.penghasilId) || (s.peran === "PENGELOLA" && s.pengelolaId === p.pengelolaId);
  if (!boleh) return NextResponse.json({ error: "Tidak berhak" }, { status: 403 });

  const pj = p.perjalanan;
  const k = p.penugasan?.kendaraan;
  let posisi: { lat: number; lng: number } | null = null;
  let info: Record<string, unknown> = {};
  if (pj) {
    const st = statusPerjalanan(pj);
    posisi = pj.status === "TIBA" ? { lat: pj.fasilitas.lat, lng: pj.fasilitas.lng } : st.posisi;
    info = {
      progress: pj.status === "TIBA" ? 1 : st.sim.progress,
      etaRencana: st.sim.etaRencana,
      etaPerkiraan: pj.status === "TIBA" ? pj.tibaAt : st.sim.etaPerkiraan,
      terlambat: st.sim.terlambat,
      terlambatMenit: Math.round(st.sim.terlambatMenit),
      rute: st.rute,
      jejak: pj.logs.map((l) => [l.lat, l.lng]),
      tujuan: { nama: pj.fasilitas.nama, lat: pj.fasilitas.lat, lng: pj.fasilitas.lng },
    };
  } else if (k) {
    posisi = ["DIJEMPUT"].includes(p.status) ? { lat: p.penghasil.lat, lng: p.penghasil.lng } : { lat: p.pengelola.lat, lng: p.pengelola.lng };
  }
  return NextResponse.json({
    status: p.status,
    asal: { nama: p.penghasil.nama, lat: p.penghasil.lat, lng: p.penghasil.lng },
    depot: { nama: p.pengelola.nama, lat: p.pengelola.lat, lng: p.pengelola.lng },
    kendaraan: k ? { nopol: k.nopol, jenis: LABEL_JENIS_KENDARAAN[k.jenis], kapasitasKg: k.kapasitasKg } : null,
    pengemudi: p.penugasan ? { nama: p.penugasan.pengemudi.nama, noHp: p.penugasan.pengemudi.noHp } : null,
    etaJemput: p.penugasan?.etaJemput ?? null,
    posisi,
    ...info,
  });
}
