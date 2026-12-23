/**
 * Saran pencarian di bawah kolom cari pada kepala halaman (Penyakit, Obat, Resep): hasil teratas langsung bisa dipilih,
 * daftar lengkapnya tetap di bawah seperti semula. ↑/↓ memilih, Enter membuka, Esc menutup. Riwayat hanya kata kunci.
 */
import { saatLepas } from "./lepas";
export interface Saran { ic?: (h: HTMLElement) => void; n: string; s?: string; r?: (h: HTMLElement) => void; on: () => void }
export function sorotKata(h: HTMLElement, t: string, q: string) { const w = q.trim().toLowerCase(), i = w.length > 1 ? t.toLowerCase().indexOf(w) : -1; if (i < 0) { h.appendText(t); return; } h.appendText(t.slice(0, i)); h.createEl("mark", { text: t.slice(i, i + w.length) }); h.appendText(t.slice(i + w.length)); }

export function pasangSaran(root: HTMLElement, box: HTMLElement, inp: HTMLInputElement, o: { cari: (q: string) => { rows: Saran[]; total: number; note?: string }; hist?: { get: () => string[]; clear: () => void }; pakai?: (t: string) => void; semua?: () => void; kosong?: string }): { buka: () => void; tutup: () => void } {
	const sug = root.createDiv({ cls: "mp-sg", attr: { role: "listbox", "aria-label": "Saran pencarian" } }); let sel = -1;
	const tutup = () => { sug.empty(); sel = -1; inp.setAttr("aria-expanded", "false"); };
	const pos = () => { const a = box.getBoundingClientRect(), b = root.getBoundingClientRect(); sug.style.top = `${a.bottom - b.top + 6}px`; sug.style.left = `${a.left - b.left}px`; sug.style.width = `${a.width}px`; };
	const buka = () => {
		sug.empty(); sel = -1; pos(); const q = inp.value.trim();
		if (!q) { const H = o.hist?.get() ?? []; if (!H.length) return; const h = sug.createDiv("mp-sg-h"); h.createSpan({ text: "Terakhir dicari" }); const x = h.createEl("button", { text: "Hapus riwayat", attr: { type: "button" } }); x.onclick = () => { o.hist!.clear(); tutup(); }; const w = sug.createDiv("mp-sg-c"); for (const t of H) { const b = w.createEl("button", { text: t, attr: { type: "button" } }); b.onclick = () => { inp.value = t; o.pakai?.(t); buka(); inp.focus(); }; } inp.setAttr("aria-expanded", "true"); return; }
		const R = o.cari(q); inp.setAttr("aria-expanded", "true"); if (!R.rows.length) { sug.createDiv({ cls: "mp-sg-n", text: o.kosong ?? "Tidak ada yang cocok." }); return; }
		if (R.note) sug.createDiv({ cls: "mp-sg-n", text: R.note });
		for (const r of R.rows) { const b = sug.createEl("button", { cls: "mp-sg-i", attr: { type: "button", role: "option" } }); if (r.ic) r.ic(b.createSpan("mp-sg-ic")); const t = b.createSpan("mp-sg-t"); sorotKata(t.createSpan("n"), r.n, q); if (r.s) t.createSpan({ cls: "s", text: r.s }); r.r?.(b); b.onclick = () => { tutup(); r.on(); }; }
		if (R.total > R.rows.length && o.semua) { const b = sug.createEl("button", { cls: "mp-sg-all", text: `Lihat semua ${R.total} hasil`, attr: { type: "button" } }); b.onclick = () => { tutup(); inp.blur(); o.semua!(); }; }
	};
	inp.setAttrs({ role: "combobox", "aria-expanded": "false", "aria-autocomplete": "list", autocomplete: "off", spellcheck: "false" });
	sug.onpointerdown = (e) => e.preventDefault();
	inp.addEventListener("focus", buka); inp.addEventListener("blur", () => window.setTimeout(() => { if (document.activeElement !== inp) tutup(); }, 160));
	inp.addEventListener("keydown", (e) => {
		const B = Array.from(sug.querySelectorAll<HTMLElement>(".mp-sg-i, .mp-sg-all"));
		if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!B.length) return; e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + B.length) % B.length; B.forEach((b, i) => { b.toggleClass("is-on", i === sel); b.setAttr("aria-selected", String(i === sel)); }); }
		else if (e.key === "Enter") { const b = B[Math.max(0, sel)]; if (b && inp.value.trim()) { e.preventDefault(); b.click(); } }
		else if (e.key === "Escape" && sug.childElementCount) { e.preventDefault(); e.stopPropagation(); tutup(); }
	});
	return { buka, tutup };
}
/** Gambar daftar panjang bertahap saat digulir: tanpa tombol tambahan, DOM tetap ringan. */
export function bertahap(host: HTMLElement, total: number, draw: (i: number) => void, o: { step?: number; root: HTMLElement | null }): void {
	const step = o.step ?? 60; let n = 0; const end = createDiv("mp-dz-end");
	const add = () => { const z = Math.min(total, n + step); while (n < z) draw(n++); if (n < total) host.appendChild(end); else { end.remove(); io.disconnect(); } };
	const io = new IntersectionObserver((e) => { if (!end.isConnected) { io.disconnect(); return; } if (!e.some((x) => x.isIntersecting)) return; add(); if (end.isConnected) { io.unobserve(end); io.observe(end); } }, { root: o.root, rootMargin: "900px" });
	add(); if (end.isConnected) { io.observe(end); saatLepas(end, () => io.disconnect()); }
}
