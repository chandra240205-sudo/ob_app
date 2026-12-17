import { getJakartaDateISO, getPool, jatuhTempo, query, queryOne } from "./db";
import { resolveFotoUrl } from "./supabase";
import type {
  FotoDokumentasi,
  FrekuensiTugas,
  Laporan,
  LaporanItem,
  LaporanStatus,
  Lokasi,
  RequestPembersihan,
  RequestStatus,
  StatusRuanganItem,
  TemplateTugas,
  User,
} from "@frontend/types/itsb";

function toDateStr(val: unknown): string {
  if (!val) return getJakartaDateISO();
  if (val instanceof Date) {
    // Gunakan format YYYY-MM-DD lokal/UTC yang aman untuk kolom DATE
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

function toIsoStr(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

export async function buatLaporanHarian(tglIso: string): Promise<number> {
  const penugasanRows = await query<{
    lokasi_id: number;
    user_id: number;
    jenis: string;
  }>(
    `SELECT p.lokasi_id, p.user_id, l.jenis
     FROM ob_app.penugasan p
     JOIN ob_app.lokasi l ON l.id = p.lokasi_id`
  );

  if (penugasanRows.length === 0) return 0;

  const existingRows = await query<{ lokasi_id: number }>(
    `SELECT lokasi_id FROM ob_app.laporan WHERE tanggal = $1`,
    [tglIso]
  );
  const existingSet = new Set(existingRows.map((r) => r.lokasi_id));
  const kandidat = penugasanRows.filter((p) => !existingSet.has(p.lokasi_id));
  if (kandidat.length === 0) return 0;

  const templates = await query<{
    id: number;
    jenis: string;
    nama_tugas: string;
    frekuensi: string | null;
  }>(
    `SELECT id, jenis, nama_tugas, frekuensi
     FROM ob_app.template_tugas
     WHERE aktif = true
     ORDER BY urutan ASC, id ASC`
  );

  const tmplByJenis = new Map<string, typeof templates>();
  for (const t of templates) {
    if (!jatuhTempo(t.frekuensi, tglIso)) continue;
    const arr = tmplByJenis.get(t.jenis) ?? [];
    arr.push(t);
    tmplByJenis.set(t.jenis, arr);
  }

  const client = await getPool().connect();
  let dibuat = 0;
  try {
    await client.query("BEGIN");
    for (const p of kandidat) {
      const tmpl = tmplByJenis.get(p.jenis) ?? [];
      if (tmpl.length === 0) continue;

      const ins = await client.query<{ id: number }>(
        `INSERT INTO ob_app.laporan (tanggal, lokasi_id, user_id, status)
         VALUES ($1, $2, $3, 'belum')
         ON CONFLICT (tanggal, lokasi_id) DO NOTHING
         RETURNING id`,
        [tglIso, p.lokasi_id, p.user_id]
      );
      const lapId = ins.rows[0]?.id;
      if (!lapId) continue;

      for (let i = 0; i < tmpl.length; i++) {
        await client.query(
          `INSERT INTO ob_app.laporan_item (laporan_id, template_id, urutan, nama_tugas, selesai)
           VALUES ($1, $2, $3, $4, false)`,
          [lapId, tmpl[i].id, i + 1, tmpl[i].nama_tugas]
        );
      }
      dibuat += 1;
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return dibuat;
}

interface RawLaporanRow {
  id: number;
  tanggal: unknown;
  lokasi_id: number;
  user_id: number;
  status: LaporanStatus;
  waktu_mulai: unknown;
  waktu_selesai: unknown;
  diperiksa_oleh_id: number | null;
  waktu_periksa: unknown;
  catatan_spv: string | null;
  catatan_ob: string | null;
  lok_kode: string | null;
  lok_gedung: string | null;
  lok_lantai: string | null;
  lok_nama: string;
  lok_jenis: string;
  lok_kelompok: string | null;
  u_kode: string | null;
  u_nama: string;
  u_jabatan: string | null;
  u_peran: User["peran"];
  u_divisi: string | null;
  u_username: string;
  u_aktif: boolean;
  u_must_change: boolean;
}

async function hydrateLaporans(rows: RawLaporanRow[]): Promise<Laporan[]> {
  if (rows.length === 0) return [];
  const lapIds = rows.map((r) => r.id);

  const itemsRows = await query<{
    id: number;
    laporan_id: number;
    template_id: number | null;
    urutan: number;
    nama_tugas: string;
    frekuensi: string | null;
    selesai: boolean;
  }>(
    `SELECT li.id, li.laporan_id, li.template_id, COALESCE(li.urutan, 1) AS urutan,
            li.nama_tugas, COALESCE(tt.frekuensi, 'harian') AS frekuensi, li.selesai
     FROM ob_app.laporan_item li
     LEFT JOIN ob_app.template_tugas tt ON tt.id = li.template_id
     WHERE li.laporan_id = ANY($1::int[])
     ORDER BY li.urutan ASC, li.id ASC`,
    [lapIds]
  );

  const fotoRows = await query<{
    id: number;
    laporan_id: number;
    jenis: string;
    nama_file: string;
    waktu_ambil: unknown;
  }>(
    `SELECT id, laporan_id, jenis, nama_file, waktu_ambil
     FROM ob_app.foto
     WHERE laporan_id = ANY($1::int[])
     ORDER BY id ASC`,
    [lapIds]
  );

  const itemsByLap = new Map<number, LaporanItem[]>();
  for (const it of itemsRows) {
    const arr = itemsByLap.get(it.laporan_id) ?? [];
    arr.push({
      id: it.id,
      laporan_id: it.laporan_id,
      template_id: it.template_id,
      urutan: it.urutan,
      nama_tugas: it.nama_tugas,
      frekuensi: (it.frekuensi as FrekuensiTugas) || "harian",
      selesai: it.selesai,
    });
    itemsByLap.set(it.laporan_id, arr);
  }

  const fotosByLap = new Map<number, FotoDokumentasi[]>();
  for (const f of fotoRows) {
    const arr = fotosByLap.get(f.laporan_id) ?? [];
    arr.push({
      id: f.id,
      laporan_id: f.laporan_id,
      jenis: f.jenis,
      nama_file: f.nama_file,
      url: resolveFotoUrl(f.nama_file),
      waktu_ambil: toIsoStr(f.waktu_ambil),
    });
    fotosByLap.set(f.laporan_id, arr);
  }

  return rows.map((r) => ({
    id: r.id,
    tanggal: toDateStr(r.tanggal),
    lokasi_id: r.lokasi_id,
    lokasi: {
      id: r.lokasi_id,
      kode: r.lok_kode,
      gedung: r.lok_gedung,
      lantai: r.lok_lantai,
      nama: r.lok_nama,
      jenis: r.lok_jenis,
      kelompok: r.lok_kelompok,
    },
    user_id: r.user_id,
    user: {
      id: r.user_id,
      kode: r.u_kode,
      nama: r.u_nama,
      jabatan: r.u_jabatan,
      peran: r.u_peran,
      divisi: r.u_divisi,
      username: r.u_username,
      aktif: r.u_aktif,
      must_change: r.u_must_change,
    },
    status: r.status,
    waktu_mulai: toIsoStr(r.waktu_mulai),
    waktu_selesai: toIsoStr(r.waktu_selesai),
    diperiksa_oleh_id: r.diperiksa_oleh_id,
    waktu_periksa: toIsoStr(r.waktu_periksa),
    catatan_ob: r.catatan_ob,
    catatan_spv: r.catatan_spv,
    items: itemsByLap.get(r.id) ?? [],
    fotos: fotosByLap.get(r.id) ?? [],
  }));
}

const BASE_LAPORAN_SELECT = `
  SELECT lap.id, lap.tanggal, lap.lokasi_id, lap.user_id, lap.status,
         lap.waktu_mulai, lap.waktu_selesai, lap.diperiksa_oleh_id,
         lap.waktu_periksa, lap.catatan_spv, lap.catatan_ob,
         lok.kode AS lok_kode, lok.gedung AS lok_gedung, lok.lantai AS lok_lantai,
         lok.nama AS lok_nama, lok.jenis AS lok_jenis, lok.kelompok AS lok_kelompok,
         u.kode AS u_kode, u.nama AS u_nama, u.jabatan AS u_jabatan,
         u.peran AS u_peran, u.divisi AS u_divisi, u.username AS u_username,
         u.aktif AS u_aktif, u.must_change AS u_must_change
  FROM ob_app.laporan lap
  JOIN ob_app.lokasi lok ON lok.id = lap.lokasi_id
  JOIN ob_app.pengguna u ON u.id = lap.user_id
`;

export async function getDashboardData(tglIso: string) {
  const rows = await query<RawLaporanRow>(
    `${BASE_LAPORAN_SELECT}
     WHERE lap.tanggal = $1
     ORDER BY lok.gedung ASC NULLS LAST, lok.lantai ASC NULLS LAST, lok.nama ASC`,
    [tglIso]
  );

  const laporan = await hydrateLaporans(rows);

  const counts = await queryOne<{
    total_lokasi: string;
    total_penugasan: string;
    pending_requests: string;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM ob_app.lokasi) AS total_lokasi,
       (SELECT COUNT(*) FROM ob_app.penugasan) AS total_penugasan,
       (SELECT COUNT(*) FROM ob_app.request_pembersihan WHERE status = 'menunggu') AS pending_requests`
  );

  const totalLokasi = Number(counts?.total_lokasi ?? 0);
  const totalPenugasan = Number(counts?.total_penugasan ?? 0);

  return {
    laporan,
    belumDitugaskan: Math.max(0, totalLokasi - totalPenugasan),
    pendingRequests: Number(counts?.pending_requests ?? 0),
  };
}

export async function getHariIniData(userId: number, tglIso: string) {
  await buatLaporanHarian(tglIso);

  const rows = await query<RawLaporanRow>(
    `${BASE_LAPORAN_SELECT}
     WHERE lap.tanggal = $1 AND lap.user_id = $2
     ORDER BY lok.gedung ASC NULLS LAST, lok.lantai ASC NULLS LAST, lok.nama ASC`,
    [tglIso, userId]
  );

  const daftar = await hydrateLaporans(rows);

  const reqAktifRows = await query<{ lokasi_id: number }>(
    `SELECT DISTINCT lokasi_id
     FROM ob_app.request_pembersihan
     WHERE status IN ('menunggu', 'proses')`
  );

  return {
    daftar,
    reqAktifLokasiIds: reqAktifRows.map((r) => r.lokasi_id),
  };
}

export async function getLaporanById(lapId: number): Promise<Laporan | null> {
  const row = await queryOne<RawLaporanRow>(
    `${BASE_LAPORAN_SELECT} WHERE lap.id = $1`,
    [lapId]
  );
  if (!row) return null;
  const list = await hydrateLaporans([row]);
  return list[0] ?? null;
}

export async function getAllLokasi(): Promise<Lokasi[]> {
  return query<Lokasi>(
    `SELECT id, kode, gedung, lantai, nama, jenis, kelompok
     FROM ob_app.lokasi
     ORDER BY gedung ASC NULLS LAST, lantai ASC NULLS LAST, nama ASC`
  );
}

interface RawRequestRow {
  id: number;
  lokasi_id: number;
  user_id: number;
  catatan: string;
  foto_url: string | null;
  status: RequestStatus;
  waktu_buat: unknown;
  waktu_selesai: unknown;
  catatan_selesai: string | null;
  lok_kode: string | null;
  lok_gedung: string | null;
  lok_lantai: string | null;
  lok_nama: string;
  lok_jenis: string;
  lok_kelompok: string | null;
  u_kode: string | null;
  u_nama: string;
  u_jabatan: string | null;
  u_peran: User["peran"];
  u_divisi: string | null;
  u_username: string;
  u_aktif: boolean;
  u_must_change: boolean;
}

function mapRequests(rows: RawRequestRow[]): RequestPembersihan[] {
  return rows.map((r) => ({
    id: r.id,
    lokasi_id: r.lokasi_id,
    lokasi: {
      id: r.lokasi_id,
      kode: r.lok_kode,
      gedung: r.lok_gedung,
      lantai: r.lok_lantai,
      nama: r.lok_nama,
      jenis: r.lok_jenis,
      kelompok: r.lok_kelompok,
    },
    user_id: r.user_id,
    user: {
      id: r.user_id,
      kode: r.u_kode,
      nama: r.u_nama,
      jabatan: r.u_jabatan,
      peran: r.u_peran,
      divisi: r.u_divisi,
      username: r.u_username,
      aktif: r.u_aktif,
      must_change: r.u_must_change,
    },
    catatan: r.catatan,
    foto_url: r.foto_url,
    status: r.status,
    waktu_buat: toIsoStr(r.waktu_buat) ?? new Date().toISOString(),
    waktu_selesai: toIsoStr(r.waktu_selesai),
    catatan_selesai: r.catatan_selesai,
  }));
}

const BASE_REQUEST_SELECT = `
  SELECT req.id, req.lokasi_id, req.user_id, req.catatan, req.foto_url,
         req.status, req.waktu_buat, req.waktu_selesai, req.catatan_selesai,
         lok.kode AS lok_kode, lok.gedung AS lok_gedung, lok.lantai AS lok_lantai,
         lok.nama AS lok_nama, lok.jenis AS lok_jenis, lok.kelompok AS lok_kelompok,
         u.kode AS u_kode, u.nama AS u_nama, u.jabatan AS u_jabatan,
         u.peran AS u_peran, u.divisi AS u_divisi, u.username AS u_username,
         u.aktif AS u_aktif, u.must_change AS u_must_change
  FROM ob_app.request_pembersihan req
  JOIN ob_app.lokasi lok ON lok.id = req.lokasi_id
  JOIN ob_app.pengguna u ON u.id = req.user_id
`;

export async function getRequestsByUser(userId: number): Promise<RequestPembersihan[]> {
  const rows = await query<RawRequestRow>(
    `${BASE_REQUEST_SELECT}
     WHERE req.user_id = $1
     ORDER BY req.waktu_buat DESC`,
    [userId]
  );
  return mapRequests(rows);
}

export async function getActiveRequestsForLokasi(lokasiId: number): Promise<RequestPembersihan[]> {
  const rows = await query<RawRequestRow>(
    `${BASE_REQUEST_SELECT}
     WHERE req.lokasi_id = $1 AND req.status IN ('menunggu', 'proses')
     ORDER BY req.waktu_buat DESC`,
    [lokasiId]
  );
  return mapRequests(rows);
}

export async function getClientRuanganStatus(tglIso: string): Promise<StatusRuanganItem[]> {
  const lokasiList = await getAllLokasi();
  const lapRows = await query<RawLaporanRow>(
    `${BASE_LAPORAN_SELECT} WHERE lap.tanggal = $1`,
    [tglIso]
  );
  const laporans = await hydrateLaporans(lapRows);
  const lapByLokasi = new Map<number, Laporan>(laporans.map((l) => [l.lokasi_id, l]));

  return lokasiList.map((lok) => {
    const lap = lapByLokasi.get(lok.id);
    if (!lap) {
      return {
        lokasi: lok,
        bersih: false,
        status: null,
        petugas: null,
        progress_text: null,
      };
    }
    const done = lap.items.filter((it) => it.selesai).length;
    const total = lap.items.length;
    const bersih = lap.status === "selesai" || lap.status === "dicek";
    return {
      lokasi: lok,
      bersih,
      status: lap.status,
      petugas: lap.user.nama,
      progress_text: total > 0 ? `${done}/${total} tugas` : null,
    };
  });
}

export async function getPenugasanData() {
  const [lokasiList, obList, penugasanRows] = await Promise.all([
    getAllLokasi(),
    query<User>(
      `SELECT id, kode, nama, jabatan, peran, divisi, username, aktif, must_change
       FROM ob_app.pengguna
       WHERE peran = 'ob' AND aktif = true
       ORDER BY nama ASC`
    ),
    query<{ lokasi_id: number; user_id: number }>(
      `SELECT lokasi_id, user_id FROM ob_app.penugasan`
    ),
  ]);

  const tugas: Record<number, number | undefined> = {};
  for (const r of penugasanRows) {
    tugas[r.lokasi_id] = r.user_id;
  }

  return { lokasiList, obList, tugas };
}

export async function getChecklistData() {
  const [jumlahRows, templates] = await Promise.all([
    query<{ jenis: string; cnt: string }>(
      `SELECT jenis, COUNT(*)::text AS cnt
       FROM ob_app.lokasi
       GROUP BY jenis
       ORDER BY jenis ASC`
    ),
    query<TemplateTugas>(
      `SELECT id, jenis, COALESCE(urutan, 1) AS urutan, nama_tugas,
              COALESCE(frekuensi, 'harian') AS frekuensi, aktif
       FROM ob_app.template_tugas
       ORDER BY urutan ASC, id ASC`
    ),
  ]);

  const jumlahPerJenis: Record<string, number> = {};
  for (const r of jumlahRows) {
    jumlahPerJenis[r.jenis] = Number(r.cnt);
  }

  return { jumlahPerJenis, templates };
}

export async function getAllUsers(): Promise<User[]> {
  return query<User>(
    `SELECT id, kode, nama, jabatan, peran, divisi, username, aktif, must_change
     FROM ob_app.pengguna
     ORDER BY peran DESC, nama ASC`
  );
}

export async function getSpvRequestData(tglIso: string) {
  const [reqRows, daftarOb, petugasRows] = await Promise.all([
    query<RawRequestRow>(
      `${BASE_REQUEST_SELECT} ORDER BY req.waktu_buat DESC`
    ),
    query<User>(
      `SELECT id, kode, nama, jabatan, peran, divisi, username, aktif, must_change
       FROM ob_app.pengguna
       WHERE peran = 'ob' AND aktif = true
       ORDER BY nama ASC`
    ),
    query<{ lokasi_id: number; nama: string }>(
      `SELECT lap.lokasi_id, u.nama
       FROM ob_app.laporan lap
       JOIN ob_app.pengguna u ON u.id = lap.user_id
       WHERE lap.tanggal = $1`,
      [tglIso]
    ),
  ]);

  const petugasHariIni: Record<number, string> = {};
  for (const r of petugasRows) {
    petugasHariIni[r.lokasi_id] = r.nama;
  }

  return {
    requests: mapRequests(reqRows),
    daftarOb,
    petugasHariIni,
  };
}
