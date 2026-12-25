/**
 * MedPro 7.0 → 9.3.0 — Rehab & Olahraga: catatan sesi, resep latihan (FITT-VP, zona, kalori, 1RM), tes fungsional, dan jurnal.
 * Halaman, pustaka, program, pemutar sesi, dan ruang klinis sekarang ada di `studio/`. Bentuk data `rehab7` tidak berubah; hanya kolom `ke` (pasien) yang bertambah.
 */
import { Notice, normalizePath } from "obsidian";
import { pasangIkon as setIcon } from "../ui/ikon-aman";
import type { HubView } from "../hub-view";
import { store, uid } from "../kit";
import { dsBtn, dsConfirm, dsDrawer, dsEmpty } from "../ui/ds";
import { play } from "../sound";
import { arenaAddXp } from "../arena";
import { bukaAlatIP } from "../instruments/ui/umum";
import { kcalPerMin } from "./lib";
import { langsung } from "./studio/langsung";
import { renderStudio } from "./studio/halaman";
import { pergi9, S9, type Rute } from "./studio/inti";
import { progDari, progUntukPenyakit } from "./studio/program2";

// ==================================================================== data pengguna
interface Item { x: string; d: string }
interface Routine { id: string; t: string; items: Item[]; upd: number }
interface Sess { id: string; t: number; title: string; src: string; ref?: string; ph?: number; min: number; aer: number; lt: number; str: boolean; rpe?: number; p0?: number; p1?: number; note?: string; done?: number; total?: number }
interface TestRec { id: string; t: number; k: string; v: number; txt: string; ke?: string }
interface Assign { id: string; name: string; prog: string; ph: number; t: number; note: string; ke?: string }
interface RS { v: number; prog: string; ph: number; start: number; rest: number; kg: number; target: number; rut: Routine[]; log: Sess[]; tests: TestRec[]; pts: Assign[]; fitt: { age: number; sex: "l" | "p"; kg: number; cm: number; hr: number; bb: boolean; act: boolean; sym: boolean; cond: string[] } }
const S = (h: HubView) => store<RS>(h, "rehab7", () => ({ v: 1, prog: "", ph: 0, start: 0, rest: 30, kg: 60, target: 150, rut: [], log: [], tests: [], pts: [], fitt: { age: 40, sex: "l", kg: 60, cm: 165, hr: 72, bb: false, act: false, sym: false, cond: [] } }));
const save = (h: HubView) => h.plugin.requestSave();
const DAY = 864e5;
const weekStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const ic = (el: HTMLElement, n: string, cls = "mp-rh-ic") => setIcon(el.createSpan({ cls, attr: { "aria-hidden": "true" } }), n);
const fmt = (n: number, d = 0) => n.toLocaleString("id-ID", { maximumFractionDigits: d });

/** Menit setara intensitas sedang dari lab lari: lari dihitung dua kali (WHO: 75 menit berat = 150 menit sedang). */
const aerRute = (r: Rute) => (r.dur / 60) * (r.jenis === "lari" ? 2 : 1);
const ruteMinggu = (h: HubView, w0: number) => S9(h).p.lari.filter((r) => r.t0 >= w0 && r.t0 < w0 + 7 * DAY);
export const rehabWeekMin = (h: HubView): number => weekStats(h).aer;
function weekStats(h: HubView, w0 = weekStart()) {
	const L = S(h).log.filter((s) => s.t >= w0 && s.t < w0 + 7 * DAY), R = ruteMinggu(h, w0);
	return { aer: Math.round(L.reduce((a, s) => a + s.aer, 0) + R.reduce((a, r) => a + aerRute(r), 0)), lt: Math.round(L.reduce((a, s) => a + s.lt, 0)), str: L.filter((s) => s.str).length, n: L.length + R.length };
}
function streakDays(h: HubView): number {
	const days = new Set([...S(h).log.map((s) => s.t), ...S9(h).p.lari.map((r) => r.t0)].map((t) => new Date(t).toDateString()));
	let d = new Date(); if (!days.has(d.toDateString())) d = new Date(Date.now() - DAY);
	let n = 0; while (days.has(d.toDateString()) && n < 999) { n++; d = new Date(d.getTime() - DAY); }
	return n;
}

// ==================================================================== dipakai studio
export const lama7 = (h: HubView) => S(h);
export const simpan7 = save;
export const logLama = (h: HubView) => S(h).log;
/** Catatan ringkas sesi pribadi; sumber menit aerobik mingguan dan widget Beranda. */
export function catatLama(h: HubView, r: Omit<Sess, "id" | "t" | "lt"> & { lt?: number }) { S(h).log.push({ id: uid(), t: Date.now(), ...r, lt: r.lt ?? 0 }); save(h); }
export interface Lama { jn: "tes" | "prog"; id: string; t: number; nama: string; teks: string; k?: string; v?: number }
const NAMA_TES: Record<string, string> = { "6mwt": "Jalan 6 menit", tug: "Timed Up and Go", "30cst": "Duduk–berdiri 30 detik", "5sts": "Duduk–berdiri 5 kali", gait: "Kecepatan jalan", grip: "Kekuatan genggam", sppb: "SPPB", sarcf: "SARC-F" };
/** Catatan versi lama yang belum punya identitas pasien. Tidak pernah ditebak pemiliknya. */
export function ambilLama(h: HubView): Lama[] { const s = S(h); return [...s.tests.filter((x) => !x.ke).map((x): Lama => ({ jn: "tes", id: x.id, t: x.t, nama: NAMA_TES[x.k] ?? x.k, teks: x.txt, k: x.k, v: x.v })), ...s.pts.filter((x) => !x.ke).map((x): Lama => ({ jn: "prog", id: x.id, t: x.t, nama: progDari(x.prog)?.t ?? x.prog, teks: `untuk “${x.name}”, fase ${x.ph + 1}${x.note ? `, ${x.note}` : ""}` }))].sort((a, b) => b.t - a.t); }
export function lepasLama(h: HubView, x: Lama, pid: string) { const s = S(h), r = (x.jn === "tes" ? s.tests : s.pts).find((q) => q.id === x.id); if (r) { r.ke = pid; save(h); } }
export { weekStats, streakDays, logActivity, prescription, tests, journal };
/** Buka program tertentu dari halaman lain (mis. halaman penyakit). */
export function openRehabProgram(h: HubView, id: string) { pergi9(h, { b: "rehab", s: "program", a: id }); }
export const renderRehab = (h: HubView, el: HTMLElement) => renderStudio(h, el);

export const QUICK: { id: string; t: string; ic: string; sub: string; items: [string, string][] }[] = [
	{ id: "kantor", t: "Peregangan kantor", ic: "monitor", sub: "±10 menit · leher, bahu, punggung & panggul", items: [["chin-tuck", "2x10@5"], ["neck-side", "1x20d/s"], ["scap-squeeze", "2x10@5"], ["thoracic-ext", "2x10"], ["doorway", "1x30d"], ["hip-flexor", "1x30d/s"], ["hamstring", "1x30d/s"], ["calf-stretch", "1x30d/s"]] },
	{ id: "kuat", t: "Kekuatan tanpa alat", ic: "dumbbell", sub: "±20 menit · seluruh tubuh di rumah", items: [["mini-squat", "3x12"], ["wall-pushup", "3x12"], ["bridge", "3x12"], ["bird-dog", "3x8/s"], ["plank", "3x30d"], ["calf-raise", "3x15"], ["step-up", "2x10/s"]] },
	{ id: "seimbang", t: "Keseimbangan & kaki kuat", ic: "accessibility", sub: "±15 menit · cocok untuk lansia", items: [["sit-stand", "2x10"], ["calf-raise", "2x12"], ["stand-abd", "2x10/s"], ["tandem", "3x15d"], ["sl-stand", "3x10d/s"], ["tandem-walk", "2x10"], ["stepping", "2x10/s"]] },
	{ id: "punggung", t: "Punggung sehat", ic: "bone", sub: "±12 menit · mobilitas & stabilitas", items: [["cat-cow", "2x10"], ["pelvic-tilt", "2x10@5"], ["bird-dog", "2x8@5/s"], ["bridge", "2x12"], ["side-plank", "2x20d/s"], ["child-pose", "1x30d"]] },
	{ id: "napas", t: "Napas & relaksasi", ic: "wind", sub: "±6 menit · redakan sesak & tegang", items: [["diaphragm", "2x10"], ["pursed-lip", "2x10"], ["child-pose", "2x30d"], ["trunk-rot", "1x10/s"]] },
];

// ==================================================================== kartu & bagian kecil
function sec(parent: HTMLElement, title: string, glyph: string, sub?: string): HTMLElement {
	const s = parent.createEl("section", { cls: "mp-k-card mp-rh-sec" });
	const hd = s.createDiv("mp-k-card-h mp-rh-sec-h"); ic(hd, glyph); hd.createEl("h3", { text: title });
	if (sub) s.createDiv({ cls: "mp-rh-sub", text: sub });
	return s;
}
function note(parent: HTMLElement, tone: "red" | "amber" | "green" | "blue", title: string, lines: string[]) {
	const n = parent.createDiv("mp-k-alert is-" + tone);
	const hd = n.createDiv("mp-k-alert-h"); ic(hd, tone === "red" ? "octagon-alert" : tone === "amber" ? "triangle-alert" : tone === "green" ? "circle-check" : "info"); hd.createSpan({ text: title });
	const ul = n.createEl("ul"); for (const l of lines) ul.createEl("li", { text: l });
}

function logActivity(h: HubView) {
	const s = S(h);
	dsDrawer(h.contentEl, "Catat aktivitas", (body, close) => {
		body.addClass("mp-rh-form");
		const TYPES: [string, string, number, number][] = [["Jalan kaki", "footprints", 3.5, 4.3], ["Lari", "zap", 8.3, 9.8], ["Bersepeda", "bike", 4.0, 8.0], ["Renang", "waves", 5.8, 9.8], ["Senam/aerobik", "music", 5.0, 7.3], ["Futsal/sepak bola", "goal", 7.0, 10.0], ["Bulu tangkis", "feather", 5.5, 7.0], ["Yoga/peregangan", "flower-2", 2.5, 4.0], ["Latihan beban", "dumbbell", 3.5, 6.0], ["Lainnya", "activity", 3.5, 6.0]];
		let ty = 0, int: "ringan" | "sedang" | "berat" = "sedang";
		const tl = body.createDiv("mp-rh-chips");
		TYPES.forEach(([t, g], i) => { const b = tl.createEl("button", { cls: "mp-k-chip" + (i === ty ? " is-on" : ""), attr: { type: "button" } }); ic(b, g); b.createSpan({ text: t }); b.onclick = () => { ty = i; tl.querySelectorAll(".mp-k-chip").forEach((x, k) => x.toggleClass("is-on", k === i)); upd(); }; });
		const row = body.createDiv("mp-rh-grid2");
		const min = numField(row, "Durasi (menit)", 30, 1, 600);
		const kg = numField(row, "Berat badan (kg)", s.kg, 20, 300);
		body.createDiv({ cls: "mp-rh-lbl", text: "Intensitas" });
		const seg = body.createDiv("mp-k-seg");
		for (const [v, l] of [["ringan", "Ringan · bisa bernyanyi"], ["sedang", "Sedang · bisa bicara"], ["berat", "Berat · sulit bicara"]] as const) {
			const b = seg.createEl("button", { cls: "mp-k-seg-b" + (int === v ? " is-on" : ""), text: l, attr: { type: "button" } });
			b.onclick = () => { int = v; seg.querySelectorAll("button").forEach((x) => x.toggleClass("is-on", x === b)); upd(); };
		}
		const out = body.createDiv("mp-rh-out");
		const upd = () => {
			const [, , mMod, mVig] = TYPES[ty]; const met = int === "berat" ? mVig : int === "sedang" ? mMod : Math.max(2, mMod - 1.5);
			out.setText(`≈ ${fmt(kcalPerMin(met, +kg.value || s.kg) * (+min.value || 0))} kkal · ${met} MET · ${int === "ringan" ? "tidak dihitung ke target aerobik" : int === "berat" ? "dihitung 2× ke target (setara sedang)" : "dihitung ke target aerobik"}`);
		};
		min.oninput = upd; kg.oninput = upd; upd();
		const rp = numField(body, "RPE sesi 0–10 (untuk beban latihan)", 5, 0, 10);
		const nt = body.createEl("input", { cls: "mp-ds-input mp-rh-input", type: "text", attr: { placeholder: "Catatan (opsional)" } });
		dsBtn(body, "Simpan", { icon: "check", variant: "primary", on: () => {
			const m = Math.max(1, Math.round(+min.value || 0)); s.kg = +kg.value || s.kg;
			const t = TYPES[ty][0];
			s.log.push({ id: uid(), t: Date.now(), title: t, src: "manual", min: m, aer: int === "sedang" ? m : int === "berat" ? 2 * m : 0, lt: int === "ringan" ? m : 0, str: t === "Latihan beban", rpe: rp.value === "" ? undefined : Math.max(0, Math.min(10, +rp.value)), note: nt.value.trim() || undefined });
			save(h); arenaAddXp(h, 5); play("coin"); close(); h.renderPage(); new Notice(`${t} ${m} menit dicatat`);
		} });
	});
}
function numField(parent: HTMLElement, label: string, val: number, min: number, max: number, step = 1): HTMLInputElement {
	const l = parent.createEl("label", { cls: "mp-rh-field" }); l.createSpan({ text: label });
	const i = l.createEl("input", { cls: "mp-ds-input mp-rh-input", type: "number", attr: { min: String(min), max: String(max), step: String(step), inputmode: "decimal" } });
	i.value = String(val); return i;
}

// ==================================================================== PROGRAM

// ==================================================================== DETAIL LATIHAN

// ==================================================================== PUSTAKA

// ==================================================================== PEMUTAR SESI

// ==================================================================== RESEP LATIHAN (FITT-VP)
const CONDS: [string, string, string][] = [["ht", "Hipertensi", "ht"], ["dm", "Diabetes", "dm"], ["jantung", "Penyakit jantung", "jantung"], ["paru", "PPOK/asma", "paru"], ["obes", "Obesitas", "obes"], ["osteo", "Osteoporosis", "osteoporosis"], ["oa", "Osteoartritis", "oa"], ["hamil", "Hamil", "hamil"], ["kanker", "Kanker", "onko"]];
function prescription(h: HubView, el: HTMLElement) {
	const s = S(h), f = s.fitt;
	const c = sec(el, "Data pasien", "user-round");
	const g = c.createDiv("mp-rh-grid3");
	const age = numField(g, "Usia (tahun)", f.age, 5, 110), kg = numField(g, "BB (kg)", f.kg, 20, 300), cm = numField(g, "TB (cm)", f.cm, 80, 230), hr = numField(g, "Denyut istirahat (x/mnt)", f.hr, 30, 140);
	const sx = c.createDiv("mp-k-seg");
	for (const [v, l] of [["l", "Laki-laki"], ["p", "Perempuan"]] as const) { const b = sx.createEl("button", { cls: "mp-k-seg-b" + (f.sex === v ? " is-on" : ""), text: l, attr: { type: "button" } }); b.onclick = () => { f.sex = v; sx.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === b)); calc(); }; }
	const tg = (label: string, k: "bb" | "act" | "sym") => { const b = c.createEl("label", { cls: "mp-rh-check" }); const i = b.createEl("input", { type: "checkbox" }); i.checked = f[k]; b.createSpan({ text: label }); i.onchange = () => { f[k] = i.checked; calc(); }; };
	tg("Rutin berolahraga ≥ 30 menit intensitas sedang, ≥ 3×/minggu selama ≥ 3 bulan", "act");
	tg("Ada gejala saat aktivitas (nyeri dada, sesak tidak wajar, pusing/pingsan, berdebar, klaudikasio, edema tungkai)", "sym");
	tg("Minum penyekat beta", "bb");
	c.createDiv({ cls: "mp-rh-lbl", text: "Kondisi penyerta" });
	const cc = c.createDiv("mp-rh-chips");
	for (const [id, l] of CONDS) { const b = cc.createEl("button", { cls: "mp-k-chip" + (f.cond.includes(id) ? " is-on" : ""), text: l, attr: { type: "button", "aria-pressed": String(f.cond.includes(id)) } }); b.onclick = () => { f.cond = f.cond.includes(id) ? f.cond.filter((x) => x !== id) : [...f.cond, id]; b.toggleClass("is-on", f.cond.includes(id)); b.setAttr("aria-pressed", String(f.cond.includes(id))); calc(); }; }
	const out = el.createDiv();
	for (const i of [age, kg, cm, hr]) i.oninput = () => calc();
	function calc() {
		f.age = +age.value || f.age; f.kg = +kg.value || f.kg; f.cm = +cm.value || f.cm; f.hr = +hr.value || f.hr; s.kg = f.kg; save(h);
		out.empty();
		const cmr = f.cond.some((x) => ["ht", "dm", "jantung"].includes(x));
		// skrining ACSM
		const scr = f.sym ? ["red", "Hentikan/tunda latihan dan dapatkan izin medis terlebih dahulu (ada gejala).", ""] as const
			: !f.act && cmr ? ["amber", "Disarankan izin medis sebelum mulai latihan. Setelah itu mulai intensitas ringan–sedang dan naikkan bertahap.", ""] as const
			: f.act && cmr ? ["amber", "Boleh melanjutkan intensitas sedang. Izin medis dianjurkan sebelum naik ke intensitas berat.", ""] as const
			: !f.act ? ["green", "Tidak perlu izin medis. Mulai ringan–sedang lalu naikkan bertahap.", ""] as const
			: ["green", "Lanjutkan latihan sedang–berat dan naikkan bertahap.", ""] as const;
		note(out, scr[0], "Skrining pra-partisipasi (algoritme ACSM)", [scr[1], "Penyakit kardiovaskular, metabolik (diabetes) atau ginjal yang diketahui mengubah rekomendasi; hipertensi saja dinilai klinis."]);
		const mx = Math.round(208 - 0.7 * f.age), hrr = mx - f.hr, z = (p: number) => Math.round(f.hr + (hrr * p) / 100);
		const zc = sec(out, "Zona intensitas", "heart-pulse", `Denyut maksimal (Tanaka) ${mx} x/mnt · cadangan denyut ${hrr} x/mnt (Karvonen)`);
		const tb = zc.createEl("table", { cls: "mp-rh-table" });
		const tr = (cells: string[], th = false) => { const r = tb.createEl("tr"); for (const x of cells) r.createEl(th ? "th" : "td", { text: x }); };
		tr(["Intensitas", "% cadangan denyut", "Denyut target", "RPE 6–20", "CR10", "Uji bicara"], true);
		tr(["Ringan", "30–39%", `${z(30)}–${z(39)}`, "9–11", "2", "Bisa bernyanyi"]);
		tr(["Sedang", "40–59%", `${z(40)}–${z(59)}`, "12–13", "3–4", "Bisa bicara, tidak bisa bernyanyi"]);
		tr(["Berat", "60–89%", `${z(60)}–${z(89)}`, "14–17", "5–6", "Hanya beberapa kata"]);
		if (f.bb) zc.createDiv({ cls: "mp-k-alert is-amber", text: "Penyekat beta menumpulkan respons denyut — gunakan RPE 12–13 (sedang) dan uji bicara, bukan denyut target." });
		const fc = sec(out, "Resep FITT-VP", "clipboard-list", "Frekuensi · Intensitas · Waktu · Tipe · Volume · Progresi");
		const lansia = f.age >= 65;
		const rows: [string, string, string, string, string][] = [
			["Aerobik", "3–5 hari/minggu", "Sedang (40–59%) atau berat (60–89%)", "150–300 mnt sedang atau 75–150 mnt berat per minggu", "Jalan cepat, sepeda, renang, senam"],
			["Kekuatan", "2–3 hari/minggu (tidak berturut-turut)", lansia || !f.act ? "40–50% 1RM (pemula/lansia) → 60–70%" : "60–70% 1RM (RPE 5–6/10)", "8–10 latihan otot besar, 1–3 set × 8–12 repetisi", "Beban bebas, band, berat badan, mesin"],
			["Kelenturan", "≥ 2–3 hari/minggu", "Sampai terasa tegang ringan", lansia ? "Tahan 30–60 detik, 2–4 kali" : "Tahan 10–30 detik, 2–4 kali", "Peregangan statis/dinamis otot utama"],
			["Neuromotor/keseimbangan", lansia ? "≥ 3 hari/minggu (wajib untuk lansia)" : "2–3 hari/minggu", "—", "20–30 menit", "Latihan keseimbangan, tai chi, yoga"],
		];
		const t2 = fc.createEl("table", { cls: "mp-rh-table" });
		const r0 = t2.createEl("tr"); for (const x of ["Komponen", "Frekuensi", "Intensitas", "Waktu/volume", "Tipe"]) r0.createEl("th", { text: x });
		for (const r of rows) { const rr = t2.createEl("tr"); for (const x of r) rr.createEl("td", { text: x }); }
		fc.createDiv({ cls: "mp-rh-sub", text: "Progresi: naikkan durasi dahulu, lalu frekuensi, terakhir intensitas — sekitar 5–10% per minggu. Kurangi waktu duduk; aktivitas apa pun lebih baik daripada tidak sama sekali (WHO 2020)." });
		for (const id of f.cond) {
			const p = progDari(CONDS.find((x) => x[0] === id)?.[2] ?? ""); if (!p) continue;
			const n = out.createDiv("mp-k-alert is-blue"); const hd = n.createDiv("mp-k-alert-h"); ic(hd, p.ic); hd.createSpan({ text: p.t });
			const ul = n.createEl("ul"); for (const x of [...p.pre, ...p.red.slice(0, 1)]) ul.createEl("li", { text: x });
			const b = n.createEl("button", { cls: "mp-rh-link", text: "Buka program " + p.t + " →", attr: { type: "button" } }); b.onclick = () => openRehabProgram(h, p.id);
		}
		// kalori
		const kc = sec(out, "Perkiraan kalori aktivitas", "flame", `Untuk BB ${f.kg} kg · rumus MET × 3,5 × BB ÷ 200 (kkal/menit) · nilai MET perkiraan (Compendium of Physical Activities)`);
		const t3 = kc.createEl("table", { cls: "mp-rh-table" }); const h3 = t3.createEl("tr"); for (const x of ["Aktivitas", "MET", "30 menit", "60 menit"]) h3.createEl("th", { text: x });
		for (const [n, met] of [["Jalan santai (± 4 km/jam)", 3.0], ["Jalan cepat (± 5,6 km/jam)", 4.3], ["Lari 8 km/jam", 8.3], ["Bersepeda santai", 4.0], ["Bersepeda 19–22 km/jam", 8.0], ["Renang santai", 5.8], ["Senam aerobik", 7.3], ["Bulu tangkis rekreasi", 5.5], ["Futsal/sepak bola rekreasi", 7.0], ["Latihan beban sedang", 5.0], ["Yoga hatha", 2.5], ["Tai chi", 3.0]] as [string, number][]) {
			const r = t3.createEl("tr"); r.createEl("td", { text: n }); r.createEl("td", { text: fmt(met, 1) }); r.createEl("td", { text: fmt(kcalPerMin(met, f.kg) * 30) }); r.createEl("td", { text: fmt(kcalPerMin(met, f.kg) * 60) });
		}
		const bmi = f.kg / Math.pow(f.cm / 100, 2);
		kc.createDiv({ cls: "mp-rh-sub", text: `IMT ${fmt(bmi, 1)} kg/m² — ${bmi < 18.5 ? "berat badan kurang" : bmi < 23 ? "normal" : bmi < 25 ? "berat badan lebih (berisiko)" : bmi < 30 ? "obesitas I" : "obesitas II"} (klasifikasi Asia-Pasifik WHO)` });
		oneRM(out);
	}
	calc();
}
function oneRM(el: HTMLElement) {
	const c = sec(el, "Perkiraan 1RM & beban latihan", "dumbbell", "Masukkan beban dan jumlah repetisi maksimal (≤ 10) yang bisa dilakukan dengan teknik baik.");
	const g = c.createDiv("mp-rh-grid2");
	const w = numField(g, "Beban (kg)", 20, 1, 500, 0.5), r = numField(g, "Repetisi", 8, 1, 15);
	const out = c.createDiv();
	const u = () => {
		out.empty(); const W = +w.value || 0, R = Math.max(1, +r.value || 1);
		const ep = W * (1 + R / 30), br = R < 37 ? (W * 36) / (37 - R) : NaN, one = (ep + (isFinite(br) ? br : ep)) / 2;
		out.createDiv({ cls: "mp-rh-out", text: `1RM ≈ ${fmt(one, 1)} kg (Epley ${fmt(ep, 1)} · Brzycki ${fmt(br, 1)})` });
		const t = out.createEl("table", { cls: "mp-rh-table" }); const hh = t.createEl("tr"); for (const x of ["% 1RM", "Beban", "Tujuan"]) hh.createEl("th", { text: x });
		for (const [p, goal] of [[40, "Pemula/lansia, rehab awal"], [50, "Daya tahan otot"], [60, "Kekuatan pemula"], [70, "Hipertrofi/kekuatan"], [80, "Kekuatan (terlatih)"], [90, "Kekuatan maksimal (atlet)"]] as [number, string][]) { const tr = t.createEl("tr"); tr.createEl("td", { text: p + "%" }); tr.createEl("td", { text: fmt((one * p) / 100, 1) + " kg" }); tr.createEl("td", { text: goal }); }
	};
	w.oninput = u; r.oninput = u; u();
}

// ==================================================================== TES FUNGSIONAL
interface TestDef { k: string; t: string; ic: string; sub: string; build: (box: HTMLElement, done: (v: number, txt: string) => void) => void }
const STEADI: Record<"l" | "p", number[]> = { l: [14, 12, 12, 11, 10, 8, 7], p: [12, 11, 10, 10, 9, 8, 4] };
let BUKA_TES = "";
/** Dipanggil Alat Pemeriksaan: buka satu tes fungsional langsung. */
export function bukaTesRehab(h: HubView, k: string) { BUKA_TES = k; pergi9(h, { b: "tes", s: "" }); }
function tests(h: HubView, el: HTMLElement) {
	const s = S(h), f = s.fitt;
	const out = (box: HTMLElement, tone: "green" | "amber" | "red" | "blue", txt: string) => { box.querySelector(".mp-rh-res")?.remove(); const d = box.createDiv("mp-rh-res is-" + tone); d.setText(txt); };
	const sexSeg = (box: HTMLElement, on: () => void) => { const sg = box.createDiv("mp-k-seg"); for (const [v, l] of [["l", "Laki-laki"], ["p", "Perempuan"]] as const) { const b = sg.createEl("button", { cls: "mp-k-seg-b" + (f.sex === v ? " is-on" : ""), text: l, attr: { type: "button" } }); b.onclick = () => { f.sex = v; sg.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === b)); on(); }; } };
	const DEF: TestDef[] = [
		{ k: "6mwt", t: "Tes jalan 6 menit (6MWT)", ic: "footprints", sub: "Kapasitas fungsional — PPOK, gagal jantung, rehab", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid3"); const d = numField(g, "Jarak (m)", 400, 0, 1200), a = numField(g, "Usia", f.age, 18, 100), t = numField(g, "TB (cm)", f.cm, 100, 220), w = numField(g, "BB (kg)", f.kg, 25, 250);
			sexSeg(b, () => u());
			const u = () => { const age = +a.value, ht = +t.value, wt = +w.value, dist = +d.value; const pred = f.sex === "l" ? 7.57 * ht - 5.02 * age - 1.76 * wt - 309 : 2.11 * ht - 2.29 * wt - 5.78 * age + 667; const lln = pred - (f.sex === "l" ? 153 : 139); const pct = (dist / pred) * 100;
				const txt = `${fmt(dist)} m = ${fmt(pct)}% prediksi (${fmt(pred)} m; batas bawah normal ${fmt(lln)} m) · ${dist < lln ? "di bawah normal" : "dalam batas normal"}. Perubahan ≥ 30 m bermakna klinis (penyakit paru kronik).`;
				out(b, dist < lln ? "amber" : "green", txt); return txt; };
			for (const i of [d, a, t, w]) i.oninput = () => u(); u();
			dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+d.value, u()) });
		} },
		{ k: "tug", t: "Timed Up and Go (TUG)", ic: "timer", sub: "Risiko jatuh lansia — bangun dari kursi, jalan 3 m, kembali duduk", build: (b, done) => {
			const tm = stopwatch(b); const g = b.createDiv("mp-rh-grid2"); const v = numField(g, "Waktu (detik)", 10, 1, 120, 0.1);
			tm.onStop = (x) => { v.value = String(x); u(); };
			const u = () => { const x = +v.value; const txt = `${fmt(x, 1)} detik · ${x >= 12 ? "≥ 12 detik: risiko jatuh meningkat — lakukan penilaian jatuh lengkap" : "di bawah ambang risiko jatuh (12 detik)"}`; out(b, x >= 12 ? "amber" : "green", txt); return txt; };
			v.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+v.value, u()) });
		} },
		{ k: "30cst", t: "30-second chair stand", ic: "armchair", sub: "Kekuatan tungkai lansia (norma CDC STEADI usia 60–94)", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid2"); const n = numField(g, "Jumlah berdiri", 12, 0, 40), a = numField(g, "Usia", Math.max(60, f.age), 60, 94);
			sexSeg(b, () => u());
			const u = () => { const age = +a.value, x = +n.value; const idx = Math.min(6, Math.max(0, Math.floor((age - 60) / 5))); const cut = STEADI[f.sex][idx]; const low = x < cut; const txt = `${x} kali · ${low ? `di bawah rata-rata (< ${cut}) → risiko jatuh meningkat` : `rata-rata atau lebih (ambang ${cut})`}`; out(b, low ? "amber" : "green", txt); return txt; };
			n.oninput = () => u(); a.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+n.value, u()) });
		} },
		{ k: "5sts", t: "5× sit-to-stand", ic: "armchair", sub: "Performa fisik (AWGS 2019)", build: (b, done) => {
			const tm = stopwatch(b); const g = b.createDiv("mp-rh-grid2"); const v = numField(g, "Waktu 5 kali (detik)", 11, 1, 120, 0.1);
			tm.onStop = (x) => { v.value = String(x); u(); };
			const u = () => { const x = +v.value; const txt = `${fmt(x, 1)} detik · ${x >= 12 ? "≥ 12 detik: performa fisik rendah (curiga sarkopenia — nilai kekuatan genggam & massa otot)" : "normal (< 12 detik)"}`; out(b, x >= 12 ? "amber" : "green", txt); return txt; };
			v.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+v.value, u()) });
		} },
		{ k: "gait", t: "Kecepatan jalan", ic: "gauge", sub: "Jalan biasa 4–6 m (AWGS 2019 < 1,0 m/detik)", build: (b, done) => {
			const tm = stopwatch(b); const g = b.createDiv("mp-rh-grid2"); const d = numField(g, "Jarak (m)", 6, 2, 20, 0.5), t = numField(g, "Waktu (detik)", 6, 0.5, 120, 0.1);
			tm.onStop = (x) => { t.value = String(x); u(); };
			const u = () => { const v = +d.value / Math.max(0.1, +t.value); const txt = `${fmt(v, 2)} m/detik · ${v < 0.8 ? "< 0,8: sangat lambat (risiko disabilitas & jatuh tinggi)" : v < 1.0 ? "< 1,0: performa fisik rendah" : "normal"}`; out(b, v < 1 ? "amber" : "green", txt); return txt; };
			d.oninput = () => u(); t.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+d.value / Math.max(0.1, +t.value), u()) });
		} },
		{ k: "grip", t: "Kekuatan genggam", ic: "hand", sub: "Dinamometer, nilai terbaik (AWGS 2019: L < 28 kg, P < 18 kg)", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid2"); const v = numField(g, "Genggaman terbaik (kg)", 26, 1, 100, 0.5); sexSeg(b, () => u());
			const u = () => { const x = +v.value, cut = f.sex === "l" ? 28 : 18; const txt = `${fmt(x, 1)} kg · ${x < cut ? `rendah (< ${cut} kg) → kemungkinan sarkopenia` : "normal"}`; out(b, x < cut ? "amber" : "green", txt); return txt; };
			v.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+v.value, u()) });
		} },
		{ k: "sppb", t: "Short Physical Performance Battery (SPPB)", ic: "list-checks", sub: "Keseimbangan + kecepatan jalan 4 m + 5× duduk-berdiri (0–12)", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid3");
			const s1 = numField(g, "Kaki rapat (detik, maks 10)", 10, 0, 10), s2 = numField(g, "Semi-tandem (detik, maks 10)", 10, 0, 10), s3 = numField(g, "Tandem (detik, maks 10)", 10, 0, 10), gw = numField(g, "Jalan 4 m (detik; 0 = tidak mampu)", 4.5, 0, 60, 0.1), ch = numField(g, "5× duduk-berdiri (detik; 0 = tidak mampu)", 12, 0, 120, 0.1);
			const u = () => { const a = +s1.value >= 10 ? 1 : 0, bb = a && +s2.value >= 10 ? 1 : 0, c = a && bb ? (+s3.value >= 10 ? 2 : +s3.value >= 3 ? 1 : 0) : 0; const gt = +gw.value; const gs = !gt ? 0 : gt < 4.82 ? 4 : gt <= 6.2 ? 3 : gt <= 8.7 ? 2 : 1; const ct = +ch.value; const cs = !ct || ct > 60 ? 0 : ct <= 11.19 ? 4 : ct <= 13.69 ? 3 : ct <= 16.69 ? 2 : 1; const tot = a + bb + c + gs + cs;
				const txt = `SPPB ${tot}/12 (keseimbangan ${a + bb + c}, jalan ${gs}, kursi ${cs}) · ${tot <= 9 ? "≤ 9: performa fisik rendah (AWGS 2019)" : "baik"}`; out(b, tot <= 9 ? "amber" : "green", txt); return { tot, txt }; };
			for (const i of [s1, s2, s3, gw, ch]) i.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => { const r = u(); done(r.tot, r.txt); } });
		} },
		{ k: "sarcf", t: "SARC-F + lingkar betis", ic: "ruler", sub: "Penapisan sarkopenia di layanan primer", build: (b, done) => {
			const Q: [string, string[]][] = [["Kekuatan: kesulitan mengangkat/membawa beban 4,5 kg", ["Tidak", "Sedikit", "Banyak/tidak mampu"]], ["Bantuan berjalan: kesulitan berjalan melintasi ruangan", ["Tidak", "Sedikit", "Banyak/pakai alat/tidak mampu"]], ["Bangkit dari kursi/tempat tidur", ["Tidak", "Sedikit", "Banyak/perlu bantuan"]], ["Naik 10 anak tangga", ["Tidak", "Sedikit", "Banyak/tidak mampu"]], ["Jatuh dalam 1 tahun terakhir", ["Tidak pernah", "1–3 kali", "≥ 4 kali"]]];
			const ans = Q.map(() => 0);
			Q.forEach(([q, o], qi) => { b.createDiv({ cls: "mp-rh-lbl", text: q }); const sg = b.createDiv("mp-k-seg"); o.forEach((l, k) => { const x = sg.createEl("button", { cls: "mp-k-seg-b" + (k === 0 ? " is-on" : ""), text: `${l} (${k})`, attr: { type: "button" } }); x.onclick = () => { ans[qi] = k; sg.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === x)); u(); }; }); });
			const g = b.createDiv("mp-rh-grid2"); const cf = numField(g, "Lingkar betis (cm)", 34, 15, 60, 0.5); sexSeg(b, () => u());
			const u = () => { const sc = ans.reduce((a, x) => a + x, 0); const cut = f.sex === "l" ? 34 : 33; const lowC = +cf.value < cut; const calf = sc + (lowC ? 10 : 0); const pos = sc >= 4 || lowC || calf >= 11;
				const txt = `SARC-F ${sc}/10 · lingkar betis ${fmt(+cf.value, 1)} cm${lowC ? ` (< ${cut})` : ""} · SARC-CalF ${calf} → ${pos ? "positif: periksa kekuatan genggam/5× duduk-berdiri (kemungkinan sarkopenia)" : "negatif"}`; out(b, pos ? "amber" : "green", txt); return { sc, txt }; };
			cf.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => { const r = u(); done(r.sc, r.txt); } });
		} },
	];
	{ const w = el.createDiv("mp-rh-row"); dsBtn(w, "Goniometer sendi", { icon: "triangle-right", size: "sm", on: () => bukaAlatIP(h, "gonio") }); dsBtn(w, "Goyangan berdiri", { icon: "scale", size: "sm", on: () => bukaAlatIP(h, "imbang") }); const g = s.tests.filter((x) => x.k === "goyang").slice(-1)[0]; if (g) el.createDiv({ cls: "mp-rh-sub", text: `${g.txt} (${new Date(g.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})` }); }
	el.createDiv({ cls: "mp-rh-sub", text: "Ketuk tes untuk membuka. Stopwatch bawaan dapat dipakai langsung; hasil tersimpan di riwayat (ikut tersinkron)." });
	for (const d of DEF) {
		const det = el.createEl("details", { cls: "mp-rh-test" });
		const sm = det.createEl("summary"); const pi = sm.createDiv("mp-rh-pic"); ic(pi, d.ic); const tt = sm.createDiv(); tt.createDiv({ cls: "t", text: d.t }); tt.createDiv({ cls: "mp-rh-sub", text: d.sub });
		const last = s.tests.filter((x) => x.k === d.k).slice(-1)[0]; if (last) sm.createSpan({ cls: "mp-ds-badge", text: new Date(last.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) });
		let built = false; if (BUKA_TES === d.k) { BUKA_TES = ""; window.setTimeout(() => { det.open = true; det.scrollIntoView({ block: "start" }); }, 30); }
		det.ontoggle = () => {
			if (!det.open || built) return; built = true;
			const box = det.createDiv("mp-rh-testb");
			d.build(box, (v, txt) => { s.tests.push({ id: uid(), t: Date.now(), k: d.k, v, txt }); save(h); arenaAddXp(h, 3); new Notice("Hasil tes disimpan"); hist(); });
			const hb = det.createDiv("mp-rh-hist");
			const hist = () => { hb.empty(); const L = s.tests.filter((x) => x.k === d.k).slice(-6).reverse(); if (!L.length) return; hb.createDiv({ cls: "mp-rh-lbl", text: "Riwayat" }); for (const x of L) { const r = hb.createDiv("mp-rh-li"); r.createDiv({ cls: "mp-rh-li-t", text: new Date(x.t).toLocaleDateString("id-ID") + " · " + x.txt }); const del = r.createEl("button", { cls: "mp-ds-ibtn", attr: { type: "button", "aria-label": "Hapus" } }); setIcon(del, "x"); del.onclick = () => { s.tests = s.tests.filter((y) => y.id !== x.id); save(h); hist(); }; } };
			hist();
		};
	}
	note(el, "blue", "Catatan", ["Diagnosis sarkopenia (AWGS 2019) memerlukan massa otot (DXA/BIA) bersama kekuatan genggam atau performa fisik.", "Lakukan tes dengan pengaman/pendamping untuk pasien berisiko jatuh."]);
}
function stopwatch(parent: HTMLElement): { onStop?: (secs: number) => void } {
	const api: { onStop?: (secs: number) => void } = {};
	const w = parent.createDiv("mp-rh-sw");
	const disp = w.createDiv({ cls: "mp-rh-sw-t", text: "0,0 dtk" });
	let t0 = 0, raf = 0;
	const b = w.createEl("button", { cls: "mp-rh-sw-b", attr: { type: "button" } }); ic(b, "play"); const lb = b.createSpan({ text: "Mulai stopwatch" });
	const loop = () => { disp.setText(fmt((performance.now() - t0) / 1000, 1) + " dtk"); raf = requestAnimationFrame(loop); };
	b.onclick = () => {
		if (!t0) { t0 = performance.now(); loop(); lb.setText("Berhenti"); b.addClass("is-run"); play("click"); return; }
		cancelAnimationFrame(raf); const secs = Math.round((performance.now() - t0) / 100) / 10; t0 = 0; lb.setText("Mulai lagi"); b.removeClass("is-run"); disp.setText(fmt(secs, 1) + " dtk"); play("chime"); api.onStop?.(secs);
	};
	return api;
}

// ==================================================================== JURNAL
function journal(h: HubView, el: HTMLElement) {
	const s = S(h);
	const top = el.createDiv("mp-rh-grid2");
	const tc = top.createDiv("mp-rh-box");
	tc.createDiv({ cls: "mp-rh-lbl", text: "Target aerobik mingguan" });
	const seg = tc.createDiv("mp-k-seg");
	for (const v of [75, 150, 200, 300]) { const b = seg.createEl("button", { cls: "mp-k-seg-b" + (s.target === v ? " is-on" : ""), text: `${v} mnt`, attr: { type: "button" } }); b.onclick = () => { s.target = v; save(h); h.renderPage(); }; }
	tc.createDiv({ cls: "mp-rh-sub", text: "WHO 2020: dewasa 150–300 menit sedang (atau 75–150 menit berat) per minggu + kekuatan ≥ 2 hari." });
	const ex = top.createDiv("mp-rh-box");
	ex.createDiv({ cls: "mp-rh-lbl", text: "Ekspor" });
	dsBtn(ex, "Simpan jurnal ke catatan", { icon: "file-down", on: () => void exportJournal(h) });
	// grafik 8 minggu
	const ch = sec(el, "Menit aerobik setara sedang · 8 minggu", "bar-chart-3");
	const W = 8, w0 = weekStart();
	const data = Array.from({ length: W }, (_, k) => { const ws = w0 - (W - 1 - k) * 7 * DAY; return { ws, ...weekStats(h, ws) }; });
	const max = Math.max(s.target, ...data.map((d) => d.aer), 1);
	const svgW = 560, svgH = 170, bw = svgW / W;
	const svg = svgEl("svg", { viewBox: `0 0 ${svgW} ${svgH + 24}`, class: "mp-rh-chart", role: "img", "aria-label": "Grafik menit aerobik per minggu" });
	const ty = svgH - (s.target / max) * (svgH - 10);
	data.forEach((d, k) => {
		const hgt = (d.aer / max) * (svgH - 10);
		svg.appendChild(svgEl("rect", { x: k * bw + bw * 0.2, y: svgH - hgt, width: bw * 0.6, height: Math.max(1, hgt), rx: 6, class: d.aer >= s.target ? "ok" : "bar" }));
		const tx = svgEl("text", { x: k * bw + bw / 2, y: svgH + 16, "text-anchor": "middle", class: "lbl" }); tx.textContent = new Date(d.ws).toLocaleDateString("id-ID", { day: "numeric", month: "short" }); svg.appendChild(tx);
		if (d.aer) { const v = svgEl("text", { x: k * bw + bw / 2, y: svgH - hgt - 4, "text-anchor": "middle", class: "val" }); v.textContent = String(d.aer); svg.appendChild(v); }
	});
	svg.appendChild(svgEl("line", { x1: 0, x2: svgW, y1: ty, y2: ty, class: "tgt" }));
	ch.appendChild(svg);
	ch.createDiv({ cls: "mp-rh-sub", text: `Garis putus = target ${s.target} menit. Sesi kekuatan minggu ini: ${weekStats(h).str} (target ≥ 2).` });
	// nyeri
	const pn = s.log.filter((x) => x.p0 !== undefined && x.p1 !== undefined).slice(-20);
	if (pn.length >= 2) {
		const pc = sec(el, "Tren nyeri (sebelum → sesudah sesi)", "activity");
		const pw = 560, ph = 140, step = pw / Math.max(1, pn.length - 1);
		const sv = svgEl("svg", { viewBox: `0 0 ${pw} ${ph + 10}`, class: "mp-rh-chart", role: "img", "aria-label": "Tren nyeri" });
		const path = (key: "p0" | "p1") => pn.map((x, k) => `${k ? "L" : "M"}${k * step},${ph - ((x[key] ?? 0) / 10) * (ph - 10) + 5}`).join(" ");
		sv.appendChild(svgEl("path", { d: path("p0"), class: "l0" })); sv.appendChild(svgEl("path", { d: path("p1"), class: "l1" }));
		pc.appendChild(sv);
		pc.createDiv({ cls: "mp-rh-sub", text: "Abu-abu = sebelum sesi · hijau = sesudah sesi (skala 0–10)." });
	}
	const lc = sec(el, "Riwayat sesi", "history");
	if (!s.log.length) dsEmpty(lc, "notebook-pen", "Belum ada catatan", "Selesaikan sesi atau catat aktivitas dari tab Hari ini.");
	for (const x of s.log.slice().reverse().slice(0, 60)) {
		const r = lc.createDiv("mp-rh-li");
		const t = r.createDiv("mp-rh-li-t"); t.createDiv({ cls: "n", text: x.title });
		t.createDiv({ cls: "s", text: [new Date(x.t).toLocaleString("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), `${x.min} mnt`, x.aer ? `${x.aer} mnt aerobik` : "", x.str ? "kekuatan" : "", x.rpe !== undefined ? `RPE ${x.rpe}` : "", x.p0 !== undefined ? `nyeri ${x.p0}→${x.p1}` : "", x.note ?? ""].filter(Boolean).join(" · ") });
		const del = r.createEl("button", { cls: "mp-ds-ibtn", attr: { type: "button", "aria-label": "Hapus catatan" } }); setIcon(del, "trash-2");
		del.onclick = async () => { if (await dsConfirm(h.contentEl, { title: "Hapus catatan sesi?", message: x.title, confirm: "Hapus", danger: true })) { s.log = s.log.filter((y) => y.id !== x.id); save(h); h.renderPage(); } };
	}
}
function svgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
	const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
	for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
	return e;
}
async function exportJournal(h: HubView) {
	const s = S(h);
	const rows = s.log.slice().reverse().map((x) => `| ${new Date(x.t).toLocaleString("id-ID")} | ${x.title.replace(/\|/g, "/")} | ${x.min} | ${x.aer} | ${x.str ? "ya" : ""} | ${x.rpe ?? ""} | ${x.p0 ?? ""}→${x.p1 ?? ""} | ${(x.note ?? "").replace(/\|/g, "/")} |`);
	const md = `# Jurnal latihan MedPro\n\nDiperbarui ${new Date().toLocaleString("id-ID")}\n\n| Waktu | Sesi | Menit | Aerobik | Kekuatan | RPE | Nyeri | Catatan |\n|---|---|---|---|---|---|---|---|\n${rows.join("\n")}\n`;
	const dir = normalizePath(`${h.plugin.data.settings.noteFolder || "MedPro"}/Rehab`), path = normalizePath(dir + "/Jurnal latihan.md");
	const v = h.plugin.app.vault;
	try {
		if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir).catch(() => undefined);
		const f = v.getAbstractFileByPath(path);
		if (f && "extension" in f) await v.modify(f as never, md); else await v.create(path, md);
		new Notice("Jurnal disimpan ke " + path);
	} catch (e) { new Notice("Gagal menyimpan: " + (e as Error).message); }
}

// ==================================================================== WIDGET BERANDA & TAUTAN PENYAKIT
/** Ringkasan untuk widget beranda. */
export function rehabState(h: HubView): { target: number; title: string; sub: string; act: string } {
	const s = S(h), w = weekStats(h), P = s.prog ? progDari(s.prog) : undefined;
	if (P) { const i = Math.min(s.ph, P.ph.length - 1), ph = P.ph[i]; return { target: s.target, title: P.t, sub: `Fase ${i + 1}, ${ph.t}, ${ph.ex.length} latihan`, act: "Mulai sesi" }; }
	return { target: s.target, title: "Bergerak hari ini", sub: `${w.str} dari 2 sesi kekuatan, ${streakDays(h)} hari beruntun`, act: "Peregangan 10 menit" };
}
export function openPlayerQuick(h: HubView) {
	const s = S(h), P = s.prog ? progDari(s.prog) : undefined;
	if (P) { const ph = P.ph[Math.min(s.ph, P.ph.length - 1)]; langsung(h, { title: `${P.t} · ${ph.t}`, items: ph.ex.map(([x, d]) => ({ x, d })), src: "prog", ref: P.id, ph: s.ph }); return; }
	langsung(h, { title: QUICK[0].t, items: QUICK[0].items.map(([x, d]) => ({ x, d })), src: "cepat", ref: QUICK[0].id });
}
/** Tombol program rehab di halaman penyakit (bila ada program yang cocok). */
export function rehabDiseaseLinks(h: HubView, host: HTMLElement, dz: string) {
	const ps = progUntukPenyakit(dz); if (!ps.length) return;
	const box = host.createDiv("mp-rh-dz");
	ic(box, "dumbbell");
	box.createSpan({ cls: "t", text: "Rehab & latihan:" });
	for (const p of ps) { const b = box.createEl("button", { cls: "mp-k-chip", text: p.t, attr: { type: "button" } }); b.onclick = () => openRehabProgram(h, p.id); }
}
