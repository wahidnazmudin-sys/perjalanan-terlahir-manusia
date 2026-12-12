-- =====================================================================
-- Platform Perjalanan Terlahir Manusia — migrasi awal Supabase
-- =====================================================================
-- Cara pakai: tempel SELURUH isi file ini di Supabase Dashboard →
-- SQL Editor → Run. Aman ditempel ulang (tabel/policy/fungsi dibuat
-- dengan pola "if not exists" / "create or replace").
--
-- File ini TIDAK mengandung kunci/secret apa pun. Kunci project
-- (URL + anon key) hanya diisi di environment hosting, tidak di sini.
--
-- Ringkasan keamanan:
-- * RLS aktif di semua tabel. Data pribadi hanya bisa diakses pemilik
--   (auth.uid() = user_id).
-- * Chat & status: klien hanya boleh MEMBACA pesan berstatus 'visible'.
--   Insert/update/delete langsung DITOLAK (tidak ada policy-nya);
--   pengiriman hanya lewat RPC kirim_pesan (SECURITY DEFINER) yang
--   menjalankan filter moderasi, batas 5 pesan/menit, anti-duplikat,
--   dan blokir 24 jam setelah 3 pelanggaran filter.
-- * Laporan hanya lewat RPC laporkan; 3 pelapor berbeda menyembunyikan
--   konten. Laporan atas konten sendiri ditolak server.
-- * Surat masa depan: tanggal buka dihitung SERVER lewat RPC
--   buat_surat (30/90 hari). Isi surat tidak bisa dibaca sebelum
--   tanggal buka: policy select tabel hanya mengembalikan baris yang
--   sudah jatuh tempo, view surat_saya mengembalikan isi = NULL selama
--   terkunci, dan RPC baca_surat menolak sebelum waktunya. Insert
--   langsung ke tabel ditolak agar klien tidak bisa mengatur sendiri
--   tanggal bukanya; update juga ditolak agar tanggal tidak digeser.
-- * Tabel reports & violations tidak bisa diakses klien sama sekali.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tabel
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  nama_panggilan text check (char_length(coalesce(nama_panggilan, '')) <= 40),
  identitas      text check (char_length(coalesce(identitas, '')) <= 500),
  tahap          int not null default 1 check (tahap between 1 and 5),
  fokus          text check (char_length(coalesce(fokus, '')) <= 100),
  tema           text not null default 'terang' check (char_length(tema) <= 20),
  pengingat_jam  text check (char_length(coalesce(pengingat_jam, '')) <= 10),
  kode_teman     text unique check (char_length(coalesce(kode_teman, '')) <= 20),
  created_at     timestamptz not null default now()
);

create table if not exists public.mission_days (
  user_id    uuid not null references auth.users (id) on delete cascade,
  tanggal    date not null,
  siklus     int check (siklus is null or siklus >= 1),
  hari_ke    int check (hari_ke is null or hari_ke >= 1),
  kebiasaan  jsonb not null default '{}'::jsonb,
  primary key (user_id, tanggal)
);

create table if not exists public.pillar_steps (
  user_id    uuid not null references auth.users (id) on delete cascade,
  pilar      text not null check (char_length(pilar) <= 50),
  langkah_id text not null check (char_length(langkah_id) <= 100),
  selesai    bool not null default false,
  selesai_at timestamptz,
  primary key (user_id, pilar, langkah_id)
);

create table if not exists public.journal_entries (
  user_id uuid not null references auth.users (id) on delete cascade,
  tanggal date not null,
  syukur  text check (char_length(coalesce(syukur, '')) <= 2000),
  belajar text check (char_length(coalesce(belajar, '')) <= 2000),
  besok   text check (char_length(coalesce(besok, '')) <= 2000),
  primary key (user_id, tanggal)
);

create table if not exists public.future_letters (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  isi        text not null check (char_length(isi) between 1 and 5000),
  buka_pada  timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.focus_sessions (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tanggal date not null default current_date,
  menit   int not null check (menit between 1 and 1440)
);

create table if not exists public.chat_messages (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  nama_samaran text not null check (char_length(nama_samaran) between 2 and 30),
  isi          text not null check (char_length(isi) between 1 and 500),
  status       text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at   timestamptz not null default now()
);

create table if not exists public.activity_status (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  nama_samaran text not null check (char_length(nama_samaran) between 2 and 30),
  isi          text not null check (char_length(isi) between 1 and 500),
  status       text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at   timestamptz not null default now()
);

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('chat', 'status')),
  target_id   uuid not null,
  created_at  timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

create table if not exists public.violations (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  jumlah        int not null default 0 check (jumlah >= 0),
  blokir_sampai timestamptz
);

create table if not exists public.friend_links (
  user_id    uuid not null references auth.users (id) on delete cascade,
  kode_teman text not null check (char_length(kode_teman) <= 20),
  primary key (user_id, kode_teman)
);

create index if not exists chat_messages_visible_idx
  on public.chat_messages (created_at desc) where status = 'visible';
create index if not exists activity_status_visible_idx
  on public.activity_status (created_at desc) where status = 'visible';
create index if not exists reports_target_idx
  on public.reports (target_type, target_id);
create index if not exists future_letters_user_idx
  on public.future_letters (user_id, buka_pada);

-- ---------------------------------------------------------------------
-- 2. Row Level Security
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'mission_days', 'pillar_steps', 'journal_entries',
    'future_letters', 'focus_sessions', 'chat_messages',
    'activity_status', 'reports', 'violations', 'friend_links'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    -- Cabut akses bawaan; hak diberikan eksplisit di bawah.
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;

  -- Data pribadi: hanya pemilik, untuk select/insert/update/delete.
  foreach t in array array[
    'profiles', 'mission_days', 'pillar_steps', 'journal_entries',
    'focus_sessions', 'friend_links'
  ] loop
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_select_sendiri', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (auth.uid() = user_id)',
      t || '_select_sendiri', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_sendiri', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (auth.uid() = user_id)',
      t || '_insert_sendiri', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_sendiri', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t || '_update_sendiri', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_sendiri', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (auth.uid() = user_id)',
      t || '_delete_sendiri', t);
  end loop;
end $$;

-- Surat masa depan: baca langsung hanya yang SUDAH jatuh tempo;
-- hapus boleh; insert/update langsung ditolak (lewat RPC buat_surat).
grant select, delete on table public.future_letters to authenticated;
drop policy if exists future_letters_select_terbuka on public.future_letters;
create policy future_letters_select_terbuka on public.future_letters
  for select to authenticated
  using (auth.uid() = user_id and buka_pada <= now());
drop policy if exists future_letters_delete_sendiri on public.future_letters;
create policy future_letters_delete_sendiri on public.future_letters
  for delete to authenticated
  using (auth.uid() = user_id);

-- View daftar surat: metadata selalu terlihat pemilik, isi hanya
-- setelah tanggal buka (selama terkunci isi = NULL). View berjalan
-- sebagai pemilik view (bypass RLS tabel) tetapi WHERE auth.uid()
-- membatasi baris ke pemiliknya saja; anon tidak diberi akses.
create or replace view public.surat_saya as
  select
    id,
    case when buka_pada <= now() then isi else null end as isi,
    (buka_pada <= now()) as terbuka,
    buka_pada,
    created_at
  from public.future_letters
  where user_id = auth.uid();
revoke all on table public.surat_saya from public, anon, authenticated;
grant select on table public.surat_saya to authenticated;
grant all on table public.surat_saya to service_role;

-- Chat & status: klien hanya membaca yang 'visible'. Tidak ada policy
-- insert/update/delete = tulis langsung ditolak, hanya lewat RPC.
grant select on table public.chat_messages to authenticated;
grant select on table public.activity_status to authenticated;
drop policy if exists chat_messages_select_visible on public.chat_messages;
create policy chat_messages_select_visible on public.chat_messages
  for select to authenticated using (status = 'visible');
drop policy if exists activity_status_select_visible on public.activity_status;
create policy activity_status_select_visible on public.activity_status
  for select to authenticated using (status = 'visible');

-- reports & violations: tanpa policy dan tanpa grant ke klien.
-- Hanya fungsi SECURITY DEFINER di bawah yang menyentuhnya.

-- ---------------------------------------------------------------------
-- 3. Fungsi bantu filter moderasi (cerminan assets/moderasi.js)
--    Daftar kata menargetkan AJAKAN/JUALAN, bukan sekadar menyebut
--    topik: belajar investasi jangka panjang, cerita berhenti judi,
--    dan "tergoda promo tapi berhasil menabung" tetap lolos.
-- ---------------------------------------------------------------------

-- Normalisasi: huruf kecil, leetspeak dasar (0→o 1→i 3→e 4→a 5→s
-- 7→t @→a $→s), selain huruf/angka menjadi spasi, spasi dirapikan.
-- "j.u.a.l" → "j u a l", "pr0m0" → "promo".
create or replace function public.normalisasi_teks(p_teks text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select trim(regexp_replace(
    regexp_replace(
      translate(lower(coalesce(p_teks, '')), '013457@$', 'oieastas'),
      '[^a-z0-9]+', ' ', 'g'),
    ' +', ' ', 'g'));
$$;

-- Runtuhkan huruf berulang: "anjiiing" → "anjing".
create or replace function public.kolaps_huruf(p_teks text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select regexp_replace(coalesce(p_teks, ''), '(.)\1+', '\1', 'g');
$$;

create or replace function public.hasil_tolak(p_kategori text)
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'ok', false,
    'kategori', p_kategori,
    'alasan', case p_kategori
      when 'kosong' then 'Pesan tidak boleh kosong.'
      when 'terlalu_panjang' then 'Pesan terlalu panjang (maksimal 500 karakter).'
      when 'tautan' then 'Tautan tidak boleh dibagikan di ruang ini.'
      when 'telepon' then 'Nomor telepon tidak boleh dibagikan di ruang ini.'
      when 'email' then 'Alamat email tidak boleh dibagikan di ruang ini.'
      when 'spam' then 'Pesan terdeteksi sebagai spam, judi, atau pinjaman.'
      when 'sara' then 'Pesan mengandung unsur SARA.'
      when 'pornografi' then 'Pesan mengandung unsur pornografi.'
      when 'kata_kasar' then 'Pesan mengandung kata kasar.'
      when 'promosi' then 'Promosi atau jualan tidak boleh di ruang ini.'
      when 'investasi' then 'Nasihat atau janji investasi tidak boleh di ruang ini. Ruang ini untuk edukasi dan berbagi proses.'
      else 'Pesan ditolak filter moderasi.'
    end);
$$;

-- Cek daftar frasa per kata utuh (batas kata), pada teks normal dan
-- versi huruf-berulang-diruntuhkan. Batas kata membuat "santai"/
-- "pantai" tidak kena kata "tai" dan "masuk" tidak kena kata "asu".
create or replace function public.cek_daftar(
  p_norm text, p_kolaps text, p_daftar text[])
returns bool
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  frasa text;
begin
  foreach frasa in array p_daftar loop
    if position(' ' || frasa || ' ' in ' ' || p_norm || ' ') > 0 then
      return true;
    end if;
    if position(' ' || public.kolaps_huruf(frasa) || ' '
                in ' ' || p_kolaps || ' ') > 0 then
      return true;
    end if;
  end loop;
  return false;
end $$;

-- Peta kata evasi: kata yang hanya ditolak bila ditulis menghindar
-- (ejaan berjarak/bertitik atau leetspeak), ditambah semua kata
-- tunggal dari daftar kategori.
create or replace function public.peta_evasi()
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $$
  select '{
    "jual":"promosi","beli":"promosi","promo":"promosi",
    "diskon":"promosi","dijual":"promosi",
    "judi":"spam","slot":"spam","gacor":"spam","maxwin":"spam",
    "cuan":"investasi",
    "kafir":"sara","nigger":"sara","nigga":"sara","chink":"sara",
    "porno":"pornografi","telanjang":"pornografi","bokep":"pornografi",
    "pornhub":"pornografi","xvideos":"pornografi","xnxx":"pornografi",
    "openbo":"pornografi","ngewe":"pornografi","sange":"pornografi",
    "horny":"pornografi","bugil":"pornografi","kontol":"pornografi",
    "memek":"pornografi","ngentot":"pornografi","fuck":"pornografi",
    "bitch":"pornografi","pussy":"pornografi",
    "anjing":"kata_kasar","bangsat":"kata_kasar","brengsek":"kata_kasar",
    "bajingan":"kata_kasar","tolol":"kata_kasar","goblok":"kata_kasar",
    "bego":"kata_kasar","idiot":"kata_kasar","dungu":"kata_kasar",
    "sialan":"kata_kasar","kampret":"kata_kasar","keparat":"kata_kasar",
    "babi":"kata_kasar","asu":"kata_kasar","jancok":"kata_kasar",
    "jancuk":"kata_kasar","tai":"kata_kasar","tahi":"kata_kasar",
    "mampus":"kata_kasar","modar":"kata_kasar","banci":"kata_kasar",
    "bencong":"kata_kasar","ndasmu":"kata_kasar","raimu":"kata_kasar",
    "shit":"kata_kasar","asshole":"kata_kasar","bastard":"kata_kasar"
  }'::jsonb;
$$;

-- Kategori dari rangkaian huruf satu-satu yang digabung
-- ("j u a l b e l i" → "jualbeli" → promosi).
create or replace function public.kategori_dari_rangkaian(p_rangkaian text)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  r record;
begin
  if length(coalesce(p_rangkaian, '')) < 3 then
    return null;
  end if;
  for r in
    select key, value from jsonb_each_text(public.peta_evasi())
    order by length(key) desc
  loop
    if position(r.key in p_rangkaian) > 0 then
      return r.value;
    end if;
  end loop;
  return null;
end $$;

-- Kategori dari token leetspeak ("ju4l", "pr0m0", "b0kep88").
-- Kata wajar ("jual", "tahun 2026") tidak kena.
create or replace function public.kategori_leetspeak(p_teks text)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  token text;
  v_norm text;
  v_tanpa_angka text;
  v_peta jsonb := public.peta_evasi();
begin
  for token in
    select t from regexp_split_to_table(lower(coalesce(p_teks, '')), '[^a-z0-9@$]+') as t
  loop
    if token ~ '[0-9@$]' then
      v_norm := public.normalisasi_teks(token);
      v_tanpa_angka := regexp_replace(v_norm, '[0-9]', '', 'g');
      if v_peta ? v_norm then
        return v_peta ->> v_norm;
      end if;
      if v_peta ? v_tanpa_angka then
        return v_peta ->> v_tanpa_angka;
      end if;
    end if;
  end loop;
  return null;
end $$;

-- Filter utama. Mengembalikan {ok, alasan, kategori}.
create or replace function public.periksa_konten(p_teks text)
returns jsonb
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_asli text := coalesce(p_teks, '');
  v_norm text;
  v_kolaps text;
  v_rapat text;
  r record;
  v_bersih text;
  v_token text;
  v_rangkaian text := '';
  v_kategori text;
  v_frasa_rapat jsonb := '{
    "jualbeli":"promosi","openorder":"promosi","gratisongkir":"promosi",
    "slotgacor":"spam","situsjudi":"spam","undianberhadiah":"spam",
    "kliklink":"spam","pasticuan":"investasi","jaminanprofit":"investasi",
    "sinyaltrading":"investasi","grupvip":"investasi",
    "pornhub":"pornografi","xvideos":"pornografi","videodewasa":"pornografi",
    "antiislam":"sara","antikristen":"sara","anticina":"sara"
  }'::jsonb;
begin
  if trim(v_asli) = '' then
    return public.hasil_tolak('kosong');
  end if;
  if char_length(v_asli) > 500 then
    return public.hasil_tolak('terlalu_panjang');
  end if;

  -- Email, tautan, telepon dicek pada teks asli (angka utuh).
  if v_asli ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' then
    return public.hasil_tolak('email');
  end if;
  if v_asli ~* '(https?://|www\.)'
     or v_asli ~* '\y[a-z0-9][a-z0-9-]*\.(com|co\.id|id|net|org|io|xyz|online|site|shop|store|link|me|info|biz|top|click|live|app|dev|gg|tv)\y' then
    return public.hasil_tolak('tautan');
  end if;
  for r in
    select m[1] as kandidat
    from regexp_matches(v_asli, '\+?[0-9][0-9 .()-]{6,}[0-9]', 'g') as m
  loop
    v_bersih := regexp_replace(r.kandidat, '[^0-9+]', '', 'g');
    if v_bersih ~ '^(\+?62|0)8[0-9]{7,11}$'
       or v_bersih ~ '^0[0-9]{9,12}$'
       or v_bersih ~ '^\+[0-9]{11,15}$' then
      return public.hasil_tolak('telepon');
    end if;
  end loop;

  v_norm := public.normalisasi_teks(v_asli);
  v_kolaps := public.kolaps_huruf(v_norm);

  -- Urutan kategori sama dengan moderasi.js. Investasi sebelum
  -- promosi agar "join grup VIP" kena investasi, bukan promosi.
  if public.cek_daftar(v_norm, v_kolaps, array[
    'klik di sini','klik link','klik sekarang','dapatkan uang',
    'uang gratis','hadiah gratis','menang undian','undian berhadiah',
    'klaim hadiah','slot gacor','gacor','maxwin','scatter hitam',
    'situs judi','judi online','main slot','deposit slot',
    'pasang togel','angka togel','agen bola','taruhan bola',
    'casino online','kasino online','bonus new member',
    'link alternatif','dana cepat cair','cair hari ini',
    'kredit tanpa jaminan','pinjaman cepat cair','transfer dulu baru',
    'modal kecil untung besar','penghasilan tanpa kerja',
    'kerja santai gaji besar','dijamin cair'
  ]) then
    return public.hasil_tolak('spam');
  end if;

  if public.cek_daftar(v_norm, v_kolaps, array[
    'nigger','nigga','chink','dasar kafir','kafir laknat',
    'agama sesat','anti islam','anti kristen','anti katolik',
    'anti hindu','anti buddha','anti yahudi','anti cina',
    'anti tionghoa','usir cina','usir tionghoa','bunuh kafir'
  ]) or v_norm ~ '\y(usir|bunuh|benci|anti)\y[a-z0-9 ]{0,20}\y(cina|tionghoa|tiongkok|jawa|sunda|batak|papua|arab|islam|kristen|katolik|hindu|buddha|yahudi|kafir|pribumi|melayu|madura|aceh|dayak|ambon|manado|bugis|makassar|minang)\y' then
    return public.hasil_tolak('sara');
  end if;

  if public.cek_daftar(v_norm, v_kolaps, array[
    'bokep','pornhub','xvideos','xnxx','video dewasa','film dewasa',
    'open bo','openbo','vcs yuk','ngewe','sange','horny','bugil',
    'telanjang bulat','kontol','memek','ngentot','fuck','bitch',
    'pussy','video porno','film porno','situs porno','link bokep'
  ]) then
    return public.hasil_tolak('pornografi');
  end if;

  if public.cek_daftar(v_norm, v_kolaps, array[
    'anjing','bangsat','brengsek','bajingan','tolol','goblok','bego',
    'idiot','dungu','sialan','kampret','keparat','babi','asu',
    'jancok','jancuk','tai','tahi','kurang ajar','dasar bodoh',
    'mampus','modar','banci','bencong','ndasmu','raimu','shit',
    'asshole','bastard'
  ]) then
    return public.hasil_tolak('kata_kasar');
  end if;

  if public.cek_daftar(v_norm, v_kolaps, array[
    'pasti cuan','dijamin cuan','cuan pasti','cuan tiap hari',
    'cuan harian','jaminan profit','jaminan untung','profit dijamin',
    'untung dijamin','sinyal trading','trading signal','ikut sinyal',
    'copy trading','grup vip','join vip','kelas vip trading',
    'rekomendasi saham pasti','saham pasti naik','kripto pasti naik',
    'profit konsisten tanpa risiko','tanpa risiko pasti untung',
    'anti rugi','modal pasti balik','return pasti','imbal hasil pasti',
    'binary option','robot trading','ea forex','sinyal forex',
    'sinyal kripto','titip dana trading','jasa titip dana',
    'investasi pasti untung','dijamin untung'
  ]) or v_norm ~ '\y(beli|jual|borong|serok)\y[a-z0-9 ]{0,30}\y(saham|kripto|crypto|bitcoin|btc|ethereum|forex|koin|coin)\y[a-z0-9 ]{0,30}\y(sekarang|hari ini|dijamin|pasti|buruan)\y'
     or v_norm ~ '\y(saham|kripto|crypto|bitcoin)\y[a-z0-9 ]{0,20}\y(pasti naik|dijamin naik|pasti untung|dijamin untung)\y' then
    return public.hasil_tolak('investasi');
  end if;

  if public.cek_daftar(v_norm, v_kolaps, array[
    'jual beli','dijual','open order','order sekarang','beli sekarang',
    'checkout sekarang','silakan order','langsung order','order via',
    'yang minat hubungi','minat hubungi','hubungi saya','chat saya',
    'dm saya','inbox saya','ready stock','stok ready','stok terbatas',
    'gratis ongkir','free ongkir','harga spesial','harga promo',
    'promo hari ini','promo spesial','ada promo','flash sale',
    'big sale','diskon besar','dapatkan diskon','join grup',
    'gabung grup','daftar sekarang','open reseller','join affiliate',
    'komisi affiliate','hubungi wa','chat wa','wa saya','bisa cod',
    'cod bisa','kirim seluruh indonesia'
  ]) then
    return public.hasil_tolak('promosi');
  end if;

  -- Frasa panjang khas pada teks rapat (spasi dibuang): menangkap
  -- "jualbeli", "slotgacor", "grupvip" yang ditulis menyatu.
  v_rapat := replace(v_norm, ' ', '');
  for r in select key, value from jsonb_each_text(v_frasa_rapat) loop
    if position(r.key in v_rapat) > 0 then
      return public.hasil_tolak(r.value);
    end if;
  end loop;

  -- Ejaan berjarak/bertitik: rangkaian token satu huruf.
  foreach v_token in array coalesce(string_to_array(v_norm, ' '), array[]::text[]) loop
    if length(v_token) = 1 then
      v_rangkaian := v_rangkaian || v_token;
    else
      v_kategori := public.kategori_dari_rangkaian(v_rangkaian);
      if v_kategori is not null then
        return public.hasil_tolak(v_kategori);
      end if;
      v_rangkaian := '';
    end if;
  end loop;
  v_kategori := public.kategori_dari_rangkaian(v_rangkaian);
  if v_kategori is not null then
    return public.hasil_tolak(v_kategori);
  end if;

  -- Leetspeak pada kata evasi ("ju4l", "pr0m0", "b0kep88").
  v_kategori := public.kategori_leetspeak(v_asli);
  if v_kategori is not null then
    return public.hasil_tolak(v_kategori);
  end if;

  return jsonb_build_object('ok', true, 'alasan', '', 'kategori', '');
end $$;

-- Catat pelanggaran filter. Mencapai 3 → blokir kirim 24 jam,
-- penghitung direset. Mengembalikan {jumlah, diblokir_sampai}.
create or replace function public.catat_pelanggaran(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_jumlah int;
  v_blokir timestamptz;
begin
  insert into public.violations (user_id, jumlah)
  values (p_user, 1)
  on conflict (user_id) do update set jumlah = public.violations.jumlah + 1
  returning jumlah, blokir_sampai into v_jumlah, v_blokir;

  if v_jumlah >= 3 then
    update public.violations
    set jumlah = 0, blokir_sampai = now() + interval '24 hours'
    where user_id = p_user
    returning jumlah, blokir_sampai into v_jumlah, v_blokir;
  end if;

  return jsonb_build_object('jumlah', v_jumlah, 'diblokir_sampai', v_blokir);
end $$;

-- ---------------------------------------------------------------------
-- 4. RPC publik (dipanggil frontend lewat supabase.rpc(...))
-- ---------------------------------------------------------------------

-- Kirim pesan chat / status kegiatan. p_jenis: 'chat' | 'status'.
-- Mengembalikan {ok, alasan, kategori, id, created_at} atau penolakan
-- {ok:false, alasan, kategori, pelanggaran, diblokir_sampai}.
create or replace function public.kirim_pesan(
  p_isi text, p_nama_samaran text, p_jenis text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_isi text := trim(coalesce(p_isi, ''));
  v_nama text := trim(coalesce(p_nama_samaran, ''));
  v_blokir timestamptz;
  v_hasil jsonb;
  v_pelanggaran jsonb;
  v_jumlah_menit int;
  v_id uuid;
  v_created timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'kategori', 'auth',
      'alasan', 'Silakan masuk dulu untuk mengirim pesan.');
  end if;
  if p_jenis not in ('chat', 'status') then
    return jsonb_build_object('ok', false, 'kategori', 'jenis',
      'alasan', 'Jenis pesan tidak dikenal.');
  end if;
  if char_length(v_isi) < 1 or char_length(v_isi) > 500 then
    return jsonb_build_object('ok', false, 'kategori', 'terlalu_panjang',
      'alasan', 'Pesan harus 1–500 karakter.');
  end if;
  if char_length(v_nama) < 2 or char_length(v_nama) > 30 then
    return jsonb_build_object('ok', false, 'kategori', 'nama_samaran',
      'alasan', 'Nama samaran harus 2–30 karakter.');
  end if;

  select blokir_sampai into v_blokir
  from public.violations where user_id = v_uid;
  if v_blokir is not null and v_blokir > now() then
    return jsonb_build_object('ok', false, 'kategori', 'diblokir',
      'alasan', 'Kamu sedang diblokir mengirim pesan karena pelanggaran berulang. Coba lagi nanti.',
      'diblokir_sampai', v_blokir);
  end if;

  -- Nama samaran ikut difilter, lalu isi pesan. Pelanggaran filter
  -- menambah penghitung (3x = blokir 24 jam).
  v_hasil := public.periksa_konten(v_nama);
  if not (v_hasil ->> 'ok')::bool then
    v_pelanggaran := public.catat_pelanggaran(v_uid);
    return jsonb_build_object('ok', false,
      'kategori', v_hasil ->> 'kategori',
      'alasan', 'Nama samaran ditolak: ' || lower(left(v_hasil ->> 'alasan', 1))
                || substr(v_hasil ->> 'alasan', 2),
      'pelanggaran', v_pelanggaran -> 'jumlah',
      'diblokir_sampai', v_pelanggaran -> 'diblokir_sampai');
  end if;

  v_hasil := public.periksa_konten(v_isi);
  if not (v_hasil ->> 'ok')::bool then
    v_pelanggaran := public.catat_pelanggaran(v_uid);
    return jsonb_build_object('ok', false,
      'kategori', v_hasil ->> 'kategori',
      'alasan', v_hasil ->> 'alasan',
      'pelanggaran', v_pelanggaran -> 'jumlah',
      'diblokir_sampai', v_pelanggaran -> 'diblokir_sampai');
  end if;

  -- Maksimal 5 pesan/menit per pengguna (chat + status gabungan).
  select count(*) into v_jumlah_menit from (
    select created_at from public.chat_messages
    where user_id = v_uid and created_at > now() - interval '1 minute'
    union all
    select created_at from public.activity_status
    where user_id = v_uid and created_at > now() - interval '1 minute'
  ) s;
  if v_jumlah_menit >= 5 then
    return jsonb_build_object('ok', false, 'kategori', 'terlalu_cepat',
      'alasan', 'Terlalu cepat. Maksimal 5 pesan per menit, tunggu sebentar ya.');
  end if;

  -- Duplikat isi sama dari pengguna sama dalam 10 menit ditolak.
  if exists (
    select 1 from public.chat_messages
    where user_id = v_uid
      and created_at > now() - interval '10 minutes'
      and public.normalisasi_teks(isi) = public.normalisasi_teks(v_isi)
    union all
    select 1 from public.activity_status
    where user_id = v_uid
      and created_at > now() - interval '10 minutes'
      and public.normalisasi_teks(isi) = public.normalisasi_teks(v_isi)
  ) then
    return jsonb_build_object('ok', false, 'kategori', 'duplikat',
      'alasan', 'Pesan yang sama sudah kamu kirim baru-baru ini.');
  end if;

  if p_jenis = 'chat' then
    insert into public.chat_messages (user_id, nama_samaran, isi)
    values (v_uid, v_nama, v_isi)
    returning id, created_at into v_id, v_created;
  else
    insert into public.activity_status (user_id, nama_samaran, isi)
    values (v_uid, v_nama, v_isi)
    returning id, created_at into v_id, v_created;
  end if;

  return jsonb_build_object('ok', true, 'alasan', '', 'kategori', '',
    'id', v_id, 'created_at', v_created);
end $$;

-- Laporkan konten. p_target_type: 'chat' | 'status'.
-- ≥3 pelapor berbeda → konten disembunyikan.
create or replace function public.laporkan(
  p_target_type text, p_target_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_pemilik uuid;
  v_report_id uuid;
  v_jumlah int;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'kategori', 'auth',
      'alasan', 'Silakan masuk dulu untuk melaporkan.');
  end if;
  if p_target_type not in ('chat', 'status') or p_target_id is null then
    return jsonb_build_object('ok', false, 'kategori', 'target',
      'alasan', 'Konten yang dilaporkan tidak dikenal.');
  end if;

  if p_target_type = 'chat' then
    select user_id into v_pemilik
    from public.chat_messages where id = p_target_id;
  else
    select user_id into v_pemilik
    from public.activity_status where id = p_target_id;
  end if;
  if v_pemilik is null then
    return jsonb_build_object('ok', false, 'kategori', 'target',
      'alasan', 'Konten tidak ditemukan.');
  end if;
  if v_pemilik = v_uid then
    return jsonb_build_object('ok', false, 'kategori', 'konten_sendiri',
      'alasan', 'Konten sendiri tidak bisa dilaporkan.');
  end if;

  insert into public.reports (reporter_id, target_type, target_id)
  values (v_uid, p_target_type, p_target_id)
  on conflict (reporter_id, target_type, target_id) do nothing
  returning id into v_report_id;
  if v_report_id is null then
    return jsonb_build_object('ok', false, 'kategori', 'duplikat',
      'alasan', 'Kamu sudah melaporkan konten ini.');
  end if;

  select count(distinct reporter_id) into v_jumlah
  from public.reports
  where target_type = p_target_type and target_id = p_target_id;

  if v_jumlah >= 3 then
    if p_target_type = 'chat' then
      update public.chat_messages set status = 'hidden' where id = p_target_id;
    else
      update public.activity_status set status = 'hidden' where id = p_target_id;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'alasan', 'Terima kasih, laporan diterima.',
    'jumlah_laporan', v_jumlah, 'disembunyikan', v_jumlah >= 3);
end $$;

-- Buat surat masa depan. Tanggal buka dihitung SERVER:
-- buka_pada = now() + p_hari hari, p_hari hanya 30 atau 90.
create or replace function public.buat_surat(p_isi text, p_hari int)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_isi text := trim(coalesce(p_isi, ''));
  v_id uuid;
  v_buka timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'kategori', 'auth',
      'alasan', 'Silakan masuk dulu untuk menulis surat.');
  end if;
  if p_hari not in (30, 90) then
    return jsonb_build_object('ok', false, 'kategori', 'hari',
      'alasan', 'Surat hanya bisa dibuka 30 atau 90 hari lagi.');
  end if;
  if char_length(v_isi) < 1 or char_length(v_isi) > 5000 then
    return jsonb_build_object('ok', false, 'kategori', 'terlalu_panjang',
      'alasan', 'Isi surat harus 1–5000 karakter.');
  end if;

  insert into public.future_letters (user_id, isi, buka_pada)
  values (v_uid, v_isi, now() + make_interval(days => p_hari))
  returning id, buka_pada into v_id, v_buka;

  return jsonb_build_object('ok', true, 'id', v_id, 'buka_pada', v_buka);
end $$;

-- Baca satu surat milik sendiri. Sebelum tanggal buka, isi TIDAK
-- dikembalikan (hanya tanggal bukanya).
create or replace function public.baca_surat(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_isi text;
  v_buka timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'kategori', 'auth',
      'alasan', 'Silakan masuk dulu.');
  end if;

  select isi, buka_pada into v_isi, v_buka
  from public.future_letters
  where id = p_id and user_id = v_uid;
  if v_buka is null then
    return jsonb_build_object('ok', false, 'kategori', 'target',
      'alasan', 'Surat tidak ditemukan.');
  end if;
  if v_buka > now() then
    return jsonb_build_object('ok', false, 'kategori', 'terkunci',
      'alasan', 'Surat ini belum terbuka. Sabar ya, ini bagian dari perjalananmu.',
      'buka_pada', v_buka);
  end if;

  return jsonb_build_object('ok', true, 'isi', v_isi, 'buka_pada', v_buka);
end $$;

-- Cari teman seperjalanan dari kode teman. Hanya mengembalikan
-- ringkasan aman (nama panggilan, tahap, fokus) — bukan data pribadi
-- lain. Kode sendiri tidak bisa dicari.
create or replace function public.cari_teman(p_kode text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_nama text;
  v_tahap int;
  v_fokus text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'kategori', 'auth',
      'alasan', 'Silakan masuk dulu.');
  end if;

  select nama_panggilan, tahap, fokus into v_nama, v_tahap, v_fokus
  from public.profiles
  where kode_teman = upper(trim(coalesce(p_kode, '')))
    and user_id <> v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'kategori', 'target',
      'alasan', 'Kode teman tidak ditemukan.');
  end if;

  return jsonb_build_object('ok', true, 'nama_panggilan', v_nama,
    'tahap', v_tahap, 'fokus', v_fokus);
end $$;

-- ---------------------------------------------------------------------
-- 5. Profil otomatis saat pengguna baru + kode teman unik
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_nama text;
  v_kode text;
begin
  v_nama := left(coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    'Penjelajah'), 40);

  loop
    v_kode := upper(substr(
      md5(random()::text || clock_timestamp()::text || new.id::text), 1, 8));
    begin
      insert into public.profiles (user_id, nama_panggilan, kode_teman)
      values (new.id, v_nama, v_kode)
      on conflict (user_id) do nothing;
      return new;
    exception when unique_violation then
      -- Kode teman bentrok (sangat jarang): coba kode lain.
    end;
  end loop;
end $$;

-- Catatan: nama trigger mengikuti konvensi Supabase. Pada project baru
-- belum ada trigger ini; bila BOS sudah punya trigger buatan sendiri
-- dengan nama sama, baris drop di bawah akan menggantikannya.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 6. Hak eksekusi fungsi
--    Fungsi bantu internal tidak bisa dipanggil klien. RPC publik
--    hanya untuk pengguna yang sudah masuk (authenticated).
-- ---------------------------------------------------------------------

revoke execute on function public.normalisasi_teks(text) from public, anon, authenticated;
revoke execute on function public.kolaps_huruf(text) from public, anon, authenticated;
revoke execute on function public.hasil_tolak(text) from public, anon, authenticated;
revoke execute on function public.cek_daftar(text, text, text[]) from public, anon, authenticated;
revoke execute on function public.peta_evasi() from public, anon, authenticated;
revoke execute on function public.kategori_dari_rangkaian(text) from public, anon, authenticated;
revoke execute on function public.kategori_leetspeak(text) from public, anon, authenticated;
revoke execute on function public.periksa_konten(text) from public, anon, authenticated;
revoke execute on function public.catat_pelanggaran(uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

revoke execute on function public.kirim_pesan(text, text, text) from public, anon;
revoke execute on function public.laporkan(text, uuid) from public, anon;
revoke execute on function public.buat_surat(text, int) from public, anon;
revoke execute on function public.baca_surat(uuid) from public, anon;
revoke execute on function public.cari_teman(text) from public, anon;

grant execute on function public.kirim_pesan(text, text, text) to authenticated, service_role;
grant execute on function public.laporkan(text, uuid) to authenticated, service_role;
grant execute on function public.buat_surat(text, int) to authenticated, service_role;
grant execute on function public.baca_surat(uuid) to authenticated, service_role;
grant execute on function public.cari_teman(text) to authenticated, service_role;
