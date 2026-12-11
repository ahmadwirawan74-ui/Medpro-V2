/* ===================================================================
 * 14 — PENCAPAIAN, TROFI & EFEK HADIAH (5.0)
 *   31 pencapaian dengan hadiah (koin/XP, beberapa membuka item eksklusif),
 *   banner naik level/pencapaian, koin & XP terbang ke HUD, lemari trofi
 *   di rumah ikut terisi, dan kartu hari baru (prakiraan cuaca + event).
 * =================================================================== */

let PCL_TROPHIES = 0;

const ACHS = [
  { id: 'case1', name: 'Pasien Pertama', desc: 'Selesaikan 1 kasus pasien.', icon: '🩺', t: 1, v: (s) => s.stats.cases, coins: 30 },
  { id: 'case25', name: 'Dokter Muda', desc: 'Selesaikan 25 kasus.', icon: '🎓', t: 25, v: (s) => s.stats.cases, coins: 150 },
  { id: 'case100', name: 'Dokter Andal', desc: 'Selesaikan 100 kasus.', icon: '🏅', t: 100, v: (s) => s.stats.cases, coins: 400, item: 'trophy_gold' },
  { id: 'case300', name: 'Dokter Legendaris', desc: 'Selesaikan 300 kasus.', icon: '👑', t: 300, v: (s) => s.stats.cases, coins: 1000 },
  { id: 'dx50', name: 'Diagnosis Jitu', desc: 'Tegakkan 50 diagnosis yang tepat.', icon: '🎯', t: 50, v: (s) => s.stats.dxOk, coins: 200 },
  { id: 'gradeS', name: 'Sempurna!', desc: 'Raih nilai S pertamamu.', icon: '🌟', t: 1, v: (s, c) => c.gradeS || 0, coins: 60 },
  { id: 'gradeA25', name: 'Langganan Nilai A', desc: 'Raih nilai A/S pada 25 kasus.', icon: '🅰️', t: 25, v: (s) => s.stats.gradeA, coins: 220 },
  { id: 'igd10', name: 'Pahlawan IGD', desc: 'Tangani 10 pasien IGD.', icon: '🚑', t: 10, v: (s) => s.stats.igd, coins: 180 },
  { id: 'night', name: 'Jaga Malam', desc: 'Selesaikan kasus setelah pukul 20:00.', icon: '🌙', t: 1, v: (s, c) => c.nightCase || 0, coins: 60 },
  { id: 'racik10', name: 'Peracik Ulung', desc: 'Racik 10 obat berkualitas Sempurna.', icon: '💊', t: 10, v: (s) => s.stats.perfect, coins: 150 },
  { id: 'lab25', name: 'Analis Cekatan', desc: 'Proses 25 pemeriksaan lab/radiologi.', icon: '🧪', t: 25, v: (s) => s.stats.labs, coins: 150 },
  { id: 'visite20', name: 'Visite Rajin', desc: 'Lakukan 20 visite rawat inap.', icon: '🛏️', t: 20, v: (s) => s.stats.visite, coins: 180 },
  { id: 'tensi5', name: 'Telinga Emas', desc: 'Ukur tensi bintang tiga 5 kali.', icon: '🩺', t: 5, v: (s) => (s.mg && s.mg.perfect && s.mg.perfect.tensi) || 0, coins: 150 },
  { id: 'rosc', name: 'Penyelamat Nyawa', desc: 'Capai ROSC di simulasi RJP 3 kali.', icon: '🫀', t: 3, v: (s, c) => c.rosc || 0, coins: 180 },
  { id: 'ekg', name: 'Mata Elang EKG', desc: 'Tebak 5/5 ritme benar dalam satu sesi.', icon: '📈', t: 1, v: (s, c) => c.ekgPerfect || 0, coins: 120 },
  { id: 'kuis', name: 'Cepat & Tepat', desc: 'Jawab 5/5 Kuis Kilat Diagnosis.', icon: '⚡', t: 1, v: (s, c) => c.kuisPerfect || 0, coins: 120 },
  { id: 'cuci', name: 'Tangan Bersih', desc: 'Selesaikan latihan cuci tangan tanpa satu kesalahan pun.', icon: '🧼', t: 1, v: (s, c) => c.cuciPerfect || 0, coins: 80 },
  { id: 'mg20', name: 'Rajin Berlatih', desc: 'Selesaikan 20 mini-game latihan.', icon: '🏋️', t: 20, v: (s) => Object.values((s.mg && s.mg.plays) || {}).reduce((a, b) => a + b, 0), coins: 200 },
  { id: 'cat', name: 'Sahabat Si Oren', desc: 'Elus kucing di 7 hari berbeda.', icon: '🐱', t: 7, v: (s, c) => c.petDays || 0, coins: 100, item: 'cat_bed' },
  { id: 'cozy5', name: 'Rumah Nyaman', desc: 'Capai Cozy Level 5.', icon: '🏡', t: 5, v: (s) => cozyLevel(cozyPoints(s)), coins: 200 },
  { id: 'fashion', name: 'Dokter Modis', desc: 'Miliki 6 pakaian/aksesori baru.', icon: '👔', t: 6, v: (s) => Math.max(0, s.owned.outfits.length - 2) + s.owned.acc.length, coins: 150 },
  { id: 'rich', name: 'Pengusaha Klinik', desc: 'Kumpulkan total 5.000 koin dari pasien.', icon: '💰', t: 5000, v: (s) => s.stats.coinsEarned, coins: 300 },
  { id: 'tier1', name: 'Puskesmas!', desc: 'Naikkan klinik menjadi Puskesmas.', icon: '🏥', t: 1, v: (s) => (s.fac.tier >= 1 ? 1 : 0), coins: 200 },
  { id: 'tier2', name: 'Rumah Sakit!', desc: 'Naikkan Puskesmas menjadi Rumah Sakit.', icon: '🏨', t: 1, v: (s) => (s.fac.tier >= 2 ? 1 : 0), coins: 500 },
  { id: 'staff', name: 'Tim Lengkap', desc: 'Rekrut perawat, analis, apoteker & radiografer.', icon: '👥', t: 4, v: (s) => Object.values(s.fac.staff || {}).filter(Boolean).length, coins: 300 },
  { id: 'lvl10', name: 'Level 10', desc: 'Capai level 10.', icon: '⭐', t: 10, v: (s) => s.level, coins: 250 },
  { id: 'day7', name: 'Seminggu Bertugas', desc: 'Capai hari ke-7.', icon: '📅', t: 7, v: (s) => s.day, coins: 120 },
  { id: 'day30', name: 'Veteran', desc: 'Capai hari ke-30.', icon: '🎖️', t: 30, v: (s) => s.day, coins: 500 },
  { id: 'steps', name: 'Penjelajah', desc: 'Berjalan 10.000 langkah.', icon: '👟', t: 10000, v: (s) => s.stats.steps, coins: 150 },
  { id: 'rain', name: 'Hujan-hujanan', desc: 'Jalan-jalan di halaman saat hujan turun.', icon: '🌧️', t: 1, v: (s, c) => c.rainWalk || 0, coins: 50 },
  { id: 'gift', name: 'Dokter Kesayangan', desc: 'Terima 5 oleh-oleh dari pasien.', icon: '🎁', t: 5, v: (s, c) => c.gifts || 0, coins: 150 },
];

Object.assign(PixelClinicGame.prototype, {
  achData() {
    const st = this.st;
    if (!st.ach || typeof st.ach !== 'object') st.ach = {};
    st.ach.got = st.ach.got || {};
    st.ach.cnt = st.ach.cnt || {};
    PCL_TROPHIES = Object.keys(st.ach.got).length;
    return st.ach;
  },

  /** Peristiwa yang tidak tercatat di statistik biasa. */
  achEvent(type, d) {
    const A = this.achData();
    const c = A.cnt;
    d = d || {};
    if (type === 'case') {
      if (d.grade === 'S') c.gradeS = (c.gradeS || 0) + 1;
      if (d.time >= 1200) c.nightCase = (c.nightCase || 0) + 1;
    } else if (type === 'mg') {
      const info = d.info || {};
      if (d.kind === 'rjp' && info.rosc) c.rosc = (c.rosc || 0) + 1;
      if (d.kind === 'ekg' && info.right >= 5) c.ekgPerfect = (c.ekgPerfect || 0) + 1;
      if (d.kind === 'kuis' && info.right >= 5) c.kuisPerfect = (c.kuisPerfect || 0) + 1;
      if (d.kind === 'cuci' && info.mist === 0 && info.right >= 3) c.cuciPerfect = (c.cuciPerfect || 0) + 1;
    } else if (type === 'pet') c.petDays = (c.petDays || 0) + 1;
    else if (type === 'gift') c.gifts = (c.gifts || 0) + 1;
    else if (type === 'rain') c.rainWalk = 1;
    this.checkAch();
  },

  checkAch() {
    const A = this.achData();
    const st = this.st;
    if (!st.started) return;
    for (const a of ACHS) {
      if (A.got[a.id]) continue;
      let v = 0;
      try {
        v = a.v(st, A.cnt) || 0;
      } catch (e) {
        v = 0;
      }
      if (v >= a.t) this.unlockAch(a);
    }
  },

  unlockAch(a) {
    const A = this.achData();
    if (A.got[a.id]) return;
    A.got[a.id] = this.st.day;
    PCL_TROPHIES = Object.keys(A.got).length;
    if (a.coins) this.addCoins(a.coins, true);
    this.gainXP(Math.round((a.coins || 50) / 4));
    let extra = '';
    if (a.item && ITEMS[a.item]) {
      const inv = this.st.house.inv;
      inv[a.item] = (inv[a.item] || 0) + 1;
      extra = ' • Hadiah: ' + ITEMS[a.item].name + ' (di inventaris dekorasi)';
    }
    this.banner({ kind: 'ach', icon: a.icon, k: 'Pencapaian terbuka', t: a.name, s: a.desc + ' +' + (a.coins || 0) + ' koin' + extra });
    const p = this.player;
    const x = isoX(p.a, p.b);
    const y = isoY(p.a, p.b, 20);
    if (!this.root.classList.contains('pcl-calm')) for (let i = 0; i < 18; i++) this.spawnParticle('confetti', x + rand(-6, 6), y);
    this.audio.play('quest');
    setTimeout(() => this.running && this.audio.play('coin'), 450);
    this.requestSave();
  },

  /* ---------- Panel pencapaian ---------- */
  openAchievements() {
    this.openPanel(
      'ach', 'Pencapaian & Trofi', 'star',
      (b) => {
        const A = this.achData();
        const st = this.st;
        const got = Object.keys(A.got).length;
        const sum = h('div', 'pcl-ach-sum');
        sum.append(h('div', 'pcl-big', '🏆 ' + got + '/' + ACHS.length), h('div', 'pcl-small', 'Setiap pencapaian memberi koin & XP. Trofi yang terkumpul tampil di Lemari Trofi rumahmu (beli di Katalog).'));
        b.appendChild(sum);
        const grid = h('div', 'pcl-ach-grid');
        const list = ACHS.slice().sort((x, y) => (A.got[y.id] ? 1 : 0) - (A.got[x.id] ? 1 : 0));
        for (const a of list) {
          const done = !!A.got[a.id];
          let v = 0;
          try {
            v = a.v(st, A.cnt) || 0;
          } catch (e) {
            v = 0;
          }
          const card = h('div', 'pcl-ach' + (done ? '' : ' pcl-locked'));
          card.appendChild(h('div', 'pcl-ach-ic', a.icon));
          const body = h('div', 'pcl-ach-body');
          body.append(h('div', 'pcl-strong', a.name), h('div', 'pcl-small pcl-muted', a.desc));
          if (done) body.appendChild(h('div', 'pcl-xsmall pcl-ok-text', '✓ Terbuka hari ke-' + A.got[a.id] + ' • +' + (a.coins || 0) + ' koin' + (a.item && ITEMS[a.item] ? ' • ' + ITEMS[a.item].name : '')));
          else {
            const bar = h('div', 'pcl-ach-bar');
            const fill = h('div');
            fill.style.width = Math.min(100, (v / a.t) * 100).toFixed(1) + '%';
            bar.appendChild(fill);
            body.appendChild(bar);
            body.appendChild(h('div', 'pcl-xsmall pcl-muted', fmtNum(Math.min(v, a.t)) + ' / ' + fmtNum(a.t) + ' • hadiah ' + (a.coins || 0) + ' koin' + (a.item && ITEMS[a.item] ? ' + ' + ITEMS[a.item].name : '')));
          }
          card.appendChild(body);
          grid.appendChild(card);
        }
        b.appendChild(grid);
      },
      { wide: true, cls: 'pcl-doc' }
    );
  },

  /* ---------- Banner ---------- */
  banner(o) {
    const q = this._banQ || (this._banQ = []);
    q.push(o);
    if (!this._banOn) this.nextBanner();
  },
  nextBanner() {
    const q = this._banQ || [];
    const o = q.shift();
    if (!o || !this.running) {
      this._banOn = false;
      return;
    }
    this._banOn = true;
    const el = h('div', 'pcl-banner' + (o.kind === 'ach' ? ' pcl-ach-banner' : o.kind === 'day' ? ' pcl-day-banner' : ''));
    if (o.icon) el.appendChild(h('div', 'pcl-banner-ic', o.icon));
    el.appendChild(h('div', 'pcl-banner-k', o.k || ''));
    el.appendChild(h('div', 'pcl-banner-t', o.t || ''));
    if (o.s) el.appendChild(h('div', 'pcl-banner-s', o.s));
    this.root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('pcl-show'));
    const dur = o.dur || (q.length >= 2 ? 1600 : 2600);
    setTimeout(() => {
      el.classList.remove('pcl-show');
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
        this.nextBanner();
      }, 300);
    }, dur);
  },

  /* ---------- Koin & XP terbang ke HUD ---------- */
  queueFly(kind, n) {
    if (!(n > 0)) return;
    if (kind === 'coin') this._flyC = (this._flyC || 0) + n;
    else this._flyX = (this._flyX || 0) + n;
  },
  updateFly() {
    if (this.panel || this.title || this.fadeDir || this.sleeping) return;
    if (this._flyC) {
      this.flyTo('coin', this._flyC);
      this._flyC = 0;
    }
    if (this._flyX) {
      this.flyTo('xp', this._flyX);
      this._flyX = 0;
    }
  },
  flyTo(kind, n) {
    if (this.root.classList.contains('pcl-calm')) return;
    const target = kind === 'coin' ? this.hCoins && this.hCoins.parentElement : this.hLv && this.hLv.parentElement;
    if (!target || !this.canvas) return;
    const rr = this.root.getBoundingClientRect();
    const cr = this.canvas.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    if (!rr.width || !cr.width) return;
    const p = this.player;
    const k = cr.width / this.vw;
    const sx = cr.left - rr.left + (this.offX + isoX(p.a, p.b)) * k;
    const sy = cr.top - rr.top + (this.offY + isoY(p.a, p.b) - 30) * k;
    const tx = tr.left - rr.left + 18;
    const ty = tr.top - rr.top + tr.height / 2 - 8;
    const count = kind === 'coin' ? Math.min(7, Math.max(2, Math.ceil(n / 12))) : 1;
    for (let i = 0; i < count; i++) {
      let el;
      if (kind === 'coin') {
        el = iconEl('coin', 16);
        el.classList.add('pcl-fly');
      } else el = h('div', 'pcl-fly pcl-fly-xp', '+' + n + ' XP');
      const ox = sx + rand(-14, 14);
      const oy = sy + rand(-10, 6);
      el.style.left = ox + 'px';
      el.style.top = oy + 'px';
      el.style.transitionDelay = i * 0.06 + 's';
      this.root.appendChild(el);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          el.style.transform = 'translate(' + (tx - ox) + 'px,' + (ty - oy) + 'px) scale(0.8)';
          el.style.opacity = '0.2';
        })
      );
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 950 + i * 60);
    }
    setTimeout(() => {
      target.classList.remove('pcl-bump');
      void target.offsetWidth;
      target.classList.add('pcl-bump');
      if (kind === 'coin') this.audio.play('coin');
    }, 760 + count * 40);
  },

  /* ---------- Kartu hari baru: prakiraan & event ---------- */
  dayCardExtra(b) {
    const F = this.wxForecast();
    const box = h('div', 'pcl-note pcl-daycard');
    box.appendChild(h('div', 'pcl-strong', 'Prakiraan hari ini: ' + F.text));
    box.appendChild(h('div', 'pcl-small pcl-muted', F.season + (F.wet ? ' — kasus DBD, diare & ISPA lebih sering. Ingat 3M Plus & cuci tangan.' : F.kind === 'kabut' ? ' — kabut pagi, hati-hati di jalan.' : '.')));
    const ev = this.todayEvent ? this.todayEvent() : null;
    if (ev) {
      box.appendChild(h('div', 'pcl-strong pcl-daycard-ev', ev.icon + ' Event: ' + ev.name));
      box.appendChild(h('div', 'pcl-small', ev.desc));
    }
    b.appendChild(box);
  },
});
