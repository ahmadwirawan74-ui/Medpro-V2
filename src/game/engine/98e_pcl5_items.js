/* ===================================================================
 * 98e — PIXEL CLINIC 5 (MedPro 5.11): BENDA INTERAKTIF & ITEM BARU
 *   Hampir semua benda kini bisa dipakai: handrub, dispenser, lampu & kipas/AC
 *   (nyala/mati, cahaya malam nyata), layar antrean, rak brosur (8 leaflet
 *   promosi kesehatan), trofi, air mancur, mesin cuci, ranjang, monitor EKG,
 *   dan 11 alat medis yang membuka mini-game keterampilannya sendiri.
 * =================================================================== */

defItem('ac_stand', {
  name: 'AC Berdiri', cat: 'dekor', w: 1, d: 1, h: 48, price: 520, cozy: 3, interact: 'toggle',
  desc: 'AC standing: ruangan sejuk, pasien betah menunggu. Ketuk untuk menyalakan/mematikan.',
  draw(P) {
    P.box(0.2, 0.24, 0.8, 0.76, 0, 2, '#8a949e', { top: '#a7b0ba' });
    P.box(0.24, 0.28, 0.76, 0.72, 2, 45, '#eef2f5', { top: '#ffffff' });
    P.box(0.24, 0.28, 0.76, 0.72, 45, 47, '#d9dfe5', { top: '#f6f8fa' });
    for (let z = 36; z < 43; z += 2) P.fl(0.29, 0.71, 0.72, z, z + 1, '#b9c3cd');
    P.fl(0.34, 0.66, 0.72, 27, 32, '#1d2a36');
    P.fl(0.29, 0.71, 0.72, 23, 24, '#5aa7ee');
    for (let z = 6; z < 19; z += 2) P.fl(0.29, 0.71, 0.72, z, z + 1, '#d3dae1');
    P.fr(0.33, 0.67, 0.76, 8, 40, '#dfe5ea');
  },
  anim(ctx, P, t, o) {
    const on = !(o && o.data && o.data.on === false);
    const [x, y] = P.pt(0.5, 0.72, 31);
    ctx.fillStyle = on ? '#7fe3ff' : '#33475a';
    ctx.fillRect(Math.round(x) - 3, Math.round(y), 2, 3);
    ctx.fillRect(Math.round(x) + 1, Math.round(y), 2, 3);
    if (!on) return;
    const [lx, ly] = P.pt(0.5, 0.72, 40);
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.55 + i / 6) % 1;
      const a = Math.sin(p * Math.PI) * 0.55;
      ctx.fillStyle = 'rgba(190,232,255,' + a.toFixed(2) + ')';
      const px = Math.round(lx - 3 - p * 20 + Math.sin(p * 9 + i) * 2);
      const py = Math.round(ly + p * 12 + (i % 3) * 2);
      ctx.fillRect(px, py, 3, 1);
    }
  },
});

defItem('cleaning_cart', {
  name: 'Troli Kebersihan', cat: 'rs', w: 1, d: 1, h: 34, price: 0, buyable: false, interact: 'care',
  desc: 'Ember, pel & papan "lantai basah". Ketuk untuk melihat kebersihan tiap ruangan & merekrut petugas kebersihan.',
  draw(P) {
    P.box(0.16, 0.2, 0.84, 0.8, 1, 3, '#3a3f46');
    P.box(0.18, 0.22, 0.82, 0.78, 3, 16, '#f2c230', { top: '#ffd84d' });
    P.fl(0.24, 0.76, 0.78, 6, 13, '#e0a920');
    P.box(0.26, 0.3, 0.6, 0.64, 16, 24, '#3f7fd0', { top: '#5aa7ee' });
    P.top(0.3, 0.34, 0.56, 0.6, 24, '#8fc8ff');
    P.box(0.66, 0.36, 0.72, 0.42, 16, 34, '#9a7a52');
    P.box(0.6, 0.3, 0.78, 0.48, 16, 20, '#e8e4d8');
    for (const [a, b] of [[0.2, 0.24], [0.74, 0.24], [0.2, 0.74], [0.74, 0.74]]) P.box(a, b, a + 0.08, b + 0.08, 0, 1, '#1d2026');
  },
});

{
  const P = PixelClinicGame.prototype;
  const TOGGLE = { lamp_floor: 'Lampu', lamp_exam: 'Lampu periksa', lava_lamp: 'Lampu lava', fan: 'Kipas angin', ac_stand: 'AC' };
  const TOGL = { lamp_floor: 'lampu', lamp_exam: 'lampu periksa', lava_lamp: 'lampu lava', fan: 'kipas angin', ac_stand: 'AC' };
  for (const k of ['lamp_floor', 'lamp_exam', 'lava_lamp']) if (ITEMS[k] && ITEMS[k].light) ITEMS[k].light.onlyWhenOn = true;
  if (ITEMS.ac_stand) ITEMS.ac_stand.light = { a: 0.5, b: 0.72, z: 30, r: 14, col: '#7fe3ff', onlyWhenOn: true };
  // kipas angin hanya berputar saat menyala
  if (ITEMS.fan && ITEMS.fan.anim) {
    const fa = ITEMS.fan.anim;
    ITEMS.fan.anim = function (ctx, Pt, t, o) {
      if (o && o.data && o.data.on === false) return fa.call(this, ctx, Pt, 0, o);
      return fa.call(this, ctx, Pt, t, o);
    };
  }

  const togKey = (sc, o) => sc + ':' + (o.uid ? 'u' + o.uid : o.type + '@' + o.a + ',' + o.b);
  const _rb = P.rebuildScene;
  P.rebuildScene = function (id) {
    const sc = _rb.call(this, id);
    const T = (this.st.care && this.st.care.tog) || {};
    for (const o of sc.objects) {
      if (!TOGGLE[o.type]) continue;
      o.data = o.data || {};
      if (o.data.on === undefined) o.data.on = T[togKey(id, o)] !== false;
    }
    return sc;
  };
  P.toggleObj = function (o) {
    o.data = o.data || {};
    o.data.on = o.data.on === false;
    const C = this.careData();
    C.tog = C.tog || {};
    const k = togKey(this.scene.id, o);
    if (o.data.on) delete C.tog[k];
    else C.tog[k] = false;
    this.audio.play(o.type === 'fan' || o.type === 'ac_stand' ? 'click' : 'place');
    this.toast(TOGGLE[o.type] + (o.data.on ? ' dinyalakan.' : ' dimatikan.') + (o.type === 'ac_stand' && o.data.on ? ' Ruangan jadi sejuk — pasien lebih betah menunggu.' : ''));
    this.requestSave();
  };
  const _sl = P.sceneLights;
  P.sceneLights = function () {
    for (const o of this.scene.objects) {
      if (!TOGGLE[o.type]) continue;
      o.data = o.data || {};
      if (o.data.on === undefined) o.data.on = true;
    }
    return _sl.call(this);
  };
  P.lobbyCool = function () {
    const sc = this.scenes.lobby;
    return !!(sc && sc.objects.some((o) => o.type === 'ac_stand' && !(o.data && o.data.on === false)));
  };

  /* ---------- 8 leaflet promosi kesehatan (rak brosur) ---------- */
  const LEAFLETS = [
    { id: 'cerdik', t: 'CERDIK — cegah penyakit tidak menular', ic: '💪', p: ['Cek kesehatan secara berkala (tensi, gula darah, IMT, lingkar perut).', 'Enyahkan asap rokok.', 'Rajin aktivitas fisik — minimal 150 menit per minggu.', 'Diet sehat dengan kalori seimbang.', 'Istirahat cukup.', 'Kelola stres.'] },
    { id: '3m', t: '3M Plus — cegah demam berdarah', ic: '🦟', p: ['Menguras & menyikat tempat penampungan air seminggu sekali.', 'Menutup rapat tempat penampungan air.', 'Mendaur ulang / memanfaatkan barang bekas yang bisa menampung air.', 'Plus: taburkan larvasida, pelihara ikan pemakan jentik, pakai kelambu & lotion anti-nyamuk, jangan menggantung pakaian.', 'Gerakan 1 Rumah 1 Jumantik: satu anggota keluarga memeriksa jentik tiap minggu.'] },
    { id: 'tbc', t: 'TOSS TBC — Temukan, Obati Sampai Sembuh', ic: '🫁', p: ['Batuk 2 minggu atau lebih, demam, keringat malam, berat badan turun → periksa ke puskesmas/klinik.', 'Pemeriksaan dahak & pengobatan TBC gratis di fasilitas pemerintah.', 'Minum obat setiap hari sampai tuntas (minimal 6 bulan) dengan pengawas minum obat.', 'Etika batuk: tutup mulut dengan lengan atas atau tisu, pakai masker.', 'Anggota serumah pasien TBC perlu diperiksa (investigasi kontak).'] },
    { id: 'piring', t: 'Isi Piringku — gizi seimbang', ic: '🍽️', p: ['Setengah piring: sayur & buah (sayur lebih banyak dari buah).', 'Setengah piring lagi: makanan pokok & lauk pauk (makanan pokok lebih banyak).', 'Batasi gula 4 sendok makan, garam 1 sendok teh, lemak 5 sendok makan per hari.', 'Minum air putih cukup.', 'Cuci tangan sebelum makan & tetap aktif bergerak.'] },
    { id: 'imun', t: 'Imunisasi rutin lengkap', ic: '💉', p: ['Melindungi anak dari campak-rubela, difteri, pertusis, tetanus, polio, hepatitis B, TBC berat, pneumonia (PCV) & diare rotavirus.', 'Ikuti jadwal di Buku KIA; gratis di posyandu & puskesmas.', 'Demam ringan atau bengkak di bekas suntikan wajar dan cepat hilang (KIPI ringan).', 'Terlambat? Tetap lengkapi — imunisasi kejar tetap bermanfaat.'] },
    { id: 'ctps', t: 'Cuci Tangan Pakai Sabun — 5 waktu penting', ic: '🧼', p: ['Sebelum makan.', 'Sesudah buang air besar.', 'Sebelum memegang bayi.', 'Sesudah menceboki anak.', 'Sebelum menyiapkan makanan.', 'Gunakan sabun & air mengalir 40–60 detik.'] },
    { id: 'ht', t: 'Kenali & kendalikan hipertensi', ic: '❤️', p: ['Ukur tekanan darah rutin — sering tanpa gejala.', 'Kurangi garam (maksimal 1 sendok teh sehari), perbanyak sayur & buah.', 'Minum obat teratur walau tidak ada keluhan; kontrol ke dokter.', 'Kenali tanda stroke "SeGeRa Ke RS": senyum tidak simetris, gerak lemah separuh badan, bicara pelo, kebas, rabun, sakit kepala hebat — segera ke rumah sakit.'] },
    { id: 'phbs', t: 'PHBS — 10 perilaku hidup bersih & sehat di rumah', ic: '🏡', p: ['Persalinan ditolong tenaga kesehatan.', 'ASI eksklusif 6 bulan.', 'Menimbang balita setiap bulan.', 'Memakai air bersih.', 'Mencuci tangan dengan sabun & air bersih.', 'Memakai jamban sehat.', 'Memberantas jentik di rumah.', 'Makan sayur & buah setiap hari.', 'Aktivitas fisik setiap hari.', 'Tidak merokok di dalam rumah.'] },
  ];
  P.openLeaflets = function () {
    this.openPanel('leaflet', 'Rak Brosur Promosi Kesehatan', 'book', (b, pnl) => {
      const d = this.st.daily;
      d.leaf = d.leaf || {};
      const bored = this.patients.filter((p) => !p.gone && p.state === 'wait' && p.need === 'bosan' && !p.needDone).length;
      if (bored) {
        const row = h('div', 'pcl-ops-acts');
        row.appendChild(this.btn('Bagikan brosur ke ' + bored + ' pasien yang bosan menunggu', 'pcl-btn-ok', () => {
          const n = this.careServe('bosan');
          this.toast(n + ' pasien membaca brosur sambil menunggu. Rating naik!');
          pnl.refresh();
        }, 'book'));
        b.appendChild(row);
      }
      b.appendChild(h('p', 'pcl-p pcl-small pcl-muted', 'Baca leaflet untuk menambah wawasan promosi kesehatan (+3 XP per leaflet, sekali sehari). Isinya juga berguna untuk edukasi pasien.'));
      const sel = this._leafSel || LEAFLETS[0].id;
      const tabs = h('div', 'pcl-leaf-tabs');
      for (const L of LEAFLETS) {
        const t = h('button', 'pcl-leaf-tab' + (L.id === sel ? ' is-on' : '') + (d.leaf[L.id] ? ' is-read' : ''));
        t.type = 'button';
        t.append(h('span', null, L.ic), h('span', null, L.t.split(' — ')[0]));
        t.addEventListener('click', (e) => {
          e.stopPropagation();
          this.audio.play('paper');
          this._leafSel = L.id;
          pnl.refresh();
        });
        tabs.appendChild(t);
      }
      b.appendChild(tabs);
      const L = LEAFLETS.find((x) => x.id === sel) || LEAFLETS[0];
      const card = h('div', 'pcl-leaf');
      card.appendChild(h('div', 'pcl-leaf-h', L.ic + ' ' + L.t));
      const ul = h('ul', 'pcl-leaf-ul');
      for (const p of L.p) ul.appendChild(h('li', null, p));
      card.appendChild(ul);
      b.appendChild(card);
      if (!d.leaf[L.id]) {
        d.leaf[L.id] = 1;
        this.gainXP(3);
        this.questEvent && this.questEvent('study', 0);
        const left = LEAFLETS.filter((x) => !d.leaf[x.id]).length;
        if (!left && this.achEvent) this.achEvent('leaflets', {});
      }
      b.appendChild(h('div', 'pcl-xsmall pcl-muted', 'Ringkasan materi promosi kesehatan Kementerian Kesehatan RI (CERDIK, 3M Plus, TOSS TBC, Isi Piringku, imunisasi rutin, CTPS, hipertensi & SeGeRa Ke RS, PHBS).'));
    }, { wide: true, cls: 'pcl-doc pcl-leafp' });
  };

  /* ---------- aksi untuk benda ---------- */
  const MG_ITEM = { skeleton: 'tulang', biohazard: 'limbah', med_fridge: 'vaksin', phlebo_chair: 'flebo', iv_pole: 'infus', o2_tank: 'o2', nebulizer: 'o2', scale_height: 'imt', med_shelf: 'fefo', cabinet_med: 'steril', microscope: 'mikro', centrifuge: 'sentri' };
  const once = (g, key, xp, msg) => {
    const d = g.st.daily;
    d.tips = d.tips || {};
    if (!d.tips[key]) {
      d.tips[key] = 1;
      if (xp) g.gainXP(xp);
      g.toast(msg + (xp ? ' (+' + xp + ' XP)' : ''));
    } else g.toast(msg);
    g.audio.play('paper');
  };
  P.itemAction = function (o) {
    const t = o.type;
    const st = this.st;
    if (TOGGLE[t]) {
      const on = !(o.data && o.data.on === false);
      return { label: (on ? 'Matikan ' : 'Nyalakan ') + TOGL[t], fn: () => this.toggleObj(o) };
    }
    const mg = MG_ITEM[t];
    if (mg && MG_MAKERS[mg] && MG_INFO[mg]) {
      if ((t === 'microscope' || t === 'centrifuge') && this.roomJobs && this.roomJobs('lab').length) return null;
      return { label: MG_INFO[mg].icon + ' ' + MG_INFO[mg].name, fn: () => this.startMG(mg) };
    }
    switch (t) {
      case 'sanitizer':
        return {
          label: 'Handrub (20–30 detik)',
          fn: () => {
            const C = this.careData();
            C.hyg = st.time + 120;
            C.hygDay = st.day;
            this.audio.play('bubble');
            this.burst('sparkle', o, 5);
            this.toast('🧴 Handrub selesai — tangan bersih! Bonus "Higiene" 2 jam: +5% XP & pasien lebih puas.');
            if (this.achEvent) this.achEvent('handrub', {});
          },
        };
      case 'water_disp': {
        const thirsty = this.patients.filter((p) => !p.gone && p.state === 'wait' && p.need === 'haus' && !p.needDone).length;
        return {
          label: thirsty ? 'Bagikan air minum (' + thirsty + ' haus)' : 'Minum air putih',
          fn: () => {
            if (thirsty) {
              const n = this.careServe('haus');
              this.burst('drop', o, 5);
              return this.toast('💧 ' + n + ' pasien yang menunggu mendapat segelas air. Terima kasih, Dok!');
            }
            const d = st.daily;
            d.water2 = (d.water2 || 0) + 1;
            if (d.water2 > 6) return this.toast('Sudah cukup minum untuk sekarang. 💧');
            this.audio.play('drink');
            this.addEnergy(4);
            this.burst('drop', o, 4);
            this.toast('Segelas air putih — tetap terhidrasi! +4 energi (' + d.water2 + '/6)');
          },
        };
      }
      case 'brochure_rack':
        return { label: 'Rak brosur kesehatan', fn: () => this.openLeaflets() };
      case 'tv_queue': {
        const n = this.patients.filter((p) => p.state === 'wait').length;
        return { label: n ? 'Panggil antrean berikutnya (' + n + ')' : 'Layar antrean', fn: () => (n ? this.callNext() : this.toast(this.clinicOpenNow() ? 'Belum ada antrean.' : this.opsClosedText())) };
      }
      case 'trophy_case':
      case 'trophy_gold':
        return { label: 'Lihat koleksi pencapaian', fn: () => this.openAchievements() };
      case 'fountain':
      case 'fountain_big':
        return {
          label: 'Lempar koin harapan',
          fn: () => {
            const d = st.daily;
            if (d.wish) return this.toast('Harapan hari ini sudah dilempar. Besok lagi! 🌟');
            if (st.coins < 1) return this.toast('Tidak punya koin untuk dilempar.');
            d.wish = 1;
            st.coins -= 1;
            this.audio.play('coin');
            this.burst('sparkle', o, 8);
            const r = Math.random();
            if (r < 0.4) {
              this.gainXP(10);
              this.toast('🌟 Harapan terkabul: ide cemerlang! +10 XP');
            } else if (r < 0.7) {
              this.addEnergy(10);
              this.toast('🌟 Harapan terkabul: semangat baru! +10 energi');
            } else {
              this.addCoins(3, true);
              this.toast('🌟 Koinnya memantul kembali… dan teman-temannya ikut! +3 koin');
            }
            this.updateHUD(true);
          },
        };
      case 'washer':
        return {
          label: 'Cuci jas dokter',
          fn: () => {
            const C = this.careData();
            if (C.washDay === st.day) return this.toast('Jas sudah dicuci hari ini — wangi & rapi.');
            C.washDay = st.day;
            st.time += 20;
            this.audio.play('bubble');
            this.burst('drop', o, 6);
            this.toast('🧺 Jas dokter bersih & wangi (+20 menit). Bonus "Rapi" +3% XP hari ini.');
          },
        };
      case 'monitor_cart':
        return { label: '📈 Baca EKG di monitor', fn: () => this.startMG('ekg') };
      case 'wheelchair':
        return { label: 'Cek kursi roda', fn: () => once(this, 'wc', 2, '♿ Kursi roda siap: rem berfungsi, ban terisi. Saat memindahkan pasien, KUNCI rem kedua roda & lipat pijakan kaki.') };
      case 'apron_rack':
        return { label: 'Pakai apron timbal', fn: () => once(this, 'apron', 2, '🦺 Proteksi radiasi ALARA: kurangi waktu paparan, jaga jarak, gunakan pelindung (apron & pelindung tiroid). Gantung apron, jangan dilipat agar timbal tidak retak.') };
      case 'reagent_fridge':
        return { label: 'Cek suhu kulkas reagen', fn: () => once(this, 'reagen', 2, '🌡️ Kulkas reagen 2–8°C ✓. Catat suhu 2× sehari; reagen yang sudah dibuka diberi tanggal buka & kedaluwarsa.') };
      case 'linen_cart':
      case 'cleaning_cart':
        return { label: 'Kebersihan klinik', fn: () => this.openCare() };
      case 'bedside_cab':
        return { label: 'Lemari pasien', fn: () => once(this, 'bedside', 1, '🗄️ Barang pribadi pasien tersimpan rapi; obat oral diberikan sesuai jadwal & dicatat (prinsip 6 benar).') };
      default:
        return null;
    }
  };

  const BEDS = { exam_bed: 1, brankar: 1, ward_bed: 1 };
  const _act = P.objAction;
  P.objAction = function (o) {
    const r = _act.call(this, o);
    // mikroskop & sentrifus: proses sampel bila ada antrean lab, selain itu mini-game
    if (o && (o.type === 'microscope' || o.type === 'centrifuge') && !(this.roomJobs && this.roomJobs('lab').length)) {
      const a = this.itemAction(o);
      if (a) return a;
    }
    if (r && !r.look) return r;
    if (o && o.def && o.def.interact === 'care') return { label: 'Kebersihan klinik', fn: () => this.openCare() };
    if (o && BEDS[o.type] && o.spot && !r) {
      const sid = this.scene.id;
      const busy = this.patients.some((p) => !p.gone && p.spotScene === sid && p.spot === o.spot);
      if (!busy && !(sid === 'inap' && this.wardAt && this.wardAt(o.spot))) {
        return {
          label: 'Ganti alas ranjang',
          fn: () => {
            const d = this.st.daily;
            d.linen = (d.linen || 0) + 1;
            this.audio.play('paper');
            this.burst('sparkle', o, 5);
            const L = this.careData().dirt[sid];
            if (L && L.length) this.cleanDirt(sid, L[0], 'cs');
            if (d.linen <= 5) this.gainXP(1);
            this.toast('🛏️ Alas ranjang diganti — bersih untuk pasien berikutnya.');
          },
        };
      }
    }
    if (!o || !o.def) return r;
    const a = this.itemAction(o);
    return a || r;
  };
}
