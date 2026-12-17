"use server";

import { redirect } from "next/navigation";
import {
  clearSessionCookie,
  getHomePathByRole,
  requireUser,
  setSessionCookie,
} from "@backend/lib/auth";
import { query, queryOne } from "@backend/lib/db";
import { hashPassword, verifyPassword } from "@backend/lib/password";
import type { UserRole } from "@frontend/types/itsb";

const DEFAULT_PASSWORD = process.env.SEED_PASSWORD || "KBM-2026-ITSB";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function loginAction(
  usernameRaw: string,
  password: string
): Promise<ActionResult & { redirectTo?: string }> {
  const username = usernameRaw.trim().toLowerCase();
  if (!username || !password) {
    return { ok: false, message: "Username dan password wajib diisi." };
  }

  const user = await queryOne<{
    id: number;
    peran: UserRole;
    aktif: boolean;
    must_change: boolean;
    password_hash: string;
  }>(
    `SELECT id, peran, aktif, must_change, password_hash
     FROM ob_app.pengguna
     WHERE username = $1`,
    [username]
  );

  if (!user || !user.aktif || !verifyPassword(password, user.password_hash)) {
    return { ok: false, message: "Username atau password salah." };
  }

  await setSessionCookie(user.id);
  const redirectTo = user.must_change ? "/ganti-password" : getHomePathByRole(user.peran);
  return { ok: true, message: "Berhasil masuk.", redirectTo };
}

export async function registerAction(input: {
  nama: string;
  username: string;
  peranPilihan: string;
  password: string;
  konfirmasi: string;
}): Promise<ActionResult> {
  const nama = input.nama.trim();
  const username = input.username.trim().toLowerCase();
  const pw = input.password;
  const ulang = input.konfirmasi;

  if (!nama || !username || !pw) {
    return { ok: false, message: "Nama, username, dan password wajib diisi." };
  }
  if (!/^[a-z0-9_.-]+$/.test(username)) {
    return {
      ok: false,
      message: "Username hanya boleh berisi huruf, angka, titik, atau garis bawah.",
    };
  }
  if (pw.length < 6) {
    return { ok: false, message: "Password minimal 6 karakter." };
  }
  if (pw !== ulang) {
    return { ok: false, message: "Password dan konfirmasi password tidak sama." };
  }

  const existing = await queryOne<{ id: number }>(
    `SELECT id FROM ob_app.pengguna WHERE username = $1`,
    [username]
  );
  if (existing) {
    return {
      ok: false,
      message: `Username '${username}' sudah digunakan. Silakan gunakan username lain.`,
    };
  }

  if (!["client", "ob_cleaning", "ob_taman"].includes(input.peranPilihan)) {
    return { ok: false, message: "Peran yang dipilih tidak valid." };
  }

  let peran: UserRole = "ob";
  let jabatan = "Crew";
  let divisi = "cleaning";

  if (input.peranPilihan === "client") {
    peran = "client";
    jabatan = "Client";
    divisi = "umum";
  } else if (input.peranPilihan === "ob_taman") {
    peran = "ob";
    jabatan = "Gardener";
    divisi = "taman";
  }

  const kodeRows = await query<{ kode: string | null }>(
    `SELECT kode FROM ob_app.pengguna WHERE kode IS NOT NULL`
  );
  const nums = kodeRows
    .map((r) => {
      const m = r.kode?.match(/\d+/);
      return m ? Number(m[0]) : 0;
    })
    .filter((n) => n > 0);
  const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  const kode = `U${String(nextNum).padStart(2, "0")}`;

  await query(
    `INSERT INTO ob_app.pengguna
       (kode, nama, jabatan, peran, divisi, username, password_hash, aktif, must_change)
     VALUES ($1, $2, $3, $4, $5, $6, $7, true, false)`,
    [kode, nama, jabatan, peran, divisi, username, hashPassword(pw)]
  );

  return {
    ok: true,
    message: "Pendaftaran berhasil! Silakan masuk dengan akun baru Anda.",
  };
}

export async function logoutAction(): Promise<never> {
  await clearSessionCookie();
  redirect("/login");
}

export async function gantiPasswordAction(input: {
  lama: string;
  baru: string;
  ulang: string;
}): Promise<ActionResult & { redirectTo?: string }> {
  const user = await requireUser({ allowMustChange: true });

  const row = await queryOne<{ password_hash: string }>(
    `SELECT password_hash FROM ob_app.pengguna WHERE id = $1`,
    [user.id]
  );

  if (!row || !verifyPassword(input.lama, row.password_hash)) {
    return { ok: false, message: "Password lama salah." };
  }
  if (input.baru === DEFAULT_PASSWORD) {
    return { ok: false, message: "Password baru tidak boleh sama dengan password awal." };
  }
  if (input.baru.length < 8) {
    return { ok: false, message: "Password baru minimal 8 karakter." };
  }
  if (input.baru !== input.ulang) {
    return { ok: false, message: "Pengulangan password tidak sama." };
  }

  await query(
    `UPDATE ob_app.pengguna
     SET password_hash = $1, must_change = false
     WHERE id = $2`,
    [hashPassword(input.baru), user.id]
  );

  return {
    ok: true,
    message: "Password berhasil diganti.",
    redirectTo: getHomePathByRole(user.peran),
  };
}
