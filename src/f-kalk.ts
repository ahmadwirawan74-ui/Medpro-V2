/**
 * MedPro 2.6 — "Kalkulator klinis" terpadu: satu halaman, empat bagian.
 *   Cairan & infus · Alat hitung (ginjal, antropometri, elektrolit, syringe pump, QTc, HPL, GCS) ·
 *   Skor klinis · Obat drip & koreksi (insulin, heparin, kalium, magnesium, vasopresor) ·
 *   Semua kalkulator (katalog 7.x: favorit, terakhir dipakai, satuan ganda, skala, simpan ke CPPT).
 * Pencarian di atas langsung membawa ke kalkulator yang dicari.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { pageHead, store, tabs } from "./kit";
import { renderCairan26 } from "./f-cairan";
import { renderMedTools } from "./medis";
import { renderSkor } from "./f-g1";
import { renderInfus } from "./f-icu";
import { kalkSearch } from "./kalk/def";
import { openKalk, renderSemua } from "./kalk/ruang";

type Tab = "cairan" | "alat" | "skor" | "drip" | "semua";
interface KS { tab: Tab; q: string }
const ks = (hub: HubView) => store<KS>(hub, "kalk26", () => ({ tab: "cairan", q: "" }));
export function setKalkTab(hub: HubView, tab: Tab) { ks(hub).tab = tab; }

/** Indeks pencarian: kata kunci → bagian. */
const INDEX: [string, Tab, string][] = [
	["Cairan rumatan anak (Holliday-Segar 4-2-1)", "cairan", "rumatan maintenance holliday segar 421 anak infus kebutuhan cairan"],
	["Cairan rumatan dewasa (25–30 mL/kg)", "cairan", "rumatan dewasa infus kebutuhan cairan nice"],
	["Dehidrasi diare — rencana A/B/C WHO", "cairan", "dehidrasi diare gastroenteritis oralit rencana a b c rl"],
	["Syok / resusitasi cairan (bolus)", "cairan", "syok sepsis perdarahan bolus resusitasi kristaloid"],
	["DBD — protokol cairan WHO", "cairan", "dbd dengue dss syok tanda bahaya hematokrit"],
	["Luka bakar — Parkland/ATLS", "cairan", "luka bakar parkland baxter combustio"],
	["Tetesan infus (tpm makro/mikro)", "cairan", "tetes tetesan tpm makro mikro set infus ml jam kolf"],
	["Fungsi ginjal (CrCl, eGFR, Schwartz)", "alat", "ginjal crcl cockcroft egfr ckd-epi schwartz kreatinin"],
	["Antropometri (IMT, BSA, BB ideal)", "alat", "imt bmi bsa bb ideal berat badan tinggi luas permukaan"],
	["Syringe pump mcg/kg/menit", "alat", "syringe pump mcg kg menit dopamin dobutamin norepinefrin"],
	["Elektrolit & asam-basa (anion gap, koreksi Na)", "alat", "elektrolit natrium kalium anion gap koreksi asam basa osmolalitas"],
	["MAP & QTc", "alat", "map qtc bazett qt tekanan arteri rerata"],
	["Usia kehamilan & HPL", "alat", "hpl usia kehamilan naegele hpht"],
	["Glasgow Coma Scale", "alat", "gcs kesadaran glasgow"],
	["Skor klinis (GRACE, TIMI, CHA₂DS₂-VASc, qSOFA, NIHSS…)", "skor", "skor grace timi hasbled chads vasc sofa qsofa meld blatchford pesi nihss wells curb"],
	["Insulin drip KAD/HHS", "drip", "insulin drip kad dka hhs ketoasidosis"],
	["Nomogram heparin", "drip", "heparin aptt nomogram"],
	["Koreksi kalium & magnesium IV", "drip", "kalium kcl hipokalemia magnesium mgso4 koreksi"],
	["Titrasi vasopresor", "drip", "vasopresor norepinefrin titrasi"],
];

export function renderKalkulator(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	pageHead(el, { icon: "gauge", title: "Kalkulator klinis", sub: "Semua hitungan dalam satu halaman: cairan & infus, ginjal, antropometri, elektrolit, syringe pump, skor, dan obat drip.", color: "#6366f1" });
	// pencarian
	const sb = el.createDiv("mp-kk-search");
	setIcon(sb.createSpan("mp-kk-search-ic"), "search");
	const inp = sb.createEl("input", { type: "text", cls: "mp-kk-search-in", attr: { placeholder: "Cari kalkulator… (mis. tetesan, DBD, eGFR, GCS, insulin)" } });
	inp.value = s.q;
	const hits = el.createDiv("mp-kk-hits");
	const drawHits = () => {
		hits.empty();
		const q = s.q.trim().toLowerCase();
		if (!q) return;
		const ws = q.split(/\s+/);
		const rs = INDEX.filter(([t, , k]) => ws.every((w) => (t + " " + k).toLowerCase().includes(w))).slice(0, 6);
		const more = kalkSearch(q).slice(0, 8);
		if (!rs.length && !more.length) { hits.createDiv({ cls: "mp-k-muted", text: "Tidak ditemukan." }); return; }
		for (const [t, tab] of rs) {
			const b = hits.createEl("button", { cls: "mp-kk-hit" });
			b.createSpan({ text: t });
			b.createSpan({ cls: "mp-small mp-muted", text: TABS.find((x) => x.id === tab)!.label });
			b.onclick = () => { s.tab = tab; s.q = ""; hub.plugin.requestSave(); hub.renderPage(); window.setTimeout(() => focusTool(el, t), 80); };
		}
		for (const k of more) { const b = hits.createEl("button", { cls: "mp-kk-hit" }); b.createSpan({ text: k.t }); b.createSpan({ cls: "mp-small mp-muted", text: k.s }); b.onclick = () => { s.q = ""; openKalk(hub, k.id); }; }
	};
	inp.oninput = () => { s.q = inp.value; drawHits(); };
	drawHits();
	tabs(el, TABS, s.tab, (id) => { s.tab = id as Tab; hub.plugin.requestSave(); hub.renderPage(); });
	const body = el.createDiv("mp-kk-body mp-kk-" + s.tab);
	if (s.tab === "cairan") return renderCairan26(hub, body);
	if (s.tab === "alat") return renderMedTools(hub, body, true);
	if (s.tab === "semua") return renderSemua(hub, body);
	// halaman lama ditanam: buang kepala halamannya agar tidak dobel
	if (s.tab === "skor") renderSkor(hub, body); else renderInfus(hub, body);
	body.querySelector(":scope > .mp-k-head")?.remove();
}

const TABS: { id: Tab; label: string; icon: string }[] = [
	{ id: "cairan", label: "Cairan & infus", icon: "droplets" },
	{ id: "alat", label: "Alat hitung", icon: "calculator" },
	{ id: "skor", label: "Skor klinis", icon: "list-ordered" },
	{ id: "drip", label: "Obat drip & koreksi", icon: "syringe" },
	{ id: "semua", label: "Semua kalkulator", icon: "layout-grid" },
];

function focusTool(root: HTMLElement, title: string) {
	const key = title.toLowerCase().split(/[ (]/)[0];
	const t = [...root.querySelectorAll<HTMLElement>("[data-k]")].find((x) => (x.getAttribute("data-k") ?? "").includes(key));
	t?.scrollIntoView({ behavior: "smooth", block: "start" });
}
