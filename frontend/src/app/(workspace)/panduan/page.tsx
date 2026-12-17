import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { requireUser } from "@backend/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panduan Penggunaan",
};

export default async function PanduanPage() {
  const user = await requireUser();

  const roleLabel =
    user.peran === "supervisor"
      ? "Peran Supervisor"
      : user.peran === "client"
        ? "Peran Client"
        : "Peran Petugas OB";

  return (
    <AppShell
      user={user}
      pageTitle="Panduan Penggunaan"
      topbarLeft={
        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="text-slate-900 font-extrabold">Panduan Penggunaan</span>
          <span>&middot;</span>
          <span className="text-[#0B6B88] font-bold">{roleLabel}</span>
        </div>
      }
    >
      {user.peran === "supervisor" ? (
        <>
          <div className="bg-gradient-to-r from-[#0A2540] via-[#0d3559] to-[#0B6B88] rounded-3xl p-5 sm:p-6 text-white shadow-sm">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-cyan-200 text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Panduan Supervisor
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight m-0">
              Panduan Operasional Supervisor
            </h1>
            <p className="text-xs sm:text-sm text-cyan-100/85 m-0 mt-1">
              Alur pemantauan kebersihan harian, penugasan petugas lapangan, penanganan tiket klien, dan
              pengelolaan data master.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B6B88]">
                  1. Command Center
                </span>
                <Link href="/spv" className="text-xs font-bold text-[#0B6B88] hover:underline no-underline">
                  Buka Dashboard
                </Link>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 m-0">Monitoring Harian Ruangan</h2>
              <ul className="text-xs text-slate-600 space-y-1.5 pl-4 m-0 list-disc leading-relaxed">
                <li>
                  Pilih tanggal laporan dan gunakan kolom pencarian atau filter gedung untuk mengecek status
                  kebersihan tiap ruangan.
                </li>
                <li>
                  Perhatikan kartu peringatan di bagian atas untuk segera menindaklanjuti ruangan yang belum
                  mendapat tugas OB.
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B6B88]">
                  2. Tiket Masuk
                </span>
                <Link href="/spv/request" className="text-xs font-bold text-[#0B6B88] hover:underline no-underline">
                  Buka Permintaan
                </Link>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 m-0">
                Tindak Lanjut Permintaan Klien
              </h2>
              <ul className="text-xs text-slate-600 space-y-1.5 pl-4 m-0 list-disc leading-relaxed">
                <li>Periksa lokasi ruangan, catatan keluhan, serta lampiran foto dari klien.</li>
                <li>
                  Tugaskan petugas OB ke lokasi tersebut dan isi catatan penyelesaian setelah pekerjaan tuntas.
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B6B88]">
                  3. Operasional &amp; Master
                </span>
                <Link href="/spv/penugasan" className="text-xs font-bold text-[#0B6B88] hover:underline no-underline">
                  Atur Penugasan
                </Link>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 m-0">
                Penugasan OB &amp; Master Checklist
              </h2>
              <ul className="text-xs text-slate-600 space-y-1.5 pl-4 m-0 list-disc leading-relaxed">
                <li>Bagikan jadwal dan tanggung jawab ruangan harian kepada masing-masing petugas OB.</li>
                <li>
                  Perbarui standar item pemeriksaan kebersihan per area melalui menu{" "}
                  <strong>Master Checklist</strong>.
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B6B88]">
                  4. Manajemen Akun
                </span>
                <Link href="/spv/pengguna" className="text-xs font-bold text-[#0B6B88] hover:underline no-underline">
                  Kelola Pengguna
                </Link>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 m-0">
                Pengelolaan Pengguna &amp; Reset Password
              </h2>
              <ul className="text-xs text-slate-600 space-y-1.5 pl-4 m-0 list-disc leading-relaxed">
                <li>Kelola akun Supervisor, Petugas OB, maupun Client di kampus ITSB.</li>
                <li>Bantu reset password ke password awal apabila ada pengguna yang lupa kata sandi.</li>
              </ul>
            </div>
          </div>
        </>
      ) : user.peran === "client" ? (
        <>
          <div className="bg-gradient-to-r from-[#0A2540] via-[#0d3559] to-[#0B6B88] rounded-3xl p-5 sm:p-6 text-white shadow-sm">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-cyan-200 text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Panduan Layanan Klien
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight m-0">
              Panduan Penggunaan Helpdesk Kebersihan
            </h1>
            <p className="text-xs sm:text-sm text-cyan-100/85 m-0 mt-1">
              Langkah mudah mengajukan permintaan pembersihan ruangan kampus dan memantau status pengerjaannya.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-50 text-[#0B6B88] text-[10px] font-extrabold">
                Langkah 1
              </span>
              <h2 className="text-base font-extrabold text-slate-900 m-0">Buat Permintaan Pembersihan</h2>
              <p className="text-xs text-slate-600 leading-relaxed m-0">
                Buka menu <strong>Permintaan Saya</strong>, pilih ruangan per gedung (atau gunakan tombol{" "}
                <em>Pilih Cepat Area</em>), tulis kebutuhan pembersihan secara spesifik, dan unggah foto kondisi
                bila ada.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-extrabold">
                Langkah 2
              </span>
              <h2 className="text-base font-extrabold text-slate-900 m-0">Pantau Progres Tiket</h2>
              <p className="text-xs text-slate-600 leading-relaxed m-0">
                Cek status tiket secara langsung pada <strong>Feed Status Tiket Real-Time</strong> mulai dari
                tahap <em>Menunggu</em>, <em>Ditugaskan ke OB</em>, hingga <em>Selesai</em>.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-extrabold">
                Langkah 3
              </span>
              <h2 className="text-base font-extrabold text-slate-900 m-0">
                Cek Status Kebersihan Ruangan
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed m-0">
                Buka menu <strong>Status Kebersihan Ruangan</strong> untuk melihat kondisi kebersihan ruangan di
                seluruh area kampus sebelum maupun sesudah pembersihan dilakukan.
              </p>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="bg-gradient-to-r from-[#0A2540] via-[#0d3559] to-[#0B6B88] rounded-3xl p-5 sm:p-6 text-white shadow-sm">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-cyan-200 text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Panduan Petugas Lapangan
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight m-0">
              Panduan Kerja Harian Petugas OB
            </h1>
            <p className="text-xs sm:text-sm text-cyan-100/85 m-0 mt-1">
              Alur pelaksanaan tugas kebersihan harian, pengisian checklist ruangan, dan pelaporan hasil kerja.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-50 text-[#0B6B88] text-[10px] font-extrabold">
                Langkah 1
              </span>
              <h2 className="text-base font-extrabold text-slate-900 m-0">Cek Daftar Tugas Hari Ini</h2>
              <p className="text-xs text-slate-600 leading-relaxed m-0">
                Masuk ke menu <strong>Tugas Hari Ini</strong> untuk melihat daftar ruangan yang ditugaskan kepada
                Anda pada hari berjalan beserta prioritas pengerjaannya.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-extrabold">
                Langkah 2
              </span>
              <h2 className="text-base font-extrabold text-slate-900 m-0">Bersihkan Sesuai Checklist</h2>
              <p className="text-xs text-slate-600 leading-relaxed m-0">
                Lakukan pembersihan di lokasi ruangan dan centang seluruh poin pekerjaan pada formulir checklist
                sesuai standar kebersihan ruangan tersebut.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-extrabold">
                Langkah 3
              </span>
              <h2 className="text-base font-extrabold text-slate-900 m-0">Simpan Laporan &amp; Catatan</h2>
              <p className="text-xs text-slate-600 leading-relaxed m-0">
                Tambahkan catatan lapangan atau bukti foto apabila diperlukan, lalu kirim laporan agar status
                ruangan langsung tercatat selesai di dashboard Supervisor.
              </p>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
