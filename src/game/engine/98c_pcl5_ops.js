/* ===================================================================
 * 98c — PIXEL CLINIC 5 (MedPro 5.11): OPERASIONAL KLINIK
 *   • Buka / tutup klinik kapan saja (Papan Jam Praktik di lobi, chip status di HUD)
 *   • Jadwal praktik bisa diatur: jam buka–tutup, istirahat siang, hari libur, buka otomatis
 *   • Tutup "selesaikan antrean dulu" atau "tutup sekarang" (pasien membuat janji datang besok)
 *   • Lembur di luar jam praktik (+15% koin), hari dalam seminggu, kedatangan pasien realistis
 *   • Klinik tutup terasa nyata: staf pulang, lampu redup, layar antrean & gedung di kota berubah
 * =================================================================== */
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
/** Hari ke-1 = Senin (selaras dengan Posyandu/UKS di Kota Sentosa: day % 7 === 0 = Minggu). */
function weekdayOf(day) {
  return ((day % 7) + 7) % 7;
}
const OPS_STEP = 30;

defItem('open_sign', {
  name: 'Papan Jam Praktik', cat: 'rs', w: 2, d: 1, h: 36, price: 0, buyable: false,
  interact: 'ops', desc: 'Papan BUKA/TUTUP & jam praktik klinik. Ketuk untuk membuka, menutup, atau mengatur jadwal.',
  draw(P, v) {
    const [mode, hrs] = String(v || 'open|07-21').split('|');
    const col = mode === 'closed' ? '#d8443c' : mode === 'break' ? '#e09a2a' : mode === 'ot' ? '#6f5bd8' : '#2f9e5a';
    const txt = mode === 'closed' ? 'TUTUP' : mode === 'break' ? 'REHAT' : mode === 'ot' ? 'LEMBUR' : 'BUKA';
    // kaki & alas
    P.box(0.22, 0.38, 0.5, 0.66, 0, 2, '#3f4852', { top: '#59636e' });
    P.box(1.5, 0.38, 1.78, 0.66, 0, 2, '#3f4852', { top: '#59636e' });
    P.box(0.31, 0.47, 0.41, 0.57, 2, 15, '#8a949e');
    P.box(1.59, 0.47, 1.69, 0.57, 2, 15, '#8a949e');
    // bingkai papan
    P.box(0.1, 0.46, 1.9, 0.6, 12, 35, '#f4f1ea', { top: '#ffffff' });
    P.fl(0.16, 1.84, 0.6, 22, 34, col);
    P.fl(0.16, 1.84, 0.6, 33, 34, shade(col, 0.25));
    P.fl(0.16, 1.84, 0.6, 14, 21, '#ffffff');
    P.fl(0.16, 1.84, 0.6, 21, 22, '#d9dee6');
    const tw = pixelTextWidth(txt) / 16;
    P.wallText(txt, 1.0 - tw / 2, 0.6, 31, 'L', '#ffffff');
    const ht = hrs || '';
    const hw = pixelTextWidth(ht) / 16;
    P.wallText(ht, 1.0 - hw / 2, 0.6, 20, 'L', '#33465a');
    // lampu kecil status
    P.box(1.7, 0.5, 1.8, 0.6, 34, 36, mode === 'closed' ? '#ff6b6b' : '#7dffa1');
  },
});

{
  const P = PixelClinicGame.prototype;
  const hm = (m) => fmtClock(((m % 1440) + 1440) % 1440);
  const hh = (m) => String(Math.floor((((m % 1440) + 1440) % 1440) / 60)).padStart(2, '0');

  P.opsData = function () {
    const st = this.st;
    if (!st.ops || typeof st.ops !== 'object') st.ops = {};
    const o = st.ops;
    if (!o.sched || typeof o.sched !== 'object') o.sched = {};
    const S = o.sched;
    if (typeof S.open !== 'number') S.open = CLINIC_OPEN;
    if (typeof S.close !== 'number') S.close = CLINIC_CLOSE;
    if (typeof S.b0 !== 'number') S.b0 = 720;
    if (typeof S.b1 !== 'number') S.b1 = 780;
    if (typeof S.brk !== 'boolean') S.brk = false;
    if (typeof S.auto !== 'boolean') S.auto = true;
    if (!Array.isArray(S.off)) S.off = [];
    if (!Array.isArray(o.appts)) o.appts = [];
    if (!o.stats || typeof o.stats !== 'object') o.stats = { opened: 0, closed: 0, appts: 0, otMin: 0 };
    if (o.manDay !== st.day) {
      o.man = null;
      o.manDay = st.day;
    }
    return o;
  };

  /** Status klinik (poli) pada menit t hari ini. */
  P.opsStatus = function (t) {
    const o = this.opsData();
    const S = o.sched;
    t = t == null ? this.st.time : t;
    const wd = weekdayOf(this.st.day);
    const offDay = S.off.includes(wd);
    const inHours = t >= S.open && t < S.close;
    const inBreak = S.brk && t >= S.b0 && t < S.b1;
    if (o.man === 'open') return { open: true, why: 'manual', ot: !S.auto || offDay || !inHours || inBreak };
    if (o.man === 'close') return { open: false, why: 'manual' };
    if (!S.auto) return { open: false, why: 'manual-off' };
    if (offDay) return { open: false, why: 'libur' };
    if (inBreak) return { open: false, why: 'istirahat' };
    if (!inHours) return { open: false, why: t < S.open ? 'belum' : 'selesai' };
    return { open: true, why: 'jadwal' };
  };
  P.clinicOpenNow = function () {
    return this.opsStatus().open;
  };
  P.opsHoursText = function () {
    const S = this.opsData().sched;
    return hm(S.open) + '–' + hm(S.close) + (S.brk ? ' (rehat ' + hm(S.b0) + '–' + hm(S.b1) + ')' : '');
  };
  /** Kapan klinik buka lagi menurut jadwal (teks). */
  P.opsNextOpenText = function () {
    const o = this.opsData();
    const S = o.sched;
    const t = this.st.time;
    if (!S.auto) return 'saat Dokter membukanya';
    const wd = weekdayOf(this.st.day);
    if (!S.off.includes(wd)) {
      if (S.brk && t >= S.b0 && t < S.b1 && S.b1 < S.close) return 'pukul ' + hm(S.b1);
      if (t < S.open) return 'pukul ' + hm(S.open);
    }
    for (let k = 1; k <= 7; k++) {
      const w = (wd + k) % 7;
      if (!S.off.includes(w)) return (k === 1 ? 'besok' : HARI[w]) + ' pukul ' + hm(S.open);
    }
    return 'saat Dokter membukanya';
  };
  P.opsClosedText = function () {
    const s = this.opsStatus();
    const why = {
      manual: 'Klinik sedang TUTUP.',
      'manual-off': 'Buka otomatis dimatikan — klinik tutup.',
      libur: 'Hari ini klinik LIBUR (' + HARI[weekdayOf(this.st.day)] + ').',
      istirahat: 'Klinik sedang ISTIRAHAT siang.',
      belum: 'Klinik belum buka.',
      selesai: 'Jam praktik hari ini sudah selesai.',
    }[s.why] || 'Klinik tutup.';
    return why + ' Buka ' + this.opsNextOpenText() + ' — atau buka sekarang lewat Papan Jam Praktik di lobi (O).' + (this.st.fac.igd && this.igdOpenNow() ? ' IGD tetap melayani gawat darurat.' : '');
  };
  P.opsSoreText = function () {
    const s = this.opsStatus();
    const S = this.opsData().sched;
    return s.open ? 'Sore hari — klinik tutup pukul ' + hm(S.close) + (s.ot ? ' (lembur sampai Dokter menutupnya)' : '') + '.' : 'Sore hari. ' + this.opsClosedText();
  };

  /* ---------- aksi buka / tutup ---------- */
  P.opsOpen = function () {
    const o = this.opsData();
    const s0 = this.opsStatus();
    o.man = 'open';
    o.manDay = this.st.day;
    o.stats.opened++;
    const s = this.opsStatus();
    this.audio.play('bell');
    this.toast(s.ot ? '🟣 Klinik dibuka LEMBUR di luar jam praktik — pasien membayar +15%, tetapi jaga energimu!' : '🟢 Klinik BUKA! Pasien mulai berdatangan.');
    if (!s0.open) this.spawnTimer = Math.min(this.spawnTimer, 3);
    this.opsAfterChange();
  };
  P.opsClose = function (mode) {
    const o = this.opsData();
    o.man = 'close';
    o.manDay = this.st.day;
    o.stats.closed++;
    let sent = 0;
    if (mode === 'now') {
      for (const pt of this.patients) {
        if (pt.gone || pt.unit === 'igd' || !(pt.state === 'wait' || pt.state === 'toSeat')) continue;
        o.appts.push({ caseId: pt.caseId, name: pt.name, age: pt.age, ageText: pt.ageText, sex: pt.sex, child: pt.child, look: pt.look, day: this.st.day + 1 });
        this.leave(pt, 'janji');
        sent++;
      }
      o.stats.appts += sent;
    }
    this.audio.play('door');
    const busy = this.patients.filter((p) => !p.gone && p.unit !== 'igd' && p.state !== 'leave').length;
    this.toast('🔴 Klinik TUTUP.' + (sent ? ' ' + sent + ' pasien membuat janji datang besok pagi.' : '') + (busy ? ' Pasien yang masih di dalam tetap dilayani (' + busy + ').' : ''));
    this.opsAfterChange();
  };
  P.opsFollowSchedule = function () {
    const o = this.opsData();
    o.man = null;
    o.manDay = this.st.day;
    this.toast('Klinik kembali mengikuti jadwal praktik (' + this.opsHoursText() + ').');
    this.audio.play('paper');
    this.opsAfterChange();
  };
  P.opsAfterChange = function () {
    this._opsKey = null;
    this.opsApplyVisual(true);
    this.updateHUD(true);
    this.requestSave(true);
    if (this.panel && this.panel.id === 'ops') this.panel.refresh();
  };

  /** Papan di lobi, layar antrean, gedung di kota, staf. */
  P.opsApplyVisual = function (force) {
    const s = this.opsStatus();
    const S = this.opsData().sched;
    const mode = s.open ? (s.ot ? 'ot' : 'open') : s.why === 'istirahat' ? 'break' : 'closed';
    const key = mode + '|' + S.open + '|' + S.close + '|' + (this.st.fac.tier || 0);
    if (!force && key === this._opsVis) return;
    this._opsVis = key;
    const lobby = this.scenes.lobby;
    if (lobby) {
      for (const o of lobby.objects) {
        if (o.type === 'open_sign') o.variant = mode + '|' + hh(S.open) + '-' + hh(S.close);
        if (o.role === 'tvq') {
          o.data = o.data || {};
          o.data.closed = s.open ? '' : s.why === 'istirahat' ? 'REHAT' : 'TUTUP';
          o.data.openAt = hm(s.why === 'istirahat' ? S.b1 : S.open);
        }
      }
    }
    const city = this.scenes.yard;
    if (city) for (const o of city.objects) if (o.bld === 'klinik') o.variant = String(this.st.fac.tier || 0) + (s.open ? '' : 'x');
  };

  /** Dipanggil tiap frame dari updateClinic: transisi status, janji temu, lembur. */
  P.opsTick = function (dt) {
    const st = this.st;
    const o = this.opsData();
    const s = this.opsStatus();
    const key = (s.open ? 1 : 0) + s.why;
    if (this._opsKey !== key) {
      const first = this._opsKey == null || this._opsKey === undefined;
      const prev = this._opsKey;
      this._opsKey = key;
      this.opsApplyVisual(true);
      this.updateHUD(true);
      if (!first && prev && !this._opsSilent) {
        if (s.open && s.why === 'jadwal') {
          this.toast('🟢 Klinik buka sesuai jadwal (' + this.opsHoursText() + '). Selamat praktik, Dok!');
          if (this.scene.def.hospital) this.audio.play('bell');
        } else if (!s.open && s.why === 'istirahat') this.toast('☕ Waktu istirahat siang — pasien baru datang lagi pukul ' + hm(o.sched.b1) + '.');
        else if (!s.open && s.why === 'selesai') this.toast('🔴 Jam praktik selesai. Klinik tutup — selesaikan pasien yang masih ada.');
      }
    }
    if (s.open && s.ot) o.stats.otMin += dt * TIME_SCALE;
    // pengingat 30 menit sebelum jam tutup
    if (s.open && s.why === 'jadwal' && o.sched.close - st.time <= 30 && o.sched.close - st.time > 0 && st.daily.closeSoon !== st.day) {
      st.daily.closeSoon = st.day;
      this.toast('⏰ Klinik tutup 30 menit lagi (' + hm(o.sched.close) + '). Pasien baru masih bisa datang sampai jam tutup.');
    }
    // janji temu: pasien yang kemarin dipulangkan datang lebih dulu
    if (s.open && o.appts.length) {
      o.appts = o.appts.filter((a) => a && a.day >= st.day - 2);
      if (o.appts.some((a) => a.day <= st.day)) {
        this._apptT = (this._apptT == null ? 2 : this._apptT) - dt;
        if (this._apptT <= 0) {
          this._apptT = 7;
          this.opsSpawnAppt();
        }
      }
    }
  };

  P.opsSpawnAppt = function () {
    const o = this.opsData();
    const seats = this.freeSpots('lobby', 'L');
    if (!seats.length) return false;
    const i = o.appts.findIndex((a) => a.day <= this.st.day);
    if (i < 0) return false;
    const ap = o.appts.splice(i, 1)[0];
    const c = PCL_CASE_BY_ID[ap.caseId];
    if (!c) return false;
    const ent = SCENE_DEFS.lobby.exits.find((e) => e.to === 'yard').door;
    const pt = this.makePatient(c, 'lobby', ent[0] + 0.5, ent[1] + 0.85);
    Object.assign(pt, { name: ap.name || pt.name, age: ap.age || pt.age, ageText: ap.ageText || pt.ageText, sex: ap.sex || pt.sex, child: !!ap.child });
    if (ap.look) pt.look = Object.assign({}, ap.look);
    try {
      pt.prop = patientPropFor(pt);
    } catch (e) {
      /* abaikan */
    }
    pt.appt = true;
    const seat = seats[Math.floor(Math.random() * seats.length)];
    pt.spot = seat.spot;
    pt.spotScene = 'lobby';
    this.st.daily.qno = (this.st.daily.qno || 0) + 1;
    pt.q = this.st.daily.qno;
    pt.state = 'toSeat';
    this.npcGo(pt, 'lobby', [[seat.a, seat.b]], 'seat');
    this.patients.push(pt);
    if (this.scene.id === 'lobby') {
      this.audio.play('bell');
      this.staffSay('resepsionis', 'PASIEN JANJI!');
    }
    this.toast('📅 ' + pt.name + ' datang sesuai janji kemarin (antre A-' + String(pt.q).padStart(2, '0') + ').');
    return true;
  };

  /** Ritme kedatangan realistis: ramai pagi & sore, sepi siang & malam, Senin padat, hujan sepi. */
  P.opsRateFactor = function () {
    const t = this.st.time % 1440;
    let f = 1;
    if (t >= 450 && t < 630) f = 1.35;
    else if (t >= 690 && t < 810) f = 0.75;
    else if (t >= 960 && t < 1140) f = 1.25;
    else if (t >= 1260 || t < 390) f = 0.55;
    const wd = weekdayOf(this.st.day);
    if (wd === 1) f *= 1.15;
    else if (wd === 6 || wd === 0) f *= 0.9;
    if (this.wx && this.wx.rain > 0.3) f *= 0.85;
    if (this.careRating) f *= 0.85 + (this.careRating() / 5) * 0.3;
    return f;
  };

  const _uc = P.updateClinic;
  P.updateClinic = function (dt) {
    const open = this.clinicOpenNow();
    const before = this.spawnTimer;
    _uc.call(this, dt);
    if (open && this.spawnTimer < before) this.spawnTimer -= dt * (this.opsRateFactor() - 1);
    this.opsTick(dt);
  };

  /* ---------- lembur: bonus koin lewat modifier acara ---------- */
  const _em = P.eventMods;
  P.eventMods = function () {
    const m = Object.assign({ coin: 0, xp: 0, repA: 0 }, _em.call(this));
    const s = this.opsStatus();
    if (s.open && s.ot) m.coin += 0.15;
    if (this.careMods) this.careMods(m);
    return m;
  };

  /* ---------- staf klinik pulang saat klinik tutup & kosong ---------- */
  const _is = P.initStaff;
  P.initStaff = function () {
    _is.call(this);
    for (const s of this.staff || []) if (HOSPITAL_SCENES.includes(s.scene) && !s.hours) s.hours = 'klinik';
  };
  const _sh = P.staffHere;
  P.staffHere = function (s) {
    if (s && s.hours === 'klinik') {
      if (this.clinicOpenNow()) return true;
      const t = this.st.time % 1440;
      if (s.scene === 'igd' && this.st.fac.igd && this.igdOpenNow()) return true;
      if (s.scene === 'inap' && this.st.ward.length) return true;
      // pasien masih di dalam → staf belum pulang
      return this.patients.some((p) => !p.gone && p.state !== 'leave' && p.unit !== 'igd') || (t >= this.opsData().sched.b0 && t < this.opsData().sched.b1 && this.opsData().sched.brk);
    }
    return _sh ? _sh.call(this, s) : true;
  };

  /* ---------- lampu ruang rumah sakit redup saat tutup ---------- */
  const _amb = P.ambientInfo;
  P.ambientInfo = function () {
    const r = _amb.call(this);
    const sc = this.scene;
    if (sc && sc.def.hospital && sc.id !== 'igd' && sc.id !== 'inap' && !this.clinicOpenNow() && !this.patients.some((p) => !p.gone && p.scene === sc.id)) {
      return { amb: mixHex(r.amb, '#7d86a3', r.nf > 0.3 ? 0.42 : 0.18), nf: r.nf };
    }
    return r;
  };
  const _lights = P.sceneLights;
  P.sceneLights = function () {
    const L = _lights.call(this);
    const sc = this.scene;
    if (sc && sc.def.hospital && sc.id !== 'igd' && sc.id !== 'inap' && !this.clinicOpenNow() && !this.patients.some((p) => !p.gone && p.scene === sc.id)) {
      // lampu plafon dimatikan, tinggal lampu darurat hijau "EXIT"
      return L.filter((l) => !(l.r === 170 && l.col === '#eaf2ff')).concat([{ a: 0.4, b: sc.H * 0.5, z: 44, r: 22, col: '#6fffa0', k: 0.6, glow: true }]);
    }
    return L;
  };

  /* ---------- HUD: chip status klinik & hari dalam seminggu ---------- */
  const _bd = P.buildDOM;
  P.buildDOM = function () {
    _bd.call(this);
    const stats = this.hud.querySelector('.pcl-hud-stats');
    const chip = h('button', 'pcl-chip pcl-chip-ops');
    chip.type = 'button';
    chip.title = 'Status & jam praktik klinik (O)';
    chip.setAttribute('aria-label', 'Status klinik — buka panel operasional');
    this.hOpsDot = h('span', 'pcl-ops-dot');
    this.hOps = h('span', 'pcl-val', 'BUKA');
    this.hOpsSub = h('span', 'pcl-small pcl-ops-sub', '');
    chip.append(this.hOpsDot, this.hOps, this.hOpsSub);
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play('click');
      this.openOps();
    });
    if (stats) stats.appendChild(chip);
    this.hOpsChip = chip;
  };
  const _uh = P.updateHUD;
  P.updateHUD = function (force) {
    _uh.call(this, force);
    if (!this.hOpsChip) return;
    const s = this.opsStatus();
    const S = this.opsData().sched;
    const mode = s.open ? (s.ot ? 'ot' : 'open') : s.why === 'istirahat' ? 'break' : 'closed';
    const label = mode === 'ot' ? 'LEMBUR' : mode === 'open' ? 'BUKA' : mode === 'break' ? 'REHAT' : 'TUTUP';
    const sub = mode === 'open' ? 's/d ' + hm(S.close) : mode === 'break' ? 's/d ' + hm(S.b1) : mode === 'ot' ? '+15%' : s.why === 'libur' ? 'libur' : '';
    const k = mode + sub + weekdayOf(this.st.day) + this.st.day;
    if (!force && k === this._opsHud) return;
    this._opsHud = k;
    this.hOpsChip.className = 'pcl-chip pcl-chip-ops is-' + mode;
    this.hOps.textContent = label;
    this.hOpsSub.textContent = sub;
    if (this.hDay) this.hDay.textContent = 'Hari ' + this.st.day + ' · ' + HARI3[weekdayOf(this.st.day)];
  };

  /* ---------- tombol O ---------- */
  const _key = P.onKey;
  P.onKey = function (e, down) {
    if (down && (e.code === 'KeyO') && !this.panel && !this.title && !this.decor && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tg = e.target;
      if (!(tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA'))) {
        e.preventDefault();
        this.openOps();
        return;
      }
    }
    return _key.call(this, e, down);
  };

  /* ---------- aksi benda: papan jam praktik ---------- */
  const _act = P.objAction;
  P.objAction = function (o) {
    if (o && o.def && o.def.interact === 'ops') {
      const s = this.opsStatus();
      return { label: s.open ? 'Papan Praktik (BUKA)' : 'Papan Praktik (TUTUP)', fn: () => this.openOps() };
    }
    return _act.call(this, o);
  };

  /* ---------- hari baru: catat hari libur ---------- */
  const _dce = P.dayCardExtra;
  P.dayCardExtra = function (b) {
    if (_dce) _dce.call(this, b);
    const o = this.opsData();
    const wd = weekdayOf(this.st.day);
    const S = o.sched;
    const pend = o.appts.filter((a) => a.day <= this.st.day).length;
    const line = S.off.includes(wd)
      ? '📅 Hari ini ' + HARI[wd] + ' — klinik LIBUR sesuai jadwal. Waktunya istirahat, ke kota, atau latihan keterampilan. (Tetap bisa buka lembur dari Papan Jam Praktik.)'
      : '📅 ' + HARI[wd] + ' · jam praktik ' + this.opsHoursText() + (S.auto ? '' : ' — buka otomatis MATI, buka manual lewat papan di lobi') + '.';
    b.appendChild(h('p', 'pcl-p', line));
    if (pend) b.appendChild(h('p', 'pcl-p pcl-good', '🗓️ ' + pend + ' pasien janji temu akan datang lebih dulu saat klinik buka.'));
  };

  /* ---------- Panel Operasional Klinik ---------- */
  P.openOps = function () {
    this.openPanel('ops', 'Operasional Klinik', 'cal', (b, pnl) => {
      const st = this.st;
      const o = this.opsData();
      const S = o.sched;
      const s = this.opsStatus();
      const wd = weekdayOf(st.day);
      const mode = s.open ? (s.ot ? 'ot' : 'open') : s.why === 'istirahat' ? 'break' : 'closed';
      const hero = h('div', 'pcl-ops-hero is-' + mode);
      const big = h('div', 'pcl-ops-big');
      big.append(h('span', 'pcl-ops-dot'), h('span', null, mode === 'ot' ? 'BUKA · LEMBUR' : mode === 'open' ? 'KLINIK BUKA' : mode === 'break' ? 'ISTIRAHAT' : 'KLINIK TUTUP'));
      hero.appendChild(big);
      hero.appendChild(h('div', 'pcl-small', HARI[wd] + ', hari ke-' + st.day + ' · pukul ' + fmtClock(st.time % 1440) + ' · jadwal ' + (S.off.includes(wd) ? 'LIBUR' : this.opsHoursText())));
      hero.appendChild(h('div', 'pcl-small pcl-ops-why', s.open ? (s.ot ? 'Lembur di luar jadwal: pasien membayar +15%. Tutup kapan saja.' : 'Pasien baru berdatangan. Tutup ' + (S.close > st.time ? 'pukul ' + hm(S.close) : 'kapan saja') + '.') : this.opsClosedText()));
      const waiting = this.patients.filter((p) => !p.gone && p.unit !== 'igd' && (p.state === 'wait' || p.state === 'toSeat')).length;
      const inside = this.patients.filter((p) => !p.gone && p.unit !== 'igd' && p.state !== 'leave').length;
      const appt = o.appts.length;
      const kp = h('div', 'pcl-ops-kpis');
      const kpi = (v, l) => {
        const x = h('div', 'pcl-ops-kpi');
        x.append(h('b', null, String(v)), h('span', null, l));
        kp.appendChild(x);
      };
      kpi(waiting, 'menunggu');
      kpi(inside - waiting, 'dilayani');
      kpi(appt, 'janji temu');
      kpi(st.daily.qno || 0, 'terdaftar hari ini');
      hero.appendChild(kp);
      b.appendChild(hero);

      const acts = h('div', 'pcl-ops-acts');
      if (s.open) {
        if (!this._opsAsk) acts.appendChild(this.btn('Tutup klinik…', 'pcl-btn-big pcl-btn-bad', () => { this._opsAsk = true; pnl.refresh(); }, 'moon'));
        else {
          const q = h('div', 'pcl-ops-ask');
          q.appendChild(h('div', 'pcl-strong', 'Bagaimana menutup klinik?'));
          const r = h('div', 'pcl-ops-acts');
          r.append(
            this.btn('Selesaikan antrean dulu' + (waiting ? ' (' + waiting + ')' : ''), 'pcl-btn-ok', () => { this._opsAsk = false; this.opsClose('drain'); }, 'check'),
            this.btn('Tutup sekarang' + (waiting ? ' — ' + waiting + ' pasien janji besok' : ''), 'pcl-btn-bad', () => { this._opsAsk = false; this.opsClose('now'); }, 'moon'),
            this.btn('Batal', 'pcl-btn-ghost', () => { this._opsAsk = false; pnl.refresh(); })
          );
          q.appendChild(r);
          q.appendChild(h('div', 'pcl-xsmall pcl-muted', 'Selesaikan antrean: pasien baru berhenti datang, yang sudah antre tetap diperiksa. Tutup sekarang: pasien di ruang tunggu pulang dan datang lagi besok pagi lebih dulu (janji temu).'));
          acts.appendChild(q);
        }
      } else {
        const inSched = s.why === 'jadwal';
        acts.appendChild(this.btn(s.why === 'manual' || s.why === 'manual-off' || inSched ? 'Buka sekarang' : 'Buka sekarang (lembur +15%)', 'pcl-btn-big pcl-btn-ok', () => this.opsOpen(), 'sun'));
      }
      if (o.man) acts.appendChild(this.btn('Ikuti jadwal lagi', 'pcl-btn-soft', () => this.opsFollowSchedule(), 'cal'));
      b.appendChild(acts);

      // ---- jadwal praktik ----
      b.appendChild(h('div', 'pcl-ops-sec', 'Jadwal praktik'));
      const grid = h('div', 'pcl-ops-sched');
      const stepper = (label, get, set, min, max) => {
        const row = h('div', 'pcl-ops-row');
        row.appendChild(h('span', 'pcl-ops-lbl', label));
        const box = h('div', 'pcl-ops-step');
        const minus = this.btn('−', 'pcl-btn-soft pcl-btn-sm', () => { set(clamp(get() - OPS_STEP, min, max)); this.opsAfterChange(); });
        const plus = this.btn('+', 'pcl-btn-soft pcl-btn-sm', () => { set(clamp(get() + OPS_STEP, min, max)); this.opsAfterChange(); });
        minus.setAttribute('aria-label', label + ' lebih awal');
        plus.setAttribute('aria-label', label + ' lebih lambat');
        box.append(minus, h('b', 'pcl-ops-time', hm(get())), plus);
        row.appendChild(box);
        grid.appendChild(row);
      };
      stepper('Buka', () => S.open, (v) => { S.open = Math.min(v, S.close - 60); }, 300, 1320);
      stepper('Tutup', () => S.close, (v) => { S.close = Math.max(v, S.open + 60); }, 420, 1440);
      const tg = (label, on, fn, sub) => {
        const row = h('div', 'pcl-ops-row');
        const tb = h('button', 'pcl-ops-tog' + (on ? ' is-on' : ''));
        tb.type = 'button';
        tb.setAttribute('role', 'switch');
        tb.setAttribute('aria-checked', String(!!on));
        tb.append(h('span', 'pcl-ops-knob'));
        tb.addEventListener('click', (e) => { e.stopPropagation(); this.audio.play('click'); fn(); this.opsAfterChange(); });
        const l = h('div', 'pcl-ops-lbl');
        l.append(h('div', null, label));
        if (sub) l.append(h('div', 'pcl-xsmall pcl-muted', sub));
        row.append(l, tb);
        grid.appendChild(row);
      };
      tg('Istirahat siang', S.brk, () => { S.brk = !S.brk; }, 'Pasien baru tidak datang selama jam rehat.');
      if (S.brk) {
        stepper('Rehat mulai', () => S.b0, (v) => { S.b0 = clamp(v, S.open + 30, S.b1 - 30); }, 600, 1200);
        stepper('Rehat selesai', () => S.b1, (v) => { S.b1 = clamp(v, S.b0 + 30, S.close - 30); }, 630, 1230);
      }
      tg('Buka otomatis sesuai jadwal', S.auto, () => { S.auto = !S.auto; }, S.auto ? 'Klinik buka & tutup sendiri mengikuti jam praktik.' : 'Klinik hanya buka saat Dokter membukanya lewat papan.');
      b.appendChild(grid);
      b.appendChild(h('div', 'pcl-ops-sec', 'Hari libur mingguan'));
      const days = h('div', 'pcl-ops-days');
      for (const w of [1, 2, 3, 4, 5, 6, 0]) {
        const off = S.off.includes(w);
        const d = h('button', 'pcl-ops-day' + (off ? ' is-off' : '') + (w === wd ? ' is-today' : ''));
        d.type = 'button';
        d.setAttribute('aria-pressed', String(off));
        d.title = HARI[w] + (off ? ' — libur' : ' — praktik');
        d.append(h('b', null, HARI3[w]), h('span', null, off ? 'Libur' : hh(S.open) + '–' + hh(S.close)));
        d.addEventListener('click', (e) => {
          e.stopPropagation();
          this.audio.play('click');
          if (off) S.off = S.off.filter((x) => x !== w);
          else if (S.off.length < 6) S.off.push(w);
          this.opsAfterChange();
        });
        days.appendChild(d);
      }
      b.appendChild(days);
      const info = h('div', 'pcl-note pcl-small');
      info.textContent = 'Kedatangan pasien mengikuti ritme nyata: ramai pukul 07.30–10.30 & 16.00–19.00, sepi saat siang dan malam, Senin paling padat, hujan membuat pasien sedikit berkurang. Rating & kebersihan klinik ikut menambah jumlah pasien.' + (st.fac.igd ? ' IGD tetap buka terpisah untuk gawat darurat.' : '') + ' Statistik: dibuka manual ' + o.stats.opened + '×, ditutup manual ' + o.stats.closed + '×, lembur ' + Math.round(o.stats.otMin) + ' menit, janji temu ' + o.stats.appts + '.';
      b.appendChild(info);
    }, { wide: true, cls: 'pcl-doc pcl-ops' });
  };
}
