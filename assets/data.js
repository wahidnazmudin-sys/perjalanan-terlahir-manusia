/* Data Platform Perjalanan Terlahir Manusia.
   Sumber: SISTEM-PERJALANAN-TERLAHIR-MANUSIA-v1.md + RISET-KURIKULUM-PERJALANAN-v1.md.
   Prinsip ditulis dengan kata sendiri + atribusi. Tanpa kutipan karangan. */
(function (global) {
  "use strict";

  var TAHAP = [
    {
      id: 1, nomor: "01", nama: "Lahir",
      fokus: "Fondasi diri: kebiasaan dasar dan mengenal diri.",
      penolong: "Pilih ini bila rutinitas harianmu belum teratur dan kamu ingin membangun fondasi dulu.",
      kriteria: ["Misi 30 Hari selesai minimal 70% hari (hari selesai = minimal 5 dari 7 kebiasaan).", "Jurnal terisi minimal 20 entri."],
      langkahKecil: ["Pilih satu identitas yang ingin dibangun, misalnya \u201csaya pembaca\u201d.", "Jalankan Misi 30 Hari dengan versi 2 menit untuk hari yang berat.", "Tulis jurnal 3 kolom sebelum tidur: syukur, belajar, besok."]
    },
    {
      id: 2, nomor: "02", nama: "Belajar",
      fokus: "Skill dan pengetahuan: membaca dan belajar terarah.",
      penolong: "Pilih ini bila fondasi harianmu sudah jalan dan kamu sedang menguasai satu skill.",
      kriteria: ["Satu skill dipelajari tuntas (checklist pilar selesai).", "Kebiasaan membaca minimal 5 kali seminggu selama 4 minggu."],
      langkahKecil: ["Tentukan satu skill utama untuk 90 hari ke depan.", "Jadwalkan blok fokus 25 menit tanpa gangguan, naik bertahap.", "Tulis ulang materi yang dipelajari dengan bahasamu sendiri."]
    },
    {
      id: 3, nomor: "03", nama: "Berkarya",
      fokus: "Menghasilkan karya dan penghasilan pertama.",
      penolong: "Pilih ini bila kamu sudah punya skill dan ingin mengubahnya jadi karya atau penghasilan.",
      kriteria: ["Satu karya atau produk selesai dan dipublikasikan.", "Keuangan pribadi mulai tercatat: budgeting jalan 2 bulan."],
      langkahKecil: ["Buat versi terkecil karyamu yang bisa dipakai atau dibeli orang minggu ini.", "Catat kritik pengguna sebagai bahan perbaikan.", "Catat arus kas dan tentukan angka \u201ccukup\u201d bulananmu."]
    },
    {
      id: 4, nomor: "04", nama: "Menginspirasi",
      fokus: "Berbagi dan memimpin lingkaran kecil.",
      penolong: "Pilih ini bila karyamu sudah jalan dan kamu ingin membantu orang lain berproses.",
      kriteria: ["Mengajak atau membimbing minimal 3 orang.", "Konten atau karya dibagikan rutin selama 8 minggu."],
      langkahKecil: ["Bentuk lingkaran kecil 3\u20135 orang yang saling mengecek progres.", "Mentori satu orang dengan langkah yang sudah kamu buktikan sendiri.", "Bagikan prosesmu secara rutin, bukan hanya hasil akhir."]
    },
    {
      id: 5, nomor: "05", nama: "Membangun Masa Depan",
      fokus: "Investasi, aset, dan warisan dampak.",
      penolong: "Pilih ini bila penghasilan dan kebiasaanmu stabil dan fokusmu jangka panjang.",
      kriteria: ["Dana darurat minimal 3 bulan pengeluaran.", "Investasi rutin minimal 6 bulan.", "Rencana masa depan tertulis."],
      langkahKecil: ["Naikkan tingkat tabungan sedikit demi sedikit.", "Pilih strategi investasi sederhana yang sanggup kamu jalani bertahun-tahun.", "Tulis rencana masa depan dan tinjau berkala tanpa panik."]
    }
  ];

  var KEBIASAAN = [
    { id: "bangun-pagi", nama: "Bangun Pagi", versi2menit: "Bangun dan buka jendela / cuci muka. Tidur cukup tetap syarat, bukan korban." },
    { id: "minum-air", nama: "Minum Air", versi2menit: "Minum satu gelas air setelah bangun." },
    { id: "olahraga", nama: "Olahraga", versi2menit: "Gerak 2 menit: jalan di tempat, peregangan, atau naik-turun tangga." },
    { id: "membaca", nama: "Membaca", versi2menit: "Buka buku dan baca satu halaman." },
    { id: "jurnal", nama: "Jurnal", versi2menit: "Tulis satu kalimat: hari ini aku bersyukur karena\u2026" },
    { id: "no-junk-food", nama: "No Junk Food", versi2menit: "Lewati satu camilan/minuman manis hari ini; ganti air putih atau buah." },
    { id: "meditasi", nama: "Meditasi", versi2menit: "Duduk tenang 2 menit, atur napas, atau berdoa dengan khusyuk." }
  ];

  var PILAR = [
    {
      id: "perencanaan", nama: "Perencanaan Masa Depan", ikon: "\u25ce",
      ringkas: "Arah yang jelas, dipecah jadi langkah mingguan yang bisa dijalankan.",
      sumber: "Terinspirasi prinsip Deep Work (Cal Newport) dan Atomic Habits (James Clear).",
      langkah: [
        { id: "tujuan-1-5-10", teks: "Tulis tujuan 1 tahun, 5 tahun, dan 10 tahun dengan kata-katamu sendiri." },
        { id: "target-kuartal", teks: "Pecah tujuan tahun ini menjadi target kuartal (3 bulan)." },
        { id: "satu-terpenting", teks: "Tentukan satu pekerjaan terpenting minggu ini." },
        { id: "blok-fokus", teks: "Jadwalkan blok fokus ritmis harian (mulai 25 menit tanpa gangguan)." },
        { id: "jadwal-mingguan", teks: "Susun jadwal mingguan yang realistis, termasuk waktu istirahat." },
        { id: "kurangi-dangkal", teks: "Kurangi tugas dangkal: batasi notifikasi dan pindah-pindah tugas." },
        { id: "tinjau-bulanan", teks: "Tinjau hasil tiap bulan: apa yang terbukti jalan, apa yang perlu diubah." }
      ]
    },
    {
      id: "investasi", nama: "Investasi", ikon: "\u25b3",
      ringkas: "Memahami perilaku dan risiko dulu, baru instrumen. Edukasi umum, bukan nasihat investasi personal.",
      sumber: "Terinspirasi prinsip The Psychology of Money (Morgan Housel). Rich Dad Poor Dad hanya dipakai sebagai lensa arus kas awal dengan label kritik di kurikulum.",
      catatan: "Keterangan: materi ini edukasi, bukan nasihat investasi. Tidak ada janji imbal hasil dan tidak ada rekomendasi instrumen. Keputusan investasi adalah tanggung jawabmu; bila perlu, konsultasikan ke penasihat berizin.",
      langkah: [
        { id: "pahami-risiko", teks: "Pahami risiko: nilai investasi bisa turun, dan perilaku panik adalah musuh utama." },
        { id: "perilaku-diri", teks: "Kenali perilakumu saat pasar turun: apa yang akan kamu lakukan, tulis sebelum mulai." },
        { id: "dana-darurat-dulu", teks: "Bangun dana darurat dulu sebelum berinvestasi." },
        { id: "pilih-instrumen", teks: "Pelajari pilihan instrumen (mis. reksa dana, saham, emas, aset digital) beserta risikonya masing-masing." },
        { id: "strategi-masuk-akal", teks: "Pilih strategi sederhana yang masuk akal dan sanggup kamu jalani bertahun-tahun." },
        { id: "mulai-rutin-kecil", teks: "Mulai rutin dari nominal kecil yang tidak mengganggu kebutuhan pokok." },
        { id: "tinjau-berkala", teks: "Tinjau berkala dengan kepala dingin; jangan mengganggu compounding tanpa alasan kuat." }
      ]
    },
    {
      id: "keuangan", nama: "Keuangan Pribadi", ikon: "\u25a4",
      ringkas: "Kekayaan adalah yang tidak terlihat: uang yang tidak dibelanjakan.",
      sumber: "Terinspirasi prinsip The Psychology of Money (Morgan Housel).",
      langkah: [
        { id: "catat-arus-kas", teks: "Catat arus kas: semua pemasukan dan pengeluaran selama satu bulan." },
        { id: "angka-cukup", teks: "Tentukan angka \u201ccukup\u201d bulananmu agar garis finis tidak terus bergeser." },
        { id: "budgeting", teks: "Buat budgeting sederhana dan jalankan minimal 2 bulan." },
        { id: "bayar-diri-dulu", teks: "Bayar diri sendiri dulu: sisihkan tabungan di awal, bukan dari sisa." },
        { id: "naikkan-tabungan", teks: "Naikkan tingkat tabungan bertahap, misalnya 1% tiap beberapa bulan." },
        { id: "bebas-hutang", teks: "Lunasi hutang konsumtif dan hindari hutang baru untuk gaya hidup." },
        { id: "dana-darurat", teks: "Bangun dana darurat bertahap menuju 3 bulan pengeluaran." },
        { id: "proteksi-dasar", teks: "Siapkan proteksi dasar sesuai kebutuhan dan kemampuanmu." }
      ]
    },
    {
      id: "komunitas", nama: "Komunitas", ikon: "\u25cb",
      ringkas: "Berproses sendirian itu berat. Lingkaran kecil yang saling menopang membuatmu bertahan.",
      sumber: "Terinspirasi konsep moai dalam Ikigai (H\u00e9ctor Garc\u00eda & Francesc Miralles).",
      langkah: [
        { id: "gabung-lingkaran", teks: "Gabung lingkaran: sapa komunitas di platform ini dengan baik." },
        { id: "lingkaran-kecil", teks: "Bentuk lingkaran kecil 3\u20135 orang (teman seperjalanan) yang saling mengecek progres." },
        { id: "diskusi-sharing", teks: "Ikut diskusi dan sharing prosesmu, bukan hanya hasil akhir." },
        { id: "event-challenge", teks: "Ikut tantangan mingguan bersama komunitas." },
        { id: "ajak-satu-teman", teks: "Ajak 1 teman memulai perjalanannya, lalu bertumbuh bersama." }
      ]
    }
  ];

  var BUKU = [
    {
      id: "atomic-habits", judul: "Atomic Habits", penulis: "James Clear", tahun: 2018,
      tahap: "01 Lahir (dan semua tahap)",
      ringkas: "Sistem harian mengalahkan target. Identitas dulu, hasil menyusul.",
      prinsip: [
        "Sistem mengalahkan target: arah ditentukan target, hasil ditentukan proses harian yang dijalankan.",
        "Identitas dulu: perubahan awet berangkat dari siapa yang ingin kita jadi; tiap pengulangan kecil adalah suara untuk identitas itu.",
        "Empat hukum kebiasaan: buat pemicunya jelas, buat menarik, buat mudah, buat memuaskan.",
        "Aturan 2 menit: perkecil kebiasaan sampai memulainya hampir tanpa usaha.",
        "Jangan bolong dua kali: sekali terlewat adalah kecelakaan, dua kali adalah awal pola baru. Tempelkan kebiasaan baru setelah kebiasaan lama (habit stacking)."
      ],
      catatanJujur: "Ilustrasi \u201c1% lebih baik tiap hari = 37 kali lipat setahun\u201d adalah hitungan matematis, bukan temuan penelitian. Dipakai sebagai gambaran arah, bukan janji angka.",
      praktik: "Di platform ini: identitas dipilih saat Mulai Perjalanan, tiap kebiasaan punya versi 2 menit, dan streak putus memicu ajakan pemulihan, bukan hukuman."
    },
    {
      id: "psychology-of-money", judul: "The Psychology of Money", penulis: "Morgan Housel", tahun: 2020,
      tahap: "03 Berkarya & 05 Membangun Masa Depan; pilar Investasi dan Keuangan Pribadi",
      ringkas: "Hasil keuangan lebih ditentukan perilaku daripada pengetahuan.",
      prinsip: [
        "Perilaku lebih menentukan daripada pengetahuan: sabar, tidak panik, dan konsisten mengalahkan hitungan yang rumit.",
        "Kekayaan adalah yang tidak terlihat: yang tampak dari orang lain adalah belanjanya, bukan kekayaannya.",
        "Tabungan adalah selisih penghasilan dan ego; tingkat menabung sepenuhnya dalam kendali sendiri.",
        "Tentukan kata \u201ccukup\u201d agar garis finis tidak terus bergeser mengikuti perbandingan sosial.",
        "Compounding digerakkan waktu dan bertahan di permainan; strategi yang masuk akal dan bisa dijalani mengalahkan strategi optimal yang ditinggalkan. Imbal hasil tertinggi uang adalah kendali atas waktu."
      ],
      catatanJujur: "Buku ini edukasi perilaku keuangan, bukan nasihat investasi personal dan tanpa janji imbal hasil.",
      praktik: "Di platform ini: checklist Keuangan Pribadi dan Investasi diturunkan dari prinsip ini, termasuk menentukan angka \u201ccukup\u201d dan menaikkan tingkat tabungan bertahap."
    },
    {
      id: "deep-work", judul: "Deep Work", penulis: "Cal Newport", tahun: 2016,
      tahap: "02 Belajar & 03 Berkarya; pilar Perencanaan Masa Depan",
      ringkas: "Fokus tanpa gangguan adalah keterampilan langka yang makin berharga.",
      prinsip: [
        "Pekerjaan kognitif berat dalam konsentrasi penuh menghasilkan keluaran yang sulit ditiru.",
        "Pindah tugas itu mahal: sisa perhatian (attention residue) tertinggal di tugas sebelumnya.",
        "Sibuk bukan berarti produktif; tanpa ukuran hasil, kesibukan yang terlihat jadi pengganti produktivitas.",
        "Fokus dibangun dengan ritual dan jadwal tetap, bukan tekad semata; alat digital dipilih selektif."
      ],
      catatanJujur: "Blok fokus panjang tidak cocok untuk semua jenis pekerjaan dan kondisi hidup; mulai dari 25 menit dan sesuaikan.",
      praktik: "Di platform ini: timer fokus 25/50/90 menit di Ruang Berproses dan blok fokus ritmis di checklist Perencanaan."
    },
    {
      id: "ikigai", judul: "Ikigai", penulis: "H\u00e9ctor Garc\u00eda & Francesc Miralles", tahun: 2016,
      tahap: "01 Lahir, 04 Menginspirasi, 05 Membangun Masa Depan; pilar Komunitas",
      ringkas: "Alasan untuk bangun pagi, dan komunitas sebagai pelindung.",
      prinsip: [
        "Ikigai digambarkan berada di persimpangan empat hal: yang dicintai, yang dikuasai, yang dibutuhkan dunia, dan yang bisa menghidupi.",
        "Aktivitas bermakna menyatu dengan hidup sampai usia lanjut, bukan dipisah sebagai hobi.",
        "Moai: lingkaran pertemanan kecil yang saling menopang seumur hidup, sama pentingnya dengan makan dan gerak.",
        "Gerak ringan sepanjang hari dan makan secukupnya (berhenti di sekitar 80% kenyang).",
        "Flow: tenggelam penuh dalam aktivitas yang menantang secukupnya adalah tanda ikigai sedang bekerja."
      ],
      catatanJujur: "Diagram empat lingkaran adalah penyederhanaan populer atas konsep Jepang yang lebih luas; buku ini pengantar yang menginspirasi, bukan bukti sebab-akibat umur panjang.",
      praktik: "Di platform ini: lingkaran kecil teman seperjalanan dan pilar Komunitas terinspirasi moai."
    },
    {
      id: "5am-club", judul: "The 5 AM Club", penulis: "Robin Sharma", tahun: 2018,
      tahap: "01 Lahir & 02 Belajar",
      ringkas: "Jam pertama yang terlindungi menentukan hari: gerak, refleksi, belajar.",
      prinsip: [
        "Menguasai jam pertama sebelum dunia menuntut apa-apa memberi keunggulan yang menumpuk.",
        "Formula 20/20/20: 20 menit gerak berkeringat, 20 menit refleksi, 20 menit belajar.",
        "Empat kekayaan batin dirawat bersama: pola pikir, emosi, fisik, dan rasa makna.",
        "Kebiasaan butuh waktu terpasang (model 66 hari dalam tiga fase); ketidaknyamanan awal adalah normal.",
        "Kerja intens dipasangkan pemulihan terjadwal agar tidak terbakar."
      ],
      catatanJujur: "Klaim kimia otak dalam buku adalah penyederhanaan motivasional. Yang didukung bukti adalah komponennya (olahraga pagi, refleksi, belajar) dan urutannya, bukan angka jam 5 yang sakral. Tidur cukup tidak boleh dikorbankan.",
      praktik: "Di platform ini: opsi Rutinitas Pagi 20/20/20 di Misi 30 Hari dengan skala 5/5/5 sampai 20/20/20."
    },
    {
      id: "rich-dad", judul: "Rich Dad Poor Dad", penulis: "Robert Kiyosaki", tahun: 1997,
      labelKritik: true,
      tahap: "02 Belajar (literasi uang dasar) \u2014 dipakai terbatas, dengan kritik",
      ringkas: "Lensa arus kas yang berguna, tetapi banyak klaimnya perlu dibaca kritis.",
      prinsip: [
        "Bedakan yang memasukkan dan mengeluarkan uang tiap bulan (lensa arus kas).",
        "Bangun sumber penghasilan di luar gaji secara bertahap.",
        "Bayar diri sendiri dulu: sisihkan untuk masa depan sebelum belanja."
      ],
      catatanJujur: "Kritik wajib dibaca: tokoh \u201cayah kaya\u201d tidak terverifikasi dan mengandung unsur fiksi pengajaran; definisi aset/liabilitasnya bukan standar akuntansi (rumah tinggal adalah aset, KPR-nya liabilitas); utang ditampilkan terlalu ringan risikonya; nasihat pajaknya berpusat pada aturan AS era 1990-an; rekam bisnis penulisnya dipersoalkan kritikus. Buku ini hanya pintu masuk lensa arus kas, selalu berdampingan dengan The Psychology of Money, dan tidak pernah menjadi dasar anjuran berutang atau membeli properti.",
      praktik: "Di platform ini: latihan lensa arus kas dengan catatan definisi akuntansi yang benar, dan checklist \u201cbayar diri sendiri dulu\u201d di pilar Keuangan Pribadi."
    }
  ];

  var TOKOH = [
    {
      id: "maudy-ayunda", nama: "Maudy Ayunda",
      julukan: "Belajar sebagai kebiasaan seumur hidup",
      tahap: "02 Belajar & 04 Menginspirasi",
      fakta: "Membaca sejak usia 3 tahun dan menjadikannya hobi tetap; S1 PPE Oxford (lulus 2016) dan gelar ganda MBA/MA Stanford (lulus 2021); menulis ulang materi dengan bahasa sendiri sebagai cara belajar; membagikan formula pagi 20/20/20 dari The 5 AM Club; mendirikan yayasan beasiswa dan mentoring.",
      prinsip: "Kesukaan membaca yang dibangun sejak dini mengalahkan paksaan; menulis ulang dengan kata sendiri mengunci pemahaman; belajar bahasa membuka akses informasi dan peluang.",
      catatanJujur: "Latar keluarga dan akses pendidikannya adalah modal awal yang tidak dimiliki semua orang; yang bisa ditiru adalah kebiasaan belajarnya, bukan membandingkan titik mulainya.",
      praktik: "Misi membaca harian + jurnal satu paragraf \u201ctulis ulang dengan bahasaku\u201d; setelah mahir, mentori satu orang."
    },
    {
      id: "bob-sadino", nama: "Bob Sadino (1933\u20132015)",
      julukan: "Berani mulai, belajar sambil jalan",
      tahap: "03 Berkarya",
      fakta: "Meninggalkan pekerjaan pegawai, sempat menjadi sopir mobil sewaan lalu kuli bangunan; mulai menjual telur ayam negeri dari pintu ke pintu bersama istri; belajar beternak secara otodidak; bisnisnya tumbuh menjadi Kemfood dan Kemchick. Ia menekankan pengalaman langsung dan keberanian bertindak tanpa menunggu rencana sempurna.",
      prinsip: "Mulai dari versi terkecil yang bisa dijual/dipakai orang, belajar dari kritik pelanggan, dan pandang kegagalan sebagai bagian proses belajar.",
      catatanJujur: "Ia berasal dari keluarga berkecukupan, mewarisi harta keluarga di usia muda, dan punya modal bahasa asing dari merantau. \u201cDari nol\u201d adalah nol usaha, bukan nol modal sosial; konteksnya jangan dihapus.",
      praktik: "Misi karya pertama versi terkecil minggu ini; catat kritik pelanggan; tinjau mingguan \u201capa yang kupelajari dari bertindak\u201d."
    },
    {
      id: "susi-pudjiastuti", nama: "Susi Pudjiastuti",
      julukan: "Mulai kecil, kuasai rantai nilai, melompat terukur",
      tahap: "03 Berkarya, 04 Menginspirasi, 05 Membangun Masa Depan",
      fakta: "Berhenti sekolah di kelas 2 SMA; mulai 1983 sebagai pengepul ikan di Pangandaran dengan modal Rp750.000 dari menjual perhiasan pribadi; mendirikan pabrik pengolahan ikan PT ASI Pudjiastuti Marine Product (1996); membeli pesawat untuk menjaga kesegaran distribusi yang tumbuh menjadi Susi Air (2004); Menteri Kelautan dan Perikanan 2014\u20132019.",
      prinsip: "Petakan rantai nilai pekerjaan/usahamu dan kuasai satu mata rantai dulu; reinvestasikan keuntungan ke kualitas; keputusan besar hanya setelah fondasi terbukti.",
      catatanJujur: "Keluarganya berkecukupan dan lompatan pesawat memakai pinjaman bank besar setelah bertahun-tahun membangun bisnis. Keberaniannya bertumpu pada fondasi usaha yang sudah jalan, bukan nekat tanpa perhitungan.",
      praktik: "Petakan rantai nilai usahamu; kuasai satu mata rantai; reinvestasi ke kualitas sebelum melompat."
    }
  ];

  var TANTANGAN = [
    { judul: "Tantangan Baca 10 Halaman", isi: "Baca minimal 10 halaman setiap hari minggu ini, lalu tulis ulang satu gagasan dengan bahasamu sendiri di jurnal." },
    { judul: "Tantangan Bangun Teratur", isi: "Bangun di jam yang sama 7 hari berturut-turut, dengan tidur cukup. Catat jam bangunmu tiap pagi." },
    { judul: "Tantangan Gerak Harian", isi: "Gerak minimal 15 menit setiap hari: jalan, peregangan, atau olahraga ringan. Versi 2 menit tetap dihitung di hari berat." },
    { judul: "Tantangan Jurnal 3 Kolom", isi: "Isi jurnal syukur/belajar/besok setiap malam selama 7 hari, cukup satu kalimat per kolom." },
    { judul: "Tantangan Catat Arus Kas", isi: "Catat semua pengeluaranmu minggu ini tanpa menghakimi. Di akhir minggu, tandai mana kebutuhan dan mana keinginan." },
    { judul: "Tantangan Fokus 25 Menit", isi: "Satu blok fokus 25 menit tanpa ponsel setiap hari untuk pekerjaan terpentingmu." },
    { judul: "Tantangan Sapa Komunitas", isi: "Sapa komunitas dengan baik dan bagikan satu proses kecil yang sedang kamu jalani minggu ini." },
    { judul: "Tantangan Tanpa Junk Food", isi: "Lewati junk food dan minuman manis selama 7 hari; ganti dengan air putih atau buah." }
  ];

  var IDENTITAS_CONTOH = [
    "Saya pembaca", "Saya orang yang sehat dan bugar", "Saya pembelajar seumur hidup",
    "Saya berkarya dan bermanfaat", "Saya disiplin mengatur uang", "Saya bangun pagi dan teratur"
  ];

  global.PerjalananData = {
    TAHAP: TAHAP, KEBIASAAN: KEBIASAAN, PILAR: PILAR,
    BUKU: BUKU, TOKOH: TOKOH, TANTANGAN: TANTANGAN,
    IDENTITAS_CONTOH: IDENTITAS_CONTOH
  };
})(typeof window !== "undefined" ? window : globalThis);
