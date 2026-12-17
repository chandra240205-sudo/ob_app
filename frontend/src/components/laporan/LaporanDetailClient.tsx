"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  hapusFotoLaporanAction,
  reviewSpvAction,
  simpanCatatanObAction,
  simpanChecklistAction,
  uploadFotoLaporanAction,
} from "@backend/actions/laporan";
import { AppShell } from "@/components/layout/AppShell";
import { BackLink } from "@/components/ui/BackLink";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { compressImageFile } from "@/lib/image-compress";
import {
  STATUS_LABEL,
  STATUS_REQUEST,
  type FlashMessage,
  type Laporan,
  type LaporanStatus,
  type RequestPembersihan,
  type User,
} from "@/types/itsb";

interface LaporanDetailClientProps {
  user: User;
  initialLaporan: Laporan;
  reqRuangan: RequestPembersihan[];
}

export function LaporanDetailClient({
  user,
  initialLaporan,
  reqRuangan,
}: LaporanDetailClientProps) {
  const router = useRouter();
  const [lap, setLap] = useState<Laporan>(initialLaporan);
  const [catatanOb, setCatatanOb] = useState(initialLaporan.catatan_ob ?? "");
  const [reviewStatus, setReviewStatus] = useState<LaporanStatus>(initialLaporan.status);
  const [catatanSpv, setCatatanSpv] = useState(initialLaporan.catatan_spv ?? "");
  const [selectedFotoFile, setSelectedFotoFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const doneItems = lap.items.filter((i) => i.selesai).length;
  const totalItems = lap.items.length;
  const pctItems = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  const canEditOb =
    user.peran === "supervisor" ||
    (user.id === lap.user_id && (lap.status === "belum" || lap.status === "proses"));

  const toggleItem = (itemId: number) => {
    if (!canEditOb) return;
    setLap((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId ? { ...it, selesai: !it.selesai } : it
      ),
    }));
  };

  const handleSimpanChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const checkedIds = lap.items.filter((i) => i.selesai).map((i) => i.id);
      const res = await simpanChecklistAction(lap.id, checkedIds);
      if (!res.ok) {
        setFlash({ kategori: "error", pesan: res.message });
        return;
      }
      if (res.status) {
        setLap((prev) => ({ ...prev, status: res.status as LaporanStatus }));
      }
      setFlash({ kategori: "ok", pesan: res.message });
      router.refresh();
    } catch {
      setFlash({ kategori: "error", pesan: "Gagal menyimpan checklist." });
    } finally {
      setBusy(false);
    }
  };

  const handleUploadFoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFotoFile) return;
    setBusy(true);
    try {
      const compressed = await compressImageFile(selectedFotoFile, 1280, 0.78);
      const fd = new FormData();
      fd.set("foto", compressed.file);
      fd.set("jenis", "after");

      const res = await uploadFotoLaporanAction(lap.id, fd);
      if (!res.ok || !res.foto) {
        setFlash({ kategori: "error", pesan: res.message });
        return;
      }
      setLap((prev) => ({
        ...prev,
        status: prev.status === "belum" ? "proses" : prev.status,
        fotos: [...prev.fotos, res.foto!],
      }));
      setSelectedFotoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setFlash({ kategori: "ok", pesan: res.message });
      router.refresh();
    } catch {
      setFlash({ kategori: "error", pesan: "Berkas bukan gambar yang valid atau gagal unggah." });
    } finally {
      setBusy(false);
    }
  };

  const handleHapusFoto = async (fotoId: number) => {
    if (!window.confirm("Hapus foto dokumentasi ini?")) return;
    setBusy(true);
    try {
      const res = await hapusFotoLaporanAction(lap.id, fotoId);
      if (!res.ok) {
        setFlash({ kategori: "error", pesan: res.message });
        return;
      }
      setLap((prev) => ({
        ...prev,
        fotos: prev.fotos.filter((f) => f.id !== fotoId),
      }));
      setFlash({ kategori: "ok", pesan: res.message });
      router.refresh();
    } catch {
      setFlash({ kategori: "error", pesan: "Gagal menghapus foto." });
    } finally {
      setBusy(false);
    }
  };

  const handleSimpanCatatan = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await simpanCatatanObAction(lap.id, catatanOb);
      setLap((prev) => ({ ...prev, catatan_ob: catatanOb.trim() || null }));
      setFlash({ kategori: "ok", pesan: res.message });
      router.refresh();
    } catch {
      setFlash({ kategori: "error", pesan: "Gagal menyimpan catatan petugas." });
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSpv = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await reviewSpvAction(lap.id, reviewStatus, catatanSpv);
      setLap((prev) => ({
        ...prev,
        status: reviewStatus,
        catatan_spv: catatanSpv.trim() || null,
      }));
      setFlash({ kategori: "ok", pesan: res.message });
      router.refresh();
    } catch {
      setFlash({ kategori: "error", pesan: "Gagal menyimpan review Supervisor." });
    } finally {
      setBusy(false);
    }
  };

  const formattedTanggal = new Date(`${lap.tanggal}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <AppShell
      user={user}
      pageTitle={lap.lokasi.nama}
      flash={flash}
      onDismissFlash={() => setFlash(null)}
    >
      <div className="mb-4">
        {user.peran === "supervisor" ? (
          <BackLink href={`/spv?tgl=${lap.tanggal}`} label="Kembali ke Dashboard" />
        ) : user.peran === "client" ? (
          <BackLink href="/client/ruangan" label="Kembali ke Status Ruangan" />
        ) : (
          <BackLink href="/hari-ini" label="Kembali ke Tugas Hari Ini" />
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 mb-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className={`chip ${lap.status} m-0`}>{STATUS_LABEL[lap.status]}</span>
              <span className="text-xs font-semibold text-slate-400">{formattedTanggal}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight m-0">
              {lap.lokasi.nama}
            </h1>
            <p className="text-sm text-slate-500 m-0 mt-1">
              {lap.lokasi.gedung}
              {lap.lokasi.lantai && lap.lokasi.lantai !== "-" && lap.lokasi.lantai !== "semua"
                ? ` · Lantai ${lap.lokasi.lantai}`
                : ""}
              {" · "}Petugas: <strong className="text-slate-700">{lap.user.nama}</strong>
            </p>
          </div>

          <div className="text-left sm:text-right bg-slate-50 px-4 py-3 rounded-2xl border border-slate-200/80 shrink-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Penyelesaian
            </div>
            <div className="text-xl font-extrabold text-[#0b6b88] mt-0.5">
              {doneItems}/{totalItems}{" "}
              <span className="text-xs font-bold text-slate-500">({pctItems}%)</span>
            </div>
          </div>
        </div>

        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-4">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${pctItems}%` }}
          />
        </div>
      </div>

      {lap.catatan_spv && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 mb-5 text-xs text-sky-900">
          <strong>Catatan Supervisor:</strong> {lap.catatan_spv}
        </div>
      )}

      {reqRuangan.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-5 mb-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-950 m-0">
              Permintaan Khusus Klien untuk Ruangan Ini
            </h2>
          </div>
          <div className="space-y-3">
            {reqRuangan.map((r) => (
              <div key={r.id} className="bg-white/90 rounded-xl p-3.5 border border-amber-200/90">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                  <span>
                    Pemohon: <strong className="text-slate-800">{r.user.nama}</strong>
                  </span>
                  <span>
                    {new Date(r.waktu_buat).toLocaleString("id-ID")} &middot;{" "}
                    <strong>{STATUS_REQUEST[r.status]}</strong>
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800 m-0">&ldquo;{r.catatan}&rdquo;</p>
                {r.foto_url && (
                  <a href={r.foto_url} target="_blank" rel="noopener noreferrer" className="inline-block mt-2.5">
                    <img
                      src={r.foto_url}
                      alt="Foto Permintaan Klien"
                      className="max-h-36 rounded-xl border border-slate-200 object-cover"
                    />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 mb-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 m-0">Checklist Pekerjaan</h2>
            <p className="text-xs text-slate-400 m-0 mt-0.5">
              Centang setiap item pekerjaan yang telah selesai dilakukan
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
            {doneItems} / {totalItems} Selesai
          </span>
        </div>

        <form onSubmit={handleSimpanChecklist} className="m-0">
          <div className="divide-y divide-slate-100">
            {lap.items.map((it) => (
              <label key={it.id} className="check rounded-xl hover:bg-slate-50 transition">
                <input
                  type="checkbox"
                  checked={it.selesai}
                  disabled={!canEditOb}
                  onChange={() => toggleItem(it.id)}
                />
                <div className="flex-1 min-w-0">
                  <span
                    className={`block text-sm font-semibold ${
                      it.selesai ? "line-through text-slate-400" : "text-slate-800"
                    }`}
                  >
                    {it.nama_tugas}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 capitalize">
                    {it.frekuensi}
                  </span>
                </div>
              </label>
            ))}
          </div>

          {canEditOb && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button type="submit" disabled={busy} className="py-2.5 px-5 text-xs font-bold rounded-xl shadow-xs">
                Simpan Checklist
              </button>
            </div>
          )}
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 mb-5 shadow-xs">
        <div className="mb-3 pb-3 border-b border-slate-100">
          <h2 className="text-base font-extrabold text-slate-900 m-0">Foto Dokumentasi</h2>
          <p className="text-xs text-slate-400 m-0 mt-0.5">
            Unggah foto hasil pembersihan (JPG, PNG, atau WEBP)
          </p>
        </div>

        {canEditOb && (
          <form
            onSubmit={handleUploadFoto}
            className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 m-0"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              required
              onChange={(e) => setSelectedFotoFile(e.target.files?.[0] ?? null)}
              className="flex-1 text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-cyan-50 file:text-[#084c61] hover:file:bg-cyan-100 cursor-pointer"
            />
            <button type="submit" disabled={busy} className="py-2.5 px-5 text-xs font-bold rounded-xl shrink-0">
              Unggah Foto
            </button>
          </form>
        )}

        {lap.fotos.length > 0 ? (
          <div className="fotos pt-2">
            {lap.fotos.map((f) => (
              <figure key={f.id} className="group">
                <a href={f.url} target="_blank" rel="noopener noreferrer">
                  <img src={f.url} alt={`Foto dokumentasi ${lap.lokasi.nama}`} />
                </a>
                {canEditOb && (
                  <div className="foto-hapus-wrap">
                    <button
                      type="button"
                      title="Hapus foto"
                      disabled={busy}
                      onClick={() => void handleHapusFoto(f.id)}
                    >
                      &times;
                    </button>
                  </div>
                )}
              </figure>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 m-0">
            Belum ada foto dokumentasi terunggah untuk laporan ini.
          </p>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 mb-5 shadow-xs">
        <div className="mb-3 pb-3 border-b border-slate-100">
          <h2 className="text-base font-extrabold text-slate-900 m-0">Catatan Petugas</h2>
          <p className="text-xs text-slate-400 m-0 mt-0.5">
            Informasi tambahan atau kendala yang ditemukan di ruangan
          </p>
        </div>

        <form onSubmit={handleSimpanCatatan} className="m-0 space-y-3">
          <textarea
            rows={3}
            value={catatanOb}
            readOnly={!canEditOb}
            onChange={(e) => setCatatanOb(e.target.value)}
            placeholder="Tulis catatan kondisi ruangan atau kendala (opsional)..."
          />
          {canEditOb && (
            <div className="flex justify-end">
              <button type="submit" disabled={busy} className="py-2.5 px-5 text-xs font-bold rounded-xl">
                Simpan Catatan
              </button>
            </div>
          )}
        </form>
      </div>

      {user.peran === "supervisor" && (
        <div className="bg-white rounded-2xl border-2 border-[#0b6b88]/25 p-5 sm:p-6 shadow-xs">
          <div className="mb-4 pb-3 border-b border-slate-100">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0b6b88]">
              Verifikasi Kualitas
            </span>
            <h2 className="text-base font-extrabold text-slate-900 m-0 mt-0.5">Review Supervisor</h2>
          </div>

          <form onSubmit={handleReviewSpv} className="m-0 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 mt-0">
                  Status Verifikasi
                </label>
                <CustomSelect
                  value={reviewStatus}
                  onChange={(val) => setReviewStatus(val as LaporanStatus)}
                  options={(Object.entries(STATUS_LABEL) as [LaporanStatus, string][]).map(
                    ([k, v]) => ({ value: k, label: v })
                  )}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 mt-0">
                  Catatan / Evaluasi SPV
                </label>
                <input
                  value={catatanSpv}
                  onChange={(e) => setCatatanSpv(e.target.value)}
                  placeholder="Catatan hasil pemeriksaan atau revisi..."
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button type="submit" disabled={busy} className="ok py-2.5 px-6 text-xs font-bold rounded-xl shadow-xs">
                Simpan Hasil Review
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
