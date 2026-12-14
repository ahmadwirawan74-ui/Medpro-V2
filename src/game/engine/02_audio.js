
/* ===================================================================
 * 02 — AUDIO: efek suara 8-bit & musik chiptune (Web Audio API)
 * =================================================================== */

/* 5.0: beberapa lagu latar (dipilih lewat Pemutar Piringan Hitam) */
const PIXEL_TRACKS = [
  {
    name: 'Chiptune Santai', bpm: 92, lead: 'square', vol: 0.026, hat: true,
    mel: [81, 0, 84, 0, 81, 79, 77, 0, 77, 0, 81, 0, 79, 77, 74, 0, 74, 77, 82, 0, 81, 0, 79, 0, 76, 79, 84, 0, 82, 81, 79, 0, 81, 0, 84, 86, 84, 81, 77, 0, 81, 0, 79, 77, 74, 0, 77, 0, 79, 0, 77, 74, 70, 0, 74, 0, 72, 76, 79, 82, 81, 0, 0, 0],
    bass: [41, 48, 38, 45, 34, 41, 36, 43, 41, 48, 38, 45, 34, 41, 36, 43],
  },
  {
    name: 'Lo-fi Hujan', bpm: 72, lead: 'triangle', vol: 0.05, crackle: true,
    mel: [76, 0, 0, 74, 72, 0, 69, 0, 0, 0, 72, 0, 74, 0, 0, 0, 76, 0, 79, 0, 76, 74, 72, 0, 74, 0, 0, 0, 0, 0, 0, 0, 72, 0, 0, 69, 67, 0, 69, 0, 0, 0, 72, 0, 69, 0, 0, 0, 67, 0, 69, 72, 74, 0, 72, 0, 69, 0, 0, 0, 0, 0, 0, 0],
    bass: [45, 45, 45, 45, 41, 41, 41, 41, 38, 38, 38, 38, 40, 40, 40, 40],
    pad: [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 62]],
  },
  {
    name: 'Keroncong Piksel', bpm: 104, lead: 'square', vol: 0.022, cak: true,
    mel: [72, 0, 76, 0, 79, 0, 77, 76, 74, 0, 0, 0, 72, 0, 0, 0, 74, 0, 77, 0, 81, 0, 79, 77, 76, 0, 0, 0, 0, 0, 0, 0, 79, 0, 81, 79, 77, 0, 76, 74, 72, 0, 74, 0, 76, 0, 0, 0, 74, 0, 72, 0, 71, 0, 74, 0, 72, 0, 0, 0, 0, 0, 0, 0],
    bass: [36, 43, 36, 43, 41, 48, 41, 48, 43, 38, 43, 38, 36, 43, 36, 43],
    pad: [[60, 64, 67], [60, 65, 69], [59, 62, 67], [60, 64, 67]],
  },
];

class PixelAudio {
  constructor(settings) {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.muted = !!settings.muted;
    this.musicOn = settings.music !== false;
    this.volume = typeof settings.volume === 'number' ? settings.volume : 0.7;
    this._noiseBuf = null;
    this._musicTimer = null;
    this._step = 0;
    this._nextTime = 0;
    this._night = false;
    this._lastStep = 0;
    this.track = Math.max(0, Math.min(PIXEL_TRACKS.length - 1, settings.track | 0));
  }

  setTrack(i) {
    this.track = Math.max(0, Math.min(PIXEL_TRACKS.length - 1, i | 0));
    this._step = 0;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.connect(this.master);
        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0.55;
        this.musicBus.connect(this.master);
        const len = Math.floor(this.ctx.sampleRate * 0.5);
        this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this._noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.applyVolume();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      if (this.musicOn && !this._musicTimer) this.startMusic();
    } catch (e) {
      console.warn('[Pixel Clinic] audio tidak tersedia', e);
    }
  }

  applyVolume() {
    if (!this.master) return;
    this.master.gain.value = this.muted ? 0 : this.volume * 0.9;
  }

  setMuted(m) {
    this.muted = m;
    this.applyVolume();
  }

  setMusic(on) {
    this.musicOn = on;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  tone(freq, dur, o) {
    if (!this.ctx || this.muted) return;
    o = o || {};
    const t0 = this.ctx.currentTime + (o.delay || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + o.slide), t0 + dur);
    const v = o.vol == null ? 0.12 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(o.bus || this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, o) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    o = o || {};
    const t0 = this.ctx.currentTime + (o.delay || 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.value = o.freq || 1200;
    const g = this.ctx.createGain();
    const v = o.vol == null ? 0.08 : o.vol;
    g.gain.setValueAtTime(v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    if (dur > 0.3) src.loop = true;
    src.start(t0, Math.random() * 0.3);
    src.stop(t0 + dur + 0.02);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'step': {
        const now = performance.now();
        if (now - this._lastStep < 120) return;
        this._lastStep = now;
        this.noise(0.045, { freq: 700 + Math.random() * 500, vol: 0.05 });
        break;
      }
      case 'click':
        this.tone(880, 0.05, { type: 'square', vol: 0.06 });
        break;
      case 'open':
        this.tone(660, 0.05, { vol: 0.06 });
        this.tone(990, 0.07, { vol: 0.06, delay: 0.05 });
        break;
      case 'close':
        this.tone(990, 0.05, { vol: 0.05 });
        this.tone(660, 0.07, { vol: 0.05, delay: 0.05 });
        break;
      case 'coin':
        this.tone(988, 0.07, { type: 'square', vol: 0.09 });
        this.tone(1319, 0.2, { type: 'square', vol: 0.09, delay: 0.07 });
        break;
      case 'buy':
        this.tone(784, 0.06, { vol: 0.08 });
        this.tone(1047, 0.06, { vol: 0.08, delay: 0.06 });
        this.tone(1319, 0.16, { vol: 0.08, delay: 0.12 });
        break;
      case 'heal':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', vol: 0.16, delay: i * 0.08 }));
        this.tone(1568, 0.3, { type: 'square', vol: 0.04, delay: 0.32 });
        break;
      case 'levelup':
        [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.14, { type: 'square', vol: 0.08, delay: i * 0.07 }));
        this.tone(1568, 0.5, { type: 'triangle', vol: 0.15, delay: 0.42 });
        this.tone(784, 0.5, { type: 'triangle', vol: 0.1, delay: 0.42 });
        break;
      case 'error':
        this.tone(180, 0.12, { type: 'square', vol: 0.07 });
        this.tone(140, 0.16, { type: 'square', vol: 0.07, delay: 0.1 });
        break;
      case 'door':
        this.noise(0.25, { freq: 500, vol: 0.06, filter: 'bandpass' });
        this.tone(330, 0.08, { type: 'triangle', vol: 0.06, delay: 0.05 });
        break;
      case 'bell':
        this.tone(1319, 0.35, { type: 'triangle', vol: 0.12 });
        this.tone(1047, 0.45, { type: 'triangle', vol: 0.1, delay: 0.22 });
        break;
      case 'siren':
        for (let i = 0; i < 4; i++) {
          this.tone(880, 0.16, { type: 'square', vol: 0.045, delay: i * 0.34 });
          this.tone(660, 0.16, { type: 'square', vol: 0.045, delay: i * 0.34 + 0.17 });
        }
        break;
      case 'paper':
        this.noise(0.06, { vol: 0.05 });
        this.tone(980, 0.04, { type: 'triangle', vol: 0.05, delay: 0.04 });
        break;
      case 'diag':
        this.tone(600, 0.05, { type: 'triangle', vol: 0.07 });
        this.tone(760, 0.05, { type: 'triangle', vol: 0.07, delay: 0.07 });
        break;
      case 'diagDone':
        this.tone(880, 0.08, { type: 'square', vol: 0.07 });
        this.tone(1175, 0.14, { type: 'square', vol: 0.07, delay: 0.08 });
        break;
      case 'hit3':
        this.tone(1175, 0.1, { type: 'square', vol: 0.1 });
        this.tone(1568, 0.16, { type: 'square', vol: 0.08, delay: 0.05 });
        break;
      case 'hit2':
        this.tone(880, 0.12, { type: 'square', vol: 0.09 });
        break;
      case 'hit1':
        this.tone(330, 0.14, { type: 'sawtooth', vol: 0.06, slide: -120 });
        break;
      case 'bubble':
        this.tone(400 + Math.random() * 300, 0.06, { type: 'sine', vol: 0.06, slide: 300 });
        break;
      case 'sleep':
        [659, 523, 440, 349].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.12, delay: i * 0.18 }));
        break;
      case 'place':
        this.noise(0.08, { freq: 300, vol: 0.1 });
        this.tone(220, 0.08, { type: 'triangle', vol: 0.1 });
        break;
      case 'pickup':
        this.tone(440, 0.06, { type: 'triangle', vol: 0.1, slide: 200 });
        break;
      case 'angry':
        this.tone(220, 0.15, { type: 'sawtooth', vol: 0.06 });
        this.tone(185, 0.2, { type: 'sawtooth', vol: 0.06, delay: 0.12 });
        break;
      case 'meow':
        this.tone(700, 0.25, { type: 'triangle', vol: 0.08, slide: 300 });
        this.tone(900, 0.2, { type: 'triangle', vol: 0.06, delay: 0.2, slide: -350 });
        break;
      case 'quest':
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.12, { type: 'square', vol: 0.07, delay: i * 0.06 }));
        break;
      case 'drink':
        for (let i = 0; i < 4; i++) this.tone(300 + i * 80, 0.06, { type: 'sine', vol: 0.08, delay: i * 0.07, slide: 120 });
        break;
      default:
        this.tone(660, 0.05, { vol: 0.05 });
    }
  }

  /* --- 5.0: hujan (loop derau) & guntur --- */
  /**
   * 5.9: suara auskultasi sintetis untuk pemeriksaan fisik.
   * kind: vesikuler | lemah | bronkial | wheeze | crackles | stridor | normal | jauh | murmur_s | murmur_d |
   *       gallop | ireguler | gesek | usus_normal | usus_cepat | usus_lambat | djj | djj_lambat
   */
  ausc(kind, o) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    o = o || {};
    const ctx = this.ctx;
    if (this._auscNodes) for (const n of this._auscNodes) try { n.stop(); } catch (e) { /* sudah berhenti */ }
    const nodes = (this._auscNodes = []);
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(this.sfxBus);
    const T = ctx.currentTime + 0.05;
    const seg = (start, dur, freq, q, vol, type, peak, sweep) => {
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.setValueAtTime(freq, start);
      if (sweep) f.frequency.linearRampToValueAtTime(freq * sweep, start + dur);
      f.Q.value = q || 0.7;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + dur * (peak == null ? 0.35 : peak));
      g.gain.linearRampToValueAtTime(0.0001, start + dur);
      src.connect(f);
      f.connect(g);
      g.connect(out);
      src.start(start, Math.random() * 0.3);
      src.stop(start + dur + 0.05);
      nodes.push(src);
    };
    const thump = (start, freq, dur, vol) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.6, start);
      osc.frequency.exponentialRampToValueAtTime(freq, start + dur * 0.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.03);
      nodes.push(osc);
    };
    const tonal = (start, dur, freq, vol, type) => {
      const osc = ctx.createOscillator();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.linearRampToValueAtTime(freq * 0.9, start + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + dur * 0.2);
      g.gain.linearRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.03);
      nodes.push(osc);
    };
    const rr = Math.max(10, Math.min(40, o.rr || 18));
    const per = Math.max(1.6, Math.min(3.4, 60 / rr));
    const breath = (vol, fn) => {
      for (let i = 0; i < 2; i++) {
        const t = T + i * per;
        const ti = per * 0.38;
        seg(t, ti, 450, 0.6, 0.11 * vol, 'lowpass', 0.6);
        seg(t + ti, per * 0.3, 320, 0.6, 0.035 * vol, 'lowpass', 0.15);
        if (fn) fn(t, ti);
      }
    };
    const hr = Math.max(40, Math.min(180, o.hr || 80));
    const hp = 60 / hr;
    const s2 = Math.min(0.34, hp * 0.4);
    const heart = (vol, fn, irr) => {
      let t = T;
      for (let i = 0; i < Math.max(4, Math.round(3.2 / hp)); i++) {
        thump(t, 55, 0.12, 0.55 * vol);
        thump(t + s2, 78, 0.09, 0.4 * vol);
        if (fn) fn(t);
        t += hp * (irr ? 0.55 + Math.random() * 0.9 : 1);
      }
    };
    const gurgle = (t, n, base) => {
      for (let j = 0; j < n; j++) seg(t + j * 0.05, 0.045, base + Math.random() * base * 0.8, 3, 0.07, 'bandpass', 0.3, 1.4);
    };
    switch (kind) {
      case 'vesikuler': breath(1); break;
      case 'lemah': breath(0.3); break;
      case 'bronkial':
        for (let i = 0; i < 2; i++) {
          const t = T + i * per;
          seg(t, per * 0.36, 1100, 0.9, 0.11, 'bandpass', 0.5);
          seg(t + per * 0.45, per * 0.42, 1000, 0.9, 0.12, 'bandpass', 0.4);
        }
        break;
      case 'wheeze': breath(0.8, (t, ti) => { tonal(t + ti, per * 0.5, 430, 0.05); tonal(t + ti + 0.05, per * 0.45, 580, 0.03); }); break;
      case 'crackles': breath(0.9, (t, ti) => { for (let k = 0; k < 9; k++) seg(t + ti * (0.35 + Math.random() * 0.6), 0.022, 1600 + Math.random() * 1400, 1.2, 0.09, 'bandpass', 0.15); }); break;
      case 'stridor': breath(0.6, (t, ti) => tonal(t, ti, 760, 0.06, 'sawtooth')); break;
      case 'normal': heart(1); break;
      case 'jauh': heart(0.3); break;
      case 'murmur_s': heart(1, (t) => seg(t + 0.06, s2 - 0.09, 380, 0.9, 0.07, 'bandpass', 0.5)); break;
      case 'murmur_d': heart(1, (t) => seg(t + s2 + 0.05, Math.min(0.32, hp - s2 - 0.1), 220, 0.8, 0.05, 'lowpass', 0.12)); break;
      case 'gallop': heart(1, (t) => thump(t + s2 + 0.15, 40, 0.09, 0.28)); break;
      case 'ireguler': heart(1, null, true); break;
      case 'gesek': heart(0.8, (t) => { seg(t + 0.03, 0.12, 2200, 2, 0.05, 'bandpass', 0.3); seg(t + s2 + 0.03, 0.1, 2200, 2, 0.04, 'bandpass', 0.3); }); break;
      case 'usus_normal': for (let i = 0; i < 4; i++) gurgle(T + 0.3 + i * 0.9 + Math.random() * 0.4, 3 + ((Math.random() * 3) | 0), 500); break;
      case 'usus_cepat': for (let i = 0; i < 10; i++) gurgle(T + 0.1 + i * 0.32 + Math.random() * 0.15, 4, 900 + Math.random() * 900); break;
      case 'usus_lambat': gurgle(T + 1.6, 2, 380); break;
      case 'djj':
      case 'djj_lambat': {
        const bp = kind === 'djj' ? 60 / 140 : 60 / 95;
        for (let t = T; t < T + 3.2; t += bp) {
          seg(t, 0.16, 520, 1.4, 0.09, 'bandpass', 0.3);
          thump(t, 95, 0.07, 0.18);
        }
        break;
      }
      default: breath(1);
    }
  }

  setRain(level) {
    if (!this.ctx || !this._noiseBuf) return;
    const now = this.ctx.currentTime;
    if (!this._rain) {
      if (level <= 0.01) return;
      try {
        const len = Math.floor(this.ctx.sampleRate * 2.2);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = last * 0.55 + w * 0.45;
          d[i] = last + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 2.5 : 0);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1600;
        f.Q.value = 0.35;
        const g = this.ctx.createGain();
        g.gain.value = 0;
        src.connect(f);
        f.connect(g);
        g.connect(this.sfxBus);
        src.start();
        this._rain = { src, g, lvl: 0 };
      } catch (e) {
        return;
      }
    }
    const v = Math.max(0, Math.min(1, level)) * 0.075;
    if (Math.abs(v - this._rain.lvl) < 0.002) return;
    this._rain.lvl = v;
    this._rain.g.gain.setTargetAtTime(v, now, 0.6);
  }

  thunder(k) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    const vol = 0.16 * (k == null ? 1 : k);
    this.noise(1.8, { freq: 160, vol, filter: 'lowpass' });
    this.noise(1.2, { freq: 320, vol: vol * 0.6, filter: 'lowpass', delay: 0.12 });
    this.noise(0.25, { freq: 900, vol: vol * 0.35, filter: 'lowpass' });
  }

  /* --- Musik latar chiptune santai (prosedural) --- */
  startMusic() {
    if (!this.ctx || !this.musicOn || this._musicTimer) return;
    this._nextTime = this.ctx.currentTime + 0.1;
    this._step = 0;
    this._musicTimer = setInterval(() => this._schedule(), 90);
  }
  stopMusic() {
    if (this._musicTimer) clearInterval(this._musicTimer);
    this._musicTimer = null;
  }
  setNight(n) {
    this._night = n;
  }
  _schedule() {
    if (!this.ctx) return;
    const T = PIXEL_TRACKS[this.track] || PIXEL_TRACKS[0];
    const spb = 60 / T.bpm / 2; // seperdelapan ketukan
    const MEL = T.mel;
    const BASS = T.bass;
    const toF = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const night = this._night && this.track === 0;
    while (this._nextTime < this.ctx.currentTime + 0.25) {
      const s = this._step % MEL.length;
      const t = this._nextTime;
      const delay = Math.max(0, t - this.ctx.currentTime);
      if (!this.muted) {
        const m = MEL[s];
        if (m) {
          const note = night ? m - 12 : m;
          this.tone(toF(note), spb * (T.lead === 'triangle' ? 2.4 : 1.6), { type: night ? 'triangle' : T.lead, vol: night ? 0.05 : T.vol, delay, bus: this.musicBus });
        }
        if (s % 4 === 0) {
          const b = BASS[Math.floor(s / 4) % BASS.length];
          this.tone(toF(b), spb * 3.4, { type: 'triangle', vol: 0.09, delay, bus: this.musicBus });
        }
        if (T.pad && s % 16 === 0) {
          const ch = T.pad[Math.floor(s / 16) % T.pad.length];
          if (T.cak) {
            /* keroncong: "cak" ditaruh di ketukan lemah (lihat bawah) */
          } else for (const n of ch) this.tone(toF(n), spb * 14, { type: 'sine', vol: 0.018, delay, bus: this.musicBus, attack: 0.25 });
        }
        if (T.cak && s % 2 === 1) {
          const ch = T.pad[Math.floor(s / 16) % T.pad.length];
          for (const n of ch) this.tone(toF(n + 12), spb * 0.5, { type: 'square', vol: 0.008, delay, bus: this.musicBus });
        }
        if (T.hat && s % 4 === 2 && !night) this.noise(0.03, { freq: 6000, vol: 0.012, filter: 'highpass', delay });
        if (T.crackle && Math.random() < 0.35) this.noise(0.01, { freq: 3000 + Math.random() * 3000, vol: 0.006, filter: 'highpass', delay: delay + Math.random() * spb });
        if (T.crackle && s % 8 === 4) this.noise(0.05, { freq: 900, vol: 0.02, filter: 'bandpass', delay });
      }
      this._nextTime += spb;
      this._step++;
    }
  }

  destroy() {
    this.stopMusic();
    try {
      if (this._rain) this._rain.src.stop();
    } catch (e) {
      /* abaikan */
    }
    this._rain = null;
    try {
      if (this.ctx) this.ctx.close();
    } catch (e) {
      /* abaikan */
    }
    this.ctx = null;
  }
}
