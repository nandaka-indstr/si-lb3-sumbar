import Link from "next/link";
import { ClipboardCheck, FileText, Map, ScanLine, TriangleExclamationPoint, Truck } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { kapasitasFasilitas } from "@/lib/server/fasilitas";
import { evaluasiPenghasil } from "@/lib/server/kepatuhan";
import { dataSetoran } from "@/lib/server/agregat";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, PageHeader, Progress, Stat } from "@/components/ui";
import { Gauge } from "@/components/charts";
import { StatusBadge } from "@/components/badges";
import { angka, berat, persen, relatif } from "@/lib/format";

export const metadata = { title: "Dasbor DLH" };

export default async function DasborDlh() {
  await wajibDlh();
  const now = new Date();
  const tahun = new Date(now.getTime() + 7 * 3600_000).getUTCFullYear();
  const [tiba, menuju, batchBaru, fas, kepatuhan, setoran] = await Promise.all([
    prisma.permintaan.findMany({ where: { status: "TIBA_DI_FASILITAS" }, include: { penghasil: true, penugasan: { include: { kendaraan: true } } }, orderBy: { tibaAt: "asc" } }),
    prisma.permintaan.count({ where: { status: "DALAM_PERJALANAN" } }),
    prisma.batchPengelolaan.count({ where: { status: "DITERIMA" } }),
    kapasitasFasilitas(),
    evaluasiPenghasil(),
    dataSetoran({ dari: new Date(`${tahun}-01-01T00:00:00+07:00`) }),
  ]);
  const tinggi = kepatuhan.filter((k) => k.level === "TINGGI");
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul="Halo, DLH Sumbar 🌿"
        deskripsi="Peran ganda: penampung (menerima, memverifikasi, menyimpan, mencatat pengelolaan) dan pengawas."
        aksi={
          <>
            <LinkButton href="/dlh/peta" variant="outline">
              <Map /> Peta aliran
            </LinkButton>
            <LinkButton href="/dlh/scan">
              <ScanLine /> Scan QR #2
            </LinkButton>
          </>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Tiba, menunggu verifikasi" nilai={tiba.length} icon={<ClipboardCheck />} tone={tiba.length ? "warning" : "default"} />
        <Stat label="Menuju fasilitas" nilai={menuju} icon={<Truck />} />
        <Stat label="Batch belum diproses" nilai={batchBaru} icon={<FileText />} />
        <Stat label={`Diterima ${tahun}`} nilai={`${angka(setoran.reduce((s, r) => s + r.beratKg, 0) / 1000, 1)} ton`} sub={`${new Set(setoran.map((r) => r.permintaanId)).size} setoran`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Kendaraan tiba</CardTitle>
            <Link href="/dlh/verifikasi" className="text-xs text-primary hover:underline">
              Semua
            </Link>
          </CardHeader>
          <CardContent>
            {!tiba.length ? (
              <EmptyState judul="Tidak ada kendaraan menunggu" />
            ) : (
              <ul className="divide-y text-sm">
                {tiba.map((p) => (
                  <li key={p.id} className="py-2">
                    <div className="flex items-center gap-2">
                      <Link href={`/dlh/verifikasi/${p.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                        {p.kode}
                      </Link>
                      <StatusBadge status={p.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {p.penugasan?.kendaraan.nopol} · {p.penghasil.nama} · tiba {p.tibaAt ? relatif(p.tibaAt) : "-"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Kapasitas fasilitas</CardTitle>
            <Link href="/dlh/kapasitas" className="text-xs text-primary hover:underline">
              Detail
            </Link>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {fas.map((f) => (
              <Gauge key={f.id} persen={f.persen} label={f.nama.replace("Fasilitas Penampungan Limbah B3 DLH Sumbar – ", "")} sub={`sisa ${berat(f.tersisa)}`} />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TriangleExclamationPoint className="size-4 text-red-600" /> Risiko kepatuhan tinggi
            </CardTitle>
            <Link href="/dlh/kepatuhan" className="text-xs text-primary hover:underline">
              Semua
            </Link>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {tinggi.map((k) => (
                <li key={k.penghasil.id}>
                  <Link href={`/dlh/kepatuhan/${k.penghasil.id}`} className="font-medium hover:underline">
                    {k.penghasil.nama}
                  </Link>
                  <p className="text-xs text-muted-foreground">{k.aturan.map((a) => a.label).join(" · ")}</p>
                  {k.realisasiPersen !== null ? <Progress value={Math.min(100, k.realisasiPersen)} className="mt-1 h-1" barClassName="bg-red-500" /> : null}
                </li>
              ))}
              {!tinggi.length ? <li className="text-muted-foreground">Tidak ada.</li> : null}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">Rata-rata realisasi seluruh penghasil: {persen(kepatuhan.filter((k) => k.realisasiPersen !== null).reduce((s, k) => s + Math.min(150, k.realisasiPersen!), 0) / Math.max(1, kepatuhan.filter((k) => k.realisasiPersen !== null).length), 0)}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
