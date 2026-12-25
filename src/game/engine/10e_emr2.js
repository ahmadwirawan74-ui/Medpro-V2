
/* ===================================================================
 * 10e — ANAMNESIS & PEMERIKSAAN FISIK 4.0 (Pixel Clinic 4 / MedPro 5.9)
 * Data per kasus dibuat di sisi MedPro (PCL_BRIDGE.klinis.enrich):
 *  - qa  { idPertanyaan: [jawaban awam, kunci 2/1/0, istilah klinis] }
 *  - ex  { idPemeriksaan: [temuan, kunci 2/1/0, jenisSuara?] }
 * Kunci: 2 = temuan/gejala positif penting, 1 = negatif pertinen, 0 = tidak menentukan.
 * Bila jembatan tidak ada (mis. uji mandiri), EMR lama (MED_HX/MED_PF) tetap dipakai.
 * =================================================================== */

/** Kelompok bagian tubuh di panggung PF → regio item PF. */
const PFX_GROUPS = {
  kepala: { t: 'Kepala & wajah', regs: ['kepala', 'mata', 'telinga', 'hidung', 'mulut'], side: 'l', slot: 0, pt: [9, 6], ptc: [9, 10] },
  leher: { t: 'Leher', regs: ['leher'], side: 'r', slot: 0, pt: [9, 12.5], ptc: [9, 16] },
  dada: { t: 'Dada', regs: ['dada', 'jantung', 'payudara'], side: 'l', slot: 1, pt: [8, 15.5], ptc: [8, 18.5] },
  perut: { t: 'Perut', regs: ['perut'], side: 'r', slot: 1, pt: [9.5, 18.5], ptc: [9.5, 20.5] },
  lengan: { t: 'Lengan & tangan', regs: ['lengan'], side: 'l', slot: 2, pt: [3.5, 18], ptc: [4, 20] },
  punggung: { t: 'Punggung', regs: ['punggung'], side: 'r', slot: 2, pt: [13, 16.5], ptc: [13, 19] },
  panggul: { t: 'Panggul & genital', regs: ['genital', 'obstetri'], side: 'l', slot: 3, pt: [9, 21], ptc: [9, 22.5] },
  tungkai: { t: 'Tungkai & kaki', regs: ['tungkai'], side: 'r', slot: 3, pt: [10.5, 25.5], ptc: [10.5, 26] },
};
const PFX_WHOLE = ['umum', 'kulit', 'saraf', 'jiwa', 'anak'];
const PFX_TECH_IC = { lihat: '👁️', raba: '✋', ketuk: '👆', dengar: '🩺', tes: '🧪', ukur: '📏' };
/** Regio PF → materi "Cara periksa" MedPro (modul PF lama). */
const PFX_LINK = { umum: 'umum', kepala: 'umum', mata: 'mata', telinga: 'tht', hidung: 'tht', mulut: 'tht', leher: 'endokrin', dada: 'respirasi', jantung: 'kardio', payudara: 'genital', perut: 'abdomen', punggung: 'abdomen', genital: 'genital', lengan: 'muskulo', tungkai: 'muskulo', kulit: 'kulit', saraf: 'neuro', jiwa: 'mental', obstetri: 'obstetri', anak: 'anak' };
const OLDCARTS = [['rps_onset', 'Onset'], ['rps_lokasi', 'Lokasi'], ['rps_karakter', 'Karakter'], ['rps_pola', 'Pola'], ['rps_penjalaran', 'Penjalaran'], ['rps_waktu', 'Waktu'], ['rps_pemberat', 'Pemberat'], ['rps_peringan', 'Peringan'], ['rps_skala', 'Skala']];

Object.assign(PixelClinicGame.prototype, {
  /** Data anamnesis & PF terstruktur untuk pasien ini (dibuat sekali, tidak disimpan). */
  kx(pt, c) {
    if (Object.prototype.hasOwnProperty.call(pt, '_kx')) return pt._kx;
    let v = null;
    try {
      const K = PCL_BRIDGE && PCL_BRIDGE.klinis;
      if (K && c && c.mp) v = K.enrich(c, { pid: pt.id, age: pt.age, sex: pt.sex, preg: !!(c.pt && c.pt.preg) });
    } catch (e) {
      console.error('[Pixel Clinic] anamnesis 4.0 gagal dibuat', e);
    }
    Object.defineProperty(pt, '_kx', { value: v, enumerable: false, writable: true, configurable: true });
    return v;
  },
  kxBank() {
    return PCL_BRIDGE && PCL_BRIDGE.klinis ? PCL_BRIDGE.klinis.bank : null;
  },
  /** Pertanyaan yang relevan untuk pasien ini (jenis kelamin, usia, kehamilan). */
  kxQuestions(pt, kx) {
    const B = this.kxBank();
    const preg = kx.ga > 0;
    return B.hx.filter((q) => {
      switch (q.only) {
        case 'P': return pt.sex === 'P' && pt.age >= 12;
        case 'L': return pt.sex === 'L';
        case 'child': return pt.age < 12;
        case 'adult': return pt.age >= 15;
        case 'infant': return pt.age < 2;
        case 'school': return pt.age >= 5 && pt.age <= 18;
        case 'preg': return preg;
      }
      return !!kx.qa[q.id];
    });
  },
  kxItems(pt, kx) {
    return this.kxBank().pf.filter((it) => !!kx.ex[it.id]);
  },
  kxCc(pt, c) {
    const kx = this.kx(pt, c);
    return kx && c.gen && kx.cc ? kx.cc : c.cc;
  },

  /* ====================== ANAMNESIS 4.0 ====================== */
  emrHx2(b, pt, c, rebuild, kx) {
    const E = pt.emr;
    const B = this.kxBank();
    const qs = this.kxQuestions(pt, kx);
    const byId = {};
    for (const q of qs) byId[q.id] = q;
    if (!E.hxOrder) E.hxOrder = [];
    for (const k of Object.keys(E.hx)) if (E.hx[k] && !E.hxOrder.includes(k)) E.hxOrder.push(k);
    const order = E.hxOrder;
    const who = c.dead ? 'Pengantar' : pt.age < 12 ? (pt.age < 2 ? 'Ibu bayi' : 'Ibu pasien') : pt.name;
    const chat = h('div', 'pcl-ex-chat pcl-scroll');
    const avatar = (text) => {
      const a = h('div', 'pcl-ex-bav');
      if (pt.age < 12 || c.dead) a.textContent = c.dead ? '🧑' : '👩';
      else {
        const cv = makeCanvas(CHAR_W, 15);
        cv.getContext('2d').drawImage(getHeadSprite({...pt.look,mood:/takut|khawatir|sakit sekali|cemas/i.test(text)?"angry":/terima kasih|membaik|sudah baik/i.test(text)?"happy":pt.look.mood}).canvas, 0, 0);
        cv.className = 'pcl-ex-bavc';
        a.appendChild(cv);
      }
      return a;
    };
    const ptMsg = (text, fresh, rel) => {
      const row = h('div', 'pcl-ex-msg pcl-from-pt');
      row.appendChild(avatar(text));
      const bub = h('div', 'pcl-ex-bub' + (fresh ? ' pcl-fresh' : '') + (rel ? ' pcl-rel' : ''));
      bub.appendChild(h('div', 'pcl-ex-who', who));
      if (fresh) {
        const dots = h('div', 'pcl-ex-dots');
        dots.append(h('i'), h('i'), h('i'));
        bub.appendChild(dots);
      }
      bub.appendChild(h('div', 'pcl-ex-btx', text));
      row.appendChild(bub);
      chat.appendChild(row);
    };
    const drMsg = (text) => {
      const row = h('div', 'pcl-ex-msg pcl-from-dr');
      const bub = h('div', 'pcl-ex-bub');
      bub.appendChild(h('div', 'pcl-ex-btx', text));
      row.appendChild(bub);
      row.appendChild(h('div', 'pcl-ex-bav pcl-ex-bav-dr', '🩺'));
      chat.appendChild(row);
    };
    chat.appendChild(h('div', 'pcl-ex-sys', (pt.age < 12 ? 'Pasien anak — tanya ibunya (alloanamnesis). ' : c.dead ? 'Pasien dibawa pengantar. ' : '') + 'Mulai dari pertanyaan terbuka, gali RPS (OLDCARTS), gejala penyerta, lalu riwayat & pandangan pasien.'));
    const cc = this.kxCc(pt, c);
    ptMsg((c.dead ? '' : pt.age < 12 ? 'Dok, anak saya… ' : 'Dok, ') + cc.charAt(0).toLowerCase() + cc.slice(1) + (/[.!?…]$/.test(cc) ? '' : '.'), false, true);
    const now = Date.now();
    for (const k of order) {
      if (!byId[k]) continue;
      drMsg(byId[k].q);
      const a = kx.qa[k];
      ptMsg(a ? a[0] : 'Tidak, Dok.', E._askK === k && now - (E._askAt || 0) < 1400, !!a && a[1] === 2);
    }

    /* --- pemilih pertanyaan --- */
    const pick = h('div', 'pcl-hx2 pcl-scroll');
    const keyN = (ids) => ids.filter((id) => kx.qa[id] && kx.qa[id][1] > 0);
    if (E.hint) {
      const left = keyN(qs.map((q) => q.id)).filter((id) => !E.hx[id]).length;
      pick.appendChild(h('div', 'pcl-hintnote', left ? '💡 ★ = pertanyaan kunci (' + left + ' belum ditanyakan).' : '💡 Semua pertanyaan kunci sudah ditanyakan.'));
    }
    const top = h('div', 'pcl-hx2-top');
    const search = h('input', 'pcl-hx2-search');
    search.type = 'search';
    search.placeholder = '🔎 Cari pertanyaan… (mis. demam, BAB, haid)';
    search.value = E._hxQ || '';
    top.appendChild(search);
    const nAsk = h('span', 'pcl-hx2-n', order.length + ' ditanyakan');
    top.appendChild(nAsk);
    pick.appendChild(top);
    const cats = B.hxCats.filter((ct) => qs.some((q) => q.cat === ct.id));
    if (!E._hxCat || !cats.some((x) => x.id === E._hxCat)) E._hxCat = order.length ? 'rps' : 'ku';
    const catRow = h('div', 'pcl-hx2-cats');
    const grpName = { rps: 'Keluhan sekarang', ros: 'Gejala per sistem', riw: 'Riwayat' };
    let lastGrp = '';
    for (const ct of cats) {
      if (ct.grp !== lastGrp) {
        catRow.appendChild(h('span', 'pcl-hx2-grp', grpName[ct.grp]));
        lastGrp = ct.grp;
      }
      const ids = qs.filter((q) => q.cat === ct.id).map((q) => q.id);
      const done = ids.filter((id) => E.hx[id]).length;
      const hot = E.hint && keyN(ids).some((id) => !E.hx[id]);
      const bt = h('button', 'pcl-hx2-cat' + (E._hxCat === ct.id ? ' pcl-on' : '') + (done === ids.length ? ' pcl-done' : '') + (hot ? ' pcl-hintk' : ''));
      bt.type = 'button';
      bt.append(h('span', 'pcl-hx2-cic', ct.ic), h('span', 'pcl-hx2-ct', ct.name), h('span', 'pcl-hx2-cn', done + '/' + ids.length));
      bt.addEventListener('click', () => {
        E._hxCat = ct.id;
        E._hxQ = '';
        this.audio.play('click');
        rebuild();
      });
      catRow.appendChild(bt);
    }
    pick.appendChild(catRow);
    const list = h('div', 'pcl-hx2-list');
    const ask = (k) => {
      if (E.hx[k]) return;
      E.hx[k] = true;
      if (!order.includes(k)) order.push(k);
      E._askK = k;
      E._askAt = Date.now();
      this.emrTime(pt, EMR_TIME.hx);
      this.audio.play('bubble');
      rebuild();
    };
    const renderList = () => {
      list.textContent = '';
      const term = (search.value || '').trim().toLowerCase();
      E._hxQ = search.value;
      let shown = term ? qs.filter((q) => (q.s + ' ' + q.q + ' ' + q.tag).toLowerCase().includes(term)) : qs.filter((q) => q.cat === E._hxCat);
      if (E._hxCat === 'rps' && !term) {
        const meter = h('div', 'pcl-hx2-old');
        meter.appendChild(h('span', 'pcl-hx2-oldt', 'OLDCARTS'));
        for (const [id, lb] of OLDCARTS) if (byId[id]) meter.appendChild(h('span', 'pcl-hx2-oldd' + (E.hx[id] ? ' pcl-on' : ''), lb));
        list.appendChild(meter);
      }
      if (!shown.length) list.appendChild(h('div', 'pcl-ex-empty', 'Tidak ada pertanyaan yang cocok.'));
      const row = h('div', 'pcl-ex-qrow');
      for (const q of shown) {
        const asked = !!E.hx[q.id];
        const a = kx.qa[q.id];
        const isKey = E.hint && a && a[1] > 0 && !asked;
        const bt = h('button', 'pcl-ex-q' + (asked ? ' pcl-asked' : '') + (isKey ? ' pcl-hintk' : ''));
        bt.type = 'button';
        bt.title = q.q;
        bt.append(h('span', 'pcl-ex-qe', q.ic), h('span', 'pcl-ex-qt', (isKey ? '★ ' : '') + q.s));
        if (asked) bt.appendChild(h('span', 'pcl-ex-qok', '✓'));
        bt.addEventListener('click', () => ask(q.id));
        row.appendChild(bt);
      }
      list.appendChild(row);
    };
    search.addEventListener('input', renderList);
    renderList();
    pick.appendChild(list);
    b.append(chat, pick);
    E._post = () => {
      chat.scrollTop = chat.scrollHeight;
      // kelompok yang sedang dibuka selalu terlihat, baik sebagai pita (ponsel) maupun kolom (layar lebar)
      const on = catRow.querySelector('.pcl-on');
      if (on) {
        const a = on.getBoundingClientRect(), r = catRow.getBoundingClientRect();
        catRow.scrollLeft += a.left - r.left - (r.width - a.width) / 2;
        catRow.scrollTop += a.top - r.top - (r.height - a.height) / 2;
      }
      if (E._hxQ) search.focus();
    };
  },

  /* ====================== PEMERIKSAAN FISIK 4.0 ====================== */
  emrPf2(b, pt, c, rebuild, kx) {
    const E = pt.emr;
    const B = this.kxBank();
    const items = this.kxItems(pt, kx);
    const byId = {};
    for (const it of items) byId[it.id] = it;
    if (!E.pfOrder) E.pfOrder = [];
    for (const k of Object.keys(E.pf)) if (E.pf[k] && !E.pfOrder.includes(k)) E.pfOrder.push(k);
    const order = E.pfOrder.filter((k) => byId[k]);
    const regName = {};
    for (const r of B.pfRegs) regName[r.id] = r;
    const isKey = (id) => E.hint && kx.ex[id] && kx.ex[id][1] > 0 && !E.pf[id];
    const examine = (id) => {
      const it = byId[id];
      if (!it) return;
      if (it.consent && !E.consent) {
        E.consent = true;
        pc6.enc(pt).notes[2] = 1;
        this.toast('🤝 Persetujuan pasien diminta & pendamping (chaperone) hadir.', 'good');
      }
      if (!E.pf[id]) {
        E.pf[id] = true;
        if (!E.pfOrder.includes(id)) E.pfOrder.push(id);
        E._pfAnim = { k: id, at: Date.now(), g: this.pfxGroupOf(it) };
        this.emrTime(pt, it.min || EMR_TIME.pf);
        this.audio.play(it.snd ? 'click' : 'diag');
        const s = kx.ex[id][2];
        if (it.snd && s && this.audio.ausc) setTimeout(() => this.audio.ausc(s, { hr: c.ttv[1], rr: c.ttv[2] }), 120);
      } else E._pfFocus = id;
      rebuild();
    };
    const grid = h('div', 'pcl-ex-pfgrid pcl-pf2');
    /* --- panggung tubuh --- */
    const stageWrap = h('div', 'pcl-ex-stagewrap');
    const stage = h('div', 'pcl-ex-stage pcl-pf2-stage');
    const K = 7;
    const FX = 97;
    const FY = 34;
    const fig = makeCanvas(CHAR_W, CHAR_H);
    fig.getContext('2d').drawImage(getCharSprite(pt.look, 'down', 0, '').canvas, 0, 0);
    fig.className = 'pcl-ex-fig';
    stage.appendChild(h('div', 'pcl-ex-floor'));
    stage.appendChild(fig);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'pcl-ex-lines');
    svg.setAttribute('viewBox', '0 0 320 300');
    stage.appendChild(svg);
    const SLOT_Y = [40, 104, 168, 232];
    const fresh = E._pfAnim && Date.now() - E._pfAnim.at < 1200 ? E._pfAnim : null;
    for (const g of Object.keys(PFX_GROUPS)) {
      const G = PFX_GROUPS[g];
      const list = items.filter((it) => G.regs.includes(it.reg));
      if (!list.length) continue;
      const P = pt.age < 12 ? G.ptc : G.pt;
      const bx = FX + P[0] * K;
      const by = FY + P[1] * K;
      const py = SLOT_Y[G.slot];
      const doneN = list.filter((it) => E.pf[it.id]).length;
      const all = doneN === list.length;
      const hot = list.some((it) => isKey(it.id));
      const sel = E._pfRegion === g;
      const ln = document.createElementNS(NS, 'path');
      const x0 = G.side === 'l' ? 96 : 224;
      ln.setAttribute('d', 'M' + x0 + ' ' + (py + 14) + ' C ' + (x0 + (G.side === 'l' ? 24 : -24)) + ' ' + (py + 14) + ', ' + (bx + (G.side === 'l' ? -24 : 24)) + ' ' + by + ', ' + bx + ' ' + by);
      ln.setAttribute('class', 'pcl-ex-line' + (all ? ' pcl-done' : '') + (hot ? ' pcl-hot' : '') + (sel ? ' pcl-sel' : ''));
      svg.appendChild(ln);
      const dot = h('div', 'pcl-ex-dot' + (all ? ' pcl-done' : '') + (hot ? ' pcl-hot' : '') + (sel ? ' pcl-sel' : ''));
      dot.style.left = bx + 'px';
      dot.style.top = by + 'px';
      stage.appendChild(dot);
      const pin = h('button', 'pcl-ex-pin pcl-ex-pin-' + G.side + (all ? ' pcl-done' : '') + (hot ? ' pcl-hintk' : '') + (sel ? ' pcl-sel' : ''));
      pin.type = 'button';
      pin.style.top = py + 'px';
      pin.append(h('span', 'pcl-ex-pint', (hot ? '★ ' : '') + G.t), h('span', 'pcl-ex-pinc', all ? '✓ selesai' : doneN + '/' + list.length));
      pin.addEventListener('click', () => {
        E._pfRegion = sel ? null : g;
        this.audio.play('click');
        rebuild();
      });
      stage.appendChild(pin);
      if (fresh && fresh.g === g) {
        const ring = h('div', 'pcl-ex-ring');
        ring.style.left = bx + 'px';
        ring.style.top = by + 'px';
        stage.appendChild(ring);
        const tool = h('div', 'pcl-ex-tool', byId[fresh.k] ? byId[fresh.k].tool : '🩺');
        tool.style.left = bx + 'px';
        tool.style.top = by + 'px';
        stage.appendChild(tool);
      }
    }
    stageWrap.appendChild(stage);
    const sounds65=items.filter(it=>it.snd&&kx.ex[it.id]?.[2]);
    if(sounds65.length&&!c.dead){
      const menu=h('details','scope65');
      menu.open=!!E.scope65;
      menu.ontoggle=()=>E.scope65=menu.open;
      menu.append(h('summary',null,'Stetoskop · pilih area'));
      const torso=h('div','torso65');
      const fig65=makeCanvas(CHAR_W,CHAR_H);
      fig65.getContext('2d').drawImage(getCharSprite(pt.look,'down',0,'').canvas,0,0);
      torso.append(fig65);
      sounds65.forEach((it,n)=>{
        const side=/jantung|djj/i.test(it.id),lung=/paru|dada/i.test(it.id);
        const btn=h('button','spot65',it.name);btn.type='button';
        btn.style.top=(lung?39:side?52:70)+'%';btn.style[side?'right':'left']='1%';
        btn.classList.toggle('side65',side);btn.classList.toggle('done65',!!E.pf[it.id]);
        btn.onclick=()=>{
          this.audio.unlock();E.scope65=true;
          if(!E.pf[it.id])examine(it.id);
          else this.audio.ausc(kx.ex[it.id][2],{hr:c.ttv[1],rr:c.ttv[2]});
          if(this.audio.muted)this.toast('Suara game sedang dimatikan.')
        };
        torso.append(btn);
      });
      menu.append(torso,h('small',null,'Suara simulasi per area. Ketuk kembali untuk memutar ulang.'));
      stageWrap.append(menu)
    }
    /* seluruh tubuh */
    const whole = h('div', 'pcl-ex-whole');
    whole.appendChild(h('div', 'pcl-ex-qg', 'Seluruh tubuh'));
    const wrow = h('div', 'pcl-ex-qrow');
    for (const r of PFX_WHOLE) {
      const list = items.filter((it) => it.reg === r);
      if (!list.length) continue;
      const R = regName[r];
      const doneN = list.filter((it) => E.pf[it.id]).length;
      const hot = list.some((it) => isKey(it.id));
      const q = h('button', 'pcl-ex-q' + (E._pfRegion === 'w:' + r ? ' pcl-on' : '') + (doneN === list.length ? ' pcl-asked' : '') + (hot ? ' pcl-hintk' : ''));
      q.type = 'button';
      q.append(h('span', 'pcl-ex-qe', R.ic), h('span', 'pcl-ex-qt', (hot ? '★ ' : '') + R.name), h('span', 'pcl-ex-qn', doneN + '/' + list.length));
      q.addEventListener('click', () => {
        E._pfRegion = E._pfRegion === 'w:' + r ? null : 'w:' + r;
        this.audio.play('click');
        rebuild();
      });
      wrow.appendChild(q);
    }
    whole.appendChild(wrow);
    stageWrap.appendChild(whole);
    grid.appendChild(stageWrap);

    /* --- kolom kanan: daftar pemeriksaan regio terpilih + hasil --- */
    const right = h('div', 'pcl-pf2-right');
    const regs = !E._pfRegion ? null : E._pfRegion.startsWith('w:') ? [E._pfRegion.slice(2)] : PFX_GROUPS[E._pfRegion] ? PFX_GROUPS[E._pfRegion].regs : null;
    if (regs) {
      const box = h('div', 'pcl-pf2-pick');
      const head = h('div', 'pcl-pf2-pickh');
      head.appendChild(h('span', null, E._pfRegion.startsWith('w:') ? regName[regs[0]].name : PFX_GROUPS[E._pfRegion].t));
      const x = h('button', 'pcl-ex-notes-x', '✕');
      x.type = 'button';
      x.title = 'Tutup';
      x.addEventListener('click', () => {
        E._pfRegion = null;
        rebuild();
      });
      head.appendChild(x);
      box.appendChild(head);
      const tools=[...new Set(items.filter(i=>regs.includes(i.reg)).map(i=>i.tool).filter(Boolean))];
      if(tools.length>1){
        const sel=h('select');sel.setAttribute('aria-label','Filter alat pemeriksaan');
        for(const name of ['',...tools]){const opt=h('option',null,name||'Semua alat');opt.value=name;sel.appendChild(opt)}
        sel.onchange=()=>{for(const button of box.querySelectorAll('.pcl-pf2-item'))button.style.display=!sel.value||button.dataset.tool===sel.value?'':'none'};
        box.appendChild(sel);
      }
      for (const r of regs) {
        const list = items.filter((it) => it.reg === r);
        if (!list.length) continue;
        if (regs.length > 1) box.appendChild(h('div', 'pcl-ex-qg', regName[r].ic + ' ' + regName[r].name));
        for (const it of list) {
          const done = !!E.pf[it.id];
          const kk = isKey(it.id);
          const bt = h('button', 'pcl-pf2-item' + (done ? ' pcl-done' : '') + (kk ? ' pcl-hintk' : ''));
          bt.type = 'button';
          bt.dataset.tool=it.tool||'';
          const tx = h('span', 'pcl-pf2-itx');
          tx.append(h('span', 'pcl-pf2-in', (kk ? '★ ' : '') + it.name), h('span', 'pcl-pf2-ia', (PFX_TECH_IC[it.tech] || '') + ' ' + B.tech[it.tech] + (it.consent ? ' · perlu persetujuan' : '') + (done ? ' · ✓ sudah' : ' · ' + (it.min || 1) + ' mnt')));
          bt.append(h('span', 'pcl-pf2-it', it.tool), tx);
          bt.addEventListener('click', () => examine(it.id));
          box.appendChild(bt);
        }
      }
      right.appendChild(box);
    }
    const res = h('div', 'pcl-ex-findings');
    if(order.length&&!c.dead){
      const a=h('div','pc62-procedure');
      res.appendChild(a);
      const it=byId[E._pfFocus]||byId[order[order.length-1]];
      pc6.stage61(this,a,'exam62',pt,it);
      a.appendChild(h('span',null,it.name));
    }
    res.appendChild(h('div', 'pcl-ex-sub', 'Hasil pemeriksaan' + (order.length ? ' (' + order.length + ')' : '')));
    if (E.hint) res.appendChild(h('div', 'pcl-hintnote', '💡 ★ = pemeriksaan kunci untuk kasus ini.'));
    if (!order.length) res.appendChild(h('div', 'pcl-ex-empty', 'Pilih bagian tubuh atau "Seluruh tubuh", lalu pilih pemeriksaannya. Mulai dari keadaan umum, lalu fokus pada keluhan utama.'));
    let focusEl = null;
    for (const id of order.slice().reverse()) {
      const it = byId[id];
      const f = kx.ex[id];
      const card = h('div', 'pcl-ex-fcard' + (fresh && fresh.k === id ? ' pcl-new' : '') + (f[1] === 2 ? ' pcl-pos' : ''));
      const t = h('div', 'pcl-ex-fh');
      t.append(h('span', 'pcl-ex-fe', it.tool), h('span', 'pcl-ex-fn', it.name), h('span', 'pcl-pf2-tech', B.tech[it.tech]));
      if (it.snd && f[2] && this.audio.ausc) {
        const pl = h('button', 'pcl-ex-link', '▶ Dengar');
        pl.type = 'button';
        pl.title = 'Putar ulang suara auskultasi';
        pl.addEventListener('click', () => this.audio.ausc(f[2], { hr: c.ttv[1], rr: c.ttv[2] }));
        t.appendChild(pl);
      }
      if (mpHas('pf') && PFX_LINK[it.reg]) {
        const l = h('button', 'pcl-ex-link', 'Cara periksa ↗');
        l.type = 'button';
        l.title = 'Buka materi pemeriksaan fisik di MedPro';
        l.addEventListener('click', () => mpOpenPf(PFX_LINK[it.reg]));
        t.appendChild(l);
      }
      card.appendChild(t);
      card.appendChild(h('div', 'pcl-ex-ft', f[0]));
      if (E._pfFocus === id) focusEl = card;
      res.appendChild(card);
    }
    right.appendChild(res);
    grid.appendChild(right);
    b.appendChild(grid);
    if (focusEl) {
      E._pfFocus = null;
      focusEl.classList.add('pcl-flash');
      E._post = () => focusEl.scrollIntoView({ block: 'nearest' });
    }
  },
  pfxGroupOf(it) {
    for (const g of Object.keys(PFX_GROUPS)) if (PFX_GROUPS[g].regs.includes(it.reg)) return g;
    return 'w:' + it.reg;
  },

  /* ====================== PENILAIAN & CATATAN ====================== */
  /** Nilai anamnesis & PF 4.0: kunci positif bobot 1, negatif pertinen 0,6; cakupan 85% = penuh. */
  kxScore(pt, c, kx) {
    const E = pt.emr;
    const B = this.kxBank();
    const qById = {};
    for (const q of B.hx) qById[q.id] = q;
    const iById = {};
    for (const it of B.pf) iById[it.id] = it;
    const avail = new Set(this.kxQuestions(pt, kx).map((q) => q.id));
    const hk = Object.keys(kx.qa).filter((k) => avail.has(k) && kx.qa[k][1] > 0 && k !== kx.prim);
    if (avail.has('obat_alergi') && !hk.includes('obat_alergi') && !c.dead) hk.push('obat_alergi');
    const wH = (k) => (kx.qa[k] && kx.qa[k][1] === 2 ? 1 : 0.6);
    const totH = hk.reduce((s, k) => s + wH(k), 0);
    const gotH = hk.filter((k) => E.hx[k]).reduce((s, k) => s + wH(k), 0);
    let fH = totH ? Math.min(1, gotH / totH / 0.85) : 1;
    const asked = Object.keys(E.hx).filter((k) => E.hx[k] && avail.has(k)).length;
    const shotgun = asked > Math.max(28, hk.length * 3);
    if (shotgun) fH -= 0.1;
    const missPos = hk.filter((k) => !E.hx[k] && kx.qa[k][1] === 2);
    const missNeg = hk.filter((k) => !E.hx[k] && kx.qa[k][1] !== 2);
    const nm = (k) => (qById[k] ? qById[k].s : k);
    const hxLines = [
      Math.round(gotH * 10) / 10 + '/' + Math.round(totH * 10) / 10 + ' poin anamnesis kunci tergali (' + asked + ' pertanyaan).',
      missPos.length ? 'Gejala/riwayat penting belum digali: ' + missPos.map(nm).join(', ') + '.' : '',
      missNeg.length ? 'Belum menyingkirkan (negatif pertinen/keamanan): ' + missNeg.map(nm).join(', ') + '.' : '',
      shotgun ? 'Terlalu banyak pertanyaan tidak terarah — fokus pada keluhan & diagnosis banding.' : '',
    ];
    const pk = Object.keys(kx.ex).filter((k) => kx.ex[k][1] > 0);
    const wP = (k) => (kx.ex[k][1] === 2 ? 1 : 0.6);
    const totP = pk.reduce((s, k) => s + wP(k), 0);
    const gotP = pk.filter((k) => E.pf[k]).reduce((s, k) => s + wP(k), 0);
    const fP = totP ? Math.min(1, gotP / totP / 0.85) : 1;
    const missP = pk.filter((k) => !E.pf[k]);
    const pfLines = [
      Math.round(gotP * 10) / 10 + '/' + Math.round(totP * 10) / 10 + ' poin pemeriksaan kunci dilakukan (' + Object.keys(E.pf).filter((k) => E.pf[k]).length + ' pemeriksaan).',
      missP.filter((k) => kx.ex[k][1] === 2).length ? 'Temuan penting terlewat: ' + missP.filter((k) => kx.ex[k][1] === 2).map((k) => (iById[k] ? iById[k].name : k)).join(', ') + '.' : '',
      missP.filter((k) => kx.ex[k][1] !== 2).length ? 'Pemeriksaan pembeda belum dilakukan: ' + missP.filter((k) => kx.ex[k][1] !== 2).map((k) => (iById[k] ? iById[k].name : k)).join(', ') + '.' : '',
    ];
    return { hx: { frac: fH, lines: hxLines }, pf: { frac: fP, lines: pfLines } };
  },
  /** Baris S (Subjektif) catatan klinis dari istilah klinis tiap jawaban. */
  kxNotesS(pt, c, kx, line, S) {
    const E = pt.emr;
    const B = this.kxBank();
    const qById = {};
    for (const q of B.hx) qById[q.id] = q;
    const asked = (E.hxOrder || []).concat(Object.keys(E.hx).filter((k) => !(E.hxOrder || []).includes(k))).filter((k) => E.hx[k] && kx.qa[k]);
    line(S, 'Keluhan utama', this.kxCc(pt, c), true);
    if (!asked.length) {
      line(S, '', 'Belum ada anamnesis.', false, 'pcl-ex-nl-empty');
      return;
    }
    const tag = (k) => kx.qa[k][2];
    const grp = (fn) => asked.filter((k) => qById[k] && fn(qById[k]));
    const rps = grp((q) => q.cat === 'rps' || (q.cat === 'ku' && q.id !== 'ku_cerita'));
    const ros = grp((q) => !['rps', 'ku', 'rpd', 'obat', 'rpk', 'sosial', 'haid', 'anak', 'ice'].includes(q.cat));
    const pos = ros.filter((k) => kx.qa[k][1] === 2 || /\(\+\)/.test(tag(k)));
    const neg = ros.filter((k) => !pos.includes(k));
    // kasus kurasi: label RPS generik ("karakter (+)") diganti ringkasan jawaban pasien
    const short = (k) => {
      const t = tag(k);
      if (!/ \((?:\+|−|-)\)$/.test(t)) return t;
      let a = kx.qa[k][0].replace(/^(?:Iya|Ya|Begini|Tidak|Belum),?\s*(?:Dok,?\s*)?/i, '').replace(/^Dok,?\s*/i, '');
      a = a.split(/(?<=[.!?])\s/)[0].replace(/[.!?]$/, '');
      if (a.length > 70) a = a.slice(0, 68).replace(/\s+\S*$/, '') + '…';
      return a.charAt(0).toLowerCase() + a.slice(1);
    };
    if (rps.length) line(S, 'RPS', rps.map(short).join('; '), rps.some((k) => kx.qa[k][1] === 2));
    if (pos.length) line(S, 'Gejala (+)', pos.map((k) => tag(k).replace(/ \(\+\)$/, '')).join(', '), true);
    if (neg.length) line(S, 'Disangkal', neg.map((k) => tag(k).replace(/ \((?:−|-)\)$/, '')).join(', '), false);
    const riw = grp((q) => ['rpd', 'obat', 'rpk', 'sosial', 'haid', 'anak'].includes(q.cat));
    if (riw.length) line(S, 'Riwayat', riw.map(tag).join('; '), riw.some((k) => kx.qa[k][1] === 2));
    const ice = grp((q) => q.cat === 'ice');
    if (ice.length) line(S, 'ICE', ice.map((k) => kx.qa[k][0]).join(' '), false);
  },
  kxNotesO(pt, c, kx, line, O) {
    const E = pt.emr;
    const B = this.kxBank();
    const iById = {};
    for (const it of B.pf) iById[it.id] = it;
    for (const k of (E.pfOrder || []).concat(Object.keys(E.pf).filter((x) => !(E.pfOrder || []).includes(x))).filter((x) => E.pf[x] && kx.ex[x])) line(O, iById[k] ? iById[k].name : k, kx.ex[k][0], kx.ex[k][1] === 2);
  },
  /** Kotak "kunci jawaban" di pembahasan: anamnesis & PF penting dengan jawabannya. */
  kxKeyBox(b, pt, c) {
    const kx = this.kx(pt, c);
    if (!kx) return;
    const B = this.kxBank();
    const E = pt.emr;
    const d = h('details', 'pcl-db-det pcl-kx-key');
    const sm = h('summary');
    sm.append(h('span', null, '🗝️ Kunci anamnesis & pemeriksaan fisik'), h('span', 'pcl-db-pts', 'belajar'));
    d.appendChild(sm);
    const bd = h('div', 'pcl-db-det-b');
    const avail = new Set(this.kxQuestions(pt, kx).map((q) => q.id));
    const qs = B.hx.filter((q) => avail.has(q.id) && kx.qa[q.id] && kx.qa[q.id][1] > 0);
    if (qs.length) bd.appendChild(h('div', 'pcl-strong', 'Anamnesis'));
    for (const q of qs) {
      const a = kx.qa[q.id];
      const row = h('div', 'pcl-kx-row' + (E.hx[q.id] ? ' pcl-ok' : ''));
      row.append(h('span', 'pcl-kx-mark', E.hx[q.id] ? '✓' : '○'), h('span', 'pcl-kx-q', q.s), h('span', 'pcl-kx-a', a[2] + ' — "' + a[0] + '"'));
      bd.appendChild(row);
    }
    const its = B.pf.filter((it) => kx.ex[it.id] && kx.ex[it.id][1] > 0);
    if (its.length) bd.appendChild(h('div', 'pcl-strong', 'Pemeriksaan fisik'));
    for (const it of its) {
      const f = kx.ex[it.id];
      const row = h('div', 'pcl-kx-row' + (E.pf[it.id] ? ' pcl-ok' : ''));
      row.append(h('span', 'pcl-kx-mark', E.pf[it.id] ? '✓' : '○'), h('span', 'pcl-kx-q', it.name), h('span', 'pcl-kx-a', f[0]));
      bd.appendChild(row);
    }
    if (c.gen && kx.cc && kx.cc !== c.cc) bd.appendChild(h('div', 'pcl-muted pcl-small', 'Keluhan utama dalam istilah medis: ' + c.cc));
    d.appendChild(bd);
    b.appendChild(d);
  },
});
