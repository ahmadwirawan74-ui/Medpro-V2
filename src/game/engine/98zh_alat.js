/* ===================================================================
 * 98zh — RUANG PRAKTIK MEDPRO (F40): benda di dunia game membuka alat, simulator, dan citra yang sama di tab MedPro.
 * Hanya menambah satu tombol cepat di dekat benda dan satu panel misi. Pasien, benda, energi, waktu, dan simpanan game tidak diubah.
 * Dokter tidak dipindahkan: tab game tetap terbuka, jadi saat kembali posisinya sama.
 * =================================================================== */
{
	const P = PixelClinicGame.prototype, A = () => (PCL_BRIDGE && PCL_BRIDGE.alat12) || null, JARAK = 1.05;
	const pergi = (g, f) => { g.clearKeys(); if (g.player) g.player.path = null; g.requestSave(true); f(); };
	/** Benda terdekat yang punya alat di MedPro. */
	const dekat = (g) => {
		const B = A(), sc = g.scene, p = g.player; if (!B || !sc || !p || g.title || g.decor || g.panel || g.rsK || g.fadeDir || g.busy || g.sleeping) return null; let b = null, s = JARAK;
		for (const o of sc.objects) { if (!B.label(o.type, sc.id)) continue; const d = rectDist(p.a, p.b, o.a, o.b, o.a + o.w, o.b + o.d)[0]; if (d < s) { s = d; b = o; } } return b;
	};
	const tg = P.updateTarget;
	P.updateTarget = function () {
		tg.apply(this, arguments); if (!this.ctxQuick) return; const o = dekat(this), t = o ? o.type : '', b = this._al12; if (!t) { if (b) { b.remove(); this._al12 = null; } return; } if (b && b.isConnected && b.dataset.t === t) return; if (b) b.remove();
		const n = this.btn('MedPro: ' + A().label(t, this.scene && this.scene.id), 'pcl-btn-ctx pcl-btn-quick', () => pergi(this, () => A().buka(t, this.scene && this.scene.id)), 'book'); n.dataset.t = t; this._al12 = n; this.ctxQuick.appendChild(n);
	};
	/** Panel misi delapan ruangan. */
	P.openAlat12 = function () {
		const B = A(); if (!B) return; this.openPanel('alat12', 'Ruang praktik', 'cross', (body) => {
			pc6.text(body, 'Misi dibuka di tab MedPro dengan alat dan citra yang sama. Setiap misi yang selesai memberi 10 koin, sekali saja.');
			const rad = pc6.card(body, 'Radiologi', 'Kasus fiktif dan citra berlisensi'), rr = pc6.row(rad); for (const [t, k] of [['Jaga radiologi', 'rad:R16'], ['Foto toraks', 'citra:XR'], ['CT', 'citra:CT'], ['USG', 'citra:US']]) pc6.btn(rr, t, () => { this.closePanel(true); pergi(this, () => B.citra(k)); }, '', 'book');
			for (const r of B.ruang()) { const n = r.m.filter((m) => m.usai).length, c = pc6.card(body, r.n, n + ' dari ' + r.m.length + ' misi selesai'); for (const m of r.m) pc6.btn(c, (m.usai ? '✓ ' : '') + m.t, () => { this.closePanel(true); pergi(this, () => B.misi(m.k)); }, 'wide' + (m.usai ? ' active' : ''), m.usai ? 'star' : 'door-open'); }
		}, { wide: true });
	};
	const mn = P.openMenu; P.openMenu = function () { mn.apply(this, arguments); if (!A() || !this.panel) return; const g = this.root.querySelector('.pcl-menugrid'); if (g) g.appendChild(this.btn('Ruang praktik', 'pcl-btn-ok', () => { this.closePanel(true); this.openAlat12(); }, 'book')); };
	/** Dipanggil MedPro saat misi selesai. Jumlahnya sudah dihitung satu kali per misi. */
	P.koinMisi12 = function (n) { if (!n || !this.st) return; this.addCoins(n); try { this.toast('+' + n + ' koin dari misi Ruang praktik'); } catch (e) { /* */ } };
	const ds = P.destroy; P.destroy = function () { this._al12 = null; return ds.apply(this, arguments); };
}
