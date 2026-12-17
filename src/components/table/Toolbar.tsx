"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { Button, Input, Select } from "@/components/ui";

export type FilterDef = {
  name: string;
  label: string;
  options: { value: string; label: string }[];
};

/** Toolbar tabel: pencarian + filter, disimpan di URL (?q=&status=...). */
export function Toolbar({ filters = [], placeholder = "Cari…", tanggal }: { filters?: FilterDef[]; placeholder?: string; tanggal?: { name: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [pending, startTransition] = useTransition();

  function setParam(key: string, value: string) {
    const p = new URLSearchParams(sp.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    p.delete("hal");
    startTransition(() => router.replace(`${pathname}?${p.toString()}`));
  }

  useEffect(() => {
    const t = setTimeout(() => {
      if ((sp.get("q") ?? "") !== q) setParam("q", q);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const adaFilter = sp.toString().length > 0;
  return (
    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative sm:w-64">
        <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="pl-8" aria-label="Pencarian" />
      </div>
      {filters.map((f) => (
        <Select key={f.name} value={sp.get(f.name) ?? ""} onChange={(e) => setParam(f.name, e.target.value)} className="sm:w-auto" aria-label={f.label}>
          <option value="">{f.label}: semua</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      ))}
      {tanggal?.map((t) => (
        <label key={t.name} className="flex items-center gap-1 text-xs text-muted-foreground">
          {t.label}
          <Input type="date" value={sp.get(t.name) ?? ""} onChange={(e) => setParam(t.name, e.target.value)} className="w-auto" />
        </label>
      ))}
      {adaFilter ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQ("");
            startTransition(() => router.replace(pathname));
          }}
        >
          <X /> Reset
        </Button>
      ) : null}
      {pending ? <span className="text-xs text-muted-foreground">Memuat…</span> : null}
    </div>
  );
}
