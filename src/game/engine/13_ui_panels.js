
/* ===================================================================
 * 13 — PANEL: Lemari, Farmasi + mini-game, Katalog, Skill,
 *      Misi, Menu, Bantuan, Pengaturan, Mode Dekorasi
 * =================================================================== */

function charPreviewCanvas(look, dir, cls) {
  const c = makeCanvas(18, 30);
  c.getContext('2d').drawImage(getCharSprite(look, dir || 'down', 0, '').canvas, 0, 0);
  c.className = cls || 'pcl-mini-char';
  return c;
}

function roomSwatch(wp, fl) {
  const c = makeCanvas(72, 58);
  const P = new Painter(c.getContext('2d'), 36, 30, false);
  drawHouseFloor(P, 2, 2, fl);
  drawHouseWalls(P, 2, 2, 26, wp);
  capWalls(P, 2, 2, 26, shade((WALLPAPERS[wp] || WALLPAPERS.krem).base, 0.3), '#c79a78');
  addOutline(c, OUTLINE_COL);
  c.className = 'pcl-preview pcl-swatch';
  return c;
}

Object.assign(PixelClinicGame.prototype, {
  /* ====================== LEMARI PAKAIAN ====================== */
  openWardrobe() {
    if (!this._wardTab) this._wardTab = 'outfit';
    const dirs = ['down', 'right', 'up', 'left'];
    let dirIdx = 0;
    let acc = 0;
    let prevCv = null;
    const drawPrev = () => {
      if (!prevCv) return;
      const ctx = prevCv.getContext('2d');
      ctx.clearRect(0, 0, 18, 30);
      ctx.drawImage(getCharSprite(this.st.look, dirs[dirIdx], 0, '').canvas, 0, 0);
    };
    const panel = this.openPanel(
      'wardrobe', 'Lemari Pakaian', 'shirt',
      (b, pnl) => {
        const st = this.st;
        const wrap = h('div', 'pcl-ward');
        const left = h('div', 'pcl-ward-left');
        prevCv = makeCanvas(18, 30);
        prevCv.className = 'pcl-ward-char';
        drawPrev();
        const stage = h('div', 'pcl-ward-stage');
        stage.appendChild(prevCv);
        left.appendChild(stage);
        const rot = h('div', 'pcl-row pcl-center');
        rot.append(
          this.btn('◀', 'pcl-btn-ghost pcl-btn-sq', () => {
            dirIdx = (dirIdx + 3) % 4;
            drawPrev();
          }),
          this.btn('▶', 'pcl-btn-ghost pcl-btn-sq', () => {
            dirIdx = (dirIdx + 1) % 4;
            drawPrev();
          })
        );
        left.appendChild(rot);
        const bf = this.buffs();
        const lines = [];
        if (bf.diag) lines.push('Diagnosa +' + Math.round(bf.diag * 100) + '%');
        if (bf.xp) lines.push('XP +' + Math.round(bf.xp * 100) + '%');
        if (bf.coin) lines.push('Koin +' + Math.round(bf.coin * 100) + '%');
        if (bf.homeRegen) lines.push('Regen rumah x' + (1 + bf.homeRegen));
        if (bf.walk) lines.push('Jalan +' + Math.round(bf.walk * 100) + '%');
        const bx = h('div', 'pcl-buffbox');
        bx.appendChild(h('div', 'pcl-sub', 'Bonus aktif'));
        if (!lines.length) bx.appendChild(h('div', 'pcl-muted', 'Belum ada bonus.'));
        for (const l of lines) bx.appendChild(h('div', 'pcl-buff', '✦ ' + l));
        left.appendChild(bx);

        const right = h('div', 'pcl-ward-right');
        const tabs = h('div', 'pcl-tabs');
        [['outfit', 'Pakaian'], ['acc', 'Aksesoris'], ['hair', 'Rambut'], ['skin', 'Kulit']].forEach(([k, n]) => {
          const t = this.btn(n, 'pcl-tab' + (this._wardTab === k ? ' pcl-on' : ''), () => {
            this._wardTab = k;
            pnl.refresh();
          });
          tabs.appendChild(t);
        });
        right.appendChild(tabs);
        const list = h('div', 'pcl-cards');
        const tab = this._wardTab;
        if (tab === 'outfit') {
          for (const id in OUTFITS) {
            const O = OUTFITS[id];
            const owned = st.owned.outfits.includes(id);
            const worn = st.look.outfit === id;
            const card = h('div', 'pcl-card' + (worn ? ' pcl-sel' : ''));
            card.appendChild(charPreviewCanvas(Object.assign({}, st.look, { outfit: id }), 'down'));
            const info = h('div', 'pcl-card-info');
            info.append(h('div', 'pcl-card-name', O.name), h('div', 'pcl-card-desc', O.desc));
            card.appendChild(info);
            let act;
            if (worn) act = h('div', 'pcl-tag pcl-tag-ok', 'Dipakai');
            else if (owned)
              act = this.btn('Pakai', 'pcl-btn-ok pcl-btn-sm', () => {
                st.look.outfit = id;
                this.questEvent('outfit', 1);
                this.audio.play('pickup');
                this.toast('Kamu memakai ' + O.name + '.');
                pnl.refresh();
                this.requestSave();
              });
            else if (st.level < O.lvl) act = h('div', 'pcl-tag pcl-tag-lock', 'Lv ' + O.lvl);
            else
              act = this.btn(fmtNum(O.price), 'pcl-btn-buy pcl-btn-sm', () => {
                if (!this.spend(O.price)) return;
                st.owned.outfits.push(id);
                st.look.outfit = id;
                this.questEvent('outfit', 1);
                this.audio.play('buy');
                this.toast('Membeli & memakai ' + O.name + '!', 'good');
                pnl.refresh();
                this.requestSave();
              }, 'coin');
            card.appendChild(act);
            list.appendChild(card);
          }
        } else if (tab === 'acc') {
          for (const id in ACCESSORIES) {
            const A = ACCESSORIES[id];
            const owned = st.owned.acc.includes(id);
            const worn = A.slot === 'glasses' ? st.look.glasses : A.slot === 'mask' ? st.look.mask : st.look.hat === id;
            const look = Object.assign({}, st.look);
            if (A.slot === 'glasses') look.glasses = true;
            else if (A.slot === 'mask') look.mask = true;
            else look.hat = id;
            const card = h('div', 'pcl-card' + (worn ? ' pcl-sel' : ''));
            card.appendChild(charPreviewCanvas(look, 'down'));
            const info = h('div', 'pcl-card-info');
            info.append(h('div', 'pcl-card-name', A.name), h('div', 'pcl-card-desc', A.desc));
            card.appendChild(info);
            let act;
            const toggle = () => {
              if (A.slot === 'glasses') st.look.glasses = !st.look.glasses;
              else if (A.slot === 'mask') st.look.mask = !st.look.mask;
              else st.look.hat = st.look.hat === id ? '' : id;
              this.questEvent('outfit', 1);
              this.audio.play('pickup');
              pnl.refresh();
              this.requestSave();
            };
            if (owned) act = this.btn(worn ? 'Lepas' : 'Pakai', worn ? 'pcl-btn-ghost pcl-btn-sm' : 'pcl-btn-ok pcl-btn-sm', toggle);
            else if (A.ach) act = h('div', 'pcl-tag pcl-tag-lock', '🏆 Pencapaian');
            else if (st.level < A.lvl) act = h('div', 'pcl-tag pcl-tag-lock', 'Lv ' + A.lvl);
            else
              act = this.btn(fmtNum(A.price), 'pcl-btn-buy pcl-btn-sm', () => {
                if (!this.spend(A.price)) return;
                st.owned.acc.push(id);
                this.audio.play('buy');
                this.toast('Membeli ' + A.name + '!', 'good');
                toggle();
              }, 'coin');
            card.appendChild(act);
            list.appendChild(card);
          }
        } else if (tab === 'hair') {
          list.classList.add('pcl-cards-grid');
          for (const hs of HAIR_STYLES) {
            const sel = st.look.hairStyle === hs.id;
            const card = h('button', 'pcl-swcard' + (sel ? ' pcl-sel' : ''));
            card.appendChild(charPreviewCanvas(Object.assign({}, st.look, { hairStyle: hs.id }), 'down'));
            card.appendChild(h('div', 'pcl-card-name', hs.name));
            card.addEventListener('click', () => {
              st.look.hairStyle = hs.id;
              this.audio.play('click');
              pnl.refresh();
              this.requestSave();
            });
            list.appendChild(card);
          }
          const sw = h('div', 'pcl-swatches');
          sw.appendChild(h('div', 'pcl-sub', st.look.hairStyle === 'hijab' ? 'Warna hijab' : 'Warna rambut'));
          const cols = st.look.hairStyle === 'hijab' ? HAIR_COLORS.concat(['#4f7fbf', '#c45a7a', '#6c9a5a', '#e0a040', '#8a6bbf', '#f0e6d2']) : HAIR_COLORS;
          for (const c of cols) {
            const s = h('button', 'pcl-swatch-btn' + (st.look.hair === c ? ' pcl-sel' : ''));
            s.style.background = c;
            s.title = c;
            s.addEventListener('click', () => {
              st.look.hair = c;
              this.audio.play('click');
              pnl.refresh();
              this.requestSave();
            });
            sw.appendChild(s);
          }
          right.appendChild(list);
          right.appendChild(sw);
          // 5.0: kumis & jenggot
          const bw = h('div', 'pcl-swatches');
          bw.appendChild(h('div', 'pcl-sub', 'Kumis & jenggot'));
          const brow = h('div', 'pcl-cards pcl-cards-grid');
          for (const bs of BEARD_STYLES) {
            const sel = (st.look.beard || '') === bs.id;
            const card = h('button', 'pcl-swcard' + (sel ? ' pcl-sel' : ''));
            card.appendChild(charPreviewCanvas(Object.assign({}, st.look, { beard: bs.id }), 'down'));
            card.appendChild(h('div', 'pcl-card-name', bs.name));
            card.addEventListener('click', () => {
              st.look.beard = bs.id;
              this.audio.play('click');
              pnl.refresh();
              this.requestSave();
            });
            brow.appendChild(card);
          }
          bw.appendChild(brow);
          right.appendChild(bw);
        } else {
          const sw = h('div', 'pcl-swatches');
          sw.appendChild(h('div', 'pcl-sub', 'Warna kulit'));
          for (const c of SKIN_TONES) {
            const s = h('button', 'pcl-swatch-btn pcl-swatch-big' + (st.look.skin === c ? ' pcl-sel' : ''));
            s.style.background = c;
            s.addEventListener('click', () => {
              st.look.skin = c;
              this.audio.play('click');
              pnl.refresh();
              this.requestSave();
            });
            sw.appendChild(s);
          }
          right.appendChild(sw);
        }
        if (tab !== 'hair' && tab !== 'skin') right.appendChild(list);
        wrap.append(left, right);
        b.appendChild(wrap);
      },
      { wide: true }
    );
    panel.tick = (dt) => {
      acc += dt;
      if (acc > 1.4) {
        acc = 0;
        dirIdx = (dirIdx + 1) % 4;
        drawPrev();
      }
    };
  },

  /* ====================== FARMASI: MEJA RACIK & MINI-GAME ====================== */
  openPharmacy() {
    this.openPanel(
      'pharmacy', 'Instalasi Farmasi — Meja Racik', 'pill',
      (b, pnl) => {
        if (this.mini) {
          this.buildMini(b);
          return;
        }
        const q = this.pharmacyQueue();
        if (this.carry) {
          const c = h('div', 'pcl-note');
          c.append(iconEl('pill', 18), h('span', null, 'Kamu membawa obat untuk ' + this.carry.name + ' (' + QUALITY[this.carry.q].name + '). Serahkan ke pasien di kursi tunggu Farmasi.'));
          c.appendChild(
            this.btn('Buang', 'pcl-btn-ghost pcl-btn-sm', () => {
              this.carry = null;
              this.updateCarry();
              pnl.refresh();
            })
          );
          b.appendChild(c);
        }
        b.appendChild(h('div', 'pcl-sub', 'Resep menunggu (' + q.length + ')'));
        if (!q.length) b.appendChild(h('p', 'pcl-p pcl-muted', 'Belum ada resep. Resep masuk otomatis setelah kamu menyelesaikan kasus dengan disposisi "Pulang" dan obat di tab Terapi.'));
        const list = h('div', 'pcl-col');
        for (const pt of q) {
          const card = h('div', 'pcl-rxcard');
          const hd = h('div', 'pcl-row pcl-between');
          hd.append(h('span', 'pcl-strong', pt.name), h('span', 'pcl-small pcl-muted', pt.state === 'toPharm' ? 'sedang menuju Farmasi' : 'menunggu di kursi'));
          card.appendChild(hd);
          const rx = h('div', 'pcl-rxbox pcl-rxbox-sm');
          for (const d of pt.rxOrder.drugs) rx.appendChild(h('div', 'pcl-rx-r', 'R/ ' + medDrugName(d) + ' — ' + MED_DRUGS[d][1]));
          card.appendChild(rx);
          const busyFor = this.carry && this.carry.pid === pt.id;
          card.appendChild(
            this.btn(busyFor ? 'Sudah diracik — serahkan ke pasien' : 'Racik resep ini (−' + EN_COST.racik + ' energi)', busyFor ? 'pcl-btn-ghost pcl-btn-sm' : 'pcl-btn-ok pcl-btn-sm', () => {
              if (busyFor) {
                this.closePanel();
                return;
              }
              this.startMini(pt.id);
            }, 'pill')
          );
          list.appendChild(card);
        }
        b.appendChild(list);
        b.appendChild(h('p', 'pcl-p pcl-muted pcl-small', 'Mini-game timing: tekan RACIK saat penanda di zona hijau. Kualitas Sempurna = biaya farmasi x1,3. ' + (this.st.fac.staff.apoteker ? 'Apoteker akan menyiapkan resep otomatis bila kamu sibuk.' : 'Rekrut Apoteker agar resep disiapkan otomatis.')));
      },
      { wide: true }
    );
  },

  rxColor(drugs) {
    const RX_COL = { analgesik: '#ff8fb5', antibiotik: '#5aa7ee', antiinfeksi: '#c07ae8', napas: '#8be3e0', alergi: '#ffd84d', steroid: '#f39a3d', cerna: '#5fcf62', kardio: '#e5484d', endokrin: '#a77fe0', saraf: '#9a7ad0', cairan: '#bfe6ff', topikal: '#f0c890', matatht: '#7fd6ff', vitamin: '#ffb84d', vaksin: '#9fd6a0' };
    const d = MED_DRUGS[drugs[0]];
    return (d && RX_COL[d[2]]) || '#5aa7ee';
  },

  startMini(pid) {
    const pt = this.patients.find((p) => p.id === pid && p.rxOrder);
    if (!pt) return;
    if (this.carry) {
      this.audio.play('error');
      this.toast('Tanganmu masih membawa obat untuk ' + this.carry.name + '. Serahkan atau buang dulu.');
      return;
    }
    if (this.st.energy < EN_COST.racik) {
      this.useEnergy(EN_COST.racik);
      return;
    }
    const b = this.buffs();
    const zw = 1 + Math.min(0.6, b.diag);
    const first = medDrugName(pt.rxOrder.drugs[0]);
    this.mini = {
      pid, name: pt.name, color: this.rxColor(pt.rxOrder.drugs), zw,
      steps: ['Ambil & hitung ' + first + (pt.rxOrder.drugs.length > 1 ? ' dkk.' : ''), 'Tulis etiket & aturan pakai', 'Cek 7 benar lalu kemas'],
      round: 0, pos: 0, dir: 1, speed: 0.85, zoneC: rand(0.3, 0.7), state: 'play', t: 0, scores: [], flash: 0, label: '', wait: 0,
    };
    this.panel.refresh();
  },

  buildMini(b) {
    const M = this.mini;
    b.appendChild(h('div', 'pcl-sub', 'Meracik resep: ' + M.name));
    const cv = makeCanvas(150, 66);
    cv.className = 'pcl-mini-cv';
    M.cv = cv;
    b.appendChild(cv);
    M.stepEl = h('div', 'pcl-mini-step', '');
    b.appendChild(M.stepEl);
    const row = h('div', 'pcl-row pcl-center');
    if (M.state === 'done') {
      const q = QUALITY[M.q];
      const res = h('div', 'pcl-mini-result');
      res.append(h('div', 'pcl-big', q.name + '!'), h('div', 'pcl-stars pcl-stars-big', '★'.repeat(q.stars) + '☆'.repeat(3 - q.stars)), h('div', 'pcl-muted', 'Biaya farmasi x' + q.mult.toFixed(2)));
      b.appendChild(res);
      row.appendChild(
        this.btn('Bawa ke pasien', 'pcl-btn-big pcl-btn-ok', () => {
          this.mini = null;
          this.closePanel();
          this.updateCarry();
          this.toast('Serahkan obat ke ' + M.name + ' di kursi tunggu Farmasi.');
        }, 'pill')
      );
    } else {
      M.hitBtn = this.btn('RACIK!', 'pcl-btn-big pcl-btn-ok pcl-mini-hit', () => this.hitMini());
      row.appendChild(M.hitBtn);
    }
    b.appendChild(row);
    if (M.state !== 'done') b.appendChild(h('p', 'pcl-p pcl-muted pcl-center-text', 'Tekan RACIK / Spasi / E saat penanda di zona hijau. 3 tahap — makin lama makin cepat!'));
    this.drawMini();
  },

  updateMini(dt) {
    const M = this.mini;
    if (!M) return;
    M.t += dt;
    if (M.state === 'play') {
      M.pos += M.dir * M.speed * dt;
      if (M.pos > 1) {
        M.pos = 1;
        M.dir = -1;
      }
      if (M.pos < 0) {
        M.pos = 0;
        M.dir = 1;
      }
    } else if (M.state === 'pause') {
      M.wait -= dt;
      if (M.wait <= 0) {
        if (M.round >= 3) this.finishMini();
        else {
          M.state = 'play';
          M.zoneC = rand(0.22, 0.78);
          M.speed += 0.38;
          M.pos = M.dir > 0 ? 0 : 1;
        }
      }
    }
    if (M.flash > 0) M.flash -= dt;
    this.drawMini();
  },

  hitMini() {
    const M = this.mini;
    if (!M || M.state !== 'play') return;
    const d = Math.abs(M.pos - M.zoneC);
    const sc = d <= 0.065 * M.zw ? 3 : d <= 0.17 * M.zw ? 2 : 1;
    M.scores.push(sc);
    M.round++;
    M.state = 'pause';
    M.wait = 0.6;
    M.flash = 0.5;
    M.last = sc;
    M.label = sc === 3 ? 'SEMPURNA!' : sc === 2 ? 'BAGUS!' : 'MELESET...';
    this.audio.play('hit' + sc);
  },

  finishMini() {
    const M = this.mini;
    const avg = M.scores.reduce((s, v) => s + v, 0) / M.scores.length;
    const q = avg >= 2.67 ? 3 : avg >= 1.67 ? 2 : 1;
    this.useEnergy(EN_COST.racik);
    this.carry = { pid: M.pid, name: M.name, q };
    if (q === 3) {
      this.questEvent('perfect', 1);
      this.st.stats.perfect++;
    }
    this.gainXP(3);
    M.state = 'done';
    M.q = q;
    this.audio.play(q === 3 ? 'quest' : 'buy');
    this.updateCarry();
    if (this.panel) this.panel.refresh();
  },

  drawMini() {
    const M = this.mini;
    if (!M || !M.cv) return;
    const ctx = M.cv.getContext('2d');
    ctx.fillStyle = '#e9f4ee';
    ctx.fillRect(0, 0, 150, 66);
    ctx.fillStyle = '#cfe6d8';
    for (let x = 0; x < 150; x += 6) ctx.fillRect(x, 62, 3, 1);
    // botol obat
    const fx = 10;
    const fy = 8;
    ctx.fillStyle = '#2a1c24';
    ctx.fillRect(fx + 7, fy, 14, 6);
    ctx.fillRect(fx + 2, fy + 6, 24, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx + 8, fy + 1, 12, 4);
    ctx.fillStyle = '#d8f0ff';
    ctx.fillRect(fx + 3, fy + 7, 22, 42);
    const done = M.state === 'done' ? 3 : M.round;
    const lvl = Math.round((done / 3) * 34);
    if (lvl > 0) {
      for (let i = 0; i < lvl; i += 4) {
        ctx.fillStyle = (i / 4) % 2 ? shade(M.color, 0.25) : M.color;
        ctx.fillRect(fx + 4 + ((i * 5) % 14), fy + 46 - i, 6, 3);
        ctx.fillRect(fx + 14 - ((i * 3) % 9), fy + 46 - i, 6, 3);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx + 5, fy + 18, 18, 10);
    ctx.fillStyle = M.color;
    ctx.fillRect(fx + 6, fy + 20, 16, 2);
    ctx.fillStyle = '#9aa3ae';
    ctx.fillRect(fx + 6, fy + 24, 12, 1);
    // bilah waktu
    const bx = 46;
    const by = 32;
    const bw = 96;
    ctx.fillStyle = '#2a1c24';
    ctx.fillRect(bx - 2, by - 2, bw + 4, 14);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(bx, by, bw, 10);
    const zc = M.zoneC;
    const yz = 0.17 * M.zw;
    const gz = 0.065 * M.zw;
    const y0 = Math.round(bx + (zc - yz) * bw);
    const y1 = Math.round(bx + (zc + yz) * bw);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(clamp(y0, bx, bx + bw), by, clamp(y1, bx, bx + bw) - clamp(y0, bx, bx + bw), 10);
    const g0 = Math.round(bx + (zc - gz) * bw);
    const g1 = Math.round(bx + (zc + gz) * bw);
    ctx.fillStyle = '#5fcf62';
    ctx.fillRect(clamp(g0, bx, bx + bw), by, clamp(g1, bx, bx + bw) - clamp(g0, bx, bx + bw), 10);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(bx, by, bw, 2);
    if (M.state !== 'done') {
      const cx = Math.round(bx + M.pos * bw);
      ctx.fillStyle = '#2a1c24';
      ctx.fillRect(cx - 2, by - 6, 5, 3);
      ctx.fillRect(cx - 1, by - 3, 3, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx, by - 2, 1, 14);
      ctx.fillRect(cx - 1, by - 5, 3, 1);
    }
    for (let i = 0; i < 3; i++) {
      const x = bx + bw - 30 + i * 11;
      const col = M.scores[i] ? QUALITY[M.scores[i]].col : '#b9cfc2';
      ctx.fillStyle = '#2a1c24';
      ctx.fillRect(x - 1, 9, 9, 9);
      ctx.fillStyle = col;
      ctx.fillRect(x, 10, 7, 7);
    }
    drawPixelText(ctx, 'TAHAP ' + Math.min(3, M.round + (M.state === 'play' ? 1 : 0)) + '/3', bx, 10, '#2f5a44');
    if (M.flash > 0 && M.label) {
      const col = M.last === 3 ? '#2d8a3e' : M.last === 2 ? '#b8611d' : '#a3262d';
      drawPixelText(ctx, M.label, bx + bw / 2, by + 16, '#ffffff', col, 'center');
    }
    if (M.stepEl) {
      const txt = M.state === 'done' ? 'Resep siap diserahkan!' : M.steps[Math.min(2, M.round)];
      if (M.stepEl.textContent !== txt) M.stepEl.textContent = txt;
    }
  },

  /* ====================== KATALOG FURNITUR ====================== */
  openShop(cat) {
    if (cat) this._shopTab = cat;
    if (!this._shopTab) this._shopTab = 'semua';
    this.openPanel(
      'shop', 'Katalog Furnitur', 'cart',
      (b, pnl) => {
        const st = this.st;
        const pts = cozyPoints(st);
        const head = h('div', 'pcl-shophead');
        const coin = h('div', 'pcl-pill');
        coin.append(iconEl('coin', 16), h('span', null, fmtNum(st.coins) + ' koin'));
        const cz = h('div', 'pcl-pill');
        cz.append(iconEl('cozy', 16), h('span', null, 'Cozy ' + pts + ' poin • Lv ' + cozyLevel(pts) + ' • Energi maks ' + maxEnergy(st)));
        head.append(coin, cz);
        b.appendChild(head);
        const tabs = h('div', 'pcl-tabs pcl-tabs-wrap');
        const cats = [['semua', 'Semua'], ['kasur', 'Kasur'], ['duduk', 'Duduk'], ['meja', 'Meja'], ['dekor', 'Dekorasi'], ['dapur', 'Dapur & Mandi'], ['karpet', 'Karpet'], ['dinding', 'Dinding & Lantai']];
        for (const [k, n] of cats) {
          tabs.appendChild(
            this.btn(n, 'pcl-tab' + (this._shopTab === k ? ' pcl-on' : ''), () => {
              this._shopTab = k;
              pnl.refresh();
            })
          );
        }
        b.appendChild(tabs);
        const grid = h('div', 'pcl-shopgrid');
        const tab = this._shopTab;
        if (tab === 'dinding') {
          for (const id in WALLPAPERS) grid.appendChild(this.surfaceCard('wall', id, pnl));
          for (const id in FLOORS) grid.appendChild(this.surfaceCard('floor', id, pnl));
        } else {
          for (const id in ITEMS) {
            const def = ITEMS[id];
            if (def.buyable === false) continue;
            if (tab !== 'semua' && def.cat !== tab) continue;
            const card = h('div', 'pcl-shopcard');
            const pv = h('div', 'pcl-shop-pv');
            pv.appendChild(itemPreviewCanvas(id, 110, 84));
            card.appendChild(pv);
            card.appendChild(h('div', 'pcl-card-name', def.name));
            card.appendChild(h('div', 'pcl-card-desc', def.desc || ''));
            const meta = h('div', 'pcl-shop-meta');
            const owned = (st.house.inv[id] || 0) + st.house.items.filter((it) => it.type === id).length;
            meta.append(h('span', 'pcl-cozy', def.cozy ? '♥ +' + def.cozy : ''), h('span', 'pcl-muted', def.w + 'x' + def.d + (owned ? ' • Punya ' + owned : '')));
            card.appendChild(meta);
            card.appendChild(this.btn(fmtNum(def.price), 'pcl-btn-buy', () => this.buyItem(id), 'coin'));
            grid.appendChild(card);
          }
        }
        b.appendChild(grid);
      },
      { wide: true }
    );
  },

  surfaceCard(kind, id, pnl) {
    const st = this.st;
    const D = kind === 'wall' ? WALLPAPERS[id] : FLOORS[id];
    const owned = kind === 'wall' ? st.house.walls.includes(id) : st.house.floors.includes(id);
    const active = kind === 'wall' ? st.house.wallpaper === id : st.house.floor === id;
    const card = h('div', 'pcl-shopcard' + (active ? ' pcl-sel' : ''));
    const pv = h('div', 'pcl-shop-pv');
    pv.appendChild(kind === 'wall' ? roomSwatch(id, st.house.floor) : roomSwatch(st.house.wallpaper, id));
    card.appendChild(pv);
    card.appendChild(h('div', 'pcl-card-name', (kind === 'wall' ? 'Wallpaper: ' : 'Lantai: ') + D.name));
    card.appendChild(h('div', 'pcl-card-desc', D.desc));
    const meta = h('div', 'pcl-shop-meta');
    meta.append(h('span', 'pcl-cozy', D.cozy ? '♥ +' + D.cozy : ''));
    card.appendChild(meta);
    const apply = () => {
      if (kind === 'wall') st.house.wallpaper = id;
      else st.house.floor = id;
      this.scenes.house.bg = null;
      this.audio.play('place');
      pnl.refresh();
      this.requestSave();
    };
    if (active) card.appendChild(h('div', 'pcl-tag pcl-tag-ok', 'Terpasang'));
    else if (owned) card.appendChild(this.btn('Pasang', 'pcl-btn-ok', apply));
    else
      card.appendChild(
        this.btn(fmtNum(D.price), 'pcl-btn-buy', () => {
          if (!this.spend(D.price)) return;
          if (kind === 'wall') st.house.walls.push(id);
          else st.house.floors.push(id);
          this.audio.play('buy');
          this.questEvent('buy', 1);
          this.toast('Membeli ' + D.name + '! Cozy +' + D.cozy, 'good');
          apply();
        }, 'coin')
      );
    return card;
  },

  buyItem(id) {
    const def = ITEMS[id];
    if (!this.spend(def.price)) return;
    const inv = this.st.house.inv;
    inv[id] = (inv[id] || 0) + 1;
    this.audio.play('buy');
    this.questEvent('buy', 1);
    this.requestSave();
    if (this.decor) {
      if (!this.decor.held) this.decorTakeFromInv(id);
      this.closePanel(true);
      this.toast(def.name + ' siap ditempatkan. Pilih ubin kosong.', 'good');
      this.refreshDecorBar();
      return;
    }
    if (this.scene.id === 'house') {
      this.closePanel(true);
      this.enterDecor(id);
      this.toast(def.name + ' dibeli! Pilih ubin untuk menaruhnya.', 'good');
    } else {
      this.toast(def.name + ' dikirim ke rumah! Tata lewat Mode Dekorasi di rumah.', 'good');
      if (this.panel) this.panel.refresh();
    }
  },

  /* ====================== POHON SKILL ====================== */
  openSkills() {
    this.openPanel(
      'skills', 'Pohon Skill', 'skill',
      (b, pnl) => {
        const st = this.st;
        const top = h('div', 'pcl-shophead');
        const pill = h('div', 'pcl-pill' + (st.skillPts ? ' pcl-pill-hot' : ''));
        pill.append(iconEl('skill', 16), h('span', null, 'Poin skill: ' + st.skillPts));
        top.append(pill, h('div', 'pcl-muted', '+1 poin setiap naik level'));
        b.appendChild(top);
        const tree = h('div', 'pcl-tree');
        for (const k in SKILLS) {
          const S = SKILLS[k];
          const lv = st.skills[k];
          const br = h('div', 'pcl-branch');
          const hd = h('div', 'pcl-branch-head');
          hd.append(iconEl(S.icon, 24), h('div', 'pcl-card-name', S.name));
          br.appendChild(hd);
          br.appendChild(h('div', 'pcl-card-desc', S.per + ' / level'));
          const nodes = h('div', 'pcl-nodes');
          for (let i = 0; i < SKILL_MAX; i++) {
            const n = h('div', 'pcl-node' + (i < lv ? ' pcl-on' : ''));
            n.style.setProperty('--pcl-node', S.col);
            nodes.appendChild(n);
            if (i < SKILL_MAX - 1) nodes.appendChild(h('div', 'pcl-node-link' + (i < lv - 1 ? ' pcl-on' : '')));
          }
          br.appendChild(nodes);
          const can = st.skillPts > 0 && lv < SKILL_MAX;
          const btn = this.btn(lv >= SKILL_MAX ? 'MAKS' : 'Tingkatkan', can ? 'pcl-btn-ok pcl-btn-sm' : 'pcl-btn-ghost pcl-btn-sm', () => {
            if (!can) {
              this.audio.play('error');
              if (lv < SKILL_MAX) this.toast('Butuh poin skill. Naik level dulu!');
              return;
            }
            st.skillPts--;
            st.skills[k]++;
            this.audio.play('quest');
            this.toast(S.name + ' naik ke Lv ' + st.skills[k] + '!', 'good');
            this.updateHUD(true);
            pnl.refresh();
            this.requestSave();
          });
          if (!can) btn.disabled = lv >= SKILL_MAX;
          br.appendChild(btn);
          tree.appendChild(br);
        }
        b.appendChild(tree);
        const bf = this.buffs();
        b.appendChild(h('p', 'pcl-p pcl-muted', 'Total bonus: Jalan +' + Math.round(bf.walk * 100) + '% • Proses klinis +' + Math.round(bf.diag * 100) + '% • Koin +' + Math.round(bf.coin * 100) + '% • Energi maks ' + maxEnergy(st)));
      },
      { wide: true }
    );
  },

  /* ====================== MISI HARIAN ====================== */
  openQuests() {
    this.ensureDay();
    this.openPanel('quests', 'Misi Harian — Hari ' + this.st.day, 'note', (b, pnl) => {
      for (const q of this.st.quests.list) {
        const done = q.progress >= q.target;
        const card = h('div', 'pcl-quest' + (q.claimed ? ' pcl-claimed' : done ? ' pcl-done' : ''));
        card.appendChild(h('div', 'pcl-card-name', q.text));
        const bar = h('div', 'pcl-bar pcl-bar-q');
        const fill = h('div', 'pcl-fill');
        fill.style.width = clamp((q.progress / q.target) * 100, 0, 100) + '%';
        bar.appendChild(fill);
        const row = h('div', 'pcl-row');
        row.append(bar, h('span', 'pcl-small', Math.floor(q.progress) + '/' + q.target));
        card.appendChild(row);
        const rw = h('div', 'pcl-row pcl-between');
        const rew = h('div', 'pcl-reward');
        rew.append(iconEl('coin', 14), h('span', null, '+' + q.coins), iconEl('xp', 14), h('span', null, '+' + q.xp + ' XP'));
        rw.appendChild(rew);
        if (q.claimed) rw.appendChild(h('div', 'pcl-tag pcl-tag-ok', 'Diklaim ✓'));
        else
          rw.appendChild(
            this.btn('Klaim', done ? 'pcl-btn-ok pcl-btn-sm pcl-pulse' : 'pcl-btn-ghost pcl-btn-sm', () => {
              if (!done) {
                this.audio.play('error');
                this.toast('Misi belum selesai.');
                return;
              }
              this.claimQuest(q);
              pnl.refresh();
            })
          );
        card.appendChild(rw);
        b.appendChild(card);
      }
      b.appendChild(h('p', 'pcl-p pcl-muted', 'Misi baru muncul setiap pagi setelah kamu tidur.'));
    });
  },

  /* ====================== MENU, BANTUAN, PENGATURAN ====================== */
  openMenu() {
    this.openPanel('menu', 'Menu Jeda', 'menu', (b) => {
      const st = this.st;
      const prof = h('div', 'pcl-profile');
      prof.appendChild(charPreviewCanvas(st.look, 'down', 'pcl-prof-char'));
      const info = h('div', 'pcl-card-info');
      const pts = cozyPoints(st);
      info.append(
        h('div', 'pcl-card-name', 'Dokter • Level ' + st.level),
        h('div', 'pcl-card-desc', 'Hari ' + st.day + ' • ' + fmtClock(st.time) + ' (' + PHASE_NAME[this.phase] + ')'),
        h('div', 'pcl-card-desc', FAC_TIERS[st.fac.tier].name + ' • Total kasus: ' + st.stats.cases + ' • Reputasi: ' + st.rep),
        h('div', 'pcl-card-desc', 'Cozy Level ' + cozyLevel(pts) + ' (' + pts + ' poin) • Energi maks ' + maxEnergy(st))
      );
      prof.appendChild(info);
      b.appendChild(prof);
      const grid = h('div', 'pcl-menugrid');
      grid.append(
        this.btn('Lanjutkan', 'pcl-btn-ok', () => this.closePanel(), 'heart'),
        this.btn('Misi Harian', '', () => this.openQuests(), 'note'),
        this.btn('Pohon Skill', '', () => this.openSkills(), 'skill'),
        this.btn('Katalog Furnitur', '', () => this.openShop(), 'cart'),
        this.btn('Fasilitas & Staf', '', () => this.openFacility(), 'cross'),
        this.btn('Buku Kasus', '', () => this.openLogbook(), 'book'),
        this.btn('Pusat Latihan', '', () => this.openTraining(), 'skill'),
        this.btn('Pencapaian', '', () => this.openAchievements(), 'trophy'),
        this.btn('Ambil Foto (P)', '', () => this.takePhoto(), 'eye'),
        this.btn('Studio Foto', '', () => this.openStudio(), 'eye'),
        this.btn('Album Pasien (J)', '', () => this.openAlbum(), 'book'),
        this.btn('Rapor Mingguan', '', () => this.openRapor(), 'note'),
        this.btn('Fitur Baru 5.1', 'pcl-btn-ok', () => this.openHub51(), 'star'),
        this.btn(this._full ? 'Keluar Layar Penuh (F)' : 'Layar Penuh (F)', '', () => (this.closePanel(true), this.toggleFull()), 'eye'),
        this.btn('Papan Tugas & Peta', '', () => this.openTasks(), 'map'),
        this.btn('Bantuan & Kontrol', '', () => this.openHelp(), 'question'),
        this.btn('Pengaturan', '', () => this.openSettings(), 'sound'),
        ...(mpHas('page') ? [this.btn('Buka MedPro', '', () => mpOpen('page', 'med'), 'book')] : []),
        this.btn('Simpan Sekarang', '', () => {
          this.requestSave(true);
          this.toast('Progres disimpan!', 'good');
        }, 'book')
      );
      b.appendChild(grid);
    });
  },

  openHelp() {
    this.openPanel('help', 'Bantuan & Kontrol', 'question', (b) => {
      const sec = (title, items) => {
        b.appendChild(h('div', 'pcl-sub', title));
        const ul = h('ul', 'pcl-list');
        for (const t of items) ul.appendChild(h('li', null, t));
        b.appendChild(ul);
      };
      sec('Kontrol laptop / desktop', [
        'WASD / tombol panah: berjalan (Shift: lari).',
        'E / Spasi / Enter: interaksi dengan objek terdekat.',
        'Klik lantai: berjalan ke sana. Klik objek: jalan & langsung berinteraksi.',
        'T: Papan Tugas & Peta • L: Buku Kasus • Q: Misi • K: Skill • B: Dekorasi (di rumah) • M: suara • P: ambil foto • Esc: menu / tutup.',
        'Mode Dekorasi: klik furnitur untuk mengangkat, klik ubin untuk menaruh, R putar, Delete simpan ke tas.',
      ]);
      sec('Kontrol HP / layar sentuh', [
        'D-Pad kiri bawah untuk berjalan (dorong lebih jauh untuk lari).',
        'Tombol A kanan bawah untuk aksi — labelnya menunjukkan aksi yang tersedia.',
        'Tap objek atau lantai untuk berjalan ke sana & berinteraksi otomatis.',
      ]);
      sec('Alur pelayanan pasien (tanpa batas waktu tunggu)', [
        '1. Pasien mendaftar di Lobi & duduk antre. Panggil dari Meja Dokter di Poli Umum, dekati pasien di lobi, atau tekan tombol ungu "Panggil pasien" di pojok layar.',
        '2. Di ranjang poli buka Rekam Medis (−5 energi) — atau tombol "Periksa [nama]". Ikuti langkahnya dengan tombol Lanjut (atau panah ←/→): Anamnesis (percakapan) → Pemeriksaan (ketuk bagian tubuh pasien) → Penunjang. Catatan klinis SOAP terisi otomatis di samping (di HP: tombol 📋).',
        '3. Lab diproses di alat Laboratorium, Rontgen/USG/CT di Radiologi (atau otomatis oleh Analis/Radiografer).',
        '4. Pilih Diagnosis (ICD-10), Terapi (resep dari database obat MedPro + tindakan) dan Disposisi: pulang, rawat inap, atau rujuk — bila merujuk, pilih spesialis tujuan yang tepat.',
        '5. Nilai S/A/B/C/D dihitung dari ketepatan tiap langkah; obat salah/berbahaya & pemeriksaan berlebih mengurangi nilai. Disposisi mengikuti tingkat SKDI: 4A tuntas, 3A terapi awal lalu rujuk, 3B stabilkan lalu rujuk.',
        '6. Pasien pulang dengan resep menunggu di Farmasi: racik (mini-game timing) lalu serahkan obatnya.',
        'IGD (setelah Puskesmas): lakukan Primary Survey ABCDE & triase, tindakan segera (O₂, infus, monitor), lalu tentukan disposisi.',
        'Rawat inap: visite setiap hari, pulangkan pasien saat layak (KRS). Tingkat fasilitas menentukan rujuk vs dirawat.',
      ]);
      sec('Pusat Latihan (mini-game belajar)', [
        'Buka dari Menu → Pusat Latihan, atau langsung dari objeknya: Tensimeter di Poli (ukur tensi), Troli Emergensi di IGD (RJP & AED), Papan Informasi di lobi (Kuis Kilat), Wastafel (cuci tangan WHO). Di rumah: Papan Tulis (kuis) & Mesin Arcade (semua mini-game).',
        'Ukur Tensi: tahan POMPA sampai nadi radial hilang + 20–30 mmHg, buka katup, tekan Spasi pada bunyi pertama (sistolik) & saat bunyi hilang (diastolik), lalu klasifikasikan (JNC 7).',
        'RJP & AED: jawab penilaian awal, tekan Spasi mengikuti metronom 100–120×/menit sebanyak 30×, beri 2 napas, lalu putuskan shock atau tidak dari ritme di monitor.',
        'Baca EKG & Kuis Kilat: jawab dengan klik atau angka 1–4. Mode tenang mematikan batas waktu kuis.',
        '2 permainan pertama tiap jenis per hari memberi hadiah penuh (XP & koin).',
      ]);
      sec('Dunia yang hidup', [
        'Cuaca berganti tiap hari mengikuti musim (Okt–Apr musim hujan): cerah, berawan, gerimis, hujan, badai, kabut pagi. Saat hujan, kasus DBD/diare/ISPA lebih sering. Efek cuaca bisa dimatikan di Pengaturan.',
        'Event harian: Posyandu (banyak pasien anak), Akreditasi (reputasi ekstra untuk nilai A/S), Kunjungan Kepala Dinas (+20% koin), Seminar (+20% XP), Waspada KLB, Senam Pagi (+energi).',
        'Pasien yang puas (nilai A/S) kadang membawa oleh-oleh: makanan (+energi), kartu ucapan (+XP & reputasi), atau buket bunga untuk dipajang.',
        'Pencapaian (Menu → Pencapaian): 31 lencana dengan hadiah koin; beberapa membuka item eksklusif. Trofi tampil di Lemari Trofi rumah.',
        'Si Oren: elus tiap hari & beri ikan untuk menambah rasa sayang (menyapa, mengikutimu, membawa hadiah). Dengan Kasur Kucing ia mampir ke rumah sore–malam; ganti namanya lewat kasurnya.',
        'Item rumah baru: Mesin Kopi (+energi), Jam Kakek, Pemutar Piringan Hitam (ganti lagu latar), Kandang Hamster, Teleskop (malam: +XP), Lampu Lava, Meja Gaming, Air Mancur, Pohon Cemara Berlampu, dan lainnya.',
      ]);
      sec('Nyaman di mata', [
        'Pengaturan → Tampilan: tema jendela (ikuti Obsidian / terang / gelap), ukuran teks, filter nyaman mata, dan kurangi animasi.',
        'Istirahatkan mata tiap 20–30 menit bermain: lihat benda jauh ±20 detik.',
      ]);
      sec('Rumah & energi', [
        'Tidur di kasur memulihkan energi & memulai hari baru (kasur lebih bagus = lebih nyaman).',
        'Setiap furnitur menambah poin Cozy → Cozy Level → energi maksimal naik.',
        'Piyama Santai: regenerasi energi 3x di rumah. Sofa, TV, kulkas, dapur & bak mandi juga membantu.',
        'Jangan bekerja lewat jam 24:00 — kamu akan pingsan!',
      ]);
      sec('Terhubung dengan MedPro', [
        'Semua penyakit SKDI tingkat 4A, 3A, dan 3B di database MedPro menjadi kasus pasien (kasus kurasi + kasus otomatis dari materi MedPro).',
        'Obat, modul pemeriksaan fisik, dan tindakan memakai data MedPro. Tombol ⓘ dan "Pelajari di MedPro" membuka materi penyakit, obat, PF, atau prosedur di tab MedPro — game tetap berjalan di tabnya sendiri.',
        'Buku Kasus (L): cari & saring per sistem/tingkat SKDI, lihat Kompetensi, atur Fokus belajar, dan "Latih kasus ini" untuk memanggil pasien kasus tertentu.',
        'Latihan langsung: rekam medis kasus dibuka seketika tanpa pasien berjalan di dunia game — juga untuk kasus IGD sebelum IGD dibangun. Hasil lab/radiologi langsung keluar; tanpa koin, tetap dapat XP & tercatat di Buku Kasus.',
        'Setiap kasus selesai menambah XP belajar MedPro (level, target harian & hari beruntun Arena) — nilai lebih tinggi, XP lebih besar (bisa dimatikan di Pengaturan).',
        'Pasien harian 🎯: satu kasus pilihan tiap hari (sama dengan di Beranda MedPro), bonus XP sekali sehari. Lihat di Buku Kasus.',
        'Pembahasan kasus: tandai penyakit "dipelajari" langsung ke progres belajar MedPro.',
      ]);
      sec('Mode belajar (petunjuk 💡)', [
        'Tekan "💡 Petunjuk" di rekam medis untuk menandai ★ pertanyaan anamnesis kunci, pemeriksaan fisik kunci, penunjang yang dianjurkan, terapi utama, serta disposisi & spesialis tujuan.',
        'Obat/tindakan yang berbahaya untuk pasien itu ditandai ⚠ dan langsung diperingatkan saat dipilih.',
        'Petunjuk membuat nilai akhir −15%. Untuk pemula, nyalakan "petunjuk otomatis" di Pengaturan.',
      ]);
    });
  },

  openSettings() {
    this.openPanel('settings', 'Pengaturan', 'sound', (b, pnl) => {
      const s = this.settings;
      const row = (label, ctrl) => {
        const r = h('div', 'pcl-setrow');
        r.append(h('div', null, label), ctrl);
        b.appendChild(r);
      };
      const seg = (items, cur, set) => {
        const w = h('div', 'pcl-seg');
        for (const [k, n] of items)
          w.appendChild(
            this.btn(n, 'pcl-tab pcl-tab-sm' + (cur === k ? ' pcl-on' : ''), () => {
              set(k);
              this.applyUiSettings();
              this.requestSave();
              pnl.refresh();
            })
          );
        return w;
      };
      b.appendChild(h('div', 'pcl-sub', 'Tampilan & kenyamanan mata'));
      row('Tema jendela', seg([['auto', 'Ikuti Obsidian'], ['light', 'Terang hangat'], ['dark', 'Gelap lembut']], s.uiTheme, (k) => (s.uiTheme = k)));
      row('Ukuran teks', seg([['s', 'Kecil'], ['m', 'Sedang'], ['l', 'Besar']], s.uiSize, (k) => (s.uiSize = k)));
      if (this.setRs) row('Tampilan game', seg([[false, 'Petualangan'], [true, 'Lama (9.1)']], !!this.setRs().klasik, (k) => {
        this.setRs().klasik = k;
        this.kulitRs();
        for (const id in this.scenes) this.scenes[id].bg = null;
      }));
      if (this.adaJudulRs) row('Layar judul saat game dibuka', seg([[true, 'Nyala'], [false, 'Mati']], this.setRs().judul !== false, (k) => (this.setRs().judul = k)));
      row('Gaya karakter', seg([['chibi', 'Chibi (baru)'], ['klasik', 'Klasik']], s.charStyle === 'klasik' ? 'klasik' : 'chibi', (k) => {
        s.charStyle = k;
        if (this.applyCharStyle) this.applyCharStyle();
      }));
      row('Layar penuh otomatis saat main di HP/tablet', seg([[true, 'Nyala'], [false, 'Mati']], !!s.autoFull, (k) => (s.autoFull = k)));
      row('HUD ringkas (sembunyikan chip & tombol yang jarang dipakai)', seg([[true, 'Nyala'], [false, 'Mati']], !!s.hudMin, (k) => {
        if (this.toggleHudMin) this.toggleHudMin(k);
      }));
      row('Filter nyaman mata (layar game sedikit diredupkan & dihangatkan)', seg([[true, 'Nyala'], [false, 'Mati']], s.eye, (k) => (s.eye = k)));
      row('Kurangi animasi (tanpa efek gerak & kedip)', seg([[false, 'Normal'], [true, 'Kurangi']], s.calm, (k) => (s.calm = k)));
      row('Pengingat istirahat mata tiap 30 menit bermain', seg([[true, 'Nyala'], [false, 'Mati']], s.eyeBreak !== false, (k) => (s.eyeBreak = k)));
      row('Efek cuaca (hujan, kabut, kilat)', seg([[true, 'Nyala'], [false, 'Mati']], s.weatherFx !== false, (k) => {
        s.weatherFx = k;
        for (const id in this.scenes) this.scenes[id].bg = null;
      }));
      b.appendChild(h('div', 'pcl-sub', 'Suara & kontrol'));
      row(
        'Efek suara & musik',
        this.btn(s.muted ? 'Mati' : 'Nyala', s.muted ? 'pcl-btn-ghost pcl-btn-sm' : 'pcl-btn-ok pcl-btn-sm', () => {
          this.toggleMute();
          pnl.refresh();
        })
      );
      row(
        'Musik latar chiptune',
        this.btn(s.music ? 'Nyala' : 'Mati', s.music ? 'pcl-btn-ok pcl-btn-sm' : 'pcl-btn-ghost pcl-btn-sm', () => {
          s.music = !s.music;
          this.audio.setMusic(s.music);
          this.requestSave();
          pnl.refresh();
        })
      );
      const vol = h('input', 'pcl-range');
      vol.type = 'range';
      vol.min = '0';
      vol.max = '100';
      vol.value = String(Math.round(s.volume * 100));
      vol.addEventListener('input', () => {
        s.volume = Number(vol.value) / 100;
        this.audio.volume = s.volume;
        this.audio.applyVolume();
      });
      vol.addEventListener('change', () => {
        this.audio.play('coin');
        this.requestSave();
      });
      row('Volume', vol);
      const tc = h('div', 'pcl-seg');
      [['auto', 'Otomatis'], ['on', 'Tampil'], ['off', 'Sembunyi']].forEach(([k, n]) => {
        tc.appendChild(
          this.btn(n, 'pcl-tab' + (s.touch === k ? ' pcl-on' : ''), () => {
            s.touch = k;
            this.applyTouchSetting();
            this.requestSave();
            pnl.refresh();
          })
        );
      });
      row('Kontrol sentuh (D-Pad)', tc);
      b.appendChild(h('div', 'pcl-sub', 'Belajar'));
      row(
        'Mode belajar: petunjuk ★ otomatis untuk tiap pasien (nilai −15%)',
        this.btn(s.hints ? 'Nyala' : 'Mati', s.hints ? 'pcl-btn-ok pcl-btn-sm' : 'pcl-btn-ghost pcl-btn-sm', () => {
          s.hints = !s.hints;
          this.requestSave();
          pnl.refresh();
        })
      );
      if (PCL_BRIDGE) {
        row(
          'XP belajar MedPro (level, target harian & hari beruntun Arena)',
          this.btn(s.mpXp !== false ? 'Nyala' : 'Mati', s.mpXp !== false ? 'pcl-btn-ok pcl-btn-sm' : 'pcl-btn-ghost pcl-btn-sm', () => {
            s.mpXp = s.mpXp === false;
            this.requestSave();
            pnl.refresh();
          })
        );
      }
      b.appendChild(h('div', 'pcl-sub', 'Data permainan'));
      const r2 = h('div', 'pcl-row');
      r2.append(
        this.btn('Simpan sekarang', 'pcl-btn-ok pcl-btn-sm', () => {
          this.requestSave(true);
          this.toast('Progres disimpan!', 'good');
        }),
        this.btn('Hapus progres & mulai baru', 'pcl-btn-danger pcl-btn-sm', () => {
          this.closePanel(true);
          this.showTitle();
          this.askNewGame();
        })
      );
      b.appendChild(r2);
      b.appendChild(h('p', 'pcl-p pcl-muted', (PCL_BRIDGE ? 'Progres tersimpan otomatis di data MedPro (bagian "game", terpisah dari data klinis) dan ikut tersinkron bila kamu memakai Obsidian Sync.' : 'Progres tersimpan otomatis di data plugin Obsidian (data.json).') + ' Pixel Clinic versi ' + PCL_VERSION + '.'));
    });
  },

  /* ====================== MODE DEKORASI ====================== */
  toggleDecor() {
    if (this.decor) this.exitDecor();
    else this.enterDecor();
  },

  enterDecor(heldType) {
    if (this.scene.id !== 'house') {
      this.audio.play('error');
      this.toast('Mode Dekorasi hanya tersedia di dalam rumah.');
      return;
    }
    if (this.panel) this.closePanel(true);
    const p = this.player;
    p.path = null;
    if (p.seat) this.standUp();
    this.decor = { held: null, hover: null, hoverObj: null };
    this.root.classList.add('pcl-decor-on');
    this.decorBar = h('div', 'pcl-decorbar');
    this.root.appendChild(this.decorBar);
    if (heldType) this.decorTakeFromInv(heldType);
    this.refreshDecorBar();
    this.updateContextBar();
    this.audio.play('open');
    if (!this.st.daily.decorTip) {
      this.st.daily.decorTip = true;
      this.toast(this.touchDetected ? 'Tap furnitur untuk mengangkat, tap ubin untuk menaruh.' : 'Klik furnitur untuk mengangkat, klik ubin untuk menaruh. R = putar.');
    }
  },

  exitDecor() {
    const D = this.decor;
    if (!D) return;
    const st = this.st;
    if (D.held) {
      if (D.held.orig) st.house.items.push({ uid: D.held.uid, type: D.held.type, a: D.held.orig.a, b: D.held.orig.b, rot: D.held.orig.rot });
      else st.house.inv[D.held.type] = (st.house.inv[D.held.type] || 0) + 1;
    }
    this.decor = null;
    this.root.classList.remove('pcl-decor-on');
    if (this.decorBar && this.decorBar.parentNode) this.decorBar.parentNode.removeChild(this.decorBar);
    this.decorBar = null;
    this.rebuildScene('house');
    this.fixPlayerPosition();
    this.updateContextBar();
    this.audio.play('close');
    if (!st.house.items.some((it) => ITEMS[it.type].interact === 'sleep')) this.toast('Rumahmu belum punya kasur! Kamu butuh kasur untuk tidur.', 'bad');
    else if (!st.house.items.some((it) => it.type === 'wardrobe')) this.toast('Tanpa lemari kamu tidak bisa ganti pakaian.');
    this.requestSave(true);
  },

  refreshDecorBar() {
    const bar = this.decorBar;
    if (!bar) return;
    const st = this.st;
    const D = this.decor;
    clearEl(bar);
    const pts = cozyPoints(st);
    const top = h('div', 'pcl-decor-top');
    const cz = h('div', 'pcl-pill');
    cz.append(iconEl('cozy', 16), h('span', null, 'Cozy ' + pts + ' • Lv ' + cozyLevel(pts) + ' • Energi maks ' + maxEnergy(st)));
    top.appendChild(cz);
    top.appendChild(h('div', 'pcl-decor-hint', D.held ? 'Menaruh: ' + ITEMS[D.held.type].name + ' — pilih ubin hijau' : 'Pilih furnitur untuk dipindah, atau ambil dari tas'));
    bar.appendChild(top);
    const inv = h('div', 'pcl-inv pcl-scroll');
    const keys = Object.keys(st.house.inv).filter((k) => st.house.inv[k] > 0 && ITEMS[k]);
    if (!keys.length) inv.appendChild(h('div', 'pcl-muted pcl-inv-empty', 'Tas kosong — beli furnitur di Katalog.'));
    for (const k of keys) {
      const it = h('button', 'pcl-invitem');
      it.title = ITEMS[k].name;
      it.appendChild(itemPreviewCanvas(k, 46, 38));
      it.appendChild(h('span', 'pcl-inv-count', 'x' + st.house.inv[k]));
      it.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.play('pickup');
        if (D.held) this.decorStore(true);
        this.decorTakeFromInv(k);
        this.refreshDecorBar();
      });
      inv.appendChild(it);
    }
    bar.appendChild(inv);
    const row = h('div', 'pcl-decor-btns');
    const rotB = this.btn('Putar (R)', 'pcl-btn-sm', () => this.decorRotate());
    const stB = this.btn('Simpan ke tas', 'pcl-btn-sm', () => this.decorStore());
    if (!D.held) {
      rotB.disabled = true;
      stB.disabled = true;
    }
    row.append(rotB, stB, this.btn('Katalog', 'pcl-btn-sm', () => this.openShop(), 'cart'), this.btn('Selesai', 'pcl-btn-ok pcl-btn-sm', () => this.exitDecor()));
    bar.appendChild(row);
  },

  decorTakeFromInv(type) {
    const inv = this.st.house.inv;
    if (!inv[type]) return;
    inv[type]--;
    if (!inv[type]) delete inv[type];
    this.decor.held = { type, rot: 0, uid: null, orig: null };
    if (!this.decor.hover) {
      const p = this.player;
      this.decor.hover = { a: clamp(Math.floor(p.a), 0, 9), b: clamp(Math.floor(p.b) - 1, 0, 7) };
    }
  },

  decorPickUp(o) {
    const st = this.st;
    const idx = st.house.items.findIndex((it) => it.uid === o.uid);
    if (idx < 0) return;
    const it = st.house.items.splice(idx, 1)[0];
    this.decor.held = { type: it.type, rot: it.rot || 0, uid: it.uid, orig: { a: it.a, b: it.b, rot: it.rot || 0 } };
    this.decor.hover = { a: it.a, b: it.b };
    this.decor.hoverObj = null;
    this.rebuildScene('house');
    this.audio.play('pickup');
    this.refreshDecorBar();
  },

  decorFootprint() {
    const D = this.decor;
    const def = ITEMS[D.held.type];
    const w = D.held.rot ? def.d : def.w;
    const d = D.held.rot ? def.w : def.d;
    const sc = this.scenes.house;
    return { a: clamp(D.hover.a, 0, sc.W - w), b: clamp(D.hover.b, 0, sc.H - d), w, d };
  },

  decorValid(fp) {
    const D = this.decor;
    const def = ITEMS[D.held.type];
    const st = this.st;
    const sc = this.scenes.house;
    if (fp.a < 0 || fp.b < 0 || fp.a + fp.w > sc.W || fp.b + fp.d > sc.H) return false;
    const overlaps = (it) => {
      const idef = ITEMS[it.type];
      const iw = it.rot ? idef.d : idef.w;
      const id = it.rot ? idef.w : idef.d;
      return fp.a < it.a + iw && it.a < fp.a + fp.w && fp.b < it.b + id && it.b < fp.b + fp.d;
    };
    for (const it of st.house.items) {
      const idef = ITEMS[it.type];
      if (!!idef.flat !== !!def.flat) continue;
      if (overlaps(it)) return false;
    }
    if (!def.flat) {
      for (const r of sc.def.reserved || []) if (r[0] >= fp.a && r[0] < fp.a + fp.w && r[1] >= fp.b && r[1] < fp.b + fp.d) return false;
      const pa = Math.floor(this.player.a);
      const pb = Math.floor(this.player.b);
      if (pa >= fp.a && pa < fp.a + fp.w && pb >= fp.b && pb < fp.b + fp.d) return false;
    }
    return true;
  },

  decorPlace() {
    const D = this.decor;
    if (!D || !D.held || !D.hover) return;
    const fp = this.decorFootprint();
    if (!this.decorValid(fp)) {
      this.audio.play('error');
      const pa = Math.floor(this.player.a);
      const pb = Math.floor(this.player.b);
      const onPlayer = pa >= fp.a && pa < fp.a + fp.w && pb >= fp.b && pb < fp.b + fp.d;
      this.toast(onPlayer ? 'Dokter sedang berdiri di situ!' : 'Tidak bisa ditaruh di sini (bertabrakan atau menghalangi pintu).');
      return;
    }
    const st = this.st;
    st.house.items.push({ uid: D.held.uid || st.house.nextUid++, type: D.held.type, a: fp.a, b: fp.b, rot: D.held.rot });
    const name = ITEMS[D.held.type].name;
    const wasNew = !D.held.orig;
    D.held = null;
    this.rebuildScene('house');
    this.audio.play('place');
    const X = isoX(fp.a + fp.w / 2, fp.b + fp.d / 2);
    const Y = isoY(fp.a + fp.w / 2, fp.b + fp.d / 2, 6);
    for (let i = 0; i < 8; i++) this.spawnParticle('sparkle', X + rand(-12, 12), Y + rand(-8, 4));
    if (wasNew) this.toast(name + ' ditempatkan! Cozy naik.', 'good');
    this.refreshDecorBar();
    this.updateHUD(true);
  },

  decorRotate() {
    const D = this.decor;
    if (!D || !D.held) return;
    D.held.rot = D.held.rot ? 0 : 1;
    this.audio.play('click');
  },

  decorStore(silent) {
    const D = this.decor;
    if (!D || !D.held) return;
    const inv = this.st.house.inv;
    inv[D.held.type] = (inv[D.held.type] || 0) + 1;
    if (!silent) this.toast(ITEMS[D.held.type].name + ' disimpan ke tas.');
    D.held = null;
    this.rebuildScene('house');
    if (!silent) this.audio.play('pickup');
    this.refreshDecorBar();
  },

  decorPointer(e, kind) {
    const D = this.decor;
    if (!D || this.panel) return;
    const w = this.toWorld(e);
    const g = screenToIso(w.x, w.y);
    const sc = this.scenes.house;
    const ta = Math.floor(g.a);
    const tb = Math.floor(g.b);
    const inside = ta >= 0 && tb >= 0 && ta < sc.W && tb < sc.H;
    D.hover = inside ? { a: ta, b: tb } : D.held ? D.hover : null;
    let objHit = null;
    if (!D.held) {
      for (let i = this.drawList.length - 1; i >= 0; i--) {
        const d = this.drawList[i];
        if (!d.obj || !d.sprite) continue;
        if (w.x < d.wx0 || w.x >= d.wx1 || w.y < d.wy0 || w.y >= d.wy1) continue;
        if (spriteHit(d.sprite, w.x - d.wx0, w.y - d.wy0)) {
          objHit = d.obj;
          break;
        }
      }
      if (!objHit && inside) {
        objHit = sc.objects.find((o) => ta >= o.a && ta < o.a + o.w && tb >= o.b && tb < o.b + o.d && !o.def.flat) || sc.objects.find((o) => ta >= o.a && ta < o.a + o.w && tb >= o.b && tb < o.b + o.d);
      }
    }
    D.hoverObj = objHit;
    if (kind === 'tap') {
      if (D.held) {
        if (inside || D.hover) this.decorPlace();
      } else if (objHit) {
        this.decorPickUp(objHit);
      }
    }
  },
});
