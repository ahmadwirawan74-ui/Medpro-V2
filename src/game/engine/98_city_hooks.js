
/* ===================================================================
 * 10g — KAIT KOTA: menyambungkan kota hidup ke mesin lama (gambar,
 *       target aksi, klik, lampu, staf, tombol cepat, ambulans, hari baru).
 * =================================================================== */
{
  const P = PixelClinicGame.prototype;

  /* ---------- pencapaian Kota Sentosa ---------- */
  const tc = (s, k) => (s.town && s.town.cnt && s.town.cnt[k]) || 0;
  ACHS.push(
    { id: 'warga5', name: 'Dokter Kampung', desc: 'Tolong 5 warga yang sakit atau terluka di jalan kota.', icon: '🤝', t: 5, v: (s) => tc(s, 'help'), coins: 150 },
    { id: 'posyandu3', name: 'Sahabat Posyandu', desc: 'Bantu Posyandu Mawar 3 kali.', icon: '⚖️', t: 3, v: (s) => tc(s, 'pos'), coins: 180 },
    { id: 'uks3', name: 'Pembina UKS', desc: 'Bantu penjaringan UKS SD Sentosa 1 sebanyak 3 kali.', icon: '🎒', t: 3, v: (s) => tc(s, 'uks'), coins: 180 },
    { id: 'hv3', name: 'Dokter Keluarga', desc: 'Lakukan 3 kunjungan rumah.', icon: '🏠', t: 3, v: (s) => tc(s, 'hv'), coins: 200 },
    { id: 'belanja20', name: 'Pelanggan Setia', desc: 'Beli 20 barang di toko, apotek, pasar, atau gerobak kota.', icon: '🛍️', t: 20, v: (s) => tc(s, 'buy'), coins: 120 },
  );
  {
    const r = ACHS.find((a) => a.id === 'rain');
    if (r) r.desc = 'Jalan-jalan di Kota Sentosa saat hujan turun.';
  }

  /* ---------- daftar gambar: varian fase (gedung menyala malam), culling, warga & kendaraan ---------- */
  P.collectDrawables = function () {
    const out = [];
    const sc = this.scene;
    const big = sc.W * sc.H > 400;
    const ins = this.viewInsets ? this.viewInsets() : { top: 0, bottom: 0 };
    void ins;
    const view = big ? [-this.offX - 40, -this.offY - 60, -this.offX + this.vw + 40, -this.offY + this.vh + 160] : null;
    for (const o of sc.objects) {
      if (o.type === 'guide61') {
        const guide = o.guide ??= {a:o.a+.5,b:o.b+.5,dir:'down',
          look:{...this.st.look,skin:SKIN_TONES[o.region%3],hair:HAIR_COLORS[0],
            hairStyle:o.region%2?'hijab':'pendek',outfit:o.region%2?'nurse':'scrubv',
            glasses:false,beard:'',mask:false,balloon:null}};
        const d=this.charDrawable(guide,guide.look,this.anim%4>3.8?5:0,false);
        d.obj=o;
        out.push(d);
        continue;
      }
      if (o.def.flat) continue;
      const v = o.def.phased ? (o.variant || '') + '@' + this.phase : o.variant || '';
      const s = getItemSprite(o.type, !!o.rot, v);
      const X = isoX(o.a, o.b);
      const Y = isoY(o.a, o.b, 0);
      const wx0 = X - s.ox;
      const wy0 = Y - s.oy;
      if (view && (wx0 + s.w < view[0] || wx0 > view[2] || wy0 + s.h < view[1] || wy0 > view[3])) continue;
      out.push({
        a0: o.a, a1: o.a + o.w, b0: o.b, b1: o.b + o.d, z0: 0, z1: o.def.h,
        wx0, wy0, wx1: wx0 + s.w, wy1: wy0 + s.h,
        obj: o, sprite: s,
        attachHit: !!o.spot,
        draw: (ctx) => this.drawObj(ctx, o, s, X + this.offX, Y + this.offY),
      });
    }
    const p = this.player;
    if (!p.seat && !(this.sleeping && this.sleeping.bed)) out.push(this.charDrawable(p, this.st.look, this.playerFrame(), true));
    for (const pt of this.patients) {
      if (pt.gone || pt.scene !== sc.id || !PATIENT_WALK[pt.state]) continue;
      out.push(this.charDrawable(pt, pt.look, this.walkFrame(pt, true), false));
    }
    for (const s of this.staff) {
      if (s.scene !== sc.id || (s.hours && !this.staffHere(s))) continue;
      out.push(this.charDrawable(s, s.look, s.walk65 ? this.walkFrame(s,true) : s.t % 3.2 > 2.6 ? 4 : s.t % 5 > 4.85 ? 5 : 0, false));
    }
    if (this.cat && (this.cat.scene || 'yard') === sc.id) {
      const c = this.cat;
      const X = isoX(c.a, c.b);
      const Y = isoY(c.a, c.b, 0) - (c.onBed ? 3 : 0);
      out.push({
        a0: c.a - 0.2, a1: c.a + 0.2, b0: c.b - 0.2, b1: c.b + 0.2, z0: 0, z1: 12,
        wx0: X - 9, wy0: Y - 13, wx1: X + 9, wy1: Y + 2, cat: true,
        draw: (ctx) => {
          const f = c.state === 'walk' ? Math.floor(c.walkT * 6) : Math.floor(this.anim * 0.8);
          const spr = getCatSprite(c.dir, f, c.state);
          const sx = Math.round(X + this.offX);
          const sy = Math.round(Y + this.offY);
          ctx.fillStyle = 'rgba(20,10,30,0.25)';
          ctx.fillRect(sx - 5, sy - 1, 10, 2);
          ctx.drawImage(spr.canvas, sx - 9, sy - 13);
          if (c.state === 'sleep' && Math.random() < 0.01) this.spawnParticle('zzz', X + 2, Y - 12);
        },
      });
    }
    this.cityDrawables(out, view);
    return out;
  };

  /* ---------- lampu: gedung kota punya beberapa sumber cahaya ---------- */
  const _lights = P.sceneLights;
  P.sceneLights = function () {
    const sc = this.scene;
    if (!sc.def.city) return _lights.call(this);
    const out = [];
    const view = [-this.offX - 120, -this.offY - 160, -this.offX + this.vw + 120, -this.offY + this.vh + 160];
    const add = (L) => {
      const x = isoX(L.a, L.b);
      const y = isoY(L.a, L.b, L.z);
      if (x < view[0] || x > view[2] || y < view[1] || y > view[3]) return;
      out.push(L);
    };
    // kota punya puluhan lampu: kecilkan jari-jari & intensitas agar malam tetap gelap
    for (const o of sc.objects) {
      const L1 = o.def.light;
      if (L1) {
        // genangan cahaya di tanah + kilau kecil di kepala lampu
        add({ a: o.a + L1.a, b: o.b + L1.b, z: 12, r: Math.min(L1.r, 58), col: L1.col, k: 0.62 });
        add({ a: o.a + L1.a, b: o.b + L1.b, z: L1.z, r: 1, col: L1.col, glow: true, k: 0 });
      }
      if (o.def.lights) for (const L of o.def.lights) add({ a: o.a + L.a, b: o.b + L.b, z: L.z, r: Math.round(L.r * 0.6), col: L.col, k: 0.5 });
    }
    if (this.city) {
      for (const v of this.city.veh) {
        const L = v.lane;
        const head = v.pos + (L.dir * v.L) / 2;
        add(L.axis === 'a' ? { a: head + L.dir * 0.5, b: L.c, z: 4, r: 24, col: '#fff2c0', k: 0.45 } : { a: L.c, b: head + L.dir * 0.5, z: 4, r: 24, col: '#fff2c0', k: 0.45 });
      }
    }
    return out;
  };

  /* ---------- teks & ikon kota ---------- */
  const _over = P.drawOverlays;
  P.drawOverlays = function (ctx) {
    _over.call(this, ctx);
    if (!this.decor) this.drawCityOverlays(ctx);
  };

  /* ---------- aksi objek: kota & gedung kota dulu, lalu umum; semua benda bisa "Lihat" ---------- */
  const _act = P.objAction;
  P.objAction = function (o) {
    const sc = this.scene;
    const town = sc && (sc.def.town || sc.def.city);
    if (town) {
      const a = this.townAction(o);
      if (a) return a;
    }
    const r = _act.call(this, o);
    if (r) return r;
    if (o.spot || o.def.flat) return null;
    if (town || o.def.desc || LOOK_DESC[o.type]) return this.lookAct(o);
    return null;
  };

  /* ---------- target aksi: saring jarak dulu (kota punya ratusan objek), plus warga ---------- */
  P.updateTarget = function () {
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
      if (p.a < o.a - 1.2 || p.a > o.a + o.w + 1.2 || p.b < o.b - 1.2 || p.b > o.b + o.d + 1.2) continue;
      const [d, cx, cy] = rectDist(p.a, p.b, o.a, o.b, o.a + o.w, o.b + o.d);
      if (d > 0.95) continue;
      const facing = d > 0.01 ? ((cx - p.a) * f[0] + (cy - p.b) * f[1]) / d : 1;
      const base = d - facing * 0.3 + (o.def.building ? 0.25 : 0);
      if (base >= bestScore) continue;
      const act = this.objAction(o);
      if (!act) continue;
      // aksi "Lihat" mengalah pada benda yang punya fungsi (meja dokter, ranjang, dll.)
      const score = base + (act.look ? 0.35 : 0);
      if (score >= bestScore) continue;
      bestScore = score;
      best = { kind: 'obj', obj: o, act };
    }
    for (const ex of sc.def.exits) {
      const d = Math.hypot(p.a - ex.pa, p.b - ex.pb);
      if (d < 1.0 && d - 0.1 < bestScore) {
        bestScore = d - 0.1;
        best = { kind: 'exit', ex, act: this.exitAct(ex) };
      }
    }
    const np = this.nearestPed(1.1);
    if (np && np.d - 0.15 < bestScore) {
      bestScore = np.d - 0.15;
      best = { kind: 'ped', q: np.q, act: { label: (np.q.sick && !np.q.helped ? 'Tanya keluhan ' : 'Sapa ') + np.q.name, fn: () => this.talkTo(np.q) } };
    }
    if (sc.def.town) {
      for (const s of this.staff) {
        if (s.scene !== sc.id || !this.staffHere(s)) continue;
        const d = Math.hypot(p.a - s.a, p.b - s.b);
        if (d < 1.15 && d - 0.12 < bestScore) {
          bestScore = d - 0.12;
          best = { kind: 'npc', s, act: { label: 'Sapa ' + s.name, fn: () => this.talkStaff(s) } };
        }
      }
    }
    if (this.cat && (this.cat.scene || 'yard') === sc.id) {
      const d = Math.hypot(p.a - this.cat.a, p.b - this.cat.b);
      if (d < 1.0 && d - 0.2 < bestScore) best = { kind: 'cat', act: { label: 'Elus ' + this.catName(), fn: () => this.petCat() } };
    }
    this.target = best;
    this.setActionLabel(best ? best.act.label : null);
  };

  /* ---------- klik/ketuk warga ---------- */
  const _pick = P.pickAt;
  P.pickAt = function (x, y) {
    const list = this.drawList || [];
    if (this.city && this.scene.id === 'yard') {
      for (let i = list.length - 1; i >= 0; i--) {
        const d = list[i];
        if (!d.ch || d.isPlayer || !this.city.peds.includes(d.ch)) continue;
        if (x < d.wx0 || x >= d.wx1 || y < d.wy0 || y >= d.wy1) continue;
        const q = d.ch;
        return { kind: 'ped', q, act: { label: 'Sapa ' + q.name, fn: () => this.talkTo(q) } };
      }
    }
    return _pick.call(this, x, y);
  };
  const _walkInt = P.walkAndInteract;
  P.walkAndInteract = function (t) {
    // ketuk gedung = berjalan ke pintunya lalu masuk
    if (t.kind === 'obj' && t.obj.bld) {
      const ex = this.scene.def.exits.find((e) => e.bld === t.obj.bld);
      if (ex) return _walkInt.call(this, { kind: 'exit', ex, act: this.exitAct(ex) });
    }
    if (t.kind !== 'ped') return _walkInt.call(this, t);
    const p = this.player;
    if (p.seat) this.standUp();
    const q = t.q;
    if (Math.hypot(q.a - p.a, q.b - p.b) < 1.2) return t.act.fn();
    q.idle = Math.max(q.idle || 0, 4);
    q.path = [];
    const goals = [];
    for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) if (da || db) goals.push([Math.floor(q.a) + da, Math.floor(q.b) + db]);
    this.walkToTiles(goals.filter((g) => !this.solidAt(this.scene, g[0], g[1])), () => t.act.fn());
  };

  /* ---------- pasien rujukan dari jalan: identitas & penampilan dipertahankan ---------- */
  const _mk = P.makePatient;
  P.makePatient = function (c, scene, a, b) {
    const pt = _mk.call(this, c, scene, a, b);
    const R = this._refer && this._refer[c.id];
    if (R) {
      delete this._refer[c.id];
      Object.assign(pt, { name: R.idt.name, age: R.idt.age, ageText: R.idt.ageText, sex: R.idt.sex, child: R.idt.child, look: Object.assign({}, R.look), referred: true });
      pt.prop = patientPropFor(pt);
    }
    return pt;
  };

  /* ---------- masak di rumah dengan bahan dari pasar/toko ---------- */
  const _home = P.homeAction;
  P.homeAction = function (kind, o) {
    if (kind !== 'cook' || this.st.daily.cook) return _home.call(this, kind, o);
    const T = this.townData();
    const ing = ['ikan', 'telur', 'sayur', 'beras', 'bumbu'].filter((k) => (T.inv[k] || 0) > 0);
    const r = _home.call(this, kind, o);
    if (this.st.daily.cook && ing.length >= 2) {
      const used = ing.slice(0, 3);
      for (const k of used) T.inv[k]--;
      const bonus = 10 + used.length * 5;
      this.addEnergy(bonus);
      this.toast('🍳 Dimasak dengan bahan segar (' + used.map((k) => TOWN_GOODS[k].name.toLowerCase()).join(', ') + '): +' + bonus + ' energi ekstra!', 'good');
    } else if (this.st.daily.cook) this.toast('Tip: beli 2–3 bahan (beras, telur, sayur, ikan, bumbu) di pasar/toko untuk masakan bergizi yang memberi energi ekstra.');
    return r;
  };

  /* ---------- pasien kunjungan rumah berbaring di kasur ---------- */
  const _drawObj = P.drawObj;
  P.drawObj = function (ctx, o, s, X, Y) {
    _drawObj.call(this, ctx, o, s, X, Y);
    if (o.role === 'hv_bed' && this.scene.id === 'rumahwarga' && this.hvPending()) {
      const pt = this.hvPatient();
      if (pt) this.drawLying(ctx, o, X, Y, pt.look, '#e8a0a0', false);
    }
  };

  /* ---------- genangan air di kota: tersebar di jalan & trotoar sekitar pemain ---------- */
  const _wfloor = P.drawWeatherFloor;
  P.drawWeatherFloor = function (ctx) {
    const sc = this.scene;
    if (!sc.def.city) return _wfloor.call(this, ctx);
    const W = this.wx;
    if (!W || W.wet <= 0.05 || !this.wxFx()) return;
    const Pn = new Painter(ctx, this.offX, this.offY, false);
    const p = this.player;
    const a0 = Math.max(0, Math.floor(p.a) - 14);
    const b0 = Math.max(0, Math.floor(p.b) - 14);
    const al = 0.42 * W.wet;
    const wetOk = [CT.ROAD, CT.WALK, CT.PLAZA, CT.LOT, CT.PATH, CT.MARKET];
    for (let a = a0; a < Math.min(CITY_W, a0 + 29); a++) {
      for (let b = b0; b < Math.min(CITY_H, b0 + 29); b++) {
        const hsh = (a * 73856093) ^ (b * 19349663);
        if ((hsh >>> 0) % 17 !== 0 || !wetOk.includes(CITY_TILES[b * CITY_W + a]) || sc.solid[b * CITY_W + a]) continue;
        const r = 0.35 + ((hsh >>> 5) % 5) * 0.08;
        const [x, y] = Pn.pt(a + 0.5, b + 0.5, 0);
        Pn.ellipse(Math.round(x), Math.round(y), Math.round(r * 16 * W.wet + 2), Math.round(r * 8 * W.wet + 1), 'rgba(120,150,190,' + al.toFixed(2) + ')');
        Pn.ellipse(Math.round(x) - 1, Math.round(y) - 1, Math.round(r * 9 * W.wet + 1), Math.round(r * 4 * W.wet + 1), 'rgba(200,220,245,' + (al * 0.6).toFixed(2) + ')');
      }
    }
  };

  /* ---------- kota hidup ikut diperbarui saat permainan berjalan ---------- */
  const _life = P.updateLife;
  P.updateLife = function (dt) {
    _life.call(this, dt);
    this.updateCity(dt);
  };

  /* ---------- penjaga toko & gedung kota ---------- */
  const _staff = P.initStaff;
  P.initStaff = function () {
    _staff.call(this);
    this.staff = this.staff.concat(this.townStaff());
  };

  /* ---------- ambulans juga melintas di jalan kota ---------- */
  const _amb = P.queueAmbulance;
  P.queueAmbulance = function () {
    _amb.call(this);
    if (this.city && this.scene && this.scene.id === 'yard') this.spawnVehicle(CITY_LANES[1], 'ambulans');
  };

  /* ---------- efek barang kota direset tiap hari ---------- */
  const _newDay = P.newDay;
  P.newDay = function (opts) {
    const r = _newDay.call(this, opts);
    if (this.st.buff) {
      this.st.buff.kopi = false;
      this.st.buff.vit = false;
    }
    return r;
  };

  /* ---------- tombol cepat: peta & tas saat di kota ---------- */
  const _qa = P.refreshQuickActions;
  P.refreshQuickActions = function () {
    const sc = this.scene;
    if (!this.ctxQuick || this.title || this.decor || !sc || !(sc.def.city || sc.def.town)) return _qa.call(this);
    const n = Object.values(this.townData().inv).reduce((s, x) => s + (x > 0 ? x : 0), 0);
    const sig = 'town|' + sc.id + '|' + n;
    if (sig === this._qaSig) return;
    this._qaSig = sig;
    clearEl(this.ctxQuick);
    this.ctxQuick.appendChild(this.btn('Tas' + (n ? ' (' + n + ')' : ''), 'pcl-btn-ctx pcl-btn-quick', () => this.openBag(), 'bag'));
  };

  /* ---------- bilah bawah di kota: Peta Kota (ojek) + Papan Tugas ---------- */
  const _ucb = P.updateContextBar;
  P.updateContextBar = function () {
    const sc = this.scene;
    if (!sc || !(sc.def.city || sc.def.town) || this.title || this.decor) return _ucb.call(this);
    clearEl(this.ctxBar);
    this._qaSig = null;
    this.ctxBar.appendChild(this.btn('Tugas', 'pcl-btn-ctx', () => this.openTasks(), 'clip'));
    this.refreshQuickActions();
  };

  /* ---------- tombol keyboard: G = tas, N = peta kota ---------- */
  const _key = P.onKey;
  P.onKey = function (e, down) {
    if (down && !this.title && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && (/input|textarea|select/i.test(e.target.tagName || '') || e.target.isContentEditable))) {
      const code = e.code;
      if (code === 'KeyG' && !this.decor) {
        if (this.panel && this.panel.id === 'bag') this.closePanel();
        else if (!this.panel) this.openBag();
        e.preventDefault();
        return;
      }
      if (code === 'KeyN' && !this.decor) {
        if (this.panel && this.panel.id === 'townmap') this.closePanel();
        else if (!this.panel) this.openTownMap();
        e.preventDefault();
        return;
      }
    }
    return _key.call(this, e, down);
  };

  /* ---------- honor kunjungan rumah (tampil juga di pembahasan) ---------- */
  const _debrief = P.openDebrief;
  P.openDebrief = function (pt, c, res) {
    if (pt && pt.homeVisit && res && res.drill && !res.hvPaid) {
      res.hvPaid = true;
      const T = this.townData();
      T.ev.hv = this.st.day;
      this.townCount('hv');
      this.questEvent('hv', 1);
      const coins = Math.round(25 + 0.35 * res.score);
      res.coins = coins;
      this.addCoins(coins, false);
      if (res.score >= 65) this.st.rep = clamp(this.st.rep + 2, 0, 999);
      this.toast('🏠 Honor kunjungan rumah +' + coins + ' koin' + (res.score >= 65 ? ', reputasi +2' : '') + '.', 'good');
    }
    return _debrief.call(this, pt, c, res);
  };
}
