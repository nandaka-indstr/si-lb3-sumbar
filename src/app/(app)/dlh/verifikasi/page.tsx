import Link from "next/link";
import { ClipboardCheck, ScanLine } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { HasilBadge, StatusBadge } from "@/components/badges";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { HASIL_VERIFIKASI, LABEL_HASIL } from "@/lib/domain/konstanta";
import { berat, persen, relatif, tanggalWaktu } from "@/lib/format";
import { paginasi, str } from "@/lib/utils";

export const metadata = { title: "Verifikasi Kedatangan" };

export default async function VerifikasiList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const sp = await searchParams;
  const [menunggu, menuju, riwayat] = await Promise.all([
    prisma.permintaan.findMany({ where: { status: "TIBA_DI_FASILITAS" }, include: { penghasil: true, pengelola: true, penugasan: { include: { kendaraan: true } }, items: true, serahTerima: true, perjalanan: { include: { fasilitas: true } } }, orderBy: { tibaAt: "asc" } }),
    prisma.permintaan.findMany({ where: { status: "DALAM_PERJALANAN" }, include: { penghasil: true, penugasan: { include: { kendaraan: true } }, perjalanan: { include: { fasilitas: true } } }, orderBy: { berangkatAt: "asc" } }),
    prisma.verifikasi.findMany({ include: { permintaan: { include: { penghasil: true, pengelola: true } } }, orderBy: { waktu: "desc" }, take: 500 }),
  ]);
  const q = str(sp.q).toLowerCase();
  const hasil = str(sp.hasil);
  const rows = riwayat.filter((v) => (hasil ? v.hasil === hasil : true)).filter((v) => (q ? `${v.permintaan.kode} ${v.permintaan.penghasil.nama} ${v.permintaan.pengelola.nama}`.toLowerCase().includes(q) : true));
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 10);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul="Verifikasi Kesesuaian Limbah yang Datang"
        kode="D4"
        deskripsi="Bandingkan data permintaan vs manifes/serah terima #1 vs aktual saat tiba. Toleransi berat ±5%."
        aksi={
          <LinkButton href="/dlh/scan">
            <ScanLine /> Scan QR #2
          </LinkButton>
        }
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className={menunggu.length ? "border-orange-300" : ""}>
          <CardHeader>
            <CardTitle>Tiba — menunggu verifikasi ({menunggu.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {!menunggu.length ? (
              <EmptyState icon={<ClipboardCheck />} judul="Tidak ada kendaraan menunggu" />
            ) : (
              <ul className="divide-y text-sm">
                {menunggu.map((p) => {
                  const sudahScan = p.serahTerima.some((x) => x.tahap === "PENERIMAAN");
                  return (
                    <li key={p.id} className="flex flex-wrap items-center gap-2 py-2.5">
                      <span className="font-mono text-xs font-semibold">{p.kode}</span>
                      <span className="font-mono text-xs">{p.penugasan?.kendaraan.nopol}</span>
                      <span>{p.penghasil.nama}</span>
                      <span className="text-muted-foreground">{berat(p.items.reduce((s, i) => s + i.beratKgDiminta, 0))}</span>
                      <span className="text-xs text-muted-foreground">tiba {p.tibaAt ? relatif(p.tibaAt) : "-"} · {p.perjalanan?.fasilitas.nama}</span>
                      <span className="ml-auto">
                        {sudahScan ? (
                          <LinkButton href={`/dlh/verifikasi/${p.id}`} size="sm">
                            Verifikasi
                          </LinkButton>
                        ) : (
                          <LinkButton href="/dlh/scan" size="sm" variant="secondary">
                            <ScanLine /> Scan #2
                          </LinkButton>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Dalam perjalanan menuju fasilitas ({menuju.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {menuju.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className="font-mono text-xs font-semibold">{p.kode}</span>
                  <StatusBadge status={p.status} />
                  <span className="font-mono text-xs">{p.penugasan?.kendaraan.nopol}</span>
                  <span>{p.penghasil.nama}</span>
                  <span className="text-xs text-muted-foreground">→ {p.perjalanan?.fasilitas.nama}</span>
                </li>
              ))}
              {!menuju.length ? <li className="py-2 text-muted-foreground">Tidak ada.</li> : null}
            </ul>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Riwayat verifikasi</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="px-4">
            <Toolbar placeholder="Cari kode / penghasil / pengelola…" filters={[{ name: "hasil", label: "Hasil", options: HASIL_VERIFIKASI.map((h) => ({ value: h, label: LABEL_HASIL[h] })) }]} />
          </div>
          <Table>
            <THead>
              <tr>
                <TH>Waktu</TH>
                <TH>Kode</TH>
                <TH>Penghasil</TH>
                <TH>Pengelola</TH>
                <TH className="text-right">Dokumen → aktual</TH>
                <TH className="text-right">Selisih</TH>
                <TH>Hasil</TH>
              </tr>
            </THead>
            <TBody>
              {pg.rows.map((v) => (
                <TR key={v.id}>
                  <TD className="text-xs whitespace-nowrap">{tanggalWaktu(v.waktu)}</TD>
                  <TD>
                    <Link href={`/dlh/verifikasi/${v.permintaanId}`} className="font-mono text-xs text-primary hover:underline">
                      {v.permintaan.kode}
                    </Link>
                  </TD>
                  <TD>{v.permintaan.penghasil.nama}</TD>
                  <TD>{v.permintaan.pengelola.nama}</TD>
                  <TD className="text-right whitespace-nowrap">
                    {berat(v.beratDokumenKg)} → {berat(v.beratAktualKg)}
                  </TD>
                  <TD className="text-right">{persen(v.selisihPersen)}</TD>
                  <TD>
                    <HasilBadge hasil={v.hasil} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination {...pg} basePath="/dlh/verifikasi" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
