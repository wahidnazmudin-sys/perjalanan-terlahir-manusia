/* Adapter backend Platform Perjalanan Terlahir Manusia.
   - Bila window.PERJALANAN_CONFIG {supabaseUrl, supabaseAnonKey} terisi (dari config.js):
     mode Supabase memakai supabase-js CDN, Auth Google + email OTP,
     tabel & RPC sesuai kontrak backend.
   - Bila kosong: mode demo localStorage (dijalankan app.js), adapter ini hanya melaporkan mode.
   Kontrak tabel: profiles, mission_days, pillar_steps, journal_entries, future_letters,
   focus_sessions, chat_messages, activity_status, reports.
   Kontrak RPC: kirim_pesan(p_isi, p_nama_samaran, p_jenis), laporkan(p_target_type, p_target_id),
   buat_surat(p_isi, p_hari). */
(function (global) {
  "use strict";
  var cfg = global.PERJALANAN_CONFIG || {};
  var terisi = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  var client = null;
  var user = null;

  function muatSdk() {
    return new Promise(function (resolve, reject) {
      if (global.supabase && global.supabase.createClient) return resolve();
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = resolve;
      s.onerror = function () { reject(new Error("Gagal memuat supabase-js dari CDN.")); };
      document.head.appendChild(s);
    });
  }

  var Backend = {
    mode: terisi ? "supabase" : "demo",
    user: null,

    init: function () {
      if (!terisi) return Promise.resolve({ mode: "demo", user: null });
      return muatSdk().then(function () {
        client = global.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        return client.auth.getSession();
      }).then(function (res) {
        user = (res.data && res.data.session && res.data.session.user) || null;
        Backend.user = user;
        client.auth.onAuthStateChange(function (_evt, session) {
          user = (session && session.user) || null;
          Backend.user = user;
          if (typeof Backend.onAuthChange === "function") Backend.onAuthChange(user);
        });
        return { mode: "supabase", user: user };
      });
    },
    onAuthChange: null,

    /* ---- Auth ---- */
    loginGoogle: function () {
      return client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: global.location.href.split("#")[0] }
      });
    },
    kirimOtpEmail: function (email) {
      return client.auth.signInWithOtp({
        email: email,
        options: { emailRedirectTo: global.location.href.split("#")[0] }
      });
    },
    verifikasiOtp: function (email, token) {
      return client.auth.verifyOtp({ email: email, token: token, type: "email" });
    },
    keluar: function () { return client.auth.signOut(); },

    /* ---- Profil & progres (RLS per pengguna di server) ---- */
    ambilProfil: function () {
      return client.from("profiles").select("*").eq("user_id", user.id).maybeSingle()
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    simpanProfil: function (p) {
      return client.from("profiles").upsert({
        user_id: user.id,
        nama_panggilan: p.nama || null,
        identitas: p.identitas || null,
        tahap: p.tahap || 1,
        fokus: p.fokus || null,
        tema: p.tema || "light",
        pengingat_jam: p.pengingat || null,
        kode_teman: p.kodeTeman || null
      }, { onConflict: "user_id" }).then(cek);
    },
    ambilMisi: function () {
      return client.from("mission_days").select("*").eq("user_id", user.id)
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    },
    simpanHariMisi: function (tanggal, siklus, hariKe, kebiasaan) {
      return client.from("mission_days").upsert({
        user_id: user.id, tanggal: tanggal, siklus: siklus,
        hari_ke: hariKe, kebiasaan: kebiasaan
      }, { onConflict: "user_id,tanggal" }).then(cek);
    },
    ambilPilar: function () {
      return client.from("pillar_steps").select("*").eq("user_id", user.id)
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    },
    simpanLangkahPilar: function (pilar, langkahId, selesai) {
      return client.from("pillar_steps").upsert({
        user_id: user.id, pilar: pilar, langkah_id: langkahId, selesai: !!selesai
      }, { onConflict: "user_id,pilar,langkah_id" }).then(cek);
    },
    ambilJurnal: function () {
      return client.from("journal_entries").select("*").eq("user_id", user.id)
        .order("tanggal", { ascending: false })
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    },
    simpanJurnal: function (tanggal, j) {
      return client.from("journal_entries").upsert({
        user_id: user.id, tanggal: tanggal,
        syukur: j.syukur || "", belajar: j.belajar || "", besok: j.besok || ""
      }, { onConflict: "user_id,tanggal" }).then(cek);
    },
    ambilSesiFokus: function () {
      return client.from("focus_sessions").select("*").eq("user_id", user.id)
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    },
    catatSesiFokus: function (tanggal, menit) {
      return client.from("focus_sessions")
        .insert({ user_id: user.id, tanggal: tanggal, menit: menit }).then(cek);
    },

    /* ---- Surat masa depan: tanggal buka dihitung server lewat RPC ---- */
    buatSurat: function (isi, hari) {
      return client.rpc("buat_surat", { p_isi: isi, p_hari: hari })
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    ambilSurat: function () {
      return client.from("surat_saya").select("*")
        .order("created_at", { ascending: false })
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    },

    /* ---- Komunitas: baca dari tabel (status='visible'), kirim/lapor lewat RPC ---- */
    ambilChat: function () {
      return client.from("chat_messages").select("id,user_id,nama_samaran,isi,status,created_at")
        .eq("status", "visible").order("created_at", { ascending: true }).limit(200)
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    },
    ambilStatus: function () {
      return client.from("activity_status").select("id,user_id,nama_samaran,isi,status,created_at")
        .eq("status", "visible").order("created_at", { ascending: false }).limit(100)
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    },
    kirimPesan: function (isi, namaSamaran, jenis) {
      return client.rpc("kirim_pesan", {
        p_isi: isi, p_nama_samaran: namaSamaran, p_jenis: jenis
      }).then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    laporkan: function (targetType, targetId) {
      return client.rpc("laporkan", {
        p_target_type: targetType, p_target_id: targetId
      }).then(function (r) { if (r.error) throw r.error; return r.data; });
    },

    /* ---- Teman seperjalanan berkode (ringkasan seizin RLS server) ---- */
    cariTeman: function (kode) {
      return client.rpc("cari_teman", { p_kode: kode })
        .then(function (r) {
          if (r.error) throw r.error;
          return (r.data && r.data.ok) ? r.data : null;
        });
    }
  };

  function cek(r) { if (r && r.error) throw r.error; return r; }

  global.PerjalananBackend = Backend;
})(typeof window !== "undefined" ? window : globalThis);
