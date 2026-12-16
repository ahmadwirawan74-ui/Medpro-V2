/* ===================================================================
 * 98h — PIXEL CLINIC 5.1 (MedPro 5.12): 12 SISTEM INTERAKTIF BARU
 *   Pekan Kesehatan · Penyuluhan ruang tunggu · Kotak Saran · Hadiah
 *   dari Pasien · Album Pasien · Emote & Gestur · Antrean Prioritas ·
 *   Radio Lobi · Rapor & Target Mingguan · Studio Foto · Kebun TOGA ·
 *   Telekonsultasi. (+8 mini-game baru di 13j/13k = 20 fitur.)
 * =================================================================== */

/* ---------------- PEKAN KESEHATAN (tema berganti tiap 7 hari) ---------------- */
const PEKAN_THEMES = [
  { id: 'tbc', n: 'Pekan TOSS TBC', ic: '🫁', cases: ['tbparu', 'pneumonia', 'influenza', 'faringitis'], icd: ['A15', 'A16', 'A17', 'A18', 'A19', 'J0', 'J1', 'J20', 'J21', 'J22'], edu: 'tbc', msg: 'Temukan, Obati Sampai Sembuh: batuk ≥2 minggu segera periksa dahak.' },
  { id: 'dbd', n: 'Pekan 3M Plus', ic: '🦟', cases: ['dengue', 'dbd', 'tifoid', 'malaria'], icd: ['A90', 'A91', 'A92', 'A01', 'A27', 'B50', 'B51', 'B52', 'B53', 'B54', 'A75'], edu: '3m', msg: 'Menguras, menutup, mendaur ulang + cegah gigitan nyamuk.' },
  { id: 'ptm', n: 'Pekan CERDIK', ic: '💪', cases: ['hipertensi', 'dm2', 'gout', 'ska', 'kad', 'hipoglikemia'], icd: ['I1', 'I2', 'I5', 'E10', 'E11', 'E13', 'E14', 'E16', 'E66', 'E78', 'M10', 'R73'], edu: 'cerdik', msg: 'Cegah penyakit tidak menular: cek kesehatan rutin & aktif bergerak.' },
  { id: 'kulit', n: 'Pekan PHBS & Kulit Sehat', ic: '🧼', cases: ['skabies', 'tinea', 'varisela', 'urtikaria', 'konjungtivitis'], icd: ['B35', 'B36', 'B86', 'B01', 'B02', 'L', 'H10'], edu: 'ctps', msg: 'Cuci tangan pakai sabun, mandi & ganti pakaian bersih.' },
  { id: 'gizi', n: 'Pekan Gizi Seimbang', ic: '🍽️', cases: ['dispepsia', 'dm2', 'hipertensi', 'tifoid'], icd: ['E4', 'E5', 'E6', 'D50', 'D51', 'D52', 'D53', 'K2', 'K30', 'R63'], edu: 'piring', msg: 'Isi Piringku & batasi gula–garam–lemak.' },
  { id: 'anak', n: 'Pekan Imunisasi & Anak Sehat', ic: '💉', cases: ['oma', 'varisela', 'faringitis', 'pneumonia', 'konjungtivitis'], icd: ['B05', 'B06', 'B26', 'A33', 'A35', 'A36', 'A37', 'A80', 'H65', 'H66', 'P'], child: true, edu: 'imun', msg: 'Imunisasi rutin lengkap & pantau tumbuh kembang di posyandu.' },
  { id: 'darurat', n: 'Pekan Siaga Gawat Darurat', ic: '🚑', cases: ['anafilaksis', 'asma', 'vulnus', 'epistaksis', 'fraktur', 'apendisitis', 'ska'], icd: ['S', 'T', 'J45', 'J46', 'R57', 'I46', 'K35', 'R04', 'R40'], edu: 'darurat', msg: 'Kenali tanda gawat darurat & hubungi 119.' },
  { id: 'saraf', n: 'Pekan Kepala Bebas Pusing', ic: '🧠', cases: ['tth', 'migren', 'bppv', 'hipertensi'], icd: ['G4', 'G5', 'H81', 'I6', 'R42', 'R51', 'F4'], edu: 'ht', msg: 'Kelola stres, tidur cukup, kenali tanda stroke SeGeRa Ke RS.' },
];
/** Apakah pasien ini termasuk tema pekan (ID kasus, awalan ICD-10, atau pasien anak untuk tema anak). */
function pekanMatch(T, pt) {
  if (!T || !pt) return false;
  if (T.cases.includes(pt.caseId)) return true;
  if (T.child && pt.child) return true;
  const c = PCL_CASE_BY_ID[pt.caseId];
  const icd = String((c && c.icd) || '').toUpperCase();
  return !!icd && (T.icd || []).some((p) => icd.startsWith(p));
}
function pekanIndex(st) {
  return Math.floor(Math.max(0, ((st && st.day) || 1) - 1) / 7);
}
function pekanTheme(st) {
  return PEKAN_THEMES[pekanIndex(st) % PEKAN_THEMES.length];
}

/* ---------------- materi penyuluhan ---------------- */
const EDU_TOPICS = [
  { id: 'tbc', t: 'TOSS TBC', ic: '🫁', p: ['Batuk 2 minggu atau lebih, demam, keringat malam, BB turun → periksa dahak.', 'Pengobatan TBC gratis & harus tuntas minimal 6 bulan, didampingi pengawas minum obat.', 'Etika batuk: tutup dengan lengan atas/tisu, pakai masker, ventilasi rumah baik.'], q: [{ q: 'Batuk berapa lama perlu dicurigai TBC?', o: ['≥ 2 minggu', '1 hari', '3 jam', 'Tidak perlu diperiksa'], a: 0 }, { q: 'Obat TBC diminum…', o: ['Setiap hari sampai tuntas', 'Saat batuk saja', 'Seminggu sekali', 'Berhenti bila membaik'], a: 0 }] },
  { id: '3m', t: '3M Plus cegah DBD', ic: '🦟', p: ['Menguras & menyikat bak mandi minimal seminggu sekali.', 'Menutup rapat tempat penampungan air; mendaur ulang barang bekas.', 'Plus: lotion anti-nyamuk, kelambu, tanaman pengusir nyamuk, 1 Rumah 1 Jumantik.'], q: [{ q: 'Menguras bak mandi sebaiknya…', o: ['Minimal seminggu sekali', 'Setahun sekali', 'Tidak perlu', 'Saat banjir saja'], a: 0 }, { q: 'Nyamuk Aedes berkembang biak di…', o: ['Air jernih yang tergenang', 'Air sungai deras', 'Tanah kering', 'Udara'], a: 0 }] },
  { id: 'cerdik', t: 'CERDIK cegah PTM', ic: '💪', p: ['Cek kesehatan berkala: tensi, gula darah, IMT, lingkar perut.', 'Enyahkan asap rokok, rajin aktivitas fisik 150 menit/minggu.', 'Diet seimbang, istirahat cukup, kelola stres.'], q: [{ q: 'Aktivitas fisik yang dianjurkan per minggu?', o: ['Minimal 150 menit', '10 menit', 'Tidak perlu', '1 menit'], a: 0 }, { q: 'Huruf "E" dalam CERDIK berarti…', o: ['Enyahkan asap rokok', 'Enak makan', 'Energi berlebih', 'Edukasi kerja'], a: 0 }] },
  { id: 'piring', t: 'Isi Piringku', ic: '🍽️', p: ['½ piring sayur & buah (sayur lebih banyak dari buah).', '½ piring makanan pokok & lauk pauk (pokok lebih banyak).', 'Batasi gula 4 sdm, garam 1 sdt, lemak 5 sdm per hari; minum air putih.'], q: [{ q: 'Separuh piring sebaiknya berisi…', o: ['Sayur & buah', 'Gorengan', 'Nasi saja', 'Kerupuk'], a: 0 }, { q: 'Batas garam per hari?', o: ['1 sendok teh', '5 sendok makan', 'Tidak terbatas', '1 gelas'], a: 0 }] },
  { id: 'imun', t: 'Imunisasi rutin lengkap', ic: '💉', p: ['Imunisasi melindungi dari campak-rubela, difteri, pertusis, polio, hepatitis B, dll.', 'Ikuti jadwal di Buku KIA — gratis di posyandu & puskesmas.', 'Demam ringan/bengkak setelah suntik wajar (KIPI ringan) & cepat hilang.'], q: [{ q: 'Jadwal imunisasi anak dicatat di…', o: ['Buku KIA', 'Kalender dinding', 'Struk belanja', 'Tidak perlu dicatat'], a: 0 }, { q: 'Terlambat imunisasi, sebaiknya…', o: ['Tetap dilengkapi (imunisasi kejar)', 'Tidak usah lagi', 'Diulang dari awal semua', 'Tunggu dewasa'], a: 0 }] },
  { id: 'ctps', t: 'Cuci tangan pakai sabun', ic: '🧼', p: ['5 waktu penting: sebelum makan, setelah BAB, sebelum memegang bayi, setelah menceboki anak, sebelum menyiapkan makanan.', 'Pakai sabun & air mengalir 40–60 detik.', 'Keringkan dengan tisu/handuk bersih.'], q: [{ q: 'Lama cuci tangan pakai sabun?', o: ['40–60 detik', '2 detik', '5 menit', 'Sekali bilas'], a: 0 }, { q: 'Cuci tangan wajib dilakukan…', o: ['Sebelum makan & setelah BAB', 'Setelah tidur saja', 'Seminggu sekali', 'Hanya bila kotor terlihat'], a: 0 }] },
  { id: 'ht', t: 'Kenali hipertensi & stroke', ic: '❤️', p: ['Hipertensi sering tanpa gejala — ukur tensi rutin.', 'Minum obat teratur walau tidak ada keluhan; kurangi garam.', 'Tanda stroke SeGeRa Ke RS: senyum mencong, gerak separuh badan lemah, bicara pelo, kebas, rabun, sakit kepala hebat.'], q: [{ q: 'Obat hipertensi diminum…', o: ['Teratur walau tidak ada keluhan', 'Saat pusing saja', 'Bila ingat', 'Berhenti saat tensi normal'], a: 0 }, { q: 'Bicara pelo mendadak & tangan lemah, sebaiknya…', o: ['Segera ke IGD rumah sakit', 'Tidur dulu', 'Dipijat', 'Ditunggu besok'], a: 0 }] },
  { id: 'darurat', t: 'Siaga gawat darurat', ic: '🚑', p: ['Hubungi 119 untuk layanan gawat darurat.', 'Henti jantung: tekan dada kuat & cepat 100–120×/menit di tengah dada, gunakan AED bila ada.', 'Perdarahan: tekan langsung luka dengan kain bersih.'], q: [{ q: 'Nomor layanan gawat darurat di Indonesia?', o: ['119', '911', '123', '000'], a: 0 }, { q: 'Kecepatan kompresi dada RJP?', o: ['100–120 kali/menit', '20 kali/menit', '300 kali/menit', 'Sesekali saja'], a: 0 }] },
];
const EDU_BY = {};
for (const t of EDU_TOPICS) EDU_BY[t.id] = t;

/* ---------------- telekonsultasi: 10 kasus ---------------- */
const TELE_CASES = [
  { id: 'dbd', from: 'Bu Wati', who: 'anaknya 8 th', sex: 'P', msg: 'Dok, anak saya demam hari ke-4. Sekarang demamnya turun tapi dia lemas, muntah terus & sakit perut.', qs: [['Ada gusi berdarah, mimisan, atau bintik merah?', 'Tadi pagi gusinya berdarah sedikit, Dok.', 1], ['Masih mau minum? Kapan terakhir pipis?', 'Minumnya sedikit sekali, terakhir pipis tadi subuh.', 1], ['Sudah imunisasi apa saja waktu bayi?', 'Lengkap waktu bayi, Dok.', 0], ['Anaknya suka main game?', 'Iya, Dok… hehe.', 0]], ans: 'igd', why: 'Fase kritis DBD (demam turun hari 3–5) dengan tanda bahaya: muntah terus, nyeri perut, perdarahan mukosa, lemas → segera ke IGD.' },
  { id: 'ispa', from: 'Mas Bayu', who: '24 th', sex: 'L', msg: 'Dok, saya pilek & batuk 2 hari, demam 37,8°C. Masih bisa makan & kerja dari rumah.', qs: [['Ada sesak napas atau nyeri dada?', 'Tidak, napas lega.', 1], ['Punya penyakit kronis seperti asma/diabetes?', 'Tidak ada, Dok.', 1], ['Golongan darahnya apa?', 'O, Dok.', 0], ['Tinggi badannya berapa?', '170 cm.', 0]], ans: 'rumah', why: 'Common cold: istirahat, cukup cairan, paracetamol bila demam. Kembali bila sesak, demam >3 hari, atau memburuk.' },
  { id: 'ska', from: 'Pak Darto', who: '58 th', sex: 'L', msg: 'Dok, dada kiri saya terasa ditekan berat sejak 30 menit, menjalar ke lengan kiri, keringat dingin.', qs: [['Ada riwayat darah tinggi, diabetes, atau merokok?', 'Darah tinggi, dan saya perokok.', 1], ['Nyerinya berubah bila ditekan/bergerak?', 'Tidak, berat terus.', 1], ['Sudah makan siang?', 'Belum, Dok.', 0], ['Hari ini cuacanya panas?', 'Lumayan.', 0]], ans: 'igd', why: 'Curiga sindrom koroner akut → segera ke IGD / hubungi 119; jangan menyetir sendiri. Waktu = otot jantung.' },
  { id: 'diare', from: 'Bu Sari', who: 'anaknya 2 th', sex: 'P', msg: 'Dok, anak saya mencret 4 kali sejak pagi, tapi masih mau minum & main.', qs: [['Ada darah atau lendir di tinja?', 'Tidak ada, Dok.', 1], ['Masih pipis & keluar air mata saat menangis?', 'Masih, pipisnya biasa.', 1], ['Pakai popok merek apa?', 'Yang biasa di warung.', 0], ['Anaknya suka susu cokelat?', 'Suka sekali.', 0]], ans: 'rumah', why: 'Diare tanpa dehidrasi: oralit tiap habis BAB, zinc 10 hari, lanjutkan ASI/makan. Kembali bila lemas, tidak mau minum, ada darah, atau demam tinggi.' },
  { id: 'dehid', from: 'Pak Ujang', who: 'cucunya 1 th', sex: 'L', msg: 'Dok, cucu saya diare & muntah sejak kemarin, sekarang lemas sekali dan susah dibangunkan.', qs: [['Kapan terakhir pipis?', 'Dari semalam belum pipis, Dok.', 1], ['Masih mau minum?', 'Tidak mau, langsung dimuntahkan.', 1], ['Rumahnya dekat pasar?', 'Lumayan dekat.', 0], ['Cucu keberapa?', 'Cucu pertama.', 0]], ans: 'igd', why: 'Tanda dehidrasi berat (letargis, tidak bisa minum, tidak BAK) → segera ke IGD untuk rehidrasi intravena.' },
  { id: 'pe', from: 'Mbak Rina', who: 'hamil 34 minggu', sex: 'P', msg: 'Dok, kepala saya pusing hebat sejak pagi, pandangan kabur, kaki bengkak.', qs: [['Hasil tensi terakhir berapa?', 'Kemarin di posyandu 160/110.', 1], ['Ada nyeri ulu hati atau sesak?', 'Ulu hati terasa nyeri, Dok.', 1], ['Mau anak laki-laki atau perempuan?', 'Apa saja yang penting sehat.', 0], ['Sudah beli perlengkapan bayi?', 'Sebagian, Dok.', 0]], ans: 'igd', why: 'Curiga preeklamsia berat (tensi tinggi, nyeri kepala, pandangan kabur, nyeri ulu hati) → segera ke IGD/RS dengan layanan obstetri.' },
  { id: 'stroke', from: 'Bu Ani', who: 'ibunya 63 th', sex: 'P', msg: 'Dok, ibu saya tiba-tiba bicaranya pelo dan tangan kanannya lemas sejak 1 jam lalu.', qs: [['Wajahnya mencong saat tersenyum?', 'Iya, mulutnya miring.', 1], ['Ada riwayat darah tinggi?', 'Ada, kadang lupa minum obat.', 1], ['Ibunya suka masak?', 'Suka sekali.', 0], ['Tinggal di lantai berapa?', 'Lantai satu.', 0]], ans: 'igd', why: 'Tanda stroke (SeGeRa Ke RS) → waktu emas; segera ke IGD rumah sakit yang memiliki CT scan.' },
  { id: 'urti', from: 'Kak Dewi', who: '27 th', sex: 'P', msg: 'Dok, setelah makan udang kulit saya gatal & bentol-bentol merah di lengan. Tidak sesak.', qs: [['Ada bengkak bibir/kelopak mata atau suara serak?', 'Tidak ada sama sekali.', 1], ['Pusing, lemas, atau mau pingsan?', 'Tidak, Dok.', 1], ['Udangnya beli di mana?', 'Di pasar pagi.', 0], ['Suka makanan pedas?', 'Suka.', 0]], ans: 'klinik', why: 'Urtikaria akut tanpa tanda anafilaksis: datang ke klinik untuk antihistamin & edukasi hindari pencetus. Ke IGD segera bila sesak, bengkak bibir, atau pingsan.' },
  { id: 'htk', from: 'Pak Hasan', who: '55 th', sex: 'L', msg: 'Dok, obat darah tinggi saya habis 3 hari. Tensi di rumah 150/95, tidak ada keluhan.', qs: [['Ada nyeri kepala hebat, nyeri dada, atau lemah separuh badan?', 'Tidak ada.', 1], ['Obat apa yang biasa diminum?', 'Amlodipin 5 mg sekali sehari.', 1], ['Suka nonton bola?', 'Suka, Dok.', 0], ['Punya hewan peliharaan?', 'Kucing satu.', 0]], ans: 'klinik', why: 'Hipertensi tanpa tanda gawat: kontrol ke klinik hari ini/besok untuk evaluasi & resep ulang — jangan putus obat.' },
  { id: 'luka', from: 'Mas Dimas', who: '19 th', sex: 'L', msg: 'Dok, jari saya teriris pisau dapur, lukanya 1 cm, sudah berhenti berdarah setelah ditekan.', qs: [['Jari bisa digerakkan normal & tidak kebas?', 'Bisa, tidak kebas.', 1], ['Lukanya kotor atau kena benda berkarat?', 'Pisau dapur bersih.', 1], ['Lagi masak apa?', 'Sayur sop.', 0], ['Pisaunya merek apa?', 'Tidak tahu, Dok.', 0]], ans: 'rumah', why: 'Luka kecil bersih: cuci air mengalir, tutup kasa/plester, pantau tanda infeksi. Datang bila luka menganga, berdarah lagi, atau tanda infeksi; cek status imunisasi tetanus.' },
];
const TELE_DISPO = [
  { id: 'igd', n: '🚑 Segera ke IGD / hubungi 119' },
  { id: 'klinik', n: '🏥 Datang ke klinik (hari ini/besok)' },
  { id: 'rumah', n: '🏠 Rawat di rumah + edukasi tanda bahaya' },
];

/* ---------------- kotak saran ---------------- */
const SARAN_PRAISE = ['Dokternya ramah & jelas menjelaskan obat.', 'Pelayanannya cepat, terima kasih!', 'Klinik bersih dan wangi.', 'Perawatnya sabar sekali dengan anak saya.', 'Senang ada penyuluhan sambil menunggu.'];
const SARAN_NAMES = ['Bu Rahma', 'Pak Joko', 'Mbak Lia', 'Pak Made', 'Bu Yanti', 'Mas Andi', 'Oma Tini', 'Kak Putri'];

/* ---------------- hadiah pasien ---------------- */
const GIFT_KINDS = [
  { id: 'kue', n: 'Sekotak kue lapis', ic: '🍰', inv: 'kue', q: 2 },
  { id: 'pisang', n: 'Pisang dari kebun', ic: '🍌', inv: 'pisang', q: 1 },
  { id: 'jeruk', n: 'Sekantong jeruk manis', ic: '🍊', inv: 'jeruk', q: 1 },
  { id: 'martabak', n: 'Martabak manis', ic: '🥞', inv: 'martabak', q: 1 },
  { id: 'surat', n: 'Surat terima kasih', ic: '💌', xp: 12 },
  { id: 'bunga', n: 'Buket bunga terima kasih', ic: '💐', decor: 'gift_flowers' },
  { id: 'jamu', n: 'Botol jamu kunyit asam', ic: '🥤', inv: 'jamu', q: 2 },
];

/* ---------------- target mingguan ---------------- */
const WEEK_TARGETS = [
  { id: 'pasien', n: 'Layani 20 pasien', goal: 20, k: 'served', ic: '🩺' },
  { id: 'bintang', n: 'Kumpulkan 10 ulasan ★4+', goal: 10, k: 'good', ic: '⭐' },
  { id: 'latih', n: 'Main 8 mini-game', goal: 8, k: 'mg', ic: '🎮' },
  { id: 'tele', n: 'Selesaikan 5 telekonsultasi', goal: 5, k: 'tele', ic: '💻' },
  { id: 'edu', n: 'Adakan 3 penyuluhan', goal: 3, k: 'edu', ic: '📢' },
  { id: 'bersih', n: 'Bersihkan 25 noda', goal: 25, k: 'clean', ic: '🧽' },
  { id: 'prio', n: 'Layani 6 pasien prioritas', goal: 6, k: 'prio', ic: '♿' },
];

/* ---------------- studio foto ---------------- */
const PHOTO_FRAMES = [
  { id: 'none', n: 'Tanpa bingkai' },
  { id: 'polaroid', n: 'Polaroid' },
  { id: 'klinik', n: 'Klinik' },
  { id: 'retro', n: 'TV retro' },
  { id: 'film', n: 'Rol film' },
];
const PHOTO_FILTERS = [
  { id: 'normal', n: 'Normal' },
  { id: 'hangat', n: 'Hangat' },
  { id: 'sepia', n: 'Sepia' },
  { id: 'malam', n: 'Malam' },
  { id: 'pastel', n: 'Pastel' },
  { id: 'hp', n: 'Hitam-putih' },
];
function photoFilter(cv, id) {
  if (id === 'normal') return;
  const ctx = cv.getContext('2d');
  const im = ctx.getImageData(0, 0, cv.width, cv.height);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    if (id === 'sepia') {
      r = l * 1.07 + 20;
      g = l * 0.87 + 8;
      b = l * 0.68;
    } else if (id === 'hp') {
      r = g = b = (l - 128) * 1.1 + 128;
    } else if (id === 'hangat') {
      r = r * 1.08 + 10;
      g = g * 1.02 + 4;
      b = b * 0.9;
    } else if (id === 'malam') {
      r = r * 0.55;
      g = g * 0.62 + 4;
      b = b * 0.85 + 26;
    } else if (id === 'pastel') {
      r = r * 0.72 + 70;
      g = g * 0.72 + 64;
      b = b * 0.72 + 72;
    }
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  ctx.putImageData(im, 0, 0);
}
/** Susun foto akhir (bingkai + filter + keterangan) dari jepretan layar. */
function composePhoto(snap, o, k) {
  const W = snap.width;
  const H = snap.height;
  const fr = o.frame || 'none';
  const pad = fr === 'none' ? 0 : Math.round(Math.min(W, H) * (fr === 'polaroid' ? 0.04 : 0.035));
  const bottom = fr === 'polaroid' ? Math.round(H * 0.16) : fr === 'film' ? Math.round(H * 0.09) : pad;
  const top = fr === 'film' ? Math.round(H * 0.09) : pad;
  const c = document.createElement('canvas');
  c.width = W + pad * 2;
  c.height = H + top + bottom;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const img = document.createElement('canvas');
  img.width = W;
  img.height = H;
  img.getContext('2d').drawImage(snap, 0, 0);
  photoFilter(img, o.filter || 'normal');
  const S = Math.max(1, k | 0);
  if (fr === 'polaroid') {
    ctx.fillStyle = '#fbf8f1';
    ctx.fillRect(0, 0, c.width, c.height);
  } else if (fr === 'klinik') {
    ctx.fillStyle = '#2f9c98';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffffff';
    for (let x = pad; x < c.width; x += pad * 4) {
      for (const y of [Math.round(pad / 2), c.height - Math.round(pad / 2)]) {
        ctx.fillRect(x - Math.round(pad * 0.3), y - Math.round(pad * 0.1), Math.round(pad * 0.6), Math.round(pad * 0.2));
        ctx.fillRect(x - Math.round(pad * 0.1), y - Math.round(pad * 0.3), Math.round(pad * 0.2), Math.round(pad * 0.6));
      }
    }
  } else if (fr === 'retro') {
    ctx.fillStyle = '#3a2f2a';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#5a4a40';
    ctx.fillRect(Math.round(pad / 3), Math.round(pad / 3), c.width - Math.round((pad * 2) / 3), c.height - Math.round((pad * 2) / 3));
  } else if (fr === 'film') {
    ctx.fillStyle = '#121216';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#e9e4d6';
    const hw = Math.round(top * 0.34);
    for (let x = Math.round(hw * 0.8); x < c.width; x += hw * 2) {
      ctx.fillRect(x, Math.round(top * 0.33), hw, Math.round(top * 0.34));
      ctx.fillRect(x, c.height - bottom + Math.round(bottom * 0.33), hw, Math.round(bottom * 0.34));
    }
  }
  ctx.drawImage(img, pad, top);
  if (fr === 'retro') {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = top; y < top + H; y += 3 * S) ctx.fillRect(pad, y, W, S);
  }
  // keterangan & cap hari
  const cap = (o.caption || '').toUpperCase().slice(0, 30);
  const stamp = o.stamp ? o.stampText || '' : '';
  const txtCol = fr === 'polaroid' ? '#3a3f4a' : '#ffffff';
  const draw = (str, x, y, align, scale) => {
    if (!str) return;
    const spr = pixelTextSprite(str, txtCol, fr === 'polaroid' ? null : OUTLINE_COL);
    const sc = scale || S;
    const w = spr.width * sc;
    const xx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.drawImage(spr, Math.round(xx), Math.round(y), w, spr.height * sc);
  };
  if (fr === 'polaroid') {
    draw(cap || 'PIXEL CLINIC', c.width / 2, H + top + bottom * 0.3, 'center', S * 2);
    if (stamp) draw(stamp, c.width / 2, H + top + bottom * 0.66, 'center', S);
  } else {
    if (cap) draw(cap, pad + 8 * S, top + 6 * S, 'left', S * 2);
    if (stamp) draw(stamp, c.width - pad - 6 * S, top + H - 12 * S, 'right', S);
  }
  return c;
}

{
  const P = PixelClinicGame.prototype;
  const X = (g) => g.x51();
  const short = (n) => String(n || '').split(' ').slice(0, 2).join(' ');

  /* ====================== PEKAN KESEHATAN ====================== */
  P.pekanData = function () {
    const D = X(this);
    const w = pekanIndex(this.st);
    if (!D.pekan || D.pekan.w !== w) D.pekan = { w, n: 0, done: false };
    return D.pekan;
  };
  P.openPekan = function () {
    const T = pekanTheme(this.st);
    const D = this.pekanData();
    const left = 7 - (((this.st.day - 1) % 7) + 0);
    this.openPanel('pekan', T.ic + ' ' + T.n, 'cal', (b) => {
      const hero = h('div', 'pcl-x51-hero');
      hero.style.setProperty('--x51c', CAMPAIGN_COL[T.id] || '#2f9c98');
      hero.append(h('div', 'pcl-x51-hero-ic', T.ic), h('div', 'pcl-x51-hero-tx', T.msg));
      b.appendChild(hero);
      b.appendChild(h('p', 'pcl-p pcl-small', 'Tema berganti tiap 7 hari game. Sisa ' + left + ' hari pada tema ini.'));
      const goal = 5;
      const bar = h('div', 'pcl-x51-prog');
      const fill = h('div', 'pcl-x51-prog-fill');
      fill.style.width = Math.min(100, (D.n / goal) * 100) + '%';
      bar.appendChild(fill);
      b.appendChild(h('div', 'pcl-strong', '🎯 Misi pekan: tangani ' + goal + ' pasien bertema (' + Math.min(D.n, goal) + '/' + goal + ')' + (D.done ? ' ✓' : '')));
      b.appendChild(bar);
      const cs = T.cases.map((id) => (PCL_CASE_BY_ID[id] ? PCL_CASE_BY_ID[id].name.split(' (')[0] : id)).join(' · ');
      b.appendChild(h('div', 'pcl-small pcl-muted', 'Kasus bertema: ' + cs + ' — dan kasus sejenis (ICD-10 ' + (T.icd || []).slice(0, 6).join(', ') + '…)' + (T.child ? ' serta semua pasien anak' : '') + '.'));
      b.appendChild(h('div', 'pcl-small', '📢 Penyuluhan bertopik "' + (EDU_BY[T.edu] ? EDU_BY[T.edu].t : '-') + '" memberi XP ganda pekan ini. Hadiah misi: 60 koin, 30 XP, reputasi +2.'));
      const row = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-endrow');
      row.append(this.btn('Buka papan penyuluhan', 'pcl-btn-ok', () => this.openPenyuluhan(), 'book'));
      b.appendChild(row);
    });
  };

  /* ====================== PENYULUHAN ====================== */
  P.eduListeners = function () {
    return this.patients.filter((p) => !p.gone && p.state === 'wait' && p.spotScene === 'lobby');
  };
  P.eduLabel = function () {
    const n = this.eduListeners().length;
    const done = this.st.daily.x51 && this.st.daily.x51.edu;
    return done ? '📢 Penyuluhan (sudah hari ini)' : '📢 Penyuluhan' + (n ? ' (' + n + ' pendengar)' : '');
  };
  P.openPenyuluhan = function () {
    const T = pekanTheme(this.st);
    const S = { topic: null, step: 0, qi: 0, ans: null, ok: 0, done: false };
    const panelFn = (b, pnl) => {
      const L = this.eduListeners();
      if (!S.topic) {
        b.appendChild(h('p', 'pcl-p', 'Pilih topik penyuluhan untuk ' + (L.length ? L.length + ' pasien yang menunggu' : 'ruang tunggu (belum ada pendengar — tetap bisa latihan)') + '. Tema pekan ini: ' + T.ic + ' ' + T.n + '.'));
        const grid = h('div', 'pcl-x51-topics');
        for (const t of EDU_TOPICS) {
          const bt = this.btn(t.ic + ' ' + t.t, 'pcl-btn-soft pcl-x51-topic' + (t.id === T.edu ? ' pcl-x51-topic-hot' : ''), () => {
            S.topic = t;
            pnl.refresh();
          });
          if (t.id === T.edu) bt.appendChild(h('span', 'pcl-xsmall', '🔥 Tema pekan — XP ganda'));
          grid.appendChild(bt);
        }
        b.appendChild(grid);
        return;
      }
      const t = S.topic;
      if (S.step < t.p.length) {
        b.appendChild(h('div', 'pcl-strong', t.ic + ' ' + t.t + ' — poin ' + (S.step + 1) + '/' + t.p.length));
        b.appendChild(h('div', 'pcl-x51-slide', t.p[S.step]));
        const aud = h('div', 'pcl-x51-aud');
        for (const p of L.slice(0, 10)) {
          const cv = makeCanvas(CHAR_W, 15);
          cv.getContext('2d').drawImage(getHeadSprite(p.look).canvas, 0, 0);
          cv.className = 'pcl-x51-audav';
          aud.appendChild(cv);
        }
        if (L.length) b.appendChild(aud);
        const row = h('div', 'pcl-row pcl-center pcl-mg-endrow');
        row.appendChild(this.btn(S.step + 1 < t.p.length ? 'Sampaikan & lanjut' : 'Lanjut ke tanya-jawab', 'pcl-btn-ok', () => {
          S.step++;
          this.audio.play('paper');
          for (const p of L) if (Math.random() < 0.5) this.emote(p, choice(['note', 'star', 'excl']), 1.3);
          pnl.refresh();
        }));
        b.appendChild(row);
        return;
      }
      if (!S.done) {
        const Q = t.q[S.qi];
        b.appendChild(h('div', 'pcl-strong', '🙋 Tanya-jawab ' + (S.qi + 1) + '/' + t.q.length));
        b.appendChild(h('p', 'pcl-p', Q.q));
        if (S.ans == null) {
          const grid = h('div', 'pcl-mg-opts');
          const order = shuffleArr(Q.o.map((o, i) => i));
          order.forEach((i, k) => grid.appendChild(this.btn(k + 1 + '. ' + Q.o[i], 'pcl-btn-soft pcl-mg-opt', () => {
            S.ans = i;
            if (i === Q.a) {
              S.ok++;
              this.audio.play('hit3');
              for (const p of L) this.emote(p, 'heart', 1.2);
            } else this.audio.play('hit1');
            pnl.refresh();
          })));
          b.appendChild(grid);
        } else {
          mgFb(b, S.ans === Q.a, Q.o[Q.a], S.ans === Q.a ? 'Pasien mengangguk paham.' : 'Luruskan dengan sabar — itulah gunanya penyuluhan.');
          const row = h('div', 'pcl-row pcl-center pcl-mg-endrow');
          row.appendChild(this.btn(S.qi + 1 < t.q.length ? 'Pertanyaan berikutnya' : 'Tutup penyuluhan', 'pcl-btn-ok', () => {
            if (S.qi + 1 < t.q.length) {
              S.qi++;
              S.ans = null;
            } else this.finishEdu(S, L, T);
            pnl.refresh();
          }));
          b.appendChild(row);
        }
        return;
      }
      b.appendChild(h('div', 'pcl-mg-result', ''));
      const box = b.lastChild;
      box.appendChild(h('div', 'pcl-mg-stars', '📢'));
      box.appendChild(h('div', 'pcl-mg-rtitle', 'Penyuluhan "' + t.t + '" selesai'));
      box.appendChild(h('div', 'pcl-mg-rline', S.summary || ''));
    };
    this.openPanel('edu', 'Penyuluhan Ruang Tunggu', 'book', panelFn, { wide: true, cls: 'pcl-doc' });
  };
  P.finishEdu = function (S, L, T) {
    S.done = true;
    const d = this.st.daily;
    d.x51 = d.x51 || {};
    const first = !d.x51.edu;
    d.x51.edu = true;
    if (!first) {
      S.summary = 'Latihan penyuluhan (hadiah penuh sekali sehari). Benar ' + S.ok + '/' + S.topic.q.length + '.';
      return;
    }
    const hot = S.topic.id === T.edu;
    let xp = 8 + S.ok * 4;
    if (hot) xp *= 2;
    const coins = Math.min(60, L.length * 8);
    this.gainXP(xp);
    if (coins) this.addCoins(coins);
    for (const p of L) {
      p.edu = true;
      if (p.need === 'bosan') p.needDone = true;
    }
    if (L.length >= 3) this.st.rep = (this.st.rep || 0) + 1;
    const D = X(this);
    D.eduN = (D.eduN || 0) + 1;
    this.weekBump('edu', 1);
    if (this.checkAch) this.checkAch();
    S.summary = L.length + ' pasien mendengarkan · benar ' + S.ok + '/' + S.topic.q.length + ' · +' + xp + ' XP' + (coins ? ' · +' + coins + ' koin' : '') + (hot ? ' (XP ganda tema pekan)' : '') + (L.length >= 3 ? ' · reputasi +1' : '') + '. Pasien yang menunggu jadi lebih sabar.';
    this.requestSave();
  };

  /* ====================== KOTAK SARAN ====================== */
  P.saranData = function () {
    const D = X(this);
    if (!D.saran || D.saran.day !== this.st.day) {
      D.saran = { day: this.st.day, notes: this.makeSaran(), handled: 0 };
    }
    return D.saran;
  };
  P.makeSaran = function () {
    const out = [];
    const C = this.careData ? this.careData() : null;
    const nm = () => choice(SARAN_NAMES);
    const clean = this.roomClean ? this.roomClean('lobby') : 1;
    if (clean < 0.8) out.push({ k: 'dirt', from: nm(), t: 'Lantai lobi kadang kotor dan licin, Dok. Takut anak saya terpeleset.', acts: [['🧽 Bersihkan lobi sekarang', 'clean'], ['🙏 Balas permohonan maaf', 'thanks']] });
    if (this.lobbyCool && !this.lobbyCool()) out.push({ k: 'ac', from: nm(), t: 'Ruang tunggunya panas sekali siang hari.', acts: [['❄️ Nyalakan AC lobi', 'ac'], ['🙏 Balas terima kasih', 'thanks']] });
    const badWait = C && C.rev ? C.rev.filter((r) => r.d >= this.st.day - 2 && /lama|antre|menunggu/i.test(r.t)).length : 0;
    if (badWait || Math.random() < 0.3) out.push({ k: 'wait', from: nm(), t: 'Antrean lama, kasihan yang sudah sepuh menunggu berdiri.', acts: [[X(this).prio && X(this).prio.on === false ? '♿ Aktifkan antrean prioritas' : '♿ Antrean prioritas sudah aktif — umumkan', 'prio'], ['🪑 Lihat upgrade kursi tunggu', 'fac']] });
    if (Math.random() < 0.45) out.push({ k: 'kids', from: nm(), t: 'Anak saya senang sekali ada pojok bermain. Mainannya ditambah, ya!', acts: [['🧸 Temani anak bermain', 'kids'], ['🙏 Balas terima kasih', 'thanks']] });
    if (Math.random() < 0.4) out.push({ k: 'radio', from: nm(), t: 'Bagaimana kalau radio di lobi memutar info kesehatan?', acts: [['📻 Putar info kesehatan', 'radio'], ['🙏 Balas terima kasih', 'thanks']] });
    out.push({ k: 'praise', from: nm(), t: choice(SARAN_PRAISE), acts: [['💌 Balas ucapan terima kasih', 'thanks']] });
    return shuffleArr(out).slice(0, 3);
  };
  P.saranUnread = function () {
    const D = X(this);
    if (!D.saran || D.saran.day !== this.st.day) return true;
    return D.saran.notes.some((n) => !n.done);
  };
  P.saranLabel = function () {
    const S = this.saranData();
    const n = S.notes.filter((x) => !x.done).length;
    return '📮 Kotak Saran' + (n ? ' (' + n + ' baru)' : '');
  };
  P.saranAct = function (note, fx) {
    if (note.done) return;
    note.done = fx;
    const S = this.saranData();
    S.handled++;
    let msg = '';
    if (fx === 'clean') {
      const C = this.careData();
      const n = (C.dirt.lobby || []).length;
      C.dirt.lobby = [];
      C.total = (C.total || 0) + n;
      this.st.time += 15;
      msg = 'Lobi dibersihkan menyeluruh (' + n + ' noda, +15 menit).';
    } else if (fx === 'ac') {
      const sc = this.scenes.lobby;
      const ac = sc && sc.objects.find((o) => o.type === 'ac_stand');
      if (ac && ac.data && ac.data.on === false) this.toggleObj(ac);
      msg = 'AC lobi menyala — ruang tunggu sejuk.';
    } else if (fx === 'prio') {
      this.prioData().on = true;
      msg = 'Antrean prioritas aktif: lansia, ibu hamil, balita & pasien bertongkat didahulukan.';
    } else if (fx === 'fac') {
      setTimeout(() => this.openFacility && this.openFacility(), 50);
      msg = 'Membuka fasilitas…';
    } else if (fx === 'kids') {
      setTimeout(() => this.startMG('balok', { onDone: (sc) => this.kidsCheer(sc) }), 50);
      msg = 'Ayo main balok!';
    } else if (fx === 'radio') {
      this.setRadio('info');
      msg = 'Radio lobi memutar info kesehatan.';
    } else msg = 'Balasan terkirim. Pasien merasa didengar.';
    if (S.handled <= 3) {
      this.gainXP(3);
      this.st.rep = (this.st.rep || 0) + (fx === 'thanks' ? 0.5 : 1);
    }
    X(this).saranN = (X(this).saranN || 0) + 1;
    this.refreshVariants('suggestion_box');
    this.toast('📮 ' + msg);
    this.requestSave();
  };
  P.openSaran = function () {
    this.openPanel('saran', 'Kotak Saran Pasien', 'note', (b, pnl) => {
      const S = this.saranData();
      b.appendChild(h('p', 'pcl-p pcl-small', 'Saran ditulis pasien kemarin & pagi ini. Tindak lanjuti untuk menaikkan reputasi (maks. 3 per hari).'));
      for (const n of S.notes) {
        const card = h('div', 'pcl-x51-note' + (n.done ? ' pcl-x51-note-done' : ''));
        card.append(h('div', 'pcl-x51-note-tx', '“' + n.t + '”'), h('div', 'pcl-xsmall pcl-muted', '— ' + n.from));
        if (!n.done) {
          const row = h('div', 'pcl-row pcl-wrap');
          for (const [lab, fx] of n.acts) row.appendChild(this.btn(lab, 'pcl-btn-soft pcl-btn-sm', () => (this.saranAct(n, fx), pnl.refresh())));
          card.appendChild(row);
        } else card.appendChild(h('div', 'pcl-xsmall', '✓ Ditindaklanjuti'));
        b.appendChild(card);
      }
    });
  };

  /* ====================== HADIAH PASIEN ====================== */
  P.giftData = function () {
    const D = X(this);
    D.gift = D.gift || { pend: [], opened: 0 };
    return D.gift;
  };
  P.giftArrive = function (pt) {
    const G = this.giftData();
    if (G.pend.length >= 3) return;
    G.pend.push({ from: pt.name, k: choice(GIFT_KINDS).id, d: this.st.day });
    this.staffSay('resepsionis', 'ADA TITIPAN!');
    this.toast('🎁 ' + pt.name + ' menitipkan hadiah untukmu di meja pendaftaran!', 'good');
  };
  P.openGift = function () {
    const G = this.giftData();
    const gft = G.pend[0];
    if (!gft) return this.toast('Belum ada titipan hadiah.');
    const K = GIFT_KINDS.find((x) => x.id === gft.k) || GIFT_KINDS[0];
    let opened = false;
    this.openPanel('gift', 'Hadiah dari Pasien', 'heart', (b, pnl) => {
      const box = h('div', 'pcl-x51-gift' + (opened ? ' pcl-x51-gift-open' : ''));
      box.append(h('div', 'pcl-x51-gift-box', opened ? K.ic : '🎁'), h('div', 'pcl-x51-gift-from', opened ? K.n : 'Titipan dari ' + gft.from));
      b.appendChild(box);
      if (!opened) {
        const row = h('div', 'pcl-row pcl-center pcl-mg-endrow');
        row.appendChild(this.btn('Buka hadiah', 'pcl-btn-ok', () => {
          opened = true;
          G.pend.shift();
          G.opened++;
          this.audio.play('quest');
          if (K.inv) {
            const T = this.townData();
            T.inv[K.inv] = (T.inv[K.inv] || 0) + (K.q || 1);
          }
          if (K.decor) this.st.house.inv[K.decor] = (this.st.house.inv[K.decor] || 0) + 1;
          if (K.xp) this.gainXP(K.xp);
          if (this.checkAch) this.checkAch();
          this.requestSave();
          pnl.refresh();
        }, 'heart'));
        b.appendChild(row);
      } else {
        b.appendChild(h('p', 'pcl-p pcl-center', '“Terima kasih banyak, Dok, sudah merawat saya dengan sabar.” — ' + gft.from));
        b.appendChild(h('div', 'pcl-small pcl-muted pcl-center', K.inv ? 'Masuk ke Tas (tombol G).' : K.decor ? 'Masuk ke tas dekorasi rumah.' : 'Disimpan di hati (+' + K.xp + ' XP).'));
        if (G.pend.length) {
          const row = h('div', 'pcl-row pcl-center pcl-mg-endrow');
          row.appendChild(this.btn('Buka hadiah berikutnya (' + G.pend.length + ')', 'pcl-btn-soft', () => this.openGift()));
          b.appendChild(row);
        }
      }
    });
  };

  /* ====================== ALBUM PASIEN ====================== */
  P.albumAdd = function (pt) {
    if (!pt || !pt.look || pt.albumed) return;
    pt.albumed = true;
    const D = X(this);
    const L = pt.look;
    const look = {};
    for (const k of Object.keys(L)) if (typeof L[k] !== 'object') look[k] = L[k];
    D.album.unshift({ n: pt.name, a: pt.ageText || '', s: pt.sex || '', l: look, c: pt.caseId, sc: pt.result ? pt.result.score : 0, r: pt._stars || 0, d: this.st.day, ch: !!pt.child, el: (pt.age || 0) >= 60 });
    if (D.album.length > 160) D.album.length = 160;
    D.albumTotal = (D.albumTotal || 0) + 1;
    D.cases = D.cases || {};
    D.cases[pt.caseId] = (D.cases[pt.caseId] || 0) + 1;
  };
  P.openAlbum = function () {
    let filt = 'all';
    this.openPanel('album', 'Album Pasien', 'book', (b, pnl) => {
      const D = X(this);
      const nCase = Object.keys(D.cases || {}).length;
      const head = h('div', 'pcl-x51-albhead');
      head.append(h('div', null, '🖼️ ' + (D.albumTotal || 0) + ' pasien tercatat'), h('div', null, '📚 Koleksi kasus ' + nCase + '/' + PCL_CASES.length));
      b.appendChild(head);
      const tabs = h('div', 'pcl-seg');
      for (const [k, n] of [['all', 'Semua'], ['anak', 'Anak'], ['lansia', 'Lansia'], ['bintang', '★ Terbaik']]) tabs.appendChild(this.btn(n, 'pcl-tab pcl-tab-sm' + (filt === k ? ' pcl-on' : ''), () => ((filt = k), pnl.refresh())));
      b.appendChild(tabs);
      const list = D.album.filter((e) => (filt === 'anak' ? e.ch : filt === 'lansia' ? e.el : filt === 'bintang' ? e.sc >= 85 : true));
      if (!list.length) {
        b.appendChild(h('p', 'pcl-p pcl-muted', 'Belum ada pasien di album ini. Pasien yang pulang setelah kamu tangani akan tercatat di sini.'));
        return;
      }
      const grid = h('div', 'pcl-x51-album');
      for (const e of list.slice(0, 60)) {
        const card = h('div', 'pcl-x51-alb');
        const cv = makeCanvas(CHAR_W, 15);
        try {
          cv.getContext('2d').drawImage(getHeadSprite(e.l).canvas, 0, 0);
        } catch (err) {
          /* tampilan lama */
        }
        cv.className = 'pcl-x51-albav';
        const c = PCL_CASE_BY_ID[e.c];
        card.append(cv, h('div', 'pcl-x51-albn', e.n), h('div', 'pcl-xsmall pcl-muted', e.a + ' · hari ' + e.d), h('div', 'pcl-xsmall', c ? c.name.split(' (')[0] : '-'), h('div', 'pcl-x51-albs', e.sc >= 85 ? '★★★' : e.sc >= 65 ? '★★☆' : '★☆☆'));
        grid.appendChild(card);
      }
      b.appendChild(grid);
    }, { wide: true, cls: 'pcl-doc' });
  };

  /* ====================== EMOTE & GESTUR ====================== */
  const EMOTES = [
    ['heart', '❤️', 'Sayang'],
    ['star', '⭐', 'Hebat!'],
    ['note', '🎵', 'Bersenandung'],
    ['check', '✅', 'Siap!'],
    ['excl', '❗', 'Perhatian'],
    ['q', '❓', 'Bingung'],
    ['sweat', '😅', 'Fiuh'],
    ['zz', '💤', 'Ngantuk'],
  ];
  P.openEmotes = function () {
    this.openPanel('emote', 'Emote & Gestur (V)', 'heart', (b) => {
      const grid = h('div', 'pcl-x51-emotes');
      EMOTES.forEach(([k, ic, n], i) => {
        const bt = this.btn(ic, 'pcl-btn-soft pcl-x51-emo', () => {
          this.closePanel(true);
          this.doEmote(k);
        });
        bt.appendChild(h('span', 'pcl-xsmall', i + 1 + '. ' + n));
        grid.appendChild(bt);
      });
      b.appendChild(grid);
      b.appendChild(h('p', 'pcl-xsmall pcl-muted', 'Pasien & staf di dekatmu ikut bereaksi — pasien yang bosan jadi terhibur.'));
    });
  };
  P.doEmote = function (k) {
    const p = this.player;
    this.emote(p, k, 1.8);
    this.audio.play(k === 'note' ? 'bubble' : 'click');
    const sid = this.scene.id;
    let cheered = 0;
    const near = (q) => Math.hypot(q.a - p.a, q.b - p.b) <= 3.2;
    setTimeout(() => {
      for (const pt of this.patients) {
        if (pt.gone || pt.scene !== sid || !near(pt)) continue;
        const kind = k === 'q' ? 'q' : k === 'zz' ? 'zz' : k === 'excl' ? 'excl' : choice(['heart', 'note', 'star']);
        this.emote(pt, kind, 1.5);
        if (pt.state === 'wait' && k !== 'zz' && k !== 'excl') {
          if (pt.need === 'bosan' && !pt.needDone) pt.needDone = true;
          if (!pt.cheer) {
            pt.cheer = true;
            cheered++;
          }
        }
      }
      for (const s of this.staff || []) if (s.scene === sid && near(s)) this.emote(s, k === 'zz' ? 'zz' : 'heart', 1.4);
      if (this.cat && (this.cat.scene || 'yard') === sid && near(this.cat)) this.emote(this.cat, 'heart', 1.4);
      if (cheered && this.x51Once('emote', 5)) this.gainXP(1);
    }, 380);
  };

  /* ====================== ANTREAN PRIORITAS ====================== */
  P.prioData = function () {
    const D = X(this);
    D.prio = D.prio || { on: true, n: 0 };
    return D.prio;
  };
  P.isPrio = function (pt) {
    if (!pt || pt.unit !== 'poli') return false;
    const L = pt.look || {};
    return (pt.age || 0) >= 60 || !!L.preg || (!!pt.child && (pt.age || 9) <= 5) || !!L.cane;
  };
  const _cn = P.callNext;
  P.callNext = function (by) {
    const pr = this.prioData();
    if (!pr.on) return _cn.call(this, by);
    const waiting = this.patients.filter((p) => p.state === 'wait' && p.unit === 'poli').sort((p, q) => (this.isPrio(q) ? 1 : 0) - (this.isPrio(p) ? 1 : 0) || p.q - q.q);
    if (!waiting.length) return _cn.call(this, by);
    return this.callToPoli(waiting[0], by);
  };

  /* ====================== RADIO LOBI ====================== */
  const RADIO_TIPS = ['Minum air putih ±8 gelas sehari.', 'Cuci tangan pakai sabun sebelum makan.', 'Tidur cukup 7–8 jam untuk dewasa.', 'Batasi gula, garam & lemak.', 'Ajak keluarga cek tensi rutin.', 'Imunisasi rutin lengkap lindungi buah hati.', 'Gerak badan 30 menit sehari.', 'Buang sampah pada tempatnya — cegah nyamuk DBD.'];
  P.radioData = function () {
    const D = X(this);
    D.radio = D.radio || { mode: 'off', track: 0 };
    return D.radio;
  };
  P.radioLabel = function () {
    const R = this.radioData();
    return '📻 Radio Lobi (' + (R.mode === 'musik' ? 'musik' : R.mode === 'info' ? 'info kesehatan' : 'mati') + ')';
  };
  P.setRadio = function (mode, track) {
    const R = this.radioData();
    R.mode = mode;
    if (mode === 'musik' && track != null) {
      R.track = track;
      const s = this.settings;
      s.track = track;
      if (!s.music) {
        s.music = true;
        this.audio.setMusic(true);
      }
      this.audio.setTrack(track);
      this.audio.unlock();
    }
    this.refreshVariants('radio_lobi');
    this.requestSave();
  };
  P.openRadio = function () {
    this.openPanel('radio', 'Radio Lobi', 'note', (b, pnl) => {
      const R = this.radioData();
      b.appendChild(h('p', 'pcl-p pcl-small', 'Radio yang menyala membuat pasien di lobi lebih lambat bosan. Mode info kesehatan juga menampilkan tips berkala.'));
      const grid = h('div', 'pcl-x51-choose');
      PIXEL_TRACKS.forEach((T, i) => grid.appendChild(this.btn('🎵 ' + T.name, 'pcl-btn-soft pcl-x51-chbtn' + (R.mode === 'musik' && R.track === i ? ' pcl-on' : ''), () => (this.setRadio('musik', i), this.toast('📻 Memutar ' + T.name), pnl.refresh()))));
      grid.appendChild(this.btn('📰 Info kesehatan', 'pcl-btn-soft pcl-x51-chbtn' + (R.mode === 'info' ? ' pcl-on' : ''), () => (this.setRadio('info'), this.toast('📻 Info kesehatan berkumandang.'), pnl.refresh())));
      grid.appendChild(this.btn('⏻ Matikan radio', 'pcl-btn-ghost pcl-x51-chbtn' + (R.mode === 'off' ? ' pcl-on' : ''), () => (this.setRadio('off'), pnl.refresh())));
      b.appendChild(grid);
    });
  };

  /* ====================== RAPOR & TARGET MINGGUAN ====================== */
  P.weekData = function () {
    const D = X(this);
    const w = pekanIndex(this.st);
    if (!D.week) D.week = { w, served: 0, good: 0, ratN: 0, ratSum: 0, mg: 0, tele: 0, edu: 0, clean: 0, prio: 0, coins: 0, target: null };
    return D.week;
  };
  P.weekBump = function (k, n) {
    const W = this.weekData();
    W[k] = (W[k] || 0) + (n || 1);
    const T = W.target;
    if (T && !T.done && T.k === k && W[k] >= T.goal) {
      T.done = true;
      this.addCoins(80);
      this.gainXP(40);
      this.toast('🎯 Target mingguan tercapai: ' + T.n + '! +80 koin, +40 XP', 'good');
      this.audio.play('quest');
    }
  };
  P.weekGrade = function (W) {
    const avg = W.ratN ? W.ratSum / W.ratN : 0;
    let pts = 0;
    pts += avg >= 4.5 ? 4 : avg >= 4 ? 3 : avg >= 3.5 ? 2 : avg >= 3 ? 1 : 0;
    pts += W.served >= 25 ? 3 : W.served >= 15 ? 2 : W.served >= 6 ? 1 : 0;
    pts += W.mg + W.tele + W.edu >= 10 ? 2 : W.mg + W.tele + W.edu >= 4 ? 1 : 0;
    pts += W.target && W.target.done ? 1 : 0;
    return pts >= 9 ? 'A' : pts >= 7 ? 'B' : pts >= 5 ? 'C' : pts >= 3 ? 'D' : 'E';
  };
  P.weekRollover = function () {
    const D = X(this);
    const w = pekanIndex(this.st);
    const W = this.weekData();
    if (W.w === w) return false;
    const grade = this.weekGrade(W);
    D.lastWeek = Object.assign({}, W, { grade, avg: W.ratN ? W.ratSum / W.ratN : 0 });
    D.grades = D.grades || [];
    D.grades.unshift(grade);
    if (D.grades.length > 12) D.grades.length = 12;
    if (grade === 'A') D.gradeA = (D.gradeA || 0) + 1;
    D.week = { w, served: 0, good: 0, ratN: 0, ratSum: 0, mg: 0, tele: 0, edu: 0, clean: 0, prio: 0, coins: 0, target: null, pick: shuffleArr(WEEK_TARGETS.slice()).slice(0, 3).map((t) => t.id) };
    D.showRapor = true;
    if (this.checkAch) this.checkAch();
    return true;
  };
  P.openRapor = function () {
    this.openPanel('rapor', 'Rapor & Target Mingguan', 'note', (b, pnl) => {
      const D = X(this);
      const W = this.weekData();
      const L = D.lastWeek;
      if (L) {
        const card = h('div', 'pcl-x51-rapor');
        card.append(h('div', 'pcl-x51-grade pcl-x51-grade-' + L.grade, L.grade), h('div', 'pcl-x51-rapor-tx'));
        const tx = card.lastChild;
        tx.appendChild(h('div', 'pcl-strong', 'Rapor minggu lalu'));
        for (const [n, v] of [['Pasien dilayani', L.served], ['Rata-rata ulasan', L.avg ? L.avg.toFixed(1) + ' ★' : '-'], ['Mini-game & latihan', L.mg], ['Telekonsultasi', L.tele], ['Penyuluhan', L.edu], ['Noda dibersihkan', L.clean], ['Koin didapat', L.coins], ['Target', L.target ? L.target.n + (L.target.done ? ' ✓' : ' ✗') : 'tidak dipilih']]) tx.appendChild(h('div', 'pcl-small', n + ': ' + v));
        b.appendChild(card);
      } else b.appendChild(h('p', 'pcl-p pcl-muted', 'Rapor pertama terbit di awal minggu game berikutnya (setiap 7 hari).'));
      b.appendChild(h('div', 'pcl-sub', 'Minggu ini (hari ' + (((this.st.day - 1) % 7) + 1) + '/7)'));
      const avg = W.ratN ? (W.ratSum / W.ratN).toFixed(1) + ' ★' : '-';
      b.appendChild(h('div', 'pcl-small', 'Pasien ' + W.served + ' · ulasan ' + avg + ' · mini-game ' + W.mg + ' · telekonsultasi ' + W.tele + ' · penyuluhan ' + W.edu + ' · noda ' + W.clean + ' · prioritas ' + W.prio));
      if (W.target) {
        const T = W.target;
        const cur = Math.min(T.goal, W[T.k] || 0);
        b.appendChild(h('div', 'pcl-strong', T.ic + ' Target: ' + T.n + ' (' + cur + '/' + T.goal + ')' + (T.done ? ' ✓' : '')));
        const bar = h('div', 'pcl-x51-prog');
        const fill = h('div', 'pcl-x51-prog-fill');
        fill.style.width = (cur / T.goal) * 100 + '%';
        bar.appendChild(fill);
        b.appendChild(bar);
      } else {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Pilih satu target minggu ini (hadiah 80 koin + 40 XP):'));
        const ids = W.pick || shuffleArr(WEEK_TARGETS.slice()).slice(0, 3).map((t) => t.id);
        W.pick = ids;
        const grid = h('div', 'pcl-x51-choose');
        for (const id of ids) {
          const T = WEEK_TARGETS.find((t) => t.id === id);
          if (!T) continue;
          grid.appendChild(this.btn(T.ic + ' ' + T.n, 'pcl-btn-soft pcl-x51-chbtn', () => {
            W.target = Object.assign({ done: false }, T);
            if ((W[T.k] || 0) >= T.goal) this.weekBump(T.k, 0);
            this.audio.play('buy');
            this.requestSave();
            pnl.refresh();
          }));
        }
        b.appendChild(grid);
      }
    });
  };

  /* ====================== STUDIO FOTO ====================== */
  P.savePhotoCanvas = async function (c) {
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    if (!blob) throw new Error('kanvas kosong');
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    const name = 'Pixel Clinic Studio ' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + '.' + p2(d.getMinutes()) + '.' + p2(d.getSeconds()) + '.png';
    const app = this.opts && this.opts.app;
    if (app && app.vault && app.vault.createBinary) {
      const dir = String(this.opts.photoDir || 'Pixel Clinic').replace(/\/+$/, '');
      if (!app.vault.getAbstractFileByPath(dir)) {
        try {
          await app.vault.createFolder(dir);
        } catch (e) {
          /* sudah ada */
        }
      }
      const path = dir + '/' + name;
      await app.vault.createBinary(path, await blob.arrayBuffer());
      this.lastPhoto = path;
      this.toast('📸 Foto studio tersimpan: ' + path, 'good');
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      this.lastPhoto = name;
      this.toast('📸 Foto studio diunduh: ' + name, 'good');
    }
  };
  P.openStudio = function () {
    const D = X(this);
    const O = (D.studio = D.studio || { frame: 'polaroid', filter: 'normal', stamp: true, caption: '' });
    this.render();
    const snap = document.createElement('canvas');
    snap.width = this.canvas.width;
    snap.height = this.canvas.height;
    snap.getContext('2d').drawImage(this.canvas, 0, 0);
    // pratinjau kecil (hemat proses filter)
    const prevW = Math.min(360, snap.width);
    const small = document.createElement('canvas');
    small.width = prevW;
    small.height = Math.round((snap.height * prevW) / snap.width);
    const sctx = small.getContext('2d');
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(snap, 0, 0, small.width, small.height);
    const stampText = () => 'HARI ' + this.st.day + '  ' + fmtClock(this.st.time);
    this.openPanel('studio', 'Studio Foto', 'eye', (b, pnl) => {
      const pv = composePhoto(small, Object.assign({}, O, { stampText: stampText() }), 1);
      pv.className = 'pcl-x51-photo';
      b.appendChild(pv);
      const row1 = h('div', 'pcl-seg pcl-wrap');
      for (const F of PHOTO_FRAMES) row1.appendChild(this.btn(F.n, 'pcl-tab pcl-tab-sm' + (O.frame === F.id ? ' pcl-on' : ''), () => ((O.frame = F.id), pnl.refresh())));
      const row2 = h('div', 'pcl-seg pcl-wrap');
      for (const F of PHOTO_FILTERS) row2.appendChild(this.btn(F.n, 'pcl-tab pcl-tab-sm' + (O.filter === F.id ? ' pcl-on' : ''), () => ((O.filter = F.id), pnl.refresh())));
      b.append(h('div', 'pcl-sub', 'Bingkai'), row1, h('div', 'pcl-sub', 'Filter'), row2);
      const inp = h('input', 'pcl-x51-cap');
      inp.type = 'text';
      inp.maxLength = 30;
      inp.placeholder = 'Keterangan foto (opsional)…';
      inp.value = O.caption || '';
      inp.addEventListener('change', () => {
        O.caption = inp.value;
        pnl.refresh();
      });
      b.append(h('div', 'pcl-sub', 'Keterangan'), inp);
      const row3 = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-endrow');
      row3.append(
        this.btn(O.stamp ? 'Cap hari: nyala' : 'Cap hari: mati', 'pcl-btn-ghost', () => ((O.stamp = !O.stamp), pnl.refresh())),
        this.btn('Simpan foto', 'pcl-btn-ok', async () => {
          O.caption = inp.value;
          try {
            const full = composePhoto(snap, Object.assign({}, O, { stampText: stampText() }), Math.max(1, this.S | 0));
            await this.savePhotoCanvas(full);
            X(this).photos = (X(this).photos || 0) + 1;
            this.audio.noise(0.05, { freq: 3000, vol: 0.06, filter: 'highpass' });
            this.requestSave();
          } catch (e) {
            console.error('[Pixel Clinic] studio foto', e);
            this.toast('Gagal menyimpan foto.', 'bad');
          }
        }, 'eye')
      );
      b.appendChild(row3);
    }, { wide: true, cls: 'pcl-doc' });
  };

  /* ====================== KEBUN TOGA ====================== */
  P.togaKey = function (o) {
    if (!o.uid) {
      const it = this.st.house.items.find((x) => x.type === o.type && x.a === o.a && x.b === o.b);
      const id = 't' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
      if (it) it.uid = it.uid || id;
      o.uid = (it && it.uid) || id;
    }
    return String(o.uid);
  };
  P.togaState = function (o) {
    const D = X(this);
    return D.toga[this.togaKey(o)] || null;
  };
  P.togaVariant = function (o) {
    const s = this.togaState(o);
    if (!s || !s.k) return '';
    return s.k + Math.min(3, s.st || 0);
  };
  P.togaLabel = function (o) {
    const s = this.togaState(o);
    if (!s || !s.k) return '🌱 Tanam TOGA';
    const T = TOGA_PLANTS[s.k];
    if ((s.st || 0) >= 3) return '🌿 Panen ' + T.name;
    return s.lw === this.st.day ? '🌿 ' + T.name + ' (sudah disiram)' : '💧 Siram ' + T.name;
  };
  P.openToga = function (o) {
    if (!o) return;
    const D = X(this);
    const key = this.togaKey(o);
    this.openPanel('toga', 'Kebun TOGA', 'cozy', (b, pnl) => {
      const s = D.toga[key];
      if (!s || !s.k) {
        b.appendChild(h('p', 'pcl-p', 'Tanaman Obat Keluarga: pilih bibit untuk pot ini. Siram sekali sehari — panen setelah 3 hari disiram.'));
        const grid = h('div', 'pcl-x51-choose');
        for (const k of Object.keys(TOGA_PLANTS)) {
          const T = TOGA_PLANTS[k];
          const bt = this.btn(T.ic + ' ' + T.name, 'pcl-btn-soft pcl-x51-chbtn', () => {
            D.toga[key] = { k, st: 0, w: 0, lw: 0, p: this.st.day };
            o.variant = this.togaVariant(o);
            this.audio.play('place');
            this.requestSave();
            pnl.refresh();
          });
          bt.appendChild(h('span', 'pcl-xsmall pcl-muted', T.use));
          grid.appendChild(bt);
        }
        b.appendChild(grid);
      } else {
        const T = TOGA_PLANTS[s.k];
        const stg = Math.min(3, s.st || 0);
        b.appendChild(h('div', 'pcl-strong', T.ic + ' ' + T.name + ' — ' + ['bibit', 'tunas', 'tumbuh', 'siap panen'][stg]));
        const dots = h('div', 'pcl-x51-stage');
        for (let i = 1; i <= 3; i++) dots.appendChild(h('span', i <= stg ? 'pcl-on' : '', '●'));
        b.appendChild(dots);
        b.appendChild(h('div', 'pcl-small', T.use));
        const row = h('div', 'pcl-row pcl-center pcl-wrap pcl-mg-endrow');
        if (stg >= 3) {
          row.appendChild(this.btn('🌿 Panen', 'pcl-btn-ok', () => {
            D.herb[s.k] = (D.herb[s.k] || 0) + 2;
            D.harvest = (D.harvest || 0) + 1;
            delete D.toga[key];
            o.variant = '';
            this.gainXP(8);
            this.addCoins(10);
            this.burst('sparkle', o, 8);
            this.audio.play('quest');
            this.toast('Panen ' + T.name + ' ×2! (+8 XP, +10 koin)', 'good');
            if (this.checkAch) this.checkAch();
            this.requestSave();
            pnl.refresh();
          }));
        } else if (s.lw !== this.st.day) {
          row.appendChild(this.btn('💧 Siram', 'pcl-btn-ok', () => {
            s.lw = this.st.day;
            s.w = (s.w || 0) + 1;
            s.st = Math.min(3, (s.st || 0) + 1);
            o.variant = this.togaVariant(o);
            this.burst('drop', o, 5);
            this.audio.play('drink');
            this.gainXP(2);
            this.requestSave();
            pnl.refresh();
          }));
        } else row.appendChild(h('span', 'pcl-small pcl-muted', 'Sudah disiram hari ini. Datang lagi besok!'));
        b.appendChild(row);
      }
      // stok herbal & seduh jamu
      const herbs = Object.keys(D.herb).filter((k) => D.herb[k] > 0);
      if (herbs.length) {
        b.appendChild(h('div', 'pcl-sub', 'Stok herbal'));
        const row = h('div', 'pcl-row pcl-wrap');
        for (const k of herbs) {
          const T = TOGA_PLANTS[k];
          row.appendChild(this.btn(T.ic + ' Seduh ' + T.name + ' (' + D.herb[k] + ')', 'pcl-btn-soft pcl-btn-sm', () => {
            if (!this.x51Once('jamu')) return this.toast('Cukup satu minuman herbal sehari.');
            D.herb[k]--;
            this.addEnergy(12);
            this.emote(this.player, 'heart', 1.4);
            this.toast('Minuman ' + T.name + ' hangat (+12 energi). Herbal bukan pengganti obat medis.');
            this.requestSave();
            pnl.refresh();
          }));
        }
        b.appendChild(row);
      }
      b.appendChild(h('div', 'pcl-xsmall pcl-muted', 'TOGA mendukung kesehatan keluarga sehari-hari; bukan pengganti pemeriksaan & obat dari tenaga kesehatan.'));
    });
  };

  /* ====================== TELEKONSULTASI ====================== */
  P.teleData = function () {
    const D = X(this);
    if (!D.tele || D.tele.day !== this.st.day) {
      const prev = (D.tele && D.tele.list) || [];
      const pool = shuffleArr(TELE_CASES.filter((c) => !prev.includes(c.id)));
      D.tele = { day: this.st.day, list: pool.slice(0, 3).map((c) => c.id), res: {}, okN: (D.tele && D.tele.okN) || 0, n: (D.tele && D.tele.n) || 0 };
    }
    return D.tele;
  };
  P.teleLabel = function () {
    const T = this.teleData();
    const n = T.list.filter((id) => !T.res[id]).length;
    return '💻 Telekonsultasi' + (n ? ' (' + n + ' pesan)' : '');
  };
  P.openTele = function (caseId) {
    const T = this.teleData();
    if (!caseId) {
      this.openPanel('tele', 'Telekonsultasi', 'note', (b) => {
        b.appendChild(h('p', 'pcl-p pcl-small', 'Pesan dari pasien hari ini. Gali info penting, lalu beri saran yang aman. Telekonsultasi tidak menggantikan pemeriksaan langsung.'));
        for (const id of T.list) {
          const C = TELE_CASES.find((c) => c.id === id);
          if (!C) continue;
          const r = T.res[id];
          const card = h('div', 'pcl-x51-msg' + (r ? ' pcl-x51-msg-done' : ''));
          card.append(h('div', 'pcl-strong', (r ? (r.ok ? '✅ ' : '⚠️ ') : '✉️ ') + C.from + ' (' + C.who + ')'), h('div', 'pcl-small', C.msg));
          card.addEventListener('click', () => this.openTele(id));
          b.appendChild(card);
        }
      });
      return;
    }
    const C = TELE_CASES.find((c) => c.id === caseId);
    if (!C) return;
    const S = { asked: [], dispo: T.res[caseId] ? T.res[caseId].d : null };
    this.openPanel('tele', '💻 ' + C.from, 'note', (b, pnl) => {
      const chat = h('div', 'pcl-x51-chat');
      chat.appendChild(h('div', 'pcl-x51-bub pcl-x51-bub-in', C.msg));
      for (const i of S.asked) chat.append(h('div', 'pcl-x51-bub pcl-x51-bub-out', C.qs[i][0]), h('div', 'pcl-x51-bub pcl-x51-bub-in', C.qs[i][1]));
      b.appendChild(chat);
      if (!S.dispo) {
        if (S.asked.length < 2) {
          b.appendChild(h('div', 'pcl-sub', 'Tanyakan (maks. 2)'));
          const row = h('div', 'pcl-x51-qs');
          C.qs.forEach((q, i) => {
            if (S.asked.includes(i)) return;
            row.appendChild(this.btn(q[0], 'pcl-btn-soft pcl-btn-sm', () => (S.asked.push(i), this.audio.play('bubble'), pnl.refresh())));
          });
          b.appendChild(row);
        }
        b.appendChild(h('div', 'pcl-sub', 'Saran'));
        const grid = h('div', 'pcl-mg-opts');
        for (const D2 of TELE_DISPO) grid.appendChild(this.btn(D2.n, 'pcl-btn-soft pcl-mg-opt', () => this.teleAnswer(C, S, D2.id, pnl)));
        b.appendChild(grid);
      } else {
        const r = T.res[caseId];
        mgFb(b, r.ok, (TELE_DISPO.find((d) => d.id === C.ans) || {}).n || C.ans, C.why);
        const row = h('div', 'pcl-row pcl-center pcl-mg-endrow');
        row.appendChild(this.btn('Kembali ke kotak masuk', 'pcl-btn-ok', () => this.openTele()));
        b.appendChild(row);
      }
    });
  };
  P.teleAnswer = function (C, S, d, pnl) {
    const T = this.teleData();
    if (T.res[C.id]) return;
    const ok = d === C.ans;
    const useful = S.asked.filter((i) => C.qs[i][2]).length;
    const sc = (ok ? 0.7 : 0) + useful * 0.15;
    T.res[C.id] = { d, ok, sc };
    S.dispo = d;
    T.n++;
    if (ok) T.okN++;
    const D = X(this);
    D.teleOk = (D.teleOk || 0) + (ok ? 1 : 0);
    this.gainXP(Math.round(5 + sc * 10));
    this.addCoins(Math.round(10 + sc * 20));
    this.weekBump('tele', 1);
    this.audio.play(ok ? 'quest' : 'error');
    if (this.checkAch) this.checkAch();
    this.requestSave();
    pnl.refresh();
  };

  /* ====================== HOOK: rating, pasien pulang, koin, mini-game ====================== */
  const _rate = P.careRate;
  P.careRate = function (pt) {
    const before = pt && pt.rated;
    _rate.call(this, pt);
    if (!pt || before || !pt.rated) return;
    const C = this.careData();
    const R = C.rat[0];
    if (!R) return;
    // bonus pelayanan: dihibur, diedukasi, atau prioritas dilayani cepat
    let bonus = 0;
    if (pt.cheer || pt.edu) bonus += 0.25;
    if (pt.edu && pt.cheer) bonus += 0.25;
    const pr = this.prioData();
    if (pr.on && this.isPrio(pt) && (pt.waited || 0) < 60) bonus += 0.5;
    if (bonus >= 0.5 && R.s < 5) {
      const ns = Math.min(5, R.s + 0.5);
      C.day.sum += ns - R.s;
      R.s = ns;
      if (C.rev[0] && C.rev[0].n === pt.name) C.rev[0].s = ns;
      if (ns >= 5) C.five = (C.five || 0) + 1;
    }
    pt._stars = R.s;
    const W = this.weekData();
    W.ratN++;
    W.ratSum += R.s;
    if (R.s >= 4) this.weekBump('good', 1);
    if (R.s >= 4.5 && Math.random() < 0.22) this.giftArrive(pt);
  };
  const _leave = P.leave;
  P.leave = function (pt, why) {
    const r = _leave.call(this, pt, why);
    try {
      if ((why === 'pulang' || why === 'rujuk') && pt.result && !pt.counted51) {
        pt.counted51 = true;
        this.albumAdd(pt);
        this.weekBump('served', 1);
        const pr = this.prioData();
        if (pr.on && this.isPrio(pt)) {
          pr.n = (pr.n || 0) + 1;
          this.weekBump('prio', 1);
        }
        const T = pekanTheme(this.st);
        const PD = this.pekanData();
        if (pekanMatch(T, pt) && !PD.done) {
          PD.n++;
          if (PD.n >= 5) {
            PD.done = true;
            this.addCoins(60);
            this.gainXP(30);
            this.st.rep = (this.st.rep || 0) + 2;
            this.toast('🗓️ Misi ' + T.n + ' selesai! +60 koin, +30 XP, reputasi +2', 'good');
          }
        }
        if (this.checkAch) this.checkAch();
      }
    } catch (e) {
      console.error('[Pixel Clinic] 5.1 leave', e);
    }
    return r;
  };
  const _coins = P.addCoins;
  P.addCoins = function (n, fx) {
    if (n > 0 && this.st && this.st.x51) {
      const W = this.weekData();
      W.coins = (W.coins || 0) + n;
    }
    return _coins.call(this, n, fx);
  };
  const _mgf = P.mgFinish;
  P.mgFinish = function (kind, score, info) {
    const r = _mgf.call(this, kind, score, info);
    this.weekBump('mg', 1);
    return r;
  };
  if (P.cleanDirt) {
    const _cd = P.cleanDirt;
    P.cleanDirt = function () {
      const r = _cd.apply(this, arguments);
      this.weekBump('clean', 1);
      return r;
    };
  }

  /* ---------- pasien tergembira di pojok bermain ---------- */
  P.kidsCheer = function (sc) {
    if (sc < 0.35) return;
    let n = 0;
    for (const p of this.patients) {
      if (p.gone || p.state !== 'wait' || !p.child) continue;
      this.emote(p, 'heart', 1.6);
      if (p.need === 'bosan') p.needDone = true;
      p.cheer = true;
      n++;
    }
    if (n) this.toast('🧸 ' + n + ' anak di ruang tunggu ikut bersorak — mereka lebih tenang menunggu.');
  };
  P.piringReward = function (sc, o) {
    const d = this.st.daily;
    if (!d.cook) {
      this.homeAction('cook', o);
      if (sc >= 0.75) {
        this.addEnergy(10);
        this.toast('🍽️ Menu gizi seimbang: bonus +10 energi!', 'good');
      }
    }
  };

  /* ---------- radio: pasien lebih lambat bosan + tips berkala ---------- */
  const _ct = P.careTick;
  if (_ct) {
    P.careTick = function (dt) {
      const R = this.radioData ? this.radioData() : null;
      if (R && R.mode !== 'off') {
        for (const pt of this.patients) if (!pt.gone && pt.state === 'wait' && pt.spotScene === 'lobby' && pt._needT != null) pt._needT += dt * 0.45;
        if (R.mode === 'info') {
          this._radioT = (this._radioT == null ? 20 : this._radioT) - dt;
          if (this._radioT <= 0) {
            this._radioT = 26;
            if (this.scene.id === 'lobby') {
              const o = this.scene.objects.find((x) => x.type === 'radio_lobi');
              if (o) this.floatText('📻', '#ffd84d', isoX(o.a + 0.5, o.b + 0.5), isoY(o.a + 0.5, o.b + 0.5, 40));
              this.toast('📻 ' + choice(RADIO_TIPS));
            }
          }
        }
      }
      return _ct.call(this, dt);
    };
  }

  /* ---------- tanda prioritas & hadiah di layar ---------- */
  const _over = P.drawOverlays;
  P.drawOverlays = function (ctx) {
    _over.call(this, ctx);
    const sc = this.scene;
    if (!sc.def.hospital || this.decor) return;
    const pr = this.prioData();
    if (pr.on) {
      for (const pt of this.patients) {
        if (pt.gone || pt.scene !== sc.id || pt.state !== 'wait' || !this.isPrio(pt)) continue;
        const [hx, hy] = this.patientHeadPos(pt);
        const x = Math.round(hx + this.offX) + 6;
        const y = Math.round(hy + this.offY) - 4;
        ctx.fillStyle = OUTLINE_COL;
        ctx.fillRect(x - 1, y - 1, 9, 9);
        ctx.fillStyle = '#8a5cc0';
        ctx.fillRect(x, y, 7, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 3, y + 1, 1, 1);
        ctx.fillRect(x + 2, y + 2, 3, 1);
        ctx.fillRect(x + 3, y + 3, 1, 2);
        ctx.fillRect(x + 2, y + 5, 1, 1);
        ctx.fillRect(x + 4, y + 5, 1, 1);
      }
    }
    if (sc.id === 'lobby') {
      const G = this.giftData();
      if (G.pend.length) {
        const x = Math.round(isoX(11.55, 6.45) + this.offX);
        const y = Math.round(isoY(11.55, 6.45, 21) + this.offY + Math.sin(this.anim * 3));
        ctx.fillStyle = OUTLINE_COL;
        ctx.fillRect(x - 5, y - 8, 11, 10);
        ctx.fillStyle = '#e5484d';
        ctx.fillRect(x - 4, y - 7, 9, 8);
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x, y - 7, 1, 8);
        ctx.fillRect(x - 4, y - 4, 9, 1);
        ctx.fillRect(x - 2, y - 10, 2, 2);
        ctx.fillRect(x + 1, y - 10, 2, 2);
      }
      const o = sc.objects.find((q) => q.type === 'suggestion_box');
      if (o && this.saranUnread()) {
        const x = Math.round(isoX(o.a + 0.5, o.b + 0.5) + this.offX);
        const y = Math.round(isoY(o.a + 0.5, o.b + 0.5, 46) + this.offY + Math.sin(this.anim * 3));
        ctx.drawImage(getBubble('excl', '#e5484d').canvas, x - 7, y - 16);
      }
    }
  };

  /* ---------- meja pendaftaran: buka hadiah bila ada ---------- */
  const _oa = P.objAction;
  P.objAction = function (o) {
    if (o.type === 'reception_long' && this.scene.id === 'lobby') {
      const G = this.giftData();
      if (G.pend.length) return { label: '🎁 Buka hadiah pasien (' + G.pend.length + ')', fn: () => this.openGift() };
    }
    if (o.type === 'kiosk_queue') {
      const base = _oa.call(this, o);
      return {
        label: 'Mesin Antrean & Prioritas',
        fn: () => {
          const pr = this.prioData();
          this.actChooser('Mesin Antrean', 'clip', [
            { label: '🎫 Info antrean hari ini', fn: () => base && base.fn() },
            { label: pr.on ? '♿ Antrean prioritas: NYALA (ketuk untuk mematikan)' : '♿ Antrean prioritas: MATI (ketuk untuk menyalakan)', sub: 'Lansia ≥60, ibu hamil, balita & pasien bertongkat didahulukan', fn: () => ((pr.on = !pr.on), this.toast('Antrean prioritas ' + (pr.on ? 'dinyalakan.' : 'dimatikan.')), this.requestSave()) },
          ]);
        },
      };
    }
    return _oa.call(this, o);
  };

  /* ---------- hari baru: rapor mingguan, tema pekan, kotak saran ---------- */
  const _nd = P.newDay;
  P.newDay = function (opts) {
    const prevTheme = pekanTheme(this.st).id;
    const r = _nd.call(this, opts);
    try {
      this.weekRollover();
      if (pekanTheme(this.st).id !== prevTheme && this.scenes.lobby) this.rebuildScene('lobby');
      this.refreshVariants('suggestion_box');
    } catch (e) {
      console.error('[Pixel Clinic] 5.1 newDay', e);
    }
    return r;
  };
  const _dce = P.dayCardExtra;
  P.dayCardExtra = function (b) {
    if (_dce) _dce.call(this, b);
    try {
      this.weekRollover();
      const T = pekanTheme(this.st);
      const D = X(this);
      b.appendChild(h('div', 'pcl-small', T.ic + ' ' + T.n + ' — misi ' + Math.min(5, this.pekanData().n) + '/5'));
      if (D.showRapor && D.lastWeek) {
        D.showRapor = false;
        const row = h('div', 'pcl-row pcl-center');
        row.appendChild(this.btn('📊 Rapor minggu lalu: ' + D.lastWeek.grade, 'pcl-btn-soft pcl-btn-sm', () => this.openRapor()));
        b.appendChild(row);
      }
    } catch (e) {
      /* abaikan */
    }
  };

  /* ====================== PUSAT FITUR 5.1 ====================== */
  const HUB = [
    ['🧵', 'Jahit Luka', 'Brankar kosong di IGD', (g) => g.startMG('jahit')],
    ['🚑', 'Triase Massal START', 'Nurse Station IGD', (g) => g.startMG('triase')],
    ['🧫', 'Pewarnaan Gram', 'Meja Gram di Lab', (g) => g.startMG('gram')],
    ['📏', 'Ukur CTR Rontgen', 'Konsol/Bucky Radiologi', (g) => g.startMG('ctr')],
    ['🧴', 'Dosis Sirup Anak', 'Loket Obat Farmasi', (g) => g.startMG('sirup')],
    ['🍽️', 'Masak Isi Piringku', 'Dapur rumah', (g) => g.startMG('piring')],
    ['🤸', 'Senam Pagi', 'Karpet rumah · lapangan kota', (g) => g.startMG('senam')],
    ['🧸', 'Susun Balok', 'Pojok Bermain Anak', (g) => g.startMG('balok', { onDone: (sc) => g.kidsCheer(sc) })],
    ['🌿', 'Kebun TOGA', 'Pot TOGA di rumah (gratis 1 di tas dekorasi)', (g) => g.toast('Taruh Pot TOGA lewat Dekorasi (B) di rumah, lalu tanam & siram tiap hari.')],
    ['💻', 'Telekonsultasi', 'Meja Dokter saat antrean kosong', (g) => g.openTele()],
    ['📢', 'Penyuluhan Ruang Tunggu', 'Papan Penyuluhan di lobi', (g) => g.openPenyuluhan()],
    ['📮', 'Kotak Saran', 'Lobi, dekat meja pendaftaran', (g) => g.openSaran()],
    ['🎁', 'Hadiah dari Pasien', 'Muncul di meja pendaftaran', (g) => g.openGift()],
    ['🖼️', 'Album Pasien (J)', 'Menu / tombol J', (g) => g.openAlbum()],
    ['😊', 'Emote & Gestur (V)', 'Tombol Emote / V', (g) => g.openEmotes()],
    ['♿', 'Antrean Prioritas', 'Mesin Antrean di lobi', (g) => (g.prioData().on = !g.prioData().on, g.toast('Antrean prioritas ' + (g.prioData().on ? 'nyala' : 'mati') + '.'))],
    ['📻', 'Radio Lobi', 'Radio di lobi', (g) => g.openRadio()],
    ['📊', 'Rapor & Target Mingguan', 'Menu', (g) => g.openRapor()],
    ['📸', 'Studio Foto', 'Menu', (g) => g.openStudio()],
    ['🗓️', 'Pekan Kesehatan', 'Banner di pintu masuk lobi', (g) => g.openPekan()],
  ];
  P.openHub51 = function () {
    this.openPanel('hub51', 'Fitur Baru Pixel Clinic 5.1', 'star', (b) => {
      b.appendChild(h('p', 'pcl-p pcl-small', '20 fitur interaktif baru + karakter chibi, furnitur & meja-kursi yang digambar ulang. Ketuk untuk mencoba.'));
      const grid = h('div', 'pcl-x51-hub');
      HUB.forEach(([ic, n, where, fn], i) => {
        const card = h('button', 'pcl-x51-hubc');
        card.type = 'button';
        card.append(h('div', 'pcl-x51-hubic', ic), h('div', 'pcl-x51-hubn', i + 1 + '. ' + n), h('div', 'pcl-xsmall pcl-muted', '📍 ' + where));
        card.addEventListener('click', () => {
          this.audio.play('click');
          this.closePanel(true);
          fn(this);
        });
        grid.appendChild(card);
      });
      b.appendChild(grid);
    }, { wide: true, cls: 'pcl-doc' });
  };

  /* ---------- kartu "Baru di 5.1" + hadiah pot TOGA ---------- */
  const _sft = P.startFromTitle;
  P.startFromTitle = function () {
    const r = _sft.apply(this, arguments);
    const D = X(this);
    if (!D.togaGift) {
      D.togaGift = true;
      this.st.house.inv.toga_pot = (this.st.house.inv.toga_pot || 0) + 1;
    }
    if (!D.seen) {
      D.seen = true;
      const fresh = (this.st.day || 1) <= 1 && !(this.st.level > 1);
      if (!fresh) {
        const show = (tries) => {
          if (this.panel) {
            if (tries < 12) setTimeout(() => show(tries + 1), 700);
            return;
          }
          this.openPanel('new51', 'Baru di Pixel Clinic 5.1', 'star', (b) => {
            const row = h('div', 'pcl-x51-newchars');
            const looks = [this.st.look, { hairStyle: 'hijab', hair: '#c45a7a', outfit: 'nurse', skin: SKIN_TONES[2] }, { hairStyle: 'ikal', hair: '#e9e9f2', glasses: true, beard: 'jenggot', cane: true, skin: SKIN_TONES[3] }, { hairStyle: 'kuncir', build: 'child', top: '#f0c050', mood: 'happy' }];
            for (const L of looks) {
              const cv = makeCanvas(CHAR_W, CHAR_H);
              cv.getContext('2d').drawImage(getCharSprite(L || {}, 'down', 0, '').canvas, 0, 0);
              cv.className = 'pcl-x51-newav';
              row.appendChild(cv);
            }
            b.appendChild(row);
            for (const t of ['🎨 Karakter gaya chibi baru (bisa kembali ke klasik di Pengaturan).', '🪑 Rak buku, rak obat, lemari, meja & kursi digambar ulang; benda yang salah tempat dirapikan.', '🎮 8 mini-game baru: jahit luka, triase START, Gram, CTR, sirup anak, Isi Piringku, senam, susun balok.', '🏥 12 sistem baru: telekonsultasi, penyuluhan, kotak saran, hadiah pasien, album, emote, antrean prioritas, radio, rapor mingguan, studio foto, kebun TOGA, pekan kesehatan.', '🌿 Hadiah: 1 Pot TOGA gratis di tas dekorasi rumah.']) b.appendChild(h('div', 'pcl-x51-newli', t));
            const r2 = h('div', 'pcl-row pcl-center pcl-mg-endrow');
            r2.appendChild(this.btn('Lihat 20 fitur baru', 'pcl-btn-ok', () => this.openHub51(), 'star'));
            b.appendChild(r2);
          });
        };
        setTimeout(() => show(0), 1200);
      }
    }
    return r;
  };
}

/* ---------------- pencapaian 5.1 ---------------- */
const PCL51_MG = ['jahit', 'triase', 'gram', 'ctr', 'sirup', 'piring', 'senam', 'balok'];
ACHS.push(
  { id: 'x51_mg', name: 'Ahli Serba Bisa 5.1', desc: 'Mainkan ke-8 mini-game baru 5.1.', icon: '🧩', t: 8, v: (s) => PCL51_MG.filter((k) => s.mg && s.mg.plays && s.mg.plays[k]).length, coins: 300 },
  { id: 'x51_album', name: 'Kolektor Kenangan', desc: 'Catat 25 pasien di Album Pasien.', icon: '🖼️', t: 25, v: (s) => (s.x51 && s.x51.albumTotal) || 0, coins: 200 },
  { id: 'x51_edu', name: 'Penyuluh Andal', desc: 'Adakan 5 penyuluhan di ruang tunggu.', icon: '📢', t: 5, v: (s) => (s.x51 && s.x51.eduN) || 0, coins: 200 },
  { id: 'x51_tele', name: 'Dokter Daring', desc: 'Jawab 10 telekonsultasi dengan saran yang tepat.', icon: '💻', t: 10, v: (s) => (s.x51 && s.x51.teleOk) || 0, coins: 250 },
  { id: 'x51_toga', name: 'Petani TOGA', desc: 'Panen tanaman obat keluarga 3 kali.', icon: '🌿', t: 3, v: (s) => (s.x51 && s.x51.harvest) || 0, coins: 150 },
  { id: 'x51_prio', name: 'Ramah Lansia & Ibu Hamil', desc: 'Layani 10 pasien prioritas dengan antrean prioritas aktif.', icon: '♿', t: 10, v: (s) => (s.x51 && s.x51.prio && s.x51.prio.n) || 0, coins: 200 },
  { id: 'x51_gift', name: 'Hadiah Tulus', desc: 'Buka 3 hadiah titipan pasien.', icon: '🎁', t: 3, v: (s) => (s.x51 && s.x51.gift && s.x51.gift.opened) || 0, coins: 150 },
  { id: 'x51_rapor', name: 'Rapor Bintang', desc: 'Raih nilai A di rapor mingguan.', icon: '📊', t: 1, v: (s) => (s.x51 && s.x51.gradeA) || 0, coins: 300 }
);
