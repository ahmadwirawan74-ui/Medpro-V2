
/* ===================================================================
 * 05 — FURNITUR & OBJEK (rumah, klinik, halaman) — semua prosedural
 * Orientasi default: menempel dinding kanan (b=0), menghadap kiri-bawah.
 * rot=1 = dicerminkan: menempel dinding kiri (a=0), menghadap kanan-bawah.
 * =================================================================== */

const ITEMS = {};
function defItem(id, o) {
  o.id = id;
  if (o.solid === undefined) o.solid = !o.flat;
  if (o.h === undefined) o.h = 40;
  ITEMS[id] = o;
  return o;
}

const BOOK_COLS = ['#d8443c', '#4f82d8', '#f0c050', '#5fae48', '#9a6bd0', '#e8784a', '#3fb6b0', '#f4f0e6', '#c0577a', '#2f3a66'];
const LEAF_PAL = ['#a6e07a', '#6dbb4f', '#46923d', '#2d6a33'];
const LEAF_PAL_DARK = ['#8fd06a', '#56a046', '#3a7a36', '#24552b'];

function legs4(P, a0, b0, a1, b1, z, s, col) {
  P.box(a0, b0, a0 + s, b0 + s, 0, z, col);
  P.box(a1 - s, b0, a1, b0 + s, 0, z, col);
  P.box(a0, b1 - s, a0 + s, b1, 0, z, col);
  P.box(a1 - s, b1 - s, a1, b1, 0, z, col);
}

/* ======================= KASUR ======================= */
defItem('bed_futon', {
  name: 'Kasur Tikar', cat: 'kasur', w: 1, d: 2, h: 14, price: 60, cozy: 2, comfort: 0.8,
  interact: 'sleep', desc: 'Kasur lipat sederhana. Memulihkan 80% energi saat tidur.',
  sleep: { head: [0.5, 0.36, 7], blanket: [0.1, 0.7, 0.9, 1.9, 6, 8] },
  draw(P) {
    P.box(0.04, 0.06, 0.96, 1.96, 0, 2, '#c9b48a');
    P.box(0.1, 0.1, 0.9, 1.9, 2, 6, '#f1ece2');
    P.box(0.16, 0.16, 0.84, 0.6, 6, 9, '#ffffff', { right: '#dfe4ec' });
    P.box(0.1, 0.72, 0.9, 1.9, 6, 7, '#6f90d2');
    for (let i = 0; i < 3; i++) P.top(0.1, 0.875 + i * 0.375, 0.9, 1.0 + i * 0.375, 7, '#93b2ee');
    P.top(0.1, 0.72, 0.9, 0.8125, 7, '#ffffff');
  },
});

defItem('bed_single', {
  name: 'Kasur Single', cat: 'kasur', w: 1, d: 2, h: 30, price: 240, cozy: 6, comfort: 1.0,
  interact: 'sleep', desc: 'Kasur empuk dengan sandaran kayu. Memulihkan 100% energi.',
  sleep: { head: [0.5, 0.42, 12], blanket: [0.05, 0.72, 0.95, 1.95, 11, 13] },
  draw(P) {
    const w = '#b9783f';
    P.box(0, 0, 1, 0.1875, 0, 25, '#a86a3c', { top: '#c98a52' });
    P.fl(0.125, 0.875, 0.1875, 13, 22, '#c98a52');
    P.box(0, 0.1875, 1, 2, 0, 7, w);
    P.fl(0.0625, 0.9375, 2, 2, 5, shade(w, 0.1));
    P.box(0.05, 0.2, 0.95, 1.95, 7, 11, '#f7f4ee');
    P.box(0.125, 0.25, 0.875, 0.625, 11, 14, '#ffffff', { right: '#dfe4ec' });
    P.box(0.05, 0.75, 0.95, 1.95, 11, 12, '#e06a6a');
    P.top(0.05, 0.75, 0.95, 0.875, 12, '#fbe9e9');
    for (let i = 0; i < 3; i++) P.top(0.375, 1.0625 + i * 0.3125, 0.5, 1.125 + i * 0.3125, 12, '#ffd1d1');
  },
});

defItem('bed_king', {
  name: 'Kasur King Deluxe', cat: 'kasur', w: 2, d: 2, h: 36, price: 900, cozy: 14, comfort: 1.0, deluxe: true,
  interact: 'sleep', desc: 'Kasur mewah! Energi penuh + buff "Segar" (+10% jalan & periksa) sepanjang hari.',
  sleep: { head: [0.7, 0.45, 14], blanket: [0.06, 0.8, 1.94, 1.95, 13, 15] },
  draw(P) {
    P.box(0, 0, 2, 0.1875, 0, 31, '#6b4a3a', { top: '#8a6450' });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) P.fl(0.25 + i * 0.3125, 0.3125 + i * 0.3125, 0.1875, 18 + j * 6, 20 + j * 6, '#4e3326');
    P.box(0, 0.1875, 2, 2, 0, 8, '#7a5442');
    P.box(0.05, 0.2, 1.95, 1.96, 8, 13, '#fbf8f2');
    P.box(0.1875, 0.25, 0.9375, 0.6875, 13, 17, '#ffffff', { right: '#dfe4ec' });
    P.box(1.0625, 0.25, 1.8125, 0.6875, 13, 17, '#ffffff', { right: '#dfe4ec' });
    P.box(0.05, 0.8125, 1.95, 1.96, 13, 14, '#7b5fb8');
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) P.top(0.125 + i * 0.3125, 0.875 + j * 0.25, 0.25 + i * 0.3125, 1.0 + j * 0.25, 14, '#9c84d6');
    P.box(0.05, 1.625, 1.95, 1.96, 14, 15, '#e3b04b');
  },
});

/* ======================= LEMARI ======================= */
defItem('wardrobe', {
  name: 'Lemari Pakaian', cat: 'dekor', w: 2, d: 1, h: 56, price: 180, cozy: 4,
  interact: 'wardrobe', desc: 'Ganti pakaian, aksesoris, rambut & warna kulit.',
  draw(P) {
    const c = '#d29a5a';
    P.box(0.0625, 0.125, 1.9375, 0.875, 0, 44, c, { top: '#e0b070' });
    P.box(0, 0.0625, 2, 0.9375, 44, 47, '#b97f45');
    P.fl(0.125, 0.9375, 0.875, 9, 41, shade(c, 0.08));
    P.fl(1.0625, 1.875, 0.875, 9, 41, shade(c, 0.08));
    P.fl(0.1875, 0.875, 0.875, 11, 39, shade(c, 0.14));
    P.fl(1.125, 1.8125, 0.875, 11, 39, shade(c, 0.14));
    P.fl(0.9375, 1.0625, 0.875, 2, 43, shade(c, -0.35));
    P.fl(0.125, 1.875, 0.875, 2, 7, shade(c, -0.08));
    P.fl(0.875, 1.125, 0.875, 4, 5, '#6b4a2a');
    P.fl(0.8125, 0.875, 0.875, 22, 26, '#6b4a2a');
    P.fl(1.125, 1.1875, 0.875, 22, 26, '#6b4a2a');
    P.box(1.1875, 0.3125, 1.75, 0.75, 47, 53, '#c9a173', { top: '#dcb88a' });
    P.top(1.1875, 0.5, 1.75, 0.5625, 53, '#b08a5a');
  },
});

/* ======================= DUDUK ======================= */
defItem('sofa', {
  name: 'Sofa Cokelat', cat: 'duduk', w: 2, d: 1, h: 24, price: 320, cozy: 7,
  interact: 'sit', seat: [1, 0.66, 10], desc: 'Duduk santai memulihkan energi lebih cepat.',
  draw(P) {
    const c = '#5b4438';
    P.box(0.04, 0.8, 0.12, 0.88, 0, 2, '#2e2228');
    P.box(1.88, 0.8, 1.96, 0.88, 0, 2, '#2e2228');
    P.box(0, 0.125, 2, 0.4375, 2, 19, c, { top: shade(c, 0.18) });
    P.box(0, 0.125, 0.25, 0.9375, 2, 13, shade(c, 0.06), { hl: true });
    P.box(0.25, 0.4375, 1.75, 0.9375, 2, 9, c);
    P.box(0.25, 0.4375, 1.0, 0.9375, 9, 12, shade(c, 0.12), { hl: true });
    P.box(1.0, 0.4375, 1.75, 0.9375, 9, 12, shade(c, 0.12), { hl: true });
    P.box(1.75, 0.125, 2, 0.9375, 2, 13, shade(c, 0.06), { hl: true });
    P.box(1.375, 0.4375, 1.625, 0.625, 12, 17, '#e8a0b4');
  },
});

defItem('beanbag', {
  name: 'Bean Bag Oranye', cat: 'duduk', w: 1, d: 1, h: 20, price: 90, cozy: 3,
  interact: 'sit', seat: [0.5, 0.6, 6], desc: 'Empuk dan lucu. Tempat rebahan sambil berpikir.',
  draw(P) {
    const c = '#e8873a';
    P.box(0.1875, 0.1875, 0.8125, 0.8125, 0, 6, c);
    P.box(0.125, 0.25, 0.875, 0.875, 1, 7, shade(c, 0.05));
    P.box(0.1875, 0.125, 0.8125, 0.375, 6, 15, shade(c, 0.02));
    P.box(0.25, 0.375, 0.75, 0.8125, 7, 9, shade(c, 0.12));
    P.top(0.3125, 0.4375, 0.4375, 0.5625, 9, shade(c, 0.3));
  },
});

defItem('chair_office', {
  name: 'Kursi Kantor', cat: 'duduk', w: 1, d: 1, h: 30, price: 70, cozy: 1,
  desc: 'Pasangan setia meja komputer.',
  draw(P) {
    P.box(0.1875, 0.4375, 0.8125, 0.5625, 0, 2, '#33333d');
    P.box(0.4375, 0.1875, 0.5625, 0.8125, 0, 2, '#33333d');
    P.box(0.4375, 0.4375, 0.5625, 0.5625, 2, 9, '#5a5a66');
    P.box(0.1875, 0.25, 0.8125, 0.75, 9, 12, '#3d4462', { hl: true });
    P.box(0.25, 0.6875, 0.75, 0.8125, 11, 26, '#3d4462', { top: '#566088' });
    P.fl(0.3125, 0.6875, 0.8125, 15, 23, '#4a5276');
  },
});

/* ======================= MEJA ======================= */
defItem('desk_pc', {
  name: 'Meja Komputer', cat: 'meja', w: 2, d: 1, h: 36, price: 380, cozy: 6,
  interact: 'shop', desc: 'Belanja furnitur online dari rumah!',
  draw(P) {
    const w = '#c98d50';
    P.box(0.0625, 0.1875, 0.1875, 0.875, 0, 13, shade(w, -0.12));
    P.box(1.375, 0.1875, 1.9375, 0.875, 0, 13, shade(w, -0.05));
    P.fl(1.4375, 1.875, 0.875, 7, 12, shade(w, 0.1));
    P.fl(1.4375, 1.875, 0.875, 1, 6, shade(w, 0.1));
    P.fl(1.625, 1.6875, 0.875, 9, 10, '#5a3a22');
    P.fl(1.625, 1.6875, 0.875, 3, 4, '#5a3a22');
    P.box(0, 0.125, 2, 0.9375, 13, 15, w, { hl: true });
    P.box(0.875, 0.3125, 1.0625, 0.4375, 15, 18, '#3a3a44');
    P.box(0.5, 0.25, 1.4375, 0.375, 18, 31, '#2f2d38');
    P.fl(0.5625, 1.375, 0.375, 20, 30, '#6fb8ef');
    P.fl(0.625, 1.0, 0.375, 27, 28, '#d8f2ff');
    P.fl(0.625, 1.25, 0.375, 24, 25, '#d8f2ff');
    P.fl(0.625, 1.125, 0.375, 21, 22, '#d8f2ff');
    P.box(0.5625, 0.5, 1.25, 0.75, 15, 16, '#e6e6ee');
    P.box(1.3125, 0.5625, 1.4375, 0.6875, 15, 16, '#e6e6ee');
    P.box(0.1875, 0.375, 0.3125, 0.5, 15, 20, '#ffffff');
    P.top(0.1875, 0.375, 0.3125, 0.5, 20, '#6b3f22');
    P.box(1.625, 0.3125, 1.8125, 0.5, 15, 19, '#c8693f');
    const [cx, cy] = P.pt(1.72, 0.4, 19);
    P.foliage(cx, cy - 3, 4, 3, 77, LEAF_PAL);
  },
});

defItem('coffee_table', {
  name: 'Meja Kopi', cat: 'meja', w: 1, d: 1, h: 18, price: 60, cozy: 2,
  desc: 'Meja kecil untuk secangkir kopi dan buku.',
  draw(P) {
    const w = '#a8683c';
    legs4(P, 0.1875, 0.25, 0.8125, 0.75, 6, 0.0625, shade(w, -0.2));
    P.box(0.125, 0.1875, 0.875, 0.8125, 6, 8, w, { hl: true });
    P.box(0.25, 0.3125, 0.5625, 0.5625, 8, 9, '#4f82d8');
    P.box(0.25, 0.3125, 0.5625, 0.5625, 9, 10, '#f4f0e6');
    P.box(0.625, 0.5, 0.75, 0.625, 8, 11, '#ffffff');
    P.top(0.625, 0.5, 0.75, 0.625, 11, '#6b3f22');
  },
});

defItem('dining', {
  name: 'Meja Makan', cat: 'meja', w: 2, d: 2, h: 26, price: 260, cozy: 5,
  interact: 'eat', desc: 'Sarapan bergizi: +20 energi sekali sehari.',
  draw(P) {
    const w = '#c98d50';
    legs4(P, 0.375, 0.25, 1.625, 1.0, 12, 0.125, shade(w, -0.18));
    P.box(0.25, 0.1875, 1.75, 1.0625, 12, 14, w, { hl: true });
    P.box(0.5, 0.4375, 0.875, 0.6875, 14, 17, '#e0a858', { top: '#f0c070' });
    P.box(1.1875, 0.375, 1.375, 0.5625, 14, 19, '#ffffff', { top: '#e5484d' });
    P.box(1.3125, 0.6875, 1.4375, 0.8125, 14, 17, '#5aa7ee');
    const stool = (a) => {
      legs4(P, a, 1.375, a + 0.375, 1.75, 7, 0.0625, '#8a5a35');
      P.box(a - 0.03, 1.33, a + 0.405, 1.79, 7, 9, '#d9b27a', { hl: true });
    };
    stool(0.4375);
    stool(1.1875);
  },
});

defItem('tv_set', {
  name: 'TV & Rak', cat: 'meja', w: 2, d: 1, h: 36, price: 420, cozy: 6,
  interact: 'tv', desc: 'Nyalakan TV untuk hiburan (+energi saat santai di rumah).',
  draw(P) {
    const c = '#b98250';
    P.box(0.0625, 0.3125, 1.9375, 0.875, 0, 10, c, { hl: true });
    P.fl(0.125, 0.9375, 0.875, 2, 9, shade(c, 0.1));
    P.fl(1.0625, 1.875, 0.875, 2, 9, shade(c, 0.1));
    P.fl(0.8125, 0.875, 0.875, 5, 6, '#4a2f1f');
    P.fl(1.125, 1.1875, 0.875, 5, 6, '#4a2f1f');
    P.box(0.875, 0.5, 1.125, 0.625, 10, 12, '#2a2830');
    P.box(0.3125, 0.4375, 1.6875, 0.5625, 12, 31, '#24222a');
    P.fl(0.375, 1.625, 0.5625, 14, 29, '#1d2742');
    P.fl(0.5, 0.625, 0.5625, 23, 28, '#33416a');
    P.box(1.5, 0.375, 1.8125, 0.6875, 10, 12, '#e8e8ee');
    P.box(0.1875, 0.4375, 0.3125, 0.5625, 10, 16, '#3a3440');
  },
  anim(ctx, P, t, obj) {
    if (!obj.data || !obj.data.on) return;
    const cols = ['#ff6b6b', '#ffd84d', '#5fcf62', '#5aa7ee', '#c07ae8', '#ffffff'];
    const k = Math.floor(t * 4);
    for (let i = 0; i < 5; i++) {
      const c = cols[(k + i) % cols.length];
      P.fl(0.375 + i * 0.25, 0.375 + (i + 1) * 0.25, 0.5625, 14, 29, c);
    }
    P.fl(0.375, 1.625, 0.5625, 14 + ((k * 3) % 15), 15 + ((k * 3) % 15), 'rgba(255,255,255,0.6)');
  },
  light: { a: 1, b: 0.9, z: 20, r: 40, col: '#8fb8ff', onlyWhenOn: true },
});

/* ======================= DEKORASI ======================= */
defItem('bookshelf', {
  name: 'Rak Buku', cat: 'dekor', w: 1, d: 1, h: 56, price: 200, cozy: 5,
  interact: 'read', desc: 'Membaca buku kedokteran: +15 XP sekali sehari.',
  draw(P) {
    const c = '#a65a34';
    P.box(0.0625, 0.1875, 0.9375, 0.875, 0, 50, c, { top: shade(c, 0.18) });
    const inner = '#5c2f1c';
    const rng = mulberry32(42);
    const shelves = [[3, 14], [16, 27], [29, 40], [42, 48]];
    for (const [z0, z1] of shelves) {
      P.fl(0.125, 0.875, 0.875, z0, z1, inner);
      let a = 0.125;
      while (a < 0.8) {
        const bw = rng() < 0.7 ? 0.125 : 0.0625;
        if (a + bw > 0.875) break;
        const bh = z1 - z0 - 1 - Math.floor(rng() * 4);
        const col = BOOK_COLS[Math.floor(rng() * BOOK_COLS.length)];
        if (rng() < 0.12) {
          a += 0.0625;
          continue;
        }
        P.fl(a, a + bw, 0.875, z0, z0 + bh, col);
        if (bw > 0.07) P.fl(a, a + 0.0625, 0.875, z0, z0 + bh, shade(col, 0.2));
        P.fl(a, a + bw, 0.875, z0 + bh - 2, z0 + bh - 1, shade(col, -0.3));
        a += bw;
      }
    }
    P.box(0.3125, 0.375, 0.625, 0.6875, 50, 53, '#5aa7ee');
    P.box(0.375, 0.4375, 0.5625, 0.625, 53, 55, '#ffd84d');
  },
});

defItem('plant', {
  name: 'Tanaman Hias', cat: 'dekor', w: 1, d: 1, h: 34, pad: 4, price: 50, cozy: 3,
  interact: 'water', desc: 'Siram setiap hari untuk +3 XP. Rumah jadi segar!',
  draw(P) {
    P.box(0.3125, 0.3125, 0.6875, 0.6875, 0, 9, '#c8693f', { top: '#d98a5a' });
    P.box(0.28, 0.28, 0.72, 0.72, 9, 11, '#d9784a');
    P.top(0.34, 0.34, 0.66, 0.66, 11, '#5a3b28');
    const [cx, cy] = P.pt(0.5, 0.5, 11);
    P.foliage(cx, cy - 8, 9, 7, 11, LEAF_PAL);
    P.foliage(cx - 4, cy - 14, 6, 5, 12, LEAF_PAL);
    P.foliage(cx + 4, cy - 16, 6, 5, 13, LEAF_PAL);
  },
});

defItem('monstera', {
  name: 'Monstera Besar', cat: 'dekor', w: 1, d: 1, h: 50, pad: 8, price: 140, cozy: 5,
  interact: 'water', desc: 'Tanaman tropis rimbun. Siram untuk +3 XP per hari.',
  draw(P) {
    P.box(0.25, 0.25, 0.75, 0.75, 0, 12, '#e8e4dc', { top: '#ffffff' });
    P.fl(0.25, 0.75, 0.75, 4, 6, '#d6a85a');
    P.top(0.3, 0.3, 0.7, 0.7, 12, '#5a3b28');
    const [cx, cy] = P.pt(0.5, 0.5, 12);
    P.rect(cx, cy - 24, 1, 24, '#3a7a36');
    P.leaf(cx - 2, cy - 30, 12, -0.6, 0.5, 4, '#56a046', '#2d6a33');
    P.leaf(cx + 2, cy - 32, 12, 0.6, 0.5, 4, '#6dbb4f', '#2d6a33');
    P.leaf(cx - 1, cy - 38, 14, 0.1, 0.9, 5, '#6dbb4f', '#3a7a36');
    P.leaf(cx - 4, cy - 20, 11, -0.8, 0.4, 4, '#46923d', '#24552b');
    P.leaf(cx + 4, cy - 22, 11, 0.8, 0.4, 4, '#56a046', '#24552b');
    P.rect(cx - 6, cy - 26, 1, 2, '#24552b');
    P.rect(cx + 6, cy - 27, 1, 2, '#24552b');
  },
});

defItem('cactus', {
  name: 'Kaktus Mungil', cat: 'dekor', w: 1, d: 1, h: 30, price: 40, cozy: 2,
  desc: 'Tahan banting seperti dokter jaga malam.',
  draw(P) {
    P.box(0.34, 0.34, 0.66, 0.66, 0, 7, '#d9784a', { top: '#e8946a' });
    P.top(0.38, 0.38, 0.62, 0.62, 7, '#5a3b28');
    P.box(0.4375, 0.4375, 0.5625, 0.5625, 7, 22, '#5fae48', { left: '#5fae48', right: '#3f8a3a', top: '#8fd06a' });
    P.box(0.3125, 0.46, 0.4375, 0.54, 13, 15, '#5fae48');
    P.box(0.3125, 0.46, 0.375, 0.54, 15, 19, '#5fae48');
    P.box(0.5625, 0.46, 0.6875, 0.54, 10, 12, '#4f9e40');
    P.box(0.625, 0.46, 0.6875, 0.54, 12, 16, '#4f9e40');
    P.box(0.4375, 0.4375, 0.5625, 0.5625, 22, 24, '#ff8fb5');
  },
});

defItem('lamp_floor', {
  name: 'Lampu Lantai', cat: 'dekor', w: 1, d: 1, h: 46, price: 110, cozy: 4,
  desc: 'Cahaya hangat di malam hari.',
  light: { a: 0.5, b: 0.5, z: 36, r: 64, col: '#ffcf86' },
  draw(P) {
    P.box(0.375, 0.375, 0.625, 0.625, 0, 2, '#3a3440');
    P.box(0.46875, 0.46875, 0.53125, 0.53125, 2, 31, '#8a8490');
    P.box(0.3125, 0.3125, 0.6875, 0.6875, 30, 42, '#f4e3b5', { right: '#dcc690', top: '#fff6d8' });
    P.fl(0.3125, 0.6875, 0.6875, 30, 31, '#c9a860');
  },
});

defItem('aquarium', {
  name: 'Akuarium', cat: 'dekor', w: 2, d: 1, h: 40, price: 650, cozy: 10,
  interact: 'fish', desc: 'Ikan-ikan lucu. Memandanginya memulihkan 15 energi sehari sekali.',
  light: { a: 1, b: 0.6, z: 24, r: 46, col: '#7fd6ff' },
  draw(P) {
    const st = '#4a3a3a';
    P.box(0.0625, 0.25, 1.9375, 0.875, 0, 13, st);
    P.fl(0.125, 0.9375, 0.875, 2, 11, shade(st, 0.12));
    P.fl(1.0625, 1.875, 0.875, 2, 11, shade(st, 0.12));
    P.box(0.125, 0.3125, 1.875, 0.8125, 13, 16, '#e6cf8f');
    P.box(0.3125, 0.4375, 0.5, 0.625, 16, 18, '#9a9aa8');
    P.box(1.375, 0.4, 1.625, 0.6, 16, 19, '#8a8a98');
    for (const [a, h] of [[0.25, 12], [0.375, 9], [1.25, 14], [1.5, 8], [1.75, 11]]) P.fl(a, a + 0.0625, 0.5, 16, 16 + h, '#3f9a4a');
    const water = 'rgba(110,190,235,0.42)';
    P.box(0.125, 0.3125, 1.875, 0.8125, 16, 33, water, { left: water, right: 'rgba(80,160,215,0.5)', top: 'rgba(170,225,250,0.55)' });
    P.box(0.0625, 0.25, 1.9375, 0.875, 33, 35, '#2f2b35');
    P.fl(0.25, 0.3125, 0.8125, 19, 31, 'rgba(255,255,255,0.45)');
    P.fl(0.375, 0.4375, 0.8125, 24, 31, 'rgba(255,255,255,0.3)');
  },
  anim(ctx, P, t) {
    const fish = [
      { c: '#ff8a3d', z: 27, sp: 0.35, ph: 0 },
      { c: '#ffd84d', z: 22, sp: 0.5, ph: 2 },
      { c: '#ff6fa8', z: 30, sp: 0.28, ph: 4 },
    ];
    for (const f of fish) {
      const u = (Math.sin(t * f.sp + f.ph) + 1) / 2;
      const a = 0.3 + u * 1.4;
      const dir = Math.cos(t * f.sp + f.ph) > 0 ? 1 : -1;
      const [x, y] = P.pt(a, 0.6, f.z + Math.round(Math.sin(t * 2 + f.ph)));
      const xx = Math.round(x);
      const yy = Math.round(y);
      P.rect(xx - 1, yy, 3, 2, f.c);
      P.rect(dir > 0 ? xx - 2 : xx + 2, yy, 1, 2, shade(f.c, -0.3));
      P.rect(dir > 0 ? xx + 1 : xx - 1, yy, 1, 1, '#1a1a22');
    }
    const bt = (t * 0.8) % 1;
    const [bx, by] = P.pt(0.4, 0.55, 17 + bt * 15);
    P.rect(Math.round(bx), Math.round(by), 1, 1, 'rgba(255,255,255,0.8)');
    const bt2 = (t * 0.6 + 0.5) % 1;
    const [bx2, by2] = P.pt(1.45, 0.55, 18 + bt2 * 14);
    P.rect(Math.round(bx2), Math.round(by2), 1, 1, 'rgba(255,255,255,0.8)');
  },
});

defItem('fridge', {
  name: 'Kulkas', cat: 'dapur', w: 1, d: 1, h: 50, price: 280, cozy: 3,
  interact: 'snack', desc: 'Camilan sehat: +12 energi (maks. 3x sehari).',
  draw(P) {
    const c = '#eef1f4';
    P.box(0.125, 0.1875, 0.875, 0.875, 0, 42, c, { right: '#c9d0d8', top: '#ffffff' });
    P.fl(0.125, 0.875, 0.875, 28, 29, '#aab3be');
    P.fl(0.75, 0.8125, 0.875, 31, 38, '#8a93a0');
    P.fl(0.75, 0.8125, 0.875, 16, 26, '#8a93a0');
    P.fl(0.25, 0.3125, 0.875, 33, 35, '#e5484d');
    P.fl(0.375, 0.4375, 0.875, 20, 22, '#5aa7ee');
    P.fl(0.25, 0.5, 0.875, 9, 15, '#fff6a8');
    P.fl(0.3125, 0.4375, 0.875, 12, 13, '#c9a860');
    P.box(0.25, 0.375, 0.625, 0.6875, 42, 47, '#e8c27a', { top: '#f4d89a' });
  },
});

defItem('kitchen', {
  name: 'Dapur Mini', cat: 'dapur', w: 2, d: 1, h: 30, price: 450, cozy: 5,
  interact: 'cook', desc: 'Masak makanan rumahan: +30 energi sekali sehari.',
  draw(P) {
    const c = '#c9925a';
    P.box(0, 0.125, 2, 0.875, 0, 13, c);
    P.fl(0.0625, 0.9375, 0.875, 2, 11, shade(c, 0.1));
    P.fl(0.4375, 0.5, 0.875, 6, 8, '#5a3a22');
    P.box(0, 0.0625, 2, 0.9375, 13, 15, '#d8d6cf', { hl: true });
    P.top(0.1875, 0.25, 0.8125, 0.75, 15, '#8d96a2');
    P.top(0.25, 0.3125, 0.75, 0.6875, 15, '#6f7884');
    P.box(0.4375, 0.125, 0.5625, 0.25, 15, 23, '#b8c0ca');
    P.box(0.4375, 0.25, 0.5625, 0.4375, 21, 23, '#b8c0ca');
    P.box(1.125, 0.1875, 1.875, 0.8125, 15, 16, '#34303a');
    for (const [a, b] of [[1.25, 0.3125], [1.5625, 0.3125], [1.25, 0.5625], [1.5625, 0.5625]]) P.top(a, b, a + 0.1875, b + 0.1875, 16, '#5a5662');
    P.fl(1.125, 1.875, 0.875, 2, 12, '#3f3b45');
    P.fl(1.25, 1.75, 0.875, 4, 9, '#1d1b22');
    P.fl(1.25, 1.75, 0.875, 10, 11, '#8a8690');
    P.box(1.5, 0.5, 1.8125, 0.8125, 16, 20, '#c0c8d0', { top: '#dfe6ee' });
    P.box(1.625, 0.4, 1.6875, 0.5, 19, 20, '#2a2830');
  },
});

defItem('bathtub', {
  name: 'Bak Mandi', cat: 'dapur', w: 2, d: 1, h: 24, price: 520, cozy: 6,
  interact: 'bath', desc: 'Mandi air hangat: +20 energi & buff "Segar" (sekali sehari).',
  draw(P) {
    legs4(P, 0.125, 0.25, 1.875, 0.8125, 3, 0.125, '#c9a24a');
    P.box(0.0625, 0.1875, 1.9375, 0.875, 3, 16, '#f4f4f0', { right: '#d6dbe0', top: '#ffffff' });
    P.top(0.1875, 0.3125, 1.8125, 0.75, 16, '#bfe6f5');
    P.top(0.25, 0.375, 1.75, 0.6875, 16, '#9fd6ee');
    P.top(0.5, 0.4375, 0.625, 0.5, 16, '#ffffff');
    P.top(1.2, 0.55, 1.3, 0.62, 16, '#ffffff');
    P.box(0.125, 0.25, 0.25, 0.375, 16, 22, '#b8c0ca');
    P.box(1.5, 0.4, 1.75, 0.65, 16, 18, '#ffd84d');
    P.box(1.5625, 0.5, 1.6875, 0.55, 18, 19, '#ff8a3d');
  },
});

/* ======================= KARPET (datar) ======================= */
defItem('rug_blue', {
  name: 'Karpet Biru', cat: 'karpet', w: 2, d: 2, h: 4, flat: true, price: 90, cozy: 3,
  desc: 'Karpet biru lembut seperti di kafe favoritmu.',
  draw(P) {
    P.box(0.125, 0.125, 1.875, 1.875, 0, 1, '#45578d', { top: '#4f64a0' });
    P.top(0.25, 0.25, 1.75, 1.75, 1, '#5b72b2');
    P.top(0.3125, 0.3125, 1.6875, 1.6875, 1, '#4f64a0');
  },
});

defItem('rug_batik', {
  name: 'Karpet Batik', cat: 'karpet', w: 3, d: 2, h: 4, flat: true, price: 240, cozy: 6,
  desc: 'Motif kawung klasik Nusantara.',
  draw(P) {
    P.box(0.125, 0.125, 2.875, 1.875, 0, 1, '#7a3f22', { top: '#8a4b2a' });
    P.top(0.25, 0.25, 2.75, 1.75, 1, '#ecd3a0');
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 4; j++) {
        const a = 0.5 + i * 0.4;
        const b = 0.4375 + j * 0.375;
        const c = (i + j) % 2 ? '#8a4b2a' : '#5e3018';
        P.top(a - 0.1875, b - 0.0625, a - 0.0625, b + 0.0625, 1, c);
        P.top(a + 0.0625, b - 0.0625, a + 0.1875, b + 0.0625, 1, c);
        P.top(a - 0.0625, b - 0.1875, a + 0.0625, b - 0.0625, 1, c);
        P.top(a - 0.0625, b + 0.0625, a + 0.0625, b + 0.1875, 1, c);
      }
    }
  },
});

defItem('rug_pink', {
  name: 'Karpet Bulu Pink', cat: 'karpet', w: 2, d: 2, h: 4, flat: true, price: 150, cozy: 4,
  desc: 'Super lembut, bikin betah di rumah.',
  draw(P) {
    P.box(0.125, 0.125, 1.875, 1.875, 0, 1, '#e88fa8', { top: '#f6b6c8' });
    const rng = mulberry32(5);
    for (let i = 0; i < 26; i++) {
      const a = 0.25 + rng() * 1.5;
      const b = 0.25 + rng() * 1.5;
      P.top(a, b, a + 0.0625, b + 0.0625, 1, rng() < 0.5 ? '#ffd3df' : '#e899b0');
    }
  },
});

/* ======================= OBJEK KLINIK ======================= */
defItem('exam_bed', {
  name: 'Ranjang Periksa', cat: 'klinik', w: 1, d: 2, h: 26, buyable: false,
  sleep: { head: [0.5, 0.38, 14], blanket: [0.12, 0.72, 0.88, 1.85, 13, 16] },
  draw(P) {
    legs4(P, 0.125, 0.1875, 0.875, 1.875, 5, 0.0625, '#7d8792');
    P.box(0.0625, 0.0625, 0.9375, 1.9375, 5, 9, '#c9d1da');
    P.box(0.09, 0.09, 0.91, 1.91, 9, 13, '#bfe6da');
    P.top(0.09, 0.625, 0.91, 1.91, 13, '#ffffff');
    P.box(0.15, 0.15, 0.85, 0.5625, 13, 16, '#ffffff', { right: '#dfe4ec' });
    P.box(0, 0, 1, 0.0625, 5, 20, '#aeb8c4', { top: '#d6dde6' });
    P.box(0.875, 0.6875, 0.9375, 1.6875, 13, 17, '#aeb8c4');
  },
});

defItem('monitor_cart', {
  name: 'Monitor Jantung', cat: 'klinik', w: 1, d: 1, h: 36, buyable: false,
  draw(P) {
    P.box(0.25, 0.25, 0.75, 0.75, 0, 2, '#6f7884');
    P.box(0.46875, 0.46875, 0.53125, 0.53125, 2, 6, '#9aa3ae');
    P.box(0.1875, 0.25, 0.8125, 0.8125, 6, 16, '#dfe6ee', { hl: true });
    P.fl(0.25, 0.75, 0.8125, 9, 13, '#c9d1da');
    P.box(0.25, 0.375, 0.75, 0.5, 16, 31, '#3a4250', { top: '#4a5262' });
    P.fl(0.3125, 0.6875, 0.5, 18, 29, '#0f2a24');
  },
  anim(ctx, P, t) {
    const n = 6;
    const k = Math.floor(t * 8) % 12;
    for (let i = 0; i < n; i++) {
      const a = 0.3125 + i * 0.0625;
      let z = 23;
      if (i === k % n) z = 26;
      if (i === (k + 1) % n) z = 20;
      P.fl(a, a + 0.0625, 0.5, z, z + 1, '#5ff28a');
    }
  },
});

defItem('pharmacy', {
  name: 'Meja Racik / Apotek', cat: 'klinik', w: 3, d: 1, h: 34, buyable: false,
  interact: 'pharmacy',
  draw(P) {
    P.box(0.0625, 0.1875, 2.9375, 0.875, 0, 14, '#7fc6b6');
    P.fl(0.125, 2.875, 0.875, 2, 12, '#9fdccd');
    P.fl(1.4375, 1.5625, 0.875, 3, 12, '#e5484d');
    P.fl(1.25, 1.75, 0.875, 6, 9, '#e5484d');
    P.box(0, 0.125, 3, 0.9375, 14, 16, '#f4f7f8', { hl: true });
    P.box(0.3125, 0.375, 0.6875, 0.75, 16, 20, '#9aa0aa', { top: '#b9bec6' });
    P.top(0.375, 0.4375, 0.625, 0.6875, 20, '#5a5f68');
    P.box(0.5, 0.5, 0.5625, 0.5625, 20, 27, '#c8b090');
    const bottles = [[0.9375, '#e5484d', 7], [1.1875, '#5fcf62', 6], [2.0, '#5aa7ee', 8], [2.25, '#ffd84d', 5], [2.5, '#a77fe0', 7]];
    for (const [a, col, hgt] of bottles) {
      P.box(a, 0.375, a + 0.125, 0.5, 16, 16 + hgt, col);
      P.box(a + 0.03, 0.4, a + 0.095, 0.475, 16 + hgt, 18 + hgt, '#ffffff');
    }
    P.box(1.375, 0.5, 1.75, 0.75, 16, 17, '#ffffff');
    P.top(1.4375, 0.5625, 1.6875, 0.6875, 17, '#e5484d');
  },
});

defItem('reception', {
  name: 'Meja Resepsionis', cat: 'klinik', w: 2, d: 1, h: 32, buyable: false,
  interact: 'reception',
  draw(P) {
    P.box(0.0625, 0.25, 1.9375, 0.875, 0, 15, '#6fa8c0');
    P.fl(0.125, 1.875, 0.875, 2, 13, '#86bcd2');
    P.fl(0.9375, 1.0625, 0.875, 4, 12, '#ffffff');
    P.fl(0.8125, 1.1875, 0.875, 7, 9, '#ffffff');
    P.box(0, 0.1875, 2, 0.9375, 15, 17, '#f4f7f8', { hl: true });
    P.box(1.25, 0.25, 1.75, 0.375, 17, 27, '#3a3a44', { top: '#4a4a56' });
    P.box(1.4375, 0.375, 1.5625, 0.4375, 17, 19, '#3a3a44');
    P.box(0.3125, 0.5, 0.4375, 0.625, 17, 18, '#6b4a2a');
    P.box(0.34, 0.53, 0.41, 0.6, 18, 20, '#e2ab27');
    P.box(0.625, 0.5, 0.875, 0.75, 17, 18, '#ffffff');
  },
});

defItem('chair_wait', {
  name: 'Kursi Tunggu', cat: 'klinik', w: 1, d: 1, h: 24, buyable: false,
  seat: [0.5, 0.6, 8],
  draw(P) {
    const c = '#4f8fd6';
    legs4(P, 0.1875, 0.25, 0.8125, 0.8125, 6, 0.0625, '#8a939e');
    P.box(0.125, 0.125, 0.875, 0.25, 6, 20, c, { top: shade(c, 0.2) });
    P.box(0.125, 0.25, 0.875, 0.875, 6, 8, c, { hl: true });
  },
});

defItem('vending', {
  name: 'Mesin Minuman', cat: 'klinik', w: 1, d: 1, h: 50, buyable: false,
  interact: 'vending',
  light: { a: 0.5, b: 1.1, z: 24, r: 48, col: '#ff9a7a' },
  draw(P) {
    const c = '#d8443c';
    P.box(0.0625, 0.1875, 0.9375, 0.9375, 0, 44, c, { top: shade(c, 0.18) });
    P.fl(0.125, 0.625, 0.9375, 12, 40, '#1f2a3a');
    const cans = ['#5aa7ee', '#ffd84d', '#5fcf62', '#ff8fb5'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) P.fl(0.1875 + k * 0.1125, 0.1875 + k * 0.1125 + 0.0625, 0.9375, 14 + r * 7, 18 + r * 7, cans[(r + k) % 4]);
    P.fl(0.6875, 0.875, 0.9375, 26, 40, '#f4f4f4');
    for (let i = 0; i < 4; i++) P.fl(0.75, 0.8125, 0.9375, 28 + i * 3, 29 + i * 3, '#e5484d');
    P.fl(0.6875, 0.875, 0.9375, 18, 22, '#2a2a33');
    P.fl(0.125, 0.875, 0.9375, 3, 9, '#2a2a33');
    P.fl(0.125, 0.875, 0.9375, 41, 43, '#ffffff');
  },
});

defItem('xray', {
  name: 'Mesin X-Ray', cat: 'klinik', w: 2, d: 1, h: 50, buyable: false,
  interact: 'xray',
  light: { a: 0.6, b: 0.9, z: 26, r: 44, col: '#9fd8ff' },
  draw(P) {
    P.box(0.0625, 0.25, 1.9375, 0.875, 0, 3, '#9aa3ae');
    P.box(0.125, 0.375, 1.125, 0.5625, 3, 44, '#e9eef2', { right: '#c4ccd4' });
    P.fl(0.1875, 1.0625, 0.5625, 9, 41, '#a8dcff');
    const s = '#f4fbff';
    P.fl(0.5, 0.75, 0.5625, 33, 39, s);
    P.fl(0.5625, 0.6875, 0.5625, 34, 36, '#a8dcff');
    P.fl(0.5625, 0.6875, 0.5625, 14, 33, s);
    for (let i = 0; i < 4; i++) P.fl(0.375, 0.875, 0.5625, 29 - i * 3, 30 - i * 3, s);
    P.fl(0.4375, 0.8125, 0.5625, 13, 16, s);
    P.fl(0.25, 0.3125, 0.5625, 16, 30, s);
    P.fl(0.9375, 1.0, 0.5625, 16, 30, s);
    P.box(1.25, 0.375, 1.875, 0.8125, 3, 20, '#c9d1da', { hl: true });
    P.top(1.3125, 0.4375, 1.8125, 0.75, 20, '#3a4250');
    P.top(1.375, 0.5, 1.5, 0.5625, 20, '#5fcf62');
    P.top(1.5625, 0.5, 1.6875, 0.5625, 20, '#e5484d');
    P.box(1.5, 0.375, 1.5625, 0.4375, 20, 36, '#9aa3ae');
    P.box(1.375, 0.3125, 1.75, 0.625, 36, 42, '#dfe6ee');
  },
});

defItem('water_disp', {
  name: 'Dispenser Air', cat: 'klinik', w: 1, d: 1, h: 46, buyable: false,
  draw(P) {
    P.box(0.25, 0.25, 0.75, 0.75, 0, 26, '#f4f7f8', { right: '#d0d8e0' });
    P.fl(0.3125, 0.6875, 0.75, 14, 20, '#c9d1da');
    P.fl(0.375, 0.4375, 0.75, 18, 20, '#5aa7ee');
    P.fl(0.5625, 0.625, 0.75, 18, 20, '#e5484d');
    P.box(0.3125, 0.3125, 0.6875, 0.6875, 26, 40, 'rgba(120,190,240,0.75)', { right: 'rgba(90,160,220,0.8)', top: 'rgba(180,225,250,0.9)' });
    P.box(0.4375, 0.4375, 0.5625, 0.5625, 40, 42, '#4f82d8');
  },
});

/* ======================= OBJEK HALAMAN ======================= */
defItem('tree', {
  name: 'Pohon', cat: 'halaman', w: 1, d: 1, h: 78, pad: 20, buyable: false,
  draw(P) {
    P.box(0.375, 0.375, 0.625, 0.625, 0, 22, '#7a4b2c', { top: '#8a5a38' });
    P.box(0.3125, 0.4375, 0.375, 0.5625, 0, 4, '#6a3f24');
    P.box(0.625, 0.4375, 0.6875, 0.5625, 0, 4, '#6a3f24');
    const [cx, cy] = P.pt(0.5, 0.5, 22);
    P.foliage(cx, cy - 30, 16, 12, 3, LEAF_PAL_DARK);
    P.foliage(cx - 13, cy - 14, 12, 10, 4, LEAF_PAL_DARK);
    P.foliage(cx + 13, cy - 16, 12, 10, 5, LEAF_PAL);
    P.foliage(cx, cy - 8, 16, 10, 6, LEAF_PAL);
    P.foliage(cx + 2, cy - 21, 13, 10, 7, LEAF_PAL);
    P.rect(cx - 6, cy - 18, 2, 2, '#e5484d');
    P.rect(cx + 7, cy - 9, 2, 2, '#e5484d');
    P.rect(cx - 2, cy - 30, 2, 2, '#e5484d');
  },
});

defItem('bush', {
  name: 'Semak', cat: 'halaman', w: 1, d: 1, h: 24, pad: 4, buyable: false,
  draw(P) {
    const [cx, cy] = P.pt(0.5, 0.5, 0);
    P.foliage(cx, cy - 7, 12, 8, 21, LEAF_PAL);
    P.rect(cx - 5, cy - 9, 1, 1, '#ff8fb5');
    P.rect(cx + 3, cy - 12, 1, 1, '#ffffff');
    P.rect(cx + 6, cy - 6, 1, 1, '#ff8fb5');
    P.rect(cx - 1, cy - 4, 1, 1, '#ffd84d');
  },
});

defItem('flowerbed', {
  name: 'Petak Bunga', cat: 'halaman', w: 2, d: 1, h: 16, buyable: false,
  draw(P) {
    P.box(0.0625, 0.125, 1.9375, 0.875, 0, 4, '#8a5a35', { top: '#6b4a32' });
    P.top(0.125, 0.1875, 1.875, 0.8125, 4, '#5a3b28');
    const cols = ['#ff8fb5', '#ffd84d', '#ffffff', '#e5484d', '#a77fe0'];
    const rng = mulberry32(9);
    for (let i = 0; i < 12; i++) {
      const a = 0.25 + (i % 6) * 0.28 + rng() * 0.05;
      const b = 0.35 + Math.floor(i / 6) * 0.3;
      const [x, y] = P.pt(a, b, 4);
      const xx = Math.round(x);
      const yy = Math.round(y);
      P.rect(xx, yy - 4, 1, 4, '#3f8a3a');
      P.rect(xx - 1, yy - 3, 1, 1, '#5fae48');
      const c = cols[Math.floor(rng() * cols.length)];
      P.rect(xx - 1, yy - 6, 3, 1, c);
      P.rect(xx, yy - 7, 1, 3, c);
      P.rect(xx, yy - 6, 1, 1, '#ffe07a');
    }
  },
});

defItem('bench', {
  name: 'Bangku Taman', cat: 'halaman', w: 2, d: 1, h: 26, buyable: false,
  interact: 'bench', seat: [1, 0.6, 8],
  draw(P) {
    const iron = '#3a3a44';
    P.box(0.125, 0.3125, 0.1875, 0.875, 0, 8, iron);
    P.box(1.8125, 0.3125, 1.875, 0.875, 0, 8, iron);
    P.box(0.125, 0.25, 0.1875, 0.3125, 0, 20, iron);
    P.box(1.8125, 0.25, 1.875, 0.3125, 0, 20, iron);
    for (let i = 0; i < 3; i++) P.box(0.0625, 0.25, 1.9375, 0.3125, 11 + i * 3, 13 + i * 3, '#c98d50');
    for (let i = 0; i < 3; i++) P.box(0.0625, 0.375 + i * 0.1875, 1.9375, 0.5 + i * 0.1875, 7, 8, '#d9a066');
  },
});

defItem('lamppost', {
  name: 'Lampu Taman', cat: 'halaman', w: 1, d: 1, h: 64, buyable: false,
  light: { a: 0.5, b: 0.5, z: 52, r: 78, col: '#ffd890' },
  draw(P) {
    P.box(0.3125, 0.3125, 0.6875, 0.6875, 0, 4, '#2f3a40');
    P.box(0.4375, 0.4375, 0.5625, 0.5625, 4, 48, '#36434a');
    P.box(0.3125, 0.3125, 0.6875, 0.6875, 48, 50, '#2f3a40');
    P.box(0.34375, 0.34375, 0.65625, 0.65625, 50, 57, '#ffe9a8', { right: '#f0c860', top: '#fff6d0' });
    P.box(0.28, 0.28, 0.72, 0.72, 57, 59, '#2f3a40');
    P.box(0.4375, 0.4375, 0.5625, 0.5625, 59, 61, '#2f3a40');
  },
});

defItem('mailbox', {
  name: 'Kotak Surat', cat: 'halaman', w: 1, d: 1, h: 30, buyable: false,
  interact: 'mail',
  draw(P, v) {
    P.box(0.4375, 0.4375, 0.5625, 0.5625, 0, 14, '#8a5a35');
    P.box(0.25, 0.3125, 0.75, 0.6875, 14, 21, '#d8443c', { top: '#e8645a' });
    P.box(0.3125, 0.3125, 0.6875, 0.6875, 21, 23, '#d8443c', { top: '#ef7a70' });
    P.fl(0.3125, 0.6875, 0.6875, 16, 19, '#a8282c');
    if (v === 'mail') {
      P.box(0.75, 0.4375, 0.8125, 0.5, 18, 28, '#3a3a44');
      P.box(0.75, 0.4375, 0.8125, 0.6875, 24, 28, '#ffd84d');
    } else {
      P.box(0.75, 0.4375, 0.8125, 0.5, 18, 22, '#3a3a44');
    }
  },
});

/** Kunci sprite + render (dengan varian). */
function getItemSprite(type, flip, variant) {
  const def = ITEMS[type];
  const key = 'I|' + type + '|' + (flip ? 1 : 0) + '|' + (variant || '');
  return buildIsoSprite(key, def.w, def.d, def.h, def.pad || 0, (P) => def.draw(P, variant), flip, def.outlineCol);
}

/** Ikon pratinjau (kanvas kecil, dipotong ke isi) untuk katalog & tas. */
function itemPreviewCanvas(type, maxW, maxH) {
  const s = getItemSprite(type, false, '');
  if (!s.bounds) {
    if (!s.mask) s.mask = alphaMask(s.canvas);
    let x0 = s.w;
    let y0 = s.h;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < s.h; y++) {
      for (let x = 0; x < s.w; x++) {
        if (!s.mask[y * s.w + x]) continue;
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
    s.bounds = x1 >= x0 ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : [0, 0, s.w, s.h];
  }
  const [bx, by, bw, bh] = s.bounds;
  const c = document.createElement('canvas');
  c.width = bw;
  c.height = bh;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.canvas, bx, by, bw, bh, 0, 0, bw, bh);
  let scale = Math.min(maxW / bw, maxH / bh);
  if (scale >= 2) scale = Math.floor(scale);
  else if (scale >= 1) scale = scale >= 1.5 ? 1.5 : 1;
  c.className = 'pcl-preview';
  c.style.width = Math.round(bw * scale) + 'px';
  c.style.height = Math.round(bh * scale) + 'px';
  return c;
}
