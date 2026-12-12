/* Platform Perjalanan Terlahir Manusia — logika UI + store.
   Mode demo: localStorage, data terpisah per profil (kunci per user id).
   Mode Supabase: adapter di supabase-client.js (Auth Google + email OTP, tabel & RPC kontrak).
   Moderasi demo memakai window.Moderasi dari assets/moderasi.js (kontrak backend). */
(function () {
  "use strict";
  var D = window.PerjalananData;
  var Backend = window.PerjalananBackend;

  /* ---------- util ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function tglStr(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hariIni() { return tglStr(new Date()); }
  function tambahHari(str, n) {
    var p = str.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2] + n); return tglStr(d);
  }
  function selisihHari(a, b) {
    var pa = a.split("-"), pb = b.split("-");
    return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 864e5);
  }
  var NAMA_BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  function fmtTgl(str) {
    if (!str) return "—";
    var p = String(str).slice(0, 10).split("-");
    if (p.length !== 3) return String(str);
    return (+p[2]) + " " + NAMA_BULAN[+p[1] - 1] + " " + p[0];
  }
  function fmtWaktu(ts) {
    var d = new Date(ts);
    return fmtTgl(tglStr(d)) + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function fmtRupiah(n) { return "Rp" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function uid() { return "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function kodeAcak() {
    var abjad = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 6; i++) s += abjad[Math.floor(Math.random() * abjad.length)];
    return "TM-" + s;
  }
  function tampilPesan(id, teks, jenis) {
    var el = $(id); if (!el) return;
    el.textContent = teks || "";
    el.className = "pesan" + (teks ? " tampil " + (jenis || "sukses") : "");
  }

  /* ---------- store demo (localStorage per user id) ---------- */
  var K_DAFTAR = "perjalanan:daftarProfil", K_AKTIF = "perjalanan:profilAktif",
      K_KOMUNITAS = "perjalanan:komunitas", K_TEMA = "perjalanan:tema-v2";
  function kunciPengguna(id) { return "perjalanan:pengguna:" + id; }
  function bacaJSON(k, bawaan) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : bawaan; }
    catch (e) { return bawaan; }
  }
  function tulisJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function stateBaru() {
    return {
      profile: { nama: "", tahap: 1, fokus: "perencanaan", identitas: "", tema: "light",
                 pengingat: "", kodeTeman: kodeAcak(), namaSamaran: "", teman: [],
                 mulai: "", siklus: 1, siklusMulai: "", rutinitasSkala: "5/5/5" },
      misi: {}, pilar: {}, jurnal: {}, surat: [], fokusSesi: [],
      moderasi: { kirimLog: [], pelanggaran: 0, blokirSampai: 0 }
    };
  }

  var daftarProfil = bacaJSON(K_DAFTAR, []);
  var userId = localStorage.getItem(K_AKTIF) || "";
  if (!userId || !daftarProfil.some(function (p) { return p.id === userId; })) {
    userId = uid();
    daftarProfil.push({ id: userId, nama: "Profil lokal 1" });
    tulisJSON(K_DAFTAR, daftarProfil);
    localStorage.setItem(K_AKTIF, userId);
  }
  var state = bacaJSON(kunciPengguna(userId), null) || stateBaru();
  var komunitas = bacaJSON(K_KOMUNITAS, { pesan: [], status: [] });
  if (!komunitas.pesan) komunitas = { pesan: [], status: [] };

  function simpan() { tulisJSON(kunciPengguna(userId), state); }
  function simpanKomunitas() { tulisJSON(K_KOMUNITAS, komunitas); }
  function sudahMulai() { return !!(state.profile.nama && state.profile.mulai); }

  /* ---------- moderasi (kontrak: assets/moderasi.js) ---------- */
  function periksaKonten(teks) {
    if (window.Moderasi && typeof window.Moderasi.periksaKonten === "function") {
      return window.Moderasi.periksaKonten(teks);
    }
    /* Cadangan konservatif hanya bila moderasi.js belum terpasang. */
    var t = String(teks || "");
    if (/https?:\/\/|www\.|\b08\d{8,}\b|@/.test(t)) {
      return { ok: false, alasan: "Tautan, nomor kontak, dan alamat email tidak boleh dibagikan di komunitas.", kategori: "tautan" };
    }
    if (!t.trim()) return { ok: false, alasan: "Pesan kosong.", kategori: "kosong" };
    return { ok: true, alasan: null, kategori: null };
  }
  function periksaNamaSamaran(nama) {
    if (window.Moderasi && typeof window.Moderasi.periksaNamaSamaran === "function") {
      return window.Moderasi.periksaNamaSamaran(nama);
    }
    return periksaKonten(nama);
  }

  /* ---------- hitungan misi ---------- */
  function kunciMisi(siklus, hariKe) { return siklus + ":" + hariKe; }
  function dataHari(siklus, hariKe) {
    return state.misi[kunciMisi(siklus, hariKe)] || { tanggal: "", centang: [false,false,false,false,false,false,false] };
  }
  function jumlahCentang(centang) { return centang.filter(Boolean).length; }
  function hariSelesai(centang) { return jumlahCentang(centang) >= 5; }
  function tanggalHariKe(hariKe) {
    return state.profile.siklusMulai ? tambahHari(state.profile.siklusMulai, hariKe - 1) : "";
  }
  function hariKeHariIni() {
    if (!state.profile.siklusMulai) return 1;
    var n = selisihHari(state.profile.siklusMulai, hariIni()) + 1;
    return Math.max(1, Math.min(30, n));
  }
  function statistikSiklus() {
    var selesai = 0, totalCentang = 0, terisi = 0;
    for (var h = 1; h <= 30; h++) {
      var d = state.misi[kunciMisi(state.profile.siklus, h)];
      if (!d) continue;
      var j = jumlahCentang(d.centang);
      if (j > 0) terisi++;
      totalCentang += j;
      if (hariSelesai(d.centang)) selesai++;
    }
    return { selesai: selesai, terisi: terisi, totalCentang: totalCentang,
             persen: Math.round((totalCentang / (30 * 7)) * 100) };
  }
  function centangPerTanggal() {
    var peta = {};
    Object.keys(state.misi).forEach(function (k) {
      var d = state.misi[k];
      if (d.tanggal) peta[d.tanggal] = Math.max(peta[d.tanggal] || 0, jumlahCentang(d.centang));
    });
    return peta;
  }
  function streak() {
    var peta = centangPerTanggal(), n = 0, t = hariIni();
    if (!((peta[t] || 0) >= 5)) t = tambahHari(t, -1); /* hari ini belum selesai: hitung dari kemarin */
    while ((peta[t] || 0) >= 5) { n++; t = tambahHari(t, -1); }
    return n;
  }
  function persen7Hari() {
    var peta = centangPerTanggal(), total = 0;
    for (var i = 0; i < 7; i++) total += peta[tambahHari(hariIni(), -i)] || 0;
    return Math.round((total / (7 * 7)) * 100);
  }
  function langkahPilarBerikutnya() {
    var urutan = [state.profile.fokus].concat(D.PILAR.map(function (p) { return p.id; }));
    var terlihat = {};
    for (var i = 0; i < urutan.length; i++) {
      if (terlihat[urutan[i]]) continue; terlihat[urutan[i]] = true;
      var pilar = D.PILAR.filter(function (p) { return p.id === urutan[i]; })[0];
      if (!pilar) continue;
      var selesaiMap = state.pilar[pilar.id] || {};
      for (var j = 0; j < pilar.langkah.length; j++) {
        if (!selesaiMap[pilar.langkah[j].id]) return { pilar: pilar, langkah: pilar.langkah[j] };
      }
    }
    return null;
  }
  function langkahBerikutnya() {
    if (!sudahMulai()) return { teks: "Isi Mulai Perjalanan: nama panggilan, tahap, fokus pilar, dan identitas yang kamu bangun.", nav: "beranda", tombol: "Mulai Perjalanan" };
    var hariKe = hariKeHariIni();
    var d = dataHari(state.profile.siklus, hariKe);
    var idx = d.centang.indexOf(false);
    if (idx >= 0 && jumlahCentang(d.centang) < 5) {
      return { teks: "Hari ke-" + hariKe + " misi: selesaikan kebiasaan \u201c" + D.KEBIASAAN[idx].nama + "\u201d. Versi 2 menit: " + D.KEBIASAAN[idx].versi2menit, nav: "misi", tombol: "Buka Misi Hari Ini" };
    }
    var lp = langkahPilarBerikutnya();
    if (lp) return { teks: "Pilar " + lp.pilar.nama + ": " + lp.langkah.teks, nav: "pilar", tombol: "Buka Pilar" };
    if (!state.jurnal[hariIni()]) return { teks: "Tulis jurnal 3 kolom malam ini: syukur, belajar, besok.", nav: "ruang", tombol: "Tulis Jurnal" };
    return { teks: "Semua langkah inti hari ini beres. Sapa komunitas dan semangati satu teman seperjalanan.", nav: "komunitas", tombol: "Ke Komunitas" };
  }

  /* ---------- sinkronisasi Supabase (bila mode supabase & login) ---------- */
  function supaAktif() { return Backend && Backend.mode === "supabase" && !!Backend.user; }
  function abaikan(p) { if (p && p.catch) p.catch(function () {}); }
  function syncProfil() { if (supaAktif()) abaikan(Backend.simpanProfil(state.profile)); }
  function muatDariSupabase() {
    if (!supaAktif()) return;
    userId = Backend.user.id;
    state = bacaJSON(kunciPengguna(userId), null) || stateBaru();
    Promise.all([
      Backend.ambilProfil().catch(function () { return null; }),
      Backend.ambilMisi().catch(function () { return []; }),
      Backend.ambilPilar().catch(function () { return []; }),
      Backend.ambilJurnal().catch(function () { return []; }),
      Backend.ambilSurat().catch(function () { return []; }),
      Backend.ambilSesiFokus().catch(function () { return []; })
    ]).then(function (hasil) {
      var p = hasil[0];
      if (p) {
        state.profile.nama = p.nama_panggilan || state.profile.nama;
        state.profile.identitas = p.identitas || state.profile.identitas;
        state.profile.tahap = p.tahap || state.profile.tahap;
        state.profile.fokus = p.fokus || state.profile.fokus;
        state.profile.tema = p.tema || state.profile.tema;
        state.profile.pengingat = p.pengingat_jam || state.profile.pengingat;
        state.profile.kodeTeman = p.kode_teman || state.profile.kodeTeman;
        if (p.nama_panggilan && !state.profile.mulai) {
          state.profile.mulai = hariIni();
          if (!state.profile.siklusMulai) state.profile.siklusMulai = hariIni();
        }
      }
      hasil[1].forEach(function (m) {
        state.misi[kunciMisi(m.siklus, m.hari_ke)] = {
          tanggal: String(m.tanggal).slice(0, 10),
          centang: Array.isArray(m.kebiasaan) ? m.kebiasaan : []
        };
      });
      hasil[2].forEach(function (s) {
        state.pilar[s.pilar] = state.pilar[s.pilar] || {};
        state.pilar[s.pilar][s.langkah_id] = !!s.selesai;
      });
      hasil[3].forEach(function (j) {
        state.jurnal[String(j.tanggal).slice(0, 10)] = { syukur: j.syukur || "", belajar: j.belajar || "", besok: j.besok || "" };
      });
      state.surat = hasil[4].map(function (s) {
        return { id: s.id, isi: s.isi, bukaPada: s.buka_pada, created: s.created_at };
      });
      state.fokusSesi = hasil[5].map(function (s) {
        return { tanggal: String(s.tanggal).slice(0, 10), menit: s.menit };
      });
      simpan(); terapkanTema(); renderSemua(); muatKomunitasSupabase();
    });
  }
  var chatSupa = [], statusSupa = [];
  function muatKomunitasSupabase() {
    if (!supaAktif()) return;
    Backend.ambilChat().then(function (rows) { chatSupa = rows; renderKomunitas(); }).catch(function () {});
    Backend.ambilStatus().then(function (rows) { statusSupa = rows; renderKomunitas(); }).catch(function () {});
  }

  /* ---------- navigasi & tema ---------- */
  function pindahView(nama) {
    $$(".view").forEach(function (v) { v.classList.toggle("aktif", v.id === "view-" + nama); });
    $$("nav.utama button").forEach(function (b) { b.classList.toggle("aktif", b.dataset.nav === nama); });
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (nama === "komunitas") muatKomunitasSupabase();
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-nav]");
    if (t) { e.preventDefault();
      if (t.dataset.nav === "tentang") { pindahView("beranda"); setTimeout(function(){ document.querySelector("footer.utama").scrollIntoView({behavior:"smooth"}); },80); }
      else pindahView(t.dataset.nav); }
  });
  function terapkanTema() {
    /* v2: bawaan kunjungan pertama selalu terang. Gelap hanya bila pengguna
       menekan tombol mode gelap di v2 (kunci perjalanan:tema-v2); simpanan
       tema gelap versi lama (perjalanan:tema / profil lama) diabaikan. */
    try { localStorage.removeItem("perjalanan:tema"); } catch (e) {}
    var tema = "light";
    try { if (localStorage.getItem(K_TEMA) === "dark") tema = "dark"; } catch (e) {}
    state.profile.tema = tema;
    document.documentElement.setAttribute("data-theme", tema);
    $("#tombol-tema").innerHTML = '<svg class="ikon" aria-hidden="true"><use href="#i-' + (tema === "dark" ? "sun" : "moon") + '"/></svg>';
  }
  $("#tombol-tema").addEventListener("click", function () {
    state.profile.tema = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    localStorage.setItem(K_TEMA, state.profile.tema);
    simpan(); syncProfil(); terapkanTema();
  });
  var btnMenu = $("#tombol-menu");
  if (btnMenu) btnMenu.addEventListener("click", function () {
    var nav = document.querySelector("nav.utama"); var buka = nav.classList.toggle("buka");
    btnMenu.innerHTML = '<svg class="ikon" aria-hidden="true"><use href="#i-' + (buka ? "x" : "menu") + '"/></svg>';
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest("nav.utama button")) { document.querySelector("nav.utama").classList.remove("buka");
      if (btnMenu) btnMenu.innerHTML = '<svg class="ikon" aria-hidden="true"><use href="#i-menu"/></svg>'; }
  });
  var formNl = $("#form-newsletter");
  if (formNl) formNl.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("#input-newsletter").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $("#pesan-newsletter").textContent = "Tulis alamat email yang benar dulu ya."; return; }
    try { localStorage.setItem("perjalanan:newsletter", email); } catch (err) {}
    $("#pesan-newsletter").textContent = "Terima kasih! Emailmu tersimpan di perangkat ini; pengiriman newsletter aktif setelah layanan email disambungkan.";
    formNl.reset();
  });
  var th = $("#tahun-footer"); if (th) th.textContent = new Date().getFullYear();
  $("#btn-mulai-hero").addEventListener("click", function () {
    pindahView("beranda");
    setTimeout(function () { $("#seksi-mulai").scrollIntoView({ behavior: "smooth" }); }, 60);
  });

  /* ---------- form Mulai Perjalanan ---------- */
  function renderFormMulai() {
    $("#pilihan-tahap").innerHTML = D.TAHAP.map(function (t) {
      return '<label><input type="radio" name="tahap" value="' + t.id + '"' +
        (state.profile.tahap === t.id ? " checked" : "") + "><span><b>" + t.nomor + " " + esc(t.nama) +
        "</b> — " + esc(t.fokus) + '<span class="penolong">' + esc(t.penolong) + "</span></span></label>";
    }).join("");
    $("#input-fokus").innerHTML = D.PILAR.map(function (p) {
      return '<option value="' + p.id + '"' + (state.profile.fokus === p.id ? " selected" : "") + ">" + esc(p.nama) + "</option>";
    }).join("");
    $("#daftar-identitas").innerHTML = D.IDENTITAS_CONTOH.map(function (s) {
      return '<option value="' + esc(s) + '">';
    }).join("");
    if (document.activeElement !== $("#input-nama")) $("#input-nama").value = state.profile.nama || "";
    if (document.activeElement !== $("#input-identitas")) $("#input-identitas").value = state.profile.identitas || "";
  }
  $("#form-mulai").addEventListener("submit", function (e) {
    e.preventDefault();
    var nama = $("#input-nama").value.trim();
    var tahap = parseInt(($('input[name="tahap"]:checked') || {}).value || "1", 10);
    var fokus = $("#input-fokus").value;
    var identitas = $("#input-identitas").value.trim();
    if (!nama) { tampilPesan("#pesan-mulai", "Isi nama panggilanmu dulu ya.", "galat"); return; }
    if (!identitas) { tampilPesan("#pesan-mulai", "Pilih atau tulis identitas yang ingin kamu bangun, misalnya \u201cSaya pembaca\u201d.", "galat"); return; }
    state.profile.nama = nama; state.profile.tahap = tahap;
    state.profile.fokus = fokus; state.profile.identitas = identitas;
    if (!state.profile.mulai) state.profile.mulai = hariIni();
    if (!state.profile.siklusMulai) state.profile.siklusMulai = hariIni();
    if (!state.profile.namaSamaran) state.profile.namaSamaran = nama;
    var entri = daftarProfil.filter(function (p) { return p.id === userId; })[0];
    if (entri) { entri.nama = nama; tulisJSON(K_DAFTAR, daftarProfil); }
    simpan(); syncProfil();
    tampilPesan("#pesan-mulai", "Perjalananmu tersimpan, " + nama + ". Langkah berikutnya sudah menunggumu di dashboard.", "sukses");
    renderSemua();
  });

  /* ---------- dashboard ---------- */
  function renderDashboard() {
    var kotak = $("#dashboard-isi");
    if (!sudahMulai()) {
      kotak.innerHTML = '<div class="kosong"><b>Belum ada progres — dan itu jujur.</b><br>Isi formulir Mulai Perjalanan di bawah, lalu dashboard ini menampilkan tahap, streak, dan langkah berikutnya dari datamu sendiri.</div>';
      $("#dashboard-sapaan").textContent = "Mulai perjalananmu untuk melihat tahap, langkah berikutnya, dan progres misimu di sini. Semuanya mulai dari kosong — progresmu sendiri yang mengisinya.";
      return;
    }
    var tahap = D.TAHAP[state.profile.tahap - 1];
    var stat = statistikSiklus();
    var lp = langkahPilarBerikutnya();
    var berikut = langkahBerikutnya();
    $("#dashboard-sapaan").textContent = "Halo, " + state.profile.nama + ". Identitas yang kamu bangun: \u201c" + state.profile.identitas + "\u201d. Setiap centang adalah suara untuk identitas itu.";
    kotak.innerHTML =
      '<div class="stat-grid">' +
        '<div class="stat"><div class="angka">' + tahap.nomor + '</div><div class="label">Tahap: ' + esc(tahap.nama) + "</div></div>" +
        '<div class="stat"><div class="angka">Hari ' + hariKeHariIni() + '</div><div class="label">Misi 30 Hari, siklus ' + state.profile.siklus + " (" + stat.selesai + " hari selesai)</div></div>" +
        '<div class="stat"><div class="angka">' + streak() + ' hari</div><div class="label">Streak hari selesai (≥5 dari 7)</div></div>' +
        '<div class="stat"><div class="angka">' + persen7Hari() + '%</div><div class="label">Kebiasaan 7 hari terakhir</div></div>' +
      "</div>" +
      '<div class="langkah-berikutnya"><span class="chip">Satu Langkah Berikutnya</span><h3>' + esc(berikut.teks) + '</h3>' +
      '<button type="button" class="btn kecil" data-nav="' + berikut.nav + '">' + esc(berikut.tombol) + "</button></div>" +
      '<p class="catatan">' + (lp
        ? "Langkah pilar berikutnya — <b>" + esc(lp.pilar.nama) + "</b>: " + esc(lp.langkah.teks)
        : "Semua langkah pilar selesai. Kerja bagus — pertimbangkan naik tahap berdasarkan bukti di halaman Jalur.") + "</p>";
  }

  /* ---------- jalur & peta gunung ---------- */
  var tahapDipilih = null;
  function renderJalur() {
    if (!tahapDipilih) tahapDipilih = state.profile.tahap || 1;
    /* Peta gunung: 5 titik tahap; penanda dari progres nyata (tahap + misi siklus ini). */
    var titik = [[90,300],[300,238],[500,182],[700,126],[880,64]];
    var stat = statistikSiklus();
    var fraksi = sudahMulai() ? Math.min(1, ((state.profile.tahap - 1) + stat.selesai / 30) / 4) : 0;
    var seg = fraksi * 4, i0 = Math.min(3, Math.floor(seg)), f = seg - i0;
    var mx = titik[i0][0] + (titik[i0 + 1][0] - titik[i0][0]) * f;
    var my = titik[i0][1] + (titik[i0 + 1][1] - titik[i0][1]) * f;
    var jalurPath = titik.map(function (t, i) { return (i ? "L" : "M") + t[0] + " " + t[1]; }).join(" ");
    $("#peta-gunung").innerHTML =
      '<svg viewBox="0 0 1000 360" role="img" aria-label="Peta gunung perjalanan" style="width:100%;display:block">' +
      '<path d="M0 360 L260 150 L430 260 L620 90 L800 220 L1000 360 Z" fill="#2c5a3f" opacity=".9"/>' +
      '<path d="M620 90 L585 130 L620 118 L656 132 Z" fill="#faf6ec"/>' +
      '<path d="' + jalurPath + '" fill="none" stroke="#e8c877" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round"/>' +
      titik.map(function (t, i) {
        return '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="17" fill="' + (i + 1 === state.profile.tahap && sudahMulai() ? "#c99a3c" : "#faf6ec") + '" stroke="#14532d" stroke-width="3"/>' +
          '<text x="' + t[0] + '" y="' + (t[1] + 6) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="16" fill="#14532d">' + (i + 1) + "</text>" +
          '<text x="' + t[0] + '" y="' + (t[1] + 42) + '" text-anchor="middle" font-size="15" font-weight="bold" fill="#faf6ec">' + esc(D.TAHAP[i].nama) + "</text>";
      }).join("") +
      '<g><circle cx="' + mx + '" cy="' + (my - 34) + '" r="13" fill="#b3402e" stroke="#fff" stroke-width="3"/>' +
      '<text x="' + mx + '" y="' + (my - 58) + '" text-anchor="middle" font-size="15" font-weight="bold" fill="#b3402e">Kamu di sini</text></g></svg>' +
      '<p class="catatan" style="text-align:center;margin:.2rem 0">' + (sudahMulai()
        ? "Penanda bergerak dari tahapmu dan hari misi yang selesai (" + stat.selesai + " dari 30 hari siklus ini)."
        : "Penanda mulai di kaki gunung. Mulai perjalananmu untuk menggerakkannya.") + "</p>";

    $("#jalur-tahap").innerHTML = D.TAHAP.map(function (t) {
      return '<button type="button" class="tahap-kartu' + (sudahMulai() && t.id === state.profile.tahap ? " saya" : "") +
        (t.id === tahapDipilih ? " dipilih" : "") + '" data-tahap="' + t.id + '">' +
        '<span class="nomor">' + t.nomor + "</span><b>" + esc(t.nama) + "</b>" +
        '<span class="catatan">' + esc(t.fokus) + "</span>" +
        (sudahMulai() && t.id === state.profile.tahap ? '<br><span class="chip">Tahapmu sekarang</span>' : "") +
        "</button>";
    }).join("");
    $$("#jalur-tahap [data-tahap]").forEach(function (b) {
      b.addEventListener("click", function () { tahapDipilih = parseInt(b.dataset.tahap, 10); renderJalur(); });
    });
    var t = D.TAHAP[tahapDipilih - 1];
    $("#detail-tahap").innerHTML =
      '<div class="kartu"><span class="chip">Tahap ' + t.nomor + '</span><h3 class="serif" style="margin:.4rem 0">' + esc(t.nama) + "</h3>" +
      "<p><b>Fokus:</b> " + esc(t.fokus) + "</p>" +
      "<p><b>Kriteria siap naik tahap (bukti):</b></p><ul>" +
      t.kriteria.map(function (k) { return "<li>" + esc(k) + "</li>"; }).join("") + "</ul>" +
      "<p><b>Langkah kecil:</b></p><ul>" +
      t.langkahKecil.map(function (k) { return "<li>" + esc(k) + "</li>"; }).join("") + "</ul>" +
      (sudahMulai() && t.id !== state.profile.tahap
        ? '<button type="button" class="btn kecil sekunder" id="btn-pindah-tahap">Pindah ke tahap ini</button>' : "") +
      "</div>";
    var btn = $("#btn-pindah-tahap");
    if (btn) btn.addEventListener("click", function () {
      state.profile.tahap = t.id; simpan(); syncProfil(); renderSemua();
    });
  }

  /* ---------- misi 30 hari ---------- */
  var hariDipilih = null;
  function renderMisi() {
    var kotak = $("#misi-isi");
    if (!sudahMulai()) {
      kotak.innerHTML = '<div class="kosong"><b>Misimu belum dimulai.</b><br>Isi Mulai Perjalanan dulu di Beranda, lalu kalender 30 harimu muncul di sini mulai dari kosong.</div>';
      return;
    }
    if (!hariDipilih) hariDipilih = hariKeHariIni();
    var stat = statistikSiklus();
    var siklusSelesai = stat.selesai >= 21; /* ≥70% dari 30 hari */
    var kalender = "";
    for (var h = 1; h <= 30; h++) {
      var d = dataHari(state.profile.siklus, h);
      var j = jumlahCentang(d.centang);
      var kelas = "hari-sel" + (hariSelesai(d.centang) ? " selesai" : j > 0 ? " sebagian" : "") +
        (h === hariDipilih ? " dipilih" : "") + (h === hariKeHariIni() ? " hari-ini" : "");
      kalender += '<button type="button" class="' + kelas + '" data-hari="' + h + '"><span class="n">' + h +
        '</span><span class="c">' + j + "/7</span></button>";
    }
    var dPilih = dataHari(state.profile.siklus, hariDipilih);
    var kemarin = hariDipilih > 1 ? dataHari(state.profile.siklus, hariDipilih - 1) : null;
    var peringatanBolong = kemarin && !hariSelesai(kemarin.centang) && jumlahCentang(dPilih.centang) < 5
      ? '<p class="peringatan"><b>Jangan bolong dua kali.</b> Kemarin belum selesai — hari ini cukup versi 2 menit untuk kembali ke jalur. Sekali terlewat adalah kecelakaan; dua kali adalah awal pola baru.</p>' : "";
    kotak.innerHTML =
      '<div class="stat-grid">' +
        '<div class="stat"><div class="angka">' + stat.persen + '%</div><div class="label">Progres siklus ' + state.profile.siklus + " (semua centang)</div></div>" +
        '<div class="stat"><div class="angka">' + stat.selesai + '/30</div><div class="label">Hari selesai (≥5 dari 7)</div></div>' +
        '<div class="stat"><div class="angka">' + streak() + ' hari</div><div class="label">Streak saat ini</div></div>' +
        '<div class="stat"><div class="angka">Hari ' + hariKeHariIni() + '</div><div class="label">Posisi hari ini · mulai ' + fmtTgl(state.profile.siklusMulai) + "</div></div>" +
      "</div>" +
      '<div class="progress" style="margin:.9rem 0" aria-label="Progres misi"><div style="width:' + stat.persen + '%"></div></div>' +
      peringatanBolong +
      '<div class="kalender">' + kalender + "</div>" +
      '<div class="kartu"><h3 class="serif" style="margin-top:0">Hari ke-' + hariDipilih + " · " + fmtTgl(tanggalHariKe(hariDipilih)) +
      (hariDipilih === hariKeHariIni() ? ' <span class="chip">Hari ini</span>' : "") + "</h3>" +
      '<p class="catatan">Centang yang sudah kamu lakukan. Versi 2 menit tetap dihitung — memulai adalah bagian tersulit.</p>' +
      '<div class="kebiasaan-list">' +
      D.KEBIASAAN.map(function (k, i) {
        return '<label class="kebiasaan"><input type="checkbox" data-kebiasaan="' + i + '"' +
          (dPilih.centang[i] ? " checked" : "") + "><span><b>" + esc(k.nama) +
          '</b><span class="versi">Versi 2 menit: ' + esc(k.versi2menit) + "</span></span></label>";
      }).join("") + "</div>" +
      '<p><b>' + jumlahCentang(dPilih.centang) + "/7</b> kebiasaan hari ini" +
      (hariSelesai(dPilih.centang) ? " — hari ini <b>selesai</b>. Satu suara lagi untuk identitasmu." : " — butuh " + (5 - jumlahCentang(dPilih.centang)) + " lagi untuk hari selesai.") + "</p></div>" +

      '<div class="kartu" style="margin-top:1rem"><h3 class="serif" style="margin-top:0">Rutinitas Pagi 20/20/20</h3>' +
      '<p class="catatan">Formula The 5 AM Club (Robin Sharma): gerak berkeringat, refleksi, lalu belajar. Mulai dari skala kecil; tidur cukup tetap syarat. Jam bangun menyesuaikan hidupmu — yang penting jam pertama yang terlindungi.</p>' +
      '<div class="pilihan-skala" id="skala-rutinitas">' +
      ["5/5/5", "10/10/10", "20/20/20"].map(function (s) {
        return '<button type="button" data-skala="' + s + '"' + (state.profile.rutinitasSkala === s ? ' class="aktif"' : "") + ">" + s + " menit</button>";
      }).join("") + "</div>" +
      '<p id="rutinitas-ket"></p></div>' +

      '<div class="kartu" style="margin-top:1rem"><h3 class="serif" style="margin-top:0">Siklus Berikutnya &amp; Sertifikat</h3>' +
      (siklusSelesai
        ? '<p>Siklus ' + state.profile.siklus + " tuntas: " + stat.selesai + " dari 30 hari selesai (≥70%). Ini bukti nyatamu.</p>" +
          '<div class="baris-tombol" style="justify-content:flex-start"><button type="button" class="btn kecil" id="btn-sertifikat">Unduh Sertifikat 30 Hari (PNG)</button>' +
          '<button type="button" class="btn kecil sekunder" id="btn-siklus-baru">Mulai Siklus Berikutnya</button></div>'
        : '<p class="catatan">Sertifikat 30 hari terbuka bila minimal 21 dari 30 hari selesai (≥70%). Saat ini: ' + stat.selesai + " hari selesai. Terus berproses — jangan bolong dua kali.</p>" +
          '<div class="baris-tombol" style="justify-content:flex-start"><button type="button" class="btn kecil sekunder" id="btn-siklus-baru">Mulai Siklus Berikutnya (ulang dari hari 1)</button></div>') +
      "</div>";

    $$("#misi-isi [data-hari]").forEach(function (b) {
      b.addEventListener("click", function () { hariDipilih = parseInt(b.dataset.hari, 10); renderMisi(); });
    });
    $$("#misi-isi [data-kebiasaan]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var i = parseInt(cb.dataset.kebiasaan, 10);
        var kunci = kunciMisi(state.profile.siklus, hariDipilih);
        var d = state.misi[kunci] || { tanggal: tanggalHariKe(hariDipilih), centang: [false,false,false,false,false,false,false] };
        d.tanggal = tanggalHariKe(hariDipilih);
        d.centang[i] = cb.checked;
        state.misi[kunci] = d;
        simpan();
        if (supaAktif()) abaikan(Backend.simpanHariMisi(d.tanggal, state.profile.siklus, hariDipilih, d.centang));
        renderMisi(); renderDashboard(); renderHeatmap();
      });
    });
    function ketRutinitas() {
      var s = state.profile.rutinitasSkala.split("/")[0];
      $("#rutinitas-ket").innerHTML = "<b>" + s + " menit gerak</b> (jalan cepat / olahraga) → <b>" + s +
        " menit refleksi</b> (jurnal, meditasi, ibadah, merencanakan) → <b>" + s + " menit belajar</b> (membaca / skill).";
    }
    ketRutinitas();
    $$("#skala-rutinitas [data-skala]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.profile.rutinitasSkala = b.dataset.skala; simpan(); renderMisi();
      });
    });
    var btnSiklus = $("#btn-siklus-baru");
    if (btnSiklus) btnSiklus.addEventListener("click", function () {
      state.profile.siklus += 1;
      state.profile.siklusMulai = hariIni();
      hariDipilih = 1;
      simpan(); syncProfil(); renderSemua();
    });
    var btnSert = $("#btn-sertifikat");
    if (btnSert) btnSert.addEventListener("click", unduhSertifikat);
  }
  function unduhSertifikat() {
    var stat = statistikSiklus();
    var c = document.createElement("canvas"); c.width = 1200; c.height = 850;
    var x = c.getContext("2d");
    x.fillStyle = "#faf6ec"; x.fillRect(0, 0, 1200, 850);
    x.strokeStyle = "#14532d"; x.lineWidth = 10; x.strokeRect(40, 40, 1120, 770);
    x.strokeStyle = "#c99a3c"; x.lineWidth = 3; x.strokeRect(62, 62, 1076, 726);
    x.textAlign = "center"; x.fillStyle = "#14532d";
    x.font = "bold 44px Georgia,serif"; x.fillText("SERTIFIKAT MISI 30 HARI", 600, 190);
    x.font = "26px Georgia,serif"; x.fillStyle = "#5a6b60";
    x.fillText("Perjalanan Terlahir Manusia", 600, 240);
    x.fillStyle = "#22312a"; x.font = "30px Georgia,serif";
    x.fillText("Diberikan kepada", 600, 340);
    x.font = "bold 64px Georgia,serif"; x.fillStyle = "#14532d";
    x.fillText(state.profile.nama || "Pejuang Perjalanan", 600, 430);
    x.font = "27px Georgia,serif"; x.fillStyle = "#22312a";
    x.fillText("yang menyelesaikan " + stat.selesai + " dari 30 hari Misi 30 Hari (siklus " + state.profile.siklus + ")", 600, 510);
    x.fillText("dengan identitas: \u201c" + (state.profile.identitas || "") + "\u201d", 600, 560);
    x.font = "24px Georgia,serif"; x.fillStyle = "#5a6b60";
    x.fillText(fmtTgl(hariIni()) + " · Gratis total — semua fitur inti tanpa bayar", 600, 680);
    x.fillText("Sebuah karya tetap terlahir dari manusia.", 600, 730);
    var a = document.createElement("a");
    a.download = "sertifikat-30-hari-" + (state.profile.nama || "perjalanan").replace(/\s+/g, "-").toLowerCase() + ".png";
    a.href = c.toDataURL("image/png");
    a.click();
  }

  /* ---------- pilar ---------- */
  function renderPilar() {
    $("#pilar-isi").innerHTML = D.PILAR.map(function (p) {
      var selesaiMap = state.pilar[p.id] || {};
      var jml = p.langkah.filter(function (l) { return selesaiMap[l.id]; }).length;
      return '<div class="kartu"><span class="chip">Pilar</span>' +
        (state.profile.fokus === p.id && sudahMulai() ? '<span class="chip">Fokus utamamu</span>' : "") +
        '<h3 class="serif" style="margin:.4rem 0">' + esc(p.nama) + "</h3>" +
        "<p>" + esc(p.ringkas) + "</p>" +
        '<p class="catatan">' + esc(p.sumber) + "</p>" +
        (p.catatan ? '<p class="peringatan">' + esc(p.catatan) + "</p>" : "") +
        '<div class="progress"><div style="width:' + Math.round((jml / p.langkah.length) * 100) + '%"></div></div>' +
        '<p class="catatan">' + jml + " dari " + p.langkah.length + " langkah selesai</p>" +
        '<div class="checklist">' + p.langkah.map(function (l) {
          var s = !!selesaiMap[l.id];
          return '<label><input type="checkbox" data-pilar="' + p.id + '" data-langkah="' + l.id + '"' +
            (s ? " checked" : "") + '><span class="' + (s ? "selesai-teks" : "") + '">' + esc(l.teks) + "</span></label>";
        }).join("") + "</div></div>";
    }).join("");
    $$("#pilar-isi [data-pilar]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var pilar = cb.dataset.pilar, langkah = cb.dataset.langkah;
        state.pilar[pilar] = state.pilar[pilar] || {};
        state.pilar[pilar][langkah] = cb.checked;
        simpan();
        if (supaAktif()) abaikan(Backend.simpanLangkahPilar(pilar, langkah, cb.checked));
        renderPilar(); renderDashboard();
      });
    });
  }

  /* ---------- kurikulum ---------- */
  function renderKurikulum() {
    $("#buku-isi").innerHTML = D.BUKU.map(function (b) {
      return '<details class="buku"><summary><span class="judul-buku">' + esc(b.judul) + "</span> — " +
        esc(b.penulis) + " (" + b.tahun + ")" +
        (b.labelKritik ? ' <span class="chip kritik">Dibaca dengan kritik</span>' : "") +
        '<br><span class="catatan">' + esc(b.ringkas) + " Klik untuk detail.</span></summary>" +
        '<p><span class="chip">' + esc(b.tahap) + "</span></p>" +
        "<p><b>Prinsip inti (kata sendiri):</b></p><ul>" +
        b.prinsip.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
        '<p class="peringatan"><b>Catatan jujur:</b> ' + esc(b.catatanJujur) + "</p>" +
        "<p><b>Praktik di platform ini:</b> " + esc(b.praktik) + "</p></details>";
    }).join("");
    $("#tokoh-isi").innerHTML = D.TOKOH.map(function (t) {
      return '<div class="kartu"><span class="chip">' + esc(t.tahap) + '</span>' +
        '<h3 class="serif" style="margin:.4rem 0">' + esc(t.nama) + "</h3>" +
        '<p><b>' + esc(t.julukan) + "</b></p>" +
        "<p>" + esc(t.fakta) + "</p>" +
        "<p><b>Prinsip yang bisa ditiru:</b> " + esc(t.prinsip) + "</p>" +
        '<p class="peringatan"><b>Catatan jujur:</b> ' + esc(t.catatanJujur) + "</p>" +
        "<p><b>Praktik:</b> " + esc(t.praktik) + "</p></div>";
    }).join("");
  }

  /* ---------- ruang berproses ---------- */
  function renderHeatmap() {
    var peta = centangPerTanggal(), sel = "", aktif = 0;
    for (var i = 69; i >= 0; i--) {
      var t = tambahHari(hariIni(), -i), j = peta[t] || 0;
      if (j > 0) aktif++;
      var kelas = j >= 5 ? "t3" : j >= 3 ? "t2" : j >= 1 ? "t1" : "";
      sel += '<div class="sel ' + kelas + '" title="' + fmtTgl(t) + ": " + j + '/7 kebiasaan"></div>';
    }
    $("#heatmap").innerHTML = sel;
    $("#heatmap-ket").textContent = aktif
      ? aktif + " hari aktif dalam 70 hari terakhir, dari centang misimu sendiri."
      : "Belum ada centang. Heatmap ini mulai kosong dan terisi dari misimu.";
  }

  var timer = { menit: 25, sisa: 25 * 60, jalan: null };
  function gambarTimer() {
    $("#timer-angka").textContent = pad(Math.floor(timer.sisa / 60)) + ":" + pad(timer.sisa % 60);
    var total = state.fokusSesi.reduce(function (a, s) { return a + (s.menit || 0); }, 0);
    $("#timer-ket").textContent = state.fokusSesi.length
      ? state.fokusSesi.length + " sesi fokus tercatat, total " + total + " menit."
      : "Belum ada sesi fokus tercatat. Selesaikan satu blok untuk mencatatnya.";
  }
  $$("#timer-pilihan [data-menit]").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("#timer-pilihan [data-menit]").forEach(function (x) { x.classList.remove("aktif"); });
      b.classList.add("aktif");
      timer.menit = parseInt(b.dataset.menit, 10);
      timer.sisa = timer.menit * 60;
      clearInterval(timer.jalan); timer.jalan = null;
      gambarTimer();
    });
  });
  $("#timer-mulai").addEventListener("click", function () {
    if (timer.jalan) return;
    timer.jalan = setInterval(function () {
      timer.sisa--;
      if (timer.sisa <= 0) {
        clearInterval(timer.jalan); timer.jalan = null; timer.sisa = 0;
        state.fokusSesi.push({ tanggal: hariIni(), menit: timer.menit });
        simpan();
        if (supaAktif()) abaikan(Backend.catatSesiFokus(hariIni(), timer.menit));
        if (window.Notification && Notification.permission === "granted") {
          new Notification("Blok fokus selesai", { body: timer.menit + " menit fokus tercatat. Istirahat sejenak." });
        }
      }
      gambarTimer();
    }, 1000);
  });
  $("#timer-jeda").addEventListener("click", function () { clearInterval(timer.jalan); timer.jalan = null; });
  $("#timer-reset").addEventListener("click", function () {
    clearInterval(timer.jalan); timer.jalan = null; timer.sisa = timer.menit * 60; gambarTimer();
  });

  function renderJurnal() {
    var j = state.jurnal[hariIni()] || { syukur: "", belajar: "", besok: "" };
    if (document.activeElement !== $("#jurnal-syukur")) $("#jurnal-syukur").value = j.syukur;
    if (document.activeElement !== $("#jurnal-belajar")) $("#jurnal-belajar").value = j.belajar;
    if (document.activeElement !== $("#jurnal-besok")) $("#jurnal-besok").value = j.besok;
    var total = Object.keys(state.jurnal).filter(function (t) {
      var e = state.jurnal[t]; return e.syukur || e.belajar || e.besok;
    }).length;
    $("#jurnal-ket").textContent = total
      ? total + " entri jurnal tersimpan. Kriteria naik dari tahap Lahir: 20 entri."
      : "Belum ada entri jurnal. Satu kalimat per kolom sudah cukup untuk mulai.";
  }
  $("#jurnal-simpan").addEventListener("click", function () {
    var j = { syukur: $("#jurnal-syukur").value.trim(), belajar: $("#jurnal-belajar").value.trim(), besok: $("#jurnal-besok").value.trim() };
    if (!j.syukur && !j.belajar && !j.besok) { tampilPesan("#pesan-jurnal", "Isi minimal satu kolom dulu ya.", "galat"); return; }
    state.jurnal[hariIni()] = j; simpan();
    if (supaAktif()) abaikan(Backend.simpanJurnal(hariIni(), j));
    tampilPesan("#pesan-jurnal", "Jurnal hari ini tersimpan.", "sukses");
    renderJurnal(); renderDashboard();
  });

  function renderSurat() {
    var kotak = $("#surat-daftar");
    if (!state.surat.length) {
      kotak.innerHTML = '<div class="kosong" style="margin-top:.8rem">Belum ada surat. Tulis satu untuk dirimu 30 atau 90 hari lagi.</div>';
      return;
    }
    kotak.innerHTML = state.surat.map(function (s) {
      var buka = String(s.bukaPada || "").slice(0, 10);
      var terbuka = buka && hariIni() >= buka;
      return '<div class="surat-item"><b>' + (terbuka ? "Surat terbuka" : "Surat terkunci") + "</b>" +
        '<span class="catatan"> · ditulis ' + fmtTgl(String(s.created || "").slice(0, 10)) +
        " · dibuka " + fmtTgl(buka) + "</span>" +
        (terbuka ? "<p>" + esc(s.isi) + "</p>"
                 : '<p class="catatan">Isinya belum bisa dibaca sampai ' + fmtTgl(buka) + ". Bersabarlah untuk dirimu sendiri.</p>") +
        "</div>";
    }).join("");
  }
  $("#surat-kirim").addEventListener("click", function () {
    var isi = $("#surat-isi").value.trim();
    var hari = parseInt($("#surat-hari").value, 10);
    if (!isi) { tampilPesan("#pesan-surat", "Isi suratnya dulu ya.", "galat"); return; }
    if (supaAktif()) {
      Backend.buatSurat(isi, hari).then(function (r) {
        if (r && r.ok === false) { tampilPesan("#pesan-surat", r.alasan || "Surat ditolak server.", "galat"); return; }
        $("#surat-isi").value = "";
        tampilPesan("#pesan-surat", "Surat terkunci. Tanggal buka dihitung server: " + fmtTgl(String((r && r.buka_pada) || "").slice(0, 10)) + ".", "sukses");
        Backend.ambilSurat().then(function (rows) {
          state.surat = rows.map(function (s) { return { id: s.id, isi: s.isi, bukaPada: s.buka_pada, created: s.created_at }; });
          simpan(); renderSurat();
        }).catch(function () {});
      }).catch(function () { tampilPesan("#pesan-surat", "Gagal mengirim surat ke server. Coba lagi.", "galat"); });
      return;
    }
    var bukaPada = tambahHari(hariIni(), hari);
    state.surat.unshift({ id: uid(), isi: isi, bukaPada: bukaPada, created: hariIni() });
    simpan();
    $("#surat-isi").value = "";
    tampilPesan("#pesan-surat", "Surat terkunci sampai " + fmtTgl(bukaPada) + " (mode demo: tanggal dihitung lokal).", "sukses");
    renderSurat();
  });

  $("#comp-hitung").addEventListener("click", function () {
    var awal = Math.max(0, parseFloat($("#comp-awal").value) || 0);
    var bulanan = Math.max(0, parseFloat($("#comp-bulanan").value) || 0);
    var tahun = Math.min(50, Math.max(1, parseInt($("#comp-tahun").value, 10) || 1));
    var imbal = Math.min(50, Math.max(0, parseFloat($("#comp-imbal").value) || 0)) / 100;
    var r = Math.pow(1 + imbal, 1 / 12) - 1, saldo = awal;
    for (var i = 0; i < tahun * 12; i++) saldo = saldo * (1 + r) + bulanan;
    var setoran = awal + bulanan * tahun * 12;
    $("#comp-hasil").innerHTML = "<b>Simulasi edukasi — bukan janji imbal hasil.</b><br>Total setoranmu: " +
      fmtRupiah(setoran) + ". Dengan asumsi imbal hasil " + (imbal * 100) + "%/tahun yang tetap (di dunia nyata tidak pernah tetap), nilai ilustrasinya menjadi sekitar <b>" +
      fmtRupiah(saldo) + "</b> setelah " + tahun + " tahun. Pelajarannya dari The Psychology of Money: compounding digerakkan waktu dan bertahan, bukan tebakan pasar.";
  });

  function renderTantangan() {
    var sekarang = new Date();
    var awalTahun = new Date(sekarang.getFullYear(), 0, 1);
    var minggu = Math.floor((sekarang - awalTahun) / (7 * 864e5));
    var t = D.TANTANGAN[minggu % D.TANTANGAN.length];
    $("#tantangan-isi").innerHTML = "<p><span class=\"chip\">Minggu ini</span></p><h4 class=\"serif\" style=\"margin:.3rem 0\">" +
      esc(t.judul) + "</h4><p>" + esc(t.isi) + "</p>" +
      '<p class="catatan">Tantangan berganti tiap minggu. Bagikan prosesmu di Status Kegiatan komunitas.</p>';
  }

  function ringkasanPenggunaLokal(id) {
    var s = bacaJSON(kunciPengguna(id), null);
    if (!s || !s.profile || !s.profile.nama) return null;
    var selesai = 0;
    Object.keys(s.misi || {}).forEach(function (k) {
      var c = s.misi[k].centang || [];
      if (c.filter(Boolean).length >= 5) selesai++;
    });
    var tahap = D.TAHAP[(s.profile.tahap || 1) - 1];
    return { nama: s.profile.nama, tahap: tahap.nomor + " " + tahap.nama,
             identitas: s.profile.identitas || "", hariSelesai: selesai };
  }
  function renderTeman() {
    $("#kode-saya").textContent = state.profile.kodeTeman || "—";
    var kotak = $("#teman-daftar");
    if (!state.profile.teman.length) {
      kotak.innerHTML = '<p class="catatan">Belum ada teman seperjalanan. Minta kode temanmu dan tambahkan di atas.</p>';
      return;
    }
    kotak.innerHTML = state.profile.teman.map(function (kode) {
      var ringkas = null;
      daftarProfil.forEach(function (p) {
        if (p.id === userId) return;
        var s = bacaJSON(kunciPengguna(p.id), null);
        if (s && s.profile && s.profile.kodeTeman === kode) ringkas = ringkasanPenggunaLokal(p.id);
      });
      return '<div class="surat-item"><b>' + esc(kode) + "</b>" +
        (ringkas
          ? "<p>" + esc(ringkas.nama) + " · Tahap " + esc(ringkas.tahap) + " · " + ringkas.hariSelesai +
            " hari misi selesai" + (ringkas.identitas ? " · \u201c" + esc(ringkas.identitas) + "\u201d" : "") + "</p>"
          : '<p class="catatan">Ringkasan progres teman ini belum bisa ditampilkan di perangkat ini.</p>') +
        "</div>";
    }).join("");
  }
  $("#teman-tambah").addEventListener("click", function () {
    var kode = $("#teman-kode").value.trim().toUpperCase();
    if (!kode) { tampilPesan("#pesan-teman", "Masukkan kode temanmu dulu.", "galat"); return; }
    if (kode === state.profile.kodeTeman) { tampilPesan("#pesan-teman", "Itu kodemu sendiri.", "galat"); return; }
    if (state.profile.teman.indexOf(kode) >= 0) { tampilPesan("#pesan-teman", "Kode itu sudah ada di daftarmu.", "galat"); return; }
    function selesaiTambah(pesan) {
      state.profile.teman.push(kode); simpan(); syncProfil();
      $("#teman-kode").value = "";
      tampilPesan("#pesan-teman", pesan, "sukses");
      renderTeman();
    }
    if (supaAktif()) {
      Backend.cariTeman(kode).then(function (p) {
        if (!p) { tampilPesan("#pesan-teman", "Kode tidak ditemukan. Periksa lagi kode temanmu.", "galat"); return; }
        selesaiTambah("Teman seperjalanan ditambahkan: " + (p.nama_panggilan || kode) + ".");
      }).catch(function () { tampilPesan("#pesan-teman", "Gagal mencari kode di server. Coba lagi.", "galat"); });
      return;
    }
    var ketemu = daftarProfil.some(function (p) {
      if (p.id === userId) return false;
      var s = bacaJSON(kunciPengguna(p.id), null);
      return s && s.profile && s.profile.kodeTeman === kode;
    });
    if (!ketemu) {
      tampilPesan("#pesan-teman", "Kode tidak ditemukan di perangkat ini (mode demo). Di mode akun online, kode teman dicari di server.", "galat");
      return;
    }
    selesaiTambah("Teman seperjalanan ditambahkan. Saling semangati ya.");
  });

  function renderPengingat() {
    if (document.activeElement !== $("#pengingat-jam")) $("#pengingat-jam").value = state.profile.pengingat || "";
    var izin = window.Notification ? Notification.permission : "tidak didukung";
    $("#pengingat-ket").textContent = (state.profile.pengingat
      ? "Pengingat aktif pukul " + state.profile.pengingat + ". "
      : "Pengingat belum diatur. ") + "Status izin notifikasi: " + izin + ".";
  }
  $("#pengingat-simpan").addEventListener("click", function () {
    state.profile.pengingat = $("#pengingat-jam").value || "";
    simpan(); syncProfil();
    tampilPesan("#pesan-pengingat", state.profile.pengingat
      ? "Pengingat disimpan untuk pukul " + state.profile.pengingat + "."
      : "Pengingat dimatikan.", "sukses");
    renderPengingat();
  });
  $("#pengingat-izin").addEventListener("click", function () {
    if (!window.Notification) { tampilPesan("#pesan-pengingat", "Browser ini tidak mendukung notifikasi.", "galat"); return; }
    Notification.requestPermission().then(function (hasil) {
      tampilPesan("#pesan-pengingat", hasil === "granted"
        ? "Notifikasi diizinkan. Pengingat akan tampil pada jam yang kamu atur."
        : "Notifikasi belum diizinkan. Kamu tetap bisa memakai platform ini tanpa notifikasi.", hasil === "granted" ? "sukses" : "galat");
      renderPengingat();
    });
  });
  var pengingatTerakhir = "";
  setInterval(function () {
    var jam = state.profile.pengingat;
    if (!jam) return;
    var sekarang = new Date();
    var hhmm = pad(sekarang.getHours()) + ":" + pad(sekarang.getMinutes());
    if (hhmm === jam && pengingatTerakhir !== hariIni() + jam) {
      pengingatTerakhir = hariIni() + jam;
      if (window.Notification && Notification.permission === "granted") {
        new Notification("Waktunya berproses", { body: "Centang Misi 30 Hari dan tulis jurnalmu hari ini." });
      }
    }
  }, 30000);

  /* ---------- komunitas ---------- */
  function namaSamaranAktif() {
    return state.profile.namaSamaran || state.profile.nama || "Penjelajah";
  }
  function daftarKomunitas(jenis) {
    if (supaAktif()) {
      var rows = jenis === "chat" ? chatSupa : statusSupa;
      return rows.map(function (r) {
        return { id: r.id, userId: r.user_id, nama: r.nama_samaran, isi: r.isi,
                 ts: new Date(r.created_at).getTime(), tersembunyi: r.status !== "visible" };
      });
    }
    return (jenis === "chat" ? komunitas.pesan : komunitas.status)
      .filter(function (m) { return !m.tersembunyi; });
  }
  function renderDaftarKomunitas(jenis, idKotak, kosongTeks) {
    var daftar = daftarKomunitas(jenis);
    var kotak = $(idKotak);
    if (!daftar.length) {
      kotak.innerHTML = '<div class="kosong">' + kosongTeks + "</div>";
      return;
    }
    kotak.innerHTML = daftar.map(function (m) {
      var milikSendiri = m.userId === userId;
      return '<div class="pesan-item"><div class="kepala"><span class="nama">' + esc(m.nama) +
        (milikSendiri ? " (kamu)" : "") + "</span><span>" + fmtWaktu(m.ts) + "</span></div>" +
        "<div>" + esc(m.isi) + "</div>" +
        (milikSendiri ? "" : '<button type="button" class="btn-lapor" data-lapor="' + jenis + ":" + m.id + '">Laporkan</button>') +
        "</div>";
    }).join("");
    if (jenis === "chat") kotak.scrollTop = kotak.scrollHeight;
    $$("[data-lapor]", kotak).forEach(function (b) {
      b.addEventListener("click", function () {
        var bagian = b.dataset.lapor.split(":");
        laporkan(bagian[0], bagian.slice(1).join(":"));
      });
    });
  }
  function renderKomunitas() {
    if (document.activeElement !== $("#nama-samaran")) $("#nama-samaran").value = state.profile.namaSamaran || "";
    renderDaftarKomunitas("chat", "#chat-daftar", "Belum ada pesan. Jadilah yang pertama menyapa dengan baik.");
    renderDaftarKomunitas("status", "#status-daftar", "Belum ada status kegiatan. Bagikan proses kecilmu hari ini.");
  }
  $("#samaran-simpan").addEventListener("click", function () {
    var nama = $("#nama-samaran").value.trim();
    if (!nama) { tampilPesan("#pesan-samaran", "Nama samaran tidak boleh kosong.", "galat"); return; }
    var cek = periksaNamaSamaran(nama);
    if (!cek.ok) { tampilPesan("#pesan-samaran", cek.alasan || "Nama samaran tidak lolos moderasi.", "galat"); return; }
    state.profile.namaSamaran = nama; simpan();
    tampilPesan("#pesan-samaran", "Nama samaran disimpan: " + nama + ".", "sukses");
    renderKomunitas();
  });

  /* Moderasi demo: maks 5 pesan/menit, duplikat ditolak,
     3 pelanggaran = blokir kirim 24 jam (tersimpan di store demo). */
  function catatPelanggaran() {
    state.moderasi.pelanggaran = (state.moderasi.pelanggaran || 0) + 1;
    if (state.moderasi.pelanggaran >= 3) {
      state.moderasi.blokirSampai = Date.now() + 24 * 3600 * 1000;
      state.moderasi.pelanggaran = 0;
    }
    simpan();
  }
  function kirimKomunitas(jenis) {
    var input = jenis === "chat" ? $("#chat-input") : $("#status-input");
    var idPesan = jenis === "chat" ? "#pesan-chat" : "#pesan-status";
    var isi = input.value.trim();
    if (!isi) { tampilPesan(idPesan, "Tulis isinya dulu ya.", "galat"); return; }

    if (supaAktif()) {
      Backend.kirimPesan(isi, namaSamaranAktif(), jenis).then(function (r) {
        if (r && r.ok === false) {
          tampilPesan(idPesan, r.alasan || "Pesan ditolak moderasi server.", "galat");
          return;
        }
        input.value = "";
        tampilPesan(idPesan, jenis === "chat" ? "Pesan terkirim." : "Status kegiatan dibagikan.", "sukses");
        muatKomunitasSupabase();
      }).catch(function () { tampilPesan(idPesan, "Gagal mengirim ke server. Coba lagi.", "galat"); });
      return;
    }

    var sekarang = Date.now();
    if (state.moderasi.blokirSampai && sekarang < state.moderasi.blokirSampai) {
      tampilPesan(idPesan, "Kamu sedang diblokir mengirim sampai " + fmtWaktu(state.moderasi.blokirSampai) +
        " karena 3 pelanggaran moderasi. Gunakan waktu ini untuk membaca Aturan Komunitas.", "galat");
      return;
    }
    state.moderasi.kirimLog = (state.moderasi.kirimLog || []).filter(function (ts) { return sekarang - ts < 60000; });
    if (state.moderasi.kirimLog.length >= 5) {
      tampilPesan(idPesan, "Terlalu cepat: maksimal 5 pesan per menit. Tunggu sebentar ya.", "galat");
      return;
    }
    var cekNama = periksaNamaSamaran(namaSamaranAktif());
    if (!cekNama.ok) {
      tampilPesan(idPesan, "Nama samaranmu tidak lolos moderasi: " + (cekNama.alasan || "") + " Ganti nama samaranmu dulu.", "galat");
      return;
    }
    var daftar = jenis === "chat" ? komunitas.pesan : komunitas.status;
    var duplikat = daftar.some(function (m) {
      return m.userId === userId && !m.tersembunyi &&
        m.isi.trim().toLowerCase() === isi.toLowerCase() && sekarang - m.ts < 10 * 60000;
    });
    if (duplikat) {
      tampilPesan(idPesan, "Pesan yang sama baru saja kamu kirim. Duplikat ditolak agar ruang tetap bersih.", "galat");
      return;
    }
    var cek = periksaKonten(isi);
    if (!cek.ok) {
      catatPelanggaran();
      tampilPesan(idPesan, (cek.alasan || "Pesan tidak lolos moderasi.") +
        (state.moderasi.blokirSampai > sekarang
          ? " Ini pelanggaran ketiga: kamu diblokir mengirim 24 jam."
          : " Pelanggaran tercatat (" + state.moderasi.pelanggaran + " dari 3)."), "galat");
      return;
    }
    daftar.push({ id: uid(), userId: userId, nama: namaSamaranAktif(), isi: isi,
                  ts: sekarang, tersembunyi: false, laporan: [] });
    state.moderasi.kirimLog.push(sekarang);
    simpan(); simpanKomunitas();
    input.value = "";
    tampilPesan(idPesan, jenis === "chat" ? "Pesan terkirim." : "Status kegiatan dibagikan.", "sukses");
    renderKomunitas();
  }
  $("#chat-kirim").addEventListener("click", function () { kirimKomunitas("chat"); });
  $("#status-kirim").addEventListener("click", function () { kirimKomunitas("status"); });
  ["#chat-input", "#status-input"].forEach(function (id) {
    $(id).addEventListener("keydown", function (e) {
      if (e.key === "Enter") kirimKomunitas(id === "#chat-input" ? "chat" : "status");
    });
  });

  /* Laporan demo: konten sendiri ditolak; 3 laporan berbeda menyembunyikan. */
  function laporkan(jenis, id) {
    var idPesan = jenis === "chat" ? "#pesan-chat" : "#pesan-status";
    if (supaAktif()) {
      Backend.laporkan(jenis === "chat" ? "chat_messages" : "activity_status", id).then(function (r) {
        if (r && r.ok === false) {
          tampilPesan(idPesan, r.alasan || "Laporan ditolak server.", "galat");
          return;
        }
        tampilPesan(idPesan, "Terima kasih, laporanmu diterima dan akan ditinjau moderasi.", "sukses");
        muatKomunitasSupabase();
      }).catch(function () { tampilPesan(idPesan, "Gagal mengirim laporan. Coba lagi.", "galat"); });
      return;
    }
    var daftar = jenis === "chat" ? komunitas.pesan : komunitas.status;
    var target = daftar.filter(function (m) { return m.id === id; })[0];
    if (!target) return;
    if (target.userId === userId) {
      tampilPesan(idPesan, "Kamu tidak bisa melaporkan kontenmu sendiri.", "galat");
      return;
    }
    target.laporan = target.laporan || [];
    if (target.laporan.indexOf(userId) >= 0) {
      tampilPesan(idPesan, "Kamu sudah melaporkan konten ini.", "galat");
      return;
    }
    target.laporan.push(userId);
    if (target.laporan.length >= 3) target.tersembunyi = true;
    simpanKomunitas();
    tampilPesan(idPesan, target.tersembunyi
      ? "Konten disembunyikan setelah 3 laporan berbeda. Terima kasih menjaga ruang ini."
      : "Terima kasih, laporanmu tercatat (" + target.laporan.length + " dari 3 untuk menyembunyikan).", "sukses");
    renderKomunitas();
  }

  /* ---------- akun ---------- */
  function renderAkun() {
    var kotak = $("#akun-isi");
    if (Backend && Backend.mode === "supabase") {
      if (Backend.user) {
        kotak.innerHTML = '<div class="kartu"><h3 class="serif">Kamu masuk sebagai</h3>' +
          "<p><b>" + esc(Backend.user.email || state.profile.nama || "Pengguna") + "</b></p>" +
          '<p class="catatan">Progresmu tersimpan di akunmu dan terisolasi dari pengguna lain (Row Level Security di server). Nama samaran komunitas tetap anonim bagi pengguna lain.</p>' +
          '<div class="baris-tombol" style="justify-content:flex-start"><button type="button" class="btn kecil sekunder" id="btn-keluar">Keluar</button></div></div>';
        $("#btn-keluar").addEventListener("click", function () {
          Backend.keluar().then(function () { location.reload(); });
        });
      } else {
        kotak.innerHTML = '<div class="kartu"><h3 class="serif">Masuk untuk menyimpan progresmu</h3>' +
          '<p class="catatan">Gratis total — semua fitur inti tanpa bayar. Masuk dengan Google atau kode OTP email agar progresmu tersimpan dan bisa dibuka di perangkat lain.</p>' +
          '<div class="pesan" id="pesan-akun" role="status"></div>' +
          '<div class="baris-tombol" style="justify-content:flex-start"><button type="button" class="btn" id="btn-google">Masuk dengan Google</button></div>' +
          '<label for="akun-email">Atau masuk dengan email (kode OTP)</label>' +
          '<div class="kirim-baris"><input id="akun-email" type="email" placeholder="nama@email.com" autocomplete="email">' +
          '<button type="button" class="btn kecil" id="btn-otp">Kirim Kode OTP</button></div>' +
          '<label for="akun-token">Kode OTP dari email</label>' +
          '<div class="kirim-baris"><input id="akun-token" inputmode="numeric" maxlength="10" placeholder="6 digit kode">' +
          '<button type="button" class="btn kecil sekunder" id="btn-verifikasi">Verifikasi &amp; Masuk</button></div></div>';
        $("#btn-google").addEventListener("click", function () {
          Backend.loginGoogle().catch(function () {
            tampilPesan("#pesan-akun", "Login Google gagal dimulai. Coba lagi.", "galat");
          });
        });
        $("#btn-otp").addEventListener("click", function () {
          var email = $("#akun-email").value.trim();
          if (!email) { tampilPesan("#pesan-akun", "Isi alamat emailmu dulu.", "galat"); return; }
          Backend.kirimOtpEmail(email).then(function (r) {
            if (r && r.error) throw r.error;
            tampilPesan("#pesan-akun", "Kode OTP dikirim ke " + email + ". Periksa kotak masukmu.", "sukses");
          }).catch(function () { tampilPesan("#pesan-akun", "Gagal mengirim kode OTP. Periksa alamat emailmu.", "galat"); });
        });
        $("#btn-verifikasi").addEventListener("click", function () {
          var email = $("#akun-email").value.trim(), token = $("#akun-token").value.trim();
          if (!email || !token) { tampilPesan("#pesan-akun", "Isi email dan kode OTP-nya.", "galat"); return; }
          Backend.verifikasiOtp(email, token).then(function (r) {
            if (r && r.error) throw r.error;
            tampilPesan("#pesan-akun", "Berhasil masuk. Selamat berproses!", "sukses");
          }).catch(function () { tampilPesan("#pesan-akun", "Kode OTP tidak cocok atau kedaluwarsa. Minta kode baru.", "galat"); });
        });
      }
      return;
    }
    /* Mode demo: profil lokal, data per profil terpisah. */
    kotak.innerHTML = '<div class="kartu"><h3 class="serif">Mode Demo — Profil Lokal</h3>' +
      '<p class="catatan">Kamu sedang memakai mode demo: semua data tersimpan lokal di perangkat ini, terpisah per profil. ' +
      "Buat profil lokal lain untuk menguji isolasi data, atau ganti profil untuk melihat progres masing-masing. " +
      "Saat backend online terhubung, halaman ini berubah menjadi login Google + email OTP.</p>" +
      '<div class="pesan" id="pesan-akun" role="status"></div>' +
      "<p>Profil aktif: <b>" + esc(state.profile.nama || (daftarProfil.filter(function (p) { return p.id === userId; })[0] || {}).nama || "Profil lokal") + "</b>" +
      (sudahMulai() ? " · Tahap " + D.TAHAP[state.profile.tahap - 1].nomor + " " + esc(D.TAHAP[state.profile.tahap - 1].nama) : " · belum mulai perjalanan") + "</p>" +
      '<label for="akun-profil">Ganti profil lokal</label>' +
      '<div class="kirim-baris"><select id="akun-profil">' +
      daftarProfil.map(function (p) {
        var s = bacaJSON(kunciPengguna(p.id), null);
        var nama = (s && s.profile && s.profile.nama) || p.nama;
        return '<option value="' + p.id + '"' + (p.id === userId ? " selected" : "") + ">" + esc(nama) + "</option>";
      }).join("") + '</select><button type="button" class="btn kecil" id="btn-ganti-profil">Pakai Profil Ini</button></div>' +
      '<div class="baris-tombol" style="justify-content:flex-start"><button type="button" class="btn kecil sekunder" id="btn-profil-baru">Buat Profil Lokal Baru</button></div>' +
      '<p class="catatan">Kode teman profil aktif: <b>' + esc(state.profile.kodeTeman || "—") + "</b></p></div>";
    $("#btn-ganti-profil").addEventListener("click", function () {
      var id = $("#akun-profil").value;
      if (id === userId) { tampilPesan("#pesan-akun", "Profil itu sudah aktif.", "galat"); return; }
      simpan();
      userId = id;
      localStorage.setItem(K_AKTIF, userId);
      state = bacaJSON(kunciPengguna(userId), null) || stateBaru();
      hariDipilih = null; tahapDipilih = null;
      terapkanTema(); renderSemua();
      tampilPesan("#pesan-akun", "Profil diganti. Data yang tampil sekarang milik profil ini saja.", "sukses");
    });
    $("#btn-profil-baru").addEventListener("click", function () {
      simpan();
      var id = uid();
      daftarProfil.push({ id: id, nama: "Profil lokal " + (daftarProfil.length + 1) });
      tulisJSON(K_DAFTAR, daftarProfil);
      userId = id;
      localStorage.setItem(K_AKTIF, userId);
      state = stateBaru();
      simpan();
      hariDipilih = null; tahapDipilih = null;
      terapkanTema(); renderSemua(); pindahView("beranda");
    });
  }

  /* ---------- render semua & init ---------- */

  /* ---------- ringkasan beranda gaya studio ---------- */
  function renderRingkasBeranda() {
    var kotak = $("#progres-ringkas");
    if (kotak) {
      var daftarCentang = Object.keys(state.misi || {}).map(function (k) { var d = state.misi[k] || {}; return (d.centang || d || []).filter(Boolean).length; });
      var hari = daftarCentang.filter(function (n) { return n >= 5; }).length;
      var centang = daftarCentang.reduce(function (a, n) { return a + n; }, 0);
      kotak.innerHTML = sudahMulai()
        ? '<p class="serif" style="font-size:30px;margin:.4rem 0">Hari ke-' + Math.min(hari + 1, 30) + ' / 30</p>' +
          '<div class="bar-progres"><span style="width:' + Math.round(hari / 30 * 100) + '%"></span></div>' +
          '<p class="subjudul" style="margin-top:.7rem"><svg class="ikon ikon-kecil" aria-hidden="true"><use href="#i-flame"/></svg> ' + hari + ' hari selesai · ' + centang + ' centang terkumpul</p>'
        : '<p class="subjudul">Belum dimulai — progresmu mulai dari kosong, dan itu jujur. Centang pertamamu yang mengisinya.</p>';
    }
    $$("[data-pilar-progres]").forEach(function (el) {
      var p = D.PILAR.filter(function (x) { return x.id === el.dataset.pilarProgres; })[0];
      if (!p) return;
      var selesai = (p.langkah || []).filter(function (l) { return state.pilar && state.pilar[p.id] && state.pilar[p.id][l.id]; }).length;
      el.textContent = selesai + "/" + (p.langkah || []).length + " langkah selesai";
    });
  }
  function renderSemua() { renderRingkasBeranda();
    renderFormMulai();
    renderDashboard();
    renderJalur();
    renderMisi();
    renderPilar();
    renderKurikulum();
    renderHeatmap();
    gambarTimer();
    renderJurnal();
    renderSurat();
    renderTantangan();
    renderTeman();
    renderPengingat();
    renderKomunitas();
    renderAkun();
  }

  terapkanTema();
  renderSemua();

  if (Backend) {
    Backend.onAuthChange = function () { muatDariSupabase(); renderAkun(); };
    Backend.init().then(function (hasil) {
      if (hasil.mode === "supabase" && hasil.user) muatDariSupabase();
      renderAkun();
    }).catch(function () { renderAkun(); });
  }

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
})();
