/* ===================================================================
 * 13j — PIXEL CLINIC 5.1 (MedPro 5.12): MINI-GAME BARU (bagian 1)
 *   Jahit Luka · Triase Massal START · Pewarnaan Gram · Ukur CTR Rontgen.
 *   Terbuka dari benda di dunia game (lihat 98g) & dari Pusat Latihan.
 * =================================================================== */
Object.assign(MG_INFO, {
  jahit: { name: 'Jahit Luka', sub: 'Simpul tunggal rapi', icon: '🧵', desc: 'Jahit vulnus laseratum dengan simpul tunggal: tusuk tepat di titiknya dengan jarak tepi yang sama, lalu pilih benang & waktu angkat jahitan.', where: 'Brankar kosong di IGD' },
  triase: { name: 'Triase Massal START', sub: 'Hijau · Kuning · Merah · Hitam', icon: '🚑', desc: 'Kecelakaan bus! Pilah 8 korban dengan algoritme START (jalan, napas, RR, perfusi, status mental) sebelum waktu habis.', where: 'Nurse Station di IGD' },
  gram: { name: 'Pewarnaan Gram', sub: 'Urutan reagen & morfologi', icon: '🧫', desc: 'Lakukan pewarnaan Gram dengan urutan reagen yang benar, hentikan dekolorisasi tepat waktu, lalu kenali morfologi bakteri di bawah mikroskop.', where: 'Meja Pewarnaan Gram di Laboratorium' },
  ctr: { name: 'Ukur CTR Rontgen', sub: 'Rasio jantung-toraks', icon: '📏', desc: 'Tandai batas jantung & rongga toraks pada foto toraks PA, hitung cardiothoracic ratio, lalu putuskan: kardiomegali atau normal?', where: 'Konsol & Bucky di Radiologi' },
});

/* ======================= JAHIT LUKA ======================= */
const SUTURE_Q = [
  { q: 'Benang yang tepat untuk menjahit luka robek di WAJAH?', o: ['Nilon 5-0 atau 6-0 (halus)', 'Nilon 2-0 (tebal)', 'Silk 0 (sangat tebal)', 'Benang jahit pakaian'], a: 0, why: 'Wajah memakai benang halus (5-0/6-0) agar bekas jahitan minimal; badan & tungkai umumnya 3-0/4-0.' },
  { q: 'Kapan jahitan di WAJAH umumnya diangkat?', o: ['3–5 hari', '7–10 hari', '10–14 hari', '21–28 hari'], a: 0, why: 'Wajah kaya pembuluh darah sehingga cepat sembuh: angkat jahitan ±3–5 hari agar tidak meninggalkan jejak.' },
  { q: 'Kapan jahitan di KULIT KEPALA umumnya diangkat?', o: ['3–5 hari', '7–10 hari', '10–14 hari', '21–28 hari'], a: 1, why: 'Kulit kepala: ±7–10 hari.' },
  { q: 'Kapan jahitan di TUNGKAI umumnya diangkat?', o: ['3–5 hari', '7–10 hari', '10–14 hari', '1–2 hari'], a: 2, why: 'Tungkai sembuh lebih lambat & menanggung beban: ±10–14 hari.' },
  { q: 'Sebelum menjahit, luka sebaiknya…', o: ['Diirigasi NaCl 0,9% & dieksplorasi benda asing', 'Langsung dijahit agar cepat', 'Ditetesi alkohol 70% ke dalam luka', 'Ditaburi bubuk antibiotik'], a: 0, why: 'Irigasi bertekanan dengan NaCl 0,9% + eksplorasi menurunkan risiko infeksi; anestesi lokal sebelum menjahit.' },
  { q: 'Posisi simpul jahitan yang benar?', o: ['Di satu sisi luka, bukan tepat di atas garis luka', 'Tepat di atas garis luka', 'Di dalam luka', 'Bebas di mana saja'], a: 0, why: 'Simpul di samping garis luka mengurangi iritasi & memudahkan pengangkatan jahitan.' },
];
MG_MAKERS.jahit = (g) => {
  const N = 5;
  const W = 200;
  const H = 120;
  const targets = [];
  for (let i = 0; i < N; i++) targets.push(44 + i * 28);
  const qs = shuffleArr(SUTURE_Q.slice()).slice(0, 2);
  const S = { part: 1, k: 0, phase: 'pos', x: 30, vx: 70, bite: 0, vb: 26, res: [], qi: 0, ans: null, qok: 0, done: false, res2: null, t: 0, flash: 0 };
  let cv = null;
  const woundY = (x) => 60 + Math.round(Math.sin(x * 0.12) * 2 + Math.sin(x * 0.31) * 1);
  const tapPos = () => {
    if (S.part !== 1 || S.phase !== 'pos') return;
    const err = Math.abs(S.x - targets[S.k]);
    S.cur = { x: S.x, pe: err };
    S.phase = 'bite';
    S.bite = 2;
    S.vb = 26;
    g.audio.play(err <= 3 ? 'hit3' : err <= 7 ? 'hit2' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const tapBite = () => {
    if (S.part !== 1 || S.phase !== 'bite') return;
    // jarak tusukan ideal = 8 px dari tepi luka
    const be = Math.abs(S.bite - 8);
    const pq = S.cur.pe <= 3 ? 1 : S.cur.pe <= 7 ? 0.6 : 0.2;
    const bq = be <= 1.5 ? 1 : be <= 3.5 ? 0.6 : 0.2;
    S.res.push({ x: S.cur.x, b: S.bite, q: (pq + bq) / 2 });
    g.audio.play(bq >= 1 ? 'hit3' : bq > 0.5 ? 'hit2' : 'hit1');
    S.flash = 0.25;
    S.k++;
    if (S.k >= N) {
      S.part = 2;
      g.panel && g.panel.refresh();
      return;
    }
    S.phase = 'pos';
    S.x = 30;
    S.vx = 70 + S.k * 8;
    g.panel && g.panel.refresh();
  };
  const answer = (i) => {
    if (S.part !== 2 || S.ans != null) return;
    S.ans = i;
    if (i === qs[S.qi].a) S.qok++;
    g.audio.play(i === qs[S.qi].a ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const nextQ = () => {
    if (S.done || S.part !== 2 || S.ans == null) return;
    if (S.qi + 1 < qs.length) {
      S.qi++;
      S.ans = null;
    } else {
      const st = S.res.reduce((s, r) => s + r.q, 0) / N;
      S.res2 = g.mgFinish('jahit', st * 0.7 + (S.qok / qs.length) * 0.3, { st });
      S.st = st;
      S.done = true;
      S.part = 3;
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    // kulit dengan tekstur pori
    mgBg(ctx, W, H, '#efc29e', '#e2ad86');
    for (let i = 0; i < 90; i++) pxR(ctx, (i * 37) % W, (i * 53) % H, 1, 1, 'rgba(160,100,70,0.18)');
    // duk steril hijau di tepi
    pxR(ctx, 0, 0, W, 12, '#3f8f7a');
    pxR(ctx, 0, H - 12, W, 12, '#3f8f7a');
    for (let x = 0; x < W; x += 6) {
      pxR(ctx, x, 11, 3, 1, '#2f6f5e');
      pxR(ctx, x + 3, H - 12, 3, 1, '#2f6f5e');
    }
    // luka: celah merah yang menyempit di dekat jahitan
    for (let x = 32; x <= 168; x++) {
      let gap = 3;
      for (const r of S.res) gap = Math.min(gap, Math.abs(x - r.x) < 5 ? 0.6 : Math.abs(x - r.x) < 10 ? 1.6 : 3);
      const y = woundY(x);
      const taper = x < 40 ? (x - 31) / 9 : x > 160 ? (169 - x) / 9 : 1;
      const gg = Math.max(0.4, gap * taper);
      pxR(ctx, x, y - gg, 1, gg * 2, '#b5283a');
      pxR(ctx, x, y - gg - 1, 1, 1, '#d9707a');
      pxR(ctx, x, y + gg, 1, 1, '#8f1c2c');
    }
    // titik target jahitan berikutnya
    if (S.part === 1) {
      const tx = targets[S.k];
      const ty = woundY(tx);
      pxR(ctx, tx - 3, ty - 14, 7, 1, 'rgba(255,255,255,0.75)');
      pxR(ctx, tx - 3, ty + 13, 7, 1, 'rgba(255,255,255,0.75)');
      pxR(ctx, tx, ty - 20, 1, 4, '#ffffff');
      for (let k = S.k + 1; k < N; k++) pxR(ctx, targets[k], woundY(targets[k]) - 12, 1, 2, 'rgba(255,255,255,0.4)');
    }
    // jahitan yang sudah dibuat (benang biru + simpul di satu sisi)
    for (const r of S.res) {
      const y = woundY(r.x);
      const d = Math.max(2, Math.round(r.b));
      pxR(ctx, r.x, y - d, 1, d * 2 + 1, '#2b4fae');
      pxR(ctx, r.x - 1, y - d - 1, 3, 1, '#2b4fae');
      pxR(ctx, r.x + 1, y - d - 2, 2, 2, '#1d3580');
      pxR(ctx, r.x + 2, y - d - 4, 1, 2, '#2b4fae');
    }
    if (S.part === 1) {
      if (S.phase === 'pos') {
        // jarum melengkung bergerak di atas luka
        const x = Math.round(S.x);
        const y = woundY(x) - 26;
        pxR(ctx, x, y, 1, 10, '#c9ced8');
        pxR(ctx, x - 1, y + 10, 3, 1, '#9aa3ae');
        pxR(ctx, x + 1, y - 2, 4, 1, '#c9ced8');
        pxR(ctx, x + 4, y - 4, 1, 2, '#c9ced8');
        pxR(ctx, x, y + 11, 1, 2, '#ffffff');
      } else {
        // pilih kedalaman tusukan: garis naik-turun dari tepi luka
        const x = Math.round(S.cur.x);
        const y = woundY(x);
        pxR(ctx, x - 6, y - 8, 13, 1, 'rgba(95,207,98,0.85)');
        pxR(ctx, x - 6, y + 8, 13, 1, 'rgba(95,207,98,0.85)');
        const d = Math.round(S.bite);
        pxR(ctx, x - 1, y - d, 3, 1, '#ffd84d');
        pxR(ctx, x - 1, y + d, 3, 1, '#ffd84d');
        pxR(ctx, x, y - d, 1, d * 2, 'rgba(43,79,174,0.6)');
      }
    }
    if (S.flash > 0) pxR(ctx, 0, 0, W, H, 'rgba(255,255,255,' + (S.flash * 0.8).toFixed(2) + ')');
    drawPixelText(ctx, 'JAHITAN ' + Math.min(S.k + (S.part === 1 ? 1 : 0), N) + '/' + N, 6, 3, '#ffffff', OUTLINE_COL);
  };
  return {
    build(b) {
      cv = null;
      if (S.part === 3) {
        b.appendChild(g.mgResultBox(S.res2, S.st >= 0.75 ? 'Jahitan rapi & simetris!' : 'Luka tertutup — terus latih presisinya', [
          'Simpul tunggal: tusuk tegak lurus kulit, jarak tusukan dari tepi luka sama di kedua sisi, jarak antar jahitan merata, tepi luka sedikit eversi.',
          'Sebelum menjahit: anestesi lokal, irigasi NaCl 0,9%, eksplorasi benda asing. Evaluasi status imunisasi tetanus.',
          'Angkat jahitan: wajah ±3–5 hari · kulit kepala & lengan ±7–10 hari · badan & tungkai ±10–14 hari.',
        ]));
        b.appendChild(g.mgEndButtons('jahit'));
        return;
      }
      if (S.part === 1) {
        mgHeadRow(b, 'Vulnus laseratum 5 cm — jahitan ' + (S.k + 1) + ' dari ' + N, S.phase === 'pos' ? '1. Posisi tusukan' : '2. Jarak dari tepi');
        cv = mgCanvas(W, H);
        mgTap(cv, () => (S.phase === 'pos' ? tapPos() : tapBite()));
        b.appendChild(cv);
        b.appendChild(h('p', 'pcl-p pcl-small', S.phase === 'pos' ? 'Ketuk saat jarum tepat di atas penanda putih (jarak antar jahitan merata).' : 'Ketuk saat garis kuning menyentuh batas hijau — jarak tusukan dari tepi luka ±sama di kedua sisi.'));
        mgNextBtn(g, b, S.phase === 'pos' ? 'Tusuk (Spasi)' : 'Ikat simpul (Spasi)', () => (S.phase === 'pos' ? tapPos() : tapBite()));
        draw();
        return;
      }
      const Q = qs[S.qi];
      mgHeadRow(b, 'Pertanyaan ' + (S.qi + 1) + ' dari ' + qs.length, 'Perawatan luka');
      b.appendChild(h('p', 'pcl-p', Q.q));
      if (S.ans == null) {
        const grid = h('div', 'pcl-mg-opts');
        Q.o.forEach((o, i) => grid.appendChild(g.btn(i + 1 + '. ' + o, 'pcl-btn-soft pcl-mg-opt', () => answer(i))));
        b.appendChild(grid);
      } else {
        mgFb(b, S.ans === Q.a, Q.o[Q.a], Q.why);
        mgNextBtn(g, b, S.qi + 1 < qs.length ? 'Lanjut (Spasi)' : 'Lihat hasil (Spasi)', nextQ);
      }
    },
    tick(dt) {
      S.t += dt;
      if (S.flash > 0) S.flash = Math.max(0, S.flash - dt);
      if (S.part === 1) {
        if (S.phase === 'pos') {
          S.x += S.vx * dt;
          if (S.x > 172) {
            S.x = 172;
            S.vx = -Math.abs(S.vx);
          } else if (S.x < 28) {
            S.x = 28;
            S.vx = Math.abs(S.vx);
          }
        } else {
          S.bite += S.vb * dt;
          if (S.bite > 14) {
            S.bite = 14;
            S.vb = -Math.abs(S.vb);
          } else if (S.bite < 2) {
            S.bite = 2;
            S.vb = Math.abs(S.vb);
          }
        }
        draw();
      }
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.part === 1) {
        if (S.phase === 'pos') tapPos();
        else tapBite();
      } else nextQ();
    },
    key(code) {
      if (S.done || S.part !== 2 || S.ans != null) return false;
      const k = mgKeyNum(code, qs[S.qi].o.length);
      if (k >= 0) return answer(k), true;
      return false;
    },
  };
};

/* ======================= TRIASE MASSAL START ======================= */
const START_TAGS = [
  { id: 'hijau', n: 'HIJAU', s: 'Minor — bisa jalan', c: '#3fa34d' },
  { id: 'kuning', n: 'KUNING', s: 'Tertunda', c: '#e6b422' },
  { id: 'merah', n: 'MERAH', s: 'Segera', c: '#d8443c' },
  { id: 'hitam', n: 'HITAM', s: 'Meninggal / tak tertolong', c: '#33363d' },
];
function startVictim(cat, r) {
  const v = { cat, walk: false, br: 'ya', rr: Math.round(rand(14, 26)), radial: true, crt: 1, obey: true, why: '' };
  if (cat === 'hijau') {
    v.walk = true;
    v.why = 'Bisa berjalan sendiri → HIJAU (minor), arahkan ke area tunggu.';
  } else if (cat === 'hitam') {
    v.br = 'tidak';
    v.rr = 0;
    v.radial = false;
    v.crt = 4;
    v.obey = false;
    v.why = 'Tidak bernapas walau jalan napas sudah dibuka → HITAM.';
  } else if (cat === 'kuning') {
    v.why = 'Tidak bisa jalan, napas ≤30×/menit, nadi radial teraba/CRT ≤2 detik, & mengikuti perintah → KUNING.';
  } else {
    const k = Math.floor(r() * 4);
    if (k === 0) {
      v.br = 'buka';
      v.rr = Math.round(rand(10, 24));
      v.why = 'Baru bernapas setelah jalan napas dibuka → MERAH.';
    } else if (k === 1) {
      v.rr = Math.round(rand(33, 42));
      v.why = 'Napas >30×/menit → MERAH.';
    } else if (k === 2) {
      v.radial = false;
      v.crt = 3 + Math.round(r());
      v.why = 'Nadi radial tidak teraba / CRT >2 detik → MERAH.';
    } else {
      v.obey = false;
      v.why = 'Tidak dapat mengikuti perintah sederhana → MERAH.';
    }
  }
  return v;
}
MG_MAKERS.triase = (g) => {
  const cats = shuffleArr(['hijau', 'hijau', 'kuning', 'kuning', 'merah', 'merah', 'merah', 'hitam']);
  const V = cats.map((c) => startVictim(c, Math.random));
  V.forEach((v) => {
    v.look = randomPatientLook('');
    v.name = choice(['Korban', 'Penumpang', 'Pejalan kaki', 'Sopir', 'Kenek']) + ' ' + (V.indexOf(v) + 1);
  });
  const S = { i: 0, ok: 0, ans: null, timeLeft: 80, done: false, res: null, t: 0, part: 1 };
  let cv = null;
  const W = 200;
  const H = 96;
  const finish = () => {
    if (S.done) return;
    S.res = g.mgFinish('triase', S.ok / V.length, { ok: S.ok });
    S.done = true;
    S.part = 3;
    g.panel && g.panel.refresh();
  };
  const tag = (k) => {
    if (S.done || S.ans != null) return;
    S.ans = k;
    const ok = START_TAGS[k].id === V[S.i].cat;
    if (ok) S.ok++;
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (S.done || S.ans == null) return;
    if (S.i + 1 >= V.length) return finish();
    S.i++;
    S.ans = null;
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#8fa3b5', '#5f7385');
    // jalan raya & bus
    pxR(ctx, 0, 62, W, 34, '#4a4f5a');
    for (let x = 0; x < W; x += 24) pxR(ctx, x + 4, 78, 12, 2, '#e9e4d6');
    pxBox(ctx, 120, 22, 70, 34, '#e2b33c');
    for (let x = 126; x < 186; x += 14) pxBox(ctx, x, 27, 10, 9, '#9fd3f2');
    pxR(ctx, 120, 48, 70, 3, '#c99a2a');
    pxDisc(ctx, 134, 58, 5, '#2a2d36');
    pxDisc(ctx, 176, 58, 5, '#2a2d36');
    // asap
    for (let i = 0; i < 4; i++) pxDisc(ctx, 182 + Math.sin(S.t * 2 + i) * 3, 16 - i * 4 - ((S.t * 6) % 6), 4 + i, 'rgba(220,220,225,0.5)');
    // korban (berbaring kecuali yang bisa jalan)
    const v = V[S.i];
    const spr = getCharSprite(v.look, 'down', v.walk ? (Math.floor(S.t * 4) % 2 ? 1 : 3) : 0, '').canvas;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (v.walk) ctx.drawImage(spr, 40, 26, 36, 60);
    else {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(26, 80, 64, 6);
      ctx.translate(60, 70);
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(spr, -18, -30, 36, 60);
    }
    ctx.restore();
    if (S.ans != null) {
      const T = START_TAGS[S.ans];
      pxBox(ctx, 82, 64, 32, 12, T.c);
      drawPixelText(ctx, T.n, 98, 67, '#ffffff', null, 'center');
    }
    const tl = Math.max(0, Math.ceil(S.timeLeft));
    drawPixelText(ctx, 'WAKTU ' + tl + 'S', 6, 4, tl <= 15 ? '#ffb0b0' : '#ffffff', OUTLINE_COL);
    drawPixelText(ctx, 'KORBAN ' + (S.i + 1) + '/' + V.length, 6, 13, '#ffffff', OUTLINE_COL);
  };
  return {
    build(b) {
      cv = null;
      if (S.part === 3) {
        b.appendChild(g.mgResultBox(S.res, 'Triase selesai: ' + S.ok + '/' + V.length + ' tepat', [
          'START: 1) Bisa jalan → HIJAU. 2) Tidak bernapas → buka jalan napas; tetap tidak → HITAM, bernapas → MERAH. 3) Napas >30×/menit → MERAH.',
          '4) Nadi radial tidak teraba / CRT >2 detik → MERAH (hentikan perdarahan). 5) Tidak ikut perintah sederhana → MERAH. Selain itu → KUNING.',
          'Triase dilakukan cepat (±30–60 detik per korban) & diulang berkala — kondisi korban bisa berubah.',
        ]));
        b.appendChild(g.mgEndButtons('triase'));
        return;
      }
      const v = V[S.i];
      mgHeadRow(b, v.name, 'Benar ' + S.ok + ' · sisa waktu ' + Math.max(0, Math.ceil(S.timeLeft)) + ' dtk');
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      const info = h('div', 'pcl-mg-vignette pcl-small');
      const lines = [
        '🚶 Jalan: ' + (v.walk ? 'bisa berjalan sendiri' : 'tidak bisa berjalan'),
        '🫁 Napas: ' + (v.br === 'tidak' ? 'tidak bernapas, tetap tidak setelah jalan napas dibuka' : v.br === 'buka' ? 'apnea → bernapas setelah jalan napas dibuka, RR ' + v.rr + '×/mnt' : 'bernapas spontan, RR ' + v.rr + '×/mnt'),
        '❤️ Perfusi: ' + (v.br === 'tidak' ? '—' : (v.radial ? 'nadi radial teraba' : 'nadi radial TIDAK teraba') + ', CRT ' + v.crt + ' dtk'),
        '🧠 Mental: ' + (v.br === 'tidak' ? '—' : v.obey ? 'mengikuti perintah sederhana' : 'tidak mengikuti perintah'),
      ];
      for (const l of lines) info.appendChild(h('div', null, l));
      b.appendChild(info);
      if (S.ans == null) {
        const grid = h('div', 'pcl-mg-opts pcl-triase-tags');
        START_TAGS.forEach((T, i) => {
          const bt = g.btn(i + 1 + '. ' + T.n, 'pcl-btn-soft pcl-mg-opt', () => tag(i));
          bt.style.borderLeft = '6px solid ' + T.c;
          bt.appendChild(h('span', 'pcl-xsmall pcl-muted', T.s));
          grid.appendChild(bt);
        });
        b.appendChild(grid);
      } else {
        const ok = START_TAGS[S.ans].id === v.cat;
        mgFb(b, ok, 'Kategori: ' + v.cat.toUpperCase(), v.why);
        mgNextBtn(g, b, S.i + 1 < V.length ? 'Korban berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (!S.done && S.part === 1) {
        S.timeLeft -= dt;
        if (S.timeLeft <= 0) {
          S.timeLeft = 0;
          g.toast('⏱️ Waktu triase habis!');
          finish();
          return;
        }
      }
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      next();
    },
    key(code) {
      if (S.done || S.ans != null) return false;
      const k = mgKeyNum(code, 4);
      if (k >= 0) return tag(k), true;
      return false;
    },
  };
};

/* ======================= PEWARNAAN GRAM ======================= */
const GRAM_STEPS = [
  { id: 'cv', n: 'Kristal violet', c: '#6b3fa0', d: 'Pewarna primer: semua bakteri menjadi ungu.' },
  { id: 'lugol', n: 'Lugol (iodin)', c: '#7a4a1a', d: 'Mordan: mengikat kompleks kristal violet–iodin.' },
  { id: 'alk', n: 'Alkohol 96% / aseton', c: '#bfe0f0', d: 'Dekolorisasi: ungu luntur dari dinding sel Gram negatif.' },
  { id: 'saf', n: 'Safranin', c: '#d8443c', d: 'Pewarna penutup: Gram negatif menjadi merah muda.' },
];
const GRAM_MORPH = [
  { id: 'staph', n: 'Kokus Gram positif bergerombol', ex: 'mis. Staphylococcus', pos: true, shape: 'cluster' },
  { id: 'strep', n: 'Kokus Gram positif berantai', ex: 'mis. Streptococcus', pos: true, shape: 'chain' },
  { id: 'ecoli', n: 'Batang Gram negatif', ex: 'mis. Escherichia coli', pos: false, shape: 'rod' },
  { id: 'neis', n: 'Diplokokus Gram negatif', ex: 'mis. Neisseria', pos: false, shape: 'diplo' },
  { id: 'bac', n: 'Batang Gram positif', ex: 'mis. Bacillus / Clostridium', pos: true, shape: 'rod' },
];
function drawMicroField(ctx, cx, cy, R, morph, seed) {
  const rng = mulberry32(seed);
  // latar bidang pandang (sel epitel merah muda pucat)
  for (let y = -R; y <= R; y++) {
    const w = Math.round(Math.sqrt(R * R - y * y));
    pxR(ctx, cx - w, cy + y, w * 2, 1, '#f6e8ee');
  }
  for (let i = 0; i < 4; i++) pxDisc(ctx, cx + (rng() - 0.5) * R * 1.3, cy + (rng() - 0.5) * R * 1.3, 6 + rng() * 4, 'rgba(233,170,196,0.45)');
  const col = morph.pos ? '#5b2d8e' : '#d9507a';
  const colH = morph.pos ? '#8a5cc0' : '#f08aa8';
  const inside = (x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) < (R - 3) * (R - 3);
  const dot = (x, y) => {
    if (!inside(x, y)) return;
    pxR(ctx, x, y, 2, 2, col);
    pxR(ctx, x, y, 1, 1, colH);
  };
  const groups = 7;
  for (let gI = 0; gI < groups; gI++) {
    const gx = Math.round(cx + (rng() - 0.5) * R * 1.5);
    const gy = Math.round(cy + (rng() - 0.5) * R * 1.5);
    if (morph.shape === 'cluster') {
      for (let k = 0; k < 7; k++) dot(gx + Math.round((rng() - 0.5) * 7), gy + Math.round((rng() - 0.5) * 6));
    } else if (morph.shape === 'chain') {
      const dx = rng() < 0.5 ? 2 : 1;
      const dy = dx === 2 ? (rng() < 0.5 ? 1 : 0) : 2;
      for (let k = 0; k < 6; k++) dot(gx + k * dx + (k % 2), gy + k * dy);
    } else if (morph.shape === 'diplo') {
      for (let k = 0; k < 2; k++) {
        const x = gx + k * 7;
        const y = gy + Math.round(rng() * 3);
        if (!inside(x, y)) continue;
        pxR(ctx, x, y, 2, 3, col);
        pxR(ctx, x + 3, y, 2, 3, col);
        pxR(ctx, x, y, 1, 1, colH);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const x = gx + Math.round((rng() - 0.5) * 12);
        const y = gy + Math.round((rng() - 0.5) * 10);
        if (!inside(x, y) || !inside(x + 5, y)) continue;
        const vert = rng() < 0.4;
        pxR(ctx, x, y, vert ? 2 : 5, vert ? 5 : 2, col);
        pxR(ctx, x, y, 1, 1, colH);
      }
    }
  }
  // cincin gelap lensa
  for (let a = 0; a < 360; a += 2) {
    const rr = a * (Math.PI / 180);
    pxR(ctx, cx + Math.cos(rr) * R, cy + Math.sin(rr) * R, 2, 2, '#1d2028');
  }
}
MG_MAKERS.gram = (g) => {
  const order = shuffleArr([0, 1, 2, 3]);
  const slides = shuffleArr(GRAM_MORPH.slice()).slice(0, 3);
  const S = { part: 1, step: 0, wrong: 0, decol: null, decolT: 0, decolQ: null, si: 0, ans: null, opts: [], idOk: 0, done: false, res: null, t: 0 };
  let cv = null;
  const W = 200;
  const H = 110;
  const mkOpts = () => {
    const cur = slides[S.si];
    const others = shuffleArr(GRAM_MORPH.filter((m) => m.id !== cur.id)).slice(0, 3);
    S.opts = shuffleArr([cur].concat(others));
  };
  const pickReag = (i) => {
    if (S.part !== 1 || S.decol) return;
    const want = S.step;
    if (i === want) {
      g.audio.play('drink');
      if (GRAM_STEPS[i].id === 'alk') {
        S.decol = { t: 0 };
        S.decolT = 0;
      } else S.step++;
      if (S.step >= 4) {
        S.part = 2;
        mkOpts();
      }
    } else {
      S.wrong++;
      g.audio.play('error');
      g.toast('Urutan kurang tepat — reagen berikutnya: ' + GRAM_STEPS[want].n + '.');
    }
    g.panel && g.panel.refresh();
  };
  const rinse = () => {
    if (S.part !== 1 || !S.decol) return;
    const p = S.decolT;
    S.decolQ = p >= 0.4 && p <= 0.7 ? 'ok' : p < 0.4 ? 'kurang' : 'lebih';
    S.decol = null;
    S.step++;
    g.audio.play(S.decolQ === 'ok' ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const answer = (i) => {
    if (S.part !== 2 || S.ans != null) return;
    S.ans = i;
    const ok = S.opts[i].id === slides[S.si].id;
    if (ok) S.idOk++;
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const nextSlide = () => {
    if (S.done || S.part !== 2 || S.ans == null) return;
    if (S.si + 1 < slides.length) {
      S.si++;
      S.ans = null;
      mkOpts();
    } else {
      const ord = Math.max(0, 1 - S.wrong * 0.25);
      const dq = S.decolQ === 'ok' ? 1 : 0.3;
      S.res = g.mgFinish('gram', ord * 0.3 + dq * 0.2 + (S.idOk / slides.length) * 0.5, {});
      S.done = true;
      S.part = 3;
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    mgBg(ctx, W, H, '#e8eef2', '#cfd8e0');
    if (S.part === 1) {
      // rak pewarnaan dengan kaca objek
      pxBox(ctx, 20, 70, 160, 8, '#9aa3ae');
      pxBox(ctx, 60, 58, 80, 10, '#f4fbff');
      const done = S.step;
      const col = done === 0 ? '#f4fbff' : done === 1 || done === 2 ? '#6b3fa0' : S.decolQ === 'lebih' ? '#f0b3c6' : '#9a6bd0';
      pxR(ctx, 74, 60, 52, 6, col);
      if (S.decol) {
        const p = S.decolT;
        pxR(ctx, 74, 60, Math.round(52 * Math.min(1, p)), 6, 'rgba(240,200,220,0.85)');
        pxBox(ctx, 30, 20, 140, 10, '#2f3542');
        pxR(ctx, 30 + 140 * 0.4, 20, 140 * 0.3, 10, '#2f8a4a');
        pxR(ctx, 30, 20, Math.round(140 * Math.min(1, p)), 10, 'rgba(255,255,255,0.55)');
        pxR(ctx, 30 + Math.round(140 * Math.min(1, p)), 18, 2, 14, '#ffd84d');
        drawPixelText(ctx, 'DEKOLORISASI - BILAS DI ZONA HIJAU', 100, 36, '#2a3a40', null, 'center');
        // tetesan alkohol
        for (let i = 0; i < 3; i++) pxR(ctx, 90 + i * 10, 44 + ((S.t * 40 + i * 6) % 12), 2, 3, '#9fd0ff');
      } else {
        drawPixelText(ctx, 'LANGKAH ' + Math.min(4, S.step + 1) + '/4', 100, 24, '#2a3a40', null, 'center');
        // botol reagen yang sudah dipakai
        GRAM_STEPS.forEach((st, i) => {
          const x = 34 + i * 36;
          pxBox(ctx, x, 86, 20, 14, i < S.step ? st.c : '#e8eef2');
          pxR(ctx, x + 7, 82, 6, 4, '#2f3542');
          if (i < S.step) pxR(ctx, x + 4, 90, 12, 4, '#ffffff');
          drawPixelText(ctx, String(i + 1), x + 10, 103, '#2a3a40', null, 'center');
        });
      }
    } else {
      drawMicroField(ctx, 100, 56, 46, slides[S.si], 77 + S.si * 31);
      drawPixelText(ctx, 'OBJEKTIF 100X IMERSI', 100, 4, '#2a3a40', null, 'center');
    }
  };
  return {
    build(b) {
      cv = null;
      if (S.part === 3) {
        b.appendChild(g.mgResultBox(S.res, 'Pewarnaan Gram selesai', [
          'Urutan: kristal violet → lugol (iodin) → alkohol/aseton (dekolorisasi singkat) → bilas air → safranin.',
          'Gram positif (dinding peptidoglikan tebal) tetap UNGU; Gram negatif kehilangan ungu saat dekolorisasi lalu menjadi MERAH muda oleh safranin.',
          'Dekolorisasi terlalu lama → Gram positif tampak negatif palsu; terlalu singkat → Gram negatif tampak ungu.',
        ]));
        b.appendChild(g.mgEndButtons('gram'));
        return;
      }
      if (S.part === 1) {
        mgHeadRow(b, 'Pewarnaan sediaan apus', S.decol ? 'Dekolorisasi berjalan…' : 'Pilih reagen berikutnya');
        cv = mgCanvas(W, H);
        b.appendChild(cv);
        if (S.decol) {
          b.appendChild(h('p', 'pcl-p pcl-small', 'Alkohol meluruhkan warna. Bilas dengan air TEPAT saat penanda di zona hijau (beberapa detik saja).'));
          mgNextBtn(g, b, '💧 Bilas air (Spasi)', rinse);
        } else {
          if (S.decolQ) mgFb(b, S.decolQ === 'ok', S.decolQ === 'ok' ? 'Dekolorisasi pas' : S.decolQ === 'kurang' ? 'Dekolorisasi kurang' : 'Dekolorisasi berlebihan', S.decolQ === 'ok' ? 'Warna luntur secukupnya.' : S.decolQ === 'kurang' ? 'Gram negatif bisa tetap tampak ungu (positif palsu).' : 'Gram positif bisa tampak merah (negatif palsu).');
          const grid = h('div', 'pcl-mg-opts');
          order.forEach((i, k) => {
            const st = GRAM_STEPS[i];
            const bt = g.btn(k + 1 + '. ' + st.n, 'pcl-btn-soft pcl-mg-opt' + (i < S.step ? ' pcl-on' : ''), () => pickReag(i));
            bt.style.borderLeft = '6px solid ' + st.c;
            if (i < S.step) bt.disabled = true;
            bt.appendChild(h('span', 'pcl-xsmall pcl-muted', i < S.step ? '✓ ' + st.d : 'reagen'));
            grid.appendChild(bt);
          });
          b.appendChild(grid);
        }
        draw();
        return;
      }
      const cur = slides[S.si];
      mgHeadRow(b, 'Sediaan ' + (S.si + 1) + ' dari ' + slides.length, 'Kenali morfologinya');
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      if (S.ans == null) {
        const grid = h('div', 'pcl-mg-opts');
        S.opts.forEach((m, i) => {
          const bt = g.btn(i + 1 + '. ' + m.n, 'pcl-btn-soft pcl-mg-opt', () => answer(i));
          bt.appendChild(h('span', 'pcl-xsmall pcl-muted', m.ex));
          grid.appendChild(bt);
        });
        b.appendChild(grid);
      } else {
        mgFb(b, S.opts[S.ans].id === cur.id, cur.n, cur.ex + ' — ' + (cur.pos ? 'tetap ungu (Gram positif).' : 'merah muda (Gram negatif).'));
        mgNextBtn(g, b, S.si + 1 < slides.length ? 'Sediaan berikutnya (Spasi)' : 'Lihat hasil (Spasi)', nextSlide);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.decol) {
        S.decolT += dt / 2.6;
        if (S.decolT >= 1.15) rinse();
      }
      draw();
    },
    press() {
      if (S.done || S.part === 3) return;
      if (S.part === 1 && S.decol) rinse();
      else if (S.part === 2) nextSlide();
    },
    key(code) {
      if (S.done || S.part === 3) return false;
      if (S.part === 1 && !S.decol) {
        const k = mgKeyNum(code, 4);
        if (k >= 0) return pickReag(order[k]), true;
      }
      if (S.part === 2 && S.ans == null) {
        const k = mgKeyNum(code, S.opts.length);
        if (k >= 0) return answer(k), true;
      }
      return false;
    },
  };
};

/* ======================= UKUR CTR RONTGEN ======================= */
MG_MAKERS.ctr = (g) => {
  const W = 200;
  const H = 140;
  const mkFilm = (ctr) => {
    const tr = Math.round(rand(30, 36));
    const tl = Math.round(rand(164, 170));
    const tw = tl - tr;
    const hw = Math.round(tw * ctr);
    const mid = 100 + Math.round(rand(-2, 2));
    const hr = mid - Math.round(hw * 0.38);
    const hl = hr + hw;
    return { tr, tl, hr, hl, ctr: hw / tw, seed: Math.floor(Math.random() * 1e6) };
  };
  const films = shuffleArr([mkFilm(rand(0.4, 0.46)), mkFilm(rand(0.56, 0.64)), mkFilm(choice([rand(0.43, 0.47), rand(0.55, 0.6)]))]);
  const S = { fi: 0, marks: [], x: 8, vx: 34, phase: 'mark', ans: null, sc: 0, done: false, res: null, t: 0 };
  let cv = null;
  const truthOf = (F) => [F.tr, F.hr, F.hl, F.tl];
  const LBL = ['TEPI KANAN TORAKS', 'TEPI KANAN JANTUNG', 'TEPI KIRI JANTUNG', 'TEPI KIRI TORAKS'];
  const mark = () => {
    if (S.done || S.phase !== 'mark') return;
    S.marks.push(Math.round(S.x));
    g.audio.play('click');
    if (S.marks.length >= 4) {
      S.phase = 'judge';
      g.panel && g.panel.refresh();
    }
  };
  const resweep = () => {
    if (S.phase !== 'mark') return;
    S.marks = [];
    S.x = 8;
  };
  const judge = (card) => {
    if (S.phase !== 'judge' || S.ans != null) return;
    const F = films[S.fi];
    const truth = F.ctr > 0.5;
    S.ans = card;
    const T = truthOf(F);
    const err = S.marks.reduce((s, m, i) => s + Math.abs(m - T[i]), 0) / 4;
    const mq = err <= 2 ? 1 : err <= 4 ? 0.7 : err <= 8 ? 0.4 : 0.1;
    const okJ = card === truth;
    S.sc += mq * 0.5 + (okJ ? 0.5 : 0);
    S.lastErr = err;
    g.audio.play(okJ ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (S.done || S.ans == null) return;
    if (S.fi + 1 >= films.length) {
      S.res = g.mgFinish('ctr', S.sc / films.length, {});
      S.done = true;
    } else {
      S.fi++;
      Object.assign(S, { marks: [], x: 8, phase: 'mark', ans: null });
    }
    g.panel && g.panel.refresh();
  };
  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const F = films[S.fi];
    const rng = mulberry32(F.seed);
    pxR(ctx, 0, 0, W, H, '#0d1016');
    // rongga toraks: tepi dalam iga terlebar = F.tr..F.tl (setinggi diafragma)
    const cxm = Math.round((F.tr + F.tl) / 2);
    const half = (F.tl - F.tr) / 2;
    const hwAt = (y) => half * (0.68 + 0.32 * Math.sin((Math.min(1, Math.max(0, (y - 12) / 92)) * Math.PI) / 2));
    for (let y = 12; y < 130; y++) {
      const hw = Math.round(hwAt(y));
      pxR(ctx, cxm - hw - 9, y, (hw + 9) * 2, 1, '#2a2f38');
      pxR(ctx, cxm - hw, y, hw - 5, 1, '#141922');
      pxR(ctx, cxm + 5, y, hw - 5, 1, '#141922');
    }
    // iga melengkung sampai tepi dalam dinding dada
    for (let k = 0; k < 8; k++) {
      const y0 = 20 + k * 12;
      for (let x = 5; x <= 80; x++) {
        const yy = Math.round(y0 + (x * x) / 300 + rng() * 0.3);
        if (x > hwAt(yy)) break;
        pxR(ctx, cxm - x, yy, 1, 2, '#5c6470');
        pxR(ctx, cxm + x, yy, 1, 2, '#5c6470');
      }
    }
    // klavikula & vertebra
    pxR(ctx, cxm - 54, 18, 46, 3, '#8a929e');
    pxR(ctx, cxm + 8, 18, 46, 3, '#8a929e');
    for (let y = 10; y < 130; y += 5) pxR(ctx, cxm - 4, y, 8, 4, '#6d7580');
    // kubah diafragma
    for (let x = 0; x < half; x++) {
      const yy = Math.round(114 - Math.sin((x / half) * Math.PI) * 9);
      pxR(ctx, cxm - 1 - x, yy, 1, 140 - yy, '#3a404b');
      pxR(ctx, cxm + 1 + x, yy + 3, 1, 140 - yy, '#3a404b');
    }
    // siluet jantung (ke kiri pasien = kanan gambar)
    const cy = 92;
    for (let y = 58; y < 114; y++) {
      const t = (y - 58) / 56;
      const wR = Math.round((F.hl - F.hr) * (0.38 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.9)));
      const wL = Math.round((F.hl - F.hr) * (0.62 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.85)));
      const mid = F.hr + Math.round((F.hl - F.hr) * 0.38);
      const xr = Math.max(F.hr, mid - wR);
      const xl = Math.min(F.hl, mid + wL);
      pxR(ctx, xr, y, xl - xr, 1, '#c9ced6');
      pxR(ctx, xr, y, 1, 1, '#e8ecf0');
    }
    void cy;
    // garis pindai & tanda
    S.marks.forEach((m, i) => {
      pxR(ctx, m, 8, 1, 126, i === 1 || i === 2 ? '#ff6b6b' : '#5fcf62');
      drawPixelText(ctx, String(i + 1), m + 2, 8, '#ffffff');
    });
    if (S.phase === 'mark') {
      pxR(ctx, Math.round(S.x), 4, 1, 134, '#ffd84d');
      drawPixelText(ctx, 'KETUK: ' + LBL[S.marks.length], 100, 131, '#ffd84d', OUTLINE_COL, 'center');
    } else {
      const ctrM = (S.marks[2] - S.marks[1]) / Math.max(1, S.marks[3] - S.marks[0]);
      drawPixelText(ctx, 'CTR ' + ctrM.toFixed(2), 100, 131, '#ffffff', OUTLINE_COL, 'center');
      if (S.ans != null) {
        const T = truthOf(F);
        T.forEach((m) => pxR(ctx, m, 120, 1, 6, '#9fe0ff'));
      }
    }
    drawPixelText(ctx, 'PA', 6, 4, '#ffffff');
    drawPixelText(ctx, 'R', 12, 30, '#e9e4d6');
  };
  return {
    build(b) {
      cv = null;
      if (S.done) {
        b.appendChild(g.mgResultBox(S.res, 'Pembacaan CTR selesai', [
          'CTR = lebar jantung maksimal (tepi kanan + tepi kiri dari garis tengah) ÷ lebar rongga toraks maksimal (tepi dalam iga, setinggi diafragma).',
          'Pada foto toraks PA dewasa dengan inspirasi cukup: CTR >0,5 → kesan kardiomegali.',
          'Foto AP/berbaring & inspirasi dangkal membuat jantung tampak lebih besar — nilai kualitas foto dulu.',
        ]));
        b.appendChild(g.mgEndButtons('ctr'));
        return;
      }
      mgHeadRow(b, 'Foto toraks ' + (S.fi + 1) + ' dari ' + films.length, S.phase === 'mark' ? 'Tandai 4 batas (' + S.marks.length + '/4)' : 'Kesan');
      cv = mgCanvas(W, H);
      cv.classList.add('pcl-mg-cv-mid');
      mgTap(cv, () => mark());
      b.appendChild(cv);
      if (S.phase === 'mark') {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Garis kuning menyapu dari kiri ke kanan gambar. Ketuk berurutan: tepi dalam iga kanan → batas kanan jantung → batas kiri jantung → tepi dalam iga kiri (setinggi kubah diafragma).'));
        const row = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-ctrl');
        row.append(g.btn('Tandai (Spasi)', 'pcl-btn-ok', mark), g.btn('Ulangi sapuan', 'pcl-btn-ghost', () => (resweep(), g.panel && g.panel.refresh())));
        b.appendChild(row);
      } else if (S.ans == null) {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Berdasarkan foto ini, apa kesanmu?'));
        const row = h('div', 'pcl-mg-opts');
        row.append(g.btn('1. Kardiomegali (CTR > 0,5)', 'pcl-btn-soft pcl-mg-opt', () => judge(true)), g.btn('2. Jantung normal (CTR ≤ 0,5)', 'pcl-btn-soft pcl-mg-opt', () => judge(false)));
        b.appendChild(row);
      } else {
        const F = films[S.fi];
        const truth = F.ctr > 0.5;
        mgFb(b, S.ans === truth, (truth ? 'Kardiomegali' : 'Normal') + ' — CTR sebenarnya ' + F.ctr.toFixed(2), 'Rata-rata meleset ' + S.lastErr.toFixed(1) + ' px dari batas sebenarnya (garis biru di bawah).');
        mgNextBtn(g, b, S.fi + 1 < films.length ? 'Foto berikutnya (Spasi)' : 'Lihat hasil (Spasi)', next);
      }
      draw();
    },
    tick(dt) {
      S.t += dt;
      if (S.phase === 'mark') {
        S.x += S.vx * dt;
        if (S.x > 194) {
          S.x = 194;
          if (S.marks.length < 4) {
            S.marks = [];
            S.x = 8;
          }
        }
      }
      draw();
    },
    press() {
      if (S.done) return;
      if (S.phase === 'mark') mark();
      else if (S.ans != null) next();
    },
    key(code) {
      if (S.done || S.phase !== 'judge' || S.ans != null) return false;
      const k = mgKeyNum(code, 2);
      if (k >= 0) return judge(k === 0), true;
      return false;
    },
  };
};
