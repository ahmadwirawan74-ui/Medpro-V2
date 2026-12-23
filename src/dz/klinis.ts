/**
 * 7.7 · Modul Penyakit — Ruang klinis (checklist 4 status + asisten SOAP), kalkulator terkait, dan peta pengetahuan.
 * Semua isi berasal dari field penyakit di database MedPro (klinis, pf, dx, lab, ddx, farm, non, rujuk, edu, komp, drugs).
 * Tidak ada temuan, diagnosis, atau terapi yang diisi otomatis; SOAP hanya dikirim ke CPPT untuk ditinjau pengguna.
 */
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { openKalk } from "../kalk/ruang";
import type { Disease } from "../med-dis";
import { DISEASES } from "../med-dis";
import { cpptPrefill } from "../med-cppt";
import { drugById, openDrug } from "../medis";
import { redFlags } from "../dz-extra";
import { dsConfirm, dsDrawer } from "../ui/ds";
import { btn } from "../ui/kit8";
import { tile } from "../ui/ikon";
import { KALK } from "../kalk/def";
import { relatedCalcsFrom } from "./kalk-map";
export const relatedCalcs = (d: Disease) => relatedCalcsFrom(d, KALK);

export function calcChips(hub: HubView, host: HTMLElement, d: Disease) {
	const C = relatedCalcs(d); if (!C.length) return;
	const w = host.createDiv("mp-kt"); w.createDiv({ cls: "mp-dza-k", text: "Kalkulator terkait" });
	for (const c of C) { const b = w.createEl("button", { cls: "mp-kt-b", attr: { type: "button", title: c.s ?? c.t } }); tile(b, "kalkulator", 22); b.createSpan({ text: c.t }); b.onclick = () => (c.id === "@mlukabakar" ? hub.navigate("mlukabakar") : openKalk(hub, c.id)); }
}

// ------------------------------------------------------------------ ruang klinis: checklist 4 status
type St = 0 | 1 | 2 | 3; // 0 belum diperiksa · 1 positif · 2 negatif · 3 tidak dapat dinilai
const ST: [St, string, string][] = [[1, "Positif", "pos"], [2, "Negatif", "neg"], [0, "Belum diperiksa", "nd"], [3, "Tidak dapat dinilai", "na"]];
const ws = (hub: HubView) => store<{ c: Record<string, Record<string, St>> }>(hub, "dzWs", () => ({ c: {} }));
type Grp = { k: string; t: string; tile: string; col: string; items: string[]; check: boolean };
const groups = (d: Disease): Grp[] => [
	{ k: "rf", t: "Tanda bahaya", tile: "igd", col: "#dc2626", items: redFlags(d), check: true },
	{ k: "an", t: "Anamnesis & gejala terarah", tile: "pasien", col: "#ea580c", items: d.klinis, check: true },
	{ k: "pf", t: "Pemeriksaan fisik", tile: "pf", col: "#0d9488", items: d.pf, check: true },
	{ k: "pn", t: "Pemeriksaan penunjang", tile: "lab", col: "#db2777", items: [...d.dx, ...(d.lab ?? [])], check: true },
	{ k: "dd", t: "Diagnosis banding", tile: "stetoskop", col: "#7c3aed", items: d.ddx, check: false },
	{ k: "tx", t: "Rencana tata laksana (pertimbangan)", tile: "kapsul", col: "#059669", items: [...d.farm, ...d.non], check: false },
	{ k: "rj", t: "Kriteria rujukan", tile: "ambulans", col: "#be123c", items: d.rujuk ?? [], check: false },
	{ k: "ed", t: "Edukasi", tile: "catatan", col: "#0891b2", items: d.edu, check: false },
];
const key = (g: string, i: number) => `${g}:${i}`;
export function clinicalWs(hub: HubView, b: HTMLElement, d: Disease, goTab: (t: string) => void, openDz: (id: string) => void) {
	const S = ws(hub), cur = (S.c[d.id] ??= {}), G = groups(d).filter((g) => g.items.length);
	const top = b.createDiv("mp-wk-top"); top.createDiv({ cls: "mp-small mp-muted", text: "Checklist belajar/klinis untuk penyakit ini. Butir kosong = belum diperiksa (bukan normal). Isian tidak tersimpan ke rekam pasien; draf SOAP baru masuk CPPT setelah Anda tinjau." });
	const sum = top.createDiv("mp-wk-sum"), acts = top.createDiv("mp-dz-links");
	btn(acts, "Buat draf SOAP", "clipboard-plus", () => soap(hub, d, cur), "primary", { sm: true });
	btn(acts, "Obat", "pill", () => goTab("obat"), "", { sm: true }); if (d.rx.length) btn(acts, "Resep panduan", "resep", () => goTab("rx"), "", { sm: true }); btn(acts, "Draf resep", "file-pen-line", () => hub.navigate("medresep"), "", { sm: true });
	btn(acts, "Pemeriksaan fisik", "stethoscope", () => hub.navigate("medpf"), "", { sm: true }); btn(acts, "CPPT", "clipboard-list", () => hub.navigate("medcppt"), "", { sm: true }); btn(acts, "Gawat darurat", "siren", () => hub.navigate("mdarurat"), "", { sm: true });
	btn(acts, "Kosongkan", "rotate-ccw", async () => { if (await dsConfirm(hub.contentEl, { title: "Kosongkan checklist?", message: "Semua butir kembali ke \u201cBelum diperiksa\u201d.", confirm: "Kosongkan" })) { S.c[d.id] = {}; hub.plugin.requestSave(); hub.renderPage(); } }, "ghost", { sm: true });
	calcChips(hub, top, d);
	const upd = () => { const v = Object.values(cur); sum.empty(); for (const [s, l, c] of ST) { const n = s === 0 ? G.filter((g) => g.check).reduce((a, g) => a + g.items.length, 0) - v.length : v.filter((x) => x === s).length; sum.createSpan({ cls: "mp-wk-n is-" + c, text: `${n} ${l.toLowerCase()}` }); } };
	for (const g of G) {
		const sec = b.createDiv("mp-wk-g"); sec.style.setProperty("--c", g.col); const h = sec.createDiv("h"); tile(h.createSpan("i"), g.tile, 28); h.createSpan({ cls: "t", text: g.t }); h.createSpan({ cls: "c", text: String(g.items.length) });
		g.items.forEach((t, i) => {
			const r = sec.createDiv("mp-wk-r"); r.createDiv({ cls: "x", text: t });
			if (!g.check) { if (g.k === "dd") { const dz = DISEASES.find((x) => x.name.toLowerCase() === t.toLowerCase().split(/[(,]/)[0].trim()); if (dz) btn(r, "Buka", "arrow-right", () => openDz(dz.id), "ghost", { sm: true }); } return; }
			const sg = r.createDiv({ cls: "mp-wk-s", attr: { role: "radiogroup", "aria-label": t } }), k2 = key(g.k, i);
			for (const [s, l, c] of ST) { const x = sg.createEl("button", { cls: "is-" + c, text: l, attr: { type: "button", role: "radio" } }); const on = (cur[k2] ?? 0) === s; x.toggleClass("is-on", on); x.setAttr("aria-checked", String(on)); x.onclick = () => { if (s === 0) delete cur[k2]; else cur[k2] = s; sg.querySelectorAll("button").forEach((y) => { const o = y === x; y.toggleClass("is-on", o); y.setAttr("aria-checked", String(o)); }); r.toggleClass("is-pos", s === 1); hub.plugin.requestSave(); upd(); }; }
			r.toggleClass("is-pos", cur[k2] === 1);
		});
	}
	upd();
}
/** Asisten SOAP: dibangun dari checklist; temuan "belum diperiksa" tidak ditulis; diagnosis tidak ditetapkan otomatis. */
function soap(hub: HubView, d: Disease, cur: Record<string, St>) {
	const G = groups(d), pick = (g: string, s: St) => (G.find((x) => x.k === g)?.items ?? []).filter((_, i) => cur[key(g, i)] === s);
	const S = [...pick("an", 1).map((x) => `(+) ${x}`), ...pick("an", 2).map((x) => `(−) ${x}`), ...pick("rf", 1).map((x) => `(+) tanda bahaya: ${x}`)];
	const O = [...pick("pf", 1).map((x) => `(+) ${x}`), ...pick("pf", 2).map((x) => `(−) ${x}`), ...pick("pn", 1).map((x) => `(+) ${x}`), ...pick("pn", 2).map((x) => `(−) ${x}`)];
	const A = [`Pertimbangan: ${d.name}${d.icd ? ` (${d.icd.split(/[,;]/)[0].trim()})` : ""} — diagnosis kerja ditetapkan dokter`, ...(d.ddx.length ? [`Diagnosis banding: ${d.ddx.slice(0, 5).join("; ")}`] : [])];
	// Rencana tidak diisi terapi otomatis dari nama penyakit; hanya pemeriksaan yang Anda tandai "belum diperiksa". Pertimbangan tata laksana dari materi bisa disisipkan manual (tombol di bawah).
	const P = ["[Rencana — belum dilakukan]", ...pick("pn", 0).slice(0, 6).map((x) => `Periksa: ${x}`)];
	const TX = [...d.farm.slice(0, 4).map((x) => `Pertimbangan dari materi (sesuaikan pasien): ${x}`), ...d.non.slice(0, 3).map((x) => `Nonfarmakologi (dari materi): ${x}`), ...(d.edu.length ? [`Edukasi: ${d.edu.slice(0, 2).join("; ")}`] : [])];
	dsDrawer(hub.contentEl, "Draf SOAP", (b, close) => {
		b.createDiv({ cls: "mp-small mp-muted", text: "Hanya butir yang Anda tandai positif/negatif yang ditulis. Tinjau dan ubah sebelum dikirim; CPPT tetap meminta Anda menyimpan." });
		const f: Record<string, HTMLTextAreaElement> = {};
		for (const [k, l, v] of [["s", "S — Subjektif", S], ["o", "O — Objektif", O], ["a", "A — Asesmen", A], ["p", "P — Rencana", P]] as const) { const w = b.createDiv("mp-soap"); w.createDiv({ cls: "l", text: l }); const t = w.createEl("textarea", { attr: { rows: String(Math.min(8, Math.max(3, v.length + 1))) } }); t.value = v.join("\n"); f[k] = t; }
		if (TX.length) { const ins = btn(b.createDiv("mp-dz-links"), "Sisipkan pertimbangan tata laksana dari materi", "list-plus", () => { f.p.value = `${f.p.value.trimEnd()}\n${TX.join("\n")}`; f.p.rows = Math.min(12, f.p.value.split("\n").length + 1); ins.disabled = true; }, "soft", { sm: true }); }
		const a = b.createDiv("mp-dz-links");
		// Diagnosis CPPT sengaja tidak diisi: dokter memilih diagnosis kerja sendiri di CPPT.
		btn(a, "Kirim ke CPPT untuk ditinjau", "clipboard-plus", () => { close(); cpptPrefill(hub, { s: f.s.value, o: f.o.value, a: f.a.value, p: f.p.value }); }, "primary");
		btn(a, "Salin", "copy", () => { void navigator.clipboard?.writeText(`S:\n${f.s.value}\n\nO:\n${f.o.value}\n\nA:\n${f.a.value}\n\nP:\n${f.p.value}`); new Notice("Draf SOAP disalin"); });
	});
}

// ------------------------------------------------------------------ peta pengetahuan (hanya relasi eksplisit di database)
type Cat = { k: string; t: string; col: string; items: { t: string; on?: () => void }[] };
export function knowledgeGraph(hub: HubView, b: HTMLElement, d: Disease, openDz: (id: string) => void) {
	const findDz = (t: string) => DISEASES.find((x) => x.name.toLowerCase() === t.toLowerCase().split(/[(,]/)[0].trim());
	const CATS: Cat[] = [
		{ k: "g", t: "Gejala & tanda", col: "#ea580c", items: d.klinis.slice(0, 5).map((t) => ({ t })) },
		{ k: "p", t: "Pemeriksaan", col: "#db2777", items: d.dx.slice(0, 5).map((t) => ({ t })) },
		{ k: "b", t: "Diagnosis banding", col: "#7c3aed", items: d.ddx.slice(0, 5).map((t) => { const z = findDz(t); return { t, on: z ? () => openDz(z.id) : undefined }; }) },
		{ k: "o", t: "Obat", col: "#2563eb", items: d.drugs.slice(0, 5).map((id) => { const x = drugById(hub.plugin, id); return { t: x?.name ?? id, on: x ? () => openDrug(hub, x.id) : undefined }; }) },
		{ k: "k", t: "Komplikasi", col: "#dc2626", items: (d.komp ?? []).slice(0, 5).map((t) => ({ t })) },
		{ k: "r", t: "Faktor risiko & etiologi", col: "#65a30d", items: [...(d.etio ?? [])].slice(0, 5).map((t) => ({ t })) },
	].filter((c) => c.items.length);
	const st = store<{ off: string[] }>(hub, "dzGraph", () => ({ off: [] }));
	const w = b.createDiv("mp-kg"), bar = w.createDiv("mp-kg-bar"), box = w.createDiv("mp-kg-box"), info = w.createDiv({ cls: "mp-kg-info", attr: { "aria-live": "polite" } });
	bar.createSpan({ cls: "mp-small mp-muted", text: "Relasi diambil dari isi materi ini (tidak ditebak). Klik simpul untuk detail." });
	const chips = bar.createDiv("mp-kg-chips");
	const draw = () => {
		box.empty(); const on = CATS.filter((c) => !st.off.includes(c.k)), NS = "http://www.w3.org/2000/svg", W = 980, H = 680, cx = W / 2, cy = H / 2;
		const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `Peta pengetahuan ${d.name}`); box.appendChild(svg);
		const el = (t: string, a: Record<string, string | number>, p: Element = svg) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); p.appendChild(e); return e; };
		const nC = on.length || 1;
		type N = { x: number; y: number; w: number; h: number; fix: boolean; c: Cat; it?: Cat["items"][number]; lab: string; hx: number; hy: number };
		const NN: N[] = [];
		on.forEach((c, ci) => {
			const a0 = (ci / nC) * Math.PI * 2 - Math.PI / 2, span = (Math.PI * 2) / nC, hx = cx + Math.cos(a0) * 190, hy = cy + Math.sin(a0) * 140;
			NN.push({ x: hx, y: hy, w: 150, h: 34, fix: true, c, lab: c.t, hx: cx, hy: cy });
			c.items.forEach((it, i) => { const n = c.items.length, aa = a0 + ((i - (n - 1) / 2) / Math.max(n, 3)) * span * 0.95, lab = it.t.length > 24 ? it.t.slice(0, 23) + "…" : it.t, w = Math.min(200, lab.length * 6.4 + 18);
				NN.push({ x: cx + Math.cos(aa) * (W / 2 - 125) * (i % 2 ? 0.86 : 1), y: cy + Math.sin(aa) * (H / 2 - 30) * (i % 2 ? 0.86 : 1), w, h: 26, fix: false, c, it, lab, hx, hy }); });
		});
		// Pelonggaran sederhana: dorong simpul yang bertumpuk (termasuk terhadap simpul kategori & lingkaran pusat) sampai tidak tumpang tindih.
		const G = 8; for (let k = 0; k < 160; k++) { let moved = false;
			for (let i = 0; i < NN.length; i++) for (let j = i + 1; j < NN.length; j++) { const A = NN[i], B = NN[j]; if (A.fix && B.fix) continue; const ox = (A.w + B.w) / 2 + G - Math.abs(A.x - B.x), oy = (A.h + B.h) / 2 + G - Math.abs(A.y - B.y); if (ox <= 0 || oy <= 0) continue; moved = true;
				const vert = oy < ox * 1.6, dx = vert ? 0 : (A.x < B.x ? -1 : 1) * ox, dy = vert ? (A.y < B.y || (A.y === B.y && i < j) ? -1 : 1) * oy : 0, fa = A.fix ? 0 : B.fix ? 1 : 0.5, fb = B.fix ? 0 : A.fix ? 1 : 0.5;
				A.x += dx * fa; A.y += dy * fa; B.x -= dx * fb; B.y -= dy * fb; }
			for (const A of NN) { if (A.fix) continue; const ddx = A.x - cx, ddy = A.y - cy, dist = Math.hypot(ddx / (1 + A.w / 140), ddy); if (dist < 78) { const f = 78 / Math.max(dist, 1); A.x = cx + ddx * f; A.y = cy + ddy * f; moved = true; } A.x = Math.max(A.w / 2 + 4, Math.min(W - A.w / 2 - 4, A.x)); A.y = Math.max(A.h / 2 + 4, Math.min(H - A.h / 2 - 4, A.y)); }
			if (!moved) break; }
		for (const n of NN) if (n.fix) el("line", { x1: cx, y1: cy, x2: n.x, y2: n.y, stroke: n.c.col, "stroke-width": 3, opacity: 0.5 }); else el("path", { d: `M${n.hx} ${n.hy} Q${(n.hx + n.x) / 2} ${(n.hy + n.y) / 2 - 10} ${n.x} ${n.y}`, fill: "none", stroke: n.c.col, "stroke-width": 1.6, opacity: 0.4 });
		for (const n of NN) {
			const c = n.c, it = n.it;
			if (!it) { const hg = el("g", {}); el("rect", { x: n.x - 70, y: n.y - 15, width: 140, height: 30, rx: 15, fill: c.col }, hg); el("text", { x: n.x, y: n.y + 4.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, hg).textContent = c.t; continue; }
			const g = el("g", { class: "mp-kg-n" + (it.on ? " is-link" : ""), tabindex: 0, role: "button", "aria-label": `${c.t}: ${it.t}` });
			el("rect", { x: n.x - n.w / 2, y: n.y - 13, width: n.w, height: 26, rx: 13, fill: "var(--ds-surface)", stroke: c.col, "stroke-width": 1.6 }, g); el("text", { x: n.x, y: n.y + 4, "text-anchor": "middle", "font-size": 11, fill: "currentColor" }, g).textContent = n.lab;
			const pick = () => { info.empty(); const h = info.createDiv("h"); h.style.setProperty("--c", c.col); h.createSpan({ cls: "k", text: c.t }); info.createDiv({ cls: "t", text: it.t }); if (it.on) btn(info, c.k === "o" ? "Buka monografi obat" : "Buka materi penyakit", "arrow-right", it.on, "", { sm: true }); };
			g.addEventListener("click", pick); g.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") pick(); });
		}
		const cg = el("g", {}); el("circle", { cx, cy, r: 62, fill: "var(--ds-primary)" }, cg); const words = d.name.split(" "), L: string[] = []; for (const x of words) { if (L.length && (L[L.length - 1] + " " + x).length <= 14) L[L.length - 1] += " " + x; else L.push(x); }
		L.slice(0, 4).forEach((t, i, A) => { el("text", { x: cx, y: cy + (i - (A.length - 1) / 2) * 15 + 4, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, cg).textContent = t; });
	};
	for (const c of CATS) { const x = chips.createEl("button", { cls: "mp-kg-chip", text: `${c.t} (${c.items.length})`, attr: { type: "button", "aria-pressed": String(!st.off.includes(c.k)) } }); x.style.setProperty("--c", c.col); x.toggleClass("is-off", st.off.includes(c.k)); x.onclick = () => { st.off = st.off.includes(c.k) ? st.off.filter((y) => y !== c.k) : [...st.off, c.k]; x.toggleClass("is-off", st.off.includes(c.k)); x.setAttr("aria-pressed", String(!st.off.includes(c.k))); hub.plugin.requestSave(); draw(); }; }
	btn(bar, "Ekspor ke Canvas", "layout-dashboard", () => void exportCanvas(hub, d, CATS.filter((c) => !st.off.includes(c.k))), "", { sm: true });
	draw();
}
/** Simpan peta sebagai berkas Obsidian Canvas (.canvas, format JSON terbuka) di vault. */
async function exportCanvas(hub: HubView, d: Disease, cats: Cat[]) {
	const nodes: { id: string; type: "text"; text: string; x: number; y: number; width: number; height: number; color?: string }[] = [], edges: { id: string; fromNode: string; toNode: string }[] = [];
	nodes.push({ id: "dz", type: "text", text: `# ${d.name}${d.icd ? `\nICD-10: ${d.icd}` : ""}`, x: 0, y: 0, width: 280, height: 90, color: "5" });
	cats.forEach((c, ci) => { const a = (ci / cats.length) * Math.PI * 2, hx = Math.round(Math.cos(a) * 420), hy = Math.round(Math.sin(a) * 320), hid = "c" + c.k; nodes.push({ id: hid, type: "text", text: `## ${c.t}`, x: hx, y: hy, width: 220, height: 60, color: String((ci % 6) + 1) }); edges.push({ id: "e" + hid, fromNode: "dz", toNode: hid });
		c.items.forEach((it, i) => { const id = `${hid}-${i}`; nodes.push({ id, type: "text", text: it.t, x: hx + Math.round(Math.cos(a) * 360), y: hy + (i - c.items.length / 2) * 90, width: 300, height: 70 }); edges.push({ id: "e" + id, fromNode: hid, toNode: id }); }); });
	try { const v = hub.plugin.app.vault, dir = "MedPro/Peta penyakit"; if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* */ } } let p = `${dir}/${d.name.replace(/[\\/:*?"<>|#^[\]]/g, "")}.canvas`; for (let i = 2; v.getAbstractFileByPath(p); i++) p = `${dir}/${d.name.replace(/[\\/:*?"<>|#^[\]]/g, "")} (${i}).canvas`;
		const f = await v.create(p, JSON.stringify({ nodes, edges }, null, "\t")); new Notice(`Canvas disimpan: ${p}`); if (f) await hub.plugin.app.workspace.getLeaf(true).openFile(f); } catch (e) { new Notice("Gagal menyimpan Canvas: " + (e as Error).message); }
}
