import Link from "next/link";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { Peta } from "@/components/map/Peta";
import { WARNA_PETA } from "@/components/map/types";
import { durasi, jam, tanggalWaktu } from "@/lib/format";
import { cn, str } from "@/lib/utils";
import { ArmadaLive } from "./ArmadaLive";

export const metadata = { title: "Lokasi Armada" };

export default async function ArmadaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const [fasilitas, riwayat] = await Promise.all([
    prisma.fasilitas.findMany({ select: { id: true, nama: true, lat: true, lng: true } }),
    prisma.perjalanan.findMany({
      where: { kendaraan: { pengelolaId } },
      include: { kendaraan: true, fasilitas: true, permintaan: { include: { penghasil: true } }, logs: { orderBy: { waktu: "asc" } } },
      orderBy: { waktuBerangkat: "desc" },
      take: 15,
    }),
  ]);
  const pilih = riwayat.find((r) => r.id === Number(str(sp.perjalanan))) ?? riwayat[0];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Lokasi Kendaraan via GPS" kode="K5" deskripsi="Peta live seluruh kendaraan (diperbarui tiap 5 detik). GPS disimulasikan dari waktu berangkat dan rute." />
      <ArmadaLive fasilitas={fasilitas} />
      <Card>
        <CardHeader>
          <CardTitle>Riwayat jejak perjalanan</CardTitle>
          <CardDescription>Titik LogTracking tersimpan paling sering 1 titik per menit.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Table>
              <THead>
                <tr>
                  <TH>Berangkat</TH>
                  <TH>Kendaraan</TH>
                  <TH>Order</TH>
                  <TH>Titik</TH>
                </tr>
              </THead>
              <TBody>
                {riwayat.map((r) => (
                  <TR key={r.id} className={cn(pilih?.id === r.id && "bg-primary-50")}>
                    <TD className="text-xs whitespace-nowrap">
                      <Link href={`/pengelola/armada?perjalanan=${r.id}`} className="text-primary hover:underline">
                        {tanggalWaktu(r.waktuBerangkat)}
                      </Link>
                    </TD>
                    <TD className="font-mono text-xs">{r.kendaraan.nopol}</TD>
                    <TD className="text-xs">{r.permintaan.map((p) => p.kode).join(", ")}</TD>
                    <TD className="text-xs">{r.logs.length}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
          <div className="lg:col-span-3">
            {pilih ? (
              <>
                <Peta
                  tinggi={340}
                  fitKey={`pj${pilih.id}`}
                  markers={[
                    ...(pilih.logs.length
                      ? [
                          { id: "awal", lat: pilih.logs[0].lat, lng: pilih.logs[0].lng, warna: WARNA_PETA.industri, label: `Berangkat ${jam(pilih.logs[0].waktu)}` },
                          ...pilih.logs.slice(1).map((l) => ({ id: `l${l.id}`, lat: l.lat, lng: l.lng, warna: WARNA_PETA.jalan, radius: 4, label: `${jam(l.waktu)}${l.keterangan ? ` · ${l.keterangan}` : ""}` })),
                        ]
                      : []),
                    { id: "fas", lat: pilih.fasilitas.lat, lng: pilih.fasilitas.lng, warna: WARNA_PETA.fasilitas, radius: 9, label: pilih.fasilitas.nama },
                  ]}
                  garis={[
                    { id: "rute", titik: JSON.parse(pilih.rute), warna: "#94a3b8", putus: true, tebal: 2 },
                    { id: "jejak", titik: pilih.logs.map((l) => [l.lat, l.lng] as [number, number]), warna: WARNA_PETA.pengelola, tebal: 4 },
                  ]}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  {pilih.kendaraan.nopol} → {pilih.fasilitas.nama} · durasi rencana {durasi(pilih.durasiRencanaMenit)} (waktu simulasi) · status {pilih.status}
                  {pilih.skenarioTerlambat ? " · skenario terlambat" : ""}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Belum ada riwayat perjalanan.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
