/* ===================================================================
 * 13h — PIXEL CLINIC 5 (MedPro 5.11): MINI-GAME BARU (bagian 2)
 *   Mikroskop BTA (Ziehl-Neelsen + gradasi IUATLD), Seimbangkan Sentrifus,
 *   Urutan Tabung Flebotomi (order of draw).
 * =================================================================== */
Object.assign(MG_INFO, {
  mikro: { name: 'Mikroskop BTA', sub: 'Hitung & gradasi IUATLD', icon: '🔬', desc: 'Temukan basil tahan asam (batang merah) pada sediaan dahak Ziehl-Neelsen, lalu tentukan gradasinya: negatif, scanty, 1+, 2+, atau 3+.', where: 'Mikroskop di Laboratorium' },
  sentri: { name: 'Seimbangkan Sentrifus', sub: 'Rotor harus seimbang', icon: '🌀', desc: 'Letakkan tabung sampel berseberangan agar rotor seimbang; tambahkan tabung penyeimbang berisi air bila jumlahnya ganjil.', where: 'Sentrifus di Laboratorium' },
  flebo: { name: 'Urutan Tabung Flebotomi', sub: 'Order of draw', icon: '🩸', desc: 'Ambil darah ke tabung dengan urutan yang benar agar zat aditif tidak mencemari tabung berikutnya: kultur → sitrat → serum → heparin → EDTA → fluorida.', where: 'Kursi Sampling Darah di Laboratorium' },
});

/* ======================= MIKROSKOP BTA ======================= */
const BTA_GRADES = [
  { id: 'neg', n: 'Negatif', d: 'tidak ada BTA dalam 100 lapang pandang' },
  { id: 'scanty', n: 'Scanty', d: '1–9 BTA dalam 100 lapang pandang (tulis jumlahnya)' },
  { id: '1+', n: '1+', d: '10–99 BTA dalam 100 lapang pandang' },
  { id: '2+', n: '2+', d: '1–10 BTA per lapang pandang (periksa ≥50 LP)' },
  { id: '3+', n: '3+', d: '>10 BTA per lapang pandang (periksa ≥20 LP)' },
];
MG_MAKERS.mikro = (g) => {
  const W = 200;
  const H = 124;
  const CX = 70;
  const CY = 62;
  const RAD = 54;
  const low = choice([{ tot: 0, g: 'neg' }, { tot: 3 + Math.floor(Math.random() * 6), g: 'scanty' }, { tot: 14 + Math.floor(Math.random() * 70), g: '1+' }]);
  const slides = shuffleArr([{ n: 11 + Math.floor(Math.random() * 6), g: '3+' }, { n: 3 + Math.floor(Math.random() * 5), g: '2+' }]).concat([{ n: low.tot && low.tot < 20 ? 0 : low.tot ? 1 : 0, g: low.g, tot: low.tot, low: true }]);
  const mkField = (n, seed) => {
    const r = mulberry32(seed);
    const rods = [];
    let guard = 0;
    while (rods.length < n && guard++ < 500) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * (RAD - 8);
      const x = CX + Math.cos(a) * d;
      const y = CY + Math.sin(a) * d;
      if (rods.some((q) => Math.hypot(q.x - x, q.y - y) < 8)) continue;
      rods.push({ x, y, ang: r() * Math.PI, len: 3 + Math.floor(r() * 3), found: false });
    }
    const cells = [];
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * (RAD - 10);
      cells.push({ x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, rx: 5 + r() * 4, ry: 3 + r() * 3 });
    }
    const dots = [];
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * (RAD - 3);
      dots.push([CX + Math.cos(a) * d, CY + Math.sin(a) * d, r()]);
    }
    return { rods, cells, dots };
  };
  const S = { i: 0, phase: 'count', field: null, miss: 0, found: 0, total: 0, ans: null, right: 0, res: null, done: false, t: 0, marks: [] };
  const load = () => {
    S.field = mkField(slides[S.i].n, Math.floor(Math.random() * 1e6));
    S.phase = 'count';
    S.ans = null;
    S.marks = [];
  };
  load();
  let cv = null;
  const tap = (x, y) => {
    if (S.phase !== 'count') return;
    if (Math.hypot(x - CX, y - CY) > RAD) return;
    const hit = S.field.rods.find((q) => !q.found && Math.hypot(q.x - x, q.y - y) < 5);
    if (hit) {
      hit.found = true;
      g.audio.play('hit3');
    } else {
      S.miss++;
      S.marks.push({ x, y, t: 0.6 });
      g.audio.play('hit1');
    }
    g.panel && g.panel.refresh();
  };
  const doneCount = () => {
    const F = S.field.rods;
    S.found += F.filter((q) => q.found).length;
    S.total += F.length;
    S.phase = 'grade';
    g.audio.play('paper');
    g.panel && g.panel.refresh();
  };
  const grade = (k) => {
    if (S.phase !== 'grade' || S.ans) return;
    const ok = BTA_GRADES[k].id === slides[S.i].g;
    if (ok) S.right++;
    S.ans = { ok, k };
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (!S.ans || S.done) return;
    if (S.i + 1 >= slides.length) {
      const acc = S.total ? S.found / S.total : 1;
      const prec = Math.max(0, 1 - S.miss / Math.max(6, S.total));
      S.res = g.mgFinish('mikro', 0.4 * acc * prec + 0.6 * (S.right / slides.length), { right: S.right });
      S.done = true;
    } else {
      S.i++;
      load();
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#1a1d24', '#0d0f14');
    // lapang pandang
    pxDisc(ctx, CX, CY, RAD + 2, '#05070a');
    pxDisc(ctx, CX, CY, RAD, '#a9cbe6');
    const F = S.field;
    for (const d of F.dots) pxR(ctx, d[0], d[1], 1, 1, d[2] < 0.5 ? '#8fb6d8' : '#c3dcf0');
    for (const c of F.cells) {
      ctx.fillStyle = '#6f97c8';
      for (let yy = -c.ry; yy <= c.ry; yy++) {
        const w = Math.round(c.rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (c.ry * c.ry))));
        ctx.fillRect(Math.round(c.x - w), Math.round(c.y + yy), w * 2 + 1, 1);
      }
      pxR(ctx, c.x - 1, c.y - 1, 3, 2, '#3f5f9a');
    }
    for (const q of F.rods) {
      for (let k = 0; k < q.len; k++) {
        const px = q.x + Math.cos(q.ang) * (k - q.len / 2);
        const py = q.y + Math.sin(q.ang) * (k - q.len / 2) + (k === q.len - 1 ? 0.5 : 0);
        pxR(ctx, px, py, 1, 1, k % 2 ? '#d6336c' : '#c2185b');
      }
      if (q.found) {
        ctx.strokeStyle = '#5fcf62';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(q.x) - 4, Math.round(q.y) - 4, 8, 8);
      }
    }
    for (const m of S.marks) {
      if (m.t <= 0) continue;
      pxLine(ctx, m.x - 2, m.y - 2, m.x + 2, m.y + 2, '#ff6b6b');
      pxLine(ctx, m.x - 2, m.y + 2, m.x + 2, m.y - 2, '#ff6b6b');
    }
    // vignette lensa
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(CX, CY, RAD - 2, 0, Math.PI * 2);
    ctx.stroke();
    const found = F.rods.filter((q) => q.found).length;
    drawPixelText(ctx, 'ZN 100X', 136, 10, '#9fe0ff');
    drawPixelText(ctx, 'SEDIAAN ' + (S.i + 1) + '/3', 136, 22, '#ffffff');
    drawPixelText(ctx, 'DITEMUKAN', 136, 44, '#c9d1da');
    drawPixelText(ctx, String(found), 136, 54, '#ff8fb5');
    if (S.phase === 'grade') {
      drawPixelText(ctx, 'ASLI', 136, 70, '#c9d1da');
      drawPixelText(ctx, String(F.rods.length) + '/LP', 136, 80, '#ffd84d');
    }
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Gradasi benar ' + S.right + ' dari ' + slides.length + ' sediaan', ['BTA ditemukan ' + S.found + ' dari ' + S.total + ' · salah ketuk ' + S.miss + '.', 'Pewarnaan Ziehl-Neelsen: BTA tampak merah pada latar biru. Satu pasien terduga TBC diperiksa 2 sampel dahak; hasil positif → pengobatan TBC (TOSS TBC).']));
        b.appendChild(g.mgEndButtons('mikro'));
        return;
      }
      const sl = slides[S.i];
      mgHeadRow(b, 'Sediaan dahak ' + (S.i + 1) + ' dari ' + slides.length, S.phase === 'count' ? 'Ketuk setiap batang merah (BTA)' : 'Tentukan gradasi');
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      mgTap(cv, tap);
      if (S.phase === 'count') {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Basil tahan asam berupa batang tipis MERAH. Sel & lendir yang biru bukan BTA. Ketuk semua yang kamu lihat, lalu tekan Selesai.'));
        mgNextBtn(g, b, 'Selesai menghitung (Spasi)', doneCount);
      } else {
        if (sl.low) b.appendChild(h('div', 'pcl-mg-vignette pcl-small', '🔎 Kamu melanjutkan pemeriksaan hingga 100 lapang pandang: total ditemukan ' + sl.tot + ' BTA dalam 100 LP.'));
        else b.appendChild(h('div', 'pcl-mg-vignette pcl-small', '🔎 Lapang pandang lain serupa: rata-rata ' + sl.n + ' BTA per lapang pandang.'));
        if (!S.ans) {
          const grid = h('div', 'pcl-mg-opts');
          BTA_GRADES.forEach((G, i) => {
            const bt = g.btn(i + 1 + '. ' + G.n, 'pcl-btn-soft pcl-mg-opt', () => grade(i));
            bt.appendChild(h('span', 'pcl-xsmall pcl-muted', G.d));
            grid.appendChild(bt);
          });
          b.appendChild(grid);
        } else {
          const G = BTA_GRADES.find((x) => x.id === sl.g);
          mgFb(b, S.ans.ok, 'Gradasi: ' + G.n, 'Kriteria IUATLD/WHO: ' + G.d + '.');
          mgNextBtn(g, b, S.i + 1 < slides.length ? 'Sediaan berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
        }
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      for (const m of S.marks) m.t -= dt;
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.phase === 'count') doneCount();
      else if (S.ans) next();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      if (S.phase === 'grade' && !S.ans) {
        const k = mgKeyNum(code, BTA_GRADES.length);
        if (k >= 0) return grade(k), true;
      }
      return false;
    },
  };
  return mg;
};

/* ======================= SEIMBANGKAN SENTRIFUS ======================= */
MG_MAKERS.sentri = (g) => {
  const rounds = [
    { slots: 6, n: 2 },
    { slots: 6, n: 3 },
    { slots: 8, n: 4 },
    { slots: 8, n: 5 },
  ];
  const S = { r: 0, rot: [], spin: null, mist: 0, res: null, done: false, t: 0, msg: '' };
  const W = 200;
  const H = 112;
  const CX = 64;
  const CY = 58;
  const RR = 34;
  const reset = () => {
    S.rot = new Array(rounds[S.r].slots).fill(0);
    S.spin = null;
    S.msg = '';
  };
  reset();
  let cv = null;
  let mode = 1;
  const placed = () => S.rot.filter((v) => v === 1).length;
  const slotPos = (i, n, ang) => [CX + Math.cos(ang + (i / n) * Math.PI * 2 - Math.PI / 2) * RR, CY + Math.sin(ang + (i / n) * Math.PI * 2 - Math.PI / 2) * RR];
  const tapSlot = (i) => {
    if (S.spin) return;
    const R = rounds[S.r];
    if (S.rot[i]) S.rot[i] = 0;
    else if (mode === 1 && placed() >= R.n) {
      S.msg = 'Semua ' + R.n + ' tabung sampel sudah terpasang. Pakai tabung penyeimbang (air) bila perlu.';
      g.audio.play('error');
    } else S.rot[i] = mode;
    g.audio.play('place');
    g.panel && g.panel.refresh();
  };
  const balanced = () => {
    const n = S.rot.length;
    let x = 0;
    let y = 0;
    S.rot.forEach((v, i) => {
      if (!v) return;
      x += Math.cos((i / n) * Math.PI * 2);
      y += Math.sin((i / n) * Math.PI * 2);
    });
    return Math.hypot(x, y) < 0.01;
  };
  const spin = () => {
    if (S.spin || S.done) return;
    const R = rounds[S.r];
    if (placed() < R.n) {
      S.msg = 'Masih ada ' + (R.n - placed()) + ' tabung sampel yang belum dipasang.';
      g.audio.play('error');
      return g.panel && g.panel.refresh();
    }
    const ok = balanced();
    S.spin = { t: 0, ok };
    if (!ok) S.mist++;
    g.audio.play(ok ? 'diag' : 'error');
    g.panel && g.panel.refresh();
  };
  const after = () => {
    if (S.done || !S.spin || S.spin.t < 1.6) return;
    if (!S.spin.ok) {
      S.spin = null;
      S.msg = 'Rotor goyang (UNBALANCE)! Atur ulang posisi tabung.';
      return g.panel && g.panel.refresh();
    }
    S.spin = null;
    if (S.r + 1 >= rounds.length) {
      S.res = g.mgFinish('sentri', Math.max(0, 1 - S.mist * 0.2), { mist: S.mist });
      S.done = true;
    } else {
      S.r++;
      reset();
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#eef2f5', '#d5dde3');
    pxBox(ctx, 14, 8, 100, 98, '#f7f9fa');
    pxR(ctx, 16, 10, 96, 4, '#c9d1da');
    const R = rounds[S.r];
    let ang = 0;
    let wob = 0;
    if (S.spin) {
      const k = Math.min(1, S.spin.t / 1.2);
      ang = S.spin.t * (6 + k * 30);
      if (!S.spin.ok) wob = Math.sin(S.t * 50) * 3 * k;
    }
    pxDisc(ctx, CX + wob, CY, RR + 9, '#7d8b94');
    pxDisc(ctx, CX + wob, CY, RR + 7, '#aab6be');
    pxDisc(ctx, CX + wob, CY, 6, '#5a6670');
    for (let i = 0; i < R.slots; i++) {
      const [x, y] = slotPos(i, R.slots, ang);
      pxDisc(ctx, x + wob, y, 5, '#3f4a52');
      const v = S.rot[i];
      if (v === 1) pxDisc(ctx, x + wob, y, 4, '#c0392b');
      else if (v === 2) pxDisc(ctx, x + wob, y, 4, '#5aa7ee');
      if (!S.spin) drawPixelText(ctx, String(i + 1), Math.round(x + (x - CX) * 0.42), Math.round(y + (y - CY) * 0.42) - 2, '#2a3a40', null, 'center');
    }
    drawPixelText(ctx, 'SAMPEL ' + placed() + '/' + R.n, 124, 12, '#c0392b');
    drawPixelText(ctx, 'AIR ' + S.rot.filter((v) => v === 2).length, 124, 24, '#3f7fd0');
    drawPixelText(ctx, 'ROTOR ' + R.slots, 124, 36, '#5a6670');
    if (S.spin) drawPixelText(ctx, S.spin.ok ? (S.spin.t > 1.2 ? 'OK 3000 RPM' : 'SPIN...') : 'UNBALANCE!', 124, 60, S.spin.ok ? '#2f9e5a' : '#c0392b');
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, S.mist ? S.mist + ' kali rotor tidak seimbang' : 'Semua putaran seimbang!', ['Tabung berisi volume sama harus berseberangan (simetris terhadap poros). Jumlah ganjil? Tambahkan tabung penyeimbang berisi air dengan volume sama, atau atur sudut simetris (mis. 3 tabung pada rotor 6 lubang: posisi 1-3-5).']));
        b.appendChild(g.mgEndButtons('sentri'));
        return;
      }
      const R = rounds[S.r];
      mgHeadRow(b, 'Putaran ' + (S.r + 1) + ' dari ' + rounds.length + ': ' + R.n + ' tabung sampel, rotor ' + R.slots + ' lubang', 'Salah: ' + S.mist);
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      mgTap(cv, (x, y) => {
        for (let i = 0; i < R.slots; i++) {
          const [sx, sy] = slotPos(i, R.slots, 0);
          if (Math.hypot(sx - x, sy - y) < 8) return tapSlot(i);
        }
      });
      b.appendChild(h('div', 'pcl-small ' + (S.msg ? 'pcl-bad-text' : 'pcl-muted'), S.msg || 'Ketuk lubang rotor untuk memasang/melepas tabung. Rotor harus seimbang sebelum diputar.'));
      const row = h('div', 'pcl-row pcl-center pcl-mg-ctrl pcl-wrap');
      row.append(
        g.btn((mode === 1 ? '● ' : '') + 'Tabung sampel', mode === 1 ? 'pcl-btn-ok' : 'pcl-btn-soft', () => { mode = 1; g.panel.refresh(); }),
        g.btn((mode === 2 ? '● ' : '') + 'Penyeimbang (air)', mode === 2 ? 'pcl-btn-ok' : 'pcl-btn-soft', () => { mode = 2; g.panel.refresh(); }),
        g.btn('Putar ▶ (Spasi)', 'pcl-btn-buy', spin)
      );
      b.appendChild(row);
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.spin) {
        S.spin.t += dt;
        after();
      }
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      spin();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      const R = rounds[S.r];
      const k = mgKeyNum(code, R.slots);
      if (k >= 0) return tapSlot(k), true;
      return false;
    },
  };
  return mg;
};

/* ======================= URUTAN TABUNG FLEBOTOMI ======================= */
const DRAW_TUBES = [
  { id: 'kultur', n: 'Botol kultur darah', cap: '#4f7a3a', body: '#e8f0e0', test: 'kultur darah (sepsis)' },
  { id: 'biru', n: 'Tutup biru muda — natrium sitrat', cap: '#7fc8f0', body: '#f4fbff', test: 'PT/APTT (koagulasi)' },
  { id: 'serum', n: 'Tutup merah/kuning — serum (gel)', cap: '#f2c230', body: '#fffaf0', test: 'kimia klinik & serologi' },
  { id: 'hijau', n: 'Tutup hijau — heparin', cap: '#3f9a4a', body: '#f2fff4', test: 'elektrolit & kimia cito' },
  { id: 'ungu', n: 'Tutup ungu — EDTA', cap: '#8b5fc7', body: '#faf6ff', test: 'darah lengkap & HbA1c' },
  { id: 'abu', n: 'Tutup abu-abu — natrium fluorida', cap: '#9aa3ae', body: '#f6f7f8', test: 'glukosa & laktat' },
];
MG_MAKERS.flebo = (g) => {
  const mkOrder = () => {
    const k = 3 + Math.floor(Math.random() * 3);
    const ids = shuffleArr([0, 1, 2, 3, 4, 5]).slice(0, k).sort((a, b) => a - b);
    return { need: ids, opts: shuffleArr(ids.slice()) };
  };
  const R = [mkOrder(), mkOrder(), mkOrder()];
  const S = { r: 0, got: [], mist: 0, flash: null, t: 0, res: null, done: false, fill: 0 };
  let cv = null;
  const W = 210;
  const H = 96;
  const tap = (ti) => {
    if (S.done) return;
    const rd = R[S.r];
    if (S.got.includes(ti)) return;
    const need = rd.need[S.got.length];
    if (ti === need) {
      S.got.push(ti);
      S.fill = 0;
      S.flash = { ok: true, t: 0.35 };
      g.audio.play('bubble');
      if (S.got.length === rd.need.length) {
        g.audio.play('diagDone');
        setTimeout(() => {
          if (g.mg !== mg) return;
          if (S.r + 1 >= R.length) {
            S.res = g.mgFinish('flebo', Math.max(0, 1 - S.mist / 6), { mist: S.mist });
            S.done = true;
          } else {
            S.r++;
            S.got = [];
          }
          g.panel && g.panel.refresh();
        }, 800);
      }
    } else {
      S.mist++;
      S.flash = { ok: false, t: 0.45, txt: DRAW_TUBES[ti].n.split(' — ')[0] + ' belum giliran. Ingat urutan: kultur → sitrat → serum → heparin → EDTA → fluorida.' };
      g.audio.play('hit1');
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#f3f6f8', '#dde5ea');
    // lengan & holder
    pxR(ctx, 0, 70, 70, 14, '#e8ad84');
    pxR(ctx, 0, 70, 70, 2, '#f7cba6');
    pxR(ctx, 22, 66, 18, 4, '#5aa7ee');
    pxBox(ctx, 60, 64, 24, 10, '#f4f7f8');
    pxR(ctx, 58, 68, 4, 2, '#c9d1da');
    // rak tabung terisi
    pxBox(ctx, 98, 76, 104, 8, '#c9d1da');
    const rd = R[S.r];
    S.got.forEach((ti, k) => {
      const T = DRAW_TUBES[ti];
      const x = 104 + k * 17;
      const last = k === S.got.length - 1;
      const lv = last ? Math.min(1, S.fill) : 1;
      pxBox(ctx, x, 40, 10, 34, T.body);
      pxR(ctx, x, 74 - Math.round(26 * lv), 10, Math.round(26 * lv), '#9b1c2c');
      pxBox(ctx, x - 1, 34, 12, 6, T.cap);
    });
    drawPixelText(ctx, 'TABUNG ' + S.got.length + '/' + rd.need.length, 104, 8, '#2a3a40');
    drawPixelText(ctx, 'ORDER ' + (S.r + 1) + '/3', 104, 18, '#5a6a7a');
    if (S.flash && S.flash.t > 0) {
      ctx.fillStyle = S.flash.ok ? 'rgba(95,207,98,0.16)' : 'rgba(229,72,77,0.2)';
      ctx.fillRect(0, 0, W, H);
    }
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, S.mist ? S.mist + ' tabung salah urutan' : 'Urutan sempurna!', ['Order of draw (CLSI): kultur darah → biru muda (sitrat) → merah/kuning (serum) → hijau (heparin) → ungu (EDTA) → abu-abu (fluorida).', 'Mengapa? Aditif bisa terbawa jarum: EDTA mencemari tabung kimia → kalium palsu tinggi & kalsium palsu rendah. Tabung sitrat harus terisi sampai garis (rasio 9:1).']));
        b.appendChild(g.mgEndButtons('flebo'));
        return;
      }
      const rd = R[S.r];
      mgHeadRow(b, 'Permintaan lab ' + (S.r + 1) + ' dari ' + R.length, 'Salah: ' + S.mist);
      const req = h('div', 'pcl-mg-vignette pcl-small');
      req.textContent = '📋 Pemeriksaan: ' + rd.need.map((i) => DRAW_TUBES[i].test).join(', ') + '. Ambil darah ke tabung dengan urutan yang benar.';
      b.appendChild(req);
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      if (S.flash && !S.flash.ok && S.flash.txt) b.appendChild(h('div', 'pcl-small pcl-bad-text', S.flash.txt));
      const grid = h('div', 'pcl-mg-opts');
      rd.opts.forEach((ti) => {
        if (S.got.includes(ti)) return;
        const T = DRAW_TUBES[ti];
        const bt = g.btn(T.n, 'pcl-btn-soft pcl-mg-opt', () => tap(ti));
        bt.style.borderLeft = '6px solid ' + T.cap;
        bt.appendChild(h('span', 'pcl-xsmall pcl-muted', 'untuk ' + T.test));
        grid.appendChild(bt);
      });
      b.appendChild(grid);
      draw();
    },
    tick(dt) {
      S.t += dt;
      S.fill += dt * 1.6;
      if (S.flash && S.flash.t > 0) S.flash.t -= dt;
      draw();
    },
  };
  return mg;
};
