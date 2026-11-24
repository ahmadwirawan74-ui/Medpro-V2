/**
 * MedPro 1.3 — Pemeriksaan fisik terstruktur yang terhubung ke CPPT: pilih sistem, temuan normal terisi otomatis,
 * ketuk temuan abnormal → kalimat O (objektif) siap pakai. Temuan abnormal bisa dikirim ke Diagnosis banding
 * dan membuka materi pemeriksaan fisik terkait. Hasilnya ikut mengalir ke SBAR, surat/resume, rujukan & QR karena
 * tersimpan di catatan CPPT.
 */
import type { HubView } from "./hub-view";
import { SYMS, openDdxWith } from "./f-ddx";
import { openPf } from "./med-pfui";
import { btn } from "./kit";

/**
 * 2.1 — aturan head-to-toe: setiap sistem terdiri dari beberapa bagian (`items`). Temuan abnormal menggantikan HANYA
 * bagian yang dituju; bagian lain tetap ditulis lengkap dengan nilai normalnya. Tidak ada frasa "dalam batas normal"/"DBN".
 * abn: [label chip, kalimat temuan, kunci bagian yang digantikan]
 */
export interface PfSys { id: string; t: string; ic: string; items: [string, string, string][]; abn: [string, string, string][]; flow?: string }
export const PFS: PfSys[] = [
	{ id: "ku", t: "Keadaan umum", ic: "🧍", items: [["ku", "Keadaan umum", "tampak sakit ringan"], ["ks", "Kesadaran", "kompos mentis, GCS E4V5M6"], ["gz", "Gizi", "kesan gizi cukup"]],
		abn: [["Sakit sedang", "tampak sakit sedang", "ku"], ["Sakit berat", "tampak sakit berat", "ku"], ["Kesakitan", "tampak kesakitan", "ku"], ["Sesak", "tampak sesak", "ku"], ["Pucat", "tampak pucat", "ku"], ["Dehidrasi", "tampak dehidrasi", "ku"], ["Gelisah", "gelisah", "ks"], ["Somnolen", "somnolen", "ks"], ["Gizi kurang", "kesan gizi kurang", "gz"], ["Obesitas", "kesan obesitas", "gz"]], flow: "umum" },
	{ id: "kepala", t: "Kepala", ic: "🙂", items: [["bt", "Bentuk", "normosefal, tidak ada jejas"], ["rb", "Rambut", "hitam, distribusi merata, tidak mudah dicabut"]],
		abn: [["Hematoma", "hematoma kepala", "bt"], ["Vulnus", "vulnus laseratum di kepala", "bt"], ["Rambut mudah dicabut", "rambut kemerahan, jarang, mudah dicabut", "rb"]] },
	{ id: "mata", t: "Mata", ic: "👁️", items: [["kj", "Konjungtiva", "anemis (−/−), hiperemis (−/−)"], ["sk", "Sklera", "ikterik (−/−)"], ["pp", "Pupil", "bulat isokor 3 mm/3 mm, refleks cahaya langsung & tidak langsung (+/+)"], ["pb", "Palpebra & bola mata", "edema palpebra (−/−), mata cekung (−/−)"]],
		abn: [["Konjungtiva anemis", "konjungtiva anemis (+/+)", "kj"], ["Konjungtiva hiperemis", "konjungtiva hiperemis (+/+)", "kj"], ["Sklera ikterik", "sklera ikterik (+/+)", "sk"], ["Pupil anisokor", "pupil anisokor", "pp"], ["Pupil miosis", "pupil miosis pinpoint", "pp"], ["Mata cekung", "mata cekung (+/+)", "pb"], ["Edema palpebra", "edema palpebra (+/+)", "pb"]], flow: "mata" },
	{ id: "tht", t: "Telinga, hidung, tenggorok", ic: "👂", items: [["tl", "Telinga", "sekret (−/−), membran timpani intak, refleks cahaya (+/+)"], ["hd", "Hidung", "sekret (−), napas cuping hidung (−), deviasi septum (−)"], ["mt", "Mulut", "mukosa bibir lembap, sianosis (−), lidah bersih"], ["fr", "Faring & tonsil", "faring hiperemis (−), tonsil T1/T1, detritus (−)"]],
		abn: [["Sekret telinga", "sekret liang telinga (+)", "tl"], ["MT perforasi", "membran timpani perforasi", "tl"], ["MT hiperemis", "membran timpani hiperemis, bulging", "tl"], ["Rinore", "rinore (+)", "hd"], ["Napas cuping hidung", "napas cuping hidung (+)", "hd"], ["Bibir kering", "mukosa bibir kering", "mt"], ["Sianosis sentral", "sianosis sentral (+)", "mt"], ["Lidah kotor", "lidah kotor (coated tongue), tepi hiperemis", "mt"], ["Faring hiperemis", "faring hiperemis (+)", "fr"], ["Tonsil membesar", "tonsil T3/T3 hiperemis", "fr"], ["Detritus", "tonsil hiperemis dengan detritus (+)", "fr"]], flow: "tht" },
	{ id: "leher", t: "Leher", ic: "🧣", items: [["jv", "JVP", "5+2 cmH₂O"], ["tr", "Trakea", "di tengah"], ["kg", "KGB", "tidak teraba membesar"], ["ti", "Tiroid", "tidak teraba membesar"], ["kk", "Kaku kuduk", "(−)"]],
		abn: [["JVP meningkat", "JVP 5+4 cmH₂O (meningkat)", "jv"], ["Deviasi trakea", "deviasi trakea", "tr"], ["KGB membesar", "pembesaran KGB leher", "kg"], ["Struma", "pembesaran tiroid", "ti"], ["Kaku kuduk", "kaku kuduk (+)", "kk"]] },
	{ id: "paru", t: "Toraks & paru", ic: "🫁", items: [["in", "Inspeksi", "dada simetris statis & dinamis, retraksi (−)"], ["pa", "Palpasi", "fremitus taktil simetris kanan = kiri"], ["pe", "Perkusi", "sonor di kedua lapang paru"], ["au", "Auskultasi", "suara napas vesikuler (+/+), ronki (−/−), wheezing (−/−)"]],
		abn: [["Retraksi", "retraksi interkostal & subkosta (+)", "in"], ["Takipnea", "takipnea, retraksi (−)", "in"], ["Asimetris", "gerak dada tertinggal sisi sakit", "in"], ["Fremitus ↓", "fremitus taktil menurun sisi sakit", "pa"], ["Redup", "perkusi redup", "pe"], ["Hipersonor", "perkusi hipersonor", "pe"], ["Ronki", "suara napas vesikuler (+/+), ronki basah halus (+)", "au"], ["Wheezing", "suara napas vesikuler (+/+), ekspirasi memanjang, wheezing (+/+)", "au"], ["SN ↓ kanan", "suara napas menurun di hemitoraks kanan", "au"], ["SN ↓ kiri", "suara napas menurun di hemitoraks kiri", "au"], ["Stridor", "stridor inspirasi (+)", "au"]], flow: "respirasi" },
	{ id: "jantung", t: "Jantung", ic: "🫀", items: [["in", "Inspeksi", "iktus kordis tidak tampak"], ["pa", "Palpasi", "iktus kordis teraba di ICS V linea midklavikula kiri, thrill (−)"], ["pe", "Perkusi", "batas jantung dalam ukuran normal"], ["au", "Auskultasi", "bunyi jantung I–II reguler, murmur (−), gallop (−)"]],
		abn: [["Iktus bergeser", "iktus kordis bergeser ke lateral", "pa"], ["Kardiomegali", "batas jantung kiri melebar (kardiomegali)", "pe"], ["Murmur sistolik", "bunyi jantung I–II reguler, murmur sistolik (+)", "au"], ["Murmur diastolik", "bunyi jantung I–II reguler, murmur diastolik (+)", "au"], ["Gallop S3", "bunyi jantung I–II reguler, gallop S3 (+)", "au"], ["Ireguler", "bunyi jantung I–II ireguler", "au"], ["BJ melemah", "bunyi jantung menjauh/melemah", "au"]], flow: "kardio" },
	{ id: "abdomen", t: "Abdomen", ic: "🫃", items: [["in", "Inspeksi", "datar, distensi (−)"], ["au", "Auskultasi", "bising usus (+) normal"], ["pa", "Palpasi", "supel, nyeri tekan (−), hepar dan lien tidak teraba"], ["pe", "Perkusi", "timpani, shifting dullness (−), nyeri ketok kostovertebra (−/−)"]],
		abn: [["Distensi", "distensi abdomen", "in"], ["BU ↑", "bising usus meningkat", "au"], ["BU ↓", "bising usus menurun", "au"], ["NT epigastrium", "supel, nyeri tekan epigastrium (+), hepar dan lien tidak teraba", "pa"], ["NT kanan atas", "nyeri tekan kuadran kanan atas, Murphy sign (+)", "pa"], ["NT McBurney", "nyeri tekan McBurney (+), Rovsing (+)", "pa"], ["NT suprapubik", "nyeri tekan suprapubik (+)", "pa"], ["Defans", "defans muskular (+)", "pa"], ["Hepatomegali", "hepar teraba 3 jari di bawah arkus kosta", "pa"], ["Splenomegali", "lien teraba (Schuffner II)", "pa"], ["Asites", "redup, shifting dullness (+)", "pe"], ["Nyeri ketok CVA", "timpani, nyeri ketok kostovertebra (+)", "pe"]], flow: "abdomen" },
	{ id: "ekst", t: "Ekstremitas", ic: "🦵", items: [["ak", "Akral", "hangat, kering, merah"], ["cr", "CRT", "< 2 detik"], ["ed", "Edema", "(−/−)"], ["sn", "Sianosis & jari", "sianosis perifer (−), jari tabuh (−)"]],
		abn: [["Akral dingin", "dingin, lembap", "ak"], ["CRT > 2 dtk", "> 2 detik", "cr"], ["Edema tungkai", "pitting kedua tungkai (+/+)", "ed"], ["Sianosis", "sianosis perifer (+)", "sn"], ["Jari tabuh", "jari tabuh (clubbing) (+)", "sn"]] },
	{ id: "kulit", t: "Kulit", ic: "🖐️", items: [["tg", "Turgor", "kembali cepat"], ["wr", "Warna & lesi", "ikterik (−), petekie (−), ruam (−)"]],
		abn: [["Turgor ↓", "kembali lambat", "tg"], ["Petekie", "petekie (+), uji tourniquet (+)", "wr"], ["Ikterik", "kulit ikterik", "wr"], ["Ruam", "ruam makulopapular", "wr"]] },
	{ id: "neuro", t: "Neurologis", ic: "🧠", items: [["gc", "GCS", "E4V5M6"], ["nk", "Nervi kranialis", "N. I–XII tidak ada paresis, wajah simetris, lidah di tengah"], ["mo", "Motorik", "kekuatan 5/5/5/5, tonus normal"], ["rf", "Refleks", "refleks fisiologis (+2) simetris, refleks patologis (−)"], ["rm", "Rangsang meningeal", "kaku kuduk (−), Kernig (−), Brudzinski (−)"], ["se", "Sensorik", "raba & nyeri simetris kanan = kiri"]],
		abn: [["Penurunan kesadaran", "penurunan kesadaran (isi E_V_M_)", "gc"], ["Parese N.VII", "paresis N. VII sentral", "nk"], ["Hemiparesis kanan", "hemiparesis dekstra (kekuatan ...)", "mo"], ["Hemiparesis kiri", "hemiparesis sinistra (kekuatan ...)", "mo"], ["Babinski (+)", "refleks fisiologis meningkat, Babinski (+)", "rf"], ["Kaku kuduk", "kaku kuduk (+)", "rm"], ["Hipestesi", "hipestesi (lokasi ...)", "se"], ["Afasia", "afasia motorik", "nk"]], flow: "neuro" },
];
/** Template per kasus: sistem yang diperiksa + temuan abnormal yang lazim (tinggal diedit). */
export const PF_TPL: { id: string; t: string; abn: Record<string, string[]> }[] = [
	{ id: "normal", t: "Head-to-toe normal", abn: {} },
	{ id: "ispa", t: "Demam & ISPA", abn: { tht: ["Faring hiperemis", "Rinore"] } },
	{ id: "pneu", t: "Pneumonia", abn: { ku: ["Sesak"], paru: ["Takipnea", "Ronki"] } },
	{ id: "asma", t: "Asma eksaserbasi", abn: { ku: ["Sesak"], paru: ["Retraksi", "Wheezing"] } },
	{ id: "dispepsia", t: "Dispepsia / gastritis", abn: { abdomen: ["NT epigastrium"] } },
	{ id: "apendisitis", t: "Curiga apendisitis", abn: { ku: ["Kesakitan"], abdomen: ["NT McBurney"] } },
	{ id: "diare", t: "Diare dengan dehidrasi", abn: { ku: ["Dehidrasi"], mata: ["Mata cekung"], tht: ["Bibir kering"], kulit: ["Turgor ↓"], abdomen: ["BU ↑"] } },
	{ id: "dbd", t: "Dengue", abn: { kulit: ["Petekie"] } },
	{ id: "tifoid", t: "Demam tifoid", abn: { tht: ["Lidah kotor"], abdomen: ["NT epigastrium"] } },
	{ id: "chf", t: "Gagal jantung", abn: { leher: ["JVP meningkat"], paru: ["Ronki"], jantung: ["Kardiomegali", "Gallop S3"], ekst: ["Edema tungkai"] } },
	{ id: "stroke", t: "Stroke", abn: { neuro: ["Hemiparesis kanan", "Parese N.VII", "Babinski (+)"] } },
	{ id: "anemia", t: "Anemia", abn: { ku: ["Pucat"], mata: ["Konjungtiva anemis"] } },
];
export interface PfState { on: Record<string, boolean>; abn: Record<string, string[]>; free: Record<string, string> }
export const newPfState = (): PfState => ({ on: {}, abn: {}, free: {} });
/** Susun kalimat O dari pilihan. */
export function pfText(st: PfState): string {
	const L: string[] = [];
	for (const s of PFS) {
		if (!st.on[s.id]) continue;
		const chosen = (st.abn[s.id] ?? []).map((k) => s.abn.find((a) => a[0] === k)).filter((x): x is [string, string, string] => !!x);
		const parts = s.items.map(([key, label, normal]) => { const ab = chosen.filter((a) => a[2] === key).map((a) => a[1]); return `${label}: ${ab.length ? ab.join(", ") : normal}`; });
		const fr = st.free[s.id]?.trim();
		L.push(`${s.t} — ${parts.join("; ")}${fr ? "; " + fr : ""}.`);
	}
	return L.join("\n");
}
/** Id gejala Diagnosis banding yang cocok dengan temuan abnormal. */
export function pfToSyms(st: PfState): string[] {
	const ids = new Set<string>();
	for (const s of PFS) for (const k of st.abn[s.id] ?? []) { const t = (s.abn.find((a) => a[0] === k)?.[1] ?? k).toLowerCase() + " " + k.toLowerCase(); for (const y of SYMS) if (y.re.test(t)) ids.add(y.id); }
	return [...ids];
}
/** Panel PF terstruktur (dipakai di editor CPPT). */
export function pfPanel(hub: HubView, host: HTMLElement, st: PfState, onInsert: (t: string) => void) {
	const w = host.createDiv("mp-pfx");
	const head = w.createDiv("mp-pfx-head");
	head.createSpan({ cls: "mp-strong", text: "🩺 Pemeriksaan fisik terstruktur" });
	head.createSpan({ cls: "mp-k-muted", text: "Head-to-toe: setiap bagian yang normal ditulis lengkap dengan nilainya. Ketuk temuan abnormal untuk mengganti bagian itu saja." });
	const tplRow = w.createDiv("mp-k-row mp-k-wrap");
	btn(tplRow, "Isi head-to-toe normal", "list-checks", () => { for (const x of PFS) st.on[x.id] = true; st.abn = {}; draw(); }, "soft");
	const sel = tplRow.createEl("select", { cls: "mp-k-in mp-k-sel" }); sel.createEl("option", { text: "Template kasus…", value: "" });
	for (const t of PF_TPL) sel.createEl("option", { text: t.t, value: t.id });
	sel.onchange = () => { const t = PF_TPL.find((x) => x.id === sel.value); if (!t) return; for (const x of PFS) st.on[x.id] = true; st.abn = JSON.parse(JSON.stringify(t.abn)); sel.value = ""; draw(); };
	const sysRow = w.createDiv("mp-pfx-sys");
	const body = w.createDiv("mp-pfx-body");
	const prev = w.createDiv("mp-pfx-prev");
	const draw = () => {
		sysRow.empty(); body.empty();
		for (const s of PFS) { const b = sysRow.createEl("button", { cls: "mp-pfx-s" + (st.on[s.id] ? " is-on" : "") + ((st.abn[s.id] ?? []).length ? " is-abn" : ""), text: `${s.ic} ${s.t}` }); b.onclick = () => { st.on[s.id] = !st.on[s.id]; draw(); }; }
		for (const s of PFS) {
			if (!st.on[s.id]) continue;
			const c = body.createDiv("mp-pfx-card");
			const h = c.createDiv("mp-pfx-ch"); h.createSpan({ cls: "mp-strong", text: `${s.ic} ${s.t}` });
			if (s.flow) { const l = h.createEl("button", { cls: "mp-pfx-link", text: "materi ↗" }); l.onclick = () => openPf(hub, s.flow!); }
			const chips = c.createDiv("mp-k-chips");
			for (const [k] of s.abn) { const on = (st.abn[s.id] ?? []).includes(k); const b = chips.createEl("button", { cls: "mp-k-chip" + (on ? " is-on is-red" : ""), text: k }); b.onclick = () => { const a = (st.abn[s.id] ??= []); const i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else a.push(k); draw(); }; }
			const fi = c.createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: "Temuan lain (opsional)…" } }); fi.value = st.free[s.id] ?? ""; fi.oninput = () => { st.free[s.id] = fi.value; drawPrev(); };
		}
		drawPrev();
	};
	const drawPrev = () => {
		prev.empty();
		const t = pfText(st); if (!t) return;
		prev.createDiv({ cls: "mp-pfx-text", text: t });
		const r = prev.createDiv("mp-k-row");
		btn(r, "Masukkan ke O", "corner-down-left", () => { onInsert(t); }, "primary");
		const syms = pfToSyms(st);
		if (syms.length) btn(r, `Diagnosis banding (${syms.length} temuan)`, "list-tree", () => openDdxWith(hub, syms), "soft");
		btn(r, "Reset", "rotate-ccw", () => { st.on = {}; st.abn = {}; st.free = {}; draw(); }, "ghost");
	};
	draw();
	return w;
}
