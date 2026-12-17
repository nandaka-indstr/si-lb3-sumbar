import { isFasyankes } from "@/lib/domain/konstanta";
import { Download, Funnel } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dataSetoran, jumlahkan } from "@/lib/server/agregat";
import { Button, Card, CardContent, CardHeader, CardTitle, Label, PageHeader, Select, Stat } from "@/components/ui";
import { GrafikBatang, GrafikPai } from "@/components/charts";
import { angka, namaBulan, persen } from "@/lib/format";
import { str } from "@/lib/utils";

export const metadata = { title: "Data Agregat Timbulan" };

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default async function AgregatPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const sp = await searchParams;
  const now = new Date();
  const tahunIni = new Date(now.getTime() + 7 * 3600_000).getUTCFullYear();
  const tahun = Number(str(sp.tahun)) || tahunIni;
  const bulan = Number(str(sp.bulan)) || 0;
  const wilayahId = Number(str(sp.wilayah)) || undefined;
  const dari = new Date(`${tahun}-${String(bulan || 1).padStart(2, "0")}-01T00:00:00+07:00`);
  const sampai = bulan ? new Date(Date.UTC(tahun, bulan, 1) - 7 * 3600_000) : new Date(`${tahun + 1}-01-01T00:00:00+07:00`);
  const [rows, semuaVerifikasi, wilayah, penghasilTotal] = await Promise.all([
    dataSetoran({ dari, sampai, wilayahId }),
    dataSetoran({ dari, sampai, wilayahId, termasukTidakSesuai: true }),
    prisma.wilayah.findMany({ orderBy: { nama: "asc" } }),
    prisma.penghasil.count({ where: wilayahId ? { wilayahId } : {} }),
  ]);
  const totalKg = rows.reduce((s, r) => s + r.beratKg, 0);
  const aktif = new Set(rows.map((r) => r.penghasilId)).size;
  const per = new Map<number, string>();
  for (const r of semuaVerifikasi) per.set(r.permintaanId, r.hasil);
  const sesuai = [...per.values()].filter((h) => h !== "TIDAK_SESUAI").length;
  const persenSesuai = per.size ? (sesuai / per.size) * 100 : 0;

  const bulanList = bulan ? [`${tahun}-${String(bulan).padStart(2, "0")}`] : Array.from({ length: 12 }, (_, i) => `${tahun}-${String(i + 1).padStart(2, "0")}`);
  const tren = bulanList.map((b) => {
    const di = rows.filter((r) => r.bulan === b);
    return { bulan: namaBulan(b), kat1: Math.round(di.filter((r) => r.kategori === 1).reduce((s, r) => s + r.beratKg, 0)), kat2: Math.round(di.filter((r) => r.kategori === 2).reduce((s, r) => s + r.beratKg, 0)) };
  });
  const perKab = [...jumlahkan(rows, (r) => r.wilayah, (r) => r.beratKg).entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ kab: k, ton: Math.round(v) }));
  const perJenis = [...jumlahkan(rows, (r) => `${r.kode} ${r.nama}`, (r) => r.beratKg).entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ jenis: k.length > 34 ? k.slice(0, 33) + "…" : k, ton: Math.round(v) }));
  const perTipe = [...jumlahkan(rows, (r) => (isFasyankes(r.tipe) ? "Fasyankes" : "Industri & lainnya"), (r) => r.beratKg).entries()].map(([k, v]) => ({ nama: k, nilai: Math.round(v), warna: k === "Fasyankes" ? "#db2777" : "#2563eb" }));
  const qs = new URLSearchParams(Object.entries({ tahun: String(tahun), bulan: bulan ? String(bulan) : "", wilayah: wilayahId ? String(wilayahId) : "" }).filter(([, v]) => v)).toString();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul="Data Agregat Timbulan Limbah B3"
        kode="D3"
        deskripsi="Berdasarkan limbah yang diterima & diverifikasi di fasilitas DLH (berat aktual)."
        aksi={
          <a href={`/api/dlh/agregat.csv?${qs}`} className="inline-flex h-9 items-center gap-2 rounded-md border bg-white px-4 text-sm font-medium hover:bg-muted">
            <Download className="size-4" /> Ekspor CSV
          </a>
        }
      />
      <Card className="p-4">
        <form method="get" className="grid gap-3 sm:grid-cols-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="tahun">Tahun</Label>
            <Select id="tahun" name="tahun" defaultValue={tahun}>
              {[tahunIni, tahunIni - 1].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="bulan">Bulan</Label>
            <Select id="bulan" name="bulan" defaultValue={bulan || ""}>
              <option value="">Semua bulan</option>
              {BULAN.map((b, i) => (
                <option key={b} value={i + 1}>
                  {b}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="wilayah">Kab/kota</Label>
            <Select id="wilayah" name="wilayah" defaultValue={wilayahId ?? ""}>
              <option value="">Seluruh Sumatera Barat</option>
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={`Total ${bulan ? BULAN[bulan - 1] + " " : ""}${tahun}`} nilai={`${angka(totalKg / 1000, 2)} ton`} sub={`${new Set(rows.map((r) => r.permintaanId)).size} setoran`} />
        <Stat label="Penghasil aktif" nilai={`${aktif} / ${penghasilTotal}`} sub="minimal 1 setoran pada periode" />
        <Stat label="% terverifikasi sesuai" nilai={persen(persenSesuai)} sub={`${sesuai} dari ${per.size} verifikasi`} tone={persenSesuai < 92 ? "warning" : "success"} />
        <Stat label="Kategori 1 / kategori 2" nilai={`${angka(rows.filter((r) => r.kategori === 1).reduce((s, r) => s + r.beratKg, 0) / 1000, 1)} / ${angka(rows.filter((r) => r.kategori === 2).reduce((s, r) => s + r.beratKg, 0) / 1000, 1)} t`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tren bulanan per kategori</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={tren} x="bulan" seri={[{ key: "kat1", label: "Kategori 1" }, { key: "kat2", label: "Kategori 2", warna: "#f59e0b" }]} stacked format="kg" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Industri vs rumah sakit</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikPai data={perTipe} format="kg" tinggi={260} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Per kab/kota asal</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={perKab} x="kab" seri={[{ key: "ton", label: "Tonase" }]} format="kg" horizontal tinggi={Math.max(220, perKab.length * 28)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top jenis limbah</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={perJenis} x="jenis" seri={[{ key: "ton", label: "Tonase", warna: "#6366f1" }]} format="kg" horizontal tinggi={Math.max(220, perJenis.length * 32)} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
