import "server-only";
import { prisma } from "@/lib/db";
import { optimasiRute, type TitikJemput } from "@/lib/domain/rute";
import { parseJsonArray } from "@/lib/domain/konstanta";
import { awalHari, tambahHari } from "@/lib/waktu";

/** Kumpulkan input & jalankan optimasi rute (5.5) untuk satu tanggal. */
export async function hitungRuteHari(pengelolaId: number, tanggal: Date) {
  const awal = awalHari(tanggal);
  const akhir = tambahHari(awal, 1);
  const [pg, permintaan, kendaraan, fasilitas] = await Promise.all([
    prisma.pengelola.findUniqueOrThrow({ where: { id: pengelolaId } }),
    prisma.permintaan.findMany({
      where: {
        pengelolaId,
        OR: [
          { status: "DIJADWALKAN", penugasan: { tanggalJemput: { gte: awal, lt: akhir } } },
          { status: "DITERIMA", tanggalDiminta: { gte: awal, lt: akhir } },
        ],
      },
      include: { penghasil: true, items: { include: { jenisLimbah: true } }, penugasan: true },
      orderBy: { kode: "asc" },
    }),
    prisma.kendaraan.findMany({ where: { pengelolaId, status: { not: "PERAWATAN" }, izinAngkutBerlakuSampai: { gte: awal } }, orderBy: { nopol: "asc" } }),
    prisma.fasilitas.findMany(),
  ]);
  const titik: TitikJemput[] = permintaan.map((p) => ({
    id: p.id,
    lat: p.penghasil.lat,
    lng: p.penghasil.lng,
    beratKg: p.items.reduce((s, i) => s + i.beratKgDiminta, 0),
    kodeLimbah: [...new Set(p.items.map((i) => i.jenisLimbah.kode))],
    kendaraanTetapId: p.penugasan?.kendaraanId ?? null,
    label: `${p.kode} · ${p.penghasil.nama}`,
  }));
  const hasil = optimasiRute({
    tanggal: awal,
    depot: pg,
    titik,
    kendaraan: kendaraan.map((k) => ({ id: k.id, kapasitasKg: k.kapasitasKg, jenis: k.jenis, jenisLimbahDiizinkan: parseJsonArray(k.jenisLimbahDiizinkan) })),
    fasilitas: fasilitas.map((f) => ({ id: f.id, lat: f.lat, lng: f.lng, nama: f.nama })),
  });
  return { pengelola: pg, permintaan, kendaraan, fasilitas, hasil };
}
