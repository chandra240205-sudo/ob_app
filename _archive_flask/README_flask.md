# ITSB CLEAN

> **Status migrasi:** aplikasi Flask lama masih tersedia di root (`app.py`). Migrasi Next.js berada di `src/` dan merupakan jalur yang sedang dikembangkan. Petunjuk untuk menjalankan Next.js ada di bagian **Menjalankan aplikasi Next.js**.

ITSB CLEAN adalah aplikasi web manajemen kebersihan dan perawatan area kampus Institut Teknologi Sains Bandung (ITSB). Aplikasi menyediakan portal operasional berbasis peran untuk **Supervisor**, petugas lapangan (**Crew** dan **Gardener**), serta **Client**, dilengkapi laporan harian, bukti foto, helpdesk permintaan pembersihan, dan halaman panduan penggunaan per peran.

## Fitur

### Supervisor
- **Dashboard Monitoring** (`/spv`): memantau progres laporan harian melalui 4 kartu KPI, filter gedung di sidebar, kolom pencarian ruangan/petugas, serta 3 mode tampilan (**Daftar Laporan**, **Progres per OB**, dan **Timeline Pengerjaan**).
- **Penugasan OB** (`/spv/penugasan`): mengatur penanggung jawab ruangan per gedung dan lantai.
- **Master Checklist** (`/spv/checklist`): mengelola butir checklist baku per jenis lokasi serta frekuensi tugas (`harian`, `mingguan`, `bulanan`).
- **Pemeriksaan Laporan** (`/spv/laporan/<id>/periksa` & `/buka`): memeriksa laporan yang selesai, memberi catatan evaluasi, atau mengembalikan laporan ke OB untuk diperbaiki.
- **Permintaan Klien** (`/spv/request`): meninjau keluhan dan foto lampiran dari Client dengan filter status (`Semua`, `Menunggu`, `Diproses`, `Selesai`), **menugaskan langsung ke petugas OB** (otomatis membuat atau memperbarui laporan harian dengan item `[Permintaan Klien]`), menandai sedang diproses, atau menyelesaikan tiket beserta catatan penyelesaian.
- **Kelola Pengguna** (`/spv/pengguna`): mengaktifkan/menonaktifkan akun pengguna dan mereset password ke password awal.

### Crew dan Gardener (OB)
- **Tugas Hari Ini** (`/hari-ini`): melihat ringkasan progres harian, 3 kartu KPI, filter pill (`Semua`, `Belum Dikerjakan`, `Perlu Revisi`, `Permintaan Khusus`), pencarian ruangan, serta penanda jika ada permintaan khusus dari Client.
- **Checklist & Bukti Foto** (`/laporan/<id>`): mencentang butir checklist serta mengunggah foto `before` (Sebelum), `process` (Proses), dan `after` (Sesudah).
- Menyelesaikan laporan setelah seluruh butir checklist dicentang dan minimal satu foto tersedia untuk tiap jenis (`before`, `process`, `after`).
- Mendukung hingga 5 foto per jenis. Gambar dirotasi sesuai metadata EXIF, diperkecil hingga maksimal 1280 piksel, dan disimpan sebagai JPEG di `instance/uploads/<laporan_id>/`.

### Client (Helpdesk Layanan)
- **Permintaan Saya** (`/client`): mengajukan permintaan pembersihan ruangan (dikelompokkan per gedung, dilengkapi tombol **Pilih Cepat Area**, catatan keluhan, serta unggah foto kondisi ruangan dengan drag-and-drop/kamera dan pratinjau langsung).
- **Feed Status Tiket Real-Time**: memantau status tiket 3 tahap (`1. Menunggu`, `2. Ditugaskan ke OB`, `3. Selesai`), filter status, lampiran foto, dan catatan penyelesaian dari Supervisor.
- Foto permintaan klien dikompres (maksimal 1280 piksel, JPEG) lalu diunggah ke Supabase Storage bucket `request_foto` apabila Supabase dikonfigurasi, atau disimpan secara lokal di `static/uploads/request/`.
- **Status Kebersihan Ruangan** (`/client/ruangan`): memantau status kebersihan lokasi hari ini dengan filter gedung dan lantai, status permintaan aktif, dan akses melihat foto/laporan.

### Panduan, Akun, dan Keamanan
- **Panduan Penggunaan** (`/panduan`): halaman panduan operasional yang menampilkan materi sesuai peran pengguna yang login (`supervisor`, `client`, atau petugas `ob`).
- **Login & Registrasi**: halaman `/login` dilengkapi tombol isi cepat akun demo (`admin`, `indri`, `client`) dan toggle lihat password; halaman `/register` menyediakan pendaftaran untuk peran **Client**, **Crew OB** (`ob_cleaning`), dan **Gardener** (`ob_taman`).
- **Keamanan**: password disimpan dalam bentuk hash (`werkzeug.security`), akun hasil seed (`must_change=True`) wajib mengganti password saat login pertama (`/ganti-password`, minimal 8 karakter dan tidak boleh sama dengan password awal), seluruh request `POST` dilindungi token CSRF (`_csrf`), cookie sesi menggunakan `HttpOnly` dan `SameSite=Lax` (`Secure` aktif saat berjalan di Vercel), serta pembatasan akses rute berdasarkan peran.
- **API Gedung** (`/api/gedung`): endpoint `GET` untuk mengambil data dari tabel `gedung` di Supabase (mengembalikan status `503` bila integrasi Supabase belum dikonfigurasi).

## Persyaratan

- Python 3.10 atau lebih baru.
- Windows, macOS, atau Linux.
- Untuk database lokal: SQLite (bawaan Python).
- Untuk database PostgreSQL / Supabase: URL koneksi PostgreSQL serta paket pada `requirements.txt` (`Flask`, `Flask-SQLAlchemy`, `SQLAlchemy`, `pillow`, `psycopg`, `psycopg-binary`, `psycopg2-binary`, `supabase`, `python-dotenv`, `gunicorn`, dan dependensi pendukungnya).

## Menjalankan secara lokal

Jalankan perintah berikut dari folder `ob_app`.

### 1. Buat dan aktifkan virtual environment

Windows PowerShell:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
python3 -m venv venv
source venv/bin/activate
```

### 2. Pasang dependensi

```bash
pip install -r requirements.txt
```

### 3. Atur environment

Buat file `.env` lokal di folder `ob_app` (file ini diabaikan oleh `.gitignore`) dan atur variabel yang diperlukan:

```env
# Opsional: tanpa DATABASE_URL, aplikasi menggunakan SQLite di instance/ob.db
DATABASE_URL=

# Disarankan selalu diisi (wajib saat deployment di Vercel)
OB_SECRET=ganti-dengan-random-secret-yang-panjang

# Opsional. Jika salah satu diisi, SUPABASE_URL dan SUPABASE_KEY harus diisi bersama.
SUPABASE_URL=
SUPABASE_KEY=

# Opsional: password akun seed dan password hasil reset Supervisor (default: KBM-2026-ITSB)
SEED_PASSWORD=KBM-2026-ITSB

# Opsional: path folder instance lokal, port, mode debug, atau kontrol migrasi di Vercel
# OB_INSTANCE=
# PORT=5000
# OB_DEBUG=
# OB_RUN_MIGRATIONS=1
```

Catatan konfigurasi:
- Pada mode lokal, jika `OB_SECRET` tidak diatur, aplikasi membuat kunci otomatis di `instance/secret.key`. Di Vercel (`VERCEL` aktif), `OB_SECRET` **wajib** diatur atau aplikasi akan memunculkan `RuntimeError`.
- `SUPABASE_URL` dan `SUPABASE_KEY` bersifat opsional; jika hanya salah satu yang diisi, `supabase_client.py` akan memunculkan `ValueError`. Kredensial ini dipakai untuk endpoint `/api/gedung` serta unggah foto permintaan klien ke bucket Supabase Storage `request_foto`.

### 4. Data awal (`data/` & `scripts/seed.py`)

Dataset awal tersedia di folder `data/` (`pengguna.csv`, `lokasi.csv`, dan `template_tugas.csv`), dan skrip pengisian data awal berada di `scripts/seed.py`:
- `scripts/seed.py` membuat tabel dan mengisi data awal jika database belum memiliki pengguna. Password awal mengikuti `SEED_PASSWORD` (default `KBM-2026-ITSB`) dan wajib diganti saat login pertama.
- Argumen `--demo` menambahkan contoh penugasan lokal, sedangkan `--reset` menghapus database SQLite lokal sebelum mengisi ulang (tidak dijalankan untuk PostgreSQL).

### 5. Jalankan aplikasi

```bash
python app.py
```

Buka <http://localhost:5000>. Server lokal mendengarkan pada `0.0.0.0:5000` (port dapat diubah via variabel environment `PORT`). Database SQLite lokal, `secret.key`, dan foto laporan (`uploads/`) disimpan di folder `instance/`.

## Konfigurasi database & Deployment

- **SQLite (Lokal)**: tanpa `DATABASE_URL`, aplikasi memakai SQLite di `instance/ob.db` (atau `/tmp/instance/ob.db` di Vercel).
- **PostgreSQL / Supabase**: isi `DATABASE_URL` dengan URL koneksi PostgreSQL. Awalan `postgres://` otomatis dikonversi ke `postgresql://`, dan `prepare_threshold=None` diterapkan agar kompatibel dengan connection pooler (seperti Supabase pooler). Aplikasi memakai schema PostgreSQL `ob_app`.
- **Migrasi otomatis**: pada mode lokal, `app.py` otomatis membuat schema `ob_app` (bila PostgreSQL), membuat tabel (`db.create_all()`), dan menambahkan kolom `foto_url` pada `request_pembersihan` jika belum ada. Di Vercel, migrasi saat startup dilewati kecuali `OB_RUN_MIGRATIONS=1` diatur agar cold start lebih cepat.
- **Migrasi SQLite ke Supabase**: skrip `scripts/migrate_to_supabase.py` dapat digunakan untuk membuat schema `ob_app`, membuat seluruh tabel di PostgreSQL Supabase, dan memindahkan data dari `instance/ob.db`.
- **Vercel (`vercel.json`)**: seluruh rute diarahkan ke `app.py` melalui `@vercel/python`. Pada Vercel, `DATABASE_URL` harus menunjuk ke database persisten dan `OB_SECRET` wajib diatur. Folder `/tmp/instance` bersifat sementara sehingga penyimpanan foto laporan OB di disk lokal tidak permanen pada lingkungan serverless.

## Menjalankan aplikasi Next.js

Proyek Next.js menggunakan PostgreSQL secara langsung untuk data aplikasi. Salin `.env.example` menjadi `.env.local`, lalu isi `DATABASE_URL` dan `OB_SECRET`. Untuk unggah foto ke Supabase Storage serta endpoint `/api/gedung`, isi juga `SUPABASE_URL` dan `SUPABASE_KEY`.

1. Jalankan `npm run db:inspect` untuk membaca schema database. Terapkan migrasi `supabase/migrations/202612170001_ob_app_schema.sql` dengan `npm run db:migrate` untuk membuat tabel/kolom aplikasi yang belum ada. Jalankan `npm run db:check` untuk memeriksa data awal dan bucket Storage.
2. Instal dependensi dengan `npm ci`.
3. Jalankan `npm run dev` untuk pengembangan, atau `npm run build` lalu `npm start` untuk production.

Database harus sudah diisi dengan data awal sebelum login. Jangan commit `.env.local` atau kredensial database.

## Akun awal & Peran

- Data pengguna awal berasal dari `data/pengguna.csv` dengan username huruf kecil yang dibentuk dari nama depan.
- Registrasi publik (`/register`) hanya menyediakan peran **Client**, **Crew OB** (`ob_cleaning`), dan **Gardener** (`ob_taman`).
- Akun **Supervisor** dibuat melalui data awal/database dan dapat mereset password pengguna lain kembali ke `SEED_PASSWORD`.

## Struktur proyek

```text
ob_app/
├── app.py                        # Aplikasi Flask, route, autentikasi, storage foto, dan alur kerja
├── models.py                     # Model SQLAlchemy (User, Lokasi, Template, Penugasan, Laporan, LaporanItem, Foto, RequestPembersihan)
├── supabase_client.py            # Inisialisasi client Supabase opsional
├── requirements.txt              # Dependensi Python
├── vercel.json                   # Konfigurasi deployment Vercel
├── .gitignore                    # Pengecualian .venv, venv, .env, instance, uploads, cache
├── data/                         # Dataset awal CSV
│   ├── lokasi.csv
│   ├── pengguna.csv
│   └── template_tugas.csv
├── scripts/                      # Skrip utilitas & pengujian
│   ├── seed.py                   # Mengisi data awal dari CSV
│   ├── migrate_to_supabase.py    # Migrasi data dari SQLite lokal ke PostgreSQL Supabase
│   ├── test_app.py               # Tes otomatis alur aplikasi
│   └── test_supabase.py          # Pemeriksaan koneksi ke tabel gedung di Supabase
├── static/                       # Aset statis
│   ├── logo.jpg
│   └── style.css
└── templates/                    # Template HTML Jinja2 (Tailwind CSS + style.css)
    ├── base.html                 # Layout utama, sidebar collapsible, topbar, custom dropdown, back-link upgrader
    ├── login.html                # Halaman login dengan branding & akun uji coba
    ├── register.html             # Halaman registrasi akun baru
    ├── ganti_password.html       # Halaman ubah password
    ├── panduan.html              # Halaman panduan penggunaan sesuai peran
    ├── dashboard.html            # Command Center Supervisor
    ├── penugasan.html            # Pengaturan penugasan OB per ruangan
    ├── checklist.html            # Manajemen master checklist
    ├── pengguna.html             # Manajemen akun pengguna
    ├── spv_request.html          # Pengelolaan & penugasan langsung permintaan klien
    ├── hari_ini.html             # Daftar tugas harian petugas OB
    ├── laporan.html              # Detail checklist, catatan, foto dokumentasi, dan review SPV
    ├── client_overview.html      # Portal pengajuan permintaan & feed status tiket Client
    └── client_ruangan.html       # Status kebersihan ruangan untuk Client
```

## Pengujian

Skrip pengujian berada di folder `scripts/`:
- [`scripts/test_app.py`](scripts/test_app.py): pengujian otomatis alur login, akses berbasis peran, CSRF, unggah/kompresi foto, checklist, penugasan, dan pemeriksaan Supervisor menggunakan SQLite sementara (`OB_INSTANCE`).
- [`scripts/test_supabase.py`](scripts/test_supabase.py): pemeriksaan koneksi dan query ke tabel `gedung` di Supabase (membutuhkan `SUPABASE_URL` dan `SUPABASE_KEY` yang valid).
