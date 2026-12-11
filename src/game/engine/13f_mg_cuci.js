/* ===================================================================
 * 13f — MINI-GAME: CUCI TANGAN 6 LANGKAH & 5 MOMEN (WHO)
 *   Bagian 1: susun 6 langkah kebersihan tangan dengan urutan benar
 *   (busa sabun bertambah tiap langkah tepat). Bagian 2: tentukan momen
 *   kebersihan tangan dari 3 situasi klinis.
 * =================================================================== */

const HH_STEPS = [
  { s: 'Telapak ke telapak', d: 'Gosok kedua telapak tangan.' },
  { s: 'Punggung tangan', d: 'Telapak kanan di atas punggung tangan kiri dengan jari terjalin, lalu sebaliknya.' },
  { s: 'Jari terjalin', d: 'Telapak ke telapak dengan jari-jari saling terjalin.' },
  { s: 'Punggung jari mengunci', d: 'Punggung jari menghadap telapak lawan dengan jari saling mengunci.' },
  { s: 'Ibu jari memutar', d: 'Ibu jari kiri digosok memutar dalam genggaman tangan kanan, lalu sebaliknya.' },
  { s: 'Ujung jari memutar', d: 'Ujung jari kanan digosok memutar di telapak kiri, lalu sebaliknya.' },
];
const HH_MOMENTS = ['Sebelum kontak dengan pasien', 'Sebelum tindakan aseptik', 'Setelah terpapar cairan tubuh', 'Setelah kontak dengan pasien', 'Setelah kontak dengan lingkungan pasien'];
const HH_CASES = [
  { q: 'Kamu akan menyalami pasien baru lalu mengukur tekanan darahnya.', a: 0 },
  { q: 'Kamu akan memasang infus / kateter pada pasien.', a: 1 },
  { q: 'Pasien muntah dan mengenai tanganmu saat membantu memiringkan badannya.', a: 2 },
  { q: 'Kamu baru selesai memeriksa abdomen pasien.', a: 3 },
  { q: 'Kamu merapikan selimut & meja di samping ranjang pasien, lalu pergi tanpa menyentuh pasien.', a: 4 },
  { q: 'Kamu akan merawat luka operasi pasien.', a: 1 },
  { q: 'Kamu selesai membersihkan tumpahan urin dari kantong kateter.', a: 2 },
];

MG_MAKERS.cuci = (g) => {
  const S = { part: 1, order: shuffleArr(HH_STEPS.map((x, i) => i)), done: [], mist: 0, flash: null, t: 0, qs: shuffleArr(HH_CASES.slice()).slice(0, 3), qi: 0, qans: null, right: 0, res: null, bubbles: [] };
  let cv = null;
  const W = 200;
  const H = 96;
  const tapStep = (i) => {
    if (S.part !== 1 || S.done.includes(i)) return;
    const need = S.done.length;
    if (i === need) {
      S.done.push(i);
      S.flash = { ok: true, t: 0.5 };
      g.audio.play('bubble');
      for (let k = 0; k < 5; k++) S.bubbles.push({ x: rand(70, 130), y: rand(40, 70), r: rand(1, 3), v: rand(4, 9), p: rand(0, 6) });
      if (S.done.length === HH_STEPS.length) {
        g.audio.play('diagDone');
        setTimeout(() => {
          if (g.mg !== mg) return;
          S.part = 2;
          g.panel && g.panel.refresh();
        }, 700);
      }
    } else {
      S.mist++;
      S.flash = { ok: false, t: 0.5, txt: 'Belum — langkah ' + (need + 1) + ' dulu: ' + HH_STEPS[need].s.toLowerCase() + '.' };
      g.audio.play('hit1');
    }
    g.panel && g.panel.refresh();
  };
  const answer = (i) => {
    if (S.part !== 2 || S.qans) return;
    const ok = i === S.qs[S.qi].a;
    if (ok) S.right++;
    S.qans = { ok, pick: i };
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (!S.qans) return;
    if (S.qi + 1 >= S.qs.length) {
      const score = 0.6 * Math.max(0, 1 - S.mist / 6) + 0.4 * (S.right / S.qs.length);
      S.res = g.mgFinish('cuci', score, { mist: S.mist, right: S.right });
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
    ctx.fillStyle = '#e6f2f6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d4e8ee';
    for (let x = 0; x < W; x += 12) ctx.fillRect(x, 0, 6, 46);
    // wastafel
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(38, 58, 124, 30);
    ctx.fillStyle = '#f4f7f8';
    ctx.fillRect(39, 59, 122, 28);
    ctx.fillStyle = '#c9d1da';
    ctx.fillRect(48, 62, 104, 18);
    ctx.fillStyle = '#9fb9c9';
    ctx.fillRect(52, 66, 96, 12);
    // keran & air
    ctx.fillStyle = '#9aa3ae';
    ctx.fillRect(96, 22, 8, 6);
    ctx.fillRect(100, 22, 4, 14);
    ctx.fillStyle = '#c7d0da';
    ctx.fillRect(92, 18, 16, 4);
    if (S.part === 1) {
      ctx.fillStyle = 'rgba(140,200,240,0.8)';
      for (let y = 36; y < 66; y += 3) ctx.fillRect(101 + (Math.floor(S.t * 8 + y) % 2), y, 1, 2);
    }
    // tangan menggosok
    const rub = S.part === 1 && S.done.length ? Math.round(Math.sin(S.t * 10) * 3) : 0;
    const skin = '#e8ad84';
    const skinD = '#c98d62';
    const hand = (x, y, flip) => {
      ctx.fillStyle = OUTLINE_COL;
      ctx.fillRect(x - 1, y - 1, 24, 13);
      ctx.fillStyle = skin;
      ctx.fillRect(x, y, 22, 11);
      ctx.fillStyle = skinD;
      for (let k = 0; k < 4; k++) ctx.fillRect(flip ? x + 2 + k * 2 : x + 18 - k * 2, y + 1, 1, 9);
      ctx.fillStyle = '#5aa0d8';
      ctx.fillRect(flip ? x + 22 : x - 9, y - 1, 9, 13);
    };
    hand(72 + rub, 44, false);
    hand(106 - rub, 47, true);
    // busa
    const foam = S.done.length / HH_STEPS.length;
    for (const b of S.bubbles) {
      const y = b.y - ((S.t * b.v + b.p * 5) % 26);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(Math.round(b.x + Math.sin(S.t * 2 + b.p) * 2), Math.round(y), Math.ceil(b.r), Math.ceil(b.r));
    }
    if (foam > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + foam * 0.5).toFixed(2) + ')';
      for (let k = 0; k < Math.round(foam * 18); k++) {
        const x = 76 + ((k * 37) % 48);
        const y = 44 + ((k * 13) % 12);
        ctx.fillRect(x, y, 3, 2);
      }
    }
    // indikator langkah
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i < S.done.length ? '#5fcf62' : '#b9cfd6';
      ctx.fillRect(8 + i * 9, 8, 7, 7);
    }
    drawPixelText(ctx, S.part === 1 ? 'LANGKAH ' + Math.min(6, S.done.length) + '/6' : '5 MOMEN', 8, 18, '#2f5a6c');
    if (S.flash && S.flash.t > 0) {
      ctx.fillStyle = S.flash.ok ? 'rgba(95,207,98,0.25)' : 'rgba(229,72,77,0.22)';
      ctx.fillRect(0, 0, W, H);
    }
  };
  const mg = {
    build(b) {
      cv = null;
      if (S.part === 3) {
        b.appendChild(g.mgResultBox(S.res, S.mist === 0 && S.right === S.qs.length ? 'Tangan bersih sempurna!' : 'Tangan bersih, pasien aman', ['Urutan 6 langkah: ' + (S.mist ? S.mist + ' kali salah urut' : 'tanpa salah ✓'), '5 momen: ' + S.right + '/' + S.qs.length + ' tepat']));
        const tip = h('div', 'pcl-note pcl-small');
        tip.textContent = 'Handrub berbasis alkohol 20–30 detik; cuci tangan dengan sabun & air mengalir 40–60 detik (wajib bila tangan tampak kotor/terkena cairan tubuh). 5 momen WHO: sebelum kontak pasien, sebelum tindakan aseptik, setelah terpapar cairan tubuh, setelah kontak pasien, setelah kontak lingkungan pasien.';
        b.appendChild(tip);
        b.appendChild(g.mgEndButtons('cuci'));
        return;
      }
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      if (S.part === 1) {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Ketuk 6 langkah kebersihan tangan WHO sesuai urutannya. Busa bertambah setiap langkah yang tepat.'));
        if (S.flash && !S.flash.ok && S.flash.txt) b.appendChild(h('div', 'pcl-small pcl-bad-text', S.flash.txt));
        const done = h('div', 'pcl-hh-done');
        S.done.forEach((i, n) => done.appendChild(h('span', 'pcl-chipx pcl-chipx-coin', n + 1 + '. ' + HH_STEPS[i].s)));
        b.appendChild(done);
        const grid = h('div', 'pcl-mg-opts');
        for (const i of S.order) {
          if (S.done.includes(i)) continue;
          const bt = g.btn(HH_STEPS[i].s, 'pcl-btn-soft pcl-mg-opt', () => tapStep(i));
          bt.appendChild(h('span', 'pcl-xsmall pcl-muted', HH_STEPS[i].d));
          grid.appendChild(bt);
        }
        b.appendChild(grid);
      } else {
        const Q = S.qs[S.qi];
        b.appendChild(h('div', 'pcl-mg-head pcl-strong', 'Momen ' + (S.qi + 1) + ' dari ' + S.qs.length + ': kapan wajib membersihkan tangan?'));
        const card = h('div', 'pcl-mg-vignette');
        card.appendChild(h('div', 'pcl-mg-cc', Q.q));
        b.appendChild(card);
        if (!S.qans) {
          const grid = h('div', 'pcl-mg-opts');
          HH_MOMENTS.forEach((m, i) => grid.appendChild(g.btn(i + 1 + '. ' + m, 'pcl-btn-soft pcl-mg-opt', () => answer(i))));
          b.appendChild(grid);
        } else {
          const fb = h('div', 'pcl-mg-fb ' + (S.qans.ok ? 'pcl-mg-fb-ok' : 'pcl-mg-fb-bad'));
          fb.appendChild(h('div', 'pcl-strong', (S.qans.ok ? '✓ Tepat: ' : '✗ Jawaban: ') + HH_MOMENTS[Q.a] + '.'));
          b.appendChild(fb);
          const row = h('div', 'pcl-row pcl-center');
          row.appendChild(g.btn(S.qi + 1 < S.qs.length ? 'Lanjut (Spasi)' : 'Lihat hasil (Spasi)', 'pcl-btn-ok', next));
          b.appendChild(row);
        }
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.flash && S.flash.t > 0) S.flash.t -= dt;
      draw();
    },
    press() {
      if (S.part === 2 && S.qans) next();
    },
    key(code) {
      const m = /^(?:Digit|Numpad)([1-5])$/.exec(code);
      if (m && S.part === 2 && !S.qans) {
        answer(Number(m[1]) - 1);
        return true;
      }
      return false;
    },
    stop() {},
  };
  return mg;
};
