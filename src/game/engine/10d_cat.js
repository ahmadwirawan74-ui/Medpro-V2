/* ===================================================================
 * 10d — SI OREN 2.0 (5.0): kucing bisa pindah ke rumah (kasur kucing),
 *   punya nama & rasa sayang, mengikuti dokter, menjilat bulu, diberi
 *   makan, sesekali membawa "hadiah", dan menyapa saat dokter datang.
 *   (Menimpa initCat/updateCat/petCat versi lama di 10_game_clinic.)
 * =================================================================== */

Object.assign(PixelClinicGame.prototype, {
  catData() {
    const st = this.st;
    if (!st.cat || typeof st.cat !== 'object') st.cat = { name: 'Si Oren', love: 0 };
    if (!st.cat.name) st.cat.name = 'Si Oren';
    return st.cat;
  },
  catName() {
    return this.catData().name;
  },
  catBed() {
    const h0 = this.scenes.house;
    return h0 ? h0.objects.find((o) => o.type === 'cat_bed') : null;
  },
  catWantScene() {
    const t = this.st.time % 1440;
    return this.catBed() && (t >= 1020 || t < 360) ? 'house' : 'yard';
  },

  initCat() {
    const want = this.catWantScene();
    this.cat = { scene: 'yard', a: 32.4, b: 15.6, dir: 'left', state: 'sit', t: 0, wait: 3, path: null, walkT: 0, onBed: false };
    if (want === 'house') this.catTeleport('house');
  },

  catTeleport(to) {
    const c = this.cat;
    c.scene = to;
    c.path = null;
    c.leaving = false;
    c.onBed = false;
    c.t = 0;
    if (to === 'house') {
      const bed = this.catBed();
      if (bed) {
        c.a = bed.a + 0.5;
        c.b = bed.b + 0.5;
        c.state = 'sleep';
        c.onBed = true;
        c.wait = 8;
        return;
      }
      c.a = 1.5;
      c.b = 6.6;
    } else {
      c.a = 30.5;
      c.b = 15.5;
    }
    c.state = 'sit';
    c.wait = 3;
  },

  catGoTo(sc, ta, tb, n) {
    const c = this.cat;
    if (ta < 0 || tb < 0 || ta >= sc.W || tb >= sc.H || sc.solid[tb * sc.W + ta]) return false;
    const path = findPath(sc.W, sc.H, sc.solid, Math.floor(c.a), Math.floor(c.b), [[ta, tb]], false);
    if (!path || path.length < 2) return false;
    c.path = path.slice(1, n || 7);
    c.state = 'walk';
    c.onBed = false;
    return true;
  },

  updateCat(dt) {
    const c = this.cat;
    if (!c) return;
    if (!c.scene) c.scene = 'yard';
    c.t += dt;
    const D = this.catData();
    const want = this.catWantScene();
    const here = this.scene.id === c.scene;
    // pindah antara halaman & rumah
    if (c.scene !== want && !c.leaving) {
      if (!here) this.catTeleport(want);
      else {
        const ex = SCENE_DEFS[c.scene].exits.find((e) => e.to === want);
        const sc = this.scenes[c.scene];
        if (ex && this.catGoTo(sc, clamp(Math.floor(ex.pa), 0, sc.W - 1), clamp(Math.floor(ex.pb), 0, sc.H - 1), 30)) c.leaving = true;
        else this.catTeleport(want);
      }
    }
    if (c.state === 'walk') {
      if (!c.path || !c.path.length) {
        if (c.leaving) {
          this.catTeleport(want);
          return;
        }
        const bed = c.scene === 'house' ? this.catBed() : null;
        if (bed && Math.floor(c.a) === bed.a && Math.floor(c.b) === bed.b) {
          c.state = 'sleep';
          c.onBed = true;
          c.wait = 10 + Math.random() * 12;
        } else {
          const r = Math.random();
          c.state = r < 0.3 ? 'sleep' : r < 0.55 ? 'groom' : 'sit';
          c.wait = 4 + Math.random() * 7;
        }
        c.t = 0;
        return;
      }
      const n = c.path[0];
      const dx = n[0] + 0.5 - c.a;
      const dy = n[1] + 0.5 - c.b;
      const d = Math.hypot(dx, dy);
      const step = (c.leaving ? 1.3 : 0.9) * dt;
      if (d <= step) {
        c.a = n[0] + 0.5;
        c.b = n[1] + 0.5;
        c.path.shift();
      } else {
        c.a += (dx / d) * step;
        c.b += (dy / d) * step;
      }
      c.walkT += dt;
      c.dir = dx - dy > 0 ? 'right' : 'left';
      return;
    }
    if (c.t <= c.wait) return;
    c.t = 0;
    const sc = this.scenes[c.scene];
    const p = this.player;
    // sayang ≥ 5: kadang mengikuti dokter
    if (here && D.love >= 5 && Math.random() < 0.45) {
      const opts = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1]];
      for (const [da, db] of shuffleArr(opts)) if (this.catGoTo(sc, Math.floor(p.a) + da, Math.floor(p.b) + db)) return;
    }
    // di rumah: suka kembali ke kasurnya
    const bed = c.scene === 'house' ? this.catBed() : null;
    if (bed && Math.random() < 0.45) {
      if (this.catGoTo(sc, bed.a, bed.b, 30)) return;
    }
    for (let k = 0; k < 4; k++) {
      const tg = sc.def.city ? catYardTarget() : [Math.floor(Math.random() * sc.W), Math.floor(Math.random() * sc.H)];
      if (this.catGoTo(sc, tg[0], tg[1])) return;
    }
    c.wait = 3;
  },

  /** Sapaan saat dokter masuk ke ruangan tempat kucing berada. */
  catGreet() {
    const c = this.cat;
    if (!c || c.scene !== this.scene.id) return;
    if (this.catData().love >= 3 && Math.random() < 0.7) {
      this.emote(c, 'heart', 1.6);
      if (c.state === 'sleep' && Math.random() < 0.5) c.t = c.wait;
    }
  },

  petCat() {
    const c = this.cat;
    const D = this.catData();
    this.audio.play('meow');
    for (let i = 0; i < 4; i++) this.spawnParticle('heart', isoX(c.a, c.b) + rand(-5, 5), isoY(c.a, c.b, 8));
    if (!c.onBed) c.state = 'sit';
    c.t = 0;
    c.wait = 5;
    this.emote(c, 'heart', 1.4);
    if (!this.st.daily.pet) {
      this.st.daily.pet = true;
      D.love = Math.min(10, (D.love || 0) + 1);
      this.addEnergy(5);
      this.questEvent('pet', 1);
      this.achEvent('pet');
      let msg = D.name + ' mendengkur bahagia. +5 energi';
      if (D.love === 3) msg += ' • ' + D.name + ' kini menyapamu tiap kamu datang 💕';
      if (D.love === 5) msg += ' • ' + D.name + ' sekarang suka mengikutimu!';
      if (D.love === 8) msg += ' • ' + D.name + ' kadang membawakan hadiah kecil 🎁';
      this.toast(msg);
      if (D.love >= 8 && Math.random() < 0.5) {
        setTimeout(() => {
          if (!this.running) return;
          const coins = 10 + Math.floor(Math.random() * 20);
          this.addCoins(coins, true);
          this.toast('🐾 ' + D.name + ' membawakan ' + choice(['daun kering', 'bulu burung', 'tutup botol', 'bunga kecil']) + ' untukmu… dan kamu menemukan ' + coins + ' koin di dekatnya!', 'good');
        }, 1400);
      }
    } else {
      this.toast('Meong~ (' + D.name + ' senang dielus lagi)');
    }
    this.requestSave();
  },

  feedCat() {
    const D = this.catData();
    const st = this.st;
    if (st.daily.catFed) {
      this.toast(D.name + ' sudah makan hari ini. Perutnya buncit 😺');
      return;
    }
    if (!this.spend(10)) return;
    st.daily.catFed = true;
    D.love = Math.min(10, (D.love || 0) + 1);
    this.audio.play('meow');
    if (this.cat) {
      this.emote(this.cat, 'heart', 1.8);
      for (let i = 0; i < 5; i++) this.spawnParticle('heart', isoX(this.cat.a, this.cat.b) + rand(-5, 5), isoY(this.cat.a, this.cat.b, 8));
    }
    this.toast('🐟 ' + D.name + ' melahap ikan kesukaannya! Rasa sayang +1');
    this.requestSave();
  },

  openCatPanel() {
    this.openPanel('cat', 'Kucing Kesayangan', 'paw', (b, pnl) => {
      const D = this.catData();
      const c = this.cat;
      const wrap = h('div', 'pcl-catbox');
      const cv = makeCanvas(18, 14);
      cv.className = 'pcl-cat-cv';
      cv.getContext('2d').drawImage(getCatSprite('left', 0, c && c.state === 'sleep' ? 'sleep' : 'sit').canvas, 0, 0);
      wrap.appendChild(cv);
      const info = h('div', 'pcl-card-info');
      const name = h('input', 'pcl-input pcl-cat-name');
      name.value = D.name;
      name.maxLength = 18;
      name.placeholder = 'Nama kucing';
      name.addEventListener('change', () => {
        const v = name.value.trim().slice(0, 18);
        if (v) {
          D.name = v;
          this.toast('Nama baru: ' + v + ' 🐱');
          this.requestSave();
        }
      });
      info.appendChild(name);
      const love = D.love || 0;
      info.appendChild(h('div', 'pcl-cat-love', '❤'.repeat(Math.min(10, love)) + '♡'.repeat(Math.max(0, 10 - love))));
      const where = !c ? '' : c.scene === 'house' ? (c.state === 'sleep' ? 'Sedang tidur pulas di rumah.' : 'Sedang bermain di rumah.') : 'Sedang bermain di halaman.';
      info.appendChild(h('div', 'pcl-small pcl-muted', where + ' Mampir ke rumah sore–malam bila ada Kasur Kucing.'));
      wrap.appendChild(info);
      b.appendChild(wrap);
      const perks = [
        [3, 'Menyapa dengan ❤ setiap kamu datang'],
        [5, 'Mengikutimu berjalan-jalan'],
        [8, 'Kadang membawakan hadiah kecil'],
      ];
      const ul = h('ul', 'pcl-list');
      for (const [n, t] of perks) ul.appendChild(h('li', love >= n ? 'pcl-ok-text' : 'pcl-muted', (love >= n ? '✓ ' : '🔒 ') + 'Sayang ' + n + ': ' + t));
      b.appendChild(ul);
      const row = h('div', 'pcl-row pcl-center pcl-wrap');
      row.append(
        this.btn('Elus', 'pcl-btn-ok', () => {
          if (c && c.scene === this.scene.id) this.petCat();
          else this.toast(D.name + ' sedang tidak di sini.');
          pnl.refresh();
        }, 'heart'),
        this.btn(this.st.daily.catFed ? 'Sudah diberi makan' : 'Beri ikan (10 koin)', this.st.daily.catFed ? 'pcl-btn-ghost' : 'pcl-btn-soft', () => {
          this.feedCat();
          pnl.refresh();
        }, 'paw'),
        this.btn('Tutup', 'pcl-btn-ghost', () => this.closePanel())
      );
      b.appendChild(row);
      b.appendChild(h('p', 'pcl-p pcl-small pcl-muted', 'Rasa sayang naik saat dielus (sekali sehari) & diberi makan. Ganti nama dengan mengetik di kotak nama.'));
    });
  },
});
