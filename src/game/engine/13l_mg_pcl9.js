/* ===================================================================
 * 13l — MedPro 9: MINI-GAME BARU
 *   Refleks Pupil (senter digeser, pupil bereaksi langsung), Operan SBAR
 *   (pilah informasi ke empat kolom), Obat Mirip Nama (cari kotak di rak).
 *   Tiga cara main yang berbeda; tidak memakai menu pilihan ganda yang sama.
 * =================================================================== */
Object.assign(MG_INFO, {
  pupil: { name: 'Refleks Pupil', sub: 'Senter ayun', icon: '🔦', desc: 'Geser senter dari mata ke mata, amati refleks langsung dan tidak langsung, lalu tentukan kelainannya.', where: 'Ranjang periksa di IGD atau tugas sif' },
  operan: { name: 'Operan SBAR', sub: 'Pilah informasi', icon: '📋', desc: 'Pindahkan informasi pasien ke Situation, Background, Assessment, atau Recommendation. Sisihkan yang tidak perlu dioper.', where: 'Akhir sif di tempat kerja' },
  lasa: { name: 'Obat Mirip Nama', sub: 'Temukan kotak yang tepat', icon: '💊', desc: 'Baca etiket, lalu temukan kotak dengan nama, kekuatan, dan sediaan yang sama di rak penuh obat bernama mirip.', where: 'Rak obat atau tugas sif' },
});

/* ======================= REFLEKS PUPIL ======================= */
// d = diameter gelap, t = diameter terang; [kanan, kiri]. af = hantaran aferen 0..1, ef = kemampuan mengecil 0..1
const PUPIL9 = [
  { n: 'Refleks normal', d: [5.5, 5.5], af: [1, 1], ef: [1, 1], x: 'Kedua pupil mengecil sama kuat, langsung maupun tidak langsung.' },
  { n: 'Defek aferen kanan (RAPD)', d: [5.5, 5.5], af: [0.15, 1], ef: [1, 1], x: 'Saat senter berpindah ke mata kanan, kedua pupil justru melebar. Sinyal cahaya dari saraf optik kanan lemah.' },
  { n: 'Defek aferen kiri (RAPD)', d: [5.5, 5.5], af: [1, 0.15], ef: [1, 1], x: 'Saat senter berpindah ke mata kiri, kedua pupil justru melebar. Sinyal cahaya dari saraf optik kiri lemah.' },
  { n: 'Pupil kanan lebar dan tidak bereaksi', d: [8, 5], af: [1, 1], ef: [0, 1], x: 'Pupil kanan tidak mengecil walau mata mana pun disinari, sedangkan pupil kiri tetap bereaksi. Pikirkan gangguan saraf III.' },
  { n: 'Pupil kiri lebar dan tidak bereaksi', d: [5, 8], af: [1, 1], ef: [1, 0], x: 'Pupil kiri tidak mengecil walau mata mana pun disinari, sedangkan pupil kanan tetap bereaksi. Pikirkan gangguan saraf III.' },
  { n: 'Pupil sangat kecil di kedua mata', d: [1.6, 1.6], af: [1, 1], ef: [0.4, 0.4], x: 'Pinpoint pupil. Pikirkan opioid, lesi pons, atau obat miotik.' },
  { n: 'Kedua pupil lebar dan tidak bereaksi', d: [7.5, 7.5], af: [1, 1], ef: [0, 0], x: 'Tidak ada refleks langsung maupun tidak langsung pada kedua mata.' },
];
MG_MAKERS.pupil = (g) => {
  const W = 260, H = 120, S = { i: 0, soal: shuffleArr(PUPIL9.slice()).slice(0, 4), x: 130, y: 104, now: null, liat: [0, 0], ans: null, right: 0, res: null };
  let cv = null, drag = false;
  const eyes = [[72, 50], [188, 50]]; // mata kanan pasien berada di kiri layar
  const kena = () => eyes.findIndex(([ex, ey]) => Math.hypot(S.x - ex, S.y - ey) < 34);
  const awal = () => { S.now = S.soal[S.i].d.slice(); S.liat = [0, 0]; S.ans = null; S.x = 130; S.y = 104; };
  awal();
  const pick = (n) => { if (S.ans || S.res) return; const Q = S.soal[S.i], ok = Q.n === n; S.ans = { n, ok }; if (ok) S.right++; g.audio.play(ok ? 'hit3' : 'hit1'); g.panel && g.panel.refresh(); };
  const next = () => { if (S.i + 1 >= S.soal.length) S.res = g.mgFinish('pupil', S.right / S.soal.length, { right: S.right }); else { S.i++; awal(); } g.panel && g.panel.refresh(); };
  const draw = () => {
    if (!cv) return; const c = cv.getContext('2d'); mgBg(c, W, H, '#1b2c45', '#0e1a2c'); pxR(c, 0, 0, W, H, '#c98f6a'); pxR(c, 0, 0, W, 16, '#3a241b'); pxR(c, 122, 40, 16, 52, '#bb7f5b'); pxR(c, 126, 88, 8, 4, '#8f5b3d');
    const k = kena();
    eyes.forEach(([x, y], i) => {
      pxR(c, x - 30, y - 24, 60, 5, '#4a2d1f');
      for (let q = -14; q <= 14; q++) { const w = Math.round(33 * Math.sqrt(1 - (q / 15) * (q / 15))); pxR(c, x - w - 1, y + q, 2 * w + 2, 1, '#7c4d33'); pxR(c, x - w + 1, y + q, 2 * w - 2, 1, k === i ? '#ffffff' : '#dfe6ee'); }
      const disk = (r, col) => { for (let q = -Math.ceil(r); q <= r; q++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - q * q))); if (Math.abs(q) < 14) pxR(c, x - w, y + q, 2 * w + 1, 1, col); } };
      disk(13, '#4d2f1c'); disk(11.5, k === i ? '#a06a3e' : '#7b4c2c'); disk(S.now[i] * 1.35, '#07090d'); pxR(c, x - 6, y - 7, 3, 3, '#ffffffcc');
    });
    if (k >= 0) { const [x, y] = eyes[k]; const q = c.createRadialGradient(x, y, 4, x, y, 42); q.addColorStop(0, 'rgba(255,248,190,.42)'); q.addColorStop(1, 'rgba(255,248,190,0)'); c.fillStyle = q; c.fillRect(x - 42, y - 42, 84, 84); }
    pxBox(c, S.x - 5, S.y + 6, 10, 22, '#2f6fb7'); pxBox(c, S.x - 7, S.y, 14, 7, '#c8d4e0'); pxR(c, S.x - 5, S.y - 2, 10, 3, '#fff3a6'); drawPixelText(c, 'KANAN PASIEN', 8, 108, '#5a3520'); drawPixelText(c, 'KIRI PASIEN', 196, 108, '#5a3520');
  };
  return {
    build(b) {
      cv = null; if (S.res) { b.appendChild(g.mgResultBox(S.res, S.right === S.soal.length ? 'Pemeriksaan teliti' : 'Latihan pupil selesai', S.soal.map((q) => q.n))); b.appendChild(g.mgEndButtons('pupil')); return; }
      mgHeadRow(b, 'Pasien ' + (S.i + 1) + ' dari ' + S.soal.length, 'Geser senter ke tiap mata'); cv = mgCanvas(W, H); cv.style.touchAction = 'none'; b.appendChild(cv);
      const mv = (e) => { const r = cv.getBoundingClientRect(); S.x = clamp(((e.clientX - r.left) * W) / r.width, 6, W - 6); S.y = clamp(((e.clientY - r.top) * H) / r.height, 6, H - 12); };
      cv.addEventListener('pointerdown', (e) => { drag = true; cv.setPointerCapture(e.pointerId); mv(e); }); cv.addEventListener('pointermove', (e) => { if (drag || e.pointerType === 'mouse') mv(e); }); cv.addEventListener('pointerup', () => (drag = false)); cv.addEventListener('pointercancel', () => (drag = false));
      if (S.ans) { const Q = S.soal[S.i]; mgFb(b, S.ans.ok, Q.n, Q.x); mgNextBtn(g, b, S.i + 1 < S.soal.length ? 'Pasien berikutnya' : 'Lihat hasil', next); } else { const o = h('div', 'pcl-mg-opts'); for (const q of PUPIL9) o.appendChild(g.btn(q.n, 'pcl-btn-soft pcl-mg-opt', () => { if (S.liat[0] < 0.6 || S.liat[1] < 0.6) { g.toast('Sinari kedua mata dulu.'); return; } pick(q.n); })); b.appendChild(o); }
      draw();
    },
    tick(dt) { if (S.res || !cv) return; const Q = S.soal[S.i], k = kena(); if (k >= 0) S.liat[k] += dt; for (const i of [0, 1]) { const s = k < 0 ? 0 : Q.af[k], tuju = Q.d[i] - (Q.d[i] - Math.min(2.4, Q.d[i] * 0.75)) * s * Q.ef[i]; S.now[i] += (tuju - S.now[i]) * Math.min(1, dt * (tuju < S.now[i] ? 7 : 3)); } draw(); },
  };
};

/* ======================= OPERAN SBAR ======================= */
const OPER9 = [
  { p: 'Tn. Bakri, 58 tahun, bangsal', i: [['Sesak bertambah sejak pukul 20.00', 0], ['Napas 28 kali per menit, SpO₂ 90%', 0], ['Dirawat karena gagal jantung', 1], ['Alergi sulfa', 1], ['Ronki basah di kedua basal paru', 2], ['Kemungkinan kelebihan cairan', 2], ['Mohon nilai ulang dalam 30 menit', 3], ['Pantau urine tiap jam', 3], ['Warna tirai kamar sudah diganti', 4], ['Keluarga membawa buah', 4]] },
  { p: 'Ny. Lilis, 30 tahun, nifas hari ke-0', i: [['Perdarahan dua pembalut penuh dalam satu jam', 0], ['Nadi 112 kali per menit', 0], ['Persalinan spontan enam jam lalu', 1], ['Plasenta lahir lengkap', 1], ['Uterus teraba lembek', 2], ['Curiga atonia uteri', 2], ['Mohon dokter kebidanan datang sekarang', 3], ['Siapkan golongan darah dan jalur infus kedua', 3], ['Suami bekerja sebagai sopir', 4], ['Bayi memakai topi kuning', 4]] },
  { p: 'An. Deni, 6 tahun, IGD', i: [['Kejang berhenti sepuluh menit lalu', 0], ['Suhu 39,4 °C', 0], ['Pernah kejang demam usia 3 tahun', 1], ['Belum ada obat rutin', 1], ['Sadar penuh, tidak ada kaku kuduk', 2], ['Kesan kejang demam', 2], ['Amati kesadaran dan suhu', 3], ['Hubungi dokter anak bila kejang berulang', 3], ['Sekolahnya libur pekan depan', 4], ['Ibu memakai kacamata', 4]] },
  { p: 'Ny. Murni, 67 tahun, pascaoperasi', i: [['Tekanan darah turun menjadi 92/58 mmHg', 0], ['Balutan tembus darah', 0], ['Operasi hernia tadi siang', 1], ['Minum pengencer darah sebelum operasi', 1], ['Kulit dingin dan lembap', 2], ['Curiga perdarahan pascaoperasi', 2], ['Mohon dokter bedah menilai segera', 3], ['Ulangi hemoglobin', 3], ['Menantu akan datang besok', 4], ['Meminta bantal tambahan', 4]] },
];
MG_MAKERS.operan = (g, opts) => {
  const K = ['Situation', 'Background', 'Assessment', 'Recommendation', 'Tidak dioper'], Q = U9pick(OPER9), S = { L: shuffleArr(Q.i.map((x, k) => ({ t: x[0], j: x[1], k }))), P: {}, sel: null, cek: false, res: null, n: 0 };
  const periksa = () => { S.cek = true; S.n = S.L.filter((x) => S.P[x.k] === x.j).length; S.res = g.mgFinish('operan', S.n / S.L.length, { right: S.n }); if (opts.selesai) opts.selesai(S.n / S.L.length); g.panel && g.panel.refresh(); };
  return {
    build(b) {
      mgHeadRow(b, Q.p, S.cek ? S.n + ' dari ' + S.L.length + ' tepat' : 'Ketuk informasi, lalu ketuk kolomnya');
      if (!S.cek) { const q = h('div', 'k9-chips'); for (const x of S.L) if (S.P[x.k] == null) q.appendChild(g.btn(x.t, 'pcl-btn-soft k9-chip' + (S.sel === x.k ? ' is-sel' : ''), () => { S.sel = S.sel === x.k ? null : x.k; g.panel.refresh(); })); b.appendChild(q); }
      const kol = h('div', 'k9-sbar');
      K.forEach((n, j) => { const c = h('div', 'k9-kol' + (j === 4 ? ' is-x' : '') + (S.sel != null ? ' is-on' : '')); c.appendChild(h('div', 'pcl-strong', n)); for (const x of S.L) if (S.P[x.k] === j) { const e = h('button', 'k9-isi' + (S.cek ? (x.j === j ? ' is-ok' : ' is-no') : ''), x.t); e.type = 'button'; if (S.cek && x.j !== j) e.appendChild(h('span', '', 'Seharusnya ' + K[x.j])); e.onclick = (ev) => { ev.stopPropagation(); if (S.cek) return; delete S.P[x.k]; S.sel = x.k; g.panel.refresh(); }; c.appendChild(e); } c.onclick = () => { if (S.cek || S.sel == null) return; S.P[S.sel] = j; S.sel = null; g.audio.play('click'); g.panel.refresh(); }; kol.appendChild(c); });
      b.appendChild(kol);
      if (S.cek) { b.appendChild(g.mgResultBox(S.res, S.n === S.L.length ? 'Operan lengkap' : 'Operan diterima', [])); b.appendChild(g.mgEndButtons('operan')); } else if (Object.keys(S.P).length === S.L.length) mgNextBtn(g, b, 'Sampaikan operan', periksa);
    },
  };
};
function U9pick(L) { return L[Math.floor(Math.random() * L.length)]; }

/* ======================= OBAT MIRIP NAMA ======================= */
const LASA9 = [
  [['hidrALAZIN', '25 mg'], ['hidrOKSIzin', '25 mg'], ['hidroKLOROTIAZID', '25 mg']], [['doPAmin', '200 mg/5 mL'], ['doBUTamin', '250 mg/5 mL'], ['dOMPERidon', '10 mg']], [['cefTRIAXone', '1 g'], ['cefoTAXIme', '1 g'], ['cefADROxil', '500 mg']],
  [['asam MEFENAmat', '500 mg'], ['asam TRANEKSAmat', '500 mg'], ['asam FOLat', '1 mg']], [['EPInefrin', '1 mg/mL'], ['EFEdrin', '50 mg/mL'], ['NOREpinefrin', '4 mg/4 mL']], [['predniSON', '5 mg'], ['prednisoLON', '5 mg'], ['metilprednisoLON', '4 mg']],
  [['glibenKLAMID', '5 mg'], ['gliKLAZID', '80 mg'], ['gliMEPIRID', '2 mg']], [['CAPTOpril', '25 mg'], ['CARVEdilol', '25 mg'], ['CETIrizin', '10 mg']], [['amLODIPin', '5 mg'], ['amiTRIPTILin', '25 mg'], ['amiNOFILin', '200 mg']],
];
MG_MAKERS.lasa = (g) => {
  const W = 300, H = 150, WR = ['#3d83c5', '#2f9d86', '#d17d34', '#9f63bd', '#c9506a'], S = { i: 0, soal: shuffleArr(LASA9.slice()).slice(0, 5), t: 0, box: [], ans: null, right: 0, res: null, lama: 0 };
  let cv = null, sec = null;
  const susun = () => { const G = S.soal[S.i], T = U9pick(G), A = [T], other = (s) => (/^\d+ mg$/.test(s) ? (parseInt(s) > 10 ? parseInt(s) * 2 : parseInt(s) * 2) + ' mg' : s.replace(/^\d+/, (n) => +n * 2)); A.push([T[0], other(T[1])]); for (const x of G) if (x !== T) A.push(x, [x[0], other(x[1])]); while (A.length < 9) { const z = U9pick(U9pick(LASA9)); if (z[0] !== T[0] && !A.some((q) => q[0] === z[0] && q[1] === z[1])) A.push(z); } S.T = T; const L = shuffleArr(A.slice(0, 9)); S.box = L.map((x, k) => ({ x, k, c: WR[Math.floor(Math.random() * 5)], a: 6 + (k % 3) * 98, b: 8 + Math.floor(k / 3) * 48 })); S.ans = null; S.t = 0; };
  susun();
  const tap = (x, y) => { if (S.ans || S.res) return; const k = S.box.find((q) => x >= q.a && x < q.a + 92 && y >= q.b && y < q.b + 38); if (!k) return; const ok = k.x === S.T; S.ans = { ok, k }; S.lama += S.t; if (ok) S.right++; g.audio.play(ok ? 'hit3' : 'hit1'); g.panel && g.panel.refresh(); };
  const next = () => { if (S.i + 1 >= S.soal.length) S.res = g.mgFinish('lasa', 0.85 * (S.right / S.soal.length) + 0.15 * clamp(1 - S.lama / 75, 0, 1), { right: S.right }); else { S.i++; susun(); } g.panel && g.panel.refresh(); };
  const draw = () => { if (!cv) return; const c = cv.getContext('2d'); mgBg(c, W, H, '#e9d9bf', '#d4bd98'); for (let r = 0; r < 3; r++) pxBox(c, 0, 47 + r * 48, W, 4, '#9b6b41'); for (const q of S.box) { const pil = S.ans && S.ans.k === q, tepat = S.ans && q.x === S.T; pxBox(c, q.a, q.b, 90, 38, '#fbfdff', tepat ? '#138a4b' : pil ? '#c62f3b' : OUTLINE_COL); pxR(c, q.a, q.b, 6, 38, q.c); pxR(c, q.a + 6, q.b + 20, 84, 14, q.c + '33'); c.fillStyle = '#10233a'; c.font = 'bold 9px sans-serif'; c.textBaseline = 'middle'; let f = 9.5; c.font = 'bold ' + f + 'px sans-serif'; while (c.measureText(q.x[0]).width > 78 && f > 6) { f -= 0.5; c.font = 'bold ' + f + 'px sans-serif'; } c.fillText(q.x[0], q.a + 10, q.b + 11); c.font = '9px sans-serif'; c.fillText(q.x[1], q.a + 10, q.b + 27); } };
  return {
    build(b) {
      cv = null; sec = null; if (S.res) { b.appendChild(g.mgResultBox(S.res, S.right === S.soal.length ? 'Tidak ada obat tertukar' : 'Periksa lagi sebelum menyerahkan', [S.right + ' dari ' + S.soal.length + ' kotak tepat', 'Huruf besar di tengah nama membantu membedakan obat yang mirip. Cocokkan nama, kekuatan, dan sediaan. Sebagian kekuatan pada kotak pengecoh dibuat untuk permainan.'])); b.appendChild(g.mgEndButtons('lasa')); return; }
      mgHeadRow(b, 'Etiket ' + (S.i + 1) + ' dari ' + S.soal.length, '0 detik'); sec = b.querySelector('.pcl-mg-head .pcl-muted'); const e = h('div', 'k9-etiket'); e.append(h('b', '', S.T[0].toLowerCase()), h('span', '', S.T[1])); b.appendChild(e); cv = mgCanvas(W, H); cv.width = W * 2; cv.height = H * 2; cv.getContext('2d').scale(2, 2); mgTap(cv, (x, y) => tap(x / 2, y / 2)); b.appendChild(cv);
      if (S.ans) { mgFb(b, S.ans.ok, S.ans.ok ? 'Kotak sesuai etiket' : 'Yang diambil ' + S.ans.k.x.join(' '), S.ans.ok ? '' : 'Etiket meminta ' + S.T.join(' ') + '.'); mgNextBtn(g, b, S.i + 1 < S.soal.length ? 'Etiket berikutnya' : 'Lihat hasil', next); }
      draw();
    },
    tick(dt) { if (S.ans || S.res) return; S.t += dt; if (sec) sec.textContent = Math.floor(S.t) + ' detik'; },
  };
};
