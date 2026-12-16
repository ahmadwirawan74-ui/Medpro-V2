/* ===================================================================
 * 98b — PIXEL CLINIC 5 (MedPro 5.11): POLESAN VISUAL
 *   Bayangan kontak lembut di bawah semua benda (cahaya dari kiri atas),
 *   lantai rumah sakit berkilau saat bersih, debu cahaya di dekat jendela.
 *   Garis tepi selektif & sorot tepi sprite: lihat polishOutline (01_util).
 * =================================================================== */
{
  const P = PixelClinicGame.prototype;

  /** Lapisan lantai: bayangan benda → noda/kotoran (98d) → kilau lantai bersih. */
  P.drawFloorFx = function (ctx) {
    const sc = this.scene;
    if (!sc) return;
    const ox = this.offX;
    const oy = this.offY;
    const vw = this.vw;
    const vh = this.vh;
    const indoor = !!sc.def.indoor;
    ctx.save();
    ctx.fillStyle = indoor ? 'rgba(30,18,44,0.15)' : 'rgba(22,30,18,0.18)';
    ctx.beginPath();
    let n = 0;
    for (const o of sc.objects) {
      const def = o.def;
      if (def.flat || def.noShadow || def.wallItem) continue;
      const bld = !!def.building;
      const e = bld ? 0.12 : 0.05;
      const len = bld ? 0.9 : Math.min(0.42, (def.h || 30) / 140);
      let a0 = o.a - e + 0.06;
      let a1 = o.a + o.w + e + len;
      let b0 = o.b - e;
      let b1 = o.b + o.d + e + len * 0.3;
      if (indoor) {
        a1 = Math.min(a1, sc.W);
        b1 = Math.min(b1, sc.H);
        a0 = Math.max(a0, 0);
        b0 = Math.max(b0, 0);
      }
      const x0 = ox + isoX(a0, b1);
      const x1 = ox + isoX(a1, b0);
      const y0 = oy + isoY(a0, b0, 0);
      const y1 = oy + isoY(a1, b1, 0);
      if (x1 < -8 || x0 > vw + 8 || y1 < -8 || y0 > vh + 8) continue;
      ctx.moveTo(ox + isoX(a0, b0), y0);
      ctx.lineTo(ox + isoX(a1, b0), oy + isoY(a1, b0, 0));
      ctx.lineTo(ox + isoX(a1, b1), y1);
      ctx.lineTo(ox + isoX(a0, b1), oy + isoY(a0, b1, 0));
      ctx.closePath();
      n++;
    }
    if (n) ctx.fill();
    ctx.restore();
    if (this.drawDirt) this.drawDirt(ctx);
    if (indoor && this.settings.weatherFx !== false && !this.root.classList.contains('pcl-calm')) {
      // debu cahaya: titik terang melayang pelan di siang hari dekat dinding berjendela
      const ph = this.phase;
      if (ph === 'pagi' || ph === 'siang' || ph === 'sore') {
        const t = this.anim;
        for (let i = 0; i < 10; i++) {
          const a = ((i * 1.7 + t * 0.05 * (1 + (i % 3))) % (sc.W - 1)) + 0.5;
          const b = 0.6 + ((i * 0.9) % 1.4);
          const z = 18 + ((i * 7 + t * (2 + (i % 4))) % 34);
          const k = 0.25 + 0.25 * Math.sin(t * 1.3 + i);
          ctx.fillStyle = 'rgba(255,246,214,' + k.toFixed(2) + ')';
          ctx.fillRect(Math.round(ox + isoX(a, b)), Math.round(oy + isoY(a, b, z)), 1, 1);
        }
      }
    }
    if (sc.def.hospital && this.roomClean) {
      // kilau lantai bersih: beberapa titik cahaya yang berkedip pelan
      const c = this.roomClean(sc.id);
      if (c >= 0.85) {
        const t = this.anim;
        for (let i = 0; i < 6; i++) {
          const ph = (t * 0.35 + i * 0.37) % 1;
          if (ph > 0.35) continue;
          const a = ((i * 3.7 + 1.3) % (sc.W - 1)) + 0.5;
          const b = ((i * 2.3 + 2.1) % (sc.H - 1)) + 0.5;
          const x = Math.round(ox + isoX(a, b));
          const y = Math.round(oy + isoY(a, b, 0));
          const k = Math.sin((ph / 0.35) * Math.PI);
          ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * k).toFixed(2) + ')';
          ctx.fillRect(x, y - 1, 1, 3);
          ctx.fillRect(x - 1, y, 3, 1);
        }
      }
    }
  };
}
