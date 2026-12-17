const { loadEnvConfig } = require("@next/env");
const { Client } = require("pg");
const path = require("node:path");

loadEnvConfig(path.resolve(__dirname, "../.."));

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diatur.");
  process.exit(2);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
});

(async () => {
  try {
    await client.connect();
    const { rows } = await client.query(
      `SELECT table_name, column_name, data_type, is_nullable
       FROM information_schema.columns
       WHERE table_schema = $1
       ORDER BY table_name, ordinal_position`,
      ["ob_app"]
    );

    if (rows.length === 0) {
      console.log("Schema ob_app tidak memiliki tabel/kolom yang dapat dibaca.");
      process.exitCode = 1;
    } else {
      let currentTable = "";
      for (const row of rows) {
        if (row.table_name !== currentTable) {
          currentTable = row.table_name;
          console.log(`\n${currentTable}`);
        }
        console.log(`  ${row.column_name}: ${row.data_type}${row.is_nullable === "NO" ? " NOT NULL" : ""}`);
      }
    }
  } catch (error) {
    const message = String(error.message || "").replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[redacted connection]");
    console.error("Gagal membaca schema ob_app:", error.code || error.name, message);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => undefined);
  }
})();
