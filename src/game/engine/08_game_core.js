
/* ===================================================================
 * 08 — INTI GAME: kelas utama, DOM, loop, ukuran layar, input, simpan
 * =================================================================== */

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

const DIR_VEC = {
  down: [0.7071, 0.7071],
  up: [-0.7071, -0.7071],
  left: [-0.7071, 0.7071],
  right: [0.7071, -0.7071],
};
const BG_COLOR = '#2d2e35';

class PixelClinicGame {
  constructor(host, opts) {
    this.host = host;
    this.opts = opts || {};
    const data = this.opts.data || {};
    this.settings = Object.assign({ muted: false, music: true, touch: 'auto', volume: 0.7, mpXp: true, hints: false, uiTheme: 'auto', uiSize: 'm', eye: true, calm: false, eyeBreak: true, weatherFx: true }, data.settings || {});
    this.st = migrateState(data.save);
    this.audio = new PixelAudio(this.settings);
    this.keys = Object.create(null);
    this.touchVec = { x: 0, y: 0, active: false, mag: 0 };
    this.listeners = [];
    this.anim = 0;
    this.particles = [];
    this.floaters = [];
    this.patients = [];
    this.staff = [];
    this.jobs = [];
    this.igdTimer = 25;
    this.cat = null;
    this.carry = null;
    this.panel = null;
    this.decor = null;
    this.mini = null;
    this.busy = null;
    this.title = null;
    this.sleeping = null;
    this.target = null;
    this.fade = 0;
    this.fadeDir = 0;
    this.pending = null;
    this.cam = { x: 0, y: 0, init: false };
    this.spawnTimer = 4;
    this.saveTimer = 0;
    this.hudTimer = 0;
    this.resizeT = 0;
    this.phase = phaseOf(this.st.time);
    this.scenes = {};
    this.drawList = [];
    this.pid = 0;
    this.S = 3;
    this.vw = 320;
    this.vh = 200;
    this.pw = 0;
    this.ph = 0;
    this.offX = 0;
    this.offY = 0;
    this.touchDetected = false;
    this.hudCache = {};
    const sp = this.st.player;
    this.player = { a: sp.a, b: sp.b, dir: sp.dir || 'down', moving: false, walkT: 0, path: null, onArrive: null, seat: null, idleT: 0, blinkT: 3, stuckT: 0, lastA: 0, lastB: 0 };

    this.buildDOM();
    this.applyUiSettings();
    this.rebuildScene('house');
    this.rebuildScene('yard');
    for (const id of HOSPITAL_SCENES) this.rebuildScene(id);
    for (const id of Object.keys(TOWN_ROOMS)) this.rebuildScene(id);
    this.restoreQueueTv();
    this.scene = this.scenes[sp.scene] || this.scenes.house;
    this.fixPlayerPosition();
    this.ensureDay();
    this.initCat();
    this.initStaff();
    this.bindInput();
    this.resize(true);
    this.applyTouchSetting();
    this.boot61();
    this.updateHUD(true);
    this.updateContextBar();
    this.updateCarry();
    this.running = true;
    this.last = performance.now();
    this._frame = (ts) => this.frame(ts);
    this.raf = requestAnimationFrame(this._frame);
    this.showTitle();
    setTimeout(() => {
      try {
        if (this.running) this.root.focus({ preventScroll: true });
      } catch (e) {
        /* abaikan */
      }
    }, 60);
  }

  /* ---------- DOM ---------- */
  buildDOM() {
    const root = h('div', 'pcl-root');
    root.tabIndex = 0;
    root.setAttribute('role', 'application');
    root.setAttribute('aria-label', 'Pixel Clinic & Cozy Home');
    this.root = root;
    this.canvas = h('canvas', 'pcl-canvas');
    root.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.buf = makeCanvas(320, 200, true);
    this.bctx = this.buf.getContext('2d');
    this.lightCv = makeCanvas(320, 200, true);
    this.lctx = this.lightCv.getContext('2d');

    const hud = h('div', 'pcl-hud');
    this.hud = hud;
    const stats = h('div', 'pcl-hud-stats');
    const lv = h('div', 'pcl-chip pcl-chip-lv');
    lv.title = 'Level & XP';
    this.hLv = h('span', 'pcl-lv', 'Lv 1');
    const xpBar = h('div', 'pcl-bar pcl-bar-xp');
    this.hXpFill = h('div', 'pcl-fill');
    xpBar.appendChild(this.hXpFill);
    lv.append(this.hLv, xpBar);
    const coin = h('div', 'pcl-chip');
    coin.title = 'Koin';
    this.hCoins = h('span', 'pcl-val', '0');
    coin.append(iconEl('coin', 16), this.hCoins);
    const en = h('div', 'pcl-chip pcl-chip-en');
    en.title = 'Energi';
    const enBar = h('div', 'pcl-bar pcl-bar-en');
    this.hEnFill = h('div', 'pcl-fill');
    enBar.appendChild(this.hEnFill);
    this.hEn = h('span', 'pcl-val pcl-small', '100');
    en.append(iconEl('bolt', 16), enBar, this.hEn);
    const rep = h('div', 'pcl-chip');
    rep.title = 'Reputasi';
    this.hRep = h('span', 'pcl-val', '0');
    rep.append(iconEl('star', 16), this.hRep);
    const day = h('div', 'pcl-chip');
    day.title = 'Hari';
    this.hDay = h('span', 'pcl-val', 'Hari 1');
    day.append(iconEl('cal', 16), this.hDay);
    const clock = h('div', 'pcl-chip pcl-chip-clock');
    clock.title = 'Jam';
    this.hPhaseIcon = h('span', 'pcl-phase-icon');
    this.hClock = h('span', 'pcl-val', '06:00');
    this.hPhase = h('span', 'pcl-small pcl-phase', 'Pagi');
    clock.append(this.hPhaseIcon, this.hClock, this.hPhase);
    stats.append(lv, coin, en, rep, day, clock);

    const btns = h('div', 'pcl-hud-btns');
    this.bTask = this.hudBtn('clip', 'Papan Tugas & Peta (T)', () => this.openTasks());
    this.taskBadge = h('span', 'pcl-badge');
    this.bTask.appendChild(this.taskBadge);
    this.bQuest = this.hudBtn('note', 'Misi Harian (Q)', () => this.openQuests());
    this.questBadge = h('span', 'pcl-badge');
    this.bQuest.appendChild(this.questBadge);
    this.bSkill = this.hudBtn('skill', 'Pohon Skill (K)', () => this.openSkills());
    this.skillBadge = h('span', 'pcl-badge');
    this.bSkill.appendChild(this.skillBadge);
    this.bMute = this.hudBtn(this.settings.muted ? 'mute' : 'sound', 'Suara on/off (M)', () => this.toggleMute());
    this.bMenu = this.hudBtn('menu', 'Menu (Esc)', () => this.openMenu());
    btns.append(this.bTask, this.bQuest, this.bSkill, this.bMute, this.bMenu);
    hud.append(stats, btns);
    root.appendChild(hud);

    this.carryEl = h('div', 'pcl-carry');
    root.appendChild(this.carryEl);
    this.sceneLabel = h('div', 'pcl-scene-label');
    root.appendChild(this.sceneLabel);
    this.ctxBar = h('div', 'pcl-ctxbar');
    root.appendChild(this.ctxBar);
    this.ctxQuick = h('div', 'pcl-ctxquick');
    root.appendChild(this.ctxQuick);
    // 5.0: petunjuk aksi yang mudah dibaca (pengganti teks pixel di atas pemain)
    this.actHint = h('div', 'pcl-acthint pcl-hide');
    this.actKey = h('span', 'pcl-key', 'E');
    this.actText = h('span', null, '');
    this.actHint.append(this.actKey, this.actText);
    root.appendChild(this.actHint);
    this.buildTouch();
    this.toastEl = h('div', 'pcl-toasts');
    root.appendChild(this.toastEl);
    this.layer = h('div', 'pcl-layer');
    root.appendChild(this.layer);
    this.host.appendChild(root);
  }

  hudBtn(icon, title, fn) {
    const b = h('button', 'pcl-hbtn');
    b.title = title;
    b.setAttribute('aria-label', title);
    b.appendChild(iconEl(icon, 18));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play('click');
      fn();
    });
    return b;
  }

  setHudIcon(btn, icon) {
    const old = btn.querySelector('canvas');
    const n = iconEl(icon, 18);
    if (old) btn.replaceChild(n, old);
    else btn.prepend(n);
  }

  /* ---------- Siklus hidup ---------- */
  on(el, type, fn, opts) {
    el.addEventListener(type, fn, opts);
    this.listeners.push([el, type, fn, opts]);
  }

  bindInput() {
    const root = this.root;
    this.on(root, 'keydown', (e) => this.onKey(e, true));
    this.on(root, 'keyup', (e) => this.onKey(e, false));
    this.on(root, 'focusout', () => this.clearKeys());
    this.on(window, 'blur', () => this.clearKeys());
    this.on(
      root,
      'pointerdown',
      (e) => {
        this.audio.unlock();
        if (e.pointerType === 'touch') this.setTouchDetected();
        const tag = e.target && e.target.tagName;
        if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') {
          try {
            root.focus({ preventScroll: true });
          } catch (err) {
            root.focus();
          }
        }
      },
      true
    );
    this.on(this.canvas, 'pointerdown', (e) => this.onCanvasDown(e));
    this.on(this.canvas, 'pointermove', (e) => this.onCanvasMove(e));
    this.on(this.canvas, 'pointerup', (e) => this.onCanvasUp(e));
    this.on(this.canvas, 'pointercancel', () => (this.ptrDown = null));
    this.on(this.canvas, 'contextmenu', (e) => e.preventDefault());
    this.on(
      root,
      'touchmove',
      (e) => {
        e.stopPropagation();
        if (!(e.target && e.target.closest && e.target.closest('.pcl-scroll'))) e.preventDefault();
      },
      { passive: false }
    );
    this.on(root, 'touchstart', (e) => e.stopPropagation(), { passive: true });
    this.on(root, 'touchend', (e) => e.stopPropagation(), { passive: true });
    this.on(document, 'visibilitychange', () => {
      if (document.hidden) {
        this.clearKeys();
        this.requestSave(true);
      }
    });
    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(root);
    }
  }

  clearKeys() {
    this.keys = Object.create(null);
  }

  destroy() {
    if (!this.running && !this.root) return;
    this.running = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.saveTO);
    try {
      this.doSave();
    } catch (e) {
      console.error(e);
    }
    for (const [el, t, f, o] of this.listeners) el.removeEventListener(t, f, o);
    this.listeners = [];
    if (this.ro) this.ro.disconnect();
    this.audio.destroy();
    if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
  }

  /* ---------- Ukuran layar (canvas responsif, skala bilangan bulat) ---------- */
  resize(force) {
    const r = this.root.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    const dpr = Math.min(window.devicePixelRatio || 1, this.settings.eco61 ? 1 : [1,1.5,2,3][this.settings.gfx61??2] || 2);
    const pw = Math.round(r.width * dpr);
    const ph = Math.round(r.height * dpr);
    if (!force && pw === this.pw && ph === this.ph) return;
    this.pw = pw;
    this.ph = ph;
    this.dpr = dpr;
    this.cssW = r.width;
    this.cssH = r.height;
    this.canvas.width = pw;
    this.canvas.height = ph;
    const S = Math.max(1, Math.floor(Math.min(pw / 256, ph / 250)) + (this.st.six?.journey63?.zoom || 0));
    this.S = S;
    this.vw = Math.ceil(pw / S);
    this.vh = Math.ceil(ph / S);
    this.buf.width = this.vw;
    this.buf.height = this.vh;
    this.lightCv.width = this.vw;
    this.lightCv.height = this.vh;
    this.bctx.imageSmoothingEnabled = false;
    this.ctx.imageSmoothingEnabled = false;
    this.root.classList.toggle('pcl-narrow', r.width < 620);
    this.root.classList.toggle('pcl-tiny', r.width < 420);
    this.root.classList.toggle('pcl-short', r.height < 460);
    this.cam.init = false;
  }

  viewInsets() {
    const k = this.dpr / this.S;
    const hudH = this.hud ? this.hud.offsetHeight + 8 : 40;
    const bottom = this.root.classList.contains('pcl-touch-on') ? 70 : 24;
    return { top: hudH * k, bottom: bottom * k };
  }

  /* ---------- Loop ---------- */
  frame(ts) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this._frame);
    const limit = this.settings.eco61 ? 20 : [24,30,45,60][this.settings.gfx61??2] || 48;
    // Jadwal bingkai berikutnya disimpan, supaya setelan 45 benar-benar rata-rata 45 di layar 60 Hz (dulu jatuh ke 30).
    if (ts < (this._jadwal || 0) - 1) return;
    this._jadwal = Math.max((this._jadwal || ts) + 1000 / limit, ts);
    let dt = (ts - this.last) / 1000;
    this.last = ts;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.1) dt = 0.1;
    if (!this.root.isConnected || this.root.offsetWidth === 0) {
      if(this.panel?.id==='emr') this.panel.at61=0;
      return;
    }
    this.resizeT -= dt;
    if (this.resizeT <= 0) {
      this.resizeT = 0.6;
      this.resize();
    }
    try {
      this.update(dt);
      if (!this.panel?.screen61) this.render();
    } catch (err) {
      console.error('[Pixel Clinic]', err);
      this.errCount = (this.errCount || 0) + 1;
      if (this.errCount > 30) {
        this.running = false;
        this.toast('Terjadi galat. Tutup & buka kembali game.', 'bad');
      }
    }
  }

  update(dt) {
    this.anim += dt;
    if ((this._qaTick = (this._qaTick || 0) + 1) % 15 === 0 && !this.panel) this.refreshQuickActions();
    // 5.0: pengingat istirahat mata setiap 30 menit bermain
    this._playT = (this._playT || 0) + Math.min(dt, 0.25);
    if (this._playT > 1800) {
      this._playT = 0;
      if (this.settings.eyeBreak !== false && !this.title) this.toast('👀 Sudah 30 menit bermain — istirahatkan mata ±20 detik dengan melihat benda yang jauh.', 'good');
    }
    this.updateFade(dt);
    const paused = !!(this.panel || this.decor || this.title || this.fadeDir || this.sleeping);
    if (this.sleeping) this.updateSleep(dt);
    PCL_TIME_MIN = this.st.time;
    PCL_MUSIC_ON = !!(this.settings.music && !this.settings.muted && this.audio.ctx);
    this.updateEmotes(dt);
    this.updateWeather(dt);
    this.updateFly();
    if (this._giftQ) this.deliverGift();
    this._achT = (this._achT || 0) - dt;
    if (this._achT <= 0) {
      this._achT = 3;
      if (!this.title) this.checkAch();
    }
    if (!paused) {
      this.updateTime(dt * (this.settings.speed61 || 1));
      this.updatePlayer(dt);
      this.updateClinic(dt);
      this.updateCat(dt);
      this.updateLife(dt);
      this.updateRegen(dt);
      this.saveTimer += dt;
      if (this.saveTimer > 20) {
        this.saveTimer = 0;
        this.requestSave();
      }
    }
    if (this.mini) this.updateMini(dt);
    if (this.panel && this.panel.tick) this.panel.tick(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);
    this.updateTarget();
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.2;
      this.updateHUD();
    }
  }

  /* ---------- Input keyboard ---------- */
  onKey(e, down) {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code || '';
    if (down && this.mg && this.panel && this.mg.key && !e.repeat && this.mg.key(code)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (down && this.panel && this.panel.emrNav && (code === 'ArrowRight' || code === 'ArrowLeft')) {
      e.preventDefault();
      this.panel.emrNav(code === 'ArrowRight' ? 1 : -1);
      return;
    }
    const key = (e.key || '').toLowerCase();
    const dirMap = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
    const keyMap = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
    const dir = dirMap[code] || keyMap[key];
    let handled = true;
    if (dir) {
      this.keys[dir] = down;
      if (down && this.title) handled = true;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
      this.keys.run = down;
    } else if (down) {
      if (e.repeat && (code === 'Space' || code === 'KeyE' || code === 'Enter')) {
        handled = true;
      } else if (code === 'Space' || code === 'KeyE' || code === 'Enter' || key === ' ' || key === 'e') {
        this.pressAction();
      } else if (code === 'Escape' || key === 'escape') {
        this.pressBack();
      } else if (code === 'KeyQ' || key === 'q') {
        if (!this.title) this.panel && this.panel.id === 'quests' ? this.closePanel() : this.openQuests();
      } else if (code === 'KeyT' || key === 't') {
        if (!this.title) this.panel && this.panel.id === 'tasks' ? this.closePanel() : this.openTasks();
      } else if (code === 'KeyL' || key === 'l') {
        if (!this.title) this.panel && this.panel.id === 'log' ? this.closePanel() : this.openLogbook();
      } else if (code === 'KeyK' || key === 'k') {
        if (!this.title) this.panel && this.panel.id === 'skills' ? this.closePanel() : this.openSkills();
      } else if (code === 'KeyM' || key === 'm') {
        this.toggleMute();
      } else if (code === 'KeyP' || key === 'p') {
        if (!this.title) this.takePhoto();
      } else if (code === 'KeyB' || key === 'b') {
        if (!this.title && !this.panel) this.toggleDecor();
      } else if (code === 'KeyR' || key === 'r') {
        if (this.decor) this.decorRotate();
        else handled = false;
      } else if (code === 'Delete' || code === 'Backspace') {
        if (this.decor) this.decorStore();
        else handled = false;
      } else {
        handled = false;
      }
    } else {
      handled = ['Space', 'KeyE', 'Enter', 'Escape'].includes(code);
    }
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  pressAction() {
    this.audio.unlock();
    if (this.title) {
      this.startFromTitle();
      return;
    }
    if (this.mg && this.panel) {
      if (this.mg.press) this.mg.press();
      return;
    }
    if (this.mini) {
      this.hitMini();
      return;
    }
    if (this.panel || this.decor || this.sleeping || this.fadeDir) return;
    if (this.busy) return;
    if (this.player.seat) {
      this.standUp();
      return;
    }
    if (this.target) this.runTarget(this.target);
    else this.toast('Tidak ada yang bisa diinteraksi di dekatmu.');
  }

  pressBack() {
    if (this.title) return;
    if (this.mini) {
      this.mini = null;
      this.closePanel();
      return;
    }
    if (this.panel) {
      this.closePanel();
      return;
    }
    if (this.decor) {
      this.exitDecor();
      return;
    }
    if (this.busy) {
      this.cancelBusy();
      return;
    }
    if (this.player.seat) {
      this.standUp();
      return;
    }
    this.openMenu();
  }

  /* ---------- Pointer pada canvas (klik / tap) ---------- */
  toWorld(e) {
    const r = this.canvas.getBoundingClientRect();
    const vx = ((e.clientX - r.left) * (this.pw / r.width)) / this.S;
    const vy = ((e.clientY - r.top) * (this.ph / r.height)) / this.S;
    return { x: vx - this.offX, y: vy - this.offY };
  }
  onCanvasDown(e) {
    this.ptrDown = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (this.decor) this.decorPointer(e, 'move');
  }
  onCanvasMove(e) {
    if (this.decor) this.decorPointer(e, 'move');
  }
  onCanvasUp(e) {
    const d = this.ptrDown;
    this.ptrDown = null;
    if (!d) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return;
    if (this.title) {
      return;
    }
    if (this.decor) {
      this.decorPointer(e, 'tap');
      return;
    }
    if (this.panel || this.sleeping || this.fadeDir) return;
    this.handleTap(e);
  }

  /* ---------- Simpan ---------- */
  serialize() {
    const st = this.st;
    this.snapshot61();
    st.player.a = Math.round(this.player.a * 100) / 100;
    st.player.b = Math.round(this.player.b * 100) / 100;
    st.player.dir = this.player.dir;
    st.player.scene = this.scene.id;
    st.time = Math.round(st.time * 10) / 10;
    return JSON.parse(JSON.stringify(st));
  }
  requestSave(now) {
    if(!this.running) return;
    clearTimeout(this.saveTO);
    if (now) this._saveNow = true;
    this.saveTO = setTimeout(() => this.doSave(), now ? 10 : 900);
  }
  doSave() {
    if (!this.opts.onSave) return;
    const now = !!this._saveNow;
    this._saveNow = false;
    try {
      const r = this.opts.onSave({ save: this.serialize(), settings: Object.assign({}, this.settings), slots61: this.slots61 || [] }, now);
      if (r && r.catch) r.catch((err) => console.error('[Pixel Clinic] gagal menyimpan', err));
    } catch (err) {
      console.error('[Pixel Clinic] gagal menyimpan', err);
    }
  }
}
