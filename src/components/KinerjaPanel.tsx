import { CircleCheck, Clock, PackageCheck, Scale, Timer } from "lucide-react";
import type { Kinerja } from "@/lib/server/kinerja";
import { Card, CardContent, CardHeader, CardTitle, Stat } from "@/components/ui";
import { GrafikBatang, GrafikGaris } from "@/components/charts";
import { angka, persen } from "@/lib/format";
import { namaBulan } from "@/lib/format";

export function KinerjaPanel({ k, tambahan }: { k: Kinerja; tambahan?: React.ReactNode }) {
  const tren = k.tren.map((t) => ({ bulan: namaBulan(t.bulan), order: t.order, tonase: Math.round(t.tonaseKg), ketepatan: Math.round(t.ketepatan * 10) / 10, kesesuaian: Math.round(t.kesesuaian * 10) / 10 }));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Order selesai" nilai={angka(k.orderSelesai)} sub={`${angka(k.orderDiangkut)} order diangkut`} icon={<PackageCheck />} />
        <Stat label="Tonase diangkut" nilai={`${angka(k.tonaseKg / 1000, 1)} t`} sub="terverifikasi DLH" icon={<Scale />} />
        <Stat label="Ketepatan jemput" nilai={persen(k.ketepatanPersen)} sub="dijemput ≤ ETA + 30 menit" icon={<Clock />} tone={k.ketepatanPersen < 85 ? "warning" : "success"} />
        <Stat label="Lead time" nilai={`${angka(k.leadTimeJam, 1)} jam`} sub="permintaan → jemput" icon={<Timer />} />
        <Stat label="Verifikasi sesuai" nilai={persen(k.kesesuaianPersen)} sub="tidak TIDAK_SESUAI" icon={<CircleCheck />} tone={k.kesesuaianPersen < 92 ? "warning" : "success"} />
      </div>
      {tambahan}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tren 12 bulan: order & tonase</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={tren} x="bulan" seri={[{ key: "tonase", label: "Tonase (kg)" }]} format="kg" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Tren 12 bulan: ketepatan & kesesuaian</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikGaris
              data={tren}
              x="bulan"
              seri={[
                { key: "ketepatan", label: "Tepat waktu (%)" },
                { key: "kesesuaian", label: "Verifikasi sesuai (%)", warna: "#6366f1" },
              ]}
              format="persen"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
