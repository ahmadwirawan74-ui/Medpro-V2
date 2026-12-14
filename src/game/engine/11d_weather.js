/* ===================================================================
 * 11d — CUACA & SUASANA (5.0)
 *   Cuaca harian (cerah, berawan, gerimis, hujan, badai, kabut pagi) yang
 *   mengikuti musim nyata Indonesia (Okt–Apr musim hujan), hujan di luar
 *   gedung & di kaca jendela, genangan, kilat + guntur, jalan raya dengan
 *   mobil/angkot/motor/ambulans di kejauhan, burung, jarum jam dinding yang
 *   berjalan, dan transisi pindah ruangan bergaya piksel.
 *   Musim hujan → kasus DBD/diare/ISPA lebih sering (bobot ringan).
 * =================================================================== */

const WX_KINDS = {
  cerah: { name: 'Cerah', icon: '☀️' },
  berawan: { name: 'Berawan', icon: '⛅' },
  gerimis: { name: 'Gerimis', icon: '🌦️' },
  hujan: { name: 'Hujan', icon: '🌧️' },
  badai: { name: 'Hujan badai', icon: '⛈️' },
  kabut: { name: 'Kabut pagi', icon: '🌫️' },
};

/** Kasus yang lebih sering saat musim hujan (DBD, diare, ISPA, lepto, dst.). */
const WET_CASE_RE = /dengue|dbd|berdarah|chikungunya|cikungunya|diare|disentri|kolera|gastroenteritis|leptospir|malaria|tifoid|influenza|common-cold|faringitis|ispa|pneumonia|bronkitis|rinitis|tinea|kandidiasis|pitiriasis|skabies|demam/;

function rainySeason() {
  const m = new Date().getMonth();
  return m >= 9 || m <= 3;
}

function rollWeather(day) {
  const r = mulberry32(day * 977 + 31);
  if (day <= 1) return { kind: 'cerah' };
  const P = rainySeason()
    ? [['cerah', 0.26], ['berawan', 0.2], ['gerimis', 0.13], ['hujan', 0.25], ['badai', 0.1], ['kabut', 0.06]]
    : [['cerah', 0.46], ['berawan', 0.25], ['gerimis', 0.1], ['hujan', 0.1], ['badai', 0.03], ['kabut', 0.06]];
  const x = r();
  let acc = 0;
  let kind = 'cerah';
  for (const [k, p] of P) {
    acc += p;
    if (x < acc) {
      kind = k;
      break;
    }
  }
  const w = { kind };
  if (kind === 'hujan' || kind === 'badai' || kind === 'gerimis') {
    const morning = r() < 0.25;
    w.s = morning ? 450 + Math.floor(r() * 120) : 720 + Math.floor(r() * 300);
    w.e = w.s + 100 + Math.floor(r() * 170);
  }
  return w;
}

/** Payung pemain saat hujan (sx, sy = kaki karakter di layar). */
function drawUmbrella(ctx, sx, sy, dir) {
  const cx = sx + (dir === 'left' ? -1 : 1);
  const top = sy - 37;
  const rows = [3, 7, 11, 13, 15];
  ctx.fillStyle = OUTLINE_COL;
  for (let i = 0; i < rows.length; i++) ctx.fillRect(cx - (rows[i] >> 1) - 1, top + i, rows[i] + 2, 1);
  ctx.fillRect(cx - 8, top + 5, 17, 1);
  for (let i = 0; i < rows.length; i++) {
    const w = rows[i];
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(cx - (w >> 1), top + i, w, 1);
    ctx.fillStyle = '#ff7a7e';
    if (w > 4) ctx.fillRect(cx - (w >> 1) + 1, top + i, Math.max(1, (w >> 2)), 1);
    ctx.fillStyle = '#ffffff';
    if (i > 1) ctx.fillRect(cx, top + i, 1, 1);
  }
  ctx.fillStyle = '#b8323a';
  for (let x = -7; x <= 7; x += 3) ctx.fillRect(cx + x, top + 5, 2, 1);
  ctx.fillStyle = '#3a3a44';
  ctx.fillRect(cx, top - 1, 1, 1);
  ctx.fillRect(cx, top + 6, 1, 13);
  ctx.fillRect(cx + 1, top + 18, 1, 1);
}

/** Sprite kendaraan kecil di jalan latar (menghadap kanan; dicerminkan untuk arah kiri). */
function vehicleSprite(kind, col, night, flash) {
  const key = 'VEH|' + kind + '|' + col + '|' + (night ? 1 : 0) + '|' + flash;
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  const W = kind === 'bus' ? 15 : kind === 'moto' ? 6 : 10;
  const cv = makeCanvas(W + 2, 8);
  const ctx = cv.getContext('2d');
  const R = (x, y, w, hh, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, hh);
  };
  const D = shade(col, -0.3);
  const glass = night ? '#ffe7a3' : '#bfe3f5';
  if (kind === 'moto') {
    R(1, 5, 2, 2, '#2a2a33');
    R(4, 5, 2, 2, '#2a2a33');
    R(2, 4, 3, 1, col);
    R(2, 1, 2, 3, '#3a4a6a');
    R(2, 0, 2, 1, '#e5484d');
  } else if (kind === 'bus') {
    // angkot / bus kota
    R(0, 1, W, 5, col);
    R(0, 5, W, 1, D);
    for (let x = 2; x < W - 3; x += 3) R(x, 2, 2, 2, glass);
    R(W - 2, 2, 2, 2, glass);
    R(0, 4, W, 1, '#ffffff');
    R(2, 6, 2, 2, '#2a2a33');
    R(W - 4, 6, 2, 2, '#2a2a33');
  } else {
    const amb = kind === 'amb';
    const body = amb ? '#f4f6f8' : col;
    R(1, 3, W - 1, 3, body);
    R(2, 1, W - 5, 2, body);
    R(3, 1, 2, 2, glass);
    R(6, 1, 2, 2, glass);
    R(1, 5, W - 1, 1, shade(body, -0.25));
    R(2, 6, 2, 2, '#2a2a33');
    R(W - 3, 6, 2, 2, '#2a2a33');
    if (amb) {
      R(1, 4, W - 1, 1, '#e5484d');
      R(5, 0, 2, 1, flash ? '#3a7bff' : '#ff3b3b');
      R(3, 0, 2, 1, flash ? '#ff3b3b' : '#3a7bff');
    }
  }
  if (night) {
    R(W - 1, kind === 'moto' ? 3 : 4, 1, 1, '#fff6c0');
    R(0, kind === 'moto' ? 3 : 4, 1, 1, '#ff4a4a');
  }
  addOutline(cv, OUTLINE_COL);
  s = { canvas: cv, w: W + 2 };
  SPRITE_CACHE.set(key, s);
  return s;
}

const CAR_COLS = ['#e5484d', '#5aa7ee', '#f0c050', '#5fcf62', '#e8e8ee', '#3a3f52', '#c07ae8', '#f39a3d'];

Object.assign(PixelClinicGame.prototype, {
  /* ---------- Status cuaca ---------- */
  ensureWeather() {
    const st = this.st;
    if (!st.wx || st.wx.day !== st.day) st.wx = Object.assign({ day: st.day }, rollWeather(st.day));
    return st.wx;
  },

  /** Intensitas cuaca saat ini: rain/cloud/fog 0..1, storm, wet (masih basah). */
  wxState() {
    const w = this.ensureWeather();
    const t = this.st.time % 1440;
    let rain = 0;
    let cloud = 0;
    let fog = 0;
    let storm = false;
    let wet = 0;
    if (w.s != null) {
      const core = clamp(Math.min((t - w.s) / 20, (w.e - t) / 20), 0, 1);
      const wide = clamp(Math.min((t - (w.s - 70)) / 70, (w.e + 60 - t) / 60), 0, 1);
      const peak = w.kind === 'badai' ? 1 : w.kind === 'hujan' ? 0.8 : 0.35;
      rain = core * peak;
      cloud = (w.kind === 'gerimis' ? 0.3 : 0.25) + wide * (w.kind === 'gerimis' ? 0.35 : 0.65);
      storm = w.kind === 'badai' && core > 0.6;
      wet = t >= w.s && t < w.e + 100 ? clamp(Math.min((t - w.s) / 30, (w.e + 100 - t) / 40), 0, 1) : 0;
    } else if (w.kind === 'berawan') cloud = 0.5;
    else if (w.kind === 'kabut') {
      fog = t < 540 ? 1 : clamp((630 - t) / 90, 0, 1);
      cloud = 0.25 * fog + 0.1;
    }
    return { kind: w.kind, rain, cloud, fog, storm, wet };
  },

  wxFx() {
    return this.settings.weatherFx !== false;
  },

  /* ---------- Update per frame ---------- */
  updateWeather(dt) {
    const W = this.wxState();
    this.wx = W;
    const key = W.rain > 0.2 ? 'r' : W.cloud > 0.45 ? 'c' : '';
    if (key !== this.wxKey) {
      this.wxKey = key;
      for (const k in this.scenes) this.scenes[k].bg = null;
    }
    const outdoor = this.scene && !this.scene.def.indoor;
    // suara hujan
    if (this.audio.setRain) this.audio.setRain(this.title ? 0 : W.rain * (outdoor ? 1 : 0.4));
    // notifikasi sekali sehari
    const d = this.st.daily;
    if (!this.title && !this.panel) {
      if (W.rain > 0.3 && !d.wxRainToast) {
        d.wxRainToast = true;
        this.toast(W.kind === 'badai' ? '⛈️ Hujan badai! Musim hujan: waspada DBD, diare & ISPA — ingat 3M Plus.' : '🌧️ Hujan turun. Di musim hujan kasus DBD, diare & ISPA biasanya meningkat.');
      }
      if (W.fog > 0.5 && !d.wxFogToast && this.scene.id === 'yard') {
        d.wxFogToast = true;
        this.toast('🌫️ Kabut pagi menyelimuti halaman. Hati-hati di jalan, Dok!');
      }
    }
    // tetes hujan (koordinat layar)
    const fx = this.wxFx();
    const want = fx ? Math.round(W.rain * (this.vw * this.vh) / 520) : 0;
    const drops = this.rainDrops || (this.rainDrops = []);
    while (drops.length < want) drops.push(this.newDrop(true));
    if (drops.length > want) drops.length = want;
    const vy = 210 + W.rain * 60;
    const vx = W.storm ? -70 : -38;
    for (const q of drops) {
      q.y += vy * dt * q.k;
      q.x += vx * dt * q.k;
      if (q.y > q.gy) {
        if (outdoor && this.scene.id === 'yard' && Math.random() < 0.5 && this.particles.length < 200) this.spawnSplash(q.x, q.gy);
        Object.assign(q, this.newDrop(false));
      }
      if (q.x < -4) q.x += this.vw + 8;
    }
    // kilat
    if (W.storm && fx) {
      this.boltT = (this.boltT == null ? rand(4, 9) : this.boltT) - dt;
      if (this.boltT <= 0) {
        this.boltT = rand(8, 20);
        this.flash = 1;
        this.flash2 = 0.22;
        const delay = rand(0.3, 1.4);
        setTimeout(() => {
          if (this.running && this.audio.thunder) this.audio.thunder(outdoor ? 1 : 0.6);
        }, delay * 1000);
      }
    }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 6);
    if (this.flash2 > 0) {
      this.flash2 -= dt;
      if (this.flash2 <= 0) this.flash = 0.7;
    }
    // pencapaian "hujan-hujanan"
    if (W.rain > 0.3 && this.scene.id === 'yard' && this.player.moving && !(this.st.ach && this.st.ach.cnt && this.st.ach.cnt.rainWalk)) this.achEvent('rain');
    // burung & kendaraan latar
    this.updateBirds(dt, W);
    this.updateTraffic(dt);
  },

  newDrop(anyY) {
    const vh = this.vh;
    return { x: rand(-10, this.vw + 30), y: anyY ? rand(-20, vh) : rand(-30, -4), gy: rand(vh * 0.25, vh + 6), k: rand(0.75, 1.2), l: Math.random() < 0.3 ? 4 : 3 };
  },

  spawnSplash(sx, sy) {
    // percikan disimpan dalam koordinat dunia
    this.particles.push({ type: 'splash', x: sx - this.offX, y: sy - this.offY, vx: 0, vy: 0, g: 0, life: 0.28, max: 0.28, col: '#e4eef8', seed: 0 });
  },

  /* ---------- Lapisan latar (dipanggil dari drawBackdrop) ---------- */
  drawWeatherSky(ctx, hz) {
    const W = this.wx || this.wxState();
    if (W.cloud > 0) {
      ctx.fillStyle = rgba(this.phase === 'malam' ? '#141826' : '#7d8796', 0.55 * W.cloud);
      ctx.fillRect(0, 0, this.vw, hz);
    }
  },

  drawWeatherBack(ctx, hz) {
    const W = this.wx || this.wxState();
    const vw = this.vw;
    // perbukitan & padang ikut meredup saat mendung
    if (W.cloud > 0.2) {
      ctx.fillStyle = rgba(this.phase === 'malam' ? '#0e1220' : '#5d6676', 0.22 * W.cloud);
      ctx.fillRect(0, hz - 70, vw, this.vh - hz + 70);
    }
    if (!this.scene.def.city) this.drawRoad(ctx, hz);
    this.drawBirds(ctx);
  },

  /** Hujan di luar gedung (setelah pelataran, sebelum ruangan digambar). */
  drawRainBehind(ctx) {
    if (!this.rainDrops || !this.rainDrops.length) return;
    if (this.scene.id === 'yard') return;
    this.drawRainDrops(ctx, 0.55);
  },

  drawRainDrops(ctx, alpha) {
    const night = this.phase === 'malam';
    ctx.fillStyle = night ? 'rgba(170,185,215,' + alpha + ')' : 'rgba(215,228,245,' + alpha + ')';
    const storm = this.wx && this.wx.storm;
    for (const q of this.rainDrops) {
      const x = Math.round(q.x);
      const y = Math.round(q.y);
      ctx.fillRect(x, y, 1, 2);
      ctx.fillRect(x - 1, y + 2, 1, q.l - 2 + (storm ? 1 : 0));
    }
  },

  /** Genangan air (lantai halaman) — digambar sebelum objek & karakter. */
  drawWeatherFloor(ctx) {
    const W = this.wx;
    if (!W || W.wet <= 0.05 || this.scene.id !== 'yard' || !this.wxFx()) return;
    const P = new Painter(ctx, this.offX, this.offY, false);
    const spots = [[1.2, 4.6, 0.55], [3.4, 5.6, 0.7], [6.6, 4.7, 0.5], [7.6, 1.9, 0.45], [2.2, 1.5, 0.4]];
    const a = 0.45 * W.wet;
    for (const [pa, pb, r] of spots) {
      const [x, y] = P.pt(pa, pb, 0);
      P.ellipse(Math.round(x), Math.round(y), Math.round(r * 16 * W.wet + 2), Math.round(r * 8 * W.wet + 1), 'rgba(120,150,190,' + a.toFixed(2) + ')');
      P.ellipse(Math.round(x) - 1, Math.round(y) - 1, Math.round(r * 9 * W.wet + 1), Math.round(r * 4 * W.wet + 1), 'rgba(200,220,245,' + (a * 0.6).toFixed(2) + ')');
      if (W.rain > 0.1) {
        // riak air
        const k = (this.anim * 1.3 + pa) % 1;
        const rr = Math.round(2 + k * 6);
        ctx.fillStyle = 'rgba(235,243,252,' + ((1 - k) * 0.7).toFixed(2) + ')';
        ctx.fillRect(Math.round(x) - rr, Math.round(y), rr * 2, 1);
      }
    }
  },

  /** Lapisan depan: hujan di halaman, kabut, kilat. */
  drawWeatherFront(ctx) {
    const W = this.wx;
    if (!W) return;
    const fx = this.wxFx();
    const outdoor = !this.scene.def.indoor;
    if (outdoor && fx && this.rainDrops && this.rainDrops.length) this.drawRainDrops(ctx, 0.7);
    if (outdoor && fx && W.fog > 0.02) {
      const g = ctx.createLinearGradient(0, 0, 0, this.vh);
      g.addColorStop(0, rgba('#eef2f6', 0.55 * W.fog));
      g.addColorStop(0.6, rgba('#eef2f6', 0.32 * W.fog));
      g.addColorStop(1, rgba('#eef2f6', 0.18 * W.fog));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.vw, this.vh);
    }
    if (this.flash > 0 && fx) {
      const calm = this.root.classList.contains('pcl-calm');
      const a = (calm ? 0.08 : outdoor ? 0.42 : 0.22) * this.flash;
      ctx.fillStyle = 'rgba(235,240,255,' + a.toFixed(3) + ')';
      ctx.fillRect(0, 0, this.vw, this.vh);
    }
  },

  /* ---------- Jam dinding ---------- */
  drawClocks(ctx) {
    const bg = this.scene.bg;
    if (!bg || !bg.clocks || !bg.clocks.length) return;
    const t = this.st.time % 1440;
    const mAng = ((t % 60) / 60) * Math.PI * 2;
    const hAng = (((t / 60) % 12) / 12) * Math.PI * 2;
    for (const c of bg.clocks) {
      const a = c.side === 'R' ? c.s : 0;
      const b = c.side === 'R' ? 0 : c.s;
      const cx = this.offX + isoX(a, b);
      const cy = this.offY + isoY(a, b, c.z);
      const hand = (ang, len, col) => {
        ctx.fillStyle = col;
        for (let i = 1; i <= len; i++) {
          const u = Math.sin(ang) * i;
          const v = Math.cos(ang) * i;
          const x = Math.round(cx + u);
          const y = Math.round(cy - v + (c.side === 'R' ? u / 2 : -u / 2));
          ctx.fillRect(x, y, 1, 1);
        }
      };
      hand(mAng, 3, '#2a2230');
      hand(hAng, 2, '#e5484d');
      ctx.fillStyle = '#2a2230';
      ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1);
    }
  },

  /* ---------- Transisi pindah ruangan: belah ketupat piksel ---------- */
  drawWipe(ctx, k) {
    const vw = this.vw;
    const vh = this.vh;
    const cell = 14;
    ctx.fillStyle = '#0e0a16';
    ctx.beginPath();
    for (let y = 0; y <= vh + cell; y += cell) {
      for (let x = 0; x <= vw + cell; x += cell) {
        const off = ((x + y * 0.5) / (vw + vh * 0.5)) * 0.55;
        const r = clamp(k * 1.55 - off, 0, 1) * cell * 1.02;
        if (r <= 0.3) continue;
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.closePath();
      }
    }
    ctx.fill();
  },

  /* ---------- Burung ---------- */
  updateBirds(dt, W) {
    const B = this.birds;
    if (B) {
      B.x += B.vx * dt;
      B.t += dt;
      if (B.x < -60 || B.x > this.vw + 60) this.birds = null;
      return;
    }
    this.birdT = (this.birdT == null ? rand(6, 16) : this.birdT) - dt;
    if (this.birdT > 0) return;
    this.birdT = rand(25, 55);
    if (this.phase === 'malam' || W.rain > 0.1 || W.fog > 0.5) return;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const n = 3 + Math.floor(Math.random() * 4);
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([-i * rand(5, 9) * 1, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rand(3, 5), rand(0, 6)]);
    this.birds = { x: dir > 0 ? -30 : this.vw + 30, y: rand(0.12, 0.3), vx: dir * rand(16, 24), t: 0, pts, dir };
  },

  drawBirds(ctx) {
    const B = this.birds;
    if (!B) return;
    const hz = this._hz || this.vh * 0.4;
    const by = Math.round(B.y * hz + 6);
    ctx.fillStyle = this.phase === 'sore' ? '#4a3550' : '#34384a';
    for (const [dx, dy, ph] of B.pts) {
      const x = Math.round(B.x + dx * B.dir);
      const y = Math.round(by + dy + Math.sin(B.t * 2 + ph) * 1.5);
      const up = Math.floor(B.t * 6 + ph) % 2;
      if (up) {
        ctx.fillRect(x - 2, y, 1, 1);
        ctx.fillRect(x - 1, y + 1, 1, 1);
        ctx.fillRect(x, y + 1, 1, 1);
        ctx.fillRect(x + 1, y, 1, 1);
      } else {
        ctx.fillRect(x - 2, y + 1, 1, 1);
        ctx.fillRect(x - 1, y, 1, 1);
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(x + 1, y + 1, 1, 1);
      }
    }
  },

  /* ---------- Jalan raya & kendaraan di kejauhan ---------- */
  updateTraffic(dt) {
    const cars = this.cars || (this.cars = []);
    const vw = this.vw;
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i];
      c.x += c.v * dt;
      if (c.amb) c.t += dt;
      if ((c.v > 0 && c.x > vw + 30) || (c.v < 0 && c.x < -30)) cars.splice(i, 1);
    }
    this.carT = (this.carT == null ? 1 : this.carT) - dt;
    if (this.carT <= 0) {
      const night = this.phase === 'malam';
      this.carT = rand(night ? 4 : 2.2, night ? 9 : 6);
      if (cars.length < 6) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const r = Math.random();
        const kind = r < 0.18 ? 'bus' : r < 0.45 ? 'moto' : 'car';
        const col = kind === 'bus' ? choice(['#5ab0d8', '#6fbf6a', '#e8784a']) : choice(CAR_COLS);
        cars.push({ x: dir > 0 ? -20 : vw + 20, v: dir * (kind === 'moto' ? rand(26, 34) : rand(17, 26)), kind, col, lane: dir > 0 ? 1 : 0 });
      }
    }
  },

  /** Ambulans melintas di jalan latar (dipanggil saat pasien IGD datang). */
  queueAmbulance() {
    const cars = this.cars || (this.cars = []);
    cars.push({ x: this.vw + 24, v: -40, kind: 'amb', col: '#f4f6f8', lane: 0, amb: true, t: 0 });
  },

  drawRoad(ctx, hz) {
    const vw = this.vw;
    const night = this.phase === 'malam';
    const y0 = hz + 4;
    const wet = this.wx && this.wx.wet > 0.2;
    ctx.fillStyle = night ? '#2c2f3a' : wet ? '#5a5f6c' : '#6b6f7a';
    ctx.fillRect(0, y0, vw, 7);
    ctx.fillStyle = night ? '#3b3f4c' : '#8a8e98';
    ctx.fillRect(0, y0, vw, 1);
    ctx.fillStyle = night ? '#1f222b' : '#555a64';
    ctx.fillRect(0, y0 + 6, vw, 1);
    ctx.fillStyle = night ? '#8a8668' : '#e9e4d0';
    for (let x = 0; x < vw; x += 8) ctx.fillRect(x, y0 + 3, 4, 1);
    if (wet) {
      ctx.fillStyle = 'rgba(200,215,235,0.25)';
      for (let x = 7; x < vw; x += 23) ctx.fillRect(x, y0 + 1, 6, 1);
    }
    const cars = this.cars || [];
    const calm = this.root.classList.contains('pcl-calm');
    for (const c of cars) {
      const flash = c.amb ? (calm ? 0 : Math.floor(c.t * 5) % 2) : 0;
      const spr = vehicleSprite(c.kind, c.col, night, flash);
      const x = Math.round(c.x);
      const y = y0 + (c.lane ? 0 : -3);
      if (c.v < 0) {
        ctx.save();
        ctx.translate(x + spr.w / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(spr.canvas, -spr.w / 2, y);
        ctx.restore();
      } else ctx.drawImage(spr.canvas, x - spr.w / 2, y);
      if (night && c.kind !== 'moto') {
        // sorot lampu depan
        const fx = c.v > 0 ? x + spr.w / 2 : x - spr.w / 2;
        ctx.fillStyle = 'rgba(255,240,180,0.18)';
        ctx.fillRect(c.v > 0 ? fx : fx - 8, y + 3, 8, 3);
      }
    }
  },

  /** Bobot kasus karena event harian (ditimpa oleh modul event). */
  eventWeight() {
    return 1;
  },

  /** Bobot kasus musiman (dipakai pickCase). */
  seasonWeight(c) {
    const w = this.st.wx;
    if (!w || (w.kind !== 'hujan' && w.kind !== 'badai' && w.kind !== 'gerimis')) return 1;
    const key = String((c.mp || '') + ' ' + c.id).toLowerCase();
    return WET_CASE_RE.test(key) ? 2.2 : 1;
  },

  /** Ringkasan prakiraan untuk kartu hari baru & HUD. */
  wxForecast() {
    const w = this.ensureWeather();
    const K = WX_KINDS[w.kind] || WX_KINDS.cerah;
    let txt = K.icon + ' ' + K.name;
    if (w.s != null) txt += ' sekitar ' + fmtClock(w.s) + '–' + fmtClock(w.e);
    return { kind: w.kind, icon: K.icon, name: K.name, text: txt, wet: w.s != null, season: rainySeason() ? 'Musim hujan' : 'Musim kemarau' };
  },
});
