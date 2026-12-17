import { describe, expect, it } from "vitest";
import { hitungBiaya } from "./biaya";
import { haversineKm, jarakJalanKm } from "./geo";
import { hitungBatasSimpan, jadwalPengingat, pengingatJatuhTempo, statusMasaSimpan, tentukanAturanBatasSimpan } from "./masaSimpan";
import { hitungSaw } from "./saw";
import { alokasiKendaraan, nearestNeighbor, optimasiRute, panjangRute, twoOpt } from "./rute";
import { tentukanHasilVerifikasi, perluNotifSelisihPenjemputan } from "./verifikasi";
import { evaluasiKepatuhan } from "./kepatuhan";
import { hitungSimulasi, posisiPadaRute, perluLogBaru, type Koordinat } from "./simulasiGps";
import { bolehTransisi, validasiTransisi } from "./statusPermintaan";
import { cekKelayakanPersonel, hitungKapasitasArea, validasiPenugasan } from "./kapasitas";
import { buatQrToken, ekstrakToken, verifikasiQrToken } from "./qrToken";

const HARI = 86_400_000;
const JAM = 3_600_000;

describe("biaya (5.3)", () => {
  const padang = { lat: -0.92, lng: 100.39 };
  const bukittinggi = { lat: -0.305, lng: 100.369 };
  it("menghitung biaya limbah, angkut pergi-pulang, dan total", () => {
    const r = hitungBiaya({ items: [{ kode: "B105d", beratKg: 100 }, { kode: "B110d", beratKg: 50 }], tarif: { B105d: 3000, B110d: 4000 }, asal: padang, depot: bukittinggi, biayaAngkutPerKm: 15000, biayaMinimum: 750000 });
    expect(r.biayaLimbah).toBe(100 * 3000 + 50 * 4000);
    const km = Math.round(haversineKm(padang, bukittinggi) * 1.3 * 10) / 10;
    expect(r.jarakKm).toBe(km);
    expect(r.biayaAngkut).toBe(Math.round(km * 2 * 15000));
    expect(r.total).toBe(r.biayaLimbah + r.biayaAngkut);
    expect(r.minimumDiterapkan).toBe(false);
  });
  it("menerapkan biaya minimum", () => {
    const r = hitungBiaya({ items: [{ kode: "A337-1", beratKg: 5 }], tarif: { "A337-1": 12000 }, asal: padang, depot: padang, biayaAngkutPerKm: 15000, biayaMinimum: 750000 });
    expect(r.total).toBe(750000);
    expect(r.minimumDiterapkan).toBe(true);
  });
  it("menolak jenis tanpa tarif", () => {
    expect(() => hitungBiaya({ items: [{ kode: "X", beratKg: 1 }], tarif: {}, asal: padang, depot: padang, biayaAngkutPerKm: 1, biayaMinimum: 0 })).toThrow();
  });
  it("faktor kelok 1,3", () => {
    expect(jarakJalanKm(padang, bukittinggi)).toBeCloseTo(haversineKm(padang, bukittinggi) * 1.3, 6);
  });
});

describe("batas simpan (5.2)", () => {
  const base = { kategori: 2, sumber: "Tidak spesifik", disimpanDiPendingin: false, timbulanHarianKg: 5 };
  it("infeksius suhu ruang 2 hari, pendingin 90 hari", () => {
    expect(tentukanAturanBatasSimpan({ ...base, kode: "A337-1", kategori: 1 }).hari).toBe(2);
    expect(tentukanAturanBatasSimpan({ ...base, kode: "A337-1", kategori: 1, disimpanDiPendingin: true }).hari).toBe(90);
  });
  it("timbulan ≥ 50 kg/hari 90 hari; kat 1 kecil 180; kat 2 kecil 365", () => {
    expect(tentukanAturanBatasSimpan({ ...base, kode: "B105d", timbulanHarianKg: 50 }).hari).toBe(90);
    expect(tentukanAturanBatasSimpan({ ...base, kode: "A102d", kategori: 1 }).hari).toBe(180);
    expect(tentukanAturanBatasSimpan({ ...base, kode: "B110d" }).hari).toBe(365);
    expect(tentukanAturanBatasSimpan({ ...base, kode: "Z", sumber: "Spesifik khusus" }).hari).toBe(365);
  });
  it("menghitung tanggal batas & warna", () => {
    const t0 = new Date("2026-01-01T00:00:00Z");
    const { batas } = hitungBatasSimpan(t0, { ...base, kode: "B105d", timbulanHarianKg: 60 });
    expect(batas.getTime() - t0.getTime()).toBe(90 * HARI);
    expect(statusMasaSimpan(new Date(t0.getTime() + 10 * HARI), t0, batas).level).toBe("HIJAU");
    expect(statusMasaSimpan(new Date(t0.getTime() + 70 * HARI), t0, batas).level).toBe("KUNING");
    expect(statusMasaSimpan(new Date(t0.getTime() + 85 * HARI), t0, batas).level).toBe("MERAH");
    expect(statusMasaSimpan(new Date(t0.getTime() + 91 * HARI), t0, batas).level).toBe("LEWAT");
  });
  it("infeksius 2 hari: merah ≤ 24 jam", () => {
    const t0 = new Date("2026-01-01T00:00:00Z");
    const batas = new Date(t0.getTime() + 2 * HARI);
    expect(statusMasaSimpan(new Date(t0.getTime() + 10 * JAM), t0, batas).level).toBe("HIJAU");
    expect(statusMasaSimpan(new Date(t0.getTime() + 30 * JAM), t0, batas).level).toBe("MERAH");
  });
  it("jadwal pengingat & label terakhir yang jatuh tempo", () => {
    expect(jadwalPengingat(90).map((p) => p.label)).toEqual(["H-30", "H-7", "H-3", "H-1", "H-0", "LEWAT"]);
    expect(jadwalPengingat(2).map((p) => p.label)).toEqual(["24 jam", "6 jam", "LEWAT"]);
    const batas = new Date("2026-03-01T00:00:00Z");
    expect(pengingatJatuhTempo(new Date(batas.getTime() - 40 * HARI), batas, 90)).toBeNull();
    expect(pengingatJatuhTempo(new Date(batas.getTime() - 5 * HARI), batas, 90)).toBe("H-7");
    expect(pengingatJatuhTempo(new Date(batas.getTime() - 2 * HARI), batas, 90)).toBe("H-3");
    expect(pengingatJatuhTempo(new Date(batas.getTime() + JAM), batas, 90)).toBe("LEWAT");
    expect(pengingatJatuhTempo(new Date(batas.getTime() - 5 * JAM), batas, 2)).toBe("6 jam");
  });
});

describe("SAW (5.4)", () => {
  const alt = [
    { id: 1, biaya: 1_000_000, jarak: 10, ketepatan: 90, kesesuaian: 95 },
    { id: 2, biaya: 2_000_000, jarak: 5, ketepatan: 95, kesesuaian: 98 },
    { id: 3, biaya: 1_500_000, jarak: 30, ketepatan: 80, kesesuaian: 90 },
  ];
  it("normalisasi min-max cost/benefit", () => {
    const h = hitungSaw(alt, { biaya: 40, jarak: 25, ketepatan: 20, kesesuaian: 15 });
    const a1 = h.find((x) => x.id === 1)!;
    expect(a1.normal.biaya).toBe(1); // termurah
    expect(a1.normal.jarak).toBeCloseTo((30 - 10) / 25);
    expect(a1.normal.ketepatan).toBeCloseTo((90 - 80) / 15);
    const a3 = h.find((x) => x.id === 3)!;
    expect(a3.normal.jarak).toBe(0);
    expect(h[0].peringkat).toBe(1);
    expect(h.reduce((s, x) => s + x.skor, 0)).toBeGreaterThan(0);
  });
  it("bobot berubah → peringkat berubah", () => {
    const biaya = hitungSaw(alt, { biaya: 100, jarak: 0, ketepatan: 0, kesesuaian: 0 });
    const jarak = hitungSaw(alt, { biaya: 0, jarak: 100, ketepatan: 0, kesesuaian: 0 });
    expect(biaya[0].id).toBe(1);
    expect(jarak[0].id).toBe(2);
  });
  it("max = min → nilai normal 1", () => {
    const h = hitungSaw([{ id: 1, biaya: 5, jarak: 5, ketepatan: 5, kesesuaian: 5 }], { biaya: 1, jarak: 1, ketepatan: 1, kesesuaian: 1 });
    expect(h[0].skor).toBeCloseTo(1);
  });
});

describe("rute (5.5)", () => {
  const depot = { lat: 0, lng: 0 };
  const tujuan = { lat: 0, lng: 0.05 };
  const pts = [
    { id: 1, lat: 0, lng: 0.4, beratKg: 100, kodeLimbah: ["B105d"] },
    { id: 2, lat: 0, lng: 0.1, beratKg: 100, kodeLimbah: ["B105d"] },
    { id: 3, lat: 0, lng: 0.3, beratKg: 100, kodeLimbah: ["B105d"] },
    { id: 4, lat: 0, lng: 0.2, beratKg: 100, kodeLimbah: ["B105d"] },
  ];
  it("nearest neighbor memilih titik terdekat berturut-turut", () => {
    expect(nearestNeighbor(depot, pts).map((p) => p.id)).toEqual([2, 4, 3, 1]);
  });
  it("2-opt tidak memperburuk rute", () => {
    const acak = [pts[0], pts[1], pts[2], pts[3]];
    const hasil = twoOpt(depot, acak, tujuan);
    expect(panjangRute(depot, hasil, tujuan)).toBeLessThanOrEqual(panjangRute(depot, acak, tujuan) + 1e-9);
  });
  it("alokasi menghormati kapasitas & izin jenis", () => {
    const kend = [
      { id: 10, kapasitasKg: 250, jenis: "TRUK_BOX", jenisLimbahDiizinkan: ["B105d"] },
      { id: 11, kapasitasKg: 1000, jenis: "TRUK_BAK_TERTUTUP", jenisLimbahDiizinkan: ["B105d"] },
    ];
    const { alokasi, muatan, takTeralokasi } = alokasiKendaraan(depot, pts, kend);
    expect(muatan.get(10)!).toBeLessThanOrEqual(250);
    expect([...alokasi.values()].flat().length + takTeralokasi.length).toBe(4);
    const infeksius = alokasiKendaraan(depot, [{ id: 9, lat: 0, lng: 0.1, beratKg: 10, kodeLimbah: ["A337-1"] }], [{ id: 1, kapasitasKg: 1000, jenis: "TRUK_BAK_TERTUTUP", jenisLimbahDiizinkan: ["A337-1"] }]);
    expect(infeksius.takTeralokasi.length).toBe(1);
  });
  it("optimasi menghasilkan ETA berurutan dan penghematan ≥ 0", () => {
    const h = optimasiRute({ tanggal: new Date("2026-01-01T17:00:00Z"), depot, titik: pts, kendaraan: [{ id: 1, kapasitasKg: 5000, jenis: "TRUK_BOX", jenisLimbahDiizinkan: ["B105d"] }], fasilitas: [{ id: 1, ...tujuan }] });
    const r = h.rute[0];
    expect(r.urutan.map((u) => u.urutan)).toEqual([1, 2, 3, 4]);
    for (let i = 1; i < r.urutan.length; i++) expect(r.urutan[i].eta.getTime()).toBeGreaterThan(r.urutan[i - 1].eta.getTime());
    expect(r.hematKm).toBeGreaterThanOrEqual(0);
  });
});

describe("verifikasi (5.9)", () => {
  const base = { jenisSesuai: true, karakteristikSesuai: true, beratPermintaanKg: 1000, beratManifesKg: 1000, jumlahKemasanDokumen: 5, jumlahKemasanAktual: 5, kondisiKemasan: "BAIK" as const };
  it("±5% sesuai, 5–10% catatan, > 10% tidak sesuai", () => {
    expect(tentukanHasilVerifikasi({ ...base, beratAktualKg: 1040 }).hasil).toBe("SESUAI");
    expect(tentukanHasilVerifikasi({ ...base, beratAktualKg: 1070 }).hasil).toBe("SESUAI_DENGAN_CATATAN");
    expect(tentukanHasilVerifikasi({ ...base, beratAktualKg: 850 }).hasil).toBe("TIDAK_SESUAI");
  });
  it("memakai selisih terbesar antara permintaan & manifes", () => {
    const r = tentukanHasilVerifikasi({ ...base, beratManifesKg: 1070, beratAktualKg: 1070 });
    expect(r.hasil).toBe("SESUAI_DENGAN_CATATAN");
    expect(r.selisihPersen).toBeCloseTo(7);
  });
  it("jenis berbeda atau bocor → tidak sesuai; label → catatan", () => {
    expect(tentukanHasilVerifikasi({ ...base, beratAktualKg: 1000, jenisSesuai: false }).hasil).toBe("TIDAK_SESUAI");
    expect(tentukanHasilVerifikasi({ ...base, beratAktualKg: 1000, kondisiKemasan: "BOCOR" }).hasil).toBe("TIDAK_SESUAI");
    expect(tentukanHasilVerifikasi({ ...base, beratAktualKg: 1000, kondisiKemasan: "LABEL_TIDAK_LENGKAP" }).hasil).toBe("SESUAI_DENGAN_CATATAN");
  });
  it("notifikasi selisih saat penjemputan > 5%", () => {
    expect(perluNotifSelisihPenjemputan(1000, 1070)).toBe(true);
    expect(perluNotifSelisihPenjemputan(1000, 1030)).toBe(false);
  });
});

describe("kepatuhan (5.10)", () => {
  const now = new Date("2026-06-30T00:00:00Z");
  const profil = [{ estimasiKgPerBulan: 300, batasSimpanHari: 90 }];
  it("tidak pernah setor → tinggi", () => {
    const r = evaluasiKepatuhan({ now, tanggalTerdaftar: new Date(now.getTime() - 200 * HARI), setoran: [], profil });
    expect(r.aturan.map((a) => a.kode)).toContain("TIDAK_PERNAH");
    expect(r.level).toBe("TINGGI");
  });
  it("jarang + realisasi rendah → tinggi", () => {
    const r = evaluasiKepatuhan({ now, tanggalTerdaftar: new Date(now.getTime() - 900 * HARI), setoran: [{ tanggal: new Date(now.getTime() - 170 * HARI), beratKg: 300 }], profil });
    expect(r.aturan.map((a) => a.kode).sort()).toEqual(["JARANG", "REALISASI_RENDAH"]);
    expect(r.level).toBe("TINGGI");
  });
  it("satu aturan → sedang; patuh → rendah", () => {
    const setoranRutin = Array.from({ length: 6 }, (_, i) => ({ tanggal: new Date(now.getTime() - (i * 30 + 5) * HARI), beratKg: 300 }));
    expect(evaluasiKepatuhan({ now, tanggalTerdaftar: new Date(now.getTime() - 900 * HARI), setoran: setoranRutin, profil }).level).toBe("RENDAH");
    const sedikit = setoranRutin.map((s) => ({ ...s, beratKg: 100 }));
    expect(evaluasiKepatuhan({ now, tanggalTerdaftar: new Date(now.getTime() - 900 * HARI), setoran: sedikit, profil }).level).toBe("SEDANG");
  });
});

describe("simulasi GPS (7)", () => {
  const rute: Koordinat[] = [
    [0, 0],
    [0, 1],
    [0, 2],
  ];
  it("interpolasi posisi sepanjang polyline", () => {
    expect(posisiPadaRute(rute, 0).lng).toBe(0);
    expect(posisiPadaRute(rute, 0.5).lng).toBeCloseTo(1, 5);
    expect(posisiPadaRute(rute, 0.75).lng).toBeCloseTo(1.5, 5);
    expect(posisiPadaRute(rute, 1).lng).toBe(2);
  });
  it("progress dengan kecepatan simulasi & skenario terlambat", () => {
    const berangkat = new Date("2026-01-01T00:00:00Z");
    const normal = hitungSimulasi({ now: new Date(berangkat.getTime() + 3 * 60_000), waktuBerangkat: berangkat, durasiRencanaMenit: 120, kecepatanSimulasi: 20, skenarioTerlambat: false });
    expect(normal.progress).toBeCloseTo(0.5);
    expect(normal.tiba).toBe(false);
    const telat = hitungSimulasi({ now: new Date(berangkat.getTime() + 8 * 60_000), waktuBerangkat: berangkat, durasiRencanaMenit: 120, kecepatanSimulasi: 20, skenarioTerlambat: true });
    expect(telat.durasiEfektifMenit).toBe(180);
    expect(telat.terlambat).toBe(true); // 160 menit sim > 120 + 30
    const tiba = hitungSimulasi({ now: new Date(berangkat.getTime() + 10 * 60_000), waktuBerangkat: berangkat, durasiRencanaMenit: 120, kecepatanSimulasi: 20, skenarioTerlambat: false });
    expect(tiba.tiba).toBe(true);
  });
  it("log paling sering 1 per menit", () => {
    const t = new Date("2026-01-01T00:00:00Z");
    expect(perluLogBaru(null, t)).toBe(true);
    expect(perluLogBaru(t, new Date(t.getTime() + 30_000))).toBe(false);
    expect(perluLogBaru(t, new Date(t.getTime() + 60_000))).toBe(true);
  });
});

describe("state machine, kapasitas, QR", () => {
  it("transisi valid/tidak valid", () => {
    expect(bolehTransisi("DIAJUKAN", "DITERIMA", "PENGELOLA")).toBe(true);
    expect(bolehTransisi("DIAJUKAN", "DITERIMA", "PENGHASIL")).toBe(false);
    expect(bolehTransisi("DIJADWALKAN", "DIBATALKAN", "PENGHASIL")).toBe(false);
    expect(bolehTransisi("DALAM_PERJALANAN", "TIBA_DI_FASILITAS", "PENGELOLA")).toBe(false);
    expect(() => validasiTransisi("SELESAI", "DIJEMPUT", "PENGELOLA")).toThrow();
  });
  it("kapasitas area hanya menghitung DITERIMA/DIPROSES", () => {
    const k = hitungKapasitasArea(1000, [{ beratKg: 500, status: "DITERIMA" }, { beratKg: 300, status: "DIPROSES" }, { beratKg: 400, status: "SELESAI" }]);
    expect(k.terpakai).toBe(800);
    expect(k.level).toBe("KUNING");
  });
  it("validasi penugasan: dokumen kedaluwarsa, double-booking, kapasitas, infeksius", () => {
    const tgl = new Date("2026-05-01T00:00:00Z");
    const ok = new Date("2027-01-01T00:00:00Z");
    const lama = new Date("2026-01-01T00:00:00Z");
    const drv = { id: 1, jenis: "PENGEMUDI", aktif: true, dokumen: [{ jenis: "SIM_B2_UMUM", berlakuSampai: ok }, { jenis: "SERTIFIKAT_PENGANGKUTAN_B3", berlakuSampai: ok }] };
    const ptg = { id: 2, jenis: "PETUGAS", aktif: true, dokumen: [{ jenis: "SERTIFIKAT_PENGANGKUTAN_B3", berlakuSampai: lama }] };
    expect(cekKelayakanPersonel(ptg, tgl).length).toBe(1);
    const err = validasiPenugasan({
      tanggal: tgl,
      kodeLimbah: ["A337-1"],
      beratKg: 900,
      kendaraan: { id: 5, jenis: "TRUK_BAK_TERTUTUP", kapasitasKg: 1000, jenisLimbahDiizinkan: ["A337-1"], izinAngkutBerlakuSampai: ok, status: "SIAGA" },
      pengemudi: drv,
      petugas: ptg,
      penugasanLainHariItu: [{ kendaraanId: 5, pengemudiId: 9, petugasId: 9, beratKg: 200 }, { kendaraanId: 6, pengemudiId: 1, petugasId: 8, beratKg: 10 }],
    });
    expect(err.some((e) => e.includes("infeksius"))).toBe(true);
    expect(err.some((e) => e.includes("Kapasitas"))).toBe(true);
    expect(err.some((e) => e.includes("double-booking"))).toBe(true);
    expect(err.some((e) => e.startsWith("Petugas"))).toBe(true);
  });
  it("token QR HMAC tidak bisa dipalsukan", () => {
    const t = buatQrToken("rahasia");
    expect(verifikasiQrToken(t, "rahasia")).toBe(true);
    expect(verifikasiQrToken(t, "lain")).toBe(false);
    expect(verifikasiQrToken(t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"), "rahasia")).toBe(false);
    expect(ekstrakToken(`http://localhost:3000/scan/${t}`)).toBe(t);
  });
});
