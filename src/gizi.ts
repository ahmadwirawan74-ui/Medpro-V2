/**
 * MedPro 3.8 — Gizi Klinik (dirombak): profil & target kalori dengan meteran IMT, tujuan (turun/jaga/naik BB, otot,
 * rekomposisi, ketahanan) + kondisi medis, rekomendasi gaya diet berperingkat, menu 14 hari otomatis (bisa ganti
 * hidangan, centang sudah makan, daftar belanja), pemantauan BB & air minum, kalkulator olahraga (MET), daftar bahan
 * makanan penukar, diet medis, susun menu sendiri, serta enteral/parenteral.
 */
import { ambilTab } from "./f9/galeri";
import { rencanaMenu } from "./f9/rencanamenu";
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { tabHub, setHubTab } from "./tab-hub";
import { btn, copy, fmtN, isoDay, lineChart, store } from "./kit";
import { play } from "./sound";
import { renderMenuku } from "./f-menuku";
import { enteral } from "./f-g5";
import { renderDietMedis } from "./f-giziklinis";
import { ACTS, AVOID, CONDS, COND_NOTE, DISHES, Dish, EXCH, EX_PLAN, GOALS, MET, STYLES, Style, dishBy } from "./gizi-data";
import { ring, sect } from "./klinik-ui";
import { shareWa } from "./klinik";
import { renderCetak } from "./gizi-print";

export const DAYS = 30;
export interface GS { w: number; h: number; age: number; sex: "L" | "P"; act: number; goal: string; tw: number; conds: string[]; style: string; seed: number; start: string; ov: Record<string, string>; eat: Record<string, boolean>; day: number; log: { d: string; w: number }[]; water: { d: string; n: number }; exA: number; exM: number; wk: number; xOpen: string; pt: { name: string; rm: string; dx: string; by: string; note: string; pid: string; sexAge: string }; pr: Record<string, boolean> }
export const gs = (hub: HubView) => store<GS>(hub, "gizi38", () => ({ w: 70, h: 165, age: 35, sex: "P", act: 1.375, goal: "turun", tw: 0, conds: [], style: "", seed: 7, start: "", ov: {}, eat: {}, day: 0, log: [], water: { d: "", n: 0 }, exA: 1, exM: 30, wk: 0, xOpen: "kh", pt: { name: "", rm: "", dx: "", by: "", note: "", pid: "", sexAge: "" }, pr: { sum: true, guide: true, menu: true, shop: true, exch: true, mon: true } }));
const sv = (hub: HubView) => hub.plugin.requestSave();
const r25 = (x: number) => Math.round(x * 4) / 4;

// ------------------------------------------------------------------ perhitungan
export interface Calc { bmi: number; cat: string; tone: string; lo: number; hi: number; bmr: number; tdee: number; target: number; goal: typeof GOALS[number]; p: number; c: number; f: number; fib: number; water: number; weekly: number; weeks: number; warn: string[]; ref: number }
export function calc(s: GS): Calc {
	const m = s.h / 100, bmi = s.w / (m * m);
	const [cat, tone] = bmi < 17 ? ["Kurus berat", "red"] : bmi < 18.5 ? ["Berat badan kurang", "amber"] : bmi < 23 ? ["Normal", "green"] : bmi < 25 ? ["BB lebih (berisiko)", "amber"] : bmi < 30 ? ["Obesitas I", "red"] : ["Obesitas II", "red"];
	const lo = 18.5 * m * m, hi = 22.9 * m * m;
	const bmr = 10 * s.w + 6.25 * s.h - 5 * s.age + (s.sex === "L" ? 5 : -161);
	const tdee = bmr * s.act;
	const goal = GOALS.find((g) => g.k === s.goal) ?? GOALS[0];
	const warn: string[] = [];
	let adj = goal.adj;
	const preg = s.conds.includes("hamil"), lact = s.conds.includes("menyusui");
	if ((preg || lact) && adj < 0) { adj = 0; warn.push("Hamil/menyusui: tidak dianjurkan defisit kalori — target diset pemeliharaan."); }
	if (goal.minBmi && bmi < goal.minBmi && adj < 0) { warn.push(`IMT ${fmtN(bmi, 1)} — ${goal.k === "cepat" ? "turun cepat hanya untuk IMT ≥ 25" : "turun BB tidak dianjurkan, IMT sudah di batas bawah"}. Pertimbangkan “Pertahankan” atau “Rekomposisi”.`); adj = goal.k === "cepat" && bmi >= 20 ? -500 : 0; }
	if (goal.maxBmi && bmi > goal.maxBmi && adj > 0) warn.push("IMT sudah tinggi — menaikkan BB tidak dianjurkan.");
	let target = tdee + adj + (preg ? 300 : 0) + (lact ? 330 : 0);
	const minK = s.sex === "L" ? 1500 : 1200;
	if (target < minK && adj < 0) { warn.push(`Target dinaikkan ke batas aman minimal ${minK} kkal/hari.`); target = minK; }
	if (s.age < 18) warn.push("Usia < 18 th: kebutuhan tumbuh kembang berbeda — gunakan grafik pertumbuhan & konsultasi.");
	const ref = bmi > 25 ? 25 * m * m + 0.25 * (s.w - 25 * m * m) : s.w;
	let pk = (goal.p[0] + goal.p[1]) / 2;
	if (s.conds.includes("pgk")) { pk = 0.7; warn.push("Penyakit ginjal: protein dibatasi 0,6–0,8 g/kg (diet rendah protein)."); }
	if (s.conds.includes("lansia")) pk = Math.max(pk, 1.1);
	const p = ref * pk;
	const st = STYLES.find((x) => x.k === s.style);
	const restK = Math.max(0, target - p * 4);
	let cs = goal.mac[0] / (goal.mac[0] + goal.mac[2]);
	if (st?.carbX) cs = Math.min(0.75, Math.max(0.3, cs * st.carbX));
	const c = (restK * cs) / 4, f = (restK * (1 - cs)) / 9;
	const weekly = ((target - tdee - (preg ? 300 : 0) - (lact ? 330 : 0)) * 7) / 7700;
	const tw = s.tw || (goal.adj < 0 ? Math.max(hi, s.w * 0.92) : goal.adj > 0 ? Math.min(Math.max(lo + 2, s.w * 1.05), hi) : s.w);
	const weeks = Math.abs(weekly) > 0.01 && Math.sign(tw - s.w) === Math.sign(weekly) ? Math.abs(tw - s.w) / Math.abs(weekly) : 0;
	if (Math.abs(weekly) > 1) warn.push("Laju > 1 kg/minggu — terlalu cepat, risiko kehilangan otot & batu empedu.");
	return { bmi, cat, tone, lo, hi, bmr, tdee, target, goal, p, c, f, fib: (target / 1000) * 14, water: Math.min(3500, 35 * s.w) + (s.act >= 1.55 ? 500 : 0) + (lact ? 700 : 0), weekly, weeks, warn, ref };
}
export const targetW = (s: GS, k: Calc) => s.tw || (k.goal.adj < 0 ? Math.round(Math.max(k.hi, s.w * 0.92) * 10) / 10 : k.goal.adj > 0 ? Math.round(Math.min(Math.max(k.lo + 2, s.w * 1.05), k.hi) * 10) / 10 : s.w);

// ------------------------------------------------------------------ halaman
export function renderGizi(hub: HubView, el: HTMLElement) {
	const t9 = ambilTab(hub, "mgiziklinis"); if (t9) setHubTab(hub, "gizi", t9);
	const s = gs(hub);
	const k = calc(s);
	tabHub(hub, el, {
		key: "gizi", title: "Gizi Klinik", icon: "salad", color: "#16a34a",
		sub: "Target kalori sesuai tujuan, pilihan diet, menu 30 hari + cetak lembar pasien, pantau BB & air, olahraga, bahan penukar, diet medis & enteral",
		patient: (bar) => { bar.addClass("mp-gz-pill"); bar.setText(`🎯 ${fmtN(k.target, 0)} kkal`); },
		tabs: [
			{ id: "profil", emoji: "🎯", label: "Profil & target", desc: "IMT, kalori, makro", icon: "target", render: profil },
			{ id: "diet", emoji: "🥗", label: "Pilih diet", desc: "Sesuai tujuan & kondisi", icon: "list", render: diets },
			{ id: "menu", emoji: "📅", label: "Menu 30 hari", desc: "Siap masak + belanja", icon: "calendar-days", render: menu14 },
			{ id: "cetak", emoji: "🖨️", label: "Cetak untuk pasien", desc: "Lembar diet + menu PDF", icon: "printer", render: (h, e) => renderCetak(h, e) },
			{ id: "pantau", emoji: "📈", label: "Pantau", desc: "BB, air, kepatuhan", icon: "line-chart", render: pantau },
			{ id: "rencana", emoji: "🗓️", label: "Perencana menu", desc: "Seret bahan, mingguan", icon: "calendar-range", render: (h, e) => rencanaMenu(h, e.createDiv()) },
			{ id: "olahraga", emoji: "🏃", label: "Olahraga", desc: "Kalori terbakar", icon: "activity", render: olahraga },
			{ id: "penukar", emoji: "🔁", label: "Bahan penukar", desc: "Porsi & takaran", icon: "repeat", render: penukar },
			{ id: "medis", emoji: "🏥", label: "Diet medis", desc: "12 diet + contoh menu", icon: "clipboard-list", render: (h, e) => renderDietMedis(h, e) },
			{ id: "susun", emoji: "🧑‍🍳", label: "Susun menu", desc: "Hitung gizi sendiri", icon: "chef-hat", render: (h, e) => renderMenuku(h, e) },
			{ id: "enteral", emoji: "💧", label: "Enteral & parenteral", desc: "Pasien rawat", icon: "droplets", render: (h, e) => enteral(h, e) },
		],
	});
}
const goTab = (hub: HubView, id: string) => { setHubTab(hub, "gizi", id); sv(hub); hub.scrollTopNext = true; hub.renderPage(); };

// ================================================================== PROFIL
function stepper(el: HTMLElement, label: string, val: number, unit: string, step: number, min: number, max: number, on: (v: number) => void) {
	const w = el.createDiv("mp-gz-step");
	w.createDiv({ cls: "mp-gz-step-l", text: label });
	const r = w.createDiv("mp-gz-step-r");
	const m = r.createEl("button", { text: "−", attr: { "aria-label": "kurangi " + label } });
	const i = r.createEl("input", { type: "text", attr: { inputmode: "decimal" } }); i.value = String(val).replace(".", ",");
	r.createSpan({ cls: "mp-gz-step-u", text: unit });
	const p = r.createEl("button", { text: "+", attr: { "aria-label": "tambah " + label } });
	const set = (v: number) => { v = Math.max(min, Math.min(max, Math.round(v / step) * step)); i.value = String(+v.toFixed(1)).replace(".", ","); on(v); };
	const hold = (b: HTMLButtonElement, d: number) => { let t1 = 0, t2 = 0; const stop = () => { clearTimeout(t1); clearInterval(t2); }; b.onpointerdown = (e) => { e.preventDefault(); set(parseFloat(i.value.replace(",", ".")) + d); t1 = window.setTimeout(() => { t2 = window.setInterval(() => set(parseFloat(i.value.replace(",", ".")) + d), 80); }, 400); }; b.onpointerup = stop; b.onpointerleave = stop; };
	hold(m, -step); hold(p, step);
	i.onchange = () => { const v = parseFloat(i.value.replace(",", ".")); if (isFinite(v)) set(v); };
}
function profil(hub: HubView, el: HTMLElement) {
	const s = gs(hub);
	const top = el.createDiv("mp-gz-top");
	const left = top.createDiv("mp-gz-in");
	const right = top.createDiv("mp-gz-out");
	const g = left.createDiv("mp-gz-steps");
	const re = () => drawOut();
	stepper(g, "Berat", s.w, "kg", 0.5, 20, 250, (v) => { s.w = v; sv(hub); re(); });
	stepper(g, "Tinggi", s.h, "cm", 1, 100, 220, (v) => { s.h = v; sv(hub); re(); });
	stepper(g, "Usia", s.age, "th", 1, 10, 100, (v) => { s.age = v; sv(hub); re(); });
	const sx = left.createDiv("mp-gz-sex");
	for (const [v, l] of [["L", "♂ Laki-laki"], ["P", "♀ Perempuan"]] as const) { const b = sx.createEl("button", { cls: "mp-gz-sexb" + (s.sex === v ? " is-on" : ""), text: l }); b.onclick = () => { s.sex = v; sv(hub); sx.querySelectorAll("button").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); re(); }; }
	left.createDiv({ cls: "mp-gz-h", text: "Aktivitas harian" });
	const ac = left.createDiv("mp-gz-acts");
	for (const [f, e, t, d] of ACTS) { const b = ac.createEl("button", { cls: "mp-gz-act" + (s.act === f ? " is-on" : "") }); b.createSpan({ cls: "mp-gz-act-e", text: e }); b.createSpan({ cls: "mp-gz-act-t", text: t }); b.createSpan({ cls: "mp-gz-act-d", text: d }); b.onclick = () => { s.act = f; sv(hub); ac.querySelectorAll("button").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); re(); }; }
	left.createDiv({ cls: "mp-gz-h", text: "Apa tujuan Anda?" });
	const gg = left.createDiv("mp-gz-goals");
	for (const go of GOALS) { const b = gg.createEl("button", { cls: "mp-gz-goal" + (s.goal === go.k ? " is-on" : "") }); b.style.setProperty("--gc", go.c); b.createSpan({ cls: "mp-gz-goal-e", text: go.e }); b.createSpan({ cls: "mp-gz-goal-t", text: go.t }); b.createSpan({ cls: "mp-gz-goal-d", text: go.d }); b.onclick = () => { s.goal = go.k; s.tw = 0; sv(hub); play("click"); gg.querySelectorAll("button").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); re(); }; }
	left.createDiv({ cls: "mp-gz-h", text: "Kondisi khusus (opsional)" });
	const cc = left.createDiv("mp-kl-chips");
	for (const [k2, l] of CONDS) { const b = cc.createEl("button", { cls: "mp-kl-chip" + (s.conds.includes(k2) ? " is-on" : ""), text: l }); b.onclick = () => { s.conds = s.conds.includes(k2) ? s.conds.filter((x) => x !== k2) : [...s.conds, k2]; b.toggleClass("is-on", s.conds.includes(k2)); sv(hub); re(); }; }
	const drawOut = () => {
		right.empty();
		const k = calc(s);
		const hero = right.createDiv("mp-gz-hero");
		gauge(hero, k.bmi);
		const ht = hero.createDiv("mp-gz-hero-t");
		ht.createDiv({ cls: "mp-gz-bmi", text: fmtN(k.bmi, 1) });
		ht.createDiv({ cls: "mp-gz-cat is-" + k.tone, text: k.cat });
		ht.createDiv({ cls: "mp-kl-muted", text: `IMT Asia-Pasifik · BB normal ${fmtN(k.lo, 1)}–${fmtN(k.hi, 1)} kg` });
		const big = right.createDiv("mp-gz-target");
		big.style.setProperty("--gc", k.goal.c);
		const bt = big.createDiv();
		bt.createDiv({ cls: "mp-gz-target-l", text: `${k.goal.e} Target harian · ${k.goal.t}` });
		bt.createDiv({ cls: "mp-gz-target-v", text: `${fmtN(Math.round(k.target / 10) * 10, 0)} kkal` });
		bt.createDiv({ cls: "mp-gz-target-s", text: `BMR ${fmtN(k.bmr, 0)} · kebutuhan total (TDEE) ${fmtN(k.tdee, 0)} kkal` });
		donut(big, k);
		const kp = right.createDiv("mp-gz-mac");
		const mac = (e: string, l: string, g: number, kc: number, c: string) => { const x = kp.createDiv("mp-gz-macb"); x.style.setProperty("--mc", c); x.createDiv({ cls: "mp-gz-macb-v", text: `${fmtN(g, 0)} g` }); x.createDiv({ cls: "mp-gz-macb-l", text: `${e} ${l}` }); x.createDiv({ cls: "mp-gz-macb-s", text: `${fmtN((kc / k.target) * 100, 0)}% energi` }); };
		mac("🍚", "Karbohidrat", k.c, k.c * 4, "#f59e0b"); mac("🍗", "Protein", k.p, k.p * 4, "#ef4444"); mac("🥑", "Lemak", k.f, k.f * 9, "#8b5cf6");
		const mini = right.createDiv("mp-gz-minis");
		const mi = (e: string, v: string, l: string) => { const x = mini.createDiv("mp-gz-mini"); x.createSpan({ text: e }); x.createSpan({ cls: "mp-strong", text: v }); x.createSpan({ cls: "mp-kl-muted", text: l }); };
		mi("💧", `${fmtN(k.water / 1000, 1)} L`, "air/hari"); mi("🌾", `${fmtN(k.fib, 0)} g`, "serat"); mi("🧂", "< 2.000 mg", "natrium");
		mi("⚖️", k.weekly === 0 ? "stabil" : `${k.weekly > 0 ? "+" : ""}${fmtN(k.weekly, 2)} kg`, "per minggu");
		// target BB & proyeksi
		const tw = targetW(s, k);
		const pc = sect(right, "🏁", "Target berat badan", k.weeks ? `≈ ${fmtN(k.weeks, 0)} minggu → ${new Date(Date.now() + k.weeks * 7 * 86400000).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` : "Atur target di bawah");
		const r = pc.createDiv("mp-gz-tw");
		const twi = r.createEl("input", { type: "range", cls: "mp-gz-range", attr: { min: String(Math.round(k.lo - 8)), max: String(Math.round(Math.max(s.w, k.hi) + 10)), step: "0.5" } }); twi.value = String(tw);
		const twl = r.createDiv({ cls: "mp-gz-tw-v", text: `${fmtN(tw, 1)} kg` });
		twi.oninput = () => { twl.setText(`${fmtN(+twi.value, 1)} kg`); };
		twi.onchange = () => { s.tw = +twi.value; sv(hub); re(); };
		if (k.weeks && k.weeks < 260) {
			const pts: [number, number][] = []; const n = Math.ceil(k.weeks);
			for (let i = 0; i <= n; i++) pts.push([i, s.w + k.weekly * Math.min(i, k.weeks)]);
			lineChart(pc, [{ name: "Proyeksi", color: k.goal.c, pts }], { h: 150, xFmt: (x) => `mg ${fmtN(x, 0)}`, band: [k.lo, k.hi] });
		}
		for (const w of k.warn) right.createDiv({ cls: "mp-gz-warn", text: "⚠ " + w });
		for (const c of s.conds) if (COND_NOTE[c]) right.createDiv({ cls: "mp-gz-note", text: COND_NOTE[c] });
		const a = right.createDiv("mp-kl-actions");
		btn(a, "Lihat diet yang cocok", "arrow-right", () => goTab(hub, "diet"), "primary");
		btn(a, "Buat menu 30 hari", "calendar-days", () => goTab(hub, "menu"), "soft");
		document.querySelector(".mp-gz-pill")?.setText(`🎯 ${fmtN(k.target, 0)} kkal`);
	};
	drawOut();
}
function gauge(el: HTMLElement, bmi: number) {
	const zones: [number, number, string][] = [[14, 18.5, "#f59e0b"], [18.5, 23, "#22c55e"], [23, 25, "#eab308"], [25, 30, "#f97316"], [30, 40, "#ef4444"]];
	const a = (v: number) => Math.PI * (1 - (Math.min(40, Math.max(14, v)) - 14) / 26);
	const pt = (v: number, r: number) => [60 + r * Math.cos(a(v)), 62 - r * Math.sin(a(v))];
	let svg = `<svg viewBox="0 0 120 70" class="mp-gz-gauge" aria-label="IMT ${bmi.toFixed(1)}">`;
	for (const [lo, hi, c] of zones) { const [x1, y1] = pt(lo, 50), [x2, y2] = pt(hi, 50); svg += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A50 50 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="12" fill="none"/>`; }
	const [nx, ny] = pt(bmi, 40);
	svg += `<line x1="60" y1="62" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" class="mp-gz-needle"/><circle cx="60" cy="62" r="5" class="mp-gz-hub"/></svg>`;
	el.createDiv("mp-gz-gw").innerHTML = svg;
}
function donut(el: HTMLElement, k: Calc) {
	const tot = k.c * 4 + k.p * 4 + k.f * 9 || 1;
	const parts: [number, string][] = [[(k.c * 4) / tot, "#f59e0b"], [(k.p * 4) / tot, "#ef4444"], [(k.f * 9) / tot, "#8b5cf6"]];
	const C = 2 * Math.PI * 24; let off = 0; let svg = `<svg viewBox="0 0 64 64" class="mp-gz-donut"><circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="9"/>`;
	for (const [f, c] of parts) { svg += `<circle cx="32" cy="32" r="24" fill="none" stroke="${c}" stroke-width="9" stroke-dasharray="${(f * C).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off * C).toFixed(1)}" transform="rotate(-90 32 32)"/>`; off += f; }
	el.createDiv("mp-gz-dw").innerHTML = svg + "</svg>";
}

// ================================================================== PILIH DIET
export function rankStyles(s: GS): { st: Style; score: number; bad: boolean }[] {
	const keys = [s.goal, ...s.conds];
	return STYLES.map((st) => { let sc = 0; let bad = false; keys.forEach((k, i) => { const v = st.fit[k] ?? 0; if (v <= -9) bad = true; sc += i === 0 ? v * 1.3 : v; }); return { st, score: sc, bad }; })
		.sort((a, b) => Number(a.bad) - Number(b.bad) || b.score - a.score);
}
function diets(hub: HubView, el: HTMLElement) {
	const s = gs(hub); const k = calc(s);
	const ranked = rankStyles(s);
	if (!s.style || ranked.find((x) => x.st.k === s.style)?.bad) s.style = ranked[0].st.k;
	const info = el.createDiv("mp-gz-ctx");
	info.createSpan({ text: `${k.goal.e} ${k.goal.t}` });
	for (const c of s.conds) info.createSpan({ cls: "mp-gz-ctx-c", text: CONDS.find((x) => x[0] === c)?.[1] ?? c });
	info.createSpan({ cls: "mp-gz-ctx-k", text: `${fmtN(k.target, 0)} kkal` });
	const ch = info.createEl("button", { cls: "mp-kl-x", text: "ubah ›" }); ch.onclick = () => goTab(hub, "profil");
	const max = Math.max(1, ranked[0].score);
	const g = el.createDiv("mp-gz-styles");
	ranked.forEach((x, i) => {
		const pct = x.bad ? 0 : Math.max(35, Math.min(99, Math.round(55 + (x.score / max) * 44)));
		const c = g.createDiv("mp-gz-style" + (s.style === x.st.k ? " is-on" : "") + (x.bad ? " is-bad" : ""));
		c.style.setProperty("--sc", x.st.c);
		const h = c.createDiv("mp-gz-style-h");
		h.createSpan({ cls: "mp-gz-style-e", text: x.st.e });
		const t = h.createDiv("mp-gz-style-tt"); t.createDiv({ cls: "mp-gz-style-t", text: x.st.t });
		const m = t.createDiv("mp-gz-match"); if (x.bad) m.setText("⛔ Tidak dianjurkan untuk kondisi Anda"); else { m.createSpan({ text: i === 0 ? "⭐ Paling cocok · " : "" }); m.createSpan({ text: `kecocokan ${pct}%` }); const bar = m.createDiv("mp-gz-matchbar"); bar.createDiv().style.width = pct + "%"; }
		c.createDiv({ cls: "mp-gz-style-d", text: x.st.d });
		c.onclick = () => { if (x.bad) { new Notice("Gaya diet ini tidak dianjurkan untuk kondisi yang dipilih."); return; } s.style = x.st.k; sv(hub); play("click"); hub.renderPage(); };
		if (s.style === x.st.k) {
			const det = c.createDiv("mp-gz-style-det");
			plate(det, x.st);
			const rr = det.createDiv("mp-gz-rules");
			rr.createDiv({ cls: "mp-gz-h", text: "Cara menjalankan" });
			for (const r of x.st.rules) rr.createDiv({ cls: "mp-gz-rule", text: r });
			const pc = det.createDiv("mp-gz-pc");
			const p = pc.createDiv("mp-gz-pros"); p.createDiv({ cls: "mp-strong", text: "👍 Kelebihan" }); for (const z of x.st.pros) p.createDiv({ text: "• " + z });
			const q = pc.createDiv("mp-gz-cau"); q.createDiv({ cls: "mp-strong", text: "⚠ Perhatian" }); for (const z of x.st.cau) q.createDiv({ text: "• " + z });
			const a = det.createDiv("mp-kl-actions");
			btn(a, "Buat menu 30 hari dengan diet ini", "calendar-days", () => { s.seed = Math.floor(Math.random() * 9999); s.ov = {}; s.eat = {}; s.start = isoDay(); goTab(hub, "menu"); }, "primary");
		}
	});
}
function plate(el: HTMLElement, st: Style) {
	const [sy, bu, po, la] = st.plate; const tot = sy + bu + po + la;
	const parts: [number, string, string, string][] = [[sy, "#22c55e", "Sayur", "🥦"], [bu, "#f43f5e", "Buah", "🍎"], [po, "#f59e0b", "Pokok", "🍚"], [la, "#3b82f6", "Lauk", "🍗"]];
	let a0 = -Math.PI / 2; let svg = `<svg viewBox="0 0 120 120" class="mp-gz-plate"><circle cx="60" cy="60" r="58" class="mp-gz-plate-rim"/>`;
	let labels = "";
	for (const [v, c, , e] of parts) {
		if (!v) continue;
		const a1 = a0 + (v / tot) * Math.PI * 2;
		const x0 = 60 + 50 * Math.cos(a0), y0 = 60 + 50 * Math.sin(a0), x1 = 60 + 50 * Math.cos(a1), y1 = 60 + 50 * Math.sin(a1);
		svg += `<path d="M60 60 L${x0.toFixed(1)} ${y0.toFixed(1)} A50 50 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${c}" opacity=".88"/>`;
		const am = (a0 + a1) / 2; labels += `<text x="${(60 + 30 * Math.cos(am)).toFixed(1)}" y="${(64 + 30 * Math.sin(am)).toFixed(1)}" text-anchor="middle" font-size="13">${e}</text>`;
		a0 = a1;
	}
	const w = el.createDiv("mp-gz-platew");
	w.createDiv().innerHTML = svg + labels + "</svg>";
	const lg = w.createDiv("mp-gz-plate-lg");
	for (const [v, c, l] of parts) { if (!v) continue; const x = lg.createDiv(); x.createSpan({ cls: "mp-kl-dot" }).style.background = c; x.createSpan({ text: `${l} ${Math.round((v / tot) * 100)}%` }); }
}

// ================================================================== MENU 14 HARI
export type Slot = { s: Dish["slot"]; t: string; at: string; share: number; key: string };
export function slots(st?: Style): Slot[] {
	if (st?.pattern === "if") return [{ s: "m", t: "Makan 1 (buka jendela)", at: "12.00", share: 0.42, key: "m1" }, { s: "s", t: "Selingan", at: "15.30", share: 0.16, key: "s1" }, { s: "m", t: "Makan 2 (tutup jendela)", at: "19.30", share: 0.42, key: "m2" }];
	if (st?.pattern === "3+1") return [{ s: "b", t: "Sarapan", at: "07.00", share: 0.28, key: "b" }, { s: "m", t: "Makan siang", at: "12.30", share: 0.34, key: "m1" }, { s: "s", t: "Selingan sore", at: "15.30", share: 0.1, key: "s2" }, { s: "m", t: "Makan malam", at: "18.30", share: 0.28, key: "m2" }];
	return [{ s: "b", t: "Sarapan", at: "06.30", share: 0.24, key: "b" }, { s: "s", t: "Selingan pagi", at: "09.30", share: 0.1, key: "s1" }, { s: "m", t: "Makan siang", at: "12.30", share: 0.3, key: "m1" }, { s: "s", t: "Selingan sore", at: "15.30", share: 0.1, key: "s2" }, { s: "m", t: "Makan malam", at: "18.30", share: 0.26, key: "m2" }];
}
function rng(seed: number) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pool(s: GS, slot: Dish["slot"]): Dish[] {
	const avoid = new Set(s.conds.flatMap((c) => AVOID[c] ?? []));
	const veg = s.conds.includes("veg");
	let p = DISHES.filter((d) => d.slot === slot && !d.tags.some((t) => avoid.has(t)) && (!veg || d.tags.includes("veg")));
	if (slot === "s") {
		if (["turun", "cepat", "recomp"].includes(s.goal)) p = p.filter((d) => !d.tags.includes("energi"));
		if (["naik", "otot"].includes(s.goal)) { const q = p.filter((d) => d.tags.includes("energi") || d.tags.includes("hprot")); if (q.length >= 4) p = q; }
	}
	return p.length ? p : DISHES.filter((d) => d.slot === slot);
}
function shuffled<T>(arr: T[], seed: number): T[] { const r = rng(seed); const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function dayPlan(s: GS, day: number, target: number): { sl: Slot; d: Dish; x: number }[] {
	const st = STYLES.find((x) => x.k === s.style);
	const out: { sl: Slot; d: Dish; x: number }[] = [];
	const used = new Set<string>();
	for (const [i, sl] of slots(st).entries()) {
		const ov = s.ov[`${day}:${sl.key}`];
		let d = ov ? dishBy(ov) : undefined;
		if (!d) {
			const P = [...new Set(pool(s, sl.s))];
			const L = shuffled(P, s.seed * 31 + (sl.s === "b" ? 1 : sl.s === "m" ? 2 : 3));
			const off = sl.key === "m2" || sl.key === "s2" ? Math.floor(L.length / 2) : 0;
			let j = (day + off) % L.length;
			for (let t = 0; t < L.length && used.has(L[j].k); t++) j = (j + 1) % L.length;
			d = L[j];
		}
		used.add(d.k);
		const x = Math.max(0.5, Math.min(2, r25((target * sl.share) / d.kcal)));
		out.push({ sl, d, x });
		void i;
	}
	return out;
}
export const startOf = (s: GS) => { if (!s.start) s.start = isoDay(); return new Date(s.start + "T00:00:00"); };
const todayIdx = (s: GS) => Math.floor((new Date(isoDay() + "T00:00:00").getTime() - startOf(s).getTime()) / 86400000);
function menu14(hub: HubView, el: HTMLElement) {
	const s = gs(hub); const k = calc(s);
	if (!s.style) s.style = rankStyles(s)[0].st.k;
	const st = STYLES.find((x) => x.k === s.style)!;
	const t0 = startOf(s);
	const ti = todayIdx(s);
	if (s.day < 0 || s.day >= DAYS) s.day = 0;
	const head = el.createDiv("mp-gz-mhead");
	head.style.setProperty("--sc", st.c);
	const hl = head.createDiv();
	hl.createDiv({ cls: "mp-gz-mhead-t", text: `${st.e} ${st.t}` });
	hl.createDiv({ cls: "mp-gz-mhead-s", text: `${k.goal.e} ${k.goal.t} · target ${fmtN(k.target, 0)} kkal${s.conds.length ? " · " + s.conds.map((c) => CONDS.find((x) => x[0] === c)?.[1]).join(", ") : ""}` });
	const ha = head.createDiv("mp-gz-mhead-a");
	const b1 = ha.createEl("button", { text: "🎲 Acak ulang" }); b1.onclick = () => { s.seed = Math.floor(Math.random() * 99999); s.ov = {}; sv(hub); play("flip"); hub.renderPage(); };
	const b2 = ha.createEl("button", { text: "🔁 Ganti diet" }); b2.onclick = () => goTab(hub, "diet");
	const b4 = ha.createEl("button", { text: "🖨️ Cetak" }); b4.onclick = () => goTab(hub, "cetak");
	const b3 = ha.createEl("button", { text: ti >= 0 && ti < DAYS ? "📆 Mulai ulang hari ini" : "📆 Mulai hari ini" }); b3.onclick = () => { s.start = isoDay(); s.eat = {}; s.day = 0; sv(hub); hub.renderPage(); };
	// strip hari
	const strip = el.createDiv("mp-gz-days");
	for (let d = 0; d < DAYS; d++) {
		const dt = new Date(t0.getTime() + d * 86400000);
		const plan = dayPlan(s, d, k.target);
		const done = plan.filter((p) => s.eat[`${d}:${p.sl.key}`]).length;
		const b = strip.createEl("button", { cls: "mp-gz-day" + (s.day === d ? " is-on" : "") + (d === ti ? " is-today" : "") + (done === plan.length ? " is-done" : "") });
		b.createSpan({ cls: "mp-gz-day-w", text: dt.toLocaleDateString("id-ID", { weekday: "short" }) });
		b.createSpan({ cls: "mp-gz-day-n", text: String(d + 1) });
		b.createSpan({ cls: "mp-gz-day-d", text: dt.toLocaleDateString("id-ID", { day: "numeric", month: "short" }) });
		const pr = b.createSpan("mp-gz-day-p"); pr.style.setProperty("--p", `${(done / plan.length) * 100}%`);
		b.onclick = () => { s.day = d; sv(hub); hub.renderPage(); };
	}
	window.requestAnimationFrame(() => { const on = strip.querySelector<HTMLElement>(".is-on"); if (on) strip.scrollLeft = on.offsetLeft - 40; });
	const plan = dayPlan(s, s.day, k.target);
	const tot = plan.reduce((a, p) => ({ kcal: a.kcal + p.d.kcal * p.x, p: a.p + p.d.p * p.x, c: a.c + p.d.c * p.x, f: a.f + p.d.f * p.x, fib: a.fib + p.d.fib * p.x, na: a.na + p.d.na * p.x }), { kcal: 0, p: 0, c: 0, f: 0, fib: 0, na: 0 });
	const eatK = plan.filter((p) => s.eat[`${s.day}:${p.sl.key}`]).reduce((a, p) => a + p.d.kcal * p.x, 0);
	const sum = el.createDiv("mp-gz-dsum");
	ring(sum, eatK / k.target, "#16a34a", fmtN(eatK, 0), `dari ${fmtN(k.target, 0)}`, 92);
	const bars = sum.createDiv("mp-gz-dbars");
	const bar = (l: string, v: number, t: number, c: string, u = "g") => { const r = bars.createDiv("mp-gz-dbar"); const h = r.createDiv("mp-gz-dbar-h"); h.createSpan({ text: l }); h.createSpan({ cls: "mp-strong", text: `${fmtN(v, 0)}/${fmtN(t, 0)} ${u}` }); const tr = r.createDiv("mp-gz-dbar-t"); const f = tr.createDiv(); f.style.width = Math.min(100, (v / (t || 1)) * 100) + "%"; f.style.background = c; };
	bar("Energi menu", tot.kcal, k.target, "#16a34a", "kkal"); bar("Protein", tot.p, k.p, "#ef4444"); bar("Karbohidrat", tot.c, k.c, "#f59e0b"); bar("Lemak", tot.f, k.f, "#8b5cf6"); bar("Serat", tot.fib, k.fib, "#0d9488");
	const dt = new Date(t0.getTime() + s.day * 86400000);
	el.createDiv({ cls: "mp-gz-dtitle", text: `Hari ${s.day + 1} · ${dt.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}${s.day === ti ? " (hari ini)" : ""}` });
	for (const p of plan) {
		const key = `${s.day}:${p.sl.key}`;
		const c = el.createDiv("mp-gz-meal" + (s.eat[key] ? " is-eaten" : ""));
		const tm = c.createDiv("mp-gz-meal-tm"); tm.createDiv({ cls: "mp-gz-meal-at", text: p.sl.at }); tm.createDiv({ cls: "mp-gz-meal-sl", text: p.sl.t });
		const art = c.createDiv({ cls: "mp-gz-meal-e", text: p.d.e });
		const tx = c.createDiv("mp-gz-meal-tx");
		tx.createDiv({ cls: "mp-gz-meal-n", text: p.d.n });
		tx.createDiv({ cls: "mp-gz-meal-x", text: `${p.x !== 1 ? `porsi ×${fmtN(p.x, 2)} · ` : ""}${fmtN(p.d.kcal * p.x, 0)} kkal · P ${fmtN(p.d.p * p.x, 0)} · KH ${fmtN(p.d.c * p.x, 0)} · L ${fmtN(p.d.f * p.x, 0)} g` });
		tx.createDiv({ cls: "mp-gz-meal-i", text: "🛒 " + p.d.ing.join(", ") });
		const a = c.createDiv("mp-gz-meal-a");
		const sw = a.createEl("button", { cls: "mp-gz-sw", text: "🔄", attr: { title: "Ganti hidangan", "aria-label": "Ganti hidangan" } });
		sw.onclick = (e) => {
			e.stopPropagation();
			const P = [...new Set(pool(s, p.sl.s))]; const others = new Set(plan.filter((q) => q !== p).map((q) => q.d.k));
			let i = P.findIndex((d) => d.k === p.d.k);
			for (let t = 0; t < P.length; t++) { i = (i + 1) % P.length; if (!others.has(P[i].k)) break; }
			s.ov[key] = P[i].k; sv(hub); art.addClass("is-spin"); window.setTimeout(() => hub.renderPage(), 220);
		};
		const ck = a.createEl("button", { cls: "mp-gz-ck" + (s.eat[key] ? " is-on" : ""), text: s.eat[key] ? "✓" : "", attr: { title: "Sudah makan", "aria-label": "Tandai sudah makan" } });
		ck.onclick = (e) => { e.stopPropagation(); s.eat[key] = !s.eat[key]; if (s.eat[key]) play("coin"); sv(hub); hub.renderPage(); };
	}
	for (const c of s.conds) if (COND_NOTE[c]) el.createDiv({ cls: "mp-gz-note", text: COND_NOTE[c] });
	if (tot.na > 2000) el.createDiv({ cls: "mp-gz-warn", text: `🧂 Natrium dari hidangan ±${fmtN(tot.na, 0)} mg — kurangi garam/kecap saat memasak.` });
	const act = el.createDiv("mp-kl-actions");
	btn(act, "Salin menu hari ini", "copy", () => void copy(dayText(s, s.day, k.target)), "soft");
	btn(act, "Kirim WA (minggu ini)", "send", () => void shareWa(weekText(s, Math.floor(s.day / 7), k.target)), "soft");
	btn(act, "Cetak PDF untuk pasien", "printer", () => goTab(hub, "cetak"), "primary");
	// belanja
	const sh = sect(el, "🛒", "Daftar belanja", "Dikelompokkan dari menu; jumlah = berapa kali dimasak");
	const wk = sh.createDiv("mp-kl-seg");
	for (const [v, l] of [[0, "Mg 1"], [1, "Mg 2"], [2, "Mg 3"], [3, "Mg 4"], [4, "Hari 29–30"]] as const) { const b = wk.createEl("button", { cls: "mp-kl-seg-b" + (s.wk === v ? " is-on" : ""), text: l }); b.onclick = () => { s.wk = v; sv(hub); hub.renderPage(); }; }
	const list = shop(s, s.wk, k.target);
	const grid = sh.createDiv("mp-gz-shop");
	for (const [cat, items] of list) {
		const c = grid.createDiv("mp-gz-shopc");
		c.createDiv({ cls: "mp-strong", text: cat });
		for (const [n, cnt] of items) { const r = c.createEl("label", { cls: "mp-gz-shopi" }); r.createEl("input", { type: "checkbox" }); r.createSpan({ text: n }); r.createSpan({ cls: "mp-kl-muted", text: `×${cnt}` }); }
	}
	btn(sh.createDiv("mp-kl-actions"), "Salin daftar belanja", "copy", () => void copy(`Daftar belanja minggu ${s.wk + 1}\n` + list.map(([c, it]) => `\n${c}\n` + it.map(([n, x]) => `☐ ${n} (×${x})`).join("\n")).join("\n")), "soft");
}
export function dayText(s: GS, d: number, target: number): string {
	const t0 = startOf(s); const dt = new Date(t0.getTime() + d * 86400000);
	return [`*Hari ${d + 1} — ${dt.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}* (±${fmtN(target, 0)} kkal)`, ...dayPlan(s, d, target).map((p) => `${p.sl.at} ${p.sl.t}: ${p.d.n}${p.x !== 1 ? ` (porsi ×${fmtN(p.x, 2)})` : ""} — ${fmtN(p.d.kcal * p.x, 0)} kkal`)].join("\n");
}
function weekText(s: GS, w: number, target: number): string {
	const st = STYLES.find((x) => x.k === s.style);
	return [`🥗 Menu ${st?.t ?? ""} — minggu ${w + 1}`, "", ...Array.from({ length: Math.max(0, Math.min(7, DAYS - w * 7)) }, (_, i) => dayText(s, w * 7 + i, target) + "\n")].join("\n");
}
const CAT: [string, RegExp][] = [["🍗 Lauk hewani", /ayam|ikan|daging|telur|udang|cumi|tuna|teri|sarden|bandeng|nila|tongkol|kembung|salmon/], ["🫘 Lauk nabati", /tempe|tahu|kacang|edamame|oncom/], ["🍚 Makanan pokok", /beras|roti|oat|kentang|ubi|jagung|mi |mi$|lontong|soun|granola/], ["🍎 Buah", /pisang|pepaya|apel|jeruk|semangka|alpukat|kurma|buah|belimbing/], ["🥛 Susu & lainnya", /susu|yogurt|santan|minyak|kecap|madu|gula|selai|almond|bumbu|kluwek|kelapa/]];
export function shop(s: GS, w: number, target: number): [string, [string, number][]][] {
	const m = new Map<string, number>();
	for (let d = w * 7; d < Math.min(DAYS, w * 7 + 7); d++) for (const p of dayPlan(s, d, target)) for (const i of p.d.ing) m.set(i, (m.get(i) ?? 0) + 1);
	const out = new Map<string, [string, number][]>();
	for (const [n, c] of [...m.entries()].sort((a, b) => b[1] - a[1])) { const cat = CAT.find(([, re]) => re.test(n))?.[0] ?? "🥬 Sayur & bumbu"; (out.get(cat) ?? out.set(cat, []).get(cat)!).push([n, c]); }
	const order = ["🍚 Makanan pokok", "🍗 Lauk hewani", "🫘 Lauk nabati", "🥬 Sayur & bumbu", "🍎 Buah", "🥛 Susu & lainnya"];
	return order.filter((o) => out.has(o)).map((o) => [o, out.get(o)!]);
}

// ================================================================== PANTAU
function pantau(hub: HubView, el: HTMLElement) {
	const s = gs(hub); const k = calc(s);
	const today = isoDay();
	if (s.water.d !== today) { s.water = { d: today, n: 0 }; }
	// air
	const gl = Math.round(k.water / 250);
	const wc = sect(el, "💧", "Air minum hari ini", `${s.water.n}/${gl} gelas (250 mL) · target ${fmtN(k.water / 1000, 1)} L`);
	const gr = wc.createDiv("mp-gz-glasses");
	for (let i = 0; i < gl; i++) {
		const b = gr.createEl("button", { cls: "mp-gz-glass" + (i < s.water.n ? " is-on" : ""), attr: { "aria-label": `gelas ${i + 1}` } });
		b.createDiv("mp-gz-glass-f");
		b.onclick = () => { s.water.n = i < s.water.n ? i : i + 1; if (s.water.n === gl) { play("achievement"); new Notice("💧 Target minum hari ini tercapai!"); } else play("click"); sv(hub); hub.renderPage(); };
	}
	// BB
	const bc = sect(el, "⚖️", "Catat berat badan", "Timbang 1×/minggu, pagi setelah BAK, sebelum makan");
	const r = bc.createDiv("mp-kl-ptf-r");
	const box = r.createDiv("mp-kl-in"); box.createEl("label", { text: "BB hari ini (kg)" });
	const i = box.createEl("input", { type: "text", attr: { inputmode: "decimal", placeholder: String(s.w).replace(".", ",") } });
	const add = r.createEl("button", { cls: "mp-kl-cta", text: "＋ Simpan" });
	add.onclick = () => { const v = parseFloat(i.value.replace(",", ".")); if (!(v > 20)) return; s.log = s.log.filter((x) => x.d !== today); s.log.push({ d: today, w: v }); s.log.sort((a, b) => a.d.localeCompare(b.d)); s.w = v; sv(hub); play("coin"); hub.renderPage(); };
	if (s.log.length) {
		const first = s.log[0], last = s.log[s.log.length - 1];
		const diff = last.w - first.w;
		const tw = targetW(s, k);
		const kp = bc.createDiv("mp-kl-kpis");
		const kpi = (e: string, v: string, l: string, c: string) => { const x = kp.createDiv("mp-kl-kpi"); x.style.setProperty("--kc", c); x.createDiv({ cls: "mp-kl-kpi-e", text: e }); x.createDiv({ cls: "mp-kl-kpi-v", text: v }); x.createDiv({ cls: "mp-kl-kpi-l", text: l }); };
		kpi("📍", `${fmtN(last.w, 1)}`, "BB terakhir (kg)", "#0ea5e9");
		kpi(diff <= 0 ? "📉" : "📈", `${diff > 0 ? "+" : ""}${fmtN(diff, 1)}`, `sejak ${new Date(first.d).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`, diff * Math.sign(k.goal.adj || -1) >= 0 ? "#16a34a" : "#dc2626");
		kpi("🏁", `${fmtN(Math.abs(tw - last.w), 1)}`, "kg lagi ke target", "#a855f7");
		const pts = s.log.map((x) => [new Date(x.d).getTime(), x.w] as [number, number]);
		const t0 = pts[0][0];
		const proj: [number, number][] = [[t0, first.w], [t0 + (k.weeks || 12) * 7 * 86400000, first.w + k.weekly * (k.weeks || 12)]];
		lineChart(bc, [{ name: "BB", color: "#0ea5e9", pts }, { name: "Rencana", color: "#a855f7", pts: proj, dash: true }], { h: 180, band: [k.lo, k.hi], xFmt: (x) => new Date(x).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) });
		const lst = bc.createDiv("mp-gz-log");
		for (const x of [...s.log].reverse().slice(0, 8)) { const rr = lst.createDiv("mp-gz-logi"); rr.createSpan({ text: new Date(x.d).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" }) }); rr.createSpan({ cls: "mp-strong", text: `${fmtN(x.w, 1)} kg` }); const del = rr.createEl("button", { cls: "mp-kl-x", text: "✕" }); del.onclick = () => { s.log = s.log.filter((y) => y !== x); sv(hub); hub.renderPage(); }; }
	} else bc.createDiv({ cls: "mp-kl-muted", text: "Belum ada catatan — grafik progres muncul setelah 1 catatan." });
	// kepatuhan menu
	const ti = todayIdx(s);
	if (s.start && ti >= 0) {
		const ac = sect(el, "✅", `Kepatuhan menu ${DAYS} hari`, `hari ke-${Math.min(DAYS, ti + 1)}`);
		const g = ac.createDiv("mp-gz-heat");
		let tot = 0, done = 0;
		for (let d = 0; d < DAYS; d++) {
			const plan = dayPlan(s, d, k.target); const n = plan.filter((p) => s.eat[`${d}:${p.sl.key}`]).length;
			if (d <= ti) { tot += plan.length; done += n; }
			const c = g.createDiv("mp-gz-heat-c" + (d > ti ? " is-future" : "")); c.style.setProperty("--p", String(n / plan.length)); c.setText(String(d + 1)); c.setAttr("title", `Hari ${d + 1}: ${n}/${plan.length}`);
		}
		ac.createDiv({ cls: "mp-gz-big", text: tot ? `${Math.round((done / tot) * 100)}% makan sesuai menu` : "Mulai centang hidangan di tab Menu 30 hari" });
	}
}

// ================================================================== OLAHRAGA
function olahraga(hub: HubView, el: HTMLElement) {
	const s = gs(hub); const k = calc(s);
	const c = sect(el, "🔥", "Kalori terbakar", `BB ${fmtN(s.w, 1)} kg · rumus MET × 3,5 × BB / 200 × menit`);
	const g = c.createDiv("mp-gz-mets");
	MET.forEach(([e, t, m], i) => { const b = g.createEl("button", { cls: "mp-gz-met" + (s.exA === i ? " is-on" : "") }); b.createSpan({ cls: "mp-gz-met-e", text: e }); b.createSpan({ cls: "mp-gz-met-t", text: t }); b.createSpan({ cls: "mp-gz-met-m", text: `MET ${fmtN(m, 1)}` }); b.onclick = () => { s.exA = i; sv(hub); hub.renderPage(); }; });
	const r = c.createDiv("mp-gz-exr");
	r.createSpan({ text: "Durasi" });
	const sl = r.createEl("input", { type: "range", cls: "mp-gz-range", attr: { min: "5", max: "120", step: "5" } }); sl.value = String(s.exM);
	const out = c.createDiv("mp-gz-exout");
	const draw = () => {
		const [e, t, m] = MET[s.exA] ?? MET[0];
		const kc = (m * 3.5 * s.w / 200) * s.exM;
		out.empty();
		const big = out.createDiv("mp-gz-exbig"); big.createSpan({ text: e }); big.createSpan({ cls: "mp-gz-exbig-v", text: `${fmtN(kc, 0)} kkal` }); big.createSpan({ cls: "mp-kl-muted", text: `${t} · ${s.exM} menit` });
		const eq = out.createDiv("mp-gz-eq");
		for (const [fe, fn, fk] of [["🍚", "porsi nasi", 180], ["🍌", "pisang", 108], ["🍗", "ayam goreng", 245], ["🧋", "es teh manis", 120], ["🍩", "donat", 250]] as const) { const x = eq.createDiv("mp-gz-eqi"); x.createSpan({ text: fe }); x.createSpan({ cls: "mp-strong", text: `≈ ${fmtN(kc / fk, 1)}` }); x.createSpan({ cls: "mp-kl-muted", text: fn }); }
	};
	sl.oninput = () => { s.exM = +sl.value; draw(); };
	sl.onchange = () => sv(hub);
	draw();
	const p = sect(el, "📋", `Program latihan: ${k.goal.t}`, "WHO 2020: 150–300 menit aktivitas sedang + latihan otot 2×/minggu");
	for (const x of EX_PLAN[s.goal] ?? EX_PLAN.jaga) p.createDiv({ cls: "mp-gz-rule", text: x });
	const wk = p.createDiv("mp-gz-week");
	const plan: Record<string, string[]> = { turun: ["🚶 45'", "🏋️ 30'", "🚶 45'", "🧘", "🚴 45'", "🏋️ 30'", "😴"], cepat: ["🏃 40'", "🏋️ 40'", "🚶 60'", "🏋️ 40'", "⚡ HIIT 20'", "🚴 60'", "😴"], otot: ["🏋️ Atas", "🏋️ Bawah", "🚶 30'", "🏋️ Atas", "🏋️ Bawah", "🚴 30'", "😴"], naik: ["🏋️ 45'", "🧘", "🏋️ 45'", "🚶 30'", "🏋️ 45'", "😴", "😴"], recomp: ["🏋️ 45'", "🚶 45'", "🏋️ 45'", "🚴 40'", "🏋️ 45'", "🚶 60'", "😴"], lari: ["🏃 mudah 40'", "🏋️ 30'", "🏃 interval", "😴", "🏃 tempo 30'", "🏃 panjang 70'", "😴"], jaga: ["🚶 30'", "🏋️ 30'", "🚶 30'", "🧘", "🚴 30'", "🏋️ 30'", "😴"] };
	["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].forEach((d, i) => { const x = wk.createDiv("mp-gz-wd"); x.createDiv({ cls: "mp-gz-wd-d", text: d }); x.createDiv({ cls: "mp-gz-wd-a", text: (plan[s.goal] ?? plan.jaga)[i] }); });
	p.createDiv({ cls: "mp-kl-muted", text: "Belum terbiasa olahraga, punya penyakit jantung, hamil, atau nyeri dada saat aktivitas → periksa dulu ke dokter sebelum mulai." });
}

// ================================================================== BAHAN PENUKAR
function penukar(hub: HubView, el: HTMLElement) {
	const s = gs(hub); const k = calc(s);
	const T = Math.round(k.target / 100) * 100;
	// distribusi penukar perkiraan untuk target kalori (pola Persagi/PERKENI)
	const kh = Math.max(3, Math.round((T * 0.5) / 175 * 2) / 2);
	const hr = T < 1500 ? 2 : T < 2100 ? 3 : 4, hs = 1, nb = T < 1500 ? 2 : 3, sy = 3, bh = T < 1500 ? 3 : 4, su = T >= 1900 ? 1 : 0;
	const used = kh * 175 + hr * 50 + hs * 75 + nb * 75 + sy * 25 + bh * 50 + su * 125;
	const mi = Math.max(2, Math.round((T - used) / 50));
	const dist: [string, string, number][] = [["🍚", "Karbohidrat", kh], ["🐟", "Hewani rendah lemak", hr], ["🥚", "Hewani lemak sedang", hs], ["🫘", "Nabati", nb], ["🥬", "Sayur B", sy], ["🍎", "Buah", bh], ["🥛", "Susu rendah lemak", su], ["🫒", "Minyak", mi]];
	const c = sect(el, "🧮", `Porsi penukar sehari untuk ±${fmtN(T, 0)} kkal`, "Bagi rata ke 3 makan + selingan; sayur A bebas");
	const g = c.createDiv("mp-gz-exg");
	for (const [e, l, n] of dist) { if (!n) continue; const x = g.createDiv("mp-gz-exc"); x.createDiv({ cls: "mp-gz-exc-e", text: e }); x.createDiv({ cls: "mp-gz-exc-n", text: fmtN(n, 1) }); x.createDiv({ cls: "mp-kl-muted", text: l }); }
	const nav = el.createDiv("mp-gz-xnav");
	for (const x of EXCH) { const b = nav.createEl("button", { cls: "mp-gz-xb" + (s.xOpen === x.k ? " is-on" : "") }); b.style.setProperty("--xc", x.c); b.createSpan({ text: x.e }); b.createSpan({ text: x.t.replace(/^Golongan [IVX]+ — /, "") }); b.onclick = () => { s.xOpen = x.k; sv(hub); hub.renderPage(); }; }
	const X = EXCH.find((x) => x.k === s.xOpen) ?? EXCH[0];
	const d = el.createDiv("mp-gz-xd"); d.style.setProperty("--xc", X.c);
	d.createDiv({ cls: "mp-gz-xd-t", text: `${X.e} ${X.t}` });
	d.createDiv({ cls: "mp-gz-xd-n", text: X.nut });
	const lst = d.createDiv("mp-gz-xl");
	for (const [n, p] of X.items) { const r = lst.createDiv("mp-gz-xi"); r.createSpan({ cls: "mp-strong", text: n }); r.createSpan({ text: p }); }
	el.createDiv({ cls: "mp-kl-muted", text: "Satu penukar dalam golongan yang sama dapat saling ditukar (mis. 100 g nasi = 3 iris roti = 2 kentang sedang). Sumber: Penuntun Diet AsDI/Persagi." });
}
export const _gz = { calc, dayPlan, rankStyles, pool };
