/**
 * MedPro 7.4 — Prescription Studio: input cepat satu baris (dengan konfirmasi), matriks interaksi resep, dan jadwal minum.
 * Semua memakai mesin yang sudah ada (searchDrugs, checkIx, newLine, slot waktu LO) — tidak ada rumus atau data baru.
 * Prinsip: tidak mengarang dosis/aturan pakai; bagian yang tidak ditulis atau ambigu DITANDAI dan wajib dikonfirmasi.
 */
import type { HubView } from "../hub-view";
import type { Drug, Sev } from "../med-data";
import { checkIx } from "../med-engine";
import { parseQuick, type Parsed } from "./parse";
export { parseQuick } from "./parse";
import { layLine, newLine, type Ctx, type Draft, type LO, type PLine } from "../rx-pro";
import { dsDrawer } from "../ui/ds";
import { btn, icon, status, tag } from "../ui/kit8";
import { tile } from "../ui/ikon";

/** Buat baris resep dari hasil urai yang sudah dikonfirmasi. Bagian yang tidak ditulis memakai regimen database dan ditandai "otomatis". */
export function lineFromParsed(P: Parsed, d: Drug, prep: number, c: Ctx): { line: PLine; auto: string[] } {
	const l = newLine(d, c, prep, P.days); const auto: string[] = []; const p = d.preps[prep];
	if (P.prn) { l.freq = 0; l.auto = false; } else if (P.freq !== undefined) { l.freq = P.freq; l.auto = false; } else if (P.interval) { l.freq = Math.round((24 / P.interval) * 100) / 100; l.auto = false; l.note = `tiap ${P.interval} jam`; } else auto.push("frekuensi");
	if (P.per !== undefined && p) { if ((p.form === "tab" || p.form === "kap") && p.mg) { l.dose = P.per * p.mg; l.unit = "mg"; l.auto = false; } else auto.push("dosis (jumlah per pakai tidak dapat dikonversi tanpa kekuatan per satuan)"); } else auto.push("dosis");
	if (P.days === undefined) auto.push("lama pemberian");
	if (P.qty !== undefined) l.qty = P.qty;
	if (P.meal) l.meal = P.meal; if (P.hs) l.hs = true;
	return { line: l, auto };
}

/** Bilah input cepat di editor resep: urai → pratinjau terstruktur → konfirmasi. */
export function quickBar(host: HTMLElement, hub: HubView, dr: Draft, c: Ctx, add: (l: PLine) => void) {
	const w = host.createDiv("mp-rxq"); const top = w.createDiv("mp-rxq-f"); icon(top, "zap", 16);
	const i = top.createEl("input", { type: "text", attr: { placeholder: "Input cepat: amoksisilin 500 mg kap 3x1 5 hari no XV", "aria-label": "Input resep cepat satu baris", autocomplete: "off", "data-nosave": "1", "data-no-frasa": "1" } });
	const out = w.createDiv("mp-rxq-o"); let P: Parsed | null = null, pickD: Drug | undefined, pickP: number | undefined, tmr = 0;
	const draw = () => {
		out.empty(); if (!P || !i.value.trim()) return; const d = pickD ?? P.drug;
		const g = out.createDiv("mp-rxq-g"); const row = (k: string, v: string | undefined, warn = false) => { const r = g.createDiv("mp-rxq-r" + (warn ? " is-warn" : v ? "" : " is-none")); r.createSpan({ cls: "k", text: k }); r.createSpan({ cls: "v", text: v ?? "tidak ditulis" }); };
		if (d) row("Obat", d.name); else { const r = g.createDiv("mp-rxq-r is-warn"); r.createSpan({ cls: "k", text: "Obat" }); const v = r.createDiv("v"); if (!P.cands.length) v.setText(P.name ? `"${P.name}" tidak ditemukan` : "belum dikenali"); else { v.createSpan({ text: "Pilih: " }); for (const x of P.cands) { const b = v.createEl("button", { cls: "mp-md-rchip is-link", text: x.name, attr: { type: "button" } }); b.onclick = () => { pickD = x; pickP = undefined; draw(); }; } } }
		const prep = pickP ?? (d && pickD ? undefined : P.prep);
		if (d) { const r = g.createDiv("mp-rxq-r" + (prep === undefined ? " is-warn" : "")); r.createSpan({ cls: "k", text: "Sediaan" }); const v = r.createDiv("v"); if (prep !== undefined) v.setText(d.preps[prep].label); else { if (P.prepNote) v.createDiv({ cls: "n", text: P.prepNote }); for (const [x, j] of d.preps.map((p, j) => [p, j] as const)) { const b = v.createEl("button", { cls: "mp-md-rchip is-link", text: x.label, attr: { type: "button" } }); b.onclick = () => { pickP = j; draw(); }; } } }
		row("Frekuensi", P.prn ? "bila perlu" : P.freq !== undefined ? `${P.freq}× sehari${P.per !== undefined ? `, ${P.per} per pakai` : ""}` : P.interval ? `tiap ${P.interval} jam` : undefined);
		row("Lama", P.days !== undefined ? `${P.days} hari` : undefined); row("Jumlah", P.qty !== undefined ? String(P.qty) : undefined);
		if (P.meal || P.hs) row("Waktu", [P.meal ? `${P.meal} makan` : "", P.hs ? "sebelum tidur" : ""].filter(Boolean).join(", "));
		for (const n of P.notes) { const x = out.createDiv("mp-rxq-note"); icon(x, "triangle-alert", 14); x.createSpan({ text: n }); }
		const a = out.createDiv("mp-rxq-a");
		if (d && prep !== undefined) {
			const missing = [P.freq === undefined && !P.prn && !P.interval ? "frekuensi" : "", P.per === undefined ? "dosis per pakai" : "", P.days === undefined ? "lama" : ""].filter(Boolean);
			if (missing.length) { const x = out.createDiv("mp-rxq-note is-info"); icon(x, "info", 14); x.createSpan({ text: `Tidak ditulis: ${missing.join(", ")}. Akan diisi dari regimen database dan ditandai otomatis — periksa sebelum mencetak.` }); }
			btn(a, "Tambahkan ke resep", "check", () => { const { line } = lineFromParsed(P!, d, prep, c); add(line); i.value = ""; P = null; pickD = undefined; pickP = undefined; draw(); i.focus(); }, "primary", { sm: true });
		}
		btn(a, "Batal", "x", () => { i.value = ""; P = null; draw(); }, "ghost", { sm: true });
	};
	i.oninput = () => { window.clearTimeout(tmr); tmr = window.setTimeout(() => { pickD = undefined; pickP = undefined; P = i.value.trim() ? parseQuick(i.value, c.D) : null; draw(); }, 160); };
	i.onkeydown = (e) => { if (e.key === "Escape") { i.value = ""; P = null; draw(); } else if (e.key === "Enter") { e.preventDefault(); out.querySelector<HTMLButtonElement>(".mp-rxq-a .is-primary, .mp-rxq-a button")?.click(); } };
	void hub; void dr;
}

// ================================================================ matriks interaksi
const SEV_RANK: Record<Sev, number> = { kontra: 4, mayor: 3, moderat: 2, minor: 1 };
const SEV_L: Record<Sev, [string, string]> = { kontra: ["Kontraindikasi", "red"], mayor: ["Mayor", "red"], moderat: ["Moderat", "amber"], minor: ["Minor", "blue"] };
/** Matriks interaksi semua obat di resep (database interaksi MedPro). Sel kosong = tidak ditemukan pada data tersedia, BUKAN jaminan aman. */
export function ixMatrix(hub: HubView, host: HTMLElement, los: LO[]) {
	const items = los.filter((o) => o.l.name.trim()); const D = items.map((o) => o.d);
	const w = host.createDiv("mp-rxm"); const hd = w.createDiv("mp-rxm-h"); hd.createEl("h3", { text: "Matriks interaksi" });
	hd.createDiv({ cls: "mp-small mp-muted", text: "Sumber: database interaksi MedPro. Sel \"—\" berarti tidak ditemukan pada data tersedia, bukan berarti pasti aman." });
	if (items.length < 2) { w.createDiv({ cls: "mp-small mp-muted", text: "Tambahkan minimal dua obat untuk melihat matriks." }); return; }
	const known = D.filter((d): d is Drug => !!d), { hits, dupes } = checkIx(known);
	const cell = (a?: Drug, b?: Drug) => { if (!a || !b) return null; const H = hits.filter((h) => (h.a.id === a.id && h.b.id === b.id) || (h.a.id === b.id && h.b.id === a.id)); return H.sort((x, y) => SEV_RANK[y.rule.sev] - SEV_RANK[x.rule.sev]); };
	const open = (a: string, b: string, H: ReturnType<typeof cell>) => dsDrawer(hub.contentEl, `${a} + ${b}`, (bd) => {
		if (!H) { bd.createDiv({ cls: "mp-small mp-muted", text: "Salah satu obat ditulis manual dan tidak ada di database — interaksi belum dapat dievaluasi." }); return; }
		if (!H.length) { bd.createDiv({ cls: "mp-small mp-muted", text: "Tidak ditemukan interaksi pada database MedPro. Database tidak lengkap; tetap periksa literatur bila ragu." }); return; }
		for (const h of H) { const s = bd.createDiv("mp-rxm-d"); const st = s.createDiv(); status(st, SEV_L[h.rule.sev][1] as never, SEV_L[h.rule.sev][0]); s.createEl("p", { text: h.rule.eff }); if (h.rule.mech) s.createEl("p", { cls: "m", text: `Mekanisme: ${h.rule.mech}` }); s.createEl("p", { cls: "a", text: `Tindakan / pemantauan: ${h.rule.act}` }); if (h.rule.src) s.createEl("p", { cls: "src", text: `Sumber: ${h.rule.src}` }); }
	});
	const tb = w.createDiv("mp-rxm-wrap").createEl("table", { cls: "mp-rxm-t" }); const tr0 = tb.createEl("tr"); tr0.createEl("th");
	items.forEach((o, j) => tr0.createEl("th", { text: String(j + 1), attr: { title: o.l.name, scope: "col" } }));
	items.forEach((oa, i) => {
		const tr = tb.createEl("tr"); const th = tr.createEl("th", { attr: { scope: "row" } }); th.createSpan({ cls: "n", text: `${i + 1}` }); th.createSpan({ text: oa.l.name });
		items.forEach((ob, j) => {
			const td = tr.createEl("td"); if (i === j) { td.addClass("is-self"); return; } const H = cell(oa.d, ob.d);
			const b = td.createEl("button", { attr: { type: "button" } }); if (!H) { b.addClass("is-nd"); b.setText("?"); b.title = "Belum ada data (obat manual)"; } else if (!H.length) { b.addClass("is-0"); b.setText("—"); b.title = "Tidak ditemukan pada data tersedia"; } else { const sv = H[0].rule.sev; b.addClass("is-" + sv); b.setText(SEV_L[sv][0].slice(0, 3)); b.title = `${SEV_L[sv][0]}: ${H[0].rule.eff}`; }
			b.setAttr("aria-label", `${oa.l.name} dan ${ob.l.name}: ${b.title}`); b.onclick = () => open(oa.l.name, ob.l.name, H);
		});
	});
	// daftar ringkas (HP & pembaca layar)
	const L = w.createDiv("mp-rxm-l"); const pairs = hits.sort((x, y) => SEV_RANK[y.rule.sev] - SEV_RANK[x.rule.sev]);
	if (!pairs.length) L.createDiv({ cls: "mp-small mp-muted", text: "Tidak ditemukan interaksi antarobat pada data tersedia." });
	for (const h of pairs) { const r = L.createEl("button", { cls: "mp-rxm-li", attr: { type: "button" } }); status(r, SEV_L[h.rule.sev][1] as never, SEV_L[h.rule.sev][0]); r.createSpan({ cls: "t", text: `${h.a.name} + ${h.b.name}` }); r.createSpan({ cls: "s", text: h.rule.eff }); r.onclick = () => open(h.a.name, h.b.name, [h]); }
	for (const x of dupes) { const r = L.createDiv("mp-rxm-li is-dup"); status(r, "amber", "Duplikasi"); r.createSpan({ cls: "t", text: x.label }); r.createSpan({ cls: "s", text: x.drugs.map((d) => d.name).join(", ") }); }
	const nd = items.filter((o) => !o.d); if (nd.length) { const r = L.createDiv("mp-rxm-li is-nd"); status(r, "slate", "Belum dievaluasi"); r.createSpan({ cls: "t", text: nd.map((o) => o.l.name).join(", ") }); r.createSpan({ cls: "s", text: "ditulis manual, tidak ada di database interaksi" }); }
	const lg = w.createDiv("mp-rxm-lg"); for (const s of ["kontra", "mayor", "moderat", "minor"] as Sev[]) { const x = lg.createSpan("is-" + s); x.setText(SEV_L[s][0]); } lg.createSpan({ cls: "is-0", text: "— tidak ditemukan" }); lg.createSpan({ cls: "is-nd", text: "? belum ada data" });
}

// ================================================================ jadwal minum
const SLOT = ["Pagi", "Siang", "Sore", "Malam"];
const FTILE: Record<string, string> = { tab: "tablet", kap: "kapsul", syr: "sirup", drop: "tetes", supp: "supositoria", inj: "injeksi", neb: "inhaler", inf: "infus" };
/** Jadwal harian dari slot waktu yang sudah dipakai MedPro untuk etiket & PDF — instruksi dokter tidak diubah. */
export function scheduleCard(host: HTMLElement, los: LO[]) {
	const w = host.createDiv("mp-rxs"); const hd = w.createDiv("mp-rxm-h"); hd.createEl("h3", { text: "Jadwal minum harian" });
	hd.createDiv({ cls: "mp-small mp-muted", text: "Mengikuti pembagian waktu etiket MedPro. \"3× sehari\" tidak otomatis berarti tepat tiap 8 jam; bila dokter menulis interval jam, ikuti interval tersebut." });
	const g = w.createDiv("mp-rxs-g"); const hr = g.createDiv("mp-rxs-r is-h"); hr.createDiv(); for (const s of SLOT) { const c = hr.createDiv({ cls: "c", text: s }); c.dataset.s = s; }
	const prn: LO[] = [], oth: LO[] = [];
	for (const o of los.filter((x) => x.l.name.trim())) {
		if (o.freq <= 0) { prn.push(o); continue; } if (!o.slots.length) { oth.push(o); continue; }
		const r = g.createDiv("mp-rxs-r"); const n = r.createDiv("n"); tile(n, FTILE[o.form] ?? "tablet", 26); const t = n.createDiv(); t.createDiv({ cls: "t", text: o.l.name }); t.createDiv({ cls: "s", text: [o.freq < 1 ? "tiap 48 jam" : `${o.freq}× sehari`, o.mealTxt, o.l.days ? `${o.l.days} hari` : ""].filter(Boolean).join(" · ") });
		for (const s of SLOT) { const c = r.createDiv("c"); c.dataset.s = s; if (o.slots.includes(s)) { const amt = o.units !== null && o.units > 0 ? `${+o.units.toFixed(2)} ${o.form === "kap" ? "kap" : o.form === "tab" ? "tab" : o.form}` : o.ml !== null && o.ml > 0 ? `${+o.ml.toFixed(1)} mL` : "✓"; const p = c.createSpan({ cls: "dot", text: amt }); p.title = `${o.l.name}: ${layLine(o)}`; } }
	}
	if (oth.length) { const x = w.createDiv("mp-rxs-x"); x.createSpan({ cls: "k", text: "Tanpa jam tetap" }); for (const o of oth) tag(x, `${o.l.name}: ${o.s}`); }
	if (prn.length) { const x = w.createDiv("mp-rxs-x"); x.createSpan({ cls: "k", text: "Bila perlu" }); for (const o of prn) tag(x, `${o.l.name}${o.l.prn ? ` — ${o.l.prn}` : ""}`, { tone: "amber" }); }
	if (!g.querySelectorAll(".mp-rxs-r:not(.is-h)").length && !prn.length && !oth.length) w.createDiv({ cls: "mp-small mp-muted", text: "Belum ada obat dengan aturan pakai." });
	try { timeline24(w, los.filter((o) => o.l.name.trim() && o.freq > 0 && o.slots.length)); } catch (e) { console.error(e); }
}

// ================================================================ visual dosis per baris resep
const FORM_C: Record<string, string> = { tab: "#2563eb", kap: "#ea580c", syr: "#0d9488", drop: "#0891b2", inj: "#e11d48", inf: "#dc2626", supp: "#d97706", neb: "#7c3aed" };
export const formColor = (f: string) => FORM_C[f] ?? "#64748b";
export const formTileOf = (f: string) => FTILE[f] ?? "tablet";
const NS = "http://www.w3.org/2000/svg";
const sv = (p: Element, k: string, a: Record<string, string | number>) => { const e = document.createElementNS(NS, k); for (const [x, v] of Object.entries(a)) e.setAttribute(x, String(v)); p.appendChild(e); return e; };
/** Gambar jumlah per pakai (tablet/kapsul utuh & pecahan, atau spuit oral berskala mL) + slot waktu. Representasi, bukan identitas produk. */
export function doseVisual(host: HTMLElement, o: LO) {
	host.empty(); const c = formColor(o.form); host.style.setProperty("--c", c);
	const pic = host.createDiv("mp-rxv-p");
	if (o.units !== null && o.units > 0 && (o.form === "tab" || o.form === "kap")) {
		const n = o.units, whole = Math.floor(n + 1e-9), fr = +(n - whole).toFixed(2), cnt = Math.min(whole, 6);
		for (let i = 0; i < cnt; i++) { const s = sv(pic, "svg", { viewBox: "0 0 32 32", width: 26, height: 26, "aria-hidden": "true" }); if (o.form === "kap") { sv(s, "rect", { x: 3, y: 10, width: 26, height: 12, rx: 6, fill: c }); sv(s, "rect", { x: 16, y: 10, width: 13, height: 12, rx: 6, fill: "#fff", stroke: c, "stroke-width": 1.5 }); } else { sv(s, "circle", { cx: 16, cy: 16, r: 12, fill: "#fff", stroke: c, "stroke-width": 3 }); sv(s, "line", { x1: 8, y1: 16, x2: 24, y2: 16, stroke: c, "stroke-width": 1.5, opacity: .5 }); } }
		if (whole > 6) pic.createSpan({ cls: "more", text: `+${whole - 6}` });
		if (fr > 0) { const s = sv(pic, "svg", { viewBox: "0 0 32 32", width: 26, height: 26, "aria-hidden": "true" }); const ang = fr * 360, r = 12, x = 16 + r * Math.sin((ang * Math.PI) / 180), y = 16 - r * Math.cos((ang * Math.PI) / 180); sv(s, "circle", { cx: 16, cy: 16, r, fill: "none", stroke: c, "stroke-width": 1.5, "stroke-dasharray": "2 2", opacity: .5 }); sv(s, "path", { d: fr >= 0.999 ? "" : `M16 16 L16 4 A${r} ${r} 0 ${ang > 180 ? 1 : 0} 1 ${x} ${y} Z`, fill: c }); }
		host.createSpan({ cls: "mp-rxv-t", text: `${+n.toFixed(2)} ${o.form === "kap" ? "kapsul" : "tablet"} per pakai` });
		if (fr > 0) host.createSpan({ cls: "mp-rxv-w", text: "Pecahan tablet: pastikan tablet ini boleh dibagi (data pembagian belum tersedia di database)." });
	} else if (o.ml !== null && o.ml > 0) {
		const ml = o.ml, cap = ml <= 1 ? 1 : ml <= 3 ? 3 : ml <= 5 ? 5 : ml <= 10 ? 10 : 20; const s = sv(pic, "svg", { viewBox: "0 0 120 28", width: 140, height: 32, "aria-hidden": "true" });
		sv(s, "rect", { x: 14, y: 8, width: 90, height: 12, rx: 3, fill: "#fff", stroke: "#94a3b8", "stroke-width": 1.5 }); sv(s, "rect", { x: 14, y: 8, width: Math.max(2, (90 * ml) / cap), height: 12, rx: 3, fill: c, opacity: .75 });
		for (let i = 0; i <= 10; i++) sv(s, "line", { x1: 14 + i * 9, y1: 8, x2: 14 + i * 9, y2: i % 5 === 0 ? 4 : 6, stroke: "#94a3b8", "stroke-width": 1 });
		sv(s, "rect", { x: 104, y: 11, width: 12, height: 6, rx: 1, fill: "#cbd5e1" }); sv(s, "rect", { x: 2, y: 6, width: 12, height: 16, rx: 2, fill: "#cbd5e1" });
		host.createSpan({ cls: "mp-rxv-t", text: `${+ml.toFixed(2)} mL per pakai · spuit oral ${cap} mL` });
	} else { const w = pic.createSpan("mp-rxv-ic"); tile(w, formTileOf(o.form), 26); host.createSpan({ cls: "mp-rxv-t", text: o.sd?.lay ? `${o.l.per ?? o.sd.per ?? ""} ${o.sd.lay}`.trim() : "lihat signa" }); }
	const sl = host.createDiv("mp-rxv-s"); if (o.freq <= 0) sl.createSpan({ cls: "is-prn", text: "bila perlu" }); else if (o.slots.length) for (const s of ["Pagi", "Siang", "Sore", "Malam"]) sl.createSpan({ cls: o.slots.includes(s) ? "on" : "", text: s, attr: { "data-s": s } }); else sl.createSpan({ text: o.freq < 1 ? "tiap 48 jam" : `${o.freq}× sehari` });
	if (o.l.days) sl.createSpan({ cls: "d", text: `${o.l.days} hari` });
}

// ================================================================ 7.6 · garis waktu 24 jam (jam tiap slot bisa diatur pengguna)
const TDEF: Record<string, string> = { Pagi: "07:00", Siang: "13:00", Sore: "17:00", Malam: "21:00" };
const tget = (): Record<string, string> => { try { return { ...TDEF, ...(JSON.parse(window.localStorage.getItem("medpro-rx-times") || "{}") as Record<string, string>) }; } catch { return { ...TDEF }; } };
const hm = (t: string) => { const [h, m] = t.split(":").map(Number); return (h || 0) + (m || 0) / 60; };
function timeline24(host: HTMLElement, los: LO[]) {
	if (!los.length) return; const w = host.createDiv("mp-rxt"), hd = w.createDiv("mp-rxt-h"); hd.createEl("h4", { text: "Garis waktu 24 jam" });
	const ctl = hd.createDiv("mp-rxt-c"), body = w.createDiv(), warn = w.createDiv("mp-rxt-w");
	const draw = () => {
		body.empty(); warn.empty(); const T = tget(), order = SLOT.map((x) => hm(T[x]));
		if (order.some((v, i) => i && v <= order[i - 1])) warn.setText("Urutan jam tidak berurutan (Pagi < Siang < Sore < Malam). Periksa kembali jam yang Anda atur.");
		const W = Math.max(320, Math.min(760, Math.round(body.clientWidth || w.clientWidth || 640))), L = W < 480 ? 86 : 132, R = 12, rowH = 30, H = 30 + los.length * rowH, X = (h: number) => L + (h / 24) * (W - L - R); const NS = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Garis waktu minum obat 24 jam"); body.appendChild(svg);
		const add = (k: string, a: Record<string, string | number>, txt?: string) => { const e = document.createElementNS(NS, k); for (const [x, v] of Object.entries(a)) e.setAttribute(x, String(v)); if (txt) e.textContent = txt; svg.appendChild(e); return e; };
		add("rect", { x: X(6), y: 0, width: X(18) - X(6), height: H, fill: "#fef3c7", opacity: 0.45 }); add("rect", { x: X(18), y: 0, width: X(24) - X(18), height: H, fill: "#e0e7ff", opacity: 0.5 }); add("rect", { x: X(0), y: 0, width: X(6) - X(0), height: H, fill: "#e0e7ff", opacity: 0.5 });
		for (let h = 0; h <= 24; h += W < 480 ? 6 : 3) { add("line", { x1: X(h), y1: 18, x2: X(h), y2: H, stroke: "currentColor", opacity: 0.12 }); add("text", { x: X(h), y: 12, "text-anchor": "middle", "font-size": 10, fill: "currentColor", opacity: 0.6 }, `${String(h).padStart(2, "0")}.00`); }
		los.forEach((o, i) => { const y = 30 + i * rowH + rowH / 2, c = formColor(o.form); add("text", { x: 6, y: y + 4, "font-size": 11.5, "font-weight": 700, fill: "currentColor" }, o.l.name.length > (W < 480 ? 11 : 18) ? o.l.name.slice(0, W < 480 ? 10 : 17) + "…" : o.l.name); add("line", { x1: L, y1: y, x2: W - R, y2: y, stroke: c, opacity: 0.25, "stroke-width": 2 });
			for (const sl of o.slots) { const x = X(hm(T[sl] ?? TDEF[sl])); add("circle", { cx: x, cy: y, r: 8, fill: c }); const amt = o.units !== null && o.units > 0 ? `${+o.units.toFixed(2)}` : o.ml !== null && o.ml > 0 ? `${+o.ml.toFixed(1)} mL` : ""; if (amt) add("text", { x, y: y - 11, "text-anchor": "middle", "font-size": 9.5, "font-weight": 700, fill: c }, amt); } });
	};
	for (const sl of SLOT) { const l = ctl.createEl("label"); l.createSpan({ text: sl }); const i = l.createEl("input", { type: "time", attr: { "aria-label": `Jam ${sl}` } }); i.value = tget()[sl]; i.onchange = () => { const t = tget(); t[sl] = i.value || TDEF[sl]; try { window.localStorage.setItem("medpro-rx-times", JSON.stringify(t)); } catch { /* */ } draw(); }; }
	const cp = ctl.createEl("button", { cls: "mp-ds-btn is-ghost is-sm", text: "Salin jadwal", attr: { type: "button" } }); cp.onclick = () => { const T = tget(), lines = SLOT.map((sl) => { const xs = los.filter((o) => o.slots.includes(sl)).map((o) => `${o.l.name}${o.units ? ` ${+o.units.toFixed(2)} ${o.form === "kap" ? "kapsul" : o.form === "tab" ? "tablet" : ""}`.trimEnd() : o.ml ? ` ${+o.ml.toFixed(1)} mL` : ""}${o.mealTxt ? ` (${o.mealTxt})` : ""}`); return xs.length ? `${sl} (${T[sl]}): ${xs.join("; ")}` : ""; }).filter(Boolean); void navigator.clipboard?.writeText(lines.join("\n")); cp.setText("Tersalin"); window.setTimeout(() => cp.setText("Salin jadwal"), 1400); };
	w.createDiv({ cls: "mp-small mp-muted", text: "Jam di atas hanya contoh pembagian waktu dan bisa Anda ubah. Bila dokter menulis interval jam (mis. tiap 8 jam), ikuti interval itu." });
	window.requestAnimationFrame(draw);
}
