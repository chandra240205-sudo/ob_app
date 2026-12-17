"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@backend/actions/auth";
import type { FlashMessage, User } from "@/types/itsb";

interface AppShellProps {
  user: User;
  pageTitle: string;
  pendingRequests?: number;
  topbarLeft?: React.ReactNode;
  topbarRight?: React.ReactNode;
  sidebarExtra?: React.ReactNode;
  flash?: FlashMessage | null;
  onDismissFlash?: () => void;
  children: React.ReactNode;
}

export function AppShell({
  user,
  pageTitle,
  pendingRequests = 0,
  topbarLeft,
  topbarRight,
  sidebarExtra,
  flash,
  onDismissFlash,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isObField = user.peran === "ob" && pathname === "/hari-ini";

  useEffect(() => {
    const saved = localStorage.getItem("itsb_sb_collapsed");
    if (saved === "1") {
      setCollapsed(true);
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("itsb_sb_collapsed", next ? "1" : "0");
      return next;
    });
  };

  const linkClass = (active: boolean) =>
    `sb-link flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold transition no-underline ${
      active
        ? "bg-[#0B6B88] text-white shadow-xs"
        : "text-slate-300 hover:bg-white/10 hover:text-white"
    }`;

  const mobileLinkClass = (active: boolean) =>
    `block px-3 py-2 rounded-xl text-xs font-bold no-underline ${
      active ? "bg-[#0B6B88] text-white" : "text-slate-300"
    }`;

  return (
    <div className="min-h-screen flex">
      {/* ================= UNIFIED SIDEBAR ================= */}
      <aside
        id="appSidebar"
        className={`hidden lg:flex flex-col shrink-0 bg-[#0A2540] text-slate-200 sticky top-0 h-screen border-r border-slate-800/80 select-none z-40 ${
          collapsed ? "is-collapsed" : ""
        }`}
      >
        <div className="sb-header h-14 px-4 flex items-center justify-between gap-2 border-b border-white/10 shrink-0">
          <Link href="/" className="sb-brand-link flex items-center gap-2.5 min-w-0 no-underline">
            <div className="w-8 h-8 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/logo.jpg"
                alt="Logo ITSB CLEAN"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="sb-brand-text leading-tight truncate">
              <span className="font-extrabold tracking-tight text-sm text-white block">
                ITSB CLEAN
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Kampus ITSB
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={toggleSidebar}
            title="Ciutkan / Lebarkan Sidebar"
            aria-label="Ciutkan atau lebarkan sidebar"
            className="nav-btn p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <line x1="9" y1="4" x2="9" y2="20" />
            </svg>
          </button>
        </div>

        <div className="sb-scroll flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
          {user.peran === "supervisor" ? (
            <>
              <div className="space-y-1">
                <div className="sb-section px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Command Center
                </div>

                <Link href="/spv" title="Dashboard Monitoring" className={linkClass(pathname === "/spv")}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                  <span className="sb-text truncate">Dashboard Monitoring</span>
                </Link>

                <Link
                  href="/spv/request"
                  title="Permintaan Klien"
                  className={`sb-link flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full text-xs font-bold transition no-underline ${
                    pathname === "/spv/request"
                      ? "bg-[#0B6B88] text-white shadow-xs"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                    <span className="sb-text truncate">Permintaan Klien</span>
                  </span>
                  {pendingRequests > 0 && (
                    <span className="sb-badge-pill px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">
                      {pendingRequests}
                    </span>
                  )}
                </Link>
              </div>

              <div className="space-y-1 pt-2 border-t border-white/10">
                <div className="sb-section px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Operasional &amp; Master
                </div>

                <Link href="/spv/penugasan" title="Penugasan OB" className={linkClass(pathname === "/spv/penugasan")}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                  <span className="sb-text truncate">Penugasan OB</span>
                </Link>

                <Link href="/spv/checklist" title="Master Checklist" className={linkClass(pathname === "/spv/checklist")}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  <span className="sb-text truncate">Master Checklist</span>
                </Link>

                <Link href="/spv/pengguna" title="Kelola Pengguna" className={linkClass(pathname === "/spv/pengguna")}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  <span className="sb-text truncate">Kelola Pengguna</span>
                </Link>
              </div>
            </>
          ) : user.peran === "client" ? (
            <div className="space-y-1">
              <div className="sb-section px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Helpdesk Layanan
              </div>

              <Link href="/client" title="Permintaan Saya" className={linkClass(pathname === "/client")}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span className="sb-text truncate">Permintaan Saya</span>
              </Link>

              <Link href="/client/ruangan" title="Status Ruangan" className={linkClass(pathname === "/client/ruangan")}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <span className="sb-text truncate">Status Kebersihan Ruangan</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="sb-section px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Operasional Lapangan
              </div>

              <Link
                href="/hari-ini"
                title="Tugas Hari Ini"
                className={linkClass(pathname === "/hari-ini" || pathname.startsWith("/laporan/"))}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
                <span className="sb-text truncate">Tugas Hari Ini</span>
              </Link>
            </div>
          )}

          {sidebarExtra}

          <div className="space-y-1 pt-2 border-t border-white/10">
            <div className="sb-section px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Pengaturan &amp; Bantuan
            </div>

            <Link href="/panduan" title="Panduan Penggunaan" className={linkClass(pathname === "/panduan")}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span className="sb-text truncate">Panduan Penggunaan</span>
            </Link>

            <Link href="/ganti-password" title="Ganti Password" className={linkClass(pathname === "/ganti-password")}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span className="sb-text truncate">Ganti Password</span>
            </Link>
          </div>
        </div>

        {/* Footer Profil */}
        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="sb-footer-card flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl bg-white/5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#0B6B88] text-white font-extrabold text-xs flex items-center justify-center uppercase shrink-0">
                {user.nama ? user.nama[0] : "U"}
              </span>
              <div className="sb-text leading-tight truncate">
                <div className="text-xs font-bold text-white truncate">{user.nama}</div>
                <div className="text-[10px] font-semibold text-cyan-300 capitalize">{user.peran}</div>
              </div>
            </div>

            <form action={logoutAction} className="sb-text m-0 shrink-0">
              <button
                type="submit"
                title="Keluar"
                className="nav-btn p-1.5 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ================= KANAN: TOPBAR + KONTEN ================= */}
      <div className={`flex-1 flex flex-col min-w-0 ${isObField ? "pb-20 lg:pb-6" : "pb-6"}`}>
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="flex lg:hidden items-center gap-2 shrink-0 no-underline">
              <div className="w-8 h-8 rounded-xl bg-[#0A2540] p-1 flex items-center justify-center">
                <img
                  src="/logo.jpg"
                  alt="Logo"
                  className="w-full h-full object-contain rounded-lg bg-white"
                />
              </div>
              <span className="font-extrabold text-sm text-[#0A2540]">ITSB CLEAN</span>
            </Link>

            {topbarLeft ?? (
              <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500 truncate">
                <span className="text-[#0A2540] font-extrabold">ITSB Clean</span>
                <span>/</span>
                <span className="text-slate-700 font-bold truncate">{pageTitle}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {topbarRight}

            <form action={logoutAction} className="m-0 lg:hidden">
              <button
                type="submit"
                className="nav-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-pointer"
              >
                Keluar
              </button>
            </form>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Menu"
              className="nav-btn lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="lg:hidden bg-[#0A2540] text-white px-4 py-3 space-y-1.5 border-b border-slate-800">
            {user.peran === "supervisor" ? (
              <>
                <Link href="/spv" className={mobileLinkClass(pathname === "/spv")}>
                  Dashboard Monitoring
                </Link>
                <Link href="/spv/request" className={mobileLinkClass(pathname === "/spv/request")}>
                  Permintaan Klien
                </Link>
                <Link href="/spv/penugasan" className={mobileLinkClass(pathname === "/spv/penugasan")}>
                  Penugasan OB
                </Link>
                <Link href="/spv/checklist" className={mobileLinkClass(pathname === "/spv/checklist")}>
                  Master Checklist
                </Link>
                <Link href="/spv/pengguna" className={mobileLinkClass(pathname === "/spv/pengguna")}>
                  Kelola Pengguna
                </Link>
              </>
            ) : user.peran === "client" ? (
              <>
                <Link href="/client" className={mobileLinkClass(pathname === "/client")}>
                  Permintaan Saya
                </Link>
                <Link href="/client/ruangan" className={mobileLinkClass(pathname === "/client/ruangan")}>
                  Status Ruangan
                </Link>
              </>
            ) : (
              <Link href="/hari-ini" className={mobileLinkClass(pathname === "/hari-ini")}>
                Tugas Hari Ini
              </Link>
            )}
            <Link href="/panduan" className={mobileLinkClass(pathname === "/panduan")}>
              Panduan Penggunaan
            </Link>
            <Link href="/ganti-password" className={mobileLinkClass(pathname === "/ganti-password")}>
              Ganti Password
            </Link>
          </div>
        )}

        <main className="min-w-0 flex-1 px-4 sm:px-6 pt-4 pb-6 space-y-4">
          {flash && (
            <div
              className={`p-3.5 rounded-xl text-xs font-bold border flex items-center justify-between gap-2.5 ${
                flash.kategori === "ok"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : flash.kategori === "error"
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : "bg-sky-50 text-sky-800 border-sky-200"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    flash.kategori === "ok"
                      ? "bg-emerald-500"
                      : flash.kategori === "error"
                        ? "bg-rose-500"
                        : "bg-sky-500"
                  }`}
                />
                <span>{flash.pesan}</span>
              </div>
              {onDismissFlash && (
                <button
                  type="button"
                  onClick={onDismissFlash}
                  className="nav-btn text-xs font-extrabold opacity-70 hover:opacity-100 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          )}

          {children}
        </main>
      </div>

      {isObField && (
        <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg">
          <Link
            href="/hari-ini"
            className="flex flex-col items-center justify-center py-1 px-4 rounded-xl text-[11px] font-extrabold text-[#0B6B88] bg-cyan-50 no-underline"
          >
            <span>Tugas Hari Ini</span>
          </Link>
          <Link
            href="/ganti-password"
            className="flex flex-col items-center justify-center py-1 px-4 rounded-xl text-[11px] font-bold text-slate-600 hover:bg-slate-100 no-underline"
          >
            <span>Akun &amp; Password</span>
          </Link>
        </nav>
      )}
    </div>
  );
}
