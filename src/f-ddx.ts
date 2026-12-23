/**
 * MedPro 3.11 — Penalaran diagnosis banding (dirombak, lebih interaktif & tersambung).
 * Alur: (1) konteks pasien & keluhan utama (bisa diambil langsung dari pasien IGD/Poli), (2) gejala & temuan — ketuk sekali
 * = ADA, dua kali = TIDAK ADA (temuan negatif menurunkan penyakit yang khas memilikinya), (3) hasil berperingkat dengan
 * "jangan sampai terlewat" (kegawatan SKDI 3B), pertanyaan pembeda otomatis (Ya/Tidak) untuk mempersempit, bandingkan
 * 2–3 penyakit berdampingan, singkirkan, pilih diagnosis kerja → kirim ke CPPT, resep, atau pasien IGD/Poli, simpan kasus.
 * Pembobotan IDF: gejala yang spesifik bernilai lebih tinggi. Alat bantu penalaran — bukan pengganti penilaian klinis.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { endemicIds } from "./dz-extra";
import { DISEASES, Disease, LEVELS } from "./med-dis";
import { openDisease } from "./medis3";
import { nrm, sysColor } from "./med-ui";
import { SKDI_SYS } from "./med-skdi";
import { copy, store } from "./kit";
import { play } from "./sound";
import { cpptPrefill } from "./med-cppt";
import { rxFromVisit } from "./rx-pro";
import { ageText, ageYears, ks, ptOf, POLI_NAME, sv, Visit, logEv } from "./klinik";

export interface Sym { id: string; l: string; g: string; re: RegExp }
const S = (id: string, l: string, g: string, re: RegExp): Sym => ({ id, l, g, re });
export const SYMS: Sym[] = [
	S("demam", "Demam", "Umum", /demam|febris|pireksia|suhu (tubuh )?(naik|tinggi)/), S("demam_lama", "Demam > 7 hari / berkepanjangan", "Umum", /demam (lama|berkepanjangan|> ?7|lebih dari (1|satu) minggu|naik.?turun|intermiten|remiten)|demam.{0,30}minggu/), S("menggigil", "Menggigil", "Umum", /menggigil|rigor/),
	S("lemas", "Lemas / lelah", "Umum", /lemas|lemah|lelah|fatigue|malaise|lesu/), S("bb_turun", "Berat badan turun", "Umum", /(berat badan|bb) (turun|menurun|berkurang)|penurunan (berat|bb)|kaheksia/), S("keringat_malam", "Keringat malam", "Umum", /keringat malam/), S("nafsu_makan", "Nafsu makan turun", "Umum", /(nafsu|selera) makan (turun|menurun|berkurang|hilang)|anoreksia/),
	S("pucat", "Pucat / anemia", "Umum", /pucat|anemi/), S("ikterus", "Ikterus (kuning)", "Umum", /ikterus|kuning|jaundice|ikterik/), S("edema", "Edema / bengkak tungkai", "Umum", /edema|bengkak (tungkai|kaki|wajah|kelopak)|pitting/), S("limfadenopati", "Pembesaran kelenjar getah bening", "Umum", /limfadenopati|(pembesaran|benjolan) kelenjar getah bening|kgb membesar/), S("ruam", "Ruam / bercak kulit", "Kulit", /ruam|eksantem|makula|papul|bercak (merah|kemerahan)|erupsi/), S("gatal", "Gatal", "Kulit", /gatal|pruritus/), S("perdarahan_kulit", "Petekie / perdarahan kulit", "Kulit", /petekie|purpura|ekimosis|perdarahan (kulit|spontan)|uji (tourniquet|rumple)|bintik(-bintik)? (merah|perdarahan)|bintik merah/), S("vesikel", "Vesikel / lepuh", "Kulit", /vesikel|lepuh|bula/), S("benjolan", "Benjolan / massa", "Umum", /benjolan|massa (teraba|padat)|nodul/),
	S("sakit_kepala", "Nyeri kepala", "Saraf", /nyeri kepala|sakit kepala|sefalgia|cephalgia/), S("kaku_kuduk", "Kaku kuduk / rangsang meningeal", "Saraf", /kaku kuduk|rangsang meningeal|kernig|brudzinski/), S("penurunan_kesadaran", "Penurunan kesadaran", "Saraf", /penurunan kesadaran|somnolen|sopor|koma\b|gcs (turun|menurun|rendah)|delirium|bingung/), S("kejang", "Kejang", "Saraf", /kejang|konvulsi|bangkitan/), S("kelemahan", "Kelemahan anggota gerak (paresis)", "Saraf", /hemiparesis|paresis|plegi|kelemahan (anggota gerak|separuh|sesisi|tungkai|lengan)|lumpuh/), S("vertigo", "Vertigo / pusing berputar", "Saraf", /vertigo|pusing berputar/), S("kesemutan", "Kesemutan / baal", "Saraf", /kesemutan|baal|parestesi|mati rasa|hipestesi/), S("wajah_mencong", "Wajah mencong", "Saraf", /wajah (mencong|asimetris)|paresis (n\.? ?)?(vii|fasialis)|bell/), S("tremor", "Tremor", "Saraf", /tremor/),
	S("batuk", "Batuk", "Pernapasan", /batuk/), S("batuk_lama", "Batuk ≥ 2 minggu", "Pernapasan", /batuk (lama|kronik|kronis|≥ ?2|> ?2|lebih dari 2|berkepanjangan)|batuk.{0,20}(2|dua|3|tiga) minggu/), S("dahak", "Batuk berdahak", "Pernapasan", /dahak|sputum|produktif/), S("hemoptisis", "Batuk darah (hemoptisis)", "Pernapasan", /hemoptisis|batuk darah/), S("sesak", "Sesak napas", "Pernapasan", /sesak|dispnea|dyspnea|takipnea|napas cepat/), S("mengi", "Mengi (wheezing)", "Pernapasan", /mengi|wheez/), S("nyeri_dada_pleuritik", "Nyeri dada saat bernapas (pleuritik)", "Pernapasan", /pleuritik|nyeri dada.{0,25}(napas|batuk)/), S("ronki", "Ronki", "Pernapasan", /ronki|crackle|rales/), S("pilek", "Pilek / hidung tersumbat", "Pernapasan", /pilek|rinore|hidung (tersumbat|berair|buntu)|kongesti nasal/), S("nyeri_tenggorok", "Nyeri tenggorokan / nyeri telan", "Pernapasan", /nyeri (tenggorok|telan)|odinofagia|sakit tenggorok/), S("suara_serak", "Suara serak", "Pernapasan", /serak|disfonia/), S("stridor", "Stridor", "Pernapasan", /stridor/),
	S("nyeri_dada", "Nyeri dada", "Kardiovaskular", /nyeri dada|angina|chest pain/), S("nyeri_dada_kiri", "Nyeri dada kiri menjalar ke lengan/rahang", "Kardiovaskular", /menjalar ke (lengan|rahang|leher|bahu) kiri|nyeri dada (kiri|substernal|seperti ditekan|tertindih)/), S("berdebar", "Berdebar (palpitasi)", "Kardiovaskular", /berdebar|palpitasi|dada berdebar/), S("ortopnea", "Ortopnea / PND", "Kardiovaskular", /ortopnea|pnd|paroxysmal nocturnal|sesak (saat|bila) berbaring/), S("hipertensi", "Tekanan darah tinggi", "Kardiovaskular", /tekanan darah (tinggi|meningkat)|hipertensi|td ≥ ?1[4-8]0/), S("hipotensi", "Hipotensi / syok", "Kardiovaskular", /hipotensi|syok|renjatan|akral dingin|crt memanjang/), S("sinkop", "Pingsan (sinkop)", "Kardiovaskular", /sinkop|pingsan|syncope/), S("jvp", "JVP meningkat", "Kardiovaskular", /jvp (meningkat|naik)|distensi vena (jugularis|leher)/), S("murmur", "Bising jantung (murmur)", "Kardiovaskular", /murmur|bising jantung/), S("klaudikasio", "Nyeri tungkai saat berjalan", "Kardiovaskular", /klaudikasi/),
	S("mual", "Mual", "Pencernaan", /mual|nausea/), S("muntah", "Muntah", "Pencernaan", /muntah|vomit/), S("diare", "Diare", "Pencernaan", /diare|mencret|buang air besar cair|bab cair/), S("diare_darah", "Diare berdarah / lendir darah", "Pencernaan", /(diare|bab|feses|tinja).{0,25}(darah|lendir)|disentri/), S("konstipasi", "Sulit BAB (konstipasi)", "Pencernaan", /konstipasi|sembelit|sulit (bab|buang air besar)|obstipasi/), S("nyeri_epigastrium", "Nyeri ulu hati (epigastrium)", "Pencernaan", /epigastri|ulu hati|dispepsia|maag/), S("nyeri_kanan_atas", "Nyeri perut kanan atas", "Pencernaan", /kanan atas|hipokondri(um)? kanan|murphy|kuadran kanan atas/), S("nyeri_kanan_bawah", "Nyeri perut kanan bawah", "Pencernaan", /kanan bawah|mcburney|rovsing|fossa iliaka kanan|kuadran kanan bawah/), S("nyeri_perut_difus", "Nyeri perut menyeluruh / kolik", "Pencernaan", /nyeri (perut|abdomen)|kolik (abdomen|usus)|nyeri tekan (seluruh|difus)/), S("perut_kembung", "Kembung / distensi abdomen", "Pencernaan", /kembung|distensi (abdomen|perut)|perut (membesar|buncit)|meteorismus/), S("asites", "Asites", "Pencernaan", /asites|shifting dullness|undulasi/), S("hematemesis", "Muntah darah / BAB hitam", "Pencernaan", /hematemesis|melena|muntah darah|(bab|feses|tinja) hitam/), S("hematokezia", "BAB darah segar", "Pencernaan", /hematokezia|darah segar|bab (berdarah|darah)/), S("hepatomegali", "Hepatomegali", "Pencernaan", /hepatomegali|hati (membesar|teraba)/), S("splenomegali", "Splenomegali", "Pencernaan", /splenomegali|limpa (membesar|teraba)/), S("disfagia", "Sulit menelan", "Pencernaan", /disfagia|sulit menelan/), S("urin_gelap", "Urin seperti teh", "Pencernaan", /urin (gelap|seperti teh|pekat|cokelat)|bilirubinuria/),
	S("disuria", "Nyeri berkemih (disuria)", "Ginjal & kemih", /disuria|nyeri (saat )?berkemih|anyang|nyeri (saat )?(bak|kencing)/), S("frekuensi", "Sering berkemih", "Ginjal & kemih", /sering (bak|berkemih|kencing)|frekuensi|urgensi|poliuria|nokturia/), S("hematuria", "Kencing darah", "Ginjal & kemih", /hematuria|kencing (berdarah|merah)|urin (merah|berdarah)/), S("nyeri_pinggang", "Nyeri pinggang / ketok CVA", "Ginjal & kemih", /nyeri (pinggang|ketok|sudut kostovertebra)|cva|flank|kolik (ginjal|ureter)/), S("oliguria", "Kencing sedikit (oliguria)", "Ginjal & kemih", /oliguria|anuria|produksi urin (turun|menurun|berkurang)|kencing sedikit/), S("retensi", "Tidak bisa kencing (retensi)", "Ginjal & kemih", /retensi urin|tidak bisa (bak|kencing)|kencing (tidak lampias|menetes)|pancaran (lemah|melemah)/), S("polidipsia", "Banyak minum & kencing", "Ginjal & kemih", /polidipsia|haus|banyak minum/),
	S("perdarahan_vagina", "Perdarahan per vaginam", "Reproduksi", /perdarahan (per ?vagina|pervaginam|pasca|antepartum|postpartum)|flek|bercak darah/), S("amenore", "Terlambat haid / amenore", "Reproduksi", /amenore|terlambat haid|tidak haid|haid terlambat/), S("keputihan", "Keputihan / duh tubuh", "Reproduksi", /keputihan|duh (tubuh|vagina|uretra)|discharge|leukore/), S("nyeri_panggul", "Nyeri perut bawah / panggul", "Reproduksi", /nyeri (perut bawah|panggul|pelvis|suprapubik)|dismenore/), S("hamil", "Sedang hamil", "Reproduksi", /hamil|kehamilan|gravid|janin|antenatal/), S("ulkus_genital", "Luka di kelamin", "Reproduksi", /ulkus (genital|durum|mole)|luka (di )?kelamin|chancre/), S("skrotum", "Nyeri/bengkak skrotum", "Reproduksi", /skrotum|testis/),
	S("nyeri_sendi", "Nyeri sendi (artralgia)", "Muskuloskeletal", /nyeri sendi|artralgia|artritis|sendi (bengkak|nyeri|merah)/), S("nyeri_otot", "Nyeri otot (mialgia)", "Muskuloskeletal", /mialgia|nyeri otot|pegal/), S("nyeri_betis", "Nyeri betis", "Muskuloskeletal", /betis/), S("nyeri_punggung", "Nyeri punggung", "Muskuloskeletal", /nyeri (punggung|pinggang bawah)|low back|lbp/), S("kaku_pagi", "Kaku sendi pagi hari", "Muskuloskeletal", /kaku (pagi|sendi)|morning stiffness/), S("trauma", "Riwayat trauma/jatuh", "Muskuloskeletal", /trauma|jatuh|kecelakaan|benturan|terbentur/), S("deformitas", "Deformitas / krepitasi", "Muskuloskeletal", /deformitas|krepitasi|false movement|angulasi/),
	S("mata_merah", "Mata merah", "Mata & THT", /mata merah|injeksi (konjungtiva|siliar)|hiperemi konjungtiva/), S("penglihatan_turun", "Penglihatan menurun / kabur", "Mata & THT", /(penglihatan|visus|tajam penglihatan) (turun|menurun|kabur)|pandangan kabur|buram/), S("nyeri_telinga", "Nyeri telinga / keluar cairan", "Mata & THT", /nyeri telinga|otalgia|otore|keluar cairan dari telinga|congek/), S("tuli", "Pendengaran turun / tinitus", "Mata & THT", /(pendengaran|dengar) (turun|menurun|berkurang)|tuli|tinitus|telinga berdenging/), S("mimisan", "Mimisan", "Mata & THT", /mimisan|epistaksis/), S("fotofobia", "Silau / fotofobia", "Mata & THT", /fotofobia|silau/),
	S("cemas", "Cemas / gelisah", "Jiwa", /cemas|ansietas|gelisah|khawatir/), S("sedih", "Sedih / kehilangan minat", "Jiwa", /depresi|sedih|anhedonia|kehilangan minat|murung/), S("halusinasi", "Halusinasi / waham", "Jiwa", /halusinasi|waham|delusi|psikotik/), S("insomnia", "Sulit tidur", "Jiwa", /insomnia|sulit tidur|gangguan tidur/),
	S("polifagia", "Banyak makan / lapar", "Endokrin", /polifagia|banyak makan|lapar terus/), S("intoleran_panas", "Tidak tahan panas, berdebar, tremor", "Endokrin", /tidak tahan panas|intoleransi panas|hipertiroid|tirotoksikosis/), S("struma", "Benjolan di leher (struma)", "Endokrin", /struma|gondok|pembesaran tiroid/),
	S("anak", "Pasien anak/bayi", "Kelompok", /\banak\b|bayi|balita|neonatus|pediatri/), S("lansia", "Pasien lansia", "Kelompok", /lansia|usia lanjut|geriatri|> ?60 tahun/),
];
const GROUPS = [...new Set(SYMS.map((s) => s.g))];

let IDX: { d: Disease; set: Set<string>; text: string }[] | null = null;
const IDF: Record<string, number> = {};
export const nrmK = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/** Indeks gejala per penyakit (dibangun sekali saat pertama dipakai). */
export function index() {
	if (IDX) return IDX;
	IDX = DISEASES.map((d) => {
		const core = nrmK([d.name, d.def, ...(d.klinis ?? []), ...(d.pf ?? []), ...(d.sub ?? [])].join(" . "));
		const set = new Set(SYMS.filter((s) => s.re.test(core)).map((s) => s.id));
		return { d, set, text: core };
	});
	const N = IDX.length;
	for (const s of SYMS) { const df = IDX.filter((x) => x.set.has(s.id)).length; IDF[s.id] = Math.log((N + 1) / (df + 1)) + 0.5; }
	return IDX;
}
const STOP = new Set(["sejak", "dengan", "tidak", "sudah", "pasien", "keluhan", "disertai", "sering", "terasa", "kadang", "setelah", "sebelum", "minggu", "bulan", "tahun", "kanan", "seperti", "sekitar", "bagian", "terutama", "selama", "makin", "semakin", "masih", "hanya", "lebih", "kurang", "nyeri", "sakit", "badan", "tubuh", "rasa", "merah", "kulit"]);
export const symL = (id: string) => SYMS.find((s) => s.id === id)?.l ?? id;
/** Deteksi gejala dari teks bebas (keluhan utama, chip SOAP). */
export function detectSyms(text: string): string[] { const t = nrmK(text); return SYMS.filter((s) => s.re.test(t)).map((s) => s.id); }

export interface Rank { d: Disease; score: number; hit: string[]; miss: string[]; neg: string[]; urgent: boolean }
export function ddxRank(sel: string[], opts: { free?: string; age?: string; sys?: string; endemic?: string[]; neg?: string[]; sex?: string; preg?: boolean } = {}): Rank[] {
	const I = index();
	const neg = opts.neg ?? [];
	const covered = detectSyms(opts.free ?? "").map((id) => SYMS.find((x) => x.id === id)!.re);
	const freeW = [...new Set(nrm(opts.free ?? "").split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !STOP.has(w) && !/^\d/.test(w) && !covered.some((re) => re.test(w))))];
	const out: Rank[] = [];
	for (const x of I) {
		if (opts.sys && x.d.sys !== opts.sys) continue;
		const hit = sel.filter((s) => x.set.has(s)); const miss = sel.filter((s) => !x.set.has(s)); const ng = neg.filter((s) => x.set.has(s));
		let sc = hit.reduce((a, s) => a + IDF[s], 0) - miss.reduce((a, s) => a + IDF[s] * 0.35, 0) - ng.reduce((a, s) => a + IDF[s] * 0.8, 0);
		for (const w of freeW) if (x.text.includes(w)) sc += 0.5;
		if (!hit.length && !freeW.some((w) => x.text.includes(w))) continue;
		if (opts.age === "anak" || opts.age === "bayi") { if (/anak|bayi|balita|neonat/.test(x.text)) sc += 0.6; }
		if (opts.age === "dewasa" || opts.age === "lansia") { if (/neonat|bayi baru lahir/.test(x.text)) sc -= 1.5; }
		if (opts.age === "bayi" && x.d.sys === "reproduksi") sc -= 2;
		if (opts.age === "lansia" && /lansia|usia lanjut|degenerat|> ?(50|60|65)/.test(x.text)) sc += 0.5;
		if (opts.sex === "L" && /kehamilan|hamil|obstetri|vagina|uterus|ovarium|serviks|payudara|menstruasi|haid/.test(nrmK(x.d.name))) sc -= 3;
		if (opts.sex === "P" && /prostat|testis|skrotum|penis/.test(nrmK(x.d.name))) sc -= 3;
		if (opts.preg && /kehamilan|hamil|obstetri|abortus|ektopik|preeklam/.test(nrmK(x.d.name))) sc += 1;
		if (opts.endemic?.includes(x.d.id)) sc += 1.5;
		out.push({ d: x.d, score: sc, hit, miss, neg: ng, urgent: x.d.lvl === "3B" });
	}
	return out.sort((a, b) => b.score - a.score).slice(0, 30);
}
/** Gejala pembeda terbaik di antara kandidat teratas (belum ditanyakan). */
export function nextQuestions(R: Rank[], asked: Set<string>, n = 3): string[] {
	const top = R.slice(0, 10); if (top.length < 2) return [];
	const I = index(); const setOf = new Map(I.map((x) => [x.d.id, x.set]));
	const tot = top.reduce((a, r) => a + Math.max(0.2, r.score), 0);
	const cand: [string, number][] = [];
	for (const s of SYMS) {
		if (asked.has(s.id) || s.g === "Kelompok") continue;
		const w = top.reduce((a, r) => a + (setOf.get(r.d.id)?.has(s.id) ? Math.max(0.2, r.score) : 0), 0) / tot;
		if (w <= 0.05 || w >= 0.95) continue;
		cand.push([s.id, w * (1 - w) * (0.6 + Math.min(IDF[s.id] ?? 1, 4) / 4)]);
	}
	return cand.sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]);
}

interface DS { pos: string[]; neg: string[]; skip: string[]; age: string; sex: string; preg: boolean; onset: string; cc: string; sys: string; ruled: string[]; cmp: string[]; work: string; vid: string; q: string; open: string; hist: { t: number; cc: string; pos: string[]; neg: string[]; work: string; dds: string[] }[] }
const ds = (hub: HubView) => store<DS>(hub, "ddx", () => ({ pos: [], neg: [], skip: [], age: "", sex: "", preg: false, onset: "", cc: "", sys: "", ruled: [], cmp: [], work: "", vid: "", q: "", open: "", hist: [] }));
const UI = { grpOpen: "" };

/** Buka diagnosis banding dengan gejala/temuan terpilih (mis. dari PF terstruktur). */
export function openDdxWith(hub: HubView, ids: string[]) { const s = ds(hub); s.pos = [...new Set([...s.pos, ...ids])]; s.neg = s.neg.filter((x) => !ids.includes(x)); hub.navigate("mddx"); }
/** Buka diagnosis banding dari pasien IGD/Poli: keluhan, chip SOAP, usia & jenis kelamin ikut terisi. */
export function ddxFromVisit(hub: HubView, v: Visit) {
	const s = ds(hub); const pt = ptOf(hub, v.pid);
	s.vid = v.id; s.cc = v.cc; s.ruled = []; s.cmp = []; s.work = v.dx[0]?.name ?? ""; s.skip = [];
	const plus = [...(v.sChips ?? []), ...(v.oChips ?? [])].filter((x) => x.startsWith("+")).map((x) => x.slice(1)).join(". ");
	const minus = [...(v.sChips ?? []), ...(v.oChips ?? [])].filter((x) => x.startsWith("-")).map((x) => x.slice(1)).join(". ");
	s.pos = [...new Set([...detectSyms(v.cc), ...detectSyms(plus)])];
	s.neg = detectSyms(minus).filter((x) => !s.pos.includes(x));
	const a = ageYears(pt); s.age = a < 1 ? "bayi" : a < 18 ? "anak" : a >= 60 ? "lansia" : "dewasa";
	s.sex = pt?.sex ?? "";
	hub.plugin.requestSave(); hub.navigate("mddx");
}

export function renderDdx(hub: HubView, el: HTMLElement) {
	const s = ds(hub);
	const root = el.createDiv("mp-dd");
	const hero = root.createDiv("mp-dd-hero");
	const ht = hero.createDiv();
	ht.createDiv({ cls: "mp-dd-kick", text: "PENALARAN KLINIS" });
	ht.createDiv({ cls: "mp-dd-h1", text: "Diagnosis banding" });
	ht.createDiv({ cls: "mp-dd-sub", text: `Ketuk gejala: sekali = ADA, dua kali = TIDAK ADA. Hasil dari ${DISEASES.length} materi penyakit diperbarui langsung.` });
	const hb = hero.createDiv("mp-dd-hero-a");
	const reset = hb.createEl("button", { cls: "mp-dd-ghost", text: "↺ Kasus baru" });
	reset.onclick = () => { if (s.pos.length || s.cc) s.hist.unshift({ t: Date.now(), cc: s.cc, pos: s.pos, neg: s.neg, work: s.work, dds: ddxRank(s.pos, opts(hub, s)).slice(0, 5).map((r) => r.d.name) }); s.hist = s.hist.slice(0, 20); Object.assign(s, { pos: [], neg: [], skip: [], cc: "", ruled: [], cmp: [], work: "", vid: "", open: "", preg: false, onset: "" }); sv(hub); hub.renderPage(); };
	// ---- sumber pasien
	const vs = ks(hub).visits.filter((v) => !v.dispo && v.status !== "selesai" && Date.now() - v.t < 2 * 86400000).slice(0, 8);
	const linked = s.vid ? ks(hub).visits.find((v) => v.id === s.vid) : undefined;
	if (linked) {
		const pt = ptOf(hub, linked.pid);
		const b = root.createDiv("mp-dd-linked");
		b.createSpan({ text: `🔗 Terhubung ke ${linked.unit === "igd" ? "IGD" : POLI_NAME[linked.poli ?? "umum"]}: ` });
		b.createSpan({ cls: "mp-strong", text: `${pt?.name ?? "?"} (${ageText(pt)})` });
		const x = b.createEl("button", { cls: "mp-dd-x", text: "lepas" }); x.onclick = () => { s.vid = ""; sv(hub); hub.renderPage(); };
	} else if (vs.length) {
		const b = root.createDiv("mp-dd-from");
		b.createSpan({ cls: "mp-dd-from-l", text: "Ambil dari pasien:" });
		for (const v of vs) { const pt = ptOf(hub, v.pid); const c = b.createEl("button", { cls: "mp-dd-from-c", text: `${v.unit === "igd" ? "🚨" : "🏥"} ${pt?.name ?? "?"}${v.cc ? " · " + v.cc.slice(0, 24) : ""}` }); c.onclick = () => ddxFromVisit(hub, v); }
	}
	const cols = root.createDiv("mp-dd-cols");
	const left = cols.createDiv("mp-dd-left");
	const right = cols.createDiv("mp-dd-right");
	// ---- 1 konteks
	const k = step(left, "1", "Pasien & keluhan utama");
	const seg = (items: [string, string][], val: string, on: (v: string) => void) => { const w = k.createDiv("mp-dd-seg"); for (const [v, l] of items) { const b = w.createEl("button", { cls: "mp-dd-segb" + (val === v ? " is-on" : ""), text: l }); b.onclick = () => { on(val === v ? "" : v); sv(hub); hub.renderPage(); }; } return w; };
	seg([["bayi", "👶 Bayi"], ["anak", "🧒 Anak"], ["dewasa", "🧑 Dewasa"], ["lansia", "🧓 Lansia"]], s.age, (v) => { s.age = v; });
	const r2 = k.createDiv("mp-dd-row");
	const sx = r2.createDiv("mp-dd-seg"); for (const [v, l] of [["L", "♂ L"], ["P", "♀ P"]]) { const b = sx.createEl("button", { cls: "mp-dd-segb" + (s.sex === v ? " is-on" : ""), text: l }); b.onclick = () => { s.sex = s.sex === v ? "" : v; if (s.sex !== "P") s.preg = false; sv(hub); hub.renderPage(); }; }
	if (s.sex === "P" && s.age !== "bayi" && s.age !== "anak") { const pb = r2.createEl("button", { cls: "mp-dd-segb is-pill" + (s.preg ? " is-on" : ""), text: "🤰 Hamil" }); pb.onclick = () => { s.preg = !s.preg; sv(hub); hub.renderPage(); }; }
	const on = r2.createDiv("mp-dd-seg"); for (const [v, l] of [["akut", "⚡ Akut"], ["kronik", "🐢 Kronik"]]) { const b = on.createEl("button", { cls: "mp-dd-segb" + (s.onset === v ? " is-on" : ""), text: l }); b.onclick = () => { s.onset = s.onset === v ? "" : v; sv(hub); hub.renderPage(); }; }
	const cc = k.createDiv("mp-dd-cc");
	const ci = cc.createEl("textarea", { attr: { rows: "2", placeholder: "Keluhan utama & riwayat singkat, mis. demam 4 hari, nyeri ulu hati, mual, bintik merah…" } }); ci.value = s.cc;
	const det = k.createDiv("mp-dd-det");
	const drawDet = () => { det.empty(); const d = detectSyms(ci.value).filter((x) => !s.pos.includes(x) && !s.neg.includes(x)); if (!d.length) return; det.createSpan({ cls: "mp-dd-det-l", text: "✨ Terdeteksi:" }); for (const id of d) { const b = det.createEl("button", { cls: "mp-dd-chip is-sug", text: "+ " + symL(id) }); b.onclick = () => { s.pos.push(id); sv(hub); hub.renderPage(); }; } if (d.length > 1) { const all = det.createEl("button", { cls: "mp-dd-chip is-all", text: "Tambah semua" }); all.onclick = () => { s.pos.push(...d); sv(hub); hub.renderPage(); }; } };
	let tmo = 0; ci.oninput = () => { s.cc = ci.value; window.clearTimeout(tmo); tmo = window.setTimeout(() => { sv(hub); drawDet(); drawRes(); }, 350); };
	drawDet();
	// ---- 2 gejala
	const g = step(left, "2", "Gejala & temuan", `${s.pos.length} ada · ${s.neg.length} tidak ada`);
	const selW = g.createDiv("mp-dd-sel");
	if (!s.pos.length && !s.neg.length) selW.createDiv({ cls: "mp-kl-muted", text: "Belum ada. Pilih dari daftar di bawah atau tambah dari keluhan utama." });
	for (const id of s.pos) chipSel(selW, id, "pos");
	for (const id of s.neg) chipSel(selW, id, "neg");
	function chipSel(host: HTMLElement, id: string, st: "pos" | "neg") {
		const b = host.createEl("button", { cls: "mp-dd-chip is-" + st, attr: { title: st === "pos" ? "Ketuk: jadikan TIDAK ADA" : "Ketuk: hapus" } });
		b.createSpan({ cls: "mp-dd-chip-s", text: st === "pos" ? "+" : "−" }); b.createSpan({ text: symL(id) });
		b.onclick = () => { if (st === "pos") { s.pos = s.pos.filter((x) => x !== id); s.neg.push(id); } else s.neg = s.neg.filter((x) => x !== id); play("click"); sv(hub); hub.renderPage(); };
	}
	const sb = g.createDiv("mp-dd-search"); setIcon(sb.createSpan(), "search");
	const qi = sb.createEl("input", { type: "text", attr: { placeholder: "Cari gejala/temuan (ikterus, kaku kuduk, batuk lama…)" } }); qi.value = s.q;
	const pick = g.createDiv("mp-dd-pick");
	const GROUPS2 = [...GROUPS];
	const drawPick = () => {
		pick.empty();
		const q = nrm(s.q);
		for (const gr of GROUPS2) {
			const items = SYMS.filter((x) => x.g === gr && !s.pos.includes(x.id) && !s.neg.includes(x.id) && (!q || nrm(x.l).includes(q)));
			if (!items.length) continue;
			const open = !!q || UI.grpOpen === gr;
			const box = pick.createDiv("mp-dd-grp" + (open ? " is-open" : ""));
			const h = box.createEl("button", { cls: "mp-dd-grph" }); h.createSpan({ text: gr }); h.createSpan({ cls: "mp-dd-grpn", text: String(items.length) });
			h.onclick = () => { UI.grpOpen = UI.grpOpen === gr ? "" : gr; drawPick(); };
			if (!open) continue;
			const c = box.createDiv("mp-dd-chips");
			for (const x of items) { const b = c.createEl("button", { cls: "mp-dd-chip", text: x.l }); b.onclick = () => { s.pos.push(x.id); s.q = ""; play("click"); sv(hub); hub.renderPage(); }; }
		}
	};
	qi.oninput = () => { s.q = qi.value; drawPick(); };
	drawPick();
	const fs = g.createDiv("mp-dd-row");
	const sysSel = fs.createEl("select", { cls: "mp-dd-select" });
	sysSel.createEl("option", { text: "Semua sistem organ", value: "" });
	for (const x of SKDI_SYS) { const o = sysSel.createEl("option", { text: x.name, value: x.id }); if (x.id === s.sys) o.selected = true; }
	sysSel.onchange = () => { s.sys = sysSel.value; sv(hub); drawRes(); };
	// ---- 3 hasil
	const res = right.createDiv();
	const drawRes = () => {
		res.empty();
		const st3 = step(res, "3", "Kemungkinan diagnosis");
		if (!s.pos.length && !s.cc.trim()) { st3.createDiv({ cls: "mp-dd-empty", text: "🧩 Pilih 2–3 gejala atau tulis keluhan utama — daftar kemungkinan muncul di sini." }); history(hub, res, s); return; }
		const R = ddxRank(s.pos, opts(hub, s));
		const live = R.filter((r) => !s.ruled.includes(r.d.id));
		if (!live.length) { st3.createDiv({ cls: "mp-dd-empty", text: "Tidak ada penyakit yang cocok. Kurangi gejala atau ganti filter sistem." }); return; }
		const max = Math.max(0.1, live[0].score);
		// pertanyaan pembeda
		const asked = new Set([...s.pos, ...s.neg, ...s.skip]);
		const Q = nextQuestions(live, asked);
		if (Q.length) {
			const qb = st3.createDiv("mp-dd-q");
			qb.createDiv({ cls: "mp-dd-q-h", text: "🎯 Pertanyaan pembeda — jawab untuk mempersempit" });
			for (const id of Q) {
				const r = qb.createDiv("mp-dd-qr");
				r.createSpan({ cls: "mp-dd-qt", text: `Ada ${symL(id).toLowerCase()}?` });
				const b = r.createDiv("mp-dd-qb");
				const y = b.createEl("button", { cls: "is-yes", text: "Ya" }); y.onclick = () => { s.pos.push(id); play("coin"); sv(hub); hub.renderPage(); };
				const n = b.createEl("button", { cls: "is-no", text: "Tidak" }); n.onclick = () => { s.neg.push(id); play("click"); sv(hub); hub.renderPage(); };
				const k2 = b.createEl("button", { cls: "is-skip", text: "?" }); k2.setAttr("title", "Tidak tahu / lewati"); k2.onclick = () => { s.skip.push(id); sv(hub); drawRes(); };
			}
		}
		const urgent = live.slice(0, 15).filter((r) => r.urgent).slice(0, 3);
		if (urgent.length) {
			const u = st3.createDiv("mp-dd-urgent");
			u.createDiv({ cls: "mp-dd-urgent-h", text: "🚨 Jangan sampai terlewat (kegawatan)" });
			for (const r of urgent) { const b = u.createEl("button", { cls: "mp-dd-urgent-c", text: r.d.name }); b.onclick = () => { s.open = r.d.id; drawRes(); window.requestAnimationFrame(() => res.querySelector(`[data-id="${r.d.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" })); }; }
		}
		const list = st3.createDiv("mp-dd-list");
		live.slice(0, 15).forEach((r, i) => card(hub, list, s, r, i, max, drawRes));
		const ruled = R.filter((r) => s.ruled.includes(r.d.id));
		if (ruled.length) { const rr = st3.createDiv("mp-dd-ruled"); rr.createSpan({ cls: "mp-kl-muted", text: "Disingkirkan: " }); for (const r of ruled) { const b = rr.createEl("button", { cls: "mp-dd-chip is-ruled", text: r.d.name + " ↺" }); b.onclick = () => { s.ruled = s.ruled.filter((x) => x !== r.d.id); sv(hub); drawRes(); }; } }
		if (s.cmp.length >= 2) compare(hub, st3, s);
		workBar(hub, res, s, live);
		res.createDiv({ cls: "mp-dd-note", text: "Urutan dari kecocokan gejala dengan materi penyakit MedPro, bukan probabilitas epidemiologis. Pertimbangkan prevalensi lokal, kegawatan, dan pemeriksaan penunjang." });
		history(hub, res, s);
	};
	drawRes();
}
const opts = (hub: HubView, s: DS) => ({ free: s.cc, age: s.age, sys: s.sys, endemic: endemicIds(hub), neg: s.neg, sex: s.sex, preg: s.preg });
function step(el: HTMLElement, n: string, t: string, sub = ""): HTMLElement {
	const c = el.createDiv("mp-dd-step");
	const h = c.createDiv("mp-dd-step-h");
	h.createSpan({ cls: "mp-dd-step-n", text: n }); h.createSpan({ cls: "mp-dd-step-t", text: t });
	if (sub) h.createSpan({ cls: "mp-dd-step-s", text: sub });
	return c;
}
function card(hub: HubView, el: HTMLElement, s: DS, r: Rank, i: number, max: number, redraw: () => void) {
	const pct = Math.max(4, Math.min(100, (r.score / max) * 100));
	const open = s.open === r.d.id;
	const c = el.createDiv({ cls: "mp-dd-card" + (open ? " is-open" : "") + (s.work === r.d.name ? " is-work" : "") + (r.urgent ? " is-urgent" : ""), attr: { "data-id": r.d.id } });
	c.style.setProperty("--c", sysColor(r.d.sys)); c.style.animationDelay = `${i * 30}ms`;
	const h = c.createDiv("mp-dd-card-h");
	h.createSpan({ cls: "mp-dd-rank", text: String(i + 1) });
	const t = h.createDiv("mp-dd-card-t");
	const nm = t.createDiv("mp-dd-name"); nm.setText(r.d.name);
	if (s.work === r.d.name) nm.createSpan({ cls: "mp-dd-badge is-work", text: "diagnosis kerja" });
	if (r.urgent) nm.createSpan({ cls: "mp-dd-badge is-urg", text: "gawat" });
	const meta = t.createDiv("mp-dd-meta");
	if (r.d.icd) meta.createSpan({ cls: "mp-dd-icd", text: r.d.icd });
	const lv = LEVELS[r.d.lvl]; if (lv) { const b = meta.createSpan({ cls: "mp-dd-lvl", text: "SKDI " + r.d.lvl }); b.style.color = lv.color; }
	const bar = t.createDiv("mp-dd-bar"); const f = bar.createDiv(); window.requestAnimationFrame(() => { f.style.width = pct + "%"; });
	h.createSpan({ cls: "mp-dd-pct", text: `${r.hit.length}/${r.hit.length + r.miss.length}`, attr: { title: `${r.hit.length} dari ${r.hit.length + r.miss.length} temuan yang ada tercantum di materinya` } });
	h.onclick = () => { s.open = open ? "" : r.d.id; redraw(); };
	const ev = c.createDiv("mp-dd-ev");
	for (const x of r.hit) ev.createSpan({ cls: "mp-dd-e is-hit", text: "✓ " + symL(x) });
	for (const x of r.neg) ev.createSpan({ cls: "mp-dd-e is-neg", text: "✗ tidak ada " + symL(x).toLowerCase() });
	for (const x of r.miss.slice(0, 3)) ev.createSpan({ cls: "mp-dd-e is-miss", text: "? " + symL(x) });
	if (open) {
		const b = c.createDiv("mp-dd-body");
		b.createDiv({ cls: "mp-dd-def", text: r.d.def });
		const two = b.createDiv("mp-dd-two");
		const blk = (e: string, ttl: string, xs: string[] | undefined) => { if (!xs?.length) return; const x = two.createDiv("mp-dd-blk"); x.createDiv({ cls: "mp-dd-blk-h", text: `${e} ${ttl}` }); for (const y of xs.slice(0, 4)) x.createDiv({ cls: "mp-dd-blk-i", text: y }); };
		blk("🤒", "Klinis kunci", r.d.klinis); blk("🔬", "Penunjang", [...(r.d.lab ?? []), ...(r.d.dx ?? [])]); blk("💊", "Terapi awal", r.d.farm.length ? r.d.farm : r.d.non); blk("🚑", "Rujuk bila", r.d.rujuk);
	}
	const a = c.createDiv("mp-dd-act");
	const ab = (ic: string, l: string, on: () => void, cls = "") => { const x = a.createEl("button", { cls: "mp-dd-ab " + cls }); setIcon(x.createSpan(), ic); x.createSpan({ text: l }); x.onclick = (e) => { e.stopPropagation(); on(); }; };
	ab("check-circle-2", s.work === r.d.name ? "Diagnosis kerja ✓" : "Jadikan dx kerja", () => { s.work = s.work === r.d.name ? "" : r.d.name; play("coin"); sv(hub); redraw(); }, s.work === r.d.name ? "is-on" : "is-pri");
	ab("columns-2", s.cmp.includes(r.d.id) ? "Dibandingkan" : "Bandingkan", () => { s.cmp = s.cmp.includes(r.d.id) ? s.cmp.filter((x) => x !== r.d.id) : [...s.cmp, r.d.id].slice(-3); sv(hub); redraw(); if (s.cmp.length === 1) new Notice("Pilih 1–2 penyakit lagi untuk dibandingkan"); }, s.cmp.includes(r.d.id) ? "is-on" : "");
	ab("book-open", "Materi", () => openDisease(hub, r.d.id));
	ab("x", "Singkirkan", () => { s.ruled.push(r.d.id); if (s.work === r.d.name) s.work = ""; s.cmp = s.cmp.filter((x) => x !== r.d.id); sv(hub); redraw(); });
}
function compare(hub: HubView, el: HTMLElement, s: DS) {
	const ds2 = s.cmp.map((id) => DISEASES.find((d) => d.id === id)).filter(Boolean) as Disease[];
	const c = el.createDiv("mp-dd-cmp");
	const h = c.createDiv("mp-dd-cmp-h"); h.createSpan({ text: `⚖️ Bandingkan ${ds2.length} penyakit` });
	const x = h.createEl("button", { cls: "mp-dd-x", text: "tutup" }); x.onclick = () => { s.cmp = []; sv(hub); hub.renderPage(); };
	const g = c.createDiv("mp-dd-cmp-g"); g.style.setProperty("--n", String(ds2.length));
	const rows: [string, (d: Disease) => string[]][] = [["Definisi", (d) => [d.def.split(". ")[0]]], ["Klinis kunci", (d) => d.klinis.slice(0, 4)], ["Pemeriksaan fisik", (d) => d.pf.slice(0, 3)], ["Penunjang", (d) => [...(d.lab ?? []), ...d.dx].slice(0, 3)], ["Terapi awal", (d) => (d.farm.length ? d.farm : d.non).slice(0, 3)], ["Rujuk bila", (d) => (d.rujuk ?? []).slice(0, 2)]];
	g.createDiv("mp-dd-cmp-c is-head");
	for (const d of ds2) { const hd = g.createDiv("mp-dd-cmp-c is-head"); hd.style.setProperty("--c", sysColor(d.sys)); hd.setText(d.name); hd.onclick = () => openDisease(hub, d.id); }
	for (const [l, f] of rows) { g.createDiv({ cls: "mp-dd-cmp-c is-lab", text: l }); for (const d of ds2) { const cc = g.createDiv("mp-dd-cmp-c"); for (const t of f(d)) cc.createDiv({ text: "• " + t }); } }
}
function workBar(hub: HubView, el: HTMLElement, s: DS, R: Rank[]) {
	const w = el.createDiv("mp-dd-work" + (s.work ? " is-set" : ""));
	const t = w.createDiv("mp-dd-work-t");
	const banding = R.filter((r) => r.d.name !== s.work).slice(0, 3).map((r) => r.d.name);
	t.createDiv({ cls: "mp-dd-work-l", text: s.work ? "Diagnosis kerja" : "Belum ada diagnosis kerja" });
	t.createDiv({ cls: "mp-dd-work-n", text: s.work || "Ketuk “Jadikan dx kerja” pada salah satu kartu" });
	if (s.work) t.createDiv({ cls: "mp-dd-work-s", text: `DD: ${banding.join(", ")}` });
	const a = w.createDiv("mp-dd-work-a");
	const dz = DISEASES.find((d) => d.name === s.work);
	const dx = s.work ? [{ name: s.work, icd: dz?.icd ?? "", id: dz?.id }] : [];
	const text = () => {
		const L = [`Keluhan: ${s.cc || "-"}`, s.pos.length ? `Ditemukan: ${s.pos.map(symL).join(", ")}` : "", s.neg.length ? `Tidak ditemukan: ${s.neg.map(symL).join(", ")}` : "", `Diagnosis kerja: ${s.work || "-"}${dz?.icd ? ` (${dz.icd})` : ""}`, `Diagnosis banding: ${banding.join("; ")}`];
		if (dz) { const pen = [...(dz.lab ?? []), ...dz.dx].slice(0, 3); if (pen.length) L.push(`Rencana penunjang: ${pen.join("; ")}`); }
		return L.filter(Boolean).join("\n");
	};
	const b = (ic: string, l: string, on: () => void, dis = false) => { const x = a.createEl("button", { cls: "mp-dd-wb" }); setIcon(x.createSpan(), ic); x.createSpan({ text: l }); x.disabled = dis; x.onclick = on; };
	const linked = s.vid ? ks(hub).visits.find((v) => v.id === s.vid) : undefined;
	if (linked) b("user-check", "Simpan ke pasien", () => { if (dz && !linked.dx.some((d) => d.name === dz.name)) linked.dx.unshift({ name: dz.name, icd: dz.icd ?? "", id: dz.id }); for (const n of banding) if (!linked.dx.some((d) => d.name === n)) { const z = DISEASES.find((d) => d.name === n); linked.dx.push({ name: `DD/ ${n}`, icd: z?.icd ?? "" }); } logEv(linked, `🧭 Diagnosis banding: ${s.work} (DD ${banding.join(", ")})`); sv(hub); play("achievement"); new Notice("✅ Diagnosis tersimpan ke pasien"); }, !s.work);
	b("clipboard-list", "Ke CPPT", () => cpptPrefill(hub, { s: s.cc, a: `${s.work}\nDD/ ${banding.join(", ")}`, dx }), !s.work);
	b("pill", "Tulis resep", () => { const pt = linked ? ptOf(hub, linked.pid) : undefined; rxFromVisit(hub, { pid: linked?.pid ?? "", name: pt?.name ?? "", age: pt ? ageText(pt) : "", sex: (pt?.sex || "L") as "L" | "P", w: "", allergy: pt?.allergy ?? "", dx }); }, !s.work);
	b("copy", "Salin penalaran", () => void copy(text(), "Ringkasan penalaran disalin"));
}
function history(hub: HubView, el: HTMLElement, s: DS) {
	if (!s.hist.length) return;
	const c = el.createDiv("mp-dd-hist");
	c.createDiv({ cls: "mp-dd-hist-h", text: "🕘 Kasus sebelumnya" });
	for (const h of s.hist.slice(0, 6)) {
		const b = c.createEl("button", { cls: "mp-dd-hist-i" });
		b.createSpan({ cls: "mp-strong", text: h.work || h.dds[0] || "—" });
		b.createSpan({ cls: "mp-kl-muted", text: ` · ${h.cc.slice(0, 40) || h.pos.map(symL).slice(0, 3).join(", ")} · ${new Date(h.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}` });
		b.onclick = () => { Object.assign(s, { pos: [...h.pos], neg: [...h.neg], cc: h.cc, work: h.work, ruled: [], cmp: [], skip: [], vid: "" }); sv(hub); hub.renderPage(); };
	}
}
