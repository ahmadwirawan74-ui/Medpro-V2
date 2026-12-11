/* ===================================================================
 * 11c — KEHIDUPAN DUNIA (5.0): emote di atas kepala, aktivitas pasien
 *       saat menunggu (batuk, kipas, main HP, baca koran, terkantuk),
 *       balon anak, dokter menggeliat bila lama diam, staf bersenandung.
 * =================================================================== */

const EMOTE_ICON = { excl: 'excl', heart: 'heart', note: 'music', sweat: 'sweat', fever: 'thermo', zz: 'zzz', q: 'question', star: 'star', pain: 'angry', dots: 'dots', check: 'check', coin: 'coin', rain: 'rain' };
const PAIN_ICONS = { stomach: 1, bone: 1, wound: 1, brain: 1, angry: 1 };

/** Pilih "kegiatan" pasien saat menunggu di kursi (dipanggil saat pasien dibuat). */
function patientPropFor(pt) {
  const L = pt.look;
  if (L.build === 'child') return '';
  const r = Math.random();
  if (L.sick === 'fever' && r < 0.45) return 'kipas';
  if (pt.age >= 60) return r < 0.3 ? 'koran' : '';
  if (r < 0.3) return 'hp';
  if (r < 0.42) return 'koran';
  return '';
}

/** Gambar balon anak: (hx, hy) = posisi tangan di layar. */
function drawBalloon(ctx, hx, hy, col, t, seed) {
  const bx = Math.round(hx + 5 + Math.sin(t * 1.3 + seed) * 1.2);
  const by = Math.round(hy - 19 + Math.sin(t * 2.1 + seed) * 1.5);
  // tali
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const steps = 10;
  for (let i = 1; i < steps; i++) {
    const k = i / steps;
    const x = Math.round(hx + (bx - hx) * k + Math.sin(k * 3.1 + t * 2 + seed) * 0.8);
    const y = Math.round(hy + (by + 4 - hy) * k);
    ctx.fillRect(x, y, 1, 1);
  }
  // badan balon
  const D = shade(col, -0.28);
  ctx.fillStyle = OUTLINE_COL;
  ctx.fillRect(bx - 2, by - 4, 5, 1);
  ctx.fillRect(bx - 3, by - 3, 7, 5);
  ctx.fillRect(bx - 2, by + 2, 5, 1);
  ctx.fillRect(bx - 1, by + 3, 3, 1);
  ctx.fillStyle = col;
  ctx.fillRect(bx - 2, by - 3, 5, 5);
  ctx.fillRect(bx - 1, by + 2, 3, 1);
  ctx.fillStyle = D;
  ctx.fillRect(bx + 1, by - 1, 1, 3);
  ctx.fillRect(bx, by + 2, 2, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(bx - 1, by - 2, 1, 2);
  ctx.fillStyle = D;
  ctx.fillRect(bx, by + 4, 1, 1);
}

Object.assign(PixelClinicGame.prototype, {
  /* ---------- Emote ---------- */
  emote(ref, kind, dur) {
    if (!ref || !EMOTE_ICON[kind]) return;
    const list = this.emotes || (this.emotes = []);
    for (let i = list.length - 1; i >= 0; i--) if (list[i].ref === ref) list.splice(i, 1);
    list.push({ ref, kind, t: 0, dur: dur || 1.8 });
    if (list.length > 24) list.shift();
  },
  emoteOf(ref) {
    const l = this.emotes;
    if (!l) return null;
    for (const e of l) if (e.ref === ref) return e;
    return null;
  },
  emoteAnchor(ref) {
    const p = this.player;
    if (ref === p) return [isoX(p.a, p.b), isoY(p.a, p.b) - 27, this.scene.id];
    if (ref === this.cat) return [isoX(ref.a, ref.b), isoY(ref.a, ref.b) - 14, ref.scene || 'yard'];
    if (ref.caseId) {
      const [x, y] = this.patientHeadPos(ref);
      return [x, y, ref.scene];
    }
    if (ref.look) return [isoX(ref.a, ref.b), isoY(ref.a, ref.b) - 27, ref.scene];
    return null;
  },
  drawEmotes(ctx) {
    const L = this.emotes;
    if (!L || !L.length || this.decor) return;
    for (const e of L) {
      const an = this.emoteAnchor(e.ref);
      if (!an || an[2] !== this.scene.id) continue;
      if (e.ref.gone) continue;
      const pop = Math.min(1, e.t / 0.16);
      const lift = Math.round((1 - pop) * 4);
      const left = e.dur - e.t;
      ctx.globalAlpha = left < 0.35 ? Math.max(0, left / 0.35) : 1;
      const x = Math.round(an[0] + this.offX);
      const y = Math.round(an[1] + this.offY + lift + Math.sin(this.anim * 4 + e.dur) * 0.6);
      ctx.drawImage(getBubble(EMOTE_ICON[e.kind], null).canvas, x - 7, y - 17);
      ctx.globalAlpha = 1;
    }
  },

  /* ---------- Loop kehidupan ---------- */
  updateEmotes(dt) {
    const L = this.emotes;
    if (!L) return;
    for (let i = L.length - 1; i >= 0; i--) {
      L[i].t += dt;
      if (L[i].t >= L[i].dur) L.splice(i, 1);
    }
  },

  updateLife(dt) {
    const sc = this.scene;
    for (const pt of this.patients) {
      if (pt.gone) continue;
      if (pt.coughT > 0) pt.coughT -= dt;
      if (pt.doze > 0) {
        pt.doze -= dt;
        if (pt.scene === sc.id && Math.random() < dt * 1.2) {
          const [x, y] = this.patientHeadPos(pt);
          this.spawnParticle('zzz', x + 4, y + 2);
        }
      }
      if (pt.state !== 'wait' && pt.state !== 'waitPharm') continue;
      if (pt.lifeT == null) pt.lifeT = rand(2, 7);
      pt.lifeT -= dt;
      if (pt.lifeT > 0) continue;
      pt.lifeT = rand(6, 13);
      if (pt.scene === sc.id) this.patientIdle(pt);
    }
    // staf sesekali bersenandung
    for (const s of this.staff) {
      if (s.scene !== sc.id) continue;
      if (s.lifeT == null) s.lifeT = rand(12, 30);
      s.lifeT -= dt;
      if (s.lifeT <= 0) {
        s.lifeT = rand(22, 45);
        if (s.sayT <= 0) this.emote(s, Math.random() < 0.75 ? 'note' : 'heart', 1.6);
      }
    }
    this.updatePlayerIdle(dt);
  },

  patientIdle(pt) {
    const L = pt.look;
    const c = PCL_CASE_BY_ID[pt.caseId];
    const icon = c ? c.icon : '';
    const r = Math.random();
    if (L.sick === 'flu' || icon === 'flu' || L.mask) {
      if (r < 0.75) return this.cough(pt);
    }
    if (L.sick === 'fever' || icon === 'thermo') {
      if (r < 0.55) return this.emote(pt, 'fever', 1.6);
    }
    if (L.sick === 'tired' || pt.age >= 62) {
      if (r < 0.55) {
        pt.doze = rand(3, 5);
        return;
      }
    }
    if (PAIN_ICONS[icon]) {
      if (r < 0.55) return this.emote(pt, 'sweat', 1.6);
    }
    if (pt.child) {
      if (r < 0.6) return this.emote(pt, 'note', 1.5);
      return;
    }
    if (pt.prop === 'hp' && r < 0.25) this.emote(pt, 'dots', 1.4);
  },

  cough(pt) {
    pt.coughT = 0.55;
    const [x, y] = this.patientHeadPos(pt);
    const n = pt.look.mask ? 2 : 4;
    for (let i = 0; i < n; i++) this.spawnParticle('puff', x + rand(-2, 2), y + 11 + rand(-1, 1));
  },

  /** Frame duduk pasien: terkantuk (mata terpejam), batuk (badan terguncang), kedip. */
  seatFrame(pt) {
    if (!pt) return 0;
    if (pt.doze > 0) return 5;
    if (pt.coughT > 0) return Math.floor(pt.coughT * 14) % 2 ? 4 : 0;
    return (this.anim + pt.bob) % 4.3 > 4.15 ? 5 : 0;
  },

  /** Properti di tangan pasien yang duduk + balon anak. ox/oy = pojok kiri-atas sprite. */
  drawSeatProps(ctx, pt, ox, oy, frame) {
    const L = pt.look;
    const kid = L.build === 'child';
    const bob = frame === 4 ? 1 : 0;
    const tY = (kid ? 17 : 13) + bob;
    const hy = (kid ? 7 : 3) + bob;
    if (L.balloon) drawBalloon(ctx, ox + 14, oy + tY + 4, L.balloon, this.anim, pt.bob);
    const R = (x, y, w, hh, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y, w, hh);
    };
    switch (pt.prop) {
      case 'hp': {
        R(7, tY + 3, 4, 4, OUTLINE_COL);
        R(8, tY + 4, 2, 2, (this.anim + pt.bob) % 3 > 2.6 ? '#ffffff' : '#9fe8ff');
        R(5, tY + 5, 2, 2, L.skin || '#f7cba6');
        R(11, tY + 5, 2, 2, L.skin || '#f7cba6');
        break;
      }
      case 'koran': {
        R(4, tY + 1, 10, 6, OUTLINE_COL);
        R(5, tY + 2, 8, 4, '#f4f1e8');
        R(9, tY + 2, 1, 4, '#d8d2c2');
        R(6, tY + 3, 2, 1, '#8d8d99');
        R(10, tY + 3, 2, 1, '#e5484d');
        R(6, tY + 4, 2, 1, '#c9c9d3');
        R(10, tY + 4, 2, 1, '#c9c9d3');
        break;
      }
      case 'kipas': {
        const k = Math.floor(this.anim * 5 + pt.bob) % 2;
        const fx = 14;
        const fy = hy + 4 + k;
        R(fx, fy, 1, 5, OUTLINE_COL);
        R(fx + 1, fy - 1 + k, 3, 4, OUTLINE_COL);
        R(fx + 1, fy + k, 2, 2, '#ffd84d');
        R(fx + 1, fy + 2 + k, 2, 1, '#e5484d');
        break;
      }
    }
  },

  /* ---------- Dokter menggeliat / menguap bila lama diam ---------- */
  updatePlayerIdle(dt) {
    const p = this.player;
    if (p.stretchT > 0) {
      p.stretchT -= dt;
      if (p.moving || p.seat || this.busy) p.stretchT = 0;
      return;
    }
    if (p.moving || p.seat || this.busy || this.sleeping || this.carry) return;
    if (p.idleT > 10) {
      p.idleT = -9;
      p.dir = 'down';
      p.stretchT = 1.5;
      const low = this.st.energy < maxEnergy(this.st) * 0.25;
      this.emote(p, low ? 'zz' : Math.random() < 0.5 ? 'note' : 'heart', 1.6);
    }
  },
});
