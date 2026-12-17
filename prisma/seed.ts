/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Seed data dummy SI-LB3 Sumbar.
 * - Lokasi & wilayah nyata, nama entitas FIKTIF.
 * - Semua tanggal relatif terhadap waktu seed dijalankan.
 * - Deterministik (PRNG dengan seed tetap + faker.seed).
 */
import { PrismaClient } from "@prisma/client";
import { faker } from "@faker-js/faker/locale/id_ID";
import bcrypt from "bcryptjs";
import { FASILITAS, JENIS_LIMBAH, KEMASAN, PENGELOLA, PENGHASIL, WILAYAH } from "./seed-data";
import { hitungBatasSimpan } from "../src/lib/domain/masaSimpan";
import { hitungBiaya } from "../src/lib/domain/biaya";
import { haversineKm, jarakJalanKm, type Titik } from "../src/lib/domain/geo";
import { buatQrToken } from "../src/lib/domain/qrToken";
import { buatRuteSimulasi, durasiRencanaMenit } from "../src/lib/domain/simulasiGps";
import { tentukanHasilVerifikasi } from "../src/lib/domain/verifikasi";
import { KENDARAAN_INFEKSIUS, kelompokAreaUntuk } from "../src/config/regulasi";
import { awalHari, tambahHari } from "../src/lib/waktu";
import { kategoriUntukKode, type KategoriLimbah } from "../src/lib/domain/sertifikasi";

try {
  process.loadEnvFile(".env");
} catch {
  /* .env opsional */
}

const prisma = new PrismaClient();
const QR_SECRET = process.env.QR_SECRET ?? "silb3-dev-qr";
faker.seed(2026);

// ---------- PRNG deterministik ----------
let seedState = 20260521;
function rnd() {
  seedState |= 0;
  seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const r = (a: number, b: number) => a + rnd() * (b - a);
const ri = (a: number, b: number) => Math.floor(r(a, b + 1));
const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
const chance = (p: number) => rnd() < p;
const idAcak = () => Array.from({ length: 12 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"[Math.floor(rnd() * 56)]).join("");

const NOW = new Date();
const MNT = 60_000;
const JAM = 3_600_000;
const HARI = 86_400_000;
const ago = (hari: number) => new Date(NOW.getTime() - hari * HARI);
const plus = (d: Date, ms: number) => new Date(d.getTime() + ms);
const besok = tambahHari(awalHari(NOW), 1);
const lusa = tambahHari(awalHari(NOW), 2);

async function bersihkan() {
  const p = prisma as any;
  for (const m of [
    "percobaanLogin", "berkas", "sertifikasi", "notifikasi", "logTracking", "batchPengelolaan", "verifikasi", "serahTerima", "manifes", "penugasan",
    "itemPermintaan", "permintaan", "perjalanan", "stokTPS", "dokumenKompetensi", "personel", "kendaraan",
    "tarifLayanan", "profilTimbulan", "user", "penghasil", "pengelola", "areaPenyimpanan", "fasilitas",
    "jenisLimbah", "wilayah",
  ]) {
    await p[m].deleteMany();
  }
}

async function simpanBanyak(model: string, rows: any[]) {
  const p = prisma as any;
  for (let i = 0; i < rows.length; i += 200) await p[model].createMany({ data: rows.slice(i, i + 200) });
}

function titikDi(w: { lat: number; lng: number; pesisir?: boolean }): Titik {
  return { lat: w.lat + r(-0.03, 0.03), lng: w.lng + (w.pesisir ? r(0.02, 0.07) : r(-0.03, 0.03)) };
}

/** Nama orang fiktif (nama depan + belakang berbeda, deterministik). */
function namaOrang() {
  const depan = faker.person.firstName();
  let belakang = faker.person.lastName();
  for (let i = 0; i < 5 && belakang === depan; i++) belakang = faker.person.lastName();
  return `${depan} ${belakang}`;
}

function noHp() {
  return `08${ri(11, 13)}${String(ri(10000000, 99999999))}`;
}

const DB_URL = process.env.DATABASE_URL ?? "";
/** Database selain Postgres di komputer sendiri (localhost) dianggap online dan dilindungi. */
const DB_ONLINE = DB_URL.startsWith("postgres") && !/@(localhost|127\.0\.0\.1)[:/]/.test(DB_URL);
/** Kata sandi semua akun demo. Online: wajib diatur lewat SEED_PASSWORD (min 10 karakter). */
const SANDI_DEMO = process.env.SEED_PASSWORD || "demo123";

async function main() {
  if (DB_ONLINE) {
    if (process.env.SEED_KONFIRMASI !== "hapus-semua") {
      console.error("Seed akan MENGHAPUS SELURUH data di database online. Jalankan dengan SEED_KONFIRMASI=hapus-semua bila yakin.");
      process.exit(1);
    }
    if (SANDI_DEMO.length < 10 || SANDI_DEMO === "demo123") {
      console.error("Untuk database online, isi SEED_PASSWORD dengan kata sandi demo minimal 10 karakter.");
      process.exit(1);
    }
  }
  console.log("Membersihkan database…");
  await bersihkan();

  // ---------- Wilayah ----------
  const wilayah = WILAYAH.map((w, i) => ({ id: i + 1, ...w }));
  await simpanBanyak("wilayah", wilayah.map(({ id, nama, tipe, lat, lng }) => ({ id, nama, tipe, lat, lng })));
  const W = Object.fromEntries(wilayah.map((w) => [w.nama, w]));

  // ---------- Jenis limbah ----------
  const jenis = JENIS_LIMBAH.map((j, i) => ({ id: i + 1, ...j }));
  await simpanBanyak(
    "jenisLimbah",
    jenis.map((j) => ({ id: j.id, kode: j.kode, nama: j.nama, kategori: j.kategori, sumber: j.sumber, karakteristik: JSON.stringify(j.karakteristik) })),
  );
  const J = Object.fromEntries(jenis.map((j) => [j.kode, j]));

  // ---------- Fasilitas DLH ----------
  let areaId = 0;
  const fasilitas = FASILITAS.map((f, i) => ({
    id: i + 1,
    ...f,
    area: f.area.map((a) => ({ id: ++areaId, fasilitasId: i + 1, ...a })),
  }));
  await simpanBanyak("fasilitas", fasilitas.map((f) => ({ id: f.id, nama: f.nama, alamat: f.alamat, wilayahId: W[f.wilayah].id, lat: f.lat, lng: f.lng })));
  await simpanBanyak("areaPenyimpanan", fasilitas.flatMap((f) => f.area.map((a) => ({ id: a.id, fasilitasId: a.fasilitasId, nama: a.nama, kelompok: a.kelompok, kapasitasKg: a.kapasitasKg }))));
  const semuaArea = fasilitas.flatMap((f) => f.area);
  const fasilitasTerdekat = (t: Titik) => fasilitas.reduce((b, f) => (haversineKm(t, f) < haversineKm(t, b) ? f : b), fasilitas[0]);

  // ---------- Pengelola, tarif, kendaraan, personel ----------
  const suffix = ["AL", "BL", "PM", "NG", "SH", "DM"];
  type K = { id: number; pengelolaId: number; nopol: string; jenis: string; kapasitasKg: number; izin: string[]; izinSampai: Date; status: string };
  type P = { id: number; pengelolaId: number; nama: string; jenis: string };
  const pengelola: any[] = [];
  const tarif: any[] = [];
  const kendaraan: K[] = [];
  const personel: P[] = [];
  const dokumen: any[] = [];
  let kId = 0;
  let pId = 0;
  let dId = 0;
  PENGELOLA.forEach((def, i) => {
    const id = i + 1;
    const t = titikDi(W[def.wilayah]);
    pengelola.push({
      id,
      nama: def.nama,
      alamat: def.alamat,
      wilayahId: W[def.wilayah].id,
      lat: t.lat,
      lng: t.lng,
      jenisKegiatan: JSON.stringify(i === 0 ? ["PENGANGKUTAN", "PENGUMPULAN"] : i % 2 ? ["PENGANGKUTAN", "PENGOLAHAN"] : ["PENGANGKUTAN"]),
      penanggungJawab: namaOrang(),
      biayaAngkutPerKm: def.angkutPerKm,
      biayaMinimum: 750000,
      kontak: noHp(),
      def,
      titik: t,
      tarifMap: {} as Record<string, number>,
    });
    for (const kode of def.layanan) {
      const harga = Math.min(15000, Math.max(3000, Math.round((J[kode].harga * def.faktorHarga * r(0.92, 1.08)) / 100) * 100));
      pengelola[i].tarifMap[kode] = harga;
      tarif.push({ pengelolaId: id, jenisLimbahId: J[kode].id, hargaPerKg: harga, aktif: true });
    }
    const fasy = def.layanan.filter((k) => k.startsWith("A337") || k === "B337-2");
    const ind = def.layanan.filter((k) => !fasy.includes(k));
    const spek: { jenis: string; kap: number; izin: string[]; izinSampai?: Date }[] = [];
    if (id === 1) {
      spek.push({ jenis: "BOX_BERPENDINGIN", kap: 1500, izin: fasy });
      spek.push({ jenis: "TRUK_BOX", kap: 3000, izin: def.layanan, izinSampai: ago(-12) }); // hampir kedaluwarsa
      spek.push({ jenis: "TRUK_BAK_TERTUTUP", kap: 6000, izin: ind });
      spek.push({ jenis: "TRUK_BOX", kap: 2500, izin: def.layanan });
    } else {
      if (def.layanan.includes("A337-1")) spek.push({ jenis: "BOX_BERPENDINGIN", kap: ri(10, 20) * 100, izin: fasy });
      if (ind.length) spek.push({ jenis: "TRUK_BAK_TERTUTUP", kap: ri(40, 80) * 100, izin: ind });
      spek.push({ jenis: "TRUK_BOX", kap: ri(20, 40) * 100, izin: def.layanan });
      if (id === 2) spek.push({ jenis: "BOX_BERPENDINGIN", kap: 1200, izin: fasy });
    }
    spek.forEach((s, n) => {
      kendaraan.push({
        id: ++kId,
        pengelolaId: id,
        nopol: `BA ${8101 + i * 10 + n} ${suffix[i]}`,
        jenis: s.jenis,
        kapasitasKg: s.kap,
        izin: s.izin,
        izinSampai: s.izinSampai ?? ago(-ri(200, 700)),
        status: "SIAGA",
      });
    });
    const nDriver = id === 1 ? 4 : Math.max(2, spek.length);
    const nPetugas = id === 1 ? 4 : 2;
    for (let n = 0; n < nDriver + nPetugas; n++) {
      const jenisP = n < nDriver ? "PENGEMUDI" : "PETUGAS";
      const pid = ++pId;
      personel.push({ id: pid, pengelolaId: id, nama: namaOrang(), jenis: jenisP });
      const idx = jenisP === "PENGEMUDI" ? n + 1 : n - nDriver + 1;
      const docs: { jenis: string; sampai: Date }[] = [];
      if (jenisP === "PENGEMUDI") {
        docs.push({ jenis: chance(0.5) ? "SIM_B2_UMUM" : "SIM_B1_UMUM", sampai: id === 1 && idx === 3 ? ago(-18) : ago(-ri(200, 1500)) });
        docs.push({ jenis: "SERTIFIKAT_PENGANGKUTAN_B3", sampai: id === 3 && idx === 1 ? ago(-9) : ago(-ri(200, 1000)) });
      } else if (id === 1 && idx === 4) {
        docs.push({ jenis: "SERTIFIKAT_PENGANGKUTAN_B3", sampai: ago(20) }); // kedaluwarsa → tidak bisa ditugaskan
      } else {
        docs.push({ jenis: "SERTIFIKAT_PENGANGKUTAN_B3", sampai: ago(-ri(200, 1000)) });
        docs.push({ jenis: "SERTIFIKAT_TANGGAP_DARURAT", sampai: id === 1 && idx === 2 ? ago(-25) : id === 5 && idx === 1 ? ago(45) : ago(-ri(200, 1000)) });
      }
      for (const d of docs) {
        dokumen.push({ id: ++dId, personelId: pid, jenis: d.jenis, nomor: `${d.jenis.startsWith("SIM") ? "SIM" : "SRT"}-${ri(100000, 999999)}`, berlakuSampai: d.sampai, fileUrl: null });
      }
    }
  });
  await simpanBanyak("pengelola", pengelola.map(({ id, nama, alamat, wilayahId, lat, lng, jenisKegiatan, penanggungJawab, biayaAngkutPerKm, biayaMinimum, kontak }) => ({ id, nama, alamat, wilayahId, lat, lng, jenisKegiatan, penanggungJawab, biayaAngkutPerKm, biayaMinimum, kontak, createdAt: ago(900) })));
  await simpanBanyak("tarifLayanan", tarif);
  await simpanBanyak("kendaraan", kendaraan.map((k) => ({ id: k.id, pengelolaId: k.pengelolaId, nopol: k.nopol, jenis: k.jenis, kapasitasKg: k.kapasitasKg, jenisLimbahDiizinkan: JSON.stringify(k.izin), izinAngkutBerlakuSampai: k.izinSampai, status: "SIAGA" })));
  await simpanBanyak("personel", personel.map((p) => ({ ...p, nik: `13${ri(10, 77)}${String(ri(1000000000, 9999999999)).padStart(12, "0")}`, noHp: noHp(), aktif: true })));
  await simpanBanyak("dokumenKompetensi", dokumen);

  // ---------- Sertifikasi pengelola (DATA CONTOH: nomor & penerbit fiktif) ----------
  const PENERBIT_CONTOH = "Instansi Penerbit Contoh (DATA CONTOH)";
  let nSert = 0;
  const sertifikasi: any[] = [];
  const nomorContoh = (kode: string, tahun: number) => `CONTOH-SERT/${kode}/${String(++nSert).padStart(3, "0")}/${tahun}`;
  const kategoriDari = (kode: string[]) => [...new Set(kode.map(kategoriUntukKode).filter(Boolean))] as KategoriLimbah[];
  pengelola.forEach((pg) => {
    const kat = kategoriDari(pg.def.layanan);
    const terbit = ago(ri(200, 500));
    const base = { pengelolaId: pg.id, penerbit: PENERBIT_CONTOH, contoh: true, diperiksaOlehId: null, diperiksaAt: plus(terbit, 5 * HARI) };
    if (pg.id === 6) {
      // Sertifikat lama kedaluwarsa + perpanjangan menunggu verifikasi DLH → belum muncul di pencarian.
      sertifikasi.push({ ...base, nomor: nomorContoh("PGK", 2023), jenisKegiatan: "PENGANGKUTAN", kategoriLimbah: JSON.stringify(kat), tanggalTerbit: ago(1100), berlakuSampai: ago(12), status: "TERVERIFIKASI", createdAt: ago(1100) });
      sertifikasi.push({ ...base, nomor: nomorContoh("PGK", 2026), jenisKegiatan: "PENGANGKUTAN", kategoriLimbah: JSON.stringify(kat), tanggalTerbit: ago(8), berlakuSampai: ago(-1817), status: "MENUNGGU", diperiksaAt: null, createdAt: ago(2) });
      return;
    }
    sertifikasi.push({ ...base, nomor: nomorContoh("PGK", terbit.getUTCFullYear()), jenisKegiatan: "PENGANGKUTAN", kategoriLimbah: JSON.stringify(kat), tanggalTerbit: terbit, berlakuSampai: ago(-ri(400, 1500)), status: "TERVERIFIKASI", createdAt: terbit });
    if (pg.id === 1) {
      sertifikasi.push({ ...base, nomor: nomorContoh("PGP", 2026), jenisKegiatan: "PENGUMPULAN", kategoriLimbah: JSON.stringify(["KIMIA_LAB", "ELEKTRONIK"]), tanggalTerbit: ago(10), berlakuSampai: ago(-1800), status: "MENUNGGU", diperiksaAt: null, createdAt: ago(1) });
    }
    if (pg.id === 4) {
      sertifikasi.push({ ...base, nomor: nomorContoh("PGL", 2025), jenisKegiatan: "PENGOLAHAN", kategoriLimbah: JSON.stringify(["BATERAI"]), tanggalTerbit: ago(60), berlakuSampai: ago(-1700), status: "DITOLAK", alasanTolak: "Dokumen pendukung tidak terbaca; mohon unggah ulang salinan izin yang jelas.", createdAt: ago(20) });
    }
  });
  await simpanBanyak("sertifikasi", sertifikasi);

  const bolehAngkut = (k: K, kode: string[]) => kode.every((c) => k.izin.includes(c) && (c !== "A337-1" || KENDARAAN_INFEKSIUS.includes(k.jenis)));
  const personelValid = (pgId: number, jenisP: string) => {
    const ok = personel.filter((p) => p.pengelolaId === pgId && p.jenis === jenisP && dokumen.filter((d) => d.personelId === p.id).every((d) => d.berlakuSampai > NOW));
    return ok.length ? ok : personel.filter((p) => p.pengelolaId === pgId && p.jenis === jenisP);
  };

  // ---------- Penghasil ----------
  const penghasil = PENGHASIL.map((def, i) => {
    const t = titikDi(W[def.wilayah]);
    return {
      id: i + 1,
      def,
      titik: t,
      row: {
        id: i + 1,
        nama: def.nama,
        tipe: def.tipe,
        sektor: def.sektor,
        alamat: def.alamat,
        wilayahId: W[def.wilayah].id,
        lat: t.lat,
        lng: t.lng,
        tanggalTerdaftar: def.masalah === "TIDAK_PERNAH" ? ago(ri(200, 300)) : ago(ri(700, 1500)),
        kontak: noHp(),
        penanggungJawab: namaOrang(),
      },
    };
  });
  await simpanBanyak("penghasil", penghasil.map((p) => p.row));
  await simpanBanyak(
    "profilTimbulan",
    penghasil.flatMap((p) => p.def.profil.map(([kode, kg]) => ({ penghasilId: p.id, jenisLimbahId: J[kode].id, estimasiKgPerBulan: kg, disimpanDiPendingin: kode === "A337-1" }))),
  );

  // ---------- Users ----------
  const hash = await bcrypt.hash(SANDI_DEMO, 10);
  const users: any[] = [];
  let uId = 0;
  const addUser = (email: string, nama: string, peran: string, extra: any = {}) => {
    users.push({ id: ++uId, email, nama, peran, passwordHash: hash, ...extra });
    return uId;
  };
  addUser("industri@silb3.test", namaOrang(), "PENGHASIL", { penghasilId: 1 });
  addUser("rs@silb3.test", namaOrang(), "PENGHASIL", { penghasilId: 17 });
  addUser("pengelola@silb3.test", namaOrang(), "PENGELOLA", { pengelolaId: 1 });
  addUser("dlh@silb3.test", namaOrang(), "DLH");
  addUser("dlh.solok@silb3.test", namaOrang(), "DLH");
  penghasil.forEach((p) => {
    if (p.def.email !== "industri@silb3.test" && p.def.email !== "rs@silb3.test") addUser(p.def.email, namaOrang(), "PENGHASIL", { penghasilId: p.id });
  });
  pengelola.forEach((p) => {
    if (p.def.email !== "pengelola@silb3.test") addUser(p.def.email, namaOrang(), "PENGELOLA", { pengelolaId: p.id });
  });
  await simpanBanyak("user", users);
  const userPenghasil = (id: number) => users.filter((u) => u.penghasilId === id).map((u) => u.id);
  const userPengelola = (id: number) => users.filter((u) => u.pengelolaId === id).map((u) => u.id);
  const userDlh = users.filter((u) => u.peran === "DLH").map((u) => u.id);
  const DLH_UTAMA = 4;

  // ---------- Riwayat transaksi 12 bulan ----------
  type Setor = { ph: (typeof penghasil)[number]; tanggal: Date; interval: number };
  const daftarSetor: Setor[] = [];
  for (const ph of penghasil) {
    if (ph.def.masalah === "TIDAK_PERNAH") continue;
    const isRS = ph.def.tipe === "RUMAH_SAKIT";
    const jarang = ph.def.masalah === "JARANG";
    let t = ago(365 - r(0, jarang ? 10 : isRS ? 10 : 30)).getTime();
    const akhir = (jarang ? ago(165) : ago(6)).getTime();
    while (t < akhir) {
      const interval = jarang ? r(55, 70) : isRS ? r(8, 13) : r(22, 36);
      daftarSetor.push({ ph, tanggal: new Date(t + r(7, 15) * JAM), interval });
      t += interval * HARI;
    }
  }
  daftarSetor.sort((a, b) => a.tanggal.getTime() - b.tanggal.getTime());

  const permintaan: any[] = [];
  const items: any[] = [];
  const penugasan: any[] = [];
  const manifes: any[] = [];
  const serah: any[] = [];
  const verifikasi: any[] = [];
  const batch: any[] = [];
  const perjalanan: any[] = [];
  const logs: any[] = [];
  const stok: any[] = [];
  let idPm = 0;
  let idBatch = 0;
  let idPj = 0;
  let idStok = 0;
  const seqTahun: Record<string, number> = {};
  const kodeBaru = (prefix: string, d: Date) => {
    const y = String(new Date(d.getTime() + 7 * JAM).getUTCFullYear());
    const key = prefix + y;
    seqTahun[key] = (seqTahun[key] ?? 0) + 1;
    return `${prefix}-${y}-${String(seqTahun[key]).padStart(5, "0")}`;
  };
  const musim = (d: Date) => {
    const m = d.getUTCMonth();
    return 1 + 0.14 * Math.sin(((m - 2) / 12) * 2 * Math.PI) + (m === 11 ? 0.15 : 0) + (m === 3 ? 0.08 : 0);
  };
  const prosesUntuk = (kel: string) =>
    kel === "INFEKSIUS" ? "INSINERASI" : kel === "CAIR" ? pick(["PEMANFAATAN_DAUR_ULANG", "DISERAHKAN_KE_PENGOLAH_LANJUTAN"]) : pick(["STABILISASI_SOLIDIFIKASI", "DISERAHKAN_KE_PENGOLAH_LANJUTAN", "INSINERASI", "PENIMBUNAN"]);

  const pilihPengelola = (ph: (typeof penghasil)[number], kode: string[]) => {
    const cocok = pengelola.filter((pg) => kode.every((k) => pg.def.layanan.includes(k)) && kendaraan.some((k) => k.pengelolaId === pg.id && bolehAngkut(k, kode)));
    if (!cocok.length) return null;
    const bobot = cocok.map((pg) => (1 / Math.pow(jarakJalanKm(ph.titik, pg.titik) + 15, 1.3)) * (pg.id === 1 ? 2.2 : 1) * (1 - pg.def.pTerlambat));
    let x = rnd() * bobot.reduce((s, b) => s + b, 0);
    for (let i = 0; i < cocok.length; i++) {
      x -= bobot[i];
      if (x <= 0) return cocok[i];
    }
    return cocok[cocok.length - 1];
  };

  for (const s of daftarSetor) {
    const { ph } = s;
    const isRS = ph.def.tipe === "RUMAH_SAKIT";
    const utama = [...ph.def.profil].sort((a, b) => b[1] - a[1])[0][0];
    let isi = ph.def.profil
      .filter(([kode]) => kode === utama || chance(kode === "A337-5" ? 0.15 : isRS ? 0.5 : 0.6))
      .map(([kode, kg]) => ({ kode, berat: Math.max(2, Math.round(kg * (s.interval / 30) * r(0.85, 1.15) * musim(s.tanggal) * (ph.def.masalah ? 0.8 : 1))) }));
    let pg = pilihPengelola(ph, isi.map((x) => x.kode));
    while (!pg && isi.length > 1) {
      isi = isi.sort((a, b) => b.berat - a.berat).slice(0, -1);
      pg = pilihPengelola(ph, isi.map((x) => x.kode));
    }
    if (!pg) continue;
    const kodeList = isi.map((x) => x.kode);
    const kend = kendaraan.filter((k) => k.pengelolaId === pg.id && bolehAngkut(k, kodeList)).sort((a, b) => b.kapasitasKg - a.kapasitasKg)[0];
    let total = isi.reduce((a, x) => a + x.berat, 0);
    if (total > kend.kapasitasKg * 0.95) {
      const f = (kend.kapasitasKg * 0.9) / total;
      isi = isi.map((x) => ({ ...x, berat: Math.round(x.berat * f) }));
      total = isi.reduce((a, x) => a + x.berat, 0);
    }
    const rincian = hitungBiaya({
      items: isi.map((x) => ({ kode: x.kode, nama: J[x.kode].nama, beratKg: x.berat })),
      tarif: pg.tarifMap,
      asal: ph.titik,
      depot: pg.titik,
      biayaAngkutPerKm: pg.biayaAngkutPerKm,
      biayaMinimum: pg.biayaMinimum,
    });
    const fas = fasilitasTerdekat(ph.titik);
    const id = ++idPm;
    const diajukanAt = s.tanggal;
    const diterimaAt = plus(diajukanAt, r(1, 5) * JAM);
    const dijadwalkanAt = plus(diterimaAt, r(1, 3) * JAM);
    const tanggalJemput = tambahHari(awalHari(diajukanAt), ri(1, 3));
    const eta = plus(tanggalJemput, (8 + r(0, 5)) * JAM);
    const telat = chance(pg.def.pTerlambat);
    const dijemputAt = plus(eta, telat ? r(40, 180) * MNT : r(-10, 20) * MNT);
    const disetujuiAt = plus(dijemputAt, r(5, 30) * MNT);
    const berangkatAt = plus(disetujuiAt, r(3, 10) * MNT);
    const dur = durasiRencanaMenit(ph.titik, fas);
    const tibaAt = plus(berangkatAt, dur * MNT * (telat ? r(1, 1.3) : r(0.9, 1.1)));
    const diverifikasiAt = plus(tibaAt, r(30, 120) * MNT);

    const u = rnd();
    const pBuruk = pg.def.pTidakSesuai;
    const eAktual = u < pBuruk ? r(0.11, 0.2) * (chance(0.5) ? -1 : 1) : u < pBuruk + 0.15 ? r(0.055, 0.095) * (chance(0.5) ? -1 : 1) : r(-0.04, 0.04);
    const kondisi = u < pBuruk && chance(0.3) ? "BOCOR" : chance(0.03) ? "LABEL_TIDAK_LENGKAP" : "BAIK";
    const beratTimbang = Math.round(total * (1 + r(-0.02, 0.02)) * 10) / 10;
    const beratAktual = Math.round(total * (1 + eAktual) * 10) / 10;
    const jumlahKemasan = isi.reduce((a, x) => a + Math.max(1, Math.ceil(x.berat / KEMASAN[x.kode].kg)), 0);
    const hv = tentukanHasilVerifikasi({
      jenisSesuai: true,
      karakteristikSesuai: true,
      beratPermintaanKg: total,
      beratManifesKg: beratTimbang,
      beratAktualKg: beratAktual,
      jumlahKemasanDokumen: jumlahKemasan,
      jumlahKemasanAktual: jumlahKemasan,
      kondisiKemasan: kondisi as any,
    });
    const tidakSesuai = hv.hasil === "TIDAK_SESUAI";

    const kendId = kend.id;
    const drv = pick(personelValid(pg.id, "PENGEMUDI"));
    const ptg = pick(personelValid(pg.id, "PETUGAS"));
    permintaan.push({
      id,
      kode: kodeBaru("REQ", diajukanAt),
      penghasilId: ph.id,
      pengelolaId: pg.id,
      tanggalDiminta: tanggalJemput,
      status: tidakSesuai ? "TIDAK_SESUAI" : "DIVERIFIKASI",
      estimasiBiaya: rincian.total,
      rincianBiaya: JSON.stringify(rincian),
      jarakKm: rincian.jarakKm,
      terlambat: telat,
      diajukanAt,
      diterimaAt,
      dijadwalkanAt,
      dijemputAt,
      berangkatAt,
      tibaAt,
      diverifikasiAt: tidakSesuai ? null : diverifikasiAt,
      tidakSesuaiAt: tidakSesuai ? diverifikasiAt : null,
      _fasilitasId: fas.id,
      _titik: ph.titik,
      _kendaraanId: kendId,
    });
    for (const x of isi) {
      items.push({ permintaanId: id, jenisLimbahId: J[x.kode].id, beratKgDiminta: x.berat, jumlahKemasan: Math.max(1, Math.ceil(x.berat / KEMASAN[x.kode].kg)), jenisKemasan: KEMASAN[x.kode].jenis });
    }
    penugasan.push({ permintaanId: id, kendaraanId: kendId, pengemudiId: drv.id, petugasId: ptg.id, tanggalJemput, urutanRute: 1, etaJemput: eta });
    const pgUser = userPengelola(pg.id)[0];
    manifes.push({
      nomor: kodeBaru("MNF", diterimaAt),
      permintaanId: id,
      qrToken: buatQrToken(QR_SECRET, idAcak()),
      status: tidakSesuai ? "DITOLAK_PENERIMA" : "DITERIMA_PENERIMA",
      fasilitasId: fas.id,
      createdAt: diterimaAt,
      riwayat: JSON.stringify([
        { status: "DRAFT", waktu: diterimaAt, oleh: pg.nama },
        { status: "MENUNGGU_PERSETUJUAN_PENGIRIM", waktu: dijemputAt, oleh: pg.nama },
        { status: "DISETUJUI_PENGIRIM", waktu: disetujuiAt, oleh: ph.def.nama },
        { status: tidakSesuai ? "DITOLAK_PENERIMA" : "DITERIMA_PENERIMA", waktu: diverifikasiAt, oleh: "DLH Provinsi Sumatera Barat" },
      ]),
    });
    serah.push({ permintaanId: id, tahap: "PENJEMPUTAN", olehUserId: pgUser, waktu: dijemputAt, beratTerukurKg: beratTimbang, jumlahKemasan, kondisiKemasan: "BAIK", catatan: null });
    serah.push({ permintaanId: id, tahap: "PENERIMAAN", olehUserId: DLH_UTAMA, waktu: plus(tibaAt, 10 * MNT), beratTerukurKg: beratAktual, jumlahKemasan, kondisiKemasan: kondisi, catatan: null });
    verifikasi.push({
      permintaanId: id,
      jenisSesuai: true,
      karakteristikSesuai: true,
      beratDokumenKg: beratTimbang,
      beratAktualKg: beratAktual,
      selisihPersen: hv.selisihPersen,
      jumlahKemasanDokumen: jumlahKemasan,
      jumlahKemasanAktual: jumlahKemasan,
      kondisiKemasan: kondisi,
      hasil: hv.hasil,
      alasan: JSON.stringify(hv.alasan),
      catatan: tidakSesuai ? "Limbah ditahan, menunggu klarifikasi penghasil & pengangkut" : null,
      waktu: diverifikasiAt,
    });
    if (!tidakSesuai) {
      const perKel: Record<string, number> = {};
      for (const x of isi) perKel[kelompokAreaUntuk(x.kode)] = (perKel[kelompokAreaUntuk(x.kode)] ?? 0) + x.berat * (beratAktual / total);
      for (const [kel, kg] of Object.entries(perKel)) {
        const area = fas.area.find((a) => a.kelompok === kel)!;
        const umur = (NOW.getTime() - tibaAt.getTime()) / HARI;
        const proses = prosesUntuk(kel);
        const status = umur > 45 ? "SELESAI" : umur > 15 ? "DIPROSES" : "DITERIMA";
        const tanggalProses = status === "SELESAI" ? plus(tibaAt, r(5, 30) * HARI) : status === "DIPROSES" ? plus(tibaAt, r(2, 10) * HARI) : null;
        batch.push({
          id: ++idBatch,
          kode: `BTH-${String(idBatch).padStart(5, "0")}`,
          permintaanId: id,
          fasilitasId: fas.id,
          areaId: area.id,
          tanggalPenerimaan: diverifikasiAt,
          beratKg: Math.round(kg * 10) / 10,
          proses: status === "DITERIMA" ? null : proses,
          tanggalProses,
          hasil: status === "SELESAI" ? (proses === "INSINERASI" ? "Insinerasi tuntas, abu residu dikemas untuk penimbunan" : "Proses tuntas, berita acara terlampir") : null,
          beratResiduKg: status === "SELESAI" ? Math.round(kg * (proses === "INSINERASI" ? r(0.05, 0.12) : r(0.1, 0.3)) * 10) / 10 : null,
          status,
          dokumenBukti: "[]",
        });
      }
    }
  }

  // Sesuaikan utilisasi awal fasilitas (±65% Padang, ±88% Solok)
  for (const area of semuaArea) {
    const target = area.kapasitasKg * area.target;
    const aktif = batch.filter((b) => b.areaId === area.id && b.status !== "SELESAI").sort((a, b) => a.tanggalPenerimaan - b.tanggalPenerimaan);
    let sum = aktif.reduce((s2, b) => s2 + b.beratKg, 0);
    for (const b of aktif) {
      if (sum <= target) break;
      b.status = "SELESAI";
      b.proses = b.proses ?? prosesUntuk(area.kelompok);
      const tp = plus(b.tanggalPenerimaan, r(3, 10) * HARI);
      b.tanggalProses = tp > NOW ? plus(NOW, -2 * JAM) : tp;
      b.hasil = "Proses tuntas, berita acara terlampir";
      b.beratResiduKg = Math.round(b.beratKg * 0.1 * 10) / 10;
      sum -= b.beratKg;
    }
    if (sum < target) {
      batch.push({
        id: ++idBatch,
        kode: `BTH-${String(idBatch).padStart(5, "0")}`,
        permintaanId: null,
        fasilitasId: area.fasilitasId,
        areaId: area.id,
        tanggalPenerimaan: ago(60),
        beratKg: Math.round(target - sum),
        keterangan: "Saldo awal: limbah tersimpan sebelum sistem berjalan",
        proses: "PENYIMPANAN_SEMENTARA",
        tanggalProses: ago(59),
        hasil: null,
        beratResiduKg: null,
        status: "DIPROSES",
        dokumenBukti: "[]",
      });
    }
  }
  for (const p of permintaan) {
    if (p.status !== "DIVERIFIKASI") continue;
    const bs = batch.filter((b) => b.permintaanId === p.id);
    if (bs.length && bs.every((b) => b.status === "SELESAI")) {
      p.status = "SELESAI";
      p.selesaiAt = new Date(Math.max(...bs.map((b) => b.tanggalProses.getTime())));
    }
  }

  // Riwayat jejak perjalanan untuk 8 order terakhir pengelola demo
  for (const p of permintaan.filter((x) => x.pengelolaId === 1 && x.status !== "TIDAK_SESUAI").slice(-8)) {
    const fas = fasilitas.find((f) => f.id === p._fasilitasId)!;
    const rute = buatRuteSimulasi([p._titik, fas]);
    const pjId = ++idPj;
    const dur = (p.tibaAt.getTime() - p.berangkatAt.getTime()) / MNT;
    perjalanan.push({ id: pjId, kendaraanId: p._kendaraanId, fasilitasId: fas.id, rute: JSON.stringify(rute), waktuBerangkat: p.berangkatAt, durasiRencanaMenit: dur, skenarioTerlambat: false, status: "TIBA", tibaAt: p.tibaAt, terlambatDiberitahu: true });
    p.perjalananId = pjId;
    for (let i = 0; i < rute.length; i += 2) {
      logs.push({ perjalananId: pjId, lat: rute[i][0], lng: rute[i][1], waktu: plus(p.berangkatAt, (dur * MNT * i) / (rute.length - 1)), keterangan: i === 0 ? "Berangkat dari lokasi penghasil" : null });
    }
  }

  // ---------- Order aktif untuk demo ----------
  type ItemAktif = { kode: string; berat: number };
  const nopol = (n: string) => kendaraan.find((k) => k.nopol === n)!;
  const drvDemo = personel.filter((p) => p.pengelolaId === 1 && p.jenis === "PENGEMUDI");
  const ptgDemo = personel.filter((p) => p.pengelolaId === 1 && p.jenis === "PETUGAS");
  const notif: any[] = [];

  const buatStok = (phId: number, it: ItemAktif, tanggalDihasilkan: Date, status: string, opts: { pendingin?: boolean; timbulan?: number; catatan?: string } = {}) => {
    const j = J[it.kode];
    const timbulan = opts.timbulan ?? Math.max(0.5, Math.round((it.berat / 30) * 10) / 10);
    const pendingin = opts.pendingin ?? false;
    const b = hitungBatasSimpan(tanggalDihasilkan, { kode: j.kode, kategori: j.kategori, sumber: j.sumber, disimpanDiPendingin: pendingin, timbulanHarianKg: timbulan });
    const id = ++idStok;
    stok.push({
      id,
      penghasilId: phId,
      jenisLimbahId: j.id,
      beratKg: it.berat,
      jumlahKemasan: Math.max(1, Math.ceil(it.berat / KEMASAN[it.kode].kg)),
      jenisKemasan: KEMASAN[it.kode].jenis,
      tanggalDihasilkan,
      disimpanDiPendingin: pendingin,
      timbulanHarianKg: timbulan,
      batasSimpan: b.batas,
      batasSimpanHari: b.hari,
      status,
      catatan: opts.catatan ?? null,
      createdAt: tanggalDihasilkan,
    });
    return id;
  };

  const buatAktif = (o: {
    phId: number;
    pgId: number;
    isi: ItemAktif[];
    status: string;
    diajukanAt: Date;
    tanggal: Date;
    kendaraan?: string;
    drv?: number;
    ptg?: number;
    urutan?: number | null;
    dijemputAt?: Date;
  }) => {
    const ph = penghasil.find((p) => p.id === o.phId)!;
    const pg = pengelola.find((p) => p.id === o.pgId)!;
    const rincian = hitungBiaya({
      items: o.isi.map((x) => ({ kode: x.kode, nama: J[x.kode].nama, beratKg: x.berat })),
      tarif: pg.tarifMap,
      asal: ph.titik,
      depot: pg.titik,
      biayaAngkutPerKm: pg.biayaAngkutPerKm,
      biayaMinimum: pg.biayaMinimum,
    });
    const id = ++idPm;
    const st = o.status;
    const lewat = (s: string) => {
      const urut = ["DIAJUKAN", "DITERIMA", "DIJADWALKAN", "DIJEMPUT", "DALAM_PERJALANAN", "TIBA_DI_FASILITAS"];
      return urut.indexOf(st) >= urut.indexOf(s);
    };
    const diterimaAt = lewat("DITERIMA") ? plus(o.diajukanAt, 2 * JAM) : null;
    const dijadwalkanAt = lewat("DIJADWALKAN") ? plus(o.diajukanAt, 4 * JAM) : null;
    const fas = fasilitasTerdekat(ph.titik);
    const total = o.isi.reduce((a, x) => a + x.berat, 0);
    const kemasan = o.isi.reduce((a, x) => a + Math.max(1, Math.ceil(x.berat / KEMASAN[x.kode].kg)), 0);
    const row: any = {
      id,
      kode: kodeBaru("REQ", o.diajukanAt),
      penghasilId: ph.id,
      pengelolaId: pg.id,
      tanggalDiminta: o.tanggal,
      status: st,
      estimasiBiaya: rincian.total,
      rincianBiaya: JSON.stringify(rincian),
      jarakKm: rincian.jarakKm,
      terlambat: false,
      diajukanAt: o.diajukanAt,
      diterimaAt,
      dijadwalkanAt,
      dijemputAt: lewat("DIJEMPUT") ? o.dijemputAt ?? plus(NOW, -30 * MNT) : null,
    };
    permintaan.push(row);
    const stokStatus = lewat("DIJEMPUT") ? "DISERAHKAN" : "DIAJUKAN";
    for (const x of o.isi) {
      const sid = buatStok(ph.id, x, ago(r(10, 40)), stokStatus, { pendingin: x.kode === "A337-1" });
      items.push({ permintaanId: id, stokTpsId: sid, jenisLimbahId: J[x.kode].id, beratKgDiminta: x.berat, jumlahKemasan: Math.max(1, Math.ceil(x.berat / KEMASAN[x.kode].kg)), jenisKemasan: KEMASAN[x.kode].jenis });
    }
    if (o.kendaraan) {
      const k = nopol(o.kendaraan);
      penugasan.push({
        permintaanId: id,
        kendaraanId: k.id,
        pengemudiId: o.drv ?? drvDemo[0].id,
        petugasId: o.ptg ?? ptgDemo[0].id,
        tanggalJemput: o.tanggal,
        urutanRute: o.urutan ?? null,
        etaJemput: plus(o.tanggal, (9 + (o.urutan ?? 1)) * JAM),
      });
    }
    if (diterimaAt) {
      const riwayat: any[] = [{ status: "DRAFT", waktu: diterimaAt, oleh: pg.nama }];
      let mStatus = "DRAFT";
      if (lewat("DIJEMPUT")) {
        const tJemput = row.dijemputAt as Date;
        riwayat.push({ status: "MENUNGGU_PERSETUJUAN_PENGIRIM", waktu: tJemput, oleh: pg.nama });
        mStatus = "MENUNGGU_PERSETUJUAN_PENGIRIM";
        serah.push({ permintaanId: id, tahap: "PENJEMPUTAN", olehUserId: userPengelola(pg.id)[0], waktu: tJemput, beratTerukurKg: Math.round(total * 1.01 * 10) / 10, jumlahKemasan: kemasan, kondisiKemasan: "BAIK", catatan: null });
      }
      if (lewat("DALAM_PERJALANAN")) {
        riwayat.push({ status: "DISETUJUI_PENGIRIM", waktu: plus(row.dijemputAt, 10 * MNT), oleh: ph.def.nama });
        mStatus = "DISETUJUI_PENGIRIM";
      }
      manifes.push({ nomor: kodeBaru("MNF", diterimaAt), permintaanId: id, qrToken: buatQrToken(QR_SECRET, idAcak()), status: mStatus, fasilitasId: lewat("DALAM_PERJALANAN") ? fas.id : null, createdAt: diterimaAt, riwayat: JSON.stringify(riwayat) });
    }
    return { row, ph, pg, fas };
  };

  // 3 DIAJUKAN
  const a1 = buatAktif({ phId: 18, pgId: 1, isi: [{ kode: "A337-1", berat: 120 }, { kode: "A337-2", berat: 15 }], status: "DIAJUKAN", diajukanAt: plus(NOW, -3 * JAM), tanggal: besok });
  const a2 = buatAktif({ phId: 2, pgId: 1, isi: [{ kode: "B105d", berat: 1200 }, { kode: "B104d", berat: 200 }], status: "DIAJUKAN", diajukanAt: plus(NOW, -50 * MNT), tanggal: lusa });
  buatAktif({ phId: 8, pgId: 5, isi: [{ kode: "B105d", berat: 1800 }, { kode: "B323-5", berat: 300 }], status: "DIAJUKAN", diajukanAt: plus(NOW, -5 * JAM), tanggal: lusa });
  // 2 DITERIMA (besok, belum dijadwalkan)
  buatAktif({ phId: 15, pgId: 1, isi: [{ kode: "B105d", berat: 900 }, { kode: "B110d", berat: 100 }], status: "DITERIMA", diajukanAt: ago(1.2), tanggal: besok });
  buatAktif({ phId: 9, pgId: 1, isi: [{ kode: "B105d", berat: 400 }, { kode: "A102d", berat: 60 }], status: "DITERIMA", diajukanAt: ago(1.1), tanggal: besok });
  // 3 DIJADWALKAN besok
  const j1 = buatAktif({ phId: 19, pgId: 1, isi: [{ kode: "A337-1", berat: 90 }], status: "DIJADWALKAN", diajukanAt: ago(2), tanggal: besok, kendaraan: "BA 8101 AL", drv: drvDemo[0].id, ptg: ptgDemo[0].id, urutan: 1 });
  buatAktif({ phId: 20, pgId: 1, isi: [{ kode: "A337-1", berat: 150 }, { kode: "A337-2", berat: 25 }], status: "DIJADWALKAN", diajukanAt: ago(2.2), tanggal: besok, kendaraan: "BA 8101 AL", drv: drvDemo[0].id, ptg: ptgDemo[0].id, urutan: 2 });
  buatAktif({ phId: 12, pgId: 1, isi: [{ kode: "B105d", berat: 350 }, { kode: "B104d", berat: 180 }], status: "DIJADWALKAN", diajukanAt: ago(1.8), tanggal: besok, kendaraan: "BA 8103 AL", drv: drvDemo[1].id, ptg: ptgDemo[1].id, urutan: 1 });

  // 1 DIJEMPUT (menunggu persetujuan manifes)
  const dj = buatAktif({ phId: 18, pgId: 1, isi: [{ kode: "A337-1", berat: 200 }], status: "DIJEMPUT", diajukanAt: ago(1.5), tanggal: awalHari(NOW), kendaraan: "BA 8102 AL", drv: drvDemo[2].id, ptg: ptgDemo[2].id, urutan: 1, dijemputAt: plus(NOW, -40 * MNT) });

  // 2 DALAM_PERJALANAN (1 skenario terlambat) + 1 TIBA
  const jalan = [
    { phId: 17, isi: [{ kode: "A337-1", berat: 180 }, { kode: "A337-2", berat: 20 }], kend: "BA 8101 AL", drv: drvDemo[0].id, ptg: ptgDemo[0].id, berangkat: plus(NOW, -2 * MNT), telat: true, status: "DALAM_PERJALANAN" },
    { phId: 1, isi: [{ kode: "B105d", berat: 800 }, { kode: "B110d", berat: 90 }], kend: "BA 8104 AL", drv: drvDemo[3].id, ptg: ptgDemo[1].id, berangkat: plus(NOW, -1 * MNT), telat: false, status: "DALAM_PERJALANAN" },
    { phId: 8, isi: [{ kode: "B105d", berat: 1500 }, { kode: "B110d", berat: 150 }, { kode: "B323-5", berat: 250 }], kend: "BA 8103 AL", drv: drvDemo[1].id, ptg: ptgDemo[2].id, berangkat: plus(NOW, -3 * JAM), telat: false, status: "TIBA_DI_FASILITAS" },
  ];
  const aktifJalan: any[] = [];
  for (const j of jalan) {
    const dijemputAt = plus(j.berangkat, -25 * MNT);
    const res = buatAktif({ phId: j.phId, pgId: 1, isi: j.isi, status: j.status, diajukanAt: ago(2), tanggal: awalHari(NOW), kendaraan: j.kend, drv: j.drv, ptg: j.ptg, urutan: 1, dijemputAt });
    const fas = res.fas;
    const rute = buatRuteSimulasi([res.ph.titik, fas]);
    const dur = durasiRencanaMenit(res.ph.titik, fas);
    const pjId = ++idPj;
    const tiba = j.status === "TIBA_DI_FASILITAS";
    perjalanan.push({ id: pjId, kendaraanId: nopol(j.kend).id, fasilitasId: fas.id, rute: JSON.stringify(rute), waktuBerangkat: j.berangkat, durasiRencanaMenit: dur, skenarioTerlambat: j.telat, status: tiba ? "TIBA" : "BERJALAN", tibaAt: tiba ? plus(NOW, -40 * MNT) : null, terlambatDiberitahu: false });
    logs.push({ perjalananId: pjId, lat: rute[0][0], lng: rute[0][1], waktu: j.berangkat, keterangan: "Berangkat dari lokasi penghasil" });
    if (tiba) logs.push({ perjalananId: pjId, lat: rute.at(-1)![0], lng: rute.at(-1)![1], waktu: plus(NOW, -40 * MNT), keterangan: "Tiba di fasilitas" });
    res.row.perjalananId = pjId;
    res.row.berangkatAt = j.berangkat;
    if (tiba) res.row.tibaAt = plus(NOW, -40 * MNT);
    nopol(j.kend).status = tiba ? "TIBA" : "DALAM_PERJALANAN";
    aktifJalan.push(res);
  }

  // ---------- Stok TPS ----------
  // Akun demo industri (5 item)
  buatStok(1, { kode: "A102d", berat: 120 }, ago(185), "TERSIMPAN", { timbulan: 2, catatan: "Aki forklift bekas" });
  const stokOli = buatStok(1, { kode: "B105d", berat: 1450 }, ago(87), "TERSIMPAN", { timbulan: 55 });
  const stokMajun = buatStok(1, { kode: "B110d", berat: 160 }, ago(355), "TERSIMPAN", { timbulan: 4 });
  buatStok(1, { kode: "B104d", berat: 210 }, ago(40), "TERSIMPAN", { timbulan: 5 });
  buatStok(1, { kode: "B107d", berat: 35 }, ago(20), "TERSIMPAN", { timbulan: 0.5 });
  void stokOli;
  void stokMajun;
  // Akun demo RS
  buatStok(17, { kode: "A337-1", berat: 28 }, plus(NOW, -30 * JAM), "TERSIMPAN", { pendingin: false, timbulan: 15, catatan: "Ruang rawat inap, belum masuk cold storage" });
  buatStok(17, { kode: "A337-1", berat: 210 }, ago(20), "TERSIMPAN", { pendingin: true, timbulan: 15 });
  buatStok(17, { kode: "A337-2", berat: 18 }, ago(30), "TERSIMPAN", { timbulan: 0.6 });
  // Penghasil lain: 1–2 item tersimpan
  for (const ph of penghasil) {
    if (ph.id === 1 || ph.id === 17) continue;
    const n = ri(1, 2);
    for (let i = 0; i < n; i++) {
      const [kode, kg] = ph.def.profil[i % ph.def.profil.length];
      const pendingin = kode === "A337-1";
      buatStok(ph.id, { kode, berat: Math.max(5, Math.round(kg * r(0.2, 0.6))) }, ago(ph.def.masalah ? r(100, 200) : r(2, 25)), "TERSIMPAN", { pendingin, timbulan: Math.round((kg / 30) * 10) / 10 });
    }
  }

  // ---------- Simpan transaksi ----------
  const bersih = (o: any) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith("_")));
  await simpanBanyak("perjalanan", perjalanan);
  await simpanBanyak("permintaan", permintaan.map(bersih));
  await simpanBanyak("stokTPS", stok);
  await simpanBanyak("itemPermintaan", items);
  await simpanBanyak("penugasan", penugasan);
  await simpanBanyak("manifes", manifes);
  await simpanBanyak("serahTerima", serah);
  await simpanBanyak("verifikasi", verifikasi);
  await simpanBanyak("batchPengelolaan", batch);
  await simpanBanyak("logTracking", logs);
  for (const k of kendaraan.filter((x) => x.status !== "SIAGA")) await prisma.kendaraan.update({ where: { id: k.id }, data: { status: k.status } });

  // ---------- Notifikasi awal ----------
  const n = (userId: number, tipe: string, judul: string, pesan: string, link: string | null, dibaca: boolean, jamLalu: number, kunciUnik: string | null = null) =>
    notif.push({ userId, tipe, judul, pesan, link, dibaca, createdAt: plus(NOW, -jamLalu * JAM), kunciUnik });
  const [jRS, jInd, jTiba] = aktifJalan;
  for (const u of userPengelola(1)) {
    n(u, "PERMINTAAN_BARU", "Permintaan penjemputan baru", `${a1.ph.def.nama} mengajukan ${a1.row.kode}.`, `/pengelola/order/${a1.row.id}`, false, 3);
    n(u, "PERMINTAAN_BARU", "Permintaan penjemputan baru", `${a2.ph.def.nama} mengajukan ${a2.row.kode}.`, `/pengelola/order/${a2.row.id}`, false, 0.8);
    n(u, "STATUS_DOKUMEN", "Manifes menunggu persetujuan pengirim", `Manifes untuk ${dj.row.kode} menunggu persetujuan ${dj.ph.def.nama}.`, `/pengelola/order/${dj.row.id}`, true, 0.6);
    n(u, "JADWAL_PENJEMPUTAN", "Penjemputan dijadwalkan", `${j1.row.kode} dijadwalkan besok dengan BA 8101 AL.`, `/pengelola/order/${j1.row.id}`, true, 40);
  }
  for (const u of userPenghasil(17)) {
    n(u, "STATUS_DOKUMEN", "Limbah dalam perjalanan", `${jRS.row.kode} sedang diangkut menuju ${jRS.fas.nama}.`, `/penghasil/permintaan/${jRS.row.id}`, false, 0.03);
    n(u, "JADWAL_PENJEMPUTAN", "Penjemputan dijadwalkan", `${jRS.row.kode} dijadwalkan hari ini.`, `/penghasil/permintaan/${jRS.row.id}`, true, 20);
  }
  for (const u of userPenghasil(1)) {
    n(u, "STATUS_DOKUMEN", "Limbah dalam perjalanan", `${jInd.row.kode} sedang diangkut menuju ${jInd.fas.nama}.`, `/penghasil/permintaan/${jInd.row.id}`, false, 0.02);
    n(u, "JADWAL_PENJEMPUTAN", "Penjemputan dijadwalkan", `${jInd.row.kode} dijadwalkan hari ini.`, `/penghasil/permintaan/${jInd.row.id}`, true, 22);
  }
  for (const u of userDlh) {
    n(u, "STATUS_DOKUMEN", "Kendaraan tiba, menunggu verifikasi", `${jTiba.row.kode} (BA 8103 AL) tiba di ${jTiba.fas.nama}.`, `/dlh/verifikasi`, false, 0.65, `TIBA:${jTiba.row.id}`);
    n(u, "STATUS_DOKUMEN", "Kendaraan menuju fasilitas", `${jRS.row.kode} berangkat menuju ${jRS.fas.nama}.`, `/dlh/verifikasi`, true, 0.03);
  }
  await simpanBanyak("notifikasi", notif);

  // Postgres: seed menyisipkan id eksplisit, jadi sequence autoincrement harus disetel ulang
  // agar data baru (mis. pendaftaran akun) tidak bentrok id.
  if ((process.env.DATABASE_URL ?? "").startsWith("postgres")) {
    for (const tabel of [
      "Wilayah", "User", "JenisLimbah", "Penghasil", "ProfilTimbulan", "Pengelola", "TarifLayanan", "StokTPS", "Permintaan", "ItemPermintaan",
      "Kendaraan", "Personel", "DokumenKompetensi", "Penugasan", "Perjalanan", "LogTracking", "Manifes", "SerahTerima", "Verifikasi",
      "Fasilitas", "AreaPenyimpanan", "BatchPengelolaan", "Notifikasi", "Sertifikasi", "Berkas", "PercobaanLogin",
    ]) {
      await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${tabel}"', 'id'), COALESCE((SELECT MAX(id) FROM "${tabel}"), 0) + 1, false)`);
    }
  }

  const ringkas = {
    permintaan: permintaan.length,
    selesai: permintaan.filter((p) => p.status === "SELESAI").length,
    diverifikasi: permintaan.filter((p) => p.status === "DIVERIFIKASI").length,
    tidakSesuai: permintaan.filter((p) => p.status === "TIDAK_SESUAI").length,
    batch: batch.length,
    stok: stok.length,
    users: users.length,
  };
  console.log("Seed selesai:", ringkas);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
