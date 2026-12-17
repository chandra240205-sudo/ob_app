"use client";

import Link from "next/link";
import { useState } from "react";
import { registerAction } from "@backend/actions/auth";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { FlashMessage } from "@/types/itsb";

export function RegisterClient() {
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [peranPilihan, setPeranPilihan] = useState("client");
  const [password, setPassword] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [pending, setPending] = useState(false);
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlash(null);
    setPending(true);
    try {
      const res = await registerAction({
        nama,
        username,
        peranPilihan,
        password,
        konfirmasi,
      });
      setFlash({ kategori: res.ok ? "ok" : "error", pesan: res.message });
      if (res.ok) {
        setNama("");
        setUsername("");
        setPassword("");
        setKonfirmasi("");
      }
    } catch {
      setFlash({ kategori: "error", pesan: "Gagal mendaftarkan akun. Coba lagi." });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fa] text-slate-800 flex">
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-[#0a2540] via-[#084c61] to-[#0b6b88] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-cyan-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="bg-white p-2 rounded-xl shadow-md">
            <img src="/logo.jpg" alt="Logo ITSB Clean" className="w-8 h-8 object-contain" />
          </div>
          <span className="text-xl font-extrabold tracking-wide">ITSB CLEAN</span>
        </div>

        <div className="relative z-10 max-w-sm">
          <span className="inline-block px-3.5 py-1 text-xs font-bold tracking-wider uppercase bg-white/10 border border-white/20 rounded-full mb-4">
            Registrasi Akun
          </span>
          <h1 className="text-3xl font-extrabold leading-snug mb-3">
            Bergabung dalam Operasional Kebersihan Kampus.
          </h1>
          <p className="text-cyan-100/90 text-sm leading-relaxed">
            Buat akun untuk mengajukan permintaan layanan ruangan atau menjalankan tugas perawatan area kampus ITSB.
          </p>
        </div>

        <div className="relative z-10 text-xs text-cyan-100/80 border-t border-white/15 pt-5">
          Institut Teknologi Sains Bandung &middot; Deltamas
        </div>
      </div>

      <div className="w-full lg:w-7/12 flex items-center justify-center p-5 sm:p-10 overflow-y-auto">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200/80 p-7 sm:p-9">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200/80 shadow-xs mb-3">
              <img src="/logo.jpg" alt="Logo" className="w-10 h-10 object-contain" />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Daftar Akun Baru</h2>
            <p className="text-sm text-slate-500 mt-1">
              Buat akun untuk mengakses aplikasi <span className="font-bold text-[#0B6B88]">ITSB CLEAN</span>
            </p>
          </div>

          {flash && (
            <div
              className={`mb-5 p-3 rounded-xl text-xs font-semibold border ${
                flash.kategori === "ok"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              {flash.pesan}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="nama" className="block text-sm font-bold text-slate-700 mb-1.5 mt-0">
                Nama Lengkap
              </label>
              <input
                id="nama"
                name="nama"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
                autoFocus
                placeholder="Contoh: Budi Santoso"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6B88]/30 focus:border-[#0B6B88] transition"
              />
            </div>

            <div>
              <label htmlFor="username" className="block text-sm font-bold text-slate-700 mb-1.5 mt-0">
                Username
              </label>
              <input
                id="username"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoCapitalize="none"
                required
                placeholder="Contoh: budi"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6B88]/30 focus:border-[#0B6B88] transition"
              />
              <p className="text-xs text-slate-400 mt-1 mb-0">Gunakan huruf kecil atau angka tanpa spasi.</p>
            </div>

            <div>
              <label htmlFor="peran_pilihan" className="block text-sm font-bold text-slate-700 mb-1.5 mt-0">
                Peran / Jabatan
              </label>
              <CustomSelect
                id="peran_pilihan"
                name="peran_pilihan"
                value={peranPilihan}
                onChange={setPeranPilihan}
                options={[
                  { value: "client", label: "Client (Pengguna Ruangan / Klien)" },
                  { value: "ob_cleaning", label: "Crew OB (Cleaning)" },
                  { value: "ob_taman", label: "Gardener (Taman)" },
                ]}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-bold text-slate-700 mb-1.5 mt-0">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6B88]/30 focus:border-[#0B6B88] transition"
              />
            </div>

            <div>
              <label htmlFor="konfirmasi_password" className="block text-sm font-bold text-slate-700 mb-1.5 mt-0">
                Ulangi Password
              </label>
              <input
                id="konfirmasi_password"
                name="konfirmasi_password"
                type="password"
                value={konfirmasi}
                onChange={(e) => setKonfirmasi(e.target.value)}
                required
                minLength={6}
                placeholder="Ulangi password"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B6B88]/30 focus:border-[#0B6B88] transition"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="ws-btn w-full py-3 px-4 bg-[#0B6B88] hover:bg-[#084c61] disabled:opacity-60 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-md shadow-[#0B6B88]/25 transition cursor-pointer"
            >
              {pending ? "Mendaftarkan..." : "Daftar Akun"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-600">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-bold text-[#0B6B88] hover:underline">
              Masuk di sini
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
