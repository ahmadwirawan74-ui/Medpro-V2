
/* ===================================================================
 * 12 — UI DASAR: HUD, toast, panel modal, kontrol sentuh, judul
 * =================================================================== */

function clearEl(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

Object.assign(PixelClinicGame.prototype, {
  /* ---------- HUD ---------- */
  updateHUD(force) {
    const st = this.st;
    const c = this.hudCache;
    const set = (key, val, fn) => {
      if (force || c[key] !== val) {
        c[key] = val;
        fn(val);
      }
    };
    const need = xpToNext(st.level);
    set('lv', st.level, (v) => (this.hLv.textContent = 'Lv ' + v));
    set('xp', Math.floor(st.xp) + '/' + need, () => {
      this.hXpFill.style.width = clamp((st.xp / need) * 100, 0, 100) + '%';
      this.hLv.parentElement.title = 'Level ' + st.level + ' — XP ' + Math.floor(st.xp) + '/' + need;
    });
    set('coins', Math.floor(st.coins), (v) => (this.hCoins.textContent = fmtNum(v)));
    const maxE = maxEnergy(st);
    set('en', Math.floor(st.energy) + '/' + maxE, (v) => {
      this.hEn.textContent = v;
      this.hEnFill.style.width = clamp((st.energy / maxE) * 100, 0, 100) + '%';
      this.hEnFill.classList.toggle('pcl-low', st.energy < maxE * 0.2);
    });
    set('rep', Math.floor(st.rep), (v) => (this.hRep.textContent = v));
    set('day', st.day, (v) => (this.hDay.textContent = 'Hari ' + v));
    set('clock', fmtClock(st.time), (v) => (this.hClock.textContent = v));
    const W = this.wx;
    const raining = !!(W && W.rain > 0.2);
    set('phase', this.phase + (raining ? '|r' : ''), () => {
      this.hPhase.textContent = PHASE_NAME[this.phase] + (raining ? ' · Hujan' : '');
      clearEl(this.hPhaseIcon);
      this.hPhaseIcon.appendChild(iconEl(raining ? 'rain' : this.phase === 'malam' ? 'moon' : 'sun', 16));
      if (st.wx) this.hPhaseIcon.parentElement.title = 'Cuaca hari ini: ' + this.wxForecast().text + ' (' + this.wxForecast().season + ')';
    });
    const claimable = st.quests.list.filter((q) => !q.claimed && q.progress >= q.target).length;
    set('qb', claimable, (v) => {
      this.questBadge.textContent = v ? String(v) : '';
      this.questBadge.style.display = v ? '' : 'none';
    });
    set('tb', this.pendingTasks(), (v) => {
      this.taskBadge.textContent = v ? String(v) : '';
      this.taskBadge.style.display = v ? '' : 'none';
      this.bTask.classList.toggle('pcl-hot', this.patients.some((q) => q.unit === 'igd' && q.state === 'inRoom' && !q.emr.opened));
    });
    set('sb', st.skillPts, (v) => {
      this.skillBadge.textContent = v ? String(v) : '';
      this.skillBadge.style.display = v ? '' : 'none';
    });
  },

  toast(msg, kind) {
    const t = h('div', 'pcl-toast' + (kind ? ' pcl-' + kind : ''), msg);
    this.toastEl.appendChild(t);
    while (this.toastEl.children.length > 3) this.toastEl.removeChild(this.toastEl.firstChild);
    setTimeout(() => t.classList.add('pcl-out'), 3600);
    setTimeout(() => {
      if (t.parentNode) t.parentNode.removeChild(t);
    }, 4100);
  },

  btn(label, cls, fn, iconName, iconTint) {
    const b = h('button', 'pcl-btn' + (cls ? ' ' + cls : ''));
    if (iconName) b.appendChild(iconEl(iconName, 16, iconTint));
    if (label) b.appendChild(h('span', null, label));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (b.disabled) return;
      this.audio.unlock();
      this.audio.play('click');
      fn(e);
    });
    return b;
  },

  /* ---------- Panel modal ---------- */
  openPanel(id, title, icon, build, opts) {
    opts = opts || {};
    this.closePanel(true);
    const wrap = h('div', 'pcl-modal-wrap');
    const m = h('div', 'pcl-modal' + (opts.wide ? ' pcl-wide' : '') + (opts.cls ? ' ' + opts.cls : ''));
    const head = h('div', 'pcl-modal-head');
    if (icon) head.appendChild(iconEl(icon, 20));
    head.appendChild(h('div', 'pcl-modal-title', title));
    if (!opts.noClose) {
      const x = h('button', 'pcl-x', '✕');
      x.title = 'Tutup (Esc)';
      x.setAttribute('aria-label', 'Tutup');
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.play('close');
        this.closePanel();
      });
      head.appendChild(x);
    }
    const body = h('div', 'pcl-modal-body pcl-scroll');
    m.append(head, body);
    wrap.appendChild(m);
    wrap.addEventListener('pointerdown', (e) => {
      if (e.target === wrap && !opts.noClose && !this.mini) this.closePanel();
    });
    this.layer.appendChild(wrap);
    const panel = {
      id, wrap, body, build, opts,
      refresh: () => {
        const sc = body.scrollTop;
        const scroll61 = ['.p6-main','.p6-case','.p6-list','.p6-exbar'].map(q=>[q,body.querySelector(q)?.scrollTop||0,body.querySelector(q)?.scrollLeft||0]);
        const tool61=body.dataset.tool61;
        clearEl(body);
        build(body, panel);
        body.scrollTop = sc;
        if(tool61===(panel.tool61||''))for(const [q,y,x] of scroll61){const v=body.querySelector(q);if(v){v.scrollTop=y;v.scrollLeft=x}}
        body.dataset.tool61=panel.tool61||'';
      },
    };
    this.panel = panel;
    this.root.classList.add('pcl-has-panel');
    build(body, panel);
    this.audio.play('open');
    this.clearKeys();
    this.player.path = null;
    return panel;
  },

  closePanel(silent) {
    const p = this.panel;
    if (!p) return;
    this.panel = null;
    this.mini = null;
    if (this.mg) {
      const m = this.mg;
      this.mg = null;
      try {
        if (m.stop) m.stop();
      } catch (e) {
        /* abaikan */
      }
    }
    this.root.classList.remove('pcl-has-panel');
    if (p.wrap.parentNode) p.wrap.parentNode.removeChild(p.wrap);
    if (p.opts.onClose) p.opts.onClose();
    if (!silent) this.audio.play('close');
    try {
      this.root.focus({ preventScroll: true });
    } catch (e) {
      /* abaikan */
    }
    this.updateHUD(true);
  },

  confirm(title, text, okLabel, onOk, cancelLabel) {
    this.openPanel(
      'confirm', title, 'question',
      (b) => {
        b.appendChild(h('p', 'pcl-p', text));
        const row = h('div', 'pcl-row pcl-end');
        row.append(
          this.btn(cancelLabel || 'Batal', 'pcl-btn-ghost', () => this.closePanel()),
          this.btn(okLabel, 'pcl-btn-ok', () => {
            this.closePanel(true);
            onOk();
          })
        );
        b.appendChild(row);
      },
      { cls: 'pcl-small-modal' }
    );
  },

  /* ---------- Kontrol sentuh: D-Pad & tombol aksi ---------- */
  buildTouch() {
    const wrap = h('div', 'pcl-touch');
    const pad = h('div', 'pcl-dpad');
    const arms = {};
    for (const d of ['up', 'down', 'left', 'right']) {
      const a = h('div', 'pcl-dpad-arm pcl-arm-' + d);
      a.appendChild(h('span', 'pcl-arrow pcl-arrow-' + d));
      pad.appendChild(a);
      arms[d] = a;
    }
    const knob = h('div', 'pcl-dpad-knob');
    pad.appendChild(knob);
    const actWrap = h('div', 'pcl-actwrap');
    this.actLabel = h('div', 'pcl-alabel pcl-dim', 'Aksi');
    const act = h('button', 'pcl-abtn');
    act.setAttribute('aria-label', 'Tombol aksi');
    act.appendChild(h('span', 'pcl-abtn-a', 'A'));
    actWrap.append(this.actLabel, act);
    wrap.append(pad, actWrap);
    this.root.appendChild(wrap);

    const upd = (e) => {
      const r = pad.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const R = r.width / 2;
      const d = Math.hypot(dx, dy);
      for (const k in arms) arms[k].classList.remove('pcl-on');
      if (d < R * 0.16) {
        this.touchVec.x = 0;
        this.touchVec.y = 0;
        this.touchVec.mag = 0;
      } else {
        const ang = Math.atan2(dy, dx);
        const sn = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        this.touchVec.x = Math.round(Math.cos(sn) * 1000) / 1000;
        this.touchVec.y = Math.round(Math.sin(sn) * 1000) / 1000;
        this.touchVec.mag = Math.min(1, d / (R * 0.75));
        if (this.touchVec.y < -0.3) arms.up.classList.add('pcl-on');
        if (this.touchVec.y > 0.3) arms.down.classList.add('pcl-on');
        if (this.touchVec.x < -0.3) arms.left.classList.add('pcl-on');
        if (this.touchVec.x > 0.3) arms.right.classList.add('pcl-on');
      }
      const lim = R * 0.42;
      knob.style.transform = 'translate(' + clamp(dx, -lim, lim) + 'px,' + clamp(dy, -lim, lim) + 'px)';
    };
    const end = (e) => {
      if (e && this.padPtr != null && e.pointerId !== this.padPtr) return;
      this.padPtr = null;
      this.touchVec.active = false;
      this.touchVec.mag = 0;
      this.touchVec.x = 0;
      this.touchVec.y = 0;
      knob.style.transform = '';
      for (const k in arms) arms[k].classList.remove('pcl-on');
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.unlock();
      this.setTouchDetected();
      try {
        pad.setPointerCapture(e.pointerId);
      } catch (err) {
        /* abaikan */
      }
      this.padPtr = e.pointerId;
      this.touchVec.active = true;
      upd(e);
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.padPtr) return;
      e.preventDefault();
      upd(e);
    });
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('lostpointercapture', end);
    act.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.unlock();
      this.setTouchDetected();
      act.classList.add('pcl-pressed');
      if (this.busy) this.cancelBusy();
      else this.pressAction();
    });
    const rel = () => act.classList.remove('pcl-pressed');
    act.addEventListener('pointerup', rel);
    act.addEventListener('pointercancel', rel);
    act.addEventListener('pointerleave', rel);
  },

  setActionLabel(label) {
    const v = label || 'Aksi';
    if (this._actLbl === v) return;
    this._actLbl = v;
    this.actLabel.textContent = v;
    this.actLabel.classList.toggle('pcl-dim', !label);
    if (this.actHint) {
      if (label) this.actText.textContent = label;
      this.actHint.classList.toggle('pcl-hide', !label);
    }
  },

  /** 5.0: tema jendela, ukuran teks, filter mata & gerak dikurangi. */
  applyUiSettings() {
    const s = this.settings;
    const r = this.root;
    const obsDark = typeof document !== 'undefined' && document.body && document.body.classList.contains('theme-dark');
    const dark = s.uiTheme === 'dark' || (s.uiTheme !== 'light' && obsDark);
    r.classList.toggle('pcl-theme-dark', !!dark);
    r.classList.toggle('pcl-fs-s', s.uiSize === 's');
    r.classList.toggle('pcl-fs-l', s.uiSize === 'l');
    r.classList.toggle('pcl-eye', s.eye !== false);
    const calm = !!s.calm || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    r.classList.toggle('pcl-calm', calm);
  },

  setTouchDetected() {
    if (this.touchDetected) return;
    this.touchDetected = true;
    this.applyTouchSetting();
  },

  applyTouchSetting() {
    const s = this.settings.touch;
    if (PlatformInfo.isMobile) this.touchDetected = true;
    const on = s === 'on' || (s === 'auto' && this.touchDetected);
    this.root.classList.toggle('pcl-touch-on', on);
    this.cam.init = false;
  },

  /* ---------- Bilah konteks (bawah) ---------- */
  updateContextBar() {
    clearEl(this.ctxBar);
    this._qaSig = null;
    if (this.title || this.decor) return;
    if (this.scene.id === 'house') this.ctxBar.appendChild(this.btn('Dekorasi', 'pcl-btn-ctx', () => this.toggleDecor(), 'hammer'));
    else this.ctxBar.appendChild(this.btn('Peta', 'pcl-btn-ctx', () => this.openTasks(), 'map'));
    if (SCENE_DEFS[this.scene.id].hospital) this.ctxBar.appendChild(this.btn('Buku Kasus', 'pcl-btn-ctx', () => this.openLogbook(), 'book'));
    else this.ctxBar.appendChild(this.btn('Katalog', 'pcl-btn-ctx', () => this.openShop(), 'cart'));
    this.refreshQuickActions();
  },

  /** 5.0: aksi cepat di bilah bawah — panggil pasien & buka rekam medis tanpa bolak-balik ke meja. */
  refreshQuickActions() {
    if (!this.ctxQuick) return;
    if (this.title || this.decor) {
      if (this._qaSig !== 'off') {
        this._qaSig = 'off';
        clearEl(this.ctxQuick);
      }
      return;
    }
    const sid = this.scene.id;
    const acts = [];
    if (sid === 'poli' || sid === 'igd') {
      for (const p of this.patients) {
        if (p.gone || p.state !== 'inRoom' || p.scene !== sid || p.result) continue;
        acts.push(['emr', p.id, (p.emr.opened ? 'Lanjut periksa ' : 'Periksa ') + p.name]);
      }
    }
    if (sid === 'poli' || sid === 'lobby') {
      const w = this.patients.filter((p) => p.state === 'wait' && p.unit === 'poli').length;
      const busy = this.patients.some((p) => p.unit === 'poli' && (p.state === 'toRoom' || (p.state === 'inRoom' && !p.result)));
      if (w && !busy) acts.push(['call', 0, 'Panggil pasien (' + w + ' menunggu)']);
    }
    const sig = sid + '|' + acts.map((a) => a.join(':')).join('|');
    if (sig === this._qaSig) return;
    this._qaSig = sig;
    clearEl(this.ctxQuick);
    for (const [k, id, label] of acts.slice(0, 2)) {
      const b = this.btn(label, 'pcl-btn-ctx pcl-btn-quick', () => {
        if (k === 'call') this.callNext();
        else {
          const pt = this.patients.find((p) => p.id === id);
          if (pt) this.openEMR(pt);
        }
        this._qaSig = null;
        this.refreshQuickActions();
      }, k === 'call' ? 'bell' : 'clip');
      this.ctxQuick.appendChild(b);
    }
  },

  updateCarry() {
    clearEl(this.carryEl);
    if (!this.carry) {
      this.carryEl.style.display = 'none';
      return;
    }
    this.carryEl.style.display = '';
    const q = QUALITY[this.carry.q];
    this.carryEl.append(iconEl('pill', 18), h('span', 'pcl-carry-name', 'Obat: ' + this.carry.name), h('span', 'pcl-stars', '★'.repeat(q.stars) + '☆'.repeat(3 - q.stars)));
    const x = h('button', 'pcl-x pcl-x-small', '✕');
    x.title = 'Buang obat';
    x.addEventListener('click', (e) => {
      e.stopPropagation();
      this.confirm('Buang obat?', 'Obat untuk ' + this.carry.name + ' akan dibuang dan harus diracik ulang.', 'Buang', () => {
        this.carry = null;
        this.updateCarry();
      });
    });
    this.carryEl.appendChild(x);
  },

  toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.audio.setMuted(this.settings.muted);
    if (!this.settings.muted) {
      this.audio.unlock();
      this.audio.play('click');
    }
    this.setHudIcon(this.bMute, this.settings.muted ? 'mute' : 'sound');
    this.toast(this.settings.muted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    this.requestSave();
  },

  /* ---------- Layar judul ---------- */
  showTitle() {
    const wrap = h('div', 'pcl-title');
    const card = h('div', 'pcl-title-card');
    const logo = makeCanvas(132, 46);
    const lctx = logo.getContext('2d');
    const t1 = pixelTextSprite('PIXEL CLINIC', '#ffffff', '#2a1c24');
    const t2 = pixelTextSprite('& COZY HOME', '#ffd84d', '#2a1c24');
    lctx.save();
    lctx.scale(2, 2);
    lctx.drawImage(pixelTextSprite('PIXEL CLINIC', '#e5484d', '#2a1c24'), Math.round((66 - t1.width) / 2) + 1, 3);
    lctx.drawImage(t1, Math.round((66 - t1.width) / 2), 2);
    lctx.restore();
    lctx.save();
    lctx.scale(2, 2);
    lctx.drawImage(t2, Math.round((66 - t2.width) / 2), 12);
    lctx.restore();
    lctx.drawImage(iconSprite('cross'), 2, 34);
    lctx.drawImage(iconSprite('house'), 121, 34);
    lctx.drawImage(iconSprite('heart'), 61, 35);
    logo.className = 'pcl-logo';
    const sprite = makeCanvas(18, 30);
    sprite.getContext('2d').drawImage(getCharSprite(this.st.look, 'down', 0, '').canvas, 0, 0);
    sprite.className = 'pcl-title-char';
    card.append(logo, sprite, h('div', 'pcl-title-sub', PCL_BRIDGE ? 'Simulasi klinik MedPro • ' + PCL_CASES.length + ' kasus SKDI' : 'RPG simulasi dokter & rumah nyaman'));
    const row = h('div', 'pcl-col');
    if (this.st.started) {
      row.appendChild(this.btn('Lanjutkan — Hari ' + this.st.day, 'pcl-btn-big pcl-btn-ok', () => this.startFromTitle(), 'heart'));
      row.appendChild(this.btn('Main Baru', 'pcl-btn-ghost', () => this.askNewGame()));
    } else {
      row.appendChild(this.btn('Mulai Bermain', 'pcl-btn-big pcl-btn-ok', () => this.startFromTitle(), 'heart'));
    }
    card.appendChild(row);
    card.appendChild(h('div', 'pcl-title-hint', 'WASD/Panah: jalan • E/Spasi: aksi • Klik/Tap: jalan & interaksi • Shift: lari'));
    wrap.appendChild(card);
    this.title = wrap;
    this.layer.appendChild(wrap);
    this.updateContextBar();
  },

  startFromTitle() {
    if (!this.title) return;
    if (this.title.parentNode) this.title.parentNode.removeChild(this.title);
    this.title = null;
    this.audio.unlock();
    this.audio.play('open');
    this.updateContextBar();
    this.showSceneLabel();
    this.cam.init = false;
    try {
      this.root.focus({ preventScroll: true });
    } catch (e) {
      /* abaikan */
    }
    if (!this.st.started) {
      this.st.started = true;
      this.openIntro();
      this.requestSave();
    }
  },

  askNewGame() {
    const doIt = () => {
      this.focus61 = this.drillPt = null;
      this.st = defaultState();
      this.patients = [];
      this.jobs = [];
      this.carry = null;
      this.busy = null;
      this.player = { a: this.st.player.a, b: this.st.player.b, dir: 'down', moving: false, walkT: 0, path: null, onArrive: null, seat: null, idleT: 0, blinkT: 3, stuckT: 0 };
      this.rebuildScene('house');
      this.rebuildScene('yard');
      for (const id of HOSPITAL_SCENES) this.rebuildScene(id);
      this.initStaff();
      this.restoreQueueTv();
      this.scene = this.scenes.house;
      this.phase = phaseOf(this.st.time);
      this.ensureDay();
      this.updateCarry();
      this.updateHUD(true);
      this.requestSave(true);
      if (this.title && this.title.parentNode) this.title.parentNode.removeChild(this.title);
      this.title = null;
      this.showTitle();
    };
    if (this.title && this.title.parentNode) this.title.parentNode.removeChild(this.title);
    this.title = null;
    this.confirm('Mulai permainan baru?', 'Progres otomatis akan dihapus, termasuk koin, level, rumah, fasilitas dan riwayat pasien. Tiga slot manual tetap tersedia. Tindakan ini tidak dapat dibatalkan.', 'Hapus & Mulai Baru', doIt, 'Kembali');
    this.panel.opts.onClose = () => {
      if (!this.title && !this.panel?.screen61) this.showTitle();
    };
  },

  openIntro() {
    this.openPanel('intro', 'Selamat datang, Dokter!', 'heart', (b) => {
      b.appendChild(h('p', 'pcl-p', 'Kamu baru membuka Klinik Pratama di Kota Sentosa, tak jauh dari rumah mungilmu. Periksa pasien dengan benar — anamnesis, pemeriksaan fisik, penunjang, diagnosis, terapi & disposisi — lalu kembangkan klinik menjadi Puskesmas dan Rumah Sakit!'));
      const ul = h('ul', 'pcl-list');
      [
        'Keluar rumah lewat keset → jalan Kota Sentosa → ikuti trotoar ke barat sampai Klinik (atau naik ojek dari halte). Pasien mendaftar & antre di Lobi.',
        'Kota hidup: belanja di Toko Kelontong, Apotek & Pasar pagi, makan di Warung, bantu Posyandu & UKS, kunjungan rumah, dan sapa warga — ada yang sedang sakit! (Y = Sentosa, G = Tas, N = Peta Kota)',
        'Di Poli Umum, panggil pasien dari Meja Dokter, lalu buka Rekam Medis di ranjang periksa.',
        'Tidak ada batas waktu tunggu: yang dinilai adalah ketepatan pemeriksaan, diagnosis (ICD-10), resep & disposisi.',
        'Order lab/radiologi lalu proses di ruangannya; resep diracik di Farmasi lalu diserahkan ke pasien.',
        'Pasien datang dengan ' + PCL_CASES.length + ' kasus penyakit SKDI tingkat 4A, 3A & 3B. Setelah kasus selesai muncul Pembahasan + resep panduan MedPro + tautan materi MedPro.',
        'Buku Kasus (L): cari penyakit, lihat kompetensi per sistem, atur Fokus belajar, atau "Latih kasus ini".',
        'Bangun Lab, IGD, Rawat Inap & Radiologi, rekrut staf, naik tingkat ke Puskesmas lalu Rumah Sakit.',
        'Tata rumah (Cozy Level) untuk energi maksimal lebih besar, dan tidur sebelum jam 24:00.',
      ].forEach((t) => ul.appendChild(h('li', null, t)));
      b.appendChild(ul);
      b.appendChild(h('p', 'pcl-p pcl-muted', this.touchDetected ? 'Kontrol: D-Pad kiri bawah untuk jalan, tombol A untuk aksi, atau tap langsung pada objek.' : 'Kontrol: WASD/Panah untuk jalan, E/Spasi untuk aksi, Shift untuk lari, klik objek untuk berjalan ke sana.'));
      const row = h('div', 'pcl-row pcl-end');
      row.appendChild(this.btn('Ayo mulai!', 'pcl-btn-ok', () => this.closePanel()));
      b.appendChild(row);
    });
  },

  showDaySummary(prev, opts) {
    this.openPanel('day', 'Hari ke-' + this.st.day + ' dimulai!', opts.passOut ? 'zzz' : 'sun', (b) => {
      if (opts.passOut) b.appendChild(h('p', 'pcl-p pcl-bad', 'Kamu pingsan karena kelelahan dan dibawa pulang... Energi hanya pulih 50% dan reputasi -2. Tidurlah sebelum jam 24:00!'));
      else b.appendChild(h('p', 'pcl-p', 'Selamat pagi! Kamu bangun dengan segar. Ini ringkasan kemarin:'));
      const grid = h('div', 'pcl-stats');
      const stat = (icon, label, val) => {
        const c = h('div', 'pcl-stat');
        c.append(iconEl(icon, 22), h('div', 'pcl-stat-val', String(val)), h('div', 'pcl-stat-lbl', label));
        grid.appendChild(c);
      };
      stat('heart', 'Kasus selesai', prev.cases || 0);
      stat('check', 'Diagnosis tepat', prev.dxOk || 0);
      stat('coin', 'Koin didapat', fmtNum(prev.coins || 0));
      stat('xp', 'XP didapat', fmtNum(prev.xp || 0));
      b.appendChild(grid);
      if (this.st.ward.length) b.appendChild(h('p', 'pcl-p', 'Pasien rawat inap: ' + this.st.ward.length + ' orang — lakukan visite hari ini di ruang Rawat Inap.'));
      if (opts.missed) b.appendChild(h('p', 'pcl-p pcl-bad', opts.missed + ' pasien rawat inap tidak divisite kemarin. Reputasi −' + opts.missed + '.'));
      if (opts.fresh) b.appendChild(h('p', 'pcl-p pcl-good', 'Tidur nyenyak di Kasur King Deluxe! Buff "Segar" aktif hari ini (+10% jalan & periksa).'));
      this.dayCardExtra(b);
      b.appendChild(h('p', 'pcl-p pcl-muted', 'Misi harian baru sudah tersedia, dan ada surat baru di kotak surat halaman.'));
      const row = h('div', 'pcl-row pcl-end');
      row.append(this.btn('Lihat Misi', 'pcl-btn-ghost', () => this.openQuests(), 'note'), this.btn('Lanjut', 'pcl-btn-ok', () => this.closePanel()));
      b.appendChild(row);
    });
  },

  openLetter(L) {
    this.openPanel('letter', 'Surat untuk Dokter', 'mail', (b) => {
      const paper = h('div', 'pcl-letter');
      paper.append(h('div', 'pcl-letter-from', 'Dari: ' + L.from), h('p', null, L.text), h('div', 'pcl-letter-gift', 'Hadiah: +' + L.coins + ' koin'));
      b.appendChild(paper);
      const row = h('div', 'pcl-row pcl-end');
      row.appendChild(this.btn('Simpan surat', 'pcl-btn-ok', () => this.closePanel()));
      b.appendChild(row);
    });
  },
});
