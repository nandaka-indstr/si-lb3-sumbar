import { notFound } from "next/navigation";
import { wajibDlh } from "@/lib/auth";
import { evaluasiPenghasil } from "@/lib/server/kepatuhan";
import { Badge, Card, CardContent, CardHeader, CardTitle, DL, LinkButton, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { KodeLimbah } from "@/components/badges";
import { GrafikBatang } from "@/components/charts";
import { LABEL_TIPE_PENGHASIL } from "@/lib/domain/konstanta";
import { berat, namaBulan, persen, tanggal } from "@/lib/format";
import { bulanKey, duaBelasBulan } from "@/lib/waktu";
import { PengingatButton } from "../PengingatButton";

export const metadata = { title: "Detail Kepatuhan" };

export default async function DetailKepatuhan({ params }: { params: Promise<{ id: string }> }) {
  await wajibDlh();
  const { id } = await params;
  const [r] = await evaluasiPenghasil(Number(id));
  if (!r) notFound();
  const p = r.penghasil;
  const estBulan = r.profil.reduce((s, x) => s + x.estimasiKgPerBulan, 0);
  const tren = duaBelasBulan(new Date()).map((b) => ({ bulan: namaBulan(b), setor: Math.round(r.setoran.filter((s) => bulanKey(s.tanggal) === b).reduce((a, s) => a + s.beratKg, 0)), estimasi: Math.round(estBulan) }));
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul={p.nama}
        kode="D2"
        deskripsi={[LABEL_TIPE_PENGHASIL[p.tipe], p.sektor, p.wilayah.nama].filter(Boolean).join(" · ")}
        aksi={
          <>
            <LinkButton href="/dlh/kepatuhan" variant="outline">
              Kembali
            </LinkButton>
            {r.aturan.length ? <PengingatButton penghasilId={p.id} alasan={r.aturan.map((a) => a.label).join(", ")} /> : null}
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Hasil evaluasi</CardTitle>
            <Badge variant={r.level === "TINGGI" ? "red" : r.level === "SEDANG" ? "yellow" : "green"}>Risiko {r.level.toLowerCase()}</Badge>
          </CardHeader>
          <CardContent>
            <DL
              items={[
                ["Terdaftar", `${tanggal(p.tanggalTerdaftar)} (${r.hariTerdaftar} hari)`],
                ["Setoran terakhir", r.terakhir ? `${tanggal(r.terakhir)} (${r.hariSejakTerakhir} hari lalu)` : "Belum pernah"],
                ["Batas simpan terpendek", r.batasTerpendek ? `${r.batasTerpendek} hari` : "-"],
                ["Realisasi 6 bulan", `${berat(r.realisasiKg)} dari estimasi ${berat(r.estimasiKg)} (${r.realisasiPersen !== null ? persen(r.realisasiPersen, 0) : "-"})`],
                ["Jumlah setoran", `${r.setoran.length} kali`],
                ["Kontak", p.kontak],
              ]}
            />
            <ul className="mt-3 space-y-1 text-sm">
              {r.aturan.map((a) => (
                <li key={a.kode} className="rounded-md bg-red-50 p-2 text-red-900">
                  <b>{a.label}</b> — {a.alasan}
                </li>
              ))}
              {!r.aturan.length ? <li className="rounded-md bg-emerald-50 p-2 text-emerald-900">Tidak ada aturan yang dilanggar.</li> : null}
            </ul>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Setoran vs estimasi timbulan per bulan</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={tren} x="bulan" seri={[{ key: "setor", label: "Disetor" }, { key: "estimasi", label: "Estimasi timbulan", warna: "#cbd5e1" }]} format="kg" />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Profil timbulan</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <tr>
                <TH>Jenis limbah</TH>
                <TH className="text-right">Estimasi / bulan</TH>
                <TH>Aturan batas simpan</TH>
                <TH className="text-right">Batas simpan</TH>
              </tr>
            </THead>
            <TBody>
              {r.profil.map((x) => (
                <TR key={x.id}>
                  <TD>
                    <KodeLimbah kode={x.jenisLimbah.kode} nama={x.jenisLimbah.nama} />
                  </TD>
                  <TD className="text-right">{berat(x.estimasiKgPerBulan)}</TD>
                  <TD className="text-xs">{x.aturan.kondisi}</TD>
                  <TD className="text-right">{x.batasSimpanHari} hari</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
