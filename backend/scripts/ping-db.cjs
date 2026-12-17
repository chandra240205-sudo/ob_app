const { loadEnvConfig } = require("@next/env");
const { Client } = require("pg");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "../..");
loadEnvConfig(projectRoot);

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diatur.");
  process.exit(2);
}

const port = Number(process.argv[2]);
const connectionUrl = new URL(process.env.DATABASE_URL);
if ([5432, 6543].includes(port)) connectionUrl.port = String(port);

const client = new Client({
  connectionString: connectionUrl.toString(),
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
});

(async () => {
  try {
    await client.connect();
    await client.query("SELECT id FROM ob_app.pengguna WHERE aktif = true LIMIT 1");
    console.log(`PostgreSQL and ob_app query succeeded on port ${connectionUrl.port}.`);
    process.exit(0);
  } catch (error) {
    console.error(`PostgreSQL connection failed on port ${connectionUrl.port}:`, error.code || error.name);
    process.exit(1);
  }
})();
