// Konsultasi interaktif. Rekam skor tetap memakai scoreCase dari EMR utama.
{
	const P = PixelClinicGame.prototype,
		U = pc6;
	const tool = {
		talk: ['Dialog', 'messages-square'],
		body: ['Tubuh', 'person-standing'],
		lab: ['Sampel', 'test-tubes'],
		board: ['Penalaran', 'network'],
		rx: ['Farmasi', 'pill'],
		pulse: ['Monitor', 'activity'],
		handover: ['SBAR', 'clipboard-list'],
	};
	const T = (pt) =>
		(pt.e61 ??= {
			lines: [],
			belief: 50,
			notes: {},
			trail: [],
			links: {},
			rx: {},
			samples: [],
			series: [],
			active: 0,
			running: false,
			risk: 0,
		});
	U.enc = T;
	function record(pt, what) {
		let d = T(pt);
		d.trail.push({ t: pt.emr.mins, what });
		if (d.trail.length > 120) d.trail.shift();
	}
	function reading(pt, c) {
		const d = T(pt),
			v = c.ttv || [];
		return [
			v[0],
			+v[1] ? Math.max(1, +v[1] + d.risk * 3) : v[1],
			+v[2] ? Math.max(1, +v[2] + d.risk) : v[2],
			v[3],
			+v[4] ? clamp(+v[4] - d.risk, 0, 100) : v[4],
		];
	}
	function trend(g, p, c, n) {
		const d = T(p);
		if (c.dead) return;
		d.risk = clamp(d.risk + n, -1, 5);
		const v = reading(p, c);
		d.series.push([Math.floor(d.active), v[1], v[2], v[4]]);
		d.series = d.series.slice(-48);
		if (d.risk >= 4 && !d.alert) {
			d.alert = 1;
			record(p, 'Perubahan kondisi simulasi');
			g.toast('Kondisi skenario berubah. Buka monitor.', 'bad');
		}
	}
	P.track61 = function (pt, c, p) {
		p.stage61 = null;
		p.draw61 = null;
		this.focus61 = pt;
		pt.uuid61 ??= U.uid();
		const d = T(pt),
			E = pt.emr;
		if (!d.series.length) trend(this, pt, c, 0);
		if (!p.mark61) {
			p.mark61 = true;
			this.requestSave(true);
		}
		let prev = d.before || {},
			current = {};
		const k = this.kx(pt, c),
			bank = k ? this.kxBank() : null;
		for (let [key, label] of [
			['hx', 'Tanya'],
			['pf', 'Periksa'],
			['abc', 'Survei'],
			['tests', 'Pesan'],
			['rx', 'Obat'],
			['tx', 'Tindakan'],
			['triase', 'Triase'],
			['dx', 'Diagnosis'],
			['dispo', 'Disposisi'],
			['spes', 'Rujukan'],
		]) {
			const value = E[key],
				arr = Array.isArray(value)
					? value
					: typeof value === 'object' && value
						? Object.keys(value).filter((k) => value[k])
						: value
							? [value]
							: [];
			current[key] = arr.slice();
			if (key === 'rx' && prev.rx && JSON.stringify(prev.rx) !== JSON.stringify(arr)) {
				d.signed = false;
				d.rxMsg = '';
			}
			for (const id of arr)
				if (!(prev[key] || []).includes(id)) {
					const v =
						key === 'hx'
							? bank?.hx.find((v) => v.id === id)?.s || MED_HX[id]?.q
							: key === 'pf'
								? bank?.pf.find((v) => v.id === id)?.name || MED_PF[id]?.name
								: key === 'tests'
									? MED_TESTS[id]?.name
									: key === 'rx'
										? medDrugName(id)
										: key === 'tx'
											? medProcName(id)
											: id;
					record(pt, label + ' · ' + (v || id));
				}
			for (const id of prev[key] || [])
				if (!arr.includes(id)) record(pt, 'Batalkan ' + label.toLowerCase() + ' · ' + id);
		}
		d.before = current;
		p.tick = (dt) => {
			if (this.panel !== p || this.root.ownerDocument.hidden || pt.result) {
				p.at61 = 0;
				return;
			}
			const now = performance.now();
			// Jam ujian mengikuti detik nyata meski langkah animasi dibatasi.
			const elapsed = p.at61 ? Math.max(0, (now - p.at61) / 1000) : dt;
			p.at61 = now;
			if (p.stage61 && this.anim - (p.stageT || 0) > 0.09) {
				p.stageT = this.anim;
				p.stage61(this.anim);
			}
			if (d.exam) {
				d.left = Math.max(0, d.left - elapsed);
				const el = p.body.querySelector('.p6-count');
				if (el && el.textContent !== U.time(Math.ceil(d.left))) el.textContent = U.time(Math.ceil(d.left));
				if (!d.left && !pt.finishing) {
					d.timeout = true;
					this.drillFinish(pt);
					return;
				}
			}
			if (d.running && !c.dead) {
				const was = Math.floor(d.active / 20);
				d.active += elapsed;
				if (Math.floor(d.active / 20) !== was) {
					const harm =
						E.rx.some((id) => this.caseRules(c, 'rx').bad[id]) ||
						E.tx.some((id) => this.caseRules(c, 'tx').bad[id]);
					trend(this, pt, c, harm ? 2 : d.support ? -1 : 1);
					d.support = false;
					const live = p.body.querySelector('.p6-vitals');
					if (live) live.textContent = reading(pt, c).join('   ·   ');
					if (p.tool61 === 'pulse') p.refresh();
				}
			}
			if (p.tool61 === 'lab') {
				const ts = p.body.querySelectorAll('[data-eta]');
				ts.forEach(
					(v) =>
						(v.textContent =
							Date.now() >= +v.dataset.eta
								? 'Baca hasil'
								: 'Diproses · ' + Math.ceil((+v.dataset.eta - Date.now()) / 1000) + ' dtk'),
				);
			}
			if ((p.tool61 === 'pulse' || (p.tool61 === 'lab' && d.mix)) && p.draw61) p.draw61(this.anim);
		};
	};
	P.bar61 = function (wrap, p, pt, c) {
		let d = T(pt);
		const row = U.el(wrap, 'p6-exbar');
		if (d.exam) U.el(row, 'p6-count', U.time(Math.ceil(d.left)));
		if (d.exam) {
			const hb = wrap.querySelector('.pcl-hintbtn');
			if (hb) hb.remove();
		}
		for (const [k, [name, icon]] of Object.entries(tool)) {
			const b = U.btn(
				row,
				name,
				() => {
					p.tool61 = k;
					p.refresh();
				},
				k === 'pulse' && d.risk >= 4 ? 'danger' : '',
				icon,
			);
			b.title = name;
		}
		if (d.running) U.el(row, 'p6-vitals', reading(pt, c).join('   ·   '));
	};
	P.tools61 = function (b, p, pt, c) {
		const d = T(pt),
			e = pt.emr,
			k = this.kx(pt, c),
			s = U.start(this),
			v = U.el(b, 'p6-case pcl-scroll'),
			r = U.row(v);
		const R = () => {
				if (this.panel === p) {
					this.requestSave();
					p.refresh();
				}
			},
			back = () => {
				p.tool61 = null;
				R();
			};
		U.btn(r, 'Ke rekam medis', back, 'active', 'arrow-left');
		U.el(r, 'p6-h', tool[p.tool61][0] + ' · ' + pt.name);
		if (d.exam) U.el(r, 'p6-count', U.time(Math.ceil(d.left)));
		if (d.exam && p.tool61 === 'pulse') d.running = true;
		U[p.tool61](this, v, s, R, pt, c, e, d, k, p);
	};
	U.talk = function (g, v, s, R, pt, c, e, d, k) {
		const grid = U.el(v, 'p6-grid'),
			l = U.card(grid, 'Percakapan', g.kxCc(pt, c)),
			r = U.card(grid, 'Tanya pasien');
		U.stage61(g, l, 'talk', pt);
		const info = U.el(l, 'p6-profile');
		const family = pt.child || c.dead ? 'Pendamping' : 'Pasien',
			style = ['cemas', 'pendiam', 'terbuka'][pt.id % 3];
		U.el(info, 'p6-h', family + ' · ' + (d.belief >= 75 ? 'nyaman' : style));
		U.text(l, 'Kepercayaan ' + d.belief + '%');
		U.meter(l, d.belief);
		d.lines.slice(-4).forEach(([q, ans]) => {
			U.el(l, 'p6-q', q);
			U.text(l, ans);
		});
		const qs = k ? g.kxQuestions(pt, k) : Object.keys(MED_HX).map((id) => ({ id, q: MED_HX[id].q }));
		let input = U.field(r, 'Ketik kalimat untuk mencari pertanyaan', d.draft || '', (txt) => {
			d.draft = txt;
			search();
		});
		input.placeholder = 'Sejak kapan keluhan muncul?';
		U.text(r, 'Pilih pertanyaan yang cocok. Jawaban berasal dari bank kasus lokal.');
		const list = U.el(r, 'p6-list');
		const add = (q, ans, w) => {
			d.belief = clamp(d.belief + w, 0, 100);
			d.lines.push([q, ans]);
			d.lines = d.lines.slice(-20);
			d.draft = '';
			R();
		};
		function search() {
			const words = input.value
				.toLowerCase()
				.split(/[^a-z0-9]+/)
				.filter((t) => t.length > 2 && !['apa', 'dan', 'ibu', 'bapak', 'ada', 'yang'].includes(t));
			list.textContent = '';
			const items = qs
				.filter((q) => !e.hx[q.id] && (!k || k.qa[q.id]))
				.map((q) => [
					q,
					words.reduce((n, w) => n + Number((q.q + ' ' + q.tag + ' ' + q.s).toLowerCase().includes(w)), 0),
				])
				.filter(([, n]) => !words.length || n)
				.sort((a, b) => b[1] - a[1])
				.slice(0, 7);
			if (!items.length) U.text(list, 'Coba kata kunci lain atau cek riwayat pertanyaan.');
			for (let [q] of items)
				U.btn(
					list,
					q.q,
					() => {
						e.hx[q.id] = true;
						(e.hxOrder ??= []).push(q.id);
						g.emrTime(pt, 1);
						let ans = k ? k.qa[q.id][0] : g.emrAnswer(pt, c, q.id);
						add(q.q, (style === 'cemas' && d.belief < 65 ? 'Saya khawatir, Dok. ' : '') + ans, 1);
					},
					'wide',
				);
		}
		search();
		let consent = U.row(l);
		for (let [j, txt, ans, pts] of [
			[0, 'Perkenalan', 'Baik, Dok. Silakan.', 10],
			[1, 'Tunjukkan empati', 'Terima kasih sudah mendengarkan.', 15],
			[2, 'Minta izin pemeriksaan', 'Saya setuju, Dok.', 15],
			[3, 'Menyela', 'Boleh saya selesaikan dulu?', -12],
		]) {
			U.btn(consent, txt, () => {
				d.notes[j] = 1;
				record(pt, txt);
				add(txt, ans, pts);
			}).disabled = !!d.notes[j];
		}
	};
	U.body = function (g, v, s, R, pt, c, e, d, k, p) {
		const grid = U.el(v, 'p6-grid'),
			left = U.card(grid, 'Pemeriksaan per regio', 'Pilih bagian tubuh dan alat pemeriksaan.', 'p6-focus'),
			right = U.card(grid, 'Temuan');
		const stage = U.el(left, 'p6-body');
		U.char(stage, pt.look, ['down', 'left', 'up', 'right'][d.dir || 0]).style.height = (d.zoom ? 335 : 260) + 'px';
		const reg = ['kepala', 'dada', 'perut', 'lengan', 'tungkai', 'punggung', 'leher', 'panggul'];
		d.reg ??= 'dada';
		reg.forEach((id, i) => {
			let bt = U.btn(
				stage,
				PFX_GROUPS[id].t,
				() => {
					d.reg = id;
					d.selected = '';
					R();
				},
				d.reg === id ? 'mint' : 'glass',
			);
			bt.style[i % 2 ? 'right' : 'left'] = '1%';
			bt.style.top = i * 10 + 6 + '%';
		});
		const line = U.row(left);
		U.btn(
			line,
			'Putar',
			() => {
				d.dir = ((d.dir || 0) + 1) % 4;
				R();
			},
			'glass',
			'rotate-cw',
		);
		U.btn(
			line,
			'Zoom',
			() => {
				d.zoom = !d.zoom;
				R();
			},
			'glass',
			'zoom-in',
		);
		U.btn(line, 'Atlas 3D', () => U.med(g, 'page', 'medanat'), 'mint', 'box');
		U.head(right, PFX_GROUPS[d.reg].t);
		if (!k) {
			U.text(right, 'Buka tab Pemeriksaan fisik pada rekam medis untuk kasus ini.');
			return;
		}
		const B = g.kxBank(),
			items = g.kxItems(pt, k).filter((o) => PFX_GROUPS[d.reg].regs.includes(o.reg));
		function examine(it) {
			if (it.consent && !d.notes[2]) {
				U.warn(g, 'Minta izin melalui Dialog terlebih dahulu.');
				return;
			}
			if (!e.pf[it.id]) {
				e.pf[it.id] = true;
				(e.pfOrder ??= []).push(it.id);
				g.emrTime(pt, it.min || 1);
			}
			const snd = k.ex[it.id][2];
			if (it.snd && snd && g.audio.ausc) g.audio.ausc(snd, { hr: c.ttv[1], rr: c.ttv[2] });
			if (it.tech === 'ketuk') g.audio.play('click');
			d.selected = it.id;
			R();
		}
		if (d.selected) U.card(right, items.find((o) => o.id === d.selected)?.name, k.ex[d.selected]?.[0], 'minty');
		const list = U.el(right, 'p6-list');
		for (let it of items)
			U.btn(
				list,
				(e.pf[it.id] ? '✓ ' : '') + it.tool + ' ' + it.name + ' · ' + B.tech[it.tech],
				() => examine(it),
				'wide',
			);
		if (!items.length) U.text(right, 'Tidak ada pemeriksaan regio ini untuk skenario terpilih.');
	};
	U.board = function (g, v, s, R, pt, c, e, d, k) {
		const grid = U.el(v, 'p6-grid'),
			l = U.card(grid, 'Bukti yang terkumpul', 'Pilih bukti atau seret ke kolom pendukung atau penentang.'),
			r = U.card(grid, 'Hipotesis');
		let facts = [
			g.kxCc(pt, c),
			...Object.keys(e.hx).map((id) => k?.qa[id]?.[0] || g.emrAnswer(pt, c, id)),
			...Object.keys(e.pf).map((id) => k?.ex[id]?.[0] || g.emrFinding(pt, c, id)),
			...Object.keys(e.tests)
				.filter((t) => e.tests[t].st === 'done')
				.map((t) => c.tests[t]?.[0] || MED_TESTS[t].def),
		].filter(Boolean);
		const dx = shuffleSeeded(c.dx, pt.id * 97 + c.id.length * 13);
		d.dx ??= e.dx || dx[0];
		d.links[d.dx] ??= {};
		let targets = d.links[d.dx];
		d.fact ??= facts[0];
		U.select(
			r,
			'Diagnosis banding',
			dx.map((x) => [x, x]),
			d.dx,
			(x) => {
				d.dx = x;
				R();
			},
		);
		const list = U.el(l, 'p6-list');
		for (const f of new Set(facts)) {
			const bt = U.btn(
				list,
				f,
				() => {
					d.fact = f;
					R();
				},
				'wide ' + (d.fact === f ? 'active' : ''),
			);
			bt.draggable = true;
			bt.ondragstart = (ev) => {
				ev.dataTransfer.setData('text/plain', f);
				d.fact = f;
			};
		}
		for (let n of [1, -1]) {
			const box = U.card(r, n === 1 ? 'Mendukung' : 'Menentang', '', n === 1 ? 'minty' : 'coral');
			const add = () => {
				if (!facts.includes(d.fact)) return;
				targets[d.fact] = n;
				R();
			};
			box.ondragover = (e) => e.preventDefault();
			box.ondrop = (ev) => {
				ev.preventDefault();
				add();
			};
			U.btn(box, 'Hubungkan bukti', add, '', 'plus');
			for (let [msg, val] of Object.entries(targets))
				if (val === n)
					U.btn(
						box,
						msg,
						() => {
							delete targets[msg];
							R();
						},
						'wide',
						'x',
					);
		}
		U.btn(
			r,
			'Pilih sebagai diagnosis kerja',
			() => {
				e.dx = d.dx;
				if (e.ruled) delete e.ruled[d.dx];
				g.panel.tool61 = null;
				e.tab = 'dx';
				R();
			},
			'active',
		);
		U.text(r, 'Pengelompokan adalah catatan penalaran pribadi. Diagnosis dinilai saat kasus diselesaikan.');
	};
	U.lab = function (g, v, s, R, pt, c, e, d) {
		const grid = U.el(v, 'p6-grid'),
			l = U.card(grid, 'Meja pengambilan', 'Latihan sampel tambahan. Waktu dan mutu spesimen disimulasikan.'),
			r = U.card(grid, 'Antrean spesimen');
		const ids = Object.keys(MED_TESTS).filter((id) => MED_TESTS[id].room === 'lab' && (pt.drill || g.testAvail(id).ok));
		if (!ids.length) {
			U.text(
				l,
				'Laboratorium klinik utama belum tersedia. Gunakan Pusat Latihan untuk berlatih tabung atau bangun fasilitas lab.',
			);
			U.btn(l, 'Latihan tabung', () => g.startMG('flebo'), 'active');
			return;
		}
		d.test ??= ids[0];
		U.select(
			l,
			'Permintaan',
			ids.map((t) => [t, MED_TESTS[t].name]),
			d.test,
			(t) => {
				d.test = t;
				d.mix = false;
				d.reject = '';
				d.tube = undefined;
				R();
			},
		);
		const token = (pt.id * 127 + 31) % 1000,
			barcode = 'S-' + token;
		const labels = shuffleSeeded([barcode, 'S-' + (token + 7), 'S-' + (token + 2)], token + 123);
		U.text(l, 'Cocokkan identitas spesimen dengan label ' + barcode);
		U.choose(l, labels, d.tube, (n) => {
			d.tube = n;
			R();
		});
		const bar = U.el(l, 'p6-gauge');
		let target = U.el(bar, 'p6-marker');
		let btt = U.btn(
			l,
			d.mix ? 'Hentikan di zona hijau' : 'Ambil spesimen',
			() => {
				if (labels[d.tube] !== barcode) {
					U.warn(g, 'Label berbeda. Cocokkan kembali.');
					return;
				}
				if (!d.mix) {
					d.mix = true;
					g.panel.mixedAt = Date.now();
					R();
					return;
				}
				d.mix = false;
				let hit = Math.abs(U.gauge(g) - 0.5) < 0.26;
				if (!hit) {
					d.reject = 'Spesimen ditolak pada simulasi mutu. Ulangi pengambilan.';
					R();
					return;
				}
				d.reject = '';
				let t = d.test;
				if (!e.tests[t]) g.orderTest(pt, t);
				e.tests[t].st = 'sample';
				g.jobs = g.jobs.filter((j) => j.pid !== pt.id || j.test !== t);
				const end = Date.now() + (s.ops.wear >= 80 ? 20000 : 10000);
				d.samples.unshift({ t, end });
				d.samples = d.samples.filter((x, i) => !x.received || i < 12);
				record(pt, 'Kirim spesimen · ' + MED_TESTS[t].name);
				g.emrTime(pt, 1);
				R();
			},
			'active',
		);
		btt.disabled = d.samples.some((x) => x.t === d.test && !x.received);
		if (d.reject) U.text(l, d.reject);
		if (d.mix) {
			g.panel.mixedAt ??= Date.now();
			g.panel.draw61 = () => (target.style.left = U.gauge(g) * 100 + '%');
		}
		U.text(
			l,
			'Waktu proses ' + (s.ops.wear >= 80 ? 20 : 10) + ' detik. Anda dapat melanjutkan kasus lain selagi menunggu.',
		);
		if (!d.samples.length) U.text(r, 'Belum ada sampel yang dikirim.');
		d.samples.forEach((x) => {
			const b = U.card(r, MED_TESTS[x.t].name);
			if (x.received) {
				U.text(b, x.value);
				U.field(b, 'Interpretasi pribadi', x.note, (t) => (x.note = t));
				return;
			}
			const bt = U.btn(b, 'Diproses', () => {
				if (Date.now() < x.end) return;
				x.received = true;
				x.value = c.tests[x.t]?.[0] || MED_TESTS[x.t].def;
				e.tests[x.t].st = 'done';
				record(pt, 'Hasil · ' + x.value);
				R();
			});
			bt.firstChild.dataset.eta = x.end;
		});
	};
	U.gauge = (g) => (g.settings.calm ? 0.5 : (1 - Math.cos((Date.now() - g.panel.mixedAt) * 0.003)) / 2);
	U.rx = function (g, v, s, R, pt, c, e, d, k) {
		const grid = U.el(v, 'p6-grid'),
			l = U.card(grid, 'Lembar resep', 'Pilih obat dari tab Terapi atau cari di bawah.', ''),
			r = U.card(grid, 'Verifikasi apotek');
		const all = Object.keys(MED_DRUGS).sort((a, b) => medDrugName(a).localeCompare(medDrugName(b)));
		U.select(
			l,
			'Tambah obat',
			[['', 'Pilih obat…'], ...all.filter((x) => !e.rx.includes(x)).map((x) => [x, medDrugName(x)])],
			'',
			(x) => {
				if (x && !e.rx.includes(x)) {
					e.rx.push(x);
					d.signed = false;
					R();
				}
			},
		);
		let alerts = PCL_BRIDGE?.ix61?.(e.rx) || [];
		const allergy = e.hx.obat_alergi ? k?.qa.obat_alergi?.[0] : e.hx.alergi ? c.hx?.alergi?.[0] : null;
		U.text(r, 'Riwayat alergi · ' + (allergy || 'belum digali'));
		if (!allergy && e.rx.length) alerts.push('Riwayat alergi belum dicatat.');
		for (const x of e.rx) {
			const q = (d.rx[x] ??= {}),
				drug = MED_DRUGS[x];
			let box = U.card(l, medDrugName(x));
			let forms = PCL_BRIDGE?.rx61?.(x) || [];
			U.select(box, 'Sediaan', [['', 'Pilih sediaan…'], ...forms.map((n) => [n, n])], q.form, (t) => {
				q.form = t;
				d.signed = false;
			});
			U.field(box, 'Signa latihan', q.sig, (t) => {
				q.sig = t;
				d.signed = false;
			});
			let actions = U.row(box);
			const sig = drug?.[pt.age < 18 ? 5 : 4];
			if (sig && !d.exam)
				U.btn(actions, 'Pakai contoh', () => {
					q.sig = sig;
					d.signed = false;
					R();
				});
			U.btn(actions, 'Referensi', () => U.med(g, 'drug', x));
			U.btn(actions, 'Hapus', () => {
				e.rx = e.rx.filter((v) => v !== x);
				d.signed = false;
				R();
			});
			if (g.caseRules(c, 'rx').bad[x] && !d.exam) alerts.push(medDrugName(x) + ' · ' + g.caseRules(c, 'rx').bad[x]);
			const stock = s.stock.filter((o) => o.id === x && o.until >= g.st.day).reduce((n, o) => n + o.n, 0);
			U.text(box, 'Gudang gedung tambahan · ' + stock + ' unit');
			if (!stock)
				U.btn(box, 'Pesan stok · 8 koin', () => {
					if (U.record(g, 'Stok ' + medDrugName(x), -8)) {
						s.stock.push({ id: x, n: 5, until: g.st.day + 7 });
						R();
					}
				});
		}
		if (alerts.length) alerts.forEach((w) => U.card(r, 'Periksa ulang', w, 'coral'));
		else
			U.text(r, 'Interaksi dan duplikasi diperiksa dengan basis data MedPro. Tetap tinjau manual bersama pembimbing.');
		U.field(r, 'Edukasi untuk pasien', d.counsel, (t) => {
			d.counsel = t;
			d.signed = false;
		});
		U.btn(
			r,
			'Konfirmasi draf simulasi',
			() => {
				d.signed = !!(
					e.rx.length &&
					!alerts.length &&
					e.rx.every((x) => d.rx[x].form && d.rx[x].sig?.trim()) &&
					d.counsel?.trim()
				);
				d.rxMsg = d.signed
					? 'Draf lengkap. Verifikasi klinis tetap diperlukan.'
					: 'Tinjau peringatan, isi sediaan, signa dan edukasi.';
				if (d.signed) record(pt, 'Draf resep ditinjau');
				R();
			},
			'active',
		);
		if (d.rxMsg) U.text(r, d.rxMsg);
		U.btn(r, 'Kalkulator dosis MedPro', () => U.med(g, 'page', 'mdosis'), '', 'calculator');
		U.text(
			r,
			'Signa latihan tidak diproses menjadi resep pasien. Pemeriksaan ini tidak memvalidasi dosis atau alergi secara otomatis.',
		);
	};
	U.pulse = function (g, v, s, R, pt, c, e, d, k, p) {
		let block = U.card(
			v,
			'Monitor simulasi',
			'Angka ilustratif untuk latihan membaca tren. Tidak memprediksi respons pasien.',
			'p6-focus',
		);
		if (c.dead) {
			U.text(block, 'Monitor tidak tersedia untuk skenario ini.');
			return;
		}
		if (d.team) U.stage61(g, block, 'team', pt);
		if (d.team)
			U.text(block, 'Koordinator · ' + d.team[0] + '   /   Monitor · ' + d.team[1] + '   /   SBAR · ' + d.team[2]);
		const numbers = U.el(block, 'p6-grid four'),
			a = reading(pt, c);
		['TD', 'Nadi', 'RR', 'SpO₂'].forEach((v, i) => {
			let item = U.el(numbers, 'p6-measure');
			U.head(item, v);
			U.el(item, 'p6-big', a[[0, 1, 2, 4][i]]);
		});
		let cv = U.el(block, 'p6-trend', null, 'canvas');
		cv.width = 760;
		cv.height = 140;
		let ctx = cv.getContext('2d');
		function paint() {
			ctx.clearRect(0, 0, 760, 140);
			ctx.fillStyle = '#0a2339';
			ctx.fillRect(0, 0, 760, 140);
			for (let i = 0; i < 760; i += 20) {
				ctx.fillStyle = '#37577255';
				ctx.fillRect(i, 0, 1, 140);
				ctx.fillRect(0, i, 760, 1);
			}
			for (let [j, col] of [
				[1, '#82f9c4'],
				[2, '#f8c779'],
				[3, '#7adaff'],
			]) {
				let arr = d.series.filter((x) => Number.isFinite(+x[j]));
				if (!arr.length) continue;
				ctx.lineWidth = 3;
				ctx.strokeStyle = col;
				ctx.beginPath();
				arr.forEach((x, i) => {
					let y = clamp(28 + 40 * (j - 1) - (x[j] - arr[0][j]) * 2, 4, 136);
					ctx.lineTo(10 + (i * 730) / Math.max(1, arr.length - 1), y);
					ctx.lineTo(16 + (i * 730) / Math.max(1, arr.length - 1), y);
				});
				ctx.stroke();
			}
		}
		paint();
		U.text(block, 'Nadi (hijau) · RR (kuning) · SpO₂ (biru)   /   ' + d.series.length + ' pengamatan · tren relatif');
		let row = U.row(block);
		if (!d.exam)
			U.btn(
				row,
				d.running ? 'Jeda waktu' : 'Aktifkan waktu',
				() => {
					d.running = !d.running;
					R();
				},
				'mint',
				d.running ? 'pause' : 'play',
			);
		U.btn(
			row,
			'Pantau ulang',
			() => {
				trend(g, pt, c, 1);
				record(pt, 'Evaluasi ulang');
				R();
			},
			'glass',
		);
		U.btn(
			row,
			'Panggil tim simulasi',
			() => {
				d.support = true;
				trend(g, pt, c, -1);
				record(pt, 'Delegasi ke tim');
				R();
			},
			'glass',
		);
		U.text(
			block,
			'Perubahan berlangsung tiap 20 detik saat waktu aktif. Bantuan tim memperbaiki tren permainan. Nilai klinis asli di rekam medis tetap sama.',
		);
		if (d.team) {
			const tasks = U.card(
				v,
				'Koordinasi tim',
				'Minta konfirmasi dari setiap anggota. Rekam tugas pada kronologi simulasi.',
			);
			for (let [i, t] of ['Konfirmasi pemimpin', 'Laporkan tren', 'Siapkan serah terima'].entries()) {
				let ok = d.notes['team' + i];
				U.btn(
					tasks,
					(ok ? '✓ ' : '') + d.team[i] + ' · ' + t,
					() => {
						record(pt, d.team[i] + ' · ' + t);
						d.notes['team' + i] = 1;
						if (i === 1) trend(g, pt, c, 0);
						if (i === 2) g.panel.tool61 = 'handover';
						R();
					},
					ok ? 'mint' : '',
				).disabled = !!ok;
			}
		}
		if (d.risk >= 4) U.card(v, 'Komplikasi simulasi', 'Koordinasikan tim dan evaluasi kembali situasi.', 'coral');
	};
	U.handover = function (g, v, s, R, pt, c, e, d) {
		if (d.team) U.head(v, 'Dokumentasi · ' + d.team[2]);
		const grid = U.el(v, 'p6-grid');
		for (let [j, l] of ['S · Situasi', 'B · Latar belakang', 'A · Penilaian', 'R · Rekomendasi'].entries()) {
			let box = U.card(grid, l);
			const tx = U.el(box, 'p6-area', null, 'textarea');
			tx.placeholder = 'Tulis ringkasan simulasi…';
			tx.value = d.notes[l] || '';
			tx.oninput = () => {
				d.notes[l] = tx.value.slice(0, 500);
				d.report = false;
			};
		}
		U.btn(
			v,
			'Serah terima tim',
			() => {
				d.report = Object.keys(d.notes).filter((x) => x.includes(' · ') && d.notes[x].trim()).length === 4;
				if (d.report) {
					record(pt, 'Serah terima SBAR');
					R();
				} else U.warn(g, 'Lengkapi keempat bagian SBAR.');
			},
			'active',
		);
		if (d.report) U.text(v, 'Serah terima tercatat dalam kronologi.');
	};
}
