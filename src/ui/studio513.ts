/**
 * MedPro 7.4 — komponen gaya 5.13 yang disempurnakan untuk halaman Penyakit, Obat, dan Resep:
 * kartu sekilas berwarna (dapat dibuka/ditutup, menuju bagian terkait), ubin aksi, label kicker, dan cincin progres.
 * Isi selalu dari database MedPro; kartu tanpa data menampilkan "Data belum tersedia", bukan isi karangan.
 */
import { colorOf, tileFor } from "./vivify";
import { tile } from "./tiles";

export interface Glance { tile: string; label: string; color: string; items: string[]; go?: () => void; tone?: "red" | "amber" | ""; empty?: string }
/** Kartu sekilas: 2 butir pertama tampil, "Tampilkan semua" membuka sisanya; panah menuju bagian lengkap. */
export function glanceB(host: HTMLElement, cards: Glance[]): HTMLElement {
	const g = host.createDiv({ cls: "mp5-glance", attr: { role: "list" } });
	for (const c of cards) {
		const k = g.createDiv({ cls: "mp5-gl" + (c.tone ? " is-" + c.tone : ""), attr: { role: "listitem" } }); k.style.setProperty("--c", c.color);
		const h = k.createDiv("mp5-gl-h"); tile(h, c.tile, 26); h.createSpan({ cls: "mp5-gl-l", text: c.label });
		if (c.go) { const a = h.createEl("button", { cls: "mp5-gl-go", attr: { type: "button", "aria-label": `Buka bagian ${c.label}`, title: `Buka bagian ${c.label}` } }); a.setText("→"); a.onclick = c.go; }
		if (!c.items.length) { k.createDiv({ cls: "mp5-gl-none", text: c.empty ?? "Data belum tersedia di database" }); continue; }
		const ul = k.createEl("ul"); c.items.forEach((x, i) => ul.createEl("li", { text: x, cls: i >= 2 ? "is-more" : "" }));
		if (c.items.length > 2) { const t = k.createEl("button", { cls: "mp5-gl-t", text: `Tampilkan semua (${c.items.length})`, attr: { type: "button", "aria-expanded": "false" } }); t.onclick = () => { const on = !k.hasClass("is-open"); k.toggleClass("is-open", on); t.setAttr("aria-expanded", String(on)); t.setText(on ? "Ringkas" : `Tampilkan semua (${c.items.length})`); }; }
	}
	return g;
}

export interface Act { tile: string; label: string; sub: string; color: string; on: () => void }
/** Deret ubin aksi berwarna (Kartu jaga, Bandingkan, Tulis resep, Latihan, ...). */
export function actTiles(host: HTMLElement, acts: Act[]): HTMLElement {
	const r = host.createDiv("mp5-acts");
	for (const a of acts) { const b = r.createEl("button", { cls: "mp5-act", attr: { type: "button" } }); b.style.setProperty("--c", a.color); tile(b, a.tile, 34); const t = b.createDiv("mp5-act-t"); t.createDiv({ cls: "n", text: a.label }); t.createDiv({ cls: "s", text: a.sub }); b.onclick = a.on; }
	return r;
}

/** Label kecil berhuruf kapital berwarna di atas judul (mis. "SISTEM KARDIOVASKULAR · ICD-10 I10"). */
export function kicker(host: HTMLElement, text: string, color: string, before?: Element | null): HTMLElement {
	const k = createDiv({ cls: "mp5-kicker", text }); k.style.setProperty("--c", color); if (before) host.insertBefore(k, before); else host.appendChild(k); return k;
}

/** Cincin progres kecil (persen) dengan teks di tengah. */
export function ringPct(host: HTMLElement, pct: number, color: string, label: string): HTMLElement {
	const w = host.createDiv({ cls: "mp5-ring", attr: { role: "img", "aria-label": label, title: label } }); w.style.setProperty("--c", color); w.style.setProperty("--p", String(Math.max(0, Math.min(100, pct))));
	w.createSpan({ text: `${Math.round(pct)}%` }); return w;
}

// ---------------------------------------------------------------- tab & bab berwarna (tampilan 7.4)
/** label tab → [ikon ubin, warna]; dipakai untuk mode baca penyakit, sub-tab, dan tab monografi obat. */
export const TAB_LOOK: Record<string, [string, string]> = {
	"Ringkas": ["catatan", "#d97706"], "Klinis": ["stetoskop", "#0d9488"], "Lengkap": ["buku", "#4f46e5"], "Ujian": ["kuis", "#7c3aed"], "Fokus": ["mata", "#e11d48"],
	"Materi": ["buku", "#4f46e5"], "Materi lengkap": ["buku", "#4f46e5"], "Ruang klinis": ["stetoskop", "#ea580c"], "Peta pengetahuan": ["geo", "#0891b2"], "Ringkasan": ["catatan", "#d97706"], "Patofisiologi": ["dna", "#c026d3"], "Peta patofisiologi": ["dna", "#c026d3"], "Gambar": ["radiologi", "#475569"], "Sumber": ["catatan", "#64748b"],
	"Alur klinis": ["igd", "#e11d48"], "Diagnosis & PF": ["lab", "#db2777"], "Tata laksana": ["kapsul", "#059669"], "Resep": ["resep", "#0d9488"], "Obat": ["tablet", "#2563eb"], "Populasi khusus": ["bayi", "#d97706"], "Edukasi & bagikan": ["pasien", "#0891b2"],
	"Poin & kasus": ["favorit", "#d97706"], "Kuis & kartu": ["flashcard", "#7c3aed"], "RemNote": ["catatan", "#64748b"],
	"Ikhtisar": ["catatan", "#2563eb"], "Dosis": ["tablet", "#ea580c"], "Keamanan": ["antidot", "#e11d48"], "Interaksi": ["interaksi", "#d97706"], "Farmakologi": ["dna", "#7c3aed"], "Klinis & resep": ["stetoskop", "#0d9488"], "Edukasi pasien": ["pasien", "#0891b2"],
	"Pemeriksaan": ["antidot", "#e11d48"], "Referensi": ["buku", "#4f46e5"], "Praktik": ["stetoskop", "#0d9488"], "OSCE": ["osce", "#7c3aed"], "Normal & abnormal": ["lab", "#db2777"], "SKDI & terkait": ["kuis", "#7c3aed"], "Langkah": ["pf", "#ea580c"], "Per tahap": ["statistik", "#2563eb"], "Dokumentasi": ["catatan", "#0891b2"], "Ingat & ungkap": ["flashcard", "#7c3aed"], "Satu per satu": ["kuis", "#d97706"], "Urutkan": ["statistik", "#059669"], "Penguji berpasangan": ["pasien", "#e11d48"], "Pratinjau": ["resep", "#0d9488"], "Jadwal": ["kalender", "#ea580c"], "Fornas & biaya": ["statistik", "#059669"],
};
/** bab materi penyakit → [ikon ubin, warna] */
const CH_LOOK: Record<string, [string, string]> = {
	inti: ["buku", "#4f46e5"], epi: ["geo", "#0891b2"], pato: ["dna", "#c026d3"], klinis: ["stetoskop", "#ea580c"], pf: ["pasien", "#0d9488"], dx: ["lab", "#db2777"], klas: ["statistik", "#2563eb"], ddx: ["interaksi", "#d97706"],
	tx: ["kapsul", "#059669"], edu: ["pasien", "#0891b2"], komp: ["antidot", "#e11d48"], rujuk: ["ambulans", "#dc2626"], pearl: ["favorit", "#d97706"], kasus: ["osce", "#7c3aed"],
};
export const labelOf = (b: HTMLElement) => (Array.from(b.childNodes).map((n) => (n.nodeType === 3 ? n.textContent : (n as HTMLElement).matches?.(".mpu-n, .mpu-tab-n, .mpu-badge, [class*=count]") ? "" : n.textContent)).join("") ?? "").trim();
/** Beri ikon ubin & warna sendiri pada tab mode/bagian dan kepala bab (penyakit & obat). Aman dipanggil berulang. */
export function colorize(root: HTMLElement) {
	root.querySelectorAll<HTMLElement>(".mpz-modes button, .mpz-bar .mpu-tab, .mpz-bar [role=tab], .mprx-rt button").forEach((b) => {
		if (b.hasClass("mp5-tab")) return; const L = TAB_LOOK[labelOf(b)]; if (!L) return;
		b.addClass("mp5-tab"); b.style.setProperty("--c", L[1]); b.querySelectorAll("svg").forEach((x) => { const w = x.parentElement && x.parentElement !== b && !x.parentElement.textContent?.trim() ? x.parentElement : x; w.remove(); }); const w = createSpan("mp5-tab-ic"); tile(w, L[0], 20); b.prepend(w);
	});
	root.querySelectorAll<HTMLElement>(".mpz-ch[data-ch]").forEach((s) => colorChapter(s));
}
export function colorChapter(s: HTMLElement) {
	if (s.hasClass("mp5-ch")) return; let L = CH_LOOK[s.dataset.ch ?? ""];
	if (!L) { const t = (s.querySelector(".mpz-ch-h")?.textContent ?? s.dataset.ch ?? "").trim(); if (!t) return; const nm = tileFor(t) ?? "catatan"; L = [nm, colorOf(nm, t)]; } // 7.5: bab di luar materi penyakit (mis. Pemeriksaan fisik)
	s.addClass("mp5-ch"); s.style.setProperty("--c", L[1]);
	const n = s.querySelector<HTMLElement>(".mpz-ch-h > .n"); if (n) { const w = createSpan("mp5-ch-ic"); tile(w, L[0], 30); n.after(w); }
}
