/**
 * MedPro 5.6 — fitur klinisi di atlas 3D:
 *  • PENALARAN KLINIS: pilih keluhan (nyeri perut 9 regio, nyeri dada, sesak, nyeri kepala, perdarahan pervaginam,
 *    benjolan payudara) → diagnosis banding dengan ciri pembeda, pemeriksaan awal, dan tanda bahaya; organ terkait
 *    menyala di model 3D (model laki-laki maupun perempuan).
 *  • OBGIN KLINIS (model perempuan): topik kehamilan ektopik, histerektomi & ureter, skrining serviks, SADANIS,
 *    perdarahan antepartum, torsio ovarium, penyangga panggul, tinggi fundus — bagian anatomi diberi penanda berlabel.
 * Isi bersifat edukasi umum (buku ajar & pedoman nasional); tidak memuat dosis obat.
 */
import { AObj, isFemale, nameOf, shortName } from "../anat3d-store";
import { Ctx, regMode } from "./ctx";
import { Spec, centerOf, highlight, outerPoint, resolve, sysOf } from "./spec";

// ---------------------------------------------------------------- penunjuk organ lintas-model
const SP: Record<string, Spec | Spec[]> = {
	empedu: { b: /^(Gallbladder|Cystic duct|Bile duct|Common bile duct|Common hepatic duct|Hepatic duct)$/ },
	saluranEmpedu: { b: /^(Bile duct|Common bile duct|Common hepatic duct|Hepatic duct|Hepatopancreatic ampulla)$/ },
	hati: [{ g: /^Liver$/ }, { b: /^(Liver|.*segment of liver.*)$/ }],
	pankreas: [{ g: /^Pancreas$/ }, { b: /^Pancreas$/ }],
	lambung: { b: /^(Stomach|Mucosa of stomach)$/ },
	duodenum: [{ g: /^Duodenum$/ }, { b: /^Duodenum$/ }],
	limpa: [{ g: /^Spleen$/ }, { b: /^Spleen$/ }],
	apendiks: { b: /^Vermiform appendix$/ },
	ileum: { b: /^(Ileum|Distal part of ileum)$/ },
	ususHalus: [{ g: /^Small intestine$/ }, { b: /^(Jejunum|Ileum)$/ }],
	sigmoid: { b: /^Sigmoid colon$/ },
	kolon: [{ g: /^(Large intestine|Colon)$/ }],
	ginjalKa: [{ g: /^Kidney$/, side: "r" }, { b: /^(Kidney|Renal pelvis)$/, side: "r" }],
	ginjalKi: [{ g: /^Kidney$/, side: "l" }, { b: /^(Kidney|Renal pelvis)$/, side: "l" }],
	ureterKa: { b: /^Ureter$/, side: "r" }, ureterKi: { b: /^Ureter$/, side: "l" },
	kandungKemih: [{ g: /^Urinary bladder$/ }, { b: /^Urinary bladder$/ }],
	aorta: { b: /^(Abdominal aorta|Thoracic aorta|Descending aorta|Aortic arch|Arch of aorta|Ascending aorta)$/ },
	aortaToraks: { b: /^(Thoracic aorta|Descending aorta|Aortic arch|Arch of aorta|Ascending aorta)$/ },
	sma: { b: /^Superior mesenteric artery$/ },
	jantung: { g: /^Heart$/ },
	koroner: { b: /^(Right coronary artery|Left coronary artery|Anterior interventricular artery|Circumflex branch.*|Coronary artery|Diagonal branch.*|Obtuse marginal artery|Marginal branch of coronary artery)$/ },
	paru: { g: /^Lungs$/ }, paruKa: { g: /^Lungs$/, side: "r" }, paruKi: { g: /^Lungs$/, side: "l" },
	bronkus: { b: /^(Trachea|Main Bronchus|Right main bronchus|Left main bronchus|.*lobar bronchus.*|Lobar bronchus.*)$/ },
	aPulmonalis: { b: /^(Pulmonary trunk|Pulmonary artery|Left pulmonary artery|Right pulmonary artery)$/ },
	esofagus: { b: /^(Esophagus|Oesophagus)$/ },
	otak: { g: /^(Brain|Allen brain)$/ },
	mata: { g: /^(Eyeball|Eye)$/ },
	laring: [{ g: /^Larynx$/ }, { b: /^Trachea$/ }],
	uterus: { g: /^Uterus$/ },
	tuba: { g: /^Fallopian tube$/ },
	tubaKa: { g: /^Fallopian tube$/, side: "r" }, tubaKi: { g: /^Fallopian tube$/, side: "l" },
	ovariumKa: { b: /^Ovary$/, side: "r" }, ovariumKi: { b: /^Ovary$/, side: "l" },
	serviks: { b: /^(Uterine cervix|External cervical os|Internal cervical os|Cervicovaginal junction)$/ },
	plasenta: [{ g: /^(Placenta|Umbilical)$/ }, { b: /^Amnion$/ }],
	sbr: { b: /^(Lower uterine segment|Internal cervical os)$/ },
	payudara: { g: /^Mammary gland$/ },
	lobusMammae: { b: /^(Mammary lobe|Interlobar adipose tissue of mammary gland)$/ },
	duktusMammae: { b: /^(Main lactiferous duct|Lactiferous sinus|Nipple)$/ },
	prostat: { b: /^Prostate$/ },
	testis: { b: /^(Testis|Epididymis)$/ },
	kosta: { b: /^((First|Second|Third|Fourth|Fifth|Sixth|Seventh) rib|Costal cartilage of .* rib|Sternum|Body of sternum)$/ },
};

interface Dx { n: string; s: (keyof typeof SP)[]; ciri: string; cek: string; red?: boolean; sex?: "m" | "f" }
interface Reg { id: string; name: string; red: string; dx: Dx[] }
interface Keluhan { id: string; icon: string; name: string; sex?: "f"; regions: Reg[]; grid?: boolean }

const KEHAMILAN_DULU = "Perempuan usia subur: tes kehamilan (β-hCG) wajib sebelum menyimpulkan penyebab lain.";
const KELUHAN: Keluhan[] = [
	{ id: "perut", icon: "🫃", name: "Nyeri perut", grid: true, regions: [
		{ id: "rhk", name: "Hipokondrium kanan", red: "Ikterus + demam + hipotensi (kolangitis), defans muskular, syok.", dx: [
			{ n: "Kolik bilier / kolesistitis akut", s: ["empedu"], ciri: "Nyeri kanan atas setelah makan berlemak, menjalar ke bahu/skapula kanan; tanda Murphy positif, demam pada kolesistitis.", cek: "USG abdomen (batu, penebalan dinding), darah lengkap, fungsi hati." },
			{ n: "Kolangitis akut", s: ["saluranEmpedu"], red: true, ciri: "Trias Charcot: demam, ikterus, nyeri kanan atas; ditambah syok dan penurunan kesadaran = pentad Reynolds.", cek: "Bilirubin, ALP/GGT, kultur darah, USG; drainase bilier (ERCP) segera." },
			{ n: "Hepatitis / abses hati", s: ["hati"], ciri: "Hepatomegali nyeri tekan, ikterus; abses: demam tinggi, kadang riwayat disentri (amuba).", cek: "SGOT/SGPT, bilirubin, serologi hepatitis, USG hati." },
			{ n: "Pneumonia lobus bawah kanan", s: ["paruKa"], ciri: "Demam, batuk, sesak; iritasi pleura diafragmatika dapat dirasakan sebagai nyeri perut atas.", cek: "Auskultasi paru, foto toraks." },
			{ n: "Pielonefritis / batu ginjal kanan", s: ["ginjalKa", "ureterKa"], ciri: "Nyeri pinggang menjalar ke lipat paha, nyeri ketok sudut kostovertebra, disuria, demam.", cek: "Urinalisis, USG ginjal, kreatinin." },
		] },
		{ id: "epi", name: "Epigastrium", red: "Nyeri ulu hati dengan keringat dingin/sesak → singkirkan sindrom koroner akut (EKG!), perut papan, muntah darah atau melena.", dx: [
			{ n: "Sindrom koroner akut", s: ["koroner", "jantung"], red: true, ciri: "Nyeri ulu hati/dada seperti ditekan dengan keringat dingin — presentasi atipikal sering pada lansia, perempuan, dan penderita diabetes.", cek: "EKG 12 sadapan dalam 10 menit, troponin." },
			{ n: "Ulkus peptikum / gastritis (± perforasi)", s: ["lambung", "duodenum"], ciri: "Nyeri ulu hati terkait makan, mual, riwayat OAINS atau H. pylori; perforasi → nyeri mendadak dengan perut papan.", cek: "Endoskopi bila ada tanda alarm; foto toraks/abdomen tegak (udara bebas) bila curiga perforasi." },
			{ n: "Pankreatitis akut", s: ["pankreas"], ciri: "Nyeri epigastrium hebat menembus ke punggung, mual-muntah; riwayat batu empedu atau alkohol.", cek: "Lipase/amilase ≥3× batas atas normal, USG (batu empedu), CT bila diagnosis ragu." },
			{ n: "Aneurisma aorta abdominalis (ruptur)", s: ["aorta"], red: true, ciri: "Nyeri perut/punggung mendadak, massa pulsatil, syok — terutama pria lansia perokok.", cek: "USG di samping tempat tidur (POCUS), resusitasi, konsultasi bedah vaskular segera." },
			{ n: "Refluks gastroesofagus (GERD)", s: ["esofagus", "lambung"], ciri: "Rasa terbakar di dada/ulu hati, memburuk saat berbaring atau setelah makan.", cek: "Diagnosis klinis; endoskopi bila ada tanda alarm (disfagia, BB turun, anemia, muntah darah)." },
		] },
		{ id: "lhk", name: "Hipokondrium kiri", red: "Riwayat trauma dengan nyeri bahu kiri (tanda Kehr), takikardia, hipotensi.", dx: [
			{ n: "Ruptur / infark limpa", s: ["limpa"], red: true, ciri: "Trauma (fraktur kosta kiri bawah) atau splenomegali (malaria, infeksi); nyeri bahu kiri.", cek: "USG FAST, CT bila stabil, Hb serial." },
			{ n: "Pankreatitis (kauda)", s: ["pankreas"], ciri: "Nyeri atas kiri–epigastrium menjalar ke punggung.", cek: "Lipase/amilase, USG/CT." },
			{ n: "Gastritis / ulkus lambung", s: ["lambung"], ciri: "Nyeri ulu hati–kiri atas terkait makan, dispepsia.", cek: "Klinis; endoskopi bila tanda alarm." },
			{ n: "Pielonefritis / batu ginjal kiri", s: ["ginjalKi", "ureterKi"], ciri: "Nyeri pinggang kiri, nyeri ketok sudut kostovertebra, demam, disuria.", cek: "Urinalisis, USG ginjal." },
			{ n: "Pneumonia lobus bawah kiri", s: ["paruKi"], ciri: "Demam, batuk; nyeri pleuritik dapat dirasakan di perut atas kiri.", cek: "Foto toraks." },
		] },
		{ id: "lka", name: "Lumbal kanan", red: "Nyeri pinggang mendadak pada lansia dengan hipotensi → curigai aneurisma aorta, bukan sekadar batu.", dx: [
			{ n: "Kolik ureter (batu)", s: ["ginjalKa", "ureterKa"], ciri: "Nyeri kolik hebat, gelisah tidak bisa diam, menjalar ke lipat paha; hematuria.", cek: "Urinalisis (eritrosit), USG atau CT tanpa kontras." },
			{ n: "Pielonefritis", s: ["ginjalKa"], ciri: "Demam menggigil, nyeri ketok sudut kostovertebra, disuria.", cek: "Urinalisis dan kultur urin, darah lengkap." },
			{ n: "Kelainan kolon asendens", s: ["kolon"], ciri: "Perubahan pola BAB, anemia, BB turun (keganasan); nyeri lokal pada kolitis.", cek: "Darah samar feses, kolonoskopi." },
			{ n: "Aneurisma aorta abdominalis", s: ["aorta"], red: true, ciri: "Nyeri pinggang/punggung dengan massa pulsatil, syok.", cek: "POCUS aorta, resusitasi." },
		] },
		{ id: "umb", name: "Umbilikal", red: "Nyeri hebat yang tidak sebanding dengan pemeriksaan fisik (iskemia mesenterika), muntah tanpa flatus (obstruksi).", dx: [
			{ n: "Apendisitis fase awal", s: ["apendiks"], ciri: "Nyeri tumpul di sekitar pusar yang berpindah ke kanan bawah dalam beberapa jam, anoreksia, demam ringan.", cek: "Skor Alvarado, darah lengkap, USG." },
			{ n: "Obstruksi usus halus", s: ["ususHalus"], ciri: "Nyeri kolik, muntah, perut kembung, tidak bisa flatus; riwayat operasi (adhesi) atau hernia.", cek: "Foto polos abdomen (air-fluid level), periksa lubang hernia." },
			{ n: "Iskemia mesenterika akut", s: ["sma", "ususHalus"], red: true, ciri: "Nyeri hebat tidak sebanding dengan temuan fisik; fibrilasi atrium atau aterosklerosis.", cek: "Laktat, CT angiografi segera." },
			{ n: "Gastroenteritis", s: ["ususHalus"], ciri: "Diare, muntah, kolik difus; nilai derajat dehidrasi.", cek: "Penilaian dehidrasi; feses rutin bila perlu." },
			{ n: "Aneurisma aorta abdominalis", s: ["aorta"], red: true, ciri: "Massa pulsatil di atas pusar, nyeri menjalar ke punggung.", cek: "POCUS aorta." },
		] },
		{ id: "lki", name: "Lumbal kiri", red: "Demam tinggi dengan nyeri ketok + tanda sepsis → urosepsis; obstruksi + infeksi perlu dekompresi segera.", dx: [
			{ n: "Kolik ureter (batu)", s: ["ginjalKi", "ureterKi"], ciri: "Nyeri kolik menjalar ke lipat paha, gelisah, hematuria.", cek: "Urinalisis, USG/CT tanpa kontras." },
			{ n: "Pielonefritis", s: ["ginjalKi"], ciri: "Demam, nyeri ketok sudut kostovertebra kiri, disuria.", cek: "Urinalisis dan kultur urin." },
			{ n: "Kelainan kolon desendens", s: ["kolon"], ciri: "Perubahan pola BAB, BAB berdarah, divertikulitis.", cek: "Darah lengkap, CT/kolonoskopi sesuai indikasi." },
		] },
		{ id: "rik", name: "Iliaka kanan", red: KEHAMILAN_DULU + " Syok atau nyeri hebat mendadak → kehamilan ektopik terganggu/torsio.", dx: [
			{ n: "Apendisitis akut", s: ["apendiks"], ciri: "Nyeri tekan titik McBurney, tanda Rovsing/psoas/obturator positif, demam.", cek: "Darah lengkap, USG; tes kehamilan pada perempuan usia subur." },
			{ n: "Demam tifoid / ileitis terminal", s: ["ileum"], ciri: "Demam bertahap >1 minggu, nyeri kanan bawah; waspada perforasi ileum.", cek: "Darah lengkap, kultur darah; serologi sesuai fasilitas." },
			{ n: "Kehamilan ektopik terganggu", s: ["tubaKa"], red: true, sex: "f", ciri: "Terlambat haid, nyeri perut bawah, perdarahan bercak; syok bila ruptur.", cek: "β-hCG, USG transvaginal (kantong gestasi di luar uterus, cairan bebas)." },
			{ n: "Torsio / kista ovarium", s: ["ovariumKa"], red: true, sex: "f", ciri: "Nyeri mendadak hebat disertai mual-muntah; massa adneksa.", cek: "USG Doppler; laparoskopi segera bila torsio." },
			{ n: "Penyakit radang panggul (PID)", s: ["uterus", "tuba"], sex: "f", ciri: "Nyeri perut bawah (sering bilateral), duh vagina, nyeri goyang serviks, demam.", cek: "Pemeriksaan bimanual, tes kehamilan, swab serviks." },
			{ n: "Batu ureter distal kanan", s: ["ureterKa"], ciri: "Nyeri kolik menjalar ke genital, hematuria.", cek: "Urinalisis, USG/CT." },
			{ n: "Torsio testis (nyeri alih)", s: ["testis"], red: true, sex: "m", ciri: "Nyeri skrotum mendadak dapat dirasakan di perut bawah; testis letak tinggi, refleks kremaster hilang.", cek: "Jangan menunda eksplorasi bedah; USG Doppler bila tidak menunda." },
		] },
		{ id: "hipo", name: "Hipogastrium (suprapubik)", red: KEHAMILAN_DULU + " Retensi urin akut perlu dekompresi (kateter).", dx: [
			{ n: "Sistitis / ISK bawah", s: ["kandungKemih"], ciri: "Disuria, frekuensi, urgensi, nyeri suprapubik.", cek: "Urinalisis (leukosit esterase, nitrit)." },
			{ n: "Retensi urin", s: ["kandungKemih"], ciri: "Tidak bisa berkemih, kandung kemih teraba penuh; pria lansia (BPH) atau efek obat antikolinergik.", cek: "Bladder scan/USG, kateterisasi." },
			{ n: "Abortus / kehamilan ektopik", s: ["uterus", "tuba"], red: true, sex: "f", ciri: "Terlambat haid dengan nyeri kram dan perdarahan pervaginam.", cek: "β-hCG, USG, pemeriksaan spekulum." },
			{ n: "PID / endometritis", s: ["uterus", "tuba"], sex: "f", ciri: "Nyeri perut bawah, duh vagina, demam; endometritis pascapersalinan/abortus.", cek: "Pemeriksaan dalam, swab, darah lengkap." },
			{ n: "Prostatitis akut", s: ["prostat"], sex: "m", ciri: "Demam, disuria, nyeri perineum; prostat nyeri dan hangat (periksa dengan lembut).", cek: "Urinalisis, kultur urin." },
		] },
		{ id: "lik", name: "Iliaka kiri", red: KEHAMILAN_DULU + " BAB berdarah dengan nyeri pada lansia → kolitis iskemik.", dx: [
			{ n: "Divertikulitis", s: ["sigmoid"], ciri: "Nyeri kiri bawah, demam, perubahan pola BAB; lebih sering pada lansia.", cek: "Darah lengkap, CT abdomen." },
			{ n: "Kanker kolorektal (sigmoid)", s: ["sigmoid"], ciri: "Perubahan pola BAB, BAB berdarah/berlendir, BB turun, anemia.", cek: "Colok dubur, kolonoskopi." },
			{ n: "Kolitis iskemik", s: ["kolon"], ciri: "Nyeri kiri disertai BAB berdarah pada lansia dengan penyakit vaskular.", cek: "CT, kolonoskopi." },
			{ n: "Kehamilan ektopik / torsio ovarium kiri", s: ["tubaKi", "ovariumKi"], red: true, sex: "f", ciri: "Terlambat haid atau nyeri mendadak dengan massa adneksa.", cek: "β-hCG, USG transvaginal/Doppler." },
			{ n: "Batu ureter distal kiri", s: ["ureterKi"], ciri: "Nyeri kolik menjalar ke genital, hematuria.", cek: "Urinalisis, USG/CT." },
		] },
	] },
	{ id: "dada", icon: "💔", name: "Nyeri dada", regions: [{ id: "dada", name: "Nyeri dada", red: "Hipotensi, sesak berat, nyeri dengan keringat dingin, defisit neurologis, beda nadi/tekanan darah kanan-kiri.", dx: [
		{ n: "Sindrom koroner akut", s: ["koroner", "jantung"], red: true, ciri: "Nyeri dada seperti ditindih >20 menit, menjalar ke lengan kiri/rahang, keringat dingin.", cek: "EKG 12 sadapan ≤10 menit, troponin serial." },
		{ n: "Diseksi aorta", s: ["aortaToraks"], red: true, ciri: "Nyeri tajam seperti disobek menjalar ke punggung; beda tekanan darah/nadi lengan kanan-kiri.", cek: "CT angiografi; kendalikan tekanan darah dan nyeri." },
		{ n: "Emboli paru", s: ["aPulmonalis", "paru"], red: true, ciri: "Sesak mendadak, nyeri pleuritik, takikardia; risiko imobilisasi, pascaoperasi, kehamilan/nifas, kontrasepsi hormonal.", cek: "Skor Wells, D-dimer, CT angiografi paru." },
		{ n: "Pneumotoraks (tension)", s: ["paru"], red: true, ciri: "Nyeri dada tiba-tiba dan sesak, suara napas menurun, hipersonor; tension: trakea bergeser, syok.", cek: "Tension = diagnosis klinis → dekompresi segera; bila stabil, foto toraks/USG." },
		{ n: "Perikarditis / tamponade", s: ["jantung"], ciri: "Nyeri tajam membaik saat duduk condong ke depan, friction rub; tamponade: trias Beck.", cek: "EKG (ST elevasi difus), ekokardiografi." },
		{ n: "GERD / spasme esofagus", s: ["esofagus"], ciri: "Rasa terbakar retrosternal terkait makan atau berbaring.", cek: "Singkirkan penyebab jantung lebih dulu." },
		{ n: "Kostokondritis / muskuloskeletal", s: ["kosta"], ciri: "Nyeri tajam terlokalisasi yang muncul saat ditekan.", cek: "Diagnosis eksklusi setelah penyebab berbahaya disingkirkan." },
	] }] },
	{ id: "sesak", icon: "😮‍💨", name: "Sesak napas", regions: [{ id: "sesak", name: "Sesak napas", red: "Saturasi rendah, tidak mampu bicara satu kalimat, stridor, sianosis, penurunan kesadaran, silent chest.", dx: [
		{ n: "Asma / PPOK eksaserbasi", s: ["bronkus", "paru"], ciri: "Mengi, ekspirasi memanjang; riwayat asma atau merokok.", cek: "Saturasi O₂, arus puncak ekspirasi, analisis gas darah bila berat." },
		{ n: "Pneumonia", s: ["paru"], ciri: "Demam, batuk produktif, ronki atau suara napas bronkial.", cek: "Foto toraks, darah lengkap, saturasi; nilai CURB-65." },
		{ n: "Tuberkulosis paru", s: ["paru"], ciri: "Batuk ≥2 minggu, demam sore, keringat malam, BB turun.", cek: "Tes cepat molekuler (TCM) dahak, foto toraks." },
		{ n: "Gagal jantung akut / edema paru", s: ["jantung", "paru"], ciri: "Ortopnea, sesak malam hari (PND), ronki basah basal, JVP meningkat, edema tungkai.", cek: "Foto toraks, EKG, NT-proBNP bila tersedia, ekokardiografi." },
		{ n: "Emboli paru", s: ["aPulmonalis"], red: true, ciri: "Sesak mendadak dengan takikardia, kadang hemoptisis; faktor risiko trombosis.", cek: "Skor Wells, D-dimer, CT angiografi paru." },
		{ n: "Sumbatan jalan napas atas / anafilaksis", s: ["laring"], red: true, ciri: "Stridor, suara serak, angioedema, urtikaria setelah paparan alergen.", cek: "Anafilaksis: adrenalin intramuskular segera sesuai protokol, amankan jalan napas." },
	] }] },
	{ id: "kepala", icon: "🤕", name: "Nyeri kepala", regions: [{ id: "kepala", name: "Nyeri kepala", red: "SNOOP: gejala Sistemik (demam, BB turun, kanker, imunokompromais), defisit Neurologis, Onset mendadak, Older (>50 tahun, baru), Pola berubah/progresif/dipengaruhi posisi.", dx: [
		{ n: "Perdarahan subaraknoid", s: ["otak"], red: true, ciri: "Nyeri kepala mendadak terhebat seumur hidup (thunderclap), kaku kuduk, penurunan kesadaran.", cek: "CT kepala tanpa kontras segera; pungsi lumbal bila CT negatif dan kecurigaan tinggi." },
		{ n: "Meningitis / ensefalitis", s: ["otak"], red: true, ciri: "Demam, kaku kuduk, fotofobia, penurunan kesadaran; ruam petekie pada meningokokus.", cek: "Kultur darah, antibiotik empiris tidak boleh ditunda; pungsi lumbal bila aman." },
		{ n: "Stroke / massa intrakranial", s: ["otak"], red: true, ciri: "Defisit neurologis fokal; nyeri kepala progresif memberat pagi hari dengan muntah dan papiledema (TIK meningkat).", cek: "CT/MRI kepala, funduskopi." },
		{ n: "Glaukoma sudut tertutup akut", s: ["mata"], red: true, ciri: "Nyeri mata dan kepala hebat, mata merah, penglihatan kabur dengan halo, pupil mid-dilatasi, mual-muntah.", cek: "Ukur tekanan intraokular; rujuk mata segera." },
		{ n: "Migren", s: ["otak"], ciri: "Berdenyut satu sisi, mual, fotofobia/fonofobia, dapat didahului aura.", cek: "Diagnosis klinis bila pola khas tanpa tanda bahaya." },
		{ n: "Nyeri kepala tipe tegang", s: [], ciri: "Seperti diikat di kedua sisi, tidak diperberat aktivitas fisik.", cek: "Diagnosis klinis." },
	] }] },
	{ id: "pervag", icon: "🩸", name: "Perdarahan pervaginam", sex: "f", regions: [{ id: "pervag", name: "Perdarahan pervaginam", red: "Hemodinamik tidak stabil, kehamilan (β-hCG wajib), perdarahan trimester III (jangan periksa dalam sebelum USG), perdarahan pascamenopause.", dx: [
		{ n: "Abortus", s: ["uterus", "serviks"], red: true, ciri: "Perdarahan dengan nyeri kram pada kehamilan muda; nilai ostium serviks (iminens vs insipiens/inkomplet).", cek: "β-hCG, USG, pemeriksaan spekulum." },
		{ n: "Kehamilan ektopik terganggu", s: ["tuba"], red: true, ciri: "Terlambat haid, nyeri perut bawah, perdarahan sedikit, syok tidak sebanding dengan perdarahan luar.", cek: "β-hCG, USG transvaginal, cairan bebas; resusitasi." },
		{ n: "Plasenta previa", s: ["plasenta", "sbr"], red: true, ciri: "Perdarahan tanpa nyeri pada trimester III, darah merah segar.", cek: "USG; JANGAN periksa dalam (VT)." },
		{ n: "Solusio plasenta", s: ["plasenta", "uterus"], red: true, ciri: "Perdarahan dengan nyeri, uterus tegang seperti papan, gawat janin; risiko hipertensi/preeklamsia, trauma.", cek: "CTG, darah lengkap, faktor koagulasi; terminasi sesuai kondisi ibu-janin." },
		{ n: "Perdarahan uterus abnormal (PALM-COEIN)", s: ["uterus"], ciri: "Di luar kehamilan: Polip, Adenomiosis, Leiomioma, Malignansi/hiperplasia; Koagulopati, Ovulatori, Endometrial, Iatrogenik, Not yet classified.", cek: "Tes kehamilan, darah lengkap, USG transvaginal; biopsi endometrium sesuai usia/risiko." },
		{ n: "Kanker serviks", s: ["serviks"], ciri: "Perdarahan pascasanggama (kontak), keputihan berbau; lesi rapuh mudah berdarah.", cek: "Inspeksi spekulum, IVA/Pap smear, biopsi." },
	] }] },
	{ id: "payudara", icon: "🎀", name: "Benjolan payudara", sex: "f", regions: [{ id: "payudara", name: "Benjolan payudara", red: "Benjolan keras, batas tidak tegas, terfiksasi; retraksi puting baru, cairan puting berdarah, kulit jeruk (peau d'orange), KGB aksila membesar.", dx: [
		{ n: "Fibroadenoma", s: ["lobusMammae"], ciri: "Benjolan bulat kenyal, mudah digerakkan, tidak nyeri; perempuan muda.", cek: "USG payudara; biopsi bila ragu." },
		{ n: "Kista payudara", s: ["lobusMammae"], ciri: "Benjolan bulat licin, dapat nyeri dan berubah dengan siklus haid; sering perimenopause.", cek: "USG (anekoik)." },
		{ n: "Kanker payudara", s: ["lobusMammae", "duktusMammae"], red: true, ciri: "Keras, batas tidak tegas, terfiksasi, umumnya tidak nyeri; retraksi puting, dimpling, peau d'orange, KGB aksila.", cek: "Triple assessment: klinis + pencitraan (USG/mamografi) + biopsi jarum (core)." },
		{ n: "Mastitis / abses", s: ["lobusMammae"], ciri: "Nyeri, merah, hangat, demam saat menyusui; abses: massa berfluktuasi.", cek: "Klinis; USG dan aspirasi/drainase bila abses." },
		{ n: "Kelainan fibrokistik", s: ["lobusMammae"], ciri: "Nyeri dan benjolan difus yang memburuk sebelum haid.", cek: "Klinis; USG bila ada massa dominan." },
		{ n: "Papiloma intraduktal", s: ["duktusMammae"], ciri: "Cairan berdarah dari satu muara duktus.", cek: "USG retroareolar, biopsi." },
	] }] },
];

// ---------------------------------------------------------------- OBGIN KLINIS (model perempuan)
interface Part { s: Spec | Spec[]; t: string; c: string }
interface Topik { id: string; icon: string; name: string; layers: string[]; parts: Part[]; sec: [string, string][] }
const OBGIN: Topik[] = [
	{ id: "ektopik", icon: "📍", name: "Kehamilan ektopik", layers: ["10"], parts: [
		{ s: { b: /^Ampulla of uterine tube$/ }, t: "Ampula — tersering", c: "#ef4444" }, { s: { b: /^Isthmus of uterine tube$/ }, t: "Isthmus — ruptur lebih dini", c: "#f97316" },
		{ s: { b: /^(Fimbria|Infundibulum) of uterine tube$/ }, t: "Fimbria/infundibulum", c: "#eab308" }, { s: { b: /^Cornua$/ }, t: "Kornu (interstisial) — perdarahan hebat", c: "#a855f7" },
		{ s: { b: /^Ovary$/ }, t: "Ovarium (jarang)", c: "#22d3ee" }, { s: { b: /^Uterine cervix$/ }, t: "Serviks (jarang)", c: "#64748b" }],
		sec: [["Kunci anatomi", "Hasil konsepsi berimplantasi di luar kavum uteri, paling sering di ampula tuba. Kehamilan di kornu (pars interstisial) dikelilingi miometrium kaya pembuluh sehingga rupturnya dapat menyebabkan perdarahan masif."],
			["Klinis", "Trias klasik: terlambat haid, nyeri perut bawah, perdarahan pervaginam bercak. KET terganggu: syok yang tidak sebanding dengan perdarahan luar, nyeri bahu (iritasi diafragma), nyeri goyang serviks, kavum Douglas menonjol."],
			["Pemeriksaan", "β-hCG kuantitatif + USG transvaginal: kantong gestasi tidak tampak di uterus, massa adneksa, cairan bebas di kantong Douglas/Morison (FAST)."],
			["Tata laksana", "Hemodinamik tidak stabil → resusitasi dan laparotomi/laparoskopi segera (salpingektomi). Stabil → pilihan medikamentosa atau bedah sesuai kriteria dan pedoman setempat (dosis mengikuti protokol, tidak dicantumkan di sini)."]] },
	{ id: "histerektomi", icon: "🌉", name: "Histerektomi & ureter", layers: ["10", "8", "5"], parts: [
		{ s: { b: /^Uterine artery$/ }, t: "A. uterina (jembatan)", c: "#ef4444" }, { s: { b: /^Ureter$/ }, t: "Ureter (air di bawah jembatan)", c: "#38bdf8" },
		{ s: { b: /^Cardinal ligament$/ }, t: "Lig. kardinale", c: "#a3e635" }, { s: { b: /^Uterosacral ligament$/ }, t: "Lig. uterosakral", c: "#facc15" },
		{ s: { b: /^Suspensory ligament of ovary$/ }, t: "Lig. infundibulopelvikum (a./v. ovarika)", c: "#f472b6" }, { s: { b: /^Uterine cervix$/ }, t: "Serviks", c: "#94a3b8" }],
		sec: [["Kunci anatomi", "A. uterina berjalan di dasar lig. latum dan menyilang DI ATAS ureter ±2 cm lateral serviks (\"air di bawah jembatan\"). Ureter juga dekat lig. infundibulopelvikum di tepi pelvis."],
			["Klinis", "Cedera ureter adalah komplikasi urologis tersering histerektomi: diikat, terpotong, atau terkoagulasi saat menjepit a. uterina, lig. kardinale, atau lig. infundibulopelvikum."],
			["Pencegahan", "Identifikasi jalur ureter sebelum menjepit, klem dekat serviks, dan nilai kecurigaan cedera pascaoperasi (nyeri pinggang, demam, urin keluar dari vagina)."]] },
	{ id: "serviks", icon: "🔬", name: "Skrining kanker serviks", layers: ["10"], parts: [
		{ s: { b: /^External cervical os$/ }, t: "Ostium eksternum — zona transformasi", c: "#ef4444" }, { s: { b: /^Uterine cervix$/ }, t: "Serviks", c: "#f97316" },
		{ s: { b: /^Internal cervical os$/ }, t: "Ostium internum", c: "#eab308" }, { s: { b: /^Cervicovaginal junction$/ }, t: "Forniks", c: "#a855f7" }, { s: { b: /^Vagina$/ }, t: "Vagina", c: "#22d3ee" }],
		sec: [["Kunci anatomi", "Zona transformasi—pertemuan epitel skuamosa ektoserviks dan kolumnar endoserviks di sekitar ostium eksternum—adalah tempat infeksi HPV persisten berkembang menjadi lesi prakanker."],
			["Skrining", "IVA (inspeksi visual asam asetat), Pap smear, atau tes DNA HPV sesuai program nasional. Lesi IVA positif dapat langsung ditangani (krioterapi/termokoagulasi) pada pendekatan see-and-treat bila memenuhi syarat."],
			["Pencegahan", "Vaksinasi HPV pada anak usia sekolah (program imunisasi nasional) dan skrining berkala pada perempuan yang sudah berhubungan seksual."],
			["Tanda bahaya", "Perdarahan pascasanggama, keputihan berbau atau bercampur darah, perdarahan pascamenopause — perlu inspeksi spekulum dan biopsi."]] },
	{ id: "sadanis", icon: "🖐️", name: "Pemeriksaan payudara (SADANIS)", layers: ["10", "9"], parts: [
		{ s: { b: /^Mammary lobe$/ }, t: "Lobus kelenjar", c: "#f472b6" }, { s: { b: /^(Main lactiferous duct|Lactiferous sinus)$/ }, t: "Duktus & sinus laktiferus", c: "#facc15" },
		{ s: { b: /^Nipple$/ }, t: "Puting", c: "#ef4444" }, { s: { b: /^Female areola$/ }, t: "Areola", c: "#fb923c" },
		{ s: { b: /^Suspensory ligament of breast$/ }, t: "Ligamen Cooper", c: "#a3e635" }, { s: { b: /^Interlobar adipose tissue of mammary gland$/ }, t: "Jaringan lemak", c: "#fde68a" }],
		sec: [["Inspeksi", "Pasien duduk dengan lengan di samping, lalu diangkat, lalu tangan di pinggang (otot pektoralis tegang): cari asimetri, lekukan kulit (dimpling), kulit jeruk, retraksi atau perubahan puting."],
			["Palpasi", "Berbaring dengan lengan di atas kepala; tiga jari tengah bagian datar, gerakan melingkar kecil dengan tiga tingkat tekanan (ringan, sedang, dalam), pola vertikal mencakup seluruh payudara hingga ekor aksila, lalu raba KGB aksila dan supraklavikula."],
			["Dokumentasi", "Catat lokasi menurut arah jarum jam dan jarak dari puting, ukuran, konsistensi, mobilitas, dan nyeri. Kuadran lateral atas paling sering menjadi lokasi kanker."],
			["Tanda bahaya", "Benjolan keras terfiksasi, cairan puting berdarah, retraksi puting baru, KGB aksila membesar → rujuk untuk triple assessment."]] },
	{ id: "hap", icon: "🩸", name: "Perdarahan antepartum", layers: ["10", "11"], parts: [
		{ s: [{ g: /^Placenta$/ }, { b: /^(Basal plate|Chorionic plate)$/ }], t: "Plasenta", c: "#ef4444" }, { s: { b: /^(Umbilical cord|Umbilical artery|Umbilical vein)$/ }, t: "Tali pusat (2 arteri, 1 vena)", c: "#38bdf8" },
		{ s: { b: /^Amnion$/ }, t: "Amnion", c: "#e2e8f0" }, { s: { b: /^Lower uterine segment$/ }, t: "Segmen bawah rahim", c: "#facc15" }, { s: { b: /^Internal cervical os$/ }, t: "Ostium internum", c: "#a855f7" }],
		sec: [["Plasenta previa", "Plasenta berimplantasi di segmen bawah rahim hingga menutupi atau mendekati ostium internum. Perdarahan tanpa nyeri, darah merah segar, sering berulang. JANGAN lakukan periksa dalam sebelum lokasi plasenta dipastikan dengan USG."],
			["Solusio plasenta", "Lepasnya plasenta sebelum janin lahir: perdarahan disertai nyeri, uterus tegang seperti papan, gawat janin; dapat terjadi perdarahan tersembunyi. Faktor risiko: hipertensi/preeklamsia, trauma, merokok."],
			["Vasa previa", "Pembuluh janin melintas di selaput ketuban di atas ostium serviks; robeknya menyebabkan perdarahan dari janin dengan gawat janin cepat."],
			["Tindakan awal", "Nilai hemodinamik ibu, pasang akses intravena, periksa darah lengkap dan golongan darah, pantau janin (CTG), rujuk ke fasilitas yang mampu operasi dan transfusi."]] },
	{ id: "torsio", icon: "🌀", name: "Torsio ovarium & kista", layers: ["10"], parts: [
		{ s: { b: /^Ovary$/ }, t: "Ovarium", c: "#f472b6" }, { s: { b: /^Suspensory ligament of ovary$/ }, t: "Lig. infundibulopelvikum (pembuluh ovarium)", c: "#ef4444" },
		{ s: { b: /^Ovarian ligament$/ }, t: "Lig. ovarii proprium", c: "#facc15" }, { s: { b: /^(Ampulla|Isthmus|Infundibulum|Fimbria) of uterine tube$/ }, t: "Tuba uterina", c: "#22d3ee" }],
		sec: [["Kunci anatomi", "Adneksa berputar pada poros lig. infundibulopelvikum dan lig. ovarii proprium; aliran vena terhambat lebih dulu (ovarium membengkak), lalu arteri → nekrosis."],
			["Klinis", "Nyeri perut bawah mendadak hebat, sering hilang-timbul, mual-muntah; massa adneksa (kista/tumor) memperbesar risiko. Dapat terjadi pada kehamilan dan anak."],
			["Pemeriksaan", "USG (ovarium membesar dan edema, tanda whirlpool); Doppler normal TIDAK menyingkirkan torsio. Tes kehamilan untuk membedakan dengan KET."],
			["Tata laksana", "Laparoskopi segera untuk detorsi dan mempertahankan ovarium bila memungkinkan."]] },
	{ id: "prolaps", icon: "⬇️", name: "Penyangga panggul & prolaps", layers: ["10", "8"], parts: [
		{ s: { b: /^Cardinal ligament$/ }, t: "Lig. kardinale (level I)", c: "#a3e635" }, { s: { b: /^Uterosacral ligament$/ }, t: "Lig. uterosakral (level I)", c: "#facc15" },
		{ s: { b: /^Round ligament of uterus$/ }, t: "Lig. teres uteri", c: "#f472b6" }, { s: { b: /^Uterine cervix$/ }, t: "Serviks", c: "#ef4444" },
		{ s: [{ g: /^Urinary bladder$/ }, { b: /^Fundus of urinary bladder$/ }], t: "Kandung kemih (sistokel)", c: "#38bdf8" }, { s: { b: /^(Rectum|Vagina)$/ }, t: "Vagina & rektum (rektokel)", c: "#94a3b8" }],
		sec: [["Kunci anatomi", "Teori tiga level DeLancey: level I (lig. kardinale–uterosakral menggantung serviks & puncak vagina), level II (fasia endopelvik melekatkan dinding vagina ke arkus tendineus), level III (badan perineum dan diafragma urogenital)."],
			["Klinis", "Rasa ada yang turun/benjolan di vagina, berat di panggul, gangguan berkemih atau BAB. Faktor risiko: persalinan pervaginam, usia lanjut/menopause, obesitas, batuk kronik, konstipasi."],
			["Pemeriksaan", "Inspeksi saat mengedan (Valsava), spekulum Sims untuk menilai kompartemen anterior/apikal/posterior; derajat dicatat dengan POP-Q."],
			["Tata laksana", "Latihan otot dasar panggul, pesarium, atau operasi rekonstruksi sesuai derajat dan keluhan."]] },
	{ id: "tfu", icon: "📏", name: "Tinggi fundus uteri", layers: ["10", "11", "1"], parts: [
		{ s: { b: /^Fundus of uterus$/ }, t: "Fundus uteri", c: "#ef4444" }, { s: { b: /^Body of uterus$/ }, t: "Korpus uteri", c: "#f472b6" },
		{ s: [{ g: /^Placenta$/ }, { b: /^Amnion$/ }], t: "Plasenta & amnion", c: "#a855f7" }, { s: [{ g: /^Pubis$/ }, { b: /^(Pubis compact bone|Hip bone|Pubic symphysis)$/ }], t: "Os pubis (patokan simfisis)", c: "#e2e8f0" }],
		sec: [["Patokan klasik", "Sekitar 12 minggu fundus mulai teraba di atas simfisis; sekitar 20 minggu setinggi pusar; sekitar 36 minggu mendekati prosesus xifoideus, lalu dapat turun saat kepala masuk panggul."],
			["Pengukuran", "Dengan pita ukur dari tepi atas simfisis ke puncak fundus; pada usia kehamilan sekitar 20–34 minggu, TFU (cm) kira-kira sama dengan usia kehamilan (minggu) — patokan McDonald."],
			["Interpretasi", "TFU lebih kecil dari usia kehamilan: salah hitung HPHT, pertumbuhan janin terhambat, oligohidramnion. Lebih besar: kehamilan ganda, makrosomia, polihidramnion, mioma. Konfirmasi dengan USG."],
			["Catatan model", "Model sumber menampilkan uterus tidak hamil dan organ kehamilan (plasenta, amnion, tali pusat) sebagai bagian terpisah — patokan di atas bersifat konsep, bukan skala model."]] },
];

// ---------------------------------------------------------------- status
const KS = { k: "perut", r: "rik", dx: -1 };
const OS = { t: "ektopik", p: -1 };
const sex = () => (isFemale() ? "f" : "m");
const objsOf = (keys: (keyof typeof SP)[]) => { const out: AObj[] = []; const seen = new Set<number>(); for (const k of keys) for (const o of resolve(SP[k])) if (!seen.has(o.i)) { seen.add(o.i); out.push(o); } return out; };

function showDx(c: Ctx, d: Dx | null, reg: Reg) {
	c.v.pins = [];
	const keys = d ? d.s : [...new Set(reg.dx.filter((x) => !x.sex || x.sex === sex()).flatMap((x) => x.s))];
	const os = objsOf(keys);
	if (!os.length) { c.v.setGlow([]); c.v.select(null); if (d && d.s.length) c.toast("Organ terkait tidak ada pada model yang aktif"); return; }
	const ctxObjs = d ? objsOf([...new Set(reg.dx.filter((x) => !x.sex || x.sex === sex()).flatMap((x) => x.s))]) : os;
	const need = sysOf(ctxObjs); const cur = c.layers();
	c.setLayers([...new Set([...cur.filter((x) => x !== "9" && x !== "4"), ...need])]);
	highlight(c.v, os, d ? d.n : reg.name, d?.red ? 0xef4444 : 0x22d3ee, false);
	// bingkai: seluruh organ kandidat regio (konteks), bukan hanya organ terpilih yang kecil
	c.v.focus(ctxObjs.filter((o) => !o.defHidden).length ? ctxObjs.filter((o) => !o.defHidden) : ctxObjs);
	// organ lain diredupkan agar organ yang disorot (cahaya tembus) menonjol
	for (const id of c.layers()) if (c.v.sys.has(id)) c.v.setOpacity(id, d ? 0.2 : 0.5);
	// penanda berlabel pada organ diagnosis terpilih (per kelompok organ, maks. 3)
	if (d) {
		const C = centerOf(c.v, ctxObjs); const cam = c.v.camPos(); const pins: typeof c.v.pins = [];
		for (const k of d.s.slice(0, 3)) {
			const os2 = resolve(SP[k]).filter((o) => !o.defHidden); if (!os2.length) continue;
			const big = os2.reduce((a, o) => (o.vn > a.vn ? o : a));
			pins.push({ c: outerPoint(big, C, cam), text: shortName(big).replace(/ \d+( (kiri|kanan))?$/, "$1"), color: d.red ? "#ef4444" : "#0ea5e9", big: true });
		}
		window.setTimeout(() => { c.v.pins = pins; c.v.requestRender(); }, 650);
	}
}
function showTopic(c: Ctx, t: Topik, only = -1) {
	const all: AObj[] = []; const pins: typeof c.v.pins = [];
	const groups = t.parts.map((p) => resolve(p.s));
	for (const os of groups) for (const o of os) all.push(o);
	if (!all.length) { c.toast("Bagian topik ini tidak ada pada model aktif"); return; }
	c.setLayers([...new Set([...t.layers, ...sysOf(all)])]);
	c.v.show(all.filter((o) => !o.defHidden || /Broad ligament|Cardinal|Uterosacral/.test(o.base)));
	const focusSet = only >= 0 ? groups[only] : all;
	const C = centerOf(c.v, all); const cam = c.v.camPos();
	t.parts.forEach((p, i) => {
		const os = groups[i]; if (!os.length || (only >= 0 && only !== i)) return;
		const big = os.reduce((a, o) => (o.vn > a.vn ? o : a));
		pins.push({ c: outerPoint(big, C, cam), text: p.t, color: p.c, id: "ob:" + i });
	});
	c.v.select(null, focusSet.map((o) => o.i), only >= 0 ? t.parts[only].t : t.name);
	c.v.setGlow(only >= 0 ? focusSet : [], 0xfacc15);
	c.v.focus(focusSet.filter((o) => !o.defHidden).length ? focusSet.filter((o) => !o.defHidden) : focusSet);
	window.setTimeout(() => { c.v.pins = pins; c.v.requestRender(); }, 500);
}

export function registerKlinis56() {
	regMode({
		id: "c:keluhan", cat: "klinis", icon: "🧭", label: "Penalaran klinis (keluhan → DD)", models: ["m", "f"],
		desc: "Pilih keluhan dan regio → diagnosis banding dengan ciri pembeda, pemeriksaan awal, dan tanda bahaya; organ terkait menyala di model 3D.",
		layers: ["1", "8", "5"],
		enter: (c) => { c.v.labelOn = false; const k = KELUHAN.find((x) => x.id === KS.k)!; const r = k.regions.find((x) => x.id === KS.r) ?? k.regions[0]; KS.r = r.id; window.setTimeout(() => showDx(c, KS.dx >= 0 ? r.dx[KS.dx] ?? null : null, r), 60); },
		exit: (c) => { c.v.labelOn = true; c.v.pins = []; c.v.setGlow([]); },
		pick: (c, o) => { if (o) c.toast(nameOf(o)); },
		panel: (c, el) => keluhanPanel(c, el),
	});
	regMode({
		id: "c:obgin", cat: "klinis", icon: "🤰", label: "Obgin klinis", models: ["f"],
		desc: "Model perempuan: kehamilan ektopik, histerektomi & ureter, skrining serviks, SADANIS, perdarahan antepartum, torsio ovarium, prolaps, tinggi fundus.",
		layers: ["10", "1"],
		enter: (c) => { c.v.labelOn = false; const t = OBGIN.find((x) => x.id === OS.t) ?? OBGIN[0]; window.setTimeout(() => showTopic(c, t, OS.p), 60); },
		exit: (c) => { c.v.labelOn = true; c.v.pins = []; c.v.setGlow([]); },
		pin: (c, id) => { if (id.startsWith("ob:")) { OS.p = Number(id.slice(3)); const t = OBGIN.find((x) => x.id === OS.t)!; showTopic(c, t, OS.p); c.redraw(); } },
		panel: (c, el) => obginPanel(c, el),
	});
}

function keluhanPanel(c: Ctx, el: HTMLElement) {
	const f = sex() === "f";
	const ks = el.createDiv("mp-kl-ks");
	for (const k of KELUHAN) {
		const b = ks.createEl("button", { cls: "mp-kl-k" + (KS.k === k.id ? " is-on" : "") + (k.sex === "f" && !f ? " is-dim" : ""), attr: { "aria-pressed": String(KS.k === k.id) } });
		b.createSpan({ cls: "mp-kl-ki", text: k.icon }); b.createSpan({ text: k.name });
		b.onclick = () => { KS.k = k.id; KS.r = k.regions[0].id; KS.dx = -1; showDx(c, null, k.regions[0]); c.redraw(); };
	}
	const k = KELUHAN.find((x) => x.id === KS.k)!;
	if (k.sex === "f" && !f) el.createDiv({ cls: "mp-os-note", text: "♀ Organ untuk keluhan ini ada di model perempuan — ganti lewat tombol Model dan mutu di kepala Anatomy Lab agar organnya menyala." });
	const reg = k.regions.find((x) => x.id === KS.r) ?? k.regions[0];
	if (k.grid) {
		el.createDiv({ cls: "mp-kl-cap", text: "Ketuk regio · sisi kiri gambar = kanan pasien" });
		const g = el.createDiv("mp-kl-grid");
		for (const r of k.regions) {
			const b = g.createEl("button", { cls: "mp-kl-cell" + (r.id === reg.id ? " is-on" : ""), text: r.name, attr: { "aria-pressed": String(r.id === reg.id) } });
			b.onclick = () => { KS.r = r.id; KS.dx = -1; showDx(c, null, r); c.redraw(); };
		}
	}
	const red = el.createDiv("mp-kl-red"); red.createSpan({ cls: "mp-kl-redh", text: "🚩 Tanda bahaya: " }); red.createSpan({ text: reg.red });
	el.createDiv({ cls: "mp-x3-ph", text: `🧭 Diagnosis banding — ${reg.name}` });
	const list = el.createDiv("mp-kl-dxs");
	reg.dx.forEach((d, i) => {
		const off = !!d.sex && d.sex !== sex();
		const card = list.createDiv("mp-kl-dx" + (d.red ? " is-red" : "") + (KS.dx === i ? " is-on" : "") + (off ? " is-off" : ""));
		const h = card.createEl("button", { cls: "mp-kl-dxh", attr: { "aria-expanded": String(KS.dx === i) } });
		h.createSpan({ cls: "mp-kl-dxn", text: `${d.red ? "🚨 " : ""}${d.n}` });
		if (d.sex) h.createSpan({ cls: "mp-kl-sex", text: d.sex === "f" ? "♀" : "♂" });
		h.onclick = () => { KS.dx = KS.dx === i ? -1 : i; showDx(c, KS.dx >= 0 ? d : null, reg); c.redraw(); };
		if (KS.dx === i || reg.dx.length <= 3) {
			const b = card.createDiv("mp-kl-dxb");
			const p1 = b.createDiv(); p1.createSpan({ cls: "mp-kl-l", text: "Ciri pembeda " }); p1.createSpan({ text: d.ciri });
			const p2 = b.createDiv(); p2.createSpan({ cls: "mp-kl-l", text: "Pemeriksaan awal " }); p2.createSpan({ text: d.cek });
			if (off) b.createDiv({ cls: "mp-small mp-muted", text: d.sex === "f" ? "Khusus pasien perempuan." : "Khusus pasien laki-laki." });
		}
	});
	el.createDiv({ cls: "mp-small mp-muted", text: "Urutan bukan peringkat kemungkinan. Materi edukasi penalaran klinis — keputusan tetap berdasarkan anamnesis, pemeriksaan, dan pedoman praktik klinis setempat." });
}

function obginPanel(c: Ctx, el: HTMLElement) {
	const ts = el.createDiv("mp-kl-ks");
	for (const t of OBGIN) {
		const b = ts.createEl("button", { cls: "mp-kl-k" + (OS.t === t.id ? " is-on" : ""), attr: { "aria-pressed": String(OS.t === t.id) } });
		b.createSpan({ cls: "mp-kl-ki", text: t.icon }); b.createSpan({ text: t.name });
		b.onclick = () => { OS.t = t.id; OS.p = -1; showTopic(c, t); c.redraw(); };
	}
	const t = OBGIN.find((x) => x.id === OS.t)!;
	el.createDiv({ cls: "mp-x3-ph", text: `${t.icon} ${t.name}` });
	const lg = el.createDiv("mp-kl-legend");
	t.parts.forEach((p, i) => {
		const n = resolve(p.s).length;
		const b = lg.createEl("button", { cls: "mp-kl-lg" + (OS.p === i ? " is-on" : "") + (n ? "" : " is-off") });
		b.style.setProperty("--pc", p.c);
		b.createSpan({ cls: "mp-kl-dot" }); b.createSpan({ text: p.t });
		b.onclick = () => { if (!n) { c.toast("Bagian ini tidak ada di model"); return; } OS.p = OS.p === i ? -1 : i; showTopic(c, t, OS.p); c.redraw(); };
	});
	for (const [h, tx] of t.sec) { const s = el.createDiv("mp-kl-sec"); s.createDiv({ cls: "mp-kl-sech", text: h }); s.createDiv({ text: tx }); }
	el.createDiv({ cls: "mp-small mp-muted", text: "Ketuk label pada model atau legenda untuk menyorot. Materi edukasi; tata laksana mengikuti PNPK/pedoman setempat." });
}
