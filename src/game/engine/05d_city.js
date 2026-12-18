
/* ===================================================================
 * 05d — KOTA SENTOSA (Pixel Clinic 4): gedung, perabot jalan, kendaraan,
 *       perabot interior toko/apotek/warung/sekolah/balai/RSUD.
 * Semua prosedural & orisinal (nama toko/merek fiktif).
 * Gedung digambar dengan sisi depan (b = d, menghadap kiri-bawah) dan
 * sisi samping (a = w, menghadap kanan-bawah) yang terlihat.
 * =================================================================== */

/** Pelukis fasad gedung: muka depan (F, bidang b=d) & samping (S, bidang a=w). */
function facade(P, w, d) {
  const F = (s0, s1, z0, z1, c) => P.fl(s0, s1, d, z0, z1, c);
  const S = (s0, s1, z0, z1, c) => P.fr(s0, s1, w, z0, z1, c);
  const on = (face) => (face === 'S' ? S : F);
  const night = (ph) => ph === 'malam';
  return {
    F, S, on,
    /** Jendela kaca: siang memantul langit, malam menyala (kecuali sebagian). */
    win(face, s0, s1, z0, z1, ph, o) {
      o = o || {};
      const R = on(face);
      const fr = o.frame || '#f4f1ea';
      R(s0 - 0.0625, s1 + 0.0625, z0 - 1, z1 + 1, shade(fr, -0.22));
      R(s0, s1, z0, z1, fr);
      const lit = night(ph) && mulberry32(Math.floor(s0 * 97 + z0 * 13 + (o.seed || 0)))() < (o.litP == null ? 0.72 : o.litP);
      const g0 = lit ? '#ffe6a3' : night(ph) ? '#22304a' : o.glass || '#9fd2e8';
      const g1 = lit ? '#ffcf6b' : night(ph) ? '#1a2438' : shade(o.glass || '#9fd2e8', -0.12);
      const gs0 = s0 + 0.0625;
      const gs1 = s1 - 0.0625;
      R(gs0, gs1, z0 + 1, z1 - 1, g1);
      R(gs0, gs1, Math.round((z0 + z1) / 2), z1 - 1, g0);
      if (!night(ph)) R(gs0, gs0 + 0.0625, z0 + 3, z1 - 2, 'rgba(255,255,255,0.55)');
      if (o.mullion !== false && s1 - s0 > 0.6) {
        const m = Math.round(((s0 + s1) / 2) * 16) / 16;
        R(m - 0.03125, m + 0.03125, z0 + 1, z1 - 1, fr);
      }
      if (o.sill) R(s0 - 0.0625, s1 + 0.0625, z0 - 2, z0, o.sill);
      if (o.flowers) for (let s = s0; s < s1 - 0.05; s += 0.125) R(s, s + 0.0625, z0, z0 + 2, ['#ff8fb5', '#ffd84d', '#e5484d', '#ffffff'][Math.floor(s * 8) % 4]);
      return lit;
    },
    /** Pintu (kaca/kayu/rolling). Mengembalikan titik tengah ambang. */
    door(face, s0, s1, h, kind, ph) {
      const R = on(face);
      if (kind === 'kaca') {
        R(s0 - 0.0625, s1 + 0.0625, 0, h + 2, '#7d8b94');
        const m = (s0 + s1) / 2;
        const lit = night(ph);
        R(s0, m - 0.03125, 1, h, lit ? '#ffe2a0' : '#9fd2e8');
        R(m + 0.03125, s1, 1, h, lit ? '#ffe2a0' : '#9fd2e8');
        R(s0 + 0.125, s0 + 0.1875, 8, h - 4, 'rgba(255,255,255,0.55)');
        R(m + 0.1, m + 0.1625, 8, h - 4, 'rgba(255,255,255,0.55)');
      } else if (kind === 'rolling') {
        R(s0, s1, 0, h, '#8f989f');
        for (let z = 2; z < h; z += 3) R(s0, s1, z, z + 1, '#6f777e');
        R(s0, s1, 0, 14, night(ph) ? '#ffe2a0' : '#3a4048');
      } else {
        R(s0 - 0.0625, s1 + 0.0625, 0, h + 2, '#f4f1ea');
        R(s0, s1, 0, h, kind === 'hijau' ? '#3f8a5a' : kind === 'biru' ? '#3f6aa8' : '#8a4a2a');
        R(s0 + 0.125, s1 - 0.125, h * 0.55, h - 3, kind === 'hijau' ? '#5fae7a' : kind === 'biru' ? '#6f95cf' : '#a65a34');
        R(s0 + 0.125, s1 - 0.125, 4, h * 0.45, kind === 'hijau' ? '#5fae7a' : kind === 'biru' ? '#6f95cf' : '#a65a34');
        R(s1 - 0.1875, s1 - 0.125, h * 0.45, h * 0.45 + 2, '#ffd84d');
      }
    },
    /** Papan nama dengan teks pixel di muka depan (center s, tepi atas z). */
    sign(face, text, sc, zTop, bg, fg, pad) {
      const tw = (pixelTextWidth(text) + (pad || 6)) / 16;
      const R = on(face);
      R(sc - tw / 2 - 0.0625, sc + tw / 2 + 0.0625, zTop - 10, zTop + 1, shade(bg, -0.3));
      R(sc - tw / 2, sc + tw / 2, zTop - 9, zTop, bg);
      if (face === 'S') P.wallText(text, w, sc + tw / 2 - (pad || 6) / 32, zTop - 1, 'R', fg || '#ffffff');
      else P.wallText(text, sc - tw / 2 + (pad || 6) / 32, d, zTop - 1, 'L', fg || '#ffffff');
    },
    /** Atap datar dengan tembok pembatas (parapet). */
    roofFlat(h, col, edge) {
      P.top(0, 0, w, d, h, col);
      P.box(0, 0, w, 0.1875, h, h + 4, edge);
      P.box(0, 0, 0.1875, d, h, h + 4, edge);
      P.box(w - 0.1875, 0, w, d, h, h + 4, edge);
      P.box(0, d - 0.1875, w, d, h, h + 4, edge);
    },
    /** Atap pelana (bubungan sejajar sumbu a), dengan tritisan & ujung segitiga. */
    roofGable(h, rh, col, colD, eave, endCol) {
      const e = eave || 0.3;
      const b0 = -e;
      const b1 = d + e;
      const mid = d / 2;
      const zAt = (b) => (b <= mid ? h + (rh * (b - b0)) / (mid - b0) : h + (rh * (b1 - b)) / (b1 - mid));
      // segitiga ujung (sisi a = w)
      for (let b = 0; b < d; b += 0.0625) P.fr(b, b + 0.0625, w, h, Math.round(zAt(b + 0.03)), endCol || colD);
      for (let b = b0; b < b1 - 0.001; b += 0.0625) {
        const z = Math.round(zAt(b + 0.03125));
        const front = b >= mid;
        const stripe = Math.floor((b - b0) * 4) % 2 === 0;
        P.top(-e, b, w + e, b + 0.0625, z, front ? (stripe ? col : shade(col, -0.06)) : stripe ? colD : shade(colD, -0.06));
      }
      // lis tepi tritisan
      P.fl(-e, w + e, b1, h - 3, h, shade(col, -0.32));
      P.fr(mid, b1, w + e, h - 3, h, shade(col, -0.4));
      P.top(-e, mid - 0.0625, w + e, mid + 0.0625, h + rh + 1, shade(col, 0.2));
    },
    /** Tenda kain bergaris di atas pintu/toko (menjorok ke depan). */
    awning(s0, s1, z, depth, c1, c2) {
      const n = Math.max(2, Math.round(depth * 16));
      for (let i = 0; i < n; i++) {
        const b = d + (depth * i) / n;
        const zz = Math.round(z - (i * 7) / n);
        for (let s = s0; s < s1 - 0.001; s += 0.25) P.top(s, b, Math.min(s1, s + 0.25), b + depth / n + 0.01, zz, Math.floor(s * 4) % 2 ? c2 : c1);
      }
      for (let s = s0; s < s1 - 0.001; s += 0.25) P.fl(s, Math.min(s1, s + 0.25), d + depth, z - 10, z - 7, Math.floor(s * 4) % 2 ? shade(c2, -0.15) : shade(c1, -0.15));
    },
    /** Pita warna di seluruh muka (lis, plint). */
    band(z0, z1, c, cS) {
      F(0, w, z0, z1, c);
      S(0, d, z0, z1, cS || shade(c, -0.15));
    },
  };
}

/** Dinding dasar gedung (dua muka terlihat). */
function bldWalls(P, w, d, h, wall, wallS) {
  P.fr(0, d, w, 0, h, wallS || shade(wall, -0.16));
  P.fl(0, w, d, 0, h, wall);
}

function varPhase(v) {
  const m = /@(\w+)$/.exec(v || '');
  return m ? m[1] : 'siang';
}
function baseVar(v) {
  return String(v || '').replace(/@\w+$/, '');
}

/* ======================= GEDUNG ======================= */
defItem('b_klinik', {
  name: 'Klinik Dokter (milikmu)', cat: 'kota', w: 12, d: 8, h: 92, pad: 18, buyable: false, phased: true, building: true,
  desc: 'Tempat praktikmu. Papan namanya berubah saat fasilitas naik tingkat.',
  lights: [{ a: 6, b: 8.4, z: 40, r: 110, col: '#fff1c8' }, { a: 12.3, b: 5, z: 40, r: 70, col: '#ffd0c8' }],
  draw(P, v) {
    const ph = varPhase(v);
    const tier = parseInt(baseVar(v), 10) || 0;
    const shut = /x/.test(baseVar(v));
    const w = 12, d = 8, h = 64;
    const B0 = facade(P, w, d);
    // 5.11: saat klinik tutup, sebagian besar jendela gelap di malam hari
    const B = shut ? Object.assign({}, B0, { win: (f, s0, s1, z0, z1, p, o) => B0.win(f, s0, s1, z0, z1, p, Object.assign({}, o || {}, { litP: 0.08 })) }) : B0;
    bldWalls(P, w, d, h, '#eef4f6', '#d3dfe4');
    for (let z = 8; z < h; z += 8) B.band(z, z + 1, '#d6e2e6');
    B.band(0, 12, '#9fd6c8', '#86c2b4');
    B.band(12, 13, '#6fb5a5');
    B.band(h - 5, h, '#3fb6b0', '#2f9a95');
    for (let i = 0; i < 4; i++) {
      B.win('F', 0.6 + i * 1.15, 1.5 + i * 1.15, 20, 40, ph, { seed: 1 });
      B.win('F', 7.9 + i * 1.0, 8.6 + i * 1.0, 20, 40, ph, { seed: 2 });
      B.win('F', 0.6 + i * 1.15, 1.5 + i * 1.15, 46, 56, ph, { seed: 3, litP: 0.4 });
      B.win('F', 7.9 + i * 1.0, 8.6 + i * 1.0, 46, 56, ph, { seed: 4, litP: 0.4 });
    }
    for (let i = 0; i < 3; i++) B.win('S', 0.6 + i * 1.3, 1.5 + i * 1.3, 22, 40, ph, { seed: 5 });
    // pintu utama + kanopi
    B.door('F', 5.25, 6.75, 34, 'kaca', ph);
    if (shut && ph === 'malam') B.F(5.25, 6.75, 1, 34, '#1d2840');
    B.sign('F', shut ? 'TUTUP' : 'BUKA', 6.0, 30, shut ? '#c0392b' : '#2f9e5a');
    P.box(4.75, d, 7.25, d + 0.9, 38, 41, '#3fb6b0', { top: '#6fd0c8' });
    P.box(4.8, d + 0.75, 4.95, d + 0.9, 0, 38, '#9aa3ae');
    P.box(7.05, d + 0.75, 7.2, d + 0.9, 0, 38, '#9aa3ae');
    // palang merah
    B.F(9.2, 10.4, 44, 60, '#ffffff');
    B.F(9.65, 9.95, 46, 58, '#e5484d');
    B.F(9.35, 10.25, 50, 54, '#e5484d');
    // papan nama sesuai tingkat
    const sign = (FAC_TIERS[tier] || FAC_TIERS[0]).sign;
    B.sign('F', sign + (tier ? '' : ' PIXEL'), 4.2, 62, tier >= 2 ? '#c0392b' : '#2f8f8a');
    // pintu IGD di samping
    if (tier >= 1) {
      B.door('S', 4.6, 6.0, 32, 'kaca', ph);
      B.sign('S', 'IGD 24 JAM', 5.3, 44, '#d8443c');
    } else {
      B.win('S', 4.7, 5.9, 22, 40, ph, { seed: 6 });
    }
    // atap: AC, tandon air
    B.roofFlat(h, '#c9d3d8', '#b2bec4');
    P.box(1, 1, 2.2, 1.8, h, h + 8, '#e8ecef', { right: '#c6ced3' });
    P.box(1.15, 1.79, 2.05, 1.84, h + 2, h + 6, '#8a949a');
    P.box(9, 1, 10.2, 2.2, h, h + 14, '#3a8fd0', { top: '#5aa7ee' });
    P.box(9.2, 1.2, 10, 2, h + 14, h + 16, '#2f78b0');
  },
});

defItem('b_rumah', {
  name: 'Rumah Dokter (rumahmu)', cat: 'kota', w: 7, d: 6, h: 84, pad: 14, buyable: false, phased: true, building: true,
  desc: 'Rumah mungilmu: tempat tidur, belajar, dan menata dekorasi.',
  lights: [{ a: 2.5, b: 6.3, z: 30, r: 70, col: '#ffd890' }],
  draw(P, v) {
    const ph = varPhase(v);
    const w = 7, d = 6, h = 44;
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, '#d9925a', '#c27c48');
    for (let z = 6; z < h - 2; z += 6) B.band(z, z + 1, '#b97a48', '#a86a3c');
    B.band(0, 4, '#8a6a52');
    B.win('F', 0.6, 1.9, 16, 34, ph, { frame: '#f4f1ea', sill: '#8a5a35', flowers: true, seed: 7 });
    B.win('F', 4.2, 5.5, 16, 34, ph, { frame: '#f4f1ea', sill: '#8a5a35', flowers: true, seed: 8 });
    B.win('S', 1.5, 2.8, 16, 34, ph, { seed: 9 });
    B.win('S', 3.6, 4.6, 16, 34, ph, { seed: 10 });
    B.door('F', 2.55, 3.45, 30, 'kayu', ph);
    P.box(2.3, d, 3.7, d + 0.5, 0, 2, '#b8b0a0', { top: '#d0c8b8' });
    P.box(2.35, d, 2.5, d + 0.08, 30, 36, '#2f3a40', { left: ph === 'malam' ? '#ffe9a8' : '#c8d0d6' });
    B.roofGable(h, 34, '#b84a3a', '#8a3b2e', 0.35, '#c27c48');
    P.box(5.2, 1.2, 5.8, 1.8, h + 16, h + 34, '#9a5a3e', { top: '#7a4a32' });
  },
});

defItem('b_rumahwarga', {
  name: 'Rumah Warga', cat: 'kota', w: 6, d: 5, h: 72, pad: 14, buyable: false, phased: true, building: true,
  desc: 'Rumah keluarga Pak Darto & Bu Ani. Kadang ada yang butuh kunjungan rumah.',
  lights: [{ a: 2.5, b: 5.3, z: 26, r: 60, col: '#ffd890' }],
  draw(P, v) {
    const ph = varPhase(v);
    const kind = baseVar(v) || 'a';
    const w = 6, d = 5, h = 38;
    const wall = kind === 'b' ? '#f2d58a' : '#9cc7e0';
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, wall);
    B.band(0, 4, '#8a8a8a');
    B.band(h - 3, h, '#f4f1ea');
    B.win('F', 0.5, 1.6, 14, 30, ph, { sill: '#f4f1ea', seed: 11 });
    B.win('F', 3.8, 4.9, 14, 30, ph, { sill: '#f4f1ea', seed: 12 });
    B.win('S', 1.4, 2.6, 14, 30, ph, { seed: 13 });
    B.door('F', 2.2, 3.0, 28, kind === 'b' ? 'biru' : 'hijau', ph);
    P.box(2.0, d, 3.2, d + 0.45, 0, 2, '#b8b0a0', { top: '#d0c8b8' });
    B.roofGable(h, 28, kind === 'b' ? '#6a7f9a' : '#9a6a3a', kind === 'b' ? '#56677e' : '#7a522c', 0.3, shade(wall, -0.16));
  },
});

defItem('b_apotek', {
  name: 'Apotek Sehat Sentosa', cat: 'kota', w: 5, d: 5, h: 64, pad: 14, buyable: false, phased: true, building: true,
  desc: 'Apotek kota: vitamin, oralit, masker, dan obat bebas.',
  lights: [{ a: 2.5, b: 5.3, z: 34, r: 70, col: '#d8ffe0' }],
  draw(P, v) {
    const ph = varPhase(v);
    const w = 5, d = 5, h = 50;
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, '#f6f8f6', '#dfe6df');
    B.band(0, 6, '#4fae5c', '#3f8f4c');
    B.band(36, 40, '#4fae5c', '#3f8f4c');
    B.win('F', 0.4, 1.7, 10, 32, ph, { seed: 14, mullion: false });
    B.win('F', 3.3, 4.6, 10, 32, ph, { seed: 15, mullion: false });
    B.door('F', 1.9, 3.1, 32, 'kaca', ph);
    B.win('S', 1.0, 2.2, 12, 32, ph, { seed: 16 });
    B.win('S', 2.8, 4.0, 12, 32, ph, { seed: 17 });
    B.sign('F', 'APOTEK', 2.5, 50, '#2f8f4c');
    // salib hijau menyala
    const g = ph === 'malam' ? '#7dffa0' : '#3fbf5c';
    P.box(4.55, d - 0.1, 4.75, d + 0.05, 42, 58, '#9aa3ae');
    B.F(4.1, 4.9, 47, 51, g);
    B.F(4.35, 4.65, 44, 54, g);
    B.roofFlat(h, '#cfd8cf', '#b8c4b8');
  },
});

defItem('b_toko', {
  name: 'Toko Kelontong "Rezeki Jaya"', cat: 'kota', w: 6, d: 5, h: 64, pad: 20, buyable: false, phased: true, building: true,
  desc: 'Toko kelontong langganan warga: camilan, minuman, sembako, payung, sampai pulsa.',
  lights: [{ a: 3, b: 5.5, z: 30, r: 80, col: '#ffe0a0' }],
  draw(P, v) {
    const ph = varPhase(v);
    const w = 6, d = 5, h = 48;
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, '#f0e6d2', '#d8ccb4');
    B.band(0, 4, '#8a8a8a');
    // etalase terbuka dengan rak barang
    B.F(0.4, 5.6, 4, 30, '#5a4a3a');
    const rng = mulberry32(31);
    const goods = ['#e5484d', '#ffd84d', '#4f82d8', '#5fae48', '#f39a3d', '#ffffff', '#a77fe0'];
    for (let r = 0; r < 3; r++) {
      B.F(0.45, 5.55, 9 + r * 7, 10 + r * 7, '#c9a070');
      for (let s = 0.5; s < 5.5; s += 0.125) B.F(s, s + 0.0625, 10 + r * 7, 10 + r * 7 + 2 + Math.floor(rng() * 4), goods[Math.floor(rng() * goods.length)]);
    }
    if (ph === 'malam') B.F(0.45, 5.55, 4, 30, 'rgba(255,220,140,0.28)');
    B.F(0, 0.4, 0, 30, '#d8ccb4');
    B.F(5.6, 6, 0, 30, '#d8ccb4');
    B.awning(0.1, 5.9, 36, 0.8, '#2f6fd0', '#f4f6fa');
    B.sign('F', 'TOKO REZEKI JAYA', 3, 47, '#d8443c', '#ffffff', 8);
    B.win('S', 1.2, 2.4, 16, 32, ph, { seed: 18 });
    B.win('S', 3.0, 4.2, 16, 32, ph, { seed: 19 });
    B.roofFlat(h, '#c9c2b2', '#b0a898');
  },
});

defItem('b_warung', {
  name: 'Warung Makan "Bu Tini"', cat: 'kota', w: 6, d: 5, h: 70, pad: 20, buyable: false, phased: true, building: true,
  desc: 'Warung makan rumahan: soto, pecel, gorengan, es teh. Kenyang & hemat energi.',
  lights: [{ a: 3, b: 5.5, z: 30, r: 80, col: '#ffcf8a' }],
  draw(P, v) {
    const ph = varPhase(v);
    const w = 6, d = 5, h = 40;
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, '#c99a5a', '#b0844a');
    for (let s = 0.25; s < w; s += 0.25) B.F(s, s + 0.0625, 0, h, '#b0844a');
    for (let s = 0.25; s < d; s += 0.25) B.S(s, s + 0.0625, 0, h, '#9a7240');
    // bukaan depan + etalase lauk
    B.F(0.6, 5.4, 12, 32, ph === 'malam' ? '#7a5a3a' : '#4a3828');
    B.F(0.7, 5.3, 4, 14, '#e8e8e8');
    B.F(0.8, 5.2, 6, 13, 'rgba(180,220,240,0.75)');
    for (let i = 0; i < 6; i++) B.F(0.9 + i * 0.72, 1.4 + i * 0.72, 7, 9, ['#e8a33a', '#5fae48', '#d8443c', '#f4e0b0', '#a86a3c', '#ffd84d'][i]);
    if (ph === 'malam') B.F(0.6, 5.4, 14, 32, 'rgba(255,200,120,0.25)');
    B.awning(0.1, 5.9, 38, 0.7, '#3f9a5a', '#f4f0e0');
    B.sign('F', 'WARUNG BU TINI', 3, 52, '#8a3b2e', '#ffe9a8', 8);
    P.box(0.4, d - 0.05, 0.55, d + 0.05, 38, 52, '#6b4a32');
    P.box(5.45, d - 0.05, 5.6, d + 0.05, 38, 52, '#6b4a32');
    B.win('S', 1.6, 3.2, 16, 30, ph, { seed: 20, frame: '#e8d8b8' });
    B.roofGable(h, 22, '#7a6a5a', '#5f5244', 0.3, '#b0844a');
  },
});

defItem('b_sekolah', {
  name: 'SD Negeri Sentosa 1', cat: 'kota', w: 13, d: 6, h: 100, pad: 18, buyable: false, phased: true, building: true,
  desc: 'Sekolah dasar. Pada jam sekolah, UKS-nya butuh bantuan dokter untuk penjaringan kesehatan.',
  lights: [{ a: 6.5, b: 6.3, z: 34, r: 80, col: '#fff1c8' }],
  draw(P, v) {
    const ph = varPhase(v);
    const w = 13, d = 6, h = 70;
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, '#f4ecd6', '#dcd2b8');
    B.band(0, 6, '#c0392b', '#a8302a');
    B.band(34, 37, '#c0392b', '#a8302a');
    for (let i = 0; i < 6; i++) {
      const s = 0.5 + i * 2.05 + (i >= 3 ? 0.4 : 0);
      B.win('F', s, s + 1.4, 12, 30, ph, { seed: 21 + i, litP: 0.2 });
      B.win('F', s, s + 1.4, 44, 62, ph, { seed: 31 + i, litP: 0.2 });
    }
    for (let i = 0; i < 2; i++) {
      B.win('S', 0.8 + i * 2.6, 2.4 + i * 2.6, 12, 30, ph, { seed: 41 + i, litP: 0.2 });
      B.win('S', 0.8 + i * 2.6, 2.4 + i * 2.6, 44, 62, ph, { seed: 51 + i, litP: 0.2 });
    }
    B.door('F', 6.0, 7.0, 30, 'hijau', ph);
    P.box(5.6, d, 7.4, d + 0.8, 34, 37, '#c0392b', { top: '#d85a4a' });
    B.sign('F', 'SD NEGERI SENTOSA 1', 6.5, 70, '#2f6fd0', '#ffffff', 10);
    B.roofGable(h, 26, '#c0392b', '#9a2e24', 0.35, '#dcd2b8');
  },
});

defItem('b_balai', {
  name: 'Balai Warga & Posyandu', cat: 'kota', w: 8, d: 6, h: 84, pad: 18, buyable: false, phased: true, building: true,
  desc: 'Tempat rapat warga dan posyandu bulanan (penimbangan balita & imunisasi).',
  lights: [{ a: 4, b: 6.3, z: 30, r: 80, col: '#fff1c8' }],
  draw(P, v) {
    const ph = varPhase(v);
    const w = 8, d = 6, h = 48;
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, '#f7f2e8', '#ddd6c8');
    B.band(0, 5, '#8a6a52');
    for (let i = 0; i < 2; i++) B.win('F', 0.6 + i * 1.6, 1.8 + i * 1.6, 14, 34, ph, { seed: 61 + i, frame: '#8a5a35' });
    for (let i = 0; i < 2; i++) B.win('F', 5.0 + i * 1.6, 6.2 + i * 1.6, 14, 34, ph, { seed: 63 + i, frame: '#8a5a35' });
    B.win('S', 1.2, 2.6, 14, 34, ph, { seed: 65, frame: '#8a5a35' });
    B.win('S', 3.4, 4.8, 14, 34, ph, { seed: 66, frame: '#8a5a35' });
    B.door('F', 3.5, 4.5, 32, 'kayu', ph);
    // spanduk posyandu
    B.F(2.2, 5.8, 37, 45, '#ffffff');
    B.F(2.2, 5.8, 37, 38, '#e5484d');
    P.wallText('POSYANDU', 2.55, d, 43, 'L', '#e5484d');
    B.sign('F', 'BALAI WARGA', 4, 56, '#3f8a5a', '#ffffff', 8);
    B.roofGable(h, 30, '#a8473a', '#8a3b2e', 0.35, '#ddd6c8');
  },
});

defItem('b_rsud', {
  name: 'RSUD Sentosa', cat: 'kota', w: 8, d: 11, h: 140, pad: 18, buyable: false, phased: true, building: true,
  desc: 'Rumah sakit rujukan kota: tempat pasien rujukanmu ditangani dokter spesialis.',
  lights: [{ a: 4, b: 11.4, z: 40, r: 110, col: '#e8f4ff' }, { a: 8.3, b: 6, z: 40, r: 80, col: '#ffd0c8' }],
  draw(P, v) {
    const ph = varPhase(v);
    const w = 8, d = 11, h = 120;
    const B = facade(P, w, d);
    bldWalls(P, w, d, h, '#f2f6fa', '#d4dde6');
    B.band(0, 10, '#7aa6d0', '#6890b8');
    for (let f = 0; f < 5; f++) {
      const z = 22 + f * 19;
      B.band(z - 4, z - 3, '#c9d6e2');
      for (let i = 0; i < 4; i++) B.win('F', 0.4 + i * 1.95, 1.6 + i * 1.95, z, z + 12, ph, { seed: 70 + f * 9 + i, glass: '#8fc6e6', litP: 0.6 });
      for (let i = 0; i < 6; i++) B.win('S', 0.5 + i * 1.75, 1.5 + i * 1.75, z, z + 12, ph, { seed: 80 + f * 11 + i, glass: '#8fc6e6', litP: 0.6 });
    }
    B.door('F', 3.2, 4.8, 18, 'kaca', ph);
    P.box(2.6, d, 5.4, d + 1.0, 19, 22, '#2f6fd0', { top: '#5a8ee0' });
    B.sign('F', 'RSUD SENTOSA', 4, 118, '#2f6fd0');
    B.sign('S', 'GAWAT DARURAT', 5.5, 20, '#d8443c');
    B.roofFlat(h, '#b8c4ce', '#a0aeba');
    // helipad
    P.top(2, 3, 6, 7, h + 1, '#5a6a78');
    P.top(3.6, 4.0, 3.8, 6.0, h + 2, '#ffffff');
    P.top(4.2, 4.0, 4.4, 6.0, h + 2, '#ffffff');
    P.top(3.6, 4.9, 4.4, 5.1, h + 2, '#ffffff');
  },
});

/* ======================= PERABOT JALAN ======================= */
defItem('streetlamp', {
  name: 'Lampu Jalan', cat: 'kota', w: 1, d: 1, h: 86, buyable: false, desc: 'Lampu jalan tenaga surya. Menyala otomatis saat petang.',
  light: { a: 0.5, b: 0.5, z: 76, r: 96, col: '#ffe2a0' },
  draw(P) {
    P.box(0.34, 0.34, 0.66, 0.66, 0, 5, '#3a4048');
    P.box(0.44, 0.44, 0.56, 0.56, 5, 74, '#4a525a');
    P.box(0.3, 0.44, 0.56, 0.56, 72, 74, '#4a525a');
    P.box(0.2, 0.38, 0.5, 0.62, 74, 78, '#2f353b');
    P.top(0.22, 0.4, 0.48, 0.6, 74, '#fff2c0');
    P.box(0.5, 0.3, 0.9, 0.7, 80, 82, '#3a6fa8', { top: '#5a8ec8' });
    P.box(0.62, 0.46, 0.68, 0.54, 74, 80, '#4a525a');
  },
});

defItem('traffic_light', {
  name: 'Lampu Lalu Lintas', cat: 'kota', w: 1, d: 1, h: 70, buyable: false, desc: 'Lampu lalu lintas perempatan. Menyeberanglah saat lampu kendaraan merah.',
  draw(P) {
    P.box(0.36, 0.36, 0.64, 0.64, 0, 4, '#3a4048');
    P.box(0.45, 0.45, 0.55, 0.55, 4, 50, '#4a525a');
    P.box(0.3, 0.38, 0.7, 0.62, 50, 70, '#22262b');
    for (let i = 0; i < 3; i++) P.fl(0.38, 0.62, 0.62, 53 + i * 5, 57 + i * 5, '#3a3f45');
  },
  anim(ctx, P, t, o) {
    const ph = (o.data && o.data.ph) || 'g';
    const cols = { r: '#ff4a3a', y: '#ffc83a', g: '#3fe07a' };
    const slot = ph === 'r' ? 2 : ph === 'y' ? 1 : 0;
    P.fl(0.42, 0.58, 0.62, 54 + slot * 5, 57 + slot * 5, cols[ph]);
  },
});

defItem('halte', {
  name: 'Halte Angkot', cat: 'kota', w: 3, d: 1, h: 46, buyable: false, interact: 'halte', seat: [1.5, 0.55, 9],
  desc: 'Halte angkot & pangkalan ojek. Naik ojek untuk cepat pindah tempat (bayar koin).',
  draw(P) {
    P.box(0.1, 0.1, 0.2, 0.2, 0, 40, '#4a525a');
    P.box(2.8, 0.1, 2.9, 0.2, 0, 40, '#4a525a');
    P.box(0.1, 0.8, 0.2, 0.9, 0, 40, '#4a525a');
    P.box(2.8, 0.8, 2.9, 0.9, 0, 40, '#4a525a');
    P.fl(0.2, 2.8, 0.15, 6, 36, 'rgba(160,210,235,0.55)');
    P.box(0.3, 0.35, 2.7, 0.75, 7, 9, '#c98d50');
    P.box(0.3, 0.35, 0.4, 0.75, 0, 7, '#6b4a32');
    P.box(2.6, 0.35, 2.7, 0.75, 0, 7, '#6b4a32');
    P.box(0, 0, 3, 1, 40, 43, '#2f6fd0', { top: '#5a8ee0' });
    P.fl(0.6, 2.4, 1, 43, 46, '#ffd84d');
    P.wallText('HALTE', 1.1, 1, 46, 'L', '#2a1c24');
  },
});

defItem('trash_bin', {
  name: 'Tempat Sampah', cat: 'kota', w: 1, d: 1, h: 22, buyable: false, interact: 'trash',
  desc: 'Tempat sampah organik (hijau) & anorganik (kuning).',
  draw(P) {
    P.box(0.15, 0.3, 0.48, 0.7, 0, 16, '#3f9a5a', { top: '#2f7a46' });
    P.box(0.52, 0.3, 0.85, 0.7, 0, 16, '#e8b63a', { top: '#c89a2a' });
    P.box(0.12, 0.27, 0.88, 0.73, 16, 18, '#4a525a');
  },
});

defItem('hedge', {
  name: 'Pagar Tanaman', cat: 'kota', w: 1, d: 1, h: 18, pad: 3, buyable: false, desc: 'Pagar tanaman teh-tehan yang rapi.',
  draw(P) {
    P.box(0.02, 0.15, 0.98, 0.85, 0, 12, '#4f9a45', { top: '#6dbb4f', right: '#3f7a38' });
    const [cx, cy] = P.pt(0.5, 0.5, 12);
    P.foliage(cx, cy - 2, 13, 5, 77, LEAF_PAL);
  },
});

defItem('fence_pagar', {
  name: 'Pagar Besi', cat: 'kota', w: 1, d: 1, h: 18, buyable: false, desc: 'Pagar besi bercat hijau.',
  draw(P) {
    P.box(0, 0.45, 1, 0.55, 12, 14, '#2f6a4a');
    P.box(0, 0.45, 1, 0.55, 2, 4, '#2f6a4a');
    for (let a = 0.06; a < 1; a += 0.25) P.box(a, 0.45, a + 0.06, 0.55, 0, 16, '#3f7a5a');
  },
});

defItem('billboard', {
  name: 'Baliho Kesehatan', cat: 'kota', w: 4, d: 1, h: 72, buyable: false, interact: 'look',
  desc: 'Baliho Dinas Kesehatan kota.',
  draw(P, v) {
    const k = baseVar(v) || 'cuci';
    P.box(0.5, 0.4, 0.65, 0.6, 0, 40, '#4a525a');
    P.box(3.35, 0.4, 3.5, 0.6, 0, 40, '#4a525a');
    P.box(0, 0.35, 4, 0.65, 40, 70, '#f4f6fa', { left: '#ffffff' });
    const bg = k === 'dbd' ? '#2f8f8a' : k === 'gizi' ? '#f39a3d' : k === 'imun' ? '#a77fe0' : '#2f6fd0';
    P.fl(0.1, 3.9, 0.65, 42, 68, bg);
    const lines = { cuci: ['CUCI TANGAN', 'PAKAI SABUN'], dbd: ['3M PLUS', 'CEGAH DBD'], gizi: ['ISI PIRINGKU', 'GIZI SEIMBANG'], imun: ['IMUNISASI', 'LENGKAP'] }[k] || ['HIDUP SEHAT', ''];
    const at = (s) => 0.1 + Math.max(0, (3.8 - pixelTextWidth(s) / 16) / 2);
    P.wallText(lines[0], at(lines[0]), 0.65, 64, 'L', '#ffffff');
    P.wallText(lines[1], at(lines[1]), 0.65, 55, 'L', '#ffe9a8');
  },
});

defItem('pos_ronda', {
  name: 'Pos Ronda', cat: 'kota', w: 2, d: 2, h: 50, buyable: false, interact: 'sit', seat: [1, 1.1, 12],
  desc: 'Pos ronda warga. Tempat duduk santai sambil mendengar kabar kampung.',
  draw(P) {
    const wood = '#9a6a3a';
    P.box(0.1, 0.1, 1.9, 1.9, 10, 13, '#c98d50', { top: '#d9a066' });
    for (const [a, b] of [[0.1, 0.1], [1.75, 0.1], [0.1, 1.75], [1.75, 1.75]]) P.box(a, b, a + 0.15, b + 0.15, 0, 40, wood);
    P.box(-0.1, -0.1, 2.1, 2.1, 40, 43, '#8a3b2e', { top: '#a8473a' });
    P.top(0.1, -0.1, 1.9, 1.0, 46, '#a8473a');
    P.box(0.3, 0.2, 0.5, 0.35, 28, 36, '#8a5a35');
    P.box(0.34, 0.24, 0.46, 0.31, 20, 28, '#c98d50');
  },
});

defItem('fountain_big', {
  name: 'Air Mancur Taman', cat: 'kota', w: 2, d: 2, h: 40, buyable: false, interact: 'look',
  desc: 'Air mancur taman kota. Lempar koin? Konon membawa keberuntungan.',
  draw(P) {
    P.box(0.05, 0.05, 1.95, 1.95, 0, 8, '#a8a294', { top: '#cfc8b8' });
    P.top(0.25, 0.25, 1.75, 1.75, 8, '#4f97e0');
    P.top(0.35, 0.35, 1.2, 0.9, 8, '#7fc0f5');
    P.box(0.85, 0.85, 1.15, 1.15, 8, 22, '#b8b0a0');
    P.box(0.7, 0.7, 1.3, 1.3, 22, 25, '#cfc8b8');
  },
  anim(ctx, P, t) {
    const [x, y] = P.pt(1, 1, 25);
    for (let i = 0; i < 6; i++) {
      const k = ((t * 1.6 + i / 6) % 1);
      const ang = (i / 6) * Math.PI * 2;
      const dx = Math.cos(ang) * 10 * k;
      const dy = Math.sin(ang) * 5 * k - 10 * k + 14 * k * k;
      P.rect(Math.round(x + dx), Math.round(y + dy - 4), 1, 2, 'rgba(200,235,255,0.9)');
    }
    P.rect(Math.round(x) - 1, Math.round(y) - 6 - Math.round(Math.sin(t * 8) * 1), 2, 6, 'rgba(220,245,255,0.95)');
  },
});

defItem('swing', {
  name: 'Ayunan', cat: 'kota', w: 2, d: 1, h: 40, buyable: false, interact: 'look', desc: 'Ayunan taman. Ramai anak-anak setelah pulang sekolah.',
  draw(P) {
    P.box(0.1, 0.4, 0.2, 0.6, 0, 36, '#d8443c');
    P.box(1.8, 0.4, 1.9, 0.6, 0, 36, '#d8443c');
    P.box(0.1, 0.45, 1.9, 0.55, 34, 37, '#e8645a');
    for (const a of [0.5, 1.3]) {
      P.box(a, 0.48, a + 0.03, 0.52, 10, 34, '#4a525a');
      P.box(a + 0.2, 0.48, a + 0.23, 0.52, 10, 34, '#4a525a');
      P.box(a - 0.02, 0.35, a + 0.25, 0.65, 8, 10, '#ffd84d');
    }
  },
});

defItem('slide', {
  name: 'Perosotan', cat: 'kota', w: 2, d: 1, h: 34, buyable: false, interact: 'look', desc: 'Perosotan warna-warni.',
  draw(P) {
    P.box(0.1, 0.2, 0.25, 0.8, 0, 26, '#4f82d8');
    P.box(0.1, 0.2, 0.6, 0.8, 24, 26, '#4f82d8');
    for (let z = 4; z < 24; z += 5) P.box(0.12, 0.3, 0.23, 0.7, z, z + 1, '#ffd84d');
    for (let i = 0; i < 12; i++) P.box(0.6 + i * 0.11, 0.3, 0.71 + i * 0.11, 0.7, Math.max(0, 24 - i * 2), Math.max(1, 26 - i * 2), '#f39a3d');
  },
});

defItem('goal_post', {
  name: 'Gawang', cat: 'kota', w: 1, d: 3, h: 30, buyable: false, interact: 'look', desc: 'Gawang lapangan sekolah. Sore hari sering ada tanding bola.',
  draw(P) {
    P.box(0.2, 0.1, 0.3, 0.2, 0, 26, '#ffffff');
    P.box(0.2, 2.8, 0.3, 2.9, 0, 26, '#ffffff');
    P.box(0.2, 0.1, 0.3, 2.9, 24, 26, '#ffffff');
    for (let b = 0.3; b < 2.8; b += 0.25) P.fr(b, b + 0.03, 0.25, 2, 24, 'rgba(255,255,255,0.5)');
  },
});

defItem('flagpole', {
  name: 'Tiang Bendera', cat: 'kota', w: 1, d: 1, h: 90, buyable: false, interact: 'look', desc: 'Tiang bendera sekolah. Upacara tiap Senin pagi.',
  draw(P) {
    P.box(0.2, 0.2, 0.8, 0.8, 0, 4, '#b8b0a0');
    P.box(0.46, 0.46, 0.54, 0.54, 4, 88, '#d8dde2');
  },
  anim(ctx, P, t) {
    const [x, y] = P.pt(0.54, 0.5, 84);
    for (let i = 0; i < 12; i++) {
      const wv = Math.round(Math.sin(t * 4 + i * 0.6) * 1.2);
      P.rect(Math.round(x) + i, Math.round(y) + wv, 1, 4, '#e5484d');
      P.rect(Math.round(x) + i, Math.round(y) + 4 + wv, 1, 4, '#ffffff');
    }
  },
});

defItem('market_stall', {
  name: 'Lapak Pasar', cat: 'kota', w: 2, d: 1, h: 44, buyable: false, interact: 'stall', solid: true,
  desc: 'Lapak pasar kaget.',
  draw(P, v) {
    const k = baseVar(v) || 'buah';
    const tarp = { buah: ['#e5484d', '#ffffff'], sayur: ['#3f9a5a', '#f4f0e0'], ikan: ['#2f6fd0', '#ffffff'], bumbu: ['#f39a3d', '#fff2d0'], kue: ['#c0577a', '#ffe0ec'], obat: ['#4fae5c', '#ffffff'] }[k] || ['#e5484d', '#fff'];
    const wood = '#9a6a3a';
    for (const [a, b] of [[0.05, 0.05], [1.85, 0.05], [0.05, 0.85], [1.85, 0.85]]) P.box(a, b, a + 0.1, b + 0.1, 0, 38, wood);
    P.box(0.1, 0.1, 1.9, 0.9, 12, 15, '#c98d50', { top: '#d9a066' });
    const rng = mulberry32(k.length * 7 + 3);
    const goods = {
      buah: ['#ffd84d', '#f39a3d', '#e5484d', '#7fbf4a', '#a77fe0'], sayur: ['#5fae48', '#3f8a3a', '#e5484d', '#f39a3d', '#ffffff'],
      ikan: ['#c9d6e2', '#9aa8b8', '#e8a0a0', '#dfe9ef'], bumbu: ['#d8443c', '#f0c050', '#8a5a35', '#ffffff', '#5a3b28'],
      kue: ['#ff8fb5', '#f4e0b0', '#5fae48', '#8a5a35', '#ffd84d'], obat: ['#ffffff', '#5aa7ee', '#4fae5c'],
    }[k] || ['#fff'];
    for (let i = 0; i < 22; i++) {
      const a = 0.2 + rng() * 1.55;
      const b = 0.2 + rng() * 0.55;
      const s = k === 'ikan' ? 0.22 : 0.12;
      P.box(a, b, a + s, b + 0.1, 15, 17 + Math.floor(rng() * 2), goods[Math.floor(rng() * goods.length)]);
    }
    if (k === 'ikan') P.top(0.15, 0.15, 1.85, 0.85, 15, 'rgba(200,230,250,0.35)');
    for (let s = 0; s < 2; s += 0.25) {
      P.box(s - 0.05, -0.05, s + 0.2, 1.05, 38, 40, Math.floor(s * 4) % 2 ? tarp[1] : tarp[0]);
    }
    P.fl(-0.05, 2.05, 1.05, 34, 38, tarp[0]);
  },
});

defItem('gerobak', {
  name: 'Gerobak', cat: 'kota', w: 2, d: 1, h: 46, buyable: false, interact: 'cart',
  desc: 'Gerobak jajanan.',
  draw(P, v) {
    const k = baseVar(v) || 'bakso';
    const col = { bakso: '#2f6fd0', es: '#3fb6b0', martabak: '#c0392b' }[k] || '#2f6fd0';
    P.box(0.15, 0.2, 1.75, 0.8, 8, 30, col, { top: '#f4f6fa' });
    P.fl(0.25, 1.65, 0.8, 18, 29, 'rgba(200,230,250,0.85)');
    if (k === 'bakso') for (let i = 0; i < 5; i++) P.fl(0.35 + i * 0.25, 0.5 + i * 0.25, 0.8, 19, 22, '#f0e6d0');
    if (k === 'es') for (let i = 0; i < 4; i++) P.fl(0.4 + i * 0.3, 0.6 + i * 0.3, 0.8, 19, 27, ['#ff8fb5', '#7fd0f0', '#ffd84d', '#5fae48'][i]);
    if (k === 'martabak') P.fl(0.4, 1.4, 0.8, 19, 22, '#e8a33a');
    P.box(0.2, 0.25, 0.3, 0.35, 30, 44, '#c9c9d3');
    P.box(1.6, 0.25, 1.7, 0.35, 30, 44, '#c9c9d3');
    P.box(0.05, 0.1, 1.85, 0.9, 44, 46, col, { top: shade(col, 0.2) });
    P.fl(0.12, 1.88, 0.9, 30, 36, '#ffffff');
    if (k === 'martabak') {
      // martabak setengah lingkaran (tanpa tulisan — terlalu panjang untuk papan gerobak)
      for (let i = 0; i < 7; i++) {
        const hw = Math.sqrt(1 - ((i - 3) / 3.5) ** 2) * 0.32;
        P.fl(1 - hw, 1 + hw, 0.9, 31 + Math.min(i, 6 - i) * 0 , 32 + Math.round(Math.sqrt(1 - ((i - 3) / 3.5) ** 2) * 3), i % 2 ? '#d88a2a' : '#e8a33a');
      }
    } else {
      const s = k === 'es' ? 'ES BUAH' : k.toUpperCase();
      P.wallText(s, 0.12 + Math.max(0, (1.76 - pixelTextWidth(s) / 16) / 2), 0.9, 35, 'L', col);
    }
    P.box(1.75, 0.35, 1.95, 0.65, 0, 8, '#2a2a33');
    P.box(0.2, 0.45, 0.35, 0.55, 0, 8, '#6b4a32');
  },
});

/** Sepeda motor (skuter) sepanjang sumbu a, mulai di a0. */
defItem('motor_parked', {
  name: 'Motor Parkir', cat: 'kota', w: 2, d: 1, h: 22, buyable: false, interact: 'look', desc: 'Motor warga diparkir rapi. Pakai helm SNI setiap berkendara, ya!',
  draw(P, v) {
    const col = { a: '#d8443c', b: '#2f6fd0', c: '#2a2a33', d: '#f4f6fa' }[baseVar(v) || 'a'] || '#d8443c';
    bike65(P,col,false,false,undefined,.12);
  },
});

/* ======================= KENDARAAN (bergerak) ======================= */
// Piksel lokal sepanjang sumbu kendaraan. Tampak depan dan belakang digambar terpisah.
function wheel65(P,x,y,r=4){
 const strip=(a,b,w,h,c)=>P.rect(Math.round(x+a),Math.round(y+b),w,h,c);
 for(let j=-r;j<=r;j++){
   const w=Math.round(Math.sqrt(r*r-j*j)*.82);
   strip(-w,j,w*2+1,1,'#152137');
   if(j<0)strip(-w,j,1,1,'#46526b');
 }
 strip(-2,-2,4,5,'#8495a7');strip(-1,-2,3,4,'#d2e4e6');strip(-1,-1,2,2,'#364153');
}
function bike65(P,col,back=false,rider=false,helm='#ffca42',dx=0){
 const [x,y]=P.pt(.88+dx,.5,0);
 const rect=(a,b,w,h,c)=>P.rect(Math.round(x+(back?-a-w:a)),Math.round(y+b),w,h,c);
 const line=(a,b,u,v,w,c)=>{
   const n=Math.max(1,Math.abs(a-u),Math.abs(b-v));
   for(let i=0;i<=n;i++)rect(a+(u-a)*i/n,b+(v-b)*i/n,w,w,c)
 };
 const dark='#18253a',metal='#8faec4',light='#e1f5fa',deep=shade(col,-.34);
 for(const s of [-1,1])wheel65(P,x+10*s,y+5*s-4,5);
 if(back){
   line(-11,-8,9,-1,3,dark);line(-10,-7,8,-1,1,metal);
   line(-13,-10,-3,-16,4,deep);line(-12,-10,-3,-15,2,col);
   line(3,-14,9,0,2,metal);line(0,-14,7,-6,4,col);
   rect(-4,-13,8,9,deep);rect(-3,-9,6,5,dark);
   line(-8,-10,3,-5,2,light);line(3,-5,12,-1,2,metal);
   line(-5,-19,-8,-10,2,dark);line(-10,-19,-1,-15,4,dark);
   rect(-13,-13,8,4,col);rect(-13,-12,6,2,'#ff5152');rect(-12,-10,4,2,light);
   line(4,-15,10,-12,3,dark);line(7,-17,9,-9,2,col);
   line(5,-15,5,-20,1,dark);rect(4,-21,4,2,metal)
 }else{
 line(-10,-11,7,-3,3,dark);line(-11,-12,4,-5,2,metal);
 rect(-5,-12,10,8,deep);rect(-3,-8,8,4,dark);rect(-2,-7,6,2,metal);
 line(-13,-17,-3,-12,5,col);line(-13,-18,-2,-13,2,shade(col,.28));
 rect(-14,-17,4,3,'#ff5355');line(-11,-9,-4,-6,2,light);
 line(-10,-19,-1,-15,4,dark);line(-10,-19,-1,-15,1,'#4b5363');
 line(7,-13,10,0,2,metal);line(7,-14,4,-7,4,col);line(6,-7,12,-4,2,col);
 line(4,-15,10,-12,3,dark);rect(8,-14,5,4,back?deep:light);rect(9,-13,3,2,back?col:'#fffabb');
 line(5,-15,5,-20,1,dark);rect(4,-21,4,2,metal);
 }
 if(!rider){line(-2,-5,-4,0,1,dark);return}
 const jacket='#197d8a';
 line(-4,-19,2,-15,5,'#293b58');line(2,-14,1,-7,3,'#344c70');rect(1,-6,6,2,dark);
 rect(-7,-27,10,10,dark);rect(-6,-27,9,9,jacket);rect(-6,-21,8,2,'#f3f574');
 line(-2,-25,2,-19,3,'#40acb3');line(2,-19,7,-16,2,'#d6f0ee');rect(6,-17,3,3,dark);
 if(back){rect(-6,-26,6,4,'#f1ffff');rect(-4,-26,2,4,'#e44143');rect(-5,-25,4,2,'#e44143')}
 // Cangkang helm, garis reflektif dan visor.
 rect(-8,-35,14,9,dark);rect(-6,-37,10,12,dark);rect(-4,-38,6,1,dark);
 rect(-7,-35,12,7,helm);rect(-5,-36,9,10,helm);rect(-4,-37,6,1,helm);
 rect(-5,-35,6,2,shade(helm,.5));rect(-7,-30,12,2,light);
 if(!back){rect(-1,-34,8,6,dark);rect(0,-33,6,3,'#316384');rect(2,-33,4,1,'#b9eeff');rect(2,-28,4,2,helm)}
 else {rect(-5,-32,7,2,dark);rect(-4,-31,5,1,'#e8faf8')}
 rect(-4,-31,2,2,'#506377');
}
function drawVehicle(P,kind,col,back=false,rider=false,helm){
 if(kind==='motor')return bike65(P,col,back,rider,helm);
 const van=kind==='ambulans',L=van?2.75:kind==='angkot'?2.6:kind==='pickup'?2.4:2.25;
 const body=van?'#eef6fa':col,glass='#183750',window='#376585',silver='#a6bdca';
 const side=(a,b,z,h,c)=>P.fl(a,b,.94,z,h,c),nose=(a,b,z,h,c)=>P.fr(a,b,L,z,h,c);
 P.box(.04,.1,L-.04,.9,3,6,'#243448');
 P.box(0,.06,L,.94,5,12,body,{right:shade(body,-.25),top:shade(body,.23)});
 side(.02,L-.02,5,6,shade(body,-.32));side(.04,L-.04,10,11,shade(body,.18));
 const lo=back?.68:.22,hi=L-(back?.22:.68),z=van?26:kind==='angkot'?22:19;
 if(!back){
    P.top(hi,.1,L-.1,.9,12,shade(body,.11));
    for(let i=0;i<4;i++)P.box(hi+i*.096,.15,hi+(i+1)*.096,.85,12,18-i*1.5,i===0?'#77aac4':glass);
 }
 P.box(lo,.12,hi,.88,12,z,body,{top:shade(body,.23)});
 const bar=van?(back?1.13:L-1.13):(lo+hi)/2;
 for(const [a,b] of [[lo+.05,bar-.04],[bar+.04,hi-.05]]){
   P.fl(a,b,.88,12,18,glass);P.fl(a+.05,b-.05,.88,14,18,window);P.fl(a+.05,b-.05,.88,17,18,'#7cc8dc');
   side(a+.06,a+.23,9,10,'#334664')
 }
 P.fr(.17,.83,hi,12,18,glass);P.fr(.24,.78,hi,14,17,window);P.fr(.27,.42,hi,15,17,'#77bace');
 P.top(lo+.06,.17,hi-.06,.83,z,shade(body,.33));
 nose(.07,.93,4,6,'#253446');nose(.31,.69,6,9,glass);nose(.39,.61,6,7,silver);
 for(const b of [.09,.7]){nose(b,b+.21,9,11,back?'#ef3545':'#fffad1');nose(b,b+.1,8,9,'#ffae4a')}
 side(back?L-.18:0,back?L:.18,8,11,'#cd3947');
 if(van){
   side(.01,L-.01,7,10,'#e34143');nose(.08,.92,7,8,'#dd393e');
   const a=back?1.94:.8;
   P.fl(a-.42,a+.42,.89,12,25,'#fffaf1');P.fl(a-.1,a+.1,.9,14,24,'#e23b47');P.fl(a-.31,a+.31,.9,18,21,'#e23b47');
   P.top(1.02,.39,1.7,.61,z,'#de333e');P.top(1.25,.19,1.47,.81,z,'#de333e');
   const t=back?.67:L-.83;
   P.box(t,.18,t+.16,.82,z,z+2,'#2e3949');P.box(t,.18,t+.16,.48,z+2,z+4,'#fe4354');P.box(t,.52,t+.16,.82,z+2,z+4,'#358cff')
 }
 for(const a of [.39,L-.39]){const [x,y]=P.pt(a,.94,4);wheel65(P,x,y)}
}
const VEH_KINDS = {
  sedan: { L: 2.25, cols: ['#d8443c', '#2f6fd0', '#f4f6fa', '#3a3a44', '#f0c050', '#5fae48'] },
  angkot: { L: 2.6, cols: ['#2fa0d8', '#3fae6a', '#e8c43a'] },
  motor: { L: 1.76, cols: ['#d8443c', '#2f6fd0', '#2a2a33', '#f39a3d', '#a77fe0'] },
  pickup: { L: 2.4, cols: ['#8a9aa8', '#c0392b', '#2f6a4a'] },
  ambulans: { L: 2.75, cols: ['#f4f6fa'] },
};
/** Sprite kendaraan sepanjang sumbu a (flip = sepanjang sumbu b). */
function getVehicleSprite(kind,col,flip,back=false,helm='#ffca42') {
  const L = VEH_KINDS[kind].L;
  const key = 'VEH|'+back+'|'+helm+'|' + kind + '|' + col + '|' + (flip ? 1 : 0);
  return buildIsoSprite(key, Math.ceil(L), 1, 40, 4, (P) => drawVehicle(P,kind,col,back,true,helm), flip);
}

/* ======================= INTERIOR TOKO/APOTEK/WARUNG/SEKOLAH/BALAI ======================= */
defItem('rak_toko', {
  name: 'Rak Toko', cat: 'kota', w: 2, d: 1, h: 48, buyable: false, interact: 'shelf',
  desc: 'Rak barang dagangan.',
  draw(P, v) {
    const k = baseVar(v) || 'snack';
    P.box(0.05, 0.1, 1.95, 0.9, 0, 46, '#e8e4dc', { right: '#c8c2b6' });
    P.fl(0.1, 1.9, 0.9, 2, 44, '#bdb6a8');
    const rng = mulberry32(k.length * 13 + 5);
    const pal = {
      snack: ['#e5484d', '#ffd84d', '#f39a3d', '#4f82d8', '#5fae48'],
      minum: ['#5aa7ee', '#e5484d', '#ffffff', '#3fb6b0', '#f0c050'],
      sembako: ['#f4f0e0', '#e8c47a', '#d8443c', '#f0c050', '#8a5a35'],
      sabun: ['#a77fe0', '#7fd0f0', '#ff8fb5', '#ffffff', '#5fae48'],
    }[k] || ['#fff'];
    for (let r = 0; r < 4; r++) {
      const z = 4 + r * 10;
      P.fl(0.1, 1.9, 0.9, z, z + 1, '#9a948a');
      for (let a = 0.15; a < 1.85; a += 0.125) {
        const hh = 3 + Math.floor(rng() * 5);
        P.fl(a, a + 0.1, 0.9, z + 1, z + 1 + hh, pal[Math.floor(rng() * pal.length)]);
      }
    }
    P.box(0.05, 0.1, 1.95, 0.9, 46, 48, '#f39a3d');
  },
});

defItem('kulkas_minum', {
  name: 'Kulkas Minuman', cat: 'kota', w: 1, d: 1, h: 56, buyable: false, interact: 'shelf',
  desc: 'Minuman dingin.',
  draw(P) {
    P.box(0.08, 0.12, 0.92, 0.88, 0, 54, '#d8443c', { right: '#b8302a' });
    P.fl(0.14, 0.86, 0.88, 6, 46, '#cfe8f4');
    for (let r = 0; r < 4; r++) for (let a = 0.18; a < 0.82; a += 0.12) P.fl(a, a + 0.08, 0.88, 8 + r * 10, 15 + r * 10, ['#5aa7ee', '#ffd84d', '#e5484d', '#5fae48', '#ffffff'][Math.floor(a * 9 + r) % 5]);
    P.fl(0.14, 0.86, 0.88, 47, 52, '#ffffff');
    P.wallText('DINGIN', 0.17, 0.88, 51, 'L', '#d8443c');
  },
});

defItem('kasir_toko', {
  name: 'Meja Kasir', cat: 'kota', w: 2, d: 1, h: 34, buyable: false, interact: 'shop',
  desc: 'Bayar belanjaan di sini.',
  draw(P) {
    P.box(0.05, 0.15, 1.95, 0.85, 0, 22, '#c98d50', { top: '#e8d8b8' });
    P.fl(0.1, 1.9, 0.85, 4, 20, '#b07a40');
    P.box(1.2, 0.3, 1.7, 0.7, 22, 30, '#3a3a44', { top: '#5a5a66' });
    P.fl(1.25, 1.65, 0.7, 25, 29, '#7fe0a0');
    P.box(0.3, 0.3, 0.9, 0.7, 22, 26, '#ffd84d');
    for (let i = 0; i < 4; i++) P.box(0.35 + i * 0.13, 0.35, 0.45 + i * 0.13, 0.5, 26, 30, ['#e5484d', '#4f82d8', '#5fae48', '#f39a3d'][i]);
  },
});

defItem('karung_beras', {
  name: 'Karung Beras', cat: 'kota', w: 1, d: 1, h: 20, buyable: false, interact: 'shelf', desc: 'Beras 5 kg & 25 kg.',
  draw(P) {
    P.box(0.1, 0.15, 0.55, 0.85, 0, 16, '#f4f0e0', { right: '#dcd6c4' });
    P.box(0.55, 0.2, 0.92, 0.8, 0, 13, '#f4f0e0', { right: '#dcd6c4' });
    P.fl(0.15, 0.5, 0.85, 6, 10, '#3f9a5a');
    P.fl(0.6, 0.88, 0.8, 5, 8, '#d8443c');
  },
});

defItem('etalase_lauk', {
  name: 'Etalase Lauk', cat: 'kota', w: 2, d: 1, h: 36, buyable: false, interact: 'shop',
  desc: 'Lauk pauk hari ini: ayam goreng, tempe, sayur lodeh, sambal, telur balado.',
  draw(P) {
    P.box(0.05, 0.15, 1.95, 0.85, 0, 18, '#c98d50', { top: '#e0c090' });
    P.box(0.1, 0.2, 1.9, 0.8, 18, 32, 'rgba(200,230,250,0.55)', { right: 'rgba(170,210,235,0.6)', top: 'rgba(220,240,255,0.7)' });
    const dish = ['#e8a33a', '#a86a3c', '#5fae48', '#d8443c', '#f4e0b0', '#ffd84d'];
    for (let i = 0; i < 6; i++) {
      const a = 0.2 + (i % 3) * 0.55;
      const b = 0.3 + Math.floor(i / 3) * 0.25;
      P.box(a, b, a + 0.45, b + 0.2, 18, 19, '#ffffff');
      P.box(a + 0.05, b + 0.03, a + 0.4, b + 0.17, 19, 21, dish[i]);
    }
  },
});

defItem('meja_warung', {
  name: 'Meja Makan Warung', cat: 'kota', w: 2, d: 1, h: 18, buyable: false, interact: 'eat_warung', seat: [1, 1.15, 8],
  desc: 'Meja panjang dengan kerupuk dan sambal.',
  draw(P) {
    P.box(0.1, 0.15, 0.22, 0.27, 0, 14, '#6b4a32');
    P.box(1.78, 0.15, 1.9, 0.27, 0, 14, '#6b4a32');
    P.box(0.1, 0.73, 0.22, 0.85, 0, 14, '#6b4a32');
    P.box(1.78, 0.73, 1.9, 0.85, 0, 14, '#6b4a32');
    P.box(0.05, 0.1, 1.95, 0.9, 14, 16, '#b07a40', { top: '#e8d8b8' });
    P.box(0.3, 0.4, 0.5, 0.6, 16, 22, 'rgba(240,230,200,0.8)');
    P.box(1.4, 0.4, 1.55, 0.55, 16, 19, '#d8443c');
    P.box(1.6, 0.42, 1.72, 0.54, 16, 20, '#4a3a33');
  },
});

defItem('kompor_warung', {
  name: 'Kompor & Panci Soto', cat: 'kota', w: 1, d: 1, h: 32, buyable: false, interact: 'shop',
  desc: 'Kuah soto mengepul. Aromanya bikin lapar.',
  draw(P) {
    P.box(0.1, 0.15, 0.9, 0.85, 0, 14, '#9aa3ae', { top: '#c6ced3' });
    P.box(0.22, 0.25, 0.78, 0.75, 14, 26, '#c9c9d3', { top: '#e6e6ee' });
    P.top(0.28, 0.3, 0.72, 0.7, 26, '#e8c47a');
  },
  anim(ctx, P, t) {
    const [x, y] = P.pt(0.5, 0.5, 26);
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.6 + i / 3) % 1;
      P.rect(Math.round(x - 3 + i * 3 + Math.sin(t * 2 + i) * 2), Math.round(y - 4 - k * 14), 2, 2, 'rgba(255,255,255,' + (0.6 * (1 - k)).toFixed(2) + ')');
    }
  },
});

defItem('meja_siswa', {
  name: 'Meja & Kursi Siswa', cat: 'kota', w: 1, d: 1, h: 20, buyable: false, interact: 'look', desc: 'Meja belajar siswa, penuh coretan kecil.',
  draw(P) {
    P.box(0.15, 0.1, 0.85, 0.5, 12, 14, '#c98d50', { top: '#e0b070' });
    P.box(0.17, 0.12, 0.25, 0.2, 0, 12, '#4a525a');
    P.box(0.75, 0.12, 0.83, 0.2, 0, 12, '#4a525a');
    P.box(0.25, 0.6, 0.75, 0.9, 7, 9, '#c98d50');
    P.box(0.25, 0.85, 0.75, 0.92, 9, 18, '#c98d50');
    P.box(0.3, 0.25, 0.55, 0.4, 14, 15, '#ffffff');
  },
});

defItem('papan_tulis', {
  name: 'Papan Tulis', cat: 'kota', w: 3, d: 1, h: 48, buyable: false, interact: 'look', desc: 'Papan tulis kelas: "PHBS: CUCI TANGAN 6 LANGKAH".',
  draw(P) {
    P.box(0.05, 0.1, 2.95, 0.3, 14, 46, '#8a5a35');
    P.fl(0.15, 2.85, 0.3, 16, 44, '#2f5a46');
    P.wallText('CUCI TANGAN', 0.3, 0.3, 41, 'L', '#f4f4f4');
    P.wallText('6 LANGKAH', 0.3, 0.3, 33, 'L', '#ffe9a8');
    P.box(0.3, 0.3, 2.7, 0.4, 14, 15, '#c98d50');
  },
});

defItem('meja_posyandu', {
  name: 'Meja Posyandu', cat: 'kota', w: 2, d: 1, h: 22, buyable: false, interact: 'posyandu',
  desc: 'Meja 5 langkah posyandu: pendaftaran, penimbangan, pencatatan KMS, penyuluhan, pelayanan.',
  draw(P) {
    P.box(0.05, 0.15, 1.95, 0.85, 0, 16, '#f4f6fa', { right: '#d0d8e0' });
    P.fl(0.1, 1.9, 0.85, 2, 14, '#e8eef4');
    P.box(0.3, 0.3, 0.9, 0.7, 16, 17, '#ffd84d');
    P.box(1.1, 0.3, 1.7, 0.7, 16, 18, '#7fd0a0');
    P.box(1.15, 0.35, 1.3, 0.5, 18, 22, '#4f82d8');
  },
});

defItem('dacin', {
  name: 'Timbangan Dacin', cat: 'kota', w: 1, d: 1, h: 60, buyable: false, interact: 'posyandu',
  desc: 'Dacin untuk menimbang balita (sarung timbang menggantung).',
  draw(P) {
    P.box(0.1, 0.1, 0.18, 0.18, 0, 56, '#8a5a35');
    P.box(0.82, 0.82, 0.9, 0.9, 0, 56, '#8a5a35');
    P.box(0.1, 0.1, 0.9, 0.9, 56, 58, '#8a5a35');
    P.box(0.48, 0.48, 0.52, 0.52, 36, 56, '#4a525a');
    P.box(0.3, 0.45, 0.7, 0.55, 40, 42, '#9aa3ae');
    P.box(0.35, 0.35, 0.65, 0.65, 18, 30, '#ff8fb5', { top: '#ffb0cc' });
  },
});
