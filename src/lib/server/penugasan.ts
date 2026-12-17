import "server-only";
import { prisma } from "@/lib/db";
import { cekKelayakanKendaraan, cekKelayakanPersonel, validasiPenugasan, type PenugasanLain } from "@/lib/domain/kapasitas";
import { kendaraanBolehAngkut } from "@/lib/domain/rute";
import { parseJsonArray } from "@/lib/domain/konstanta";
import { awalHari, tambahHari } from "@/lib/waktu";

/** Penugasan lain (status DIJADWALKAN) pada hari yang sama untuk pengelola tsb. */
export async function penugasanHariItu(pengelolaId: number, tanggal: Date, kecualiPermintaanId?: number): Promise<PenugasanLain[]> {
  const awal = awalHari(tanggal);
  const rows = await prisma.penugasan.findMany({
    where: {
      tanggalJemput: { gte: awal, lt: tambahHari(awal, 1) },
      permintaan: { pengelolaId, status: { in: ["DIJADWALKAN"] }, ...(kecualiPermintaanId ? { id: { not: kecualiPermintaanId } } : {}) },
    },
    include: { permintaan: { include: { items: true } } },
  });
  return rows.map((r) => ({ kendaraanId: r.kendaraanId, pengemudiId: r.pengemudiId, petugasId: r.petugasId, beratKg: r.permintaan.items.reduce((s, i) => s + i.beratKgDiminta, 0) }));
}

export async function dataArmada(pengelolaId: number) {
  const [kendaraan, personel] = await Promise.all([
    prisma.kendaraan.findMany({ where: { pengelolaId }, orderBy: { nopol: "asc" } }),
    prisma.personel.findMany({ where: { pengelolaId }, include: { dokumen: true }, orderBy: { nama: "asc" } }),
  ]);
  return {
    kendaraan: kendaraan.map((k) => ({ ...k, izin: parseJsonArray(k.jenisLimbahDiizinkan) })),
    personel,
  };
}

/** Validasi penugasan dengan data dari DB. */
export async function validasiPenugasanDb(params: { pengelolaId: number; permintaanId: number; kendaraanId: number; pengemudiId: number; petugasId: number; tanggal: Date }) {
  const p = await prisma.permintaan.findUniqueOrThrow({ where: { id: params.permintaanId }, include: { items: { include: { jenisLimbah: true } } } });
  const [k, drv, ptg] = await Promise.all([
    prisma.kendaraan.findFirst({ where: { id: params.kendaraanId, pengelolaId: params.pengelolaId } }),
    prisma.personel.findFirst({ where: { id: params.pengemudiId, pengelolaId: params.pengelolaId }, include: { dokumen: true } }),
    prisma.personel.findFirst({ where: { id: params.petugasId, pengelolaId: params.pengelolaId }, include: { dokumen: true } }),
  ]);
  if (!k || !drv || !ptg) return ["Kendaraan/personel tidak ditemukan"];
  const lain = await penugasanHariItu(params.pengelolaId, params.tanggal, params.permintaanId);
  return validasiPenugasan({
    tanggal: params.tanggal,
    kodeLimbah: [...new Set(p.items.map((i) => i.jenisLimbah.kode))],
    beratKg: p.items.reduce((s, i) => s + i.beratKgDiminta, 0),
    kendaraan: { ...k, jenisLimbahDiizinkan: parseJsonArray(k.jenisLimbahDiizinkan) },
    pengemudi: drv,
    petugas: ptg,
    penugasanLainHariItu: lain,
  });
}

/**
 * Saran otomatis: kendaraan layak dengan sisa kapasitas paling pas (utamakan yang sudah
 * berjalan di hari itu), lalu pengemudi & petugas layak yang tidak double-booking.
 */
export async function saranPenugasan(pengelolaId: number, permintaanId: number, tanggal: Date, kendaraanTetap?: number) {
  const p = await prisma.permintaan.findUniqueOrThrow({ where: { id: permintaanId }, include: { items: { include: { jenisLimbah: true } } } });
  const kode = [...new Set(p.items.map((i) => i.jenisLimbah.kode))];
  const beratKg = p.items.reduce((s, i) => s + i.beratKgDiminta, 0);
  const { kendaraan, personel } = await dataArmada(pengelolaId);
  const lain = await penugasanHariItu(pengelolaId, tanggal, permintaanId);
  const muatan = (id: number) => lain.filter((l) => l.kendaraanId === id).reduce((s, l) => s + l.beratKg, 0);
  const kandidatK = kendaraan
    .filter((k) => (kendaraanTetap ? k.id === kendaraanTetap : true))
    .filter((k) => k.status !== "PERAWATAN" && kendaraanBolehAngkut({ ...k, jenisLimbahDiizinkan: k.izin }, kode))
    .filter((k) => cekKelayakanKendaraan({ ...k, jenisLimbahDiizinkan: k.izin }, tanggal, kode, muatan(k.id), beratKg).length === 0)
    .sort((a, b) => {
      const aktifA = lain.some((l) => l.kendaraanId === a.id) ? 0 : 1;
      const aktifB = lain.some((l) => l.kendaraanId === b.id) ? 0 : 1;
      return aktifA - aktifB || a.kapasitasKg - muatan(a.id) - (b.kapasitasKg - muatan(b.id));
    });
  const k = kandidatK[0];
  if (!k) return { ok: false as const, pesan: "Tidak ada kendaraan yang layak (izin, jenis limbah, atau kapasitas) pada tanggal tersebut." };
  const sudahDiKendaraan = lain.find((l) => l.kendaraanId === k.id);
  const sibuk = (id: number) => lain.some((l) => l.kendaraanId !== k.id && (l.pengemudiId === id || l.petugasId === id));
  const layak = (jenis: string) => personel.filter((x) => x.jenis === jenis && !sibuk(x.id) && cekKelayakanPersonel(x, tanggal).length === 0);
  const beban = (id: number) => lain.filter((l) => l.pengemudiId === id || l.petugasId === id).length;
  const drv = sudahDiKendaraan ? personel.find((x) => x.id === sudahDiKendaraan.pengemudiId) : layak("PENGEMUDI").sort((a, b) => beban(a.id) - beban(b.id))[0];
  const ptg = sudahDiKendaraan ? personel.find((x) => x.id === sudahDiKendaraan.petugasId) : layak("PETUGAS").sort((a, b) => beban(a.id) - beban(b.id))[0];
  if (!drv || !ptg) return { ok: false as const, pesan: "Tidak ada pengemudi/petugas dengan dokumen kompetensi berlaku yang tersedia." };
  return {
    ok: true as const,
    kendaraanId: k.id,
    pengemudiId: drv.id,
    petugasId: ptg.id,
    pesan: `Saran: ${k.nopol} (sisa kapasitas ${Math.round(k.kapasitasKg - muatan(k.id))} kg${sudahDiKendaraan ? ", sudah beroperasi hari itu" : ""}), pengemudi ${drv.nama}, petugas ${ptg.nama}.`,
  };
}
