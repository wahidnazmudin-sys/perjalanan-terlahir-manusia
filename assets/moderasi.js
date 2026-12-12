/*
 * moderasi.js — Filter konten Platform Perjalanan Terlahir Manusia (mode demo lokal).
 *
 * Logika ini CERMINAN dari filter server di supabase/migrations/001_init.sql
 * (fungsi periksa_konten). Di produksi, keputusan akhir selalu di server lewat
 * RPC kirim_pesan; file ini hanya untuk demo lokal / umpan balik cepat di klien.
 * Kalau daftar kata diubah, ubah di KEDUA tempat agar tetap sama.
 *
 * Prinsip daftar kata: menargetkan AJAKAN dan JUALAN, bukan sekadar menyebut
 * topik. Contoh: "saya belajar investasi saham jangka panjang", "berhenti judi
 * dan pinjol", "berhasil menabung walau ada promo" tetap lolos (itu justru
 * cerita proses yang ingin dibagikan), sedangkan "beli saham X sekarang, pasti
 * cuan", "slot gacor", "order sekarang" ditolak.
 */
(function (global) {
  'use strict';

  var ALASAN = {
    kosong: 'Pesan tidak boleh kosong.',
    terlalu_panjang: 'Pesan terlalu panjang (maksimal 500 karakter).',
    tautan: 'Tautan tidak boleh dibagikan di ruang ini.',
    telepon: 'Nomor telepon tidak boleh dibagikan di ruang ini.',
    email: 'Alamat email tidak boleh dibagikan di ruang ini.',
    spam: 'Pesan terdeteksi sebagai spam, judi, atau pinjaman.',
    sara: 'Pesan mengandung unsur SARA.',
    pornografi: 'Pesan mengandung unsur pornografi.',
    kata_kasar: 'Pesan mengandung kata kasar.',
    promosi: 'Promosi atau jualan tidak boleh di ruang ini.',
    investasi: 'Nasihat atau janji investasi tidak boleh di ruang ini. Ruang ini untuk edukasi dan berbagi proses.'
  };

  /* Frasa/kata terlarang per kategori. Dicocokkan per kata utuh (batas kata)
   * pada teks ternormalisasi, jadi "santai"/"pantai" tidak kena kata "tai"
   * dan "masuk" tidak kena kata "asu". */
  var DAFTAR = {
    spam: [
      'klik di sini', 'klik link', 'klik sekarang', 'dapatkan uang',
      'uang gratis', 'hadiah gratis', 'menang undian', 'undian berhadiah',
      'klaim hadiah', 'slot gacor', 'gacor', 'maxwin', 'scatter hitam',
      'situs judi', 'judi online', 'main slot', 'deposit slot',
      'pasang togel', 'angka togel', 'agen bola', 'taruhan bola',
      'casino online', 'kasino online', 'bonus new member',
      'link alternatif', 'dana cepat cair', 'cair hari ini',
      'kredit tanpa jaminan', 'pinjaman cepat cair', 'transfer dulu baru',
      'modal kecil untung besar', 'penghasilan tanpa kerja',
      'kerja santai gaji besar', 'dijamin cair'
    ],
    sara: [
      'nigger', 'nigga', 'chink', 'dasar kafir', 'kafir laknat',
      'agama sesat', 'anti islam', 'anti kristen', 'anti katolik',
      'anti hindu', 'anti buddha', 'anti yahudi', 'anti cina',
      'anti tionghoa', 'usir cina', 'usir tionghoa', 'bunuh kafir'
    ],
    pornografi: [
      'bokep', 'pornhub', 'xvideos', 'xnxx', 'video dewasa',
      'film dewasa', 'open bo', 'openbo', 'vcs yuk', 'ngewe', 'sange',
      'horny', 'bugil', 'telanjang bulat', 'kontol', 'memek', 'ngentot',
      'fuck', 'bitch', 'pussy', 'video porno', 'film porno', 'situs porno',
      'link bokep'
    ],
    kata_kasar: [
      'anjing', 'bangsat', 'brengsek', 'bajingan', 'tolol', 'goblok',
      'bego', 'idiot', 'dungu', 'sialan', 'kampret', 'keparat', 'babi',
      'asu', 'jancok', 'jancuk', 'tai', 'tahi', 'kurang ajar',
      'dasar bodoh', 'mampus', 'modar', 'banci', 'bencong', 'ndasmu',
      'raimu', 'shit', 'asshole', 'bastard'
    ],
    promosi: [
      'jual beli', 'dijual', 'open order', 'order sekarang',
      'beli sekarang', 'checkout sekarang', 'silakan order',
      'langsung order', 'order via', 'yang minat hubungi',
      'minat hubungi', 'hubungi saya', 'chat saya', 'dm saya',
      'inbox saya', 'ready stock', 'stok ready', 'stok terbatas',
      'gratis ongkir', 'free ongkir', 'harga spesial', 'harga promo',
      'promo hari ini', 'promo spesial', 'ada promo', 'flash sale',
      'big sale', 'diskon besar', 'dapatkan diskon', 'join grup',
      'gabung grup', 'daftar sekarang', 'open reseller',
      'join affiliate', 'komisi affiliate', 'hubungi wa', 'chat wa',
      'wa saya', 'bisa cod', 'cod bisa', 'kirim seluruh indonesia'
    ],
    investasi: [
      'pasti cuan', 'dijamin cuan', 'cuan pasti', 'cuan tiap hari',
      'cuan harian', 'jaminan profit', 'jaminan untung', 'profit dijamin',
      'untung dijamin', 'sinyal trading', 'trading signal', 'ikut sinyal',
      'copy trading', 'grup vip', 'join vip', 'kelas vip trading',
      'rekomendasi saham pasti', 'saham pasti naik', 'kripto pasti naik',
      'profit konsisten tanpa risiko', 'tanpa risiko pasti untung',
      'anti rugi', 'modal pasti balik', 'return pasti',
      'imbal hasil pasti', 'binary option', 'robot trading', 'ea forex',
      'sinyal forex', 'sinyal kripto', 'titip dana trading',
      'jasa titip dana', 'investasi pasti untung', 'dijamin untung'
    ]
  };

  /* Pola regex pada teks ternormalisasi (hanya huruf/angka/spasi).
   * SARA: kata kerja kebencian + kelompok. Menyebut suku/agama secara
   * netral ("teman dari berbagai suku dan agama") tetap lolos.
   * Investasi: ajakan beli/jual instrumen + desakan/janji. Belajar
   * investasi jangka panjang tetap lolos. */
  var POLA = [
    {
      kategori: 'sara',
      regex: /\b(usir|bunuh|benci|anti)\b[a-z0-9 ]{0,20}\b(cina|tionghoa|tiongkok|jawa|sunda|batak|papua|arab|islam|kristen|katolik|hindu|buddha|yahudi|kafir|pribumi|melayu|madura|aceh|dayak|ambon|manado|bugis|makassar|minang)\b/
    },
    {
      kategori: 'investasi',
      regex: /\b(beli|jual|borong|serok)\b[a-z0-9 ]{0,30}\b(saham|kripto|crypto|bitcoin|btc|ethereum|forex|koin|coin)\b[a-z0-9 ]{0,30}\b(sekarang|hari ini|dijamin|pasti|buruan)\b/
    },
    {
      kategori: 'investasi',
      regex: /\b(saham|kripto|crypto|bitcoin)\b[a-z0-9 ]{0,20}\b(pasti naik|dijamin naik|pasti untung|dijamin untung)\b/
    }
  ];

  /* Kata yang hanya ditolak bila ditulis dengan cara menghindar:
   * ejaan berjarak/bertitik ("j u a l", "j.u.a.l") atau leetspeak
   * ("ju4l", "pr0m0"). Ditulis wajar dalam kalimat, kata-kata ini
   * masih boleh (mis. cerita usaha jualan, tergoda promo). */
  var KATA_EVASI = {
    jual: 'promosi', beli: 'promosi', promo: 'promosi',
    diskon: 'promosi', judi: 'spam', slot: 'spam', cuan: 'investasi',
    kafir: 'sara', porno: 'pornografi', telanjang: 'pornografi'
  };

  /* Frasa panjang khas yang juga dicek pada teks "rapat" (semua spasi
   * dibuang) untuk menangkap "jualbeli", "slotgacor", "grup vip" yang
   * ditulis menyatu/terpisah tidak wajar. Hanya frasa panjang yang khas
   * agar tidak false-positive antar kata (mis. "makan jingga" tidak
   * boleh kena kata "anjing", jadi kata pendek tidak masuk sini). */
  var FRASA_RAPAT = {
    jualbeli: 'promosi', openorder: 'promosi', gratisongkir: 'promosi',
    slotgacor: 'spam', situsjudi: 'spam', undianberhadiah: 'spam',
    kliklink: 'spam', pasticuan: 'investasi',
    jaminanprofit: 'investasi', sinyaltrading: 'investasi',
    grupvip: 'investasi', pornhub: 'pornografi',
    xvideos: 'pornografi', videodewasa: 'pornografi',
    antiislam: 'sara', antikristen: 'sara', anticina: 'sara'
  };

  /* Normalisasi: huruf kecil, leetspeak dasar (0→o 1→i 3→e 4→a 5→s
   * 7→t @→a $→s), semua selain huruf/angka menjadi spasi, spasi
   * berulang dirapikan. "j.u.a.l" → "j u a l", "pr0m0" → "promo". */
  function normalisasi(teks) {
    var peta = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's' };
    return String(teks == null ? '' : teks)
      .toLowerCase()
      .replace(/[013457@$]/g, function (c) { return peta[c]; })
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/ +/g, ' ')
      .trim();
  }

  /* Runtuhkan huruf berulang: "anjiiing" → "anjing", "promooo" → "promo".
   * Diterapkan ke teks DAN frasa daftar agar keduanya sebanding. */
  function kolapsHuruf(teks) {
    return teks.replace(/(.)\1+/g, '$1');
  }

  function tolak(kategori) {
    return { ok: false, alasan: ALASAN[kategori], kategori: kategori };
  }

  function adaEmail(teks) {
    return /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(teks);
  }

  function adaTautan(teks) {
    if (/(https?:\/\/|www\.)/i.test(teks)) return true;
    return /\b[a-z0-9][a-z0-9-]*\.(com|co\.id|id|net|org|io|xyz|online|site|shop|store|link|me|info|biz|top|click|live|app|dev|gg|tv)\b/i.test(teks);
  }

  function adaTelepon(teks) {
    var kandidat = teks.match(/\+?\d[\d\s.\-()]{6,}\d/g) || [];
    for (var i = 0; i < kandidat.length; i++) {
      var bersih = kandidat[i].replace(/[^\d+]/g, '');
      if (/^(\+?62|0)8\d{7,11}$/.test(bersih)) return true;
      if (/^0\d{9,12}$/.test(bersih)) return true;
      if (/^\+\d{11,15}$/.test(bersih)) return true;
    }
    return false;
  }

  /* Peta kata evasi lengkap: kata evasi khusus + semua kata tunggal
   * dari daftar kategori. Diurutkan dari yang terpanjang. */
  function petaEvasi() {
    var peta = {};
    Object.keys(KATA_EVASI).forEach(function (k) { peta[k] = KATA_EVASI[k]; });
    Object.keys(DAFTAR).forEach(function (kategori) {
      DAFTAR[kategori].forEach(function (frasa) {
        if (frasa.indexOf(' ') === -1 && !peta[frasa]) peta[frasa] = kategori;
      });
    });
    return peta;
  }
  var PETA_EVASI = petaEvasi();
  var KATA_EVASI_URUT = Object.keys(PETA_EVASI).sort(function (a, b) {
    return b.length - a.length;
  });

  /* Cek ejaan berjarak: rangkaian token satu huruf digabung, lalu
   * dicari kata terlarang di dalamnya. "j u a l b e l i" → "jualbeli". */
  function kategoriEjaanBerjarak(norm) {
    var token = norm.split(' ');
    var rangkaian = '';
    var hasil = null;
    function periksaRangkaian() {
      if (rangkaian.length < 3 || hasil) return;
      for (var i = 0; i < KATA_EVASI_URUT.length; i++) {
        var kata = KATA_EVASI_URUT[i];
        if (rangkaian.indexOf(kata) !== -1) { hasil = PETA_EVASI[kata]; return; }
      }
    }
    token.forEach(function (t) {
      if (t.length === 1) { rangkaian += t; }
      else { periksaRangkaian(); rangkaian = ''; }
    });
    periksaRangkaian();
    return hasil;
  }

  /* Cek leetspeak pada kata evasi: token asli mengandung angka/@/$
   * dan bentuk normalnya persis kata evasi. "ju4l" → ditolak,
   * "jual" wajar → lolos, "tahun 2026" → lolos. */
  function kategoriLeetspeak(teksAsli) {
    var token = String(teksAsli).toLowerCase().split(/[^a-z0-9@$]+/);
    for (var i = 0; i < token.length; i++) {
      if (/[0-9@$]/.test(token[i])) {
        var norm = normalisasi(token[i]);
        /* Buang angka sisa (yang tidak terpetakan leetspeak) agar
         * "b0kep88" dan "anjing123" tetap tertangkap. */
        var tanpaAngka = norm.replace(/[0-9]/g, '');
        if (PETA_EVASI[norm]) return PETA_EVASI[norm];
        if (PETA_EVASI[tanpaAngka]) return PETA_EVASI[tanpaAngka];
      }
    }
    return null;
  }

  function periksaKonten(teks) {
    var asli = String(teks == null ? '' : teks);
    if (!asli.trim()) return tolak('kosong');
    if (asli.length > 500) return tolak('terlalu_panjang');
    if (adaEmail(asli)) return tolak('email');
    if (adaTautan(asli)) return tolak('tautan');
    if (adaTelepon(asli)) return tolak('telepon');

    var norm = normalisasi(asli);
    var normKolaps = kolapsHuruf(norm);
    var normBerbatas = ' ' + norm + ' ';
    var kolapsBerbatas = ' ' + normKolaps + ' ';

    /* Investasi dicek sebelum promosi agar "join grup VIP" kena
     * kategori investasi, bukan promosi ("join grup"). */
    var kategoriUrutan = ['spam', 'sara', 'pornografi', 'kata_kasar', 'investasi', 'promosi'];
    for (var k = 0; k < kategoriUrutan.length; k++) {
      var kategori = kategoriUrutan[k];
      var daftar = DAFTAR[kategori];
      for (var i = 0; i < daftar.length; i++) {
        var frasa = daftar[i];
        if (normBerbatas.indexOf(' ' + frasa + ' ') !== -1) return tolak(kategori);
        if (kolapsBerbatas.indexOf(' ' + kolapsHuruf(frasa) + ' ') !== -1) return tolak(kategori);
      }
      for (var p = 0; p < POLA.length; p++) {
        if (POLA[p].kategori === kategori && POLA[p].regex.test(norm)) return tolak(kategori);
      }
    }

    var rapat = norm.replace(/ /g, '');
    var frasaRapat = Object.keys(FRASA_RAPAT);
    for (var r = 0; r < frasaRapat.length; r++) {
      if (rapat.indexOf(frasaRapat[r]) !== -1) return tolak(FRASA_RAPAT[frasaRapat[r]]);
    }

    var evasi = kategoriEjaanBerjarak(norm) || kategoriLeetspeak(asli);
    if (evasi) return tolak(evasi);

    return { ok: true, alasan: '', kategori: '' };
  }

  function periksaNamaSamaran(nama) {
    var asli = String(nama == null ? '' : nama).trim();
    if (asli.length < 2) {
      return { ok: false, alasan: 'Nama samaran minimal 2 karakter.', kategori: 'kosong' };
    }
    if (asli.length > 30) {
      return { ok: false, alasan: 'Nama samaran maksimal 30 karakter.', kategori: 'terlalu_panjang' };
    }
    var hasil = periksaKonten(asli);
    if (!hasil.ok) {
      return {
        ok: false,
        alasan: 'Nama samaran ditolak: ' + hasil.alasan.charAt(0).toLowerCase() + hasil.alasan.slice(1),
        kategori: hasil.kategori
      };
    }
    return { ok: true, alasan: '', kategori: '' };
  }

  var Moderasi = {
    periksaKonten: periksaKonten,
    periksaNamaSamaran: periksaNamaSamaran,
    normalisasi: normalisasi
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Moderasi;
  }
  global.Moderasi = Moderasi;
})(typeof window !== 'undefined' ? window : globalThis);
