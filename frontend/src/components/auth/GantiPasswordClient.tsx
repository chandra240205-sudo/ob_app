"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { gantiPasswordAction } from "@backend/actions/auth";
import { AppShell } from "@/components/layout/AppShell";
import type { FlashMessage, User } from "@/types/itsb";

export function GantiPasswordClient({ user }: { user: User }) {
  const router = useRouter();
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [vis, setVis] = useState({ lama: false, baru: false, ulang: false });
  const [pending, setPending] = useState(false);
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlash(null);
    setPending(true);
    try {
      const res = await gantiPasswordAction({ lama, baru, ulang });
      if (!res.ok) {
        setFlash({ kategori: "error", pesan: res.message });
        return;
      }
      setFlash({ kategori: "ok", pesan: res.message });
      if (res.redirectTo) {
        router.push(res.redirectTo);
        router.refresh();
      }
    } catch {
      setFlash({ kategori: "error", pesan: "Gagal menyimpan password baru." });
    } finally {
      setPending(false);
    }
  };

  const eyeIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );

  return (
    <AppShell user={user} pageTitle="Ganti Password" flash={flash} onDismissFlash={() => setFlash(null)}>
      <div className="max-w-md mx-auto my-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-[#0a2540] via-[#084c61] to-[#0b6b88] text-white">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-cyan-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-xl font-extrabold m-0">Ganti Password</h1>
            <p className="text-xs text-cyan-100 m-0 mt-1">
              Perbarui kata sandi akun <strong className="text-white">{user.username}</strong> secara berkala
            </p>
          </div>

          <div className="p-6">
            {user.must_change && (
              <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                <strong>Keamanan Akun:</strong> Password awal wajib diganti terlebih dahulu sebelum Anda dapat mengakses menu aplikasi.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 m-0">
              <div>
                <label htmlFor="pwLama" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Password Lama
                </label>
                <div className="relative">
                  <input
                    id="pwLama"
                    type={vis.lama ? "text" : "password"}
                    value={lama}
                    onChange={(e) => setLama(e.target.value)}
                    autoComplete="current-password"
                    required
                    placeholder="Masukkan password saat ini"
                    className="w-full pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setVis((v) => ({ ...v, lama: !v.lama }))}
                    aria-label="Tampilkan password lama"
                    className="nav-btn absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {eyeIcon}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="pwBaru" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Password Baru (Min. 8 Karakter)
                </label>
                <div className="relative">
                  <input
                    id="pwBaru"
                    type={vis.baru ? "text" : "password"}
                    value={baru}
                    onChange={(e) => setBaru(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Minimal 8 karakter"
                    className="w-full pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setVis((v) => ({ ...v, baru: !v.baru }))}
                    aria-label="Tampilkan password baru"
                    className="nav-btn absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {eyeIcon}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="pwUlang" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Konfirmasi Password Baru
                </label>
                <div className="relative">
                  <input
                    id="pwUlang"
                    type={vis.ulang ? "text" : "password"}
                    value={ulang}
                    onChange={(e) => setUlang(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Ketik ulang password baru"
                    className="w-full pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setVis((v) => ({ ...v, ulang: !v.ulang }))}
                    aria-label="Tampilkan konfirmasi password"
                    className="nav-btn absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {eyeIcon}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button type="submit" disabled={pending} className="w-full py-3 text-sm font-bold rounded-xl shadow-sm">
                  {pending ? "Menyimpan..." : "Simpan Password Baru"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
