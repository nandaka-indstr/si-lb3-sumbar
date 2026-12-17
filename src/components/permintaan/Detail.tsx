import Link from "next/link";
import { CircleCheck, CircleDot, CircleX, FileText, Printer } from "lucide-react";
import type { PermintaanLengkap } from "@/lib/server/permintaan";
import { totalBerat, jumlahKemasan } from "@/lib/server/permintaan";
import type { RincianBiaya } from "@/lib/domain/biaya";
import { KOLOM_WAKTU, URUTAN_TIMELINE } from "@/lib/domain/statusPermintaan";
import { LABEL_KONDISI, LABEL_PROSES, LABEL_STATUS, LABEL_STATUS_MANIFES, LABEL_JENIS_KENDARAAN, parseJsonArray, type StatusManifes, type StatusPermintaan } from "@/lib/domain/konstanta";
import { Badge, Card, CardContent, CardHeader, CardTitle, DL, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DaftarKarakteristik, HasilBadge, KodeLimbah, StatusBatchBadge, StatusManifesBadge } from "@/components/badges";
import { berat, persen, rupiah, tanggal, tanggalWaktu } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Timeline({ p }: { p: PermintaanLengkap }) {
  const rec = p as unknown as Record<string, Date | null>;
  const akhir = p.status === "DITOLAK" || p.status === "DIBATALKAN" || p.status === "TIDAK_SESUAI" ? (p.status as StatusPermintaan) : null;
  const urutan = [...URUTAN_TIMELINE];
  if (akhir === "TIDAK_SESUAI") urutan.splice(urutan.indexOf("DIVERIFIKASI"), 2, "TIDAK_SESUAI");
  const idxAkhir = akhir === "DITOLAK" || akhir === "DIBATALKAN" ? urutan.findIndex((s) => !rec[KOLOM_WAKTU[s]!]) : -1;
  if (idxAkhir >= 0) urutan.splice(idxAkhir, urutan.length - idxAkhir, akhir!);
  const idxSekarang = urutan.indexOf(p.status as StatusPermintaan);
  return (
    <ol className="relative flex flex-col gap-0">
      {urutan.map((s, i) => {
        const w = rec[KOLOM_WAKTU[s]!];
        const selesai = !!w || i <= idxSekarang;
        const gagal = s === "DITOLAK" || s === "DIBATALKAN" || s === "TIDAK_SESUAI";
        return (
          <li key={s} className="flex gap-3 pb-4 last:pb-0">
            <div className="flex flex-col items-center">
              {gagal ? <CircleX className="size-5 text-red-600" /> : selesai ? <CircleCheck className="size-5 text-primary" /> : <CircleDot className="size-5 text-slate-300" />}
              {i < urutan.length - 1 ? <div className={cn("mt-1 w-px flex-1", selesai ? "bg-primary" : "bg-slate-200")} /> : null}
            </div>
            <div className="-mt-0.5">
              <p className={cn("text-sm font-medium", !selesai && "text-muted-foreground", i === idxSekarang && "text-primary-800")}>{LABEL_STATUS[s]}</p>
              <p className="text-xs text-muted-foreground">{w ? tanggalWaktu(w) : "—"}</p>
              {s === "DITOLAK" && p.alasanTolak ? <p className="text-xs text-red-700">Alasan: {p.alasanTolak}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Ringkasan({ p }: { p: PermintaanLengkap }) {
  const t = p.penugasan;
  return (
    <DL
      items={[
        ["Penghasil", `${p.penghasil.nama} (${p.penghasil.wilayah.nama})`],
        ["Pengelola", `${p.pengelola.nama} (${p.pengelola.wilayah.nama})`],
        ["Tanggal diminta", tanggal(p.tanggalDiminta)],
        ["Total berat diminta", `${berat(totalBerat(p))} · ${jumlahKemasan(p)} kemasan`],
        ["Jarak ke depot", `${p.jarakKm} km (garis lurus × 1,3)`],
        ["Jadwal jemput", t ? `${tanggal(t.tanggalJemput)}${t.etaJemput ? ` · ETA ${tanggalWaktu(t.etaJemput)}` : ""}${t.urutanRute ? ` · urutan #${t.urutanRute}` : ""}` : "Belum dijadwalkan"],
        ["Kendaraan", t ? `${t.kendaraan.nopol} (${LABEL_JENIS_KENDARAAN[t.kendaraan.jenis]}, ${berat(t.kendaraan.kapasitasKg)})` : "-"],
        ["Pengemudi / petugas", t ? `${t.pengemudi.nama} (${t.pengemudi.noHp}) / ${t.petugas.nama}` : "-"],
        ...(p.catatan ? ([["Catatan", p.catatan]] as [string, string][]) : []),
      ]}
    />
  );
}

export function ItemTabel({ p }: { p: PermintaanLengkap }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Jenis limbah</TH>
          <TH>Kategori</TH>
          <TH>Karakteristik</TH>
          <TH className="text-right">Berat</TH>
          <TH>Kemasan</TH>
        </tr>
      </THead>
      <TBody>
        {p.items.map((i) => (
          <TR key={i.id}>
            <TD>
              <KodeLimbah kode={i.jenisLimbah.kode} nama={i.jenisLimbah.nama} />
            </TD>
            <TD>{i.jenisLimbah.kategori}</TD>
            <TD>
              <DaftarKarakteristik json={i.jenisLimbah.karakteristik} />
            </TD>
            <TD className="text-right">{berat(i.beratKgDiminta)}</TD>
            <TD>
              {i.jumlahKemasan} × {i.jenisKemasan}
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}

export function BiayaCard({ p }: { p: PermintaanLengkap }) {
  const r = JSON.parse(p.rincianBiaya) as RincianBiaya;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Rincian biaya</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        <ul className="space-y-1">
          {r.perJenis.map((x) => (
            <li key={x.kode} className="flex justify-between gap-2">
              <span>
                <span className="font-mono text-xs">{x.kode}</span> {berat(x.beratKg)} × {rupiah(x.hargaPerKg)}
              </span>
              <span className="tabular-nums">{rupiah(x.subtotal)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-2 border-t pt-1">
            <span>Biaya angkut ({r.jarakKm} km × 2 × {rupiah(r.biayaAngkutPerKm)})</span>
            <span className="tabular-nums">{rupiah(r.biayaAngkut)}</span>
          </li>
          {r.minimumDiterapkan ? (
            <li className="flex justify-between gap-2 text-amber-700">
              <span>Biaya minimum diterapkan</span>
              <span>{rupiah(r.biayaMinimum)}</span>
            </li>
          ) : null}
          <li className="flex justify-between gap-2 border-t pt-1 text-base font-semibold">
            <span>Total estimasi</span>
            <span className="tabular-nums">{rupiah(r.total)}</span>
          </li>
        </ul>
      </CardContent>
    </Card>
  );
}

export function ManifesCard({ p, aksi }: { p: PermintaanLengkap; aksi?: React.ReactNode }) {
  const m = p.manifes;
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-4" /> Dokumen Pengangkutan (Manifes)
        </CardTitle>
        {m ? (
          <Link href={`/manifes/${m.id}/cetak`} target="_blank" className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-muted">
            <Printer className="size-3" /> Lihat / cetak
          </Link>
        ) : null}
      </CardHeader>
      <CardContent className="text-sm">
        {!m ? (
          <p className="text-muted-foreground">Manifes dibuat otomatis (status DRAFT) saat pengelola menerima permintaan.</p>
        ) : (
          <>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold">{m.nomor}</span>
              <StatusManifesBadge status={m.status} />
            </div>
            <ul className="space-y-0.5 text-xs text-muted-foreground">
              {parseJsonArray<{ status: StatusManifes; waktu: string; oleh: string }>(m.riwayat).map((r, i) => (
                <li key={i}>
                  {tanggalWaktu(r.waktu)} — <span className="text-foreground">{LABEL_STATUS_MANIFES[r.status] ?? r.status}</span> oleh {r.oleh}
                </li>
              ))}
            </ul>
            {aksi ? <div className="mt-3">{aksi}</div> : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function SerahTerimaCard({ p }: { p: PermintaanLengkap }) {
  if (!p.serahTerima.length) return null;
  const diminta = totalBerat(p);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Serah terima (QR)</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm md:grid-cols-2">
        {p.serahTerima.map((s) => {
          const sel = ((s.beratTerukurKg - diminta) / diminta) * 100;
          return (
            <div key={s.id} className="rounded-lg border p-3">
              <p className="mb-1 font-medium">{s.tahap === "PENJEMPUTAN" ? "#1 Penjemputan" : "#2 Penerimaan di fasilitas"}</p>
              <DL
                items={[
                  ["Waktu", tanggalWaktu(s.waktu)],
                  ["Oleh", s.oleh.nama],
                  ["Berat terukur", <span key="b">{berat(s.beratTerukurKg)} <Badge variant={Math.abs(sel) > 5 ? "red" : "green"}>{sel >= 0 ? "+" : ""}{persen(sel)} vs permintaan</Badge></span>],
                  ["Kemasan", `${s.jumlahKemasan} · ${LABEL_KONDISI[s.kondisiKemasan] ?? s.kondisiKemasan}`],
                  ...(s.catatan ? ([["Catatan", s.catatan]] as [string, string][]) : []),
                  ...(s.fotoUrl ? ([["Foto", <a key="f" className="text-primary underline" href={s.fotoUrl} target="_blank">Lihat foto</a>]] as [string, React.ReactNode][]) : []),
                ]}
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function VerifikasiCard({ p }: { p: PermintaanLengkap }) {
  const v = p.verifikasi;
  if (!v) return null;
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Hasil verifikasi DLH</CardTitle>
        <HasilBadge hasil={v.hasil} />
      </CardHeader>
      <CardContent className="text-sm">
        <DL
          items={[
            ["Waktu", tanggalWaktu(v.waktu)],
            ["Jenis limbah sesuai", v.jenisSesuai ? "Ya" : "Tidak"],
            ["Karakteristik sesuai", v.karakteristikSesuai ? "Ya" : "Tidak"],
            ["Berat dokumen → aktual", `${berat(v.beratDokumenKg)} → ${berat(v.beratAktualKg)} (selisih ${persen(v.selisihPersen)})`],
            ["Kemasan", `${v.jumlahKemasanAktual} (dokumen ${v.jumlahKemasanDokumen}) · ${LABEL_KONDISI[v.kondisiKemasan]}`],
            ["Alasan", parseJsonArray<string>(v.alasan).join("; ")],
            ...(v.catatan ? ([["Catatan", v.catatan]] as [string, string][]) : []),
          ]}
        />
      </CardContent>
    </Card>
  );
}

export function BatchCard({ p }: { p: PermintaanLengkap }) {
  if (!p.batch.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status akhir pengelolaan limbah</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <THead>
            <tr>
              <TH>Batch</TH>
              <TH>Fasilitas / area</TH>
              <TH className="text-right">Berat</TH>
              <TH>Proses</TH>
              <TH>Hasil</TH>
              <TH>Status</TH>
            </tr>
          </THead>
          <TBody>
            {p.batch.map((b) => (
              <TR key={b.id}>
                <TD className="font-mono text-xs">{b.kode}</TD>
                <TD>
                  {b.fasilitas.nama}
                  <p className="text-xs text-muted-foreground">{b.area.nama}</p>
                </TD>
                <TD className="text-right">{berat(b.beratKg)}</TD>
                <TD>
                  {b.proses ? LABEL_PROSES[b.proses] : "-"}
                  {b.tanggalProses ? <p className="text-xs text-muted-foreground">{tanggal(b.tanggalProses)}</p> : null}
                </TD>
                <TD className="text-xs">
                  {b.hasil ?? "-"}
                  {b.beratResiduKg !== null ? <p>Residu {berat(b.beratResiduKg)}</p> : null}
                  {parseJsonArray<{ nama: string; url: string }>(b.dokumenBukti).map((d) => (
                    <a key={d.url} href={d.url} target="_blank" className="block text-primary underline">
                      {d.nama}
                    </a>
                  ))}
                </TD>
                <TD>
                  <StatusBatchBadge status={b.status} />
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </CardContent>
    </Card>
  );
}
