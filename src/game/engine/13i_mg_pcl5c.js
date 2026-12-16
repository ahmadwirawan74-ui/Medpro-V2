/* ===================================================================
 * 13i — PIXEL CLINIC 5 (MedPro 5.11): MINI-GAME BARU (bagian 3)
 *   Tetesan Infus, Terapi Oksigen, Ukur IMT, Kuis Tulang, Sterilisasi Autoklaf.
 * =================================================================== */
Object.assign(MG_INFO, {
  infus: { name: 'Hitung Tetesan Infus', sub: 'Rumus & atur klem', icon: '💧', desc: 'Hitung tetes per menit dari volume, lama pemberian & faktor tetes set infus, lalu atur roller clamp sampai tetesannya pas.', where: 'Tiang Infus di IGD & Rawat Inap' },
  o2: { name: 'Terapi Oksigen', sub: 'Alat & aliran tepat', icon: '🫧', desc: 'Pilih tanpa O₂, nasal kanul, sungkup sederhana, NRM, atau Venturi beserta alirannya untuk mencapai target SpO₂ setiap pasien.', where: 'Tabung Oksigen & Nebulizer di IGD' },
  imt: { name: 'Ukur IMT & Status Gizi', sub: 'Timbang, ukur, klasifikasi', icon: '⚖️', desc: 'Catat berat saat angka stabil, ukur tinggi badan tepat di puncak kepala, lalu tentukan status gizi (Kemenkes) & obesitas sentral.', where: 'Timbangan & Pengukur TB di Poli Umum' },
  tulang: { name: 'Kuis Tulang Kerangka', sub: 'Tunjuk tulangnya', icon: '🦴', desc: 'Model kerangka minta ditunjuk: femur, radius, ulna, klavikula, patela, tibia, fibula, sternum, dan lainnya.', where: 'Model Kerangka (dekorasi rumah)' },
  steril: { name: 'Sterilisasi Alat', sub: 'Alur & autoklaf', icon: '♨️', desc: 'Susun alur pemrosesan alat (dekontaminasi → cuci → kering → kemas → autoklaf → simpan) dan putuskan saat indikator gagal.', where: 'Lemari Alat Medis di Poli & Lab' },
});

/* ======================= HITUNG TETESAN INFUS ======================= */
const IV_ORDERS = [
  { f: 'RL 500 mL dalam 4 jam', v: 500, hr: 4, fk: 20 },
  { f: 'NaCl 0,9% 1000 mL dalam 24 jam', v: 1000, hr: 24, fk: 20 },
  { f: 'D5% 500 mL dalam 8 jam (set mikro)', v: 500, hr: 8, fk: 60 },
  { f: 'RL 1000 mL dalam 8 jam (set makro 15)', v: 1000, hr: 8, fk: 15 },
  { f: 'NaCl 0,9% 500 mL dalam 6 jam', v: 500, hr: 6, fk: 20 },
  { f: 'KAEN 3B 500 mL dalam 12 jam (set mikro)', v: 500, hr: 12, fk: 60 },
];
MG_MAKERS.infus = (g) => {
  const R = shuffleArr(IV_ORDERS.slice()).slice(0, 3).map((o) => {
    const tpm = Math.round((o.v * o.fk) / (o.hr * 60));
    const wrong = [Math.round((o.v * o.fk) / o.hr), Math.round((o.v * (o.fk === 60 ? 20 : 60)) / (o.hr * 60)), Math.round(o.v / (o.hr * 60) * 10), tpm + (tpm > 20 ? 8 : 4)];
    const opts = shuffleArr([tpm].concat(shuffleArr([...new Set(wrong.filter((x) => x !== tpm && x > 0))]).slice(0, 3)));
    return Object.assign({}, o, { tpm, opts });
  });
  const S = { r: 0, part: 'calc', ans: null, rate: 30 + Math.floor(Math.random() * 40), drops: [], acc: 0, count: null, right: 0, clampScore: 0, res: null, done: false, t: 0 };
  let cv = null;
  const W = 200;
  const H = 110;
  const pick = (i) => {
    if (S.part !== 'calc' || S.ans) return;
    const rd = R[S.r];
    const ok = rd.opts[i] === rd.tpm;
    if (ok) S.right++;
    S.ans = { ok, i };
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const toClamp = () => {
    S.part = 'clamp';
    S.count = null;
    g.panel && g.panel.refresh();
  };
  const adj = (d) => {
    if (S.part !== 'clamp') return;
    S.rate = clamp(S.rate + d, 0, 140);
    S.count = null;
    g.audio.play('click');
    g.panel && g.panel.refresh();
  };
  const countNow = () => {
    if (S.part !== 'clamp' || (S.count && S.count.run)) return;
    S.count = { run: true, t: 0, n: 0 };
    g.audio.play('paper');
    g.panel && g.panel.refresh();
  };
  const submit = () => {
    if (S.part !== 'clamp') return;
    const rd = R[S.r];
    const diff = Math.abs(S.rate - rd.tpm);
    const sc = diff <= 2 ? 1 : diff <= 5 ? 0.6 : diff <= 10 ? 0.25 : 0;
    S.clampScore += sc;
    S.last = { diff, sc, rate: S.rate, tpm: rd.tpm };
    g.audio.play(sc >= 0.6 ? 'hit3' : 'hit1');
    S.part = 'review';
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (S.done) return;
    if (S.r + 1 >= R.length) {
      S.res = g.mgFinish('infus', 0.5 * (S.right / R.length) + 0.5 * (S.clampScore / R.length), { right: S.right });
      S.done = true;
    } else {
      S.r++;
      S.part = 'calc';
      S.ans = null;
      S.rate = 30 + Math.floor(Math.random() * 40);
      S.count = null;
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#eef4f8', '#d6e2ea');
    // kantong infus
    pxR(ctx, 46, 2, 2, 8, '#9aa3ae');
    pxBox(ctx, 32, 10, 30, 34, '#eaf6ff');
    pxR(ctx, 34, 20, 26, 22, '#cfe9fb');
    drawPixelText(ctx, 'RL', 47, 24, '#3f7fd0', null, 'center');
    pxR(ctx, 45, 44, 4, 6, '#c9d1da');
    // ruang tetes
    pxBox(ctx, 41, 50, 12, 20, '#f7fbff');
    pxR(ctx, 42, 64, 10, 5, '#bfe2fb');
    for (const d of S.drops) pxR(ctx, 46, 52 + d.y, 2, 2, '#5aa7ee');
    pxR(ctx, 46, 70, 2, 30, '#d8eefa');
    // roller clamp
    const cy = 82;
    pxBox(ctx, 40, cy, 14, 8, '#f4f7f8');
    const pos = Math.round((S.rate / 140) * 6);
    pxDisc(ctx, 47, cy + 1 + pos, 2, '#5a6670');
    // panel hitung
    pxBox(ctx, 92, 14, 100, 84, '#102030');
    drawPixelText(ctx, 'HITUNG TETES', 142, 20, '#9fe0ff', null, 'center');
    if (S.count) {
      const sec = Math.min(15, Math.floor(S.count.t * 3));
      drawPixelText(ctx, sec + ' DTK', 142, 36, '#ffd84d', null, 'center');
      drawPixelText(ctx, String(S.count.n) + ' TETES', 142, 50, '#ffffff', null, 'center');
      if (!S.count.run) drawPixelText(ctx, 'X4 = ' + S.count.n * 4 + ' TPM', 142, 66, '#9fffb0', null, 'center');
    } else drawPixelText(ctx, '15 DETIK', 142, 40, '#5a7a8a', null, 'center');
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Rumus benar ' + S.right + '/' + R.length, ['Tetes/menit = (volume mL × faktor tetes) ÷ (lama jam × 60). Set makro umumnya 20 (ada juga 15) tetes/mL; set mikro 60 tetes/mL (tetes/menit = mL/jam).', 'Cek tetesan dengan menghitung 15 detik × 4, lalu evaluasi berkala: lokasi tusukan, plebitis, & balans cairan.']));
        b.appendChild(g.mgEndButtons('infus'));
        return;
      }
      const rd = R[S.r];
      mgHeadRow(b, 'Order ' + (S.r + 1) + ' dari ' + R.length + ': ' + rd.f, 'Faktor tetes ' + rd.fk + ' tetes/mL');
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      if (S.part === 'calc') {
        if (!S.ans) {
          b.appendChild(h('p', 'pcl-p pcl-small', 'Berapa tetes per menit? (pilih atau tekan 1–4)'));
          const grid = h('div', 'pcl-mg-opts');
          rd.opts.forEach((v, i) => grid.appendChild(g.btn(i + 1 + '. ' + v + ' tetes/menit', 'pcl-btn-soft pcl-mg-opt', () => pick(i))));
          b.appendChild(grid);
        } else {
          mgFb(b, S.ans.ok, rd.tpm + ' tetes/menit', '(' + rd.v + ' × ' + rd.fk + ') ÷ (' + rd.hr + ' × 60) = ' + ((rd.v * rd.fk) / (rd.hr * 60)).toFixed(1) + ' → dibulatkan ' + rd.tpm + '.');
          mgNextBtn(g, b, 'Atur klem infus (Spasi)', toClamp);
        }
      } else if (S.part === 'clamp') {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Target ' + rd.tpm + ' tetes/menit. Geser roller clamp, lalu hitung tetesan 15 detik (×4). Ulangi sampai pas, lalu Selesai.'));
        const row = h('div', 'pcl-row pcl-center pcl-mg-ctrl pcl-wrap');
        row.append(g.btn('−5', 'pcl-btn-soft', () => adj(-5)), g.btn('−1', 'pcl-btn-soft', () => adj(-1)), g.btn('+1', 'pcl-btn-soft', () => adj(1)), g.btn('+5', 'pcl-btn-soft', () => adj(5)));
        b.appendChild(row);
        const row2 = h('div', 'pcl-row pcl-center pcl-mg-ctrl');
        row2.append(g.btn('⏱ Hitung 15 detik', 'pcl-btn-buy', countNow), g.btn('Selesai (Spasi)', 'pcl-btn-ok', submit));
        b.appendChild(row2);
      } else {
        const L = S.last;
        mgFb(b, L.sc >= 0.6, 'Tetesan ' + L.rate + ' tpm (target ' + L.tpm + ')', L.diff <= 2 ? 'Pas! Selisih ≤2 tetes/menit.' : L.diff <= 5 ? 'Hampir — selisih ' + L.diff + ' tetes/menit.' : 'Terlalu ' + (L.rate > L.tpm ? 'cepat' : 'lambat') + ' (selisih ' + L.diff + '). Infus terlalu cepat berisiko kelebihan cairan; terlalu lambat → terapi tidak tercapai.');
        mgNextBtn(g, b, S.r + 1 < R.length ? 'Order berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      const speed = S.count && S.count.run ? 3 : 1;
      S.acc += (dt * speed * S.rate) / 60;
      while (S.acc >= 1) {
        S.acc -= 1;
        S.drops.push({ y: 0 });
        if (S.count && S.count.run) S.count.n++;
      }
      for (const d of S.drops) d.y += dt * 40 * speed;
      S.drops = S.drops.filter((d) => d.y < 12);
      if (S.count && S.count.run) {
        S.count.t += dt;
        if (S.count.t >= 5) {
          S.count.run = false;
          g.audio.play('bell');
          g.panel && g.panel.refresh();
        }
      }
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.part === 'calc' && S.ans) toClamp();
      else if (S.part === 'clamp') submit();
      else if (S.part === 'review') next();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      if (S.part === 'calc' && !S.ans) {
        const k = mgKeyNum(code, 4);
        if (k >= 0) return pick(k), true;
      }
      if (S.part === 'clamp') {
        if (code === 'ArrowLeft') return adj(-1), true;
        if (code === 'ArrowRight') return adj(1), true;
        if (code === 'ArrowDown') return adj(-5), true;
        if (code === 'ArrowUp') return adj(5), true;
      }
      return false;
    },
  };
  return mg;
};

/* ======================= TERAPI OKSIGEN ======================= */
const O2_DEV = {
  none: { n: 'Tanpa oksigen', r: [0, 0] },
  nasal: { n: 'Nasal kanul', r: [1, 6], u: 'L/menit' },
  simple: { n: 'Sungkup sederhana', r: [5, 10], u: 'L/menit' },
  nrm: { n: 'Sungkup NRM (reservoir)', r: [10, 15], u: 'L/menit' },
  venturi: { n: 'Sungkup Venturi', r: [24, 60], u: '% FiO₂', steps: [24, 28, 31, 35, 40, 60] },
};
const O2_CASES = [
  { q: 'Pneumonia komunitas, dewasa, sesak sedang. SpO₂ 90% udara ruang.', s0: 90, tgt: [94, 98], ok: (d, f) => (d === 'nasal' && f >= 2 && f <= 6) || (d === 'simple' && f >= 5 && f <= 6), best: 'Nasal kanul 2–4 L/menit (atau sungkup sederhana 5 L/menit), titrasi ke SpO₂ 94–98%.' },
  { q: 'PPOK eksaserbasi akut, riwayat retensi CO₂. SpO₂ 85%.', s0: 85, tgt: [88, 92], ok: (d, f) => (d === 'venturi' && f <= 28) || (d === 'nasal' && f <= 2), best: 'Target SpO₂ 88–92%: Venturi 24–28% (atau nasal kanul 1–2 L/menit), cek analisis gas darah. NRM aliran tinggi berisiko hiperkapnia.' },
  { q: 'Korban kecelakaan, syok, napas cepat. SpO₂ 82%.', s0: 82, tgt: [94, 98], ok: (d, f) => d === 'nrm' && f >= 12, best: 'Kritis/syok: sungkup NRM 15 L/menit (reservoir mengembang), lalu titrasi setelah stabil.' },
  { q: 'Nyeri dada khas, curiga SKA. Sadar baik, SpO₂ 97%.', s0: 97, tgt: [94, 98], ok: (d) => d === 'none', best: 'SpO₂ sudah ≥94%: oksigen rutin TIDAK dianjurkan (tidak bermanfaat, bisa merugikan). Beri O₂ bila SpO₂ <90–94%.' },
  { q: 'Asma serangan sedang, bicara per kalimat. SpO₂ 91%.', s0: 91, tgt: [94, 98], ok: (d, f) => (d === 'nasal' && f >= 2) || (d === 'simple' && f >= 5 && f <= 8), best: 'O₂ nasal kanul/sungkup sederhana ke target 94–98% sambil nebulisasi bronkodilator.' },
  { q: 'Keracunan asap/karbon monoksida dari genset. Oksimeter terbaca 98%.', s0: 98, tgt: [99, 100], ok: (d, f) => d === 'nrm' && f >= 12, best: 'Pulse oksimetri TIDAK andal pada keracunan CO (karboksihemoglobin terbaca seperti oksihemoglobin). Beri O₂ 100% via NRM 15 L/menit & rujuk.' },
];
MG_MAKERS.o2 = (g) => {
  const R = shuffleArr(O2_CASES.slice()).slice(0, 4);
  const S = { r: 0, dev: 'nasal', flow: 2, ans: null, right: 0, spo2: R[0].s0, goal: R[0].s0, res: null, done: false, t: 0 };
  let cv = null;
  const W = 200;
  const H = 100;
  const setDev = (k) => {
    if (S.ans) return;
    S.dev = k;
    const D = O2_DEV[k];
    S.flow = D.steps ? D.steps[0] : D.r[0];
    g.audio.play('click');
    g.panel && g.panel.refresh();
  };
  const adj = (dv) => {
    if (S.ans) return;
    const D = O2_DEV[S.dev];
    if (D.steps) {
      const i = clamp(D.steps.indexOf(S.flow) + dv, 0, D.steps.length - 1);
      S.flow = D.steps[i];
    } else S.flow = clamp(S.flow + dv, D.r[0], D.r[1]);
    g.audio.play('click');
    g.panel && g.panel.refresh();
  };
  const apply = () => {
    if (S.ans) return;
    const C = R[S.r];
    const ok = C.ok(S.dev, S.flow);
    if (ok) S.right++;
    S.ans = { ok };
    const fi = S.dev === 'none' ? 21 : S.dev === 'nasal' ? 21 + 4 * S.flow : S.dev === 'simple' ? 30 + 3 * S.flow : S.dev === 'nrm' ? 60 + 2 * S.flow : S.flow;
    S.goal = clamp(C.s0 + (fi - 21) * 0.28, C.s0, 100);
    if (ok) S.goal = C.tgt[0] + 2 > 100 ? 99 : Math.round((C.tgt[0] + C.tgt[1]) / 2);
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (!S.ans || S.done) return;
    if (S.r + 1 >= R.length) {
      S.res = g.mgFinish('o2', S.right / R.length, { right: S.right });
      S.done = true;
    } else {
      S.r++;
      S.ans = null;
      S.dev = 'nasal';
      S.flow = 2;
      S.spo2 = R[S.r].s0;
      S.goal = S.spo2;
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#e9eef3', '#d0d9e0');
    // pasien (kepala samping)
    pxR(ctx, 10, 66, 70, 30, '#f4f1ea');
    pxR(ctx, 10, 62, 70, 6, '#ffffff');
    pxDisc(ctx, 40, 50, 15, '#e8ad84');
    pxR(ctx, 26, 34, 30, 10, '#3a2a22');
    pxR(ctx, 46, 50, 3, 2, OUTLINE_COL);
    pxR(ctx, 52, 56, 4, 2, '#c98d62');
    const d = S.dev;
    if (d === 'nasal') {
      pxR(ctx, 30, 57, 26, 1, '#9fd2ff');
      pxR(ctx, 54, 56, 3, 2, '#9fd2ff');
    } else if (d === 'simple' || d === 'nrm' || d === 'venturi') {
      pxBox(ctx, 48, 50, 14, 14, 'rgba(220,240,255,0.85)');
      if (d === 'nrm') pxBox(ctx, 50, 66, 12, 10, '#bfe6c9');
      if (d === 'venturi') pxBox(ctx, 60, 62, 6, 8, S.flow <= 28 ? '#5aa7ee' : S.flow <= 35 ? '#f2c230' : '#5fcf62');
    }
    // monitor
    pxBox(ctx, 98, 8, 94, 64, '#0b1620');
    const v = Math.round(S.spo2);
    drawPixelText(ctx, 'SPO2', 104, 14, '#9fe0ff');
    drawPixelText(ctx, v + '%', 186, 14, v >= 94 ? '#9fffb0' : v >= 88 ? '#ffd84d' : '#ff7b7b', null, 'right');
    for (let x = 0; x < 84; x++) {
      const ph = (S.t * 1.4 + x / 28) % 1;
      const y = 50 - Math.round(Math.max(0, Math.sin(ph * Math.PI * 2)) * 12 * (ph < 0.5 ? 1 : 0.4));
      pxR(ctx, 102 + x, y, 1, 1, '#5fd0ff');
    }
    const D = O2_DEV[d];
    drawPixelText(ctx, d === 'none' ? 'UDARA RUANG' : d === 'venturi' ? 'FIO2 ' + S.flow + '%' : S.flow + ' L/MNT', 145, 78, '#2a3a40', null, 'center');
    void D;
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Tepat ' + S.right + ' dari ' + R.length + ' pasien', ['Nasal kanul 1–6 L/menit · sungkup sederhana 5–10 · NRM 10–15 (reservoir mengembang) · Venturi FiO₂ tetap 24–60%.', 'Target SpO₂ umumnya 94–98%; 88–92% pada pasien berisiko gagal napas hiperkapnia (mis. PPOK).']));
        b.appendChild(g.mgEndButtons('o2'));
        return;
      }
      const C = R[S.r];
      mgHeadRow(b, 'Pasien ' + (S.r + 1) + ' dari ' + R.length, 'Benar: ' + S.right);
      const v = h('div', 'pcl-mg-vignette pcl-small');
      v.textContent = '🧑‍⚕️ ' + C.q;
      b.appendChild(v);
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      if (!S.ans) {
        const grid = h('div', 'pcl-o2-devs');
        for (const k of Object.keys(O2_DEV)) grid.appendChild(g.btn(O2_DEV[k].n, S.dev === k ? 'pcl-btn-ok pcl-btn-sm' : 'pcl-btn-soft pcl-btn-sm', () => setDev(k)));
        b.appendChild(grid);
        if (S.dev !== 'none') {
          const D = O2_DEV[S.dev];
          const row = h('div', 'pcl-row pcl-center pcl-mg-ctrl');
          row.append(g.btn('−', 'pcl-btn-soft', () => adj(-1)), h('b', 'pcl-ops-time', S.flow + ' ' + D.u.replace('₂', '2')), g.btn('+', 'pcl-btn-soft', () => adj(1)));
          b.appendChild(row);
        }
        mgNextBtn(g, b, 'Pasang & nilai (Spasi)', apply);
      } else {
        mgFb(b, S.ans.ok, S.ans.ok ? 'Tepat!' : 'Kurang tepat', C.best);
        mgNextBtn(g, b, S.r + 1 < R.length ? 'Pasien berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      S.spo2 += (S.goal - S.spo2) * Math.min(1, dt * 1.2);
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (!S.ans) apply();
      else next();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      if (S.ans) return false;
      if (code === 'ArrowLeft' || code === 'ArrowDown') return adj(-1), true;
      if (code === 'ArrowRight' || code === 'ArrowUp') return adj(1), true;
      return false;
    },
  };
  return mg;
};

/* ======================= UKUR IMT & STATUS GIZI ======================= */
const IMT_CAT = [
  { n: 'Sangat kurus', d: 'IMT < 17,0', max: 16.999 },
  { n: 'Kurus', d: 'IMT 17,0–18,4', max: 18.4999 },
  { n: 'Normal', d: 'IMT 18,5–25,0', max: 25.0499 },
  { n: 'Gemuk (BB lebih)', d: 'IMT 25,1–27,0', max: 27.0499 },
  { n: 'Obesitas', d: 'IMT > 27,0', max: 999 },
];
MG_MAKERS.imt = (g) => {
  const mkP = () => {
    const sex = Math.random() < 0.5 ? 'L' : 'P';
    const tb = Math.round((sex === 'L' ? rand(155, 178) : rand(145, 165)) * 10) / 10;
    const target = choice([16.2, 17.6, 21, 23.8, 26, 29.5, 33]);
    const bb = Math.round(target * (tb / 100) * (tb / 100) * 10) / 10;
    const lp = Math.round(target * (sex === 'L' ? 3.4 : 3.2) + rand(-4, 6));
    return { sex, tb, bb, lp, name: choice(sex === 'L' ? ['Pak Budi', 'Mas Dimas', 'Pak Hasan', 'Kak Rian'] : ['Bu Sari', 'Mbak Rina', 'Bu Ani', 'Kak Dewi']) };
  };
  const R = [mkP(), mkP(), mkP()];
  const S = { r: 0, step: 'bb', w: 0, noise: 2.5, wRec: null, hPos: 200, hRec: null, cat: null, ob: null, sc: 0, res: null, done: false, t: 0, shiftT: 2 };
  let cv = null;
  const W = 200;
  const H = 120;
  const cur = () => R[S.r];
  const imtOf = () => (S.wRec || 0) / Math.pow((S.hRec || 1) / 100, 2);
  const recW = () => {
    if (S.step !== 'bb') return;
    S.wRec = Math.round(S.w * 10) / 10;
    const err = Math.abs(S.wRec - cur().bb);
    S.sc += err <= 0.3 ? 1 : err <= 1 ? 0.5 : 0;
    S.wErr = err;
    S.step = 'tb';
    S.hPos = 200;
    g.audio.play(err <= 0.3 ? 'hit3' : 'hit2');
    g.panel && g.panel.refresh();
  };
  const recH = () => {
    if (S.step !== 'tb') return;
    S.hRec = Math.round(S.hPos * 10) / 10;
    const err = Math.abs(S.hRec - cur().tb);
    S.sc += err <= 0.7 ? 1 : err <= 2 ? 0.5 : 0;
    S.hErr = err;
    S.step = 'cat';
    g.audio.play(err <= 0.7 ? 'hit3' : 'hit2');
    g.panel && g.panel.refresh();
  };
  const pickCat = (i) => {
    if (S.step !== 'cat' || S.cat) return;
    const v = imtOf();
    const right = IMT_CAT.findIndex((c) => v <= c.max);
    S.cat = { ok: i === right, right };
    if (S.cat.ok) S.sc += 1.5;
    g.audio.play(S.cat.ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const pickOb = (yes) => {
    if (S.step !== 'cat' || !S.cat || S.ob) return;
    const P = cur();
    const truth = P.lp >= (P.sex === 'L' ? 90 : 80);
    S.ob = { ok: yes === truth, truth };
    if (S.ob.ok) S.sc += 0.5;
    g.audio.play(S.ob.ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (S.done) return;
    if (S.r + 1 >= R.length) {
      S.res = g.mgFinish('imt', S.sc / (R.length * 4), {});
      S.done = true;
    } else {
      S.r++;
      Object.assign(S, { step: 'bb', w: 0, noise: 2.5, wRec: null, hRec: null, hPos: 200, cat: null, ob: null, shiftT: 2 });
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#f2f5f7', '#dce4e9');
    const P = cur();
    // tiang pengukur
    pxBox(ctx, 34, 6, 6, 104, '#f4f7f8');
    for (let y = 8; y < 108; y += 4) pxR(ctx, 40, y, y % 20 === 8 ? 4 : 2, 1, '#5a6a7a');
    // orang (tinggi relatif)
    const top = 108 - ((P.tb - 100) / 100) * 100;
    const ph = 108 - top;
    pxR(ctx, 48, top + 10, 16, ph - 22, P.sex === 'L' ? '#4f82d8' : '#d86fa0');
    pxR(ctx, 50, 108 - 14, 5, 12, '#2f3a4a');
    pxR(ctx, 57, 108 - 14, 5, 12, '#2f3a4a');
    pxDisc(ctx, 56, top + 5, 5, '#e8ad84');
    pxR(ctx, 51, top, 10, 3, '#3a2a22');
    // papan kepala (headpiece)
    const hy = 108 - ((S.step === 'tb' ? S.hPos : S.hRec || 200) - 100);
    pxR(ctx, 36, Math.round(hy), 32, 2, '#3f7fd0');
    // timbangan digital
    pxBox(ctx, 44, 108, 26, 5, '#c9d1da');
    pxBox(ctx, 96, 10, 96, 40, '#102030');
    drawPixelText(ctx, 'BERAT', 102, 16, '#9fe0ff');
    const shown = S.step === 'bb' ? S.w : S.wRec;
    drawPixelText(ctx, (shown || 0).toFixed(1) + ' KG', 186, 30, S.step === 'bb' && S.noise < 0.25 ? '#9fffb0' : '#ffd84d', null, 'right');
    pxBox(ctx, 96, 58, 96, 40, '#102030');
    drawPixelText(ctx, 'TINGGI', 102, 64, '#9fe0ff');
    const hv = S.step === 'tb' ? S.hPos : S.hRec;
    drawPixelText(ctx, hv ? hv.toFixed(1) + ' CM' : '---', 186, 78, '#ffffff', null, 'right');
    if (S.step === 'cat') drawPixelText(ctx, 'IMT ' + imtOf().toFixed(1), 144, 104, '#2a3a40', null, 'center');
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Pengukuran antropometri selesai', ['IMT = berat (kg) ÷ tinggi² (m). Klasifikasi Kemenkes (P2PTM): <17,0 sangat kurus · 17,0–18,4 kurus · 18,5–25,0 normal · 25,1–27,0 gemuk · >27,0 obesitas.', 'Obesitas sentral: lingkar perut ≥90 cm (laki-laki) atau ≥80 cm (perempuan). Timbang tanpa alas kaki & pakaian tebal; baca angka saat stabil.']));
        b.appendChild(g.mgEndButtons('imt'));
        return;
      }
      const P = cur();
      mgHeadRow(b, 'Pasien ' + (S.r + 1) + ' dari ' + R.length + ': ' + P.name + ' (' + (P.sex === 'L' ? 'laki-laki' : 'perempuan') + ')', S.step === 'bb' ? '1. Timbang' : S.step === 'tb' ? '2. Ukur tinggi' : '3. Klasifikasi');
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      if (S.step === 'bb') {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Angka timbangan bergoyang saat pasien bergerak. Catat saat angka sudah STABIL (berwarna hijau).'));
        mgNextBtn(g, b, 'Catat berat (Spasi)', recW);
      } else if (S.step === 'tb') {
        b.appendChild(h('p', 'pcl-p pcl-small', (S.wErr <= 0.3 ? '✓ Berat tercatat tepat. ' : '⚠️ Berat tercatat saat belum stabil (selisih ' + S.wErr.toFixed(1) + ' kg). ') + 'Papan kepala turun perlahan — catat tepat saat menyentuh puncak kepala.'));
        mgNextBtn(g, b, 'Catat tinggi (Spasi)', recH);
      } else {
        const v = imtOf();
        b.appendChild(h('div', 'pcl-mg-vignette pcl-small', 'BB ' + S.wRec.toFixed(1) + ' kg · TB ' + S.hRec.toFixed(1) + ' cm → IMT = ' + S.wRec.toFixed(1) + ' ÷ (' + (S.hRec / 100).toFixed(2) + ')² = ' + v.toFixed(1) + ' kg/m²' + (S.hErr > 0.7 ? ' (tinggi meleset ' + S.hErr.toFixed(1) + ' cm)' : '')));
        if (!S.cat) {
          const grid = h('div', 'pcl-mg-opts');
          IMT_CAT.forEach((c, i) => {
            const bt = g.btn(i + 1 + '. ' + c.n, 'pcl-btn-soft pcl-mg-opt', () => pickCat(i));
            bt.appendChild(h('span', 'pcl-xsmall pcl-muted', c.d));
            grid.appendChild(bt);
          });
          b.appendChild(grid);
        } else {
          mgFb(b, S.cat.ok, 'Status gizi: ' + IMT_CAT[S.cat.right].n, IMT_CAT[S.cat.right].d + ' (Kemenkes).');
          if (!S.ob) {
            b.appendChild(h('p', 'pcl-p pcl-small', 'Lingkar perut ' + P.lp + ' cm. Apakah termasuk obesitas sentral?'));
            const row = h('div', 'pcl-row pcl-center pcl-mg-ctrl');
            row.append(g.btn('Ya', 'pcl-btn-soft', () => pickOb(true)), g.btn('Tidak', 'pcl-btn-soft', () => pickOb(false)));
            b.appendChild(row);
          } else {
            mgFb(b, S.ob.ok, S.ob.truth ? 'Obesitas sentral' : 'Bukan obesitas sentral', 'Batas lingkar perut: ≥90 cm laki-laki, ≥80 cm perempuan.');
            mgNextBtn(g, b, S.r + 1 < R.length ? 'Pasien berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
          }
        }
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      const P = cur();
      if (S.step === 'bb') {
        S.shiftT -= dt;
        if (S.shiftT <= 0) {
          S.shiftT = rand(1.6, 3.2);
          S.noise = rand(1.2, 2.4);
        }
        S.noise = Math.max(0.05, S.noise - dt * 0.9);
        S.w = P.bb + Math.sin(S.t * 7) * S.noise * 0.6 + (Math.random() - 0.5) * S.noise * 0.3;
      } else if (S.step === 'tb') {
        S.hPos = Math.max(P.tb - 6, S.hPos - dt * 5.5);
      }
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.step === 'bb') recW();
      else if (S.step === 'tb') recH();
      else if (S.ob) next();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      if (S.step === 'cat' && !S.cat) {
        const k = mgKeyNum(code, IMT_CAT.length);
        if (k >= 0) return pickCat(k), true;
      }
      return false;
    },
  };
  return mg;
};

/* ======================= KUIS TULANG KERANGKA ======================= */
const BONES = [
  { id: 'cranium', n: 'Tengkorak (kranium)', r: [[50, 3, 20, 17]] },
  { id: 'mandibula', n: 'Mandibula (rahang bawah)', r: [[53, 20, 14, 7]] },
  { id: 'klavikula', n: 'Klavikula (tulang selangka)', r: [[41, 29, 16, 5], [63, 29, 16, 5]] },
  { id: 'sternum', n: 'Sternum (tulang dada)', r: [[57, 34, 6, 18]] },
  { id: 'kosta', n: 'Kosta (tulang iga)', r: [[44, 35, 13, 20], [63, 35, 13, 20]] },
  { id: 'humerus', n: 'Humerus (lengan atas)', r: [[34, 33, 9, 30], [77, 33, 9, 30]] },
  { id: 'radius', n: 'Radius (sisi ibu jari)', r: [[28, 63, 6, 25], [86, 63, 6, 25]] },
  { id: 'ulna', n: 'Ulna (sisi kelingking)', r: [[34, 63, 6, 25], [80, 63, 6, 25]] },
  { id: 'vertebra', n: 'Vertebra lumbal', r: [[56, 56, 8, 17]] },
  { id: 'pelvis', n: 'Pelvis (tulang panggul)', r: [[43, 73, 34, 14]] },
  { id: 'femur', n: 'Femur (tulang paha)', r: [[42, 87, 10, 29], [68, 87, 10, 29]] },
  { id: 'patela', n: 'Patela (tempurung lutut)', r: [[42, 116, 9, 6], [69, 116, 9, 6]] },
  { id: 'tibia', n: 'Tibia (tulang kering, sisi dalam)', r: [[47, 122, 5, 24], [68, 122, 5, 24]] },
  { id: 'fibula', n: 'Fibula (sisi luar tungkai)', r: [[41, 122, 5, 24], [74, 122, 5, 24]] },
  { id: 'tangan', n: 'Tulang tangan (karpal–falang)', r: [[24, 88, 12, 13], [84, 88, 12, 13]] },
  { id: 'kaki', n: 'Tulang kaki (tarsal–falang)', r: [[38, 146, 14, 8], [68, 146, 14, 8]] },
];
function drawSkeleton(ctx, hl) {
  const B = '#f4efe2';
  const D = '#cfc6b0';
  const R = (x, y, w, hh, c) => pxR(ctx, x, y, w, hh, c || B);
  // tengkorak & rahang
  pxDisc(ctx, 60, 12, 9, B);
  R(53, 16, 14, 5);
  R(55, 9, 4, 3, '#3a3430');
  R(61, 9, 4, 3, '#3a3430');
  R(59, 14, 2, 3, D);
  R(55, 21, 10, 5, B);
  for (let i = 0; i < 4; i++) R(56 + i * 2, 20, 1, 2, D);
  // leher & tulang belakang
  for (let y = 27; y < 73; y += 3) R(58, y, 4, 2, y > 55 ? B : D);
  // klavikula
  pxLine(ctx, 58, 32, 42, 30, B);
  pxLine(ctx, 62, 32, 78, 30, B);
  // sternum & iga
  R(58, 34, 4, 17);
  for (let i = 0; i < 6; i++) {
    const y = 36 + i * 3;
    pxLine(ctx, 57, y, 46 + i, y + 3, B);
    pxLine(ctx, 63, y, 74 - i, y + 3, B);
  }
  // panggul
  R(46, 74, 28, 3);
  R(44, 77, 10, 8);
  R(66, 77, 10, 8);
  R(56, 77, 8, 5);
  R(50, 84, 6, 3);
  R(64, 84, 6, 3);
  // lengan
  R(38, 33, 3, 30);
  R(79, 33, 3, 30);
  R(30, 63, 2, 25);
  R(35, 63, 2, 25);
  R(88, 63, 2, 25);
  R(83, 63, 2, 25);
  R(27, 88, 9, 5);
  R(84, 88, 9, 5);
  for (let i = 0; i < 4; i++) {
    R(27 + i * 2, 93, 1, 6);
    R(85 + i * 2, 93, 1, 6);
  }
  R(36, 90, 1, 4);
  R(83, 90, 1, 4);
  // tungkai
  R(46, 87, 4, 29);
  R(70, 87, 4, 29);
  pxDisc(ctx, 47, 118, 2, D);
  pxDisc(ctx, 73, 118, 2, D);
  R(48, 122, 3, 24);
  R(69, 122, 3, 24);
  R(43, 123, 1, 22);
  R(76, 123, 1, 22);
  R(40, 146, 11, 3);
  R(69, 146, 11, 3);
  R(38, 149, 13, 3);
  R(69, 149, 13, 3);
  if (hl) {
    for (const [x, y, w, hh] of hl.r) {
      ctx.fillStyle = hl.col;
      ctx.fillRect(x, y, w, hh);
    }
  }
}
MG_MAKERS.tulang = (g) => {
  const Q = shuffleArr(BONES.slice()).slice(0, 8);
  const S = { i: 0, ans: null, right: 0, res: null, done: false, mark: null, t: 0 };
  let cv = null;
  const W = 120;
  const H = 156;
  const tap = (x, y) => {
    if (S.ans || S.done) return;
    const bone = Q[S.i];
    const inR = (b) => b.r.some(([rx, ry, w, hh]) => x >= rx - 1 && x <= rx + w + 1 && y >= ry - 1 && y <= ry + hh + 1);
    const ok = inR(bone);
    const hitBone = BONES.find((b) => b !== bone && inR(b));
    if (ok) S.right++;
    S.ans = { ok, hit: hitBone };
    S.mark = { x, y };
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (!S.ans || S.done) return;
    if (S.i + 1 >= Q.length) {
      S.res = g.mgFinish('tulang', S.right / Q.length, { right: S.right });
      S.done = true;
    } else {
      S.i++;
      S.ans = null;
      S.mark = null;
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#2b3440', '#1a2028');
    pxR(ctx, 58, 152, 4, 4, '#5a6670');
    const bone = Q[S.i];
    drawSkeleton(ctx, S.ans ? { r: bone.r, col: S.ans.ok ? 'rgba(95,207,98,0.55)' : 'rgba(255,216,77,0.6)' } : null);
    if (S.mark && S.ans && !S.ans.ok) {
      pxLine(ctx, S.mark.x - 3, S.mark.y - 3, S.mark.x + 3, S.mark.y + 3, '#ff6b6b');
      pxLine(ctx, S.mark.x - 3, S.mark.y + 3, S.mark.x + 3, S.mark.y - 3, '#ff6b6b');
    }
    drawPixelText(ctx, 'KANAN', 14, 4, '#7f8fa0');
    drawPixelText(ctx, 'KIRI', 106, 4, '#7f8fa0', null, 'right');
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Benar ' + S.right + ' dari ' + Q.length + ' tulang', ['Posisi anatomis: telapak menghadap depan — radius di sisi ibu jari (lateral), ulna di sisi kelingking (medial); tibia di sisi dalam tungkai, fibula di sisi luar.']));
        b.appendChild(g.mgEndButtons('tulang'));
        return;
      }
      const bone = Q[S.i];
      mgHeadRow(b, 'Tulang ' + (S.i + 1) + ' dari ' + Q.length + ': tunjuk ' + bone.n, 'Benar: ' + S.right);
      cv = mgCanvas(W, H);
      cv.classList.add('pcl-mg-cv-tall');
      b.appendChild(cv);
      mgTap(cv, tap);
      if (!S.ans) b.appendChild(h('p', 'pcl-p pcl-small pcl-muted', 'Ketuk tulangnya pada kerangka (kanan/kiri sama-sama benar). Kerangka menghadap kamu: sisi KANAN pasien ada di kiri layar.'));
      else {
        mgFb(b, S.ans.ok, S.ans.ok ? 'Tepat: ' + bone.n : 'Itu ' + (S.ans.hit ? S.ans.hit.n : 'bukan tulang yang diminta') + '.', S.ans.ok ? '' : 'Lokasi ' + bone.n + ' ditandai kuning.');
        mgNextBtn(g, b, S.i + 1 < Q.length ? 'Lanjut (Spasi)' : 'Lihat hasil (Spasi)', next);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.ans) next();
    },
  };
  return mg;
};

/* ======================= STERILISASI ALAT ======================= */
const STER_STEPS = [
  { s: 'Dekontaminasi', d: 'Rendam alat bekas pakai dalam larutan klorin 0,5% selama 10 menit.' },
  { s: 'Pencucian', d: 'Sikat dengan detergen & air mengalir sambil memakai APD (sarung tangan tebal, apron).' },
  { s: 'Pengeringan', d: 'Bilas lalu keringkan — sisa air menghambat sterilisasi.' },
  { s: 'Pengemasan', d: 'Bungkus/kemas alat & sertakan indikator kimia (pita/strip).' },
  { s: 'Sterilisasi', d: 'Autoklaf uap 121°C 15–30 menit (alat terbungkus ±30 menit).' },
  { s: 'Penyimpanan', d: 'Simpan di lemari tertutup, kering & bersih; cek keutuhan kemasan & tanggal.' },
];
const STER_QS = [
  { q: 'Setelah siklus autoklaf, indikator kimia di dalam kemasan TIDAK berubah warna. Apa yang dilakukan?', o: ['Anggap tidak steril: proses ulang & laporkan siklusnya', 'Tetap dipakai — mungkin indikatornya saja yang rusak', 'Lap alat dengan alkohol 70% lalu pakai', 'Rebus 5 menit lalu pakai'], a: 0, e: 'Indikator gagal = sterilitas tidak terjamin. Jangan dipakai: proses ulang, periksa muatan & mesin, dan catat.' },
  { q: 'Uji Bowie-Dick pada autoklaf pre-vakum dilakukan untuk…', o: ['Memastikan udara terbuang & uap menembus merata (tiap pagi sebelum dipakai)', 'Menguji sterilitas dengan spora bakteri', 'Mengukur kelembapan ruang penyimpanan', 'Mengecek tanggal kedaluwarsa kemasan'], a: 0, e: 'Bowie-Dick menguji pembuangan udara/penetrasi uap. Sterilitas biologis diuji dengan indikator biologis (spora Geobacillus stearothermophilus).' },
  { q: 'Kemasan steril di lemari ternyata basah/robek. Tindakan yang benar?', o: ['Anggap terkontaminasi: kemas & sterilkan ulang', 'Keringkan dengan kipas lalu simpan lagi', 'Pakai segera sebelum makin kotor', 'Tutup robekan dengan plester'], a: 0, e: 'Sterilitas bergantung pada keutuhan kemasan (event-related sterility): basah/robek/jatuh = proses ulang.' },
];
MG_MAKERS.steril = (g) => {
  const qs = shuffleArr(STER_QS.slice()).slice(0, 2).map((Q) => {
    const idx = shuffleArr(Q.o.map((x, i) => i));
    return Object.assign({}, Q, { o: idx.map((i) => Q.o[i]), a: idx.indexOf(Q.a) });
  });
  const S = { part: 1, order: shuffleArr(STER_STEPS.map((x, i) => i)), done: [], mist: 0, flash: null, t: 0, qi: 0, qans: null, right: 0, res: null, temp: 20 };
  let cv = null;
  const W = 200;
  const H = 92;
  const tapStep = (i) => {
    if (S.part !== 1 || S.done.includes(i)) return;
    if (i === S.done.length) {
      S.done.push(i);
      S.flash = { ok: true, t: 0.4 };
      g.audio.play('place');
      if (S.done.length === STER_STEPS.length) {
        g.audio.play('diagDone');
        setTimeout(() => {
          if (g.mg !== mg) return;
          S.part = 2;
          g.panel && g.panel.refresh();
        }, 900);
      }
    } else {
      S.mist++;
      S.flash = { ok: false, t: 0.45, txt: 'Belum — langkah ' + (S.done.length + 1) + ' dulu: ' + STER_STEPS[S.done.length].s.toLowerCase() + '.' };
      g.audio.play('hit1');
    }
    g.panel && g.panel.refresh();
  };
  const answer = (i) => {
    if (S.part !== 2 || S.qans) return;
    const ok = i === qs[S.qi].a;
    if (ok) S.right++;
    S.qans = { ok, i };
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (!S.qans || S.part === 3) return;
    if (S.qi + 1 >= qs.length) {
      S.res = g.mgFinish('steril', 0.6 * Math.max(0, 1 - S.mist / 6) + 0.4 * (S.right / qs.length), { mist: S.mist });
      S.part = 3;
    } else {
      S.qi++;
      S.qans = null;
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#eef2f4', '#d3dbe0');
    // autoklaf
    pxBox(ctx, 108, 10, 84, 72, '#e6ebee');
    pxDisc(ctx, 150, 46, 26, '#9aa3ae');
    pxDisc(ctx, 150, 46, 22, S.done.length >= 5 ? '#ffe2a0' : '#c9d1da');
    pxDisc(ctx, 150, 46, 8, '#7d8b94');
    // pengukur suhu
    pxBox(ctx, 114, 14, 30, 12, '#102030');
    drawPixelText(ctx, Math.round(S.temp) + 'C', 140, 17, S.temp >= 120 ? '#9fffb0' : '#ffd84d', null, 'right');
    // meja proses
    const icons = ['🧪', '🧽', '💨', '📦', '♨', '🗄'];
    void icons;
    for (let i = 0; i < 6; i++) {
      const x = 8 + (i % 3) * 32;
      const y = 10 + Math.floor(i / 3) * 38;
      const done = S.done.includes(i);
      pxBox(ctx, x, y, 26, 26, done ? '#d6f5dc' : '#ffffff');
      drawPixelText(ctx, String(i + 1), x + 13, y + 10, done ? '#2f9e5a' : '#9aa3ae', null, 'center');
    }
    if (S.flash && S.flash.t > 0) {
      ctx.fillStyle = S.flash.ok ? 'rgba(95,207,98,0.16)' : 'rgba(229,72,77,0.2)';
      ctx.fillRect(0, 0, W, H);
    }
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.part === 3) {
        b.appendChild(g.mgResultBox(S.res, 'Alat steril & aman dipakai', ['Alur: dekontaminasi → cuci → kering → kemas + indikator → sterilisasi → simpan (salah urut ' + S.mist + '×).', 'Keputusan indikator/kemasan: ' + S.right + '/' + qs.length + ' tepat.']));
        b.appendChild(g.mgEndButtons('steril'));
        return;
      }
      cv = mgCanvas(W, H);
      if (S.part === 1) {
        mgHeadRow(b, 'Susun alur pemrosesan alat (' + S.done.length + '/6)', 'Salah urut: ' + S.mist);
        b.appendChild(cv);
        if (S.flash && !S.flash.ok && S.flash.txt) b.appendChild(h('div', 'pcl-small pcl-bad-text', S.flash.txt));
        const done = h('div', 'pcl-hh-done');
        S.done.forEach((i, n) => done.appendChild(h('span', 'pcl-chipx pcl-chipx-coin', n + 1 + '. ' + STER_STEPS[i].s)));
        b.appendChild(done);
        const grid = h('div', 'pcl-mg-opts');
        for (const i of S.order) {
          if (S.done.includes(i)) continue;
          const bt = g.btn(STER_STEPS[i].s, 'pcl-btn-soft pcl-mg-opt', () => tapStep(i));
          bt.appendChild(h('span', 'pcl-xsmall pcl-muted', STER_STEPS[i].d));
          grid.appendChild(bt);
        }
        b.appendChild(grid);
      } else {
        const Q = qs[S.qi];
        mgHeadRow(b, 'Keputusan ' + (S.qi + 1) + ' dari ' + qs.length, 'Benar: ' + S.right);
        b.appendChild(cv);
        b.appendChild(h('div', 'pcl-mg-vignette pcl-small', Q.q));
        if (!S.qans) {
          const grid = h('div', 'pcl-mg-opts');
          Q.o.forEach((o, i) => grid.appendChild(g.btn(i + 1 + '. ' + o, 'pcl-btn-soft pcl-mg-opt', () => answer(i))));
          b.appendChild(grid);
        } else {
          mgFb(b, S.qans.ok, S.qans.ok ? 'Tepat' : 'Jawaban: ' + Q.o[Q.a], Q.e);
          mgNextBtn(g, b, S.qi + 1 < qs.length ? 'Lanjut (Spasi)' : 'Lihat hasil (Spasi)', next);
        }
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.flash && S.flash.t > 0) S.flash.t -= dt;
      const target = S.done.length >= 5 ? 121 : 20;
      S.temp += (target - S.temp) * Math.min(1, dt * 0.9);
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.part === 2 && S.qans) next();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      if (S.part === 2 && !S.qans) {
        const k = mgKeyNum(code, qs[S.qi].o.length);
        if (k >= 0) return answer(k), true;
      }
      return false;
    },
  };
  return mg;
};
