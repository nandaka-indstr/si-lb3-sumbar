import { Info } from "lucide-react";
import {
  AMBANG_KAPASITAS_KUNING,
  AMBANG_KAPASITAS_MERAH,
  AMBANG_TERLAMBAT_MENIT,
  AMBANG_WARNA,
  ATURAN_BATAS_SIMPAN,
  BATAS_CATATAN_BERAT_PERSEN,
  FAKTOR_KELOK_JALAN,
  KECEPATAN_RATA_KMJ,
  KEPATUHAN,
  PENGINGAT_PANJANG,
  PENGINGAT_PENDEK,
  PERINGATAN_DOKUMEN_HARI,
  TOLERANSI_BERAT_PERSEN,
  WAKTU_MUAT_MENIT,
} from "@/config/regulasi";
import { prisma } from "@/lib/db";
import { Alert, Card, CardContent, CardHeader, CardTitle, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DaftarKarakteristik, KodeLimbah } from "@/components/badges";

export const metadata = { title: "Referensi Aturan" };

export default async function ReferensiPage() {
  const jenis = await prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } });
  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Referensi Aturan" deskripsi="Parameter regulasi yang dipakai sistem (sumber: src/config/regulasi.ts)." />
      <Alert variant="warning">
        <Info />
        <div>
          Rujukan: <b>PP 22/2021</b> tentang Penyelenggaraan Perlindungan dan Pengelolaan Lingkungan Hidup (Lampiran IX & ketentuan penyimpanan limbah B3) dan <b>Permen LHK P.56/2015</b> tentang Tata Cara dan Persyaratan Teknis Pengelolaan Limbah B3 dari Fasilitas Pelayanan Kesehatan.
          <br />
          <b>Nilai dapat disesuaikan</b> — prototipe ini tidak menggantikan teks resmi peraturan.
        </div>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Batas waktu penyimpanan limbah B3 (sejak tanggal dihasilkan)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <tr>
                <TH>Kondisi</TH>
                <TH>Batas simpan</TH>
                <TH>Rujukan</TH>
              </tr>
            </THead>
            <TBody>
              {ATURAN_BATAS_SIMPAN.map((a) => (
                <TR key={a.kode}>
                  <TD>{a.kondisi}</TD>
                  <TD className="font-semibold">{a.hari} hari</TD>
                  <TD>{a.rujukan}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="font-medium">Jadwal pengingat</p>
              <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                <li>Masa simpan ≥ 90 hari: {PENGINGAT_PANJANG.map((p) => p.label).join(", ")}, dan saat lewat batas.</li>
                <li>Masa simpan 2 hari: {PENGINGAT_PENDEK.map((p) => p.label).join(" dan ")} sebelum batas, dan saat lewat batas.</li>
              </ul>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Warna status</p>
              <ul className="mt-1 space-y-1 text-muted-foreground">
                <li><span className="mr-2 inline-block size-3 rounded-full bg-emerald-500" />Hijau: &gt; {AMBANG_WARNA.kuningHari} hari (atau &gt; 50% sisa untuk masa simpan 2 hari)</li>
                <li><span className="mr-2 inline-block size-3 rounded-full bg-amber-400" />Kuning: ≤ {AMBANG_WARNA.kuningHari} hari</li>
                <li><span className="mr-2 inline-block size-3 rounded-full bg-red-500" />Merah: ≤ {AMBANG_WARNA.merahHari} hari, atau ≤ {AMBANG_WARNA.merahJamInfeksius} jam untuk infeksius</li>
                <li><span className="mr-2 inline-block size-3 rounded-full bg-slate-800" />Hitam: lewat batas</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Master jenis limbah B3 (Lampiran IX PP 22/2021)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <tr>
                <TH>Kode & nama</TH>
                <TH>Kategori</TH>
                <TH>Sumber</TH>
                <TH>Karakteristik</TH>
              </tr>
            </THead>
            <TBody>
              {jenis.map((j) => (
                <TR key={j.id}>
                  <TD>
                    <KodeLimbah kode={j.kode} nama={j.nama} />
                  </TD>
                  <TD>{j.kategori}</TD>
                  <TD>{j.sumber}</TD>
                  <TD>
                    <DaftarKarakteristik json={j.karakteristik} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <p className="mt-3 text-xs text-muted-foreground">Enam karakteristik limbah B3: mudah meledak, mudah menyala, reaktif, infeksius, korosif, beracun.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Parameter operasional</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TBody>
              {[
                ["Faktor kelok jalan (jarak = haversine × faktor)", `${FAKTOR_KELOK_JALAN}`],
                ["Biaya angkut", "jarak × 2 (pergi-pulang) × biaya angkut per km; total = max(biaya limbah + angkut, biaya minimum)"],
                ["Kecepatan rata-rata kendaraan", `${KECEPATAN_RATA_KMJ} km/jam`],
                ["Waktu muat per titik", `${WAKTU_MUAT_MENIT} menit`],
                ["Toleransi selisih berat (verifikasi)", `±${TOLERANSI_BERAT_PERSEN}% sesuai; ${TOLERANSI_BERAT_PERSEN}–${BATAS_CATATAN_BERAT_PERSEN}% sesuai dengan catatan; > ${BATAS_CATATAN_BERAT_PERSEN}% tidak sesuai`],
                ["Ambang peringatan kapasitas fasilitas", `Kuning ${AMBANG_KAPASITAS_KUNING}%, merah & notifikasi ${AMBANG_KAPASITAS_MERAH}%`],
                ["Peringatan dokumen kompetensi / izin", `${PERINGATAN_DOKUMEN_HARI} hari sebelum kedaluwarsa`],
                ["Ambang keterlambatan", `ETA lewat ${AMBANG_TERLAMBAT_MENIT} menit`],
                ["Kepatuhan: tidak pernah setor", `Terdaftar > ${KEPATUHAN.hariTidakPernahSetor} hari tanpa permintaan selesai`],
                ["Kepatuhan: jarang setor", "Hari sejak setoran terakhir > batas simpan terpendek pada profil timbulan"],
                ["Kepatuhan: realisasi rendah", `Setoran ${KEPATUHAN.bulanRealisasi} bulan < ${KEPATUHAN.persenRealisasiMinimum}% estimasi timbulan`],
                ["Kendaraan untuk A337-1 (infeksius)", "Wajib box berpendingin atau truk box tertutup"],
              ].map(([k, v]) => (
                <TR key={k}>
                  <TD className="w-1/2 text-muted-foreground">{k}</TD>
                  <TD className="font-medium">{v}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
