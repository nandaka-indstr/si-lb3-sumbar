import { isFasyankes } from "@/lib/domain/konstanta";
import { Funnel } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dataSetoran, jumlahkan } from "@/lib/server/agregat";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, PageHeader, Select, Stat } from "@/components/ui";
import { Peta } from "@/components/map/Peta";
import { WARNA_PETA, type GarisPeta, type MarkerPeta } from "@/components/map/types";
import { GrafikSankey } from "@/components/charts";
import { berat } from "@/lib/format";
import { dariHariKey, hariKey, tambahHari } from "@/lib/waktu";
import { str } from "@/lib/utils";

export const metadata = { title: "Peta Aliran Limbah" };

export default async function PetaAliran({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const sp = await searchParams;
  const now = new Date();
  const dari = str(sp.dari) || hariKey(tambahHari(now, -365));
  const sampai = str(sp.sampai) || hariKey(now);
  const kode = str(sp.jenis);
  const wilayahId = Number(str(sp.wilayah)) || undefined;
  const [rows, jenis, wilayah, penghasil, pengelola, fasilitas] = await Promise.all([
    dataSetoran({ dari: dariHariKey(dari), sampai: tambahHari(dariHariKey(sampai), 1), kode: kode || undefined, wilayahId }),
    prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } }),
    prisma.wilayah.findMany({ orderBy: { nama: "asc" } }),
    prisma.penghasil.findMany({ include: { wilayah: true } }),
    prisma.pengelola.findMany(),
    prisma.fasilitas.findMany(),
  ]);
  const phPg = jumlahkan(rows, (r) => `${r.penghasilId}|${r.pengelolaId}`, (r) => r.beratKg);
  const pgFas = jumlahkan(rows.filter((r) => r.fasilitasId), (r) => `${r.pengelolaId}|${r.fasilitasId}`, (r) => r.beratKg);
  const maks = Math.max(1, ...phPg.values(), ...pgFas.values());
  const tebal = (v: number) => 1.5 + 11 * Math.sqrt(v / maks);
  const totalPh = jumlahkan(rows, (r) => String(r.penghasilId), (r) => r.beratKg);
  const totalPg = jumlahkan(rows, (r) => String(r.pengelolaId), (r) => r.beratKg);
  const totalFas = jumlahkan(rows, (r) => String(r.fasilitasId), (r) => r.beratKg);
  const phMap = new Map(penghasil.map((p) => [p.id, p]));
  const pgMap = new Map(pengelola.map((p) => [p.id, p]));
  const fasMap = new Map(fasilitas.map((p) => [p.id, p]));

  const markers: MarkerPeta[] = [
    ...penghasil
      .filter((p) => !wilayahId || p.wilayahId === wilayahId)
      .map((p) => ({ id: `ph${p.id}`, lat: p.lat, lng: p.lng, warna: isFasyankes(p.tipe) ? WARNA_PETA.rs : WARNA_PETA.industri, radius: 6, label: p.nama, popup: [p.nama, `${p.sektor} · ${p.wilayah.nama}`, `Setor periode ini: ${berat(totalPh.get(String(p.id)) ?? 0)}`] })),
    ...pengelola.map((p) => ({ id: `pg${p.id}`, lat: p.lat, lng: p.lng, warna: WARNA_PETA.pengelola, radius: 9, label: p.nama, popup: [p.nama, "Pengelola (pengangkut)", `Diangkut: ${berat(totalPg.get(String(p.id)) ?? 0)}`] })),
    ...fasilitas.map((f) => ({ id: `f${f.id}`, lat: f.lat, lng: f.lng, warna: WARNA_PETA.fasilitas, radius: 12, label: f.nama, popup: [f.nama, "Fasilitas penampungan DLH", `Diterima: ${berat(totalFas.get(String(f.id)) ?? 0)}`] })),
  ];
  const garis: GarisPeta[] = [
    ...[...phPg.entries()].map(([k, v]) => {
      const [a, b] = k.split("|").map(Number);
      const ph = phMap.get(a)!;
      const pg = pgMap.get(b)!;
      return { id: `l1-${k}`, titik: [[ph.lat, ph.lng], [pg.lat, pg.lng]] as [number, number][], warna: "#2563eb", tebal: tebal(v), opasitas: 0.45, label: `${ph.nama} → ${pg.nama}: ${berat(v)}` };
    }),
    ...[...pgFas.entries()].map(([k, v]) => {
      const [a, b] = k.split("|").map(Number);
      const pg = pgMap.get(a)!;
      const f = fasMap.get(b)!;
      return { id: `l2-${k}`, titik: [[pg.lat, pg.lng], [f.lat, f.lng]] as [number, number][], warna: "#7c3aed", tebal: tebal(v), opasitas: 0.55, label: `${pg.nama} → ${f.nama}: ${berat(v)}` };
    }),
  ];

  // Sankey: kab/kota asal → pengelola → fasilitas
  const nodes: { name: string }[] = [];
  const idx = new Map<string, number>();
  const node = (n: string) => {
    if (!idx.has(n)) {
      idx.set(n, nodes.length);
      nodes.push({ name: n });
    }
    return idx.get(n)!;
  };
  const kabPg = jumlahkan(rows, (r) => `${r.wilayah}|${r.pengelola}`, (r) => r.beratKg);
  const pgF = jumlahkan(rows.filter((r) => r.fasilitas), (r) => `${r.pengelola}|${r.fasilitas!.replace("Fasilitas Penampungan Limbah B3 DLH Sumbar – ", "Fasilitas DLH ")}`, (r) => r.beratKg);
  const links = [
    ...[...kabPg.entries()].map(([k, v]) => {
      const [a, b] = k.split("|");
      return { source: node(a), target: node(b), value: Math.round(v) };
    }),
    ...[...pgF.entries()].map(([k, v]) => {
      const [a, b] = k.split("|");
      return { source: node(a), target: node(b), value: Math.round(v) };
    }),
  ].filter((l) => l.value > 0);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Peta Aliran Limbah B3" kode="D1" deskripsi="Penghasil → pengelola → fasilitas penampungan. Ketebalan garis sebanding tonase (limbah terverifikasi)." />
      <Card className="p-4">
        <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-1">
            <Label htmlFor="dari">Dari</Label>
            <Input id="dari" type="date" name="dari" defaultValue={dari} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="sampai">Sampai</Label>
            <Input id="sampai" type="date" name="sampai" defaultValue={sampai} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="jenis">Jenis limbah</Label>
            <Select id="jenis" name="jenis" defaultValue={kode}>
              <option value="">Semua jenis</option>
              {jenis.map((j) => (
                <option key={j.id} value={j.kode}>
                  {j.kode} · {j.nama}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="wilayah">Kab/kota asal</Label>
            <Select id="wilayah" name="wilayah" defaultValue={wilayahId ?? ""}>
              <option value="">Semua</option>
              {wilayah.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.nama}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-end">
            <Button type="submit" className="w-full">
              <Funnel /> Terapkan
            </Button>
          </div>
        </form>
      </Card>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total aliran" nilai={berat(rows.reduce((s, r) => s + r.beratKg, 0))} sub={`${new Set(rows.map((r) => r.permintaanId)).size} setoran`} />
        <Stat label="Penghasil terlibat" nilai={new Set(rows.map((r) => r.penghasilId)).size} />
        <Stat label="Pengelola terlibat" nilai={new Set(rows.map((r) => r.pengelolaId)).size} />
      </div>
      <Card>
        <CardContent className="pt-5">
          <Peta
            markers={markers}
            garis={garis}
            tinggi={560}
            fitKey={`${dari}${sampai}${kode}${wilayahId}`}
            legenda={[
              { warna: WARNA_PETA.industri, label: "Penghasil – industri" },
              { warna: WARNA_PETA.rs, label: "Penghasil – rumah sakit" },
              { warna: WARNA_PETA.pengelola, label: "Pengelola" },
              { warna: WARNA_PETA.fasilitas, label: "Fasilitas DLH" },
            ]}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Diagram Sankey</CardTitle>
          <CardDescription>Kab/kota asal → pengelola → fasilitas (tonase)</CardDescription>
        </CardHeader>
        <CardContent>
          <GrafikSankey nodes={nodes} links={links} tinggi={Math.max(380, nodes.length * 22)} />
        </CardContent>
      </Card>
    </div>
  );
}
