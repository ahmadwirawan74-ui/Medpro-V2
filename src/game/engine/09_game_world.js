
/* ===================================================================
 * 09 — DUNIA: peta, gerak & tabrakan, kamera, interaksi, waktu, tidur
 * =================================================================== */

function rectDist(px, py, a0, b0, a1, b1) {
  const cx = clamp(px, a0, a1);
  const cy = clamp(py, b0, b1);
  return [Math.hypot(px - cx, py - cy), cx, cy];
}

Object.assign(PixelClinicGame.prototype, {
  /* ---------- Peta ---------- */
  makeObj(o) {
    const def = ITEMS[o.type];
    const rot = o.rot ? 1 : 0;
    return Object.assign({}, o, { def, rot, w: rot ? def.d : def.w, d: rot ? def.w : def.d, data: o.data || {} });
  },

  rebuildScene(id) {
    const def = SCENE_DEFS[id];
    let list;
    if (id === 'house') list = this.st.house.items;
    else if (def.hospital) list = hospitalLayout(id, this.st);
    else if (def.town) list = townLayout(id, this.st);
    else list = yardLayout(this.st);
    const old = this.scenes[id];
    const objects = list.map((o) => this.makeObj(o));
    const sc = { id, def, W: def.W, H: def.H, objects, solid: new Uint8Array(def.W * def.H), bg: null, bgPhase: '' };
    for (const o of objects) {
      if (old) {
        const prev = old.objects.find((p) => (o.uid ? p.uid === o.uid : p.type === o.type && p.a === o.a && p.b === o.b));
        if (prev) o.data = prev.data;
      }
      if (!o.def.solid) continue;
      for (let a = o.a; a < o.a + o.w; a++) {
        for (let b = o.b; b < o.b + o.d; b++) {
          if (a >= 0 && b >= 0 && a < def.W && b < def.H) sc.solid[b * def.W + a] = 1;
        }
      }
    }
    this.scenes[id] = sc;
    if (this.scene && this.scene.id === id) this.scene = sc;
    return sc;
  },

  solidAt(sc, a, b) {
    if (a < 0 || b < 0 || a >= sc.W || b >= sc.H) return true;
    return sc.solid[b * sc.W + a] === 1;
  },

  inExit(a, b) {
    for (const ex of this.scene.def.exits) {
      if (a >= ex.a0 && a <= ex.a1 && b >= ex.b0 && b <= ex.b1 && !this.exitLocked(ex)) return ex;
    }
    return null;
  },
  exitLocked(ex) {
    return !!(ex.room && ROOM_INFO[ex.room] && !ROOM_INFO[ex.room].open(this.st));
  },
  exitAct(ex) {
    if (this.exitLocked(ex)) {
      const R = ROOM_INFO[ex.room];
      return {
        label: 'Terkunci: ' + R.name,
        fn: () => {
          this.audio.play('error');
          this.toast(R.name + ' belum dibangun. Bangun lewat Manajemen Fasilitas (meja pendaftaran).');
          this.openFacility();
        },
      };
    }
    const label = ex.to === 'lobby' && this.scene.id === 'yard' ? 'Masuk ' + FAC_TIERS[this.st.fac.tier].name : ex.label;
    return { label, fn: () => this.goScene(ex.to, ex.spawn) };
  },
  restoreQueueTv() {
    const tv = this.scenes.lobby && this.scenes.lobby.objects.find((o) => o.role === 'tvq');
    if (tv) tv.data.q = this.st.daily.called || 0;
  },

  blocked(a, b, r) {
    const sc = this.scene;
    if (a < r || b < r || a > sc.W - r || b > sc.H - r) {
      if (!this.inExit(a, b)) return true;
      if (a < -0.4 || b < -0.4 || a > sc.W + 0.4 || b > sc.H + 0.4) return true;
    }
    const a0 = Math.floor(a - r);
    const a1 = Math.floor(a + r);
    const b0 = Math.floor(b - r);
    const b1 = Math.floor(b + r);
    for (let ta = a0; ta <= a1; ta++) {
      for (let tb = b0; tb <= b1; tb++) {
        if (ta < 0 || tb < 0 || ta >= sc.W || tb >= sc.H) continue;
        if (sc.solid[tb * sc.W + ta]) return true;
      }
    }
    return false;
  },

  fixPlayerPosition() {
    const p = this.player;
    if (!this.blocked(p.a, p.b, 0.24)) return;
    const t = this.nearestFreeTile(this.scene, Math.floor(p.a), Math.floor(p.b));
    if (t) {
      p.a = t[0] + 0.5;
      p.b = t[1] + 0.5;
    }
  },

  nearestFreeTile(sc, a, b, avoid) {
    let best = null;
    let bd = 1e9;
    for (let ta = 0; ta < sc.W; ta++) {
      for (let tb = 0; tb < sc.H; tb++) {
        if (sc.solid[tb * sc.W + ta]) continue;
        if (avoid && avoid(ta, tb)) continue;
        const d = (ta - a) * (ta - a) + (tb - b) * (tb - b);
        if (d < bd) {
          bd = d;
          best = [ta, tb];
        }
      }
    }
    return best;
  },

  /* ---------- Pindah peta ---------- */
  goScene(to, spawn) {
    if (this.fadeDir) return;
    this.fadeDir = 1;
    this.pending = { to, spawn };
    this.player.path = null;
    this.player.onArrive = null;
    this.audio.play('door');
  },

  updateFade(dt) {
    if (this.fadeDir === 1) {
      this.fade += dt * 4;
      if (this.fade >= 1) {
        this.fade = 1;
        this.fadeDir = -1;
        if (this.pending) {
          const pd = this.pending;
          this.pending = null;
          if (pd.fn) pd.fn();
          else this.switchScene(pd.to, pd.spawn);
        }
      }
    } else if (this.fadeDir === -1) {
      this.fade -= dt * 3;
      if (this.fade <= 0) {
        this.fade = 0;
        this.fadeDir = 0;
      }
    }
  },

  switchScene(to, spawn) {
    const prev = this.scene.id;
    this.scene = this.scenes[to];
    const p = this.player;
    p.seat = null;
    if (spawn) {
      p.a = spawn[0];
      p.b = spawn[1];
      p.dir = spawn[2] || 'down';
    }
    this.fixPlayerPosition();
    this.cam.init = false;
    if (SCENE_DEFS[to].hospital && !SCENE_DEFS[prev].hospital) {
      this.eventArrive();
      if (this.clinicOpenNow() && !this.patients.some((q) => q.unit === 'poli')) this.spawnTimer = Math.min(this.spawnTimer, 2.5);
      if (!this.st.daily.clinicVisit) {
        this.st.daily.clinicVisit = true;
        const nm = FAC_TIERS[this.st.fac.tier].name;
        if (this.clinicOpenNow()) this.toast(nm + ' buka! Pasien mendaftar di lobi — periksa mereka di Poli Umum.');
        else this.toast(this.opsClosedText ? this.opsClosedText() : 'Poli buka pukul 07:00–21:00' + (this.st.fac.igd ? ', IGD 06:30–23:00.' : '.'));
      }
    }
    if (to === 'house' && this.decorPending) {
      const it = this.decorPending;
      this.decorPending = null;
      setTimeout(() => this.enterDecor(it), 50);
    }
    this.updateContextBar();
    this.showSceneLabel();
    this.catGreet();
    this.requestSave();
  },

  showSceneLabel() {
    const def = SCENE_DEFS[this.scene.id];
    this.sceneLabel.textContent = this.scene.id === 'lobby' ? FAC_TIERS[this.st.fac.tier].name + ' — Lobi' : def.name;
    this.sceneLabel.classList.remove('pcl-show');
    void this.sceneLabel.offsetWidth;
    this.sceneLabel.classList.add('pcl-show');
  },

  /* ---------- Pemain ---------- */
  updatePlayer(dt) {
    const p = this.player;
    if (this.busy) {
      p.moving = false;
      this.updateBusy(dt);
      if (this.inputVector()) this.cancelBusy();
      return;
    }
    let mv = this.inputVector();
    if (mv) {
      p.path = null;
      p.onArrive = null;
      if (p.seat) this.standUp();
    }
    let ia = 0;
    let ib = 0;
    if (mv) {
      ia = mv.x + mv.y;
      ib = mv.y - mv.x;
      const l = Math.hypot(ia, ib) || 1;
      ia /= l;
      ib /= l;
    } else if (p.path) {
      const d = this.followPath();
      if (d) {
        ia = d[0];
        ib = d[1];
      }
    }
    if (p.seat) {
      p.moving = false;
      return;
    }
    if (ia || ib) {
      const b = this.buffs();
      // 5.9: kota luas → langkah sedikit lebih cepat
      let speed = 2.5 * (1 + b.walk) * (this.scene.def.city ? 1.45 : 1);
      if(this.mount63&&this.scene.id==="yard"){const tile=cityTile(Math.floor(p.a),Math.floor(p.b));const fast=[CT.ROAD,CT.CROSS].includes(tile);
        const limit=fast?({motor:7.3,sedan:6.7,ambulans:8.2}[this.mount63]||6):2.8;
        this.driveSpeed65=Math.min(limit,(this.driveSpeed65||0)+dt*12);
        speed=this.brake65?0:this.driveSpeed65;
        if(p.path?.length) speed=Math.min(speed,Math.hypot(p.path[0][0]+.5-p.a,p.path[0][1]+.5-p.b)/Math.max(dt,.001));
        }else if (this.keys.run) speed *= 1.55;
      if (!this.mount63 && mv && mv.mag > 0.9 && this.touchVec.active) speed *= 1.3;
      const oa = p.a;
      const ob = p.b;
      this.movePlayer(ia * speed * dt, ib * speed * dt);
      const moved = Math.hypot(p.a - oa, p.b - ob);
      p.moving = moved > 0.0005;
      p.walkT += dt * (this.keys.run ? 1.5 : 1);
      const sx = ia - ib;
      const sy = (ia + ib) * 0.5;
      if (Math.abs(sx) > Math.abs(sy) * 1.05) p.dir = sx > 0 ? 'right' : 'left';
      else p.dir = sy > 0 ? 'down' : 'up';
      if (p.moving) {
        p.idleT = 0;
        const stepIdx = Math.floor(p.walkT * 8);
        if (stepIdx !== p.lastStep) {
          p.lastStep = stepIdx;
          if (!this.mount63 && stepIdx % 2 === 0) {
            this.audio.play('step');
            this.st.stats.steps++;
            this.questEvent('walk', 1);
            if (Math.random() < 0.3) this.puff(p.a, p.b);
          }
        }
        p.stuckT = 0;
      } else if (p.path) {
        p.stuckT += dt;
        if (p.stuckT > 0.7) {
          p.path = null;
          p.onArrive = null;
          p.stuckT = 0;
        }
      }
    } else {
      p.moving = false;
      p.idleT += dt;
    }
    p.blinkT -= dt;
    if (p.blinkT < -0.14) p.blinkT = 2.5 + Math.random() * 3;
    const ex = this.inExit(p.a, p.b);
    if (ex) this.goScene(ex.to, ex.spawn);
  },

  inputVector() {
    let x = 0;
    let y = 0;
    if (this.keys.left) x -= 1;
    if (this.keys.right) x += 1;
    if (this.keys.up) y -= 1;
    if (this.keys.down) y += 1;
    if (this.touchVec.active && this.touchVec.mag > 0.2) {
      return { x: this.touchVec.x, y: this.touchVec.y, mag: this.touchVec.mag };
    }
    if (!x && !y) return null;
    return { x, y, mag: 1 };
  },

  movePlayer(da, db) {
    const p = this.player;
    const r = 0.24;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(da), Math.abs(db)) / 0.15));
    for (let i = 0; i < steps; i++) {
      const na = p.a + da / steps;
      if (!this.blocked(na, p.b, r)) p.a = na;
      const nb = p.b + db / steps;
      if (!this.blocked(p.a, nb, r)) p.b = nb;
    }
  },

  followPath() {
    const p = this.player;
    for (let guard = 0; guard < 4 && p.path && p.path.length; guard++) {
      const n = p.path[0];
      const tx = n[0] + 0.5;
      const ty = n[1] + 0.5;
      const dx = tx - p.a;
      const dy = ty - p.b;
      const d = Math.hypot(dx, dy);
      if (d < 0.1) {
        p.path.shift();
        continue;
      }
      return [dx / d, dy / d];
    }
    p.path = null;
    const cb = p.onArrive;
    p.onArrive = null;
    if (cb) cb();
    return null;
  },

  walkToTiles(goals, onArrive) {
    const p = this.player;
    const sc = this.scene;
    const sa = clamp(Math.floor(p.a), 0, sc.W - 1);
    const sb = clamp(Math.floor(p.b), 0, sc.H - 1);
    const path = findPath(sc.W, sc.H, sc.solid, sa, sb, goals, false, !!this.mount63&&sc.id==='yard');
    if (!path) {
      this.toast('Tidak bisa ke sana.');
      return false;
    }
    p.path = path.slice(1);
    p.onArrive = onArrive || null;
    if (!p.path.length) {
      p.path = null;
      p.onArrive = null;
      if (onArrive) onArrive();
    }
    return true;
  },

  adjacentTiles(o) {
    const sc = this.scene;
    const out = [];
    for (let a = o.a - 1; a <= o.a + o.w; a++) {
      for (let b = o.b - 1; b <= o.b + o.d; b++) {
        if (a >= o.a && a < o.a + o.w && b >= o.b && b < o.b + o.d) continue;
        if (a < 0 || b < 0 || a >= sc.W || b >= sc.H) continue;
        if (sc.solid[b * sc.W + a]) continue;
        out.push([a, b]);
      }
    }
    return out;
  },

  faceToward(a, b) {
    const p = this.player;
    const da = a - p.a;
    const db = b - p.b;
    const sx = da - db;
    const sy = (da + db) * 0.5;
    if (Math.abs(sx) > Math.abs(sy)) p.dir = sx > 0 ? 'right' : 'left';
    else p.dir = sy > 0 ? 'down' : 'up';
  },

  /* ---------- Kamera ---------- */
  updateCamera(dt) {
    const sc = this.scene;
    const W = sc.W;
    const H = sc.H;
    const WH = sc.def.wallH;
    const ins = this.viewInsets();
    const viewH = this.vh - ins.top - ins.bottom;
    this.viewCY = ins.top + viewH / 2;
    let tx;
    let ty;
    if (this.decor || this.title) {
      tx = isoX(W / 2, H / 2);
      ty = isoY(W / 2, H / 2) - WH / 2 + 6;
    } else {
      tx = isoX(this.player.a, this.player.b);
      ty = isoY(this.player.a, this.player.b) - 16;
    }
    const minX = -H * 16 - 8;
    const maxX = W * 16 + 8;
    const minY = -WH - 10;
    const maxY = (W + H) * 8 + SLAB + 14;
    const halfW = this.vw / 2;
    const halfH = viewH / 2;
    if (maxX - minX <= this.vw) tx = (minX + maxX) / 2;
    else tx = clamp(tx, minX + halfW, maxX - halfW);
    if (maxY - minY <= viewH) ty = (minY + maxY) / 2;
    else ty = clamp(ty, minY + halfH, maxY - halfH);
    if (!this.cam.init) {
      this.cam.x = tx;
      this.cam.y = ty;
      this.cam.init = true;
    } else {
      const k = Math.min(1, dt * 7);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
    }
  },

  /* ---------- Waktu & energi ---------- */
  updateTime(dt) {
    const st = this.st;
    st.time += dt * TIME_SCALE;
    const ph = phaseOf(st.time);
    if (ph !== this.phase) {
      this.phase = ph;
      for (const k in this.scenes) this.scenes[k].bg = null;
      this.audio.setNight(ph === 'malam');
      if (ph === 'malam') this.toast('Malam tiba. Jangan lupa tidur sebelum jam 24:00!');
      if (ph === 'siang') this.toast('Selamat siang, Dok!');
      if (ph === 'sore') this.toast(this.opsSoreText ? this.opsSoreText() : 'Sore hari — klinik tutup pukul 21:00.');
    }
    if (!this.opsTick && !st.daily.closeWarn && st.time >= CLINIC_CLOSE) {
      st.daily.closeWarn = true;
      this.toast('Klinik tutup. Pasien baru tidak datang lagi hari ini.');
    }
    if (!st.daily.lateWarn && st.time >= 1380) {
      st.daily.lateWarn = true;
      this.toast('Sudah jam 23:00! Segera pulang dan tidur.', 'bad');
    }
    if (st.time >= 1440) this.passOut();
  },

  updateRegen(dt) {
    const st = this.st;
    const max = maxEnergy(st);
    if (st.energy >= max) {
      st.energy = Math.min(st.energy, max);
      return;
    }
    const p = this.player;
    let rate = 0;
    if (this.scene.id === 'house') {
      const b = this.buffs();
      rate = 0.3 * (1 + b.homeRegen);
      if (p.seat) rate += 0.6;
      const tv = this.scene.objects.find((o) => o.type === 'tv_set' && o.data.on);
      if (tv) rate += 0.2;
    } else if (p.seat) {
      rate = 0.35;
    }
    if (rate > 0) st.energy = Math.min(max, st.energy + rate * dt);
  },

  buffs() {
    return calcBuffs(this.st);
  },

  addEnergy(n) {
    const st = this.st;
    const max = maxEnergy(st);
    const before = st.energy;
    st.energy = clamp(st.energy + n, 0, max);
    const got = Math.round(st.energy - before);
    if (n > 0) this.floatText((got > 0 ? '+' : '') + got + ' ENERGI', '#ffd84d');
    this.updateHUD(true);
    return got;
  },

  useEnergy(n) {
    if (this.st.energy < n) {
      this.audio.play('error');
      this.toast('Energi tidak cukup! Istirahat di rumah atau beli minuman.', 'bad');
      return false;
    }
    this.st.energy -= n;
    this.floatText('-' + n + ' ENERGI', '#ff9a7a');
    this.updateHUD(true);
    return true;
  },

  ensureDay() {
    const st = this.st;
    if (!st.quests || st.quests.day !== st.day) {
      st.quests = { day: st.day, list: genQuests(st) };
    }
    st.energy = Math.min(st.energy, maxEnergy(st));
  },

  /* ---------- Tidur & hari baru ---------- */
  askSleep(o) {
    const early = this.st.time < 1080;
    this.confirm(
      'Tidur sampai besok?',
      early ? 'Masih ' + PHASE_NAME[this.phase].toLowerCase() + '. Hari ini akan berakhir lebih cepat, lho.' : 'Energi akan pulih dan hari baru dimulai. Progres disimpan otomatis.',
      'Tidur',
      () => this.startSleep(o)
    );
  },

  startSleep(o) {
    this.player.path = null;
    this.player.seat = null;
    this.sleeping = { t: 0, bed: o, done: false };
    this.audio.play('sleep');
  },

  updateSleep(dt) {
    const s = this.sleeping;
    s.t += dt;
    if (Math.random() < dt * 2.5 && s.bed) {
      const sl = s.bed.def.sleep;
      const ha = s.bed.rot ? sl.head[1] : sl.head[0];
      const hb = s.bed.rot ? sl.head[0] : sl.head[1];
      this.spawnParticle('zzz', isoX(s.bed.a + ha, s.bed.b + hb) + 4, isoY(s.bed.a + ha, s.bed.b + hb, sl.head[2]) - 10);
    }
    if (s.t > 1.6 && !s.done) {
      this.fade = Math.min(1, (s.t - 1.6) / 0.8);
    }
    if (s.t > 2.5 && !s.done) {
      s.done = true;
      this.fade = 1;
      const def = s.bed ? s.bed.def : null;
      this.newDay({ comfort: def ? def.comfort : 0.6, fresh: def ? !!def.deluxe : false });
      this.fadeDir = -1;
      this.sleeping = null;
      const p = this.player;
      if (s.bed) {
        const t = this.adjacentTiles(s.bed)[0];
        if (t) {
          p.a = t[0] + 0.5;
          p.b = t[1] + 0.5;
        }
      }
      p.dir = 'down';
    }
  },

  passOut() {
    if (this.passingOut) return;
    this.passingOut = true;
    this.st.time = 1439.9;
    this.player.path = null;
    this.fadeDir = 1;
    this.pending = {
      fn: () => {
        this.passingOut = false;
        this.scene = this.scenes.house;
        const bed = this.scene.objects.find((o) => o.def.interact === 'sleep');
        const p = this.player;
        if (bed) {
          const t = this.adjacentTiles(bed)[0];
          if (t) {
            p.a = t[0] + 0.5;
            p.b = t[1] + 0.5;
          }
        } else {
          p.a = 3.5;
          p.b = 5.5;
        }
        this.fixPlayerPosition();
        this.cam.init = false;
        this.st.rep = Math.max(0, this.st.rep - 2);
        this.newDay({ comfort: 0.5, passOut: true });
        this.updateContextBar();
      },
    };
  },

  newDay(opts) {
    const st = this.st;
    const prev = Object.assign({}, st.today);
    st.day += 1;
    st.time = opts.passOut ? 480 : DAY_START;
    st.energy = Math.round(maxEnergy(st) * clamp(opts.comfort == null ? 1 : opts.comfort, 0.3, 1));
    st.buff.fresh = !!opts.fresh;
    st.buff.fit = false;
    st.daily = {};
    st.mail = true;
    st.today = { cases: 0, coins: 0, xp: 0, dxOk: 0, igd: 0 };
    const missed = this.newDayWard();
    st.quests = { day: st.day, list: genQuests(st) };
    // Pasien yang masih dalam perjalanan ke bangsal tetap tercatat dirawat.
    for (const pt of this.patients) if (!pt.gone && pt.state === 'toWard' && pt.spot) this.admitPatient(pt, true);
    this.patients = [];
    this.jobs = [];
    this.carry = null;
    this.busy = null;
    this.initStaff();
    this.restoreQueueTv();
    this.igdTimer = 25;
    opts.missed = missed;
    this.phase = phaseOf(st.time);
    this.audio.setNight(false);
    this.rebuildScene('yard');
    for (const k in this.scenes) this.scenes[k].bg = null;
    this.spawnTimer = 4;
    this.updateCarry();
    this.updateHUD(true);
    this.requestSave(true);
    this.showDaySummary(prev, opts);
  },

  /* ---------- Target interaksi ---------- */
  objAction(o) {
    const st = this.st;
    if (o.spot) {
      const sid = this.scene.id;
      const short = (n) => n.split(' ').slice(0, 2).join(' ');
      if (sid === 'inap') {
        const w = this.wardAt(o.spot);
        if (w) return { label: (w.visited ? 'Lihat ' : 'Visite ') + short(w.name), fn: () => this.openVisite(w) };
        return null;
      }
      const pt = this.patients.find((p) => !p.gone && p.spotScene === sid && p.spot === o.spot);
      if (!pt) return null;
      if (pt.state === 'inRoom') return { label: (pt.emr.opened ? 'Rekam Medis ' : 'Periksa ') + short(pt.name), fn: () => this.openEMR(pt) };
      if (pt.state === 'wait') return { label: 'Panggil ' + short(pt.name) + ' ke Poli', fn: () => this.callToPoli(pt) };
      if (pt.state === 'waitPharm') {
        if (this.carry) return { label: 'Serahkan Obat', fn: () => this.givePrescription(pt) };
        return { label: 'Resep ' + short(pt.name), fn: () => this.toast('Resep ' + pt.name + ': ' + pt.rxOrder.drugs.map(medDrugName).join(', ') + '. Siapkan di Meja Racik.') };
      }
      return null;
    }
    switch (o.def.interact) {
      case 'sleep':
        return { label: 'Tidur', fn: () => this.askSleep(o) };
      case 'wardrobe':
        return { label: 'Lemari Pakaian', fn: () => this.openWardrobe() };
      case 'shop':
        return { label: 'Belanja Online', fn: () => this.openShop() };
      case 'read':
        return { label: 'Baca Buku', fn: () => this.homeAction('read', o) };
      case 'study':
        return { label: 'Meja Belajar', fn: () => this.homeAction('study', o) };
      case 'exercise':
        return { label: 'Olahraga', fn: () => this.homeAction('exercise', o) };
      case 'piano':
        return { label: 'Main Piano', fn: () => this.homeAction('piano', o) };
      case 'water':
        return { label: 'Siram Tanaman', fn: () => this.homeAction('water', o) };
      case 'snack':
        return { label: 'Ambil Camilan', fn: () => this.homeAction('snack', o) };
      case 'cook':
        return { label: 'Masak', fn: () => this.homeAction('cook', o) };
      case 'eat':
        return { label: 'Sarapan', fn: () => this.homeAction('eat', o) };
      case 'fish':
        return { label: 'Lihat Ikan', fn: () => this.homeAction('fish', o) };
      case 'bath':
        return { label: 'Mandi', fn: () => this.homeAction('bath', o) };
      case 'tv':
        return { label: o.data.on ? 'Matikan TV' : 'Nyalakan TV', fn: () => this.toggleTV(o) };
      case 'sit':
      case 'bench':
        return { label: 'Duduk Santai', fn: () => this.sitOn(o) };
      case 'pharmacy': {
        const n = this.pharmacyQueue().length;
        return { label: n ? 'Meja Racik (' + n + ' resep)' : 'Meja Racik', fn: () => this.openPharmacy() };
      }
      case 'reception':
        return { label: 'Pendaftaran & Fasilitas', fn: () => this.openFacility() };
      case 'kiosk':
        return {
          label: 'Mesin Antrean',
          fn: () => {
            const w = this.patients.filter((p) => p.state === 'wait').length;
            this.audio.play('paper');
            this.toast('Antrean hari ini: ' + (this.st.daily.qno || 0) + ' pasien terdaftar, ' + w + ' menunggu. Nomor terakhir dipanggil: A-' + String(this.st.daily.called || 0).padStart(2, '0') + '.');
          },
        };
      case 'poli_desk': {
        const n = this.patients.filter((p) => p.state === 'wait').length;
        return { label: n ? 'Panggil Pasien (' + n + ' antre)' : 'Meja Dokter', fn: () => this.callNext() };
      }
      case 'lab': {
        const n = this.roomJobs('lab').length;
        return { label: n ? 'Proses Sampel (' + n + ')' : 'Alat Laboratorium', fn: () => this.startProcess('lab') };
      }
      case 'rad': {
        const n = this.roomJobs('rad').length;
        return { label: n ? 'Proses Radiologi (' + n + ')' : 'Alat Radiologi', fn: () => this.startProcess('rad') };
      }
      case 'nurse_station':
        return { label: 'Papan Tugas', fn: () => this.openTasks() };
      case 'vending':
        return { label: 'Beli Minuman', fn: () => this.buyDrink() };
      case 'coffee':
        return { label: 'Seduh Kopi', fn: () => this.homeAction('coffee', o) };
      case 'clock':
        return { label: 'Lihat Jam', fn: () => this.homeAction('clock', o) };
      case 'music':
        return { label: 'Ganti Lagu (' + (PIXEL_TRACKS[this.settings.track || 0] || PIXEL_TRACKS[0]).name + ')', fn: () => this.homeAction('music', o) };
      case 'hamster':
        return { label: 'Beri Makan Hamster', fn: () => this.homeAction('hamster', o) };
      case 'stargaze':
        return { label: 'Teropong Bintang', fn: () => this.homeAction('stargaze', o) };
      case 'quiz':
        return { label: 'Kuis Kilat Diagnosis', fn: () => this.startMG('kuis') };
      case 'arcade':
        return { label: 'Main Arcade Medis', fn: () => this.openTraining() };
      case 'catbed':
        return { label: 'Kasur Kucing', fn: () => this.openCatPanel() };
      case 'game':
        return { label: 'Main Game', fn: () => this.homeAction('game', o) };
      case 'mg_tensi':
        return { label: 'Latihan Ukur Tensi', fn: () => this.startMG('tensi') };
      case 'mg_rjp':
        return { label: 'Simulasi RJP & AED', fn: () => this.startMG('rjp') };
      case 'mg_cuci':
        return { label: 'Latihan Cuci Tangan', fn: () => this.startMG('cuci') };
      case 'mg_kuis':
        return { label: 'Kuis Kilat Diagnosis', fn: () => this.startMG('kuis') };
      case 'mg_hub':
        return { label: 'Pusat Latihan', fn: () => this.openTraining() };
      case 'mail':
        return { label: st.mail ? 'Ambil Surat' : 'Kotak Surat', fn: () => this.readMail() };
      default:
        return null;
    }
  },

  updateTarget() {
    this.target = null;
    if (this.panel || this.decor || this.title || this.fadeDir || this.busy || this.sleeping) {
      this.setActionLabel(this.busy ? 'Batal' : null);
      return;
    }
    const p = this.player;
    if (p.seat) {
      this.setActionLabel('Berdiri');
      return;
    }
    const sc = this.scene;
    const f = DIR_VEC[p.dir] || DIR_VEC.down;
    let best = null;
    let bestScore = 1.0;
    for (const o of sc.objects) {
      if (o.def.flat) continue;
      const act = this.objAction(o);
      if (!act) continue;
      const [d, cx, cy] = rectDist(p.a, p.b, o.a, o.b, o.a + o.w, o.b + o.d);
      if (d > 0.95) continue;
      const facing = d > 0.01 ? ((cx - p.a) * f[0] + (cy - p.b) * f[1]) / d : 1;
      const score = d - facing * 0.3;
      if (score < bestScore) {
        bestScore = score;
        best = { kind: 'obj', obj: o, act };
      }
    }
    for (const ex of sc.def.exits) {
      const d = Math.hypot(p.a - ex.pa, p.b - ex.pb);
      if (d < 1.0 && d - 0.1 < bestScore) {
        bestScore = d - 0.1;
        best = { kind: 'exit', ex, act: this.exitAct(ex) };
      }
    }
    if (this.cat && (this.cat.scene || 'yard') === sc.id) {
      const d = Math.hypot(p.a - this.cat.a, p.b - this.cat.b);
      if (d < 1.0 && d - 0.2 < bestScore) best = { kind: 'cat', act: { label: 'Elus ' + this.catName(), fn: () => this.petCat() } };
    }
    this.target = best;
    this.setActionLabel(best ? best.act.label : null);
  },

  runTarget(t) {
    if (t.kind === 'obj') {
      const o = t.obj;
      this.faceToward(o.a + o.w / 2, o.b + o.d / 2);
    }
    this.audio.play('click');
    t.act.fn();
  },

  /* ---------- Tap / klik di dunia ---------- */
  handleTap(e) {
    const w = this.toWorld(e);
    const p = this.player;
    if (this.busy) return;
    const hit = this.pickAt(w.x, w.y);
    if (hit) {
      this.walkAndInteract(hit);
      return;
    }
    const g = screenToIso(w.x, w.y);
    const sc = this.scene;
    for (const ex of sc.def.exits) {
      if (Math.hypot(g.a - ex.pa, g.b - ex.pb) < 0.8) {
        this.walkAndInteract({ kind: 'exit', ex, act: this.exitAct(ex) });
        return;
      }
    }
    const ta = Math.floor(g.a);
    const tb = Math.floor(g.b);
    if (ta < 0 || tb < 0 || ta >= sc.W || tb >= sc.H) return;
    if (p.seat) this.standUp();
    if (sc.solid[tb * sc.W + ta]) return;
    if (this.walkToTiles([[ta, tb]], null)) this.spawnParticle('marker', isoX(ta + 0.5, tb + 0.5), isoY(ta + 0.5, tb + 0.5));
  },

  pickAt(x, y) {
    const list = this.drawList;
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i];
      if (x < d.wx0 || x >= d.wx1 || y < d.wy0 || y >= d.wy1) continue;
      if (d.obj) {
        const o = d.obj;
        const act = this.objAction(o);
        if (!act) {
          if (d.sprite && spriteHit(d.sprite, x - d.wx0, y - d.wy0)) return null;
          continue;
        }
        if (d.sprite && !spriteHit(d.sprite, x - d.wx0, y - d.wy0) && !d.attachHit) continue;
        return { kind: 'obj', obj: o, act };
      }
      if (d.cat && this.cat && (this.cat.scene || 'yard') === this.scene.id) return { kind: 'cat', act: { label: 'Elus ' + this.catName(), fn: () => this.petCat() } };
    }
    return null;
  },

  walkAndInteract(t) {
    const p = this.player;
    if (p.seat) this.standUp();
    if (t.kind === 'exit') {
      const ex = t.ex;
      const ta = clamp(Math.floor(ex.pa), 0, this.scene.W - 1);
      const tb = clamp(Math.floor(ex.pb), 0, this.scene.H - 1);
      this.walkToTiles([[ta, tb]], () => t.act.fn());
      return;
    }
    if (t.kind === 'cat') {
      const c = this.cat;
      const goals = [];
      for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) if (da || db) goals.push([Math.floor(c.a) + da, Math.floor(c.b) + db]);
      this.walkToTiles(goals.filter((g) => !this.solidAt(this.scene, g[0], g[1])), () => t.act.fn());
      return;
    }
    const o = t.obj;
    const [d] = rectDist(p.a, p.b, o.a, o.b, o.a + o.w, o.b + o.d);
    const run = () => {
      this.faceToward(o.a + o.w / 2, o.b + o.d / 2);
      const act = this.objAction(o);
      if (act) {
        this.audio.play('click');
        act.fn();
      }
    };
    if (d < 0.95) {
      run();
      return;
    }
    this.walkToTiles(this.adjacentTiles(o), run);
  },

  /* ---------- Aksi rumah ---------- */
  homeAction(kind, o) {
    const st = this.st;
    const d = st.daily;
    const done = (msg) => {
      this.audio.play('error');
      this.toast(msg);
    };
    switch (kind) {
      case 'read':
        if (d.read) return done('Sudah membaca hari ini. Besok lagi ya!');
        d.read = true;
        this.gainXP(15);
        this.questEvent('study', 1);
        this.audio.play('quest');
        this.toast('Kamu membaca jurnal kedokteran terbaru. +15 XP');
        this.burst('sparkle', o, 6);
        break;
      case 'study':
        if (!d.study) {
          d.study = true;
          this.gainXP(10);
          this.questEvent('study', 1);
          this.burst('sparkle', o, 6);
          this.toast('Belajar dari Buku Kasus: +10 XP (sekali sehari).');
        }
        this.openLogbook('koleksi');
        break;
      case 'exercise':
        if (d.exercise) return done('Sudah olahraga hari ini. Jangan berlebihan!');
        if (st.energy < 10) return done('Terlalu lelah untuk olahraga.');
        d.exercise = true;
        st.energy -= 10;
        st.time += 20;
        st.buff.fit = true;
        this.audio.play('quest');
        this.toast('Olahraga 20 menit: buff "Bugar" (+10% kecepatan jalan) hari ini. −10 energi');
        this.burst('sparkle', o, 6);
        break;
      case 'piano':
        if (d.piano) {
          this.playJingle();
          return this.toast('Melodi yang indah~');
        }
        d.piano = true;
        this.playJingle();
        this.addEnergy(5);
        this.toast('Bermain piano sebentar. Hati senang! +5 energi');
        this.burst('heart', o, 4);
        break;
      case 'water':
        if (d.water) return done('Tanaman sudah disiram hari ini.');
        d.water = true;
        this.gainXP(3);
        this.audio.play('bubble');
        this.toast('Tanaman tampak segar! +3 XP');
        this.burst('drop', o, 6);
        break;
      case 'snack':
        if ((d.snack || 0) >= 3) return done('Camilan di kulkas sudah habis untuk hari ini.');
        d.snack = (d.snack || 0) + 1;
        this.audio.play('drink');
        this.addEnergy(12);
        this.questEvent('homecare', 1);
        this.toast('Nyam! Camilan sehat (' + d.snack + '/3).');
        break;
      case 'cook':
        if (d.cook) return done('Kamu sudah memasak hari ini.');
        d.cook = true;
        st.time += 30;
        this.audio.play('bubble');
        this.addEnergy(30);
        this.questEvent('homecare', 1);
        this.toast('Masakan rumah yang lezat! (+30 menit)');
        this.burst('heart', o, 4);
        break;
      case 'coffee': {
        if ((d.coffee || 0) >= 2) return done('Sudah 2 cangkir hari ini — jangan berlebihan kafein!');
        d.coffee = (d.coffee || 0) + 1;
        this.audio.play('drink');
        this.addEnergy(15);
        this.burst('sparkle', o, 4);
        this.emote(this.player, 'heart', 1.4);
        this.toast('☕ Kopi hangat siap! (' + d.coffee + '/2)');
        break;
      }
      case 'clock': {
        this.audio.play('bell');
        this.toast('🕰️ Pukul ' + fmtClock(st.time) + ' — ' + PHASE_NAME[this.phase].toLowerCase() + '. *Dong… dong…*');
        break;
      }
      case 'music': {
        const n = PIXEL_TRACKS.length;
        const s = this.settings;
        s.track = ((s.track || 0) + 1) % n;
        if (!s.music) {
          s.music = true;
          this.audio.setMusic(true);
        }
        this.audio.setTrack(s.track);
        this.audio.unlock();
        this.toast('🎵 Memutar: ' + PIXEL_TRACKS[s.track].name);
        this.emote(this.player, 'note', 1.6);
        this.requestSave();
        break;
      }
      case 'hamster': {
        if (d.hamster) {
          this.emote(this.player, 'heart', 1.2);
          return this.toast('Si Gembul sudah kenyang, pipinya menggembung 🐹');
        }
        d.hamster = true;
        this.audio.play('bubble');
        this.addEnergy(3);
        this.burst('heart', o, 4);
        this.toast('🐹 Si Gembul mengunyah biji bunga matahari dengan lahap!');
        break;
      }
      case 'stargaze': {
        if (this.phase !== 'malam') return done('Langit masih terang. Kembali lagi saat malam!');
        if (d.stargaze) return done('Kamu sudah mengamati bintang malam ini.');
        d.stargaze = true;
        this.gainXP(12);
        this.burst('sparkle', o, 10);
        this.audio.play('quest');
        this.toast(choice(['🔭 Rasi Orion terlihat jelas malam ini. +12 XP', '🔭 Bulan sabit tampak indah — waktunya istirahat. +12 XP', '🔭 Ada bintang jatuh! Semoga pasien besok cepat sembuh. +12 XP', '🔭 Planet Jupiter & bulan-bulannya terlihat kecil berkilau. +12 XP']));
        break;
      }
      case 'game': {
        if (d.game) return done('Sudah main game hari ini — ayo istirahat atau belajar!');
        d.game = true;
        st.time += 20;
        this.audio.play('quest');
        this.addEnergy(10);
        this.emote(this.player, 'star', 1.6);
        this.toast('🎮 Main game 20 menit: menang 3 ronde! +10 energi');
        break;
      }
      case 'eat':
        if (d.eat) return done('Kamu sudah sarapan hari ini.');
        d.eat = true;
        this.addEnergy(20);
        this.questEvent('homecare', 1);
        this.toast('Sarapan bergizi. Siap bekerja!');
        break;
      case 'fish':
        if (d.fish) return done('Ikan-ikan sedang tidur siang. Besok lagi!');
        d.fish = true;
        this.addEnergy(15);
        this.audio.play('bubble');
        this.toast('Menenangkan sekali melihat ikan berenang...');
        this.burst('drop', o, 5);
        break;
      case 'bath':
        if (d.bath) return done('Kamu sudah mandi air hangat hari ini.');
        d.bath = true;
        st.time += 20;
        st.buff.fresh = true;
        this.addEnergy(20);
        this.questEvent('homecare', 1);
        this.audio.play('bubble');
        this.toast('Segar! Buff "Segar": +10% jalan & periksa hari ini.');
        this.burst('drop', o, 8);
        break;
    }
    this.updateHUD(true);
  },

  playJingle() {
    const notes = [523, 659, 784, 1047, 784, 880, 1047];
    notes.forEach((f, i) => this.audio.tone(f, 0.22, { type: 'triangle', vol: 0.08, delay: i * 0.16 }));
  },

  toggleTV(o) {
    o.data.on = !o.data.on;
    this.audio.play(o.data.on ? 'open' : 'close');
    this.toast(o.data.on ? 'TV menyala. Energi pulih sedikit lebih cepat di rumah.' : 'TV dimatikan.');
  },

  sitOn(o) {
    const seat = o.def.seat || [0.5, 0.5, 8];
    const sa = o.rot ? seat[1] : seat[0];
    const sb = o.rot ? seat[0] : seat[1];
    const p = this.player;
    p.path = null;
    p.seat = { obj: o, a: o.a + sa, b: o.b + sb, z: seat[2] };
    p.dir = 'down';
    this.audio.play('place');
    this.toast(this.scene.id === 'house' ? 'Duduk santai... energi pulih lebih cepat.' : 'Istirahat sejenak.');
  },

  standUp() {
    const p = this.player;
    const s = p.seat;
    p.seat = null;
    if (!s) return;
    const tiles = this.adjacentTiles(s.obj);
    let best = null;
    let bd = 1e9;
    for (const t of tiles) {
      const d = Math.hypot(t[0] + 0.5 - s.a, t[1] + 0.5 - s.b) + (t[1] < s.obj.b ? 0.6 : 0);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    if (best) {
      p.a = best[0] + 0.5;
      p.b = best[1] + 0.5;
    }
  },

  readMail() {
    const st = this.st;
    if (!st.mail) {
      this.toast('Kotak surat kosong. Surat baru datang setiap pagi.');
      return;
    }
    st.mail = false;
    this.rebuildScene('yard');
    const r = mulberry32(st.day * 31 + 7);
    const letters = [
      { from: 'Bu RT', text: 'Terima kasih sudah merawat warga kampung dengan sabar, Dok! Ini sedikit uang kas untuk klinik.', coins: 40 },
      { from: 'Asosiasi Dokter', text: 'Tips: anamnesis & pemeriksaan fisik yang terarah menaikkan nilai kasus. Hindari pemeriksaan penunjang dan obat yang tidak perlu!', coins: 20 },
      { from: 'Kepala Dinas Kesehatan', text: 'Fasilitas yang naik tingkat (Puskesmas → Rumah Sakit) membuka kasus & alat baru. Rujuk pasien bila kemampuan fasilitas belum memadai.', coins: 45 },
      { from: 'Komite Medik', text: 'Pengingat: visite pasien rawat inap setiap hari. Pasien yang tidak divisite menurunkan reputasi.', coins: 35 },
      { from: 'Pak Budi (pasien)', text: 'Demam saya sudah turun! Saya titip hadiah kecil sebagai ucapan terima kasih.', coins: 60 },
      { from: 'Toko Mebel Pixel', text: 'Diskon spesial! Rumah yang nyaman (Cozy Level tinggi) menambah batas energi harianmu.', coins: 25 },
      { from: 'Nenek Sari', text: 'Jangan lupa makan dan tidur cukup ya, Nak. Dokter juga butuh istirahat.', coins: 30 },
      { from: 'Dinas Kesehatan', text: 'Reputasi yang tinggi mendatangkan lebih banyak pasien dan bonus bayaran.', coins: 50 },
      { from: 'Si Kucing Oren', text: 'Meong. Meong meong! (Sepertinya ia minta dielus di halaman.)', coins: 15 },
    ];
    const L = letters[Math.floor(r() * letters.length)];
    this.addCoins(L.coins, true);
    this.audio.play('coin');
    this.openLetter(L);
  },

  buyDrink() {
    const st = this.st;
    if ((st.daily.drink || 0) >= 3) {
      this.audio.play('error');
      this.toast('Minuman energi maksimal 3x sehari. Jaga kesehatan, Dok!');
      return;
    }
    if (st.coins < 15) {
      this.audio.play('error');
      this.toast('Koin tidak cukup (butuh 15).', 'bad');
      return;
    }
    if (st.energy >= maxEnergy(st) - 1) {
      this.toast('Energimu masih penuh.');
      return;
    }
    st.coins -= 15;
    st.daily.drink = (st.daily.drink || 0) + 1;
    this.audio.play('drink');
    this.addEnergy(20);
    this.toast('Minuman energi segar! (' + st.daily.drink + '/3)');
  },
});
