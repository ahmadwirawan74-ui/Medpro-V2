/* ===================================================================
 * 10c — LATIHAN LANGSUNG (5.0)
 *   Membuka rekam medis sebuah kasus tanpa pasien berjalan di dunia
 *   game: cocok untuk belajar penyakit tertentu dari MedPro, termasuk
 *   kasus IGD sebelum IGD dibangun. Aturan klinis tetap mengikuti
 *   fasilitas saat ini (penunjang yang tersedia, disposisi yang tepat);
 *   hasil lab/radiologi langsung keluar. Hadiah: XP & XP belajar
 *   MedPro (tanpa koin/reputasi/misi), tercatat di Buku Kasus.
 * =================================================================== */
Object.assign(PixelClinicGame.prototype, {
  /** Bisa dilatih sebagai pasien sungguhan di dunia game saat ini? */
  canPracticeInWorld(c) {
    if (!c) return false;
    if (c.unit === 'igd' && !this.st.fac.igd) return false;
    if (c.tier > this.st.fac.tier) return false;
    return true;
  },

  /** Dari MedPro ("Latih di Pixel Clinic", pasien harian, dll.). */
  practiceFromMedPro(id) {
    const c = PCL_CASE_BY_ID[id];
    if (!c) return false;
    const fresh = !this.st.started;
    if (this.title) this.startFromTitle();
    if(this.panel?.screen61){this.closePanel(true);this.st.started=true}
    if (this.canPracticeInWorld(c)) {
      // permainan baru: biarkan sambutan tetap tampil — pasien menunggu di lobi/IGD
      if (!fresh) this.closePanel(true);
      return this.practiceCase(id);
    }
    const why = c.unit === 'igd' && !this.st.fac.igd ? 'IGD belum dibangun' : 'Kasus ini butuh fasilitas ' + FAC_TIERS[c.tier].name;
    const go = () => {
      this.drillCase(id);
      this.toast(why + ' — kasus dibuka sebagai Latihan langsung (tanpa koin).');
    };
    if (fresh && this.panel) {
      const p = this.panel;
      const prev = p.opts.onClose;
      p.opts.onClose = () => {
        if (prev) prev();
        setTimeout(go, 60);
      };
      return true;
    }
    go();
    return true;
  },

  /** Buka rekam medis kasus sebagai latihan langsung. */
  drillCase(id) {
    const c = PCL_CASE_BY_ID[id];
    if (!c) return false;
    const pt = this.makePatient(c, this.scene.id, 0, 0);
    pt.drill = true;
    pt.state = 'inRoom';
    pt.emr.opened = true;
    pt.emr.tab = c.unit === 'igd' ? 'survey' : 'hx';
    if (this.settings.hints) pt.emr.hint = true;
    if (c.unit === 'igd') pt.emr.triase = '';
    return this.run61(pt,c);
  },
  run61(pt,c) {
    this.drillPt = pt;
    this.audio.play('paper');
    this.openPanel(
      'emr', 'Latihan Langsung — ' + (c.unit === 'igd' ? 'IGD' : 'Poliklinik Umum'), 'clip',
      (b, pnl) => this.buildEMR(b, pnl, pt, c),
      {
        wide: true, cls: 'pcl-emr pcl-drill',
        onClose: () => {
          if (pt.finishing || pt.result) return;
          if (this.drillPt === pt) this.drillPt = null;
          this.toast('Latihan dijeda. Pilih Lanjutkan kasus di Sentosa.');
        },
      }
    );
    return true;
  },

  /** Selesaikan latihan langsung: nilai, XP, catatan — tanpa efek pada dunia game. */
  drillFinish(pt) {
    const c = this.caseOf(pt);
    const st = this.st;
    pt.finishing = true;
    this.closePanel(true);
    const res = this.scoreCase(pt);
    pt.result = res;
    const igd = c.unit === 'igd';
    const xp = Math.round((((igd ? 30 : 20) + ((igd ? 45 : 30) * res.score) / 100) * (1 + this.buffs().xp)) / 2);
    res.coins = 0;
    res.xp = xp;
    res.rep = 0;
    res.drill = true;
    this.gainXP(xp);
    st.stats.cases++;
    if (res.dxOk) st.stats.dxOk++;
    if (res.grade.g === 'S' || res.grade.g === 'A') st.stats.gradeA++;
    st.log.unshift({ d: st.day, c: c.id, g: res.grade.g, s: res.score, u: c.unit, n: pt.name, h: pt.emr.hint ? 1 : 0, l: 1 });
    if (st.log.length > 60) st.log.length = 60;
    const prevBest = st.seen[c.id];
    st.seen[c.id] = Math.max(st.seen[c.id] || 0, res.score);
    if (PCL_BRIDGE && typeof PCL_BRIDGE.onCaseDone === 'function') {
      try {
        res.mpXp = PCL_BRIDGE.onCaseDone({ mp: c.mp, caseId: c.id, score: res.score, grade: res.grade.g, unit: c.unit, settings: this.settings, repeat: prevBest != null, improved: prevBest != null && res.score > prevBest, drill: true }) || 0;
      } catch (e) {
        console.error('[Pixel Clinic] onCaseDone', e);
      }
    }
    this.audio.play(res.score >= 65 ? 'heal' : 'error');
    if (this.drillPt === pt) this.drillPt = null;
    this.requestSave();
    this.openDebrief(pt, c, res);
  },
});
