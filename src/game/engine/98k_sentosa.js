// Peta kepulauan 4 x 3. Titik di peta, destinasi, skenario, dan interior memakai indeks yang sama.
{
	const U = pc6,
		P = PixelClinicGame.prototype;
	for (const air of [false,true]) {
		const color = air ? '#245699' : '#087d72';
		defItem(air?'b_terminal':'b_dinkes',{
			name:air?'Terminal Sentosa':'Dinas Kesehatan',cat:'kota',building:true,buyable:false,
			w:8,d:6,h:100,pad:18,phased:true,
			draw(P,v){
				const B=facade(P,8,6),ph=varPhase(v),h=air?40:66;
				bldWalls(P,8,6,h,'#e2edf3','#a7bbd0');
				B.band(0,5,color);
				for(let z=9;z<h-14;z+=29) {
					for(let x of [0.4,1.8,4.9,6.3]) B.win('F',x,x+1.25,z,z+18,ph,{seed:x});
					for(let x of [0.4,2.3,4.2]) B.win('S',x,x+1.5,z,z+18,ph,{seed:x});
				}
				B.door('F',3.25,4.75,29,'kaca',ph);
				P.box(-.2,-.2,8.2,6.2,h,h+5,color);
				if(air){
					P.box(5,1,6,2,h+5,75,'#b4ccd9');
					P.box(4.6,.6,6.4,2.4,75,87,'#387599');
					P.box(4.4,.4,6.6,2.6,87,90,'#eff6ff');
				} else {
					B.F(3.7,4.3,44,62,color); B.F(3.2,4.8,50,56,color);
				}
				B.sign('F',air?'BANDARA':'DINKES',4,36,color,'#ffffff',8);
			}
		});
	}
	const regions = (U.regions = [
		['Desa Pinus', 'b_rumahwarga', 'trees', 'Posyandu keliling', 'reproduksi', 'health_board', 'dacin'],
		['Kampus Medika', 'b_sekolah', 'graduation-cap', 'Ujian keterampilan', 'exam', 'study_desk', 'skeleton'],
		['Bukit Biru', 'b_rumah', 'mountain', 'Pos penyelamatan', 'codeteam', 'o2_tank', 'brankar'],
		['Kawasan industri', 'b_toko', 'factory', 'Kesehatan kerja', 'muskulo', 'desk_pc', 'tensimeter'],
		['Pustu Melati', 'b_apotek', 'pill', 'Kunjungan desa', 'kulit', 'cabinet_med', 'exam_bed'],
		['RS Pendidikan', 'b_rsud', 'hospital', 'Poli dan layanan jaga', 'clinic', 'reception', 'monitor_cart'],
		['Dinas Kesehatan', 'b_dinkes', 'radar', 'Lacak klaster', 'outbreak', 'whiteboard', 'desk_pc'],
		['Bandara Sentosa', 'b_terminal', 'plane', 'Pos kesehatan bandara', 'respirasi', 'kiosk_queue', 'wheelchair'],
		['Pulau Karang', 'b_warung', 'waves', 'Klinik pesisir', 'hemato', 'phlebo_chair', 'microscope'],
		['Pasar Pagi', 'b_toko', 'shopping-bag', 'Keamanan pangan', 'gi', 'market_stall', 'sink'],
		['Gelanggang', 'b_sekolah', 'dumbbell', 'Kesehatan olahraga', 'kardio', 'treadmill', 'scale_height'],
		['Pelabuhan', 'b_warung', 'ship', 'Tanggap bencana', 'triase', 'iv_pole', 'crash_cart'],
	]);
	const xy = (i) => [278 + ((i % 4) - Math.floor(i / 4)) * 82, 65 + ((i % 4) + Math.floor(i / 4)) * 44];
	function sprite(ctx, id, x, y, w, h, ph = '') {
		const v = getItemSprite(id, false, ph),
			ratio = Math.min(w / v.canvas.width, h / v.canvas.height),
			sw = Math.round(v.canvas.width * ratio),
			sh = Math.round(v.canvas.height * ratio);
		ctx.drawImage(v.canvas, Math.round(x - sw / 2), Math.round(y - sh / 2), sw, sh);
	}
	function terrain(s, night) {
		const map = makeCanvas(640, 375),
			c = map.getContext('2d'),
			r = mulberry32(78128);
		c.imageSmoothingEnabled = false;
		let grd = c.createLinearGradient(0, 0, 0, 375);
		grd.addColorStop(0, '#40afcf');
		grd.addColorStop(0.62, '#51d4d1');
		grd.addColorStop(1, '#309fc2');
		c.fillStyle = grd;
		c.fillRect(0, 0, 640, 375);
		function block(x, y, w, d, k) {
			c.fillStyle = k;
			c.fillRect(x | 0, y | 0, w, d);
		}
		function diamond(x, y, w, h, col) {
			for (let a = -h; a <= h; a++) {
				let d = Math.floor(w * (1 - Math.abs(a) / h));
				block(x - d, y + a, 2 * d + 1, 1, col);
			}
		}
		for (let i = 0; i < 2600; i++)
			block(r() * 640, r() * 375, 1 + ((r() * 12) | 0), 1, r() < 0.5 ? '#e4fff733' : '#1387ac25');
		for (const [x, y] of [
			[74, 83],
			[525, 72],
			[583, 290],
			[142, 325],
			[36, 212],
		]) {
			diamond(x, y + 6, 43, 21, '#88e9d5');
			diamond(x, y + 1, 38, 19, '#ffdfa0');
			diamond(x, y - 2, 33, 16, '#8ac967');
			for (let i = 0; i < 4; i++) sprite(c, i % 2 ? 'palm_pot' : 'tree', x + r() * 38 - 18, y - 12 + r() * 16, 22, 30);
		}
		const lots = regions.map((a, i) => i).sort((i, j) => xy(i)[1] - xy(j)[1]);
		for (const i of lots) {
			let [x, y] = xy(i);
			diamond(x, y + 18, 90, 48, '#26999a');
			diamond(x, y + 13, 88, 47, '#83f4d5');
			diamond(x, y + 11, 85, 46, '#f3c078');
			diamond(x, y + 7, 85, 46, '#ffe69f');
			diamond(x, y + 4, 83, 45, '#68a459');
			diamond(x, y, 83, 45, '#98d672');
		}
		for (const i of lots) {
			let [x, y] = xy(i);
			diamond(x, y, 82, 44, '#c9d4b0');
			diamond(x, y, 78, 42, '#7c8794');
			diamond(x, y, 66, 35, '#c7caab');
			diamond(x, y, 62, 33, '#9ccb69');
			for (let j = 0; j < 65; j++) {
				let a = r() - 0.5,
					b = r() - 0.5;
				block(x + (a - b) * 60, y + (a + b) * 31, 2, 1, j % 4 ? '#6bb465' : '#d4ed87');
			}
			for (let j = 0; j < 6; j++)
				for (let d of [-1, 1]) block(x + d * (4 + 12 * j), y + 38 - j * 6.45, 4, 1, '#fff2ae');
			if (i === 2 || i === 0) {
				for (let a = 0; a < 4; a++) {
					let h = 26 + r() * 22,
						X = x - 34 + a * 22,
						Y = y - 12;
					for (let q = 0; q < h; q++) {
						let w = Math.floor(q * 0.54);
						block(X - w, Y - h + q, w + 1, 1, q < 7 ? '#f4f8ff' : '#5e9188');
						block(X + 1, Y - h + q, w, 1, q < 7 ? '#cbe8e9' : '#496884');
					}
				}
			}
			if (i === 3)
				for (let j = 0; j < 3; j++)
					for (let a = 0; a < 6; a++) block(x - 24 + j * 13, y - 14 - a * 6, 8, 6, a % 2 ? '#ffe7bf' : '#d5554c');
			if (i === 7 || i === 11) {
				for (let j = 0; j < 19; j++) {
					block(x + 15 + j * 5, y + 14 + j * 2.4, 9, 5, '#926248');
					block(x + 14 + j * 5, y + 13 + j * 2.4, 9, 3, '#f3c77f');
				}
			}
			if (i === 7) {
				const u = x + 60,
					v = y + 27;
				block(u - 11, v - 2, 31, 5, '#f5f9ff');
				block(u, v - 13, 4, 26, '#d8ecff');
				block(u - 10, v - 6, 3, 13, '#e36253');
				block(u + 12, v, 5, 2, '#386286');
			}
			for (let j = 0; j < 4; j++)
				sprite(c, 'tree', x + (j === 1 ? 44 : -41) + r() * 13 - 6, y - 8 + r() * 15 - 8, 20, 32);
			diamond(x, y + 10, 42, 16, '#59884fa8');
			sprite(c, regions[i][1], x, y - 5, i === 5 ? 119 : 93, i === 5 ? 88 : 69, night ? 'malam' : 'siang');
			if (i === 9) for (let j = 0; j < 3; j++) sprite(c, 'market_stall', x - 30 + 24 * j, y + 6, 27, 24);
			for (let j = 0; j < 3; j++)
				sprite(c, j === 2 ? 'streetlamp' : 'flowerbed', x + 24 + j * 9, y + 15 - j * 5, 15, j === 2 ? 25 : 12);
		}
		if (night) {
			block(0, 0, 640, 375, '#232c7288');
			for (let i = 0; i < 12; i++) {
				let [x, y] = xy(i);
				for (let d of [-38, 38]) {
					let glow = c.createRadialGradient(x + d, y, 1, x + d, y, 26);
					glow.addColorStop(0, '#fff8b49f');
					glow.addColorStop(1, '#ffc27100');
					block(x + d - 26, y - 26, 52, 52, glow);
				}
			}
		}
		return map;
	}
	U.weather = (g, s) =>
		['', 'cerah', 'hujan', 'badai', 'kabut', 'banjir', 'padam', 'malam'][s.sky] || g.wx?.kind || 'cerah';
	U.paintMap = function (g, s, host, idx, click, heat) {
		const content = U.el(host, 'p6-citymap'),
			cv = U.el(content, '', null, 'canvas');
		cv.width = 640;
		cv.height = 375;
		const ctx = cv.getContext('2d'),
			wx = U.weather(g, s),
			night = wx === 'malam' || wx === 'padam' || (!s.sky && g.phase === 'malam'),
			bg = terrain(s, night);
		ctx.imageSmoothingEnabled = false;
		regions.forEach(([label, , icon], i) => {
			const [x, y] = xy(i),
				pin = U.btn(
					content,
					heat ? String(heat[i]) : i === idx ? label : '',
					() => click(i),
					'p6-pin ' + (i === idx ? 'chosen ' : '') + (heat?.[i] > 9 ? 'hot' : ''),
					heat ? '' : icon,
				);
			pin.style.left = x / 6.4 + '%';
			pin.style.top = (y - 31) / 3.75 + '%';
			const call=U.event62(g);
            if(!heat&&call.event[0]===i&&call.q.status!=='selesai')pin.classList.add('pc62-sos');
            pin.title = label;
			pin.setAttribute('aria-label', label);
		});
		g.paint61 = (t) => {
			ctx.drawImage(bg, 0, 0);
			const rect = (x, y, w, h, color) => {
				ctx.fillStyle = color;
				ctx.fillRect(x | 0, y | 0, w, h);
			};
			for (let i = 0; i < 80; i++) rect((i * 151 + t * 5) % 640, (i * 73) % 375, 5, 1, '#ddfffc88');
			for (let i = 0; i < 5; i++) {
				let x = ((t * 6 + i * 146) % 730) - 49,
					y = 350 - Math.abs(x - 390) * 0.24 + (i % 2) * 12;
				rect(x - 9, y + 2, 19, 2, '#247b9e');
				rect(x - 11, y, 22, 3, '#ef6c51');
				rect(x - 4, y - 5, 8, 5, '#fff6cc');
				rect(x - 1, y - 10, 1, 9, '#512f3d');
				rect(x, y - 9, 6, 3, '#ff6240');
				rect(x - 21, y + 3, 14, 1, '#ebfffe');
			}
			if (wx === 'banjir') rect(0, 220, 640, 155, '#419ebe85');
			for (let i = 0; i < (g.settings.eco61 ? 3 : 9); i++) {
				let n = ((t * 0.23 + i * 1.7) % 3.82) - 0.4;
				let x = 278 + (n - (i % 3) + 0.5) * 82,
					y = 65 + (n + (i % 3) - 0.5) * 44;
				if (wx === 'banjir' && y > 214) continue;
				rect(x - 5, y + 2, 12, 3, '#304960');
				rect(x - 5, y - 3, 11, 6, i % 2 ? '#ffbe54' : '#faf3d0');
				rect(x, y - 2, 4, 3, '#41799d');
				rect(x - 4, y - 4, 4, 2, i % 2 ? '#fc8442' : '#ff5056');
			}
			if (!g.settings.eco61)
				for (let i = 0; i < 12; i++) {
					let [x, y] = xy(i);
					const xx = x + 32 * Math.sin(i + t * 0.45);
					ctx.drawImage(
						getCharSprite(g.st.look, 'left', Math.floor(t * 4) % 4, '').canvas,
						xx - 4,
						y + 16 - Math.abs(xx - x) * 0.47,
						9,
						15,
					);
				}
			if (g.wxFx() && ['badai', 'hujan', 'kabut', 'padam', 'banjir'].includes(wx)) {
				rect(0, 0, 640, 375, wx === 'kabut' ? '#d3e2e9a6' : wx === 'padam' ? '#08192788' : '#254d8266');
				if (wx !== 'kabut' && wx !== 'padam')
					for (let i = 0; i < 500; i++)
						rect(
							(i * 181 - (Math.floor(t * 36) % 640) + 640) % 640,
							(t * 150 + i * 53) % 375,
							1,
							5,
							'#f0f7ff99',
						);
			}
			const [ax, ay] = xy(s.loc),
				[bx, by] = xy(idx);
			if (idx !== s.loc) {
				ctx.setLineDash([3, 5]);
				ctx.lineDashOffset = -t * 9;
				ctx.lineWidth = 2;
				ctx.strokeStyle = '#fff';
				ctx.beginPath();
				ctx.moveTo(ax, ay + 17);
				ctx.lineTo(bx, by + 17);
				ctx.stroke();
				ctx.setLineDash([]);
			}
			let x = ax,
				y = ay;
			if (g.route61) {
				const f = clamp((g.anim - g.route61.start) / 1.6, 0, 1),
					[sx, sy] = xy(g.route61.old);
				x = sx + (ax - sx) * f;
				y = sy + (ay - sy) * f;
				if (f === 1) g.route61 = null;
			}
			if (g.route61 && s.ride) {
				if(s.ride===1)sprite(ctx,'motor_parked',x,y+12,32,27);
                else if(s.ride===7){
                    rect(x-20,y,40,5,'#f6fcff');rect(x-6,y-9,7,23,'#acc5ed');rect(x-20,y-6,6,9,'#2962aa');
                }else if(s.ride===6){
                    rect(x-16,y,32,5,'#24496e');rect(x-10,y-7,20,7,'#fff9e2');rect(x+2,y-12,4,5,'#d14d4d');
                }else if(s.ride===3){
                    for(const z of [-10,10]){rect(x+z-5,y,10,10,'#183449');rect(x+z-3,y+2,6,6,'#b9ead8')}
                    rect(x-10,y,20,3,'#e45e39');
                }else{
                    const clr=s.ride===2?'#f1f8fc':s.ride===5?'#eba041':'#207db6';
                    rect(x-16,y-9,32,16,clr);rect(x+6,y-7,8,6,'#235773');
                    for(const z of [-11,7])rect(x+z,y+5,6,5,'#263b5a');
                    if(s.ride===2){rect(x-12,y-3,11,3,'#dc3546');rect(x-8,y-7,3,11,'#dc3546');rect(x+3,y-12,6,3,'#438ef9')}
                }
                return;
			}
			rect(x - 12, y + 20, 24, 3, '#1b304890');
			ctx.drawImage(
				getCharSprite(g.st.look, 'down', Math.floor(t * 3) % 4, '').canvas,
				Math.round(x - 9),
				Math.round(y - 6),
			);
		};
	};
	U.city = function (g, b, s, R, a) {
		a.idx ??= s.loc;
		let i = a.idx,
			r = regions[i],
			wx = U.weather(g, s),
			here = i === s.loc;
        const left=b,right=b,zone=U.el(b,'missionTools');
		const strip = U.el(zone, 'p6-mapstrip');
		U.btn(
			strip,
			{ banjir: 'Banjir', malam: 'Malam', padam: 'Listrik padam', kabut: 'Kabut asap' }[wx] ||
				WX_KINDS[wx]?.name ||
				wx,
			() => {
				s.sky = (s.sky + 1) % 8;
				R();
			},
			'',
			'cloud-sun',
		);
		U.btn(strip,'Rute',()=>g.screen61('phone',{app:1}),'','navigation');
        U.btn(
            strip,
            'GPS',
			() => {
				a.idx = s.loc;
				R();
			},
			'',
			'locate-fixed',
		);
		const footer = U.el(zone, 'p6-between p6-mapfoot');
		U.el(footer, '', Object.keys(s.visits).length + ' / 12 wilayah dikunjungi');
		const {event,q}=U.event62(g);
        U.btn(footer,q.status==='selesai'?'Laporan diterima':'SOS · '+regions[event[0]][0],()=>g.screen61('phone',{app:0}),'pc62-small','siren');
		const block = U.card(right, '', '', 'p6-focus');
		U.head(block, here ? 'LOKASI ANDA' : 'TUJUAN BARU');
		U.el(block, 'p6-big', r[0]);
		U.text(block, r[3]);
		U.img(block, r[1], 'p6-building');
		if (here) {
			U.btn(
				block,
				i === 5 ? 'Masuk rumah sakit' : 'Masuk lokasi',
				() => {
					g.audio.unlock();
					g.st.started = true;
					s.visits[i] = true;
					g.closePanel(true);
					g.goScene(i === 5 ? 'lobby' : 'reg61_' + i, i === 5 ? [6.5, 9, 'up'] : [5.5, 7, 'up']);
					g.requestSave(true);
				},
				'mint wide',
				'door-open',
			);
			U.btn(block, 'Mulai misi', () => g.screen61('trip'), 'glass wide', 'flag');
		} else {
			const rides=['Jalan','Motor','Ambulans','Sepeda','Mobil','Bus','Kapal','Pesawat'];
            if(!rides[s.ride])s.ride=0;
            U.select(block,'Transportasi',rides.map((x,j)=>[j,x]),s.ride,(k) => {
                k=+k;
				s.ride = k;
				R();
			});
			const closed = wx === 'banjir' && [8, 9, 10, 11].includes(i) && s.ride !== 2,
				fare=[0,2,0,0,5,1,4,10][s.ride],
                delay = [20,6,5,12,7,14,18,3][s.ride] + (['kabut', 'badai', 'hujan', 'padam'].includes(wx) ? 8 : 0);
			const go = U.btn(
				block,
				closed ? 'Banjir · pilih ambulans' : 'Berangkat · ' + delay + ' menit'+(fare?' · '+fare+' koin':''),
				() => {
					if(fare&&!U.record(g,rides[s.ride]+' · '+regions[i][0],-fare))return;
                    g.route61 = { old: s.loc, start: g.anim };
					s.loc = i;
					s.visits[i] = true;
					g.st.time += delay;
					g.phase = phaseOf(g.st.time);
					g.updateHUD(true);
					g.requestSave(true);
					R();
				},
				'mint wide',
				'route',
			);
			go.disabled = closed || g.st.time + delay >= 1440;
			if (g.st.time + delay >= 1440)
				U.text(block, 'Waktu perjalanan melewati tengah malam. Istirahat di rumah sebelum berangkat.');
		}
        if(s.book.length)U.btn(right,'Lanjutkan kasus',()=>g.resume61(s.book[0]),'wide','history');
        U.btn(right,'Peta kota',()=>g.openTownMap(),'','map');
        U.btn(right,'Surveilans',()=>g.screen61('outbreak'),'','radar');
		U.select(
			right,
			'Tujuan',
			regions.map((u, j) => [j, u[0]]),
			i,
			(k) => {
				a.idx = +k;
				R();
			},
		);
	};
	U.trip = function (g, b, s, R, a) {
		const index = regions[a.region] ? a.region : s.loc;
		const [name, type, , title, mode] = regions[index];
		const v = U.card(b, name, title, 'p6-focus');
		U.img(v, type, 'p6-building');
		U.text(v, U.briefs[index]);
		let r = U.row(v);
		U.btn(
			r,
			'Mulai tugas',
			() => {
				s.visits[index] = true;
				g.requestSave(true);
				if (mode === 'triase') g.startMG(mode);
				else if (U.page[mode]) g.screen61(mode);
				else g.drillCase(U.pick(mode).id);
			},
			'mint',
			'play',
		);
		U.btn(r, 'Kembali ke peta', () => g.screen61(), 'glass', 'map');
		const group = U.el(b, 'p6-grid three');
		regions.forEach(([nm, obj, , task], i) =>
			U.tile(group, nm, (s.visits[i] ? '✓ ' : '') + task, obj, () => g.screen61('city', { idx: i })),
		);
	};
	U.pick = (sys, pool = PCL_CASES) => {
		const list = pool.filter((c) => !sys || caseSys(c) === sys);
		return (list.length ? list : pool)[Math.floor(Math.random() * (list.length || pool.length))];
	};
	U.outbreak = function (g, b, s, R, a) {
		let o = (s.outbreak ??= {
			scenario: 0,
			turn: 1,
			zone: 9,
			events: [],
			counts: [2, 3, 1, 6, 2, 8, 1, 3, 4, 15, 2, 7],
			done: [],
		});
		const tracks = [
			'Keluhan setelah makan',
			'Demam di permukiman',
			'Gangguan pernapasan',
			'Peningkatan kasus di sekolah',
		];
		a.idx ??= o.zone;
		let k = a.idx;
		const grid = U.el(b, 'p6-columns'),
			l = U.el(grid, 'p6-stack'),
			r = U.el(grid, 'p6-stack');
		U.head(l, 'DATA FIKTIF  /  PUTARAN ' + o.turn);
		U.el(l, 'p6-h', tracks[o.scenario]);
		U.paintMap(
			g,
			s,
			l,
			k,
			(j) => {
				a.idx = j;
				R();
			},
			o.counts,
		);
		U.text(l, 'Angka pada pin adalah laporan simulasi. Warna merah menandai 10 laporan ke atas di dalam game.');
		let card = U.card(
			r,
			regions[k][0],
			o.counts[k] + ' laporan • ' + o.counts.reduce((x, y) => x + y, 0) + ' total',
			'p6-focus',
		);
		const acts = ['Investigasi lapangan', 'Petakan kontak', 'Edukasi warga'];
		o.steps ??= {};
		let step = o.steps[k] || 0;
		U.btn(
			card,
			step === 3 ? 'Intervensi selesai' : acts[step],
			() => {
				o.steps[k] = ++step;
				o.events.unshift(regions[k][0] + ' · ' + acts[step - 1]);
				o.events = o.events.slice(0, 20);
				if (step === 3) {
					o.counts[k] = Math.floor(o.counts[k] * 0.35);
					U.reward(g, 'cluster' + o.scenario + k, 8, 'Misi wilayah selesai');
				}
				R();
			},
			'mint wide',
			'radar',
		).disabled = step === 3;
		U.btn(
			card,
			'Simulasikan satu hari',
			() => {
				o.turn++;
				o.counts = o.counts.map((v, i) => (o.steps[i] === 3 ? Math.max(0, v - 2) : v + ((i + o.turn) % 3)));
				R();
			},
			'glass wide',
			'fast-forward',
		);
		U.select(
			r,
			'Skenario baru',
			tracks.map((n, i) => [i, n]),
			o.scenario,
			(j) => {
				o.scenario = +j;
				o.turn = 1;
				o.zone = [9, 0, 3, 1][+j];
				o.steps = {};
				o.events = [];
				o.counts = regions.map((_, i) => (i === o.zone ? 21 : 1 + ((i * 5 + o.zone) % 9)));
				a.idx = o.zone;
				R();
			},
		);
		U.btn(r, 'Buka GeoHealth · data resmi', () => U.med(g, 'page', 'mgeo'), 'active', 'map');
		U.text(r, 'Data permainan tidak dikirim ke GeoHealth.');
		o.events.slice(0, 5).forEach((line) => U.text(r, line));
	};
	P.light61 = function (c) {
		if (this.settings.eco61 || this.settings.gfx61 === 0) return;
		const s = U.start(this),
			wx = U.weather(this, s);
		c.save();
		if (this.scene.def.indoor) {
			const x = this.offX,
				y = this.offY,
				gr = c.createLinearGradient(x - 130, y, x + 100, y + 100);
			gr.addColorStop(0, '#ffdf9560');
			gr.addColorStop(0.5, '#e6f6ff0a');
			gr.addColorStop(1, '#293f921c');
			c.fillStyle = gr;
			c.beginPath();
			let w = this.scene.W,
				d = this.scene.H;
			for (const [a, b] of [
				[0, 0],
				[w, 0],
				[w, d],
				[0, d],
			])
				c.lineTo(x + isoX(a, b), y + isoY(a, b));
			c.closePath();
			c.clip();
			c.fillRect(0, 0, this.vw, this.vh);
			if ((this.settings.gfx61 ?? 2) > 1) {
				for (const o of this.scene.objects) {
					if (o.def.flat) continue;
					const v = getItemSprite(o.type, !!o.rot, '');
					c.save();
					c.globalAlpha = 0.07;
					c.translate(x + isoX(o.a, o.b), y + isoY(o.a, o.b) + 9);
					c.scale(1, -0.43);
					c.drawImage(v.canvas, -v.ox, -v.oy);
					c.restore();
				}
			}
		} else if (['banjir', 'kabut', 'hujan', 'badai'].includes(wx) && s.sky) {
			c.fillStyle = wx === 'kabut' ? '#d3d2b782' : '#3aa1cf55';
			c.fillRect(0, 0, this.vw, this.vh);
		}
		if(!this.scene.def.indoor && !this.settings.calm && (this.wx?.rain>.18||wx==='hujan'||wx==='badai')){
            const time=this.anim;
            for(let j=0;j<24;j++){
              const x=(j*67+this.offX+2000)%this.vw, y=(j*127+this.offY+2000)%this.vh;
              const r=(time*1.45+j*.39)%1;
              c.fillStyle='rgba(172,224,249,.16)';
              c.fillRect(x-6,y,12,2);
              c.fillStyle='rgba(235,252,255,'+((1-r)*.7)+')';
              c.fillRect(x-r*6,y-r*2,2,1);c.fillRect(x+r*6,y-r*2,2,1);
            }
        }
        if (wx === 'padam' || wx === 'malam') {
			c.fillStyle = '#07113888';
			c.fillRect(0, 0, this.vw, this.vh);
		}
		c.restore();
	};
	P.person61 = function (c, ch, L, spr, x, y, player) {
		const calm = this.settings.eco61 || this.settings.calm,
			action = player && this.busy,
			side = ch.dir === 'left' ? -1 : 1;
		if (!calm) {
			c.save();
			c.globalAlpha = 0.13;
			c.translate(x, y);
			c.transform(1, 0, Math.cos(this.st.time / 440) * 0.42, -0.33, 0, 0);
			c.drawImage(spr.canvas, -9, -27);
			c.restore();
		}
		const cough = !calm && !player && L.sick && Math.sin(this.anim * 3 + (ch.id || 1)) > 0.86;
		c.drawImage(spr.canvas, x - 9, y - 27 + (cough ? 1 : 0));
		if (cough) {
			c.fillStyle = L.skin || '#efc49a';
			c.fillRect(x + 1, y - 15, 4, 3);
			c.fillStyle = '#e6ffff';
			c.fillRect(x + 7, y - 16, 2, 1);
		}
		if (action) {
			c.fillStyle = '#fcfaf1';
			c.fillRect(x + side * 4 - 2, y - 12, 6, 7);
			c.fillStyle = '#167a99';
			c.fillRect(x + side * 4 - 1, y - 11 + (Math.floor(this.anim * 7) % 5), 4, 1);
		}
		if (player && this.st.six?.badge) {
			c.fillStyle = this.st.six.badge;
			c.fillRect(x - 4, y - 11, 3, 2);
		}
	};
}
