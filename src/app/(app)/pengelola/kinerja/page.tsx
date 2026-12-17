import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hitungKinerja } from "@/lib/server/kinerja";
import { cekKelayakanPersonel, statusDokumen, utilisasiArmada } from "@/lib/domain/kapasitas";
import { KinerjaPanel } from "@/components/KinerjaPanel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader, Progress, Stat } from "@/components/ui";
import { GrafikBatang } from "@/components/charts";
import { berat, hariNama, persen } from "@/lib/format";
import { awalHari, hariKey, tambahHari } from "@/lib/waktu";

export const metadata = { title: "Kapasitas & Kinerja" };

export default async function KinerjaPage() {
  const { pengelolaId } = await wajibPengelola();
  const now = new Date();
  const mulai = awalHari(now);
  const [k, kendaraan, personel, tugas] = await Promise.all([
    hitungKinerja([pengelolaId]).then((m) => m.get(pengelolaId)!),
    prisma.kendaraan.findMany({ where: { pengelolaId } }),
    prisma.personel.findMany({ where: { pengelolaId }, include: { dokumen: true } }),
    prisma.penugasan.findMany({
      where: { tanggalJemput: { gte: mulai, lt: tambahHari(mulai, 7) }, permintaan: { pengelolaId, status: { in: ["DIJADWALKAN", "DIJEMPUT", "DALAM_PERJALANAN", "TIBA_DI_FASILITAS", "DIVERIFIKASI", "SELESAI"] } } },
      include: { permintaan: { include: { items: true } } },
    }),
  ]);
  const kapTotal = kendaraan.filter((x) => x.status !== "PERAWATAN").reduce((s, x) => s + x.kapasitasKg, 0);
  const hari = Array.from({ length: 7 }, (_, i) => tambahHari(mulai, i));
  const muatanHari = (d: Date, kid?: number) =>
    tugas.filter((t) => hariKey(t.tanggalJemput) === hariKey(d) && (kid ? t.kendaraanId === kid : true)).reduce((s, t) => s + t.permintaan.items.reduce((a, i) => a + i.beratKgDiminta, 0), 0);
  const utilHari = hari.map((d) => ({ hari: hariNama(d), utilisasi: Math.round(utilisasiArmada(kapTotal, muatanHari(d)) * 10) / 10 }));
  const utilMinggu = utilisasiArmada(kapTotal * 7, hari.reduce((s, d) => s + muatanHari(d), 0));
  const layak = personel.filter((p) => cekKelayakanPersonel(p, now).length === 0);
  const kendLayak = kendaraan.filter((x) => statusDokumen(x.izinAngkutBerlakuSampai, now).status !== "KEDALUWARSA" && x.status !== "PERAWATAN");

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Dasbor Kapasitas & Kinerja" kode="K3" deskripsi="KPI ini juga tampil sebagai kartu kinerja publik di halaman pencarian pengelola (P1)." />
      <KinerjaPanel
        k={k}
        tambahan={
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Utilisasi armada 7 hari" nilai={persen(utilMinggu)} sub={`kapasitas ${berat(kapTotal)}/hari`} />
            <Stat label="Kendaraan siap" nilai={`${kendLayak.length}/${kendaraan.length}`} sub="izin angkut berlaku & tidak perawatan" />
            <Stat label="Personel dapat ditugaskan" nilai={`${layak.length}/${personel.length}`} sub="dokumen kompetensi berlaku" tone={layak.length < personel.length ? "warning" : "success"} />
          </div>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Utilisasi armada per hari (7 hari ke depan)</CardTitle>
            <CardDescription>Muatan terjadwal ÷ kapasitas seluruh kendaraan per hari</CardDescription>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={utilHari} x="hari" seri={[{ key: "utilisasi", label: "Utilisasi" }]} format="persen" tinggi={240} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Utilisasi per kendaraan (7 hari)</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {kendaraan.map((x) => {
              const m = hari.reduce((s, d) => s + muatanHari(d, x.id), 0);
              const u = utilisasiArmada(x.kapasitasKg * 7, m);
              return (
                <div key={x.id}>
                  <div className="flex justify-between text-sm">
                    <span className="font-mono">{x.nopol}</span>
                    <span className="text-muted-foreground">
                      {berat(m)} · {persen(u)}
                    </span>
                  </div>
                  <Progress value={u} barClassName={u > 80 ? "bg-amber-500" : "bg-primary"} />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
