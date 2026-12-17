"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sesiAksi } from "@/lib/auth";
import { hitungBatasSimpan } from "@/lib/domain/masaSimpan";
import { validasiTransisi, validasiTransisiManifes } from "@/lib/domain/statusPermintaan";
import { opsiPengelola, type OpsiPengelola } from "@/lib/server/permintaan";
import { kodePermintaanBaru } from "@/lib/server/kode";
import { notifPengelola } from "@/lib/server/notif";
import { dariHariKey, dariInputDatetime, awalHari } from "@/lib/waktu";
import { pesanError, type HasilAksi } from "@/lib/utils";
import { berat, rupiah, tanggal } from "@/lib/format";

const skemaStok = z.object({
  jenisLimbahId: z.coerce.number({ message: "Jenis limbah wajib dipilih" }).int().positive("Jenis limbah wajib dipilih"),
  beratKg: z.coerce.number({ message: "Berat harus berupa angka" }).positive("Berat harus lebih dari 0").max(100000, "Berat terlalu besar"),
  jumlahKemasan: z.coerce.number().int("Jumlah kemasan harus bilangan bulat").min(1, "Minimal 1 kemasan"),
  jenisKemasan: z.string().trim().min(1, "Jenis kemasan wajib diisi"),
  tanggalDihasilkan: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Tanggal dihasilkan tidak valid"),
  timbulanHarianKg: z.coerce.number({ message: "Timbulan harian harus angka" }).min(0, "Timbulan tidak boleh negatif"),
  disimpanDiPendingin: z.boolean(),
  catatan: z.string().trim().max(300).optional(),
});

export async function tambahStok(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGHASIL");
    const v = skemaStok.safeParse({
      jenisLimbahId: fd.get("jenisLimbahId"),
      beratKg: fd.get("beratKg"),
      jumlahKemasan: fd.get("jumlahKemasan"),
      jenisKemasan: fd.get("jenisKemasan"),
      tanggalDihasilkan: fd.get("tanggalDihasilkan"),
      timbulanHarianKg: fd.get("timbulanHarianKg"),
      disimpanDiPendingin: fd.get("disimpanDiPendingin") === "on",
      catatan: (fd.get("catatan") as string) || undefined,
    });
    if (!v.success) return { ok: false, pesan: v.error.issues.map((i) => i.message).join("\n") };
    const d = v.data;
    const tgl = dariInputDatetime(d.tanggalDihasilkan);
    if (tgl.getTime() > Date.now() + 60_000) return { ok: false, pesan: "Tanggal dihasilkan tidak boleh di masa depan" };
    const j = await prisma.jenisLimbah.findUnique({ where: { id: d.jenisLimbahId } });
    if (!j) return { ok: false, pesan: "Jenis limbah tidak ditemukan" };
    const b = hitungBatasSimpan(tgl, { kode: j.kode, kategori: j.kategori, sumber: j.sumber, disimpanDiPendingin: d.disimpanDiPendingin, timbulanHarianKg: d.timbulanHarianKg });
    await prisma.stokTPS.create({
      data: {
        penghasilId: s.penghasilId!,
        jenisLimbahId: j.id,
        beratKg: d.beratKg,
        jumlahKemasan: d.jumlahKemasan,
        jenisKemasan: d.jenisKemasan,
        tanggalDihasilkan: tgl,
        disimpanDiPendingin: d.disimpanDiPendingin,
        timbulanHarianKg: d.timbulanHarianKg,
        batasSimpan: b.batas,
        batasSimpanHari: b.hari,
        catatan: d.catatan,
      },
    });
    revalidatePath("/penghasil", "layout");
    return { ok: true, pesan: `Stok ${j.kode} tersimpan. Batas simpan ${b.hari} hari (${b.aturan.kondisi}) → ${tanggal(b.batas)}.` };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}

export async function hapusStok(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGHASIL");
    const id = Number(fd.get("id"));
    const st = await prisma.stokTPS.findFirst({ where: { id, penghasilId: s.penghasilId! } });
    if (!st) return { ok: false, pesan: "Stok tidak ditemukan" };
    if (st.status !== "TERSIMPAN") return { ok: false, pesan: "Stok yang sudah diajukan/diserahkan tidak dapat dihapus" };
    await prisma.stokTPS.delete({ where: { id } });
    revalidatePath("/penghasil", "layout");
    return { ok: true, pesan: "Stok dihapus" };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}

async function ambilStokDipilih(penghasilId: number, ids: number[]) {
  const stok = await prisma.stokTPS.findMany({ where: { id: { in: ids }, penghasilId, status: "TERSIMPAN" }, include: { jenisLimbah: true } });
  return stok;
}

export type HasilBanding = { ok: boolean; pesan?: string; opsi?: OpsiPengelola[]; totalKg?: number };

/** P2: tabel perbandingan biaya dari pengelola yang cocok. */
export async function bandingkanBiaya(stokIds: number[], tanggalKey: string): Promise<HasilBanding> {
  try {
    const s = await sesiAksi("PENGHASIL");
    if (!stokIds.length) return { ok: false, pesan: "Pilih minimal satu item stok" };
    const stok = await ambilStokDipilih(s.penghasilId!, stokIds);
    if (stok.length !== stokIds.length) return { ok: false, pesan: "Sebagian stok tidak tersedia (mungkin sudah diajukan)" };
    const ph = await prisma.penghasil.findUniqueOrThrow({ where: { id: s.penghasilId! } });
    const items = gabungItem(stok);
    const opsi = await opsiPengelola({ asal: ph, items, tanggal: tanggalKey ? dariHariKey(tanggalKey) : undefined });
    opsi.sort((a, b) => Number(b.cocok) - Number(a.cocok) || (a.rincian?.total ?? Infinity) - (b.rincian?.total ?? Infinity));
    return { ok: true, opsi, totalKg: items.reduce((x, i) => x + i.beratKg, 0) };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}

function gabungItem(stok: { beratKg: number; jenisLimbah: { kode: string; nama: string } }[]) {
  const m = new Map<string, { kode: string; nama: string; beratKg: number }>();
  for (const st of stok) {
    const x = m.get(st.jenisLimbah.kode) ?? { kode: st.jenisLimbah.kode, nama: st.jenisLimbah.nama, beratKg: 0 };
    x.beratKg += st.beratKg;
    m.set(st.jenisLimbah.kode, x);
  }
  return [...m.values()];
}

export async function ajukanPermintaan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGHASIL");
    const stokIds = fd.getAll("stokId").map(Number).filter(Boolean);
    const pengelolaId = Number(fd.get("pengelolaId"));
    const tanggalKey = String(fd.get("tanggal") ?? "");
    const catatan = String(fd.get("catatan") ?? "").trim() || null;
    if (!stokIds.length) return { ok: false, pesan: "Pilih minimal satu item stok" };
    if (!pengelolaId) return { ok: false, pesan: "Pilih pengelola dari tabel perbandingan" };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalKey)) return { ok: false, pesan: "Tanggal penjemputan wajib diisi" };
    const tgl = dariHariKey(tanggalKey);
    if (tgl < awalHari(new Date())) return { ok: false, pesan: "Tanggal penjemputan tidak boleh sebelum hari ini" };
    const stok = await ambilStokDipilih(s.penghasilId!, stokIds);
    if (stok.length !== stokIds.length) return { ok: false, pesan: "Sebagian stok tidak tersedia" };
    const ph = await prisma.penghasil.findUniqueOrThrow({ where: { id: s.penghasilId! } });
    const opsi = (await opsiPengelola({ asal: ph, items: gabungItem(stok), tanggal: tgl })).find((o) => o.pengelolaId === pengelolaId);
    if (!opsi || !opsi.cocok || !opsi.rincian) return { ok: false, pesan: `Pengelola tidak memenuhi syarat: ${opsi?.alasan.join("; ") ?? "tidak ditemukan"}` };
    const kode = await kodePermintaanBaru();
    const p = await prisma.$transaction(async (tx) => {
      const p = await tx.permintaan.create({
        data: {
          kode,
          penghasilId: ph.id,
          pengelolaId,
          tanggalDiminta: tgl,
          status: "DIAJUKAN",
          estimasiBiaya: opsi.rincian!.total,
          rincianBiaya: JSON.stringify(opsi.rincian),
          jarakKm: opsi.rincian!.jarakKm,
          catatan,
          items: {
            create: stok.map((st) => ({ stokTpsId: st.id, jenisLimbahId: st.jenisLimbahId, beratKgDiminta: st.beratKg, jumlahKemasan: st.jumlahKemasan, jenisKemasan: st.jenisKemasan })),
          },
        },
      });
      await tx.stokTPS.updateMany({ where: { id: { in: stokIds } }, data: { status: "DIAJUKAN" } });
      return p;
    });
    const totalKg = stok.reduce((x, st) => x + st.beratKg, 0);
    await notifPengelola(pengelolaId, {
      tipe: "PERMINTAAN_BARU",
      judul: "Permintaan penjemputan baru",
      pesan: `${ph.nama} mengajukan ${kode}: ${berat(totalKg)} (${[...new Set(stok.map((x) => x.jenisLimbah.kode))].join(", ")}), tanggal ${tanggal(tgl)}, estimasi ${rupiah(opsi.rincian.total)}.`,
      link: `/pengelola/order/${p.id}`,
    });
    revalidatePath("/penghasil", "layout");
    return { ok: true, pesan: `Permintaan ${kode} berhasil diajukan.`, redirect: `/penghasil/permintaan/${p.id}` };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}

export async function batalkanPermintaan(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGHASIL");
    const id = Number(fd.get("id"));
    const p = await prisma.permintaan.findFirst({ where: { id, penghasilId: s.penghasilId! }, include: { items: true, penghasil: true } });
    if (!p) return { ok: false, pesan: "Permintaan tidak ditemukan" };
    validasiTransisi(p.status, "DIBATALKAN", "PENGHASIL");
    await prisma.$transaction([
      prisma.permintaan.update({ where: { id }, data: { status: "DIBATALKAN", dibatalkanAt: new Date() } }),
      prisma.stokTPS.updateMany({ where: { id: { in: p.items.map((i) => i.stokTpsId).filter((x): x is number => !!x) } }, data: { status: "TERSIMPAN" } }),
    ]);
    await notifPengelola(p.pengelolaId, { tipe: "STATUS_DOKUMEN", judul: "Permintaan dibatalkan", pesan: `${p.penghasil.nama} membatalkan ${p.kode}.`, link: `/pengelola/order/${p.id}` });
    revalidatePath("/penghasil", "layout");
    return { ok: true, pesan: "Permintaan dibatalkan, stok dikembalikan ke TPS." };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}

export async function setujuiManifes(_p: HasilAksi, fd: FormData): Promise<HasilAksi> {
  try {
    const s = await sesiAksi("PENGHASIL");
    const id = Number(fd.get("id"));
    const p = await prisma.permintaan.findFirst({ where: { id, penghasilId: s.penghasilId! }, include: { manifes: true, penghasil: true } });
    if (!p?.manifes) return { ok: false, pesan: "Manifes tidak ditemukan" };
    validasiTransisiManifes(p.manifes.status, "DISETUJUI_PENGIRIM", "PENGHASIL");
    const riwayat = JSON.parse(p.manifes.riwayat) as unknown[];
    riwayat.push({ status: "DISETUJUI_PENGIRIM", waktu: new Date(), oleh: p.penghasil.nama });
    await prisma.manifes.update({ where: { id: p.manifes.id }, data: { status: "DISETUJUI_PENGIRIM", riwayat: JSON.stringify(riwayat) } });
    await notifPengelola(p.pengelolaId, {
      tipe: "STATUS_DOKUMEN",
      judul: "Manifes disetujui pengirim",
      pesan: `${p.penghasil.nama} menyetujui manifes ${p.manifes.nomor} (${p.kode}). Kendaraan dapat memulai perjalanan.`,
      link: `/pengelola/order/${p.id}`,
    });
    revalidatePath("/", "layout");
    return { ok: true, pesan: "Manifes disetujui. Pengelola dapat memulai perjalanan." };
  } catch (e) {
    return { ok: false, pesan: pesanError(e) };
  }
}
