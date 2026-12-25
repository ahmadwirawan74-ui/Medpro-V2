/* ===================================================================
 * 98zf — TAMPILAN PETUALANGAN untuk panel lama: emoji dan ikon garis diganti lambang piksel buatan sendiri.
 * Hanya mengubah gambar. Teks, tombol, dan cara main tidak berubah, dan Pengaturan → Tampilan game → Lama mengembalikan semuanya.
 * =================================================================== */
{
	const P = PixelClinicGame.prototype;
	let R = null; // jembatan rs selama tampilan Petualangan aktif
	const IKON = {}; // nama ikon Lucide → lambang piksel
	for (const b of 'layar activity monitor tv radar|ambulans ambulance|kembali arrow-left undo undo-2|kanan arrow-right play fast-forward arrow-up-right|medali award medal|bintang badge star|cuci bath|petir battery bolt|ranjang bed|lonceng bell|awas biohazard triangle|tulang bone|buku book book-open|kotak box|nalar brain|koper briefcase-medical cross|bus bus|rencana calculator clipboard-list|kalender calendar calendar-days|toga cap graduation-cap|mobil car|kucing cat|grafik chart-column|grafiknaik chart-no-axes-combined|cek check|merah circle-stop|jam clock timer|awan cloud-sun|laptop code|kopi coffee|koin coins|pintu door-open|unggah download|otot dumbbell|telinga ear|penghapus eraser|mata eye|pabrik factory|pusaran fan|film film scan-line|ikan fish|bendera flag|bunga flower|kaki footprints|foto frame|gim gamepad-2|hadiah gift|kacamata glasses|globe globe|palu hammer|jantung heart-pulse|hati heart|rs hospital school|rumah house|tanya info|kartu layers|menu layout-grid menu|ujian list-ordered scroll summary|target locate-fixed|gembok lock|surat mail|kotakpos mailbox|pin map-pin navigation|peta map|bicara message-circle message-square messages-square|mikroskop microscope|bulan moon|gunung mountain|telunjuk mouse pointer|tangan move|bagan network|catatan notebook-pen|kuas paintbrush|ponsel phone phone-call smartphone|nada piano|pil pill|pesawat plane|tambah plus|radio radio|penggaris radius|putar redo-2 rotate-ccw rotate-cw|rute route|simpan save|gunting scissors|cari search|atur settings settings-2 sliders-horizontal|kapal ship|baju shirt wardrobe|tas shopping-bag|sirene siren|sofa sofa|kilau sparkle sparkles|periksa stethoscope|matahari sun|teleskop telescope|penunjang test-tubes|sampah trash|daun trees|piala trophy|orang user-round|keluarga users|suara volume-1 volume-2|uang wallet|padi wheat|tutup x'.split('|')) {
		const [n, ...L] = b.split(' ');
		for (const x of L) IKON[x] = n;
	}
	const ikonAsli = pc6.icon;
	pc6.icon = function (parent, name) {
		if (!R || !IKON[name]) return ikonAsli.call(this, parent, name);
		const i = this.el(parent, 'p6-icon', null, 'span');
		const g = h('i', 'rs-lb');
		g.style.backgroundImage = 'url(' + R.lambang(IKON[name]) + ')';
		i.append(g);
		return i;
	};
	/** Dipanggil saat tampilan berganti: mulai atau berhenti mengganti emoji. */
	P.temaRs = function (nyala) {
		if (this._emojiRs) this._emojiRs();
		R = nyala ? PCL_BRIDGE.rs : null;
		this._emojiRs = null;
		if (!R) return;
		const henti = R.awasiEmoji(this.root);
		// tepi bawah baris angka → letak tombol Jaga/Peta; barisnya bisa satu, dua, atau tiga tergantung lebar layar
		const angka = this.hud.querySelector('.pcl-hud-stats');
		const ukur = new ResizeObserver(() => {
			const a = angka.getBoundingClientRect();
			if (a.height) this.root.style.setProperty('--rs-hudb', Math.round(a.bottom - this.root.getBoundingClientRect().top) + 'px');
		});
		ukur.observe(angka);
		ukur.observe(this.root);
		this._emojiRs = () => {
			henti();
			ukur.disconnect();
			this.root.style.removeProperty('--rs-hudb');
		};
	};
	const buang = P.destroy;
	P.destroy = function () {
		if (this._emojiRs) this._emojiRs();
		this._emojiRs = null;
		R = null;
		return buang.apply(this, arguments);
	};
}
