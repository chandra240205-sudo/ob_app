# ITSB Clean

ITSB Clean adalah aplikasi pengelolaan kebersihan kampus ITSB. Aplikasi aktif menggunakan Next.js App Router, React, TypeScript, PostgreSQL melalui Supabase, dan Supabase Storage. Kode lama Flask disimpan sebagai arsip di [`_archive_flask/`](./_archive_flask/).

## Persyaratan

- Node.js versi LTS dan npm
- Akses database Supabase/PostgreSQL
- Supabase Storage untuk fitur unggah foto permintaan

## Menyiapkan environment

Salin `.env.example` menjadi `.env.local` di direktori root proyek, kemudian isi nilainya:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require
OB_SECRET=ganti-dengan-secret-acak-minimal-32-byte
SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_KEY=SUPABASE_ANON_OR_SERVICE_KEY
SEED_PASSWORD=password-awal-opsional
```

`DATABASE_URL` diperlukan untuk menjalankan aplikasi. Atur `OB_SECRET` dengan nilai acak yang kuat di production; untuk development lokal aplikasi memiliki fallback. `SUPABASE_URL` dan `SUPABASE_KEY` dipakai untuk akses Supabase Storage; siapkan keduanya agar unggah foto berfungsi. `SEED_PASSWORD` mengatur password awal untuk fitur reset password supervisor. Jangan commit `.env`, `.env.local`, atau kredensial rahasia ke Git.

Untuk development lokal yang berjalan terus-menerus, gunakan Supabase Session Pooler (umumnya port `5432`). Untuk deployment serverless, gunakan Transaction Pooler (umumnya port `6543`) jika sesuai dengan konfigurasi provider.

## Instalasi dan menjalankan

Jalankan perintah dari direktori root proyek—direktori yang berisi `package.json`. Di Windows PowerShell, gunakan `npm.cmd` jika kebijakan eksekusi PowerShell memblokir `npm.ps1`:

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka alamat lokal yang ditampilkan oleh Next.js, biasanya <http://localhost:3000>. Jika port tersebut sedang dipakai, Next.js akan memilih port lain, misalnya `3001`; buka alamat yang tercetak di terminal.

Untuk build dan menjalankan versi production:

```powershell
npm.cmd run build
npm.cmd start
```

Pemeriksaan TypeScript:

```powershell
npm.cmd run lint
```

Script `lint` saat ini menjalankan `tsc --noEmit`; script tersebut belum menjalankan ESLint.

## Database dan Storage

Aplikasi membaca dan menulis tabel pada schema PostgreSQL `ob_app`. Migrasi schema aplikasi berada di `backend/supabase/migrations/` dan dapat dijalankan dengan:

```powershell
npm.cmd run db:migrate
```

Perintah pemeriksaan database:

```powershell
npm.cmd run db:ping
npm.cmd run db:inspect
npm.cmd run db:check
```

- `db:ping` memeriksa koneksi database.
- `db:inspect` menampilkan tabel dan kolom pada schema `ob_app`.
- `db:check` memeriksa tabel, data awal, akun demo, serta bucket Storage `request_foto`.
- `db:migrate` menerapkan migrasi schema aplikasi.

Bucket `request_foto` perlu tersedia dan disetel public karena aplikasi menggunakan public URL untuk foto lampiran. Database juga perlu berisi data pengguna, lokasi, dan template checklist sebelum operasional.

## Rute aplikasi

- `/login` dan `/register` — autentikasi dan pendaftaran
- `/ganti-password` — pengaturan password
- `/spv` — dashboard monitoring supervisor
- `/spv/request` — permintaan klien
- `/spv/penugasan` — penugasan petugas OB ke lokasi
- `/spv/checklist` — pengelolaan template checklist
- `/spv/pengguna` — pengelolaan pengguna
- `/hari-ini` — tugas harian petugas OB
- `/laporan/[id]` — detail dan pemeriksaan laporan
- `/client` — pengajuan dan riwayat permintaan klien
- `/client/ruangan` — status kebersihan ruangan
- `/panduan` — panduan sesuai peran pengguna
- `/api/gedung` — endpoint data gedung

Rute workspace memeriksa sesi dan peran pengguna di server.

## Struktur proyek

```text
.
├── backend/
│   ├── actions/                 # Server Actions untuk auth, laporan, klien, dan supervisor
│   ├── api/                     # Route handler backend tambahan
│   ├── lib/                     # Koneksi PostgreSQL, auth, Supabase, query, password
│   ├── scripts/                 # Wrapper Next.js dan utilitas database
│   └── supabase/migrations/     # Migrasi schema PostgreSQL aplikasi
├── frontend/
│   ├── public/                  # Aset statis, termasuk logo.jpg
│   ├── src/app/                 # Halaman, layout, dan API routes Next.js
│   ├── src/components/          # Komponen UI dan komponen client
│   ├── src/lib/                 # Helper frontend
│   ├── src/types/               # Deklarasi dan tipe TypeScript
│   ├── next.config.ts
│   ├── postcss.config.mjs
│   └── tsconfig.json
├── _archive_flask/              # Backup aplikasi Flask lama
├── .env.example                 # Contoh variabel environment
├── package.json                 # Dependensi dan perintah proyek
└── package-lock.json            # Lockfile npm
```

Next.js dijalankan dari `frontend/` melalui wrapper `backend/scripts/next-project.cjs`. Wrapper memuat file environment dari root proyek sebelum menjalankan Next.js. Alias TypeScript `@/*` mengarah ke `frontend/src/*`, sedangkan `@backend/*` mengarah ke `backend/*`.

## Deploy

Untuk deploy ke Vercel, atur **Root Directory** proyek menjadi `frontend/` dan pastikan opsi **Include files outside the Root Directory in the Build Step** tetap aktif. Pengaturan ini diperlukan karena aplikasi Next.js berada di `frontend/`, sedangkan Server Actions, koneksi database, migrasi, dan skrip ada di `backend/`.

File [`frontend/vercel.json`](./frontend/vercel.json) memilih framework Next.js serta menjalankan `npm ci` dan `npm run build` dari root repository. Atur variabel environment produksi di Vercel (`DATABASE_URL`, `OB_SECRET`, `SUPABASE_URL`, `SUPABASE_KEY`, dan bila diperlukan `SEED_PASSWORD`). Pastikan database dapat dijangkau oleh deployment, schema `ob_app` sudah dimigrasikan, data awal tersedia, dan bucket `request_foto` sudah siap.
