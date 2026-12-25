
/* ===================================================================
 * 11 — RENDER: urutan kedalaman isometrik, karakter, pencahayaan,
 *      gelembung keluhan, partikel, teks mengambang
 * =================================================================== */

function isoSort(items) {
  items.sort((p, q) => p.a0 + p.a1 + p.b0 + p.b1 - (q.a0 + q.a1 + q.b0 + q.b1) || p.z0 - q.z0);
  const n = items.length;
  for (const it of items) {
    it._deps = null;
    it._v = 0;
  }
  for (let i = 0; i < n; i++) {
    const A = items[i];
    for (let j = i + 1; j < n; j++) {
      const B = items[j];
      if (A.wx1 <= B.wx0 || B.wx1 <= A.wx0 || A.wy1 <= B.wy0 || B.wy1 <= A.wy0) continue;
      let aBehind;
      if (A.a1 <= B.a0 + 1e-4) aBehind = true;
      else if (B.a1 <= A.a0 + 1e-4) aBehind = false;
      else if (A.b1 <= B.b0 + 1e-4) aBehind = true;
      else if (B.b1 <= A.b0 + 1e-4) aBehind = false;
      else if (A.z1 <= B.z0) aBehind = true;
      else if (B.z1 <= A.z0) aBehind = false;
      else aBehind = true;
      if (aBehind) (B._deps || (B._deps = [])).push(A);
      else (A._deps || (A._deps = [])).push(B);
    }
  }
  const out = [];
  const visit = (it) => {
    if (it._v) return;
    it._v = 1;
    if (it._deps) for (const d of it._deps) visit(d);
    out.push(it);
  };
  for (const it of items) visit(it);
  return out;
}

/* ---------- Kucing oren ---------- */
function getCatSprite(dir, frame, state) {
  const flip = dir === 'right';
  const key = 'CAT|' + state + '|' + frame + '|' + (flip ? 1 : 0);
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  let cv = makeCanvas(18, 14);
  const ctx = cv.getContext('2d');
  const R = (x, y, w, hh, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, hh);
  };
  const B = '#f0a04b';
  const D = '#c97a2e';
  const Lc = '#ffd8a8';
  const E = '#2b2233';
  if (state === 'sleep') {
    R(3, 7, 10, 5, B);
    R(4, 6, 7, 1, B);
    R(2, 8, 4, 4, B);
    R(2, 6, 2, 2, B);
    R(5, 6, 1, 2, B);
    R(3, 9, 2, 1, E);
    R(6, 7, 1, 2, D);
    R(9, 7, 1, 3, D);
    R(4, 11, 10, 1, D);
    R(12, 9, 2, 3, B);
    R(2, 11, 3, 1, Lc);
  } else if (state === 'walk') {
    const f = frame % 2;
    R(5, 5, 8, 4, B);
    R(1, 3, 5, 5, B);
    R(1, 1, 1, 2, B);
    R(4, 1, 1, 2, B);
    R(2, 5, 1, 1, E);
    R(4, 5, 1, 1, E);
    R(1, 6, 1, 1, '#ff8fb5');
    R(7, 5, 1, 2, D);
    R(10, 5, 1, 2, D);
    R(5, 8, 7, 1, Lc);
    R(13, 2, 1, 4, B);
    R(14, 1, 1, 2, B);
    R(5 + f, 9, 1, 2, B);
    R(7 - f, 9, 1, 2, D);
    R(10 + f, 9, 1, 2, B);
    R(12 - f, 9, 1, 2, D);
  } else {
    R(5, 7, 6, 5, B);
    R(3, 3, 6, 5, B);
    R(3, 1, 1, 2, B);
    R(7, 1, 1, 2, B);
    R(4, 2, 1, 1, '#ff8fb5');
    R(4, 5, 1, 1, E);
    R(7, 5, 1, 1, E);
    R(5, 6, 2, 1, '#ff8fb5');
    R(5, 3, 1, 1, D);
    R(7, 3, 1, 1, D);
    R(5, 8, 2, 4, Lc);
    R(8, 8, 1, 2, D);
    R(10, 9, 1, 2, D);
    R(5, 11, 1, 1, Lc);
    R(7, 11, 1, 1, Lc);
    R(11, 10, 2, 2, B);
    R(12, 7, 1, 4, B);
    if (frame % 2) R(13, 6, 1, 2, B);
    if (state === 'groom') {
      // menjilat bulu: mata terpejam, kaki depan terangkat ke mulut
      R(4, 5, 1, 1, B);
      R(7, 5, 1, 1, B);
      R(3, 5, 2, 1, D);
      R(6, 5, 2, 1, D);
      const up = frame % 2;
      R(4, 7 - up, 2, 3, Lc);
      R(4, 7 - up, 2, 1, B);
      if (up) R(6, 6, 1, 1, '#ff8fb5');
    }
  }
  polishOutline(cv, OUTLINE_COL, { rim: 0.1, low: 0, tint: 0.3 });
  if (flip) cv = flipCanvas(cv);
  s = { canvas: cv };
  SPRITE_CACHE.set(key, s);
  return s;
}

/* ---------- Gelembung keluhan ---------- */
function getBubble(icon, tint) {
  const key = 'BUB|' + icon + '|' + (tint || '');
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  const cv = makeCanvas(15, 16);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(2, 1, 11, 12);
  ctx.fillRect(1, 2, 13, 10);
  ctx.fillRect(6, 13, 3, 1);
  ctx.fillRect(7, 14, 1, 1);
  ctx.fillStyle = '#dfe6ee';
  ctx.fillRect(2, 11, 11, 1);
  ctx.drawImage(iconSprite(icon, tint), 3, 2);
  addOutline(cv, OUTLINE_COL);
  s = { canvas: cv };
  SPRITE_CACHE.set(key, s);
  return s;
}

const PATIENT_WALK = { toSeat: 1, toRoom: 1, toPharm: 1, toWard: 1, leave: 1 };

Object.assign(PixelClinicGame.prototype, {
  render() {
    const ctx = this.bctx;
    const vw = this.vw;
    const vh = this.vh;
    const sc = this.scene;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, vw, vh);
    const bgKey = this.phase + (this.wxKey || '');
    if (!sc.bg || sc.bgPhase !== bgKey) {
      PCL_WXBG = this.wxFx() ? this.wxKey || '' : '';
      sc.bg = renderSceneBg(sc.id, this.st, this.phase, sc.objects);
      PCL_WXBG = '';
      sc.bgPhase = bgKey;
    }
    const offX = Math.round(vw / 2 - this.cam.x);
    const offY = Math.round((this.viewCY || vh / 2) - this.cam.y - (this.panel?.id==='atlas64'?vh*.085:0));
    this.offX = offX;
    this.offY = offY;
    this.drawBackdrop(ctx);
    ctx.drawImage(sc.bg.canvas, offX - sc.bg.ox, offY - sc.bg.oy);
    this.drawClocks(ctx);
    this.drawFloorOverlay(ctx);
    this.drawWeatherFloor(ctx);
    this.light61(ctx);
    if (this.drawFloorFx) this.drawFloorFx(ctx);
    const sorted = isoSort(this.collectDrawables());
    this.drawList = sorted;
    for (const d of sorted) d.draw(ctx);
    if (this.decor) this.drawDecorGhost(ctx);
    this.drawLighting(ctx);
    this.drawWeatherFront(ctx);
    this.drawOverlays(ctx);
    if (this.fade > 0) {
      const wipe = this.fadeDir && !this.sleeping && !this.passingOut && this.fade < 1 && !this.root.classList.contains('pcl-calm');
      if (wipe) this.drawWipe(ctx, this.fade);
      else {
        ctx.fillStyle = 'rgba(14,10,22,' + this.fade.toFixed(3) + ')';
        ctx.fillRect(0, 0, vw, vh);
      }
    }
    const c = this.ctx;
    c.imageSmoothingEnabled = false;
    c.drawImage(this.buf, 0, 0, vw * this.S, vh * this.S);
  },

  collectDrawables() {
    const out = [];
    const sc = this.scene;
    for (const o of sc.objects) {
      if (o.def.flat) continue;
      const s = getItemSprite(o.type, !!o.rot, o.variant || '');
      const X = isoX(o.a, o.b);
      const Y = isoY(o.a, o.b, 0);
      out.push({
        a0: o.a, a1: o.a + o.w, b0: o.b, b1: o.b + o.d, z0: 0, z1: o.def.h,
        wx0: X - s.ox, wy0: Y - s.oy, wx1: X - s.ox + s.w, wy1: Y - s.oy + s.h,
        obj: o, sprite: s,
        attachHit: !!o.spot,
        draw: (ctx) => this.drawObj(ctx, o, s, X + this.offX, Y + this.offY),
      });
    }
    const p = this.player;
    if (!p.seat && !(this.sleeping && this.sleeping.bed)) out.push(this.charDrawable(p, this.st.look, this.playerFrame(), true));
    for (const pt of this.patients) {
      if (pt.gone || pt.scene !== sc.id || !PATIENT_WALK[pt.state]) continue;
      out.push(this.charDrawable(pt, pt.look, this.walkFrame(pt, true), false));
    }
    for (const s of this.staff) {
      if (s.scene !== sc.id) continue;
      out.push(this.charDrawable(s, s.look, s.t % 3.2 > 2.6 ? 4 : s.t % 5 > 4.85 ? 5 : 0, false));
    }
    if (this.cat && (this.cat.scene || 'yard') === sc.id) {
      const c = this.cat;
      const X = isoX(c.a, c.b);
      const Y = isoY(c.a, c.b, 0) - (c.onBed ? 3 : 0);
      out.push({
        a0: c.a - 0.2, a1: c.a + 0.2, b0: c.b - 0.2, b1: c.b + 0.2, z0: 0, z1: 12,
        wx0: X - 9, wy0: Y - 13, wx1: X + 9, wy1: Y + 2, cat: true,
        draw: (ctx) => {
          const f = c.state === 'walk' ? Math.floor(c.walkT * 6) : Math.floor(this.anim * 0.8);
          const spr = getCatSprite(c.dir, f, c.state);
          const sx = Math.round(X + this.offX);
          const sy = Math.round(Y + this.offY);
          ctx.fillStyle = 'rgba(20,10,30,0.25)';
          ctx.fillRect(sx - 5, sy - 1, 10, 2);
          ctx.drawImage(spr.canvas, sx - 9, sy - 13);
          if (c.state === 'sleep' && Math.random() < 0.01) this.spawnParticle('zzz', X + 2, Y - 12);
        },
      });
    }
    return out;
  },

  drawObj(ctx, o, s, X, Y) {
    ctx.drawImage(s.canvas, X - s.ox, Y - s.oy);
    if (o.def.anim) o.def.anim(ctx, new Painter(ctx, X, Y, !!o.rot), this.anim, o);
    if (o.spot) {
      const occ = this.spotOccupant(this.scene.id, o.spot);
      if (occ) {
        if (occ.lie) this.drawLying(ctx, o, X, Y, occ.look, occ.blanket, false, occ.shroud);
        else this.drawSeated(ctx, o, occ.look, occ.pt ? this.seatFrame(occ.pt) : 0, occ.pt);
      }
    }
    const p = this.player;
    if (p.seat && p.seat.obj === o) this.drawSeated(ctx, o, this.st.look, p.blinkT < 0 ? 5 : 0);
    if (this.sleeping && this.sleeping.bed === o) {
      const bc = { bed_futon: '#6f90d2', bed_single: '#e06a6a', bed_king: '#7b5fb8' }[o.type] || '#6f90d2';
      this.drawLying(ctx, o, X, Y, Object.assign({}, this.st.look, { mood: '' }), bc, true);
    }
  },

  spotOccupant(sid, key) {
    if (sid === 'inap') {
      const w = this.wardAt(key);
      if (w) return { look: w.look, lie: true, blanket: '#9fd6a0', w };
    }
    const pt = this.patients.find((p) => !p.gone && p.spotScene === sid && p.spot === key && (p.state === 'wait' || p.state === 'waitPharm' || p.state === 'inRoom'));
    if (!pt) return null;
    if (pt.state === 'inRoom') {
      const c = this.caseOf(pt);
      if (c && c.dead) return { look: pt.look, lie: true, blanket: '#eceef2', pt, shroud: true };
      return { look: pt.look, lie: true, blanket: pt.unit === 'igd' ? '#e8a0a0' : '#8fc6e8', pt };
    }
    return { look: pt.look, lie: false, pt };
  },

  drawLying(ctx, o, X, Y, look, blanket, asleep, shroud) {
    const sl = o.def.sleep;
    if (!sl) return;
    const flip = !!o.rot;
    const P = new Painter(ctx, X, Y, flip);
    if (shroud) {
      // Jenazah ditutup kain putih (tanpa wajah).
      const bl = sl.blanket;
      const a0 = Math.min(bl[0], sl.head[0] - 0.26);
      const a1 = Math.max(bl[2], sl.head[0] + 0.26);
      const b0 = Math.min(bl[1], sl.head[1] - 0.26);
      const b1 = Math.max(bl[3], sl.head[1] + 0.26);
      P.box(a0, b0, a1, b1, bl[4], bl[5] + 1, blanket);
      P.top(a0, b0, a1, b0 + 0.125, bl[5] + 1, '#ffffff');
      return;
    }
    const [hx, hy] = P.pt(sl.head[0], sl.head[1], sl.head[2]);
    let x = Math.round(hx);
    if (flip) x = 2 * X - x;
    const head = getHeadSprite(asleep ? Object.assign({}, look, { sick: 'tired' }) : look);
    ctx.drawImage(head.canvas, x - 9, Math.round(hy) - (CHAR_STYLE === 'chibi' ? 12 : 11));
    const bl = sl.blanket;
    P.box(bl[0], bl[1], bl[2], bl[3], bl[4], bl[5], blanket);
    P.top(bl[0], bl[1], bl[2], bl[1] + 0.125, bl[5], '#ffffff');
  },

  drawSeated(ctx, o, look, frame, pt) {
    const s = this.seatPoint(o);
    const sx = Math.round(this.offX + isoX(s.a, s.b));
    const sy = Math.round(this.offY + isoY(s.a, s.b, s.z));
    const spr = getCharSprite(look, 'down', frame, 'sit');
    ctx.drawImage(spr.canvas, sx - 9, sy - 21);
    if (pt) this.drawSeatProps(ctx, pt, sx - 9, sy - 21, frame);
  },

  charDrawable(ch, look, frame, isPlayer) {
    const X = isoX(ch.a, ch.b);
    const Y = isoY(ch.a, ch.b, 0);
    const spr = getCharSprite(look, ch.dir, frame, ch.gerak || '');
    return {
      a0: ch.a - 0.22, a1: ch.a + 0.22, b0: ch.b - 0.22, b1: ch.b + 0.22, z0: 0, z1: 30,
      wx0: X - 9, wy0: Y - 27, wx1: X + 9, wy1: Y + 3, ch, isPlayer,
      draw: (ctx) => {
        const sx = Math.round(X + this.offX);
        const sy = Math.round(Y + this.offY);
        // 5.11: bayangan elips berlapis (lebih lembut dari kotak)
        ctx.fillStyle = 'rgba(20,10,30,0.16)';
        ctx.fillRect(sx - 4, sy - 3, 8, 1);
        ctx.fillRect(sx - 6, sy - 2, 12, 3);
        ctx.fillRect(sx - 4, sy + 1, 8, 1);
        ctx.fillStyle = 'rgba(20,10,30,0.14)';
        ctx.fillRect(sx - 4, sy - 2, 8, 3);
        let alpha = 1;
        if (ch.state === 'leave' && ch.via && ch.via.to === 'yard' && ch.path && ch.path.length <= 1) alpha = 0.6;
        ctx.globalAlpha = alpha;
        this.person61(ctx,ch,look,spr,sx,sy,isPlayer);
        if (isPlayer && this.wx && this.wx.rain > 0.15 && !this.scene.def.indoor && this.wxFx() && this.hasUmbrella()) drawUmbrella(ctx, sx, sy, ch.dir);
        if (look.balloon && !isPlayer) {
          const bob = frame === 1 || frame === 3 || frame === 4 ? 1 : 0;
          drawBalloon(ctx, sx + 5, sy - 6 + bob, look.balloon, this.anim, ch.bob || 0);
        }
        ctx.globalAlpha = 1;
      },
    };
  },

  playerFrame() {
    const p = this.player;
    if (this.busy) return Math.floor(this.anim * 5) % 2 ? 4 : 0;
    if (p.stretchT > 0 && !p.moving) return 6;
    if (p.moving) return [1, 0, 3, 0][Math.floor(p.walkT * 8) % 4];
    if (p.blinkT < 0) return 5;
    return p.idleT % 1.8 > 1.4 ? 4 : 0;
  },

  walkFrame(n, moving) {
    if (!moving) return 0;
    return [1, 0, 3, 0][Math.floor((n.walkT || 0) * 7) % 4];
  },

  /* ---------- Overlay lantai (grid dekorasi, penanda) ---------- */
  drawFloorOverlay(ctx) {
    const sc = this.scene;
    if (!this.decor) return;
    const P = new Painter(ctx, this.offX, this.offY, false);
    const lc = 'rgba(255,246,220,0.45)';
    for (let a = 0; a <= sc.W; a++) P.top(a - 0.03125, 0, a + 0.03125, sc.H, 0, lc);
    for (let b = 0; b <= sc.H; b++) P.top(0, b - 0.03125, sc.W, b + 0.03125, 0, lc);
    for (const r of sc.def.reserved || []) P.top(r[0] + 0.0625, r[1] + 0.0625, r[0] + 0.9375, r[1] + 0.9375, 0, 'rgba(255,216,77,0.22)');
    const D = this.decor;
    if (D.held && D.hover) {
      const fp = this.decorFootprint();
      const ok = this.decorValid(fp);
      P.top(fp.a, fp.b, fp.a + fp.w, fp.b + fp.d, 0, ok ? 'rgba(95,207,98,0.5)' : 'rgba(229,72,77,0.5)');
    } else if (D.hoverObj) {
      const o = D.hoverObj;
      P.top(o.a, o.b, o.a + o.w, o.b + o.d, 0, 'rgba(255,216,77,0.45)');
    }
  },

  drawDecorGhost(ctx) {
    const D = this.decor;
    if (!D.held || !D.hover) return;
    const fp = this.decorFootprint();
    const s = getItemSprite(D.held.type, !!D.held.rot, '');
    const X = this.offX + isoX(fp.a, fp.b);
    const Y = this.offY + isoY(fp.a, fp.b, 0);
    ctx.globalAlpha = 0.55 + Math.sin(this.anim * 6) * 0.15;
    ctx.drawImage(s.canvas, X - s.ox, Y - s.oy);
    ctx.globalAlpha = 1;
  },

  /* ---------- Pencahayaan siang-malam ---------- */
  ambientInfo() {
    const t = this.st.time % 1440;
    const sc = this.scene;
    const indoor = sc.def.indoor;
    const night = indoor ? (sc.def.hospital ? '#aab4e2' : '#a196c2') : '#46508c';
    let amb;
    if (t < 300) amb = night;
    else if (t < 360) amb = mixHex(night, '#ffd6b0', (t - 300) / 60);
    else if (t < 600) amb = mixHex('#ffe4c6', '#ffffff', (t - 360) / 240);
    else if (t < 900) amb = '#ffffff';
    else if (t < 1050) amb = mixHex('#ffffff', '#ffcf9c', (t - 900) / 150);
    else if (t < 1140) amb = mixHex('#ffcf9c', night, (t - 1050) / 90);
    else amb = night;
    let nf = t < 300 ? 1 : t < 360 ? 1 - (t - 300) / 60 : t < 1050 ? 0 : t < 1140 ? (t - 1050) / 90 : 1;
    const W = this.wx;
    if (W && (W.cloud > 0 || W.rain > 0)) {
      // mendung/hujan: suasana lebih redup & lampu ikut menyala
      const k = (indoor ? 0.14 : 0.34) * W.cloud + (indoor ? 0.05 : 0.12) * W.rain;
      amb = mixHex(amb, indoor ? '#c3c9d6' : '#8f98ab', k);
      nf = Math.max(nf, W.rain * 0.45);
    }
    return { amb, nf };
  },

  sceneLights() {
    const out = [];
    const sc = this.scene;
    for (const o of sc.objects) {
      const L = o.def.light;
      if (!L) continue;
      if (L.onlyWhenOn && !(o.data && o.data.on)) continue;
      out.push({ a: o.a + (o.rot ? L.b : L.a), b: o.b + (o.rot ? L.a : L.b), z: L.z, r: L.r, col: L.col, glow: true });
    }
    if (sc.id === 'house') out.push({ a: 5, b: 4, z: 46, r: 170, col: '#ffbf80', k: 0.7 });
    if (sc.def.hospital) {
      out.push({ a: sc.W * 0.3, b: sc.H * 0.4, z: 56, r: 170, col: '#eaf2ff', k: 0.55 }, { a: sc.W * 0.72, b: sc.H * 0.55, z: 56, r: 170, col: '#eaf2ff', k: 0.55 });
      for (const o of sc.objects) if (o.type === 'monitor_cart') out.push({ a: o.a + 0.5, b: o.b + 0.6, z: 24, r: 26, col: '#6fff9a', k: 0.6 });
    }
    if (sc.id === 'yard') {
      out.push(
        { a: 0.15, b: 4.45, z: 37, r: 54, col: '#ffd890', glow: true },
        { a: 5.75, b: 0.4, z: 38, r: 64, col: '#dff4ff' },
        { a: 0.1, b: 1.62, z: 33, r: 44, col: '#ffcf80', k: 0.8 },
        { a: 0.1, b: 5.62, z: 33, r: 44, col: '#ffcf80', k: 0.8 },
        { a: 3.55, b: 0.1, z: 30, r: 44, col: '#dff4ff', k: 0.7 },
        { a: 7.95, b: 0.1, z: 30, r: 44, col: '#dff4ff', k: 0.7 }
      );
    }
    return out;
  },

  drawLighting(ctx) {
    const { amb, nf } = this.ambientInfo();
    if (amb === '#ffffff' && nf <= 0) return;
    const L = this.lctx;
    const vw = this.vw;
    const vh = this.vh;
    L.globalCompositeOperation = 'source-over';
    L.fillStyle = amb;
    L.fillRect(0, 0, vw, vh);
    const lights = nf > 0 ? this.sceneLights() : [];
    if (nf > 0) {
      L.globalCompositeOperation = 'lighter';
      for (const li of lights) {
        const x = this.offX + isoX(li.a, li.b);
        const y = this.offY + isoY(li.a, li.b, li.z);
        const r = li.r;
        if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
        const g = L.createRadialGradient(x, y + r * 0.25, 0, x, y + r * 0.25, r);
        g.addColorStop(0, rgba(li.col, 0.8 * nf * (li.k || 1)));
        g.addColorStop(0.55, rgba(li.col, 0.3 * nf * (li.k || 1)));
        g.addColorStop(1, rgba(li.col, 0));
        L.fillStyle = g;
        L.fillRect(x - r, y - r, r * 2, r * 2.5);
      }
      L.globalCompositeOperation = 'source-over';
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this.lightCv, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    if (nf > 0.25) {
      ctx.globalCompositeOperation = 'lighter';
      for (const li of lights) {
        if (!li.glow) continue;
        const x = this.offX + isoX(li.a, li.b);
        const y = this.offY + isoY(li.a, li.b, li.z);
        const r = 10 + Math.sin(this.anim * 3 + li.a) * 1.5;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(li.col, 0.45 * nf));
        g.addColorStop(1, rgba(li.col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  },

  /* ---------- Overlay: gelembung, prompt, partikel ---------- */
  bedHeadPos(bed) {
    const sl = bed.def.sleep;
    const ha = bed.rot ? sl.head[1] : sl.head[0];
    const hb = bed.rot ? sl.head[0] : sl.head[1];
    return [isoX(bed.a + ha, bed.b + hb), isoY(bed.a + ha, bed.b + hb, sl.head[2]) - 12];
  },
  patientHeadPos(pt) {
    const kid = pt.look.build === 'child' ? 4 : 0;
    if ((pt.state === 'wait' || pt.state === 'waitPharm') && pt.spot) {
      const ch = this.spotObj(pt.spotScene, pt.spot);
      if (ch) {
        const s = this.seatPoint(ch);
        return [isoX(s.a, s.b), isoY(s.a, s.b, s.z) - 21 + kid];
      }
    }
    if (pt.state === 'inRoom' && pt.spot) {
      const bed = this.spotObj(pt.spotScene, pt.spot);
      if (bed && bed.def.sleep) return this.bedHeadPos(bed);
    }
    return [isoX(pt.a, pt.b), isoY(pt.a, pt.b) - 27 + kid];
  },
  patientIcon(pt) {
    const c = PCL_CASE_BY_ID[pt.caseId];
    switch (pt.state) {
      case 'toSeat':
      case 'wait':
        return { i: c.icon };
      case 'toRoom':
        return { i: pt.unit === 'igd' ? 'siren' : c.icon };
      case 'inRoom':
        if (!pt.emr.opened) return { i: pt.unit === 'igd' ? 'siren' : 'question' };
        if (Object.keys(pt.emr.tests).some((t) => pt.emr.tests[t].st === 'pending')) return { i: MED_TESTS[Object.keys(pt.emr.tests).find((t) => pt.emr.tests[t].st === 'pending')].room === 'rad' ? 'xray' : 'flask' };
        return { i: 'clip' };
      case 'toPharm':
      case 'waitPharm':
        return { i: 'pill', check: !!(this.carry && this.carry.pid === pt.id) };
      case 'toWard':
        return { i: 'bed' };
      case 'leave':
        return pt.t < 2.5 ? { i: pt.leaveWhy === 'rujuk' ? 'siren' : 'heart' } : null;
      default:
        return null;
    }
  },

  drawOverlays(ctx) {
    const offX = this.offX;
    const offY = this.offY;
    const sc = this.scene;
    if (sc.def.hospital && !this.decor) {
      for (const pt of this.patients) {
        if (pt.gone || pt.scene !== sc.id) continue;
        if (this.emoteOf(pt)) continue;
        const ic = this.patientIcon(pt);
        if (!ic) continue;
        const [hx, hy] = this.patientHeadPos(pt);
        const x = Math.round(hx + offX);
        const lift = pt.state === 'wait' && pt.spot && parseInt(pt.spot.slice(1), 10) % 2 ? 7 : 0;
        const y = Math.round(hy + offY - lift + Math.sin(this.anim * 3 + pt.bob));
        ctx.drawImage(getBubble(ic.i, null).canvas, x - 7, y - 17);
        if (ic.check) ctx.drawImage(iconSprite('check'), x + 3, y - 20);
      }
      if (sc.id === 'inap') {
        for (const w of this.st.ward) {
          const bed = this.spotObj('inap', w.bed);
          if (!bed) continue;
          const c = PCL_CASE_BY_ID[w.caseId];
          const ready = c && c.inap && w.day >= c.inap.days - 1;
          const icon = !w.visited ? 'clip' : ready ? 'heart' : null;
          if (!icon) continue;
          const [hx, hy] = this.bedHeadPos(bed);
          const x = Math.round(hx + offX);
          const y = Math.round(hy + offY + Math.sin(this.anim * 3 + w.id));
          ctx.drawImage(getBubble(icon, null).canvas, x - 7, y - 17);
        }
      }
      for (const s of this.staff) {
        if (s.scene !== sc.id || s.sayT <= 0) continue;
        drawPixelText(ctx, s.say, Math.round(isoX(s.a, s.b) + offX), Math.round(isoY(s.a, s.b) + offY - 36), '#ffffff', OUTLINE_COL, 'center');
      }
    }

    this.drawEmotes(ctx);

    // bilah proses lab/radiologi di atas pemain & obat yang dibawa
    const p = this.player;
    if (this.busy) {
      const x = Math.round(isoX(p.a, p.b) + offX);
      const y = Math.round(isoY(p.a, p.b) + offY - 44);
      const v = clamp(this.busy.t / this.busy.dur, 0, 1);
      ctx.fillStyle = '#2a1c24';
      ctx.fillRect(x - 13, y, 26, 6);
      ctx.fillStyle = this.busy.kind === 'lab' ? '#c07ae8' : '#ffd84d';
      ctx.fillRect(x - 12, y + 1, Math.round(24 * v), 4);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x - 12, y + 1, Math.round(24 * v), 1);
      drawPixelText(ctx, this.busy.kind === 'lab' ? 'LAB' : 'RAD', x, y - 8, '#ffffff', OUTLINE_COL, 'center');
    }
    if (this.carry && !p.seat && !this.sleeping) {
      const x = Math.round(isoX(p.a, p.b) + offX);
      const y = Math.round(isoY(p.a, p.b) + offY - 38 + Math.sin(this.anim * 4));
      ctx.drawImage(getBubble('pill', null).canvas, x - 7, y);
    }

    // panah penanda & label aksi
    if (this.target && !this.decor && !this.panel) {
      const t = this.target;
      let ax = null;
      let ay = null;
      if (t.kind === 'obj') {
        const o = t.obj;
        ax = isoX(o.a + o.w / 2, o.b + o.d / 2);
        ay = isoY(o.a + o.w / 2, o.b + o.d / 2, Math.min(o.def.h, 46)) - 8;
        if (o.spot) {
          const occ = this.spotOccupant(this.scene.id, o.spot);
          if (occ) {
            const hp = occ.pt ? this.patientHeadPos(occ.pt) : this.bedHeadPos(o);
            ax = hp[0];
            ay = hp[1] - 24;
          }
        }
      } else if (t.kind === 'exit') {
        ax = isoX(t.ex.pa, t.ex.pb);
        ay = isoY(t.ex.pa, t.ex.pb, 0) - 14;
      } else if (t.kind === 'cat' && this.cat) {
        ax = isoX(this.cat.a, this.cat.b);
        ay = isoY(this.cat.a, this.cat.b) - 20;
      }
      if (ax != null) {
        const x = Math.round(ax + offX);
        const y = Math.round(ay + offY + Math.abs(Math.sin(this.anim * 5)) * -3);
        ctx.fillStyle = OUTLINE_COL;
        ctx.fillRect(x - 4, y - 1, 9, 2);
        ctx.fillRect(x - 3, y + 1, 7, 1);
        ctx.fillRect(x - 2, y + 2, 5, 1);
        ctx.fillRect(x - 1, y + 3, 3, 1);
        ctx.fillRect(x, y + 4, 1, 1);
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x - 3, y, 7, 1);
        ctx.fillRect(x - 2, y + 1, 5, 1);
        ctx.fillRect(x - 1, y + 2, 3, 1);
        ctx.fillRect(x, y + 3, 1, 1);
      }
    }

    // partikel
    for (const q of this.particles) this.drawParticle(ctx, q, offX, offY);
    for (const f of this.floaters) {
      if (f.delay > 0) continue;
      const k = f.t / f.dur;
      const x = Math.round(f.x + offX);
      const y = Math.round(f.y + offY - k * 16);
      if (k > 0.75) ctx.globalAlpha = Math.max(0, (1 - k) / 0.25);
      drawPixelText(ctx, f.text, x, y, f.col, OUTLINE_COL, 'center');
      ctx.globalAlpha = 1;
    }
  },

  /* ---------- Partikel ---------- */
  spawnParticle(type, x, y) {
    if (this.particles.length > 260) return;
    const p = { type, x, y, vx: 0, vy: 0, g: 0, life: 1, max: 1, col: '#ffffff', seed: Math.random() * 10 };
    switch (type) {
      case 'heart':
        p.vx = rand(-8, 8);
        p.vy = rand(-26, -14);
        p.life = p.max = rand(0.9, 1.4);
        break;
      case 'coin':
        p.vx = rand(-34, 34);
        p.vy = rand(-70, -45);
        p.g = 150;
        p.life = p.max = 0.9;
        break;
      case 'sparkle':
        p.vx = rand(-6, 6);
        p.vy = rand(-16, -4);
        p.life = p.max = rand(0.4, 0.8);
        p.col = choice(['#ffffff', '#fff3a0', '#a0f0ff']);
        break;
      case 'confetti':
        p.vx = rand(-55, 55);
        p.vy = rand(-100, -45);
        p.g = 130;
        p.life = p.max = rand(1.0, 1.7);
        p.col = choice(['#e5484d', '#ffd84d', '#5fcf62', '#5aa7ee', '#c07ae8', '#ff8fb5']);
        break;
      case 'zzz':
        p.vx = rand(3, 7);
        p.vy = -11;
        p.life = p.max = 1.7;
        break;
      case 'dust':
        p.vx = rand(-7, 7);
        p.vy = rand(-6, -2);
        p.life = p.max = 0.45;
        p.col = '#d8cfc4';
        break;
      case 'drop':
        p.vx = rand(-12, 12);
        p.vy = rand(-34, -16);
        p.g = 90;
        p.life = p.max = 0.8;
        p.col = '#7fd0ff';
        break;
      case 'marker':
        p.life = p.max = 0.55;
        break;
      case 'firefly':
        p.vx = rand(-5, 5);
        p.vy = rand(-5, 5);
        p.life = p.max = rand(3, 6);
        p.col = '#f4ff8a';
        break;
      case 'butterfly':
        p.vx = rand(-10, 10);
        p.vy = rand(-6, 6);
        p.life = p.max = rand(6, 10);
        p.col = choice(['#ffffff', '#ffd84d', '#ff8fb5', '#9fd2ff']);
        break;
      case 'puff':
        p.vx = rand(-12, 12);
        p.vy = rand(-9, -2);
        p.life = p.max = rand(0.45, 0.8);
        p.col = choice(['#f4f6fa', '#e2e8ef', '#ffffff']);
        break;
    }
    this.particles.push(p);
  },

  burst(type, o, n) {
    const x = isoX(o.a + o.w / 2, o.b + o.d / 2);
    const y = isoY(o.a + o.w / 2, o.b + o.d / 2, Math.min(o.def.h, 30));
    for (let i = 0; i < n; i++) this.spawnParticle(type, x + rand(-8, 8), y + rand(-6, 4));
  },

  puff(a, b) {
    this.spawnParticle('dust', isoX(a, b) + rand(-3, 3), isoY(a, b) - 1);
  },

  floatText(text, col, x, y, delay, dur) {
    if (x == null) {
      x = isoX(this.player.a, this.player.b);
      y = isoY(this.player.a, this.player.b) - 34;
    }
    this.floaters.push({ text, col, x, y, t: 0, dur: dur || 1.3, delay: delay || 0 });
    if (this.floaters.length > 20) this.floaters.shift();
  },

  updateParticles(dt) {
    const sc = this.scene;
    if (sc.id === 'yard' && !this.decor) {
      const { nf } = this.ambientInfo();
      if (nf > 0.5 && Math.random() < dt * 1.2 && this.particles.filter((q) => q.type === 'firefly').length < 14) {
        this.spawnParticle('firefly', isoX(rand(0.5, sc.W), rand(0.5, sc.H)), isoY(rand(0.5, sc.W), rand(0.5, sc.H)) - rand(6, 30));
      }
      if (nf < 0.2 && Math.random() < dt * 0.25 && this.particles.filter((q) => q.type === 'butterfly').length < 3) {
        this.spawnParticle('butterfly', isoX(rand(1, sc.W), rand(1, sc.H)), isoY(rand(1, sc.W), rand(1, sc.H)) - rand(10, 26));
      }
    }
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const q = ps[i];
      q.life -= dt;
      if (q.life <= 0) {
        ps.splice(i, 1);
        continue;
      }
      if (q.type === 'firefly' || q.type === 'butterfly') {
        q.vx += Math.sin(this.anim * 2 + q.seed) * dt * 20;
        q.vy += Math.cos(this.anim * 1.7 + q.seed) * dt * 16;
        q.vx = clamp(q.vx, -12, 12);
        q.vy = clamp(q.vy, -10, 10);
      }
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      if (f.delay > 0) {
        f.delay -= dt;
        continue;
      }
      f.t += dt;
      if (f.t >= f.dur) this.floaters.splice(i, 1);
    }
  },

  drawParticle(ctx, q, offX, offY) {
    const x = Math.round(q.x + offX);
    const y = Math.round(q.y + offY);
    const k = q.life / q.max;
    switch (q.type) {
      case 'heart':
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.drawImage(iconSprite('heart'), x - 4, y - 4);
        ctx.globalAlpha = 1;
        break;
      case 'coin':
        ctx.drawImage(iconSprite('coin'), x - 4, y - 4);
        break;
      case 'sparkle': {
        ctx.fillStyle = q.col;
        const s = k > 0.5 ? 1 : 0;
        ctx.fillRect(x, y - 1 - s, 1, 3 + s * 2);
        ctx.fillRect(x - 1 - s, y, 3 + s * 2, 1);
        break;
      }
      case 'confetti':
        ctx.fillStyle = q.col;
        ctx.fillRect(x, y, Math.sin(q.life * 12 + q.seed) > 0 ? 2 : 1, 2);
        break;
      case 'zzz':
        ctx.globalAlpha = Math.min(1, k * 1.5);
        drawPixelText(ctx, 'Z', x, y, '#ffffff', '#3a4a8a');
        ctx.globalAlpha = 1;
        break;
      case 'dust':
        ctx.fillStyle = rgba(q.col, (k * 0.8).toFixed(2));
        ctx.fillRect(x, y, 2, 1);
        break;
      case 'splash':
        ctx.fillStyle = 'rgba(228,238,248,' + Math.min(1, k * 1.5).toFixed(2) + ')';
        ctx.fillRect(x - 1, y - 1, 1, 1);
        ctx.fillRect(x + 1, y - 1, 1, 1);
        if (k > 0.5) ctx.fillRect(x, y - 2, 1, 1);
        break;
      case 'puff': {
        const sz = k > 0.66 ? 1 : k > 0.33 ? 2 : 3;
        ctx.fillStyle = rgba(q.col, (Math.min(1, k * 1.6) * 0.85).toFixed(2));
        ctx.fillRect(x - (sz >> 1), y - (sz >> 1), sz, sz);
        break;
      }
      case 'drop':
        ctx.fillStyle = q.col;
        ctx.fillRect(x, y, 1, 2);
        break;
      case 'marker': {
        ctx.globalAlpha = k;
        const P = new Painter(ctx, offX, offY, false);
        const g = screenToIso(q.x, q.y);
        P.top(g.a - 0.3, g.b - 0.3, g.a + 0.3, g.b + 0.3, 0, 'rgba(255,216,77,0.6)');
        ctx.globalAlpha = 1;
        break;
      }
      case 'firefly': {
        const blink = (Math.sin(this.anim * 4 + q.seed * 3) + 1) / 2;
        ctx.fillStyle = rgba(q.col, (0.3 + blink * 0.7) * Math.min(1, k * 3));
        ctx.fillRect(x, y, 1, 1);
        if (blink > 0.6) {
          ctx.fillStyle = rgba(q.col, 0.25);
          ctx.fillRect(x - 1, y, 3, 1);
          ctx.fillRect(x, y - 1, 1, 3);
        }
        break;
      }
      case 'butterfly': {
        const flap = Math.sin(this.anim * 14 + q.seed) > 0;
        ctx.fillStyle = q.col;
        if (flap) {
          ctx.fillRect(x - 2, y, 2, 2);
          ctx.fillRect(x + 1, y, 2, 2);
        } else {
          ctx.fillRect(x - 1, y, 1, 2);
          ctx.fillRect(x + 1, y, 1, 2);
        }
        ctx.fillStyle = '#3a2a2a';
        ctx.fillRect(x, y, 1, 2);
        break;
      }
    }
  },
});
