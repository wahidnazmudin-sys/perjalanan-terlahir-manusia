/*
 * Uji filter moderasi mode demo lokal.
 * Jalankan: node tests/moderasi.test.mjs
 */
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const Moderasi = require('../assets/moderasi.js');

let lulus = 0;
let gagal = 0;

function uji(nama, hasil, diharapkanOk, kategoriDiharapkan) {
  const kategoriCocok =
    kategoriDiharapkan === undefined || hasil.kategori === kategoriDiharapkan;
  if (hasil.ok === diharapkanOk && kategoriCocok) {
    lulus++;
    console.log(`LULUS  ${nama}`);
  } else {
    gagal++;
    console.log(
      `GAGAL  ${nama} — diharapkan ok=${diharapkanOk}` +
        (kategoriDiharapkan ? ` kategori=${kategoriDiharapkan}` : '') +
        `, dapat ok=${hasil.ok} kategori=${hasil.kategori} alasan="${hasil.alasan}"`
    );
  }
}

const konten = (teks) => Moderasi.periksaKonten(teks);
const nama = (teks) => Moderasi.periksaNamaSamaran(teks);

/* --- Pesan bersih lolos --- */
uji('pesan bersih lolos',
  konten('Hari ini saya menyelesaikan misi hari ke 12, bangun pagi dan olahraga 20 menit.'),
  true);
uji('status kegiatan bersih lolos',
  konten('Baru selesai membaca 10 halaman dan menulis jurnal syukur malam ini.'),
  true);

/* --- Spam / promosi ditolak --- */
uji('spam slot gacor ditolak',
  konten('Main di sini slot gacor maxwin tiap hari!'), false, 'spam');
uji('spam undian ditolak',
  konten('Selamat anda menang undian berhadiah, klaim hadiah sekarang'), false, 'spam');
uji('promosi dijual ditolak',
  konten('Dijual sepatu bekas, yang minat hubungi saya'), false, 'promosi');
uji('promosi order ditolak',
  konten('Promo hari ini, order sekarang juga, gratis ongkir!'), false, 'promosi');

/* --- SARA ditolak --- */
uji('SARA usir kelompok ditolak',
  konten('Usir orang cina dari sini, jangan kasih tempat'), false, 'sara');
uji('SARA dasar kafir ditolak',
  konten('Dasar kafir, pergi dari grup ini'), false, 'sara');

/* --- Pornografi / kata kasar ditolak --- */
uji('pornografi ditolak',
  konten('Ada link bokep terbaru nih'), false, 'pornografi');
uji('kata kasar ditolak',
  konten('Dasar anjing, bangsat kamu'), false, 'kata_kasar');
uji('kata kasar huruf berulang ditolak',
  konten('anjiiing banget sih ini'), false, 'kata_kasar');

/* --- Tautan / telepon / email ditolak --- */
uji('tautan https ditolak',
  konten('Cek di https://contoh-situs.com/daftar ya'), false, 'tautan');
uji('tautan www ditolak',
  konten('Buka www.tokoku.com sekarang'), false, 'tautan');
uji('tautan domain polos ditolak',
  konten('Kunjungi tokoku.com untuk info'), false, 'tautan');
uji('tautan wa.me ditolak',
  konten('Chat aku di wa.me/6281234567890'), false, 'tautan');
uji('nomor telepon 08 ditolak',
  konten('Hubungi aku di 0812-3456-7890 ya'), false, 'telepon');
uji('nomor telepon +62 ditolak',
  konten('Nomorku +62 812 3456 7890'), false, 'telepon');
uji('nomor telepon ejaan berjarak ditolak',
  konten('Nih nomorku 0 8 1 2 3 4 5 6 7 8 9 0'), false, 'telepon');
uji('email ditolak',
  konten('Kirim ke emailku budi.contoh@gmail.com'), false, 'email');

/* --- Nasihat investasi ditolak --- */
uji('investasi pasti cuan ditolak',
  konten('Ikut saya, dijamin pasti cuan tiap hari'), false, 'investasi');
uji('investasi grup VIP ditolak',
  konten('Join grup VIP sinyal trading kami'), false, 'investasi');
uji('investasi ajakan beli saham ditolak',
  konten('Beli saham XYZ sekarang juga, bakal naik!'), false, 'investasi');

/* --- Ejaan berjarak & leetspeak tertangkap --- */
uji('ejaan berjarak jual beli tertangkap',
  konten('j u a l b e l i barang murah di sini'), false, 'promosi');
uji('ejaan bertitik tertangkap',
  konten('j.u.a.l barang bekas'), false, 'promosi');
uji('ejaan berjarak promo tertangkap',
  konten('p r o m o besar besaran'), false, 'promosi');
uji('leetspeak ju4l tertangkap',
  konten('ju4l barang bekas murah'), false, 'promosi');
uji('leetspeak pr0m0 tertangkap',
  konten('pr0m0 spesial buat kamu'), false, 'promosi');

/* --- Nama samaran --- */
uji('nama samaran bersih lolos', nama('Penjelajah Pagi'), true);
uji('nama samaran kotor ditolak', nama('jual beli murah'), false, 'promosi');
uji('nama samaran kata kasar ditolak', nama('anjing galak'), false, 'kata_kasar');
uji('nama samaran leetspeak ditolak', nama('b0kep88'), false, 'pornografi');
uji('nama samaran tautan ditolak', nama('tokoku.com'), false, 'tautan');

/* --- Kalimat wajar Bahasa Indonesia tidak false-positive --- */
uji('wajar: santai/pantai/masuk tidak kena kata kasar',
  konten('Hari ini saya masuk kelas pagi, lalu santai di pantai sambil membaca buku.'),
  true);
uji('wajar: belajar investasi jangka panjang lolos',
  konten('Saya sedang belajar investasi saham untuk jangka panjang dengan hati-hati dan dana darurat dulu.'),
  true);
uji('wajar: cerita pemulihan judi/pinjol lolos',
  konten('Sudah 30 hari saya berhenti judi dan melunasi pinjol, pelan-pelan bangkit lagi.'),
  true);
uji('wajar: tergoda promo tapi menabung lolos',
  konten('Hari ini saya berhasil menabung walau tergoda promo, bangga sama diri sendiri.'),
  true);
uji('wajar: cerita usaha jualan lolos',
  konten('Usaha jualan kecil saya mulai berjalan, saya belajar mencatat keuangan tiap malam.'),
  true);
uji('wajar: keberagaman suku/agama lolos',
  konten('Saya bersyukur bisa berkumpul dengan teman dari berbagai suku dan agama.'),
  true);
uji('wajar: dasar-dasar keuangan lolos',
  konten('Malam ini belajar dasar-dasar keuangan pribadi dari buku Psychology of Money.'),
  true);
uji('wajar: angka target dan tahun lolos',
  konten('Target menabung Rp1.000.000 di tahun 2026, misi hari ke 30 dari 30.'),
  true);
uji('wajar: bab desimal lolos',
  konten('Saya membaca bab 3.5 tentang kebiasaan kecil yang konsisten.'),
  true);
uji('wajar: jurnal syukur lolos',
  konten('Syukur hari ini: sehat, bisa makan bersama keluarga, dan besok mau bangun lebih pagi.'),
  true);

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal dari ${lulus + gagal} uji.`);
process.exit(gagal === 0 ? 0 : 1);
