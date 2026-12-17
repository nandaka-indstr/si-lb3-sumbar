import Link from "next/link";
import {
  ArrowRight,
  Atom,
  BadgeCheck,
  BatteryWarning,
  Biohazard,
  Bomb,
  ChevronDown,
  ClipboardList,
  Cpu,
  Droplets,
  FlaskConical,
  Flame,
  Gavel,
  HeartPulse,
  Leaf,
  Lightbulb,
  LogIn,
  MapPinned,
  Package,
  QrCode,
  Recycle,
  Search,
  ShieldCheck,
  Skull,
  Sprout,
  Truck,
  UserPlus,
  Warehouse,
} from "lucide-react";
import { getSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { BERANDA_PERAN } from "@/lib/session";
import { parseJsonArray } from "@/lib/domain/konstanta";
import { KATEGORI_LIMBAH, LABEL_KATEGORI, LABEL_KEGIATAN, sertifikasiAktif, type JenisKegiatan, type KategoriLimbah } from "@/lib/domain/sertifikasi";
import { Badge, Input, LinkButton, Select } from "@/components/ui";
import { tanggal } from "@/lib/format";
import { str } from "@/lib/utils";

export const metadata = { title: "Edukasi Limbah B3 & Pengelola Tersertifikasi" };

const KARAKTERISTIK = [
  { Icon: Bomb, nama: "Mudah meledak", ket: "Bisa meledak karena reaksi kimia, panas, atau tekanan.", warna: "from-orange-400 to-red-500" },
  { Icon: Flame, nama: "Mudah menyala", ket: "Gampang terbakar, mis. oli bekas, pelarut, kain majun berminyak.", warna: "from-amber-400 to-orange-500" },
  { Icon: Atom, nama: "Reaktif", ket: "Bereaksi hebat bila kena air, udara, atau bahan lain.", warna: "from-yellow-400 to-amber-500" },
  { Icon: Biohazard, nama: "Infeksius", ket: "Mengandung kuman penyakit, mis. jarum suntik bekas, perban berdarah.", warna: "from-pink-400 to-rose-500" },
  { Icon: Droplets, nama: "Korosif", ket: "Merusak kulit dan logam, mis. air aki, asam/basa kuat.", warna: "from-sky-400 to-indigo-500" },
  { Icon: Skull, nama: "Beracun", ket: "Berbahaya bila terhirup, tertelan, atau terserap kulit.", warna: "from-violet-400 to-purple-600" },
];

const JENIS = [
  { Icon: HeartPulse, nama: "Limbah medis/infeksius", contoh: "Jarum suntik, infus, perban dan kapas berdarah, sisa jaringan, obat kedaluwarsa dari rumah sakit, puskesmas, klinik." },
  { Icon: Droplets, nama: "Oli bekas", contoh: "Minyak pelumas bekas dari bengkel, kendaraan, genset, dan mesin pabrik, termasuk filter oli bekas." },
  { Icon: BatteryWarning, nama: "Aki & baterai (termasuk litium)", contoh: "Aki kendaraan, baterai HP/laptop, power bank. Baterai litium yang rusak atau tertusuk bisa terbakar." },
  { Icon: Lightbulb, nama: "Lampu TL", contoh: "Lampu neon/TL dan lampu hemat energi bekas yang mengandung merkuri; jangan dipecahkan." },
  { Icon: Cpu, nama: "Limbah elektronik", contoh: "HP, komputer, papan sirkuit, kabel, toner/cartridge bekas yang mengandung logam berat." },
  { Icon: FlaskConical, nama: "Sisa bahan kimia laboratorium", contoh: "Reagen kedaluwarsa, pelarut bekas, larutan asam/basa dari laboratorium sekolah, kampus, klinik." },
  { Icon: Package, nama: "Kemasan bekas B3", contoh: "Drum, jeriken, kaleng, dan botol bekas bahan kimia, pestisida, cat, atau oli." },
];

const PENANGANAN = [
  { Icon: Sprout, judul: "Kurangi", isi: "Pilih bahan yang lebih aman, pakai secukupnya, rawat mesin agar tidak bocor. Limbah yang tidak dihasilkan adalah limbah terbaik." },
  { Icon: ClipboardList, judul: "Pilah", isi: "Pisahkan limbah B3 dari sampah biasa dan pisahkan per jenis/karakteristik. Gunakan wadah tertutup yang diberi label dan simbol bahaya." },
  { Icon: Warehouse, judul: "Simpan sementara di TPS", isi: "Simpan di Tempat Penyimpanan Sementara (TPS) limbah B3 yang memenuhi persyaratan dan berizin, dan jangan melewati batas waktu simpan yang ditetapkan." },
  { Icon: Truck, judul: "Serahkan ke pengelola berizin", isi: "Serahkan ke pengangkut/pengelola berizin untuk diangkut lalu dimanfaatkan, diolah, atau ditimbun, lengkap dengan dokumen serah terima (manifes) dan catatan jumlahnya." },
];

const LANGKAH = [
  { Icon: Warehouse, judul: "Catat stok di TPS", isi: "Penghasil mencatat limbah; sistem menghitung batas simpan dan mengirim pengingat." },
  { Icon: Search, judul: "Pilih pengelola tersertifikasi", isi: "Hanya pengelola yang sertifikasinya diverifikasi DLH dan cocok dengan jenis limbah yang bisa dipilih." },
  { Icon: QrCode, judul: "Serah terima pakai QR", isi: "Limbah ditimbang, manifes digital disetujui, dan truk bisa dilacak di peta." },
  { Icon: ShieldCheck, judul: "Diverifikasi DLH", isi: "DLH mencocokkan data kedatangan dan mencatat pengelolaan akhir sampai tuntas." },
];

function Akordeon({ id, Icon, judul, children, buka }: { id: string; Icon: typeof Leaf; judul: string; children: React.ReactNode; buka?: boolean }) {
  return (
    <details id={id} open={buka} className="group scroll-mt-24 rounded-3xl border border-white/80 bg-white/80 shadow-[0_8px_30px_-12px_rgb(15_118_110/0.18)] backdrop-blur-sm">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
        <span className="rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 p-2.5 text-white shadow-md shadow-emerald-500/25">
          <Icon className="size-5" />
        </span>
        <span className="flex-1 text-lg font-bold">{judul}</span>
        <ChevronDown className="size-5 text-slate-400 transition group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-6 sm:px-6">{children}</div>
    </details>
  );
}

export default async function Beranda({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const sesi = await getSesi();
  const q = str(sp.q).trim().toLowerCase().slice(0, 80);
  const kategori = (KATEGORI_LIMBAH as readonly string[]).includes(str(sp.kategori)) ? (str(sp.kategori) as KategoriLimbah) : "";

  const now = new Date();
  const pengelola = await prisma.pengelola.findMany({
    where: { sertifikasi: { some: { status: "TERVERIFIKASI", berlakuSampai: { gte: now } } } },
    select: { id: true, nama: true, jenisKegiatan: true, wilayah: { select: { nama: true } }, sertifikasi: true },
    orderBy: { nama: "asc" },
  });
  const daftar = pengelola
    .map((p) => ({ ...p, aktif: sertifikasiAktif(p.sertifikasi, now) }))
    .map((p) => ({ ...p, kategori: [...new Set(p.aktif.flatMap((s) => parseJsonArray<KategoriLimbah>(s.kategoriLimbah)))] }))
    .filter((p) => p.aktif.length)
    .filter((p) => (q ? p.nama.toLowerCase().includes(q) || p.aktif.some((s) => s.nomor.toLowerCase().includes(q)) : true))
    .filter((p) => (kategori ? p.kategori.includes(kategori) : true));

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-violet-600 p-2 text-white shadow-lg shadow-teal-500/30">
              <Leaf className="size-5" />
            </span>
            <span className="font-extrabold tracking-tight">SI-LB3 Sumbar</span>
          </Link>
          <nav className="ml-6 hidden items-center gap-5 text-sm font-semibold text-slate-600 md:flex">
            <a href="#edukasi" className="hover:text-slate-900">Edukasi</a>
            <a href="#cara-kerja" className="hover:text-slate-900">Cara kerja</a>
            <a href="#pengelola" className="hover:text-slate-900">Pengelola tersertifikasi</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {sesi ? (
              <LinkButton href={BERANDA_PERAN[sesi.peran]} size="sm">
                Ke dasbor <ArrowRight />
              </LinkButton>
            ) : (
              <>
                <LinkButton href="/login" variant="outline" size="sm">
                  <LogIn /> Masuk
                </LinkButton>
                <LinkButton href="/daftar" size="sm">
                  <UserPlus /> Daftar
                </LinkButton>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-500 via-teal-600 to-violet-600 p-7 text-white shadow-2xl shadow-emerald-900/20 sm:p-12">
          <div className="pointer-events-none absolute -right-16 -bottom-20 size-72 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute top-8 right-10 size-28 rounded-full bg-lime-300/30" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <Recycle className="size-3.5" /> Sumatera Barat
            </span>
            <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
              Limbah B3 itu berbahaya. <span className="text-lime-200">Yuk, kelola dengan benar.</span>
            </h1>
            <p className="mt-4 text-white/90 sm:text-lg">
              Kenali apa itu limbah B3, cara menanganinya, dan temukan pengelola yang sertifikasinya sudah diverifikasi Dinas Lingkungan Hidup.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#edukasi" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-teal-700 shadow-lg transition hover:-translate-y-0.5">
                Pelajari limbah B3 <ArrowRight className="size-4" />
              </a>
              <a href="#pengelola" className="inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-6 text-sm font-bold ring-1 ring-white/40 transition hover:bg-white/25">
                <BadgeCheck className="size-4" /> Cari pengelola tersertifikasi
              </a>
            </div>
          </div>
        </section>

        {/* Edukasi */}
        <section id="edukasi" className="flex scroll-mt-24 flex-col gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Kenali limbah B3</h2>
            <p className="mt-1 text-muted-foreground">Klik tiap bagian untuk membuka penjelasannya.</p>
          </div>

          <Akordeon id="apa-itu" Icon={Biohazard} judul="Apa itu limbah B3?" buka>
            <p className="text-slate-700">
              <b>Limbah B3</b> (Bahan Berbahaya dan Beracun) adalah sisa suatu usaha atau kegiatan yang mengandung zat berbahaya. Karena sifat, kadar, atau jumlahnya, limbah ini bisa mencemari lingkungan dan
              membahayakan kesehatan manusia serta makhluk hidup lain. Limbah B3 dikenali dari enam karakteristik berikut:
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {KARAKTERISTIK.map(({ Icon, nama, ket, warna }) => (
                <div key={nama} className="flex gap-3 rounded-2xl border bg-white/70 p-4">
                  <span className={`h-fit rounded-xl bg-gradient-to-br ${warna} p-2 text-white`}>
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-bold">{nama}</p>
                    <p className="text-sm text-muted-foreground">{ket}</p>
                  </div>
                </div>
              ))}
            </div>
          </Akordeon>

          <Akordeon id="jenis" Icon={Package} judul="Jenis & contoh limbah B3 yang umum">
            <div className="grid gap-3 sm:grid-cols-2">
              {JENIS.map(({ Icon, nama, contoh }) => (
                <div key={nama} className="flex gap-3 rounded-2xl border bg-white/70 p-4">
                  <span className="h-fit rounded-xl bg-violet-100 p-2 text-violet-700">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-bold">{nama}</p>
                    <p className="text-sm text-muted-foreground">{contoh}</p>
                  </div>
                </div>
              ))}
            </div>
          </Akordeon>

          <Akordeon id="penanganan" Icon={Recycle} judul="Cara penanganan yang benar">
            <ol className="grid gap-3 sm:grid-cols-2">
              {PENANGANAN.map(({ Icon, judul, isi }, i) => (
                <li key={judul} className="flex gap-3 rounded-2xl border bg-white/70 p-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-bold">
                      {i + 1}. {judul}
                    </p>
                    <p className="text-sm text-muted-foreground">{isi}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <p className="font-bold">Berapa lama limbah B3 boleh disimpan?</p>
              <p className="mt-1">
                PP No. 22 Tahun 2021 menetapkan batas waktu penyimpanan yang berbeda menurut jumlah limbah yang dihasilkan per hari dan kategori bahayanya. Limbah infeksius dari fasilitas kesehatan punya batas yang
                lebih singkat, terutama bila tidak disimpan di pendingin. SI-LB3 Sumbar menghitung batas ini otomatis untuk setiap stok di TPS. Detail angka yang dipakai aplikasi bisa dilihat di menu Referensi Aturan setelah
                masuk.
              </p>
            </div>
          </Akordeon>

          <Akordeon id="bahaya" Icon={Gavel} judul="Kenapa tidak boleh dibuang sembarangan?">
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border bg-white/70 p-4">
                <p className="flex items-center gap-2 font-bold">
                  <HeartPulse className="size-5 text-rose-500" /> Kesehatan
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Bisa menularkan penyakit (jarum suntik bekas), menyebabkan keracunan logam berat seperti merkuri dan timbal, luka bakar kimia, dan gangguan kesehatan jangka panjang.</p>
              </div>
              <div className="rounded-2xl border bg-white/70 p-4">
                <p className="flex items-center gap-2 font-bold">
                  <Droplets className="size-5 text-sky-500" /> Lingkungan
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Mencemari tanah, air sumur, sungai, dan laut. Oli bekas yang dibuang ke saluran air menutupi permukaan air, dan baterai rusak di tempat sampah bisa memicu kebakaran.</p>
              </div>
              <div className="rounded-2xl border bg-white/70 p-4">
                <p className="flex items-center gap-2 font-bold">
                  <Gavel className="size-5 text-violet-500" /> Hukum
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  UU No. 32 Tahun 2009 mewajibkan setiap penghasil limbah B3 mengelola limbahnya dan melarang pembuangan (dumping) tanpa izin. Pelanggaran dapat dikenai sanksi administratif sampai pidana penjara dan denda.
                </p>
              </div>
            </div>
          </Akordeon>
        </section>

        {/* Cara kerja */}
        <section id="cara-kerja" className="scroll-mt-24">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Bagaimana SI-LB3 Sumbar membantu</h2>
          <p className="mt-1 text-muted-foreground">Satu alur dari TPS sampai limbah tuntas dikelola.</p>
          <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LANGKAH.map(({ Icon, judul, isi }, i) => (
              <li key={judul} className="relative rounded-3xl border border-white/80 bg-white/85 p-5 shadow-[0_8px_30px_-12px_rgb(15_118_110/0.18)]">
                <span className="absolute top-4 right-5 text-4xl font-extrabold text-slate-100">{i + 1}</span>
                <span className="relative inline-flex rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-violet-500 p-2.5 text-white">
                  <Icon className="size-5" />
                </span>
                <p className="relative mt-3 font-bold">{judul}</p>
                <p className="relative mt-1 text-sm text-muted-foreground">{isi}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Daftar pengelola tersertifikasi */}
        <section id="pengelola" className="scroll-mt-24">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Daftar Pengelola Tersertifikasi</h2>
          <p className="mt-1 text-muted-foreground">Hanya pengelola dengan sertifikasi yang sudah diverifikasi DLH dan masih berlaku.</p>
          <form method="get" action="/#pengelola" className="mt-5 flex flex-col gap-2 rounded-3xl border border-white/80 bg-white/80 p-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input name="q" defaultValue={str(sp.q)} placeholder="Cari nama pengelola atau nomor sertifikat…" className="pl-10" maxLength={80} aria-label="Cari pengelola" />
            </div>
            <Select name="kategori" defaultValue={kategori} className="sm:w-72" aria-label="Filter kategori limbah">
              <option value="">Semua kategori limbah</option>
              {KATEGORI_LIMBAH.map((k) => (
                <option key={k} value={k}>
                  {LABEL_KATEGORI[k]}
                </option>
              ))}
            </Select>
            <button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-5 text-sm font-semibold text-white shadow-md shadow-emerald-500/25">
              <Search className="size-4" /> Cari
            </button>
          </form>

          {!daftar.length ? (
            <div className="mt-4 rounded-3xl border-2 border-dashed border-slate-200 bg-white/50 p-8 text-center text-sm text-muted-foreground">Tidak ada pengelola tersertifikasi yang cocok dengan pencarian.</div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {daftar.map((p) => (
                <article key={p.id} className="flex flex-col gap-3 rounded-3xl border border-white/80 bg-white/85 p-5 shadow-[0_8px_30px_-12px_rgb(15_118_110/0.18)]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-lg font-bold">{p.nama}</p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPinned className="size-3.5" /> {p.wilayah.nama}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {p.aktif.some((s) => s.contoh) ? <Badge variant="orange">Data contoh</Badge> : null}
                      <Badge variant="green">
                        <BadgeCheck /> Tersertifikasi
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm">
                    <span className="font-semibold">Jenis kegiatan: </span>
                    {parseJsonArray<JenisKegiatan>(p.jenisKegiatan)
                      .map((k) => LABEL_KEGIATAN[k] ?? k)
                      .join(", ") || "-"}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {p.kategori.map((k) => (
                      <Badge key={k} variant={k === kategori ? "purple" : "blue"}>
                        {LABEL_KATEGORI[k]}
                      </Badge>
                    ))}
                  </div>
                  <ul className="flex flex-col gap-1.5 border-t pt-3 text-xs">
                    {p.aktif.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                        <span className="font-mono font-semibold">{s.nomor}</span>
                        <span className="text-muted-foreground">
                          {LABEL_KEGIATAN[s.jenisKegiatan as JenisKegiatan] ?? s.jenisKegiatan} · berlaku s/d {tanggal(s.berlakuSampai)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Data bertanda &quot;Data contoh&quot; adalah data fiktif untuk demonstrasi, bukan perusahaan atau nomor izin sungguhan.</p>
        </section>

        {/* Ajakan */}
        <section className="flex flex-col items-center gap-4 rounded-[2rem] border border-white/80 bg-white/80 p-8 text-center shadow-[0_8px_30px_-12px_rgb(15_118_110/0.18)]">
          <h2 className="text-2xl font-extrabold tracking-tight">Siap mulai mengelola limbah B3 dengan rapi?</h2>
          <p className="max-w-xl text-muted-foreground">Daftar sebagai penghasil limbah untuk mencari pengangkut, atau sebagai pengelola untuk menerima permintaan penjemputan.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <LinkButton href="/daftar?sebagai=penghasil" size="lg">
              <UserPlus /> Daftar sebagai penghasil
            </LinkButton>
            <LinkButton href="/daftar?sebagai=pengelola" variant="outline" size="lg">
              <Truck /> Daftar sebagai pengelola
            </LinkButton>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/70 bg-white/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <p>
            <b>Rujukan regulasi:</b> UU No. 32 Tahun 2009 tentang Perlindungan dan Pengelolaan Lingkungan Hidup; PP No. 22 Tahun 2021 tentang Penyelenggaraan Perlindungan dan Pengelolaan Lingkungan Hidup; Permen LHK
            No. P.56 Tahun 2015 tentang pengelolaan limbah B3 dari fasilitas pelayanan kesehatan. Ringkasan di halaman ini bersifat edukatif dan tidak menggantikan teks resmi peraturan.
          </p>
          <p>SI-LB3 Sumbar · Prototipe tugas kuliah Teknik Industri, Universitas Andalas · Nama organisasi dan orang dalam data contoh bersifat fiktif.</p>
        </div>
      </footer>
    </div>
  );
}
