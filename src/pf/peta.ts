/**
 * MedPro 8 — peta tubuh pemeriksaan fisik: siluet buatan sendiri, setiap wilayah membuka kelompok materinya.
 * Kanan-kiri gambar mengikuti pemeriksa yang berhadapan dengan pasien (kanan pasien = kiri gambar).
 */
import { tile } from "../ui/ikon";
const ART: Record<string, string> = { umum: "stetoskop", saraf: "saraf", psikiatri: "psikiatri", mata: "mata", tht: "telinga", respirasi: "respirasi", kardio: "kardio", abdomen: "gi", reproduksi: "reproduksi", muskulo: "muskulo", kulit: "kulit", anak: "bayi", forensik: "forensik" };
const icon = (h: HTMLElement, g: string, n: number) => tile(h, ART[g] ?? "stetoskop", n);

const NS = "http://www.w3.org/2000/svg";
/** Wilayah siluet depan, kotak 0 0 200 404 (dipakai juga oleh peta luka & saraf sebagai dasar). */
export const BODY: Record<string, string> = {
	kepala: "M100 6C117 6 126 19 125 36C124 53 113 63 100 63C87 63 76 53 75 36C74 19 83 6 100 6Z",
	leher: "M89 62C92 67 108 67 111 62L113 76C108 81 92 81 87 76Z",
	dada: "M85 79C92 83 108 83 115 79C129 83 143 86 148 97C149 109 143 123 142 138L58 138C57 123 51 109 52 97C57 86 71 83 85 79Z",
	perut: "M58 141L142 141C140 156 139 169 142 184L58 184C61 169 60 156 58 141Z",
	panggul: "M57 187L143 187C146 198 148 206 148 215C131 223 113 227 100 237C87 227 69 223 52 215C52 206 54 198 57 187Z",
	lenganKa: "M49 95C41 100 37 113 35 131C33 151 27 171 23 193C21 205 16 214 15 222C17 229 25 230 29 224C33 215 35 207 38 197C43 177 49 157 52 137C54 121 51 106 49 95Z",
	lenganKi: "M151 95C159 100 163 113 165 131C167 151 173 171 177 193C179 205 184 214 185 222C183 229 175 230 171 224C167 215 165 207 162 197C157 177 151 157 148 137C146 121 149 106 151 95Z",
	kakiKa: "M52 219C67 225 87 230 98 240C98 263 94 285 92 305C92 331 88 353 86 379C86 389 88 397 81 401C73 403 63 402 61 397C63 389 67 385 67 377C65 351 61 327 61 305C59 277 51 247 52 219Z",
	kakiKi: "M148 219C133 225 113 230 102 240C102 263 106 285 108 305C108 331 112 353 114 379C114 389 112 397 119 401C127 403 137 402 139 397C137 389 133 385 133 377C135 351 139 327 139 305C141 277 149 247 148 219Z",
};
type Lab = [g: string, x: number, y: number, side: "l" | "r", ly: number, parts: string[]];
const L: Lab[] = [
	["saraf", 88, 20, "l", 16, ["kepala"]], ["tht", 92, 70, "l", 62, ["leher", "kepala"]], ["respirasi", 74, 112, "l", 108, ["dada"]], ["abdomen", 84, 160, "l", 154, ["perut"]], ["reproduksi", 92, 212, "l", 206, ["panggul"]], ["muskulo", 78, 300, "l", 286, ["kakiKa", "kakiKi", "lenganKa", "lenganKi"]],
	["mata", 110, 33, "r", 16, ["kepala"]], ["psikiatri", 113, 18, "r", 62, ["kepala"]], ["kardio", 112, 106, "r", 108, ["dada"]], ["umum", 178, 208, "r", 206, ["lenganKi"]], ["kulit", 160, 130, "r", 154, ["lenganKi", "lenganKa"]], ["anak", 122, 300, "r", 286, ["kakiKi"]],
];
export interface PetaG { id: string; name: string; icon: string; n: number; done: number }
export function bodyMap(h: HTMLElement, groups: PetaG[], cur: string, on: (id: string) => void) {
	const W = 560, H = 404, w = h.createDiv("mp-pt"), svg = w.createSvg("svg", { attr: { viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" } }) as SVGSVGElement, off = (W - 200) / 2, el = (t: string, a: Record<string, string>, p: Element = svg) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); p.appendChild(e); return e; };
	const fig = el("g", { transform: `translate(${off} 0)`, class: "fig" }), P: Record<string, Element> = {}; for (const [k, d] of Object.entries(BODY)) { P[k] = el("path", { d, "data-p": k }, fig); (P[k] as SVGElement).addEventListener("click", () => { const g = L.find((x) => x[5][0] === k) ?? L.find((x) => x[5].includes(k)); if (g) on(g[0]); }); }
	const lit = (g: string) => { const ps = L.find((x) => x[0] === g)?.[5] ?? []; for (const [k, e] of Object.entries(P)) e.classList.toggle("is-on", ps.includes(k)); w.querySelectorAll<HTMLElement>("[data-g]").forEach((b) => b.toggleClass("is-hov", b.dataset.g === g)); };
	for (const [id, x, y, side, ly] of L) { const g = groups.find((q) => q.id === id); if (!g) continue; const X = off + x, ex = side === "l" ? 170 : W - 170; el("path", { d: `M${ex} ${ly + 17}H${side === "l" ? ex + 14 : ex - 14}L${X} ${y}`, class: "ln" }); el("circle", { cx: String(X), cy: String(y), r: "3", class: "dt" }); const b = w.createEl("button", { cls: `mp-pt-b is-${side}` + (cur === id ? " is-on" : ""), attr: { type: "button", "data-g": id, "aria-pressed": String(cur === id) } }); b.style.top = `${(ly / H) * 100}%`; icon(b, g.id, 24); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: g.name }); t.createSpan({ cls: "s", text: `${g.done}/${g.n} dikuasai` }); b.onclick = () => on(id); b.onmouseenter = b.onfocus = () => lit(id); b.onmouseleave = b.onblur = () => lit(cur); }
	lit(cur); const rest = groups.filter((g) => !L.some((x) => x[0] === g.id)); if (rest.length) { const r = w.createDiv("mp-pt-x"); for (const g of rest) { const b = r.createEl("button", { cls: "mp-pt-b" + (cur === g.id ? " is-on" : ""), attr: { type: "button" } }); icon(b, g.id, 24); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: g.name }); t.createSpan({ cls: "s", text: `${g.done}/${g.n} dikuasai` }); b.onclick = () => on(g.id); } }
}
