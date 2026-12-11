/* ===================================================================
 * 14c — FOTO LAYAR (5.0): simpan pemandangan game sebagai PNG ke vault
 *   (folder catatan MedPro/Pixel Clinic) dengan cap hari & jam game.
 *   Tanpa Obsidian (uji mandiri) → diunduh lewat peramban.
 * =================================================================== */

Object.assign(PixelClinicGame.prototype, {
  async takePhoto() {
    if (this._photoBusy || this.title) return;
    this._photoBusy = true;
    try {
      if (this.panel) this.closePanel(true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      this.render();
      const src = this.canvas;
      const W = src.width;
      const H = src.height;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, 0, 0);
      const k = Math.max(1, this.S | 0);
      const label = 'PIXEL CLINIC  HARI ' + this.st.day + '  ' + fmtClock(this.st.time) + (this.wx && this.wx.rain > 0.2 ? '  HUJAN' : '');
      const spr = pixelTextSprite(label, '#ffffff', OUTLINE_COL);
      ctx.globalAlpha = 0.9;
      ctx.drawImage(spr, W - spr.width * k - 6 * k, H - spr.height * k - 5 * k, spr.width * k, spr.height * k);
      ctx.globalAlpha = 1;
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
      if (!blob) throw new Error('kanvas kosong');
      const d = new Date();
      const p2 = (n) => String(n).padStart(2, '0');
      const name = 'Pixel Clinic ' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + '.' + p2(d.getMinutes()) + '.' + p2(d.getSeconds()) + '.png';
      const app = this.opts && this.opts.app;
      if (app && app.vault && app.vault.createBinary) {
        const dir = String(this.opts.photoDir || 'Pixel Clinic').replace(/\/+$/, '');
        if (!app.vault.getAbstractFileByPath(dir)) {
          try {
            await app.vault.createFolder(dir);
          } catch (e) {
            /* sudah ada */
          }
        }
        const path = dir + '/' + name;
        await app.vault.createBinary(path, await blob.arrayBuffer());
        this.lastPhoto = path;
        this.toast('📷 Foto tersimpan: ' + path, 'good');
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        this.lastPhoto = name;
        this.toast('📷 Foto diunduh: ' + name, 'good');
      }
      this.audio.noise(0.05, { freq: 3000, vol: 0.06, filter: 'highpass' });
      this.audio.tone(1200, 0.04, { type: 'square', vol: 0.04, delay: 0.06 });
      if (!this.root.classList.contains('pcl-calm')) {
        const fl = h('div', 'pcl-photo-flash');
        this.root.appendChild(fl);
        setTimeout(() => fl.remove(), 450);
      }
    } catch (e) {
      console.error('[Pixel Clinic] gagal menyimpan foto', e);
      this.toast('Gagal menyimpan foto.', 'bad');
    } finally {
      this._photoBusy = false;
    }
  },
});
