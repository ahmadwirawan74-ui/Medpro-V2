// Hub pasien, mode ujian, evaluasi setiap pertemuan dan dek khusus Pixel Clinic.
{
	const P = PixelClinicGame.prototype,
		U = pc6;
	const area = [['', 'Semua sistem'], ...Object.entries(MED_SYS), ['child', 'Anak'], ['bedah', 'Bedah'], ['igd', 'IGD']];
	const filterCases = (k) =>
		PCL_CASES.filter(
			(c) =>
				!k ||
				caseSys(c) === k ||
				(k === 'child' && c.pt?.age?.[1] < 18) ||
				(k === 'bedah' && /fraktur|hernia|luka|apendisi|trauma|vulnus/i.test(c.name)) ||
				(k === 'igd' && c.unit === 'igd'),
		);
	const oldDrill = P.drillCase;
	P.drillCase = function (id, config = {}) {
		let ok = oldDrill.call(this, id);
		if (!ok) return false;
		const pt = this.drillPt,
			d = U.enc(pt);
		if (config.exam) {
			d.exam = true;
			d.left = config.exam;
			d.running = true;
			pt.emr.hint = false;
		}
		if (config.team) {
			d.team = config.team;
			d.running = true;
		}
		if (config.visit) {
			const x = config.visit;
			pt.name = x.name;
			pt.look = x.look;
			pt.sex = x.sex;
			pt.age = x.age;
			pt.ageText = x.ageText;
			pt.child = x.child;
			pt.fid = x.fid;
			d.prior = x.uuid;
			d.follow = x.follow;
			delete pt._kx;
			d.trail.push({ t: 0, what: 'Kontrol · ' + x.follow });
		}
		this.panel.refresh();
		this.requestSave(true);
		return true;
	};
	P.resume61 = function (pt) {
		const live = this.patients.find((q) => q.uuid61 === pt.uuid61 && q.state === 'inRoom');
		if (live) {
			live.emr._stamping = false;
			this.openEMR(live);
			return;
		}
		const keep = U.copy(pt);
		keep.emr._stamping = false;
		keep.drill = true;
		keep.state = 'inRoom';
		keep.finishing = false;
		this.run61(keep, this.caseOf(keep));
	};
	const done = P.openDebrief;
	P.openDebrief = function (pt, c, res) {
		const d = U.enc(pt),
			s = U.start(this),
			e = pt.emr;
		if (!d.completed) {
			d.completed = true;
			s.book = s.book.filter((x) => x.uuid61 !== pt.uuid61);
			pt.fid ??= pt.uuid61;
			const flags = [
				res.harm ? 'Tindakan atau obat yang ditandai dalam skenario' : '',
				d.timeout ? 'Waktu habis' : '',
				!res.triOk ? 'Triase perlu ditinjau' : '',
				d.team && !d.report ? 'Serah terima belum lengkap' : '',
			].filter(Boolean);
			let checks = [
				['Perkenalan', d.notes[0]],
				['Empati', d.notes[1]],
				['Izin', d.notes[2]],
				['Pertanyaan', Object.keys(e.hx).length],
				['Pemeriksaan', Object.keys(e.pf).length],
				['Diagnosis', res.dxOk],
				['Disposisi', res.dpOk],
				['Serah terima', d.report],
			];
			if (d.team) d.team.forEach((n, i) => checks.push([n, d.notes['team' + i]]));
			const x = {
				uuid: pt.uuid61,
				fid: pt.fid,
				look: pt.look,
				sex: pt.sex,
				age: pt.age,
				ageText: pt.ageText,
				child: pt.child,
				caseId: c.id,
				name: pt.name,
				day: this.st.day,
				score: res.score,
				secs: res.secs,
				trail: d.trail,
				links: d.links,
				rx: e.rx,
				dispo: e.dispo,
				flags,
				checks,
				team: d.team,
				exam: d.exam,
				notes: d.notes,
				follow: d.follow,
				allergy: this.kx(pt, c)?.qa.obat_alergi?.[0] || c.hx.alergi?.[0] || 'Belum tercatat',
			};
			if (d.exam || d.team) {
				x.osce = Math.round(res.score * 0.8 + (checks.filter((q) => q[1]).length * 20) / checks.length);
				if (flags.length) x.osce = Math.min(59, x.osce);
			}
			s.log.unshift(x);
			U.finished62(this,pt,c,res);
			s.log = s.log.slice(0, 60);
			s.appointments = s.appointments.filter((ap) => s.log.some((y) => y.fid === ap.fid));
			if (!flags.length && res.dxOk && res.dpOk && !pt.drill) {
				s.claims.unshift({ name: pt.name, code: 'SIM-' + pt.id, day: this.st.day });
				s.claims = s.claims.slice(0, 60);
			}
			if (d.signed)
				for (let id of e.rx) {
					let z = s.stock.find((n) => n.id === id && n.n > 0 && n.until >= this.st.day);
					if (z) z.n--;
				}
			if (res.coins) {
				s.ledger.unshift({ day: this.st.day, action: 'Pelayanan · ' + pt.name, n: res.coins });
				s.ledger = s.ledger.slice(0, 200);
			}
			for (const q of res.secs.filter((z) => z.pts < z.w * 0.8)) {
				const id = c.id + '-' + q.name;
				const obj = s.deck.find((y) => y.id === id) || { id, caseId: c.id };
				obj.q = q.name + ' · ' + c.cc + '\nApa yang perlu ditinjau pada kasus ini?';
				obj.a =
					(q.name === 'Diagnosis' ? c.dx[0] + '\n' : '') + q.lines.filter((l) => !/^Pilihanmu/.test(l)).join('\n');
				if (!obj.a.trim()) obj.a = c.name;
				if (!s.deck.includes(obj)) s.deck.push(obj);
			}
			s.deck = s.deck.slice(-350);
			this.requestSave(true);
		}
		return done.apply(this, arguments);
	};
	P.feedback61 = function (b, pt, c, res) {
		const x = U.start(this).log.find((x) => x.uuid === pt.uuid61);
		if (!x) return;
		let row = U.row(b);
		if (x.osce != null) U.el(row, 'p6-count', 'Stasiun ' + x.osce + '/100');
		U.btn(
			row,
			'Kronologi & evaluasi',
			() => this.screen61('replay', { uuid: x.uuid }),
			'active',
			'chart-no-axes-combined',
		);
		U.btn(row, 'Kontrol pasien', () => this.screen61('records', { uuid: x.uuid }), '', 'calendar');
		if (x.flags.length) U.text(b, x.flags.join(' · '));
	};
	U.clinic = function (g, b, s, R, a) {
		let grid = U.el(b, 'p6-grid three');
		U.tile(grid, 'Kasus baru', PCL_CASES.length + ' skenario', 'exam_bed', () => g.drillCase(U.pick().id), 'minty');
		U.tile(grid, 'Code Blue', 'IGD dan tim respons', 'brankar', () => g.screen61('codeteam'), 'coral');
		U.tile(
			grid,
			'Kontrol pasien',
			s.appointments.length + ' terjadwal',
			'desk_doctor',
			() => g.screen61('records'),
			'lilac',
		);
		let group = U.el(b, 'p6-columns'),
			q = U.el(group, 'p6-stack'),
			right = U.el(group, 'p6-stack');
		if (s.book.length) {
			let v = U.card(q, 'Lanjutkan konsultasi');
			s.book.forEach((x) => {
				const row = U.el(v, 'p6-profile');
				U.char(row, x.look);
				const box = U.el(row, '');
				U.el(box, 'p6-h', x.name);
				U.text(box, (EMR_STEPS[x.emr.tab]?.t || 'Kunjungan') + ' · ' + x.emr.mins + ' menit');
				U.btn(row, 'Lanjutkan', () => g.resume61(x), 'active', 'play');
			});
		}
		let library = U.card(q, 'Latihan langsung', 'Gunakan data fiktif. Progres pemeriksaan tersimpan otomatis.');
		let list = U.el(library, 'p6-list');
		function find() {
			list.textContent = '';
			let results = filterCases(a.system).filter((c) =>
				(c.name + ' ' + c.cc + ' ' + c.icd).toLowerCase().includes((a.search || '').toLowerCase()),
			);
			U.text(list, results.length + ' kasus sesuai filter');
			results
				.slice(0, 15)
				.forEach((c) => U.btn(list, c.name + ' · ' + caseLevel(c), () => g.drillCase(c.id), 'wide', 'stethoscope'));
		}
		let filter = U.row(library);
		library.insertBefore(filter, list);
		U.select(filter, 'Bidang', area, a.system, (k) => {
			a.system = k;
			find();
		});
		U.field(filter, 'Cari keluhan atau diagnosis', a.search, (x) => {
			a.search = x;
			find();
		});
		find();
		const log = U.card(
			right,
			'Klinik utama',
			'Pasien yang memasuki ruangan dapat langsung diperiksa di sini.',
			'p6-focus',
		);
		const active = g.patients.filter((pt) => pt.state === 'inRoom');
		for (let pt of active) U.btn(log, pt.name, () => g.openEMR(pt), 'glass');
		U.btn(log, 'Buka antrean klinik', () => g.openTasks(), 'mint', 'list-ordered');
		U.tile(right, 'Radiologi', 'Viewer & penanda', 'ct_scanner', () => g.screen61('xray'), 'wheat');
		U.tile(right, 'Prosedur', 'Tindakan dan instrumen', 'lamp_exam', () => g.screen61('proc'), 'lilac');
		U.btn(right, 'Buka Buku Kasus', () => g.openLogbook(), '', 'book-open');
	};
	U.records = function (g, b, s, R, a) {
		if (!s.log.length) {
			let intro = U.card(
				b,
				'Belum ada kunjungan selesai',
				'Selesaikan satu kasus sebelum menjadwalkan kontrol pasien.',
			);
			U.btn(intro, 'Cari pasien', () => g.screen61('clinic'), 'active');
			return;
		}
		let x = s.log.find((y) => y.uuid === a.uuid) || s.log[0];
		const group = U.el(b, 'p6-columns'),
			left = U.el(group, 'p6-stack'),
			r = U.el(group, 'p6-stack');
		U.select(
			left,
			'Riwayat pasien',
			s.log.map((y) => [y.uuid, y.name + ' · Hari ' + y.day + ' · ' + PCL_CASE_BY_ID[y.caseId]?.name]),
			x.uuid,
			(id) => {
				a.uuid = id;
				R();
			},
		);
		let profile = U.card(left, x.name, ageText(x) + ' · ' + x.sex, 'p6-focus');
		U.char(profile, x.look);
		U.text(profile, 'Alergi · ' + x.allergy);
		for (let y of s.log.filter((y) => y.fid === x.fid)) {
			let m = U.card(left, 'Hari ' + y.day + ' · ' + PCL_CASE_BY_ID[y.caseId]?.name, y.follow || 'Kunjungan awal');
			U.text(m, 'Resep · ' + (y.rx.map(medDrugName).join(', ') || '—') + '   /   Disposisi · ' + (y.dispo || '—'));
			U.btn(m, 'Buka kronologi', () => g.screen61('replay', { uuid: y.uuid }), '', 'history');
		}
		const c = U.card(
			r,
			'Kontrol terjadwal',
			'Jadwal ini mengikuti hari dalam permainan. Sesi kontrol mengulang skenario awal dengan riwayat yang tersimpan.',
		);
		const apt = s.appointments.find((p) => p.fid === x.fid);
		if (!apt) {
			U.choose(
				c,
				[
					[1, 'Besok'],
					[7, '7 hari'],
					[14, '14 hari'],
				],
				null,
				(k) => {
					s.appointments.push({ fid: x.fid, day: g.st.day + k, caseId: x.caseId });
					R();
				},
			);
		} else {
			U.text(c, 'Hari ' + apt.day + (apt.day <= g.st.day ? ' · Jatuh tempo' : ' · Terjadwal'));
			U.select(
				c,
				'Laporan kepatuhan',
				[
					['Rutin', 'Rutin'],
					['Terlewat', 'Beberapa kali terlewat'],
					['Belum diketahui', 'Belum diketahui'],
				],
				apt.report || 'Belum diketahui',
				(k) => {
					apt.report = k;
					R();
				},
			);
			U.btn(
				c,
				apt.day <= g.st.day ? 'Mulai kontrol' : 'Latih kontrol lebih awal',
				() => {
					let follow =
						'Kunjungan lanjutan · kepatuhan ' +
						(apt.report || 'belum diketahui') +
						' · nilai sebelumnya ' +
						x.score +
						'/100';
					s.appointments = s.appointments.filter((k) => k !== apt);
					g.drillCase(x.caseId, { visit: { ...x, follow } });
				},
				'active',
			);
		}
		U.head(r, 'Agenda kontrol');
		for (let due of s.appointments) {
			const rec = s.log.find((y) => y.fid === due.fid);
			if (rec)
				U.btn(r, rec.name + ' · Hari ' + due.day, () => {
					a.uuid = rec.uuid;
					R();
				});
		}
	};
	U.learn = function (g, b, s, R, a) {
		const grid = U.el(b, 'p6-grid three');
		const tiles = [
			['exam', 'OSCE', 'Pasien simulasi & checklist', 'exam_bed', 'minty'],
			['quiz', 'UKNPDPD', 'Latihan soal per stase', 'bookshelf_big', 'lilac'],
			['proc', 'Prosedur', 'Demonstrasi dan ujian', 'sink', 'wheat'],
			['replay', 'Rapor & FSRS', s.deck.length + ' kartu kesalahan', 'desk_pc', 'lilac'],
			['xray', 'Radiologi', 'Baca citra & anotasi', 'ct_scanner', 'minty'],
			['codeteam', 'Code Blue', 'Triase dan serah terima', 'crash_cart', 'coral'],
		];
		for (const [k, n, d, img, col] of tiles) U.tile(grid, n, d, img, () => g.screen61(k), col);
		let rec = U.card(b, 'Rencana belajar', 'Pilih tantangan atau buka kembali materi MedPro.', 'p6-focus'),
			r = U.row(rec);
		const weak = s.log.slice().sort((x, y) => x.score - y.score)[0];
		U.btn(
			r,
			weak ? 'Ulangi · ' + PCL_CASE_BY_ID[weak.caseId]?.name : 'Coba pasien acak',
			() => g.drillCase(weak?.caseId || U.pick().id),
			'mint',
			'play',
		);
		U.btn(r, 'Semua mini-game', () => g.openTraining(), 'glass', 'gamepad-2');
		U.btn(r, 'Atlas 3D', () => U.med(g, 'page', 'medanat'), 'glass', 'box');
		U.btn(r, 'Studio Flashcard', () => U.med(g, 'page', 'mflash'), 'glass', 'layers');
	};
	U.exam = function (g, b, s, R, a) {
		let grid = U.el(b, 'p6-grid'),
			l = U.card(
				grid,
				'Instruksi peserta',
				'Lakukan wawancara, minta izin, pilih pemeriksaan, tentukan diagnosis dan rencana penanganan pada pasien simulasi. Akhiri dengan serah terima SBAR. Gunakan tombol komunikasi di Anamnesis.',
				'p6-focus',
			);
		U.img(l, 'exam_bed', 'p6-building');
		U.text(
			l,
			'Waktu hanya berjalan saat stasiun aktif. Jawaban yang sudah dicatat dinilai saat waktu habis. Penilaian ini khusus latihan.',
		);
		const r = U.card(grid, 'Atur stasiun');
		a.n ??= 300;
		U.select(r, 'Stase / sistem', area, a.system, (k) => {
			a.system = k;
			R();
		});
		U.choose(
			r,
			[
				[180, '3 menit'],
				[300, '5 menit'],
				[600, '10 menit'],
			],
			a.n,
			(k) => {
				a.n = k;
				R();
			},
		);
		let pool = filterCases(a.system);
		U.text(
			r,
			pool.length +
				' skenario tersedia. Petunjuk dimatikan. Nilai stasiun terdiri dari 80% skor kasus dan 20% checklist. Kesalahan kritis membatasi skor menjadi 59.',
		);
		U.btn(r, 'Mulai OSCE', () => g.drillCase(U.pick('', pool).id, { exam: a.n }), 'active', 'timer').disabled =
			!pool.length;
		U.btn(r, 'Lihat rapor', () => g.screen61('replay'), '', 'award');
	};
	U.codeteam = function (g, b, s, R, a) {
		const grid = U.el(b, 'p6-grid'),
			l = U.card(grid, 'Pos komando IGD', 'Koordinasikan peran tim simulasi.', 'p6-focus');
		U.stage61(g, l, 'team');
		const options = [
			['asma', 'Respirasi'],
			['fraktur', 'Trauma'],
			['kejang-demam', 'Pediatri'],
			['ska', 'Kardiovaskular'],
			['anafilaksis', 'Kegawatdaruratan'],
			['reproduksi', 'Obstetri'],
		];
		a.id ??= 'asma';
		a.roles ??= [1, 2, 3];
		U.select(l, 'Skenario kedatangan', options, a.id, (id) => {
			a.id = id;
			R();
		});
		const r = U.card(grid, 'Pembagian peran', 'Tentukan satu anggota berbeda untuk setiap tugas.');
		['Koordinasi', 'Monitor', 'Dokumentasi SBAR'].forEach((t, i) =>
			U.select(
				r,
				t,
				[
					[1, 'Nara'],
					[2, 'Jaya'],
					[3, 'Rani'],
				],
				a.roles[i],
				(v) => {
					a.roles[i] = +v;
					R();
				},
			),
		);
		let cases =
			a.id === 'reproduksi'
				? filterCases('reproduksi').filter((c) => c.unit === 'igd')
				: [PCL_CASE_BY_ID[a.id]].filter(Boolean);
		if (!cases.length) U.text(r, 'Belum ada skenario IGD untuk bidang ini.');
		U.btn(
			r,
			'Terima pasien · 5 menit',
			() => {
				if (new Set(a.roles).size < 3) return U.warn(g, 'Peran tim masih rangkap.');
				g.drillCase(U.pick('', cases).id, { exam: 300, team: a.roles.map((i) => ['', 'Nara', 'Jaya', 'Rani'][i]) });
			},
			'active',
			'ambulance',
		).disabled = !cases.length;
		U.btn(l, 'Simulasi RJP & AED', () => g.startMG('rjp'), 'mint', 'heart-pulse');
		U.btn(l, 'Triase massal', () => g.startMG('triase'), 'glass', 'siren');
		U.btn(l, 'Latihan EKG', () => g.startMG('ekg'), 'glass', 'activity');
	};
	U.quiz = function (g, b, s, R, a, p) {
		let run = s.quiz;
		if (!run) {
			const card = U.card(
				b,
				'Sesi pilihan ganda',
				'Pilih diagnosis untuk tiap skenario simulasi. Soal disusun dari bank kasus MedPro dan tidak mewakili soal ujian resmi.',
			);
			U.select(card, 'Pilih bidang', area, a.system, (k) => {
				a.system = k;
				R();
			});
			let pool = filterCases(a.system).filter((c) => c.dx?.length > 1);
			U.text(card, 'Jumlah soal · ' + Math.min(5, pool.length));
			U.btn(
				card,
				'Mulai kuis',
				() => {
					s.quiz = {
						ids: shuffleArr(pool.slice())
							.slice(0, 5)
							.map((x) => x.id),
						answers: [],
						i: 0,
					};
					R();
				},
				'active',
			).disabled = !pool.length;
			return;
		}
		if (run.i === run.ids.length) {
			const v = U.card(
				b,
				'Hasil latihan',
				run.answers.filter((x, i) => x === PCL_CASE_BY_ID[run.ids[i]].dx[0]).length + ' dari ' + run.i + ' benar',
				'minty',
			);
			run.ids.forEach((id, i) => {
				const c = PCL_CASE_BY_ID[id];
				U.text(v, (c.dx[0] === run.answers[i] ? '✓ ' : '✕ ') + c.name + ' · ' + run.answers[i]);
			});
			U.btn(
				v,
				'Sesi baru',
				() => {
					s.quiz = null;
					R();
				},
				'active',
			);
			return;
		}
		const c = PCL_CASE_BY_ID[run.ids[run.i]],
			ans = run.answers[run.i],
			v = U.card(b, 'Kasus ' + (run.i + 1) + ' / ' + run.ids.length, c.cc);
		U.meter(v, (run.i * 100) / run.ids.length);
		U.text(v, 'TD · nadi · RR · suhu · SpO₂\n' + c.ttv.join('  /  '));
		U.text(
			v,
			Object.values(c.pf || {})
				.filter((x) => x[1])
				.slice(0, 3)
				.map((x) => x[0])
				.join(' '),
		);
		shuffleSeeded(c.dx, 366 + run.i).forEach(
			(x) =>
				(U.btn(
					v,
					x,
					() => {
						run.answers.push(x);
						if (x === c.dx[0]) U.reward(g, 'quiz-' + c.id, 8, 'Jawaban tepat');
						R();
					},
					ans === x ? 'active' : '',
				).disabled = !!ans),
		);
		if (ans) {
			U.card(
				v,
				ans === c.dx[0] ? 'Tepat' : 'Tinjau lagi',
				c.dx[0] + '\n' + (c.edu?.[0] || ''),
				ans === c.dx[0] ? 'minty' : 'coral',
			);
			U.btn(
				v,
				'Lanjut',
				() => {
					run.i++;
					R();
				},
				'active',
			);
		}
	};
	U.replay = function (g, b, s, R, a) {
		const org = U.el(b, 'p6-grid'),
			l = U.el(org, 'p6-stack'),
			r = U.el(org, 'p6-stack');
		const scores = U.card(l, 'Kompetensi per komponen', 'Rata-rata dari ' + s.log.length + ' sesi terakhir.');
		const avg = {};
		for (let x of s.log)
			for (let q of x.secs) {
				const y = (avg[q.name] ??= []);
				if (q.w > 0) y.push((q.pts / q.w) * 100);
			}
		let sorted = Object.entries(avg)
			.filter(([, x]) => x.length)
			.map(([name, x]) => [name, Math.round(x.reduce((a, b) => a + b) / x.length)])
			.sort((a, b) => a[1] - b[1]);
		for (let [name, n] of sorted) {
			U.text(scores, name + ' · ' + n + '%');
			U.meter(scores, n);
		}
		if (!sorted.length) {
			U.text(scores, 'Selesaikan satu pasien untuk membuka analisis dan kronologi.');
			U.btn(scores, 'Buka pasien', () => g.screen61('clinic'), 'active');
		}
		const due = s.deck.filter((x) => !x.fs || x.fs.due <= Date.now()),
			card = due[0];
		let study = U.card(
			r,
			'Kartu kesalahan · FSRS',
			due.length + ' jatuh tempo / ' + s.deck.length + ' kartu di game',
			'p6-focus',
		);
		if (card) {
			U.el(study, 'p6-h', card.q);
			if (a.reveal) {
				U.text(study, card.a);
				U.choose(study, ['Lagi', 'Sulit', 'Bisa', 'Mudah'], null, (k) => {
					card.fs = PCL_BRIDGE.fsrs61(card.fs, k + 1, card.id);
					a.reveal = false;
					g.requestSave(true);
					R();
				});
			} else
				U.btn(
					study,
					'Balik kartu',
					() => {
						a.reveal = true;
						R();
					},
					'mint',
				);
		} else if (s.deck.length)
			U.text(
				study,
				'Ulangan berikutnya · ' + new Date(Math.min(...s.deck.map((x) => x.fs.due))).toLocaleString('id-ID'),
			);
		if (!s.log.length) return;
		let x = s.log.find((u) => u.uuid === a.uuid) || s.log[0],
			c = PCL_CASE_BY_ID[x.caseId];
		const v = U.card(r, 'Putar ulang keputusan');
		U.select(
			v,
			'Kunjungan',
			s.log.map((y) => [y.uuid, y.name + ' · ' + (y.osce ?? y.score) + '/100']),
			x.uuid,
			(id) => {
				a.uuid = id;
				a.n = 1;
				R();
			},
		);
		U.el(v, 'p6-h', c.name);
		U.text(v, 'Nilai kasus ' + x.score + (x.osce != null ? ' · Nilai stasiun ' + x.osce : ''));
		if (x.flags.length) U.card(v, 'Catatan kritis', x.flags.join(' · '), 'coral');
		U.text(v, x.checks.map(([name, k]) => (k ? '✓ ' : '○ ') + name).join('  ·  '));
		if (x.trail.length) {
			let n = Math.min(a.n ?? x.trail.length, x.trail.length),
				range = U.field(
					v,
					'Kronologi tindakan',
					n,
					(x) => {
						a.n = Number(x);
						update();
					},
					'range',
				);
			range.min = 1;
			range.max = x.trail.length;
			range.value = n;
			let line = U.el(v, 'p6-list');
			function update() {
				line.textContent = '';
				x.trail
					.slice(0, a.n ?? x.trail.length)
					.reverse()
					.forEach((y) => U.text(line, '+' + y.t + ' mnt · ' + y.what));
			}
			update();
		}
		for (const [dx, links] of Object.entries(x.links || {})) {
			if (Object.keys(links).length)
				U.card(
					v,
					dx,
					Object.entries(links)
						.map(([k, t]) => (t > 0 ? '+ ' : '− ') + k)
						.join('\n'),
				);
		}
		const notes = Object.entries(x.notes || {}).filter(([key, val]) => key.includes(' · ') && val);
		if (notes.length) U.card(r, 'Serah terima', notes.map(([k, t]) => k + ' — ' + t).join('\n'));
		U.btn(v, 'Ulangi kasus', () => g.drillCase(c.id), 'active', 'rotate-ccw');
		U.btn(v, 'Flashcard MedPro', () => U.med(g, 'cards', c.mp));
		U.btn(v, 'Buka materi', () => U.med(g, 'disease', c.mp));
		for (let section of x.secs) {
			U.card(l, section.name + ' · ' + section.pts + '/' + section.w, section.lines.join('\n'));
		}
	};
}
