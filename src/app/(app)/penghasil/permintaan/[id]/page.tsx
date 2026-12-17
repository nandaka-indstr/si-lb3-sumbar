import { notFound } from "next/navigation";
import { CircleCheck, QrCode, Undo2 } from "lucide-react";
import { wajibPenghasil } from "@/lib/auth";
import { ambilPermintaanLengkap } from "@/lib/server/permintaan";
import { Alert, Card, CardContent, CardHeader, CardTitle, LinkButton, PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/badges";
import { BatchCard, BiayaCard, ItemTabel, ManifesCard, Ringkasan, SerahTerimaCard, Timeline, VerifikasiCard } from "@/components/permintaan/Detail";
import { TrackingPanel } from "@/components/permintaan/TrackingPanel";
import { QrGambar } from "@/components/qr/QrGambar";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { batalkanPermintaan, setujuiManifes } from "@/app/actions/penghasil";
import { tanggalWaktu } from "@/lib/format";

export const metadata = { title: "Detail Permintaan" };

export default async function DetailPermintaanPenghasil({ params }: { params: Promise<{ id: string }> }) {
  const { penghasilId } = await wajibPenghasil();
  const { id } = await params;
  const p = await ambilPermintaanLengkap(Number(id));
  if (!p || p.penghasilId !== penghasilId) notFound();
  const bisaBatal = p.status === "DIAJUKAN" || p.status === "DITERIMA";
  const tampilQr = p.manifes && (p.status === "DITERIMA" || p.status === "DIJADWALKAN");
  const tampilTracking = ["DIJADWALKAN", "DIJEMPUT", "DALAM_PERJALANAN", "TIBA_DI_FASILITAS"].includes(p.status) || !!p.perjalanan;
  const menungguSetuju = p.manifes?.status === "MENUNGGU_PERSETUJUAN_PENGIRIM";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul={`Permintaan ${p.kode}`}
        kode="P3/P5"
        deskripsi={<span className="flex items-center gap-2">Status: <StatusBadge status={p.status} /> · diajukan {tanggalWaktu(p.diajukanAt)}</span>}
        aksi={
          <>
            <LinkButton href="/penghasil/permintaan" variant="outline">
              Kembali ke riwayat
            </LinkButton>
            {bisaBatal ? (
              <ActionForm action={batalkanPermintaan} konfirmasi="Batalkan permintaan ini? Stok akan dikembalikan ke TPS.">
                <input type="hidden" name="id" value={p.id} />
                <SubmitButton variant="destructive">
                  <Undo2 /> Batalkan
                </SubmitButton>
              </ActionForm>
            ) : null}
          </>
        }
      />

      {menungguSetuju ? (
        <Alert variant="warning" className="items-center">
          <CircleCheck />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Limbah sudah dimuat dan ditimbang petugas pengelola. Periksa data serah terima di bawah, lalu <b>setujui manifes</b> agar kendaraan dapat berangkat.
            </span>
            <ActionForm action={setujuiManifes}>
              <input type="hidden" name="id" value={p.id} />
              <SubmitButton>
                <CircleCheck /> Setujui manifes
              </SubmitButton>
            </ActionForm>
          </div>
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          {tampilTracking ? (
            <Card>
              <CardHeader>
                <CardTitle>Tracking limbah</CardTitle>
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
          {tampilQr ? (
            <Card className="border-primary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="size-4" /> QR serah terima #1
                </CardTitle>
              </CardHeader>
              <CardContent>
                <QrGambar token={p.manifes!.qrToken} keterangan="Tunjukkan kepada petugas pengelola saat penjemputan" />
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
        </div>
      </div>
    </div>
  );
}
