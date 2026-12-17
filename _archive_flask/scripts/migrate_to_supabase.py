"""
Migrasi data dari SQLite lokal ke Supabase PostgreSQL.
Urutan: lokasi → pengguna → template_tugas → penugasan → laporan → laporan_item → foto → request_pembersihan

Jalankan SEKALI saja dari direktori ob_app:
  python migrate_to_supabase.py

CATATAN: Script ini akan membuat schema 'ob_app' di Supabase jika belum ada,
lalu membuat semua tabel dan mengisi data dari SQLite lokal.
"""
import os, sys, sqlite3, traceback
from pathlib import Path

# ── Load .env
from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / ".env")

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    print("ERROR: DATABASE_URL tidak ada di .env")
    sys.exit(1)

SQLITE_PATH = Path(__file__).parent / "instance" / "ob.db"
if not SQLITE_PATH.exists():
    print(f"ERROR: SQLite tidak ditemukan di {SQLITE_PATH}")
    sys.exit(1)

print(f"SQLite  : {SQLITE_PATH}")
print(f"Postgres: {DATABASE_URL[:60]}...")

# ── Koneksi
import psycopg2
from psycopg2.extras import execute_values

pg_url = DATABASE_URL
if pg_url.startswith("postgres://"):
    pg_url = pg_url.replace("postgres://", "postgresql://", 1)

# psycopg2 pakai format berbeda — ekstrak komponen
import urllib.parse
result = urllib.parse.urlparse(pg_url)
pg_conn = psycopg2.connect(
    host=result.hostname,
    port=result.port or 5432,
    database=result.path.lstrip("/"),
    user=result.username,
    password=result.password,
    sslmode="require",
    connect_timeout=30,
)
pg_conn.autocommit = False
pg = pg_conn.cursor()

sq_conn = sqlite3.connect(str(SQLITE_PATH))
sq_conn.row_factory = sqlite3.Row
sq = sq_conn.cursor()

SCHEMA = "ob_app"

def pg_exec(sql, params=None):
    try:
        pg.execute(sql, params)
    except Exception as e:
        pg_conn.rollback()
        print(f"  PG ERROR: {e}\n  SQL: {sql[:200]}")
        raise

print("\n── Membuat schema jika belum ada ──")
pg_exec(f"CREATE SCHEMA IF NOT EXISTS {SCHEMA}")
pg_conn.commit()
print(f"  Schema '{SCHEMA}' siap.")

print("\n── Membuat tabel di Supabase ──")

DDL = f"""
CREATE TABLE IF NOT EXISTS {SCHEMA}.pengguna (
    id SERIAL PRIMARY KEY,
    kode VARCHAR(10) UNIQUE,
    nama VARCHAR(100) NOT NULL,
    jabatan VARCHAR(20),
    peran VARCHAR(12) NOT NULL,
    divisi VARCHAR(12),
    username VARCHAR(40) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    must_change BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS {SCHEMA}.lokasi (
    id SERIAL PRIMARY KEY,
    kode VARCHAR(10) UNIQUE,
    gedung VARCHAR(40),
    lantai VARCHAR(10),
    nama VARCHAR(120) NOT NULL,
    jenis VARCHAR(30) NOT NULL,
    kelompok VARCHAR(12),
    status_data VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS {SCHEMA}.template_tugas (
    id SERIAL PRIMARY KEY,
    jenis VARCHAR(30) NOT NULL,
    urutan INTEGER DEFAULT 1,
    nama_tugas VARCHAR(150) NOT NULL,
    frekuensi VARCHAR(10) DEFAULT 'harian',
    sumber VARCHAR(30),
    aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS {SCHEMA}.penugasan (
    id SERIAL PRIMARY KEY,
    lokasi_id INTEGER NOT NULL UNIQUE REFERENCES {SCHEMA}.lokasi(id),
    user_id INTEGER NOT NULL REFERENCES {SCHEMA}.pengguna(id)
);

CREATE TABLE IF NOT EXISTS {SCHEMA}.laporan (
    id SERIAL PRIMARY KEY,
    tanggal DATE NOT NULL,
    lokasi_id INTEGER NOT NULL REFERENCES {SCHEMA}.lokasi(id),
    user_id INTEGER NOT NULL REFERENCES {SCHEMA}.pengguna(id),
    status VARCHAR(10) NOT NULL DEFAULT 'belum',
    waktu_mulai TIMESTAMP,
    waktu_selesai TIMESTAMP,
    diperiksa_oleh_id INTEGER REFERENCES {SCHEMA}.pengguna(id),
    waktu_periksa TIMESTAMP,
    catatan_spv TEXT,
    UNIQUE(tanggal, lokasi_id)
);

CREATE TABLE IF NOT EXISTS {SCHEMA}.laporan_item (
    id SERIAL PRIMARY KEY,
    laporan_id INTEGER NOT NULL REFERENCES {SCHEMA}.laporan(id),
    template_id INTEGER REFERENCES {SCHEMA}.template_tugas(id),
    urutan INTEGER DEFAULT 1,
    nama_tugas VARCHAR(150) NOT NULL,
    selesai BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS {SCHEMA}.foto (
    id SERIAL PRIMARY KEY,
    laporan_id INTEGER NOT NULL REFERENCES {SCHEMA}.laporan(id),
    jenis VARCHAR(10) NOT NULL,
    nama_file VARCHAR(120) NOT NULL,
    waktu_ambil TIMESTAMP
);

CREATE TABLE IF NOT EXISTS {SCHEMA}.request_pembersihan (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES {SCHEMA}.pengguna(id),
    lokasi_id INTEGER NOT NULL REFERENCES {SCHEMA}.lokasi(id),
    waktu_buat TIMESTAMP NOT NULL,
    catatan TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'menunggu',
    waktu_selesai TIMESTAMP,
    catatan_selesai TEXT
);
"""

for stmt in DDL.strip().split(";"):
    stmt = stmt.strip()
    if stmt:
        pg_exec(stmt)

pg_conn.commit()
print("  Semua tabel siap.")


def migrate_table(sq_cursor, pg_cursor, sq_table, pg_table_full, columns, reset_seq=True):
    sq_cursor.execute(f"SELECT {', '.join(columns)} FROM {sq_table}")
    rows = sq_cursor.fetchall()
    if not rows:
        print(f"  {sq_table}: 0 baris (kosong, dilewati)")
        return 0

    # Hapus data lama di PG
    pg_cursor.execute(f"DELETE FROM {pg_table_full}")

    # Reset sequence agar id mulai dari 1
    if reset_seq and 'id' in columns:
        tbl = pg_table_full.split('.')[-1]
        pg_cursor.execute(f"ALTER SEQUENCE IF EXISTS {pg_table_full.split('.')[0]}.{tbl}_id_seq RESTART WITH 1")

    col_list = ", ".join(columns)
    placeholders = ", ".join(["%s"] * len(columns))
    data = [tuple(row[c] for c in columns) for row in rows]

    # Kolom boolean di SQLite disimpan sebagai 0/1 integer — convert ke bool untuk PostgreSQL
    BOOL_COLUMNS = {"aktif", "must_change", "selesai"}
    bool_indices = [i for i, c in enumerate(columns) if c in BOOL_COLUMNS]

    converted_data = []
    for row_data in data:
        row_list = list(row_data)
        for idx in bool_indices:
            row_list[idx] = bool(row_list[idx])
        converted_data.append(tuple(row_list))

    for row_data in converted_data:
        pg_cursor.execute(
            f"INSERT INTO {pg_table_full} ({col_list}) VALUES ({placeholders}) ON CONFLICT DO NOTHING",
            row_data
        )

    # Update sequence ke max id
    if reset_seq and 'id' in columns:
        pg_cursor.execute(
            f"SELECT setval('{pg_table_full.split('.')[0]}.{pg_table_full.split('.')[-1]}_id_seq', COALESCE(MAX(id), 1)) FROM {pg_table_full}"
        )

    print(f"  {sq_table}: {len(rows)} baris dimigrasi")
    return len(rows)


print("\n── Migrasi data ──")

# Urutan: fk-safe
tables = [
    ("lokasi",               f"{SCHEMA}.lokasi",               ["id","kode","gedung","lantai","nama","jenis","kelompok","status_data"]),
    ("pengguna",             f"{SCHEMA}.pengguna",             ["id","kode","nama","jabatan","peran","divisi","username","password_hash","aktif","must_change"]),
    ("template_tugas",       f"{SCHEMA}.template_tugas",       ["id","jenis","urutan","nama_tugas","frekuensi","sumber","aktif"]),
    ("penugasan",            f"{SCHEMA}.penugasan",            ["id","lokasi_id","user_id"]),
    ("laporan",              f"{SCHEMA}.laporan",              ["id","tanggal","lokasi_id","user_id","status","waktu_mulai","waktu_selesai","diperiksa_oleh_id","waktu_periksa","catatan_spv"]),
    ("laporan_item",         f"{SCHEMA}.laporan_item",         ["id","laporan_id","template_id","urutan","nama_tugas","selesai"]),
    ("foto",                 f"{SCHEMA}.foto",                 ["id","laporan_id","jenis","nama_file","waktu_ambil"]),
    ("request_pembersihan",  f"{SCHEMA}.request_pembersihan",  ["id","user_id","lokasi_id","waktu_buat","catatan","status","waktu_selesai","catatan_selesai"]),
]

total = 0
try:
    for sq_tbl, pg_tbl, cols in tables:
        n = migrate_table(sq, pg, sq_tbl, pg_tbl, cols)
        total += n
    pg_conn.commit()
    print(f"\n✅ SELESAI! Total {total} baris berhasil dimigrasi ke Supabase.")
except Exception as e:
    pg_conn.rollback()
    print(f"\n❌ GAGAL: {e}")
    traceback.print_exc()
finally:
    sq_conn.close()
    pg_conn.close()
