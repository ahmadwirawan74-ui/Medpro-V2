
/* ===================================================================
 * 03 — MESIN ISOMETRIK PIXEL-PERFECT
 * Proyeksi: x = (a - b) * 16,  y = (a + b) * 8 - z   (ubin 32x16 px)
 * Semua bidang digambar per-baris / per-kolom piksel sehingga garis
 * diagonal 2:1 selalu tajam (tanpa anti-aliasing).
 * =================================================================== */

const OUTLINE_COL = '#2a1c24';

function isoX(a, b) {
  return (a - b) * 16;
}
function isoY(a, b, z) {
  return (a + b) * 8 - (z || 0);
}
function screenToIso(x, y) {
  return { a: (x / 16 + y / 8) / 2, b: (y / 8 - x / 16) / 2 };
}

class Painter {
  constructor(ctx, ox, oy, flip) {
    this.ctx = ctx;
    this.ox = ox;
    this.oy = oy;
    this.flip = !!flip;
    this.alpha = 1;
  }
  rect(x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    if (this.flip) x = 2 * this.ox - x - w;
    this.ctx.fillStyle = c;
    this.ctx.fillRect(x, y, w, h);
  }
  pix(x, y, c) {
    this.rect(x, y, 1, 1, c);
  }
  /** titik layar (tanpa mirror) untuk koordinat dunia lokal */
  pt(a, b, z) {
    return [this.ox + (a - b) * 16, this.oy + (a + b) * 8 - (z || 0)];
  }
  /** Bidang horizontal (lantai/atas) persegi [a0,a1)x[b0,b1) pada ketinggian z. */
  top(a0, b0, a1, b1, z, c) {
    const ox = this.ox;
    const oy = this.oy;
    const y0 = Math.floor(oy + (a0 + b0) * 8 - z) - 1;
    const y1 = Math.ceil(oy + (a1 + b1) * 8 - z) + 1;
    for (let py = y0; py <= y1; py++) {
      const Y = (py + 0.5 - oy + z) / 8;
      const xmin = Math.max(2 * a0 - Y, Y - 2 * b1);
      const xmax = Math.min(2 * a1 - Y, Y - 2 * b0);
      if (xmax <= xmin) continue;
      const p0 = Math.ceil(ox + 16 * xmin - 0.5);
      const p1 = Math.floor(ox + 16 * xmax - 0.5);
      if (p1 >= p0) this.rect(p0, py, p1 - p0 + 1, 1, c);
    }
  }
  /** Bidang vertikal menghadap kiri-bawah (bidang b = konstan), a di [a0,a1), z di [z0,z1). */
  fl(a0, a1, b, z0, z1, c) {
    const ox = this.ox;
    const oy = this.oy;
    const p0 = Math.ceil(ox + 16 * (a0 - b) - 0.5);
    const p1 = Math.ceil(ox + 16 * (a1 - b) - 0.5) - 1;
    let runX = 0;
    let runY0 = 0;
    let runY1 = 0;
    let runW = 0;
    for (let px = p0; px <= p1; px++) {
      const X = (px + 0.5 - ox) / 16;
      const T = oy + (X + 2 * b) * 8;
      const ys = Math.floor(T - z1 - 0.5) + 1;
      const ye = Math.floor(T - z0 - 0.5);
      if (runW && ys === runY0 && ye === runY1) {
        runW++;
        continue;
      }
      if (runW && runY1 >= runY0) this.rect(runX, runY0, runW, runY1 - runY0 + 1, c);
      runX = px;
      runY0 = ys;
      runY1 = ye;
      runW = 1;
    }
    if (runW && runY1 >= runY0) this.rect(runX, runY0, runW, runY1 - runY0 + 1, c);
  }
  /** Bidang vertikal menghadap kanan-bawah (bidang a = konstan), b di [b0,b1), z di [z0,z1). */
  fr(b0, b1, a, z0, z1, c) {
    const ox = this.ox;
    const oy = this.oy;
    const p0 = Math.floor(ox + 16 * (a - b1) - 0.5) + 1;
    const p1 = Math.floor(ox + 16 * (a - b0) - 0.5);
    let runX = 0;
    let runY0 = 0;
    let runY1 = 0;
    let runW = 0;
    for (let px = p0; px <= p1; px++) {
      const X = (px + 0.5 - ox) / 16;
      const T = oy + (2 * a - X) * 8;
      const ys = Math.floor(T - z1 - 0.5) + 1;
      const ye = Math.floor(T - z0 - 0.5);
      if (runW && ys === runY0 && ye === runY1) {
        runW++;
        continue;
      }
      if (runW && runY1 >= runY0) this.rect(runX, runY0, runW, runY1 - runY0 + 1, c);
      runX = px;
      runY0 = ys;
      runY1 = ye;
      runW = 1;
    }
    if (runW && runY1 >= runY0) this.rect(runX, runY0, runW, runY1 - runY0 + 1, c);
  }
  /** Balok dengan 3 sisi terlihat; warna atas/kiri/kanan otomatis dari warna dasar. */
  box(a0, b0, a1, b1, z0, z1, c, o) {
    o = o || {};
    const left = o.left || c;
    const right = o.right || shade(c, -0.2);
    const topc = o.top || shade(c, 0.14);
    if (z1 > z0) {
      this.fr(b0, b1, a1, z0, z1, right);
      this.fl(a0, a1, b1, z0, z1, left);
    }
    if (!o.noTop) this.top(a0, b0, a1, b1, z1, topc);
    if (o.hl) {
      // garis sorot tipis di tepi depan atas
      this.top(a0, b1 - 0.0625, a1, b1, z1, shade(topc, 0.25));
    }
  }
  /** Elips/bulatan di ruang layar (koordinat absolut, tanpa mirror). */
  ellipse(cx, cy, rx, ry, c) {
    for (let y = -ry; y <= ry; y++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      if (w > 0) this.rect(Math.round(cx - w), Math.round(cy + y), w * 2, 1, c);
    }
  }
  /** Gumpalan daun/semak pixel dengan bayangan (untuk tanaman & pohon). */
  foliage(cx, cy, rx, ry, seed, pal) {
    const rng = mulberry32(seed);
    const [c0, c1, c2, c3] = pal;
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (d > 1) continue;
        const edge = d > 0.72;
        if (edge && rng() < 0.45) continue;
        const shadeV = (x / rx) * 0.5 + (y / ry) * 0.7 + (rng() - 0.5) * 0.5;
        const col = shadeV < -0.45 ? c3 : shadeV < 0.05 ? c2 : shadeV < 0.55 ? c1 : c0;
        this.rect(Math.round(cx + x), Math.round(cy + y), 1, 1, col);
      }
    }
  }
  /** Daun berbentuk tetes (monstera/kaktus). */
  leaf(cx, cy, len, dirx, diry, w, col, colD) {
    for (let i = 0; i <= len; i++) {
      const t = i / len;
      const ww = Math.max(0, Math.round(w * Math.sin(Math.PI * Math.min(1, t * 1.1))));
      const x = Math.round(cx + dirx * i);
      const y = Math.round(cy + diry * i);
      this.rect(x - ww, y, ww * 2 + 1, 1, col);
      if (ww > 1) this.rect(x + ww - 1, y, 1, 1, colD);
    }
  }
  /**
   * Teks pixel pada bidang dinding.
   * plane 'L' = dinding kanan (bidang b tetap, teks turun ke kanan),
   * plane 'R' = dinding kiri (bidang a tetap, teks naik ke kanan).
   * (a, b, z) = titik kiri-atas teks.
   */
  wallText(str, a, b, z, plane, color, outline) {
    const [sx, sy] = this.pt(a, b, z);
    const x0 = Math.round(sx);
    // Huruf 3x5 terlalu kecil untuk dimiringkan per kolom: goresan mendatarnya patah dan papan nama tak terbaca.
    // Tiap huruf digambar tegak, lalu seluruh huruf turun mengikuti kemiringan dinding.
    if (!outline && !this.flip) {
      let x = 0;
      for (const ch of str) {
        const lebar = fontGlyph(ch)[0].length;
        const dy = Math.floor((x + 1 + lebar / 2) / 2);
        this.ctx.drawImage(pixelTextSprite(ch, color), x0 + x, Math.round(sy) + (plane === 'L' ? dy : -dy));
        x += lebar + 1;
      }
      return;
    }
    const spr = pixelTextSprite(str, color, outline);
    for (let col = 0; col < spr.width; col++) {
      const dy = plane === 'L' ? Math.floor((col + 1) / 2) : -Math.floor((col + 1) / 2);
      let dx = x0 + col;
      if (this.flip) dx = 2 * this.ox - dx - 1;
      this.ctx.drawImage(spr, col, 0, 1, spr.height, dx, Math.round(sy) + dy, 1, spr.height);
    }
  }
}

/* ---------- Cache sprite ---------- */
const SPRITE_CACHE = new Map();

/** Render sebuah definisi objek isometrik ke canvas (dengan outline), opsional dicerminkan. */
function buildIsoSprite(key, w, d, h, pad, drawFn, flip, outline) {
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  const padX = pad || 0;
  const cw = (w + d) * 16 + 6 + padX * 2;
  const ch = (w + d) * 8 + h + 8;
  const ox = d * 16 + 3 + padX;
  const oy = h + 4;
  let cv = makeCanvas(cw, ch);
  const ctx = cv.getContext('2d');
  const P = new Painter(ctx, ox, oy, false);
  drawFn(P);
  if (outline !== false) polishOutline(cv, outline || OUTLINE_COL);
  let oxx = ox;
  if (flip) {
    cv = flipCanvas(cv);
    oxx = cw - ox;
  }
  s = { canvas: cv, ox: oxx, oy, w: cw, h: ch, mask: null };
  SPRITE_CACHE.set(key, s);
  return s;
}

function spriteHit(s, x, y) {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return false;
  if (!s.mask) s.mask = alphaMask(s.canvas);
  return s.mask[(y | 0) * s.w + (x | 0)] === 1;
}

/* ---------- Pathfinding A* pada grid ubin ---------- */
function findPath(W, H, blocked, sa, sb, goals, allowGoalBlocked, drive65=false) {
  const idx = (a, b) => b * W + a;
  const goalSet = new Set();
  for (const g of goals) if (g[0] >= 0 && g[1] >= 0 && g[0] < W && g[1] < H) goalSet.add(idx(g[0], g[1]));
  if (!goalSet.size) return null;
  const start = idx(sa, sb);
  if (goalSet.has(start)) return [[sa, sb]];
  const hFn = (a, b) => {
    let best = 1e9;
    for (const g of goals) best = Math.min(best, Math.max(Math.abs(g[0] - a), Math.abs(g[1] - b)));
    return best;
  };
  const open = [start];
  const g = new Map([[start, 0]]);
  const f = new Map([[start, hFn(sa, sb)]]);
  const came = new Map();
  const closed = new Set();
  const isFree = (a, b) => {
    if (a < 0 || b < 0 || a >= W || b >= H) return false;
    const i = idx(a, b);
    if (allowGoalBlocked && goalSet.has(i)) return true;
    return !blocked[i];
  };
  let iter = 0;
  while (open.length && iter++ < (drive65?W*H:4000)) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (f.get(open[i]) < f.get(open[bi])) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (goalSet.has(cur)) {
      const path = [];
      let c = cur;
      while (c !== undefined) {
        path.push([c % W, Math.floor(c / W)]);
        c = came.get(c);
      }
      return path.reverse();
    }
    closed.add(cur);
    const ca = cur % W;
    const cb = Math.floor(cur / W);
    for (let da = -1; da <= 1; da++) {
      for (let db = -1; db <= 1; db++) {
        if (!da && !db) continue;
        const na = ca + da;
        const nb = cb + db;
        if (!isFree(na, nb)) continue;
        if (da && db && (!isFree(ca + da, cb) || !isFree(ca, cb + db))) continue;
        const ni = idx(na, nb);
        if (closed.has(ni)) continue;
        let cost=da&&db?1.414:1;
        if(drive65){
          const tile=cityTile(na,nb);
          if(tile!==CT.ROAD&&tile!==CT.CROSS)cost*=tile===CT.PLAZA||tile===CT.PATH?3:5;
          else if(da&&db)cost+=.35;
          else if((da&&[19,20,39,40].includes(nb)&&Math.sign(da)!==(nb%2?-1:1))||(db&&[23,24].includes(na)&&Math.sign(db)!==(na%2?-1:1)))cost+=2
        }
        const ng = g.get(cur) + cost;
        if (!g.has(ni) || ng < g.get(ni)) {
          g.set(ni, ng);
          f.set(ni, ng + hFn(na, nb));
          came.set(ni, cur);
          if (!open.includes(ni)) open.push(ni);
        }
      }
    }
  }
  return null;
}
