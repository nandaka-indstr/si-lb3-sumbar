import { Search } from "lucide-react";
import { wajibPenghasil } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { opsiPengelola } from "@/lib/server/permintaan";
import { hitungKinerja } from "@/lib/server/kinerja";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, PageHeader, Select } from "@/components/ui";
import { Peta } from "@/components/map/Peta";
import { WARNA_PETA } from "@/components/map/types";
import { CariClient, type AlternatifRow } from "./CariClient";
import { rupiah } from "@/lib/format";
import { str } from "@/lib/utils";

export const metadata = { title: "Cari Pengelola" };

export default async function CariPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { penghasilId } = await wajibPenghasil();
  const sp = await searchParams;
  const dipilih = (Array.isArray(sp.jenis) ? sp.jenis : sp.jenis ? String(sp.jenis).split(",") : []).filter(Boolean);
  const wilayahId = Number(str(sp.wilayah)) || 0;
  const maks = Number(str(sp.maks)) || 0;

  const [ph, jenis, wilayah, stok, semuaPengelola] = await Promise.all([
    prisma.penghasil.findUniqueOrThrow({ where: { id: penghasilId }, include: { profil: { include: { jenisLimbah: true } } } }),
    prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } }),
    prisma.wilayah.findMany({ orderBy: { nama: "asc" } }),
    prisma.stokTPS.findMany({ where: { penghasilId, status: "TERSIMPAN" }, include: { jenisLimbah: true } }),
    prisma.pengelola.findMany({ select: { id: true, wilayahId: true } }),
  ]);
  const kodeAktif = dipilih.length ? dipilih : [];
  const items = kodeAktif.map((kode) => {
    const j = jenis.find((x) => x.kode === kode);
    const dariStok = stok.filter((s) => s.jenisLimbah.kode === kode).reduce((a, s) => a + s.beratKg, 0);
    return { kode, nama: j?.nama, beratKg: dariStok > 0 ? dariStok : 100 };
  });
  const opsi = items.length ? await opsiPengelola({ asal: ph, items }) : [];
  const kinerja = await hitungKinerja(semuaPengelola.map((p) => p.id));
  const wilayahPg = new Map(semuaPengelola.map((p) => [p.id, p.wilayahId]));

  const lolos = opsi.filter((o) => o.cocok && (!wilayahId || wilayahPg.get(o.pengelolaId) === wilayahId) && (!maks || (o.rincian?.total ?? Infinity) <= maks));
  const tidakLolos = opsi.filter((o) => !lolos.includes(o));
  const alternatif: AlternatifRow[] = lolos.map((o) => {
    const k = kinerja.get(o.pengelolaId);
    return {
      id: o.pengelolaId,
      nama: o.nama,
      wilayah: o.wilayah,
      biaya: o.rincian!.total,
      jarak: o.jarakKm,
      ketepatan: Math.round((k?.ketepatanPersen ?? 0) * 10) / 10,
      kesesuaian: Math.round((k?.kesesuaianPersen ?? 0) * 10) / 10,
      biayaLimbah: o.rincian!.biayaLimbah,
      biayaAngkut: o.rincian!.biayaAngkut,
      jadwalTercepat: o.jadwalTercepat,
      orderSelesai: k?.orderSelesai ?? 0,
      tonaseKg: k?.tonaseKg ?? 0,
      leadTimeJam: k?.leadTimeJam ?? 0,
      tersertifikasi: o.tersertifikasi,
    };
  });

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Pencarian & Pencocokan Pengelola" kode="P1" deskripsi="Hanya pengelola bersertifikasi terverifikasi yang mencakup kategori limbah Anda yang bisa dipilih. Peringkat dihitung dengan metode SAW (Simple Additive Weighting)." />
      <Card>
        <CardHeader>
          <CardTitle>Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <form method="get" className="flex flex-col gap-4">
            <div>
              <Label>Jenis limbah (pilih satu atau lebih)</Label>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {jenis.map((j) => (
                  <label key={j.id} className="flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-sm hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary-50">
                    <input type="checkbox" name="jenis" value={j.kode} defaultChecked={dipilih.includes(j.kode)} className="accent-teal-700" />
                    <span className="font-mono text-xs font-semibold">{j.kode}</span>
                    <span className="truncate">{j.nama}</span>
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Profil timbulan Anda: {ph.profil.map((p) => p.jenisLimbah.kode).join(", ") || "-"}. Berat acuan diambil dari stok TPS (atau 100 kg per jenis bila tidak ada stok).</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="wilayah">Kab/kota pengelola</Label>
                <Select id="wilayah" name="wilayah" defaultValue={wilayahId || ""}>
                  <option value="">Semua kab/kota</option>
                  {wilayah.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="maks">Maksimal biaya total (Rp)</Label>
                <Input id="maks" name="maks" type="number" min="0" step="50000" defaultValue={maks || ""} placeholder="tanpa batas" />
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full">
                  <Search /> Cari pengelola
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {!items.length ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">Pilih minimal satu jenis limbah untuk memulai pencarian.</Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Peta pengelola</CardTitle>
            </CardHeader>
            <CardContent>
              <Peta
                tinggi={360}
                fitKey={dipilih.join(",") + wilayahId + maks}
                markers={[
                  { id: "ph", lat: ph.lat, lng: ph.lng, warna: WARNA_PETA.industri, radius: 9, label: `${ph.nama} (lokasi Anda)`, popup: [ph.nama, ph.alamat] },
                  ...opsi.map((o) => ({
                    id: `pg${o.pengelolaId}`,
                    lat: o.lat,
                    lng: o.lng,
                    warna: lolos.includes(o) ? WARNA_PETA.pengelola : "#94a3b8",
                    radius: 8,
                    label: o.nama,
                    popup: [o.nama, o.wilayah, `Jarak ±${o.jarakKm} km`, o.rincian ? `Estimasi ${rupiah(o.rincian.total)}` : "", ...(lolos.includes(o) ? [] : o.alasan.length ? o.alasan : ["Di luar filter lokasi/biaya"])].filter(Boolean),
                  })),
                ]}
                garis={lolos.map((o) => ({ id: `g${o.pengelolaId}`, titik: [[ph.lat, ph.lng], [o.lat, o.lng]], warna: WARNA_PETA.pengelola, tebal: 1.5, putus: true, opasitas: 0.6 }))}
                legenda={[
                  { warna: WARNA_PETA.industri, label: "Lokasi Anda" },
                  { warna: WARNA_PETA.pengelola, label: "Pengelola cocok" },
                  { warna: "#94a3b8", label: "Tidak memenuhi" },
                ]}
              />
            </CardContent>
          </Card>
          <CariClient alternatif={alternatif} jenis={dipilih} />
          {tidakLolos.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Tidak lolos filter wajib ({tidakLolos.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm">
                  {tidakLolos.map((o) => (
                    <li key={o.pengelolaId}>
                      <b>{o.nama}</b> — <span className="text-muted-foreground">{o.alasan.length ? o.alasan.join("; ") : "Di luar filter kab/kota atau maksimal biaya"}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
