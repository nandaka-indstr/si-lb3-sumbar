import "server-only";
import { prisma } from "@/lib/db";
import { AMBANG_KAPASITAS_MERAH, AMBANG_TERLAMBAT_MENIT } from "@/config/regulasi";
import { pengingatJatuhTempo } from "@/lib/domain/masaSimpan";
import { kunci, labelPengingat } from "@/lib/domain/notifikasi";
import { hitungKapasitasArea, statusDokumen } from "@/lib/domain/kapasitas";
import { LABEL_JENIS_DOKUMEN } from "@/lib/domain/konstanta";
import { berat, tanggal, tanggalWaktu } from "@/lib/format";
import { awalHari, hariKey, tambahHari } from "@/lib/waktu";
import { kirimNotif, notifDlh, notifPengelola, notifPenghasil, userPengelola } from "./notif";
import { sinkronPerjalanan } from "./perjalanan";

const g = globalThis as unknown as { __silb3LastCheck?: number };

/**
 * Pemeriksaan berbasis waktu yang IDEMPOTEN (pakai kunciUnik).
 * Dipanggil via POST /api/tick (di-poll client tiap 60 detik) dan sekali saat login.
 */
export async function jalankanPemeriksaan(now = new Date(), paksa = false) {
  let dibuat = await sinkronPerjalanan(now);
  if (!paksa && g.__silb3LastCheck && now.getTime() - g.__silb3LastCheck < 20_000) return { dibuat, dilewati: true };
  g.__silb3LastCheck = now.getTime();

  // 1. Batas simpan stok TPS
  const stok = await prisma.stokTPS.findMany({ where: { status: { in: ["TERSIMPAN", "DIAJUKAN"] } }, include: { jenisLimbah: true } });
  for (const s of stok) {
    const label = pengingatJatuhTempo(now, s.batasSimpan, s.batasSimpanHari);
    if (!label) continue;
    dibuat += await notifPenghasil(s.penghasilId, {
      tipe: "BATAS_SIMPAN",
      judul: label === "LEWAT" ? `Lewat batas simpan: ${s.jenisLimbah.kode}` : `Pengingat batas simpan: ${s.jenisLimbah.kode}`,
      pesan: `${s.jenisLimbah.nama} (${berat(s.beratKg)}) ${labelPengingat(label)} — batas ${tanggalWaktu(s.batasSimpan)}. Segera ajukan penjemputan.`,
      link: `/penghasil/stok`,
      kunciUnik: kunci.batasSimpan(s.id, label),
    });
  }

  // 2. Jadwal H-1 / hari H & keterlambatan jemput
  const terjadwal = await prisma.permintaan.findMany({ where: { status: "DIJADWALKAN" }, include: { penugasan: { include: { kendaraan: true } }, penghasil: true } });
  const hariIni = hariKey(now);
  const hariBesok = hariKey(tambahHari(now, 1));
  for (const p of terjadwal) {
    const t = p.penugasan;
    if (!t) continue;
    const k = hariKey(t.tanggalJemput);
    const label = k === hariBesok ? "H-1" : k === hariIni ? "H-0" : null;
    if (label) {
      const d = {
        tipe: "JADWAL_PENJEMPUTAN" as const,
        judul: label === "H-1" ? "Penjemputan besok" : "Penjemputan hari ini",
        pesan: `${p.kode}: ${t.kendaraan.nopol} dijadwalkan menjemput ${tanggal(t.tanggalJemput)}${t.etaJemput ? `, ETA ${tanggalWaktu(t.etaJemput)}` : ""}.`,
        kunciUnik: kunci.jadwal(p.id, label),
      };
      dibuat += await notifPenghasil(p.penghasilId, { ...d, link: `/penghasil/permintaan/${p.id}` });
      dibuat += await notifPengelola(p.pengelolaId, { ...d, link: `/pengelola/order/${p.id}` });
    }
    const lewatEta = t.etaJemput && now.getTime() > t.etaJemput.getTime() + AMBANG_TERLAMBAT_MENIT * 60_000;
    const lewatTanggal = awalHari(t.tanggalJemput).getTime() < awalHari(now).getTime();
    if (lewatEta || lewatTanggal) {
      const d = {
        tipe: "KETERLAMBATAN" as const,
        judul: "Penjemputan terlambat",
        pesan: `${p.kode} di ${p.penghasil.nama} belum dijemput${t.etaJemput ? ` (ETA ${tanggalWaktu(t.etaJemput)})` : ""}.`,
        kunciUnik: kunci.terlambatJemput(p.id),
      };
      dibuat += await notifPenghasil(p.penghasilId, { ...d, link: `/penghasil/permintaan/${p.id}` });
      dibuat += await notifPengelola(p.pengelolaId, { ...d, link: `/pengelola/order/${p.id}` });
    }
  }

  // 3. Dokumen kompetensi personel & izin kendaraan
  const batas30 = tambahHari(now, 30);
  const dok = await prisma.dokumenKompetensi.findMany({ where: { berlakuSampai: { lte: batas30 } }, include: { personel: true } });
  const cacheUser = new Map<number, number[]>();
  const usersPg = async (id: number) => {
    if (!cacheUser.has(id)) cacheUser.set(id, await userPengelola(id));
    return cacheUser.get(id)!;
  };
  for (const d of dok) {
    const st = statusDokumen(d.berlakuSampai, now);
    if (st.status === "BERLAKU") continue;
    const label = st.status === "KEDALUWARSA" ? "KEDALUWARSA" : "SEGERA";
    dibuat += await kirimNotif(await usersPg(d.personel.pengelolaId), {
      tipe: "DOKUMEN_PERSONEL",
      judul: label === "KEDALUWARSA" ? "Dokumen kompetensi kedaluwarsa" : "Dokumen kompetensi segera kedaluwarsa",
      pesan: `${LABEL_JENIS_DOKUMEN[d.jenis] ?? d.jenis} milik ${d.personel.nama} ${label === "KEDALUWARSA" ? "telah kedaluwarsa" : `berakhir ${tanggal(d.berlakuSampai)} (${st.sisaHari} hari lagi)`}.${label === "KEDALUWARSA" ? " Personel tidak dapat ditugaskan." : ""}`,
      link: `/pengelola/personel/${d.personelId}`,
      kunciUnik: kunci.dokumenPersonel(d.id, label),
    });
  }
  const kend = await prisma.kendaraan.findMany({ where: { izinAngkutBerlakuSampai: { lte: batas30 } } });
  for (const k of kend) {
    const st = statusDokumen(k.izinAngkutBerlakuSampai, now);
    if (st.status === "BERLAKU") continue;
    const label = st.status === "KEDALUWARSA" ? "KEDALUWARSA" : "SEGERA";
    dibuat += await notifPengelola(k.pengelolaId, {
      tipe: "DOKUMEN_PERSONEL",
      judul: label === "KEDALUWARSA" ? "Izin angkut kendaraan kedaluwarsa" : "Izin angkut kendaraan segera berakhir",
      pesan: `Izin angkut ${k.nopol} ${label === "KEDALUWARSA" ? "telah kedaluwarsa — kendaraan tidak dapat dijadwalkan" : `berakhir ${tanggal(k.izinAngkutBerlakuSampai)} (${st.sisaHari} hari lagi)`}.`,
      link: `/pengelola/kendaraan`,
      kunciUnik: kunci.izinKendaraan(k.id, label),
    });
  }

  // 4. Kapasitas fasilitas ≥ 95%
  const area = await prisma.areaPenyimpanan.findMany({ include: { fasilitas: true, batch: { where: { status: { in: ["DITERIMA", "DIPROSES"] } }, select: { beratKg: true, status: true } } } });
  for (const a of area) {
    const kap = hitungKapasitasArea(a.kapasitasKg, a.batch);
    if (kap.persen >= AMBANG_KAPASITAS_MERAH) {
      dibuat += await notifDlh({
        tipe: "KAPASITAS_FASILITAS",
        judul: "Kapasitas area hampir penuh",
        pesan: `${a.nama} di ${a.fasilitas.nama} terisi ${kap.persen.toFixed(1)}% (${berat(kap.terpakai)} dari ${berat(a.kapasitasKg)}).`,
        link: `/dlh/kapasitas`,
        kunciUnik: kunci.kapasitas(a.id, hariIni),
      });
    }
  }
  return { dibuat, dilewati: false };
}
