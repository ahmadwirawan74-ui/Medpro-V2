/**
 * MedPro 1.2 — Diagnosis banding dari gejala: masukkan keluhan & temuan, MedPro mengurutkan kemungkinan penyakit dari database
 * penyakit SKDI MedPro (definisi, gambaran klinis, temuan fisik). Pembobotan: gejala yang jarang (spesifik) bernilai lebih tinggi (IDF).
 * Alat bantu penalaran — bukan diagnosis.
 */
import type { HubView } from "./hub-view";
import { endemicIds } from "./dz-extra";
import { DISEASES, Disease, LEVELS } from "./med-dis";
import { openDisease } from "./medis3";
import { nrm, sysColor } from "./med-ui";
import { SKDI_SYS } from "./med-skdi";
import { badge, btn, card, empty, fmtN, note, pageHead, searchBox, seg } from "./kit";

interface Sym { id: string; l: string; g: string; re: RegExp }
const S = (id: string, l: string, g: string, re: RegExp): Sym => ({ id, l, g, re });
export const SYMS: Sym[] = [
	S("demam", "Demam", "Umum", /demam|febris|pireksia|suhu (tubuh )?(naik|tinggi)/), S("demam_lama", "Demam > 7 hari / berkepanjangan", "Umum", /demam (lama|berkepanjangan|> ?7|lebih dari (1|satu) minggu|naik.?turun|intermiten|remiten)|demam.{0,30}minggu/), S("menggigil", "Menggigil", "Umum", /menggigil|rigor/),
	S("lemas", "Lemas / lelah", "Umum", /lemas|lemah|lelah|fatigue|malaise|lesu/), S("bb_turun", "Berat badan turun", "Umum", /(berat badan|bb) (turun|menurun|berkurang)|penurunan (berat|bb)|kaheksia/), S("keringat_malam", "Keringat malam", "Umum", /keringat malam/), S("nafsu_makan", "Nafsu makan turun", "Umum", /(nafsu|selera) makan (turun|menurun|berkurang|hilang)|anoreksia/),
	S("pucat", "Pucat / anemia", "Umum", /pucat|anemi/), S("ikterus", "Ikterus (kuning)", "Umum", /ikterus|kuning|jaundice|ikterik/), S("edema", "Edema / bengkak tungkai", "Umum", /edema|bengkak (tungkai|kaki|wajah|kelopak)|pitting/), S("limfadenopati", "Pembesaran kelenjar getah bening", "Umum", /limfadenopati|(pembesaran|benjolan) kelenjar getah bening|kgb membesar/), S("ruam", "Ruam / bercak kulit", "Kulit", /ruam|eksantem|makula|papul|bercak (merah|kemerahan)|erupsi/), S("gatal", "Gatal", "Kulit", /gatal|pruritus/), S("perdarahan_kulit", "Petekie / perdarahan kulit", "Kulit", /petekie|purpura|ekimosis|perdarahan (kulit|spontan)|uji (tourniquet|rumple)/), S("vesikel", "Vesikel / lepuh", "Kulit", /vesikel|lepuh|bula/), S("benjolan", "Benjolan / massa", "Umum", /benjolan|massa (teraba|padat)|nodul/),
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
let IDF: Record<string, number> = {};
function index() {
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
const nrmK = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const ui = { sel: [] as string[], q: "", free: "", age: "", sys: "" };
/** Buka Diagnosis banding dengan gejala/temuan terpilih (mis. dari PF terstruktur). */
export function openDdxWith(hub: HubView, ids: string[]) { ui.sel = [...new Set([...ui.sel, ...ids])]; ui.q = ""; hub.navigate("mddx"); }
export function ddxRank(sel: string[], opts: { free?: string; age?: string; sys?: string; endemic?: string[] } = {}) {
	const I = index();
	const freeW = nrm(opts.free ?? "").split(" ").filter((w) => w.length >= 4);
	const out: { d: Disease; score: number; hit: string[]; miss: string[] }[] = [];
	for (const x of I) {
		if (opts.sys && x.d.sys !== opts.sys) continue;
		const hit = sel.filter((s) => x.set.has(s)); const miss = sel.filter((s) => !x.set.has(s));
		let sc = hit.reduce((a, s) => a + IDF[s], 0) - miss.reduce((a, s) => a + IDF[s] * 0.35, 0);
		for (const w of freeW) if (x.text.includes(w)) sc += 1.2;
		if (opts.age === "anak" && /anak|bayi|balita|neonat/.test(x.text)) sc += 0.6;
		if (opts.age === "dewasa" && /neonat|bayi baru lahir/.test(x.text)) sc -= 1.5;
		if (!hit.length && !freeW.some((w) => x.text.includes(w))) continue;
		sc += (x.d.lvl === "4A" || x.d.lvl === "4" ? 0.3 : x.d.lvl.startsWith("3") ? 0.15 : 0);
		if (opts.endemic?.includes(x.d.id)) sc += 1.5;
		out.push({ d: x.d, score: sc, hit, miss });
	}
	return out.sort((a, b) => b.score - a.score).slice(0, 25);
}

export function renderDdx(hub: HubView, el: HTMLElement) {
	pageHead(el, { icon: "list-tree", title: "Diagnosis banding", sub: `Masukkan keluhan & temuan → MedPro mengurutkan kemungkinan penyakit dari ${DISEASES.length} materi penyakit (mencakup 942 penyakit SKDI 2019), lengkap dengan tautan materi, pemeriksaan penunjang, dan resep`, color: "#16a34a" });
	const sel = el.createDiv("mp-ddx-sel");
	const drawSel = () => {
		sel.empty();
		if (!ui.sel.length) { sel.createDiv({ cls: "mp-k-muted", text: "Belum ada gejala dipilih. Ketuk gejala di bawah atau ketik untuk mencari." }); return; }
		for (const id of ui.sel) { const s = SYMS.find((x) => x.id === id)!; const b = sel.createEl("button", { cls: "mp-k-chip is-on", text: s.l + " ✕" }); b.onclick = () => { ui.sel = ui.sel.filter((x) => x !== id); redraw(); }; }
		btn(sel, "Reset", "rotate-ccw", () => { ui.sel = []; ui.free = ""; redraw(); }, "ghost");
	};
	searchBox(el, "Cari gejala/temuan (mis. demam, ikterus, nyeri kanan atas, batuk lama)…", ui.q, (q) => { ui.q = q; drawPick(); });
	const pick = el.createDiv("mp-ddx-pick");
	const drawPick = () => {
		pick.empty();
		const q = nrm(ui.q);
		for (const g of GROUPS) {
			const items = SYMS.filter((s) => s.g === g && !ui.sel.includes(s.id) && (!q || nrm(s.l).includes(q)));
			if (!items.length) continue;
			const d = pick.createDiv("mp-ddx-grp");
			d.createDiv({ cls: "mp-ddx-grp-h", text: g });
			const c = d.createDiv("mp-k-chips");
			for (const s of items) { const b = c.createEl("button", { cls: "mp-k-chip", text: s.l }); b.onclick = () => { ui.sel.push(s.id); ui.q = ""; redraw(); }; }
		}
	};
	const opt = el.createDiv("mp-k-row");
	seg(opt, [["", "Semua usia"], ["anak", "Anak"], ["dewasa", "Dewasa"]], ui.age as "" | "anak" | "dewasa", (v) => { ui.age = v; drawRes(); }, "Kelompok usia");
	const sysSel = opt.createDiv("mp-k-field");
	sysSel.createEl("label", { cls: "mp-k-label", text: "Sistem organ" });
	const ss = sysSel.createDiv("mp-k-inbox").createEl("select", { cls: "mp-k-in mp-k-sel" });
	ss.createEl("option", { text: "Semua sistem", value: "" });
	for (const s of SKDI_SYS) { const o = ss.createEl("option", { text: s.name, value: s.id }); if (s.id === ui.sys) o.selected = true; }
	ss.onchange = () => { ui.sys = ss.value; drawRes(); };
	const res = el.createDiv();
	const drawRes = () => {
		res.empty();
		if (!ui.sel.length) { note(res, "Pilih minimal 2–3 gejala/temuan yang paling menonjol untuk hasil terbaik. Gejala yang spesifik (mis. ikterus, kaku kuduk) berbobot lebih tinggi daripada gejala umum (mis. demam).", "blue"); return; }
		const R = ddxRank(ui.sel, { free: ui.free, age: ui.age, sys: ui.sys, endemic: endemicIds(hub) });
		if (!R.length) { empty(res, "search-x", "Tidak ada penyakit yang cocok", "Coba kurangi atau ganti gejala."); return; }
		const max = R[0].score || 1;
		const c = card(res, { title: `${R.length} kemungkinan teratas`, icon: "list-ordered" });
		R.forEach((r, i) => {
			const row = c.createDiv("mp-ddx-row");
			row.style.setProperty("--c", sysColor(r.d.sys));
			row.createDiv({ cls: "mp-ddx-n", text: String(i + 1) });
			const t = row.createDiv("mp-ddx-t");
			const h = t.createDiv("mp-ddx-h");
			const a = h.createEl("a", { cls: "mp-strong", text: r.d.name }); a.onclick = () => openDisease(hub, r.d.id);
			if (r.d.icd) badge(h, r.d.icd, "teal");
			const lv = LEVELS[r.d.lvl]; if (lv) { const b = badge(h, "SKDI " + r.d.lvl); b.style.color = lv.color; b.style.borderColor = lv.color; }
			const bar = t.createDiv("mp-ddx-bar"); bar.createDiv("mp-ddx-bar-f").style.width = Math.max(6, (r.score / max) * 100) + "%";
			t.createDiv({ cls: "mp-k-muted", text: `Cocok ${r.hit.length}/${ui.sel.length}: ${r.hit.map((x) => SYMS.find((s) => s.id === x)!.l).join(", ")}${r.miss.length ? " · tidak khas: " + r.miss.map((x) => SYMS.find((s) => s.id === x)!.l).join(", ") : ""}` });
			const pen = [...(r.d.lab ?? []), ...(r.d.dx ?? [])].slice(0, 2).join(" · ");
			if (pen) t.createDiv({ cls: "mp-ddx-lab", text: "🔬 " + pen });
			const ac = t.createDiv("mp-k-row");
			btn(ac, "Materi", "book-open", () => openDisease(hub, r.d.id), "ghost");
			btn(ac, "Penunjang", "flask-conical", () => openDisease(hub, r.d.id, "diagnosis"), "ghost");
			if (r.d.rx?.length) btn(ac, "Resep", "file-text", () => openDisease(hub, r.d.id, "rx"), "ghost");
			row.createDiv({ cls: "mp-ddx-pct", text: fmtN((r.score / max) * 100, 0) + "%" });
		});
		note(res, "Urutan berdasarkan kecocokan teks gejala dengan materi penyakit MedPro, bukan probabilitas epidemiologis. Selalu pertimbangkan prevalensi lokal, kegawatan, dan pemeriksaan penunjang.", "amber");
	};
	const redraw = () => { drawSel(); drawPick(); drawRes(); };
	redraw();
}
