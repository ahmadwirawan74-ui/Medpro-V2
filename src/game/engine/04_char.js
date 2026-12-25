
/* ===================================================================
 * 04 — SPRITE KARAKTER PROSEDURAL (dokter, pasien, perawat)
 * Kanvas 18x30, jangkar kaki (9,27). Arah: down, up, left, right(mirror).
 * Frame: 0 diam, 1 langkah kiri, 2 diam, 3 langkah kanan, 4 napas, 5 kedip
 * =================================================================== */

const CHAR_W = 18;
const CHAR_H = 30;
const CHAR_AX = 9;
const CHAR_AY = 27;

const SKIN_TONES = ['#ffe3cc', '#f7cba6', '#e8ad84', '#c98d62', '#a2673f', '#74462b'];
const HAIR_COLORS = ['#2a2230', '#5a3826', '#8f5a32', '#e0b052', '#c9472f', '#f08bb2', '#4f82d8', '#e9e9f2'];
/** Rambut pasien dan warga acak: hitam sampai cokelat tua, wajar untuk latar Indonesia. Pilihan warna di layar Karakter tidak dibatasi. */
const RAMBUT_WAJAR = ['#2a2230', '#2a2230', '#241c22', '#3a2a26', '#4a3026', '#5a3826'];
const HAIR_STYLES = [
  { id: 'pendek', name: 'Pendek' },
  { id: 'panjang', name: 'Panjang' },
  { id: 'cepol', name: 'Cepol' },
  { id: 'jabrik', name: 'Jabrik' },
  { id: 'hijab', name: 'Hijab' },
  { id: 'kuncir', name: 'Kuncir Kuda' },
  { id: 'poni', name: 'Bob Berponi' },
  { id: 'ikal', name: 'Ikal' },
  { id: 'cepak', name: 'Cepak' },
];
const BEARD_STYLES = [
  { id: '', name: 'Tanpa' },
  { id: 'kumis', name: 'Kumis' },
  { id: 'jenggot', name: 'Jenggot' },
];
const BALLOON_COLS = ['#e5484d', '#ffd84d', '#5aa7ee', '#5fcf62', '#c07ae8', '#ff8fb5'];

function outfitStyle(L) {
  switch (L.outfit) {
    case 'pajama':
      return { top: '#9fcaf2', bottom: '#9fcaf2', shoe: '#f6a7bd', sleeve: 'long', dots: '#ffffff', slipper: true };
    case 'coat':
      return { top: '#f7f7f3', bottom: '#4b5164', shoe: '#2e2a33', sleeve: 'long', coat: '#f7f7f3', inner: '#a9d3f5', tie: '#3d5fae', steth: true };
    case 'scrub':
      return { top: L.top || '#36a3a6', bottom: L.top || '#36a3a6', shoe: '#f2f2f2', sleeve: 'short', vneck: true, pocket: true };
    case 'gold':
      return { top: '#fff1cb', bottom: '#2e3a5c', shoe: '#6b3f22', sleeve: 'long', coat: '#fff1cb', inner: '#ffffff', trim: '#e2ab27', bow: '#d8443c', steth: true };
    case 'nurse':
      return { top: '#f5a8c1', bottom: '#f5a8c1', shoe: '#ffffff', sleeve: 'short', vneck: true, pocket: true };
    case 'scrubv':
      return { top: '#8a6bbf', bottom: '#8a6bbf', shoe: '#f2f2f2', sleeve: 'short', vneck: true, pocket: true };
    case 'scrubp':
      return { top: '#e98aa8', bottom: '#e98aa8', shoe: '#ffffff', sleeve: 'short', vneck: true, pocket: true };
    case 'batik':
      return { top: '#8a4b2a', bottom: '#2f3242', shoe: '#3a2a2a', sleeve: 'long', motif: '#e7c07a', collar: '#6e3a20' };
    case 'jaket':
      return { top: '#2f3a66', bottom: '#2f3242', shoe: '#2e2a33', sleeve: 'long', coat: '#34427a', inner: '#ffffff', steth: true, zip: '#c9d3ea' };
    case 'dress':
      return { top: L.top || '#d96b8a', bottom: L.top || '#d96b8a', shoe: L.shoe || '#5a3a2a', sleeve: 'short', dress: true };
    case 'hoodie':
      return { top: L.top || '#6c8f5a', bottom: L.bottom || '#3b3f52', shoe: L.shoe || '#e8e8e8', sleeve: 'long', hood: true };
    default:
      return { top: L.top || '#e8784a', bottom: L.bottom || '#3f5a8c', shoe: L.shoe || '#f2f2f2', sleeve: L.sleeve || 'short', stripe: L.stripe };
  }
}

function charPalette(L) {
  let skin = L.skin || SKIN_TONES[1];
  if (L.sick === 'poison') skin = mixHex(skin, '#9ccf8a', 0.38);
  else if (L.sick === 'tired') skin = mixHex(skin, '#c9c4d8', 0.22);
  else if (L.sick === 'fever') skin = mixHex(skin, '#ff9a8a', 0.16);
  const hair = L.hair || HAIR_COLORS[0];
  return {
    skin,
    skinD: shade(skin, -0.15),
    hair,
    hairH: shade(hair, 0.28),
    hairD: shade(hair, -0.28),
    eye: '#2b2233',
    blush: L.sick === 'fever' ? '#ff5d6c' : '#f39aa8',
    mouth: '#a8485a',
  };
}

function drawCharSprite(ctx, L, dir, frame, pose) {
  const R = (x, y, w, h, c) => {
    if (w > 0 && h > 0) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    }
  };
  const p = charPalette(L);
  const O = outfitStyle(L);
  if (dir === 'left') drawCharSide(R, L, p, O, frame, pose);
  else drawCharFront(R, L, p, O, frame, pose, dir === 'up');
}

/* ---------- Tampak depan / belakang ---------- */
function drawCharFront(R, L, p, O, frame, pose, back) {
  const kid = L.build === 'child';
  const legH = kid ? 3 : 5;
  const torsoH = kid ? 5 : 7;
  const bob = frame === 1 || frame === 3 || frame === 4 ? 1 : 0;
  const shoeY = 25;
  const legY = shoeY - legH;
  const tY = legY - torsoH + bob;
  const hy = legY - torsoH - 10 + bob;
  const top = O.top;
  const topD = shade(top, -0.17);
  const topH = shade(top, 0.2);
  const bot = O.bottom;
  const botD = shade(bot, -0.22);
  const shoe = O.shoe;
  const shoeD = shade(shoe, -0.28);
  const sit = pose === 'sit';
  const stretch = frame === 6 && !back;

  /* --- kaki --- */
  if (sit) {
    R(5, legY, 8, 2, O.dress ? top : bot);
    R(5, legY + 1, 8, 1, O.dress ? topD : botD);
    R(5, legY + 2, 3, 2, O.dress ? p.skin : bot);
    R(10, legY + 2, 3, 2, O.dress ? p.skin : bot);
    R(4, legY + 4, 4, 1, shoe);
    R(10, legY + 4, 4, 1, shoe);
  } else {
    const liftL = frame === 1 ? 1 : 0;
    const liftR = frame === 3 ? 1 : 0;
    const legCol = O.dress ? p.skin : bot;
    const legColD = O.dress ? p.skinD : botD;
    R(5, legY, 3, legH - liftL, legCol);
    R(7, legY, 1, legH - liftL, legColD);
    R(10, legY, 3, legH - liftR, legCol);
    R(10, legY, 1, legH - liftR, legColD);
    if (O.dots) {
      R(6, legY + 1, 1, 1, O.dots);
      R(11, legY + 2, 1, 1, O.dots);
      R(5, legY + 3, 1, 1, O.dots);
    }
    if (O.slipper) {
      R(4, shoeY + 1 - liftL, 4, 1, shoe);
      R(10, shoeY + 1 - liftR, 4, 1, shoe);
      R(5, shoeY - liftL, 2, 1, p.skin);
      R(11, shoeY - liftR, 2, 1, p.skin);
    } else {
      R(4, shoeY - liftL, 4, 2, shoe);
      R(4, shoeY + 1 - liftL, 4, 1, shoeD);
      R(10, shoeY - liftR, 4, 2, shoe);
      R(10, shoeY + 1 - liftR, 4, 1, shoeD);
    }
  }

  /* --- badan --- */
  R(5, tY, 8, torsoH, top);
  R(12, tY, 1, torsoH, topD);
  R(5, tY, 1, torsoH, topH);
  R(5, tY + torsoH - 1, 8, 1, topD);
  if (O.dress && !sit) {
    R(4, legY, 10, 3, top);
    R(12, legY, 2, 3, topD);
    R(4, legY + 2, 10, 1, topD);
  }
  if (O.stripe) {
    R(5, tY + 3, 8, 1, O.stripe);
    if (torsoH > 5) R(5, tY + 5, 8, 1, O.stripe);
  }
  if (O.dots) {
    R(6, tY + 1, 1, 1, O.dots);
    R(10, tY + 2, 1, 1, O.dots);
    R(8, tY + 4, 1, 1, O.dots);
    R(11, tY + 5, 1, 1, O.dots);
    R(6, tY + 5, 1, 1, O.dots);
  }
  if (O.motif) {
    // motif batik (kawung mini) — selang-seling titik emas
    for (let yy = 1; yy < torsoH - 1; yy += 2) {
      for (let xx = 6 + (yy % 4 === 1 ? 0 : 1); xx < 12; xx += 2) R(xx, tY + yy, 1, 1, O.motif);
    }
    R(5, tY + torsoH - 1, 8, 1, O.collar);
    if (!back) {
      R(7, tY, 1, 2, O.collar);
      R(10, tY, 1, 2, O.collar);
      R(8, tY + 2, 2, torsoH - 3, shade(top, -0.08));
    }
  }
  if (L.preg && !back && !O.coat) {
    // perut membuncit (tampak depan: sorotan bulat & bayangan bawah)
    const by = tY + torsoH - 4;
    R(6, by, 6, 3, topH);
    R(7, by - 1, 4, 1, topH);
    R(11, by, 1, 3, topD);
    R(6, by + 3, 6, 1, topD);
  }
  if (O.hood && back) {
    R(6, tY, 6, 3, topD);
    R(7, tY + 1, 4, 1, shade(top, -0.3));
  }
  if (!back) {
    R(8, tY, 2, 1, p.skinD);
    if (O.vneck) {
      R(8, tY, 2, 2, p.skin);
      R(8, tY + 2, 2, 1, topD);
    }
    if (O.pocket) {
      R(6, tY + 3, 2, 2, topD);
      R(6, tY + 3, 2, 1, shade(top, -0.3));
    }
    if (O.hood) {
      R(6, tY, 2, 1, topD);
      R(10, tY, 2, 1, topD);
      R(7, tY + 1, 1, 3, '#f4f0e8');
      R(10, tY + 1, 1, 3, '#f4f0e8');
    }
  }
  /* jas (dokter / profesor) */
  if (O.coat) {
    const c = O.coat;
    const cD = shade(c, -0.14);
    const tail = sit ? 1 : 3;
    if (!back) {
      R(8, tY, 2, torsoH, O.inner);
      if (O.tie) {
        R(8, tY + 1, 2, 3, O.tie);
        R(8, tY + 1, 2, 1, shade(O.tie, 0.2));
      }
      R(5, tY, 3, torsoH + tail, c);
      R(10, tY, 3, torsoH + tail, c);
      R(12, tY, 1, torsoH + tail, cD);
      R(7, tY, 1, 2, cD);
      R(10, tY, 1, 2, cD);
      R(5, tY + torsoH + tail - 1, 3, 1, cD);
      R(10, tY + torsoH + tail - 1, 3, 1, cD);
      R(6, tY + 4, 2, 1, cD);
      R(11, tY + 2, 1, 2, '#4d7fd6');
      if (O.trim) {
        R(7, tY, 1, torsoH + tail, O.trim);
        R(10, tY, 1, torsoH + tail, O.trim);
        R(5, tY + torsoH + tail - 1, 3, 1, O.trim);
        R(10, tY + torsoH + tail - 1, 3, 1, O.trim);
        R(11, tY + 3, 1, 1, O.trim);
        R(11, tY + 5, 1, 1, O.trim);
      }
      if (O.bow) {
        R(7, tY, 4, 1, O.bow);
        R(8, tY, 2, 1, shade(O.bow, -0.3));
      }
      if (O.zip) {
        // jaket tertutup: panel depan menyatu + ritsleting
        R(7, tY + 2, 4, torsoH + tail - 2, c);
        R(8, tY + 2, 1, torsoH + tail - 3, O.zip);
        R(7, tY + torsoH + tail - 1, 4, 1, cD);
      }
      if (O.steth) {
        R(6, tY, 1, 3, '#55606e');
        R(11, tY, 1, 2, '#55606e');
        R(6, tY + 3, 2, 1, '#55606e');
        R(7, tY + 4, 2, 2, '#c7d0da');
        R(7, tY + 4, 1, 1, '#ffffff');
      }
    } else {
      R(5, tY, 8, torsoH + tail, c);
      R(12, tY, 1, torsoH + tail, cD);
      R(8, tY + 3, 2, torsoH + tail - 3, cD);
      R(5, tY + torsoH + tail - 1, 8, 1, cD);
      if (O.trim) R(5, tY + torsoH + tail - 1, 8, 1, O.trim);
    }
  }

  /* --- lengan --- */
  const armRows = torsoH - 2;
  const sleeveCol = O.coat || top;
  const drawArm = (x, ext, outer) => {
    const sleeveRows = O.sleeve === 'long' || O.coat ? armRows + ext : Math.min(2, armRows);
    R(x, tY, 2, armRows + ext, p.skin);
    R(x, tY, 2, sleeveRows, sleeveCol);
    R(outer, tY, 1, sleeveRows, shade(sleeveCol, -0.18));
    if (O.trim && sleeveRows > 2) R(x, tY + sleeveRows - 1, 2, 1, O.trim);
    if (O.dots && sleeveRows > 2) R(x, tY + 2, 1, 1, O.dots);
    R(x, tY + armRows + ext, 2, 2, p.skin);
    R(outer, tY + armRows + ext, 1, 2, p.skinD);
  };
  const swingL = frame === 1 ? 1 : 0;
  const swingR = frame === 3 ? 1 : 0;
  // menggeliat: kedua lengan terangkat di samping kepala (digambar setelah rambut)
  const longS = O.sleeve === 'long' || O.coat;
  const raise = (x, sx) => {
    R(sx, tY, 2, 2, sleeveCol);
    R(x, hy + 1, 2, tY - hy, longS ? sleeveCol : p.skin);
    if (!longS) R(x, tY - 2, 2, 2, sleeveCol);
    R(x + (x < 9 ? 1 : 0), hy + 1, 1, tY - hy, shade(longS ? sleeveCol : p.skin, -0.15));
    R(x, hy - 1, 2, 2, p.skin);
  };
  if (stretch) {
    /* lengan digambar di bawah */
  } else if (L.sling && !back) {
    drawArm(13, swingR, 14);
    R(3, tY, 2, 2, sleeveCol);
    R(4, tY + 2, 6, 3, '#ffffff');
    R(4, tY + 4, 6, 1, '#d6dde6');
    R(9, tY + 1, 1, 2, '#ffffff');
    R(5, tY + 2, 2, 2, p.skin);
  } else {
    drawArm(3, swingL, 3);
    drawArm(13, swingR, 14);
  }
  if (L.cane && !stretch) {
    // tongkat lansia di tangan kanan (sisi kanan layar saat menghadap depan)
    const cx = back ? 2 : 15;
    const top0 = tY + armRows + (back ? swingL : swingR);
    R(cx, top0, 1, shoeY + 2 - top0, '#8a5a32');
    R(back ? 2 : 14, top0 - 1, 2, 1, '#6e4426');
    R(cx, shoeY + 1, 1, 1, '#3a2a22');
  }

  /* --- kepala --- */
  R(5, hy, 8, 1, p.skin);
  R(4, hy + 1, 10, 8, p.skin);
  R(5, hy + 9, 8, 1, p.skin);
  R(13, hy + 2, 1, 6, p.skinD);
  R(6, hy + 9, 6, 1, p.skinD);
  if (!back) drawFace(R, L, p, hy, frame);
  if (!back) drawBeard(R, L, p, hy, 'F');
  drawHair(R, L, p, hy, back ? 'B' : 'F', tY, torsoH);
  if (!back) drawMask(R, L, p, hy, 'F');
  drawHeadAcc(R, L, p, hy, back ? 'B' : 'F');
  if (stretch) {
    raise(2, 3);
    raise(14, 13);
  }
}

/* ---------- Kumis / jenggot & masker ---------- */
function drawBeard(R, L, p, hy, view) {
  if (!L.beard) return;
  const ey = hy + 5;
  const c = p.hair;
  const cD = p.hairD;
  if (view === 'F') {
    R(7, ey + 2, 4, 1, c);
    R(7, ey + 2, 1, 1, cD);
    R(10, ey + 2, 1, 1, cD);
    if (L.beard === 'jenggot') {
      R(5, ey + 3, 2, 2, c);
      R(11, ey + 3, 2, 2, c);
      R(6, ey + 4, 6, 2, c);
      R(7, ey + 5, 4, 1, cD);
      R(12, ey + 3, 1, 2, cD);
      R(8, ey + 3, 2, 1, p.mouth);
    }
  } else {
    R(4, ey + 2, 3, 1, c);
    if (L.beard === 'jenggot') {
      R(5, ey + 4, 5, 2, c);
      R(4, ey + 4, 1, 1, c);
      R(6, ey + 5, 3, 1, cD);
      R(9, ey + 3, 1, 2, c);
    }
  }
}

function drawMask(R, L, p, hy, view) {
  if (!L.mask) return;
  const ey = hy + 5;
  const m = '#a9d8f5';
  const mD = '#82b9e0';
  const strap = '#eef7fc';
  if (view === 'F') {
    R(5, ey + 2, 8, 3, m);
    R(5, ey + 3, 8, 1, mD);
    R(6, ey + 2, 6, 1, '#c8e8fb');
    R(4, ey + 1, 1, 2, strap);
    R(13, ey + 1, 1, 2, strap);
  } else {
    R(4, ey + 2, 4, 3, m);
    R(4, ey + 3, 4, 1, mD);
    R(8, ey + 1, 3, 1, strap);
  }
}

function drawFace(R, L, p, hy, frame) {
  const ey = hy + 5;
  const mood = L.mood || '';
  const blink = frame === 5 || frame === 6;
  if (frame === 6) {
    // menguap sambil menggeliat
    R(6, ey + 1, 2, 1, p.eye);
    R(10, ey + 1, 2, 1, p.eye);
    R(8, ey + 2, 2, 3, '#7a2a3a');
    R(8, ey + 4, 2, 1, '#e8737f');
    R(5, ey + 2, 1, 1, p.blush);
    R(12, ey + 2, 1, 1, p.blush);
    return;
  }
  if (mood === 'happy') {
    R(6, ey, 2, 1, p.eye);
    R(10, ey, 2, 1, p.eye);
    R(5, ey + 1, 1, 1, p.eye);
    R(9, ey + 1, 1, 1, p.eye);
    R(8, ey + 1, 1, 1, p.eye);
    R(12, ey + 1, 1, 1, p.eye);
    R(7, ey + 3, 4, 1, p.mouth);
    R(8, ey + 4, 2, 1, '#e8737f');
    R(5, ey + 2, 2, 1, p.blush);
    R(11, ey + 2, 2, 1, p.blush);
    return;
  }
  if (mood === 'angry') {
    R(5, ey - 1, 2, 1, p.eye);
    R(7, ey, 1, 1, p.eye);
    R(11, ey - 1, 2, 1, p.eye);
    R(10, ey, 1, 1, p.eye);
    R(6, ey + 1, 2, 1, p.eye);
    R(10, ey + 1, 2, 1, p.eye);
    R(7, ey + 3, 4, 1, p.mouth);
    R(7, ey + 2, 1, 1, p.mouth);
    R(10, ey + 2, 1, 1, p.mouth);
    return;
  }
  if (blink || L.sick === 'tired') {
    R(6, ey + 1, 2, 1, p.eye);
    R(10, ey + 1, 2, 1, p.eye);
    if (L.sick === 'tired') {
      R(6, ey + 2, 2, 1, shade(p.skin, -0.25));
      R(10, ey + 2, 2, 1, shade(p.skin, -0.25));
    }
  } else {
    R(6, ey, 2, 2, p.eye);
    R(10, ey, 2, 2, p.eye);
    R(6, ey, 1, 1, '#ffffff');
    R(10, ey, 1, 1, '#ffffff');
  }
  R(5, ey + 2, 1, 1, p.blush);
  R(12, ey + 2, 1, 1, p.blush);
  if (L.sick === 'fever') {
    R(5, ey + 2, 2, 1, p.blush);
    R(11, ey + 2, 2, 1, p.blush);
    R(13, hy + 2, 1, 2, '#7cc8ff');
  }
  if (L.sick === 'flu') R(8, ey + 2, 2, 1, '#ff7f8c');
  if (L.sick === 'poison') {
    R(7, ey + 3, 1, 1, p.mouth);
    R(8, ey + 4, 2, 1, p.mouth);
    R(10, ey + 3, 1, 1, p.mouth);
  } else if (L.sick) {
    R(8, ey + 3, 2, 1, p.mouth);
    R(8, ey + 4, 2, 1, shade(p.mouth, 0.3));
  } else {
    R(8, ey + 3, 2, 1, p.mouth);
  }
}

function drawHair(R, L, p, hy, view, tY, torsoH) {
  const st = L.hairStyle || 'pendek';
  const h = p.hair;
  const hH = p.hairH;
  const hD = p.hairD;
  if (st === 'hijab') {
    if (view === 'F') {
      R(5, hy - 1, 8, 1, h);
      R(4, hy, 10, 1, h);
      R(3, hy + 1, 12, 3, h);
      R(3, hy + 4, 2, 6, h);
      R(13, hy + 4, 2, 6, h);
      R(4, hy + 9, 10, 1, h);
      R(3, hy + 10, 12, 3, h);
      R(5, hy + 3, 8, 1, hD);
      R(5, hy + 1, 3, 1, hH);
      R(4, hy + 2, 1, 2, hH);
      R(14, hy + 3, 1, 7, hD);
      R(5, hy + 9, 8, 1, hD);
      R(3, hy + 12, 12, 1, hD);
    } else if (view === 'B') {
      R(5, hy - 1, 8, 1, h);
      R(4, hy, 10, 1, h);
      R(3, hy + 1, 12, 13, h);
      R(13, hy + 2, 1, 11, hD);
      R(5, hy + 1, 3, 1, hH);
      R(3, hy + 13, 12, 1, hD);
    } else {
      R(6, hy - 1, 7, 1, h);
      R(5, hy, 9, 1, h);
      R(4, hy + 1, 11, 4, h);
      R(9, hy + 5, 6, 5, h);
      R(4, hy + 9, 6, 2, h);
      R(8, hy + 9, 6, 6, h);
      R(13, hy + 4, 1, 9, hD);
      R(6, hy + 1, 3, 1, hH);
      R(5, hy + 4, 4, 1, hD);
    }
    return;
  }
  if (st === 'ikal') {
    // ikal bervolume
    if (view === 'F') {
      R(5, hy - 2, 8, 1, h);
      R(3, hy - 1, 12, 1, h);
      R(2, hy, 14, 4, h);
      R(2, hy + 4, 3, 4, h);
      R(13, hy + 4, 3, 4, h);
      R(5, hy + 4, 1, 1, h);
      R(8, hy + 4, 2, 1, h);
      R(12, hy + 4, 1, 1, h);
      for (let i = 0; i < 6; i++) R(3 + i * 2, hy - 1 + (i % 2), 1, 1, hH);
      for (let i = 0; i < 6; i++) R(4 + i * 2, hy + 2 + (i % 2), 1, 1, hD);
      R(2, hy + 6, 1, 2, hD);
      R(15, hy + 1, 1, 7, hD);
      R(3, hy + 5, 1, 1, hH);
    } else if (view === 'B') {
      R(5, hy - 2, 8, 1, h);
      R(3, hy - 1, 12, 1, h);
      R(2, hy, 14, 9, h);
      R(3, hy + 9, 12, 1, hD);
      for (let i = 0; i < 6; i++) R(3 + i * 2, hy + (i % 2), 1, 1, hH);
      for (let i = 0; i < 6; i++) R(4 + i * 2, hy + 4 + (i % 2), 1, 1, hD);
      for (let i = 0; i < 5; i++) R(5 + i * 2, hy + 7 + (i % 2), 1, 1, hD);
      R(15, hy + 1, 1, 8, hD);
    } else {
      R(5, hy - 2, 7, 1, h);
      R(4, hy - 1, 10, 1, h);
      R(3, hy, 12, 4, h);
      R(9, hy + 4, 7, 5, h);
      R(4, hy + 4, 2, 1, h);
      R(10, hy + 9, 5, 1, hD);
      for (let i = 0; i < 5; i++) R(4 + i * 2, hy - 1 + (i % 2), 1, 1, hH);
      for (let i = 0; i < 4; i++) R(10 + i, hy + 5 + (i % 2) * 2, 1, 1, hD);
      R(15, hy + 1, 1, 7, hD);
    }
    return;
  }
  if (st === 'poni') {
    // bob berponi rata
    if (view === 'F') {
      R(5, hy - 1, 8, 1, h);
      R(4, hy, 10, 1, h);
      R(3, hy + 1, 12, 4, h);
      R(3, hy + 5, 2, 5, h);
      R(13, hy + 5, 2, 5, h);
      R(3, hy + 9, 2, 1, hD);
      R(13, hy + 9, 2, 1, hD);
      R(6, hy, 3, 1, hH);
      R(4, hy + 1, 4, 1, hH);
      R(14, hy + 1, 1, 9, hD);
      R(11, hy + 4, 3, 1, hD);
    } else if (view === 'B') {
      R(5, hy - 1, 8, 1, h);
      R(4, hy, 10, 1, h);
      R(3, hy + 1, 12, 9, h);
      R(3, hy + 10, 12, 1, hD);
      R(6, hy, 3, 1, hH);
      R(4, hy + 1, 3, 2, hH);
      R(13, hy + 2, 2, 8, hD);
    } else {
      R(6, hy - 1, 7, 1, h);
      R(5, hy, 9, 1, h);
      R(4, hy + 1, 11, 4, h);
      R(9, hy + 5, 6, 5, h);
      R(9, hy + 10, 6, 1, hD);
      R(6, hy, 3, 1, hH);
      R(5, hy + 1, 2, 1, hH);
      R(14, hy + 2, 1, 8, hD);
    }
    return;
  }
  if (st === 'cepak') {
    // potongan cepak tipis bertekstur
    if (view === 'F') {
      R(5, hy - 1, 8, 1, h);
      R(4, hy, 10, 2, h);
      R(4, hy + 2, 1, 2, h);
      R(13, hy + 2, 1, 2, h);
      R(6, hy, 1, 1, hH);
      R(9, hy - 1, 1, 1, hH);
      R(11, hy + 1, 1, 1, hD);
      R(7, hy + 1, 1, 1, hD);
      R(13, hy + 1, 1, 1, hD);
    } else if (view === 'B') {
      R(5, hy - 1, 8, 1, h);
      R(4, hy, 10, 6, h);
      R(4, hy + 6, 10, 1, hD);
      for (let i = 0; i < 4; i++) R(5 + i * 2, hy + 2 + (i % 2) * 2, 1, 1, hD);
      R(6, hy, 2, 1, hH);
    } else {
      R(6, hy - 1, 7, 1, h);
      R(5, hy, 9, 2, h);
      R(10, hy + 2, 4, 4, h);
      R(13, hy + 2, 1, 4, hD);
      R(6, hy, 2, 1, hH);
      R(11, hy + 3, 1, 1, hD);
    }
    return;
  }
  if (view === 'F') {
    if (st === 'botak') {
      R(3, hy + 2, 2, 5, h);
      R(13, hy + 2, 2, 5, h);
      R(6, hy, 6, 1, hH);
      return;
    }
    if (st === 'panjang') {
      R(2, hy + 3, 2, 12, h);
      R(14, hy + 3, 2, 12, h);
      R(2, hy + 14, 2, 1, hD);
      R(14, hy + 14, 2, 1, hD);
      R(15, hy + 4, 1, 10, hD);
    }
    R(5, hy - 1, 8, 1, h);
    R(4, hy, 10, 1, h);
    R(3, hy + 1, 12, 3, h);
    R(3, hy + 4, 3, 1, h);
    R(7, hy + 4, 2, 1, h);
    R(10, hy + 4, 5, 1, h);
    R(3, hy + 4, 1, 3, h);
    R(14, hy + 4, 1, 3, h);
    R(6, hy, 3, 1, hH);
    R(4, hy + 1, 3, 1, hH);
    R(12, hy + 2, 2, 2, hD);
    R(14, hy + 1, 1, 6, hD);
    if (st === 'cepol') {
      R(7, hy - 4, 4, 3, h);
      R(6, hy - 3, 6, 2, h);
      R(7, hy - 4, 2, 1, hH);
      R(10, hy - 2, 2, 1, hD);
    }
    if (st === 'jabrik') {
      R(4, hy - 2, 1, 2, h);
      R(7, hy - 3, 2, 3, h);
      R(11, hy - 2, 2, 2, h);
      R(13, hy - 1, 1, 1, h);
      R(7, hy - 3, 1, 1, hH);
      R(5, hy + 5, 1, 1, h);
      R(12, hy + 5, 1, 1, h);
    }
  } else if (view === 'B') {
    if (st === 'botak') {
      R(3, hy + 2, 12, 5, h);
      R(5, hy + 1, 8, 1, shade(p.skin, 0.1));
      return;
    }
    R(5, hy - 1, 8, 1, h);
    R(4, hy, 10, 1, h);
    R(3, hy + 1, 12, 8, h);
    R(4, hy + 9, 10, 1, hD);
    R(6, hy, 3, 1, hH);
    R(4, hy + 1, 3, 2, hH);
    R(13, hy + 2, 2, 6, hD);
    if (st === 'panjang') {
      R(3, hy + 9, 12, 6, h);
      R(13, hy + 9, 2, 6, hD);
      R(4, hy + 15, 10, 1, hD);
    }
    if (st === 'cepol') {
      R(7, hy - 4, 4, 3, h);
      R(6, hy - 3, 6, 2, h);
      R(7, hy - 4, 2, 1, hH);
    }
    if (st === 'jabrik') {
      R(4, hy - 2, 1, 2, h);
      R(7, hy - 3, 2, 3, h);
      R(11, hy - 2, 2, 2, h);
      R(13, hy - 1, 1, 1, h);
    }
  } else {
    /* samping (menghadap kiri), kepala x 5..13 */
    if (st === 'botak') {
      R(10, hy + 2, 4, 5, h);
      return;
    }
    R(6, hy - 1, 7, 1, h);
    R(5, hy, 9, 1, h);
    R(4, hy + 1, 11, 3, h);
    R(4, hy + 4, 3, 1, h);
    R(10, hy + 4, 5, 5, h);
    R(11, hy + 9, 3, 1, hD);
    R(6, hy, 3, 1, hH);
    R(5, hy + 1, 2, 1, hH);
    R(13, hy + 2, 2, 6, hD);
    R(10, hy + 5, 1, 2, p.skinD);
    if (st === 'panjang') {
      R(10, hy + 9, 5, 7, h);
      R(13, hy + 9, 2, 7, hD);
    }
    if (st === 'cepol') {
      R(11, hy - 3, 4, 3, h);
      R(10, hy - 2, 6, 2, h);
      R(11, hy - 3, 2, 1, hH);
    }
    if (st === 'jabrik') {
      R(6, hy - 3, 2, 2, h);
      R(9, hy - 3, 2, 2, h);
      R(12, hy - 2, 2, 2, h);
      R(3, hy + 2, 1, 2, h);
    }
  }
  if (st === 'kuncir') {
    // kuncir kuda + ikat rambut merah
    const tie = '#e5484d';
    if (view === 'F') {
      R(14, hy + 5, 2, 5, h);
      R(15, hy + 5, 1, 5, hD);
      R(14, hy + 10, 1, 1, hD);
      R(14, hy + 4, 2, 1, tie);
    } else if (view === 'B') {
      R(7, hy + 2, 4, 2, tie);
      R(7, hy + 9, 4, 3, h);
      R(8, hy + 12, 2, 3, h);
      R(10, hy + 9, 1, 3, hD);
      R(9, hy + 12, 1, 3, hD);
      R(8, hy + 15, 1, 1, hD);
    } else {
      R(13, hy + 2, 2, 2, tie);
      R(14, hy + 4, 2, 6, h);
      R(15, hy + 4, 1, 6, hD);
      R(14, hy + 10, 1, 2, hD);
    }
  }
}

function drawHeadAcc(R, L, p, hy, view) {
  if (L.glasses && view !== 'B') {
    const fc = '#7d5f3a';
    const lens = '#d8f0ff';
    if (view === 'F') {
      R(5, hy + 4, 3, 1, fc);
      R(10, hy + 4, 3, 1, fc);
      R(5, hy + 5, 1, 2, fc);
      R(12, hy + 5, 1, 2, fc);
      R(8, hy + 5, 2, 1, fc);
      R(5, hy + 7, 3, 1, fc);
      R(10, hy + 7, 3, 1, fc);
      R(7, hy + 6, 1, 1, lens);
      R(11, hy + 6, 1, 1, lens);
    } else {
      R(5, hy + 4, 3, 1, fc);
      R(5, hy + 7, 3, 1, fc);
      R(5, hy + 5, 1, 2, fc);
      R(8, hy + 5, 3, 1, fc);
    }
  }
  if (L.hat === 'medcap') {
    const w = '#ffffff';
    const wd = '#d9e1ea';
    if (view === 'F' || view === 'B') {
      R(4, hy - 2, 10, 3, w);
      R(3, hy + 1, 12, 1, wd);
      R(12, hy - 1, 2, 2, wd);
      if (view === 'F') {
        R(8, hy - 2, 2, 3, '#e5484d');
        R(7, hy - 1, 4, 1, '#e5484d');
      }
    } else {
      R(5, hy - 2, 9, 3, w);
      R(4, hy + 1, 11, 1, wd);
      R(9, hy - 2, 2, 3, '#e5484d');
      R(8, hy - 1, 4, 1, '#e5484d');
    }
  } else if (L.hat === 'surgcap') {
    // topi bedah bermotif (bouffant)
    const c = '#3fb6b0';
    const cD = '#2a8f8a';
    const dot = '#ffe27a';
    if (view === 'F') {
      R(5, hy - 2, 8, 1, c);
      R(4, hy - 1, 10, 3, c);
      R(3, hy + 2, 12, 1, cD);
      R(13, hy - 1, 1, 3, cD);
      R(6, hy - 1, 1, 1, dot);
      R(9, hy, 1, 1, dot);
      R(12, hy - 1, 1, 1, dot);
      R(7, hy + 1, 1, 1, '#ff8fb5');
      R(11, hy + 1, 1, 1, '#ff8fb5');
    } else if (view === 'B') {
      R(5, hy - 2, 8, 1, c);
      R(4, hy - 1, 10, 5, c);
      R(4, hy + 4, 10, 1, cD);
      R(6, hy, 1, 1, dot);
      R(10, hy + 1, 1, 1, dot);
      R(8, hy + 3, 1, 1, '#ff8fb5');
      R(8, hy + 5, 2, 2, cD);
    } else {
      R(6, hy - 2, 7, 1, c);
      R(5, hy - 1, 10, 3, c);
      R(4, hy + 2, 11, 1, cD);
      R(10, hy + 3, 5, 2, c);
      R(7, hy - 1, 1, 1, dot);
      R(11, hy, 1, 1, dot);
      R(13, hy + 3, 1, 1, '#ff8fb5');
    }
  } else if (L.hat === 'headmirror') {
    if (view === 'F') {
      R(3, hy + 2, 12, 1, '#4f5866');
      R(7, hy - 3, 4, 4, '#cfd9e3');
      R(6, hy - 2, 6, 2, '#cfd9e3');
      R(8, hy - 2, 2, 2, '#56636f');
      R(7, hy - 3, 1, 1, '#ffffff');
      R(11, hy - 2, 1, 2, '#8e9aa6');
    } else if (view === 'B') {
      R(3, hy + 2, 12, 1, '#4f5866');
    } else {
      R(4, hy + 2, 11, 1, '#4f5866');
      R(4, hy - 3, 3, 5, '#cfd9e3');
      R(5, hy - 2, 1, 3, '#56636f');
    }
  } else if (L.hat === 'nursecap') {
    if (view !== 'L') {
      R(5, hy - 3, 8, 3, '#ffffff');
      R(5, hy - 1, 8, 1, '#f5a8c1');
      if (view === 'F') {
        R(8, hy - 3, 2, 2, '#e5484d');
      }
    } else {
      R(6, hy - 3, 7, 3, '#ffffff');
      R(6, hy - 1, 7, 1, '#f5a8c1');
    }
  }
}

/* ---------- Tampak samping (menghadap kiri) ---------- */
function drawCharSide(R, L, p, O, frame, pose) {
  const kid = L.build === 'child';
  const legH = kid ? 3 : 5;
  const torsoH = kid ? 5 : 7;
  const bob = frame === 1 || frame === 3 || frame === 4 ? 1 : 0;
  const shoeY = 25;
  const legY = shoeY - legH;
  const tY = legY - torsoH + bob;
  const hy = legY - torsoH - 10 + bob;
  const top = O.top;
  const topD = shade(top, -0.17);
  const topH = shade(top, 0.2);
  const bot = O.bottom;
  const botD = shade(bot, -0.22);
  const shoe = O.shoe;
  const legCol = O.dress ? p.skin : bot;
  const legColD = O.dress ? p.skinD : botD;

  /* kaki */
  if (frame === 1 || frame === 3) {
    const nearFront = frame === 1;
    const front = nearFront ? legCol : legColD;
    const backc = nearFront ? legColD : legCol;
    // kaki belakang
    R(10, legY, 2, 2, backc);
    R(11, legY + 2, 2, legH - 2, backc);
    R(11, shoeY - 1, 3, 2, shade(shoe, -0.2));
    // kaki depan
    R(7, legY, 2, 2, front);
    R(6, legY + 2, 2, legH - 2, front);
    R(4, shoeY - 1, 4, 2, shoe);
    R(4, shoeY, 4, 1, shade(shoe, -0.25));
  } else {
    R(9, legY, 2, legH, legColD);
    R(7, legY, 2, legH, legCol);
    if (O.slipper) {
      R(6, shoeY + 1, 5, 1, shoe);
      R(7, shoeY, 2, 1, p.skin);
    } else {
      R(6, shoeY, 5, 2, shoe);
      R(6, shoeY + 1, 5, 1, shade(shoe, -0.25));
    }
  }
  if (O.dots) R(8, legY + 2, 1, 1, O.dots);

  /* badan */
  R(6, tY, 6, torsoH, top);
  R(6, tY, 1, torsoH, topH);
  R(11, tY, 1, torsoH, topD);
  R(6, tY + torsoH - 1, 6, 1, topD);
  if (O.dress) {
    R(5, legY, 8, 3, top);
    R(11, legY, 2, 3, topD);
    R(5, legY + 2, 8, 1, topD);
  }
  if (O.stripe) R(6, tY + 3, 6, 1, O.stripe);
  if (O.dots) {
    R(7, tY + 2, 1, 1, O.dots);
    R(10, tY + 4, 1, 1, O.dots);
  }
  if (O.vneck) R(6, tY, 2, 2, p.skin);
  if (O.hood) R(10, tY, 3, 3, topD);
  if (O.motif) {
    for (let yy = 1; yy < torsoH - 1; yy += 2) for (let xx = 7 + (yy % 4 === 1 ? 0 : 1); xx < 11; xx += 2) R(xx, tY + yy, 1, 1, O.motif);
    R(6, tY, 2, 1, O.collar);
  }
  if (L.preg && !O.coat) {
    // perut hamil menonjol ke depan
    const by = tY + torsoH - 5;
    R(4, by + 1, 2, 3, top);
    R(5, by, 1, 5, top);
    R(4, by + 1, 1, 1, topH);
    R(4, by + 3, 2, 1, topD);
    R(5, by + 4, 1, 1, topD);
  }
  if (O.coat) {
    const c = O.coat;
    const cD = shade(c, -0.14);
    const tail = 3;
    R(6, tY, 6, torsoH + tail, c);
    R(11, tY, 2, torsoH + tail, cD);
    R(6, tY, 1, torsoH, O.inner);
    if (O.trim) {
      R(7, tY, 1, torsoH + tail, O.trim);
      R(6, tY + torsoH + tail - 1, 7, 1, O.trim);
    } else R(6, tY + torsoH + tail - 1, 7, 1, cD);
    if (O.bow) R(5, tY, 2, 1, O.bow);
    if (O.steth) {
      R(7, tY, 1, 4, '#55606e');
      R(6, tY + 4, 2, 2, '#c7d0da');
    }
  }

  /* lengan (sisi dekat) */
  const armRows = torsoH - 2;
  const sleeveCol = O.coat || top;
  let ax = 8;
  let handX = 8;
  if (frame === 1) {
    ax = 7;
    handX = 6;
  } else if (frame === 3) {
    ax = 9;
    handX = 10;
  }
  const sleeveRows = O.sleeve === 'long' || O.coat ? armRows : Math.min(2, armRows);
  if (L.sling) {
    R(7, tY + 2, 4, 3, '#ffffff');
    R(7, tY + 4, 4, 1, '#d6dde6');
    R(7, tY + 2, 2, 2, p.skin);
  } else {
    R(ax, tY, 2, armRows, p.skin);
    R(ax, tY, 2, sleeveRows, sleeveCol);
    R(ax + 1, tY, 1, sleeveRows, shade(sleeveCol, -0.18));
    if (O.trim && sleeveRows > 2) R(ax, tY + sleeveRows - 1, 2, 1, O.trim);
    if (O.motif && sleeveRows > 2) R(ax, tY + 2, 1, 1, O.motif);
    R(handX, tY + armRows, 2, 2, p.skin);
  }
  if (L.cane) {
    const cx = Math.max(2, handX - 2);
    const top0 = tY + armRows + 1;
    R(cx, top0, 1, shoeY + 2 - top0, '#8a5a32');
    R(cx, top0 - 1, 3, 1, '#6e4426');
    R(cx, shoeY + 1, 1, 1, '#3a2a22');
  }

  /* kepala x 5..13 */
  R(6, hy, 7, 1, p.skin);
  R(5, hy + 1, 9, 8, p.skin);
  R(6, hy + 9, 7, 1, p.skin);
  R(4, hy + 6, 1, 1, p.skin);
  R(12, hy + 2, 2, 7, p.skinD);
  const ey = hy + 5;
  const mood = L.mood || '';
  if (mood === 'happy') {
    R(6, ey, 2, 1, p.eye);
    R(5, ey + 1, 1, 1, p.eye);
    R(5, ey + 3, 3, 1, p.mouth);
  } else if (mood === 'angry') {
    R(5, ey - 1, 3, 1, p.eye);
    R(6, ey + 1, 2, 1, p.eye);
    R(5, ey + 3, 2, 1, p.mouth);
  } else if (frame === 5 || L.sick === 'tired') {
    R(6, ey + 1, 2, 1, p.eye);
    R(5, ey + 3, 2, 1, p.mouth);
  } else {
    R(6, ey, 2, 2, p.eye);
    R(6, ey, 1, 1, '#ffffff');
    R(5, ey + 3, 2, 1, p.mouth);
  }
  R(8, ey + 2, 2, 1, p.blush);
  if (L.sick === 'fever') R(12, hy + 3, 1, 2, '#7cc8ff');
  if (L.sick === 'flu') R(4, ey + 1, 1, 2, '#ff7f8c');
  drawBeard(R, L, p, hy, 'L');
  drawHair(R, L, p, hy, 'L', tY, torsoH);
  drawMask(R, L, p, hy, 'L');
  drawHeadAcc(R, L, p, hy, 'L');
}

/* ---------- Cache sprite karakter ---------- */
function charLookKey(L) {
  return [L.skin, L.hair, L.hairStyle, L.outfit, L.top, L.bottom, L.shoe, L.stripe, L.glasses ? 1 : 0, L.hat || '', L.build || '', L.sick || '', L.mood || '', L.sling ? 1 : 0, L.mask ? 1 : 0, L.beard || '', L.preg ? 1 : 0, L.cane ? 1 : 0].join(',');
}

function getCharSprite(L, dir, frame, pose) {
  const flip = dir === 'right';
  const d = flip ? 'left' : dir;
  const key = 'C|' + CHAR_STYLE + '|' + charLookKey(L) + '|' + d + '|' + frame + '|' + (pose || '') + '|' + (flip ? 1 : 0);
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  if (SPRITE_CACHE.size > 3000) SPRITE_CACHE.clear();
  let cv = makeCanvas(CHAR_W, CHAR_H);
  // 5.12: gaya "chibi" baru (04b) atau gaya klasik
  if (CHAR_STYLE === 'chibi') {
    drawChibi(cv.getContext('2d'), L, d, GERAK_PEJAM[pose] ? 5 : pose && pose !== 'sit' ? 0 : frame, GERAK_DUDUK[pose] ? 'sit' : pose);
    if (pose) chibiGerak(cv.getContext('2d'), L, d, frame, pose);
  }
  else drawCharSprite(cv.getContext('2d'), L, d, frame, pose);
  polishOutline(cv, OUTLINE_COL, { rim: CHAR_STYLE === 'chibi' ? 0.08 : 0.1, low: 0, tint: CHAR_STYLE === 'chibi' ? 0.38 : 0.3 });
  if (flip) cv = flipCanvas(cv);
  s = { canvas: cv, ax: CHAR_AX, ay: CHAR_AY };
  SPRITE_CACHE.set(key, s);
  return s;
}

/** Kepala saja (untuk pasien yang berbaring di ranjang / dokter tidur). */
function getHeadSprite(L) {
  const key = 'H|' + CHAR_STYLE + '|' + charLookKey(L);
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  const full = getCharSprite(L, 'down', 0, '');
  const kid = L.build === 'child';
  const y0 = kid ? 4 : 0;
  const hh = CHAR_STYLE === 'chibi' ? 15 : 13;
  const cv = makeCanvas(CHAR_W, 15);
  cv.getContext('2d').drawImage(full.canvas, 0, y0, CHAR_W, hh, 0, 0, CHAR_W, hh);
  s = { canvas: cv };
  SPRITE_CACHE.set(key, s);
  return s;
}

/** Penampilan acak untuk pasien. */
function randomPatientLook(illness, rng) {
  const r = rng || Math.random;
  const pick = (a) => a[Math.floor(r() * a.length)];
  const kid = r() < 0.18;
  const elder = !kid && r() < 0.18;
  let style = pick(['pendek', 'pendek', 'panjang', 'cepol', 'jabrik', 'hijab', 'hijab', 'panjang']);
  let hair = pick(RAMBUT_WAJAR);
  if (style === 'hijab') hair = pick(['#4f7fbf', '#c45a7a', '#6c9a5a', '#e0a040', '#8a6bbf', '#3a3a4a', '#d96b5a', '#f0e6d2']);
  if (elder) {
    hair = pick(['#d8d8e0', '#bfbfc8', '#e9e9f2']);
    if (style !== 'hijab' && r() < 0.4) style = 'botak';
  }
  const tops = ['#e8784a', '#5aa0d8', '#7bbf6a', '#d65c7a', '#f0c050', '#9a7ad0', '#4fb8a8', '#e0e0e0', '#c75a4a', '#5a6ab8'];
  const bottoms = ['#3f5a8c', '#2f3242', '#6b4f3a', '#4a6a4a', '#7a7a88', '#2b4a7a'];
  const outfit = pick(['casual', 'casual', 'casual', 'dress', 'hoodie']);
  const look = {
    skin: pick(SKIN_TONES),
    hair,
    hairStyle: style,
    outfit: outfit === 'dress' && style === 'jabrik' ? 'casual' : outfit,
    top: pick(tops),
    bottom: pick(bottoms),
    shoe: pick(['#f2f2f2', '#3a2a2a', '#7a4a2a', '#d84a4a', '#3a5ab0']),
    stripe: r() < 0.25 ? '#ffffff' : undefined,
    glasses: r() < (elder ? 0.6 : 0.15),
    build: kid ? 'child' : 'adult',
  };
  const sickMap = { demam: 'fever', flu: 'flu', lelah: 'tired', racun: 'poison', patah: '' };
  look.sick = sickMap[illness] || '';
  if (illness === 'patah') look.sling = true;
  return look;
}
