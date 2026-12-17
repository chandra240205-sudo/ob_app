"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { createRequestAction } from "@backend/actions/client";
import { AppShell } from "@/components/layout/AppShell";
import { CustomSelect, type SelectGroup } from "@/components/ui/CustomSelect";
import { compressImageFile } from "@/lib/image-compress";
import {
  STATUS_REQUEST,
  type FlashMessage,
  type Lokasi,
  type RequestPembersihan,
  type RequestStatus,
  type User,
} from "@/types/itsb";

interface ClientOverviewClientProps {
  user: User;
  daftarLokasi: Lokasi[];
  initialRequests: RequestPembersihan[];
  initialLokasiId?: string;
}

export function ClientOverviewClient({
  user,
  daftarLokasi,
  initialRequests,
  initialLokasiId = "",
}: ClientOverviewClientProps) {
  const router = useRouter();
  const [requests, setRequests] = useState<RequestPembersihan[]>(initialRequests);
  const [lokasiId, setLokasiId] = useState(initialLokasiId);
  const [catatan, setCatatan] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<"semua" | RequestStatus>("semua");
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const catatanRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cntMenunggu = requests.filter((r) => r.status === "menunggu").length;
  const cntProses = requests.filter((r) => r.status === "proses").length;
  const cntSelesai = requests.filter((r) => r.status === "selesai").length;

  const gedungGroups: SelectGroup[] = useMemo(() => {
    const grouped = new Map<string, Lokasi[]>();
    for (const l of daftarLokasi) {
      const key = l.gedung || "Area Kampus";
      const arr = grouped.get(key) ?? [];
      arr.push(l);
      grouped.set(key, arr);
    }
    return Array.from(grouped.entries()).map(([label, items]) => ({
      label,
      options: items.map((l) => ({
        value: String(l.id),
        label:
          l.lantai && l.lantai !== "-" && l.lantai !== "semua"
            ? `${l.nama} (Lt. ${l.lantai})`
            : l.nama,
      })),
    }));
  }, [daftarLokasi]);

  const filteredRequests = useMemo(() => {
    if (filterStatus === "semua") return requests;
    return requests.filter((r) => r.status === filterStatus);
  }, [requests, filterStatus]);

  const handleShortcut = (id: number) => {
    setLokasiId(String(id));
    catatanRef.current?.focus();
  };

  const handleProcessFile = async (file: File | undefined) => {
    if (!file) return;
    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file, 1280, 0.82);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFotoFile(compressed.file);
      setPreviewUrl(compressed.previewUrl);
    } catch {
      setFlash({ kategori: "error", pesan: "Berkas bukan gambar yang valid." });
    } finally {
      setIsCompressing(false);
    }
  };

  const resetFoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFotoFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlash(null);
    setIsSubmitting(true);

    try {
      const fd = new FormData();
      fd.set("lokasi_id", lokasiId);
      fd.set("catatan", catatan);
      if (fotoFile) {
        fd.set("foto", fotoFile);
      }

      const res = await createRequestAction(fd);
      if (!res.ok) {
        setFlash({ kategori: "error", pesan: res.message });
        return;
      }

      if (res.ticket) {
        setRequests((prev) => [res.ticket!, ...prev]);
      }
      setCatatan("");
      setLokasiId("");
      resetFoto();
      setFlash({ kategori: "ok", pesan: res.message });
      router.refresh();
    } catch {
      setFlash({ kategori: "error", pesan: "Gagal mengirim permintaan pembersihan." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTanggal = (iso: string) =>
    new Date(iso).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <AppShell
      user={user}
      pageTitle="Permintaan Saya"
      flash={flash}
      onDismissFlash={() => setFlash(null)}
      topbarLeft={
        <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="text-slate-900 font-extrabold">Portal Helpdesk Kebersihan</span>
          <span>&middot;</span>
          <span className="text-[#0B6B88] font-bold">Layanan Cepat Kampus ITSB</span>
        </div>
      }
      topbarRight={
        <Link
          href="/client/ruangan"
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-cyan-50 hover:bg-cyan-100 text-[#084c61] border border-cyan-200 transition no-underline"
        >
          <span>Status Ruangan</span>
          <span>&rarr;</span>
        </Link>
      }
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 text-[10px] font-extrabold uppercase tracking-wider">
              Helpdesk Layanan Kebersihan
            </span>
            <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold tracking-wide">
              Kampus ITSB Deltamas
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 m-0">Halo, {user.nama}</h1>
          <p className="text-sm text-slate-500 m-0 max-w-2xl">
            Ajukan permintaan pembersihan ruangan kampus, lampirkan bukti foto kondisi area, dan pantau progres
            penanganan oleh petugas lapangan secara real-time.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-100 text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-rose-700">{cntMenunggu}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Menunggu</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-100 text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-amber-700">{cntProses}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Diproses</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-center min-w-[92px]">
            <div className="text-xl font-extrabold text-emerald-700">{cntSelesai}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Selesai</div>
          </div>
        </div>
      </div>

      {daftarLokasi.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-xs flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
            Pilih Cepat Area:
          </span>
          {daftarLokasi.slice(0, 6).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => handleShortcut(l.id)}
              className="ws-btn px-3 py-1.5 rounded-full text-xs font-bold bg-slate-50 hover:bg-cyan-50 text-slate-700 hover:text-[#084c61] border border-slate-200 hover:border-cyan-200 transition cursor-pointer"
            >
              + {l.nama}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-base font-extrabold text-slate-900 m-0">Pengajuan Cepat Pembersihan</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 text-[#0B6B88] text-[10px] font-extrabold">
                Form Tiket
              </span>
            </div>
            <p className="text-xs text-slate-500 m-0 mb-4">
              Pilih ruangan per gedung, tuliskan kebutuhan spesifik, dan lampirkan foto kondisi ruangan bila diperlukan.
            </p>

            <form onSubmit={handleSubmit} className="m-0 space-y-4">
              <div>
                <label
                  htmlFor="lokasi_id"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 mt-0"
                >
                  Ruangan (Dikelompokkan per Gedung)
                </label>
                <CustomSelect
                  id="lokasi_id"
                  name="lokasi_id"
                  value={lokasiId}
                  onChange={setLokasiId}
                  options={[{ value: "", label: "-- Pilih Ruangan --" }]}
                  groups={gedungGroups}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="catatan"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 mt-0"
                >
                  Catatan Kebutuhan / Keluhan
                </label>
                <textarea
                  ref={catatanRef}
                  id="catatan"
                  name="catatan"
                  rows={3}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  required
                  placeholder="Contoh: Ruang kelas perlu dibersihkan setelah kegiatan atau ada tumpahan di lantai..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 mt-0">
                  Foto Kondisi Ruangan{" "}
                  <span className="text-slate-400 font-normal normal-case">(Opsional)</span>
                </label>
                <label
                  htmlFor="foto_req"
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    void handleProcessFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`m-0 flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed text-center cursor-pointer transition ${
                    isDragging
                      ? "border-[#0B6B88] bg-cyan-50"
                      : "border-slate-300 hover:border-[#0B6B88] bg-slate-50/70 hover:bg-cyan-50/40"
                  }`}
                >
                  <span className="text-xs font-bold text-[#0B6B88]">
                    {isCompressing
                      ? "Mengompresi gambar..."
                      : "Klik pilih/ambil foto atau seret file ke sini"}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">JPG, PNG, WEBP</span>
                  <input
                    ref={fileInputRef}
                    id="foto_req"
                    type="file"
                    name="foto"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => void handleProcessFile(e.target.files?.[0])}
                  />
                </label>

                {previewUrl && (
                  <div className="mt-3 relative inline-block">
                    <img
                      src={previewUrl}
                      alt="Preview foto"
                      className="max-h-36 rounded-xl border border-slate-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={resetFoto}
                      className="ws-btn mt-1.5 block text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Hapus foto terpilih
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isCompressing}
                className="w-full py-3 text-sm font-bold rounded-xl shadow-xs disabled:opacity-60"
              >
                {isSubmitting ? "Mengirim..." : "Kirim Permintaan"}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0A2540]">
                Panduan Pelaporan Cepat
              </span>
              <span className="text-[11px] font-semibold text-slate-400">Agar cepat diproses</span>
            </div>
            <ul className="text-xs text-slate-600 space-y-1.5 pl-4 m-0 list-disc">
              <li>Sebutkan titik spesifik di dalam ruangan (misalnya baris meja, area papan tulis, toilet, atau koridor).</li>
              <li>Lampirkan foto bila ada tumpahan cairan, sampah menumpuk, atau kondisi darurat sebelum kelas/rapat.</li>
              <li>
                Cek menu <strong className="text-slate-800">Status Ruangan</strong> untuk melihat kondisi kebersihan area secara umum.
              </li>
            </ul>
          </div>
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-extrabold text-slate-900 m-0">Feed Status Tiket Real-Time</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[11px] font-bold">
                {requests.length} tiket
              </span>
            </div>

            {requests.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "semua", label: "Semua" },
                    { key: "menunggu", label: `Menunggu (${cntMenunggu})` },
                    { key: "proses", label: `Diproses (${cntProses})` },
                    { key: "selesai", label: `Selesai (${cntSelesai})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterStatus(tab.key)}
                    className={`ws-btn px-3 py-1 rounded-full text-[11px] transition cursor-pointer ${
                      filterStatus === tab.key
                        ? "font-extrabold bg-[#0A2540] text-white"
                        : "font-bold bg-white hover:bg-cyan-50 text-slate-600 hover:text-[#084c61] border border-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredRequests.length > 0 ? (
            filteredRequests.map((r) => {
              const stepNum = r.status === "selesai" ? 3 : r.status === "proses" ? 2 : 1;
              return (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 m-0">{r.lokasi.nama}</h3>
                      <p className="text-xs text-slate-400 m-0 mt-0.5">
                        {r.lokasi.gedung}
                        {r.lokasi.lantai && r.lokasi.lantai !== "-" && r.lokasi.lantai !== "semua"
                          ? ` · Lt. ${r.lokasi.lantai}`
                          : ""}
                        {" · "}
                        {formatTanggal(r.waktu_buat)}
                      </p>
                    </div>
                    <span className={`chip ${r.status} m-0`}>{STATUS_REQUEST[r.status]}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div
                      className={`p-2 rounded-xl border text-center ${
                        stepNum >= 1
                          ? "bg-cyan-50 border-cyan-200 text-[#084c61]"
                          : "bg-slate-50 border-slate-100 text-slate-400"
                      }`}
                    >
                      <div className="text-[10px] font-extrabold uppercase">1. Menunggu</div>
                    </div>
                    <div
                      className={`p-2 rounded-xl border text-center ${
                        stepNum >= 2
                          ? "bg-amber-50 border-amber-200 text-amber-800"
                          : "bg-slate-50 border-slate-100 text-slate-400"
                      }`}
                    >
                      <div className="text-[10px] font-extrabold uppercase">2. Ditugaskan ke OB</div>
                    </div>
                    <div
                      className={`p-2 rounded-xl border text-center ${
                        stepNum >= 3
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-slate-50 border-slate-100 text-slate-400"
                      }`}
                    >
                      <div className="text-[10px] font-extrabold uppercase">3. Selesai</div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 m-0">
                    &ldquo;{r.catatan}&rdquo;
                  </p>

                  {r.foto_url && (
                    <div>
                      <a href={r.foto_url} target="_blank" rel="noopener noreferrer" className="inline-block">
                        <img
                          src={r.foto_url}
                          alt={`Lampiran ${r.lokasi.nama}`}
                          className="max-h-36 rounded-xl border border-slate-200 object-cover"
                        />
                      </a>
                    </div>
                  )}

                  {r.catatan_selesai && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <strong>Catatan Penyelesaian Supervisor:</strong> {r.catatan_selesai}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <>
              <div className="bg-white rounded-2xl border border-slate-200 p-7 text-center shadow-xs space-y-2">
                <div className="w-11 h-11 rounded-2xl bg-cyan-50 text-[#0B6B88] font-extrabold text-sm flex items-center justify-center mx-auto border border-cyan-100">
                  0
                </div>
                <p className="text-sm font-extrabold text-slate-800 m-0">
                  Belum ada tiket permintaan pembersihan.
                </p>
                <p className="text-xs text-slate-500 m-0 max-w-md mx-auto leading-relaxed">
                  Gunakan formulir <strong>Pengajuan Cepat Pembersihan</strong> di sebelah kiri atau pilih area cepat di
                  atas untuk mengirim laporan baru.
                </p>
              </div>

              <div className="bg-cyan-50/60 rounded-2xl border border-cyan-200/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-[#0A2540]">
                    Butuh cek kondisi ruangan sebelum melapor?
                  </div>
                  <p className="text-xs text-slate-600 m-0">
                    Lihat daftar ruangan dan status kebersihan terbaru di seluruh area kampus.
                  </p>
                </div>
                <Link
                  href="/client/ruangan"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0B6B88] hover:bg-[#084c61] text-white transition no-underline shrink-0"
                >
                  Buka Status Ruangan
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
