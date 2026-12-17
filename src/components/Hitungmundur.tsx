"use client";

import { useEffect, useState } from "react";
import { statusMasaSimpan, teksSisa } from "@/lib/domain/masaSimpan";
import { WARNA_LEVEL } from "@/components/badges";
import { Badge, Progress } from "@/components/ui";

/** Progress bar hitung mundur batas simpan (diperbarui tiap 30 detik). */
export function Hitungmundur({ dihasilkan, batas, ringkas }: { dihasilkan: string; batas: string; ringkas?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const awal = setTimeout(tick, 0);
    const t = setInterval(tick, 30_000);
    return () => {
      clearTimeout(awal);
      clearInterval(t);
    };
  }, []);
  if (now === null) return <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />;
  const st = statusMasaSimpan(new Date(now), new Date(dihasilkan), new Date(batas));
  const w = WARNA_LEVEL[st.level];
  return (
    <div className="flex min-w-40 flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={st.level === "LEWAT" || st.level === "MERAH" ? "font-semibold text-red-700" : "text-muted-foreground"}>{teksSisa(st.sisaMs)}</span>
        {!ringkas ? <Badge variant={w.badge}>{w.label}</Badge> : null}
      </div>
      <Progress value={st.level === "LEWAT" ? 100 : st.persenTerpakai} barClassName={w.bar} />
    </div>
  );
}
