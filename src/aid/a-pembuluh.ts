// MedPro 3.0 — JANTUNG & ARTERI.
import type { AInfo } from "./index";

/** Generator: pembuluh segmental paru & cabang a. serebri media. */
export function GEN_PEMBULUH(base: string): AInfo | undefined {
	let m: RegExpExecArray | null;
	const SEG: Record<string, string> = { "Apical": "apikal", "Anterior": "anterior", "Posterior": "posterior", "Medial": "medial", "Lateral": "lateral", "Superior": "superior", "Apicoposterior": "apikoposterior",
		"Anterior basal": "basal anterior", "Posterior basal": "basal posterior", "Lateral basal": "basal lateral", "Medial basal": "basal medial", "Superior basal": "basal superior", "Inferior basal": "basal inferior",
		"Superior lingular": "lingula superior", "Inferior lingular": "lingula inferior", "Lingular": "lingula" };
	if ((m = /^(.+?) (segmental artery|lingular artery|lobar artery) of (right|left) lung$/.exec(base))) {
		const side = m[3] === "right" ? "kanan" : "kiri";
		const lobar = m[2] === "lobar artery";
		const nm = lobar ? `${m[1] === "Superior" ? "lobus atas" : m[1] === "Middle" ? "lobus tengah" : "lobus bawah"}` : `segmen ${SEG[m[1] + (m[2] === "lingular artery" ? " lingular" : "")] ?? SEG[m[1]] ?? m[1].toLowerCase()}`;
		return { gen: true, id: `A. ${lobar ? "lobaris" : "segmentalis"} ${nm} paru ${side}`, aw: `arteri paru ${nm} ${side}`,
			d: `Cabang a. pulmonalis ${side} yang membawa darah miskin oksigen ke ${nm} paru ${side}; berjalan berdampingan dengan bronkus ${lobar ? "lobaris" : "segmentalis"} yang sesuai (bronkovaskular).`,
			f: `A. pulmonalis ${side}`, t: `${nm[0].toUpperCase() + nm.slice(1)} paru ${side}`,
			k: "Emboli paru dapat menyumbat arteri lobaris/segmental (CT angiografi paru); segmen bronkopulmoner adalah unit bedah reseksi paru." };
	}
	if ((m = /^(.+?) vein of (right|left) lung$/.exec(base))) {
		const side = m[2] === "right" ? "kanan" : "kiri"; const nm = SEG[m[1]] ?? m[1].toLowerCase();
		return { gen: true, id: `V. pulmonalis segmen ${nm} paru ${side}`, aw: `vena paru ${side}`,
			d: `Vena intersegmental yang mengalirkan darah kaya oksigen dari segmen ${nm} paru ${side} menuju v. pulmonalis lalu atrium kiri; berjalan di antara segmen, bukan bersama bronkus.`,
			f: `V. pulmonalis ${side} → atrium kiri` };
	}
	if ((m = /^Middle cerebral artery \((M\d)[ -]?(segment)?\)$/.exec(base)) || /^(Proximal|Distal) lateral striate branches$/.test(base) || /^Insular branches of middle cerebral artery/.test(base)) {
		const seg = m ? m[1] : /striate/.test(base) ? "M1" : "M2";
		const T: Record<string, [string, string]> = { M1: ["Segmen sfenoidal (horizontal) dari bifurkasio karotis hingga limen insula; memberi cabang lentikulostriata ke ganglia basal dan kapsula interna.", "Oklusi M1: hemiplegia dan hemianestesia kontralateral (wajah-lengan > tungkai), afasia (hemisfer dominan) atau neglect, deviasi mata ke sisi lesi."],
			M2: ["Segmen insular: cabang-cabang (superior dan inferior) yang berjalan di permukaan insula.", "Oklusi divisi superior: kelemahan wajah-lengan dan afasia Broca; divisi inferior: afasia Wernicke atau neglect tanpa kelemahan berat."],
			M3: ["Segmen operkular: cabang yang keluar dari fisura lateralis menuju permukaan korteks.", "Oklusi cabang kortikal menyebabkan defisit fokal sesuai area korteks."] };
		const t = T[seg] ?? T.M2;
		if (/striate/.test(base)) return { gen: true, id: `Aa. lenticulostriatae (${/Proximal/.test(base) ? "proksimal" : "distal"})`, aw: "arteri lentikulostriata, pembuluh stroke",
			d: "Cabang perforans kecil dari M1 yang masuk ke substansia perforata anterior untuk memperdarahi putamen, kaudatus, dan kapsula interna.", f: "A. cerebri media (M1)", t: "Ganglia basal dan kapsula interna",
			k: "Arteri terminal yang rapuh pada hipertensi kronik: perdarahan intraserebral putamen tersering dan infark lakunar (hemiparesis motorik murni)." };
		return { gen: true, id: `A. cerebri media (${seg})`, aw: "arteri otak tengah, mca", d: t[0], f: "A. carotis interna", t: "Permukaan lateral hemisfer: korteks motorik/sensorik wajah dan lengan, area bicara", k: t[1] };
	}
	const MCAB: Record<string, [string, string]> = {
		"Anterior temporal branch": ["A. temporalis anterior (cabang MCA)", "lobus temporal anterior"],
		"Posterior temporal branch": ["A. temporalis posterior (cabang MCA)", "girus temporal superior posterior (area Wernicke)"],
		"Temporal branches of middle cerebral artery": ["Rami temporales a. cerebri media", "lobus temporal lateral"],
		"Branch to angular gyrus": ["A. girus angularis", "girus angularis (membaca-menulis, sindrom Gerstmann)"],
		"Temporo-occipital branch": ["A. temporo-oksipitalis", "peralihan temporal–oksipital"],
		"Prefrontal artery": ["A. prefrontalis", "korteks prefrontal lateral"],
		"Lateral frontobasal artery": ["A. frontobasalis lateralis (orbitofrontal)", "permukaan orbital lobus frontal"],
		"Posterior parietal artery": ["A. parietalis posterior", "lobulus parietal superior dan inferior"],
		"Artery of central sulcus": ["A. sulci centralis (rolandik)", "korteks motorik dan sensorik primer daerah wajah-lengan"],
		"Artery of precentral sulcus": ["A. sulci precentralis (prerolandik)", "girus presentral dan area Broca"],
		"Postcentral arterial branch": ["A. sulci postcentralis", "girus postsentral (sensorik)"],
		"Parietal branches of middle cerebral artery": ["Rami parietales a. cerebri media", "lobus parietal lateral"],
	};
	if (MCAB[base]) return { gen: true, id: MCAB[base][0], d: `Cabang kortikal a. cerebri media yang memperdarahi ${MCAB[base][1]}.`, f: "A. cerebri media (M2–M3)", t: MCAB[base][1], k: "Infark cabang MCA menimbulkan defisit kortikal fokal (afasia, neglect, kelemahan wajah-lengan) sesuai wilayahnya." };
	return undefined;
}

export const A_PEMBULUH = `
@Inferior leaflet of right atrioventricular valve || Septal leaflet of right atrioventricular valve
id Kuspis katup trikuspid (inferior/septal)
aw daun katup trikuspid
d Daun katup trikuspid (katup AV kanan) yang ditambatkan korda tendinea ke otot papilaris ventrikel kanan; menutup saat sistol agar darah tidak kembali ke atrium kanan.
k Regurgitasi trikuspid (hipertensi pulmonal, endokarditis pada pengguna narkoba suntik): bising pansistolik di parasternal kiri bawah yang mengeras saat inspirasi (Carvallo).
@Posterior leaflet of left atrioventricular valve
id Kuspis posterior katup mitral
aw daun katup mitral
d Daun belakang katup mitral (bikuspid) yang lebih kecil dan berbentuk sabit; bersama kuspis anterior menutup orifisium AV kiri saat sistol.
k Prolaps katup mitral sering melibatkan kuspis posterior: klik midsistolik + bising sistolik akhir di apeks.
@Left coronary leaflet || Non-coronary leaflet || Right coronary leaflet
id Kuspis katup aorta (koroner kiri/kanan/nonkoroner)
aw daun katup aorta
d Tiga daun semilunar katup aorta; di belakang kuspis koroner kiri dan kanan terdapat sinus Valsalva tempat keluarnya a. koronaria.
k Stenosis aorta (kalsifikasi pada lansia, katup bikuspid kongenital): bising ejeksi di ICS 2 kanan menjalar ke karotis, angina, sinkop, sesak.
@Anterior semilunar leaflet of pulmonary valve || Left semilunar leaflet of pulmonary valve || Right semilunar leaflet of pulmonary valve
id Kuspis katup pulmonal
d Tiga daun semilunar katup pulmonal di pangkal trunkus pulmonalis; mencegah aliran balik ke ventrikel kanan saat diastol.
k Stenosis pulmonal (kongenital, tetralogi Fallot): bising ejeksi di ICS 2 kiri.
@Right atrium
la Atrium dextrum
id Atrium kanan (serambi kanan)
aw serambi kanan jantung
d Ruang jantung penerima darah vena sistemik dari v. kava superior, v. kava inferior, dan sinus koronarius. Berisi nodus SA (pemacu jantung, di dekat muara VKS), nodus AV, dan fossa ovalis (sisa foramen ovale).
k Pembesaran atrium kanan (P pulmonal di EKG); ujung kateter CVC ideal di pertemuan VKS–atrium kanan; PFO menjadi jalur emboli paradoksal.
@Right ventricle
la Ventriculus dexter
id Ventrikel kanan (bilik kanan)
aw bilik kanan jantung
d Ruang jantung paling anterior (di belakang sternum) yang memompa darah ke trunkus pulmonalis melalui katup pulmonal; dindingnya lebih tipis daripada ventrikel kiri dan memiliki trabekula septomarginalis (moderator band).
k Infark ventrikel kanan (sering bersama infark inferior): hipotensi + JVP naik + paru bersih — hindari nitrat, beri cairan. Cor pulmonale pada penyakit paru kronik.
@Left atrium
la Atrium sinistrum
id Atrium kiri (serambi kiri)
aw serambi kiri jantung
d Ruang jantung paling posterior yang menerima darah kaya oksigen dari empat v. pulmonalis; aurikulanya menjadi tempat tersering terbentuknya trombus.
k Fibrilasi atrium → trombus di aurikula kiri → stroke emboli (skor CHA2DS2-VASc). Pembesaran atrium kiri pada stenosis mitral dapat menekan esofagus (disfagia) atau n. laringeus rekuren (Ortner).
@Left ventricle
la Ventriculus sinister
id Ventrikel kiri (bilik kiri)
aw bilik kiri jantung
d Ruang jantung berdinding paling tebal (±3× ventrikel kanan) yang memompa darah ke aorta melalui katup aorta; membentuk apeks jantung (iktus kordis di ICS 5 linea midklavikula kiri).
k Hipertrofi ventrikel kiri pada hipertensi; gagal jantung (EF menurun); infark dinding anterior (LAD) dan lateral (sirkumfleksa); trombus mural pasca infark anterior luas.
@Inferior papillary muscle of right ventricle || Anterior papillary muscle of right ventricle || Septal papillary muscle of right ventricle
id M. papillaris ventrikel kanan
d Tonjolan otot di dinding ventrikel kanan yang menambatkan korda tendinea katup trikuspid; berkontraksi saat sistol agar daun katup tidak terbalik ke atrium.
@Inferior papillary muscle of left ventricle
id M. papillaris posteromedial ventrikel kiri
d Otot papilaris ventrikel kiri yang menambatkan korda katup mitral; hanya diperdarahi satu arteri (biasanya RCA/PDA).
k Rentan ruptur pada infark inferior (hari 3–5) → regurgitasi mitral akut dan edema paru mendadak.
@Pulmonary trunk || Bifurcation of pulmonary trunk
id Truncus pulmonalis
aw batang arteri paru
d Pembuluh besar dari ventrikel kanan yang bercabang (setinggi T5) menjadi a. pulmonalis kanan dan kiri; membawa darah miskin oksigen ke paru.
f Ventrikel kanan
b A. pulmonalis dextra dan sinistra
k Emboli pelana (saddle embolus) di bifurkasio menyebabkan syok obstruktif; dilatasi pada hipertensi pulmonal. Duktus arteriosus (paten pada PDA) menghubungkan bifurkasio dengan arkus aorta.
@Left pulmonary artery || Right pulmonary artery
id A. pulmonalis (dextra/sinistra)
aw arteri paru kanan kiri
d Cabang trunkus pulmonalis yang masuk hilus paru; yang kanan lebih panjang dan lewat di bawah arkus aorta, yang kiri melengkung di atas bronkus utama kiri.
f Truncus pulmonalis
b A. lobaris dan segmentalis
k Lokasi emboli paru; pada foto toraks, pembesarannya tampak sebagai hilus yang menonjol.
@Right coronary artery
la Arteria coronaria dextra
id A. coronaria dextra (RCA)
aw arteri koroner kanan, rca
d Keluar dari sinus aorta kanan, berjalan di sulkus koroner kanan. Pada ±85% orang (dominan kanan) memberi a. desendens posterior (PDA). Biasanya memperdarahi nodus SA (60%) dan nodus AV (80–90%).
f Aorta asendens (sinus koroner kanan)
b A. marginalis kanan, cabang nodus SA dan AV, a. desendens posterior, cabang inferolateral
t Atrium dan ventrikel kanan, dinding inferior ventrikel kiri, sepertiga posterior septum
k Oklusi RCA: infark inferior (ST elevasi II, III, aVF), sering dengan bradikardia/blok AV dan infark ventrikel kanan.
@Left coronary artery
la Arteria coronaria sinistra
id A. coronaria sinistra (left main)
aw arteri koroner kiri utama, left main
d Batang pendek dari sinus aorta kiri yang segera bercabang menjadi LAD dan sirkumfleksa.
f Aorta asendens (sinus koroner kiri)
b A. interventricularis anterior (LAD), a. circumflexa
t Sebagian besar ventrikel kiri
k Stenosis left main sangat berbahaya (widow maker equivalent) — ST elevasi aVR dengan depresi ST luas.
@Anterior interventricular artery
id A. interventricularis anterior (LAD)
aw lad, arteri koroner depan, widow maker
d Cabang a. koronaria kiri yang turun di sulkus interventrikularis anterior menuju apeks; memberi cabang diagonal dan septal.
f A. coronaria sinistra
b Rami diagonales, rami septales
t Dinding anterior ventrikel kiri, apeks, dua pertiga anterior septum (termasuk berkas His–cabang berkas)
k Oklusi proksimal LAD: infark anterior luas (ST elevasi V1–V4) — "widow maker"; risiko gagal jantung, trombus apeks, dan blok cabang berkas.
@Septal branches of anterior interventricular artery
id Rami septales a. interventricularis anterior
d Cabang perforans dari LAD yang masuk ke septum interventrikular dan memperdarahi dua pertiga anterior septum serta sistem konduksi.
k Target ablasi septum alkohol pada kardiomiopati hipertrofik obstruktif.
@Circumflex artery of heart
id A. circumflexa (LCx)
aw arteri sirkumfleksa, lcx
d Cabang a. koronaria kiri yang melingkar di sulkus koroner kiri ke belakang; memberi cabang marginal tumpul (OM).
f A. coronaria sinistra
b Rami marginales obtusi, kadang a. desendens posterior (dominan kiri)
t Dinding lateral dan posterior ventrikel kiri, atrium kiri
k Oklusi sirkumfleksa (infark lateral/posterior) sering "tersembunyi" di EKG — cari depresi ST V1–V3 dan pasang V7–V9.
@Right inferolateral branch of right coronary artery
id Ramus inferolateralis a. coronariae dextrae
d Cabang distal RCA yang memperdarahi dinding inferolateral ventrikel kiri pada sistem dominan kanan.
@Brachiocephalic trunk
id Truncus brachiocephalicus
aw arteri brakiosefalika, arteri tanpa nama
d Cabang pertama dan terbesar arkus aorta yang naik ke kanan lalu bercabang di belakang sendi sternoklavikular kanan menjadi a. karotis komunis kanan dan a. subklavia kanan.
f Arkus aorta
b A. carotis communis dextra, a. subclavia dextra
k Erosi trunkus oleh kanul trakeostomi letak rendah dapat menyebabkan perdarahan masif (fistula trakeo-inominata).
@Right common carotid artery || Left common carotid artery
id A. carotis communis (dextra/sinistra)
aw arteri leher, arteri karotis
d Arteri utama leher (kanan dari trunkus brakiosefalika, kiri langsung dari arkus aorta) yang naik di dalam selubung karotis bersama v. jugularis interna dan n. vagus, lalu bercabang setinggi tepi atas kartilago tiroid (C3–C4) menjadi a. karotis interna dan eksterna.
f Kanan: truncus brachiocephalicus; kiri: arcus aortae
b A. carotis interna, a. carotis externa
k Nadi karotis diraba di tepi depan SKM setinggi kartilago tiroid saat RJP; bruit karotis dan stenosis karotis sebagai sumber stroke/TIA; sinus karotis di bifurkasio (pijat sinus karotis untuk SVT).
@Right subclavian artery || Left subclavian artery
id A. subclavia (dextra/sinistra)
aw arteri bawah selangka
d Arteri yang melengkung di atas kosta I di belakang m. scalenus anterior menuju lengan; kanan dari trunkus brakiosefalika, kiri dari arkus aorta. Menjadi a. aksilaris di tepi luar kosta I.
f Kanan: truncus brachiocephalicus; kiri: arcus aortae
b A. vertebralis, a. thoracica interna, truncus thyrocervicalis, truncus costocervicalis, a. dorsalis scapulae
k Subclavian steal syndrome (stenosis proksimal → aliran balik di a. vertebralis, pusing saat menggerakkan lengan); tekanan darah lengan beda >15 mmHg. Pungsi arteri tak sengaja saat pemasangan CVC subklavia.
@Aortic arch
la Arcus aortae
id Arcus aortae
aw lengkung aorta
d Lanjutan aorta asendens yang melengkung ke kiri-belakang di atas hilus paru kiri (setinggi angulus sterni, T4). Memberi tiga cabang: trunkus brakiosefalika, a. karotis komunis kiri, dan a. subklavia kiri. N. laringeus rekuren kiri melingkar di bawahnya.
f Aorta asendens
b Truncus brachiocephalicus, a. carotis communis sinistra, a. subclavia sinistra
k Diseksi aorta; aneurisma arkus dapat menekan n. laringeus rekuren kiri (suara serak); koarktasio aorta distal dari a. subklavia kiri (TD lengan > tungkai, rib notching).
@Ascending aorta
la Aorta ascendens
id Aorta ascendens
aw aorta naik
d Bagian pertama aorta dari katup aorta naik ±5 cm di dalam perikardium; satu-satunya cabangnya adalah a. koronaria kanan dan kiri dari sinus Valsalva.
f Ventrikel kiri
b A. coronaria dextra dan sinistra
k Diseksi tipe A Stanford (melibatkan aorta asendens) adalah kegawatan bedah: nyeri dada robek menjalar ke punggung, beda TD lengan, mediastinum melebar.
@Thoracic aorta
la Aorta thoracica (descendens)
id Aorta thoracica (aorta desendens torakal)
aw aorta dada
d Lanjutan arkus aorta yang turun di mediastinum posterior di kiri vertebra torakal hingga hiatus aortikus diafragma (T12), lalu menjadi aorta abdominalis.
f Arcus aortae
b A. intercostales posteriores III–XI, a. subcostalis, a. bronchiales, a. esophageae, a. phrenicae superiores
k Diseksi tipe B; ruptur traumatik aorta di isthmus (setelah a. subklavia kiri) pada trauma deselerasi.
@Posterior intercostal arteries || First posterior intercostal artery || Second posterior intercostal artery || Supreme intercostal artery
id Aa. intercostales posteriores
aw arteri sela iga
d Arteri yang berjalan di sulkus kosta bersama vena dan saraf interkostal (urutan dari atas: V-A-N). Sela iga I–II dari a. intercostalis suprema (trunkus kostoservikal), sisanya dari aorta torakal.
f Aorta thoracica; I–II dari a. intercostalis suprema
t Dinding dada, otot interkostal, kulit, medula spinalis (ramus spinalis)
k Jarum torakosentesis/WSD masuk di tepi atas iga agar tidak melukai arteri; pada koarktasio aorta melebar sebagai kolateral (rib notching).
@Subcostal artery
id A. subcostalis
d Pasangan terakhir cabang segmental aorta torakal yang berjalan di bawah kosta XII.
f Aorta thoracica
t Dinding perut atas-belakang
@Superior phrenic arteries
id Aa. phrenicae superiores
d Cabang kecil aorta torakal bawah ke permukaan atas bagian belakang diafragma.
f Aorta thoracica
t Diafragma posterior
@Inferior phrenic artery
id A. phrenica inferior
d Cabang pertama aorta abdominalis (setinggi T12) yang memperdarahi permukaan bawah diafragma dan memberi a. suprarenalis superior.
f Aorta abdominalis
t Diafragma, kelenjar adrenal
@Inferior suprarenal artery
id A. suprarenalis inferior
d Cabang a. renalis ke bagian bawah kelenjar adrenal.
f A. renalis
t Kelenjar adrenal
@Lumbar arteries
id Aa. lumbales
d Empat pasang arteri segmental dari dinding posterior aorta abdominalis (L1–L4) yang memperdarahi dinding perut belakang, otot punggung, dan medula spinalis.
f Aorta abdominalis
t Dinding perut posterior, otot punggung, kanalis spinalis
@Abdominal aorta
la Aorta abdominalis
id Aorta abdominalis
aw aorta perut
d Bagian aorta dari hiatus aortikus (T12) hingga bifurkasio setinggi L4 (umbilikus), di kiri v. kava inferior. Cabang ventral: trunkus seliakus (T12), a. mesenterika superior (L1), a. mesenterika inferior (L3); cabang lateral: a. renalis, suprarenalis, gonadal.
f Aorta thoracica
b Truncus coeliacus, a. mesenterica superior dan inferior, a. renales, a. testiculares/ovaricae, a. lumbales, a. sacralis mediana, a. iliacae communes
k Aneurisma aorta abdominalis (AAA): massa berdenyut di epigastrium–umbilikus pada lansia perokok; ruptur → nyeri pinggang + syok. Skrining USG pria >65 tahun perokok.
@Coeliac trunk
la Truncus coeliacus
id Truncus coeliacus
aw arteri seliaka
d Batang arteri pendek dari aorta setinggi T12 yang bercabang tiga (tripod Haller): a. gastrika sinistra, a. hepatika komunis, dan a. splenika. Memperdarahi foregut.
f Aorta abdominalis
b A. gastrica sinistra, a. hepatica communis, a. splenica
t Esofagus distal, lambung, duodenum proksimal, hati, kandung empedu, pankreas, limpa
k Sindrom lig. arkuata median (kompresi trunkus seliakus): nyeri perut setelah makan, penurunan berat badan.
@Left gastric artery
id A. gastrica sinistra
d Cabang terkecil trunkus seliakus yang naik ke kurvatura minor lambung dan memberi cabang esofageal.
f Truncus coeliacus
t Kurvatura minor lambung, esofagus distal
k Sumber perdarahan ulkus kurvatura minor; cabang esofagealnya beranastomosis dengan sistem azigos (varises esofagus pada hipertensi porta melibatkan vena pendampingnya).
@Common hepatic artery
id A. hepatica communis
d Cabang kanan trunkus seliakus yang berjalan di tepi atas pankreas dan bercabang menjadi a. hepatika propria dan a. gastroduodenalis.
f Truncus coeliacus
b A. hepatica propria, a. gastroduodenalis, a. gastrica dextra
@Proper hepatic artery
id A. hepatica propria
d Lanjutan a. hepatika komunis yang naik di lig. hepatoduodenale bersama v. porta dan duktus koledokus (trias porta), lalu bercabang kanan dan kiri; cabang kanan memberi a. sistika.
f A. hepatica communis
b R. dexter (→ a. cystica), r. sinister
t Hati (±25% aliran darah hati, ±50% oksigen), kandung empedu
k Manuver Pringle (menjepit lig. hepatoduodenale) untuk menghentikan perdarahan hati; variasi anatomi sering — penting saat kolesistektomi (segitiga Calot).
@Gastroduodenal artery
id A. gastroduodenalis
d Cabang a. hepatika komunis yang turun di belakang bulbus duodenum, memberi a. pankreatikoduodenalis superior dan a. gastroepiploika dekstra.
f A. hepatica communis
b A. pancreaticoduodenalis superior anterior/posterior, a. gastro-omentalis dextra
t Duodenum proksimal, kaput pankreas, kurvatura mayor lambung
k Ulkus duodenum posterior mengerosi arteri ini → perdarahan saluran cerna atas masif (hematemesis, melena).
@Splenic artery
id A. splenica (lienalis)
aw arteri limpa
d Cabang terbesar trunkus seliakus yang berkelok-kelok sepanjang tepi atas pankreas menuju hilus limpa; memberi cabang pankreas, a. gastrika brevis, dan a. gastroepiploika sinistra.
f Truncus coeliacus
b Rr. pancreatici, aa. gastricae breves, a. gastro-omentalis sinistra
t Limpa, korpus–kauda pankreas, fundus dan kurvatura mayor lambung
k Aneurisma a. splenika (paling sering di antara aneurisma viseral, risiko ruptur saat hamil); pseudoaneurisma pada pankreatitis.
@Inferior pancreaticoduodenal artery || Anterior inferior pancreaticoduodenal artery
id A. pancreaticoduodenalis inferior
d Cabang pertama a. mesenterika superior ke kaput pankreas dan duodenum; beranastomosis dengan a. pankreatikoduodenalis superior (penghubung seliakus–mesenterika superior).
f A. mesenterica superior
t Kaput pankreas, duodenum bagian 3–4
@Superior mesenteric artery
la Arteria mesenterica superior
id A. mesenterica superior (SMA)
aw arteri usus halus, sma
d Arteri dari aorta setinggi L1 yang turun di depan duodenum bagian 3 dan v. renalis kiri; memperdarahi midgut.
f Aorta abdominalis
b A. pancreaticoduodenalis inferior, aa. jejunales et ileales, a. ileocolica, a. colica dextra, a. colica media
t Duodenum distal, jejunum, ileum, sekum, apendiks, kolon asendens, dua pertiga proksimal kolon transversum
k Iskemia mesenterika akut (emboli dari FA): nyeri perut hebat tidak sebanding temuan fisik, laktat naik. Sindrom SMA (kompresi duodenum) dan nutcracker (kompresi v. renalis kiri) akibat sudut aortomesenterika sempit.
@Ileocolic artery || Colic branch of ileocolic artery || Ileal branch of ileocolic artery
id A. ileocolica
d Cabang terakhir a. mesenterika superior ke ileum terminal, sekum, apendiks, dan kolon asendens awal.
f A. mesenterica superior
b R. colicus, r. ilealis, aa. caecales, a. appendicularis
t Ileum terminal, sekum, apendiks, kolon asendens proksimal
k Diligasi pada hemikolektomi kanan (kanker kolon kanan).
@Appendicular artery
id A. appendicularis
aw arteri usus buntu
d Cabang a. ileokolika yang berjalan di mesoapendiks; merupakan arteri terminal (end artery).
f A. ileocolica
t Apendiks vermiformis
k Karena arteri terminal, trombosisnya pada apendisitis menyebabkan gangren dan perforasi; diligasi saat apendektomi.
@Marginal artery
id A. marginalis coli (Drummond)
d Arkade arteri sepanjang tepi mesenterik kolon yang menghubungkan cabang a. mesenterika superior dan inferior.
f Cabang aa. colicae
t Dinding kolon
k Titik lemah anastomosis di fleksura lienalis (titik Griffiths) dan rektosigmoid (titik Sudeck) — lokasi tersering kolitis iskemik.
@Right colic artery
id A. colica dextra
d Cabang a. mesenterika superior ke kolon asendens dan fleksura hepatika.
f A. mesenterica superior
t Kolon asendens
@Middle colic artery
id A. colica media
d Cabang a. mesenterika superior yang masuk ke mesokolon transversum.
f A. mesenterica superior
t Dua pertiga proksimal kolon transversum
k Harus dikenali saat bedah pankreas dan kolon transversum.
@Inferior mesenteric artery
la Arteria mesenterica inferior
id A. mesenterica inferior (IMA)
aw arteri usus besar kiri
d Arteri dari aorta setinggi L3 yang memperdarahi hindgut, berakhir sebagai a. anorektalis (rektalis) superior.
f Aorta abdominalis
b A. colica sinistra, aa. sigmoideae, a. rectalis superior
t Sepertiga distal kolon transversum, kolon desendens, sigmoid, rektum atas
k Sering terlibat/diligasi pada perbaikan AAA dan reseksi kolon kiri; kolitis iskemik di daerah perbatasan.
@Left colic artery || Ascending branch of left colic artery || Descending branch of left colic artery
id A. colica sinistra
d Cabang pertama a. mesenterika inferior; cabang naiknya ke fleksura lienalis dan cabang turunnya ke kolon desendens.
f A. mesenterica inferior
t Kolon transversum distal dan kolon desendens
@Sigmoid arteries
id Aa. sigmoideae
d Dua sampai empat cabang a. mesenterika inferior di dalam mesosigmoid.
f A. mesenterica inferior
t Kolon sigmoid
k Volvulus sigmoid memuntir pembuluh ini → iskemia.
@Superior anorectal artery
id A. rectalis (anorectalis) superior
d Lanjutan a. mesenterika inferior yang turun ke rektum.
f A. mesenterica inferior
t Rektum atas dan tengah
k Anastomosis dengan a. rektalis media dan inferior (cabang a. iliaka interna) menjadi kolateral pada oklusi aorta.
@Anterior branch of renal artery || Posterior branch of renal artery || Intrarenal arteries of left kidney || Intrarenal arteries of right kidney
id A. segmentalis/intrarenalis ginjal
d Cabang a. renalis di hilus yang menjadi a. segmental (arteri terminal), lalu interlobaris, arkuata, interlobularis, hingga arteriol aferen glomerulus.
f A. renalis
t Segmen ginjal (tanpa anastomosis antarsegmen)
k Karena arteri terminal, sumbatan menyebabkan infark ginjal berbentuk baji.
@Right renal artery || Left renal artery
id A. renalis (dextra/sinistra)
aw arteri ginjal
d Cabang lateral aorta setinggi L1–L2; yang kanan lebih panjang dan lewat di belakang v. kava inferior. Menerima ±20–25% curah jantung.
f Aorta abdominalis
b Aa. segmentales, a. suprarenalis inferior, cabang ureter
t Ginjal, adrenal (bagian bawah), ureter proksimal
k Stenosis a. renalis (aterosklerosis pada lansia, displasia fibromuskular pada wanita muda) → hipertensi renovaskular; bruit abdomen; kontraindikasi ACE-inhibitor bila bilateral.
@Right testicular artery || Left testicular artery
id A. testicularis (dextra/sinistra)
aw arteri buah zakar, arteri gonad
d Arteri panjang dan ramping dari aorta setinggi L2 yang turun di retroperitoneum lalu melalui kanalis inguinalis di dalam funikulus spermatikus ke testis (pada wanita: a. ovarika ke ovarium melalui lig. suspensorium).
f Aorta abdominalis
t Testis dan epididimis (wanita: ovarium, tuba)
k Torsio testis memuntir arteri ini → iskemia testis dalam 6 jam (kegawatan urologi).
@Median sacral artery
id A. sacralis mediana
d Cabang kecil tak berpasangan dari bifurkasio aorta yang turun di depan sakrum dan koksigis.
f Bifurkasio aorta
t Sakrum, koksigis, rektum
@Common iliac artery
id A. iliaca communis
aw arteri panggul
d Dua cabang terminal aorta setinggi L4 yang turun ke tepi panggul dan bercabang di depan sendi sakroiliaka menjadi a. iliaka interna dan eksterna. Ureter menyilang di depan bifurkasionya.
f Aorta abdominalis (bifurkasio L4)
b A. iliaca interna, a. iliaca externa
k Penyakit oklusi aortoiliaka (sindrom Leriche): klaudikasio bokong-paha, impotensi, nadi femoral lemah.
@Internal iliac artery
id A. iliaca interna (hipogastrika)
d Arteri utama panggul yang terbagi menjadi divisi anterior (viseral) dan posterior (parietal).
f A. iliaca communis
b Divisi anterior: a. umbilicalis, a. vesicalis, a. uterina, a. rectalis media, a. obturatoria, a. pudenda interna, a. glutea inferior; divisi posterior: a. iliolumbalis, a. sacrales laterales, a. glutea superior
t Organ panggul, perineum, regio gluteal, paha medial
k Ligasi/embolisasi a. iliaka interna atau a. uterina pada perdarahan pascasalin masif atau fraktur panggul.
@Anterior division of internal iliac artery
id Divisi anterior a. iliaca interna
d Bagian viseral a. iliaka interna yang memperdarahi kandung kemih, rahim/prostat, rektum, perineum, dan paha medial.
f A. iliaca interna
b A. vesicalis superior/inferior, a. uterina, a. rectalis media, a. obturatoria, a. pudenda interna, a. glutea inferior
@Posterior division of internal iliac artery
id Divisi posterior a. iliaca interna
d Bagian parietal a. iliaka interna untuk dinding panggul dan regio gluteal.
f A. iliaca interna
b A. iliolumbalis, aa. sacrales laterales, a. glutea superior
@Iliolumbar artery || Iliacus branch of iliolumbar artery || Spinal branch of iliolumbar artery || Lumbar branch of iliolumbar artery
id A. iliolumbalis
d Cabang divisi posterior a. iliaka interna yang naik ke fossa iliaka dan dinding punggung bawah.
f A. iliaca interna (divisi posterior)
t M. iliacus, m. psoas, quadratus lumborum, kanalis spinalis bawah
@Superior gluteal artery
id A. glutea superior
d Cabang terbesar a. iliaka interna yang keluar melalui foramen iskiadikum mayor di atas m. piriformis bersama n. gluteus superior.
f A. iliaca interna (divisi posterior)
t M. gluteus medius, minimus, tensor fasciae latae
k Dapat cedera pada fraktur panggul atau suntikan gluteal yang salah.
@Inferior gluteal artery
id A. glutea inferior
d Cabang divisi anterior a. iliaka interna yang keluar di bawah m. piriformis bersama n. iskiadikus.
f A. iliaca interna (divisi anterior)
t M. gluteus maximus, n. iskiadikus, otot rotator panggul
@Internal pudendal artery
id A. pudenda interna
d Arteri yang keluar dari panggul melalui foramen iskiadikum mayor, masuk kembali melalui foramen minor ke kanalis pudendus (Alcock) menuju perineum.
f A. iliaca interna (divisi anterior)
b A. rectalis inferior, a. perinealis, a. bulbi, a. profunda dan dorsalis penis/klitoris
t Perineum, kanalis anal, genitalia eksterna
k Insufisiensi arteri ini berperan pada disfungsi ereksi vaskulogenik.
@Deep artery of penis
id A. profunda penis
d Cabang a. pudenda interna yang berjalan di tengah korpus kavernosum; cabang helikalnya berdilatasi saat ereksi.
f A. pudenda interna
t Korpus kavernosum
k Target terapi disfungsi ereksi (PDE-5 inhibitor meningkatkan aliran); priapisme iskemik bila aliran keluar terhambat.
@Dorsal artery of penis
id A. dorsalis penis
d Arteri berpasangan di dorsum penis di antara v. dorsalis profunda (tengah) dan n. dorsalis penis (lateral).
f A. pudenda interna
t Glans, kulit, dan fasia penis
k Blok n. dorsalis penis (sirkumsisi) dilakukan di posisi jam 10 dan 2 — hindari menyuntik ke dalam pembuluh.
@Obturator artery
id A. obturatoria
d Cabang divisi anterior a. iliaka interna yang keluar melalui kanalis obturatorius ke paha medial; memberi a. kapitis femoris.
f A. iliaca interna
t Otot adduktor paha, kaput femur (anak)
k Variasi a. obturatoria asesorius (corona mortis) dari a. epigastrika inferior melintasi ramus pubis superior — berisiko perdarahan pada operasi hernia femoral dan fraktur pubis.
@External iliac artery
id A. iliaca externa
d Arteri yang berjalan di sepanjang tepi panggul (m. psoas) dan menjadi a. femoralis setelah melewati bawah lig. inguinale.
f A. iliaca communis
b A. epigastrica inferior, a. circumflexa ilium profunda
t Tungkai bawah
k Lokasi anastomosis pada transplantasi ginjal.
@Inferior epigastric artery
id A. epigastrica inferior
d Cabang a. iliaka eksterna yang naik di belakang m. rectus abdominis dan beranastomosis dengan a. epigastrika superior; membentuk batas lateral segitiga Hesselbach.
f A. iliaca externa
t M. rectus abdominis, dinding perut bawah
k Hernia inguinalis direk di medial dan indirek di lateral arteri ini. Hindari saat memasang trokar laparoskopi, drain, atau parasentesis (masuk di lateral m. rektus).
@Superficial epigastric artery
id A. epigastrica superficialis
d Cabang a. femoralis yang naik di jaringan subkutan perut bawah menuju umbilikus.
f A. femoralis
t Kulit dan subkutis perut bawah
k Dasar flap SIEA untuk rekonstruksi payudara.
@Superficial external pudendal artery || Deep external pudendal artery
id A. pudenda externa (superficialis/profunda)
d Cabang a. femoralis ke kulit genitalia eksterna dan perineum.
f A. femoralis
t Skrotum/labia, kulit pubis
@Femoral artery
la Arteria femoralis
id A. femoralis
aw arteri paha, nadi selangkangan
d Lanjutan a. iliaka eksterna dari bawah lig. inguinale (titik midinguinal) yang turun melalui segitiga femoral dan kanalis adduktorius, lalu menjadi a. poplitea di hiatus adduktorius. Susunan di segitiga femoral dari lateral: Nervus–Arteri–Vena–(ruang kosong)–Limfe (NAVEL).
f A. iliaca externa
b A. epigastrica superficialis, a. circumflexa ilium superficialis, aa. pudendae externae, a. profunda femoris, a. descendens genus
t Seluruh tungkai bawah
k Nadi femoral diraba di titik midinguinal (pertengahan SIAS–simfisis); akses kateterisasi jantung/angiografi dan pengambilan AGD; perdarahan dikontrol dengan menekan di sini. Penyakit arteri perifer: klaudikasio di betis.
@Deep femoral artery
id A. profunda femoris
d Cabang terbesar a. femoralis (±4 cm di bawah lig. inguinale) yang memperdarahi paha melalui a. sirkumfleksa dan a. perforans.
f A. femoralis
b A. circumflexa femoris medialis dan lateralis, aa. perforantes
t Otot paha, kaput dan kolum femur
k Kolateral penting pada oklusi a. femoralis superfisialis.
@Medial circumflex femoral artery
id A. circumflexa femoris medialis
d Cabang a. profunda femoris yang melingkari kolum femur dari belakang; memberi a. retinakular ke kaput femur.
f A. profunda femoris
t Kaput dan kolum femur (sumber utama), otot adduktor
k Robek pada fraktur kolum femur pergeseran → nekrosis avaskular kaput femur.
@Lateral circumflex femoral artery || Descending branch of lateral circumflex femoral artery
id A. circumflexa femoris lateralis
d Cabang a. profunda femoris yang berjalan ke lateral di bawah m. sartorius dan rectus femoris; cabang turunnya mengikuti m. vastus lateralis.
f A. profunda femoris
t M. quadriceps, trokanter mayor
k Cabang turunnya adalah pedikel flap ALT (anterolateral thigh) untuk rekonstruksi.
@Perforating femoral arteries
id Aa. perforantes femoris
d Tiga sampai empat cabang a. profunda femoris yang menembus m. adductor magnus ke kompartemen posterior paha.
f A. profunda femoris
t Hamstring, batang femur (a. nutrisia)
@Popliteal artery
la Arteria poplitea
id A. poplitea
aw arteri lipat lutut, nadi lutut belakang
d Lanjutan a. femoralis dari hiatus adduktorius, berjalan paling dalam di fossa poplitea (di depan v. poplitea dan n. tibialis), lalu bercabang di tepi bawah m. popliteus menjadi a. tibialis anterior dan trunkus tibioperoneal.
f A. femoralis
b Aa. genus (superior, media, inferior), a. tibialis anterior, a. tibialis posterior
t Lutut, tungkai bawah, kaki
k Dislokasi lutut posterior merobek a. poplitea (cek ABI!); aneurisma poplitea adalah aneurisma perifer tersering. Nadi poplitea diraba dengan lutut sedikit fleksi.
@Superior medial genicular artery || Inferior medial genicular artery || Inferior lateral genicular artery || Middle genicular artery || Superior lateral genicular artery || Patellar anastomosis
id Aa. genus dan rete patellare
d Cabang a. poplitea yang membentuk jaringan anastomosis di sekitar lutut dan patela.
f A. poplitea
t Kapsul sendi lutut, ligamen, meniskus (a. genus media ke ligamen krusiatum)
k Kolateral yang kurang memadai untuk menyelamatkan tungkai bila a. poplitea robek akut.
@Anterior tibial artery
id A. tibialis anterior
d Cabang a. poplitea yang menembus membran interosea ke kompartemen anterior tungkai bawah dan menjadi a. dorsalis pedis di depan pergelangan kaki.
f A. poplitea
t Kompartemen anterior tungkai bawah
k Iskemia kompartemen anterior pada sindrom kompartemen.
@Dorsalis pedis artery
id A. dorsalis pedis
aw nadi punggung kaki
d Lanjutan a. tibialis anterior di punggung kaki, di lateral tendon EHL, berakhir sebagai a. plantaris profunda yang bergabung dengan arkus plantaris.
f A. tibialis anterior
b A. tarsea lateralis, a. arcuata, a. plantaris profunda
t Punggung kaki dan jari
k Nadi dorsalis pedis diraba di antara tendon EHL dan EDL (tidak teraba pada ±5–10% orang sehat); pemeriksaan wajib pada kaki diabetik dan penyakit arteri perifer (ABI).
@Arcuate artery || Lateral tarsal artery || Deep plantar artery || Dorsal metatarsal arteries || Dorsal digital arteries of foot
id Cabang a. dorsalis pedis
d A. arkuata melengkung di basis metatarsal memberi a. metatarsal dorsal dan digital dorsal; a. plantaris profunda menembus sela metatarsal I ke telapak.
f A. dorsalis pedis
t Punggung kaki dan jari kaki
@Posterior tibial artery || Calcaneal branches of posterior tibial artery
id A. tibialis posterior
aw nadi mata kaki dalam
d Cabang utama trunkus tibioperoneal di kompartemen posterior dalam yang turun ke belakang maleolus medial (di antara tendon FDL dan FHL), lalu bercabang menjadi a. plantaris medialis dan lateralis.
f A. poplitea (trunkus tibioperoneal)
b A. fibularis, rr. calcanei, a. plantaris medialis dan lateralis
t Kompartemen posterior tungkai, tumit, telapak kaki
k Nadi tibialis posterior diraba di pertengahan maleolus medial–tendon Achilles; bersama dorsalis pedis untuk pengukuran ABI.
@Fibular artery || Calcaneal branches of fibular artery
id A. fibularis (peronea)
d Cabang a. tibialis posterior yang turun di sepanjang fibula di kompartemen posterior dalam.
f A. tibialis posterior
t Kompartemen lateral dan posterior, fibula (dasar flap fibula bebas)
k Sering paling terakhir tersumbat pada penyakit arteri diabetik.
@Medial plantar artery || Superficial branch of medial plantar artery
id A. plantaris medialis
d Cabang terminal kecil a. tibialis posterior di telapak kaki medial.
f A. tibialis posterior
t Ibu jari kaki, sisi medial telapak
@Lateral plantar artery || Plantar arch || Plantar metatarsal arteries || Perforating branches of plantar metatarsal arteries || Common plantar digital arteries || Proper plantar digital arteries
id A. plantaris lateralis dan arcus plantaris
d Cabang terminal besar a. tibialis posterior yang menyilang telapak kaki dan bergabung dengan a. plantaris profunda membentuk arkus plantaris, sumber a. metatarsal dan digital plantar.
f A. tibialis posterior
t Telapak kaki dan jari kaki
@Ascending pharyngeal artery
id A. pharyngea ascendens
d Cabang terkecil a. karotis eksterna yang naik di dinding faring.
f A. carotis externa
t Faring, tonsil, telinga tengah, meninges
@External carotid artery
la Arteria carotis externa
id A. carotis externa
aw arteri leher luar
d Cabang a. karotis komunis yang memperdarahi leher dan wajah; memiliki banyak cabang (berbeda dengan a. karotis interna yang tidak bercabang di leher), berakhir di dalam kelenjar parotis sebagai a. temporalis superfisialis dan maksilaris.
f A. carotis communis
b A. thyroidea superior, a. pharyngea ascendens, a. lingualis, a. facialis, a. occipitalis, a. auricularis posterior, a. maxillaris, a. temporalis superficialis
t Tiroid, laring, lidah, wajah, kulit kepala, dura (a. meningea media), hidung
k Ligasi aman pada perdarahan hebat wajah/hidung karena kolateral luas.
@Facial artery
id A. facialis
aw arteri wajah
d Cabang a. karotis eksterna yang berkelok melintasi tepi bawah mandibula di depan m. masseter (nadi teraba di sini), lalu naik ke sudut mulut dan hidung sebagai a. angularis.
f A. carotis externa
b A. submentalis, a. labialis superior dan inferior, a. angularis
t Wajah, bibir, hidung, kelenjar submandibula
k Nadi fasialis diraba di tepi depan masseter; laserasi bibir dapat berdarah deras dari a. labialis.
@Superior labial artery || Inferior labial artery
id A. labialis (superior/inferior)
d Cabang a. fasialis yang membentuk cincin arteri di dalam bibir; a. labialis superior memberi cabang septum hidung.
f A. facialis
t Bibir atas dan bawah, septum hidung anterior
k Dijepit di kedua sisi untuk mengontrol perdarahan laserasi bibir; ikut membentuk pleksus Kiesselbach.
@Angular artery
id A. angularis
d Bagian terminal a. fasialis di sisi hidung menuju sudut medial mata; beranastomosis dengan cabang a. oftalmika (penghubung karotis eksterna–interna).
f A. facialis
t Sisi hidung, sudut medial mata
@Submental artery
id A. submentalis
d Cabang a. fasialis di bawah dagu sepanjang m. mylohyoideus.
f A. facialis
t Dasar mulut, dagu, kelenjar submandibula
@Occipital artery
id A. occipitalis
d Cabang posterior a. karotis eksterna ke kulit kepala belakang.
f A. carotis externa
t Kulit kepala belakang, otot tengkuk
k Laserasi kulit kepala belakang berdarah deras.
@Superficial temporal artery || Frontal branch of superficial temporal artery
id A. temporalis superficialis
aw arteri pelipis, nadi pelipis
d Cabang terminal a. karotis eksterna yang naik di depan telinga melintasi arkus zigomatikus; nadinya teraba di depan tragus.
f A. carotis externa
b R. frontalis, r. parietalis, a. transversa faciei
t Kulit kepala pelipis dan dahi
k Arteritis temporal (sel raksasa, usia >50 tahun): nyeri kepala, arteri menebal-nyeri, klaudikasio rahang, risiko kebutaan → kortikosteroid segera; biopsi a. temporalis.
@Transverse facial artery
id A. transversa faciei
d Cabang a. temporalis superfisialis yang berjalan ke depan di atas duktus parotis.
f A. temporalis superficialis
t Kelenjar parotis, m. masseter, kulit pipi
@Maxillary artery
id A. maxillaris
d Cabang terminal besar a. karotis eksterna yang masuk ke fossa infratemporal dan pterigopalatina; dibagi tiga bagian (mandibular, pterigoid, pterigopalatina).
f A. carotis externa
b A. meningea media, a. alveolaris inferior, aa. temporales profundae, a. buccalis, a. alveolaris superior posterior, a. infraorbitalis, a. palatina descendens, a. sphenopalatina
t Rahang, gigi, otot kunyah, dura, rongga hidung, palatum
k Epistaksis posterior dari cabang a. sfenopalatina — tampon posterior/ligasi endoskopik.
@Middle meningeal artery || Accessory branch of middle meningeal artery
id A. meningea media
aw arteri selaput otak tengah
d Cabang a. maksilaris yang masuk ke tengkorak melalui foramen spinosum, lalu berjalan di antara dura dan os temporale/parietale; berada di bawah pterion.
f A. maxillaris
t Dura mater dan tulang kalvaria
k Fraktur pterion/temporal merobek arteri ini → hematoma epidural: lucid interval lalu penurunan kesadaran cepat, pupil anisokor; CT: lesi bikonveks. Kegawatan bedah saraf.
@Inferior alveolar artery || Mental branch of inferior alveolar artery || Mylohyoid branch of inferior alveolar artery
id A. alveolaris inferior
d Cabang a. maksilaris yang masuk kanalis mandibularis bersama n. alveolaris inferior; keluar dari foramen mentale sebagai a. mentalis.
f A. maxillaris
t Gigi bawah, mandibula, dagu, m. mylohyoideus
@Posterior deep temporal artery || Anterior deep temporal artery
id Aa. temporales profundae
d Cabang a. maksilaris ke permukaan dalam m. temporalis.
f A. maxillaris
t M. temporalis
@Posterior superior alveolar artery
id A. alveolaris superior posterior
d Cabang a. maksilaris yang masuk ke tuber maksila.
f A. maxillaris
t Molar dan premolar atas, sinus maksila
k Dapat cedera saat blok n. alveolaris superior posterior (hematoma).
@Artery of pterygoid canal
id A. canalis pterygoidei
d Cabang kecil a. maksilaris melalui kanalis pterigoideus.
f A. maxillaris
t Faring atas, tuba Eustachius
@Posterior lateral nasal branches of sphenopalatine artery || Posterior septal branches of sphenopalatine artery
id Cabang a. sphenopalatina
aw arteri hidung belakang
d Cabang terminal a. maksilaris yang masuk ke rongga hidung melalui foramen sfenopalatina untuk dinding lateral dan septum hidung.
f A. maxillaris
t Konka, meatus, septum hidung posterior
k Sumber epistaksis posterior (lansia, hipertensi) yang sulit dihentikan tampon anterior.
@Buccal artery
id A. buccalis
d Cabang a. maksilaris ke m. buccinator dan pipi.
f A. maxillaris
t Pipi, m. buccinator
@Descending palatine artery || Greater palatine artery
id A. palatina descendens / major
d Cabang a. maksilaris yang turun melalui kanalis palatina; keluar dari foramen palatina mayor dan berjalan ke depan di palatum durum.
f A. maxillaris
t Palatum durum dan mole, gusi atas
k Dijaga saat operasi palatoskizis dan Le Fort I.
@Infra-orbital artery
id A. infraorbitalis
d Cabang a. maksilaris yang berjalan di dasar orbita dan keluar dari foramen infraorbitale.
f A. maxillaris
t Pipi, bibir atas, gigi depan atas
@Internal carotid artery
la Arteria carotis interna
id A. carotis interna
aw arteri otak, arteri leher dalam
d Cabang a. karotis komunis yang tidak bercabang di leher; masuk tengkorak melalui kanalis karotikus, berjalan di dalam sinus kavernosus, lalu bercabang menjadi a. serebri anterior dan media setelah memberi a. oftalmika dan a. komunikans posterior.
f A. carotis communis
b A. ophthalmica, a. communicans posterior, a. choroidea anterior, a. cerebri anterior, a. cerebri media
t Mata, dua pertiga anterior hemisfer otak
k Stenosis/diseksi karotis interna → TIA, amaurosis fugax, stroke; endarterektomi bila stenosis simtomatik ≥70%. Fistula karotis-kavernosus: eksoftalmus pulsatil.
@Ophthalmic artery
id A. ophthalmica
d Cabang pertama a. karotis interna setelah sinus kavernosus; masuk orbita melalui kanalis optikus di bawah n. optikus.
f A. carotis interna
b A. centralis retinae, aa. ciliares, a. lacrimalis, aa. ethmoidales, a. supraorbitalis, a. supratrochlearis
t Bola mata, retina, otot orbita, kelenjar air mata, dahi, sel etmoid
k Amaurosis fugax (kebutaan sementara satu mata) akibat emboli dari karotis.
@Central retinal artery
id A. centralis retinae
aw arteri retina
d Cabang a. oftalmika yang masuk ke n. optikus dan keluar di diskus optikus; satu-satunya suplai lapisan dalam retina (arteri terminal).
f A. ophthalmica
t Retina bagian dalam
k Oklusi (CRAO): kebutaan mendadak tanpa nyeri, funduskopi: retina pucat dengan cherry-red spot di makula — kegawatan mata/stroke.
@Short posterior ciliary arteries || Long posterior ciliary arteries
id Aa. ciliares posteriores (breves/longae)
d Cabang a. oftalmika yang menembus sklera di sekitar n. optikus untuk memperdarahi koroid (breves) serta iris dan badan silier (longae).
f A. ophthalmica
t Koroid, kepala n. optikus, iris, badan silier
k Iskemia pada arteritis temporal → neuropati optik iskemik anterior (kebutaan).
@Anterior ethmoidal artery || Anterior septal branches of anterior ethmoidal artery
id A. ethmoidalis anterior
d Cabang a. oftalmika yang melewati foramen etmoid anterior ke fossa kranii anterior lalu turun ke rongga hidung.
f A. ophthalmica
t Sel etmoid anterior, septum dan dinding lateral hidung atas, dura
k Sumber epistaksis superior; berisiko cedera saat bedah sinus endoskopik (hematoma orbita).
@Posterior ethmoidal artery || Septal branches of posterior ethmoidal artery
id A. ethmoidalis posterior
d Cabang a. oftalmika melalui foramen etmoid posterior.
f A. ophthalmica
t Sel etmoid posterior, septum hidung atas
@Lacrimal artery
id A. lacrimalis
d Cabang a. oftalmika di sepanjang m. rectus lateralis ke kelenjar air mata.
f A. ophthalmica
t Kelenjar lakrimal, kelopak mata, konjungtiva
@Supra-orbital artery || Supratrochlear artery
id A. supraorbitalis / supratrochlearis
d Cabang terminal a. oftalmika yang keluar dari orbita ke dahi bersama saraf senamanya.
f A. ophthalmica
t Kulit dahi dan kulit kepala depan
k Dasar flap dahi paramedian untuk rekonstruksi hidung; anastomosis karotis interna–eksterna.
@Anterior cerebral artery || Orbitofrontal branches of anterior cerebral artery
id A. cerebri anterior (ACA)
aw arteri otak depan, aca
d Cabang terminal a. karotis interna yang berjalan ke medial di atas n. optikus, dihubungkan dengan sisi lain oleh a. komunikans anterior, lalu melengkung di atas korpus kalosum.
f A. carotis interna
b A. communicans anterior, a. pericallosa, a. callosomarginalis, rr. orbitofrontales, a. recurrens Heubner
t Permukaan medial lobus frontal dan parietal (korteks motorik-sensorik tungkai), korpus kalosum
k Oklusi ACA: kelemahan dan mati rasa tungkai kontralateral > lengan, abulia, inkontinensia urin.
@Pericallosal artery
id A. pericallosa
d Lanjutan a. serebri anterior yang berjalan di atas korpus kalosum.
f A. cerebri anterior
t Korpus kalosum, permukaan medial hemisfer
@Callosomarginal artery || Frontal branches of callosomarginal artery
id A. callosomarginalis
d Cabang besar a. serebri anterior di sulkus singulat.
f A. cerebri anterior
t Girus frontal medial, lobulus parasentral (area tungkai)
@Anterior communicating artery
id A. communicans anterior (AComm)
d Arteri pendek penghubung kedua a. serebri anterior; bagian depan sirkulus Willisi.
f A. cerebri anterior kanan–kiri
k Lokasi tersering aneurisma sakular otak (berry aneurysm): ruptur → perdarahan subaraknoid ("nyeri kepala terhebat seumur hidup"); dapat menekan kiasma optikum.
@Posterior communicating artery
id A. communicans posterior (PComm)
d Arteri penghubung a. karotis interna dengan a. serebri posterior; bagian samping sirkulus Willisi, berjalan dekat n. okulomotorius.
f A. carotis interna
k Aneurisma PComm menekan n. III → ptosis, mata ke bawah-luar, PUPIL MELEBAR (berbeda dengan paresis n. III diabetik yang pupilnya biasanya normal).
@Posterior cerebral artery || Lateral occipital artery || Medial occipital artery || Parieto-occipital artery
id A. cerebri posterior (PCA)
aw arteri otak belakang, pca
d Cabang terminal a. basilaris yang melingkari mesensefalon ke permukaan inferior lobus temporal dan lobus oksipital.
f A. basilaris
b A. communicans posterior (sambungan), cabang talamus dan mesensefalon, a. occipitalis lateralis dan medialis (a. kalkarina, a. parieto-oksipitalis)
t Lobus oksipital (korteks visual), temporal inferior, talamus, mesensefalon
k Oklusi PCA: hemianopia homonim kontralateral dengan macular sparing; sindrom talamus (nyeri Dejerine-Roussy).
@Basilar artery || Lateral pontine branches of basilar artery || Medial pontine branches of basilar artery
id A. basilaris
aw arteri batang otak
d Arteri tunggal hasil penyatuan kedua a. vertebralis di tepi bawah pons, naik di sulkus basilaris pons dan berakhir sebagai dua a. serebri posterior.
f A. vertebralis kanan dan kiri
b AICA, cabang pontin (medial dan lateral), a. labirintin, SCA, a. cerebri posterior
t Pons, serebelum, telinga dalam, mesensefalon, lobus oksipital
k Oklusi basilaris: koma, tetraplegia, locked-in syndrome (pons ventral) — prognosis buruk tanpa rekanalisasi segera.
@Vertebral artery
la Arteria vertebralis
id A. vertebralis
aw arteri tulang belakang leher
d Cabang pertama a. subklavia yang naik melalui foramen transversarium C6–C1, melingkari massa lateral atlas, masuk tengkorak melalui foramen magnum, lalu bersatu membentuk a. basilaris.
f A. subclavia
b A. spinalis anterior dan posterior, PICA
t Medula spinalis servikal, medula oblongata, serebelum (melalui basilaris: pons, oksipital)
k Diseksi a. vertebralis (manipulasi leher, trauma) → stroke sirkulasi posterior: vertigo, ataksia, sindrom Wallenberg.
@Posterior inferior cerebellar artery
id A. cerebelli inferior posterior (PICA)
d Cabang terbesar a. vertebralis yang melingkari medula oblongata ke permukaan bawah serebelum.
f A. vertebralis
t Medula oblongata lateral, serebelum inferior, pleksus koroid ventrikel IV
k Oklusi PICA/vertebralis → sindrom medula lateral (Wallenberg): vertigo, disfagia, suara serak, Horner ipsilateral, ataksia ipsilateral, hilang rasa nyeri-suhu wajah ipsilateral dan badan kontralateral.
@Anterior inferior cerebellar artery
id A. cerebelli inferior anterior (AICA)
d Cabang bawah a. basilaris ke pons lateral dan serebelum anterior bawah; sering memberi a. labirintin.
f A. basilaris
t Pons lateral bawah, serebelum anteroinferior, telinga dalam
k Infark AICA: vertigo dengan tuli mendadak sesisi, paresis wajah, ataksia.
@Superior cerebellar artery
id A. cerebelli superior (SCA)
d Cabang a. basilaris di dekat ujungnya yang melingkari mesensefalon ke permukaan atas serebelum; n. III lewat di antara SCA dan PCA.
f A. basilaris
t Serebelum superior, mesensefalon, pons atas
k Kompresi pembuluh terhadap n. V (sering oleh SCA) menyebabkan neuralgia trigeminal (dekompresi mikrovaskular).
@Anterior spinal artery
id A. spinalis anterior
d Arteri tunggal di fisura mediana anterior medula spinalis, dibentuk cabang kedua a. vertebralis dan diperkuat a. radikular (terbesar a. Adamkiewicz T9–T12).
f A. vertebralis, aa. radiculares
t Dua pertiga anterior medula spinalis (traktus kortikospinal dan spinotalamikus)
k Sindrom a. spinalis anterior (pascaoperasi aorta, hipotensi): paraplegia + hilang rasa nyeri-suhu, rasa raba-getar tetap baik.
@Internal thoracic artery
id A. thoracica interna (mamaria interna)
aw arteri dada dalam
d Cabang a. subklavia yang turun ±1 cm lateral sternum di belakang kartilago kosta, bercabang menjadi a. muskulofrenika dan a. epigastrika superior di sela iga 6.
f A. subclavia
b Rr. intercostales anteriores, rr. perforantes, a. pericardiacophrenica, a. musculophrenica, a. epigastrica superior
t Dinding dada anterior, payudara, perikardium, diafragma
k Graft pilihan untuk bypass koroner (LIMA ke LAD); cedera pada tusukan parasternal → hemotoraks. Perikardiosentesis parasternal harus menghindari arteri ini.
@Musculophrenic artery
id A. musculophrenica
d Cabang terminal a. torakika interna yang berjalan di sepanjang arkus kosta.
f A. thoracica interna
t Diafragma, sela iga bawah
@Superior epigastric artery
id A. epigastrica superior
d Cabang terminal a. torakika interna yang masuk selubung rektus dan beranastomosis dengan a. epigastrika inferior.
f A. thoracica interna
t M. rectus abdominis atas
k Jalur kolateral subklavia–iliaka pada koarktasio dan oklusi aorta; pedikel flap TRAM.
@Thyrocervical trunk
id Truncus thyrocervicalis
d Batang pendek dari a. subklavia di tepi medial m. scalenus anterior.
f A. subclavia
b A. thyroidea inferior, a. suprascapularis, a. transversa cervicis
@Inferior thyroid artery
id A. thyroidea inferior
d Cabang trunkus tiroservikal yang naik lalu melengkung ke medial di belakang selubung karotis menuju kutub bawah tiroid; berhubungan erat dengan n. laringeus rekuren.
f Truncus thyrocervicalis
t Tiroid, paratiroid (sumber utama), laring bawah, esofagus, trakea
k Saat tiroidektomi, n. laringeus rekuren harus diidentifikasi di dekat arteri ini; paratiroid bergantung padanya.
@Suprascapular artery
id A. suprascapularis
d Cabang trunkus tiroservikal yang berjalan di atas lig. transversum skapula superior ke fossa supraspinata dan infraspinata.
f Truncus thyrocervicalis
t M. supraspinatus dan infraspinatus
k Bagian anastomosis skapular (kolateral pada oklusi a. aksilaris).
@Transverse cervical artery || (Deep branch of transverse cervical artery) || (Superficial branch of transverse cervical artery)
id A. transversa cervicis
d Cabang trunkus tiroservikal yang melintasi segitiga posterior leher ke m. trapezius dan otot skapula.
f Truncus thyrocervicalis
t M. trapezius, levator scapulae, rhomboideus
@Costocervical trunk
id Truncus costocervicalis
d Cabang a. subklavia di belakang m. scalenus anterior.
f A. subclavia
b A. cervicalis profunda, a. intercostalis suprema
@Deep cervical artery
id A. cervicalis profunda
d Cabang trunkus kostoservikal ke otot tengkuk dalam.
f Truncus costocervicalis
t Otot leher posterior
@Axillary artery
la Arteria axillaris
id A. axillaris
aw arteri ketiak
d Lanjutan a. subklavia dari tepi luar kosta I hingga tepi bawah m. teres major (lalu menjadi a. brakialis); dibagi tiga bagian oleh m. pectoralis minor, dikelilingi tali-tali pleksus brakialis.
f A. subclavia
b Bag. 1: a. thoracica superior; bag. 2: a. thoracoacromialis, a. thoracica lateralis; bag. 3: a. subscapularis, a. circumflexa humeri anterior dan posterior
t Bahu, dinding dada lateral, lengan atas
k Cedera pada dislokasi bahu dan fraktur humerus proksimal pada lansia; blok aksila di sekitar arteri ini.
@Thoraco-acromial artery || Pectoral branches of thoraco-acromial artery
id A. thoracoacromialis
d Cabang bagian 2 a. aksilaris yang menembus fasia klavipektoral dan bercabang empat (pektoral, akromial, klavikular, deltoid).
f A. axillaris
t M. pectoralis, deltoid, sendi AC
k Pedikel flap m. pectoralis major untuk rekonstruksi kepala-leher.
@Lateral thoracic artery
id A. thoracica lateralis
d Cabang bagian 2 a. aksilaris yang turun di sepanjang tepi m. pectoralis minor di dinding dada lateral.
f A. axillaris
t M. serratus anterior, payudara lateral, KGB aksila
@Subscapular artery
id A. subscapularis
d Cabang terbesar a. aksilaris yang bercabang menjadi a. sirkumfleksa skapula dan a. torakodorsalis.
f A. axillaris
b A. circumflexa scapulae, a. thoracodorsalis
@Thoracodorsal artery
id A. thoracodorsalis
d Lanjutan a. subskapularis yang berjalan bersama n. torakodorsalis ke m. latissimus dorsi.
f A. subscapularis
t M. latissimus dorsi, serratus anterior
k Pedikel flap latissimus dorsi.
@Circumflex scapular artery
id A. circumflexa scapulae
d Cabang a. subskapularis yang melewati ruang segitiga ke fossa infraspinata.
f A. subscapularis
t Otot skapula posterior (anastomosis skapular)
k Dasar flap skapula/paraskapula.
@Anterior circumflex humeral artery
id A. circumflexa humeri anterior
d Cabang kecil a. aksilaris yang melingkari depan kolum bedah humerus.
f A. axillaris
t Kaput humerus (cabang arkuata), sendi bahu
@Posterior circumflex humeral artery
id A. circumflexa humeri posterior
d Cabang a. aksilaris yang melewati ruang kuadrangular bersama n. aksilaris, melingkari belakang kolum bedah humerus.
f A. axillaris
t M. deltoideus, sendi bahu, kaput humerus
k Cedera bersama n. aksilaris pada fraktur kolum bedah humerus.
@Brachial artery
la Arteria brachialis
id A. brachialis
aw arteri lengan atas, nadi lengan
d Lanjutan a. aksilaris di sisi medial lengan atas (sepanjang tepi medial m. biceps) bersama n. medianus; di fossa kubiti berada di medial tendon biseps di bawah aponeurosis bisipitalis, lalu bercabang menjadi a. radialis dan ulnaris.
f A. axillaris
b A. profunda brachii, aa. collaterales ulnares superior dan inferior, a. radialis, a. ulnaris
t Lengan atas, siku, lengan bawah, tangan
k Tempat pengukuran tekanan darah (manset) dan stetoskop di fossa kubiti; nadi brakialis diperiksa pada bayi saat RJP; cedera pada fraktur suprakondiler humerus anak (iskemia Volkmann).
@Deep brachial artery
id A. profunda brachii
d Cabang a. brakialis yang berjalan bersama n. radialis di sulkus spiralis humerus.
f A. brachialis
b A. collateralis media, a. collateralis radialis
t M. triceps, humerus
@Radial collateral artery || Middle collateral artery
id A. collateralis radialis / media
d Cabang terminal a. profunda brakii yang ikut membentuk anastomosis sekitar siku.
f A. profunda brachii
t Siku (rete articulare cubiti)
@Superior ulnar collateral artery || Inferior ulnar collateral artery || (Ulnar recurrent artery) || Recurrent interosseous artery
id Arteri kolateral dan rekuren siku
d Cabang a. brakialis, ulnaris, dan interosea yang membentuk jaringan anastomosis di sekitar sendi siku.
t Sendi siku dan otot sekitarnya
k Kolateral ini memungkinkan ligasi a. brakialis di bawah a. profunda brakii.
@Radial artery || Palmar carpal branch of radial artery
la Arteria radialis
id A. radialis
aw nadi pergelangan tangan, nadi radial
d Cabang a. brakialis yang turun di sisi radial lengan bawah di bawah m. brakioradialis; di pergelangan teraba di lateral tendon FCR, lalu melewati snuffbox anatomis dan menembus sela metakarpal I membentuk arkus palmaris profundus.
f A. brachialis
b A. recurrens radialis, r. carpeus palmaris dan dorsalis, r. palmaris superficialis, arcus palmaris profundus
t Lengan bawah sisi radial, ibu jari, telapak tangan
k Nadi yang paling sering diperiksa; lokasi pengambilan AGD (lakukan uji Allen dulu) dan akses kateterisasi koroner transradial; graft bypass koroner.
@Ulnar artery
la Arteria ulnaris
id A. ulnaris
aw arteri sisi kelingking
d Cabang terminal a. brakialis yang lebih besar, turun di sisi ulnar lengan bawah di bawah FCU, melewati kanal Guyon di samping pisiforme, dan membentuk arkus palmaris superfisialis.
f A. brachialis
b A. recurrens ulnaris, a. interossea communis, r. carpeus dorsalis, arcus palmaris superficialis
t Lengan bawah sisi ulnar, telapak tangan, jari
k Uji Allen menilai kecukupan aliran a. ulnaris sebelum pungsi/kanulasi a. radialis; sindrom hipotenar hammer (trombosis a. ulnaris akibat memukul dengan telapak).
@Dorsal carpal branch of ulnar artery || Dorsal carpal anastomosis
id Rete carpale dorsale
d Jaringan arteri di punggung pergelangan dari cabang karpal dorsal a. radialis dan ulnaris.
t Tulang karpal, punggung tangan (a. metakarpal dorsal)
@Common interosseous artery
id A. interossea communis
d Cabang pendek a. ulnaris yang bercabang menjadi a. interosea anterior dan posterior di sekitar membran interosea.
f A. ulnaris
b A. interossea anterior, a. interossea posterior
@Posterior interosseous artery
id A. interossea posterior
d Cabang a. interosea komunis yang masuk kompartemen ekstensor lengan bawah.
f A. interossea communis
t Otot ekstensor lengan bawah
k Dasar flap interoseus posterior untuk defek tangan.
@Superficial palmar arch || Common palmar digital arteries || Proper palmar digital arteries
id Arcus palmaris superficialis dan a. digitalis palmaris
aw lengkung arteri telapak tangan
d Lengkung arteri di bawah aponeurosis palmaris (terutama dari a. ulnaris) setinggi garis distal ibu jari terabduksi; memberi a. digitalis palmaris komunis lalu propria yang berjalan di sisi-sisi jari.
f A. ulnaris (dan r. palmaris superficialis a. radialis)
t Jari tangan
k Luka di telapak dapat merobek arkus → perdarahan deras; a. digitalis propria di sisi jari — blok digital tanpa epinefrin dosis besar (aman dengan epinefrin encer pada praktik modern).
@Deep palmar arch || Palmar metacarpal arteries
id Arcus palmaris profundus
d Lengkung arteri dalam di atas basis metakarpal (terutama dari a. radialis), ±1 cm proksimal arkus superfisial; memberi a. metakarpal palmaris.
f A. radialis (dan r. profundus a. ulnaris)
t Telapak tangan dalam, otot interoseus
@Dorsal metacarpal arteries || Dorsal digital arteries of hand
id Aa. metacarpeae dorsales dan digitales dorsales manus
d Arteri di punggung tangan dari rete karpal dorsal yang berlanjut ke punggung jari.
t Punggung tangan dan jari proksimal
`;
