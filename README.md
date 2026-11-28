# ITSB CLEAN

ITSB CLEAN adalah aplikasi web untuk mengelola checklist kebersihan dan perawatan area kampus. Aplikasi menyediakan alur kerja Supervisor, petugas (Crew dan Gardener), serta Client, dengan laporan harian, bukti foto, dan permintaan pembersihan.

## Fitur

### Supervisor
- Melihat progres laporan harian per lokasi dan petugas.
- Mengatur penugasan lokasi kepada petugas.
- Mengelola template checklist dan frekuensi tugas harian, mingguan, atau bulanan.
- Memeriksa laporan yang selesai, memberi catatan, atau mengembalikannya untuk diperbaiki.
- Mengelola permintaan pembersihan Client.
- Mengaktifkan/nonaktifkan pengguna dan mereset password ke password awal.

### Crew dan Gardener
- Melihat laporan untuk lokasi yang ditugaskan pada hari ini.
- Mengisi checklist dan mengunggah foto sebelum, proses, serta sesudah pekerjaan.
- Menyelesaikan laporan setelah seluruh checklist dicentang dan minimal satu foto untuk tiap jenis tersedia.
- Mengunggah hingga lima foto per jenis. Gambar diputar sesuai metadata, diperkecil sampai 1280 piksel, dan disimpan sebagai JPEG.

### Client
- Mengirim dan memantau permintaan pembersihan.
- Melihat status kebersihan lokasi hari ini, dengan filter gedung dan lantai serta akses foto sesuai hak akses.

### Akun dan keamanan
- Login, registrasi Client/Crew/Gardener, logout, dan ganti password.
- Password disimpan sebagai hash. Akun hasil seed wajib mengganti password pada login pertama.
- Form POST dilindungi token CSRF. Halaman dan foto memerlukan login; menu Supervisor dan Client dibatasi berdasarkan peran.

## Persyaratan

- Python 3.10 atau lebih baru.
- Windows, macOS, atau Linux.
- Untuk database lokal: SQLite (sudah tersedia melalui Python).
- Untuk database PostgreSQL: server PostgreSQL dan driver yang tercantum di `requirements.txt`.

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

Buat file `.env` lokal (file ini diabaikan Git) dan atur nilai yang diperlukan:

```env
# Opsional: tanpa DATABASE_URL, aplikasi menggunakan SQLite di instance/ob.db
DATABASE_URL=

# Gunakan nilai acak yang rahasia, terutama untuk deployment
OB_SECRET=ganti-dengan-random-secret-yang-panjang

# Opsional. Jika diisi, SUPABASE_URL dan SUPABASE_KEY harus diisi bersama.
# Koneksi database aplikasi tetap ditentukan oleh DATABASE_URL.
SUPABASE_URL=
SUPABASE_KEY=

# Opsional: password akun seed dan password hasil reset Supervisor
SEED_PASSWORD=KBM-2026-ITSB
```

`OB_SECRET` disarankan selalu diatur. Saat menjalankan di Vercel, variabel ini wajib. Kredensial Supabase bersifat opsional untuk menjalankan aplikasi; bila digunakan, isi URL dan key yang valid secara bersamaan. Jangan memasukkan secret produksi ke Git.

### 4. Isi data awal

```bash
python seed.py
```

Perintah ini membuat tabel dan mengisi pengguna, lokasi, serta checklist dari `data/pengguna.csv`, `data/lokasi.csv`, dan `data/template_tugas.csv` jika database belum memiliki pengguna. Password awal berasal dari `SEED_PASSWORD` atau, jika tidak diatur, `KBM-2026-ITSB`. Semua akun seed harus menggantinya saat login pertama.

Untuk membuat contoh penugasan lokal:

```bash
python seed.py --demo
```

Untuk menghapus dan mengisi ulang database SQLite lokal:

```bash
python seed.py --reset
```

`--reset` hanya berlaku untuk SQLite lokal dan menghapus data laporan yang ada di database tersebut. Jangan gunakan untuk database PostgreSQL.

### 5. Jalankan aplikasi

```bash
python app.py
```

Buka <http://localhost:5000>. Server lokal mendengarkan pada semua antarmuka jaringan; untuk mengganti port, atur `PORT` sebelum menjalankan aplikasi. Database SQLite, secret lokal, dan unggahan foto disimpan di folder `instance/`.

## Konfigurasi database

Tanpa `DATABASE_URL`, aplikasi memakai SQLite di `instance/ob.db`. Untuk PostgreSQL, isi `DATABASE_URL` dengan URL koneksi PostgreSQL. Aplikasi membuat schema PostgreSQL `ob_app` dan tabelnya saat mulai; pengguna database perlu memiliki izin untuk membuat schema dan tabel.

Contoh format URL:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

Di Vercel, konfigurasi `DATABASE_URL` harus menunjuk ke database persisten dan `OB_SECRET` wajib diatur. Folder runtime `/tmp/instance` bersifat sementara; foto yang disimpan di sana tidak menjadi penyimpanan permanen. Gunakan object storage persisten atau solusi penyimpanan foto lain sebelum mengandalkan foto pada deployment serverless.

## Akun awal

`seed.py` membuat akun dari `data/pengguna.csv`. Username dibentuk dari nama depan dalam huruf kecil; jika nama depan sama, skrip menambahkan angka. Akun Supervisor awal berasal dari baris Supervisor pada CSV. Password awal semua akun mengikuti `SEED_PASSWORD` (default `KBM-2026-ITSB`) dan wajib diganti ketika login pertama.

Registrasi publik hanya menyediakan peran Client, Crew (cleaning), dan Gardener. Akun Supervisor dibuat dari data seed; Supervisor dapat mereset password pengguna ke password awal dan pengguna harus menggantinya saat login berikutnya.

## Struktur proyek

```text
ob_app/
├── app.py                  # Aplikasi Flask, route, autentikasi, dan alur kerja
├── models.py               # Model SQLAlchemy
├── supabase_client.py      # Inisialisasi client Supabase opsional
├── seed.py                 # Membuat tabel dan mengisi data awal
├── migrate_to_supabase.py  # Skrip migrasi data SQLite ke PostgreSQL
├── requirements.txt        # Dependensi Python
├── base.env                # Contoh variabel environment
├── data/                   # Data awal CSV
├── static/                 # CSS dan logo
├── templates/              # Template halaman Jinja2
├── test_app.py             # Tes alur aplikasi
├── test_supabase.py        # Skrip pemeriksaan koneksi Supabase
└── vercel.json             # Konfigurasi deployment Vercel
```

## Pengujian

Dari folder `ob_app`, jalankan tes alur aplikasi dengan:

```bash
python test_app.py
```

`test_supabase.py` digunakan untuk memeriksa konfigurasi/koneksi Supabase dan memerlukan kredensial yang valid.
