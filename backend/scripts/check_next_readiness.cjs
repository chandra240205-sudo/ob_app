const { loadEnvConfig } = require("@next/env");
const { Client } = require("pg");
const crypto = require("node:crypto");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "../..");
loadEnvConfig(projectRoot);

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diatur.");
  process.exit(2);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
});
const tables = [
  "pengguna",
  "lokasi",
  "template_tugas",
  "penugasan",
  "laporan",
  "laporan_item",
  "foto",
  "request_pembersihan",
];

function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split("$");
  if (parts.length !== 3) return false;
  const [method, salt, expectedHex] = parts;
  let derived;
  if (method.startsWith("scrypt:")) {
    const [N = 32768, r = 8, p = 1] = method.slice(7).split(":").map(Number);
    derived = crypto.scryptSync(password, salt, 64, { N, r, p, maxmem: 128 * 1024 * 1024 });
  } else if (method.startsWith("pbkdf2:sha256")) {
    const iterations = Number(method.split(":")[2] || 600000);
    derived = crypto.pbkdf2Sync(password, salt, iterations, 32, "sha256");
  } else return false;
  const expected = Buffer.from(expectedHex, "hex");
  return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
}

(async () => {
  const problems = [];
  try {
    await client.connect();
    const { rows: tableRows } = await client.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = $1 AND table_type = $2`,
      ["ob_app", "BASE TABLE"]
    );
    const present = new Set(tableRows.map((row) => row.table_name));
    for (const table of tables) {
      if (!present.has(table)) problems.push(`Tabel ob_app.${table} belum ada.`);
    }

    if (tables.every((table) => present.has(table))) {
      const counts = {};
      for (const table of tables) {
        const { rows } = await client.query(`SELECT COUNT(*)::int AS count FROM ob_app.${table}`);
        counts[table] = rows[0].count;
      }
      console.log("Jumlah data:", JSON.stringify(counts));
      if (!counts.pengguna) problems.push("Belum ada akun pengguna; isi data awal sebelum login.");
      if (!counts.lokasi) problems.push("Belum ada data lokasi.");
      if (!counts.template_tugas) problems.push("Belum ada template checklist.");

      const { rows: demoUsers } = await client.query(
        "SELECT username, password_hash, aktif FROM ob_app.pengguna WHERE username = ANY($1::text[])",
        [["admin", "indri", "client"]]
      );
      const seedPassword = process.env.SEED_PASSWORD || "KBM-2026-ITSB";
      for (const username of ["admin", "indri", "client"]) {
        const account = demoUsers.find((row) => row.username === username);
        const works = account?.aktif && ["admin123", seedPassword].some((password) => verifyPassword(password, account.password_hash));
        console.log(`Akun demo ${username}: ${works ? "bisa login" : "tidak cocok dengan kredensial demo bawaan"}`);
      }
    }

    const { rows: columns } = await client.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = $2`,
      ["ob_app", "laporan"]
    );
    if (!columns.some((column) => column.column_name === "catatan_ob")) {
      problems.push("Kolom ob_app.laporan.catatan_ob belum ada.");
    }

    try {
      const { rows: buckets } = await client.query(
        "SELECT id, public FROM storage.buckets WHERE id = $1",
        ["request_foto"]
      );
      if (!buckets[0]) problems.push("Bucket Supabase Storage request_foto belum ada.");
      else if (!buckets[0].public) problems.push("Bucket request_foto belum public, sedangkan aplikasi membentuk public URL.");
      else console.log("Supabase Storage request_foto: tersedia dan public.");
    } catch (error) {
      console.log("Status bucket tidak dapat dibaca lewat koneksi database:", error.code || error.name);
    }
  } catch (error) {
    const message = String(error.message || "").replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[redacted connection]");
    console.error("Pemeriksaan kesiapan database gagal:", error.code || error.name, message);
    process.exitCode = 1;
    return;
  } finally {
    await client.end().catch(() => undefined);
  }

  if (problems.length) {
    console.error("Perlu ditindaklanjuti:\n- " + problems.join("\n- "));
    process.exitCode = 1;
  } else {
    console.log("Database Next.js siap untuk dipakai.");
  }
})();
