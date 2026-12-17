-- Database schema for ITSB CLEAN Next.js / PostgreSQL application.
-- Safe to run more than once. The application connects using DATABASE_URL.
CREATE SCHEMA IF NOT EXISTS ob_app;

CREATE TABLE IF NOT EXISTS ob_app.pengguna (
  id SERIAL PRIMARY KEY,
  kode VARCHAR(10) UNIQUE,
  nama VARCHAR(100) NOT NULL,
  jabatan VARCHAR(20),
  peran VARCHAR(12) NOT NULL,
  divisi VARCHAR(12),
  username VARCHAR(40) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  must_change BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ob_app.lokasi (
  id SERIAL PRIMARY KEY,
  kode VARCHAR(10) UNIQUE,
  gedung VARCHAR(40),
  lantai VARCHAR(10),
  nama VARCHAR(120) NOT NULL,
  jenis VARCHAR(30) NOT NULL,
  kelompok VARCHAR(12),
  status_data VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS ob_app.template_tugas (
  id SERIAL PRIMARY KEY,
  jenis VARCHAR(30) NOT NULL,
  urutan INTEGER DEFAULT 1,
  nama_tugas VARCHAR(150) NOT NULL,
  frekuensi VARCHAR(10) DEFAULT 'harian',
  sumber VARCHAR(30),
  aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ob_app.penugasan (
  id SERIAL PRIMARY KEY,
  lokasi_id INTEGER NOT NULL UNIQUE REFERENCES ob_app.lokasi(id),
  user_id INTEGER NOT NULL REFERENCES ob_app.pengguna(id)
);

CREATE TABLE IF NOT EXISTS ob_app.laporan (
  id SERIAL PRIMARY KEY,
  tanggal DATE NOT NULL,
  lokasi_id INTEGER NOT NULL REFERENCES ob_app.lokasi(id),
  user_id INTEGER NOT NULL REFERENCES ob_app.pengguna(id),
  status VARCHAR(10) NOT NULL DEFAULT 'belum',
  waktu_mulai TIMESTAMP,
  waktu_selesai TIMESTAMP,
  diperiksa_oleh_id INTEGER REFERENCES ob_app.pengguna(id),
  waktu_periksa TIMESTAMP,
  catatan_spv TEXT,
  catatan_ob TEXT,
  CONSTRAINT uq_laporan_hari_ruang UNIQUE (tanggal, lokasi_id)
);

CREATE TABLE IF NOT EXISTS ob_app.laporan_item (
  id SERIAL PRIMARY KEY,
  laporan_id INTEGER NOT NULL REFERENCES ob_app.laporan(id) ON DELETE CASCADE,
  template_id INTEGER REFERENCES ob_app.template_tugas(id),
  urutan INTEGER DEFAULT 1,
  nama_tugas VARCHAR(150) NOT NULL,
  selesai BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS ob_app.foto (
  id SERIAL PRIMARY KEY,
  laporan_id INTEGER NOT NULL REFERENCES ob_app.laporan(id) ON DELETE CASCADE,
  jenis VARCHAR(10) NOT NULL,
  nama_file VARCHAR(120) NOT NULL,
  waktu_ambil TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ob_app.request_pembersihan (
  id SERIAL PRIMARY KEY,
  lokasi_id INTEGER NOT NULL REFERENCES ob_app.lokasi(id),
  user_id INTEGER NOT NULL REFERENCES ob_app.pengguna(id),
  catatan TEXT NOT NULL,
  foto_url TEXT,
  status VARCHAR(12) NOT NULL DEFAULT 'menunggu',
  waktu_buat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  waktu_selesai TIMESTAMP,
  catatan_selesai TEXT
);

-- Bring databases created by older Flask releases up to the current column set.
ALTER TABLE ob_app.laporan ADD COLUMN IF NOT EXISTS catatan_ob TEXT;
ALTER TABLE ob_app.request_pembersihan ADD COLUMN IF NOT EXISTS foto_url TEXT;

CREATE INDEX IF NOT EXISTS ix_laporan_tanggal ON ob_app.laporan(tanggal);
CREATE INDEX IF NOT EXISTS ix_laporan_user_tanggal ON ob_app.laporan(user_id, tanggal);
CREATE INDEX IF NOT EXISTS ix_request_status_waktu ON ob_app.request_pembersihan(status, waktu_buat DESC);

-- Make the application schema visible to the standard PostgREST roles when
-- the Supabase API is used for Storage metadata or other direct API access.
GRANT USAGE ON SCHEMA ob_app TO anon, authenticated, service_role;
