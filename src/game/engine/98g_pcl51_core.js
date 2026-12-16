/* ===================================================================
 * 98g — PIXEL CLINIC 5.1 (MedPro 5.12): INTI
 *   • Gaya karakter: Chibi (baru) / Klasik — bisa diganti di Pengaturan.
 *   • Benda baru & benda yang dulu "lihat saja" kini bisa dipakai:
 *     meja Gram, pojok bermain, papan penyuluhan, kotak saran, radio,
 *     banner pekan kesehatan, pot TOGA, kursi tunggu/dokter (duduk),
 *     sekat lipat (buka/tutup), lampu pohon cemara, meja kopi, kaktus,
 *     buket bunga, rumah kucing, benda-benda kota (ayunan, perosotan,
 *     tiang bendera, lapangan, baliho, pohon, bunga, motor, lampu lalu
 *     lintas) — plus pintu masuk mini-game baru di setiap ruangan.
 * =================================================================== */
{
  const P = PixelClinicGame.prototype;

  /* ---------- penyimpanan data 5.1 ---------- */
  P.x51 = function () {
    const st = this.st;
    if (!st.x51) st.x51 = {};
    const X = st.x51;
    X.tog = X.tog || {};
    X.album = X.album || [];
    X.toga = X.toga || {};
    X.herb = X.herb || {};
    X.ach = X.ach || {};
    return X;
  };
  const once = (g, key, max) => {
    const d = g.st.daily;
    d.x51 = d.x51 || {};
    const n = d.x51[key] || 0;
    if (n >= (max || 1)) return false;
    d.x51[key] = n + 1;
    return true;
  };
  P.x51Once = function (key, max) {
    return once(this, key, max);
  };
  const tk = (sc, o) => sc + ':' + (o.uid ? 'u' + o.uid : o.type + '@' + o.a + ',' + o.b);

  /* ---------- gaya karakter ---------- */
  P.applyCharStyle = function () {
    const want = this.settings && this.settings.charStyle === 'klasik' ? 'klasik' : 'chibi';
    if (CHAR_STYLE !== want) {
      CHAR_STYLE = want;
      SPRITE_CACHE.clear();
    }
  };
  const _bd = P.buildDOM;
  P.buildDOM = function () {
    this.applyCharStyle();
    return _bd.apply(this, arguments);
  };

  /* ---------- pilihan aksi (satu benda, beberapa kegiatan) ---------- */
  P.actChooser = function (title, icon, list) {
    this.openPanel('x51choose', title, icon || 'star', (b) => {
      const grid = h('div', 'pcl-x51-choose');
      for (const it of list) {
        const bt = this.btn(it.label, 'pcl-btn-soft pcl-x51-chbtn', () => {
          this.closePanel(true);
          it.fn();
        });
        if (it.sub) bt.appendChild(h('span', 'pcl-xsmall pcl-muted', it.sub));
        grid.appendChild(bt);
      }
      b.appendChild(grid);
    });
  };

  /* ---------- lampu pohon cemara bisa dimatikan ---------- */
  if (ITEMS.xmas_tree && ITEMS.xmas_tree.light) ITEMS.xmas_tree.light.onlyWhenOn = true;

  /* ---------- sinkron varian sprite dengan status benda ---------- */
  const _rb = P.rebuildScene;
  P.rebuildScene = function (id) {
    const sc = _rb.call(this, id);
    const X = this.x51();
    for (const o of sc.objects) {
      o.data = o.data || {};
      if (o.type === 'screen_fold') {
        o.data.open = X.tog[tk(id, o)] === 'open';
        o.variant = o.data.open ? 'open' : '';
      } else if (o.type === 'xmas_tree') {
        o.data.on = X.tog[tk(id, o)] !== false;
      } else if (o.type === 'radio_lobi') {
        o.data.on = !!(X.radio && X.radio.mode && X.radio.mode !== 'off');
        o.variant = o.data.on ? 'on' : '';
      } else if (o.type === 'suggestion_box') {
        o.variant = this.saranUnread && this.saranUnread() ? 'new' : '';
      } else if (o.type === 'toga_pot') {
        o.variant = this.togaVariant ? this.togaVariant(o) : '';
      }
    }
    return sc;
  };
  P.refreshVariants = function (type) {
    for (const id of Object.keys(this.scenes || {})) {
      const sc = this.scenes[id];
      if (!sc) continue;
      for (const o of sc.objects) {
        if (type && o.type !== type) continue;
        if (o.type === 'suggestion_box') o.variant = this.saranUnread && this.saranUnread() ? 'new' : '';
        else if (o.type === 'radio_lobi') {
          const X = this.x51();
          o.data = o.data || {};
          o.data.on = !!(X.radio && X.radio.mode && X.radio.mode !== 'off');
          o.variant = o.data.on ? 'on' : '';
        } else if (o.type === 'toga_pot' && this.togaVariant) o.variant = this.togaVariant(o);
      }
    }
  };

  /* ---------- duduk di kursi tunggu: kursi ditahan selama dipakai ---------- */
  const _taken = P.spotTaken;
  P.spotTaken = function (sceneId, key) {
    const s = this.player && this.player.seat;
    if (s && s.obj && s.obj.spot === key && s.sc === sceneId) return true;
    return _taken.call(this, sceneId, key);
  };
  const _sit = P.sitOn;
  P.sitOn = function (o) {
    _sit.call(this, o);
    if (this.player.seat) this.player.seat.sc = this.scene.id;
  };

  /* ---------- pesan & tip kota ---------- */
  const BILLBOARD_TIPS = [
    'Cuci tangan pakai sabun 40–60 detik di air mengalir.',
    '3M Plus: menguras, menutup, mendaur ulang + cegah gigitan nyamuk.',
    'Batuk ≥2 minggu? Periksa dahak — pengobatan TBC gratis sampai sembuh.',
    'Isi Piringku: ½ piring sayur & buah, ½ piring makanan pokok & lauk.',
    'Cek tekanan darah rutin — hipertensi sering tanpa gejala.',
    'Imunisasi rutin lengkap melindungi anak dari penyakit berbahaya.',
    'Gerak badan minimal 150 menit per minggu.',
    'Stop merokok — rumah tanpa asap rokok, keluarga lebih sehat.',
  ];
  const cheer = (g, kind) => g.emote && g.emote(g.player, kind || 'heart', 1.4);

  /* ---------- aksi tambahan ---------- */
  const EXTRA = {
    // benda baru 5.1
    lab_bench: (g) => ({ label: '🧫 Pewarnaan Gram', fn: () => g.startMG('gram') }),
    kids_corner: (g) => ({ label: '🧸 Main susun balok bersama anak', fn: () => g.startMG('balok', { onDone: (sc) => g.kidsCheer && g.kidsCheer(sc) }) }),
    health_board: (g) => ({ label: g.eduLabel ? g.eduLabel() : '📢 Penyuluhan', fn: () => g.openPenyuluhan && g.openPenyuluhan() }),
    suggestion_box: (g) => ({ label: g.saranLabel ? g.saranLabel() : '📮 Kotak Saran', fn: () => g.openSaran && g.openSaran() }),
    radio_lobi: (g) => ({ label: g.radioLabel ? g.radioLabel() : '📻 Radio Lobi', fn: () => g.openRadio && g.openRadio() }),
    campaign_banner: (g) => ({ label: '🗓️ ' + (typeof pekanTheme === 'function' ? pekanTheme(g.st).n : 'Pekan Kesehatan'), fn: () => g.openPekan && g.openPekan() }),
    toga_pot: (g, o) => ({ label: g.togaLabel ? g.togaLabel(o) : '🌿 Pot TOGA', fn: () => g.openToga && g.openToga(o) }),
    chair_doc: (g, o) => ({ label: '🪑 Duduk di kursi dokter', fn: () => g.sitOn(o) }),
    chair_guest: (g) => ({ label: 'Kursi pasien', look: true, fn: () => g.toast('Kursi pasien: anamnesis lebih nyaman bila dokter & pasien duduk berhadapan, setinggi mata.') }),
    chair_wait: (g, o) => (g.player && g.player.seat ? null : { label: '🪑 Duduk sebentar', fn: () => g.sitOn(o) }),
    pharm_counter: (g) => ({ label: '🧴 Hitung Dosis Sirup Anak', fn: () => g.startMG('sirup') }),
    screen_fold: (g, o) => ({
      label: o.data && o.data.open ? 'Tutup sekat (privasi)' : 'Lipat sekat',
      fn: () => {
        const X = g.x51();
        o.data = o.data || {};
        o.data.open = !o.data.open;
        o.variant = o.data.open ? 'open' : '';
        if (o.data.open) X.tog[tk(g.scene.id, o)] = 'open';
        else delete X.tog[tk(g.scene.id, o)];
        g.audio.play('place');
        g.toast(o.data.open ? 'Sekat dilipat.' : 'Sekat dibentangkan — jaga privasi pasien saat pemeriksaan fisik.');
        g.requestSave();
      },
    }),
    xmas_tree: (g, o) => ({
      label: o.data && o.data.on === false ? '✨ Nyalakan lampu pohon' : '✨ Matikan lampu pohon',
      fn: () => {
        const X = g.x51();
        o.data = o.data || {};
        o.data.on = o.data.on === false;
        if (o.data.on) delete X.tog[tk(g.scene.id, o)];
        else X.tog[tk(g.scene.id, o)] = false;
        g.audio.play('place');
        if (o.data.on) g.burst('sparkle', o, 6);
        g.requestSave();
      },
    }),
    coffee_table: (g, o) => ({ label: '☕ Minum kopi/teh', fn: () => g.homeAction('coffee', o) }),
    cactus: (g, o) => ({ label: '💧 Siram kaktus', fn: () => g.homeAction('water', o) }),
    gift_flowers: (g, o) => ({
      label: '🌸 Cium harum bunga',
      fn: () => {
        if (!once(g, 'flower')) return g.toast('Bunganya masih harum — hadiah tulus dari pasien.');
        g.addEnergy(3);
        g.burst('heart', o, 5);
        g.toast('Harum! Ucapan terima kasih pasien membuat semangat (+3 energi).');
      },
    }),
    cat_tree: (g, o) => ({
      label: '🐈 Panggil Si Oren',
      fn: () => {
        const c = g.cat;
        if (c && (c.scene || 'yard') === g.scene.id) {
          g.emote(c, 'heart', 1.8);
          cheer(g);
          if (once(g, 'cat')) g.addEnergy(2);
          g.toast('Meong~ Si Oren menggosokkan kepalanya ke kakimu.');
        } else g.toast('Si Oren sedang jalan-jalan. Ia suka kembali ke menara cakarnya sore hari.');
        g.burst('heart', o, 3);
      },
    }),
    // benda kota & halaman
    tree: (g, o) => ({
      label: '🍃 Hirup udara segar',
      fn: () => {
        g.burst('sparkle', o, 4);
        if (once(g, 'tree')) {
          g.addEnergy(2);
          g.toast('Udara segar di bawah pohon rindang (+2 energi).');
        } else g.toast('Pohon peneduh menurunkan suhu sekitar & menyaring debu.');
      },
    }),
    bush: (g, o) => ({ label: '✂️ Rapikan semak', fn: () => (g.burst('sparkle', o, 3), once(g, 'bush') ? (g.gainXP(1), g.toast('Semak rapi — tidak jadi sarang nyamuk.')) : g.toast('Semaknya sudah rapi.')) }),
    hedge: (g, o) => ({ label: '✂️ Rapikan pagar tanaman', fn: () => (g.burst('sparkle', o, 3), g.toast('Pagar hidup yang rapi membuat kota asri.')) }),
    flowerbed: (g, o) => ({ label: '🌼 Cium bunga', fn: () => (g.burst('heart', o, 3), once(g, 'bunga') ? (g.addEnergy(1), g.toast('Wangi melati & kenanga (+1 energi).')) : g.toast('Bunga-bunga bermekaran.')) }),
    swing: (g, o) => ({
      label: '🎠 Main ayunan',
      fn: () => {
        cheer(g, 'note');
        g.burst('sparkle', o, 4);
        if (once(g, 'swing', 2)) {
          g.addEnergy(3);
          g.toast('Wuuush! Main ayunan melepas penat (+3 energi).');
        } else g.toast('Gantian dengan anak-anak, ya!');
      },
    }),
    slide: (g, o) => ({
      label: '🛝 Main perosotan',
      fn: () => {
        cheer(g, 'star');
        g.burst('sparkle', o, 4);
        if (once(g, 'slide', 2)) {
          g.addEnergy(3);
          g.toast('Seru! (+3 energi)');
        } else g.toast('Anak-anak mengantre perosotan.');
      },
    }),
    flagpole: (g) => ({
      label: '🇮🇩 Hormat bendera',
      fn: () => {
        cheer(g, 'star');
        const senin = g.st.day % 7 === 1;
        if (senin && once(g, 'flag')) {
          g.gainXP(5);
          g.toast('Upacara hari Senin — semangat melayani! (+5 XP)');
        } else g.toast('Sang Merah Putih berkibar di halaman kota.');
      },
    }),
    goal_post: (g) => ({ label: '🤸 Senam di lapangan', fn: () => g.startMG('senam') }),
    billboard: (g) => ({ label: '📣 Baca baliho kesehatan', fn: () => (g.audio.play('paper'), g.toast('📣 ' + choice(BILLBOARD_TIPS))) }),
    motor_parked: (g) => ({ label: '🪖 Cek helm', fn: () => g.toast('Pakai helm berstandar SNI & kencangkan talinya — cedera kepala adalah penyebab utama kematian kecelakaan motor.') }),
    traffic_light: (g) => ({ label: '🚦 Menyeberang dengan aman', fn: () => g.toast('Menyeberang di zebra cross saat lampu pejalan kaki hijau; tengok kanan-kiri-kanan.') }),
    papan_tulis: (g) => ({ label: '📚 Materi penyuluhan', fn: () => g.openLeaflets && g.openLeaflets() }),
  };
  for (const k of ['rug_blue', 'rug_batik', 'rug_pink', 'rug_round']) EXTRA[k] = (g) => ({ label: '🤸 Senam pagi di karpet', fn: () => g.startMG('senam') });

  const _oa = P.objAction;
  P.objAction = function (o) {
    const sid = this.scene && this.scene.id;
    const t = o.type;
    // IGD: brankar kosong → latihan jahit; nurse station → triase massal
    if (sid === 'igd') {
      if (t === 'nurse_station') return { label: '🚑 Latihan Triase START', fn: () => this.startMG('triase') };
      if (o.spot && t === 'brankar') {
        const r = _oa.call(this, o);
        if (r) return r;
        return { label: '🧵 Latihan Jahit Luka', fn: () => this.startMG('jahit') };
      }
    }
    // Radiologi tanpa antrean → ukur CTR
    if (sid === 'rad' && (t === 'control_desk' || t === 'bucky' || t === 'xray_table') && this.roomJobs && !this.roomJobs('rad').length) {
      return { label: '📏 Ukur CTR Rontgen', fn: () => this.startMG('ctr') };
    }
    // Meja dokter saat antrean kosong → telekonsultasi
    if (t === 'desk_doctor' && this.teleLabel) {
      const n = this.patients.filter((p) => p.state === 'wait' && p.unit === 'poli').length;
      if (!n) return { label: this.teleLabel(), fn: () => this.openTele() };
    }
    // Dapur → Masak Isi Piringku
    if (o.def.interact === 'cook') {
      return {
        label: '🍽️ Masak (Isi Piringku)',
        fn: () => this.startMG('piring', { onDone: (sc) => this.piringReward && this.piringReward(sc, o) }),
      };
    }
    if (o.def.interact === 'exercise') {
      const base = _oa.call(this, o);
      return {
        label: 'Olahraga / Senam',
        fn: () => this.actChooser('Olahraga', 'skill', [
          { label: '🏋️ Olahraga biasa', sub: 'Energi & kebugaran', fn: () => base && base.fn() },
          { label: '🤸 Senam Pagi (mini-game ritme)', sub: 'Ikuti irama musik', fn: () => this.startMG('senam') },
        ]),
      };
    }
    const r = _oa.call(this, o);
    const ex = EXTRA[t];
    if (ex && (!r || r.look)) {
      const e = ex(this, o);
      if (e) return e;
    }
    return r;
  };

  /* ---------- tombol emote di bilah bawah ---------- */
  const _ucb = P.updateContextBar;
  P.updateContextBar = function () {
    _ucb.call(this);
    if (this.title || this.decor || !this.ctxBar) return;
    if (this.openEmotes) this.ctxBar.appendChild(this.btn('Emote', 'pcl-btn-ctx pcl-btn-emote', () => this.openEmotes(), 'heart'));
  };

  /* ---------- kunci V = emote, J = album pasien ---------- */
  const _key = P.onKey;
  P.onKey = function (e, down) {
    if (down && !this.title && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && (/input|textarea|select/i.test(e.target.tagName || '') || e.target.isContentEditable))) {
      const code = e.code;
      if (code === 'KeyV' && !this.decor && this.openEmotes) {
        if (this.panel && this.panel.id === 'emote') this.closePanel();
        else if (!this.panel) this.openEmotes();
        e.preventDefault();
        return;
      }
      if (code === 'KeyJ' && !this.decor && this.openAlbum) {
        if (this.panel && this.panel.id === 'album') this.closePanel();
        else if (!this.panel) this.openAlbum();
        e.preventDefault();
        return;
      }
    }
    return _key.call(this, e, down);
  };
}
