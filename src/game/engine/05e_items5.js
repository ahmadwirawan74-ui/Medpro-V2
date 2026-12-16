/* ===================================================================
 * 05e — FURNITUR BARU (Pixel Clinic 5.1 / MedPro 5.12)
 *   Rak buku, rak obat, lemari alat medis, lemari trofi, lemari pakaian
 *   & sofa digambar ulang: rongga rak yang benar-benar dalam (panel
 *   belakang, sisi dalam, papan bersorot), buku tebal bervariasi dengan
 *   halaman krem, tumpukan buku tidur, hiasan mini (tanaman, globe,
 *   bingkai foto, trofi), botol & kotak obat berlabel, kaca transparan
 *   dengan pantulan, panel pintu berbevel, dan bantal sofa empuk.
 *   Metadata item (harga, interaksi, kategori) tetap — hanya gambarnya.
 * =================================================================== */
const WOOD5 = {
  oak: { frame: '#b8763e', top: '#d99c5e', side: '#93582b', back: '#6a3c21', backD: '#532e19', board: '#c4844a', boardTop: '#e2aa6a' },
  walnut: { frame: '#7c4a2b', top: '#9d6640', side: '#5f3720', back: '#4a2917', backD: '#381f11', board: '#8c5634', boardTop: '#ad774c' },
  white: { frame: '#e9eef2', top: '#ffffff', side: '#c9d3dc', back: '#c6d2dd', backD: '#aebccb', board: '#f3f6f9', boardTop: '#ffffff' },
  medic: { frame: '#eef2f5', top: '#ffffff', side: '#c3ced8', back: '#9cb3c5', backD: '#8299ad', board: '#f6f8fa', boardTop: '#d9e2ea' },
};
const BOOK5 = ['#c8423a', '#3f6fc0', '#e2b33c', '#4f9a46', '#8a5cc0', '#d9703c', '#2f9c98', '#e9dfc8', '#b54a72', '#2b3566', '#7d8c3c', '#566a80'];
const PAGE5 = '#f1e8d2';

/** Rak terbuka berongga. o: {a0,a1,b0,b1,h,pal,rows:[z..],base,divider,crown,fill(P,cell)} */
function shelf5(P, o) {
  const W = o.pal;
  const t = o.t || 0.0625;
  const { a0, a1, b0, b1 } = o;
  const H = o.h;
  const ia0 = a0 + t;
  const ia1 = a1 - t;
  const ib0 = b0 + t;
  const base = o.base || 4;
  // panel belakang (sisi dalamnya yang terlihat)
  P.box(a0, b0, a1, ib0, 0, H, W.back, { right: W.back, top: W.top });
  // sisi kiri (tampak sisi dalam + tepi depan)
  P.box(a0, b0, ia0, b1, 0, H, W.frame, { right: W.side, top: W.top });
  // alas / laci bawah
  P.box(ia0, ib0, ia1, b1, 0, base, o.baseCol || shade(W.frame, -0.06), { top: W.boardTop, right: W.side });
  const rows = o.rows;
  const div = o.divider;
  for (let i = 0; i < rows.length; i++) {
    const z = rows[i];
    const zt = i + 1 < rows.length ? rows[i + 1] - 2 : H - 3;
    if (i > 0) P.box(ia0, ib0, ia1, b1, z - 2, z, W.board, { top: W.boardTop, left: shade(W.board, -0.04), right: W.side, hl: true });
    // bayangan di bagian belakang lantai rongga (kesan dalam)
    P.top(ia0, ib0, ia1, ib0 + 0.125, z, shade(W.boardTop, -0.2));
    // bayangan papan di dinding belakang & sisi dalam
    P.fl(ia0, ia1, ib0, zt - 3, zt, W.backD);
    P.fl(ia0, ia1, ib0, z, z + 1, shade(W.back, -0.12));
    P.fr(ib0, b1, ia0, zt - 2, zt, shade(W.side, -0.16));
    const cols = div ? [[ia0, div - t / 2], [div + t / 2, ia1]] : [[ia0, ia1]];
    cols.forEach(([c0, c1], k) => {
      if (k === 1) P.box(div - t / 2, ib0, div + t / 2, b1, z, zt, W.frame, { right: W.side, noTop: true });
      if (o.fill) o.fill(P, { a0: c0, a1: c1, b0: ib0, b1, z, zt, row: i, col: k });
    });
  }
  P.box(a0, b0, a1, b1, H - 3, H, W.frame, { top: W.top, right: W.side, hl: true });
  P.box(ia1, b0, a1, b1, 0, H - 3, W.frame, { right: shade(W.side, -0.06), noTop: true });
  if (o.crown) {
    P.box(a0 - 0.03, b0, a1 + 0.03, b1 + 0.05, H, H + 2, shade(W.frame, -0.1), { top: W.top, right: shade(W.side, -0.08), hl: true });
  }
}

/** Sprite mini "papan reklame" (menghadap pemain) di titik (a,b,z): baris string, '.' = kosong. */
function mini5(P, a, b, z, rows, pal) {
  const [x, y] = P.pt(a, b, z);
  const X = Math.round(x);
  const Y = Math.round(y);
  const w = rows[0].length;
  const hh = rows.length;
  for (let r = 0; r < hh; r++) {
    const row = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = row[c];
      if (ch === '.' || !pal[ch]) continue;
      P.rect(X - Math.floor(w / 2) + c, Y - hh + r, 1, 1, pal[ch]);
    }
  }
}

const MINI5 = {
  plant: {
    rows: ['.G.g.', 'GgGgG', 'gGgGg', '.gGg.', 'ttttt', '.tTt.', '.ttt.'],
    pal: { G: '#8fd06a', g: '#4f9a46', t: '#c8693f', T: '#e08a5a' },
  },
  globe: {
    rows: ['.bgb.', 'bggbb', 'bbgbW', 'gbbbb', '.bbb.', '..k..', '.kkk.'],
    pal: { b: '#4f8fd8', g: '#5fae48', W: '#ffffff', k: '#5a4030' },
  },
  frame: {
    rows: ['kkkkk', 'kSSSk', 'kSsSk', 'kgggk', 'kkkkk'],
    pal: { k: '#7a4a2a', S: '#9fd3f2', s: '#ffe08a', g: '#6dbb4f' },
  },
  trophy: {
    rows: ['YWYYY', 'yYYYy', 'yYYYy', '.yYy.', '..y..', '.ddd.', 'ddddd'],
    pal: { Y: '#ffd84d', y: '#d9a21e', W: '#fff6c8', d: '#4a2a18' },
  },
  medal: {
    rows: ['r.b', 'r.b', '.r.', 'yYy', 'YWY', 'yYy'],
    pal: { r: '#e5484d', b: '#4f82d8', y: '#d9a21e', Y: '#ffd84d', W: '#fff6c8' },
  },
  plaque: {
    rows: ['kkkkk', 'kYYYk', 'kyyyk', 'kYYYk', 'kkkkk', '.ddd.'],
    pal: { k: '#5a3420', Y: '#ffd84d', y: '#c99a2a', d: '#3a2012' },
  },
  vase: {
    rows: ['p.P', 'PpP', '.g.', 'WwW', 'www', '.w.'],
    pal: { p: '#ff8fb5', P: '#e5484d', g: '#4f9a46', w: '#e9eef2', W: '#ffffff' },
  },
  box: {
    rows: ['RRRR', 'rrrr', 'rYrr', 'rrrr'],
    pal: { R: '#d9703c', r: '#b9572a', Y: '#ffd84d' },
  },
  clock: {
    rows: ['.kkk.', 'kWWWk', 'kWkWk', 'kWWWk', '.kkk.'],
    pal: { k: '#5a4030', W: '#fbf6ea' },
  },
  bottleA: {
    rows: ['.kk.', '.aa.', 'aAaa', 'aLLa', 'aLLa', 'aaaa'],
    pal: { k: '#2f3542', a: '#a85a18', A: '#e09a4a', L: '#f4efe2' },
  },
  bottleW: {
    rows: ['cccc', 'wWww', 'wLLw', 'wLLw', 'wwww'],
    pal: { c: '#e5484d', w: '#f4f6f8', W: '#ffffff', L: '#5aa7ee' },
  },
  bottleB: {
    rows: ['.cc.', 'bBbb', 'bLLb', 'bLLb', 'bbbb'],
    pal: { c: '#f4f6f8', b: '#4f8fd8', B: '#9fd0ff', L: '#ffffff' },
  },
  jar: {
    rows: ['kkkk', 'jJjj', 'jLLj', 'jjjj'],
    pal: { k: '#5fae48', j: '#eef2f4', J: '#ffffff', L: '#e5484d' },
  },
  gauze: {
    rows: ['.ww.', 'wWww', 'wwww', 'wwvw', '.ww.'],
    pal: { w: '#f4f6f8', W: '#ffffff', v: '#d3dce4' },
  },
};

function miniAt(P, a, b, z, key) {
  const m = MINI5[key];
  if (m) mini5(P, a, b, z, m.rows, m.pal);
}

/** Isi rak dengan buku tegak, tumpukan buku tidur & hiasan kecil. */
function books5(P, c, rng, decor) {
  const gapH = c.zt - c.z;
  const bb0 = c.b0 + 0.05;
  const bb1 = c.b1 - 0.09;
  let a = c.a0 + (rng() < 0.5 ? 0 : 0.0625);
  let placedDecor = false;
  while (a < c.a1 - 0.1) {
    const r = rng();
    const room = c.a1 - a;
    if (decor && !placedDecor && r < 0.2 && room > 0.34) {
      const key = decor[Math.floor(rng() * decor.length)];
      miniAt(P, a + 0.16, (bb0 + bb1) / 2, c.z, key);
      placedDecor = true;
      a += 0.34;
      continue;
    }
    if (r < 0.32 && room > 0.42 && gapH > 7) {
      // tumpukan buku tidur
      const n = 2 + Math.floor(rng() * 2);
      const w = 0.3125 + (rng() < 0.5 ? 0.0625 : 0);
      let zz = c.z;
      for (let k = 0; k < n; k++) {
        const col = BOOK5[Math.floor(rng() * BOOK5.length)];
        const ins = k % 2 ? 0.0625 : 0;
        P.box(a + ins, bb0 + 0.05, a + w - (k % 2 ? 0 : 0.0625) + ins * 0, bb1, zz, zz + 2, col, { top: shade(col, 0.16), right: PAGE5 });
        P.fl(a + ins + 0.0625, a + w - 0.125, bb1, zz, zz + 1, shade(col, 0.3));
        zz += 2;
      }
      a += w + 0.0625;
      continue;
    }
    if (r < 0.38) {
      a += 0.0625;
      continue;
    }
    const bw = rng() < 0.55 ? 0.125 : 0.1875;
    if (a + bw > c.a1) break;
    const bh = Math.max(5, gapH - 1 - Math.floor(rng() * 4));
    const col = BOOK5[Math.floor(rng() * BOOK5.length)];
    P.box(a, bb0, a + bw, bb1, c.z, c.z + bh, col, { top: PAGE5, right: shade(col, -0.22) });
    P.fl(a, a + bw, bb1, c.z + bh - 3, c.z + bh - 2, shade(col, 0.38));
    if (bh > 7) P.fl(a, a + bw, bb1, c.z + 2, c.z + 3, shade(col, -0.28));
    if (bw > 0.13 && bh > 8) P.fl(a + 0.0625, a + 0.125, bb1, c.z + 4, c.z + bh - 5, shade(col, 0.2));
    a += bw;
  }
}

/** Isi rak obat: kotak obat berpita warna, botol amber/putih, toples, kasa. */
const MEDBOX5 = ['#e5484d', '#5aa7ee', '#5fae48', '#f39a3d', '#9a6bd0', '#ff8fb5', '#2f9c98'];
function meds5(P, c, rng) {
  const gapH = c.zt - c.z;
  const bb0 = c.b0 + 0.06;
  const bb1 = c.b1 - 0.1;
  let a = c.a0 + 0.03;
  while (a < c.a1 - 0.12) {
    const r = rng();
    const room = c.a1 - a;
    if (r < 0.4 && room > 0.28) {
      // kotak obat berwarna: satu atau dua bertumpuk
      const w = 0.25 + (rng() < 0.4 ? 0.0625 : 0);
      const stack = gapH > 9 && rng() < 0.4 ? 2 : 1;
      let zz = c.z;
      for (let k = 0; k < stack; k++) {
        const hh = stack > 1 ? 4 : Math.min(gapH - 2, 5 + Math.floor(rng() * 3));
        const col = MEDBOX5[Math.floor(rng() * MEDBOX5.length)];
        const body = mixHex(col, '#ffffff', 0.45);
        P.box(a, bb0, a + w, bb1, zz, zz + hh, body, { top: mixHex(col, '#ffffff', 0.7), right: mixHex(col, '#000000', 0.12) });
        P.fl(a, a + w, bb1, zz + 1, zz + 3, '#ffffff');
        P.fl(a + 0.0625, a + w - 0.0625, bb1, zz + 2, zz + 3, col);
        zz += hh;
      }
      a += w + 0.03;
    } else if (r < 0.7 && room > 0.3) {
      const keys = ['bottleA', 'bottleW', 'bottleB'];
      const k0 = keys[Math.floor(rng() * keys.length)];
      const n = 2 + Math.floor(rng() * 2);
      for (let k = 0; k < n && a < c.a1 - 0.2; k++) {
        miniAt(P, a + 0.12, (bb0 + bb1) / 2 + 0.06, c.z, k % 2 && rng() < 0.5 ? 'bottleW' : k0);
        a += 0.25;
      }
      a += 0.04;
    } else if (r < 0.85 && room > 0.3) {
      miniAt(P, a + 0.14, (bb0 + bb1) / 2 + 0.05, c.z, rng() < 0.5 ? 'jar' : 'gauze');
      a += 0.3;
    } else a += 0.0625;
  }
  // label harga/nama di tepi depan papan
  for (let la = c.a0 + 0.1; la < c.a1 - 0.2; la += 0.42) P.fl(la, la + 0.125, c.b1, c.z - 2, c.z - 1, '#ffffff');
}

/** Panel pintu berbevel di bidang depan (b tetap). */
function door5(P, a0, a1, b, z0, z1, col) {
  const lt = shade(col, 0.16);
  const dk = shade(col, -0.18);
  P.fl(a0, a1, b, z0, z1, col);
  P.fl(a0, a1, b, z1 - 1, z1, lt);
  P.fl(a0, a0 + 0.0625, b, z0, z1, lt);
  P.fl(a0, a1, b, z0, z0 + 1, dk);
  P.fl(a1 - 0.0625, a1, b, z0, z1, dk);
}

/** Kaca bening di bidang depan dengan pantulan miring. */
function glass5(P, a0, a1, b, z0, z1, frame) {
  P.fl(a0, a1, b, z0, z1, 'rgba(186,226,246,0.18)');
  const span = a1 - a0;
  for (let k = 0; k < 2; k++) {
    const st = a0 + span * (0.18 + k * 0.38);
    for (let i = 0; i < z1 - z0 - 2; i++) {
      const aa = st + i * 0.03;
      if (aa > a1 - 0.07) break;
      P.fl(aa, aa + 0.0625 * (k ? 1 : 2), b, z1 - 2 - i, z1 - 1 - i, 'rgba(255,255,255,' + (k ? 0.28 : 0.42) + ')');
      if (i > 9 + k * 4) break;
    }
  }
  if (frame) {
    P.fl(a0, a1, b, z1 - 1, z1, frame);
    P.fl(a0, a1, b, z0, z0 + 1, frame);
    P.fl(a0, a0 + 0.0625, b, z0, z1, frame);
    P.fl(a1 - 0.0625, a1, b, z0, z1, frame);
  }
}

/* ---------------- Rak Buku (1x1) ---------------- */
ITEMS.bookshelf.draw = function (P) {
  const rng = mulberry32(4242);
  shelf5(P, {
    a0: 0.06, a1: 0.94, b0: 0.22, b1: 0.86, h: 52, pal: WOOD5.oak, rows: [4, 17, 30, 42], crown: true,
    fill: (P2, c) => books5(P2, c, rng, c.row === 1 ? ['globe'] : c.row === 3 ? ['plant', 'frame'] : null),
  });
  // hiasan di atas rak
  miniAt(P, 0.36, 0.55, 54, 'plant');
  P.box(0.56, 0.4, 0.88, 0.72, 54, 56, '#3f6fc0', { top: shade('#3f6fc0', 0.16), right: PAGE5 });
  P.box(0.6, 0.42, 0.86, 0.7, 56, 58, '#e2b33c', { top: shade('#e2b33c', 0.16), right: PAGE5 });
};

/* ---------------- Rak Buku Besar (2x1) ---------------- */
ITEMS.bookshelf_big.draw = function (P) {
  const rng = mulberry32(7777);
  shelf5(P, {
    a0: 0.04, a1: 1.96, b0: 0.12, b1: 0.72, h: 62, pal: WOOD5.walnut, rows: [5, 19, 33, 47], divider: 1.0, crown: true,
    fill: (P2, c) => books5(P2, c, rng, (c.row + c.col) % 2 ? ['plant', 'frame', 'clock'] : ['globe', 'box', 'vase']),
  });
  miniAt(P, 0.42, 0.42, 64, 'plant');
  miniAt(P, 1.5, 0.42, 64, 'vase');
};

/* ---------------- Rak Obat (2x1) ---------------- */
ITEMS.med_shelf.draw = function (P) {
  const rng = mulberry32(8899);
  shelf5(P, {
    a0: 0.04, a1: 1.96, b0: 0.1, b1: 0.62, h: 62, pal: WOOD5.medic, rows: [4, 16, 28, 40, 51], divider: 1.0,
    fill: (P2, c) => meds5(P2, c, rng),
  });
  // papan nama "OBAT" kecil di atas rak
  P.box(0.6, 0.36, 1.4, 0.42, 62, 66, '#2f9c98', { top: '#5fc6c0' });
  P.fl(0.68, 0.78, 0.42, 63, 65, '#ffffff');
  P.fl(0.72, 0.74, 0.42, 62, 66, '#ffffff');
};

/* ---------------- Lemari Alat Medis (2x1): bawah tertutup, atas kaca ---------------- */
ITEMS.cabinet_med.draw = function (P) {
  const rng = mulberry32(5151);
  const W = WOOD5.medic;
  shelf5(P, {
    a0: 0.06, a1: 1.94, b0: 0.14, b1: 0.72, h: 52, pal: W, rows: [21, 35], base: 21, divider: 1.0, baseCol: '#eef2f5',
    fill: (P2, c) => meds5(P2, c, rng),
  });
  // pintu bawah berbevel + gagang
  door5(P, 0.14, 0.97, 0.72, 3, 18, '#e6ecf1');
  door5(P, 1.03, 1.86, 0.72, 3, 18, '#e6ecf1');
  P.fl(0.86, 0.92, 0.72, 9, 13, '#8a96a3');
  P.fl(1.08, 1.14, 0.72, 9, 13, '#8a96a3');
  // pintu kaca atas
  glass5(P, 0.12, 0.98, 0.72, 21, 49, '#d5dde5');
  glass5(P, 1.02, 1.88, 0.72, 21, 49, '#d5dde5');
  P.fl(0.88, 0.94, 0.72, 32, 37, '#8a96a3');
  P.fl(1.06, 1.12, 0.72, 32, 37, '#8a96a3');
  // tanda palang hijau
  P.fl(0.9, 1.1, 0.72, 50, 51, '#5fae48');
};

/* ---------------- Lemari Trofi (1x1) ---------------- */
ITEMS.trophy_case.draw = function (P) {
  const W = WOOD5.walnut;
  shelf5(P, {
    a0: 0.08, a1: 0.92, b0: 0.2, b1: 0.84, h: 56, pal: W, rows: [13, 27, 41], base: 13, crown: true,
    fill: (P2, c) => {
      const mid = (c.b0 + c.b1) / 2 + 0.05;
      const sets = [['trophy', 'medal'], ['plaque', 'trophy'], ['medal', 'trophy']];
      const s = sets[c.row % sets.length];
      miniAt(P2, c.a0 + 0.2, mid, c.z, s[0]);
      miniAt(P2, c.a0 + 0.58, mid, c.z, s[1]);
    },
  });
  door5(P, 0.15, 0.85, 0.84, 3, 11, shade(W.frame, 0.06));
  P.fl(0.46, 0.56, 0.84, 7, 8, '#e0b040');
  glass5(P, 0.13, 0.87, 0.84, 13, 53, W.frame);
  // lampu sorot kecil di atas
  P.fl(0.4, 0.6, 0.84, 51, 52, '#fff2b0');
};

/* ---------------- Lemari Pakaian (2x1) ---------------- */
ITEMS.wardrobe.draw = function (P) {
  const c = '#c98f52';
  const cD = shade(c, -0.2);
  // kaki
  for (const [a, b] of [[0.12, 0.2], [1.82, 0.2], [0.12, 0.78], [1.82, 0.78]]) P.box(a, b, a + 0.08, b + 0.08, 0, 3, '#5a3a22');
  // badan
  P.box(0.06, 0.14, 1.94, 0.86, 3, 50, c, { top: shade(c, 0.16), right: cD });
  // laci bawah
  door5(P, 0.14, 1.86, 0.86, 5, 12, shade(c, 0.04));
  P.fl(0.9, 1.1, 0.86, 8, 9, '#e0b040');
  // pintu kiri (panel kayu) & kanan (cermin)
  door5(P, 0.12, 0.97, 0.86, 14, 47, shade(c, 0.06));
  door5(P, 0.22, 0.87, 0.86, 18, 43, shade(c, -0.04));
  door5(P, 1.03, 1.88, 0.86, 14, 47, shade(c, 0.06));
  P.fl(1.13, 1.78, 0.86, 18, 43, '#bfe3f2');
  for (let i = 0; i < 14; i++) {
    const a = 1.2 + i * 0.03;
    P.fl(a, a + 0.0625, 0.86, 40 - i, 41 - i, 'rgba(255,255,255,0.65)');
  }
  for (let i = 0; i < 8; i++) {
    const a = 1.46 + i * 0.03;
    P.fl(a, a + 0.0625, 0.86, 40 - i, 41 - i, 'rgba(255,255,255,0.4)');
  }
  P.fl(1.13, 1.78, 0.86, 18, 19, '#8fb8cc');
  // celah tengah & kenop kuningan
  P.fl(0.97, 1.03, 0.86, 13, 48, shade(c, -0.38));
  P.fl(0.88, 0.94, 0.86, 28, 32, '#e0b040');
  P.fl(1.06, 1.12, 0.86, 28, 32, '#e0b040');
  // mahkota (crown molding)
  P.box(0, 0.08, 2, 0.92, 50, 54, shade(c, -0.08), { top: shade(c, 0.22), right: shade(c, -0.26), hl: true });
  // koper di atas lemari
  P.box(1.12, 0.3, 1.8, 0.74, 54, 61, '#5a8fc8', { top: '#7aaee0', right: '#3f6fa0' });
  P.fl(1.3, 1.36, 0.74, 54, 61, '#3f6fa0');
  P.fl(1.56, 1.62, 0.74, 54, 61, '#3f6fa0');
  P.box(1.38, 0.46, 1.54, 0.58, 61, 63, '#2f3542');
  P.box(0.3, 0.36, 0.7, 0.7, 54, 58, '#e9dfc8', { top: '#fbf4e2', right: '#cbbf9f' });
};

/* ---------------- Sofa (2x1) ---------------- */
ITEMS.sofa.draw = function (P) {
  const c = '#7a5140';
  const cu = '#8e604b';
  const cuT = shade(cu, 0.2);
  // kaki kayu
  for (const [a, b] of [[0.08, 0.84], [1.84, 0.84], [0.08, 0.16], [1.84, 0.16]]) P.box(a, b, a + 0.08, b + 0.06, 0, 2, '#3a2a22');
  // rangka bawah
  P.box(0.02, 0.14, 1.98, 0.94, 2, 7, shade(c, -0.08), { top: c });
  // sandaran
  P.box(0.04, 0.12, 1.96, 0.42, 7, 20, c, { top: shade(c, 0.22), right: shade(c, -0.22) });
  P.top(0.04, 0.36, 1.96, 0.42, 20, shade(c, 0.32));
  // bantal sandaran (2) dengan kancing
  for (const [x0, x1] of [[0.26, 0.99], [1.01, 1.74]]) {
    P.box(x0, 0.4, x1, 0.56, 9, 19, cu, { top: cuT, right: shade(cu, -0.2) });
    P.fl(x0 + 0.2, x0 + 0.26, 0.56, 14, 15, shade(cu, -0.25));
    P.fl(x1 - 0.26, x1 - 0.2, 0.56, 14, 15, shade(cu, -0.25));
  }
  // bantal duduk (2)
  for (const [x0, x1] of [[0.26, 0.99], [1.01, 1.74]]) {
    P.box(x0, 0.54, x1, 0.94, 7, 12, cu, { top: cuT, right: shade(cu, -0.2), hl: true });
    P.fl(x0, x1, 0.94, 7, 8, shade(cu, -0.22));
  }
  // lengan sofa membulat
  for (const [x0, x1] of [[0.02, 0.27], [1.73, 1.98]]) {
    P.box(x0, 0.12, x1, 0.94, 2, 14, c, { top: shade(c, 0.24), right: shade(c, -0.22) });
    P.fl(x0, x1, 0.94, 12, 14, shade(c, 0.12));
    P.top(x0, 0.84, x1, 0.94, 14, shade(c, 0.36));
  }
  // bantal hias & selimut rajut
  P.box(1.4, 0.52, 1.68, 0.64, 12, 18, '#e8a0b4', { top: '#f6c4d2', right: '#c47890' });
  P.fl(1.5, 1.58, 0.64, 14, 16, '#ffffff');
  P.box(0.02, 0.5, 0.27, 0.8, 14, 15, '#e8c85a', { top: '#f6dc80' });
  P.fl(0.02, 0.27, 0.8, 6, 14, '#e8c85a');
  for (let z = 7; z < 14; z += 2) P.fl(0.02, 0.27, 0.8, z, z + 1, '#c9a43a');
};
