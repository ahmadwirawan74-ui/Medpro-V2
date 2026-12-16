
/* ===================================================================
 * 05b — FURNITUR RUMAH TAMBAHAN & ALAT RUMAH SAKIT (prosedural)
 * =================================================================== */

/** Lingkaran pada bidang depan (fl, b tetap): pusat (ac, zc), jari-jari r piksel. */
function flCircle(P, ac, b, zc, r, col) {
  for (let z = Math.ceil(zc - r); z < zc + r; z++) {
    const dz = z + 0.5 - zc;
    const hw = Math.sqrt(Math.max(0, r * r - dz * dz)) / 16;
    if (hw > 0.02) P.fl(ac - hw, ac + hw, b, z, z + 1, col);
  }
}
/** Lemari/meja kerja dasar (counter) selebar a0..a1. */
function counterBase(P, a0, a1, b0, b1, z, col, topCol) {
  P.box(a0, b0, a1, b1, 0, z, col, { top: topCol || '#f4f7f8', hl: true });
  P.fl(a0 + 0.06, a1 - 0.06, b1, 2, z - 3, shade(col, 0.08));
  P.fl(a0, a1, b1, 0, 2, shade(col, -0.3));
}
/** Layar monitor di bidang depan. */
function screenFl(P, a0, a1, b, z0, z1, col) {
  P.fl(a0, a1, b, z0, z1, '#2a2f3a');
  P.fl(a0 + 0.0625, a1 - 0.0625, b, z0 + 1, z1 - 1, col || '#6fd0ff');
}

/* ======================= RUMAH (dapat dibeli) ======================= */
defItem('study_desk', {
  name: 'Meja Belajar', cat: 'meja', w: 2, d: 1, h: 40, price: 200, cozy: 4,
  interact: 'study', desc: 'Belajar dari Buku Kasus: buka catatan kasus & +XP sekali sehari.',
  light: { a: 1.65, b: 0.5, z: 30, r: 36, col: '#ffe6a0' },
  draw(P) {
    const w = '#c98d50';
    legs4(P, 0.1, 0.3, 1.0, 0.9, 16, 0.08, '#8a5a35');
    P.box(1.3, 0.25, 1.9, 0.9, 0, 16, '#b97f45', { top: '#c98d50' });
    P.fl(1.36, 1.84, 0.9, 9, 14, '#d29a5a');
    P.fl(1.36, 1.84, 0.9, 2, 7, '#d29a5a');
    P.fl(1.56, 1.66, 0.9, 11, 12, '#6b4a2a');
    P.fl(1.56, 1.66, 0.9, 4, 5, '#6b4a2a');
    P.box(0.04, 0.2, 1.96, 0.95, 16, 19, w, { hl: true });
    P.box(0.2, 0.32, 0.46, 0.62, 19, 21, '#e5484d');
    P.box(0.22, 0.34, 0.44, 0.6, 21, 23, '#4f82d8');
    P.box(0.2, 0.32, 0.46, 0.62, 23, 24, '#f0c050');
    P.box(0.68, 0.5, 1.22, 0.86, 19, 20, '#9aa3ae');
    P.box(0.68, 0.42, 1.22, 0.5, 20, 29, '#3a3f4a');
    P.fl(0.72, 1.18, 0.5, 21, 28, '#7fc8ff');
    P.fl(0.76, 0.98, 0.5, 26, 27, '#ffffff');
    P.box(1.6, 0.36, 1.76, 0.52, 19, 20, '#2f3a40');
    P.box(1.65, 0.41, 1.71, 0.47, 20, 30, '#2f3a40');
    P.box(1.52, 0.34, 1.82, 0.62, 30, 34, '#ffd84d', { top: '#fff0a0' });
  },
});

defItem('bookshelf_big', {
  name: 'Rak Buku Besar', cat: 'dekor', w: 2, d: 1, h: 66, price: 380, cozy: 6,
  interact: 'read', desc: 'Perpustakaan kedokteran pribadi: +15 XP sekali sehari.',
  draw(P) {
    const f = '#8a5a35';
    P.box(0.04, 0.1, 1.96, 0.62, 0, 62, '#5a3a22', { top: '#a8703f' });
    const rng = mulberry32(77);
    for (let r = 0; r < 4; r++) {
      const z = 4 + r * 14;
      let a = 0.14;
      while (a < 1.84) {
        const bw = 0.0625 * (1 + Math.floor(rng() * 2));
        const hh = 8 + Math.floor(rng() * 4);
        if (rng() < 0.12) {
          a += 0.125;
          continue;
        }
        P.box(a, 0.18, Math.min(1.86, a + bw), 0.56, z, z + hh, BOOK_COLS[Math.floor(rng() * BOOK_COLS.length)]);
        a += bw;
      }
      P.box(0.04, 0.1, 1.96, 0.62, z - 2, z, f, { hl: true });
    }
    P.box(0.04, 0.1, 0.14, 0.62, 0, 62, f);
    P.box(1.86, 0.1, 1.96, 0.62, 0, 62, f);
    P.box(0.04, 0.1, 1.96, 0.62, 60, 63, f, { top: '#b07845' });
    P.box(0.3, 0.25, 0.55, 0.5, 63, 66, '#5fae48');
  },
});

defItem('skeleton', {
  name: 'Model Kerangka', cat: 'dekor', w: 1, d: 1, h: 56, price: 260, cozy: 3,
  desc: 'Si "Pak Tulang", teman belajar anatomi.',
  draw(P) {
    P.box(0.28, 0.28, 0.72, 0.72, 0, 2, '#3a3a44');
    P.box(0.47, 0.47, 0.53, 0.53, 2, 46, '#6a6a76');
    const [x, y] = P.pt(0.5, 0.55, 0);
    const X = Math.round(x);
    const Y = Math.round(y);
    const B = '#f4f0e6';
    const D = '#cfc6b2';
    P.rect(X - 3, Y - 52, 6, 6, B);
    P.rect(X - 2, Y - 47, 4, 2, B);
    P.rect(X - 2, Y - 50, 1, 1, '#2a1c24');
    P.rect(X + 1, Y - 50, 1, 1, '#2a1c24');
    P.rect(X - 1, Y - 45, 2, 18, D);
    for (let i = 0; i < 5; i++) P.rect(X - 4, Y - 43 + i * 3, 8, 1, B);
    P.rect(X - 6, Y - 44, 12, 1, B);
    P.rect(X - 7, Y - 43, 1, 12, B);
    P.rect(X + 6, Y - 43, 1, 12, B);
    P.rect(X - 8, Y - 31, 1, 7, B);
    P.rect(X + 7, Y - 31, 1, 7, B);
    P.rect(X - 4, Y - 27, 8, 3, B);
    P.rect(X - 4, Y - 24, 2, 11, B);
    P.rect(X + 2, Y - 24, 2, 11, B);
    P.rect(X - 4, Y - 13, 1, 9, D);
    P.rect(X + 3, Y - 13, 1, 9, D);
    P.rect(X - 5, Y - 4, 3, 1, B);
    P.rect(X + 2, Y - 4, 3, 1, B);
  },
});

defItem('fan', {
  name: 'Kipas Angin', cat: 'dekor', w: 1, d: 1, h: 44, price: 110, cozy: 2,
  desc: 'Semilir sejuk di siang yang terik.',
  draw(P) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 2, '#dfe6ee');
    P.box(0.47, 0.47, 0.53, 0.53, 2, 30, '#c9d1da');
    P.box(0.42, 0.42, 0.58, 0.58, 30, 34, '#9aa3ae');
    const [cx, cy] = P.pt(0.5, 0.6, 36);
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2;
      P.rect(Math.round(cx + Math.cos(t) * 8), Math.round(cy + Math.sin(t) * 8), 1, 1, '#9aa3ae');
    }
    P.rect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3, '#5aa7ee');
  },
  anim(ctx, P, t) {
    const [cx, cy] = P.pt(0.5, 0.6, 36);
    for (let i = 0; i < 3; i++) {
      const ang = t * 14 + (i * Math.PI * 2) / 3;
      for (let r = 2; r <= 6; r++) P.rect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 1, 1, '#bfe3ff');
    }
  },
});

defItem('washer', {
  name: 'Mesin Cuci', cat: 'dapur', w: 1, d: 1, h: 34, price: 300, cozy: 2,
  desc: 'Pakaian bersih, hati tenang.',
  draw(P) {
    P.box(0.08, 0.12, 0.92, 0.92, 0, 30, '#f4f7f8', { right: '#d6dde6' });
    P.fl(0.12, 0.88, 0.92, 24, 29, '#dfe6ee');
    P.fl(0.66, 0.78, 0.92, 25, 28, '#5aa7ee');
    P.fl(0.18, 0.44, 0.92, 26, 27, '#9aa3ae');
    flCircle(P, 0.5, 0.92, 14, 8, '#9aa3ae');
    flCircle(P, 0.5, 0.92, 14, 6, '#8fd0f5');
  },
  anim(ctx, P, t) {
    const k = Math.floor(t * 6) % 4;
    P.fl(0.38 + k * 0.05, 0.46 + k * 0.05, 0.92, 11, 13, '#ffffff');
    P.fl(0.56 - k * 0.04, 0.62 - k * 0.04, 0.92, 15, 16, '#e5f6ff');
  },
});

defItem('treadmill', {
  name: 'Treadmill', cat: 'dekor', w: 1, d: 2, h: 34, price: 450, cozy: 3,
  interact: 'exercise', desc: 'Olahraga pagi: buff "Bugar" (+10% kecepatan jalan) seharian.',
  draw(P) {
    P.box(0.12, 0.35, 0.88, 1.95, 0, 4, '#3a3a44', { top: '#2a2a33' });
    for (let i = 0; i < 6; i++) P.top(0.22, 0.5 + i * 0.25, 0.78, 0.56 + i * 0.25, 4, '#4a4a56');
    P.box(0.12, 0.35, 0.2, 1.95, 4, 6, '#9aa3ae');
    P.box(0.8, 0.35, 0.88, 1.95, 4, 6, '#9aa3ae');
    P.box(0.14, 0.28, 0.22, 0.36, 4, 28, '#7d8792');
    P.box(0.78, 0.28, 0.86, 0.36, 4, 28, '#7d8792');
    P.box(0.1, 0.2, 0.9, 0.46, 26, 31, '#5a6a7a', { top: '#3a4a5a' });
    P.top(0.3, 0.26, 0.7, 0.4, 31, '#6fd0ff');
  },
});

defItem('rocking_chair', {
  name: 'Kursi Goyang', cat: 'duduk', w: 1, d: 1, h: 34, price: 220, cozy: 4,
  interact: 'sit', seat: [0.5, 0.58, 11], desc: 'Bergoyang santai sambil memulihkan energi.',
  draw(P) {
    const w = '#a8683c';
    P.box(0.14, 0.1, 0.22, 0.95, 0, 2, '#7a4a2a');
    P.box(0.78, 0.1, 0.86, 0.95, 0, 2, '#7a4a2a');
    P.box(0.16, 0.25, 0.22, 0.85, 2, 10, w);
    P.box(0.78, 0.25, 0.84, 0.85, 2, 10, w);
    P.box(0.14, 0.22, 0.86, 0.88, 10, 12, w, { top: '#c98d50' });
    P.box(0.22, 0.3, 0.78, 0.82, 12, 13, '#7fbf6a', { top: '#9ad686' });
    P.box(0.14, 0.12, 0.86, 0.24, 12, 32, w, { top: '#c98d50' });
    for (let i = 0; i < 3; i++) P.fl(0.26 + i * 0.18, 0.32 + i * 0.18, 0.24, 15, 29, shade(w, -0.2));
    P.box(0.14, 0.24, 0.2, 0.86, 12, 20, w);
    P.box(0.8, 0.24, 0.86, 0.86, 12, 20, w);
  },
});

defItem('trophy_case', {
  name: 'Lemari Trofi', cat: 'dekor', w: 1, d: 1, h: 58, price: 340, cozy: 4,
  desc: 'Terisi otomatis oleh trofi dari Pencapaian-mu (maks. 9 terpajang).',
  draw(P) {
    const w = '#7a4e36';
    P.box(0.08, 0.12, 0.92, 0.8, 0, 56, w, { top: '#94603f' });
    P.fl(0.14, 0.86, 0.8, 4, 52, '#cfe8f2');
    for (let r = 0; r < 3; r++) P.fl(0.14, 0.86, 0.8, 6 + r * 16 - 1, 6 + r * 16, '#9a6a44');
  },
  anim(ctx, P, t) {
    const n = Math.min(9, PCL_TROPHIES || 0);
    const cols = ['#ffd84d', '#c0c8d2', '#e8a25a'];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / 3);
      const k = i % 3;
      const z = 6 + r * 16;
      const a = 0.2 + k * 0.22;
      const c = cols[(i * 7) % 3];
      P.box(a, 0.42, a + 0.16, 0.58, z, z + 2, shade(c, -0.25));
      P.box(a + 0.03, 0.45, a + 0.13, 0.55, z + 2, z + 4, shade(c, -0.1));
      P.box(a + 0.01, 0.43, a + 0.15, 0.57, z + 4, z + 9, c, { top: shade(c, 0.35) });
    }
    if (n) {
      const s = Math.floor(t * 1.5) % Math.max(1, n);
      const [x, y] = P.pt(0.27 + (s % 3) * 0.22, 0.6, 6 + Math.floor(s / 3) * 16 + 8);
      if ((t * 1.5) % 1 < 0.4) {
        P.rect(Math.round(x), Math.round(y) - 1, 1, 3, '#ffffff');
        P.rect(Math.round(x) - 1, Math.round(y), 3, 1, '#ffffff');
      }
    }
    P.fl(0.18, 0.24, 0.8, 10, 48, 'rgba(255,255,255,0.45)');
  },
});

defItem('bonsai', {
  name: 'Bonsai', cat: 'dekor', w: 1, d: 1, h: 30, price: 160, cozy: 3,
  interact: 'water', desc: 'Pohon mini yang menenangkan. Siram untuk +3 XP per hari.',
  draw(P) {
    P.box(0.15, 0.2, 0.85, 0.8, 0, 8, '#6b4a3a', { top: '#8a6450' });
    P.box(0.3, 0.35, 0.7, 0.65, 8, 12, '#3a5a8a', { top: '#4f6fa0' });
    P.top(0.34, 0.39, 0.66, 0.61, 12, '#5a3b28');
    P.box(0.47, 0.47, 0.53, 0.53, 12, 18, '#6a4a2a');
    const [cx, cy] = P.pt(0.5, 0.5, 20);
    P.foliage(cx - 3, cy - 2, 6, 3, 41, LEAF_PAL);
    P.foliage(cx + 5, cy - 6, 5, 3, 42, LEAF_PAL);
    P.foliage(cx - 1, cy - 8, 4, 2, 43, LEAF_PAL);
  },
});

defItem('palm_pot', {
  name: 'Palem Kuning', cat: 'dekor', w: 1, d: 1, h: 60, price: 190, cozy: 3,
  interact: 'water', desc: 'Palem dalam pot besar. Siram untuk +3 XP per hari.',
  draw(P) {
    P.box(0.25, 0.25, 0.75, 0.75, 0, 12, '#e8e2d6', { right: '#c9c0b0' });
    P.top(0.3, 0.3, 0.7, 0.7, 12, '#5a3b28');
    P.box(0.47, 0.47, 0.53, 0.53, 12, 30, '#8a7a3a');
    const [cx, cy] = P.pt(0.5, 0.5, 30);
    const L = [[-1, -0.6], [1, -0.6], [-1, -1.2], [1, -1.2], [-0.4, -1.4], [0.4, -1.4], [0, -1.5]];
    L.forEach(([dx, dy], i) => P.leaf(cx, cy, 12 + (i % 3) * 2, dx, dy, 2, i % 2 ? '#7fbf4a' : '#5f9f3a', '#3f7f2a'));
  },
});

defItem('rug_round', {
  name: 'Karpet Bundar', cat: 'karpet', w: 2, d: 2, h: 1, flat: true, price: 150, cozy: 3,
  desc: 'Karpet bulat bermotif cincin hangat.',
  draw(P) {
    const [cx, cy] = P.pt(1, 1, 0);
    P.ellipse(cx, cy, 27, 13, '#b8643a');
    P.ellipse(cx, cy, 25, 12, '#f0c890');
    P.ellipse(cx, cy, 19, 9, '#e8905a');
    P.ellipse(cx, cy, 13, 6, '#f6dcb0');
    P.ellipse(cx, cy, 6, 3, '#d8704a');
  },
});

defItem('floor_cushion', {
  name: 'Bantal Lantai', cat: 'duduk', w: 1, d: 1, h: 10, price: 70, cozy: 2,
  interact: 'sit', seat: [0.5, 0.5, 6], desc: 'Bantal duduk empuk untuk bersantai.',
  draw(P) {
    P.box(0.16, 0.16, 0.84, 0.84, 0, 5, '#d65c7a', { top: '#e87a96' });
    P.top(0.22, 0.22, 0.78, 0.78, 5, '#f08aa6');
    P.top(0.46, 0.46, 0.54, 0.54, 5, '#a8405a');
  },
});

defItem('vanity', {
  name: 'Meja Rias', cat: 'dekor', w: 1, d: 1, h: 52, price: 280, cozy: 4,
  interact: 'wardrobe', desc: 'Bercermin & ganti gaya rambut atau pakaian.',
  draw(P) {
    const w = '#f2e6d8';
    legs4(P, 0.12, 0.2, 0.88, 0.85, 14, 0.07, '#c9a882');
    P.box(0.08, 0.15, 0.92, 0.9, 14, 18, w, { hl: true });
    P.fl(0.14, 0.86, 0.9, 15, 17, '#e0d0bc');
    P.box(0.2, 0.15, 0.8, 0.25, 18, 46, '#c9a882');
    P.fl(0.26, 0.74, 0.25, 21, 43, '#cfe8f2');
    P.fl(0.3, 0.38, 0.25, 26, 40, 'rgba(255,255,255,0.6)');
    P.box(0.2, 0.55, 0.3, 0.65, 18, 23, '#ff8fb5');
    P.box(0.6, 0.5, 0.75, 0.65, 18, 20, '#c07ae8');
  },
});

defItem('piano', {
  name: 'Piano Tegak', cat: 'dekor', w: 2, d: 1, h: 40, price: 800, cozy: 8,
  interact: 'piano', desc: 'Mainkan melodi: +5 energi & hati senang (sekali sehari).',
  draw(P) {
    const c = '#2a2230';
    P.box(0.06, 0.1, 1.94, 0.5, 0, 38, c, { top: '#3a3040' });
    P.fl(0.14, 1.86, 0.5, 24, 34, '#3a3040');
    P.box(0.1, 0.5, 1.9, 0.82, 17, 20, c);
    P.top(0.14, 0.5, 1.86, 0.78, 20, '#f4f4f4');
    for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) P.top(0.22 + i * 0.13, 0.5, 0.29 + i * 0.13, 0.64, 20.5, '#1a141e');
    P.box(0.14, 0.58, 0.22, 0.86, 0, 17, c);
    P.box(1.78, 0.58, 1.86, 0.86, 0, 17, c);
    P.box(0.8, 0.3, 1.2, 0.45, 38, 41, '#e5484d');
    P.box(1.4, 0.25, 1.5, 0.35, 38, 46, '#ffd84d');
  },
});

defItem('cat_tree', {
  name: 'Rumah Kucing', cat: 'dekor', w: 1, d: 1, h: 56, price: 240, cozy: 3,
  desc: 'Menara cakar untuk Si Oren (dan teman-temannya).',
  draw(P) {
    P.box(0.1, 0.1, 0.9, 0.9, 0, 3, '#c9b48a', { top: '#e2cfa6' });
    P.box(0.42, 0.42, 0.58, 0.58, 3, 50, '#d9c79c');
    for (let z = 6; z < 48; z += 3) P.box(0.42, 0.42, 0.58, 0.58, z, z + 1, '#b8a070');
    P.box(0.1, 0.45, 0.6, 0.9, 22, 25, '#8a6bbf', { top: '#a58ad6' });
    P.box(0.2, 0.2, 0.85, 0.75, 46, 50, '#8a6bbf', { top: '#a58ad6' });
    P.box(0.28, 0.28, 0.78, 0.68, 50, 53, '#f08bb2', { top: '#ffb0cc' });
    P.box(0.62, 0.62, 0.68, 0.68, 25, 34, '#ffd84d');
  },
});

/* ======================= RUMAH SAKIT: LOBI ======================= */
defItem('reception_long', {
  name: 'Meja Pendaftaran', cat: 'rs', w: 3, d: 1, h: 34, buyable: false,
  interact: 'reception',
  draw(P) {
    P.box(0.06, 0.3, 2.94, 0.9, 0, 16, '#3fb6b0');
    P.fl(0.12, 2.88, 0.9, 2, 14, '#5fcfc8');
    P.fl(0.55, 0.75, 0.9, 4, 12, '#ffffff');
    P.fl(0.45, 0.85, 0.9, 7, 9, '#ffffff');
    P.wallText('DAFTAR', 1.15, 0.9, 11, 'L', '#ffffff');
    P.box(0, 0.24, 3, 0.96, 16, 18, '#f4f7f8', { hl: true });
    P.box(0.5, 0.32, 1.0, 0.44, 18, 29, '#3a3a44', { top: '#4a4a56' });
    P.fl(0.54, 0.96, 0.44, 20, 28, '#8fd0f5');
    P.box(2.1, 0.32, 2.6, 0.44, 18, 29, '#3a3a44', { top: '#4a4a56' });
    P.fl(2.14, 2.56, 0.44, 20, 28, '#8fd0f5');
    P.box(1.25, 0.55, 1.5, 0.75, 18, 19, '#ffffff');
    P.box(1.62, 0.6, 1.72, 0.7, 18, 20, '#e2ab27');
  },
});

defItem('kiosk_queue', {
  name: 'Mesin Antrean', cat: 'rs', w: 1, d: 1, h: 48, buyable: false,
  interact: 'kiosk',
  light: { a: 0.5, b: 0.9, z: 30, r: 34, col: '#9fe0ff' },
  draw(P) {
    P.box(0.22, 0.22, 0.78, 0.78, 0, 4, '#9aa3ae');
    P.box(0.28, 0.3, 0.72, 0.72, 4, 44, '#eef4f6', { right: '#cfd8dc' });
    P.fl(0.32, 0.68, 0.72, 26, 40, '#2a2f3a');
    P.fl(0.35, 0.65, 0.72, 27, 39, '#5fcfc8');
    P.fl(0.38, 0.62, 0.72, 34, 37, '#ffffff');
    P.fl(0.4, 0.6, 0.72, 16, 18, '#2a2a33');
    P.fl(0.28, 0.72, 0.72, 42, 44, '#e5484d');
  },
  anim(ctx, P, t) {
    if (Math.floor(t * 2) % 2) P.fl(0.38, 0.62, 0.72, 29, 31, '#ffffff');
  },
});

defItem('info_board', {
  name: 'Papan Informasi', cat: 'rs', w: 1, d: 1, h: 50, buyable: false,
  interact: 'mg_kuis',
  draw(P) {
    P.box(0.18, 0.4, 0.26, 0.6, 0, 30, '#7d8792');
    P.box(0.74, 0.4, 0.82, 0.6, 0, 30, '#7d8792');
    P.box(0.1, 0.42, 0.9, 0.56, 22, 48, '#2f8f8a', { top: '#4fb0aa' });
    P.fl(0.15, 0.85, 0.56, 24, 46, '#f4f7f8');
    P.fl(0.2, 0.48, 0.56, 38, 44, '#e5484d');
    P.fl(0.52, 0.8, 0.56, 38, 44, '#5aa7ee');
    for (let i = 0; i < 4; i++) P.fl(0.2, 0.8 - (i % 2) * 0.15, 0.56, 27 + i * 2.5, 28 + i * 2.5, '#9aa3ae');
  },
});

defItem('sanitizer', {
  name: 'Hand Sanitizer', cat: 'rs', w: 1, d: 1, h: 36, buyable: false,
  draw(P) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 2, '#9aa3ae');
    P.box(0.46, 0.46, 0.54, 0.54, 2, 24, '#c9d1da');
    P.box(0.34, 0.36, 0.66, 0.64, 24, 33, '#5aa7ee', { top: '#8fd0f5' });
    P.fl(0.38, 0.62, 0.64, 26, 31, '#ffffff');
    P.box(0.46, 0.5, 0.54, 0.7, 33, 35, '#3a3a44');
  },
});

defItem('brochure_rack', {
  name: 'Rak Brosur', cat: 'rs', w: 1, d: 1, h: 42, buyable: false,
  draw(P) {
    P.box(0.2, 0.25, 0.8, 0.7, 0, 38, '#c9d1da', { right: '#a8b2bc' });
    const cols = ['#e5484d', '#5fcf62', '#ffd84d', '#5aa7ee', '#c07ae8', '#ff8fb5'];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) P.box(0.26 + k * 0.27, 0.6, 0.48 + k * 0.27, 0.74, 8 + r * 10, 16 + r * 10, cols[(r * 2 + k) % cols.length]);
  },
});

defItem('wheelchair', {
  name: 'Kursi Roda', cat: 'rs', w: 1, d: 1, h: 28, buyable: false,
  draw(P) {
    P.box(0.22, 0.25, 0.78, 0.7, 9, 11, '#3a5ab0', { top: '#4f6fd0' });
    P.box(0.22, 0.2, 0.78, 0.28, 11, 24, '#3a5ab0');
    P.box(0.2, 0.18, 0.26, 0.24, 11, 27, '#9aa3ae');
    P.box(0.74, 0.18, 0.8, 0.24, 11, 27, '#9aa3ae');
    flCircle(P, 0.5, 0.82, 7, 6, '#2a2a33');
    flCircle(P, 0.5, 0.82, 7, 4, '#c9d1da');
    P.fr(0.25, 0.7, 0.8, 0, 12, '#2a2a33');
    P.fr(0.32, 0.63, 0.8, 2, 10, '#c9d1da');
  },
});

defItem('tv_queue', {
  name: 'Layar Antrean', cat: 'rs', w: 1, d: 1, h: 60, buyable: false,
  light: { a: 0.5, b: 0.9, z: 44, r: 40, col: '#9fe0ff' },
  draw(P) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 3, '#7d8792');
    P.box(0.46, 0.46, 0.54, 0.54, 3, 40, '#9aa3ae');
    P.box(0.08, 0.42, 0.92, 0.58, 38, 58, '#24222a');
    P.fl(0.12, 0.88, 0.58, 40, 56, '#123c52');
  },
  anim(ctx, P, t, o) {
    const q = (o && o.data && o.data.q) || 0;
    const [x, y] = P.pt(0.5, 0.58, 52);
    if (o && o.data && o.data.closed) {
      // 5.11: klinik tutup → layar menampilkan status & jam buka berikutnya
      const alt = Math.floor(t / 3) % 2;
      drawPixelText(ctx, alt ? 'BUKA' : 'KLINIK', Math.round(x), Math.round(y) - 1, alt ? '#9fe0ff' : '#ff9a9a', null, 'center');
      drawPixelText(ctx, alt ? o.data.openAt || '--:--' : o.data.closed, Math.round(x), Math.round(y) + 6, alt ? '#ffffff' : '#ff6b6b', null, 'center');
      return;
    }
    // 5.0: bergantian antara nomor antrean & pesan kesehatan singkat
    const TIPS = [['CUCI', 'TANGAN', '#7fffd4'], ['3M', 'PLUS', '#ffd84d'], ['CEK', 'TENSI', '#ff9a9a'], ['MINUM', 'AIR', '#9fe0ff'], ['PAKAI', 'MASKER', '#c9a7ff'], ['IMUNI', 'SASI', '#9fd6a0']];
    const slot = Math.floor(t / 4) % 4;
    if (slot === 3) {
      const tip = TIPS[Math.floor(t / 16) % TIPS.length];
      drawPixelText(ctx, tip[0], Math.round(x), Math.round(y) - 1, tip[2], null, 'center');
      drawPixelText(ctx, tip[1], Math.round(x), Math.round(y) + 6, '#ffffff', null, 'center');
      return;
    }
    drawPixelText(ctx, 'ANTRE', Math.round(x), Math.round(y) - 1, '#9fe0ff', null, 'center');
    const txt = q ? 'A-' + String(q).padStart(2, '0') : 'A---';
    drawPixelText(ctx, txt, Math.round(x), Math.round(y) + 6, q && Math.floor(t * 2) % 2 ? '#ffd84d' : '#ffffff', null, 'center');
  },
});

/* ======================= POLIKLINIK ======================= */
defItem('desk_doctor', {
  name: 'Meja Dokter', cat: 'rs', w: 2, d: 1, h: 40, buyable: false,
  interact: 'poli_desk',
  light: { a: 1.4, b: 0.6, z: 28, r: 30, col: '#9fe0ff' },
  draw(P) {
    const w = '#e8e2d6';
    P.box(0.08, 0.25, 0.7, 0.9, 0, 16, '#c9c0b0');
    P.fl(0.14, 0.64, 0.9, 9, 14, w);
    P.fl(0.14, 0.64, 0.9, 2, 7, w);
    legs4(P, 1.2, 0.3, 1.92, 0.9, 16, 0.07, '#9aa3ae');
    P.box(0.04, 0.2, 1.96, 0.96, 16, 19, '#f4f0e6', { hl: true });
    P.box(1.15, 0.28, 1.65, 0.38, 19, 30, '#2a2f3a', { top: '#3a3f4a' });
    P.fl(1.19, 1.61, 0.38, 21, 29, '#8fd0f5');
    P.box(1.36, 0.38, 1.44, 0.46, 19, 21, '#3a3f4a');
    P.box(1.1, 0.55, 1.7, 0.75, 19, 20, '#3a3a44');
    P.box(0.3, 0.45, 0.8, 0.85, 19, 20, '#ffffff');
    P.box(0.34, 0.5, 0.76, 0.8, 20, 20.5, '#e6f6ff');
    P.box(0.86, 0.6, 1.0, 0.72, 19, 21, '#2a2a33');
    P.box(0.88, 0.5, 0.94, 0.6, 21, 23, '#5a5a66');
  },
});

defItem('cabinet_med', {
  name: 'Lemari Alat Medis', cat: 'rs', w: 2, d: 1, h: 54, buyable: false,
  draw(P) {
    P.box(0.06, 0.12, 1.94, 0.72, 0, 52, '#f4f7f8', { right: '#d0d8e0' });
    P.fl(0.12, 0.96, 0.72, 20, 48, '#cfe8f2');
    P.fl(1.04, 1.88, 0.72, 20, 48, '#cfe8f2');
    P.fl(0.12, 1.88, 0.72, 3, 17, '#e3e9ee');
    P.fl(0.96, 1.04, 0.72, 3, 48, '#c9d1da');
    const cols = ['#e5484d', '#5aa7ee', '#ffd84d', '#5fcf62', '#ffffff', '#c07ae8'];
    for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) P.box(0.18 + k * 0.29, 0.3, 0.32 + k * 0.29, 0.5, 22 + r * 13, 27 + r * 13 + (k % 2), cols[(k + r) % cols.length]);
    P.fl(0.16, 0.22, 0.72, 22, 46, 'rgba(255,255,255,0.6)');
    P.fl(0.84, 0.9, 0.72, 9, 11, '#7d8792');
    P.fl(1.1, 1.16, 0.72, 9, 11, '#7d8792');
  },
});

defItem('tensimeter', {
  name: 'Tensimeter Berdiri', cat: 'rs', w: 1, d: 1, h: 46, buyable: false,
  interact: 'mg_tensi',
  draw(P) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 2, '#3a3a44');
    P.box(0.47, 0.47, 0.53, 0.53, 2, 34, '#9aa3ae');
    P.box(0.3, 0.42, 0.7, 0.58, 34, 44, '#eef4f6');
    flCircle(P, 0.5, 0.58, 39, 4, '#ffffff');
    P.fl(0.49, 0.53, 0.58, 39, 42, '#e5484d');
    P.box(0.56, 0.5, 0.72, 0.66, 28, 32, '#3a4a8a');
  },
});

defItem('scale_height', {
  name: 'Timbangan & Pengukur TB', cat: 'rs', w: 1, d: 1, h: 60, buyable: false,
  draw(P) {
    P.box(0.18, 0.25, 0.82, 0.9, 0, 4, '#eef4f6', { top: '#ffffff' });
    P.top(0.26, 0.35, 0.74, 0.8, 4, '#c9d1da');
    P.box(0.4, 0.18, 0.6, 0.28, 0, 56, '#dfe6ee');
    for (let z = 10; z < 54; z += 4) P.fl(0.44, 0.52, 0.28, z, z + 1, '#5a6a7a');
    P.box(0.36, 0.16, 0.64, 0.44, 40, 42, '#5aa7ee');
    P.box(0.42, 0.18, 0.58, 0.28, 18, 26, '#2a2f3a');
    P.fl(0.44, 0.56, 0.28, 20, 24, '#7fffb0');
  },
});

defItem('sink', {
  name: 'Wastafel', cat: 'rs', w: 1, d: 1, h: 44, buyable: false,
  interact: 'mg_cuci',
  draw(P) {
    P.box(0.12, 0.15, 0.88, 0.75, 0, 18, '#c9d1da');
    P.fl(0.18, 0.82, 0.75, 3, 15, '#dfe6ee');
    P.box(0.08, 0.1, 0.92, 0.8, 18, 21, '#f4f7f8', { hl: true });
    P.top(0.22, 0.3, 0.78, 0.66, 21, '#9fc6d8');
    P.box(0.45, 0.14, 0.55, 0.26, 21, 28, '#9aa3ae');
    P.box(0.46, 0.24, 0.54, 0.4, 26, 28, '#9aa3ae');
    P.box(0.2, 0.06, 0.8, 0.12, 30, 42, '#cfe8f2');
    P.box(0.72, 0.5, 0.82, 0.6, 21, 25, '#5fcf62');
  },
});

defItem('lamp_exam', {
  name: 'Lampu Periksa', cat: 'rs', w: 1, d: 1, h: 52, buyable: false,
  light: { a: 0.6, b: 0.7, z: 40, r: 30, col: '#fff6d8' },
  draw(P) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 2, '#3a3a44');
    P.box(0.47, 0.47, 0.53, 0.53, 2, 38, '#c9d1da');
    P.box(0.47, 0.5, 0.53, 0.75, 38, 40, '#c9d1da');
    P.box(0.4, 0.62, 0.62, 0.86, 40, 46, '#eef4f6', { top: '#ffffff' });
    P.fl(0.44, 0.58, 0.86, 41, 44, '#fff6c0');
  },
});

defItem('screen_fold', {
  name: 'Sekat Lipat', cat: 'rs', w: 1, d: 1, h: 42, buyable: false,
  draw(P) {
    P.box(0.06, 0.45, 0.36, 0.52, 2, 40, '#dfe6ee');
    P.box(0.36, 0.5, 0.66, 0.57, 2, 40, '#dfe6ee');
    P.box(0.66, 0.45, 0.94, 0.52, 2, 40, '#dfe6ee');
    P.fl(0.1, 0.32, 0.52, 6, 36, '#bfe6da');
    P.fl(0.4, 0.62, 0.57, 6, 36, '#a8dccf');
    P.fl(0.7, 0.9, 0.52, 6, 36, '#bfe6da');
    P.box(0.06, 0.45, 0.94, 0.57, 0, 2, '#9aa3ae');
  },
});

/* ======================= IGD ======================= */
defItem('brankar', {
  name: 'Brankar IGD', cat: 'rs', w: 1, d: 2, h: 32, buyable: false,
  sleep: { head: [0.5, 0.42, 17], blanket: [0.14, 0.78, 0.86, 1.86, 15, 17] },
  draw(P) {
    for (const [a, b] of [[0.18, 0.25], [0.82, 0.25], [0.18, 1.75], [0.82, 1.75]]) P.box(a - 0.06, b - 0.06, a + 0.06, b + 0.06, 0, 3, '#2a2a33');
    P.box(0.14, 0.2, 0.86, 1.8, 3, 6, '#7d8792');
    P.box(0.46, 0.2, 0.54, 1.8, 3, 9, '#9aa3ae');
    P.box(0.1, 0.12, 0.9, 1.9, 9, 13, '#c9d1da');
    P.box(0.12, 0.14, 0.88, 1.88, 13, 15, '#7fb8e0', { top: '#9fd0f0' });
    P.box(0.16, 0.18, 0.84, 0.62, 15, 19, '#ffffff', { right: '#dfe4ec' });
    P.box(0.04, 0.6, 0.1, 1.6, 13, 21, '#c9d1da');
    P.box(0.9, 0.6, 0.96, 1.6, 13, 21, '#c9d1da');
  },
});

defItem('crash_cart', {
  name: 'Troli Emergensi & Defibrilator', cat: 'rs', w: 1, d: 1, h: 46, buyable: false,
  interact: 'mg_rjp',
  light: { a: 0.5, b: 0.6, z: 36, r: 24, col: '#7fffb0' },
  draw(P) {
    P.box(0.14, 0.18, 0.86, 0.86, 2, 32, '#d8443c', { top: '#e8645a' });
    for (let i = 0; i < 4; i++) {
      P.fl(0.2, 0.8, 0.86, 5 + i * 7, 10 + i * 7, '#e8645a');
      P.fl(0.44, 0.56, 0.86, 7 + i * 7, 8 + i * 7, '#ffffff');
    }
    for (const [a, b] of [[0.2, 0.25], [0.8, 0.25], [0.2, 0.8], [0.8, 0.8]]) P.box(a - 0.05, b - 0.05, a + 0.05, b + 0.05, 0, 2, '#2a2a33');
    P.box(0.2, 0.25, 0.8, 0.7, 32, 42, '#e9e2a0', { top: '#f6efb8' });
    P.fl(0.26, 0.6, 0.7, 34, 40, '#123c2a');
    P.fl(0.64, 0.74, 0.7, 34, 36, '#e5484d');
    P.fl(0.64, 0.74, 0.7, 38, 40, '#ffd84d');
  },
  anim(ctx, P, t) {
    const k = Math.floor(t * 8) % 6;
    for (let i = 0; i < 5; i++) {
      const z = i === k ? 39 : i === (k + 1) % 6 ? 35 : 37;
      P.fl(0.28 + i * 0.06, 0.34 + i * 0.06, 0.7, z, z + 1, '#5ff28a');
    }
  },
});

defItem('o2_tank', {
  name: 'Tabung Oksigen', cat: 'rs', w: 1, d: 1, h: 48, buyable: false,
  draw(P) {
    P.box(0.25, 0.25, 0.75, 0.75, 0, 3, '#5a5a66');
    P.box(0.32, 0.32, 0.68, 0.68, 3, 38, '#3fa05a', { top: '#5fc07a' });
    P.box(0.36, 0.36, 0.64, 0.64, 38, 41, '#ffffff');
    P.box(0.44, 0.44, 0.56, 0.56, 41, 45, '#c9d1da');
    P.box(0.54, 0.56, 0.7, 0.72, 40, 44, '#eef4f6');
    P.fl(0.32, 0.68, 0.68, 30, 33, '#ffffff');
    P.fl(0.4, 0.6, 0.68, 31, 32, '#3fa05a');
  },
});

defItem('nebulizer', {
  name: 'Nebulizer', cat: 'rs', w: 1, d: 1, h: 36, buyable: false,
  draw(P) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 2, '#3a3a44');
    P.box(0.47, 0.47, 0.53, 0.53, 2, 22, '#9aa3ae');
    P.box(0.2, 0.25, 0.8, 0.75, 22, 30, '#eef4f6', { top: '#ffffff' });
    P.fl(0.26, 0.5, 0.75, 24, 28, '#5aa7ee');
    P.fl(0.56, 0.66, 0.75, 25, 27, '#5fcf62');
    P.box(0.62, 0.36, 0.74, 0.5, 30, 34, '#bfe6ff');
  },
});

defItem('iv_pole', {
  name: 'Tiang Infus', cat: 'rs', w: 1, d: 1, h: 58, buyable: false,
  draw(P) {
    P.box(0.25, 0.46, 0.75, 0.54, 0, 2, '#7d8792');
    P.box(0.46, 0.25, 0.54, 0.75, 0, 2, '#7d8792');
    P.box(0.47, 0.47, 0.53, 0.53, 2, 54, '#c9d1da');
    P.box(0.36, 0.47, 0.64, 0.53, 52, 54, '#c9d1da');
    P.box(0.3, 0.42, 0.46, 0.58, 40, 50, 'rgba(200,235,255,0.9)', { top: '#e6f6ff' });
    P.fl(0.32, 0.44, 0.58, 41, 45, '#ffd84d');
    P.box(0.37, 0.48, 0.39, 0.52, 22, 40, '#e6f6ff');
  },
});

defItem('nurse_station', {
  name: 'Nurse Station', cat: 'rs', w: 3, d: 1, h: 34, buyable: false,
  interact: 'nurse_station',
  light: { a: 1.5, b: 0.6, z: 26, r: 40, col: '#9fe0ff' },
  draw(P) {
    P.box(0.06, 0.32, 2.94, 0.9, 0, 15, '#e8e2d6');
    P.fl(0.12, 2.88, 0.9, 2, 13, '#f4f0e6');
    P.fl(0.12, 2.88, 0.9, 7, 8, '#3fb6b0');
    P.box(0, 0.26, 3, 0.96, 15, 17, '#3fb6b0', { top: '#6fd0c8', hl: true });
    P.box(0.4, 0.32, 0.9, 0.44, 17, 27, '#2a2f3a');
    P.fl(0.44, 0.86, 0.44, 19, 26, '#8fd0f5');
    P.box(1.9, 0.32, 2.4, 0.44, 17, 27, '#2a2f3a');
    P.fl(1.94, 2.36, 0.44, 19, 26, '#8fd0f5');
    P.box(1.2, 0.55, 1.6, 0.85, 17, 20, '#5aa7ee');
    P.box(1.22, 0.57, 1.58, 0.83, 20, 21, '#e5484d');
    P.box(2.6, 0.55, 2.8, 0.75, 17, 19, '#2a2a33');
  },
});

/* ======================= FARMASI ======================= */
defItem('med_shelf', {
  name: 'Rak Obat', cat: 'rs', w: 2, d: 1, h: 64, buyable: false,
  draw(P) {
    P.box(0.04, 0.1, 1.96, 0.6, 0, 62, '#dfe6ee', { right: '#c4ccd4' });
    const rng = mulberry32(88);
    const cols = ['#e5484d', '#5aa7ee', '#ffd84d', '#5fcf62', '#ffffff', '#c07ae8', '#ff8fb5', '#f39a3d'];
    for (let r = 0; r < 5; r++) {
      const z = 3 + r * 12;
      let a = 0.12;
      while (a < 1.82) {
        const bw = 0.125 + Math.floor(rng() * 2) * 0.0625;
        P.box(a, 0.18, Math.min(1.86, a + bw - 0.02), 0.55, z, z + 6 + Math.floor(rng() * 3), cols[Math.floor(rng() * cols.length)]);
        a += bw;
      }
      P.box(0.04, 0.1, 1.96, 0.6, z - 1, z, '#9aa3ae');
    }
    P.box(0.04, 0.1, 0.12, 0.6, 0, 62, '#c9d1da');
    P.box(1.88, 0.1, 1.96, 0.6, 0, 62, '#c9d1da');
  },
});

defItem('med_fridge', {
  name: 'Lemari Es Vaksin', cat: 'rs', w: 1, d: 1, h: 56, buyable: false,
  light: { a: 0.5, b: 0.85, z: 28, r: 34, col: '#9fe0ff' },
  draw(P) {
    P.box(0.08, 0.12, 0.92, 0.82, 0, 54, '#eef4f6', { right: '#cfd8dc' });
    P.fl(0.14, 0.86, 0.82, 6, 50, '#bfe6ff');
    for (let r = 0; r < 4; r++) {
      P.fl(0.14, 0.86, 0.82, 10 + r * 10, 11 + r * 10, '#9aa3ae');
      for (let k = 0; k < 5; k++) P.box(0.2 + k * 0.13, 0.4, 0.28 + k * 0.13, 0.5, 11 + r * 10, 15 + r * 10, k % 2 ? '#5aa7ee' : '#ffffff');
    }
    P.fl(0.16, 0.22, 0.82, 10, 46, 'rgba(255,255,255,0.55)');
    P.fl(0.3, 0.7, 0.82, 51, 53, '#2a2f3a');
  },
});

defItem('pharm_counter', {
  name: 'Loket Obat', cat: 'rs', w: 3, d: 1, h: 46, buyable: false,
  draw(P) {
    P.box(0.06, 0.3, 2.94, 0.9, 0, 18, '#5aa7ee');
    P.fl(0.12, 2.88, 0.9, 2, 16, '#7fbff0');
    P.fl(1.36, 1.64, 0.9, 5, 13, '#ffffff');
    P.fl(1.24, 1.76, 0.9, 8, 10, '#ffffff');
    P.box(0, 0.24, 3, 0.96, 18, 20, '#f4f7f8', { hl: true });
    P.box(0.04, 0.5, 2.96, 0.56, 20, 44, 'rgba(200,235,255,0.55)', { top: '#c9d1da' });
    P.box(1.1, 0.5, 1.9, 0.56, 20, 30, '#f4f7f8');
    P.box(0.04, 0.5, 0.12, 0.56, 20, 44, '#c9d1da');
    P.box(2.88, 0.5, 2.96, 0.56, 20, 44, '#c9d1da');
    P.box(0.6, 0.62, 0.8, 0.82, 20, 22, '#e2ab27');
    P.box(2.2, 0.62, 2.5, 0.85, 20, 21, '#ffffff');
  },
});

/* ======================= LABORATORIUM ======================= */
defItem('analyzer_hema', {
  name: 'Hematology Analyzer', cat: 'rs', w: 1, d: 1, h: 42, buyable: false,
  interact: 'lab',
  light: { a: 0.5, b: 0.85, z: 28, r: 22, col: '#7fffb0' },
  draw(P) {
    counterBase(P, 0.04, 0.96, 0.15, 0.95, 16, '#c9d1da');
    P.box(0.12, 0.22, 0.88, 0.8, 16, 34, '#eef4f6', { right: '#cfd8dc' });
    screenFl(P, 0.18, 0.56, 0.8, 24, 31, '#5ff28a');
    P.fl(0.62, 0.82, 0.8, 20, 23, '#5aa7ee');
    P.box(0.62, 0.3, 0.82, 0.5, 34, 36, '#9aa3ae');
  },
});

defItem('analyzer_chem', {
  name: 'Chemistry Analyzer', cat: 'rs', w: 1, d: 1, h: 42, buyable: false,
  interact: 'lab',
  draw(P) {
    counterBase(P, 0.04, 0.96, 0.15, 0.95, 16, '#c9d1da');
    P.box(0.1, 0.2, 0.9, 0.82, 16, 30, '#dfe6ee', { right: '#c0c8d0' });
    P.top(0.2, 0.3, 0.6, 0.7, 30, '#9aa3ae');
    for (let i = 0; i < 4; i++) P.box(0.24 + i * 0.09, 0.42, 0.29 + i * 0.09, 0.5, 30, 34, ['#e5484d', '#ffd84d', '#5aa7ee', '#c07ae8'][i]);
    screenFl(P, 0.6, 0.86, 0.82, 22, 28, '#8fd0f5');
  },
});

defItem('centrifuge', {
  name: 'Sentrifus', cat: 'rs', w: 1, d: 1, h: 32, buyable: false,
  interact: 'lab',
  draw(P) {
    counterBase(P, 0.04, 0.96, 0.15, 0.95, 16, '#c9d1da');
    P.box(0.18, 0.28, 0.82, 0.86, 16, 24, '#eef4f6', { right: '#cfd8dc' });
    P.top(0.26, 0.36, 0.74, 0.78, 24, '#5aa7ee');
    P.top(0.32, 0.42, 0.68, 0.72, 24.5, '#8fd0f5');
    P.fl(0.24, 0.4, 0.86, 18, 21, '#2a2f3a');
  },
  anim(ctx, P, t) {
    const ang = t * 18;
    const [cx, cy] = P.pt(0.5, 0.57, 25);
    P.rect(Math.round(cx + Math.cos(ang) * 4), Math.round(cy + Math.sin(ang) * 2), 2, 1, '#ffffff');
    P.rect(Math.round(cx - Math.cos(ang) * 4), Math.round(cy - Math.sin(ang) * 2), 2, 1, '#ffffff');
  },
});

defItem('microscope', {
  name: 'Mikroskop', cat: 'rs', w: 1, d: 1, h: 38, buyable: false,
  interact: 'lab',
  draw(P) {
    counterBase(P, 0.04, 0.96, 0.15, 0.95, 16, '#c9d1da');
    P.box(0.3, 0.4, 0.7, 0.78, 16, 18, '#2a2a33');
    P.box(0.44, 0.36, 0.56, 0.48, 18, 32, '#3a3a44');
    P.box(0.38, 0.5, 0.62, 0.66, 22, 24, '#5a5a66');
    P.box(0.44, 0.44, 0.56, 0.62, 30, 34, '#eef4f6');
    P.box(0.46, 0.5, 0.54, 0.6, 26, 30, '#9aa3ae');
    P.box(0.62, 0.56, 0.8, 0.7, 18, 19, '#ffffff');
  },
});

defItem('reagent_fridge', {
  name: 'Kulkas Reagen', cat: 'rs', w: 1, d: 1, h: 56, buyable: false,
  draw(P) {
    P.box(0.08, 0.12, 0.92, 0.82, 0, 54, '#dfe6ee', { right: '#c0c8d0' });
    P.fl(0.14, 0.86, 0.82, 30, 50, '#bfe6ff');
    for (let k = 0; k < 4; k++) P.box(0.2 + k * 0.16, 0.4, 0.3 + k * 0.16, 0.5, 34, 40, ['#ffd84d', '#e5484d', '#5fcf62', '#c07ae8'][k]);
    P.fl(0.14, 0.86, 0.82, 4, 27, '#eef4f6');
    P.fl(0.78, 0.82, 0.82, 10, 22, '#7d8792');
    P.fl(0.3, 0.7, 0.82, 51, 53, '#e5484d');
  },
});

defItem('phlebo_chair', {
  name: 'Kursi Sampling Darah', cat: 'rs', w: 1, d: 1, h: 34, buyable: false,
  seat: [0.5, 0.58, 10],
  draw(P) {
    P.box(0.42, 0.42, 0.58, 0.58, 0, 8, '#7d8792');
    P.box(0.18, 0.22, 0.82, 0.86, 8, 10, '#3a5ab0', { top: '#4f6fd0' });
    P.box(0.2, 0.12, 0.8, 0.24, 10, 30, '#3a5ab0', { top: '#4f6fd0' });
    P.box(0.74, 0.3, 0.98, 0.9, 14, 16, '#4f6fd0');
    P.box(0.82, 0.4, 0.9, 0.5, 8, 14, '#9aa3ae');
  },
});

defItem('biohazard', {
  name: 'Tempat Limbah Medis', cat: 'rs', w: 1, d: 1, h: 22, buyable: false,
  draw(P) {
    P.box(0.28, 0.28, 0.72, 0.72, 0, 16, '#ffd84d', { top: '#ffe680' });
    P.box(0.24, 0.24, 0.76, 0.76, 16, 18, '#e5b81d');
    flCircle(P, 0.5, 0.72, 9, 4, '#2a2a33');
    flCircle(P, 0.5, 0.72, 9, 2, '#ffd84d');
  },
});

/* ======================= RADIOLOGI ======================= */
defItem('xray_table', {
  name: 'Meja Rontgen', cat: 'rs', w: 1, d: 2, h: 54, buyable: false,
  interact: 'rad',
  sleep: { head: [0.5, 0.5, 15], blanket: [0.16, 0.85, 0.84, 1.85, 14, 15] },
  draw(P) {
    P.box(0.3, 0.6, 0.7, 1.4, 0, 9, '#9aa3ae');
    P.box(0.08, 0.15, 0.92, 1.92, 9, 13, '#eef4f6', { top: '#ffffff' });
    P.top(0.14, 0.3, 0.86, 1.8, 13, '#dfe6ee');
    P.box(0.04, 0.0, 0.2, 0.16, 0, 50, '#c9d1da');
    P.box(0.04, 0.0, 0.96, 0.16, 46, 50, '#c9d1da');
    P.box(0.4, 0.6, 0.6, 0.8, 38, 46, '#eef4f6');
    P.box(0.32, 0.55, 0.68, 0.9, 32, 38, '#dfe6ee', { top: '#eef4f6' });
    P.fl(0.38, 0.62, 0.9, 33, 37, '#ffd84d');
    P.box(0.45, 0.16, 0.55, 0.65, 46, 48, '#9aa3ae');
  },
});

defItem('bucky', {
  name: 'Bucky Stand (Thorax)', cat: 'rs', w: 1, d: 1, h: 56, buyable: false,
  interact: 'rad',
  draw(P) {
    P.box(0.2, 0.2, 0.8, 0.6, 0, 3, '#7d8792');
    P.box(0.42, 0.25, 0.58, 0.4, 3, 54, '#c9d1da');
    P.box(0.18, 0.4, 0.82, 0.5, 18, 46, '#eef4f6', { right: '#cfd8dc' });
    P.fl(0.24, 0.76, 0.5, 21, 43, '#bfe6da');
    P.fl(0.44, 0.56, 0.5, 30, 32, '#5aa7ee');
  },
});

defItem('control_desk', {
  name: 'Konsol Radiologi', cat: 'rs', w: 2, d: 1, h: 52, buyable: false,
  interact: 'rad',
  light: { a: 1, b: 0.7, z: 26, r: 34, col: '#9fe0ff' },
  draw(P) {
    P.box(0.06, 0.2, 1.94, 0.9, 0, 16, '#9aa3ae');
    P.fl(0.12, 1.88, 0.9, 2, 14, '#b9c2cc');
    P.box(0.02, 0.16, 1.98, 0.94, 16, 18, '#eef4f6', { hl: true });
    P.box(0.2, 0.24, 0.8, 0.36, 18, 28, '#2a2f3a');
    P.fl(0.24, 0.76, 0.36, 20, 27, '#6fd0ff');
    P.box(1.1, 0.24, 1.7, 0.36, 18, 28, '#2a2f3a');
    P.fl(1.14, 1.66, 0.36, 20, 27, '#d8e8f0');
    P.box(0.5, 0.5, 1.5, 0.75, 18, 19, '#3a3a44');
    P.box(0.02, 0.06, 1.98, 0.14, 18, 50, 'rgba(160,220,200,0.5)', { top: '#9aa3ae' });
    P.box(0.02, 0.06, 1.98, 0.14, 48, 50, '#9aa3ae');
    P.fl(0.3, 0.5, 0.14, 40, 44, '#ffd84d');
  },
});

defItem('apron_rack', {
  name: 'Rak Apron Timbal', cat: 'rs', w: 1, d: 1, h: 52, buyable: false,
  draw(P) {
    P.box(0.2, 0.2, 0.8, 0.4, 0, 3, '#7d8792');
    P.box(0.46, 0.25, 0.54, 0.35, 3, 50, '#9aa3ae');
    P.box(0.15, 0.26, 0.85, 0.34, 46, 48, '#9aa3ae');
    const cols = ['#3a5ab0', '#2f8f8a', '#7a4ab0'];
    cols.forEach((c, i) => P.box(0.18 + i * 0.22, 0.34 + i * 0.04, 0.38 + i * 0.22, 0.44 + i * 0.04, 20, 46, c));
  },
});

defItem('usg', {
  name: 'Mesin USG', cat: 'rs', w: 1, d: 1, h: 50, buyable: false,
  interact: 'rad',
  light: { a: 0.5, b: 0.7, z: 40, r: 26, col: '#9fe0ff' },
  draw(P) {
    for (const [a, b] of [[0.22, 0.25], [0.78, 0.25], [0.22, 0.8], [0.78, 0.8]]) P.box(a - 0.05, b - 0.05, a + 0.05, b + 0.05, 0, 2, '#2a2a33');
    P.box(0.2, 0.25, 0.8, 0.8, 2, 26, '#eef4f6', { right: '#cfd8dc' });
    P.box(0.16, 0.3, 0.84, 0.86, 26, 28, '#dfe6ee');
    P.box(0.25, 0.25, 0.75, 0.35, 28, 46, '#2a2f3a');
    P.fl(0.29, 0.71, 0.35, 31, 44, '#101820');
    P.fl(0.38, 0.62, 0.35, 34, 40, '#7a8a9a');
    P.box(0.6, 0.6, 0.72, 0.72, 28, 31, '#5aa7ee');
  },
});

defItem('ct_scanner', {
  name: 'CT Scan', cat: 'rs', w: 2, d: 2, h: 52, buyable: false,
  interact: 'rad',
  light: { a: 1, b: 0.9, z: 26, r: 50, col: '#9fe0ff' },
  sleep: { head: [1, 1.0, 14], blanket: [0.75, 1.3, 1.25, 1.95, 13, 14] },
  draw(P) {
    P.box(0.75, 0.9, 1.25, 1.95, 0, 9, '#c9d1da');
    P.box(0.7, 0.6, 1.3, 1.98, 9, 13, '#eef4f6', { top: '#ffffff' });
    P.box(0.1, 0.25, 1.9, 0.75, 0, 46, '#eef4f6', { right: '#cfd8dc', top: '#f8fbfc' });
    flCircle(P, 1, 0.75, 22, 14, '#c9d1da');
    flCircle(P, 1, 0.75, 22, 10, '#3a4250');
    P.fl(0.25, 0.55, 0.75, 38, 41, '#5aa7ee');
    P.fl(1.45, 1.75, 0.75, 38, 41, '#5aa7ee');
    P.box(0.7, 0.6, 1.3, 0.8, 9, 13, '#eef4f6');
  },
});

/* ======================= RAWAT INAP ======================= */
defItem('ward_bed', {
  name: 'Ranjang Rawat Inap', cat: 'rs', w: 1, d: 2, h: 36, buyable: false,
  interact: 'ward',
  sleep: { head: [0.5, 0.42, 18], blanket: [0.1, 0.8, 0.9, 1.88, 16, 18] },
  draw(P) {
    for (const [a, b] of [[0.14, 0.2], [0.86, 0.2], [0.14, 1.8], [0.86, 1.8]]) P.box(a - 0.05, b - 0.05, a + 0.05, b + 0.05, 0, 9, '#9aa3ae');
    P.box(0.06, 0.1, 0.94, 1.94, 9, 12, '#c9d1da');
    P.box(0.08, 0.12, 0.92, 1.92, 12, 16, '#f4f7f8', { top: '#ffffff' });
    P.box(0.06, 0.02, 0.94, 0.12, 9, 30, '#7fb8e0', { top: '#9fd0f0' });
    P.box(0.06, 1.92, 0.94, 2.0, 9, 22, '#7fb8e0', { top: '#9fd0f0' });
    P.box(0.14, 0.16, 0.86, 0.6, 16, 20, '#ffffff', { right: '#dfe4ec' });
    P.box(0.0, 0.7, 0.06, 1.5, 12, 22, '#c9d1da');
    P.box(0.94, 0.7, 1.0, 1.5, 12, 22, '#c9d1da');
  },
});

defItem('bedside_cab', {
  name: 'Lemari Samping Ranjang', cat: 'rs', w: 1, d: 1, h: 32, buyable: false,
  draw(P) {
    P.box(0.18, 0.2, 0.82, 0.8, 0, 22, '#e8e2d6', { right: '#cfc6b6' });
    P.fl(0.24, 0.76, 0.8, 12, 19, '#f4f0e6');
    P.fl(0.24, 0.76, 0.8, 3, 10, '#f4f0e6');
    P.fl(0.44, 0.56, 0.8, 15, 16, '#9a8a7a');
    P.box(0.3, 0.35, 0.42, 0.47, 22, 28, 'rgba(200,235,255,0.9)');
    P.box(0.56, 0.4, 0.68, 0.52, 22, 26, '#e8e2d6');
    P.box(0.6, 0.44, 0.64, 0.48, 26, 30, '#5fae48');
    P.box(0.56, 0.4, 0.68, 0.52, 30, 32, '#ff8fb5');
  },
});

defItem('linen_cart', {
  name: 'Troli Linen', cat: 'rs', w: 1, d: 1, h: 34, buyable: false,
  draw(P) {
    for (const [a, b] of [[0.2, 0.25], [0.8, 0.25], [0.2, 0.8], [0.8, 0.8]]) P.box(a - 0.05, b - 0.05, a + 0.05, b + 0.05, 0, 3, '#2a2a33');
    P.box(0.15, 0.2, 0.85, 0.85, 3, 6, '#9aa3ae');
    P.box(0.15, 0.2, 0.85, 0.85, 18, 20, '#9aa3ae');
    P.box(0.15, 0.2, 0.2, 0.25, 6, 32, '#9aa3ae');
    P.box(0.8, 0.2, 0.85, 0.25, 6, 32, '#9aa3ae');
    P.box(0.22, 0.28, 0.78, 0.78, 6, 12, '#ffffff', { right: '#dfe4ec' });
    P.box(0.22, 0.28, 0.78, 0.78, 12, 16, '#bfe6da');
    P.box(0.22, 0.28, 0.78, 0.78, 20, 26, '#ffffff', { right: '#dfe4ec' });
    P.box(0.22, 0.28, 0.78, 0.78, 26, 29, '#8fd0f5');
  },
});
