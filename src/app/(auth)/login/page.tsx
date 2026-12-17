import { Leaf, MapPinned, QrCode, Recycle, Truck } from "lucide-react";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Masuk" };

const FITUR = [
  { Icon: Truck, teks: "Jemput limbah B3 tinggal klik" },
  { Icon: QrCode, teks: "Serah terima pakai QR, anti ribet" },
  { Icon: MapPinned, teks: "Lacak truk secara real-time" },
  { Icon: Recycle, teks: "Pantau sampai limbah tuntas dikelola" },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4fbf8] px-4 py-10">
      {/* blob dekoratif */}
      <div className="pointer-events-none absolute -top-32 -left-32 size-[28rem] rounded-full bg-emerald-300/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-32 size-[30rem] rounded-full bg-violet-300/40 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 left-1/2 size-72 rounded-full bg-amber-200/40 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/70 shadow-2xl shadow-emerald-900/10 backdrop-blur-xl lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-600 to-violet-600 p-10 text-white lg:flex">
          <div className="absolute -right-16 -bottom-16 size-64 rounded-full bg-white/10" />
          <div className="absolute top-10 -right-10 size-32 rounded-full bg-lime-300/30" />
          <div className="relative flex items-center gap-3">
            <div className="rounded-2xl bg-white/20 p-2.5 backdrop-blur">
              <Leaf className="size-6" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">SI-LB3 Sumbar</span>
          </div>
          <div className="relative">
            <h1 className="text-4xl leading-tight font-extrabold tracking-tight">
              Kelola limbah B3
              <br />
              <span className="text-lime-200">tanpa drama.</span> ♻️
            </h1>
            <p className="mt-3 max-w-sm text-sm text-white/85">Satu platform buat penghasil, pengelola, dan DLH Sumatera Barat — dari TPS sampai fasilitas penampungan.</p>
            <ul className="mt-6 space-y-2.5">
              {FITUR.map(({ Icon, teks }) => (
                <li key={teks} className="flex items-center gap-3 text-sm font-medium">
                  <span className="rounded-xl bg-white/20 p-1.5">
                    <Icon className="size-4" />
                  </span>
                  {teks}
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs text-white/70">Teknik Industri · Universitas Andalas</p>
        </div>

        <div className="p-8 sm:p-12">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="rounded-xl bg-gradient-to-br from-emerald-500 to-violet-600 p-2 text-white">
              <Leaf className="size-5" />
            </div>
            <span className="font-extrabold tracking-tight">SI-LB3 Sumbar</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Hai, selamat datang! 👋</h2>
          <p className="mt-1.5 mb-8 text-sm text-muted-foreground">Masuk pakai akun organisasimu buat lanjut.</p>
          <LoginForm next={next} />
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Belum punya akun?{" "}
            <Link href="/daftar" className="font-semibold text-teal-700 hover:underline">
              Daftar di sini
            </Link>
          </p>
          <p className="mt-2 text-center text-sm">
            <Link href="/" className="text-slate-500 hover:text-slate-800 hover:underline">
              ← Kembali ke beranda
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
