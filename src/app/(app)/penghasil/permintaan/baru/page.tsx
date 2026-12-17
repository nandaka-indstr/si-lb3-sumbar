import { wajibPenghasil } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { statusMasaSimpan, teksSisa } from "@/lib/domain/masaSimpan";
import { PageHeader } from "@/components/ui";
import { hariKey, tambahHari } from "@/lib/waktu";
import { str } from "@/lib/utils";
import { AjukanClient } from "./AjukanClient";

export const metadata = { title: "Ajukan Penjemputan" };

export default async function AjukanPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { penghasilId } = await wajibPenghasil();
  const sp = await searchParams;
  const now = new Date();
  const stok = await prisma.stokTPS.findMany({ where: { penghasilId, status: "TERSIMPAN" }, include: { jenisLimbah: true }, orderBy: { batasSimpan: "asc" } });
  const preStok = str(sp.stok).split(",").map(Number).filter(Boolean);
  const preJenis = str(sp.jenis).split(",").filter(Boolean);
  const awal = stok.filter((s) => preStok.includes(s.id) || preJenis.includes(s.jenisLimbah.kode)).map((s) => s.id);
  return (
    <div>
      <PageHeader judul="Permintaan Penjemputan & Perbandingan Biaya" kode="P2" deskripsi="Pilih item dari stok TPS, tentukan tanggal, lalu bandingkan biaya dari pengelola yang memenuhi syarat." />
      <AjukanClient
        stok={stok.map((s) => {
          const st = statusMasaSimpan(now, s.tanggalDihasilkan, s.batasSimpan);
          return { id: s.id, kode: s.jenisLimbah.kode, nama: s.jenisLimbah.nama, beratKg: s.beratKg, kemasan: `${s.jumlahKemasan} × ${s.jenisKemasan}`, level: st.level, sisa: teksSisa(st.sisaMs) };
        })}
        awal={awal}
        pengelolaAwal={Number(str(sp.pengelola)) || null}
        tanggalAwal={hariKey(tambahHari(now, 1))}
        tanggalMin={hariKey(now)}
      />
    </div>
  );
}
