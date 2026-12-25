/* ===================================================================
 * 98ze — PIXEL HOSPITAL: menghubungkan konsultasi (src/game/rs) dengan dunia game.
 * Berlaku hanya untuk pasien berskenario (pt.rs). Pasien lain memakai alur lama tanpa perubahan.
 * Semua keadaan tersimpan di objek pasien, jadi simpanan lama tetap terbaca.
 * =================================================================== */
{
	const P = PixelClinicGame.prototype, RS = () => (PCL_BRIDGE && PCL_BRIDGE.rs) || null, asli = {};
	for (const n of ['charDrawable', 'drawObj', 'drawSeated', 'spotOccupant', 'drawBackdrop', 'update', 'updateCamera', 'updateHUD', 'openEMR', 'npcArrive', 'callToPoli', 'objAction', 'handleTap', 'destroy', 'collectDrawables', 'render', 'patientIcon', 'patientHeadPos']) asli[n] = P[n];
	const SEL_DR = [3, 3], SEL_PS = [2, 5], TW = { wastafel: [[1, 0], [1, 1]], lemari: [[1, 1], [1, 2]], ranjang: [[4, 1], [4, 2]], timbang: [[7, 1], [8, 2]] };
	const hadap = (n, a, b) => { const x = a - n.a - (b - n.b), y = (a - n.a + b - n.b) * 0.5; n.dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'; };
	/** Setelan Pixel Hospital: `klasik` = bingkai dan panel sebelum Petualangan, `konsul` = setelan konsultasi. */
	P.setRs = function () { const s = this.settings.rs61 || (this.settings.rs61 = {}); return s; };
	P.rsGaya = function () { return !!RS() && !this.setRs().klasik; };
	P.pasienRs = function () { return this.patients.find((p) => p.rs && !p.gone && p.state !== 'leave') || null; };

	// ---------------------------------------------------------------- pasien datang dan mendaftar
	/** Pasien skenario datang dari pintu lobi, mendaftar di meja depan, lalu duduk menunggu. */
	P.datangRs = function (id, lompat) {
		const R = RS(), sk = R && R.skenario(id); if (!sk) return null; const ada = this.pasienRs(); if (ada) return ada; const c = PCL_CASES.find((x) => x.mp === sk.mp && x.unit === 'poli') || PCL_CASES.find((x) => x.unit === 'poli'); if (!c) return null;
		const ent = SCENE_DEFS.lobby.exits.find((e) => e.to === 'yard').door, pt = this.makePatient(c, 'lobby', ent[0] + 0.5, ent[1] + 0.85); Object.assign(pt, { name: sk.sapa, age: sk.umur, ageText: sk.umur + ' th', sex: sk.sex, child: sk.umur < 12, look: Object.assign({}, sk.look), prop: null, rs: { v: 1, id, ruang: sk.ruang || 'poli', di: '', pose: '', t: 0, enc: null } });
		const st = this.st; st.daily.qno = (st.daily.qno || 0) + 1; pt.q = st.daily.qno; pt.state = 'toSeat'; this.patients.push(pt); if (this.scene.id === 'lobby') this.audio.play('bell'); this.npcGo(pt, 'lobby', [[10, 7], [9, 7], [11, 7]], 'rsDaftar'); if (lompat) this.lompatRs(pt); this.requestSave(true); return pt;
	};
	P.lompatRs = function (pt) { const c = this.freeSpots('lobby', 'L')[0]; if (!c) return; pt.spot = c.spot; pt.spotScene = 'lobby'; pt.dest = null; pt.path = []; asli.npcArrive.call(this, pt, 'seat'); };
	P.npcArrive = function (pt, cb) {
		if (!pt.rs) return asli.npcArrive.apply(this, arguments); const sini = this.scene.id === pt.scene;
		if (cb === 'rsDaftar') { pt.dir = 'up'; pt.rs.di = 'daftar'; pt.rs.t = 0; pt.rs.tunda = 3.4; if (sini) this.staffSay('resepsionis', 'NAMA DAN KELUHANNYA?'); return; }
		if (cb === 'rsKursi') { pt.rs.di = 'kursi'; pt.state = 'inRoom'; pt.a = SEL_PS[0] + 0.5; pt.b = SEL_PS[1] + 0.5; pt.dir = 'right'; pt.t = 0; if (sini) this.audio.play('place'); if (sini && !this.rsK) this.toast(pt.name + ' sudah duduk. Dekati lalu tekan Aksi untuk mulai.'); this.requestSave(); return; }
		if (cb === 'rsRanjang') { pt.rs.di = pt.rs.mau === 'baring' ? 'baring' : 'ranjang'; pt.a = 5.45; pt.b = 1.55; pt.dir = 'down'; return; } if (cb === 'rsTimbang') { pt.rs.di = 'timbang'; pt.a = 8.5; pt.b = 0.7; pt.dir = 'down'; return; }
		return asli.npcArrive.apply(this, arguments);
	};
	P.callToPoli = function (pt, by) {
		if (!pt || !pt.rs) { const x = this.pasienRs(); if (by === 'auto' && x && (x.state === 'inRoom' || x.state === 'toRoom')) return false; return asli.callToPoli.apply(this, arguments); }
		if (pt.state !== 'wait' || by === 'auto') return false; const bed = this.freeSpots('poli', 'P')[0]; if (!bed) { this.toast('Ruang periksa masih dipakai. Selesaikan pasien yang sedang diperiksa.'); return false; }
		this.stepOff(pt); pt.spot = bed.spot; pt.spotScene = 'poli'; pt.state = 'toRoom'; pt.rs.di = ''; this.npcGo(pt, 'poli', [SEL_PS], 'rsKursi'); this.emote(pt, 'excl', 1.3); this.st.daily.called = pt.q; const tv = this.scenes.lobby.objects.find((o) => o.role === 'tvq'); if (tv) tv.data.q = pt.q; this.audio.play('bell'); this.toast('Nomor A-' + String(pt.q).padStart(2, '0') + ' (' + pt.name + ') dipanggil ke Poli Umum.'); return true;
	};

	// ---------------------------------------------------------------- karakter 9.1 dengan gerak tambahan (04c)
	const poseRs = (g, ch, isPlayer) => { const r = isPlayer ? g.rsDr : ch.rs; if (!r) return ''; if (r.pose && r.t < r.lama) return r.pose; return r.diam || ''; }, detak = (g, pose) => Math.floor(g.anim * (pose === 'bicara' || pose === 'bicaraduduk' || pose === 'tulis' ? 6 : 4)) % 2;
	P.charDrawable = function (ch, look, frame, isPlayer) { const pose = isPlayer ? (this.rsK ? poseRs(this, null, true) : '') : ch.rs && !(ch.path && ch.path.length) ? poseRs(this, ch) : ''; ch.gerak = pose; return asli.charDrawable.call(this, ch, look, pose ? detak(this, pose) : frame, isPlayer); };
	/** Duduk di kursi atau ranjang: titik (a, b, z) = tepi dudukan, sama dengan drawSeated. */
	const taruhDuduk = (g, ctx, look, dir, pose, a, b, z) => { const f = pose === 'sit' ? (g.anim % 3.4 > 3.25 ? 5 : g.anim % 1.8 > 1.4 ? 4 : 0) : detak(g, pose), c = getCharSprite(look, dir, f, pose === 'bicara' ? 'bicaraduduk' : pose || 'sit'); ctx.drawImage(c.canvas, Math.round(g.offX + isoX(a, b)) - 9, Math.round(g.offY + isoY(a, b, z)) - 21); };
	P.drawSeated = function (ctx, o, look, frame, pt) { const flu = pt && pt.look && pt.look.sick === 'flu' && Math.sin(this.anim * 0.9 + (pt.id || 1)) > 0.93; if (!flu) return asli.drawSeated.apply(this, arguments); const s = this.seatPoint(o); taruhDuduk(this, ctx, look, 'down', 'tisu', s.a, s.b, s.z); };
	P.spotOccupant = function (sid, key) { const o = asli.spotOccupant.apply(this, arguments); if (o && o.pt && o.pt.rs && o.pt.state === 'inRoom' && o.pt.rs.di !== 'baring') return null; /* satu konsultasi, satu pasien: yang lain tidak tampak di ruang periksa */ if (this.rsK && o && o.pt && !o.pt.rs && (sid === 'poli' || sid === 'igd')) return null; return o; };
	P.collectDrawables = function () {
		const out = asli.collectDrawables.apply(this, arguments), dr = this.rsDr;
		for (const pt of this.patients) if (pt.rs && !pt.gone && pt.scene === this.scene.id && pt.state === 'inRoom' && (pt.dest || pt.rs.di === 'timbang')) out.push(this.charDrawable(pt, pt.look, pt.dest ? this.walkFrame(pt, true) : 0, false)); if (dr && dr.duduk) return out.filter((d) => !d.isPlayer); return out;
	};
	/** Orang yang duduk digambar menempel pada kursi atau ranjangnya supaya urutan tumpuknya selalu benar. */
	P.drawObj = function (ctx, o, s, X, Y) {
		asli.drawObj.apply(this, arguments); const id = this.scene.id; if (id !== 'poli' && id !== 'igd') return; const pt = this.patients.find((p) => p.rs && !p.gone && p.scene === id && p.state === 'inRoom' && !p.dest); if (id === 'igd') { if (pt && o.spot === pt.spot && pt.rs.di === 'ranjang') taruhDuduk(this, ctx, pt.look, 'down', poseRs(this, pt), o.a + 0.45, o.b + 1.5, 13); return; }
		if (pt && o.type === 'chair_guest' && pt.rs.di === 'kursi') { const q = this.seatPoint(o); taruhDuduk(this, ctx, pt.look, 'right', poseRs(this, pt), q.a, q.b, q.z); } if (pt && o.type === 'exam_bed' && o.spot === pt.spot && pt.rs.di === 'ranjang') taruhDuduk(this, ctx, pt.look, 'down', poseRs(this, pt), o.a + 0.42, o.b + 1.45, 13); if (o.type === 'chair_doc' && this.rsDr && this.rsDr.duduk) { const q = this.seatPoint(o); taruhDuduk(this, ctx, this.st.look, 'left', poseRs(this, null, true), q.a, q.b, q.z); }
		if (o.type === 'screen_fold' && this.rsK && this.rsK.e.k.tirai) { const p = new Painter(ctx, this.offX, this.offY, false); for (let i = 0; i < 9; i++) p.box(4.02 + i * 0.03, 0.1 + i * 0.26, 4.1 + i * 0.03, 0.34 + i * 0.26, 6, 44, i % 2 ? '#7fc4bd' : '#93d2ca'); }
	};
	/** Gelembung mengikuti kepala pasien yang sebenarnya (kursi atau ranjang), dan hilang selama konsultasi. */
	P.patientIcon = function (pt) { if (pt.rs && pt.state === 'inRoom') return this.rsK || pt.dest ? null : { i: pt.rs.enc ? 'clip' : 'question' }; return asli.patientIcon.apply(this, arguments); };
	P.patientHeadPos = function (pt) { if (pt.rs && pt.state === 'inRoom' && pt.rs.di) return [isoX(pt.a, pt.b), isoY(pt.a, pt.b) - (pt.rs.di === 'ranjang' ? 40 : pt.rs.di === 'kursi' ? 36 : 30)]; return asli.patientHeadPos.apply(this, arguments); };
	P.drawBackdrop = function (ctx) { if (this.rsGaya() && this.scene.def.indoor && this.latarAsli) return this.latarAsli.call(this, ctx); return asli.drawBackdrop.apply(this, arguments); };

	// ---------------------------------------------------------------- sutradara ruang periksa
	const jalanKe = (g, n, sel, cb) => { const sc = g.scenes.poli, p = findPath(sc.W, sc.H, sc.solid, clamp(Math.floor(n.a), 0, sc.W - 1), clamp(Math.floor(n.b), 0, sc.H - 1), sel, true); n.path = p ? p.slice(1) : []; n.tiba = cb; n.sedang = true; };
	const dr = (g) => g.rsDr || (g.rsDr = { pose: '', t: 0, lama: 0, duduk: false, antre: [] });
	P.poseDr = function (pose, lama) { const d = dr(this); d.pose = pose; d.t = 0; d.lama = lama; }; const poseP = (pt, pose, lama) => { pt.rs.pose = pose; pt.rs.t = 0; pt.rs.lama = lama; };
	/** Dokter duduk kembali di kursinya. */
	const dudukDr = (g) => { const d = dr(g), p = g.player; if (d.duduk) return; jalanKe(g, p, [SEL_DR, [3, 2], [4, 3]], () => { d.duduk = true; p.a = SEL_DR[0] + 0.5; p.b = SEL_DR[1] + 0.5; p.dir = 'left'; }); };
	const bangunDr = (g) => { const d = dr(g), p = g.player; if (d.duduk) { d.duduk = false; p.a = 4.5; p.b = 3.5; } };
	const pasienKe = (g, pt, mau) => { const r = pt.rs; if (r.mau === mau && (pt.sedang || r.di === mau)) return; r.mau = mau; if (r.di === 'kursi') { pt.a = 1.5; pt.b = 5.5; } else if (r.di === 'ranjang' || r.di === 'baring') { pt.a = 5.5; pt.b = 2.5; } else if (r.di === 'timbang') { pt.a = 7.5; pt.b = 1.5; } r.di = 'jalan'; pt.dest = { scene: 'poli', goals: null, cb: null }; jalanKe(g, pt, mau === 'kursi' ? [SEL_PS] : mau === 'timbang' ? TW.timbang : [[5, 2]], () => { pt.dest = null; g.npcArrive(pt, mau === 'kursi' ? 'rsKursi' : mau === 'timbang' ? 'rsTimbang' : 'rsRanjang'); }); };
	const langkah = (g, n, dt, v) => { if (!n.sedang) return false; const d = g.npcStep(n, dt, v); n.moving = !d; if (d) { n.sedang = false; n.moving = false; const f = n.tiba; n.tiba = null; if (f) f(); } return true; };
	P.rsTick = function (dt) {
		const K = this.rsK, pt = this.pasienRs(), d = dr(this), p = this.player; if (!K || !pt) return; d.t += dt; pt.rs.t = (pt.rs.t || 0) + dt; pt.t += dt; p.idleT = (p.idleT || 0) + dt; p.blinkT = (p.blinkT || 2) - dt; if (p.blinkT < -0.14) p.blinkT = rand(2, 5); if (d.igd) { if (d.t >= d.lama && d.antre.length) { const q = d.antre.shift(); this.poseDr(q.pose, q.lama); } return; } const jp = langkah(this, p, dt, 3.1); langkah(this, pt, dt, 2.5);
		if (!jp && d.antre.length && d.t >= d.lama) { const q = d.antre.shift(); bangunDr(this); jalanKe(this, p, q.sel, () => { hadap(p, q.lihat[0], q.lihat[1]); this.poseDr(q.pose, q.lama); if (q.bunyi) this.audio.play(q.bunyi); }); return; }
		if (!jp && !d.antre.length && d.t >= d.lama && !p.sedang) { const mau = d.mau || 'meja'; if (mau === 'meja') { if (!d.duduk) dudukDr(this); } else if (d.duduk || Math.hypot(p.a - 4.5, p.b - 2.5) > 0.9) { bangunDr(this); jalanKe(this, p, TW.ranjang, () => hadap(p, 5.5, 1.5)); } else { hadap(p, 5.5, 1.5); d.diam = 'periksa'; } } if (mauMeja(d)) d.diam = '';
	};
	const mauMeja = (d) => (d.mau || 'meja') === 'meja';
	/** Terjemahkan kejadian konsultasi menjadi gerak di ruangan. */
	P.duniaRs = function (e) {
		const pt = this.pasienRs(), d = dr(this); if (!pt) return; if (d.igd && (e.j === 'tab' || e.j === 'stasiun' || e.j === 'posisi')) return; const bicara = { dokter: () => this.poseDr(d.duduk ? '' : 'bicara', 0.9), pasien: () => poseP(pt, pt.rs.di === 'kursi' ? 'sit' : 'sit', 0.4) };
		if (e.j === 'tab') { const px = e.id === 'periksa'; d.mau = px ? 'ranjang' : 'meja'; if (px) pasienKe(this, pt, 'ranjang'); else pasienKe(this, pt, 'kursi'); if (e.id === 'soap' || e.id === 'rencana') this.poseDr('tulis', 6); }
		else if (e.j === 'tangan') d.antre.push(e.id === 'air' ? { sel: TW.wastafel, lihat: [0.5, 0.5], pose: 'cuci', lama: 1.8, bunyi: 'water' } : { sel: TW.ranjang, lihat: [5.5, 1.5], pose: 'cuci', lama: 1 });
		else if (e.j === 'stasiun') { if (e.id === 'antropo') pasienKe(this, pt, 'timbang'); else if (this.rsK && this.rsK.tab === 'periksa') pasienKe(this, pt, e.id === 'perut' ? 'baring' : 'ranjang'); } else if (e.j === 'posisi') { if (e.id === 'telentang') pasienKe(this, pt, 'baring'); else if (e.id === 'duduk' && pt.rs.di === 'baring') pasienKe(this, pt, 'ranjang'); }
		else if (e.j === 'gejala') { const q = { batuk: ['batuk', 1.2], bersin: ['bersin', 1.8], ingus: ['tisu', 1.5], lemas: ['lemas', 1.8], nyeriperut: ['perut', 1.8], nyeridada: ['dada', 1.8], sesak: ['tripod', 2.4] }[e.id]; if (q) poseP(pt, q[0], q[1]); if (e.id === 'batuk' || e.id === 'bersin') this.emote(pt, e.id === 'batuk' ? 'sweat' : 'excl', 0.9); }
		else if (e.j === 'bicara') { (bicara[e.id] || (() => {}))(); if (e.id === 'pasien') this.spawnParticle && 0; } else if (e.j === 'soap') this.poseDr('tulis', 3); else if (e.j === 'aksi' && !d.duduk) this.poseDr('periksa', 1);
	};

	// ---------------------------------------------------------------- membuka dan menutup konsultasi
	P.openEMR = function (pt) { if (pt && pt.rs && RS()) return this.bukaRs(pt); return asli.openEMR.apply(this, arguments); };
	P.bukaRs = function (pt, tab) {
		const R = RS(); if (!R || this.rsK) return; if (this.panel) this.closePanel(true); const igd = pt.rs.ruang === 'igd'; if (this.scene.id !== (igd ? 'igd' : 'poli')) this.switchScene(igd ? 'igd' : 'poli', igd ? [2.5, 2.5, 'left'] : [3.5, 3.5, 'left']); const p = this.player, d = (this.rsDr = { pose: '', t: 9, lama: 0, duduk: false, antre: [], mau: 'meja', igd }); if (p.seat) this.standUp(); p.path = null; p.onArrive = null; pt.dest = null; pt.path = []; pt.sedang = false; pt.state = 'inRoom'; if (igd) { d.diam = 'periksa'; p.a = 3.3; p.b = 1.75; p.dir = 'left'; pt.scene = pt.spotScene = 'igd'; pt.spot = 'I0'; pt.rs.mau = pt.rs.di = 'ranjang'; pt.a = 1.5; pt.b = 1.6; pt.dir = 'down'; } else { d.duduk = true; p.a = 3.5; p.b = 3.5; p.dir = 'left'; pt.scene = pt.spotScene = 'poli'; pt.rs.mau = 'kursi'; pt.rs.di = 'kursi'; pt.a = 2.5; pt.b = 5.5; pt.dir = 'right'; } pt.emr.opened = true; this.keys = Object.create(null); this.root.classList.add('rs-buka'); this.cam.init = false; const S = this.setRs();
		try { this.rsK = R.buka({ host: this.root, id: pt.rs.id, simpanan: pt.rs.enc, setelan: S.konsul, tab, simpan: (s) => { pt.rs.enc = s; this.requestSave(); }, simpanSetelan: (s) => { S.konsul = s; this.requestSave(); }, dunia: (e) => this.duniaRs(e), redam: (y) => { try { const m = this.audio.musicBus; if (m) m.gain.setTargetAtTime(y ? 0.0001 : 1, this.audio.ctx.currentTime, 0.08); } catch (x) { /* audio belum siap */ } }, tutup: (selesai, e) => this.tutupRs(pt, selesai, e) }); } catch (x) { /* galat apa pun tidak boleh meninggalkan layar kosong */ console.error('[Pixel Hospital]', x); this.rsK = null; for (const el of this.root.querySelectorAll('.rs-host')) el.remove(); this.toast('Konsultasi gagal dibuka. Kemajuan terakhir tetap tersimpan.', 'bad'); } if (!this.rsK) { this.tutupRs(pt, false, null); return; } if (tab && tab !== 'bicara') this.duniaRs({ j: 'tab', id: tab });
	};
	P.tutupRs = function (pt, selesai, e) {
		this.rsK = null; this.root.classList.remove('rs-buka'); const p = this.player, d = this.rsDr; const igd = !!(d && d.igd); if (d && d.duduk) { p.a = 4.5; p.b = 3.5; } this.rsDr = null; p.path = null; p.sedang = false; p.moving = false; this.cam.init = false; pt.sedang = false; pt.dest = null; pt.path = []; pt.rs.pose = '';
		if (!selesai || !e) { if (!igd && pt.rs.di !== 'kursi') { pt.rs.di = 'kursi'; pt.a = 2.5; pt.b = 5.5; } pt.state = 'inRoom'; this.requestSave(true); this.toast('Konsultasi disimpan. Lanjutkan kapan saja dengan mendekati ' + pt.name + '.'); return; }
		// kasus draf: hanya dicatat di riwayat Pixel Hospital, tidak menambah statistik, XP, atau nilai resmi
		const R = RS().nilai(e), H = this.st.rs || (this.st.rs = { v: 1, riwayat: [] }); H.riwayat = [{ id: pt.rs.id, hari: this.st.day, nilai: R.total, mode: R.mode, draf: true }].concat(H.riwayat).slice(0, 60); pt.result = { score: R.total }; pt.emr.dispo = 'pulang'; pt.look = Object.assign({}, pt.look, { mood: R.total >= 65 ? 'happy' : '' }); pt.spot = null; pt.spotScene = null; pt.a = 1.5; pt.b = 5.5; pt.rs.di = ''; pt.rs.enc = null; pt.rs.selesai = true; this.leave(pt, 'pulang'); this.toast(pt.name + ' pulang. Nilai latihan ' + R.total + '.'); this.requestSave(true);
	};
	const PANEL = { id: 'rs', tick: null };
	/** Saat konsultasi terbuka, waktu dan pasien lain berhenti; hanya ruangan ini yang bergerak. */
	P.update = function (dt) {
		for (const pt of this.patients) if (pt.rs && pt.rs.di === 'daftar' && !this.panel) { pt.rs.tunda -= dt; if (pt.rs.tunda <= 0) { pt.rs.di = ''; const c = this.freeSpots('lobby', 'L')[0]; if (c) { pt.spot = c.spot; pt.spotScene = 'lobby'; this.npcGo(pt, 'lobby', [[c.a, c.b]], 'seat'); } else pt.rs.tunda = 2; } }
		if (this.rsMenu && !this.panel) { PANEL.tick = null; this.panel = PANEL; try { asli.update.call(this, dt); } finally { if (this.panel === PANEL) this.panel = null; } return; } if (!this.rsK) return asli.update.apply(this, arguments); const p = this.panel; if (!p) { PANEL.tick = (x) => this.rsTick(x); this.panel = PANEL; } try { asli.update.call(this, dt); } finally { if (this.panel === PANEL) this.panel = p; }
	};
	P.updateCamera = function (dt) {
		asli.updateCamera.apply(this, arguments); if (!this.rsK || (this.scene.id !== 'poli' && this.scene.id !== 'igd')) { this.camRs = null; return; } const el = this.rsK.el, r = this.root.getBoundingClientRect(), S = this.S || 3, k = r.width ? (this.vw * S) / r.width : 1, a = this.rsK.tab === 'bicara', isi = el.querySelector('.rs-isi'), q = isi && isi.getBoundingClientRect(), px = this.rsK.tab === 'periksa'; let x = isoX(3, 4), y = isoY(3, 4) - 20; if (px) { x = isoX(5, 2.2); y = isoY(5, 2.2) - 20; } if (this.scene.id === 'igd') { x = isoX(2, 2.4); y = isoY(2, 2.4) - 24; } let cy = this.vh / 2; if (a && q && q.top > r.top + 90) cy = ((q.top - r.top - 20) * k) / S / 2 + (26 * k) / S; this.viewCY = cy; const f = Math.min(1, dt * 7); if (!this.camRs) this.camRs = { x, y }; this.camRs.x += (x - this.camRs.x) * f; this.camRs.y += (y - this.camRs.y) * f; this.cam.x = this.camRs.x; this.cam.y = this.camRs.y;
	};
	/** Dunia yang tertutup panel tidak digambar ulang tiap bingkai, supaya waktu itu dipakai panggung pemeriksaan dan baterai hemat. */
	P.render = function () { const K = this.rsK; if (K) { const tiap = K.e.k.selesai ? 90 : K.tab === 'bicara' ? 1 : this.root.clientWidth < 761 ? 30 : 3; this._rsN = (this._rsN || 0) + 1; if (this._rsN % tiap) return; } return asli.render.apply(this, arguments); };
	/** Tampilan Petualangan: latar, HUD, dan panel satu gaya; karakternya tetap karakter 9.1. Dimatikan lewat Pengaturan → Tampilan game → Lama. */
	P.kulitRs = function () { const d = this.rsGaya(); if (this._kulitRs === d) return; this._kulitRs = d; if (d) RS().bingkai(this.root); for (const k of ['rs-tema', 'rs-hud', 'rs-hud-a']) this.root.classList.toggle(k, d); if (this.temaRs) this.temaRs(d); };
	P.updateHUD = function () { this.kulitRs(); if (this.rsK) return; return asli.updateHUD.apply(this, arguments); };
	const menu = P.openMenu; P.openMenu = function () { menu.apply(this, arguments); if (!RS() || !this.panel) return; const g = this.root.querySelector('.pcl-menugrid'); if (g) g.prepend(this.btn('Pixel Hospital', 'pcl-btn-ok', () => { this.closePanel(true); this.menuRs(); }, 'cross')); };
	/** Ketuk benda di ruangan saat konsultasi: dokter menghampirinya, lalu bagian yang sesuai terbuka. */
	const BENDA = { brankar: (K) => K.dariDunia('periksa', 'umum'), monitor_cart: (K) => K.dariDunia('periksa', 'monitor'), nebulizer: (K) => K.dariDunia('periksa', 'paru'), sink: (K) => K.dariDunia('tangan'), exam_bed: (K) => K.dariDunia('periksa', 'umum'), chair_guest: (K) => K.dariDunia('bicara'), desk_doctor: (K) => K.dariDunia('soap'), cabinet_med: (K) => K.dariDunia('periksa'), screen_fold: (K) => K.dariDunia('tirai'), scale_height: (K) => K.dariDunia('periksa', 'antropo'), tensimeter: (K) => K.dariDunia('periksa', 'tensi'), lamp_exam: (K) => K.dariDunia('periksa', 'mulut') };
	const LABEL = { sink: 'Cuci tangan', exam_bed: 'Periksa di ranjang', chair_guest: 'Bicara dengan pasien', desk_doctor: 'Rekam medis simulasi', cabinet_med: 'Lemari instrumen', screen_fold: 'Tirai privasi', scale_height: 'Timbang dan ukur', tensimeter: 'Ukur tekanan darah', lamp_exam: 'Periksa tenggorok' };
	P.handleTap = function (e) { if (!this.rsK) return asli.handleTap.apply(this, arguments); const w = this.toWorld(e); for (let i = this.drawList.length - 1; i >= 0; i--) { const d = this.drawList[i]; if (w.x < d.wx0 || w.x >= d.wx1 || w.y < d.wy0 || w.y >= d.wy1) continue; if (d.obj && BENDA[d.obj.type] && (!d.sprite || spriteHit(d.sprite, w.x - d.wx0, w.y - d.wy0))) { BENDA[d.obj.type](this.rsK); return; } if (d.ch && d.ch.rs) { this.rsK.dariDunia('bicara'); return; } } };
	P.labelBendaRs = (t) => LABEL[t] || '';
	P.objAction = function (o) {
		const pt = this.scene.id === 'poli' || this.scene.id === 'igd' ? this.patients.find((x) => x.rs && !x.gone && x.state === 'inRoom' && x.scene === this.scene.id) : null; if (pt && (['chair_guest', 'desk_doctor', 'chair_doc'].includes(o.type) || (o.spot && o.spot === pt.spot))) return { label: pt.rs.enc ? 'Lanjutkan konsultasi' : 'Mulai konsultasi', fn: () => this.bukaRs(pt) }; const w = this.scene.id === 'poli' && o.type === 'desk_doctor' ? this.patients.find((x) => x.rs && x.state === 'wait') : null; if (w) return { label: 'Panggil ' + w.name, fn: () => this.callToPoli(w) }; return asli.objAction.apply(this, arguments);
	};
	P.destroy = function () { const K = this.rsK; if (K) { try { K.tutup(false); } catch (x) { console.error('[Pixel Hospital]', x); } } this.rsK = null; return asli.destroy.apply(this, arguments); };
	/** Buka menu Pixel Hospital (pilih kasus, arah tampilan, Skills Lab). */
	P.menuRs = function (halaman) { const R = RS(); if (!R || this.rsK || this.rsMenu) return; if (this.title) this.startFromTitle(); if (this.panel) this.closePanel(true); const S = this.setRs(), x = this.pasienRs(); this.root.classList.add('rs-buka'); const tutup = () => { this.rsMenu = null; this.root.classList.remove('rs-buka'); }; this.rsMenu = R.menu({ host: this.root, setelan: S.konsul, lanjut: x && x.rs.enc ? x.rs.id : undefined, halaman, simpanSetelan: (s) => { S.konsul = s; this.requestSave(); }, tutup, mulai: (id, langsung) => { tutup(); const y = this.pasienRs(); if (y && y.rs.id !== id) y.gone = true; this.patients = this.patients.filter((p) => !p.gone); this.mulaiRs(id, langsung); } }); };
	/** Mulai langsung dari menu: pasien datang; `langsung` melewati registrasi dan antrean. */
	P.mulaiRs = function (id, langsung, tab) {
		if (this.title) this.startFromTitle(); if (this.panel) this.closePanel(true); let pt = this.pasienRs(); if (!pt) pt = this.datangRs(id, !!langsung); if (!pt) { this.toast('Kasus ini belum bisa dibuka.', 'bad'); return null; }
		if (langsung) { pt.spot = 'P0'; pt.spotScene = pt.scene = 'poli'; pt.dest = null; pt.path = []; this.npcArrive(pt, 'rsKursi'); this.bukaRs(pt, tab); } else if (this.scene.id !== 'lobby') this.switchScene('lobby', [6.5, 7.5, 'up']); return pt;
	};
}
