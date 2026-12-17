"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { STATUS_LABEL, type Laporan, type User } from "@/types/itsb";

interface HariIniClientProps {
  user: User;
  daftar: Laporan[];
  reqAktifLokasiIds: number[];
  tanggalLabel: string;
}

export function HariIniClient({
  user,
  daftar,
  reqAktifLokasiIds,
  tanggalLabel,
}: HariIniClientProps) {
  const [mode, setMode] = useState<"all" | "belum" | "revisi" | "khusus">("all");
  const [query, setQuery] = useState("");

  const totalTugas = daftar.length;
  const selesaiTugas = daftar.filter(
    (l) => l.status === "selesai" || l.status === "dicek"
  ).length;
  const belumTugas = daftar.filter((l) => l.status === "belum").length;
  const pctTugas = totalTugas > 0 ? Math.round((selesaiTugas / totalTugas) * 100) : 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return daftar.filter((l) => {
      const isDone = l.status === "selesai" || l.status === "dicek";
      const isRevisi = Boolean(l.catatan_spv && !isDone) || l.status === "dicek";
      const isKhusus = reqAktifLokasiIds.includes(l.lokasi_id);

      let matchMode = true;
      if (mode === "belum") matchMode = l.status === "belum";
      else if (mode === "revisi") matchMode = isRevisi;
      else if (mode === "khusus") matchMode = isKhusus;

      const matchText =
        !q ||
        l.lokasi.nama.toLowerCase().includes(q) ||
        (l.lokasi.gedung ?? "").toLowerCase().includes(q);

      return matchMode && matchText;
    });
  }, [daftar, mode, query, reqAktifLokasiIds]);

  return (
    <AppShell
      user={user}
      pageTitle="Tugas Hari Ini"
      topbarLeft={
        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="text-slate-900 font-extrabold">Operasional Lapangan</span>
          <span>&middot;</span>
          <span className="text-[#0B6B88] font-bold">{tanggalLabel}</span>
        </div>
      }
    >
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:p-6">
          <div>
            <span className="inline-block px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Jadwal Kebersihan Harian
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 m-0">
              Halo, {user.nama}
            </h1>
            <p className="text-sm text-slate-500 m-0 mt-1">
              {tanggalLabel} &middot; Pastikan seluruh checklist &amp; foto bukti terunggah.
            </p>
          </div>

          <div className="flex items-center gap-3.5 bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl self-start sm:self-auto shrink-0">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="#e2e8f0" strokeWidth="3.5" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="#0B6B88"
                  strokeWidth="3.5"
                  strokeDasharray={`${(pctTugas * 0.942).toFixed(1)}, 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-xs font-extrabold text-slate-800">{pctTugas}%</span>
            </div>
            <div className="text-xs leading-snug">
              <span className="font-extrabold text-sm block">
                {selesaiTugas} dari {totalTugas} Ruangan
              </span>
              <span className="text-cyan-800">Target hari ini</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Total Tugas
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalTugas}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              Selesai
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 mt-1">{selesaiTugas}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
              Belum / Revisi
            </div>
            <div className="text-2xl font-extrabold text-amber-600 mt-1">
              {totalTugas - selesaiTugas}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { key: "all", label: `Semua (${totalTugas})`, inactive: "bg-white text-slate-700 border-slate-200 hover:bg-slate-50" },
                { key: "belum", label: `Belum Dikerjakan (${belumTugas})`, inactive: "bg-white text-slate-700 border-slate-200 hover:bg-slate-50" },
                { key: "revisi", label: "Perlu Revisi", inactive: "bg-white text-rose-700 border-rose-200 hover:bg-rose-50" },
                { key: "khusus", label: "Permintaan Khusus", inactive: "bg-white text-amber-800 border-amber-200 hover:bg-amber-50" },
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
            placeholder="Cari ruangan..."
            className="w-full sm:w-56 py-2 px-3.5 text-xs rounded-xl"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.length > 0 ? (
            filtered.map((l) => {
              const doneCnt = l.items.filter((it) => it.selesai).length;
              const totCnt = l.items.length;
              const cardPct = totCnt > 0 ? Math.round((doneCnt / totCnt) * 100) : 0;
              const isDone = l.status === "selesai" || l.status === "dicek";
              const isRevisi = Boolean(l.catatan_spv && !isDone) || l.status === "dicek";
              const isKhusus = reqAktifLokasiIds.includes(l.lokasi_id);

              const topBorder = isKhusus
                ? "border-t-4 border-t-amber-400"
                : isRevisi
                  ? "border-t-4 border-t-rose-500"
                  : isDone
                    ? "border-t-4 border-t-emerald-500"
                    : "border-t-4 border-t-[#0B6B88]";

              return (
                <div
                  key={l.id}
                  className={`bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between overflow-hidden ${topBorder}`}
                >
                  <div className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                          <span className={`chip ${l.status} m-0`}>{STATUS_LABEL[l.status]}</span>
                          {isKhusus && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900">
                              Permintaan Klien
                            </span>
                          )}
                          {isRevisi && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">
                              Perlu Revisi
                            </span>
                          )}
                        </div>
                        <h2 className="text-base font-extrabold text-slate-900 m-0">{l.lokasi.nama}</h2>
                        <p className="text-xs text-slate-500 m-0 mt-0.5">
                          {l.lokasi.gedung}
                          {l.lokasi.lantai && l.lokasi.lantai !== "-" && l.lokasi.lantai !== "semua"
                            ? ` · Lantai ${l.lokasi.lantai}`
                            : ""}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-[#0B6B88] bg-cyan-50 px-2.5 py-1 rounded-lg">
                        {cardPct}%
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                        <span>
                          Checklist: <strong className="text-slate-800">{doneCnt}/{totCnt}</strong>
                        </span>
                        <span>
                          Foto bukti: <strong className="text-slate-800">{l.fotos.length}</strong>
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isDone ? "bg-emerald-500" : "bg-[#0B6B88]"}`}
                          style={{ width: `${cardPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-1">
                    <Link
                      href={`/laporan/${l.id}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#0B6B88] hover:bg-[#084c61] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition no-underline"
                    >
                      <span>Buka Checklist &amp; Laporan</span>
                      <span>&rarr;</span>
                    </Link>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <p className="text-sm font-semibold text-slate-500 m-0">
                Belum ada tugas untuk Anda hari ini. Mintalah supervisor mengisi menu Penugasan.
              </p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
