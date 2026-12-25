/* ===================================================================
 * 04c — GERAK TAMBAHAN KARAKTER CHIBI
 *   Batuk, bersin, memegang tisu, memegang perut atau dada, menulis, mencuci tangan, memeriksa, dan berbicara.
 *   Digambar di atas sprite 18x30 yang sama (04b), jadi wajah, rambut, pakaian, dan topi tidak berubah.
 * =================================================================== */
/** Gerak yang dilakukan sambil duduk. */
const GERAK_DUDUK = { sit: 1, batuk: 1, bersin: 1, tisu: 1, lemas: 1, perut: 1, dada: 1, tripod: 1, tulis: 1, bicaraduduk: 1 };
/** Gerak dengan mata terpejam. */
const GERAK_PEJAM = { batuk: 1, bersin: 1, lemas: 1 };

function chibiGerak(ctx, L, dir, frame, pose) {
  const R = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const p = charPalette(L);
  const O = outfitStyle(L);
  const kid = L.build === 'child';
  const tY = kid ? 19 : 15;
  const tH = kid ? 4 : 6;
  const legY = kid ? 23 : 21;
  const muka = kid ? 4 : 0;
  const lengan = O.sleeve === 'long' ? O.coat || O.top : p.skin;
  const lengan2 = shade(lengan, -0.16);
  const goyang = frame % 2;
  const buka = '#6b2233';
  if (dir === 'up') return;
  if (dir === 'left') {
    if (GERAK_DUDUK[pose]) {
      // duduk tampak samping: paha ke depan, betis turun
      const kain = O.dress ? O.top : O.bottom;
      ctx.clearRect(0, legY, 18, 30 - legY);
      R(4, legY, 7, 1, kain);
      R(4, legY + 1, 7, 1, shade(kain, -0.24));
      R(4, legY + 2, 2, kid ? 1 : 2, O.dress ? p.skin : kain);
      R(2, legY + (kid ? 3 : 4), 4, 1, O.shoe);
      R(2, legY + (kid ? 4 : 5), 4, 1, shade(O.shoe, -0.3));
    }
    const tangan = (x, y, sx) => {
      R(sx, y, 9 - sx, 2, lengan2);
      R(x, y, 2, 2, p.skin);
    };
    if (pose === 'batuk' || pose === 'bersin' || pose === 'tisu') {
      R(4, tY, 4, 2, lengan2);
      R(3, muka + 13, 2, 2, lengan2);
      if (pose !== 'batuk') {
        R(1, muka + 10, 3, 3, '#ffffff');
        R(1, muka + 12, 3, 1, '#d6dde8');
      }
      R(2, muka + 12, 2, 2, p.skin);
    } else if (pose === 'perut' || pose === 'dada') tangan(4, pose === 'perut' ? tY + tH - 2 : tY + 1, 6);
    else if (pose === 'tulis') {
      tangan(3 - goyang, tY + 3, 5);
      R(3 - goyang, tY + 1, 1, 2, '#1653a4');
    } else if (pose === 'periksa' || pose === 'ambil') tangan(1 + goyang, tY + (pose === 'ambil' ? 0 : 2), 3 + goyang);
    else if (pose === 'cuci') {
      tangan(3, tY + 3, 5);
      R(3 + goyang, tY + 5, 1, 1, '#8fd6f2');
      R(4 - goyang, tY + 6, 1, 1, '#d8f4ff');
    } else if (pose === 'tripod') tangan(4, legY - 1, 6);
    if ((pose === 'bicara' || pose === 'bicaraduduk') && goyang) {
      R(3, muka + 12, 2, 1, buka);
      tangan(3, tY, 5);
    }
    return;
  }
  // tampak depan
  const lengkung = (x0, y0, x1, y1, x2, y2, c) => {
    R(x0, y0, 2, 2, c);
    R(x1, y1, 2, 2, c);
    R(x2, y2, 2, 2, p.skin);
  };
  if (pose === 'batuk') {
    R(8, muka + 12, 2, 2, buka);
    lengkung(4, tY + 2, 5, tY, 7, muka + 13, lengan);
    if (goyang) R(11, muka + 12, 1, 1, '#ffffff');
  } else if (pose === 'bersin' || pose === 'tisu') {
    lengkung(4, tY + 2, 5, tY, 6, muka + 13, lengan);
    R(6, muka + 10, 5, 3, '#ffffff');
    R(7, muka + 9, 3, 1, '#ffffff');
    R(6, muka + 12, 5, 1, '#d6dde8');
    R(7, muka + 13, 2, 1, p.skin);
  } else if (pose === 'perut' || pose === 'dada') {
    const y = pose === 'perut' ? tY + tH - 2 : tY + 1;
    R(4, y, 3, 1, lengan2);
    R(7, y, 2, 1, p.skin);
    R(7, y + 1, 2, 1, p.skinD);
    if (pose === 'perut') {
      R(11, y, 3, 1, lengan2);
      R(9, y, 2, 1, p.skin);
    }
  } else if (pose === 'tripod') {
    R(4, legY, 2, 1, p.skin);
    R(12, legY, 2, 1, p.skin);
    if (goyang) R(8, muka + 12, 2, 1, buka);
  } else if (pose === 'tulis') {
    R(6, tY + 4, 6, 1, '#fdf7da');
    R(6, tY + 5, 6, 1, '#e3d9b4');
    R(10 - goyang, tY + 3, 2, 1, p.skin);
    R(11 - goyang, tY + 1, 1, 2, '#1653a4');
  } else if (pose === 'cuci') {
    R(6, tY + 3, 2, 1, lengan2);
    R(10, tY + 3, 2, 1, lengan2);
    R(7, tY + 4, 4, 1, p.skin);
    R(8 + goyang, tY + 5, 1, 1, '#8fd6f2');
    R(9 - goyang, tY + 6, 1, 1, '#d8f4ff');
  } else if (pose === 'periksa' || pose === 'ambil') {
    const y = pose === 'ambil' ? tY - 1 : tY + 2;
    R(4, y, 3, 2, lengan2);
    R(7 + goyang, y, 2, 2, p.skin);
  } else if ((pose === 'bicara' || pose === 'bicaraduduk') && goyang) {
    R(8, muka + 12, 2, 2, buka);
    R(8, muka + 13, 2, 1, '#e2788a');
    R(2, tY, 2, 2, lengan2);
    R(1, tY - 2, 2, 2, p.skin);
  }
}
