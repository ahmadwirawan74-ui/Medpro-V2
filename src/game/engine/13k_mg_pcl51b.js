/* ===================================================================
 * 13k — PIXEL CLINIC 5.1 (MedPro 5.12): MINI-GAME BARU (bagian 2)
 *   Dosis Sirup Anak · Masak Isi Piringku · Senam Pagi (ritme) ·
 *   Susun Balok (Pojok Bermain Anak).
 * =================================================================== */
Object.assign(MG_INFO, {
  sirup: { name: 'Dosis Sirup Anak', sub: 'mg/kgBB → mL', icon: '🧴', desc: 'Hitung dosis paracetamol/ibuprofen sirup berdasarkan berat badan anak, isi spuit oral dengan tepat, lalu beri edukasi aman.', where: 'Loket Obat di Farmasi' },
  piring: { name: 'Masak Isi Piringku', sub: 'Gizi seimbang', icon: '🍽️', desc: 'Susun piring makan sesuai Isi Piringku: setengah piring sayur & buah, setengah lagi makanan pokok & lauk pauk — plus minuman yang tepat.', where: 'Dapur di rumah (atau Pusat Latihan)' },
  senam: { name: 'Senam Pagi', sub: 'Ikuti irama', icon: '🤸', desc: 'Gerak & ketuk tepat di garis mengikuti irama musik senam. Aktivitas fisik minimal 150 menit/minggu!', where: 'Karpet di rumah · Taman kota' },
  balok: { name: 'Susun Balok', sub: 'Pojok Bermain Anak', icon: '🧸', desc: 'Temani anak-anak yang menunggu: susun balok huruf setinggi mungkin. Makin presisi, makin tinggi menaranya!', where: 'Pojok Bermain Anak di Lobi' },
});

/* ======================= DOSIS SIRUP ANAK ======================= */
const SYRUP_DRUGS = {
  pct: { n: 'Paracetamol sirup', conc: 120, per: 5, dose: 10, range: '10–15 mg/kgBB per kali', c: '#e5484d', wts: [6, 12, 18] },
  ibu: { n: 'Ibuprofen sirup', conc: 100, per: 5, dose: 10, range: '5–10 mg/kgBB per kali', c: '#f39a3d', wts: [8, 10, 15, 20] },
};
const SYRUP_SAFE = [
  { q: 'Alat ukur yang tepat untuk sirup anak?', o: ['Spuit oral / sendok takar bawaan obat', 'Sendok makan dapur', 'Gelas minum', 'Kira-kira saja'], a: 0, why: 'Sendok dapur ukurannya tidak standar; pakai alat takar bawaan atau spuit oral.' },
  { q: 'Paracetamol boleh diberikan kembali…', o: ['Setiap 4–6 jam bila masih demam, sesuai anjuran', 'Setiap 1 jam sampai demam turun', 'Sekali seminggu', 'Sesering mungkin'], a: 0, why: 'Ikuti interval & batas harian di label/resep; jangan berlebihan.' },
  { q: 'Ibuprofen sebaiknya diminum…', o: ['Sesudah makan', 'Saat perut kosong', 'Bersama kopi', 'Sebelum tidur saja'], a: 0, why: 'Diminum sesudah makan untuk mengurangi iritasi lambung.' },
  { q: 'Bayi usia 4 bulan demam. Ibuprofen sirup…', o: ['Tidak dianjurkan untuk bayi < 6 bulan — periksakan ke dokter', 'Boleh dosis dewasa', 'Boleh setengah sendok makan', 'Boleh tanpa batas'], a: 0, why: 'Ibuprofen umumnya untuk anak ≥6 bulan; bayi demam perlu diperiksa dokter.' },
  { q: 'Tanda bahaya anak demam yang perlu segera ke fasyankes?', o: ['Kejang, sesak, lemas/tidak mau minum, bintik merah', 'Pilek ringan', 'Bersin sesekali', 'Nafsu makan sedikit turun sehari'], a: 0, why: 'Kejang, sesak, sangat lemas, tidak mau minum, atau ruam perdarahan → segera periksa.' },
];
MG_MAKERS.sirup = (g) => {
  const kids = [];
  const names = shuffleArr(['Adik Raka', 'Adik Nisa', 'Adik Bima', 'Adik Sari', 'Adik Dafa', 'Adik Aira']);
  const drugs = shuffleArr(['pct', 'ibu', 'pct']);
  for (let i = 0; i < 3; i++) {
    const D = SYRUP_DRUGS[drugs[i]];
    const bb = choice(D.wts);
    const mg = D.dose * bb;
    kids.push({ name: names[i], drug: drugs[i], bb, mg, ml: (mg * D.per) / D.conc, age: bb <= 8 ? '9 bulan' : bb <= 12 ? '2 tahun' : bb <= 15 ? '3 tahun' : bb <= 18 ? '5 tahun' : '6 tahun' });
  }
  const safe = shuffleArr(SYRUP_SAFE.slice());
  const S = { i: 0, step: 'mg', opts: [], mgAns: null, fill: 0, filling: false, fillDone: null, safeAns: null, sc: 0, done: false, res: null, t: 0 };
  let cv = null;
  const W = 200;
  const H = 96;
  const cur = () => kids[S.i];
  const mkOpts = () => {
    const k = cur();
    const D = SYRUP_DRUGS[k.drug];
    S.opts = shuffleArr([k.mg, k.bb, k.mg * 10, Math.round(k.mg / 2)].filter((v, i, a) => a.indexOf(v) === i)).slice(0, 4);
    if (!S.opts.includes(k.mg)) S.opts[0] = k.mg;
    void D;
  };
  mkOpts();
  const pickMg = (i) => {
    if (S.step !== 'mg' || S.mgAns != null) return;
    S.mgAns = i;
    const ok = S.opts[i] === cur().mg;
    if (ok) S.sc += 0.35;
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const toFill = () => {
    if (S.step !== 'mg' || S.mgAns == null) return;
    S.step = 'fill';
    S.fill = 0;
    g.panel && g.panel.refresh();
  };
  const doneFill = () => {
    if (S.step !== 'fill' || S.fillDone) return;
    S.filling = false;
    const err = Math.abs(S.fill - cur().ml);
    S.fillDone = { err };
    S.sc += err <= 0.25 ? 0.45 : err <= 0.6 ? 0.3 : err <= 1.2 ? 0.12 : 0;
    g.audio.play(err <= 0.25 ? 'hit3' : err <= 0.6 ? 'hit2' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const toSafe = () => {
    if (S.step !== 'fill' || !S.fillDone) return;
    S.step = 'safe';
    g.panel && g.panel.refresh();
  };
  const pickSafe = (i) => {
    if (S.step !== 'safe' || S.safeAns != null) return;
    S.safeAns = i;
    const Q = safe[S.i % safe.length];
    if (i === Q.a) S.sc += 0.2;
    g.audio.play(i === Q.a ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (S.done || S.step !== 'safe' || S.safeAns == null) return;
    if (S.i + 1 >= kids.length) {
      S.res = g.mgFinish('sirup', S.sc / kids.length, {});
      S.done = true;
    } else {
      S.i++;
      Object.assign(S, { step: 'mg', mgAns: null, fill: 0, filling: false, fillDone: null, safeAns: null });
      mkOpts();
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const k = cur();
    const D = SYRUP_DRUGS[k.drug];
    mgBg(ctx, W, H, '#f4f7f8', '#dfe6ec');
    // botol sirup
    pxBox(ctx, 18, 34, 30, 48, '#b5651d');
    pxR(ctx, 24, 26, 18, 8, '#2f3542');
    pxBox(ctx, 21, 46, 24, 22, '#ffffff');
    pxR(ctx, 23, 49, 20, 4, D.c);
    drawPixelText(ctx, String(D.conc), 33, 56, '#2a3a40', null, 'center');
    drawPixelText(ctx, 'MG/5ML', 33, 62, '#2a3a40', null, 'center');
    // spuit oral 10 mL
    const x0 = 64;
    const y0 = 44;
    const len = 120;
    pxBox(ctx, x0, y0, len, 14, '#f4fbff');
    for (let m = 0; m <= 10; m += 0.5) {
      const x = x0 + 4 + Math.round((m / 10) * (len - 8));
      pxR(ctx, x, y0, 1, m % 1 === 0 ? 5 : 3, '#5a6a7a');
      if (m % 2 === 0) drawPixelText(ctx, String(m), x, y0 + 16, '#5a6a7a', null, 'center');
    }
    const fx = Math.round(((S.step === 'mg' ? 0 : S.fill) / 10) * (len - 8));
    pxR(ctx, x0 + 4, y0 + 5, fx, 8, D.c);
    pxR(ctx, x0 + 4, y0 + 5, fx, 2, shade(D.c, 0.3));
    pxR(ctx, x0 - 6, y0 + 5, 6, 4, '#c9d1da');
    pxR(ctx, x0 + 4 + fx, y0 - 3, 3, 20, '#2f3542');
    pxR(ctx, x0 + 7 + fx, y0 + 5, len - 7 - fx, 4, '#c9d1da');
    drawPixelText(ctx, (S.step === 'mg' ? 0 : S.fill).toFixed(1).replace('.', ',') + ' ML', 196, 6, '#2a3a40', null, 'right');
    if (S.fillDone) {
      const tx = x0 + 4 + Math.round((k.ml / 10) * (len - 8));
      pxR(ctx, tx, y0 - 6, 1, 24, '#2f8a4a');
    }
  };
  const holdBtn = (label, onDown, onUp) => {
    const bt = g.btn(label, 'pcl-btn-ok', () => {});
    bt.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onDown();
    });
    const up = () => onUp();
    bt.addEventListener('pointerup', up);
    bt.addEventListener('pointerleave', up);
    bt.addEventListener('pointercancel', up);
    return bt;
  };
  return {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Dosis sirup anak selesai', [
          'Langkah: dosis (mg) = dosis per kgBB × berat badan → volume (mL) = dosis ÷ kadar sirup × 5 mL.',
          'Paracetamol 10–15 mg/kgBB per kali; ibuprofen 5–10 mg/kgBB per kali (umumnya untuk anak ≥6 bulan). Ini latihan hitung — selalu ikuti resep & label obat.',
          'Gunakan spuit oral/sendok takar, bukan sendok makan dapur.',
        ]));
        b.appendChild(g.mgEndButtons('sirup'));
        return;
      }
      const k = cur();
      const D = SYRUP_DRUGS[k.drug];
      mgHeadRow(b, k.name + ' · ' + k.age + ' · BB ' + k.bb + ' kg', 'Anak ' + (S.i + 1) + ' dari ' + kids.length);
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      b.appendChild(h('div', 'pcl-mg-vignette pcl-small', '💊 ' + D.n + ' ' + D.conc + ' mg/5 mL · dosis resep: ' + D.dose + ' mg/kgBB per kali (rentang ' + D.range + ').'));
      if (S.step === 'mg') {
        b.appendChild(h('p', 'pcl-p', 'Berapa mg sekali minum untuk ' + k.name + '?'));
        if (S.mgAns == null) {
          const grid = h('div', 'pcl-mg-opts');
          S.opts.forEach((v, i) => grid.appendChild(g.btn(i + 1 + '. ' + v + ' mg', 'pcl-btn-soft pcl-mg-opt', () => pickMg(i))));
          b.appendChild(grid);
        } else {
          const ok = S.opts[S.mgAns] === k.mg;
          mgFb(b, ok, k.mg + ' mg', D.dose + ' mg × ' + k.bb + ' kg = ' + k.mg + ' mg.');
          mgNextBtn(g, b, 'Isi spuit (Spasi)', toFill);
        }
      } else if (S.step === 'fill') {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Tahan tombol "Isi" untuk menarik sirup ke spuit; lepas untuk berhenti. Target: ' + k.mg + ' mg dari sirup ' + D.conc + ' mg/5 mL.'));
        if (!S.fillDone) {
          const row = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-ctrl');
          row.append(
            holdBtn('⬆ Tahan untuk isi', () => (S.filling = true), () => (S.filling = false)),
            g.btn('−0,5 mL', 'pcl-btn-ghost', () => (S.fill = Math.max(0, Math.round((S.fill - 0.5) * 2) / 2))),
            g.btn('Selesai', 'pcl-btn-primary', doneFill)
          );
          b.appendChild(row);
        } else {
          const e = S.fillDone.err;
          mgFb(b, e <= 0.25, 'Volume tepat: ' + k.ml.toString().replace('.', ',') + ' mL', k.mg + ' mg ÷ ' + D.conc + ' mg × 5 mL = ' + k.ml.toString().replace('.', ',') + ' mL. ' + (e <= 0.25 ? 'Isianmu pas!' : 'Isianmu meleset ' + e.toFixed(1).replace('.', ',') + ' mL.'));
          mgNextBtn(g, b, 'Edukasi orang tua (Spasi)', toSafe);
        }
      } else {
        const Q = safe[S.i % safe.length];
        b.appendChild(h('p', 'pcl-p', Q.q));
        if (S.safeAns == null) {
          const grid = h('div', 'pcl-mg-opts');
          Q.o.forEach((o, i) => grid.appendChild(g.btn(i + 1 + '. ' + o, 'pcl-btn-soft pcl-mg-opt', () => pickSafe(i))));
          b.appendChild(grid);
        } else {
          mgFb(b, S.safeAns === Q.a, Q.o[Q.a], Q.why);
          mgNextBtn(g, b, S.i + 1 < kids.length ? 'Anak berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
        }
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.step === 'fill' && S.filling && !S.fillDone) S.fill = Math.min(10, S.fill + dt * 1.6);
      draw();
    },
    press() {
      if (S.done) return;
      if (S.step === 'mg' && S.mgAns != null) toFill();
      else if (S.step === 'fill') (S.fillDone ? toSafe : doneFill)();
      else if (S.step === 'safe') next();
    },
    key(code) {
      if (S.done) return false;
      if (S.step === 'mg' && S.mgAns == null) {
        const k = mgKeyNum(code, S.opts.length);
        if (k >= 0) return pickMg(k), true;
      }
      if (S.step === 'safe' && S.safeAns == null) {
        const k = mgKeyNum(code, 4);
        if (k >= 0) return pickSafe(k), true;
      }
      return false;
    },
  };
};

/* ======================= MASAK ISI PIRINGKU ======================= */
const PLATE_FOODS = [
  { id: 'nasi', n: 'Nasi', ic: '🍚', gr: 'pokok', c: '#f7f3ea' },
  { id: 'jagung', n: 'Jagung', ic: '🌽', gr: 'pokok', c: '#f0c050' },
  { id: 'ubi', n: 'Ubi rebus', ic: '🍠', gr: 'pokok', c: '#c8693f' },
  { id: 'ikan', n: 'Ikan bakar', ic: '🐟', gr: 'lauk', c: '#9aa3ae' },
  { id: 'tempe', n: 'Tempe', ic: '🟫', gr: 'lauk', c: '#d9b27a' },
  { id: 'telur', n: 'Telur rebus', ic: '🥚', gr: 'lauk', c: '#ffffff' },
  { id: 'bayam', n: 'Sayur bayam', ic: '🥬', gr: 'sayur', c: '#4f9a46' },
  { id: 'wortel', n: 'Tumis wortel & buncis', ic: '🥕', gr: 'sayur', c: '#e8873a' },
  { id: 'pisang', n: 'Pisang', ic: '🍌', gr: 'buah', c: '#ffd84d' },
  { id: 'pepaya', n: 'Pepaya', ic: '🍈', gr: 'buah', c: '#f39a3d' },
  { id: 'gorengan', n: 'Gorengan', ic: '🍤', gr: 'ggl', c: '#c99a2a' },
  { id: 'kerupuk', n: 'Kerupuk', ic: '🍘', gr: 'ggl', c: '#f4e2b8' },
];
const PLATE_TARGET = { pokok: 2, lauk: 1, sayur: 2, buah: 1 };
const PLATE_DRINKS = [
  { id: 'air', n: 'Air putih', ic: '💧', ok: true },
  { id: 'teh', n: 'Es teh manis', ic: '🧋', ok: false },
  { id: 'soda', n: 'Minuman bersoda', ic: '🥤', ok: false },
];
MG_MAKERS.piring = (g, opts) => {
  const rounds = ['Makan siang dokter', 'Bekal anak sekolah'];
  const S = { r: 0, slots: [], drink: null, served: null, sc: 0, done: false, res: null, t: 0 };
  let cv = null;
  const W = 160;
  const H = 110;
  const addFood = (f) => {
    if (S.served || S.slots.length >= 6) return;
    S.slots.push(f);
    g.audio.play('place');
    g.panel && g.panel.refresh();
  };
  const removeAt = (i) => {
    if (S.served || i < 0 || i >= S.slots.length) return;
    S.slots.splice(i, 1);
    g.audio.play('click');
    g.panel && g.panel.refresh();
  };
  const serve = () => {
    if (S.served || S.slots.length < 6 || !S.drink) return;
    const cnt = { pokok: 0, lauk: 0, sayur: 0, buah: 0, ggl: 0 };
    for (const f of S.slots) cnt[f.gr]++;
    let pen = 0;
    for (const k of Object.keys(PLATE_TARGET)) pen += Math.abs(cnt[k] - PLATE_TARGET[k]);
    pen += cnt.ggl;
    const plate = Math.max(0, 1 - pen * 0.2);
    const drinkOk = S.drink.ok ? 1 : 0;
    const variety = new Set(S.slots.map((f) => f.id)).size >= 4 ? 1 : 0.6;
    const s = plate * 0.7 + drinkOk * 0.2 + variety * 0.1;
    S.sc += s;
    S.served = { cnt, s, plate };
    g.audio.play(s >= 0.85 ? 'quest' : s >= 0.6 ? 'hit2' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (S.done || !S.served) return;
    if (S.r + 1 >= rounds.length) {
      S.res = g.mgFinish('piring', S.sc / rounds.length, {});
      S.done = true;
      if (opts && opts.onDone) opts.onDone(S.sc / rounds.length);
    } else {
      S.r++;
      Object.assign(S, { slots: [], drink: null, served: null });
    }
    g.panel && g.panel.refresh();
  };
  // 6 petak piring: kiri = pokok, pokok, lauk · kanan = sayur, sayur, buah
  const slotPos = (i) => {
    const ang = (-Math.PI / 2) + (i * Math.PI) / 3 + Math.PI / 6;
    return [80 + Math.cos(ang) * 24, 56 + Math.sin(ang) * 24];
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#f6efe2', '#e9dcc4');
    // taplak kotak-kotak
    for (let y = 0; y < H; y += 10) for (let x = (y / 10) % 2 ? 0 : 10; x < W; x += 20) pxR(ctx, x, y, 10, 10, 'rgba(229,72,77,0.12)');
    pxDisc(ctx, 80, 57, 44, '#c9d1da');
    pxDisc(ctx, 80, 56, 43, '#ffffff');
    pxDisc(ctx, 80, 56, 36, '#f4f7f8');
    // garis bagi Isi Piringku
    pxR(ctx, 80, 18, 1, 76, '#dfe6ee');
    pxLine(ctx, 80, 56, 47, 37, '#dfe6ee');
    pxLine(ctx, 80, 56, 113, 37, '#dfe6ee');
    S.slots.forEach((f, i) => {
      const [x, y] = slotPos(i);
      pxDisc(ctx, x, y, 10, f.c);
      pxDisc(ctx, x - 3, y - 3, 3, shade(f.c, 0.25));
      for (let k = 0; k < 5; k++) pxR(ctx, x - 6 + ((k * 5) % 12), y - 2 + ((k * 3) % 6), 2, 2, shade(f.c, -0.2));
    });
    for (let i = S.slots.length; i < 6; i++) {
      const [x, y] = slotPos(i);
      pxR(ctx, x - 1, y - 1, 3, 3, '#dfe6ee');
    }
    // gelas
    pxBox(ctx, 136, 64, 14, 22, S.drink ? (S.drink.ok ? '#cfeaff' : '#c99a2a') : '#f4fbff');
    pxR(ctx, 137, 65, 12, 3, '#ffffff');
    drawPixelText(ctx, 'POKOK & LAUK', 48, 100, '#8a6a52', null, 'center');
    drawPixelText(ctx, 'SAYUR & BUAH', 112, 100, '#3f7a3a', null, 'center');
  };
  return {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Isi Piringku tersaji!', [
          'Setengah piring: sayur & buah (sayur lebih banyak). Setengah lagi: makanan pokok & lauk pauk (pokok lebih banyak).',
          'Batasi gula 4 sendok makan, garam 1 sendok teh, lemak 5 sendok makan per hari. Minum air putih cukup.',
          'Variasikan lauk (ikan, telur, tempe, tahu) & sayur berwarna setiap hari.',
        ]));
        b.appendChild(g.mgEndButtons('piring'));
        return;
      }
      mgHeadRow(b, rounds[S.r], 'Piring ' + (S.r + 1) + ' dari ' + rounds.length + ' · ' + S.slots.length + '/6 porsi');
      cv = mgCanvas(W, H);
      mgTap(cv, (x, y) => {
        let best = -1;
        let bd = 13;
        S.slots.forEach((f, i) => {
          const [sx, sy] = slotPos(i);
          const d = Math.hypot(x - sx, y - sy);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        removeAt(best);
      });
      b.appendChild(cv);
      if (!S.served) {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Ketuk makanan untuk menaruhnya di piring (6 porsi); ketuk porsi di piring untuk mengangkatnya. Pilih juga minumannya.'));
        const grid = h('div', 'pcl-plate-foods');
        for (const f of PLATE_FOODS) grid.appendChild(g.btn(f.ic + ' ' + f.n, 'pcl-btn-soft pcl-btn-sm', () => addFood(f)));
        b.appendChild(grid);
        const dr = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-ctrl');
        for (const d of PLATE_DRINKS) dr.appendChild(g.btn(d.ic + ' ' + d.n, 'pcl-tab pcl-tab-sm' + (S.drink === d ? ' pcl-on' : ''), () => ((S.drink = d), g.panel && g.panel.refresh())));
        b.appendChild(dr);
        const can = S.slots.length >= 6 && S.drink;
        const row = h('div', 'pcl-row pcl-center pcl-mg-endrow');
        const bt = g.btn(can ? 'Sajikan (Spasi)' : S.slots.length < 6 ? 'Isi ' + (6 - S.slots.length) + ' porsi lagi' : 'Pilih minuman dulu', can ? 'pcl-btn-ok' : 'pcl-btn-ghost', serve);
        if (!can) bt.disabled = true;
        row.appendChild(bt);
        b.appendChild(row);
      } else {
        const c = S.served.cnt;
        const lines = ['Pokok ' + c.pokok + '/2 · Lauk ' + c.lauk + '/1 · Sayur ' + c.sayur + '/2 · Buah ' + c.buah + '/1' + (c.ggl ? ' · tinggi garam/lemak: ' + c.ggl : ''), 'Minuman: ' + S.drink.n + (S.drink.ok ? ' ✓' : ' — tinggi gula, ganti air putih.')];
        mgFb(b, S.served.s >= 0.75, S.served.s >= 0.9 ? 'Gizi seimbang sempurna!' : S.served.s >= 0.75 ? 'Hampir seimbang' : 'Belum seimbang', lines.join(' '));
        mgNextBtn(g, b, S.r + 1 < rounds.length ? 'Piring berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
    },
    press() {
      if (S.done) return;
      if (!S.served) serve();
      else next();
    },
    key() {
      return false;
    },
  };
};

/* ======================= SENAM PAGI (RITME) ======================= */
const SENAM_LANES = [
  { k: 'ArrowLeft', c: '#e5484d', ic: '◀' },
  { k: 'ArrowDown', c: '#4f82d8', ic: '▼' },
  { k: 'ArrowUp', c: '#5fae48', ic: '▲' },
  { k: 'ArrowRight', c: '#f0c050', ic: '▶' },
];
MG_MAKERS.senam = (g) => {
  const W = 200;
  const H = 130;
  const BEAT = 0.5;
  const notes = [];
  const patt = [0, 1, 2, 3, 3, 2, 1, 0, 0, 2, 1, 3, 1, 1, 2, 2, 0, 3, 0, 3, 2, 1, 2, 1, 0, 1, 2, 3];
  let tt = 1.6;
  patt.forEach((ln, i) => {
    notes.push({ ln, t: tt, hit: null });
    tt += i % 8 === 7 ? BEAT * 2 : BEAT;
  });
  const END = tt + 1.2;
  const S = { t: 0, perf: 0, good: 0, miss: 0, combo: 0, best: 0, fx: [], done: false, res: null, started: false, beatN: -1 };
  let cv = null;
  const HIT_Y = 108;
  const SPEED = 60;
  const laneX = (ln) => 84 + ln * 28;
  const judge = (ln) => {
    if (S.done || !S.started) return;
    let best = null;
    let bd = 1e9;
    for (const n of notes) {
      if (n.hit || n.ln !== ln) continue;
      const d = Math.abs(n.t - S.t);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    if (best && bd <= 0.2) {
      best.hit = bd <= 0.09 ? 'perf' : 'good';
      if (best.hit === 'perf') S.perf++;
      else S.good++;
      S.combo++;
      S.best = Math.max(S.best, S.combo);
      S.fx.push({ ln, t: 0.3, txt: best.hit === 'perf' ? 'PAS!' : 'OKE' });
      g.audio.play(best.hit === 'perf' ? 'hit3' : 'hit2');
    } else {
      S.combo = 0;
      g.audio.play('click');
    }
  };
  const finish = () => {
    if (S.done) return;
    const sc = (S.perf + S.good * 0.6) / notes.length;
    S.res = g.mgFinish('senam', sc, { combo: S.best });
    S.done = true;
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#bfe3f7', '#e8f6df');
    // matahari pagi & rumput
    pxDisc(ctx, 30, 22, 12, '#ffe27a');
    pxDisc(ctx, 30, 22, 9, '#fff2b0');
    pxR(ctx, 0, 112, 70, 18, '#7cc45a');
    // dokter senam (pose bergantian sesuai ketukan)
    const beat = Math.floor(S.t / BEAT);
    const pose = [6, 0, 6, 4][((beat % 4) + 4) % 4];
    const look = (g.st && g.st.look) || { hairStyle: 'pendek', outfit: 'coat' };
    const spr = getCharSprite(look, beat % 8 < 4 ? 'down' : 'left', pose, '').canvas;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, 18, 56 - (pose === 6 ? 2 : 0), 36, 60);
    ctx.restore();
    // jalur nada
    SENAM_LANES.forEach((L, i) => {
      const x = laneX(i);
      pxR(ctx, x - 9, 0, 18, H, 'rgba(255,255,255,0.35)');
      pxBox(ctx, x - 8, HIT_Y - 4, 16, 8, shade(L.c, 0.35));
      // panah kecil
      for (let k = 0; k < 3; k++) {
        if (i === 0) pxR(ctx, x - 2 + k, HIT_Y - k, 1, 1 + k * 2, '#ffffff');
        else if (i === 3) pxR(ctx, x + 2 - k, HIT_Y - k, 1, 1 + k * 2, '#ffffff');
        else if (i === 1) pxR(ctx, x - k, HIT_Y + 2 - k, 1 + k * 2, 1, '#ffffff');
        else pxR(ctx, x - k, HIT_Y - 2 + k, 1 + k * 2, 1, '#ffffff');
      }
    });
    for (const n of notes) {
      if (n.hit) continue;
      const y = HIT_Y - (n.t - S.t) * SPEED;
      if (y < -10 || y > H + 6) continue;
      const x = laneX(n.ln);
      pxBox(ctx, x - 7, y - 4, 14, 8, SENAM_LANES[n.ln].c);
      pxR(ctx, x - 5, y - 3, 10, 2, shade(SENAM_LANES[n.ln].c, 0.35));
    }
    for (const f of S.fx) drawPixelText(ctx, f.txt, laneX(f.ln), HIT_Y - 22 - (0.3 - f.t) * 30, '#ffffff', OUTLINE_COL, 'center');
    drawPixelText(ctx, 'KOMBO ' + S.combo, 6, 4, '#2a3a40');
    if (!S.started) drawPixelText(ctx, 'SIAP...', 130, 50, '#2a3a40', null, 'center');
  };
  return {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Senam selesai! Kombo terbaik ' + S.best, [
          'Aktivitas fisik minimal 150 menit per minggu (±30 menit, 5 hari) dengan intensitas sedang — senam, jalan cepat, bersepeda.',
          'Pemanasan & pendinginan 5–10 menit; minum air putih yang cukup.',
        ]));
        b.appendChild(g.mgEndButtons('senam'));
        return;
      }
      mgHeadRow(b, 'Senam Pagi Sehat', 'Pas ' + S.perf + ' · Oke ' + S.good);
      cv = mgCanvas(W, H);
      cv.classList.add('pcl-mg-cv-mid');
      mgTap(cv, (x) => {
        for (let i = 0; i < 4; i++) if (Math.abs(x - laneX(i)) <= 13) return judge(i);
      });
      b.appendChild(cv);
      b.appendChild(h('p', 'pcl-p pcl-small', 'Ketuk jalur (atau tombol panah ← ↓ ↑ →) tepat saat balok warna menyentuh garis bawah.'));
      const row = h('div', 'pcl-row pcl-center pcl-senam-pads');
      SENAM_LANES.forEach((L, i) => {
        const bt = g.btn(L.ic, 'pcl-btn-soft pcl-senam-pad', () => {});
        bt.style.background = L.c;
        bt.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          judge(i);
        });
        row.appendChild(bt);
      });
      b.appendChild(row);
      draw();
    },
    tick(dt) {
      if (S.done) return;
      S.t += dt;
      if (!S.started && S.t > 0.3) S.started = true;
      const bn = Math.floor(S.t / BEAT);
      if (bn !== S.beatN) {
        S.beatN = bn;
        if (g.audio && g.audio.tone && !g.settings.muted) g.audio.tone(bn % 4 === 0 ? 880 : 660, 0.04, { type: 'square', vol: 0.025 });
      }
      for (const n of notes) {
        if (!n.hit && S.t - n.t > 0.22) {
          n.hit = 'miss';
          S.miss++;
          S.combo = 0;
        }
      }
      for (let i = S.fx.length - 1; i >= 0; i--) {
        S.fx[i].t -= dt;
        if (S.fx[i].t <= 0) S.fx.splice(i, 1);
      }
      if (S.t >= END) finish();
      draw();
    },
    press() {},
    key(code) {
      if (S.done) return false;
      const i = SENAM_LANES.findIndex((L) => L.k === code);
      if (i >= 0) return judge(i), true;
      const k = mgKeyNum(code, 4);
      if (k >= 0) return judge(k), true;
      return false;
    },
  };
};

/* ======================= SUSUN BALOK ======================= */
const BLOCK_COLS = ['#e5484d', '#4f82d8', '#f0c050', '#5fae48', '#9a6bd0', '#f39a3d', '#2f9c98', '#ff8fb5', '#c8693f', '#3f6fc0', '#8fd06a', '#e2843a'];
MG_MAKERS.balok = (g, opts) => {
  const W = 120;
  const H = 160;
  const GOAL = 10;
  const BH = 11;
  const S = { stack: [{ x: 30, w: 60 }], cur: null, dir: 1, speed: 46, perfect: 0, done: false, res: null, t: 0, over: false, cam: 0, drops: [] };
  let cv = null;
  const spawn = () => {
    const top = S.stack[S.stack.length - 1];
    S.cur = { x: S.dir > 0 ? -6 : W - top.w + 6, w: top.w };
    S.speed = 46 + S.stack.length * 5;
  };
  spawn();
  const finish = () => {
    if (S.done) return;
    const lv = S.stack.length - 1;
    const sc = Math.min(1, lv / GOAL) * 0.75 + Math.min(1, S.perfect / 4) * 0.25;
    S.res = g.mgFinish('balok', sc, { lv });
    S.done = true;
    if (opts && opts.onDone) opts.onDone(sc, lv);
    g.panel && g.panel.refresh();
  };
  const drop = () => {
    if (S.done || !S.cur) return;
    const top = S.stack[S.stack.length - 1];
    const c = S.cur;
    let off = c.x - top.x;
    if (Math.abs(off) <= 1.5) {
      off = 0;
      c.x = top.x;
      S.perfect++;
      g.audio.play('hit3');
    } else g.audio.play('place');
    const nx = Math.max(c.x, top.x);
    const nw = Math.min(c.x + c.w, top.x + top.w) - nx;
    if (nw <= 1) {
      S.drops.push({ x: c.x, w: c.w, y: 0, vy: 0, lv: S.stack.length });
      S.cur = null;
      S.over = true;
      g.audio.play('error');
      setTimeout(finish, 600);
      return;
    }
    if (nw < c.w) S.drops.push({ x: off > 0 ? nx + nw : c.x, w: c.w - nw, y: 0, vy: 0, lv: S.stack.length });
    S.stack.push({ x: nx, w: nw });
    S.dir = -S.dir;
    if (S.stack.length - 1 >= GOAL) {
      S.cur = null;
      g.audio.play('quest');
      setTimeout(finish, 500);
      return;
    }
    spawn();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#fff3d6', '#ffd9e4');
    const baseY = H - 14 + S.cam;
    pxR(ctx, 0, baseY + BH, W, H, '#ff8fb5');
    for (let x = 0; x < W; x += 16) pxR(ctx, x, baseY + BH, 8, H, '#7fc4f5');
    const blk = (x, y, w, i) => {
      const c = BLOCK_COLS[i % BLOCK_COLS.length];
      pxBox(ctx, x, y, w, BH - 1, c);
      pxR(ctx, x, y, w, 2, shade(c, 0.3));
      if (w >= 8) drawPixelText(ctx, String.fromCharCode(65 + (i % 26)), x + w / 2, y + 2, '#ffffff', null, 'center');
    };
    S.stack.forEach((s, i) => blk(s.x, baseY - i * BH, s.w, i));
    if (S.cur) blk(S.cur.x, baseY - S.stack.length * BH, S.cur.w, S.stack.length);
    for (const d of S.drops) blk(d.x, baseY - d.lv * BH + d.y, d.w, d.lv);
    drawPixelText(ctx, 'TINGKAT ' + (S.stack.length - 1) + '/' + GOAL, 4, 4, '#5a3a4a');
  };
  return {
    build(b) {
      cv = null;
      if (S.done) {
        const lv = S.stack.length - 1;
        b.appendChild(g.mgResultBox(S.res, lv >= GOAL ? 'Menara jadi! Anak-anak bersorak 🎉' : 'Menara setinggi ' + lv + ' balok', [
          'Bermain menurunkan kecemasan anak saat menunggu di fasilitas kesehatan.',
          'Pojok bermain perlu dibersihkan rutin & mainan dicuci — cegah penularan infeksi antaranak.',
        ]));
        b.appendChild(g.mgEndButtons('balok'));
        return;
      }
      mgHeadRow(b, 'Susun balok bersama anak-anak', 'Presisi sempurna: ' + S.perfect);
      cv = mgCanvas(W, H);
      cv.classList.add('pcl-mg-cv-tall');
      mgTap(cv, () => drop());
      b.appendChild(cv);
      b.appendChild(h('p', 'pcl-p pcl-small', 'Ketuk layar (atau Spasi) untuk menjatuhkan balok. Bagian yang menggantung akan jatuh — usahakan tepat di atas balok sebelumnya!'));
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.cur) {
        S.cur.x += S.dir * S.speed * dt;
        const top = S.stack[S.stack.length - 1];
        if (S.cur.x > W - S.cur.w + 14 && S.dir > 0) S.dir = -1;
        if (S.cur.x < -14 && S.dir < 0) S.dir = 1;
        void top;
      }
      const want = Math.max(0, (S.stack.length - 7) * BH);
      S.cam += (want - S.cam) * Math.min(1, dt * 4);
      for (const d of S.drops) {
        d.vy += 300 * dt;
        d.y += d.vy * dt;
      }
      draw();
    },
    press() {
      if (!S.done) drop();
    },
    key() {
      return false;
    },
  };
};
