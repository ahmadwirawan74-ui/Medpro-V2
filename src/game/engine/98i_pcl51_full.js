/* ===================================================================
 * 98i — PIXEL CLINIC 5.1 (MedPro 5.12): LAYAR PENUH & HUD RINGKAS
 *   • Tombol ⛶ (atau tombol F): game menutupi seluruh layar — bilah judul
 *     tab, bilah navigasi bawah Obsidian HP & panel samping tidak lagi
 *     menutupi. Bila perangkat mengizinkan, status bar HP ikut disembunyikan
 *     (Fullscreen API); bila tidak, tetap menutupi seluruh jendela Obsidian.
 *   • Tombol 👁 (atau H): HUD ringkas — sembunyikan chip & tombol yang jarang
 *     dipakai agar layar HP lega (energi, jam, menu & layar penuh tetap ada).
 *   • Opsi "Layar penuh otomatis" di Pengaturan; tombol "Main layar penuh"
 *     di halaman Pixel Clinic MedPro.
 * =================================================================== */
ICONS.full = ['kkkk.kkkk', 'kwwk.kwwk', 'kwk...kwk', 'kk.....kk', '.........', 'kk.....kk', 'kwk...kwk', 'kwwk.kwwk', 'kkkk.kkkk'];
ICONS.unfull = ['..kk.kk..', '..kw.wk..', 'kkkw.wkkk', 'kwww.wwwk', '.........', 'kwww.wwwk', 'kkkw.wkkk', '..kw.wk..', '..kk.kk..'];
ICONS.hudmin = ['.........', '..kkkkk..', '.kwwwwwk.', 'kwwkkkwwk', 'kwkbbkwwk', 'kwwkkkwwk', '.kwwwwwk.', '..kkkkk..', '.........'];

/** Game yang sedang layar penuh (paling banyak satu). */
let PCL_FULL_GAME = null;

{
  const P = PixelClinicGame.prototype;

  const _bd = P.buildDOM;
  P.buildDOM = function () {
    _bd.apply(this, arguments);
    const btns = this.hud && this.hud.querySelector('.pcl-hud-btns');
    if (!btns) return;
    this.bHudMin = this.hudBtn('hudmin', 'HUD ringkas (H)', () => this.toggleHudMin());
    this.bFull = this.hudBtn('full', 'Layar penuh (F)', () => this.toggleFull());
    for (const b of [this.bHudMin, this.bFull, this.bMenu]) if (b) b.classList.add('pcl-hbtn-keep');
    btns.insertBefore(this.bFull, this.bMenu || null);
    btns.insertBefore(this.bHudMin, this.bFull);
    if (this.settings && this.settings.hudMin) {
      this.root.classList.add('pcl-hud-min');
      this.setHudIcon(this.bHudMin, 'eye');
    }
  };

  P.toggleHudMin = function (on) {
    const want = on == null ? !this.root.classList.contains('pcl-hud-min') : !!on;
    this.root.classList.toggle('pcl-hud-min', want);
    this.settings.hudMin = want;
    this.setHudIcon(this.bHudMin, want ? 'eye' : 'hudmin');
    if (this.bHudMin) this.bHudMin.title = want ? 'Tampilkan HUD lengkap (H)' : 'HUD ringkas (H)';
    this.requestSave();
  };

  P.toggleFull = function (on) {
    const want = on == null ? !this._full : !!on;
    if (want === !!this._full || !this.root) return;
    const root = this.root;
    const doc = root.ownerDocument || document;
    if (want) {
      if (PCL_FULL_GAME && PCL_FULL_GAME !== this) PCL_FULL_GAME.toggleFull(false);
      PCL_FULL_GAME = this;
      this._full = true;
      this._fullHome = root.parentNode;
      this._fullNext = root.nextSibling;
      // pindah ke <body>: menutupi bilah tab, navigasi bawah & panel samping Obsidian
      doc.body.appendChild(root);
      root.classList.add('pcl-full');
      doc.body.classList.add('pcl-full-on');
      this._fsApi = false;
      try {
        const req = root.requestFullscreen || root.webkitRequestFullscreen;
        if (req) {
          const r = req.call(root, { navigationUI: 'hide' });
          this._fsApi = true;
          if (r && r.catch) r.catch(() => (this._fsApi = false));
        }
      } catch (e) {
        this._fsApi = false;
      }
      if (!this._fsHandler) {
        this._fsHandler = () => {
          const fe = doc.fullscreenElement || doc.webkitFullscreenElement;
          // keluar dari layar penuh sistem (gestur kembali / Esc) → keluar juga dari mode layar penuh game
          if (!fe && this._full && this._fsApi) this.toggleFull(false);
          else this.resize(true);
        };
        doc.addEventListener('fullscreenchange', this._fsHandler);
        doc.addEventListener('webkitfullscreenchange', this._fsHandler);
      }
      if (!this.settings.fullTipDone) {
        this.settings.fullTipDone = true;
        this.toast('Layar penuh aktif. Ketuk ⛶ (atau tombol F) untuk keluar; 👁 untuk HUD ringkas.');
      }
    } else {
      this._full = false;
      if (PCL_FULL_GAME === this) PCL_FULL_GAME = null;
      try {
        const fe = doc.fullscreenElement || doc.webkitFullscreenElement;
        if (fe) {
          const ex = doc.exitFullscreen || doc.webkitExitFullscreen;
          const r = ex && ex.call(doc);
          if (r && r.catch) r.catch(() => {});
        }
      } catch (e) {
        /* abaikan */
      }
      root.classList.remove('pcl-full');
      doc.body.classList.remove('pcl-full-on');
      const home = this._fullHome;
      if (home && home.isConnected) home.insertBefore(root, this._fullNext && this._fullNext.parentNode === home ? this._fullNext : null);
      else if (this.host && this.host.isConnected) this.host.appendChild(root);
      else if (root.parentNode) root.parentNode.removeChild(root);
      this._fullHome = null;
      this._fullNext = null;
    }
    this.setHudIcon(this.bFull, want ? 'unfull' : 'full');
    if (this.bFull) this.bFull.title = want ? 'Keluar layar penuh (F)' : 'Layar penuh (F)';
    this.settings.lastFull = want;
    this.requestSave();
    this.resize(true);
    setTimeout(() => this.running && this.resize(true), 150);
    setTimeout(() => this.running && this.resize(true), 500);
    try {
      root.focus({ preventScroll: true });
    } catch (e) {
      /* abaikan */
    }
  };

  /* tutup game saat layar penuh → kembalikan dulu ke tempat asal */
  const _destroy = P.destroy;
  P.destroy = function () {
    try {
      if (this._full) this.toggleFull(false);
      const doc = (this.root && this.root.ownerDocument) || document;
      if (this._fsHandler) {
        doc.removeEventListener('fullscreenchange', this._fsHandler);
        doc.removeEventListener('webkitfullscreenchange', this._fsHandler);
        this._fsHandler = null;
      }
    } catch (e) {
      /* abaikan */
    }
    return _destroy.apply(this, arguments);
  };

  /* membuka halaman MedPro dari dalam game → keluar layar penuh agar halaman terlihat */
  if (typeof mpOpen === 'function') {
    const _mpOpen = mpOpen;
    mpOpen = function () {
      if (PCL_FULL_GAME) PCL_FULL_GAME.toggleFull(false);
      return _mpOpen.apply(this, arguments);
    };
  }

  /* tombol F = layar penuh, H = HUD ringkas */
  const _key = P.onKey;
  P.onKey = function (e, down) {
    if (down && !this.title && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && (/input|textarea|select/i.test(e.target.tagName || '') || e.target.isContentEditable))) {
      if (e.code === 'KeyF' && !this.decor) {
        this.toggleFull();
        e.preventDefault();
        return;
      }
      if (e.code === 'KeyH' && !this.decor && !this.panel) {
        this.toggleHudMin();
        e.preventDefault();
        return;
      }
    }
    return _key.call(this, e, down);
  };

  /* layar penuh otomatis + tips sekali untuk layar sempit */
  const _sft = P.startFromTitle;
  P.startFromTitle = function () {
    const r = _sft.apply(this, arguments);
    try {
      const narrow = this.root.classList.contains('pcl-narrow') || this.touchDetected;
      if (this.settings.autoFull && narrow && !this._full) this.toggleFull(true);
      else if (narrow && !this._full && !this.settings.fullTipShown) {
        this.settings.fullTipShown = true;
        setTimeout(() => this.toast('📱 Tips: ketuk ⛶ di kanan atas untuk layar penuh, 👁 untuk HUD ringkas.'), 2500);
      }
    } catch (e) {
      /* abaikan */
    }
    return r;
  };
}
