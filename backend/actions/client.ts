"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@backend/lib/auth";
import { getJakartaNowTimestamp, queryOne } from "@backend/lib/db";
import { uploadImageBuffer } from "@backend/lib/supabase";
import type { RequestPembersihan } from "@frontend/types/itsb";

export async function createRequestAction(formData: FormData): Promise<{
  ok: boolean;
  message: string;
  ticket?: RequestPembersihan;
}> {
  const user = await requireRole("client");
  const lokasiId = Number(formData.get("lokasi_id") || 0);
  const catatan = String(formData.get("catatan") || "").trim();
  const fotoEntry = formData.get("foto");

  const lok = await queryOne<{
    id: number;
    kode: string | null;
    gedung: string | null;
    lantai: string | null;
    nama: string;
    jenis: string;
    kelompok: string | null;
  }>(
    `SELECT id, kode, gedung, lantai, nama, jenis, kelompok
     FROM ob_app.lokasi WHERE id = $1`,
    [lokasiId]
  );

  if (!lok) {
    return { ok: false, message: "Ruangan yang dipilih tidak valid." };
  }
  if (!catatan) {
    return { ok: false, message: "Catatan atau alasan permintaan pembersihan wajib diisi." };
  }

  let fotoUrl: string | null = null;
  if (fotoEntry instanceof File && fotoEntry.size > 0) {
    const arrayBuffer = await fotoEntry.arrayBuffer();
    const uploaded = await uploadImageBuffer(Buffer.from(arrayBuffer), "requests");
    fotoUrl = uploaded.publicUrl;
  }

  const nowTs = getJakartaNowTimestamp();
  const inserted = await queryOne<{ id: number }>(
    `INSERT INTO ob_app.request_pembersihan
       (user_id, lokasi_id, waktu_buat, catatan, foto_url, status)
     VALUES ($1, $2, $3::timestamp, $4, $5, 'menunggu')
     RETURNING id`,
    [user.id, lok.id, nowTs, catatan, fotoUrl]
  );

  revalidatePath("/client");
  revalidatePath("/spv");
  revalidatePath("/spv/request");

  return {
    ok: true,
    message: `Permintaan pembersihan untuk ${lok.nama} berhasil dikirim!`,
    ticket: {
      id: inserted?.id ?? Date.now(),
      lokasi_id: lok.id,
      lokasi: lok,
      user_id: user.id,
      user,
      catatan,
      foto_url: fotoUrl,
      status: "menunggu",
      waktu_buat: new Date().toISOString(),
      waktu_selesai: null,
      catatan_selesai: null,
    },
  };
}
