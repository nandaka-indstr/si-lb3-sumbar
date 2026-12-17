import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, Play, QrCode, ScanLine } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { ambilPermintaanLengkap } from "@/lib/server/permintaan";
import { dataArmada } from "@/lib/server/penugasan";
import { cekKelayakanPersonel, statusDokumen } from "@/lib/domain/kapasitas";
import { LABEL_JENIS_KENDARAAN, LABEL_STATUS_KENDARAAN } from "@/lib/domain/konstanta";
import { kendaraanBolehAngkut } from "@/lib/domain/rute";
import { Alert, Card, CardContent, CardHeader, CardTitle, LinkButton, PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/badges";
import { BatchCard, BiayaCard, ItemTabel, ManifesCard, Ringkasan, SerahTerimaCard, Timeline, VerifikasiCard } from "@/components/permintaan/Detail";
import { TrackingPanel } from "@/components/permintaan/TrackingPanel";
import { QrGambar } from "@/components/qr/QrGambar";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { mulaiPerjalanan } from "@/app/actions/pengelola";
import { berat, tanggalWaktu } from "@/lib/format";
import { hariKey, keInputDatetime } from "@/lib/waktu";
import { TerimaTolak } from "../TolakForm";
import { JadwalForm } from "./JadwalForm";
import { Flash } from "@/components/Flash";

export const metadata = { title: "Detail Order" };

export default async function DetailOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const { id } = await params;
  const { pesan } = await searchParams;
  const p = await ambilPermintaanLengkap(Number(id));
  if (!p || p.pengelolaId !== pengelolaId) notFound();
  const now = new Date();
  const bisaJadwal = p.status === "DITERIMA" || p.status === "DIJADWALKAN";
  const kode = [...new Set(p.items.map((i) => i.jenisLimbah.kode))];
  const totalKg = p.items.reduce((s, i) => s + i.beratKgDiminta, 0);

  let jadwal: React.ReactNode = null;
  if (bisaJadwal) {
    const { kendaraan, personel } = await dataArmada(pengelolaId);
    const tglAcuan = p.penugasan?.tanggalJemput ?? (p.tanggalDiminta < now ? now : p.tanggalDiminta);
    jadwal = (
      <JadwalForm
        permintaanId={p.id}
        tanggalAwal={hariKey(tglAcuan)}
        tanggalMin={hariKey(now)}
        jamAwal={p.penugasan?.etaJemput ? keInputDatetime(p.penugasan.etaJemput).slice(11, 16) : "09:00"}
        awal={p.penugasan ? { kendaraanId: p.penugasan.kendaraanId, pengemudiId: p.penugasan.pengemudiId, petugasId: p.penugasan.petugasId } : undefined}
        kendaraan={kendaraan.map((k) => {
          const izin = statusDokumen(k.izinAngkutBerlakuSampai, now);
          const boleh = kendaraanBolehAngkut({ ...k, jenisLimbahDiizinkan: k.izin }, kode);
          const cat = [!boleh ? "jenis limbah tidak diizinkan" : "", izin.status === "KEDALUWARSA" ? "izin kedaluwarsa" : izin.status === "SEGERA" ? `izin ${izin.sisaHari} hari lagi` : "", k.kapasitasKg < totalKg ? "kapasitas kurang" : "", k.status !== "SIAGA" ? LABEL_STATUS_KENDARAAN[k.status] : ""].filter(Boolean).join(", ");
          return { id: k.id, label: `${k.nopol} · ${LABEL_JENIS_KENDARAAN[k.jenis]} · ${berat(k.kapasitasKg)}`, catatan: cat || undefined };
        })}
        pengemudi={personel.filter((x) => x.jenis === "PENGEMUDI").map((x) => ({ id: x.id, label: x.nama, catatan: cekKelayakanPersonel(x, now).length ? "dokumen tidak berlaku" : undefined }))}
        petugas={personel.filter((x) => x.jenis === "PETUGAS").map((x) => ({ id: x.id, label: x.nama, catatan: cekKelayakanPersonel(x, now).length ? "dokumen tidak berlaku" : undefined }))}
      />
    );
  }

  const tampilTracking = ["DIJADWALKAN", "DIJEMPUT", "DALAM_PERJALANAN", "TIBA_DI_FASILITAS"].includes(p.status) || !!p.perjalanan;
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul={`Order ${p.kode}`}
        kode="K1"
        deskripsi={<span className="flex items-center gap-2">Status: <StatusBadge status={p.status} /> · diajukan {tanggalWaktu(p.diajukanAt)}</span>}
        aksi={<LinkButton href="/pengelola/order" variant="outline">Kembali</LinkButton>}
      />
      <Flash pesan={pesan} />

      {p.status === "DIAJUKAN" ? (
        <Alert variant="info" className="items-center">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Permintaan baru menunggu keputusan Anda. Menerima permintaan akan membuat manifes (DRAFT).</span>
            <TerimaTolak id={p.id} />
          </div>
        </Alert>
      ) : null}
      {p.status === "DIJADWALKAN" ? (
        <Alert variant="info" className="items-center">
          <ScanLine />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Saat tiba di lokasi penghasil, petugas memindai QR yang ditampilkan penghasil untuk serah terima #1.</span>
            <LinkButton href="/pengelola/scan" size="sm">
              <ScanLine /> Buka halaman scan
            </LinkButton>
          </div>
        </Alert>
      ) : null}
      {p.status === "DIJEMPUT" ? (
        p.manifes?.status === "DISETUJUI_PENGIRIM" ? (
          <Alert variant="success" className="items-center">
            <Play />
            <ActionForm action={mulaiPerjalanan} className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <input type="hidden" name="id" value={p.id} />
              <span>Manifes telah disetujui pengirim. Kendaraan siap berangkat menuju fasilitas penampungan DLH terdekat.</span>
              <span className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" name="skenarioTerlambat" className="accent-red-600" /> Skenario terlambat (demo)
                </label>
                <SubmitButton>
                  <Play /> Mulai perjalanan
                </SubmitButton>
              </span>
            </ActionForm>
          </Alert>
        ) : (
          <Alert variant="warning">
            <CalendarClock />
            <span>Limbah sudah dimuat. Menunggu penghasil menyetujui manifes sebelum perjalanan dapat dimulai.</span>
          </Alert>
        )
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          {bisaJadwal ? (
            <Card className="border-primary">
              <CardHeader>
                <CardTitle>{p.status === "DIJADWALKAN" ? "Ubah jadwal penjemputan" : "Jadwalkan penjemputan"} (K4)</CardTitle>
              </CardHeader>
              <CardContent>{jadwal}</CardContent>
            </Card>
          ) : null}
          {tampilTracking ? (
            <Card>
              <CardHeader>
                <CardTitle>Posisi kendaraan</CardTitle>
              </CardHeader>
              <CardContent>
                <TrackingPanel permintaanId={p.id} statusAwal={p.status} />
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader>
              <CardTitle>Ringkasan</CardTitle>
            </CardHeader>
            <CardContent>
              <Ringkasan p={p} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Rincian limbah</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ItemTabel p={p} />
            </CardContent>
          </Card>
          <SerahTerimaCard p={p} />
          <VerifikasiCard p={p} />
          <BatchCard p={p} />
        </div>
        <div className="flex flex-col gap-5">
          {p.manifes && (p.status === "DALAM_PERJALANAN" || p.status === "TIBA_DI_FASILITAS") ? (
            <Card className="border-primary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="size-4" /> QR serah terima #2
                </CardTitle>
              </CardHeader>
              <CardContent>
                <QrGambar token={p.manifes.qrToken} keterangan="Pengemudi menunjukkan QR ini kepada petugas DLH" />
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader>
              <CardTitle>Timeline status</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline p={p} />
            </CardContent>
          </Card>
          <ManifesCard p={p} />
          <BiayaCard p={p} />
          <p className="text-xs text-muted-foreground">
            Penghasil: <Link className="underline" href={`tel:${p.penghasil.kontak}`}>{p.penghasil.kontak}</Link> · {p.penghasil.alamat}
          </p>
        </div>
      </div>
    </div>
  );
}
