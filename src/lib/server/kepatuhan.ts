import "server-only";
import { prisma } from "@/lib/db";
import { evaluasiKepatuhan, SKOR_LEVEL } from "@/lib/domain/kepatuhan";
import { tentukanAturanBatasSimpan } from "@/lib/domain/masaSimpan";

/** Evaluasi aturan 5.10 untuk seluruh (atau satu) penghasil. Setoran = permintaan SELESAI/DIVERIFIKASI. */
export async function evaluasiPenghasil(id?: number, now = new Date()) {
  const ph = await prisma.penghasil.findMany({
    where: id ? { id } : {},
    include: {
      wilayah: true,
      profil: { include: { jenisLimbah: true } },
      permintaan: { where: { status: { in: ["SELESAI", "DIVERIFIKASI"] } }, include: { verifikasi: true, items: true } },
    },
  });
  return ph
    .map((p) => {
      const profil = p.profil.map((x) => {
        const aturan = tentukanAturanBatasSimpan({ kode: x.jenisLimbah.kode, kategori: x.jenisLimbah.kategori, sumber: x.jenisLimbah.sumber, disimpanDiPendingin: x.disimpanDiPendingin, timbulanHarianKg: x.estimasiKgPerBulan / 30 });
        return { ...x, batasSimpanHari: aturan.hari, aturan };
      });
      const setoran = p.permintaan.map((r) => ({ tanggal: r.dijemputAt ?? r.diverifikasiAt ?? r.diajukanAt, beratKg: r.verifikasi?.beratAktualKg ?? r.items.reduce((s, i) => s + i.beratKgDiminta, 0) }));
      const ev = evaluasiKepatuhan({ now, tanggalTerdaftar: p.tanggalTerdaftar, setoran, profil });
      return { penghasil: p, profil, setoran, ...ev };
    })
    .sort((a, b) => SKOR_LEVEL[b.level] - SKOR_LEVEL[a.level] || b.aturan.length - a.aturan.length || (b.hariSejakTerakhir ?? 9999) - (a.hariSejakTerakhir ?? 9999));
}
