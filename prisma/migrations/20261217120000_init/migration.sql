-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Wilayah" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Wilayah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "peran" TEXT NOT NULL,
    "penghasilId" INTEGER,
    "pengelolaId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JenisLimbah" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kategori" INTEGER NOT NULL,
    "sumber" TEXT NOT NULL,
    "karakteristik" TEXT NOT NULL,

    CONSTRAINT "JenisLimbah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penghasil" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "sektor" TEXT NOT NULL DEFAULT '',
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "tanggalTerdaftar" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kontak" TEXT NOT NULL,
    "penanggungJawab" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "Penghasil_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfilTimbulan" (
    "id" SERIAL NOT NULL,
    "penghasilId" INTEGER NOT NULL,
    "jenisLimbahId" INTEGER NOT NULL,
    "estimasiKgPerBulan" DOUBLE PRECISION NOT NULL,
    "disimpanDiPendingin" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ProfilTimbulan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pengelola" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "jenisKegiatan" TEXT NOT NULL DEFAULT '[]',
    "biayaAngkutPerKm" DOUBLE PRECISION NOT NULL DEFAULT 15000,
    "biayaMinimum" DOUBLE PRECISION NOT NULL DEFAULT 750000,
    "kontak" TEXT NOT NULL,
    "penanggungJawab" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pengelola_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TarifLayanan" (
    "id" SERIAL NOT NULL,
    "pengelolaId" INTEGER NOT NULL,
    "jenisLimbahId" INTEGER NOT NULL,
    "hargaPerKg" DOUBLE PRECISION NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "TarifLayanan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StokTPS" (
    "id" SERIAL NOT NULL,
    "penghasilId" INTEGER NOT NULL,
    "jenisLimbahId" INTEGER NOT NULL,
    "beratKg" DOUBLE PRECISION NOT NULL,
    "jumlahKemasan" INTEGER NOT NULL,
    "jenisKemasan" TEXT NOT NULL,
    "tanggalDihasilkan" TIMESTAMP(3) NOT NULL,
    "disimpanDiPendingin" BOOLEAN NOT NULL DEFAULT false,
    "timbulanHarianKg" DOUBLE PRECISION NOT NULL,
    "batasSimpan" TIMESTAMP(3) NOT NULL,
    "batasSimpanHari" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'TERSIMPAN',
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StokTPS_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permintaan" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "penghasilId" INTEGER NOT NULL,
    "pengelolaId" INTEGER NOT NULL,
    "tanggalDiminta" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "estimasiBiaya" DOUBLE PRECISION NOT NULL,
    "rincianBiaya" TEXT NOT NULL,
    "jarakKm" DOUBLE PRECISION NOT NULL,
    "alasanTolak" TEXT,
    "catatan" TEXT,
    "terlambat" BOOLEAN NOT NULL DEFAULT false,
    "diajukanAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diterimaAt" TIMESTAMP(3),
    "ditolakAt" TIMESTAMP(3),
    "dibatalkanAt" TIMESTAMP(3),
    "dijadwalkanAt" TIMESTAMP(3),
    "dijemputAt" TIMESTAMP(3),
    "berangkatAt" TIMESTAMP(3),
    "tibaAt" TIMESTAMP(3),
    "diverifikasiAt" TIMESTAMP(3),
    "selesaiAt" TIMESTAMP(3),
    "tidakSesuaiAt" TIMESTAMP(3),
    "perjalananId" INTEGER,

    CONSTRAINT "Permintaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemPermintaan" (
    "id" SERIAL NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "stokTpsId" INTEGER,
    "jenisLimbahId" INTEGER NOT NULL,
    "beratKgDiminta" DOUBLE PRECISION NOT NULL,
    "jumlahKemasan" INTEGER NOT NULL,
    "jenisKemasan" TEXT NOT NULL,

    CONSTRAINT "ItemPermintaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kendaraan" (
    "id" SERIAL NOT NULL,
    "pengelolaId" INTEGER NOT NULL,
    "nopol" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "kapasitasKg" DOUBLE PRECISION NOT NULL,
    "jenisLimbahDiizinkan" TEXT NOT NULL,
    "izinAngkutBerlakuSampai" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SIAGA',

    CONSTRAINT "Kendaraan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Personel" (
    "id" SERIAL NOT NULL,
    "pengelolaId" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "nik" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "noHp" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Personel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DokumenKompetensi" (
    "id" SERIAL NOT NULL,
    "personelId" INTEGER NOT NULL,
    "jenis" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "berlakuSampai" TIMESTAMP(3) NOT NULL,
    "fileUrl" TEXT,

    CONSTRAINT "DokumenKompetensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penugasan" (
    "id" SERIAL NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "kendaraanId" INTEGER NOT NULL,
    "pengemudiId" INTEGER NOT NULL,
    "petugasId" INTEGER NOT NULL,
    "tanggalJemput" TIMESTAMP(3) NOT NULL,
    "urutanRute" INTEGER,
    "etaJemput" TIMESTAMP(3),

    CONSTRAINT "Penugasan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Perjalanan" (
    "id" SERIAL NOT NULL,
    "kendaraanId" INTEGER NOT NULL,
    "fasilitasId" INTEGER NOT NULL,
    "rute" TEXT NOT NULL,
    "waktuBerangkat" TIMESTAMP(3) NOT NULL,
    "durasiRencanaMenit" DOUBLE PRECISION NOT NULL,
    "skenarioTerlambat" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'BERJALAN',
    "tibaAt" TIMESTAMP(3),
    "terlambatDiberitahu" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Perjalanan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogTracking" (
    "id" SERIAL NOT NULL,
    "perjalananId" INTEGER NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL,
    "keterangan" TEXT,

    CONSTRAINT "LogTracking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Manifes" (
    "id" SERIAL NOT NULL,
    "nomor" TEXT NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "qrToken" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "riwayat" TEXT NOT NULL,
    "fasilitasId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Manifes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SerahTerima" (
    "id" SERIAL NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "tahap" TEXT NOT NULL,
    "olehUserId" INTEGER NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL,
    "beratTerukurKg" DOUBLE PRECISION NOT NULL,
    "jumlahKemasan" INTEGER NOT NULL,
    "kondisiKemasan" TEXT NOT NULL,
    "catatan" TEXT,
    "fotoUrl" TEXT,

    CONSTRAINT "SerahTerima_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verifikasi" (
    "id" SERIAL NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "jenisSesuai" BOOLEAN NOT NULL,
    "karakteristikSesuai" BOOLEAN NOT NULL,
    "beratDokumenKg" DOUBLE PRECISION NOT NULL,
    "beratAktualKg" DOUBLE PRECISION NOT NULL,
    "selisihPersen" DOUBLE PRECISION NOT NULL,
    "jumlahKemasanDokumen" INTEGER NOT NULL,
    "jumlahKemasanAktual" INTEGER NOT NULL,
    "kondisiKemasan" TEXT NOT NULL,
    "hasil" TEXT NOT NULL,
    "alasan" TEXT NOT NULL,
    "catatan" TEXT,
    "waktu" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fasilitas" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Fasilitas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AreaPenyimpanan" (
    "id" SERIAL NOT NULL,
    "fasilitasId" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "kelompok" TEXT NOT NULL,
    "kapasitasKg" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "AreaPenyimpanan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatchPengelolaan" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "permintaanId" INTEGER,
    "fasilitasId" INTEGER NOT NULL,
    "areaId" INTEGER NOT NULL,
    "tanggalPenerimaan" TIMESTAMP(3) NOT NULL,
    "beratKg" DOUBLE PRECISION NOT NULL,
    "keterangan" TEXT,
    "proses" TEXT,
    "tanggalProses" TIMESTAMP(3),
    "hasil" TEXT,
    "beratResiduKg" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'DITERIMA',
    "dokumenBukti" TEXT NOT NULL DEFAULT '[]',

    CONSTRAINT "BatchPengelolaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sertifikasi" (
    "id" SERIAL NOT NULL,
    "pengelolaId" INTEGER NOT NULL,
    "nomor" TEXT NOT NULL,
    "jenisKegiatan" TEXT NOT NULL,
    "kategoriLimbah" TEXT NOT NULL,
    "penerbit" TEXT NOT NULL,
    "tanggalTerbit" TIMESTAMP(3) NOT NULL,
    "berlakuSampai" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'MENUNGGU',
    "alasanTolak" TEXT,
    "dokumenUrl" TEXT,
    "dokumenNama" TEXT,
    "contoh" BOOLEAN NOT NULL DEFAULT false,
    "diperiksaOlehId" INTEGER,
    "diperiksaAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sertifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Berkas" (
    "id" SERIAL NOT NULL,
    "kunci" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "ukuran" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "publik" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Berkas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PercobaanLogin" (
    "id" SERIAL NOT NULL,
    "kunci" TEXT NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PercobaanLogin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notifikasi" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "tipe" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "pesan" TEXT NOT NULL,
    "link" TEXT,
    "dibaca" BOOLEAN NOT NULL DEFAULT false,
    "kunciUnik" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Wilayah_nama_key" ON "Wilayah"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "JenisLimbah_kode_key" ON "JenisLimbah"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "TarifLayanan_pengelolaId_jenisLimbahId_key" ON "TarifLayanan"("pengelolaId", "jenisLimbahId");

-- CreateIndex
CREATE UNIQUE INDEX "Permintaan_kode_key" ON "Permintaan"("kode");

-- CreateIndex
CREATE INDEX "Permintaan_status_idx" ON "Permintaan"("status");

-- CreateIndex
CREATE INDEX "Permintaan_pengelolaId_status_idx" ON "Permintaan"("pengelolaId", "status");

-- CreateIndex
CREATE INDEX "Permintaan_penghasilId_status_idx" ON "Permintaan"("penghasilId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Kendaraan_nopol_key" ON "Kendaraan"("nopol");

-- CreateIndex
CREATE UNIQUE INDEX "Penugasan_permintaanId_key" ON "Penugasan"("permintaanId");

-- CreateIndex
CREATE INDEX "Penugasan_kendaraanId_tanggalJemput_idx" ON "Penugasan"("kendaraanId", "tanggalJemput");

-- CreateIndex
CREATE UNIQUE INDEX "Manifes_nomor_key" ON "Manifes"("nomor");

-- CreateIndex
CREATE UNIQUE INDEX "Manifes_permintaanId_key" ON "Manifes"("permintaanId");

-- CreateIndex
CREATE UNIQUE INDEX "Manifes_qrToken_key" ON "Manifes"("qrToken");

-- CreateIndex
CREATE UNIQUE INDEX "Verifikasi_permintaanId_key" ON "Verifikasi"("permintaanId");

-- CreateIndex
CREATE UNIQUE INDEX "BatchPengelolaan_kode_key" ON "BatchPengelolaan"("kode");

-- CreateIndex
CREATE INDEX "Sertifikasi_pengelolaId_idx" ON "Sertifikasi"("pengelolaId");

-- CreateIndex
CREATE INDEX "Sertifikasi_status_idx" ON "Sertifikasi"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Berkas_kunci_key" ON "Berkas"("kunci");

-- CreateIndex
CREATE INDEX "PercobaanLogin_kunci_waktu_idx" ON "PercobaanLogin"("kunci", "waktu");

-- CreateIndex
CREATE INDEX "Notifikasi_userId_dibaca_idx" ON "Notifikasi"("userId", "dibaca");

-- CreateIndex
CREATE UNIQUE INDEX "Notifikasi_userId_kunciUnik_key" ON "Notifikasi"("userId", "kunciUnik");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penghasil" ADD CONSTRAINT "Penghasil_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfilTimbulan" ADD CONSTRAINT "ProfilTimbulan_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfilTimbulan" ADD CONSTRAINT "ProfilTimbulan_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pengelola" ADD CONSTRAINT "Pengelola_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TarifLayanan" ADD CONSTRAINT "TarifLayanan_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TarifLayanan" ADD CONSTRAINT "TarifLayanan_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StokTPS" ADD CONSTRAINT "StokTPS_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StokTPS" ADD CONSTRAINT "StokTPS_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permintaan" ADD CONSTRAINT "Permintaan_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permintaan" ADD CONSTRAINT "Permintaan_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permintaan" ADD CONSTRAINT "Permintaan_perjalananId_fkey" FOREIGN KEY ("perjalananId") REFERENCES "Perjalanan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPermintaan" ADD CONSTRAINT "ItemPermintaan_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPermintaan" ADD CONSTRAINT "ItemPermintaan_stokTpsId_fkey" FOREIGN KEY ("stokTpsId") REFERENCES "StokTPS"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPermintaan" ADD CONSTRAINT "ItemPermintaan_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kendaraan" ADD CONSTRAINT "Kendaraan_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Personel" ADD CONSTRAINT "Personel_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DokumenKompetensi" ADD CONSTRAINT "DokumenKompetensi_personelId_fkey" FOREIGN KEY ("personelId") REFERENCES "Personel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_kendaraanId_fkey" FOREIGN KEY ("kendaraanId") REFERENCES "Kendaraan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_pengemudiId_fkey" FOREIGN KEY ("pengemudiId") REFERENCES "Personel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_petugasId_fkey" FOREIGN KEY ("petugasId") REFERENCES "Personel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Perjalanan" ADD CONSTRAINT "Perjalanan_kendaraanId_fkey" FOREIGN KEY ("kendaraanId") REFERENCES "Kendaraan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Perjalanan" ADD CONSTRAINT "Perjalanan_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogTracking" ADD CONSTRAINT "LogTracking_perjalananId_fkey" FOREIGN KEY ("perjalananId") REFERENCES "Perjalanan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Manifes" ADD CONSTRAINT "Manifes_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Manifes" ADD CONSTRAINT "Manifes_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SerahTerima" ADD CONSTRAINT "SerahTerima_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SerahTerima" ADD CONSTRAINT "SerahTerima_olehUserId_fkey" FOREIGN KEY ("olehUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Verifikasi" ADD CONSTRAINT "Verifikasi_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fasilitas" ADD CONSTRAINT "Fasilitas_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AreaPenyimpanan" ADD CONSTRAINT "AreaPenyimpanan_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPengelolaan" ADD CONSTRAINT "BatchPengelolaan_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPengelolaan" ADD CONSTRAINT "BatchPengelolaan_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPengelolaan" ADD CONSTRAINT "BatchPengelolaan_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "AreaPenyimpanan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sertifikasi" ADD CONSTRAINT "Sertifikasi_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifikasi" ADD CONSTRAINT "Notifikasi_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
