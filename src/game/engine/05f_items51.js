/* ===================================================================
 * 05f — MEJA, KURSI & BENDA BARU (Pixel Clinic 5.1 / MedPro 5.12)
 *   Meja & kursi digambar ulang (kursi kantor, kursi tunggu bersambung,
 *   meja dokter berpanel, meja makan + kursi bersandaran, meja kopi,
 *   meja belajar + kursi, kursi goyang, meja rias, kursi sampling darah,
 *   kursi roda, meja siswa, meja posyandu) + benda baru untuk fitur 5.1:
 *   kursi dokter & kursi pasien, meja pewarnaan Gram, pojok bermain anak,
 *   papan penyuluhan, kotak saran, radio lobi, pot TOGA, banner pekan
 *   kesehatan. Metadata lama (harga, interaksi, titik duduk) dipertahankan.
 * =================================================================== */

/** Lingkaran di bidang a = konstan (menghadap kanan-bawah), mis. roda kursi. */
function frCircle(P, a, bc, zc, r, col) {
  for (let z = Math.ceil(zc - r); z < zc + r; z++) {
    const dz = z + 0.5 - zc;
    const hw = Math.sqrt(Math.max(0, r * r - dz * dz)) / 16;
    if (hw > 0.02) P.fr(bc - hw, bc + hw, a, z, z + 1, col);
  }
}

const CHROME = '#b9c1ca';
const CHROME_D = '#8a939e';

/** Kaki kursi/meja tipis di empat sudut. */
function legs5(P, a0, b0, a1, b1, z, s, col, colR) {
  for (const [a, b] of [[a0, b0], [a1 - s, b0], [a0, b1 - s], [a1 - s, b1 - s]]) P.box(a, b, a + s, b + s, 0, z, col, { right: colR || shade(col, -0.2) });
}

/* ---------------- KURSI KANTOR (menghadap meja: sandaran di depan) ---------------- */
function officeBase(P) {
  // kaki bintang + roda
  P.box(0.2, 0.47, 0.8, 0.53, 1, 2, '#33363f', { top: '#4a4e5a' });
  P.box(0.47, 0.2, 0.53, 0.8, 1, 2, '#33363f', { top: '#4a4e5a' });
  for (const [a, b] of [[0.17, 0.46], [0.75, 0.46], [0.46, 0.17], [0.46, 0.75]]) P.box(a, b, a + 0.08, b + 0.08, 0, 1, '#17181d');
  P.box(0.45, 0.45, 0.55, 0.55, 2, 9, CHROME, { right: CHROME_D });
}
ITEMS.chair_office.draw = function (P) {
  const c = '#3b4560';
  officeBase(P);
  P.box(0.2, 0.22, 0.8, 0.78, 9, 12, c, { top: '#56628a', right: '#2b3249', hl: true });
  P.top(0.28, 0.3, 0.72, 0.7, 12, '#5f6b94');
  // sandaran-tangan
  P.box(0.15, 0.3, 0.21, 0.66, 12, 17, '#2a2d36', { top: '#3d414c' });
  P.box(0.79, 0.3, 0.85, 0.66, 12, 17, '#2a2d36', { top: '#3d414c' });
  // penyangga & sandaran (tampak belakangnya)
  P.box(0.46, 0.66, 0.54, 0.76, 10, 15, '#2a2d36');
  P.box(0.24, 0.7, 0.76, 0.84, 14, 29, c, { top: '#56628a', right: '#2b3249' });
  P.fl(0.3, 0.7, 0.84, 17, 27, '#323a52');
  for (let z = 18; z < 27; z += 2) P.fl(0.32, 0.68, 0.84, z, z + 1, '#2a3146');
  P.fl(0.24, 0.76, 0.84, 28, 29, '#6a77a3');
};
ITEMS.chair_office.seat = undefined;

/* Kursi dokter: menghadap pemain (sandaran di belakang). */
defItem('chair_doc', {
  name: 'Kursi Dokter', cat: 'rs', w: 1, d: 1, h: 32, buyable: false, interact: 'sit', seat: [0.5, 0.5, 12],
  desc: 'Kursi kerja dokter yang empuk — duduk sejenak di sela pasien.',
  draw(P) {
    const c = '#2f3446';
    officeBase(P);
    // sandaran di belakang (bagian depannya terlihat: bantal berjahit)
    P.box(0.46, 0.18, 0.54, 0.28, 10, 15, '#24262e');
    P.box(0.22, 0.14, 0.78, 0.28, 13, 31, c, { top: '#4a5170', right: '#222636' });
    P.fl(0.28, 0.72, 0.28, 16, 29, '#3b4258');
    P.fl(0.28, 0.72, 0.28, 22, 23, '#2a2f40');
    P.fl(0.3, 0.7, 0.28, 28, 29, '#56607e');
    P.box(0.2, 0.22, 0.8, 0.8, 9, 12, c, { top: '#4a5170', right: '#222636', hl: true });
    P.top(0.28, 0.3, 0.72, 0.72, 12, '#555d7d');
    P.box(0.14, 0.3, 0.2, 0.7, 12, 17, '#24262e', { top: '#3a3d48' });
    P.box(0.8, 0.3, 0.86, 0.7, 12, 17, '#24262e', { top: '#3a3d48' });
  },
});

/* Kursi pasien di depan meja dokter (menghadap meja). */
defItem('chair_guest', {
  name: 'Kursi Pasien', cat: 'rs', w: 1, d: 1, h: 24, buyable: false,
  desc: 'Tempat pasien duduk saat anamnesis.',
  draw(P) {
    const c = '#2f9c98';
    legs5(P, 0.2, 0.22, 0.8, 0.82, 7, 0.06, CHROME, CHROME_D);
    P.box(0.16, 0.18, 0.84, 0.74, 7, 9, c, { top: shade(c, 0.2), right: shade(c, -0.22), hl: true });
    P.box(0.2, 0.74, 0.26, 0.82, 7, 21, CHROME, { right: CHROME_D });
    P.box(0.74, 0.74, 0.8, 0.82, 7, 21, CHROME, { right: CHROME_D });
    P.box(0.16, 0.72, 0.84, 0.84, 12, 22, c, { top: shade(c, 0.24), right: shade(c, -0.22) });
    P.fl(0.22, 0.78, 0.84, 14, 20, shade(c, -0.08));
  },
});

/* ---------------- KURSI TUNGGU (bersambung, rangka krom) ---------------- */
ITEMS.chair_wait.draw = function (P) {
  const c = '#4f8fd6';
  // balok penyambung antar-kursi
  P.box(0, 0.52, 1, 0.6, 4, 5, CHROME_D, { top: CHROME });
  legs5(P, 0.22, 0.32, 0.78, 0.86, 5, 0.06, CHROME, CHROME_D);
  // dudukan cangkang plastik
  P.box(0.12, 0.26, 0.88, 0.92, 6, 8, c, { top: shade(c, 0.18), right: shade(c, -0.24), hl: true });
  P.top(0.2, 0.34, 0.8, 0.84, 8, shade(c, 0.26));
  // tiang & sandaran
  P.box(0.24, 0.14, 0.3, 0.2, 5, 12, CHROME, { right: CHROME_D });
  P.box(0.7, 0.14, 0.76, 0.2, 5, 12, CHROME, { right: CHROME_D });
  P.box(0.12, 0.14, 0.88, 0.27, 9, 21, c, { top: shade(c, 0.28), right: shade(c, -0.24) });
  P.fl(0.2, 0.8, 0.27, 11, 19, shade(c, 0.07));
  P.fl(0.2, 0.8, 0.27, 19, 20, shade(c, 0.22));
};

/* ---------------- MEJA DOKTER (panel depan kayu, berkas & stetoskop) ---------------- */
ITEMS.desk_doctor.draw = function (P) {
  const w = '#c48e56';
  const wD = shade(w, -0.22);
  // sisi kanan & kiri (kaki panel)
  P.box(0.06, 0.2, 0.14, 0.9, 0, 17, w, { right: wD });
  P.box(1.86, 0.2, 1.94, 0.9, 0, 17, w, { right: wD });
  // panel depan menghadap pasien
  P.box(0.14, 0.8, 1.86, 0.88, 2, 17, w, { right: wD });
  door5(P, 0.24, 0.98, 0.88, 5, 15, shade(w, 0.05));
  door5(P, 1.02, 1.76, 0.88, 5, 15, shade(w, 0.05));
  P.fl(0.14, 1.86, 0.88, 2, 3, shade(w, -0.3));
  // daun meja
  P.box(0.02, 0.14, 1.98, 0.96, 17, 19, '#d9a368', { top: '#ecbf86', right: wD, hl: true });
  // monitor menghadap dokter (tampak belakang, sisi menyala)
  P.box(1.24, 0.22, 1.66, 0.3, 19, 21, '#3a3f4a');
  P.box(1.42, 0.26, 1.5, 0.34, 21, 24, '#3a3f4a');
  P.box(1.14, 0.3, 1.76, 0.4, 23, 34, '#2b2f3a', { top: '#4a5060', right: '#1f222a' });
  P.fl(1.18, 1.72, 0.4, 25, 32, '#353a46');
  P.fl(1.4, 1.5, 0.4, 28, 30, '#7d8694');
  P.top(1.14, 0.3, 1.76, 0.34, 34, '#9fe0ff');
  // keyboard & mouse (ke arah dokter, terlihat sebagian)
  P.box(1.16, 0.16, 1.72, 0.24, 19, 20, '#e8ecf0');
  // tumpukan map rekam medis
  P.box(0.16, 0.24, 0.6, 0.62, 19, 21, '#4f82d8', { top: '#6f9be6' });
  P.box(0.18, 0.26, 0.6, 0.6, 21, 23, '#e5484d', { top: '#f06d70' });
  P.box(0.16, 0.24, 0.58, 0.6, 23, 24, '#f0c050', { top: '#ffd87a' });
  // stetoskop melingkar
  const [sx, sy] = P.pt(0.82, 0.62, 19);
  const X = Math.round(sx);
  const Y = Math.round(sy);
  for (const [dx, dy] of [[-3, 0], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-3, 1]]) P.rect(X + dx, Y + dy - 2, 1, 1, '#4a5060');
  P.rect(X + 2, Y - 3, 2, 2, '#c9ced8');
  P.rect(X + 2, Y - 3, 1, 1, '#ffffff');
  // papan nama & tempat pena
  P.box(0.6, 0.78, 1.0, 0.86, 19, 21, '#2f3542', { top: '#3a4150' });
  P.fl(0.64, 0.96, 0.86, 19, 21, '#e0b040');
  P.box(0.9, 0.3, 1.0, 0.4, 19, 23, '#5a6a7a', { top: '#3a4450' });
  P.box(0.92, 0.32, 0.94, 0.34, 23, 26, '#e5484d');
  P.box(0.96, 0.34, 0.98, 0.36, 23, 25, '#4f82d8');
  // resep (kertas)
  P.box(0.66, 0.4, 0.94, 0.62, 19, 19.5, '#ffffff');
};

/* ---------------- MEJA MAKAN + 2 KURSI BERSANDARAN ---------------- */
ITEMS.dining.draw = function (P) {
  const w = '#c98d50';
  const wD = shade(w, -0.24);
  legs5(P, 0.26, 0.2, 1.74, 1.0, 13, 0.1, wD, shade(wD, -0.18));
  P.box(0.3, 0.24, 1.7, 0.96, 11, 13, shade(w, -0.1), { right: wD });
  P.box(0.2, 0.14, 1.8, 1.06, 13, 15, w, { top: shade(w, 0.18), right: wD, hl: true });
  // taplak tengah
  P.top(0.5, 0.3, 1.5, 0.9, 15, '#f4efe2');
  P.top(0.5, 0.3, 1.5, 0.36, 15, '#e5484d');
  P.top(0.5, 0.84, 1.5, 0.9, 15, '#e5484d');
  // piring Isi Piringku (nasi, sayur, lauk, buah)
  const plate = (a, b) => {
    P.top(a, b, a + 0.34, b + 0.28, 15, '#ffffff');
    P.top(a + 0.04, b + 0.04, a + 0.17, b + 0.14, 15, '#f7f3ea');
    P.top(a + 0.17, b + 0.04, a + 0.3, b + 0.14, 15, '#5fae48');
    P.top(a + 0.04, b + 0.14, a + 0.17, b + 0.24, 15, '#d9703c');
    P.top(a + 0.17, b + 0.14, a + 0.3, b + 0.24, 15, '#f0c050');
  };
  plate(0.56, 0.62);
  plate(1.1, 0.62);
  // gelas air & mangkuk buah
  P.box(0.96, 0.34, 1.06, 0.44, 15, 19, '#cfeaff', { top: '#9fd0ff' });
  P.box(0.62, 0.3, 0.92, 0.5, 15, 17, '#e9dfc8', { top: '#f6efdc' });
  miniAt(P, 0.77, 0.42, 17, 'plant');
  // dua kursi bersandaran (tampak belakang, menghadap meja)
  const chair = (a) => {
    legs5(P, a, 1.28, a + 0.42, 1.7, 8, 0.07, wD);
    P.box(a - 0.02, 1.24, a + 0.44, 1.72, 8, 10, w, { top: shade(w, 0.2), right: wD, hl: true });
    P.box(a - 0.02, 1.64, a + 0.44, 1.74, 10, 23, w, { top: shade(w, 0.22), right: wD });
    for (let k = 0; k < 3; k++) P.fl(a + 0.06 + k * 0.12, a + 0.1 + k * 0.12, 1.74, 12, 20, wD);
    P.fl(a - 0.02, a + 0.44, 1.74, 21, 22, shade(w, 0.12));
  };
  chair(0.42);
  chair(1.16);
};

/* ---------------- MEJA KOPI ---------------- */
ITEMS.coffee_table.draw = function (P) {
  const w = '#8a5634';
  legs5(P, 0.14, 0.22, 0.86, 0.82, 10, 0.08, shade(w, -0.12));
  // rak bawah + majalah
  P.box(0.16, 0.24, 0.84, 0.8, 3, 4, shade(w, -0.06), { top: shade(w, 0.12) });
  P.box(0.24, 0.32, 0.62, 0.66, 4, 5, '#4f82d8', { top: '#7aa6ea' });
  P.box(0.3, 0.36, 0.66, 0.7, 5, 6, '#f0c050', { top: '#ffe08a' });
  P.box(0.08, 0.16, 0.92, 0.88, 10, 12, w, { top: shade(w, 0.22), right: shade(w, -0.24), hl: true });
  // cangkir & buku terbuka
  P.box(0.6, 0.36, 0.74, 0.5, 12, 15, '#ffffff', { top: '#6b3e22', right: '#d8dde3' });
  P.box(0.74, 0.4, 0.78, 0.46, 13, 14, '#ffffff');
  P.top(0.2, 0.5, 0.36, 0.74, 12, '#fbf6ea');
  P.top(0.36, 0.5, 0.52, 0.74, 12, '#f1e8d2');
  for (let i = 0; i < 3; i++) P.top(0.23, 0.55 + i * 0.05, 0.33, 0.57 + i * 0.05, 12, '#b8b0a0');
};

/* ---------------- MEJA BELAJAR + KURSI ---------------- */
ITEMS.study_desk.draw = function (P) {
  const w = '#c08a52';
  const wD = shade(w, -0.24);
  // kaki kiri
  P.box(0.08, 0.16, 0.16, 0.24, 0, 18, wD);
  P.box(0.08, 0.6, 0.16, 0.68, 0, 18, wD);
  // laci kanan (3 laci)
  P.box(1.3, 0.16, 1.9, 0.68, 0, 18, w, { right: wD });
  door5(P, 1.36, 1.84, 0.68, 12, 17, shade(w, 0.06));
  door5(P, 1.36, 1.84, 0.68, 6, 11, shade(w, 0.06));
  door5(P, 1.36, 1.84, 0.68, 1, 5, shade(w, 0.06));
  for (const z of [14, 8, 3]) P.fl(1.56, 1.64, 0.68, z, z + 1, '#5a3a22');
  // daun meja
  P.box(0.04, 0.12, 1.96, 0.72, 18, 20, shade(w, 0.08), { top: shade(w, 0.24), right: wD, hl: true });
  // deretan buku di belakang
  const rng = mulberry32(31);
  let a = 0.12;
  for (let i = 0; i < 6; i++) {
    const col = BOOK5[Math.floor(rng() * BOOK5.length)];
    const hh = 6 + Math.floor(rng() * 3);
    P.box(a, 0.16, a + 0.1, 0.36, 20, 20 + hh, col, { top: PAGE5, right: shade(col, -0.22) });
    a += 0.11;
  }
  // laptop terbuka
  P.box(0.82, 0.34, 1.26, 0.62, 20, 21, '#c9d1da', { top: '#dfe6ee' });
  P.box(0.84, 0.3, 1.24, 0.36, 21, 29, '#3a3f4a', { right: '#2b2f3a' });
  P.fl(0.86, 1.22, 0.36, 22, 28, '#8fd0f5');
  P.fl(0.9, 1.0, 0.36, 26, 27, '#ffffff');
  // lampu belajar
  P.box(1.6, 0.3, 1.76, 0.46, 20, 21, '#3a3a44');
  P.box(1.66, 0.36, 1.7, 0.4, 21, 30, '#3a3a44');
  P.box(1.56, 0.34, 1.8, 0.56, 29, 33, '#ffd84d', { top: '#ffe98a', right: '#e2b33c' });
  // kursi kayu di depan meja (tampak belakang)
  const cA = 0.62;
  legs5(P, cA, 0.74, cA + 0.44, 0.98, 9, 0.06, wD);
  P.box(cA - 0.02, 0.72, cA + 0.46, 0.98, 9, 10, w, { top: shade(w, 0.2), right: wD });
  P.box(cA - 0.02, 0.9, cA + 0.46, 0.99, 10, 22, w, { top: shade(w, 0.22), right: wD });
  P.fl(cA + 0.06, cA + 0.38, 0.99, 15, 20, shade(w, -0.12));
};

/* ---------------- KURSI GOYANG ---------------- */
ITEMS.rocking_chair.draw = function (P) {
  const w = '#9a5f34';
  const wD = shade(w, -0.22);
  const cu = '#6fae5a';
  // dua papan goyang melengkung
  for (const a0 of [0.16, 0.74]) {
    for (let i = 0; i < 8; i++) {
      const b = 0.06 + i * 0.115;
      const k = (i - 3.5) / 3.5;
      const z = Math.round(k * k * 3);
      P.box(a0, b, a0 + 0.08, b + 0.125, z, z + 2, w, { top: shade(w, 0.15), right: wD });
    }
  }
  // kaki
  for (const [a, b] of [[0.18, 0.24], [0.74, 0.24], [0.18, 0.74], [0.74, 0.74]]) P.box(a, b, a + 0.07, b + 0.07, 1, 10, wD);
  // dudukan + bantal
  P.box(0.16, 0.2, 0.84, 0.84, 10, 12, w, { top: shade(w, 0.18), right: wD });
  P.box(0.22, 0.28, 0.78, 0.8, 12, 14, cu, { top: shade(cu, 0.2), right: shade(cu, -0.2), hl: true });
  // sandaran tinggi berjeruji
  P.box(0.16, 0.12, 0.24, 0.22, 10, 33, w, { top: shade(w, 0.2), right: wD });
  P.box(0.76, 0.12, 0.84, 0.22, 10, 33, w, { top: shade(w, 0.2), right: wD });
  for (const x of [0.32, 0.46, 0.6]) P.box(x, 0.14, x + 0.06, 0.2, 14, 30, shade(w, 0.06), { right: wD });
  P.box(0.16, 0.12, 0.84, 0.22, 29, 33, w, { top: shade(w, 0.24), right: wD });
  P.box(0.26, 0.2, 0.74, 0.26, 15, 27, cu, { top: shade(cu, 0.2), right: shade(cu, -0.2) });
  // lengan
  P.box(0.12, 0.26, 0.22, 0.8, 18, 20, w, { top: shade(w, 0.22), right: wD });
  P.box(0.78, 0.26, 0.88, 0.8, 18, 20, w, { top: shade(w, 0.22), right: wD });
  P.box(0.8, 0.7, 0.86, 0.76, 12, 18, wD);
  // selimut rajut
  P.box(0.3, 0.24, 0.5, 0.3, 20, 28, '#e8c85a');
};

/* ---------------- MEJA RIAS ---------------- */
ITEMS.vanity.draw = function (P) {
  const w = '#f2e4d2';
  const wD = '#d4c2aa';
  legs5(P, 0.1, 0.22, 0.9, 0.84, 12, 0.07, '#c9a173');
  P.box(0.1, 0.22, 0.9, 0.84, 12, 18, w, { right: wD });
  door5(P, 0.16, 0.84, 0.84, 13, 17, shade(w, 0.04));
  P.fl(0.46, 0.54, 0.84, 15, 16, '#e0b040');
  P.box(0.06, 0.18, 0.94, 0.88, 18, 20, w, { top: '#fff8ee', right: wD, hl: true });
  // cermin oval berbingkai
  P.box(0.16, 0.18, 0.84, 0.26, 20, 22, '#c9a173');
  flCircle(P, 0.5, 0.27, 35, 12, '#c9a173');
  flCircle(P, 0.5, 0.275, 35, 10.5, '#bfe3f2');
  for (let i = 0; i < 7; i++) P.fl(0.36 + i * 0.03, 0.4 + i * 0.03, 0.276, 41 - i, 42 - i, 'rgba(255,255,255,0.7)');
  // parfum, kotak perhiasan, sisir
  miniAt(P, 0.28, 0.6, 20, 'vase');
  P.box(0.56, 0.5, 0.8, 0.7, 20, 23, '#e88fa3', { top: '#f6b6c4', right: '#c46a80' });
  P.fl(0.6, 0.76, 0.7, 21, 22, '#e0b040');
};

/* ---------------- KURSI SAMPLING DARAH ---------------- */
ITEMS.phlebo_chair.draw = function (P) {
  const c = '#3f74c8';
  const cT = shade(c, 0.2);
  const cD = shade(c, -0.24);
  P.box(0.28, 0.28, 0.72, 0.72, 0, 2, CHROME_D, { top: CHROME });
  P.box(0.45, 0.45, 0.55, 0.55, 2, 8, CHROME, { right: CHROME_D });
  // sandaran & dudukan
  P.box(0.18, 0.12, 0.82, 0.26, 10, 31, c, { top: cT, right: cD });
  P.fl(0.24, 0.76, 0.26, 12, 29, shade(c, 0.08));
  P.fl(0.24, 0.76, 0.26, 20, 21, shade(c, -0.1));
  P.box(0.16, 0.22, 0.84, 0.86, 8, 11, c, { top: cT, right: cD, hl: true });
  // lengan kiri
  P.box(0.08, 0.3, 0.18, 0.72, 13, 15, c, { top: cT, right: cD });
  // papan lengan kanan untuk pengambilan darah
  P.box(0.86, 0.5, 0.92, 0.56, 8, 15, CHROME, { right: CHROME_D });
  P.box(0.8, 0.3, 0.98, 0.98, 15, 17, c, { top: cT, right: cD });
  P.box(0.82, 0.74, 0.96, 0.94, 17, 18, '#ffffff', { top: '#ffffff' });
  // torniket biru terselip
  P.fl(0.84, 0.96, 0.98, 12, 15, '#5aa7ee');
};

/* ---------------- KURSI RODA ---------------- */
ITEMS.wheelchair.draw = function (P) {
  const c = '#3a5ab0';
  // roda kiri (sebagian tertutup)
  frCircle(P, 0.2, 0.5, 10, 9, '#2a2d36');
  frCircle(P, 0.2, 0.5, 10, 7, '#5d6370');
  // rangka & dudukan kain
  P.box(0.24, 0.24, 0.3, 0.3, 2, 24, CHROME, { right: CHROME_D });
  P.box(0.7, 0.24, 0.76, 0.3, 2, 24, CHROME, { right: CHROME_D });
  P.box(0.26, 0.22, 0.74, 0.3, 12, 24, c, { top: shade(c, 0.2), right: shade(c, -0.24) });
  P.box(0.26, 0.3, 0.74, 0.78, 10, 12, c, { top: shade(c, 0.2), right: shade(c, -0.24), hl: true });
  // pegangan dorong
  P.box(0.22, 0.14, 0.3, 0.24, 23, 25, '#2a2d36');
  P.box(0.7, 0.14, 0.78, 0.24, 23, 25, '#2a2d36');
  // sandaran tangan
  P.box(0.24, 0.32, 0.3, 0.7, 16, 17, '#2a2d36');
  P.box(0.7, 0.32, 0.76, 0.7, 16, 17, '#2a2d36');
  // roda depan kecil & pijakan kaki
  P.box(0.3, 0.82, 0.38, 0.9, 0, 3, '#2a2d36');
  P.box(0.62, 0.82, 0.7, 0.9, 0, 3, '#2a2d36');
  P.box(0.3, 0.78, 0.46, 0.92, 4, 5, '#5d6370');
  P.box(0.54, 0.78, 0.7, 0.92, 4, 5, '#5d6370');
  P.box(0.32, 0.74, 0.36, 0.8, 5, 11, CHROME);
  P.box(0.64, 0.74, 0.68, 0.8, 5, 11, CHROME);
  // roda kanan besar berjeruji
  frCircle(P, 0.82, 0.5, 10, 9.5, '#2a2d36');
  frCircle(P, 0.82, 0.5, 10, 8, CHROME);
  frCircle(P, 0.82, 0.5, 10, 6.5, '#dfe5ec');
  frCircle(P, 0.82, 0.5, 10, 2, '#5d6370');
  P.fr(0.46, 0.54, 0.82, 3, 17, CHROME_D);
  P.fr(0.3, 0.7, 0.82, 9.5, 10.5, CHROME_D);
};

/* ---------------- MEJA & KURSI SISWA ---------------- */
ITEMS.meja_siswa.draw = function (P) {
  const w = '#d9a86a';
  const m = '#5a6a7a';
  legs5(P, 0.12, 0.08, 0.88, 0.52, 12, 0.05, m);
  P.box(0.08, 0.04, 0.92, 0.56, 12, 13, w, { top: shade(w, 0.18), right: shade(w, -0.22), hl: true });
  P.box(0.12, 0.08, 0.88, 0.5, 9, 10, m);
  // buku tulis & pensil
  P.top(0.3, 0.18, 0.56, 0.4, 13, '#fbf6ea');
  P.top(0.3, 0.18, 0.56, 0.22, 13, '#4f82d8');
  P.box(0.62, 0.24, 0.78, 0.27, 13, 14, '#f0c050');
  // kursi di depan (tampak belakang)
  legs5(P, 0.24, 0.62, 0.76, 0.92, 7, 0.05, m);
  P.box(0.2, 0.6, 0.8, 0.92, 7, 8, w, { top: shade(w, 0.18), right: shade(w, -0.22) });
  P.box(0.2, 0.88, 0.8, 0.96, 8, 18, w, { top: shade(w, 0.2), right: shade(w, -0.22) });
  P.fl(0.26, 0.74, 0.96, 12, 16, shade(w, -0.14));
};

/* ---------------- MEJA POSYANDU ---------------- */
ITEMS.meja_posyandu.draw = function (P) {
  const cloth = '#2f8a6a';
  legs5(P, 0.1, 0.18, 1.9, 0.86, 14, 0.07, '#8a5634');
  // taplak batik menjuntai
  P.box(0.06, 0.14, 1.94, 0.9, 7, 15, cloth, { top: '#3fa67e', right: shade(cloth, -0.24) });
  for (let a = 0.1; a < 1.9; a += 0.2) {
    P.fl(a, a + 0.08, 0.9, 10, 12, '#f0c050');
    P.fl(a + 0.1, a + 0.14, 0.9, 8, 9, '#f4efe2');
  }
  P.fl(0.06, 1.94, 0.9, 13, 14, '#f0c050');
  // buku KIA/KMS merah muda & biru, buku register
  P.box(0.2, 0.3, 0.5, 0.56, 15, 16, '#ff8fb5', { top: '#ffb3cd' });
  P.box(0.24, 0.32, 0.54, 0.58, 16, 17, '#7fb4f0', { top: '#a8cdf6' });
  P.box(0.62, 0.26, 1.02, 0.62, 15, 16, '#fbf6ea', { top: '#ffffff' });
  for (let i = 0; i < 3; i++) P.top(0.66, 0.32 + i * 0.08, 0.98, 0.34 + i * 0.08, 16, '#b8b0a0');
  // timbangan bayi
  P.box(1.16, 0.3, 1.7, 0.7, 15, 17, '#eef2f5', { top: '#ffffff', right: '#c9d1da' });
  P.box(1.2, 0.36, 1.66, 0.64, 17, 19, '#ffd84d', { top: '#ffe98a', right: '#e2b33c' });
  P.fl(1.3, 1.5, 0.7, 15, 17, '#2a2f3a');
  P.fl(1.32, 1.46, 0.7, 15.5, 16.5, '#7fffb0');
  // gelas PMT kacang hijau
  for (let i = 0; i < 3; i++) P.box(0.3 + i * 0.16, 0.66, 0.42 + i * 0.16, 0.78, 15, 18, '#ffffff', { top: '#6b8f3a' });
};

/* ---------------- SEKAT LIPAT: bisa dibuka (dilipat) ---------------- */
{
  const _sf = ITEMS.screen_fold.draw;
  ITEMS.screen_fold.draw = function (P, v) {
    if (v !== 'open') return _sf.call(this, P, v);
    // terlipat rapat di sisi
    P.box(0.14, 0.3, 0.2, 0.36, 0, 2, CHROME_D);
    P.box(0.14, 0.7, 0.2, 0.76, 0, 2, CHROME_D);
    for (let i = 0; i < 3; i++) {
      const a = 0.12 + i * 0.06;
      P.box(a, 0.32, a + 0.05, 0.74, 2, 40, i % 2 ? '#cfe8dc' : '#dff2e8', { top: '#ffffff', right: '#a9cbb9' });
    }
  };
}

/* ======================= BENDA BARU 5.1 ======================= */

/* Meja kerja lab: pewarnaan Gram. */
defItem('lab_bench', {
  name: 'Meja Pewarnaan Gram', cat: 'rs', w: 2, d: 1, h: 44, buyable: false,
  desc: 'Rak pewarnaan, kaca objek & reagen Gram (kristal violet, lugol, alkohol, safranin).',
  draw(P) {
    const base = '#e9eef2';
    P.box(0.06, 0.16, 1.94, 0.86, 0, 17, base, { right: '#c3ced8' });
    door5(P, 0.12, 0.96, 0.86, 3, 15, '#f4f7f9');
    door5(P, 1.04, 1.88, 0.86, 3, 15, '#f4f7f9');
    P.fl(0.86, 0.92, 0.86, 8, 11, CHROME_D);
    P.fl(1.08, 1.14, 0.86, 8, 11, CHROME_D);
    P.fl(0.06, 1.94, 0.86, 0, 2, '#9aa3ae');
    // daun meja epoksi gelap
    P.box(0.02, 0.12, 1.98, 0.9, 17, 19, '#2f3542', { top: '#3d4555', right: '#232833', hl: true });
    // rak reagen di belakang: 4 botol pewarna
    P.box(0.1, 0.14, 1.2, 0.3, 19, 27, '#dfe6ee', { top: '#ffffff', right: '#c3ced8' });
    P.box(0.1, 0.14, 1.2, 0.3, 27, 28, '#c3ced8', { top: '#eef2f5' });
    const reag = [['#6b3fa0', '#2f3542'], ['#7a4a1a', '#2f3542'], ['#e8f4fa', '#2f3542'], ['#d8443c', '#2f3542']];
    reag.forEach(([c, cap], i) => {
      const a = 0.18 + i * 0.25;
      P.box(a, 0.3, a + 0.14, 0.44, 19, 26, c, { top: shade(c, 0.2), right: shade(c, -0.2) });
      P.fl(a, a + 0.14, 0.44, 21, 23, '#ffffff');
      P.box(a + 0.03, 0.33, a + 0.11, 0.41, 26, 28, cap);
    });
    // nampan pewarnaan + kaca objek
    P.box(0.3, 0.52, 1.1, 0.8, 19, 20, '#cfd8e0', { top: '#eef2f5' });
    for (let i = 0; i < 4; i++) P.top(0.36 + i * 0.18, 0.58, 0.48 + i * 0.18, 0.74, 20, i === 1 ? '#c7aee5' : '#f4fbff');
    // rak tabung reaksi warna-warni
    P.box(1.3, 0.3, 1.86, 0.5, 19, 23, '#f0c050', { top: '#ffe08a', right: '#c99a2a' });
    ['#e5484d', '#5aa7ee', '#9a6bd0', '#5fae48', '#f39a3d'].forEach((c, i) => {
      const a = 1.34 + i * 0.1;
      P.box(a, 0.34, a + 0.06, 0.4, 23, 29, '#e8f4fa');
      P.box(a, 0.34, a + 0.06, 0.4, 29, 30, c);
    });
    // botol semprot air & pengatur waktu
    P.box(1.5, 0.62, 1.62, 0.74, 19, 25, '#f4f6f8', { top: '#e5484d' });
    P.box(1.7, 0.64, 1.86, 0.78, 19, 22, '#2f3542', { top: '#4a5060' });
    P.fl(1.72, 1.84, 0.78, 20, 21, '#7fffb0');
  },
});

/* Pojok bermain anak: matras puzzle, meja mungil, balok huruf, boneka. */
defItem('kids_corner', {
  name: 'Pojok Bermain Anak', cat: 'rs', w: 2, d: 1, h: 26, buyable: false,
  desc: 'Anak-anak yang menunggu bisa bermain di sini — balok huruf & boneka beruang.',
  draw(P) {
    const tiles = ['#ff8fb5', '#7fc4f5', '#ffd84d', '#8fd06a'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P.top(0.04 + i * 0.48, 0.04 + j * 0.46, 0.52 + i * 0.48, 0.5 + j * 0.46, 0, tiles[(i + j) % 4]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P.top(0.2 + i * 0.48, 0.2 + j * 0.46, 0.32 + i * 0.48, 0.3 + j * 0.46, 0, '#ffffff');
    P.box(0.04, 0.04, 1.96, 0.96, 0, 1, '#e6e1d8', { top: 'rgba(0,0,0,0)', noTop: true });
    // meja mungil
    const w = '#f2d6a6';
    legs5(P, 0.5, 0.24, 1.3, 0.64, 9, 0.07, '#e5484d');
    P.box(0.46, 0.2, 1.34, 0.68, 9, 11, w, { top: '#fbe8c6', right: '#d4b07a', hl: true });
    // balok huruf
    const blocks = [[0.56, 0.3, '#e5484d'], [0.72, 0.3, '#4f82d8'], [0.64, 0.42, '#f0c050'], [0.98, 0.36, '#5fae48']];
    for (const [a, b, c] of blocks) {
      P.box(a, b, a + 0.14, b + 0.14, 11, 14, c, { top: shade(c, 0.2), right: shade(c, -0.22) });
      P.fl(a + 0.04, a + 0.1, b + 0.14, 12, 13, '#ffffff');
    }
    P.box(0.66, 0.34, 0.8, 0.48, 14, 17, '#9a6bd0', { top: shade('#9a6bd0', 0.2), right: shade('#9a6bd0', -0.22) });
    // dua bangku mungil
    for (const a of [0.2, 1.5]) {
      P.box(a, 0.62, a + 0.3, 0.9, 0, 6, '#5aa7ee', { top: '#7fc4f5', right: '#3f7fc0' });
    }
    // boneka beruang
    miniAt(P, 1.7, 0.34, 1, 'bear');
  },
});
MINI5.bear = {
  rows: ['b...b', 'bbbbb', 'bWbWb', 'bbnbb', '.bbb.', 'bbRbb', 'bbbbb', 'b...b'],
  pal: { b: '#b9773f', W: '#2b2233', n: '#5a3420', R: '#e5484d' },
};

/* Papan penyuluhan (flip chart di atas penyangga). */
defItem('health_board', {
  name: 'Papan Penyuluhan', cat: 'rs', w: 1, d: 1, h: 52, buyable: false,
  desc: 'Flip chart untuk penyuluhan singkat kepada pasien yang menunggu.',
  draw(P) {
    const leg = '#8a5634';
    P.box(0.2, 0.5, 0.28, 0.58, 0, 34, leg, { right: shade(leg, -0.2) });
    P.box(0.72, 0.5, 0.8, 0.58, 0, 34, leg, { right: shade(leg, -0.2) });
    P.box(0.46, 0.24, 0.54, 0.32, 0, 30, shade(leg, -0.1));
    // papan
    P.box(0.14, 0.52, 0.86, 0.6, 18, 49, '#ffffff', { top: '#eef2f5', right: '#d3dce4' });
    P.fl(0.14, 0.86, 0.6, 46, 49, '#2f9c98');
    // gambar: hati, orang, garis teks
    flCircle(P, 0.32, 0.605, 38, 3, '#e5484d');
    flCircle(P, 0.4, 0.605, 38, 3, '#e5484d');
    P.fl(0.3, 0.42, 0.605, 34, 36, '#e5484d');
    P.fl(0.34, 0.38, 0.605, 32, 34, '#e5484d');
    for (let i = 0; i < 4; i++) P.fl(0.5, 0.78 - (i % 2) * 0.08, 0.605, 40 - i * 3, 41 - i * 3, '#7d8792');
    P.fl(0.2, 0.8, 0.605, 22, 23, '#5aa7ee');
    P.fl(0.2, 0.6, 0.605, 25, 26, '#5fae48');
    // baki spidol
    P.box(0.14, 0.58, 0.86, 0.66, 17, 18, '#c3ced8');
    P.box(0.3, 0.6, 0.4, 0.64, 18, 19, '#e5484d');
    P.box(0.46, 0.6, 0.56, 0.64, 18, 19, '#4f82d8');
  },
});

/* Kotak saran akrilik di atas tiang. */
defItem('suggestion_box', {
  name: 'Kotak Saran', cat: 'rs', w: 1, d: 1, h: 42, buyable: false,
  desc: 'Saran & keluhan pasien — dibaca tiap pagi.',
  draw(P, v) {
    P.box(0.3, 0.3, 0.7, 0.7, 0, 2, '#5a6a7a', { top: '#7d8792' });
    P.box(0.46, 0.46, 0.54, 0.54, 2, 24, CHROME, { right: CHROME_D });
    // kotak
    P.box(0.2, 0.26, 0.8, 0.74, 24, 38, '#f4f7f9', { top: '#ffffff', right: '#c9d3dc' });
    P.fl(0.24, 0.76, 0.74, 26, 34, 'rgba(180,220,240,0.55)');
    // kartu saran di dalam
    P.fl(0.3, 0.44, 0.74, 26, 30, '#ffd84d');
    P.fl(0.48, 0.62, 0.74, 26, 29, '#ff8fb5');
    P.fl(0.38, 0.52, 0.74, 28, 31, '#7fc4f5');
    P.top(0.36, 0.42, 0.64, 0.5, 38, '#2f3542');
    P.fl(0.2, 0.8, 0.74, 35, 38, '#2f9c98');
    // pena bertali
    P.box(0.74, 0.62, 0.8, 0.68, 22, 30, '#4f82d8');
    if (v === 'new') {
      P.box(0.62, 0.3, 0.76, 0.44, 38, 42, '#e5484d', { top: '#ff6b6b' });
    }
  },
});

/* Radio lobi di atas lemari kecil. */
defItem('radio_lobi', {
  name: 'Radio Lobi', cat: 'rs', w: 1, d: 1, h: 36, buyable: false,
  desc: 'Musik santai atau info kesehatan untuk pasien yang menunggu.',
  light: { a: 0.5, b: 0.6, z: 24, r: 16, col: '#ffd890', onlyWhenOn: true },
  draw(P, v) {
    const w = '#a8693c';
    P.box(0.08, 0.18, 0.92, 0.84, 0, 16, w, { top: shade(w, 0.2), right: shade(w, -0.22) });
    door5(P, 0.14, 0.86, 0.84, 3, 14, shade(w, 0.06));
    P.fl(0.46, 0.54, 0.84, 8, 9, '#e0b040');
    P.box(0.04, 0.14, 0.96, 0.88, 16, 17, shade(w, -0.08), { top: shade(w, 0.26), hl: true });
    // radio vintage
    const r = '#d9703c';
    P.box(0.16, 0.34, 0.84, 0.66, 17, 27, r, { top: shade(r, 0.2), right: shade(r, -0.22) });
    P.fl(0.2, 0.5, 0.66, 19, 25, '#5a3420');
    for (let z = 20; z < 25; z += 2) P.fl(0.22, 0.48, 0.66, z, z + 1, '#8a5634');
    P.fl(0.56, 0.8, 0.66, 22, 25, v === 'on' ? '#fff2b0' : '#e9dfc8');
    P.fl(0.66, 0.68, 0.66, 22, 25, '#e5484d');
    P.fl(0.58, 0.64, 0.66, 19, 21, '#2f3542');
    P.fl(0.72, 0.78, 0.66, 19, 21, '#2f3542');
    // antena
    for (let i = 0; i < 8; i++) P.box(0.7 + i * 0.012, 0.4, 0.73 + i * 0.012, 0.43, 27 + i, 28 + i, CHROME);
    miniAt(P, 0.3, 0.3, 17, 'plant');
  },
  anim(ctx, P, t, o) {
    if (!o || !o.data || !o.data.on) return;
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.6 + i * 0.5) % 1;
      const [x, y] = P.pt(0.4 + i * 0.25, 0.5, 30 + ph * 14);
      const X = Math.round(x + Math.sin((t + i) * 3) * 2);
      const Y = Math.round(y);
      const c = i ? '#ffd84d' : '#ffffff';
      P.rect(X, Y, 2, 2, c);
      P.rect(X + 1, Y - 4, 1, 4, c);
      P.rect(X + 2, Y - 4, 1, 1, c);
    }
  },
});

/* Pot TOGA: tanaman obat keluarga, tumbuh bertahap. */
const TOGA_PLANTS = {
  jahe: { name: 'Jahe', ic: '🫚', leaf: ['#9be07a', '#5fae48', '#3f8a3a'], shape: 'blade', use: 'Rimpang jahe dipakai sebagai minuman penghangat & membantu meredakan mual ringan.' },
  kunyit: { name: 'Kunyit', ic: '🟡', leaf: ['#a6e07a', '#6dbb4f', '#46923d'], shape: 'broad', use: 'Kunyit (bersama asam jawa) dikenal sebagai jamu kunyit asam yang menyegarkan.' },
  sereh: { name: 'Serai', ic: '🌾', leaf: ['#c8ec8a', '#8fc25a', '#5f9a3a'], shape: 'grass', use: 'Serai harum untuk wedang & bumbu; aromanya juga tidak disukai nyamuk.' },
  lidah: { name: 'Lidah Buaya', ic: '🌵', leaf: ['#a8d8a0', '#6fae7a', '#3f7a52'], shape: 'aloe', use: 'Gel lidah buaya dipakai untuk melembapkan kulit kering & luka bakar ringan.' },
  kencur: { name: 'Kencur', ic: '🌿', leaf: ['#b4e08a', '#7cc45a', '#4f8f3a'], shape: 'round', use: 'Kencur diolah menjadi beras kencur, minuman tradisional penyegar badan.' },
};
defItem('toga_pot', {
  name: 'Pot TOGA', cat: 'dekor', w: 1, d: 1, h: 30, price: 60, cozy: 3,
  interact: 'toga', desc: 'Tanaman Obat Keluarga: tanam, siram tiap hari, lalu panen.',
  draw(P, v) {
    const m = /^([a-z]+)(\d)$/.exec(v || '');
    const kind = m ? m[1] : '';
    const stage = m ? Number(m[2]) : 0;
    // pot tanah liat + label
    P.box(0.24, 0.24, 0.76, 0.76, 0, 9, '#c8693f', { top: '#d98a5a', right: '#a4532f' });
    P.box(0.2, 0.2, 0.8, 0.8, 9, 11, '#d9784a', { top: '#e8946a', right: '#b25f35' });
    P.top(0.28, 0.28, 0.72, 0.72, 11, '#5a3b28');
    P.top(0.36, 0.4, 0.44, 0.48, 11, '#6e4a33');
    P.fl(0.4, 0.62, 0.76, 3, 6, '#f4efe2');
    const T = TOGA_PLANTS[kind];
    if (!T || stage < 1) return;
    const [cx, cy] = P.pt(0.5, 0.5, 11);
    const X = Math.round(cx);
    const Y = Math.round(cy);
    const [l0, l1, l2] = T.leaf;
    const hgt = stage === 1 ? 4 : stage === 2 ? 9 : 15;
    if (stage === 1) {
      P.rect(X, Y - 3, 1, 3, l1);
      P.rect(X - 2, Y - 4, 2, 1, l0);
      P.rect(X + 1, Y - 5, 2, 1, l0);
      return;
    }
    if (T.shape === 'grass') {
      for (let i = -4; i <= 4; i += 2) {
        const hh = hgt - Math.abs(i);
        for (let k = 0; k < hh; k++) P.rect(X + i + Math.round((k / hh) * (i > 0 ? 2 : -2)), Y - 1 - k, 1, 1, k > hh - 3 ? l0 : i % 4 ? l1 : l2);
      }
    } else if (T.shape === 'aloe') {
      for (const [dx, len] of [[-5, hgt - 4], [-2, hgt], [1, hgt - 1], [4, hgt - 5]]) {
        for (let k = 0; k < len; k++) {
          const xx = X + dx + Math.round((k / len) * (dx < 0 ? -2 : 2));
          P.rect(xx, Y - 1 - k, 2, 1, k % 3 === 0 ? l0 : l1);
        }
      }
    } else {
      P.rect(X, Y - hgt, 1, hgt, l2);
      const leaves = stage === 2 ? 3 : 5;
      for (let i = 0; i < leaves; i++) {
        const side = i % 2 ? 1 : -1;
        const ly = Y - 3 - i * Math.floor(hgt / (leaves + 0.5));
        const lw = T.shape === 'broad' ? 5 : T.shape === 'round' ? 3 : 6;
        const lh = T.shape === 'broad' ? 2 : T.shape === 'round' ? 3 : 1;
        P.rect(side > 0 ? X + 1 : X - lw, ly - lh, lw, lh, i % 2 ? l1 : l0);
        P.rect(side > 0 ? X + lw - 1 : X - lw, ly - lh, 1, 1, l2);
      }
      P.rect(X - 1, Y - hgt - 1, 3, 2, l0);
    }
    if (stage >= 3) {
      // tanda siap panen
      P.rect(X + 5, Y - hgt - 2, 2, 2, '#ffd84d');
      P.rect(X + 5, Y - hgt - 2, 1, 1, '#ffffff');
    }
  },
});

/* Banner gulung pekan kesehatan (warna & ikon sesuai tema). */
const CAMPAIGN_COL = { tbc: '#d8443c', dbd: '#3f8fe0', ptm: '#e2843a', kulit: '#2f9c98', gizi: '#5fae48', anak: '#e88fa3', darurat: '#c0392b', saraf: '#8a5cc0' };
defItem('campaign_banner', {
  name: 'Banner Pekan Kesehatan', cat: 'rs', w: 1, d: 1, h: 56, buyable: false,
  desc: 'Tema kampanye kesehatan minggu ini.',
  draw(P, v) {
    const c = CAMPAIGN_COL[v] || '#2f9c98';
    P.box(0.16, 0.5, 0.84, 0.66, 0, 3, '#7d8792', { top: CHROME, right: '#5d6370' });
    P.box(0.47, 0.36, 0.53, 0.42, 0, 50, CHROME_D);
    P.box(0.18, 0.56, 0.82, 0.6, 3, 53, '#ffffff', { top: '#ffffff', right: '#d3dce4' });
    P.fl(0.18, 0.82, 0.6, 40, 53, c);
    P.fl(0.18, 0.82, 0.6, 3, 8, c);
    P.fl(0.24, 0.76, 0.6, 43, 44, '#ffffff');
    P.fl(0.24, 0.62, 0.6, 46, 47, '#ffffff');
    P.fl(0.24, 0.7, 0.6, 49, 50, '#ffffff');
    // ikon tengah: palang kesehatan & hati
    P.fl(0.44, 0.56, 0.6, 22, 34, c);
    P.fl(0.34, 0.66, 0.6, 26, 30, c);
    P.fl(0.26, 0.74, 0.6, 12, 13, shade(c, -0.1));
    P.fl(0.3, 0.7, 0.6, 15, 16, shade(c, -0.1));
    P.fl(0.18, 0.82, 0.6, 53, 54, '#3a3f4a');
  },
});
