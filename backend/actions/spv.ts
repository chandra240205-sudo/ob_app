"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@backend/lib/auth";
import {
  getJakartaDateISO,
  getJakartaNowTimestamp,
  getPool,
  jatuhTempo,
  query,
  queryOne,
} from "@backend/lib/db";
import { hashPassword } from "@backend/lib/password";
import { buatLaporanHarian } from "@backend/lib/queries";
import type { FrekuensiTugas } from "@frontend/types/itsb";

const DEFAULT_PASSWORD = process.env.SEED_PASSWORD || "KBM-2026-ITSB";

export async function buatLaporanHariIniAction() {
  await requireRole("supervisor");
  const dibuat = await buatLaporanHarian(getJakartaDateISO());

  revalidatePath("/spv");
  revalidatePath("/hari-ini");
  revalidatePath("/client/ruangan");

  return {
    ok: true,
    dibuat,
    message:
      dibuat > 0
        ? `${dibuat} laporan baru dibuat untuk hari ini.`
        : "Tidak ada laporan baru (sudah dibuat, atau belum ada penugasan).",
  };
}

export async function simpanPenugasanAction(
  entries: { lokasiId: number; userId: number | null }[]
) {
  await requireRole("supervisor");

  const validEntries = entries.filter(
    (item) => Number.isInteger(item.lokasiId) && item.lokasiId > 0 &&
      (item.userId === null || (Number.isInteger(item.userId) && item.userId > 0))
  );
  if (validEntries.length !== entries.length) {
    return { ok: false, message: "Data penugasan tidak valid." };
  }
  if (validEntries.length) {
    const [lokasiRows, userRows] = await Promise.all([
      query<{ id: number }>("SELECT id FROM ob_app.lokasi WHERE id = ANY($1::int[])", [validEntries.map((e) => e.lokasiId)]),
      query<{ id: number }>("SELECT id FROM ob_app.pengguna WHERE id = ANY($1::int[]) AND peran = 'ob' AND aktif = true", [validEntries.flatMap((e) => e.userId ? [e.userId] : [])]),
    ]);
    if (lokasiRows.length !== new Set(validEntries.map((e) => e.lokasiId)).size || userRows.length !== new Set(validEntries.flatMap((e) => e.userId ? [e.userId] : [])).size) {
      return { ok: false, message: "Lokasi atau petugas OB tidak valid." };
    }
  }

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    for (const item of validEntries) {
      if (item.userId) {
        await client.query(
          `INSERT INTO ob_app.penugasan (lokasi_id, user_id)
           VALUES ($1, $2)
           ON CONFLICT (lokasi_id)
           DO UPDATE SET user_id = EXCLUDED.user_id`,
          [item.lokasiId, item.userId]
        );
      } else {
        await client.query(`DELETE FROM ob_app.penugasan WHERE lokasi_id = $1`, [
          item.lokasiId,
        ]);
      }
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  revalidatePath("/spv/penugasan");
  revalidatePath("/spv");

  return {
    ok: true,
    message: "Penugasan disimpan. Perubahan berlaku untuk laporan yang dibuat berikutnya.",
  };
}

export async function tambahChecklistAction(
  jenis: string,
  namaTugas: string,
  frekuensi: FrekuensiTugas
) {
  await requireRole("supervisor");
  const cleanNama = namaTugas.trim().slice(0, 150);
  if (!jenis || !cleanNama || !["harian", "mingguan", "bulanan"].includes(frekuensi)) {
    return { ok: false, message: "Nama tugas wajib diisi." };
  }

  const maxRow = await queryOne<{ max_u: number | null }>(
    `SELECT MAX(urutan) AS max_u FROM ob_app.template_tugas WHERE jenis = $1`,
    [jenis]
  );
  const nextUrutan = (maxRow?.max_u ?? 0) + 1;

  const inserted = await queryOne<{ id: number }>(
    `INSERT INTO ob_app.template_tugas (jenis, urutan, nama_tugas, frekuensi, sumber, aktif)
     VALUES ($1, $2, $3, $4, 'spv', true)
     RETURNING id`,
    [jenis, nextUrutan, cleanNama, frekuensi]
  );

  revalidatePath("/spv/checklist");
  return {
    ok: true,
    message: "Butir checklist ditambahkan.",
    id: inserted?.id ?? Date.now(),
    urutan: nextUrutan,
  };
}

export async function ubahFrekuensiChecklistAction(
  id: number,
  frekuensi: FrekuensiTugas
) {
  await requireRole("supervisor");
  if (!Number.isInteger(id) || !["harian", "mingguan", "bulanan"].includes(frekuensi)) {
    return { ok: false, message: "Frekuensi checklist tidak valid." };
  }
  await query(`UPDATE ob_app.template_tugas SET frekuensi = $1 WHERE id = $2`, [
    frekuensi,
    id,
  ]);
  revalidatePath("/spv/checklist");
  return { ok: true };
}

export async function toggleAktifChecklistAction(id: number) {
  await requireRole("supervisor");
  if (!Number.isInteger(id) || id < 1) return { ok: false, message: "Butir checklist tidak valid." };
  await query(`UPDATE ob_app.template_tugas SET aktif = NOT aktif WHERE id = $1`, [id]);
  revalidatePath("/spv/checklist");
  return { ok: true };
}

export async function toggleAktifUserAction(targetUserId: number) {
  const spv = await requireRole("supervisor");
  if (spv.id === targetUserId) {
    return { ok: false, message: "Tidak bisa mengubah akun sendiri di sini." };
  }
  if (!Number.isInteger(targetUserId) || targetUserId < 1) return { ok: false, message: "Pengguna tidak valid." };
  await query(`UPDATE ob_app.pengguna SET aktif = NOT aktif WHERE id = $1`, [targetUserId]);
  revalidatePath("/spv/pengguna");
  return { ok: true, message: "Status pengguna diperbarui." };
}

export async function resetPasswordUserAction(targetUserId: number) {
  const spv = await requireRole("supervisor");
  if (spv.id === targetUserId) {
    return { ok: false, message: "Tidak bisa mengubah akun sendiri di sini." };
  }
  if (!Number.isInteger(targetUserId) || targetUserId < 1) return { ok: false, message: "Pengguna tidak valid." };

  const target = await queryOne<{ nama: string }>(
    `SELECT nama FROM ob_app.pengguna WHERE id = $1`,
    [targetUserId]
  );
  if (!target) {
    return { ok: false, message: "Pengguna tidak ditemukan." };
  }

  await query(
    `UPDATE ob_app.pengguna
     SET password_hash = $1, must_change = true
     WHERE id = $2`,
    [hashPassword(DEFAULT_PASSWORD), targetUserId]
  );

  revalidatePath("/spv/pengguna");
  return {
    ok: true,
    message: `Password ${target.nama} dikembalikan ke password awal (${DEFAULT_PASSWORD}).`,
  };
}

export async function tugaskanRequestAction(reqId: number, obId: number) {
  await requireRole("supervisor");
  const tglIso = getJakartaDateISO();

  const req = await queryOne<{
    id: number;
    lokasi_id: number;
    catatan: string;
    lok_nama: string;
    lok_jenis: string;
  }>(
    `SELECT r.id, r.lokasi_id, r.catatan, l.nama AS lok_nama, l.jenis AS lok_jenis
     FROM ob_app.request_pembersihan r
     JOIN ob_app.lokasi l ON l.id = r.lokasi_id
     WHERE r.id = $1`,
    [reqId]
  );
  if (!req) return { ok: false, message: "Permintaan tidak ditemukan." };

  const petugas = await queryOne<{ id: number; nama: string }>(
    `SELECT id, nama FROM ob_app.pengguna
     WHERE id = $1 AND peran = 'ob' AND aktif = true`,
    [obId]
  );
  if (!petugas) {
    return { ok: false, message: "Silakan pilih petugas OB yang valid terlebih dahulu." };
  }

  const tugasKhusus = `[Permintaan Klien] ${req.catatan.slice(0, 120)}`;
  const client = await getPool().connect();

  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE ob_app.request_pembersihan SET status = 'proses' WHERE id = $1`,
      [req.id]
    );

    const existingLap = await client.query<{ id: number; status: string }>(
      `SELECT id, status FROM ob_app.laporan WHERE tanggal = $1 AND lokasi_id = $2`,
      [tglIso, req.lokasi_id]
    );

    if (existingLap.rows[0]) {
      const lap = existingLap.rows[0];
      const nextStatus = ["selesai", "dicek"].includes(lap.status) ? "proses" : lap.status;
      if (["selesai", "dicek"].includes(lap.status)) {
        await client.query(
          `UPDATE ob_app.laporan
           SET user_id = $1, status = $2, waktu_selesai = NULL, waktu_periksa = NULL, diperiksa_oleh_id = NULL
           WHERE id = $3`,
          [petugas.id, nextStatus, lap.id]
        );
      } else {
        await client.query(`UPDATE ob_app.laporan SET user_id = $1 WHERE id = $2`, [
          petugas.id,
          lap.id,
        ]);
      }

      const dup = await client.query(
        `SELECT id FROM ob_app.laporan_item WHERE laporan_id = $1 AND nama_tugas = $2`,
        [lap.id, tugasKhusus]
      );
      if (dup.rows.length === 0) {
        await client.query(
          `UPDATE ob_app.laporan_item SET urutan = COALESCE(urutan, 1) + 1 WHERE laporan_id = $1`,
          [lap.id]
        );
        await client.query(
          `INSERT INTO ob_app.laporan_item (laporan_id, template_id, urutan, nama_tugas, selesai)
           VALUES ($1, NULL, 1, $2, false)`,
          [lap.id, tugasKhusus]
        );
      }
    } else {
      const insLap = await client.query<{ id: number }>(
        `INSERT INTO ob_app.laporan (tanggal, lokasi_id, user_id, status)
         VALUES ($1, $2, $3, 'belum')
         RETURNING id`,
        [tglIso, req.lokasi_id, petugas.id]
      );
      const lapId = insLap.rows[0].id;
      await client.query(
        `INSERT INTO ob_app.laporan_item (laporan_id, template_id, urutan, nama_tugas, selesai)
         VALUES ($1, NULL, 1, $2, false)`,
        [lapId, tugasKhusus]
      );

      const tmplRes = await client.query<{
        id: number;
        nama_tugas: string;
        frekuensi: string | null;
      }>(
        `SELECT id, nama_tugas, frekuensi
         FROM ob_app.template_tugas
         WHERE jenis = $1 AND aktif = true
         ORDER BY urutan ASC, id ASC`,
        [req.lok_jenis]
      );

      let urutan = 2;
      for (const t of tmplRes.rows) {
        if (!jatuhTempo(t.frekuensi, tglIso)) continue;
        await client.query(
          `INSERT INTO ob_app.laporan_item (laporan_id, template_id, urutan, nama_tugas, selesai)
           VALUES ($1, $2, $3, $4, false)`,
          [lapId, t.id, urutan, t.nama_tugas]
        );
        urutan += 1;
      }
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  revalidatePath("/spv/request");
  revalidatePath("/spv");
  revalidatePath("/hari-ini");
  revalidatePath("/client");

  return {
    ok: true,
    petugasNama: petugas.nama,
    message: `Permintaan #${req.id} (${req.lok_nama}) diproses & tugas langsung dikirim ke ${petugas.nama}.`,
  };
}

export async function selesaikanRequestAction(reqId: number, catatanSelesai: string) {
  await requireRole("supervisor");
  const nowTs = getJakartaNowTimestamp();
  const cleanCatatan = catatanSelesai.trim() || null;

  const req = await queryOne<{ id: number; lok_nama: string }>(
    `SELECT r.id, l.nama AS lok_nama
     FROM ob_app.request_pembersihan r
     JOIN ob_app.lokasi l ON l.id = r.lokasi_id
     WHERE r.id = $1`,
    [reqId]
  );
  if (!req) return { ok: false, message: "Permintaan tidak ditemukan." };

  await query(
    `UPDATE ob_app.request_pembersihan
     SET status = 'selesai', waktu_selesai = $1::timestamp, catatan_selesai = COALESCE($2, catatan_selesai)
     WHERE id = $3`,
    [nowTs, cleanCatatan, reqId]
  );

  revalidatePath("/spv/request");
  revalidatePath("/spv");
  revalidatePath("/client");
  revalidatePath("/hari-ini");

  return {
    ok: true,
    message: `Permintaan #${req.id} untuk ${req.lok_nama} ditandai 'Selesai'.`,
    waktuSelesai: new Date().toISOString(),
  };
}
