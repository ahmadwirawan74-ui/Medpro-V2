
/* ===================================================================
 * 01 — UTILITAS: matematika, RNG, warna, canvas, font pixel, ikon
 * =================================================================== */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];

function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function weightedPick(items, weightFn, rng) {
  const r = rng || Math.random;
  let total = 0;
  for (const it of items) total += weightFn(it);
  let x = r() * total;
  for (const it of items) {
    x -= weightFn(it);
    if (x <= 0) return it;
  }
  return items[items.length - 1];
}

function fmtNum(n) {
  return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function fmtClock(mins) {
  const m = Math.floor(mins) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
}

/* ---------- Warna ---------- */
const _rgbCache = new Map();
function hexToRgb(hex) {
  let c = _rgbCache.get(hex);
  if (c) return c;
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _rgbCache.set(hex, c);
  return c;
}
function rgbToHex(r, g, b) {
  const t = (v) => {
    const s = clamp(Math.round(v), 0, 255).toString(16);
    return s.length < 2 ? '0' + s : s;
  };
  return '#' + t(r) + t(g) + t(b);
}
const _shadeCache = new Map();
/** amt > 0 mencerahkan (menuju putih), amt < 0 menggelapkan (menuju hitam/ungu gelap). */
function shade(hex, amt) {
  const key = hex + amt;
  let r = _shadeCache.get(key);
  if (r) return r;
  const [R, G, B] = hexToRgb(hex);
  if (amt >= 0) {
    r = rgbToHex(R + (255 - R) * amt, G + (255 - G) * amt, B + (248 - B) * amt);
  } else {
    const k = -amt;
    // gelap sedikit kebiruan/ungu agar bayangan terasa hangat ala pixel-art
    r = rgbToHex(R * (1 - k) + 30 * k, G * (1 - k) + 18 * k, B * (1 - k) + 40 * k);
  }
  _shadeCache.set(key, r);
  return r;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
function rgba(hex, alpha) {
  const c = hexToRgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')';
}

/* ---------- Canvas ---------- */
function makeCanvas(w, h, gpu) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const ctx = gpu ? c.getContext('2d') : c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  return c;
}

function flipCanvas(src) {
  const c = makeCanvas(src.width, src.height);
  const ctx = c.getContext('2d');
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

/** Menambahkan garis tepi 1px di sekeliling piksel yang tidak transparan. */
function addOutline(canvas, color, diagonal) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const src = new Uint8ClampedArray(d);
  const [r, g, b] = hexToRgb(color);
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] > 0) continue;
      let n = A(x - 1, y) > 60 || A(x + 1, y) > 60 || A(x, y - 1) > 60 || A(x, y + 1) > 60;
      if (!n && diagonal) n = A(x - 1, y - 1) > 60 || A(x + 1, y - 1) > 60 || A(x - 1, y + 1) > 60 || A(x + 1, y + 1) > 60;
      if (n) {
        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = b;
        d[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * 5.11 (Pixel Clinic 5): garis tepi SELEKTIF + sorot tepi.
 * - Garis tepi mengikuti warna benda di sebelahnya (gelap & sedikit berwarna) — tidak lagi hitam seragam,
 *   sehingga benda terlihat lebih halus seperti pixel-art buatan tangan.
 * - Sorot tepi (rim light) pada tepi atas/kiri (arah cahaya game) dan bayang tipis di tepi bawah.
 * Dipakai sprite benda (buildIsoSprite) & karakter (getCharSprite); hasilnya di-cache.
 */
function polishOutline(canvas, color, o) {
  o = o || {};
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const src = new Uint8ClampedArray(d);
  const [or, og, ob] = hexToRgb(color || OUTLINE_COL);
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]);
  const rim = o.rim == null ? 0.16 : o.rim;
  const low = o.low == null ? 0.12 : o.low;
  const tint = o.tint == null ? 0.42 : o.tint;
  if (rim > 0 || low > 0) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3] < 200) continue;
        const up = A(x, y - 1) < 60;
        const lf = A(x - 1, y) < 60;
        if (up || lf) {
          const k = up && lf ? rim * 1.25 : up ? rim : rim * 0.6;
          d[i] = d[i] + (255 - d[i]) * k;
          d[i + 1] = d[i + 1] + (255 - d[i + 1]) * k;
          d[i + 2] = d[i + 2] + (255 - d[i + 2]) * k;
        } else if (low > 0 && A(x, y + 1) < 60) {
          d[i] *= 1 - low;
          d[i + 1] *= 1 - low;
          d[i + 2] *= 1 - low * 0.6;
        }
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] > 0) continue;
      let j = -1;
      if (A(x + 1, y) > 60) j = (y * w + x + 1) * 4;
      else if (A(x - 1, y) > 60) j = (y * w + x - 1) * 4;
      else if (A(x, y + 1) > 60) j = ((y + 1) * w + x) * 4;
      else if (A(x, y - 1) > 60) j = ((y - 1) * w + x) * 4;
      if (j < 0) continue;
      // warna tepi = campuran garis gelap dasar dengan warna tetangga yang digelapkan
      d[i] = or + (src[j] * 0.3 - or) * tint;
      d[i + 1] = og + (src[j + 1] * 0.3 - og) * tint;
      d[i + 2] = ob + (src[j + 2] * 0.34 - ob) * tint;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function alphaMask(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  return m;
}

/* ---------- Font pixel 5 baris ---------- */
const PIXEL_FONT = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '##.', '.##'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  0: ['###', '#.#', '#.#', '#.#', '###'],
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['##.', '..#', '.#.', '#..', '###'],
  3: ['##.', '..#', '.#.', '..#', '##.'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '##.', '..#', '##.'],
  6: ['.##', '#..', '###', '#.#', '###'],
  7: ['###', '..#', '.#.', '.#.', '.#.'],
  8: ['###', '#.#', '###', '#.#', '###'],
  9: ['###', '#.#', '###', '..#', '##.'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '-': ['...', '...', '###', '...', '...'],
  '!': ['#', '#', '#', '.', '#'],
  '?': ['##.', '..#', '.#.', '...', '.#.'],
  ':': ['.', '#', '.', '#', '.'],
  '.': ['.', '.', '.', '.', '#'],
  ',': ['.', '.', '.', '#', '#'],
  '%': ['#.#', '..#', '.#.', '#..', '#.#'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  "'": ['#', '#', '.', '.', '.'],
  '(': ['.#', '#.', '#.', '#.', '.#'],
  ')': ['#.', '.#', '.#', '.#', '#.'],
  '*': ['...', '#.#', '.#.', '#.#', '...'],
  '<': ['.#.#.', '#####', '#####', '.###.', '..#..'],
  '&': ['.##..', '#..#.', '.##..', '#..##', '.##.#'],
  '>': ['#..', '##.', '###', '##.', '#..'],
  x: ['...', '#.#', '.#.', '#.#', '...'],
  ' ': ['..', '..', '..', '..', '..'],
};

function fontGlyph(ch) {
  return PIXEL_FONT[ch] || PIXEL_FONT[ch.toUpperCase()] || PIXEL_FONT['?'];
}
function pixelTextWidth(str) {
  let w = 0;
  for (const ch of str) w += fontGlyph(ch)[0].length + 1;
  return Math.max(0, w - 1);
}
const _textCache = new Map();
/** Menghasilkan sprite teks pixel (dengan outline opsional) yang di-cache. */
function pixelTextSprite(str, color, outline) {
  const key = str + '|' + color + '|' + (outline || '');
  let c = _textCache.get(key);
  if (c) return c;
  const w = pixelTextWidth(str) + 2;
  c = makeCanvas(w, 7);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  let x = 1;
  for (const ch of str) {
    const g = fontGlyph(ch);
    for (let r = 0; r < 5; r++) {
      const row = g[r];
      for (let k = 0; k < row.length; k++) if (row[k] === '#') ctx.fillRect(x + k, 1 + r, 1, 1);
    }
    x += g[0].length + 1;
  }
  if (outline) addOutline(c, outline, true);
  if (_textCache.size > 400) _textCache.clear();
  _textCache.set(key, c);
  return c;
}
function drawPixelText(ctx, str, x, y, color, outline, align) {
  const s = pixelTextSprite(str, color, outline);
  let dx = Math.round(x);
  if (align === 'center') dx = Math.round(x - s.width / 2);
  else if (align === 'right') dx = Math.round(x - s.width);
  ctx.drawImage(s, dx, Math.round(y));
  return s.width;
}

/* ---------- Ikon pixel 9x9 (gelembung, HUD, dll.) ---------- */
const ICON_PAL = {
  k: '#2b1d22', w: '#ffffff', g: '#c9c9d3', G: '#8d8d99', r: '#e5484d', R: '#a3262d',
  b: '#5aa7ee', B: '#2f6bb6', y: '#ffd84d', Y: '#d39a24', e: '#5fcf62', E: '#2d8a3e',
  p: '#ff8fb5', P: '#d8577f', o: '#f39a3d', O: '#b8611d', n: '#9a6338', N: '#5e3a22',
  v: '#a77fe0', V: '#6b4bb0', c: '#8be3e0', s: '#ffe0c0', t: '#3fb6b0',
};
const ICONS = {
  thermo: ['...kkk...', '...kwk...', '...krk...', '...krk...', '...krk...', '..kkrkk..', '..krrrk..', '..krRrk..', '...kkk...'],
  flu: ['....k....', '...kbk...', '...kbk...', '..kbbbk..', '..kbwbk..', '.kbwbbbk.', '.kbbbbBk.', '..kbBBk..', '...kkk...'],
  battery: ['.........', '.........', 'kkkkkkkk.', 'krrkgggkk', 'krrkgggkk', 'krrkgggkk', 'kkkkkkkk.', '.........', '.........'],
  poison: ['..kkkkk..', '.keeeeek.', 'kekeeekek', 'keeeeeeek', 'keekkkeek', 'kekeeekek', '.keeeeek.', '..kkkkk..', '.........'],
  bone: ['.........', '.........', '.kk...kk.', 'kwwkkkwwk', '.kwwwwwk.', 'kwwkkkwwk', '.kk...kk.', '.........', '.........'],
  heart: ['.........', '.kk...kk.', 'kppk.kppk', 'kpwppppPk', 'kppppppPk', '.kppppPk.', '..kpPPk..', '...kPk...', '....k....'],
  angry: ['.........', '.kk...kk.', 'krrk.krrk', '.krrkrrk.', '..k...k..', '.krrkrrk.', 'krrk.krrk', '.kk...kk.', '.........'],
  question: ['..kkkkk..', '.kwwwwwk.', '.kwkkkwk.', '..k..kwk.', '....kwk..', '...kwk...', '...kkk...', '...kwk...', '...kkk...'],
  check: ['.........', '.......kk', '......kek', '.kk..keEk', 'keek.keEk', '.keekeEk.', '..keeEk..', '...kEk...', '....k....'],
  coin: ['..kkkkk..', '.kyyyyyk.', 'kyywwyyYk', 'kyywyyyYk', 'kyyyyyyYk', 'kyyyyyyYk', 'kyyyyyYYk', '.kYYYYYk.', '..kkkkk..'],
  star: ['....k....', '...kyk...', '...kyk...', 'kkkkyykkk', 'kyyyyyyyk', '.kyyyyyk.', '..kyykyk.', '.kyk.kyk.', '.kk...kk.'],
  bolt: ['....kkk..', '...kyyk..', '..kyyk...', '.kyyyykk.', '.kkkyyyk.', '...kyyk..', '..kyyk...', '..kyk....', '..kk.....'],
  xp: ['.........', 'kkkkkkkkk', 'kvkvkvvvk', 'kvkvkvkvk', 'kvvvkvvvk', 'kvkvkvkkk', 'kvkvkvkk.', 'kkkkkkk..', '.........'],
  sun: ['....k....', '.k.kyk.k.', '..kyyyk..', '.kyyyyyk.', 'kyyyyyyyk', '.kyyyyyk.', '..kyyyk..', '.k.kyk.k.', '....k....'],
  moon: ['...kkk...', '..kyyk...', '.kyyk....', '.kyyk....', '.kyyk....', '.kyyyk...', '..kyyykk.', '...kkkk..', '.........'],
  cal: ['.k.....k.', 'kkkkkkkkk', 'krrrrrrrk', 'kkkkkkkkk', 'kwwwwwwwk', 'kwkwkwkwk', 'kwwwwwwwk', 'kwkwkwwwk', 'kkkkkkkkk'],
  zzz: ['kkkkk....', '...k.....', '..k......', '.k.......', 'kkkkkkkk.', '......k..', '.....k...', '....k....', '...kkkkk.'],
  med: ['...kkk...', '..kgggk..', '...kkk...', '..krrrk..', '.krwrwrk.', '.krrrrrk.', '.krwwwrk.', '.krrrrrk.', '..kkkkk..'],
  bag: ['...kkk...', '..k...k..', '.kkkkkkk.', 'knnnnnnnk', 'knnkkknnk', 'knnkykknk', 'knnnnnnnk', 'kNNNNNNNk', '.kkkkkkk.'],
  house: ['....k....', '...krk...', '..krrrk..', '.krrrrrk.', 'kkkkkkkkk', '.kwwkwwk.', '.kwwknnk.', '.kwwknnk.', '.kkkkkkk.'],
  cross: ['...kkk...', '...krk...', '...krk...', 'kkkkrkkkk', 'krrrrrrrk', 'kkkkrkkkk', '...krk...', '...krk...', '...kkk...'],
  mail: ['.........', 'kkkkkkkkk', 'kkwwwwwkk', 'kwkwwwkwk', 'kwwkwkwwk', 'kwwwkwwwk', 'kwwwwwwwk', 'kkkkkkkkk', '.........'],
  note: ['.kkkkkk..', '.kwwwwkk.', '.kwkkkwk.', '.kwwwwwk.', '.kwkkkwk.', '.kwwwwwk.', '.kwkkwwk.', '.kwwwwwk.', '.kkkkkkk.'],
  skill: ['....k....', '...kek...', '..keeek..', '.keeeeek.', 'kkkeeekkk', '..keEek..', '..keEek..', '..keEek..', '..kkkkk..'],
  cozy: ['.........', '..kk.kk..', '.kppkppk.', '.kpppppk.', '..kpppk..', 'kkkkpkkkk', 'knnnknnnk', 'knnnnnnnk', 'kkkkkkkkk'],
  sound: ['....k....', '...kk..k.', 'kkkwk.k..', 'kwwwk..k.', 'kwwwk.k.k', 'kwwwk..k.', 'kkkwk.k..', '...kk..k.', '....k....'],
  mute: ['....k....', '...kk....', 'kkkwk....', 'kwwwkr.r.', 'kwwwk.r..', 'kwwwkr.r.', 'kkkwk....', '...kk....', '....k....'],
  menu: ['.........', 'kkkkkkkkk', 'kwwwwwwwk', 'kkkkkkkkk', 'kwwwwwwwk', 'kkkkkkkkk', 'kwwwwwwwk', 'kkkkkkkkk', '.........'],
  hammer: ['.kkkkk...', 'kGgggGk..', 'kGgggGk..', '.kkkkkk..', '...knk...', '...knk...', '...knk...', '...knk...', '...kkk...'],
  cart: ['k........', 'kk.......', '.kkkkkkkk', '.kwwwwwwk', '.kwwwwwk.', '.kkkkkkk.', '..k...k..', '.kGk.kGk.', '..k...k..'],
  shirt: ['.........', '.kkk.kkk.', 'kbbbkbbbk', 'kbbbbbbbk', '.kkbbbkk.', '..kbbbk..', '..kbbbk..', '..kbbbk..', '..kkkkk..'],
  drink: ['....kk...', '...kk....', '.kkkkkkk.', '.kbbbbbk.', '.kbwbbbk.', '.kbbbbbk.', '.kbbbbbk.', '.kBBBBBk.', '..kkkkk..'],
  paw: ['.k.....k.', 'kok...kok', '.k.k.k.k.', '..kok.k..', '...k.....', '..kkkkk..', '.kooooook', '.kooooook', '..kkkkk..'],
  book: ['.........', 'kkkk.kkkk', 'kwwwkwwwk', 'kwkwkwkwk', 'kwwwkwwwk', 'kwkwkwkwk', 'kwwwkwwwk', 'kkkkkkkkk', '.........'],
  stomach: ['..kkk....', '..kpk....', '..kpkkkk.', '.kppppppk', '.kppwpppk', '.kpppppPk', '.kppppPk.', '..kPPPk..', '...kkk...'],
  lungs: ['....k....', '...kgk...', '.kkkgkkk.', 'kpppkpppk', 'kpwpkpppk', 'kpppkpppk', 'kppPkPppk', 'kpPk.kPpk', '.kk...kk.'],
  brain: ['..kkkkk..', '.kpppppk.', 'kppkpkppk', 'kpkpppkpk', 'kppppkppk', 'kpkppppPk', '.kPPkPPk.', '..kk.kk..', '.........'],
  eye: ['.........', '...kkk...', '.kkwwwkk.', 'kwwbbbwwk', 'kwbbkbbwk', 'kwwbbbwwk', '.kkwwwkk.', '...kkk...', '.........'],
  ear: ['..kkkk...', '.kssssk..', 'ksskkssk.', 'ksk..ksk.', 'kssk.ksk.', '.ksskssk.', '..kssssk.', '...kkkk..', '.........'],
  rash: ['.........', '.kkkkkkk.', 'ksssrsssk', 'ksrsssrsk', 'ksssrsssk', 'ksrsssssk', 'kssrssrsk', '.kkkkkkk.', '.........'],
  drop: ['....k....', '...krk...', '...krk...', '..krrrk..', '.krwrrrk.', '.krwrrrk.', '.krrrrRk.', '..kRRRk..', '...kkk...'],
  flask: ['...kkk...', '...kwk...', '...kwk...', '..kwwwk..', '.kwwwwwk.', '.kebebek.', 'kebeeebek', 'keeeeeeek', '.kkkkkkk.'],
  xray: ['kkkkkkkkk', 'kBBBBBBBk', 'kBwwBBBBk', 'kBBwwBBBk', 'kBBBwwBBk', 'kBBBBwwBk', 'kBBBBBwBk', 'kBBBBBBBk', 'kkkkkkkkk'],
  clip: ['..kkkkk..', '.knkgknk.', '.kwwwwwk.', '.kwkkkwk.', '.kwwwwwk.', '.kwkkkwk.', '.kwwwwwk.', '.kwkkwwk.', '.kkkkkkk.'],
  siren: ['....k....', '.k..k..k.', '..k...k..', '...kkk...', '..krrrk..', '..krwrk..', '.krrrrrk.', 'kkkkkkkkk', 'kgggggggk'],
  bed: ['.........', 'k........', 'k.kk.....', 'kkwwkkkkk', 'kwwbbbbbk', 'kkkkkkkkk', 'k.......k', 'k.......k', '.........'],
  pill: ['.........', '....kkk..', '...krrrk.', '..krrwrk.', '.kwwkrk..', 'kwwwwk...', 'kwwwk....', '.kkk.....', '.........'],
  wound: ['.........', '.....kkk.', '....ksssk', '...kspsk.', '..kspspk.', '.kspsk...', 'ksssk....', '.kkk.....', '.........'],
  bell: ['....k....', '...kyk...', '..kyyyk..', '..kywyk..', '.kyyyyyk.', '.kyyyyYk.', 'kkkkkkkkk', '...kYk...', '....k....'],
  map: ['kkkkkkkkk', 'keeekbbbk', 'keeekbbbk', 'kkkkkkkkk', 'kyyykrrrk', 'kyyykrrrk', 'kkkkkkkkk', 'kgggggggk', 'kkkkkkkkk'],
  excl: ['...kkk...', '..kyyyk..', '..kyyyk..', '..kyyyk..', '...kyk...', '...kyk...', '....k....', '...kyk...', '...kkk...'],
  music: ['.....kkk.', '.....kvvk', '.....kvkk', '.....kvk.', '.....kvk.', '..kkkkvk.', '.kvvvvvk.', '.kvvvVk..', '..kkkk...'],
  sweat: ['....k....', '...kck...', '..kcck...', '..kccck..', '.kwcccck.', '.kwccccbk', '.kccccbk.', '..kcbbk..', '...kkk...'],
  dots: ['.........', '.........', '.........', '.........', '.kk.kk.kk', '.kk.kk.kk', '.........', '.........', '.........'],
  trophy: ['kkkkkkkkk', 'kyyyyyyyk', 'kkyyyyykk', '.kyyyyYk.', '..kyyYk..', '...kYk...', '...kYk...', '..kkkkk..', '..kYYYk..'],
  rain: ['..kkkkk..', '.kgggggk.', 'kgwggggGk', 'kGGGGGGGk', '.kkkkkkk.', '.kb.kb.kb', 'kb.kb.kb.', '.........', '.........'],
  game: ['.........', '.kkkkkkk.', 'kgggggggk', 'kgkggggrk', 'kkkkgggyk', 'kgkgggggk', 'kgggkgkgk', '.kkk.kkk.', '.........'],
};

const _iconCache = new Map();
function iconSprite(name, tint) {
  const key = name + '|' + (tint || '');
  let c = _iconCache.get(key);
  if (c) return c;
  const map = ICONS[name] || ICONS.question;
  c = makeCanvas(9, 9);
  const ctx = c.getContext('2d');
  for (let y = 0; y < 9; y++) {
    const row = map[y];
    for (let x = 0; x < 9; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      let col = ICON_PAL[ch];
      if (tint && ch !== 'k' && ch !== 'w') col = ch === ch.toUpperCase() ? shade(tint, -0.3) : tint;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  _iconCache.set(key, c);
  return c;
}

/** Membuat elemen <canvas> kecil berisi ikon pixel untuk dipakai di UI DOM. */
function iconEl(name, size, tint) {
  const src = iconSprite(name, tint);
  const c = document.createElement('canvas');
  c.width = 9;
  c.height = 9;
  c.className = 'pcl-icon';
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);
  const s = (size || 18) + 'px';
  c.style.width = s;
  c.style.height = s;
  return c;
}
