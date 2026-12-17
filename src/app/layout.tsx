import type { Metadata } from "next";
import "./globals.css";
import "leaflet/dist/leaflet.css";

export const metadata: Metadata = {
  title: { default: "SI-LB3 Sumbar", template: "%s · SI-LB3 Sumbar" },
  description: "Sistem Informasi Pengelolaan dan Pengangkutan Limbah B3 Terintegrasi — Prototipe",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
