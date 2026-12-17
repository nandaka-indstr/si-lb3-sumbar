import { NextResponse, type NextRequest } from "next/server";
import { getSesi } from "@/lib/auth";
import { dataSetoran } from "@/lib/server/agregat";
import { keCsv } from "@/lib/utils";
import { LABEL_TIPE_PENGHASIL } from "@/lib/domain/konstanta";
import { hariKey } from "@/lib/waktu";

/** Ekspor agregat D3: per bulan × kab/kota × tipe penghasil × jenis limbah. */
export async function GET(req: NextRequest) {
  const s = await getSesi();
  if (!s || s.peran !== "DLH") return NextResponse.json({ error: "Tidak berhak" }, { status: 403 });
  const sp = req.nextUrl.searchParams;
  const tahun = Number(sp.get("tahun")) || new Date().getFullYear();
  const bulan = Number(sp.get("bulan")) || 0;
  const wilayahId = Number(sp.get("wilayah")) || undefined;
  const dari = new Date(`${tahun}-${String(bulan || 1).padStart(2, "0")}-01T00:00:00+07:00`);
  const sampai = bulan ? new Date(Date.UTC(tahun, bulan, 1) - 7 * 3600_000) : new Date(`${tahun + 1}-01-01T00:00:00+07:00`);
  const rows = await dataSetoran({ dari, sampai, wilayahId });
  const m = new Map<string, { bulan: string; wilayah: string; tipe: string; kode: string; nama: string; kategori: number; kg: number; setoran: Set<number> }>();
  for (const r of rows) {
    const k = `${r.bulan}|${r.wilayah}|${r.tipe}|${r.kode}`;
    const x = m.get(k) ?? { bulan: r.bulan, wilayah: r.wilayah, tipe: r.tipe, kode: r.kode, nama: r.nama, kategori: r.kategori, kg: 0, setoran: new Set<number>() };
    x.kg += r.beratKg;
    x.setoran.add(r.permintaanId);
    m.set(k, x);
  }
  const data = [...m.values()].sort((a, b) => a.bulan.localeCompare(b.bulan) || a.wilayah.localeCompare(b.wilayah) || a.kode.localeCompare(b.kode));
  const csv = keCsv(
    ["Bulan", "Kab/Kota", "Tipe penghasil", "Kode limbah", "Nama limbah", "Kategori", "Berat (kg)", "Jumlah setoran"],
    data.map((x) => [x.bulan, x.wilayah, LABEL_TIPE_PENGHASIL[x.tipe] ?? x.tipe, x.kode, x.nama, x.kategori, Math.round(x.kg * 10) / 10, x.setoran.size]),
  );
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="agregat-limbah-b3-${hariKey(new Date())}.csv"` } });
}
