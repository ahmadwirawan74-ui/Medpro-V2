/* ===================================================================
 * 13d — MINI-GAME: RJP & AED (bantuan hidup dasar)
 *   Keputusan awal (aman–respons–panggil bantuan–nadi), 30 kompresi
 *   mengikuti ritme 100–120×/menit, 2 napas bantuan, lalu AED menganalisis
 *   ritme: putuskan shock (VF/VT tanpa nadi) atau tidak (asistol/PEA).
 * =================================================================== */

const RJP_STEPS = [
  {
    q: 'Seorang pengunjung di lobi tiba-tiba roboh dan tidak bergerak. Langkah pertama?',
    opts: ['Pastikan lokasi aman, lalu tepuk bahu & panggil dengan keras', 'Langsung beri napas buatan', 'Angkat & pindahkan pasien ke IGD dulu'],
    ok: 0,
    why: 'Urutan BHD: aman (Danger) → cek respons → minta bantuan. Memindahkan pasien menunda RJP.',
  },
  {
    q: 'Tidak ada respons. Napasnya tidak normal (megap-megap/gasping). Selanjutnya?',
    opts: ['Tunggu 1 menit sambil mengamati napasnya', 'Panggil bantuan, aktifkan kode biru & minta AED', 'Beri minum air hangat'],
    ok: 1,
    why: 'Gasping bukan napas normal — anggap henti jantung. Aktifkan sistem gawat darurat & minta AED secepatnya.',
  },
  {
    q: 'Nadi karotis diraba ≤10 detik… tidak teraba. Mulai apa?',
    opts: ['Beri 2 napas dulu lalu cek nadi lagi', 'Tunggu AED datang baru bertindak', 'Kompresi dada 30× lalu 2 napas bantuan'],
    ok: 2,
    why: 'Dewasa: mulai dengan kompresi (C-A-B), rasio 30:2 bila belum ada jalan napas definitif.',
  },
];
const RJP_RHYTHMS = [
  { id: 'vf', ecg: 'vf', shock: true, name: 'Fibrilasi ventrikel (VF)', w: 4 },
  { id: 'vt', ecg: 'vt', shock: true, name: 'VT tanpa nadi', w: 2 },
  { id: 'asys', ecg: 'asys', shock: false, name: 'Asistol', w: 2.5 },
  { id: 'pea', ecg: 'sinus', shock: false, name: 'PEA (aktivitas listrik tanpa nadi)', w: 1.5 },
];

/** Isi poligon cembung per baris piksel (tanpa anti-alias). */
function pxPoly(ctx, pts, col) {
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of pts) {
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  ctx.fillStyle = col;
  for (let y = Math.ceil(y0); y <= Math.floor(y1); y++) {
    let a = Infinity;
    let b = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      if ((p[1] <= y && q[1] >= y) || (q[1] <= y && p[1] >= y)) {
        const x = p[1] === q[1] ? Math.min(p[0], q[0]) : p[0] + ((y - p[1]) * (q[0] - p[0])) / (q[1] - p[1]);
        const x2 = p[1] === q[1] ? Math.max(p[0], q[0]) : x;
        a = Math.min(a, x, x2);
        b = Math.max(b, x, x2);
      }
    }
    if (a <= b) ctx.fillRect(Math.round(a), y, Math.round(b) - Math.round(a) + 1, 1);
  }
}

MG_MAKERS.rjp = (g) => {
  const rh = weightedPick(RJP_RHYTHMS, (r) => r.w);
  const S = { phase: 'check', step: 0, decOk: 0, decFb: null, n: 0, presses: [], rate: 0, push: 0, metro: 0, breaths: 0, breathAnim: 0, breathWaitT: 0, t: 0, ecg: ecgMake(rh.ecg, Math.floor(Math.random() * 1e6)), aedT: 0, choice: null, shockAnim: 0, res: null, breathLate: false, wrongKey: 0 };
  let cv = null;
  let ecgCv = null;
  let cntEl = null;
  let rateEl = null;
  const W = 240;
  const H = 132;
  const BPM = 110;

  const press = () => {
    if (S.phase !== 'compress') return;
    const now = performance.now() / 1000;
    if (S.presses.length) {
      const dt = now - S.presses[S.presses.length - 1];
      if (dt < 0.2) return;
      S.rate = Math.round(60 / dt);
    }
    S.presses.push(now);
    S.n++;
    S.push = 0.16;
    g.audio.noise(0.06, { freq: 220, vol: 0.09, filter: 'lowpass' });
    g.audio.tone(90, 0.05, { type: 'sine', vol: 0.06 });
    if (S.n >= 30) {
      S.phase = 'breath';
      S.breathWaitT = 0;
      g.panel && g.panel.refresh();
    } else updateChips();
  };

  const breath = () => {
    if (S.phase !== 'breath' || S.breaths >= 2) return;
    if (S.breathAnim > 0.3) {
      S.breathQ = true;
      return;
    }
    S.breaths++;
    S.breathAnim = 0.7;
    g.audio.noise(0.7, { freq: 650, vol: 0.05, filter: 'bandpass' });
    if (S.breaths >= 2) {
      setTimeout(() => {
        if (g.mg !== mg) return;
        S.phase = 'aed';
        S.aedT = 0;
        g.audio.tone(988, 0.12, { type: 'square', vol: 0.05 });
        g.audio.tone(784, 0.16, { type: 'square', vol: 0.05, delay: 0.14 });
        g.panel && g.panel.refresh();
      }, 1100);
    }
    updateChips();
  };

  const decide = (shock) => {
    if (S.phase !== 'aed' || S.choice != null) return;
    S.choice = shock;
    if (shock) {
      g.audio.tone(380, 1.0, { type: 'square', vol: 0.035, slide: 1200 });
      setTimeout(() => {
        if (g.mg !== mg) return;
        S.shockAnim = 0.6;
        g.audio.noise(0.35, { freq: 2400, vol: 0.12 });
        g.audio.tone(150, 0.3, { type: 'sawtooth', vol: 0.08, slide: -110 });
        setTimeout(() => g.mg === mg && finish(), 900);
      }, 1050);
    } else setTimeout(() => g.mg === mg && finish(), 400);
    g.panel && g.panel.refresh();
  };

  const finish = () => {
    const iv = [];
    for (let i = 1; i < S.presses.length; i++) iv.push(60 / (S.presses[i] - S.presses[i - 1]));
    const good = iv.filter((r) => r >= 100 && r <= 120).length;
    const near = iv.filter((r) => (r >= 92 && r < 100) || (r > 120 && r <= 130)).length;
    const cScore = iv.length ? (good + 0.5 * near) / iv.length : 0;
    const avg = iv.length ? Math.round(iv.reduce((a, b) => a + b, 0) / iv.length) : 0;
    const rOk = S.choice === rh.shock;
    const bScore = S.breathLate ? 0.5 : 1;
    const score = 0.25 * (S.decOk / RJP_STEPS.length) + 0.45 * cScore + 0.1 * bScore + 0.2 * (rOk ? 1 : 0);
    const rosc = rOk && cScore >= 0.55 && rh.shock;
    S.out = { cScore, avg, good, total: iv.length, rOk, rosc };
    S.res = g.mgFinish('rjp', score, { rosc, cScore });
    S.phase = 'result';
    g.panel && g.panel.refresh();
  };

  const updateChips = () => {
    if (cntEl) cntEl.textContent = S.phase === 'compress' ? 'Kompresi ' + S.n + '/30' : 'Napas ' + S.breaths + '/2';
    if (rateEl) {
      const r = S.rate;
      rateEl.textContent = !r ? 'Laju: —' : 'Laju: ' + r + '×/mnt ' + (r < 100 ? '— lebih cepat!' : r > 120 ? '— terlalu cepat' : '✓ pas');
      rateEl.className = 'pcl-chipx ' + (!r ? 'pcl-chipx-dim' : r >= 100 && r <= 120 ? 'pcl-chipx-coin' : 'pcl-chipx-warn');
    }
  };

  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const shake = S.shockAnim > 0.35 ? (Math.floor(S.t * 40) % 2 ? 1 : -1) : 0;
    // ruangan
    ctx.fillStyle = '#eef1f4';
    ctx.fillRect(0, 0, W, 80);
    ctx.fillStyle = '#9fd6d0';
    ctx.fillRect(0, 62, W, 16);
    ctx.fillStyle = '#7fbfb8';
    ctx.fillRect(0, 76, W, 4);
    ctx.fillStyle = '#dfe6ec';
    ctx.fillRect(0, 80, W, 52);
    ctx.fillStyle = '#cfd8e0';
    for (let x = 0; x < W; x += 16) ctx.fillRect(x, 80, 1, 52);
    ctx.fillRect(0, 104, W, 1);
    const c = S.push > 0 ? 3 : 0;
    const rise = S.breathAnim > 0 ? Math.round(Math.sin(((0.7 - S.breathAnim) / 0.7) * Math.PI) * 2) : 0;
    // penolong (di belakang pasien)
    const rc = c;
    const rx = 0;
    const scrub = '#36a3a6';
    const scrubD = '#2a8487';
    const skinR = '#c98d62';
    // paha & lutut (berlutut di belakang pasien)
    pxPoly(ctx, [[86 + rx, 88], [104 + rx, 88], [108 + rx, 116], [84 + rx, 116]], scrubD);
    // badan condong: pinggul di belakang, bahu tepat di atas tangan
    pxPoly(ctx, [[70, 56 + rc], [84, 56 + rc], [102, 90], [88, 92]], scrub);
    pxPoly(ctx, [[72, 58 + rc], [76, 58 + rc], [92, 88], [89, 90]], shade(scrub, 0.18));
    pxDisc(ctx, 74, 47 + rc, 8, OUTLINE_COL);
    pxDisc(ctx, 74, 47 + rc, 7, skinR);
    ctx.fillStyle = '#3fb6b0';
    ctx.fillRect(67, 39 + rc, 14, 5);
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(70, 40 + rc, 1, 1);
    ctx.fillRect(76, 41 + rc, 1, 1);
    ctx.fillStyle = '#2b2233';
    ctx.fillRect(69, 48 + rc, 2, 2);
    // lengan lurus tegak ke dada pasien (siku terkunci)
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(68, 58 + rc, 9, 36 + c - rc);
    ctx.fillStyle = scrub;
    ctx.fillRect(69, 58 + rc, 7, 16);
    ctx.fillStyle = scrubD;
    ctx.fillRect(69, 72 + rc, 7, 2);
    ctx.fillStyle = skinR;
    ctx.fillRect(69, 74 + rc, 7, 20 + c - rc);
    ctx.fillStyle = shade(skinR, -0.15);
    ctx.fillRect(74, 74 + rc, 2, 20 + c - rc);
    // pasien berbaring
    const shirt = '#e8784a';
    const shirtD = '#c45a33';
    const skin = '#f7cba6';
    const jy = shake;
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(35, 97 + c - rise + jy, 58, 16 - c + rise);
    ctx.fillStyle = shirt;
    ctx.fillRect(36, 98 + c - rise + jy, 56, 14 - c + rise);
    ctx.fillStyle = shirtD;
    ctx.fillRect(36, 109 + jy, 56, 3);
    ctx.fillStyle = shade(shirt, 0.2);
    ctx.fillRect(40, 98 + c - rise + jy, 30, 1);
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(91, 101 + jy, 56, 12);
    ctx.fillStyle = '#3f5a8c';
    ctx.fillRect(92, 102 + jy, 54, 10);
    ctx.fillStyle = '#2f4a74';
    ctx.fillRect(92, 109 + jy, 54, 3);
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(143, 94 + jy, 7, 11);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(144, 95 + jy, 5, 9);
    ctx.fillStyle = skin;
    ctx.fillRect(31, 100 + jy, 6, 8);
    pxDisc(ctx, 23, 101 + jy, 8, OUTLINE_COL);
    pxDisc(ctx, 23, 101 + jy, 7, skin);
    ctx.fillStyle = '#5a3826';
    ctx.fillRect(16, 96 + jy, 6, 10);
    ctx.fillRect(18, 94 + jy, 9, 3);
    ctx.fillStyle = '#2b2233';
    ctx.fillRect(25, 100 + jy, 2, 1);
    ctx.fillStyle = '#c9776a';
    ctx.fillRect(27, 104 + jy, 2, 1);
    // tangan penolong (di atas dada, setengah bawah sternum)
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(66, 92 + c, 14, 7);
    ctx.fillStyle = skinR;
    ctx.fillRect(67, 93 + c, 12, 5);
    ctx.fillStyle = shade(skinR, -0.15);
    ctx.fillRect(70, 93 + c, 1, 5);
    ctx.fillRect(74, 93 + c, 1, 5);
    if (S.push > 0.08) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(62, 96, 3, 1);
      ctx.fillRect(81, 96, 3, 1);
      ctx.fillRect(60, 92, 2, 1);
      ctx.fillRect(84, 92, 2, 1);
    }
    // BVM (bag-valve-mask) saat napas bantuan
    if (S.phase === 'breath' || S.breathAnim > 0) {
      const sq = S.breathAnim > 0 ? Math.round(Math.sin(((0.7 - S.breathAnim) / 0.7) * Math.PI) * 3) : 0;
      // sungkup di wajah
      ctx.fillStyle = OUTLINE_COL;
      ctx.fillRect(24, 94, 9, 8);
      ctx.fillStyle = 'rgba(205,235,252,0.95)';
      ctx.fillRect(25, 95, 7, 6);
      ctx.fillStyle = '#8fc7ea';
      ctx.fillRect(27, 91, 3, 4);
      // kantong (mengempis saat diremas)
      const bw = 20 - sq * 2;
      const bh = 10 - sq;
      const bx = 6 + sq;
      const by = 80 + sq;
      ctx.fillStyle = OUTLINE_COL;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#5aa7ee';
      ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
      ctx.fillStyle = '#9fd0f5';
      ctx.fillRect(bx + 2, by + 2, bw - 6, 2);
      ctx.fillStyle = OUTLINE_COL;
      ctx.fillRect(bx + bw - 1, by + 3, 4, 3);
      ctx.fillRect(27, by + 6, 3, 91 - by - 6);
      if (sq > 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(40, 92, 2, 1);
        ctx.fillRect(46, 90, 2, 1);
      }
    }
    // AED di lantai
    if (S.phase === 'aed' || S.phase === 'result') {
      ctx.fillStyle = OUTLINE_COL;
      ctx.fillRect(116, 112, 26, 16);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(117, 113, 24, 14);
      ctx.fillStyle = '#1a3a2a';
      ctx.fillRect(120, 115, 12, 7);
      ctx.fillStyle = S.choice === true && Math.floor(S.t * 6) % 2 ? '#ff4a4a' : '#e5484d';
      ctx.fillRect(134, 116, 5, 5);
      pxLine(ctx, 118, 113, 72, 104, '#3a3a44');
      pxLine(ctx, 122, 113, 50, 101, '#3a3a44');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(48, 99 + c, 5, 3);
      ctx.fillRect(71, 103, 5, 3);
    }
    // panel laju (kanan)
    ctx.fillStyle = '#1f2433';
    ctx.fillRect(160, 6, 74, 70);
    drawPixelText(ctx, 'LAJU', 197, 9, '#9fb0d6', null, 'center');
    const gx = 168;
    const gy0 = 18;
    const gh = 52;
    const yOf = (r) => gy0 + gh - Math.round(((clamp(r, 60, 160) - 60) / 100) * gh);
    ctx.fillStyle = '#3a4054';
    ctx.fillRect(gx, gy0, 10, gh);
    ctx.fillStyle = '#2d8a3e';
    ctx.fillRect(gx, yOf(120), 10, yOf(100) - yOf(120));
    ctx.fillStyle = '#5fcf62';
    ctx.fillRect(gx + 1, yOf(120) + 1, 8, yOf(100) - yOf(120) - 2);
    drawPixelText(ctx, '120', gx + 13, yOf(120) - 3, '#9fb0d6');
    drawPixelText(ctx, '100', gx + 13, yOf(100) - 3, '#9fb0d6');
    if (S.rate) {
      const y = yOf(S.rate);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx - 4, y, 3, 1);
      ctx.fillRect(gx - 3, y - 1, 1, 3);
      ctx.fillRect(gx - 1, y, 12, 1);
    }
    // metronom
    const beat = ((performance.now() / 1000) * BPM) / 60;
    const on = S.phase === 'compress' && beat % 1 < 0.22;
    pxDisc(ctx, 222, 60, 5, on ? '#ffd84d' : '#3a4054');
    drawPixelText(ctx, '110', 222, 68, '#9fb0d6', null, 'center');
    // kilat shock
    if (S.shockAnim > 0) {
      ctx.fillStyle = 'rgba(255,255,230,' + Math.min(0.85, S.shockAnim * 1.4).toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
      drawPixelText(ctx, 'SHOCK!', W / 2, 30, '#e5484d', '#ffffff', 'center');
    }
  };

  const mg = {
    build(b) {
      cv = ecgCv = cntEl = rateEl = null;
      if (S.phase === 'check') {
        const st = RJP_STEPS[S.step];
        b.appendChild(h('div', 'pcl-mg-head pcl-strong', 'Langkah ' + (S.step + 1) + ' dari ' + RJP_STEPS.length + ' — penilaian awal'));
        cv = mgCanvas(W, H);
        b.appendChild(cv);
        draw();
        if (S.decFb) {
          const fb = h('div', 'pcl-mg-fb ' + (S.decFb.ok ? 'pcl-mg-fb-ok' : 'pcl-mg-fb-bad'));
          fb.append(h('div', 'pcl-strong', S.decFb.ok ? '✓ Tepat!' : '✗ Kurang tepat.'), h('div', 'pcl-small', S.decFb.why));
          b.appendChild(fb);
          const row = h('div', 'pcl-row pcl-center');
          row.appendChild(
            g.btn(S.step + 1 < RJP_STEPS.length ? 'Lanjut (Spasi)' : 'Mulai kompresi! (Spasi)', 'pcl-btn-ok', () => mg.nextStep())
          );
          b.appendChild(row);
        } else {
          b.appendChild(h('p', 'pcl-p', st.q));
          const grid = h('div', 'pcl-mg-opts');
          st.opts.forEach((o, i) => grid.appendChild(g.btn(i + 1 + '. ' + o, 'pcl-btn-soft pcl-mg-opt', () => mg.pick(i))));
          b.appendChild(grid);
        }
        return;
      }
      if (S.phase === 'result') {
        const O = S.out;
        cv = mgCanvas(W, H);
        b.appendChild(cv);
        draw();
        const lines = [
          'Penilaian awal: ' + S.decOk + '/' + RJP_STEPS.length + ' tepat',
          'Kompresi: ' + Math.round(O.cScore * 100) + '% dalam laju 100–120×/menit (rata-rata ' + (O.avg || '—') + '×/menit)',
          'Napas bantuan: ' + (S.breathLate ? 'terlambat — minimalkan jeda kompresi (<10 detik)' : '2× tepat waktu ✓'),
          'Ritme AED: ' + rh.name + ' → ' + (rh.shock ? 'BISA di-shock' : 'TIDAK bisa di-shock') + (O.rOk ? ' ✓' : ' ✗'),
          O.rosc ? '🎉 ROSC! Nadi kembali teraba. Lanjutkan perawatan pasca-henti jantung.' : rh.shock ? (O.rOk ? 'Shock diberikan — segera lanjutkan RJP 2 menit sebelum cek ritme lagi.' : 'VF/VT tanpa nadi harus segera di-shock; tiap menit tertunda menurunkan peluang hidup.') : O.rOk ? 'Lanjutkan RJP 2 menit + epinefrin 1 mg IV tiap 3–5 menit, cari penyebab reversibel (5H 5T).' : 'Asistol/PEA tidak bisa di-shock — shock hanya membuang waktu kompresi.',
        ];
        b.appendChild(g.mgResultBox(S.res, O.rosc ? 'Nyawa terselamatkan!' : S.res.stars >= 2 ? 'RJP berkualitas!' : 'Terus berlatih!', lines));
        const tip = h('div', 'pcl-note pcl-small');
        tip.textContent = 'RJP berkualitas: tekan di setengah bawah sternum, kedalaman 5–6 cm, laju 100–120×/menit, biarkan dada mengembang penuh, minimalkan interupsi, 30:2, ganti penekan tiap 2 menit.';
        b.appendChild(tip);
        b.appendChild(g.mgEndButtons('rjp'));
        return;
      }
      const head = h('div', 'pcl-mg-head pcl-row pcl-between pcl-wrap');
      head.append(h('span', 'pcl-strong', S.phase === 'aed' ? '⚡ AED: analisis ritme' : S.phase === 'breath' ? '💨 Beri 2 napas bantuan' : '🫀 Kompresi dada'), h('span', 'pcl-small pcl-muted', 'Rasio 30:2'));
      b.appendChild(head);
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      if (S.phase === 'aed') {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Pad terpasang (kanan atas dada & kiri bawah di apeks). "Analisis ritme… jangan sentuh pasien." Lihat monitor lalu putuskan:'));
        ecgCv = mgCanvas(300, 80);
        b.appendChild(ecgCv);
        if (rh.id === 'pea') b.appendChild(h('div', 'pcl-small pcl-bad-text', 'Nadi karotis tetap tidak teraba walau ada kompleks di monitor.'));
        if (S.choice == null) {
          const row = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-ctrl');
          row.append(
            g.btn('⚡ SHOCK — semua menjauh! (1)', 'pcl-btn-danger pcl-btn-big', () => decide(true)),
            g.btn('Tanpa shock — lanjut RJP (2)', 'pcl-btn-soft pcl-btn-big', () => decide(false))
          );
          b.appendChild(row);
        } else b.appendChild(h('p', 'pcl-p pcl-strong pcl-center-text', S.choice ? 'Mengisi daya… SEMUA MENJAUH!' : 'Lanjutkan RJP…'));
      } else {
        const chips = h('div', 'pcl-row pcl-wrap pcl-mg-chips');
        cntEl = h('span', 'pcl-chipx pcl-chipx-best', '');
        rateEl = h('span', 'pcl-chipx', '');
        chips.append(cntEl, rateEl);
        b.appendChild(chips);
        b.appendChild(h('p', 'pcl-p pcl-small', S.phase === 'compress' ? 'Tekan TEKAN (atau Spasi) mengikuti lampu metronom 110×/menit. Target: 100–120×/menit, 30 kali.' : 'Buka jalan napas (head tilt–chin lift), lalu tekan NAPAS 2× — tiap napas ±1 detik sampai dada terangkat.'));
        const row = h('div', 'pcl-row pcl-center pcl-mg-ctrl');
        if (S.phase === 'compress') {
          const bt = h('button', 'pcl-btn pcl-btn-ok pcl-btn-big pcl-mg-pump', '👐 TEKAN (Spasi)');
          bt.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            press();
          });
          row.appendChild(bt);
        } else {
          const bt = h('button', 'pcl-btn pcl-btn-ok pcl-btn-big pcl-mg-pump', '💨 NAPAS (Spasi)');
          bt.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            breath();
          });
          row.appendChild(bt);
        }
        b.appendChild(row);
        updateChips();
      }
      draw();
    },
    pick(i) {
      if (S.decFb) return;
      const st = RJP_STEPS[S.step];
      const ok = i === st.ok;
      if (ok) S.decOk++;
      S.decFb = { ok, why: st.why };
      g.audio.play(ok ? 'hit3' : 'hit1');
      g.panel && g.panel.refresh();
    },
    nextStep() {
      if (!S.decFb) return;
      S.decFb = null;
      S.step++;
      if (S.step >= RJP_STEPS.length) {
        S.phase = 'compress';
        S.t = 0;
      }
      g.panel && g.panel.refresh();
    },
    tick(dt) {
      S.t += dt;
      if (S.push > 0) S.push -= dt;
      if (S.breathAnim > 0) {
        S.breathAnim = Math.max(0, S.breathAnim - dt);
        if (S.breathAnim <= 0.3 && S.breathQ) {
          S.breathQ = false;
          breath();
        }
      }
      if (S.shockAnim > 0) S.shockAnim -= dt;
      if (S.phase === 'compress') {
        const beat = Math.floor(((performance.now() / 1000) * BPM) / 60);
        if (beat !== S.metro) {
          S.metro = beat;
          g.audio.tone(1760, 0.02, { type: 'square', vol: 0.025 });
        }
      }
      if (S.phase === 'breath') {
        S.breathWaitT += dt;
        if (S.breathWaitT > 10 && !S.breathLate) S.breathLate = true;
      }
      if (S.phase === 'aed') S.aedT += dt;
      draw();
      if (ecgCv) {
        const ctx = ecgCv.getContext('2d');
        drawEcgMonitor(ctx, S.ecg, S.aedT, 0, 0, 300, 80, { pps: 84, scale: 26, base: 0.6 });
      }
    },
    press() {
      if (S.phase === 'check') {
        if (S.decFb) mg.nextStep();
      } else if (S.phase === 'compress') press();
      else if (S.phase === 'breath') breath();
    },
    key(code) {
      const m = /^(?:Digit|Numpad)([1-3])$/.exec(code);
      if (!m) return false;
      const i = Number(m[1]) - 1;
      if (S.phase === 'check' && !S.decFb) {
        mg.pick(i);
        return true;
      }
      if (S.phase === 'aed' && S.choice == null && i < 2) {
        decide(i === 0);
        return true;
      }
      return false;
    },
    stop() {},
  };
  return mg;
};
