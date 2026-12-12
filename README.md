# Perjalanan Terlahir Manusia

Platform web interaktif untuk menemani orang berproses secara terarah: naik tahap
**Lahir → Belajar → Berkarya → Menginspirasi → Membangun Masa Depan**, dengan
Misi 30 Hari, checklist pilar (Perencanaan, Investasi, Keuangan Pribadi,
Komunitas), jurnal, timer fokus, dan ruang komunitas dengan moderasi.

- **Alamat:** https://terlahirmanusia.web.id
- **Biaya:** gratis total untuk pengguna (fitur inti gratis; hosting Cloudflare
  Pages + backend Supabase paket Free).
- **Bentuk:** situs web + PWA — bisa dibuka di browser dan dipasang di layar
  utama HP seperti aplikasi, tanpa Play Store.

> **Keterangan penting:** seluruh isi platform ini bersifat **edukasi dan
> pengembangan diri**, **bukan nasihat investasi** dan bukan rekomendasi
> membeli/menjual aset apa pun. Angka pada kalkulator di dalam platform adalah
> **simulasi** untuk belajar, bukan janji hasil. Keputusan keuangan sepenuhnya
> tanggung jawab masing-masing pengguna.

## Cara menjalankan mode demo lokal

Mode demo berjalan tanpa backend: cukup sajikan folder ini sebagai situs statis.

```bash
cd perjalanan-terlahir-manusia
python3 -m http.server 8000
```

Lalu buka **http://localhost:8000** di browser. Hentikan server dengan
**Ctrl+C** di terminal.

Catatan:

- Buka lewat alamat `http://localhost:8000`, jangan membuka `index.html`
  langsung dari file manager (`file://`) — sebagian fitur (PWA, modul
  JavaScript, login) tidak bekerja dari `file://`.
- Tanpa `assets/config.js` yang terisi (lihat di bawah), situs berjalan dalam mode
  demo lokal: tampilan dan fitur di perangkat bisa dicoba, tetapi login,
  penyimpanan progres ke server, dan chat komunitas membutuhkan backend
  Supabase yang sudah disiapkan.

## Struktur folder

```
perjalanan-terlahir-manusia/
├── index.html                  # Halaman utama (frontend statis + PWA)
├── assets/                     # CSS, JavaScript, gambar, ikon PWA
├── assets/config.example.js    # Contoh konfigurasi — salin jadi assets/config.js
├── .env.example                # Contoh nama environment variable (jalur Git)
├── supabase/
│   └── migrations/
│       └── 001_init.sql        # Skema database, RLS, dan RPC moderasi
├── PANDUAN-DEPLOY.md           # Panduan deploy langkah demi langkah (Bahasa Indonesia)
└── README.md                   # File ini
```

## Arsitektur singkat

| Bagian | Teknologi | Keterangan |
|---|---|---|
| Frontend | HTML/CSS/JavaScript statis + PWA | Di-hosting di Cloudflare Pages, HTTPS otomatis |
| Backend | Supabase (Postgres + Auth) | Login Google & email OTP, keamanan baris data (RLS), fungsi moderasi chat (RPC) |
| Domain | `terlahirmanusia.web.id` | Terdaftar di Domain Murah |

Keamanan kunci: yang ada di frontend hanya **anon public key** Supabase (aman
publik, dijaga aturan RLS). **`service_role` key tidak pernah masuk ke repo
atau frontend.**

## Deploy

Panduan lengkap berbahasa Indonesia, langkah demi langkah untuk diikuti
sendiri (buat project Supabase → tempel SQL → aktifkan login → isi config →
deploy Cloudflare Pages → sambungkan domain → verifikasi):

**➡️ [PANDUAN-DEPLOY.md](PANDUAN-DEPLOY.md)**

Dua hal yang perlu diketahui sebelum deploy (dijelaskan jujur di panduan):

1. Alamat utama tanpa `www` di Cloudflare Pages mensyaratkan DNS domain
   dipindahkan ke Cloudflare (nameserver diganti untuk domain
   `terlahirmanusia.web.id` saja; domain bisnis `terlahirmanusia.my.id` tidak
   disentuh).
2. Email bawaan Supabase dibatasi 2 email/jam dan hanya untuk anggota tim,
   sehingga login email OTP untuk publik memerlukan SMTP sendiri. Login
   Google bisa langsung dipakai publik.

## Lisensi & kepemilikan

© Terlahir Manusia — Wahid Nazmudin. Seluruh hak cipta dilindungi.
