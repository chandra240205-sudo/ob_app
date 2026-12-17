import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const BUCKET_REQUEST_FOTO = "request_foto";

export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export function resolveFotoUrl(namaFileOrUrl: string): string {
  if (!namaFileOrUrl) return "";
  if (namaFileOrUrl.startsWith("http://") || namaFileOrUrl.startsWith("https://") || namaFileOrUrl.startsWith("/")) {
    return namaFileOrUrl;
  }
  const baseUrl = process.env.SUPABASE_URL;
  if (baseUrl && namaFileOrUrl.includes("/")) {
    return `${baseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET_REQUEST_FOTO}/${namaFileOrUrl}`;
  }
  return `/uploads/${namaFileOrUrl}`;
}

/**
 * Unggah berkas gambar ke Supabase Storage (bucket `request_foto`),
 * atau fallback ke `public/uploads` jika kredensial Supabase belum diatur.
 */
export async function uploadImageBuffer(
  buffer: Buffer,
  folderPrefix: string
): Promise<{ storagePath: string; publicUrl: string }> {
  const rand = crypto.randomBytes(5).toString("hex");
  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const fileName = `${dateTag}_${rand}.jpg`;
  const storagePath = `${folderPrefix}/${fileName}`;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.storage
      .from(BUCKET_REQUEST_FOTO)
      .upload(storagePath, buffer, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (error) {
      throw new Error(`Gagal mengunggah ke Supabase Storage: ${error.message}`);
    }

    const { data } = supabase.storage.from(BUCKET_REQUEST_FOTO).getPublicUrl(storagePath);
    return { storagePath, publicUrl: data.publicUrl };
  }

  // Fallback lokal
  const localDir = path.join(process.cwd(), "public", "uploads", folderPrefix);
  await fs.mkdir(localDir, { recursive: true });
  await fs.writeFile(path.join(localDir, fileName), buffer);
  return {
    storagePath: `/uploads/${storagePath}`,
    publicUrl: `/uploads/${storagePath}`,
  };
}
