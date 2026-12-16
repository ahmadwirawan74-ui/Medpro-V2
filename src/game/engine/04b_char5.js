/* ===================================================================
 * 04b — KARAKTER GAYA BARU "CHIBI" (Pixel Clinic 5.1 / MedPro 5.12)
 *   Kanvas tetap 18x30 & jangkar kaki (9,27) agar kompatibel dengan seluruh game.
 *   Kepala besar & bulat (12 px), mata 2x3 berkilau, rambut bervolume dengan
 *   sorot & poni, badan mungil berbayang, sepatu ber-highlight.
 *   Mendukung semua atribut lama: 10 gaya rambut (+botak), hijab, 12 pakaian,
 *   topi (medcap, surgcap, headmirror, nursecap), kacamata, masker, kumis/jenggot,
 *   gendongan lengan, tongkat, hamil, anak, ekspresi & kondisi sakit, pose duduk.
 *   Gaya lama tetap tersedia lewat Pengaturan → "Gaya karakter: Klasik".
 * =================================================================== */
let CHAR_STYLE = 'chibi';

function drawChibi(ctx, L, dir, frame, pose) {
  const R = (x, y, w, hh, c) => {
    if (w > 0 && hh > 0 && c) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, hh);
    }
  };
  /** garis horizontal x0..x1 (inklusif) */
  const S = (y, x0, x1, c) => R(x0, y, x1 - x0 + 1, 1, c);
  /** garis simetris: x0..x1 dan cerminnya terhadap sumbu tengah (17 - x) */
  const SS = (y, x0, x1, c) => {
    S(y, x0, x1, c);
    S(y, 17 - x1, 17 - x0, c);
  };
  const p = charPalette(L);
  const O = outfitStyle(L);
  p.skinH = shade(p.skin, 0.12);
  p.iris = mixHex(p.eye, '#5a6ad8', 0.35);
  const kid = L.build === 'child';
  const side = dir === 'left';
  const back = dir === 'up';
  const sit = pose === 'sit';
  const bob = frame === 1 || frame === 3 || frame === 4 ? 1 : 0;
  const HY = (kid ? 4 : 0) + bob;
  const tY = (kid ? 19 : 15) + bob;
  const tH = kid ? 4 : 6;
  const legY = kid ? 23 : 21;
  const legH = kid ? 2 : 4;
  const G = { R, S, SS, p, O, L, kid, HY, tY, tH, legY, legH, frame, sit, bob };
  const hs = L.hairStyle || 'pendek';
  if (side) {
    chibiHairBackLayer(G, hs, 'S');
    chibiLegsSide(G);
    chibiBodySide(G);
    chibiHeadSide(G, hs);
  } else {
    chibiHairBackLayer(G, hs, back ? 'B' : 'F');
    chibiLegsFront(G, back);
    chibiBodyFront(G, back);
    chibiHeadFront(G, hs, back);
  }
}

/* ---------------- warna pakaian ---------------- */
function chibiCols(G) {
  const O = G.O;
  return {
    top: O.top, topD: shade(O.top, -0.18), topH: shade(O.top, 0.16),
    bot: O.bottom, botD: shade(O.bottom, -0.24), botH: shade(O.bottom, 0.12),
    shoe: O.shoe, shoeD: shade(O.shoe, -0.3), shoeH: shade(O.shoe, 0.35),
  };
}

/* ---------------- kaki tampak depan/belakang ---------------- */
function chibiLegsFront(G, back) {
  const { R, S, p, O, legY, legH, frame, sit, kid } = G;
  const C = chibiCols(G);
  if (sit) {
    // paha mengarah ke depan + betis + sepatu
    const th = O.dress ? C.top : C.bot;
    S(legY, 4, 13, th);
    S(legY + 1, 4, 13, O.dress ? C.topD : C.botD);
    const lc = O.dress ? p.skin : C.bot;
    R(5, legY + 2, 3, kid ? 1 : 2, lc);
    R(10, legY + 2, 3, kid ? 1 : 2, lc);
    const sy = legY + (kid ? 3 : 4);
    S(sy, 4, 7, C.shoe);
    S(sy, 10, 13, C.shoe);
    R(5, sy, 1, 1, C.shoeH);
    R(11, sy, 1, 1, C.shoeH);
    return;
  }
  const liftL = frame === 1 ? 1 : 0;
  const liftR = frame === 3 ? 1 : 0;
  const legC = O.dress ? p.skin : C.bot;
  const legD = O.dress ? p.skinD : C.botD;
  const lx = O.dress ? 6 : 5;
  const lw = O.dress ? 2 : 3;
  R(lx, legY, lw, legH - liftL, legC);
  R(10, legY, lw, legH - liftR, legC);
  R(lx + lw - 1, legY, 1, legH - liftL, legD);
  R(10, legY, 1, legH - liftR, legD);
  if (O.dots) {
    R(6, legY + 1, 1, 1, O.dots);
    R(11, legY + 2, 1, 1, O.dots);
  }
  const sy = 25;
  if (O.slipper) {
    S(sy + 1 - liftL, 4, 7, C.shoe);
    S(sy + 1 - liftR, 10, 13, C.shoe);
    R(5, sy - liftL, 2, 1, p.skin);
    R(11, sy - liftR, 2, 1, p.skin);
    return;
  }
  // sepatu: 4 px, baris bawah gelap, kilau di ujung
  S(sy - liftL, 4, 7, C.shoe);
  S(sy + 1 - liftL, 4, 7, C.shoeD);
  S(sy - liftR, 10, 13, C.shoe);
  S(sy + 1 - liftR, 10, 13, C.shoeD);
  if (!back) {
    R(5, sy - liftL, 1, 1, C.shoeH);
    R(11, sy - liftR, 1, 1, C.shoeH);
  }
}

/* ---------------- badan tampak depan/belakang ---------------- */
function chibiBodyFront(G, back) {
  const { R, S, p, O, L, tY, tH, legY, frame, kid, sit } = G;
  const C = chibiCols(G);
  const stretch = frame === 6 && !back;
  const bot = tY + tH - 1;
  // rok/gaun melebar
  if (O.dress && !sit) {
    S(legY, 4, 13, C.top);
    S(legY + 1, 3, 14, C.top);
    S(legY + 1, 3, 14, C.topD);
    R(13, legY, 1, 1, C.topD);
  }
  // badan
  S(tY, 5, 12, C.top);
  for (let y = tY + 1; y <= bot; y++) S(y, 4, 13, C.top);
  R(13, tY + 1, 1, tH - 1, C.topD);
  R(4, tY + 1, 1, tH - 2, C.topH);
  S(bot, 4, 13, C.topD);
  // lengan + tangan
  const longS = O.sleeve === 'long';
  const armTop = tY + 1;
  const armLen = tH - 1;
  if (stretch) {
    R(3, tY - 5, 1, 5, longS ? C.top : p.skin);
    R(14, tY - 5, 1, 5, longS ? C.top : p.skin);
    R(3, tY - 6, 1, 1, p.skin);
    R(14, tY - 6, 1, 1, p.skin);
  } else if (!(L.sling && !back)) {
    for (const ax of [3, 14]) {
      if (longS) R(ax, armTop, 1, armLen, ax === 14 ? C.topD : C.top);
      else {
        R(ax, armTop, 1, 2, ax === 14 ? C.topD : C.top);
        R(ax, armTop + 2, 1, armLen - 2, ax === 14 ? p.skinD : p.skin);
      }
      R(ax, armTop + armLen, 1, 1, p.skin);
    }
  } else {
    R(14, armTop, 1, armLen, longS ? C.topD : p.skinD);
    R(14, armTop + armLen, 1, 1, p.skin);
  }
  // celana bagian atas (pinggang)
  if (!O.dress && !O.coat) S(bot, 4, 13, kid ? C.topD : C.botH);
  if (back) {
    if (O.coat) {
      R(8, tY + 1, 2, tH - 1, shade(O.coat, -0.1));
      S(bot, 4, 13, shade(O.coat, -0.14));
    }
    if (O.hood) {
      S(tY, 6, 11, C.topD);
      S(tY + 1, 6, 11, shade(O.top, -0.3));
      S(tY + 2, 7, 10, C.topD);
    }
    if (O.motif) for (let yy = tY + 1; yy < bot; yy += 2) for (let xx = 5 + (yy % 2); xx < 13; xx += 2) R(xx, yy, 1, 1, O.motif);
    if (O.dots) {
      R(6, tY + 2, 1, 1, O.dots);
      R(11, tY + 3, 1, 1, O.dots);
    }
    return;
  }
  // ---- detail depan per pakaian ----
  if (O.coat) {
    // jas: kemeja/inner di tengah + kerah + dasi + saku
    R(7, tY, 4, tH - 1, O.inner);
    R(8, tY, 2, 1, p.skinD);
    R(6, tY, 1, 2, shade(O.coat, -0.12));
    R(11, tY, 1, 2, shade(O.coat, -0.12));
    if (O.tie) {
      R(8, tY + 1, 2, 1, O.tie);
      R(8, tY + 2, 2, tH - 3, shade(O.tie, -0.15));
      R(8, tY + 2, 1, 1, shade(O.tie, 0.2));
    }
    if (O.zip) R(8, tY + 1, 1, tH - 1, O.zip);
    if (O.trim) {
      R(6, tY, 1, tH, O.trim);
      R(11, tY, 1, tH, O.trim);
    }
    if (O.bow) {
      R(8, tY, 2, 1, O.bow);
      R(7, tY + 1, 1, 1, O.bow);
      R(10, tY + 1, 1, 1, O.bow);
    }
    R(5, bot - 1, 2, 1, shade(O.coat, -0.16));
    R(11, bot - 1, 2, 1, shade(O.coat, -0.16));
    R(12, tY + 2, 1, 1, '#5aa7ee');
    if (O.steth) {
      // stetoskop: selang dari bahu, kepala stetoskop di dada kanan
      R(6, tY, 1, 3, '#5d6475');
      R(11, tY, 1, 2, '#5d6475');
      R(11, tY + 2, 1, 1, '#5d6475');
      R(10, tY + 3, 2, 2, '#c9ced8');
      R(10, tY + 3, 1, 1, '#ffffff');
    }
  } else if (O.vneck) {
    R(8, tY, 2, 2, p.skin);
    R(7, tY, 1, 1, C.topD);
    R(10, tY, 1, 1, C.topD);
    R(8, tY + 2, 2, 1, C.topD);
    if (O.pocket) {
      R(5, tY + 2, 2, 2, C.topD);
      R(5, tY + 2, 2, 1, C.topH);
      R(6, tY + 1, 1, 1, '#ffffff');
    }
  } else if (O.motif) {
    for (let yy = tY + 1; yy < bot; yy += 2) for (let xx = 5 + (yy % 2); xx < 13; xx += 2) R(xx, yy, 1, 1, O.motif);
    R(7, tY, 1, 2, O.collar);
    R(10, tY, 1, 2, O.collar);
    R(8, tY, 2, 1, p.skinD);
    R(8, tY + 1, 2, tH - 2, shade(O.top, -0.06));
  } else {
    // kaus: kerah bulat
    R(7, tY, 4, 1, C.topD);
    R(8, tY, 2, 1, p.skinD);
    if (O.stripe) {
      S(tY + 2, 4, 13, O.stripe);
      if (tH > 4) S(tY + 4, 4, 13, O.stripe);
    }
    if (O.dots) {
      R(6, tY + 1, 1, 1, O.dots);
      R(10, tY + 2, 1, 1, O.dots);
      R(8, tY + 3, 1, 1, O.dots);
      R(11, tY + 4, 1, 1, O.dots);
    }
    if (O.hood) {
      R(7, tY + 1, 1, 2, '#ffffff');
      R(10, tY + 1, 1, 2, '#ffffff');
      S(bot - 1, 6, 11, C.topD);
    }
    if (O.dress) {
      R(7, tY, 4, 1, C.topH);
      S(bot, 4, 13, shade(O.top, -0.22));
    }
  }
  if (L.preg && !O.coat) {
    S(bot - 2, 6, 11, C.topH);
    S(bot - 1, 5, 12, C.topH);
    R(12, bot - 2, 1, 2, C.topD);
  }
  if (L.sling) {
    // lengan kanan pasien digendong kain segitiga putih
    S(tY + 2, 4, 9, '#f4f6f8');
    S(tY + 3, 4, 10, '#f4f6f8');
    S(tY + 4, 5, 9, '#dfe4ea');
    R(3, tY + 1, 1, 3, longOrSkin(G));
    R(8, tY, 1, 2, '#dfe4ea');
  }
  if (L.cane && !stretch) {
    R(15, tY + tH - 2, 1, 26 - (tY + tH - 2) + 1, '#8a5a35');
    R(14, tY + tH - 2, 2, 1, '#6b4426');
  }
}
function longOrSkin(G) {
  return G.O.sleeve === 'long' ? G.O.top : G.p.skin;
}

/* ---------------- kepala tampak depan/belakang ---------------- */
function chibiHeadFront(G, hs, back) {
  const { R, S, SS, p, L, HY, frame } = G;
  const y = HY;
  // leher
  R(8, y + 14, 2, 1, p.skinD);
  // bentuk kepala (kulit)
  S(y + 3, 5, 12, p.skin);
  S(y + 4, 4, 13, p.skin);
  for (let r = 5; r <= 11; r++) S(y + r, 3, 14, p.skin);
  S(y + 12, 4, 13, p.skin);
  S(y + 13, 5, 12, p.skinD);
  R(14, y + 5, 1, 7, p.skinD);
  R(13, y + 12, 1, 1, p.skinD);
  R(3, y + 9, 1, 2, p.skinH);
  // telinga
  if (hs !== 'hijab') {
    R(2, y + 8, 1, 2, p.skin);
    R(15, y + 8, 1, 2, p.skinD);
    R(2, y + 9, 1, 1, p.skinD);
  }
  if (!back) chibiFace(G, hs);
  chibiHair(G, hs, back ? 'B' : 'F');
  if (!back) chibiFaceAcc(G, 'F');
  chibiHat(G, back ? 'B' : 'F');
  if (back && L.mask) {
    R(2, y + 9, 1, 1, '#ffffff');
    R(15, y + 9, 1, 1, '#ffffff');
  }
  void SS;
  void frame;
}

function chibiFace(G, hs) {
  const { R, p, L, HY, frame } = G;
  const y = HY;
  const ey = y + 8;
  const mood = L.mood || '';
  const sick = L.sick || '';
  const blink = frame === 5;
  // alis
  if (hs !== 'poni' && hs !== 'jabrik' && hs !== 'ikal') {
    const bc = shade(p.hair, -0.15);
    if (mood === 'angry') {
      R(5, ey - 2, 1, 1, bc);
      R(6, ey - 1, 1, 1, bc);
      R(12, ey - 2, 1, 1, bc);
      R(11, ey - 1, 1, 1, bc);
    } else if (hs !== 'hijab' || true) {
      R(5, ey - 2, 2, 1, hs === 'hijab' ? '#4a3a33' : bc);
      R(11, ey - 2, 2, 1, hs === 'hijab' ? '#4a3a33' : bc);
    }
  }
  // mata
  if (blink) {
    R(5, ey + 1, 2, 1, p.eye);
    R(11, ey + 1, 2, 1, p.eye);
  } else if (mood === 'happy') {
    R(4, ey + 1, 1, 1, p.eye);
    R(5, ey, 2, 1, p.eye);
    R(7, ey + 1, 1, 1, p.eye);
    R(10, ey + 1, 1, 1, p.eye);
    R(11, ey, 2, 1, p.eye);
    R(13, ey + 1, 1, 1, p.eye);
  } else if (sick === 'tired' || sick === 'flu') {
    R(5, ey + 1, 2, 2, p.eye);
    R(11, ey + 1, 2, 2, p.eye);
    R(5, ey, 2, 1, p.skinD);
    R(11, ey, 2, 1, p.skinD);
    R(5, ey + 1, 1, 1, '#ffffff');
    R(11, ey + 1, 1, 1, '#ffffff');
    R(5, ey + 3, 2, 1, p.skinD);
    R(11, ey + 3, 2, 1, p.skinD);
  } else {
    R(5, ey, 2, 3, p.eye);
    R(11, ey, 2, 3, p.eye);
    R(5, ey + 2, 2, 1, p.iris);
    R(11, ey + 2, 2, 1, p.iris);
    R(5, ey, 1, 1, '#ffffff');
    R(11, ey, 1, 1, '#ffffff');
  }
  // pipi merona
  if (!(sick === 'tired' || sick === 'flu')) {
    R(4, ey + 3, 2, 1, p.blush);
    R(12, ey + 3, 2, 1, p.blush);
  }
  // hidung merah saat flu
  if (sick === 'flu') R(8, ey + 2, 2, 1, '#f08a8a');
  // mulut
  const my = ey + 4;
  if (mood === 'happy') {
    R(7, my - 1, 1, 1, p.mouth);
    R(8, my, 2, 1, p.mouth);
    R(10, my - 1, 1, 1, p.mouth);
    R(8, my - 1, 2, 1, '#ffffff');
  } else if (mood === 'angry' || sick === 'poison') {
    R(7, my, 1, 1, p.mouth);
    R(8, my - 1, 2, 1, p.mouth);
    R(10, my, 1, 1, p.mouth);
  } else R(8, my, 2, 1, p.mouth);
  // demam: keringat
  if (sick === 'fever') {
    R(14, ey - 3, 1, 2, '#9fd8ff');
    R(14, ey - 3, 1, 1, '#ffffff');
  }
}

/** Kacamata, masker, kumis & jenggot (di atas wajah). */
function chibiFaceAcc(G, view) {
  const { R, S, p, L, HY } = G;
  const y = HY;
  const ey = y + 8;
  if (L.beard === 'jenggot') {
    const bc = p.hair;
    S(y + 11, 4, 5, bc);
    S(y + 11, 12, 13, bc);
    S(y + 12, 4, 13, bc);
    S(y + 13, 5, 12, bc);
    S(y + 14, 6, 11, shade(bc, -0.18));
    R(8, y + 12, 2, 1, p.mouth);
    R(6, y + 12, 1, 1, shade(bc, 0.2));
  }
  if (L.beard === 'kumis' || L.beard === 'jenggot') {
    S(ey + 3, 6, 11, p.hair);
    R(6, ey + 4, 1, 1, p.hair);
    R(11, ey + 4, 1, 1, p.hair);
  }
  if (L.mask) {
    S(ey + 2, 4, 13, '#bfe3f7');
    S(ey + 3, 3, 14, '#a8d8f2');
    S(ey + 4, 3, 14, '#bfe3f7');
    S(ey + 5, 4, 13, '#a8d8f2');
    S(ey + 3, 5, 12, '#d8f0ff');
    R(2, ey, 1, 3, '#ffffff');
    R(15, ey, 1, 3, '#ffffff');
  }
  if (L.glasses && view === 'F') {
    const fc = '#5a4030';
    S(ey - 1, 4, 7, fc);
    S(ey - 1, 10, 13, fc);
    R(4, ey, 1, 3, fc);
    R(7, ey, 1, 3, fc);
    R(10, ey, 1, 3, fc);
    R(13, ey, 1, 3, fc);
    S(ey + 3, 4, 7, fc);
    S(ey + 3, 10, 13, fc);
    R(8, ey, 2, 1, fc);
    R(6, ey + 2, 1, 1, '#cfeaff');
    R(12, ey + 2, 1, 1, '#cfeaff');
  }
}

/* ---------------- rambut tampak depan/belakang ---------------- */
function chibiHair(G, hs, view) {
  const { R, S, SS, p, HY } = G;
  const y = HY;
  const h = p.hair;
  const hD = p.hairD;
  const hH = p.hairH;
  const back = view === 'B';
  if (hs === 'botak') {
    S(y + 1, 6, 11, p.skin);
    S(y + 2, 4, 13, p.skin);
    R(6, y + 2, 3, 1, p.skinH);
    R(7, y + 1, 2, 1, p.skinH);
    const g = h;
    R(2, y + 5, 2, 4, g);
    R(14, y + 5, 2, 4, shade(g, -0.12));
    if (back) for (let r = 5; r <= 9; r++) S(y + r, 3, 14, r > 7 ? g : p.skin);
    return;
  }
  if (hs === 'hijab') return chibiHijab(G, view);
  if (hs === 'cepak') {
    const c = mixHex(h, p.skin, 0.25);
    S(y + 2, 5, 12, c);
    S(y + 3, 3, 14, c);
    S(y + 4, 3, 14, c);
    R(3, y + 5, 1, 3, c);
    R(14, y + 5, 1, 3, shade(c, -0.12));
    for (let x = 4; x <= 13; x += 2) R(x, y + 3, 1, 1, shade(c, -0.18));
    R(6, y + 2, 2, 1, shade(c, 0.2));
    if (back) for (let r = 5; r <= 10; r++) S(y + r, 3, 14, r % 2 ? c : shade(c, -0.08));
    return;
  }
  // tudung rambut dasar (sama untuk sebagian besar gaya)
  const cap = () => {
    S(y + 1, 5, 12, h);
    S(y + 2, 3, 14, h);
    S(y + 3, 2, 15, h);
    S(y + 4, 2, 15, h);
    R(14, y + 3, 2, 2, hD);
    // sorot "cincin malaikat"
    S(y + 2, 5, 7, hH);
    R(4, y + 3, 2, 1, hH);
    R(8, y + 2, 1, 1, shade(hH, 0.25));
  };
  if (back) {
    // tampak belakang: rambut menutup kepala
    const longs = hs === 'panjang';
    if (hs === 'ikal') {
      chibiCurlMass(G, y, 'B');
      return;
    }
    if (hs === 'jabrik') {
      R(4, y, 1, 1, h);
      R(8, y, 2, 1, h);
      R(13, y, 1, 1, h);
    }
    S(y + 1, 5, 12, h);
    S(y + 2, 3, 14, h);
    for (let r = 3; r <= (longs ? 13 : 11); r++) S(y + r, 2, 15, h);
    S(y + 12, 3, 14, longs ? h : p.skinD);
    if (!longs) S(y + 13, 5, 12, p.skinD);
    R(14, y + 3, 2, 8, hD);
    S(y + 2, 6, 9, hH);
    S(y + 3, 5, 6, hH);
    for (let x = 4; x <= 13; x += 3) R(x, y + 8, 1, 3, hD);
    if (hs === 'cepol') {
      S(y + 2, 6, 11, hD);
      S(y + 3, 6, 11, h);
      S(y + 4, 6, 11, h);
      S(y + 5, 7, 10, hD);
      R(7, y + 3, 2, 1, hH);
    }
    if (hs === 'kuncir') {
      S(y + 9, 7, 10, '#e5484d');
      for (let r = 10; r <= 16; r++) S(y + r, r > 14 ? 8 : 7, r > 14 ? 9 : 10, r % 2 ? h : hD);
    }
    if (hs === 'poni') {
      S(y + 12, 3, 14, h);
      S(y + 13, 3, 4, hD);
      S(y + 13, 13, 14, hD);
    }
    return;
  }
  switch (hs) {
    case 'panjang': {
      cap();
      // belah tengah, poni samping
      S(y + 5, 2, 7, h);
      S(y + 5, 10, 15, h);
      S(y + 6, 2, 5, h);
      S(y + 6, 12, 15, h);
      R(8, y + 4, 2, 1, p.skinD);
      // helai panjang sampai bahu
      for (let r = 7; r <= 17; r++) {
        R(2, y + r, 2, 1, r > 15 ? hD : h);
        R(14, y + r, 2, 1, hD);
      }
      R(3, y + 7, 1, 6, hH);
      break;
    }
    case 'cepol': {
      S(y + 1, 5, 12, h);
      S(y + 2, 3, 14, h);
      S(y + 3, 2, 15, h);
      S(y + 4, 3, 14, h);
      R(2, y + 5, 2, 3, h);
      R(14, y + 5, 2, 3, hD);
      S(y + 2, 5, 8, hH);
      // sanggul di puncak
      S(y, 6, 11, h);
      R(7, y, 2, 1, hH);
      R(4, y + 4, 2, 1, hD);
      R(12, y + 4, 2, 1, hD);
      break;
    }
    case 'jabrik': {
      cap();
      R(4, y, 1, 1, h);
      R(7, y, 2, 1, h);
      R(11, y, 1, 1, h);
      R(14, y, 1, 1, h);
      S(y + 1, 3, 15, h);
      S(y + 5, 2, 15, h);
      S(y + 6, 2, 4, h);
      S(y + 6, 6, 7, h);
      S(y + 6, 10, 11, h);
      S(y + 6, 13, 15, h);
      R(3, y + 7, 1, 1, h);
      R(7, y + 7, 1, 1, hD);
      R(10, y + 7, 1, 1, hD);
      R(14, y + 7, 1, 1, hD);
      R(2, y + 7, 1, 2, h);
      R(15, y + 7, 1, 2, hD);
      S(y + 5, 5, 6, hH);
      break;
    }
    case 'kuncir': {
      cap();
      S(y + 5, 2, 9, h);
      S(y + 5, 14, 15, h);
      S(y + 6, 2, 6, h);
      R(15, y + 6, 1, 2, hD);
      R(2, y + 7, 1, 2, h);
      // ekor kuda menyembul di kanan
      R(16, y + 4, 1, 8, h);
      R(15, y + 9, 2, 3, hD);
      R(15, y + 4, 1, 1, '#e5484d');
      R(16, y + 3, 1, 1, '#e5484d');
      break;
    }
    case 'poni': {
      cap();
      S(y + 5, 2, 15, h);
      S(y + 6, 2, 15, h);
      for (let x = 3; x <= 14; x += 3) R(x, y + 6, 1, 1, hD);
      for (let r = 7; r <= 12; r++) {
        R(2, y + r, 2, 1, h);
        R(14, y + r, 2, 1, hD);
      }
      R(4, y + 12, 1, 1, h);
      R(13, y + 12, 1, 1, hD);
      S(y + 2, 4, 12, hH);
      R(3, y + 7, 1, 4, hH);
      break;
    }
    case 'ikal': {
      S(y, 4, 13, h);
      S(y + 1, 2, 15, h);
      for (let r = 2; r <= 6; r++) S(y + r, 1, 16, h);
      S(y + 5, 1, 4, h);
      S(y + 6, 1, 3, h);
      S(y + 6, 14, 16, h);
      for (let r = 7; r <= 11; r++) {
        R(1, y + r, 2, 1, r % 2 ? h : hD);
        R(15, y + r, 2, 1, hD);
      }
      // tekstur ikal: lengkung gelap & titik terang berselang
      for (let r = 1; r <= 5; r += 2) for (let x = 2 + (r % 4 === 1 ? 0 : 1); x <= 14; x += 3) {
        R(x, y + r + 1, 2, 1, shade(h, -0.22));
        R(x, y + r, 1, 1, shade(h, 0.2));
      }
      S(y + 6, 5, 6, hD);
      S(y + 6, 11, 12, hD);
      break;
    }
    default: {
      // pendek: poni menyamping ke kiri
      cap();
      S(y + 5, 2, 9, h);
      S(y + 5, 13, 15, h);
      S(y + 6, 2, 7, h);
      S(y + 6, 14, 15, hD);
      R(2, y + 7, 1, 2, h);
      R(15, y + 7, 1, 2, hD);
      R(7, y + 6, 1, 1, hD);
      R(4, y + 6, 1, 1, hD);
      S(y + 5, 4, 5, hH);
    }
  }
}

function chibiHijab(G, view) {
  const { R, S, p, HY, tY, tH } = G;
  const y = HY;
  const c = p.hair;
  const cD = p.hairD;
  const cH = p.hairH;
  const inner = shade(c, -0.32);
  if (view === 'B') {
    S(y + 1, 5, 12, c);
    S(y + 2, 3, 14, c);
    for (let r = 3; r <= 13; r++) S(y + r, 2, 15, c);
    for (let yy = y + 14; yy <= tY + 2; yy++) S(yy, 3, 14, c);
    S(tY, 4, 13, c);
    S(tY + 1, 4, 13, cD);
    S(tY + 2, 5, 12, cD);
    R(14, y + 3, 2, 10, cD);
    S(y + 2, 5, 8, cH);
    return;
  }
  // kain menutup kepala, telinga & leher; wajah oval terbuka
  S(y + 1, 5, 12, c);
  S(y + 2, 3, 14, c);
  S(y + 3, 2, 15, c);
  S(y + 4, 2, 15, c);
  S(y + 4, 5, 12, inner);
  for (let r = 5; r <= 12; r++) {
    const fx0 = r === 5 || r === 12 ? 5 : 4;
    const fx1 = r === 5 || r === 12 ? 12 : 13;
    S(y + r, 2, fx0 - 1, c);
    S(y + r, fx1 + 1, 15, cD);
  }
  S(y + 13, 3, 5, c);
  S(y + 13, 12, 14, cD);
  // dagu & leher terbungkus, menjuntai ke dada
  S(y + 14, 3, 14, c);
  S(tY, 3, 14, c);
  S(tY + 1, 4, 13, c);
  S(tY + 2, 5, 12, cD);
  S(tY + 3, 7, 10, cD);
  R(3, y + 7, 1, 6, cD);
  S(y + 2, 5, 8, cH);
  R(3, y + 4, 1, 2, cH);
  R(13, tY + 1, 1, 1, '#ffffff');
  void tH;
}

/** Massa rambut ikal (tampak belakang/samping): siluet bulat bergelombang dengan pola ikal. */
function chibiCurlMass(G, y, view) {
  const { R, S, p } = G;
  const h = p.hair;
  const hD = shade(p.hair, -0.22);
  const hH = shade(p.hair, 0.18);
  const rows = view === 'B'
    ? [[0, 4, 13], [1, 2, 15], [2, 1, 16], [3, 1, 16], [4, 1, 16], [5, 1, 16], [6, 1, 16], [7, 1, 16], [8, 1, 16], [9, 2, 15], [10, 2, 15], [11, 4, 13]]
    : [[0, 4, 12], [1, 2, 14], [2, 2, 15], [3, 2, 16], [4, 2, 16], [5, 8, 16], [6, 9, 16], [7, 9, 16], [8, 10, 16], [9, 10, 16], [10, 10, 15], [11, 11, 14]];
  for (const [r, x0, x1] of rows) S(y + r, x0, x1, h);
  // pola ikal: lengkung kecil gelap di bawah, titik terang di atas
  for (const [r, x0, x1] of rows) {
    if (r === 0 || r % 2) continue;
    for (let x = x0 + ((r / 2) % 2 ? 1 : 2); x < x1; x += 3) {
      R(x, y + r + 1, 2, 1, hD);
      R(x, y + r, 1, 1, hH);
    }
  }
  // bayangan sisi kanan
  for (const [r, , x1] of rows) R(x1, y + r, 1, 1, hD);
}

/** Lapisan rambut paling belakang (rambut panjang di balik badan). */
function chibiHairBackLayer(G, hs, view) {
  const { R, S, p, HY } = G;
  if (view === 'F' && hs === 'panjang') {
    for (let r = 12; r <= 18; r++) S(HY + r, 3, 14, p.hairD);
  }
  if (view === 'S' && hs === 'panjang') {
    for (let r = 10; r <= 18; r++) S(HY + r, 10, 13, p.hairD);
  }
  void R;
}

/* ---------------- tampak samping (menghadap kiri) ---------------- */
function chibiLegsSide(G) {
  const { R, S, p, O, legY, legH, frame } = G;
  const C = chibiCols(G);
  const legC = O.dress ? p.skin : C.bot;
  const legD = O.dress ? p.skinD : C.botD;
  const sy = 25;
  if (frame === 1 || frame === 3) {
    // langkah: kaki depan ke kiri, kaki belakang ke kanan
    const fwd = frame === 1;
    const fx = fwd ? 6 : 7;
    const bx = fwd ? 10 : 9;
    R(bx, legY, 2, legH, legD);
    R(fx, legY, 2, legH, legC);
    R(fx - 1, legY + legH - 1, 1, 1, legC);
    S(sy, bx - 1, bx + 2, C.shoeD);
    S(sy + 1, bx - 1, bx + 2, shade(C.shoeD, -0.1));
    S(sy, fx - 2, fx + 1, C.shoe);
    S(sy + 1, fx - 2, fx + 1, C.shoeD);
    R(fx - 2, sy, 1, 1, C.shoeH);
  } else {
    R(9, legY, 2, legH, legD);
    R(7, legY, 3, legH, legC);
    S(sy, 6, 10, C.shoe);
    S(sy + 1, 6, 10, C.shoeD);
    R(6, sy, 1, 1, C.shoeH);
  }
  if (O.dress && !G.sit) {
    S(legY, 5, 12, C.top);
    S(legY + 1, 5, 12, C.topD);
  }
}

function chibiBodySide(G) {
  const { R, S, p, O, L, tY, tH, frame } = G;
  const C = chibiCols(G);
  const bot = tY + tH - 1;
  S(tY, 7, 11, C.top);
  for (let y = tY + 1; y <= bot; y++) S(y, 6, 11, C.top);
  R(6, tY + 1, 1, tH - 2, C.topH);
  R(11, tY, 1, tH, C.topD);
  S(bot, 6, 11, C.topD);
  if (O.coat) {
    R(6, tY, 1, tH, O.coat);
    R(7, tY, 1, 2, O.inner);
    if (O.steth) R(7, tY + 2, 1, 2, '#5d6475');
  }
  if (O.vneck) R(7, tY, 1, 1, p.skin);
  if (O.motif) for (let yy = tY + 1; yy < bot; yy += 2) for (let xx = 7 + (yy % 2); xx < 11; xx += 2) R(xx, yy, 1, 1, O.motif);
  if (O.stripe) S(tY + 2, 6, 11, O.stripe);
  if (O.hood) {
    R(11, tY - 1, 2, 3, C.topD);
  }
  if (L.preg && !O.coat) {
    R(5, bot - 2, 1, 2, C.topH);
    R(4, bot - 1, 1, 1, C.top);
  }
  if (O.dress) {
    S(bot, 5, 12, C.topD);
  }
  // lengan berayun
  const ax = frame === 1 ? 7 : frame === 3 ? 10 : 8;
  const longS = O.sleeve === 'long';
  if (L.sling) {
    S(tY + 2, 5, 9, '#f4f6f8');
    S(tY + 3, 5, 9, '#dfe4ea');
  } else {
    R(ax, tY + 1, 2, tH - 1, longS ? C.topD : p.skin);
    if (!longS) R(ax, tY + 1, 2, 2, C.topD);
    R(ax, tY + tH, 2, 1, p.skin);
  }
  if (L.cane) {
    R(4, tY + tH - 1, 1, 26 - (tY + tH - 1) + 1, '#8a5a35');
    R(4, tY + tH - 1, 2, 1, '#6b4426');
  }
}

function chibiHeadSide(G, hs) {
  const { R, S, p, L, HY, frame } = G;
  const y = HY;
  R(9, y + 14, 2, 1, p.skinD);
  // kepala profil: wajah di kiri
  S(y + 3, 5, 12, p.skin);
  S(y + 4, 4, 13, p.skin);
  for (let r = 5; r <= 11; r++) S(y + r, 3, 14, p.skin);
  S(y + 12, 4, 13, p.skin);
  S(y + 13, 5, 11, p.skinD);
  R(2, y + 9, 1, 1, p.skin);
  R(13, y + 6, 1, 6, p.skinD);
  // telinga
  if (hs !== 'hijab') {
    R(10, y + 8, 2, 2, p.skinD);
    R(10, y + 8, 1, 1, p.skin);
  }
  // mata & wajah
  const ey = y + 8;
  const mood = L.mood || '';
  if (frame === 5) R(4, ey + 1, 2, 1, p.eye);
  else if (mood === 'happy') {
    R(3, ey + 1, 1, 1, p.eye);
    R(4, ey, 2, 1, p.eye);
  } else if (L.sick === 'tired' || L.sick === 'flu') {
    R(4, ey + 1, 2, 2, p.eye);
    R(4, ey, 2, 1, p.skinD);
  } else {
    R(4, ey, 2, 3, p.eye);
    R(4, ey + 2, 2, 1, p.iris);
    R(4, ey, 1, 1, '#ffffff');
  }
  if (!(L.sick === 'tired' || L.sick === 'flu')) R(5, ey + 3, 2, 1, p.blush);
  R(3, ey + 4, 2, 1, mood === 'happy' ? p.mouth : shade(p.mouth, 0.1));
  if (L.sick === 'flu') R(2, ey + 2, 1, 1, '#f08a8a');
  if (hs !== 'poni' && hs !== 'jabrik' && hs !== 'ikal' && hs !== 'hijab') R(4, ey - 2, 2, 1, shade(p.hair, -0.15));
  chibiHairSide(G, hs);
  // aksesori wajah tampak samping
  if (L.beard === 'jenggot') {
    S(y + 11, 4, 8, p.hair);
    S(y + 12, 3, 9, p.hair);
    S(y + 13, 4, 8, p.hairD);
  }
  if (L.beard) S(ey + 3, 2, 5, p.hair);
  if (L.mask) {
    S(ey + 2, 2, 7, '#bfe3f7');
    S(ey + 3, 2, 8, '#a8d8f2');
    S(ey + 4, 2, 7, '#bfe3f7');
    R(8, ey + 1, 3, 1, '#ffffff');
  }
  if (L.glasses) {
    const fc = '#5a4030';
    S(ey - 1, 3, 6, fc);
    R(3, ey, 1, 3, fc);
    R(6, ey, 1, 3, fc);
    S(ey + 3, 3, 6, fc);
    S(ey, 7, 10, fc);
  }
  chibiHat(G, 'S');
}

function chibiHairSide(G, hs) {
  const { R, S, p, HY } = G;
  const y = HY;
  const h = p.hair;
  const hD = p.hairD;
  const hH = p.hairH;
  if (hs === 'botak') {
    S(y + 1, 6, 11, p.skin);
    S(y + 2, 4, 13, p.skin);
    R(6, y + 2, 3, 1, p.skinH);
    R(10, y + 5, 4, 4, h);
    return;
  }
  if (hs === 'hijab') {
    S(y + 1, 5, 12, h);
    S(y + 2, 3, 14, h);
    S(y + 3, 2, 15, h);
    S(y + 4, 2, 15, h);
    for (let r = 5; r <= 13; r++) S(y + r, 9, 15, r % 3 ? h : hD);
    R(2, y + 5, 2, 1, h);
    S(y + 14, 5, 14, h);
    S(y + 15, 6, 13, hD);
    S(y + 2, 5, 8, hH);
    S(y + 4, 3, 7, shade(h, -0.3));
    return;
  }
  if (hs === 'cepak') {
    const c = mixHex(h, p.skin, 0.25);
    S(y + 2, 5, 12, c);
    S(y + 3, 4, 14, c);
    S(y + 4, 6, 14, c);
    for (let r = 5; r <= 9; r++) R(11, y + r, 3, 1, c);
    return;
  }
  // dasar: tudung rambut menutup puncak & belakang kepala
  if (hs === 'ikal') {
    chibiCurlMass(G, y, 'S');
    return;
  }
  S(y + 1, 5, 12, h);
  S(y + 2, 3, 14, h);
  S(y + 3, 2, 15, h);
  S(y + 4, 2, 15, h);
  for (let r = 5; r <= 11; r++) S(y + r, r < 8 ? 9 : 10, 15, h);
  R(14, y + 5, 2, 7, hD);
  S(y + 12, 11, 14, hD);
  // poni depan
  S(y + 5, 2, 6, h);
  R(2, y + 6, 2, 1, h);
  S(y + 2, 5, 8, hH);
  R(4, y + 3, 2, 1, hH);
  if (hs === 'jabrik') {
    R(5, y, 1, 1, h);
    R(9, y, 2, 1, h);
    R(13, y, 1, 1, h);
    R(16, y + 4, 1, 2, h);
    R(1, y + 5, 1, 1, h);
  } else if (hs === 'cepol') {
    S(y, 9, 13, h);
    S(y + 1, 10, 14, h);
    R(10, y, 2, 1, hH);
  } else if (hs === 'kuncir') {
    R(15, y + 4, 1, 1, '#e5484d');
    for (let r = 5; r <= 12; r++) R(16, y + r, 1, 1, r % 2 ? h : hD);
    R(15, y + 5, 1, 6, h);
  } else if (hs === 'poni') {
    S(y + 5, 2, 8, h);
    S(y + 6, 2, 7, h);
    for (let r = 7; r <= 12; r++) R(11, y + r, 4, 1, h);
    S(y + 2, 4, 11, hH);
  } else if (hs === 'panjang') {
    for (let r = 12; r <= 17; r++) S(y + r, 10, 14, r > 15 ? hD : h);
  }
}

/* ---------------- topi & penutup kepala ---------------- */
function chibiHat(G, view) {
  const { R, S, L, HY } = G;
  const y = HY;
  const hat = L.hat;
  if (!hat) return;
  if (hat === 'surgcap') {
    const c = '#4fb3c8';
    S(y, 5, 12, c);
    S(y + 1, 3, 14, c);
    S(y + 2, 2, 15, c);
    S(y + 3, 2, 15, c);
    S(y + 4, 2, 15, shade(c, -0.15));
    for (let x = 4; x <= 13; x += 3) R(x, y + 2, 1, 1, '#ffffff');
    if (view === 'B') {
      S(y + 5, 6, 11, shade(c, -0.15));
      R(8, y + 6, 2, 2, c);
    }
    return;
  }
  if (hat === 'medcap') {
    const c = '#f4f6f8';
    S(y, 5, 12, c);
    S(y + 1, 3, 14, c);
    S(y + 2, 2, 15, c);
    S(y + 3, 2, 15, shade(c, -0.1));
    if (view !== 'B') {
      if (view === 'F') S(y + 4, 2, 15, '#dfe4ea');
      else S(y + 4, 0, 6, '#dfe4ea');
      const cx = view === 'S' ? 6 : 8;
      R(cx - 1, y + 1, 3, 1, '#e5484d');
      R(cx, y, 1, 3, '#e5484d');
    }
    return;
  }
  if (hat === 'nursecap') {
    const c = '#ffffff';
    S(y - 0, 6, 11, c);
    S(y + 1, 5, 12, c);
    S(y + 2, 5, 12, '#e8ecf1');
    if (view !== 'B') {
      R(7, y + 1, 3, 1, '#e5484d');
      R(8, y, 1, 3, '#e5484d');
    }
    return;
  }
  if (hat === 'headmirror') {
    const c = '#7d8792';
    if (view === 'F') {
      S(y + 3, 2, 15, c);
      R(7, y + 2, 4, 4, '#dfe7ef');
      R(8, y + 3, 2, 2, '#ffffff');
      R(7, y + 2, 1, 1, c);
    } else if (view === 'S') {
      S(y + 3, 2, 15, c);
      R(1, y + 2, 2, 4, '#dfe7ef');
    } else S(y + 3, 2, 15, c);
  }
}
