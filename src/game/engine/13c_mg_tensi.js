/* ===================================================================
 * 13c — MINI-GAME: UKUR TENSI (metode auskultasi Korotkoff)
 *   Pompa manset sambil meraba nadi radial → buka katup ±6 mmHg/detik →
 *   tandai bunyi pertama (sistolik, Korotkoff I) & saat bunyi hilang
 *   (diastolik, Korotkoff V) → klasifikasi JNC 7.
 * =================================================================== */

const BP_CATS = [
  { id: 'normal', name: 'Normal', rule: '<120 dan <80' },
  { id: 'pra', name: 'Prahipertensi', rule: '120–139 atau 80–89' },
  { id: 'ht1', name: 'Hipertensi derajat 1', rule: '140–159 atau 90–99' },
  { id: 'ht2', name: 'Hipertensi derajat 2', rule: '≥160 atau ≥100' },
];
function bpCat(s, d) {
  const cs = s >= 160 ? 3 : s >= 140 ? 2 : s >= 120 ? 1 : 0;
  const cd = d >= 100 ? 3 : d >= 90 ? 2 : d >= 80 ? 1 : 0;
  return BP_CATS[Math.max(cs, cd)].id;
}
function bpPatient() {
  const r = Math.random();
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  let sys;
  let dia;
  if (r < 0.25) {
    sys = ri(102, 118);
    dia = ri(62, 78);
  } else if (r < 0.55) {
    sys = ri(121, 138);
    dia = ri(72, 88);
  } else if (r < 0.8) {
    sys = ri(141, 158);
    dia = ri(84, 98);
  } else {
    sys = ri(161, 186);
    dia = ri(92, 110);
  }
  if (dia > sys - 28) dia = sys - 28;
  const male = Math.random() < 0.5;
  const age = ri(28, 74);
  const name = (male ? (age < 21 ? 'Sdr. ' : 'Tn. ') + choice(NAMES_L) : (age < 25 ? 'Nn. ' : 'Ny. ') + choice(NAMES_P)) + ' (' + age + ' th)';
  const why = choice(['kontrol rutin', 'skrining di posbindu', 'keluhan pusing', 'kontrol hipertensi', 'pemeriksaan kesehatan kerja', 'sakit kepala tengkuk']);
  return { sys, dia, hr: ri(62, 94), name, why };
}

let _gaugeFace = null;
function gaugeFace() {
  if (_gaugeFace) return _gaugeFace;
  const S = 112;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const cx = 56;
  const cy = 56;
  pxDisc(ctx, cx, cy, 53, '#2a2a33');
  pxDisc(ctx, cx, cy, 51, '#8d96a3');
  pxDisc(ctx, cx, cy, 49, '#f6f7f4');
  for (let P = 0; P <= 300; P += 10) {
    const a = ((-150 + P) * Math.PI) / 180;
    const major = P % 20 === 0;
    const r0 = major ? 40 : 44;
    pxLine(ctx, cx + Math.sin(a) * r0, cy - Math.cos(a) * r0, cx + Math.sin(a) * 47, cy - Math.cos(a) * 47, major ? '#2a2230' : '#8d8d99');
    if (P % 40 === 0) {
      drawPixelText(ctx, String(P), cx + Math.sin(a) * 31, cy - Math.cos(a) * 31 - 3, '#2a2230', null, 'center');
    }
  }
  drawPixelText(ctx, 'MMHG', cx, cy + 11, '#5d6470', null, 'center');
  _gaugeFace = c;
  return c;
}

MG_MAKERS.tensi = (g) => {
  const pt = bpPatient();
  const S = { phase: 'pump', P: 0, Pmax: 0, beatT: 0.4, flash: 0, sound: 0, sysMark: null, diaMark: null, lastBeatP: null, lastBeatAt: -9, t: 0, heard: 0, pumping: false, showNum: g.settings.tensiNum !== false, cls: null, res: null, missed: false, fast: false, warn: '' };
  let cv = null;
  let stEl = null;
  let pulseEl = null;
  let soundEl = null;
  let warnEl = null;
  const W = 240;
  const H = 132;

  const beat = () => {
    const palp = S.P < pt.sys;
    const aud = S.phase === 'deflate' && S.P < pt.sys && S.P > pt.dia;
    S.pulse = palp ? 0.25 : 0;
    if (aud) {
      const span = pt.sys - pt.dia;
      const k = (pt.sys - S.P) / span;
      const vol = k > 0.85 ? 0.45 : 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, k * 1.15));
      const muffled = k > 0.85;
      g.audio.tone(muffled ? 48 : 62, 0.08, { type: 'sine', vol: 0.22 * vol });
      g.audio.noise(0.035, { freq: muffled ? 260 : k < 0.12 ? 1500 : 700, vol: 0.05 * vol });
      S.lastBeatP = S.P;
      S.lastBeatAt = S.t;
      S.heard++;
      S.flash = 0.2;
      S.sound = 0.5;
    }
  };

  const mark = () => {
    if (S.phase !== 'deflate') return;
    const recent = S.t - S.lastBeatAt < 60 / pt.hr + 0.35;
    if (S.sysMark == null) {
      S.sysMark = recent && S.lastBeatP != null ? S.lastBeatP : S.P;
      S.warn = S.heard ? '' : 'Ditandai sebelum ada bunyi — angka sistolik kemungkinan terlalu tinggi.';
      S.heardAtSys = S.heard;
      g.audio.play('diag');
    } else if (S.diaMark == null) {
      S.diaMark = S.lastBeatP != null && S.heard > S.heardAtSys ? S.lastBeatP : S.P;
      S.warn = S.P > pt.dia + 6 && recent ? 'Bunyi masih terdengar saat kamu menandai diastolik — tunggu sampai benar-benar hilang.' : '';
      S.fast = true;
      g.audio.play('diagDone');
    }
    g.panel && g.panel.refresh();
  };

  const toClassify = () => {
    S.phase = 'classify';
    S.pumping = false;
    g.panel && g.panel.refresh();
  };

  const finish = (catId) => {
    const even = (v) => (v == null ? null : Math.round(v / 2) * 2);
    const rs = even(S.sysMark);
    const rd = even(S.diaMark);
    const es = rs == null ? 99 : Math.abs(rs - pt.sys);
    const ed = rd == null ? 99 : Math.abs(rd - pt.dia);
    const pts = (e) => (e <= 4 ? 1 : e <= 8 ? 0.7 : e <= 14 ? 0.35 : 0);
    const over = S.Pmax - pt.sys;
    const tech = over < 0 ? 0 : over >= 12 && over <= 48 ? 1 : 0.5;
    const target = rs != null && rd != null ? bpCat(rs, rd) : bpCat(pt.sys, pt.dia);
    const clsOk = catId === target;
    const score = 0.35 * pts(es) + 0.35 * pts(ed) + 0.1 * tech + 0.2 * (clsOk ? 1 : 0);
    S.cls = catId;
    S.res = g.mgFinish('tensi', score, { es, ed, perfect: es <= 4 && ed <= 4 });
    S.out = { rs, rd, es, ed, tech, over, target, clsOk };
    S.phase = 'result';
    g.panel && g.panel.refresh();
  };

  const draw = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#e9eef0';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#dfe5e8';
    for (let y = 4; y < H; y += 8) ctx.fillRect(0, y, W, 1);
    // meja
    ctx.fillStyle = '#c9b48a';
    ctx.fillRect(118, 86, 122, 46);
    ctx.fillStyle = '#b39c72';
    ctx.fillRect(118, 86, 122, 2);
    // lengan pasien
    const skin = '#e8ad84';
    const skinD = '#c98d62';
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(120, 55, 120, 24);
    ctx.fillStyle = skin;
    ctx.fillRect(121, 56, 119, 22);
    ctx.fillStyle = skinD;
    ctx.fillRect(121, 74, 119, 4);
    ctx.fillStyle = '#d99c74';
    ctx.fillRect(194, 60, 10, 9);
    // manset
    const inflate = Math.min(1, S.P / 220);
    const cuffH = 28 + Math.round(inflate * 4);
    const cy0 = 67 - cuffH / 2;
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(132, cy0 - 1, 52, cuffH + 2);
    ctx.fillStyle = '#3a5ab0';
    ctx.fillRect(133, cy0, 50, cuffH);
    ctx.fillStyle = '#4f6fd0';
    ctx.fillRect(133, cy0, 50, 3);
    ctx.fillStyle = '#2e4a94';
    ctx.fillRect(133, cy0 + cuffH - 3, 50, 3);
    ctx.fillStyle = '#c9d3ea';
    ctx.fillRect(160, cy0 + 4, 14, cuffH - 8);
    // selang ke manometer & bola pompa
    pxLine(ctx, 140, cy0, 126, 30, '#3a3a44');
    pxLine(ctx, 126, 30, 112, 36, '#3a3a44');
    pxLine(ctx, 150, cy0 + cuffH, 150, 106, '#3a3a44');
    const sq = S.pumping ? 1 : 0;
    ctx.fillStyle = OUTLINE_COL;
    ctx.fillRect(140 + sq, 104, 22 - sq * 2, 16);
    ctx.fillStyle = '#2a2a33';
    ctx.fillRect(141 + sq, 105, 20 - sq * 2, 14);
    ctx.fillStyle = '#4a4a56';
    ctx.fillRect(143 + sq, 107, 6, 3);
    ctx.fillStyle = S.phase === 'deflate' ? '#ffd84d' : '#9aa3ae';
    ctx.fillRect(147, 100, 6, 4);
    // stetoskop di fossa kubiti
    pxLine(ctx, 199, 0, 199, 58, '#55606e');
    pxLine(ctx, 201, 0, 201, 58, '#55606e');
    pxDisc(ctx, 200, 64, 6, OUTLINE_COL);
    pxDisc(ctx, 200, 64, 5, '#c7d0da');
    pxDisc(ctx, 200, 64, 3, S.flash > 0 ? '#ffffff' : '#e8eef4');
    if (S.sound > 0) {
      const k = 1 - S.sound / 0.5;
      ctx.fillStyle = 'rgba(255,255,255,' + (S.sound * 1.6).toFixed(2) + ')';
      for (const r of [9, 13]) {
        const rr = Math.round(r + k * 4);
        for (let a = -0.9; a <= 0.9; a += 0.18) ctx.fillRect(Math.round(200 + Math.cos(a - Math.PI / 2) * rr), Math.round(64 + Math.sin(a - Math.PI / 2) * rr), 1, 1);
      }
    }
    // nadi radial di pergelangan
    ctx.fillStyle = S.pulse > 0 ? '#e5484d' : '#b07a5c';
    ctx.fillRect(224, 63, 4, 4);
    if (S.pulse > 0) {
      ctx.fillStyle = 'rgba(229,72,77,0.35)';
      ctx.fillRect(222, 61, 8, 8);
    }
    drawPixelText(ctx, 'NADI', 224, 81, '#8a5a40', null, 'center');
    // manometer
    ctx.drawImage(gaugeFace(), 6, 10);
    const cx = 62;
    const cy = 66;
    const a = ((-150 + clamp(S.P, 0, 300)) * Math.PI) / 180;
    pxLine(ctx, cx - Math.sin(a) * 7, cy + Math.cos(a) * 7, cx + Math.sin(a) * 44, cy - Math.cos(a) * 44, '#e5484d');
    pxLine(ctx, cx - Math.sin(a) * 6 + 1, cy + Math.cos(a) * 6, cx + Math.sin(a) * 40 + 1, cy - Math.cos(a) * 40, 'rgba(229,72,77,0.55)');
    pxDisc(ctx, cx, cy, 3, '#2a2230');
    if (S.showNum) {
      ctx.fillStyle = '#2a2230';
      ctx.fillRect(cx - 10, cy + 19, 20, 9);
      drawPixelText(ctx, String(Math.round(S.P)), cx, cy + 21, '#8fffb0', null, 'center');
    }
    // tanda sistolik/diastolik di skala
    const tick = (P, col) => {
      const b = ((-150 + P) * Math.PI) / 180;
      pxLine(ctx, cx + Math.sin(b) * 48, cy - Math.cos(b) * 48, cx + Math.sin(b) * 53, cy - Math.cos(b) * 53, col);
    };
    if (S.sysMark != null) tick(S.sysMark, '#e5484d');
    if (S.diaMark != null) tick(S.diaMark, '#2f6bb6');
    if (S.phase === 'result') {
      tick(pt.sys, '#5fcf62');
      tick(pt.dia, '#5fcf62');
    }
  };

  const status = () => {
    if (stEl) {
      const t = S.showNum ? 'Manset: ' + Math.round(S.P) + ' mmHg' : 'Manset: baca jarum';
      if (stEl.textContent !== t) stEl.textContent = t;
    }
    if (pulseEl) {
      const t = S.P < pt.sys ? '● Nadi radial teraba' : '○ Nadi radial hilang';
      if (pulseEl.textContent !== t) {
        pulseEl.textContent = t;
        pulseEl.className = 'pcl-chipx ' + (S.P < pt.sys ? 'pcl-chipx-coin' : 'pcl-chipx-dim');
      }
    }
    if (soundEl) {
      const on = S.phase === 'deflate' && S.t - S.lastBeatAt < 60 / pt.hr + 0.2 && S.heard > 0;
      const t = S.phase !== 'deflate' ? '🎧 Stetoskop siap' : on ? '🔊 Bunyi Korotkoff terdengar' : '🔇 Hening';
      if (soundEl.textContent !== t) {
        soundEl.textContent = t;
        soundEl.className = 'pcl-chipx ' + (on ? 'pcl-chipx-best' : 'pcl-chipx-dim');
      }
    }
  };

  const mg = {
    build(b) {
      cv = null;
      stEl = pulseEl = soundEl = warnEl = null;
      const head = h('div', 'pcl-mg-head pcl-row pcl-between pcl-wrap');
      head.append(h('span', 'pcl-strong', '👤 ' + pt.name), h('span', 'pcl-small pcl-muted', 'Alasan: ' + pt.why));
      b.appendChild(head);
      if (S.phase === 'result') {
        const O = S.out;
        const read = O.rs != null && O.rd != null ? O.rs + '/' + O.rd : (O.rs != null ? O.rs : '—') + '/' + (O.rd != null ? O.rd : '—');
        const lines = [
          'Terbaca ' + read + ' mmHg • sebenarnya ' + pt.sys + '/' + pt.dia + ' mmHg',
          'Sistolik: ' + (O.rs == null ? 'tidak ditandai' : O.es <= 4 ? 'tepat ✓' : 'meleset ' + O.es + ' mmHg') + ' • Diastolik: ' + (O.rd == null ? 'tidak ditandai' : O.ed <= 4 ? 'tepat ✓' : 'meleset ' + O.ed + ' mmHg'),
          O.over < 0
            ? '⚠ Manset hanya dipompa sampai ' + Math.round(S.Pmax) + ' mmHg (di bawah sistolik) — sistolik terlewat. Pompa sampai nadi radial hilang, lalu tambah 20–30 mmHg.'
            : O.tech === 1
              ? 'Teknik pompa tepat: ' + Math.round(O.over) + ' mmHg di atas sistolik ✓'
              : 'Pompa ' + Math.round(O.over) + ' mmHg di atas sistolik — ' + (O.over < 12 ? 'terlalu mepet.' : 'terlalu tinggi (tidak nyaman bagi pasien).') + ' Idealnya 20–30 mmHg di atas hilangnya nadi radial.',
          'Klasifikasi JNC 7: ' + BP_CATS.find((c) => c.id === O.target).name + (O.clsOk ? ' ✓' : ' (pilihanmu: ' + BP_CATS.find((c) => c.id === S.cls).name + ')'),
        ];
        cv = mgCanvas(W, H);
        b.appendChild(cv);
        draw();
        b.appendChild(g.mgResultBox(S.res, S.res.stars >= 3 ? 'Pengukuran rapi!' : S.res.stars >= 2 ? 'Bagus!' : 'Ayo latihan lagi', lines));
        const tip = h('div', 'pcl-note pcl-small');
        tip.textContent = 'Ingat: manset selebar ±40% lingkar lengan, lengan setinggi jantung, pasien duduk tenang 5 menit. Sistolik = bunyi pertama (Korotkoff I), diastolik = bunyi menghilang (Korotkoff V). Ukur 2× berselang 1–2 menit.';
        b.appendChild(tip);
        b.appendChild(g.mgEndButtons('tensi'));
        return;
      }
      cv = mgCanvas(W, H);
      b.appendChild(cv);
      const chips = h('div', 'pcl-row pcl-wrap pcl-mg-chips');
      stEl = h('span', 'pcl-chipx', '');
      pulseEl = h('span', 'pcl-chipx', '');
      soundEl = h('span', 'pcl-chipx', '');
      chips.append(stEl, pulseEl, soundEl);
      b.appendChild(chips);
      if (S.phase === 'classify') {
        const even = (v) => (v == null ? '—' : Math.round(v / 2) * 2);
        b.appendChild(h('p', 'pcl-p', 'Hasil pengukuranmu: ' + even(S.sysMark) + '/' + even(S.diaMark) + ' mmHg. Termasuk kategori apa (JNC 7)?'));
        const grid = h('div', 'pcl-mg-opts');
        BP_CATS.forEach((c, i) => {
          const bt = g.btn(i + 1 + '. ' + c.name, 'pcl-btn-soft pcl-mg-opt', () => finish(c.id));
          bt.appendChild(h('span', 'pcl-xsmall pcl-muted', ' ' + c.rule));
          grid.appendChild(bt);
        });
        b.appendChild(grid);
      } else {
        const ins =
          S.phase === 'pump'
            ? 'Tahan/ketuk POMPA sambil memperhatikan nadi radial. Saat nadi hilang, tambah 20–30 mmHg lagi, lalu buka katup.'
            : S.sysMark == null
              ? 'Katup terbuka (±6 mmHg/detik). Tekan SISTOLIK (Spasi) saat bunyi pertama terdengar.'
              : S.diaMark == null
                ? 'Sistolik tercatat. Tekan DIASTOLIK (Spasi) saat bunyi benar-benar menghilang.'
                : 'Selesai — manset dikempiskan…';
        b.appendChild(h('p', 'pcl-p pcl-small', ins));
        warnEl = h('div', 'pcl-small pcl-bad-text', S.warn || '');
        b.appendChild(warnEl);
        const row = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-ctrl');
        if (S.phase === 'pump') {
          const pump = h('button', 'pcl-btn pcl-btn-ok pcl-btn-big pcl-mg-pump', '💪 POMPA (tahan)');
          const on = (e) => {
            e.preventDefault();
            S.pumping = true;
            S.P = Math.min(300, S.P + 6);
            g.audio.noise(0.07, { freq: 900, vol: 0.05, filter: 'bandpass' });
          };
          const off = () => (S.pumping = false);
          pump.addEventListener('pointerdown', on);
          pump.addEventListener('pointerup', off);
          pump.addEventListener('pointerleave', off);
          pump.addEventListener('pointercancel', off);
          row.appendChild(pump);
          const open = g.btn('Buka katup perlahan', 'pcl-btn-soft', () => {
            if (S.P < 50) {
              g.toast('Pompa manset dulu sampai nadi radial hilang.');
              return;
            }
            S.phase = 'deflate';
            S.pumping = false;
            S.missed = S.Pmax < pt.sys;
            g.panel && g.panel.refresh();
          });
          row.appendChild(open);
        } else if (S.phase === 'deflate') {
          row.appendChild(g.btn(S.sysMark == null ? '🔴 SISTOLIK (Spasi)' : '✓ Sistolik ' + Math.round(S.sysMark / 2) * 2, S.sysMark == null ? 'pcl-btn-ok pcl-btn-big' : 'pcl-btn-ghost', () => S.sysMark == null && mark()));
          row.appendChild(g.btn(S.diaMark == null ? '🔵 DIASTOLIK (Spasi)' : '✓ Diastolik ' + Math.round(S.diaMark / 2) * 2, S.sysMark != null && S.diaMark == null ? 'pcl-btn-ok pcl-btn-big' : 'pcl-btn-ghost', () => S.sysMark != null && S.diaMark == null && mark()));
        }
        b.appendChild(row);
        const opt = h('div', 'pcl-row pcl-center');
        opt.appendChild(
          g.btn(S.showNum ? 'Angka manometer: tampil' : 'Angka manometer: sembunyi (mode ahli)', 'pcl-btn-ghost pcl-btn-sm', () => {
            S.showNum = !S.showNum;
            g.settings.tensiNum = S.showNum;
            g.panel && g.panel.refresh();
          })
        );
        b.appendChild(opt);
      }
      draw();
      status();
    },
    tick(dt) {
      S.t += dt;
      if (S.flash > 0) S.flash -= dt;
      if (S.sound > 0) S.sound -= dt;
      if (S.pulse > 0) S.pulse -= dt;
      if (S.phase === 'pump') {
        if (S.pumping) S.P = Math.min(300, S.P + 75 * dt);
        S.Pmax = Math.max(S.Pmax, S.P);
      } else if (S.phase === 'deflate') {
        S.P = Math.max(0, S.P - (S.fast ? 45 : 6) * dt);
        if (S.P <= 0 || (S.P < 20 && !S.fast)) {
          toClassify();
          return;
        }
      }
      S.beatT -= dt;
      if (S.beatT <= 0) {
        S.beatT += 60 / pt.hr;
        beat();
      }
      draw();
      status();
    },
    press() {
      if (S.phase === 'pump') {
        S.P = Math.min(300, S.P + 12);
        S.Pmax = Math.max(S.Pmax, S.P);
        g.audio.noise(0.07, { freq: 900, vol: 0.05, filter: 'bandpass' });
      } else if (S.phase === 'deflate') mark();
    },
    key(code) {
      const m = /^(?:Digit|Numpad)([1-4])$/.exec(code);
      if (m && S.phase === 'classify') {
        finish(BP_CATS[Number(m[1]) - 1].id);
        return true;
      }
      if (code === 'KeyO' && S.phase === 'pump' && S.P >= 50) {
        S.phase = 'deflate';
        S.missed = S.Pmax < pt.sys;
        g.panel && g.panel.refresh();
        return true;
      }
      return false;
    },
    stop() {
      S.pumping = false;
    },
  };
  return mg;
};
