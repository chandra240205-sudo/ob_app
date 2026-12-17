"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { loginAction } from "@backend/actions/auth";

export function LoginClient() {
  const router = useRouter();
  const usernameRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showLogo, setShowLogo] = useState(true);
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isiDemo = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setErrorMsg(null);
    usernameRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPending(true);
    try {
      const res = await loginAction(username, password);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      router.push(res.redirectTo || "/");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan saat masuk. Coba lagi.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fa] text-slate-800 flex">
      {/* ================= PANEL KIRI: BRANDING & SUASANA KAMPUS ITSB ================= */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#0a2540] via-[#084c61] to-[#0b6b88] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-cyan-300/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-12 right-0 w-80 h-80 bg-amber-200/10 rounded-full blur-3xl pointer-events-none" />

        <svg
          className="absolute bottom-0 left-0 right-0 w-full h-72 pointer-events-none"
          viewBox="0 0 800 300"
          fill="none"
          preserveAspectRatio="xMidYMax slice"
        >
          <path d="M0 300 V215 H90 V180 H190 V215 H610 V180 H710 V215 H800 V300 Z" fill="#041923" opacity="0.5" />
          <path d="M55 300 V190 H185 V145 L250 110 H550 L615 145 V190 H745 V300 Z" fill="#052330" opacity="0.82" />
          <path d="M185 145 L250 110 H550 L615 145" stroke="#67e8f9" strokeOpacity="0.32" strokeWidth="2.5" />
          <g fill="#67e8f9" opacity="0.22">
            <rect x="230" y="158" width="38" height="15" rx="2" />
            <rect x="282" y="158" width="38" height="15" rx="2" />
            <rect x="334" y="158" width="38" height="15" rx="2" />
            <rect x="428" y="158" width="38" height="15" rx="2" />
            <rect x="480" y="158" width="38" height="15" rx="2" />
            <rect x="532" y="158" width="38" height="15" rx="2" />
            <rect x="230" y="184" width="38" height="15" rx="2" />
            <rect x="282" y="184" width="38" height="15" rx="2" />
            <rect x="334" y="184" width="38" height="15" rx="2" />
            <rect x="428" y="184" width="38" height="15" rx="2" />
            <rect x="480" y="184" width="38" height="15" rx="2" />
            <rect x="532" y="184" width="38" height="15" rx="2" />
          </g>
          <rect x="382" y="158" width="36" height="90" rx="3" fill="#67e8f9" opacity="0.28" />
        </svg>

        <div className="relative z-10 flex items-center gap-3">
          <div className="bg-white p-2 rounded-xl shadow-md">
            {showLogo && (
              <img
                src="/logo.jpg"
                onError={() => setShowLogo(false)}
                alt="Logo ITSB Clean"
                className="w-8 h-8 object-contain"
              />
            )}
          </div>
          <span className="text-xl font-extrabold tracking-wide">ITSB CLEAN</span>
        </div>

        <div className="relative z-10 max-w-md -mt-10">
          <span className="inline-block px-3.5 py-1 text-xs font-bold tracking-wider uppercase bg-white/10 backdrop-blur-sm border border-white/20 rounded-full mb-4">
            Institut Teknologi Sains Bandung
          </span>
          <h1 className="text-3xl font-extrabold leading-snug mb-4">
            Lingkungan Kampus Bersih, Nyaman, dan Terpantau.
          </h1>
          <p className="text-cyan-100/90 text-sm leading-relaxed">
            Sistem terpadu untuk pengelolaan jadwal kebersihan, pelaporan harian petugas lapangan, serta
            pemantauan standar fasilitas di seluruh area kampus.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-cyan-100/80 border-t border-white/15 pt-5">
          <span>Sistem Manajemen Kebersihan &amp; Perawatan</span>
          <span className="font-semibold text-white">ITSB Deltamas</span>
        </div>
      </div>

      {/* ================= PANEL KANAN: FORM LOGIN & AKUN UJI COBA ================= */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-5 sm:p-10 overflow-y-auto">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200/80 p-7 sm:p-9">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200/80 shadow-xs mb-3">
              {showLogo && (
                <img
                  src="/logo.jpg"
                  onError={() => setShowLogo(false)}
                  alt="Logo"
                  className="w-10 h-10 object-contain"
                />
              )}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Selamat Datang</h2>
            <p className="text-sm text-slate-500 mt-1">
              Masuk ke akun <span className="font-bold text-[#0B6B88]">ITSB CLEAN</span> Anda
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3 rounded-xl text-xs font-semibold border bg-rose-50 text-rose-700 border-rose-200">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-bold text-slate-700 mb-1.5 mt-0">
                Username
              </label>
              <input
                ref={usernameRef}
                type="text"
                id="username"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                placeholder="Masukkan username Anda"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6B88]/30 focus:border-[#0B6B88] transition"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-bold text-slate-700 mb-1.5 mt-0">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Masukkan password"
                  className="w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6B88]/30 focus:border-[#0B6B88] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Lihat password"
                  className="nav-btn absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className={`w-5 h-5 ${showPassword ? "text-[#0B6B88]" : ""}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="ws-btn w-full py-3 px-4 bg-[#0B6B88] hover:bg-[#084c61] disabled:opacity-60 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-md shadow-[#0B6B88]/25 transition cursor-pointer"
            >
              {pending ? "Memproses..." : "Masuk ke Sistem"}
            </button>
          </form>

          <div className="mt-6 p-4 rounded-2xl bg-cyan-50/70 border border-cyan-200/80">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-extrabold text-[#0B6B88] uppercase tracking-wider flex items-center gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                Akun Uji Coba (Demo)
              </span>
              <span className="text-[11px] font-medium text-slate-500">Klik untuk isi</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => isiDemo("admin", "admin123")}
                className="ws-btn text-left p-2.5 rounded-xl bg-white hover:bg-cyan-50 border border-slate-200 hover:border-[#0B6B88] shadow-xs transition group cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-extrabold text-[#0B6B88]">Admin / SPV</span>
                  <span className="text-[10px] text-slate-400 group-hover:text-[#0B6B88] font-bold">&rarr;</span>
                </div>
                <div className="text-[11px] text-slate-600 leading-tight">
                  User: <strong className="font-bold text-slate-900">admin</strong>
                </div>
                <div className="text-[11px] text-slate-600 leading-tight mt-0.5">
                  Pass: <strong className="font-bold text-slate-900">admin123</strong>
                </div>
              </button>

              <button
                type="button"
                onClick={() => isiDemo("indri", "admin123")}
                className="ws-btn text-left p-2.5 rounded-xl bg-white hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-500 shadow-xs transition group cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-extrabold text-emerald-700">Petugas OB</span>
                  <span className="text-[10px] text-slate-400 group-hover:text-emerald-600 font-bold">&rarr;</span>
                </div>
                <div className="text-[11px] text-slate-600 leading-tight">
                  User: <strong className="font-bold text-slate-900">indri</strong>
                </div>
                <div className="text-[11px] text-slate-600 leading-tight mt-0.5">
                  Pass: <strong className="font-bold text-slate-900">admin123</strong>
                </div>
              </button>

              <button
                type="button"
                onClick={() => isiDemo("client", "admin123")}
                className="ws-btn text-left p-2.5 rounded-xl bg-white hover:bg-amber-50/70 border border-slate-200 hover:border-amber-500 shadow-xs transition group cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-extrabold text-amber-700">Client</span>
                  <span className="text-[10px] text-slate-400 group-hover:text-amber-600 font-bold">&rarr;</span>
                </div>
                <div className="text-[11px] text-slate-600 leading-tight">
                  User: <strong className="font-bold text-slate-900">client</strong>
                </div>
                <div className="text-[11px] text-slate-600 leading-tight mt-0.5">
                  Pass: <strong className="font-bold text-slate-900">admin123</strong>
                </div>
              </button>
            </div>
          </div>

          <div className="mt-5 text-center text-sm text-slate-600">
            Belum punya akun?{" "}
            <Link href="/register" className="font-bold text-[#0B6B88] hover:underline">
              Daftar di sini
            </Link>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
            <p className="text-xs text-slate-500 leading-relaxed m-0">
              Lupa password? Hubungi <span className="font-semibold text-slate-700">Supervisor (SPV)</span> untuk
              mereset akun ke password awal.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
