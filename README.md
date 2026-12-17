# SI-LB3 Sumbar — Prototipe

**Sistem Informasi Pengelolaan dan Pengangkutan Limbah B3 Terintegrasi (Sumatera Barat)**
Prototipe tugas kuliah Teknik Industri, Universitas Andalas. Bisa dijalankan di `localhost` maupun online (Vercel + Neon).

**Versi online:** https://si-lb3-sumbar.vercel.app

> **PROTOTIPE — DATA DUMMY.** Lokasi & wilayah nyata, tetapi seluruh nama perusahaan, rumah sakit, pengelola, dan orang **fiktif**. Tarif adalah **angka ilustratif, bukan harga pasar**.

Stack: Next.js 16 (App Router) + TypeScript · Tailwind CSS 4 + komponen bergaya shadcn/ui · Prisma 6 + PostgreSQL (Neon) · Leaflet/react-leaflet (tile OpenStreetMap) · Recharts (termasuk Sankey) · `qrcode` + `html5-qrcode` · JWT (`jose`) di cookie httpOnly + `bcryptjs` · `zod` · `@faker-js/faker` (id_ID, seed tetap) · `vitest`.

---

## 1. Menjalankan, deploy ulang, dan variabel lingkungan

Database memakai **PostgreSQL (Neon)**, baik untuk versi online maupun lokal. Untuk lokal, paling mudah memakai *branch* Neon terpisah (mis. `dev`) supaya data online tidak ikut berubah.

### a. Menjalankan di komputer sendiri

Prasyarat: Node.js LTS ≥ 20 dan sebuah database Postgres (branch Neon atau Postgres lokal).

```powershell
cd D:\proyek\si-lb3-sumbar
npm.cmd install                 # juga menjalankan prisma generate
copy .env.example .env          # lalu isi DATABASE_URL, DIRECT_URL, AUTH_SECRET, QR_SECRET
npm.cmd run db:deploy           # buat tabel (prisma migrate deploy)
npm.cmd run db:seed             # isi data contoh (lihat catatan seed di bawah)
npm.cmd run dev                 # buka http://localhost:3000
```

> PowerShell memblokir `npm.ps1`, jadi pakai `npm.cmd` / `npx.cmd`. File `.npmrc` mengarahkan cache npm ke `D:\npm-cache` (drive C: penuh); hapus baris itu bila tidak perlu.

### b. Deploy ulang (Vercel)

Proyek Vercel terhubung ke repo GitHub. Setiap `git push` ke branch `main` otomatis di-deploy ulang. Vercel menjalankan script `vercel-build`:
`prisma generate && prisma migrate deploy && next build`, jadi perubahan skema (folder `prisma/migrations`) ikut diterapkan ke database Neon.

```powershell
git add -A
git commit -m "pesan perubahan"
git push
```

### c. Mengisi ulang / reset data demo di database online

Seed **menghapus seluruh data** (termasuk akun yang didaftarkan lewat web) lalu mengisi data contoh. Untuk database online seed menolak berjalan kecuali diberi konfirmasi dan kata sandi demo yang kuat:

```powershell
$env:DATABASE_URL="<URL Neon pooled>"; $env:SEED_KONFIRMASI="hapus-semua"; $env:SEED_PASSWORD="<kata sandi demo>"; npm.cmd run db:seed
```

Data seed dibuat relatif terhadap waktu seed dijalankan; jalankan ulang sesaat sebelum presentasi supaya stok "hampir lewat batas", truk "dalam perjalanan", dll. tetap aktual.

### d. Variabel lingkungan

| Nama | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | URL Postgres. Di Neon pakai koneksi **pooled** (host berisi `-pooler`). |
| `DIRECT_URL` | ya | URL Postgres **langsung** (host tanpa `-pooler`), dipakai untuk migrasi. |
| `AUTH_SECRET` | ya | String acak ≥ 32 karakter untuk menandatangani sesi. Aplikasi menolak berjalan di production tanpa ini. |
| `QR_SECRET` | ya | String acak ≥ 32 karakter (berbeda) untuk token QR serah terima. |
| `APP_URL` | ya | Alamat publik, mis. `https://si-lb3-sumbar.vercel.app` (dipakai di QR code). |
| `SIMULASI_KECEPATAN` | tidak | Percepatan simulasi GPS, default `20`. |
| `SEED_PASSWORD`, `SEED_KONFIRMASI` | hanya saat seed | Lihat bagian c. Tidak perlu diisi di Vercel. |

Contoh lengkap ada di `.env.example`. File `.env` tidak pernah di-commit.

| Script | Fungsi |
|---|---|
| `npm run dev` | Jalankan app di http://localhost:3000 |
| `npm run db:deploy` | Terapkan migrasi ke database |
| `npm run db:seed` | Kosongkan database lalu isi data contoh |
| `npm test` / `npm run lint` / `npm run build` | Unit test, lint, build produksi |

---

## 2. Akun semua aktor

Masuk lewat halaman `/login` dengan mengetik **email** dan **password** di bawah ini. Di lokal **semua akun memakai password `demo123`**. Di versi online password demo diatur lewat `SEED_PASSWORD` saat seed (lihat bagian 1c) dan diberikan terpisah kepada penguji.

Akun penghasil dan pengelola baru juga bisa dibuat sendiri lewat **Daftar** (`/daftar`). Pengelola baru wajib mengisi minimal satu sertifikasi; perusahaannya baru muncul di pencarian penghasil dan di daftar publik setelah DLH memverifikasi sertifikasi itu (menu **Verifikasi Sertifikasi**).

### Akun utama (dipakai di skenario demo)

| Aktor | Email (username) | Password | Organisasi (fiktif) |
|---|---|---|---|
| Penghasil – industri | `industri@silb3.test` | `demo123` | PT Karet Andalas Jaya (Kota Padang) |
| Penghasil – rumah sakit | `rs@silb3.test` | `demo123` | RSU Bunda Minang (Kota Bukittinggi) |
| Pengelola (pengangkut) | `pengelola@silb3.test` | `demo123` | CV Angkut Limbah Ranah Minang (Kota Padang) |
| DLH (pengawas & penampung) | `dlh@silb3.test` | `demo123` | Dinas Lingkungan Hidup Provinsi Sumatera Barat |

### Akun lain (password semua `demo123`)

| Email | Aktor | Organisasi |
|---|---|---|
| `dlh.solok@silb3.test` | DLH | DLH Provinsi Sumatera Barat |
| `semen@silb3.test` | Penghasil | PT Semen Batu Kapur Nusantara (Kota Padang) |
| `sawitpasaman@silb3.test` | Penghasil | PT Sawit Pasaman Makmur (Kab. Pasaman Barat) |
| `talamau@silb3.test` | Penghasil | PT Agro Talamau Lestari (Kab. Pasaman Barat) |
| `sawitbatanghari@silb3.test` | Penghasil | PT Sawit Batanghari Sejahtera (Kab. Dharmasraya) |
| `agamsawit@silb3.test` | Penghasil | PT Agam Sawit Mandiri (Kab. Agam) |
| `sawitsolsel@silb3.test` | Penghasil | PT Sawit Ranah Solsel (Kab. Solok Selatan) |
| `batubara@silb3.test` | Penghasil | PT Batubara Kandi Energi (Kota Sawahlunto) |
| `bengkelsiteba@silb3.test` | Penghasil | CV Bengkel Siteba Motor (Kota Padang) |
| `ngaraimotor@silb3.test` | Penghasil | PT Ngarai Motor Utama (Kota Bukittinggi) |
| `percetakan@silb3.test` | Penghasil | CV Percetakan Pagi Cerah (Kota Padang) |
| `minuman@silb3.test` | Penghasil | PT Minuman Segar Lubuk Alung (Kab. Padang Pariaman) |
| `galamai@silb3.test` | Penghasil | PT Pangan Galamai Payakumbuh — *jarang setor* |
| `hotel@silb3.test` | Penghasil | Hotel Puncak Ngarai Indah (Bukittinggi) — *tidak pernah setor* |
| `logistik@silb3.test` | Penghasil | PT Dermaga Bahari Logistik (Kota Padang) |
| `kayu@silb3.test` | Penghasil | PT Kayu Olahan Talang Jaya (Kab. Solok) — *tidak pernah setor* |
| `cahayabundo@silb3.test` | Penghasil | RS Cahaya Bundo (Kota Padang) |
| `kasihranah@silb3.test` | Penghasil | RSIA Kasih Ranah (Kota Padang) |
| `pelita@silb3.test` | Penghasil | RS Pelita Batang Arau (Kota Padang) |
| `lembahharau@silb3.test` | Penghasil | RS Sehat Lembah Harau (Kota Payakumbuh) |
| `medikakubung@silb3.test` | Penghasil | RS Medika Kubung (Kota Solok) |
| `gandoriah@silb3.test` | Penghasil | RS Pesisir Gandoriah (Kota Pariaman) |
| `baktimandeh@silb3.test` | Penghasil | RS Bakti Mandeh (Kab. Pesisir Selatan) — *jarang setor* |
| `binalimbah@silb3.test` | Pengelola | PT Bina Limbah Andalas (Kota Padang) |
| `sinarpiaman@silb3.test` | Pengelola | PT Sinar Limbah Piaman (Kab. Padang Pariaman) |
| `ngarai@silb3.test` | Pengelola | CV Ngarai Enviro Transport (Kota Bukittinggi) |
| `solokhijau@silb3.test` | Pengelola | PT Solok Hijau Lestari (Kota Solok) |
| `dharmas@silb3.test` | Pengelola | CV Dharmas Limbah Mandiri (Kab. Dharmasraya) |

---

## 3. Alur sistem

### Gambaran besar

```
Penghasil (TPS limbah) ──dijemput & diangkut──▶ Pengelola (armada) ──diserahkan──▶ Fasilitas Penampungan DLH
     QR serah terima #1 (penjemputan)                          QR serah terima #2 (penerimaan + verifikasi)
```

Status permintaan:
`DIAJUKAN → DITERIMA → DIJADWALKAN → DIJEMPUT → DALAM_PERJALANAN → TIBA_DI_FASILITAS → DIVERIFIKASI → SELESAI`
(cabang: `DITOLAK` oleh pengelola, `DIBATALKAN` oleh penghasil sebelum dijadwalkan, `TIDAK_SESUAI` oleh DLH).

Status manifes (Dokumen Pengangkutan):
`DRAFT → MENUNGGU_PERSETUJUAN_PENGIRIM → DISETUJUI_PENGIRIM → DITERIMA_PENERIMA / DITOLAK_PENERIMA`.

### Alur per aktor

**1. Penghasil (industri / rumah sakit)**
1. **Stok TPS** — catat limbah yang dihasilkan (jenis, berat, kemasan, tanggal, timbulan harian, pakai pendingin atau tidak). Batas simpan dihitung otomatis dan muncul sebagai hitung mundur berwarna.
2. **Cari Pengelola** — pilih jenis limbah → sistem menyaring pengelola berizin dan mengurutkannya dengan metode SAW (bobot bisa digeser). Cek *kartu kinerja* tiap pengelola.
3. **Ajukan Penjemputan** — pilih item stok + tanggal → *Bandingkan biaya* → pilih pengelola → ajukan. Bisa dibatalkan selama belum dijadwalkan.
4. Saat truk datang, buka **detail permintaan** → tunjukkan **QR** ke petugas pengelola.
5. Setelah limbah ditimbang, **setujui manifes**.
6. **Lacak** truk di peta sampai tiba di fasilitas DLH.
7. Lihat hasil verifikasi DLH, status akhir pengelolaan, biaya, dan ekspor CSV di **Riwayat & Tracking**.

**2. Pengelola (pengangkut)**
1. **Order Masuk** — terima (manifes DRAFT otomatis dibuat) atau tolak dengan alasan.
2. **Detail order → Jadwalkan** — pilih tanggal, kendaraan, pengemudi, petugas (atau klik *Saran otomatis*). Sistem memvalidasi kapasitas, izin angkut, jenis limbah, dokumen kompetensi, dan double-booking.
3. **Optimasi Rute** — hitung rute terpendek per kendaraan untuk satu tanggal → *Terapkan rute* (urutan & ETA tersimpan).
4. **Scan QR** di lokasi penghasil → isi berat timbang, jumlah & kondisi kemasan (foto opsional) → status `DIJEMPUT`.
5. Setelah penghasil menyetujui manifes → **Mulai perjalanan**; pengemudi menunjukkan **QR #2** ke petugas DLH.
6. Pantau **Lokasi Armada**, **Jadwal**, **Kapasitas & Kinerja**; kelola **Pengemudi & Petugas**, **Kendaraan**, dan **Tarif Layanan**.

**3. DLH (penampung & pengawas)**
1. Notifikasi *kendaraan tiba* → **Scan QR Penerimaan** → sistem mencocokkan data pengangkutan → isi berat & kondisi saat diterima.
2. **Verifikasi** — bandingkan permintaan vs manifes vs aktual → hasil `SESUAI` / `SESUAI_DENGAN_CATATAN` / `TIDAK_SESUAI` (toleransi berat ±5%, 5–10% = catatan, > 10% = tidak sesuai).
3. **Pencatatan Pengelolaan** — catat proses tiap batch (insinerasi, stabilisasi, dll.), tanggal, residu, unggah bukti; batch selesai mengurangi kapasitas terpakai.
4. Pantau **Kapasitas Fasilitas**, **Peta Aliran Limbah** (+ Sankey), **Deteksi Kepatuhan** (kirim pengingat ke penghasil), dan **Data Agregat** (+ CSV).

Semua aktor menerima **notifikasi** (lonceng di kanan atas) untuk jadwal, keterlambatan, ketidaksesuaian data, status dokumen, batas simpan, dan lainnya.

---

## 4. Skenario demo (ringkas)

1. Masuk sebagai **industri** (`industri@silb3.test` / `demo123`) → dasbor: stok A102d lewat batas & B105d sisa ±3 hari (merah) + notifikasi batas simpan.
2. **Stok TPS** → tambah stok baru → batas simpan dihitung otomatis (pratinjau tampil sebelum simpan).
3. **Cari Pengelola** → centang B105d + B110d → hasil terfilter & berperingkat SAW; geser slider bobot → peringkat berubah.
4. **Ajukan Penjemputan** → pilih stok oli (B105d) + majun (B110d) → *Bandingkan biaya* → pilih **CV Angkut Limbah Ranah Minang** → status `DIAJUKAN`.
5. Masuk sebagai **pengelola** (`pengelola@silb3.test` / `demo123`) → notifikasi permintaan baru → *Terima* (manifes `DRAFT`) → *Saran otomatis* → *Simpan jadwal* → **Optimasi Rute** tanggal tsb → *Terapkan rute*.
6. Penghasil membuka detail permintaan → QR tampil (salin token di bawah QR). Pengelola → **Scan QR** (kamera atau token manual) → isi berat aktual +7% → notifikasi ketidaksesuaian ke kedua pihak → penghasil *Setujui manifes* → pengelola *Mulai perjalanan* (opsional centang "skenario terlambat").
7. Penghasil membuka detail permintaan → truk bergerak di peta (refresh 5 detik); dalam beberapa menit status otomatis `TIBA_DI_FASILITAS`.
8. Masuk sebagai **DLH** (`dlh@silb3.test` / `demo123`) → notifikasi kendaraan tiba → **Scan QR #2** (token juga tercantum di daftar "Kendaraan tiba") → **Verifikasi** → `SESUAI_DENGAN_CATATAN` → **Pencatatan Pengelolaan**: batch → insinerasi + unggah bukti → kapasitas fasilitas ter-update.
9. DLH → **Peta Aliran** (+ Sankey), **Deteksi Kepatuhan** (4 penghasil berisiko tinggi), **Data Agregat** → transaksi baru ikut terhitung.
10. Ulangi verifikasi dengan selisih berat 15% (mis. order `TIBA_DI_FASILITAS` dari seed) → `TIDAK_SESUAI` → notifikasi ke penghasil & pengelola.
11. Masuk sebagai **RS** (`rs@silb3.test` / `demo123`) → item A337-1 tanpa pendingin sisa < 24 jam + pengingatnya muncul.

Skenario 1–11 telah dijalankan end-to-end di browser saat pengembangan (lihat bagian Catatan pengujian).

---

## 5. Tabel traceability

| Kode | Fitur (dokumen rancangan) | Halaman / route | Status |
|---|---|---|---|
| P1 | Pencarian & pencocokan pengelola (SAW, peta, kartu kinerja) | `/penghasil/cari`, `/penghasil/pengelola/[id]` | Selesai |
| P2 | Permintaan penjemputan & perbandingan biaya | `/penghasil/permintaan/baru` | Selesai |
| P3 | Riwayat limbah yang disetor (filter, detail, ringkasan, CSV) | `/penghasil/permintaan`, `/penghasil/permintaan/[id]`, `/api/penghasil/riwayat.csv` | Selesai |
| P4 | Pengingat batas waktu penyimpanan (stok TPS) | `/penghasil/stok`, widget di `/penghasil` | Selesai |
| P5 | Tracking limbah (peta, ETA, timeline) | `/penghasil/permintaan/[id]`, `/api/tracking/[id]` | Selesai |
| P6 | Notifikasi | lonceng header, `/notifikasi` | Selesai |
| K1 | Manajemen order & optimasi rute | `/pengelola/order`, `/pengelola/order/[id]`, `/pengelola/rute` | Selesai |
| K2 | Konfirmasi serah terima dengan QR (scan #1) | `/pengelola/scan`, `/scan/[token]` | Selesai |
| K3 | Dasbor kapasitas & kinerja | `/pengelola/kinerja` (+ kartu kinerja di P1) | Selesai |
| K4 | Pengelolaan jadwal penjemputan | `/pengelola/jadwal`, form penugasan di `/pengelola/order/[id]` | Selesai |
| K5 | Lokasi kendaraan via GPS (simulasi) | `/pengelola/armada`, `/api/armada` | Selesai |
| K6 | Data pengemudi & petugas (+ kendaraan, tarif) | `/pengelola/personel`, `/pengelola/personel/[id]`, `/pengelola/kendaraan`, `/pengelola/tarif` | Selesai |
| D1 | Peta aliran limbah + Sankey | `/dlh/peta` | Selesai |
| D2 | Deteksi industri jarang/tidak pernah setor | `/dlh/kepatuhan`, `/dlh/kepatuhan/[id]` | Selesai |
| D3 | Data agregat timbulan (+ CSV) | `/dlh/agregat`, `/api/dlh/agregat.csv` | Selesai |
| D4 | Verifikasi kesesuaian limbah yang datang | `/dlh/verifikasi`, `/dlh/verifikasi/[id]` | Selesai |
| D5 | QR transaksi (scan #2) | `/dlh/scan`, `/scan/[token]` | Selesai |
| D6 | Pemantauan kapasitas penyimpanan fasilitas | `/dlh/kapasitas` | Selesai |
| D7 | Pencatatan bukti & dokumen kegiatan pengelolaan | `/dlh/batch`, `/dlh/batch/[id]` | Selesai |
| — | Manifes print-friendly | `/manifes/[id]/cetak` | Selesai |
| — | Referensi aturan | `/referensi-aturan` | Selesai |

Logika bisnis (fungsi murni, ter-unit-test) ada di `src/lib/domain/`: `biaya.ts`, `masaSimpan.ts`, `saw.ts`, `rute.ts`, `verifikasi.ts`, `kepatuhan.ts`, `simulasiGps.ts`, `notifikasi.ts`, `kapasitas.ts`, `statusPermintaan.ts`, `qrToken.ts`. Nilai regulasi di `src/config/regulasi.ts`.

---

## 6. Asumsi

- **Status enum** disimpan sebagai `String` (bukan enum native) dan **array** (karakteristik, jenis limbah diizinkan, riwayat manifes, rute) sebagai JSON string, supaya skema portabel ke MySQL/PostgreSQL. Validasi nilai dilakukan di aplikasi (zod + fungsi domain).
- **Setoran** untuk deteksi kepatuhan = permintaan berstatus `SELESAI` **atau** `DIVERIFIKASI` (limbah sudah diterima DLH, pengelolaan akhir masih berjalan).
- **Batas simpan profil timbulan** (untuk aturan "jarang setor"): timbulan harian = estimasi kg/bulan ÷ 30; limbah infeksius RS diasumsikan disimpan di pendingin (90 hari).
- **Verifikasi**: selisih berat dihitung terhadap data permintaan **dan** manifes (timbang serah terima #1); yang terbesar dipakai. Kemasan rusak/label tidak lengkap/jumlah kemasan berbeda → minimal `SESUAI_DENGAN_CATATAN`; karakteristik tidak sesuai → `TIDAK_SESUAI`.
- **Permintaan `SELESAI`** setelah seluruh batch pengelolaannya `SELESAI` (dicatat di D7). Order `TIDAK_SESUAI` ditahan; tindak lanjut di luar cakupan prototipe.
- **Fasilitas tujuan** = fasilitas DLH terdekat dari lokasi penghasil (garis lurus); batch masuk ke area sesuai kelompok limbah (infeksius / cair: B105d, B323-5, B337-2 / padat: lainnya).
- **Ketepatan waktu jemput**: tepat bila dijemput ≤ ETA + 30 menit dan tidak melewati tanggal jadwal.
- **Saran otomatis penugasan**: utamakan kendaraan yang sudah beroperasi pada hari itu dan sisa kapasitas paling pas; personel layak (dokumen berlaku) tanpa double-booking dengan beban paling sedikit.
- **Optimasi rute**: order `DIJADWALKAN` tetap di kendaraannya; order `DITERIMA` dialokasikan (sweep) lalu dijadwalkan otomatis saat "Terapkan rute". Pembanding "urutan awal" = urutan kode permintaan pada kendaraan yang sama. Mulai operasi 08.00 WIB.
- **Pengingat batas simpan**: hanya label pengingat terakhir yang jatuh tempo yang dikirim (mis. item yang sudah H-3 tidak lagi dikirimi H-30/H-7) agar tidak membanjiri notifikasi; idempoten via `kunciUnik`.
- **Notifikasi kapasitas ≥ 95%** dikirim maksimal sekali per area per hari.
- **Pemeriksaan berbasis waktu** (`/api/tick`) dipanggil client tiap 60 detik dan saat login; ada throttle 20 detik untuk pemeriksaan berat (sinkronisasi GPS selalu jalan).
- **Upload** dilakukan lewat server action/route handler ke folder `./uploads` (PDF/JPG/PNG, ≤ 5 MB) dan disajikan via `/api/files/[nama]` (hanya untuk pengguna yang login).
- Komponen UI ditulis dengan pola **shadcn/ui** (Tailwind + `class-variance-authority` + `cn`), tanpa menjalankan CLI shadcn.
- Pemindai webcam memerlukan izin kamera; di localhost (secure context) berfungsi. Input token manual selalu tersedia.

## 7. Batasan prototipe

- **GPS disimulasikan**: posisi dihitung lazy dari waktu berangkat × `SIMULASI_KECEPATAN`, diinterpolasi sepanjang polyline buatan (bukan rute jalan). Skenario terlambat = durasi × 1,5.
- **Jarak** = garis lurus (haversine) × 1,3, bukan rute jalan sebenarnya; kecepatan rata-rata 40 km/jam, waktu muat 20 menit/titik.
- **Data dan tarif dummy**; angka tarif ilustratif, bukan harga pasar.
- **Nilai regulasi dapat dikonfigurasi** di `src/config/regulasi.ts` dan tidak menggantikan teks resmi PP 22/2021 / Permen LHK P.56/2015.
- Tidak ada background job: notifikasi berbasis waktu hanya diperiksa ketika ada klien yang membuka aplikasi.
- Satu perjalanan = satu order (struktur data sudah mendukung banyak order per perjalanan).
- Autentikasi sederhana (JWT 12 jam), tanpa reset password / manajemen pengguna.

## 8. Keamanan versi online

- Kata sandi di-hash dengan bcrypt; sesi berupa JWT di cookie `httpOnly`, `SameSite=Lax`, dan `Secure` di production.
- Semua input divalidasi di server (zod); email unik; setiap peran hanya bisa membuka halamannya sendiri (`src/proxy.ts` + pemeriksaan di setiap aksi).
- Batas percobaan: 5 kali gagal masuk per email / 30 per IP dalam 15 menit; 5 pendaftaran per IP per jam.
- Berkas unggahan (maks. 2 MB, PDF/JPG/PNG/WebP) dicek isinya, disimpan di database, dan hanya bisa dibuka pengguna yang sudah masuk.
- Akun DLH tidak bisa didaftarkan lewat web; hanya dibuat lewat seed.

---

## Struktur folder

```
prisma/              schema.prisma, migrations/, seed.ts, seed-data.ts
src/config/          regulasi.ts (batas simpan, toleransi, ambang kapasitas, dll.)
src/lib/domain/      fungsi murni + domain.test.ts
src/lib/server/      akses DB: notifikasi, pemeriksaan (tick), perjalanan (GPS), rute, kinerja, dll.
src/app/(auth)/      login, daftar
src/app/page.tsx     halaman utama edukasi + daftar pengelola tersertifikasi
src/app/(app)/       penghasil/, pengelola/, dlh/, notifikasi/, referensi-aturan/, scan/[token]
src/app/api/         tick, tracking, armada, files, ekspor CSV, notifikasi
src/app/manifes/     halaman cetak manifes
src/components/      ui/, map/, charts/, qr/, permintaan/, layout/
```

## Rencana & fase pengerjaan

1. **Fondasi** — Next.js + Prisma/SQLite, skema, seed lengkap, auth JWT + proxy peran, layout & sidebar, banner prototipe, infrastruktur notifikasi (`/notifikasi`, lonceng, `/api/tick`), `/referensi-aturan`.
2. **Penghasil** — P4 → P1 → P2 → P3 (+ notifikasi).
3. **Pengelola** — K6 → K1 → K4 → optimasi rute → K2 → K3.
4. **Perjalanan** — simulasi GPS → P5 → K5 → notifikasi keterlambatan.
5. **DLH** — D5 → D4 → D7 → D6 → D1 → D2 → D3.
6. **Penyelesaian** — unit test, poles UI, README, uji skenario demo end-to-end.

Setiap fase ditutup dengan `npm run lint` dan `npm run build` yang bersih.

## Catatan pengujian

- `npm test`: 30 unit test (biaya, batas simpan & pengingat, SAW, nearest neighbor + 2-opt + alokasi, aturan verifikasi, deteksi kepatuhan, interpolasi & progres GPS, state machine, validasi penugasan, token QR HMAC).
- Skenario demo 1–11 dijalankan manual di browser pada `localhost:3000`, termasuk unggah bukti PDF, token QR palsu (ditolak), dan proteksi route antar-peran.
