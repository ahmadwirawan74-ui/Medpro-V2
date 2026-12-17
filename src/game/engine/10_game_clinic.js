
/* ===================================================================
 * 10 — RUMAH SAKIT: pasien lintas ruangan, rute NPC, antrean, staf,
 *      laboratorium & radiologi, farmasi, rawat inap, ekonomi, misi, kucing
 *      (TANPA sistem waktu tunggu/kesabaran pasien)
 * =================================================================== */

const NAMES_L = ['Budi', 'Agus', 'Rizky', 'Dimas', 'Andi', 'Fajar', 'Hendra', 'Yusuf', 'Arif', 'Bayu', 'Joko', 'Wahyu', 'Rudi', 'Ilham', 'Fikri', 'Gilang', 'Hadi', 'Slamet', 'Teguh', 'Bambang', 'Made', 'Ucok', 'Daeng', 'Yohanes'];
const NAMES_P = ['Siti', 'Dewi', 'Rina', 'Ayu', 'Putri', 'Wulan', 'Nur', 'Lestari', 'Indah', 'Fitri', 'Maya', 'Ratna', 'Sri', 'Intan', 'Yuni', 'Ani', 'Tari', 'Dian', 'Nadia', 'Salsa', 'Ketut', 'Maria'];
const NAMES_KID_L = ['Kevin', 'Raka', 'Alif', 'Naufal', 'Arka', 'Kenzo', 'Bima', 'Fathan', 'Dafa'];
const NAMES_KID_P = ['Aisyah', 'Zahra', 'Keisha', 'Nayla', 'Alya', 'Kirana', 'Syifa', 'Caca', 'Lala'];
const SURNAMES = ['Pratama', 'Saputra', 'Wijaya', 'Nugroho', 'Rahmawati', 'Siregar', 'Simanjuntak', 'Hasibuan', 'Tanjung', 'Wibowo', 'Hidayat', 'Kurniawan', 'Setiawan', 'Sari', 'Lubis', 'Manurung', 'Putra', 'Mahendra'];

/** Label ranjang bangsal untuk pemain: W0 → "Bed 1". */
function wardBedLabel(key) {
  return 'Bed ' + ((parseInt(String(key).slice(1), 10) || 0) + 1);
}

function patientIdentity(c, r) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const age = c.pt.age[0] + Math.floor(r() * (c.pt.age[1] - c.pt.age[0] + 1));
  const sex = c.pt.sex === 'L' || c.pt.sex === 'P' ? c.pt.sex : r() < 0.5 ? 'L' : 'P';
  const child = age < 12;
  const first = child ? pick(sex === 'L' ? NAMES_KID_L : NAMES_KID_P) : pick(sex === 'L' ? NAMES_L : NAMES_P);
  const prefix = child ? 'An.' : sex === 'L' ? (age < 21 ? 'Sdr.' : 'Tn.') : age < 25 && !(c.pt && c.pt.preg) ? 'Nn.' : 'Ny.';
  const sur = SURNAMES.filter((x) => (sex === 'L' ? !/wati$|^Sari$/.test(x) : !/^(Putra|Saputra|Mahendra|Pratama)$/.test(x)));
  let name = prefix + ' ' + first + (r() < 0.55 ? ' ' + pick(sur) : '');
  let ageText = age + ' tahun';
  if (age === 0) {
    ageText = c.pt.neo ? 3 + Math.floor(r() * 20) + ' hari' : 2 + Math.floor(r() * 9) + ' bulan';
    name = 'By. Ny. ' + pick(NAMES_P);
  }
  if (c.mp === 'identifikasi-forensik') name = 'Mr. X (tanpa identitas)';
  return { name, age, ageText, sex, child };
}

/** Teks umur pasien ("34 tahun", "7 hari", "5 bulan"). */
function ageText(p) {
  return p.ageText || p.age + ' tahun';
}

/** Kasus menular lewat droplet → pasien datang bermasker (etika batuk). */
const MASK_RE = /tb|tuberkulosis|influenza|pneumonia|pertusis|difteri|campak|morbili|covid|ispa|bronkitis|faringitis|common-cold|rinitis|varisela/;

function patientLookFor(c, idt, r) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const L = randomPatientLook('', r);
  const fem = idt.sex === 'P';
  L.hairStyle = fem ? pick(['panjang', 'cepol', 'hijab', 'hijab', 'pendek', 'panjang', 'kuncir', 'poni', 'ikal', 'hijab']) : pick(['pendek', 'pendek', 'jabrik', 'pendek', 'cepak', 'ikal', 'cepak']);
  L.hair = L.hairStyle === 'hijab' ? pick(['#4f7fbf', '#c45a7a', '#6c9a5a', '#e0a040', '#8a6bbf', '#3a3a4a', '#d96b5a', '#f0e6d2']) : pick(HAIR_COLORS.slice(0, 5));
  if (idt.age >= 58) {
    if (L.hairStyle !== 'hijab') L.hair = pick(['#d8d8e0', '#bfbfc8', '#e9e9f2']);
    if (!fem && r() < 0.35) L.hairStyle = 'botak';
    if (fem && (L.hairStyle === 'kuncir' || L.hairStyle === 'poni')) L.hairStyle = 'cepol';
    L.glasses = r() < 0.55;
    if (idt.age >= 65 && r() < 0.4 && c.unit !== 'igd') L.cane = true;
  }
  if (!fem && !idt.child && idt.age >= 18) {
    if (idt.age >= 45 && r() < 0.4) L.beard = idt.age >= 60 && r() < 0.5 ? 'jenggot' : 'kumis';
    else if (r() < 0.12) L.beard = r() < 0.6 ? 'kumis' : 'jenggot';
  }
  if (!fem && L.outfit === 'dress') L.outfit = 'casual';
  L.build = idt.child ? 'child' : 'adult';
  L.sick = c.sick || '';
  L.sling = c.id === 'fraktur';
  L.mood = '';
  const key = String((c.mp || '') + ' ' + c.id).toLowerCase();
  if ((c.icon === 'flu' || MASK_RE.test(key)) && idt.age >= 4 && r() < 0.7) L.mask = true;
  if (fem && c.pt && c.pt.preg && idt.age >= 16) L.preg = true;
  if (idt.child && idt.age >= 2 && c.unit !== 'igd' && r() < 0.4) L.balloon = pick(BALLOON_COLS);
  return L;
}

Object.assign(PixelClinicGame.prototype, {
  clinicOpenNow() {
    const t = this.st.time;
    return t >= CLINIC_OPEN && t < CLINIC_CLOSE;
  },
  igdOpenNow() {
    const t = this.st.time;
    return this.st.fac.igd && t >= DAY_START + 30 && t < 1380;
  },

  /* ---------- Spot (kursi / ranjang yang ditempati pasien) ---------- */
  spotObj(sceneId, key) {
    const sc = this.scenes[sceneId];
    return sc ? sc.objects.find((o) => o.spot === key) : null;
  },
  spotObjs(sceneId, prefix) {
    const sc = this.scenes[sceneId];
    return sc ? sc.objects.filter((o) => o.spot && o.spot[0] === prefix) : [];
  },
  spotTaken(sceneId, key) {
    if (this.patients.some((p) => !p.gone && p.spotScene === sceneId && p.spot === key)) return true;
    if (sceneId === 'inap' && this.st.ward.some((w) => w.bed === key)) return true;
    return false;
  },
  freeSpots(sceneId, prefix) {
    return this.spotObjs(sceneId, prefix).filter((o) => !this.spotTaken(sceneId, o.spot));
  },
  seatPoint(o) {
    const s = o.def.seat || [0.5, 0.5, 8];
    return { a: o.a + (o.rot ? s[1] : s[0]), b: o.b + (o.rot ? s[0] : s[1]), z: s[2] };
  },
  adjTilesIn(sc, o) {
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
  /** Ubin tujuan di depan ranjang (sisi kaki). */
  bedGoals(sceneId, o) {
    const sc = this.scenes[sceneId];
    const front = [o.a, o.b + o.d];
    if (front[1] < sc.H && !sc.solid[front[1] * sc.W + front[0]]) return [front];
    return this.adjTilesIn(sc, o);
  },
  /** Posisi berdiri setelah turun dari kursi/ranjang. */
  stepOff(pt) {
    const o = pt.spot ? this.spotObj(pt.spotScene, pt.spot) : null;
    if (!o) return;
    const sc = this.scenes[pt.spotScene];
    const t = o.def.sleep ? this.bedGoals(pt.spotScene, o)[0] : this.adjTilesIn(sc, o).sort((p, q) => q[1] - p[1])[0];
    if (t) {
      pt.a = t[0] + 0.5;
      pt.b = t[1] + 0.5;
    }
  },

  /* ---------- Rute NPC lintas ruangan (lobi = penghubung) ---------- */
  npcGo(n, scene, goals, cb) {
    n.dest = { scene, goals: goals || null, cb: cb || null };
    this.npcRepath(n);
  },
  npcRepath(n) {
    const d = n.dest;
    if (!d) return;
    const sc = this.scenes[n.scene];
    let goals = null;
    n.via = null;
    if (d.scene === n.scene && d.goals) {
      goals = d.goals;
    } else {
      const target = d.scene === 'out' ? (n.scene === 'lobby' ? 'yard' : 'lobby') : d.scene;
      const ex = sceneExitToward(n.scene, target);
      if (ex && ex.door) {
        goals = [ex.door];
        n.via = ex;
      }
    }
    if (!goals || !sc) {
      n.path = [];
      return;
    }
    const path = findPath(sc.W, sc.H, sc.solid, clamp(Math.floor(n.a), 0, sc.W - 1), clamp(Math.floor(n.b), 0, sc.H - 1), goals, true);
    n.path = path ? path.slice(1) : [];
  },
  /** Gerakkan NPC mengikuti path. Mengembalikan true saat tiba di ujung path. */
  npcStep(n, dt, speed) {
    if (!n.path || !n.path.length) return true;
    const node = n.path[0];
    const tx = node[0] + 0.5;
    const ty = node[1] + 0.5;
    const dx = tx - n.a;
    const dy = ty - n.b;
    const d = Math.hypot(dx, dy);
    const step = speed * dt;
    if (d <= step) {
      n.a = tx;
      n.b = ty;
      n.path.shift();
    } else {
      n.a += (dx / d) * step;
      n.b += (dy / d) * step;
    }
    n.walkT = (n.walkT || 0) + dt;
    const sx = dx - dy;
    const sy = (dx + dy) * 0.5;
    if (Math.abs(sx) > Math.abs(sy)) n.dir = sx > 0 ? 'right' : 'left';
    else n.dir = sy > 0 ? 'down' : 'up';
    return !n.path.length;
  },
  npcMove(n, dt, speed) {
    if (!n.dest) return;
    if (!this.npcStep(n, dt, speed)) return;
    if (n.via) {
      const ex = n.via;
      n.via = null;
      if (ex.to === 'yard') {
        n.gone = true;
        return;
      }
      const from = n.scene;
      n.scene = ex.to;
      const back = sceneExitToward(n.scene, from);
      const t = back && back.door ? back.door : [1, 1];
      n.a = t[0] + 0.5;
      n.b = t[1] + 0.5;
      this.npcRepath(n);
      return;
    }
    const d = n.dest;
    n.dest = null;
    if (d.cb) this.npcArrive(n, d.cb);
  },
  npcArrive(pt, cb) {
    const here = this.scene.id === pt.scene;
    if (cb === 'seat' || cb === 'pharmSeat') {
      const o = this.spotObj(pt.spotScene, pt.spot);
      if (o) {
        const s = this.seatPoint(o);
        pt.a = s.a;
        pt.b = s.b;
      }
      pt.state = cb === 'seat' ? 'wait' : 'waitPharm';
      pt.dir = 'down';
      pt.t = 0;
      if (cb === 'pharmSeat' && pt.rxOrder) pt.rxOrder.t0 = this.st.time;
    } else if (cb === 'bed') {
      pt.state = 'inRoom';
      pt.t = 0;
      if (here) this.audio.play('place');
      if (pt.unit === 'poli' && this.st.tutorial < 2) {
        this.st.tutorial = 2;
        if (here) this.toast('Pasien siap diperiksa. Dekati ranjangnya lalu tekan Aksi → Rekam Medis.');
      }
    } else if (cb === 'ward') {
      this.admitPatient(pt);
    }
  },

  /* ---------- Membuat pasien ---------- */
  /** Kasus yang boleh muncul untuk unit ini (tingkat fasilitas + fokus belajar). */
  casePool(unit, ignoreFocus) {
    const st = this.st;
    const F = st.focus || {};
    const base = PCL_CASES.filter((c) => c.unit === unit && c.tier <= st.fac.tier && !(c.dead && st.focus && st.focus.noDead));
    if (ignoreFocus) return base;
    const sys = F.sys && F.sys.length ? new Set(F.sys) : null;
    const lv = F.lv && F.lv.length ? new Set(F.lv) : null;
    const src = F.src || 'all';
    const pool = base.filter((c) => (!sys || sys.has(caseSys(c))) && (!lv || lv.has(caseLevel(c))) && (src === 'all' || (src === 'kurasi' ? !c.gen : !!c.gen)) && (!F.unseen || st.seen[c.id] == null));
    return pool.length ? pool : base;
  },
  pickCase(unit) {
    const st = this.st;
    const q = this.practiceQueue || [];
    const qi = q.findIndex((id) => PCL_CASE_BY_ID[id] && PCL_CASE_BY_ID[id].unit === unit);
    if (qi >= 0) {
      const c = PCL_CASE_BY_ID[q[qi]];
      q.splice(qi, 1);
      return c;
    }
    const pool = this.casePool(unit);
    if (!pool.length) return null;
    const recent = this.recentCases || [];
    const c = weightedPick(pool, (k) => (k.w || 1) * (st.seen[k.id] == null ? 1.6 : 1) * (recent.includes(k.id) ? 0.05 : 1) * this.seasonWeight(k) * this.eventWeight(k));
    this.recentCases = [c.id].concat(recent).slice(0, 12);
    return c;
  },
  /** Latih kasus tertentu: pasien kasus ini datang berikutnya (poli: langsung mendaftar di lobi). */
  practiceCase(id) {
    const c = PCL_CASE_BY_ID[id];
    if (!c) return false;
    if (c.unit === 'igd' && !this.st.fac.igd) {
      this.audio.play('error');
      this.toast('Kasus ini datang ke IGD — bangun IGD dulu (tersedia di Puskesmas, menu Fasilitas).', 'bad');
      return false;
    }
    if (c.tier > this.st.fac.tier) {
      this.audio.play('error');
      this.toast('Kasus ini butuh fasilitas ' + FAC_TIERS[c.tier].name + '.', 'bad');
      return false;
    }
    this.practiceQueue = (this.practiceQueue || []).filter((x) => x !== id);
    this.practiceQueue.unshift(id);
    const ok = c.unit === 'igd' ? this.spawnIgd(true) : this.spawnPoli(true);
    this.audio.play('quest');
    if (ok) this.toast(c.unit === 'igd' ? 'Pasien latihan "' + c.name + '" tiba di IGD.' : 'Pasien latihan "' + c.name + '" sudah mendaftar di lobi — panggil dari Meja Dokter.', 'good');
    else this.toast('Kasus "' + c.name + '" akan datang begitu ' + (c.unit === 'igd' ? 'brankar IGD' : 'kursi tunggu') + ' kosong.');
    return true;
  },
  makePatient(c, scene, a, b) {
    const r = Math.random;
    const idt = patientIdentity(c, r);
    const pt = {
      id: ++this.pid, caseId: c.id, unit: c.unit, name: idt.name, age: idt.age, ageText: idt.ageText, sex: idt.sex, child: idt.child,
      look: patientLookFor(c, idt, r), scene, a, b, dir: 'down', path: [], dest: null, via: null, walkT: 0,
      bob: Math.random() * 6, t: 0, state: 'toSeat', spot: null, spotScene: null, q: 0,
      emr: { opened: false, hx: {}, pf: {}, abc: {}, tests: {}, triase: '', dx: '', rx: [], tx: [], dispo: '', mins: 0, tab: '' },
      rxOrder: null, result: null,
    };
    pt.prop = patientPropFor(pt);
    return pt;
  },
  spawnPoli(force) {
    const seats = this.freeSpots('lobby', 'L');
    if (!seats.length) return false;
    if (!force && !this.clinicOpenNow()) return false;
    const c = this.pickCase('poli');
    if (!c) return false;
    const ent = SCENE_DEFS.lobby.exits.find((e) => e.to === 'yard').door;
    const pt = this.makePatient(c, 'lobby', ent[0] + 0.5, ent[1] + 0.85);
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
      this.staffSay('resepsionis', 'SELAMAT DATANG!');
    }
    if (this.st.tutorial < 1) {
      this.st.tutorial = 1;
      setTimeout(() => this.toast('Pasien mendaftar di lobi. Masuk ke Poli Umum lalu panggil pasien dari Meja Dokter (atau dekati pasien di kursi tunggu).'), 1500);
    }
    return true;
  },
  spawnIgd(force) {
    if (!this.st.fac.igd) return false;
    const beds = this.freeSpots('igd', 'I');
    if (!beds.length) return false;
    const c = this.pickCase('igd');
    if (!c) return false;
    const amb = SCENE_DEFS.igd.ambulance;
    const pt = this.makePatient(c, 'igd', amb[0] + 0.5, amb[1] + 0.5);
    const bed = beds[0];
    pt.spot = bed.spot;
    pt.spotScene = 'igd';
    pt.state = 'toRoom';
    this.patients.push(pt);
    if (c.dead || c.triase === 'merah' || (pt.age < 2)) {
      // Pasien tidak bisa berjalan: langsung dibaringkan di brankar oleh petugas ambulans.
      const t = this.bedGoals('igd', bed)[0] || [bed.a, bed.b + 1];
      pt.a = t[0] + 0.5;
      pt.b = t[1] + 0.5;
      pt.dest = null;
      this.npcArrive(pt, 'bed');
    } else this.npcGo(pt, 'igd', this.bedGoals('igd', bed), 'bed');
    this.audio.play('siren');
    this.queueAmbulance();
    this.toast((c.dead ? '🚑 Jenazah dibawa ke IGD: ' : '🚑 Pasien gawat darurat tiba di IGD: ') + c.cc.charAt(0).toLowerCase() + c.cc.slice(1) + '.', 'bad');
    this.updateHUD(true);
    return true;
  },

  /* ---------- Alur pasien ---------- */
  callToPoli(pt, by) {
    if (!pt || pt.state !== 'wait') return false;
    const beds = this.freeSpots('poli', 'P');
    if (!beds.length) {
      if (by !== 'auto') {
        this.audio.play('error');
        this.toast('Ranjang poli masih terisi. Selesaikan pasien yang sedang diperiksa (atau beli Ranjang Poli #2).');
      }
      return false;
    }
    const bed = beds[0];
    this.stepOff(pt);
    pt.spot = bed.spot;
    pt.spotScene = 'poli';
    pt.state = 'toRoom';
    this.npcGo(pt, 'poli', this.bedGoals('poli', bed), 'bed');
    this.emote(pt, 'excl', 1.3);
    pt.doze = 0;
    this.st.daily.called = pt.q;
    const tv = this.scenes.lobby.objects.find((o) => o.role === 'tvq');
    if (tv) tv.data.q = pt.q;
    if (this.scene.id === 'lobby' || this.scene.id === 'poli') this.audio.play('bell');
    if (by !== 'auto') this.toast('Nomor A-' + String(pt.q).padStart(2, '0') + ' (' + pt.name + ') dipanggil ke Poli Umum.');
    return true;
  },
  callNext(by) {
    const waiting = this.patients.filter((p) => p.state === 'wait' && p.unit === 'poli').sort((p, q) => p.q - q.q);
    if (!waiting.length) {
      if (by !== 'auto') this.toast(this.clinicOpenNow() ? 'Belum ada pasien di ruang tunggu.' : this.opsClosedText ? this.opsClosedText() : 'Poli buka pukul 07:00–21:00.');
      return false;
    }
    return this.callToPoli(waiting[0], by);
  },

  /** Dipanggil setelah kasus selesai (lihat 10b). */
  dischargeFlow(pt) {
    const d = pt.emr.dispo;
    this.jobs = this.jobs.filter((j) => j.pid !== pt.id);
    this.stepOff(pt);
    pt.spot = null;
    pt.spotScene = null;
    pt.look = Object.assign({}, pt.look, { mood: pt.result && pt.result.score >= 65 ? 'happy' : '' });
    if (d === 'jenazah' || this.caseOf(pt).dead) {
      pt.gone = true;
      this.toast('Jenazah ' + pt.name + ' diserahkan ke kamar jenazah dengan surat keterangan/visum.');
      return;
    }
    if (d === 'inap') this.toWard(pt);
    else if (d === 'pulang' && pt.emr.rx.length) this.toPharmacy(pt);
    else this.leave(pt, d === 'rujuk' ? 'rujuk' : 'pulang');
  },
  toPharmacy(pt) {
    const seats = this.freeSpots('farmasi', 'F');
    pt.rxOrder = { drugs: pt.emr.rx.slice(), t0: this.st.time };
    if (!seats.length) {
      this.toast('Ruang tunggu Farmasi penuh — ' + pt.name + ' menebus resep di apotek luar.');
      pt.rxOrder = null;
      this.leave(pt, 'pulang');
      return;
    }
    const seat = seats[0];
    pt.spot = seat.spot;
    pt.spotScene = 'farmasi';
    pt.state = 'toPharm';
    this.npcGo(pt, 'farmasi', [[seat.a, seat.b]], 'pharmSeat');
  },
  toWard(pt) {
    const beds = this.st.fac.inap ? this.freeSpots('inap', 'W') : [];
    if (!beds.length) {
      this.toast((this.st.fac.inap ? 'Bangsal penuh' : 'Belum ada ruang Rawat Inap') + ' — ' + pt.name + ' dirujuk ke rumah sakit lain.');
      this.leave(pt, 'rujuk');
      return;
    }
    const bed = beds[0];
    pt.spot = bed.spot;
    pt.spotScene = 'inap';
    pt.state = 'toWard';
    this.npcGo(pt, 'inap', this.bedGoals('inap', bed), 'ward');
  },
  admitPatient(pt, silent) {
    const bed = pt.spot;
    pt.spot = null;
    pt.spotScene = null;
    pt.gone = true;
    this.st.ward.push({
      id: pt.id, caseId: pt.caseId, name: pt.name, age: pt.age, ageText: pt.ageText, sex: pt.sex, look: Object.assign({}, pt.look, { mood: '' }),
      bed, day: 0, visited: true, admit: this.st.day, score: pt.result ? pt.result.score : 0, missed: 0,
    });
    if (silent) return;
    if (this.scene.id === 'inap') this.audio.play('place');
    this.toast(pt.name + ' dirawat di bangsal, ' + wardBedLabel(bed) + '. Visite mulai besok pagi.');
    this.requestSave();
  },
  leave(pt, why) {
    pt.spot = null;
    pt.spotScene = null;
    pt.state = 'leave';
    pt.leaveWhy = why || 'pulang';
    pt.t = 0;
    this.npcGo(pt, 'out', null, null);
  },

  /* ---------- Farmasi ---------- */
  pharmacyQueue() {
    return this.patients.filter((p) => (p.state === 'waitPharm' || p.state === 'toPharm') && p.rxOrder).sort((p, q) => p.rxOrder.t0 - q.rxOrder.t0);
  },
  givePrescription(pt) {
    const c = this.carry;
    if (!c || !pt.rxOrder) return;
    if (c.pid !== pt.id) {
      this.audio.play('error');
      this.toast('Obat ini untuk ' + c.name + ', bukan ' + pt.name + '. Ingat prinsip benar pasien!', 'bad');
      return;
    }
    this.carry = null;
    this.updateCarry();
    this.completePrescription(pt, c.q, 'player');
  },
  completePrescription(pt, q, by) {
    const st = this.st;
    const b = this.buffs();
    const Q = QUALITY[q];
    const fee = Math.round((8 + 4 * pt.rxOrder.drugs.length) * Q.mult * (1 + b.coin));
    this.addCoins(fee, false);
    this.questEvent('earn', fee);
    if (by === 'player') this.gainXP(3 + (q === 3 ? 2 : 0));
    pt.rxOrder = null;
    pt.look = Object.assign({}, pt.look, { mood: 'happy' });
    if (this.scene.id === pt.scene) {
      this.audio.play('heal');
      const x = isoX(pt.a, pt.b);
      const y = isoY(pt.a, pt.b, 18);
      for (let i = 0; i < 4; i++) this.spawnParticle('heart', x + rand(-6, 6), y);
      for (let i = 0; i < 3; i++) this.spawnParticle('coin', x, y);
      this.floatText('+' + fee + ' KOIN', '#ffd84d', x, y - 10);
    }
    if (by === 'player') this.toast('Obat diserahkan ke ' + pt.name + ' + edukasi aturan pakai. +' + fee + ' koin (' + Q.name + ')', 'good');
    this.leave(pt, 'pulang');
    st.stats.rx = (st.stats.rx || 0) + 1;
  },

  /* ---------- Laboratorium & radiologi ---------- */
  orderTest(pt, tid) {
    const T = MED_TESTS[tid];
    if (T.room === 'bed' || pt.drill) {
      pt.emr.tests[tid] = { st: 'done', at: this.st.time };
      return 'done';
    }
    pt.emr.tests[tid] = { st: 'pending', at: this.st.time };
    this.jobs.push({ pid: pt.id, test: tid, room: T.room, t0: this.st.time });
    return 'pending';
  },
  roomJobs(room) {
    return this.jobs.filter((j) => j.room === room);
  },
  startProcess(room) {
    const list = this.roomJobs(room);
    const nm = room === 'lab' ? 'sampel laboratorium' : 'pemeriksaan radiologi';
    if (!list.length) {
      this.toast('Belum ada ' + nm + ' yang menunggu. Order pemeriksaan dari Rekam Medis pasien.');
      return;
    }
    const cost = room === 'lab' ? EN_COST.lab : EN_COST.rad;
    if (this.st.energy < cost) {
      this.useEnergy(cost);
      return;
    }
    const b = this.buffs();
    const dur = ((room === 'lab' ? 1.2 : 1.6) + list.length * (room === 'lab' ? 0.45 : 0.7)) / (1 + b.diag);
    this.busy = { kind: room, t: 0, dur, jobs: list.slice(), tick: -1, cost };
    this.player.path = null;
    this.audio.play('diag');
    this.toast('Memproses ' + list.length + ' ' + nm + '...');
  },
  updateBusy(dt) {
    const B = this.busy;
    B.t += dt;
    const tick = Math.floor(B.t * 3);
    if (tick !== B.tick) {
      B.tick = tick;
      this.audio.play('diag');
      const p = this.player;
      this.spawnParticle('sparkle', isoX(p.a, p.b) + rand(-10, 10), isoY(p.a, p.b, 22) + rand(-6, 4));
    }
    if (B.t >= B.dur) {
      this.busy = null;
      if (!this.useEnergy(B.cost)) return;
      this.completeJobs(B.jobs, 'player');
    }
  },
  cancelBusy() {
    if (!this.busy) return;
    this.busy = null;
    this.toast('Proses dibatalkan.');
  },
  completeJobs(jobs, by) {
    const names = [];
    let n = 0;
    let room = 'lab';
    for (const j of jobs) {
      const i = this.jobs.indexOf(j);
      if (i < 0) continue;
      this.jobs.splice(i, 1);
      room = j.room;
      const pt = this.patients.find((p) => p.id === j.pid && !p.gone);
      if (!pt) continue;
      pt.emr.tests[j.test] = { st: 'done', at: this.st.time };
      n++;
      if (!names.includes(pt.name)) names.push(pt.name);
    }
    if (!n) return;
    this.st.stats.labs += n;
    if (room === 'lab') this.questEvent('lab', n);
    if (by === 'player') {
      this.gainXP(2 * n);
      this.audio.play('diagDone');
    }
    const msg = 'Hasil ' + (room === 'lab' ? 'lab' : 'radiologi') + ' keluar: ' + names.join(', ') + '. Lihat di Rekam Medis.';
    if (by === 'player' || this.scene.id === 'poli' || this.scene.id === 'igd') this.toast(msg, 'good');
    else this.staffSay(room === 'lab' ? 'analis' : 'radiografer', 'HASIL SIAP!');
  },

  /* ---------- Rawat inap ---------- */
  wardAt(bedKey) {
    return this.st.ward.find((w) => w.bed === bedKey);
  },
  newDayWard() {
    const st = this.st;
    let missed = 0;
    for (const w of st.ward) {
      if (!w.visited) {
        missed++;
        w.missed = (w.missed || 0) + 1;
      }
      w.visited = false;
    }
    if (missed) st.rep = Math.max(0, st.rep - missed);
    return missed;
  },

  /* ---------- Staf (NPC diam di posnya) ---------- */
  initStaff() {
    const f = this.st.fac;
    const L = [];
    const add = (id, scene, a, b, dir, look, name) => L.push({ id, scene, a, b, dir, look, name, say: '', sayT: 0, t: Math.random() * 3, walkT: 0 });
    add('resepsionis', 'lobby', 10.5, 5.55, 'down', { skin: SKIN_TONES[2], hair: '#3fb6b0', hairStyle: 'hijab', outfit: 'casual', top: '#3fb6b0', bottom: '#2f3242', shoe: '#3a2a2a' }, 'Resepsionis');
    if (f.staff.perawat) add('perawat', 'poli', 6.5, 2.5, 'down', { skin: SKIN_TONES[1], hair: HAIR_COLORS[0], hairStyle: 'cepol', outfit: 'nurse', hat: 'nursecap' }, 'Perawat Poli');
    if (f.igd) add('perawat_igd', 'igd', 7.5, 4.45, 'down', { skin: SKIN_TONES[3], hair: HAIR_COLORS[1], hairStyle: 'cepak', outfit: 'scrub', mask: true, hat: 'surgcap' }, 'Perawat IGD');
    if (f.inap) add('perawat_inap', 'inap', 6.5, 4.45, 'down', { skin: SKIN_TONES[2], hair: '#c45a7a', hairStyle: 'hijab', outfit: 'nurse' }, 'Perawat Ruangan');
    if (f.staff.analis) add('analis', 'lab', 2.5, 1.6, 'down', { skin: SKIN_TONES[0], hair: HAIR_COLORS[2], hairStyle: 'pendek', outfit: 'coat', glasses: true }, 'Analis Lab');
    if (f.staff.apoteker) add('apoteker', 'farmasi', 6.5, 1.6, 'down', { skin: SKIN_TONES[1], hair: '#6c9a5a', hairStyle: 'hijab', outfit: 'coat' }, 'Apoteker');
    if (f.staff.radiografer) add('radiografer', 'rad', 1.5, 4.5, 'down', { skin: SKIN_TONES[3], hair: HAIR_COLORS[0], hairStyle: 'jabrik', outfit: 'scrubv', beard: 'kumis' }, 'Radiografer');
    this.staff = L;
  },
  staffSay(id, text) {
    const s = (this.staff || []).find((x) => x.id === id);
    if (s) {
      s.say = text;
      s.sayT = 1.8;
    }
  },

  /* ---------- Loop rumah sakit ---------- */
  updateClinic(dt) {
    const st = this.st;
    if (this.clinicOpenNow()) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const base = 30 - st.rep * 0.05 - st.level * 0.8;
        this.spawnTimer = clamp(base, 12, 34) * rand(0.75, 1.25);
        this.spawnPoli();
      }
    }
    if (this.igdOpenNow()) {
      this.igdTimer -= dt;
      if (this.igdTimer <= 0) {
        this.igdTimer = clamp(150 - st.level * 4, 70, 150) * rand(0.7, 1.3);
        this.spawnIgd();
      }
    }
    for (const pt of this.patients) {
      pt.t += dt;
      if (pt.dest) this.npcMove(pt, dt, pt.state === 'leave' ? 1.9 : pt.unit === 'igd' && pt.state === 'toRoom' ? 1.25 : 1.7);
    }
    if (this.patients.some((p) => p.gone)) this.patients = this.patients.filter((p) => !p.gone);
    this.staffT = (this.staffT || 0) + dt;
    for (const s of this.staff) {
      s.t += dt;
      if (s.sayT > 0) s.sayT -= dt;
    }
    if (this.staffT >= 1) {
      this.staffT = 0;
      this.staffWork();
    }
  },

  /** Otomatisasi staf yang sudah direkrut (dicek tiap 1 detik). */
  staffWork() {
    const st = this.st;
    const f = st.fac;
    if (f.staff.perawat && this.freeSpots('poli', 'P').length) {
      const ok = this.callNext('auto');
      if (ok) {
        const pt = this.patients.find((p) => p.state === 'toRoom' && p.unit === 'poli' && p.q === st.daily.called);
        this.staffSay('perawat', 'A-' + String(pt ? pt.q : st.daily.called).padStart(2, '0') + ' SILAKAN!');
      }
    }
    if (f.staff.analis) {
      const due = this.jobs.filter((j) => j.room === 'lab' && st.time - j.t0 >= 25);
      if (due.length) this.completeJobs(due, 'staff');
    }
    if (f.staff.radiografer) {
      const due = this.jobs.filter((j) => j.room === 'rad' && st.time - j.t0 >= 35);
      if (due.length) this.completeJobs(due, 'staff');
    }
    if (f.staff.apoteker) {
      for (const pt of this.patients) {
        if (pt.state !== 'waitPharm' || !pt.rxOrder) continue;
        if (this.carry && this.carry.pid === pt.id) continue;
        if (st.time - pt.rxOrder.t0 >= 20) {
          this.staffSay('apoteker', 'OBAT ' + pt.name.split(' ')[1].toUpperCase() + '!');
          this.completePrescription(pt, 2, 'staff');
        }
      }
    }
  },

  /* ---------- Ekonomi & XP ---------- */
  addCoins(n, silent) {
    const st = this.st;
    st.coins += n;
    if (n > 0) this.queueFly('coin', n);
    if (!silent) {
      st.today.coins += n;
      st.stats.coinsEarned += n;
    }
    this.updateHUD(true);
  },

  spend(n) {
    if (this.st.coins < n) {
      this.audio.play('error');
      this.toast('Koin tidak cukup! Butuh ' + fmtNum(n) + ' koin.', 'bad');
      return false;
    }
    this.st.coins -= n;
    this.updateHUD(true);
    return true;
  },

  gainXP(n) {
    const st = this.st;
    st.xp += n;
    if (n > 0) this.queueFly('xp', n);
    st.today.xp += n;
    let up = 0;
    while (st.xp >= xpToNext(st.level) && st.level < 100) {
      st.xp -= xpToNext(st.level);
      st.level++;
      st.skillPts++;
      up++;
    }
    if (up) this.onLevelUp();
    this.updateHUD(true);
  },

  onLevelUp() {
    const st = this.st;
    this.audio.play('levelup');
    st.energy = Math.min(maxEnergy(st), st.energy + 20);
    const p = this.player;
    const x = isoX(p.a, p.b);
    const y = isoY(p.a, p.b, 20);
    for (let i = 0; i < 26; i++) this.spawnParticle('confetti', x + rand(-6, 6), y);
    for (let i = 0; i < 8; i++) this.spawnParticle('sparkle', x + rand(-12, 12), y + rand(-12, 4));
    this.floatText('LEVEL UP!', '#7fffd4', x, y - 16, 0, 2.2);
    const unlocks = [];
    for (const u of FAC_UPGRADES) if (u.lvl === st.level) unlocks.push(u.name);
    for (const k in OUTFITS) if (OUTFITS[k].lvl === st.level) unlocks.push(OUTFITS[k].name);
    for (const k in ACCESSORIES) if (ACCESSORIES[k].lvl === st.level) unlocks.push(ACCESSORIES[k].name);
    this.banner({ kind: 'lvl', icon: '⭐', k: 'Naik level!', t: 'Level ' + st.level, s: '+1 poin skill (tekan K)' + (unlocks.length ? ' • Terbuka: ' + unlocks.join(', ') : '') });
    this.requestSave();
  },

  /* ---------- Misi ---------- */
  questEvent(type, amount) {
    const q = this.st.quests;
    if (!q || !q.list) return;
    for (const it of q.list) {
      if (it.claimed || it.progress >= it.target || it.type !== type) continue;
      it.progress = Math.min(it.target, it.progress + amount);
      if (it.progress >= it.target) {
        this.audio.play('quest');
        this.toast('Misi selesai: "' + it.text + '" — klaim hadiahnya di menu Misi!', 'good');
        this.updateHUD(true);
      }
    }
  },

  claimQuest(it) {
    if (it.claimed || it.progress < it.target) return;
    it.claimed = true;
    this.addCoins(it.coins, true);
    this.gainXP(it.xp);
    this.audio.play('coin');
    this.toast('Hadiah misi: +' + it.coins + ' koin, +' + it.xp + ' XP', 'good');
    this.requestSave();
  },

  /* ---------- Kucing halaman ---------- */
  initCat() {
    this.cat = { a: 6.4, b: 2.6, dir: 'left', state: 'sit', t: 0, wait: 3, path: null, walkT: 0 };
  },

  updateCat(dt) {
    const c = this.cat;
    if (!c) return;
    c.t += dt;
    if (c.state === 'walk') {
      if (!c.path || !c.path.length) {
        c.state = Math.random() < 0.4 ? 'sleep' : 'sit';
        c.t = 0;
        c.wait = 4 + Math.random() * 7;
        return;
      }
      const n = c.path[0];
      const dx = n[0] + 0.5 - c.a;
      const dy = n[1] + 0.5 - c.b;
      const d = Math.hypot(dx, dy);
      const step = 0.9 * dt;
      if (d <= step) {
        c.a = n[0] + 0.5;
        c.b = n[1] + 0.5;
        c.path.shift();
      } else {
        c.a += (dx / d) * step;
        c.b += (dy / d) * step;
      }
      c.walkT += dt;
      c.dir = dx - dy > 0 ? 'right' : 'left';
    } else if (c.t > c.wait) {
      const sc = this.scenes.yard;
      const ta = Math.floor(Math.random() * sc.W);
      const tb = Math.floor(Math.random() * sc.H);
      if (!sc.solid[tb * sc.W + ta]) {
        const path = findPath(sc.W, sc.H, sc.solid, Math.floor(c.a), Math.floor(c.b), [[ta, tb]], false);
        if (path && path.length > 1) {
          c.path = path.slice(1, 6);
          c.state = 'walk';
        }
      }
      c.t = 0;
    }
  },

  petCat() {
    const c = this.cat;
    this.audio.play('meow');
    for (let i = 0; i < 4; i++) this.spawnParticle('heart', isoX(c.a, c.b) + rand(-5, 5), isoY(c.a, c.b, 8));
    c.state = 'sit';
    c.t = 0;
    c.wait = 5;
    if (!this.st.daily.pet) {
      this.st.daily.pet = true;
      this.addEnergy(5);
      this.questEvent('pet', 1);
      this.achEvent('pet');
      this.toast('Si Oren mendengkur bahagia. +5 energi');
    } else {
      this.toast('Meong~ (Si Oren senang dielus lagi)');
    }
  },
});
