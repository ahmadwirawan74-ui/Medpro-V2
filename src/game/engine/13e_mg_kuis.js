/* ===================================================================
 * 13e — MINI-GAME: KUIS KILAT DIAGNOSIS
 *   5 vinyet pasien dari bank kasus (kasus yang pernah ditangani lebih
 *   sering muncul), 25 detik per soal (mode tenang: tanpa batas waktu),
 *   poin + bonus waktu + bonus beruntun, ulasan dengan tautan MedPro.
 * =================================================================== */

function kuisVignette(c) {
  const idt = patientIdentity(c, Math.random);
  const T = c.ttv || [];
  const vit = T.length ? ['TD ' + T[0], 'N ' + T[1] + '×', 'RR ' + T[2] + '×', 'S ' + String(T[3]).replace('.', ',') + '°C'].concat(T[4] ? ['SpO₂ ' + T[4] + '%'] : []).join(' • ') : '';
  const strip = (s) => String(s || '').replace(/^Kata [^:]{1,30}:\s*/i, '').trim();
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 36);
  const ccN = norm(c.cc);
  const hx = Object.keys(c.hx || {})
    .filter((k) => c.hx[k] && c.hx[k][1] === 1 && !/alergi|obat/.test(k))
    .map((k) => strip(c.hx[k][0]))
    .filter((s) => s.length > 8 && norm(s) !== ccN && !norm(s).startsWith(ccN.slice(0, 24)))
    .slice(0, 2);
  const pfKey = Object.keys(c.pf || {}).find((k) => c.pf[k] && c.pf[k][1] === 1 && k !== 'umum');
  const pf = pfKey ? strip(c.pf[pfKey][0]) : '';
  const nm = /^By\./.test(idt.name) ? 'Bayi ' + idt.name.split(' ').slice(2).join(' ') : /^Mr\. X/.test(idt.name) ? 'Tanpa identitas' : idt.name.split(' ').slice(0, 2).join(' ');
  const who = nm + ', ' + idt.ageText + (c.pt && c.pt.preg ? ', hamil' : '');
  return { who, cc: c.cc, vit, hx, pf };
}

MG_MAKERS.kuis = (g) => {
  const st = g.st;
  const all = PCL_CASES.filter((c) => c.dx && c.dx.length >= 4 && c.cc && !c.dead);
  // utamakan kasus kurasi (vinyet lebih rapi) + kasus yang pernah ditangani pemain
  const seen = shuffleArr(all.filter((c) => st.seen[c.id] != null));
  const cur = shuffleArr(all.filter((c) => !c.gen));
  const gen = shuffleArr(all.filter((c) => c.gen && c.hx && Object.keys(c.hx).length >= 2));
  const pool = [];
  const add = (c) => {
    if (c && pool.length < 5 && !pool.includes(c)) pool.push(c);
  };
  seen.slice(0, 2).forEach(add);
  cur.slice(0, 3).forEach(add);
  gen.slice(0, 2).forEach(add);
  cur.forEach(add);
  gen.forEach(add);
  shuffleArr(pool);
  const N = pool.length;
  const TL = 25;
  const calm = g.root.classList.contains('pcl-calm');
  const S = { i: 0, left: TL, timed: !calm && g.settings.kuisTimer !== false, q: null, ans: null, pts: 0, right: 0, streak: 0, maxStreak: 0, log: [], done: false, res: null };
  let barEl = null;
  let secEl = null;
  const newQ = () => {
    const c = pool[S.i];
    const wrong = shuffleArr(c.dx.slice(1)).slice(0, 3);
    S.q = { c, v: kuisVignette(c), opts: shuffleArr([c.dx[0]].concat(wrong)) };
    S.ans = null;
    S.left = TL;
  };
  newQ();
  const answer = (i) => {
    if (S.ans || S.done) return;
    const pick = i == null ? null : S.q.opts[i];
    const ok = pick === S.q.c.dx[0];
    let gain = 0;
    if (ok) {
      S.right++;
      S.streak++;
      S.maxStreak = Math.max(S.maxStreak, S.streak);
      gain = 100 + (S.timed ? Math.round((S.left / TL) * 50) : 25) + (S.streak >= 2 ? (S.streak - 1) * 10 : 0);
      S.pts += gain;
    } else S.streak = 0;
    S.ans = { ok, pick, gain, timeout: i == null };
    S.log.push({ c: S.q.c, ok, pick });
    g.audio.play(ok ? 'hit3' : 'hit1');
    g.panel && g.panel.refresh();
  };
  const next = () => {
    if (!S.ans) return;
    if (S.i + 1 >= N) {
      S.done = true;
      const D = g.mgData();
      D.kuisBest = Math.max(D.kuisBest || 0, S.pts);
      S.res = g.mgFinish('kuis', S.right / N, { right: S.right, pts: S.pts, streak: S.maxStreak });
    } else {
      S.i++;
      newQ();
    }
    g.panel && g.panel.refresh();
  };
  const mg = {
    build(b) {
      barEl = secEl = null;
      if (S.done) {
        const D = g.mgData();
        b.appendChild(g.mgResultBox(S.res, S.right + '/' + N + ' benar • ' + S.pts + ' poin', ['Beruntun terpanjang: ' + S.maxStreak + ' • Rekor poin: ' + (D.kuisBest || S.pts)]));
        const list = h('div', 'pcl-mg-review');
        for (const L of S.log) {
          const row = h('div', 'pcl-mg-rv');
          row.appendChild(h('span', L.ok ? 'pcl-ok-text' : 'pcl-bad-text', L.ok ? '✓' : '✗'));
          const tx = h('span', 'pcl-small');
          tx.textContent = L.c.cc + ' → ' + L.c.dx[0];
          row.appendChild(tx);
          if (mpHas('disease') && L.c.mp) {
            const a = h('button', 'pcl-linkbtn', 'MedPro ↗');
            a.addEventListener('click', () => mpOpen('disease', L.c.mp));
            row.appendChild(a);
          }
          list.appendChild(row);
        }
        b.appendChild(list);
        b.appendChild(g.mgEndButtons('kuis'));
        return;
      }
      const head = h('div', 'pcl-mg-head pcl-row pcl-between pcl-wrap');
      head.append(h('span', 'pcl-strong', 'Pasien ' + (S.i + 1) + ' dari ' + N), h('span', 'pcl-small pcl-muted', S.pts + ' poin' + (S.streak >= 2 ? ' • 🔥 ' + S.streak + ' beruntun' : '')));
      b.appendChild(head);
      if (S.timed) {
        const tb = h('div', 'pcl-mg-timer');
        barEl = h('div', 'pcl-mg-timer-fill');
        tb.appendChild(barEl);
        secEl = h('span', 'pcl-mg-timer-s', '');
        tb.appendChild(secEl);
        b.appendChild(tb);
      }
      const v = S.q.v;
      const card = h('div', 'pcl-mg-vignette');
      card.appendChild(h('div', 'pcl-strong', '👤 ' + v.who));
      card.appendChild(h('div', 'pcl-mg-cc', '“' + v.cc + '”'));
      if (v.vit) card.appendChild(h('div', 'pcl-small pcl-muted', '🩺 ' + v.vit));
      for (const x of v.hx) card.appendChild(h('div', 'pcl-small', '💬 ' + x));
      if (v.pf) card.appendChild(h('div', 'pcl-small', '🔍 ' + v.pf));
      b.appendChild(card);
      if (!S.ans) {
        b.appendChild(h('div', 'pcl-sub', 'Diagnosis paling mungkin? (tekan 1–4)'));
        const grid = h('div', 'pcl-mg-opts');
        S.q.opts.forEach((d, i) => grid.appendChild(g.btn(i + 1 + '. ' + d, 'pcl-btn-soft pcl-mg-opt', () => answer(i))));
        b.appendChild(grid);
        const opt = h('div', 'pcl-row pcl-center');
        opt.appendChild(
          g.btn(S.timed ? '⏱ Batas waktu: nyala' : '⏱ Batas waktu: mati', 'pcl-btn-ghost pcl-btn-sm', () => {
            S.timed = !S.timed;
            g.settings.kuisTimer = S.timed;
            g.panel && g.panel.refresh();
          })
        );
        b.appendChild(opt);
      } else {
        const c = S.q.c;
        const fb = h('div', 'pcl-mg-fb ' + (S.ans.ok ? 'pcl-mg-fb-ok' : 'pcl-mg-fb-bad'));
        fb.appendChild(h('div', 'pcl-strong', S.ans.ok ? '✓ Tepat! +' + S.ans.gain + ' poin' : S.ans.timeout ? '⏱ Waktu habis.' : '✗ Belum tepat.'));
        fb.appendChild(h('div', 'pcl-small', 'Diagnosis: ' + c.dx[0] + (S.ans.ok || !S.ans.pick ? '' : ' — pilihanmu: ' + S.ans.pick)));
        if (c.edu && c.edu[0]) fb.appendChild(h('div', 'pcl-small pcl-muted', '💡 ' + c.edu[0]));
        const links = h('div', 'pcl-row pcl-wrap');
        if (mpHas('disease') && c.mp) {
          const a = h('button', 'pcl-linkbtn', 'Baca di MedPro ↗');
          a.addEventListener('click', () => mpOpen('disease', c.mp));
          links.appendChild(a);
        }
        if (links.childNodes.length) fb.appendChild(links);
        b.appendChild(fb);
        const row = h('div', 'pcl-row pcl-center');
        row.appendChild(g.btn(S.i + 1 < N ? 'Pasien berikutnya (Spasi)' : 'Lihat hasil (Spasi)', 'pcl-btn-ok', next));
        b.appendChild(row);
      }
      mg.tick(0);
    },
    tick(dt) {
      if (S.done || S.ans || !S.timed) return;
      S.left -= dt;
      if (barEl) {
        const k = clamp(S.left / TL, 0, 1);
        barEl.style.width = (k * 100).toFixed(1) + '%';
        barEl.classList.toggle('pcl-low', k < 0.3);
      }
      if (secEl) {
        const t = Math.max(0, Math.ceil(S.left)) + ' dtk';
        if (secEl.textContent !== t) secEl.textContent = t;
      }
      if (S.left <= 0) answer(null);
    },
    press() {
      if (S.ans) next();
    },
    key(code) {
      const m = /^(?:Digit|Numpad)([1-4])$/.exec(code);
      if (m && !S.ans && !S.done) {
        answer(Number(m[1]) - 1);
        return true;
      }
      return false;
    },
    stop() {},
  };
  return mg;
};
