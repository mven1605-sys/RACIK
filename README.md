# RACIK

RACIK adalah aplikasi sosial untuk menemukan, membagikan, dan mendiskusikan resep minuman. Pengguna dapat membuat resep, mengikuti kreator, memberi suka, menyimpan resep, dan mencari berdasarkan kategori.

## Status proyek

- Autentikasi mendukung pendaftaran dan masuk dengan email atau username + password, serta Google OAuth. Login melalui SMS/telepon tidak digunakan.
- Feed, halaman resep, profil, pencarian, bookmark, pengaturan profil, dan rekomendasi kreator menggunakan Supabase.
- Avatar dan foto resep disimpan di Supabase Storage. Validasi aplikasi membatasi gambar ke JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.
- Fungsi Edge `username-login` mencari akun berdasarkan username tanpa mengirim email akun ke browser.
- Skema database, kebijakan akses, dan bucket awal ada di migrasi Supabase. Migrasi akses Storage terbaru sudah diterapkan ke production.
- Build terakhir berhasil. Fitur upload dan follow belum diuji dengan perubahan data akun.

## Teknologi

- Next.js 16, React 19, TypeScript, Tailwind CSS 4
- Supabase Auth, Postgres, Row Level Security, Edge Functions, dan Storage
- TanStack Query dan `next-intl`
- pnpm 12.18.0

## Menjalankan aplikasi

Persyaratan: Node.js yang didukung Next.js dan pnpm 12.18.0.

```bash
pnpm install
```

Di folder utama proyek tersedia `.env.example` sebagai template. Salin menjadi `.env.local`, lalu isi URL dan anon key dari proyek Supabase yang digunakan. `.env.local` berisi konfigurasi lokal dan tetap diabaikan Git.

```powershell
Copy-Item .env.example .env.local
```

Kedua berkas dapat dilihat di folder proyek. Jika Explorer menyembunyikannya, aktifkan **View → Show → Hidden items**. Untuk melihatnya lewat PowerShell:

```powershell
Get-ChildItem -Force .env*
```

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Jalankan server pengembangan:

```bash
pnpm dev
```

Buka [http://localhost:3000](http://localhost:3000).

Perintah lain:

```bash
pnpm build
pnpm start
pnpm lint
```

## Menyiapkan Supabase

### Gunakan proyek Supabase yang sudah ada

1. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` pada `.env.local`.
2. Aktifkan Google di **Authentication → Sign In / Providers** dan masukkan kredensial OAuth Google.
3. Tambahkan URL callback aplikasi ke daftar redirect Supabase Auth: `http://localhost:3000/auth/callback` untuk lokal dan `https://<domain-aplikasi>/auth/callback` untuk production.
4. Pastikan provider Phone dan MFA melalui telepon dimatikan. Jangan letakkan service role key di variabel `NEXT_PUBLIC_*` atau kode browser.
5. Username login memerlukan Edge Function `username-login` yang sudah ter-deploy dan secret server Supabase `SUPABASE_URL`, `SUPABASE_ANON_KEY`, serta `SUPABASE_SERVICE_ROLE_KEY`.

Deploy atau perbarui fungsi username login dengan project ref yang benar:

```bash
pnpm exec supabase functions deploy username-login --project-ref <PROJECT_REF>
```

### Terapkan migrasi ke proyek

> Jalankan perintah ini hanya ketika memang ingin menerapkan migrasi ke proyek yang dituju.

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref <PROJECT_REF>
pnpm exec supabase migration list --project-ref <PROJECT_REF>
pnpm exec supabase db push --project-ref <PROJECT_REF>
```

Migrasi tersimpan di `supabase/migrations/`. Migrasi awal membuat profil, resep, likes, komentar, bookmark, follows, trigger profil, RLS, dan bucket gambar. Migrasi berikutnya membatasi ukuran dan tipe unggahan serta akses ke folder milik pengguna.

> `db push` mengubah database remote. Periksa project ref dan daftar migrasi sebelum menjalankannya.

### Supabase lokal (opsional)

> Supabase CLI menggunakan Docker untuk menjalankan stack lokal.

```bash
pnpm exec supabase start
pnpm exec supabase db reset
```

Jika Google OAuth lokal diperlukan, isi `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` dan `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET` di lingkungan Supabase lokal. Nilai tersebut adalah kredensial server dan tidak boleh diawali `NEXT_PUBLIC_`.

## Struktur proyek

```text
RACIK/
  .env.example          Template variabel lingkungan (aman untuk Git)
  .env.local            Konfigurasi lokal, tidak di-commit
src/
  app/                 Halaman aplikasi dan alur autentikasi
  components/          Feed, navigasi, resep, dan panel kreator
  context/             State autentikasi dan bahasa
  lib/supabase/        Klien Supabase dan helper Storage
  messages/            Teks antarmuka Bahasa Indonesia dan Inggris
  types/               Tipe data database
supabase/
  functions/           Edge Functions
  migrations/          Skema dan perubahan database
  seed.sql             Data awal untuk pengembangan lokal
```

## Catatan konfigurasi

- `.env.example` berisi placeholder untuk variabel yang dibutuhkan; `.env.local` berisi nilai lokal dan tidak boleh di-commit.
- `tsconfig.json` mengecualikan `supabase/functions/**` dari TypeScript Next.js karena Edge Function menggunakan runtime Deno.
- Pastikan URL situs dan redirect OAuth production diperbarui sesuai domain deployment.
