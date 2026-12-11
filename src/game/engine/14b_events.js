/* ===================================================================
 * 14b — EVENT HARIAN & OLEH-OLEH PASIEN (5.0)
 *   Event ringan yang mengubah suasana hari (posyandu, akreditasi,
 *   kunjungan pejabat, seminar, KLB musim hujan, senam pagi), dan
 *   oleh-oleh kecil dari pasien yang puas (makanan, kartu, buket bunga).
 * =================================================================== */

const DAY_EVENTS = {
  posyandu: { name: 'Hari Posyandu', icon: '👶', desc: 'Banyak balita & anak datang (imunisasi, tumbuh kembang, demam). Kasus anak lebih sering hari ini.' },
  akreditasi: { name: 'Visitasi Akreditasi', icon: '📋', desc: 'Tim surveior menilai mutu layanan: setiap nilai A/S memberi reputasi +1 ekstra.' },
  pejabat: { name: 'Kunjungan Kepala Dinas', icon: '🏛️', desc: 'Klinik tampil prima! Bayaran dari pasien +20% hari ini.' },
  seminar: { name: 'Seminar Kedokteran Daring', icon: '🎓', desc: 'Ilmu baru dari webinar pagi: XP medis +20% hari ini.' },
  klb: { name: 'Waspada KLB Musim Hujan', icon: '🦟', desc: 'Kasus DBD, diare & infeksi saluran napas meningkat. Edukasi 3M Plus & cuci tangan!' },
  senam: { name: 'Senam Sehat Pagi', icon: '🤸', desc: 'Ikut senam bersama warga: +15 energi saat pertama masuk klinik hari ini.' },
};

const GIFTS_FOOD = ['pisang goreng hangat', 'kue lapis legit', 'martabak manis', 'rambutan sekantong', 'salak pondoh', 'onde-onde', 'kopi bubuk dari kebun', 'jeruk manis', 'klepon pandan'];

function rollDayEvent(day, wx) {
  if (day <= 2) return null;
  const r = mulberry32(day * 4241 + 77);
  if (r() > 0.4) return null;
  const wet = wx && (wx.kind === 'hujan' || wx.kind === 'badai' || wx.kind === 'gerimis');
  const pool = ['posyandu', 'akreditasi', 'pejabat', 'seminar', 'senam'];
  if (wet && rainySeason()) pool.push('klb', 'klb');
  return pool[Math.floor(r() * pool.length)];
}

Object.assign(PixelClinicGame.prototype, {
  todayEvent() {
    const st = this.st;
    if (!st.ev || st.ev.day !== st.day) st.ev = { day: st.day, id: rollDayEvent(st.day, this.ensureWeather()) };
    const id = st.ev.id;
    return id && DAY_EVENTS[id] ? Object.assign({ id }, DAY_EVENTS[id]) : null;
  },

  eventMods() {
    const ev = this.todayEvent();
    const m = { coin: 0, xp: 0, repA: 0 };
    if (!ev) return m;
    if (ev.id === 'pejabat') m.coin = 0.2;
    if (ev.id === 'seminar') m.xp = 0.2;
    if (ev.id === 'akreditasi') m.repA = 1;
    return m;
  },

  eventWeight(c) {
    const ev = this.todayEvent();
    if (!ev) return 1;
    if (ev.id === 'posyandu') return c.pt && c.pt.age && c.pt.age[1] <= 14 ? 2.6 : 1;
    if (ev.id === 'klb') return WET_CASE_RE.test(String((c.mp || '') + ' ' + c.id).toLowerCase()) ? 1.8 : 1;
    return 1;
  },

  /** Dipanggil saat masuk gedung klinik: pengumuman event & bonus senam. */
  eventArrive() {
    const ev = this.todayEvent();
    const d = this.st.daily;
    if (!ev || d.evShown) return;
    d.evShown = true;
    this.banner({ kind: 'day', icon: ev.icon, k: 'Event hari ini', t: ev.name, s: ev.desc, dur: 3200 });
    if (ev.id === 'senam' && !d.senam) {
      d.senam = true;
      setTimeout(() => this.running && this.addEnergy(15), 900);
    }
  },

  /* ---------- Oleh-oleh pasien ---------- */
  maybeGift(pt, res) {
    if (!res || !res.grade) return;
    const g = res.grade.g;
    const chance = g === 'S' ? 0.4 : g === 'A' ? 0.22 : 0;
    if (Math.random() >= chance) return;
    const r = Math.random();
    const kind = r < 0.6 ? 'food' : r < 0.85 ? 'card' : 'flowers';
    this._giftQ = { name: pt.name, kind, pt };
  },

  deliverGift() {
    const G = this._giftQ;
    if (!G || this.panel || this.title || this.fadeDir) return;
    this._giftQ = null;
    const short = G.name.split(' ').slice(0, 2).join(' ');
    if (G.pt && !G.pt.gone) this.emote(G.pt, 'heart', 2);
    let msg;
    if (G.kind === 'food') {
      const f = choice(GIFTS_FOOD);
      this.addEnergy(10);
      msg = '🎁 ' + short + ' membawakan ' + f + ' sebagai tanda terima kasih! +10 energi';
    } else if (G.kind === 'card') {
      this.gainXP(8);
      this.st.rep = Math.min(999, this.st.rep + 1);
      msg = '💌 ' + short + ' menitipkan kartu ucapan: "Terima kasih, Dok, saya sudah jauh lebih baik!" +8 XP, reputasi +1';
    } else {
      const inv = this.st.house.inv;
      const have = (inv.gift_flowers || 0) + this.st.house.items.filter((i) => i.type === 'gift_flowers').length;
      if (have < 3) {
        inv.gift_flowers = (inv.gift_flowers || 0) + 1;
        msg = '💐 ' + short + ' memberi buket bunga! Pajang di rumah lewat mode Dekorasi (inventaris).';
      } else {
        this.addEnergy(8);
        msg = '💐 ' + short + ' memberi bunga segar — harum sekali! +8 energi';
      }
    }
    this.audio.play('quest');
    this.toast(msg, 'good');
    this.achEvent('gift');
    this.requestSave();
  },
});
