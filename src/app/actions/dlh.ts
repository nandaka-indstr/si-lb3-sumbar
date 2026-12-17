"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { denganPesan } from "@/components/Flash";
import { prisma } from "@/lib/db";
import { sesiAksi } from "@/lib/auth";
import { validasiTransisi, validasiTransisiManifes } from "@/lib/domain/statusPermintaan";
import { tentukanHasilVerifikasi } from "@/lib/domain/verifikasi";
import { cekPenerimaan, hitungKapasitasArea } from "@/lib/domain/kapasitas";
import { AMBANG_KAPASITAS_MERAH } from "@/config/regulasi";
import { KONDISI_KEMASAN, LABEL_HASIL, PROSES_PENGELOLAAN, parseJsonArray } from "@/lib/domain/konstanta";
import { kunci } from "@/lib/domain/notifikasi";
import { notifDlh, notifPengelola, notifPenghasil } from "@/lib/server/notif";
import { manifesDariToken } from "@/lib/server/qr";
import { kebutuhanPerKelompok } from "@/lib/server/fasilitas";
import { simpanUpload } from "@/lib/server/upload";
import { berat, persen } from "@/lib/format";
import { hariKey } from "@/lib/waktu";
import { pesanError, type HasilAksi } from "@/lib/utils";

const err = (e: unknown): HasilAksi => ({ ok: false, pesan: pesanError(e) });
const zodPesan = (e: z.ZodError) => e.issues.map((i) => i.message).join("\n");

function tambahRiwayat(riwayat: string, status: string, oleh: string) {
  const r = JSON.parse(riwayat) as unknown[];
  r.push({ status, waktu: new Date(), oleh });
  return JSON.stringify(r);
}

// ---------------- D5: scan QR #2 (penerimaan) ----------------
const skemaTerima = z.object({
  token: z.string().min(5),
  beratTerukurKg: z.coerce.number({ message: "Berat timbang wajib angka" }).positive("Berat timbang harus > 0"),
  jumlahKemasan: z.coerce.number().int().min(1, "Jumlah kemasan minimal 1"),
  kondisiKemasan: z.enum(KONDISI_KEMASAN, { message: "Kondisi kemasan wajib dipilih" }),
  catatan: z.string().trim().max(300).optional(),
});

export async function konfirmasiPenerimaan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("DLH");
    const v = skemaTerima.safeParse({ token: fd.get("token"), beratTerukurKg: fd.get("beratTerukurKg"), jumlahKemasan: fd.get("jumlahKemasan"), kondisiKemasan: fd.get("kondisiKemasan"), catatan: (fd.get("catatan") as string) || undefined });
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const r = await manifesDariToken(v.data.token);
    if ("error" in r) return { ok: false, pesan: r.error ?? "Token tidak valid" };
    const p = await prisma.permintaan.findUnique({ where: { id: r.manifes.permintaanId }, include: { serahTerima: true } });
    if (!p) return { ok: false, pesan: "Permintaan tidak ditemukan" };
    if (p.status !== "TIBA_DI_FASILITAS") return { ok: false, pesan: `Scan #2 hanya untuk kendaraan yang sudah tiba (status saat ini: ${p.status}).` };
    if (p.serahTerima.some((x) => x.tahap === "PENERIMAAN")) redirect(denganPesan(`/dlh/verifikasi/${p.id}`, "Serah terima #2 sudah tercatat; lanjut verifikasi."));
    const foto = await simpanUpload(fd.get("foto") as File | null, `terima-${p.kode}`);
    await prisma.serahTerima.create({ data: { permintaanId: p.id, tahap: "PENERIMAAN", olehUserId: s.userId, waktu: new Date(), beratTerukurKg: v.data.beratTerukurKg, jumlahKemasan: v.data.jumlahKemasan, kondisiKemasan: v.data.kondisiKemasan, catatan: v.data.catatan, fotoUrl: foto?.url } });
    revalidatePath("/dlh", "layout");
    redirect(denganPesan(`/dlh/verifikasi/${p.id}`, `Serah terima #2 tercatat (QR sah, data pengangkutan cocok). Lanjutkan verifikasi kesesuaian ${p.kode}.`));
  } catch (e) {
    return err(e);
  }
}

// ---------------- D4: verifikasi kesesuaian ----------------
const skemaVerifikasi = z.object({
  id: z.coerce.number().int().positive(),
  jenisSesuai: z.boolean(),
  karakteristikSesuai: z.boolean(),
  beratAktualKg: z.coerce.number({ message: "Berat aktual wajib angka" }).positive("Berat aktual harus > 0"),
  jumlahKemasanAktual: z.coerce.number().int().min(0),
  kondisiKemasan: z.enum(KONDISI_KEMASAN),
  catatan: z.string().trim().max(500).optional(),
  konfirmasiKapasitas: z.boolean(),
});

export async function simpanVerifikasi(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    await sesiAksi("DLH");
    const v = skemaVerifikasi.safeParse({
      id: fd.get("id"),
      jenisSesuai: fd.get("jenisSesuai") === "on",
      karakteristikSesuai: fd.get("karakteristikSesuai") === "on",
      beratAktualKg: fd.get("beratAktualKg"),
      jumlahKemasanAktual: fd.get("jumlahKemasanAktual"),
      kondisiKemasan: fd.get("kondisiKemasan"),
      catatan: (fd.get("catatan") as string) || undefined,
      konfirmasiKapasitas: fd.get("konfirmasiKapasitas") === "on",
    });
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const d = v.data;
    const p = await prisma.permintaan.findUnique({
      where: { id: d.id },
      include: { items: { include: { jenisLimbah: true } }, serahTerima: true, manifes: true, penugasan: true, perjalanan: true, penghasil: true, pengelola: true },
    });
    if (!p || !p.manifes) return { ok: false, pesan: "Permintaan/manifes tidak ditemukan" };
    if (!p.serahTerima.some((x) => x.tahap === "PENERIMAAN")) return { ok: false, pesan: "Lakukan scan QR #2 (serah terima penerimaan) terlebih dahulu." };
    const st1 = p.serahTerima.find((x) => x.tahap === "PENJEMPUTAN");
    const diminta = p.items.reduce((a, i) => a + i.beratKgDiminta, 0);
    const kemasanDok = st1?.jumlahKemasan ?? p.items.reduce((a, i) => a + i.jumlahKemasan, 0);
    const hv = tentukanHasilVerifikasi({
      jenisSesuai: d.jenisSesuai,
      karakteristikSesuai: d.karakteristikSesuai,
      beratPermintaanKg: diminta,
      beratManifesKg: st1?.beratTerukurKg ?? diminta,
      beratAktualKg: d.beratAktualKg,
      jumlahKemasanDokumen: kemasanDok,
      jumlahKemasanAktual: d.jumlahKemasanAktual,
      kondisiKemasan: d.kondisiKemasan,
    });
    const tidakSesuai = hv.hasil === "TIDAK_SESUAI";
    validasiTransisi(p.status, tidakSesuai ? "TIDAK_SESUAI" : "DIVERIFIKASI", "DLH");
    validasiTransisiManifes(p.manifes.status, tidakSesuai ? "DITOLAK_PENERIMA" : "DITERIMA_PENERIMA", "DLH");
    const fasilitasId = p.manifes.fasilitasId ?? p.perjalanan?.fasilitasId;
    if (!fasilitasId) return { ok: false, pesan: "Fasilitas tujuan tidak diketahui" };

    // kapasitas area
    const kebutuhan = kebutuhanPerKelompok(p.items, d.beratAktualKg);
    const area = await prisma.areaPenyimpanan.findMany({ where: { fasilitasId }, include: { batch: { where: { status: { in: ["DITERIMA", "DIPROSES"] } }, select: { beratKg: true, status: true } } } });
    if (!tidakSesuai) {
      const lebih = Object.entries(kebutuhan)
        .map(([kel, kg]) => {
          const a = area.find((x) => x.kelompok === kel)!;
          const kap = hitungKapasitasArea(a.kapasitasKg, a.batch);
          return { a, cek: cekPenerimaan(a.kapasitasKg, kap.terpakai, kg) };
        })
        .filter((x) => x.cek.melebihi);
      if (lebih.length && !d.konfirmasiKapasitas)
        return { ok: false, pesan: `Penerimaan akan melebihi kapasitas: ${lebih.map((x) => `${x.a.nama} → ${persen(x.cek.persenSetelah)}`).join(", ")}. Centang "konfirmasi tetap terima" untuk melanjutkan.` };
    }

    const now = new Date();
    const oleh = "DLH Provinsi Sumatera Barat";
    await prisma.$transaction(async (tx) => {
      await tx.verifikasi.create({
        data: {
          permintaanId: p.id,
          jenisSesuai: d.jenisSesuai,
          karakteristikSesuai: d.karakteristikSesuai,
          beratDokumenKg: st1?.beratTerukurKg ?? diminta,
          beratAktualKg: d.beratAktualKg,
          selisihPersen: hv.selisihPersen,
          jumlahKemasanDokumen: kemasanDok,
          jumlahKemasanAktual: d.jumlahKemasanAktual,
          kondisiKemasan: d.kondisiKemasan,
          hasil: hv.hasil,
          alasan: JSON.stringify(hv.alasan),
          catatan: d.catatan,
          waktu: now,
        },
      });
      await tx.manifes.update({ where: { id: p.manifes!.id }, data: { status: tidakSesuai ? "DITOLAK_PENERIMA" : "DITERIMA_PENERIMA", riwayat: tambahRiwayat(p.manifes!.riwayat, tidakSesuai ? "DITOLAK_PENERIMA" : "DITERIMA_PENERIMA", oleh) } });
      await tx.permintaan.update({ where: { id: p.id }, data: tidakSesuai ? { status: "TIDAK_SESUAI", tidakSesuaiAt: now } : { status: "DIVERIFIKASI", diverifikasiAt: now } });
      if (p.penugasan) await tx.kendaraan.update({ where: { id: p.penugasan.kendaraanId }, data: { status: "SIAGA" } });
      if (!tidakSesuai) {
        for (const [kel, kg] of Object.entries(kebutuhan)) {
          const a = area.find((x) => x.kelompok === kel)!;
          const terakhir = await tx.batchPengelolaan.findFirst({ orderBy: { kode: "desc" }, select: { kode: true } });
          const n = terakhir ? Number(terakhir.kode.slice(4)) + 1 : 1;
          await tx.batchPengelolaan.create({ data: { kode: `BTH-${String(n).padStart(5, "0")}`, permintaanId: p.id, fasilitasId, areaId: a.id, tanggalPenerimaan: now, beratKg: Math.round(kg * 10) / 10, status: "DITERIMA" } });
        }
      }
    });

    const label = LABEL_HASIL[hv.hasil];
    const dDok = { tipe: "STATUS_DOKUMEN" as const, judul: tidakSesuai ? "Manifes ditolak penerima" : "Manifes diterima penerima", pesan: `${p.kode}: hasil verifikasi DLH "${label}" — berat aktual ${berat(d.beratAktualKg)} (selisih ${persen(hv.selisihPersen)}). ${hv.alasan.join("; ")}.` };
    await notifPenghasil(p.penghasilId, { ...dDok, link: `/penghasil/permintaan/${p.id}` });
    await notifPengelola(p.pengelolaId, { ...dDok, link: `/pengelola/order/${p.id}` });
    if (tidakSesuai) {
      const dTs = { tipe: "KETIDAKSESUAIAN_DATA" as const, judul: "Limbah tidak sesuai — ditahan", pesan: `${p.kode} dinyatakan TIDAK SESUAI oleh DLH: ${hv.alasan.join("; ")}. Limbah ditahan dan perlu tindak lanjut.` };
      await notifPenghasil(p.penghasilId, { ...dTs, link: `/penghasil/permintaan/${p.id}` });
      await notifPengelola(p.pengelolaId, { ...dTs, link: `/pengelola/order/${p.id}` });
    } else {
      // peringatan kapasitas setelah penerimaan
      const areaBaru = await prisma.areaPenyimpanan.findMany({ where: { fasilitasId }, include: { fasilitas: true, batch: { where: { status: { in: ["DITERIMA", "DIPROSES"] } }, select: { beratKg: true, status: true } } } });
      for (const a of areaBaru) {
        const kap = hitungKapasitasArea(a.kapasitasKg, a.batch);
        if (kap.persen >= AMBANG_KAPASITAS_MERAH)
          await notifDlh({ tipe: "KAPASITAS_FASILITAS", judul: "Kapasitas area hampir penuh", pesan: `${a.nama} di ${a.fasilitas.nama} terisi ${persen(kap.persen)} setelah penerimaan ${p.kode}.`, link: "/dlh/kapasitas", kunciUnik: kunci.kapasitas(a.id, hariKey(now)) });
      }
    }
    revalidatePath("/", "layout");
    const pesanOk = `Verifikasi ${p.kode} tersimpan: ${label}.${tidakSesuai ? " Limbah ditahan; notifikasi ketidaksesuaian dikirim ke penghasil & pengelola." : " Batch pengelolaan dibuat; silakan catat proses pengelolaan."}`;
    redirect(denganPesan(tidakSesuai ? `/dlh/verifikasi/${p.id}` : `/dlh/batch?permintaan=${p.id}`, pesanOk));
  } catch (e) {
    return err(e);
  }
}

// ---------------- D7: pencatatan pengelolaan ----------------
const skemaBatch = z.object({
  id: z.coerce.number().int().positive(),
  proses: z.enum(PROSES_PENGELOLAAN, { message: "Pilih proses pengelolaan" }),
  tanggalProses: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal proses wajib diisi"),
  status: z.enum(["DIPROSES", "SELESAI"]),
  beratResiduKg: z.union([z.literal(""), z.coerce.number().min(0, "Berat residu tidak boleh negatif")]).optional(),
  hasil: z.string().trim().max(500).optional(),
});

export async function simpanBatch(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    await sesiAksi("DLH");
    const v = skemaBatch.safeParse({ id: fd.get("id"), proses: fd.get("proses"), tanggalProses: fd.get("tanggalProses"), status: fd.get("status"), beratResiduKg: fd.get("beratResiduKg") ?? "", hasil: (fd.get("hasil") as string) || undefined });
    if (!v.success) return { ok: false, pesan: zodPesan(v.error) };
    const d = v.data;
    const b = await prisma.batchPengelolaan.findUnique({ where: { id: d.id }, include: { permintaan: { include: { batch: true } } } });
    if (!b) return { ok: false, pesan: "Batch tidak ditemukan" };
    if (b.status === "SELESAI") return { ok: false, pesan: "Batch sudah selesai dan tidak dapat diubah." };
    const residu = d.beratResiduKg === "" || d.beratResiduKg === undefined ? null : d.beratResiduKg;
    if (d.status === "SELESAI" && !d.hasil) return { ok: false, pesan: "Isi keterangan hasil untuk menyelesaikan batch." };
    if (residu !== null && residu > b.beratKg) return { ok: false, pesan: "Berat residu tidak boleh melebihi berat batch." };
    const bukti = parseJsonArray<{ nama: string; url: string }>(b.dokumenBukti);
    for (const f of fd.getAll("bukti")) {
      const up = await simpanUpload(f as File, `bukti-${b.kode}`);
      if (up) bukti.push(up);
    }
    const tgl = new Date(`${d.tanggalProses}T12:00:00+07:00`);
    await prisma.batchPengelolaan.update({ where: { id: b.id }, data: { proses: d.proses, tanggalProses: tgl, status: d.status, beratResiduKg: residu, hasil: d.hasil ?? null, dokumenBukti: JSON.stringify(bukti) } });
    let pesan = `Batch ${b.kode} disimpan (${d.status === "SELESAI" ? "selesai — kapasitas terpakai berkurang" : "diproses"}).`;
    if (d.status === "SELESAI" && b.permintaan) {
      const semuaSelesai = b.permintaan.batch.every((x) => x.id === b.id || x.status === "SELESAI");
      if (semuaSelesai && b.permintaan.status === "DIVERIFIKASI") {
        validasiTransisi(b.permintaan.status, "SELESAI", "DLH");
        await prisma.permintaan.update({ where: { id: b.permintaan.id }, data: { status: "SELESAI", selesaiAt: new Date() } });
        await notifPenghasil(b.permintaan.penghasilId, { tipe: "STATUS_DOKUMEN", judul: "Pengelolaan limbah selesai", pesan: `Seluruh limbah ${b.permintaan.kode} telah selesai dikelola di fasilitas DLH. Bukti dapat dilihat di riwayat setoran.`, link: `/penghasil/permintaan/${b.permintaan.id}` });
        await notifPengelola(b.permintaan.pengelolaId, { tipe: "STATUS_DOKUMEN", judul: "Order selesai", pesan: `${b.permintaan.kode} berstatus SELESAI.`, link: `/pengelola/order/${b.permintaan.id}` });
        pesan += ` Permintaan ${b.permintaan.kode} kini SELESAI.`;
      }
    }
    revalidatePath("/", "layout");
    return { ok: true, pesan };
  } catch (e) {
    return err(e);
  }
}

// ---------------- D2: pengingat kepatuhan ----------------
export async function kirimPengingat(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    await sesiAksi("DLH");
    const id = Number(fd.get("penghasilId"));
    const alasan = String(fd.get("alasan") ?? "");
    const ph = await prisma.penghasil.findUnique({ where: { id } });
    if (!ph) return { ok: false, pesan: "Penghasil tidak ditemukan" };
    const n = await notifPenghasil(id, {
      tipe: "PENGINGAT_KEPATUHAN",
      judul: "Pengingat kepatuhan pengelolaan limbah B3",
      pesan: `DLH Provinsi Sumatera Barat mengingatkan ${ph.nama} untuk segera menyerahkan limbah B3 ke pengelola berizin. Temuan: ${alasan || "frekuensi setoran di bawah ketentuan"}.`,
      link: "/penghasil/permintaan/baru",
    });
    return { ok: true, pesan: `Pengingat terkirim ke ${n} akun ${ph.nama}.` };
  } catch (e) {
    return err(e);
  }
}
