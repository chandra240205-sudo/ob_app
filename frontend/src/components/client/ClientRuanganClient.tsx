"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { STATUS_LABEL, type StatusRuanganItem, type User } from "@/types/itsb";

interface ClientRuanganClientProps {
  user: User;
  daftarStatus: StatusRuanganItem[];
  tanggalLabel: string;
}

export function ClientRuanganClient({
  user,
  daftarStatus,
  tanggalLabel,
}: ClientRuanganClientProps) {
  const [mode, setMode] = useState<"all" | "bersih" | "proses">("all");
  const [query, setQuery] = useState("");

  const jmlTotal = daftarStatus.length;
  const jmlBersih = daftarStatus.filter((d) => d.bersih).length;
  const jmlBelumBersih = jmlTotal - jmlBersih;
  const pctBersih = jmlTotal > 0 ? Math.round((jmlBersih / jmlTotal) * 100) : 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return daftarStatus.filter((item) => {
      const matchMode =
        mode === "all" || (mode === "bersih" ? item.bersih : !item.bersih);
      const matchText =
        !q ||
        item.lokasi.nama.toLowerCase().includes(q) ||
        (item.lokasi.gedung ?? "").toLowerCase().includes(q) ||
        (item.petugas ?? "").toLowerCase().includes(q);
      return matchMode && matchText;
    });
  }, [daftarStatus, mode, query]);

  return (
    <AppShell
      user={user}
      pageTitle="Status Ruangan"
      topbarLeft={
        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="text-slate-900 font-extrabold">Pantauan Fasilitas Kampus</span>
          <span>&middot;</span>
          <span className="text-[#0B6B88] font-bold">{tanggalLabel}</span>
        </div>
      }
      topbarRight={
        <Link
          href="/client"
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition no-underline"
        >
          <span>&larr; Permintaan Saya</span>
        </Link>
      }
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:p-6">
        <div>
          <span className="inline-block px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 text-[10px] font-extrabold uppercase tracking-wider mb-2">
            Ketersediaan &amp; Kebersihan Ruangan
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 m-0">
            Status Kebersihan Ruangan
          </h1>
          <p className="text-sm text-slate-500 m-0 mt-1">
            Pantau kesiapan ruang kelas, laboratorium, dan area umum kampus sebelum digunakan.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-emerald-700">{jmlBersih}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Bersih</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-100 text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-amber-700">{jmlBelumBersih}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Proses / Jadwal
            </div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-cyan-50 border border-cyan-100 text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-cyan-800">{pctBersih}%</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Kesiapan</div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { key: "all", label: `Semua (${jmlTotal})`, inactive: "bg-white text-slate-700 border-slate-200 hover:bg-slate-50" },
              { key: "bersih", label: `Bersih / Siap (${jmlBersih})`, inactive: "bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50" },
              { key: "proses", label: `Dalam Proses / Terjadwal (${jmlBelumBersih})`, inactive: "bg-white text-slate-700 border-slate-200 hover:bg-slate-50" },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setMode(pill.key)}
              className={`ws-btn shrink-0 px-4 py-2 rounded-full text-xs border cursor-pointer transition ${
                mode === pill.key
                  ? "font-extrabold bg-[#0B6B88] text-white border-[#0B6B88] shadow-xs"
                  : `font-bold ${pill.inactive}`
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari ruangan atau gedung..."
          className="w-full sm:w-64 py-2 px-3.5 text-xs rounded-xl"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.length > 0 ? (
          filtered.map((item) => (
            <div
              key={item.lokasi.id}
              className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between gap-3.5 transition ${
                item.bersih
                  ? "border-emerald-200 border-t-4 border-t-emerald-500"
                  : "border-slate-200 border-t-4 border-t-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 m-0">{item.lokasi.nama}</h2>
                  <p className="text-xs text-slate-400 m-0 mt-0.5">
                    {item.lokasi.gedung}
                    {item.lokasi.lantai && item.lokasi.lantai !== "-" && item.lokasi.lantai !== "semua"
                      ? ` · Lantai ${item.lokasi.lantai}`
                      : ""}
                  </p>
                </div>

                {item.bersih ? (
                  <span className="chip selesai m-0">Bersih / Siap</span>
                ) : item.status ? (
                  <span className={`chip ${item.status} m-0`}>{STATUS_LABEL[item.status]}</span>
                ) : (
                  <span className="chip m-0">Terjadwal</span>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Petugas: <strong className="text-slate-700">{item.petugas ?? "-"}</strong>
                </span>
                {item.progress_text ? (
                  <span className="font-bold text-[#0B6B88]">{item.progress_text}</span>
                ) : (
                  <Link
                    href={`/client?lokasi_id=${item.lokasi.id}`}
                    className="font-bold text-[#0B6B88] hover:underline no-underline"
                  >
                    Ajukan Pembersihan &rarr;
                  </Link>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700 m-0">
              Tidak ada data status ruangan yang cocok.
            </p>
            <div className="pt-2">
              <Link href="/client" className="btn small no-underline">
                Buat Permintaan Pembersihan &rarr;
              </Link>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
