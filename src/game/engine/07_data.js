
/* ===================================================================
 * 07 — DATA GAME, FASILITAS, RUMUS EKONOMI, STATE AWAL & MISI HARIAN
 * =================================================================== */

const TIME_SCALE = 1.6; // menit game per detik nyata
const DAY_START = 360; // 06:00
const CLINIC_OPEN = 420; // 07:00
const CLINIC_CLOSE = 1260; // 21:00

/** Menit game yang terpakai untuk setiap langkah klinis di Rekam Medis. */
const EMR_TIME = { hx: 1, pf: 2, test: 1, finish: 3, survey: 1 };
/** Energi yang terpakai. */
const EN_COST = { exam: 5, igd: 7, racik: 4, lab: 2, rad: 3, visite: 3 };

const OUTFITS = {
  casual: { name: 'Kaos Kasual', price: 0, lvl: 1, desc: 'Pakaian santai sehari-hari. Tanpa bonus.', buff: {} },
  coat: { name: 'Jas Dokter Standar', price: 0, lvl: 1, desc: '+10% kecepatan proses lab/radiologi & racik lebih mudah.', buff: { diag: 0.1 } },
  pajama: { name: 'Piyama Santai', price: 120, lvl: 1, desc: 'Regenerasi energi 3x lebih cepat saat di rumah.', buff: { homeRegen: 2 } },
  scrub: { name: 'Scrub Bedah Biru', price: 350, lvl: 3, desc: '+15% XP medis.', buff: { xp: 0.15 } },
  gold: { name: 'Jas Profesor Emas', price: 1500, lvl: 8, desc: '+25% bayaran koin dari pasien.', buff: { coin: 0.25 } },
  scrubp: { name: 'Scrub Merah Muda', price: 260, lvl: 2, desc: '+8% XP medis. Ceria untuk poli anak!', buff: { xp: 0.08 } },
  batik: { name: 'Kemeja Batik Dokter', price: 480, lvl: 3, desc: '+10% koin dari pasien. Rapi untuk praktik hari Jumat.', buff: { coin: 0.1 } },
  scrubv: { name: 'Scrub Ungu', price: 420, lvl: 4, desc: '+12% XP medis & +3% kecepatan jalan.', buff: { xp: 0.12, walk: 0.03 } },
  jaket: { name: 'Jaket Dokter Navy', price: 650, lvl: 5, desc: '+8% kecepatan jalan & +8% kecepatan penunjang.', buff: { walk: 0.08, diag: 0.08 } },
};

const ACCESSORIES = {
  glasses: { name: 'Kacamata Bulat', slot: 'glasses', price: 90, lvl: 1, desc: '+5% kecepatan pemeriksaan penunjang.', buff: { diag: 0.05 } },
  medcap: { name: 'Topi Medis', slot: 'hat', price: 160, lvl: 2, desc: '+5% XP medis.', buff: { xp: 0.05 } },
  headmirror: { name: 'Cermin Kepala Dokter', slot: 'hat', price: 420, lvl: 5, desc: '+8% kecepatan pemeriksaan penunjang.', buff: { diag: 0.08 } },
  mask: { name: 'Masker Medis', slot: 'mask', price: 60, lvl: 1, desc: 'Etika batuk & cegah penularan. +4% XP medis.', buff: { xp: 0.04 } },
  surgcap: { name: 'Topi Bedah Motif', slot: 'hat', price: 220, lvl: 3, desc: '+6% kecepatan pemeriksaan penunjang.', buff: { diag: 0.06 } },
};

const QUALITY = {
  3: { name: 'Sempurna', mult: 1.3, stars: 3, col: '#5fcf62' },
  2: { name: 'Bagus', mult: 1.0, stars: 2, col: '#ffd84d' },
  1: { name: 'Cukup', mult: 0.75, stars: 1, col: '#f39a3d' },
};

/* ---------- Fasilitas: ruangan, tingkat, alat, staf ---------- */
const FAC_UPGRADES = [
  { id: 'lab', kind: 'room', name: 'Laboratorium', price: 300, lvl: 2, tier: 0, icon: 'flask', desc: 'Membuka ruang Lab: darah lengkap, urinalisis, feses, KOH. Tes lain menyusul sesuai tingkat fasilitas.' },
  { id: 'chairs', kind: 'cap', name: 'Kursi Tunggu +4', price: 180, lvl: 2, tier: 0, icon: 'menu', desc: 'Ruang tunggu lobi muat 10 pasien.' },
  { id: 'poli2', kind: 'cap', name: 'Ranjang Poli #2', price: 260, lvl: 3, tier: 0, icon: 'bed', desc: 'Dua pasien poli bisa diperiksa bergantian.' },
  { id: 'vending', kind: 'misc', name: 'Mesin Minuman', price: 360, lvl: 3, tier: 0, icon: 'drink', desc: 'Mesin minuman energi (+20) di lobi.' },
  { id: 'perawat', kind: 'staff', name: 'Perawat', price: 900, lvl: 4, tier: 0, icon: 'heart', desc: 'Otomatis memanggil pasien antrean ke ranjang poli yang kosong.' },
  { id: 'puskesmas', kind: 'tier', to: 1, name: 'Naik tingkat: PUSKESMAS', price: 1200, lvl: 4, rep: 35, tier: 0, icon: 'star', desc: 'Kasus baru (TB, tifoid, dengue, malaria, pneumonia), lab lebih lengkap, bisa membangun IGD, Rawat Inap & Radiologi.' },
  { id: 'igd', kind: 'room', name: 'Ruang IGD', price: 900, lvl: 4, tier: 1, icon: 'siren', desc: 'Pasien gawat darurat datang lewat pintu ambulans: triase & primary survey ABCDE.' },
  { id: 'analis', kind: 'staff', name: 'Analis Lab', price: 800, lvl: 5, tier: 0, req: 'lab', icon: 'flask', desc: 'Memproses sampel laboratorium secara otomatis.' },
  { id: 'inap', kind: 'room', name: 'Ruang Rawat Inap', price: 1000, lvl: 5, tier: 1, icon: 'bed', desc: 'Dua ranjang bangsal. Visite harian & pulangkan pasien yang membaik.' },
  { id: 'rad', kind: 'room', name: 'Radiologi (Rontgen)', price: 1400, lvl: 5, tier: 1, icon: 'xray', desc: 'Rontgen thorax, ekstremitas & BNO.' },
  { id: 'apoteker', kind: 'staff', name: 'Apoteker', price: 1000, lvl: 6, tier: 0, icon: 'pill', desc: 'Menyiapkan & menyerahkan resep secara otomatis (kualitas Bagus).' },
  { id: 'radiografer', kind: 'staff', name: 'Radiografer', price: 1000, lvl: 6, tier: 1, req: 'rad', icon: 'xray', desc: 'Memproses pemeriksaan radiologi secara otomatis.' },
  { id: 'igd3', kind: 'cap', name: 'Brankar IGD #3', price: 600, lvl: 7, tier: 1, req: 'igd', icon: 'bed', desc: 'IGD menampung 3 pasien sekaligus.' },
  { id: 'rs', kind: 'tier', to: 2, name: 'Naik tingkat: RUMAH SAKIT', price: 4500, lvl: 8, rep: 110, tier: 1, icon: 'cross', desc: 'Lab lengkap (HbA1c, elektrolit, troponin, AGD, kultur), USG & CT bisa dibeli, kasus berat dirawat sendiri.' },
  { id: 'ward4', kind: 'cap', name: 'Ranjang Rawat Inap +2', price: 900, lvl: 8, tier: 2, req: 'inap', icon: 'bed', desc: 'Bangsal menampung 4 pasien.' },
  { id: 'usg', kind: 'equip', name: 'Mesin USG', price: 1200, lvl: 8, tier: 2, req: 'rad', icon: 'xray', desc: 'USG abdomen di ruang Radiologi.' },
  { id: 'ct', kind: 'equip', name: 'CT Scan', price: 3000, lvl: 9, tier: 2, req: 'rad', icon: 'xray', desc: 'CT scan kepala untuk stroke & cedera kepala.' },
];

function facOwned(st, id) {
  const f = st.fac;
  switch (id) {
    case 'puskesmas':
      return f.tier >= 1;
    case 'rs':
      return f.tier >= 2;
    case 'chairs':
      return f.chairs >= 10;
    case 'poli2':
      return f.poliBeds >= 2;
    case 'igd3':
      return f.igdBeds >= 3;
    case 'ward4':
      return f.wardBeds >= 4;
    case 'perawat':
    case 'analis':
    case 'apoteker':
    case 'radiografer':
      return !!f.staff[id];
    default:
      return !!f[id];
  }
}

/** Ruangan rumah sakit: kebutuhan buka. */
const ROOM_INFO = {
  lobby: { name: 'Lobi & Pendaftaran', short: 'LOBI', open: () => true },
  poli: { name: 'Poliklinik Umum', short: 'POLI', open: () => true },
  farmasi: { name: 'Instalasi Farmasi', short: 'FARMASI', open: () => true },
  lab: { name: 'Laboratorium', short: 'LAB', open: (st) => st.fac.lab },
  igd: { name: 'IGD', short: 'IGD', open: (st) => st.fac.igd },
  rad: { name: 'Radiologi', short: 'RADIOLOGI', open: (st) => st.fac.rad },
  inap: { name: 'Rawat Inap', short: 'RAWAT INAP', open: (st) => st.fac.inap },
};
const HOSPITAL_SCENES = ['lobby', 'poli', 'farmasi', 'lab', 'igd', 'rad', 'inap'];

const SKILLS = {
  walk: { name: 'Kecepatan Jalan', per: '+8% kecepatan jalan', icon: 'bolt', col: '#5aa7ee' },
  diag: { name: 'Keterampilan Klinis', per: '+12% kecepatan proses lab/radiologi & zona racik lebih lebar', icon: 'flask', col: '#5fcf62' },
  energy: { name: 'Kapasitas Energi', per: '+15 energi maksimal', icon: 'battery', col: '#ffd84d' },
  coin: { name: 'Bonus Koin', per: '+8% koin dari pasien', icon: 'coin', col: '#f39a3d' },
};
const SKILL_MAX = 5;

const COZY_LEVELS = [0, 10, 22, 36, 52, 70, 92, 118, 150, 186, 226];

function phaseOf(t) {
  const m = t % 1440;
  if (m < 300) return 'malam';
  if (m < 660) return 'pagi';
  if (m < 900) return 'siang';
  if (m < 1080) return 'sore';
  return 'malam';
}
const PHASE_NAME = { pagi: 'Pagi', siang: 'Siang', sore: 'Sore', malam: 'Malam' };

function xpToNext(lvl) {
  return Math.round(60 + 40 * Math.pow(Math.min(9,lvl), 1.55) + 3 * Math.max(0, lvl - 9));
}

function cozyPoints(st) {
  let p = 0;
  for (const it of st.house.items) p += (ITEMS[it.type] && ITEMS[it.type].cozy) || 0;
  p += (WALLPAPERS[st.house.wallpaper] || {}).cozy || 0;
  p += (FLOORS[st.house.floor] || {}).cozy || 0;
  return p;
}
function cozyLevel(pts) {
  let l = 1;
  for (let i = 1; i < COZY_LEVELS.length; i++) if (pts >= COZY_LEVELS[i]) l = i + 1;
  return l;
}
function maxEnergy(st) {
  return 100 + (cozyLevel(cozyPoints(st)) - 1) * 12 + st.skills.energy * 15;
}

function calcBuffs(st) {
  const b = { diag: 0, xp: 0, coin: 0, homeRegen: 0, walk: 0 };
  const add = (o) => {
    if (!o) return;
    for (const k in o) b[k] = (b[k] || 0) + o[k];
  };
  add((OUTFITS[st.look.outfit] || {}).buff);
  if (st.look.glasses) add(ACCESSORIES.glasses.buff);
  if (st.look.mask) add(ACCESSORIES.mask.buff);
  if (st.look.hat && ACCESSORIES[st.look.hat]) add(ACCESSORIES[st.look.hat].buff);
  b.walk += st.skills.walk * 0.08;
  b.diag += st.skills.diag * 0.12;
  b.coin += st.skills.coin * 0.08;
  if (st.buff && st.buff.fresh) {
    b.walk += 0.1;
    b.diag += 0.1;
  }
  if (st.buff && st.buff.fit) b.walk += 0.1;
  if (st.buff && st.buff.kopi) b.walk += 0.06;
  if (st.buff && st.buff.vit) b.diag += 0.05;
  return b;
}

/* ---------- Misi harian ---------- */
const QUEST_TYPES = {
  cases: (r) => {
    const n = 3 + Math.floor(r() * 3);
    return { type: 'cases', text: 'Selesaikan ' + n + ' kasus pasien', target: n, coins: 50 + n * 22, xp: 25 + n * 10 };
  },
  dx: (r) => {
    const n = 2 + Math.floor(r() * 3);
    return { type: 'dx', text: 'Tegakkan ' + n + ' diagnosis yang tepat', target: n, coins: 40 + n * 18, xp: 20 + n * 10 };
  },
  grade: (r) => {
    const n = 1 + Math.floor(r() * 2);
    return { type: 'grade', text: 'Raih nilai A/S pada ' + n + ' kasus', target: n, coins: 70 + n * 30, xp: 35 + n * 12 };
  },
  rasional: (r) => {
    const n = 2 + Math.floor(r() * 2);
    return { type: 'rasional', text: 'Tulis ' + n + ' resep rasional (tanpa obat salah/berlebih)', target: n, coins: 50 + n * 20, xp: 25 + n * 10 };
  },
  perfect: (r) => {
    const n = 1 + Math.floor(r() * 2);
    return { type: 'perfect', text: 'Racik ' + n + ' obat kualitas Sempurna', target: n, coins: 50 + n * 25, xp: 25 + n * 10 };
  },
  lab: (r, st) => {
    if (!st.fac.lab) return null;
    const n = 2 + Math.floor(r() * 3);
    return { type: 'lab', text: 'Proses ' + n + ' pemeriksaan laboratorium', target: n, coins: 40 + n * 12, xp: 20 + n * 6 };
  },
  igd: (r, st) => {
    if (!st.fac.igd) return null;
    const n = 1 + Math.floor(r() * 2);
    return { type: 'igd', text: 'Tangani ' + n + ' pasien IGD', target: n, coins: 70 + n * 35, xp: 35 + n * 15 };
  },
  triase: (r, st) => {
    if (!st.fac.igd) return null;
    return { type: 'triase', text: 'Lakukan triase yang tepat di IGD', target: 1, coins: 60, xp: 30 };
  },
  visite: (r, st) => {
    if (!st.fac.inap || !st.ward.length) return null;
    return { type: 'visite', text: 'Visite semua pasien rawat inap', target: Math.min(4, st.ward.length), coins: 60, xp: 30 };
  },
  earn: (r) => {
    const n = 150 + Math.floor(r() * 18) * 10;
    return { type: 'earn', text: 'Kumpulkan ' + n + ' koin dari pasien', target: n, coins: Math.round(n * 0.35), xp: 40 };
  },
  buy: () => ({ type: 'buy', text: 'Beli 1 furnitur baru', target: 1, coins: 60, xp: 25 }),
  outfit: () => ({ type: 'outfit', text: 'Ganti pakaian di Lemari', target: 1, coins: 30, xp: 15 }),
  walk: (r) => {
    const n = 300 + Math.floor(r() * 5) * 50;
    return { type: 'walk', text: 'Berjalan ' + n + ' langkah', target: n, coins: 40, xp: 20 };
  },
  homecare: () => ({ type: 'homecare', text: 'Isi energi di rumah (makan/camilan/mandi)', target: 1, coins: 30, xp: 15 }),
  pet: () => ({ type: 'pet', text: 'Elus kucing oren di dekat rumah', target: 1, coins: 25, xp: 15 }),
  // 5.9: misi Kota Sentosa
  warga: () => ({ type: 'warga', text: 'Tolong 1 warga yang sakit atau terluka di jalan kota', target: 1, coins: 40, xp: 25 }),
  belanja: () => ({ type: 'belanja', text: 'Beli 2 barang di toko, apotek, pasar, atau gerobak kota', target: 2, coins: 30, xp: 15 }),
  posyandu: (r, st) => (st.day % 7 === 2 || st.day % 7 === 5 ? { type: 'posyandu', text: 'Bantu penimbangan di Posyandu Mawar (08.00–12.00)', target: 1, coins: 60, xp: 30 } : null),
  uks: (r, st) => (st.day % 7 !== 0 ? { type: 'uks', text: 'Bantu penjaringan kesehatan UKS di SD Sentosa 1', target: 1, coins: 50, xp: 25 } : null),
  hv: (r, st) => (st.day % 3 === 1 ? { type: 'hv', text: 'Kunjungan rumah ke Rumah Bu Ani', target: 1, coins: 70, xp: 35 } : null),
  study: () => ({ type: 'study', text: 'Baca jurnal atau Buku Kasus di rumah', target: 1, coins: 30, xp: 20 }),
  mg: (r) => {
    const n = 1 + Math.floor(r() * 2);
    return { type: 'mg', text: 'Selesaikan ' + n + ' mini-game di Pusat Latihan', target: n, coins: 30 + n * 15, xp: 20 + n * 8 };
  },
};

function genQuests(st) {
  const r = mulberry32(st.day * 7919 + 13);
  const keys = ['dx', 'grade', 'rasional', 'perfect', 'lab', 'igd', 'triase', 'visite', 'earn', 'buy', 'outfit', 'walk', 'homecare', 'pet', 'study', 'mg', 'mg', 'warga', 'warga', 'belanja', 'posyandu', 'uks', 'hv'];
  const out = [QUEST_TYPES.cases(r, st)];
  const used = { cases: 1 };
  let guard = 0;
  while (out.length < 3 && guard++ < 80) {
    const k = keys[Math.floor(r() * keys.length)];
    if (used[k]) continue;
    const q = QUEST_TYPES[k](r, st);
    if (!q) continue;
    used[k] = 1;
    out.push(q);
  }
  return out.map((q, i) => Object.assign({ id: st.day + '-' + i, progress: 0, claimed: false }, q));
}

/* ---------- State awal & migrasi ---------- */
function defaultFac() {
  return {
    tier: 0,
    lab: false, igd: false, inap: false, rad: false, usg: false, ct: false,
    chairs: 6, poliBeds: 1, igdBeds: 2, wardBeds: 2, vending: false,
    staff: { perawat: false, analis: false, apoteker: false, radiografer: false },
    autoCall: true,
  };
}

function defaultState() {
  return {
    v: 2,
    started: false,
    day: 1,
    time: DAY_START,
    level: 1,
    xp: 0,
    coins: 150,
    energy: 100,
    rep: 10,
    skillPts: 0,
    skills: { walk: 0, diag: 0, energy: 0, coin: 0 },
    look: { skin: SKIN_TONES[1], hair: HAIR_COLORS[1], hairStyle: 'pendek', outfit: 'coat', glasses: false, hat: '' },
    owned: { outfits: ['casual', 'coat'], acc: [] },
    house: {
      wallpaper: 'krem',
      floor: 'parket',
      items: [
        { uid: 1, type: 'bed_futon', a: 7, b: 0, rot: 0 },
        { uid: 2, type: 'wardrobe', a: 0, b: 1, rot: 1 },
        { uid: 3, type: 'plant', a: 9, b: 0, rot: 0 },
        { uid: 4, type: 'rug_blue', a: 3, b: 3, rot: 0 },
        { uid: 5, type: 'coffee_table', a: 4, b: 4, rot: 0 },
        { uid: 6, type: 'cactus', a: 5, b: 0, rot: 0 },
        { uid: 7, type: 'study_desk', a: 2, b: 0, rot: 0 },
      ],
      inv: {},
      walls: ['krem'],
      floors: ['parket'],
      nextUid: 20,
    },
    fac: defaultFac(),
    ward: [],
    log: [],
    seen: {},
    focus: { sys: [], lv: [], src: 'all', unseen: false },
    player: { scene: 'house', a: 3.5, b: 6.2, dir: 'down' },
    quests: { day: 0, list: [] },
    daily: {},
    today: { cases: 0, coins: 0, xp: 0, dxOk: 0, igd: 0 },
    stats: { cases: 0, coinsEarned: 0, perfect: 0, steps: 0, dxOk: 0, gradeA: 0, igd: 0, labs: 0, visite: 0, discharged: 0, rujuk: 0 },
    buff: { fresh: false, fit: false },
    mail: true,
    town: { inv: {}, met: {}, ev: {} },
    tutorial: 0,
    nextPid: 1,
  };
}

function deepMerge(base, extra) {
  if (!extra || typeof extra !== 'object') return base;
  for (const k of Object.keys(extra)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const v = extra[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) deepMerge(base[k], v);
    else base[k] = v;
  }
  return base;
}

/** Migrasi save v1 (klinik tunggal) ke v2 (rumah sakit multi-ruang). */
function migrateV1(saved) {
  const s = JSON.parse(JSON.stringify(saved));
  const c = s.clinic || {};
  const fac = defaultFac();
  fac.poliBeds = Math.min(2, Math.max(1, c.beds || 1));
  fac.chairs = c.chairs >= 6 ? 10 : 6;
  fac.vending = !!c.vending;
  fac.staff.perawat = !!c.nurse;
  let refund = 0;
  if (c.xray) refund += 400;
  if ((c.beds || 1) >= 3) refund += 300;
  s.fac = fac;
  delete s.clinic;
  if (s.player && s.player.scene === 'clinic') s.player = { scene: 'lobby', a: 6.5, b: 8.6, dir: 'up' };
  const old = s.stats || {};
  s.stats = { cases: old.healed || 0, coinsEarned: old.coinsEarned || 0, perfect: old.perfect || 0, steps: old.steps || 0, dxOk: 0, gradeA: 0, igd: 0, labs: 0, visite: 0, discharged: 0, rujuk: 0 };
  s.today = { cases: 0, coins: 0, xp: 0, dxOk: 0, igd: 0 };
  s.quests = { day: 0, list: [] };
  s.coins = (s.coins || 0) + refund;
  s.v = 2;
  s.migratedFromV1 = { refund };
  return s;
}

function migrateState(saved) {
  const st = defaultState();
  if (saved && typeof saved === 'object' && saved.v) {
    const src = saved.v < 2 ? migrateV1(saved) : saved;
    deepMerge(st, src);
    st.house.items = (st.house.items || []).filter((it) => ITEMS[it.type]);
    if (!WALLPAPERS[st.house.wallpaper]) st.house.wallpaper = 'krem';
    if (!FLOORS[st.house.floor]) st.house.floor = 'parket';
    if (!SCENE_DEFS[st.player.scene]) st.player.scene = 'house';
    // 5.9: halaman lama menjadi Kota Sentosa → pemain lama muncul di depan rumahnya
    if (st.player.scene === 'yard' && !saved.town) {
      st.player.a = CITY_BY.rumah.spawn[0];
      st.player.b = CITY_BY.rumah.spawn[1];
      st.player.dir = 'down';
    }
    if (!OUTFITS[st.look.outfit]) st.look.outfit = 'coat';
    if (!Array.isArray(st.ward)) st.ward = [];
    st.ward = st.ward.filter((w) => w && PCL_CASE_BY_ID[w.caseId]);
    if (!Array.isArray(st.log)) st.log = [];
    if (st.quests && st.quests.list) st.quests.list = st.quests.list.filter((q) => QUEST_TYPES[q.type]);
  }
  return st;
}
