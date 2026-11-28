/**
 * MedPro 2.5 — tampilan mindmap patofisiologi (SVG digambar sendiri) + alur mekanisme + ekspor Canvas/Markdown.
 */
import { normalizePath, Notice, TFile } from "obsidian";
import type { HubView } from "./hub-view";
import type { Disease } from "./med-dis";
import { PatoMap, patoCanvas, patoMap, patoMarkdown } from "./dz-pato";

const C = { a: "#ea580c", m: "#2563eb", g: "#7c3aed", k: "#dc2626", t: "#16a34a" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function wrap(s: string, n: number): string[] {
	const out: string[] = []; let cur = "";
	for (const w of s.split(/\s+/)) { if ((cur + " " + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
	if (cur) out.push(cur);
	return out;
}

interface Leaf { t: string; sub?: string; n?: number }
interface Branch { key: keyof typeof C; title: string; leaves: Leaf[]; side: "L" | "R" }

export function mindmapSvg(d: Disease, p: PatoMap): string {
	const B: Branch[] = [
		{ key: "m", title: "Mekanisme", side: "R", leaves: p.m.map((t, i) => ({ t, n: i + 1 })) },
		{ key: "g", title: "Manifestasi klinis", side: "R", leaves: p.g.map(([t, sub]) => ({ t, sub })) },
		{ key: "t", title: "Sasaran terapi", side: "R", leaves: p.t.map(([t, sub]) => ({ t, sub: sub ? "→ " + sub : "" })) },
		{ key: "a", title: "Pemicu & faktor risiko", side: "L", leaves: p.a.map((t) => ({ t })) },
		{ key: "k", title: "Komplikasi", side: "L", leaves: p.k.map((t) => ({ t })) },
	].filter((b) => b.leaves.length) as Branch[];
	const LW = 290, WR = 40, LH = 15, PAD = 9, GAP = 8, BGAP = 26;
	const leafH = (l: Leaf) => (wrap((l.n ? `${l.n}. ` : "") + l.t, WR).length + (l.sub ? wrap(l.sub, WR + 4).length : 0)) * LH + PAD * 2;
	const sideH = (s: "L" | "R") => { const bs = B.filter((b) => b.side === s); return bs.reduce((a, b) => a + b.leaves.reduce((x, l) => x + leafH(l) + GAP, 0) - GAP, 0) + Math.max(0, bs.length - 1) * BGAP; };
	const H = Math.max(sideH("L"), sideH("R"), 160) + 60;
	const xL = 10, xLB = xL + LW + 34, xC = xLB + 150 + 40, CW = 200, xRB = xC + CW + 40, xR = xRB + 150 + 34, W = xR + LW + 10;
	const cy = H / 2;
	let g = "";
	const cx1 = xC, cx2 = xC + CW;
	const nameL = wrap(d.name, 24); const ch = nameL.length * 19 + 26;
	const curve = (x1: number, y1: number, x2: number, y2: number, col: string, w = 2) => { const mx = (x1 + x2) / 2; return `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity=".7"/>`; };
	for (const side of ["L", "R"] as const) {
		const bs = B.filter((b) => b.side === side);
		let y = cy - sideH(side) / 2;
		for (const b of bs) {
			const col = C[b.key];
			const bh = b.leaves.reduce((x, l) => x + leafH(l) + GAP, 0) - GAP;
			const by = y + bh / 2;
			const bx = side === "R" ? xRB : xLB;
			// cabang pusat → label cabang
			g += curve(side === "R" ? cx2 : cx1, cy, side === "R" ? bx : bx + 150, by, col, 3);
			g += `<rect x="${bx}" y="${by - 17}" width="150" height="34" rx="17" fill="${col}"/><text x="${bx + 75}" y="${by + 4.5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff">${esc(b.title)}</text>`;
			for (const l of b.leaves) {
				const lh = leafH(l); const lx = side === "R" ? xR : xL; const ly = y;
				g += curve(side === "R" ? bx + 150 : bx, by, side === "R" ? lx : lx + LW, ly + lh / 2, col, 1.4);
				g += `<rect x="${lx}" y="${ly}" width="${LW}" height="${lh}" rx="10" fill="${col}" fill-opacity=".09" stroke="${col}" stroke-opacity=".55"/>`;
				let ty = ly + PAD + 11;
				for (const [i, ln] of wrap((l.n ? `${l.n}. ` : "") + l.t, WR).entries()) { g += `<text x="${lx + 10}" y="${ty}" font-size="12" ${b.key === "g" || b.key === "t" ? 'font-weight="700"' : i === 0 && l.n ? 'font-weight="600"' : ""} fill="currentColor">${esc(ln)}</text>`; ty += LH; }
				if (l.sub) for (const ln of wrap(l.sub, WR + 4)) { g += `<text x="${lx + 10}" y="${ty}" font-size="11" fill="${col}">${esc(ln)}</text>`; ty += LH; }
				y += lh + GAP;
			}
			y += BGAP - GAP;
		}
	}
	g += `<rect x="${xC}" y="${cy - ch / 2}" width="${CW}" height="${ch}" rx="16" fill="var(--interactive-accent, #2563eb)"/>`;
	nameL.forEach((ln, i) => (g += `<text x="${xC + CW / 2}" y="${cy - ch / 2 + 26 + i * 19}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${esc(ln)}</text>`));
	return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="mp-pm-svg" role="img" aria-label="Mindmap patofisiologi ${esc(d.name)}" xmlns="http://www.w3.org/2000/svg" font-family="var(--font-interface, sans-serif)">${g}</svg>`;
}

function flow(parent: HTMLElement, p: PatoMap) {
	const box = (cls: string, title: string, color: string) => { const s = parent.createDiv("mp-pm-sec " + cls); s.style.setProperty("--pm", color); s.createDiv({ cls: "mp-pm-h", text: title }); return s; };
	const a = box("is-a", "Pemicu & faktor risiko", C.a); const w = a.createDiv("mp-pm-chips"); for (const x of p.a) w.createSpan({ cls: "mp-pm-chip", text: x });
	parent.createDiv({ cls: "mp-pm-arrow", text: "↓" });
	const m = box("is-m", "Mekanisme (berurutan)", C.m);
	p.m.forEach((x, i) => { if (i) m.createDiv({ cls: "mp-pm-arrow is-in", text: "↓" }); const r = m.createDiv("mp-pm-step"); r.createSpan({ cls: "mp-pm-n", text: String(i + 1) }); r.createSpan({ text: x }); });
	parent.createDiv({ cls: "mp-pm-arrow", text: "↓" });
	const g = box("is-g", p.g.some(([, x]) => x) ? "Manifestasi klinis — mengapa muncul" : "Manifestasi klinis", C.g); const gg = g.createDiv("mp-pm-grid");
	for (const [s, why] of p.g) { const c = gg.createDiv("mp-pm-card"); c.createDiv({ cls: "mp-pm-ct", text: s }); if (why) c.createDiv({ cls: "mp-pm-cw", text: why }); }
	if (p.k.length) { const k = box("is-k", "Komplikasi", C.k); const kw = k.createDiv("mp-pm-chips"); for (const x of p.k) kw.createSpan({ cls: "mp-pm-chip", text: x }); }
	const t = box("is-t", "Sasaran terapi", C.t); const tg = t.createDiv("mp-pm-grid");
	for (const [s, how] of p.t) { const c = tg.createDiv("mp-pm-card"); c.createDiv({ cls: "mp-pm-ct", text: s }); if (how) c.createDiv({ cls: "mp-pm-cw", text: "→ " + how }); }
}

let VIEW: "peta" | "alur" = "alur";
let ZOOM = 0;
export function renderPatoMap(hub: HubView, parent: HTMLElement, d: Disease) {
	const p = patoMap(d);
	const wrapEl = parent.createDiv("mp-pm");
	const bar = wrapEl.createDiv("mp-pm-bar");
	const seg = bar.createDiv("mp-pm-seg");
	const body = wrapEl.createDiv();
	const draw = () => {
		body.empty();
		seg.querySelectorAll("button").forEach((b) => b.toggleClass("is-on", b.dataset.v === VIEW));
		if (VIEW === "alur") { flow(body, p); }
		else {
			const z = body.createDiv("mp-pm-zoom");
			const sc = body.createDiv("mp-pm-scroll");
			sc.innerHTML = mindmapSvg(d, p);
			const svg = sc.querySelector("svg") as SVGSVGElement; const W0 = +svg.getAttribute("width")!, H0 = +svg.getAttribute("height")!;
			const fit = () => Math.min(1, (sc.clientWidth || 360) / W0);
			const apply = () => { const s = ZOOM || fit(); svg.setAttribute("width", String(Math.round(W0 * s))); svg.setAttribute("height", String(Math.round(H0 * s))); };
			for (const [lab, f] of [["−", () => (ZOOM = Math.max(0.25, (ZOOM || fit()) / 1.25))], ["Pas", () => (ZOOM = 0)], ["+", () => (ZOOM = Math.min(2.5, (ZOOM || fit()) * 1.25))]] as [string, () => void][]) { const b = z.createEl("button", { text: lab }); b.onclick = () => { f(); apply(); }; }
			requestAnimationFrame(apply); apply();
		}
		if (!p.rinci) body.createDiv({ cls: "mp-small mp-muted", text: "Peta ini disusun otomatis dari materi penyakit; versi rinci (mekanisme tiap gejala) sedang dilengkapi." });
	};
	for (const [v, lab] of [["alur", "🔽 Alur mekanisme"], ["peta", "🧠 Peta pikiran"]] as const) { const b = seg.createEl("button", { text: lab, attr: { "data-v": v } }); b.onclick = () => { VIEW = v; draw(); }; }
	const act = bar.createDiv("mp-pm-act");
	const mk = (t: string, on: () => void) => { const b = act.createEl("button", { cls: "mp-pm-btn", text: t }); b.onclick = on; };
	mk("🗺️ Canvas", () => void saveCanvas(hub, d, p));
	mk("📋 Salin", () => { void navigator.clipboard.writeText(patoMarkdown(d, p)); new Notice("Garis besar patofisiologi disalin"); });
	mk("📝 Catatan", () => void saveNote(hub, d, p));
	draw();
}

async function ensureDir(hub: HubView, dir: string) { const v = hub.plugin.app.vault; if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* sudah ada */ } } }
const safe = (s: string) => s.replace(/[\\/:*?"<>|#^[\]]/g, "-").slice(0, 80);
async function saveCanvas(hub: HubView, d: Disease, p: PatoMap) {
	const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Mindmap"); await ensureDir(hub, "MedPro"); await ensureDir(hub, dir);
	const path = normalizePath(`${dir}/${safe(d.name)}.canvas`); const data = patoCanvas(d, p);
	const f = v.getAbstractFileByPath(path);
	if (f instanceof TFile) await v.modify(f, data); else await v.create(path, data);
	const nf = v.getAbstractFileByPath(path);
	if (nf instanceof TFile) { try { await hub.plugin.app.workspace.getLeaf("tab").openFile(nf); } catch { /* lingkungan uji */ } }
	new Notice("🗺️ Mindmap disimpan: " + path);
}
async function saveNote(hub: HubView, d: Disease, p: PatoMap) {
	const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Mindmap"); await ensureDir(hub, "MedPro"); await ensureDir(hub, dir);
	const path = normalizePath(`${dir}/Patofisiologi ${safe(d.name)}.md`); const md = patoMarkdown(d, p);
	const f = v.getAbstractFileByPath(path);
	if (f instanceof TFile) await v.modify(f, md); else await v.create(path, md);
	new Notice("📝 Catatan disimpan: " + path);
}
