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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[34rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-2xl shadow-black/40 lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-10 lg:flex">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:32px_32px]" />
          <div className="pointer-events-none absolute -right-20 -bottom-20 size-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <div className="rounded-2xl bg-primary p-2.5 text-primary-foreground">
              <Leaf className="size-6" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">SI-LB3 Sumbar</span>
          </div>
          <div className="relative">
            <h1 className="text-4xl leading-tight font-extrabold tracking-tight">
              Kelola limbah B3
              <br />
              <span className="text-primary">tanpa drama.</span> ♻️
            </h1>
            <p className="mt-3 max-w-sm text-sm text-muted-foreground">Satu platform buat penghasil, pengelola, dan DLH Sumatera Barat — dari TPS sampai fasilitas penampungan.</p>
            <ul className="mt-6 space-y-2.5">
              {FITUR.map(({ Icon, teks }) => (
                <li key={teks} className="flex items-center gap-3 text-sm font-medium">
                  <span className="rounded-xl bg-primary-50 p-1.5 text-primary">
                    <Icon className="size-4" />
                  </span>
                  {teks}
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs text-muted-foreground">Teknik Industri · Universitas Andalas</p>
        </div>

        <div className="p-8 sm:p-12">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="rounded-xl bg-primary p-2 text-primary-foreground">
              <Leaf className="size-5" />
            </div>
            <span className="font-extrabold tracking-tight">SI-LB3 Sumbar</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Hai, selamat datang! 👋</h2>
          <p className="mt-1.5 mb-8 text-sm text-muted-foreground">Masuk pakai akun organisasimu buat lanjut.</p>
          <LoginForm next={next} />
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Belum punya akun?{" "}
            <Link href="/daftar" className="font-semibold text-primary hover:underline">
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
