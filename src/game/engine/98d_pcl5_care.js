/* ===================================================================
 * 98d — PIXEL CLINIC 5 (MedPro 5.11): KEBERSIHAN, KEBUTUHAN & ULASAN PASIEN
 *   • Jejak sepatu, lumpur (lebih banyak saat hujan), tisu, gelas & tumpahan muncul
 *     seiring lalu-lalang pasien — bersihkan dengan mendekat lalu E (atau ketuk nodanya)
 *   • Meter kebersihan per ruangan, Troli Kebersihan & Petugas Kebersihan (CS) yang bisa direkrut
 *   • Pasien menunggu bisa haus 💧 atau bosan 📖 — bagikan air minum (dispenser) / brosur (rak brosur)
 *   • Rating ★ & ulasan pasien di ringkasan harian; rating memengaruhi jumlah pasien
 * =================================================================== */
const DIRT_KINDS = {
  foot: { w: 0.8, n: 'jejak sepatu' },
  mud: { w: 1.2, n: 'noda lumpur' },
  tissue: { w: 1, n: 'tisu bekas' },
  cup: { w: 1, n: 'gelas plastik' },
  spill: { w: 1.5, n: 'tumpahan air (licin!)' },
};
const DIRT_ROOMS = ['lobby', 'poli', 'farmasi', 'lab', 'rad', 'igd', 'inap'];
const DIRT_MAX = 14;
const CS_PRICE = 350;
const CS_WAGE = 20;
const REV_GOOD = ['Dokternya teliti dan menjelaskan dengan sabar.', 'Ruang tunggunya bersih dan nyaman.', 'Pelayanannya cepat, tidak lama antre.', 'Obatnya cocok, saya cepat membaik.', 'Ramah sekali, anak saya tidak takut lagi ke dokter.', 'Penjelasan soal penyakit saya jelas dan mudah dipahami.'];
const REV_BAD = { dirt: 'Lantainya kotor, banyak sampah di ruang tunggu.', wait: 'Antreannya lama sekali.', need: 'Menunggu lama tanpa air minum atau bacaan.', dx: 'Kurang yakin dengan diagnosisnya, keluhan saya belum hilang.', spill: 'Hampir terpeleset tumpahan air di lantai!' };

{
  const P = PixelClinicGame.prototype;

  P.careData = function () {
    const st = this.st;
    if (!st.care || typeof st.care !== 'object') st.care = {};
    const C = st.care;
    if (!C.dirt || typeof C.dirt !== 'object') C.dirt = {};
    for (const r of DIRT_ROOMS) if (!Array.isArray(C.dirt[r])) C.dirt[r] = [];
    if (!Array.isArray(C.rat)) C.rat = [];
    if (!Array.isArray(C.rev)) C.rev = [];
    if (!C.day || typeof C.day !== 'object') C.day = { d: st.day, n: 0, sum: 0, cleaned: 0 };
    if (typeof C.hyg !== 'number') C.hyg = 0;
    return C;
  };
  /** Kebersihan ruangan 0..1. */
  P.roomClean = function (room) {
    const L = this.careData().dirt[room];
    if (!L) return 1;
    let w = 0;
    for (const d of L) w += (DIRT_KINDS[d.k] || DIRT_KINDS.foot).w;
    return clamp(1 - w * 0.075, 0, 1);
  };
  P.careRating = function () {
    const R = this.careData().rat;
    if (!R.length) return 4;
    let s = 0;
    for (const r of R) s += r.s;
    return s / R.length;
  };
  /** Bonus kecil dari "Tangan bersih" (handrub) ke XP; dipanggil dari eventMods (98c). */
  P.careMods = function (m) {
    const C = this.careData();
    if (C.hyg > this.st.time && C.hygDay === this.st.day) m.xp += 0.05;
    if (C.washDay === this.st.day) m.xp += 0.03;
  };

  /* ---------- noda ---------- */
  P.addDirt = function (room, a, b, k) {
    const sc = this.scenes[room];
    if (!sc || !DIRT_ROOMS.includes(room)) return;
    const L = this.careData().dirt[room];
    if (L.length >= DIRT_MAX) return;
    a = clamp(a, 0.4, sc.W - 0.4);
    b = clamp(b, 0.4, sc.H - 0.4);
    if (L.some((d) => Math.abs(d.a - a) < 0.35 && Math.abs(d.b - b) < 0.35)) return;
    if (this.solidAt && this.solidAt(sc, Math.floor(a), Math.floor(b)) && k !== 'foot' && k !== 'mud') return;
    L.push({ a: Math.round(a * 100) / 100, b: Math.round(b * 100) / 100, k, s: Math.floor(Math.random() * 1e5) });
  };
  P.cleanDirt = function (room, d, by) {
    const C = this.careData();
    const L = C.dirt[room];
    const i = L.indexOf(d);
    if (i < 0) return;
    L.splice(i, 1);
    if (room === this.scene.id) {
      const x = isoX(d.a, d.b);
      const y = isoY(d.a, d.b, 2);
      for (let k = 0; k < 5; k++) this.spawnParticle('sparkle', x + rand(-5, 5), y + rand(-4, 2));
    }
    if (by === 'player') {
      C.total = (C.total || 0) + 1;
      C.day.cleaned = (C.day.cleaned || 0) + 1;
      this.audio.play('bubble');
      if (C.day.cleaned <= 20) this.gainXP(1);
      if (C.day.cleaned % 4 === 0) this.useEnergy && this.useEnergy(1);
      if (this.questEvent) this.questEvent('homecare', 0);
      if (this.achEvent) this.achEvent('clean', { n: C.day.cleaned });
    }
  };

  P.careTick = function (dt) {
    const st = this.st;
    const C = this.careData();
    if (C.day.d !== st.day) this.careNewDay();
    const wet = this.wx && this.wx.rain > 0.2;
    for (const pt of this.patients) {
      if (pt.gone || !DIRT_ROOMS.includes(pt.scene)) continue;
      if (PATIENT_WALK[pt.state] && pt.dest) {
        pt._dirtT = (pt._dirtT || rand(3, 8)) - dt;
        if (pt._dirtT <= 0) {
          pt._dirtT = rand(5, 10);
          if (Math.random() < (wet ? 0.55 : 0.22)) this.addDirt(pt.scene, pt.a + rand(-0.2, 0.2), pt.b + rand(-0.2, 0.2), wet && Math.random() < 0.6 ? 'mud' : 'foot');
        }
      } else if (pt.state === 'wait' && pt.spotScene === 'lobby') {
        pt._trashT = (pt._trashT || rand(25, 60)) - dt;
        if (pt._trashT <= 0) {
          pt._trashT = rand(45, 90);
          if (Math.random() < 0.28) {
            const o = this.spotObj('lobby', pt.spot);
            if (o) this.addDirt('lobby', o.a + 0.5 + rand(-0.5, 0.6), o.b + 1.15 + rand(-0.15, 0.3), Math.random() < 0.55 ? 'tissue' : 'cup');
          }
        }
        // kebutuhan pasien yang menunggu lama
        if (!pt.need && !pt.needDone) {
          pt._needT = (pt._needT || rand(35, 70)) - dt;
          if (pt._needT <= 0) {
            pt.need = Math.random() < 0.55 ? 'haus' : 'bosan';
            pt.needAt = st.time;
          }
        }
      }
    }
    // tumpahan di dekat dispenser sesekali
    this._spillT = (this._spillT == null ? 120 : this._spillT) - dt;
    if (this._spillT <= 0) {
      this._spillT = rand(150, 260);
      const busy = this.patients.some((p) => !p.gone && p.scene === 'lobby');
      const disp = this.scenes.lobby && this.scenes.lobby.objects.find((o) => o.type === 'water_disp');
      if (busy && disp && Math.random() < 0.5) this.addDirt('lobby', disp.a + 0.5 + rand(-0.3, 0.3), disp.b + 1.2, 'spill');
    }
    // petugas kebersihan
    if (C.cs) {
      this._csT = (this._csT == null ? 12 : this._csT) - dt;
      if (this._csT <= 0) {
        this._csT = rand(14, 22);
        let best = null;
        for (const r of DIRT_ROOMS) {
          const L = C.dirt[r];
          if (L.length && (!best || L.length > C.dirt[best].length)) best = r;
        }
        if (best) {
          const L = C.dirt[best];
          const d = L.find((x) => x.k === 'spill') || L[0];
          this.cleanDirt(best, d, 'cs');
          if (best === this.scene.id) this.staffSay('cs', choice(['BERSIH!', 'AWAS LICIN', 'SIAP!']));
        }
      }
    }
  };

  P.careNewDay = function () {
    const C = this.careData();
    const st = this.st;
    const prev = C.day;
    C.last = { d: prev.d, n: prev.n, avg: prev.n ? prev.sum / prev.n : 0, cleaned: prev.cleaned || 0 };
    if (prev.n) {
      const avg = prev.sum / prev.n;
      if (avg >= 4.5) st.rep = clamp(st.rep + 1, 0, 999);
      else if (avg <= 2.5) st.rep = clamp(st.rep - 1, 0, 999);
    }
    C.day = { d: st.day, n: 0, sum: 0, cleaned: 0 };
    // malam hari: CS membersihkan semuanya; tanpa CS sebagian noda tersisa
    for (const r of DIRT_ROOMS) {
      const L = C.dirt[r];
      C.dirt[r] = C.cs ? [] : L.filter((d, i) => i % 2 === 0 && d.k !== 'spill');
    }
    if (C.cs) {
      if (st.coins >= CS_WAGE) {
        st.coins -= CS_WAGE;
        C.wagePaid = (C.wagePaid || 0) + CS_WAGE;
      } else {
        C.cs = false;
        C.csQuit = st.day;
      }
    }
  };

  /* ---------- rating & ulasan ---------- */
  P.careRate = function (pt) {
    if (!pt || pt.rated || !pt.result || pt.unit === 'igd') return;
    pt.rated = true;
    const C = this.careData();
    const sc = (pt.result.score || 0) / 100;
    let s = 2.2 + sc * 2.6;
    const bad = [];
    const good = [];
    const clean = (this.roomClean('lobby') + this.roomClean('poli')) / 2;
    if (clean >= 0.85) { s += 0.35; good.push(1); } else if (clean < 0.55) { s -= 0.8; bad.push('dirt'); }
    if (C.dirt.lobby.some((d) => d.k === 'spill')) { s -= 0.3; if (Math.random() < 0.5) bad.push('spill'); }
    const waited = pt.waited || 0;
    if (waited > 150) { s -= 1; bad.push('wait'); } else if (waited > 90) { s -= 0.5; bad.push('wait'); } else if (waited < 35) { s += 0.25; good.push(2); }
    if (pt.need && !pt.needDone) { s -= 0.6; bad.push('need'); } else if (pt.needDone) { s += 0.3; }
    if (pt.appt) s += 0.2;
    if (this.lobbyCool && this.lobbyCool()) s += 0.1;
    if (C.hyg > this.st.time && C.hygDay === this.st.day) s += 0.15;
    if (!pt.result.dxOk) { s -= 0.6; bad.push('dx'); } else good.push(0);
    s = clamp(Math.round(s * 2) / 2, 1, 5);
    C.rat.unshift({ s, d: this.st.day });
    if (s >= 5) C.five = (C.five || 0) + 1;
    if (this.checkAch) this.checkAch();
    if (C.rat.length > 30) C.rat.length = 30;
    C.day.n++;
    C.day.sum += s;
    const txt = s >= 4 ? REV_GOOD[(good.length ? good[Math.floor(Math.random() * good.length)] : 0) % REV_GOOD.length] + (Math.random() < 0.35 ? ' ' + REV_GOOD[3 + Math.floor(Math.random() * 3)] : '') : bad.length ? REV_BAD[bad[0]] + (s >= 3 ? ' Tapi dokternya baik.' : '') : 'Lumayan, semoga ke depan lebih baik.';
    C.rev.unshift({ n: pt.name, s, t: txt, d: this.st.day, age: pt.ageText || '' });
    if (C.rev.length > 12) C.rev.length = 12;
    if (this.scene.id === pt.scene) {
      const x = isoX(pt.a, pt.b);
      const y = isoY(pt.a, pt.b, 32);
      this.floatText('★'.repeat(Math.max(1, Math.round(s))), s >= 4 ? '#ffd84d' : s >= 3 ? '#ffffff' : '#ff8f8f', x, y);
    }
  };
  const _leave = P.leave;
  P.leave = function (pt, why) {
    try {
      if (why === 'pulang' || why === 'rujuk') this.careRate(pt);
    } catch (e) {
      console.error('[Pixel Clinic] rating', e);
    }
    return _leave.call(this, pt, why);
  };
  const _mk = P.makePatient;
  P.makePatient = function (c, scene, a, b) {
    const pt = _mk.call(this, c, scene, a, b);
    pt.arrT = this.st.time;
    return pt;
  };
  const _call = P.callToPoli;
  P.callToPoli = function (pt, by) {
    const ok = _call.call(this, pt, by);
    if (ok !== false && pt && pt.arrT != null) pt.waited = this.st.time - pt.arrT;
    return ok;
  };

  /* ---------- gambar noda & gelembung kebutuhan ---------- */
  P.drawDirt = function (ctx) {
    const sc = this.scene;
    if (!DIRT_ROOMS.includes(sc.id)) return;
    const L = this.careData().dirt[sc.id];
    if (!L.length) return;
    const ox = this.offX;
    const oy = this.offY;
    const tg = this.target && this.target.kind === 'dirt' ? this.target.d : null;
    for (const d of L) {
      const x = Math.round(ox + isoX(d.a, d.b));
      const y = Math.round(oy + isoY(d.a, d.b, 0));
      const r = mulberry32(d.s);
      const R = (dx, dy, w, hh, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(x + dx, y + dy, w, hh);
      };
      switch (d.k) {
        case 'foot':
          R(-4, -1, 3, 1, 'rgba(92,66,48,0.38)');
          R(-3, 0, 2, 1, 'rgba(92,66,48,0.3)');
          R(1, -3, 3, 1, 'rgba(92,66,48,0.38)');
          R(2, -2, 2, 1, 'rgba(92,66,48,0.3)');
          break;
        case 'mud':
          for (let i = 0; i < 9; i++) R(Math.round((r() - 0.5) * 9), Math.round((r() - 0.5) * 4), 2 + Math.floor(r() * 2), 1, i % 3 ? 'rgba(104,74,46,0.55)' : 'rgba(70,50,32,0.6)');
          break;
        case 'tissue':
          R(-2, -3, 5, 3, OUTLINE_COL);
          R(-1, -3, 3, 2, '#ffffff');
          R(-2, -2, 1, 1, '#e8eef4');
          R(1, -2, 1, 1, '#dfe6ee');
          break;
        case 'cup':
          R(-1, -5, 4, 5, OUTLINE_COL);
          R(0, -5, 2, 4, '#e8f4ff');
          R(0, -5, 2, 1, '#7fb8ff');
          R(2, -1, 2, 1, 'rgba(40,20,40,0.25)');
          break;
        case 'spill': {
          ctx.fillStyle = 'rgba(140,200,245,0.55)';
          ctx.fillRect(x - 6, y - 1, 12, 2);
          ctx.fillRect(x - 4, y - 2, 8, 4);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.fillRect(x - 3, y - 2, 2, 1);
          if (Math.floor(this.anim * 2) % 3 === 0) ctx.fillRect(x + 2, y, 1, 1);
          break;
        }
        default:
          break;
      }
      if (d === tg) {
        const k = Math.floor(this.anim * 4) % 2;
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x - 7 - k, y - 4, 2, 1);
        ctx.fillRect(x + 6 + k, y - 4, 2, 1);
        ctx.fillRect(x - 7 - k, y + 2, 2, 1);
        ctx.fillRect(x + 6 + k, y + 2, 2, 1);
      }
    }
  };
  const _over = P.drawOverlays;
  P.drawOverlays = function (ctx) {
    _over.call(this, ctx);
    if (this.scene.id !== 'lobby') return;
    for (const pt of this.patients) {
      if (pt.gone || !pt.need || pt.needDone || pt.state !== 'wait') continue;
      // gelembung kebutuhan bergantian dengan gelembung keluhan di posisi yang sama
      if (Math.floor(this.anim / 1.6 + pt.id * 0.37) % 2) continue;
      const [hx, hy] = this.patientHeadPos(pt);
      const lift = pt.spot && parseInt(pt.spot.slice(1), 10) % 2 ? 7 : 0;
      const x = Math.round(hx + this.offX);
      const y = Math.round(hy + this.offY - lift + Math.sin(this.anim * 3 + pt.bob));
      const bub = getBubble(pt.need === 'haus' ? 'drink' : 'book', pt.need === 'haus' ? '#3f8fe0' : '#9a5fd8');
      ctx.drawImage(bub.canvas, x - 7, y - 17);
    }
  };

  /* ---------- target aksi & ketuk noda ---------- */
  const _ut = P.updateTarget;
  P.updateTarget = function () {
    _ut.call(this);
    if (this.panel || this.decor || this.title || this.fadeDir || this.busy || this.sleeping || this.player.seat) return;
    const sc = this.scene;
    if (!DIRT_ROOMS.includes(sc.id)) return;
    const L = this.careData().dirt[sc.id];
    if (!L.length) return;
    const p = this.player;
    let best = null;
    let bd = 0.85;
    for (const d of L) {
      const dd = Math.hypot(d.a - p.a, d.b - p.b);
      if (dd < bd) {
        bd = dd;
        best = d;
      }
    }
    if (!best) return;
    const cur = this.target;
    if (cur && cur.kind === 'obj' && !(cur.act && cur.act.look)) {
      const o = cur.obj;
      const [od] = rectDist(p.a, p.b, o.a, o.b, o.a + o.w, o.b + o.d);
      if (od < bd - 0.1) return;
    } else if (cur && cur.kind !== 'obj' && cur.kind !== 'dirt') return;
    const d = best;
    const room = sc.id;
    this.target = { kind: 'dirt', d, act: { label: 'Bersihkan ' + DIRT_KINDS[d.k].n, fn: () => this.cleanDirt(room, d, 'player') } };
    this.setActionLabel(this.target.act.label);
  };
  const _pick = P.pickAt;
  P.pickAt = function (x, y) {
    const sc = this.scene;
    if (DIRT_ROOMS.includes(sc.id)) {
      const L = this.careData().dirt[sc.id];
      for (const d of L) {
        const dx = x - isoX(d.a, d.b);
        const dy = y - isoY(d.a, d.b, 0);
        if (Math.abs(dx) <= 7 && dy >= -7 && dy <= 4) {
          const room = sc.id;
          return { kind: 'dirt', d, act: { label: 'Bersihkan ' + DIRT_KINDS[d.k].n, fn: () => this.cleanDirt(room, d, 'player') } };
        }
      }
    }
    return _pick.call(this, x, y);
  };
  const _wi = P.walkAndInteract;
  P.walkAndInteract = function (t) {
    if (t && t.kind === 'dirt') {
      const p = this.player;
      if (p.seat) this.standUp();
      const d = t.d;
      if (Math.hypot(d.a - p.a, d.b - p.b) < 0.9) return t.act.fn();
      const goals = [];
      for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) goals.push([Math.floor(d.a) + da, Math.floor(d.b) + db]);
      this.walkToTiles(goals.filter((g) => g[0] >= 0 && g[1] >= 0 && g[0] < this.scene.W && g[1] < this.scene.H && !this.solidAt(this.scene, g[0], g[1])), () => {
        this.faceToward(d.a, d.b);
        t.act.fn();
      });
      return;
    }
    return _wi.call(this, t);
  };

  /* ---------- petugas kebersihan (staf statis di lobi) ---------- */
  const _is = P.initStaff;
  P.initStaff = function () {
    _is.call(this);
    if (this.careData().cs && this.staff && !this.staff.some((s) => s.id === 'cs')) {
      this.staff.push({ id: 'cs', scene: 'lobby', a: 10.5, b: 9.3, dir: 'left', name: 'Pak Ujang (CS)', look: { skin: SKIN_TONES[3], hair: HAIR_COLORS[0], hairStyle: 'pendek', outfit: 'casual', top: '#3f8a5a', bottom: '#2f3a4a', shoe: '#2a2230', hat: 'medcap' }, say: '', sayT: 0, t: Math.random() * 3, walkT: 0, hours: 'klinik' });
    }
  };

  /* ---------- pembagian air & brosur ke pasien menunggu ---------- */
  P.careServe = function (need) {
    const list = this.patients.filter((p) => !p.gone && p.state === 'wait' && p.need === need && !p.needDone);
    if (!list.length) return 0;
    for (const p of list) {
      p.needDone = true;
      const o = this.spotObj('lobby', p.spot);
      if (o && this.scene.id === 'lobby') this.burst('heart', o, 2);
    }
    this.gainXP(2 * list.length);
    this.audio.play(need === 'haus' ? 'drink' : 'paper');
    return list.length;
  };

  /* ---------- panel kebersihan ---------- */
  P.openCare = function () {
    this.openPanel('care', 'Kebersihan & Kepuasan Pasien', 'cozy', (b, pnl) => {
      const C = this.careData();
      const rt = this.careRating();
      const hero = h('div', 'pcl-care-hero');
      hero.append(h('div', 'pcl-care-star', '★ ' + rt.toFixed(1)), h('div', 'pcl-small', C.rat.length ? 'Rating rata-rata dari ' + C.rat.length + ' ulasan terakhir — rating tinggi menambah jumlah pasien & reputasi.' : 'Belum ada ulasan — rating awal 4,0. Pasien memberi bintang saat pulang (kebersihan, lama antre, perhatian & ketepatan diagnosis).'));
      b.appendChild(hero);
      const grid = h('div', 'pcl-care-rooms');
      for (const r of DIRT_ROOMS) {
        if (!this.scenes[r]) continue;
        const c = this.roomClean(r);
        const row = h('div', 'pcl-care-room');
        const bar = h('div', 'pcl-care-bar');
        const fill = h('div', 'pcl-care-fill');
        fill.style.width = Math.round(c * 100) + '%';
        fill.style.background = c >= 0.85 ? '#5fcf62' : c >= 0.55 ? '#f3c53a' : '#e5484d';
        bar.appendChild(fill);
        row.append(h('span', 'pcl-care-name', (SCENE_DEFS[r] && SCENE_DEFS[r].name) || r), bar, h('span', 'pcl-small pcl-muted', C.dirt[r].length + ' noda'));
        grid.appendChild(row);
      }
      b.appendChild(grid);
      const sid = this.scene.id;
      const acts = h('div', 'pcl-ops-acts');
      if (DIRT_ROOMS.includes(sid) && C.dirt[sid].length) {
        acts.appendChild(this.btn('Bersihkan ruangan ini (' + C.dirt[sid].length + ' noda, +20 menit)', 'pcl-btn-ok', () => {
          const L = C.dirt[sid].slice();
          for (const d of L) this.cleanDirt(sid, d, 'player');
          this.st.time += 20;
          this.toast('Ruangan bersih mengilap! ✨');
          pnl.refresh();
        }, 'check'));
      }
      if (!C.cs) acts.appendChild(this.btn('Rekrut Petugas Kebersihan — ' + CS_PRICE + ' koin', 'pcl-btn-buy', () => {
        if (this.st.coins < CS_PRICE) {
          this.audio.play('error');
          return this.toast('Koin belum cukup.');
        }
        this.st.coins -= CS_PRICE;
        C.cs = true;
        this.initStaff();
        this.audio.play('buy');
        this.toast('Pak Ujang (CS) mulai bekerja! Gaji ' + CS_WAGE + ' koin/hari, membersihkan otomatis.');
        this.updateHUD(true);
        pnl.refresh();
      }, 'coin'));
      else acts.appendChild(h('span', 'pcl-chipx pcl-chipx-coin', '🧹 Pak Ujang (CS) bekerja · gaji ' + CS_WAGE + ' koin/hari'));
      b.appendChild(acts);
      if (C.csQuit && C.csQuit >= this.st.day - 1) b.appendChild(h('p', 'pcl-p pcl-bad', 'Petugas kebersihan berhenti karena gaji tidak terbayar. Rekrut lagi bila koin cukup.'));
      if (C.rev.length) {
        b.appendChild(h('div', 'pcl-ops-sec', 'Ulasan pasien terbaru'));
        const list = h('div', 'pcl-care-revs');
        for (const r of C.rev.slice(0, 6)) {
          const it = h('div', 'pcl-care-rev');
          it.append(h('div', 'pcl-care-rs', '★'.repeat(Math.floor(r.s)) + (r.s % 1 ? '½' : '') + ' ' + r.n + (r.age ? ' (' + r.age + ')' : '')), h('div', 'pcl-small', '“' + r.t + '”'));
          list.appendChild(it);
        }
        b.appendChild(list);
      }
      const tip = h('div', 'pcl-note pcl-small');
      tip.textContent = 'Tips: noda muncul dari lalu-lalang pasien (lebih banyak saat hujan). Dekati noda lalu tekan E, atau ketuk nodanya. Pasien yang menunggu lama bisa haus atau bosan — bagikan air dari Dispenser dan brosur dari Rak Brosur. Tumpahan air membuat lantai licin: segera bersihkan!';
      b.appendChild(tip);
    }, { wide: true, cls: 'pcl-doc pcl-ops' });
  };

  /* ---------- tick & ringkasan harian ---------- */
  const _uc = P.updateClinic;
  P.updateClinic = function (dt) {
    _uc.call(this, dt);
    this.careTick(dt);
  };
  const _dce = P.dayCardExtra;
  P.dayCardExtra = function (b) {
    if (_dce) _dce.call(this, b);
    const C = this.careData();
    if (C.day.d !== this.st.day) this.careNewDay();
    const L = C.last;
    if (L && L.n) {
      b.appendChild(h('p', 'pcl-p', '⭐ Rating kemarin ' + L.avg.toFixed(1) + ' dari ' + L.n + ' pasien' + (L.avg >= 4.5 ? ' — luar biasa, reputasi +1!' : L.avg <= 2.5 ? ' — reputasi −1, perhatikan kebersihan & antrean.' : '.') + (L.cleaned ? ' Kamu membersihkan ' + L.cleaned + ' noda.' : '')));
      const r = C.rev.find((x) => x.d === L.d);
      if (r) b.appendChild(h('p', 'pcl-p pcl-small pcl-muted', '“' + r.t + '” — ' + r.n + ' ' + '★'.repeat(Math.floor(r.s))));
    }
    if (C.cs && C.wagePaid) b.appendChild(h('p', 'pcl-p pcl-small pcl-muted', '🧹 Gaji petugas kebersihan −' + CS_WAGE + ' koin. Klinik bersih sejak pagi.'));
  };
}
