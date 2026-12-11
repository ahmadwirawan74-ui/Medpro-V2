/* ===================================================================
 * 06p — JEMBATAN MEDPRO: memasang data MedPro (obat, modul PF, kasus
 *       SKDI otomatis) ke tabel game, aturan tujuan rujukan, dan tautan
 *       "Buka di MedPro" (penyakit, obat, PF, prosedur, halaman).
 * =================================================================== */

/**
 * Pasang jembatan MedPro. Dipanggil sekali sebelum game dibuat (src/game/view.ts).
 * bridge = { cats, drugs, pfNames, cases, diseaseMeta(id), nav: {...}, onCaseDone(info) }
 */
function pclInstall(bridge) {
  if (!bridge) return;
  PCL_BRIDGE = bridge;
  if (pclInstall.done) return;
  pclInstall.done = true;
  if (bridge.cats && Object.keys(bridge.cats).length) {
    for (const k of Object.keys(MED_CATS)) delete MED_CATS[k];
    Object.assign(MED_CATS, bridge.cats);
  }
  if (bridge.drugs && Object.keys(bridge.drugs).length) {
    const kdt = MED_DRUGS.kdt;
    for (const k of Object.keys(MED_DRUGS)) delete MED_DRUGS[k];
    Object.assign(MED_DRUGS, bridge.drugs);
    if (!MED_DRUGS.kdt && kdt) MED_DRUGS.kdt = [kdt[0], kdt[1], MED_CATS.antiinfeksi ? 'antiinfeksi' : Object.keys(MED_CATS)[0]];
  }
  if (bridge.pfNames) for (const k in bridge.pfNames) if (MED_PF[k] && bridge.pfNames[k]) MED_PF[k].name = bridge.pfNames[k];
  for (const c of PCL_CASES) {
    const m = bridge.diseaseMeta ? bridge.diseaseMeta(c.mp) : null;
    if (!m) continue;
    if (!c.sys) c.sys = m.sys;
    if (!c.lv) c.lv = m.lv || c.skdi;
    if (!c.skd) c.skd = m.skd || '';
  }
  if (Array.isArray(bridge.cases)) {
    for (const c of bridge.cases) {
      if (!c || PCL_CASE_BY_ID[c.id]) continue;
      PCL_CASES.push(c);
      PCL_CASE_BY_ID[c.id] = c;
    }
  }
}

/** Tingkat SKDI kasus: '4A' | '3A' | '3B'. */
function caseLevel(c) {
  const l = String(c.lv || c.skdi || '').toUpperCase();
  return l.startsWith('4') ? '4A' : l.startsWith('3A') ? '3A' : l.startsWith('3B') ? '3B' : l || '4A';
}

/** Sistem organ kasus (kasus kurasi tanpa jembatan ditebak dari nama). */
function caseSys(c) {
  if (c.sys) return c.sys;
  const n = (c.mp + ' ' + c.name).toLowerCase();
  if (/stroke|kejang|migren|tth|bppv|vertigo|bells/.test(n)) return 'saraf';
  if (/faring|influenza|pneumonia|asma|tbparu|tb /.test(n)) return 'respirasi';
  if (/dispepsia|diare|tifoid|apendis/.test(n)) return 'gi';
  if (/isk|kolik|renal/.test(n)) return 'ginjal';
  if (/ska|hipertensi/.test(n)) return 'kardio';
  if (/dm|kad|hipoglikemia/.test(n)) return 'endokrin';
  if (/skabies|tinea|urtikaria|varisela|zoster|vulnus/.test(n)) return 'kulit';
  if (/konjungtiv|oma|epistaksis/.test(n)) return 'indra';
  if (/gout|fraktur/.test(n)) return 'muskulo';
  return 'hemato';
}

/**
 * Tujuan rujukan yang tepat: { main, ok: Set }.
 * child = pasien anak (< 12 tahun) → kasus nonbedah ke Sp.A.
 */
function specialistFor(c, child) {
  const n = ((c.mp || '') + ' ' + (c.name || '')).toLowerCase();
  const sys = caseSys(c);
  const R = (main, ...alt) => ({ main, ok: new Set([main, ...alt]) });
  if (c.spes) return R(c.spes);
  if (sys === 'forensik') return R('Sp.FM');
  if (sys === 'psikiatri') return R('Sp.KJ');
  if (/karies|infeksi-gusi|gingiv|ludwig|pulpitis/.test(n)) return R('drg/Sp.BM', 'Sp.THT-BKL');
  if (/hematoma-epidural|hematoma-subdural|fraktur-basis|transeksi|kompresi-medula|trauma-medula|perdarahan-intraserebral/.test(n)) return R('Sp.BS', 'Sp.N');
  if (/fraktur(?!-basis|-wajah|-nasal|-kosta)|dislokasi(?!-lensa)|ruptur-achilles|cedera-ligamen|osteomielitis|spondilitis|sprain|tenosinovitis|artritis-septik/.test(n)) return R('Sp.OT', 'Sp.B');
  if (sys === 'ginjal') {
    if (/isk|pielonefritis|gna|gn-kronik|\baki\b|ckd|nefrotik/.test(n)) return child ? R('Sp.A') : R('Sp.PD');
    if (/gonore|chancroid|uretritis/.test(n)) return R('Sp.DVE');
    return R('Sp.U', 'Sp.B');
  }
  if (sys === 'reproduksi') {
    if (/disfungsi-ereksi|ejakulasi/.test(n)) return R('Sp.U');
    if (/herpes-genital|kondiloma|sifilis/.test(n)) return R('Sp.DVE', 'Sp.OG');
    return R('Sp.OG');
  }
  if (sys === 'indra') {
    if (/telinga|otitis|\boma\b|\bome\b|omsk|mastoid|miringitis|serumen|perforasi-mt|barotrauma|presbiakusis|hidung|rinitis|rinosinusitis|epistaksis|septum|nasal|tinitus|tortikolis|\bvcd\b|labirin|faring|tonsil|laring|meniere/.test(n)) return R('Sp.THT-BKL');
    return R('Sp.M');
  }
  if (sys === 'kulit') {
    if (/luka-bakar|vulnus|luka-listrik|trauma-dingin|luka-tembak/.test(n)) return R('Sp.B');
    return R('Sp.DVE');
  }
  if (sys === 'gi') {
    if (/apendis|hernia|peritonit|perforasi|ileus-obstruksi|abses-apendiks|kolesist|intususep|hemoroid|fisura|prolaps-rektum|perianal|esofagitis-korosif|abses-hati/.test(n)) return R('Sp.B');
    return child ? R('Sp.A') : R('Sp.PD');
  }
  if (sys === 'kardio') {
    if (/trombosis-arteri|iskemia-tungkai|trauma-vaskular|varises|\btvd\b|limfedema|insufisiensi-vena|\bpad\b|tromboflebitis|limfangitis/.test(n)) return R('Sp.B', 'Sp.JP');
    return child ? R('Sp.A', 'Sp.JP') : R('Sp.JP', 'Sp.PD');
  }
  if (sys === 'respirasi') {
    if (/hematotoraks|flail|fraktur-kosta|pneumotoraks|empiema|kontusio/.test(n)) return R('Sp.B', 'Sp.P');
    if (child) return R('Sp.A');
    if (/faring|tonsil|laring|abses-peritonsil|difteri|benda-asing/.test(n)) return R('Sp.THT-BKL', 'Sp.P');
    return R('Sp.P', 'Sp.PD');
  }
  if (sys === 'saraf') return child ? R('Sp.A', 'Sp.N') : R('Sp.N');
  if (sys === 'muskulo') {
    if (/gout|artritis|osteoporosis|fibromialgia|\bles\b/.test(n)) return R('Sp.PD', 'Sp.OT');
    return R('Sp.OT');
  }
  return child ? R('Sp.A') : R('Sp.PD');
}

/** Tautan MedPro tersedia? */
function mpHas(kind) {
  return !!(PCL_BRIDGE && PCL_BRIDGE.nav && typeof PCL_BRIDGE.nav[kind] === 'function');
}
/** Buka materi di MedPro (tab MedPro dibuka/didepankan; game tetap di tab sendiri). */
function mpOpen(kind, id) {
  try {
    if (mpHas(kind)) PCL_BRIDGE.nav[kind](id);
  } catch (e) {
    console.error('[Pixel Clinic] gagal membuka MedPro', e);
  }
}
/** Tautan prosedur "p:id" / "g:halaman" → buka. */
function mpOpenProcLink(link) {
  if (!link) return;
  const [k, id] = link.split(':');
  if (k === 'p') mpOpen('proc', id);
  else if (k === 'g') mpOpen('page', id);
}
/** Tautan modul PF game → materi PF MedPro. */
function mpOpenPf(mod) {
  const L = MED_PF_LINK[mod];
  if (!L) return;
  if (L[0] === 'pf') mpOpen('pf', L[1]);
  else mpOpen('pfGroup', L[1]);
}
