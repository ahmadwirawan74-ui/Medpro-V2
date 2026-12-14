/* ===================================================================
 * 11b — LATAR PEMANDANGAN (5.0)
 *   Pengganti latar polos: langit sesuai waktu (pagi/siang/sore/malam),
 *   matahari/bulan, bintang, awan berjalan pelan, perbukitan & kota di
 *   kejauhan, padang rumput, dan pelataran + pepohonan di sekitar gedung.
 *   Semua lapisan statis di-cache ke kanvas; per frame hanya beberapa
 *   drawImage + awan/bintang.
 * =================================================================== */

const SKY_PAL = {
  pagi: { sky: ['#78b0e2', '#9cc5ea', '#c3dcef', '#e8e4d8', '#fbdcb0'], hillB: '#a9c9b4', hillF: '#86b78f', city: '#9fb9cc', win: '#f4f1e6', grass: ['#8fc46c', '#86bd63', '#7db45b'], sun: '#fff3c9', halo: '#ffe7b0' },
  siang: { sky: ['#58a5e2', '#73b6ea', '#97caf0', '#bde0f5', '#dcf0fa'], hillB: '#9fc7ae', hillF: '#7db487', city: '#a7c2d6', win: '#eef6fb', grass: ['#8cc66a', '#83bf61', '#7ab658'], sun: '#fffbe8', halo: '#fff3c4' },
  sore: { sky: ['#4b4a8c', '#74589b', '#b86f93', '#e8937a', '#ffc489'], hillB: '#a98399', hillF: '#7f6b84', city: '#8e7aa0', win: '#ffd48a', grass: ['#93a85d', '#8aa055', '#81974e'], sun: '#ffb46a', halo: '#ffd39a' },
  malam: { sky: ['#0a1130', '#101a3f', '#16234d', '#1d2c5c', '#26386b'], hillB: '#1d2a47', hillF: '#16213a', city: '#222c4c', win: '#ffd98a', grass: ['#2b4636', '#284131', '#253c2d'], sun: '#f1eed8', halo: '#9aa6d8' },
};

/** Langit bergradasi berpita (gaya pixel) dengan dithering di batas pita. */
function renderSkyCanvas(phase, w, h) {
  const P = SKY_PAL[phase] || SKY_PAL.siang;
  const cv = makeCanvas(w, h);
  const ctx = cv.getContext('2d');
  const stops = P.sky;
  const bands = 14;
  const colAt = (t) => {
    const x = Math.min(0.999, Math.max(0, t)) * (stops.length - 1);
    const i = Math.floor(x);
    return mixHex(stops[i], stops[i + 1], x - i);
  };
  const bandH = h / bands;
  for (let i = 0; i < bands; i++) {
    const y0 = Math.round(i * bandH);
    const y1 = Math.round((i + 1) * bandH);
    ctx.fillStyle = colAt(i / (bands - 1));
    ctx.fillRect(0, y0, w, y1 - y0);
    if (i < bands - 1) {
      // dithering 2 baris: campuran ke pita berikutnya
      ctx.fillStyle = colAt((i + 1) / (bands - 1));
      for (let x = 0; x < w; x += 2) ctx.fillRect(x + ((y1 - 1) & 1), y1 - 1, 1, 1);
      for (let x = 0; x < w; x += 4) ctx.fillRect(x + 1, y1 - 2, 1, 1);
    }
  }
  return cv;
}

/** Perbukitan dua lapis + siluet kota/desa; lebar dapat diulang (tile). */
function renderHillsCanvas(phase, w, kind) {
  const P = SKY_PAL[phase] || SKY_PAL.siang;
  const H = 72;
  const cv = makeCanvas(w, H);
  const ctx = cv.getContext('2d');
  const rng = mulberry32(kind === 'kota' ? 4242 : 777);
  const ridge = (base, amp, f1, f2, ph, col) => {
    ctx.fillStyle = col;
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const y = Math.round(base - amp * (0.6 * Math.sin(t * f1 + ph) + 0.4 * Math.sin(t * f2 + ph * 1.7)));
      ctx.fillRect(x, y, 1, H - y);
    }
  };
  ridge(30, 12, 2, 5, 0.6, P.hillB);
  // siluet bangunan di kejauhan
  if (kind === 'kota') {
    let x = 0;
    while (x < w) {
      const bw = 6 + Math.floor(rng() * 12);
      const bh = 10 + Math.floor(rng() * 26);
      const gap = 1 + Math.floor(rng() * 4);
      ctx.fillStyle = P.city;
      ctx.fillRect(x, H - 20 - bh, bw, bh + 20);
      if (rng() < 0.3) ctx.fillRect(x + Math.floor(bw / 2), H - 23 - bh, 1, 3);
      ctx.fillStyle = P.win;
      for (let yy = H - 17 - bh; yy < H - 22; yy += 4) for (let xx = x + 2; xx < x + bw - 1; xx += 3) if (rng() < (phase === 'malam' ? 0.45 : 0.25)) ctx.fillRect(xx, yy, 1, 1);
      x += bw + gap;
    }
  } else {
    // rumah-rumah kecil & pepohonan desa
    let x = 4;
    while (x < w) {
      if (rng() < 0.55) {
        const bw = 7 + Math.floor(rng() * 5);
        ctx.fillStyle = shade(P.hillF, -0.08);
        ctx.fillRect(x, H - 28, bw, 10);
        ctx.fillStyle = shade(P.hillF, -0.18);
        for (let k = 0; k < 4; k++) ctx.fillRect(x - 1 + k, H - 29 - k, bw + 2 - 2 * k, 1);
        if (phase === 'malam' || phase === 'sore') {
          ctx.fillStyle = P.win;
          ctx.fillRect(x + 2, H - 25, 1, 2);
        }
        x += bw + 3 + Math.floor(rng() * 8);
      } else {
        const r = 3 + Math.floor(rng() * 3);
        ctx.fillStyle = shade(P.hillF, -0.12);
        for (let yy = -r; yy <= r; yy++) {
          const ww = Math.round(Math.sqrt(r * r - yy * yy));
          ctx.fillRect(x + r - ww, H - 24 - r + yy, ww * 2, 1);
        }
        x += r * 2 + 2 + Math.floor(rng() * 6);
      }
    }
  }
  ridge(48, 8, 3, 7, 2.1, P.hillF);
  return cv;
}

/** Sprite awan pixel (3 bentuk). */
function cloudSprite(i, phase) {
  const key = 'CLOUD|' + i + '|' + phase;
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  const shapes = [
    [[6, 4, 5], [13, 2, 6], [21, 4, 5], [13, 6, 10]],
    [[5, 3, 4], [11, 1, 5], [17, 3, 4], [11, 5, 8]],
    [[7, 4, 6], [16, 2, 7], [26, 4, 6], [16, 6, 12]],
  ];
  const sh = shapes[i % shapes.length];
  const W = 36;
  const Hh = 14;
  const cv = makeCanvas(W, Hh);
  const ctx = cv.getContext('2d');
  const top = phase === 'gelap' ? '#c3c9d2' : phase === 'gelapM' ? '#343a52' : phase === 'sore' ? '#ffe6dc' : '#ffffff';
  const bot = phase === 'gelap' ? '#98a1ae' : phase === 'gelapM' ? '#272c40' : phase === 'sore' ? '#f2b9b4' : '#dbe9f5';
  for (const [cx, cy, r] of sh) {
    for (let y = -r; y <= r; y++) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y)) * 1.35);
      ctx.fillStyle = y > r * 0.35 ? bot : top;
      ctx.fillRect(cx - w + 2, cy + y + 4, w * 2, 1);
    }
  }
  s = { canvas: cv };
  SPRITE_CACHE.set(key, s);
  return s;
}

/** Pelataran & pepohonan di sekitar gedung (koordinat dunia, digambar sebelum ruangan). */
function renderSceneGround(sceneId, phase) {
  const def = SCENE_DEFS[sceneId];
  const W = def.W;
  const H = def.H;
  const M = 3;
  const minX = isoX(-M, H + M) - 40;
  const maxX = isoX(W + M, -M) + 40;
  const minY = isoY(-M, -M, 0) - 90;
  const maxY = isoY(W + M, H + M, 0) + 20;
  const cw = maxX - minX;
  const ch = maxY - minY;
  const cv = makeCanvas(cw, ch);
  const ctx = cv.getContext('2d');
  const ox = -minX;
  const oy = -minY;
  const P = new Painter(ctx, ox, oy, false);
  const night = phase === 'malam';
  const pal = SKY_PAL[phase] || SKY_PAL.siang;
  const g = pal.grass;
  const z = -SLAB;
  const rng = mulberry32(sceneId.length * 131 + W * 17 + H);
  // rumput di sekitar gedung (menyatu dengan padang)
  for (let a = -M; a < W + M; a++) {
    for (let b = -M; b < H + M; b++) {
      if (a >= -1 && a < W + 1 && b >= -1 && b < H + 1) continue;
      P.top(a, b, a + 1, b + 1, z, g[(a * 7 + b * 13 + 100) % 3]);
    }
  }
  // trotoar/paving mengelilingi gedung
  const pave = night ? ['#5d6273', '#565b6b'] : phase === 'sore' ? ['#d8c3b6', '#cdb7aa'] : ['#e7e2d8', '#dcd6ca'];
  for (let a = -1; a < W + 1; a++) {
    for (let b = -1; b < H + 1; b++) {
      if (a >= 0 && a < W && b >= 0 && b < H) continue;
      P.top(a, b, a + 1, b + 1, z, pave[(a + b + 100) % 2]);
      P.top(a + 0.0625, b + 0.0625, a + 0.9375, b + 0.9375, z, shade(pave[(a + b + 100) % 2], 0.05));
    }
  }
  // tepi trotoar
  P.top(-1, H + 1, W + 1, H + 1.125, z, shade(pave[0], -0.2));
  P.top(W + 1, -1, W + 1.125, H + 1.125, z, shade(pave[0], -0.2));
  // bunga & rumput kecil
  const flowers = night ? ['#c9c3e6', '#9fb0d6'] : ['#ffffff', '#ffd84d', '#ff8fb5', '#b79cff'];
  for (let i = 0; i < 70; i++) {
    const a = -M + rng() * (W + 2 * M);
    const b = -M + rng() * (H + 2 * M);
    if (a > -1.3 && a < W + 1.3 && b > -1.3 && b < H + 1.3) continue;
    const [x, y] = P.pt(a, b, z);
    if (rng() < 0.45) {
      P.rect(Math.round(x), Math.round(y) - 1, 1, 1, flowers[i % flowers.length]);
      P.rect(Math.round(x), Math.round(y), 1, 1, shade(g[0], -0.25));
    } else {
      P.rect(Math.round(x), Math.round(y) - 1, 1, 2, shade(g[1], -0.2));
      P.rect(Math.round(x) + 1, Math.round(y), 1, 1, shade(g[1], -0.2));
    }
  }
  // pohon & semak di belakang/samping gedung (aman digambar di belakang ruangan)
  const leaf = night ? ['#3e5a52', '#2f4a44', '#243b37', '#1a2c2a'] : phase === 'sore' ? ['#c9b46a', '#9fa057', '#7a8648', '#56633a'] : LEAF_PAL;
  const tree = (a, b, s) => {
    const [x, y] = P.pt(a, b, z);
    P.ellipse(Math.round(x) + 2, Math.round(y) + 1, 9 * s, 3 * s, 'rgba(0,0,0,0.18)');
    P.rect(Math.round(x) - 1, Math.round(y) - 16 * s, 3, 16 * s, night ? '#3b2c26' : '#7a5236');
    P.rect(Math.round(x) + 1, Math.round(y) - 16 * s, 1, 16 * s, night ? '#2b201c' : '#5e3e28');
    P.foliage(Math.round(x), Math.round(y) - 26 * s, Math.round(11 * s), Math.round(10 * s), Math.floor(a * 100 + b * 7), leaf);
    P.foliage(Math.round(x) + 5 * s, Math.round(y) - 20 * s, Math.round(7 * s), Math.round(6 * s), Math.floor(a * 31 + b * 3), leaf);
  };
  const bush = (a, b) => {
    const [x, y] = P.pt(a, b, z);
    P.foliage(Math.round(x), Math.round(y) - 4, 6, 4, Math.floor(a * 53 + b * 11), leaf);
  };
  const lamp = (a, b) => {
    const [x, y] = P.pt(a, b, z);
    P.rect(Math.round(x), Math.round(y) - 30, 1, 30, night ? '#3a3f52' : '#4a4f62');
    P.rect(Math.round(x) - 2, Math.round(y) - 33, 5, 3, night ? '#ffe7a3' : '#e9eef5');
    P.rect(Math.round(x) - 1, Math.round(y) - 34, 3, 1, '#3a3f52');
  };
  tree(-2.2, -2.0, 1.15);
  tree(W + 1.8, -1.6, 1);
  tree(-1.6, H + 1.8, 1);
  tree(W * 0.55, -2.4, 0.9);
  tree(-2.4, H * 0.5, 0.9);
  bush(W + 1.6, 1.2);
  bush(W + 1.8, 2.6);
  bush(1.3, H + 1.7);
  bush(2.8, H + 1.9);
  lamp(W + 1.5, -1.2);
  lamp(-1.2, H + 1.5);
  return { canvas: cv, ox, oy };
}

Object.assign(PixelClinicGame.prototype, {
  /** Latar pemandangan: langit, bukit, padang & pelataran gedung. */
  drawBackdrop(ctx) {
    const vw = this.vw;
    const vh = this.vh;
    const ph = this.phase;
    const sc = this.scene;
    const kind = sc.def.hospital || sc.def.town ? 'kota' : 'desa';
    // garis cakrawala mengikuti sudut belakang ruangan (sedikit di atas lantai belakang)
    let hz = this.offY + isoY(0, 0, 0) - 14;
    hz = Math.round(Math.max(vh * 0.2, Math.min(vh * 0.6, hz)));
    const skyH = Math.max(vh, 200);
    const sk = this._skyCache;
    if (!sk || sk.ph !== ph || sk.w !== vw || sk.h !== skyH || sk.kind !== kind) {
      this._skyCache = { ph, w: vw, h: skyH, kind, sky: renderSkyCanvas(ph, vw, skyH), hills: renderHillsCanvas(ph, vw + 256, kind) };
    }
    const S = this._skyCache;
    const pal = SKY_PAL[ph] || SKY_PAL.siang;
    this._hz = hz;
    const WX = this.wx || { cloud: 0, rain: 0, fog: 0 };
    const sunA = clamp(1 - WX.cloud * 1.15, 0, 1);
    // langit (bagian bawah kanvas langit = cakrawala)
    ctx.drawImage(S.sky, 0, hz - skyH);
    this.drawWeatherSky(ctx, hz);
    // matahari / bulan & bintang
    const calm = this.root.classList.contains('pcl-calm');
    ctx.globalAlpha = sunA;
    if (ph === 'malam') {
      const rng = mulberry32(99);
      for (let i = 0; i < 46; i++) {
        const x = Math.floor(rng() * vw);
        const y = Math.floor(rng() * Math.max(10, hz - 30));
        const tw = calm ? 1 : 0.55 + 0.45 * Math.sin(this.anim * (0.6 + (i % 5) * 0.25) + i);
        ctx.globalAlpha = Math.max(0.15, tw) * sunA;
        ctx.fillStyle = i % 7 === 0 ? '#ffe9b0' : '#e8ecff';
        ctx.fillRect(x, y, 1, 1);
        if (i % 11 === 0) {
          ctx.fillRect(x - 1, y, 3, 1);
          ctx.fillRect(x, y - 1, 1, 3);
        }
      }
      ctx.globalAlpha = sunA;
      const mx = Math.round(vw * 0.8);
      const my = Math.round(Math.max(18, hz * 0.3));
      ctx.fillStyle = rgba(pal.halo, 0.18);
      for (let r = 14; r >= 10; r -= 2) ctx.fillRect(mx - r, my - r + 2, r * 2, r * 2 - 4);
      ctx.fillStyle = pal.sun;
      for (let y = -6; y <= 6; y++) {
        const w = Math.round(Math.sqrt(36 - y * y));
        ctx.fillRect(mx - w, my + y, w * 2, 1);
      }
      ctx.fillStyle = mixHex(pal.sky[0], pal.sky[1], 0.6);
      for (let y = -6; y <= 6; y++) {
        const w = Math.round(Math.sqrt(36 - y * y));
        ctx.fillRect(mx - w + 4, my + y - 2, w * 2, 1);
      }
    } else {
      const sx = ph === 'pagi' ? Math.round(vw * 0.2) : ph === 'sore' ? Math.round(vw * 0.74) : Math.round(vw * 0.82);
      const sy = ph === 'siang' ? Math.round(Math.max(16, hz * 0.22)) : Math.round(hz - 26);
      const R = ph === 'sore' ? 11 : 8;
      ctx.fillStyle = rgba(pal.halo, 0.25);
      for (let y = -R - 6; y <= R + 6; y++) {
        const w = Math.round(Math.sqrt(Math.max(0, (R + 6) * (R + 6) - y * y)));
        ctx.fillRect(sx - w, sy + y, w * 2, 1);
      }
      ctx.fillStyle = pal.sun;
      for (let y = -R; y <= R; y++) {
        const w = Math.round(Math.sqrt(R * R - y * y));
        ctx.fillRect(sx - w, sy + y, w * 2, 1);
      }
    }
    ctx.globalAlpha = 1;
    // awan berjalan pelan (lebih banyak & kelabu saat mendung)
    {
      const grey = WX.cloud > 0.35;
      const n = ph === 'malam' ? (grey ? 6 : 0) : 5 + Math.round(WX.cloud * 6);
      const span = vw + 90;
      for (let i = 0; i < n; i++) {
        const sp = (1.2 + (i % 3) * 0.5) * (WX.rain > 0.5 ? 2 : 1);
        const base = (i * 0.23 + 0.07 + (i >= 5 ? 0.11 : 0)) * span;
        const x = Math.round(((base + (calm ? 0 : this.anim * sp)) % span) - 45);
        const y = Math.round(Math.max(4, hz * (0.12 + (i % 4) * 0.13) + (i >= 5 ? -6 : 0)) - 10);
        if (y > hz - 30) continue;
        ctx.globalAlpha = grey ? 0.95 : 0.9;
        ctx.drawImage(cloudSprite(i, grey ? (ph === 'malam' ? 'gelapM' : 'gelap') : ph).canvas, x, y);
      }
      ctx.globalAlpha = 1;
    }
    // pelangi setelah hujan reda
    {
      const w = this.st.wx;
      const t = this.st.time % 1440;
      if (w && w.e != null && ph !== 'malam' && t > w.e + 4 && t < w.e + 100 && WX.rain < 0.05 && this.wxFx()) {
        const k = Math.min(1, (t - w.e - 4) / 15) * Math.min(1, (w.e + 100 - t) / 25);
        const cols = ['#ff5d6c', '#ffa04d', '#ffe06a', '#7fe08a', '#6ab8ff', '#a68af0'];
        const cx = Math.round(vw * 0.64);
        const cy = hz + 30;
        const R0 = Math.round(Math.min(vw * 0.42, (hz + 30) * 0.95));
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, vw, hz);
        ctx.clip();
        ctx.globalAlpha = 0.32 * k;
        ctx.lineWidth = 3;
        cols.forEach((c, i) => {
          ctx.strokeStyle = c;
          ctx.beginPath();
          ctx.arc(cx, cy, R0 - i * 3, Math.PI, 2 * Math.PI);
          ctx.stroke();
        });
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
    // bukit & kota di kejauhan (paralaks halus)
    const px = -(((Math.round(this.offX * 0.12) % 256) + 256) % 256);
    ctx.drawImage(S.hills, px, hz - 70);
    // padang rumput sampai bawah layar
    const g = pal.grass;
    ctx.fillStyle = g[1];
    ctx.fillRect(0, hz, vw, vh - hz);
    ctx.fillStyle = g[2];
    for (let y = hz + 3, k = 2; y < vh; y += k, k = Math.min(9, k + 1)) ctx.fillRect(0, y, vw, 1);
    this.drawWeatherBack(ctx, hz);
    // pelataran & pepohonan sekitar gedung (dunia)
    if (!sc.ground || sc.groundPhase !== ph) {
      sc.ground = renderSceneGround(sc.id, ph);
      sc.groundPhase = ph;
    }
    ctx.drawImage(sc.ground.canvas, this.offX - sc.ground.ox, this.offY - sc.ground.oy);
    this.drawRainBehind(ctx);
  },
});
