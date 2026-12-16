
/* ===================================================================
 * 06 — PETA: Rumah, Halaman, Klinik (lantai, dinding, latar)
 * =================================================================== */

const WALL_T = 0.25;
const SLAB = 7;
/** 5.0: kumpulan jam dinding saat merender latar ruangan (jarum digambar per frame). */
let _BG_CLOCKS = null;
/** 5.0: cuaca untuk jendela di latar ruangan: '' | 'c' (mendung) | 'r' (hujan). */
let PCL_WXBG = '';

const SKY = {
  pagi: ['#9fd2f2', '#ffd9a8'],
  siang: ['#7cc6f2', '#cdeefb'],
  sore: ['#ff9467', '#ffd08a'],
  malam: ['#121a3a', '#2a3768'],
};

function wallRect(P, side, s0, s1, z0, z1, c) {
  if (side === 'R') P.fl(s0, s1, 0, z0, z1, c);
  else P.fr(s0, s1, 0, z0, z1, c);
}

function drawWindow(P, side, s0, s1, z0, z1, phase, frameCol) {
  const frame = frameCol || '#f4f1ea';
  const frameD = shade(frame, -0.18);
  wallRect(P, side, s0 - 0.0625, s1 + 0.0625, z0 - 2, z1 + 2, frameD);
  wallRect(P, side, s0, s1, z0, z1, frame);
  let sky = SKY[phase] || SKY.siang;
  const wxk = PCL_WXBG;
  if (wxk) {
    const k = wxk === 'r' ? 0.62 : 0.38;
    sky = [mixHex(sky[0], phase === 'malam' ? '#1a1e2a' : '#7f8898', k), mixHex(sky[1], phase === 'malam' ? '#262b3a' : '#a3abb8', k)];
  }
  const gs0 = s0 + 0.0625;
  const gs1 = s1 - 0.0625;
  const gz0 = z0 + 2;
  const gz1 = z1 - 2;
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const za = Math.round(gz0 + ((gz1 - gz0) * i) / bands);
    const zb = Math.round(gz0 + ((gz1 - gz0) * (i + 1)) / bands);
    wallRect(P, side, gs0, gs1, za, zb, mixHex(sky[1], sky[0], i / (bands - 1)));
  }
  const rng = mulberry32(Math.floor(s0 * 100 + z0));
  if (phase === 'malam') {
    for (let i = 0; i < 4; i++) {
      const s = gs0 + 0.0625 + rng() * (gs1 - gs0 - 0.15);
      const z = gz0 + 6 + Math.floor(rng() * (gz1 - gz0 - 8));
      wallRect(P, side, s, s + 0.0625, z, z + 1, '#fff6c0');
    }
    wallRect(P, side, gs0, gs1, gz0, gz0 + 4, '#1b2a3e');
  } else {
    const leaf = phase === 'sore' ? '#c98a4a' : '#7fbf6a';
    const leafD = phase === 'sore' ? '#a8683a' : '#5f9f52';
    wallRect(P, side, gs0, gs1, gz0, gz0 + 3, leafD);
    for (let s = gs0; s < gs1 - 0.06; s += 0.125) {
      const hgt = 3 + Math.floor(rng() * 6);
      wallRect(P, side, s, s + 0.125, gz0 + 2, gz0 + hgt, rng() < 0.5 ? leaf : leafD);
    }
    if ((phase === 'siang' || phase === 'pagi') && !wxk) {
      const cs = gs0 + 0.125 + rng() * 0.3;
      wallRect(P, side, cs, cs + 0.3125, gz1 - 7, gz1 - 5, '#ffffff');
      wallRect(P, side, cs + 0.0625, cs + 0.25, gz1 - 5, gz1 - 4, '#ffffff');
    }
  }
  if (wxk === 'r') {
    // butiran hujan di kaca (statis)
    const rr = mulberry32(Math.floor(s0 * 37 + z1));
    for (let s = gs0 + 0.0625; s < gs1 - 0.0625; s += 0.125) {
      for (let k = 0; k < 2; k++) {
        const z = gz0 + 2 + Math.floor(rr() * Math.max(1, gz1 - gz0 - 7));
        wallRect(P, side, s, s + 0.0625, z, z + 3, 'rgba(225,238,250,0.75)');
        wallRect(P, side, s + 0.0625, s + 0.125, z - 1, z, 'rgba(225,238,250,0.5)');
      }
    }
  }
  const mid = Math.round(((s0 + s1) / 2) * 16) / 16;
  wallRect(P, side, mid - 0.0625, mid, gz0, gz1, frame);
  const zm = Math.round((gz0 + gz1) / 2);
  wallRect(P, side, gs0, gs1, zm, zm + 1, frame);
  wallRect(P, side, gs0, gs0 + 0.0625, gz1 - 8, gz1, 'rgba(255,255,255,0.35)');
  if (side === 'R') P.box(s0 - 0.0625, 0, s1 + 0.0625, 0.1875, z0 - 3, z0 - 1, frame);
  else P.box(0, s0 - 0.0625, 0.1875, s1 + 0.0625, z0 - 3, z0 - 1, frame);
}

function drawPoster(P, side, s0, s1, z0, z1, kind) {
  wallRect(P, side, s0, s1, z0, z1, '#3a2f2a');
  wallRect(P, side, s0 + 0.0625, s1 - 0.0625, z0 + 1, z1 - 1, kind === 'heart' ? '#fff3e0' : kind === 'wash' ? '#e6f6ff' : kind === 'sun' ? '#ffe0a8' : '#f0f0f8');
  const m = (s0 + s1) / 2;
  const zc = (z0 + z1) / 2;
  if (kind === 'heart') {
    wallRect(P, side, m - 0.1875, m, zc, zc + 3, '#e5484d');
    wallRect(P, side, m, m + 0.1875, zc, zc + 3, '#e5484d');
    wallRect(P, side, m - 0.125, m + 0.125, zc - 3, zc, '#e5484d');
    wallRect(P, side, m - 0.0625, m + 0.0625, zc - 5, zc - 3, '#e5484d');
    wallRect(P, side, m - 0.125, m - 0.0625, zc + 2, zc + 3, '#ffffff');
  } else if (kind === 'wash') {
    wallRect(P, side, m - 0.1875, m + 0.1875, zc - 4, zc - 1, '#5aa7ee');
    wallRect(P, side, m - 0.125, m + 0.125, zc, zc + 4, '#f7cba6');
    wallRect(P, side, m - 0.0625, m, zc + 4, zc + 6, '#f7cba6');
    wallRect(P, side, m + 0.0625, m + 0.125, zc + 1, zc + 2, '#ffffff');
  } else if (kind === 'sun') {
    wallRect(P, side, m - 0.125, m + 0.125, zc - 2, zc + 3, '#f39a3d');
    wallRect(P, side, s0 + 0.0625, s1 - 0.0625, z0 + 1, z0 + 4, '#5f9f52');
  } else {
    wallRect(P, side, m - 0.0625, m + 0.0625, zc - 5, zc + 5, '#e5484d');
    wallRect(P, side, m - 0.1875, m + 0.1875, zc - 1, zc + 2, '#e5484d');
  }
}

function drawWallShelf(P, side, s0, s1, z, items) {
  if (side === 'R') P.box(s0, 0, s1, 0.25, z - 2, z, '#a8683c', { hl: true });
  else P.box(0, s0, 0.25, s1, z - 2, z, '#a8683c', { hl: true });
  let s = s0 + 0.0625;
  for (const it of items) {
    const w = it.w || 0.0625;
    if (side === 'R') P.box(s, 0.0625, s + w, 0.1875, z, z + it.h, it.c);
    else P.box(0.0625, s, 0.1875, s + w, z, z + it.h, it.c);
    s += w + (it.gap || 0);
  }
}

/* ---------- Wallpaper rumah ---------- */
const WALLPAPERS = {
  krem: { name: 'Krem Hangat', price: 0, cozy: 0, base: '#ebb98f', desc: 'Dinding peach hangat bawaan rumah.' },
  garis: { name: 'Garis Mint', price: 120, cozy: 3, base: '#cfe9d6', stripe: '#b5dcc3', desc: 'Garis-garis segar menenangkan.' },
  bunga: { name: 'Bunga Sakura', price: 180, cozy: 4, base: '#f7d6db', motif: '#e88fa3', desc: 'Motif bunga mungil yang manis.' },
  kayu: { name: 'Panel Kayu', price: 260, cozy: 5, base: '#f2e2c4', panel: '#b97f4a', desc: 'Panel kayu klasik ala kabin.' },
  malam: { name: 'Langit Bintang', price: 320, cozy: 6, base: '#34497a', star: '#ffe27a', desc: 'Tidur di bawah taburan bintang.' },
};

function drawHouseWalls(P, W, H, WH, wpId) {
  const wp = WALLPAPERS[wpId] || WALLPAPERS.krem;
  const R = wp.base;
  const L = shade(wp.base, -0.1);
  P.fl(0, W, 0, 0, WH, R);
  P.fr(0, H, 0, 0, WH, L);
  const rng = mulberry32(17);
  if (wpId === 'garis') {
    for (let s = 0; s < W; s += 0.375) P.fl(s, s + 0.125, 0, 3, WH, wp.stripe);
    for (let s = 0; s < H; s += 0.375) P.fr(s, s + 0.125, 0, 3, WH, shade(wp.stripe, -0.1));
  } else if (wpId === 'bunga') {
    const flower = (side, s, z, c) => {
      wallRect(P, side, s, s + 0.0625, z, z + 3, c);
      wallRect(P, side, s - 0.0625, s + 0.125, z + 1, z + 2, c);
      wallRect(P, side, s, s + 0.0625, z + 1, z + 2, '#fff3b0');
    };
    for (let i = 0; i < W * 2; i++) for (let j = 0; j < 5; j++) flower('R', 0.25 + i * 0.5 + (j % 2) * 0.25, 8 + j * 11, wp.motif);
    for (let i = 0; i < H * 2; i++) for (let j = 0; j < 5; j++) flower('L', 0.25 + i * 0.5 + (j % 2) * 0.25, 8 + j * 11, shade(wp.motif, -0.1));
  } else if (wpId === 'kayu') {
    P.fl(0, W, 0, 0, 22, wp.panel);
    P.fr(0, H, 0, 0, 22, shade(wp.panel, -0.12));
    for (let s = 0.5; s < W; s += 0.5) P.fl(s, s + 0.0625, 0, 3, 22, shade(wp.panel, -0.25));
    for (let s = 0.5; s < H; s += 0.5) P.fr(s, s + 0.0625, 0, 3, 22, shade(wp.panel, -0.3));
    P.fl(0, W, 0, 22, 24, shade(wp.panel, 0.2));
    P.fr(0, H, 0, 22, 24, shade(wp.panel, 0.1));
  } else if (wpId === 'malam') {
    for (let i = 0; i < 60; i++) {
      const s = Math.floor(rng() * W * 16) / 16;
      const z = 6 + Math.floor(rng() * (WH - 10));
      P.fl(s, s + 0.0625, 0, z, z + 1, rng() < 0.3 ? '#ffffff' : wp.star);
    }
    for (let i = 0; i < 45; i++) {
      const s = Math.floor(rng() * H * 16) / 16;
      const z = 6 + Math.floor(rng() * (WH - 10));
      P.fr(s, s + 0.0625, 0, z, z + 1, rng() < 0.3 ? '#ffffff' : wp.star);
    }
    P.fl(5.5, 5.875, 0, 44, 50, '#fff3c0');
    P.fl(5.625, 5.9375, 0, 45, 49, wp.base);
  } else {
    for (let i = 0; i < 90; i++) {
      const s = Math.floor(rng() * W * 16) / 16;
      const z = 4 + Math.floor(rng() * (WH - 6));
      P.fl(s, s + 0.0625, 0, z, z + 1, shade(R, -0.04));
    }
    for (let i = 0; i < 70; i++) {
      const s = Math.floor(rng() * H * 16) / 16;
      const z = 4 + Math.floor(rng() * (WH - 6));
      P.fr(s, s + 0.0625, 0, z, z + 1, shade(L, -0.04));
    }
  }
  P.fl(0, W, 0, 0, 3, '#9a6a44');
  P.fr(0, H, 0, 0, 3, '#86593a');
  return wp;
}

/* ---------- Lantai rumah ---------- */
const FLOORS = {
  parket: { name: 'Parket Kayu', price: 0, cozy: 0, desc: 'Lantai kayu oranye hangat.' },
  gelap: { name: 'Kayu Gelap', price: 150, cozy: 3, desc: 'Papan kayu walnut yang elegan.' },
  ubin: { name: 'Ubin Kotak', price: 110, cozy: 2, desc: 'Ubin krem-terakota klasik.' },
  tatami: { name: 'Tatami', price: 220, cozy: 4, desc: 'Tikar jerami ala rumah Jepang.' },
  karpet: { name: 'Karpet Lembut', price: 300, cozy: 6, desc: 'Lantai berkarpet empuk dari ujung ke ujung.' },
};

function drawPlanks(P, W, H, cols, seam, len) {
  P.top(0, 0, W, H, 0, seam);
  const rng = mulberry32(99);
  const strip = 0.25;
  for (let s = 0; s < H / strip; s++) {
    const b0 = s * strip;
    const off = (s % 3) * (len / 3);
    for (let a = -off; a < W; a += len) {
      const a0 = Math.max(0, a);
      const a1 = Math.min(W, a + len);
      if (a1 - a0 < 0.1) continue;
      const c = cols[Math.floor(rng() * cols.length)];
      P.top(a0 + (a0 > 0 ? 0.0625 : 0), b0 + 0.0625, a1, b0 + strip, 0, c);
    }
  }
}

function drawHouseFloor(P, W, H, flId) {
  if (flId === 'gelap') {
    drawPlanks(P, W, H, ['#6e4630', '#7a4e36', '#65402c', '#74492f'], '#3e2618', 1.5);
  } else if (flId === 'ubin') {
    for (let a = 0; a < W; a++) {
      for (let b = 0; b < H; b++) {
        P.top(a, b, a + 1, b + 1, 0, '#b9a58a');
        P.top(a + 0.0625, b + 0.0625, a + 1, b + 1, 0, (a + b) % 2 ? '#e9d8b8' : '#d98a5e');
      }
    }
  } else if (flId === 'tatami') {
    for (let a = 0; a < W; a += 2) {
      for (let b = 0; b < H; b++) {
        const horiz = (Math.floor(a / 2) + b) % 2 === 0;
        if (horiz) {
          P.top(a, b, Math.min(W, a + 2), b + 1, 0, '#7a8a4a');
          P.top(a + 0.0625, b + 0.125, Math.min(W, a + 2) - 0.0625, b + 0.875, 0, '#cfc98f');
        } else {
          P.top(a, b, a + 1, b + 1, 0, '#7a8a4a');
          P.top(a + 0.125, b + 0.0625, a + 0.875, b + 1, 0, '#c8c286');
          if (a + 1 < W) {
            P.top(a + 1, b, a + 2, b + 1, 0, '#7a8a4a');
            P.top(a + 1.125, b + 0.0625, a + 1.875, b + 1, 0, '#d2cc92');
          }
        }
      }
    }
  } else if (flId === 'karpet') {
    P.top(0, 0, W, H, 0, '#e8d6bf');
    const rng = mulberry32(31);
    for (let i = 0; i < W * H * 6; i++) {
      const a = Math.floor(rng() * W * 16) / 16;
      const b = Math.floor(rng() * H * 16) / 16;
      P.top(a, b, a + 0.0625, b + 0.0625, 0, rng() < 0.5 ? '#f2e4d0' : '#d9c4a8');
    }
  } else {
    drawPlanks(P, W, H, ['#c8773e', '#bd6f39', '#d18243', '#c27440', '#cc7b40'], '#8c4c28', 1);
  }
}

/* ---------- Poster tambahan (rumah sakit) ---------- */
function drawPosterX(P, side, s0, s1, z0, z1, kind) {
  const base = { snellen: '#ffffff', body: '#f0f6ff', rad: '#ffe680', pills: '#eefaf2', drop: '#fff0f0', lung: '#eef4ff', nosmoke: '#ffffff', gizi: '#fff7e0' };
  if (!base[kind]) return drawPoster(P, side, s0, s1, z0, z1, kind);
  wallRect(P, side, s0, s1, z0, z1, '#3a2f2a');
  wallRect(P, side, s0 + 0.0625, s1 - 0.0625, z0 + 1, z1 - 1, base[kind]);
  const m = (s0 + s1) / 2;
  const zc = Math.round((z0 + z1) / 2);
  const W = (s1 - s0) / 2 - 0.125;
  if (kind === 'snellen') {
    let z = z1 - 4;
    let w = W;
    for (let r = 0; r < 6 && z > z0 + 2; r++) {
      const n = r + 1;
      const step = (w * 2) / n;
      for (let k = 0; k < n; k++) wallRect(P, side, m - w + k * step + step * 0.25, m - w + k * step + step * 0.75, z - (6 - r), z, '#2a1c24');
      z -= 8 - r;
      w *= 0.86;
    }
    wallRect(P, side, s0 + 0.0625, s1 - 0.0625, z0 + 1, z0 + 2, '#e5484d');
  } else if (kind === 'body') {
    wallRect(P, side, m - 0.0625, m + 0.0625, zc + 6, zc + 9, '#f7cba6');
    wallRect(P, side, m - 0.125, m + 0.125, zc - 3, zc + 6, '#e5484d');
    wallRect(P, side, m - 0.0625, m + 0.0625, zc - 1, zc + 4, '#5aa7ee');
    wallRect(P, side, m - 0.25, m - 0.125, zc - 1, zc + 5, '#f7cba6');
    wallRect(P, side, m + 0.125, m + 0.25, zc - 1, zc + 5, '#f7cba6');
    wallRect(P, side, m - 0.125, m - 0.0625, zc - 9, zc - 3, '#3a5ab0');
    wallRect(P, side, m + 0.0625, m + 0.125, zc - 9, zc - 3, '#3a5ab0');
  } else if (kind === 'rad') {
    wallRect(P, side, m - 0.0625, m + 0.0625, zc - 1, zc + 1, '#2a1c24');
    wallRect(P, side, m - 0.25, m - 0.0625, zc + 2, zc + 6, '#2a1c24');
    wallRect(P, side, m + 0.0625, m + 0.25, zc + 2, zc + 6, '#2a1c24');
    wallRect(P, side, m - 0.125, m + 0.125, zc - 7, zc - 3, '#2a1c24');
  } else if (kind === 'pills') {
    wallRect(P, side, m - 0.25, m, zc, zc + 3, '#e5484d');
    wallRect(P, side, m, m + 0.25, zc, zc + 3, '#ffffff');
    wallRect(P, side, m - 0.1875, m + 0.0625, zc - 6, zc - 3, '#5aa7ee');
    wallRect(P, side, m + 0.0625, m + 0.3125, zc - 6, zc - 3, '#ffd84d');
  } else if (kind === 'drop') {
    wallRect(P, side, m - 0.0625, m + 0.0625, zc + 3, zc + 6, '#e5484d');
    wallRect(P, side, m - 0.125, m + 0.125, zc - 2, zc + 3, '#e5484d');
    wallRect(P, side, m - 0.1875, m + 0.1875, zc - 6, zc - 2, '#e5484d');
    wallRect(P, side, m - 0.125, m - 0.0625, zc - 3, zc, '#ffffff');
  } else if (kind === 'lung') {
    wallRect(P, side, m - 0.0625, m + 0.0625, zc + 2, zc + 8, '#c9c9d3');
    wallRect(P, side, m - 0.3125, m - 0.0625, zc - 7, zc + 3, '#ff8fb5');
    wallRect(P, side, m + 0.0625, m + 0.3125, zc - 7, zc + 3, '#ff8fb5');
  } else if (kind === 'nosmoke') {
    wallRect(P, side, m - 0.25, m + 0.25, zc - 6, zc + 6, '#e5484d');
    wallRect(P, side, m - 0.1875, m + 0.1875, zc - 5, zc + 5, '#ffffff');
    wallRect(P, side, m - 0.1875, m + 0.125, zc - 1, zc + 1, '#7a7a88');
    wallRect(P, side, m - 0.25, m + 0.25, zc, zc + 1, '#e5484d');
  } else if (kind === 'gizi') {
    wallRect(P, side, m - 0.25, m + 0.25, zc - 6, zc - 4, '#c98d50');
    wallRect(P, side, m - 0.1875, m, zc - 4, zc + 2, '#5fcf62');
    wallRect(P, side, m, m + 0.1875, zc - 4, zc + 1, '#e5484d');
    wallRect(P, side, m - 0.0625, m + 0.0625, zc + 2, zc + 6, '#ffd84d');
  }
}

/** Pintu pada dinding belakang rumah sakit (side 'R' = dinding kanan, 'L' = dinding kiri). */
function drawDoor(P, d, st) {
  const side = d.side;
  const locked = d.room && ROOM_INFO[d.room] && !ROOM_INFO[d.room].open(st);
  const frame = d.exit ? '#7d8b94' : '#6f7f88';
  const s0 = d.s0;
  const s1 = d.s1;
  wallRect(P, side, s0, s1, 0, 42, frame);
  const glass = locked ? '#9aa3ae' : d.style === 'solid' ? '#c9a77a' : '#9fd2e8';
  const mid = Math.round(((s0 + s1) / 2) * 16) / 16;
  wallRect(P, side, s0 + 0.125, mid - 0.0625, 1, 39, glass);
  wallRect(P, side, mid + 0.0625, s1 - 0.125, 1, 39, glass);
  if (!locked) {
    wallRect(P, side, s0 + 0.25, s0 + 0.375, 10, 36, 'rgba(255,255,255,0.5)');
    wallRect(P, side, mid + 0.1875, mid + 0.3125, 10, 36, 'rgba(255,255,255,0.5)');
  }
  wallRect(P, side, mid - 0.1875, mid - 0.0625, 18, 22, '#4f5a62');
  wallRect(P, side, mid + 0.0625, mid + 0.1875, 18, 22, '#4f5a62');
  if (locked) {
    wallRect(P, side, mid - 0.25, mid + 0.25, 22, 31, '#e5484d');
    wallRect(P, side, mid - 0.125, mid + 0.125, 31, 35, '#e5484d');
    wallRect(P, side, mid - 0.0625, mid + 0.0625, 31, 34, glass);
    wallRect(P, side, mid - 0.0625, mid + 0.0625, 24, 28, '#ffffff');
  }
  if (d.label) {
    const tw = (pixelTextWidth(d.label) + 4) / 16;
    const c = (s0 + s1) / 2;
    const p0 = c - tw / 2;
    const p1 = c + tw / 2;
    const plate = d.exit ? '#2f9a5a' : locked ? '#7a7a88' : d.plate || '#2f8f8a';
    wallRect(P, side, p0, p1, 43, 51, plate);
    if (side === 'R') P.wallText(d.label, p0 + 2 / 16, 0, 50, 'L', '#ffffff');
    else P.wallText(d.label, 0, p1 - 2 / 16, 50, 'R', '#ffffff');
  }
}

/** Gaya tiap ruangan rumah sakit. */
const ROOM_STYLE = {
  lobby: { f1: '#f3efe6', f2: '#e6dfd0', grout: '#c9bfae', up: '#f4f7f6', upL: '#e2eae9', wa: '#8fd3c6', waL: '#7cc2b5', trim: '#3fb6b0', end: '#b9c6cc' },
  poli: { f1: '#e3f1fa', f2: '#d2e8f6', grout: '#a9c6d8', up: '#f2f8fb', upL: '#dfeaf0', wa: '#a9d4ef', waL: '#94c3e0', trim: '#5aa7ee', end: '#b9c6cc' },
  farmasi: { f1: '#eef7ee', f2: '#ddeedd', grout: '#b5ccb5', up: '#f6faf6', upL: '#e3ece3', wa: '#a8dcb0', waL: '#94cc9e', trim: '#4fae5c', end: '#b9c6cc' },
  lab: { f1: '#f1f1f6', f2: '#e2e2ec', grout: '#bdbdcc', up: '#f7f7fb', upL: '#e6e6f0', wa: '#cbbfe8', waL: '#b9acda', trim: '#8a6bbf', end: '#b9c6cc' },
  rad: { f1: '#dfe5ea', f2: '#cfd7de', grout: '#a6b1ba', up: '#eef1f4', upL: '#dce2e7', wa: '#b9c4cc', waL: '#a7b3bc', trim: '#e6b422', end: '#a8b4bc' },
  igd: { f1: '#f6eeee', f2: '#ecdede', grout: '#ccb5b5', up: '#faf5f5', upL: '#ece3e3', wa: '#f2b3b0', waL: '#e2a19e', trim: '#d8443c', end: '#c4b8b8' },
  inap: { f1: '#e9d9c2', f2: '#dfcbb0', grout: '#bfa888', up: '#fbf6ec', upL: '#ece5d8', wa: '#c9dfb8', waL: '#b6cfa4', trim: '#7fae5c', end: '#c9bfae' },
};

/* ---------- Definisi peta ---------- */
const SCENE_DEFS = {
  house: {
    id: 'house', name: 'Rumah', W: 10, H: 8, wallH: 60, indoor: true,
    exits: [{ a0: 0.85, a1: 2.15, b0: 7.72, b1: 9, to: 'yard', spawn: [0.95, 3.5, 'right'], label: 'Keluar ke Halaman', pa: 1.5, pb: 7.6 }],
    reserved: [[1, 7], [1, 6]],
  },
  yard: {
    id: 'yard', name: 'Halaman', W: 9, H: 7, wallH: 64, indoor: false,
    exits: [
      { a0: -1, a1: 0.42, b0: 3.05, b1: 3.95, to: 'house', spawn: [1.5, 7.15, 'up'], label: 'Masuk Rumah', pa: 0.3, pb: 3.5 },
      { a0: 5.05, a1: 6.45, b0: -1, b1: 0.42, to: 'lobby', spawn: [6.5, 9.15, 'up'], label: 'Masuk Klinik', pa: 5.75, pb: 0.3 },
    ],
  },
  lobby: {
    id: 'lobby', name: 'Lobi & Pendaftaran', W: 13, H: 10, wallH: 60, indoor: true, hospital: true,
    exits: [
      { a0: 5.85, a1: 7.15, b0: 9.72, b1: 11, to: 'yard', spawn: [5.75, 0.95, 'down'], label: 'Keluar ke Halaman', pa: 6.5, pb: 9.55, door: [6, 9] },
      { a0: 1.05, a1: 2.45, b0: -1, b1: 0.42, to: 'poli', room: 'poli', spawn: [0.95, 6.0, 'right'], label: 'Masuk Poliklinik', pa: 1.75, pb: 0.3, door: [1, 0] },
      { a0: 5.05, a1: 6.45, b0: -1, b1: 0.42, to: 'lab', room: 'lab', spawn: [0.95, 6.0, 'right'], label: 'Masuk Laboratorium', pa: 5.75, pb: 0.3, door: [5, 0] },
      { a0: 9.05, a1: 10.45, b0: -1, b1: 0.42, to: 'rad', room: 'rad', spawn: [0.95, 6.0, 'right'], label: 'Masuk Radiologi', pa: 9.75, pb: 0.3, door: [9, 0] },
      { a0: -1, a1: 0.42, b0: 1.05, b1: 2.45, to: 'igd', room: 'igd', spawn: [0.95, 7.0, 'right'], label: 'Masuk IGD', pa: 0.3, pb: 1.75, door: [0, 1] },
      { a0: -1, a1: 0.42, b0: 4.55, b1: 5.95, to: 'farmasi', room: 'farmasi', spawn: [0.95, 6.0, 'right'], label: 'Masuk Farmasi', pa: 0.3, pb: 5.25, door: [0, 5] },
      { a0: -1, a1: 0.42, b0: 7.55, b1: 8.95, to: 'inap', room: 'inap', spawn: [0.95, 7.0, 'right'], label: 'Masuk Rawat Inap', pa: 0.3, pb: 8.25, door: [0, 8] },
    ],
    doors: [
      { side: 'R', s0: 1.0, s1: 2.5, label: 'POLI UMUM', room: 'poli' },
      { side: 'R', s0: 5.0, s1: 6.5, label: 'LAB', room: 'lab', plate: '#8a6bbf' },
      { side: 'R', s0: 9.0, s1: 10.5, label: 'RADIOLOGI', room: 'rad', plate: '#b88a1a' },
      { side: 'L', s0: 1.0, s1: 2.5, label: 'IGD', room: 'igd', plate: '#d8443c' },
      { side: 'L', s0: 4.5, s1: 6.0, label: 'FARMASI', room: 'farmasi', plate: '#4fae5c' },
      { side: 'L', s0: 7.5, s1: 9.0, label: 'RAWAT INAP', room: 'inap', plate: '#7fae5c' },
    ],
  },
  poli: {
    id: 'poli', name: 'Poliklinik Umum', W: 9, H: 7, wallH: 60, indoor: true, hospital: true,
    exits: [{ a0: -1, a1: 0.42, b0: 5.05, b1: 6.9, to: 'lobby', spawn: [1.75, 0.95, 'down'], label: 'Keluar ke Lobi', pa: 0.3, pb: 6.0, door: [0, 6] }],
    doors: [{ side: 'L', s0: 5.0, s1: 6.95, label: 'LOBI', exit: true }],
  },
  farmasi: {
    id: 'farmasi', name: 'Instalasi Farmasi', W: 9, H: 7, wallH: 60, indoor: true, hospital: true,
    exits: [{ a0: -1, a1: 0.42, b0: 5.05, b1: 6.9, to: 'lobby', spawn: [0.95, 5.25, 'right'], label: 'Keluar ke Lobi', pa: 0.3, pb: 6.0, door: [0, 6] }],
    doors: [{ side: 'L', s0: 5.0, s1: 6.95, label: 'LOBI', exit: true }],
  },
  lab: {
    id: 'lab', name: 'Laboratorium', W: 9, H: 7, wallH: 60, indoor: true, hospital: true,
    exits: [{ a0: -1, a1: 0.42, b0: 5.05, b1: 6.9, to: 'lobby', spawn: [5.75, 0.95, 'down'], label: 'Keluar ke Lobi', pa: 0.3, pb: 6.0, door: [0, 6] }],
    doors: [{ side: 'L', s0: 5.0, s1: 6.95, label: 'LOBI', exit: true }],
  },
  rad: {
    id: 'rad', name: 'Radiologi', W: 10, H: 7, wallH: 60, indoor: true, hospital: true,
    exits: [{ a0: -1, a1: 0.42, b0: 5.05, b1: 6.9, to: 'lobby', spawn: [9.75, 0.95, 'down'], label: 'Keluar ke Lobi', pa: 0.3, pb: 6.0, door: [0, 6] }],
    doors: [{ side: 'L', s0: 5.0, s1: 6.95, label: 'LOBI', exit: true }],
  },
  igd: {
    id: 'igd', name: 'Instalasi Gawat Darurat', W: 11, H: 8, wallH: 60, indoor: true, hospital: true,
    exits: [{ a0: -1, a1: 0.42, b0: 6.05, b1: 7.9, to: 'lobby', spawn: [0.95, 1.75, 'right'], label: 'Keluar ke Lobi', pa: 0.3, pb: 7.0, door: [0, 7] }],
    doors: [
      { side: 'L', s0: 6.0, s1: 7.95, label: 'LOBI', exit: true },
      { side: 'R', s0: 9.0, s1: 10.9, label: 'AMBULANS', plate: '#d8443c' },
    ],
    ambulance: [9, 0],
  },
  inap: {
    id: 'inap', name: 'Rawat Inap', W: 12, H: 8, wallH: 60, indoor: true, hospital: true,
    exits: [{ a0: -1, a1: 0.42, b0: 6.05, b1: 7.9, to: 'lobby', spawn: [0.95, 8.25, 'right'], label: 'Keluar ke Lobi', pa: 0.3, pb: 7.0, door: [0, 7] }],
    doors: [{ side: 'L', s0: 6.0, s1: 7.95, label: 'LOBI', exit: true }],
  },
};

/** Keluar dari scene `from` menuju `to` (lobi adalah penghubung). */
function sceneExitToward(from, to) {
  const def = SCENE_DEFS[from];
  if (!def) return null;
  const direct = def.exits.find((e) => e.to === to);
  if (direct) return direct;
  if (from !== 'lobby') return def.exits.find((e) => e.to === 'lobby') || null;
  return null;
}

/* ---------- Tata letak ruangan rumah sakit (bergantung fasilitas) ---------- */
function hospitalLayout(id, st) {
  const f = st.fac;
  const L = [];
  const add = (type, a, b, rot, extra) => L.push(Object.assign({ type, a, b, rot: rot || 0 }, extra || {}));
  if (id === 'lobby') {
    add('reception_long', 9, 6, 0);
    add('kiosk_queue', 8, 8, 0);
    add('tv_queue', 12, 3, 0, { role: 'tvq' });
    add('water_disp', 3, 0, 0);
    add('sanitizer', 4, 0, 0);
    add('brochure_rack', 8, 0, 0);
    if (f.vending) add('vending', 7, 0, 0, { role: 'vending' });
    add('info_board', 11, 0, 0);
    add('monstera', 12, 0, 0);
    add('plant', 0, 0, 1);
    add('wheelchair', 0, 3, 1);
    add('sanitizer', 0, 6, 1);
    add('plant', 0, 9, 1);
    add('plant', 12, 9, 0);
    add('open_sign', 3, 9, 0, { role: 'opsign' });
    add('cleaning_cart', 11, 9, 0);
    add('ac_stand', 12, 1, 0);
    // 5.12 (Pixel Clinic 5.1): fasilitas ruang tunggu baru
    add('radio_lobi', 7, 0, 0, { role: 'radio' });
    add('health_board', 2, 3, 0, { role: 'penyuluhan' });
    add('kids_corner', 2, 7, 0, { role: 'kids' });
    add('suggestion_box', 8, 6, 0, { role: 'saran' });
    add('campaign_banner', 4, 9, 0, { role: 'pekan', variant: typeof pekanTheme === 'function' ? pekanTheme(st).id : '' });
    const seats = [[4, 3], [5, 3], [6, 3], [4, 5], [5, 5], [6, 5]];
    if (f.chairs >= 10) seats.push([7, 3], [7, 5], [4, 7], [5, 7]);
    seats.forEach(([a, b], i) => add('chair_wait', a, b, 0, { spot: 'L' + i }));
  } else if (id === 'poli') {
    add('sink', 0, 0, 1);
    add('cabinet_med', 0, 1, 1);
    add('tensimeter', 4, 0, 0);
    add('exam_bed', 5, 0, 0, { spot: 'P0' });
    add('lamp_exam', 6, 0, 0);
    if (f.poliBeds >= 2) add('exam_bed', 7, 0, 0, { spot: 'P1' });
    else add('screen_fold', 7, 0, 0);
    add('scale_height', 8, 0, 0);
    add('ac_stand', 3, 0, 0);
    add('desk_doctor', 2, 4, 0);
    // 5.12: kursi dokter menghadap pasien + kursi pasien di depan meja
    add('chair_doc', 3, 3, 0, { role: 'docchair' });
    add('chair_guest', 2, 5, 0);
    add('monstera', 2, 0, 0);
    add('plant', 0, 3, 1);
  } else if (id === 'farmasi') {
    add('med_shelf', 0, 0, 0);
    add('med_shelf', 2, 0, 0);
    add('med_fridge', 4, 0, 0);
    add('pharmacy', 5, 0, 0);
    add('sink', 8, 0, 0);
    add('med_shelf', 0, 1, 1);
    add('pharm_counter', 3, 3, 0);
    add('chair_wait', 3, 5, 0, { spot: 'F0' });
    add('chair_wait', 4, 5, 0, { spot: 'F1' });
    add('chair_wait', 5, 5, 0, { spot: 'F2' });
    add('plant', 0, 3, 1);
  } else if (id === 'lab') {
    add('biohazard', 0, 0, 0);
    add('analyzer_hema', 1, 0, 0);
    add('analyzer_chem', 2, 0, 0);
    add('centrifuge', 3, 0, 0);
    add('microscope', 4, 0, 0);
    // 5.12: kursi sampling merapat ke dinding, meja pewarnaan Gram di tengah
    add('phlebo_chair', 5, 0, 0);
    add('reagent_fridge', 6, 0, 0);
    add('sink', 7, 0, 0);
    add('plant', 8, 0, 0);
    add('cabinet_med', 0, 2, 1);
    add('lab_bench', 3, 3, 0, { role: 'gram' });
  } else if (id === 'rad') {
    add('apron_rack', 0, 0, 1);
    add('xray_table', 2, 0, 0);
    add('bucky', 4, 0, 0);
    add('control_desk', 0, 2, 1);
    if (f.usg) {
      add('usg', 6, 0, 0);
      add('exam_bed', 7, 0, 0);
    }
    if (f.ct) add('ct_scanner', 8, 0, 0);
    add('plant', 5, 0, 0);
  } else if (id === 'igd') {
    add('iv_pole', 0, 0, 0);
    add('brankar', 1, 0, 0, { spot: 'I0' });
    add('monitor_cart', 2, 0, 0);
    add('iv_pole', 3, 0, 0);
    add('brankar', 4, 0, 0, { spot: 'I1' });
    add('monitor_cart', 5, 0, 0);
    if (f.igdBeds >= 3) {
      add('brankar', 6, 0, 0, { spot: 'I2' });
      add('monitor_cart', 7, 0, 0);
    } else {
      add('iv_pole', 6, 0, 0);
    }
    add('crash_cart', 0, 2, 1);
    add('o2_tank', 0, 3, 1);
    add('nebulizer', 0, 4, 1);
    add('nurse_station', 6, 5, 0);
    add('wheelchair', 10, 7, 0);
  } else if (id === 'inap') {
    const beds = f.wardBeds >= 4 ? 4 : 2;
    for (let i = 0; i < 4; i++) {
      const a = 1 + i * 3;
      if (i < beds) {
        add('iv_pole', a - 1, 0, 0);
        add('ward_bed', a, 0, 0, { spot: 'W' + i });
        add('bedside_cab', a + 1, 0, 0);
      } else if (i === 2) {
        add('screen_fold', a, 0, 0);
      } else {
        add('linen_cart', a, 0, 0);
      }
    }
    add('sink', 0, 2, 1);
    add('wheelchair', 0, 3, 1);
    add('nurse_station', 5, 5, 0);
    if (beds < 4) add('plant', 11, 0, 0);
    else add('plant', 11, 7, 0);
  }
  return L;
}

function yardLayout(st) {
  // 5.9: halaman kecil lama digantikan Kota Sentosa (06c_city.js)
  if (SCENE_DEFS.yard.city) return cityLayout(st);
  return [
    { type: 'flowerbed', a: 1, b: 0, rot: 0 },
    { type: 'flowerbed', a: 7, b: 0, rot: 0 },
    { type: 'flowerbed', a: 0, b: 5, rot: 1 },
    { type: 'tree', a: 7, b: 4, rot: 0 },
    { type: 'bush', a: 8, b: 6, rot: 0 },
    { type: 'bush', a: 3, b: 6, rot: 0 },
    { type: 'bench', a: 4, b: 5, rot: 0, role: 'bench' },
    { type: 'lamppost', a: 3, b: 2, rot: 0 },
    { type: 'mailbox', a: 1, b: 2, rot: 0, role: 'mail', variant: st.mail ? 'mail' : '' },
  ];
}

/* ---------- Render latar (lantai + dinding) ke kanvas cache ---------- */
function sceneBounds(W, H, WH) {
  const t = WALL_T;
  return {
    minX: Math.floor((-t - H) * 16) - 10,
    maxX: Math.ceil((W + t) * 16) + 10,
    minY: Math.floor(-2 * t * 8 - WH) - 10,
    maxY: Math.ceil((W + H) * 8 + SLAB) + 40,
  };
}

function drawHospitalFloor(P, id, W, H) {
  const S = ROOM_STYLE[id];
  for (let a = 0; a < W; a++) {
    for (let b = 0; b < H; b++) {
      P.top(a, b, a + 1, b + 1, 0, S.grout);
      P.top(a + 0.0625, b + 0.0625, a + 1, b + 1, 0, (a + b) % 2 ? S.f1 : S.f2);
    }
  }
  if (id === 'lobby') {
    for (let b = 0; b < H; b++) P.top(6.15, b + 0.0625, 6.85, b + 1, 0, '#9fd6c8');
    P.top(5.9, 8.9, 7.1, 10, 0, '#4a3a33');
    for (let i = 0; i < 5; i++) P.top(5.95 + i * 0.25, 9.05, 6.07 + i * 0.25, 9.9, 0, '#6b5a50');
  } else if (id === 'igd') {
    for (let a = 0; a < W; a++) P.top(a + 0.0625, 2.4, a + 1, 2.6, 0, '#e5484d');
    P.top(8.9, 0, 11, 1.8, 0, '#f2d36b');
    for (let i = 0; i < 6; i++) P.top(9.0 + i * 0.32, 0.1, 9.16 + i * 0.32, 1.7, 0, '#2a2a33');
  } else if (id === 'rad') {
    P.top(1.6, 0, 5.0, 2.4, 0, 'rgba(230,180,34,0.18)');
  } else if (id === 'inap') {
    drawPlanks(P, W, H, ['#d8c09c', '#cfb690', '#dcc6a4', '#d2ba96'], '#b09878', 1.5);
  }
  const t = WALL_T;
  P.fl(-t, W, H, -SLAB, 0, '#8a9aa2');
  P.fr(-t, H, W, -SLAB, 0, '#6f7f88');
}

function drawHospitalWalls(P, id, def, st, phase) {
  const S = ROOM_STYLE[id];
  const W = def.W;
  const H = def.H;
  const WH = def.wallH;
  P.fl(0, W, 0, 0, WH, S.up);
  P.fr(0, H, 0, 0, WH, S.upL);
  P.fl(0, W, 0, 0, 18, S.wa);
  P.fr(0, H, 0, 0, 18, S.waL);
  for (let s = 0.5; s < W; s += 0.5) P.fl(s, s + 0.0625, 0, 2, 18, shade(S.wa, -0.08));
  for (let s = 0.5; s < H; s += 0.5) P.fr(s, s + 0.0625, 0, 2, 18, shade(S.waL, -0.08));
  P.fl(0, W, 0, 18, 20, S.trim);
  P.fr(0, H, 0, 18, 20, shade(S.trim, -0.1));
  P.fl(0, W, 0, 0, 2, shade(S.wa, -0.35));
  P.fr(0, H, 0, 0, 2, shade(S.waL, -0.35));
  const clock = (side, s) => {
    wallRect(P, side, s, s + 0.5625, 40, 50, '#3a3440');
    wallRect(P, side, s + 0.0625, s + 0.5, 41, 49, '#ffffff');
    wallRect(P, side, s + 0.25, s + 0.3125, 49 - 1, 49, '#c9c9d3');
    wallRect(P, side, s + 0.25, s + 0.3125, 41, 42, '#c9c9d3');
    if (_BG_CLOCKS) _BG_CLOCKS.push({ side, s: s + 0.28125, z: 45 });
    else {
      wallRect(P, side, s + 0.25, s + 0.3125, 45, 48, '#2a2230');
      wallRect(P, side, s + 0.3125, s + 0.4375, 45, 46, '#2a2230');
    }
  };
  const tier = FAC_TIERS[st.fac.tier] || FAC_TIERS[0];
  if (id === 'lobby') {
    const name = (tier.id === 'pratama' ? 'KLINIK PRATAMA' : tier.sign) + ' PIXEL';
    const tw = (pixelTextWidth(name) + 6) / 16;
    P.fl(6.25 - tw / 2, 6.25 + tw / 2, 0, 52, 59, '#2f8f8a');
    P.wallText(name, 6.25 - tw / 2 + 3 / 16, 0, 58, 'L', '#ffffff');
    drawPosterX(P, 'R', 3.1, 3.9, 24, 38, 'wash');
    drawPosterX(P, 'R', 7.2, 8.0, 24, 38, 'nosmoke');
    clock('R', 11.2);
    drawPosterX(P, 'R', 11.15, 12.4, 22, 36, 'gizi');
    drawWindow(P, 'L', 3.0, 4.0, 22, 40, phase);
    drawPosterX(P, 'L', 6.25, 7.1, 24, 38, 'heart');
  } else if (id === 'poli') {
    drawPosterX(P, 'R', 1.15, 1.9, 22, 46, 'snellen');
    drawPosterX(P, 'R', 2.2, 3.1, 24, 40, 'body');
    drawWindow(P, 'R', 5.25, 6.75, 26, 48, phase);
    clock('R', 7.4);
    drawPosterX(P, 'L', 3.4, 4.3, 24, 40, 'wash');
    const tw = (pixelTextWidth('POLI UMUM') + 4) / 16;
    P.fr(3.55 - tw / 2, 3.55 + tw / 2, 0, 52, 59, '#5aa7ee');
    P.wallText('POLI UMUM', 0, 3.55 + tw / 2 - 2 / 16, 58, 'R', '#ffffff');
  } else if (id === 'farmasi') {
    drawPosterX(P, 'R', 6.3, 7.2, 30, 46, 'pills');
    clock('R', 7.6);
    drawPosterX(P, 'L', 3.3, 4.2, 24, 40, 'drop');
    const tw = (pixelTextWidth('FARMASI') + 4) / 16;
    P.fl(5.5 - tw / 2, 5.5 + tw / 2, 0, 50, 57, '#4fae5c');
    P.wallText('FARMASI', 5.5 - tw / 2 + 2 / 16, 0, 56, 'L', '#ffffff');
  } else if (id === 'lab') {
    drawWindow(P, 'R', 4.8, 6.0, 26, 46, phase);
    drawPosterX(P, 'R', 7.2, 8.0, 28, 44, 'drop');
    drawPosterX(P, 'L', 2.0, 2.9, 24, 40, 'wash');
    clock('L', 3.5);
    const tw = (pixelTextWidth('LABORATORIUM') + 4) / 16;
    P.fl(3.3 - tw / 2, 3.3 + tw / 2, 0, 46, 53, '#8a6bbf');
    P.wallText('LABORATORIUM', 3.3 - tw / 2 + 2 / 16, 0, 52, 'L', '#ffffff');
  } else if (id === 'rad') {
    wallRect(P, 'R', 5.0, 7.6, 24, 44, '#3a4250');
    wallRect(P, 'R', 5.1, 7.5, 25, 43, '#e8f6ff');
    for (let i = 0; i < 3; i++) {
      wallRect(P, 'R', 5.25 + i * 0.75, 5.85 + i * 0.75, 27, 41, '#2a3440');
      wallRect(P, 'R', 5.45 + i * 0.75, 5.65 + i * 0.75, 29, 39, '#9fb2c2');
    }
    drawPosterX(P, 'R', 0.5, 1.4, 26, 42, 'rad');
    drawPosterX(P, 'L', 4.0, 4.9, 26, 42, 'rad');
    P.fl(1.6, 4.6, 0, 50, 57, '#e6b422');
    P.wallText('AWAS RADIASI', 1.75, 0, 56, 'L', '#2a1c24');
  } else if (id === 'igd') {
    drawPosterX(P, 'L', 2.0, 2.9, 24, 40, 'lung');
    drawPosterX(P, 'L', 4.5, 5.4, 24, 40, 'heart');
    clock('R', 7.9);
    const tw = (pixelTextWidth('INSTALASI GAWAT DARURAT') + 6) / 16;
    P.fl(4.5 - tw / 2, 4.5 + tw / 2, 0, 50, 57, '#d8443c');
    P.wallText('INSTALASI GAWAT DARURAT', 4.5 - tw / 2 + 3 / 16, 0, 56, 'L', '#ffffff');
  } else if (id === 'inap') {
    for (let i = 0; i < 4; i++) {
      const a = 0.85 + i * 3;
      wallRect(P, 'R', a, a + 1.3, 46, 47, '#9aa3ae');
      for (let k = 0; k < 6; k++) wallRect(P, 'R', a + 0.05 + k * 0.21, a + 0.18 + k * 0.21, 22, 46, k % 2 ? '#bfe0f2' : '#a8d4ec');
    }
    drawWindow(P, 'L', 3.0, 4.4, 22, 44, phase);
    clock('L', 1.0);
    const tw = (pixelTextWidth('RAWAT INAP') + 4) / 16;
    P.fr(5.0 - tw / 2, 5.0 + tw / 2, 0, 46, 53, '#7fae5c');
    P.wallText('RAWAT INAP', 0, 5.0 + tw / 2 - 2 / 16, 52, 'R', '#ffffff');
  }
  for (const d of def.doors || []) drawDoor(P, d, st);
  capWalls(P, W, H, WH, '#ffffff', S.end);
}

/** Gradasi gelap tipis di lantai sepanjang dinding belakang (kesan ruang lebih dalam). */
function floorAO(P, W, H) {
  const c = 'rgba(24,18,34,';
  P.top(0, 0, W, 0.125, 0, c + '0.13)');
  P.top(0, 0.125, W, 0.3125, 0, c + '0.06)');
  P.top(0, 0.3125, W, 0.5, 0, c + '0.025)');
  P.top(0, 0, 0.125, H, 0, c + '0.11)');
  P.top(0.125, 0, 0.3125, H, 0, c + '0.05)');
  P.top(0.3125, 0, 0.5, H, 0, c + '0.02)');
}

function renderSceneBg(sceneId, st, phase, objects) {
  _BG_CLOCKS = [];
  const def = SCENE_DEFS[sceneId];
  const W = def.W;
  const H = def.H;
  const WH = def.wallH;
  const bd = sceneBounds(W, H, WH);
  const cw = bd.maxX - bd.minX;
  const ch = bd.maxY - bd.minY;
  const cv = makeCanvas(cw, ch);
  const ctx = cv.getContext('2d');
  const ox = -bd.minX;
  const oy = -bd.minY;
  const P = new Painter(ctx, ox, oy, false);
  const t = WALL_T;

  if (sceneId === 'house') {
    drawHouseFloor(P, W, H, st.house.floor);
    P.fl(-t, W, H, -SLAB, 0, '#6b4027');
    P.fr(-t, H, W, -SLAB, 0, '#55311e');
    P.box(0.875, 8, 2.125, 8.9375, -SLAB - 3, -3, '#8a6a52', { top: '#a88468' });
    P.box(1.0, 8.0625, 2.0, 8.75, -3, -2, '#4a3a33', { top: '#5c4840' });
    for (let i = 0; i < 4; i++) P.top(1.0625 + i * 0.25, 8.125, 1.1875 + i * 0.25, 8.6875, -2, '#6b5a50');
    P.box(1.25, 8.4375, 1.375, 8.6875, -2, 0, '#e8e8e8');
    P.box(1.4375, 8.4375, 1.5625, 8.6875, -2, 0, '#e8e8e8');
    P.box(1.6875, 8.25, 1.8125, 8.5, -2, 0, '#7a4a2a');
  } else if (def.hospital) {
    drawHospitalFloor(P, sceneId, W, H);
  } else if (def.town) {
    drawTownFloor(P, sceneId, W, H);
  } else if (def.city) {
    drawCityGround(P, phase);
  } else {
    const rng = mulberry32(123);
    const g = ['#7cc45a', '#74bb53', '#82ca60', '#6fb64f'];
    for (let a = 0; a < W; a++) for (let b = 0; b < H; b++) P.top(a, b, a + 1, b + 1, 0, g[Math.floor(rng() * g.length)]);
    for (let i = 0; i < W * H * 7; i++) {
      const a = Math.floor(rng() * W * 16) / 16;
      const b = Math.floor(rng() * H * 16) / 16;
      P.top(a, b, a + 0.0625, b + 0.0625, 0, rng() < 0.5 ? '#5f9f45' : '#9ad672');
    }
    const stone = (a, b) => {
      P.top(a + 0.125, b + 0.125, a + 0.875, b + 0.875, 0, '#9a9488');
      P.top(a + 0.1875, b + 0.1875, a + 0.8125, b + 0.8125, 0, '#c9c2b2');
      P.top(a + 0.25, b + 0.25, a + 0.4375, b + 0.4375, 0, '#ded8c8');
    };
    for (let a = 0; a <= 5; a++) stone(a, 3);
    for (let b = 0; b < 3; b++) stone(5, b);
    stone(6, 0);
    for (let i = 0; i < 18; i++) {
      const a = rng() * (W - 0.2);
      const b = rng() * (H - 0.2);
      if (Math.abs(b - 3.5) < 0.7 || (a > 4.8 && a < 6.8 && b < 3)) continue;
      const [x, y] = P.pt(a, b, 0);
      const c = ['#ffffff', '#ffd84d', '#ff8fb5'][i % 3];
      P.rect(Math.round(x), Math.round(y) - 1, 1, 1, c);
      P.rect(Math.round(x), Math.round(y), 1, 1, '#4f8f3a');
    }
    P.fl(-t, W, H, -SLAB, 0, '#7a5a3e');
    P.fr(-t, H, W, -SLAB, 0, '#644630');
    P.fl(-t, W, H, -2, 0, '#5f9f45');
    P.fr(-t, H, W, -2, 0, '#4f8f3a');
  }

  // 5.12: bayangan lembut (ambient occlusion) di kaki dinding belakang
  if (def.indoor) floorAO(P, W, H);

  if (objects) {
    for (const o of objects) {
      if (!o.def.flat) continue;
      const s = getItemSprite(o.type, !!o.rot, '');
      ctx.drawImage(s.canvas, ox + isoX(o.a, o.b) - s.ox, oy + isoY(o.a, o.b, 0) - s.oy);
    }
  }

  if (sceneId === 'house') {
    drawHouseWalls(P, W, H, WH, st.house.wallpaper);
    drawWindow(P, 'R', 3.25, 4.75, 20, 48, phase);
    drawWindow(P, 'R', 6.25, 7.75, 20, 48, phase);
    drawWindow(P, 'L', 4.5, 6.0, 20, 46, phase);
    drawPoster(P, 'R', 1.0, 1.75, 28, 42, 'heart');
    drawPoster(P, 'L', 6.75, 7.375, 26, 38, 'sun');
    drawWallShelf(P, 'R', 8.375, 9.625, 36, [
      { c: '#4f82d8', h: 6 }, { c: '#e5484d', h: 7 }, { c: '#f0c050', h: 5 }, { c: '#5fae48', h: 6, gap: 0.125 },
      { c: '#c8693f', h: 4, w: 0.25 },
    ]);
    const [px, py] = P.pt(9.375, 0.125, 40);
    P.foliage(px, py - 2, 4, 3, 88, LEAF_PAL);
    capWalls(P, W, H, WH, shade((WALLPAPERS[st.house.wallpaper] || WALLPAPERS.krem).base, 0.3), '#c79a78');
  } else if (def.hospital) {
    drawHospitalWalls(P, sceneId, def, st, phase);
  } else if (def.town) {
    drawTownWalls(P, sceneId, def, st, phase);
  } else if (!def.city) {
    drawYardFacades(P, W, H, WH, phase, st);
  }

  addOutline(cv, OUTLINE_COL);
  const clocks = _BG_CLOCKS;
  _BG_CLOCKS = null;
  return { canvas: cv, ox, oy, clocks };
}

function capWalls(P, W, H, WH, capCol, endCol) {
  const t = WALL_T;
  P.top(-t, -t, W, 0, WH, capCol);
  P.top(-t, -t, 0, H, WH, capCol);
  P.fr(-t, 0, W, -SLAB, WH, endCol);
  P.fl(-t, 0, H, -SLAB, WH, shade(endCol, 0.1));
}


function drawYardFacades(P, W, H, WH, phase, st) {
  /* fasad rumah (dinding kiri, a=0) */
  const siding = '#d9925a';
  P.fr(0, H, 0, 0, WH, siding);
  for (let z = 6; z < WH - 8; z += 6) P.fr(0, H, 0, z, z + 1, '#b97a48');
  P.fr(0, H, 0, 0, 4, '#8a6a52');
  drawWindow(P, 'L', 1.0, 2.25, 22, 44, phase);
  P.box(0, 0.9375, 0.3125, 2.3125, 18, 21, '#8a5a35');
  for (let i = 0; i < 5; i++) {
    const c = ['#ff8fb5', '#ffd84d', '#e5484d', '#ffffff', '#a77fe0'][i];
    P.box(0.0625, 1.0625 + i * 0.25, 0.25, 1.1875 + i * 0.25, 21, 23, c);
  }
  drawWindow(P, 'L', 5.0, 6.25, 22, 44, phase);
  P.fr(2.875, 4.125, 0, 0, 44, '#f4f1ea');
  P.fr(3.0, 4.0, 0, 0, 41, '#8a4a2a');
  P.fr(3.125, 3.875, 0, 22, 37, '#a65a34');
  P.fr(3.25, 3.75, 0, 26, 34, phase === 'malam' ? '#ffd890' : '#bfe3f7');
  P.fr(3.125, 3.875, 0, 4, 19, '#a65a34');
  P.fr(3.1875, 3.25, 0, 18, 21, '#ffd84d');
  P.box(0, 2.875, 0.375, 4.125, 0, 2, '#b8b0a0', { top: '#d0c8b8' });
  P.box(0, 2.8125, 0.5, 4.1875, 44, 46, '#8a3b2e');
  P.box(0, 4.375, 0.1875, 4.5625, 34, 40, '#2f3a40', { left: '#ffe9a8' });
  // atap (lis)
  P.fr(0, H, 0, WH - 8, WH, '#8a3b2e');
  for (let s = 0; s < H; s += 0.25) P.fr(s, s + 0.0625, 0, WH - 8, WH, '#6e2c22');

  /* fasad klinik (dinding kanan, b=0) */
  const tile = '#eef4f6';
  P.fl(0, W, 0, 0, WH, tile);
  for (let z = 8; z < WH; z += 8) P.fl(0, W, 0, z, z + 1, '#d6e2e6');
  for (let s = 0.5; s < W; s += 0.5) P.fl(s, s + 0.0625, 0, 12, WH, '#dfe9ec');
  P.fl(0, W, 0, 0, 12, '#9fd6c8');
  P.fl(0, W, 0, 12, 13, '#6fb5a5');
  // tanda palang merah besar
  P.fl(1.25, 2.375, 0, 30, 50, '#ffffff');
  P.fl(1.6875, 1.9375, 0, 33, 47, '#e5484d');
  P.fl(1.375, 2.25, 0, 38, 42, '#e5484d');
  drawWindow(P, 'R', 2.875, 4.25, 20, 40, phase, '#dfe6ee');
  drawWindow(P, 'R', 7.25, 8.625, 20, 40, phase, '#dfe6ee');
  // pintu kaca
  P.fl(4.9375, 6.5625, 0, 0, 40, '#7d8b94');
  P.fl(5.0625, 5.75, 0, 1, 37, '#9fd2e8');
  P.fl(5.8125, 6.4375, 0, 1, 37, '#9fd2e8');
  P.fl(5.1875, 5.3125, 0, 10, 34, 'rgba(255,255,255,0.55)');
  P.fl(5.9375, 6.0625, 0, 10, 34, 'rgba(255,255,255,0.55)');
  P.box(4.875, 0, 6.625, 0.4375, 40, 42, '#3fb6b0', { top: '#6fd0c8' });
  // papan nama (menyesuaikan tingkat fasilitas)
  const sign = st ? (FAC_TIERS[st.fac.tier] || FAC_TIERS[0]).sign : 'KLINIK';
  const sw = (pixelTextWidth(sign) + 8) / 16;
  P.fl(5.75 - sw / 2, 5.75 + sw / 2, 0, 45, 55, st && st.fac.tier >= 2 ? '#c0392b' : '#2f8f8a');
  P.wallText(sign, 5.75 - sw / 2 + 4 / 16, 0, 53, 'L', '#ffffff');
  if (st && st.fac.tier >= 1) {
    P.fl(8.9, W, 0, 20, 44, '#dfe9ec');
    P.fl(0.25, 1.1, 0, 22, 40, '#cfe0e6');
  }
  P.fl(0, W, 0, WH - 5, WH, '#6fb5a5');
  // ujung & tutup dinding
  const t = WALL_T;
  P.top(-t, -t, W, 0, WH, '#f8fbfc');
  P.top(-t, -t, 0, H, WH, '#a8473a');
  P.fr(-t, 0, W, -SLAB, WH, '#b9c6cc');
  P.fl(-t, 0, H, -SLAB, WH, '#b97a48');
}
