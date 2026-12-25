/* ===================================================================
 * 98zg — LAYAR JUDUL tampilan Petualangan.
 * Sejak 6.1 game langsung masuk ke ruang jaga. Di sini layar judul kembali seperti 6.0: ruangan terakhir tetap terlihat di belakang papan nama,
 * dan permainan baru dimulai dari rumah dokter. Tampilan Lama tetap langsung masuk seperti 9.1.
 * =================================================================== */
{
	const P = PixelClinicGame.prototype;
	const asli = { showTitle: P.showTitle, startFromTitle: P.startFromTitle, updateCamera: P.updateCamera, openIntro: P.openIntro };
	/** Layar judul tampil kecuali dimatikan di Pengaturan atau memakai tampilan Lama. */
	P.adaJudulRs = function () {
		return this.rsGaya() && this.setRs().judul !== false;
	};
	P.showTitle = function () {
		this.kulitRs();
		if (!this.adaJudulRs()) return asli.showTitle.apply(this, arguments);
		this.siapkan61();
		const baru = !this.st.started;
		if (this._judulRs && baru) return this.mulaiBaruRs(); // sesudah "Main baru" dikonfirmasi: langsung bermain, tidak kembali ke judul
		this._judulRs = true;
		if (this.title) this.title.remove();
		const R = PCL_BRIDGE.rs;
		const w = h('div', 'pcl-title rs-judul');
		const kotak = h('div', 'rs-judul-kotak');
		const papan = h('div', 'rs-judul-papan');
		papan.append(h('b', null, 'Pixel Hospital'), h('span', null, 'Simulasi dokter MedPro'));
		const menu = h('div', 'rs-judul-menu');
		const tombol = (nama, teks, ket, fn, kelas) => {
			const b = this.btn('', 'rs-judul-tbl' + (kelas ? ' ' + kelas : ''), fn);
			const i = h('i', 'rs-lb');
			i.style.backgroundImage = 'url(' + R.lambang(nama) + ')';
			const t = h('span', 'rs-judul-teks');
			t.append(h('b', null, teks));
			if (ket) t.append(h('small', null, ket));
			b.replaceChildren(i, t);
			menu.append(b);
			return b;
		};
		const pt = this.pasienRs();
		if (baru) tombol('rumah', 'Mulai bermain', 'Dari rumah dokter di Kota Sentosa', () => this.mulaiBaruRs(), 'pcl-btn-ok');
		else tombol('rumah', 'Lanjutkan', 'Hari\u00a0' + this.st.day + ' · ' + this.scene.def.name + ' · ' + FAC_TIERS[this.st.fac.tier].name + ' · Lv\u00a0' + this.st.level, () => this.startFromTitle(), 'pcl-btn-ok');
		if (pt && pt.rs.enc) tombol('bicara', 'Lanjutkan konsultasi', pt.name + ' menunggu di poli', () => { this.startFromTitle(); this.mulaiRs(pt.rs.id, true); });
		tombol('periksa', 'Konsultasi pasien', 'Dari anamnesis sampai pemantauan', () => this.menuRs());
		tombol('toga', 'Skills Lab', 'Latihan tiap alat pemeriksaan', () => this.menuRs('lab'));
		const bawah = h('div', 'rs-judul-bawah');
		bawah.append(this.btn('Pengaturan', '', () => this.openSettings()));
		if (!baru) bawah.append(this.btn('Main baru', '', () => this.askNewGame()));
		menu.append(bawah);
		kotak.append(papan, menu);
		w.append(kotak);
		this.title = w;
		this.root.classList.add('rs-judul-on');
		this.cam.init = false;
		this.layer.append(w);
		this.updateContextBar();
	};
	P.startFromTitle = function () {
		this.root.classList.remove('rs-judul-on');
		return asli.startFromTitle.apply(this, arguments);
	};
	P.mulaiBaruRs = function () {
		if (this.title) this.startFromTitle();
		else if (!this.st.started) {
			this.st.started = true;
			this.openIntro();
			this.requestSave();
		}
	};
	/** Selamat datang versi ringkas; penjelasan lengkap tetap ada di Menu → Bantuan. */
	P.openIntro = function () {
		if (!this.rsGaya()) return asli.openIntro.apply(this, arguments);
		this.openPanel('intro', 'Selamat datang, Dokter!', 'heart', (b) => {
			b.append(h('p', 'pcl-p', 'Ini rumahmu di Kota Sentosa. Klinik tempatmu bekerja ada di ujung jalan.'));
			const ul = h('ul', 'pcl-list');
			for (const t of [
				'Keluar lewat keset pintu, lalu ikuti trotoar ke barat sampai Klinik. Naik ojek dari halte juga bisa.',
				'Pasien mendaftar dan duduk di Lobi. Di Poli Umum, panggil mereka dari Meja Dokter.',
				'Tidak ada batas waktu tunggu. Yang dinilai ketepatan pemeriksaan, diagnosis, resep, dan disposisi.',
				'Ingin langsung memeriksa pasien? Buka Menu, lalu Pixel Hospital.',
			]) ul.append(h('li', null, t));
			b.append(ul, h('p', 'pcl-p pcl-muted', this.touchDetected ? 'Geser pad arah di kiri bawah untuk berjalan, tombol A untuk aksi, atau ketuk benda langsung.' : 'WASD atau panah untuk berjalan, E untuk aksi, atau klik benda langsung. Esc membuka menu.'));
			const r = h('div', 'pcl-row pcl-end');
			r.append(this.btn('Ayo mulai!', 'pcl-btn-ok', () => this.closePanel()));
			b.append(r);
		});
	};
	/** Di layar judul ruangan digeser ke bagian yang tidak tertutup papan. */
	P.updateCamera = function (dt) {
		if (!this.title || !this.root.classList.contains('rs-judul-on')) return asli.updateCamera.apply(this, arguments);
		const sc = this.scene, luas = sc.W > 20, p = this.player, lebar = this.root.clientWidth > this.root.clientHeight * 1.05;
		this.title.classList.toggle('tegak', !lebar);
		const x = luas ? isoX(p.a, p.b) : isoX(sc.W / 2, sc.H / 2), y = luas ? isoY(p.a, p.b) - 16 : isoY(sc.W / 2, sc.H / 2) - sc.def.wallH / 2 + 6;
		this.viewCY = this.vh * (lebar ? 0.54 : 0.45);
		this.cam.x = x - (lebar ? Math.min(this.vw * 0.2, 170) : 0);
		this.cam.y = y;
		this.cam.init = true;
	};
}
