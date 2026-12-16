/* ===================================================================
 * 13g — PIXEL CLINIC 5 (MedPro 5.11): MINI-GAME BARU (bagian 1)
 *   Pembantu bersama + Pilah Limbah Medis, Rantai Dingin Vaksin, Stok Opname FEFO.
 *   Setiap mini-game terbuka dari benda di dunia game (lihat 98e) & dari Pusat Latihan.
 * =================================================================== */
Object.assign(MG_INFO, {
  limbah: { name: 'Pilah Limbah Medis', sub: '6 warna wadah', icon: '🗑️', desc: 'Buang 8 limbah ke wadah yang tepat: kuning (infeksius & patologis), safety box (tajam), cokelat (farmasi & kimia), ungu (sitotoksik), merah (radioaktif), hitam (non-medis).', where: 'Tempat Limbah Medis di Laboratorium' },
  vaksin: { name: 'Rantai Dingin Vaksin', sub: 'Jaga 2–8°C & baca VVM', icon: '🧊', desc: 'Jaga suhu lemari es vaksin tetap 2–8°C saat pintu dibuka & listrik padam, lalu baca Vaccine Vial Monitor: vaksin mana yang masih boleh dipakai?', where: 'Lemari Es Vaksin di Farmasi' },
  fefo: { name: 'Stok Opname FEFO', sub: 'First Expired, First Out', icon: '📦', desc: 'Pisahkan obat kedaluwarsa ke karantina, lalu susun stok sesuai FEFO: yang paling dulu kedaluwarsa dikeluarkan lebih dulu.', where: 'Rak Obat di Farmasi' },
});

/* ---------- pembantu bersama ---------- */
function mgTap(cv, fn) {
  cv.style.cursor = 'pointer';
  cv.style.touchAction = 'manipulation';
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect();
    fn(((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * cv.height) / r.height, e);
  });
}
function mgKeyNum(code, n) {
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(code);
  if (!m) return -1;
  const k = +m[1] - 1;
  return k < n ? k : -1;
}
function mgFb(b, ok, title, text) {
  const fb = h('div', 'pcl-mg-fb ' + (ok ? 'pcl-mg-fb-ok' : 'pcl-mg-fb-bad'));
  fb.appendChild(h('div', 'pcl-strong', (ok ? '✓ ' : '✗ ') + title));
  if (text) fb.appendChild(h('div', 'pcl-small', text));
  b.appendChild(fb);
}
function mgNextBtn(g, b, label, fn) {
  const row = h('div', 'pcl-row pcl-center pcl-mg-endrow');
  row.appendChild(g.btn(label, 'pcl-btn-ok', fn));
  b.appendChild(row);
}
function mgHeadRow(b, left, right) {
  const head = h('div', 'pcl-row pcl-between pcl-mg-head');
  head.append(h('span', 'pcl-strong', left), h('span', 'pcl-small pcl-muted', right || ''));
  b.appendChild(head);
}
function pxR(ctx, x, y, w, hh, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(hh));
}
/** Kotak berbingkai gelap 1px. */
function pxBox(ctx, x, y, w, hh, c, edge) {
  pxR(ctx, x - 1, y - 1, w + 2, hh + 2, edge || OUTLINE_COL);
  pxR(ctx, x, y, w, hh, c);
}
function mgBg(ctx, W, H, top, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/* ======================= PILAH LIMBAH MEDIS ======================= */
const WASTE_BINS = [
  { id: 'kuning', n: 'Kantong kuning', s: 'Infeksius & patologis', c: '#f2c230' },
  { id: 'tajam', n: 'Safety box', s: 'Benda tajam', c: '#f7dc6f', box: true },
  { id: 'cokelat', n: 'Kantong cokelat', s: 'Farmasi & kimia', c: '#8a5a35' },
  { id: 'ungu', n: 'Kantong ungu', s: 'Sitotoksik', c: '#8b5fc7' },
  { id: 'merah', n: 'Kantong merah', s: 'Radioaktif', c: '#d8443c' },
  { id: 'hitam', n: 'Kantong hitam', s: 'Non-medis (domestik)', c: '#33363d' },
];
const WASTE_ITEMS = [
  { n: 'Kasa penuh darah', b: 'kuning', ic: 'kasa' },
  { n: 'Jarum suntik bekas', b: 'tajam', ic: 'jarum' },
  { n: 'Lanset cek gula darah', b: 'tajam', ic: 'lanset' },
  { n: 'Ampul kaca pecah', b: 'tajam', ic: 'ampul' },
  { n: 'Skalpel (pisau bedah) bekas', b: 'tajam', ic: 'pisau' },
  { n: 'Sarung tangan bekas merawat luka', b: 'kuning', ic: 'glove' },
  { n: 'Kateter urin bekas', b: 'kuning', ic: 'selang' },
  { n: 'Plasenta / jaringan tubuh', b: 'kuning', ic: 'jaringan' },
  { n: 'Masker bekas pasien TBC', b: 'kuning', ic: 'masker' },
  { n: 'Tablet obat kedaluwarsa', b: 'cokelat', ic: 'pil' },
  { n: 'Sisa reagen laboratorium', b: 'cokelat', ic: 'botol' },
  { n: 'Termometer raksa pecah', b: 'cokelat', ic: 'termo' },
  { n: 'Vial sisa obat kemoterapi', b: 'ungu', ic: 'vial' },
  { n: 'APD bekas menyiapkan sitostatika', b: 'ungu', ic: 'gloveu' },
  { n: 'Sumber radioaktif bekas terapi', b: 'merah', ic: 'rad' },
  { n: 'Sisa nasi bungkus pegawai', b: 'hitam', ic: 'makanan' },
  { n: 'Kardus kemasan cairan infus', b: 'hitam', ic: 'kardus' },
  { n: 'Botol air mineral kosong', b: 'hitam', ic: 'botolair' },
];
const WASTE_WHY = {
  kuning: 'Limbah infeksius (terkena darah/cairan tubuh) & patologis (jaringan tubuh) → kantong KUNING berlambang biohazard.',
  tajam: 'Benda tajam (jarum, lanset, skalpel, ampul pecah) → SAFETY BOX tahan tusuk; jangan menutup kembali jarum (no recapping), isi maksimal ¾.',
  cokelat: 'Limbah farmasi (obat kedaluwarsa) & kimia (reagen, raksa) → kantong/wadah COKELAT.',
  ungu: 'Limbah sitotoksik (obat kemoterapi & APD yang terpapar) → kantong UNGU.',
  merah: 'Limbah radioaktif → kantong/wadah MERAH berlambang radioaktif, dikelola khusus.',
  hitam: 'Limbah non-medis/domestik (sisa makanan, kardus, botol bersih) → kantong HITAM.',
};
function drawWasteIcon(ctx, ic, x, y, s) {
  s = s || 1;
  const R = (dx, dy, w, hh, c) => pxR(ctx, x + dx * s, y + dy * s, w * s, hh * s, c);
  switch (ic) {
    case 'kasa': R(0, 2, 14, 11, OUTLINE_COL); R(1, 3, 12, 9, '#f6f6f0'); for (let i = 0; i < 5; i++) R(1 + i * 2.4, 3, 1, 9, '#e3e3da'); R(4, 5, 5, 4, '#c0392b'); R(6, 4, 3, 2, '#e5484d'); R(3, 7, 2, 2, '#a8281f'); break;
    case 'jarum': R(0, 6, 3, 3, '#9aa3ae'); R(3, 5, 8, 5, OUTLINE_COL); R(4, 6, 6, 3, '#e8f4ff'); R(5, 6, 3, 3, '#ff8f8f'); R(11, 7, 4, 1, '#c9d1da'); R(15, 7, 1, 1, '#ffffff'); break;
    case 'lanset': R(2, 5, 8, 5, OUTLINE_COL); R(3, 6, 6, 3, '#5aa7ee'); R(10, 7, 3, 1, '#c9d1da'); R(4, 6, 2, 1, '#9fd2ff'); break;
    case 'ampul': R(3, 2, 4, 3, '#cfe9f7'); R(2, 5, 6, 7, '#a9d7ef'); R(3, 6, 1, 4, '#ffffff'); R(8, 9, 3, 2, '#cfe9f7'); R(10, 4, 2, 3, '#a9d7ef'); R(2, 12, 6, 1, OUTLINE_COL); break;
    case 'pisau': R(1, 8, 7, 2, '#3a3f46'); R(8, 7, 6, 3, '#c9d1da'); R(13, 7, 2, 1, '#ffffff'); R(9, 7, 4, 1, '#ffffff'); break;
    case 'glove': case 'gloveu': { const c = ic === 'gloveu' ? '#b48bea' : '#7fb8ff'; R(3, 6, 8, 7, c); for (let i = 0; i < 4; i++) R(3 + i * 2, 2, 1, 4, c); R(11, 7, 2, 2, c); R(3, 12, 8, 1, shade(c, -0.25)); if (ic === 'glove') R(5, 8, 3, 2, '#c0392b'); break; }
    case 'selang': R(1, 3, 12, 1, '#f2c230'); R(12, 3, 1, 8, '#f2c230'); R(2, 10, 11, 1, '#f2c230'); R(1, 6, 1, 5, '#f2c230'); R(3, 6, 7, 2, '#e8d48a'); R(1, 2, 3, 2, '#e0a920'); break;
    case 'jaringan': R(2, 4, 11, 8, '#7a1f2b'); R(3, 3, 8, 1, '#9a2f3b'); R(4, 5, 5, 3, '#a8434f'); R(9, 8, 2, 2, '#5a1520'); break;
    case 'masker': R(1, 5, 2, 1, '#cfe9f7'); R(12, 5, 2, 1, '#cfe9f7'); R(3, 3, 9, 8, '#8fc8ee'); R(3, 5, 9, 1, '#6fb0de'); R(3, 8, 9, 1, '#6fb0de'); break;
    case 'pil': R(1, 3, 13, 9, '#c9d1da'); R(2, 4, 11, 7, '#e8edf2'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) R(3 + i * 4, 5 + j * 3, 2, 2, '#ffffff'); R(11, 9, 2, 2, '#e5484d'); break;
    case 'botol': R(5, 1, 4, 2, '#3a3f46'); R(4, 3, 6, 10, '#8a5a35'); R(5, 5, 4, 4, '#f4f1ea'); R(5, 4, 1, 8, '#b07a4a'); break;
    case 'termo': R(2, 7, 9, 2, '#e8f4ff'); R(11, 6, 3, 4, '#c9d1da'); R(3, 7, 5, 1, '#9aa3ae'); R(7, 9, 2, 1, '#9aa3ae'); R(9, 10, 1, 1, '#c9d1da'); break;
    case 'vial': R(4, 2, 6, 2, '#8b5fc7'); R(4, 4, 6, 9, '#e8e4f8'); R(5, 7, 4, 4, '#d0b8ff'); R(6, 8, 2, 2, '#6a3fa8'); break;
    case 'rad': R(3, 3, 10, 10, '#f2c230'); R(7, 7, 2, 2, OUTLINE_COL); R(7, 4, 2, 2, OUTLINE_COL); R(4, 9, 2, 2, OUTLINE_COL); R(10, 9, 2, 2, OUTLINE_COL); break;
    case 'makanan': R(1, 5, 13, 7, '#4f9a3a'); R(2, 4, 11, 1, '#6fbf4f'); R(5, 6, 5, 3, '#f4f1ea'); R(7, 9, 3, 2, '#c0392b'); break;
    case 'kardus': R(1, 4, 13, 9, '#c9955a'); R(1, 4, 13, 2, '#b07a40'); R(7, 4, 1, 9, '#9a6a35'); R(3, 8, 3, 2, '#5aa7ee'); break;
    case 'botolair': R(6, 1, 3, 2, '#3f7fd0'); R(5, 3, 5, 10, '#d8eefa'); R(6, 5, 3, 3, '#5aa7ee'); R(5, 3, 1, 9, '#ffffff'); break;
    default: R(2, 2, 10, 10, '#c9d1da');
  }
}

MG_MAKERS.limbah = (g) => {
  const pick = shuffleArr(WASTE_ITEMS.slice());
  // satu limbah dari tiap jenis wadah, lalu tambahan acak (tajam/kuning/cokelat/hitam lebih sering di klinik)
  const items = ['tajam', 'kuning', 'cokelat', 'hitam', 'ungu', 'merah'].map((b) => pick.find((it) => it.b === b));
  for (const it of pick) if (items.length < 8 && !items.includes(it) && !['ungu', 'merah'].includes(it.b)) items.push(it);
  const Q = shuffleArr(items);
  const S = { i: 0, ans: null, right: 0, fly: null, t: 0, res: null, done: false, log: [] };
  let cv = null;
  const W = 220;
  const H = 104;
  const binX = (i) => 8 + i * 35;
  const answer = (bi) => {
    if (S.ans || S.done) return;
    const it = Q[S.i];
    const ok = WASTE_BINS[bi].id === it.b;
    if (ok) S.right++;
    S.ans = { ok, bi };
    S.fly = { t: 0, bi };
    S.log.push({ it, ok, bi });
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (!S.ans || S.done) return;
    if (S.i + 1 >= Q.length) {
      S.done = true;
      S.res = g.mgFinish('limbah', S.right / Q.length, { right: S.right });
    } else {
      S.i++;
      S.ans = null;
      S.fly = null;
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#e9f1ef', '#cfdcd8');
    pxR(ctx, 0, 70, W, 34, '#b9c7c3');
    for (let x = 0; x < W; x += 16) pxR(ctx, x, 70, 1, 34, '#aebcb8');
    for (let i = 0; i < WASTE_BINS.length; i++) {
      const B = WASTE_BINS[i];
      const x = binX(i);
      const lift = S.fly && S.fly.bi === i && S.fly.t < 0.6 ? 3 : 0;
      if (B.box) {
        pxBox(ctx, x + 3, 60, 22, 22, '#f7dc6f');
        pxR(ctx, x + 3, 60, 22, 4, '#e0b93a');
        pxR(ctx, x + 10, 66, 8, 8, '#d8443c');
        pxR(ctx, x + 12, 68, 4, 4, '#ffffff');
      } else {
        pxBox(ctx, x + 2, 58, 24, 26, '#9aa3ae');
        pxR(ctx, x + 3, 60, 22, 23, B.c);
        pxR(ctx, x + 3, 60, 22, 2, shade(B.c, 0.25));
        pxBox(ctx, x + 1, 54 - lift, 26, 4, shade(B.c, -0.15));
      }
      drawPixelText(ctx, String(i + 1), x + 14, 88, '#2a3a40', null, 'center');
    }
    const it = Q[S.i];
    if (!S.done && it) {
      let x = 96;
      let y = 14;
      let sc = 2;
      if (S.fly) {
        const k = Math.min(1, S.fly.t / 0.5);
        x = lerp(96, binX(S.fly.bi) + 6, k);
        y = lerp(14, 50, k) - Math.sin(k * Math.PI) * 12;
        sc = k < 1 ? 2 - k : 1;
        if (k >= 1 && !S.ans.ok) {
          x = binX(S.fly.bi) + 6 + Math.sin(S.t * 40) * 1;
          y = 38;
          sc = 1;
        }
      }
      if (!(S.fly && S.fly.t >= 0.5 && S.ans && S.ans.ok)) drawWasteIcon(ctx, it.ic, x, y, sc);
    }
    if (S.ans) {
      ctx.fillStyle = S.ans.ok ? 'rgba(95,207,98,0.18)' : 'rgba(229,72,77,0.18)';
      ctx.fillRect(0, 0, W, H);
    }
    drawPixelText(ctx, 'LIMBAH ' + Math.min(S.i + 1, Q.length) + '/' + Q.length, 6, 6, '#2f5a50');
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Benar ' + S.right + ' dari ' + Q.length + ' limbah', ['Pemilahan limbah sejak sumbernya melindungi petugas, pasien & lingkungan (PermenLHK P.56/2015).']));
        const list = h('div', 'pcl-mg-review');
        for (const L of S.log) list.appendChild(h('div', 'pcl-small' + (L.ok ? ' pcl-ok-text' : ' pcl-bad-text'), (L.ok ? '✓ ' : '✗ ') + L.it.n + ' → ' + WASTE_BINS.find((x) => x.id === L.it.b).n));
        b.appendChild(list);
        b.appendChild(g.mgEndButtons('limbah'));
        return;
      }
      const it = Q[S.i];
      mgHeadRow(b, 'Limbah ' + (S.i + 1) + ' dari ' + Q.length + ': ' + it.n, 'Benar: ' + S.right);
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      mgTap(cv, (x, y) => {
        if (y < 52) return;
        const i = Math.floor((x - 8) / 35);
        if (i >= 0 && i < WASTE_BINS.length) answer(i);
      });
      if (!S.ans) {
        const grid = h('div', 'pcl-mg-opts pcl-waste-bins');
        WASTE_BINS.forEach((B, i) => {
          const bt = g.btn(i + 1 + '. ' + B.n, 'pcl-btn-soft pcl-mg-opt', () => answer(i));
          bt.style.borderLeft = '6px solid ' + B.c;
          bt.appendChild(h('span', 'pcl-xsmall pcl-muted', B.s));
          grid.appendChild(bt);
        });
        b.appendChild(grid);
      } else {
        mgFb(b, S.ans.ok, S.ans.ok ? 'Tepat!' : 'Kurang tepat — seharusnya ' + WASTE_BINS.find((x) => x.id === it.b).n + '.', WASTE_WHY[it.b]);
        mgNextBtn(g, b, S.i + 1 < Q.length ? 'Lanjut (Spasi)' : 'Lihat hasil (Spasi)', next);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.fly) S.fly.t += dt;
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.ans) next();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      const k = mgKeyNum(code, WASTE_BINS.length);
      if (k >= 0 && !S.ans && !S.done) {
        answer(k);
        return true;
      }
      return false;
    },
  };
  return mg;
};

/* ======================= RANTAI DINGIN VAKSIN ======================= */
const VVM_COL = ['#eceaf8', '#b9b6dc', '#3d3f7e', '#25274f'];
MG_MAKERS.vaksin = (g) => {
  const DUR = 32;
  const S = { part: 1, t: 0, T: 5.2, set: 5, hist: [], inRange: 0, total: 0, froze: 0, ev: null, evT: 6, log: [], vv: [], vi: 0, vans: null, right: 0, res: null };
  const vials = shuffleArr([1, 2, 3, 4, Math.random() < 0.5 ? 1 : 2, Math.random() < 0.5 ? 3 : 4]).slice(0, 4);
  if (!vials.some((s) => s >= 3)) vials[0] = 3;
  if (!vials.some((s) => s <= 2)) vials[1] = 1;
  S.vv = vials;
  const VNAMES = shuffleArr(['DPT-HB-Hib', 'Campak-Rubela (MR)', 'Polio tetes (bOPV)', 'BCG', 'Hepatitis B', 'Td', 'IPV', 'PCV']);
  let cv = null;
  const W = 220;
  const H = 110;
  const EVENTS = [
    { n: 'Pintu dibuka lama saat posyandu!', d: 0.55, dur: 3 },
    { n: 'Listrik padam — genset belum menyala!', d: 0.32, dur: 6 },
    { n: 'Termostat macet terlalu dingin!', d: -0.42, dur: 4 },
    { n: 'Siang terik, kompresor berat', d: 0.22, dur: 5 },
  ];
  const adj = (dv) => {
    if (S.part !== 1) return;
    S.set = clamp(S.set + dv, -2, 12);
    g.audio.play('click');
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (S.part === 1) {
      mgBg(ctx, W, H, '#eef4f8', '#d6e2ea');
      // lemari es
      pxBox(ctx, 10, 12, 62, 90, '#f4f7f9');
      pxR(ctx, 14, 16, 54, 60, '#dfeaf2');
      for (let r = 0; r < 3; r++) {
        pxR(ctx, 14, 34 + r * 18, 54, 2, '#b9c7d2');
        for (let k = 0; k < 5; k++) {
          const c = ['#5aa7ee', '#e5484d', '#f2c230', '#5fcf62', '#c07ae8'][(k + r) % 5];
          pxR(ctx, 17 + k * 10, 25 + r * 18, 6, 9, '#ffffff');
          pxR(ctx, 17 + k * 10, 25 + r * 18, 6, 2, c);
        }
      }
      pxR(ctx, 14, 80, 54, 18, '#c9d6df');
      drawPixelText(ctx, 'VAKSIN 2-8', 41, 86, '#3a5a6c', null, 'center');
      // grafik suhu
      const gx = 82;
      const gy = 14;
      const gw = 130;
      const gh = 70;
      pxBox(ctx, gx, gy, gw, gh, '#0f1d26');
      const yOf = (T) => gy + gh - ((T + 3) / 17) * gh;
      ctx.fillStyle = 'rgba(95,207,98,0.18)';
      ctx.fillRect(gx, yOf(8), gw, yOf(2) - yOf(8));
      ctx.fillStyle = 'rgba(90,167,238,0.22)';
      ctx.fillRect(gx, yOf(0), gw, gy + gh - yOf(0));
      pxR(ctx, gx, Math.round(yOf(8)), gw, 1, '#5fcf62');
      pxR(ctx, gx, Math.round(yOf(2)), gw, 1, '#5fcf62');
      const hs = S.hist;
      for (let i = 1; i < hs.length; i++) {
        const x0 = gx + ((i - 1) / 160) * gw;
        const x1 = gx + (i / 160) * gw;
        const T = hs[i];
        pxLine(ctx, x0, yOf(hs[i - 1]), x1, yOf(T), T < 0 ? '#7fd0ff' : T > 8 ? '#ff7b7b' : T < 2 ? '#bde6ff' : '#9fffb0');
      }
      const T = S.T;
      const txt = (T < 0 ? '-' : '') + Math.abs(T).toFixed(1) + 'C';
      drawPixelText(ctx, txt, gx + gw - 4, gy + 4, T < 2 ? '#7fd0ff' : T > 8 ? '#ff7b7b' : '#9fffb0', null, 'right');
      drawPixelText(ctx, 'SET ' + S.set.toFixed(1), gx + 4, gy + 4, '#c9d6df');
      const left = Math.max(0, DUR - S.t);
      drawPixelText(ctx, Math.ceil(left) + ' DTK', gx + 4, gy + gh - 9, '#ffd84d');
      if (S.ev) drawPixelText(ctx, '!', gx + gw / 2, gy + gh - 9, '#ff7b7b', null, 'center');
    } else {
      mgBg(ctx, W, H, '#f4f1ea', '#e2dccd');
      for (let i = 0; i < S.vv.length; i++) {
        const x = 18 + i * 50;
        const y = 22;
        pxBox(ctx, x + 6, y, 18, 6, '#c0392b');
        pxBox(ctx, x, y + 7, 30, 54, '#f7fbfd');
        pxR(ctx, x + 2, y + 9, 4, 48, '#ffffff');
        pxR(ctx, x + 4, y + 24, 22, 22, '#ffffff');
        // VVM: lingkaran luar gelap, kotak dalam berubah warna sesuai paparan panas
        pxDisc(ctx, x + 15, y + 35, 9, '#3d3f7e');
        pxR(ctx, x + 10, y + 30, 10, 10, VVM_COL[S.vv[i] - 1]);
        if (i === S.vi && S.part === 2) pxR(ctx, x - 2, y + 64, 34, 2, '#ffd84d');
        drawPixelText(ctx, String(i + 1), x + 15, y + 68, '#5a4a3a', null, 'center');
        const L = S.log.find((q) => q.i === i);
        if (L) drawPixelText(ctx, L.use ? 'PAKAI' : 'BUANG', x + 15, y - 9, L.ok ? '#2f9e5a' : '#c0392b', null, 'center');
      }
    }
  };
  const finishPart1 = () => {
    S.part = 2;
    g.audio.play('diagDone');
    g.panel && g.panel.refresh();
  };
  const judge = (use) => {
    if (S.part !== 2 || S.vans) return;
    const st = S.vv[S.vi];
    const ok = use === st <= 2;
    if (ok) S.right++;
    S.log.push({ i: S.vi, use, ok });
    S.vans = { ok, st };
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const nextV = () => {
    if (!S.vans || S.part === 3) return;
    if (S.vi + 1 >= S.vv.length) {
      const p1 = S.total ? S.inRange / S.total : 0;
      const score = clamp(0.55 * p1 - (S.froze ? 0.25 : 0), 0, 0.55) + 0.45 * (S.right / S.vv.length);
      S.res = g.mgFinish('vaksin', score, { p1, right: S.right });
      S.part = 3;
    } else {
      S.vi++;
      S.vans = null;
    }
    g.panel && g.panel.refresh();
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.part === 3) {
        const p1 = S.total ? Math.round((S.inRange / S.total) * 100) : 0;
        b.appendChild(g.mgResultBox(S.res, S.froze ? 'Vaksin sempat membeku!' : p1 >= 90 ? 'Rantai dingin terjaga!' : 'Rantai dingin perlu diperbaiki', ['Suhu 2–8°C terjaga ' + p1 + '% waktu' + (S.froze ? ' — vaksin sensitif beku (DPT-HB-Hib, hepatitis B, Td, IPV) rusak bila membeku.' : '.'), 'VVM terbaca benar: ' + S.right + '/' + S.vv.length]));
        const tip = h('div', 'pcl-note pcl-small');
        tip.textContent = 'Simpan vaksin di 2–8°C, catat suhu 2× sehari, jangan letakkan vaksin sensitif beku di dekat evaporator. VVM: kotak dalam LEBIH TERANG dari lingkaran = boleh dipakai; kotak SAMA atau LEBIH GELAP = buang. Ragu vaksin pernah beku? Lakukan uji kocok (shake test).';
        b.appendChild(tip);
        b.appendChild(g.mgEndButtons('vaksin'));
        return;
      }
      if (S.part === 1) {
        mgHeadRow(b, 'Bagian 1: jaga suhu 2–8°C selama ' + DUR + ' detik', S.total ? 'Dalam rentang: ' + Math.round((S.inRange / S.total) * 100) + '%' : '');
        cv = mgCanvas(W, H);
        b.appendChild(cv);
        b.appendChild(h('div', 'pcl-small ' + (S.ev ? 'pcl-bad-text' : 'pcl-muted'), S.ev ? '⚠️ ' + S.ev.n : 'Atur termostat: ❄ lebih dingin / 🔥 lebih hangat (atau tombol ← →). Gangguan akan datang tiba-tiba!'));
        const row = h('div', 'pcl-row pcl-center pcl-mg-ctrl');
        row.append(g.btn('❄ Lebih dingin', 'pcl-btn-soft', () => adj(-1)), g.btn('🔥 Lebih hangat', 'pcl-btn-soft', () => adj(1)));
        b.appendChild(row);
      } else {
        mgHeadRow(b, 'Bagian 2: baca VVM vial ' + (S.vi + 1) + ' dari ' + S.vv.length + ' (' + VNAMES[S.vi] + ')', 'Benar: ' + S.right);
        cv = mgCanvas(W, H);
        b.appendChild(cv);
        if (!S.vans) {
          b.appendChild(h('p', 'pcl-p pcl-small', 'Bandingkan kotak di dalam lingkaran Vaccine Vial Monitor dengan warna lingkarannya.'));
          const row = h('div', 'pcl-row pcl-center pcl-mg-ctrl');
          row.append(g.btn('1. Boleh dipakai', 'pcl-btn-ok', () => judge(true)), g.btn('2. Buang', 'pcl-btn-bad', () => judge(false)));
          b.appendChild(row);
        } else {
          mgFb(b, S.vans.ok, (S.vans.st <= 2 ? 'Boleh dipakai' : 'Harus dibuang') + ' (VVM tahap ' + S.vans.st + ')', S.vans.st <= 2 ? 'Kotak dalam masih lebih terang dari lingkaran: paparan panas belum melewati batas.' : 'Kotak dalam sama/lebih gelap dari lingkaran: titik buang tercapai — jangan dipakai & laporkan.');
          mgNextBtn(g, b, S.vi + 1 < S.vv.length ? 'Vial berikutnya (Spasi)' : 'Lihat hasil (Spasi)', nextV);
        }
      }
      draw();
    },
    tick(dt) {
      if (S.part === 1) {
        S.t += dt;
        S.evT -= dt;
        if (!S.ev && S.evT <= 0) {
          S.ev = Object.assign({ left: 0 }, choice(EVENTS));
          S.ev.left = S.ev.dur;
          g.audio.play('error');
          g.panel && g.panel.refresh();
        }
        let drift = (S.set - S.T) * 0.55;
        if (S.ev) {
          drift += S.ev.d * 3.2;
          S.ev.left -= dt;
          if (S.ev.left <= 0) {
            S.ev = null;
            S.evT = rand(3, 6);
            g.panel && g.panel.refresh();
          }
        }
        S.T += (drift + (Math.random() - 0.5) * 0.6) * dt;
        S.total += dt;
        if (S.T >= 2 && S.T <= 8) S.inRange += dt;
        if (S.T < 0) S.froze += dt;
        S._h = (S._h || 0) + dt;
        if (S._h >= DUR / 160) {
          S._h = 0;
          S.hist.push(S.T);
          if (S.hist.length > 160) S.hist.shift();
        }
        if (S.t >= DUR) finishPart1();
      }
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.part === 2 && S.vans) nextV();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      if (S.part === 1 && (code === 'ArrowLeft' || code === 'ArrowDown')) return adj(-1), true;
      if (S.part === 1 && (code === 'ArrowRight' || code === 'ArrowUp')) return adj(1), true;
      if (S.part === 2 && !S.vans) {
        const k = mgKeyNum(code, 2);
        if (k >= 0) return judge(k === 0), true;
      }
      return false;
    },
  };
  return mg;
};

/* ======================= STOK OPNAME FEFO ======================= */
const FEFO_DRUGS = ['Amoksisilin 500 mg', 'Parasetamol 500 mg', 'Oralit 200 ml', 'Metformin 500 mg', 'Amlodipin 5 mg', 'Tablet tambah darah'];
MG_MAKERS.fefo = (g) => {
  const now = new Date();
  const base = now.getFullYear() * 12 + now.getMonth();
  const mmyy = (m) => String((m % 12) + 1).padStart(2, '0') + '/' + String(Math.floor(m / 12)).slice(2);
  const mkRound = (drug) => {
    const nExp = 1 + Math.floor(Math.random() * 2);
    const months = new Set();
    const boxes = [];
    for (let i = 0; i < nExp; i++) {
      let m;
      do m = base - 1 - Math.floor(Math.random() * 6);
      while (months.has(m));
      months.add(m);
      boxes.push(m);
    }
    while (boxes.length < 6) {
      const m = base + 1 + Math.floor(Math.random() * 26);
      if (months.has(m)) continue;
      months.add(m);
      boxes.push(m);
    }
    return { drug, boxes: shuffleArr(boxes).map((m, i) => ({ m, id: 'ABCDEF'[i], exp: m < base, out: false, ord: 0 })) };
  };
  const R = shuffleArr(FEFO_DRUGS.slice()).slice(0, 3).map(mkRound);
  const S = { r: 0, step: 1, mist: 0, flash: null, ord: 0, res: null, done: false, t: 0, roundMist: [] };
  let cv = null;
  const W = 220;
  const H = 96;
  const cur = () => R[S.r];
  const tap = (box) => {
    if (S.done || !box || box.out || box.ord) return;
    const rd = cur();
    if (S.step === 1) {
      if (box.exp) {
        box.out = true;
        g.audio.play('pickup');
        S.flash = { ok: true, t: 0.3 };
        if (!rd.boxes.some((x) => x.exp && !x.out)) {
          S.step = 2;
          g.audio.play('diagDone');
        }
      } else {
        S.mist++;
        S.flash = { ok: false, t: 0.4, txt: 'Kotak ' + box.id + ' (ED ' + mmyy(box.m) + ') belum kedaluwarsa.' };
        g.audio.play('hit1');
      }
    } else {
      const left = rd.boxes.filter((x) => !x.exp && !x.ord);
      const min = Math.min(...left.map((x) => x.m));
      if (box.exp) return;
      if (box.m === min) {
        box.ord = ++S.ord;
        g.audio.play('place');
        S.flash = { ok: true, t: 0.3 };
        if (left.length === 1) {
          S.roundMist.push(S.mist);
          setTimeout(() => {
            if (g.mg !== mg) return;
            if (S.r + 1 >= R.length) {
              const tot = S.roundMist.reduce((a, c) => a + c, 0);
              S.res = g.mgFinish('fefo', Math.max(0, 1 - tot / 8), { mist: tot });
              S.done = true;
            } else {
              S.r++;
              S.step = 1;
              S.ord = 0;
              S.mist = 0;
            }
            g.panel && g.panel.refresh();
          }, 650);
        }
      } else {
        S.mist++;
        S.flash = { ok: false, t: 0.4, txt: 'Belum — ada stok yang kedaluwarsa lebih dulu dari ' + mmyy(box.m) + '.' };
        g.audio.play('hit1');
      }
    }
    g.panel && g.panel.refresh();
  };
  const boxRect = (i) => [10 + (i % 6) * 34, 30, 28, 30];
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#f6efe2', '#e5d8c2');
    pxR(ctx, 4, 62, W - 8, 4, '#8a5a35');
    pxR(ctx, 4, 66, W - 8, 2, '#6b4a2a');
    pxR(ctx, 4, 24, W - 8, 2, '#a8784a');
    const rd = cur();
    rd.boxes.forEach((bx, i) => {
      const [x, y, w, hh] = boxRect(i);
      if (bx.out) {
        pxBox(ctx, x + 6, y + 44, 16, 10, '#d8443c');
        drawPixelText(ctx, 'X', x + 14, y + 46, '#ffffff', null, 'center');
        return;
      }
      const lift = bx.ord ? -4 : 0;
      pxBox(ctx, x, y + lift, w, hh, '#ffffff');
      pxR(ctx, x, y + lift, w, 7, ['#5aa7ee', '#e5484d', '#5fcf62', '#f39a3d', '#c07ae8', '#3fb6b0'][FEFO_DRUGS.indexOf(rd.drug) % 6]);
      drawPixelText(ctx, bx.id, x + w / 2, y + 1 + lift, '#ffffff', null, 'center');
      drawPixelText(ctx, 'ED', x + w / 2, y + 10 + lift, '#5a6a7a', null, 'center');
      drawPixelText(ctx, mmyy(bx.m), x + w / 2, y + 18 + lift, bx.exp && S.step === 1 ? '#2a1c24' : '#2a1c24', null, 'center');
      if (bx.ord) drawPixelText(ctx, String(bx.ord), x + w / 2, y + hh + 6, '#2f9e5a', null, 'center');
    });
    drawPixelText(ctx, 'HARI INI ' + mmyy(base), W - 6, 6, '#6b4a2a', null, 'right');
    drawPixelText(ctx, S.step === 1 ? 'PISAHKAN YG KEDALUWARSA' : 'URUTKAN FEFO', 6, 6, S.step === 1 ? '#c0392b' : '#2f6a4a');
    if (S.flash && S.flash.t > 0) {
      ctx.fillStyle = S.flash.ok ? 'rgba(95,207,98,0.18)' : 'rgba(229,72,77,0.2)';
      ctx.fillRect(0, 0, W, H);
    }
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        const tot = S.roundMist.reduce((a, c) => a + c, 0);
        b.appendChild(g.mgResultBox(S.res, tot ? tot + ' kesalahan dalam 3 rak' : 'Stok rapi tanpa salah!', ['FEFO (First Expired, First Out): yang paling dulu kedaluwarsa dikeluarkan lebih dulu — lebih aman daripada FIFO bila tanggal kedaluwarsa tidak urut dengan tanggal datang.', 'Obat kedaluwarsa dikarantina, dicatat, lalu dimusnahkan sebagai limbah farmasi (kantong cokelat).']));
        b.appendChild(g.mgEndButtons('fefo'));
        return;
      }
      const rd = cur();
      mgHeadRow(b, 'Rak ' + (S.r + 1) + ' dari ' + R.length + ': ' + rd.drug, S.step === 1 ? 'Langkah 1: karantina kedaluwarsa' : 'Langkah 2: urutkan FEFO');
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      mgTap(cv, (x, y) => {
        rd.boxes.forEach((bx, i) => {
          const [bx0, by0, w, hh] = boxRect(i);
          if (x >= bx0 && x < bx0 + w && y >= by0 - 4 && y < by0 + hh) tap(bx);
        });
      });
      b.appendChild(h('p', 'pcl-p pcl-small', S.step === 1 ? 'Ketuk semua kotak yang sudah KEDALUWARSA (ED sebelum bulan ini) untuk dipindah ke karantina.' : 'Ketuk kotak sesuai urutan pengeluaran: tanggal kedaluwarsa paling dekat lebih dulu.'));
      if (S.flash && !S.flash.ok && S.flash.txt) b.appendChild(h('div', 'pcl-small pcl-bad-text', S.flash.txt));
      const grid = h('div', 'pcl-fefo-btns');
      rd.boxes.forEach((bx) => {
        if (bx.out || bx.ord) return;
        grid.appendChild(g.btn('Kotak ' + bx.id + ' · ED ' + mmyy(bx.m), 'pcl-btn-soft pcl-btn-sm', () => tap(bx)));
      });
      b.appendChild(grid);
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.flash && S.flash.t > 0) S.flash.t -= dt;
      draw();
    },
  };
  return mg;
};
