/** MedPro 9 — saraf kranial I–XII (fitur 23): fungsi, jalur, dan sindrom lesi menurut anatomi umum. Belum ditelaah klinisi. */
export type Si = "ka" | "ki"; export type Lesi = Partial<Record<"n1" | "n2" | "kiasma" | "trakt" | "temp" | "pari" | "oksi" | "n3" | "n3p" | "n4" | "n5" | "n6" | "n7l" | "n7u" | "n8k" | "n8s" | "n10" | "n11" | "n12l" | "n12u" | "horner" | "ino", Si>>;
export interface Srf { r: string; n: string; j: string; f: string; jl: string; ke: string; t: string[] }
export const SARAF: Srf[] = [
	{ r: "I", n: "Olfaktorius", j: "Sensorik", f: "Penciuman.", jl: "Mukosa atap hidung → lamina kribrosa → bulbus dan traktus olfaktorius → korteks olfaktorius.", ke: "Lamina kribrosa", t: ["bauka", "bauki"] },
	{ r: "II", n: "Optikus", j: "Sensorik", f: "Penglihatan dan jalur masuk refleks cahaya pupil.", jl: "Retina → saraf optik → kiasma (serabut hidung menyilang) → traktus optikus → korpus genikulatum lateral → korteks oksipital.", ke: "Kanalis optikus", t: ["lapang", "sinarka", "sinarki", "ayun"] },
	{ r: "III", n: "Okulomotorius", j: "Motorik dan parasimpatis", f: "Menggerakkan mata ke dalam, atas, bawah; mengangkat kelopak; mengecilkan pupil.", jl: "Mesensefalon → antara a. serebri posterior dan a. serebeli superior → sinus kavernosus → fisura orbitalis superior.", ke: "Fisura orbitalis superior", t: ["ikuti", "kelopak", "sinarka", "sinarki"] },
	{ r: "IV", n: "Troklearis", j: "Motorik", f: "Otot oblikus superior: menurunkan mata saat melirik ke arah hidung.", jl: "Satu-satunya yang keluar dari belakang batang otak dan menyilang → sinus kavernosus → fisura orbitalis superior.", ke: "Fisura orbitalis superior", t: ["ikuti", "miring"] },
	{ r: "V", n: "Trigeminus", j: "Sensorik dan motorik", f: "Rasa wajah (V1, V2, V3) dan otot pengunyah.", jl: "Pons → ganglion Gasser → V1 oftalmikus, V2 maksilaris, V3 mandibularis.", ke: "Fisura orbitalis superior, foramen rotundum, foramen ovale", t: ["raba", "rahang", "korneaka", "korneaki"] },
	{ r: "VI", n: "Abdusens", j: "Motorik", f: "Otot rektus lateralis: menggerakkan mata ke luar.", jl: "Pons → kanal Dorello → sinus kavernosus → fisura orbitalis superior. Jalurnya panjang, jadi mudah tertekan saat tekanan intrakranial naik.", ke: "Fisura orbitalis superior", t: ["ikuti"] },
	{ r: "VII", n: "Fasialis", j: "Motorik, pengecap, parasimpatis", f: "Otot ekspresi wajah, pengecap dua pertiga depan lidah, air mata dan liur.", jl: "Pons → sudut serebelopontin → kanalis fasialis → foramen stilomastoideus → kelenjar parotis.", ke: "Meatus akustikus internus, foramen stilomastoideus", t: ["alis", "pejam", "senyum", "pipi"] },
	{ r: "VIII", n: "Vestibulokoklearis", j: "Sensorik", f: "Pendengaran dan keseimbangan.", jl: "Koklea dan vestibulum → meatus akustikus internus → sudut serebelopontin → batang otak.", ke: "Meatus akustikus internus", t: ["bisikka", "bisikki", "weber", "rinneka", "rinneki"] },
	{ r: "IX", n: "Glosofaringeus", j: "Sensorik, motorik, parasimpatis", f: "Rasa faring dan sepertiga belakang lidah; jalur masuk refleks muntah.", jl: "Medula oblongata → foramen jugulare → faring.", ke: "Foramen jugulare", t: ["muntah", "aaa"] },
	{ r: "X", n: "Vagus", j: "Motorik, sensorik, parasimpatis", f: "Mengangkat langit-langit, menelan, bersuara; persarafan jantung, paru, dan usus.", jl: "Medula oblongata → foramen jugulare → leher → dada dan perut.", ke: "Foramen jugulare", t: ["aaa", "muntah"] },
	{ r: "XI", n: "Aksesorius", j: "Motorik", f: "Otot trapezius dan sternokleidomastoideus.", jl: "Medula spinalis servikal → foramen magnum → foramen jugulare → leher.", ke: "Foramen jugulare", t: ["bahu", "tolehka", "tolehki"] },
	{ r: "XII", n: "Hipoglosus", j: "Motorik", f: "Gerak lidah.", jl: "Medula oblongata → kanalis hipoglosus → bawah lidah.", ke: "Kanalis hipoglosus", t: ["lidah"] },
];
/** s = sisi lesi yang ditanyakan ke pengguna; f mengubah sisi menjadi bendera kelainan. */
export interface Sdr { id: string; t: string; n: number[]; w: string; d: string; f: (s: Si) => Lesi; tengah?: boolean }
const L = (s: Si): Si => (s === "ka" ? "ki" : "ka");
export const SINDROM: Sdr[] = [
	{ id: "n1", t: "Lesi saraf olfaktorius", n: [1], w: "Lamina kribrosa", d: "Penciuman hilang satu sisi. Sering setelah trauma kepala; bila perlahan pikirkan meningioma alur olfaktorius.", f: (s) => ({ n1: s }) },
	{ id: "n2", t: "Lesi saraf optik", n: [2], w: "Saraf optik", d: "Buta satu mata dengan defek pupil aferen relatif. Pada usia muda dengan nyeri gerak mata, pikirkan neuritis optik.", f: (s) => ({ n2: s }) },
	{ id: "kiasma", t: "Lesi kiasma optikum", n: [2], w: "Kiasma optikum", d: "Hemianopia bitemporal. Penyebab tersering adalah tumor hipofisis.", f: () => ({ kiasma: "ka" }), tengah: true },
	{ id: "trakt", t: "Lesi traktus optikus", n: [2], w: "Traktus optikus", d: "Hemianopia homonim di sisi berlawanan dari lesi.", f: (s) => ({ trakt: s }) },
	{ id: "temp", t: "Lesi lobus temporal", n: [2], w: "Radiasi optik bawah (Meyer)", d: "Kuadrananopia homonim atas di sisi berlawanan.", f: (s) => ({ temp: s }) },
	{ id: "oksi", t: "Lesi lobus oksipital", n: [2], w: "Korteks oksipital", d: "Hemianopia homonim berlawanan dengan pusat penglihatan (makula) terselamatkan. Sering karena sumbatan arteri serebri posterior.", f: (s) => ({ oksi: s }) },
	{ id: "n3", t: "Kelumpuhan saraf III, pupil terkena", n: [3], w: "Saraf III", d: "Kelopak jatuh, mata ke bawah dan luar, pupil lebar. Pikirkan aneurisma arteri komunikans posterior sampai terbukti bukan.", f: (s) => ({ n3: s }) },
	{ id: "n3p", t: "Kelumpuhan saraf III, pupil normal", n: [3], w: "Saraf III (iskemia mikrovaskular)", d: "Sama seperti di atas tetapi pupil terselamatkan; sering pada diabetes dan hipertensi. Tetap perlu dipantau ketat.", f: (s) => ({ n3: s, n3p: s }) },
	{ id: "n4", t: "Kelumpuhan saraf IV", n: [4], w: "Saraf IV", d: "Mata sedikit lebih tinggi, penglihatan ganda ke arah atas-bawah yang memburuk saat turun tangga. Kepala miring menjauhi sisi lesi.", f: (s) => ({ n4: s }) },
	{ id: "n5", t: "Lesi saraf trigeminus", n: [5], w: "Ganglion Gasser atau akar saraf V", d: "Rasa wajah berkurang, rahang menyimpang ke sisi lesi, refleks kornea hilang.", f: (s) => ({ n5: s }) },
	{ id: "n6", t: "Kelumpuhan saraf VI", n: [6], w: "Saraf VI", d: "Mata tidak bisa melirik ke luar. Bisa menjadi tanda lokalisasi palsu pada tekanan intrakranial tinggi.", f: (s) => ({ n6: s }) },
	{ id: "bell", t: "Kelumpuhan saraf VII perifer", n: [7], w: "Saraf VII setelah batang otak", d: "Seluruh separuh wajah lemah, termasuk dahi, dan mata tidak menutup. Bell's palsy adalah diagnosis eksklusi; cari ruam Ramsay Hunt dan otitis.", f: (s) => ({ n7l: s }) },
	{ id: "umn7", t: "Kelemahan wajah sentral", n: [7], w: "Korteks atau kapsula interna sisi berlawanan", d: "Hanya wajah bawah yang lemah, di sisi berlawanan dari lesi; dahi masih bisa dikerutkan. Curigai stroke: catat jam mulai.", f: (s) => ({ n7u: L(s) }) },
	{ id: "n8k", t: "Tuli konduktif", n: [8], w: "Telinga luar atau tengah", d: "Rinne negatif, Weber ke telinga yang sakit.", f: (s) => ({ n8k: s }) },
	{ id: "n8s", t: "Tuli sensorineural", n: [8], w: "Koklea atau saraf VIII", d: "Rinne positif, Weber ke telinga yang sehat. Tuli mendadak perlu rujukan segera.", f: (s) => ({ n8s: s }) },
	{ id: "n10", t: "Lesi saraf IX dan X", n: [9, 10], w: "Saraf IX dan X", d: "Langit-langit tertinggal di sisi lesi, uvula tertarik ke sisi sehat, suara serak, refleks muntah berkurang.", f: (s) => ({ n10: s }) },
	{ id: "n11", t: "Lesi saraf XI", n: [11], w: "Leher atau foramen jugulare", d: "Bahu lemah di sisi lesi dan sulit menoleh ke sisi berlawanan. Dapat terjadi setelah biopsi kelenjar leher.", f: (s) => ({ n11: s }) },
	{ id: "n12", t: "Kelumpuhan saraf XII perifer", n: [12], w: "Saraf XII", d: "Lidah menyimpang ke sisi lesi, mengecil, dan berkedut.", f: (s) => ({ n12l: s }) },
	{ id: "umn12", t: "Kelemahan lidah sentral", n: [12], w: "Korteks atau kapsula interna sisi berlawanan", d: "Lidah menyimpang menjauhi sisi lesi otak, tanpa mengecil.", f: (s) => ({ n12u: L(s) }) },
	{ id: "horner", t: "Sindrom Horner", n: [3], w: "Jalur simpatis: batang otak, apeks paru, atau karotis", d: "Kelopak sedikit turun, pupil kecil, keringat berkurang di sisi yang sama. Dengan nyeri leher, pikirkan diseksi karotis.", f: (s) => ({ horner: s }) },
	{ id: "ino", t: "Oftalmoplegia internuklear", n: [3, 6], w: "Fasikulus longitudinalis medialis", d: "Mata di sisi lesi tidak bisa melirik ke arah hidung, mata satunya bergetar (nistagmus). Muda: sklerosis multipel; tua: stroke.", f: (s) => ({ ino: s }) },
	{ id: "kavern", t: "Sindrom sinus kavernosus", n: [3, 4, 5, 6], w: "Sinus kavernosus", d: "Saraf III, IV, VI, dan V1 terkena bersama. Dengan demam dan mata menonjol, pikirkan trombosis sinus kavernosus.", f: (s) => ({ n3: s, n4: s, n6: s, n5: s }) },
	{ id: "cpa", t: "Tumor sudut serebelopontin", n: [5, 7, 8], w: "Sudut serebelopontin", d: "Pendengaran berkurang perlahan, lalu rasa wajah dan otot wajah ikut terkena. Tersering schwannoma vestibular.", f: (s) => ({ n8s: s, n7l: s, n5: s }) },
	{ id: "jugul", t: "Sindrom foramen jugulare", n: [9, 10, 11], w: "Foramen jugulare", d: "Saraf IX, X, dan XI terkena bersama.", f: (s) => ({ n10: s, n11: s }) },
];
export const SOAL_KR = ["n2", "kiasma", "trakt", "temp", "oksi", "n3", "n3p", "n4", "n5", "n6", "bell", "umn7", "n8k", "n8s", "n10", "n11", "n12", "umn12", "horner", "ino", "cpa"];
