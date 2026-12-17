"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Memanggil POST /api/tick tiap 60 detik selama app terbuka; refresh UI bila ada perubahan. */
export function TickPoller({ intervalMs = 60_000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    let batal = false;
    const jalan = async () => {
      try {
        const res = await fetch("/api/tick", { method: "POST" });
        if (!res.ok) return;
        const j = (await res.json()) as { dibuat: number };
        if (!batal && j.dibuat > 0) router.refresh();
      } catch {
        /* abaikan */
      }
    };
    const t = setInterval(jalan, intervalMs);
    const awal = setTimeout(jalan, 3000);
    return () => {
      batal = true;
      clearInterval(t);
      clearTimeout(awal);
    };
  }, [router, intervalMs]);
  return null;
}
