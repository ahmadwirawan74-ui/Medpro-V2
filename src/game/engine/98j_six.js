// MedPro 6.5.0. Semua sesi fiktif dipisahkan dari data pasien dan resep di vault.
const pc6 = {
	copy: (x) => JSON.parse(JSON.stringify(x)),
	el(parent, cls, txt, tag = 'div') {
		const v = h(tag, cls, txt);
		parent.append(v);
		return v;
	},
	icon(parent, name) {
		const i = this.el(parent, 'p6-icon', null, 'span');
		pcIcon(i, name);
		return i;
	},
	btn(parent, label, fn, cls = '', icon = '') {
		const v = this.el(parent, 'p6-btn ' + cls, null, 'button');
		v.type = 'button';
		if (icon) this.icon(v, icon);
		if (label) v.append(h('span', '', label));
		v.onclick = (e) => {
			e.stopPropagation();
			fn(v, e);
		};
		return v;
	},
	img(parent, id, cls = '') {
		if (!ITEMS[id]) return;
		const cv = itemPreviewCanvas(id, 96, 84);
		cv.className = 'p6-object ' + cls;
		parent.append(cv);
		return cv;
	},
	char(parent, look, dir = 'down') {
		const cv = charPreviewCanvas(look, dir, 'p6-sprite');
		parent.append(cv);
		return cv;
	},
	text(parent, txt) {
		return this.el(parent, 'p6-note', txt);
	},
	head(parent, txt) {
		return this.el(parent, 'p6-label', txt);
	},
	row(parent) {
		return this.el(parent, 'p6-row');
	},
	card(parent, title = '', desc = '', style = '') {
		let v = this.el(parent, 'p6-card ' + style);
		if (title) this.el(v, 'p6-h', title);
		if (desc) this.text(v, desc);
		return v;
	},
	meter(parent, val) {
		const m = this.el(parent, 'p6-meter');
		this.el(m, '').style.width = clamp(val, 0, 100) + '%';
		return m;
	},
	choose(parent, arr, cur, fn) {
		let r = this.row(parent);
		arr.forEach((v, i) => {
			let [k, n] = Array.isArray(v) ? v : [i, v];
			this.btn(r, n, () => fn(k), k === cur ? 'active' : '');
		});
		return r;
	},
	field(parent, label, val, fn, type = 'text') {
		let l = this.el(parent, 'p6-field', label, 'label'),
			v = this.el(l, '', null, 'input');
		v.type = type;
		v.maxLength = 220;
		v.value = val ?? '';
		v.oninput = () => fn(v.value);
		return v;
	},
	select(parent, label, list, cur, fn) {
		const s = this.el(this.el(parent, 'p6-field', label, 'label'), '', null, 'select');
		list.forEach(([id, name]) => (this.el(s, '', name, 'option').value = id));
		if (cur != null) s.value = cur;
		s.onchange = () => fn(s.value);
		return s;
	},
	time(n) {
		return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0');
	},
	roles: [
		[1, 'Mahasiswa kedokteran'],
		[6, 'Koas'],
		[16, 'Dokter internship'],
		[26, 'Dokter umum'],
		[41, 'Dokter umum senior'],
		[56, 'Residen'],
		[71, 'Dokter spesialis'],
		[86, 'Konsultan'],
		[96, 'Direktur rumah sakit'],
	],
	role(n) {
		return this.roles.filter((r) => n >= r[0]).at(-1)[1];
	},
	page: {
		city: ['Kota Sentosa', 'map'],
		clinic: ['Pasien', 'stethoscope'],
		build: ['Rumah sakit', 'hospital'],
		learn: ['Akademi', 'graduation-cap'],
		career: ['Karier', 'award'],
		profile: ['Karakter', 'user-round'],
		outbreak: ['Surveilans', 'radar'],
		staff: ['Tim jaga', 'users'],
		money: ['Keuangan', 'wallet'],
		settings: ['Pengaturan', 'settings-2'],
		records: ['Riwayat', 'history'],
		exam: ['OSCE', 'timer'],
		proc: ['Prosedur', 'scissors'],
		xray: ['Radiologi', 'scan-line'],
		replay: ['Evaluasi', 'chart-no-axes-combined'],
		codeteam: ['Code Blue', 'siren'],
		quiz: ['UKNPDPD', 'clipboard-list'],
		trip: ['Misi wilayah', 'route'],
		save: ['Progres', 'save'],
	},
	tile(parent, title, desc, item, fn, color = '') {
		const v = this.btn(parent, '', fn, 'p6-tile ' + color);
		let t = this.el(v, '');
		this.el(t, 'p6-h', title);
		this.text(t, desc);
		this.img(v, item);
		return v;
	},
	start(g) {
		return (g.st.six ??= {
			name: 'Dokter',
			loc: 5,
			ride: 0,
			sky: 0,
			visits: {},
			log: [],
			deck: [],
			book: [],
			appointments: [],
			floors: [],
			team: [],
			ledger: [],
			claims: [],
			stock: [],
			ops: {},
			marks: {},
			xp: 0,
		});
	},
	uid() {
		return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
	},
	tap(g, fn) {
		return () => {
			fn();
			g.requestSave(true);
		};
	},
	record(g, action, n = 0) {
		const s = pc6.start(g);
		if (n < 0 && g.st.coins < -n) {
			g.toast('Koin belum cukup. Selesaikan misi dulu.', 'bad');
			return false;
		}
		if (n > 0) g.addCoins(n, false);
		if (n < 0) g.st.coins += n;
		s.ledger.unshift({ day: g.st.day, action, n });
		s.ledger = s.ledger.slice(0, 200);
		g.requestSave(true);
		return true;
	},
	reward(g, key, n, msg) {
		const s = pc6.start(g);
		if (s.marks[key]) return false;
		s.marks[key] = 1;
		g.gainXP(n);
		g.toast(msg + '  +' + n + ' XP', 'good');
		g.requestSave(true);
		return true;
	},
	warn(g, msg) {
		g.toast(msg, 'bad');
	},
	med(g, k, id) {
		if (g._full) g.toggleFull(false);
		mpOpen(k, id);
	},
};
{
	const P = PixelClinicGame.prototype,
		U = pc6;
	P.snapshot61 = function () {
		const s = U.start(this),
			a = this.focus61;
		if (a && a.emr && !a.finishing && !a.result && a.state === 'inRoom') {
			a.uuid61 ??= U.uid();
			s.book = [a, ...s.book.filter((x) => x.uuid61 !== a.uuid61)].slice(0, 5);
		}
		// Referensi ini disalin oleh serialize sebelum diserahkan ke penyimpanan.
		s.live = { pid: this.pid, pats: this.patients.filter((p) => !p.gone), jobs: this.jobs, carry: this.carry };
	};
	P.boot61 = function () {
		const s = U.start(this),
			v = s.live;
		this.slots61 = this.opts.data?.slots61 || [];
		if (v && Array.isArray(v.pats)) {
			this.patients = v.pats.filter((p) => p && PCL_CASE_BY_ID[p.caseId] && p.emr && this.scenes[p.scene]);
			this.pid = Math.max(v.pid || 0, ...this.patients.map((p) => p.id));
			this.jobs = (v.jobs || []).filter((j) => this.patients.some((p) => p.id === j.pid));
			this.carry = v.carry || null;
			for (let pt of this.patients)
				if (pt.state === 'inRoom' && pt.uuid61) s.book = s.book.map((a) => (a.uuid61 === pt.uuid61 ? pt : a));
		}
		this.root.classList.add('p6');
		this.apply61();
		const fab = U.btn(this.root, 'Sentosa', () => this.wheel61(), 'p6-fab', 'layout-grid');
		fab.title = 'Pusat Sentosa · Y';
		this.miniMap61 = U.el(fab, 'p6-minimap', null, 'canvas');
		this.miniMap61.width = this.miniMap61.height = 60;
		this.on(this.root.ownerDocument, 'visibilitychange', () => {
			if (this.panel?.id === 'emr') this.panel.at61 = 0;
			if (this.root.ownerDocument.hidden) {
				this._saveNow = true;
				this.doSave();
			}
		});
		this.on(this.root, 'input', () => {
			if (this.panel?.id === 'emr' || this.panel?.screen61) this.requestSave();
		});
		this.on(
			this.root,
			'click',
			() => {
				if (this.panel?.id === 'emr') this.requestSave(true);
			},
			true,
		);
	};
	P.apply61 = function () {
		this.root.classList.toggle('p6-left', !!this.settings.left61);
		this.root.classList.toggle('p6-low', !!this.settings.eco61 || this.settings.gfx61 === 0);
		this.applyTouchSetting();
		this.resize(true);
	};
	const oldClose = P.closePanel;
	P.closePanel = function (silent) {
		if (this.panel?.id === 'emr') {
			this.snapshot61();
			this.requestSave(true);
		}
		if (this.panel?.screen61) {
			this.root.classList.remove('p6-open');
			this.paint61 = null;
		}
		if (this.panel?.id === 'emr') this.focus61 = null;
		oldClose.call(this, silent);
	};
	const oldKey = P.onKey;
	P.onKey = function (e, down) {
		if (this.panel?.screen61 || (this.panel?.id === 'emr' && this.panel.tool61)) {
			if (
				down &&
				e.code === 'KeyF' &&
				!e.repeat &&
				!e.altKey &&
				!e.metaKey &&
				!e.ctrlKey &&
				!e.target?.closest?.('input,textarea,select')
			) {
				e.preventDefault();
				this.toggleFull();
				return;
			}
			if (down && e.key === 'Escape') {
				e.preventDefault();
				e.stopPropagation();
				if (this.panel.tool61) {
					this.panel.tool61 = null;
					this.panel.refresh();
				} else this.closePanel();
			}
			if (!down) this.clearKeys();
			return;
		}
		if (
			down &&
			!e.ctrlKey &&
			!e.altKey &&
			!e.metaKey &&
			e.code === 'KeyY' &&
			!this.panel &&
			!this.title &&
			!this.decor &&
			!this.mini &&
			!e.repeat
		) {
			e.preventDefault();
			this.wheel61();
			return;
		}
		return oldKey.call(this, e, down);
	};
	P.wheel61 = function () {
		if (this.busy || this.decor || this.sleeping || this.fadeDir) return;
		if (this.panel?.id === 'p6-wheel') {
			this.closePanel();
			return;
		}
		this.openPanel(
			'p6-wheel',
			'Sentosa',
			null,
			(b) => {
				const actions = [
					['city', 'Kota'],
					['clinic', 'Pasien'],
					['codeteam', 'Darurat'],
					['learn', 'Akademi'],
					['career', 'Karier'],
					['build', 'Bangun'],
				];
				actions.forEach(([key, txt], i) => {
					const v = U.btn(b, txt, () => this.screen61(key), 'p6-petal', U.page[key][1]);
					v.style.setProperty('--x', Math.sin((i * Math.PI) / 3) * 33 + '%');
					v.style.setProperty('--y', -Math.cos((i * Math.PI) / 3) * 33 + '%');
				});
				U.btn(b, 'Tutup', () => this.closePanel(), 'p6-petal active', 'x');
			},
			{ cls: 'p6-wheel' },
		);
	};
	/** Persiapan simpanan sebelum bermain; dipakai layar judul baru dan masuk langsung cara 9.1. */
	P.siapkan61 = function () {
		const first = !this.st.six;
		U.start(this);
		const state = this.x51();
		if (!state.togaGift) {
			state.togaGift = true;
			this.st.house.inv.toga_pot = (this.st.house.inv.toga_pot || 0) + 1;
		}
		if (first) {
			this.focus61 = this.drillPt = null;
			for (let i = 0; i < 9; i++) this.rebuildScene('ward61_' + i);
		}
		if (this.settings.autoFull && !this._full && (this.touchDetected || this.root.classList.contains('pcl-narrow')))
			this.toggleFull(true);
	};
	P.showTitle = function () {
		this.siapkan61();
		this.startFromTitle();
        if(!this.st.started){this.st.started=true;this.switchScene('duty64',[5.5,4,'down']);}
        this.updateContextBar();this.cam.init=false;this.showSceneLabel();
	};
	P.play61 = function () {
		this.audio.unlock();
		this.closePanel(true);
		this.showSceneLabel();
		this.cam.init = false;
		if (!this.st.started) {
			this.st.started = true;
			this.openIntro();
		}
		this.requestSave(true);
	};
	P.screen61 = function (id = 'city', state = {}) {
		if (this.title) this.startFromTitle();
		let s = U.start(this),
			g = this;
		const opts = {
			cls: 'p6-screen',
			onClose: () => {
				this.requestSave(true);
			},
		};
		const page = this.openPanel(
			'p6-' + id,
			U.page[id][0],
			null,
			(b, p) => {
				p.screen61 = id;
				this.root.classList.add('p6-open');
				this.paint61 = null;
				const nav = (k) => this.screen61(k),
					refresh = () => {
						if (g.panel !== p) return;
						g.requestSave();
						p.refresh();
					};
				let head = U.el(b, 'p6-top'),
					logo = U.btn(head, '', () => nav('city'), 'p6-brand');
				U.icon(logo, 'gamepad-2');
				U.el(logo, '', 'Pixel Clinic');
				U.el(logo, 'p6-ver', '6.5.0');
				const tabs = U.el(head, 'p6-tabs'),
					active =
						{
							outbreak: 'city',
							trip: 'city',
							proc: 'learn',
							exam: 'learn',
							quiz: 'learn',
							replay: 'learn',
							xray: 'learn',
							money: 'build',
							staff: 'build',
							profile: 'career',
							records: 'clinic',
							codeteam: 'clinic',
						}[id] || id;
				for (let k of ['city', 'journey', 'phone', 'clinic', 'build', 'learn', 'career'])
					U.btn(tabs, U.page[k][0], () => nav(k), active === k ? 'active' : '', U.page[k][1]);
				const tools = U.el(head, 'p6-tools');
				const ava = U.btn(tools, '', () => nav('profile'), 'p6-ava');
				U.char(ava, this.st.look);
				ava.title = 'Edit karakter';
				ava.setAttribute('aria-label', ava.title);
				for (let [k, title, icon] of [
					['save', 'Simpan & pulihkan', 'save'],
					['settings', 'Pengaturan', 'settings-2'],
					['exit', 'Kembali ke permainan', 'x'],
				]) {
					let v = U.btn(tools, '', () => (k === 'exit' ? this.play61() : nav(k)), 'p6-round', icon);
					v.title = title;
					v.setAttribute('aria-label', title);
				}
				const body = U.el(b, 'p6-main pcl-scroll');
				let line = U.el(body, 'p6-between'),
					title = U.el(line, '');
				U.head(
					title,
					id === 'city' ? 'MEDPRO   /   SIMULASI DOKTER' : 'SENTOSA   /   ' + U.page[active][0].toUpperCase(),
				);
				U.el(
					title,
					'p6-title',
					{
						journey: 'Buku jaga', city: 'Jelajah Sentosa',
						clinic: 'Pelayanan pasien',
						build: 'Desain rumah sakit',
						learn: 'Akademi klinis',
						career: 'Perjalanan karier',
						quiz: 'Latihan UKNPDPD',
						exam: 'Stasiun OSCE',
						save: 'Simpan & pulihkan',
						xray: 'Studio radiologi',
						proc: 'Studio prosedur',
						records: 'Pasien & kontrol',
						staff: 'Tim dan penugasan',
						replay: 'Evaluasi belajar',
					}[id] || U.page[id][0],
				);
				const stats = U.el(line, 'p6-stats');
				for (let [ic, tx] of [
					['sun', 'Hari ' + g.st.day],
					['coins', g.st.coins.toLocaleString('id-ID')],
					['sparkles', 'Lv ' + g.st.level],
				]) {
					let v = U.el(stats, 'p6-stat', tx);
					U.icon(v, ic);
				}
				const parts = U.el(body, 'p6-content');
				let init = U[id];
				init(g, parts, s, refresh, state, p);
				const tick = p.action61;
				p.tick = (dt) => {
					tick?.(dt);
					if (g.panel === p && g.paint61 && (!p.last61 || g.anim - p.last61 > (g.settings.eco61 ? 0.15 : 0.055))) {
						p.last61 = g.anim;
						g.paint61(g.settings.calm ? 0 : g.anim);
					}
				};
				g.paint61?.(g.settings.calm ? 0 : g.anim);
			},
			opts,
		);
		return page;
	};
	const oldMenu = P.openMenu;
	P.openMenu = function () {
		oldMenu.call(this);
		const b = this.panel?.body;
		if (b) {
			const r = U.row(b);
			b.prepend(r);
			U.btn(r, 'Sentosa 6.5', () => this.screen61(), 'active', 'map');
			U.btn(r, 'Progres', () => this.screen61('save'), '', 'save');
		}
	};
	const oldUpdate = P.updateHUD;
	P.updateHUD = function (force) {
		oldUpdate.call(this, force);
		const cv = this.miniMap61;
		if (!cv || this.panel || !this.scene) return;
		const ctx = cv.getContext('2d'),
			sc = this.scene;
		ctx.fillStyle = '#17374e';
		ctx.fillRect(0, 0, 60, 60);
		sc.objects.forEach((o) => {
			ctx.fillStyle = o.role ? '#ffc55c' : '#407787';
			ctx.fillRect(
				5 + (o.a * 50) / sc.W,
				5 + (o.b * 50) / sc.H,
				Math.max(2, (o.w * 50) / sc.W),
				Math.max(2, (o.d * 50) / sc.H),
			);
		});
		ctx.fillStyle = '#6dfdc1';
		ctx.fillRect(2 + (this.player.a * 50) / sc.W, 2 + (this.player.b * 50) / sc.H, 6, 6);
	};
	const next = P.newDay;
	P.newDay = function (o) {
		const s = U.start(this);
		this.snapshot61();
		this.focus61 = null;
		next.call(this, o);
		U.settle(this, s);
		this.requestSave(true);
	};
	const oldUpdate61 = P.update;
	P.update = function (dt) {
		oldUpdate61.call(this, dt);
		if (this.panel?.id === 'emr') {
			this.timer61 = (this.timer61 || 0) + dt;
			if (this.timer61 >= 6) {
				this.timer61 = 0;
				this.requestSave(true);
			}
		}
	};
}
