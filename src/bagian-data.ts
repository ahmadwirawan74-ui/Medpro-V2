/**
 * MedPro 4.7 — Data "Bagian klinis": 11 bagian (stase) beserta pemetaan ke database penyakit, keterampilan SKDI,
 * materi pemeriksaan fisik, prosedur, halaman alat yang sudah ada, skor klinis, dan daftar alat interaktif baru.
 */
import type { Page } from "./hub-view";
import { DISEASES, Disease } from "./med-dis";

export interface BTool { id: string; ic: string; t: string; d: string; kw: string }
export interface Bagian {
	id: string; name: string; tag: string; c: string; c2: string;
	/** sistem SKDI penyakit yang termasuk */
	sys: string[];
	/** penyakit tambahan lintas sistem */
	inc?: string[];
	/** sistem keterampilan SKDI + indeks tambahan */
	skill: string[]; skillX?: number[];
	/** grup materi pemeriksaan fisik (med-pf-skdi) */
	pf: string[];
	/** id prosedur (f-proc-data) */
	proc: string[];
	pages: Page[];
	skor?: [string, string][];
	subs?: [string, string, (d: Disease, s: string) => boolean][];
	tools: BTool[];
	kw: string;
}

const rx = (re: RegExp) => (_d: Disease, s: string) => re.test(s);
const THT = /^(oma|ome|omsk|otitis|mastoid|miringitis|benda-asing-(telinga|hidung)|serumen|perforasi-mt|barotrauma-telinga|otosklerosis|presbiakusis|nihl|tuli|furunkel-hidung|epistaksis|rinitis|rinosinusitis|deviasi-septum|hematoma-septum|fraktur-nasal|tinitus|tortikolis|vcd|labirinitis)/;
const OBS = /hamil|kehamil|persalin|nifas|abortus|ektopik|plasent|preeklam|eklam|hiperemesis|emesis|ketuban|\bkpd\b|preterm|posterm|janin|iufd|\bpjt\b|korioam|distosia|\bcpd\b|ruptur-uteri|ruptur-perineum|retensio|inversio|\bhpp\b|syok-obstetri|subinvolusio|tali-pusat|\bmola\b|gemelli|malpresentasi|polihidram|inkompatib|inkompetensi|robekan-serviks|\bdmg\b|kb-nifas|bendungan|puting|pascapersalinan|fistula-obstetri|toksoplasm|infeksi-kehamilan/;
const PRIA = /ereksi|ejakulasi|ginekomastia/;
const INFEKSI = /dengue|malaria|leptospir|sepsis|tifoid|hiv|tetanus|rabies|toksoplasm|filaria|campak|morbili|varisela|difteri|pertusis|influenza|tbparu|tb-hiv|tuberkul|cmv|leishman|limfadenitis/;

export const BAGIAN: Bagian[] = [
	{ id: "psikiatri", name: "Psikiatri", tag: "Kesehatan jiwa & perilaku", c: "#7c3aed", c2: "#c026d3",
		sys: ["psikiatri"], skill: ["psikiatri"], pf: ["psikiatri"], proc: [], pages: ["mjiwa", "mspikes", "mgeriatri"],
		subs: [["psikotik", "Psikotik", rx(/psikotik|skizo|waham/)], ["mood", "Mood & cemas", rx(/depresi|bipolar|afektif|anxietas|ansietas|cemas|panik|fobi|obsesif|stres|disosiatif|somato|penyesuaian/)], ["zat", "Zat psikoaktif", rx(/zat|alkohol|opioid|kanabis|putus|intoksikasi|adiksi|game/)], ["anak", "Anak & perkembangan", rx(/anak|perkembangan|retardasi|autis|adhd|hiperkinetik|tingkah laku|disabilitas|emosional/)], ["darurat", "Kedaruratan", rx(/gaduh|bunuh diri|neuroleptik|distonia|delirium/)]],
		tools: [
			{ id: "mse", ic: "🧠", t: "Status mental interaktif", d: "Ketuk temuan tiap domain → status psikiatrikus rapi, siap salin ke CPPT", kw: "status mental mse psikiatrikus penampilan afek mood waham halusinasi tilikan" },
			{ id: "ppdgj", ic: "📋", t: "Kriteria PPDGJ-III", d: "Depresi, skizofrenia, cemas menyeluruh & panik — centang gejala, diagnosis muncul", kw: "ppdgj diagnosis depresi skizofrenia gad cemas panik kriteria f20 f32 f41" },
			{ id: "panss", ic: "🌡️", t: "PANSS-EC (gaduh gelisah)", d: "Lima butir 1–7 untuk beratnya agitasi + grafik respons terapi", kw: "panss ec agitasi gaduh gelisah amuk" },
		], kw: "jiwa psikiatri mental" },
	{ id: "indera", name: "Indera", tag: "Mata · telinga · hidung · tenggorok", c: "#0284c7", c2: "#06b6d4",
		sys: ["indra"], skill: ["indra"], pf: ["mata", "tht"], proc: ["serumen", "tampon"], pages: ["malat", "mvertigo"],
		subs: [["mata", "👁️ Mata", (d) => !THT.test(d.id)], ["tht", "👂 THT", (d) => THT.test(d.id)]],
		tools: [
			{ id: "matamerah", ic: "👁️", t: "Simulator mata merah", d: "Atur visus, pola injeksi, sekret, kornea & pupil — mata berubah, diagnosis banding tersusun", kw: "mata merah konjungtivitis keratitis uveitis glaukoma akut injeksi siliar perdarahan subkonjungtiva" },
			{ id: "garputala", ic: "🎵", t: "Garpu tala: Rinne · Weber · Schwabach", d: "Masukkan hasil tes → tuli konduktif, sensorineural, atau normal", kw: "garpu tala rinne weber schwabach tuli konduktif sensorineural pendengaran" },
			{ id: "otoskopi", ic: "🔦", t: "Otoskopi membran timpani", d: "Gambar MT normal, 5 stadium OMA, OME, OMSK & serumen — beserta terapinya", kw: "otoskopi membran timpani oma stadium supurasi perforasi omsk ome serumen refleks cahaya" },
			{ id: "visus", ic: "👓", t: "Visus & kacamata baca", d: "Konversi Snellen ↔ desimal ↔ logMAR, kategori gangguan penglihatan, adisi presbiopia", kw: "visus snellen logmar kebutaan presbiopia kacamata baca adisi" },
		], kw: "mata tht telinga hidung tenggorok indra" },
	{ id: "respirasi", name: "Respirasi", tag: "Paru & saluran napas", c: "#0891b2", c2: "#22d3ee",
		sys: ["respirasi"], skill: ["respirasi"], pf: ["respirasi"], proc: ["nebul", "needle", "wsd", "agd", "intubasi"], pages: ["mparu", "mauskultasi", "mventilator", "mo2", "mtropis"], skor: [["pesi", "sPESI (emboli paru)"]],
		subs: [["infeksi", "Infeksi", rx(/pneumonia|tb|tuberkul|bronkitis|bronkiolitis|faringitis|tonsil|laringitis|influenza|pertusis|difteri|abses|empiema|sars|covid|flu|epiglotitis|croup/)], ["obstruktif", "Asma & PPOK", rx(/asma|ppok|bronkiektasis|emfisema/)], ["pleura", "Pleura & trauma", rx(/pneumotoraks|efusi|hemotoraks|kontusio|fraktur-kosta|empiema|pleura/)], ["tumor", "Tumor", rx(/karsinoma|kanker|tumor/)]],
		tools: [
			{ id: "polanapas", ic: "🌬️", t: "Pola napas hidup", d: "Gelombang bergerak: Kussmaul, Cheyne-Stokes, Biot, apneustik & lainnya + tebak pola", kw: "pola napas kussmaul cheyne stokes biot apneustik takipnea bradipnea" },
			{ id: "spiro", ic: "📈", t: "Spirometri interaktif", d: "FEV1/FVC → obstruktif, restriktif, campuran; kurva flow-volume tergambar", kw: "spirometri fev1 fvc obstruktif restriktif gold reversibilitas flow volume" },
			{ id: "curb", ic: "🫁", t: "CURB-65 & tempat rawat", d: "Skor keparahan pneumonia komunitas (dengan/tanpa ureum)", kw: "curb 65 crb pneumonia rawat inap" },
		], kw: "paru respirasi napas sesak" },
	{ id: "kardio", name: "Kardiovaskular", tag: "Jantung & pembuluh darah", c: "#e11d48", c2: "#fb7185",
		sys: ["kardio"], skill: ["kardio"], pf: ["kardio"], proc: ["ekg", "rjp"], pages: ["mkardio", "medekg", "mauskultasi", "mantikoag", "mresus"], skor: [["grace", "GRACE"], ["timi", "TIMI UA/NSTEMI"], ["timistemi", "TIMI STEMI"], ["chads", "CHA₂DS₂-VASc"], ["hasbled", "HAS-BLED"]],
		subs: [["koroner", "Koroner", rx(/angina|infark|koroner|\bska\b|stemi|iskem/)], ["aritmia", "Aritmia", rx(/aritmia|fibrilasi|takikardi|bradikardi|blok|flutter|ekstrasistol|henti/)], ["ht", "Hipertensi", rx(/hipertensi|krisis-ht/)], ["gagal", "Gagal jantung", rx(/gagal jantung|gagal-jantung|kardiomiopati|edema paru/)], ["vaskular", "Vaskular", rx(/vena|arteri|aorta|varises|trombo|raynaud|vaskular|limf|tungkai/)]],
		tools: [
			{ id: "tensi", ic: "🩺", t: "Klasifikasi tekanan darah", d: "Meteran TD bergerak, derajat hipertensi & penapisan krisis hipertensi", kw: "tekanan darah hipertensi derajat krisis urgensi emergensi perhi esh" },
			{ id: "ritme", ic: "💓", t: "Tebak ritme EKG", d: "Strip EKG bergerak dari 16 ritme — tebak, lalu pelajari kriteria & terapinya", kw: "ekg ritme irama aritmia fibrilasi atrium vt vf blok av kuis tebak" },
			{ id: "heart", ic: "❤️", t: "HEART score nyeri dada", d: "History · ECG · Age · Risk · Troponin → risiko MACE & tindak lanjut", kw: "heart score nyeri dada sindrom koroner mace troponin" },
		], kw: "jantung kardio pembuluh darah" },
	{ id: "gastro", name: "Gastroenterologi & Hepatologi", tag: "Saluran cerna, hati, empedu & pankreas", c: "#ea580c", c2: "#f59e0b",
		sys: ["gi"], skill: ["gi"], pf: ["abdomen"], proc: ["ngt"], pages: ["mgigi", "mcairan", "medtools"], skor: [["gbs", "Glasgow-Blatchford"], ["meld", "MELD-Na"]],
		subs: [["mulut", "Mulut & esofagus", rx(/mulut|gigi|gusi|lidah|stomatitis|parotitis|sialo|oral|bibir|esofag|ludwig|kandidiasis-oral|gerd|refluks/)], ["lambung", "Lambung & usus", rx(/dispepsia|gastritis|ulkus|lambung|gaster|duoden|diare|disentri|kolitis|konstipasi|ileus|hemoroid|fisura|fistula|apendis|hernia|intususepsi|hirschsprung|atresia|kolorektal|divertikul|\bibs\b|\bibd\b|malabsorpsi|cacing|askariasis|amebiasis|enteritis|tifoid|kolera|perforasi|peritonit/)], ["hepatobilier", "Hati, empedu & pankreas", rx(/hepatitis|sirosis|hati|hepar|ikterus|kolesist|kolelit|empedu|bilier|pankrea|kolangi|perlemakan|koledok/)]],
		tools: [
			{ id: "perut", ic: "🗺️", t: "Peta nyeri perut 9 regio", d: "Ketuk regio → diagnosis banding, tanda khas & tanda bahaya", kw: "nyeri perut abdomen regio akut diagnosis banding mcburney murphy" },
			{ id: "bristol", ic: "💩", t: "Skala feses Bristol", d: "Tujuh bentuk feses bergambar + tanda alarm yang perlu dirujuk", kw: "bristol feses tinja konstipasi diare tanda alarm" },
			{ id: "child", ic: "🫒", t: "Child-Pugh sirosis", d: "Ketuk 5 kriteria → kelas A/B/C, kesintasan & penyesuaian obat", kw: "child pugh sirosis hati prognosis albumin bilirubin asites ensefalopati" },
		], kw: "gastro lambung usus hati perut" },
	{ id: "ginjal", name: "Ginjal & Saluran Kemih", tag: "Nefrologi & urologi", c: "#0d9488", c2: "#2dd4bf",
		sys: ["ginjal"], skill: ["ginjal"], pf: ["abdomen"], proc: ["kateter", "sirkumsisi"], pages: ["mnefro", "muro", "mcairan", "medlab"],
		subs: [["infeksi", "Infeksi", rx(/\bisk\b|pielonefritis|sistitis|uretritis|prostatitis|epididim|orkitis/)], ["ginjal", "Ginjal", rx(/ginjal|glomerul|nefr|\baki\b|\bckd\b|\bgna\b|renal|tubul|asidosis|wilms/)], ["urologi", "Urologi", rx(/batu|kolik|\bbph\b|prostat|fimosis|parafimosis|torsio|hidrokel|kriptork|hipospadia|striktur|retensi|testis|spermatokel|varikokel|buli|vesika|urotelial/)]],
		tools: [
			{ id: "dipstik", ic: "🧪", t: "Urinalisis dipstik", d: "Ketuk warna tiap bantalan strip → interpretasi ISK, KAD, nefrotik, hepatitis, hemolisis", kw: "urinalisis dipstik urin leukosit nitrit protein keton glukosa darah berat jenis" },
			{ id: "kdigo", ic: "🟩", t: "Peta risiko PGK (KDIGO)", d: "eGFR CKD-EPI 2021 + albuminuria → sel peta panas, jadwal pantau & rujuk", kw: "kdigo pgk ckd egfr ckd-epi albuminuria acr stadium" },
			{ id: "aki", ic: "⚡", t: "Stadium AKI (KDIGO)", d: "Kreatinin & produksi urin → stadium 1–3 + bundel tata laksana", kw: "aki gangguan ginjal akut kdigo kreatinin urin output stadium" },
		], kw: "ginjal nefro urologi kemih" },
	{ id: "obgyn", name: "Obstetri & Ginekologi", tag: "Kehamilan, persalinan & reproduksi", c: "#db2777", c2: "#f472b6",
		sys: ["reproduksi"], skill: ["reproduksi"], pf: ["reproduksi"], proc: ["resus-neo"], pages: ["mobstetri", "mgine", "mneonat", "mskrining", "mhiv"],
		subs: [["obstetri", "🤰 Obstetri", (d, s) => OBS.test(s)], ["gine", "🌸 Ginekologi & payudara", (d, s) => !OBS.test(s) && !PRIA.test(s)], ["pria", "♂️ Reproduksi pria", (d, s) => PRIA.test(s)]],
		tools: [
			{ id: "janin", ic: "👶", t: "Kalender kehamilan & janin", d: "HPHT → usia kehamilan, HPL, cincin 40 minggu, ukuran janin tiap minggu & jadwal ANC", kw: "hpht hpl usia kehamilan naegele janin minggu anc trimester" },
			{ id: "tfu", ic: "🤰", t: "Tinggi fundus & taksiran berat janin", d: "Geser usia kehamilan → fundus bergerak; TFU → TBJ Johnson-Toshach", kw: "tfu tinggi fundus uteri leopold tbj johnson toshach mcdonald" },
			{ id: "abortus", ic: "🩸", t: "Perdarahan kehamilan", d: "Jenis abortus dari serviks & jaringan (bergambar) + plasenta previa vs solusio", kw: "abortus imminens insipiens inkomplit komplit missed perdarahan hamil plasenta previa solusio" },
		], kw: "obstetri ginekologi kandungan hamil" },
	{ id: "endokrin", name: "Endokrin, Metabolik & Nutrisi", tag: "Diabetes, tiroid & gizi", c: "#65a30d", c2: "#a3e635",
		sys: ["endokrin"], skill: ["endokrin"], skillX: [640, 664], pf: ["umum"], proc: [], pages: ["mendo", "mgiziklinis", "mkronis", "mluka"],
		subs: [["dm", "Diabetes", rx(/diabet|hipoglik|\bkad\b|\bhhs\b|\bdm\d?\b|dm-|prediabetes/)], ["tiroid", "Tiroid", rx(/tiroid|goiter|struma|graves|hashimoto|kretin/)], ["gizi", "Gizi & metabolik", rx(/gizi|obesitas|malnutrisi|marasmus|kwashiorkor|stunting|defisiensi|vitamin|dislipid|gout|hiperurisem|metabolik/)]],
		tools: [
			{ id: "dm", ic: "🩸", t: "Diagnosis DM & prediabetes", d: "GDP, TTGO, GDS & HbA1c di pita warna PERKENI → normal, prediabetes, atau DM", kw: "diabetes dm prediabetes gdp ttgo hba1c gds perkeni diagnosis" },
			{ id: "tiroid", ic: "🦋", t: "Tiroid: indeks Wayne & TSH–FT4", d: "Skor klinis hipertiroid + peta interpretasi TSH dan FT4", kw: "tiroid wayne hipertiroid hipotiroid tsh ft4 graves" },
			{ id: "metsin", ic: "⚖️", t: "Sindrom metabolik & IMT Asia", d: "Lima kriteria menyala satu per satu (IDF & harmonisasi 2009)", kw: "sindrom metabolik imt bmi lingkar pinggang obesitas sentral idf" },
		], kw: "endokrin diabetes tiroid gizi metabolik" },
	{ id: "hii", name: "Hematologi, Imunologi & Infeksi", tag: "Darah, imun & penyakit infeksi/tropis", c: "#be123c", c2: "#f43f5e",
		sys: ["hemato"], inc: ["tifoid", "tifoid-komplikasi", "hiv-dewasa", "hiv-anak", "tetanus", "rabies", "toksoplasmosis-serebral", "filariasis", "campak", "varisela", "difteri", "pertusis", "influenza", "tbparu", "tb-hiv", "infeksi-cmv"],
		skill: ["hemato"], skillX: [618, 644, 646, 665, 683], pf: ["umum"], proc: ["venapungsi", "injeksi", "infus"], pages: ["mhemato", "mtropis", "mhiv", "mantibiotik", "mmikro", "mcairan37", "mimun"], skor: [["qsofa", "qSOFA"], ["sofa", "SOFA"]],
		subs: [["infeksi", "Infeksi & tropis", rx(INFEKSI)], ["darah", "Darah", rx(/anemia|talasemia|hemoglobin|g6pd|hemofilia|\bitp\b|\bdic\b|trombosit|pembekuan|polisitemia|agranulosit|transfusi/)], ["imun", "Imun & reumatik", rx(/lupus|\bles\b|artritis|vaskulitis|anafilaksis|alergi|imunodefisiensi|skleroderma|miositis|polimialgia|spondilitis|henoch|eritema|reumatoid|\bjia\b/)], ["onko", "Onkologi", rx(/limfoma|leukemia|mieloma|timoma|keganasan|limfadenopati/)]],
		tools: [
			{ id: "demam", ic: "🌡️", t: "Pola demam", d: "Kurva kontinua, remiten, intermiten, anak tangga, pelana kuda, Pel-Ebstein & septik + tebak", kw: "pola demam kontinua remiten intermiten tifoid malaria tersiana kuartana dengue pelana kuda" },
			{ id: "dengue", ic: "🦟", t: "Fase dengue & tanda bahaya", d: "Geser hari sakit → fase febris, kritis, pemulihan; klasifikasi WHO & derajat DBD", kw: "dengue dbd fase kritis tanda bahaya derajat syok dss trombosit hematokrit" },
			{ id: "hitjenis", ic: "🔬", t: "Hitung jenis leukosit", d: "Persentase → nilai absolut (ANC, ALC), rasio N/L & pola infeksi", kw: "hitung jenis leukosit diff count anc neutropenia limfositosis eosinofilia nlr" },
		], kw: "hematologi darah imunologi infeksi tropis" },
	{ id: "bedah", name: "Bedah", tag: "Bedah umum, trauma, ortopedi & urologi", c: "#4f46e5", c2: "#818cf8",
		sys: ["muskulo"], inc: ["apendisitis", "abses-apendiks", "hernia-inguinal", "hernia-umbilikalis", "hernia-hiatus", "peritonitis", "perforasi-usus", "ileus-obstruksi", "ileus-paralitik", "malrotasi", "intususepsi", "kolesistitis", "kolelitiasis", "pankreatitis", "hemoroid", "fistula-ani", "abses-perianal", "divertikulitis", "kanker-kolorektal", "atresia-ani", "hirschsprung", "atresia-esofagus", "atresia-usus", "omfalokel-gastroskisis", "kolik-renal", "batu-saluran-kemih", "bph", "fimosis", "parafimosis", "torsio-testis", "hidrokel", "kriptorkismus", "hipospadia", "ruptur-ginjal", "ruptur-buli", "pneumotoraks", "empiema", "fraktur-kosta", "kontusio-paru", "trauma-vaskular", "varises", "fam", "kanker-payudara", "goiter", "nodul-tiroid", "kaki-diabetik", "kista-epidermal", "vulnus", "vulnus-penetratum", "luka-bakar-ringan", "luka-bakar-berat", "luka-bakar-kimia", "hematoma-epidural", "hematoma-subdural"],
		skill: ["muskulo"], skillX: [643, 656, 666, 667, 668, 669, 670, 671, 672, 673, 674, 675, 676, 677], pf: ["muskulo", "abdomen"], proc: ["jahit", "anestesi", "abses", "kuku", "bidai", "sirkumsisi", "wsd"], pages: ["mbedahlab", "mortho", "mluka", "mlukabakar", "manestesi", "mbedahwho", "muro", "mprosim", "mradio"],
		subs: [["digestif", "Digestif", (d) => d.sys === "gi"], ["urologi", "Urologi", (d) => d.sys === "ginjal"], ["orto", "Ortopedi", (d) => d.sys === "muskulo"], ["trauma", "Trauma & luka", rx(/vulnus|luka|bakar|trauma|hematoma|fraktur|kontusio|pneumotoraks|ruptur/)], ["lain", "Toraks, vaskular & onkologi", (d) => ["respirasi", "kardio", "reproduksi", "endokrin", "kulit"].includes(d.sys) && !/vulnus|luka|bakar|trauma|fraktur|kontusio|pneumotoraks/.test(d.id)]],
		tools: [
			{ id: "alvarado", ic: "🔪", t: "Skor Alvarado", d: "MANTRELS bergambar dengan titik McBurney → kemungkinan apendisitis", kw: "alvarado apendisitis mantrels mcburney" },
			{ id: "hernia", ic: "🫄", t: "Hernia: keadaan & jenis", d: "Reponibel → strangulata bergambar; finger, Ziemann & thumb test", kw: "hernia reponibel ireponibel inkarserata strangulata lateralis medialis femoralis ziemann finger thumb" },
			{ id: "jahit", ic: "🧵", t: "Benang & lepas jahitan", d: "Ketuk lokasi luka di tubuh → ukuran benang, teknik & hari lepas jahitan", kw: "jahit benang hecting lepas jahitan nilon luka ukuran" },
			{ id: "tetanus", ic: "💉", t: "Profilaksis tetanus", d: "Status imunisasi × jenis luka → Td/TT dan HTIG", kw: "tetanus profilaksis td tt htig luka imunisasi" },
		], kw: "bedah operasi trauma luka ortopedi" },
	{ id: "integumen", name: "Integumen", tag: "Kulit & kelamin", c: "#b45309", c2: "#f59e0b",
		sys: ["kulit"], skill: ["kulit"], pf: ["kulit"], proc: ["abses", "kuku"], pages: ["mkulit", "mdermo", "mracik", "mlukabakar", "mdermatom", "mbedahlab"],
		subs: [["infeksi", "Infeksi & infestasi", rx(/infeksi|tinea|kandid|skabies|pedikul|impetigo|ektima|folikul|furunkel|karbunkel|selulitis|erisipelas|herpes|varisela|campak|morbili|rubela|veruka|moluskum|kusta|lepra|larva|filaria|tb-kutis|eritrasma|paronikia|skarlatina|hfmd|gigitan/)], ["dermatitis", "Dermatitis & alergi", rx(/dermatitis|eksim|ekzem|liken|urtikaria|angioedema|psoriasis|seboroik|rosea|eritroderma|dishidro|prurigo|erupsi|stevens|vesikobulosa|pemfig/)], ["adneksa", "Kelenjar, rambut & kuku", rx(/akne|rosasea|miliaria|hiperhidrosis|hidradenitis|alopesia|telogen|kuku|xerosis|unguis/)], ["tumor", "Pigmen & tumor", rx(/vitiligo|melasma|albinisme|pigmen|nevus|melanoma|karsinoma|kanker|tumor|kista|keratosis|xantoma|limfangioma|angiosarkoma/)], ["luka", "Luka & trauma", rx(/luka|vulnus|bakar|trauma|frost|dingin|dekubitus/)]],
		tools: [
			{ id: "tinea", ic: "🍄", t: "Peta jamur kulit", d: "Ketuk bagian tubuh → nama tinea, gambaran, KOH/lampu Wood & terapi", kw: "tinea jamur kapitis korporis kruris pedis unguium pitiriasis versikolor panu kandidiasis" },
			{ id: "skabies", ic: "🐛", t: "Skabies", d: "Empat tanda kardinal, peta predileksi dewasa/bayi & tata laksana keluarga", kw: "skabies kudis tanda kardinal predileksi permetrin salep 2-4" },
			{ id: "kusta", ic: "🧬", t: "Kusta: PB atau MB", d: "Hitung lesi & saraf di peta tubuh → tipe PB/MB dan lama MDT", kw: "kusta lepra pb mb pausibasiler multibasiler mdt saraf bta" },
			{ id: "akne", ic: "🔴", t: "Derajat akne (Lehmann)", d: "Ketuk untuk menambah lesi di wajah → ringan/sedang/berat + tangga terapi", kw: "akne jerawat derajat lehmann komedo papul pustul nodul" },
		], kw: "kulit kelamin integumen dermatologi" },
];

export const bagianById = (id: string) => BAGIAN.find((b) => b.id === id);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export const dzKey = (d: Disease) => norm(`${d.id} ${d.name}`);

const cache = new Map<string, Disease[]>();
/** Penyakit milik bagian (sistem SKDI + daftar lintas sistem), tanpa duplikat. */
export function dzOf(b: Bagian): Disease[] {
	const hit = cache.get(b.id); if (hit) return hit;
	const inc = new Set(b.inc ?? []); const seen = new Set<string>();
	const out = DISEASES.filter((d) => { if (seen.has(d.id)) return false; const ok = b.sys.includes(d.sys) || inc.has(d.id); if (ok) seen.add(d.id); return ok; });
	cache.set(b.id, out); return out;
}
export const allTools = () => BAGIAN.flatMap((b) => b.tools.map((t) => ({ b, t })));
