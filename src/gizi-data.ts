/**
 * MedPro 3.8 — Data Gizi Klinik: tujuan (turun/jaga/naik BB, otot, rekomposisi, ketahanan), gaya diet dengan aturan,
 * 60 hidangan rumahan Indonesia bernilai gizi (perkiraan TKPI per porsi), aktivitas fisik (MET), dan daftar bahan
 * makanan penukar.
 * Rujukan: Mifflin-St Jeor (1990); WHO/FAO Human Energy Requirements (PAL); Kemenkes PGS & Isi Piringku (2014);
 * AKG 2019 (Permenkes 28/2019); ISSN Position Stand: Protein & Exercise (2017); ACSM Nutrition & Athletic
 * Performance (2016); Penuntun Diet & Terapi Diet edisi 4 (AsDI/Persagi 2019) — daftar bahan makanan penukar;
 * PERKENI 2021; DASH (NHLBI); Compendium of Physical Activities (Ainsworth 2011/2024); TKPI Kemenkes 2017/2019.
 * Nilai gizi hidangan = perkiraan; berbeda menurut resep, minyak, dan ukuran porsi.
 */

// ------------------------------------------------------------------ tujuan
export interface Goal { k: string; t: string; e: string; d: string; adj: number; p: [number, number]; mac: [number, number, number]; c: string; minBmi?: number; maxBmi?: number }
/** adj = koreksi kkal/hari; p = protein g/kg BB acuan; mac = % KH, protein, lemak */
export const GOALS: Goal[] = [
	{ k: "turun", t: "Turunkan berat badan", e: "📉", d: "Defisit ±500 kkal/hari ≈ turun 0,5 kg/minggu", adj: -500, p: [1.2, 1.6], mac: [45, 25, 30], c: "#0ea5e9", minBmi: 20 },
	{ k: "cepat", t: "Turun lebih cepat", e: "⚡", d: "Defisit ±750 kkal ≈ 0,75 kg/minggu (IMT ≥ 25)", adj: -750, p: [1.4, 1.8], mac: [40, 30, 30], c: "#6366f1", minBmi: 25 },
	{ k: "jaga", t: "Pertahankan (maintain)", e: "⚖️", d: "Kalori seimbang, fokus kualitas makan", adj: 0, p: [1.0, 1.2], mac: [52, 18, 30], c: "#16a34a" },
	{ k: "naik", t: "Naikkan berat badan", e: "📈", d: "Surplus ±400 kkal ≈ naik 0,25–0,5 kg/minggu", adj: 400, p: [1.2, 1.5], mac: [55, 17, 28], c: "#f59e0b", maxBmi: 27 },
	{ k: "otot", t: "Bangun otot", e: "💪", d: "Surplus kecil +250 kkal + latihan beban", adj: 250, p: [1.6, 2.2], mac: [50, 25, 25], c: "#dc2626" },
	{ k: "recomp", t: "Rekomposisi tubuh", e: "🔄", d: "Turun lemak, jaga otot: −250 kkal, protein tinggi", adj: -250, p: [1.8, 2.2], mac: [40, 30, 30], c: "#a855f7" },
	{ k: "lari", t: "Olahraga ketahanan", e: "🏃", d: "Lari/sepeda/renang: karbohidrat cukup untuk performa", adj: 0, p: [1.2, 1.6], mac: [60, 17, 23], c: "#0d9488" },
];
export const ACTS: [number, string, string, string][] = [
	[1.2, "🛋️", "Sangat jarang", "Duduk sepanjang hari, tanpa olahraga"],
	[1.375, "🚶", "Ringan", "Olahraga ringan 1–3×/minggu"],
	[1.55, "🚴", "Sedang", "Olahraga 3–5×/minggu"],
	[1.725, "🏋️", "Aktif", "Olahraga berat 6–7×/minggu"],
	[1.9, "⛏️", "Sangat aktif", "Kerja fisik berat / latihan 2×/hari"],
];
export const CONDS: [string, string][] = [["dm", "Diabetes"], ["ht", "Hipertensi"], ["lipid", "Kolesterol tinggi"], ["gout", "Asam urat"], ["pgk", "Penyakit ginjal (belum dialisis)"], ["lambung", "Maag/GERD"], ["hamil", "Hamil"], ["menyusui", "Menyusui"], ["veg", "Vegetarian"], ["lansia", "Lansia (≥ 60 th)"]];

// ------------------------------------------------------------------ gaya diet
export interface Style { k: string; t: string; e: string; c: string; d: string; plate: [number, number, number, number]; rules: string[]; pros: string[]; cau: string[]; fit: Record<string, number>; pattern: "3+2" | "if" | "3+1"; carbX?: number }
/** plate = sayur, buah, makanan pokok, lauk (porsi piring); fit = bobot kecocokan per tujuan/kondisi */
export const STYLES: Style[] = [
	{ k: "piring", t: "Isi Piringku (gizi seimbang)", e: "🍽️", c: "#16a34a", d: "Pola dasar Kemenkes: separuh piring sayur & buah, sepertiga makanan pokok, seperenam lauk.", plate: [35, 15, 33, 17], pattern: "3+2",
		rules: ["½ piring sayur & buah, ⅓ makanan pokok, ⅙ lauk pauk", "Minum air putih 8 gelas/hari", "Batasi gula 4 sdm, garam 1 sdt, minyak 5 sdm per hari (G4G1L5)", "Cuci tangan & aktivitas fisik 30 menit/hari"], pros: ["Mudah diikuti seluruh keluarga", "Bahan lokal & murah"], cau: ["Porsi tetap perlu disesuaikan target kalori"], fit: { jaga: 3, turun: 2, naik: 2, hamil: 3, menyusui: 3, lansia: 3, lambung: 2 } },
	{ k: "defisit", t: "Defisit kalori terkontrol", e: "🎯", c: "#0ea5e9", d: "Gizi seimbang dengan porsi terukur sesuai target kalori; tidak ada makanan terlarang, hanya porsi.", plate: [45, 10, 25, 20], pattern: "3+2",
		rules: ["Ikuti target kalori harian (tab Profil)", "Isi setengah piring sayur dulu → kenyang lebih lama", "Protein di setiap makan (ikan, ayam, telur, tempe, tahu)", "Ganti minuman manis dengan air putih/teh tawar", "Timbang BB 1×/minggu di jam yang sama"], pros: ["Paling banyak bukti untuk turun BB", "Fleksibel"], cau: ["Jangan < 1.200 kkal (wanita) / 1.500 kkal (pria) tanpa pengawasan"], fit: { turun: 4, cepat: 4, recomp: 3, dm: 2, ht: 2 } },
	{ k: "protein", t: "Tinggi protein", e: "🍗", c: "#dc2626", d: "Protein 1,6–2,2 g/kg dibagi 4–5 kali makan untuk membangun & menjaga otot.", plate: [35, 10, 25, 30], pattern: "3+2",
		rules: ["20–40 g protein tiap makan (≈ 1 potong ayam + 1 tempe)", "Selingan berprotein: telur, susu, yogurt, edamame", "Latihan beban 3–4×/minggu", "Cukupi karbohidrat sekitar latihan"], pros: ["Kenyang lebih lama", "Menjaga massa otot saat defisit"], cau: ["Hindari pada penyakit ginjal kronik", "Minum air lebih banyak"], fit: { otot: 4, recomp: 4, cepat: 3, turun: 2, pgk: -9 } },
	{ k: "dash", t: "DASH (rendah garam)", e: "🧂", c: "#7c3aed", d: "Dietary Approaches to Stop Hypertension: kaya sayur, buah, susu rendah lemak, rendah garam & lemak jenuh.", plate: [40, 20, 25, 15], pattern: "3+2",
		rules: ["Natrium < 2.000 mg/hari (≈ 1 sdt garam total)", "4–5 porsi sayur + 4–5 porsi buah/hari", "Susu/yogurt rendah lemak 2–3 porsi", "Hindari ikan asin, kecap, saus, mi instan, makanan kaleng", "Pakai bumbu rempah, jeruk nipis, bawang"], pros: ["Menurunkan TD sistolik 8–14 mmHg", "Baik untuk jantung"], cau: ["Kalium tinggi: hati-hati pada PGK lanjut"], fit: { ht: 5, lipid: 3, jaga: 2, turun: 1, pgk: -2 } },
	{ k: "3j", t: "Diet 3J diabetes (IG rendah)", e: "🩸", c: "#e11d48", d: "Jadwal teratur, Jumlah sesuai kebutuhan, Jenis karbohidrat kompleks berserat & rendah indeks glikemik.", plate: [45, 10, 25, 20], pattern: "3+2", carbX: 0.9,
		rules: ["Makan 3× utama + 2–3 selingan di jam yang sama", "Ganti nasi putih → nasi merah/jagung/ubi/oat (porsi terukur)", "Tanpa gula, sirup, minuman manis; buah utuh bukan jus", "Serat 25–35 g/hari", "Selingan buah IG rendah: apel, jeruk, pepaya"], pros: ["Gula darah lebih stabil", "Mengurangi kebutuhan obat"], cau: ["Pengguna insulin/sulfonilurea: jangan lewatkan makan (risiko hipoglikemia)"], fit: { dm: 5, turun: 2, jaga: 1 } },
	{ k: "medi", t: "Mediterania ala Indonesia", e: "🫒", c: "#0d9488", d: "Ikan 2–3×/minggu, kacang-kacangan, sayur, buah, biji-bijian utuh, lemak tak jenuh (alpukat, kacang, minyak zaitun/kanola).", plate: [40, 15, 25, 20], pattern: "3+2",
		rules: ["Ikan ≥ 2–3×/minggu (kembung, tongkol, salmon)", "Kacang/tempe/tahu hampir tiap hari", "Daging merah ≤ 1–2×/minggu", "Masak dengan dikukus, dipanggang, ditumis sedikit minyak", "Camilan kacang tanpa garam"], pros: ["Menurunkan risiko penyakit jantung & stroke", "Enak & berkelanjutan"], cau: ["Kacang tinggi kalori — porsi segenggam"], fit: { lipid: 5, ht: 3, dm: 3, jaga: 3, turun: 2 } },
	{ k: "lowcarb", t: "Rendah karbohidrat moderat", e: "🥑", c: "#ca8a04", d: "Karbohidrat ±30–40% energi: porsi nasi dikurangi, sayur & protein diperbanyak.", plate: [50, 5, 15, 30], pattern: "3+1", carbX: 0.6,
		rules: ["Nasi ½ porsi biasa, utamakan karbo kompleks", "Perbanyak sayur & lauk berprotein", "Hindari gula & tepung olahan", "Lemak sehat: alpukat, kacang, ikan"], pros: ["Turun BB awal lebih cepat", "Membantu gula darah"], cau: ["DM dengan insulin/SU: sesuaikan obat bersama dokter", "Tidak untuk hamil, atlet ketahanan"], fit: { turun: 3, cepat: 3, dm: 2, lari: -5, hamil: -9, naik: -9 } },
	{ k: "if", t: "Puasa intermiten 16:8", e: "⏰", c: "#4f46e5", d: "Makan dalam jendela 8 jam (mis. 12.00–20.00), 16 jam puasa (air putih, teh/kopi tawar boleh).", plate: [40, 10, 30, 20], pattern: "if",
		rules: ["Jendela makan 12.00–20.00 (atau sesuai jadwal)", "2 makan besar + 1 selingan, tetap gizi seimbang", "Di luar jendela: air putih, teh/kopi tanpa gula", "Mulai bertahap 12:12 → 14:10 → 16:8"], pros: ["Mudah mengurangi kalori tanpa menghitung", "Cocok yang sering tidak sarapan"], cau: ["Tidak untuk hamil/menyusui, DM dengan insulin/SU, maag berat, riwayat gangguan makan, remaja"], fit: { turun: 3, recomp: 2, jaga: 1, dm: -9, hamil: -9, menyusui: -9, lambung: -9 } },
	{ k: "nabati", t: "Vegetarian / nabati", e: "🌱", c: "#65a30d", d: "Ovo-lakto vegetarian: protein dari tempe, tahu, kacang, telur, susu.", plate: [40, 15, 25, 20], pattern: "3+2",
		rules: ["Tempe/tahu/kacang di setiap makan", "Kombinasi serealia + kacang untuk protein lengkap", "Sumber B12: telur, susu (vegan perlu suplemen)", "Zat besi: sayur hijau + vitamin C (jeruk) saat makan"], pros: ["Tinggi serat", "Ramah lingkungan & ekonomis"], cau: ["Pantau B12, zat besi, kalsium"], fit: { veg: 6, lipid: 2, gout: 2, jaga: 1 } },
	{ k: "surplus", t: "Surplus padat energi", e: "🍌", c: "#f59e0b", d: "Untuk menaikkan BB: porsi ditambah, selingan padat energi (pisang, susu, kacang, alpukat).", plate: [25, 15, 40, 20], pattern: "3+2", carbX: 1.1,
		rules: ["Makan 5–6×/hari, jangan lewatkan selingan", "Tambah minyak/kacang/alpukat pada hidangan", "Minum susu atau smoothie di antara makan", "Latihan beban agar kenaikan berupa otot"], pros: ["Naik BB bertahap & sehat"], cau: ["Hindari junk food sebagai sumber kalori utama"], fit: { naik: 5, otot: 3, lari: 1, turun: -9, cepat: -9 } },
	{ k: "atlet", t: "Periodisasi karbohidrat (atlet)", e: "🏅", c: "#0891b2", d: "Karbohidrat 5–7 g/kg pada hari latihan berat, lebih rendah pada hari istirahat; protein 1,2–1,6 g/kg.", plate: [30, 15, 35, 20], pattern: "3+2", carbX: 1.15,
		rules: ["1–4 jam sebelum latihan: karbohidrat mudah cerna", "Latihan > 60 menit: 30–60 g karbo/jam", "≤ 1 jam setelah latihan: karbo + 20–30 g protein", "Cairan: minum 500 mL 2 jam sebelum latihan"], pros: ["Performa & pemulihan optimal"], cau: ["Sesuaikan hari latihan vs istirahat"], fit: { lari: 5, otot: 2, jaga: 1 } },
];

// ------------------------------------------------------------------ hidangan
/** slot: b sarapan, m makan utama (siang/malam), s selingan */
export interface Dish { k: string; n: string; e: string; slot: "b" | "m" | "s"; kcal: number; p: number; c: number; f: number; fib: number; na: number; tags: string[]; ing: string[] }
const D = (k: string, n: string, e: string, slot: Dish["slot"], kcal: number, p: number, c: number, f: number, fib: number, na: number, tags: string, ing: string): Dish => ({ k, n, e, slot, kcal, p, c, f, fib, na, tags: tags ? tags.split(" ") : [], ing: ing.split(", ") });
/** tag: veg (vegetarian ok), ig+ (indeks glikemik tinggi), na+ (garam tinggi), santan, goreng, purin+, pedas, asam, manis, hprot (protein tinggi), energi (padat energi) */
export const DISHES: Dish[] = [
	// sarapan
	D("oat", "Oatmeal pisang + susu rendah lemak", "🥣", "b", 330, 14, 58, 5, 6, 110, "veg", "oat, pisang, susu rendah lemak"),
	D("nmtelur", "Nasi merah + telur dadar sayur + tumis buncis", "🍳", "b", 420, 16, 55, 14, 5, 320, "veg", "beras merah, telur, wortel, buncis"),
	D("rotitelur", "Roti gandum isi telur & tomat", "🥪", "b", 300, 15, 32, 12, 5, 380, "veg", "roti gandum, telur, tomat, selada"),
	D("buburayam", "Bubur ayam (tanpa kerupuk)", "🍲", "b", 350, 18, 50, 8, 2, 700, "ig+", "beras, dada ayam, daun bawang, seledri"),
	D("ubitelur", "Ubi rebus + telur rebus + teh tawar", "🍠", "b", 260, 8, 40, 6, 4, 90, "veg", "ubi jalar, telur"),
	D("lontong", "Lontong sayur labu (santan encer) + telur", "🍛", "b", 450, 15, 55, 18, 4, 800, "santan ig+", "lontong, labu siam, santan, telur"),
	D("uduk", "Nasi uduk porsi kecil + tempe orek + timun", "🍚", "b", 450, 13, 60, 17, 4, 450, "santan ig+ veg", "beras, santan, tempe, timun"),
	D("smoothie", "Smoothie bowl pisang-pepaya-yogurt + oat", "🍓", "b", 320, 11, 60, 5, 6, 80, "veg", "pisang, pepaya, yogurt plain, oat"),
	D("kentangtelur", "Kentang rebus + telur orak-arik + bayam", "🥔", "b", 330, 15, 35, 13, 4, 250, "veg", "kentang, telur, bayam"),
	D("tuna", "Sandwich tuna roti gandum", "🐟", "b", 360, 24, 34, 13, 5, 520, "hprot", "roti gandum, tuna, timun, tomat"),
	D("jagungkacang", "Jagung rebus + kacang rebus + susu", "🌽", "b", 380, 16, 55, 11, 7, 110, "veg", "jagung, kacang tanah, susu rendah lemak"),
	D("putihtelur", "Omelet putih telur + roti gandum + alpukat", "🥑", "b", 360, 20, 28, 18, 7, 330, "veg hprot", "putih telur, roti gandum, alpukat"),
	D("nasigoreng", "Nasi goreng rumahan sedikit minyak + telur + timun", "🍳", "b", 480, 16, 62, 18, 3, 750, "goreng veg", "beras, telur, bawang, timun"),
	// makan utama
	D("kembung", "Nasi merah + ikan kembung bakar + tumis kangkung + tempe", "🐟", "m", 560, 33, 62, 18, 7, 450, "hprot", "beras merah, ikan kembung, kangkung, tempe"),
	D("ayambakar", "Nasi + ayam bakar tanpa kulit + sayur asem + tahu", "🍗", "m", 580, 35, 68, 16, 6, 550, "hprot asam", "beras, dada ayam, sayur asem, tahu"),
	D("pepesnila", "Nasi + pepes ikan nila + lalapan + sambal tomat", "🐠", "m", 520, 30, 65, 13, 5, 420, "pedas hprot", "beras, ikan nila, kemangi, lalapan, tomat"),
	D("sopayam", "Nasi + sop ayam wortel kentang", "🍲", "m", 500, 28, 66, 12, 5, 600, "", "beras, ayam, wortel, kentang, kol"),
	D("pecel", "Nasi merah + pecel sayur + tempe bacem", "🥗", "m", 560, 22, 72, 20, 9, 500, "veg", "beras merah, kacang panjang, tauge, bayam, bumbu kacang, tempe"),
	D("gado", "Nasi + gado-gado (tanpa kerupuk)", "🥗", "m", 550, 22, 60, 24, 9, 550, "veg", "beras, kol, tauge, kentang, telur, tahu, bumbu kacang"),
	D("capcay", "Nasi + capcay sayur udang", "🦐", "m", 480, 25, 65, 12, 6, 700, "purin+", "beras, udang, sawi, wortel, brokoli, jagung muda"),
	D("semur", "Nasi + semur daging tanpa lemak + buncis", "🥩", "m", 600, 32, 65, 22, 5, 700, "hprot", "beras, daging sapi has, kecap, buncis"),
	D("tahutauge", "Nasi + tumis tahu tauge + telur balado", "🌶️", "m", 540, 24, 66, 19, 5, 520, "veg pedas", "beras, tahu, tauge, telur, cabai"),
	D("tongkol", "Nasi + tongkol suwir kemangi + sayur bening bayam", "🐟", "m", 520, 32, 64, 13, 5, 650, "hprot pedas", "beras, ikan tongkol, kemangi, bayam"),
	D("woku", "Nasi + ayam suwir woku + labu siam", "🍗", "m", 540, 33, 64, 15, 5, 520, "hprot pedas", "beras, ayam, kemangi, labu siam"),
	D("garangasem", "Nasi + garang asem ayam + jagung rebus", "🍲", "m", 560, 30, 70, 16, 5, 600, "asam", "beras, ayam, belimbing wuluh, tomat, jagung"),
	D("rawon", "Nasi + rawon daging tanpa lemak + tauge", "🍜", "m", 600, 32, 66, 22, 4, 800, "", "beras, daging sapi, kluwek, tauge"),
	D("soto", "Nasi + soto ayam bening (tanpa koya)", "🍜", "m", 480, 27, 62, 13, 4, 800, "", "beras, ayam, soun, kol, tauge, telur"),
	D("bandeng", "Nasi + pindang bandeng + oseng daun pepaya", "🐟", "m", 540, 30, 64, 17, 6, 700, "hprot", "beras, ikan bandeng, daun pepaya"),
	D("dadaayam", "Nasi merah + dada ayam panggang + salad + kentang", "🥗", "m", 560, 42, 60, 14, 7, 420, "hprot", "beras merah, dada ayam, selada, tomat, kentang"),
	D("lodeh", "Nasi + tempe-tahu bacem + sayur lodeh (santan encer)", "🍛", "m", 560, 22, 70, 21, 6, 550, "santan veg", "beras, tempe, tahu, labu, kacang panjang, santan"),
	D("cumi", "Nasi + cumi tumis sayur", "🦑", "m", 500, 28, 64, 13, 4, 650, "purin+ hprot", "beras, cumi, paprika, sawi"),
	D("telurceplok", "Nasi + telur ceplok air + tumis sawi + tempe kukus", "🍳", "m", 520, 22, 66, 18, 5, 450, "veg", "beras, telur, sawi, tempe"),
	D("mieayam", "Mi gandum rebus + ayam + sawi (mi ayam rumahan)", "🍜", "m", 520, 28, 68, 14, 5, 800, "", "mi gandum, ayam, sawi, daun bawang"),
	D("ikanpanggang", "Nasi + ikan panggang + brokoli kukus", "🐟", "m", 560, 35, 62, 18, 6, 400, "hprot", "beras, ikan kembung/salmon, brokoli"),
	D("pepestahu", "Nasi + pepes tahu jamur + sayur asem", "🥬", "m", 470, 20, 70, 12, 7, 450, "veg asam", "beras, tahu, jamur, sayur asem"),
	D("karitempe", "Nasi + kari tempe kentang (santan encer)", "🍛", "m", 560, 22, 72, 20, 6, 520, "santan veg", "beras, tempe, kentang, santan"),
	D("ayamgoreng", "Nasi + ayam goreng tanpa kulit + sayur sop", "🍗", "m", 600, 35, 66, 20, 4, 600, "goreng hprot", "beras, ayam, minyak, wortel, kol"),
	D("sate", "Lontong + sate ayam 5 tusuk + sayur sop", "🍢", "m", 560, 30, 62, 20, 4, 700, "ig+ hprot", "lontong, dada ayam, bumbu kacang, kol, wortel"),
	D("tempekecap", "Nasi merah + tempe kecap + oseng buncis + tahu", "🫘", "m", 540, 24, 68, 18, 8, 600, "veg", "beras merah, tempe, kecap, buncis, tahu"),
	D("kacangmerah", "Nasi + perkedel tahu panggang + sop kacang merah", "🫘", "m", 520, 22, 72, 14, 10, 500, "veg", "beras, tahu, kacang merah, wortel"),
	D("bothok", "Nasi + bothok tempe teri + urap sayur", "🌿", "m", 530, 26, 66, 17, 8, 550, "purin+", "beras, tempe, teri, kelapa parut, sayur urap"),
	D("ayamkecap", "Nasi + ayam kecap + tumis labu siam wortel", "🍗", "m", 560, 32, 66, 17, 5, 650, "hprot", "beras, ayam, kecap, labu siam, wortel"),
	D("ikansarden", "Nasi + sarden tomat + tumis kangkung", "🐟", "m", 540, 28, 64, 18, 5, 750, "purin+ na+", "beras, sarden, tomat, kangkung"),
	D("nasitim", "Nasi tim ayam jamur + sup sayur bening", "🍲", "m", 480, 26, 62, 12, 4, 450, "", "beras, ayam, jamur, wortel"),
	D("nasibakar", "Nasi merah + ayam suwir kemangi bakar daun pisang", "🍃", "m", 520, 30, 64, 14, 5, 480, "hprot", "beras merah, ayam, kemangi, daun pisang"),
	D("pepesayam", "Nasi + pepes ayam + tumis buncis wortel", "🍗", "m", 540, 33, 64, 15, 6, 480, "hprot", "beras, ayam, buncis, wortel"),
	D("ikanasam", "Nasi + ikan kuah asam (palumara) + sayur bening", "🐟", "m", 500, 31, 62, 12, 5, 520, "hprot asam", "beras, ikan, tomat, belimbing wuluh, bayam"),
	D("tumisjamur", "Nasi + tumis jamur tiram tahu + sayur sop", "🍄", "m", 480, 20, 68, 13, 7, 480, "veg", "beras, jamur tiram, tahu, wortel, kol"),
	D("brokoliayam", "Nasi merah + ayam cah brokoli wortel", "🥦", "m", 520, 32, 62, 14, 6, 520, "hprot", "beras merah, dada ayam, brokoli, wortel"),
	D("sayurbayam", "Nasi + telur dadar tipis + sayur bayam jagung + tempe goreng tepung tipis", "🥬", "m", 560, 22, 70, 20, 6, 420, "veg goreng", "beras, telur, bayam, jagung, tempe"),
	D("gulaiikan", "Nasi + gulai ikan santan encer + daun singkong", "🍛", "m", 580, 30, 64, 22, 6, 560, "santan hprot", "beras, ikan, santan, daun singkong"),
	D("sopbuntut", "Nasi + sop daging sapi tanpa lemak + kentang wortel", "🍲", "m", 560, 32, 64, 18, 5, 620, "hprot", "beras, daging sapi, kentang, wortel, tomat"),
	D("laksa", "Nasi + opor ayam santan encer (tanpa kulit) + labu siam", "🍛", "m", 580, 32, 62, 22, 4, 560, "santan hprot", "beras, ayam, santan, labu siam"),
	D("mieshirataki", "Bihun jagung goreng sedikit minyak + ayam + sawi", "🍝", "m", 500, 24, 70, 13, 4, 650, "", "bihun jagung, ayam, sawi, wortel"),
	D("roticoklat", "Roti gandum + pisang + selai kacang", "🍞", "b", 380, 12, 56, 12, 7, 240, "veg", "roti gandum, pisang, selai kacang"),
	D("buburkacang", "Bubur oat gurih + telur + daun bawang", "🥣", "b", 320, 15, 42, 10, 5, 330, "veg", "oat, telur, daun bawang, bawang goreng"),
	D("lontongtahu", "Ketupat tahu (sayur tauge, sambal kacang sedikit)", "🥢", "b", 420, 16, 58, 14, 5, 520, "ig+ veg", "ketupat, tahu, tauge, bumbu kacang"),
	D("serabi", "Pancake oat pisang + madu sedikit + susu", "🥞", "b", 360, 13, 58, 9, 5, 150, "veg manis", "oat, pisang, telur, susu, madu"),
	D("singkong", "Singkong rebus + telur rebus + sayur bening", "🍠", "b", 320, 9, 52, 7, 4, 200, "veg", "singkong, telur, bayam"),
	D("nasikuning", "Nasi kuning porsi kecil + telur balado + kering tempe", "🍚", "b", 470, 15, 62, 17, 4, 520, "santan pedas veg", "beras, kunyit, santan, telur, tempe"),
	// selingan
	D("pisang", "Pisang ambon 1 buah", "🍌", "s", 108, 1, 24, 1, 2, 1, "veg", "pisang"),
	D("pepaya", "Pepaya 1 potong", "🧡", "s", 70, 1, 18, 0, 2, 6, "veg", "pepaya"),
	D("apel", "Apel 1 buah", "🍎", "s", 60, 0, 15, 0, 3, 1, "veg", "apel"),
	D("jeruk", "Jeruk manis 2 buah", "🍊", "s", 70, 1, 17, 0, 2, 2, "veg asam", "jeruk"),
	D("yogurt", "Yogurt plain + potongan buah", "🥛", "s", 150, 8, 22, 3, 2, 80, "veg", "yogurt plain, buah"),
	D("kacangtanah", "Kacang tanah sangrai tanpa garam (25 g)", "🥜", "s", 140, 6, 4, 12, 2, 2, "veg energi", "kacang tanah"),
	D("kacanghijau", "Bubur kacang hijau (gula sedikit, tanpa santan)", "🍵", "s", 180, 7, 33, 1, 4, 5, "veg manis", "kacang hijau, gula merah"),
	D("ubi", "Ubi rebus 1 buah", "🍠", "s", 120, 1, 28, 0, 3, 9, "veg", "ubi jalar"),
	D("rotiselai", "Roti gandum + selai kacang", "🍞", "s", 200, 8, 22, 9, 3, 200, "veg energi", "roti gandum, selai kacang"),
	D("susu", "Susu rendah lemak 1 gelas", "🥛", "s", 90, 7, 10, 2, 0, 100, "veg", "susu rendah lemak"),
	D("telur", "Telur rebus 1 butir", "🥚", "s", 75, 6, 0, 5, 0, 70, "veg hprot", "telur"),
	D("edamame", "Edamame rebus 100 g", "🫛", "s", 120, 11, 9, 5, 5, 6, "veg hprot", "edamame"),
	D("semangka", "Semangka 1 potong", "🍉", "s", 50, 1, 12, 0, 1, 2, "veg", "semangka"),
	D("shake", "Pisang + susu (shake)", "🥤", "s", 260, 9, 42, 7, 2, 110, "veg energi", "pisang, susu, madu"),
	D("granola", "Granola + yogurt", "🥣", "s", 250, 9, 35, 8, 3, 70, "veg energi manis", "granola, yogurt plain"),
	D("kurma", "Kurma 3 + almond 10 butir", "🌰", "s", 180, 4, 27, 7, 3, 2, "veg energi ig+ manis", "kurma, almond"),
	D("tahukukus", "Tahu kukus isi sayur 2 potong", "🥟", "s", 120, 9, 6, 6, 1, 150, "veg", "tahu, wortel, tauge"),
	D("jagung", "Jagung rebus 1 tongkol", "🌽", "s", 120, 4, 27, 1, 3, 15, "veg", "jagung"),
	D("alpukat", "Alpukat ½ buah + susu", "🥑", "s", 230, 6, 18, 16, 5, 60, "veg energi", "alpukat, susu"),
	D("salak", "Salak 2 buah", "🍐", "s", 70, 0, 18, 0, 3, 1, "veg", "salak"),
	D("jambu", "Jambu biji 1 buah", "🍈", "s", 50, 1, 12, 0, 5, 2, "veg", "jambu biji"),
	D("melon", "Melon 1 potong besar", "🍈", "s", 50, 1, 12, 0, 1, 15, "veg", "melon"),
	D("puding", "Puding susu rendah gula", "🍮", "s", 120, 4, 20, 2, 0, 60, "veg manis", "susu, agar-agar, gula"),
	D("kacangrebus", "Kacang tanah rebus 1 genggam", "🥜", "s", 120, 5, 5, 9, 3, 2, "veg", "kacang tanah"),
	D("putihtelur2", "2 putih telur rebus + timun", "🥚", "s", 45, 8, 2, 0, 1, 110, "veg hprot", "telur, timun"),
];
export const dishBy = (k: string) => DISHES.find((d) => d.k === k);

/** Pengecualian hidangan menurut kondisi. */
export const AVOID: Record<string, string[]> = { dm: ["ig+", "manis"], ht: ["na+"], lipid: ["santan", "goreng"], gout: ["purin+"], lambung: ["pedas", "asam", "santan", "goreng"], veg: [], pgk: ["hprot", "na+"], hamil: [] };
export const COND_NOTE: Record<string, string> = {
	dm: "Diabetes: nasi diganti nasi merah/jagung bila bisa, tanpa gula; buah utuh 2–3 porsi/hari; makan tepat waktu.",
	ht: "Hipertensi: masak tanpa garam tambahan, total garam ≤ 1 sdt/hari; hindari kecap/saus berlebihan.",
	lipid: "Kolesterol: tanpa santan kental & gorengan; kuning telur ≤ 1/hari; pilih ikan, ayam tanpa kulit, tempe.",
	gout: "Asam urat: tanpa jeroan, seafood (udang, cumi, sarden, teri) & kaldu pekat; minum ≥ 2 L/hari.",
	pgk: "Ginjal: protein 0,6–0,8 g/kg (porsi lauk hewani kecil), garam dibatasi; konsultasikan kalium & fosfor.",
	lambung: "Maag/GERD: porsi kecil sering, tidak pedas/asam/bersantan/gorengan; makan malam ≥ 3 jam sebelum tidur.",
	hamil: "Hamil: tambahan energi TM1 +180, TM2–3 +300 kkal; jangan defisit kalori; tablet tambah darah setiap hari.",
	menyusui: "Menyusui: tambahan +330 kkal (6 bulan pertama) & minum ≥ 3 L/hari.",
	veg: "Vegetarian: hanya hidangan tanpa daging/ikan; telur & susu tetap dipakai.",
	lansia: "Lansia: protein 1,0–1,2 g/kg untuk mencegah sarkopenia; tekstur lunak bila sulit mengunyah.",
};

// ------------------------------------------------------------------ aktivitas (MET)
export const MET: [string, string, number][] = [
	["🚶", "Jalan santai (4 km/jam)", 3.0], ["🚶‍♂️", "Jalan cepat (5,5 km/jam)", 4.3], ["🏃", "Jogging (8 km/jam)", 8.0], ["🏃‍♂️", "Lari (10 km/jam)", 10.0],
	["🚴", "Bersepeda santai", 4.0], ["🚵", "Bersepeda sedang (19–22 km/jam)", 8.0], ["🏊", "Renang santai", 6.0], ["🏋️", "Latihan beban sedang", 3.5],
	["🏋️‍♂️", "Latihan beban berat", 6.0], ["🤸", "Senam aerobik", 7.3], ["🧘", "Yoga", 2.5], ["🏸", "Bulu tangkis", 5.5],
	["⚽", "Sepak bola/futsal", 7.0], ["🧹", "Pekerjaan rumah", 3.3], ["🪜", "Naik tangga", 8.0], ["💃", "Menari / zumba", 6.5],
];
export const EX_PLAN: Record<string, string[]> = {
	turun: ["Kardio sedang 150–300 menit/minggu (jalan cepat 45 menit × 5 hari)", "Latihan beban 2–3×/minggu (seluruh tubuh)", "Target 7.000–10.000 langkah/hari"],
	cepat: ["Kardio 250–300 menit/minggu", "Latihan beban 3×/minggu untuk menjaga otot", "HIIT 1–2×/minggu bila sehat & terbiasa"],
	jaga: ["Aktivitas sedang ≥ 150 menit/minggu", "Latihan beban 2×/minggu", "Kurangi duduk lama — berdiri tiap 30 menit"],
	naik: ["Latihan beban 3×/minggu (progresif)", "Kardio ringan 2×/minggu saja", "Tidur 7–9 jam"],
	otot: ["Latihan beban 4×/minggu (split atas/bawah), progressive overload", "Kardio ringan 2×/minggu", "Protein 20–40 g ≤ 2 jam setelah latihan"],
	recomp: ["Latihan beban 3–4×/minggu", "Kardio sedang 150 menit/minggu", "Langkah 8.000+/hari"],
	lari: ["3–5 sesi lari/sepeda per minggu (80% intensitas ringan)", "1 sesi interval/tempo per minggu", "Latihan kekuatan 2×/minggu (cegah cedera)"],
};

// ------------------------------------------------------------------ bahan makanan penukar (Persagi/AsDI)
export interface Exch { k: string; t: string; e: string; c: string; nut: string; items: [string, string][] }
export const EXCH: Exch[] = [
	{ k: "kh", t: "Golongan I — Sumber karbohidrat", e: "🍚", c: "#f59e0b", nut: "1 penukar = 175 kkal · 40 g KH · 4 g protein", items: [["Nasi", "100 g = ¾ gelas"], ["Nasi merah", "100 g = ¾ gelas"], ["Nasi tim", "200 g = 1 gelas"], ["Bubur beras", "400 g = 2 gelas"], ["Kentang", "210 g = 2 buah sedang"], ["Ubi jalar", "135 g = 1 buah sedang"], ["Singkong", "120 g = 1½ potong"], ["Jagung pipil", "125 g = 3 buah sedang"], ["Roti tawar", "70 g = 3 iris"], ["Mi kering", "50 g = 1 gelas"], ["Bihun", "50 g = ½ gelas"], ["Oatmeal", "45 g = 5½ sdm"], ["Biskuit", "40 g = 4 buah besar"], ["Talas", "125 g = ½ biji sedang"]] },
	{ k: "hr", t: "Golongan II — Lauk hewani rendah lemak", e: "🐟", c: "#0ea5e9", nut: "1 penukar = 50 kkal · 7 g protein · 2 g lemak", items: [["Ikan segar", "40 g = 1 potong sedang"], ["Ayam tanpa kulit", "40 g = 1 potong sedang"], ["Udang segar", "35 g = 5 ekor sedang"], ["Cumi", "45 g = 1 ekor kecil"], ["Putih telur", "65 g = 2 butir"], ["Ikan teri kering", "15 g = 1 sdm"], ["Daging sapi has", "35 g = 1 potong sedang"]] },
	{ k: "hs", t: "Lauk hewani lemak sedang", e: "🥚", c: "#3b82f6", nut: "1 penukar = 75 kkal · 7 g protein · 5 g lemak", items: [["Telur ayam", "55 g = 1 butir"], ["Daging sapi", "35 g = 1 potong sedang"], ["Hati ayam", "30 g = 1 potong"], ["Bakso", "170 g = 10 biji sedang"], ["Ikan kembung", "45 g"]] },
	{ k: "nb", t: "Golongan III — Lauk nabati", e: "🫘", c: "#65a30d", nut: "1 penukar = 75 kkal · 5 g protein · 3 g lemak · 7 g KH", items: [["Tempe", "50 g = 2 potong sedang"], ["Tahu", "100 g = 1 biji besar"], ["Kacang hijau", "20 g = 2 sdm"], ["Kacang merah", "20 g = 2 sdm"], ["Kacang kedelai", "25 g = 2½ sdm"], ["Oncom", "40 g = 2 potong kecil"], ["Edamame", "60 g"]] },
	{ k: "sy", t: "Golongan IV — Sayuran", e: "🥬", c: "#16a34a", nut: "A: bebas · B: 100 g = 25 kkal · C: 100 g = 50 kkal", items: [["Sayur A (bebas)", "Gambas, ketimun, selada, tomat, lobak, jamur segar, labu air, oyong"], ["Sayur B", "Bayam, kangkung, sawi, kol, buncis, wortel, labu siam, kacang panjang, terong, tauge, brokoli, pare"], ["Sayur C", "Daun singkong, daun pepaya, nangka muda, kacang kapri, jagung muda, bayam merah, melinjo"]] },
	{ k: "bh", t: "Golongan V — Buah", e: "🍎", c: "#e11d48", nut: "1 penukar = 50 kkal · 12 g KH", items: [["Pisang ambon", "50 g = 1 buah kecil"], ["Pepaya", "110 g = 1 potong besar"], ["Apel", "85 g = ½ buah"], ["Jeruk manis", "110 g = 2 buah"], ["Semangka", "180 g = 2 potong sedang"], ["Melon", "190 g = 1 potong besar"], ["Mangga", "90 g = ¾ buah besar"], ["Salak", "65 g = 2 buah sedang"], ["Jambu biji", "100 g = 1 buah besar"], ["Nanas", "95 g = ¼ buah sedang"], ["Pir", "85 g = ½ buah sedang"], ["Kurma", "15 g = 3 buah"]] },
	{ k: "su", t: "Golongan VI — Susu", e: "🥛", c: "#8b5cf6", nut: "Tanpa lemak 75 kkal · rendah lemak 125 kkal · penuh 150 kkal", items: [["Susu skim cair", "200 mL = 1 gelas"], ["Yogurt tanpa lemak", "120 g = ⅔ gelas"], ["Susu rendah lemak", "200 mL = 1 gelas"], ["Susu sapi segar", "200 mL = 1 gelas"], ["Keju", "35 g = 1 potong kecil"]] },
	{ k: "mi", t: "Golongan VII — Minyak & lemak", e: "🫒", c: "#ca8a04", nut: "1 penukar = 50 kkal · 5 g lemak", items: [["Minyak goreng/zaitun", "5 g = 1 sdt"], ["Alpukat", "60 g = ½ buah besar"], ["Kacang almond", "10 g = 7 biji"], ["Kacang tanah", "15 g = 2 sdm"], ["Santan", "40 g = ⅓ gelas"], ["Margarin", "5 g = 1 sdt"], ["Kelapa parut", "15 g = 2½ sdm"]] },
];

// ------------------------------------------------------------------ anjuran & pantangan (lembar cetak)
export const FOOD_GUIDE: Record<string, { ok: string[]; lim: string[]; no: string[] }> = {
	umum: { ok: ["Nasi/nasi merah, kentang, ubi, jagung, roti gandum, oat (sesuai porsi)", "Ikan, ayam tanpa kulit, telur, daging tanpa lemak", "Tempe, tahu, kacang-kacangan", "Sayur hijau & berwarna", "Buah segar utuh", "Air putih 8 gelas/hari"], lim: ["Gorengan & santan kental", "Gula ≤ 4 sdm/hari", "Garam ≤ 1 sdt/hari", "Minyak ≤ 5 sdm/hari"], no: ["Minuman manis kemasan/soda", "Makanan cepat saji & olahan berlebihan", "Alkohol"] },
	dm: { ok: ["Nasi merah, jagung, ubi, oat (porsi sesuai)", "Sayur 3–5 porsi/hari", "Buah IG rendah: apel, jeruk, pepaya, jambu"], lim: ["Nasi putih, roti putih, mi", "Buah manis: mangga matang, durian, nangka"], no: ["Gula, sirup, madu, permen, kue manis", "Teh/kopi manis, jus buah kemasan, soda"] },
	ht: { ok: ["Sayur & buah kaya kalium (pisang, alpukat, bayam)", "Susu rendah lemak", "Bumbu rempah, jeruk nipis, bawang"], lim: ["Garam dapur (maks 1 sdt/hari termasuk masakan)", "Kecap, saus, kaldu bubuk/MSG"], no: ["Ikan asin, telur asin, terasi berlebih", "Mi instan, keripik asin, makanan kaleng, daging olahan (sosis, kornet)"] },
	lipid: { ok: ["Ikan (kembung, tongkol, salmon) 2–3×/minggu", "Oat, kacang-kacangan, sayur & buah tinggi serat", "Minyak zaitun/kanola sedikit"], lim: ["Kuning telur (≤ 1/hari)", "Daging merah (≤ 2×/minggu)"], no: ["Jeroan, kulit ayam, lemak sapi/kambing", "Santan kental, gorengan, mentega, margarin", "Kue berkrim, gorengan tepung"] },
	gout: { ok: ["Susu & yogurt rendah lemak", "Telur, tahu, tempe secukupnya", "Sayur (kecuali yang dibatasi) & buah, ceri", "Minum ≥ 2 L air/hari"], lim: ["Daging, ayam, ikan (1 porsi kecil/hari)", "Bayam, kangkung, kembang kol, jamur, kacang-kacangan kering"], no: ["Jeroan (hati, ampela, usus), otak", "Seafood: udang, cumi, kerang, sarden, teri, ikan asin", "Kaldu daging pekat, emping melinjo", "Alkohol & minuman tinggi fruktosa"] },
	pgk: { ok: ["Nasi, roti, bihun sebagai sumber energi", "Protein bernilai biologis tinggi porsi kecil: telur, ikan, ayam", "Buah rendah kalium: apel, pepaya sedikit, nanas"], lim: ["Protein total 0,6–0,8 g/kg BB/hari", "Buah/sayur tinggi kalium: pisang, alpukat, bayam, kentang (rendam/rebus dulu)", "Susu & keju (fosfor)"], no: ["Garam berlebih, makanan asin & olahan", "Minuman bersoda (fosfat)", "Suplemen/jamu tanpa izin dokter"] },
	lambung: { ok: ["Makan porsi kecil tapi sering (5–6×)", "Nasi tim, roti, kentang, pisang, pepaya", "Lauk dikukus/direbus/dipanggang"], lim: ["Kopi, teh kental, cokelat", "Susu full cream"], no: ["Makanan pedas, asam, bersantan, gorengan", "Minuman bersoda & alkohol", "Makan larut malam (≤ 3 jam sebelum tidur)"] },
	hamil: { ok: ["Lauk hewani & nabati tiap makan (protein, zat besi)", "Sayur hijau & buah (folat, vitamin C)", "Susu/sumber kalsium", "Tablet tambah darah setiap hari"], lim: ["Kafein ≤ 200 mg/hari (± 1–2 cangkir kopi)", "Ikan tinggi merkuri (hiu, todak) — pilih ikan kecil"], no: ["Daging/telur/ikan mentah atau setengah matang", "Alkohol & rokok", "Jamu tanpa izin bidan/dokter"] },
	menyusui: { ok: ["Tambahan 1 porsi lauk & 1 porsi makanan pokok", "Sayur katuk, bayam, kacang-kacangan", "Minum ≥ 3 L/hari"], lim: ["Kafein"], no: ["Alkohol & rokok"] },
	veg: { ok: ["Tempe, tahu, kacang merah/hijau, edamame tiap makan", "Telur & susu (ovo-lakto)", "Sayur hijau + buah vitamin C untuk penyerapan zat besi"], lim: ["Gorengan tahu/tempe"], no: [] },
	lansia: { ok: ["Lauk berprotein tiap makan (cegah pengecilan otot)", "Tekstur lunak bila sulit mengunyah", "Susu/kalsium & vitamin D (sinar pagi)"], lim: ["Garam & gula"], no: ["Melewatkan makan"] },
};
/** Nama jenis diet gaya rumah sakit untuk lembar cetak. */
export function dietName(kcal: number, conds: string[], goalK: string): string {
	const k = Math.round(kcal / 50) * 50;
	const parts: string[] = [];
	if (conds.includes("dm")) parts.push(`Diet DM ${k.toLocaleString("id-ID")} kkal`);
	else if (goalK === "turun" || goalK === "cepat" || goalK === "recomp") parts.push(`Diet Rendah Energi ${k.toLocaleString("id-ID")} kkal`);
	else if (goalK === "naik") parts.push(`Diet Tinggi Energi ${k.toLocaleString("id-ID")} kkal`);
	else if (goalK === "otot") parts.push(`Diet Tinggi Energi Tinggi Protein ${k.toLocaleString("id-ID")} kkal`);
	else parts.push(`Diet Seimbang ${k.toLocaleString("id-ID")} kkal`);
	if (conds.includes("ht")) parts.push("Rendah Garam III");
	if (conds.includes("lipid")) parts.push("Rendah Lemak/Kolesterol");
	if (conds.includes("gout")) parts.push("Rendah Purin");
	if (conds.includes("pgk")) parts.push("Rendah Protein");
	if (conds.includes("lambung")) parts.push("Diet Lambung");
	if (conds.includes("veg")) parts.push("Vegetarian");
	if (conds.includes("hamil")) parts.push("Ibu Hamil");
	if (conds.includes("menyusui")) parts.push("Ibu Menyusui");
	return parts.join(" + ");
}
