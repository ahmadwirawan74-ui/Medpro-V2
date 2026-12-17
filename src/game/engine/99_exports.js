
/* ===================================================================
 * 99 — EKSPOR MODUL (dipakai src/game/view.ts & bridge.ts)
 * =================================================================== */
/** ID penyakit MedPro yang sudah punya kasus kurasi (tidak dibuatkan kasus otomatis). */
function pclCuratedMp() {
  return PCL_CASES.filter((c) => !c.gen).map((c) => c.mp);
}
/**
 * Ringkasan progres dari data simpanan (untuk beranda, menu samping & halaman bagian di MedPro).
 * Tidak butuh jembatan terpasang: id kasus otomatis = "mp:<id penyakit>", kasus kurasi dipetakan ke id penyakitnya.
 */
function pclSummary(save) {
  const st = migrateState(save);
  const cur = {};
  for (const c of PCL_CASES) if (!c.gen) cur[c.id] = c.mp;
  const mpOf = (id) => (String(id).startsWith('mp:') ? String(id).slice(3) : cur[id] || '');
  const seen = Object.keys(st.seen || {}).map((id) => ({ id, mp: mpOf(id), score: st.seen[id] })).filter((x) => x.mp);
  return {
    level: st.level, day: st.day, coins: st.coins, rep: st.rep, tier: FAC_TIERS[st.fac.tier].name,
    cases: st.stats.cases, gradeA: st.stats.gradeA, dxOk: st.stats.dxOk,
    curated: PCL_CASES.filter((c) => !c.gen).length, curatedMp: Object.values(cur),
    seen,
    recent: (st.log || []).slice(0, 8).map((l) => ({ id: l.c, mp: mpOf(l.c), g: l.g, s: l.s, d: l.d })),
  };
}
/** ID kasus untuk penyakit MedPro (kasus kurasi diutamakan), atau null bila tidak ada. */
function pclCaseIdFor(mp) {
  const c = PCL_CASES.find((x) => x.mp === mp && !x.gen) || PCL_CASE_BY_ID['mp:' + mp];
  return c ? c.id : null;
}
/** Akses internal untuk pengujian otomatis (tidak dipakai UI). */
PixelClinicGame.prototype.dbg = function () {
  return { PCL_CASES, PCL_CASE_BY_ID, MED_TESTS, MED_DRUGS, MED_PROCS, MED_DISPO, MED_TRIASE, MED_PF, MED_HX, MED_SPES, EMR_TIME, HOSPITAL_SCENES, ROOM_INFO, SCENE_DEFS, PATIENT_WALK, FAC_TIERS, maxEnergy, caseLevel, caseSys, specialistFor, getCharSprite, getItemSprite, ITEMS, HAIR_STYLES, OUTFITS, ACCESSORIES, SPRITE_CACHE, makeCanvas, drawBalloon, iconSprite, ICONS };
};
/** 5.13: koin dari belajar flashcard di MedPro (dipanggil MedPro berkala saat game terbuka). */
PixelClinicGame.prototype.studyReward = function (n) {
  if (!n || !this.st) return;
  const c = Math.max(1, Math.min(200, Math.round(n)));
  this.addCoins(c);
  try { this.toast('🪙 +' + c + ' koin dari belajar flashcard di MedPro'); } catch (e) { /* */ }
};
export { PixelClinicGame, pclInstall, pclCuratedMp, pclSummary, pclCaseIdFor, PCL_VERSION };
