// MedPro 5.6 — MODEL PEREMPUAN (HRA/HuBMAP united-female v1.5): reproduksi, payudara, kehamilan, ginjal, hati,
// otak (parsel atlas Allen), mata, lutut, dan struktur lain yang belum ada di kamus model laki-laki.
// Kunci = nama Inggris dasar hasil konversi (tools/anat3d-pipeline/hra_female.py). Nama yang sama dengan model
// laki-laki memakai entri yang sudah ada; ALIAS_FEMALE memetakan sinonim ke entri tersebut.
import type { AInfo } from "./index";

/** Sinonim nama HRA → kunci kamus yang sudah ada (model laki-laki). */
export const ALIAS_FEMALE: Record<string, string> = {
	"Heart left ventricle": "Left ventricle", "Heart right ventricle": "Right ventricle", "Arch of aorta": "Aortic arch",
	"Brachiocephalic artery": "Brachiocephalic trunk", "Great vein of heart": "Great cardiac vein", "Celiac trunk": "Coeliac trunk",
	"Humor of vitreous body": "Vitreous body", "Amygdaloid complex": "Amygdaloid body", "Fornix of brain": "Fornix",
	"Cuneus cortex": "Cuneus", "Precuneus cortex": "Precuneus", "Transverse temporal gyrus Heschls gyrus": "Transverse temporal gyri",
	"Supraparietal lobule": "Superior parietal lobule", "Fused sacrum": "Sacrum", "Rectus femoris": "Rectus femoris muscle",
	"Superior rectus": "Superior rectus muscle", "Inferior rectus": "Inferior rectus muscle", "Medial rectus": "Medial rectus muscle",
	"Lateral rectus": "Lateral rectus muscle", "Superior oblique": "Superior oblique muscle", "Inferior oblique": "Inferior oblique muscle",
	"Common bile duct": "Bile duct", "Ventral pancreatic duct": "Pancreatic duct", "Dorsal pancreatic duct": "Accessory pancreatic duct",
	"Optic chiasma": "Optic chiasm", "Optic nerve": "Optic nerve (II)", "Pineal body": "Pineal gland", "Vertebral bone 1": "Atlas (C1)", "Vertebral bone 2": "Axis (C2)",
};

const ORD: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12 };
const SEG: Record<string, [string, string, string]> = {
	// nama segmen bronkopulmonal: [Indonesia, kode kanan, kode kiri]
	"apical": ["apikal", "S1", "S1+2 (apikoposterior)"], "posterior": ["posterior", "S2", "S1+2 (apikoposterior)"], "anterior": ["anterior", "S3", "S3"],
	"lateral": ["lateral lobus tengah", "S4", "S4"], "medial": ["medial lobus tengah", "S5", "S5"], "superior": ["superior lobus bawah", "S6", "S6"],
	"medial basal": ["basal medial", "S7", "S7+8 (anteromedial basal)"], "anterior basal": ["basal anterior", "S8", "S7+8 (anteromedial basal)"],
	"lateral basal": ["basal lateral", "S9", "S9"], "posterior basal": ["basal posterior", "S10", "S10"],
	"superior lingular": ["lingula superior", "S4 kiri", "S4"], "inferior lingular": ["lingula inferior", "S5 kiri", "S5"],
};
const SEG_K: Record<string, string> = {
	"apical": "Segmen apikal-posterior lobus atas adalah lokasi khas tuberkulosis paru pasca-primer (reaktivasi) karena tekanan oksigen tinggi.",
	"posterior": "Bersama segmen superior lobus bawah, paling sering terkena pneumonia/abses aspirasi pada pasien berbaring telentang; lokasi khas TB pasca-primer.",
	"superior": "Segmen tertinggi lobus bawah — sering terkena aspirasi saat telentang; drainase postural dengan posisi tengkurap.",
	"posterior basal": "Segmen terendah saat berdiri/duduk — aspirasi pada posisi tegak sering mengenai segmen basal, terutama di paru kanan.",
	"superior lingular": "Lingula paru kiri setara lobus tengah paru kanan; infeksinya dapat mengaburkan batas jantung kiri pada foto toraks (silhouette sign).",
	"inferior lingular": "Lingula paru kiri setara lobus tengah paru kanan; infeksinya dapat mengaburkan batas jantung kiri pada foto toraks (silhouette sign).",
	"medial": "Konsolidasi lobus tengah mengaburkan batas jantung kanan pada foto toraks (silhouette sign).",
	"lateral": "Konsolidasi lobus tengah mengaburkan batas jantung kanan pada foto toraks (silhouette sign).",
};
const SPINE: Record<string, string> = { cervical: "servikal", thoracic: "torakal", lumbar: "lumbal", sacral: "sakral" };
function cord(reg: "C" | "T" | "L" | "S", n: number): AInfo {
	const lv = `${reg}${n}`;
	const note: string[] = [];
	if (reg === "C" && n <= 2) note.push("Cedera setinggi ini mengancam napas spontan karena di atas asal n. frenikus.");
	if (reg === "C" && n >= 3 && n <= 5) note.push("Menyumbang n. frenikus (C3–C5) yang menggerakkan diafragma — cedera di atas C5 dapat membutuhkan ventilator.");
	if ((reg === "C" && n >= 5) || (reg === "T" && n === 1)) note.push("Menyumbang pleksus brakialis (C5–T1) untuk lengan dan tangan.");
	if (reg === "T" && n === 1) note.push("Neuron simpatis T1 menuju mata dan wajah — lesinya menimbulkan sindrom Horner.");
	if ((reg === "T") || (reg === "L" && n <= 2)) note.push("Kornu lateralnya (T1–L2) berisi neuron simpatis praganglion.");
	if (reg === "T" && n === 4) note.push("Dermatom T4 setinggi puting susu.");
	if (reg === "T" && n === 10) note.push("Dermatom T10 setinggi pusar; nyeri viseral awal apendisitis dialihkan ke sini.");
	if (reg === "L" && n <= 4) note.push("Menyumbang pleksus lumbal (n. femoralis dan n. obturatorius L2–L4).");
	if ((reg === "L" && n >= 4) || (reg === "S" && n <= 3)) note.push("Menyumbang pleksus sakral (n. iskiadikus L4–S3).");
	if (reg === "S" && n >= 2) note.push("S2–S4: parasimpatis panggul dan n. pudendus — kendali berkemih, defekasi, dan fungsi seksual.");
	return {
		gen: true, la: `Segmentum medullae spinalis ${reg === "C" ? "cervicale" : reg === "T" ? "thoracicum" : reg === "L" ? "lumbale" : "sacrale"} ${lv}`,
		id: `Segmen medula spinalis ${lv}`, aw: `sumsum tulang belakang ${lv}`,
		d: `Segmen medula spinalis ${SPINE[reg === "C" ? "cervical" : reg === "T" ? "thoracic" : reg === "L" ? "lumbar" : "sacral"]} tempat keluarnya sepasang saraf spinal ${lv}. ${note.join(" ")} Pada dewasa, segmen medula letaknya lebih tinggi daripada vertebra bernomor sama (medula berakhir setinggi L1–L2).`,
		k: "Tingkat cedera medula spinalis menentukan pola kelumpuhan, gangguan sensorik di bawah dermatom tersebut, serta kebutuhan bantuan napas.",
	};
}
const LIVER_SEG: Record<string, [string, string]> = {
	"Anterolateral segment": ["Segmen anterolateral hati (Couinaud III)", "kiri lateral bagian bawah-depan"],
	"Superomedial segment": ["Segmen superomedial hati (Couinaud IVa)", "kiri medial bagian atas"],
	"Superomedial segment1": ["Segmen superomedial hati (bagian tambahan)", "kiri medial bagian atas (dipisah tersendiri oleh model sumber)"],
	"Inferomedial segment": ["Segmen inferomedial hati (Couinaud IVb)", "kiri medial bagian bawah (lobus kuadratus)"],
	"Anteroinferior segment": ["Segmen anteroinferior hati (Couinaud V)", "kanan anterior bawah, di bawah kandung empedu"],
	"Anterosuperior segment": ["Segmen anterosuperior hati (Couinaud VIII)", "kanan anterior atas, di bawah diafragma"],
	"Posteroinferior segment": ["Segmen posteroinferior hati (Couinaud VI)", "kanan posterior bawah"],
	"Posterosuperior segment": ["Segmen posterosuperior hati (Couinaud VII)", "kanan posterior atas"],
};
const IMPRESSION: Record<string, [string, string]> = {
	Gastric: ["gastrika", "lambung"], Colic: ["kolika", "fleksura koli kanan"], Duodenal: ["duodenalis", "duodenum"],
	Esophageal: ["esofagea", "esofagus abdominal"], Renal: ["renalis", "ginjal kanan"], Suprarenal: ["suprarenalis", "kelenjar adrenal kanan"],
};

/** Generator nama berpola model perempuan. */
export function GEN_FEMALE(base: string): AInfo | undefined {
	let m: RegExpExecArray | null;
	if ((m = /^C(\d) segment of cervical spinal cord$/.exec(base))) return cord("C", Number(m[1]));
	if ((m = /^(\w+) (thoracic|lumbar|sacral) spinal cord segment$/.exec(base)) && ORD[m[1].toLowerCase()]) return cord(m[2] === "thoracic" ? "T" : m[2] === "lumbar" ? "L" : "S", ORD[m[1].toLowerCase()]);
	if ((m = /^(.+?) bronchopulmonary segment$/i.exec(base)) && SEG[m[1].toLowerCase()]) {
		const k = m[1].toLowerCase(); const [nm, r, l] = SEG[k];
		return { gen: true, id: `Segmen bronkopulmonal ${nm}`, aw: "bagian paru", la: `Segmentum ${k}`,
			d: `Unit paru berbentuk piramida dengan puncak ke hilum, mendapat bronkus segmental dan cabang a. pulmonalis sendiri; batas antarsegmen dilalui v. pulmonalis. Kode: paru kanan ${r}, paru kiri ${l}.`,
			k: SEG_K[k] ?? "Karena memiliki pasokan udara dan darah sendiri, satu segmen dapat diangkat tersendiri (segmentektomi) dan lesi dilokalisasi per segmen pada CT toraks." };
	}
	if ((m = /^(.+?) segmental bronchus$/i.exec(base)) && SEG[m[1].toLowerCase()]) {
		const [nm, r] = SEG[m[1].toLowerCase()];
		return { gen: true, id: `Bronkus segmental ${nm} (B${r.replace(/^S/, "").replace(/ kiri$/, "")})`, aw: "cabang tenggorokan",
			d: "Bronkus tersier yang menyalurkan udara ke satu segmen bronkopulmonal; dindingnya masih bertulang rawan berupa lempeng.",
			k: "Dinilai per segmen pada bronkoskopi (mis. lokasi benda asing, sumber perdarahan, biopsi tumor)." };
	}
	if ((m = /^(Superior|Inferior) lingular bronchus$/.exec(base))) return { gen: true, id: `Bronkus lingula ${m[1] === "Superior" ? "superior (B4)" : "inferior (B5)"}`, d: "Cabang bronkus lobus atas kiri ke lingula (padanan lobus tengah paru kanan)." };
	if (LIVER_SEG[base]) {
		const [nm, where] = LIVER_SEG[base];
		return { gen: true, id: nm, aw: "bagian hati",
			d: `Segmen fungsional hati di ${where}. Tiap segmen memiliki cabang v. porta, a. hepatika, dan duktus biliaris sendiri, sedangkan v. hepatika berjalan di antara segmen.`,
			k: "Pembagian segmen menjadi dasar reseksi hati (segmentektomi/hepatektomi) dan lokalisasi tumor atau abses pada CT/USG." };
	}
	if ((m = /^(Gastric|Colic|Duodenal|Esophageal|Renal|Suprarenal) impression of liver$/.exec(base))) {
		const [la, org] = IMPRESSION[m[1]];
		return { gen: true, id: `Impresio ${la} hati`, d: `Cekungan di permukaan viseral hati akibat bersentuhan dengan ${org}; menunjukkan hubungan letak organ di kuadran kanan atas.` };
	}
	if ((m = /^(Mammalian cervical|Thoracic|Lumbar) vertebra (\d+)$/.exec(base)) && !(m[1] === "Lumbar" && m[2] === "6")) return { gen: true, alias: `Vertebra ${m[1] === "Mammalian cervical" ? "C" : m[1] === "Thoracic" ? "T" : "L"}${m[2]}` } as AInfo & { alias: string };
	return undefined;
}

export const A_FEMALE = `
@Ovary
id Ovarium (indung telur)
aw indung telur
d Gonad perempuan sebesar kenari di dinding lateral pelvis (fossa ovarika), tergantung pada mesovarium. Menghasilkan oosit serta hormon estrogen dan progesteron; umumnya satu folikel matang mengalami ovulasi tiap siklus.
k Kista ovarium dan torsio ovarium (nyeri perut bawah mendadak — kegawatdaruratan); sindrom ovarium polikistik (PCOS); kanker ovarium sering terdeteksi lambat. Iritasi peritoneum di fossa ovarika dapat menimbulkan nyeri alih ke paha medial (n. obturatorius).
@Ovarian ligament
id Lig. ovarii proprium
aw tali ovarium ke rahim
d Pita fibromuskular dari kutub bawah ovarium ke sudut lateral uterus, tepat di bawah pangkal tuba; sisa gubernakulum bagian atas.
k Menjadi poros puntiran pada torsio adneksa; dijepit dan dipotong pada histerektomi yang mempertahankan ovarium.
@Suspensory ligament of ovary
id Lig. suspensorium ovarii (infundibulopelvikum)
aw tali penggantung ovarium ke dinding panggul
d Lipatan peritoneum dari kutub atas ovarium ke dinding lateral pelvis yang membawa a. dan v. ovarika serta pembuluh limfe ovarium.
k Diikat pada ooforektomi; ureter berjalan berdekatan sehingga berisiko ikut terikat.
@Mesovarium
id Mesovarium
d Bagian lig. latum yang menggantung ovarium di sisi posteriornya; dilalui pembuluh darah, limfe, dan saraf menuju hilum ovarii.
@Mesosalpinx
id Mesosalpinx
d Bagian lig. latum di antara tuba uterina dan mesovarium; berisi cabang pembuluh tuba dan sisa embrional (epooforon, paraooforon).
k Lokasi kista paratuba; jalur pembuluh yang dikoagulasi pada salpingektomi.
@Broad ligament of uterus
id Lig. latum uteri (ligamen lebar)
d Lipatan ganda peritoneum dari sisi uterus ke dinding lateral pelvis yang membungkus tuba, ovarium, dan pembuluh uterina; terdiri atas mesometrium, mesosalpinx, dan mesovarium. Disembunyikan bawaan agar organ di dalamnya terlihat.
k Ureter berjalan di dasarnya, di bawah a. uterina ("air di bawah jembatan") — titik rawan cedera ureter saat histerektomi. Dapat menjadi lokasi hematoma atau mioma intraligamenter.
@Round ligament of uterus
id Lig. teres uteri (ligamen bulat rahim)
d Tali fibromuskular dari kornu uterus melalui kanalis inguinalis ke labium mayus; sisa gubernakulum bagian bawah. Membantu mempertahankan posisi antefleksi uterus.
k Nyeri ligamen rotundum (tarikan di perut bawah atau selangkangan) sering pada kehamilan trimester kedua. Sebagian limfe fundus uteri mengalir di sepanjang ligamen ini ke KGB inguinal superfisial.
@Cardinal ligament || Cardinal ligament of uterus
id Lig. kardinale (Mackenrodt)
d Penebalan fasia endopelvik dari serviks dan forniks lateral vagina ke dinding lateral pelvis; penyangga utama uterus. Dilalui a. dan v. uterina.
k Kelemahan lig. kardinale dan uterosakral menyebabkan prolaps uteri. Dipotong pada histerektomi radikal kanker serviks.
@Uterosacral ligament
id Lig. uterosakral
d Pita jaringan ikat dari serviks posterior ke fasia di depan sakrum yang membentuk tepi kantong Douglas dan menahan serviks ke belakang.
k Nodul endometriosis sering teraba di ligamen ini (dispareunia dalam, nyeri haid berat). Dipakai untuk suspensi puncak vagina pada operasi prolaps.
@Uterovesical pouch
id Excavatio vesicouterina (kantong vesikouterina)
d Ceruk peritoneum yang dangkal di antara permukaan anterior uterus dan kandung kemih.
k Peritoneumnya dibuka untuk mendorong kandung kemih ke bawah pada seksio sesarea segmen bawah dan histerektomi.
@Uterus
id Uterus (rahim)
aw rahim, peranakan
d Organ otot polos berongga berbentuk buah pir terbalik (±7–8 cm pada nulipara) di antara kandung kemih dan rektum, umumnya antefleksi-antiversi. Terdiri atas fundus, korpus, isthmus, dan serviks; dindingnya berlapis endometrium, miometrium, dan perimetrium.
k Tempat implantasi dan tumbuh kembang janin. Kelainan tersering: mioma uteri, adenomiosis, perdarahan uterus abnormal, kanker endometrium dan serviks, serta prolaps.
@Body of uterus
id Korpus uteri (badan rahim)
aw badan rahim
d Bagian utama uterus di atas isthmus, berdinding otot polos tebal (miometrium) dengan rongga berlapis endometrium yang meluruh setiap menstruasi dan menjadi tempat implantasi embrio.
k Mioma uteri paling sering di korpus; perdarahan uterus abnormal; kanker endometrium — perdarahan pascamenopause harus selalu dievaluasi.
@Fundus of uterus
id Fundus uteri
d Bagian uterus berbentuk kubah di atas muara kedua tuba uterina.
k Tinggi fundus uteri diukur pada pemeriksaan kehamilan (Leopold I dan pita ukur) untuk menilai usia kehamilan dan pertumbuhan janin; sekitar minggu ke-20 fundus teraba setinggi pusar.
@Cornua
id Kornu uteri (sudut rahim)
d Sudut superolateral uterus tempat tuba uterina bermuara (pars intramural) dan tempat melekatnya lig. ovarii proprium serta lig. teres uteri.
k Kehamilan kornual/interstisial berisiko ruptur dengan perdarahan hebat karena dikelilingi miometrium yang kaya pembuluh.
@Anterior wall of uterus
id Dinding anterior uterus
d Dinding uterus yang menghadap kandung kemih; tersusun atas endometrium, miometrium, dan perimetrium (serosa).
k Lokasi plasenta (anterior/posterior) dicatat pada USG kehamilan; insisi seksio klasik memotong dinding anterior korpus.
@Posterior wall of uterus
id Dinding posterior uterus
d Dinding uterus yang menghadap rektum dan kantong Douglas; tersusun atas endometrium, miometrium, dan perimetrium.
k Endometriosis dan perlengketan sering melibatkan permukaan posterior uterus dan kantong Douglas.
@Lower uterine segment
id Segmen bawah rahim (isthmus uteri)
d Bagian uterus yang sempit di antara korpus dan serviks. Pada kehamilan lanjut meregang dan menipis membentuk segmen bawah rahim.
k Insisi melintang seksio sesarea dibuat di sini karena perdarahan lebih sedikit dan risiko ruptur pada kehamilan berikutnya lebih rendah daripada insisi klasik. Plasenta previa berimplantasi di daerah ini.
@Uterine cervix
id Serviks uteri (leher rahim)
aw leher rahim, mulut rahim
d Bagian bawah uterus yang berbentuk silinder dan menonjol ke vagina; kanalis servikalis menghubungkan rongga uterus dan vagina melalui ostium internum dan eksternum.
k Kanker serviks (terkait HPV) dapat dicegah dengan vaksinasi HPV dan skrining (IVA, Pap smear, tes HPV). Pembukaan (dilatasi) serviks dinilai pada persalinan.
@Internal cervical os
id Ostium uteri internum (mulut rahim dalam)
d Batas atas kanalis servikalis, peralihan ke rongga korpus uteri setinggi isthmus.
k Inkompetensi serviks (ostium internum membuka tanpa kontraksi) dapat menyebabkan keguguran trimester kedua; ditangani dengan serklase.
@External cervical os
id Ostium uteri eksternum (mulut rahim luar)
d Muara kanalis servikalis ke vagina; bulat kecil pada nulipara dan menjadi celah melintang setelah persalinan pervaginam.
k Zona transformasi di sekitarnya adalah tempat utama displasia dan kanker serviks — area yang dinilai pada IVA dan Pap smear.
@Cervicovaginal junction
id Peralihan serviks–vagina (forniks)
d Tempat serviks menembus dinding atas vagina sehingga terbentuk forniks vagina (anterior, posterior, lateral) di sekelilingnya.
k Forniks posterior berbatasan langsung dengan kantong Douglas — jalur kuldosentesis.
@Vagina
id Vagina (liang senggama)
aw liang senggama, jalan lahir
d Saluran fibromuskular elastis dari vestibulum ke serviks yang berjalan ke atas-belakang; dinding anterior berbatasan dengan kandung kemih dan uretra, dinding posterior dengan rektum.
k Jalan lahir; diperiksa dengan spekulum. Fistula vesikovaginal/rektovaginal dapat terjadi setelah persalinan macet yang lama. Vaginitis bakterial, kandidiasis, trikomoniasis.
@Fallopian tube || Uterine tube
id Tuba uterina (tuba Falopii)
aw saluran telur
d Saluran ±10 cm dari kornu uterus ke ovarium, terdiri atas pars intramural, isthmus, ampula, dan infundibulum berfimbria; silia dan kontraksi ototnya mengantar oosit dan embrio ke uterus.
k Kehamilan ektopik, salpingitis/PID dan infertilitas akibat sumbatan tuba; tubektomi sebagai kontrasepsi mantap.
@Abdominal ostium of uterine tube
id Ostium abdominale tubae uterinae
d Muara tuba ke rongga peritoneum di ujung infundibulum, dikelilingi fimbria; jalan masuk oosit ke tuba.
k Hubungan langsung saluran genital dengan rongga peritoneum menjelaskan mengapa infeksi menular seksual dapat berlanjut menjadi peritonitis atau abses tubo-ovarium (PID).
@Infundibulum of uterine tube
id Infundibulum tuba uterina
d Bagian tuba paling lateral berbentuk corong yang bermuara ke rongga peritoneum dan dikelilingi fimbria.
@Fimbria of uterine tube
id Fimbria tuba uterina
d Juluran mirip jari di tepi infundibulum yang menyapu permukaan ovarium untuk menangkap oosit saat ovulasi; salah satunya (fimbria ovarika) melekat ke ovarium.
k Banyak kanker ovarium serosa derajat tinggi diduga berasal dari epitel fimbria — salah satu dasar salpingektomi oportunistik.
@Ampulla of uterine tube
id Ampulla tuba uterina
d Bagian tuba terpanjang dan terlebar dengan lipatan mukosa kompleks; tempat fertilisasi biasanya terjadi.
k Lokasi tersering kehamilan ektopik terganggu (KET): nyeri perut, perdarahan pervaginam, hingga syok bila ruptur.
@Isthmus of uterine tube
id Isthmus tuba uterina
d Bagian tuba yang sempit dan berdinding otot tebal di dekat uterus.
k Lokasi tubektomi (mis. metode Pomeroy); kehamilan ektopik di isthmus cenderung ruptur lebih dini.
@Mammary gland || Breast
id Glandula mammaria (payudara)
aw payudara, buah dada
d Kelenjar keringat termodifikasi di atas m. pektoralis mayor (setinggi kosta II–VI) yang terdiri atas lobus kelenjar, duktus laktiferus, dan jaringan lemak, disangga ligamen Cooper; menjulur ke aksila sebagai ekor Spence.
k Kuadran lateral atas paling banyak berisi kelenjar sehingga paling sering menjadi lokasi kanker. Deteksi dini: SADARI, SADANIS, USG, dan mamografi. Mastitis dan abses saat menyusui.
@Nipple
id Papilla mammae (puting susu)
aw puting
d Tonjolan di pusat areola tempat bermuaranya duktus laktiferus dari lobus-lobus kelenjar; berisi otot polos yang membuatnya tegak.
k Retraksi puting yang baru muncul atau keluarnya cairan berdarah perlu dievaluasi untuk keganasan; penyakit Paget puting. Puting lecet sering pada awal menyusui akibat perlekatan yang kurang tepat.
@Female areola
id Areola mammae
aw lingkaran gelap di sekitar puting
d Kulit berpigmen di sekitar puting dengan kelenjar areola (Montgomery) yang melumasi dan melindungi puting saat menyusui.
k Areola menggelap selama kehamilan. Perlekatan bayi yang baik mencakup sebagian besar areola, bukan hanya puting.
@Areolar tubercle
id Tuberkel areola (Montgomery)
d Tonjolan kecil di areola dari muara kelenjar areola yang membesar selama kehamilan dan menyusui.
k Normal dan sering dikira benjolan; sesekali tersumbat membentuk kista kecil.
@Lactiferous sinus
id Sinus laktiferus
d Pelebaran duktus laktiferus di bawah areola sebelum bermuara di puting (pada USG modern sering tampak hanya sebagai duktus yang melebar saat menyusui).
k Lokasi tersering papiloma intraduktal — keluarnya cairan berdarah dari satu duktus.
@Main lactiferous duct
id Duktus laktiferus
d Saluran yang mengalirkan ASI dari setiap lobus kelenjar mammae ke puting.
k Ektasia duktus di sekitar menopause; sumbatan duktus saat menyusui dapat berlanjut menjadi mastitis.
@Mammary lobe
id Lobus kelenjar mammae
aw kelenjar susu
d Unit kelenjar payudara yang tersusun dari lobulus penghasil ASI (alveoli) dan bermuara melalui satu duktus laktiferus. Berkembang saat pubertas dan kehamilan di bawah pengaruh estrogen, progesteron, dan prolaktin.
k Sebagian besar kanker payudara berasal dari unit duktus-lobulus terminal; benjolan, perubahan kulit, atau KGB aksila membesar perlu diperiksa. Tumor jinak tersering pada perempuan muda: fibroadenoma.
@Interlobar adipose tissue of mammary gland
id Jaringan lemak payudara
d Lemak di antara dan di sekitar lobus kelenjar yang menentukan sebagian besar ukuran dan bentuk payudara.
k Proporsi lemak terhadap jaringan kelenjar (densitas payudara) memengaruhi kepekaan mamografi; nekrosis lemak pascatrauma dapat menyerupai tumor.
@Suspensory ligament of breast
id Lig. suspensorium mammae (Cooper)
d Pita jaringan ikat dari kulit ke fasia pektoralis yang menyangga payudara dan membatasi lobus-lobus.
k Tarikan ligamen Cooper oleh tumor menimbulkan lekukan kulit (dimpling) — tanda klinis kanker payudara (peau d'orange berbeda: akibat sumbatan limfe kulit).
@Placenta
id Plasenta (ari-ari)
aw ari-ari, uri
d Organ pertukaran zat antara ibu dan janin yang menempel di dinding uterus: oksigen, nutrien, dan antibodi IgG berpindah ke janin, sedangkan CO₂ dan sisa metabolisme ke ibu; juga menghasilkan hCG, progesteron, dan estrogen. Pada model ini hanya bagian plasenta, tali pusat, dan amnion yang ditampilkan (tanpa janin).
k Plasenta previa (perdarahan tanpa nyeri), solusio plasenta (perdarahan dengan nyeri dan uterus tegang), plasenta akreta, serta sisa plasenta penyebab perdarahan pascapersalinan.
@Amnion
id Amnion (selaput ketuban)
aw selaput ketuban
d Membran janin terdalam yang membungkus rongga amnion berisi cairan ketuban; melindungi janin dari benturan, memberi ruang gerak, dan membantu perkembangan paru serta otot-rangka.
k Ketuban pecah dini (KPD) meningkatkan risiko infeksi dan persalinan prematur; volume cairan ketuban dinilai dengan USG (oligohidramnion/polihidramnion).
@Chorionic plate
id Lempeng korionik plasenta (sisi janin)
d Permukaan plasenta yang menghadap janin dan dilapisi amnion; tempat pembuluh tali pusat bercabang sebelum masuk ke vili.
@Basal plate
id Lempeng basal plasenta (sisi ibu)
d Permukaan plasenta yang melekat ke dinding uterus (desidua basalis); arteri spiralis ibu bermuara ke ruang intervili di sini.
k Perlekatan abnormal (plasenta akreta/inkreta/perkreta), terutama pada bekas seksio, menyebabkan perdarahan pascapersalinan masif. Solusio plasenta = lepasnya plasenta sebelum janin lahir.
@Placenta vessels
id Pembuluh korionik plasenta
d Cabang a. dan v. umbilikalis yang menyebar di permukaan plasenta sisi janin lalu masuk ke vili korialis; darah janin bertukar zat dengan darah ibu tanpa bercampur.
k Vasa previa — pembuluh janin melintas di atas ostium serviks — berbahaya karena perdarahannya berasal dari janin.
@Umbilical cord || Umbilical
id Tali pusat (funikulus umbilikalis)
aw tali pusar
d Penghubung janin dan plasenta (rata-rata ±50–60 cm) berisi dua arteri dan satu vena umbilikalis yang dilindungi jeli Wharton.
k Tali pusat menumbung dan lilitan tali pusat dapat mengganggu aliran darah janin; arteri umbilikalis tunggal terkait kelainan bawaan. Perawatan tali pusat bersih dan kering mencegah infeksi neonatal.
@Umbilical artery
id A. umbilikalis
d Dua arteri di tali pusat yang membawa darah miskin oksigen dari janin (cabang a. iliaka interna janin) ke plasenta.
k Velosimetri Doppler a. umbilikalis menilai fungsi plasenta pada pertumbuhan janin terhambat. Setelah lahir menjadi lig. umbilikale mediale.
@Umbilical vein
id V. umbilikalis
d Satu vena di tali pusat yang membawa darah kaya oksigen dan nutrien dari plasenta ke janin, sebagian melalui duktus venosus langsung ke v. kava inferior.
k Dipakai sebagai akses vena darurat neonatus (kateter vena umbilikal). Setelah lahir menjadi lig. teres hepatis.
@Skin of body
id Kulit tubuh
aw kulit
d Organ pembungkus tubuh (epidermis dan dermis) yang melindungi dari mikroba dan kehilangan cairan, mengatur suhu, dan berfungsi sebagai organ peraba. Pada model ini kulit tampil sebagai satu permukaan.
k Luas permukaan kulit menjadi dasar perhitungan luas luka bakar dan dosis berbasis luas permukaan tubuh.
@Outer cortex of kidney || Cortex of kidney
id Korteks ginjal
d Lapisan luar ginjal berisi glomerulus, kapsula Bowman, dan tubulus kontortus; menjulur di antara piramida sebagai kolumna renalis.
k Korteks yang menipis pada USG menandakan penyakit ginjal kronik; nekrosis korteks dapat terjadi pada syok berat atau komplikasi obstetri.
@Kidney capsule
id Kapsula fibrosa ginjal
d Selubung jaringan ikat tipis dan kuat yang membungkus permukaan ginjal.
k Regangan kapsul (pielonefritis, obstruksi) menimbulkan nyeri pinggang dan nyeri ketok sudut kostovertebra; hematoma subkapsular pada trauma.
@Hilum of kidney
id Hilum renale
d Celah di tepi medial ginjal tempat masuk-keluarnya v. renalis, a. renalis, dan pelvis renalis (urutan depan ke belakang: vena, arteri, pelvis).
@Renal column
id Kolumna renalis (Bertin)
d Juluran korteks di antara piramida ginjal yang dilalui a. dan v. interlobaris.
k Kolumna Bertin yang besar dapat menyerupai tumor pada USG (pseudotumor).
@Renal pyramid
id Piramida ginjal
aw medula ginjal
d Bagian medula ginjal berbentuk kerucut berisi lengkung Henle dan duktus koligentes; puncaknya (papila) menghadap kaliks minor. Tiap ginjal memiliki sekitar 8–18 piramida.
k Nekrosis papila (diabetes, penyalahgunaan analgesik, penyakit sel sabit); nefrokalsinosis medula.
@Renal papilla
id Papila renalis
d Puncak piramida ginjal tempat duktus papilaris mengalirkan urin ke kaliks minor.
k Jaringan papila yang mengelupas (nekrosis papila) dapat menyumbat ureter dan menimbulkan kolik.
@Minor calyx || Kidney calyx || Renal calyx
id Kaliks minor
d Corong kecil yang menampung urin dari satu atau beberapa papila; beberapa kaliks minor bergabung menjadi kaliks mayor.
k Batu ginjal sering terbentuk di kaliks; pelebaran kaliks (hidronefrosis) terlihat pada USG.
@Major calyx
id Kaliks mayor
d Gabungan beberapa kaliks minor (umumnya 2–3 kaliks mayor per ginjal) yang bermuara ke pelvis renalis.
k Batu staghorn dapat mengisi pelvis hingga kaliks.
@Ureteral orifice
id Ostium ureteris
d Muara ureter berbentuk celah di sudut posterolateral trigonum; jalur miring ureter di dalam dinding kandung kemih berfungsi sebagai katup antirefluks.
k Refluks vesikoureter (sering pada anak) meningkatkan risiko pielonefritis; batu ureter sering tersangkut di taut ureterovesika.
@Trigone of urinary bladder
id Trigonum vesicae
d Daerah segitiga licin di dasar kandung kemih di antara kedua ostium ureter dan ostium uretra internum.
k Iritasi trigonum (infeksi, batu) menimbulkan rasa ingin berkemih terus-menerus.
@Fundus of urinary bladder
id Fundus vesicae (dasar kandung kemih)
d Bagian posteroinferior kandung kemih; pada perempuan berbatasan dengan serviks dan dinding anterior vagina.
k Sistokel (kandung kemih menonjol ke dinding anterior vagina) pada prolaps organ panggul.
@Urinary bladder neck smooth muscle
id Leher kandung kemih (otot polos)
d Bagian kandung kemih yang menyempit ke uretra; otot polosnya ikut menjaga kontinensia.
k Inkontinensia urin tekanan pada perempuan berkaitan dengan lemahnya penyangga leher kandung kemih dan uretra, sering setelah persalinan.
@Capsule of the liver
id Kapsula Glisson (tunika fibrosa hati)
d Selubung jaringan ikat tipis yang membungkus hati dan ikut masuk ke porta hepatis bersama cabang pembuluh dan saluran empedu.
k Parenkim hati tidak peka nyeri; nyeri kanan atas pada hepatitis atau kongesti hati timbul karena kapsul teregang.
@Diaphragmatic surface of liver
id Facies diaphragmatica hepatis
d Permukaan hati yang cembung menghadap diafragma; sebagian besar dilapisi peritoneum kecuali area nuda.
k Abses hati atau cairan subfrenik dapat mengiritasi diafragma sehingga nyeri dialihkan ke bahu kanan.
@Bare area of liver
id Area nuda hepatis
d Bagian posterior hati yang tidak dilapisi peritoneum dan langsung melekat ke diafragma, dibatasi ligamen koronarius.
k Karena tidak berperitoneum, proses di sini dapat menyebar ke retroperitoneum atau menembus diafragma ke rongga toraks.
@Caudate lobe of liver
id Lobus kaudatus hati (segmen I)
d Lobus kecil di permukaan posterior hati di antara v. kava inferior dan fisura lig. venosum; vena-venanya bermuara langsung ke v. kava inferior.
k Relatif membesar pada sindrom Budd-Chiari dan sirosis karena drainase venanya terpisah.
@Quadrate lobe of liver
id Lobus kuadratus hati (segmen IVb)
d Bagian inferior lobus kiri medial di antara kandung empedu dan fisura lig. teres.
@Porta hepatis
id Porta hepatis
d Celah melintang di permukaan viseral hati tempat masuknya v. porta dan a. hepatika serta keluarnya duktus hepatikus.
k Tumor Klatskin berada di pertemuan duktus hepatikus di sini; trias porta dijepit pada manuver Pringle.
@Coronary ligament of liver
id Lig. coronarium hepatis
d Lipatan peritoneum dari hati ke diafragma yang membatasi area nuda; kedua ujungnya membentuk lig. triangulare kanan dan kiri.
@Triangular ligament of liver
id Lig. triangulare hepatis
d Ujung lateral ligamen koronarius (kanan dan kiri) yang menambatkan hati ke diafragma.
k Dipotong untuk memobilisasi hati saat operasi.
@Falciform ligament
id Lig. falciforme hepatis
d Lipatan peritoneum berbentuk sabit dari hati ke dinding perut depan dan diafragma; tepi bebasnya berisi lig. teres hepatis.
k Pada hipertensi porta, v. paraumbilikalis di dalamnya melebar (kaput medusa).
@Round ligament of liver
id Lig. teres hepatis
d Sisa v. umbilikalis janin di tepi bebas lig. falciforme dari umbilikus ke hati.
k Pada hipertensi porta, v. paraumbilikalis di sepanjangnya dapat terbuka kembali.
@Ligamentum venosum
id Lig. venosum
d Sisa duktus venosus janin (pintasan darah v. umbilikalis ke v. kava inferior) di fisura antara lobus kaudatus dan lobus kiri.
@Hepatoduodenal ligament
id Lig. hepatoduodenale
d Tepi kanan omentum minus yang membungkus duktus koledokus (kanan), a. hepatika propria (kiri), dan v. porta (belakang); di belakangnya terdapat foramen epiploikum (Winslow).
k Manuver Pringle: ligamen ini dijepit untuk mengendalikan sementara perdarahan dari hati.
@Common hepatic duct
id Duktus hepatikus komunis
d Gabungan duktus hepatikus kanan dan kiri di porta hepatis; bersatu dengan duktus sistikus membentuk duktus koledokus.
k Salah satu batas segitiga Calot yang harus dikenali pada kolesistektomi untuk mencegah cedera saluran empedu.
@Hepatic duct
id Duktus hepatikus
d Saluran empedu yang mengalirkan empedu dari belahan hati kanan atau kiri ke duktus hepatikus komunis.
@Cystic duct
id Duktus sistikus
d Saluran dari leher kandung empedu ke duktus hepatikus komunis; mukosanya berlipat spiral (katup Heister).
k Batu yang tersangkut menyebabkan kolesistitis akut; diklip dan dipotong pada kolesistektomi setelah 'critical view of safety'.
@Hepatopancreatic ampulla
id Ampulla hepatopankreatika (Vater)
d Pertemuan duktus koledokus dan duktus pankreatikus di dinding duodenum desendens yang bermuara di papila duodeni mayor.
k Batu atau tumor di ampula menyumbat aliran empedu dan getah pankreas (ikterus dan pankreatitis); dijangkau lewat ERCP.
@Sphincter of hepatopancreatic ampulla
id Sfingter Oddi
d Otot polos di ampula yang mengatur aliran empedu dan getah pankreas ke duodenum.
k Dipotong (sfingterotomi) saat ERCP untuk mengeluarkan batu saluran empedu.
@Head of pancreas
id Kaput pankreas
d Bagian pankreas terlebar di dalam lengkung C duodenum; duktus koledokus berjalan di belakang atau di dalamnya.
k Kanker kaput pankreas menekan duktus koledokus → ikterus obstruktif tanpa nyeri dengan kandung empedu teraba (tanda Courvoisier).
@Uncinate process of pancreas
id Prosesus unsinatus pankreas
d Juluran kaput pankreas ke kiri, di belakang a. dan v. mesenterika superior.
@Neck of pancreas
id Kolum pankreas
d Bagian sempit pankreas di depan pertemuan v. mesenterika superior dan v. splenika (awal v. porta).
@Body of pancreas
id Korpus pankreas
d Bagian tengah pankreas yang melintang di depan aorta dan vertebra L1–L2.
k Trauma tumpul perut (misalnya stang sepeda) dapat menekan pankreas ke tulang belakang; nyeri pankreatitis khas menjalar ke punggung.
@Tail of pancreas
id Kauda pankreas
d Ujung kiri pankreas yang mencapai hilum limpa di dalam lig. splenorenale; pulau Langerhans paling padat di bagian ini.
k Berisiko cedera saat splenektomi sehingga dapat timbul fistula pankreas.
@Duodenal ampulla
id Ampula (bulbus) duodeni
d Bagian awal duodenum superior yang melebar dan berdinding licin tepat setelah pilorus.
k Lokasi tersering ulkus duodenum.
@Superior part of duodenum
id Duodenum pars superior (D1)
d Bagian pertama duodenum (±5 cm) setinggi L1, berawal dari pilorus.
k Ulkus di dinding posterior dapat mengerosi a. gastroduodenalis sehingga terjadi perdarahan hebat.
@Descending part of duodenum
id Duodenum pars desendens (D2)
d Bagian kedua yang turun di kanan L1–L3; menerima duktus koledokus dan duktus pankreatikus di papila duodeni mayor.
@Horizontal part of duodenum
id Duodenum pars horizontalis (D3)
d Bagian ketiga yang melintang di depan aorta dan v. kava inferior, di belakang a. dan v. mesenterika superior.
k Dapat terjepit antara a. mesenterika superior dan aorta (sindrom a. mesenterika superior) setelah penurunan berat badan drastis.
@Ascending part of duodenum
id Duodenum pars asendens (D4)
d Bagian keempat yang naik ke fleksura duodenojejunalis yang digantung lig. Treitz.
k Lig. Treitz menjadi batas perdarahan saluran cerna atas dan bawah.
@Caecum
id Sekum (usus buntu besar)
d Kantong buntu awal usus besar di fossa iliaka kanan, di bawah muara ileum; tempat melekatnya apendiks.
k Diameternya yang besar membuat sekum paling rawan perforasi pada obstruksi kolon distal; volvulus sekum.
@Ileocecal valve
id Katup ileosekal (papila ilealis)
d Lipatan di muara ileum ke sekum yang membatasi aliran balik isi usus besar ke ileum.
k Katup yang kompeten menyebabkan obstruksi loop tertutup pada sumbatan kolon distal.
@Ileum
id Ileum (usus penyerapan)
d Tiga perlima distal usus halus, terutama di perut kanan bawah; dindingnya lebih tipis dengan plak Peyer. Menyerap vitamin B12 dan garam empedu.
k Penyakit Crohn sering di ileum terminal; reseksi ileum → defisiensi B12 dan diare garam empedu; divertikulum Meckel sekitar 60 cm dari katup ileosekal.
@Distal part of ileum
id Ileum terminal
d Bagian akhir ileum sebelum katup ileosekal; kaya plak Peyer dan tempat penyerapan vitamin B12–faktor intrinsik serta garam empedu.
k Lokasi khas penyakit Crohn dan demam tifoid (ulkus plak Peyer dengan risiko perforasi usus).
@Rectum
id Rektum
d Bagian akhir usus besar (±12–15 cm) dari setinggi S3 ke kanalis analis; menampung tinja sebelum defekasi.
k Colok dubur menilai massa, darah, dan tonus sfingter; kanker rektum.
@Hepatic flexure of colon
id Fleksura koli dekstra (hepatika)
d Lengkung kolon dari asendens ke transversum di bawah hati.
@Splenic flexure of colon
id Fleksura koli sinistra (splenika)
d Lengkung kolon dari transversum ke desendens di dekat limpa; letaknya lebih tinggi daripada fleksura kanan.
k Daerah aliran batas antara a. mesenterika superior dan inferior (titik Griffiths) — rawan kolitis iskemik.
@Diaphragmatic surface of spleen
id Facies diaphragmatica limpa
d Permukaan limpa yang cembung menghadap diafragma, di balik kosta IX–XI kiri.
k Fraktur kosta kiri bawah dapat merobek limpa; darah di bawah diafragma menimbulkan nyeri bahu kiri (tanda Kehr).
@Gastric surface of spleen
id Facies gastrica limpa
d Permukaan viseral limpa yang menghadap lambung.
@Renal surface of spleen
id Facies renalis limpa
d Permukaan viseral limpa yang menghadap ginjal kiri.
@Colic surface of spleen
id Facies colica limpa
d Permukaan limpa yang bersentuhan dengan fleksura koli kiri.
@Hilum of spleen
id Hilum limpa
d Celah di permukaan viseral limpa tempat masuknya a. splenika dan keluarnya v. splenika.
k Pembuluh hilum diikat pada splenektomi; kauda pankreas mencapai hilum sehingga dapat ikut cedera.
@Hepatic artery
id A. hepatika
d Cabang a. hepatika propria yang memperdarahi belahan hati kanan atau kiri.
k Variasi asal a. hepatika (dari a. mesenterika superior atau a. gastrika sinistra) penting pada operasi hati dan transplantasi.
@Hepatic artery proper
id A. hepatika propria
d Lanjutan a. hepatika komunis setelah percabangan a. gastroduodenalis; berjalan di lig. hepatoduodenale lalu bercabang kanan dan kiri.
k Memasok ±25% aliran darah hati tetapi sekitar separuh oksigennya; saluran empedu hanya mendapat darah arteri, sehingga trombosis a. hepatika pascatransplantasi merusak saluran empedu.
@Anterior segmental right hepatic artery
id Cabang segmental anterior a. hepatika kanan
d Cabang a. hepatika kanan untuk sektor anterior hati kanan (segmen V dan VIII).
@Posterior segmental right hepatic artery
id Cabang segmental posterior a. hepatika kanan
d Cabang a. hepatika kanan untuk sektor posterior hati kanan (segmen VI dan VII).
@Middle hepatic artery branch of hepatic artery
id A. hepatika media (cabang segmen IV)
d Cabang a. hepatika, umumnya dari a. hepatika kiri, yang memperdarahi segmen IV (lobus kuadratus).
@Cystic artery
id A. sistika
d Cabang a. hepatika kanan yang memperdarahi kandung empedu, biasanya berjalan di segitiga Calot.
k Diidentifikasi, diklip, dan dipotong pada kolesistektomi; variasi asalnya sering.
@Cystic vein
id V. sistika
d Vena kecil kandung empedu yang bermuara langsung ke parenkim hati atau ke v. porta.
@Hepatic vein
id V. hepatika
d Vena yang mengalirkan darah dari hati langsung ke v. kava inferior; tiga vena utama (kanan, tengah, kiri) berjalan di antara sektor hati.
k Sumbatan v. hepatika (sindrom Budd-Chiari) → hepatomegali nyeri dan asites.
@Middle hepatic vein
id V. hepatika media
d Vena di bidang antara belahan hati kanan dan kiri (garis Cantlie) yang bermuara ke v. kava inferior.
k Patokan pemisah hati kanan-kiri pada reseksi dan donor hati hidup.
@Branch of portal vein
id Cabang v. porta
d Percabangan v. porta di porta hepatis yang membawa darah kaya nutrien dari usus ke belahan hati kanan atau kiri.
@Colic artery
id A. kolika
d Cabang a. mesenterika superior (kanan) atau inferior (kiri) yang memperdarahi kolon asendens atau desendens.
@Colic vein
id V. kolika
d Vena kolon asendens (ke v. mesenterika superior) atau desendens (ke v. mesenterika inferior).
@Middle colic vein
id V. kolika media
d Vena dari kolon transversum yang bermuara ke v. mesenterika superior.
@Marginal colic artery
id A. marginalis koli (Drummond)
d Arkade arteri di sepanjang tepi mesenterik kolon yang menghubungkan cabang a. mesenterika superior dan inferior.
k Menjadi jalur kolateral saat salah satu arteri mesenterika tersumbat; dipertahankan saat reseksi kolon.
@Ileocolic vein
id V. ileokolika
d Vena dari ileum terminal, sekum, dan apendiks yang bermuara ke v. mesenterika superior.
@Inferior pancreaticoduodenal vein
id V. pankreatikoduodenalis inferior
d Vena dari kaput pankreas dan duodenum yang bermuara ke v. mesenterika superior.
@Sigmoid artery
id A. sigmoidea
d Cabang a. mesenterika inferior (biasanya 2–4) yang memperdarahi kolon sigmoid.
@Sigmoid vein
id V. sigmoidea
d Vena kolon sigmoid yang bermuara ke v. mesenterika inferior.
@Superior rectal artery
id A. rektalis superior
d Lanjutan a. mesenterika inferior yang memperdarahi rektum bagian atas.
k Diikat pada reseksi rektum; beranastomosis dengan a. rektalis media dan inferior.
@Inferior rectal vein
id V. rektalis inferior
d Vena dari kanalis analis bagian bawah yang mengalir ke v. pudenda interna (sistem kava).
k Salah satu anastomosis porto-kaval: pada hipertensi porta dapat timbul varises anorektal (berbeda dengan hemoroid).
@Middle rectal vein
id V. rektalis media
d Vena dari rektum bagian bawah ke v. iliaka interna (sistem kava).
@Median sacral vein
id V. sakralis mediana
d Vena di permukaan depan sakrum yang bermuara ke v. iliaka komunis kiri.
k Sumber perdarahan presakral yang sulit dikendalikan saat diseksi rektum.
@Uterine artery
id A. uterina
d Cabang a. iliaka interna yang berjalan di dasar lig. latum, menyilang di atas ureter ±2 cm lateral serviks, lalu naik berkelok di sisi uterus dan beranastomosis dengan a. ovarika.
k Diikat pada histerektomi — ureter di bawahnya rawan ikut terpotong ("air di bawah jembatan"). Embolisasi a. uterina untuk mioma atau perdarahan pascapersalinan.
@Uterine vein
id V. uterina
d Pleksus vena di sisi uterus yang bermuara ke v. iliaka interna.
@Renal artery
id A. renalis
d Cabang lateral aorta abdominalis setinggi L1–L2; a. renalis kanan lebih panjang dan berjalan di belakang v. kava inferior. Kedua ginjal menerima ±20–25% curah jantung.
k Stenosis a. renalis (aterosklerosis; displasia fibromuskular pada perempuan muda) → hipertensi renovaskular.
@Renal vein
id V. renalis
d Vena dari hilum ginjal ke v. kava inferior; v. renalis kiri lebih panjang, melintas di depan aorta di bawah a. mesenterika superior, dan menerima v. ovarika kiri.
k Jepitan v. renalis kiri antara aorta dan a. mesenterika superior (sindrom nutcracker) dapat menyebabkan hematuria dan varises pelvis.
@Inferior vena cava || Vena cava
id V. kava inferior (VKI)
d Vena terbesar tubuh yang membawa darah dari tungkai, pelvis, dan perut (termasuk ginjal dan hati) ke atrium kanan; berjalan di sebelah kanan aorta.
k Uterus hamil menekan VKI saat ibu berbaring telentang → hipotensi; ibu dimiringkan ke kiri. Filter VKI dipakai untuk mencegah emboli paru pada kasus tertentu.
@Descending aorta
id Aorta desendens
d Bagian aorta yang turun dari ujung arkus di sisi kiri kolumna vertebralis (torakal), lalu melewati hiatus aortikus diafragma setinggi T12 menjadi aorta abdominalis.
k Diseksi aorta tipe B dan aneurisma aorta abdominalis; denyutnya teraba di atas pusar pada orang kurus.
@Common carotid artery plus branches || Common carotid artery
id A. karotis komunis (beserta cabang)
d Arteri utama leher yang naik di samping trakea dan bercabang menjadi a. karotis interna (otak) dan eksterna (wajah, leher) setinggi tepi atas kartilago tiroid; yang kiri berasal langsung dari arkus aorta.
k Stenosis bifurkasio karotis penyebab stroke iskemik; nadi karotis diraba saat resusitasi.
@Subclavian artery
id A. subklavia
d Arteri ke lengan dan sebagian otak (melalui a. vertebralis); yang kiri berasal langsung dari arkus aorta, yang kanan dari trunkus brakiosefalika.
k Stenosis proksimal dapat menimbulkan subclavian steal (pusing saat menggerakkan lengan); tekanan darah kedua lengan berbeda.
@Cardiac atrium || Cardiac chamber
id Atrium jantung
d Ruang penerima jantung: atrium kanan menerima darah vena sistemik (VKS, VKI, sinus koronarius), atrium kiri menerima darah kaya oksigen dari v. pulmonalis.
k Fibrilasi atrium (risiko stroke dari trombus di aurikula kiri); pembesaran atrium kiri pada stenosis mitral.
@Heart
id Jantung (cor)
aw jantung
d Pompa berotot empat ruang di mediastinum medius, sepertiganya di kanan garis tengah; sisi kanan memompa ke paru, sisi kiri ke seluruh tubuh, diatur sistem konduksi (nodus SA → AV → berkas His → Purkinje).
k Penyakit jantung koroner, gagal jantung, penyakit jantung rematik, dan penyakit jantung bawaan; batas jantung dinilai dengan perkusi dan foto toraks (CTR).
@Interventricular septum
id Septum interventrikulare
d Dinding otot (sebagian kecil membranosa) di antara ventrikel kanan dan kiri; dilalui berkas His dan cabang-cabangnya.
k Defek septum ventrikel (VSD) adalah penyakit jantung bawaan tersering; ruptur septum pascainfark; penebalan septum asimetris pada kardiomiopati hipertrofik.
@Mitral valve
id Katup mitral (bikuspid)
d Katup dua daun antara atrium dan ventrikel kiri, ditambatkan korda tendinea ke otot papilaris.
k Stenosis mitral akibat demam rematik (masih sering di Indonesia) dan regurgitasi mitral; didengar paling jelas di apeks (ICS V garis midklavikula kiri).
@Tricuspid valve
id Katup trikuspid
d Katup tiga daun antara atrium dan ventrikel kanan.
k Regurgitasi trikuspid pada hipertensi pulmonal; endokarditis trikuspid pada pengguna narkoba suntik; didengar di tepi kiri bawah sternum.
@Aortic valve
d Katup semilunar tiga daun antara ventrikel kiri dan aorta; di belakang daunnya terdapat sinus aorta tempat a. koronaria berasal.
k Stenosis aorta (degeneratif atau katup bikuspid bawaan) → angina, sinkop, sesak saat aktivitas; regurgitasi aorta. Didengar di ICS II parasternal kanan.
@Pulmonary valve
d Katup semilunar tiga daun antara ventrikel kanan dan trunkus pulmonalis.
k Stenosis pulmonal (termasuk pada tetralogi Fallot); didengar di ICS II parasternal kiri.
@Valve
id Katup jantung
d Empat katup (trikuspid, pulmonal, mitral, aorta) yang menjaga darah mengalir satu arah; bunyi jantung I dan II berasal dari penutupannya.
@Anterior papillary muscle of ventricle
id M. papillaris anterior
d Otot papilaris yang menambatkan daun katup atrioventrikular melalui korda tendinea agar tidak terbalik ke atrium saat sistol.
@Posterior papillary muscle of ventricle
id M. papillaris posterior
d Otot papilaris di dinding inferior ventrikel yang menambatkan daun katup atrioventrikular melalui korda tendinea.
@Septal papillary muscle of ventricle
id M. papillaris septalis
d Otot papilaris kecil di septum ventrikel kanan untuk daun septal katup trikuspid.
@Anterolateral head of lateral papillary muscle of ventricle
id Kepala anterolateral m. papillaris
d Bagian otot papilaris anterolateral ventrikel kiri; umumnya mendapat darah ganda (cabang LAD dan sirkumfleksa).
@Posteromedial head of posterior papillary muscle of ventricle
id Kepala posteromedial m. papillaris
d Bagian otot papilaris posteromedial ventrikel kiri yang umumnya hanya diperdarahi satu arteri (a. desendens posterior).
k Karena pasokan darahnya tunggal, otot ini lebih sering ruptur pada infark inferior → regurgitasi mitral akut.
@Papillary muscle of heart
id Otot papilaris jantung
d Tonjolan otot di dinding ventrikel yang terhubung ke daun katup melalui korda tendinea.
@Coronary artery || Arteries of heart
id A. koronaria
d Arteri pertama cabang aorta (dari sinus aorta) yang memperdarahi otot jantung; a. koronaria kiri bercabang menjadi LAD dan sirkumfleksa, a. koronaria kanan memperdarahi ventrikel kanan, dinding inferior, dan umumnya nodus SA serta AV.
k Aterosklerosis koroner → angina dan infark miokard; lokasi sumbatan ditentukan dari EKG dan angiografi.
@Circumflex branch of coronary artery
id Cabang sirkumfleksa (LCx) a. koronaria
d Berjalan di sulkus koroner kiri ke belakang; memperdarahi atrium kiri dan dinding lateral-posterior ventrikel kiri.
k Oklusi LCx → infark lateral (EKG I, aVL, V5–V6) yang perubahan EKG-nya sering samar.
@Diagonal branch of anterior descending branch of coronary artery
id Cabang diagonal r. interventrikularis anterior a. koronaria
d Cabang LAD yang menyilang permukaan anterolateral ventrikel kiri.
@Posterior descending branch of circumflex branch of coronary artery
id Cabang desendens posterior r. sirkumfleksa a. koronaria
d Pada pola dominan kiri, a. desendens posterior berasal dari sirkumfleksa dan memperdarahi sepertiga posterior septum serta dinding inferior.
@Posterior ventricular branch of circumflex coronary artery
id Cabang ventrikular posterior a. sirkumfleksa
d Cabang sirkumfleksa ke dinding posterior ventrikel kiri.
@Marginal branch of coronary artery
id Cabang marginal a. koronaria
d Cabang a. koronaria kanan (marginal akut) yang berjalan di tepi kanan jantung ke ventrikel kanan.
@Obtuse marginal artery
id Cabang marginal tumpul (obtusa) a. sirkumfleksa
d Cabang a. sirkumfleksa ke dinding lateral ventrikel kiri.
@Anterior cardiac vein
id V. kordis anterior
d Vena kecil di permukaan ventrikel kanan yang bermuara langsung ke atrium kanan.
@Small cardiac vein
id V. kordis parva
d Vena di sulkus koroner kanan yang bermuara ke sinus koronarius.
@Marginal vein
id V. marginalis jantung
d Vena di tepi jantung yang bermuara ke sinus koronarius atau v. kordis magna.
@Oblique vein of atrium
id V. obliqua atrium (Marshall)
d Vena kecil di dinding posterior atrium kiri yang bermuara ke sinus koronarius; sisa v. kava superior kiri janin.
k Dapat menjadi sumber pemicu fibrilasi atrium dan sasaran ablasi.
@Posterior vein of ventricle
id V. posterior ventrikel
d Vena di dinding inferior ventrikel kiri yang bermuara ke sinus koronarius.
@Cardiac vein || Veins of heart
id Vena jantung
d Vena-vena yang mengalirkan darah otot jantung, sebagian besar melalui sinus koronarius ke atrium kanan.
@Pulmonary artery
id A. pulmonalis
d Cabang trunkus pulmonalis yang membawa darah miskin oksigen ke paru kanan atau kiri.
k Emboli paru (sering dari trombosis vena dalam tungkai) menyumbat a. pulmonalis atau cabangnya; hipertensi pulmonal.
@Anterior descending branch of pulmonary artery
id Cabang desendens anterior a. pulmonalis
d Cabang a. pulmonalis ke segmen anterior lobus paru.
@Superior pulmonary vein
id V. pulmonalis superior
d Vena yang membawa darah kaya oksigen dari lobus atas (dan tengah, di kanan) ke atrium kiri.
k Muara v. pulmonalis adalah sumber pemicu tersering fibrilasi atrium — sasaran isolasi vena pulmonalis (ablasi).
@Inferior pulmonary vein
id V. pulmonalis inferior
d Vena yang membawa darah kaya oksigen dari lobus bawah paru ke atrium kiri.
@Pulmonary vein
id V. pulmonalis
d Empat vena (dua dari tiap paru) yang membawa darah kaya oksigen ke atrium kiri.
@Aqueous humor of eyeball
id Humor akuos (cairan bilik mata)
d Cairan jernih yang dihasilkan korpus siliaris, mengisi bilik mata depan dan belakang, memberi nutrisi kornea dan lensa, lalu dialirkan melalui anyaman trabekular ke kanal Schlemm.
k Hambatan aliran keluar menaikkan tekanan intraokular → glaukoma.
@Bulbar conjunctiva
id Konjungtiva bulbi
d Selaput lendir tipis transparan yang melapisi sklera bagian depan hingga limbus.
k Merah pada konjungtivitis; perdarahan subkonjungtiva; ikterus paling mudah terlihat di sini.
@Palpebral conjunctiva of lower eyelid
id Konjungtiva palpebra kelopak bawah
d Selaput lendir yang melapisi permukaan dalam kelopak mata bawah.
k Diperiksa untuk menilai anemia (konjungtiva pucat).
@Palpebral conjunctiva of upper eyelid || Palpebral conjunctiva
id Konjungtiva palpebra kelopak atas
d Selaput lendir yang melapisi permukaan dalam kelopak mata atas.
k Dibalik (eversi) untuk mencari benda asing dan menilai folikel/sikatriks trakoma.
@Choroid
id Koroid
d Lapisan pembuluh darah berpigmen di antara retina dan sklera yang memberi nutrisi lapisan luar retina.
k Melanoma koroid adalah tumor ganas intraokular primer tersering pada dewasa; koroiditis pada uveitis posterior.
@Ciliary body
id Korpus siliaris
d Cincin jaringan di antara iris dan koroid yang menghasilkan humor akuos dan berisi m. siliaris untuk akomodasi.
@Ciliary muscle
id M. siliaris
d Otot polos di korpus siliaris (parasimpatis, n. III) yang berkontraksi mengendurkan zonula sehingga lensa lebih cembung untuk melihat dekat (akomodasi).
k Lensa yang makin kaku seiring usia membuat akomodasi berkurang (presbiopia); obat sikloplegik melumpuhkan otot ini saat pemeriksaan refraksi anak.
@Ciliary processes
id Prosesus siliaris
d Lipatan-lipatan korpus siliaris yang epitelnya menyekresi humor akuos dan menjadi tempat melekatnya serabut zonula.
k Sasaran obat glaukoma yang menekan produksi akuos (penghambat karbonat anhidrase, penyekat beta).
@Corneoscleral junction
id Limbus kornea
d Batas kornea dan sklera yang mengandung sel punca epitel kornea dan jalur keluar humor akuos.
k Injeksi siliar (merah melingkar di sekitar limbus) menandakan radang intraokular atau glaukoma akut, berbeda dengan konjungtivitis.
@Eye trabecular meshwork
id Anyaman trabekular
d Jaringan berpori di sudut bilik mata depan yang menyaring humor akuos menuju kanal Schlemm.
k Hambatan di sini → glaukoma sudut terbuka; trabekuloplasti laser untuk melancarkan aliran.
@Scleral venous sinus
id Kanal Schlemm (sinus venosus sklera)
d Saluran melingkar di limbus yang menampung humor akuos dari anyaman trabekular lalu mengalirkannya ke vena episklera.
@Suspensory ligament of lens
id Zonula siliaris (Zinn)
d Serabut halus yang menggantung lensa pada korpus siliaris.
k Lemah atau putus pada sindrom Marfan dan trauma → lensa bergeser (ektopia lentis).
@Fovea centralis
id Fovea sentralis
d Lekukan di tengah makula yang hanya berisi sel kerucut rapat — titik penglihatan paling tajam.
@Macula lutea
id Makula lutea (bintik kuning)
d Daerah retina di temporal diskus optikus yang kaya pigmen xantofil dan sel kerucut untuk penglihatan sentral dan warna.
k Degenerasi makula terkait usia dan edema makula diabetik menurunkan penglihatan sentral; cherry-red spot pada oklusi a. sentralis retina.
@Optic disc
id Diskus optikus (papil saraf optik)
d Tempat serabut saraf retina keluar menjadi n. optikus dan pembuluh sentral retina masuk; tanpa fotoreseptor (bintik buta).
k Papiledema menandakan peningkatan tekanan intrakranial; cupping diskus pada glaukoma — dinilai dengan funduskopi.
@Ora serrata
id Ora serrata
d Tepi depan retina yang bergerigi, peralihan retina optik ke epitel korpus siliaris.
k Robekan retina perifer di dekatnya dapat memicu ablasio retina.
@Pupil
id Pupil (anak mata)
d Lubang di tengah iris yang ukurannya diatur m. sfingter pupil (parasimpatis) dan m. dilator pupil (simpatis).
k Refleks cahaya; anisokoria pada lesi n. III atau sindrom Horner; pupil pinpoint pada intoksikasi opioid.
@Central retinal vein
id V. sentralis retina
d Vena yang mengalirkan darah retina keluar melalui diskus optikus dan n. optikus.
k Oklusi v. sentralis retina → perdarahan retina luas pada funduskopi.
@Long posterior ciliary artery
id A. siliaris posterior longa
d Cabang a. oftalmika yang menembus sklera di dekat n. optikus untuk memperdarahi korpus siliaris dan iris.
@Ophthalmic vein
id V. oftalmika
d Vena orbita yang bermuara ke sinus kavernosus.
k Jalur penyebaran infeksi dari wajah (segitiga bahaya) ke sinus kavernosus.
@Optic radiation
id Radiasio optika
d Serabut dari korpus genikulatum lateral ke korteks visual primer; serabut bawah melengkung ke depan di lobus temporal (lengkung Meyer).
k Lesi lengkung Meyer → kuadranopia homonim atas kontralateral.
@Eye || Eyes
id Bola mata (bulbus oculi)
aw mata
d Organ penglihatan berlapis tiga (sklera–kornea, uvea, retina) berisi humor akuos, lensa, dan badan kaca; enam otot ekstraokular menggerakkannya.
k Pemeriksaan visus, refleks pupil, gerak bola mata, dan funduskopi adalah bagian dasar pemeriksaan neurologis.
@Amygdalohippocampal area
id Area amigdalohipokampal
d Zona peralihan antara amigdala dan hipokampus di lobus temporal medial.
@Anterior amygdaloid area
id Area amigdala anterior
d Bagian depan kompleks amigdala yang berbatasan dengan substansia perforata anterior.
@Anterior cortical nucleus
id Nukleus kortikal anterior amigdala
d Bagian kortikomedial amigdala yang menerima masukan penciuman.
@Posterior cortical nucleus
id Nukleus kortikal posterior amigdala
d Bagian kortikomedial amigdala yang menerima masukan penciuman.
@Basolateral nucleus basal nucleus
id Nukleus basal (basolateral) amigdala
d Bagian kelompok basolateral amigdala yang terhubung dengan korteks prefrontal dan hipokampus; penting dalam memori emosional dan rasa takut terkondisi.
@Basomedial nucleus accessory basal nucleus
id Nukleus basal aksesorius (basomedial) amigdala
d Bagian kelompok basolateral amigdala, di medial nukleus basal.
@Lateral nucleus
id Nukleus lateral amigdala
d Pintu masuk utama informasi sensorik ke amigdala; berperan dalam pembelajaran rasa takut.
@Medial nucleus
id Nukleus medial amigdala
d Bagian kortikomedial amigdala yang terkait penciuman dan perilaku sosial.
@Central nuclear group
id Kelompok nukleus sentral amigdala
d Keluaran utama amigdala ke hipotalamus dan batang otak yang memicu respons takut (jantung berdebar, berkeringat, membeku).
@Anterior nuclear complex of thalamus
id Kompleks nukleus anterior talamus
d Menerima traktus mamilotalamikus dan memproyeksikan ke girus singuli — bagian sirkuit Papez untuk memori.
k Kerusakan sirkuit Papez (misalnya pada sindrom Wernicke-Korsakoff) menimbulkan gangguan memori.
@Centromedian nucleus of thalamus
id Nukleus sentromedian talamus
d Nukleus intralaminar terbesar; terhubung dengan ganglia basalis dan sistem aktivasi retikular (kewaspadaan).
k Sasaran stimulasi otak dalam pada sebagian kasus epilepsi refrakter dan sindrom Tourette.
@Dorsal lateral geniculate nucleus
id Korpus genikulatum lateral
d Stasiun relai penglihatan yang menerima traktus optikus dan meneruskan ke korteks visual primer melalui radiasio optika.
k Lesi → hemianopia homonim kontralateral.
@Medial geniculate nuclei
id Korpus genikulatum medial
d Stasiun relai pendengaran dari kolikulus inferior ke korteks auditorik primer (girus Heschl).
@Lateral dorsal nucleus of thalamus
id Nukleus lateral dorsal talamus
d Nukleus talamus yang terhubung dengan girus singuli dan prekuneus; berkaitan dengan memori spasial.
@Lateral posterior nucleus of thalamus
id Nukleus lateral posterior talamus
d Nukleus asosiasi talamus yang terhubung dengan lobulus parietal superior.
@Mediodorsal nucleus of thalamus
id Nukleus mediodorsal talamus
d Nukleus asosiasi besar yang terhubung timbal balik dengan korteks prefrontal; berperan dalam fungsi eksekutif dan memori kerja.
k Terlibat pada amnesia sindrom Korsakoff dan infark talamus paramedian.
@Midline nuclear complex
id Kompleks nukleus garis tengah talamus
d Kelompok nukleus kecil di dekat ventrikel III yang terkait kewaspadaan, emosi, dan memori.
@Parafascicular nucleus of thalamus
id Nukleus parafasikular talamus
d Nukleus intralaminar yang terhubung erat dengan striatum.
@Pulvinar of thalamus
id Pulvinar talamus
d Bagian posterior talamus yang terbesar; nukleus asosiasi untuk perhatian visual dan integrasi multisensorik.
@Reuniens nucleus medioventral nucleus of thalamus
id Nukleus reuniens talamus
d Nukleus garis tengah yang menghubungkan korteks prefrontal medial dengan hipokampus.
@Ventral anterior nucleus of thalamus
id Nukleus ventral anterior (VA) talamus
d Relai motorik dari ganglia basalis (globus palidus interna) ke korteks premotor.
@Ventral lateral nucleus of thalamus
id Nukleus ventral lateral (VL) talamus
d Relai motorik dari serebelum dan ganglia basalis ke korteks motorik.
k Bagian ventral intermedius (Vim) menjadi sasaran stimulasi otak dalam untuk tremor esensial.
@Ventral posterior lateral nucleus
id Nukleus ventral posterolateral (VPL) talamus
d Relai sensorik tubuh (lemniskus medialis dan traktus spinotalamikus) ke girus postsentralis.
k Infark talamus → hilang rasa sisi kontralateral; nyeri talamik (sindrom Dejerine-Roussy).
@Ventral posterior medial nucleus
id Nukleus ventral posteromedial (VPM) talamus
d Relai sensorik wajah (jaras trigeminotalamikus) dan pengecapan ke korteks sensorik.
@Habenular nuclei
id Nukleus habenula
d Bagian epitalamus di dekat korpus pineal yang menghubungkan sistem limbik dengan sistem dopamin dan serotonin batang otak.
@Pretectal region
id Area pretektal
d Daerah di depan kolikulus superior yang menjadi pusat refleks cahaya pupil.
k Lesi (misalnya tumor pineal) → sindrom Parinaud: gangguan melirik ke atas dan pupil tidak bereaksi terhadap cahaya.
@Zona incerta
id Zona inserta
d Lapisan tipis substansia grisea di subtalamus, di antara talamus dan nukleus subtalamikus.
k Sasaran alternatif stimulasi otak dalam untuk tremor.
@Subthalamic nucleus
id Nukleus subtalamikus
d Nukleus kecil berbentuk lensa di bawah talamus; bagian jalur tidak langsung ganglia basalis.
k Lesi → hemibalismus kontralateral; sasaran utama stimulasi otak dalam (DBS) pada penyakit Parkinson.
@Mammillary region of HTH
id Regio mamilaris hipotalamus
d Bagian posterior hipotalamus berisi korpus mamilare, simpul sirkuit Papez untuk memori.
k Atrofi korpus mamilare pada ensefalopati Wernicke (defisiensi tiamin).
@Preoptic region of HTH
id Regio preoptik hipotalamus
d Bagian anterior hipotalamus yang mengatur suhu tubuh, tidur, dan sekresi GnRH.
@Supraoptic region of HTH
id Regio supraoptik hipotalamus
d Berisi nukleus supraoptik dan paraventrikular penghasil ADH dan oksitosin (dibawa ke hipofisis posterior) serta nukleus suprakiasmatik (jam biologis).
k Kerusakan → diabetes insipidus sentral.
@Tuberal region of HTH
id Regio tuberal hipotalamus
d Bagian tengah hipotalamus dengan nukleus arkuatus (dopamin penghambat prolaktin, pengatur nafsu makan) dan nukleus ventromedial (rasa kenyang).
k Tumor di daerah ini (misalnya kraniofaringioma) dapat menimbulkan obesitas hipotalamik dan hiperprolaktinemia.
@Head of caudate
id Kaput nukleus kaudatus
d Bagian depan nukleus kaudatus yang menonjol ke kornu anterior ventrikel lateral.
k Atrofi kaput kaudatus (kornu anterior tampak melebar) khas penyakit Huntington.
@Body of caudate
id Korpus nukleus kaudatus
d Bagian tengah nukleus kaudatus di dinding lateral korpus ventrikel lateral.
@Tail of caudate
id Kauda nukleus kaudatus
d Bagian ekor yang melengkung ke lobus temporal mengikuti kornu inferior ventrikel lateral.
@External segment of globus pallidus
id Globus palidus eksterna (GPe)
d Bagian lateral globus palidus; stasiun jalur tidak langsung ganglia basalis.
@Internal segment of globus pallidus
id Globus palidus interna (GPi)
d Keluaran utama ganglia basalis (inhibitorik) ke talamus.
k Sasaran stimulasi otak dalam pada penyakit Parkinson dan distonia.
@Posteroventral putamen
id Putamen posteroventral
d Bagian sensorimotor putamen yang menerima dopamin dari substansia nigra.
k Bagian striatum yang paling awal kekurangan dopamin pada penyakit Parkinson.
@Nucleus accumbens
id Nukleus akumbens
d Bagian striatum ventral di pertemuan kaput kaudatus dan putamen; pusat sistem penghargaan (jalur dopamin mesolimbik).
k Berperan dalam adiksi dan motivasi.
@Claustrum
id Klaustrum
d Lembar tipis substansia grisea di antara kapsula eksterna dan ekstrema, di bawah insula; terhubung luas dengan korteks.
@Substantia nigra
id Substansia nigra
d Lapisan berpigmen di otak tengah; pars kompakta menghasilkan dopamin untuk striatum.
k Hilangnya neuron dopaminergik di sini menyebabkan penyakit Parkinson (tremor istirahat, rigiditas, bradikinesia).
@Bed nucleus of stria terminalis
id Nukleus stria terminalis (BNST)
d Kelompok sel di sepanjang stria terminalis yang terkait amigdala; berperan dalam kecemasan berkepanjangan dan respons stres.
@Basal forebrain
id Otak depan basal (nukleus basalis Meynert)
d Daerah di bawah ganglia basalis berisi neuron kolinergik yang mempersarafi korteks.
k Neuron kolinergik di sini berkurang pada penyakit Alzheimer — dasar penggunaan penghambat kolinesterase.
@Head of hippocampus
id Kaput hipokampus
d Bagian depan hipokampus yang melebar (pes hipokampi) di dekat amigdala.
k Atrofi hipokampus pada penyakit Alzheimer; sklerosis hipokampus pada epilepsi lobus temporal.
@Body of hippocampus
id Korpus hipokampus
d Bagian tengah hipokampus di dasar kornu inferior ventrikel lateral; penting untuk pembentukan memori baru.
@Tail of hippocampus
id Kauda hipokampus
d Bagian ekor yang menyempit dan melengkung ke atas di bawah splenium korpus kalosum, berlanjut menjadi forniks.
@Mammillothalamic tract
id Traktus mamilotalamikus (Vicq d'Azyr)
d Berkas serabut dari korpus mamilare ke nukleus anterior talamus — bagian sirkuit Papez.
@Anterior cingulate gyrus
id Girus singuli anterior
d Bagian depan girus singuli yang berperan dalam deteksi konflik, emosi, motivasi, dan aspek afektif nyeri.
k Sasaran singulotomi pada nyeri kronik refrakter dan gangguan obsesif-kompulsif berat.
@Posterior cingulate gyrus
id Girus singuli posterior
d Bagian belakang girus singuli; simpul utama default mode network (melamun, memori autobiografis).
k Penurunan metabolisme di sini merupakan tanda awal penyakit Alzheimer pada PET.
@Isthmus of cingulate gyrus
id Isthmus girus singuli
d Bagian sempit girus singuli di belakang splenium korpus kalosum yang berlanjut ke girus parahipokampus.
@Paracingulate gyrus
id Girus parasinguli
d Girus tambahan di atas girus singuli pada korteks frontal medial; keberadaannya bervariasi antarindividu.
@Subcallosal area
id Area subkalosa
d Korteks di bawah rostrum korpus kalosum; bagian sistem limbik.
k Sasaran penelitian stimulasi otak dalam untuk depresi berat refrakter.
@Rostral gyrus
id Girus rostralis
d Girus kecil di permukaan medial lobus frontal, di depan-bawah girus singuli.
@Anterior parahippocampal gyrus
id Girus parahipokampus anterior (korteks entorhinal)
d Bagian depan girus parahipokampus berisi korteks entorhinal — gerbang utama informasi ke hipokampus.
k Daerah paling awal munculnya kekusutan neurofibril pada penyakit Alzheimer.
@Posterior parahippocampal gyrus
id Girus parahipokampus posterior
d Bagian belakang girus parahipokampus; berperan dalam pengenalan tempat dan pemandangan.
@Gyrus ambiens
id Girus ambiens
d Tonjolan kecil di permukaan medial unkus lobus temporal, dekat amigdala.
k Unkus dapat terdorong ke tepi tentorium (herniasi unkus) dan menekan n. III — pupil melebar ipsilateral.
@Piriform cortex || Piriform region
id Korteks piriformis (penciuman primer)
d Korteks penciuman primer di pertemuan lobus frontal dan temporal yang menerima stria olfaktorius lateral.
k Fokus kejang di daerah ini dapat menimbulkan aura bau yang tidak sedap.
@Perirhinal gyrus rostral part of FuGt
id Korteks perirhinal (bagian rostral girus fusiformis)
d Korteks di tepi sulkus rhinal yang berperan dalam pengenalan objek dan memori rasa kenal.
@Olfactory bulb
id Bulbus olfaktorius
d Ujung depan jaras penciuman di atas lamina kribrosa yang menerima serabut n. olfaktorius (N. I).
k Anosmia setelah trauma kepala (fraktur fossa anterior) atau infeksi virus; hiposmia juga dapat menjadi tanda awal penyakit Parkinson.
@Olfactory tract
id Traktus olfaktorius
d Berkas serabut dari bulbus olfaktorius ke korteks penciuman.
k Meningioma alur olfaktorius dapat menimbulkan anosmia satu sisi (sindrom Foster Kennedy).
@Anterior olfactory nucleus
id Nukleus olfaktorius anterior
d Kelompok sel di sepanjang traktus olfaktorius yang mengolah dan menghubungkan informasi bau kedua sisi.
@Lateral olfactory gyrus
id Girus olfaktorius lateral
d Lipatan korteks yang dilalui stria olfaktorius lateral menuju korteks piriformis.
@Frontal pole
id Polus frontalis
d Ujung paling depan lobus frontal (area Brodmann 10) yang berperan dalam perencanaan dan penalaran abstrak.
@Frontomarginal gyrus
id Girus frontomarginal
d Girus di tepi depan-bawah polus frontalis.
@Frontal operculum
id Operkulum frontal
d Bagian lobus frontal yang menutupi insula dari atas-depan; di hemisfer dominan termasuk area Broca.
k Lesi di hemisfer dominan → afasia motorik (Broca).
@Parietal operculum
id Operkulum parietal
d Bagian lobus parietal yang menutupi insula dari atas; berisi korteks somatosensorik sekunder (S2).
@Gyrus rectus
id Girus rektus
d Girus lurus di permukaan bawah lobus frontal di samping garis tengah.
k Daerah tersering kontusio frontobasal dan perdarahan aneurisma a. komunikans anterior.
@Medial orbital gyrus
id Girus orbital medial
d Bagian korteks orbitofrontal di atas atap orbita yang berperan dalam pengambilan keputusan dan kendali perilaku sosial.
k Kerusakan orbitofrontal (trauma, demensia frontotemporal) → disinhibisi dan perubahan kepribadian.
@Lateral orbital gyrus
id Girus orbital lateral
d Bagian lateral korteks orbitofrontal yang berperan dalam penilaian penghargaan dan emosi.
@Intermediate orbital gyrus
id Girus orbital intermedius
d Bagian tengah korteks orbitofrontal (girus orbital anterior/posterior) di atas atap orbita.
@Frontal agranular insular cortex area Fl
id Korteks insula agranular frontal (area FI)
d Bagian depan-bawah insula tanpa lapisan granular; terkait kesadaran tubuh (interosepsi) dan emosi.
@Temporal agranular insular cortex area Tl
id Korteks insula agranular temporal (area TI)
d Bagian insula agranular di dekat lobus temporal yang terkait pengecapan, penciuman, dan fungsi otonom.
@Limen insula
id Limen insulae
d Ambang insula di bagian anterobasal tempat a. serebri media berbelok masuk ke fisura lateral.
@Long insular gyri
id Girus insula longus
d Girus di bagian posterior insula yang terkait persepsi nyeri, suhu, dan sensasi tubuh.
@Short insular gyri
id Girus insula brevis
d Girus di bagian anterior insula yang terkait kesadaran tubuh, emosi, dan pengecapan.
k Insula sering terkena pada stroke a. serebri media; hilangnya pita insula pada CT adalah tanda iskemia dini.
@Inferior occipital gyrus
id Girus oksipital inferior
d Girus di permukaan lateral-bawah lobus oksipital; bagian korteks visual asosiasi, termasuk area wajah oksipital.
@Superior occipital gyrus
id Girus oksipital superior
d Girus di permukaan dorsal lobus oksipital; korteks visual asosiasi untuk pemrosesan ruang.
@Occipital fusiform gyrus
id Girus fusiformis (bagian oksipital)
d Bagian belakang girus fusiformis di permukaan bawah lobus oksipital; korteks visual tingkat tinggi untuk warna dan bentuk.
k Lesi → akromatopsia serebral (kehilangan persepsi warna).
@Occipitotemporal fusiform gyrus temporal part
id Girus fusiformis (bagian temporal)
d Girus di permukaan bawah lobus temporal yang berisi area pengenalan wajah dan kata tertulis.
k Lesi bilateral → prosopagnosia (tidak mengenali wajah yang dikenal).
@Anterior segment of paracentral lobule
id Lobulus parasentral (bagian anterior)
d Lanjutan girus presentralis di permukaan medial hemisfer — korteks motorik untuk tungkai dan kaki.
k Infark a. serebri anterior → kelemahan tungkai kontralateral lebih berat daripada lengan; ikut mengendalikan berkemih.
@Paracentral lobule caudal part
id Lobulus parasentral (bagian posterior)
d Lanjutan girus postsentralis di permukaan medial hemisfer — korteks sensorik untuk tungkai dan kaki.
@Planum polare
id Planum polare
d Permukaan atas lobus temporal di depan girus Heschl; korteks auditorik asosiasi (melodi, musik).
@Planum temporale
id Planum temporale
d Permukaan atas lobus temporal di belakang girus Heschl; biasanya lebih besar di hemisfer kiri dan merupakan bagian area Wernicke.
k Kerusakan di hemisfer dominan → gangguan pemahaman bahasa (afasia Wernicke).
@Superior temporal gyrus
id Girus temporal superior
d Girus teratas lobus temporal yang berisi korteks auditorik; di hemisfer dominan, bagian posteriornya termasuk area Wernicke.
k Lesi posterior hemisfer dominan → afasia Wernicke (bicara lancar tetapi tidak bermakna, pemahaman terganggu).
@Cerebellar vermis
id Vermis serebeli
d Bagian tengah serebelum yang mengatur keseimbangan dan postur batang tubuh.
k Degenerasi vermis (misalnya akibat alkohol kronik) → ataksia trunkal dan gaya berjalan dengan kaki melebar.
@Paravermis of cerebellum
id Paravermis serebeli
d Zona di samping vermis yang mengoreksi gerakan anggota gerak saat sedang berlangsung.
@Lateral hemisphere of cerebellum
id Hemisfer serebeli lateral
d Bagian lateral serebelum yang merencanakan dan mengoordinasikan gerakan anggota gerak sisi yang sama.
k Lesi → ataksia ipsilateral, dismetria, tremor intensi, disdiadokokinesia.
@Cerebellar deep nuclei
id Nuklei serebeli profundi
d Nukleus dentatus, emboliformis, globosus, dan fastigii — keluaran utama serebelum ke talamus dan batang otak.
@Inferior cerebellar peduncle
id Pedunkulus serebelaris inferior
d Menghubungkan serebelum dengan medula oblongata (serabut spinoserebelar dorsal, olivoserebelar, dan vestibular).
@Middle cerebellar peduncle
id Pedunkulus serebelaris medius
d Pedunkulus terbesar yang membawa serabut pontoserebelar (jalur korteks → pons → serebelum).
@Superior cerebellar peduncle brachium conjunctivum
id Pedunkulus serebelaris superior
d Jalur keluaran utama serebelum dari nukleus dentatus ke nukleus ruber dan talamus kontralateral.
@Cerebral peduncle
id Pedunkulus serebri
d Bagian ventral otak tengah (krus serebri) berisi serabut kortikospinal dan kortikobulbar.
k Sindrom Weber: lesi pedunkulus beserta n. III → hemiparesis kontralateral dan oftalmoplegia ipsilateral.
@Midbrain tegmentum
id Tegmentum mesensefalon
d Bagian otak tengah di antara pedunkulus serebri dan tektum; berisi nukleus ruber, nukleus n. III–IV, dan formasio retikularis.
@Pontine tegmentum
id Tegmentum pons
d Bagian dorsal pons berisi nukleus saraf kranial V–VIII, formasio retikularis, dan lemniskus medialis.
@Pontine nuclear group
id Pars basilaris pontis (nukleus pons)
d Bagian ventral pons berisi nukleus pons dan serabut kortikospinal yang melintas.
k Infark basis pons bilateral → locked-in syndrome (sadar, hanya dapat menggerakkan mata vertikal dan berkedip).
@Tegmentum of medulla oblongata
id Tegmentum medula oblongata
d Bagian dorsal medula berisi nukleus saraf kranial IX–XII serta pusat napas dan kardiovaskular.
k Infark medula lateral (sindrom Wallenberg) akibat sumbatan a. vertebralis atau PICA.
@Inferior olive
id Nukleus olivaris inferior
d Tonjolan oval di medula oblongata yang mengirim serabut memanjat ke serebelum untuk pembelajaran motorik.
k Hipertrofi olivari setelah lesi segitiga Guillain-Mollaret → tremor palatum.
@Pyramidal part of medulla oblongata
id Piramida medula oblongata
d Tonjolan ventral medula berisi traktus kortikospinal; sebagian besar serabutnya menyilang di dekusasio piramidalis.
k Lesi di atas dekusasio → kelemahan sisi kontralateral.
@Central canal of medulla oblongata
id Kanalis sentralis medula oblongata
d Saluran sempit berisi cairan serebrospinal yang melanjutkan ventrikel IV ke medula spinalis.
@Cerebral aqueduct
id Akuaduktus serebri (Sylvius)
d Saluran sempit di otak tengah yang menghubungkan ventrikel III dan IV.
k Stenosis akuaduktus → hidrosefalus nonkomunikans (ventrikel lateral dan III melebar).
@Anterior horn of lateral ventricle
id Kornu anterior ventrikel lateral
d Bagian depan ventrikel lateral di lobus frontal yang dibatasi kaput kaudatus di sisi lateral.
@Body of lateral ventricle
id Korpus ventrikel lateral
d Bagian tengah ventrikel lateral di bawah korpus kalosum.
@Atrium of lateral ventricle
id Atrium (trigonum) ventrikel lateral
d Pertemuan korpus, kornu posterior, dan kornu inferior; tempat glomus pleksus koroideus yang sering berkalsifikasi.
@Posterior horn of lateral ventricle
id Kornu posterior ventrikel lateral
d Perpanjangan ventrikel lateral ke lobus oksipital.
@Inferior horn of lateral ventricle
id Kornu inferior (temporal) ventrikel lateral
d Perpanjangan ventrikel lateral ke lobus temporal; dasarnya dibentuk hipokampus.
k Pelebaran kornu temporal adalah tanda awal hidrosefalus atau atrofi hipokampus.
@White matter of forebrain
id Substansia alba otak besar
d Serabut bermielin hemisfer serebri (asosiasi, komisura, proyeksi) yang menghubungkan area-area korteks.
k Lesi substansia alba pada sklerosis multipel dan penyakit pembuluh darah kecil (hiperintens pada MRI).
@White matter of hindbrain
id Substansia alba otak belakang
d Jaras serabut di pons, medula oblongata, dan serebelum.
@Dura mater
id Dura mater
d Lapisan meningen terluar yang tebal dan kuat; membentuk falks serebri, tentorium serebeli, dan sinus vena dura. Disembunyikan bawaan agar otak terlihat.
k Hematoma epidural (di luar dura, biasanya dari a. meningea media) dibedakan dari subdural (di bawah dura, dari vena penghubung).
@Allen brain
id Otak (parsel atlas Allen)
d Model otak pada model perempuan tersusun dari parsel atlas otak Allen: korteks, inti dalam, ventrikel, batang otak, dan serebelum.
@Allen brain hemisphere
id Hemisfer otak
@Main Bronchus || Main bronchi
id Bronkus utama
d Cabang pertama trakea di karina: bronkus utama kanan lebih pendek, lebar, dan lebih tegak; yang kiri lebih panjang dan mendatar di bawah arkus aorta.
k Benda asing dan selang endotrakeal yang terlalu dalam lebih sering masuk ke bronkus kanan.
@Superior lobar bronchus || Lobar bronchus of lung upper lobe
id Bronkus lobaris superior
d Cabang bronkus utama ke lobus atas paru (di kanan disebut juga bronkus eparterial karena di atas a. pulmonalis).
@Inferior lobar bronchus || Lobar bronchus of lung lower lobe
id Bronkus lobaris inferior
d Cabang bronkus ke lobus bawah paru, lanjutan bronkus intermedius di kanan.
@Lobar bronchus || Lobar bronchi
id Bronkus lobaris
d Bronkus sekunder yang menyalurkan udara ke satu lobus paru (tiga di kanan, dua di kiri).
@Bronchi || Tracheobronchial tree || Tertiary bronchi
id Percabangan trakeobronkial
d Saluran udara dari trakea ke bronkus utama, lobaris, dan segmental sebelum menjadi bronkiolus.
@Trachea cartilage
id Kartilago trakea
d 16–20 cincin tulang rawan hialin berbentuk C yang menjaga trakea tetap terbuka; sisi belakangnya berupa otot polos (m. trakealis) yang berbatasan dengan esofagus.
k Trakeomalasia bila cincin lemah; trakeostomi dibuat di antara cincin ke-2–4.
@Lungs
id Paru-paru
d Sepasang organ pertukaran gas di rongga pleura: paru kanan tiga lobus, paru kiri dua lobus dengan lingula.
@Carina of trachea
id Karina trakea
d Taji tulang rawan di percabangan trakea setinggi T4–T5 (angulus sterni).
k Sangat peka terhadap refleks batuk; sudut karina melebar pada pembesaran atrium kiri atau KGB subkarina.
@Cartilage of main bronchus
id Kartilago bronkus utama
d Cincin tulang rawan hialin yang menjaga bronkus utama tetap terbuka.
@Cartilage of lobar bronchus
id Kartilago bronkus lobaris
d Lempeng tulang rawan di dinding bronkus lobaris.
@Cartilage of segmental bronchus || Bronchial cartilage
id Kartilago bronkus segmental
d Lempeng tulang rawan yang makin kecil ke perifer dan menghilang di tingkat bronkiolus.
@Lung hilus
id Hilum paru
d Daerah di permukaan mediastinal paru tempat masuk-keluarnya bronkus utama, a. dan v. pulmonalis, pembuluh bronkial, limfe, dan saraf.
k Pembesaran KGB hilus (tuberkulosis, sarkoidosis, limfoma, kanker paru) terlihat pada foto toraks.
@Lung lower lobe
id Lobus inferior paru
@Lung middle lobe
id Lobus medius paru
@Lung upper lobe
id Lobus superior paru
@Epiglottic cartilage
id Kartilago epiglotis
d Tulang rawan elastis berbentuk daun yang menutup aditus laring saat menelan.
k Epiglotitis adalah kegawatan jalan napas, terutama pada anak.
@Laryngeal cartilage || Larynx
id Laring (tulang rawan laring)
d Kerangka tulang rawan pelindung jalan napas dan pita suara: tiroid, krikoid, epiglotis, aritenoid, kornikulata.
@Ilium compact bone || Ilium
id Os ilium (korteks)
d Lapisan tulang kompak os ilium — bagian atas tulang panggul yang lebar (sayap ilium) dengan krista iliaka.
k Krista iliaka posterior adalah lokasi aspirasi dan biopsi sumsum tulang; garis antarkrista (Tuffier) menandai L4 untuk pungsi lumbal.
@Ilium spongy bone
id Os ilium (spongiosa)
d Tulang spons di dalam os ilium yang berisi sumsum merah penghasil sel darah.
k Sumber cangkok tulang autolog dan aspirasi sumsum tulang.
@Ischium compact bone || Ischium
id Os iskium (korteks)
d Bagian posteroinferior tulang panggul; tuberositas iskiadikum menopang berat badan saat duduk.
k Tempat origo otot hamstring (avulsi pada atlet); spina iskiadika menjadi patokan blok n. pudendus.
@Ischium spongy bone
id Os iskium (spongiosa)
d Tulang spons di dalam os iskium.
@Pubis compact bone || Pubis
id Os pubis (korteks)
d Bagian anterior tulang panggul; kedua os pubis bertemu di simfisis pubis.
k Diastasis simfisis pubis pada persalinan; fraktur ramus pubis pada lansia setelah jatuh.
@Pubis spongy bone
id Os pubis (spongiosa)
d Tulang spons di dalam os pubis.
@Pelvis
id Panggul (pelvis)
d Cincin tulang dari kedua os koksa, sakrum, dan koksigis yang menopang tubuh dan melindungi organ panggul. Panggul perempuan lebih lebar dengan pintu atas lebih bulat untuk jalan lahir.
k Ukuran panggul (pelvimetri) penting dalam menilai kemungkinan disproporsi kepala-panggul saat persalinan.
@Lumbar vertebra 6
id Vertebra lumbal ke-6 (variasi)
d Model sumber memiliki enam vertebra lumbal. Variasi jumlah vertebra lumbal (misalnya lumbalisasi S1) ditemukan pada sebagian orang.
k Variasi ini dapat menyebabkan salah hitung ruas saat operasi tulang belakang atau anestesi spinal — konfirmasi level dengan pencitraan.
@Articular cartilage of distal epiphysis of femur
id Kartilago artikular femur distal
d Tulang rawan hialin licin yang melapisi kondilus femur di sendi lutut; tidak berpembuluh darah sehingga sulit pulih.
k Penipisan kartilago pada osteoartritis lutut tampak sebagai celah sendi yang menyempit pada foto.
@Articular disk of knee joint
id Meniskus sendi lutut
d Bantalan fibrokartilago berbentuk C (medial) dan O (lateral) di antara kondilus femur dan tibia yang meratakan beban dan menstabilkan sendi.
k Robekan meniskus (lutut terkunci, nyeri di garis sendi, uji McMurray); meniskus medial lebih sering robek karena melekat pada lig. kolateral tibial.
@Intercondylar fossa of femur
id Fossa interkondilaris femur
d Cekungan di antara kedua kondilus femur bagian belakang tempat melekat lig. krusiatum anterior dan posterior.
k Fossa yang sempit dikaitkan dengan risiko robekan ACL yang lebih tinggi.
@Lateral condyle of femur
id Kondilus lateral femur
d Tonjolan bulat lateral ujung bawah femur yang bersendi dengan tibia dan patela.
@Medial condyle of femur
id Kondilus medial femur
d Tonjolan bulat medial ujung bawah femur yang lebih besar dan lebih menjulur ke bawah daripada kondilus lateral.
@Distal-most point of medial condyle of femur
id Titik terdistal kondilus medial femur
d Titik terendah kondilus medial — patokan geometris garis sendi, misalnya pada perencanaan operasi penggantian lutut.
@Patellar surface of femur
id Facies patellaris femur (troklea)
d Alur di depan kondilus femur tempat patela meluncur.
k Displasia troklea memudahkan dislokasi patela.
@Lateral epicondylar enthesis
id Entesis epikondilus lateral femur
d Tempat perlekatan lig. kolateral fibular pada epikondilus lateral femur.
@Medial epicondylar enthesis
id Entesis epikondilus medial femur
d Tempat perlekatan lig. kolateral tibial pada epikondilus medial femur.
@Anterior cruciate enthesis
id Entesis lig. krusiatum anterior
d Tempat perlekatan ACL pada tulang (femur dan tibia).
@Posterior cruciate enthesis
id Entesis lig. krusiatum posterior
d Tempat perlekatan PCL pada tulang.
@Lateral perichondular surface
id Permukaan perikondilar lateral femur
d Permukaan tulang di sekitar kondilus lateral di luar tulang rawan sendi (penanda permukaan dari model sumber).
@Medial perichondular surface
id Permukaan perikondilar medial femur
d Permukaan tulang di sekitar kondilus medial di luar tulang rawan sendi (penanda permukaan dari model sumber).
@Anterolateral ligament of knee
id Lig. anterolateral lutut
d Ligamen tipis dari daerah epikondilus lateral femur ke tibia anterolateral yang membantu menahan rotasi internal tibia.
k Sering cedera bersama ACL; fraktur Segond adalah avulsi di perlekatannya pada tibia.
@Patellar ligament
id Lig. patellae
d Lanjutan tendon kuadriseps dari apeks patela ke tuberositas tibia.
k Diketuk untuk refleks lutut (L3–L4); tendinopati patela (jumper's knee); dipakai sebagai cangkok rekonstruksi ACL.
@Tibial collateral ligament
id Lig. kolateral tibial (MCL)
d Ligamen pipih di sisi medial lutut dari epikondilus medial femur ke tibia yang melekat pada meniskus medial.
k Cedera akibat benturan dari sisi luar (valgus); "unhappy triad": MCL, ACL, dan meniskus.
@Tendon of quadriceps femoris
id Tendon kuadriseps femoris
d Tendon gabungan keempat kepala m. kuadriseps yang melekat di basis patela.
k Ruptur tendon kuadriseps (lebih sering pada lansia) → tidak dapat meluruskan lutut secara aktif.
@Knee || Knee joint
id Sendi lutut
d Sendi engsel termodifikasi terbesar tubuh antara femur, tibia, dan patela, distabilkan ligamen krusiatum, kolateral, meniskus, dan otot kuadriseps.
k Cedera ACL dan meniskus sering pada olahraga; osteoartritis lutut sangat umum pada lansia.
@Capsule of lymph node || Yao lymph node
id Kapsul kelenjar getah bening
d Selubung jaringan ikat yang membungkus KGB; pembuluh limfe aferen menembusnya. Model ini menampilkan satu KGB beserta bagian dalamnya.
k KGB yang membesar dan nyeri mengarah ke infeksi; keras, terfiksasi, dan tidak nyeri mengarah ke keganasan.
@Lymph node follicle
id Folikel limfoid (korteks KGB)
d Kumpulan sel B di korteks KGB yang membentuk pusat germinal saat ada infeksi.
@Lymph node T cell domain
id Parakorteks KGB (zona sel T)
d Zona di antara folikel dan medula tempat sel T bertemu sel dendritik penyaji antigen; berisi venula endotel tinggi.
@Medulla of lymph node
id Medula KGB
d Bagian tengah KGB berisi korda medula (sel plasma) dan sinus yang bermuara ke pembuluh eferen.
@Afferent lymphatic vessel
id Pembuluh limfe aferen
d Pembuluh yang membawa cairan limfe masuk ke KGB melalui kapsul.
@Efferent lymphatic vessel
id Pembuluh limfe eferen
d Pembuluh yang membawa limfe keluar dari hilum KGB menuju KGB berikutnya dan akhirnya ke duktus torasikus.
@Lymph vasculature
id Pembuluh limfe
d Jaringan pembuluh limfe di sekitar kelenjar getah bening.
@Thymus lobe || Thymus
id Lobus timus
d Organ limfoid primer di mediastinum anterosuperior tempat sel T matang; besar pada anak lalu mengecil dan digantikan lemak setelah pubertas.
k Timoma dan hiperplasia timus berkaitan dengan miastenia gravis.
@Couinaud liver segment || Lobe of liver || Liver left lateral lobe || Liver left medial lobe
id Segmen/lobus hati
d Pembagian hati menjadi lobus dan segmen fungsional (Couinaud) berdasarkan percabangan v. porta, a. hepatika, dan duktus biliaris.
@Biliary tree || Ducts of liver
id Saluran empedu
d Saluran dari kanalikuli hati ke duktus hepatikus, kandung empedu, dan duktus koledokus menuju duodenum.
@Ducts of pancreas
id Duktus pankreatikus
d Saluran getah pankreas: duktus utama (Wirsung) dan aksesorius (Santorini).
@Colon
id Kolon (usus besar)
d Usus besar dari sekum ke rektum (asendens, transversum, desendens, sigmoid) yang menyerap air dan elektrolit.
@Small intestine
id Usus halus
d Usus dari pilorus ke katup ileosekal (duodenum, jejunum, ileum) — tempat utama pencernaan dan penyerapan.
@Upper urinary tract
id Saluran kemih atas
d Kaliks, pelvis renalis, dan ureter.
@Renal medulla
id Medula ginjal
d Bagian dalam ginjal yang terdiri atas piramida-piramida.
@Renal pelvis ureter
id Pelvis renalis dan ureter
@Ligaments of uterus and ovaries
id Ligamen uterus dan ovarium
d Penyangga organ reproduksi dalam: lig. latum, kardinale, uterosakral, teres uteri, ovarii proprium, dan suspensorium ovarii.
@Muscles of eye || Ocular muscles
id Otot ekstraokular
d Enam otot penggerak bola mata (rektus superior, inferior, medial, lateral; oblik superior dan inferior).
@Muscles of knee
id Otot lutut
@Ligaments of knee
id Ligamen lutut
@Nerves of eye
id Saraf mata
@Ocular arteries
id Arteri mata
@Ocular veins
id Vena mata
@Blood vasculature || Circulatory system
id Sistem pembuluh darah
@Blood vasculature of eye
id Pembuluh darah mata
@Blood vasculature of gallbladder
id Pembuluh darah kandung empedu
@Blood vasculature of heart
id Pembuluh darah jantung
@Blood vasculature of kidney
id Pembuluh darah ginjal
@Blood vasculature of large intestine || Arteries of large intestine || Veins of large intestine
id Pembuluh darah usus besar
@Blood vasculature of liver || Arteries of liver || Veins of liver
id Pembuluh darah hati
@Blood vasculature of spleen
id Pembuluh darah limpa
@Blood vasculature of uterus
id Pembuluh darah uterus
@Aorta
id Aorta
@Vertebrae
id Vertebra (ruas tulang belakang)
@Spinal cord
id Medula spinalis
@Lower limb
id Anggota gerak bawah
@Integumentary system
id Sistem integumen (kulit & payudara)
@Muscular system
id Sistem otot
@Nervous system
id Sistem saraf
@Digestive system
id Sistem pencernaan
@Respiratory system
id Sistem pernapasan
@Urinary system
id Sistem kemih
@Reproductive system
id Sistem reproduksi perempuan
@Lymphatic system
id Sistem limfatik
@Skeletal system
id Sistem rangka
@Left ovarian artery
la Arteria ovarica sinistra
id A. ovarika kiri
aw pembuluh nadi indung telur kiri
d Cabang aorta abdominalis setinggi L2 (sedikit di bawah a. renalis). Berjalan turun di retroperitoneum, menyilang ureter, lalu masuk lig. suspensorium ovarii (infundibulopelvikum) untuk mendarahi ovarium dan tuba; beranastomosis dengan cabang ovarika a. uterina.
k Diikat bersama lig. infundibulopelvikum pada ooforektomi — ureter berjalan sangat dekat sehingga rawan ikut terjepit. Sumber perdarahan pada torsio dan ruptur kista ovarium.
@Right ovarian artery
la Arteria ovarica dextra
id A. ovarika kanan
aw pembuluh nadi indung telur kanan
d Cabang aorta abdominalis setinggi L2 yang turun di belakang peritoneum, menyilang ureter kanan, masuk lig. suspensorium ovarii menuju ovarium dan tuba kanan, lalu beranastomosis dengan a. uterina.
k Diikat pada ooforektomi; cedera ureter kanan adalah komplikasi yang perlu diwaspadai. Torsio adneksa memuntir pembuluh ini → iskemia ovarium.
@Left ovarian vein
la Vena ovarica sinistra
id V. ovarika kiri
aw pembuluh balik indung telur kiri
d Terbentuk dari pleksus pampiniformis di hilus ovarium, naik di retroperitoneum, dan bermuara ke v. renalis kiri dengan sudut hampir tegak lurus.
k Sindrom kongesti pelvis (varises v. ovarika, lebih sering kiri) → nyeri panggul kronik yang memberat saat berdiri lama. Tumor ginjal kiri dapat menyumbat muara vena ini.
@Right ovarian vein
la Vena ovarica dextra
id V. ovarika kanan
aw pembuluh balik indung telur kanan
d Mengalirkan darah dari pleksus pampiniformis ovarium kanan dan bermuara langsung ke v. kava inferior dengan sudut lancip.
k Trombosis v. ovarika (lebih sering kanan) pascapersalinan: demam nifas dan nyeri perut kanan yang tidak membaik dengan antibiotik — tegakkan dengan CT/USG Doppler, terapi antikoagulan.
@Axillary region
la Regio axillaris
id Regio aksila (ketiak)
aw ketiak
d Daerah kulit di bawah sendi bahu, di antara lipatan aksila anterior (tepi m. pectoralis major) dan posterior (m. latissimus dorsi & teres major). Di dalam fossa aksilaris terdapat a. dan v. aksilaris, pleksus brakialis, serta KGB aksila dalam lemak.
k Palpasi KGB aksila wajib pada pemeriksaan payudara (level I–III). Suhu aksila ±0,5 °C lebih rendah daripada suhu inti. "Segitiga aman" pemasangan selang dada: batas m. pectoralis major, m. latissimus dorsi, dan ICS 5 (setinggi puting) — garis aksilaris media. Hidradenitis supurativa dan abses sering di sini.
@Female genital system
la Organa genitalia feminina
id Sistem reproduksi perempuan
aw alat kelamin perempuan
d Genitalia interna (ovarium, tuba uterina, uterus, vagina) dan eksterna (vulva: mons pubis, labia mayora & minora, klitoris, vestibulum dengan muara uretra dan introitus vagina), ditambah payudara sebagai organ asesori.
k Nyeri perut bawah pada perempuan usia subur: selalu pikirkan kehamilan ektopik — periksa tes kehamilan.
@Female internal genitalia
la Organa genitalia feminina interna
id Genitalia interna perempuan
aw rahim, indung telur, saluran telur, liang senggama
d Ovarium, tuba uterina, uterus (fundus, korpus, serviks), dan vagina beserta ligamen penyangganya (lig. latum, kardinal, uterosakral, rotundum).
k Pemeriksaan bimanual menilai ukuran uterus, nyeri goyang serviks (PID/kehamilan ektopik), dan massa adneksa.
@Female external genitalia || Vulva
la Organa genitalia feminina externa (vulva)
id Genitalia eksterna perempuan (vulva)
aw kemaluan perempuan
d Mons pubis, labia mayora dan minora, klitoris, vestibulum vagina (muara uretra di depan introitus vagina), kelenjar Bartholin, serta perineum di belakangnya. Dipersarafi terutama oleh n. pudendus (S2–S4).
k Kista/abses Bartholin di arah jam 4 dan 8 introitus. Blok n. pudendus untuk persalinan dan penjahitan robekan perineum. Meatus uretra perempuan terletak tepat di atas introitus vagina — patokan pemasangan kateter.
@Pregnancy (placenta & umbilical cord)
id Organ kehamilan (plasenta & tali pusat)
aw ari-ari, tali pusar
d Plasenta, selaput amnion, dan tali pusat (dua arteri, satu vena) dari model sumber; janin tidak ditampilkan.
k Perdarahan antepartum: plasenta previa (tanpa nyeri) vs solusio plasenta (nyeri, uterus tegang) — jangan periksa dalam sebelum lokasi plasenta diketahui.
`;
