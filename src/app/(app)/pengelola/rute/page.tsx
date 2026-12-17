import Link from "next/link";
import { CircleCheck, Route, TriangleExclamationPoint } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { hitungRuteHari } from "@/lib/server/rute";
import { KECEPATAN_RATA_KMJ, WAKTU_MUAT_MENIT } from "@/config/regulasi";
import { LABEL_JENIS_KENDARAAN } from "@/lib/domain/konstanta";
import { Alert, Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Input, PageHeader, Stat, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { StatusBadge } from "@/components/badges";
import { Peta } from "@/components/map/Peta";
import { WARNA_PETA, type GarisPeta, type MarkerPeta } from "@/components/map/types";
import { PALET } from "@/components/charts/palet";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { terapkanRute } from "@/app/actions/pengelola";
import { berat, durasi, jam, tanggal } from "@/lib/format";
import { dariHariKey, hariKey, tambahHari } from "@/lib/waktu";
import { str } from "@/lib/utils";

export const metadata = { title: "Optimasi Rute" };

export default async function RutePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const tanggalKey = str(sp.tanggal) || hariKey(tambahHari(new Date(), 1));
  const { pengelola: pg, permintaan, kendaraan, fasilitas, hasil } = await hitungRuteHari(pengelolaId, dariHariKey(tanggalKey));
  const nopol = new Map(kendaraan.map((k) => [k.id, k]));
  const byId = new Map(permintaan.map((p) => [p.id, p]));
  const warna = (i: number) => PALET[i % PALET.length];

  const markers: MarkerPeta[] = [
    { id: "depot", lat: pg.lat, lng: pg.lng, warna: WARNA_PETA.pengelola, radius: 10, label: `Depot ${pg.nama}`, popup: ["Depot", pg.nama] },
    ...fasilitas.map((f) => ({ id: `f${f.id}`, lat: f.lat, lng: f.lng, warna: WARNA_PETA.fasilitas, radius: 9, label: f.nama, popup: ["Fasilitas penampungan DLH", f.nama] })),
  ];
  const garis: GarisPeta[] = [];
  hasil.rute.forEach((r, i) => {
    for (const t of r.urutan) {
      const p = byId.get(t.id)!;
      markers.push({ id: `p${t.id}`, lat: t.lat, lng: t.lng, warna: warna(i), radius: 8, label: `#${t.urutan} ${p.penghasil.nama}`, popup: [`#${t.urutan} ${p.kode}`, p.penghasil.nama, `ETA ${jam(t.eta)} WIB`, berat(t.beratKg)] });
    }
    garis.push({ id: `r${r.kendaraanId}`, titik: [[pg.lat, pg.lng], ...r.urutan.map((t) => [t.lat, t.lng] as [number, number]), [r.tujuan.lat, r.tujuan.lng], [pg.lat, pg.lng]], warna: warna(i), tebal: 4, label: nopol.get(r.kendaraanId)?.nopol });
  });

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Optimasi Rute Penjemputan" kode="K1" deskripsi="Alokasi kendaraan (sweep + kapasitas + izin jenis limbah), lalu urutan nearest neighbor diperbaiki 2-opt. Rute: depot → titik jemput → fasilitas DLH terdekat → depot." />
      <Card className="p-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Tanggal
            <Input type="date" name="tanggal" defaultValue={tanggalKey} className="w-auto" />
          </label>
          <Button type="submit" variant="secondary">
            <Route /> Hitung rute
          </Button>
          <span className="text-xs text-muted-foreground">
            Jarak = haversine × 1,3 · kecepatan {KECEPATAN_RATA_KMJ} km/jam · waktu muat {WAKTU_MUAT_MENIT} menit/titik · mulai 08.00 WIB
          </span>
        </form>
      </Card>

      {!permintaan.length ? (
        <Card className="p-5">
          <EmptyState icon={<Route />} judul={`Tidak ada order DITERIMA/DIJADWALKAN pada ${tanggal(dariHariKey(tanggalKey))}`} deskripsi="Pilih tanggal lain atau terima permintaan terlebih dahulu." />
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Titik jemput" nilai={permintaan.length} sub={`${hasil.rute.length} kendaraan dipakai`} />
            <Stat label="Total jarak optimasi" nilai={`${hasil.ringkasan.totalKm} km`} sub={`urutan awal ${hasil.ringkasan.totalKmAwal} km`} />
            <Stat label="Penghematan" nilai={`${hasil.ringkasan.hematKm} km`} sub={`${hasil.ringkasan.hematPersen}% dari urutan awal`} tone="success" />
            <Stat label="Total waktu operasi" nilai={durasi(hasil.ringkasan.totalMenit)} sub="semua kendaraan" />
          </div>
          {hasil.takTeralokasi.length ? (
            <Alert variant="warning">
              <TriangleExclamationPoint />
              <div>
                {hasil.takTeralokasi.map((t) => (
                  <p key={t.titik.id}>
                    {byId.get(t.titik.id)?.kode}: {t.alasan}
                  </p>
                ))}
              </div>
            </Alert>
          ) : null}
          <Card>
            <CardContent className="pt-5">
              <Peta markers={markers} garis={garis} tinggi={440} fitKey={tanggalKey} legenda={[{ warna: WARNA_PETA.pengelola, label: "Depot" }, { warna: WARNA_PETA.fasilitas, label: "Fasilitas DLH" }, ...hasil.rute.map((r, i) => ({ warna: warna(i), label: nopol.get(r.kendaraanId)?.nopol ?? "" }))]} />
            </CardContent>
          </Card>
          {hasil.rute.map((r, i) => {
            const k = nopol.get(r.kendaraanId)!;
            return (
              <Card key={r.kendaraanId}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    <span className="inline-block size-3 rounded-full" style={{ background: warna(i) }} />
                    {k.nopol} · {LABEL_JENIS_KENDARAAN[k.jenis]}
                    <Badge variant={r.muatanKg / k.kapasitasKg > 0.9 ? "yellow" : "gray"}>
                      Muatan {berat(r.muatanKg)} / {berat(k.kapasitasKg)}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {r.totalKm} km · {durasi(r.totalMenit)} · kembali ke depot ±{jam(r.selesaiPada)} WIB · tujuan {r.tujuan.nama} · urutan awal {r.totalKmAwal} km → hemat {r.hematKm} km ({r.hematPersen}%)
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <THead>
                      <tr>
                        <TH>Urutan</TH>
                        <TH>Order</TH>
                        <TH>Penghasil</TH>
                        <TH className="text-right">Jarak dari titik sebelumnya</TH>
                        <TH className="text-right">Berat</TH>
                        <TH>ETA</TH>
                        <TH>Status</TH>
                      </tr>
                    </THead>
                    <TBody>
                      {r.urutan.map((t) => {
                        const p = byId.get(t.id)!;
                        return (
                          <TR key={t.id}>
                            <TD className="font-semibold">#{t.urutan}</TD>
                            <TD>
                              <Link href={`/pengelola/order/${p.id}`} className="font-mono text-xs text-primary hover:underline">
                                {p.kode}
                              </Link>
                            </TD>
                            <TD>{p.penghasil.nama}</TD>
                            <TD className="text-right">{t.jarakDariSebelumnyaKm} km</TD>
                            <TD className="text-right">{berat(t.beratKg)}</TD>
                            <TD>{jam(t.eta)} WIB</TD>
                            <TD>
                              <StatusBadge status={p.status} />
                            </TD>
                          </TR>
                        );
                      })}
                    </TBody>
                  </Table>
                </CardContent>
              </Card>
            );
          })}
          <Card className="p-4">
            <ActionForm action={terapkanRute} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <input type="hidden" name="tanggal" value={tanggalKey} />
              <p className="text-sm">
                <CircleCheck className="mr-1 inline size-4 text-primary" />
                Terapkan rute menyimpan urutan & ETA ke jadwal. Order DITERIMA yang belum berjadwal akan dijadwalkan otomatis (kendaraan hasil alokasi + personel layak).
              </p>
              <SubmitButton>
                <Route /> Terapkan rute
              </SubmitButton>
            </ActionForm>
          </Card>
        </>
      )}
    </div>
  );
}
