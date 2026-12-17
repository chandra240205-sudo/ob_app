const fs = require("node:fs");
const path = require("node:path");
const { loadEnvConfig } = require("@next/env");
const { Client } = require("pg");

const projectRoot = path.resolve(__dirname, "../..");
loadEnvConfig(projectRoot);

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diatur.");
  process.exit(2);
}

const migration = path.join(
  projectRoot,
  "backend",
  "supabase",
  "migrations",
  "202612170001_ob_app_schema.sql"
);
const sql = fs.readFileSync(migration, "utf8");
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
});

(async () => {
  try {
    await client.connect();
    await client.query(sql);
    console.log("Schema ob_app berhasil disinkronkan dengan migrasi aplikasi.");
  } catch (error) {
    console.error("Migrasi schema gagal:", error.code || error.name);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => undefined);
  }
})();
