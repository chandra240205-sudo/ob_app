"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  buatLaporanHariIniAction,
  resetPasswordUserAction,
  selesaikanRequestAction,
  simpanPenugasanAction,
  tambahChecklistAction,
  toggleAktifChecklistAction,
  toggleAktifUserAction,
  tugaskanRequestAction,
  ubahFrekuensiChecklistAction,
} from "@backend/actions/spv";
import { AppShell } from "@/components/layout/AppShell";
import type { FrekuensiTugas, RequestPembersihan, TemplateTugas, User, Lokasi, Laporan, LaporanStatus } from "@/types/itsb";
import { STATUS_LABEL } from "@/types/itsb";

type Props = { user: User };
const card = "bg-white rounded-2xl border border-slate-200 p-5 shadow-[0_8px_24px_rgba(10,37,64,0.07)] transition-shadow duration-200 hover:shadow-[0_14px_32px_rgba(10,37,64,0.11)]";
const title = "text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 m-0";

function WorkspaceHeading({ eyebrow, heading, description }: { eyebrow: string; heading: string; description: string }) {
  return <header className="space-y-1"><p className="m-0 text-xs font-extrabold uppercase tracking-[0.16em] text-cyan-700">{eyebrow}</p><h1 className={title}>{heading}</h1><p className="m-0 text-sm sm:text-base text-slate-500">{description}</p></header>;
}

export function PenugasanClient({ user, lokasiList, obList, tugas }: Props & {
  lokasiList: Lokasi[]; obList: User[]; tugas: Record<number, number | undefined>;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<number, string>>(() => Object.fromEntries(lokasiList.map((l) => [l.id, tugas[l.id] ? String(tugas[l.id]) : ""])));
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const res = await simpanPenugasanAction(lokasiList.map((l) => ({ lokasiId: l.id, userId: values[l.id] ? Number(values[l.id]) : null })));
      setMessage(res.message); if (res.ok) router.refresh();
    } catch { setMessage("Penugasan gagal disimpan."); } finally { setBusy(false); }
  }
  const groups = new Map<string, Lokasi[]>();
  lokasiList.forEach((l) => { const key = l.gedung || "Lokasi lain"; groups.set(key, [...(groups.get(key) || []), l]); });
  return <AppShell user={user} pageTitle="Penugasan OB"><main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
    <WorkspaceHeading eyebrow="Operasional & Master" heading="Penugasan OB" description="Atur petugas penanggung jawab setiap lokasi." />
    {message && <p role="status" className="bg-cyan-50 text-cyan-900 rounded-xl p-3">{message}</p>}
    <form onSubmit={save} className="space-y-5">{[...groups].map(([gedung, lokasi], groupIndex) => <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md" key={gedung}>
      <header className="flex items-center justify-between gap-3 border-b border-cyan-100 bg-gradient-to-r from-cyan-50 via-white to-white px-5 py-4">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0B6B88] text-sm font-extrabold text-white shadow-sm">{String(groupIndex + 1).padStart(2, "0")}</span><div><h2 className="m-0 text-lg font-extrabold text-slate-900">{gedung}</h2><p className="m-0 text-xs text-slate-500">Daftar area dan petugas penanggung jawab</p></div></div>
        <span className="rounded-full border border-cyan-100 bg-white px-3 py-1 text-xs font-bold text-cyan-800 shadow-xs">{lokasi.length} lokasi</span>
      </header>
      <div className="divide-y divide-slate-100 px-4 sm:px-5">{lokasi.map((l) => <div key={l.id} className="grid items-center gap-3 py-4 transition hover:bg-cyan-50/40 sm:grid-cols-[1fr_18rem] sm:px-2">
        <div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-cyan-800"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span><div className="min-w-0"><b className="block truncate text-sm text-slate-800">{l.nama}</b><div className="mt-0.5 text-xs text-slate-500">{[l.lantai, l.jenis].filter(Boolean).join(" · ")}</div></div></div>
        <select className="!border-slate-200 !bg-slate-50/70 focus:!bg-white" aria-label={`Petugas ${l.nama}`} value={values[l.id] || ""} onChange={(e) => setValues((v) => ({ ...v, [l.id]: e.target.value }))}><option value="">Belum ditugaskan</option>{obList.map((o) => <option key={o.id} value={o.id}>{o.nama} {o.divisi ? `(${o.divisi})` : ""}</option>)}</select>
      </div>)}</div>
    </section>)}
      <div className="sticky bottom-3 flex justify-end"><button className="shadow-lg shadow-cyan-900/15" disabled={busy}>{busy ? "Menyimpan…" : "Simpan Penugasan"}</button></div>
    </form>
  </main></AppShell>;
}

export function ChecklistClient({ user, jumlahPerJenis, templates }: Props & { jumlahPerJenis: Record<string, number>; templates: TemplateTugas[] }) {
  const router = useRouter(); const [jenis, setJenis] = useState(Object.keys(jumlahPerJenis)[0] || ""); const [nama, setNama] = useState(""); const [frekuensi, setFrekuensi] = useState<FrekuensiTugas>("harian"); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function add(e: React.FormEvent) { e.preventDefault(); setBusy(true); try { const r = await tambahChecklistAction(jenis, nama, frekuensi); setMessage(r.message); if (r.ok) { setNama(""); router.refresh(); } } catch { setMessage("Gagal menambahkan checklist."); } finally { setBusy(false); } }
  async function changeFreq(id: number, value: FrekuensiTugas) { await ubahFrekuensiChecklistAction(id, value); router.refresh(); }
  async function toggle(id: number) { await toggleAktifChecklistAction(id); router.refresh(); }
  const jenisList = [...new Set([...Object.keys(jumlahPerJenis), ...templates.map((t) => t.jenis)])];
  return <AppShell user={user} pageTitle="Master Checklist"><main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6"><WorkspaceHeading eyebrow="Operasional & Master" heading="Master Checklist" description="Kelola tugas baku berdasarkan jenis lokasi dan frekuensi." />
    <form onSubmit={add} className={`${card} grid md:grid-cols-[1fr_2fr_1fr_auto] gap-3 items-end`}><div><label>Jenis lokasi</label><select value={jenis} onChange={(e) => setJenis(e.target.value)}>{jenisList.map((j) => <option key={j}>{j}</option>)}</select></div><div><label>Nama tugas</label><input required maxLength={150} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Contoh: Sapu dan pel lantai" /></div><div><label>Frekuensi</label><select value={frekuensi} onChange={(e) => setFrekuensi(e.target.value as FrekuensiTugas)}><option value="harian">Harian</option><option value="mingguan">Mingguan</option><option value="bulanan">Bulanan</option></select></div><button disabled={busy}>{busy ? "Menyimpan…" : "Tambah"}</button></form>
    {message && <p role="status" className="bg-cyan-50 text-cyan-900 rounded-xl p-3">{message}</p>}
    {jenisList.map((j) => <section className={card} key={j}><h2 className="text-lg font-extrabold mb-1">{j} <span className="text-xs font-medium text-slate-400">{jumlahPerJenis[j] || 0} lokasi</span></h2><div className="divide-y divide-slate-100">{templates.filter((t) => t.jenis === j).map((t) => <div key={t.id} className="grid sm:grid-cols-[1fr_10rem_auto] gap-3 items-center py-3"><div className={t.aktif ? "" : "text-slate-400 line-through"}>{t.nama_tugas}<span className="block text-xs text-slate-400">Urutan {t.urutan}</span></div><select aria-label={`Frekuensi ${t.nama_tugas}`} value={t.frekuensi} onChange={(e) => void changeFreq(t.id, e.target.value as FrekuensiTugas)}><option value="harian">Harian</option><option value="mingguan">Mingguan</option><option value="bulanan">Bulanan</option></select><button type="button" className="!bg-slate-100 !text-slate-700" onClick={() => void toggle(t.id)}>{t.aktif ? "Nonaktifkan" : "Aktifkan"}</button></div>)}{!templates.some((t) => t.jenis === j) && <p className="text-sm text-slate-400 py-3">Belum ada butir tugas.</p>}</div></section>)}
  </main></AppShell>;
}

export function UsersClient({ user, users }: Props & { users: User[] }) {
  const router = useRouter(); const [message, setMessage] = useState(""); const [busyId, setBusyId] = useState<number | null>(null);
  async function toggle(id: number) { setBusyId(id); try { const r = await toggleAktifUserAction(id); setMessage(r.message); router.refresh(); } finally { setBusyId(null); } }
  async function reset(id: number) { if (!window.confirm("Reset password akun ini ke password awal?")) return; setBusyId(id); try { const r = await resetPasswordUserAction(id); setMessage(r.message); } finally { setBusyId(null); } }
  return <AppShell user={user} pageTitle="Kelola Pengguna"><main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6"><WorkspaceHeading eyebrow="Operasional & Master" heading="Kelola Pengguna" description="Aktifkan akun atau kembalikan password ke password awal." />{message && <p role="status" className="bg-cyan-50 text-cyan-900 rounded-xl p-3">{message}</p>}<section className={`${card} overflow-x-auto`}><table className="w-full text-sm text-left"><thead><tr className="text-slate-500 border-b"><th className="p-3">Nama</th><th className="p-3">Username</th><th className="p-3">Peran</th><th className="p-3">Status</th><th className="p-3">Aksi</th></tr></thead><tbody>{users.map((u) => <tr key={u.id} className="border-b last:border-0"><td className="p-3 font-bold">{u.nama}</td><td className="p-3">{u.username}</td><td className="p-3">{u.jabatan || u.peran}{u.divisi ? ` · ${u.divisi}` : ""}</td><td className="p-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${u.aktif ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{u.aktif ? "Aktif" : "Nonaktif"}</span>{u.must_change && <small className="mt-1 block text-amber-700">Perlu ganti password</small>}</td><td className="p-3"><div className="flex gap-2"><button type="button" disabled={busyId === u.id || u.id === user.id} className="!px-3 !py-2 !text-xs" onClick={() => void toggle(u.id)}>{u.aktif ? "Nonaktifkan" : "Aktifkan"}</button><button type="button" disabled={busyId === u.id || u.id === user.id} className="!bg-slate-100 !text-slate-700 !px-3 !py-2 !text-xs" onClick={() => void reset(u.id)}>Reset password</button></div></td></tr>)}</tbody></table></section></main></AppShell>;
}

export function RequestsClient({ user, requests, daftarOb, petugasHariIni }: Props & { requests: RequestPembersihan[]; daftarOb: User[]; petugasHariIni: Record<number, string> }) {
  const router = useRouter(); const [filter, setFilter] = useState("semua"); const [assign, setAssign] = useState<Record<number, string>>({}); const [note, setNote] = useState<Record<number, string>>({}); const [busy, setBusy] = useState<number | null>(null); const [message, setMessage] = useState("");
  const filtered = requests.filter((r) => filter === "semua" || r.status === filter);
  async function assignTicket(r: RequestPembersihan) { if (!assign[r.id]) { setMessage("Pilih petugas OB terlebih dahulu."); return; } setBusy(r.id); try { const res = await tugaskanRequestAction(r.id, Number(assign[r.id])); setMessage(res.message); if (res.ok) router.refresh(); } catch { setMessage("Permintaan gagal ditugaskan."); } finally { setBusy(null); } }
  async function finish(r: RequestPembersihan) { setBusy(r.id); try { const res = await selesaikanRequestAction(r.id, note[r.id] || ""); setMessage(res.message); router.refresh(); } catch { setMessage("Permintaan gagal diselesaikan."); } finally { setBusy(null); } }
  const requestCounts = { semua: requests.length, menunggu: requests.filter((r) => r.status === "menunggu").length, proses: requests.filter((r) => r.status === "proses").length, selesai: requests.filter((r) => r.status === "selesai").length };
  return <AppShell user={user} pageTitle="Permintaan Klien" pendingRequests={requestCounts.menunggu}><main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6"><WorkspaceHeading eyebrow="Command Center" heading="Permintaan Klien" description="Tinjau tiket, tetapkan petugas OB, lalu tandai selesai." />
    {message && <p role="status" className="rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-sm font-semibold text-cyan-900 shadow-sm">{message}</p>}
    <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">{(["semua", "menunggu", "proses", "selesai"] as const).map((f) => {
      const label = f === "semua" ? "Semua" : f === "proses" ? "Diproses" : f[0].toUpperCase() + f.slice(1);
      return <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={`!shrink-0 !rounded-xl !px-4 !py-2.5 !text-sm ${filter === f ? "!bg-[#0B6B88] !text-white shadow-md shadow-cyan-900/15" : "!bg-transparent !text-slate-600 hover:!bg-slate-50"}`}>{label}<span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${filter === f ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>{requestCounts[f]}</span></button>;
    })}</div>
    <div className="space-y-4">{filtered.map((r) => {
      const accent = r.status === "menunggu" ? "border-l-amber-400" : r.status === "proses" ? "border-l-sky-500" : "border-l-emerald-500";
      const badge = r.status === "menunggu" ? "bg-amber-50 text-amber-800 ring-amber-200" : r.status === "proses" ? "bg-sky-50 text-sky-800 ring-sky-200" : "bg-emerald-50 text-emerald-800 ring-emerald-200";
      return <article className={`overflow-hidden rounded-2xl border border-slate-200 border-l-4 ${accent} bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg`} key={r.id}>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-800"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 5h8m-9 3h10m-9 4h8m-8 4h5"/><path d="M6 3h12a2 2 0 0 1 2 2v14H4V5a2 2 0 0 1 2-2Z"/></svg></span><div className="min-w-0"><span className="text-xs font-semibold text-slate-400">Tiket #{r.id} · {new Date(r.waktu_buat).toLocaleString("id-ID")}</span><h2 className="mt-0.5 text-lg font-extrabold text-slate-900">{r.lokasi.nama}</h2><p className="m-0 text-xs text-slate-500">{[r.lokasi.gedung, r.lokasi.lantai, `oleh ${r.user.nama}`].filter(Boolean).join(" · ")}</p></div></div>
          <span className={`inline-flex h-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${badge}`}><span className="h-1.5 w-1.5 rounded-full bg-current"/>{r.status === "proses" ? "Diproses" : r.status === "menunggu" ? "Menunggu" : "Selesai"}</span>
        </div>
        <div className="space-y-4 px-5 py-4 sm:px-6">
          <p className="m-0 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{r.catatan}</p>
          {r.foto_url && <a href={r.foto_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-cyan-100 bg-cyan-50/70 px-3 py-2 text-xs font-bold text-cyan-800 no-underline transition hover:bg-cyan-100"><span aria-hidden="true">↗</span>Lihat foto lampiran</a>}
          {r.status === "menunggu" && <div className="grid gap-2 rounded-xl bg-amber-50/60 p-3 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="m-0 text-xs font-bold text-amber-900">Tugaskan petugas</p><p className="m-0 text-xs text-slate-500">Pilih petugas OB untuk menangani permintaan ini.</p></div><div className="flex flex-col gap-2 sm:flex-row"><select aria-label="Pilih petugas" className="!min-w-56 !bg-white" value={assign[r.id] || ""} onChange={(e) => setAssign((v) => ({ ...v, [r.id]: e.target.value }))}><option value="">Pilih petugas OB</option>{daftarOb.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}</select><button type="button" disabled={busy === r.id} className="!whitespace-nowrap shadow-sm" onClick={() => void assignTicket(r)}>{busy === r.id ? "Memproses…" : "Tugaskan"}</button></div></div>}
          {r.status === "proses" && <div className="grid gap-3 rounded-xl bg-sky-50/60 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(18rem,1.5fr)] sm:items-center"><p className="m-0 text-sm text-slate-600"><span className="block text-xs font-bold uppercase tracking-wide text-sky-800">Petugas hari ini</span>{petugasHariIni[r.lokasi_id] || "Belum tercatat"}</p><div className="flex min-w-0 flex-col gap-2 sm:flex-row"><input aria-label="Catatan penyelesaian" className="!min-w-0 !bg-white" placeholder="Catatan penyelesaian (opsional)" value={note[r.id] || ""} onChange={(e) => setNote((v) => ({ ...v, [r.id]: e.target.value }))}/><button type="button" disabled={busy === r.id} className="!shrink-0 shadow-sm" onClick={() => void finish(r)}>{busy === r.id ? "Memproses…" : "Selesaikan"}</button></div></div>}
          {r.status === "selesai" && <p className="m-0 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900">{r.catatan_selesai || "Permintaan telah diselesaikan."}</p>}
        </div>
      </article>;
    })}
    {filtered.length === 0 && <section className={`${card} border-dashed bg-slate-50/80 text-center`}><span className="mx-auto mb-2 grid h-11 w-11 place-items-center rounded-full bg-white text-slate-400 shadow-sm">—</span><p className="m-0 text-sm font-semibold text-slate-600">Belum ada permintaan pada filter ini.</p><p className="m-0 mt-1 text-xs text-slate-400">Pilih filter lain untuk melihat permintaan.</p></section>}</div>
  </main></AppShell>;
}

function dashboardPages(current: number, total: number): Array<number | "start-ellipsis" | "end-ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const visible = [...new Set([1, total, current - 1, current, current + 1])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const result: Array<number | "start-ellipsis" | "end-ellipsis"> = [];
  visible.forEach((page, index) => {
    if (index > 0 && page - visible[index - 1] > 1) result.push(index === 1 ? "start-ellipsis" : "end-ellipsis");
    result.push(page);
  });
  return result;
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function MetricIcon({ kind }: { kind: number }) {
  const paths = [
    <><path d="M7 3.75h7l4 4v12.5H7z"/><path d="M14 3.75v4h4M10 12h5M10 15.5h5"/></>,
    <><path d="m5 12 4.2 4.2L19 6.5"/><circle cx="12" cy="12" r="9"/></>,
    <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    <><path d="M4 6h16v13H4zM4 7l8 6 8-6"/></>,
  ];
  return <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-800" aria-hidden="true"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[kind]}</svg></span>;
}

function statusStyle(status: LaporanStatus) {
  if (status === "belum") return "bg-amber-50 text-amber-800 ring-amber-200";
  if (status === "proses") return "bg-sky-50 text-sky-800 ring-sky-200";
  if (status === "dicek") return "bg-violet-50 text-violet-800 ring-violet-200";
  return "bg-emerald-50 text-emerald-800 ring-emerald-200";
}

export function DashboardClient({ user, laporan, belumDitugaskan, pendingRequests }: Props & { laporan: Laporan[]; belumDitugaskan: number; pendingRequests: number }) {
  const router = useRouter();
  const tableRef = useRef<HTMLElement>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [buildingFilter, setBuildingFilter] = useState("semua");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const buildings = [...new Set(laporan.map((item) => item.lokasi.gedung).filter((name): name is string => Boolean(name)))].sort((a, b) => a.localeCompare(b, "id"));
  // Search and quick filters are applied to the loaded report set before pagination.
  const filteredReports = laporan.filter((item) => {
    const query = search.trim().toLocaleLowerCase("id");
    const searchable = [item.lokasi.nama, item.lokasi.gedung || "", item.lokasi.lantai || "", item.user?.nama || ""].join(" ").toLocaleLowerCase("id");
    const matchesSearch = !query || searchable.includes(query);
    const matchesStatus = statusFilter === "semua" || (statusFilter === "selesai" ? item.status === "selesai" || item.status === "dicek" : item.status === statusFilter);
    const matchesBuilding = buildingFilter === "semua" || item.lokasi.gedung === buildingFilter;
    return matchesSearch && matchesStatus && matchesBuilding;
  });
  // Slice only after filtering; this keeps page counts and displayed range in sync.
  const pageCount = Math.ceil(filteredReports.length / pageSize);
  const safePage = Math.min(page, Math.max(pageCount, 1));
  const pageReports = filteredReports.slice((safePage - 1) * pageSize, safePage * pageSize);
  const done = laporan.filter((item) => item.status === "selesai" || item.status === "dicek").length;
  const inProgress = laporan.filter((item) => item.status === "proses").length;
  const notStarted = laporan.filter((item) => item.status === "belum").length;
  const metrics = [
    { label: "Total laporan", value: laporan.length },
    { label: "Selesai", value: done },
    { label: "Sedang dikerjakan", value: inProgress },
    { label: "Belum ditugaskan", value: belumDitugaskan },
    { label: "Permintaan menunggu", value: pendingRequests },
  ];
  async function createToday() {
    setBusy(true);
    try { const result = await buatLaporanHariIniAction(); setMessage(result.message); router.refresh(); }
    catch { setMessage("Laporan hari ini gagal dibuat."); }
    finally { setBusy(false); }
  }
  function changePage(nextPage: number) {
    setPage(nextPage);
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function resetFilters(setter: (value: string) => void, value: string) { setter(value); setPage(1); }

  return <AppShell user={user} pageTitle="Dashboard Monitoring" pendingRequests={pendingRequests}>
    <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-cyan-700">Command Center</p><h1 className={title}>Dashboard Monitoring</h1><p className="text-sm text-slate-500">Ringkasan pekerjaan petugas dan status lokasi hari ini.</p></div>
        <button disabled={busy} onClick={() => void createToday()}>{busy ? "Memproses…" : "Buat Laporan Hari Ini"}</button>
      </header>
      {message && <p role="status" className="rounded-xl bg-cyan-50 p-3 text-cyan-900">{message}</p>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {metrics.map((metric, index) => <section className={`${card} relative min-h-32`} key={metric.label}>
          <div className="absolute right-4 top-4"><MetricIcon kind={index}/></div>
          <p className="m-0 pr-12 text-xs font-semibold text-slate-500">{metric.label}</p>
          <strong className="mt-3 block text-3xl font-extrabold leading-none text-[#0A2540] sm:text-4xl">{metric.value}</strong>
        </section>)}
      </div>

      <section ref={tableRef} className={`${card} scroll-mt-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="m-0 text-lg font-extrabold">Laporan Hari Ini</h2><p className="m-0 mt-1 text-xs text-slate-500">Cari dan saring laporan berdasarkan lokasi, petugas, atau status.</p></div>
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-[minmax(16rem,1.5fr)_minmax(10rem,1fr)] xl:w-[38rem]">
            <input aria-label="Cari laporan" className="!w-full" placeholder="Cari ruangan, gedung, petugas..." value={search} onChange={(event) => resetFilters(setSearch, event.target.value)}/>
            <select aria-label="Filter gedung" value={buildingFilter} onChange={(event) => resetFilters(setBuildingFilter, event.target.value)}>
              <option value="semua">Semua gedung</option>{buildings.map((building) => <option value={building} key={building}>{building}</option>)}
            </select>
          </div>
        </div>
        <div className="mb-3 flex gap-2 overflow-x-auto border-b border-slate-100 pb-3" role="group" aria-label="Filter status laporan">
          {[
            { key: "semua", label: `Semua (${laporan.length})` },
            { key: "belum", label: `Belum (${notStarted})` },
            { key: "proses", label: `Sedang Dikerjakan (${inProgress})` },
            { key: "selesai", label: `Selesai (${done})` },
          ].map((tab) => <button type="button" key={tab.key} aria-pressed={statusFilter === tab.key} onClick={() => resetFilters(setStatusFilter, tab.key)} className={`!shrink-0 !rounded-full !px-3.5 !py-2 !text-xs ${statusFilter === tab.key ? "!bg-[#0B6B88] !text-white" : "!bg-transparent !text-slate-600 hover:!bg-slate-50"}`}>{tab.label}</button>)}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead><tr className="border-b text-xs uppercase tracking-wide text-slate-500"><th className="p-3">Lokasi</th><th className="p-3">Petugas</th><th className="p-3">Checklist</th><th className="p-3">Status</th><th className="p-3">Aksi</th></tr></thead>
            <tbody>{pageReports.map((item) => {
              const completed = item.items.filter((checklist) => checklist.selesai).length;
              const total = item.items.length;
              const percentage = total ? Math.round((completed / total) * 100) : 0;
              const officer = item.user?.nama?.trim() || "";
              return <tr key={item.id} className="border-b last:border-0 hover:bg-slate-50/70">
                <td className="p-3"><b className="block text-slate-800">{item.lokasi.nama}</b><small className="mt-1 block text-slate-500">{[item.lokasi.gedung, item.lokasi.lantai].filter(Boolean).join(" · ") || "Area belum ditentukan"}</small></td>
                <td className="p-3">{officer ? <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cyan-50 text-xs font-bold text-cyan-800">{initials(officer)}</span><span className="font-medium text-slate-700">{officer}</span></div> : <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">Belum ditugaskan</span>}</td>
                <td className="p-3"><span className="font-semibold text-slate-700">{completed}/{total}</span><div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-cyan-600 transition-[width]" style={{ width: `${percentage}%` }}/></div></td>
                <td className="p-3"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle(item.status)}`}>{STATUS_LABEL[item.status]}</span></td>
                <td className="p-3"><Link href={`/laporan/${item.id}`} className="inline-flex whitespace-nowrap rounded-lg border border-cyan-200 px-3 py-2 text-xs font-bold text-cyan-800 no-underline transition hover:bg-cyan-50">Detail &amp; review <span aria-hidden="true" className="ml-1">→</span></Link></td>
              </tr>;
            })}</tbody>
          </table>
          {pageReports.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Tidak ada laporan yang cocok dengan pencarian atau filter.</p>}
        </div>
        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>{filteredReports.length ? `Menampilkan ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filteredReports.length)} dari ${filteredReports.length} data` : "Menampilkan 0 dari 0 data"}</span>
            <label className="flex items-center gap-2">Baris
              <select aria-label="Jumlah baris per halaman" className="!w-auto !py-1.5 !text-xs" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select>
            </label>
          </div>
          <nav aria-label="Pagination laporan" className="flex flex-wrap items-center gap-1">
            <button type="button" className="!bg-white !px-2.5 !py-2 !text-xs !text-slate-700 ring-1 ring-slate-200 disabled:opacity-40" disabled={safePage <= 1} onClick={() => changePage(safePage - 1)}>Sebelumnya</button>
            {dashboardPages(safePage, pageCount).map((item, index) => item === "start-ellipsis" || item === "end-ellipsis" ? <span key={item} className="px-1 text-slate-400">…</span> : <button type="button" key={`${item}-${index}`} aria-current={item === safePage ? "page" : undefined} className={item === safePage ? "!px-3 !py-2 !text-xs" : "!bg-white !px-3 !py-2 !text-xs !text-slate-700 ring-1 ring-slate-200"} onClick={() => changePage(item)}>{item}</button>)}
            <button type="button" className="!bg-white !px-2.5 !py-2 !text-xs !text-slate-700 ring-1 ring-slate-200 disabled:opacity-40" disabled={safePage >= pageCount} onClick={() => changePage(safePage + 1)}>Berikutnya</button>
          </nav>
        </div>
      </section>
    </main>
  </AppShell>;
}
