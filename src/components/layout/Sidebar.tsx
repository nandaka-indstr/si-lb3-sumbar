"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck,
  Bell,
  BookOpen,
  Car,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Gauge,
  LayoutDashboard,
  Leaf,
  Map,
  Menu,
  QrCode,
  Route,
  Search,
  TriangleExclamationPoint,
  Truck,
  Users,
  Wallet,
  Warehouse,
  X,
} from "lucide-react";
import type { NavItem } from "./nav";
import { cn } from "@/lib/utils";

const ICON: Record<string, typeof Bell> = {
  dashboard: LayoutDashboard,
  warehouse: Warehouse,
  search: Search,
  truck: Truck,
  clipboard: ClipboardList,
  bell: Bell,
  book: BookOpen,
  calendar: CalendarDays,
  route: Route,
  qr: QrCode,
  map: Map,
  gauge: Gauge,
  users: Users,
  car: Car,
  money: Wallet,
  check: ClipboardCheck,
  file: FileText,
  alert: TriangleExclamationPoint,
  chart: ChartColumn,
  badge: BadgeCheck,
};

export function Sidebar({ nav }: { nav: { grup: string; items: NavItem[] }[] }) {
  const pathname = usePathname();
  const [buka, setBuka] = useState(false);
  const aktif = (it: NavItem) => (it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/"));
  // pilih item paling spesifik yang aktif
  const semua = nav.flatMap((g) => g.items).filter(aktif);
  const terpilih = semua.sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const isi = (
    <nav className="flex flex-col gap-5 px-3 py-4">
      {nav.map((g) => (
        <div key={g.grup}>
          <p className="mb-1.5 px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">{g.grup}</p>
          <ul className="flex flex-col gap-1">
            {g.items.map((it) => {
              const Icon = ICON[it.icon] ?? LayoutDashboard;
              const on = terpilih === it.href;
              return (
                <li key={it.href + it.label}>
                  <Link
                    href={it.href}
                    onClick={() => setBuka(false)}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-surface hover:text-foreground",
                      on && "bg-surface font-semibold text-foreground ring-1 ring-border before:absolute before:top-2 before:bottom-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-primary",
                    )}
                  >
                    <span className={cn("rounded-xl p-1.5 transition", on ? "bg-primary text-primary-foreground" : "bg-surface text-slate-500 group-hover:text-primary")}>
                      <Icon className="size-4 shrink-0" />
                    </span>
                    <span className="flex-1">{it.label}</span>
                    {it.kode ? <span className={cn("rounded-full px-1.5 text-[10px] font-bold", on ? "bg-primary-50 text-primary" : "bg-surface text-slate-400")}>{it.kode}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <button className="no-print fixed top-3 left-3 z-40 rounded-xl bg-primary p-2 text-primary-foreground lg:hidden" onClick={() => setBuka(true)} aria-label="Buka menu">
        <Menu className="size-4" />
      </button>
      <aside className="no-print sticky top-0 hidden h-screen w-72 shrink-0 overflow-y-auto border-r border-border bg-card lg:block">
        <Brand />
        {isi}
      </aside>
      {buka ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setBuka(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto border-r border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button onClick={() => setBuka(false)} className="rounded-lg p-1 text-slate-500 hover:bg-surface" aria-label="Tutup menu">
                <X className="size-5" />
              </button>
            </div>
            {isi}
          </aside>
        </div>
      ) : null}
    </>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-5 pt-6 pb-2">
      <div className="rounded-2xl bg-primary p-2 text-primary-foreground">
        <Leaf className="size-5" />
      </div>
      <div>
        <p className="text-base leading-tight font-extrabold tracking-tight">SI-LB3 Sumbar</p>
        <p className="text-[11px] leading-tight font-medium text-slate-500">limbah B3, beres bareng ♻️</p>
      </div>
    </div>
  );
}
