-- CreateTable
CREATE TABLE "Sertifikasi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pengelolaId" INTEGER NOT NULL,
    "nomor" TEXT NOT NULL,
    "jenisKegiatan" TEXT NOT NULL,
    "kategoriLimbah" TEXT NOT NULL,
    "penerbit" TEXT NOT NULL,
    "tanggalTerbit" DATETIME NOT NULL,
    "berlakuSampai" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'MENUNGGU',
    "alasanTolak" TEXT,
    "dokumenUrl" TEXT,
    "dokumenNama" TEXT,
    "contoh" BOOLEAN NOT NULL DEFAULT false,
    "diperiksaOlehId" INTEGER,
    "diperiksaAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Sertifikasi_pengelolaId_fkey" FOREIGN KEY ("pengelolaId") REFERENCES "Pengelola" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Berkas" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kunci" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "ukuran" INTEGER NOT NULL,
    "data" BLOB NOT NULL,
    "publik" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PercobaanLogin" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kunci" TEXT NOT NULL,
    "waktu" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Pengelola" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "jenisKegiatan" TEXT NOT NULL DEFAULT '[]',
    "biayaAngkutPerKm" REAL NOT NULL DEFAULT 15000,
    "biayaMinimum" REAL NOT NULL DEFAULT 750000,
    "kontak" TEXT NOT NULL,
    "penanggungJawab" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Pengelola_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Pengelola" ("alamat", "biayaAngkutPerKm", "biayaMinimum", "id", "kontak", "lat", "lng", "nama", "wilayahId") SELECT "alamat", "biayaAngkutPerKm", "biayaMinimum", "id", "kontak", "lat", "lng", "nama", "wilayahId" FROM "Pengelola";
DROP TABLE "Pengelola";
ALTER TABLE "new_Pengelola" RENAME TO "Pengelola";
CREATE TABLE "new_Penghasil" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "sektor" TEXT NOT NULL DEFAULT '',
    "alamat" TEXT NOT NULL,
    "wilayahId" INTEGER NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "tanggalTerdaftar" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kontak" TEXT NOT NULL,
    "penanggungJawab" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "Penghasil_wilayahId_fkey" FOREIGN KEY ("wilayahId") REFERENCES "Wilayah" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Penghasil" ("alamat", "id", "kontak", "lat", "lng", "nama", "sektor", "tanggalTerdaftar", "tipe", "wilayahId") SELECT "alamat", "id", "kontak", "lat", "lng", "nama", "sektor", "tanggalTerdaftar", "tipe", "wilayahId" FROM "Penghasil";
DROP TABLE "Penghasil";
ALTER TABLE "new_Penghasil" RENAME TO "Penghasil";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Sertifikasi_pengelolaId_idx" ON "Sertifikasi"("pengelolaId");

-- CreateIndex
CREATE INDEX "Sertifikasi_status_idx" ON "Sertifikasi"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Berkas_kunci_key" ON "Berkas"("kunci");

-- CreateIndex
CREATE INDEX "PercobaanLogin_kunci_waktu_idx" ON "PercobaanLogin"("kunci", "waktu");
