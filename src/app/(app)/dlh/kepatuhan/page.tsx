import Link from "next/link";
import { wajibDlh } from "@/lib/auth";
import { evaluasiPenghasil } from "@/lib/server/kepatuhan";
import { KEPATUHAN } from "@/config/regulasi";
import { Badge, Card, CardContent, PageHeader, Stat, TBody, TD, TH, THead, TR, Table, type BadgeVariant } from "@/components/ui";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { LABEL_TIPE_PENGHASIL } from "@/lib/domain/konstanta";
import { berat, persen, tanggal } from "@/lib/format";
import { paginasi, str } from "@/lib/utils";
import { PengingatButton } from "./PengingatButton";

export const metadata = { title: "Deteksi Kepatuhan" };

const WARNA_RISIKO: Record<string, BadgeVariant> = { TINGGI: "red", SEDANG: "yellow", RENDAH: "green" };

export default async function KepatuhanPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const sp = await searchParams;
  const semua = await evaluasiPenghasil();
  const q = str(sp.q).toLowerCase();
  const level = str(sp.level);
  const tipe = str(sp.tipe);
  const rows = semua
    .filter((r) => (q ? `${r.penghasil.nama} ${r.penghasil.wilayah.nama}`.toLowerCase().includes(q) : true))
    .filter((r) => (level ? r.level === level : true))
    .filter((r) => (tipe ? r.penghasil.tipe === tipe : true));
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 12);
  const n = (l: string) => semua.filter((r) => r.level === l).length;
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul="Deteksi Industri Jarang / Tidak Pernah Setor"
        kode="D2"
        deskripsi={`Aturan: tidak pernah setor (terdaftar > ${KEPATUHAN.hariTidakPernahSetor} hari tanpa setoran selesai); jarang setor (hari sejak setoran terakhir > batas simpan terpendek profil timbulan); realisasi rendah (setoran ${KEPATUHAN.bulanRealisasi} bulan < ${KEPATUHAN.persenRealisasiMinimum}% estimasi). Risiko tinggi = ≥ 2 aturan atau tidak pernah setor.`}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Risiko tinggi" nilai={n("TINGGI")} tone="danger" />
        <Stat label="Risiko sedang" nilai={n("SEDANG")} tone="warning" />
        <Stat label="Risiko rendah" nilai={n("RENDAH")} tone="success" />
      </div>
      <Card>
        <CardContent className="p-0 pt-4">
          <div className="px-4">
            <Toolbar
              placeholder="Cari penghasil / kab-kota…"
              filters={[
                { name: "level", label: "Risiko", options: [{ value: "TINGGI", label: "Tinggi" }, { value: "SEDANG", label: "Sedang" }, { value: "RENDAH", label: "Rendah" }] },
                { name: "tipe", label: "Tipe", options: [{ value: "INDUSTRI", label: "Industri" }, { value: "RUMAH_SAKIT", label: "Rumah sakit" }] },
              ]}
            />
          </div>
          <Table>
            <THead>
              <tr>
                <TH>#</TH>
                <TH>Penghasil</TH>
                <TH>Risiko</TH>
                <TH>Alasan</TH>
                <TH className="text-right">Setoran terakhir</TH>
                <TH className="text-right">Realisasi 6 bln</TH>
                <TH></TH>
              </tr>
            </THead>
            <TBody>
              {pg.rows.map((r, i) => (
                <TR key={r.penghasil.id}>
                  <TD className="text-muted-foreground">{(pg.halaman - 1) * pg.perHalaman + i + 1}</TD>
                  <TD>
                    <Link href={`/dlh/kepatuhan/${r.penghasil.id}`} className="font-medium text-primary hover:underline">
                      {r.penghasil.nama}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {LABEL_TIPE_PENGHASIL[r.penghasil.tipe]} · {r.penghasil.wilayah.nama}
                    </p>
                  </TD>
                  <TD>
                    <Badge variant={WARNA_RISIKO[r.level]}>{r.level === "TINGGI" ? "Tinggi" : r.level === "SEDANG" ? "Sedang" : "Rendah"}</Badge>
                  </TD>
                  <TD className="max-w-md text-xs">
                    {r.aturan.length ? (
                      <ul className="space-y-0.5">
                        {r.aturan.map((a) => (
                          <li key={a.kode}>
                            <b>{a.label}:</b> {a.alasan}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-muted-foreground">Patuh</span>
                    )}
                  </TD>
                  <TD className="text-right text-xs whitespace-nowrap">
                    {r.terakhir ? tanggal(r.terakhir) : "Belum pernah"}
                    {r.hariSejakTerakhir !== null ? <p className="text-muted-foreground">{r.hariSejakTerakhir} hari lalu</p> : null}
                  </TD>
                  <TD className="text-right text-xs whitespace-nowrap">
                    {r.realisasiPersen !== null ? persen(r.realisasiPersen, 0) : "-"}
                    <p className="text-muted-foreground">
                      {berat(r.realisasiKg)} / {berat(r.estimasiKg)}
                    </p>
                  </TD>
                  <TD>{r.aturan.length ? <PengingatButton penghasilId={r.penghasil.id} alasan={r.aturan.map((a) => a.label).join(", ")} /> : null}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination {...pg} basePath="/dlh/kepatuhan" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
