
/* ===================================================================
 * 10b — REKAM MEDIS ELEKTRONIK (EMR), PENILAIAN KASUS, PEMBAHASAN,
 *       VISITE RAWAT INAP, BUKU KASUS, PAPAN TUGAS, FASILITAS, MEDPRO
 * =================================================================== */

function vitalChip(label, val, bad) {
  const c = h('div', 'pcl-vital' + (bad ? ' pcl-vital-bad' : ''));
  c.append(h('div', 'pcl-vital-lbl', label), h('div', 'pcl-vital-val', val));
  return c;
}
function fmtTemp(t) {
  return String(t).replace('.', ',') + '°C';
}
function shuffleSeeded(arr, seed) {
  const r = mulberry32(seed);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}
/* ---------- 5.0: tampilan rekam medis bertahap ---------- */
const EMR_STEPS = {
  survey: { t: 'Survei primer', s: 'ABCDE & triase', e: '🚨' },
  hx: { t: 'Anamnesis', s: 'Tanya jawab dengan pasien', e: '💬' },
  pf: { t: 'Pemeriksaan', s: 'Pemeriksaan fisik', e: '🩺' },
  tests: { t: 'Penunjang', s: 'Laboratorium & radiologi', e: '🧪' },
  dx: { t: 'Diagnosis', s: 'Diagnosis kerja (ICD-10)', e: '🧠' },
  tx: { t: 'Resep', s: 'Obat & tindakan', e: '💊' },
  dispo: { t: 'Disposisi', s: 'Pulang, rawat inap, atau rujuk', e: '🚪' },
};
/** Label ringkas pertanyaan anamnesis: [label, ikon, kelompok]. */
const HX_UI = {
  onset: ['Sejak kapan?', '🕐', 'rps'],
  karakter: ['Seperti apa keluhannya?', '📍', 'rps'],
  pencetus: ['Pencetus & pemberat?', '⚡', 'rps'],
  demam: ['Demam?', '🌡️', 'ros'],
  napas: ['Batuk, pilek, sesak?', '🫁', 'ros'],
  cerna: ['Mual, muntah, BAB?', '🤢', 'ros'],
  kemih: ['Buang air kecil?', '🚻', 'ros'],
  neuro: ['Pusing, kejang, lemah?', '🧠', 'ros'],
  mata: ['Penglihatan & mata?', '👁️', 'ros'],
  tht: ['Telinga, hidung, tenggorok?', '👂', 'ros'],
  kulit: ['Ruam, gatal, luka?', '🩹', 'ros'],
  psikis: ['Mood, tidur, perilaku?', '💭', 'ros'],
  rpd: ['Penyakit dahulu?', '📋', 'rw'],
  obat: ['Obat yang diminum?', '💊', 'rw'],
  alergi: ['Alergi?', '⚠️', 'rw'],
  keluarga: ['Keluarga & sekitar?', '👨‍👩‍👧', 'rw'],
  sosial: ['Pekerjaan & kebiasaan?', '🏠', 'rw'],
  obgyn: ['Haid & kehamilan?', '🌸', 'rw'],
};
const HX_GROUPS = [['rps', 'Riwayat keluhan sekarang'], ['ros', 'Gejala penyerta'], ['rw', 'Riwayat & kebiasaan']];
/** Modul PF → bagian tubuh, alat, dan cara periksa. */
const PF_UI = {
  umum: { r: 'tubuh', tool: '👀', act: 'Inspeksi keadaan umum & kesadaran' },
  kulit: { r: 'tubuh', tool: '🔍', act: 'Inspeksi & palpasi kulit' },
  anak: { r: 'tubuh', tool: '📏', act: 'Timbang, ukur & nilai perkembangan' },
  mata: { r: 'kepala', tool: '🔦', act: 'Senter, visus & inspeksi mata' },
  tht: { r: 'kepala', tool: '🔦', act: 'Otoskop, spatel & palpasi KGB' },
  gcs: { r: 'kepala', tool: '🔦', act: 'Nilai GCS & refleks pupil' },
  mental: { r: 'kepala', tool: '💬', act: 'Wawancara status mental' },
  endokrin: { r: 'leher', tool: '✋', act: 'Palpasi tiroid & tanda metabolik' },
  respirasi: { r: 'dada', tool: '🩺', act: 'Inspeksi, perkusi & auskultasi paru' },
  kardio: { r: 'dada', tool: '🩺', act: 'Palpasi iktus & auskultasi jantung' },
  abdomen: { r: 'perut', tool: '✋', act: 'Auskultasi, perkusi & palpasi abdomen' },
  genital: { r: 'panggul', tool: '🧤', act: 'Inspeksi genitalia & colok dubur' },
  obstetri: { r: 'panggul', tool: '🤰', act: 'Leopold, TFU & DJJ' },
  muskulo: { r: 'gerak', tool: '✋', act: 'Inspeksi, palpasi & gerak sendi' },
  neuro: { r: 'gerak', tool: '🔨', act: 'Motorik, sensorik & refleks' },
};
/** Bagian tubuh di panggung PF: titik pada sprite (pt dewasa, ptc anak) & slot pin. */
const PF_REGIONS = {
  kepala: { t: 'Kepala', side: 'l', slot: 0, pt: [9, 7], ptc: [9, 11] },
  leher: { t: 'Leher', side: 'r', slot: 0, pt: [9, 12.5], ptc: [9, 16.5] },
  dada: { t: 'Dada', side: 'l', slot: 1, pt: [8, 15.5], ptc: [8, 18.5] },
  perut: { t: 'Perut', side: 'r', slot: 1, pt: [9, 18.5], ptc: [9, 20.5] },
  panggul: { t: 'Panggul', side: 'l', slot: 2, pt: [9, 20.5], ptc: [9, 22.3] },
  gerak: { t: 'Ekstremitas', side: 'r', slot: 2, pt: [12, 23], ptc: [12, 24] },
};

function flatIds(list) {
  const out = [];
  for (const x of list || []) {
    if (Array.isArray(x)) out.push(...x);
    else out.push(x);
  }
  return out;
}

Object.assign(PixelClinicGame.prototype, {
  caseOf(pt) {
    return PCL_CASE_BY_ID[pt.caseId];
  },
  /** Gabungan aturan terapi sesuai tingkat fasilitas. */
  caseRules(c, key) {
    const base = c[key] || { need: [], ok: [], bad: {} };
    const out = { need: (base.need || []).slice(), ok: (base.ok || []).slice(), bad: Object.assign({}, base.bad || {}) };
    const bt = base.byTier && base.byTier[this.st.fac.tier];
    if (bt) {
      if (bt.need) out.need = bt.need.slice();
      if (bt.ok) out.ok = out.ok.concat(bt.ok);
      if (bt.bad) Object.assign(out.bad, bt.bad);
    }
    return out;
  },
  testAvail(tid) {
    const T = MED_TESTS[tid];
    const f = this.st.fac;
    if (T.need === 'rujukan') return { ok: false, why: 'Hanya di RS rujukan' };
    if (T.need === 'lab' && !f.lab) return { ok: false, why: 'Butuh ruang Laboratorium' };
    if (T.need === 'rad' && !f.rad) return { ok: false, why: 'Butuh ruang Radiologi' };
    if (T.need === 'usg' && !f.usg) return { ok: false, why: f.tier >= 2 ? 'Butuh Mesin USG' : 'Tersedia di Rumah Sakit' };
    if (T.need === 'ct' && !f.ct) return { ok: false, why: f.tier >= 2 ? 'Butuh CT Scan' : 'Tersedia di Rumah Sakit' };
    if (T.tier > f.tier) return { ok: false, why: 'Tersedia di ' + FAC_TIERS[T.tier].name };
    return { ok: true, why: '' };
  },
  wardFull() {
    return !this.freeSpots('inap', 'W').length;
  },
  correctDispo(c) {
    const f = this.st.fac;
    let main = typeof c.dispo === 'string' ? c.dispo : c.dispo[f.tier] != null ? c.dispo[f.tier] : 'rujuk';
    const alt = Array.isArray(c.dispoOk) ? c.dispoOk : c.dispoOk && c.dispoOk[f.tier] ? c.dispoOk[f.tier] : [];
    const ok = new Set([main].concat(alt));
    let note = '';
    if (main === 'inap' && (!f.inap || this.wardFull())) {
      main = 'rujuk';
      ok.add('rujuk');
      note = f.inap ? ' (bangsal penuh → rujuk)' : ' (belum ada Rawat Inap → rujuk)';
    }
    return { main, ok, note };
  },

  /* ====================== BUKA REKAM MEDIS ====================== */
  openEMR(pt) {
    const c = this.caseOf(pt);
    if (!c || pt.state !== 'inRoom') return;
    if (!pt.emr.opened) {
      const cost = c.unit === 'igd' ? EN_COST.igd : EN_COST.exam;
      if (!this.useEnergy(cost)) return;
      pt.emr.opened = true;
      pt.emr.tab = c.unit === 'igd' ? 'survey' : 'hx';
      if (this.settings.hints) pt.emr.hint = true;
      this.audio.play('paper');
    }
    this.openPanel(
      'emr', 'Rekam Medis — ' + (c.unit === 'igd' ? 'IGD' : 'Poliklinik Umum'), 'clip',
      (b, pnl) => this.buildEMR(b, pnl, pt, c),
      { wide: true, cls: 'pcl-emr' }
    );
  },

  emrTime(pt, min) {
    if (!pt.drill) this.st.time += min;
    pt.emr.mins += min;
  },

  /* ====================== REKAM MEDIS 5.0 — alur bertahap & interaktif ====================== */
  /** Langkah rekam medis sesuai unit (IGD diawali survei primer). */
  emrSteps(c) {
    return (c.unit === 'igd' ? ['survey'] : []).concat(['hx', 'pf', 'tests', 'dx', 'tx', 'dispo']);
  },
  emrStepState(pt, c, k) {
    const E = pt.emr;
    const n = (o) => Object.keys(o).filter((x) => o[x]).length;
    switch (k) {
      case 'survey':
        return { done: n(E.abc) === 5 && !!E.triase, count: n(E.abc) };
      case 'hx':
        return { done: n(E.hx) > 0, count: n(E.hx) };
      case 'pf':
        return { done: n(E.pf) > 0, count: n(E.pf) };
      case 'tests':
        return { done: Object.keys(E.tests).length > 0 || !!(E.visited && E.visited.tests && E.tab !== 'tests'), count: Object.keys(E.tests).length };
      case 'dx':
        return { done: !!E.dx, count: 0 };
      case 'tx':
        return { done: E.rx.length + E.tx.length > 0 || !!(E.visited && E.visited.tx && E.tab !== 'tx'), count: E.rx.length + E.tx.length };
      case 'dispo':
        return { done: !!E.dispo && (E.dispo !== 'rujuk' || !!E.spes), count: 0 };
    }
    return { done: false, count: 0 };
  },
  /** Hal yang masih kurang sebelum kasus bisa diselesaikan. */
  emrMissing(pt, c) {
    const E = pt.emr;
    const m = [];
    if (c.unit === 'igd' && !E.triase) m.push('triase');
    if (!E.dx) m.push('diagnosis');
    if (!E.dispo) m.push('disposisi');
    else if (E.dispo === 'rujuk' && !E.spes) m.push('spesialis tujuan rujukan');
    return m;
  },

  buildEMR(b, pnl, pt, c) {
    const E = pt.emr;
    this.track61(pt,c,pnl);
    if (['talk','body'].includes(pnl.tool61)) {
      E.tab = pnl.tool61 === 'talk' ? 'hx' : 'pf';
      pnl.tool61 = null;
    }
    if(pnl.tool61) return this.tools61(b,pnl,pt,c);
    const igd = c.unit === 'igd';
    const steps = this.emrSteps(c);
    if (!E.tab || !steps.includes(E.tab)) E.tab = steps[0];
    E.visited = E.visited || {};
    E.visited[E.tab] = true;
    const go = (k) => {
      if (E.tab === k) return;
      E.tab = k;
      E._pfRegion = null;
      this.audio.play('click');
      pnl.refresh();
    };
    pnl.emrNav = (d) => {
      const i = steps.indexOf(E.tab) + d;
      if (i >= 0 && i < steps.length) go(steps[i]);
    };
    const wrap = h('div', 'pcl-ex' + (igd ? ' pcl-ex-igd' : '') + (E.notesOpen ? ' pcl-notes-open' : '') + (E.tab !== 'hx' && E.tab !== 'survey' ? ' pcl-compact' : ''));
    wrap.appendChild(this.emrHeader(pt, c, pnl));

    /* --- penunjuk langkah --- */
    const nav = h('div', 'pcl-ex-steps');
    steps.forEach((k, i) => {
      const S = EMR_STEPS[k];
      const st = this.emrStepState(pt, c, k);
      const cur = E.tab === k;
      const bt = h('button', 'pcl-ex-step' + (cur ? ' pcl-cur' : '') + (st.done ? ' pcl-done' : ''));
      bt.type = 'button';
      bt.title = S.s;
      bt.append(h('span', 'pcl-ex-stepn', st.done && !cur ? '✓' : String(i + 1)), h('span', 'pcl-ex-stepe', S.e), h('span', 'pcl-ex-stept', k === 'hx' && (pt.child || c.dead) ? 'Alloanamnesis' : S.t));
      if (st.count) bt.appendChild(h('span', 'pcl-ex-stepc', String(st.count)));
      bt.addEventListener('click', () => go(k));
      nav.appendChild(bt);
    });
    wrap.appendChild(nav);
    this.bar61(wrap,pnl,pt,c);
    const centerStep = () => {
      const cur = nav.querySelector('.pcl-cur');
      if (cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2);
    };

    /* --- isi langkah + catatan klinis --- */
    const main = h('div', 'pcl-ex-main');
    const pane = h('div', 'pcl-ex-pane pcl-scroll' + (E.tab === 'hx' ? ' pcl-ex-pane-fixed' : ''));
    const body = h('div', 'pcl-ex-body pcl-ex-st-' + E.tab);
    pane.appendChild(body);
    main.appendChild(pane);
    main.appendChild(this.emrNotes(pt, c, pnl));
    wrap.appendChild(main);

    /* --- kaki: sebelumnya / status / lanjut atau selesai --- */
    const idx = steps.indexOf(E.tab);
    const foot = h('div', 'pcl-ex-foot');
    const prev = this.btn('Sebelumnya', 'pcl-btn-ghost', () => pnl.emrNav(-1));
    prev.prepend(h('span', 'pcl-ex-arrow', '‹'));
    prev.setAttribute('aria-label', 'Sebelumnya');
    if (idx <= 0) prev.style.visibility = 'hidden';
    foot.appendChild(prev);
    const missing = this.emrMissing(pt, c);
    const stat = h('div', 'pcl-ex-status' + (missing.length ? '' : ' pcl-ready'), missing.length ? 'Belum: ' + missing.join(', ') : '✓ Siap diselesaikan');
    foot.appendChild(stat);
    if (idx < steps.length - 1) {
      const nk = steps[idx + 1];
      const nx = this.btn('Lanjut: ' + (nk === 'hx' && (pt.child || c.dead) ? 'Alloanamnesis' : EMR_STEPS[nk].t), 'pcl-btn-primary', () => pnl.emrNav(1));
      nx.appendChild(h('span', 'pcl-ex-arrow', '›'));
      foot.appendChild(nx);
      if (!missing.length) {
        const fin0 = this.btn('Selesaikan', 'pcl-btn-ok', () => this.emrTryFinish(pt, c), 'check');
        fin0.classList.add('pcl-ex-finmini');
        foot.appendChild(fin0);
      }
    } else {
      const fin = this.btn('Selesaikan kasus', 'pcl-btn-ok' + (missing.length ? ' pcl-dis' : ' pcl-glow'), () => this.emrTryFinish(pt, c), 'check');
      foot.appendChild(fin);
    }
    wrap.appendChild(foot);
    b.appendChild(wrap);

    const rebuild = () => pnl.refresh();
    E._post = null;
    if (E.tab === 'survey') this.emrSurvey(body, pt, c, rebuild);
    else if (E.tab === 'hx') this.emrHx(body, pt, c, rebuild);
    else if (E.tab === 'pf') this.emrPf(body, pt, c, rebuild);
    else if (E.tab === 'tests') this.emrTests(body, pt, c, rebuild);
    else if (E.tab === 'dx') this.emrDx(body, pt, c, rebuild);
    else if (E.tab === 'tx') this.emrTx(body, pt, c, rebuild);
    else if (E.tab === 'dispo') this.emrDispo(body, pt, c, rebuild);

    // posisi gulir per langkah dipertahankan saat jendela diperbarui
    E._scroll = E._scroll || {};
    const tab = E.tab;
    pane.scrollTop = E._scroll[tab] || 0;
    centerStep();
    pane.addEventListener('scroll', () => (E._scroll[tab] = pane.scrollTop), { passive: true });
    if (E._post) {
      const f = E._post;
      E._post = null;
      f();
    }
  },

  /** Selesaikan kasus dari tombol (dengan pemeriksaan kelengkapan). */
  emrTryFinish(pt, c) {
    const E = pt.emr;
    const missing = this.emrMissing(pt, c);
    if (missing.length) {
      this.audio.play('error');
      this.toast('Belum lengkap: ' + missing.join(', ') + '.');
      return;
    }
    const n = (o) => Object.keys(o).filter((x) => o[x]).length;
    if ((!n(E.hx) || !n(E.pf)) && !E.lazyOk) {
      E.lazyOk = true;
      this.audio.play('error');
      this.toast('Anamnesis/pemeriksaan fisik belum dilakukan — nilai akan rendah. Tekan Selesaikan sekali lagi bila tetap ingin selesai.', 'bad');
      return;
    }
    if (E._stamping) return;
    // cap "selesai" singkat sebelum pembahasan (dilewati bila gerak dikurangi)
    const modal = this.panel && this.panel.wrap.querySelector('.pcl-modal');
    if (modal && !this.root.classList.contains('pcl-calm')) {
      E._stamping = true;
      const st = h('div', 'pcl-ex-stamp');
      st.appendChild(h('div', 'pcl-ex-stamp-in', '✓ Kasus selesai'));
      modal.appendChild(st);
      this.audio.play('paper');
      setTimeout(() => {
        E._stamping = false;
        if (this.running && this.panel?.id === 'emr' && this.focus61===pt && !pt.finishing && !pt.result) this.emrFinish(pt);
      }, 520);
      return;
    }
    this.emrFinish(pt);
  },

  /** Kartu pasien di atas rekam medis. */
  emrHeader(pt, c, pnl) {
    const E = pt.emr;
    const igd = c.unit === 'igd';
    const head = h('div', 'pcl-ex-head');
    const av = h('div', 'pcl-ex-av');
    const cv = makeCanvas(CHAR_W, CHAR_H);
    cv.getContext('2d').drawImage(getCharSprite(pt.look, 'down', 0, '').canvas, 0, 0);
    cv.className = 'pcl-ex-avc';
    av.appendChild(cv);
    head.appendChild(av);
    const info = h('div', 'pcl-ex-id');
    const l1 = h('div', 'pcl-ex-name');
    l1.appendChild(h('span', 'pcl-ex-nm', pt.name));
    l1.appendChild(h('span', 'pcl-ex-badge ' + (igd ? 'pcl-b-igd' : 'pcl-b-poli'), igd ? 'IGD' : 'Poli Umum'));
    if (pt.drill) l1.appendChild(h('span', 'pcl-ex-badge pcl-b-drill', 'Latihan'));
    // Label saja: isi, nilai, dan statistik kasus lama tidak berubah. Hilang bila kasus kelak punya data peninjau (c.tinjau).
    if (!c.tinjau) {
      const draf = h('span', 'pcl-ex-badge pcl-b-draf', 'Belum diverifikasi');
      draf.title = 'Isi kasus ini ' + (c.gen ? 'disusun otomatis dari database MedPro dan ' : '') + 'belum diverifikasi dokter. Nilainya dihitung seperti biasa.';
      l1.appendChild(draf);
    }
    if (E.triase) {
      const tri = h('span', 'pcl-ex-badge pcl-b-tri', 'Triase ' + E.triase);
      tri.style.setProperty('--tri', MED_TRIASE[E.triase].col);
      l1.appendChild(tri);
    }
    info.appendChild(l1);
    const meta = h('div', 'pcl-ex-meta');
    meta.append(h('span', null, (pt.sex === 'L' ? 'Laki-laki' : 'Perempuan') + ' · ' + ageText(pt)));
    if (pt.q) meta.appendChild(h('span', 'pcl-ex-mq', ' · Antrean A-' + String(pt.q).padStart(2, '0')));
    meta.appendChild(h('span', null, ' · ⏱ ' + E.mins + ' menit'));
    info.appendChild(meta);
    const cc = h('div', 'pcl-ex-cc');
    const ccTx = this.kxCc(pt, c);
    cc.append(h('span', 'pcl-ex-cclbl', 'Keluhan utama'), h('span', 'pcl-ex-cctx', ccTx + (/[.!?…]$/.test(ccTx) ? '' : '.')));
    cc.title = 'Keluhan utama: ' + ccTx;
    info.appendChild(cc);
    head.appendChild(info);
    const acts = h('div', 'pcl-ex-acts');
    const hb = this.btn(E.hint ? 'Petunjuk aktif' : 'Petunjuk', 'pcl-btn-soft pcl-btn-sm pcl-hintbtn' + (E.hint ? ' pcl-on' : ''), () => {
      if (E.hint) {
        this.toast('Petunjuk aktif untuk pasien ini: ★ = langkah kunci, ⚠ = berbahaya bagi pasien ini.');
        return;
      }
      E.hint = true;
      this.audio.play('bubble');
      pnl.refresh();
    });
    hb.prepend(h('span', null, '💡'));
    hb.title = E.hint ? 'Mode belajar aktif: ★ = langkah kunci, ⚠ = berbahaya bagi pasien ini. Nilai akhir −15%.' : 'Mode belajar: tandai pertanyaan, pemeriksaan & terapi kunci (nilai akhir −15%)';
    acts.appendChild(hb);
    const nb = this.btn('Catatan', 'pcl-btn-soft pcl-btn-sm pcl-ex-notesbtn' + (E.notesOpen ? ' pcl-on' : ''), () => {
      E.notesOpen = !E.notesOpen;
      pnl.refresh();
    });
    nb.prepend(h('span', null, '📋'));
    acts.appendChild(nb);
    head.appendChild(acts);

    /* tanda vital */
    const [td, nadi, rr, suhu, spo2] = c.ttv;
    const tdNum = parseInt(td, 10);
    const vit = h('div', 'pcl-ex-vitals');
    const vchip = (lbl, val, unit, bad, ic) => {
      const v = h('div', 'pcl-ex-vital' + (bad ? ' pcl-bad' : ''));
      const vv = h('span', 'pcl-ex-vv', val);
      if (unit) vv.appendChild(h('span', 'pcl-ex-unit', unit));
      v.append(h('span', 'pcl-ex-vic', ic), h('span', 'pcl-ex-vl', lbl), vv);
      v.title = lbl + ': ' + val + (unit || '');
      return v;
    };
    if (!this.ttvTerukur(pt)) vit.classList.add('pcl-ttv-kosong'), vit.append(h('span', 'pcl-ex-vl', 'Tanda vital belum diukur'), this.btn('Ukur tanda vital', 'pcl-btn-ok pcl-btn-sm', () => { E.ttv = true; this.emrTime(pt, 3); pnl.refresh(); }));
    else vit.append(
      vchip('TD', td, tdNum > 0 ? ' mmHg' : '', !(tdNum > 0) ? !!c.dead || td === 'tidak terukur' : tdNum >= 140 || tdNum < 95, '🩸'),
      vchip('Nadi', nadi ? String(nadi) : 'tidak teraba', nadi ? '×/mnt' : '', !nadi || nadi > (pt.child ? 140 : 100) || nadi < 60, '💓'),
      vchip('Napas', rr ? String(rr) : 'tidak ada', rr ? '×/mnt' : '', !rr || rr > (pt.child ? 30 : 20), '🌬️'),
      vchip('Suhu', fmtTemp(suhu), '', suhu >= 37.5 || suhu < 35, '🌡️'),
      vchip('SpO₂', spo2 ? spo2 + '%' : 'tidak terukur', '', spo2 < 95, '🫧')
    );
    const outer = h('div', 'pcl-ex-top');
    outer.append(head, vit);
    return outer;
  },

  /** Angka tanda vital baru muncul setelah diukur. Pemeriksaan yang sudah berjalan di simpanan lama dianggap sudah diukur. */
  ttvTerukur(pt) {
    const E = pt.emr;
    if (E.ttv === undefined) E.ttv = E.mins > 0;
    return !!E.ttv;
  },

  /** Catatan klinis otomatis (format SOAP) — terisi sendiri dari tiap langkah. */
  emrNotes(pt, c, pnl) {
    const E = pt.emr;
    const box = h('aside', 'pcl-ex-notes pcl-scroll');
    const hd = h('div', 'pcl-ex-notes-h');
    hd.appendChild(h('span', null, '📋 Catatan klinis'));
    const x = h('button', 'pcl-ex-notes-x', '✕');
    x.type = 'button';
    x.title = 'Tutup catatan';
    x.addEventListener('click', () => {
      E.notesOpen = false;
      pnl.refresh();
    });
    hd.appendChild(x);
    box.appendChild(hd);
    const sec = (code, title) => {
      const s = h('div', 'pcl-ex-ns');
      const t = h('div', 'pcl-ex-ns-h');
      t.append(h('span', 'pcl-ex-ns-code', code), h('span', null, title));
      s.appendChild(t);
      box.appendChild(s);
      return s;
    };
    const line = (host, label, text, pos, cls) => {
      const l = h('div', 'pcl-ex-nl' + (pos ? ' pcl-pos' : '') + (cls ? ' ' + cls : ''));
      if (label) l.appendChild(h('span', 'pcl-ex-nl-l', label));
      l.appendChild(h('span', 'pcl-ex-nl-t', text));
      host.appendChild(l);
      return l;
    };
    const S = sec('S', 'Subjektif');
    const kxn = this.kx(pt, c);
    if (kxn) this.kxNotesS(pt, c, kxn, line, S);
    else {
      line(S, 'Keluhan utama', c.cc, true);
      const order = this.emrHxOrder(pt);
      for (const k of order) line(S, HX_UI[k] ? HX_UI[k][0] : MED_HX[k].q, this.emrAnswer(pt, c, k), !!c.hx[k]);
      if (!order.length) line(S, '', 'Belum ada anamnesis.', false, 'pcl-ex-nl-empty');
    }
    const O = sec('O', 'Objektif');
    const [td, nadi, rr, suhu, spo2] = c.ttv;
    line(O, 'TTV', !this.ttvTerukur(pt) ? 'belum diukur' : [(parseInt(td, 10) > 0 ? 'TD ' + td : 'TD ' + td), nadi ? 'N ' + nadi : 'nadi tidak teraba', rr ? 'RR ' + rr : 'napas (−)', 'S ' + fmtTemp(suhu), spo2 ? 'SpO₂ ' + spo2 + '%' : 'SpO₂ tidak terukur'].join(' · '), false);
    if (c.unit === 'igd') for (const k of ['a', 'b', 'c', 'd', 'e']) if (E.abc[k]) line(O, k.toUpperCase(), (c.abcde && c.abcde[k]) || MED_ABCDE[k].def, !!(c.abcde && c.abcde[k]));
    if (kxn) this.kxNotesO(pt, c, kxn, line, O);
    else for (const k of this.emrPfOrder(pt)) line(O, MED_PF[k].name, this.emrFinding(pt, c, k), !!c.pf[k]);
    for (const t of Object.keys(E.tests)) {
      const T = MED_TESTS[t];
      if (E.tests[t].st === 'done') line(O, T.name, (c.tests[t] && c.tests[t][0]) || T.def, !!c.tests[t]);
      else line(O, T.name, '⏳ menunggu hasil', false, 'pcl-ex-nl-wait');
    }
    const A = sec('A', 'Asesmen');
    if (E.dx) line(A, 'Diagnosis kerja', E.dx, true);
    else line(A, '', 'Diagnosis belum dipilih.', false, 'pcl-ex-nl-empty');
    const ruled = Object.keys(E.ruled || {}).filter((k) => E.ruled[k]);
    if (ruled.length) line(A, 'Disingkirkan', ruled.map((s) => medSplitDx(s).name).join('; '), false, 'pcl-ex-nl-ruled');
    const P = sec('P', 'Rencana');
    if (E.rx.length) line(P, 'Resep', E.rx.map(medDrugName).join(', '), false);
    if (E.tx.length) line(P, 'Tindakan', E.tx.map(medProcName).join(', '), false);
    if (E.dispo) line(P, 'Disposisi', MED_DISPO[E.dispo].name + (E.dispo === 'rujuk' && E.spes ? ' → ' + E.spes + ' (' + MED_SPES[E.spes] + ')' : ''), false);
    if (!E.rx.length && !E.tx.length && !E.dispo) line(P, '', 'Belum ada rencana.', false, 'pcl-ex-nl-empty');
    return box;
  },

  emrHxOrder(pt) {
    const E = pt.emr;
    if (!E.hxOrder) E.hxOrder = Object.keys(MED_HX).filter((k) => E.hx[k]);
    for (const k of Object.keys(E.hx)) if (E.hx[k] && !E.hxOrder.includes(k)) E.hxOrder.push(k);
    return E.hxOrder;
  },
  emrPfOrder(pt) {
    const E = pt.emr;
    if (!E.pfOrder) E.pfOrder = Object.keys(MED_PF).filter((k) => E.pf[k]);
    for (const k of Object.keys(E.pf)) if (E.pf[k] && !E.pfOrder.includes(k)) E.pfOrder.push(k);
    return E.pfOrder;
  },
  /** Jawaban anamnesis (tanpa awalan "Kata ibunya:" — pembicara sudah ditampilkan). */
  emrAnswer(pt, c, k) {
    let a = c.hx[k] ? c.hx[k][0] : (pt.child && MED_HX_CHILD[k]) || MED_HX[k].def;
    a = String(a).replace(/^Kata ibunya:\s*/i, '');
    return a.charAt(0).toUpperCase() + a.slice(1);
  },
  emrFinding(pt, c, k) {
    return c.pf[k] ? c.pf[k][0] : (pt.child && MED_PF_CHILD[k]) || MED_PF[k].def;
  },

  /* --- Survei primer & triase (IGD) --- */
  emrSurvey(b, pt, c, rebuild) {
    const E = pt.emr;
    b.appendChild(h('div', 'pcl-ex-lead', 'Nilai ABCDE berurutan — ketuk tiap kartu. Lalu tentukan triase.'));
    const grid = h('div', 'pcl-ex-abc');
    const ic = { a: '😮', b: '🫁', c: '❤️', d: '🧠', e: '🌡️' };
    for (const k of ['a', 'b', 'c', 'd', 'e']) {
      const done = !!E.abc[k];
      const card = h('button', 'pcl-ex-abccard' + (done ? ' pcl-done' : ''));
      card.type = 'button';
      const t = h('div', 'pcl-ex-abct');
      t.append(h('span', 'pcl-ex-abce', ic[k]), h('span', null, MED_ABCDE[k].name));
      card.appendChild(t);
      if (done) card.appendChild(h('div', 'pcl-ex-abcf' + (E._abcNew === k ? ' pcl-new' : ''), (c.abcde && c.abcde[k]) || MED_ABCDE[k].def));
      else card.appendChild(h('div', 'pcl-ex-abch', 'Ketuk untuk menilai'));
      card.addEventListener('click', () => {
        if (E.abc[k]) return;
        E.abc[k] = true;
        E._abcNew = k;
        this.emrTime(pt, EMR_TIME.survey);
        this.audio.play('diag');
        rebuild();
      });
      grid.appendChild(card);
    }
    b.appendChild(grid);
    b.appendChild(h('div', 'pcl-ex-sub', 'Triase'));
    const tr = h('div', 'pcl-ex-tri');
    for (const k of ['merah', 'kuning', 'hijau']) {
      const T = MED_TRIASE[k];
      const star = E.hint && c.triase === k;
      const bt = h('button', 'pcl-ex-tribtn' + (E.triase === k ? ' pcl-on' : '') + (star ? ' pcl-hintk' : ''));
      bt.type = 'button';
      bt.style.setProperty('--tri', T.col);
      bt.append(h('span', 'pcl-ex-tridot'), h('span', 'pcl-ex-trin', (star ? '★ ' : '') + T.name), h('span', 'pcl-ex-trid', T.desc));
      bt.addEventListener('click', () => {
        E.triase = k;
        this.audio.play('place');
        rebuild();
      });
      tr.appendChild(bt);
    }
    b.appendChild(tr);
    b.appendChild(h('div', 'pcl-ex-tip', 'Tindakan segera (O₂, akses IV, posisi, monitor, RJP) dipilih di langkah Resep → Tindakan. Survei primer & triase ikut dinilai.'));
  },

  /* --- Anamnesis: percakapan --- */
  emrHx(b, pt, c, rebuild) {
    const kx = this.kx(pt, c);
    if (kx) return this.emrHx2(b, pt, c, rebuild, kx);
    const E = pt.emr;
    const fem = pt.sex === 'P' && pt.age >= 12;
    const order = this.emrHxOrder(pt);
    const who = c.dead ? 'Pengantar' : pt.child ? 'Ibu pasien' : pt.name;
    const chat = h('div', 'pcl-ex-chat pcl-scroll');
    const avatar = () => {
      const a = h('div', 'pcl-ex-bav');
      if (pt.child || c.dead) a.textContent = c.dead ? '🧑' : '👩';
      else {
        const cv = makeCanvas(CHAR_W, 15);
        cv.getContext('2d').drawImage(getHeadSprite(pt.look).canvas, 0, 0);
        cv.className = 'pcl-ex-bavc';
        a.appendChild(cv);
      }
      return a;
    };
    const ptMsg = (text, fresh, rel) => {
      const row = h('div', 'pcl-ex-msg pcl-from-pt');
      row.appendChild(avatar());
      const bub = h('div', 'pcl-ex-bub' + (fresh ? ' pcl-fresh' : '') + (rel ? ' pcl-rel' : ''));
      bub.appendChild(h('div', 'pcl-ex-who', who));
      const dots = h('div', 'pcl-ex-dots');
      dots.append(h('i'), h('i'), h('i'));
      if (fresh) bub.appendChild(dots);
      bub.appendChild(h('div', 'pcl-ex-btx', text));
      row.appendChild(bub);
      chat.appendChild(row);
    };
    const drMsg = (text) => {
      const row = h('div', 'pcl-ex-msg pcl-from-dr');
      const bub = h('div', 'pcl-ex-bub');
      bub.appendChild(h('div', 'pcl-ex-btx', text));
      row.appendChild(bub);
      row.appendChild(h('div', 'pcl-ex-bav pcl-ex-bav-dr', '🩺'));
      chat.appendChild(row);
    };
    chat.appendChild(h('div', 'pcl-ex-sys', (pt.child ? 'Anak diantar ibunya. ' : c.dead ? 'Pasien dibawa pengantar. ' : '') + 'Mulai dengan pertanyaan terbuka, lalu gali gejala penyerta & riwayat.'));
    ptMsg((c.dead ? '' : pt.child ? 'Dok, anak saya… ' : 'Dok, ') + c.cc.charAt(0).toLowerCase() + c.cc.slice(1) + (/[.!?]$/.test(c.cc) ? '' : '.'), false, true);
    const now = Date.now();
    for (const k of order) {
      drMsg(MED_HX[k].q);
      ptMsg(this.emrAnswer(pt, c, k), E._askK === k && now - (E._askAt || 0) < 1400, !!c.hx[k]);
    }
    const qs = h('div', 'pcl-ex-qs pcl-scroll');
    const keyH = E.hint ? new Set(Object.keys(c.hx).filter((k) => c.hx[k][1])) : null;
    if (keyH) {
      const left = [...keyH].filter((k) => !E.hx[k]).length;
      qs.appendChild(h('div', 'pcl-hintnote', left ? '💡 ★ = pertanyaan kunci (' + left + ' belum ditanyakan).' : '💡 Semua pertanyaan kunci sudah ditanyakan.'));
    }
    for (const [g, gname] of HX_GROUPS) {
      const keys = Object.keys(MED_HX).filter((k) => (HX_UI[k] ? HX_UI[k][2] : 'rw') === g && !(MED_HX[k].female && !fem));
      if (!keys.length) continue;
      qs.appendChild(h('div', 'pcl-ex-qg', gname));
      const row = h('div', 'pcl-ex-qrow');
      for (const k of keys) {
        const asked = !!E.hx[k];
        const isKey = keyH && keyH.has(k);
        const q = h('button', 'pcl-ex-q' + (asked ? ' pcl-asked' : '') + (isKey && !asked ? ' pcl-hintk' : ''));
        q.type = 'button';
        q.title = MED_HX[k].q;
        q.append(h('span', 'pcl-ex-qe', HX_UI[k] ? HX_UI[k][1] : '❓'), h('span', 'pcl-ex-qt', (isKey && !asked ? '★ ' : '') + (HX_UI[k] ? HX_UI[k][0] : MED_HX[k].q)));
        if (asked) q.appendChild(h('span', 'pcl-ex-qok', '✓'));
        q.addEventListener('click', () => {
          if (E.hx[k]) return;
          E.hx[k] = true;
          order.push(k);
          E._askK = k;
          E._askAt = Date.now();
          this.emrTime(pt, EMR_TIME.hx);
          this.audio.play('bubble');
          rebuild();
        });
        row.appendChild(q);
      }
      qs.appendChild(row);
    }
    b.append(chat, qs);
    E._post = () => {
      chat.scrollTop = chat.scrollHeight;
    };
  },

  /* --- Pemeriksaan fisik: tubuh pasien yang bisa diketuk --- */
  emrPf(b, pt, c, rebuild) {
    const kxp = this.kx(pt, c);
    if (kxp) return this.emrPf2(b, pt, c, rebuild, kxp);
    const E = pt.emr;
    const mods = Object.keys(MED_PF).filter((k) => {
      const M = MED_PF[k];
      if (M.child && !pt.child) return false;
      if (M.preg && !(c.pt && c.pt.preg)) return false;
      return true;
    });
    const keyP = E.hint ? new Set(Object.keys(c.pf).filter((k) => c.pf[k][1])) : null;
    const order = this.emrPfOrder(pt);
    const examine = (k) => {
      E._pfRegion = null;
      if (!E.pf[k]) {
        E.pf[k] = true;
        order.push(k);
        E._pfAnim = { k, at: Date.now() };
        this.emrTime(pt, EMR_TIME.pf);
        this.audio.play('diag');
      } else E._pfFocus = k;
      rebuild();
    };
    const grid = h('div', 'pcl-ex-pfgrid');
    /* panggung tubuh (ukuran tetap 320×300, koordinat dalam px) */
    const stageWrap = h('div', 'pcl-ex-stagewrap');
    const stage = h('div', 'pcl-ex-stage');
    const K = 7;
    const FX = 97;
    const FY = 34;
    const fig = makeCanvas(CHAR_W, CHAR_H);
    fig.getContext('2d').drawImage(getCharSprite(pt.look, 'down', 0, '').canvas, 0, 0);
    fig.className = 'pcl-ex-fig';
    stage.appendChild(h('div', 'pcl-ex-floor'));
    stage.appendChild(fig);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'pcl-ex-lines');
    svg.setAttribute('viewBox', '0 0 320 300');
    stage.appendChild(svg);
    const SLOT_Y = [62, 142, 222];
    const fresh = E._pfAnim && Date.now() - E._pfAnim.at < 1200 ? E._pfAnim.k : null;
    for (const r of Object.keys(PF_REGIONS)) {
      const R = PF_REGIONS[r];
      const list = mods.filter((k) => PF_UI[k] && PF_UI[k].r === r);
      if (!list.length) continue;
      const P = pt.child ? R.ptc : R.pt;
      const bx = FX + P[0] * K;
      const by = FY + P[1] * K;
      const py = SLOT_Y[R.slot];
      const doneN = list.filter((k) => E.pf[k]).length;
      const all = doneN === list.length;
      const hot = keyP && list.some((k) => keyP.has(k) && !E.pf[k]);
      const selR = E._pfRegion === r;
      const ln = document.createElementNS(NS, 'path');
      const x0 = R.side === 'l' ? 96 : 224;
      ln.setAttribute('d', 'M' + x0 + ' ' + py + ' C ' + (x0 + (R.side === 'l' ? 24 : -24)) + ' ' + py + ', ' + (bx + (R.side === 'l' ? -24 : 24)) + ' ' + by + ', ' + bx + ' ' + by);
      ln.setAttribute('class', 'pcl-ex-line' + (all ? ' pcl-done' : '') + (hot ? ' pcl-hot' : '') + (selR ? ' pcl-sel' : ''));
      svg.appendChild(ln);
      const dot = h('div', 'pcl-ex-dot' + (all ? ' pcl-done' : '') + (hot ? ' pcl-hot' : '') + (selR ? ' pcl-sel' : ''));
      dot.style.left = bx + 'px';
      dot.style.top = by + 'px';
      stage.appendChild(dot);
      const pin = h('button', 'pcl-ex-pin pcl-ex-pin-' + R.side + (all ? ' pcl-done' : '') + (hot ? ' pcl-hintk' : '') + (selR ? ' pcl-sel' : ''));
      pin.type = 'button';
      pin.style.top = py + 'px';
      pin.append(h('span', 'pcl-ex-pint', (hot ? '★ ' : '') + R.t), h('span', 'pcl-ex-pinc', all ? '✓ selesai' : doneN + '/' + list.length + ' diperiksa'));
      pin.title = list.map((k) => MED_PF[k].name).join(' · ');
      pin.addEventListener('click', () => {
        if (list.length === 1) return examine(list[0]);
        E._pfRegion = selR ? null : r;
        this.audio.play('click');
        rebuild();
      });
      stage.appendChild(pin);
      if (fresh && list.includes(fresh)) {
        const ring = h('div', 'pcl-ex-ring');
        ring.style.left = bx + 'px';
        ring.style.top = by + 'px';
        stage.appendChild(ring);
        const tool = h('div', 'pcl-ex-tool', PF_UI[fresh].tool);
        tool.style.left = bx + 'px';
        tool.style.top = by + 'px';
        stage.appendChild(tool);
      }
      if (selR) {
        const pop = h('div', 'pcl-ex-pop pcl-ex-pop-' + R.side);
        pop.style.top = Math.min(py + 22, 300 - 40 - list.length * 52) + 'px';
        pop.appendChild(h('div', 'pcl-ex-pop-h', R.t + ' — pilih pemeriksaan'));
        for (const k of list) {
          const isKey = keyP && keyP.has(k) && !E.pf[k];
          const it = h('button', 'pcl-ex-popit' + (E.pf[k] ? ' pcl-done' : '') + (isKey ? ' pcl-hintk' : ''));
          it.type = 'button';
          const tx = h('span', 'pcl-ex-poptx');
          tx.append(h('span', 'pcl-ex-popn', (isKey ? '★ ' : '') + MED_PF[k].name), h('span', 'pcl-ex-popa', E.pf[k] ? '✓ sudah diperiksa' : PF_UI[k].act));
          it.append(h('span', 'pcl-ex-popt', PF_UI[k].tool), tx);
          it.addEventListener('click', (e) => {
            e.stopPropagation();
            examine(k);
          });
          pop.appendChild(it);
        }
        stage.appendChild(pop);
      }
    }
    stageWrap.appendChild(stage);
    /* inspeksi menyeluruh */
    const whole = mods.filter((k) => PF_UI[k] && PF_UI[k].r === 'tubuh');
    if (whole.length) {
      const wr = h('div', 'pcl-ex-whole');
      wr.appendChild(h('div', 'pcl-ex-qg', 'Seluruh tubuh'));
      const row = h('div', 'pcl-ex-qrow');
      for (const k of whole) {
        const isKey = keyP && keyP.has(k) && !E.pf[k];
        const q = h('button', 'pcl-ex-q' + (E.pf[k] ? ' pcl-asked' : '') + (isKey ? ' pcl-hintk' : ''));
        q.type = 'button';
        q.append(h('span', 'pcl-ex-qe', PF_UI[k].tool), h('span', 'pcl-ex-qt', (isKey ? '★ ' : '') + MED_PF[k].name));
        if (E.pf[k]) q.appendChild(h('span', 'pcl-ex-qok', '✓'));
        q.addEventListener('click', () => examine(k));
        row.appendChild(q);
      }
      wr.appendChild(row);
      stageWrap.appendChild(wr);
    }
    grid.appendChild(stageWrap);
    /* hasil */
    const res = h('div', 'pcl-ex-findings');
    res.appendChild(h('div', 'pcl-ex-sub', 'Hasil pemeriksaan' + (order.length ? ' (' + order.length + ')' : '')));
    if (keyP) res.appendChild(h('div', 'pcl-hintnote', '💡 ★ = pemeriksaan kunci untuk kasus ini.'));
    if (!order.length) res.appendChild(h('div', 'pcl-ex-empty', 'Ketuk bagian tubuh pasien untuk memeriksa. Mulai dari keadaan umum, lalu fokus pada keluhan utama.'));
    let focusEl = null;
    for (const k of order.slice().reverse()) {
      const card = h('div', 'pcl-ex-fcard' + (k === fresh ? ' pcl-new' : '') + (c.pf[k] ? ' pcl-pos' : ''));
      const t = h('div', 'pcl-ex-fh');
      t.append(h('span', 'pcl-ex-fe', PF_UI[k] ? PF_UI[k].tool : '🩺'), h('span', 'pcl-ex-fn', MED_PF[k].name));
      if (mpHas('pf')) {
        const l = h('button', 'pcl-ex-link', 'Cara periksa ↗');
        l.type = 'button';
        l.title = 'Buka materi pemeriksaan fisik di MedPro';
        l.addEventListener('click', () => mpOpenPf(k));
        t.appendChild(l);
      }
      card.appendChild(t);
      card.appendChild(h('div', 'pcl-ex-ft', this.emrFinding(pt, c, k)));
      if (E._pfFocus === k) focusEl = card;
      res.appendChild(card);
    }
    grid.appendChild(res);
    b.appendChild(grid);
    if (focusEl) {
      E._pfFocus = null;
      focusEl.classList.add('pcl-flash');
      E._post = () => focusEl.scrollIntoView({ block: 'nearest' });
    }
  },

  /* --- Pemeriksaan penunjang: formulir permintaan & lembar hasil --- */
  emrTests(b, pt, c, rebuild) {
    const E = pt.emr;
    const ordered = Object.keys(E.tests);
    if (ordered.length) {
      b.appendChild(h('div', 'pcl-ex-sub', 'Lembar hasil (' + ordered.length + ')'));
      const res = h('div', 'pcl-ex-results');
      for (const t of ordered) {
        const T = MED_TESTS[t];
        const done = E.tests[t].st === 'done';
        const row = h('div', 'pcl-ex-res' + (done ? '' : ' pcl-wait') + (done && c.tests[t] ? ' pcl-pos' : ''));
        const hd = h('div', 'pcl-ex-resh');
        hd.append(h('span', 'pcl-ex-resn', T.name), h('span', 'pcl-ex-ress', done ? 'Selesai' : T.room === 'lab' ? '⏳ di Laboratorium' : '⏳ di Radiologi'));
        row.appendChild(hd);
        row.appendChild(h('div', 'pcl-ex-rest', done ? (c.tests[t] && c.tests[t][0]) || T.def : T.room === 'lab' ? 'Sampel menunggu diproses di alat Laboratorium (atau oleh Analis).' : 'Pasien menunggu pemeriksaan di Radiologi (atau oleh Radiografer).'));
        res.appendChild(row);
      }
      b.appendChild(res);
    }
    const groups = {};
    for (const t in MED_TESTS) (groups[MED_TESTS[t].grp] = groups[MED_TESTS[t].grp] || []).push(t);
    const gnames = Object.keys(groups);
    if (!E.testGrp || !groups[E.testGrp]) E.testGrp = gnames[0];
    b.appendChild(h('div', 'pcl-ex-sub', 'Formulir permintaan'));
    const seg = h('div', 'pcl-ex-seg');
    for (const g of gnames) {
      const n = groups[g].filter((t) => E.tests[t]).length;
      const bt = h('button', 'pcl-ex-segb' + (E.testGrp === g ? ' pcl-on' : ''));
      bt.type = 'button';
      bt.appendChild(h('span', null, g.replace(' (tidak tersedia di sini)', '')));
      if (n) bt.appendChild(h('span', 'pcl-ex-segc', String(n)));
      bt.addEventListener('click', () => {
        E.testGrp = g;
        this.audio.play('click');
        rebuild();
      });
      seg.appendChild(bt);
    }
    b.appendChild(seg);
    const list = h('div', 'pcl-ex-tlist');
    for (const t of groups[E.testGrp]) {
      const T = MED_TESTS[t];
      const av = this.testAvail(t);
      const need = E.hint && c.tests[t] && c.tests[t][1];
      const row = h('div', 'pcl-ex-trow' + (E.tests[t] ? ' pcl-on' : '') + (!av.ok ? ' pcl-locked' : '') + (need ? ' pcl-hintk' : ''));
      const nm = h('div', 'pcl-ex-tn');
      nm.appendChild(h('span', 'pcl-ex-tnm', (need && !E.tests[t] ? '★ ' : '') + T.name));
      nm.appendChild(h('span', 'pcl-ex-tmeta', T.room === 'bed' ? 'Di samping ranjang · hasil langsung' : T.room === 'lab' ? 'Diproses di Laboratorium' : 'Diproses di Radiologi'));
      row.appendChild(nm);
      if (T.cost) row.appendChild(h('span', 'pcl-ex-tcost', '🪙 ' + T.cost));
      if (E.tests[t]) row.appendChild(h('span', 'pcl-ex-tok', E.tests[t].st === 'done' ? '✓ Ada hasil' : '⏳ Diproses'));
      else if (!av.ok) row.appendChild(h('span', 'pcl-ex-tlock', '🔒 ' + av.why));
      else
        row.appendChild(
          this.btn('Minta', 'pcl-btn-primary pcl-btn-sm', () => {
            const r = this.orderTest(pt, t);
            this.emrTime(pt, EMR_TIME.test);
            this.audio.play(r === 'done' ? 'diagDone' : 'paper');
            E._scroll.tests = 0;
            rebuild();
          })
        );
      list.appendChild(row);
    }
    b.appendChild(list);
    b.appendChild(h('div', 'pcl-ex-tip', 'Minta pemeriksaan seperlunya — pemeriksaan yang tidak perlu mengurangi nilai efisiensi. Bedside (POCT) langsung keluar hasilnya.' + (E.hint ? ' 💡 ★ = pemeriksaan yang diperlukan.' : '')));
  },

  /* --- Diagnosis: pilih & singkirkan diagnosis banding --- */
  emrDx(b, pt, c, rebuild) {
    const E = pt.emr;
    E.ruled = E.ruled || {};
    // ringkasan temuan relevan (membantu menalar tanpa membuka catatan)
    const facts = [];
    for (const k of this.emrHxOrder(pt)) if (c.hx[k]) facts.push(this.emrAnswer(pt, c, k));
    for (const k of this.emrPfOrder(pt)) if (c.pf[k]) facts.push(MED_PF[k].name + ': ' + this.emrFinding(pt, c, k));
    for (const t of Object.keys(E.tests)) if (E.tests[t].st === 'done' && c.tests[t]) facts.push(MED_TESTS[t].name + ': ' + c.tests[t][0]);
    const fb = h('div', 'pcl-ex-facts');
    fb.appendChild(h('div', 'pcl-ex-sub', 'Temuan penting'));
    if (facts.length) {
      const ul = h('ul', 'pcl-ex-factl');
      for (const f of facts.slice(0, 8)) ul.appendChild(h('li', null, f));
      fb.appendChild(ul);
    } else fb.appendChild(h('div', 'pcl-ex-empty', 'Belum ada temuan bermakna — lakukan anamnesis & pemeriksaan dulu agar diagnosis lebih yakin.'));
    b.appendChild(fb);
    if (E.hint) {
      const sy = caseSys(c), lv = caseLevel(c);
      b.appendChild(h('div', 'pcl-hintnote', '💡 Petunjuk: kasus sistem ' + (MED_SYS[sy] || sy || '—') + (lv ? ' • ' + MED_LEVELS[lv].name + ' — ' + MED_LEVELS[lv].desc.charAt(0).toLowerCase() + MED_LEVELS[lv].desc.slice(1) : '') + '. Diagnosis banding biasanya berbeda pada satu temuan khas.'));
    }
    b.appendChild(h('div', 'pcl-ex-sub', 'Pilih diagnosis kerja'));
    b.appendChild(h('div', 'pcl-ex-lead', 'Ketuk kartu untuk memilih. Tekan ✕ untuk menyingkirkan diagnosis banding yang tidak cocok.'));
    const opts = shuffleSeeded(c.dx, pt.id * 97 + c.id.length * 13);
    const list = h('div', 'pcl-ex-dxlist');
    for (const s of opts) {
      const D = medSplitDx(s);
      const sel = E.dx === s;
      const ruled = !!E.ruled[s];
      const card = h('div', 'pcl-ex-dx' + (sel ? ' pcl-on' : '') + (ruled ? ' pcl-ruled' : ''));
      const pick = h('button', 'pcl-ex-dxpick');
      pick.type = 'button';
      pick.append(h('span', 'pcl-ex-radio'), h('span', 'pcl-ex-dxn', D.name), D.icd ? h('span', 'pcl-ex-icd', D.icd) : h('span'));
      pick.addEventListener('click', () => {
        E.dx = sel ? '' : s;
        if (E.ruled[s]) E.ruled[s] = false;
        this.audio.play('place');
        rebuild();
      });
      const rule = h('button', 'pcl-ex-dxrule' + (ruled ? ' pcl-on' : ''), ruled ? '↺' : '✕');
      rule.type = 'button';
      rule.title = ruled ? 'Kembalikan' : 'Singkirkan diagnosis ini';
      rule.addEventListener('click', () => {
        E.ruled[s] = !E.ruled[s];
        if (E.ruled[s] && E.dx === s) E.dx = '';
        this.audio.play('click');
        rebuild();
      });
      card.append(pick, rule);
      list.appendChild(card);
    }
    b.appendChild(list);
  },

  /* --- Resep & tindakan: kertas resep + pencarian ringkas --- */
  emrTx(b, pt, c, rebuild) {
    const E = pt.emr;
    const HR = E.hint ? this.caseRules(c, 'rx') : null;
    const HT = E.hint ? this.caseRules(c, 'tx') : null;
    const needRx = HR ? new Set(flatIds(HR.need)) : null;
    const needTx = HT ? new Set(flatIds(HT.need)) : null;
    const child = pt.age < 12;
    const warnBad = (name, why) => {
      this.audio.play('error');
      this.toast('⚠ ' + name + ': ' + why, 'bad');
    };
    if (!this._rxMode) this._rxMode = 'obat';
    if (this._rxQ == null) this._rxQ = '';
    if (!this._rxCat) this._rxCat = 'semua';
    const grid = h('div', 'pcl-ex-rxgrid');
    /* kertas resep */
    const paper = h('div', 'pcl-ex-paper');
    const ph = h('div', 'pcl-ex-paperh');
    ph.append(h('div', 'pcl-ex-paperk', FAC_TIERS[this.st.fac.tier].name + ' Pixel'), h('div', 'pcl-ex-paperd', 'Hari ' + this.st.day + ' · Poli ' + (c.unit === 'igd' ? 'IGD' : 'Umum')));
    paper.appendChild(ph);
    paper.appendChild(h('div', 'pcl-ex-paperp', 'Pro: ' + pt.name + ' (' + ageText(pt) + ')'));
    const lines = h('div', 'pcl-ex-rxlines');
    if (!E.rx.length) lines.appendChild(h('div', 'pcl-ex-paper-empty', 'Belum ada obat. Cari obat lalu ketuk + untuk menulis resep. Boleh kosong bila memang tidak perlu obat.'));
    for (const d of E.rx) {
      const D = MED_DRUGS[d] || [d, '', ''];
      const ln = h('div', 'pcl-ex-rxl' + (HR && HR.bad[d] ? ' pcl-hintbad' : ''));
      const top = h('div', 'pcl-ex-rxr');
      top.append(h('span', 'pcl-ex-rxR', 'R/'), h('span', 'pcl-ex-rxn', D[0]), h('span', 'pcl-ex-rxp', D[1] || ''));
      const sig = (child ? D[5] || D[4] : D[4] || D[5]) || '';
      ln.appendChild(top);
      ln.appendChild(h('div', 'pcl-ex-rxs', 'S ' + (sig || 'sesuai dosis — lihat ⓘ')));
      const tools = h('div', 'pcl-ex-rxtools');
      if (mpHas('drug')) {
        const l = h('button', 'pcl-ex-link', 'ⓘ Monografi');
        l.type = 'button';
        l.title = 'Buka monografi obat di MedPro (dosis, kontraindikasi)';
        l.addEventListener('click', () => mpOpen('drug', MED_DRUG_MAP[d] ? MED_DRUG_MAP[d][0] : d));
        tools.appendChild(l);
      }
      const rm = h('button', 'pcl-ex-link pcl-ex-rm', 'Hapus');
      rm.type = 'button';
      rm.addEventListener('click', () => {
        E.rx = E.rx.filter((x) => x !== d);
        this.audio.play('click');
        rebuild();
      });
      tools.appendChild(rm);
      ln.appendChild(tools);
      lines.appendChild(ln);
    }
    paper.appendChild(lines);
    if (E.tx.length) {
      paper.appendChild(h('div', 'pcl-ex-paper-sub', 'Tindakan'));
      for (const p of E.tx) {
        const ln = h('div', 'pcl-ex-txl' + (HT && HT.bad[p] ? ' pcl-hintbad' : ''));
        ln.appendChild(h('span', 'pcl-ex-txn', '✋ ' + medProcName(p)));
        if (MED_PROCS[p] && MED_PROCS[p][2] && mpHas('proc')) {
          const l = h('button', 'pcl-ex-link', 'Panduan ↗');
          l.type = 'button';
          l.addEventListener('click', () => mpOpenProcLink(MED_PROCS[p][2]));
          ln.appendChild(l);
        }
        const rm = h('button', 'pcl-ex-link pcl-ex-rm', 'Hapus');
        rm.type = 'button';
        rm.addEventListener('click', () => {
          E.tx = E.tx.filter((x) => x !== p);
          this.audio.play('click');
          rebuild();
        });
        ln.appendChild(rm);
        paper.appendChild(ln);
      }
    }
    paper.appendChild(h('div', 'pcl-ex-sign', 'Paraf dokter ✍'));
    grid.appendChild(paper);

    /* lemari obat & tindakan */
    const cab = h('div', 'pcl-ex-cab');
    if (E.hint) cab.appendChild(h('div', 'pcl-hintnote', '💡 ★ = terapi/tindakan utama (boleh salah satu alternatif) • ⚠ = berbahaya untuk pasien ini.'));
    const seg = h('div', 'pcl-ex-seg');
    for (const [k, n] of [['obat', '💊 Obat'], ['tindakan', '✋ Tindakan']]) {
      const bt = h('button', 'pcl-ex-segb' + (this._rxMode === k ? ' pcl-on' : ''), n);
      bt.type = 'button';
      bt.addEventListener('click', () => {
        if (this._rxMode !== k) {
          this._rxMode = k;
          this._rxQ = '';
          this._rxMax = 0;
        }
        rebuild();
      });
      seg.appendChild(bt);
    }
    cab.appendChild(seg);
    const tools = h('div', 'pcl-ex-search');
    const inp = h('input', 'pcl-search');
    inp.type = 'search';
    inp.placeholder = this._rxMode === 'obat' ? 'Cari obat (mis. amoksisilin, salbutamol)…' : 'Cari tindakan (mis. infus, jahit, nebul)…';
    inp.value = this._rxQ;
    inp.addEventListener('keydown', (e) => e.stopPropagation());
    tools.appendChild(inp);
    let sel = null;
    if (this._rxMode === 'obat') {
      sel = h('select', 'pcl-ex-select');
      const o0 = h('option', null, 'Semua kategori');
      o0.value = 'semua';
      sel.appendChild(o0);
      for (const k in MED_CATS) {
        const o = h('option', null, MED_CATS[k]);
        o.value = k;
        sel.appendChild(o);
      }
      sel.value = this._rxCat;
      sel.addEventListener('keydown', (e) => e.stopPropagation());
      tools.appendChild(sel);
    }
    cab.appendChild(tools);
    const listWrap = h('div', 'pcl-ex-dlist');
    cab.appendChild(listWrap);
    const MAX = 60;
    const renderList = () => {
      clearEl(listWrap);
      const q = this._rxQ.trim().toLowerCase();
      let n = 0;
      let shown = 0;
      if (this._rxMode === 'tindakan') {
        for (const p in MED_PROCS) {
          if (q && !(MED_PROCS[p][0] + ' ' + MED_PROCS[p][1] + ' ' + p).toLowerCase().includes(q)) continue;
          n++;
          const on = E.tx.includes(p);
          const hk = needTx && needTx.has(p);
          const hb = HT && HT.bad[p];
          const row = h('button', 'pcl-ex-drow' + (on ? ' pcl-on' : '') + (hk ? ' pcl-hintk' : '') + (hb ? ' pcl-hintbad' : ''));
          row.type = 'button';
          const tx = h('span', 'pcl-ex-dtx');
          tx.append(h('span', 'pcl-ex-dn', (hk ? '★ ' : hb ? '⚠ ' : '') + MED_PROCS[p][0]), h('span', 'pcl-ex-dp', MED_PROCS[p][1]));
          row.append(tx, h('span', 'pcl-ex-dadd', on ? '✓' : '+'));
          if (hb) row.title = '⚠ ' + hb;
          row.addEventListener('click', () => {
            if (E.tx.includes(p)) E.tx = E.tx.filter((x) => x !== p);
            else {
              E.tx.push(p);
              if (hb) warnBad(MED_PROCS[p][0], hb);
            }
            this.audio.play('click');
            rebuild();
          });
          listWrap.appendChild(row);
        }
      } else {
        const cat = this._rxCat;
        const ids = Object.keys(MED_DRUGS).filter((d) => {
          const D = MED_DRUGS[d];
          if (cat !== 'semua' && D[2] !== cat) return false;
          if (q && !(D[0].toLowerCase().includes(q) || d.includes(q) || (D[3] && D[3].includes(q)))) return false;
          return true;
        });
        if (q) ids.sort((x, y) => Number(!MED_DRUGS[x][0].toLowerCase().startsWith(q)) - Number(!MED_DRUGS[y][0].toLowerCase().startsWith(q)));
        n = ids.length;
        for (const d of ids) {
          if (shown >= (this._rxMax || MAX)) break;
          shown++;
          const D = MED_DRUGS[d];
          const on = E.rx.includes(d);
          const hk = needRx && needRx.has(d);
          const hb = HR && HR.bad[d];
          const row = h('button', 'pcl-ex-drow' + (on ? ' pcl-on' : '') + (hk ? ' pcl-hintk' : '') + (hb ? ' pcl-hintbad' : ''));
          row.type = 'button';
          const tx = h('span', 'pcl-ex-dtx');
          tx.append(h('span', 'pcl-ex-dn', (hk ? '★ ' : hb ? '⚠ ' : '') + D[0]), h('span', 'pcl-ex-dp', [D[1], MED_CATS[D[2]]].filter(Boolean).join(' · ')));
          row.append(tx, h('span', 'pcl-ex-dadd', on ? '✓' : '+'));
          row.title = (hb ? '⚠ ' + hb + '\n' : '') + 'ID MedPro: ' + d + (MED_DRUG_MAP[d] ? ' → ' + MED_DRUG_MAP[d].join(' + ') : '');
          row.addEventListener('click', () => {
            if (E.rx.includes(d)) E.rx = E.rx.filter((x) => x !== d);
            else {
              E.rx.push(d);
              if (hb) warnBad(D[0], hb);
            }
            this.audio.play(E.rx.includes(d) ? 'place' : 'click');
            rebuild();
          });
          listWrap.appendChild(row);
        }
        if (n > shown) {
          const more = this.btn('Tampilkan lebih banyak (' + (n - shown) + ' lagi)', 'pcl-btn-ghost pcl-btn-sm', () => {
            this._rxMax = (this._rxMax || MAX) + 80;
            renderList();
          });
          more.classList.add('pcl-ex-more');
          listWrap.appendChild(more);
        }
      }
      if (!n) listWrap.appendChild(h('div', 'pcl-ex-empty', this._rxMode === 'obat' ? 'Obat tidak ditemukan. Coba nama generik lain atau ganti kategori.' : 'Tindakan tidak ditemukan.'));
    };
    inp.addEventListener('input', () => {
      this._rxQ = inp.value;
      this._rxMax = MAX;
      renderList();
    });
    if (sel)
      sel.addEventListener('change', () => {
        this._rxCat = sel.value;
        this._rxMax = MAX;
        renderList();
      });
    renderList();
    grid.appendChild(cab);
    b.appendChild(grid);
    E._post = () => {
      if (!this.touchDetected && !this.root.classList.contains('pcl-narrow')) {
        try {
          inp.focus({ preventScroll: true });
          const v = inp.value;
          inp.setSelectionRange(v.length, v.length);
        } catch (e) {
          /* abaikan */
        }
      }
    };
  },

  /* --- Disposisi & surat rujukan --- */
  emrDispo(b, pt, c, rebuild) {
    const E = pt.emr;
    const f = this.st.fac;
    const full = this.wardFull();
    const HD = E.hint ? this.correctDispo(c) : null;
    const HS = E.hint ? specialistFor(c, pt.age < 12) : null;
    if (HD) b.appendChild(h('div', 'pcl-hintnote', '💡 ' + (c.dispoWhy || 'Disposisi mengikuti tingkat kemampuan SKDI dan kondisi pasien.') + ' ★ = disposisi yang tepat di fasilitas ini.'));
    b.appendChild(h('div', 'pcl-ex-lead', 'Ke mana pasien setelah ini? Sesuaikan dengan tingkat kemampuan SKDI, kondisi pasien, dan fasilitasmu.'));
    const grid = h('div', 'pcl-ex-dispos');
    const em = { pulang: '🏠', inap: '🛏️', rujuk: '🚑', jenazah: '🕊️' };
    for (const k in MED_DISPO) {
      const D = MED_DISPO[k];
      if (D.dead && !c.dead) continue;
      let locked = '';
      if (k === 'inap' && !f.inap) locked = 'Ruang Rawat Inap belum dibangun';
      else if (k === 'inap' && full && !pt.drill) locked = 'Bangsal penuh';
      const dk = HD && HD.ok.has(k);
      const card = h('button', 'pcl-ex-dispo' + (E.dispo === k ? ' pcl-on' : '') + (locked ? ' pcl-locked' : '') + (dk ? ' pcl-hintk' : ''));
      card.type = 'button';
      card.append(h('span', 'pcl-ex-dispoe', em[k] || '•'), h('span', 'pcl-ex-dispon', (dk ? '★ ' : '') + D.name), h('span', 'pcl-ex-dispod', locked || D.desc));
      card.addEventListener('click', () => {
        if (locked) {
          this.audio.play('error');
          this.toast(locked + '.');
          return;
        }
        E.dispo = k;
        this.audio.play('place');
        rebuild();
      });
      grid.appendChild(card);
    }
    b.appendChild(grid);
    if (E.dispo === 'rujuk') {
      b.appendChild(h('div', 'pcl-ex-sub', 'Tujuan rujukan'));
      const sg = h('div', 'pcl-ex-spes');
      for (const k in MED_SPES) {
        const sk = HS && HS.ok.has(k);
        const t = h('button', 'pcl-ex-sp' + (E.spes === k ? ' pcl-on' : '') + (sk ? ' pcl-hintk' : ''));
        t.type = 'button';
        t.append(h('span', 'pcl-ex-spk', (sk ? '★ ' : '') + k), h('span', 'pcl-ex-spn', MED_SPES[k]));
        t.addEventListener('click', () => {
          E.spes = k;
          this.audio.play('click');
          rebuild();
        });
        sg.appendChild(t);
      }
      b.appendChild(sg);
      // pratinjau surat rujukan
      const lt = h('div', 'pcl-ex-letter');
      lt.appendChild(h('div', 'pcl-ex-letter-h', 'Surat Rujukan'));
      lt.appendChild(h('p', null, 'Kepada Yth. ' + (E.spes ? 'dokter spesialis ' + MED_SPES[E.spes] + ' (' + E.spes + ')' : '— pilih spesialis tujuan —')));
      lt.appendChild(h('p', null, 'Mohon pemeriksaan dan tata laksana lebih lanjut pasien ' + pt.name + ', ' + (pt.sex === 'L' ? 'laki-laki' : 'perempuan') + ', ' + ageText(pt) + '.'));
      lt.appendChild(h('p', null, 'Diagnosis kerja: ' + (E.dx ? E.dx : '— belum ditentukan —') + '.'));
      lt.appendChild(h('p', null, 'Terapi yang sudah diberikan: ' + (E.rx.length || E.tx.length ? E.rx.map(medDrugName).concat(E.tx.map(medProcName)).join(', ') : 'belum ada') + '.'));
      lt.appendChild(h('p', 'pcl-ex-letter-s', 'Salam sejawat,  ✍ dokter jaga'));
      b.appendChild(lt);
    } else if (E.dispo === 'pulang') {
      b.appendChild(h('div', 'pcl-ex-tip', E.rx.length ? '🏠 Pasien akan menebus resep di Instalasi Farmasi, lalu pulang dengan edukasi & jadwal kontrol.' : '🏠 Pasien pulang dengan edukasi & jadwal kontrol.'));
    } else if (E.dispo === 'inap') {
      b.appendChild(h('div', 'pcl-ex-tip', '🛏️ Pasien diantar ke bangsal Rawat Inap — lakukan visite setiap pagi sampai layak pulang.'));
    } else if (E.dispo === 'jenazah') {
      b.appendChild(h('div', 'pcl-ex-tip', '🕊️ Jenazah diserahkan ke kamar jenazah dengan surat keterangan kematian/visum sesuai prosedur.'));
    }
  },

  /* ====================== PENILAIAN ====================== */
  scoreCase(pt) {
    const c = this.caseOf(pt);
    const E = pt.emr;
    const igd = c.unit === 'igd';
    const W = igd ? { sv: 10, tr: 5, hx: 10, pf: 15, ts: 10, dx: 20, tx: 25, dp: 5 } : { sv: 0, tr: 0, hx: 20, pf: 20, ts: 15, dx: 25, tx: 15, dp: 5 };
    const secs = [];
    const sec = (name, frac, w, lines) => {
      const pts = Math.round(clamp(frac, 0, 1) * w * 10) / 10;
      secs.push({ name, pts, w, lines: lines.filter(Boolean) });
      return pts;
    };
    let total = 0;
    let triOk = true;
    if (igd) {
      const miss = ['a', 'b', 'c', 'd', 'e'].filter((k) => !E.abc[k]);
      total += sec('Primary survey ABCDE', (5 - miss.length) / 5, W.sv, [(5 - miss.length) + '/5 komponen dinilai.', miss.length ? 'Terlewat: ' + miss.map((k) => k.toUpperCase()).join(', ') + '.' : '']);
      triOk = E.triase === c.triase;
      total += sec('Triase', triOk ? 1 : 0, W.tr, ['Pilihanmu: ' + (E.triase ? MED_TRIASE[E.triase].name : '—') + '.', triOk ? '' : 'Seharusnya: ' + MED_TRIASE[c.triase].name + ' — ' + MED_TRIASE[c.triase].desc]);
    }
    const kxs = this.kx(pt, c);
    if (kxs) {
      const KS = this.kxScore(pt, c, kxs);
      total += sec('Anamnesis', KS.hx.frac, W.hx, KS.hx.lines);
      total += sec('Pemeriksaan fisik', KS.pf.frac, W.pf, KS.pf.lines);
    } else {
      const keyHx = Object.keys(c.hx).filter((k) => c.hx[k][1]);
      const hxMiss = keyHx.filter((k) => !E.hx[k]);
      total += sec('Anamnesis', keyHx.length ? (keyHx.length - hxMiss.length) / keyHx.length : 1, W.hx, [keyHx.length - hxMiss.length + '/' + keyHx.length + ' pertanyaan kunci ditanyakan.', hxMiss.length ? 'Belum ditanyakan: ' + hxMiss.map((k) => '"' + MED_HX[k].q + '"').join('; ') : '']);
      const keyPf = Object.keys(c.pf).filter((k) => c.pf[k][1]);
      const pfMiss = keyPf.filter((k) => !E.pf[k]);
      total += sec('Pemeriksaan fisik', keyPf.length ? (keyPf.length - pfMiss.length) / keyPf.length : 1, W.pf, [keyPf.length - pfMiss.length + '/' + keyPf.length + ' pemeriksaan kunci dilakukan.', pfMiss.length ? 'Terlewat: ' + pfMiss.map((k) => MED_PF[k].name).join(', ') + '.' : '']);
    }
    const needT = Object.keys(c.tests).filter((t) => c.tests[t][1]);
    const availNeed = needT.filter((t) => this.testAvail(t).ok);
    const unavail = needT.filter((t) => !this.testAvail(t).ok);
    const ordered = Object.keys(E.tests);
    const extraT = ordered.filter((t) => !c.tests[t]);
    const missT = availNeed.filter((t) => !E.tests[t]);
    let tf = availNeed.length ? (availNeed.length - missT.length) / availNeed.length : 1;
    tf -= 0.15 * extraT.length;
    total += sec('Pemeriksaan penunjang', tf, W.ts, [
      availNeed.length ? availNeed.length - missT.length + '/' + availNeed.length + ' pemeriksaan yang diperlukan dilakukan.' : 'Tidak ada pemeriksaan penunjang wajib untuk kasus ini.',
      missT.length ? 'Seharusnya diperiksa: ' + missT.map((t) => MED_TESTS[t].name).join(', ') + '.' : '',
      extraT.length ? 'Tidak perlu (pemborosan): ' + extraT.map((t) => MED_TESTS[t].name).join(', ') + '.' : '',
      unavail.length ? 'Di fasilitas yang lebih lengkap juga diperlukan: ' + unavail.map((t) => MED_TESTS[t].name).join(', ') + '.' : '',
    ]);
    const dxOk = E.dx === c.dx[0];
    total += sec('Diagnosis', dxOk ? 1 : 0, W.dx, ['Pilihanmu: ' + (E.dx || '—') + '.', dxOk ? '' : 'Diagnosis tepat: ' + c.dx[0] + '.']);
    const rx = this.caseRules(c, 'rx');
    const txr = this.caseRules(c, 'tx');
    const needs = rx.need.map((x) => ({ k: 'rx', alts: Array.isArray(x) ? x : [x] })).concat(txr.need.map((x) => ({ k: 'tx', alts: Array.isArray(x) ? x : [x] })));
    const has = (nd) => nd.alts.some((a) => (nd.k === 'rx' ? E.rx : E.tx).includes(a));
    const missing = needs.filter((nd) => !has(nd));
    const badRx = E.rx.filter((d) => rx.bad[d]);
    const badTx = E.tx.filter((p) => txr.bad[p]);
    const okRx = new Set(flatIds(rx.need).concat(rx.ok));
    const okTx = new Set(flatIds(txr.need).concat(txr.ok));
    const extraRx = E.rx.filter((d) => !okRx.has(d) && !rx.bad[d]);
    const extraTx = E.tx.filter((p) => !okTx.has(p) && !txr.bad[p]);
    let xf = needs.length ? (needs.length - missing.length) / needs.length : 1;
    xf -= 0.35 * (badRx.length + badTx.length) + 0.1 * (extraRx.length + extraTx.length);
    const nameAlt = (nd) => nd.alts.map((a) => (nd.k === 'rx' ? medDrugName(a) : medProcName(a))).join(' / ');
    total += sec('Terapi & tindakan', xf, W.tx, [
      needs.length ? needs.length - missing.length + '/' + needs.length + ' terapi utama tepat.' : 'Tidak ada obat/tindakan wajib.',
      missing.length ? 'Kurang: ' + missing.map(nameAlt).join('; ') + '.' : '',
      ...badRx.map((d) => '⚠ ' + medDrugName(d) + ': ' + rx.bad[d]),
      ...badTx.map((p) => '⚠ ' + medProcName(p) + ': ' + txr.bad[p]),
      extraRx.length || extraTx.length ? 'Tidak diperlukan (polifarmasi): ' + extraRx.map(medDrugName).concat(extraTx.map(medProcName)).join(', ') + '.' : '',
    ]);
    const D = this.correctDispo(c);
    const dpOk = D.ok.has(E.dispo);
    let dpFrac = dpOk ? 1 : 0;
    let spLine = '';
    const SP = specialistFor(c, pt.age < 12);
    if (dpOk && E.dispo === 'rujuk') {
      const spOk = !!E.spes && SP.ok.has(E.spes);
      if (!spOk) dpFrac = 0.6;
      spLine = 'Tujuan rujukan: ' + (E.spes || '— tidak dipilih —') + (spOk ? ' ✓' : ' — yang tepat: ' + SP.main + ' (' + MED_SPES[SP.main] + ').');
    }
    total += sec('Disposisi', dpFrac, W.dp, ['Pilihanmu: ' + (E.dispo ? MED_DISPO[E.dispo].name : '—') + '.', dpOk ? '' : 'Seharusnya: ' + MED_DISPO[D.main].name + D.note + '.', spLine, c.dispoWhy || '']);
    let score = Math.round(clamp(total, 0, 100));
    const harm = badRx.length + badTx.length;
    const caps = [];
    if (E.hint) {
      score = Math.round(score * 0.85);
      caps.push('Mode belajar (petunjuk aktif): nilai akhir −15%. Coba kasus serupa tanpa petunjuk untuk nilai penuh.');
    }
    if (harm && score > 79) {
      score = 79;
      caps.push('Nilai maksimal B karena ada obat/tindakan yang berbahaya atau kontraindikasi.');
    }
    if (!dxOk && score > 64) {
      score = 64;
      caps.push('Nilai maksimal C karena diagnosis kerja tidak tepat.');
    }
    const rxMissing = missing.filter((m) => m.k === 'rx').length;
    return {
      score, grade: gradeOf(score), secs, dxOk, dpOk, triOk, dispoMain: D.main, caps,
      rasional: !badRx.length && !extraRx.length && !rxMissing && E.rx.length > 0,
      harm,
    };
  },

  emrFinish(pt) {
    if (pt.drill) return this.drillFinish(pt);
    const c = this.caseOf(pt);
    const st = this.st;
    const E = pt.emr;
    const igd = c.unit === 'igd';
    this.closePanel(true);
    this.emrTime(pt, EMR_TIME.finish);
    const res = this.scoreCase(pt);
    pt.result = res;
    const b = this.buffs();
    const repBonus = 1 + Math.min(0.5, st.rep / 400);
    const bill = Object.keys(E.tests).filter((t) => c.tests[t]).reduce((s, t) => s + MED_TESTS[t].cost, 0);
    const fee = (igd ? 50 : 30) + bill * 0.5;
    const evm = this.eventMods();
    const coins = Math.round(fee * res.grade.mult * (1 + b.coin) * repBonus * (1 + evm.coin));
    const xp = Math.round(((igd ? 30 : 20) + ((igd ? 45 : 30) * res.score) / 100) * (1 + b.xp) * (1 + evm.xp));
    let rep = res.grade.rep;
    if (evm.repA && (res.grade.g === 'S' || res.grade.g === 'A')) rep += evm.repA;
    if (E.dispo === 'pulang' && res.dispoMain !== 'pulang') rep -= 2;
    if (res.harm) rep -= 1;
    res.coins = coins;
    res.xp = xp;
    res.rep = rep;
    st.rep = clamp(st.rep + rep, 0, 999);
    this.addCoins(coins, false);
    this.gainXP(xp);
    st.today.cases++;
    st.stats.cases++;
    this.questEvent('cases', 1);
    this.questEvent('earn', coins);
    if (res.dxOk) {
      st.today.dxOk++;
      st.stats.dxOk++;
      this.questEvent('dx', 1);
    }
    if (res.grade.g === 'S' || res.grade.g === 'A') {
      st.stats.gradeA++;
      this.questEvent('grade', 1);
    }
    if (res.rasional) this.questEvent('rasional', 1);
    if (igd) {
      st.today.igd++;
      st.stats.igd++;
      this.questEvent('igd', 1);
      if (res.triOk) this.questEvent('triase', 1);
    }
    if (E.dispo === 'rujuk') st.stats.rujuk++;
    st.log.unshift({ d: st.day, c: c.id, g: res.grade.g, s: res.score, u: c.unit, n: pt.name, h: E.hint ? 1 : 0 });
    if (st.log.length > 60) st.log.length = 60;
    const prevBest = st.seen[c.id];
    st.seen[c.id] = Math.max(st.seen[c.id] || 0, res.score);
    this.achEvent('case', { grade: res.grade.g, time: st.time % 1440, igd });
    this.maybeGift(pt, res);
    if (PCL_BRIDGE && typeof PCL_BRIDGE.onCaseDone === 'function') {
      try {
        res.mpXp = PCL_BRIDGE.onCaseDone({ mp: c.mp, caseId: c.id, score: res.score, grade: res.grade.g, unit: c.unit, settings: this.settings, repeat: prevBest != null, improved: prevBest != null && res.score > prevBest }) || 0;
      } catch (e) {
        console.error('[Pixel Clinic] onCaseDone', e);
      }
    }
    this.audio.play(res.score >= 65 ? 'heal' : 'error');
    setTimeout(() => this.audio.play('coin'), 380);
    const x = isoX(pt.a, pt.b);
    const y = isoY(pt.a, pt.b, 20);
    if (res.score >= 65) for (let i = 0; i < 6; i++) this.spawnParticle('heart', x + rand(-8, 8), y + rand(-6, 2));
    for (let i = 0; i < 4; i++) this.spawnParticle('coin', x, y);
    this.floatText('+' + coins + ' KOIN', '#ffd84d', x, y - 10);
    this.floatText('+' + xp + ' XP', '#c9a7ff', x, y - 2, 0.25);
    this.dischargeFlow(pt);
    if (st.tutorial < 3) st.tutorial = 3;
    this.requestSave();
    this.openDebrief(pt, c, res);
  },

  /* ====================== PEMBAHASAN KASUS ====================== */
  openDebrief(pt, c, res) {
    this.openPanel(
      'debrief', 'Pembahasan Kasus', 'book',
      (b) => {
        this.feedback61(b,pt,c,res);
        /* --- nilai & hadiah --- */
        const hero = h('div', 'pcl-db-hero');
        const md = h('div', 'pcl-db-medal', res.grade.g);
        md.style.setProperty('--g', res.grade.col);
        hero.appendChild(md);
        const info = h('div', 'pcl-card-info');
        const sc = h('div', 'pcl-db-score');
        const num = h('span', null, String(res.score));
        sc.append(num, h('small', null, ' / 100'));
        info.appendChild(sc);
        info.appendChild(h('div', 'pcl-db-gtxt', res.grade.text));
        info.appendChild(h('div', 'pcl-db-meta', pt.name + ' · ' + ageText(pt) + ' · ' + (c.unit === 'igd' ? 'IGD' : 'Poli Umum') + (res.drill ? (pt.homeVisit ? ' · Kunjungan rumah' : ' · Latihan langsung') : '')));
        const rw = h('div', 'pcl-db-rewards');
        if (!res.drill || pt.homeVisit) rw.appendChild(h('span', 'pcl-db-rw', '🪙 +' + res.coins + ' koin'));
        rw.appendChild(h('span', 'pcl-db-rw', '✨ +' + res.xp + ' XP'));
        if (!res.drill) rw.appendChild(h('span', 'pcl-db-rw', '⭐ reputasi ' + (res.rep >= 0 ? '+' : '') + res.rep));
        if (res.mpXp) rw.appendChild(h('span', 'pcl-db-rw pcl-mp', '🎓 +' + res.mpXp + ' XP belajar MedPro'));
        info.appendChild(rw);
        hero.appendChild(info);
        b.appendChild(hero);
        // hitung naik (dimatikan bila gerak dikurangi)
        if (!this.root.classList.contains('pcl-calm') && res.score > 0) {
          const t0 = performance.now();
          const tick = (t) => {
            const k = Math.min(1, (t - t0) / 700);
            num.textContent = String(Math.round(res.score * (1 - Math.pow(1 - k, 3))));
            if (k < 1 && num.isConnected) requestAnimationFrame(tick);
          };
          num.textContent = '0';
          requestAnimationFrame(tick);
        }
        if (res.caps && res.caps.length) {
          const cp = h('div', 'pcl-db-caps');
          for (const cap of res.caps) cp.appendChild(h('div', null, '⚠ ' + cap));
          b.appendChild(cp);
        }
        /* --- ringkasan per langkah --- */
        const bars = h('div', 'pcl-db-bars');
        for (const s of res.secs) {
          const fr = s.w ? s.pts / s.w : 1;
          const bx = h('div', 'pcl-db-bar');
          const hd = h('div', 'pcl-db-bar-h');
          hd.append(h('span', null, s.name), h('span', null, s.pts + '/' + s.w));
          const tr = h('div', 'pcl-db-track');
          const fl = h('div', 'pcl-db-fill');
          fl.style.width = Math.round(Math.max(0, Math.min(1, fr)) * 100) + '%';
          fl.style.setProperty('--c', fr >= 0.8 ? '#3fae6a' : fr >= 0.5 ? '#e0a83a' : '#d9534a');
          tr.appendChild(fl);
          bx.append(hd, tr);
          bars.appendChild(bx);
        }
        b.appendChild(bars);
        /* --- yang perlu diperbaiki --- */
        const fixes = [];
        for (const s of res.secs) if (s.pts < s.w) for (const l of s.lines.slice(1)) if (l && !/ ✓$/.test(l)) fixes.push(l);
        const fx = h('div', 'pcl-db-fix' + (fixes.length ? '' : ' pcl-allgood'));
        fx.appendChild(h('div', 'pcl-strong', fixes.length ? '🔧 Yang perlu diperbaiki' : '🎉 Semua langkah sudah tepat!'));
        if (fixes.length) {
          const ul = h('ul');
          for (const l of fixes.slice(0, 8)) ul.appendChild(h('li', l.startsWith('⚠') ? 'pcl-bad' : null, l));
          fx.appendChild(ul);
        }
        b.appendChild(fx);
        b.appendChild(this.caseHeadNote(c));
        this.kxKeyBox(b, pt, c);
        /* --- rincian per langkah (bisa dibuka) --- */
        b.appendChild(h('div', 'pcl-sub', 'Rincian penilaian'));
        for (const s of res.secs) {
          const d = h('details', 'pcl-db-det');
          if (s.pts < s.w * 0.8) d.open = true;
          const sm = h('summary');
          sm.append(h('span', null, s.name), h('span', 'pcl-db-pts', s.pts + ' / ' + s.w));
          d.appendChild(sm);
          const bd = h('div', 'pcl-db-det-b');
          for (const l of s.lines) bd.appendChild(h('div', l.startsWith('⚠') ? 'pcl-bad' : null, l));
          d.appendChild(bd);
          b.appendChild(d);
        }
        this.caseLearnBox(b, c);
        const row = h('div', 'pcl-row pcl-end pcl-wrap');
        if (res.drill && !pt.homeVisit) row.appendChild(this.btn('Ulangi latihan', 'pcl-btn-ghost', () => this.drillCase(c.id), 'clip'));
        else
          row.appendChild(this.btn('Latih lagi nanti', 'pcl-btn-ghost', () => {
            this.practiceQueue = (this.practiceQueue || []).filter((x) => x !== c.id).concat([c.id]);
            this.toast('Kasus "' + c.name + '" dimasukkan ke antrean latihan.', 'good');
          }, 'clip'));
        if (mpHas('disease') || this.medProPlugin()) row.appendChild(this.btn('Buka di MedPro', 'pcl-btn-ghost', () => this.openMedPro(c), 'book'));
        const waiting = !res.drill && c.unit !== 'igd' && this.patients.some((p) => p.state === 'wait' && p.unit === 'poli');
        if (waiting)
          row.appendChild(this.btn('Panggil pasien berikutnya', 'pcl-btn-primary', () => {
            this.closePanel();
            this.callNext();
          }));
        row.appendChild(this.btn(waiting ? 'Tutup' : 'Lanjut', waiting ? 'pcl-btn-ghost' : 'pcl-btn-primary', () => this.closePanel()));
        b.appendChild(row);
      },
      { wide: true, cls: 'pcl-doc' }
    );
  },

  /** Kotak ringkas penyakit: nama, ICD, tingkat SKDI/SKD 2026, sistem, sumber kasus. */
  caseHeadNote(c) {
    const dz = h('div', 'pcl-note pcl-note-col');
    dz.appendChild(h('div', 'pcl-strong', c.name + ' (' + c.icd + ')'));
    const tags = h('div', 'pcl-row pcl-wrap pcl-tagrow');
    const lv = caseLevel(c);
    const L = MED_LEVELS[lv];
    if (L) {
      const t = h('span', 'pcl-tag pcl-lv', L.name);
      t.style.background = L.col;
      t.title = L.desc;
      tags.appendChild(t);
    }
    if (c.skd) tags.appendChild(h('span', 'pcl-tag', 'SKD 2026: ' + (c.skd === 'T' ? 'Tuntas' : c.skd === 'R' ? 'Awal & rujuk' : 'Tuntas/rujuk')));
    tags.appendChild(h('span', 'pcl-tag', MED_SYS[caseSys(c)] || caseSys(c)));
    if (c.unit === 'igd' && c.triase) tags.appendChild(h('span', 'pcl-tag', 'Triase: ' + MED_TRIASE[c.triase].name));
    tags.appendChild(h('span', 'pcl-tag pcl-tag-src', c.gen ? 'Kasus otomatis (database MedPro)' : 'Kasus kurasi'));
    if (!c.tinjau) tags.appendChild(h('span', 'pcl-tag', 'Belum diverifikasi dokter'));
    dz.appendChild(tags);
    if (L) dz.appendChild(h('div', 'pcl-small pcl-muted', L.desc + '.'));
    return dz;
  },

  /** Resep standar, poin pembelajaran, dan tautan "Pelajari di MedPro". */
  caseLearnBox(b, c) {
    if (c.rxMp && c.rxMp.length) {
      b.appendChild(h('div', 'pcl-sub', 'Resep panduan MedPro' + (c.rxLabel ? ' — ' + c.rxLabel : '')));
      const rx = h('div', 'pcl-rxbox');
      for (const it of c.rxMp) {
        const line = h('div', 'pcl-rx-r', 'R/ ' + it[0]);
        if (it[2] && mpHas('drug')) {
          const l = h('button', 'pcl-mplink', 'ⓘ');
          l.title = 'Buka obat di MedPro';
          l.addEventListener('click', () => mpOpen('drug', it[2]));
          line.appendChild(l);
        }
        rx.appendChild(line);
        rx.appendChild(h('div', 'pcl-rx-s', 'S ' + String(it[1]).replace(/^S\s+/, '')));
      }
      if (c.rxNote) rx.appendChild(h('div', 'pcl-rx-note', c.rxNote));
      b.appendChild(rx);
    }
    if (c.edu && c.edu.length) {
      b.appendChild(h('div', 'pcl-sub', 'Poin pembelajaran'));
      const ul = h('ul', 'pcl-list pcl-edu');
      for (const e of c.edu) ul.appendChild(h('li', null, e));
      b.appendChild(ul);
    }
    if (!mpHas('disease')) return;
    b.appendChild(h('div', 'pcl-sub', 'Pelajari di MedPro'));
    const wrap = h('div', 'pcl-chips pcl-mpchips');
    const chip = (label, fn, cls) => {
      const t = this.btn(label, 'pcl-chip-btn pcl-mpchip' + (cls ? ' ' + cls : ''), fn);
      wrap.appendChild(t);
    };
    chip('📖 ' + c.name, () => mpOpen('disease', c.mp), 'pcl-mpchip-main');
    // 5.13: catatan RemNote/flashcard pemain untuk penyakit ini
    try { if (mpHas('rn') && PCL_BRIDGE.rnHas && PCL_BRIDGE.rnHas(c.mp)) chip('📒 Catatanku', () => mpOpen('rn', c.mp), 'pcl-mpchip-rn'); } catch (e) { /* tanpa catatan */ }
    if (mpHas('cards')) chip('🗂️ Flashcard', () => mpOpen('cards', c.mp), 'pcl-mpchip-rn');
    const keyPf = Object.keys(c.pf || {}).filter((k) => c.pf[k][1] && MED_PF[k]);
    for (const k of keyPf) chip('🩺 PF: ' + MED_PF[k].name, () => mpOpenPf(k));
    const procs = flatIds((c.tx && c.tx.need) || []).filter((p) => MED_PROCS[p] && MED_PROCS[p][2]);
    for (const p of procs) chip('✋ ' + MED_PROCS[p][0], () => mpOpenProcLink(MED_PROCS[p][2]));
    const drugs = flatIds((c.rx && c.rx.need) || []).filter((d, i, a) => MED_DRUGS[d] && a.indexOf(d) === i).slice(0, 4);
    for (const d of drugs) chip('💊 ' + medDrugName(d), () => mpOpen('drug', MED_DRUG_MAP[d] ? MED_DRUG_MAP[d][0] : d));
    for (const opt of c.dx.slice(1)) {
      const id = c.dxLinks && c.dxLinks[opt];
      if (id) chip('↔ ' + medSplitDx(opt).name, () => mpOpen('disease', id), 'pcl-mpchip-ddx');
    }
    b.appendChild(wrap);
    // 5.0: sinkron progres belajar MedPro — tandai penyakit ini "sudah dipelajari" (progres per sistem di MedPro)
    if (PCL_BRIDGE && typeof PCL_BRIDGE.learned === 'function' && c.mp) {
      const lr = h('div', 'pcl-row pcl-wrap pcl-learnrow');
      const draw = () => {
        clearEl(lr);
        const on = !!PCL_BRIDGE.learned(c.mp);
        lr.appendChild(h('span', 'pcl-small ' + (on ? 'pcl-good' : 'pcl-muted'), on ? '✓ Sudah ditandai "dipelajari" di MedPro.' : 'Sudah paham materinya?'));
        lr.appendChild(this.btn(on ? 'Batalkan tanda' : '✓ Tandai dipelajari di MedPro', on ? 'pcl-btn-ghost pcl-btn-sm' : 'pcl-btn-ok pcl-btn-sm', () => {
          PCL_BRIDGE.setLearned(c.mp, !on);
          this.audio.play(on ? 'click' : 'coin');
          draw();
        }));
      };
      draw();
      b.appendChild(lr);
    }
  },

  /* ====================== VISITE RAWAT INAP ====================== */
  openVisite(w) {
    const c = PCL_CASE_BY_ID[w.caseId];
    if (!c) return;
    const need = (c.inap && c.inap.days) || 2;
    const course = (c.inap && c.inap.course) || [];
    const ready = w.day >= need - 1;
    this.openPanel(
      'visite', 'Visite Rawat Inap', 'bed',
      (b) => {
        const head = h('div', 'pcl-emr-head');
        const av = makeCanvas(18, 30);
        av.getContext('2d').drawImage(getCharSprite(w.look, 'down', 0, '').canvas, 0, 0);
        av.className = 'pcl-emr-av';
        const info = h('div', 'pcl-card-info');
        info.append(
          h('div', 'pcl-pt-name', w.name),
          h('div', 'pcl-pt-meta', (w.sex === 'L' ? 'Laki-laki' : 'Perempuan') + ' • ' + ageText(w) + ' • ' + wardBedLabel(w.bed) + ' • dirawat sejak hari ' + w.admit),
          h('div', 'pcl-cc', 'Dx: ' + c.name + ' (' + c.icd + ')')
        );
        head.append(av, info);
        b.appendChild(head);
        const note = h('div', 'pcl-note pcl-note-col');
        note.appendChild(h('div', 'pcl-strong', 'CPPT — Hari rawat ke-' + (w.day + 1) + ' dari ±' + need));
        note.appendChild(h('div', null, course[Math.min(w.day, course.length - 1)] || (ready ? 'Keluhan membaik, tanda vital stabil, toleransi makan baik — layak pulang.' : 'Klinis membaik bertahap, terapi dilanjutkan, tanda vital dalam pemantauan.')));
        if (w.missed) note.appendChild(h('div', 'pcl-bad pcl-small', 'Catatan: ' + w.missed + ' hari tidak divisite (reputasi turun).'));
        b.appendChild(note);
        pc6.ward63(this,b,w);
        if (w.visited) {
          b.appendChild(h('p', 'pcl-p pcl-good', 'Pasien sudah divisite hari ini. Kembali besok pagi.'));
          const row = h('div', 'pcl-row pcl-end');
          if (mpHas('disease') || this.medProPlugin()) row.appendChild(this.btn('Buka di MedPro', 'pcl-btn-ghost', () => this.openMedPro(c), 'book'));
          row.appendChild(this.btn('Tutup', 'pcl-btn-ok', () => this.closePanel()));
          b.appendChild(row);
          return;
        }
        b.appendChild(h('div', 'pcl-sub', 'Keputusan visite (−' + EN_COST.visite + ' energi)'));
        const row = h('div', 'pcl-row pcl-wrap');
        row.append(
          this.btn('Lanjutkan terapi & observasi', 'pcl-btn-ghost', () => this.visiteDecide(w, 'lanjut'), 'clip'),
          this.btn('Pulangkan (KRS)', 'pcl-btn-ok', () => this.visiteDecide(w, 'pulang'), 'house')
        );
        b.appendChild(row);
      },
      { cls: 'pcl-doc' }
    );
  },

  visiteDecide(w, act) {
    const st = this.st;
    const c = PCL_CASE_BY_ID[w.caseId];
    const need = (c.inap && c.inap.days) || 2;
    const ready = w.day >= need - 1;
    if (!this.useEnergy(EN_COST.visite)) return;
    w.visited = true;
    st.stats.visite++;
    this.questEvent('visite', 1);
    const b = this.buffs();
    if (act === 'pulang') {
      if (!ready) {
        st.rep = Math.max(0, st.rep - 2);
        this.audio.play('error');
        this.closePanel(true);
        this.toast(w.name + ' belum layak pulang — klinis belum stabil. Reputasi −2. Lanjutkan terapi besok.', 'bad');
        this.requestSave();
        return;
      }
      const coins = Math.round((40 + 15 * (w.day + 1)) * (1 + b.coin));
      this.addCoins(coins, false);
      this.questEvent('earn', coins);
      this.gainXP(Math.round(25 * (1 + b.xp)));
      st.rep = Math.min(999, st.rep + 2);
      st.stats.discharged++;
      const history=pc6.j63(this).archive;
      history.unshift({name:w.name,day:st.day,diagnosis:PCL_CASE_BY_ID[w.caseId]?.name||'',notes:pc6.copy(w.notes63||[])});
      history.splice(30);
      st.ward = st.ward.filter((x) => x !== w);
      const o = this.spotObj('inap', w.bed);
      const pt = this.makePatient(c, 'inap', o ? o.a + 0.5 : 1.5, o ? o.b + 2.5 : 3.5);
      pt.name = w.name;
      pt.age = w.age;
      pt.sex = w.sex;
      pt.look = Object.assign({}, w.look, { mood: 'happy', sick: '' });
      this.patients.push(pt);
      this.leave(pt, 'pulang');
      this.audio.play('heal');
      this.closePanel(true);
      this.toast(w.name + ' pulang sehat (KRS)! +' + coins + ' koin, +25 XP, reputasi +2', 'good');
    } else {
      w.day++;
      this.closePanel(true);
      if (ready) {
        st.rep = Math.max(0, st.rep - 1);
        this.audio.play('error');
        this.toast(w.name + ' sebenarnya sudah layak pulang — rawat inap diperpanjang tanpa indikasi (reputasi −1).', 'bad');
      } else {
        const coins = Math.round(15 * (1 + b.coin));
        this.addCoins(coins, false);
        this.gainXP(8);
        this.audio.play('quest');
        this.toast('Visite selesai: terapi ' + w.name + ' dilanjutkan. +' + coins + ' koin', 'good');
      }
    }
    this.requestSave();
  },

  /* ====================== BUKU KASUS ====================== */
  openLogbook(tab) {
    if (tab) this._logTab = tab;
    if (!this._logTab) this._logTab = 'koleksi';
    if (!this._logF) this._logF = { q: '', sys: '', lv: '', only: '', n: 40 };
    this.openPanel(
      'log', 'Buku Kasus', 'book',
      (b, pnl) => {
        const st = this.st;
        const F = this._logF;
        const seenN = PCL_CASES.filter((c) => st.seen[c.id] != null).length;
        const grid = h('div', 'pcl-stats');
        const stat = (icon, label, val) => {
          const c = h('div', 'pcl-stat');
          c.append(iconEl(icon, 22), h('div', 'pcl-stat-val', String(val)), h('div', 'pcl-stat-lbl', label));
          grid.appendChild(c);
        };
        stat('book', 'Kasus dikuasai', seenN + '/' + PCL_CASES.length);
        stat('heart', 'Total ditangani', st.stats.cases);
        stat('check', 'Diagnosis tepat', st.stats.dxOk);
        stat('star', 'Nilai A/S', st.stats.gradeA);
        b.appendChild(grid);
        // 5.0: pasien harian (sama di beranda MedPro) — bonus XP belajar sekali sehari
        const DY = PCL_BRIDGE && typeof PCL_BRIDGE.daily === 'function' ? PCL_BRIDGE.daily() : null;
        const dc = DY && PCL_CASE_BY_ID[DY.caseId];
        if (dc) {
          const dn = h('div', 'pcl-note pcl-daily');
          const lv = caseLevel(dc), sy = caseSys(dc);
          dn.appendChild(h('div', 'pcl-grow', '🎯 Pasien harian — ' + (MED_SYS[sy] || sy) + ' • ' + (MED_LEVELS[lv] ? MED_LEVELS[lv].name : lv) + (DY.done ? ' • ✓ selesai hari ini (nilai ' + DY.score + ')' : ' • bonus +' + DY.bonus + ' XP belajar') + (DY.streak > 1 ? ' • 🔥 ' + DY.streak + ' hari beruntun' : '')));
          if (!DY.done) dn.appendChild(this.btn('Latih', 'pcl-btn-ok pcl-btn-sm', () => {
            this.closePanel(true);
            if (this.canPracticeInWorld(dc)) this.practiceCase(dc.id);
            else {
              this.drillCase(dc.id);
              this.toast('Pasien harian dibuka sebagai Latihan langsung (fasilitas belum memadai).');
            }
          }, 'play'));
          b.appendChild(dn);
        }
        const tabs = h('div', 'pcl-tabs');
        for (const [k, n] of [['koleksi', 'Koleksi penyakit'], ['statistik', 'Kompetensi'], ['fokus', 'Fokus belajar'], ['riwayat', 'Riwayat']]) {
          tabs.appendChild(
            this.btn(n, 'pcl-tab' + (this._logTab === k ? ' pcl-on' : ''), () => {
              this._logTab = k;
              pnl.refresh();
              pnl.body.scrollTop = 0;
            })
          );
        }
        b.appendChild(tabs);
        if (this._logTab === 'riwayat') return this.logRiwayat(b);
        if (this._logTab === 'statistik') return this.logStats(b);
        if (this._logTab === 'fokus') return this.logFokus(b, pnl);
        /* --- koleksi: cari & saring --- */
        const tools = h('div', 'pcl-row pcl-wrap');
        const inp = h('input', 'pcl-search');
        inp.type = 'search';
        inp.placeholder = 'Cari penyakit / ICD-10…';
        inp.value = F.q;
        inp.addEventListener('keydown', (e) => e.stopPropagation());
        tools.appendChild(inp);
        b.appendChild(tools);
        const chipRow = (items, cur, set) => {
          const r = h('div', 'pcl-tabs pcl-tabs-wrap pcl-cats');
          for (const [k, n] of items) r.appendChild(this.btn(n, 'pcl-tab pcl-tab-sm' + (cur === k ? ' pcl-on' : ''), () => { set(k); F.n = 40; pnl.refresh(); }));
          b.appendChild(r);
        };
        chipRow([['', 'Semua sistem']].concat(Object.keys(MED_SYS).map((k) => [k, MED_SYS[k]])), F.sys, (k) => (F.sys = k));
        chipRow([['', 'Semua tingkat'], ['4A', 'SKDI 4A'], ['3A', 'SKDI 3A'], ['3B', 'SKDI 3B'], ['new', 'Belum ditangani'], ['low', 'Nilai < B']], F.lv || F.only, (k) => {
          if (k === 'new' || k === 'low') { F.only = F.only === k ? '' : k; F.lv = ''; } else { F.lv = k; F.only = ''; }
        });
        const listWrap = h('div');
        b.appendChild(listWrap);
        const render = () => {
          clearEl(listWrap);
          const q = F.q.trim().toLowerCase();
          const list = PCL_CASES.filter((c) => {
            if (F.sys && caseSys(c) !== F.sys) return false;
            if (F.lv && caseLevel(c) !== F.lv) return false;
            if (F.only === 'new' && st.seen[c.id] != null) return false;
            if (F.only === 'low' && !(st.seen[c.id] != null && st.seen[c.id] < 65)) return false;
            if (q && !(c.name.toLowerCase().includes(q) || String(c.icd).toLowerCase().includes(q) || c.mp.includes(q))) return false;
            return true;
          }).sort((a, z) => (a.unit === z.unit ? a.name.localeCompare(z.name) : a.unit === 'poli' ? -1 : 1));
          listWrap.appendChild(h('div', 'pcl-muted pcl-small', list.length + ' kasus' + (list.length > F.n ? ' — menampilkan ' + F.n : '') + '. Isi kasus belum diverifikasi dokter.'));
          const cg = h('div', 'pcl-casegrid');
          for (const c of list.slice(0, F.n)) {
            const seen = st.seen[c.id] != null;
            const card = h('button', 'pcl-casecard' + (seen ? '' : ' pcl-unseen'));
            let gb;
            if (seen) {
              const g = gradeOf(st.seen[c.id]);
              gb = h('span', 'pcl-grade-s', g.g);
              gb.style.background = g.col;
            } else {
              gb = h('span', 'pcl-grade-s pcl-grade-q', caseLevel(c));
              gb.style.background = (MED_LEVELS[caseLevel(c)] || {}).col || '#9aa3ae';
            }
            card.append(gb, h('span', 'pcl-case-name', c.name), h('span', 'pcl-muted pcl-small', c.icd + ' • ' + (c.unit === 'igd' ? 'IGD' : 'Poli') + (c.gen ? '' : ' • kurasi')));
            card.addEventListener('click', () => this.openCaseCard(c));
            cg.appendChild(card);
          }
          listWrap.appendChild(cg);
          if (list.length > F.n) listWrap.appendChild(this.btn('Tampilkan lebih banyak', 'pcl-btn-ghost pcl-btn-sm', () => { F.n += 60; render(); }));
          if (!list.length) listWrap.appendChild(h('p', 'pcl-p pcl-muted', 'Tidak ada kasus yang cocok.'));
        };
        inp.addEventListener('input', () => { F.q = inp.value; F.n = 40; render(); });
        render();
      },
      { wide: true }
    );
  },

  logRiwayat(b) {
    const st = this.st;
    if (!st.log.length) b.appendChild(h('p', 'pcl-p pcl-muted', 'Belum ada kasus yang diselesaikan.'));
    const list = h('div', 'pcl-col');
    for (const L of st.log.slice(0, 40)) {
      const c = PCL_CASE_BY_ID[L.c];
      if (!c) continue;
      const row = h('div', 'pcl-logrow');
      const g = h('span', 'pcl-grade-s', L.g);
      g.style.background = (GRADES.find((x) => x.g === L.g) || GRADES[4]).col;
      row.append(g, h('span', 'pcl-strong', c.name), h('span', 'pcl-muted pcl-small', 'Hari ' + L.d + ' • ' + (L.n || '') + ' • ' + L.s + '/100' + (L.l ? ' • latihan langsung' : '') + (L.h ? ' • 💡 dengan petunjuk' : '')));
      row.addEventListener('click', () => this.openCaseCard(c));
      list.appendChild(row);
    }
    b.appendChild(list);
  },

  /** Kompetensi per sistem & tingkat SKDI. */
  logStats(b) {
    const st = this.st;
    const agg = (filter) => {
      const cs = PCL_CASES.filter(filter);
      const seen = cs.filter((c) => st.seen[c.id] != null);
      const avg = seen.length ? Math.round(seen.reduce((a, c) => a + st.seen[c.id], 0) / seen.length) : 0;
      return { n: cs.length, s: seen.length, avg };
    };
    const tbl = (title, rows) => {
      b.appendChild(h('div', 'pcl-sub', title));
      const box = h('div', 'pcl-col pcl-statlist');
      for (const [name, a, onTap] of rows) {
        const row = h('button', 'pcl-statrow');
        const pct = a.n ? Math.round((a.s / a.n) * 100) : 0;
        const bar = h('div', 'pcl-bar pcl-sec-bar');
        const fill = h('div', 'pcl-fill');
        fill.style.width = pct + '%';
        fill.style.background = a.avg >= 80 ? '#5fcf62' : a.avg >= 65 ? '#5aa7ee' : a.s ? '#ffd84d' : '#c9c4d8';
        bar.appendChild(fill);
        const hd = h('div', 'pcl-row pcl-between');
        hd.append(h('span', 'pcl-strong', name), h('span', 'pcl-small', a.s + '/' + a.n + ' kasus' + (a.s ? ' • rata-rata ' + a.avg : '')));
        row.append(hd, bar);
        if (onTap) row.addEventListener('click', onTap);
        box.appendChild(row);
      }
      b.appendChild(box);
    };
    const all = agg(() => true);
    b.appendChild(h('p', 'pcl-p', 'Cakupan kasus: ' + all.s + ' dari ' + all.n + ' penyakit SKDI tingkat 4A, 3A, dan 3B (' + (all.n ? Math.round((all.s / all.n) * 100) : 0) + '%). Ketuk baris untuk melihat kasusnya.'));
    const go = (sys, lv) => () => {
      this._logF = { q: '', sys: sys || '', lv: lv || '', only: '', n: 40 };
      this._logTab = 'koleksi';
      this.openLogbook();
    };
    tbl('Per tingkat kemampuan', ['4A', '3A', '3B'].map((l) => [MED_LEVELS[l].name + ' — ' + MED_LEVELS[l].desc, agg((c) => caseLevel(c) === l), go('', l)]));
    tbl('Per sistem organ', Object.keys(MED_SYS).map((k) => [MED_SYS[k], agg((c) => caseSys(c) === k), go(k, '')]).filter((r) => r[1].n));
  },

  /** Fokus belajar: sistem & tingkat yang lebih sering datang sebagai pasien. */
  logFokus(b, pnl) {
    const st = this.st;
    if (!st.focus) st.focus = { sys: [], lv: [], src: 'all', unseen: false };
    const F = st.focus;
    b.appendChild(h('p', 'pcl-p', 'Pilih sistem organ dan tingkat SKDI yang ingin dilatih. Pasien baru di Poli & IGD hanya datang dari pilihan ini (bila kosong: semua kasus).'));
    const toggle = (arr, k) => {
      const i = arr.indexOf(k);
      if (i >= 0) arr.splice(i, 1);
      else arr.push(k);
      this.requestSave();
      pnl.refresh();
    };
    b.appendChild(h('div', 'pcl-sub', 'Sistem organ'));
    const r1 = h('div', 'pcl-chips');
    for (const k in MED_SYS) r1.appendChild(this.btn(MED_SYS[k], 'pcl-chip-btn' + (F.sys.includes(k) ? ' pcl-on' : ''), () => toggle(F.sys, k)));
    b.appendChild(r1);
    b.appendChild(h('div', 'pcl-sub', 'Tingkat kemampuan SKDI'));
    const r2 = h('div', 'pcl-chips');
    for (const k of ['4A', '3A', '3B']) r2.appendChild(this.btn(MED_LEVELS[k].name + ' — ' + MED_LEVELS[k].desc, 'pcl-chip-btn' + (F.lv.includes(k) ? ' pcl-on' : ''), () => toggle(F.lv, k)));
    b.appendChild(r2);
    b.appendChild(h('div', 'pcl-sub', 'Sumber kasus'));
    const r3 = h('div', 'pcl-chips');
    for (const [k, n] of [['all', 'Semua'], ['kurasi', 'Kasus kurasi saja'], ['otomatis', 'Kasus otomatis saja']]) r3.appendChild(this.btn(n, 'pcl-chip-btn' + (F.src === k ? ' pcl-on' : ''), () => { F.src = k; this.requestSave(); pnl.refresh(); }));
    r3.appendChild(this.btn('Hanya yang belum pernah ditangani', 'pcl-chip-btn' + (F.unseen ? ' pcl-on' : ''), () => { F.unseen = !F.unseen; this.requestSave(); pnl.refresh(); }));
    b.appendChild(r3);
    const nP = this.casePool('poli').length;
    const nI = this.casePool('igd').length;
    b.appendChild(h('div', 'pcl-note', 'Saat ini: ' + nP + ' kasus poli dan ' + nI + ' kasus IGD dapat muncul di ' + FAC_TIERS[st.fac.tier].name + '.' + (st.fac.igd ? '' : ' (IGD belum dibangun.)')));
    const row = h('div', 'pcl-row pcl-end');
    row.appendChild(this.btn('Atur ulang fokus', 'pcl-btn-ghost', () => { st.focus = { sys: [], lv: [], src: 'all', unseen: false }; this.requestSave(); pnl.refresh(); }));
    b.appendChild(row);
  },

  openCaseCard(c) {
    this.openPanel(
      'casecard', c.name, 'book',
      (b) => {
        const best = this.st.seen[c.id];
        const tries = this.st.log.filter((l) => l.c === c.id).length;
        b.appendChild(this.caseHeadNote(c));
        b.appendChild(h('div', 'pcl-pt-meta', (c.unit === 'igd' ? 'Datang ke IGD' + (c.tier ? ' (mulai ' + FAC_TIERS[c.tier].name + ')' : '') : 'Datang ke Poliklinik') + ' • ID penyakit MedPro: ' + c.mp + (best != null ? ' • Nilai terbaik ' + best + (tries ? ' (' + tries + '× di riwayat)' : '') : ' • belum pernah ditangani')));
        b.appendChild(h('p', 'pcl-p', 'Keluhan utama khas: ' + c.cc + '.'));
        if (best != null) {
          const key = Object.keys(c.pf).filter((k) => c.pf[k][1] && MED_PF[k]).map((k) => MED_PF[k].name + ': ' + c.pf[k][0]);
          if (key.length) {
            b.appendChild(h('div', 'pcl-sub', 'Temuan pemeriksaan fisik kunci'));
            const ul = h('ul', 'pcl-list');
            key.forEach((t) => ul.appendChild(h('li', null, t)));
            b.appendChild(ul);
          }
          const tk = Object.keys(c.tests).filter((t) => c.tests[t][1] && MED_TESTS[t]);
          if (tk.length) {
            b.appendChild(h('div', 'pcl-sub', 'Penunjang yang diperlukan'));
            const ul = h('ul', 'pcl-list');
            tk.forEach((t) => ul.appendChild(h('li', null, MED_TESTS[t].name + ' → ' + ((c.tests[t] && c.tests[t][0]) || MED_TESTS[t].def))));
            b.appendChild(ul);
          }
          this.caseLearnBox(b, c);
        } else {
          b.appendChild(h('p', 'pcl-p pcl-muted', 'Pembahasan lengkap terbuka setelah kamu menangani kasus ini. Materi penyakitnya bisa dibaca kapan saja di MedPro.'));
        }
        const row = h('div', 'pcl-row pcl-end pcl-wrap');
        row.appendChild(this.btn('Kembali', 'pcl-btn-ghost', () => this.openLogbook()));
        if (mpHas('disease') || this.medProPlugin()) row.appendChild(this.btn('Buka di MedPro', 'pcl-btn-ghost', () => this.openMedPro(c), 'book'));
        row.appendChild(this.btn('Latihan langsung', 'pcl-btn-ghost', () => this.drillCase(c.id), 'book'));
        row.appendChild(this.btn('Latih kasus ini', 'pcl-btn-ok', () => {
          this.closePanel(true);
          if (this.canPracticeInWorld(c)) this.practiceCase(c.id);
          else {
            this.drillCase(c.id);
            this.toast(c.unit === 'igd' && !this.st.fac.igd ? 'IGD belum dibangun — kasus dibuka sebagai Latihan langsung.' : 'Fasilitas belum memadai — kasus dibuka sebagai Latihan langsung.');
          }
        }, 'clip'));
        b.appendChild(row);
      },
      { wide: true, cls: 'pcl-doc' }
    );
  },

  /* ====================== PAPAN TUGAS & PETA ====================== */
  taskList() {
    const st = this.st;
    const P = this.patients;
    const T = [];
    const lobbyWait = P.filter((p) => p.state === 'wait').length;
    const poliIn = P.filter((p) => p.state === 'inRoom' && p.unit === 'poli').length;
    const igdIn = P.filter((p) => p.unit === 'igd' && (p.state === 'inRoom' || p.state === 'toRoom')).length;
    const labN = this.roomJobs('lab').length;
    const radN = this.roomJobs('rad').length;
    const rxN = this.pharmacyQueue().length;
    const vis = st.ward.filter((w) => !w.visited).length;
    if (igdIn) T.push({ icon: 'siren', text: igdIn + ' pasien gawat darurat di IGD', scene: 'igd', hot: true });
    if (poliIn) T.push({ icon: 'clip', text: poliIn + ' pasien di ranjang Poli menunggu diperiksa', scene: 'poli' });
    if (lobbyWait) T.push({ icon: 'menu', text: lobbyWait + ' pasien antre di lobi (panggil dari Meja Dokter)', scene: 'poli' });
    if (labN) T.push({ icon: 'flask', text: labN + ' sampel menunggu diproses di Laboratorium', scene: 'lab' });
    if (radN) T.push({ icon: 'xray', text: radN + ' pemeriksaan menunggu di Radiologi', scene: 'rad' });
    if (rxN) T.push({ icon: 'pill', text: rxN + ' resep menunggu di Farmasi', scene: 'farmasi' });
    if (vis) T.push({ icon: 'bed', text: vis + ' pasien rawat inap belum divisite hari ini', scene: 'inap' });
    return T;
  },
  pendingTasks() {
    return this.taskList().length;
  },
  canTravel() {
    const d = SCENE_DEFS[this.scene.id];
    return !!(d.hospital || d.city || d.town);
  },
  travelTo(id) {
    if (!ROOM_INFO[id].open(this.st)) {
      this.audio.play('error');
      this.toast(ROOM_INFO[id].name + ' belum dibangun. Buka Fasilitas di meja pendaftaran.');
      return;
    }
    if (!this.canTravel()) {
      this.toast('Keluar rumah dulu — jalan pintas hanya dari jalan kota atau dalam gedung.');
      return;
    }
    if (this.scene.id === id) {
      this.closePanel();
      return;
    }
    let spawn;
    if (id === 'lobby') spawn = [7.5, 8.5, 'up'];
    else spawn = SCENE_DEFS.lobby.exits.find((e) => e.to === id).spawn;
    this.closePanel(true);
    this.goScene(id, spawn);
  },
  openTasks() {
    this.openPanel('tasks', 'Papan Tugas & Peta', 'map', (b) => {
      const T = this.taskList();
      b.appendChild(h('div', 'pcl-sub', 'Tugas saat ini'));
      if (!T.length) b.appendChild(h('p', 'pcl-p pcl-muted', this.clinicOpenNow() ? 'Semua beres! Pasien baru akan datang ke lobi.' : 'Tidak ada tugas. Poli buka 07:00–21:00.'));
      for (const t of T) {
        const row = h('div', 'pcl-task' + (t.hot ? ' pcl-hot' : ''));
        row.append(iconEl(t.icon, 18), h('span', null, t.text));
        row.appendChild(this.btn('Pergi', 'pcl-btn-ok pcl-btn-sm', () => this.travelTo(t.scene)));
        b.appendChild(row);
      }
      b.appendChild(h('div', 'pcl-sub', 'Peta ' + FAC_TIERS[this.st.fac.tier].name));
      const grid = h('div', 'pcl-mapgrid');
      for (const id of HOSPITAL_SCENES) {
        const R = ROOM_INFO[id];
        const open = R.open(this.st);
        const btn = this.btn(R.name + (open ? '' : ' 🔒'), 'pcl-maproom' + (open ? '' : ' pcl-locked') + (this.scene.id === id ? ' pcl-on' : ''), () => this.travelTo(id));
        grid.appendChild(btn);
      }
      b.appendChild(grid);
      b.appendChild(h('p', 'pcl-p pcl-muted pcl-small', this.canTravel() ? 'Jalan pintas berlaku di dalam gedung & dari jalan kota.' : 'Kamu sedang di rumah — keluar ke jalan dulu.'));
    });
  },

  /* ====================== FASILITAS ====================== */
  openFacility() {
    this.openPanel(
      'fac', 'Manajemen Fasilitas', 'cross',
      (b, pnl) => {
        const st = this.st;
        const f = st.fac;
        const tier = FAC_TIERS[f.tier];
        const head = h('div', 'pcl-shophead');
        const p1 = h('div', 'pcl-pill pcl-pill-hot');
        p1.append(iconEl('cross', 16), h('span', null, tier.name + ' (tingkat ' + (f.tier + 1) + '/3)'));
        const p2 = h('div', 'pcl-pill');
        p2.append(iconEl('coin', 16), h('span', null, fmtNum(st.coins) + ' koin'));
        const p3 = h('div', 'pcl-pill');
        p3.append(iconEl('star', 16), h('span', null, 'Reputasi ' + st.rep));
        head.append(p1, p2, p3);
        b.appendChild(head);
        const grid = h('div', 'pcl-stats');
        const stat = (icon, label, val) => {
          const c = h('div', 'pcl-stat');
          c.append(iconEl(icon, 22), h('div', 'pcl-stat-val', String(val)), h('div', 'pcl-stat-lbl', label));
          grid.appendChild(c);
        };
        stat('heart', 'Kasus hari ini', st.today.cases);
        stat('coin', 'Koin hari ini', fmtNum(st.today.coins));
        stat('bed', 'Rawat inap', st.ward.length + '/' + (f.inap ? f.wardBeds : 0));
        stat('book', 'Total kasus', st.stats.cases);
        b.appendChild(grid);
        const groups = [['tier', 'Naik tingkat fasilitas'], ['room', 'Ruangan'], ['staff', 'Tenaga kesehatan (otomatisasi)'], ['cap', 'Kapasitas & sarana'], ['equip', 'Alat radiologi canggih']];
        for (const [kind, title] of groups) {
          const list = FAC_UPGRADES.filter((u) => u.kind === kind || (kind === 'cap' && u.kind === 'misc'));
          b.appendChild(h('div', 'pcl-sub', title));
          const cards = h('div', 'pcl-cards');
          for (const u of list) {
            const owned = facOwned(st, u.id);
            const card = h('div', 'pcl-card' + (owned ? ' pcl-sel' : ''));
            card.appendChild(iconEl(u.icon, 30));
            const info = h('div', 'pcl-card-info');
            info.append(h('div', 'pcl-card-name', u.name), h('div', 'pcl-card-desc', u.desc));
            card.appendChild(info);
            const lock = this.facLock(u);
            if (owned) card.appendChild(h('div', 'pcl-tag pcl-tag-ok', 'Dimiliki'));
            else if (lock) card.appendChild(h('div', 'pcl-tag pcl-tag-lock', lock));
            else card.appendChild(this.btn(fmtNum(u.price), 'pcl-btn-buy pcl-btn-sm', () => this.buyFac(u, pnl), 'coin'));
            cards.appendChild(card);
          }
          b.appendChild(cards);
        }
        b.appendChild(h('p', 'pcl-p pcl-muted', 'Jam poli 07:00–21:00, IGD 06:30–23:00. Tingkat fasilitas menentukan kasus, pemeriksaan penunjang, dan disposisi yang tepat (mis. di Puskesmas STEMI dirujuk, di RS dirawat).'));
      },
      { wide: true }
    );
  },
  facLock(u) {
    const st = this.st;
    if (st.level < u.lvl) return 'Lv ' + u.lvl;
    if (u.tier > st.fac.tier) return 'Butuh ' + FAC_TIERS[u.tier].name;
    if (u.rep && st.rep < u.rep) return 'Reputasi ' + u.rep;
    if (u.req && !facOwned(st, u.req)) return 'Butuh ' + FAC_UPGRADES.find((x) => x.id === u.req).name;
    if (u.kind === 'tier' && u.to !== st.fac.tier + 1) return 'Berurutan';
    return '';
  },
  buyFac(u, pnl) {
    const st = this.st;
    const f = st.fac;
    if (facOwned(st, u.id) || this.facLock(u)) return;
    if (!this.spend(u.price)) return;
    if (u.kind === 'tier') f.tier = u.to;
    else if (u.kind === 'staff') f.staff[u.id] = true;
    else if (u.id === 'chairs') f.chairs = 10;
    else if (u.id === 'poli2') f.poliBeds = 2;
    else if (u.id === 'igd3') f.igdBeds = 3;
    else if (u.id === 'ward4') f.wardBeds = 4;
    else f[u.id] = true;
    for (const id of HOSPITAL_SCENES) this.rebuildScene(id);
    this.rebuildScene('yard');
    for (const k in this.scenes) this.scenes[k].bg = null;
    this.initStaff();
    if (u.id === 'igd') this.igdTimer = 10;
    this.audio.play('levelup');
    const p = this.player;
    for (let i = 0; i < 18; i++) this.spawnParticle('confetti', isoX(p.a, p.b) + rand(-6, 6), isoY(p.a, p.b, 20));
    if (u.kind === 'tier') this.toast('Selamat! Fasilitas naik tingkat menjadi ' + FAC_TIERS[f.tier].name.toUpperCase() + '. Kasus & pemeriksaan baru terbuka!', 'good');
    else this.toast(u.name + ' siap digunakan!', 'good');
    this.fixPlayerPosition();
    this.updateHUD(true);
    this.requestSave(true);
    if (pnl) pnl.refresh();
  },

  /* ====================== INTEGRASI MEDPRO (opsional) ====================== */
  medProPlugin() {
    if (PCL_BRIDGE) return null;
    try {
      const app = this.opts.app;
      const pl = app && app.plugins && app.plugins.plugins;
      return (pl && pl['medpro-all-in-one']) || null;
    } catch (e) {
      return null;
    }
  },
  openMedPro(c) {
    if (mpHas('disease')) {
      mpOpen('disease', c.mp);
      return;
    }
    const mp = this.medProPlugin();
    if (!mp) {
      this.toast('MedPro tidak tersedia.');
      return;
    }
    try {
      const d = mp.data;
      if (d && d.med && typeof d.med === 'object') {
        d.med.disRecent = [c.mp].concat((d.med.disRecent || []).filter((x) => x !== c.mp)).slice(0, 12);
        if (typeof mp.requestSave === 'function') mp.requestSave();
      }
    } catch (e) {
      /* abaikan */
    }
    try {
      const r = typeof mp.open === 'function' ? mp.open('medpenyakit') : null;
      if (r && typeof r.catch === 'function') r.catch(() => {});
    } catch (e) {
      /* abaikan */
    }
    this.toast('MedPro › Daftar Penyakit dibuka: "' + c.name + '" ada di daftar Terakhir Dilihat.');
  },
});
