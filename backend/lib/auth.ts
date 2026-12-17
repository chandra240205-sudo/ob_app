import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { queryOne } from "./db";
import type { User, UserRole } from "@frontend/types/itsb";

export const SESSION_COOKIE_NAME = "itsb_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

function getSecret(): string {
  if (process.env.OB_SECRET) return process.env.OB_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("OB_SECRET wajib diatur pada environment production.");
  }
  const seed = process.env.DATABASE_URL || process.env.SUPABASE_KEY || "itsb-clean-local-secret";
  return crypto.createHash("sha256").update(seed).digest("hex");
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(payloadB64).digest("base64url");
}

export function createSessionToken(userId: number): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payloadB64 = Buffer.from(JSON.stringify({ uid: userId, exp })).toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = signPayload(payloadB64);

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      uid?: number;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: number): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const uid = verifySessionToken(token);
  if (!uid) return null;

  const user = await queryOne<User>(
    `SELECT id, kode, nama, jabatan, peran, divisi, username, aktif, must_change
     FROM ob_app.pengguna
     WHERE id = $1 AND aktif = true`,
    [uid]
  );

  return user;
}

export function getHomePathByRole(peran: UserRole): string {
  if (peran === "supervisor") return "/spv";
  if (peran === "client") return "/client";
  return "/hari-ini";
}

export async function requireUser(options?: { allowMustChange?: boolean }): Promise<User> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.must_change && !options?.allowMustChange) {
    redirect("/ganti-password");
  }
  return user;
}

export async function requireRole(role: UserRole): Promise<User> {
  const user = await requireUser();
  if (user.peran !== role) {
    redirect(getHomePathByRole(user.peran));
  }
  return user;
}
