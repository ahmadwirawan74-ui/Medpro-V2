// Latihan memakai isi Atlas Prosedur yang telah dibundel bersama MedPro.
{
	const U = pc6;
	U.proc = function (g, b, s, R, a) {
		const all = (PCL_BRIDGE?.procedures61 || []).filter((p) => p.steps?.length && p.tools?.length);
		if (!all.length) {
			U.card(b, 'Atlas belum dimuat', 'Buka kembali MedPro untuk memuat daftar prosedur.');
			return;
		}
		const group = a.group || '',
			pool = all.filter((p) => !group || p.group === group),
			pr = pool.find((p) => p.id === a.id) || pool[0];
		const { steps, tools } = pr;
		const reset = () => {
			a.pos = 0;
			a.mode = 0;
			a.picks = [];
			a.errors = 0;
			a.note = '';
			a.order = shuffleArr(steps.map((_, i) => i));
			const distract = shuffleArr([...new Set(all.flatMap((q) => q.tools))].filter((k) => !tools.includes(k))).slice(
				0,
				3,
			);
			a.tray = shuffleArr([...new Set([...tools, ...distract])]);
		};
		if (!a.tray) reset();
		const grid = U.el(b, 'p6-grid'),
			l = U.el(grid, 'p6-stack'),
			r = U.el(grid, 'p6-stack');
		const card = U.card(
			l,
			'Keterampilan klinis',
			all.length + ' prosedur dari Atlas MedPro · simulasi edukatif',
			'p6-focus',
		);
		U.select(
			card,
			'Bidang',
			[['', 'Semua bidang'], ...[...new Set(all.map((x) => x.group))].map((k) => [k, k])],
			group,
			(k) => {
				a.group = k;
				a.id = null;
				a.tray = null;
				R();
			},
		);
		U.select(
			card,
			'Tindakan',
			pool.map((p) => [p.id, p.name]),
			pr.id,
			(id) => {
				a.id = id;
				a.tray = null;
				R();
			},
		);
		U.text(card, pr.sub);
		U.stage61(g, card, 'proc');
		const line = U.row(card);
		U.btn(line, 'Buka atlas', () => U.med(g, 'proc', pr.id), 'mint', 'book-open');
		U.btn(
			line,
			'Ulangi',
			() => {
				reset();
				R();
			},
			'glass',
			'rotate-ccw',
		);
		const hands = U.card(l, 'Latihan motorik', 'Buka permainan terpisah untuk melatih teknik.');
		const rr = U.row(hands);
		for (let [k, n] of [
			['jahit', 'Jahit luka'],
			['infus', 'Infus'],
			['steril', 'Sterilisasi'],
			['flebo', 'Flebotomi'],
			['sirup', 'Racik sirup'],
			['rjp', 'RJP'],
		])
			U.btn(rr, n, () => g.startMG(k));
		U.text(l, 'Ikuti panduan fasilitas dan supervisi pembimbing untuk praktik pada pasien.');
		const challenge = U.card(r, pr.name);
		U.choose(
			challenge,
			[
				[0, 'Panduan'],
				[1, 'Siapkan alat'],
				[2, 'Urutkan langkah'],
			],
			a.mode,
			(m) => {
				if (m === a.mode) return;
				if (m === 2 && a.mode !== 3) return U.warn(g, 'Selesaikan tahap alat terlebih dahulu.');
				reset();
				a.mode = m;
				R();
			},
		);
		if (a.note) U.text(challenge, a.note);
		if (!a.mode) {
			U.head(challenge, 'Langkah ' + (a.pos + 1) + ' / ' + steps.length);
			U.meter(challenge, ((a.pos + 1) / steps.length) * 100);
			const st = steps[a.pos];
			U.card(challenge, st.t, st.d, 'minty');
			if (st.warn) U.card(challenge, 'Perhatian', st.warn, 'coral');
			const row = U.row(challenge);
			U.btn(row, 'Sebelumnya', () => {
				a.pos--;
				R();
			}).disabled = !a.pos;
			U.btn(
				row,
				a.pos === steps.length - 1 ? 'Mulai latihan' : 'Berikutnya',
				() => {
					if (++a.pos === steps.length) {
						a.pos = 0;
						a.mode = 1;
					}
					R();
				},
				'active',
			);
			U.card(r, 'Persiapan', pr.prep.join('\n'));
		} else if (a.mode === 1) {
			U.text(challenge, 'Pilih semua alat yang tercantum di atlas · ' + new Set(tools).size + ' jenis');
			const checks = U.el(challenge, 'p6-list');
			for (const v of a.tray) {
				let sel = a.picks.includes(v);
				U.btn(
					checks,
					(sel ? '✓  ' : '') + v,
					() => {
						a.picks = sel ? a.picks.filter((x) => x !== v) : [...a.picks, v];
						a.note = '';
						R();
					},
					'wide ' + (sel ? 'active' : ''),
				);
			}
			U.btn(
				challenge,
				'Cek baki',
				() => {
					if (a.picks.every((x) => tools.includes(x)) && tools.every((x) => a.picks.includes(x))) {
						a.mode = 2;
						a.note = 'Baki lengkap. Pilih langkah secara berurutan.';
					} else {
						a.errors++;
						a.note =
							'Kurang ' +
							tools.filter((x) => !a.picks.includes(x)).length +
							' alat · ' +
							a.picks.filter((x) => !tools.includes(x)).length +
							' pilihan tambahan.';
					}
					R();
				},
				'active',
			);
		} else if (a.mode === 2) {
			U.head(challenge, 'Cari langkah ' + (a.pos + 1) + ' dari ' + steps.length);
			U.meter(challenge, (a.pos / steps.length) * 100);
			const list = U.el(challenge, 'p6-list');
			for (let i of a.order.filter((x) => x >= a.pos))
				U.btn(
					list,
					steps[i].t,
					() => {
						if (i !== a.pos) {
							a.errors++;
							a.note = 'Belum sesuai urutan atlas. Coba lagi.';
							R();
							return;
						}
						a.pos++;
						a.note = '✓ ' + (steps[i].warn || steps[i].d || steps[i].t);
						if (a.pos === steps.length) {
							a.mode = 3;
							const score = Math.max(0, 100 - 5 * a.errors);
							(s.ops.proc ??= {})[pr.id] = Math.max(s.ops.proc[pr.id] || 0, score);
							U.reward(g, 'proc-' + pr.id, 15, 'Prosedur selesai');
						}
						R();
					},
					'wide',
				);
		} else {
			U.card(
				challenge,
				'Selesai · ' + Math.max(0, 100 - 5 * a.errors) + '/100',
				'Koreksi ' + a.errors + ' kali · Rekor ' + s.ops.proc[pr.id] + '/100',
				'minty',
			);
			U.btn(
				challenge,
				'Pilih prosedur lain',
				() => {
					reset();
					R();
				},
				'active',
			);
		}
	};
	// Semua tanda berada dalam koordinat gambar, bukan ukuran anatomis.
	const catalog = [
		['demo', 'Pola uji luring'],
		['cxr', 'Foto toraks PA'],
		['cxr-lat', 'Foto toraks lateral'],
		['colles', 'Foto pergelangan tangan'],
		['ct-otak', 'CT kepala'],
		['ct-abd', 'CT abdomen'],
		['usg-janin', 'USG obstetri'],
		['mri-otak', 'MRI kepala'],
		['series-otak', 'Seri CT kepala'],
		['series-toraks', 'Seri CT toraks'],
		['series-abdomen', 'Seri CT abdomen'],
	];
	U.xray = function (g, b, s, R, a, p) {
		a.id ??= 'demo';
		a.slice ??= 0;
		a.mode ??= 0;
		function reset() {
			a.z = 1;
			a.con = 100;
			a.light = 100;
			a.dx = 0;
			a.dy = 0;
		}
		if (!a.z) reset();
		const grid = U.el(b, 'p6-columns'),
			l = U.card(
				grid,
				'Penampil citra',
				a.id === 'demo' ? 'Pola uji geometris · bukan citra pasien' : a.pic?.label || 'Citra pembelajaran',
				'p6-focus',
			),
			r = U.card(grid, 'Koleksi atlas');
		const line = U.row(l);
		U.choose(line, ['Geser', 'Tandai', 'Ukur'], a.mode, (k) => {
			a.mode = k;
			R();
		});
		U.btn(
			line,
			'Atur ulang',
			() => {
				reset();
				R();
			},
			'glass',
			'rotate-ccw',
		);
		const cv = U.el(l, 'p6-film', null, 'canvas');
		cv.width = 900;
		cv.height = 566;
		cv.setAttribute('aria-label', 'Penampil latihan radiologi. Pilih Tandai atau Ukur lalu sentuh gambar.');
		const ctx = cv.getContext('2d'),
			caption = U.text(l, '');
		let im = null,
			ow = 512,
			oh = 512,
			scale = 1,
			ox = 0,
			oy = 0;
		const key = a.id + '-' + a.slice,
			store = (s.films ??= {}),
			marks = (store[key] ??= { pins: [], ruler: [] });
		U.field(r,'Interpretasi latihan',marks.note63||'',t=>{marks.note63=t;g.requestSave()});
        const img = a.id === 'demo' ? null : a.pic;
		function draw() {
			ctx.fillStyle = '#07111d';
			ctx.fillRect(0, 0, 900, 566);
			ctx.font = '19px monospace';
			ctx.fillStyle = '#bcdeff';
			if (a.id !== 'demo' && (!im || !im.naturalWidth)) {
				ctx.fillText(a.err || 'Muat koleksi dari panel atlas', 30, 50);
				return;
			}
			scale = Math.min(524 / ow, 524 / oh) * a.z;
			ox = 450 - (ow * scale) / 2 + a.dx;
			oy = 283 - (oh * scale) / 2 + a.dy;
			ctx.save();
			ctx.translate(ox, oy);
			ctx.scale(scale, scale);
			ctx.filter = 'contrast(' + a.con + '%) brightness(' + a.light + '%)';
			if (im) ctx.drawImage(im, 0, 0);
			else {
				ctx.fillStyle = '#101b2a';
				ctx.fillRect(0, 0, 512, 512);
				for (let j = 0; j < 8; j++) {
					let y = 256 - 172 * Math.cos((j * Math.PI) / 4),
						x = 256 + 172 * Math.sin((j * Math.PI) / 4);
					ctx.fillStyle = 'hsl(0 0% ' + (20 + 10 * j) + '%)';
					ctx.beginPath();
					ctx.arc(x, y, 43, 0, Math.PI * 2);
					ctx.fill();
					ctx.fillStyle = '#07101b';
					ctx.fillText('0' + (j + 1), x - 12, y + 7);
				}
				for (let j = 0; j < 17; j++) {
					ctx.fillStyle = 'hsl(0 0% ' + 6 * j + '%)';
					ctx.fillRect(171 + j * 10, 230, 10, 52);
				}
				ctx.strokeStyle = '#546885';
				ctx.lineWidth = 3;
				ctx.beginPath();
				ctx.arc(256, 256, 243, 0, Math.PI * 2);
				ctx.stroke();
			}
			ctx.restore();
			let pp = ([x, y]) => [x * scale + ox, y * scale + oy];
			for (let [i, point] of marks.pins.entries()) {
				const [x, y] = pp(point);
				ctx.strokeStyle = '#66ffd6';
				ctx.lineWidth = 4;
				ctx.beginPath();
				ctx.arc(x, y, 17, 0, Math.PI * 2);
				ctx.stroke();
				ctx.fillStyle = '#66ffd6';
				ctx.fillText('' + (i + 1), x + 20, y - 12);
			}
			ctx.fillStyle = ctx.strokeStyle = '#ffc365';
			ctx.lineWidth = 3;
			ctx.beginPath();
			for (let m of marks.ruler) {
				const [x, y] = pp(m);
				ctx.fillRect(x - 5, y - 5, 10, 10);
				ctx.lineTo(x, y);
			}
			ctx.stroke();
			const [u, v] = marks.ruler;
			caption.textContent =
				marks.pins.length +
				' tanda · ' +
				(v
					? Math.hypot(v[0] - u[0], v[1] - u[1]).toFixed(1) + ' px · ukuran piksel gambar'
					: u
						? 'Pilih titik kedua'
						: 'Penggaris dua titik') +
				' · ' +
				Math.round(a.z * 100) +
				'%';
		}
		if (img) {
			im = new Image();
			im.onload = () => {
				ow = im.naturalWidth;
				oh = im.naturalHeight;
				draw();
			};
			im.onerror = () => {
				a.err = 'Gambar tidak tersedia. Coba lagi.';
				draw();
			};
			im.referrerPolicy = 'no-referrer';
			im.src = img.src;
		}
		draw();
		let drag;
		const point = (e) => {
			const box = cv.getBoundingClientRect();
			return [((e.clientX - box.left) * 900) / box.width, ((e.clientY - box.top) * 566) / box.height];
		};
		cv.onpointerdown = (e) => {
			const [x, y] = point(e);
			if (!a.mode) {
				drag = [x - a.dx, y - a.dy];
				cv.setPointerCapture(e.pointerId);
				return;
			}
			if (a.id !== 'demo' && !im?.naturalWidth) return;
			const m = [(x - ox) / scale, (y - oy) / scale];
			if (m[0] < 0 || m[1] < 0 || m[0] > ow || m[1] > oh) return;
			if (a.mode === 1) {
				marks.pins.push(m);
				marks.pins = marks.pins.slice(-24);
			} else {
				if (marks.ruler.length === 2) marks.ruler = [];
				marks.ruler.push(m);
			}
			g.requestSave();
			draw();
		};
		cv.onpointermove = (e) => {
			if (!drag) return;
			const [x, y] = point(e);
			a.dx = clamp(x - drag[0], (-ow * scale) / 2, (ow * scale) / 2);
			a.dy = clamp(y - drag[1], (-oh * scale) / 2, (oh * scale) / 2);
			draw();
		};
		cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = () => (drag = null);
		const row = U.row(l);
		U.btn(
			row,
			'Hapus tanda akhir',
			() => {
				if (marks.ruler.length) marks.ruler.pop();
				else marks.pins.pop();
				g.requestSave();
				draw();
			},
			'glass',
			'undo',
		);
		if (img) {
			let link = U.el(l, 'p6-credit', img.credit + ' · Wikimedia Commons', 'a');
			link.href = img.link;
			link.target = '_blank';
			link.rel = 'noopener noreferrer';
		}
		U.select(r, 'Jenis citra', catalog, a.id, (id) => {
			a.id = id;
			a.pic = null;
			a.err = '';
			a.loading = false;
			a.req = U.uid();
			a.slice = 0;
			reset();
			R();
		});
		async function load(n) {
			const req = (a.req = U.uid());
			a.loading = true;
			a.err = '';
			R();
			try {
				const res = await PCL_BRIDGE.img61(a.id, n);
				if (a.req !== req || g.panel !== p) return;
				if (!res) throw new Error();
				a.pic = res;
				a.slice = n;
				reset();
			} catch (e) {
				if (a.req !== req) return;
				a.err = 'Unduhan gagal. Periksa koneksi atau gunakan pola uji.';
			} finally {
				if (a.req === req) {
					a.loading = false;
					R();
				}
			}
		}
		if (a.id !== 'demo') {
			U.text(r, 'Muat referensi Wikimedia Commons lewat internet. Koleksi ini terpisah dari kasus pasien.');
			if (a.err) U.text(r, a.err);
			if (img?.n > 1) {
				const row = U.row(r);
				U.btn(row, 'Sebelumnya', () => load(a.slice - 1)).disabled = a.loading || !a.slice;
				U.text(row, a.slice + 1 + ' / ' + img.n);
				U.btn(row, 'Berikutnya', () => load(a.slice + 1)).disabled = a.loading || a.slice + 1 >= img.n;
			}
			U.btn(r, a.loading ? 'Mengunduh…' : 'Muat referensi', () => load(a.slice), 'active', 'download').disabled =
				!!a.loading;
		}
		for (let [k, name, lo, hi, step] of [
			['z', 'Zoom', 0.5, 5, 0.1],
			['con', 'Kontras', 20, 220, 1],
			['light', 'Kecerahan', 15, 220, 1],
		]) {
			let x = U.field(
				r,
				name,
				'',
				(v) => {
					a[k] = +v;
					draw();
				},
				'range',
			);
			x.min = lo;
			x.max = hi;
			x.step = step;
			x.value = a[k];
		}
		U.field(r, 'Catatan latihan', marks.note, (x) => {
			marks.note = x;
			g.requestSave();
		});
		U.text(
			r,
			'Latihan anotasi visual. Skala tidak terkalibrasi dan citra tidak boleh dijadikan dasar keputusan klinis.',
		);
		U.btn(r, 'Latihan rasio kardiotoraks', () => g.startMG('ctr'), 'active', 'scan-line');
	};
}
