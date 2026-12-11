/* ===================================================================
 * 05c — ITEM RUMAH BARU (5.0): beranimasi & bisa dipakai
 *   Mesin kopi, jam kakek (jarum ikut jam game), pemutar piringan hitam
 *   (ganti musik), kandang hamster, teleskop, lampu lava, papan tulis
 *   (kuis), mesin arcade (Pusat Latihan), kasur kucing, pohon cemara
 *   berlampu, air mancur mini, meja gaming, piala emas, buket bunga.
 * =================================================================== */

/** Diperbarui game tiap frame (dipakai animasi item). */
let PCL_TIME_MIN = 480;
let PCL_MUSIC_ON = false;

defItem('coffee_machine', {
  name: 'Mesin Kopi', cat: 'dapur', w: 1, d: 1, h: 42, price: 300, cozy: 3,
  interact: 'coffee', desc: 'Secangkir kopi hangat: +15 energi (2× sehari). Uapnya mengepul!',
  draw(P) {
    const w = '#b9783f';
    P.box(0.08, 0.12, 0.92, 0.88, 0, 22, w, { top: '#e9e2d6', hl: true });
    P.fl(0.14, 0.86, 0.88, 3, 19, shade(w, 0.08));
    P.fl(0.47, 0.53, 0.88, 4, 18, shade(w, -0.2));
    P.box(0.18, 0.2, 0.82, 0.62, 22, 40, '#3a3f52', { top: '#4a5066' });
    P.fl(0.24, 0.76, 0.62, 30, 38, '#c9d1da');
    P.fl(0.3, 0.5, 0.62, 33, 36, '#2a2a33');
    P.box(0.44, 0.6, 0.56, 0.7, 30, 33, '#9aa3ae');
    P.box(0.4, 0.66, 0.6, 0.84, 22, 23, '#7d8792');
    P.box(0.42, 0.68, 0.58, 0.82, 23, 27, '#ffffff', { top: '#6b3f22' });
  },
  anim(ctx, P, t) {
    const k = (t * 1.2) % 1;
    for (let i = 0; i < 2; i++) {
      const kk = (k + i * 0.5) % 1;
      const [x, y] = P.pt(0.5, 0.75, 28 + kk * 12);
      const a = (1 - kk) * 0.75;
      P.rect(Math.round(x + Math.sin(t * 3 + i * 2) * 1.5), Math.round(y), 1, 2, 'rgba(255,255,255,' + a.toFixed(2) + ')');
    }
    const [bx, by] = P.pt(0.7, 0.62, 35);
    P.rect(Math.round(bx), Math.round(by), 1, 1, Math.floor(t * 2) % 2 ? '#5fcf62' : '#2d8a3e');
  },
});

defItem('grandfather_clock', {
  name: 'Jam Kakek', cat: 'dekor', w: 1, d: 1, h: 64, price: 420, cozy: 5,
  interact: 'clock', desc: 'Jam antik berdentang; jarumnya mengikuti waktu game.',
  draw(P) {
    const w = '#6e3f24';
    P.box(0.2, 0.22, 0.8, 0.72, 0, 60, w, { top: '#8a5232' });
    P.box(0.16, 0.18, 0.84, 0.76, 0, 4, shade(w, -0.15));
    P.box(0.16, 0.18, 0.84, 0.76, 44, 47, shade(w, 0.1));
    P.box(0.24, 0.26, 0.76, 0.68, 60, 63, shade(w, 0.12));
    P.fl(0.28, 0.72, 0.72, 8, 40, '#2a1a14');
    P.fl(0.32, 0.68, 0.72, 10, 38, '#3a2a20');
    flCircle(P, 0.5, 0.72, 53, 6, '#e9d8a6');
    flCircle(P, 0.5, 0.72, 53, 5, '#fbf3dc');
  },
  anim(ctx, P, t) {
    // pendulum
    const sw = Math.sin(t * 2.6) * 0.09;
    const [px, py] = P.pt(0.5, 0.73, 37);
    const [ex, ey] = P.pt(0.5 + sw, 0.73, 18);
    const n = 8;
    for (let i = 0; i <= n; i++) P.rect(Math.round(px + ((ex - px) * i) / n), Math.round(py + ((ey - py) * i) / n), 1, 1, '#d3a23a');
    P.ellipse(Math.round(ex), Math.round(ey) + 1, 2, 2, '#ffd84d');
    // jarum jam
    const m = PCL_TIME_MIN % 1440;
    const [cx, cy] = P.pt(0.5, 0.73, 53);
    const hand = (ang, len, col) => {
      for (let i = 1; i <= len; i++) P.rect(Math.round(cx + Math.sin(ang) * i), Math.round(cy - Math.cos(ang) * i), 1, 1, col);
    };
    hand(((m % 60) / 60) * Math.PI * 2, 4, '#2a2230');
    hand((((m / 60) % 12) / 12) * Math.PI * 2, 3, '#a3262d');
  },
});

defItem('record_player', {
  name: 'Pemutar Piringan Hitam', cat: 'dekor', w: 1, d: 1, h: 30, price: 380, cozy: 5,
  interact: 'music', desc: 'Putar lagu: Chiptune Santai, Lo-fi Hujan, atau Keroncong Piksel.',
  draw(P) {
    const w = '#8a5a35';
    P.box(0.1, 0.14, 0.9, 0.86, 0, 18, w, { top: '#a8703f', hl: true });
    P.fl(0.16, 0.84, 0.86, 3, 15, shade(w, 0.1));
    P.fl(0.2, 0.42, 0.86, 6, 12, '#5a3a22');
    P.fl(0.58, 0.8, 0.86, 6, 12, '#5a3a22');
    P.box(0.14, 0.18, 0.86, 0.82, 18, 21, '#2a2a33', { top: '#3a3a44' });
  },
  anim(ctx, P, t) {
    const on = PCL_MUSIC_ON;
    const [cx, cy] = P.pt(0.46, 0.5, 21.5);
    P.ellipse(Math.round(cx), Math.round(cy), 9, 5, '#15151c');
    P.ellipse(Math.round(cx), Math.round(cy), 6, 3, '#24242e');
    P.ellipse(Math.round(cx), Math.round(cy), 3, 2, '#e5484d');
    const a = on ? t * 4 : 0.6;
    for (let i = 0; i < 2; i++) {
      const aa = a + i * Math.PI;
      P.rect(Math.round(cx + Math.cos(aa) * 6), Math.round(cy + Math.sin(aa) * 3), 1, 1, '#4a4a58');
    }
    // lengan jarum
    const [ax, ay] = P.pt(0.78, 0.3, 23);
    for (let i = 0; i <= 6; i++) P.rect(Math.round(ax - i * 1.1), Math.round(ay + i * 0.55), 1, 1, '#c7d0da');
    if (on) {
      const k = (t * 0.7) % 1;
      const [nx, ny] = P.pt(0.4, 0.4, 28 + k * 14);
      const col = 'rgba(167,127,224,' + (1 - k).toFixed(2) + ')';
      P.rect(Math.round(nx + Math.sin(t * 2) * 2), Math.round(ny), 2, 2, col);
      P.rect(Math.round(nx + Math.sin(t * 2) * 2) + 1, Math.round(ny) - 4, 1, 4, col);
    }
  },
});

defItem('hamster_cage', {
  name: 'Kandang Hamster', cat: 'dekor', w: 1, d: 1, h: 28, price: 260, cozy: 4,
  interact: 'hamster', desc: 'Si Gembul berlari di rodanya. Beri makan: hati senang & +3 energi.',
  draw(P) {
    P.box(0.1, 0.18, 0.9, 0.84, 0, 5, '#5aa7ee', { top: '#e8d9a8' });
    P.box(0.14, 0.22, 0.86, 0.8, 5, 6, '#e8d9a8');
    for (let i = 0; i <= 8; i++) {
      const a = 0.12 + i * 0.095;
      P.fl(a, a + 0.03, 0.84, 5, 24, 'rgba(201,209,218,0.9)');
    }
    P.box(0.1, 0.18, 0.9, 0.84, 24, 26, '#5aa7ee', { top: '#7fc0f5' });
    P.box(0.62, 0.5, 0.76, 0.64, 5, 8, '#e5484d');
  },
  anim(ctx, P, t) {
    const night = PCL_TIME_MIN % 1440 > 1260 || PCL_TIME_MIN % 1440 < 330;
    const [cx, cy] = P.pt(0.36, 0.55, 14);
    // roda
    P.ellipse(Math.round(cx), Math.round(cy), 6, 6, '#c9d1da');
    P.ellipse(Math.round(cx), Math.round(cy), 5, 5, '#f4f6f8');
    const sp = night ? 0 : t * 7;
    for (let i = 0; i < 3; i++) {
      const a = sp + (i * Math.PI * 2) / 3;
      P.rect(Math.round(cx + Math.cos(a) * 4), Math.round(cy + Math.sin(a) * 4), 1, 1, '#9aa3ae');
    }
    // hamster
    const bob = night ? 0 : Math.round(Math.sin(t * 14));
    const hx = Math.round(cx) - 2;
    const hy = Math.round(cy) + 2 + bob;
    P.rect(hx, hy, 5, 3, '#e8a25a');
    P.rect(hx + 1, hy - 1, 3, 1, '#e8a25a');
    P.rect(hx + 3, hy, 2, 2, '#fff1dc');
    P.rect(hx + 4, hy, 1, 1, '#2b2233');
    if (night && Math.floor(t * 0.8) % 2) P.rect(hx + 6, hy - 5, 2, 1, '#ffffff');
  },
});

defItem('telescope', {
  name: 'Teleskop', cat: 'dekor', w: 1, d: 1, h: 46, price: 520, cozy: 4,
  interact: 'stargaze', desc: 'Malam hari: amati bintang (+12 XP sekali sehari).',
  draw(P) {
    const [bx, by] = P.pt(0.5, 0.5, 22);
    const leg = (dx, dy) => {
      const [x, y] = P.pt(0.5 + dx, 0.5 + dy, 0);
      const n = 16;
      for (let i = 0; i <= n; i++) P.rect(Math.round(bx + ((x - bx) * i) / n), Math.round(by + ((y - by) * i) / n), 1, 1, '#4a4f62');
    };
    leg(-0.35, 0.1);
    leg(0.3, 0.25);
    leg(0.05, -0.35);
    // tabung
    for (let i = 0; i < 20; i++) {
      const x = bx - 9 + i;
      const y = by - 2 - Math.round(i * 0.75);
      P.rect(x, y, 2, 4, i > 16 ? '#e9eef5' : i % 6 === 0 ? '#c9d1da' : '#3a5ab0');
    }
    P.rect(bx - 11, by + 1, 3, 3, '#2a2a33');
    P.rect(bx - 1, by - 1, 3, 3, '#c9a24a');
  },
});

defItem('lava_lamp', {
  name: 'Lampu Lava', cat: 'dekor', w: 1, d: 1, h: 30, price: 140, cozy: 3,
  desc: 'Gumpalan lilin warna-warni naik-turun. Hangat di malam hari.',
  light: { a: 0.5, b: 0.6, z: 16, r: 40, col: '#ff8fb5', glow: true },
  draw(P) {
    P.box(0.36, 0.38, 0.64, 0.66, 0, 6, '#3a3a44', { top: '#4a4a56' });
    P.box(0.38, 0.4, 0.62, 0.64, 6, 24, 'rgba(255,170,200,0.55)', { top: 'rgba(255,200,220,0.7)', right: 'rgba(230,120,160,0.6)' });
    P.box(0.4, 0.42, 0.6, 0.62, 24, 27, '#3a3a44');
  },
  anim(ctx, P, t) {
    for (let i = 0; i < 3; i++) {
      const z = 8 + ((Math.sin(t * 0.7 + i * 2.1) + 1) / 2) * 13;
      const [x, y] = P.pt(0.5, 0.64, z);
      const r = i === 1 ? 2 : 1;
      P.ellipse(Math.round(x + (i - 1) * 1.5), Math.round(y), r + 1, r, i === 2 ? '#ffd84d' : '#ff5d8f');
    }
  },
});

defItem('whiteboard', {
  name: 'Papan Tulis Belajar', cat: 'dekor', w: 1, d: 1, h: 50, price: 220, cozy: 2,
  interact: 'quiz', desc: 'Main Kuis Kilat Diagnosis dari rumah.',
  draw(P) {
    P.box(0.2, 0.46, 0.26, 0.56, 0, 30, '#7d8792');
    P.box(0.74, 0.46, 0.8, 0.56, 0, 30, '#7d8792');
    P.box(0.08, 0.44, 0.92, 0.58, 22, 48, '#c9d1da', { top: '#e9eef5' });
    P.fl(0.12, 0.88, 0.58, 24, 46, '#fbfdff');
    // coretan: EKG & jantung
    const pts = [[0.16, 34], [0.26, 34], [0.3, 40], [0.34, 30], [0.38, 34], [0.5, 34]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a0, z0] = pts[i];
      const [a1, z1] = pts[i + 1];
      for (let k = 0; k <= 6; k++) {
        const a = a0 + ((a1 - a0) * k) / 6;
        const z = Math.round(z0 + ((z1 - z0) * k) / 6);
        P.fl(a, a + 0.03, 0.58, z, z + 1, '#e5484d');
      }
    }
    P.fl(0.6, 0.82, 0.58, 40, 41, '#2f6bb6');
    P.fl(0.6, 0.76, 0.58, 37, 38, '#2f6bb6');
    P.fl(0.6, 0.8, 0.58, 34, 35, '#2f6bb6');
    P.fl(0.6, 0.7, 0.58, 28, 29, '#5fae48');
    P.box(0.12, 0.58, 0.88, 0.66, 23, 24, '#9aa3ae');
  },
});

defItem('arcade', {
  name: 'Mesin Arcade Medis', cat: 'dekor', w: 1, d: 1, h: 56, price: 900, cozy: 6,
  interact: 'arcade', desc: 'Main semua mini-game Pusat Latihan dari rumah.',
  light: { a: 0.5, b: 0.8, z: 38, r: 46, col: '#9f7bff', glow: true },
  draw(P) {
    const c = '#5a3fb0';
    P.box(0.14, 0.16, 0.86, 0.84, 0, 50, c, { top: '#7a5fd0' });
    P.fl(0.18, 0.82, 0.84, 30, 46, '#1a1430');
    P.box(0.14, 0.84, 0.86, 0.96, 20, 24, '#7a5fd0', { top: '#9a80ea' });
    P.fl(0.2, 0.8, 0.84, 47, 50, '#ffd84d');
    P.fl(0.2, 0.8, 0.84, 4, 16, shade(c, -0.15));
    P.fl(0.44, 0.56, 0.84, 6, 9, '#ffd84d');
  },
  anim(ctx, P, t) {
    const [x0, y0] = P.pt(0.22, 0.84, 44);
    // layar mini: garis EKG berjalan
    const W = 10;
    for (let i = 0; i < W; i++) {
      const ph = (i + Math.floor(t * 10)) % 10;
      const z = ph === 4 ? -5 : ph === 5 ? 3 : ph === 3 ? 1 : 0;
      P.rect(Math.round(x0 + i), Math.round(y0 + 6 + z + i * 0.5), 1, 1, '#58f08c');
    }
    const [bx, by] = P.pt(0.36, 0.9, 24);
    P.rect(Math.round(bx), Math.round(by), 2, 1, Math.floor(t * 3) % 2 ? '#e5484d' : '#ff9a9a');
    const [cx, cy] = P.pt(0.62, 0.9, 24);
    P.rect(Math.round(cx), Math.round(cy), 2, 1, '#5aa7ee');
  },
});

defItem('cat_bed', {
  name: 'Kasur Kucing', cat: 'dekor', w: 1, d: 1, h: 10, price: 160, cozy: 3, solid: false,
  interact: 'catbed', desc: 'Si Oren akan mampir & tidur di rumah saat sore–malam.',
  draw(P) {
    const [x, y] = P.pt(0.5, 0.5, 0);
    P.ellipse(Math.round(x), Math.round(y), 11, 6, '#7a4e9a');
    P.ellipse(Math.round(x), Math.round(y) - 2, 11, 6, '#a58ad6');
    P.ellipse(Math.round(x), Math.round(y) - 1, 8, 4, '#f4e6ff');
    P.ellipse(Math.round(x) + 1, Math.round(y), 6, 3, '#e9d8f8');
  },
});

defItem('xmas_tree', {
  name: 'Pohon Cemara Berlampu', cat: 'dekor', w: 1, d: 1, h: 62, pad: 6, price: 450, cozy: 7,
  desc: 'Pohon cemara dengan lampu kelap-kelip & bintang di puncak.',
  light: { a: 0.5, b: 0.5, z: 30, r: 54, col: '#ffd890', glow: true },
  draw(P) {
    const [x, y] = P.pt(0.5, 0.5, 0);
    P.box(0.34, 0.34, 0.66, 0.66, 0, 6, '#c0392b', { top: '#e5484d' });
    P.rect(Math.round(x) - 1, Math.round(y) - 12, 3, 8, '#6e3f24');
    const tiers = [[12, 10, 14], [9, 22, 12], [6, 32, 10]];
    for (const [r, h, hh] of tiers) {
      for (let k = 0; k < hh; k++) {
        const w = Math.round(r * (k / hh) + 1);
        const yy = Math.round(y) - h - hh + k;
        P.rect(Math.round(x) - w, yy, w * 2 + 1, 1, k % 3 === 0 ? '#2f7a3a' : '#3f9a4a');
        P.rect(Math.round(x) + Math.round(w * 0.4), yy, Math.max(1, Math.round(w * 0.6)), 1, '#2a6a33');
      }
    }
  },
  anim(ctx, P, t) {
    const [x, y] = P.pt(0.5, 0.5, 0);
    const cols = ['#ff5d6c', '#ffd84d', '#5aa7ee', '#ff8fb5', '#7fffd4'];
    const lights = [[-7, -26], [5, -24], [-4, -20], [8, -17], [-9, -14], [2, -30], [-5, -36], [4, -38], [-2, -43], [6, -34], [-8, -31], [0, -22]];
    lights.forEach(([dx, dy], i) => {
      const on = Math.floor(t * 2 + i * 0.7) % 3 !== 0;
      if (on) P.rect(Math.round(x) + dx, Math.round(y) + dy, 1, 1, cols[i % cols.length]);
    });
    const tw = Math.floor(t * 2) % 2;
    const sx = Math.round(x);
    const sy = Math.round(y) - 50;
    P.rect(sx - 1, sy, 3, 1, '#ffe27a');
    P.rect(sx, sy - 1, 1, 3, '#ffe27a');
    if (tw) {
      P.rect(sx - 2, sy, 1, 1, '#fff6c0');
      P.rect(sx + 2, sy, 1, 1, '#fff6c0');
      P.rect(sx, sy - 2, 1, 1, '#fff6c0');
    }
  },
});

defItem('fountain', {
  name: 'Air Mancur Mini', cat: 'dekor', w: 1, d: 1, h: 30, price: 480, cozy: 5,
  desc: 'Gemericik air yang menenangkan.',
  draw(P) {
    P.box(0.08, 0.08, 0.92, 0.92, 0, 7, '#9a9488', { top: '#c9c2b2' });
    P.top(0.16, 0.16, 0.84, 0.84, 7, '#5aa7ee');
    P.top(0.22, 0.22, 0.6, 0.5, 7, '#7fc0f5');
    P.box(0.42, 0.42, 0.58, 0.58, 7, 18, '#b9b2a2');
    P.box(0.32, 0.32, 0.68, 0.68, 18, 21, '#c9c2b2', { top: '#5aa7ee' });
  },
  anim(ctx, P, t) {
    const [cx, cy] = P.pt(0.5, 0.5, 24);
    for (let i = 0; i < 6; i++) {
      const k = (t * 1.3 + i / 6) % 1;
      const ang = (i / 6) * Math.PI * 2;
      const r = k * 8;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r * 0.5 - Math.sin(k * Math.PI) * 6 + k * 8;
      P.rect(Math.round(x), Math.round(y), 1, 1, 'rgba(220,240,255,' + (1 - k * 0.6).toFixed(2) + ')');
    }
    const [rx, ry] = P.pt(0.5, 0.5, 7);
    const rr = Math.round(3 + ((t * 2) % 1) * 6);
    P.rect(Math.round(rx) - rr, Math.round(ry) + 3, rr * 2, 1, 'rgba(255,255,255,0.35)');
  },
});

defItem('gaming_desk', {
  name: 'Meja Gaming RGB', cat: 'meja', w: 2, d: 1, h: 40, price: 700, cozy: 6,
  interact: 'game', desc: 'Main game sebentar untuk melepas penat: +10 energi (sekali sehari).',
  light: { a: 1, b: 0.6, z: 30, r: 44, col: '#9f7bff' },
  draw(P) {
    const c = '#2a2a33';
    P.box(0.06, 0.12, 1.94, 0.88, 18, 21, c, { top: '#3a3a44', hl: true });
    P.box(0.1, 0.16, 0.2, 0.84, 0, 18, c);
    P.box(1.8, 0.16, 1.9, 0.84, 0, 18, c);
    P.box(0.55, 0.22, 1.45, 0.34, 21, 38, '#1a1a22', { top: '#2a2a33' });
    P.fl(0.6, 1.4, 0.34, 23, 36, '#0f1830');
    P.box(0.95, 0.28, 1.05, 0.4, 21, 23, '#3a3a44');
    P.box(0.5, 0.5, 1.3, 0.72, 21, 22, '#3a3a44');
    P.box(1.45, 0.55, 1.62, 0.7, 21, 22, '#3a3a44');
  },
  anim(ctx, P, t) {
    const hue = (k) => ['#ff5d6c', '#ffd84d', '#5fcf62', '#5aa7ee', '#c07ae8'][Math.floor(t * 3 + k) % 5];
    for (let i = 0; i < 8; i++) {
      const a = 0.52 + i * 0.1;
      const [x, y] = P.pt(a, 0.61, 22);
      P.rect(Math.round(x), Math.round(y), 2, 1, hue(i * 0.3));
    }
    P.fl(0.06, 1.94, 0.88, 17, 18, hue(0));
    // layar game
    const [sx, sy] = P.pt(0.7, 0.34, 33);
    for (let i = 0; i < 9; i++) {
      const ph = (i + Math.floor(t * 8)) % 9;
      P.rect(Math.round(sx + i), Math.round(sy + 2 + (ph < 3 ? 1 : 0) + i * 0.5), 1, 1, ph === 4 ? '#ffd84d' : '#5fcf62');
    }
  },
});

defItem('trophy_gold', {
  name: 'Piala Emas Dokter Andal', cat: 'dekor', w: 1, d: 1, h: 36, buyable: false, cozy: 6,
  desc: 'Hadiah pencapaian "Dokter Andal" (100 kasus).',
  draw(P) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 8, '#4a3a33', { top: '#5c4840' });
    P.box(0.36, 0.36, 0.64, 0.64, 8, 11, '#c9a24a');
    P.box(0.45, 0.45, 0.55, 0.55, 11, 18, '#d6a92a');
    P.box(0.34, 0.34, 0.66, 0.66, 18, 30, '#ffd84d', { top: '#fff0a0' });
    P.box(0.26, 0.45, 0.34, 0.55, 22, 28, '#e0b030');
    P.box(0.66, 0.45, 0.74, 0.55, 22, 28, '#e0b030');
    P.fl(0.4, 0.6, 0.7, 2, 6, '#ffd84d');
  },
  anim(ctx, P, t) {
    if ((t * 0.8) % 1 > 0.25) return;
    const [x, y] = P.pt(0.42, 0.66, 27);
    P.rect(Math.round(x), Math.round(y) - 1, 1, 3, '#ffffff');
    P.rect(Math.round(x) - 1, Math.round(y), 3, 1, '#ffffff');
  },
});

defItem('gift_flowers', {
  name: 'Buket Bunga Terima Kasih', cat: 'dekor', w: 1, d: 1, h: 24, buyable: false, cozy: 3,
  desc: 'Oleh-oleh dari pasien yang sembuh. Bisa dipajang di rumah.',
  draw(P) {
    P.box(0.38, 0.38, 0.62, 0.62, 0, 10, 'rgba(180,220,245,0.75)', { top: '#5aa7ee' });
    const [x, y] = P.pt(0.5, 0.5, 10);
    const fl = [[-4, -6, '#ff8fb5'], [3, -8, '#ffd84d'], [0, -11, '#e5484d'], [-2, -3, '#ffffff'], [4, -4, '#c07ae8'], [-5, -10, '#ff8fb5']];
    for (const [dx, dy] of fl) P.rect(Math.round(x) + Math.round(dx / 2), Math.round(y) + dy + 2, 1, -dy - 2, '#4f8f3a');
    for (const [dx, dy, c] of fl) {
      P.rect(Math.round(x) + dx - 1, Math.round(y) + dy, 3, 2, c);
      P.rect(Math.round(x) + dx, Math.round(y) + dy - 1, 1, 1, c);
      P.rect(Math.round(x) + dx, Math.round(y) + dy, 1, 1, '#fff3b0');
    }
  },
});
