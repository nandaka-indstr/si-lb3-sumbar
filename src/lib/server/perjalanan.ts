import "server-only";
import { prisma } from "@/lib/db";
import { hitungSimulasi, perluLogBaru, posisiPadaRute, type Koordinat } from "@/lib/domain/simulasiGps";
import { kunci } from "@/lib/domain/notifikasi";
import { validasiTransisi } from "@/lib/domain/statusPermintaan";
import { notifDlh, notifPengelola, notifPenghasil } from "./notif";
import { jam } from "@/lib/format";

export function kecepatanSimulasi(): number {
  const v = Number(process.env.SIMULASI_KECEPATAN ?? 20);
  return Number.isFinite(v) && v > 0 ? v : 20;
}

type PjRow = { waktuBerangkat: Date; durasiRencanaMenit: number; skenarioTerlambat: boolean; rute: string };

export function statusPerjalanan(pj: PjRow, now = new Date()) {
  const rute = JSON.parse(pj.rute) as Koordinat[];
  const sim = hitungSimulasi({
    now,
    waktuBerangkat: pj.waktuBerangkat,
    durasiRencanaMenit: pj.durasiRencanaMenit,
    kecepatanSimulasi: kecepatanSimulasi(),
    skenarioTerlambat: pj.skenarioTerlambat,
  });
  const posisi = posisiPadaRute(rute, sim.progress);
  return { rute, sim, posisi };
}

/** Sinkronisasi lazy seluruh perjalanan berjalan: log jejak, keterlambatan, dan tiba otomatis. */
export async function sinkronPerjalanan(now = new Date()) {
  const daftar = await prisma.perjalanan.findMany({
    where: { status: "BERJALAN" },
    include: {
      kendaraan: true,
      fasilitas: true,
      permintaan: { include: { penghasil: true } },
      logs: { orderBy: { waktu: "desc" }, take: 1 },
    },
  });
  let berubah = 0;
  for (const pj of daftar) {
    const { sim, posisi } = statusPerjalanan(pj, now);
    if (!sim.tiba && perluLogBaru(pj.logs[0]?.waktu ?? null, now)) {
      await prisma.logTracking.create({ data: { perjalananId: pj.id, lat: posisi.lat, lng: posisi.lng, waktu: now, keterangan: sim.terlambat ? "Terlambat dari rencana" : null } });
    }
    if (sim.terlambat && !pj.terlambatDiberitahu && !sim.tiba) {
      await prisma.perjalanan.update({ where: { id: pj.id }, data: { terlambatDiberitahu: true } });
      for (const p of pj.permintaan) {
        const d = {
          tipe: "KETERLAMBATAN" as const,
          judul: "Pengangkutan terlambat",
          pesan: `${p.kode} (${pj.kendaraan.nopol}) melewati ETA rencana ${jam(sim.etaRencana)} lebih dari 30 menit. Perkiraan tiba ${jam(sim.etaPerkiraan)}.`,
          kunciUnik: kunci.terlambatPerjalanan(pj.id),
        };
        await notifPenghasil(p.penghasilId, { ...d, link: `/penghasil/permintaan/${p.id}` });
        await notifPengelola(p.pengelolaId, { ...d, link: `/pengelola/order/${p.id}` });
      }
      berubah++;
    }
    if (sim.tiba) {
      const tibaAt = sim.etaPerkiraan < now ? sim.etaPerkiraan : now;
      const akhir = JSON.parse(pj.rute) as Koordinat[];
      const titikAkhir = akhir[akhir.length - 1];
      await prisma.$transaction(async (tx) => {
        const masih = await tx.perjalanan.findUnique({ where: { id: pj.id }, select: { status: true } });
        if (masih?.status !== "BERJALAN") return;
        await tx.perjalanan.update({ where: { id: pj.id }, data: { status: "TIBA", tibaAt } });
        await tx.logTracking.create({ data: { perjalananId: pj.id, lat: titikAkhir[0], lng: titikAkhir[1], waktu: tibaAt, keterangan: "Tiba di fasilitas" } });
        await tx.kendaraan.update({ where: { id: pj.kendaraanId }, data: { status: "TIBA" } });
        for (const p of pj.permintaan) {
          if (p.status !== "DALAM_PERJALANAN") continue;
          validasiTransisi(p.status, "TIBA_DI_FASILITAS", "SISTEM");
          await tx.permintaan.update({ where: { id: p.id }, data: { status: "TIBA_DI_FASILITAS", tibaAt } });
        }
      });
      for (const p of pj.permintaan) {
        await notifDlh({
          tipe: "STATUS_DOKUMEN",
          judul: "Kendaraan tiba, menunggu verifikasi",
          pesan: `${p.kode} (${pj.kendaraan.nopol}) dari ${p.penghasil.nama} tiba di ${pj.fasilitas.nama}. Lakukan scan QR #2 & verifikasi.`,
          link: `/dlh/verifikasi`,
          kunciUnik: kunci.tiba(p.id),
        });
        const d = { tipe: "STATUS_DOKUMEN" as const, judul: "Limbah tiba di fasilitas", pesan: `${p.kode} telah tiba di ${pj.fasilitas.nama} dan menunggu verifikasi DLH.`, kunciUnik: kunci.tiba(p.id) };
        await notifPenghasil(p.penghasilId, { ...d, link: `/penghasil/permintaan/${p.id}` });
        await notifPengelola(p.pengelolaId, { ...d, link: `/pengelola/order/${p.id}` });
      }
      berubah++;
    }
  }
  return berubah;
}
