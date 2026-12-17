import { JAM_MULAI_OPERASI, KECEPATAN_RATA_KMJ, KENDARAAN_INFEKSIUS, KODE_INFEKSIUS, WAKTU_MUAT_MENIT } from "@/config/regulasi";
import { bulatkan, jarakJalanKm, type Titik } from "./geo";

export type TitikJemput = Titik & { id: number; beratKg: number; kodeLimbah: string[]; kendaraanTetapId?: number | null; label?: string };
export type KendaraanRute = { id: number; kapasitasKg: number; jenis: string; jenisLimbahDiizinkan: string[] };

export function kendaraanBolehAngkut(k: KendaraanRute, kode: string[]): boolean {
  return kode.every(
    (c) => k.jenisLimbahDiizinkan.includes(c) && (c !== KODE_INFEKSIUS || KENDARAAN_INFEKSIUS.includes(k.jenis)),
  );
}

function sudut(depot: Titik, p: Titik) {
  return Math.atan2(p.lat - depot.lat, p.lng - depot.lng);
}

/**
 * Langkah 1 – alokasi (sweep): titik diurutkan berdasarkan sudut dari depot, lalu
 * dimasukkan ke kendaraan yang diizinkan & masih cukup kapasitasnya. Permintaan yang
 * sudah punya kendaraan (kendaraanTetapId) tetap di kendaraan tersebut.
 */
export function alokasiKendaraan(depot: Titik, titik: TitikJemput[], kendaraan: KendaraanRute[]) {
  const muatan = new Map<number, number>(kendaraan.map((k) => [k.id, 0]));
  const alokasi = new Map<number, TitikJemput[]>(kendaraan.map((k) => [k.id, []]));
  const takTeralokasi: { titik: TitikJemput; alasan: string }[] = [];

  for (const t of titik.filter((t) => t.kendaraanTetapId)) {
    const k = kendaraan.find((x) => x.id === t.kendaraanTetapId);
    if (!k) {
      takTeralokasi.push({ titik: t, alasan: "Kendaraan terjadwal tidak tersedia" });
      continue;
    }
    alokasi.get(k.id)!.push(t);
    muatan.set(k.id, muatan.get(k.id)! + t.beratKg);
  }

  const bebas = titik.filter((t) => !t.kendaraanTetapId).sort((a, b) => sudut(depot, a) - sudut(depot, b));
  let aktifIdx = 0;
  for (const t of bebas) {
    const cocok = kendaraan
      .map((k, idx) => ({ k, idx }))
      .filter(({ k }) => kendaraanBolehAngkut(k, t.kodeLimbah) && muatan.get(k.id)! + t.beratKg <= k.kapasitasKg);
    if (cocok.length === 0) {
      takTeralokasi.push({ titik: t, alasan: "Tidak ada kendaraan yang diizinkan / kapasitas cukup" });
      continue;
    }
    // sweep: utamakan kendaraan "aktif" agar titik bersudut dekat dikelompokkan
    const pilih = cocok.find((c) => c.idx === aktifIdx) ?? cocok.find((c) => c.idx > aktifIdx) ?? cocok[0];
    aktifIdx = pilih.idx;
    alokasi.get(pilih.k.id)!.push(t);
    muatan.set(pilih.k.id, muatan.get(pilih.k.id)! + t.beratKg);
  }
  return { alokasi, muatan, takTeralokasi };
}

/** Panjang rute (km) untuk urutan titik: depot → ...titik → tujuan → depot. */
export function panjangRute(depot: Titik, urutan: Titik[], tujuan: Titik): number {
  const jalur = [depot, ...urutan, tujuan, depot];
  let total = 0;
  for (let i = 0; i < jalur.length - 1; i++) total += jarakJalanKm(jalur[i], jalur[i + 1]);
  return total;
}

/** Langkah 2a – nearest neighbor dari depot. */
export function nearestNeighbor<T extends Titik>(depot: Titik, titik: T[]): T[] {
  const sisa = [...titik];
  const urutan: T[] = [];
  let posisi: Titik = depot;
  while (sisa.length) {
    let best = 0;
    let bestD = Infinity;
    sisa.forEach((t, i) => {
      const d = jarakJalanKm(posisi, t);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    const [t] = sisa.splice(best, 1);
    urutan.push(t);
    posisi = t;
  }
  return urutan;
}

/** Langkah 2b – perbaikan 2-opt (depot & tujuan tetap). */
export function twoOpt<T extends Titik>(depot: Titik, urutan: T[], tujuan: Titik): T[] {
  let terbaik = [...urutan];
  let jarakTerbaik = panjangRute(depot, terbaik, tujuan);
  let membaik = true;
  let iterasi = 0;
  while (membaik && iterasi < 200) {
    membaik = false;
    iterasi++;
    for (let i = 0; i < terbaik.length - 1; i++) {
      for (let j = i + 1; j < terbaik.length; j++) {
        const calon = [...terbaik.slice(0, i), ...terbaik.slice(i, j + 1).reverse(), ...terbaik.slice(j + 1)];
        const d = panjangRute(depot, calon, tujuan);
        if (d < jarakTerbaik - 1e-9) {
          terbaik = calon;
          jarakTerbaik = d;
          membaik = true;
        }
      }
    }
  }
  return terbaik;
}

export type HasilRuteKendaraan = {
  kendaraanId: number;
  urutan: (TitikJemput & { urutan: number; eta: Date; jarakDariSebelumnyaKm: number })[];
  tujuan: Titik & { id: number; nama?: string };
  totalKm: number;
  totalMenit: number;
  totalKmAwal: number;
  hematKm: number;
  hematPersen: number;
  muatanKg: number;
  selesaiPada: Date;
};

/** Pilih fasilitas tujuan yang menghasilkan rute terpendek. */
function pilihTujuan<T extends Titik>(depot: Titik, urutan: Titik[], fasilitas: T[]): T {
  return fasilitas.reduce((best, f) => (panjangRute(depot, urutan, f) < panjangRute(depot, urutan, best) ? f : best), fasilitas[0]);
}

export function jamMulai(tanggal: Date): Date {
  // tanggal sudah berupa awal hari WIB (UTC 17:00 hari sebelumnya)
  return new Date(tanggal.getTime() + JAM_MULAI_OPERASI * 3600_000);
}

export function optimasiRute(params: {
  tanggal: Date; // awal hari (WIB)
  depot: Titik;
  titik: TitikJemput[];
  kendaraan: KendaraanRute[];
  fasilitas: (Titik & { id: number; nama?: string })[];
}) {
  const { depot, titik, kendaraan, fasilitas } = params;
  const { alokasi, muatan, takTeralokasi } = alokasiKendaraan(depot, titik, kendaraan);
  const hasil: HasilRuteKendaraan[] = [];
  for (const k of kendaraan) {
    const pts = alokasi.get(k.id)!;
    if (pts.length === 0) continue;
    const nn = nearestNeighbor(depot, pts);
    const tujuanNn = pilihTujuan(depot, nn, fasilitas);
    const opt = twoOpt(depot, nn, tujuanNn);
    const tujuan = pilihTujuan(depot, opt, fasilitas);
    const totalKm = panjangRute(depot, opt, tujuan);
    const totalKmAwal = panjangRute(depot, pts, pilihTujuan(depot, pts, fasilitas));
    let waktu = jamMulai(params.tanggal).getTime();
    let posisi: Titik = depot;
    const urutan = opt.map((t, i) => {
      const d = jarakJalanKm(posisi, t);
      waktu += (d / KECEPATAN_RATA_KMJ) * 3600_000;
      const eta = new Date(waktu);
      waktu += WAKTU_MUAT_MENIT * 60_000;
      posisi = t;
      return { ...t, urutan: i + 1, eta, jarakDariSebelumnyaKm: bulatkan(d, 1) };
    });
    waktu += ((jarakJalanKm(posisi, tujuan) + jarakJalanKm(tujuan, depot)) / KECEPATAN_RATA_KMJ) * 3600_000;
    const totalMenit = (waktu - jamMulai(params.tanggal).getTime()) / 60_000;
    hasil.push({
      kendaraanId: k.id,
      urutan,
      tujuan,
      totalKm: bulatkan(totalKm, 1),
      totalMenit: Math.round(totalMenit),
      totalKmAwal: bulatkan(totalKmAwal, 1),
      hematKm: bulatkan(totalKmAwal - totalKm, 1),
      hematPersen: totalKmAwal > 0 ? bulatkan(((totalKmAwal - totalKm) / totalKmAwal) * 100, 1) : 0,
      muatanKg: muatan.get(k.id)!,
      selesaiPada: new Date(waktu),
    });
  }
  const totalKm = hasil.reduce((s, h) => s + h.totalKm, 0);
  const totalKmAwal = hasil.reduce((s, h) => s + h.totalKmAwal, 0);
  return {
    rute: hasil,
    takTeralokasi,
    ringkasan: {
      totalKm: bulatkan(totalKm, 1),
      totalKmAwal: bulatkan(totalKmAwal, 1),
      hematKm: bulatkan(totalKmAwal - totalKm, 1),
      hematPersen: totalKmAwal > 0 ? bulatkan(((totalKmAwal - totalKm) / totalKmAwal) * 100, 1) : 0,
      totalMenit: hasil.reduce((s, h) => s + h.totalMenit, 0),
    },
  };
}
