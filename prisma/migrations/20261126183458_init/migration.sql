-- CreateTable
CREATE TABLE "Wilayah" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "peran" TEXT NOT NULL,
    "penghasilId" INTEGER,
    "pengelolaId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "User_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "JenisLimbah" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kategori" INTEGER NOT NULL,
    "sumber" TEXT NOT NULL,
    "karakteristik" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Penghasil" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "sektor" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "tanggalTerdaftar" DATETIME NOT NULL,
    "kontak" TEXT NOT NULL,
    CONSTRAINT "Penghasil_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProfilTimbulan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "penghasilId" INTEGER NOT NULL,
    "jenisLimbahId" INTEGER NOT NULL,
    "estimasiKgPerBulan" REAL NOT NULL,
    "disimpanDiPendingin" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "ProfilTimbulan_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProfilTimbulan_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Pengelola" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "nomorIzin" TEXT NOT NULL,
    "izinBerlakuSampai" DATETIME NOT NULL,
    "biayaAngkutPerKm" REAL NOT NULL,
    "biayaMinimum" REAL NOT NULL,
    "kontak" TEXT NOT NULL,
    CONSTRAINT "Pengelola_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TarifLayanan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pengelolaId" INTEGER NOT NULL,
    "jenisLimbahId" INTEGER NOT NULL,
    "hargaPerKg" REAL NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "TarifLayanan_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TarifLayanan_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StokTPS" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "penghasilId" INTEGER NOT NULL,
    "jenisLimbahId" INTEGER NOT NULL,
    "beratKg" REAL NOT NULL,
    "jumlahKemasan" INTEGER NOT NULL,
    "jenisKemasan" TEXT NOT NULL,
    "tanggalDihasilkan" DATETIME NOT NULL,
    "disimpanDiPendingin" BOOLEAN NOT NULL DEFAULT false,
    "timbulanHarianKg" REAL NOT NULL,
    "batasSimpan" DATETIME NOT NULL,
    "batasSimpanHari" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'TERSIMPAN',
    "catatan" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StokTPS_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StokTPS_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Permintaan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kode" TEXT NOT NULL,
    "penghasilId" INTEGER NOT NULL,
    "pengelolaId" INTEGER NOT NULL,
    "tanggalDiminta" DATETIME NOT NULL,
    "status" TEXT NOT NULL,
    "estimasiBiaya" REAL NOT NULL,
    "rincianBiaya" TEXT NOT NULL,
    "jarakKm" REAL NOT NULL,
    "alasanTolak" TEXT,
    "catatan" TEXT,
    "terlambat" BOOLEAN NOT NULL DEFAULT false,
    "diajukanAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diterimaAt" DATETIME,
    "ditolakAt" DATETIME,
    "dibatalkanAt" DATETIME,
    "dijadwalkanAt" DATETIME,
    "dijemputAt" DATETIME,
    "berangkatAt" DATETIME,
    "tibaAt" DATETIME,
    "diverifikasiAt" DATETIME,
    "selesaiAt" DATETIME,
    "tidakSesuaiAt" DATETIME,
    "perjalananId" INTEGER,
    CONSTRAINT "Permintaan_penghasilId_fkey" FOREIGN KEY ("penghasilId") REFERENCES "Penghasil" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Permintaan_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Permintaan_perjalananId_fkey" FOREIGN KEY ("perjalananId") REFERENCES "Perjalanan" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemPermintaan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "permintaanId" INTEGER NOT NULL,
    "stokTpsId" INTEGER,
    "jenisLimbahId" INTEGER NOT NULL,
    "beratKgDiminta" REAL NOT NULL,
    "jumlahKemasan" INTEGER NOT NULL,
    "jenisKemasan" TEXT NOT NULL,
    CONSTRAINT "ItemPermintaan_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ItemPermintaan_stokTpsId_fkey" FOREIGN KEY ("stokTpsId") REFERENCES "StokTPS" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ItemPermintaan_jenisLimbahId_fkey" FOREIGN KEY ("jenisLimbahId") REFERENCES "JenisLimbah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Kendaraan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pengelolaId" INTEGER NOT NULL,
    "nopol" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "kapasitasKg" REAL NOT NULL,
    "jenisLimbahDiizinkan" TEXT NOT NULL,
    "izinAngkutBerlakuSampai" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SIAGA',
    CONSTRAINT "Kendaraan_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Personel" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pengelolaId" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "nik" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "noHp" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Personel_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DokumenKompetensi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "personelId" INTEGER NOT NULL,
    "jenis" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "berlakuSampai" DATETIME NOT NULL,
    "fileUrl" TEXT,
    CONSTRAINT "DokumenKompetensi_personelId_fkey" FOREIGN KEY ("personelId") REFERENCES "Personel" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Penugasan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "permintaanId" INTEGER NOT NULL,
    "kendaraanId" INTEGER NOT NULL,
    "pengemudiId" INTEGER NOT NULL,
    "petugasId" INTEGER NOT NULL,
    "tanggalJemput" DATETIME NOT NULL,
    "urutanRute" INTEGER,
    "etaJemput" DATETIME,
    CONSTRAINT "Penugasan_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Penugasan_kendaraanId_fkey" FOREIGN KEY ("kendaraanId") REFERENCES "Kendaraan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Penugasan_pengemudiId_fkey" FOREIGN KEY ("pengemudiId") REFERENCES "Personel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Penugasan_petugasId_fkey" FOREIGN KEY ("petugasId") REFERENCES "Personel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Perjalanan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kendaraanId" INTEGER NOT NULL,
    "fasilitasId" INTEGER NOT NULL,
    "rute" TEXT NOT NULL,
    "waktuBerangkat" DATETIME NOT NULL,
    "durasiRencanaMenit" REAL NOT NULL,
    "skenarioTerlambat" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'BERJALAN',
    "tibaAt" DATETIME,
    "terlambatDiberitahu" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Perjalanan_kendaraanId_fkey" FOREIGN KEY ("kendaraanId") REFERENCES "Kendaraan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Perjalanan_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LogTracking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "perjalananId" INTEGER NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "waktu" DATETIME NOT NULL,
    "keterangan" TEXT,
    CONSTRAINT "LogTracking_perjalananId_fkey" FOREIGN KEY ("perjalananId") REFERENCES "Perjalanan" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Manifes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nomor" TEXT NOT NULL,
    "permintaanId" INTEGER NOT NULL,
    "qrToken" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "riwayat" TEXT NOT NULL,
    "fasilitasId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Manifes_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Manifes_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SerahTerima" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "permintaanId" INTEGER NOT NULL,
    "tahap" TEXT NOT NULL,
    "olehUserId" INTEGER NOT NULL,
    "waktu" DATETIME NOT NULL,
    "beratTerukurKg" REAL NOT NULL,
    "jumlahKemasan" INTEGER NOT NULL,
    "kondisiKemasan" TEXT NOT NULL,
    "catatan" TEXT,
    "fotoUrl" TEXT,
    CONSTRAINT "SerahTerima_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SerahTerima_olehUserId_fkey" FOREIGN KEY ("olehUserId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Verifikasi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "permintaanId" INTEGER NOT NULL,
    "jenisSesuai" BOOLEAN NOT NULL,
    "karakteristikSesuai" BOOLEAN NOT NULL,
    "beratDokumenKg" REAL NOT NULL,
    "beratAktualKg" REAL NOT NULL,
    "selisihPersen" REAL NOT NULL,
    "jumlahKemasanDokumen" INTEGER NOT NULL,
    "jumlahKemasanAktual" INTEGER NOT NULL,
    "kondisiKemasan" TEXT NOT NULL,
    "hasil" TEXT NOT NULL,
    "alasan" TEXT NOT NULL,
    "catatan" TEXT,
    "waktu" DATETIME NOT NULL,
    CONSTRAINT "Verifikasi_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Fasilitas" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    CONSTRAINT "Fasilitas_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AreaPenyimpanan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fasilitasId" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "kelompok" TEXT NOT NULL,
    "kapasitasKg" REAL NOT NULL,
    CONSTRAINT "AreaPenyimpanan_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BatchPengelolaan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kode" TEXT NOT NULL,
    "permintaanId" INTEGER,
    "fasilitasId" INTEGER NOT NULL,
    "areaId" INTEGER NOT NULL,
    "tanggalPenerimaan" DATETIME NOT NULL,
    "beratKg" REAL NOT NULL,
    "keterangan" TEXT,
    "proses" TEXT,
    "tanggalProses" DATETIME,
    "hasil" TEXT,
    "beratResiduKg" REAL,
    "status" TEXT NOT NULL DEFAULT 'DITERIMA',
    "dokumenBukti" TEXT NOT NULL DEFAULT '[]',
    CONSTRAINT "BatchPengelolaan_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "BatchPengelolaan_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BatchPengelolaan_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "AreaPenyimpanan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notifikasi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "tipe" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "pesan" TEXT NOT NULL,
    "link" TEXT,
    "dibaca" BOOLEAN NOT NULL DEFAULT false,
    "kunciUnik" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notifikasi_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
CREATE INDEX "Notifikasi_userId_dibaca_idx" ON "Notifikasi"("userId", "dibaca");

-- CreateIndex
CREATE UNIQUE INDEX "Notifikasi_userId_kunciUnik_key" ON "Notifikasi"("userId", "kunciUnik");
