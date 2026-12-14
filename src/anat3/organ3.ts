/**
 * MedPro 5.6 — STUDIO ORGAN: pilih organ → diisolasi di panggung, titik penanda (hotspot) berlabel pada bagian-
 * bagiannya, urai (explode), kupas lapis demi lapis, potong dengan bidang yang mengikuti organ, putar otomatis,
 * kartu penjelasan Indonesia, mutiara klinis, dan kuis "ketuk bagian". Bekerja pada model laki-laki dan perempuan.
 */
import { Platform, setIcon } from "obsidian";
import { glottisExit, glottisPanel } from "./laring58";
import { aid } from "../aid/index";
import { AObj, isFemale, isFullFemale, latinFull, modelBounds, nameOf, objects, shortName } from "../anat3d-store";
import { Ctx, regMode } from "./ctx";
import { MALE_BOUNDS, Spec, boundsOf, centerOf, model, outerPoint, resolve, sysOf } from "./spec";
import { sysGeo } from "../anat3d-store";

type ViewId = "depan" | "belakang" | "kiri" | "kanan" | "atas" | "bawah";
interface OrganDef { id: string; icon: string; name: string; color: string; m?: Spec | Spec[]; f?: Spec | Spec[]; desc: string; clin: string[]; /** 5.7: pandangan awal */ view?: ViewId }

export const ORGANS: OrganDef[] = [
	{ id: "jantung", icon: "🫀", name: "Jantung", color: "#dc2626", m: { g: /^Heart$/ }, f: { g: /^Heart$/ },
		desc: "Pompa berotot empat ruang di mediastinum medius: sisi kanan memompa ke paru, sisi kiri ke seluruh tubuh.",
		clin: ["Wilayah arteri: LAD → dinding anterior & septum; RCA → dinding inferior & ventrikel kanan; LCx → dinding lateral.", "Titik auskultasi: aorta ICS II kanan, pulmonal ICS II kiri, trikuspid tepi kiri bawah sternum, mitral di apeks (ICS V garis midklavikula kiri).", "Stenosis mitral akibat penyakit jantung rematik masih sering ditemukan di Indonesia.", "VSD adalah penyakit jantung bawaan tersering."] },
	{ id: "paru", icon: "🫁", name: "Paru & bronkus", color: "#0ea5e9", m: { g: /^(Lungs|Tracheobronchial tree)$/ }, f: { g: /^(Lungs|Tracheobronchial tree|Trachea)$/ },
		desc: "Organ pertukaran gas: paru kanan tiga lobus, paru kiri dua lobus dengan lingula; tiap lobus terbagi menjadi segmen bronkopulmonal.",
		clin: ["Benda asing lebih sering masuk ke bronkus utama kanan yang lebih tegak dan lebar.", "TB pasca-primer khas di segmen apikal-posterior lobus atas.", "Aspirasi saat berbaring telentang → segmen posterior lobus atas dan superior lobus bawah.", "Konsolidasi lobus tengah/lingula mengaburkan batas jantung (silhouette sign)."] },
	{ id: "hati", icon: "🟤", name: "Hati & saluran empedu", color: "#b45309",
		m: { b: /^(Liver|Gallbladder|Bile duct|Cystic duct|Common hepatic duct|.*segment of liver.*|Proper hepatic artery|Hepatic portal vein|Hepatic veins)$/ },
		f: [{ g: /^(Liver|Biliary tree)$/ }, { b: /^(Gallbladder|Cystic duct|Common hepatic duct|Common bile duct|Hepatic duct)$/ }],
		desc: "Kelenjar terbesar tubuh: metabolisme, sintesis protein, detoksifikasi, dan produksi empedu yang disimpan di kandung empedu.",
		clin: ["Delapan segmen Couinaud (I–VIII) menjadi dasar reseksi hati.", "Segitiga Calot (duktus sistikus, duktus hepatikus komunis, tepi hati) berisi a. sistika — dikenali saat kolesistektomi.", "Tanda Murphy positif pada kolesistitis akut.", "Trias Charcot (demam, ikterus, nyeri kanan atas) mengarah ke kolangitis."] },
	{ id: "ginjal", icon: "🫘", name: "Ginjal & ureter", color: "#9a3412",
		m: { b: /^(Kidney|Renal pelvis|Suprarenal gland|Ureter|Intrarenal (arteries|veins) of (left|right) kidney|(Left|Right) renal (artery|vein))$/ },
		f: [{ g: /^Kidney$/ }, { b: /^(Ureter|Renal artery|Renal vein)$/ }],
		desc: "Sepasang organ retroperitoneal penyaring darah: korteks (glomerulus), medula (piramida), lalu kaliks, pelvis, dan ureter.",
		clin: ["Ginjal kanan sedikit lebih rendah daripada kiri karena terdorong hati.", "Batu ureter sering tersangkut di taut ureteropelvik, persilangan a. iliaka, dan taut ureterovesika.", "Nyeri ketok sudut kostovertebra mengarah ke pielonefritis atau obstruksi.", "Urutan hilum dari depan: vena, arteri, pelvis."] },
	{ id: "otak", icon: "🧠", name: "Otak", color: "#8b5cf6", m: { g: /^Brain$/ }, f: { g: /^Allen brain$/ },
		desc: "Pusat kendali saraf: korteks serebri, inti dalam (ganglia basalis, talamus), batang otak, dan serebelum. Nyalakan 🎨 warna fungsi untuk melihat lobus.",
		clin: ["Wilayah arteri: ACA → tungkai; MCA → wajah, lengan, bahasa (hemisfer dominan); PCA → penglihatan.", "Lesi serebelum → gangguan koordinasi pada sisi yang sama.", "Hipokampus dan korteks entorhinal terkena paling awal pada penyakit Alzheimer.", "Substansia nigra (dopamin) berkurang pada penyakit Parkinson."] },
	{ id: "mata", icon: "👁️", name: "Mata & orbita", color: "#0891b2", m: [{ g: /^Eyeball$/, side: "r" }, { b: /^(Superior rectus muscle|Inferior rectus muscle|Medial rectus muscle|Lateral rectus muscle|Superior oblique muscle|Inferior oblique muscle|Trochlea of superior oblique muscle|Levator palpebrae superioris|Optic nerve \(II\)|Lacrimal gland|Lacrimal sac|Nasolacrimal duct|Lacrimal canaliculus|Superior tarsus|Inferior tarsus)$/, side: "r" }], f: { g: /^Eye$/ },
		desc: "Organ penglihatan berlapis tiga (sklera–kornea, uvea, retina) berisi humor akuos, lensa, dan badan kaca.",
		clin: ["Glaukoma: hambatan aliran humor akuos di sudut bilik mata depan.", "Papiledema pada funduskopi menandakan tekanan intrakranial meningkat.", "Refleks cahaya: aferen n. II, eferen n. III (parasimpatis).", "Kemerahan melingkar di limbus (injeksi siliar) mengarah ke uveitis/glaukoma akut, bukan konjungtivitis biasa.", "Gerak bola mata: n. VI → abduksi (m. rektus lateral), n. IV → melirik ke bawah-dalam (m. oblikus superior), n. III → sisanya + elevasi kelopak; lesi n. III: ptosis, mata ke bawah-luar, pupil melebar.", "Air mata dialirkan lewat punctum → kanalikulus → sakus lakrimalis → duktus nasolakrimalis ke meatus inferior hidung (dakriosistitis: bengkak di kantus medial)."] },
	{ id: "pankreas", icon: "🍠", name: "Pankreas, duodenum & limpa", color: "#d97706",
		m: { b: /^(Pancreas|Pancreatic duct|Accessory pancreatic duct|Spleen|Duodenum)$/ }, f: { g: /^(Pancreas|Duodenum|Spleen|Ducts of pancreas)$/ },
		desc: "Pankreas (eksokrin: enzim cerna; endokrin: insulin, glukagon) berada dalam lengkung duodenum; ekornya mencapai hilum limpa.",
		clin: ["Kanker kaput pankreas → ikterus tanpa nyeri dengan kandung empedu teraba (Courvoisier).", "Pankreatitis akut: nyeri epigastrium menembus ke punggung, lipase/amilase meningkat.", "Limpa berada di balik kosta IX–XI kiri dan rawan robek pada trauma (tanda Kehr).", "Ulkus duodenum paling sering di bulbus (D1)."] },
	{ id: "usus", icon: "🌀", name: "Usus besar", color: "#ca8a04", m: { g: /^Large intestine$/ }, f: [{ g: /^Colon$/ }, { b: /^(Caecum|Rectum|Ileocecal valve)$/ }],
		desc: "Sekum, kolon (asendens, transversum, desendens, sigmoid), dan rektum — menyerap air dan elektrolit serta menampung tinja.",
		clin: ["Titik McBurney: sepertiga lateral garis SIAS–umbilikus (apendisitis).", "Fleksura splenika adalah daerah aliran batas → rawan kolitis iskemik.", "Divertikulitis paling sering di kolon sigmoid.", "Demam tifoid dapat menyebabkan perforasi ileum terminal di dekat katup ileosekal."] },
	{ id: "lutut", icon: "🦵", name: "Sendi lutut (kanan)", color: "#7c3aed", m: { g: /^Knee joint$/, side: "r" }, f: { g: /^Knee$/, side: "r" },
		desc: "Sendi terbesar tubuh antara femur, tibia, dan patela; distabilkan ligamen krusiatum, kolateral, dan meniskus.",
		clin: ["Uji Lachman/anterior drawer untuk ACL; posterior drawer untuk PCL.", "Unhappy triad: ACL, MCL, dan meniskus medial.", "Meniskus medial lebih sering robek karena melekat pada MCL.", "Refleks patela: L3–L4 (n. femoralis)."] },
	{ id: "panggul", icon: "🦴", name: "Panggul & dasar panggul", color: "#78716c",
		m: [{ b: /^(Hip bone|Sacrum|Coccyx|Pubic symphysis|Interpubic disc|Superior pubic ligament|Inferior pubic ligament|Sacrotuberous ligament|Sacrospinous ligament|Iliolumbar ligament|Anterior sacro-iliac ligament|Posterior sacro-iliac ligament|Interosseous sacro-iliac ligament|Obturator membrane|Inguinal ligament)$/ }, { g: /^Pelvic diaphragm$/ }],
		f: { g: /^Pelvis$/ },
		desc: "Cincin tulang (os koksa, sakrum, koksigis) dengan simfisis pubis dan sendi sakroiliaka beserta ligamennya, serta dasar panggul (m. levator ani & koksigeus) yang menopang organ panggul.",
		clin: ["Panggul perempuan lebih lebar dengan pintu atas lebih bulat (jalan lahir).", "Dasar panggul (levator ani) yang melemah setelah persalinan → prolaps organ panggul dan inkontinensia stres — latihan Kegel.", "Krista iliaka posterior adalah lokasi aspirasi sumsum tulang.", "Fraktur panggul tidak stabil dapat menimbulkan perdarahan masif — pasang pengikat panggul (pelvic binder).", "Garis antarkrista (Tuffier) kira-kira setinggi L4 untuk pungsi lumbal."] },
	{ id: "rahim", icon: "🌸", name: "Rahim & adneksa", color: "#db2777",
		f: [{ g: /^(Uterus|Fallopian tube|Ovary|Vagina|Ligaments of uterus and ovaries)$/ }, { b: /^(Uterine artery|Uterine vein|Ovary|Ovarian ligament|Suspensory ligament of ovary|Mesosalpinx|Mesovarium|Round ligament of uterus|Broad ligament of uterus|Cardinal ligament|Uterosacral ligament)$/ }],
		desc: "Uterus, tuba uterina, ovarium, vagina, dan ligamen penyangganya. Lig. latum disembunyikan bawaan agar organ terlihat — muncul saat dikupas/ditampilkan.",
		clin: ["Kehamilan ektopik paling sering di ampula tuba.", "Ureter berjalan di bawah a. uterina (\"air di bawah jembatan\") — rawan cedera saat histerektomi.", "Zona transformasi serviks adalah tempat utama displasia — dinilai dengan IVA/Pap smear.", "Torsio ovarium: nyeri perut bawah mendadak, kegawatdaruratan bedah."] },
	{ id: "payudara", icon: "🎀", name: "Payudara", color: "#ec4899", f: { g: /^Mammary gland$/ },
		desc: "Lobus kelenjar, duktus laktiferus, puting dan areola, jaringan lemak, serta ligamen Cooper.",
		clin: ["Kuadran lateral atas paling banyak berisi kelenjar → lokasi tersering kanker payudara.", "Lekukan kulit (dimpling) timbul karena tumor menarik ligamen Cooper.", "SADARI dianjurkan rutin tiap bulan sekitar 7–10 hari setelah hari pertama haid; SADANIS oleh tenaga kesehatan.", "Mastitis saat menyusui: tetap kosongkan payudara; curigai abses bila ada massa berfluktuasi."] },
	{ id: "hamil", icon: "🤰", name: "Plasenta & tali pusat", color: "#a855f7", f: [{ g: /^(Placenta|Umbilical)$/ }, { b: /^(Amnion|Placenta vessels|Umbilical (artery|vein|cord))$/ }],
		desc: "Plasenta, selaput ketuban, dan tali pusat dari model sumber (janin tidak ditampilkan).",
		clin: ["Plasenta previa: perdarahan tanpa nyeri — jangan periksa dalam sebelum USG.", "Solusio plasenta: perdarahan dengan nyeri, uterus tegang, gawat janin.", "Tali pusat berisi dua arteri dan satu vena; arteri tunggal terkait kelainan bawaan.", "Doppler a. umbilikalis menilai fungsi plasenta pada pertumbuhan janin terhambat."] },
	{ id: "kgb", icon: "🟢", name: "Kelenjar getah bening & limfoid", color: "#16a34a",
		m: [{ g: /^(Lymph nodes of neck|Lymph nodes of head|Lymph nodes of upper limb|Thoracic lymph nodes|Abdominal lymph nodes|Pelvic lymph nodes|Lymph nodes of lower limb)$/ }, { b: /^(Left lobe of thymus|Right lobe of thymus|Thoracic duct|Cisterna chyli)$/ }],
		f: { g: /^Yao lymph node$/ },
		desc: "Kelompok KGB regional — kepala, leher (level I–VI), aksila, mediastinum, abdomen, panggul, inguinal, popliteal — beserta timus. Ketahui daerah aliran tiap kelompok untuk menelusuri sumber pembesaran KGB.",
		clin: ["KGB normal umumnya <1 cm (inguinal <1,5 cm). Keras, terfiksasi, tidak nyeri → curiga keganasan; lunak, nyeri, mobil → reaktif/infeksi.", "KGB supraklavikula kiri (Virchow) dapat menjadi tanda keganasan abdomen (lambung).", "KGB aksila level I–III dinilai pada kanker payudara; biopsi KGB sentinel menentukan perlu tidaknya diseksi aksila.", "KGB inguinal superfisial menampung limfe tungkai, perineum, genitalia eksterna, dan kanal anal di bawah linea dentata.", "Limfadenitis TB (skrofula) sering di leher: KGB berkonfluens, dapat membentuk fistel — penting di Indonesia."] },
	{ id: "laring", icon: "🗣️", name: "Faring & laring (tenggorokan)", color: "#0d9488",
		m: [{ g: /^(Pharynx|Larynx)$/ }, { b: /^(Superior pharyngeal constrictor|Middle pharyngeal constrictor|Inferior pharyngeal constrictor|Palatine tonsil|Soft palate|Uvula of palate|Hyoid bone|Thyroid cartilage|Cricoid cartilage|Arytenoid cartilage|Corniculate cartilage|Median cricothyroid ligament|Median thyrohyoid ligament|Trachea|Auditory tube|(Lateral|Posterior) crico-arytenoid muscle|Transverse arytenoid muscle|(Oblique|Straight) part of cricothyroid muscle|Thyrohyoid muscle|External part of thyro-arytenoid muscle|Thyro-epiglottic part of thyro-arytenoid muscle|Ary-epiglottic part of oblique arytenoid muscle|Quadrangular membrane|Lateral thyrohyoid ligament|Cricopharyngeal ligament)$/ }],
		f: { g: /^Larynx$/ },
		desc: "Tenggorokan: nasofaring, orofaring, laringofaring (dinding otot konstriktor) dan laring — epiglotis, kartilago tiroid, krikoid, aritenoid — yang membuka ke trakea. Coba tombol Laringoskopi & Krikotirotomi di bawah.",
		clin: ["Membran krikotiroid (antara kartilago tiroid dan krikoid) adalah lokasi krikotirotomi darurat pada keadaan tidak dapat diintubasi dan tidak dapat dioksigenasi.", "Laringoskopi direk: ujung bilah Macintosh di valekula mengangkat epiglotis sehingga pita suara dan kartilago aritenoid terlihat.", "Benda asing tertelan sering tersangkut di sfingter esofagus atas (krikofaring, setinggi C6).", "Karsinoma nasofaring (sering di Indonesia) bermula di fosa Rosenmuller: hidung tersumbat, epistaksis, telinga terasa penuh, benjolan leher.", "Epiglotitis dan abses retrofaring pada anak adalah kegawatan jalan napas — jangan memeriksa tenggorokan dengan paksa."] },
	{ id: "telinga", view: "kanan", icon: "👂", name: "Telinga", color: "#0284c7", m: [{ g: /^(Ear|Cartilages of ear|Auricular region)$/, side: "r" }, { b: /^(Malleus|Incus|Stapes|Tympanic membrane|Cochlea|Vestibule|Auditory tube|Vestibulocochlear nerve \(VIII\)|Cochlear nerve|Vestibular nerve|Chorda tympani)$/, side: "r" }],
		desc: "Telinga luar, tengah (osikel), dan dalam (koklea & vestibulum).",
		clin: ["Otitis media sering pada anak karena tuba Eustachius lebih pendek dan mendatar.", "Uji Rinne dan Weber membedakan tuli konduktif dan sensorineural.", "BPPV: otolit lepas ke kanalis semisirkularis — manuver Epley."] },
	{ id: "repro-m", icon: "♂️", name: "Reproduksi pria", color: "#2563eb",
		m: { b: /^(Prostate|Testis|Epididymis|Seminal gland|Ductus deferens|Corpus cavernosum of penis|Corpus spongiosum of penis|Glans penis)$/ },
		desc: "Testis, epididimis, duktus deferens, vesikula seminalis, prostat, dan penis.",
		clin: ["BPH berasal dari zona transisional prostat → gejala saluran kemih bawah.", "Kanker prostat umumnya di zona perifer — teraba keras pada colok dubur.", "Torsio testis: nyeri skrotum mendadak dan refleks kremaster hilang — darurat bedah.", "Varikokel lebih sering di kiri karena v. testikularis kiri bermuara tegak lurus ke v. renalis kiri."] },
	// ---------------------------------------------------------------- 5.7: regio lengkap kepala-leher, tubuh, anggota gerak
	{ id: "hidung", icon: "👃", name: "Hidung & sinus paranasal", color: "#0ea5e9",
		m: { b: /^(Nasal bone|Nasal septal cartilage|Lateral process of nasal septal cartilage|Major alar cartilage|Inferior nasal concha bone|Mucosa of nasal cavity|Vomer|Ethmoid bone|(Anterior|Middle|Posterior) cells of ethmoid bone|Sinus of frontal bone|Sinus of sphenoid bone|Nasolacrimal duct|Olfactory nerve \(I\)|Nasopharynx|Nasalis muscle)$/ },
		desc: "Rongga hidung dibagi septum (kartilago septum, vomer, lamina perpendikular etmoid); dinding lateral berisi konka. Sinus paranasal — frontal, etmoid, sfenoid (dan maksila di dalam os maksila) — bermuara ke meatus nasi.",
		clin: ["Epistaksis anterior (±90%) berasal dari pleksus Kiesselbach di septum depan: duduk condong ke depan dan tekan cuping hidung 10–15 menit.", "Sinusitis maksilaris dapat berasal dari infeksi akar gigi premolar/molar atas yang dekat dengan dasar sinus.", "Sel etmoid hanya dipisahkan lamina papirasea yang tipis dari orbita — sinusitis etmoid dapat menyebar menjadi selulitis orbita.", "Rinore jernih setelah cedera kepala → curigai kebocoran LCS (fraktur lamina kribrosa); hindari NGT lewat hidung.", "Kompleks ostiomeatal (meatus medius) adalah jalur drainase sinus frontal, maksila, dan etmoid anterior — sasaran bedah sinus endoskopik."] },
	{ id: "mulut", icon: "🦷", name: "Mulut & gigi (odontogram FDI)", color: "#f59e0b",
		m: [{ g: /^(Teeth|Mouth)$/ }, { b: /^Palatine tonsil$/ }],
		desc: "Gigi permanen dengan penomoran FDI (ketuk nomor gigi di odontogram), lidah, palatum mole & uvula, gingiva, tonsil palatina, serta kelenjar ludah mayor: parotis, submandibula, sublingual.",
		clin: ["Penomoran FDI: digit pertama = kuadran (1 kanan atas, 2 kiri atas, 3 kiri bawah, 4 kanan bawah); digit kedua = urutan dari garis tengah (1 insisivus sentral … 8 molar ketiga).", "Blok n. alveolaris inferior (pterigomandibular) membius semua gigi bawah satu sisi beserta bibir bawah dan dagu.", "Abses gigi molar bawah dapat menyebar ke ruang submandibula → angina Ludwig, kegawatan jalan napas.", "Duktus parotis (Stensen) bermuara di mukosa pipi setinggi molar kedua atas; batu ludah tersering di duktus submandibula (Wharton).", "Abses peritonsil: uvula terdorong ke sisi sehat, trismus, suara seperti mengulum kentang panas (hot potato voice)."] },
	{ id: "leher", icon: "🦒", name: "Leher & tiroid", color: "#14b8a6",
		m: { b: /^(Thyroid gland|Superior parathyroid gland|Inferior parathyroid gland|Thyroid cartilage|Cricoid cartilage|Hyoid bone|Sternocleidomastoid muscle|Omohyoid muscle|Sternohyoid muscle|Sternothyroid muscle|Thyrohyoid muscle|Internal jugular vein|External jugular vein|(Left|Right) common carotid artery|Median cricothyroid ligament|Anterior belly of digastric muscle|Posterior belly of digastric muscle|Mylohyoid muscle)$/ },
		desc: "Leher depan: kelenjar tiroid & paratiroid, laring–trakea, otot infrahioid dan suprahioid, m. sternokleidomastoideus (SKM), serta selubung karotis (a. karotis komunis & v. jugularis interna).",
		clin: ["Tiroid ikut bergerak saat menelan karena terbungkus fasia pretrakea — membedakan struma dari benjolan leher lain.", "Tiroidektomi berisiko mencederai n. laringeus rekurens (suara serak) dan paratiroid (hipokalsemia: tanda Chvostek & Trousseau).", "Akses v. jugularis interna: puncak segitiga dua kaput SKM dan klavikula, lateral dari denyut karotis, sebaiknya dengan USG.", "Denyut karotis diraba di tepi anterior SKM setinggi kartilago tiroid — satu sisi saja.", "Benjolan leher: lokasi (segitiga anterior/posterior, level KGB I–VI) memandu asal kelainan — tiroid, kelenjar ludah, KGB, atau kista duktus tiroglosus (ikut gerak saat lidah dijulurkan)."] },
	{ id: "lambung", icon: "🍲", name: "Esofagus & lambung", color: "#ea580c",
		m: { b: /^(Stomach|Mucosa of stomach|Oesophagus|Duodenum)$/ },
		desc: "Esofagus (±25 cm) melewati diafragma di hiatus esofagus (setinggi T10) menuju lambung — kardia, fundus, korpus, antrum, pilorus — lalu duodenum.",
		clin: ["Tiga penyempitan esofagus — sfingter atas (C6), persilangan arkus aorta/bronkus kiri, hiatus diafragma — tempat benda asing dan striktur.", "Ulkus peptikum tersering di kurvatura minor dan bulbus duodeni; perforasi → udara bebas di bawah diafragma pada foto toraks tegak.", "Varises esofagus pada hipertensi porta dapat menyebabkan hematemesis masif.", "Muntah darah atau tinja hitam (melena) adalah tanda bahaya perdarahan saluran cerna atas.", "Panjang NGT diukur NEX (hidung–telinga–xifoid); konfirmasi posisi dengan pH aspirat ≤5 atau rontgen."] },
	{ id: "vesika", icon: "💧", name: "Kandung kemih & uretra", color: "#0284c7",
		m: { b: /^(Urinary bladder|Urethra|Ureter)$/ },
		desc: "Kandung kemih (±400–600 mL) menerima urin dari kedua ureter di trigonum dan mengalirkannya lewat uretra — ±20 cm pada laki-laki, ±4 cm pada perempuan.",
		clin: ["Uretra perempuan pendek sehingga ISK lebih sering; meatus uretra terletak di antara klitoris dan introitus vagina.", "Retensi urin: kandung kemih teraba dan redup di suprapubik; pada laki-laki lanjut usia tersering karena BPH.", "Trauma panggul dengan darah di meatus uretra → curigai ruptur uretra; jangan pasang kateter uretra (pertimbangkan sistostomi).", "Batu ureter sering tersangkut di taut ureteropelvik, persilangan a. iliaka, dan taut ureterovesika — kolik menjalar ke lipat paha."] },
	{ id: "bahu", icon: "💪", name: "Sendi bahu & rotator cuff", color: "#7c3aed",
		m: { b: /^(Scapula|Clavicle|Humerus|Supraspinatus muscle|Infraspinatus muscle|Teres minor muscle|Teres major muscle|Subscapularis muscle|(Acromial|Clavicular|Scapular spinal) part of deltoid muscle|Articular capsule of glenohumeral joint|Glenoid labrum|Coraco-acromial ligament|Coracohumeral ligament|Subdeltoid bursa|Acromioclavicular ligament|(Superior|Middle|Inferior) glenohumeral ligament)$/, side: "r" },
		desc: "Sendi glenohumeral (bahu kanan): kepala humerus pada glenoid skapula, distabilkan labrum, kapsul, ligamen, dan rotator cuff (SITS: supraspinatus, infraspinatus, teres minor, subskapularis).",
		clin: ["Dislokasi bahu tersering ke anterior — periksa n. aksilaris (rasa raba kulit regio deltoid) sebelum dan sesudah reposisi.", "Robekan rotator cuff paling sering di tendon supraspinatus: nyeri pada busur abduksi 60–120° (painful arc), uji empty can.", "Fraktur klavikula tersering di sepertiga tengah; umumnya cukup arm sling.", "Frozen shoulder (kapsulitis adhesiva): gerak aktif & pasif terbatas, terutama rotasi eksternal — lebih sering pada diabetes."] },
	{ id: "tangan", icon: "✋", name: "Tangan & pergelangan", color: "#db2777",
		m: [{ g: /^(Carpal bones|Metacarpal bones|Phalanges of hand|Muscles of hand)$/, side: "r" }, { b: /^(Flexor retinaculum of wrist|Extensor retinaculum of wrist|Palmar aponeurosis|Superficial palmar arch|Deep palmar arch)$/, side: "r" }],
		desc: "Tangan kanan: 8 tulang karpal, 5 metakarpal, 14 falang; otot tenar, hipotenar, interosei, lumbrikal; retinakulum fleksor sebagai atap terowongan karpal; arkus palmaris superfisial & profunda.",
		clin: ["Sindrom terowongan karpal: n. medianus tertekan di bawah retinakulum fleksor — kesemutan jari 1–3½, uji Phalen & Tinel, atrofi tenar.", "Fraktur skafoid: nyeri tekan di anatomical snuffbox; risiko nekrosis avaskular kutub proksimal — imobilisasi walau rontgen awal normal.", "Fraktur radius distal tipe Colles (fragmen bergeser ke dorsal) tersering pada lansia yang jatuh bertumpu tangan.", "Uji Allen sebelum pungsi a. radialis menilai sirkulasi kolateral a. ulnaris melalui arkus palmaris.", "Luka di telapak dapat memutus tendon fleksor (zona II) — periksa fungsi FDS dan FDP tiap jari."] },
	{ id: "kaki", view: "kanan", icon: "🦶", name: "Kaki & pergelangan kaki", color: "#9333ea",
		m: [{ g: /^(Bones of foot|Muscles of foot)$/, side: "r" }, { b: /^(Calcaneal tendon|Plantar aponeurosis|Anterior talofibular ligament|Posterior talofibular ligament|Calcaneofibular ligament|Dorsalis pedis artery)$/, side: "r" }],
		desc: "Kaki kanan: 7 tulang tarsal, 5 metatarsal, 14 falang; lengkung longitudinal & transversal ditopang aponeurosis plantaris, ligamen, dan otot intrinsik.",
		clin: ["Keseleo pergelangan kaki tersering mencederai lig. talofibular anterior (inversi); Ottawa ankle rules menentukan perlu tidaknya rontgen.", "Ruptur tendon Achilles: uji Thompson positif (betis diremas, kaki tidak plantar fleksi).", "Kaki diabetik: periksa monofilamen dan denyut a. dorsalis pedis & tibialis posterior; ulkus tersering di bawah kepala metatarsal.", "Fasiitis plantaris: nyeri tumit pada langkah pertama pagi hari."] },
	{ id: "tulbel", view: "kiri", icon: "🦴", name: "Tulang belakang & medula spinalis", color: "#64748b",
		m: [{ g: /^(Vertebral column|Spinal cord)$/ }, { b: /^Intervertebral disc .*$/ }],
		desc: "7 vertebra servikal, 12 torakal, 5 lumbal, sakrum, dan koksigis dengan diskus intervertebralis; medula spinalis berakhir sebagai konus medularis setinggi L1–L2.",
		clin: ["Pungsi lumbal di sela L3–L4 atau L4–L5 (garis antarkrista iliaka ≈ L4) — di bawah konus medularis.", "Herniasi diskus tersering L4–L5 dan L5–S1: nyeri menjalar ke tungkai (iskialgia), uji Lasègue positif.", "Trauma: imobilisasi servikal sampai cedera tulang belakang disingkirkan (NEXUS/Canadian C-spine rule).", "Sindrom kauda ekuina — retensi urin, baal daerah sadel, kelemahan tungkai — adalah kedaruratan bedah.", "Spondilitis TB (Pott) tersering di torakolumbal: gibus dan abses paravertebral."] },
];

const ST = {
	organ: "", objs: [] as AObj[], ex: 0, hs: true, rot: false, clip: "none" as "none" | "x" | "y" | "z", clipT: 0.5, flip: false,
	peeled: [] as AObj[], part: -1, quiz: null as null | { pool: AObj[]; target: AObj | null; n: number; ok: number; done: boolean; last: string },
	/** 5.7: gigi FDI terpilih (mis. 36) */ tooth: 0,
};
/** 5.7: model perempuan lengkap memakai nama struktur model laki-laki → spec "m"; organ khusus perempuan tetap "f". */
const specOf = (d: OrganDef) => (model() === "f" ? (isFullFemale() ? d.m ?? d.f : d.f) : d.m);
let AVC: { key: string; list: OrganDef[] } | null = null;
/** Organ yang benar-benar ada pada model aktif (spec menghasilkan objek). */
export const available = () => {
	const key = model() + ":" + objects().length + ":" + (isFullFemale() ? 1 : 0);
	if (AVC?.key === key) return AVC.list;
	const list = ORGANS.filter((d) => { const sp = specOf(d); return !!sp && resolve(sp).length > 0; });
	AVC = { key, list }; return list;
};
/** 5.7: kelompok regio untuk halaman "Regio" atlas. */
export const STUDIO_GROUPS: { name: string; icon: string; ids: string[] }[] = [
	{ name: "Kepala & leher", icon: "🧠", ids: ["otak", "mata", "telinga", "hidung", "mulut", "laring", "leher"] },
	{ name: "Dada", icon: "🫀", ids: ["jantung", "paru", "payudara"] },
	{ name: "Perut", icon: "🫃", ids: ["lambung", "hati", "pankreas", "usus", "ginjal"] },
	{ name: "Panggul & reproduksi", icon: "🦴", ids: ["panggul", "vesika", "rahim", "hamil", "repro-m"] },
	{ name: "Anggota gerak & punggung", icon: "🦵", ids: ["bahu", "tangan", "lutut", "kaki", "tulbel"] },
	{ name: "Imun", icon: "🟢", ids: ["kgb"] },
];
export const organDef = (id: string) => ORGANS.find((d) => d.id === id);
let PENDING = "";
/** 5.7: buka Studio pada organ tertentu (dipakai halaman Regio). Bila mode sudah aktif, langsung pindah organ. */
export function studioOpen(id: string, c?: Ctx) { PENDING = id; ST.organ = id; if (c) { PENDING = ""; openOrgan(c, id); } }
const keyOf = (o: AObj) => o.base.replace(/ \d+$/, "") + "|" + o.side;
const label = (o: AObj) => shortName(o).replace(/ \(bagian \d+\)$/, "").replace(/ \d+( (kiri|kanan))?$/, "$1");

function restoreBounds(c: Ctx) { const b = isFemale() ? modelBounds() : MALE_BOUNDS; c.v.setBounds(b.min, b.max); }
/** Bagian yang masih tampil (tidak dikupas, tidak tersembunyi bawaan). */
const visibleParts = (c: Ctx) => ST.objs.filter((o) => !o.defHidden && !c.v.isHidden(o));

function hotspots(c: Ctx) {
	if (!ST.hs || !ST.objs.length || ST.quiz) { c.v.pins = []; c.v.requestRender(); return; }
	const parts = visibleParts(c);
	const by = new Map<string, AObj>();
	const size = new Map<string, number>();
	for (const o of parts) { const k = keyOf(o); size.set(k, (size.get(k) ?? 0) + o.vn); if (!by.has(k) || by.get(k)!.vn < o.vn) by.set(k, o); }
	const max = Platform.isMobile ? 6 : 10;
	const top = [...by.entries()].sort((a, b) => size.get(b[0])! - size.get(a[0])!).slice(0, max).map((e) => e[1]);
	const C = centerOf(c.v, parts.length ? parts : ST.objs); const cam = c.v.camPos();
	const def = ORGANS.find((d) => d.id === ST.organ);
	c.v.pins = top.map((o) => ({ c: outerPoint(o, C, cam), text: label(o), color: def?.color ?? "#22d3ee", id: "hs:" + o.i }));
	c.v.requestRender();
}
function applyClip(c: Ctx) { c.v.setClip(ST.clip, ST.clipT, ST.flip); }

function openOrgan(c: Ctx, id: string, focus = true) {
	const d = ORGANS.find((x) => x.id === id); const sp = d && specOf(d);
	if (!d || !sp) return;
	glottisExit(c);
	c.v.restoreExplode(); c.v.showAll();
	const os = resolve(sp);
	ST.organ = id; ST.objs = os; ST.ex = 0; ST.peeled = []; ST.part = -1; ST.quiz = null; ST.clip = "none"; ST.tooth = 0; c.hint(null);
	c.v.setClip("none", 0.5, false);
	if (!os.length) { c.toast("Organ ini tidak tersedia pada model yang aktif"); c.redraw(); return; }
	c.setLayers(sysOf(os));
	c.v.isolate(os);
	c.v.hide(os.filter((o) => o.defHidden));
	c.v.select(null, [], ""); c.v.setGlow([]);
	const b = boundsOf(os); c.v.setBounds(b.min, b.max);
	c.v.setExplode(0, os);
	if (focus) {
		// 5.7: selalu mulai dari pandangan baku organ (tidak mewarisi sudut kamera organ sebelumnya)
		const vis = os.filter((o) => !o.defHidden).length ? os.filter((o) => !o.defHidden) : os;
		const fb = boundsOf(vis, 0.005);
		const C: [number, number, number] = [(fb.min[0] + fb.max[0]) / 2, (fb.min[1] + fb.max[1]) / 2, (fb.min[2] + fb.max[2]) / 2];
		c.v.view(d.view ?? "depan", true, { c: C, r: Math.max(0.03, Math.hypot(fb.max[0] - fb.min[0], fb.max[1] - fb.min[1], fb.max[2] - fb.min[2]) / 2) });
	}
	c.refreshHidden();
	window.setTimeout(() => hotspots(c), focus ? 650 : 0);
	c.redraw();
}
function selectPart(c: Ctx, o: AObj | null) {
	ST.part = o ? o.i : -1;
	if (o) { c.v.select(o); c.v.setGlow([o], 0xfacc15); } else { c.v.select(null); c.v.setGlow([]); }
	c.redraw();
}
function nextQuiz(c: Ctx) {
	const q = ST.quiz; if (!q) return;
	if (q.n >= 5) { q.done = true; q.target = null; c.hint(null); c.redraw(); return; }
	const seen = new Set<string>(); const opts = q.pool.filter((o) => { const k = keyOf(o); if (seen.has(k)) return false; seen.add(k); return true; });
	q.target = opts[Math.floor(Math.random() * opts.length)] ?? null;
	q.n++;
	c.hint(q.target ? `🎯 Ketuk: ${label(q.target)}` : null);
	c.redraw();
}

// ================================================================ 5.7: odontogram FDI & jalan napas
export const FDI_TYPE: [string, string][] = [["medial incisor", "Insisivus sentral"], ["lateral incisor", "Insisivus lateral"], ["canine", "Kaninus (taring)"], ["first premolar", "Premolar pertama"], ["second premolar", "Premolar kedua"], ["first molar tooth", "Molar pertama"], ["second molar tooth", "Molar kedua"], ["", "Molar ketiga (bungsu)"]];
const TOOTH: { e: [string, string]; r: [string, string]; k: string }[] = [
	{ e: ["7–8 th", "6–7 th"], r: ["1 akar", "1 akar"], k: "Gigi paling sering terkena trauma/avulsi: gigi tanggal dapat ditanam kembali dalam 60 menit — simpan dalam susu atau saliva, pegang mahkotanya saja." },
	{ e: ["8–9 th", "7–8 th"], r: ["1 akar", "1 akar"], k: "Insisivus lateral atas sering kecil (peg-shaped) atau tidak tumbuh (agenesis) — variasi yang umum." },
	{ e: ["11–12 th", "9–10 th"], r: ["1 akar (terpanjang)", "1 akar"], k: "Akar terpanjang; kaninus atas kadang impaksi di palatum. Penting sebagai penyangga gigi tiruan." },
	{ e: ["10–11 th", "10–12 th"], r: ["2 akar", "1 akar"], k: "Sering dicabut untuk perawatan ortodonti. Akar premolar atas dekat dasar sinus maksilaris." },
	{ e: ["10–12 th", "11–12 th"], r: ["1 akar", "1 akar"], k: "Foramen mentale terletak di bawah apeks premolar kedua bawah — patokan blok n. mentalis." },
	{ e: ["6–7 th", "6–7 th"], r: ["3 akar", "2 akar"], k: "Molar permanen pertama tumbuh sekitar 6 tahun tanpa menggantikan gigi susu — paling sering karies; lindungi dengan pit & fissure sealant." },
	{ e: ["12–13 th", "11–13 th"], r: ["3 akar", "2 akar"], k: "Infeksi akar molar bawah dapat menembus ke ruang submandibula (angina Ludwig)." },
	{ e: ["17–21 th", "17–21 th"], r: ["bervariasi", "bervariasi"], k: "Molar ketiga sering impaksi dan menimbulkan perikoronitis. Model sumber tidak memuat molar ketiga." },
];
export const toothObj = (q: number, n: number): AObj | undefined => {
	const t = FDI_TYPE[n - 1]?.[0]; if (!t) return undefined;
	const base = `${q === 1 || q === 2 ? "Upper" : "Lower"} ${t}`; const side = q === 1 || q === 4 ? "r" : "l";
	return objects().find((o) => o.base === base && o.side === side);
};
const nerveOf = (q: number, n: number) => q <= 2
	? (n <= 3 ? "n. alveolaris superior anterior (cabang n. infraorbitalis, V2)" : n <= 5 ? "n. alveolaris superior medius (V2)" : "n. alveolaris superior posterior (V2)") + "; gingiva palatal: n. palatinus mayor / n. nasopalatinus"
	: "n. alveolaris inferior (V3) — blok mandibula membius semua gigi bawah sisi itu" + (n >= 4 ? "; gingiva bukal molar: n. bukalis" : "") + "; gingiva lingual: n. lingualis";
function odontogram(c: Ctx, el: HTMLElement) {
	const box = el.createDiv("mp-os-odo");
	box.createDiv({ cls: "mp-os-odoh", text: "🦷 Odontogram FDI — ketuk nomor gigi" });
	const g = box.createDiv("mp-os-odog");
	const rows = [[...[8, 7, 6, 5, 4, 3, 2, 1].map((n) => 10 + n), ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => 20 + n)], [...[8, 7, 6, 5, 4, 3, 2, 1].map((n) => 40 + n), ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => 30 + n)]];
	rows.forEach((r, ri) => {
		const row = g.createDiv("mp-os-odor" + (ri ? " is-low" : ""));
		r.forEach((fdi, k) => {
			if (k === 8) row.createDiv("mp-os-odomid");
			const q = Math.floor(fdi / 10), n = fdi % 10; const o = toothObj(q, n);
			const b = row.createEl("button", { cls: "mp-os-tooth" + (ST.tooth === fdi ? " is-on" : "") + (o ? "" : " is-na") + (n >= 6 ? " is-molar" : n >= 4 ? " is-pm" : ""), text: String(fdi), attr: { title: `${fdi} · ${FDI_TYPE[n - 1][1]} ${q === 1 || q === 2 ? "atas" : "bawah"} ${q === 1 || q === 4 ? "kanan" : "kiri"}${o ? "" : " (tidak ada di model)"}` } });
			b.onclick = () => { ST.tooth = fdi; if (o) { c.v.show([o]); selectPart(c, o); c.v.focus([o]); } else c.redraw(); };
		});
	});
	const lg = box.createDiv("mp-os-odol"); lg.createSpan({ text: "Kanan pasien" }); lg.createSpan({ text: "Kiri pasien" });
	if (ST.tooth) {
		const q = Math.floor(ST.tooth / 10), n = ST.tooth % 10; const up = q <= 2 ? 0 : 1; const t = TOOTH[n - 1];
		const card = box.createDiv("mp-os-tcard");
		card.createDiv({ cls: "mp-os-tn", text: `${ST.tooth} — ${FDI_TYPE[n - 1][1]} ${up ? "bawah" : "atas"} ${q === 1 || q === 4 ? "kanan" : "kiri"}` });
		const kv = (k: string, v: string) => { const r = card.createDiv("mp-os-tkv"); r.createSpan({ cls: "mp-os-tk", text: k }); r.createSpan({ text: v }); };
		kv("Erupsi", t.e[up]); kv("Akar", t.r[up]); kv("Persarafan", nerveOf(q, n)); kv("Gigi susu", n <= 5 ? `ada (${q + 4}${n}) — diganti gigi ini` : "tidak ada — gigi ini tumbuh di belakang gigi susu");
		card.createDiv({ cls: "mp-os-ck", text: "🩺 " + t.k });
	}
}
function frontPoint(o: AObj | undefined, mode: "low" | "high"): [number, number, number] | null {
	if (!o) return null;
	const p = sysGeo(o.sys).pos; let zmax = -Infinity;
	for (let v = o.v0; v < o.v0 + o.vn; v++) zmax = Math.max(zmax, p[v * 3 + 2]);
	let best = -1, by = mode === "low" ? Infinity : -Infinity;
	for (let v = o.v0; v < o.v0 + o.vn; v++) { if (p[v * 3 + 2] < zmax - 0.006 || Math.abs(p[v * 3]) > 0.012) continue; const y = p[v * 3 + 1]; if (mode === "low" ? y < by : y > by) { by = y; best = v; } }
	return best < 0 ? null : [p[best * 3], p[best * 3 + 1], p[best * 3 + 2]];
}
function airway(c: Ctx, kind: "lar" | "krk") {
	const O = objects(); const f = (b: string) => O.find((o) => o.base === b);
	const ep = f("Epiglottis"), th = f("Thyroid cartilage"), cr = f("Cricoid cartilage"); const ars = O.filter((o) => o.base === "Arytenoid cartilage");
	if (!th || !cr) { c.toast("Kartilago laring tidak ada pada model aktif"); return; }
	c.v.show(ST.objs.filter((o) => !o.defHidden)); ST.peeled = [];
	if (kind === "lar") {
		const tgt: [number, number, number] = ep && ars.length ? [(ep.c[0] + ars.reduce((a, o) => a + o.c[0], 0) / ars.length) / 2, (ep.c[1] + ars.reduce((a, o) => a + o.c[1], 0) / ars.length) / 2 - 0.004, (ep.c[2] + ars.reduce((a, o) => a + o.c[2], 0) / ars.length) / 2] : th.c;
		// bagian luar (konstriktor, palatum, uvula, tonsil) dikupas agar lumen terlihat seperti lewat bilah laringoskop
		const hideRe = /constrictor|Soft palate|Uvula|Palatine tonsil|Nasopharynx|Oropharynx|Laryngopharynx|Mucosa of pharynx|Hyoid|Thyrohyoid|Median thyrohyoid|Auditory tube/;
		const hid = ST.objs.filter((o) => hideRe.test(o.base)); c.v.hide(hid); ST.peeled.push(...hid);
		// pandangan operator dari kepala pasien: mata di anterosuperior, "atas" layar = anterior (seperti laringoskopi direk)
		c.v.setCam({ p: [tgt[0], tgt[1] + 0.088, tgt[2] + 0.022], t: tgt, up: [0, 0, 1] });
		const pins: typeof c.v.pins = [];
		if (ep) pins.push({ c: [ep.c[0], ep.c[1] + 0.008, ep.c[2] + 0.004], text: "Epiglotis", color: "#f59e0b", big: true });
		for (const a of ars) pins.push({ c: a.c, text: "Aritenoid " + (a.side === "l" ? "kiri" : "kanan"), color: "#22d3ee" });
		pins.push({ c: [tgt[0], tgt[1] - 0.006, tgt[2] + 0.002], text: "Rima glotis", color: "#ef4444", big: true });
		c.v.pins = pins; c.hint("Pandangan laringoskopi: epiglotis diangkat → tampak pita suara (rima glotis) di antara kartilago aritenoid. Selipkan pipa ETT di antara pita suara.");
	} else {
		const a = frontPoint(th, "low"), b = frontPoint(cr, "high");
		const m: [number, number, number] = a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 0.002] : th.c;
		c.v.setCam({ p: [m[0] - 0.11, m[1] + 0.04, m[2] + 0.2], t: [m[0], m[1] + 0.016, m[2]] });
		c.v.pins = [{ c: m, text: "Membran krikotiroid", color: "#ef4444", big: true }, ...(a ? [{ c: a, text: "Tepi bawah kartilago tiroid", color: "#22d3ee" }] : []), ...(b ? [{ c: b, text: "Arkus krikoid", color: "#a78bfa" }] : [])];
		c.hint("Krikotirotomi: raba jakun (kartilago tiroid) → turun ke cekungan lunak di atas krikoid → insisi melintang membran krikotiroid, masukkan pipa 6.0. Hindari pada anak <12 tahun (pakai jarum).");
	}
	c.v.requestRender(); c.redraw();
}

export function registerOrgan3() {
	regMode({
		id: "o:studio", cat: "regio", icon: "🔬", label: "Studio organ", models: ["m", "f"],
		desc: "Pilih organ → tampil sendiri di panggung dengan titik penanda berlabel, urai (explode), kupas lapis, potong, putar otomatis, dan kuis ketuk bagian.",
		enter: (c) => {
			const av = available();
			const want = PENDING || ST.organ; PENDING = "";
			const pick = av.find((d) => d.id === want) ?? av[0];
			c.v.labelOn = false;
			if (pick) openOrgan(c, pick.id);
		},
		exit: (c) => {
			glottisExit(c);
			c.v.setAutoRotate(false); ST.rot = false; c.v.pins = []; c.v.setClip("none", 0.5, false); restoreBounds(c);
			c.v.restoreExplode(); c.v.showAll(); c.v.setGlow([]); c.hint(null); ST.quiz = null; c.v.labelOn = true; c.refreshHidden();
		},
		pick: (c, o) => {
			const q = ST.quiz;
			if (q && q.target && !q.done) {
				const ok = !!o && keyOf(o) === keyOf(q.target);
				if (ok) q.ok++;
				q.last = ok ? `✅ Benar: ${label(q.target)}` : `❌ Itu ${o ? label(o) : "bukan bagian organ"} — yang dicari: ${label(q.target)}`;
				c.v.setGlow([q.target], ok ? 0x22c55e : 0xef4444); c.v.select(q.target);
				window.setTimeout(() => { if (ST.quiz === q) { c.v.setGlow([]); c.v.select(null); nextQuiz(c); } }, ok ? 900 : 1800);
				c.redraw(); return;
			}
			if (o && ST.objs.some((x) => x.i === o.i)) selectPart(c, o);
			else if (o) c.toast(nameOf(o));
		},
		pin: (c, id) => { if (id.startsWith("hs:")) { const o = ST.objs.find((x) => x.i === Number(id.slice(3))); if (o) selectPart(c, o); } },
		panel: (c, el) => panel(c, el),
	});
}

function panel(c: Ctx, el: HTMLElement) {
	const av = available();
	// ---------- 5.7: pilihan organ ringkas (strip bergulir, urut per regio) — isi organ langsung terlihat
	const order = STUDIO_GROUPS.flatMap((g) => g.ids);
	const rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? 999 : i; };
	const strip = el.createDiv({ cls: "mp-os-strip", attr: { "aria-label": "Pilih organ/regio" } });
	for (const d of [...av].sort((a, b) => rank(a.id) - rank(b.id))) {
		const b = strip.createEl("button", { cls: "mp-os-sc" + (ST.organ === d.id ? " is-on" : ""), attr: { "aria-pressed": String(ST.organ === d.id), title: d.name } });
		b.style.setProperty("--oc", d.color);
		b.createSpan({ cls: "mp-os-sci", text: d.icon }); b.createSpan({ text: d.name.replace(/ \(.*\)$/, "") });
		b.onclick = () => openOrgan(c, d.id);
	}
	strip.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strip.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
	window.requestAnimationFrame(() => { const on = strip.querySelector<HTMLElement>(".mp-os-sc.is-on"); if (on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2; });
	const other = ORGANS.filter((d) => !av.includes(d) && (model() === "f" ? d.id === "repro-m" : !!d.f && !d.m));
	if (other.length) el.createDiv({ cls: "mp-os-note", text: `${model() === "f" ? "♂ Hanya di model laki-laki" : "♀ Hanya di model perempuan"}: ${other.map((d) => d.name).join(", ")} — ganti model lewat tombol ♂/♀ di kepala halaman.` });
	const d = ORGANS.find((x) => x.id === ST.organ);
	if (!d) return;
	if (!ST.objs.length) { el.createDiv({ cls: "mp-x3-empty", text: "Organ ini tidak tersedia pada model yang aktif." }); return; }

	// ---------- kepala organ
	const hd = el.createDiv("mp-os-head"); hd.style.setProperty("--oc", d.color);
	hd.createDiv({ cls: "mp-os-hi", text: d.icon });
	const ht = hd.createDiv("mp-grow");
	ht.createDiv({ cls: "mp-os-hn", text: d.name });
	const vis = visibleParts(c);
	ht.createDiv({ cls: "mp-os-hs", text: `${new Set(ST.objs.map(keyOf)).size} bagian · ${ST.objs.reduce((a, o) => a + o.tn, 0).toLocaleString("id-ID")} △${ST.peeled.length ? ` · ${ST.peeled.length} dikupas` : ""}` });
	el.createDiv({ cls: "mp-os-desc", text: d.desc });

	// ---------- kendali
	const ctl = el.createDiv("mp-os-ctl");
	const row = (lbl: string) => { const r = ctl.createDiv("mp-os-row"); r.createSpan({ cls: "mp-os-rl", text: lbl }); return r; };
	const r1 = row("Urai");
	const ex = r1.createEl("input", { type: "range", cls: "mp-os-range", attr: { min: "0", max: "1", step: "0.01", "aria-label": "Jarak urai" } }); ex.value = String(ST.ex);
	let raf = 0;
	ex.oninput = () => { if (raf) return; raf = window.requestAnimationFrame(() => { raf = 0; ST.ex = Number(ex.value); c.v.setExplode(ST.ex); hotspots(c); }); };
	const r2 = row("Potong");
	for (const [ax, t] of [["z", "Koronal"], ["x", "Sagital"], ["y", "Aksial"]] as ["x" | "y" | "z", string][]) {
		const b = r2.createEl("button", { cls: "mp-os-chip" + (ST.clip === ax ? " is-on" : ""), text: t });
		b.onclick = () => { ST.clip = ST.clip === ax ? "none" : ax; ST.clipT = 0.5; applyClip(c); c.redraw(); };
	}
	if (ST.clip !== "none") {
		const r3 = row("");
		const cr = r3.createEl("input", { type: "range", cls: "mp-os-range", attr: { min: "0", max: "1", step: "0.005", "aria-label": "Posisi potongan" } }); cr.value = String(ST.clipT);
		cr.oninput = () => { ST.clipT = Number(cr.value); applyClip(c); };
		const fb = r3.createEl("button", { cls: "mp-os-chip", text: "⇄", attr: { title: "Balik sisi potongan" } }); fb.onclick = () => { ST.flip = !ST.flip; applyClip(c); };
	}
	const acts = ctl.createDiv("mp-os-acts");
	const act = (icon: string, text: string, on: () => void, active = false, title = text) => { const b = acts.createEl("button", { cls: "mp-os-act" + (active ? " is-on" : ""), attr: { title } }); const i = b.createSpan(); setIcon(i, icon); b.createSpan({ text }); b.onclick = on; return b; };
	act("layers", "Kupas", () => {
		const parts = visibleParts(c); if (parts.length <= 1) { c.toast("Tidak ada lapisan lagi untuk dikupas"); return; }
		const C = centerOf(c.v, parts);
		const score = (o: AObj) => o.r - 0.5 * Math.hypot(o.c[0] - C[0], o.c[1] - C[1], o.c[2] - C[2]);
		const outer = parts.reduce((a, o) => (score(o) > score(a) ? o : a));
		c.v.hide([outer]); ST.peeled.push(outer); c.toast(`Dikupas: ${label(outer)}`); hotspots(c); c.redraw();
	}, false, "Kupas lapisan terluar satu per satu");
	act("undo-2", "Pulihkan", () => { if (ST.peeled.length) { c.v.show(ST.peeled); ST.peeled = []; } c.v.show(ST.objs.filter((o) => !o.defHidden)); hotspots(c); c.redraw(); }, false, "Tampilkan lagi semua bagian organ");
	act("rotate-cw", "Putar", () => { ST.rot = !ST.rot; c.v.setAutoRotate(ST.rot); c.redraw(); }, ST.rot, "Putar otomatis");
	act("map-pin", "Penanda", () => { ST.hs = !ST.hs; hotspots(c); c.redraw(); }, ST.hs, "Tampilkan/sembunyikan titik penanda berlabel");
	act("focus", "Fokus", () => { const vp = visibleParts(c); c.v.focus(vp.length ? vp : ST.objs); window.setTimeout(() => hotspots(c), 650); }, false, "Bingkai ulang organ");
	act("target", ST.quiz && !ST.quiz.done ? "Stop kuis" : "Kuis", () => {
		if (ST.quiz && !ST.quiz.done) { ST.quiz = null; c.hint(null); hotspots(c); c.redraw(); return; }
		const pool = visibleParts(c).filter((o) => aid(o.base)?.id && o.r > 0.004);
		if (pool.length < 3) { c.toast("Bagian bernama terlalu sedikit untuk kuis"); return; }
		ST.quiz = { pool, target: null, n: 0, ok: 0, done: false, last: "" }; c.v.pins = []; c.v.requestRender(); nextQuiz(c);
	}, !!ST.quiz && !ST.quiz.done, "Kuis: ketuk bagian yang disebut");

	// ---------- 5.7: alat khusus regio
	if (d.id === "mulut") odontogram(c, el);
	if (d.id === "laring" || d.id === "leher") {
		const ar = el.createDiv("mp-os-acts mp-os-air");
		const b1 = ar.createEl("button", { cls: "mp-os-act" }); const i1 = b1.createSpan(); setIcon(i1, "scan-eye"); b1.createSpan({ text: "Laringoskopi" }); b1.onclick = () => airway(c, "lar");
		const b2 = ar.createEl("button", { cls: "mp-os-act" }); const i2 = b2.createSpan(); setIcon(i2, "crosshair"); b2.createSpan({ text: "Krikotirotomi" }); b2.onclick = () => { glottisExit(c); airway(c, "krk"); };
		if (d.id === "laring") glottisPanel(c, el);
	}
	// ---------- kuis
	if (ST.quiz) {
		const q = ST.quiz; const box = el.createDiv("mp-os-quiz");
		if (q.done) {
			box.createDiv({ cls: "mp-os-qt", text: `Selesai: ${q.ok}/5 benar ${q.ok >= 4 ? "🎉" : q.ok >= 3 ? "👍" : "💪"}` });
			const again = box.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Ulangi kuis" });
			again.onclick = () => { ST.quiz = { pool: q.pool, target: null, n: 0, ok: 0, done: false, last: "" }; nextQuiz(c); };
		} else {
			box.createDiv({ cls: "mp-os-qt", text: `Soal ${q.n}/5 · skor ${q.ok}` });
			if (q.target) box.createDiv({ cls: "mp-os-qq", text: `Ketuk pada model: ${label(q.target)}` });
			if (q.last) box.createDiv({ cls: "mp-os-ql", text: q.last });
		}
	}

	// ---------- kartu bagian terpilih
	const sel = ST.part >= 0 ? ST.objs.find((o) => o.i === ST.part) : undefined;
	if (sel) {
		const a = aid(sel.base); const card = el.createDiv("mp-os-card");
		card.createDiv({ cls: "mp-os-cn", text: nameOf(sel) });
		const la = latinFull(sel.base); if (la) card.createDiv({ cls: "mp-os-cl", text: la });
		if (a?.aw) card.createDiv({ cls: "mp-os-caw", text: `Awam: ${a.aw}` });
		if (a?.d) card.createDiv({ cls: "mp-os-cd", text: a.d });
		if (a?.k) { const k = card.createDiv("mp-os-ck"); k.createSpan({ cls: "mp-os-ckh", text: "🩺 Klinis " }); k.createSpan({ text: a.k }); }
		const r = card.createDiv("mp-os-crow");
		const h = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Sembunyikan" }); h.onclick = () => { c.v.hide([sel]); ST.peeled.push(sel); selectPart(c, null); hotspots(c); };
		const x = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Tutup" }); x.onclick = () => selectPart(c, null);
	}

	// ---------- daftar bagian
	const by = new Map<string, AObj[]>();
	for (const o of ST.objs) { if (o.defHidden && !vis.includes(o)) continue; const k = keyOf(o); const a = by.get(k) ?? []; a.push(o); by.set(k, a); }
	const list = [...by.values()].sort((a, b) => b.reduce((s, o) => s + o.vn, 0) - a.reduce((s, o) => s + o.vn, 0));
	el.createDiv({ cls: "mp-x3-ph", text: `🧩 Bagian (${list.length})` });
	const chips = el.createDiv("mp-os-parts");
	for (const os of list.slice(0, 80)) {
		const o0 = os[0]; const hidden = os.every((o) => c.v.isHidden(o));
		const b = chips.createEl("button", { cls: "mp-os-part" + (os.some((o) => o.i === ST.part) ? " is-on" : "") + (hidden ? " is-off" : ""), text: label(o0) + (os.length > 1 ? ` ×${os.length}` : "") });
		b.onclick = () => { if (hidden) { c.v.show(os); ST.peeled = ST.peeled.filter((p) => !os.includes(p)); hotspots(c); } c.v.select(null, os.map((o) => o.i), label(o0)); c.v.setGlow(os, 0xfacc15); ST.part = o0.i; c.redraw(); };
	}
	if (list.length > 80) el.createDiv({ cls: "mp-small mp-muted", text: `+${list.length - 80} bagian lain — ketuk langsung pada model.` });

	// ---------- mutiara klinis
	el.createDiv({ cls: "mp-x3-ph", text: "🩺 Mutiara klinis" });
	const ul = el.createEl("ul", { cls: "mp-os-clin" });
	for (const t of d.clin) ul.createEl("li", { text: t });
	el.createDiv({ cls: "mp-small mp-muted", text: "Ketuk titik penanda atau bagian pada model untuk penjelasan. Seret untuk memutar, cubit untuk memperbesar." });
}
