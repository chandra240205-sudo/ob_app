import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ITSB CLEAN",
    template: "%s — ITSB CLEAN",
  },
  description:
    "Sistem manajemen kebersihan harian, pelaporan checklist OB, review Supervisor, dan helpdesk layanan Client Kampus ITSB Deltamas.",
  icons: {
    icon: "/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#f1f5f9] text-slate-900 antialiased selection:bg-cyan-100 selection:text-[#084c61]">
        {children}
      </body>
    </html>
  );
}
