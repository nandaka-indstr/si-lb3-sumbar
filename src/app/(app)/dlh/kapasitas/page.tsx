import { TriangleExclamationPoint } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { kapasitasFasilitas } from "@/lib/server/fasilitas";
import { levelKapasitas, terpakaiPadaTanggal } from "@/lib/domain/kapasitas";
import { AMBANG_KAPASITAS_KUNING, AMBANG_KAPASITAS_MERAH } from "@/config/regulasi";
import { Alert, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader, Progress } from "@/components/ui";
import { Gauge, GrafikGaris } from "@/components/charts";
import { berat, persen } from "@/lib/format";
import { awalHari, hariKey, tambahHari } from "@/lib/waktu";

export const metadata = { title: "Kapasitas Fasilitas" };

export default async function KapasitasPage() {
  await wajibDlh();
  const now = new Date();
  const fas = await kapasitasFasilitas();
  const hari = Array.from({ length: 30 }, (_, i) => tambahHari(awalHari(now), i - 29));
  const tren = hari.map((d) => {
    const akhirHari = tambahHari(d, 1);
    const row: Record<string, string | number> = { tanggal: hariKey(d).slice(5).split("-").reverse().join("/") };
    for (const f of fas) {
      const batch = f.area.flatMap((a) => a.batch);
      row[`f${f.id}`] = Math.round((terpakaiPadaTanggal(d.getTime() === awalHari(now).getTime() ? now : akhirHari, batch) / f.kapasitasKg) * 1000) / 10;
    }
    return row;
  });
  const peringatan = fas.flatMap((f) => f.area.filter((a) => a.kap.level !== "AMAN").map((a) => ({ f, a })));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Pemantauan Kapasitas Penyimpanan Fasilitas" kode="D6" deskripsi={`Terpakai = Σ batch DITERIMA/DIPROSES per area. Peringatan kuning ≥ ${AMBANG_KAPASITAS_KUNING}%, merah & notifikasi ≥ ${AMBANG_KAPASITAS_MERAH}%.`} />
      {peringatan.length ? (
        <Alert variant={peringatan.some((x) => x.a.kap.level === "MERAH") ? "error" : "warning"}>
          <TriangleExclamationPoint />
          <ul>
            {peringatan.map(({ f, a }) => (
              <li key={a.id}>
                <b>{a.nama}</b> ({f.nama.replace("Fasilitas Penampungan Limbah B3 DLH Sumbar – ", "")}) terisi {persen(a.kap.persen)} — sisa {berat(a.kap.tersisa)}
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2">
        {fas.map((f) => {
          const lv = levelKapasitas(f.persen);
          return (
            <Card key={f.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {f.nama} <Badge variant={lv === "MERAH" ? "red" : lv === "KUNING" ? "yellow" : "green"}>{lv === "AMAN" ? "Aman" : lv === "KUNING" ? "Perhatian" : "Kritis"}</Badge>
                </CardTitle>
                <CardDescription>
                  {f.alamat} · {f.wilayah.nama}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Gauge persen={f.persen} label={`${berat(f.terpakai)} terpakai dari ${berat(f.kapasitasKg)}`} sub={`tersisa ${berat(f.tersisa)}`} />
                <div className="flex flex-col gap-3">
                  {f.area.map((a) => (
                    <div key={a.id}>
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{a.nama}</span>
                        <span className="text-muted-foreground">
                          {berat(a.kap.terpakai)} / {berat(a.kapasitasKg)} · <b className={a.kap.level === "MERAH" ? "text-red-700" : a.kap.level === "KUNING" ? "text-amber-700" : ""}>{persen(a.kap.persen)}</b>
                        </span>
                      </div>
                      <Progress value={a.kap.persen} className="h-2.5" barClassName={a.kap.level === "MERAH" ? "bg-red-500" : a.kap.level === "KUNING" ? "bg-amber-400" : "bg-primary"} />
                      <p className="mt-0.5 text-xs text-muted-foreground">Tersisa {berat(a.kap.tersisa)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Tren utilisasi 30 hari</CardTitle>
        </CardHeader>
        <CardContent>
          <GrafikGaris data={tren} x="tanggal" seri={fas.map((f, i) => ({ key: `f${f.id}`, label: f.nama.replace("Fasilitas Penampungan Limbah B3 DLH Sumbar – ", ""), warna: i === 0 ? "#0f766e" : "#f59e0b" }))} format="persen" tinggi={280} />
        </CardContent>
      </Card>
    </div>
  );
}
