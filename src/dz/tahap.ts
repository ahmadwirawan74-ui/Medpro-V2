/** Penjelajah tata laksana per tahap. Hanya menyusun ulang isi materi penyakit; tidak menambah terapi dan tidak membuat resep. */
import type { HubView } from "../hub-view";
import type { Disease } from "../med-dis";
import { PLUS, redFlags } from "../dz-extra";
import { deepOf } from "../dz51/index";
import { copy } from "../kit";
import { tautObat } from "../resep/taut";
import { btn, icon } from "../ui/kit8";

const OP = /operasi|bedah|\b\w*ektomi\b|\b\w*stomi\b|\b\w*plasti\b|insisi|drainase|intubasi|reposisi|rekonstruksi|debridemen|dekompresi|endoskop|transplant|ablasi|kateterisasi|punksi|skin graft|\bPCI\b|\bCABG\b|kuret|sirkumsisi|ventilasi mekanik|pemasangan/i, RH = /rehabilitasi|fisioterapi|terapi wicara|terapi okupasi|latihan (napas|rom|gerak|penguatan|menelan)/i;
export interface Tahap { k: string; t: string; ic: string; L: string[] }
export function tahapDz(d: Disease): Tahap[] {
	const p = PLUS[d.id], x = deepOf(d).x, nf = d.non.filter((s) => !OP.test(s) && !RH.test(s)), op = [...new Set([...d.farm, ...d.non].filter((s) => OP.test(s)))], rh = d.non.filter((s) => RH.test(s) && !OP.test(s));
	const T: Tahap[] = [{ k: "awal", t: "Awal", ic: "circle-play", L: p?.pre?.length ? p.pre : x.tl.slice(0, 5) }, { k: "darurat", t: "Tanda bahaya", ic: "siren", L: redFlags(d) }, { k: "farm", t: "Obat", ic: "pill", L: d.farm.filter((s) => !OP.test(s)) }, { k: "non", t: "Tanpa obat", ic: "heart-handshake", L: nf }, { k: "op", t: "Tindakan", ic: "scissors", L: op }, { k: "rehab", t: "Rehabilitasi", ic: "dumbbell", L: rh }, { k: "pantau", t: "Kontrol", ic: "calendar-check", L: p?.ktrl ?? [] }, { k: "cegah", t: "Pencegahan", ic: "shield", L: (p?.cegah ?? []).filter((s) => s !== "—") }, { k: "edu", t: "Edukasi", ic: "message-circle", L: d.edu }, { k: "rujuk", t: "Rujuk", ic: "ambulance", L: [...(d.rujuk ?? []), ...(p?.ke ? [`Tujuan: ${p.ke}`] : [])] }];
	return T.filter((t) => t.L.length);
}
let PILIH = "awal";
export function tahapTx(hub: HubView, h: HTMLElement, d: Disease) {
	const T = tahapDz(d); if (T.length < 3) return; if (!T.some((t) => t.k === PILIH)) PILIH = T[0].k;
	const w = h.createDiv("mp-thp"), n = w.createDiv({ cls: "nv", attr: { role: "tablist", "aria-label": "Tahap tata laksana" } }), p = w.createDiv({ cls: "pn", attr: { role: "tabpanel" } }); const B: Record<string, HTMLElement> = {};
	const buka = (k: string, geser = true) => {
		PILIH = k; const i = T.findIndex((t) => t.k === k), t = T[i]; for (const [q, b] of Object.entries(B)) { b.toggleClass("is-on", q === k); b.setAttribute("aria-selected", String(q === k)); b.tabIndex = q === k ? 0 : -1; } if (geser) n.scrollTo({ left: B[k].offsetLeft - n.clientWidth / 2 + B[k].offsetWidth / 2, behavior: "smooth" });
		p.empty(); p.dataset.k = k; const u = p.createEl("ul"); for (const s of t.L) u.createEl("li", { text: s }); if (k === "farm" || k === "awal") try { tautObat(hub, u); } catch (e) { console.error(e); }
		const f = p.createDiv("ft"), a = f.createDiv(); btn(a, "Salin", "copy", () => void copy(`${d.name} — ${t.t}\n${t.L.map((s) => `- ${s}`).join("\n")}`, "Disalin"), "ghost", { sm: true }); btn(a, "Flashcard", "layers", () => void import("../f9/dasar").then((m) => m.keFlashcard(hub, [{ q: `${d.name}: ${t.t.toLowerCase()}?`, a: t.L.join("; ") }], "Tata laksana")), "ghost", { sm: true });
		if (T[i + 1]) btn(f, T[i + 1].t, "arrow-right", () => buka(T[i + 1].k), "soft", { sm: true });
	};
	T.forEach((t, i) => { const b = B[t.k] = n.createEl("button", { attr: { type: "button", role: "tab" } }); icon(b, t.ic, 16); b.createSpan({ text: t.t }); b.createSpan({ cls: "n", text: String(t.L.length) }); b.onclick = () => buka(t.k); b.onkeydown = (e) => { const q = e.key === "ArrowRight" ? T[i + 1] : e.key === "ArrowLeft" ? T[i - 1] : null; if (q) { e.preventDefault(); buka(q.k); B[q.k].focus(); } }; });
	buka(PILIH, false); window.setTimeout(() => { n.scrollLeft = B[PILIH].offsetLeft - n.clientWidth / 2 + B[PILIH].offsetWidth / 2; }, 0);
}
