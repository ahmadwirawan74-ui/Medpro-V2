// Sayap tambahan bersifat independen dari jalur NPC yang dipakai pasien di poli utama.
{
	const U = pc6,
		P = PixelClinicGame.prototype;
	const types = [
		['IGD', 'crash_cart', 'brankar', 'monitor_cart', '#d05060', 'codeteam'],
		['ICU', 'monitor_cart', 'ward_bed', 'iv_pole', '#385999', 'codeteam'],
		['Poli anak', 'kids_corner', 'exam_bed', 'scale_height', '#d481a1', 'clinic'],
		['Kamar operasi', 'lamp_exam', 'exam_bed', 'sink', '#219577', 'proc'],
		['Radiologi', 'control_desk', 'ct_scanner', 'bucky', '#7157ab', 'xray'],
		['Laboratorium', 'analyzer_hema', 'lab_bench', 'microscope', '#268baf', 'clinic'],
		['Farmasi', 'med_shelf', 'pharm_counter', 'med_fridge', '#408553', 'money'],
		['Ruang dokter', 'study_desk', 'sofa', 'bookshelf', '#936641', 'learn'],
		['VIP', 'tv_set', 'bed_king', 'sofa', '#b78931', 'records'],
	];
	const palette = ['#edf6fd', '#d9f3df', '#ffeed5', '#f6eaff', '#ffdce1'];
	const key = (i) => 'ward61_' + i;
	function makeRoom(id, name) {
		const r = (TOWN_ROOMS[id] = { ...TOWN_ROOMS.rsud, W: 11, H: 8, ea: 5.5, name, sign: ['MEDPRO', '#3355ad'] });
		ROOM_STYLE[id] = r;
		const back = { ...SCENE_DEFS.rsud.exits[0], a0: 4.86, a1: 6.14, pa: 5.5, door: [5, 7], spawn: CITY_BY.klinik.spawn };
		SCENE_DEFS[id] = { ...SCENE_DEFS.rsud, id, name, W: r.W, H: r.H, exits: [back] };
	}
	U.regions.forEach(([name], i) => makeRoom('reg61_' + i, name));
	for (let i = 0; i < 9; i++) makeRoom(key(i), 'Gedung MedPro • ' + (i + 1));
	defItem('p6wall', {
		w: 1,
		d: 1,
		h: 36,
		name: 'Partisi',
		draw(z) {
			z.box(0, 0.02, 1, 0.18, 0, 34, '#b4cadd');
			z.box(0, 0.02, 1, 0.18, 30, 33, '#496998');
		},
	});
	function preset(i) {
		const t = types[i];
		return {
			kind: i,
			door: 5,
			floor: i % 5,
			items: [
				[t[1], 1, 0],
				[t[2], 4, 1],
				[t[3], 9, 0],
				['chair_wait', 1, 5],
				['plant', 0, 7],
				['palm_pot', 10, 7],
				['chair_doc', 7, 2],
				['sanitizer', 9, 5],
			].map(([type, a, b]) => ({ type, a, b, rot: 0 })),
		};
	}
	function style(id, s) {
		const R = TOWN_ROOMS[id],
			def = SCENE_DEFS[id],
			reg = id.startsWith('reg61_'),
			n = +id.split('_')[1],
			floor = s.floors[n] || preset(n % 9),
			t = types[floor.kind];
		R.name = def.name = reg ? U.regions[n][0] : t[0] + ' · Lt. ' + (n + 1);
		R.wa = R.trim = reg ? types[n % 9][4] : t[4];
		R.waL = shade(R.wa, -0.18);
		R.sign = [(reg ? R.name : t[0]).toUpperCase(), R.wa];
		R.f1 = palette[reg ? n % 5 : floor.floor];
		R.f2 = shade(R.f1, -0.055);
		R.ea = reg ? 5.5 : floor.door + 0.5;
		Object.assign(def.exits[0], { a0: R.ea - 0.55, a1: R.ea + 0.55, pa: R.ea, door: [Math.floor(R.ea), 7] });
		if (reg) {
			let r = U.regions[n];
			return [
				[r[4] === 'exam' ? 'papan_tulis' : r[5], 2, 0],
				[r[6], 7, 1],
				['desk_doctor', 2, 4],
				['chair_guest', 3, 6],
				['plant', 0, 5],
				['health_board', 9, 4],
				['palm_pot', 10, 7],
			].map(([type, a, b]) => ({ type, a, b, six: 'trip' }));
		}
		return floor.items.map((o) => ({ ...o, six: t[5] }));
	}
	U.layout = (id, st) => style(id, { floors: st.six?.floors || [] });
	const obj = P.objAction;
	P.objAction = function (o) {
		if (o?.six) {
			const to =
				{
					ct_scanner: 'xray',
					bucky: 'xray',
					usg: 'xray',
					monitor_cart: 'codeteam',
					desk_doctor: 'clinic',
					study_desk: 'learn',
					med_shelf: 'money',
				}[o.type] || o.six;
			if (o.type === 'p6wall') return null;
			return { label: ITEMS[o.type].name + ' · ' + U.page[to][0], fn: () => this.screen61(to) };
		}
		return obj.apply(this, arguments);
	};
	function valid(f) {
		if (
			!Number.isInteger(f.door) ||
			f.door < 0 ||
			f.door > 10 ||
			!Array.isArray(f.items) ||
			f.items.length >= 88 ||
			!Number.isInteger(f.floor) ||
			!palette[f.floor]
		)
			return false;
		const filled = new Set(),
			tile = (x, y) => x + 11 * y;
		for (const o of f.items) {
			if (!o || !Number.isInteger(o.a) || !Number.isInteger(o.b) || ![0, 1].includes(o.rot)) return false;
			const v = ITEMS[o.type];
			if (!v || !v.w || !v.d) return false;
			let w = o.rot ? v.d : v.w,
				d = o.rot ? v.w : v.d;
			for (let x = o.a; x < o.a + w; x++)
				for (let y = o.b; y < o.b + d; y++) {
					if (x < 0 || y < 0 || x >= 11 || y >= 8 || filled.has(tile(x, y))) return false;
					filled.add(tile(x, y));
				}
		}
		if (filled.has(tile(f.door, 7))) return false;
		const q = [[f.door, 7]],
			seen = new Set();
		for (let n = 0; n < q.length; n++) {
			let [x, y] = q[n],
				k = tile(x, y);
			if (x < 0 || x > 10 || y < 0 || y > 7 || seen.has(k) || filled.has(k)) continue;
			seen.add(k);
			q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
		}
		return seen.size + filled.size === 88 && seen.size > 10;
	}
	U.build = function (g, b, s, R, a) {
		if (!s.floors.length) s.floors.push(preset(0));
		a.n ??= 0;
		const f = s.floors[a.n],
			id = key(a.n),
			t = types[f.kind];
		let top = U.row(b);
		const commit = () => {
			g.rebuildScene(id);
			if (g.scene.id === id) g.fixPlayerPosition();
			g.requestSave(true);
			R();
		};
		s.floors.forEach((q, i) =>
			U.btn(
				top,
				'Lt. ' + (i + 1) + ' · ' + types[q.kind][0],
				() => {
					a.n = i;
					a.item = null;
					a.template = null;
					R();
				},
				a.n === i ? 'active' : '',
			),
		);
		if (s.floors.length < 9)
			U.btn(
				top,
				'Lantai baru · 65',
				() => {
					if (U.record(g, 'Perluasan gedung', -65)) {
						a.n = s.floors.length;
						s.floors.push(preset(a.n));
						a.item = null;
						a.template = null;
						g.rebuildScene(key(a.n));
						R();
					}
				},
				'',
				'plus',
			);
		const grid = U.el(b, 'p6-columns'),
			l = U.el(grid, 'p6-stack'),
			r = U.el(grid, 'p6-stack');
		const wrap = U.el(l, 'p6-blueprint'),
			cv = U.el(wrap, '', null, 'canvas');
		cv.width = 400;
		cv.height = 232;
		let ctx = cv.getContext('2d');
		ctx.imageSmoothingEnabled = false;
		const objs = style(id, s).map((o) => g.makeObj(o)),
			bg = renderSceneBg(id, g.st, 'siang', objs),
			ox = 176,
			oy = 66;
		let drag = null;
		function draw(pos) {
			ctx.clearRect(0, 0, 400, 232);
			ctx.drawImage(bg.canvas, ox - bg.ox, oy - bg.oy);
			const painter = new Painter(ctx, ox, oy, false);
			for (let x = 0; x < 11; x++)
				for (let y = 0; y < 8; y++) painter.top(x, y, x + 1, y + 1, 0, (x + y) % 2 ? '#4b5ba612' : '#ffffff00');
			painter.top(f.door, 7, f.door + 1, 8, 0.5, '#25ceb7');
			const drawItem = (o, alpha) => {
				const sp = getItemSprite(o.type, !!o.rot, '');
				ctx.globalAlpha = alpha;
				ctx.drawImage(sp.canvas, ox + isoX(o.a, o.b) - sp.ox, oy + isoY(o.a, o.b) - sp.oy);
				ctx.globalAlpha = 1;
			};
			objs.slice()
				.sort((x, y) => x.a + x.b - y.a - y.b)
				.forEach((o) => drawItem(o, 1));
			if (pos && a.item && ITEMS[a.item]) drawItem({ type: a.item, ...pos, rot: a.rot }, 0.62);
			ctx.drawImage(
				getCharSprite(g.st.look, 'up', 0, '').canvas,
				ox + isoX(f.door + 0.5, 7.5) - 9,
				oy + isoY(f.door + 0.5, 7.5) - 27,
			);
		}
		draw();
		const coord = (e) => {
			const z = cv.getBoundingClientRect(),
				pt = screenToIso(((e.clientX - z.left) * 400) / z.width - ox, ((e.clientY - z.top) * 232) / z.height - oy);
			return { a: Math.floor(pt.a), b: Math.floor(pt.b) };
		};
		const which = ({ a, b }) => objs.findIndex((o) => a >= o.a && a < o.a + o.w && b >= o.b && b < o.b + o.d);
		function place(pos, index = -1) {
			if (pos.a < 0 || pos.a > 10 || pos.b < 0 || pos.b > 7) return draw();
			let v = U.copy(f),
				isNew = index < 0;
			if (a.item === 'erase') {
				let k = which(pos);
				if (k < 0) return;
				v.items.splice(k, 1);
			} else if (a.item === 'door') v.door = pos.a;
			else if (a.item && ITEMS[a.item]) {
				if (!isNew) v.items.splice(index, 1);
				v.items.push({ ...pos, rot: a.rot || 0, type: a.item });
			} else return;
			if (!valid(v)) {
				U.warn(g, 'Ruang terhalang. Sisakan jalur terbuka dari pintu.');
				return draw();
			}
			if (isNew && ITEMS[a.item] && !U.record(g, 'Perabot · ' + ITEMS[a.item].name, -5)) return;
			Object.assign(f, v);
			a.item = null;
			commit();
		}
		cv.onpointerdown = (e) => {
			cv.setPointerCapture(e.pointerId);
			const pos = coord(e),
				i = a.item ? -1 : which(pos);
			if (i >= 0) {
				a.item = f.items[i].type;
				a.rot = f.items[i].rot;
			}
			drag = { i, pos };
		};
		cv.onpointermove = (e) => {
			if (drag) draw(coord(e));
		};
		cv.onpointercancel = () => {
			drag = null;
			a.item = null;
			draw();
		};
		cv.onpointerup = (e) => {
			if (!drag) return;
			let pos = coord(e),
				d = drag;
			drag = null;
			if (d.i >= 0 && pos.a === d.pos.a && pos.b === d.pos.b) {
				a.item = null;
				return draw();
			}
			place(pos, d.i);
		};
		cv.ondragover = (e) => {
			e.preventDefault();
			draw(coord(e));
		};
		cv.ondrop = (e) => {
			e.preventDefault();
			place(coord(e));
		};
		const base = U.el(wrap, 'p6-between');
		U.el(base, 'p6-h', t[0]);
		U.btn(
			base,
			'Masuk ruangan',
			() => {
				g.st.started = true;
				g.closePanel(true);
				g.goScene(id, [f.door + 0.5, 7.1, 'up']);
			},
			'mint',
			'door-open',
		);
		const opts = U.card(
			r,
			'Tata ruang',
			'Pilih perabot lalu ketuk ubin, atau geser dari katalog. Tarik dari kaki perabot untuk memindahkannya.',
		);
		U.select(
			opts,
			'Fungsi ruangan',
			types.map(([name], i) => [i, name]),
			f.kind,
			(k) => {
				a.template = +k;
				R();
			},
		).value = a.template ?? f.kind;
		if (a.template != null && a.template !== f.kind)
			U.btn(
				opts,
				'Ganti isi lantai dengan templat ' + types[a.template][0],
				() => {
					Object.assign(f, preset(a.template));
					a.template = null;
					commit();
				},
				'active wide',
			);
		U.head(opts, 'Warna lantai');
		let colors = U.row(opts);
		palette.forEach((col, k) => {
			let sw = U.btn(
				colors,
				k === f.floor ? '✓' : '',
				() => {
					f.floor = k;
					commit();
				},
				'p6-swatch',
			);
			sw.style.background = col;
			sw.setAttribute('aria-label', 'Lantai ' + (k + 1));
		});
		const rr = U.row(opts);
		U.btn(
			rr,
			'Pintu',
			() => {
				a.item = 'door';
				R();
			},
			a.item === 'door' ? 'active' : '',
			'door-open',
		);
		U.btn(
			rr,
			'Putar',
			() => {
				a.rot = a.rot ? 0 : 1;
				R();
			},
			a.rot ? 'active' : '',
			'rotate-cw',
		);
		U.btn(
			rr,
			'Hapus',
			() => {
				a.item = a.item === 'erase' ? null : 'erase';
				R();
			},
			a.item === 'erase' ? 'active' : '',
			'eraser',
		);
		const tab = U.card(l, 'Katalog · 5 koin per barang');
		const cat = U.el(tab, 'p6-catalog');
		for (let it of [
			...new Set([
				t[1],
				t[2],
				t[3],
				'p6wall',
				'chair_wait',
				'plant',
				'desk_doctor',
				'bedside_cab',
				'iv_pole',
				'monitor_cart',
				'exam_bed',
				'health_board',
				'usg',
				'sink',
				'screen_fold',
				'o2_tank',
			]),
		]) {
			const btn = U.btn(
				cat,
				'',
				() => {
					a.item = a.item === it ? null : it;
					R();
				},
				a.item === it ? 'active' : '',
			);
			U.img(btn, it);
			U.el(btn, '', ITEMS[it].name, 'span');
			btn.draggable = true;
			btn.ondragstart = (e) => {
				a.item = it;
				e.dataTransfer.setData('text/plain', it);
			};
		}
		U.tile(r, 'Tim jaga', 'Rekrut & delegasi', 'nurse_station', () => g.screen61('staff'), 'minty');
		U.tile(r, 'Keuangan', 'Stok, klaim & biaya', 'med_shelf', () => g.screen61('money'), 'wheat');
		U.btn(r, 'Fasilitas klinik utama', () => g.openFacility(), '', 'hospital');
	};
	U.valid61 = valid;
	U.preset61 = preset;
}
