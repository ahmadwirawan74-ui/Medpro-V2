/* ===================================================================
 * 13b — PUSAT LATIHAN KETERAMPILAN (5.0)
 *   Kerangka mini-game belajar + hadiah harian, renderer EKG prosedural
 *   (monitor gaya sapuan), dan mini-game "Baca EKG".
 *   Mini-game lain: 13c (tensi Korotkoff), 13d (RJP & AED), 13e (kuis kilat).
 * =================================================================== */

const MG_INFO = {
  tensi: { name: 'Ukur Tensi', sub: 'Auskultasi Korotkoff', icon: '🩺', desc: 'Pompa manset sampai nadi radial hilang, buka katup pelan, catat bunyi pertama (sistolik) & saat bunyi hilang (diastolik), lalu klasifikasikan.', where: 'Tensimeter Berdiri di Poli Umum' },
  rjp: { name: 'RJP & AED', sub: 'Bantuan hidup dasar', icon: '🫀', desc: 'Cek respons, panggil bantuan, kompresi 100–120×/menit dengan rasio 30:2, lalu putuskan: ritme bisa di-shock atau tidak?', where: 'Troli Emergensi di IGD' },
  ekg: { name: 'Baca EKG', sub: 'Kenali ritme di monitor', icon: '📈', desc: 'Irama sinus, AF, flutter, SVT, VT, VF, asistol, AV blok, sampai STEMI — tebak ritmenya dari monitor yang berjalan.', where: 'Pusat Latihan (menu)' },
  kuis: { name: 'Kuis Kilat Diagnosis', sub: '5 pasien • 25 detik', icon: '⚡', desc: 'Baca keluhan, tanda vital & temuan kunci dari bank 500+ kasus, lalu pilih diagnosis paling mungkin secepatnya.', where: 'Papan Informasi di lobi' },
  cuci: { name: 'Cuci Tangan WHO', sub: '6 langkah & 5 momen', icon: '🧼', desc: 'Susun 6 langkah kebersihan tangan dengan urutan benar, lalu tentukan momen wajib cuci tangan pada situasi klinis.', where: 'Wastafel di Poli/IGD/Lab' },
};
const MG_DAILY = 2;
const MG_MAKERS = {};

function mgCanvas(w, hgt) {
  const c = makeCanvas(w, hgt);
  c.className = 'pcl-mg-cv';
  c.style.aspectRatio = w + ' / ' + hgt;
  return c;
}
function g1(x, mu, sig, a) {
  const d = (x - mu) / sig;
  return a * Math.exp(-0.5 * d * d);
}
function shuffleArr(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}
/** Garis piksel 1px (Bresenham sederhana). */
function pxLine(ctx, x0, y0, x1, y1, col) {
  ctx.fillStyle = col;
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let guard = 0; guard < 600; guard++) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}
function pxDisc(ctx, cx, cy, r, col) {
  ctx.fillStyle = col;
  for (let y = -r; y <= r; y++) {
    const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y)));
    ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}

/* ======================= EKG PROSEDURAL ======================= */
const ECG_INFO = {
  sinus: { name: 'Irama sinus normal', hr: 76, mp: [], edu: 'Reguler, setiap QRS didahului gelombang P yang sama, laju 60–100×/menit, PR 0,12–0,20 detik (3–5 kotak kecil), QRS sempit.' },
  stach: { name: 'Sinus takikardia', hr: 124, mp: [], edu: 'Irama sinus (ada P sebelum tiap QRS) dengan laju >100×/menit. Cari & obati penyebabnya: demam, nyeri, cemas, hipovolemia, anemia, hipertiroid.' },
  sbrad: { name: 'Sinus bradikardia', hr: 44, mp: ['bradikardia'], edu: 'Irama sinus dengan laju <60×/menit. Bisa normal pada atlet/saat tidur; tangani bila simtomatik (hipotensi, pingsan, syok).' },
  af: { name: 'Fibrilasi atrium (AF)', hr: 'irr', mp: ['fibrilasi-atrium'], edu: 'Irreguler total (jarak RR acak), tidak ada gelombang P, garis dasar bergelombang halus. Nilai risiko stroke (CHA₂DS₂-VASc) & kontrol laju.' },
  flutter: { name: 'Atrial flutter', hr: 150, mp: ['atrial-flutter'], edu: 'Gelombang F "gigi gergaji" ±300×/menit, paling jelas di lead inferior; sering konduksi 2:1 sehingga laju ventrikel ±150×/menit.' },
  svt: { name: 'Takikardia supraventrikular (SVT)', hr: 186, mp: ['svt'], edu: 'QRS sempit, sangat reguler, 150–250×/menit, gelombang P tidak tampak. Stabil: manuver vagal, lalu adenosin; tidak stabil: kardioversi.' },
  vt: { name: 'Takikardia ventrikel (VT)', hr: 172, mp: ['takikardia-ventrikel', 'vt'], edu: 'QRS lebar (>0,12 detik = >3 kotak kecil), reguler, cepat, tanpa P. Bila tanpa nadi → tatalaksana seperti VF (RJP + defibrilasi).' },
  vf: { name: 'Fibrilasi ventrikel (VF)', hr: 0, mp: ['fibrilasi-ventrikel', 'henti-jantung'], edu: 'Gelombang kacau tanpa QRS yang bisa dikenali — henti jantung. Ritme yang bisa di-shock: segera RJP & defibrilasi.' },
  asys: { name: 'Asistol', hr: 0, mp: ['henti-jantung'], edu: 'Garis (hampir) datar. Bukan ritme yang bisa di-shock: RJP berkualitas + epinefrin, cari penyebab reversibel (5H 5T). Periksa kabel/gain.' },
  avb1: { name: 'AV blok derajat I', hr: 66, mp: ['bradikardia'], edu: 'Setiap P diikuti QRS, tetapi interval PR memanjang >0,20 detik (>5 kotak kecil) dan konstan. Biasanya tanpa gejala.' },
  avb3: { name: 'AV blok total (derajat III)', hr: 38, mp: ['bradikardia'], edu: 'Gelombang P dan QRS berjalan sendiri-sendiri (disosiasi AV): P teratur lebih cepat, QRS lolos lebar & lambat. Perlu pacu jantung.' },
  stemi: { name: 'STEMI (elevasi segmen ST)', hr: 88, mp: ['stemi', 'sindrom-koroner-akut'], edu: 'Segmen ST naik setelah QRS (bentuk "batu nisan"). Elevasi di lead II, III, aVF = infark inferior. Waktu adalah otot: reperfusi segera.' },
};
const ECG_CONFUSE = {
  sinus: ['stach', 'sbrad', 'avb1', 'stemi'],
  stach: ['sinus', 'svt', 'flutter', 'af'],
  sbrad: ['sinus', 'avb1', 'avb3'],
  af: ['flutter', 'stach', 'svt', 'vf'],
  flutter: ['af', 'svt', 'stach'],
  svt: ['stach', 'vt', 'flutter'],
  vt: ['svt', 'vf', 'stach'],
  vf: ['vt', 'asys', 'af'],
  asys: ['vf', 'sbrad', 'avb3'],
  avb1: ['sinus', 'avb3', 'sbrad'],
  avb3: ['sbrad', 'avb1', 'asys'],
  stemi: ['sinus', 'stach', 'avb1'],
};

function ecgMake(kind, seed) {
  const r = mulberry32(seed || 7);
  const I = ECG_INFO[kind];
  const E = { kind, beats: [], ps: [], hr: I.hr, opt: {}, dur: 40 };
  const T = E.dur;
  const regular = (hr, jit) => {
    let t = 0.25;
    while (t < T) {
      E.beats.push(t);
      t += (60 / hr) * (1 + (r() - 0.5) * jit);
    }
  };
  switch (kind) {
    case 'sinus':
      regular(I.hr, 0.05);
      E.opt = { p: 1, pr: 0.16 };
      break;
    case 'stach':
      regular(I.hr, 0.03);
      E.opt = { p: 1, pr: 0.13, tAmp: 0.22 };
      break;
    case 'sbrad':
      regular(I.hr, 0.04);
      E.opt = { p: 1, pr: 0.17 };
      break;
    case 'avb1':
      regular(I.hr, 0.03);
      E.opt = { p: 1, pr: 0.32 };
      break;
    case 'stemi':
      regular(I.hr, 0.03);
      E.opt = { p: 1, pr: 0.15, st: 0.3, tAmp: 0.4 };
      break;
    case 'svt':
      regular(I.hr, 0.008);
      E.opt = { p: 0, tAmp: 0.16 };
      break;
    case 'vt':
      regular(I.hr, 0.012);
      E.opt = { wide: 1 };
      break;
    case 'af': {
      let t = 0.2;
      while (t < T) {
        E.beats.push(t);
        t += 0.36 + r() * 0.62;
      }
      E.opt = { p: 0, fib: 1, tAmp: 0.2 };
      break;
    }
    case 'flutter': {
      const cond = r() < 0.65 ? 2 : 4;
      E.hr = Math.round(300 / cond);
      let t = 0.32;
      while (t < T) {
        E.beats.push(t);
        t += 0.2 * cond;
      }
      E.opt = { p: 0, flut: 1, tAmp: 0.12 };
      break;
    }
    case 'avb3': {
      let t = 0.1;
      while (t < T) {
        E.ps.push(t);
        t += 60 / 84;
      }
      t = 0.55;
      while (t < T) {
        E.beats.push(t);
        t += 60 / I.hr;
      }
      E.opt = { p: 0, wide: 1 };
      break;
    }
    default:
      break;
  }
  return E;
}

function ecgBeat(dt, o) {
  if (dt < -0.45 || dt > 0.62) return 0;
  let v = 0;
  if (o.p) v += g1(dt, -(o.pr || 0.16), 0.022, 0.13);
  if (o.wide) {
    v += g1(dt, 0, 0.034, 1.0) + g1(dt, 0.08, 0.036, -0.52) + g1(dt, 0.31, 0.075, -0.3);
  } else {
    v += g1(dt, -0.022, 0.007, -0.1) + g1(dt, 0, 0.0095, 1.15) + g1(dt, 0.024, 0.009, -0.3);
    if (o.st) v += o.st * clamp((dt - 0.035) / 0.03, 0, 1) * clamp((0.3 - dt) / 0.08, 0, 1);
    v += g1(dt, 0.27, 0.05, o.tAmp == null ? 0.28 : o.tAmp);
  }
  return v;
}

function ecgNear(arr, t) {
  let lo = 0;
  let hi = arr.length - 1;
  if (hi < 0) return -1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (arr[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function ecgVal(E, t) {
  t = ((t % E.dur) + E.dur) % E.dur;
  if (E.kind === 'vf') {
    return 0.44 * Math.sin(2 * Math.PI * 4.6 * t + 0.8 * Math.sin(1.7 * t)) * (0.62 + 0.38 * Math.sin(2 * Math.PI * 0.43 * t)) + 0.2 * Math.sin(2 * Math.PI * 6.9 * t + 1.3) + 0.08 * Math.sin(2 * Math.PI * 11.7 * t);
  }
  if (E.kind === 'asys') return 0.03 * Math.sin(2 * Math.PI * 0.33 * t) + 0.01 * Math.sin(2 * Math.PI * 3.1 * t) + 0.006 * Math.sin(2 * Math.PI * 17 * t);
  let v = 0;
  const o = E.opt;
  if (o.fib) v += 0.035 * Math.sin(2 * Math.PI * 6.3 * t + 0.4) + 0.026 * Math.sin(2 * Math.PI * 8.9 * t + 1.9) + 0.018 * Math.sin(2 * Math.PI * 11.6 * t + 0.7);
  if (o.flut) {
    const ph = (t * 5) % 1;
    v += 0.1 + (ph < 0.78 ? (-0.22 * ph) / 0.78 : -0.22 + (0.22 * (ph - 0.78)) / 0.22);
  }
  const i = ecgNear(E.beats, t);
  for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < E.beats.length) v += ecgBeat(t - E.beats[k], o);
  if (E.ps.length) {
    const j = ecgNear(E.ps, t);
    for (let k = j - 1; k <= j + 1; k++) if (k >= 0 && k < E.ps.length) v += g1(t - E.ps[k], 0, 0.022, 0.13);
  }
  return v;
}

/** Monitor EKG gaya sapuan (kursor berjalan, celah di depan kursor). */
function drawEcgMonitor(ctx, E, t, x0, y0, W, H, o) {
  o = o || {};
  ctx.fillStyle = '#06130e';
  ctx.fillRect(x0, y0, W, H);
  ctx.fillStyle = '#0b2219';
  for (let x = 0; x < W; x += 8) ctx.fillRect(x0 + x, y0, 1, H);
  for (let y = 0; y < H; y += 8) ctx.fillRect(x0, y0 + y, W, 1);
  ctx.fillStyle = '#123a2b';
  for (let x = 0; x < W; x += 40) ctx.fillRect(x0 + x, y0, 1, H);
  for (let y = 0; y < H; y += 40) ctx.fillRect(x0, y0 + y, W, 1);
  if (!E) return;
  const pps = o.pps || 100;
  const span = W / pps;
  const sweep = t % span;
  const cx = Math.floor(sweep * pps);
  const base = y0 + Math.round(H * (o.base || 0.62));
  const sc = o.scale || 34;
  const col = o.col || '#58f08c';
  let prev = null;
  for (let x = 0; x < W; x++) {
    if (x > cx && x < cx + 7) {
      prev = null;
      continue;
    }
    const tt = x <= cx ? t - sweep + x / pps : t - sweep - span + x / pps;
    const y = clamp(Math.round(base - ecgVal(E, tt) * sc), y0 + 1, y0 + H - 2);
    ctx.fillStyle = x > cx - 18 && x <= cx ? '#c8ffd9' : col;
    if (prev != null) {
      const a = Math.min(prev, y);
      const b = Math.max(prev, y);
      ctx.fillRect(x0 + x, a, 1, b - a + 1);
    } else ctx.fillRect(x0 + x, y, 1, 1);
    prev = y;
  }
  if (o.labels !== false) {
    drawPixelText(ctx, 'II', x0 + 3, y0 + 3, '#8fe8b0');
    drawPixelText(ctx, '25 MM/S', x0 + W - 3, y0 + H - 9, '#3f8a62', null, 'right');
  }
}

/** Panel kecil laju jantung di samping monitor. */
function drawEcgHr(ctx, E, t, x, y, w, hgt) {
  ctx.fillStyle = '#0a1a13';
  ctx.fillRect(x, y, w, hgt);
  ctx.fillStyle = '#123a2b';
  ctx.fillRect(x, y, w, 1);
  drawPixelText(ctx, 'FJ', x + 3, y + 4, '#8fe8b0');
  let hr = E.hr;
  if (hr === 'irr') {
    const i = ecgNear(E.beats, (t % E.dur) - 0.01);
    const rr = i > 0 ? E.beats[i] - E.beats[i - 1] : 0.6;
    hr = Math.round(60 / Math.max(0.3, rr));
  }
  const txt = hr ? String(hr) : '---';
  drawPixelText(ctx, txt, x + w / 2, y + 16, hr ? '#58f08c' : '#ff6a6a', null, 'center');
  drawPixelText(ctx, 'X/MNT', x + w / 2, y + 26, '#3f8a62', null, 'center');
  // kedip jantung tiap QRS
  const i = ecgNear(E.beats, t % E.dur);
  const dt = i >= 0 ? (t % E.dur) - E.beats[i] : 9;
  if (dt >= 0 && dt < 0.15 && E.beats.length) {
    ctx.drawImage(iconSprite('heart'), x + w / 2 - 4, y + 36);
  }
}

function ecgMpLink(kind) {
  const ids = (ECG_INFO[kind] && ECG_INFO[kind].mp) || [];
  if (!PCL_BRIDGE || !PCL_BRIDGE.diseaseMeta || !mpHas('disease')) return null;
  for (const id of ids) {
    try {
      if (PCL_BRIDGE.diseaseMeta(id)) return id;
    } catch (e) {
      /* abaikan */
    }
  }
  return null;
}

Object.assign(PixelClinicGame.prototype, {
  /* ---------- Data & hadiah ---------- */
  mgData() {
    const st = this.st;
    if (!st.mg || typeof st.mg !== 'object') st.mg = {};
    const D = st.mg;
    D.best = D.best || {};
    D.plays = D.plays || {};
    D.perfect = D.perfect || {};
    if (D.day !== st.day) {
      D.day = st.day;
      D.today = {};
    }
    D.today = D.today || {};
    return D;
  },

  mgFinish(kind, score, info) {
    const D = this.mgData();
    score = clamp(score, 0, 1);
    const n = (D.today[kind] || 0) + 1;
    D.today[kind] = n;
    D.plays[kind] = (D.plays[kind] || 0) + 1;
    const stars = score >= 0.9 ? 3 : score >= 0.65 ? 2 : score >= 0.35 ? 1 : 0;
    const prevBest = D.best[kind] || 0;
    if (stars > prevBest) D.best[kind] = stars;
    if (stars === 3) D.perfect[kind] = (D.perfect[kind] || 0) + 1;
    const full = n <= MG_DAILY;
    const xp = full ? Math.round(6 + 18 * score) : Math.round(1 + 3 * score);
    const coins = full ? Math.round(8 + 32 * score) : 0;
    if (xp) this.gainXP(xp);
    if (coins) this.addCoins(coins);
    this.questEvent('mg', 1);
    if (this.achEvent) this.achEvent('mg', { kind, stars, score, info: info || {} });
    this.audio.play(stars >= 3 ? 'quest' : stars >= 2 ? 'buy' : 'paper');
    this.requestSave();
    return { stars, xp, coins, full, newBest: stars > prevBest, left: Math.max(0, MG_DAILY - n) };
  },

  /** Kotak hasil seragam untuk semua mini-game. */
  mgResultBox(res, title, lines) {
    const box = h('div', 'pcl-mg-result');
    box.appendChild(h('div', 'pcl-mg-stars', '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars)));
    box.appendChild(h('div', 'pcl-mg-rtitle', title));
    const chips = h('div', 'pcl-row pcl-center pcl-wrap');
    if (res.xp) chips.appendChild(h('span', 'pcl-chipx', '+' + res.xp + ' XP'));
    if (res.coins) chips.appendChild(h('span', 'pcl-chipx pcl-chipx-coin', '+' + res.coins + ' koin'));
    if (res.newBest) chips.appendChild(h('span', 'pcl-chipx pcl-chipx-best', 'Rekor baru!'));
    if (!res.full) chips.appendChild(h('span', 'pcl-chipx pcl-chipx-dim', 'Hadiah penuh hari ini sudah habis'));
    box.appendChild(chips);
    for (const l of lines || []) if (l) box.appendChild(h('div', 'pcl-mg-rline', l));
    return box;
  },

  mgEndButtons(kind, extra) {
    const row = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-endrow');
    row.append(
      this.btn('Main lagi', 'pcl-btn-ok', () => this.startMG(kind), 'heart'),
      this.btn('Pusat Latihan', 'pcl-btn-soft', () => this.openTraining(), 'skill'),
      this.btn('Tutup', 'pcl-btn-ghost', () => this.closePanel())
    );
    if (extra) row.prepend(extra);
    return row;
  },

  /* ---------- Pusat Latihan ---------- */
  openTraining() {
    this.openPanel(
      'training', 'Pusat Latihan Keterampilan', 'skill',
      (b) => {
        const D = this.mgData();
        b.appendChild(h('p', 'pcl-p pcl-muted', 'Asah keterampilan klinis lewat mini-game. ' + MG_DAILY + ' permainan pertama tiap jenis per hari memberi hadiah penuh (XP & koin); setelah itu tetap bisa latihan sepuasnya.'));
        const grid = h('div', 'pcl-mg-hub');
        for (const k of Object.keys(MG_INFO)) {
          const I = MG_INFO[k];
          const card = h('div', 'pcl-mg-card');
          const top = h('div', 'pcl-mg-ctop');
          top.append(h('div', 'pcl-mg-ic', I.icon));
          const tt = h('div', 'pcl-mg-ctitle');
          tt.append(h('div', 'pcl-strong', I.name), h('div', 'pcl-small pcl-muted', I.sub));
          top.appendChild(tt);
          const best = D.best[k] || 0;
          top.appendChild(h('div', 'pcl-mg-best', best ? '★'.repeat(best) + '☆'.repeat(3 - best) : 'baru'));
          card.appendChild(top);
          card.appendChild(h('div', 'pcl-small', I.desc));
          const left = Math.max(0, MG_DAILY - (D.today[k] || 0));
          const foot = h('div', 'pcl-row pcl-between pcl-mg-cfoot');
          foot.append(h('span', 'pcl-small pcl-muted', left ? '🎁 Hadiah penuh: ' + left + '× lagi hari ini' : 'Latihan bebas (hadiah kecil)'), this.btn('Main', 'pcl-btn-ok pcl-btn-sm', () => this.startMG(k)));
          card.appendChild(foot);
          card.appendChild(h('div', 'pcl-xsmall pcl-muted', '📍 ' + I.where));
          grid.appendChild(card);
        }
        b.appendChild(grid);
      },
      { wide: true, cls: 'pcl-doc' }
    );
  },

  startMG(kind, opts) {
    const maker = MG_MAKERS[kind];
    const I = MG_INFO[kind];
    if (!maker || !I) return;
    const mg = maker(this, opts || {});
    mg.kind = kind;
    const pnl = this.openPanel('mg', I.icon + ' ' + I.name, null, (b, p) => mg.build(b, p), { wide: true, cls: 'pcl-doc pcl-mgp' });
    this.mg = mg;
    mg.pnl = pnl;
    pnl.tick = (dt) => {
      if (this.mg === mg && mg.tick) mg.tick(Math.min(dt, 0.05));
    };
  },
});

/* ======================= MINI-GAME: BACA EKG ======================= */
MG_MAKERS.ekg = (g) => {
  const easy = shuffleArr(['sinus', 'stach', 'sbrad', 'vf', 'asys']);
  const hard = shuffleArr(['af', 'flutter', 'svt', 'vt', 'avb1', 'avb3', 'stemi']);
  const order = [easy[0], easy[1], hard[0], hard[1], Math.random() < 0.5 ? easy[2] : hard[2]];
  const N = order.length;
  const S = { i: 0, t: 0, q: null, ans: null, right: 0, log: [], done: false, res: null };
  let cv = null;
  const newQ = () => {
    const kind = order[S.i];
    const E = ecgMake(kind, Math.floor(Math.random() * 1e6));
    const conf = shuffleArr((ECG_CONFUSE[kind] || []).slice()).slice(0, 3);
    while (conf.length < 3) {
      const k = choice(Object.keys(ECG_INFO));
      if (k !== kind && !conf.includes(k)) conf.push(k);
    }
    S.q = { kind, E, opts: shuffleArr([kind].concat(conf)) };
    S.ans = null;
    S.t = 0;
  };
  newQ();
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Benar ' + S.right + ' dari ' + N + ' ritme', ['Kunci membaca ritme: 1) laju, 2) keteraturan RR, 3) ada/tidaknya gelombang P & hubungannya dengan QRS, 4) lebar QRS, 5) segmen ST.']));
        const list = h('div', 'pcl-mg-review');
        for (const L of S.log) list.appendChild(h('div', 'pcl-small' + (L.ok ? ' pcl-ok-text' : ' pcl-bad-text'), (L.ok ? '✓ ' : '✗ ') + ECG_INFO[L.kind].name + (L.ok ? '' : ' (jawabanmu: ' + ECG_INFO[L.pick].name + ')')));
        b.appendChild(list);
        b.appendChild(g.mgEndButtons('ekg'));
        return;
      }
      const head = h('div', 'pcl-row pcl-between pcl-mg-head');
      head.append(h('span', 'pcl-strong', 'Ritme ' + (S.i + 1) + ' dari ' + N), h('span', 'pcl-small pcl-muted', 'Benar: ' + S.right));
      b.appendChild(head);
      cv = mgCanvas(300, 120);
      b.appendChild(cv);
      mg.draw();
      if (!S.ans) {
        b.appendChild(h('p', 'pcl-p pcl-small pcl-muted', 'Perhatikan laju, keteraturan jarak R–R, gelombang P sebelum QRS, lebar QRS, dan segmen ST. Pilih jawaban (atau tekan 1–4).'));
        const grid = h('div', 'pcl-mg-opts');
        S.q.opts.forEach((k, i) => {
          grid.appendChild(this_btn(i + 1 + '. ' + ECG_INFO[k].name, () => mg.answer(i)));
        });
        b.appendChild(grid);
      } else {
        const ok = S.ans.ok;
        const fb = h('div', 'pcl-mg-fb ' + (ok ? 'pcl-mg-fb-ok' : 'pcl-mg-fb-bad'));
        fb.appendChild(h('div', 'pcl-strong', (ok ? '✓ Tepat! ' : '✗ Belum tepat. ') + 'Ini ' + ECG_INFO[S.q.kind].name + '.'));
        fb.appendChild(h('div', 'pcl-small', ECG_INFO[S.q.kind].edu));
        const mp = ecgMpLink(S.q.kind);
        if (mp) {
          const a = h('button', 'pcl-linkbtn', 'Baca di MedPro ↗');
          a.addEventListener('click', () => mpOpen('disease', mp));
          fb.appendChild(a);
        }
        b.appendChild(fb);
        const row = h('div', 'pcl-row pcl-center');
        row.appendChild(g.btn(S.i + 1 < N ? 'Ritme berikutnya (Spasi)' : 'Lihat hasil (Spasi)', 'pcl-btn-ok', () => mg.next()));
        b.appendChild(row);
      }
    },
    draw() {
      if (!cv) return;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#04100b';
      ctx.fillRect(0, 0, 300, 120);
      drawEcgMonitor(ctx, S.q.E, S.t, 0, 0, 252, 120, { pps: 84, scale: 36 });
      drawEcgHr(ctx, S.q.E, S.t, 254, 0, 46, 120);
    },
    tick(dt) {
      S.t += dt;
      mg.draw();
    },
    answer(i) {
      if (S.ans || S.done) return;
      const pick = S.q.opts[i];
      if (!pick) return;
      const ok = pick === S.q.kind;
      if (ok) S.right++;
      S.ans = { ok, pick };
      S.log.push({ kind: S.q.kind, pick, ok });
      g.audio.play(ok ? 'hit3' : 'hit1');
      g.panel && g.panel.refresh();
    },
    next() {
      if (!S.ans) return;
      if (S.i + 1 >= N) {
        S.done = true;
        S.res = g.mgFinish('ekg', S.right / N, { right: S.right });
      } else {
        S.i++;
        newQ();
      }
      g.panel && g.panel.refresh();
    },
    press() {
      if (S.ans) mg.next();
    },
    key(code) {
      const m = /^(?:Digit|Numpad)([1-4])$/.exec(code);
      if (m && !S.ans && !S.done) {
        mg.answer(Number(m[1]) - 1);
        return true;
      }
      return false;
    },
    stop() {},
  };
  function this_btn(label, fn) {
    const bt = g.btn(label, 'pcl-btn-soft pcl-mg-opt', fn);
    return bt;
  }
  return mg;
};
