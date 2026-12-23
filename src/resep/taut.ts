/** Nama obat di teks tata laksana menjadi tombol monografi kilat. Teks aslinya tidak berubah, jadi sorotan dan catatan lama tetap cocok. */
import type { HubView } from "../hub-view";
import type { Drug } from "../med-data";
import { allDrugs } from "../medis";
import { kilat } from "./kilat";

let RX: RegExp | null = null, M = new Map<string, Drug>(), N = 0; const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const UMUM = new Set(["insulin", "kalsium", "larutan", "cairan"]);
export function polaObat(L: Drug[]): { rx: RegExp; m: Map<string, Drug> } { if (!RX || N !== L.length) { M = new Map(); N = L.length; for (const d of L) for (const x of [d.name.replace(/\s*\(.*?\)/g, ""), ...(d.alias ?? [])]) { const k = x.toLowerCase().trim(); if (k.length >= 6 && !/^\d/.test(k) && !UMUM.has(k) && !M.has(k)) M.set(k, d); } RX = new RegExp(`(?<![\\p{L}\\d])(?<!(?:agonis|antagonis|reseptor|prekursor)\\s)(${[...M.keys()].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}\\d])`, "giu"); } return { rx: RX, m: M }; }
export function tautObat(hub: HubView, root: HTMLElement, maks = 60) {
	const { rx, m } = polaObat(allDrugs(hub.plugin)), W = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement?.closest("button, a, summary, input, textarea, svg, .mp-dzo") || (n.textContent ?? "").length < 6 ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) }), T: Text[] = []; while (W.nextNode()) T.push(W.currentNode as Text); let c = 0;
	for (const t of T) { if (c >= maks) return; const s = t.data; rx.lastIndex = 0; let i = 0, x: RegExpExecArray | null; const f = document.createDocumentFragment(); while ((x = rx.exec(s)) && c < maks) { const d = m.get(x[1].toLowerCase()); if (!d) continue; f.appendChild(document.createTextNode(s.slice(i, x.index))); const b = document.createElement("button"); b.type = "button"; b.className = "mp-rs-tob"; b.textContent = x[1]; b.setAttribute("aria-label", `${x[1]}, buka monografi kilat`); b.onclick = (e) => { e.stopPropagation(); kilat(hub, d); }; f.appendChild(b); i = x.index + x[1].length; c++; } if (i) { f.appendChild(document.createTextNode(s.slice(i))); t.replaceWith(f); } }
}
