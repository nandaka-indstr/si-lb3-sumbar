import type { Peran } from "@/lib/domain/konstanta";

export type NavItem = { href: string; label: string; icon: string; kode?: string; exact?: boolean };

export const NAV: Record<Peran, { grup: string; items: NavItem[] }[]> = {
  PENGHASIL: [
    {
      grup: "Utama",
      items: [
        { href: "/penghasil", label: "Dasbor", icon: "dashboard", exact: true },
        { href: "/penghasil/stok", label: "Stok TPS & Batas Simpan", icon: "warehouse", kode: "P4" },
        { href: "/penghasil/cari", label: "Cari Pengelola", icon: "search", kode: "P1" },
        { href: "/penghasil/permintaan/baru", label: "Ajukan Penjemputan", icon: "truck", kode: "P2", exact: true },
        { href: "/penghasil/permintaan", label: "Riwayat & Tracking", icon: "clipboard", kode: "P3/P5" },
      ],
    },
    { grup: "Lainnya", items: [{ href: "/notifikasi", label: "Notifikasi", icon: "bell", kode: "P6" }, { href: "/referensi-aturan", label: "Referensi Aturan", icon: "book" }] },
  ],
  PENGELOLA: [
    {
      grup: "Operasional",
      items: [
        { href: "/pengelola", label: "Dasbor", icon: "dashboard", exact: true },
        { href: "/pengelola/order", label: "Order Masuk", icon: "clipboard", kode: "K1" },
        { href: "/pengelola/jadwal", label: "Jadwal Penjemputan", icon: "calendar", kode: "K4" },
        { href: "/pengelola/rute", label: "Optimasi Rute", icon: "route", kode: "K1" },
        { href: "/pengelola/scan", label: "Scan QR Serah Terima", icon: "qr", kode: "K2" },
        { href: "/pengelola/armada", label: "Lokasi Armada (GPS)", icon: "map", kode: "K5" },
        { href: "/pengelola/kinerja", label: "Kapasitas & Kinerja", icon: "gauge", kode: "K3" },
      ],
    },
    {
      grup: "Master data",
      items: [
        { href: "/pengelola/personel", label: "Pengemudi & Petugas", icon: "users", kode: "K6" },
        { href: "/pengelola/kendaraan", label: "Kendaraan", icon: "car", kode: "K6" },
        { href: "/pengelola/tarif", label: "Tarif Layanan", icon: "money" },
        { href: "/pengelola/sertifikasi", label: "Sertifikasi", icon: "badge" },
      ],
    },
    { grup: "Lainnya", items: [{ href: "/notifikasi", label: "Notifikasi", icon: "bell" }, { href: "/referensi-aturan", label: "Referensi Aturan", icon: "book" }] },
  ],
  DLH: [
    {
      grup: "Penampung",
      items: [
        { href: "/dlh", label: "Dasbor", icon: "dashboard", exact: true },
        { href: "/dlh/scan", label: "Scan QR Penerimaan", icon: "qr", kode: "D5" },
        { href: "/dlh/verifikasi", label: "Verifikasi Kedatangan", icon: "check", kode: "D4" },
        { href: "/dlh/batch", label: "Pencatatan Pengelolaan", icon: "file", kode: "D7" },
        { href: "/dlh/kapasitas", label: "Kapasitas Fasilitas", icon: "gauge", kode: "D6" },
      ],
    },
    {
      grup: "Pengawas",
      items: [
        { href: "/dlh/peta", label: "Peta Aliran Limbah", icon: "map", kode: "D1" },
        { href: "/dlh/kepatuhan", label: "Deteksi Kepatuhan", icon: "alert", kode: "D2" },
        { href: "/dlh/agregat", label: "Data Agregat", icon: "chart", kode: "D3" },
        { href: "/dlh/sertifikasi", label: "Verifikasi Sertifikasi", icon: "badge" },
      ],
    },
    { grup: "Lainnya", items: [{ href: "/notifikasi", label: "Notifikasi", icon: "bell" }, { href: "/referensi-aturan", label: "Referensi Aturan", icon: "book" }] },
  ],
};
