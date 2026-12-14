/**
 * MedPro 5.9 — Pixel Clinic 4: BANK PEMERIKSAAN FISIK per regio × teknik (inspeksi/palpasi/perkusi/auskultasi/
 * tes khusus/ukur) dan pembuat temuan per kasus. Temuan abnormal diambil dari teks `pf` (+ tanda di `klinis`)
 * penyakit MedPro, dibersihkan dari kalimat instruksi/hedging; temuan normal sesuai usia & jenis kelamin;
 * konsisten dengan tanda vital. Kunci: 2 = temuan abnormal yang harus dicari, 1 = negatif pertinen (normal
 * tetapi membedakan dari diagnosis banding), 0 = tidak menentukan. Auskultasi membawa jenis suara.
 */
import type { Disease } from "../../med-dis";
import { clausesOf } from "./hx-gen";

export type PfTech = "lihat" | "raba" | "ketuk" | "dengar" | "tes" | "ukur";
export type PfReg = "umum" | "kepala" | "mata" | "telinga" | "hidung" | "mulut" | "leher" | "dada" | "punggung" | "jantung" | "payudara" | "perut" | "genital" | "lengan" | "tungkai" | "kulit" | "saraf" | "jiwa" | "obstetri" | "anak";
export interface PfItem { id: string; reg: PfReg; tech: PfTech; name: string; tool: string; min: number; only?: "P" | "L" | "child" | "infant" | "adult" | "preg" | "Padult"; consent?: boolean; snd?: "paru" | "jantung" | "usus" | "djj"; re: RegExp }
export interface PfPt { age: number; sex: "L" | "P"; child: boolean; infant: boolean; preg: boolean; elder: boolean; ga?: number }
export type EX = Record<string, [string, number, string?]>;

export const PF_REGS: { id: PfReg; name: string; ic: string }[] = [
	{ id: "umum", name: "Keadaan umum", ic: "🧍" }, { id: "kepala", name: "Kepala & wajah", ic: "🙂" }, { id: "mata", name: "Mata", ic: "👁️" },
	{ id: "telinga", name: "Telinga", ic: "👂" }, { id: "hidung", name: "Hidung", ic: "👃" }, { id: "mulut", name: "Mulut & tenggorok", ic: "👄" },
	{ id: "leher", name: "Leher", ic: "🧣" }, { id: "dada", name: "Dada — paru", ic: "🫁" }, { id: "jantung", name: "Jantung", ic: "❤️" },
	{ id: "payudara", name: "Payudara", ic: "🎗️" }, { id: "perut", name: "Abdomen", ic: "🫃" }, { id: "punggung", name: "Punggung & pinggang", ic: "🧍‍♂️" },
	{ id: "genital", name: "Genital & anorektal", ic: "🩲" }, { id: "lengan", name: "Lengan & tangan", ic: "💪" }, { id: "tungkai", name: "Tungkai & kaki", ic: "🦵" },
	{ id: "kulit", name: "Kulit, rambut, kuku", ic: "🩹" }, { id: "saraf", name: "Neurologis", ic: "🧠" }, { id: "jiwa", name: "Status mental", ic: "💭" },
	{ id: "obstetri", name: "Obstetri", ic: "🤰" }, { id: "anak", name: "Tumbuh kembang anak", ic: "👶" },
];
export const TECH_NAME: Record<PfTech, string> = { lihat: "Inspeksi", raba: "Palpasi", ketuk: "Perkusi", dengar: "Auskultasi", tes: "Tes khusus", ukur: "Pengukuran" };

const I = (id: string, reg: PfReg, tech: PfTech, name: string, tool: string, min: number, re: RegExp, x: Partial<PfItem> = {}): PfItem => ({ id, reg, tech, name, tool, min, re, ...x });
export const PF_BANK: PfItem[] = [
	I("umum_ku", "umum", "lihat", "Keadaan umum & kesadaran", "👁️", 1, /keadaan umum|tampak sakit|toksik|letargi|gelisah|kaheksia|distres|apatis|tampak (?:lemah|pucat|sesak|kesakitan|cemas)|sakit berat/i),
	I("umum_gizi", "umum", "ukur", "Berat, tinggi badan & IMT", "⚖️", 2, /obesitas|gizi (?:kurang|buruk|lebih)|kurus|kaheksia|IMT|indeks massa|lingkar (?:pinggang|perut)|obesitas sentral/i),
	I("umum_hidrasi", "umum", "lihat", "Tanda dehidrasi (mata, mukosa, turgor)", "💧", 1, /dehidrasi|mata cekung|turgor|mukosa (?:kering|mulut kering)|bibir kering|air mata (?:tidak ada|berkurang)|haus/i),
	I("kepala_wajah", "kepala", "lihat", "Inspeksi kepala & wajah", "👁️", 1, /wajah|moon face|facies|edema (?:periorbita|palpebra|kelopak)|mencong|jejas (?:kepala|wajah)|hematom (?:kepala|periorbita)|raccoon|Battle|kranium|deformitas kepala|butterfly|malar/i),
	I("kepala_sinus", "kepala", "raba", "Nyeri tekan & ketok sinus", "✋", 1, /sinus (?:maksila|frontal|paranasal)|nyeri tekan (?:pipi|sinus)|nyeri ketok sinus/i),
	I("kepala_otot", "kepala", "raba", "Otot perikranial & tengkuk", "✋", 1, /perikranial|trapezius|otot (?:leher|tengkuk|kepala|temporalis)|tengkuk (?:kaku|tegang)|spasme otot (?:leher|tengkuk)/i),
	I("mata_konj", "mata", "lihat", "Konjungtiva & sklera", "👁️", 1, /konjungtiva|sklera|ikterik|anemis|injeksi (?:konjungtiva|silier)|kemosis|perdarahan subkonjungtiva/i),
	I("mata_pupil", "mata", "tes", "Pupil & refleks cahaya", "🔦", 1, /pupil|anisokor|miosis|midriasis|pinpoint|refleks cahaya(?! MT| membran)/i),
	I("mata_visus", "mata", "ukur", "Visus (Snellen)", "🔤", 2, /visus|tajam penglihatan|6\/\d+|hitung jari|lambaian tangan|pinhole/i),
	I("mata_segmen", "mata", "lihat", "Segmen anterior (kornea, bilik, lensa)", "🔦", 1, /kornea|bilik mata|lensa (?:keruh|keruh)|katarak|hipopion|hifema|infiltrat|ulkus kornea|fluoresein|kekeruhan lensa|shadow test/i),
	I("mata_fundus", "mata", "lihat", "Funduskopi", "🔍", 2, /funduskop|papil (?:edema|atrofi|pucat|batas)|papiledema|atrofi papil|retinopati|edema papil|perdarahan retina|cotton wool|C\/D|refleks fundus|cupping|eksudat (?:keras|retina)/i),
	I("mata_gerak", "mata", "tes", "Gerak bola mata & lapang pandang", "👆", 1, /gerak bola mata|nistagmus|diplopia|lapang pandang|hemianopia|strabismus|oftalmoplegia|ptosis/i),
	I("telinga_luar", "telinga", "raba", "Daun telinga & tragus", "✋", 1, /tragus|\baurikula\b|nyeri tarik (?:aurikula|daun telinga)|daun telinga|edema liang|mastoid/i),
	I("telinga_otoskop", "telinga", "lihat", "Otoskopi (liang & membran timpani)", "🔍", 2, /membran timpani|otoskop|serumen|perforasi|bulging|refleks cahaya (?:MT|membran)|kolesteatoma|liang telinga|otore|sekret (?:telinga|purulen di liang)/i),
	I("telinga_garpu", "telinga", "tes", "Tes garputala (Rinne & Weber)", "🎚️", 2, /Rinne|Weber|Schwabach|garputala|tuli (?:konduktif|sensorineural|saraf)/i),
	I("hidung_rino", "hidung", "lihat", "Rinoskopi anterior", "🔦", 1, /rinoskop|konka|mukosa hidung|sekret (?:hidung|mukopurulen|seromukus|kental)|septum|polip|livide|pucat kebiruan|krusta|sumber perdarahan|Little/i),
	I("mulut_rongga", "mulut", "lihat", "Bibir, lidah, gigi & gusi", "🔦", 1, /bibir|lidah|gigi|gusi|karies|stomatitis|sariawan|ulkus (?:mulut|aftosa)|Koplik|kandidiasis oral|bercak putih|sianosis sentral|lidah kotor|abses gigi|perkusi gigi/i),
	I("mulut_faring", "mulut", "lihat", "Faring & tonsil", "🔦", 1, /faring|tonsil|uvula|detritus|eksudat|pseudomembran|peritonsil|trismus|kripta/i),
	I("leher_kgb", "leher", "raba", "Kelenjar getah bening leher", "✋", 1, /KGB|kelenjar getah bening|limfadenopati|skrofuloderma|kelenjar (?:membesar|teraba)/i),
	I("leher_tiroid", "leher", "raba", "Kelenjar tiroid", "✋", 1, /tiroid|struma|goiter|bruit tiroid/i),
	I("leher_jvp", "leher", "lihat", "Tekanan vena jugularis (JVP)", "📏", 1, /JVP|vena jugularis|distensi vena leher|vena leher/i),
	I("leher_trakea", "leher", "raba", "Posisi trakea", "✋", 1, /trakea (?:deviasi|terdorong|bergeser|tertarik)|deviasi trakea/i),
	I("dada_lihat", "dada", "lihat", "Inspeksi dada & gerak napas", "👁️", 1, /retraksi|gerak (?:napas|dinding dada) (?:asimetris|tertinggal)|barrel|tong|napas cuping|takipnea|asimetris|jejas dada|flail|pektus|pernapasan (?:cepat|dangkal|Kussmaul)|Kussmaul|tarikan dinding dada/i),
	I("dada_raba", "dada", "raba", "Fremitus taktil & ekspansi", "✋", 1, /fremitus|ekspansi dada|krepitasi subkutan|emfisema subkutis/i),
	I("dada_ketuk", "dada", "ketuk", "Perkusi paru", "👆", 1, /sonor|redup|pekak|hipersonor|perkusi (?:dada|paru)/i),
	I("dada_dengar", "dada", "dengar", "Auskultasi paru", "🩺", 2, /vesikuler|ronki|krepitasi(?! subkutan)|crackles|rales|wheez|mengi|suara napas (?:bronkial|amforik|menurun|melemah|menghilang|hilang|tambahan)|friction rub pleura|stridor|egofoni|ekspirasi memanjang/i, { snd: "paru" }),
	I("jantung_iktus", "jantung", "raba", "Iktus kordis", "✋", 1, /iktus|apeks (?:bergeser|kordis)|thrill|heave|kardiomegali/i),
	I("jantung_batas", "jantung", "ketuk", "Batas jantung", "👆", 1, /batas jantung|pembesaran jantung|kardiomegali/i),
	I("jantung_dengar", "jantung", "dengar", "Auskultasi jantung", "🩺", 2, /murmur|bising (?:jantung|sistolik|diastolik|pansistolik|ejeksi)|gallop|\bS3\b|\bS4\b|irama (?:tidak teratur|ireguler)|ireguler|pericardial|friction rub(?! pleura)|bunyi jantung (?:menjauh|redup|lemah)|takikardi|bradikardi|split/i, { snd: "jantung" }),
	I("payudara_periksa", "payudara", "raba", "Pemeriksaan payudara (SADANIS)", "✋", 2, /payudara|mammae|puting|peau d'orange|benjolan payudara|abses payudara|mastitis|nipple/i, { only: "Padult", consent: true }),
	I("perut_lihat", "perut", "lihat", "Inspeksi abdomen", "👁️", 1, /distensi|cembung|asites|venektasi|caput medusa|sikatriks|darm (?:contour|steifung)|jejas (?:perut|abdomen)|umbilikus menonjol|hernia umbilikal|perut membuncit|Cullen|Grey Turner/i),
	I("perut_dengar", "perut", "dengar", "Bising usus", "🩺", 1, /bising usus|peristaltik|metallic|bunyi usus|borborigmi/i, { snd: "usus" }),
	I("perut_ketuk", "perut", "ketuk", "Perkusi abdomen", "👆", 1, /shifting dullness|(?<!membran )\btimpani\b|pekak (?:sisi|beralih)|undulasi|asites|pekak hati (?:hilang|menghilang)/i),
	I("perut_raba", "perut", "raba", "Palpasi 9 regio (nyeri tekan, defans, massa)", "✋", 2, /nyeri tekan (?:di )?(?:epigastri\w*|suprapubik|abdomen|perut|kanan (?:bawah|atas)|kiri (?:bawah|atas)|regio\w*|difus|seluruh|hipokondri\w*|periumbilikal|iliaka|hipogastri\w*)|defans|rigid|seperti papan|massa (?:abdomen|perut|intraabdomen|teraba di perut)|supel|perut (?:tegang|keras)/i),
	I("perut_hepar", "perut", "raba", "Hepar", "✋", 1, /hepar|hati (?:teraba|membesar)|hepatomegali|tepi hati|liver span/i),
	I("perut_lien", "perut", "raba", "Lien (limpa)", "✋", 1, /lien|limpa|splenomegali|Schuffner/i),
	I("perut_mcb", "perut", "tes", "Titik McBurney & nyeri lepas", "👆", 1, /McBurney|nyeri lepas|Blumberg|rebound/i),
	I("perut_rovsing", "perut", "tes", "Rovsing, psoas & obturator sign", "🦵", 1, /Rovsing|psoas|obturator/i),
	I("perut_murphy", "perut", "tes", "Murphy sign", "✋", 1, /Murphy/i),
	I("perut_hernia", "perut", "raba", "Lipat paha & cincin hernia", "✋", 1, /hernia|benjolan (?:lipat paha|inguinal|di skrotum)|cincin inguinal|reponibel|ireponibel|inkarserata|strangulata/i),
	I("punggung_lihat", "punggung", "raba", "Tulang belakang & otot punggung", "✋", 1, /gibus|kifosis|skoliosis|nyeri tekan (?:vertebra|tulang belakang|paravertebral|prosesus spinosus)|spasme (?:otot )?(?:paravertebra|punggung)|tulang belakang|lordosis/i),
	I("punggung_cva", "punggung", "ketuk", "Nyeri ketok kostovertebra (CVA)", "👊", 1, /CVA|kostovertebra|ketok ginjal|nyeri ketok (?:pinggang|sudut)/i),
	I("genital_luar", "genital", "lihat", "Inspeksi genitalia eksterna", "👁️", 2, /genital|vulva|penis|skrotum|testis|uretra|duh tubuh|ulkus (?:durum|mole|genital)|kondiloma|vesikel (?:genital|berkelompok)|labia|introitus|preputium|glans|Bartholin|fimosis|parafimosis|hidrokel|varikokel|transiluminasi/i, { consent: true, only: "adult" }),
	I("genital_spekulo", "genital", "lihat", "Inspekulo", "🔦", 2, /inspekulo|portio|serviks|ostium|fluor|flux|erosi portio|strawberry/i, { consent: true, only: "Padult" }),
	I("genital_bimanual", "genital", "raba", "Pemeriksaan bimanual", "✋", 2, /bimanual|nyeri goyang|adneksa|parametrium|uterus (?:membesar|teraba|kenyal)|kavum Douglas|cavum douglas|massa adneksa/i, { consent: true, only: "Padult" }),
	I("genital_rt", "genital", "raba", "Colok dubur (rectal toucher)", "🧤", 2, /colok dubur|rektal|rectal toucher|\bRT\b|sfingter|prostat|hemoroid|fisura|perianal|ampula|fistula/i, { consent: true }),
	I("lengan_akral", "lengan", "raba", "Akral, CRT & nadi radialis", "✋", 1, /akral|CRT|capillary refill|nadi (?:radialis|perifer|lemah|halus|tidak teraba|cepat)|pulsasi|sianosis perifer|mottled|jari tabuh|clubbing/i),
	I("lengan_sendi", "lengan", "raba", "Sendi & otot lengan/tangan", "✋", 1, /(?:sendi|bengkak|deformitas|nyeri tekan|krepitasi|efusi) (?:jari|tangan|pergelangan tangan|siku|bahu|MCP|PIP|DIP)|ulnar deviasi|swan neck|boutonniere|Heberden|Bouchard|tenosinovitis|bahu|siku|pergelangan tangan/i),
	I("lengan_phalen", "lengan", "tes", "Phalen, Tinel & Finkelstein", "✋", 1, /Phalen|Tinel|Finkelstein|Durkan/i),
	I("lengan_tulang", "lengan", "raba", "Tulang lengan & bahu (cedera)", "✋", 1, /(?:deformitas|krepitasi|nyeri tekan|bengkak|angulasi) (?:di )?(?:lengan|antebrachi|humerus|radius|ulna|klavikula|bahu)|fraktur (?:radius|ulna|humerus|klavikula|antebrachii|Colles|Smith)|Colles|dinner fork|(?:deformitas|bengkak|bengkok|nyeri tekan)[^.;]{0,30}pergelangan tangan/i),
	I("tungkai_edema", "tungkai", "raba", "Edema & nadi perifer tungkai", "✋", 1, /edema (?:tungkai|kaki|pretibial|perifer|ekstremitas|pergelangan|anasarka|pitting|kedua tungkai)|pitting|bengkak (?:tungkai|kaki|ekstremitas bawah)|nadi (?:dorsalis pedis|tibialis|poplitea|femoral)|Homan|betis (?:bengkak|nyeri tekan)|anasarka|^edema\b/i),
	I("tungkai_sendi", "tungkai", "raba", "Sendi lutut, pergelangan & jari kaki", "✋", 1, /(?:sendi|bengkak|deformitas|nyeri tekan|krepitasi|efusi) (?:lutut|panggul|pergelangan kaki|jari kaki|MTP|metatarsal)|tofus|podagra|\bMTP\b|metatarsofalang|jempol kaki|ibu jari kaki|lutut|pergelangan kaki|krepitasi|kontraktur/i),
	I("tungkai_tulang", "tungkai", "raba", "Tulang & jaringan lunak (cedera)", "✋", 1, /fraktur|deformitas|krepitasi tulang|nyeri sumbu|angulasi|pemendekan|false movement|dislokasi|memar|hematom|rotasi eksterna|tidak dapat menumpu/i),
	I("tungkai_slr", "tungkai", "tes", "Lasègue / straight leg raise", "🦵", 1, /Las[eè]gue|SLR|straight leg|Bragard|Patrick|FABER|kontra-Patrick/i),
	I("tungkai_lutut", "tungkai", "tes", "Tes stabilitas lutut (Lachman, McMurray)", "🦵", 2, /Lachman|anterior drawer|posterior drawer|McMurray|ballottement patela|stres valgus|stres varus|Apley/i),
	I("kulit_efl", "kulit", "lihat", "Efloresensi (ruam & lesi kulit)", "🔍", 1, /efloresensi|makula|papul|plak|vesikel|bula|pustul|nodul|urtika|eritema|skuama|krusta|erosi|ekskoriasi|likenifikasi|petekie|purpura|ekimosis|ruam|lesi|hipopigmentasi|hiperpigmentasi|kanalikuli|terowongan|target lesion|Nikolsky|Auspitz|Koebner|white islands/i),
	I("kulit_turgor", "kulit", "raba", "Turgor, suhu & kelembapan kulit", "✋", 1, /turgor|kulit (?:kering|teraba hangat|dingin|lembap)|xerosis/i),
	I("kulit_rumple", "kulit", "tes", "Uji tourniquet (Rumple-Leede)", "🩹", 3, /tourniquet|Rumple/i),
	I("kulit_sensi", "kulit", "tes", "Sensibilitas lesi & penebalan saraf", "🪶", 2, /anestesi (?:pada )?(?:lesi|bercak)|hipestesi (?:pada )?(?:lesi|bercak)|mati rasa (?:pada )?(?:lesi|bercak)|sensibilitas (?:lesi|bercak|menurun)|penebalan saraf|saraf tepi (?:menebal|membesar)|N\. (?:aurikularis|ulnaris|peroneus) (?:menebal|membesar)/i),
	I("kulit_kuku", "kulit", "lihat", "Rambut & kuku", "💅", 1, /kuku|rambut|alopesia|koilonikia|clubbing|jari tabuh|onikolisis|paronikia|onikomikosis/i),
	I("kulit_luka", "kulit", "lihat", "Luka (lokasi, ukuran, dasar, tepi)", "📏", 2, /luka|vulnus|ulkus|laserasi|ekskoriasi|abrasi|gangren|nekrosis|jaringan granulasi|luka bakar|derajat (?:I|II|III)|pus|nanah|fluktuasi|abses/i),
	I("saraf_gcs", "saraf", "tes", "GCS & orientasi", "🧠", 1, /GCS|kesadaran|somnolen|sopor|koma|apatis|delirium|disorientasi/i),
	I("saraf_meningeal", "saraf", "tes", "Rangsang meningeal", "🧠", 1, /kaku kuduk|Kernig|Brudzinski|meningeal|meningismus/i),
	I("saraf_kranial", "saraf", "tes", "Saraf kranial", "🧠", 2, /saraf kranial|nervus|N\. ?(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\b|paresis (?:nervus|N\.)|mencong|Bell|kelumpuhan (?:wajah|fasialis)|lagoftalmus|lipatan dahi|sudut mulut/i),
	I("saraf_motorik", "saraf", "tes", "Kekuatan & tonus otot", "💪", 1, /motorik|kekuatan|paresis|plegia|hemiparesis|tonus|spastik|flaksid|rigiditas|cogwheel|atrofi|kelemahan (?:otot|tungkai|lengan|anggota)|bradikinesia/i),
	I("saraf_refleks", "saraf", "tes", "Refleks fisiologis & patologis", "🔨", 1, /refleks (?:fisiologis|patologis|patela|Achilles|biseps|triseps|tendon|meningkat|menurun)|Babinski|hiperrefleks|hiporefleks|arefleks|klonus|Hoffman|Chaddock/i),
	I("saraf_sensorik", "saraf", "tes", "Sensorik", "🪶", 1, /sensorik|sensibilitas|hipestesi|anestesi|parestesi|dermatom|glove|stocking|kesemutan|monofilamen/i),
	I("saraf_koord", "saraf", "tes", "Koordinasi & keseimbangan", "🚶", 1, /Romberg|koordinasi|ataksia|dismetria|tandem|jari-hidung|keseimbangan|disdiadokokinesia|gait|cara berjalan/i),
	I("saraf_vertigo", "saraf", "tes", "Dix-Hallpike & head impulse", "🔄", 2, /Dix-?Hallpike|nistagmus|head impulse|HINTS|Epley|roll test/i),
	I("jiwa_tampilan", "jiwa", "lihat", "Penampilan & perilaku", "👁️", 1, /penampilan|perilaku|psikomotor|agitasi|kontak mata|katatonik|gaduh/i),
	I("jiwa_mood", "jiwa", "tes", "Mood & afek", "💬", 1, /mood|afek|eutimik|disforik|depresif|euforia|tumpul|datar|labil/i),
	I("jiwa_pikir", "jiwa", "tes", "Proses & isi pikir, persepsi", "💬", 2, /waham|halusinasi|ilusi|inkoheren|asosiasi longgar|flight of ideas|proses pikir|isi pikir|arus pikir|preokupasi|obsesi|kompulsi/i),
	I("jiwa_tilikan", "jiwa", "tes", "Orientasi, tilikan & risiko", "💬", 1, /tilikan|orientasi|disorientasi|insight|ide bunuh diri|risiko bunuh diri|niat bunuh diri/i),
	I("obs_leopold", "obstetri", "raba", "Leopold I–IV", "🤲", 2, /Leopold|letak (?:lintang|sungsang|memanjang)|presentasi|bokong|punggung (?:kanan|kiri)/i, { only: "preg" }),
	I("obs_tfu", "obstetri", "ukur", "Tinggi fundus uteri", "📏", 1, /TFU|tinggi fundus|fundus uteri/i, { only: "preg" }),
	I("obs_djj", "obstetri", "dengar", "Denyut jantung janin", "📻", 1, /DJJ|denyut jantung janin|gawat janin|bradikardi janin/i, { only: "preg", snd: "djj" }),
	I("obs_his", "obstetri", "raba", "His (kontraksi)", "⏱️", 2, /\bhis\b|kontraksi (?:uterus|rahim)|kontraksi/i, { only: "preg" }),
	I("obs_vt", "obstetri", "raba", "Pemeriksaan dalam (VT)", "🧤", 3, /pembukaan|\bVT\b|pemeriksaan dalam|ketuban (?:pecah|utuh|menonjol)|penurunan kepala|Hodge|effacement|pendataran/i, { only: "preg", consent: true }),
	I("anak_antropo", "anak", "ukur", "Antropometri & kurva pertumbuhan", "📏", 2, /BB\/U|TB\/U|BB\/TB|z-?score|gizi buruk|gizi kurang|wasting|stunting|LILA|lingkar lengan|marasmus|kwashiorkor|baggy pants|old man face|iga gambang/i, { only: "child" }),
	I("anak_uub", "anak", "raba", "Ubun-ubun besar", "✋", 1, /ubun-ubun|UUB|fontanel/i, { only: "infant" }),
	I("anak_kpsp", "anak", "tes", "Skrining perkembangan (KPSP)", "🧩", 3, /perkembangan|KPSP|keterlambatan (?:bicara|motorik)|milestone|developmental|autis|ADHD/i, { only: "child" }),
];
export const PF_BY_ID: Record<string, PfItem> = Object.fromEntries(PF_BANK.map((x) => [x.id, x]));

/* ------------------------------------------------------------------ temuan normal */
const NORM: Record<string, (p: PfPt, x: { bb: number; tb: number }) => string> = {
	umum_ku: (p) => (p.child ? "Anak aktif, kompos mentis, tidak tampak sesak, kontak mata baik." : "Tampak sakit ringan, kompos mentis, kooperatif."),
	umum_gizi: (p, x) => (p.child ? `BB ${x.bb} kg, TB ${x.tb} cm — gizi baik (BB/TB −1 SD).` : `BB ${x.bb} kg, TB ${x.tb} cm, IMT ${(x.bb / (x.tb / 100) ** 2).toFixed(1).replace(".", ",")} kg/m².`),
	umum_hidrasi: () => "Mata tidak cekung, mukosa bibir lembap, turgor kulit kembali cepat.",
	kepala_wajah: () => "Normosefal, wajah simetris, tidak ada edema atau jejas.", kepala_sinus: () => "Nyeri tekan dan nyeri ketok sinus (−).", kepala_otot: () => "Nyeri tekan otot perikranial & tengkuk (−), tidak ada spasme.",
	mata_konj: () => "Konjungtiva tidak anemis, sklera tidak ikterik.", mata_pupil: () => "Pupil bulat isokor 3 mm/3 mm, refleks cahaya langsung & tidak langsung +/+.",
	mata_visus: (p) => (p.age < 4 ? "Anak dapat mengikuti benda ke segala arah (fiksasi baik)." : p.elder ? "VOD 6/9, VOS 6/9, membaik dengan pinhole." : "VOD 6/6, VOS 6/6."),
	mata_segmen: (p) => (p.elder ? "Kornea jernih, bilik mata depan dalam, lensa sedikit keruh (sesuai usia)." : "Kornea jernih, bilik mata depan dalam, lensa jernih."),
	mata_fundus: () => "Refleks fundus (+), papil batas tegas, C/D 0,3, a/v 2/3, retina baik.", mata_gerak: () => "Gerak bola mata baik ke segala arah, tidak ada diplopia; lapang pandang konfrontasi normal.",
	telinga_luar: () => "Aurikula normal, nyeri tarik daun telinga & nyeri tekan tragus (−).", telinga_otoskop: () => "Liang telinga lapang, serumen minimal, membran timpani intak, refleks cahaya (+).",
	telinga_garpu: () => "Rinne +/+, Weber tidak ada lateralisasi.", hidung_rino: () => "Mukosa merah muda, konka eutrofi, sekret (−), septum di tengah.",
	mulut_rongga: () => "Bibir lembap, lidah bersih, gigi geligi baik, gusi tidak berdarah.", mulut_faring: () => "Faring tidak hiperemis, tonsil T1/T1 tenang, uvula di tengah.",
	leher_kgb: () => "Tidak teraba pembesaran KGB leher.", leher_tiroid: () => "Tiroid tidak membesar, nodul (−), ikut bergerak saat menelan.", leher_jvp: () => "JVP 5−2 cmH₂O.", leher_trakea: () => "Trakea di tengah.",
	dada_lihat: () => "Bentuk dada normal, gerak napas simetris, retraksi (−).", dada_raba: () => "Ekspansi simetris, fremitus taktil kanan = kiri.", dada_ketuk: () => "Sonor di kedua lapang paru.",
	dada_dengar: () => "Suara napas vesikuler +/+, ronki −/−, wheezing −/−.", jantung_iktus: () => "Iktus kordis tidak tampak, teraba di SIC V linea midklavikula kiri.",
	jantung_batas: () => "Batas jantung dalam batas normal.", jantung_dengar: () => "Bunyi jantung S1-S2 reguler, murmur (−), gallop (−).",
	payudara_periksa: () => "Simetris, tidak ada benjolan, retraksi puting, atau cairan.", perut_lihat: () => "Datar, simetris, distensi (−), sikatriks (−), venektasi (−).",
	perut_dengar: () => "Bising usus normal, ±8×/menit.", perut_ketuk: () => "Timpani, shifting dullness (−).", perut_raba: () => "Supel, nyeri tekan (−) di sembilan regio, massa (−).",
	perut_hepar: () => "Hepar tidak teraba.", perut_lien: () => "Lien tidak teraba (Schuffner 0).", perut_mcb: () => "Nyeri tekan McBurney (−), nyeri lepas (−).",
	perut_rovsing: () => "Rovsing (−), psoas sign (−), obturator sign (−).", perut_murphy: () => "Murphy sign (−).", perut_hernia: () => "Tidak ada benjolan di lipat paha, juga saat batuk/mengejan.",
	punggung_lihat: () => "Tulang belakang lurus, nyeri tekan (−), spasme otot paravertebra (−).", punggung_cva: () => "Nyeri ketok CVA −/−.",
	genital_luar: (p) => (p.sex === "P" ? "Vulva dan introitus tenang, lesi (−), duh tubuh (−)." : "Penis dan skrotum dalam batas normal, lesi (−), duh uretra (−), testis teraba 2 buah tidak nyeri."),
	genital_spekulo: () => "Portio licin, ostium tertutup, fluor (−), perdarahan (−).", genital_bimanual: () => "Uterus antefleksi ukuran normal, adneksa & parametrium lemas, nyeri goyang serviks (−).",
	genital_rt: () => "Tonus sfingter ani baik, mukosa rektum licin, ampula berisi feses, nyeri (−); sarung tangan: darah (−), lendir (−).",
	lengan_akral: () => "Akral hangat, CRT < 2 detik, nadi radialis kuat angkat.", lengan_sendi: () => "Sendi lengan & tangan tidak bengkak, nyeri tekan (−), gerak bebas.",
	lengan_phalen: () => "Phalen (−), Tinel (−), Finkelstein (−).", tungkai_edema: () => "Edema tungkai (−), nadi dorsalis pedis kuat, betis lemas.",
	tungkai_sendi: () => "Sendi lutut & pergelangan kaki tidak bengkak, nyeri tekan (−), krepitasi (−).", tungkai_tulang: () => "Tidak ada deformitas, nyeri tekan tulang, atau krepitasi.",
	tungkai_slr: () => "Lasègue (−) kedua sisi, Patrick (−).", tungkai_lutut: () => "Lachman (−), drawer (−), McMurray (−).",
	kulit_efl: () => "Tidak ada ruam atau lesi kulit.", kulit_turgor: () => "Turgor kembali cepat, kulit lembap, suhu raba normal.", kulit_rumple: () => "Uji tourniquet negatif (< 10 petekie/inci²).",
	kulit_sensi: () => "Sensibilitas raba, nyeri, dan suhu normal; penebalan saraf tepi (−).", kulit_kuku: () => "Rambut dan kuku dalam batas normal.", kulit_luka: () => "Tidak ada luka.",
	saraf_gcs: () => "GCS E4V5M6 = 15, orientasi waktu-tempat-orang baik.", saraf_meningeal: () => "Kaku kuduk (−), Kernig (−), Brudzinski I/II (−).",
	saraf_kranial: () => "Nervus kranialis I–XII dalam batas normal.", saraf_motorik: () => "Kekuatan 5/5 di keempat ekstremitas, tonus normal.",
	saraf_refleks: () => "Refleks fisiologis +2 simetris, Babinski (−).", saraf_sensorik: () => "Sensibilitas raba & nyeri normal, simetris.",
	saraf_koord: () => "Romberg (−), tes jari-hidung baik, tandem gait baik.", saraf_vertigo: () => "Dix-Hallpike (−), nistagmus spontan (−).",
	jiwa_tampilan: () => "Penampilan rapi sesuai usia, kooperatif, psikomotor normoaktif.", jiwa_mood: () => "Mood eutimik, afek luas dan serasi.",
	jiwa_pikir: () => "Arus pikir koheren, isi pikir wajar, waham (−), halusinasi (−).", jiwa_tilikan: () => "Orientasi baik, tilikan derajat 6, risiko bunuh diri rendah.",
	obs_leopold: () => "TFU sesuai usia kehamilan, letak memanjang, punggung kiri, presentasi kepala belum masuk PAP.", obs_tfu: () => "TFU 28 cm (sesuai ±28 minggu).",
	obs_djj: () => "DJJ 140×/menit, teratur.", obs_his: () => "His (−).", obs_vt: () => "Portio tebal lunak, pembukaan (−), ketuban utuh.",
	anak_antropo: () => "BB/U, TB/U, dan BB/TB di antara −2 dan +2 SD (gizi baik).", anak_uub: () => "Ubun-ubun besar datar, belum menutup.", anak_kpsp: () => "KPSP sesuai umur (jawaban Ya 9–10).",
};

/** Teks normal suatu item untuk pasien ini. */
export function normFor(id: string, p: PfPt, body = { bb: 60, tb: 160 }): string { return NORM[id] ? NORM[id](p, body) : "Dalam batas normal."; }

/* ------------------------------------------------------------------ pembersih kalimat temuan */
const INSTR = /^(?:periksa|nilai|ukur|cari|lakukan|singkirkan|hitung|evaluasi|tentukan|perhatikan|amati|catat|pantau|bedakan|cek|identifikasi|lihat|raba|pastikan|kaji|dokumentasikan)\b/i;
const HEDGE = /^(?:sering (?:normal|tidak ada)[^;,]*[;,]\s*)?(?:dapat|bisa|sering|umumnya|biasanya|kadang(?:-kadang)?|mungkin|khas(?:nya)?|terdapat|ditemukan|didapatkan|pada pemeriksaan(?: fisik)?|PF:?)\s+(?:(?:juga )?ditemukan\s+|didapatkan\s+|terlihat\s+|tampak\s+)?/i;
function cleanFinding(s: string): string | null {
	let t = s.trim().replace(/^[-–•]\s*/, "");
	const lab = t.match(/^([A-Za-zÀ-ÿ ./-]{2,28}):\s*(.+)$/); if (lab && !/^(?:inspeksi|palpasi|perkusi|auskultasi)$/i.test(lab[1].trim())) t = lab[2];
	t = t.replace(/^(?:inspeksi|palpasi|perkusi|auskultasi)\s*:\s*/i, "");
	if (/^pemeriksaan\b[^:]*$/i.test(t) || /komplikasi|\?|sistematis/i.test(t) || /^(?:inspeksi|palpasi|perkusi|auskultasi)\s*(?:&|dan)\s/i.test(t)) return null;
	if (/^(?:look|feel|move|primary survey|secondary survey|tanda vital|status (?:lokalis|generalis|mental))\b/i.test(t) && !/:\s*\S/.test(t)) return null;
	if (INSTR.test(t)) { const after = t.split(/[:—–]/).slice(1).join(":").trim(); if (!after) return null; t = after; }
	for (let i = 0; i < 2; i++) t = t.replace(HEDGE, "");
	t = t.replace(/\s*\(terutama ([^)]*)\)/gi, " terutama di $1").replace(/\s*\((?:pada|bila|jika|sering|tidak selalu|kadang)[^)]*\)/gi, "").replace(/\s+/g, " ").trim();
	t = t.replace(/\b(positif|\(\+\))\s+(?:bila|jika|apabila)\s+(.+)$/i, (_m, a: string, b: string) => `${a} (${b.replace(/\([^)]*\)/g, "").trim()})`);
	t = t.replace(/\s+(?:bila|jika|apabila|pada kasus|terutama pada)\s+.+$/i, "");
	if (t.length < 4 || /^(?:sering normal|normal|tidak khas|bervariasi)$/i.test(t)) return null;
	if (/^tanda\s/i.test(t) && !/\(\+\)|positif|redup|pekak|ronki|nyeri|teraba/i.test(t)) return null;
	if (!FINDING.test(t) && !TEST_WORD.test(t)) return null;
	return t.charAt(0).toUpperCase() + t.slice(1);
}
/** Klausa temuan kasus kurasi yang sebenarnya normal / disangkal (mis. "Konjungtiva tidak anemis", "defans (−)"). */
const NORMW = /\b(?:supel|simetris|reguler|isokor|jernih|bersih|intak|baik|vesikuler|tenang|6\/6|normal)\b/i;
function stripNormal(x: string): string {
	return x
		.replace(/\bvesikuler\s*\+\/\+/gi, "")
		.replace(/mukosa (?:bibir |mulut )?(?:lembap|basah)|turgor (?:kulit )?(?:kembali )?(?:cepat|baik|normal)/gi, "")
		.replace(/[a-zà-ÿ0-9-]+(?:\s+[a-zà-ÿ0-9-]+){0,2}\s+(?:dalam batas normal|normal|baik|simetris|reguler|jernih|intak|tenang)\b/gi, "")
		.replace(/refleks (?:cahaya|kornea|fisiologis)[^,;]*?(?:\(\+[^)]*\)|\+\/\+)/gi, "")
		.replace(/pupil isokor[^,;]*/gi, "")
		.replace(/\bnadi\b[^,;]*\bteraba\b[^,;]*/gi, "")
		.replace(/akral (?:hangat|kering|merah)|CRT\s*<\s*2\s*(?:detik|dtk|s)?/gi, "")
		.replace(/\b(?:tidak|tanpa|bukan)\s+(?:ada\s+|tampak\s+|didapatkan\s+|teraba\s+)?[a-zà-ÿ/-]+(?:\s+[a-zà-ÿ/-]+){0,2}(?:\s*(?:,|atau|dan|maupun|\/)\s*[a-zà-ÿ/-]+)*/gi, "")
		.replace(/[a-zà-ÿ0-9/.-]+(?:\s+[a-zà-ÿ0-9/.-]+){0,3}\s*\((?:−|-)[^)]*\)/gi, "")
		.replace(/[a-zà-ÿ]+\s*−\/−/gi, "");
}
const ABN_NUM = /\b6\/(?:9|12|18|24|30|36|60)\b|\b[1-5]\/60\b|1\/300|\bGCS\b[^,;]*?=\s*(?:[3-9]|1[0-4])\b|\bobes\b|IMT\s*(?:2[5-9]|[3-9]\d|1[0-7])\b/i;
/** Klausa abnormal? (temuan positif setelah frasa normal/disangkal dibuang) */
function legacyAbn(x: string): boolean {
	const rest = /\b(?:namun|tetapi|tapi)\b/i.test(x) ? x : stripNormal(x);
	return FINDING.test(rest) || /positif|\(\+|\+\)/i.test(rest) || ABN_NUM.test(x);
}
/** Istilah yang maknanya bergantung pada regio klausa (mis. "refleks cahaya" mata vs membran timpani). */
const AMBIG_T = /refleks cahaya|papil|hiperemis|edema|eritema|nyeri tekan|bengkak|massa|perforasi|sekret|nanah|\bpus\b|kemerahan|bulging/i;
const AMBIG = /refleks cahaya|papil|hiperemis|edema|eritema|nyeri tekan|bengkak|massa|perforasi|sekret|nanah|\bpus\b|kemerahan|bulging|hilang|menurun|meningkat/i;
/** Kata yang menandai TEMUAN (bukan sekadar nama pemeriksaan/daftar periksa). */
const FINDING = /positif|\(\+\)|\+\/|\/\+|meningkat|menurun|berkurang|bertambah|hilang|menghilang|melemah|tampak|teraba|terdengar|terlihat|nyeri|bengkak|edema|merah|kemerahan|hiperemi|pucat|anemis|ikterik|sianosis|kebiruan|membesar|pembesaran|massa|benjolan|deformitas|angulasi|pemendekan|krepitasi|kaku|spastik|flaksid|lemah|paresis|parese|plegia|asimetris|retraksi|takipnea|takikardi|bradikardi|ireguler|fibrilasi|aritmia|ekstrasistol|ronki|wheez|mengi|stridor|murmur|bising|gallop|redup|pekak|hipersonor|distensi|defans|rigid|asites|hepatomegali|splenomegali|petek|purpura|ekimosis|memar|hematom|luka|vulnus|ulkus|erosi|ekskoriasi|papul|vesikel|pustul|nodul|plak|makula|skuama|krusta|bula|urtika|eritema|likenifikasi|terowongan|kunikulus|kanalikuli|sekret|nanah|\bpus\b|perdarahan|darah|bulging|perforasi|injeksi|folikel|kemosis|keruh|kekeruhan|hipopion|hifema|midriasis|miosis|anisokor|nistagmus|ptosis|tuli|lateralisasi|hiperrefleks|hiporefleks|arefleks|klonus|tremor|rigiditas|bradikinesia|ataksia|disartria|afasia|halusinasi|waham|letargi|somnolen|sopor|koma|apatis|delirium|dehidrasi|cekung|kering|turgor|akral|CRT|kurus|gizi (?:kurang|buruk)|obesitas|struma|tofus|efusi|fluktuasi|hiperpigmentasi|hipopigmentasi|anestesi|hipestesi|penebalan|atrofi|fasikulasi|kontraktur|deviasi|sinovitis|jari tabuh|clubbing|koilonikia|onikolisis|alopesia|detritus|eksudat|pseudomembran|bercak|stenosis|sikatriks|hernia|varises|venektasi|spider|ginekomastia|asterixis|flapping|crackles|amforik|bronkial|egofoni|fremitus|lividitas|lebam|ruam|lesi|gelisah|apneu|apnea|syok|lembap|basah|bau|kontraksi|pembukaan|ketuban|presentasi|letak|DJJ|TFU|> ?\d|< ?\d|\d+ ?(?:cm|mm|×|x|kali)/i;
const NEGF = /\b(?:negatif|normal|tidak (?:ada|teraba|ditemukan|membesar)|dalam batas normal|jernih)\b|\((?:−|-)\)|−\/−/i;
const TEST_WORD = /McBurney|Rovsing|psoas|obturator|Murphy|Las[eè]gue|SLR|Patrick|Phalen|Tinel|Finkelstein|Kernig|Brudzinski|Babinski|Romberg|Dix-?Hallpike|Lachman|drawer|McMurray|Rinne|Weber|tourniquet|Rumple|Nikolsky|Auspitz|Homan|Blumberg|shifting dullness|undulasi|nyeri lepas|nyeri goyang|kaku kuduk|ballotement/i;
function asFinding(t: string, tech: PfTech): string {
	let s = t.replace(/\.$/, "");
	if (TEST_WORD.test(s) && !/\((?:\+|−|-)\)|positif|negatif|normal|tidak|\+\/|\/\+|−\/|\/−/.test(s) && !/[0-9]/.test(s)) s += " (+)";
	return s + ".";
}

const cap1 = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const low1 = (x: string) => (/^[A-Z][a-z]/.test(x) && !/^(?:McBurney|Rovsing|Murphy|Blumberg|Kernig|Brudzinski|Babinski|Romberg|Lachman|Phalen|Tinel|Finkelstein|Patrick|Las[eè]gue|Rinne|Weber|Homan|Nikolsky|Auspitz|Koplik|Schuffner|Leopold|Dix)/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
const toks = (x: string) => new Set(x.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9à-ÿ ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && w !== "positif"));
/** Buang temuan yang kata-katanya sudah tercakup temuan lain. */
function dedupe(xs: string[]): string[] {
	const out: string[] = [];
	const ts = xs.map(toks);
	xs.forEach((x, i) => { if (!ts.some((t, j) => j !== i && (t.size > ts[i].size || (t.size === ts[i].size && j < i)) && [...ts[i]].every((w) => t.has(w)))) out.push(x); });
	return out;
}

/* ------------------------------------------------------------------ pembuat temuan per kasus */
export interface PfOpts { unit: "poli" | "igd"; fever: boolean; shock: boolean; hypox: boolean; dead?: boolean; ttv: [string, number, number, number, number]; seed: number; ddx?: Disease[]; legacy?: Record<string, [string, number]> }
function itemOk(it: PfItem, p: PfPt): boolean {
	switch (it.only) {
		case "P": return p.sex === "P"; case "L": return p.sex === "L"; case "child": return p.child; case "infant": return p.infant;
		case "adult": return p.age >= 12; case "preg": return p.preg; case "Padult": return p.sex === "P" && p.age >= 15;
	}
	return true;
}
/** Temuan abnormal suatu penyakit per item PF. */
export function abnormalOf(d: Disease, p: PfPt, unit: "poli" | "igd", shock = false): Record<string, string[]> {
	const out: Record<string, string[]> = {};
	const src: [string, boolean][] = [];
	for (const s of d.pf) for (const c of clausesOf(s)) src.push([c, true]);
	for (const s of d.klinis) for (const c of clausesOf(s)) src.push([c, false]);
	for (const [cl0, isPf] of src) {
		if (/^pada (?:anak|bayi|balita|neonatus)/i.test(cl0) && !p.child) continue;
		if (/^pada (?:dewasa|lansia|usia lanjut)/i.test(cl0) && p.child) continue;
		if (/^(?:syok|tanda bahaya|komplikasi|berat|bentuk berat|stadium lanjut|fase kritis|kebocoran plasma)\b/i.test(cl0) && unit !== "igd" && !shock) continue;
		if (/^(?:fase (?:pemulihan|konvalesen))/i.test(cl0)) continue;
		const parts = cl0.split(/,(?![^()]*\))|;\s*|\s+dan\s+(?=[A-Z])/);
		let prim: PfItem | null = null;
		for (const part of parts) {
			const f = cleanFinding(part); if (!f) continue;
			let hits = PF_BANK.filter((it) => itemOk(it, p) && it.reg !== "jiwa" && it.re.test(f));
			if (!prim && hits.length) prim = hits.find((h) => h.tech !== "lihat" || h.reg !== "kulit") ?? hits[0];
			else if (prim) { const inR = hits.filter((h) => h.reg === prim!.reg); if (inR.length) hits = inR; else if (!hits.length || AMBIG.test(f)) hits = [prim]; }
			const spec = hits.filter((it) => it.tech === "tes" || it.tech === "dengar" || it.tech === "ukur");
			const use = spec.length ? hits.filter((it) => spec.includes(it) || !spec.some((sp) => sp.reg === it.reg || (sp.reg === "kulit" && it.reg === "kulit"))) : hits;
			for (const it of use) {
				if (!isPf && !/(?:teraba|tampak|terdengar|positif|\(\+\)|nyeri tekan|pembesaran|retraksi|ronki|wheez|ikterik|anemis|petekie|edema|kaku kuduk|ruam|makula|papul|vesikel|pustul|nodul|plak|skuama|krusta|bula|erosi|ulkus|terowongan|kanalikuli|eritema|hepatomegali|splenomegali|murmur|takikardi|distensi|asites|KGB|limfadenopati|deformitas|krepitasi|sianosis|hiperemis|injeksi|bulging|perforasi|struma|nistagmus|ptosis|paresis|parese|plegia|hemiparesis|Babinski|tremor|rigiditas)/i.test(f)) continue;
				if (/(?:tidak|tanpa|bukan)\s+\S*\s*$/i.test(f.slice(0, f.search(it.re)))) continue;
				(out[it.id] ??= []);
				if (!out[it.id].some((x) => x.toLowerCase() === f.toLowerCase()) && out[it.id].length < 3) out[it.id].push(asFinding(f, it.tech));
			}
		}
	}
	return out;
}
/** Jenis suara auskultasi dari teks temuan. */
export function soundOf(it: PfItem, t0: string): string {
	// buang frasa yang dinegasikan: "murmur (−)", "tidak ada ronki", "tanpa wheezing", "ronki −/−"
	const t = t0.replace(/[\w-]+(?: [\w-]+)? \((?:−|-|negatif)\)/gi, "").replace(/(?:tidak ada|tanpa|tidak terdengar)\s+[\w-]+/gi, "").replace(/[\w-]+ (?:−|-)\/(?:−|-)/g, "");
	if (it.snd === "paru") return /wheez|mengi/i.test(t) ? "wheeze" : /ronki|krepitasi|crackles|rales/i.test(t) ? "crackles" : /stridor/i.test(t) ? "stridor" : /amforik|bronkial/i.test(t) ? "bronkial" : /menurun|melemah|menghilang|hilang/i.test(t) ? "lemah" : "vesikuler";
	if (it.snd === "jantung") return /murmur|bising/i.test(t) ? (/diastolik/i.test(t) ? "murmur_d" : "murmur_s") : /gallop|S3|S4/i.test(t) ? "gallop" : /ireguler|tidak teratur|fibrilasi/i.test(t) ? "ireguler" : /menjauh|redup|lemah/i.test(t) ? "jauh" : /friction|gesek/i.test(t) ? "gesek" : "normal";
	if (it.snd === "usus") return /meningkat|hiperperistaltik|metallic|borborigmi/i.test(t) ? "usus_cepat" : /menurun|menghilang|hilang|lemah|negatif/i.test(t) ? "usus_lambat" : "usus_normal";
	if (it.snd === "djj") return /bradikardi|gawat|< ?110|tidak terdengar/i.test(t) ? "djj_lambat" : "djj";
	return "";
}

export function buildPf(d: Disease, p: PfPt, o: PfOpts): { ex: EX; body: { bb: number; tb: number }; lock: Set<string> } {
	const lock = new Set<string>();
	let s = o.seed; const R = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
	// berat & tinggi badan masuk akal
	const tb = p.infant ? Math.round(55 + p.age * 20) : p.child ? Math.round(75 + p.age * 6) : p.sex === "L" ? Math.round(162 + R() * 12) : Math.round(150 + R() * 10);
	const imt = /obesitas|sindrom metabolik|dm-?2|diabetes melitus tipe 2|osa|dislipidemia/i.test(d.id + d.name) ? 31 + R() * 4 : /gizi buruk|kaheksia|tb|hiv|kanker|ca-|malnutrisi|marasmus/i.test(d.id + d.name) ? 16.5 + R() * 1.5 : 20 + R() * 4;
	const bb = p.infant ? Math.round((3.2 + p.age * 6) * 10) / 10 : p.child ? Math.round(9 + p.age * 2.4) : Math.round(imt * (tb / 100) ** 2 + (p.preg && (p.ga ?? 0) > 14 ? ((p.ga ?? 0) - 12) * 0.45 : 0));
	const body = { bb, tb };
	const ex: EX = {};
	// kasus kurasi: temuan tulisan tangan adalah acuan — teks penyakit (yang memuat DD & komplikasi) tidak dipakai
	const ab = o.legacy ? {} : abnormalOf(d, p, o.unit, o.shock);
	for (const it of PF_BANK) {
		if (!itemOk(it, p)) continue;
		const abn = dedupe(ab[it.id] ?? []);
		if (abn.length) {
			// temuan pendek digabung dengan koma, yang panjang berdiri sendiri
			const parts: string[] = []; let run: string[] = [];
			const flush = () => { if (run.length) parts.push(cap1(run.map((x, i) => (i ? low1(x) : x).replace(/\.$/, "")).join(", ")) + "."); run = []; };
			for (const x of abn) { if (x.length < 34) run.push(x); else { flush(); parts.push(x); } }
			flush();
			let txt = parts.join(" ");
			if (it.id === "umum_gizi") txt = `BB ${body.bb} kg, TB ${body.tb} cm${p.child ? "" : `, IMT ${(body.bb / (body.tb / 100) ** 2).toFixed(1).replace(".", ",")} kg/m²`} — ${low1(txt)}`;
			ex[it.id] = [txt, abn.every((x) => NEGF.test(x) && !/positif|\(\+\)/i.test(x)) ? 1 : 2];
		}
		else ex[it.id] = [NORM[it.id] ? NORM[it.id](p, body) : "Dalam batas normal.", 0];
	}
	// konsistensi dengan tanda vital & status kasus
	const [td, hr, rr, temp, spo] = o.ttv;
	const setAb = (id: string, t: string) => { if (ex[id]) ex[id] = [ex[id][1] === 2 ? ex[id][0] : t, 2]; };
	if (o.shock) { setAb("lengan_akral", "Akral dingin dan pucat, CRT > 3 detik, nadi radialis cepat dan lemah."); setAb("umum_ku", "Tampak lemah, gelisah, dan pucat."); }
	if (o.hypox) { setAb("dada_lihat", `Takipnea ${rr}×/menit, retraksi interkostal & subkostal (+), napas cuping hidung (+).`); if (ex.umum_ku[1] !== 2) setAb("umum_ku", "Tampak sesak, berbicara terputus-putus."); }
	if (o.fever && ex.kulit_turgor && ex.kulit_turgor[1] !== 2) ex.kulit_turgor = ["Kulit teraba hangat, turgor baik.", 0];
	if (spo && spo < 90) setAb("mulut_rongga", "Bibir tampak kebiruan (sianosis sentral).");
	if (hr > 120 && ex.jantung_dengar[1] !== 2) ex.jantung_dengar = [`Takikardia ${hr}×/menit, S1-S2 reguler, murmur (−), gallop (−).`, 0];
	if (o.dead) { for (const k of Object.keys(ex)) ex[k] = ["Tidak dapat dinilai / tidak ada respons.", 0]; ex.mata_pupil = ["Pupil midriasis maksimal, refleks cahaya −/−.", 2]; ex.dada_dengar = ["Tidak terdengar suara napas.", 2]; ex.jantung_dengar = ["Bunyi jantung tidak terdengar.", 2]; }
	void td; void temp;
	// kasus kurasi: temuan tulisan tangan diutamakan (dipetakan ke item baru)
	if (o.legacy) {
		for (const [k, [t, key]] of Object.entries(o.legacy)) {
			const ids = (LEGACY_PF[k] ?? []).filter((id) => ex[id]);
			// per klausa: tiap potongan temuan masuk ke item yang paling sesuai (bukan seluruh kalimat ke semua item)
			const parts = t.split(/;\s*|\.\s+(?=[A-Z])|,\s+(?![^()]*\))/).map((x) => x.trim().replace(/\.$/, "")).filter(Boolean);
			const per: Record<string, string[]> = {};
			let prev: string | null = null;
			let pending: string[] = [];
			for (const part of parts) {
				// klausa yang hanya berisi lokasi ("pergelangan tangan", "dan genital") ikut item sebelumnya
				const fc = FINDING.test(part) || TEST_WORD.test(part) || NEGF.test(part) || NORMW.test(part) || ABN_NUM.test(part) || /\bGCS\b|\bvisus\b|\bVO[DS]\b|\bIMT\b|\bROM\b/i.test(part);
				let hits = fc ? ids.filter((id) => PF_BY_ID[id].re.test(part)) : [];
				// "Move: ROM terbatas" → sendi/tulang modul ini
				if (fc && !hits.length && /\bROM\b|gerak(?:an)? (?:sendi )?terbatas/i.test(part)) hits = ids.filter((id) => /tulang|sendi/.test(id)).slice(0, 1);
				// istilah ambigu ("refleks cahaya (−)" setelah otoskopi) tetap milik item sebelumnya
				if (fc && !hits.length && prev && AMBIG_T.test(part)) hits = [prev];
				if (fc && !hits.length) hits = PF_BANK.filter((it) => ex[it.id] && it.reg !== "jiwa" && it.re.test(part)).slice(0, 2).map((it) => it.id);
				if (hits.length > 1) {
					const tes = hits.find((id) => PF_BY_ID[id].tech === "tes" && TEST_WORD.test(part));
					hits = [tes ?? hits[0]];
				}
				if (!hits.length && prev) hits = [prev];
				if (!hits.length) { pending.push(part); continue; }
				(per[hits[0]] ??= []).push(...pending, part);
				pending = [];
				prev = hits[0];
			}
			if (!Object.keys(per).length && ids[0]) per[ids[0]] = parts;
			else if (pending.length && prev) per[prev].push(...pending);
			for (const [id, xs] of Object.entries(per)) {
				const txt = cap1(xs.map((x, i) => (i ? low1(x) : x)).join(", ")) + ".";
				const neg = !xs.some(legacyAbn);
				ex[id] = [txt, key ? (neg ? 1 : 2) : neg ? 0 : Math.max(ex[id][1], 0)];
				lock.add(id);
			}
		}
	}
	// negatif pertinen: temuan khas diagnosis banding yang normal pada kasus ini
	// hanya regio yang relevan (regio temuan kasus) atau pemeriksaan dasar
	const regs = new Set(Object.keys(ex).filter((k) => ex[k][1] === 2).map((k) => PF_BY_ID[k].reg));
	const okPn = (id: string) => PN_BASIC.has(id) || (regs.has(PF_BY_ID[id].reg) && PF_BY_ID[id].min <= 2);
	const lists = (o.ddx ?? []).map((dd) => Object.keys(abnormalOf(dd, p, o.unit)).filter((id) => ex[id] && ex[id][1] === 0 && okPn(id)));
	const pick: string[] = [];
	for (let r = 0; r < 3 && pick.length < 4; r++) for (const L of lists) { const id = L.find((x) => !pick.includes(x)); if (id && pick.length < 4) pick.push(id); }
	for (const id of pick) ex[id] = [ex[id][0], 1];
	// suara auskultasi
	for (const it of PF_BANK) if (it.snd && ex[it.id]) ex[it.id][2] = soundOf(it, ex[it.id][0]);
	return { ex, body, lock };
}
const PN_BASIC = new Set(["umum_hidrasi", "mata_konj", "leher_kgb", "dada_dengar", "jantung_dengar", "perut_raba", "perut_hepar", "perut_lien", "punggung_cva", "kulit_efl", "saraf_meningeal", "lengan_akral", "tungkai_edema"]);
/** Modul PF lama (≤ 4.0) → item baru, untuk kasus kurasi. */
export const LEGACY_PF: Record<string, string[]> = {
	umum: ["umum_ku"], mata: ["mata_konj", "mata_pupil", "mata_segmen", "mata_visus"], tht: ["mulut_faring", "telinga_otoskop", "hidung_rino", "leher_kgb"],
	respirasi: ["dada_dengar", "dada_lihat", "dada_ketuk"], kardio: ["jantung_dengar", "lengan_akral", "jantung_iktus"], abdomen: ["perut_raba", "perut_mcb", "perut_murphy", "perut_hepar", "perut_dengar", "punggung_cva"],
	muskulo: ["lengan_tulang", "tungkai_sendi", "lengan_sendi", "tungkai_tulang", "tungkai_slr"], kulit: ["kulit_efl", "kulit_luka", "kulit_rumple"], neuro: ["saraf_motorik", "saraf_meningeal", "saraf_kranial", "saraf_refleks"],
	gcs: ["saraf_gcs", "mata_pupil"], endokrin: ["leher_tiroid", "umum_gizi"], genital: ["genital_luar", "genital_rt"], mental: ["jiwa_pikir", "jiwa_mood", "jiwa_tampilan"],
	anak: ["anak_antropo", "umum_hidrasi"], obstetri: ["obs_leopold", "obs_djj", "obs_his", "obs_vt"],
};
