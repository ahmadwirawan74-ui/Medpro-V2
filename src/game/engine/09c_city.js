
/* ===================================================================
 * 09c — KOTA HIDUP: lalu lintas & lampu, warga yang berjalan & menyapa,
 *       pedagang pasar/gerobak, belanja & tas, makan di warung, ojek,
 *       peta kota, posyandu, UKS, kunjungan rumah, RSUD, "Lihat" benda.
 * =================================================================== */

/** Barang di kota. en = energi; eat = dimakan di tempat; buff = efek seharian. */
const TOWN_GOODS = {
  air: { name: 'Air Mineral 600 mL', ic: '💧', price: 4, en: 6, desc: 'Cukupi minum ±8 gelas sehari.' },
  teh: { name: 'Teh Kotak', ic: '🧃', price: 6, en: 9, desc: 'Manis & dingin. Ingat batas gula harian.' },
  roti: { name: 'Roti Isi Cokelat', ic: '🍞', price: 7, en: 14, desc: 'Pengganjal lapar di sela praktik.' },
  mie: { name: 'Mi Instan Cup', ic: '🍜', price: 6, en: 16, desc: 'Praktis, tapi tinggi natrium — jangan tiap hari.' },
  kopi: { name: 'Kopi Sachet', ic: '☕', price: 4, en: 8, buff: 'kopi', desc: 'Langkah lebih ringan seharian (+6% kecepatan jalan).' },
  permen: { name: 'Permen Buah', ic: '🍬', price: 3, gift: true, desc: 'Hadiah kecil — anak-anak di kota senang diberi.' },
  payung: { name: 'Payung Lipat', ic: '☂️', price: 35, tool: true, desc: 'Berjalan di kota saat hujan tanpa basah kuyup.' },
  sabun: { name: 'Sabun Cuci Tangan', ic: '🧼', price: 8, tool: true, desc: 'Untuk edukasi PHBS di sekolah & posyandu.' },
  beras: { name: 'Beras 1 kg', ic: '🍚', price: 14, cook: true, desc: 'Bahan masak di dapur rumah.' },
  telur: { name: 'Telur 6 butir', ic: '🥚', price: 12, cook: true, desc: 'Protein murah meriah. Bahan masak.' },
  vitc: { name: 'Vitamin C 500 mg', ic: '💊', price: 12, en: 4, buff: 'vit', desc: 'Badan segar seharian (+5% kecepatan pemeriksaan).' },
  oralit: { name: 'Oralit (5 sachet)', ic: '🧂', price: 6, gift: true, desc: 'Bisa dibagikan saat edukasi diare.' },
  masker: { name: 'Masker Medis (10)', ic: '😷', price: 10, tool: true, desc: 'Etika batuk & pencegahan infeksi.' },
  plester: { name: 'Plester Luka', ic: '🩹', price: 5, tool: true, desc: 'Untuk luka lecet kecil anak-anak di taman.' },
  soto: { name: 'Soto Ayam + Nasi', ic: '🍲', price: 15, en: 36, eat: true, desc: 'Kuah hangat, energi pulih banyak.' },
  pecel: { name: 'Nasi Pecel', ic: '🍛', price: 12, en: 30, eat: true, desc: 'Sayur rebus + sambal kacang.' },
  gorengan: { name: 'Gorengan (3 biji)', ic: '🍤', price: 5, en: 10, desc: 'Enak, tapi berminyak. Secukupnya.' },
  esteh: { name: 'Es Teh Manis', ic: '🧋', price: 4, en: 8, eat: true, desc: 'Penghilang dahaga siang hari.' },
  pisang: { name: 'Pisang Sesisir Kecil', ic: '🍌', price: 8, en: 12, desc: 'Kaya kalium. Camilan sehat.' },
  jeruk: { name: 'Jeruk Manis 1 kg', ic: '🍊', price: 12, en: 12, buff: 'vit', desc: 'Vitamin C alami.' },
  sayur: { name: 'Seikat Bayam', ic: '🥬', price: 5, cook: true, desc: 'Bahan masak sehat.' },
  ikan: { name: 'Ikan Kembung', ic: '🐟', price: 15, cook: true, desc: 'Omega-3 murah. Bahan masak.' },
  kue: { name: 'Kue Lapis', ic: '🍰', price: 6, en: 9, desc: 'Jajan pasar legit.' },
  bumbu: { name: 'Bumbu Dapur', ic: '🧄', price: 6, cook: true, desc: 'Bawang, cabai, kunyit. Bahan masak.' },
  jamu: { name: 'Jamu Kunyit Asam', ic: '🥤', price: 6, en: 8, desc: 'Minuman tradisional segar.' },
  bunga: { name: 'Seikat Bunga', ic: '💐', price: 18, decor: 'gift_flowers', desc: 'Langsung masuk tas dekorasi rumah.' },
  bakso: { name: 'Bakso Urat', ic: '🍲', price: 14, en: 32, eat: true, desc: 'Gerobak favorit warga sore hari.' },
  esbuah: { name: 'Es Buah', ic: '🍧', price: 8, en: 12, eat: true, desc: 'Segar setelah panas-panasan.' },
  martabak: { name: 'Martabak Manis', ic: '🥞', price: 18, en: 28, desc: 'Manis & legit. Bawa pulang untuk malam.' },
};
/** Toko & lapak: penjual, jam buka (menit), barang. */
const TOWN_SHOPS = {
  toko: { name: 'Toko Rezeki Jaya', who: 'Pak Bambang', open: [360, 1320], goods: ['air', 'teh', 'roti', 'mie', 'kopi', 'permen', 'payung', 'sabun', 'beras', 'telur'], hi: 'Mau cari apa, Dok? Hari ini ada promo kopi!' },
  apotek: { name: 'Apotek Sehat Sentosa', who: 'Apt. Rina', open: [420, 1320], goods: ['vitc', 'oralit', 'masker', 'plester', 'sabun'], hi: 'Selamat datang, Dok. Stok oralit baru datang.' },
  warung: { name: 'Warung Bu Tini', who: 'Bu Tini', open: [360, 1260], goods: ['soto', 'pecel', 'gorengan', 'esteh', 'kopi'], hi: 'Monggo, Dok! Sotonya masih panas.' },
  buah: { name: 'Lapak Buah', who: 'Mbak Sri', open: [300, 720], goods: ['pisang', 'jeruk'], hi: 'Buahnya manis-manis, Dok!' },
  sayur: { name: 'Lapak Sayur', who: 'Mak Ijah', open: [300, 720], goods: ['sayur', 'telur', 'bumbu'], hi: 'Bayamnya segar, baru petik subuh tadi.' },
  kue: { name: 'Lapak Jajan Pasar', who: 'Bu Lilis', open: [300, 720], goods: ['kue', 'bunga'], hi: 'Kue lapisnya legit, Dok.' },
  ikan: { name: 'Lapak Ikan', who: 'Pak Udin', open: [300, 720], goods: ['ikan'], hi: 'Ikan kembungnya segar, matanya masih bening!' },
  bumbu: { name: 'Lapak Bumbu', who: 'Bu Nur', open: [300, 720], goods: ['bumbu', 'sayur'], hi: 'Bumbu lengkap, Dok.' },
  jamu: { name: 'Lapak Jamu Gendong', who: 'Mbok Darmi', open: [300, 720], goods: ['jamu'], hi: 'Kunyit asam, beras kencur, monggo...' },
  bakso: { name: 'Gerobak Bakso Mas Joko', who: 'Mas Joko', open: [900, 1380], goods: ['bakso', 'esteh'], hi: 'Bakso urat, Dok? Pakai sambal?' },
  es: { name: 'Gerobak Es Buah', who: 'Mas Andi', open: [540, 1080], goods: ['esbuah'], hi: 'Es buah segar, cocok siang bolong!' },
  martabak: { name: 'Gerobak Martabak', who: 'Bang Rudi', open: [1020, 1410], goods: ['martabak'], hi: 'Martabak manis keju-cokelat, siap!' },
};
const TOWN_NAMES_L = ['Pak Darto', 'Mas Bayu', 'Pak Slamet', 'Bang Togar', 'Mas Rizky', 'Pak Yusuf', 'Kang Asep', 'Pak Made', 'Om Frans', 'Mas Dimas'];
const TOWN_NAMES_P = ['Bu Ani', 'Mbak Dewi', 'Bu Siti', 'Kak Lala', 'Bu Wayan', 'Teh Euis', 'Mbak Rina', 'Bu Maria', 'Nenek Ijah', 'Kak Putri'];
const TOWN_NAMES_K = ['Adit', 'Bima', 'Citra', 'Dodi', 'Euis', 'Fajar', 'Gita', 'Hana', 'Iqbal', 'Jihan'];
/** Celetukan warga (waktu & cuaca). */
const TOWN_TALK = {
  pagi: ['Pagi, Dok! Mau ke klinik ya?', 'Pasar pagi ramai, Dok. Sayurnya segar-segar.', 'Saya baru jalan pagi keliling taman, Dok. Kata Dokter 30 menit sehari, kan?', 'Anak saya sudah sarapan sebelum sekolah, Dok. Isi piringku!'],
  siang: ['Panas sekali hari ini, Dok. Jangan lupa minum.', 'Warung Bu Tini sotonya enak, Dok, sudah coba?', 'Habis dari apotek beli oralit, Dok. Buat jaga-jaga.', 'Dok, nanti sore ada bakso Mas Joko di dekat lapangan.'],
  sore: ['Sore, Dok! Anak-anak main bola di lapangan.', 'Martabak Bang Rudi sebentar lagi buka, Dok.', 'Habis kerja langsung pulang, Dok. Capek tapi senang.', 'Saya rutin jalan sore sekarang, Dok. Tensi saya membaik!'],
  malam: ['Malam, Dok. Masih praktik?', 'Hati-hati di jalan, Dok. Banyak motor.', 'Pos ronda aman, Dok.', 'Jangan begadang ya, Dok. Hehe.'],
  hujan: ['Hujan begini, awas genangan jadi sarang nyamuk, Dok.', 'Untung bawa payung, Dok.', 'Kalau hujan, kaki saya suka pegal, Dok.'],
};
/** Keluhan warga di jalan → bisa diajak ke klinik (kasus kurasi). */
const TOWN_COMPLAINTS = [
  { id: 'faringitis', line: 'Dok, tenggorokan saya sakit buat menelan sejak kemarin, badan agak panas.', give: 'masker' },
  { id: 'influenza', line: 'Badan saya pegal semua, Dok, pilek dan meriang sejak dua hari.', give: 'masker' },
  { id: 'diare-anak', line: 'Dok, anak saya mencret 4 kali sejak pagi. Masih mau minum, tapi saya khawatir.', give: 'oralit', parent: true },
  { id: 'dispepsia', line: 'Ulu hati saya perih, Dok, apalagi kalau telat makan.' },
  { id: 'hipertensi', line: 'Tengkuk saya berat terus, Dok. Mau cek tensi tapi takut.' },
  { id: 'dm2', line: 'Akhir-akhir ini saya haus terus dan sering kencing malam, Dok.' },
  { id: 'tth', line: 'Kepala saya seperti diikat kencang, Dok. Kerjaan lagi banyak.' },
  { id: 'skabies', line: 'Dok, sela-sela jari saya gatal sekali kalau malam. Adik saya juga.' },
  { id: 'konjungtivitis', line: 'Mata saya merah dan banyak kotoran, Dok, sejak kemarin.' },
  { id: 'gout', line: 'Jempol kaki saya bengkak merah dan nyeri sekali, Dok, tadi malam sampai terbangun.' },
  { id: 'isk', line: 'Dok, kalau buang air kecil perih dan anyang-anyangan.' },
  { id: 'anemia-besi', line: 'Saya gampang lelah dan pusing kalau berdiri, Dok.' },
  { id: 'tinea', line: 'Ada bercak merah bersisik gatal di perut saya, Dok, makin melebar.' },
];
/** Info "Lihat" untuk benda yang tidak punya deskripsi sendiri. */
const LOOK_TEXT = {
  billboard: { cuci: 'Baliho: "Cuci Tangan Pakai Sabun" — 6 langkah, 40–60 detik, sebelum makan & setelah dari toilet.', dbd: 'Baliho: "3M Plus" — Menguras, Menutup, Mendaur ulang + cegah gigitan nyamuk. Cegah DBD!', gizi: 'Baliho: "Isi Piringku" — ½ piring sayur & buah, ½ piring makanan pokok & lauk.', imun: 'Baliho: "Imunisasi Lengkap" — lindungi anak dari penyakit yang dapat dicegah dengan imunisasi.' },
};
const OJEK_FARE = 5;
/** Interaksi bawaan yang tetap berlaku di gedung kota (duduk, TV, mini-game latihan, dll.). */
const TOWN_PASS = ['sit', 'bench', 'tv', 'vending', 'mail', 'mg_tensi', 'mg_rjp', 'mg_cuci', 'mg_kuis', 'quiz'];
/** Keterangan "Lihat" untuk benda bawaan yang belum punya deskripsi. */
const LOOK_DESC = {
  bench: 'Bangku taman dari kayu jati bekas. Duduklah sebentar melepas lelah.',
  bush: 'Semak hijau yang rajin dipangkas warga saat kerja bakti Minggu pagi.',
  tree: 'Pohon peneduh. Pohon kota menurunkan suhu jalan dan menyaring debu.',
  flowerbed: 'Bedeng bunga warna-warni. Kupu-kupu suka mampir di siang hari.',
  lamppost: 'Lampu taman. Menyala otomatis saat senja.',
  streetlamp: 'Lampu jalan. Jalan yang terang membuat warga lebih aman berjalan malam.',
  traffic_light: 'Lampu lalu lintas: merah berhenti, kuning hati-hati, hijau jalan. Menyeberanglah di zebra cross saat lampu kendaraan merah.',
  chair_wait: 'Kursi tunggu.',
  med_fridge: 'Lemari pendingin vaksin & obat. Rantai dingin dijaga pada suhu 2–8 °C agar vaksin tetap ampuh.',
  med_shelf: 'Rak obat tertata menurut abjad dan golongan.',
  cabinet_med: 'Lemari obat UKS: plester, kasa, povidon iodin, parasetamol, oralit.',
  exam_bed: 'Tempat tidur periksa.',
  brochure_rack: 'Rak brosur: DBD, TBC, gizi seimbang, imunisasi, dan bahaya rokok.',
  sanitizer: 'Hand sanitizer. Gosok 20–30 detik sampai kering.',
  scale_height: 'Timbangan & pengukur tinggi badan.',
  screen_fold: 'Sekat lipat untuk menjaga privasi saat pemeriksaan.',
  sink: 'Wastafel cuci tangan.',
  tensimeter: 'Tensimeter digital.',
  tv_queue: 'Layar antrean: menampilkan nomor yang sedang dipanggil.',
  water_disp: 'Dispenser air minum. Minum cukup, ±8 gelas sehari.',
  wheelchair: 'Kursi roda untuk pasien yang sulit berjalan.',
  info_board: 'Papan informasi kesehatan.',
  pharm_counter: 'Meja pelayanan obat.',
  reception_long: 'Meja pendaftaran & informasi.',
  vending: 'Mesin minuman.',
  mailbox: 'Kotak surat rumahmu.',
};

function townTimeOk(open, t) {
  return t >= open[0] && t < open[1];
}

Object.assign(PixelClinicGame.prototype, {
  /* ====================== DATA KOTA DI SIMPANAN ====================== */
  townData() {
    const st = this.st;
    if (!st.town || typeof st.town !== 'object') st.town = {};
    const T = st.town;
    if (!T.inv) T.inv = {};
    if (!T.met) T.met = {};
    if (!T.ev) T.ev = {};
    return T;
  },

  /** Di kota, payung harus dibeli dulu di Toko Rezeki Jaya. */
  hasUmbrella() {
    return !(this.scene && this.scene.def.city) || (this.townData().inv.payung || 0) > 0;
  },

  /** Penghitung kegiatan kota (untuk pencapaian). */
  townCount(k, n) {
    const T = this.townData();
    T.cnt = T.cnt || {};
    T.cnt[k] = (T.cnt[k] || 0) + (n || 1);
  },
  townHelped() {
    this.townCount('help');
    this.questEvent('warga', 1);
  },

  /* ====================== INISIALISASI ====================== */
  initCity() {
    this.city = { veh: [], peds: [], spawnT: {}, pedT: 0, t: 0, grid: null, honkT: 0, ambT: 0 };
    this.townData();
  },
  /** Grid pejalan kaki: ubin padat dari objek + jalan raya (kecuali zebra cross). */
  cityGrid() {
    const sc = this.scenes.yard;
    if (!sc) return null;
    const C = this.city;
    if (C.grid && C.gridSrc === sc) return C.grid;
    const g = new Uint8Array(sc.W * sc.H);
    for (let i = 0; i < g.length; i++) g[i] = sc.solid[i] || CITY_TILES[i] === CT.ROAD ? 1 : 0;
    C.grid = g;
    C.gridSrc = sc;
    return g;
  },

  /* ====================== LAMPU LALU LINTAS ====================== */
  /** Status lampu persimpangan i: { a: 'g'|'y'|'r', b: ... } (sumbu a = jalan mendatar). */
  tlState(i) {
    const T = 22;
    const t = (this.anim + i * 6) % T;
    if (t < 9) return { a: 'g', b: 'r' };
    if (t < 11) return { a: 'y', b: 'r' };
    if (t < 20) return { a: 'r', b: 'g' };
    return { a: 'r', b: 'y' };
  },

  /* ====================== KENDARAAN ====================== */
  spawnVehicle(lane, kind) {
    const C = this.city;
    const kinds = ['sedan', 'sedan', 'motor', 'motor', 'motor', 'angkot', 'pickup', 'motor', 'sedan'];
    kind = kind || kinds[Math.floor(Math.random() * kinds.length)];
    const K = VEH_KINDS[kind];
    const len = lane.axis === 'a' ? CITY_W : CITY_H;
    let pos = lane.dir > 0 ? -K.L - 0.5 : len + K.L + 0.5;
    const blocked = (x) => C.veh.some((v) => v.lane === lane && Math.abs(v.pos - x) < K.L + 2);
    // ambulans tetap datang: mundurkan titik muncul sampai jalurnya kosong
    if (kind === 'ambulans') for (let i = 0; i < 6 && blocked(pos); i++) pos -= lane.dir * (K.L + 2.5);
    if (blocked(pos)) return null;
    const v = { kind, col: K.cols[Math.floor(Math.random() * K.cols.length)], L: K.L, lane, pos, v: kind === 'motor' ? 3.4 + Math.random() * 0.8 : 2.4 + Math.random() * 0.8, cur: 0, siren: kind === 'ambulans' };
    v.cur = v.v;
    C.veh.push(v);
    return v;
  },
  /** Isi jalan dengan kendaraan saat pemain tiba di kota. */
  seedTraffic() {
    const C = this.city;
    C.veh.length = 0;
    for (const lane of CITY_LANES) {
      const len = lane.axis === 'a' ? CITY_W : CITY_H;
      for (let x = 4; x < len - 4; x += 9 + Math.random() * 8) {
        const v = this.spawnVehicle(lane);
        if (v) v.pos = x;
      }
    }
  },
  updateVehicles(dt) {
    const C = this.city;
    const t = this.st.time % 1440;
    const busy = t >= 360 && t < 1260 ? 1 : 0.35;
    for (const lane of CITY_LANES) {
      C.spawnT[lane.id] = (C.spawnT[lane.id] || Math.random() * 4) - dt;
      if (C.spawnT[lane.id] <= 0) {
        C.spawnT[lane.id] = (3 + Math.random() * 6) / busy;
        if (C.veh.filter((v) => v.lane === lane).length < 6) this.spawnVehicle(lane);
      }
    }
    const p = this.player;
    for (let i = C.veh.length - 1; i >= 0; i--) {
      const v = C.veh[i];
      const L = v.lane;
      const dir = L.dir;
      let target = v.v;
      const front = v.pos + (dir * v.L) / 2;
      // kendaraan di depan
      for (const u of C.veh) {
        if (u === v || u.lane !== L) continue;
        const gap = (u.pos - v.pos) * dir - (u.L + v.L) / 2;
        if (gap < 0) continue;
        if (gap < 0.7) target = 0;
        else if (gap < 2.2) target = Math.min(target, u.cur * 0.9);
      }
      // lampu lalu lintas
      CITY_X.forEach((X, xi) => {
        const cross = L.axis === 'a' ? L.c >= X.b0 && L.c <= X.b1 : L.c >= X.a0 && L.c <= X.a1;
        if (!cross) return;
        const lo = L.axis === 'a' ? X.a0 : X.b0;
        const hi = L.axis === 'a' ? X.a1 : X.b1;
        const stopLine = dir > 0 ? lo - 0.15 : hi + 0.15;
        const dist = (stopLine - front) * dir;
        const ph = this.tlState(xi)[L.axis];
        if (ph !== 'g' && dist > -0.05 && dist < 3 && !v.siren) target = dist < 0.25 ? 0 : Math.min(target, dist * 1.4);
      });
      // pejalan kaki & pemain di depan
      const obst = [];
      if (this.scene.id === 'yard') obst.push(p);
      if (this.cat && (this.cat.scene || 'yard') === 'yard') obst.push(this.cat);
      for (const q of C.peds) obst.push(q);
      for (const q of obst) {
        const along = L.axis === 'a' ? q.a : q.b;
        const side = L.axis === 'a' ? q.b : q.a;
        if (Math.abs(side - L.c) > 0.75) continue;
        const ahead = (along - front) * dir - (q===p&&this.mount63?VEH_KINDS[this.mount63].L/2:0);
        if (ahead > -0.2 && ahead < 1.6) {
          target = 0;
          if (q === p && !this.mount63 && (C.honkT -= dt) <= 0) {
            C.honkT = 2.5;
            this.audio.play('error');
            if (Math.random() < 0.5) this.toast('🚗 TIN TIN! Menyeberanglah lewat zebra cross saat lampu kendaraan merah.');
          }
        }
      }
      const acc = target > v.cur ? 2.6 : 8;
      v.cur += clamp(target - v.cur, -acc * dt, acc * dt);
      v.pos += dir * v.cur * dt;
      const len = L.axis === 'a' ? CITY_W : CITY_H;
      if (v.pos < -v.L - 2 || v.pos > len + v.L + 2) C.veh.splice(i, 1);
    }
  },

  /* ====================== WARGA (PEJALAN KAKI) ====================== */
  townLook(r) {
    const L = randomPatientLook('', r);
    L.sick = '';
    return L;
  },
  spawnPed(atDoor) {
    const C = this.city;
    const g = this.cityGrid();
    if (!g) return null;
    const t = this.st.time % 1440;
    const school = (t >= 380 && t < 430) || (t >= 720 && t < 780);
    let start;
    if (atDoor) {
      const B = CITY_BLD[Math.floor(Math.random() * CITY_BLD.length)];
      start = B.front;
    } else {
      const edges = [[0, 18], [0, 21], [0, 38], [0, 41], [51, 18], [51, 21], [51, 38], [51, 41], [22, 0], [25, 0], [22, 43], [25, 43]];
      start = edges[Math.floor(Math.random() * edges.length)];
    }
    if (g[start[1] * CITY_W + start[0]]) return null;
    let look = this.townLook(Math.random);
    if (school && Math.random() < 0.6) look.build = 'child';
    const kid = look.build === 'child';
    const sick = !kid && Math.random() < 0.13 ? TOWN_COMPLAINTS[Math.floor(Math.random() * TOWN_COMPLAINTS.length)] : null;
    let idt = null;
    if (sick && sick.parent) {
      // ibu yang anaknya sakit
      look.hairStyle = ['hijab', 'panjang', 'cepol'][Math.floor(Math.random() * 3)];
      look.beard = '';
    } else if (sick && PCL_CASE_BY_ID[sick.id]) {
      // warga yang sakit = calon pasien: identitas & penampilannya terbawa sampai klinik
      const c = PCL_CASE_BY_ID[sick.id];
      const id2 = patientIdentity(c, Math.random);
      if (!id2.child) {
        idt = id2;
        look = patientLookFor(c, id2, Math.random);
        look.mask = false;
      }
    }
    const fem = idt ? idt.sex === 'P' : /panjang|cepol|hijab|kuncir|poni/.test(look.hairStyle) || look.outfit === 'dress';
    const names = kid ? TOWN_NAMES_K : fem ? TOWN_NAMES_P : TOWN_NAMES_L;
    C.pid = (C.pid || 0) + 1;
    const ped = {
      id: C.pid, look, name: idt ? idt.name : names[Math.floor(Math.random() * names.length)], kid, idt,
      a: start[0] + 0.5, b: start[1] + 0.5, dir: 'down', path: [], walkT: 0, idle: 0, say: '', sayT: 0, greeted: false, sick,
    };
    this.pedPlan(ped, kid && school ? 'sekolah' : null);
    C.peds.push(ped);
    return ped;
  },
  /** Pilih tujuan berikutnya untuk warga. */
  pedPlan(ped, force) {
    const g = this.cityGrid();
    if (!g) return;
    const goals = [];
    if(!force&&ped.id%3===0){
      const hour=this.st.time/60;
      force=hour<8?'warung':hour<14?(ped.kid?'sekolah':['rsud','balai','toko','klinik'][ped.id%4]):hour<18?'toko':'warga'
    }
    if (force && CITY_BY[force]) goals.push(CITY_BY[force].front);
    else {
      const r = Math.random();
      if (r < 0.35) {
        const B = CITY_BLD[Math.floor(Math.random() * CITY_BLD.length)];
        goals.push(B.front);
        ped.enter = true;
      } else if (r < 0.6) {
        const spots = [[5, 24], [8, 26], [3, 27], [10, 27], [15, 25], [18, 25], [21, 25], [15, 29], [44, 26], [48, 26], [33, 28], [30, 25], [12, 15], [45, 16]];
        goals.push(spots[Math.floor(Math.random() * spots.length)]);
        ped.enter = false;
      } else {
        const edges = [[0, 18], [0, 21], [0, 38], [0, 41], [51, 18], [51, 21], [51, 38], [51, 41], [22, 0], [25, 0], [22, 43], [25, 43]];
        goals.push(edges[Math.floor(Math.random() * edges.length)]);
        ped.leaveEdge = true;
        ped.enter = false;
      }
    }
    if (force) ped.enter = true;
    const sa = clamp(Math.floor(ped.a), 0, CITY_W - 1);
    const sb = clamp(Math.floor(ped.b), 0, CITY_H - 1);
    const path = findPath(CITY_W, CITY_H, g, sa, sb, goals, true);
    ped.path = path ? path.slice(1) : [];
    if (!path) ped.gone = true;
  },
  updatePeds(dt) {
    const C = this.city;
    const t = this.st.time % 1440;
    const want = t >= 360 && t < 1080 ? 16 : t >= 1080 && t < 1320 ? 10 : 4;
    C.pedT -= dt;
    if (C.pedT <= 0) {
      C.pedT = 1.6 + Math.random() * 2;
      if (C.peds.length < want) this.spawnPed(Math.random() < 0.5);
    }
    const p = this.player;
    // sesekali anak terjatuh saat bermain (bisa ditolong dengan plester)
    C.fallT = (C.fallT == null ? 60 + Math.random() * 90 : C.fallT) - dt;
    if (C.fallT <= 0) {
      C.fallT = 120 + Math.random() * 150;
      const kid = C.peds.find((q) => q.kid && !q.hurt && !q.talk && Math.hypot(q.a - p.a, q.b - p.b) < 8);
      if (kid) {
        kid.hurt = true;
        kid.path = [];
        kid.idle = 40;
        kid.moving = false;
        kid.say = 'ADUH! LUTUTKU!';
        kid.sayT = 2.6;
        this.audio.play('error');
      }
    }
    for (let i = C.peds.length - 1; i >= 0; i--) {
      const q = C.peds[i];
      if (q.gone) {
        if (q.referTo) this.referArrive(q);
        C.peds.splice(i, 1);
        continue;
      }
      if (q.sayT > 0) q.sayT -= dt;
      if (q.talk) {
        q.faceT = (q.faceT || 0) - dt;
        if (q.faceT <= 0) q.talk = false;
        continue;
      }
      if (q.idle > 0) {
        q.idle -= dt;
        q.moving = false;
        if (q.idle <= 0) {
          q.hurt = false;
          this.pedPlan(q);
        }
        continue;
      }
      if (q.path && q.path.length) {
        q.moving = true;
        this.npcStep(q, dt, q.kid ? 1.5 : 1.15);
      } else {
        q.moving = false;
        if (q.enter || q.leaveEdge) {
          q.gone = true;
          continue;
        }
        q.idle = 3 + Math.random() * 8;
      }
      // menyapa saat dekat pemain
      if (this.scene.id === 'yard' && !q.greeted && Math.hypot(q.a - p.a, q.b - p.b) < 1.6) {
        q.greeted = true;
        q.say = q.sick ? 'DOK, BOLEH TANYA?' : q.kid ? 'HALO DOK!' : ['PAGI DOK!', 'HALO DOK!', 'SEHAT DOK?', 'MARI DOK!'][Math.floor(Math.random() * 4)];
        if (t >= 1080) q.say = q.kid ? 'HALO DOK!' : 'MALAM DOK!';
        q.sayT = 2.2;
      }
    }
  },

  /* ====================== PEDAGANG & PENJAGA ====================== */
  /** Penjaga toko/lapak (digambar statis; aktif saat jam buka). */
  townVendors() {
    if (this._vendors) return this._vendors;
    const mk = (seed, o) => {
      const r = mulberry32(seed);
      const look = this.townLook(r);
      look.build = 'adult';
      return Object.assign({ look, dir: 'down', walkT: 0 }, o);
    };
    const V = [];
    const sc = SCENE_DEFS.yard;
    void sc;
    // lapak pasar: penjual berdiri di belakang lapak (b − 0.55)
    for (const o of cityLayout(this.st).filter((x) => x.stall)) V.push(mk(o.a * 7 + o.b, { scene: 'yard', a: o.a + 1, b: o.b - 0.45, shop: o.stall }));
    for (const o of cityLayout(this.st).filter((x) => x.cart)) V.push(mk(o.a * 11 + o.b, { scene: 'yard', a: o.a + 1, b: o.b - 0.45, shop: o.cart }));
    this._vendors = V;
    return V;
  },
  /** Penjaga di dalam gedung kota (memakai sistem staff agar ikut animasi & sapaan). */
  townStaff() {
    const add = (id, scene, a, b, look, name, o) => Object.assign({ id, scene, a, b, dir: 'down', look, name, say: '', sayT: 0, t: Math.random() * 3, walkT: 0, town: true }, o || {});
    // warga pengunjung (hanya tampil pada jamnya)
    const npc = (n, scene, a, b, dir, kind, hours, seed) => {
      const r = mulberry32(seed);
      const look = this.townLook(r);
      look.build = kind === 'kid' ? 'child' : 'adult';
      if (kind === 'ibu') {
        look.hairStyle = ['hijab', 'panjang', 'cepol'][seed % 3];
        if (look.outfit !== 'dress' && seed % 2) look.outfit = 'dress';
      }
      if (kind === 'kid') {
        look.outfit = 'casual';
        look.top = '#f4f6fa';
        look.bottom = seed % 2 ? '#c0392b' : '#2f6fd0';
      }
      const name = kind === 'kid' ? TOWN_NAMES_K[seed % TOWN_NAMES_K.length] : kind === 'ibu' ? TOWN_NAMES_P[seed % TOWN_NAMES_P.length] : TOWN_NAMES_L[seed % TOWN_NAMES_L.length];
      return add('n_' + scene + '_' + n, scene, a, b, look, name, { dir, hours, kind, npc: true });
    };
    const extra = [
      npc(1, 'sekolah', 1.5, 3.45, 'up', 'kid', [420, 720], 11),
      npc(2, 'sekolah', 2.5, 3.45, 'up', 'kid', [420, 720], 12),
      npc(3, 'sekolah', 4.5, 3.45, 'up', 'kid', [420, 720], 13),
      npc(4, 'sekolah', 1.5, 5.45, 'up', 'kid', [420, 720], 14),
      npc(5, 'sekolah', 3.5, 5.45, 'up', 'kid', [420, 720], 15),
      npc(6, 'sekolah', 9.5, 6.45, 'up', 'kid', [450, 720], 16),
      npc(1, 'balai', 2.5, 6.35, 'up', 'ibu', [480, 720], 21),
      npc(2, 'balai', 4.5, 6.35, 'up', 'ibu', [480, 720], 22),
      npc(3, 'balai', 3.4, 3.2, 'up', 'kid', [480, 720], 23),
      npc(1, 'warung', 1.6, 4.4, 'up', 'pak', [660, 840], 31),
      npc(2, 'warung', 6.6, 6.4, 'up', 'ibu', [1080, 1230], 32),
      npc(3, 'warung', 5.6, 4.4, 'up', 'pak', [360, 480], 33),
      npc(1, 'rsud', 3.5, 4.4, 'down', 'pak', [420, 1260], 41),
      npc(2, 'rsud', 2.5, 6.35, 'up', 'ibu', [480, 1140], 42),
      npc(1, 'apotek', 4.5, 3.45, 'up', 'ibu', [480, 1200], 51),
      npc(1, 'toko', 2.5, 1.45, 'up', 'pak', [420, 1260], 61),
      npc(2, 'toko', 5.5, 5.4, 'right', 'kid', [900, 1080], 62),
    ];
    for(let i=0;i<12;i++){
      const scene='reg61_'+i;
      extra.push(npc(1,scene,3.5,2.5,'right',i%2?'ibu':'pak',[360,1080],80+i),
                 npc(2,scene,7.5,6.5,'up',i===0?'kid':'pak',[480,1260],98+i));
      if(pc6.annex62[i])extra.push(npc(3,'annex62_'+i,4.5,2.5,'left','ibu',[360,1140],120+i));
    }
    return extra.concat([
      add('t_toko', 'toko', 6.9, 3.45, { skin: SKIN_TONES[2], hair: HAIR_COLORS[0], hairStyle: 'cepak', outfit: 'casual', top: '#d8443c', bottom: '#2f3242', shoe: '#3a2a2a' }, 'Pak Bambang'),
      add('t_apotek', 'apotek', 5.5, 1.45, { skin: SKIN_TONES[1], hair: '#6c9a5a', hairStyle: 'hijab', outfit: 'coat' }, 'Apt. Rina'),
      add('t_warung', 'warung', 3.0, 1.45, { skin: SKIN_TONES[3], hair: '#c45a7a', hairStyle: 'hijab', outfit: 'dress', top: '#f0c050' }, 'Bu Tini'),
      add('t_guru', 'sekolah', 4.5, 1.3, { skin: SKIN_TONES[2], hair: HAIR_COLORS[1], hairStyle: 'pendek', outfit: 'casual', top: '#f4f6fa', bottom: '#2f3242', glasses: true }, 'Bu Guru Wati'),
      add('t_kader', 'balai', 3.5, 2.45, { skin: SKIN_TONES[2], hair: '#e0a040', hairStyle: 'hijab', outfit: 'casual', top: '#ff8fb5', bottom: '#3f5a8c' }, 'Kader Posyandu'),
      add('t_rsud', 'rsud', 8.5, 1.5, { skin: SKIN_TONES[1], hair: HAIR_COLORS[0], hairStyle: 'cepol', outfit: 'nurse', hat: 'nursecap' }, 'Petugas Informasi'),
      add('t_ani', 'rumahwarga', 5.2, 3.5, { skin: SKIN_TONES[3], hair: '#4f7fbf', hairStyle: 'hijab', outfit: 'dress', top: '#5aa0d8' }, 'Bu Ani'),
    ]);
  },
  /** Staf/warga di gedung kota sedang ada (jam tampil)? */
  staffHere(s) {
    return !s.hours || townTimeOk(s.hours, this.st.time % 1440);
  },
  /** Sapaan/obrolan singkat dengan penjaga & warga di dalam gedung. */
  talkStaff(s) {
    const t = this.st.time % 1440;
    const L = {
      t_toko: 'Pak Bambang: "Kalau butuh payung, di sini ada, Dok. Musim hujan sudah dekat."',
      t_apotek: 'Apt. Rina: "Antibiotik tetap harus dengan resep dokter ya, Dok. Kami juga bantu edukasi pasien."',
      t_warung: 'Bu Tini: "Makan dulu, Dok, biar kuat praktiknya! Sotonya masih panas."',
      t_guru: 'Bu Guru Wati: "Terima kasih sudah bantu UKS, Dok. Anak-anak sekarang rajin cuci tangan."',
      t_kader: 'Kader: "Posyandu Mawar buka hari ke-2 & ke-5 tiap pekan pukul 08.00–12.00, Dok."',
      t_rsud: 'Petugas: "Rujukan dari klinik Dokter langsung kami arahkan ke poli spesialis."',
      t_ani: this.townEvents().warga && this.townData().ev.hv !== this.st.day ? 'Bu Ani: "Ada keluarga saya yang sakit di kamar, Dok. Mohon diperiksa..."' : 'Bu Ani: "Terima kasih sudah mampir, Dok. Silakan diminum tehnya."',
    };
    let line = L[s.id];
    if (!line && s.kind === 'kid') line = s.name + ': "' + (s.scene === 'sekolah' ? ['Dok, tadi pelajaran gizi seimbang!', 'Aku sudah sikat gigi pagi ini, Dok!', 'Dok, mata minus itu karena main HP terus ya?'][s.id.length % 3] : 'Halo, Dok! Aku beli permen, hehe.') + '"';
    if (!line && s.kind === 'ibu') line = s.name + ': "' + (s.scene === 'balai' ? 'Anak saya jadwal imunisasi hari ini, Dok. Bulan lalu timbangannya naik!' : s.scene === 'rsud' ? 'Saya menunggu suami kontrol di poli jantung, Dok.' : 'Mau beli oralit, Dok, anak saya agak mencret.') + '"';
    if (!line) line = s.name + ': "' + (s.scene === 'warung' ? (t < 600 ? 'Sarapan dulu sebelum kerja, Dok.' : 'Habis kerja lapar, Dok. Pecelnya juara!') : s.scene === 'rsud' ? 'Antre poli penyakit dalam, Dok. Pakai BPJS.' : 'Belanja kebutuhan dapur, Dok.') + '"';
    s.say = s.kind === 'kid' ? 'HALO DOK!' : 'PAGI DOK!';
    if (t >= 660) s.say = s.kind === 'kid' ? 'HALO DOK!' : t >= 1080 ? 'MALAM DOK!' : 'SIANG DOK!';
    s.sayT = 2;
    this.audio.play('bubble');
    this.toast(line);
  },

  /* ====================== UPDATE PER FRAME ====================== */
  updateCity(dt) {
    if (!this.city) this.initCity();
    const C = this.city;
    const inCity = this.scene.id === 'yard';
    if (inCity && !C.seeded) {
      C.seeded = true;
      this.seedTraffic();
      for (let i = 0; i < 10; i++) {
        const q = this.spawnPed(true);
        if (q && q.path && q.path.length > 3) {
          const k = Math.floor(Math.random() * (q.path.length - 1));
          q.a = q.path[k][0] + 0.5;
          q.b = q.path[k][1] + 0.5;
          q.path = q.path.slice(k + 1);
        }
      }
    }
    if (!inCity) {
      if (C.seeded) {
        // pemain meninggalkan jalan: warga yang sedang menuju klinik langsung tiba
        for (const q of C.peds) if (q.referTo) this.referArrive(q);
        C.peds.length = 0;
      }
      C.seeded = false;
      if (this.scene.def.town) this.updateTownGreet();
      return;
    }
    // lampu lalu lintas
    const sc = this.scene;
    for (const o of sc.objects) if (o.role === 'tl') o.data.ph = this.tlState(o.tl || 0)[o.a === 26 ? 'b' : 'a'];
    this.updateVehicles(dt);
    this.updatePeds(dt);
    // basah kuyup tanpa payung saat hujan
    const W = this.wx;
    if (W && W.rain > 0.4 && this.player.moving && !this.townData().inv.payung) {
      C.wetT = (C.wetT || 0) + dt;
      if (C.wetT > 25) {
        C.wetT = 0;
        if (this.st.energy > 5) {
          this.st.energy -= 2;
          this.floatText('-2 ENERGI (BASAH)', '#9fc7e8');
          if (!this._wetTip) {
            this._wetTip = true;
            this.toast('☔ Kehujanan! Beli payung di Toko Rezeki Jaya supaya energimu tidak terkuras.');
          }
        }
      }
    }
  },

  /** Penjaga gedung menyapa saat pemain mendekat (sekali per kunjungan). */
  updateTownGreet() {
    const sc = this.scene;
    if (this._greetScene !== sc.id) {
      this._greetScene = sc.id;
      for (const s of this.staff) s.greetedVisit = false;
    }
    const p = this.player;
    const W = { t_toko: 'MONGGO DOK!', t_apotek: 'SELAMAT DATANG!', t_warung: 'MONGGO MAKAN DOK!', t_guru: 'SELAMAT DATANG DOK!', t_kader: 'MARI DOK!', t_rsud: 'SELAMAT DATANG!', t_ani: 'SILAKAN MASUK DOK!' };
    for (const s of this.staff) {
      if (s.scene !== sc.id || s.greetedVisit || !this.staffHere(s)) continue;
      if (Math.hypot(s.a - p.a, s.b - p.b) > 2.6) continue;
      s.greetedVisit = true;
      const w = W[s.id] || (s.kind === 'kid' && Math.random() < 0.6 ? 'HALO DOK!' : '');
      if (!w) continue;
      s.say = w;
      s.sayT = 2.2;
    }
  },

  /* ====================== GAMBAR ====================== */
  /** Tambahkan kendaraan, warga & pedagang ke daftar gambar (dipanggil collectDrawables). */
  cityDrawables(out, view) {
    const C = this.city;
    if (!C || this.scene.id !== 'yard') return;
    const vis = (x0, y0, x1, y1) => !view || (x1 >= view[0] && x0 <= view[2] && y1 >= view[1] && y0 <= view[3]);
    for (const v of C.veh) {
      const L = v.lane;
      const alongA = L.axis === 'a';
      const a0 = alongA ? v.pos - v.L / 2 : L.c - 0.5;
      const b0 = alongA ? L.c - 0.5 : v.pos - v.L / 2;
      const s = getVehicleSprite(v.kind, v.col,!alongA,L.dir<0);
      const X = isoX(a0, b0);
      const Y = isoY(a0, b0, 0);
      const wx0 = X - s.ox;
      const wy0 = Y - s.oy;
      if (!vis(wx0, wy0, wx0 + s.w, wy0 + s.h)) continue;
      out.push({
        a0, a1: alongA ? a0 + v.L : a0 + 1, b0, b1: alongA ? b0 + 1 : b0 + v.L, z0: 0, z1: 24,
        wx0, wy0, wx1: wx0 + s.w, wy1: wy0 + s.h, veh: v,
        draw: (ctx) => {
          ctx.drawImage(s.canvas, Math.round(wx0 + this.offX), Math.round(wy0 + this.offY));
          if (v.siren && Math.floor(this.anim * 6) % 2) {
            const [hx, hy] = [isoX(a0 + (alongA ? v.L / 2 : 0.5), b0 + (alongA ? 0.5 : v.L / 2)), isoY(a0 + (alongA ? v.L / 2 : 0.5), b0 + (alongA ? 0.5 : v.L / 2), 27)];
            ctx.fillStyle = 'rgba(255,60,60,0.85)';
            ctx.fillRect(Math.round(hx + this.offX) - 2, Math.round(hy + this.offY) - 2, 4, 3);
          }
        },
      });
    }
    for (const q of C.peds) {
      const d = this.charDrawable(q, q.look, this.walkFrame(q, q.moving), false);
      if (vis(d.wx0, d.wy0, d.wx1, d.wy1)) out.push(d);
    }
    const t = this.st.time % 1440;
    for (const vd of this.townVendors()) {
      const S = TOWN_SHOPS[vd.shop];
      if (!S || !townTimeOk(S.open, t)) continue;
      const d = this.charDrawable(vd, vd.look, Math.floor(this.anim * 0.7 + vd.a) % 7 === 0 ? 4 : 0, false);
      if (vis(d.wx0, d.wy0, d.wx1, d.wy1)) out.push(d);
    }
  },
  /** Teks sapaan warga di atas kepala & tanda keluhan. */
  drawCityOverlays(ctx) {
    const sc = this.scene;
    if (sc.def.town) {
      for (const s of this.staff) {
        if (s.scene !== sc.id || s.sayT <= 0) continue;
        drawPixelText(ctx, s.say, Math.round(isoX(s.a, s.b) + this.offX), Math.round(isoY(s.a, s.b) + this.offY - 36), '#ffffff', OUTLINE_COL, 'center');
      }
      this.drawHomeVisitMark(ctx);
      return;
    }
    if (sc.id !== 'yard' || !this.city) return;
    for (const q of this.city.peds) {
      const x = Math.round(isoX(q.a, q.b) + this.offX);
      const y = Math.round(isoY(q.a, q.b) + this.offY);
      if (q.sayT > 0) drawPixelText(ctx, q.say, x, y - 38, '#ffffff', OUTLINE_COL, 'center');
      else if (q.hurt) ctx.drawImage(getBubble('wound', null).canvas, x - 7, y - 44 + Math.round(Math.sin(this.anim * 4 + q.id)));
      else if (q.sick && !q.helped) ctx.drawImage(getBubble('thermo', null).canvas, x - 7, y - 44 + Math.round(Math.sin(this.anim * 3 + q.id)));
    }
    // ikon acara di pintu gedung
    const ev = this.townEvents();
    for (const k of Object.keys(ev)) {
      if (!ev[k]) continue;
      const B = CITY_BY[k];
      if (!B) continue;
      const x = Math.round(isoX(B.pa, B.b + B.d) + this.offX);
      const y = Math.round(isoY(B.pa, B.b + B.d, 46) + this.offY + Math.sin(this.anim * 3));
      ctx.drawImage(getBubble(k === 'balai' ? 'heart' : k === 'sekolah' ? 'book' : 'house', null).canvas, x - 7, y - 16);
    }
  },

  /* ====================== INTERAKSI ====================== */
  /** Aksi untuk objek di kota & gedung kota (dipanggil objAction sebelum switch umum). */
  townAction(o) {
    const sc = this.scene;
    const D = o.def;
    const t = this.st.time % 1440;
    if (o.bld) {
      const ex = sc.def.exits.find((e) => e.bld === o.bld);
      if (ex) return { label: ex.label, fn: () => this.walkAndInteract({ kind: 'exit', ex, act: this.exitAct(ex) }) };
      return { label: 'Lihat ' + D.name, fn: () => this.inspect(o) };
    }
    if (o.shop || o.stall || o.cart) {
      const id = o.shop || o.stall || o.cart;
      const S = TOWN_SHOPS[id];
      if (!S) return null;
      if (!townTimeOk(S.open, t)) return { label: S.name + ' (tutup)', fn: () => this.toast(S.name + ' buka pukul ' + fmtClock(S.open[0]) + '–' + fmtClock(S.open[1]) + '.') };
      if (D.interact === 'eat_warung') return { label: 'Makan di Warung', fn: () => this.openTownShop(id) };
      return { label: (o.stall || o.cart ? 'Beli di ' : 'Belanja di ') + S.name, fn: () => this.openTownShop(id) };
    }
    switch (o.role) {
      case 'cek_tensi':
        return { label: 'Latihan Ukur Tensi (gratis)', fn: () => this.startMG('tensi') };
      case 'cek_bb':
        return { label: 'Timbang Badan', fn: () => this.selfCheck() };
      case 'uks':
      case 'uks_bed':
        return { label: 'Penjaringan Kesehatan UKS', fn: () => this.openUKS() };
      case 'posyandu':
        return { label: 'Bantu Posyandu', fn: () => this.openPosyandu() };
      case 'rsud_info':
        return { label: 'Meja Informasi RSUD', fn: () => this.openRSUD() };
      case 'rsud_board':
        return { label: 'Papan Informasi', fn: () => this.toast('Jadwal poli spesialis: Penyakit Dalam, Anak, Obgin, Bedah, Saraf, Mata, THT, Kulit, Jiwa — Senin–Sabtu 08.00–14.00.') };
      case 'hv_bed':
      case 'hv_sofa':
        return this.homeVisitAction(o);
    }
    switch (D.interact) {
      case 'halte':
        return { label: 'Halte & Ojek (Peta Kota)', fn: () => this.openTownMap() };
      case 'trash':
        return { label: 'Pilah Sampah', fn: () => this.toast('♻️ Hijau = organik (sisa makanan, daun), kuning = anorganik (plastik, kaleng). Sampah terpilah = lingkungan sehat, nyamuk berkurang.') };
      case 'look':
        if (o.type === 'fountain_big') return { label: 'Lempar Koin ke Air Mancur', fn: () => this.wishCoin() };
        return this.lookAct(o);
    }
    if (TOWN_PASS.includes(D.interact)) return null;
    if (sc.def.town && D.interact) return this.lookAct(o);
    return null;
  },
  /** "Lihat": deskripsi benda/gedung. */
  lookAct(o) {
    return { label: 'Lihat ' + o.def.name, fn: () => this.inspect(o), look: true };
  },
  inspect(o) {
    const D = o.def;
    let txt = (LOOK_TEXT[o.type] && LOOK_TEXT[o.type][baseVar(o.variant) || '']) || D.desc || LOOK_DESC[o.type] || D.name + '.';
    if (o.bld) {
      const B = CITY_BY[o.bld];
      const S = TOWN_SHOPS[o.bld];
      if (S) txt += ' Buka ' + fmtClock(S.open[0]) + '–' + fmtClock(S.open[1]) + '.';
      if (B && B.to) txt += ' Pintu masuk di bagian depan.';
    }
    this.audio.play('bubble');
    this.toast(txt);
  },
  wishCoin() {
    if (!this.spend(1)) return;
    this.audio.play('coin');
    const T = this.townData();
    const day = this.st.day;
    if (T.wish === day) {
      this.toast('🪙 Plung! Sudah membuat permohonan hari ini — semoga pasienmu sehat semua.');
      return;
    }
    T.wish = day;
    if (Math.random() < 0.25) {
      const c = 5 + Math.floor(Math.random() * 16);
      this.addCoins(c, true);
      this.toast('✨ Plung! Beruntung: kamu menemukan ' + c + ' koin di tepi kolam. (Sekali sehari)', 'good');
    } else this.toast('🪙 Plung! Semoga harimu lancar, Dok. (Sekali sehari)');
  },
  selfCheck() {
    const st = this.st;
    const max = maxEnergy(st);
    this.audio.play('diag');
    this.toast('⚖️ Hasil cek mandiri: kondisi prima. Energi ' + Math.round(st.energy) + '/' + max + '. Jangan lupa makan teratur, Dok.');
  },

  /* ====================== BELANJA & TAS ====================== */
  openTownShop(id) {
    const S = TOWN_SHOPS[id];
    if (!S) return;
    const st = this.st;
    const T = this.townData();
    this.openPanel('townshop', S.name, 'cart', (b, pnl) => {
      const hi = h('div', 'pcl-town-hi');
      hi.append(h('span', 'pcl-town-who', S.who), h('span', null, '“' + S.hi + '”'));
      b.appendChild(hi);
      b.appendChild(h('div', 'pcl-town-coins', '🪙 Koinmu: ' + fmtNum(st.coins) + ' · ⚡ Energi ' + Math.round(st.energy) + '/' + maxEnergy(st)));
      const list = h('div', 'pcl-town-goods');
      for (const gid of S.goods) {
        const G = TOWN_GOODS[gid];
        const row = h('div', 'pcl-town-good');
        row.appendChild(h('div', 'pcl-town-gic', G.ic));
        const tx = h('div', 'pcl-town-gtx');
        tx.append(h('div', 'pcl-town-gn', G.name), h('div', 'pcl-town-gd', G.desc + (G.en ? ' (+' + G.en + ' energi)' : '')));
        row.appendChild(tx);
        const have = T.inv[gid] || 0;
        if (have && !G.eat) row.appendChild(h('div', 'pcl-town-have', '×' + have));
        const bt = this.btn((G.eat ? 'Makan · ' : 'Beli · ') + G.price, 'pcl-btn-primary pcl-btn-sm', () => {
          if (!this.spend(G.price)) return;
          this.audio.play('coin');
          if (G.eat) {
            this.audio.play('drink');
            this.addEnergy(G.en || 0);
            this.toast('😋 ' + G.name + ' habis! Energi pulih.');
            this.questEvent && this.questEvent('earn', 0);
          } else if (G.decor) {
            st.house.inv[G.decor] = (st.house.inv[G.decor] || 0) + 1;
            this.toast('💐 ' + G.name + ' dibawa pulang — tata di rumah lewat mode dekorasi.', 'good');
          } else {
            T.inv[gid] = (T.inv[gid] || 0) + 1;
            this.toast('🛍️ ' + G.name + ' masuk tas.');
          }
          T.spent = (T.spent || 0) + G.price;
          this.townCount('buy');
          this.questEvent('belanja', 1);
          this.requestSave();
          pnl.refresh();
        });
        row.appendChild(bt);
        list.appendChild(row);
      }
      b.appendChild(list);
      const row = h('div', 'pcl-row pcl-end');
      row.appendChild(this.btn('Lihat Tas', 'pcl-btn-ghost', () => this.openBag(), 'bag'));
      row.appendChild(this.btn('Selesai', 'pcl-btn-primary', () => this.closePanel()));
      b.appendChild(row);
    });
  },
  openBag() {
    const T = this.townData();
    this.openPanel('bag', 'Tas Belanja', 'bag', (b, pnl) => {
      const ids = Object.keys(T.inv).filter((k) => T.inv[k] > 0 && TOWN_GOODS[k]);
      if (!ids.length) b.appendChild(h('p', 'pcl-p', 'Tas masih kosong. Belanja di Toko Rezeki Jaya, Apotek, Pasar (pagi), atau gerobak jajanan (sore–malam).'));
      const list = h('div', 'pcl-town-goods');
      for (const k of ids) {
        const G = TOWN_GOODS[k];
        const row = h('div', 'pcl-town-good');
        row.appendChild(h('div', 'pcl-town-gic', G.ic));
        const tx = h('div', 'pcl-town-gtx');
        tx.append(h('div', 'pcl-town-gn', G.name + ' ×' + T.inv[k]), h('div', 'pcl-town-gd', G.desc));
        row.appendChild(tx);
        if (G.en || G.buff) {
          row.appendChild(this.btn(G.en && !G.buff ? 'Makan/Minum' : 'Pakai', 'pcl-btn-primary pcl-btn-sm', () => {
            this.useGood(k);
            pnl.refresh();
          }));
        } else if (G.tool) row.appendChild(h('span', 'pcl-town-have', 'otomatis dipakai'));
        else if (G.cook) row.appendChild(h('span', 'pcl-town-have', 'bahan masak'));
        else if (G.gift) row.appendChild(h('span', 'pcl-town-have', 'untuk hadiah'));
        list.appendChild(row);
      }
      b.appendChild(list);
      b.appendChild(h('div', 'pcl-muted pcl-small', 'Payung otomatis dipakai saat hujan di kota. Permen & oralit bisa dibagikan ke warga yang kamu tolong.'));
    });
  },
  useGood(k) {
    const T = this.townData();
    const G = TOWN_GOODS[k];
    if (!G || !(T.inv[k] > 0)) return;
    const st = this.st;
    T.inv[k]--;
    this.audio.play('drink');
    if (G.en) this.addEnergy(G.en);
    if (G.buff) {
      st.buff = st.buff || {};
      st.buff[G.buff] = true;
      this.toast(G.buff === 'kopi' ? '☕ Segar! Langkahmu lebih ringan hari ini.' : '🍊 Badan segar! Pemeriksaan lebih cepat hari ini.', 'good');
    } else this.toast('😋 ' + G.name + ' — nikmat!');
    this.requestSave();
  },

  /* ====================== BERBICARA DENGAN WARGA ====================== */
  talkTo(q) {
    const st = this.st;
    const T = this.townData();
    q.talk = true;
    q.faceT = 6;
    q.dir = 'down';
    const t = st.time % 1440;
    const W = this.wx;
    const pool = W && W.rain > 0.3 ? TOWN_TALK.hujan : t < 660 ? TOWN_TALK.pagi : t < 900 ? TOWN_TALK.siang : t < 1110 ? TOWN_TALK.sore : TOWN_TALK.malam;
    const line = q.hurt ? 'Huhu... Dok, lututku lecet waktu main perosotan. Perih...' : q.sick && !q.helped ? q.sick.line : q.kid ? ['Dok, tadi di sekolah belajar cuci tangan 6 langkah!', 'Dok, aku mau jadi dokter juga!', 'Dok, kucing oren itu punya Dokter ya?'][q.id % 3] : pool[q.id % pool.length];
    this.openPanel('talk', q.name, 'note', (b) => {
      const box = h('div', 'pcl-town-talk');
      const av = makeCanvas(CHAR_W, 15);
      av.getContext('2d').drawImage(getHeadSprite(q.look).canvas, 0, 0);
      av.className = 'pcl-town-av';
      box.append(av, h('div', 'pcl-town-line', line));
      b.appendChild(box);
      const row = h('div', 'pcl-row pcl-wrap pcl-end');
      if (q.hurt) {
        const has = (T.inv.plester || 0) > 0;
        row.appendChild(this.btn(has ? 'Bersihkan & pasang plester' : 'Bersihkan luka dengan air', 'pcl-btn-primary', () => {
          q.hurt = false;
          q.idle = 1.5;
          this.townHelped();
          if (has) {
            T.inv.plester--;
            st.rep = clamp(st.rep + 1, 0, 999);
            this.gainXP(5);
            this.toast('🩹 Luka lecet dibilas air mengalir, lalu ditutup plester. Luka dalam/kotor (tanah, karat) perlu ke klinik untuk cek tetanus. Reputasi +1.', 'good');
          } else {
            this.gainXP(2);
            this.toast('💧 Luka dibilas air mengalir sampai bersih. Tip: beli plester di Apotek untuk berjaga-jaga.');
          }
          q.say = 'MAKASIH DOK!';
          q.sayT = 2.5;
          this.requestSave();
          this.closePanel();
        }, 'wound'));
      } else if (q.sick && !q.helped) {
        const g = q.sick.give;
        if (g && (T.inv[g] || 0) > 0) {
          row.appendChild(this.btn(g === 'oralit' ? 'Beri oralit + cara membuatnya' : 'Beri masker + etika batuk', 'pcl-btn-soft', () => {
            T.inv[g]--;
            q.helped = true;
            this.townHelped();
            st.rep = clamp(st.rep + 1, 0, 999);
            this.gainXP(5);
            if (g === 'masker') q.look = Object.assign({}, q.look, { mask: true });
            this.toast(g === 'oralit' ? '🧂 1 sachet oralit dilarutkan dalam 200 mL air matang, diminum sedikit-sedikit tiap habis mencret; ASI/makan tetap lanjut. Segera ke klinik bila lemas, malas minum, atau BAB berdarah. Reputasi +1.' : '😷 Masker dipakai selama batuk-pilek, batuk ditutup lengan atas, sering cuci tangan. Ke klinik bila sesak atau demam >3 hari. Reputasi +1.', 'good');
            q.say = 'TERIMA KASIH DOK!';
            q.sayT = 2.5;
            this.requestSave();
            this.closePanel();
          }, g === 'oralit' ? 'drop' : 'lungs'));
        }
        row.appendChild(this.btn('Ajak periksa ke klinik', 'pcl-btn-primary', () => {
          q.helped = true;
          const c = PCL_CASE_BY_ID[q.sick.id];
          if (c) {
            this.townHelped();
            st.rep = clamp(st.rep + 1, 0, 999);
            this.gainXP(5);
            q.referTo = c.id;
            q.idle = 0;
            q.talk = false;
            this.pedPlan(q, 'klinik');
            this.toast('🤝 ' + q.name + ' berjalan ke klinik' + (this.clinicOpenNow() ? ' dan akan mendaftar di lobi.' : ' — poli buka pukul 07.00, ia datang sebagai pasien pertama.') + ' Reputasi +1.', 'good');
          }
          q.say = 'TERIMA KASIH DOK!';
          q.sayT = 2.5;
          this.closePanel();
        }, 'cross'));
        row.appendChild(this.btn('Beri nasihat singkat', 'pcl-btn-ghost', () => {
          q.helped = true;
          this.townHelped();
          this.gainXP(3);
          this.toast('💬 Kamu menyarankan ' + q.name + ' istirahat, minum cukup, dan ke klinik bila tidak membaik.');
          this.closePanel();
        }));
      } else if (q.kid && (T.inv.permen || 0) > 0 && !q.gift) {
        row.appendChild(this.btn('Beri permen', 'pcl-btn-primary', () => {
          T.inv.permen--;
          q.gift = true;
          st.rep = clamp(st.rep + 1, 0, 999);
          q.say = 'ASYIK! MAKASIH DOK!';
          q.sayT = 2.5;
          this.toast('🍬 ' + q.name + ' senang sekali. Jangan lupa sikat gigi ya!', 'good');
          this.closePanel();
        }));
      }
      row.appendChild(this.btn('Sampai jumpa', 'pcl-btn-ghost', () => this.closePanel()));
      b.appendChild(row);
    });
    T.met[q.name] = (T.met[q.name] || 0) + 1;
  },
  /** Warga rujukan tiba di klinik → menjadi pasien poli (identitas & penampilannya sama). */
  referArrive(q) {
    const id = q.referTo;
    q.referTo = null;
    const c = PCL_CASE_BY_ID[id];
    if (!c) return;
    this.practiceQueue = (this.practiceQueue || []).filter((x) => x !== id).concat([id]);
    if (q.idt) {
      this._refer = this._refer || {};
      this._refer[id] = { idt: q.idt, look: q.look };
    }
    if (this.clinicOpenNow()) this.spawnPoli(true);
  },
  /** Warga terdekat yang bisa diajak bicara. */
  nearestPed(maxD) {
    const C = this.city;
    if (!C || this.scene.id !== 'yard') return null;
    const p = this.player;
    let best = null;
    let bd = maxD || 1.1;
    for (const q of C.peds) {
      const d = Math.hypot(q.a - p.a, q.b - p.b);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best ? { q: best, d: bd } : null;
  },

  /* ====================== PETA KOTA & OJEK ====================== */
  openTownMap() {
    const st = this.st;
    this.openPanel('townmap', 'Peta Kota Sentosa', 'map', (b) => {
      const cv = makeCanvas(CITY_W * 6, CITY_H * 6, true);
      const g = cv.getContext('2d');
      const col = { [CT.GRASS]: '#7cc45a', [CT.ROAD]: '#5a6068', [CT.WALK]: '#c6c0b4', [CT.PLAZA]: '#d8d2c4', [CT.PATH]: '#c9b48a', [CT.FIELD]: '#5fae48', [CT.PARK]: '#86cf62', [CT.CROSS]: '#e8e8e8', [CT.LOT]: '#6a7078', [CT.SAND]: '#e8d4a0', [CT.SOIL]: '#8a6a4a', [CT.MARKET]: '#c8c2b6' };
      for (let a = 0; a < CITY_W; a++) for (let bb = 0; bb < CITY_H; bb++) {
        g.fillStyle = col[CITY_TILES[bb * CITY_W + a]] || '#7cc45a';
        g.fillRect(a * 6, bb * 6, 6, 6);
      }
      const bcol = { klinik: '#3fb6b0', apotek: '#4fae5c', rumah: '#d9925a', warga: '#9cc7e0', rsud: '#2f6fd0', warung: '#c99a5a', toko: '#f39a3d', sekolah: '#c0392b', balai: '#c0577a' };
      for (const B of CITY_BLD) {
        g.fillStyle = bcol[B.id] || '#888';
        g.fillRect(B.a * 6, B.b * 6, B.w * 6, B.d * 6);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(B.a * 6, (B.b + B.d) * 6 - 2, B.w * 6, 2);
      }
      if (this.scene.id === 'yard') {
        const p = this.player;
        g.fillStyle = '#ffffff';
        g.fillRect(p.a * 6 - 4, p.b * 6 - 4, 8, 8);
        g.fillStyle = '#e5484d';
        g.fillRect(p.a * 6 - 3, p.b * 6 - 3, 6, 6);
      }
      cv.className = 'pcl-town-map';
      b.appendChild(cv);
      b.appendChild(h('div', 'pcl-muted pcl-small', 'Peta ini diproyeksikan dari atas (utara = atas). Kotak merah = posisimu. Ojek: ' + OJEK_FARE + ' koin, 10 menit.'));
      const list = h('div', 'pcl-town-dest');
      for (const B of CITY_BLD) {
        const S = TOWN_SHOPS[B.id];
        const row = h('div', 'pcl-town-drow');
        const sw = h('span', 'pcl-town-sw');
        sw.style.background = bcol[B.id];
        row.append(sw, h('span', 'pcl-town-dn', ITEMS[B.type].name.replace(/ \(.*\)$/, '')), h('span', 'pcl-town-dh', S ? fmtClock(S.open[0]) + '–' + fmtClock(S.open[1]) : B.id === 'klinik' ? 'Poli 07:00–21:00' : B.id === 'rsud' ? '24 jam' : ''));
        row.appendChild(this.btn('Ojek ke sini', 'pcl-btn-soft pcl-btn-sm', () => this.ojekTo(B)));
        list.appendChild(row);
      }
      b.appendChild(list);
      const ev = this.townEvents();
      const evs = [];
      if (ev.balai) evs.push('♥ Posyandu Mawar sedang buka di Balai Warga');
      if (ev.sekolah) evs.push('📚 UKS SD Sentosa 1 butuh bantuan penjaringan');
      if (ev.warga && this.hvPending()) evs.push('🏠 Bu Ani minta kunjungan rumah');
      if (evs.length) {
        b.appendChild(h('div', 'pcl-sub', 'Kegiatan hari ini'));
        for (const e of evs) b.appendChild(h('div', 'pcl-town-ev', e));
      }
      const row = h('div', 'pcl-row pcl-wrap pcl-end');
      row.appendChild(this.btn('Papan Tugas Klinik', 'pcl-btn-ghost', () => this.openTasks(), 'clip'));
      row.appendChild(this.btn('Tas', 'pcl-btn-ghost', () => this.openBag(), 'bag'));
      b.appendChild(row);
      void st;
    }, { wide: true });
  },
  ojekTo(B) {
    if (!this.spend(OJEK_FARE)) return;
    this.closePanel(true);
    this.st.time += 10;
    this.audio.play('coin');
    this.toast('🛵 Ojek mengantarmu ke ' + ITEMS[B.type].name.replace(/ \(.*\)$/, '') + '.');
    this.goScene('yard', B.spawn);
  },

  /* ====================== ACARA KOTA ====================== */
  /** Acara yang sedang aktif hari ini (ikon di pintu gedung). */
  townEvents() {
    const st = this.st;
    const T = this.townData();
    const t = st.time % 1440;
    const d = st.day;
    return {
      balai: d % 7 === 2 || d % 7 === 5 ? t >= 480 && t < 720 && T.ev.pos !== d : false,
      sekolah: d % 7 !== 0 && t >= 450 && t < 720 && T.ev.uks !== d,
      warga: (d % 3 === 1) && t >= 540 && t < 1200 && T.ev.hv !== d,
    };
  },
  /* --- Posyandu: menilai KMS balita --- */
  openPosyandu() {
    const st = this.st;
    const T = this.townData();
    const ev = this.townEvents();
    if (T.ev.pos === st.day) return this.toast('Posyandu hari ini sudah selesai. Terima kasih, Dok!');
    if (!ev.balai) return this.toast('Posyandu Mawar buka 08.00–12.00 tiap hari ke-2 & ke-5 dalam sepekan (lihat ikon ♥ di pintu Balai Warga).');
    const KBM = [800, 900, 800, 600, 500, 400, 300, 300, 300, 300, 200, 200];
    const r = mulberry32(st.day * 131 + 7);
    const names = ['Arka', 'Nayla', 'Bilqis', 'Raka', 'Kenzo', 'Zahra', 'Alif', 'Keisha'];
    const kids = [];
    for (let i = 0; i < 4; i++) {
      const m = 2 + Math.floor(r() * 18);
      const kbm = m <= 11 ? KBM[m - 1] : 200;
      const roll = r();
      const inc = roll < 0.5 ? kbm + Math.round(r() * 300) : roll < 0.8 ? Math.round(r() * (kbm - 100)) : -Math.round(r() * 200);
      const prevT = roll >= 0.5 && r() < 0.6;
      const w0 = Math.round((3.2 + m * 0.55 + r() * 1.2) * 10) * 100;
      kids.push({ name: names[(i + st.day) % names.length], m, kbm, w0, w1: w0 + inc, status: inc >= kbm ? 'N' : 'T', prevT });
    }
    let idx = 0;
    let ok = 0;
    this.openPanel('posyandu', 'Posyandu Mawar — Bantu Penimbangan', 'heart', (b, pnl) => {
      if (idx >= kids.length) {
        T.ev.pos = st.day;
        this.townCount('pos');
        this.questEvent('posyandu', 1);
        const xp = 10 + ok * 8;
        this.gainXP(xp);
        this.addCoins(15 + ok * 5, true);
        st.rep = clamp(st.rep + (ok >= 3 ? 2 : 1), 0, 999);
        b.appendChild(h('div', 'pcl-strong', '🎉 Posyandu selesai! Benar ' + ok + '/' + kids.length + '.'));
        b.appendChild(h('p', 'pcl-p', 'Honor kader +' + (15 + ok * 5) + ' koin, +' + xp + ' XP, reputasi naik. Ingat: balita "2T" (tidak naik 2 kali berturut-turut) atau di bawah garis merah dirujuk ke puskesmas/dokter.'));
        b.appendChild(this.btn('Tutup', 'pcl-btn-primary', () => this.closePanel()));
        this.requestSave();
        return;
      }
      const K = kids[idx];
      b.appendChild(h('div', 'pcl-town-step', 'Balita ' + (idx + 1) + ' dari ' + kids.length));
      const card = h('div', 'pcl-town-card');
      card.appendChild(h('div', 'pcl-strong', '👶 ' + K.name + ' — usia ' + K.m + ' bulan'));
      card.appendChild(h('div', null, 'BB bulan lalu: ' + (K.w0 / 1000).toFixed(1).replace('.', ',') + ' kg · BB hari ini: ' + (K.w1 / 1000).toFixed(1).replace('.', ',') + ' kg'));
      card.appendChild(h('div', 'pcl-muted', 'Kenaikan BB minimal (KBM) usia ini: ' + K.kbm + ' g' + (K.prevT ? ' · Catatan KMS: bulan lalu "T"' : '')));
      b.appendChild(card);
      b.appendChild(h('div', 'pcl-sub', 'Status penimbangan & tindak lanjut?'));
      const opts = [
        ['N', 'N — naik (≥ KBM), lanjutkan ASI/MP-ASI & jadwal imunisasi'],
        ['T', 'T — tidak naik, konseling gizi & cari penyebab (sakit? asupan?)'],
        ['2T', '2T — tidak naik 2× berturut-turut → rujuk ke puskesmas/dokter'],
      ];
      const right = K.status === 'N' ? 'N' : K.prevT ? '2T' : 'T';
      const row = h('div', 'pcl-town-opts');
      for (const [k, txt] of opts) {
        row.appendChild(this.btn(txt, 'pcl-btn-soft', () => {
          const good = k === right;
          if (good) ok++;
          this.audio.play(good ? 'heal' : 'error');
          this.toast(good ? '✓ Tepat!' : '✗ Kurang tepat — jawaban: ' + opts.find((x) => x[0] === right)[1], good ? 'good' : 'bad');
          idx++;
          pnl.refresh();
        }));
      }
      b.appendChild(row);
    });
  },
  /* --- UKS: penjaringan kesehatan siswa --- */
  openUKS() {
    const st = this.st;
    const T = this.townData();
    const ev = this.townEvents();
    if (T.ev.uks === st.day) return this.toast('Penjaringan UKS hari ini sudah selesai. Terima kasih, Dok!');
    if (!ev.sekolah) return this.toast('UKS SD Sentosa 1 menerima bantuan dokter pada hari sekolah pukul 07.30–12.00.');
    const pool = [
      { who: 'Gita, kelas 4', s: 'Menyipitkan mata saat membaca papan tulis. Snellen: kedua mata hanya sampai baris 6/18, membaik dengan pinhole.', opts: ['Rujuk pemeriksaan refraksi (kacamata)', 'Beri tetes mata antibiotik', 'Tidak perlu tindak lanjut'], a: 0 },
      { who: 'Bima, kelas 3', s: 'Sering garuk kepala; tampak telur kutu (nits) menempel di batang rambut belakang telinga.', opts: ['Pedikulosis: edukasi + permetrin 1% / sisir serit, periksa keluarga', 'Rujuk ke spesialis kulit segera', 'Potong rambut sampai botak'], a: 0 },
      { who: 'Citra, kelas 5', s: 'Gigi geraham tampak berlubang hitam, sesekali ngilu saat minum dingin.', opts: ['Rujuk ke dokter gigi + edukasi sikat gigi 2× sehari', 'Beri antibiotik 5 hari', 'Abaikan, gigi susu akan tanggal'], a: 0 },
      { who: 'Dodi, kelas 6', s: 'IMT/U di atas +2 SD, suka jajan minuman manis, jarang olahraga.', opts: ['Obesitas: edukasi gizi seimbang, kurangi gula, aktivitas fisik ≥60 menit/hari', 'Diet ketat 800 kkal', 'Tidak masalah, masih anak-anak'], a: 0 },
      { who: 'Hana, kelas 4', s: 'Tampak pucat, mudah lelah, konjungtiva anemis. Sering tidak sarapan.', opts: ['Curiga anemia: cek Hb, edukasi sarapan & makanan kaya zat besi', 'Beri vitamin C saja', 'Suruh tidur siang'], a: 0 },
      { who: 'Iqbal, kelas 2', s: 'Batuk pilek 2 hari, tidak sesak, aktif bermain, suhu 37,4 °C.', opts: ['ISPA ringan: edukasi etika batuk, cukup minum, kontrol bila memburuk', 'Antibiotik spektrum luas', 'Rujuk ke RSUD'], a: 0 },
    ];
    const r = mulberry32(st.day * 17 + 3);
    const picks = shuffleSeeded(pool, st.day * 31).slice(0, 4).map((x) => {
      const order = shuffleSeeded([0, 1, 2], Math.floor(r() * 1000));
      return { who: x.who, s: x.s, opts: order.map((i) => x.opts[i]), a: order.indexOf(x.a) };
    });
    let idx = 0;
    let ok = 0;
    this.openPanel('uks', 'UKS — Penjaringan Kesehatan Siswa', 'book', (b, pnl) => {
      if (idx >= picks.length) {
        T.ev.uks = st.day;
        this.townCount('uks');
        this.questEvent('uks', 1);
        let xp = 10 + ok * 8;
        if ((T.inv.sabun || 0) > 0) {
          T.inv.sabun--;
          xp += 10;
          b.appendChild(h('div', 'pcl-town-ev', '🧼 Kamu membagikan sabun dan mempraktikkan cuci tangan 6 langkah bersama siswa (+10 XP).'));
        }
        this.gainXP(xp);
        this.addCoins(15 + ok * 5, true);
        st.rep = clamp(st.rep + (ok >= 3 ? 2 : 1), 0, 999);
        b.appendChild(h('div', 'pcl-strong', '🎉 Penjaringan selesai! Benar ' + ok + '/' + picks.length + '.'));
        b.appendChild(h('p', 'pcl-p', 'Honor +' + (15 + ok * 5) + ' koin, +' + xp + ' XP. Penjaringan rutin membantu menemukan gangguan penglihatan, gizi, gigi, dan anemia sejak dini.'));
        b.appendChild(this.btn('Tutup', 'pcl-btn-primary', () => this.closePanel()));
        this.requestSave();
        return;
      }
      const K = picks[idx];
      b.appendChild(h('div', 'pcl-town-step', 'Siswa ' + (idx + 1) + ' dari ' + picks.length));
      const card = h('div', 'pcl-town-card');
      card.append(h('div', 'pcl-strong', '🎒 ' + K.who), h('div', null, K.s));
      b.appendChild(card);
      const row = h('div', 'pcl-town-opts');
      K.opts.forEach((txt, i) => {
        row.appendChild(this.btn(txt, 'pcl-btn-soft', () => {
          const good = i === K.a;
          if (good) ok++;
          this.audio.play(good ? 'heal' : 'error');
          this.toast(good ? '✓ Tepat!' : '✗ Kurang tepat — yang dianjurkan: ' + K.opts[K.a], good ? 'good' : 'bad');
          idx++;
          pnl.refresh();
        }));
      });
      b.appendChild(row);
    });
  },
  /* --- Kunjungan rumah: pasien lansia di Rumah Bu Ani --- */
  homeVisitCase() {
    const ids = ['hipertensi', 'dm2', 'gout', 'pneumonia', 'anemia-besi', 'dispepsia'];
    return ids[this.st.day % ids.length];
  },
  /** Pasien kunjungan rumah hari ini (dibuat sekali per hari). */
  hvPatient() {
    const st = this.st;
    if (this._hv && this._hv.day === st.day) return this._hv.pt;
    const c = PCL_CASE_BY_ID[this.homeVisitCase()];
    if (!c) return null;
    const pt = this.makePatient(c, 'rumahwarga', 0, 0);
    this._hv = { day: st.day, pt };
    return pt;
  },
  hvPending() {
    return !!(this.townEvents().warga && this.townData().ev.hv !== this.st.day);
  },
  homeVisitAction(o) {
    const st = this.st;
    const T = this.townData();
    if (o.role === 'hv_sofa') return null;
    if (T.ev.hv === st.day) return { label: 'Pasien sudah diperiksa', fn: () => this.toast('Bu Ani: "Terima kasih banyak, Dok. Keluarga kami jadi lebih tenang."') };
    if (!this.hvPending()) return { label: 'Lihat Kasur', fn: () => this.toast('Kamar keluarga Bu Ani. Permintaan kunjungan rumah datang tiap 3 hari (lihat ikon rumah di atas pintu, 09.00–20.00).') };
    const pt = this.hvPatient();
    return { label: 'Kunjungan Rumah: Periksa ' + (pt ? pt.name : 'Pasien'), fn: () => this.startHomeVisit() };
  },
  startHomeVisit() {
    const pt = this.hvPatient();
    if (!pt || pt.result) return;
    const c = PCL_CASE_BY_ID[pt.caseId];
    if (!c) return;
    pt.drill = true;
    pt.homeVisit = true;
    pt.state = 'inRoom';
    pt.emr.opened = true;
    pt.emr.tab = 'hx';
    if (this.settings.hints) pt.emr.hint = true;
    this.drillPt = pt;
    this.audio.play('paper');
    this.openPanel('emr', 'Kunjungan Rumah — Rumah Bu Ani', 'house', (b, pnl) => this.buildEMR(b, pnl, pt, c), {
      wide: true, cls: 'pcl-emr pcl-drill',
      onClose: () => {
        if (pt.finishing || pt.result) return;
        if (this.drillPt === pt) this.drillPt = null;
      },
    });
  },
  drawHomeVisitMark(ctx) {
    if (this.scene.id !== 'rumahwarga' || !this.hvPending()) return;
    const o = this.scene.objects.find((x) => x.role === 'hv_bed');
    if (!o) return;
    const x = Math.round(isoX(o.a + 0.5, o.b + 1) + this.offX);
    const y = Math.round(isoY(o.a + 0.5, o.b + 1, 30) + this.offY + Math.sin(this.anim * 3));
    ctx.drawImage(getBubble('thermo', null).canvas, x - 7, y - 16);
  },
  /* --- RSUD: meja informasi --- */
  openRSUD() {
    const st = this.st;
    const refs = (st.log || []).filter((l) => PCL_CASE_BY_ID[l.c]).slice(0, 40);
    this.openPanel('rsud', 'RSUD Sentosa — Meja Informasi', 'cross', (b) => {
      b.appendChild(h('p', 'pcl-p', 'Petugas: "Selamat datang, Dok. Pasien rujukan dari klinik Dokter ditangani di poli spesialis kami. Rujukan yang tepat sangat membantu!"'));
      b.appendChild(h('div', 'pcl-town-coins', '📤 Total rujukanmu: ' + (st.stats.rujuk || 0) + ' pasien'));
      if (refs.length) {
        b.appendChild(h('div', 'pcl-sub', 'Kasus terakhirmu — pelajari lagi di MedPro'));
        const list = h('div', 'pcl-town-dest');
        const seen = new Set();
        for (const l of refs) {
          if (seen.has(l.c) || seen.size >= 6) continue;
          seen.add(l.c);
          const c = PCL_CASE_BY_ID[l.c];
          const row = h('div', 'pcl-town-drow');
          row.append(h('span', 'pcl-town-dn', c.name), h('span', 'pcl-town-dh', 'nilai ' + l.s + ' (' + l.g + ')'));
          if (mpHas('disease') && c.mp) row.appendChild(this.btn('Buka di MedPro', 'pcl-btn-soft pcl-btn-sm', () => mpOpen('disease', c.mp)));
          list.appendChild(row);
        }
        b.appendChild(list);
      }
      b.appendChild(this.btn('Tutup', 'pcl-btn-primary', () => this.closePanel()));
    });
  },
});
