import { notFound } from "next/navigation";
import { Truck } from "lucide-react";
import { wajibPenghasil } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hitungKinerja } from "@/lib/server/kinerja";
import { KinerjaPanel } from "@/components/KinerjaPanel";
import { Badge, Card, CardContent, CardHeader, CardTitle, DL, LinkButton, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DaftarKarakteristik, KodeLimbah } from "@/components/badges";
import { LABEL_JENIS_KENDARAAN } from "@/lib/domain/konstanta";
import { rupiah, tanggal } from "@/lib/format";

export const metadata = { title: "Kartu Kinerja Pengelola" };

export default async function KartuKinerjaPage({ params }: { params: Promise<{ id: string }> }) {
  await wajibPenghasil();
  const { id } = await params;
  const pg = await prisma.pengelola.findUnique({
    where: { id: Number(id) },
    include: { wilayah: true, tarif: { where: { aktif: true }, include: { jenisLimbah: true }, orderBy: { jenisLimbah: { kode: "asc" } } }, kendaraan: true },
  });
  if (!pg) notFound();
  const k = (await hitungKinerja([pg.id])).get(pg.id)!;
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul={pg.nama}
        deskripsi="Kartu kinerja publik pengelola (ringkasan KPI K3) untuk menilai kredibilitas."
        aksi={
          <LinkButton href={`/penghasil/permintaan/baru?pengelola=${pg.id}`}>
            <Truck /> Ajukan penjemputan
          </LinkButton>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Profil</CardTitle>
          </CardHeader>
          <CardContent>
            <DL
              items={[
                ["Alamat", pg.alamat],
                ["Kab/kota", pg.wilayah.nama],
                ["Nomor izin", pg.nomorIzin],
                ["Izin berlaku", <span key="i">{tanggal(pg.izinBerlakuSampai)} {pg.izinBerlakuSampai > new Date() ? <Badge variant="green">Berlaku</Badge> : <Badge variant="red">Kedaluwarsa</Badge>}</span>],
                ["Biaya angkut", `${rupiah(pg.biayaAngkutPerKm)}/km (pergi-pulang)`],
                ["Biaya minimum", rupiah(pg.biayaMinimum)],
                ["Armada", pg.kendaraan.map((x) => LABEL_JENIS_KENDARAAN[x.jenis]).join(", ")],
                ["Kontak", pg.kontak],
              ]}
            />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Tarif layanan</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <THead>
                <tr>
                  <TH>Jenis limbah</TH>
                  <TH>Karakteristik</TH>
                  <TH className="text-right">Harga/kg</TH>
                </tr>
              </THead>
              <TBody>
                {pg.tarif.map((t) => (
                  <TR key={t.id}>
                    <TD>
                      <KodeLimbah kode={t.jenisLimbah.kode} nama={t.jenisLimbah.nama} />
                    </TD>
                    <TD>
                      <DaftarKarakteristik json={t.jenisLimbah.karakteristik} />
                    </TD>
                    <TD className="text-right tabular-nums">{rupiah(t.hargaPerKg)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      <KinerjaPanel k={k} />
    </div>
  );
}
