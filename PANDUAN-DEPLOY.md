# Panduan Deploy — Perjalanan Terlahir Manusia

**Untuk:** BOS Wahid Nazmudin
**Domain platform:** `terlahirmanusia.web.id` (dibeli di Domain Murah, aktif s.d. 12 Desember 2027)
**Jalur utama:** Cloudflare Pages (gratis) + Supabase (gratis)
**Disiapkan:** 12 Desember 2026

Panduan ini ditulis langkah demi langkah untuk diikuti sendiri, tanpa perlu paham pemrograman. Setiap langkah menyebutkan: **klik apa → isi apa → hasil yang harus terlihat**. Nama tombol/menu ditulis persis seperti di layar (Bahasa Inggris) diikuti artinya dalam Bahasa Indonesia.

> **Aturan main selama mengikuti panduan ini:**
> - Kerjakan **berurutan** dari Langkah 0 sampai 9. Jangan loncat.
> - Kalau layar BOS berbeda dari tulisan di sini, **berhenti dan foto layarnya**, kirim ke Tama. Nama menu dashboard kadang berubah; panduan ini mencatat nama lama dan nama baru bila keduanya beredar.
> - Jangan pernah menempel kata sandi, kunci rahasia, atau kode OTP ke chat mana pun — termasuk ke Tama.

---

## Langkah 0 — Gambaran besar dulu (baca 3 menit, jangan dilewati)

### 0.1 Apa saja yang akan kita pasang

Platform ini terdiri dari 3 bagian yang saling terhubung:

| Bagian | Isinya | Tinggal di mana | Biaya |
|---|---|---|---|
| **Frontend** (tampilan situs) | File `index.html`, folder `assets/`, dan PWA (bisa dipasang di HP seperti aplikasi) | **Cloudflare Pages** | Gratis |
| **Backend** (data & login) | Database Postgres, login Google + email OTP, aturan keamanan baris data (RLS), fungsi moderasi chat (RPC) | **Supabase** | Gratis (paket Free) |
| **Domain** (alamat) | `terlahirmanusia.web.id` | Dibeli di **Domain Murah**; DNS-nya nanti diarahkan (lihat Langkah 7) | Sudah dibayar s.d. 12 Des 2027 |

Alurnya sederhana: pengunjung membuka `terlahirmanusia.web.id` → Cloudflare menyajikan tampilan situs → situs berbicara ke Supabase untuk login, menyimpan progres misi, dan chat komunitas. HTTPS (gembok hijau di browser) aktif **otomatis dan gratis** dari Cloudflare.

### 0.2 Yang gratis, dan batas gratisnya (jujur dari awal)

- **Cloudflare Pages:** gratis, HTTPS otomatis, tidak ada biaya per kunjungan untuk file statis.
- **Supabase Free:** gratis untuk skala awal (database, login, dan API termasuk).
- **⚠️ Satu batas penting — email OTP:** email bawaan Supabase hanya mengirim **maksimal 2 email per jam** untuk seluruh proyek, dan hanya ke alamat email anggota tim proyek BOS sendiri. Artinya: **login email OTP untuk pengguna umum TIDAK akan jalan hanya dengan email bawaan** — pengguna di luar tim akan gagal menerima kode. Supabase sendiri menyatakan layanan email bawaan bukan untuk produksi.
  - **Login Google tidak kena batas ini** dan bisa langsung dipakai publik.
  - Supaya OTP email bisa dipakai publik, nanti perlu **SMTP sendiri** (layanan pengirim email, ada yang gratis untuk volume kecil) yang disambungkan di Supabase: **Authentication → Emails → SMTP Settings** (nama menu bisa sedikit berbeda). Itu pekerjaan terpisah setelah situs live; panduan ini menandainya sebagai keputusan lanjutan, bukan mengarang seolah OTP publik langsung beres.
  - Untuk uji coba awal, OTP tetap bisa dites memakai email BOS sendiri (anggota tim), maksimal 2 email per jam — jadi jangan klik kirim berulang-ulang saat mengetes.

### 0.3 Yang TIDAK boleh dilakukan

1. **Jangan bagikan `service_role` key** (kunci rahasia Supabase) ke siapa pun, jangan tempel ke chat, jangan taruh di file situs. Kunci itu bisa membuka seluruh database tanpa aturan keamanan. Yang boleh ada di situs hanya **anon public key** (dijelaskan di Langkah 4).
2. **Jangan tempel kata sandi database, Client Secret Google, atau kode OTP ke chat.** Simpan di tempat aman milik BOS sendiri (mis. aplikasi catatan terkunci / password manager).
3. **Jangan sentuh domain bisnis `terlahirmanusia.my.id`** — tidak ada satu langkah pun di panduan ini yang mengubahnya. Semua perubahan hanya pada domain baru `terlahirmanusia.web.id`.
4. **Jangan mengubah nameserver domain mana pun sebelum membaca Langkah 7 sampai selesai.** Di Langkah 7 ada dua pilihan jalur DNS dengan konsekuensi berbeda; memilih tanpa membaca bisa membuat domain utama tidak nyambung.
5. **Jangan menghapus record DNS lama** di panel Domain Murah sebelum tahu itu record apa. Kalau ragu, foto dulu, tanya Tama.

### 0.4 Yang perlu disiapkan sebelum mulai

1. Akun email BOS yang aktif (untuk daftar Supabase, Cloudflare, Google Cloud).
2. Folder proyek `perjalanan-terlahir-manusia` berisi antara lain: `index.html`, `assets/`, `supabase/migrations/001_init.sql`, `assets/config.example.js`, `.env.example`.
3. Login ke panel Domain Murah (nanti di Langkah 7 saja).
4. Waktu ±60–90 menit tanpa terburu-buru. Propagasi DNS (Langkah 7) bisa makan waktu tambahan beberapa menit sampai beberapa jam.

---

## Langkah 1 — Buat project Supabase

Supabase adalah "gudang data + penjaga login" platform ini.

1. Buka **https://supabase.com** di browser, klik **Start your project** (mulai proyek Anda) atau **Sign in** (masuk) bila sudah punya akun. Daftar/masuk memakai akun BOS sendiri.
2. Setelah masuk ke dashboard, klik tombol **New project** (proyek baru).
3. Isi formulirnya:
   - **Name** (nama): `perjalanan-terlahir-manusia`
   - **Database Password** (kata sandi database): klik **Generate a password** (buatkan kata sandi) bila tersedia, lalu **salin dan simpan di tempat aman milik BOS** (bukan chat, bukan tangkapan layar yang dikirim ke orang). Kata sandi ini jarang dipakai lagi, tapi tidak bisa dilihat ulang setelah halaman ditutup.
   - **Region** (lokasi server): pilih **Singapore** (paling dekat ke Indonesia, paling cepat).
   - **Organization**: biarkan yang sudah terpilih otomatis.
4. Klik **Create new project** (buat proyek baru).
5. **Hasil yang harus terlihat:** halaman proyek dengan status menyiapkan database (±1–2 menit). Tunggu sampai dashboard proyek terbuka penuh dan menu kiri (Table Editor, SQL Editor, Authentication, dll.) bisa diklik. Jangan tutup tab selama menunggu.

> Catatan: paket **Free** cukup untuk memulai. Kalau Supabase menawarkan upgrade berbayar, abaikan — tidak diperlukan untuk launching.

---

## Langkah 2 — Tempel SQL (membuat tabel & aturan keamanan)

File `supabase/migrations/001_init.sql` berisi perintah membuat semua tabel (profil, progres, misi, chat, laporan, dll.), aturan keamanan baris data (RLS), dan fungsi moderasi. Kita menjalankannya sekali lewat SQL Editor.

1. Di dashboard Supabase proyek BOS, klik menu **SQL Editor** di sisi kiri.
2. Klik **New query** (query baru) — di dashboard yang lebih baru tombolnya bisa berlabel **New** atau ikon **+**. Hasilnya: area kosong untuk menempel teks SQL.
3. Buka file `supabase/migrations/001_init.sql` dari folder proyek di komputer BOS (klik kanan → Open with → Notepad / VS Code / editor teks apa pun).
4. Seleksi **seluruh** isi file: tekan **Ctrl+A** (pilih semua), lalu **Ctrl+C** (salin).
5. Kembali ke tab Supabase, klik di area SQL kosong, tekan **Ctrl+V** (tempel).
6. Klik tombol **Run** (jalankan) di kanan bawah/atas editor.
7. **Hasil yang harus terlihat:** pesan sukses di panel bawah, bunyinya kurang lebih **"Success. No rows returned"** (berhasil, tidak ada baris yang dikembalikan). Itu tanda tabel berhasil dibuat.
8. **Pemeriksaan tambahan:** klik menu **Table Editor** di kiri. Harus terlihat daftar tabel baru (nama-namanya sesuai isi file SQL, misalnya tabel profil/progres/chat). Kalau daftarnya kosong, SQL belum berhasil — ulangi dari poin 2.

**Bila muncul error (tulisan merah):**
1. **Jangan** mengedit isi SQL sendiri dan jangan menjalankan ulang berkali-kali secara membabi buta.
2. Salin **pesan errornya persis** (teks merahnya) dan kirim ke Tama. Pesan error itu aman dibagikan — tidak mengandung kunci rahasia.
3. Penyebab paling umum: SQL yang sama sudah pernah dijalankan sebelumnya (tabel sudah ada). Tama akan menilai dari pesan errornya apakah aman dilanjutkan.

---

## Langkah 3 — Aktifkan login (Email OTP + Google)

Bagian ini ada 3 sub-langkah: **3A** email, **3B** Google, **3C** alamat kembali (URL Configuration). Kerjakan ketiganya.

> Catatan nama menu: di dashboard Supabase yang lebih baru, menu **Authentication → Providers** bisa tampil sebagai **Authentication → Sign In / Providers**. Isinya sama. Panduan ini menulis keduanya.

### 3A. Login email (OTP / magic link)

1. Di Supabase, klik **Authentication** (autentikasi/login) di menu kiri.
2. Klik **Providers** (penyedia login) — atau **Sign In / Providers** pada dashboard baru.
3. Cari baris **Email**, klik untuk membuka pengaturannya.
4. Pastikan sakelar **Enable Email provider** (aktifkan penyedia email) dalam keadaan **ON/menyala**. Secara bawaan Supabase, login email memang sudah aktif; tugas BOS hanya memastikan.
5. Klik **Save** (simpan) bila ada perubahan.
6. **Soal kode OTP vs tautan (magic link):** yang menentukan pengguna menerima **kode 6 angka** atau **tautan klik** adalah isi template email Supabase. Template bernama **Magic link or OTP** (dan **Confirm signup** untuk pengguna baru) harus memuat variabel `{{ .Token }}` agar kode angka terkirim.
   - Cara cek: **Authentication → Emails → Templates** (nama menu bisa **Email Templates**), buka template **Magic link or OTP**, lihat apakah ada tulisan `{{ .Token }}` di isinya.
   - Bila belum ada dan template bisa diedit: tambahkan baris `Kode masuk Anda: {{ .Token }}` lalu **Save**. Lakukan hal yang sama pada template **Confirm signup**.
   - Bila template **tidak bisa diedit** (pada proyek Free baru dengan email bawaan, Supabase membatasi pengeditan template), jangan dipaksa — itu terhubung dengan batas email di Langkah 0.2. Catat dan sampaikan ke Tama; penyelesaiannya adalah menyambungkan SMTP sendiri, setelah itu template bisa diedit dan OTP publik jalan.
7. **Hasil yang harus terlihat:** baris **Email** berstatus aktif/enabled di daftar Providers.

### 3B. Login Google

Login Google butuh "kunci aplikasi" dari Google, lalu kunci itu ditempel ke Supabase. Urutannya: ambil alamat callback dari Supabase → buat OAuth client di Google → tempel hasilnya kembali ke Supabase.

**Bagian 1 — Ambil Callback URL dari Supabase:**

1. Masih di **Authentication → Providers** (atau **Sign In / Providers**), klik baris **Google**.
2. Di halaman itu ada kolom **Callback URL (for OAuth)**. Salin alamatnya; bentuknya persis seperti ini:
   ```
   https://<ref-proyek-bos>.supabase.co/auth/v1/callback
   ```
   (`<ref-proyek-bos>` adalah kode unik proyek BOS — salin dari layar, jangan mengetik manual.)
3. Biarkan tab Supabase ini terbuka; buka tab baru untuk Google.

**Bagian 2 — Buat OAuth client di Google Cloud Console:**

4. Buka **https://console.cloud.google.com** dan masuk dengan akun Google BOS.
5. Di bagian atas, klik pemilih proyek, lalu **New Project** (proyek baru) bila belum ada proyek khusus. Beri nama misalnya `Perjalanan Terlahir Manusia`, klik **Create** (buat), tunggu sampai proyek terpilih.
6. Buka menu **APIs & Services → OAuth consent screen** (layar persetujuan OAuth). Di konsol Google yang lebih baru, area ini bernama **Google Auth Platform** dengan menu **Branding** / **Audience**. Isi seperlunya:
   - **User type / Audience**: pilih **External** (eksternal — untuk pengguna umum).
   - **App name** (nama aplikasi): `Perjalanan Terlahir Manusia`
   - **User support email** dan **Developer contact email**: email BOS.
   - Simpan (**Save** / **Save and Continue**) sampai selesai. Bila ada tahap **Scopes**, lewati saja (biarkan bawaan).
   - Bila status aplikasi masih **Testing**, pengguna umum belum bisa login. Cari tombol **Publish app** (terbitkan aplikasi) di halaman **Audience** / **OAuth consent screen** dan terbitkan. Untuk login dasar (nama, email, foto profil), umumnya tidak perlu proses verifikasi panjang dari Google.
7. Buka menu **APIs & Services → Credentials** (kredensial). Di konsol baru: **Google Auth Platform → Clients**.
8. Klik **Create credentials → OAuth client ID** (buat kredensial → ID klien OAuth). Di konsol baru tombolnya **Create client**.
9. **Application type** (jenis aplikasi): pilih **Web application** (aplikasi web).
10. **Name**: `Perjalanan Terlahir Manusia Web` (bebas).
11. **Authorized JavaScript origins** (asal JavaScript yang diizinkan) — klik **Add URI**, tambahkan dua baris ini satu per satu:
    ```
    https://terlahirmanusia.web.id
    http://localhost:8000
    ```
12. **Authorized redirect URIs** (URI pengalihan yang diizinkan) — klik **Add URI**, tempel **Callback URL dari Supabase** yang disalin di poin 2, persis tanpa diubah:
    ```
    https://<ref-proyek-bos>.supabase.co/auth/v1/callback
    ```
    ⚠️ Ini titik paling sering salah: yang ditempel di Google adalah alamat **Supabase** (`...supabase.co/auth/v1/callback`), **bukan** alamat situs BOS.
13. Klik **Create** (buat).
14. **Hasil yang harus terlihat:** jendela berisi **Client ID** dan **Client secret**. Salin keduanya. **Client secret adalah rahasia** — jangan tempel ke chat; langsung pakai di poin berikutnya, dan simpan di tempat aman BOS bila perlu.

**Bagian 3 — Tempel ke Supabase:**

15. Kembali ke tab Supabase, halaman **Authentication → Providers → Google** yang tadi terbuka.
16. Nyalakan sakelar **Enable Sign in with Google** (aktifkan masuk dengan Google).
17. Tempel **Client ID** ke kolom **Client ID (for OAuth)** dan **Client secret** ke kolom **Client Secret (for OAuth)**.
18. Klik **Save** (simpan).
19. **Hasil yang harus terlihat:** baris **Google** berstatus aktif/enabled di daftar Providers, tanpa pesan error.

### 3C. Atur Site URL & Redirect URLs (alamat kembali setelah login)

Supabase hanya mau mengembalikan pengguna ke alamat yang terdaftar di sini. Kalau langkah ini dilewati, login Google akan error atau pengguna terlempar ke alamat yang salah.

1. Di Supabase, klik **Authentication → URL Configuration** (konfigurasi URL).
2. **Site URL** (URL situs utama): isi persis
   ```
   https://terlahirmanusia.web.id
   ```
3. **Redirect URLs** (URL pengalihan yang diizinkan): klik **Add URL** untuk tiap baris, tambahkan:
   ```
   https://terlahirmanusia.web.id/**
   https://www.terlahirmanusia.web.id/**
   http://localhost:8000/**
   ```
   (`/**` di akhir artinya "semua halaman di bawah alamat ini diizinkan". Baris `localhost` hanya untuk uji coba di komputer BOS; boleh dihapus setelah situs stabil.)
4. Klik **Save** (simpan).
5. **Hasil yang harus terlihat:** Site URL terisi alamat domain dan tiga baris Redirect URLs tersimpan. Nanti setelah Langkah 6 (situs tayang di alamat `*.pages.dev` untuk uji), tambahkan juga baris `https://<nama-project>.pages.dev/**` dengan cara yang sama supaya login bisa dites di alamat uji itu.

---

## Langkah 4 — Ambil Project URL + anon public key

Dua nilai ini yang menghubungkan situs ke Supabase.

1. Di Supabase, klik ikon roda gigi **Project Settings** (pengaturan proyek) di kiri bawah — di dashboard baru bisa berlabel **Settings**.
2. Klik **API** (atau **API Keys** pada dashboard baru).
3. Salin dua nilai ini:
   - **Project URL** — bentuknya `https://<ref-proyek-bos>.supabase.co`
   - **anon public** key — kunci panjang berlabel **`anon`** dan **`public`** (di bagian **Project API keys**).
4. **Penjelasan kunci, penting:**
   - **anon public key = aman ada di situs.** Kunci ini memang dirancang terlihat publik; yang menjaga data adalah aturan RLS yang dibuat di Langkah 2. Siapa pun yang melihatnya tetap hanya bisa melakukan hal yang diizinkan RLS.
   - **`service_role` key = rahasia mutlak.** Kunci berlabel `service_role` / `secret` di halaman yang sama **melewati semua aturan keamanan**. Jangan disalin ke file situs, jangan dikirim ke chat, jangan difoto. Platform ini tidak membutuhkannya di frontend sama sekali.
5. **Hasil yang harus terlihat:** BOS memegang Project URL + anon public key, siap ditempel di Langkah 5. (Menempel dua nilai ini ke Tama untuk dibantu cek **boleh** — yang dilarang hanya `service_role` dan kata sandi.)

---

## Langkah 5 — Isi config situs

Situs membaca alamat Supabase dari file `config.js`. File contohnya sudah disediakan; tugas BOS menyalin dan mengisinya.

### Cara A — Isi file `config.js` langsung (cara utama, paling sederhana)

1. Buka folder proyek `perjalanan-terlahir-manusia` di komputer BOS.
2. Salin file `assets/config.example.js`, lalu ubah nama salinannya menjadi **`assets/config.js`** (tetap di dalam folder `assets/`).
3. Buka `config.js` dengan editor teks (Notepad/VS Code).
4. Isi dua kolomnya dengan nilai dari Langkah 4:
   - `supabaseUrl` ← **Project URL** (`https://<ref-proyek-bos>.supabase.co`)
   - `supabaseAnonKey` ← **anon public key**
5. Simpan file (**Ctrl+S**). Pastikan tanda kutip di sekeliling nilai tidak terhapus dan tidak ada spasi nyasar di awal/akhir nilai.
6. **Hasil yang harus terlihat:** file `assets/config.js` ada di folder proyek dan kedua kolom terisi nilai asli (bukan lagi tulisan contoh/placeholder).

> ⚠️ Jangan pernah mengisi `config.js` dengan `service_role` key. Hanya anon public key.

### Cara B — Environment variable (hanya bila deploy lewat Git)

Bila nanti BOS deploy lewat Git (Langkah 6 cara kedua) dan kode situs disiapkan membaca environment variable saat build, nilai yang sama bisa diisi di dashboard Cloudflare: proyek Pages → **Settings → Environment variables** (variabel lingkungan) → **Add variable**, misalnya `SUPABASE_URL` dan `SUPABASE_ANON_KEY` (nama persisnya mengikuti `.env.example` di folder proyek).

**Jujur soal cara ini untuk hosting statis:** situs statis tidak punya server, jadi environment variable **tidak menyembunyikan** anon key — nilai itu tetap akan terkirim ke browser pengunjung (dan itu memang aman, lihat Langkah 4). Environment variable hanya berguna supaya nilai tidak tertulis di repo Git. Untuk launching pertama, **Cara A lebih sederhana dan cukup**. Jangan memakai environment variable untuk menyimpan `service_role` key di proyek statis ini — tidak ada tempat aman untuknya di frontend.

---

## Langkah 6 — Deploy ke Cloudflare Pages

Cloudflare Pages adalah tempat file situs tinggal. Ada dua cara mengunggah; pilih **satu**.

### Cara 1 — Upload assets / drag and drop (disarankan untuk pertama kali, tanpa Git)

1. Buka **https://dash.cloudflare.com**, daftar/masuk dengan akun BOS (gratis).
2. Di menu kiri, klik **Workers & Pages**.
3. Klik **Create application** (buat aplikasi) — di dashboard lama tombolnya **Create**.
4. Cloudflare kini mendorong produk Workers di layar pertama; cari pilihan Pages-nya: **Pages** → **Upload assets** (unggah aset). Pada dashboard yang lebih baru urutannya bisa tampil sebagai **Get started → Drag and drop your files** (mulai → seret dan letakkan file Anda), atau tautan **Continue to Pages** / **looking to deploy Pages?** di bagian bawah. Intinya: pilih jalur **Pages + unggah file**, bukan Workers dan bukan Connect to Git.
5. **Project name** (nama proyek): isi `terlahirmanusia` (huruf kecil, tanpa spasi). Nama ini menjadi alamat uji: `terlahirmanusia.pages.dev`. Bila nama sudah dipakai orang lain, Cloudflare akan menyarankan variasi — catat alamat final yang diberikan.
6. Seret **isi folder proyek** (atau file ZIP-nya) ke kotak unggah. Yang diunggah adalah isi foldernya — `index.html` harus berada di tingkat teratas hasil unggahan, bukan terkubur di dalam folder lain. Pastikan `assets/config.js` yang sudah terisi (Langkah 5) ikut terunggah.
   - Catatan: folder `supabase/` dan file `.env.example` tidak perlu ikut tayang; mengunggahnya tidak merusak apa pun, tapi lebih bersih bila ZIP hanya berisi file situs (`index.html`, `assets/` termasuk `assets/config.js`, dan file PWA/manifest/service worker bila ada). Bila ragu, tanya Tama sebelum unggah.
7. Klik **Deploy site** (terbitkan situs) — tombolnya bisa berlabel **Save and Deploy**.
8. **Hasil yang harus terlihat:** proses unggah selesai dan Cloudflare menampilkan alamat proyek, bentuknya:
   ```
   https://terlahirmanusia.pages.dev
   ```
9. **Uji dulu di alamat `*.pages.dev` itu** sebelum menyambungkan domain: buka alamatnya, pastikan halaman utama tampil utuh (gambar, gaya, menu). Lalu kembali ke Supabase **Authentication → URL Configuration** dan tambahkan `https://terlahirmanusia.pages.dev/**` ke **Redirect URLs** (Langkah 3C poin 5) supaya login bisa dites di alamat uji ini.

> Catatan jujur: proyek Pages cara unggah langsung (direct upload) **tidak bisa diubah menjadi terhubung Git** di kemudian hari. Bila suatu saat BOS ingin deploy otomatis dari Git, buat proyek Pages baru dengan Cara 2 — alamat dan domain tinggal dipindahkan. Untuk launching, Cara 1 paling cepat dan aman.

### Cara 2 — Connect to Git (deploy otomatis setiap push)

1. Syarat: folder proyek sudah menjadi repo di GitHub/GitLab milik BOS, dan `assets/config.js` ikut ter-commit (ingat: isinya hanya anon public key yang aman) **atau** nilai config diisi lewat environment variable (Langkah 5 Cara B).
2. Di **Workers & Pages → Create application → Pages**, pilih **Connect to Git** (hubungkan ke Git).
3. Hubungkan akun GitHub/GitLab BOS, pilih repo proyek ini, klik **Begin setup** (mulai penyiapan).
4. Pengaturan build untuk situs statis ini:
   - **Project name**: `terlahirmanusia`
   - **Production branch**: `main`
   - **Framework preset**: **None** (tidak ada)
   - **Build command**: **kosongkan**
   - **Build output directory**: `/` (atau kosongkan bila diminta root)
5. Klik **Save and Deploy**.
6. **Hasil yang harus terlihat:** deployment pertama berjalan dan alamat `https://terlahirmanusia.pages.dev` tampil, sama seperti Cara 1. Selanjutnya setiap push ke branch `main` akan men-deploy ulang otomatis.

---

## Langkah 7 — Sambungkan domain `terlahirmanusia.web.id`

⚠️ **Baca seluruh langkah ini dulu sebelum mengklik apa pun.** Ada fakta teknis yang menentukan pilihan BOS:

- Alamat **`www.terlahirmanusia.web.id`** (dengan www) bisa diarahkan dari panel DNS mana pun, cukup dengan satu record CNAME.
- Alamat utama tanpa www, **`terlahirmanusia.web.id`** (disebut *apex domain*), menurut dokumentasi resmi Cloudflare Pages **hanya bisa dipakai bila DNS domain itu dikelola Cloudflare** — artinya nameserver domain ini dipindahkan ke Cloudflare. Record CNAME biasa di `@` tidak didukung DNS untuk apex, dan ALIAS/ANAME di panel lain pun tidak menggantikan syarat Cloudflare Pages tersebut.

Jadi ada dua pilihan. Keduanya **hanya menyentuh domain `terlahirmanusia.web.id`**; domain bisnis `terlahirmanusia.my.id` tidak berubah sama sekali pada pilihan mana pun.

### Pilihan A — Pindahkan DNS `terlahirmanusia.web.id` ke Cloudflare (DISARANKAN)

Hasil akhir: alamat utama tanpa www **dan** www dua-duanya jalan, HTTPS otomatis, record dibuatkan Cloudflare. Domain tetap milik BOS dan tetap terdaftar di Domain Murah (aktif s.d. 12 Des 2027) — yang pindah hanya "buku alamat" DNS-nya, bukan kepemilikan domainnya.

1. Di dashboard Cloudflare (https://dash.cloudflare.com), klik **Add a site** (tambahkan situs) / **Add domain** — letaknya di halaman utama akun, bisa juga lewat menu **Websites → Add a site**.
2. Isi `terlahirmanusia.web.id`, klik **Continue** (lanjut).
3. Pilih paket **Free** (gratis), klik **Continue**.
4. Cloudflare memindai record DNS yang ada, lalu menampilkan **dua nameserver Cloudflare** milik BOS, bentuknya misalnya `xxx.ns.cloudflare.com` dan `yyy.ns.cloudflare.com`. **Catat keduanya persis.**
5. Sekarang buka panel **Domain Murah**, masuk ke pengelolaan domain **`terlahirmanusia.web.id`** (periksa dua kali nama domainnya — jangan sampai membuka `.my.id`).
6. Cari menu **Nameserver** / **Ubah Nameserver**, ganti isinya dari `ns3.domainmurah.net` dan `ns4.domainmurah.net` menjadi dua nameserver Cloudflare dari poin 4, lalu simpan.
   - ⚠️ Inilah satu-satunya perubahan nameserver di seluruh panduan, dan hanya untuk domain `.web.id` ini. Konsekuensinya: setelah ini, pengaturan DNS `terlahirmanusia.web.id` dilakukan di dashboard Cloudflare, bukan lagi di panel Domain Murah. Perpanjangan domain tetap dibayar di Domain Murah seperti biasa.
7. Kembali ke Cloudflare, klik **Done, check nameservers** (selesai, periksa nameserver) / **Check nameservers now**. Cloudflare akan memeriksa berkala; status berubah menjadi **Active** (aktif) setelah propagasi — biasanya beberapa menit sampai beberapa jam, paling lama ±24 jam.
8. Setelah status **Active**, sambungkan ke proyek Pages: **Workers & Pages** → klik proyek `terlahirmanusia` → tab **Custom domains** (domain kustom) → **Set up a domain** (atur domain; di dashboard lama berlabel **Set up a custom domain**).
9. Isi `terlahirmanusia.web.id`, klik **Continue**, lalu **Activate domain** (aktifkan domain) bila diminta. Karena DNS sudah di Cloudflare, record CNAME ke `terlahirmanusia.pages.dev` dibuatkan otomatis — BOS tidak mengetik record apa pun.
10. Ulangi poin 8–9 untuk `www.terlahirmanusia.web.id` supaya alamat www juga jalan.
11. **Hasil yang harus terlihat:** di tab **Custom domains**, kedua alamat berstatus **Active** (mungkin diawali **Initializing** beberapa menit selama sertifikat HTTPS diterbitkan — itu normal). Setelah itu `https://terlahirmanusia.web.id` membuka situs BOS dengan gembok HTTPS.

### Pilihan B — DNS tetap di Domain Murah (hanya www yang jalan)

Pilih ini hanya bila BOS belum mau memindahkan nameserver. Konsekuensi jujurnya: yang bisa dipakai hanya **`www.terlahirmanusia.web.id`**; alamat tanpa www tidak akan membuka situs (kecuali panel Domain Murah menyediakan fitur pengalihan/redirect apex ke www — tanyakan ke Tama sebelum mengandalkan ini).

1. Di Cloudflare: **Workers & Pages** → proyek `terlahirmanusia` → **Custom domains** → **Set up a domain**, isi `www.terlahirmanusia.web.id`, klik **Continue**. (Daftarkan dulu di Cloudflare sebelum membuat record DNS — urutan terbalik bisa memunculkan error 522.)
2. Buka panel **Domain Murah** → domain `terlahirmanusia.web.id` → menu **DNS Management** / **Kelola DNS**. Nameserver **tetap** `ns3.domainmurah.net` dan `ns4.domainmurah.net` — jangan diubah pada pilihan ini.
3. Tambahkan record persis ini:

   | Type (jenis) | Name/Host (nama) | Value/Target (tujuan) | TTL |
   |---|---|---|---|
   | `CNAME` | `www` | `terlahirmanusia.pages.dev` | Auto / 3600 |

   (Ganti `terlahirmanusia.pages.dev` dengan alamat proyek BOS yang sebenarnya dari Langkah 6 bila berbeda.)
4. Simpan record. Bila sudah ada record lama untuk `www` (mis. bawaan parkir domain), record lama itu yang diganti — foto dulu sebelum menghapus, bila ragu tanya Tama.
5. Tunggu propagasi (menit sampai ±24 jam), lalu cek tab **Custom domains** di Cloudflare sampai statusnya **Active** dan HTTPS aktif.
6. **Hasil yang harus terlihat:** `https://www.terlahirmanusia.web.id` membuka situs. Alamat tanpa www belum — itu batas pilihan ini, bukan kesalahan BOS. Kapan pun BOS siap, Pilihan A bisa dilakukan menyusul tanpa mengulang langkah lain.

> Ringkasan keputusan: mau alamat utama `terlahirmanusia.web.id` (tanpa www) jalan → **Pilihan A**. Belum mau pindah nameserver → **Pilihan B** dan terima www saja untuk sementara.

---

## Langkah 8 — Verifikasi setelah live (checklist)

Kerjakan satu per satu, centang yang lulus. Bila ada yang gagal, catat di poin mana dan pesan errornya, lalu lihat Langkah 9.

- [ ] **8.1** Buka `https://terlahirmanusia.web.id` (atau alamat www bila Pilihan B). Halaman utama tampil utuh, ada gembok HTTPS, tidak ada peringatan "Not secure".
- [ ] **8.2** Daftar/masuk dengan **email OTP** memakai email BOS sendiri (ingat batas 2 email/jam dari Langkah 0.2 — sekali minta, tunggu kodenya, jangan klik berulang). Kode masuk, BOS berhasil login.
- [ ] **8.3** Keluar (logout), lalu masuk dengan **Google**. Muncul layar pilihan akun Google, setelah dipilih kembali ke situs dalam keadaan login — bukan halaman error.
- [ ] **8.4** Buat/lengkapi **profil** (nama samaran dan data awal yang diminta situs), simpan, muat ulang halaman — data profil tetap ada.
- [ ] **8.5** Centang satu **misi/kebiasaan** hari ini, muat ulang halaman — centangnya tetap tersimpan.
- [ ] **8.6** Kirim **chat bersih** (kalimat biasa tanpa tautan) — pesan tampil di ruang chat.
- [ ] **8.7** Coba kirim pesan berisi **tautan** (mis. `https://contoh.com`) — pesan harus **ditolak** oleh moderasi dan tidak tampil. Ini tanda filter bekerja.
- [ ] **8.8** Dengan **akun kedua** (email/Google lain, mis. milik istri atau akun cadangan BOS), masuk dan **laporkan** pesan uji dari 8.6 — laporan terkirim tanpa error.
- [ ] **8.9** Di HP, buka situsnya, lalu pasang sebagai aplikasi: menu browser → **Add to Home Screen** (tambahkan ke layar utama) / **Install app**. Ikon muncul di layar utama dan membuka situs seperti aplikasi (PWA).
- [ ] **8.10** Nyalakan **mode gelap** di situs — tampilan berubah dan tetap terbaca.
- [ ] **8.11** Buka halaman **Aturan Komunitas** dan **Privasi** — keduanya tampil dan isinya bisa dibaca.

Semua tercentang = platform live dan sehat. Laporkan ke Tama hasil checklist ini (boleh foto layar), termasuk poin yang gagal bila ada.

---

## Langkah 9 — Masalah umum & cara mengatasinya

### 9.1 Kode OTP tidak masuk ke email

1. Cek folder **Spam/Promosi** di email.
2. Tunggu minimal **60 detik** sebelum meminta kode baru (batas per pengguna dari Supabase).
3. Ingat batas email bawaan: **2 email per jam untuk seluruh proyek**, dan hanya ke email anggota tim. Bila BOS sudah meminta 2 kali dalam sejam, permintaan berikutnya memang ditolak — tunggu jam berikutnya. Bila yang mencoba adalah pengguna umum (bukan tim), email memang tidak akan terkirim sampai SMTP sendiri disambungkan (Langkah 0.2) — ini bukan kerusakan, ini batas layanan gratisnya.
4. Pastikan alamat email yang diketik benar, lalu coba **login Google** sebagai jalan masuk sementara.

### 9.2 Login Google error / terlempar ke alamat salah

1. Error berbunyi `redirect_uri_mismatch`: alamat di Google salah. Periksa Google Cloud Console → **APIs & Services → Credentials** (atau **Google Auth Platform → Clients**) → OAuth client BOS → **Authorized redirect URIs** harus persis `https://<ref-proyek-bos>.supabase.co/auth/v1/callback` (salin ulang dari Supabase **Authentication → Providers → Google → Callback URL**).
2. Setelah login Google malah kembali ke halaman yang salah / alamat `localhost`: periksa Supabase **Authentication → URL Configuration** — **Site URL** harus `https://terlahirmanusia.web.id` dan **Redirect URLs** memuat `https://terlahirmanusia.web.id/**` (Langkah 3C).
3. Pengguna umum ditolak Google dengan pesan aplikasi belum terverifikasi/dalam pengujian: status OAuth consent screen masih **Testing** — terbitkan lewat **Publish app** (Langkah 3B poin 6).

### 9.3 Domain belum nyambung / situs belum muncul di alamat domain

1. Propagasi DNS butuh waktu: umumnya menit, bisa sampai **±24 jam**. Selama menunggu, situs tetap bisa dibuka di alamat `*.pages.dev`.
2. Cek tab **Custom domains** di proyek Pages: status harus **Active**. Status **Initializing** berarti sertifikat HTTPS sedang diterbitkan — tunggu.
3. Pilihan A: pastikan status situs di Cloudflare sudah **Active** (nameserver terbaca) dan nameserver di Domain Murah sudah dua alamat `*.ns.cloudflare.com` — periksa tidak ada salah ketik, dan yang diubah benar domain `.web.id`, bukan `.my.id`.
4. Pilihan B: periksa record di Domain Murah persis `CNAME www → <project>.pages.dev`, dan `www...` sudah didaftarkan di **Custom domains** Cloudflare **sebelum** record dibuat. Error **522** biasanya tanda urutan ini terbalik atau domain belum terdaftar di proyek Pages.
5. Coba buka dari jaringan lain (data seluler vs Wi-Fi) — kadang jaringan lama masih menyimpan alamat lama.

### 9.4 Chat tidak terkirim / data tidak tersimpan

1. Periksa `assets/config.js` di folder yang terunggah: `supabaseUrl` dan `supabaseAnonKey` sudah terisi nilai asli (Langkah 5), bukan placeholder, dan yang terisi adalah **anon public key** — bukan `service_role`.
2. Pastikan BOS dalam keadaan **login** saat mengirim chat/mencentang misi.
3. Pastikan SQL Langkah 2 benar-benar sukses (**Table Editor** menampilkan tabel-tabelnya).
4. Bila baru saja mengganti `assets/config.js`, deploy ulang (unggah ulang) — file lama di Cloudflare tidak berubah sendiri.

### 9.5 Cara rollback (kembali ke versi sebelumnya)

1. Simpan selalu ZIP/folder versi yang sedang live sebelum mengunggah versi baru (beri nama bertanggal, mis. `perjalanan-2026-12-12.zip`).
2. Bila versi baru bermasalah: **Workers & Pages** → proyek → **Create a new deployment** (buat deployment baru) → unggah ulang ZIP versi sebelumnya → **Deploy**. Situs kembali ke versi itu dalam hitungan menit; data di Supabase tidak ikut terhapus.
3. Pada deploy cara Git: kembalikan commit bermasalah di GitHub (revert), Cloudflare akan men-deploy ulang otomatis.

### 9.6 Kapan harus berhenti dan tanya Tama

- Muncul pesan error yang tidak ada di daftar ini.
- Layar dashboard sangat berbeda dari panduan.
- Ada permintaan pembayaran dari Supabase/Cloudflare/Google — jalur panduan ini **gratis**; permintaan bayar berarti ada pilihan yang salah klik. Jangan bayar, foto layarnya, tanya dulu.

---

## Lampiran — Alternatif Vercel (singkat, bila suatu saat pindah dari Cloudflare)

Vercel juga gratis untuk situs statis dan — berbeda dari Cloudflare Pages — alamat apex bisa diarahkan **tanpa** memindahkan nameserver, cukup record A di panel Domain Murah.

1. Buka **https://vercel.com**, daftar/masuk, klik **Add New → Project** (tambah baru → proyek).
2. Pilih **Import** repo Git proyek ini (atau unggah folder lewat Vercel CLI). Pengaturan: **Framework Preset: Other**, **Build Command: kosong**, **Output Directory: kosong/root**. Klik **Deploy**.
3. Setelah tayang di alamat `*.vercel.app`, buka proyek → **Settings → Domains** (pengaturan → domain), tambahkan `terlahirmanusia.web.id` dan `www.terlahirmanusia.web.id`.
4. Vercel menampilkan record DNS yang diminta — **nilai di layar Vercel adalah acuan utama**, salin dari sana. Nilai yang selama ini dipakai Vercel (terverifikasi Desember 2026, masih berlaku; Vercel mulai menampilkan nilai yang lebih baru untuk sebagian proyek, jadi dahulukan layar):
   
   | Type | Name/Host | Value |
   |---|---|---|
   | `A` | `@` | `76.76.21.21` |
   | `CNAME` | `www` | `cname.vercel-dns.com` |

5. Masukkan kedua record itu di **DNS Management** Domain Murah untuk `terlahirmanusia.web.id` (nameserver tetap `ns3/ns4.domainmurah.net` pada jalur Vercel ini), hapus/ganti record lama pada `@` dan `www` bila bentrok.
6. Tunggu propagasi; status domain di Vercel berubah menjadi valid dan HTTPS aktif otomatis.
7. Jangan lupa sesuaikan Supabase **Authentication → URL Configuration** bila alamat utama berubah (Site URL + Redirect URLs, Langkah 3C).

---

## Sumber verifikasi (diperiksa 12 Desember 2026)

Langkah dan record di panduan ini diverifikasi ke dokumentasi resmi berikut; bila dashboard berubah, dokumentasi ini yang jadi acuan:

- Cloudflare Pages — custom domain (apex wajib nameserver Cloudflare; subdomain cukup CNAME ke `<project>.pages.dev`; urutan daftar domain dulu baru record, error 522): https://developers.cloudflare.com/pages/configuration/custom-domains
- Cloudflare Pages — direct upload / drag and drop (Workers & Pages → Create application → Drag and drop your files → Deploy site; alamat `<project>.pages.dev`): https://developers.cloudflare.com/pages/get-started/direct-upload/
- Supabase — Sign in with Google (OAuth client Web application, Authorized JavaScript origins, Authorized redirect URIs = callback Supabase dari halaman provider): https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- Supabase — Passwordless email sign-in (OTP 6 angka vs magic link ditentukan template `{{ .Token }}`; menu Authentication → Sign In / Providers; jeda 60 detik, kode berlaku 1 jam): https://supabase.com/docs/guides/auth/auth-email-passwordless
- Supabase — Auth rate limits (email bawaan maks. 2 email/jam per proyek; perlu SMTP sendiri untuk melonggarkan): https://supabase.com/docs/guides/auth/rate-limits
- Vercel — record domain apex `A @ 76.76.21.21` + `CNAME www cname.vercel-dns.com`, dengan catatan nilai di dashboard proyek adalah acuan utama karena Vercel mulai menampilkan nilai yang lebih baru untuk sebagian proyek.

Catatan kejujuran: nama menu dashboard Supabase/Cloudflare/Google berubah dari waktu ke waktu (mis. **Providers** → **Sign In / Providers**, **Set up a custom domain** → **Set up a domain**, **OAuth consent screen** → **Google Auth Platform**). Panduan ini menulis nama lama dan baru yang terverifikasi beredar per Desember 2026; bila layar BOS menampilkan nama lain, berhenti dan konfirmasi ke Tama.
