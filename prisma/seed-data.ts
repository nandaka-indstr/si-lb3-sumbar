/** Data master & definisi entitas fiktif untuk seed (lokasi nyata, nama fiktif). */

export const WILAYAH: { nama: string; tipe: "KOTA" | "KABUPATEN"; lat: number; lng: number; pesisir?: boolean }[] = [
  { nama: "Kota Padang", tipe: "KOTA", lat: -0.92, lng: 100.39, pesisir: true },
  { nama: "Kota Bukittinggi", tipe: "KOTA", lat: -0.305, lng: 100.369 },
  { nama: "Kota Payakumbuh", tipe: "KOTA", lat: -0.224, lng: 100.632 },
  { nama: "Kota Padang Panjang", tipe: "KOTA", lat: -0.463, lng: 100.401 },
  { nama: "Kota Solok", tipe: "KOTA", lat: -0.79, lng: 100.656 },
  { nama: "Kota Sawahlunto", tipe: "KOTA", lat: -0.683, lng: 100.778 },
  { nama: "Kota Pariaman", tipe: "KOTA", lat: -0.626, lng: 100.13, pesisir: true },
  { nama: "Kab. Agam", tipe: "KABUPATEN", lat: -0.32, lng: 100.07 },
  { nama: "Kab. Dharmasraya", tipe: "KABUPATEN", lat: -1.03, lng: 101.45 },
  { nama: "Kab. Kepulauan Mentawai", tipe: "KABUPATEN", lat: -2.03, lng: 99.59 },
  { nama: "Kab. Lima Puluh Kota", tipe: "KABUPATEN", lat: -0.18, lng: 100.7 },
  { nama: "Kab. Padang Pariaman", tipe: "KABUPATEN", lat: -0.62, lng: 100.25, pesisir: true },
  { nama: "Kab. Pasaman", tipe: "KABUPATEN", lat: 0.14, lng: 100.17 },
  { nama: "Kab. Pasaman Barat", tipe: "KABUPATEN", lat: 0.12, lng: 99.8 },
  { nama: "Kab. Pesisir Selatan", tipe: "KABUPATEN", lat: -1.35, lng: 100.6, pesisir: true },
  { nama: "Kab. Sijunjung", tipe: "KABUPATEN", lat: -0.68, lng: 100.95 },
  { nama: "Kab. Solok", tipe: "KABUPATEN", lat: -0.83, lng: 100.63 },
  { nama: "Kab. Solok Selatan", tipe: "KABUPATEN", lat: -1.46, lng: 101.25 },
  { nama: "Kab. Tanah Datar", tipe: "KABUPATEN", lat: -0.455, lng: 100.591 },
];

export const JENIS_LIMBAH = [
  { kode: "A102d", nama: "Aki/baterai bekas", kategori: 1, sumber: "Tidak spesifik", karakteristik: ["KOROSIF", "BERACUN"], harga: 5000 },
  { kode: "A108d", nama: "Limbah terkontaminasi B3", kategori: 1, sumber: "Tidak spesifik", karakteristik: ["BERACUN"], harga: 6000 },
  { kode: "B104d", nama: "Kemasan bekas B3", kategori: 2, sumber: "Tidak spesifik", karakteristik: ["BERACUN"], harga: 3500 },
  { kode: "B105d", nama: "Minyak pelumas bekas (oli bekas)", kategori: 2, sumber: "Tidak spesifik", karakteristik: ["MUDAH_MENYALA"], harga: 3200 },
  { kode: "B107d", nama: "Limbah elektronik termasuk lampu TL", kategori: 2, sumber: "Tidak spesifik", karakteristik: ["BERACUN"], harga: 7000 },
  { kode: "B110d", nama: "Kain majun bekas terkontaminasi", kategori: 2, sumber: "Tidak spesifik", karakteristik: ["MUDAH_MENYALA"], harga: 4000 },
  { kode: "B353-1", nama: "Toner/cartridge bekas", kategori: 2, sumber: "Spesifik umum", karakteristik: ["BERACUN"], harga: 5500 },
  { kode: "B323-5", nama: "Sludge IPAL (pemeliharaan kendaraan & mesin)", kategori: 2, sumber: "Spesifik umum", karakteristik: ["MUDAH_MENYALA"], harga: 4500 },
  { kode: "A337-1", nama: "Limbah klinis berkarakteristik infeksius", kategori: 1, sumber: "Spesifik umum (fasyankes)", karakteristik: ["INFEKSIUS"], harga: 12500 },
  { kode: "A337-2", nama: "Produk farmasi kedaluwarsa", kategori: 1, sumber: "Spesifik umum (fasyankes)", karakteristik: ["BERACUN"], harga: 9000 },
  { kode: "A337-3", nama: "Bahan kimia kedaluwarsa", kategori: 1, sumber: "Spesifik umum (fasyankes)", karakteristik: ["BERACUN"], harga: 9000 },
  { kode: "A337-5", nama: "Peralatan medis mengandung logam berat (merkuri)", kategori: 1, sumber: "Spesifik umum (fasyankes)", karakteristik: ["BERACUN"], harga: 11000 },
  { kode: "B337-2", nama: "Sludge IPAL fasyankes", kategori: 2, sumber: "Spesifik umum (fasyankes)", karakteristik: ["BERACUN"], harga: 6000 },
];

/** jenis kemasan & perkiraan kg per kemasan */
export const KEMASAN: Record<string, { jenis: string; kg: number }> = {
  "A337-1": { jenis: "Kantong plastik kuning", kg: 8 },
  "A337-2": { jenis: "Kardus/karton", kg: 15 },
  "A337-3": { jenis: "Jerigen 20 L", kg: 18 },
  "A337-5": { jenis: "Kotak plastik", kg: 5 },
  "B337-2": { jenis: "Drum 200 L", kg: 180 },
  B105d: { jenis: "Drum 200 L", kg: 180 },
  B110d: { jenis: "Jumbo bag", kg: 100 },
  A102d: { jenis: "Kotak plastik", kg: 40 },
  B104d: { jenis: "Jumbo bag", kg: 80 },
  B107d: { jenis: "Kardus/karton", kg: 20 },
  "B353-1": { jenis: "Kardus/karton", kg: 10 },
  "B323-5": { jenis: "Drum 200 L", kg: 190 },
  A108d: { jenis: "Jumbo bag", kg: 150 },
};

export type DefPengelola = {
  nama: string;
  wilayah: string;
  alamat: string;
  email: string;
  layanan: string[];
  faktorHarga: number;
  angkutPerKm: number;
  pTerlambat: number;
  pTidakSesuai: number;
};

export const PENGELOLA: DefPengelola[] = [
  {
    nama: "CV Angkut Limbah Ranah Minang",
    wilayah: "Kota Padang",
    alamat: "Jl. By Pass Km 12, Kuranji, Kota Padang",
    email: "pengelola@silb3.test",
    layanan: ["A102d", "A108d", "B104d", "B105d", "B107d", "B110d", "B323-5", "A337-1", "A337-2"],
    faktorHarga: 1.0,
    angkutPerKm: 15000,
    pTerlambat: 0.08,
    pTidakSesuai: 0.05,
  },
  {
    nama: "PT Bina Limbah Andalas",
    wilayah: "Kota Padang",
    alamat: "Jl. Raya Indarung No. 45, Lubuk Kilangan, Kota Padang",
    email: "binalimbah@silb3.test",
    layanan: ["A337-1", "A337-2", "A337-3", "A337-5", "B337-2", "B105d", "B110d", "B104d"],
    faktorHarga: 1.18,
    angkutPerKm: 18000,
    pTerlambat: 0.06,
    pTidakSesuai: 0.04,
  },
  {
    nama: "PT Sinar Limbah Piaman",
    wilayah: "Kab. Padang Pariaman",
    alamat: "Jl. Raya Padang–Bukittinggi Km 35, Lubuk Alung",
    email: "sinarpiaman@silb3.test",
    layanan: ["B105d", "B110d", "B104d", "B323-5", "A108d", "B353-1", "B107d"],
    faktorHarga: 0.85,
    angkutPerKm: 13000,
    pTerlambat: 0.13,
    pTidakSesuai: 0.08,
  },
  {
    nama: "CV Ngarai Enviro Transport",
    wilayah: "Kota Bukittinggi",
    alamat: "Jl. Raya Bukittinggi–Payakumbuh Km 4, Bukittinggi",
    email: "ngarai@silb3.test",
    layanan: ["A337-1", "A337-2", "A337-3", "B337-2", "B353-1", "B107d", "A102d"],
    faktorHarga: 0.95,
    angkutPerKm: 16000,
    pTerlambat: 0.1,
    pTidakSesuai: 0.06,
  },
  {
    nama: "PT Solok Hijau Lestari",
    wilayah: "Kota Solok",
    alamat: "Jl. Lintas Sumatera, Tanjung Paku, Kota Solok",
    email: "solokhijau@silb3.test",
    layanan: ["B105d", "B110d", "A102d", "B104d", "A108d", "B323-5", "B337-2"],
    faktorHarga: 0.78,
    angkutPerKm: 12000,
    pTerlambat: 0.15,
    pTidakSesuai: 0.09,
  },
  {
    nama: "CV Dharmas Limbah Mandiri",
    wilayah: "Kab. Dharmasraya",
    alamat: "Jl. Lintas Sumatera Km 3, Pulau Punjung",
    email: "dharmas@silb3.test",
    layanan: ["B105d", "B110d", "B104d", "B323-5", "A108d"],
    faktorHarga: 0.9,
    angkutPerKm: 20000,
    pTerlambat: 0.12,
    pTidakSesuai: 0.07,
  },
];

export type DefPenghasil = {
  nama: string;
  tipe: "INDUSTRI" | "RUMAH_SAKIT" | "BENGKEL" | "LAINNYA" | "PUSKESMAS" | "KLINIK" | "LABORATORIUM";
  sektor: string;
  wilayah: string;
  alamat: string;
  email: string;
  profil: [string, number][]; // [kode, kg/bulan]
  masalah?: "TIDAK_PERNAH" | "JARANG";
};

export const PENGHASIL: DefPenghasil[] = [
  { nama: "PT Karet Andalas Jaya", tipe: "INDUSTRI", sektor: "Industri karet remah", wilayah: "Kota Padang", alamat: "Jl. Raya Lubuk Begalung No. 88, Kota Padang", email: "industri@silb3.test", profil: [["B105d", 1600], ["B110d", 120], ["A102d", 40], ["B104d", 150], ["B323-5", 300], ["B107d", 15]] },
  { nama: "PT Semen Batu Kapur Nusantara", tipe: "INDUSTRI", sektor: "Industri semen", wilayah: "Kota Padang", alamat: "Jl. Bukit Karang Putih, Kota Padang", email: "semen@silb3.test", profil: [["B105d", 2500], ["B110d", 300], ["A102d", 60], ["B104d", 400], ["B107d", 30], ["A108d", 500]] },
  { nama: "PT Sawit Pasaman Makmur", tipe: "INDUSTRI", sektor: "Pabrik kelapa sawit", wilayah: "Kab. Pasaman Barat", alamat: "Jl. Simpang Empat–Air Bangis Km 9, Pasaman Barat", email: "sawitpasaman@silb3.test", profil: [["B105d", 900], ["B110d", 80], ["B104d", 120], ["A102d", 20], ["A108d", 200]] },
  { nama: "PT Agro Talamau Lestari", tipe: "INDUSTRI", sektor: "Pabrik kelapa sawit", wilayah: "Kab. Pasaman Barat", alamat: "Jl. Lintas Kinali Km 5, Pasaman Barat", email: "talamau@silb3.test", profil: [["B105d", 800], ["B110d", 70], ["B104d", 100], ["A108d", 150]] },
  { nama: "PT Sawit Batanghari Sejahtera", tipe: "INDUSTRI", sektor: "Pabrik kelapa sawit", wilayah: "Kab. Dharmasraya", alamat: "Jl. Lintas Sumatera Km 18, Dharmasraya", email: "sawitbatanghari@silb3.test", profil: [["B105d", 1000], ["B110d", 90], ["B104d", 140], ["A102d", 25], ["A108d", 180]] },
  { nama: "PT Agam Sawit Mandiri", tipe: "INDUSTRI", sektor: "Pabrik kelapa sawit", wilayah: "Kab. Agam", alamat: "Jl. Lubuk Basung–Tiku Km 7, Agam", email: "agamsawit@silb3.test", profil: [["B105d", 700], ["B110d", 60], ["B104d", 90], ["A108d", 120]] },
  { nama: "PT Sawit Ranah Solsel", tipe: "INDUSTRI", sektor: "Pabrik kelapa sawit", wilayah: "Kab. Solok Selatan", alamat: "Jl. Padang Aro–Sangir Km 6, Solok Selatan", email: "sawitsolsel@silb3.test", profil: [["B105d", 750], ["B110d", 60], ["B104d", 100], ["A102d", 20]] },
  { nama: "PT Batubara Kandi Energi", tipe: "INDUSTRI", sektor: "Tambang batu bara", wilayah: "Kota Sawahlunto", alamat: "Jl. Raya Kandi–Talawi, Sawahlunto", email: "batubara@silb3.test", profil: [["B105d", 2000], ["B110d", 200], ["A102d", 80], ["B323-5", 400], ["B107d", 20]] },
  { nama: "CV Bengkel Siteba Motor", tipe: "BENGKEL", sektor: "Bengkel/dealer otomotif", wilayah: "Kota Padang", alamat: "Jl. Raya Siteba No. 21, Kota Padang", email: "bengkelsiteba@silb3.test", profil: [["B105d", 600], ["B110d", 80], ["A102d", 60], ["B104d", 40], ["B323-5", 120]] },
  { nama: "PT Ngarai Motor Utama", tipe: "BENGKEL", sektor: "Bengkel/dealer otomotif", wilayah: "Kota Bukittinggi", alamat: "Jl. Raya Bukittinggi–Medan No. 12, Bukittinggi", email: "ngaraimotor@silb3.test", profil: [["B105d", 500], ["B110d", 60], ["A102d", 50], ["B323-5", 100]] },
  { nama: "CV Percetakan Pagi Cerah", tipe: "INDUSTRI", sektor: "Percetakan", wilayah: "Kota Padang", alamat: "Jl. Veteran No. 77, Kota Padang", email: "percetakan@silb3.test", profil: [["B353-1", 40], ["B104d", 80], ["B110d", 30], ["B107d", 10]] },
  { nama: "PT Minuman Segar Lubuk Alung", tipe: "INDUSTRI", sektor: "Industri makanan-minuman", wilayah: "Kab. Padang Pariaman", alamat: "Jl. Raya Lubuk Alung Km 2, Padang Pariaman", email: "minuman@silb3.test", profil: [["B105d", 300], ["B104d", 200], ["B107d", 15], ["B110d", 30]] },
  { nama: "PT Pangan Galamai Payakumbuh", tipe: "INDUSTRI", sektor: "Industri makanan-minuman", wilayah: "Kota Payakumbuh", alamat: "Jl. Soekarno–Hatta No. 140, Payakumbuh", email: "galamai@silb3.test", profil: [["B105d", 1550], ["B104d", 150], ["B110d", 25]], masalah: "JARANG" },
  { nama: "Hotel Puncak Ngarai Indah", tipe: "LAINNYA", sektor: "Hotel", wilayah: "Kota Bukittinggi", alamat: "Jl. Panorama No. 9, Bukittinggi", email: "hotel@silb3.test", profil: [["B107d", 15], ["B353-1", 10], ["B104d", 30], ["B105d", 40]], masalah: "TIDAK_PERNAH" },
  { nama: "PT Dermaga Bahari Logistik", tipe: "INDUSTRI", sektor: "Pelabuhan/logistik", wilayah: "Kota Padang", alamat: "Jl. Raya Teluk Bayur No. 5, Kota Padang", email: "logistik@silb3.test", profil: [["B105d", 1200], ["B110d", 150], ["A102d", 50], ["B104d", 100], ["B323-5", 200]] },
  { nama: "PT Kayu Olahan Talang Jaya", tipe: "INDUSTRI", sektor: "Pengolahan kayu", wilayah: "Kab. Solok", alamat: "Jl. Raya Solok–Padang Km 14, Kab. Solok", email: "kayu@silb3.test", profil: [["B105d", 300], ["B110d", 40], ["B104d", 60]], masalah: "TIDAK_PERNAH" },
  { nama: "RSU Bunda Minang", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit umum", wilayah: "Kota Bukittinggi", alamat: "Jl. Dr. A. Rivai No. 30, Bukittinggi", email: "rs@silb3.test", profil: [["A337-1", 450], ["A337-2", 20], ["A337-3", 10], ["B337-2", 150], ["A337-5", 2]] },
  { nama: "RS Cahaya Bundo", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit umum", wilayah: "Kota Padang", alamat: "Jl. Khatib Sulaiman No. 101, Kota Padang", email: "cahayabundo@silb3.test", profil: [["A337-1", 900], ["A337-2", 40], ["A337-3", 20], ["B337-2", 300], ["A337-5", 3]] },
  { nama: "RSIA Kasih Ranah", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit ibu & anak", wilayah: "Kota Padang", alamat: "Jl. Gajah Mada No. 18, Kota Padang", email: "kasihranah@silb3.test", profil: [["A337-1", 350], ["A337-2", 15], ["B337-2", 100]] },
  { nama: "RS Pelita Batang Arau", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit umum", wilayah: "Kota Padang", alamat: "Jl. Batang Arau No. 3, Kota Padang", email: "pelita@silb3.test", profil: [["A337-1", 600], ["A337-2", 25], ["A337-3", 15], ["B337-2", 200]] },
  { nama: "RS Sehat Lembah Harau", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit umum", wilayah: "Kota Payakumbuh", alamat: "Jl. Sudirman No. 55, Payakumbuh", email: "lembahharau@silb3.test", profil: [["A337-1", 400], ["A337-2", 15], ["B337-2", 120]] },
  { nama: "RS Medika Kubung", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit umum", wilayah: "Kota Solok", alamat: "Jl. Kapten Bahar Hamid No. 7, Kota Solok", email: "medikakubung@silb3.test", profil: [["A337-1", 350], ["A337-2", 15], ["B337-2", 100]] },
  { nama: "RS Pesisir Gandoriah", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit umum", wilayah: "Kota Pariaman", alamat: "Jl. Imam Bonjol No. 40, Pariaman", email: "gandoriah@silb3.test", profil: [["A337-1", 300], ["A337-2", 12], ["B337-2", 90]] },
  { nama: "RS Bakti Mandeh", tipe: "RUMAH_SAKIT", sektor: "Rumah sakit umum", wilayah: "Kab. Pesisir Selatan", alamat: "Jl. Raya Painan–Tapan Km 2, Pesisir Selatan", email: "baktimandeh@silb3.test", profil: [["A337-1", 250], ["A337-2", 10], ["B337-2", 80]], masalah: "JARANG" },
];

export const FASILITAS = [
  {
    nama: "Fasilitas Penampungan Limbah B3 DLH Sumbar – Padang",
    wilayah: "Kota Padang",
    alamat: "Kawasan Industri Lubuk Kilangan, Kota Padang",
    lat: -0.952,
    lng: 100.468,
    area: [
      { nama: "Area Infeksius Berpendingin", kelompok: "INFEKSIUS", kapasitasKg: 8000, target: 0.6 },
      { nama: "Area Limbah Cair", kelompok: "CAIR", kapasitasKg: 22000, target: 0.7 },
      { nama: "Area Limbah Padat", kelompok: "PADAT", kapasitasKg: 30000, target: 0.63 },
    ],
  },
  {
    nama: "Fasilitas Penampungan Limbah B3 DLH Sumbar – Solok",
    wilayah: "Kab. Solok",
    alamat: "Jl. Lintas Solok–Sawahlunto Km 8, Kab. Solok",
    lat: -0.842,
    lng: 100.64,
    area: [
      { nama: "Area Infeksius Berpendingin", kelompok: "INFEKSIUS", kapasitasKg: 4000, target: 0.96 },
      { nama: "Area Limbah Cair", kelompok: "CAIR", kapasitasKg: 11000, target: 0.85 },
      { nama: "Area Limbah Padat", kelompok: "PADAT", kapasitasKg: 15000, target: 0.88 },
    ],
  },
];
