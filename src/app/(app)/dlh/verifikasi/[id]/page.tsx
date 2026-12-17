import { notFound } from "next/navigation";
import { ScanLine } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ambilPermintaanLengkap, jumlahKemasan, totalBerat } from "@/lib/server/permintaan";
import { kebutuhanPerKelompok } from "@/lib/server/fasilitas";
import { hitungKapasitasArea } from "@/lib/domain/kapasitas";
import { LABEL_KARAKTERISTIK, LABEL_KONDISI, parseJsonArray, type Karakteristik, type KondisiKemasan } from "@/lib/domain/konstanta";
import { Alert, Card, CardContent, CardHeader, CardTitle, LinkButton, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { BatchCard, ManifesCard, Timeline, VerifikasiCard } from "@/components/permintaan/Detail";
import { StatusBadge } from "@/components/badges";
import { berat } from "@/lib/format";
import { VerifikasiForm } from "./VerifikasiForm";
import { Flash } from "@/components/Flash";

export const metadata = { title: "Form Verifikasi" };

export default async function VerifikasiDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const { id } = await params;
  const { pesan } = await searchParams;
  const p = await ambilPermintaanLengkap(Number(id));
  if (!p) notFound();
  const st1 = p.serahTerima.find((x) => x.tahap === "PENJEMPUTAN");
  const st2 = p.serahTerima.find((x) => x.tahap === "PENERIMAAN");
  const kode = p.items.map((i) => i.jenisLimbah.kode).join(", ");
  const kar = [...new Set(p.items.flatMap((i) => parseJsonArray<Karakteristik>(i.jenisLimbah.karakteristik)))].map((k) => LABEL_KARAKTERISTIK[k]).join(", ");
  const fasilitasId = p.manifes?.fasilitasId ?? p.perjalanan?.fasilitasId;
  const area = fasilitasId ? await prisma.areaPenyimpanan.findMany({ where: { fasilitasId }, include: { batch: { where: { status: { in: ["DITERIMA", "DIPROSES"] } }, select: { beratKg: true, status: true } } } }) : [];
  const porsi = kebutuhanPerKelompok(p.items, 1);

  const baris: [string, React.ReactNode, React.ReactNode, React.ReactNode][] = [
    ["Jenis limbah (kode)", kode, kode, st2 ? "diperiksa petugas ↓" : "-"],
    ["Karakteristik", kar, kar, st2 ? "diperiksa petugas ↓" : "-"],
    ["Berat", berat(totalBerat(p)), st1 ? berat(st1.beratTerukurKg) : "-", st2 ? berat(st2.beratTerukurKg) : "-"],
    ["Jumlah kemasan", jumlahKemasan(p), st1?.jumlahKemasan ?? "-", st2?.jumlahKemasan ?? "-"],
    ["Kondisi kemasan", "-", st1 ? LABEL_KONDISI[st1.kondisiKemasan] : "-", st2 ? LABEL_KONDISI[st2.kondisiKemasan] : "-"],
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul={`Verifikasi ${p.kode}`} kode="D4" deskripsi={<span className="flex items-center gap-2">{p.penghasil.nama} → {p.pengelola.nama} · <StatusBadge status={p.status} /></span>} aksi={<LinkButton href="/dlh/verifikasi" variant="outline">Kembali</LinkButton>} />
      <Flash pesan={pesan} />
      <Card>
        <CardHeader>
          <CardTitle>Perbandingan berdampingan</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <tr>
                <TH>Aspek</TH>
                <TH>Data permintaan</TH>
                <TH>Manifes / serah terima #1</TH>
                <TH>Aktual saat tiba (#2)</TH>
              </tr>
            </THead>
            <TBody>
              {baris.map(([a, b, c, d]) => (
                <TR key={a}>
                  <TD className="font-medium">{a}</TD>
                  <TD>{b}</TD>
                  <TD>{c}</TD>
                  <TD>{d}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {p.verifikasi ? (
            <VerifikasiCard p={p} />
          ) : p.status !== "TIBA_DI_FASILITAS" ? (
            <Alert variant="info">Order berstatus {p.status}; verifikasi belum dapat dilakukan.</Alert>
          ) : !st2 ? (
            <Alert variant="warning" className="items-center">
              <ScanLine />
              <div className="flex flex-1 items-center justify-between gap-2">
                <span>Lakukan scan QR #2 untuk mencatat serah terima penerimaan sebelum verifikasi.</span>
                <LinkButton href={`/dlh/scan?token=${p.manifes?.qrToken ?? ""}`} size="sm">
                  Scan / masukkan token
                </LinkButton>
              </div>
            </Alert>
          ) : (
            <Card className="border-primary">
              <CardHeader>
                <CardTitle>Form verifikasi</CardTitle>
              </CardHeader>
              <CardContent>
                <VerifikasiForm
                  id={p.id}
                  beratPermintaan={totalBerat(p)}
                  beratManifes={st1?.beratTerukurKg ?? totalBerat(p)}
                  beratAwal={st2.beratTerukurKg}
                  kemasanDokumen={st1?.jumlahKemasan ?? jumlahKemasan(p)}
                  kemasanAwal={st2.jumlahKemasan}
                  kondisiAwal={st2.kondisiKemasan as KondisiKemasan}
                  porsiKelompok={porsi}
                  area={area.map((a) => ({ nama: a.nama, kelompok: a.kelompok, kapasitasKg: a.kapasitasKg, terpakai: hitungKapasitasArea(a.kapasitasKg, a.batch).terpakai }))}
                />
              </CardContent>
            </Card>
          )}
          <div className="mt-5">
            <BatchCard p={p} />
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline p={p} />
            </CardContent>
          </Card>
          <ManifesCard p={p} />
        </div>
      </div>
    </div>
  );
}
