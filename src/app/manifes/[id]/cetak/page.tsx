import { notFound, redirect } from "next/navigation";
import { getSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ambilPermintaanLengkap, totalBerat, jumlahKemasan } from "@/lib/server/permintaan";
import { QrGambar } from "@/components/qr/QrGambar";
import { LABEL_KARAKTERISTIK, LABEL_KONDISI, LABEL_STATUS_MANIFES, LABEL_JENIS_KENDARAAN, parseJsonArray, type Karakteristik, type StatusManifes } from "@/lib/domain/konstanta";
import { berat, tanggal, tanggalWaktu } from "@/lib/format";
import { CetakButton } from "./CetakButton";
import { sertifikasiAktif } from "@/lib/domain/sertifikasi";

export const metadata = { title: "Cetak Manifes" };

function Kotak({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <div className="rounded border border-slate-400 p-3">
      <p className="mb-1 text-[11px] font-bold tracking-wide text-slate-600 uppercase">{judul}</p>
      <div className="text-sm">{children}</div>
    </div>
  );
}

export default async function CetakManifes({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSesi();
  if (!s) redirect("/login");
  const { id } = await params;
  const m = await prisma.manifes.findUnique({ where: { id: Number(id) } });
  if (!m) notFound();
  const p = await ambilPermintaanLengkap(m.permintaanId);
  if (!p) notFound();
  const boleh = s.peran === "DLH" || (s.peran === "PENGHASIL" && s.penghasilId === p.penghasilId) || (s.peran === "PENGELOLA" && s.pengelolaId === p.pengelolaId);
  if (!boleh) notFound();
  const fasilitas = m.fasilitasId ? await prisma.fasilitas.findUnique({ where: { id: m.fasilitasId } }) : null;
  const st1 = p.serahTerima.find((x) => x.tahap === "PENJEMPUTAN");
  const st2 = p.serahTerima.find((x) => x.tahap === "PENERIMAAN");
  const t = p.penugasan;
  const sertAktif = sertifikasiAktif(await prisma.sertifikasi.findMany({ where: { pengelolaId: p.pengelolaId } }));

  return (
    <div className="mx-auto max-w-3xl bg-white p-8 text-slate-900 print:p-0">
      <div className="no-print mb-4 flex justify-between">
        <span className="rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">PROTOTIPE — DATA DUMMY</span>
        <CetakButton />
      </div>
      <div className="print-area border-2 border-slate-800 p-6">
        <div className="flex items-start justify-between gap-4 border-b-2 border-slate-800 pb-3">
          <div>
            <p className="text-xs font-semibold text-slate-600">SI-LB3 SUMATERA BARAT</p>
            <h1 className="text-xl font-bold">DOKUMEN PENGANGKUTAN LIMBAH B3 (MANIFES)</h1>
            <p className="font-mono text-sm">No. {m.nomor}</p>
            <p className="text-xs">
              Status: <b>{LABEL_STATUS_MANIFES[m.status as StatusManifes]}</b> · Permintaan {p.kode} · Dibuat {tanggalWaktu(m.createdAt)}
            </p>
          </div>
          <QrGambar token={m.qrToken} ukuran={120} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Kotak judul="1. Pengirim (Penghasil)">
            <p className="font-semibold">{p.penghasil.nama}</p>
            <p>{p.penghasil.alamat}</p>
            <p>{p.penghasil.wilayah.nama}</p>
            <p>Telp. {p.penghasil.kontak}</p>
          </Kotak>
          <Kotak judul="2. Pengangkut (Pengelola)">
            <p className="font-semibold">{p.pengelola.nama}</p>
            <p>Sertifikat: {sertAktif.map((x) => x.nomor).join(", ") || "-"}</p>
            <p>Kendaraan: {t ? `${t.kendaraan.nopol} (${LABEL_JENIS_KENDARAAN[t.kendaraan.jenis]})` : "-"}</p>
            <p>Pengemudi: {t?.pengemudi.nama ?? "-"}</p>
          </Kotak>
          <Kotak judul="3. Penerima">
            <p className="font-semibold">{fasilitas?.nama ?? "Fasilitas Penampungan DLH Sumbar (ditentukan saat berangkat)"}</p>
            <p>{fasilitas?.alamat ?? ""}</p>
            <p>Dinas Lingkungan Hidup Provinsi Sumatera Barat</p>
          </Kotak>
        </div>
        <table className="mt-4 w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100">
              {["Kode", "Nama limbah", "Kat.", "Karakteristik", "Kemasan", "Berat"].map((h) => (
                <th key={h} className="border border-slate-400 px-2 py-1 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.items.map((i) => (
              <tr key={i.id}>
                <td className="border border-slate-400 px-2 py-1 font-mono">{i.jenisLimbah.kode}</td>
                <td className="border border-slate-400 px-2 py-1">{i.jenisLimbah.nama}</td>
                <td className="border border-slate-400 px-2 py-1">{i.jenisLimbah.kategori}</td>
                <td className="border border-slate-400 px-2 py-1">{parseJsonArray<Karakteristik>(i.jenisLimbah.karakteristik).map((k) => LABEL_KARAKTERISTIK[k]).join(", ")}</td>
                <td className="border border-slate-400 px-2 py-1">
                  {i.jumlahKemasan} × {i.jenisKemasan}
                </td>
                <td className="border border-slate-400 px-2 py-1 text-right">{berat(i.beratKgDiminta)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td colSpan={4} className="border border-slate-400 px-2 py-1 text-right">
                Total
              </td>
              <td className="border border-slate-400 px-2 py-1">{jumlahKemasan(p)} kemasan</td>
              <td className="border border-slate-400 px-2 py-1 text-right">{berat(totalBerat(p))}</td>
            </tr>
          </tbody>
        </table>
        <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
          <Kotak judul="Serah terima #1 (muat)">
            {st1 ? (
              <>
                <p>{tanggalWaktu(st1.waktu)}</p>
                <p>Timbang: {berat(st1.beratTerukurKg)} · {st1.jumlahKemasan} kemasan</p>
                <p>Kondisi: {LABEL_KONDISI[st1.kondisiKemasan]}</p>
              </>
            ) : (
              <p>Belum</p>
            )}
            <p className="mt-6 border-t border-dashed border-slate-500 pt-1">Petugas pengangkut</p>
          </Kotak>
          <Kotak judul="Persetujuan pengirim">
            <p>{parseJsonArray<{ status: string; waktu: string }>(m.riwayat).find((r) => r.status === "DISETUJUI_PENGIRIM") ? tanggalWaktu(parseJsonArray<{ status: string; waktu: string }>(m.riwayat).find((r) => r.status === "DISETUJUI_PENGIRIM")!.waktu) : "Belum disetujui"}</p>
            <p className="mt-10 border-t border-dashed border-slate-500 pt-1">Penanggung jawab penghasil</p>
          </Kotak>
          <Kotak judul="Serah terima #2 (terima)">
            {st2 ? (
              <>
                <p>{tanggalWaktu(st2.waktu)}</p>
                <p>Timbang: {berat(st2.beratTerukurKg)} · {st2.jumlahKemasan} kemasan</p>
                <p>Hasil: {p.verifikasi?.hasil ?? "-"}</p>
              </>
            ) : (
              <p>Belum</p>
            )}
            <p className="mt-6 border-t border-dashed border-slate-500 pt-1">Petugas DLH</p>
          </Kotak>
        </div>
        <p className="mt-4 text-[10px] text-slate-500">
          Dicetak {tanggalWaktu(new Date())} · Tanggal jemput {t ? tanggal(t.tanggalJemput) : "-"} · Dokumen ini dihasilkan oleh prototipe SI-LB3 Sumbar dan berisi data fiktif.
        </p>
      </div>
    </div>
  );
}
