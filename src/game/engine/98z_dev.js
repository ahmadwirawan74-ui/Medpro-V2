/* 98z — akses internal untuk uji visual (tidak dipakai di gameplay). */
PixelClinicGame.prototype._dev = function () {
  return { getCharSprite, getHeadSprite, getItemSprite, ITEMS, setCharStyle: (s) => { CHAR_STYLE = s; SPRITE_CACHE.clear(); }, CHAR_W, CHAR_H, CHAR_AX, CHAR_AY, SKIN_TONES, HAIR_COLORS, HAIR_STYLES, randomPatientLook, itemPreviewCanvas, OUTLINE_COL, getVehicleSprite, VEH_KINDS };
};
