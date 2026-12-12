# Backend Supabase — Platform Perjalanan Terlahir Manusia

Panduan singkat menyiapkan backend. Semua langkah di dashboard dikerjakan
BOS sendiri; kunci tidak pernah lewat chat.

## Urutan setup

1. **Buat project** di [supabase.com](https://supabase.com) (paket gratis).
   Catat kata sandi database-nya di tempat aman — tidak perlu dibagikan
   ke siapa pun.
2. **Tempel SQL**: Dashboard → **SQL Editor** → New query → salin seluruh
   isi [`migrations/001_init.sql`](migrations/001_init.sql) → **Run**.
   Aman ditempel ulang bila ragu (tabel/policy/fungsi dibuat idempoten).
   Catatan: migrasi membuat trigger `on_auth_user_created` di
   `auth.users`; pada project baru trigger itu belum ada.
3. **Aktifkan login**: Dashboard → **Authentication → Providers**:
   - **Email**: aktifkan, dan nyalakan opsi kode OTP (magic link / OTP
     6 digit) sesuai pilihan di panel.
   - **Google**: aktifkan, isi Client ID & Client Secret dari Google
     Cloud Console milik BOS (buat OAuth client tipe Web; redirect URI
     yang diminta Supabase ditampilkan di panel provider Google —
     salin persis dari sana).
4. **URL redirect**: Dashboard → **Authentication → URL Configuration**:
   - Site URL: `https://terlahirmanusia.web.id`
   - Redirect URLs: tambahkan `https://terlahirmanusia.web.id/**`
     (dan alamat pratinjau hosting bila perlu untuk uji).
5. **Ambil kunci publik**: Dashboard → **Project Settings → API**:
   salin **Project URL** dan **anon public key** ke environment hosting
   (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, lihat `../.env.example`).
   **service_role key tidak dipakai sama sekali** — jangan taruh di
   frontend, environment hosting statis, atau chat.

## Cara frontend memakai backend

- Data pribadi (profil, misi, pilar, jurnal, sesi fokus, teman):
  baca/tulis tabel langsung; RLS memastikan hanya pemilik yang bisa.
- Chat & status: baca tabel `chat_messages` / `activity_status`
  (hanya baris `visible` yang terlihat). Mengirim **hanya** lewat RPC:
  `supabase.rpc('kirim_pesan', { p_isi, p_nama_samaran, p_jenis })`
  dengan `p_jenis` = `'chat'` atau `'status'`. Hasilnya jsonb
  `{ ok, alasan, kategori, id }`; bila `ok=false`, tampilkan `alasan`.
- Laporan: `supabase.rpc('laporkan', { p_target_type, p_target_id })`.
- Surat masa depan: buat lewat
  `supabase.rpc('buat_surat', { p_isi, p_hari })` (`p_hari` 30 atau 90,
  tanggal buka dihitung server). Daftar surat dari view `surat_saya`
  (isi `null` selama terkunci), baca isi lewat
  `supabase.rpc('baca_surat', { p_id })`.
- Teman seperjalanan: simpan kode di `friend_links`, cari ringkasan
  teman lewat `supabase.rpc('cari_teman', { p_kode })`.

## Catatan RLS & moderasi

- RLS aktif di semua tabel; data pribadi hanya milik pemilik akun.
- Insert/update/delete langsung ke chat/status ditolak server — semua
  pengiriman melewati filter di `kirim_pesan`: spam, SARA, pornografi,
  kata kasar, promosi/jualan, nasihat investasi personal, tautan,
  nomor telepon, dan email diblokir, termasuk ejaan berjarak
  (`j u a l`) dan leetspeak dasar (`ju4l`, `pr0m0`). Nama samaran ikut
  difilter. Filter yang sama untuk mode demo lokal ada di
  `../assets/moderasi.js` — kalau daftar kata diubah, ubah di kedua
  tempat.
- Batas kirim 5 pesan/menit (chat + status gabungan), duplikat isi
  sama dalam 10 menit ditolak, 3 pelanggaran filter = blokir kirim
  24 jam, 3 pelapor berbeda menyembunyikan konten, laporan atas
  konten sendiri ditolak.
- Filter menargetkan ajakan/jualan, bukan sekadar menyebut topik:
  belajar investasi jangka panjang, cerita berhenti judi/pinjol, dan
  "tergoda promo tapi berhasil menabung" tetap lolos.
- Isi surat tidak bisa dibaca sebelum tanggal buka dari jalur mana
  pun (tabel, view, maupun RPC), dan tanggal buka tidak bisa diatur
  atau digeser klien.
- Tabel `reports` dan `violations` tidak bisa diakses klien sama
  sekali; hanya fungsi server yang menyentuhnya.

## Uji setelah setup (dua akun)

1. Masuk dengan akun A, isi misi/jurnal; masuk akun B — progres A
   tidak terlihat dan tidak tertimpa.
2. Kirim chat bersih (tampil), lalu coba pesan berisi tautan, spam,
   dan SARA (ditolak dengan alasan).
3. Laporkan satu pesan dari tiga akun berbeda — pesan hilang.
4. Tulis surat 30 hari — isinya tidak bisa dibuka hari ini.
