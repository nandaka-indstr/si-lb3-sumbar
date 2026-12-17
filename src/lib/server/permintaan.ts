import "server-only";
import { prisma } from "@/lib/db";
import { hitungBiaya, type RincianBiaya } from "@/lib/domain/biaya";
import { jarakJalanKm, type Titik } from "@/lib/domain/geo";
import { jadwalTercepat, type KendaraanCek } from "@/lib/domain/kapasitas";
import { kendaraanBolehAngkut } from "@/lib/domain/rute";
import { parseJsonArray } from "@/lib/domain/konstanta";
import { kodeTidakTercakup, tersertifikasi } from "@/lib/domain/sertifikasi";
import { awalHari, hariKey, tambahHari } from "@/lib/waktu";

export async function ambilPermintaanLengkap(id: number) {
  return prisma.permintaan.findUnique({
    where: { id },
    include: {
      penghasil: { include: { wilayah: true } },
      pengelola: { include: { wilayah: true } },
      items: { include: { jenisLimbah: true } },
      penugasan: { include: { kendaraan: true, pengemudi: true, petugas: true } },
      manifes: { include: { fasilitas: true } },
      serahTerima: { include: { oleh: true }, orderBy: { waktu: "asc" } },
      verifikasi: true,
      batch: { include: { area: true, fasilitas: true } },
      perjalanan: { include: { fasilitas: true, kendaraan: true } },
    },
  });
}
export type PermintaanLengkap = NonNullable<Awaited<ReturnType<typeof ambilPermintaanLengkap>>>;

export function totalBerat(p: { items: { beratKgDiminta: number }[] }) {
  return p.items.reduce((s, i) => s + i.beratKgDiminta, 0);
}
export function jumlahKemasan(p: { items: { jumlahKemasan: number }[] }) {
  return p.items.reduce((s, i) => s + i.jumlahKemasan, 0);
}

export type OpsiPengelola = {
  pengelolaId: number;
  nama: string;
  wilayah: string;
  lat: number;
  lng: number;
  tersertifikasi: boolean;
  cocok: boolean;
  alasan: string[];
  rincian: RincianBiaya | null;
  jarakKm: number;
  jadwalTercepat: string | null; // ISO
};

/**
 * Filter wajib (5.4): melayani SEMUA jenis (tarif aktif), izin berlaku,
 * dan ada kendaraan yang diizinkan untuk jenis tersebut. Juga menghitung biaya & jadwal tercepat.
 */
export async function opsiPengelola(params: { asal: Titik; items: { kode: string; nama?: string; beratKg: number }[]; tanggal?: Date; now?: Date }): Promise<OpsiPengelola[]> {
  const now = params.now ?? new Date();
  const mulai = awalHari(params.tanggal ?? tambahHari(now, 1));
  const kode = [...new Set(params.items.map((i) => i.kode))];
  const totalKg = params.items.reduce((s, i) => s + i.beratKg, 0);
  const pengelola = await prisma.pengelola.findMany({
    include: {
      wilayah: true,
      sertifikasi: { select: { status: true, berlakuSampai: true, kategoriLimbah: true, nomor: true } },
      tarif: { where: { aktif: true }, include: { jenisLimbah: true } },
      kendaraan: { include: { penugasan: { where: { tanggalJemput: { gte: mulai, lt: tambahHari(mulai, 14) }, permintaan: { status: { in: ["DIJADWALKAN"] } } }, include: { permintaan: { include: { items: true } } } } } },
    },
    orderBy: { nama: "asc" },
  });
  return pengelola.map((pg) => {
    const alasan: string[] = [];
    const tarifMap = Object.fromEntries(pg.tarif.map((t) => [t.jenisLimbah.kode, t.hargaPerKg]));
    const tanpaTarif = kode.filter((k) => tarifMap[k] === undefined);
    if (tanpaTarif.length) alasan.push(`Tidak melayani ${tanpaTarif.join(", ")}`);
    const adaSertifikasi = tersertifikasi(pg.sertifikasi, now);
    if (!adaSertifikasi) alasan.push("Belum memiliki sertifikasi terverifikasi yang masih berlaku");
    else {
      const takTercakup = kodeTidakTercakup(kode, pg.sertifikasi, now);
      if (takTercakup.length) alasan.push(`Sertifikasi tidak mencakup ${takTercakup.join(", ")}`);
    }
    const kend: (KendaraanCek & { muatan: Map<string, number> })[] = pg.kendaraan.map((k) => {
      const muatan = new Map<string, number>();
      for (const t of k.penugasan) {
        const key = hariKey(t.tanggalJemput);
        muatan.set(key, (muatan.get(key) ?? 0) + t.permintaan.items.reduce((s, i) => s + i.beratKgDiminta, 0));
      }
      return { id: k.id, jenis: k.jenis, kapasitasKg: k.kapasitasKg, jenisLimbahDiizinkan: parseJsonArray(k.jenisLimbahDiizinkan), izinAngkutBerlakuSampai: k.izinAngkutBerlakuSampai, status: k.status === "PERAWATAN" ? "PERAWATAN" : "SIAGA", muatan };
    });
    const kendCocok = kend.filter((k) => kendaraanBolehAngkut(k, kode) && k.izinAngkutBerlakuSampai >= now && k.status !== "PERAWATAN");
    if (!kendCocok.length) alasan.push("Tidak ada kendaraan berizin untuk kombinasi jenis limbah ini");
    else if (!kendCocok.some((k) => k.kapasitasKg >= totalKg)) alasan.push(`Kapasitas kendaraan tidak cukup untuk ${Math.round(totalKg)} kg`);
    const jarakKm = jarakJalanKm(params.asal, pg);
    const cocok = alasan.length === 0;
    const rincian = tanpaTarif.length
      ? null
      : hitungBiaya({ items: params.items, tarif: tarifMap, asal: params.asal, depot: pg, biayaAngkutPerKm: pg.biayaAngkutPerKm, biayaMinimum: pg.biayaMinimum });
    const jt = cocok
      ? jadwalTercepat({
          mulai,
          kodeLimbah: kode,
          beratKg: totalKg,
          kendaraan: kendCocok,
          muatanPerKendaraanPerHari: (kid, key) => kendCocok.find((k) => k.id === kid)?.muatan.get(key) ?? 0,
          hariKey,
        })
      : null;
    return { pengelolaId: pg.id, nama: pg.nama, wilayah: pg.wilayah.nama, lat: pg.lat, lng: pg.lng, tersertifikasi: adaSertifikasi, cocok, alasan, rincian, jarakKm: Math.round(jarakKm * 10) / 10, jadwalTercepat: jt ? jt.toISOString() : null };
  });
}
