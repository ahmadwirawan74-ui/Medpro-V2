
/* ===================================================================
 * 06c — KOTA SENTOSA: peta kota (scene 'yard' kini kota luas), gedung
 *       yang bisa dimasuki, interior baru (toko kelontong, apotek, warung,
 *       sekolah/UKS, balai warga/posyandu, RSUD, rumah warga) & lantainya.
 * =================================================================== */

const CITY_W = 120;
const CITY_H = 44;
const CT = { GRASS: 0, ROAD: 1, WALK: 2, PLAZA: 3, PATH: 4, FIELD: 5, PARK: 6, CROSS: 7, LOT: 8, SAND: 9, SOIL: 10, MARKET: 11 };
/** Lajur jalan: sumbu, koordinat tengah lajur, arah gerak (+1/−1), titik henti sebelum persimpangan. */
const CITY_LANES = [
  { id: 'r1w', axis: 'a', c: 19.28, dir: -1 },
  { id: 'r1e', axis: 'a', c: 20.72, dir: 1 },
  { id: 'r2w', axis: 'a', c: 39.28, dir: -1 },
  { id: 'r2e', axis: 'a', c: 40.72, dir: 1 },
  { id: 'v1n', axis: 'b', c: 23.28, dir: -1 },
  { id: 'v1s', axis: 'b', c: 24.72, dir: 1 },
];
/** Persimpangan (kotak jalan) — kendaraan berhenti sebelum kotak saat lampu merah. */
const CITY_X = [
  { a0: 23, a1: 25, b0: 19, b1: 21 },
  { a0: 23, a1: 25, b0: 39, b1: 41 },
];

/** Gedung kota: tipe item, posisi, pintu di muka depan (rentang s relatif a), tujuan. */
const CITY_BLD = [
  { id: 'klinik', type: 'b_klinik', a: 3, b: 6, door: [5.25, 6.75], to: 'lobby', label: 'Masuk Klinik' },
  { id: 'apotek', type: 'b_apotek', a: 17, b: 9, door: [1.9, 3.1], to: 'apotek', label: 'Masuk Apotek' },
  { id: 'rumah', type: 'b_rumah', a: 27, b: 8, door: [2.5, 3.5], to: 'house', label: 'Masuk Rumah' },
  { id: 'warga', type: 'b_rumahwarga', a: 36, b: 9, variant: 'a', door: [2.1, 3.1], to: 'rumahwarga', label: 'Rumah Bu Ani' },
  { id: 'rsud', type: 'b_rsud', a: 43, b: 3, door: [3.2, 4.8], to: 'rsud', label: 'Masuk RSUD' },
  { id: 'warung', type: 'b_warung', a: 2, b: 32, door: [2.4, 3.6], to: 'warung', label: 'Masuk Warung' },
  { id: 'toko', type: 'b_toko', a: 10, b: 32, door: [2.4, 3.6], to: 'toko', label: 'Masuk Toko Kelontong' },
  { id: 'sekolah', type: 'b_sekolah', a: 27, b: 31, door: [6.0, 7.0], to: 'sekolah', label: 'Masuk Sekolah' },
  { id: 'balai', type: 'b_balai', a: 42, b: 31, door: [3.5, 4.5], to: 'balai', label: 'Masuk Balai Warga' },
];
for (const B of CITY_BLD) {
  const def = ITEMS[B.type];
  B.w = def.w;
  B.d = def.d;
  B.pa = B.a + (B.door[0] + B.door[1]) / 2;
  B.pb = B.b + B.d + 0.3;
  B.front = [Math.floor(B.pa), B.b + B.d];
  B.spawn = [B.pa, B.b + B.d + 0.75, 'down'];
}
const CITY_BY = {};
for (const B of CITY_BLD) CITY_BY[B.id] = B;

/** Ubin dasar kota. */
const CITY_TILES = (() => {
  const W = CITY_W;
  const H = CITY_H;
  const t = new Uint8Array(W * H);
  const set = (a0, b0, a1, b1, v) => {
    for (let a = a0; a < a1; a++) for (let b = b0; b < b1; b++) if (a >= 0 && b >= 0 && a < W && b < H) t[b * W + a] = v;
  };
  // blok A (klinik & apotek): plaza depan + parkir
  set(0, 14, 22, 18, CT.PLAZA);
  set(0, 14, 3, 18, CT.LOT);
  set(15, 14, 17, 18, CT.LOT);
  // blok B: halaman rumah, rumah warga, plaza RSUD
  set(29, 14, 31, 18, CT.PATH);
  set(38, 14, 39, 18, CT.PATH);
  set(42, 14, 52, 18, CT.PLAZA);
  set(27, 14, 29, 16, CT.SOIL);
  set(32, 14, 34, 15, CT.SOIL);
  // blok C: taman kota, bermain, pasar, depan warung/toko
  set(0, 22, 14, 31, CT.PARK);
  set(6, 22, 7, 31, CT.PATH);
  set(0, 26, 14, 27, CT.PATH);
  set(4, 24, 9, 29, CT.PLAZA);
  set(9, 22, 14, 26, CT.SAND);
  set(14, 22, 22, 31, CT.MARKET);
  set(0, 37, 22, 38, CT.PLAZA);
  set(8, 32, 10, 37, CT.PLAZA);
  set(16, 32, 22, 37, CT.PLAZA);
  // blok D: lapangan sekolah, area gerobak, depan sekolah & balai
  set(27, 22, 40, 30, CT.FIELD);
  set(41, 22, 52, 30, CT.PLAZA);
  set(26, 30, 52, 31, CT.PLAZA);
  set(26, 37, 52, 38, CT.PLAZA);
  set(40, 31, 42, 37, CT.PLAZA);
  set(50, 31, 52, 37, CT.PLAZA);
  set(52,0,W,43,CT.PARK);set(52,14,W,18,CT.PLAZA);set(52,34,W,38,CT.PLAZA);set(85,0,87,43,CT.PATH);set(97,22,W,27,CT.SAND);
  // trotoar & jalan
  set(0, 18, W, 19, CT.WALK);
  set(0, 21, W, 22, CT.WALK);
  set(0, 38, W, 39, CT.WALK);
  set(0, 41, W, 42, CT.WALK);
  set(22, 0, 23, H, CT.WALK);
  set(25, 0, 26, H, CT.WALK);
  set(0, 19, W, 21, CT.ROAD);
  set(0, 39, W, 41, CT.ROAD);
  set(23, 0, 25, H, CT.ROAD);
  for(const x of [8,45,58,69,80,91,102,113])for(const y of [19,39])set(x,y,x+1,y+2,CT.CROSS);
  // zebra cross
  for (const bb of [19, 20, 39, 40]) for (const aa of [22, 25]) set(aa, bb, aa + 1, bb + 1, CT.CROSS);
  for (const bb of [18, 21, 38, 41]) set(23, bb, 25, bb + 1, CT.CROSS);
  return t;
})();
function cityTile(a, b) {
  if (a < 0 || b < 0 || a >= CITY_W || b >= CITY_H) return -1;
  return CITY_TILES[b * CITY_W + a];
}
/** Ubin boleh dilalui pejalan kaki NPC (bukan jalan raya kecuali zebra). */
function cityWalkable(a, b) {
  const t = cityTile(a, b);
  return t >= 0 && t !== CT.ROAD;
}

/** Objek kota (gedung + perabot jalan). Kendaraan, warga & pedagang diatur di 09c. */
function cityLayout(st) {
  const L = [];
  const add = (type, a, b, rot, extra) => L.push(Object.assign({ type, a, b, rot: rot || 0 }, extra || {}));
  for (const B of CITY_BLD) add(B.type, B.a, B.b, 0, { variant: B.id === 'klinik' ? String(st.fac.tier || 0) : B.variant || '', bld: B.id });
  for(let a=53;a<119;a+=11){ for(const b of [3,7,13,24,30,35])add('tree',a,b,0);for(const b of [17,37]){add('streetlamp',a,b,0);add('bench',a+2,b-1,0,{role:'bench'});add('flowerbed',a+8,b-1,0)} }
  add('fountain_big',63,24,0);add('swing',72,24,0);add('slide',77,24,0);add('market_stall',92,24,0,{variant:'obat',stall:'jamu'});add('halte',107,22,0);
  // pohon latar (di belakang gedung)
  for (const a of [1, 4, 7, 10, 13, 16, 19]) add('tree', a, a % 2 ? 1 : 3, 0);
  for (const a of [27, 30, 33, 36, 39]) add('tree', a, a % 2 ? 2 : 4, 0);
  add('tree', 15, 6, 0);
  add('tree', 34, 9, 0);
  add('tree', 42, 10, 0);
  // halaman rumah dokter
  add('mailbox', 28, 16, 0, { role: 'mail', variant: st.mail ? 'mail' : '' });
  add('flowerbed', 27, 14, 0);
  add('flowerbed', 32, 14, 0);
  add('bench', 31, 16, 0, { role: 'bench' });
  add('lamppost', 33, 16, 0);
  add('bush', 26, 15, 0);
  add('bush', 34, 15, 0);
  add('hedge', 36, 16, 0);
  add('hedge', 37, 16, 0);
  add('hedge', 39, 16, 0);
  add('hedge', 40, 16, 0);
  add('flowerbed', 40, 14, 0);
  // plaza klinik & RSUD
  add('flowerbed', 6, 16, 0);
  add('flowerbed', 11, 16, 0);
  add('billboard', 18, 15, 0, { variant: 'cuci' });
  add('trash_bin', 14, 16, 0);
  add('bench', 8, 17, 0, { role: 'bench' });
  add('billboard', 47, 15, 0, { variant: 'imun' });
  add('trash_bin', 42, 16, 0);
  // taman kota
  add('fountain_big', 5, 25, 0);
  add('bench', 3, 24, 0, { role: 'bench' });
  add('bench', 8, 28, 0, { role: 'bench' });
  add('bench', 3, 28, 0, { role: 'bench' });
  for (const [a, b] of [[1, 23], [1, 29], [4, 30], [10, 29], [12, 27], [0, 26]]) add('tree', a, b, 0);
  add('bush', 8, 23, 0);
  add('bush', 2, 25, 0);
  add('swing', 9, 23, 0);
  add('slide', 11, 24, 0);
  add('trash_bin', 7, 23, 0);
  // pasar (lapak) — pedagang berdiri di belakang lapak
  add('market_stall', 14, 23, 0, { variant: 'buah', stall: 'buah' });
  add('market_stall', 17, 23, 0, { variant: 'sayur', stall: 'sayur' });
  add('market_stall', 20, 23, 0, { variant: 'kue', stall: 'kue' });
  add('market_stall', 14, 27, 0, { variant: 'ikan', stall: 'ikan' });
  add('market_stall', 17, 27, 0, { variant: 'bumbu', stall: 'bumbu' });
  add('market_stall', 20, 27, 0, { variant: 'obat', stall: 'jamu' });
  add('billboard', 18, 30, 0, { variant: 'gizi' });
  // depan warung & toko
  add('pos_ronda', 17, 33, 0);
  add('trash_bin', 9, 36, 0);
  add('gerobak', 8, 33, 0, { variant: 'es', cart: 'es' });
  add('motor_parked', 16, 35, 0, { variant: 'a' });
  add('motor_parked', 18, 36, 0, { variant: 'b' });
  add('motor_parked', 20, 35, 0, { variant: 'c' });
  // lapangan & sekolah
  add('goal_post', 27, 24, 0);
  add('goal_post', 39, 24, 0);
  add('flagpole', 33, 30, 0);
  add('billboard', 37, 29, 0, { variant: 'dbd' });
  // area gerobak (sore–malam ramai)
  add('gerobak', 43, 24, 0, { variant: 'bakso', cart: 'bakso' });
  add('gerobak', 47, 24, 0, { variant: 'martabak', cart: 'martabak' });
  add('bench', 44, 27, 0, { role: 'bench' });
  add('bench', 48, 27, 0, { role: 'bench' });
  add('halte', 41, 22, 0);
  add('motor_parked', 49, 27, 1, { variant: 'd' });
  add('motor_parked', 50, 27, 1, { variant: 'a' });
  add('trash_bin', 46, 29, 0);
  // lampu jalan & lampu lalu lintas
  for (const [a, b] of [[1, 17], [9, 17], [16, 17], [35, 17], [41, 17], [51, 17], [2, 22], [13, 22], [29, 22], [40, 22], [51, 22], [1, 37], [15, 37], [27, 37], [41, 37], [51, 37], [21, 5], [21, 11], [26, 5], [26, 11], [21, 26], [21, 33], [26, 26], [26, 33]]) add('streetlamp', a, b, 0);
  add('traffic_light', 21, 17, 0, { role: 'tl', tl: 0 });
  add('traffic_light', 26, 22, 0, { role: 'tl', tl: 0 });
  add('traffic_light', 21, 37, 0, { role: 'tl', tl: 1 });
  add('traffic_light', 26, 42, 0, { role: 'tl', tl: 1 });
  // tepi selatan
  for (let a = 0; a < CITY_W; a += 1) if (a < 21 || a > 26) add('hedge', a, 43, 0);
  return L;
}

/* ---------- Ruang dalam gedung kota ---------- */
const TOWN_ROOMS = {
  toko: { name: 'Toko Kelontong Rezeki Jaya', W: 9, H: 7, ea: 4.5, f1: '#f2ead8', f2: '#e6dcc4', grout: '#cdbf9f', up: '#fbf6ea', upL: '#ece4d2', wa: '#f39a3d', waL: '#e08a30', trim: '#d8443c', end: '#cbbfa8', sign: ['TOKO REZEKI JAYA', '#d8443c'] },
  apotek: { name: 'Apotek Sehat Sentosa', W: 8, H: 6, ea: 4, f1: '#f2f8f2', f2: '#e2efe2', grout: '#b9cdb9', up: '#f7fbf7', upL: '#e6efe6', wa: '#a8dcb0', waL: '#94cc9e', trim: '#4fae5c', end: '#b9c6b9', sign: ['APOTEK SEHAT', '#4fae5c'] },
  warung: { name: 'Warung Makan Bu Tini', W: 9, H: 7, ea: 4.5, f1: '#d9c4a0', f2: '#cdb690', grout: '#a8906c', up: '#f6ead2', upL: '#e8dbc0', wa: '#c99a5a', waL: '#b8894a', trim: '#8a3b2e', end: '#c4ad88', sign: ['WARUNG BU TINI', '#8a3b2e'] },
  sekolah: { name: 'SD Sentosa 1 — Kelas & UKS', W: 11, H: 8, ea: 5.5, f1: '#eef0f4', f2: '#e2e5ec', grout: '#c2c7d2', up: '#fbfaf2', upL: '#ecebe0', wa: '#9fc7e8', waL: '#8ab6d8', trim: '#c0392b', end: '#c6c8cc', sign: ['UKS & KELAS 4', '#2f6fd0'] },
  balai: { name: 'Balai Warga — Posyandu', W: 10, H: 8, ea: 5, f1: '#efe6d6', f2: '#e4d8c4', grout: '#c4b49a', up: '#fbf7ee', upL: '#ece6da', wa: '#f2b8c8', waL: '#e2a6b8', trim: '#c0577a', end: '#cbbfae', sign: ['POSYANDU MAWAR', '#c0577a'] },
  rsud: { name: 'RSUD Sentosa — Lobi', W: 12, H: 8, ea: 6, f1: '#eef3f8', f2: '#e0e8f0', grout: '#b8c6d4', up: '#f6f9fc', upL: '#e4ebf2', wa: '#9fc2e6', waL: '#8ab0d8', trim: '#2f6fd0', end: '#b8c4ce', sign: ['RSUD SENTOSA', '#2f6fd0'] },
  rumahwarga: { name: 'Rumah Bu Ani', W: 8, H: 6, ea: 4, f1: '#d8c09c', f2: '#cfb690', grout: '#b09878', up: '#f6efe2', upL: '#e8e0d0', wa: '#9cc7e0', waL: '#8ab6d0', trim: '#5f8fb0', end: '#c9bfae', sign: null },
};
for (const id of Object.keys(TOWN_ROOMS)) {
  const R = TOWN_ROOMS[id];
  const back = CITY_BLD.find((B) => B.to === id);
  SCENE_DEFS[id] = {
    id, name: R.name, W: R.W, H: R.H, wallH: 56, indoor: true, town: true,
    exits: [{ a0: R.ea - 0.65, a1: R.ea + 0.65, b0: R.H - 0.28, b1: R.H + 1, to: 'yard', spawn: back ? back.spawn : [9, 15, 'down'], label: 'Keluar ke Kota', pa: R.ea, pb: R.H - 0.45, door: [Math.floor(R.ea), R.H - 1] }],
  };
  ROOM_STYLE[id] = R;
}
// kota menggantikan halaman kecil lama (id 'yard' dipertahankan demi simpanan & logika lama)
Object.assign(SCENE_DEFS.yard, {
  name: 'Kota Sentosa', W: CITY_W, H: CITY_H, wallH: 20, city: true,
  exits: CITY_BLD.map((B) => ({
    a0: B.a + B.door[0], a1: B.a + B.door[1], b0: B.b + B.d - 0.4, b1: B.b + B.d + 0.34, to: B.to, bld: B.id,
    spawn: B.to === 'house' ? [1.5, 7.15, 'up'] : B.to === 'lobby' ? [6.5, 9.15, 'up'] : [TOWN_ROOMS[B.to].ea, TOWN_ROOMS[B.to].H - 0.8, 'up'],
    label: B.label, pa: B.pa, pb: B.pb, door: B.front,
  })),
});
SCENE_DEFS.house.exits[0].spawn = CITY_BY.rumah.spawn;
SCENE_DEFS.house.exits[0].label = 'Keluar ke Kota';
{
  const ex = SCENE_DEFS.lobby.exits.find((e) => e.to === 'yard');
  ex.spawn = CITY_BY.klinik.spawn;
  ex.label = 'Keluar ke Kota';
}

/** Tata letak interior gedung kota. */
function townLayout(id, st) {
  if(id==='duty64'||id==='garage64')return pc6.room64(id);
  if(id==='museum63')return pc6.museum63();
  if (/^(reg61|ward61|annex62|home63|ruang9)_/.test(id)) return pc6.layout(id,st);
  const L = [];
  const add = (type, a, b, rot, extra) => L.push(Object.assign({ type, a, b, rot: rot || 0 }, extra || {}));
  if (id === 'toko') {
    add('rak_toko', 0, 0, 0, { variant: 'snack', shop: 'toko' });
    add('rak_toko', 2, 0, 0, { variant: 'minum', shop: 'toko' });
    add('rak_toko', 4, 0, 0, { variant: 'sembako', shop: 'toko' });
    add('rak_toko', 6, 0, 0, { variant: 'sabun', shop: 'toko' });
    add('kulkas_minum', 8, 0, 0, { shop: 'toko' });
    add('rak_toko', 0, 2, 1, { variant: 'snack', shop: 'toko' });
    add('karung_beras', 0, 5, 1, { shop: 'toko' });
    add('kasir_toko', 6, 4, 0, { shop: 'toko' });
    add('water_disp', 8, 3, 0);
    add('plant', 8, 6, 0);
    add('rak_toko', 3, 3, 0, { variant: 'minum', shop: 'toko' });
  } else if (id === 'apotek') {
    add('med_shelf', 0, 0, 0, { shop: 'apotek' });
    add('med_shelf', 2, 0, 0, { shop: 'apotek' });
    add('med_fridge', 4, 0, 0, { shop: 'apotek' });
    add('med_shelf', 5, 0, 0, { shop: 'apotek' });
    add('pharm_counter', 4, 2, 0, { shop: 'apotek', interact2: 'shop' });
    add('tensimeter', 0, 2, 1, { role: 'cek_tensi' });
    add('scale_height', 0, 4, 1, { role: 'cek_bb' });
    add('chair_wait', 2, 4, 0);
    add('chair_wait', 3, 4, 0);
    add('brochure_rack', 7, 3, 0);
    add('plant', 7, 5, 0);
  } else if (id === 'warung') {
    add('etalase_lauk', 2, 0, 0, { shop: 'warung' });
    add('kompor_warung', 4, 0, 0, { shop: 'warung' });
    add('kitchen', 5, 0, 0);
    add('water_disp', 8, 0, 0);
    add('meja_warung', 1, 3, 0, { shop: 'warung' });
    add('meja_warung', 5, 3, 0, { shop: 'warung' });
    add('meja_warung', 1, 5, 0, { shop: 'warung' });
    add('meja_warung', 6, 5, 0, { shop: 'warung' });
    add('plant', 0, 0, 0);
  } else if (id === 'sekolah') {
    add('papan_tulis', 1, 0, 0);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) add('meja_siswa', 1 + c, 2 + r * 2, 0);
    add('bookshelf', 5, 0, 0);
    // pojok UKS
    add('exam_bed', 7, 0, 0, { role: 'uks_bed' });
    add('cabinet_med', 8, 0, 0, { role: 'uks' });
    add('scale_height', 10, 2, 0, { role: 'uks' });
    add('sink', 10, 4, 0);
    add('screen_fold', 7, 3, 0);
    add('chair_wait', 8, 5, 0);
    add('chair_wait', 9, 5, 0);
  } else if (id === 'balai') {
    add('meja_posyandu', 1, 1, 0, { role: 'posyandu' });
    add('dacin', 4, 1, 0, { role: 'posyandu' });
    add('meja_posyandu', 6, 1, 0, { role: 'posyandu' });
    add('info_board', 9, 0, 0);
    add('med_fridge', 0, 0, 0);
    for (let c = 0; c < 4; c++) add('chair_wait', 2 + c, 5, 0);
    add('plant', 9, 7, 0);
    add('rug_batik', 6, 4, 0);
  } else if (id === 'rsud') {
    add('reception_long', 7, 2, 0, { role: 'rsud_info' });
    add('tv_queue', 11, 0, 0);
    add('info_board', 6, 0, 0, { role: 'rsud_board' });
    add('vending', 0, 0, 0, { role: 'vending' });
    add('wheelchair', 0, 3, 1);
    for (const [a, b] of [[2, 3], [3, 3], [4, 3], [2, 5], [3, 5], [4, 5]]) add('chair_wait', a, b, 0);
    add('plant', 11, 7, 0);
    add('plant', 0, 7, 1);
    add('sanitizer', 5, 0, 0);
  } else if (id === 'rumahwarga') {
    add('rug_batik', 2, 2, 0);
    add('sofa', 2, 1, 0, { role: 'hv_sofa' });
    add('tv_set', 2, 0, 0);
    add('coffee_table', 3, 3, 0);
    add('dining', 6, 1, 0);
    add('bookshelf', 0, 0, 1);
    add('plant', 7, 0, 0);
    add('bed_single', 0, 3, 1, { role: 'hv_bed' });
  }
  return L;
}

/* ---------- Render lantai & dinding interior kota ---------- */
function drawTownFloor(P, id, W, H) {
  const S = ROOM_STYLE[id];
  if (id==='duty64'||id==='museum63') drawPlanks(P,W,H,['#dea776','#ebb880','#eab07a','#e5ae78'],'#bc875e',1.75);
  else if (id === 'rumahwarga' || id === 'warung') drawPlanks(P, W, H, id === 'warung' ? ['#c9a878', '#bf9c6c', '#cfae80', '#c4a272'] : ['#d8c09c', '#cfb690', '#dcc6a4', '#d2ba96'], id === 'warung' ? '#a8885c' : '#b09878', 1.5);
  else {
    for (let a = 0; a < W; a++) {
      for (let b = 0; b < H; b++) {
        P.top(a, b, a + 1, b + 1, 0, S.grout);
        P.top(a + 0.0625, b + 0.0625, a + 1, b + 1, 0, (a + b) % 2 ? S.f1 : S.f2);
      }
    }
  }
  const R = TOWN_ROOMS[id];
  if (id==='duty64'||id==='museum63'){
    for(const [pad,col] of [[0,'#754b43'],[.08,'#ffe4a0'],[.16,'#146169'],[.32,'#349595'],[.43,'#287c80']])
      P.top(2.3+pad,2.2+pad,8.6-pad,6.4-pad,0,col);
    for(let i=0;i<9;i++)for(const b of [2.45,6])P.top(2.8+i*.63,b,3+i*.63,b+.12,0,'#ffd382');
  }
  if(id==='garage64')for(const y of [1,3.5,6]){P.top(.3,y-.4,4.7,y+1.35,0,'#52687b');for(const b of [y-.4,y+1.24])P.top(.3,b,4.7,b+.11,0,'#ffcf62');for(let i=0;i<6;i++)P.top(6.2,i+1,6.36,i+1.55,0,'#f7ae44')}
  // keset pintu masuk
  P.top(R.ea - 0.6, H - 0.8, R.ea + 0.6, H - 0.05, 0, '#4a3a33');
  for (let i = 0; i < 5; i++) P.top(R.ea - 0.55 + i * 0.24, H - 0.75, R.ea - 0.45 + i * 0.24, H - 0.1, 0, '#6b5a50');
  const t = WALL_T;
  P.fl(-t, W, H, -SLAB, 0, '#8a7a6a');
  P.fr(-t, H, W, -SLAB, 0, '#6f6050');
}
function drawTownWalls(P, id, def, st, phase) {
  if (/^(garage64|duty64|museum63|reg61_|ward61_|annex62_|home63_)/.test(id))return pc6.walls64(P,id,def,phase);
  const S = ROOM_STYLE[id];
  const W = def.W;
  const H = def.H;
  const WH = def.wallH;
  P.fl(0, W, 0, 0, WH, S.up);
  P.fr(0, H, 0, 0, WH, S.upL);
  P.fl(0, W, 0, 0, 16, S.wa);
  P.fr(0, H, 0, 0, 16, S.waL);
  P.fl(0, W, 0, 16, 18, S.trim);
  P.fr(0, H, 0, 16, 18, shade(S.trim, -0.1));
  P.fl(0, W, 0, 0, 2, shade(S.wa, -0.35));
  P.fr(0, H, 0, 0, 2, shade(S.waL, -0.35));
  const R = TOWN_ROOMS[id];
  if (R.sign) {
    const tw = (pixelTextWidth(R.sign[0]) + 6) / 16;
    const c = W / 2;
    P.fl(c - tw / 2, c + tw / 2, 0, 44, 51, R.sign[1]);
    P.wallText(R.sign[0], c - tw / 2 + 3 / 16, 0, 50, 'L', '#ffffff');
  }
  if (id === 'apotek') {
    drawPosterX(P, 'R', 6.4, 7.3, 22, 38, 'pills');
    drawPosterX(P, 'L', 4.4, 5.3, 22, 38, 'drop');
  } else if (id === 'warung') {
    drawWindow(P, 'L', 2.2, 3.8, 22, 40, phase, '#e8d8b8');
    drawPoster(P, 'R', 6.2, 7.4, 22, 36, 'sun');
  } else if (id === 'sekolah') {
    drawWindow(P, 'L', 2.0, 3.6, 22, 42, phase);
    drawWindow(P, 'L', 5.0, 6.6, 22, 42, phase);
    drawPosterX(P, 'R', 9.2, 10.1, 22, 38, 'gizi');
    drawPosterX(P, 'R', 6.1, 6.9, 22, 40, 'snellen');
  } else if (id === 'balai') {
    drawPosterX(P, 'R', 3.0, 3.9, 22, 38, 'gizi');
    drawPoster(P, 'R', 7.6, 8.6, 22, 36, 'heart');
    drawWindow(P, 'L', 2.4, 4.0, 22, 40, phase);
    drawWindow(P, 'L', 5.2, 6.8, 22, 40, phase);
  } else if (id === 'rsud') {
    drawPosterX(P, 'R', 1.6, 2.5, 22, 38, 'heart');
    drawPosterX(P, 'R', 3.2, 4.1, 22, 38, 'lung');
    drawWindow(P, 'L', 2.0, 3.6, 22, 42, phase);
    drawWindow(P, 'L', 5.0, 6.6, 22, 42, phase);
  } else if (id === 'rumahwarga') {
    drawWindow(P, 'R', 4.6, 5.8, 20, 40, phase);
    drawWindow(P, 'L', 1.6, 2.6, 20, 38, phase);
    drawPoster(P, 'L', 4.2, 4.8, 24, 34, 'sun');
  }
  capWalls(P, W, H, WH, '#ffffff', S.end);
}

/* ---------- Render tanah kota ---------- */
function drawCityGround(P, phase) {
  const W = CITY_W;
  const H = CITY_H;
  const rng = mulberry32(2026);
  const grass = ['#7cc45a', '#74bb53', '#82ca60', '#6fb64f'];
  const park = ['#86cf62', '#7ec75a', '#8dd469', '#79c257'];
  const field = ['#5fae48', '#66b54e'];
  const pav = ['#d8d2c4', '#cfc8b8'];
  for (let a = 0; a < W; a++) {
    for (let b = 0; b < H; b++) {
      const t = CITY_TILES[b * W + a];
      switch (t) {
        case CT.ROAD:
        case CT.CROSS:
          P.top(a, b, a + 1, b + 1, 0, '#424e62');
          for(let n=0;n<3;n++){
            const x=a+((n*3+a+b*3)%12)/16,y=b+((n*5+b+a*7)%14)/16;
            P.top(x,y,x+.125,y+.0625,0,n?'#47566b':'#3a475c')
          }
          break;
        case CT.WALK:
          P.top(a, b, a + 1, b + 1, 2, '#b8b2a6');
          P.top(a + 0.0625, b + 0.0625, a + 0.5, b + 0.5, 2, '#cec8bc');
          P.top(a + 0.5625, b + 0.0625, a + 1, b + 0.5, 2, '#c6c0b4');
          P.top(a + 0.0625, b + 0.5625, a + 0.5, b + 1, 2, '#c6c0b4');
          P.top(a + 0.5625, b + 0.5625, a + 1, b + 1, 2, '#cec8bc');
          break;
        case CT.PLAZA:
        case CT.MARKET:
          P.top(a, b, a + 1, b + 1, 0, t === CT.MARKET ? '#b4aea2' : '#bdb5a4');
          P.top(a + 0.0625, b + 0.0625, a + 1, b + 1, 0, t === CT.MARKET ? '#c8c2b6' : pav[(a + b) % 2]);
          break;
        case CT.LOT:
          P.top(a, b, a + 1, b + 1, 0, '#6a7078');
          P.top(a + 0.05, b, a + 0.11, b + 1, 0, '#eef0f2');
          break;
        case CT.PATH:
          P.top(a, b, a + 1, b + 1, 0, '#c9b48a');
          P.top(a + 0.12, b + 0.12, a + 0.48, b + 0.46, 0, '#d8c49a');
          P.top(a + 0.55, b + 0.5, a + 0.9, b + 0.88, 0, '#d8c49a');
          break;
        case CT.FIELD:
          P.top(a, b, a + 1, b + 1, 0, field[(a + Math.floor(b / 2)) % 2]);
          break;
        case CT.PARK:
          P.top(a, b, a + 1, b + 1, 0, park[Math.floor(rng() * park.length)]);
          break;
        case CT.SAND:
          P.top(a, b, a + 1, b + 1, 0, '#e8d4a0');
          if (rng() < 0.5) P.top(a + rng() * 0.8, b + rng() * 0.8, a + 0.2 + rng() * 0.6, b + 0.2 + rng() * 0.6, 0, '#dcc690');
          break;
        case CT.SOIL:
          P.top(a, b, a + 1, b + 1, 0, '#8a6a4a');
          break;
        default:
          P.top(a, b, a + 1, b + 1, 0, grass[Math.floor(rng() * grass.length)]);
      }
    }
  }
  // tekstur rumput & bunga liar
  for (let i = 0; i < W * H * 3; i++) {
    const a = Math.floor(rng() * W * 16) / 16;
    const b = Math.floor(rng() * H * 16) / 16;
    const t = CITY_TILES[Math.floor(b) * W + Math.floor(a)];
    if (t === CT.GRASS || t === CT.PARK || t === CT.FIELD) P.top(a, b, a + 0.0625, b + 0.0625, 0, rng() < 0.5 ? '#5f9f45' : '#9ad672');
  }
  // tepi trotoar (kerb) yang terlihat
  for (let a = 0; a < W; a++) {
    for (let b = 0; b < H; b++) {
      if (CITY_TILES[b * W + a] !== CT.WALK) continue;
      const below = cityTile(a, b + 1);
      const right = cityTile(a + 1, b);
      if (below >= 0 && below !== CT.WALK) P.fl(a, a + 1, b + 1, 0, 2, '#8f897d');
      if (right >= 0 && right !== CT.WALK) P.fr(b, b + 1, a + 1, 0, 2, '#7f796d');
    }
  }
  // Lajur, kanstin, garis henti dan jalur pemandu.
  for(const [vertical,len,center] of [[false,W,20],[false,W,40],[true,H,24]]){
    const box=(x,y,u,v,z,col)=>vertical?P.top(y,x,v,u,z,col):P.top(x,y,u,v,z,col);
    for(let x=0;x<len;x++){
      const tile=vertical?cityTile(center,x):cityTile(x,center);
      const delta=vertical?Math.min(Math.abs(x+.5-20),Math.abs(x+.5-40)):Math.abs(x+.5-24);
      if(delta<=2||tile===CT.CROSS)continue;
      box(x,center-1.36,x+1,center+1.36,2,'#414d60');
      for(const d of [-.72,.72])for(const u of [-.29,.29])box(x,center+d+u-.05,x+1,center+d+u+.05,2,'#3e485b');
      if(x%3===1)box(x+.12,center-.25,x+.22,center-.19,2,'#516076');
      for(const sign of [-1,1]){
        const line=(d,w,h,col)=>box(x,center+sign*d-w,x+1,center+sign*d+w,h,col);
        line(1.26,.05,0,'#e6eadc');line(1.43,.085,2,x%2?'#334059':'#f0f0db');
        line(1.78,.07,2,'#edaf46');
        if(x%7===3)for(let k=0;k<4;k++)box(x+.08+k*.21,center+sign*1.61-.09,x+.19+k*.21,center+sign*1.61+.09,2,'#44586a');
      }
      if(x%2===0)box(x+.05,center-.078,x+.95,center+.078,0,'#fff3b6');
      if(delta===2.5)box(x+.36,center-1.23,x+.57,center+1.23,0,'#f4f0de');
      if(x%12===3&&delta>4)for(const d of [-1,1]){
        const mid=center+d*.72;
        box(x-.38,mid-.075,x+.4,mid+.075,0,'#dbe4dc');
        for(let j=0;j<4;j++){const a=x+d*(.25+j*.1);box(a,mid-.25+j*.05,a+.12,mid+.25-j*.05,0,'#dbe4dc')}
      }
    }
  }
  // zebra cross
  for (let a = 0; a < W; a++) {
    for (let b = 0; b < H; b++) {
      if (CITY_TILES[b * W + a] !== CT.CROSS) continue;
      if([19,39].includes(b)&&![22,25].includes(a)){
        P.top(a,b-.36,a+1,b+2.36,2,'#414d60');
        for(let j=0;j<8;j++)P.top(a+.07,b-.28+j*.33,a+.93,b-.09+j*.33,2,'#f7f3d5');
        continue;
      }
      if([20,40].includes(b)&&![22,25].includes(a))continue;
      const alongB = b === 18 || b === 21 || b === 38 || b === 41;
      if (alongB) for (let k = 0; k < 4; k++) P.top(a + 0.06 + k * 0.25, b + 0.1, a + 0.18 + k * 0.25, b + 0.9, 0, '#f4f4f4');
      else for (let k = 0; k < 4; k++) P.top(a + 0.1, b + 0.06 + k * 0.25, a + 0.9, b + 0.18 + k * 0.25, 0, '#f4f4f4');
    }
  }
  // garis lapangan
  P.top(27.2, 22.2, 39.8, 22.28, 0, '#e8f4e0');
  P.top(27.2, 29.72, 39.8, 29.8, 0, '#e8f4e0');
  P.top(27.2, 22.2, 27.28, 29.8, 0, '#e8f4e0');
  P.top(39.72, 22.2, 39.8, 29.8, 0, '#e8f4e0');
  P.top(33.46, 22.2, 33.54, 29.8, 0, '#e8f4e0');
  for (let k = 0; k < 24; k++) {
    const ang = (k / 24) * Math.PI * 2;
    P.top(33.5 + Math.cos(ang) * 1.4, 26 + Math.sin(ang) * 1.4, 33.58 + Math.cos(ang) * 1.4, 26.08 + Math.sin(ang) * 1.4, 0, '#e8f4e0');
  }
  // parkir: kotak marka
  for (let b = 14; b < 18; b++) P.top(0, b + 0.95, 3, b + 1, 0, '#eef0f2');
  // garis stop di persimpangan
  P.top(21.9, 19, 22, 21, 0, '#ffffff');
  P.top(26, 19, 26.1, 21, 0, '#ffffff');
  P.top(23, 17.9, 25, 18, 0, '#ffffff');
  P.top(23, 22, 25, 22.1, 0, '#ffffff');
  // tepi kota
  const t = WALL_T;
  P.fl(-t, W, H, -SLAB, 0, '#7a5a3e');
  P.fr(-t, H, W, -SLAB, 0, '#644630');
  P.fl(-t, W, H, -2, 0, '#5f9f45');
  P.fr(-t, H, W, -2, 0, '#4f8f3a');
  void phase;
}

/** Titik acak dekat rumah dokter untuk kucing berkeliaran di kota. */
function catYardTarget() {
  return [27 + Math.floor(Math.random() * 8), 14 + Math.floor(Math.random() * 4)];
}
