"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@backend/lib/auth";
import { getJakartaNowTimestamp, query, queryOne } from "@backend/lib/db";
import { resolveFotoUrl, uploadImageBuffer } from "@backend/lib/supabase";
import type { FotoDokumentasi, LaporanStatus } from "@frontend/types/itsb";

async function assertLaporanAccess(lapId: number, userId: number, peran: string) {
  const lap = await queryOne<{
    id: number;
    user_id: number;
    status: LaporanStatus;
    waktu_mulai: unknown;
  }>(
    `SELECT id, user_id, status, waktu_mulai
     FROM ob_app.laporan WHERE id = $1`,
    [lapId]
  );
  if (!lap) throw new Error("Laporan tidak ditemukan.");
  if (peran !== "supervisor" && lap.user_id !== userId) {
    throw new Error("Anda tidak memiliki akses ke laporan ini.");
  }
  return lap;
}

export async function simpanChecklistAction(lapId: number, checkedIds: number[]) {
  const user = await requireUser();
  const lap = await assertLaporanAccess(lapId, user.id, user.peran);

  if (user.peran !== "supervisor" && !["belum", "proses"].includes(lap.status)) {
    return { ok: false, message: "Laporan yang sudah selesai tidak dapat diubah." };
  }

  await query(
    `UPDATE ob_app.laporan_item
     SET selesai = (id = ANY($1::int[]))
     WHERE laporan_id = $2`,
    [checkedIds, lapId]
  );

  const fotoCountRow = await queryOne<{ cnt: string }>(
    `SELECT COUNT(*)::text AS cnt FROM ob_app.foto WHERE laporan_id = $1`,
    [lapId]
  );
  const hasActivity = checkedIds.length > 0 || Number(fotoCountRow?.cnt ?? 0) > 0;
  const nowTs = getJakartaNowTimestamp();

  if (!lap.waktu_mulai && hasActivity) {
    await query(
      `UPDATE ob_app.laporan SET waktu_mulai = $1::timestamp WHERE id = $2`,
      [nowTs, lapId]
    );
  }

  let nextStatus = lap.status;
  if (["belum", "proses"].includes(lap.status)) {
    nextStatus = hasActivity ? "proses" : "belum";
    await query(`UPDATE ob_app.laporan SET status = $1 WHERE id = $2`, [nextStatus, lapId]);
  }

  revalidatePath(`/laporan/${lapId}`);
  revalidatePath("/hari-ini");
  revalidatePath("/spv");

  return { ok: true, message: "Checklist disimpan.", status: nextStatus };
}

export async function uploadFotoLaporanAction(
  lapId: number,
  formData: FormData
): Promise<{ ok: boolean; message: string; foto?: FotoDokumentasi }> {
  const user = await requireUser();
  const lap = await assertLaporanAccess(lapId, user.id, user.peran);

  if (user.peran !== "supervisor" && !["belum", "proses"].includes(lap.status)) {
    return { ok: false, message: "Laporan sudah selesai atau dikunci." };
  }

  const entry = formData.get("foto");
  if (!(entry instanceof File) || entry.size === 0) {
    return { ok: false, message: "Pilih berkas gambar terlebih dahulu." };
  }

  const jenis = String(formData.get("jenis") || "after");
  const validJenis = ["before", "process", "after"].includes(jenis) ? jenis : "after";

  const arrayBuffer = await entry.arrayBuffer();
  const uploaded = await uploadImageBuffer(Buffer.from(arrayBuffer), `laporan/${lapId}`);
  const nowTs = getJakartaNowTimestamp();

  const inserted = await queryOne<{ id: number }>(
    `INSERT INTO ob_app.foto (laporan_id, jenis, nama_file, waktu_ambil)
     VALUES ($1, $2, $3, $4::timestamp)
     RETURNING id`,
    [lapId, validJenis, uploaded.storagePath.slice(0, 120), nowTs]
  );

  if (!lap.waktu_mulai) {
    await query(
      `UPDATE ob_app.laporan SET waktu_mulai = $1::timestamp WHERE id = $2`,
      [nowTs, lapId]
    );
  }
  if (lap.status === "belum") {
    await query(`UPDATE ob_app.laporan SET status = 'proses' WHERE id = $1`, [lapId]);
  }

  revalidatePath(`/laporan/${lapId}`);
  revalidatePath("/hari-ini");
  revalidatePath("/spv");

  return {
    ok: true,
    message: "1 foto tersimpan.",
    foto: {
      id: inserted?.id ?? Date.now(),
      laporan_id: lapId,
      jenis: validJenis,
      nama_file: uploaded.storagePath,
      url: resolveFotoUrl(uploaded.storagePath),
      waktu_ambil: new Date().toISOString(),
    },
  };
}

export async function hapusFotoLaporanAction(lapId: number, fotoId: number) {
  const user = await requireUser();
  const lap = await assertLaporanAccess(lapId, user.id, user.peran);

  if (user.peran !== "supervisor" && !["belum", "proses"].includes(lap.status)) {
    return { ok: false, message: "Laporan sudah dikunci." };
  }

  await query(`DELETE FROM ob_app.foto WHERE id = $1 AND laporan_id = $2`, [fotoId, lapId]);

  revalidatePath(`/laporan/${lapId}`);
  revalidatePath("/hari-ini");
  revalidatePath("/spv");

  return { ok: true, message: "Foto dokumentasi dihapus." };
}

export async function simpanCatatanObAction(lapId: number, catatanOb: string) {
  const user = await requireUser();
  await assertLaporanAccess(lapId, user.id, user.peran);

  await query(`UPDATE ob_app.laporan SET catatan_ob = $1 WHERE id = $2`, [
    catatanOb.trim() || null,
    lapId,
  ]);

  revalidatePath(`/laporan/${lapId}`);
  return { ok: true, message: "Catatan petugas disimpan." };
}

export async function reviewSpvAction(
  lapId: number,
  status: LaporanStatus,
  catatanSpv: string
) {
  const user = await requireRole("supervisor");
  const nowTs = getJakartaNowTimestamp();
  const cleanCatatan = catatanSpv.trim().slice(0, 500) || null;

  if (status === "dicek") {
    await query(
      `UPDATE ob_app.laporan
       SET status = 'dicek', diperiksa_oleh_id = $1, waktu_periksa = $2::timestamp, catatan_spv = $3
       WHERE id = $4`,
      [user.id, nowTs, cleanCatatan, lapId]
    );
  } else if (status === "selesai") {
    await query(
      `UPDATE ob_app.laporan
       SET status = 'selesai', waktu_selesai = COALESCE(waktu_selesai, $1::timestamp), catatan_spv = $2
       WHERE id = $3`,
      [nowTs, cleanCatatan, lapId]
    );
  } else {
    await query(
      `UPDATE ob_app.laporan
       SET status = $1, waktu_selesai = NULL, waktu_periksa = NULL, diperiksa_oleh_id = NULL, catatan_spv = $2
       WHERE id = $3`,
      [status, cleanCatatan, lapId]
    );
  }

  revalidatePath(`/laporan/${lapId}`);
  revalidatePath("/spv");
  revalidatePath("/hari-ini");

  return { ok: true, message: "Hasil review Supervisor berhasil disimpan." };
}
