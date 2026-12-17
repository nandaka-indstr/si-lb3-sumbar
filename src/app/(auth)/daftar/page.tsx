import Link from "next/link";
import { ArrowLeft, Leaf } from "lucide-react";
import { prisma } from "@/lib/db";
import { DaftarForm } from "./DaftarForm";

export const metadata = { title: "Daftar Akun" };
export const dynamic = "force-dynamic";

export default async function DaftarPage({ searchParams }: { searchParams: Promise<{ sebagai?: string }> }) {
  const { sebagai } = await searchParams;
  const wilayah = await prisma.wilayah.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true, lat: true, lng: true } });
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f4fbf8] px-4 py-8 sm:py-12">
      <div className="pointer-events-none absolute -top-32 -left-32 size-[28rem] rounded-full bg-emerald-300/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-1/2 size-[30rem] rounded-full bg-violet-300/30 blur-3xl" />
      <div className="relative mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-violet-600 p-2 text-white shadow-lg shadow-teal-500/30">
              <Leaf className="size-5" />
            </span>
            <span className="font-extrabold tracking-tight">SI-LB3 Sumbar</span>
          </Link>
          <Link href="/" className="flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
            <ArrowLeft className="size-4" /> Beranda
          </Link>
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Buat akun baru ✨</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Pilih jenis akun, lengkapi data, lalu tandai lokasi Anda di peta.</p>
        </div>
        <DaftarForm wilayah={wilayah} awal={sebagai === "pengelola" ? "PENGELOLA" : sebagai === "penghasil" ? "PENGHASIL" : undefined} />
      </div>
    </div>
  );
}
