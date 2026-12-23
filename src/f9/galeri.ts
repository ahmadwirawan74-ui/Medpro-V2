/** MedPro 9 — Studio & simulator: galeri 70 fitur di dalam aplikasi, dengan saringan, cara pakai, status isi medis, dan batasannya. */
import { modColor, modName } from "../shell/modul";
import { ikon } from "../ui/art2";
import { btn, chip, empty, gudang, icon, kepala, search, simpan, tag, type HubView } from "./dasar";
import { FITUR, KAT, STMED, type Fitur, type Kat } from "./katalog";

interface G { kat: Kat | "" | "baru"; q: string; buka: number }
export function bukaFitur(hub: HubView, f: Fitur) { if (f.tab) gudang<{ t: Record<string, string> }>(hub, "pref", "tab", () => ({ t: {} })).t[f.pg] = f.tab; hub.navigate(f.pg); }
/** Tab terakhir sebuah halaman; Studio dan pencarian memakai ini untuk langsung menuju bagian yang benar. */
export const tabOf = (hub: HubView, pg: string, def: string) => gudang<{ t: Record<string, string> }>(hub, "pref", "tab", () => ({ t: {} })).t[pg] ?? def;
export const setTab = (hub: HubView, pg: string, t: string) => { gudang<{ t: Record<string, string> }>(hub, "pref", "tab", () => ({ t: {} })).t[pg] = t; simpan(hub); };
/** Ambil lalu lupakan: dipakai halaman lama yang punya sistem tab sendiri. */
export const ambilTab = (hub: HubView, pg: string) => { const x = gudang<{ t: Record<string, string> }>(hub, "pref", "tab", () => ({ t: {} })).t, v = x[pg]; delete x[pg]; return v; };

export function renderStudio(hub: HubView, el: HTMLElement) {
	const s = gudang<G>(hub, "pref", "studio", () => ({ kat: "", q: "", buka: 0 })); kepala(hub, el, "mstudio", { sub: "70 fitur MedPro 9. Yang sudah ada di versi lama ditandai Ditingkatkan." });
	const bar = el.createDiv("mp-9-st-bar"); search(bar, "Cari fitur, mis. mikroskop, triase, partograf", s.q, (q) => { s.q = q; draw(); }); const ch = bar.createDiv("mp-9-chips is-gulir"), box = el.createDiv("mp-9-st"); const kats: [G["kat"], string][] = [["", "Semua"], ...(Object.entries(KAT) as [Kat, string][]), ["baru", "Halaman baru"]];
	const saring = () => { ch.empty(); for (const [k, t] of kats) chip(ch, t, s.kat === k, () => { s.kat = k; simpan(hub); saring(); draw(); }); };
	const draw = () => {
		box.empty(); const W = s.q.toLowerCase().split(/\s+/).filter(Boolean), L = FITUR.filter((f) => (!s.kat || (s.kat === "baru" ? f.baru : f.k.includes(s.kat))) && W.every((w) => `${f.n} ${f.t} ${f.d} ${modName(f.pg)}`.toLowerCase().includes(w)));
		if (!L.length) { empty(box, "search-x", "Tidak ada fitur yang cocok", "Coba kata lain atau hapus saringannya."); return; }
		for (const f of L) {
			const c = box.createDiv("mp-9-st-k" + (s.buka === f.n ? " is-buka" : "")); c.style.setProperty("--c", modColor(f.pg)); const h = c.createEl("button", { cls: "h", attr: { type: "button", "aria-expanded": String(s.buka === f.n) } }), i = h.createSpan("i"), g = ikon(f.i); if (g) i.appendChild(g); else icon(i, f.i, 24);
			const t = h.createSpan("t"); t.createSpan({ cls: "n", text: f.t }); t.createSpan({ cls: "d", text: f.d }); h.onclick = () => { s.buka = s.buka === f.n ? 0 : f.n; draw(); };
			const m = c.createDiv("m"); m.createSpan({ cls: "no", text: String(f.n).padStart(2, "0") }); for (const k of f.k.slice(0, 2)) tag(m, KAT[k]); if (!f.baru) tag(m, "Ditingkatkan", { tone: "teal" });
			if (s.buka === f.n) { const b = c.createDiv("b"); b.createEl("h4", { text: "Cara pakai" }); b.createEl("p", { text: f.cara }); if (f.batas) { b.createEl("h4", { text: "Batasan" }); b.createEl("p", { text: f.batas }); } const st = b.createDiv("st"); tag(st, STMED[f.med], { tone: f.med === "rujukan" ? "blue" : f.med === "alat" ? "slate" : "amber", icon: "info" }); }
			const a = c.createDiv("a"); btn(a, "Buka", "arrow-right", () => bukaFitur(hub, f), "soft", { sm: true, title: `Buka ${f.t} di ${modName(f.pg)}` }); a.createSpan({ cls: "di", text: `di ${modName(f.pg)}` });
		}
	};
	saring(); draw();
}
