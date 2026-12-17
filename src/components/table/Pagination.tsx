import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  halaman,
  jumlahHalaman,
  total,
  basePath,
  params,
}: {
  halaman: number;
  jumlahHalaman: number;
  total: number;
  basePath: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const href = (h: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && v && k !== "hal") p.set(k, v);
    p.set("hal", String(h));
    return `${basePath}?${p.toString()}`;
  };
  return (
    <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
      <span>{total.toLocaleString("id-ID")} data</span>
      <div className="flex items-center gap-1">
        <Link aria-disabled={halaman <= 1} href={href(Math.max(1, halaman - 1))} className={cn("rounded p-1 hover:bg-muted", halaman <= 1 && "pointer-events-none opacity-40")}>
          <ChevronLeft className="size-4" />
        </Link>
        <span>
          Hal. {halaman} / {jumlahHalaman}
        </span>
        <Link aria-disabled={halaman >= jumlahHalaman} href={href(Math.min(jumlahHalaman, halaman + 1))} className={cn("rounded p-1 hover:bg-muted", halaman >= jumlahHalaman && "pointer-events-none opacity-40")}>
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
