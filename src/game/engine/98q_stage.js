// Panggung piksel untuk percakapan, tim jaga dan persiapan tindakan.
// Gerakan menggunakan bingkai karakter asli dan properti terpisah per tugas.
{
	const U = pc6;
	U.stage61 = function (g, host, mode, pt = null, turn = 0) {
		const cv = U.el(host, 'p6-stage', null, 'canvas');
		cv.width = 264;
		cv.height = 88;
		cv.setAttribute('aria-hidden', 'true');
		const c = cv.getContext('2d');
		c.imageSmoothingEnabled = false;
		const box = (x, y, w, h, k) => {
			c.fillStyle = k;
			c.fillRect(x | 0, y | 0, w, h);
		};
		const item = (id, x, y, h) => {
			const v = getItemSprite(id, false, '').canvas;
			let w = Math.round((v.width * h) / v.height);
			c.drawImage(v, Math.round(x - w / 2), Math.round(y - h), w, h);
		};
		const skin = SKIN_TONES;
		const doctor = g.st.look;
		const nurse = {
			...doctor,
			skin: skin[1],
			hair: HAIR_COLORS[0],
			hairStyle: 'hijab',
			outfit: 'nurse',
			beard: '',
			glasses: false,
		};
		const tech = {
			...doctor,
			skin: skin[2],
			hair: HAIR_COLORS[1],
			hairStyle: 'pendek',
			outfit: 'scrubv',
			beard: '',
			mask: true,
		};
		const emergency = mode === 'team',
			op = mode === 'proc',
			chat = mode === 'talk',
			solo = mode === 'pose';
		const base = makeCanvas(264, 88),
			bg = base.getContext('2d');
		function wall(x, y, w, h, col) {
			bg.fillStyle = col;
			bg.fillRect(x, y, w, h);
		}
		const sky = emergency ? '#abbaeb' : op ? '#8cd7d3' : '#81d5f8',
			wallCol = emergency ? '#aebddb' : op ? '#b2e2d9' : '#c8e8f5';
		wall(0, 0, 264, 60, wallCol);
		for (let i = 0; i < 11; i++) wall(i * 26, 0, 1, 60, '#11357b0b');
		wall(0, 44, 264, 15, '#91aec6');
		wall(0, 46, 264, 4, '#f2fafc');
		for (let j = 0; j < 3; j++)
			for (let i = -1; i < 12; i++) wall(i * 24 + j * 5, 58 + j * 11, 24, 11, (i + j) % 2 ? '#c9d8e5' : '#dfeef5');
		wall(0, 55, 264, 3, '#677e97');
		wall(11, 6, 76, 33, '#8399b3');
		wall(13, 8, 72, 28, sky);
		for (let i = 0; i < 11; i++) {
			let v = ((i * 19) % 14) + 1;
			wall(14 + i * 6, 36 - v, 6, v, '#cedeed');
			wall(16 + i * 6, 37 - v, 2, 2, '#faffff');
		}
		wall(47, 8, 2, 29, '#fff');
		wall(11, 36, 76, 2, '#fff');
		wall(213, 7, 39, 26, '#e7f6ff');
		wall(229, 10, 7, 20, '#f36576');
		wall(222, 17, 21, 6, '#f36576');
		wall(123, 0, 17, 3, '#7793b3');
		wall(106, 3, 50, 3, '#e8f5fe');
		wall(110, 6, 42, 1, '#fff');
		const pose = (L, x, y, dir, t, kind, sz = 1) => {
			let move = kind === 'walk',
				n = move ? Math.floor(t * 6) % 4 : Math.sin(t * 2.1) > 0.97 ? 5 : Math.sin(4 * t) > 0 ? 4 : 0;
			const im = getCharSprite(L, dir, n, '').canvas;
			box(x - 8 * sz, y, 16 * sz, 2, '#24315542');
			c.drawImage(im, (x - 9 * sz) | 0, (y - 27 * sz) | 0, 18 * sz, 30 * sz);
			const side = dir === 'left' ? -1 : 1,
				dx = x + side * 7 * sz,
				dy = y - 10 * sz,
				beat = Math.round(Math.sin(t * 7) * 2);
			if (kind === 'write') {
				box(dx - 4, dy - 5, 9, 12, '#344464');
				box(dx - 3, dy - 4, 7, 10, '#fdf7da');
				for (let i = 0; i < 3; i++) box(dx - 2, dy - 2 + i * 2, 5, 1, '#8eb4be');
				box(dx - 5 + beat, dy + 1, 5, 3, L.skin);
				box(dx - 1 + beat, dy, 2, 5, '#1653a4');
			} else if (kind === 'wave') {
				box(dx - 3, dy - 7 + beat, 5, 9, L.skin);
				box(dx - 4, dy - 8 + beat, 7, 4, L.skin);
			} else if (kind === 'tool') {
				box(dx - 5, dy, 10, 5, '#36c7cd');
				box(dx - 1, dy - 6 + beat, 2, 9, '#f1faff');
				box(dx - 2, dy - 7 + beat, 4, 3, '#447fb2');
			}
		};
		const stamp=g.anim;
        const draw = (t) => {
			c.drawImage(base, 0, 0);
			const r = (t * 0.9) % 6,
				stage = Math.floor(t / 2) % 3;
			if(mode==='exam62'){
                const sec=g.settings.calm||g.settings.eco61?1.2:clamp(t-stamp,0,3.4);
                const dx=Math.round(69+55*Math.min(1,sec*1.45));
                item('cabinet_med',35,74,46);item('monitor_cart',222,77,44);
                pose(pt.look,158,77,'left',t,'idle',2);
                pose(doctor,dx,77,'right',t,sec<.7?'walk':sec>2.9?'write':'idle',2);
                if(sec>=.65&&sec<2.9){
                   const text=(turn.name+' '+turn.tech).toLowerCase();
                   const target=/mata|pupil|telinga|kepala|mulut|hidung|suhu/.test(text)?42:/abdomen|perut|hepar/.test(text)?60:/kaki|lutut|patela/.test(text)?70:53;
                   const y=target+Math.round(Math.sin(sec*7)*1.6);
                   box(133,y,13,5,'#e6eef9');box(144,y,6,4,'#dcac86');
                   if(/ausk|jantung|napas|nafas|paru|bunyi/.test(text)){
                      box(130,49,2,16,'#203951');box(130,64,22,2,'#203951');box(150,y,2,15,'#203951');box(148,y,6,6,'#2a7393');
                   }else if(/tekanan|tensi/.test(text)){
                      box(146,51,12,8,'#225b87');box(139,57,9,2,'#24364e');
                   }else if(target===42){box(137,41,11,4,'#233951');box(148,41,7,4,'#fff2a0')}
                   else {box(147,y-1,6,5,'#87dfdf')}
                }
                return;
            }
            if(mode==='lab62'){
                item('lab_bench',44,76,47);item('analyzer_hema',202,77,57);
                const sample=pt.e61.samples.find(x=>!x.received);
                const progress=!sample?0:clamp(1-(sample.end-Date.now())/8000,0,1);
                pose(tech,Math.round(85+78*progress),78,'right',t,sample&&progress<1?'walk':'idle',2);
                box(42,81,176,4,'#aec2ce');box(42,81,Math.round(progress*176),4,'#087e70');
                box(98+78*progress,49,5,12,'#f9feff');box(98+78*progress,54,5,7,'#ba4450');
                return;
            }
            if (solo) {
				item('plant', 28, 74, 40);
				item('study_desk', 218, 80, 49);
				pose(doctor, 132, 84, ['down', 'left', 'up', 'right'][turn], t, 'idle', 3);
				if (g.st.six.badge && turn === 0) box(120, 49, 7, 6, g.st.six.badge);
				return;
			}
			item(op ? 'sink' : 'plant', 21, 73, 32);
			if (chat) {
				item('scale_height', 242, 75, 47);
				pose(doctor, 93, 77, 'right', t, stage === 0 ? 'wave' : 'write', 2);
				pose(pt.look, 171, 77, 'left', t + 0.8, stage === 1 ? 'wave' : 'idle', 2);
				let x = stage === 1 ? 139 : 119;
				box(x - 1, 12, 23, 11, '#6c88ac');
				box(x, 11, 21, 11, 'white');
				box(x + 2, 22, 3, 2, 'white');
				for (let j = 0; j < 3; j++) box(x + 4 + 5 * j, 16 - (j === Math.floor(t * 3) % 3 ? 2 : 0), 3, 3, '#3362c2');
			} else {
				item('monitor_cart', 65, 70, 49);
				item(emergency ? 'crash_cart' : 'iv_pole', qpos(r), 72, 40);
				pose(
					tech,
					198 + Math.round(Math.sin(t * 0.9) * 13),
					66,
					Math.cos(t * 0.9) > 0 ? 'right' : 'left',
					t,
					'walk',
				);
				pose(nurse, 149, 54, 'left', t, op ? 'tool' : 'write');
				item(emergency ? 'brankar' : 'exam_bed', 128, 81, 47);
				pose(doctor, 94, 78, 'right', t, op ? 'tool' : 'write', 2);
				if (emergency) {
					box(0, 0, 264, 3, Math.sin(t * 6) > 0.2 ? '#fb5862' : '#b04364');
					box(60, 35, 2 + (Math.floor(t * 6) % 7), 1, '#4affaf');
				}
			}
		};
		function qpos(r) {
			return emergency ? 230 - Math.max(0, Math.round(9 * (1 - r))) : 236;
		}
		draw(0);
		if (g.settings.calm || g.settings.eco61) return;
		if (pt) {
			if (g.panel?.id === 'emr') g.panel.stage61 = draw;
		} else g.paint61 = draw;
	};
}
