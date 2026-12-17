import crypto from "crypto";

const DEFAULT_SCRYPT_N = 32768;
const DEFAULT_SCRYPT_R = 8;
const DEFAULT_SCRYPT_P = 1;

function safeHexEqual(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  const aBuf = Buffer.from(aHex, "hex");
  const bBuf = Buffer.from(bHex, "hex");
  if (aBuf.length !== bBuf.length || aBuf.length === 0) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

/**
 * Verifikasi hash password kompatibel dengan format Werkzeug (`scrypt:...` dan `pbkdf2:sha256:...`).
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !password) return false;

  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [method, salt, expectedHex] = parts;

  if (method.startsWith("scrypt:")) {
    const params = method.slice("scrypt:".length).split(":").map(Number);
    const N = params[0] || DEFAULT_SCRYPT_N;
    const r = params[1] || DEFAULT_SCRYPT_R;
    const p = params[2] || DEFAULT_SCRYPT_P;

    const derived = crypto.scryptSync(password, salt, 64, {
      N,
      r,
      p,
      maxmem: 128 * 1024 * 1024,
    });
    return safeHexEqual(derived.toString("hex"), expectedHex);
  }

  if (method.startsWith("pbkdf2:sha256")) {
    const iterStr = method.split(":")[2];
    const iterations = iterStr ? Number(iterStr) : 600000;
    const derived = crypto.pbkdf2Sync(password, salt, iterations, 32, "sha256");
    return safeHexEqual(derived.toString("hex"), expectedHex);
  }

  return false;
}

const SALT_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function generateSalt(length = 16): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SALT_CHARS[bytes[i] % SALT_CHARS.length];
  }
  return out;
}

/**
 * Buat hash password format Werkzeug (`scrypt:32768:8:1$...`) agar kompatibel penuh dengan data existing.
 */
export function hashPassword(password: string): string {
  const salt = generateSalt(16);
  const derived = crypto.scryptSync(password, salt, 64, {
    N: DEFAULT_SCRYPT_N,
    r: DEFAULT_SCRYPT_R,
    p: DEFAULT_SCRYPT_P,
    maxmem: 128 * 1024 * 1024,
  });
  return `scrypt:${DEFAULT_SCRYPT_N}:${DEFAULT_SCRYPT_R}:${DEFAULT_SCRYPT_P}$${salt}$${derived.toString("hex")}`;
}
