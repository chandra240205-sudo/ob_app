import { Pool, type QueryResultRow } from "pg";

declare global {
  var __itsbPgPool: Pool | undefined;
}

function getDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("DATABASE_URL belum diatur di environment (.env).");
  }
  return raw.startsWith("postgres://")
    ? raw.replace(/^postgres:\/\//, "postgresql://")
    : raw;
}

export function getPool(): Pool {
  if (!globalThis.__itsbPgPool) {
    globalThis.__itsbPgPool = new Pool({
      connectionString: getDatabaseUrl(),
      ssl: { rejectUnauthorized: false },
      max: 2,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      keepAlive: true,
    });
  }
  return globalThis.__itsbPgPool;
}

const RETRYABLE_READ_ERRORS = new Set(["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "EPIPE"]);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isTransientReadError(error: unknown): boolean {
  const err = error as NodeJS.ErrnoException;
  return (
    Boolean(err.code && RETRYABLE_READ_ERRORS.has(err.code)) ||
    /connection terminated unexpectedly|client network socket disconnected before secure tls connection was established|socket hang up/i.test(
      err.message || ""
    )
  );
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const isReadQuery = /^\s*SELECT\b/i.test(sql);
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await getPool().query<T>(sql, params);
      return res.rows;
    } catch (error) {
      if (!isReadQuery || attempt >= 2 || !isTransientReadError(error)) {
        throw error;
      }
      await wait(250 * (attempt + 1));
    }
  }
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export function getJakartaDateISO(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getJakartaNowTimestamp(): string {
  // Menghasilkan YYYY-MM-DD HH:mm:ss pada zona Asia/Jakarta untuk kolom TIMESTAMP WITHOUT TIME ZONE
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

export function jatuhTempo(frekuensi: string | null | undefined, tglIso: string): boolean {
  const [y, m, d] = tglIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (frekuensi === "mingguan") {
    return dt.getUTCDay() === 1; // Senin
  }
  if (frekuensi === "bulanan") {
    return d === 1;
  }
  return true;
}
