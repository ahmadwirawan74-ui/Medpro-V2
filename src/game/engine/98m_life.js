// Karier, pengelolaan gedung tambahan, preferensi & pemulihan.
{
	const U = pc6,
		P = PixelClinicGame.prototype;
	U.profile = function (g, b, s, R, a) {
		const grid = U.el(b, 'p6-grid'),
			left = U.card(grid, 'Kartu identitas', 'Karakter simulasi', 'p6-focus'),
			right = U.card(grid, 'Ruang ganti');
		const L = g.st.look;
		U.stage61(g, left, 'pose', null, a.dir || 0);
		U.btn(
			left,
			'Putar karakter',
			() => {
				a.dir = ((a.dir || 0) + 1) % 4;
				R();
			},
			'glass',
			'rotate-cw',
		);
		let name = U.el(left, 'p6-big', s.name);
		U.head(left, U.role(g.st.level) + '  /  ' + (s.dept || 'Poli umum'));
		U.field(left, 'Nama pada lencana', s.name, (v) => {
			s.name = v.trim().slice(0, 24) || 'Dokter';
			name.textContent = s.name;
		}).maxLength = 24;
		U.select(
			left,
			'Departemen',
			['Poli umum', 'IGD', 'ICU', 'Bedah', 'Anak', 'Obstetri', 'Interna'].map((k) => [k, k]),
			s.dept,
			(k) => {
				s.dept = k;
				L.outfit = k === 'Poli umum' ? 'coat' : 'scrub';
				L.top = ['#349590', '#3a6ec0', '#415481', '#278384', '#996bcb', '#cc5f8e', '#3867a0'][
					['Poli umum', 'IGD', 'ICU', 'Bedah', 'Anak', 'Obstetri', 'Interna'].indexOf(k)
				];
				R();
			},
		);
		U.choose(
			right,
			[
				['L', 'Laki-laki'],
				['P', 'Perempuan'],
			],
			s.gender,
			(k) => {
				s.gender = k;
				L.hairStyle = k === 'L' ? 'pendek' : 'panjang';
				R();
			},
		);
		U.select(
			right,
			'Gaya rambut atau hijab',
			HAIR_STYLES.map((x) => [x.id, x.name]),
			L.hairStyle,
			(k) => {
				L.hairStyle = k;
				R();
			},
		);
		U.select(
			right,
			'Wajah',
			BEARD_STYLES.map((x) => [x.id, x.name]),
			L.beard || '',
			(k) => {
				L.beard = k;
				R();
			},
		);
		const sw = (txt, arr, t, key) => {
			U.head(right, txt);
			let row = U.row(right);
			arr.forEach((v, i) => {
				let x = U.btn(
					row,
					t[key] === v ? '✓' : '',
					() => {
						t[key] = v;
						if (key === 'top') L.outfit = 'scrub';
						R();
					},
					'p6-swatch',
				);
				x.style.background = v;
				x.style.color = '#fff';
				x.style.textShadow = '0 0 3px #000';
				x.title = txt + ' ' + (i + 1);
				x.setAttribute('aria-label', x.title);
			});
		};
		sw('Warna kulit', SKIN_TONES, L, 'skin');
		sw('Rambut / hijab', HAIR_COLORS, L, 'hair');
		sw('Seragam scrub', ['#358b9e', '#da718d', '#3864bc', '#854996', '#2d9d72', '#36475b'], L, 'top');
		sw('Pin identitas', ['#f14975', '#3583ff', '#07b596', '#dc9332'], s, 'badge');
		let row = U.row(right);
		for (let [id, label] of [
			['mask', 'Masker'],
			['glasses', 'Kacamata'],
		])
			U.btn(
				row,
				label,
				() => {
					L[id] = !L[id];
					R();
				},
				L[id] ? 'active' : '',
			);
		U.btn(
			row,
			'Jas & stetoskop',
			() => {
				L.outfit = 'coat';
				R();
			},
			L.outfit === 'coat' ? 'active' : '',
		);
		U.btn(right, 'Lemari & aksesori koleksi', () => g.openWardrobe(), '', 'shirt');
	};
	U.career = function (g, b, s) {
		let grid = U.el(b, 'p6-columns'),
			left = U.card(grid, 'Jalur karier', 'Level dan jabatan bersifat fiktif dalam permainan.'),
			right = U.el(grid, 'p6-stack');
		const n = g.st.level,
			roles = U.roles;
		roles.forEach(([lv, label], i) => {
			const next = roles[i + 1]?.[0] || 101,
				open = n >= lv;
			let el = U.el(left, 'p6-step ' + (open ? 'passed' : ''));
			U.icon(el, !open ? 'lock' : n >= next ? 'check-circle' : 'star');
			U.el(el, 'p6-h', label);
			U.text(el, 'Lv ' + lv + '–' + (next - 1));
			let dest = ['clinic', 'proc', 'exam', 'codeteam', 'xray', 'outbreak', 'quiz', 'staff', 'replay', 'money'][i];
			if (open) U.btn(el, U.page[dest][0], () => g.screen61(dest), '', 'arrow-up-right');
		});
		const card = U.card(right, s.name, U.role(n), 'p6-focus');
		U.char(card, g.st.look);
		U.el(card, 'p6-big', 'Level ' + n);
		U.meter(card, (100 * g.st.xp) / xpToNext(n));
		U.text(card, n < 100 ? g.st.xp + ' / ' + xpToNext(n) + ' XP' : 'Level tertinggi');
		U.btn(card, 'Ubah karakter', () => g.screen61('profile'), 'mint', 'user-round');
		U.tile(right, 'Evaluasi', s.log.length + ' sesi terbaru', 'bookshelf_big', () => g.screen61('replay'), 'lilac');
		U.tile(right, 'Pohon skill', g.st.skillPts + ' poin tersedia', 'trophy_gold', () => g.openSkills(), 'wheat');
		U.tile(right, 'Simpanan', 'Slot & vault', 'desk_pc', () => g.screen61('save'), 'minty');
	};
	const team = [
		['Perawat', 'perawat', 'Panggil pasien'],
		['Analis', 'analis', 'Proses sampel'],
		['Apoteker', 'apoteker', 'Layani farmasi'],
		['Radiografer', 'radiografer', 'Proses pencitraan'],
		['Bidan', 'bidan', 'Pendampingan pasien'],
		['Dokter jaga', 'dokter', 'Audit berkas'],
	];
	U.duty = (g, m) =>
		m.shift > 0 &&
		m.shift ===
			(g.st.time % 1440 < 840 && g.st.time % 1440 >= 360
				? 1
				: g.st.time % 1440 < 1320 && g.st.time % 1440 >= 840
					? 2
					: 3) &&
		m.fatigue < 90;
	const work = P.staffWork;
	P.staffWork = function () {
		const s = U.start(this),
			f = this.st.fac,
			keep = f.staff;
		f.staff = { ...keep };
		for (const m of s.team) if (m.task && U.duty(this, m) && m.key in keep) f.staff[m.key] = true;
		try {
			work.call(this);
		} finally {
			f.staff = keep;
		}
	};
	U.staff = function (g, b, s, R) {
		const top = U.row(b);
		U.btn(top, 'Kas & stok', () => g.screen61('money'), 'active', 'wallet');
		U.text(top, 'Satu sif per hari. Tim gedung ini melengkapi staf permanen klinik.');
		const grid = U.el(b, 'p6-grid three');
		team.forEach(([name, key, duty], i) => {
			const m = s.team.find((x) => x.key === key),
				v = U.card(grid, name, duty, m && U.duty(g, m) ? 'minty' : '');
			U.char(v, {
				...g.st.look,
				outfit: ['nurse', 'coat', 'scrubv', 'scrub', 'scrubp', 'coat'][i],
				hairStyle: HAIR_STYLES[(i + 1) % 9].id,
				hair: HAIR_COLORS[i],
			});
			if (!m) {
				U.btn(
					v,
					'Rekrut · 20 koin',
					() => {
						if (U.record(g, 'Rekrut ' + name, -20)) {
							s.team.push({ key, shift: 1, skill: 1, fatigue: 0, task: true, jobs: 0 });
							R();
						}
					},
					'active',
				);
				return;
			}
			U.text(v, 'Kompetensi ' + m.skill + ' / 5 · ' + m.jobs + ' tugas · gaji ' + (3 + m.skill) + ' / hari');
			U.meter(v, m.fatigue);
			U.text(v, 'Lelah ' + m.fatigue + '% · ' + (U.duty(g, m) ? 'Sedang jaga' : 'Di luar sif atau istirahat'));
			U.select(
				v,
				'Jadwal',
				[
					[0, 'Libur'],
					[1, 'Pagi 06–14'],
					[2, 'Sore 14–22'],
					[3, 'Malam 22–06'],
				],
				m.shift,
				(k) => {
					m.shift = +k;
					R();
				},
			);
			U.btn(
				v,
				m.task ? 'Delegasi aktif' : 'Delegasikan tugas',
				() => {
					m.task = !m.task;
					R();
				},
				m.task ? 'active' : '',
			);
			U.btn(v, 'Latih · 12 koin', () => {
				if (m.skill < 5 && U.record(g, 'Pelatihan ' + name, -12)) {
					m.skill++;
					R();
				}
			}).disabled = m.skill >= 5;
			if (m.task && U.duty(g, m))
				U.btn(v, 'Tugas tambahan · ' + (3 + m.skill) + ' koin', () => {
					m.fatigue = Math.min(100, m.fatigue + 24 - m.skill);
					m.jobs++;
					U.record(g, duty, 3 + m.skill);
					R();
				});
		});
	};
	U.settle = function (g, s) {
		const cost = s.team.reduce((n, m) => n + (m.shift ? 3 + m.skill : 0), 0) + 2 * s.floors.length;
		const total = cost + (s.debt || 0),
			pay = Math.min(g.st.coins, total);
		if (pay) U.record(g, 'Gaji dan utilitas', -pay);
		s.debt = total - pay;
		for (const m of s.team) {
			m.fatigue = clamp(m.fatigue + (m.shift && m.task ? 13 - m.skill : -40), 0, 100);
			if (m.task && m.shift && m.fatigue < 90) m.jobs++;
		}
		s.ops.wear = Math.min(100, (s.ops.wear || 0) + 4 * s.floors.length);
		for (const q of s.claims)
			if (q.ready && q.day < g.st.day && !q.paid) {
				q.paid = true;
				U.record(g, 'Klaim simulasi · ' + q.code, 12);
			}
		s.stock = s.stock.filter((x) => x.until >= g.st.day && x.n);
	};
	U.money = function (g, b, s, R, a) {
		const grid = U.el(b, 'p6-columns'),
			l = U.el(grid, 'p6-stack'),
			r = U.el(grid, 'p6-stack');
		const f = U.card(l, 'Kas gedung', 'Transaksi perluasan dan layanan simulasi · 30 hari terakhir', 'p6-focus');
		const recent = s.ledger.filter((x) => x.day > g.st.day - 30);
		U.el(f, 'p6-big', g.st.coins + ' koin');
		U.text(
			f,
			'Masuk +' +
				recent.reduce((a, r) => a + Math.max(r.n, 0), 0) +
				'   /   Keluar ' +
				recent.reduce((a, r) => a + Math.min(r.n, 0), 0) +
				'   /   Tunggakan ' +
				(s.debt || 0),
		);
		const pending = s.claims.filter((x) => !x.paid);
		const cl = U.card(
			l,
			'Administrasi BPJS · simulasi',
			'Aturan dan nilai klaim hanya untuk permainan. Berkas berasal dari kasus yang diselesaikan tanpa kesalahan kritis.',
		);
		if (!pending.length) U.text(cl, 'Belum ada berkas menunggu verifikasi.');
		for (const p of pending.slice(0, 10)) {
			let line = U.el(cl, 'p6-between');
			U.text(line, p.name + ' · ' + p.code);
			U.btn(line, p.ready ? 'Menunggu hari berikutnya' : 'Verifikasi berkas', () => {
				p.ready = true;
				R();
			}).disabled = !!p.ready;
		}
		const log = U.card(l, 'Buku kas');
		recent.slice(0, 15).forEach((x) => {
			let v = U.el(log, 'p6-between');
			U.text(v, 'H' + x.day + ' · ' + x.action);
			U.el(v, '', (x.n > 0 ? '+' : '') + x.n);
		});
		let box = U.card(r, 'Stok simulasi', 'Paket berisi 5 unit dan kedaluwarsa setelah 7 hari permainan.');
		a.drug ??= Object.keys(MED_DRUGS)[0];
		U.select(
			box,
			'Pilih obat',
			Object.keys(MED_DRUGS)
				.map((id) => [id, medDrugName(id)])
				.sort((a, b) => a[1].localeCompare(b[1])),
			a.drug,
			(k) => (a.drug = k),
		);
		U.btn(
			box,
			'Beli paket · 8',
			() => {
				if (U.record(g, 'Stok ' + medDrugName(a.drug), -8)) {
					s.stock.push({ id: a.drug, n: 5, until: g.st.day + 7 });
					R();
				}
			},
			'active',
			'plus',
		);
		s.stock
			.filter((x) => x.n)
			.forEach((x) => U.text(box, medDrugName(x.id) + ' × ' + x.n + ' · sampai hari ' + x.until));
		const t = U.card(
			r,
			'Pemeliharaan',
			'Keausan ' + (s.ops.wear || 0) + '% · utilitas ' + 2 * s.floors.length + ' koin/hari',
		);
		U.meter(t, s.ops.wear || 0);
		U.btn(t, 'Servis · 10', () => {
			if (U.record(g, 'Perawatan alat', -10)) {
				s.ops.wear = 0;
				R();
			}
		}).disabled = !s.ops.wear;
		U.btn(r, 'Kelola staf', () => g.screen61('staff'), '', 'users');
	};
	U.settings = function (g, b, s, R) {
		const grid = U.el(b, 'p6-grid'),
			prefs = g.settings;
		const v = U.card(grid, 'Performa', 'Sesuaikan batas gambar per detik dan resolusi kanvas dengan perangkat.');
		function change(k, n) {
			prefs[k] = n;
			g.apply61();
			R();
		}
		U.choose(v, ['Low', 'Medium', 'High', 'Ultra'], prefs.gfx61 ?? 2, (k) => change('gfx61', k));
		U.text(v, (prefs.eco61 ? 20 : [24, 30, 48, 60][prefs.gfx61 ?? 2]) + ' FPS maksimum');
		for (const [k, n] of [
			['eco61', 'Hemat baterai'],
			['calm', 'Kurangi gerakan'],
			['left61', 'Joystick kanan'],
			['mute61', 'Senyapkan audio'],
		]) {
			let on = k === 'mute61' ? prefs.muted : prefs[k];
			U.btn(
				v,
				n + ' · ' + (on ? 'aktif' : 'nonaktif'),
				() => {
					if (k === 'mute61') {
						g.toggleMute();
						R();
					} else change(k, !on);
				},
				on ? 'active' : '',
			);
		}
		U.head(v, 'Kecepatan jam dunia');
		U.choose(
			v,
			[
				[0.5, '½×'],
				[1, '1×'],
				[2, '2×'],
				[4, '4×'],
			],
			prefs.speed61 || 1,
			(k) => change('speed61', k),
		);
		U.head(v, 'Kontrol sentuh');
		U.choose(
			v,
			[
				['auto', 'Otomatis'],
				['on', 'Joystick'],
				['off', 'Ketuk saja'],
			],
			prefs.touch,
			(k) => change('touch', k),
		);
		const w = U.card(
			grid,
			'Lingkungan',
			'Cuaca memengaruhi waktu perjalanan. Saat banjir, wilayah pesisir memerlukan kendaraan tim.',
		);
		U.choose(w, ['Otomatis', 'Cerah', 'Hujan', 'Badai', 'Kabut asap', 'Banjir', 'Pemadaman', 'Malam'], s.sky, (k) => {
			s.sky = k;
			R();
		});
		U.btn(w, 'Pengaturan game lainnya', () => g.openSettings(), '', 'sliders-horizontal');
		U.btn(w, 'Mulai game baru', () => g.askNewGame());
		U.btn(w, 'Buka tutorial', () => g.openIntro(), '', 'book-open');
		U.btn(w, 'Progres dan simpanan', () => g.screen61('save'), 'active', 'save');
	};
	const wx = P.wxState;
	P.wxState = function () {
		let w = wx.call(this);
		const sky = this.st.six?.sky;
		if (!sky) return w;
		return {
			...w,
			rain: sky === 2 ? 0.55 : sky === 3 ? 0.9 : sky === 5 ? 0.66 : 0,
			storm: sky === 3,
			wet: [2, 3, 5].includes(sky) ? 1 : 0,
			fog: sky === 4 ? 0.9 : 0,
			kind: ['', 'cerah', 'hujan', 'badai', 'kabut', 'hujan', 'cerah', 'cerah'][sky],
			cloud: sky === 1 ? 0 : 0.65,
		};
	};
	U.save = function (g, b, s, R, a) {
		const banner = U.card(
			b,
			'Progres otomatis',
			s.book.length + ' sesi aktif atau dijeda. Hingga lima sesi terakhir dapat dilanjutkan dari menu Pasien.',
			'minty',
		);
		U.text(
			banner,
			'Slot menyimpan salinan terpisah dari progres otomatis. Untuk pindah perangkat, tulis slot ke folder Pixel Clinic di vault, tunggu sinkronisasi vault, lalu baca slot pada perangkat tujuan.',
		);
		if (a.note) U.el(banner, 'p6-h', a.note);
		const grid = U.el(b, 'p6-grid three');
		function valid(v) {
			const st = v?.save;
			const s = st?.six;
			if (
				!s ||
				!['book', 'log', 'deck', 'appointments', 'floors', 'team', 'ledger', 'claims', 'stock'].every((k) =>
					Array.isArray(s[k]),
				) ||
				!s.ops ||
				!s.visits ||
				!s.marks ||
				!U.regions[s.loc] ||
				!st.look ||
				!st.fac ||
				!st.house
			)
				return false;
			if (
				s.log.some((x) => !x || !PCL_CASE_BY_ID[x.caseId] || !Array.isArray(x.secs) || !Array.isArray(x.trail)) ||
				s.deck.some((x) => !x || !PCL_CASE_BY_ID[x.caseId]) ||
				s.book.some((x) => !x?.emr || !x?.e61)
			)
				return false;
			return !!(
				st?.v === 2 &&
				v.id === 'MedPro61' &&
				Number.isInteger(st.day) &&
				Number.isInteger(st.level) &&
				SCENE_DEFS[st.player?.scene] &&
				Array.isArray(st.six?.floors) &&
				st.six.floors.length <= 9 &&
				st.six.floors.every((f) => Number.isInteger(f.kind) && f.kind >= 0 && f.kind < 9 && U.valid61(f)) &&
				Array.isArray(st.six.book) &&
				st.six.book.every((p) => PCL_CASE_BY_ID[p.caseId]) &&
				!/"(?:__proto__|constructor|prototype)"\s*:/.test(JSON.stringify(v))
			);
		}
		for (let i = 0; i < 3; i++) {
			const x = g.slots61[i],
				v = U.card(
					grid,
					'Slot 0' + (i + 1),
					x
						? 'Hari ' + x.save.day + ' · Lv ' + x.save.level + ' · ' + new Date(x.ts).toLocaleString('id-ID')
						: 'Kosong',
				);
			const action = (name, fn, style = '', prompt = false) => {
				const id = name + i;
				U.btn(
					v,
					a.ask === id ? 'Konfirmasi · ' + name : name,
					async (btn) => {
						if (prompt && a.ask !== id) {
							a.ask = id;
							R();
							return;
						}
						a.ask = null;
						btn.disabled = true;
						try {
							a.note = (await fn()) || 'Tersimpan';
							if (!g.running) return;
							g.requestSave(true);
						} catch (e) {
							a.note = 'Gagal · ' + (e.message || 'Periksa folder vault');
						}
						R();
					},
					style,
				);
			};
			action(
				'Simpan lokal',
				() => {
					g.slots61[i] = { save: g.serialize(), settings: U.copy(g.settings), id: 'MedPro61', ts: Date.now() };
					g._saveNow = true;
					g.doSave();
				},
				'active',
				!!x,
			);
			if (x) {
				action(
					'Pulihkan ke game',
					() => {
						if (!valid(x) || !g.opts.onRestore) throw Error('Format slot belum dapat dipulihkan');
						g.opts.onRestore({ save: U.copy(x.save), settings: U.copy(x.settings), slots61: U.copy(g.slots61) });
					},
					'',
					true,
				);
				action('Tulis ke vault', () => PCL_BRIDGE.vault61(i + 1, x), '', true);
			}
			action(
				'Baca dari vault',
				async () => {
					let c = await PCL_BRIDGE.vault61(i + 1);
					if (!g.running) return;
					if (!valid(c)) throw Error('Slot kosong atau tidak cocok');
					g.slots61[i] = c;
					return 'Salinan dimuat ke slot ' + (i + 1);
				},
				'',
				!!x,
			);
			if (a.ask?.endsWith('' + i))
				U.btn(v, 'Batal', () => {
					a.ask = null;
					R();
				});
		}
		U.text(
			b,
			'Pemulihan mengganti progres otomatis. Simpan kondisi sekarang ke slot lain sebelum memulihkan. Membaca atau menulis ke slot yang berisi data akan mengganti isi slot itu.',
		);
		U.btn(b, 'Mulai permainan baru', () => g.askNewGame(), '', 'rotate-ccw');
	};
}
