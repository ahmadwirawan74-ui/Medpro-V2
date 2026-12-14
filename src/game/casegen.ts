/**
 * MedPro 5.0 — Pixel Clinic: pembuat kasus otomatis untuk SEMUA penyakit SKDI tingkat 4, 3A, dan 3B.
 *
 * Setiap penyakit di database MedPro (med-dis) diubah menjadi kasus pasien yang bisa dimainkan:
 * identitas & keluhan utama, anamnesis (dari `klinis`), tanda vital, pemeriksaan fisik per modul PF
 * (dari `pf` + `pfMod`), penunjang (dari `lab` + `dx`), opsi diagnosis (dari `ddx`), terapi
 * (dari resep panduan `rx` + `drugs` + aturan keamanan obat), tindakan (dari `farm`/`non`), dan
 * disposisi sesuai tingkat kemampuan SKDI (4A tuntas, 3A rujuk non-gawat, 3B stabilkan lalu rujuk).
 *
 * Kasus kurasi (ditulis tangan di engine/06n_cases.js) selalu diutamakan; penyakit yang sudah punya
 * kasus kurasi tidak dibuatkan kasus otomatis.
 */
import { DISEASES, type Disease } from "../med-dis";
import { clausesOf, posMatch } from "./klinis/hx-gen";
import { DRUGS, type Drug } from "../med-data";
import { SKD26_DZ } from "../skd2026";

export type Tri = "merah" | "kuning" | "hijau";
export interface PclCase {
	id: string; mp: string; name: string; icd: string; skdi: string; lv: string; skd: string; sys: string; gen: true;
	unit: "poli" | "igd"; tier: number; w: number; icon: string; sick: string; sling?: boolean; dead?: boolean;
	pt: { age: [number, number]; sex: "L" | "P" | "any"; preg?: boolean; neo?: boolean };
	cc: string; triase?: Tri; abcde?: Record<string, string>;
	hx: Record<string, [string, number]>; ttv: [string, number, number, number, number];
	pf: Record<string, [string, number]>; tests: Record<string, [string, number]>;
	dx: string[]; dxLinks: Record<string, string>;
	rx: { need: (string | string[])[]; ok: string[]; bad: Record<string, string> };
	tx: { need: (string | string[])[]; ok: string[]; bad: Record<string, string> };
	dispo: string | Record<number, string>; dispoOk?: string[] | Record<number, string[]>; dispoWhy: string;
	inap?: { days: number; course: string[] }; edu: string[]; rxLabel: string; rxMp: [string, string, string?][];
}

/* ------------------------------------------------------------------ util teks */
const LV_OF = (d: Disease): "4A" | "3A" | "3B" | "" => (d.lvl === "4" || d.lvl === "4A" ? "4A" : d.lvl === "3A" ? "3A" : d.lvl === "3B" ? "3B" : "");
const clean = (s: string) => s.replace(/\s+/g, " ").replace(/\s+([,.;:])/g, "$1").trim();
const noParens = (s: string) => clean(s.replace(/\s*\([^()]*\)/g, ""));
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const endDot = (s: string) => (/[.!?…]$/.test(s) ? s : s + ".");
/** Potong menjadi klausa pendek (≤ max karakter) tanpa memotong kata. */
function short(s: string, max = 150): string {
	let t = clean(s);
	if (t.length <= max) return t;
	const cut = t.slice(0, max);
	const i = Math.max(cut.lastIndexOf(";"), cut.lastIndexOf(","), cut.lastIndexOf(" — "));
	t = i > 50 ? cut.slice(0, i) : cut.slice(0, cut.lastIndexOf(" "));
	return t.replace(/[,;:–—-]\s*$/, "") + "…";
}
/** Pecah teks menjadi klausa (titik / titik koma). */
/** Pecah teks menjadi klausa (titik / titik koma di luar kurung) tanpa memotong singkatan seperti "S. Typhi". */
function clauses(s: string): string[] {
	const out: string[] = []; let depth = 0; let cur = "";
	for (let i = 0; i < s.length; i++) {
		const ch = s[i];
		if (ch === "(") depth++; else if (ch === ")") depth = Math.max(0, depth - 1);
		cur += ch;
		if (depth === 0 && (ch === "." || ch === ";") && (i + 1 >= s.length || /\s/.test(s[i + 1]))) {
			if (ch === "." && /(?:^|[\s(])(?:[A-Za-z]{1,2}|dd|dr|No|vs|dkk|mis|spp|tab|kaps|inj|dst|dll)\.$/.test(cur)) continue;
			out.push(cur); cur = "";
		}
	}
	if (cur.trim()) out.push(cur);
	return out.map((x) => clean(x.replace(/;$/, ""))).filter((x) => x.length > 2);
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Samarkan istilah diagnosis (agar anamnesis/PF tidak langsung menyebut jawaban). */
const SYMPTOM_WORDS = /^(nyeri|sakit|demam|batuk|gatal|sesak|pusing|mual|muntah|diare|lemah|bengkak|kejang|luka|benjolan|perdarahan|kram|tinitus|konstipasi|insomnia|epistaksis|sinkop|disuria|hematuria|poliuria|anuria|amenore|dismenore|disfagia|dispnea|ataksia|afasia|diplopia|fotofobia|anoreksia|trauma|koma|asma|anemia|hipotensi|hipertensi|presbiopia|ptosis)/i;
function masker(d: Disease): (t: string) => string {
	const toks = new Set<string>();
	for (const w of d.name.split(/[^A-Za-zÀ-ÿ0-9’'-]+/)) {
		if (w.length < 5 || SYMPTOM_WORDS.test(w)) continue;
		if (/(itis|osis|iasis|oma|emia|pati|patia|plasia|ektasis|isme|ismus|ia)$/i.test(w) || /^[A-Z0-9-]{2,}$/.test(w)) toks.add(w);
	}
	for (const m of d.name.matchAll(/\(([A-Z][A-Z0-9-]{1,})\)/g)) toks.add(m[1]);
	const res = [...toks].map((t) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&")}\\w*`, "gi"));
	return (t: string) => { let s = t; for (const r of res) s = s.replace(r, "[…]"); return s; };
}

/* ------------------------------------------------------------------ indeks MedPro */
const DRUG = new Map<string, Drug>(DRUGS.map((x) => [x.id, x]));
const byTag = (t: string) => DRUGS.filter((x) => x.tags.includes(t)).map((x) => x.id);
const NSAID = byTag("nsaid").concat(DRUG.has("aspirin") ? ["aspirin"] : []);
const FQ = DRUGS.filter((x) => /kuinolon/i.test(x.cls)).map((x) => x.id);
const BETA_NS = DRUGS.filter((x) => /beta-?blocker non-selektif/i.test(x.cls)).map((x) => x.id);
const PREG_CI = DRUGS.filter((x) => /^(Kontraindikasi|Teratogenik)/i.test(x.preg ?? "")).map((x) => x.id);
const SKD = new Map<string, string>();
for (const [, cat, , id] of SKD26_DZ) if (id) { const cur = SKD.get(id); SKD.set(id, cur && cur !== cat ? "T/R" : cat); }
const NAME_IDX = DISEASES.map((x) => ({ d: x, t: new Set(tokens(x.name)) }));
function tokens(s: string): string[] { return noParens(s).toLowerCase().replace(/[^a-z0-9à-ÿ\s-]/g, " ").split(/[\s/-]+/).filter((w) => w.length > 2 && !/^(dan|atau|yang|pada|dengan|tanpa|akut|kronik|kronis)$/.test(w)); }
/** Cari penyakit MedPro yang namanya paling mirip (untuk ICD & tautan diagnosis banding). */
function findDisease(name: string, notId: string): Disease | undefined {
	const t = tokens(name); if (!t.length) return undefined;
	let best: Disease | undefined; let sc = 0;
	for (const { d, t: dt } of NAME_IDX) {
		if (d.id === notId) continue;
		let inter = 0; for (const w of t) if (dt.has(w)) inter++;
		if (!inter) continue;
		const j = inter / (t.length + dt.size - inter);
		const c = inter / Math.min(t.length, dt.size);
		const v = Math.max(j, c >= 0.99 && inter >= Math.min(2, t.length) ? 0.75 : 0) + j * 0.01;
		if (v > sc) { sc = v; best = d; }
	}
	return sc >= 0.5 ? best : undefined;
}

/* ------------------------------------------------------------------ pasien */
const PREG_RE = /hamil|kehamilan|gravid|eklamsia|preeklamsia|plasenta|ketuban|kpd|preterm|distosia|abortus|ektopik|hiperemesis|emesis|janin|ruptur-uteri|prolaps-tali|korioamnionitis|persalinan|dmg|pengguguran|anemia-kehamilan|infeksi-kehamilan|ispa-hamil|gea-hamil|kecacingan-hamil/;
const FEM_RE = /vagin|vulv|servi|uter|ovari|bartholin|gartner|haid|menstr|dismenore|\bpms\b|menopause|payudara|mastitis|puting|bendungan-asi|nifas|\bpid\b|kista|prolaps-organ|\bpua\b|kb-nifas|subinvolusio|hpp|syok-obstetri|retensio|inversio|robekan-serviks|ruptur-perineum|abses-folikel|kejahatan-seksual|kandidiasis-vv|trikomoniasis|duh-tubuh|toksoplasmosis|gangguan-jiwa-nifas/;
const MALE_RE = /hemofilia|prostat|testis|skrot|fimosis|parafimosis|hipospadia|epididim|orkitis|priapism|ereksi|ejakulasi|varikokel|hidrokel|sirkumsisi|torsio-testis|ruptur-uretra|bph/;
const NEO_RE = /neonat|infeksi-umbilikus|oftalmia-neonatorum|kejang-neonatus|tetanus-neonatorum|kematian-bayi|resus-neo|hipoksia-janin/;
const CHILD_RE = /anak|bayi|balita|talasemia|frambusia|malnutrisi|gizi-buruk|marasmus|kwashiorkor|kejang-demam|campak|varisela|pertusis|difteri|croup|bronkiolitis|stunting|intususepsi|hfmd|rubela|parotitis|napkin|pitiriasis-alba|oksiuriasis|spell-hipoksik|xeroftalmia|epikantus|demam-reumatik|poliomielitis|miliaria|obesitas-anak|ome\b|benda-asing-hidung|benda-asing-telinga|adiksi-game/;
const OLD_RE = /lansia|presbi|katarak|demensia|parkinson|osteoporosis|bph|ppok|osteoartritis|stenosis-lumbal|mci|glaukoma-kronik|tvd|insufisiensi-vena|pad\b|kanker|keganasan|stroke|tia|perdarahan-intraserebral|ckd|gagal-jantung|fibrilasi-atrium|ekstrasistol|herpes-zoster|phn|ulkus-dekubitus|xerosis|tremor-esensial|hipotensi-ortostatik|kor-pulmonal|emfisema/;

export function patientOf(d: Disease): PclCase["pt"] & { child: boolean } {
	const id = d.id; const txt = (d.name + " " + d.epi.join(" ")).toLowerCase();
	const preg = PREG_RE.test(id) && !/nifas|kb-nifas|mastitis|bendungan|puting|retensio|inversio|hpp|syok-obstetri|subinvolusio|robekan-serviks|ruptur-perineum/.test(id);
	let sex: "L" | "P" | "any" = preg || FEM_RE.test(id) ? "P" : MALE_RE.test(id) ? "L" : "any";
	let age: [number, number] = [18, 60];
	const m = /(?:puncak|terutama|tersering|paling sering|umumnya|biasanya|sering pada|terbanyak|kebanyakan)[^.;]{0,40}?usia\s*(\d{1,2})\s*[–-]\s*(\d{1,2})\s*(tahun|th)/i.exec(txt) ?? /usia\s*(\d{1,2})\s*[–-]\s*(\d{1,2})\s*(tahun|th)[^.;]{0,25}?(?:puncak|terutama|tersering|paling sering)/i.exec(txt);
	if (m && +m[1] >= 1 && +m[2] > +m[1]) age = [Math.max(1, +m[1]), Math.min(80, +m[2])];
	if (preg || sex === "P" && /nifas|asi|puting|mastitis|hpp|retensio|inversio|subinvolusio|perineum|robekan/.test(id)) age = [19, 35];
	if (OLD_RE.test(id)) age = [Math.max(age[0], 55), 78];
	if (CHILD_RE.test(id) || /pada anak|anak usia|balita/.test(noParens(d.name).toLowerCase())) age = age[1] < 12 ? age : /bayi|bronkiolitis|napkin|intususepsi|spell/.test(id) ? [0, 1] : [2, 10];
	const neo = NEO_RE.test(id);
	if (neo) age = [0, 0];
	if (id === "fimosis" || id === "parafimosis") age = id === "fimosis" ? [4, 10] : [6, 14];
	if (id === "kehamilan-normal" || id === "persalinan-normal" || id === "emesis-gravidarum") age = [20, 32];
	if (/disfungsi-ereksi|bph|prostatitis/.test(id)) age = [45, 70];
	if (id === "hemofilia") age = [6, 18];
	if (sex === "P" && age[0] < 15 && (preg || FEM_RE.test(id))) age = [17, 35];
	if (id === "kejahatan-seksual") { sex = "P"; age = [16, 30]; }
	const child = age[1] < 12;
	return { age, sex, preg: preg || undefined, neo: neo || undefined, child };
}

/* ------------------------------------------------------------------ aturan pemetaan */
type Rule = [string, RegExp];
const HX_RULES: Rule[] = [
	["psikis", /mood|sedih|murung|cemas|khawatir|takut|panik|halusinasi|waham|bunuh diri|gelisah|agresif|minat|perilaku|emosi|curiga|bicara kacau|marah|stres|mimpi buruk|kilas balik|mengamuk|insomnia|sulit tidur/i],
	["obgyn", /haid|menstruasi|amenore|hamil|kehamilan|meneran|perineum|vulva|lendir darah|terlambat haid|keputihan|duh tubuh vagina|perdarahan pervaginam|perdarahan per vaginam|nifas|menyusui|payudara|kontraksi|mules|gerak janin|ketuban|keguguran/i],
	["demam", /demam|febris|menggigil|subfebris|panas badan/i],
	["napas", /batuk|sesak|pilek|mengi|dahak|sputum|hemoptisis|napas|stridor|serak|bersin/i],
	["cerna", /mual|muntah|diare|\bBAB\b|perut|epigastri|kembung|ikter|kuning|hematemesis|melena|konstipasi|sembelit|nafsu makan|anoreksia|menelan|disfagia|feses|tinja|anus|dubur|wasir|lipat paha|ulu hati|cegukan/i],
	["kemih", /\bBAK\b|kencing|urin|disuria|hematuria|anuria|oliguria|poliuria|nokturia|pancaran|berkemih|anyang|pinggang|buang air kecil/i],
	["mata", /mata|penglihatan|visus|buram|kabur|silau|fotofobia|kelopak|berair|belek|pandang|melihat/i],
	["tht", /telinga|pendengaran|tinitus|berdenging|otore|hidung|ingus|mimisan|tenggorok|suara|faring|tonsil|amandel|liur|ngorok|mendengkur|leher bengkak/i],
	["neuro", /pusing|vertigo|kejang|kelemahan|kesemutan|baal|parestesi|bicara pelo|pelo|kesadaran|nyeri kepala|sakit kepala|sefalgia|tremor|kaku|lumpuh|paresis|plegia|lupa|sinkop|pingsan|kebas|kram|sulit berjalan|keseimbangan/i],
	["kulit", /ruam|gatal|bercak|lesi|vesikel|lenting|papul|kulit|bentol|luka|ulkus|plak|makula|sisik|bula|pustul|nodul|rambut|kuku|kutil|jerawat|komedo|benjolan|bintik|lecet|melepuh/i],
	["pencetus", /dipicu|pencetus|diperberat|memberat|membaik dengan|memburuk|setelah makan|saat aktivitas|posisi/i],
];
const PF_RULES: Rule[] = [
	["gcs", /\bGCS\b|kesadaran menurun|penurunan kesadaran|koma|pupil anisokor|lateralisasi|sopor|somnolen|delirium/i],
	["mental", /afek|mood|waham|halusinasi|tilikan|orientasi|psikomotor|arus pikir|isi pikir|proses pikir|perilaku|penampilan|kontak mata|bicara kacau|status mental|ideasi|ilusi/i],
	["obstetri", /fundus uteri|\bTFU\b|\bDJJ\b|Leopold|\bhis\b|kontraksi|pembukaan|ketuban|presentasi|janin|plasenta|lokia|kontraksi uterus|inspekulo|VT\b|pemeriksaan dalam/i],
	["genital", /genital|vulva|vagina|serviks|portio|bimanual|adneksa|uretra|penis|preputium|skrotum|testis|prostat|colok dubur|rektal|\banus\b|perianal|hemoroid|bartholin|duh tubuh|introitus|glans|himen|selaput dara|inguinal/i],
	["mata", /konjungtiva|sklera|pupil|visus|kornea|lensa|retina|funduskopi|papil|palpebra|kelopak|bola mata|bilik mata|iris|injeksi silier|lakrimal|\bmata\b|refleks merah|oftalmoskop/i],
	["tht", /faring|tonsil|telinga|membran timpani|otoskop|liang telinga|hidung|rinoskop|septum|konka|laring|mulut|lidah|gigi|gusi|uvula|trismus|parotis|sinus|mastoid|serumen|aurikula/i],
	["endokrin", /tiroid|struma|eksoftalmus|akantosis|moon face|buffalo|striae|hirsut|ginekomastia|obesitas sentral|lingkar perut|IMT/i],
	["respirasi", /napas|ronki|wheez|mengi|vesikuler|perkusi dada|fremitus|retraksi|toraks|thorax|paru|stridor|pleura|sonor|redup|hipersonor|takipnea|barrel|krepitasi subkutan/i],
	["kardio", /jantung|murmur|gallop|bising|iktus|\bJVP\b|vena jugularis|\bnadi\b|pulsasi|tekanan darah|hipotensi|hipertensi|akral|\bCRT\b|capillary|takikardia|bradikardia|aritmia|irama|syok/i],
	["abdomen", /abdomen|perut|nyeri tekan|McBurney|Murphy|hepar|hati teraba|\blien\b|limpa|hepatomegali|splenomegali|bising usus|asites|shifting|\bCVA\b|ketok|defans|epigastri|kuadran|distensi|hernia|umbilikus|ulu hati/i],
	["neuro", /refleks|motorik|sensorik|kekuatan|saraf kranial|nervus|\bN\.\s?[IVX]+|meningeal|kaku kuduk|Kernig|Brudzinski|Romberg|Babinski|parese|paresis|plegia|tremor|nistagmus|Dix-Hallpike|koordinasi|dermatom|miotom|Las[eè]gue|\bSLR\b|Phalen|Tinel|rigiditas|spastis|klonus|fasikulasi|ataksia|Spurling|HINTS|disartria|afasia/i],
	["muskulo", /sendi|otot|tulang|deformitas|krepitasi|gerak|\bROM\b|tungkai|lengan|punggung|vertebra|edema|ekstremitas|bengkak|tofus|spasme|kontraktur|atrofi|instabilitas|laksitas|bahu|lutut|pergelangan|jari|siku|pinggul|tumit|telapak|fluktuasi|krepitus/i],
	["kulit", /kulit|ruam|lesi|papul|vesikel|makula|plak|skuama|eritema|petekie|purpura|ikterik|pucat|sianosis|turgor|efloresensi|bula|pustul|krusta|ulkus|nodul|likenifikasi|erosi|ekskoriasi|hipopigmentasi|hiperpigmentasi|luka|vulnus|parut|kuku|rambut|alopesia|komedo|kanalikuli|terowongan|jejas|memar|hematom|lebam|kaku mayat/i],
	["anak", /gizi|BB\/U|TB\/U|BB\/TB|z-?score|wasting|stunting|pertumbuhan|perkembangan|fontanel|ubun-ubun|lingkar kepala/i],
	["umum", /tampak|keadaan umum|kesadaran|demam|suhu|febris|dehidrasi|toksik|sakit berat|lemah|kaheksia|berat badan|status gizi|anemis|gelisah/i],
];
const TEST_RULES: Rule[] = [
	["dl", /darah (?:perifer )?lengkap|\bDL\b|\bDPL\b|hemoglobin|\bHb\b|leukosit|trombosit|hematokrit|hitung jenis|eosinofil|retikulosit/i],
	["ua", /urinalisis|urin lengkap|urine lengkap|sedimen urin|dipstik urin|proteinuria|\bUL\b|nitrit/i],
	["feses", /feses|tinja|telur cacing|darah samar|\bFOBT\b/i],
	["koh", /\bKOH\b/i],
	["gds", /\bGDS\b|\bGDP\b|gula darah|glukosa (?:darah|plasma)|TTGO|\bGD2PP\b/i],
	["hba1c", /HbA1c|\bA1c\b/i],
	["au", /asam urat/i],
	["lipid", /profil lipid|kolesterol|\bLDL\b|trigliserida/i],
	["hcg", /tes kehamilan|β-?hCG|beta-?hCG|\bhCG\b|plano/i],
	["ekg", /\bEKG\b|elektrokardiogra/i],
	["pfm", /arus puncak|peak flow|\bAPE\b|spirometri|\bPEF\b|\bVEP1\b|FEV1/i],
	["tubex", /tubex|widal|IgM (?:anti-)?Salmonella/i],
	["ns1", /\bNS-?1\b/i],
	["serodengue", /IgM\/IgG (?:anti-)?dengue|serologi dengue|IgM (?:anti-)?dengue/i],
	["malaria", /malaria|apusan darah tebal|tetes tebal|\bRDT\b|plasmodium/i],
	["bta_kulit", /BTA (?:kerokan|jaringan|kulit|slit)|slit skin/i],
	["tcm", /\bTCM\b|\bBTA\b|GeneXpert|Xpert|sputum/i],
	["lft", /\bSGOT\b|\bSGPT\b|\bALT\b|\bAST\b|fungsi hati|transaminase|bilirubin|\bALP\b|gamma-?GT|albumin/i],
	["rft", /ureum|kreatinin|fungsi ginjal|\beGFR\b|\bLFG\b|\bBUN\b/i],
	["elektrolit", /elektrolit|natrium|kalium|klorida|hiponatremia|hipokalemia|hiperkalemia|magnesium|kalsium serum/i],
	["troponin", /troponin|CK-?MB|enzim jantung/i],
	["agd", /\bAGD\b|gas darah|laktat/i],
	["kultur", /kultur|biakan/i],
	["crp", /\bCRP\b|\bLED\b|laju endap|prokalsitonin/i],
	["goldar", /golongan darah|cross-?match|uji silang/i],
	["hiv", /\bHIV\b/i],
	["hbsag", /HBsAg|anti-?HCV|HBV DNA|HCV RNA|serologi hepatitis|anti-?HAV|IgM anti-HAV/i],
	["sifilis", /\bVDRL\b|\bRPR\b|\bTPHA\b|TP-?PA|serologi sifilis/i],
	["gram", /pewarnaan Gram|\bGram\b|apusan|duh tubuh|sekret uretra|sekret vagina|wet mount|sediaan basah|clue cell|whiff|\bpH vagina/i],
	["tzanck", /Tzanck/i],
	["amilase", /amilase|lipase/i],
	["koagulasi", /\bPT\b|\bAPTT\b|\bINR\b|fibrinogen|D-?dimer|faal hemostasis|koagulasi|masa perdarahan|bleeding time|20WBCT/i],
	["tsh", /\bTSH\b|\bFT4\b|fungsi tiroid|\bT3\b|\bT4\b/i],
	["lcs", /\bLCS\b|cairan serebrospinal|pungsi lumbal|lumbal pungsi/i],
	["visus", /visus|Snellen|tajam penglihatan|tonometri|tekanan intraokular|\bTIO\b|pinhole|refraksi/i],
	["fluoresein", /fluoresein/i],
	["garputala", /garpu tala|Rinne|Weber|Schwabach|audiometri/i],
	["woods", /lampu Wood|Wood['’]s/i],
	["iva", /\bIVA\b|pap smear|sitologi serviks/i],
	["djj", /\bDJJ\b|\bCTG\b|kardiotokografi|denyut jantung janin|\bNST\b/i],
	["rapidag", /rapid antigen|swab antigen|antigen influenza|antigen SARS|RT-?PCR/i],
	["tuberkulin", /tuberkulin|Mantoux|\bIGRA\b/i],
	["ro_thorax", /foto (?:polos )?(?:toraks|thorax|dada)|rontgen (?:toraks|thorax|dada)|radiografi (?:toraks|dada)|X-?ray (?:toraks|thorax|dada)|\bCXR\b/i],
	["ro_ekst", /foto (?:polos )?(?:ekstremitas|tulang|sendi|vertebra|lumbosakral|servikal|pelvis|panggul|kepala|sinus|Waters|klavikula|tangan|kaki|lutut|bahu|wajah|nasal|mandibula|kosta|genu|ankle|antebrachii|cruris|femur|humerus)|rontgen (?:tulang|ekstremitas|sendi|vertebra|kepala|sinus|pelvis|wajah)|X-?ray (?:tulang|sendi|ekstremitas)|radiografi (?:tulang|sendi|vertebra|polos)|foto rontgen/i],
	["bno", /\bBNO\b|foto polos abdomen|abdomen 3 posisi|BNO-?IVP/i],
	["usg_obs", /USG (?:obstetri|transvaginal|pelvis|kehamilan|TV)|ultrasonografi (?:obstetri|transvaginal|pelvis)/i],
	["usg_abd", /\bUSG\b|ultrasonografi|ultrasound|Doppler/i],
	["ct_kepala", /CT(?:-| )?scan (?:kepala|otak)|\bCT (?:kepala|otak)\b|CT non-?kontras kepala/i],
	["ct_lain", /CT(?:-| )?scan|\bCT\b|CT angiografi|\bCTA\b|MSCT/i],
	["mri", /\bMRI\b|\bMRA\b/i],
	["endoskopi", /endoskopi|kolonoskopi|gastroskopi|\bEGD\b|sigmoidoskopi|bronkoskopi|laringoskopi|nasoendoskopi|anoskopi|sistoskopi/i],
	["echo", /ekokardiografi|echocardiograf|\bekokardio/i],
	["biopsi", /biopsi|histopatologi|patologi anatomi/i],
];
const TX_RULES: Rule[] = [
	["o2", /oksigen|\bO2\b|O₂|nasal kanul|masker (?:oksigen|NRM|sederhana)/i],
	["iv", /infus|cairan (?:IV|intravena|kristaloid)|akses (?:IV|vena|intravena)|resusitasi cairan|kristaloid|\bRL\b|NaCl 0,9|rehidrasi intravena/i],
	["monitor", /monitor|pemantauan (?:ketat|EKG|kontinu)|observasi (?:ketat|tanda vital)/i],
	["jalan_napas", /jalan napas|airway|head tilt|chin lift|jaw thrust|suction|isap lendir|bebaskan napas/i],
	["intubasi", /intubasi|\bETT\b|jalan napas definitif/i],
	["posisi", /posisi (?:miring|semi|tidur|kepala|lateral|duduk|Trendelenburg)|elevasi kepala|semi-?Fowler|Trendelenburg|recovery position|miring kiri/i],
	["tepid", /kompres hangat|tepid/i],
	["kompres", /kompres (?:dingin|es)|\bRICE\b|es batu|elevasi tungkai/i],
	["hecting", /jahit|hecting|penjahitan/i],
	["anestesi_lokal", /anestesi lokal|infiltrasi lidokain|blok digital/i],
	["rawat_luka", /rawat luka|perawatan luka|debridemen|balut|kasa steril|ganti balutan|pembersihan luka/i],
	["insisi_abses", /insisi|drainase abses|evakuasi pus|ekskoh?leasi/i],
	["ekstraksi_kuku", /ekstraksi kuku|avulsi kuku|ekstirpasi kuku|kuku tumbuh/i],
	["sirkumsisi", /sirkumsisi|khitan/i],
	["bidai", /bidai|imobilisasi|spalk|\bgips\b|\bsling\b|mitela|\bcollar\b|penyangga|balut tekan|figure of eight|ransel/i],
	["reposisi", /reposisi(?! kanalit)|reduksi tertutup|\breduksi\b/i],
	["tekan_hidung", /tekan (?:cuping|hidung)|menekan cuping|pencet hidung/i],
	["tampon", /tampon/i],
	["serumen", /serumen|irigasi telinga|kait serumen/i],
	["benda_asing", /ekstraksi benda asing|keluarkan benda asing|angkat benda asing|mengeluarkan benda/i],
	["irigasi", /irigasi|bilas mata|pembilasan|bilas dengan (?:air|NaCl)/i],
	["epley", /Epley|reposisi kanalit|Semont/i],
	["nebul", /nebuli|\bnebul\b/i],
	["injeksi", /injeksi (?:IM|intramuskular)|suntikan IM/i],
	["puasa", /puasa(?:kan)?\b|\bNPO\b|nil per os/i],
	["kateter", /kateter(?:isasi)? urin|kateter Foley|kateterisasi|pasang kateter/i],
	["ngt", /\bNGT\b|nasogastrik|\bsonde\b|\bOGT\b/i],
	["bilas_lambung", /bilas lambung|kumbah lambung|lavase lambung/i],
	["dekompresi", /dekompresi jarum|needle (?:decompression|thoracocentesis|torakosentesis)/i],
	["wsd", /\bWSD\b|chest tube|torakostomi/i],
	["pungsi_lumbal", /pungsi lumbal/i],
	["rjp", /\bRJP\b|resusitasi jantung paru|\bCPR\b|kompresi dada|defibrilasi|\bAED\b/i],
	["resus_neo", /resusitasi neonatus|\bVTP\b|ventilasi tekanan positif/i],
	["persalinan", /pertolongan persalinan|asuhan persalinan|\bAPN\b|manajemen aktif kala|pimpin persalinan/i],
	["konseling", /konseling|psikoedukasi|psikoterapi|dukungan psikososial|\bCBT\b|terapi perilaku|terapi kognitif/i],
	["visum", /visum|dokumentasi luka|barang bukti|pro justitia/i],
];
/** Aturan dengan kata kunci yang muncul paling awal di teks (seri → urutan aturan). */
const firstRule = (rules: Rule[], s: string) => { let best = ""; let at = Infinity; for (const [k, re] of rules) { const m = re.exec(s); if (m && m.index < at) { at = m.index; best = k; } } return best; };
const SYMPTOM_RE = /vertigo|berputar|mengi|heartburn|regurgitasi|poliuria|polidipsia|disuria|bentol|komedo|papul|plak|vesikel|ulkus|bingung|waham|afek|mood|khawatir|bradikinesia|lumpuh|ereksi|haid|nanah|bau|nyeri|sakit|demam|batuk|sesak|gatal|bercak|ruam|benjol|bengkak|lemah|lemas|mual|muntah|diare|pusing|kejang|perdarahan|darah|keluar|luka|lesi|kabur|buram|merah|berair|keputihan|kencing|BAK|BAB|pilek|bersin|serak|kesemutan|baal|kaku|sulit|tidak bisa|penurunan|benjolan|massa|pembesaran|nyeri tekan|demam|panas|sesak|pucat|kuning|ikterik|gelisah|halusinasi|sedih|cemas|takut|insomnia|lupa|tremor|pingsan|berdebar|palpitasi|tinitus|berdenging|mimisan|ngorok|haid|amenore|kontraksi|mules|gerak|kram|pegal|lecet|melepuh|terbakar|gigitan|tersengat|tertelan|terhirup|jatuh|tertusuk|terpotong/i;
const NOT_CC_RE = /^(masa inkubasi|inkubasi|fase|stadium|tipe|klasifikasi|derajat|asimtomatik|tanpa gejala|tidak ada gejala|bentuk|gambaran klinis|klinis|manifestasi|sama dengan|bila\b|jika\b)/i;
const allRules = (rules: Rule[], s: string) => rules.filter(([, re]) => re.test(s)).map(([k]) => k);
const OPTIONAL_RE = /\bbila\b|\bjika\b|apabila|pada kasus|kasus tertentu|untuk menyingkirkan|singkirkan|tidak rutin|tidak perlu|tidak diperlukan|tidak wajib|pertimbangkan|opsional|atas indikasi|\bdapat\b|\bbisa\b|kecurigaan|bila perlu|sesuai indikasi|di RS|spesialis|rujukan|fasilitas lanjut/i;
const FINDING_RE = /\(\+\)|\(−\)|positif|negatif|meningkat|menurun|\btinggi\b|\brendah\b|tampak|ditemukan|didapatkan|leukositosis|leukopenia|anemia|trombositopenia|neutrofil|limfosit|[<>≥≤]|reaktif|normal|abnormal|gambaran|pemanjangan|elevasi|depresi|infiltrat|kavitas|efusi|konsolidasi|batu|massa|fraktur|garis|penebalan|pelebaran|hiperemis/i;

/* ------------------------------------------------------------------ hasil penunjang khas */
/** [id tes, pola penyakit (id + nama), hasil]. Diperiksa berurutan; yang pertama cocok dipakai. */
const TEST_POS: [string, RegExp, string][] = [
	["tubex", /tifoid/, "Tubex TF skor 6 (positif kuat)."],
	["ns1", /dengue/, "NS1 antigen: positif."],
	["serodengue", /dengue/, "IgM anti-dengue (+), IgG (−)."],
	["malaria", /malaria-serebral|malaria berat/, "Plasmodium falciparum (+), parasitemia tinggi; RDT positif."],
	["malaria", /malaria/, "Plasmodium vivax stadium tropozoit (+), RDT positif."],
	["tcm", /tb-mdr/, "TCM: MTB detected, resistan rifampisin."],
	["tcm", /tb-laten/, "TCM: MTB not detected."],
	["tcm", /\btb|tuberkulosis|spondilitis-tb/, "TCM: MTB detected, rifampisin sensitif."],
	["tuberkulin", /tb-laten|tuberkulosis|\btb/, "Indurasi 14 mm (positif)."],
	["hiv", /hiv|aids/, "Anti-HIV reaktif pada 3 metode berbeda."],
	["hbsag", /hepatitis-b/, "HBsAg reaktif, anti-HCV non-reaktif."],
	["hbsag", /hepatitis-c/, "HBsAg non-reaktif, anti-HCV reaktif."],
	["sifilis", /sifilis|frambusia/, "RPR reaktif titer 1:16, TPHA reaktif."],
	["koh", /kandid/, "Pseudohifa dan blastospora (+)."],
	["koh", /tinea|pitiriasis versikolor|dermatofit|mikosis|onikomikosis/, "Hifa panjang bersepta (+)."],
	["gram", /gonore/, "Diplokokus Gram negatif intraseluler (+), PMN banyak."],
	["gram", /vaginosis/, "Clue cell (+), tes whiff (+), pH vagina 5,0."],
	["gram", /trikomon/, "Trichomonas vaginalis motil (+) pada sediaan basah."],
	["gram", /kandidiasis-vv/, "Pseudohifa & blastospora (+)."],
	["gram", /chancroid/, "Basil Gram negatif berderet seperti 'school of fish'."],
	["gram", /uretritis|servisitis|duh-tubuh/, "PMN > 5/LPB tanpa diplokokus Gram negatif intraseluler."],
	["tzanck", /herpes|varisela/, "Sel datia berinti banyak (+)."],
	["bta_kulit", /kusta/, "BTA (+), indeks bakteri 2+."],
	["hcg", /ektopik|abortus|hamil|kehamilan|emesis|eklamsia|plasenta|persalinan|ketuban|kpd|preterm|janin|dmg|hiperemesis/, "Tes kehamilan: positif."],
	["rapidag", /influenza|flu-burung|sars/, "Antigen influenza A: positif."],
	["woods", /eritrasma/, "Fluoresensi merah bata (coral red)."],
	["woods", /tinea|pitiriasis/, "Fluoresensi kuning kehijauan."],
	["fluoresein", /kornea|abrasi|keratitis|lensa-kontak/, "Fluoresein (+): defek epitel kornea berwarna hijau."],
	["visus", /glaukoma-akut/, "Visus OD 1/60, TIO OD sangat tinggi (± 50 mmHg), OS normal."],
	["visus", /glaukoma/, "Visus 6/12, TIO 28 mmHg, lapang pandang menyempit."],
	["visus", /katarak|afakia|dislokasi-lensa/, "Visus 1/60 tidak membaik dengan pinhole."],
	["visus", /refraksi|anisometropia|presbiopia/, "Visus 6/18, membaik menjadi 6/6 dengan pinhole."],
	["visus", /uveitis|keratitis|ulkus-kornea|endoftalmitis|hifema|trauma-bola|skleritis/, "Visus menurun pada mata yang sakit (6/30), mata sehat 6/6."],
	["garputala", /serumen|\bome\b|omsk|\boma\b|perforasi-mt|otitis|barotrauma|benda-asing-telinga|mastoiditis|miringitis/, "Rinne (−) telinga sakit, Weber lateralisasi ke telinga sakit — tuli konduktif."],
	["garputala", /presbiakusis|meniere|labirin|tinitus/, "Rinne (+), Weber lateralisasi ke telinga sehat — tuli sensorineural."],
	["lcs", /meningitis/, "LCS keruh, sel 1.240/µL (PMN dominan), protein 180 mg/dL, glukosa 22 mg/dL."],
	["lcs", /ensefalitis/, "LCS jernih, sel 86/µL (limfosit), protein sedikit meningkat, glukosa normal."],
	["lcs", /gbs/, "Disosiasi sitoalbuminik: protein 160 mg/dL, sel 3/µL."],
	["ekg", /fibrilasi-atrium/, "Irama ireguler tanpa gelombang P, laju ventrikel 140x/menit (fibrilasi atrium)."],
	["ekg", /atrial-flutter/, "Gelombang flutter gigi gergaji, blok 2:1, laju 150x/menit."],
	["ekg", /fibrilasi-ventrikel|henti/, "Fibrilasi ventrikel — tidak ada kompleks QRS yang teratur."],
	["ekg", /takikardia/, "Takikardia QRS sempit reguler 180x/menit tanpa gelombang P (SVT)."],
	["ekg", /bradikardia/, "Bradikardia 40x/menit dengan blok AV derajat III."],
	["ekg", /\bska\b|infark|angina/, "ST elevasi 3 mm di V1–V4 dengan resiprokal di II, III, aVF."],
	["ekg", /hiperkalemia|gangguan-elektrolit/, "Gelombang T tinggi runcing, PR memanjang."],
	["ekg", /kor-pulmonal|emboli/, "Sinus takikardia, pola S1Q3T3, RBBB inkomplet."],
	["ekg", /ekstrasistol/, "Kompleks prematur ventrikel (VES) unifokal sesekali."],
	["ekg", /hipertensi/, "Irama sinus, kriteria LVH (Sokolow-Lyon) terpenuhi."],
	["ro_thorax", /pneumotoraks/, "Hiperlusen tanpa corakan paru di hemitoraks kanan, garis pleura viseral (+)."],
	["ro_thorax", /hematotoraks|efusi|empiema/, "Perselubungan homogen dengan sudut kostofrenikus tumpul (efusi)."],
	["ro_thorax", /edema-paru|gagal-jantung/, "Kardiomegali (CTR 62%), sefalisasi, edema interstisial (Kerley B)."],
	["ro_thorax", /\btb|tuberkulosis/, "Infiltrat di lapang atas paru kanan dengan kavitas."],
	["ro_thorax", /pneumonia|aspirasi|abses-paru|sars|flu-burung|hap-vap/, "Infiltrat/konsolidasi di lobus bawah kanan dengan air bronkogram."],
	["ro_thorax", /ppok|emfisema/, "Hiperinflasi, diafragma mendatar, jantung pendulum."],
	["ro_thorax", /kanker-paru|svcs/, "Massa hilus kanan dengan pelebaran mediastinum."],
	["ro_thorax", /fraktur-kosta|flail/, "Fraktur kosta IV–VI kanan, tanpa pneumotoraks."],
	["ro_ekst", /fraktur|ruptur/, "Tampak garis fraktur komplit dengan sedikit pergeseran."],
	["ro_ekst", /dislokasi/, "Kaput tulang keluar dari soket sendi (dislokasi), tanpa fraktur."],
	["ro_ekst", /osteomielitis|spondilitis/, "Destruksi tulang dengan reaksi periosteal/sekuester."],
	["ro_ekst", /osteoartritis/, "Penyempitan celah sendi, osteofit, sklerosis subkondral."],
	["ro_ekst", /benda-asing/, "Tampak bayangan radioopak sesuai benda asing."],
	["bno", /ileus|perforasi|intususepsi/, "Dilatasi usus dengan air-fluid level; udara bebas subdiafragma bila perforasi."],
	["bno", /batu|kolik/, "Bayangan radioopak setinggi proyeksi ureter kanan."],
	["usg_abd", /kolesistitis/, "Dinding kandung empedu menebal dengan batu & sonographic Murphy (+)."],
	["usg_abd", /apendisitis|abses-apendiks/, "Apendiks non-kompresibel, diameter 9 mm, cairan periapendikular."],
	["usg_abd", /batu|kolik|ckd|aki|pielonefritis/, "Hidronefrosis ringan kanan dengan batu ureter proksimal."],
	["usg_abd", /torsio|epididim|orkitis|hidrokel/, "Aliran darah testis menurun/abnormal pada Doppler."],
	["usg_abd", /hepat|abses-hati|nafld|sirosis/, "Hepar membesar dengan ekogenisitas abnormal / lesi hipoekoik."],
	["usg_abd", /\bbph\b|prostat/, "Prostat membesar (volume 55 mL), residu urin 150 mL."],
	["usg_obs", /ektopik/, "Kavum uteri kosong, massa adneksa kanan dengan cairan bebas di kavum Douglas."],
	["usg_obs", /abortus/, "Sisa jaringan konsepsi di kavum uteri."],
	["usg_obs", /plasenta|solusio/, "Hematoma retroplasenter."],
	["usg_obs", /kista|torsi/, "Massa kistik adneksa 7 cm dengan aliran Doppler menurun."],
	["usg_obs", /hamil|kehamilan|janin|persalinan|preterm|kpd|distosia/, "Janin tunggal hidup intrauterin, presentasi kepala."],
	["ct_kepala", /hematoma-epidural/, "Lesi hiperdens bikonveks di temporoparietal kanan."],
	["ct_kepala", /hematoma-subdural/, "Lesi hiperdens bulan sabit di frontoparietal kiri dengan pergeseran garis tengah."],
	["ct_kepala", /perdarahan-intraserebral/, "Perdarahan intraparenkim di ganglia basalis kiri ± 25 mL."],
	["ct_kepala", /\bsah\b/, "Hiperdens di sisterna basalis (perdarahan subaraknoid)."],
	["ct_kepala", /stroke|tia/, "Tidak tampak perdarahan; hipodens samar di wilayah arteri serebri media kiri."],
	["ct_kepala", /fraktur-basis|trauma/, "Fraktur basis kranii dengan pneumosefal minimal."],
	["dl", /anemia-besi|anemia-kehamilan/, "Hb 8,1 g/dL, MCV 68 fL, MCH 21 pg (anemia mikrositik hipokrom)."],
	["dl", /megaloblastik/, "Hb 8,6 g/dL, MCV 112 fL (makrositik), neutrofil hipersegmentasi."],
	["dl", /hemolitik|talasemia/, "Hb 7,4 g/dL, retikulosit meningkat, sel target/fragmentosit."],
	["dl", /\bitp\b/, "Trombosit 18.000/µL, Hb & leukosit normal."],
	["dl", /dengue/, "Trombosit 68.000/µL, Ht 46% (meningkat), leukosit 3.100/µL."],
	["dl", /leptospir/, "Leukositosis 15.200/µL, trombosit 92.000/µL."],
	["dl", /malaria/, "Hb 10,2 g/dL, trombosit 110.000/µL."],
	["dl", /hpp|perdarahan|solusio|ektopik|ruptur/, "Hb 7,2 g/dL, Ht 22% (anemia akut perdarahan)."],
	["dl", /sepsis|abses|apendis|peritonit|pneumonia|selulitis|pielonefritis|kolesist|meningitis|osteomielitis|mastitis|empiema|artritis-septik|endoftalmitis|korioamnionitis|infeksi-nifas|ludwig|perforasi/, "Leukositosis 17.600/µL dengan neutrofilia (shift to the left)."],
	["dl", /campak|influenza|rubela|hfmd|varisela|hepatitis-a/, "Leukopenia ringan (3.800/µL) dengan limfositosis relatif."],
	["dl", /alergi|asma|askariasis|strongilo|cacing|skistosom|filariasis|urtikaria/, "Eosinofilia 12%."],
	["ua", /isk|pielonefritis|sistitis|prostatitis/, "Leukosit 30–40/LPB, nitrit (+), bakteri (+)."],
	["ua", /batu|kolik|ruptur-ginjal/, "Eritrosit 20–25/LPB (hematuria mikroskopik)."],
	["ua", /nefrotik/, "Proteinuria +4, lipiduria."],
	["ua", /\bgna\b|gn-kronik/, "Hematuria dengan silinder eritrosit, proteinuria +2."],
	["ua", /preeklamsia|eklamsia|hipertensi-kehamilan/, "Proteinuria +2."],
	["ua", /\bkad\b|\bdm/, "Glukosuria +3, keton (+)."],
	["ua", /uretritis|gonore/, "Leukosituria 15–20/LPB."],
	["gds", /\bkad\b/, "GDS 486 mg/dL."], ["gds", /\bhhs\b/, "GDS 812 mg/dL."], ["gds", /hipoglikemia/, "GDS 42 mg/dL."],
	["gds", /prediabetes/, "GDP 114 mg/dL, TTGO 2 jam 168 mg/dL."], ["gds", /\bdm|diabet|dmg/, "GDS 286 mg/dL."],
	["hba1c", /prediabetes/, "HbA1c 6,1%."], ["hba1c", /\bdm|diabet/, "HbA1c 9,1%."],
	["au", /gout|asam urat/, "Asam urat 9,4 mg/dL."],
	["lipid", /dislipidemia|sindrom-metabolik|obesitas/, "Kolesterol total 268, LDL 186, HDL 34, trigliserida 260 mg/dL."],
	["rft", /ckd|gn-kronik/, "Ureum 142 mg/dL, kreatinin 4,6 mg/dL (eGFR 12)."], ["rft", /\baki\b|leptospir|sepsis/, "Kreatinin 2,8 mg/dL (meningkat dari 0,9)."],
	["lft", /hepatitis|leptospir|abses-hati/, "SGOT 640 U/L, SGPT 820 U/L, bilirubin total 4,2 mg/dL."], ["lft", /nafld/, "SGPT 78 U/L, SGOT 52 U/L."],
	["elektrolit", /gangguan-elektrolit/, "Natrium 118 mmol/L, kalium 2,6 mmol/L."], ["elektrolit", /\bkad\b|\bhhs\b|diare|kolera|hiperemesis/, "Natrium 131, kalium 3,1 mmol/L."],
	["tsh", /hipertiroid|tirotoksikosis|graves|oftalmopati|goiter|tiroiditis/, "TSH < 0,01 mIU/L, FT4 4,2 ng/dL (hipertiroid)."], ["tsh", /hipotiroid/, "TSH 28 mIU/L, FT4 0,4 ng/dL (hipotiroid)."],
	["troponin", /\bska\b|infark/, "Troponin I 2,4 ng/mL (meningkat)."],
	["agd", /\bkad\b/, "pH 7,08, pCO₂ 22, HCO₃ 7 — asidosis metabolik dengan anion gap tinggi."], ["agd", /gagal-napas|ppok|ards|edema-paru|asma/, "pH 7,28, pCO₂ 64, pO₂ 54 — asidosis respiratorik dengan hipoksemia."], ["agd", /sepsis|syok/, "pH 7,22, laktat 5,1 mmol/L."],
	["amilase", /pankreatitis/, "Lipase 1.250 U/L (> 3× batas atas normal)."],
	["koagulasi", /hemofilia/, "APTT memanjang (68 detik), PT normal."], ["koagulasi", /\bdic\b|sepsis|solusio|hpp/, "PT & APTT memanjang, fibrinogen 120 mg/dL, D-dimer meningkat."],
	["crp", /sepsis|abses|apendis|pneumonia|pielonefritis|kolesist|artritis|osteomielitis|meningitis/, "CRP 96 mg/L (meningkat)."],
	["feses", /disentri|amuba|kolitis/, "Lendir & darah (+), leukosit 20–25/LPB, trofozoit E. histolytica (+) bila amuba."],
	["feses", /askariasis|cacing|trikuriasis|oksiuriasis|strongilo|taeniasis|skistosom/, "Ditemukan telur cacing pada sediaan feses."],
	["feses", /diare|keracunan-makanan|intoleransi/, "Konsistensi cair, leukosit 3–5/LPB, tanpa darah."],
	["kultur", /sepsis|tifoid|meningitis|endokarditis/, "Kultur darah: tumbuh bakteri (hasil final 3–5 hari)."],
	["djj", /hipoksia-janin|solusio|prolaps-tali/, "DJJ 98x/menit dengan deselerasi lambat (gawat janin)."],
	["djj", /hamil|kehamilan|persalinan|kpd|preterm|preeklamsia|eklamsia/, "DJJ 144x/menit, reguler."],
	["iva", /servisitis|kondiloma/, "Portio hiperemis/mudah berdarah; IVA negatif."],
	["pfm", /asma/, "APE 52% prediksi, membaik > 20% setelah bronkodilator."], ["pfm", /ppok/, "VEP1/KVP 0,58 pascabronkodilator (obstruksi menetap)."],
];
function testResult(t: string, key: string): string | null { for (const [id, re, txt] of TEST_POS) if (id === t && re.test(key)) return txt; return null; }

/* ------------------------------------------------------------------ unit & keparahan */
const IGD_RE = /syok|henti|anafilak|kejang|status-epileptikus|^trauma-|fraktur|^dislokasi$|luka-bakar|vulnus|luka-tembak|luka-listrik|tenggelam|asfiksia|keracunan|gigitan|perdarahan-gi|perdarahan-intraserebral|hematoma|hematotoraks|ruptur|torsio|priapismus|krisis|\bkoma\b|stroke|\bsah\b|\btia\b|^ska$|angina|bradikardia|takikardia|fibrilasi|flutter|edema-paru|gagal-napas|gawat-napas|pneumotoraks|flail|ards|croup|benda-asing-saluran|epistaksis|hipoglikemia|^kad$|^hhs$|eklamsia|^hpp$|solusio|ektopik|persalinan|^kpd$|distosia|prolaps-tali|inversio|retensio|ileus-obstruksi|perforasi|peritonitis|apendisitis|abses-apendiks|kolesistitis|pankreatitis|intususepsi|kolik|glaukoma-akut|trauma-kimia|abrasi-kornea|benda-asing-kornea|trauma-bola|delirium|gaduh-gelisah|percobaan-bunuh-diri|^snm$|distonia|sepsis|meningitis|ensefalitis|tetanus|malaria-serebral|ensefalopati|spell-hipoksik|aspirasi|hiperemesis|abortus|korioamnionitis|ruptur-uteri|syok-obstetri|robekan-serviks|kejahatan-seksual|luka-tembak|barotrauma|trauma-suhu|toksikologi|pengguguran|pemeriksaan-jenazah|diagnosis-kematian|kematian-bayi|identifikasi-forensik|botulisme|esofagitis-korosif|kor-pulmonal-akut|iskemia-tungkai|trauma-vaskular|sjs-ten|angioedema|erupsi-obat|eritroderma|krisis-adrenal|tirotoksikosis|gangguan-elektrolit|krisis-miastenik|krisis-kolinergik|transeksi|kompresi-medula|kandung-kemih-neurogenik|hipoksia-janin|trauma-palpebra|laserasi|hifema|endoftalmitis|ulkus-kornea|kornea-lensa|hematoma-septum|vulnus-vulva|hematoma-vulva|torsi-ruptur|gea-hamil|ruptur-perineum|luka-bakar-ringan|benda-asing-hidung|benda-asing-telinga|benda-asing-konjungtiva|fraktur-kosta|sprain-strain|sinkop/;
/** Penyakit 3B yang dalam praktik datang ke poli (kronik / tidak akut). */
const POLI_3B = new Set(["ppok-stabil", "bronkiektasis", "bronkitis-kronis", "cushing", "insomnia", "ptsd", "tb-ekstraparu", "spondilitis-tb", "osteomielitis", "emfisema-paru", "prostatitis", "infeksi-cmv", "angina", "kandung-kemih-neurogenik", "batu-saluran-kemih"]);
const DEAD = new Set(["pemeriksaan-jenazah", "diagnosis-kematian", "kematian-bayi-forensik", "identifikasi-forensik"]);
const SHOCK_RE = /syok|henti|sepsis|hpp|perdarahan-gi|solusio|ruptur-uteri|ruptur-ginjal|ruptur-buli|hematotoraks|flail|trauma-vaskular|luka-bakar-berat|luka-tembak|anafilak|krisis-adrenal|syok-obstetri|ektopik/;
const HYPOX_RE = /gagal-napas|gawat-napas|ards|edema-paru|pneumotoraks|flail|aspirasi|croup|benda-asing-saluran|asma|ppok|status-epileptikus|\bkoma\b|tenggelam|asfiksia|hematotoraks|kor-pulmonal|emfisema-paru|abses-paru|spell-hipoksik|bronkiolitis|pneumonia|sars|flu-burung|hap-vap/;
const COMA_RE = /\bkoma\b|status-epileptikus|malaria-serebral|meningitis|ensefalitis|ensefalopati|hematoma-epidural|hematoma-subdural|perdarahan-intraserebral|\bsah\b|stroke|kad|hhs|delirium|fraktur-basis|eklamsia|keracunan-insektisida|henti/;

/* ------------------------------------------------------------------ penyesuaian kasus khusus */
const CC_OVR: Record<string, string> = {
	hnp: "Nyeri pinggang sejak 5 hari setelah mengangkat galon, menjalar ke tungkai kiri sampai betis",
	"fibrilasi-ventrikel": "Tiba-tiba tidak sadar dan tidak bernapas setelah mengeluh nyeri dada dan berdebar",
	"percobaan-bunuh-diri": "Diantar keluarga dengan luka sayat di pergelangan tangan kiri yang dibuat sendiri, tampak murung dan diam",
	"kejahatan-seksual": "Datang didampingi keluarga, melaporkan kekerasan seksual sekitar 6 jam yang lalu",
	"forensik-luka": "Luka-luka di wajah dan lengan setelah dipukuli, diantar polisi dengan surat permintaan visum",
	"luka-tembak": "Luka tembak di paha kanan sekitar 1 jam yang lalu, darah terus keluar dari luka",
	"barotrauma": "Nyeri sendi, kesemutan, dan sesak napas setelah menyelam dalam",
	"trauma-suhu": "Lemas, pusing, dan muntah setelah bekerja lama di bawah terik matahari",
	"asfiksia": "Sesak, suara serak, dan bekas cekikan di leher setelah diserang",
	"tenggelam": "Ditarik dari kolam setelah tenggelam ± 5 menit; batuk, sesak, dan muntah",
	"toksikologi-forensik": "Muntah, air liur banyak, dan berkeringat dingin; keluarga curiga diracun",
	"pengguguran-kandungan": "Perdarahan banyak dari jalan lahir dan nyeri perut setelah upaya menggugurkan kandungan",
	"henti-jantung": "Tiba-tiba tidak sadar dan tidak bernapas saat menunggu di ruang tunggu",
	"kehamilan-normal": "Kontrol kehamilan rutin, terlambat haid 4 bulan, tidak ada keluhan",
	"kb-nifas": "Ingin ber-KB 6 minggu setelah melahirkan, sedang menyusui",
	"tb-laten": "Tinggal serumah dengan pasien TB paru, ingin diperiksa walau tidak ada keluhan",
	"tb-mdr": "Batuk berdahak tidak membaik walau sudah minum obat TB 6 bulan",
	"dislipidemia": "Hasil cek kolesterol dari kantor tinggi, tidak ada keluhan",
	"prediabetes": "Gula darah puasa dari pemeriksaan kantor agak tinggi, tidak ada keluhan",
	"retensio-plasenta": "Plasenta belum lahir 30 menit setelah bayi lahir, disertai perdarahan",
	"koma": "Ditemukan tidak sadarkan diri di kamar dan tidak bisa dibangunkan",
	"hipertensi": "Sering sakit kepala tengkuk dan pusing; tekanan darah tinggi saat cek di apotek",
	"obesitas": "Ingin menurunkan berat badan, mudah lelah dan ngos-ngosan",
	"sindrom-metabolik": "Perut makin buncit, mudah lelah; ingin cek kesehatan",
};
interface DeadTpl { cc: string; age: [number, number]; sex: "L" | "P" | "any"; hx: Record<string, string>; pf: Record<string, string>; dx: string[]; edu: string[] }
const SIGNS = "Nadi karotis tidak teraba, bunyi jantung & napas tidak terdengar, pupil midriasis maksimal tanpa refleks cahaya.";
const DEAD_TPL: Record<string, DeadTpl> = {
	"diagnosis-kematian": {
		cc: "Lansia ditemukan keluarga tidak bergerak di tempat tidur pagi ini", age: [70, 84], sex: "any",
		hx: { onset: "Terakhir terlihat sehat pukul 21.00 tadi malam; pagi ini ditemukan tidak bergerak.", karakter: "Keluarga mendapati pasien tidak bernapas dan badan sudah dingin.", rpd: "Hipertensi dan gagal jantung, kontrol rutin.", obat: "Minum obat jantung & darah tinggi teratur." },
		pf: { kardio: SIGNS, kulit: "Lebam mayat di punggung yang tidak hilang pada penekanan, kaku mayat di seluruh tubuh, tidak tampak tanda kekerasan.", umum: "Tidak ada respons terhadap rangsang nyeri, suhu tubuh dingin." },
		dx: ["Kematian wajar — tanda pasti kematian (R96)", "Mati suri / henti jantung yang masih dapat diresusitasi (I46.9)", "Koma (R40.2)", "Hipoglikemia berat (E16.2)", "Syok kardiogenik (R57.0)"],
		edu: ["Tanda pasti kematian: lebam mayat, kaku mayat, penurunan suhu, pembusukan — bila ada, RJP tidak diindikasikan.", "Tanda tidak pasti (henti napas/sirkulasi, pupil midriasis) dapat terjadi pada mati suri — periksa berulang.", "Isi sertifikat kematian dengan rantai penyebab (Ia–Ic) & kode ICD-10; kematian tidak wajar dilaporkan ke penyidik."],
	},
	"pemeriksaan-jenazah": {
		cc: "Jenazah laki-laki dewasa dibawa polisi dengan surat permintaan visum (dugaan kekerasan)", age: [25, 45], sex: "L",
		hx: { onset: "Menurut penyidik ditemukan warga ± 3 jam yang lalu di pinggir jalan.", karakter: "Penyidik membawa surat permintaan visum et repertum jenazah (pemeriksaan luar).", sosial: "Diduga korban perkelahian; identitas sudah dikonfirmasi keluarga." },
		pf: { kardio: SIGNS, kulit: "Lebam mayat di punggung, kaku mayat di rahang & ekstremitas; memar di wajah dan luka robek 4 cm di kepala belakang.", umum: "Tidak ada tanda kehidupan." },
		dx: ["Pemeriksaan jenazah — kematian tidak wajar dengan tanda kekerasan (R99)", "Kematian wajar akibat penyakit (R96)", "Mati suri / henti jantung yang masih dapat diresusitasi (I46.9)", "Cedera kepala berat pada korban hidup (S06.9)", "Syok hipovolemik (R57.1)"],
		edu: ["Pemeriksaan jenazah forensik hanya berdasarkan surat permintaan tertulis penyidik (KUHAP).", "Dokumentasikan identitas, tanda kematian, perkiraan waktu kematian, dan semua luka secara rinci untuk visum et repertum.", "Penentuan sebab kematian pasti memerlukan otopsi dalam — sarankan bila ada indikasi."],
	},
	"kematian-bayi-forensik": {
		cc: "Jenazah bayi baru lahir ditemukan warga, dibawa polisi untuk pemeriksaan", age: [0, 0], sex: "any",
		hx: { onset: "Ditemukan ± 2 jam yang lalu terbungkus kain di dekat sungai.", karakter: "Penyidik meminta pemeriksaan jenazah bayi (dugaan pembunuhan anak sendiri).", sosial: "Ibu dan riwayat persalinan belum diketahui." },
		pf: { kardio: SIGNS, kulit: "Lebam mayat (+), kaku mayat (+); tali pusat terpotong tidak rata, verniks kaseosa (+).", umum: "Panjang badan 48 cm, berat 2.900 g — cukup bulan & viabel." },
		dx: ["Kematian bayi — pemeriksaan forensik dugaan infantisida (P95 / Y06–Y07)", "Lahir mati / stillbirth (P95)", "Sindrom kematian bayi mendadak / SIDS (R95)", "Asfiksia neonatorum (P21.9)", "Sepsis neonatorum (P36.9)"],
		edu: ["Tentukan viabilitas, usia kehamilan, lahir hidup atau mati (uji apung paru), tanda perawatan, dan sebab kematian.", "Hasil pemeriksaan dituangkan dalam visum et repertum atas permintaan penyidik.", "Rujuk ke dokter spesialis forensik untuk otopsi lengkap."],
	},
	"identifikasi-forensik": {
		cc: "Jenazah tanpa identitas korban kecelakaan dibawa ke IGD; keluarga belum diketahui", age: [30, 50], sex: "any",
		hx: { onset: "Korban kecelakaan lalu lintas ± 5 jam yang lalu, meninggal di tempat.", karakter: "Tidak ada kartu identitas; polisi meminta bantuan identifikasi.", sosial: "Laporan orang hilang sedang dicocokkan oleh penyidik." },
		pf: { kardio: SIGNS, kulit: "Lebam & kaku mayat (+); tato di lengan kanan, bekas operasi di perut, luka lecet multipel.", umum: "Ciri fisik: tinggi badan ± 165 cm, gigi geraham kiri bawah ditambal." },
		dx: ["Identifikasi jenazah tak dikenal — data primer & sekunder (Z04.8)", "Kematian wajar akibat penyakit (R96)", "Mati suri / henti jantung yang masih dapat diresusitasi (I46.9)", "Cedera multipel pada korban hidup (T07)", "Syok hipovolemik (R57.1)"],
		edu: ["Identifikasi primer: sidik jari, gigi (odontologi), DNA; sekunder: medis (tato, bekas operasi), properti.", "Catat semua ciri, foto, dan simpan sampel sesuai prosedur DVI (post-mortem vs ante-mortem).", "Serahkan jenazah ke kamar jenazah & koordinasi dengan tim DVI/penyidik."],
	},
};

/* ------------------------------------------------------------------ pembuat kasus */
function buildCase(d: Disease, used: Set<string>): PclCase | null {
	const lv = LV_OF(d); if (!lv) return null;
	const R = rng(hash(d.id));
	const mask = masker(d);
	const P = patientOf(d);
	const dead = DEAD.has(d.id);
	if (dead && DEAD_TPL[d.id]) { P.age = DEAD_TPL[d.id].age; P.sex = DEAD_TPL[d.id].sex; P.child = P.age[1] < 12; P.neo = P.age[1] === 0 || undefined; }
	const unit: "poli" | "igd" = dead ? "igd" : lv === "3B" ? (POLI_3B.has(d.id) ? "poli" : "igd") : IGD_RE.test(d.id) ? "igd" : "poli";
	const all = (d.name + " " + d.klinis.join(" ") + " " + d.pf.join(" ")).toLowerCase();
	const fever = d.klinis.flatMap(clausesOf).some((c) => !/^(?:tanda bahaya|komplikasi|fase pemulihan)/i.test(c) && !!posMatch(c, /demam|febris|subfebris/i));
	const shock = SHOCK_RE.test(d.id);
	const hypox = HYPOX_RE.test(d.id) || (unit === "igd" && /sesak|takipnea|sianosis|gawat napas/.test(all));
	const coma = COMA_RE.test(d.id) || /penurunan kesadaran|\bkoma\b/.test(all);

	/* keluhan utama */
	const labels = new Map<string, string>();
	const klAll = d.klinis.flatMap((x) => clauses(x)).map((x) => {
		const m = /^([A-Za-z0-9][^:]{0,30}):\s+/.exec(x);
		const y = m ? cap(x.slice(m[0].length)) : x;
		if (m) labels.set(y, m[1].toLowerCase());
		return cap(y.replace(/^(dapat disertai|dapat berupa|dapat|bisa|sering|umumnya|biasanya|kadang)\s+/i, ""));
	});
	const k0 = klAll.find((x) => SYMPTOM_RE.test(x) && !NOT_CC_RE.test(x)) ?? klAll.find((x) => !NOT_CC_RE.test(x)) ?? d.klinis[0] ?? d.def;
	const lab0 = labels.get(k0) ?? labels.get(cap(k0)) ?? "";
	if (P.sex === "any" && /^(pria|laki)/.test(lab0)) P.sex = "L";
	if (P.sex === "any" && /^(wanita|perempuan)/.test(lab0)) P.sex = "P";
	if (/^(anak|bayi|balita)/.test(lab0) && !P.child) { P.age = /bayi/.test(lab0) ? [0, 1] : [3, 10]; P.child = true; }
	let cc = CC_OVR[d.id] ?? short(noParens(mask(k0)), 130);
	const DT = dead ? DEAD_TPL[d.id] : undefined;
	if (DT) cc = DT.cc;
	cc = cap(cc.replace(/\.$/, ""));
	// keluhan yang menyebut jenis kelamin → samakan identitas pasien
	if (P.sex === "any" && /^(wanita|perempuan|ibu)\b/i.test(cc)) P.sex = "P";
	if (P.sex === "any" && /^(pria|laki-laki|laki)\b/i.test(cc)) P.sex = "L";

	/* anamnesis */
	const hx: Record<string, [string, number]> = {};
	const put = (k: string, txt: string, key: number) => {
		if (!txt) return;
		const t = endDot(cap(short(mask(noParens(txt)), 160)));
		if (hx[k]) { if (hx[k][0].length < 220 && !hx[k][0].includes(t)) hx[k] = [hx[k][0] + " " + t, Math.max(hx[k][1], key)]; }
		else hx[k] = [t, key];
	};
	const kl = [k0, ...klAll.filter((x) => x !== k0 && !NOT_CC_RE.test(x))].slice(0, 8);
	const acute = /akut|mendadak|tiba-tiba|jam|menit/.test((d.name + " " + kl.join(" ")).toLowerCase()) && !/kronik|kronis|menahun/.test(d.name.toLowerCase());
	const chronic = /kronik|kronis|menahun|bulan|tahun|berulang|progresif|perlahan/.test((d.name + " " + kl.slice(0, 2).join(" ")).toLowerCase());
	const psy = d.sys === "psikiatri";
	const psyAcute = /psikotik-akut|delirium|gaduh-gelisah|percobaan-bunuh-diri|acute-stress|distonia-akut|\bsnm\b|panik/.test(d.id);
	if (DT) { for (const [k, v] of Object.entries(DT.hx)) hx[k] = [v, 1]; }
	else {
	put("onset", unit === "igd" && acute ? "Mendadak, sejak sekitar 1–3 jam sebelum datang." : chronic || (psy && !psyAcute) ? "Sudah berlangsung berminggu-minggu sampai berbulan-bulan, makin lama makin mengganggu." : acute ? "Mendadak, sejak 1–2 hari ini." : "Sejak sekitar 3–5 hari yang lalu.", 1);
	put("karakter", kl[0] ?? k0, 1);
	let keys = 0;
	for (const c of kl.slice(1)) {
		let k = /^(diperberat|dipicu|memberat|membaik|berkurang|hilang|reda|timbul saat|muncul saat|memburuk)/i.test(c) ? "pencetus" : psy ? "psikis" : firstRule(HX_RULES, c);
		if (k === "obgyn" && P.sex === "L") k = "";
		if (!k) k = hx.karakter && hx.karakter[0].length < 160 ? "karakter" : "";
		if (!k) continue;
		const key = k === "karakter" || keys < 3 ? 1 : 0;
		if (k !== "karakter" && !hx[k]) keys++;
		put(k, c, key);
	}
	const risk = [...d.epi, ...d.etio].flatMap((x) => clauses(x));
	const usedR = new Set<string>();
	const pickR = (re: RegExp) => { const x = risk.find((y) => !usedR.has(y) && re.test(y)); if (x) usedR.add(x); return x; };
	const fam = pickR(/keluarga|genetik|herediter|familial|serumah|diturunkan/i);
	if (fam) put("keluarga", fam, 0);
	const so = pickR(/seksual|pasangan|perjalanan|endemis|gigitan|hewan|kontak|asrama|penjara|petani|nelayan|buruh|tinggal di|merokok|rokok|alkohol|pekerjaan|sanitasi|higiene|lingkungan/i);
	if (so) put("sosial", so, /seksual|endemis|gigitan|hewan|perjalanan|kontak/i.test(so) ? 1 : 0);
	const rf = pickR(/riwayat|diabetes|\bDM\b|hipertensi|imunokompromais|\bHIV\b|imunosupresi|steroid jangka|penyakit (?:jantung|ginjal|hati|paru)|keganasan|faktor risiko/i);
	if (rf) put("rpd", rf, 0);
	}

	/* tanda vital */
	let sys = 120, dia = 80, hr = 82, rr = 18, temp = 36.7, spo = 98;
	if (P.child) { hr = 104; rr = 24; temp = 36.8; }
	if (P.neo) { hr = 140; rr = 48; }
	if (fever) { const kl = d.klinis.join(" ").toLowerCase(); temp = /subfebris|demam ringan|tidak tinggi|sumer/.test(kl) ? 37.9 : /demam tinggi|> ?39|≥ ?39|hiperpireksia/.test(kl) ? 39.4 : 38.4; hr += temp >= 38.4 ? 16 : 8; }
	if (/hipertensi|krisis-ht|preeklamsia|eklamsia|ensefalopati-hipertensi/.test(d.id)) { sys = /krisis|eklamsia|ensefalopati/.test(d.id) ? 196 : /preeklamsia/.test(d.id) ? 158 : 164; dia = /krisis|eklamsia|ensefalopati/.test(d.id) ? 122 : 102; }
	if (/stroke|perdarahan-intraserebral|\bsah\b/.test(d.id)) { sys = 182; dia = 104; }
	if (shock) { sys = 82; dia = 50; hr = 128; rr = 26; spo = Math.min(spo, 95); }
	if (hypox) { rr = P.child ? 46 : 30; spo = /gagal-napas|ards|edema-paru|tenggelam|asfiksia|spell/.test(d.id) ? 86 : 92; hr = Math.max(hr, 112); }
	if (/takikardia|fibrilasi-atrium|flutter|tirotoksikosis|hipertiroid/.test(d.id)) hr = 148;
	if (/bradikardia/.test(d.id)) hr = 42;
	if (/anemia|talasemia/.test(d.id)) hr = Math.max(hr, 104);
	if (/dehidrasi|diare-akut|disentri|kolera|hiperemesis|kad|hhs/.test(d.id)) { hr = Math.max(hr, 112); sys = Math.min(sys, 100); dia = Math.min(dia, 64); }
	// henti jantung (VF/henti jantung-paru): nadi tidak teraba, napas tidak efektif — kasus resusitasi, bukan jenazah
	const arrest = !dead && /^henti-jantung$|^fibrilasi-ventrikel$/.test(d.id);
	if (dead) { sys = 0; dia = 0; hr = 0; rr = 0; temp = 29.5; spo = 0; }
	if (arrest) { sys = 0; dia = 0; hr = 0; rr = 0; temp = 36.4; spo = 0; }
	const td = dead || arrest ? "tidak terukur" : P.child && !P.neo ? (shock ? "70/40" : "—") : P.neo ? "—" : `${sys}/${dia}`;
	const ttv: [string, number, number, number, number] = [td, hr, rr, Math.round(temp * 10) / 10, spo];

	/* pemeriksaan fisik */
	const pf: Record<string, [string, number]> = {};
	const pfMod = new Set(d.pfMod.map((m) => (m === "paru" ? "respirasi" : m === "obgyn" ? (P.preg ? "obstetri" : "genital") : m === "ekstremitas" ? "muskulo" : m)));
	const fixMod = (m: string) => (m === "anak" && !P.child ? "umum" : m === "obstetri" && !P.preg ? "genital" : m);
	for (const f of d.pf.flatMap((x) => clauses(x)).slice(0, 9)) {
		let m = fixMod(firstRule(PF_RULES, f) || [...pfMod][0] || "umum");
		if (!m) m = "umum";
		const t = endDot(cap(short(mask(f), 170)));
		if (pf[m]) { if (pf[m][0].length < 260) pf[m] = [pf[m][0] + " " + t, pf[m][1]]; }
		else pf[m] = [t, 0];
	}
	let pk = 0;
	for (const m of Object.keys(pf)) if (pfMod.has(m) && m !== "umum") { pf[m][1] = 1; pk++; }
	if (!pk) { const m = Object.keys(pf).find((x) => x !== "umum") ?? Object.keys(pf)[0]; if (m) pf[m][1] = 1; }
	if (psy) { if (!pf.mental) pf.mental = ["Status mental abnormal sesuai keluhan (afek, proses & isi pikir, persepsi, tilikan).", 1]; pf.mental[1] = 1; }
	if (DT) { for (const k of Object.keys(pf)) delete pf[k]; for (const [k, v] of Object.entries(DT.pf)) pf[k] = [v, 1]; }
	if (unit === "igd" && coma && !pf.gcs) pf.gcs = [shock || /koma|henti/.test(d.id) ? "GCS E1V2M4 = 7, pupil isokor lambat." : "GCS E3V4M5 = 12, pupil isokor, refleks cahaya +/+.", 1];

	/* penunjang */
	const tests: Record<string, [string, number]> = {};
	let need = 0;
	const mention = new Map<string, { req: boolean; find: string }>();
	const tsrc = [...(d.lab ?? []), ...d.dx, ...(d.sub ?? []), ...d.klinis, ...d.pf];
	tsrc.forEach((line, li) => {
		const diag = li < (d.lab ?? []).length + d.dx.length;
		for (const cl of clauses(line)) {
			let ids = allRules(TEST_RULES, cl).filter((t, _i, a) => !(t === "ct_lain" && a.includes("ct_kepala")) && !(t === "usg_abd" && a.includes("usg_obs")) && !(t === "tcm" && a.includes("bta_kulit")));
			if (!ids.length) continue;
			if (!diag) ids = ids.filter((t) => mention.has(t));
			const bare = noParens(cl);
			const opt = OPTIONAL_RE.test(bare);
			const alt = /\batau\b/.test(bare) && ids.length > 1;
			ids.forEach((t, i) => {
				const m = mention.get(t) ?? { req: false, find: "" };
				if (diag && !opt && !(alt && i > 0)) m.req = true;
				if (!m.find && ids.length === 1 && FINDING_RE.test(bare) && !OPTIONAL_RE.test(bare)) m.find = short(mask(bare), 170);
				mention.set(t, m);
			});
		}
	});
	for (const [t, m] of mention) {
		const nd = m.req && need < 3 && !["mri", "endoskopi", "echo", "biopsi"].includes(t) && (t !== "hcg" || !!P.preg || /ektopik|abortus|amenore/.test(d.id)) ? 1 : 0;
		if (nd) need++;
		const tpl = testResult(t, d.id + " " + d.name.toLowerCase());
		tests[t] = [tpl ?? (t === "hcg" ? "" : m.find ? endDot(cap(m.find)) : nd ? "Abnormal — sesuai kecurigaan klinis (lihat pembahasan kasus)." : ""), nd];
	}
	if (dead) for (const k of Object.keys(tests)) delete tests[k];

	/* diagnosis & banding */
	const icd = (d.icd ?? "").trim();
	const correct = DT ? DT.dx[0] : icd ? `${d.name} (${icd})` : d.name;
	const opts: string[] = DT ? DT.dx.slice(1) : []; const dxLinks: Record<string, string> = {};
	const seen = new Set([noParens(d.name).toLowerCase()]);
	for (const raw of DT ? [] : d.ddx) {
		const nm = cap(noParens(raw).split(/,\s|;\s/)[0].replace(/\.$/, "").trim());
		if (!nm || nm.length < 4 || seen.has(nm.toLowerCase())) continue;
		seen.add(nm.toLowerCase());
		const md = findDisease(nm, d.id);
		const s = md && md.icd ? `${nm} (${md.icd.trim()})` : nm;
		if (md) dxLinks[s] = md.id;
		opts.push(s);
		if (opts.length >= 4) break;
	}
	if (opts.length < 4) {
		const pool = DISEASES.filter((x) => x.sys === d.sys && x.id !== d.id && LV_OF(x) && !seen.has(noParens(x.name).toLowerCase()));
		while (opts.length < 4 && pool.length) {
			const x = pool.splice(Math.floor(R() * pool.length), 1)[0];
			const s = x.icd ? `${x.name} (${x.icd.trim()})` : x.name;
			seen.add(noParens(x.name).toLowerCase()); dxLinks[s] = x.id; opts.push(s);
		}
	}

	/* terapi obat */
	const groups = d.rx ?? [];
	const g = (P.child ? groups.find((r) => r.who === "anak") : groups.find((r) => r.who === "dewasa")) ?? groups[0];
	const items = (g?.items ?? []).filter((it) => it.d && DRUG.has(it.d));
	const rxNeed: (string | string[])[] = []; const keep = new Set<string>();
	const alts = (id: string) => {
		const me = DRUG.get(id); const wide = me && ["antibiotik", "antiinfeksi", "analgesik"].includes(me.cat);
		const a = [id, ...d.drugs.filter((x) => x !== id && DRUG.has(x) && (DRUG.get(x)?.cls === me?.cls || (wide && DRUG.get(x)?.cat === me?.cat)))];
		return [...new Set(a)].slice(0, 6);
	};
	if (!dead) for (const it of items.slice(0, 2)) { const a = alts(it.d as string); a.forEach((x) => keep.add(x)); rxNeed.push(a.length > 1 ? a : a[0]); }
	const rxOk = dead ? [] : [...new Set([...items.slice(2).map((it) => it.d as string), ...d.drugs.filter((x) => DRUG.has(x))])].filter((x) => !keep.has(x));
	rxOk.forEach((x) => keep.add(x));
	if (!dead && (fever || /nyeri|sakit/.test(all)) && !keep.has("paracetamol") && DRUG.has("paracetamol")) { rxOk.push("paracetamol"); keep.add("paracetamol"); }
	const bad: Record<string, string> = {};
	const addBad = (id: string, why: string) => { if (DRUG.has(id) && !keep.has(id) && !bad[id]) bad[id] = why; };
	const nm = (d.id + " " + d.name).toLowerCase();
	if (dead) for (const x of ["epinefrin", "paracetamol", "rl", "nacl", "seftriakson"]) addBad(x, "Pasien sudah meninggal — tidak ada indikasi terapi; lakukan prosedur medikolegal.");
	if (/dengue|dbd|leptospir|perdarahan|hemofilia|\bitp\b|trombositopeni|hpp|solusio/.test(nm)) for (const x of NSAID) addBad(x, "OAINS/aspirin meningkatkan risiko perdarahan.");
	if (/ulkus-peptikum|perdarahan-gi|dispepsia|gerd|gastritis|esofagitis/.test(nm)) for (const x of NSAID) addBad(x, "OAINS memperberat lesi mukosa saluran cerna.");
	if (/asma|ppok|bronkospasme|bronkiolitis/.test(nm)) for (const x of BETA_NS) addBad(x, "Penyekat beta nonselektif memicu bronkospasme.");
	if (/gagal-jantung|edema-paru/.test(nm)) for (const x of NSAID) addBad(x, "OAINS menahan cairan dan memperburuk gagal jantung.");
	if (/ckd|\baki\b|nefrotik|\bgna\b|gn-kronik/.test(nm)) for (const x of NSAID) addBad(x, "OAINS nefrotoksik pada gangguan ginjal.");
	if (/kejang|epilepsi/.test(nm)) addBad("tramadol", "Tramadol menurunkan ambang kejang.");
	if (P.age[1] < 16) addBad("aspirin", "Aspirin pada anak/remaja berisiko sindrom Reye.");
	if (P.age[1] < 18) for (const x of FQ) addBad(x, "Fluorokuinolon dihindari pada anak (risiko artropati).");
	if (P.age[1] < 8) addBad("doksisiklin", "Tetrasiklin pada anak < 8 tahun mewarnai gigi dan mengganggu tulang.");
	if (P.child && /diare|disentri|gea/.test(nm)) addBad("loperamid", "Antimotilitas tidak dianjurkan pada diare anak.");
	if (P.preg) { for (const x of PREG_CI) addBad(x, "Kontraindikasi pada kehamilan: " + short(DRUG.get(x)?.preg ?? "", 90)); for (const x of NSAID) addBad(x, "Hindari OAINS pada kehamilan (terutama ≥ 20 minggu)."); }
	if (/glaukoma/.test(nm)) for (const x of DRUGS.filter((y) => y.tags.includes("antikolinergik")).map((y) => y.id)) addBad(x, "Antikolinergik dapat memicu/memperberat glaukoma sudut tertutup.");
	if (/\bbph\b|retensi/.test(nm)) for (const x of DRUGS.filter((y) => y.tags.includes("antikolinergik")).map((y) => y.id)) addBad(x, "Antikolinergik memperberat retensi urin.");
	if (/miastenia/.test(nm)) for (const x of DRUGS.filter((y) => y.tags.includes("aminoglikosida") || /aminoglikosida/i.test(y.cls)).map((y) => y.id)) addBad(x, "Aminoglikosida memperberat kelemahan miastenia.");

	/* tindakan */
	const txNeed: (string | string[])[] = []; const txOk: string[] = [];
	for (const cl of [...d.farm, ...d.non].flatMap((x) => clauses(x))) {
		const opt = OPTIONAL_RE.test(noParens(cl));
		for (const t of allRules(TX_RULES, cl)) {
			if (txNeed.includes(t) || txOk.includes(t)) continue;
			if (!opt && txNeed.length < 2 && !["konseling", "visum", "monitor", "puasa", "posisi"].includes(t)) txNeed.push(t); else txOk.push(t);
		}
	}
	if (unit === "igd" && !dead) {
		if (shock && !txNeed.includes("iv")) txNeed.unshift("iv");
		if (hypox && !txNeed.includes("o2")) txNeed.unshift("o2");
		for (const t of ["monitor", "iv", "o2"]) if (!txNeed.includes(t) && !txOk.includes(t)) txOk.push(t);
	}
	if (d.sys === "psikiatri" && !txNeed.includes("konseling")) txNeed.push("konseling");
	if (d.sys === "forensik" && !dead && !txNeed.includes("visum")) txNeed.push("visum");
	if (dead) { txNeed.length = 0; txNeed.push("visum"); }
	const txBad: Record<string, string> = {};
	if (dead) txBad.rjp = "Tanda pasti kematian sudah ada (lebam & kaku mayat) — RJP tidak diindikasikan.";
	if (/apendisitis|peritonitis|ileus|perforasi|intususepsi/.test(d.id)) txBad.injeksi = "Hindari injeksi pencahar/obat yang menyamarkan gejala akut abdomen tanpa indikasi.";
	if (txNeed.length > 3) txNeed.length = 3;

	/* disposisi */
	let dispo: string | Record<number, string>;
	let dispoOk: string[] | Record<number, string[]> | undefined;
	let inap: PclCase["inap"];
	const rj = d.rujuk?.[0] ? short(noParens(d.rujuk[0]), 150) : "";
	let why: string;
	if (dead) { dispo = "jenazah"; why = "Pasien meninggal: periksa tanda pasti kematian, catat temuan, buat surat keterangan kematian/visum sesuai prosedur medikolegal."; }
	else if (lv === "4A") {
		if (unit === "igd" && (shock || hypox || coma)) { dispo = { 0: "rujuk", 1: "inap", 2: "inap" }; dispoOk = { 0: ["rujuk"], 1: ["rujuk"], 2: [] }; inap = { days: 2, course: ["Hari 1: keluhan membaik sebagian, tanda vital membaik dengan terapi.", "Hari 2: klinis stabil, toleransi makan baik — layak pulang dengan edukasi & kontrol."] }; }
		else { dispo = "pulang"; if (unit === "igd") dispoOk = { 1: ["inap"], 2: ["inap"] }; inap = { days: 2, course: ["Hari 1: observasi, keluhan berkurang.", "Hari 2: klinis baik — layak pulang."] }; }
		why = "SKDI 4A — diagnosis & tata laksana tuntas di layanan primer." + (rj ? " Rujuk bila: " + rj.replace(/^rujuk( bila)?:?\s*/i, "") : "");
	} else if (lv === "3A") { dispo = "rujuk"; why = "SKDI 3A — tegakkan diagnosis klinis, beri terapi pendahuluan, lalu rujuk (bukan kegawatan)." + (rj ? " " + endDot(cap(rj)) : ""); }
	else { dispo = "rujuk"; dispoOk = { 2: ["inap"] }; why = "SKDI 3B — stabilisasi & terapi awal kegawatan, lalu rujuk segera." + (rj ? " " + endDot(cap(rj)) : ""); }

	if (d.id === "persalinan-normal") { dispo = "inap"; dispoOk = ["pulang"]; inap = { days: 1, course: ["Hari 1 nifas: kontraksi uterus baik, perdarahan normal, bayi menyusu — layak pulang dengan edukasi nifas & KB."] }; why = "Persalinan normal ditolong di fasilitas (APN) lalu observasi nifas minimal 6–24 jam; rujuk bila ada penyulit."; }

	/* triase & ABCDE */
	let triase: Tri | undefined; let abcde: Record<string, string> | undefined;
	if (unit === "igd") {
		triase = dead ? "hijau" : arrest ? "merah" : /persalinan|kpd|preterm|distosia/.test(d.id) ? "kuning" : shock || coma || spo < 90 || /henti|status-epileptikus|eklamsia|anafilak|tenggelam|asfiksia/.test(d.id) ? "merah" : lv === "3B" || hypox ? "kuning" : "hijau";
		abcde = dead ? { a: "Tidak ada usaha napas.", b: "Tidak ada gerak napas, suara napas tidak terdengar.", c: "Nadi karotis tidak teraba, akral dingin.", d: "Tidak ada respons, pupil midriasis maksimal tanpa refleks.", e: "Lebam & kaku mayat (+)." } : arrest ? {
			a: "Tidak ada respons, napas megap-megap (gasping) — bukan napas efektif.",
			b: "Tidak ada gerak napas efektif, SpO₂ tidak terbaca.",
			c: `Nadi karotis tidak teraba ≤ 10 detik — HENTI JANTUNG. Monitor: ${/fibrilasi-ventrikel/.test(d.id) ? "fibrilasi ventrikel (shockable)" : "irama henti jantung — nilai shockable/non-shockable"}. Mulai RJP 30:2 & minta defibrilator.`,
			d: "Tidak sadar (GCS 3), pupil masih bereaksi lambat.",
			e: "Tidak tampak jejas. Kolaps disaksikan keluarga < 5 menit yang lalu.",
		} : {
			a: /croup|benda-asing-saluran|angioedema|anafilak|aspirasi|trauma-kimia-mata/.test(d.id) ? "Stridor/ancaman sumbatan jalan napas — perlu pengamanan segera." : coma ? "Snoring, perlu manuver jalan napas." : "Paten, pasien dapat bicara.",
			b: `RR ${rr}x/menit, SpO₂ ${spo}%${hypox ? ", retraksi & napas cuping hidung" : ", gerak napas simetris"}.`,
			c: `Nadi ${hr}x/menit, TD ${td} mmHg, CRT ${shock ? "> 3 detik, akral dingin" : "< 2 detik, akral hangat"}.`,
			d: coma ? "Penurunan kesadaran (GCS < 13), periksa GDS & pupil." : "Sadar (GCS 15), GDS dalam batas normal.",
			e: `Suhu ${String(ttv[3]).replace(".", ",")}°C${/luka|vulnus|bakar|trauma|fraktur/.test(d.id) ? ", tampak jejas/luka — periksa menyeluruh" : ""}.`,
		};
	}

	/* edukasi & resep MedPro */
	const edu = DT ? DT.edu : [d.dx[0] && "Diagnosis: " + short(d.dx[0], 170), d.farm[0] && "Terapi: " + short(d.farm[0], 170), lv !== "4A" && d.rujuk?.[0] ? "Rujukan: " + short(d.rujuk[0], 160) : d.edu[0] && "Edukasi: " + short(d.edu[0], 160), d.komp?.[0] && "Waspadai: " + short(d.komp[0], 140)].filter((x): x is string => !!x).map(endDot);
	const rxMp: [string, string, string?][] = (g?.items ?? []).slice(0, 6).map((it) => [it.r, it.s, it.d]);

	/* ikon & tampilan */
	const icon = dead ? "clip" : /luka|vulnus|trauma|fraktur|dislokasi|bakar|tembak|ruptur/.test(d.id) ? "wound" : d.sys === "respirasi" ? "lungs" : d.sys === "gi" ? "stomach" : d.sys === "kardio" ? "heart" : d.sys === "saraf" || d.sys === "psikiatri" ? "brain" : d.sys === "kulit" ? "rash" : d.sys === "muskulo" ? "bone" : d.sys === "indra" ? (/mata|konjung|kornea|palpebra|lensa|glaukoma|katarak|uveitis|refraksi|presbiopia|hordeolum|kalazion|pterigium|blefar|ptosis|trikiasis|sklera|hifema|xeroft|diplopia|dakrio|lakrimal|lagoft|epikant|ektropion|afakia|anisometropia|endoftal|hipopion/.test(d.id) ? "eye" : "ear") : fever ? "thermo" : "drop";
	const sick = dead ? "tired" : /keracunan|racun|toksik/.test(d.id) ? "poison" : fever ? (d.sys === "respirasi" ? "flu" : "fever") : shock || /anemia|lemas|dehidrasi|lelah|letih|pucat/.test(all) ? "tired" : "";

	const id = "mp:" + d.id;
	if (used.has(id)) return null;
	used.add(id);
	return {
		id, mp: d.id, name: d.name, icd: icd || "—", skdi: lv, lv, skd: SKD.get(d.id) ?? "", sys: d.sys, gen: true,
		unit, tier: unit === "igd" ? 1 : 0, w: 1, icon, sick, sling: /fraktur-klavikula|dislokasi/.test(d.id) || undefined, dead: dead || undefined,
		pt: { age: P.age, sex: P.sex, preg: P.preg, neo: P.neo }, cc, triase, abcde, hx, ttv, pf, tests,
		dx: [correct, ...opts], dxLinks,
		rx: { need: rxNeed, ok: rxOk, bad }, tx: { need: txNeed, ok: txOk.filter((x) => !txNeed.includes(x)), bad: txBad },
		dispo, dispoOk, dispoWhy: why, inap, edu, rxLabel: g ? `${g.label} (${g.who})` : "", rxMp,
	};
}

let CACHE: PclCase[] | null = null;
/** Semua kasus otomatis (SKDI 4A/3A/3B), kecuali penyakit yang sudah punya kasus kurasi. */
export function generateCases(skipMp: Iterable<string>): PclCase[] {
	if (CACHE) return CACHE;
	const skip = new Set(skipMp); const used = new Set<string>(); const out: PclCase[] = [];
	for (const d of DISEASES) {
		if (skip.has(d.id)) continue;
		try { const c = buildCase(d, used); if (c) out.push(c); } catch (e) { console.error("[Pixel Clinic] gagal membuat kasus", d.id, e); }
	}
	CACHE = out;
	return out;
}
/** Jumlah penyakit SKDI 4A/3A/3B di database MedPro (untuk statistik cakupan). */
export const skdiTotals = () => { const t = { "4A": 0, "3A": 0, "3B": 0 } as Record<string, number>; for (const d of DISEASES) { const l = LV_OF(d); if (l) t[l]++; } return t; };
export const levelOf = (d: Disease) => LV_OF(d);
export const skdOf = (id: string) => SKD.get(id) ?? "";
