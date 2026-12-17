import Link from "next/link";
import { Bell, FlaskConical, LogOut } from "lucide-react";
import { getProfilHeader, wajibSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LABEL_PERAN } from "@/lib/domain/konstanta";
import { NAV } from "@/components/layout/nav";
import { Sidebar } from "@/components/layout/Sidebar";
import { TickPoller } from "@/components/layout/TickPoller";
import { logoutAction } from "@/app/actions/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const sesi = await wajibSesi();
  const [profil, belumDibaca] = await Promise.all([getProfilHeader(sesi), prisma.notifikasi.count({ where: { userId: sesi.userId, dibaca: false } })]);
  return (
    <div className="flex min-h-screen">
      <Sidebar nav={NAV[sesi.peran]} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-white/70 bg-white/60 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 pr-4 pl-16 lg:pl-8">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-100 to-pink-100 px-3 py-1 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200" title="Seluruh data pada aplikasi ini fiktif">
              <FlaskConical className="size-3.5" /> PROTOTIPE — DATA DUMMY
            </span>
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <Link href="/notifikasi" className="relative rounded-2xl bg-white/80 p-2.5 ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md" aria-label={`Notifikasi, ${belumDibaca} belum dibaca`}>
                <Bell className="size-5 text-slate-700" />
                {belumDibaca > 0 ? (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-pink-500 px-1 text-[10px] font-bold text-white shadow ring-2 ring-white">
                    {belumDibaca > 99 ? "99+" : belumDibaca}
                  </span>
                ) : null}
              </Link>
              <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-white/80 py-1.5 pr-3 pl-1.5 ring-1 ring-border">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-violet-500 text-xs font-extrabold text-white">
                  {sesi.nama
                    .split(" ")
                    .map((s) => s[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-56 truncate text-sm leading-tight font-bold">{profil.organisasi}</p>
                  <p className="max-w-56 truncate text-xs leading-tight text-muted-foreground">
                    {sesi.nama} · {LABEL_PERAN[sesi.peran]}
                  </p>
                </div>
              </div>
              <form action={logoutAction}>
                <button className="flex items-center gap-1.5 rounded-2xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600" title="Keluar">
                  <LogOut className="size-4" />
                  <span className="hidden md:inline">Keluar</span>
                </button>
              </form>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">{children}</main>
        <footer className="no-print px-6 py-4 text-center text-xs text-muted-foreground">
          Dibuat dengan 💚 untuk lingkungan Sumbar · Teknik Industri Universitas Andalas · nama organisasi & orang bersifat fiktif
        </footer>
      </div>
      <TickPoller />
    </div>
  );
}
