/**
 * Jendela cari cepat MedPro (Ctrl/Cmd+K, bilah atas, dan navigasi bawah HP) dan pencarian di Beranda klasik.
 * Isinya disusun satu mesin di src/padu/cari.ts; berkas ini hanya menampilkannya.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { PAGES, PAGE_KEYS } from "./hub-view";
import { nrm } from "./med-ui";
import { cariSemua, perintah, type Kartu } from "./padu/cari";
import { bukaKerja } from "./padu/kerja";
import { pekerjaan, type Kerja } from "./padu/lanjut";
import { actsFor, type Act } from "./shell/actions";
import { modName } from "./shell/modul";
import { keyOf, keyText, type KeyId } from "./shell/prefs";
import { dsEmpty, dsHighlight } from "./ui/ds";
import { pasangIkon } from "./ui/ikon-aman";
import { pageSections } from "./v45";
let PGH: Map<Page, string> | null = null;
const pageHay = () => (PGH ??= new Map((Object.keys(PAGES) as Page[]).map((pg) => [pg, nrm(`${modName(pg)} ${PAGES[pg]!.label} ${PAGES[pg]!.desc} ${PAGE_KEYS[pg] ?? ""}`)])));

export interface Hit { t: string; s: string; ic: string; c: string; go: () => void; svg?: string; /** 7.x: kode (ICD/kompetensi) & pratinjau di jendela cari */ code?: string; pv?: (el: HTMLElement) => void }
export type Group = [string, Hit[]];

/** Cari halaman/alat berdasarkan label, deskripsi, dan kata kunci tambahan. */
export function searchPages(q: string): Page[] {
	const ws = nrm(q).split(" ").filter(Boolean); if (!ws.length) return [];
	const H = pageHay();
	const hits = (Object.keys(PAGES) as Page[]).filter((pg) => pg !== "med" && PAGES[pg] && ws.every((w) => H.get(pg)!.includes(w)));
	const lab = (pg: Page) => nrm(modName(pg));
	return hits.sort((a, b) => Number(!lab(a).startsWith(ws[0])) - Number(!lab(b).startsWith(ws[0])) || Number(!lab(a).includes(ws[0])) - Number(!lab(b).includes(ws[0])));
}

/** Hasil pencarian per kelompok. Sejak 10.1 semuanya berasal dari satu mesin (src/padu/cari.ts); pasien tetap kelompok tersendiri di akhir. */
export function searchAll(hub: HubView, Q: string): Group[] {
	const r = cariSemua(hub, Q), out: Group[] = []; if (r.utama.length) out.push([r.mirip ? "Mungkin maksud Anda" : "Paling cocok", r.utama]); out.push(...r.grup); if (r.pasien.length) out.push([KEL_PASIEN, r.pasien]); return out;
}

/** Ikon Lucide per kelompok hasil (5.2: menggantikan emoji). */
/** Kelompok rekam pasien selalu diberi judul sendiri, tidak pernah ikut "Paling cocok". */
export const KEL_PASIEN = "Rekam pasien di perangkat ini";
const GROUP_IC: Record<string, string> = { "Penyakit": "stethoscope", "Obat": "pill", "Pemeriksaan fisik": "scan-eye", "Anatomi": "bone", "Nilai lab": "flask-conical", "EKG": "activity", "Kode ICD-10": "tag", "Kalkulator": "calculator", "Mungkin maksud Anda": "spell-check", "Prosedur": "hand", "Algoritma gawat darurat": "siren", "Pasien CPPT": "clipboard-list", "Bagian & alat interaktif": "layout-grid", "Antidot & keracunan": "shield-alert" };
/** Tampilkan hasil; kembalikan daftar aksi berurutan (untuk Enter/panah). `q` = kata kunci untuk disorot. */
export function drawResults(host: HTMLElement, groups: Group[], done: () => void, q = "", onSel?: (h: Hit) => void): HTMLButtonElement[] {
	const btns: HTMLButtonElement[] = [];
	for (const [title, items] of groups) {
		host.createDiv({ cls: "mp-mh-res-h" + (title === KEL_PASIEN ? " is-pasien" : ""), text: title });
		for (const it of items) {
			const b = host.createEl("button", { cls: "mp-mh-hit", attr: { type: "button" } });
			b.style.setProperty("--c", it.c);
			const ic = b.createSpan({ cls: "mp-mh-hit-ic", text: it.ic, attr: { "aria-hidden": "true" } });
			const svg = it.svg ?? GROUP_IC[title];
			if (svg) pasangIkon(ic, svg);
			const t = b.createDiv("mp-grow");
			const tt = t.createDiv({ cls: "mp-strong" + (title === KEL_PASIEN ? " mp-id" : "") });
			if (q) dsHighlight(tt, it.t, q); else tt.setText(it.t);
			if (it.s) t.createDiv({ cls: "mp-small mp-muted mp-mh-hit-s", text: it.s });
			if (it.code) b.createSpan({ cls: "mp-mh-hit-code", text: it.code });
			setIcon(b.createSpan({ cls: "mp-mh-hit-go", attr: { "aria-hidden": "true" } }), "corner-down-left");
			b.onclick = () => { done(); it.go(); };
			if (onSel) { b.onmouseenter = () => onSel(it); b.onfocus = () => onSel(it); }
			(b as HTMLButtonElement & { hit?: Hit }).hit = it;
			btns.push(b);
		}
	}
	return btns;
}
export function keyNav(inp: HTMLInputElement, get: () => HTMLButtonElement[], onEsc: () => void) {
	let i = -1;
	const mark = (b: HTMLButtonElement[]) => { b.forEach((x, k) => x.toggleClass("is-sel", k === i)); b[i]?.scrollIntoView({ block: "nearest" }); };
	inp.addEventListener("input", () => { i = -1; });
	inp.onkeydown = (e) => {
		const b = get();
		if (e.key === "ArrowDown") { e.preventDefault(); i = Math.min(b.length - 1, i + 1); mark(b); }
		else if (e.key === "ArrowUp") { e.preventDefault(); i = Math.max(0, i - 1); mark(b); }
		else if (e.key === "Enter") { e.preventDefault(); (b[i] ?? b[0])?.click(); }
		else if (e.key === "Escape") { e.preventDefault(); onEsc(); }
	};
}

/** Jendela cari cepat (Ctrl/Cmd+K atau kolom cari di bilah atas). 5.2: saring kategori, pencarian terakhir, sorot kata kunci. */
export function openQuickSearch(hub: HubView, initial = "") {
	const root = hub.contentEl;
	root.querySelector(".mp-qs")?.remove();
	const last = root.ownerDocument.activeElement as HTMLElement | null;
	const ov = root.createDiv({ cls: "mp-qs", attr: { role: "dialog", "aria-modal": "true", "aria-label": "Cari di MedPro" } });
	const panel = ov.createDiv("mp-qs-panel");
	const box = panel.createDiv("mp-qs-box");
	setIcon(box.createSpan({ cls: "mp-qs-ic", attr: { "aria-hidden": "true" } }), "search");
	const inp = box.createEl("input", { type: "search", cls: "mp-qs-in", attr: { placeholder: hub.contentEl.hasClass("mp-narrow") ? "Cari atau ketik perintah" : "Cari penyakit, obat, keluhan, alat, atau ketik perintah", "aria-label": "Cari", "aria-controls": "mp-qs-res" } });
	const x = box.createEl("button", { cls: "mp-qs-x", attr: { type: "button", "aria-label": "Tutup pencarian" } }); if (hub.contentEl.hasClass("mp-narrow")) { x.addClass("is-hp"); pasangIkon(x, "x"); } else x.setText("Esc");
	const cats = panel.createDiv({ cls: "mp-qs-cats", attr: { role: "tablist", "aria-label": "Kategori hasil" } });
	const mid = panel.createDiv("mp-qs-mid");
	const res = mid.createDiv({ cls: "mp-qs-res", attr: { id: "mp-qs-res" } });
	const pv = mid.createDiv({ cls: "mp-qs-pv is-empty", attr: { "aria-hidden": "true" } });
	const foot = panel.createDiv("mp-qs-foot");
	for (const [k, l] of [["↑↓", "pilih"], ["Enter", "buka"], [`${keyText("Mod")[0]} Enter`, "tab baru"], ["Tab", "kategori"], [">", "perintah"], ["Esc", "tutup"]]) { const sp = foot.createSpan(); sp.createEl("kbd", { text: k }); sp.appendText(l); }
	let btns: HTMLButtonElement[] = [];
	let cat = "";
	const D = hub.plugin.data as { qsRecent?: string[] };
	const remember = () => { const q = inp.value.trim(); if (nrm(q).length < 2) return; const r = (D.qsRecent ??= []).filter((y) => y.toLowerCase() !== q.toLowerCase()); r.unshift(q); D.qsRecent = r.slice(0, 8); hub.plugin.requestSave(); };
	const close = (back = true) => { window.clearTimeout(T); ov.remove(); if (back && last?.isConnected) last.focus({ preventScroll: true }); };
	const pick = () => { remember(); close(false); };
	let T = 0, all: Group[] = [], shown: Hit | null = null;
	/** Pratinjau singkat penyakit & obat di sisi kanan (layar lebar). */
	const preview = (h: Hit | null) => { if (h === shown) return; shown = h; pv.empty(); pv.toggleClass("is-empty", !h?.pv); if (h?.pv) { pv.style.setProperty("--c", h.c); h.pv(pv); } };
	const cmd = (a: Act): Hit => ({ t: a.t, s: a.s, ic: "", svg: a.ic, c: a.c ?? "#475569", go: a.go, code: a.k ? keyText(keyOf(hub.plugin, a.k as KeyId)).join(" ") : undefined });
	const draw = () => {
		inp.dataset.q = inp.value;
		res.empty(); cats.empty(); preview(null); all = [];
		const q = inp.value;
		if (q.trim().startsWith(">")) { // perintah saja
			cats.addClass("is-hidden"); const w = nrm(q.replace(/^\s*>\s*/, "")).split(" ").filter(Boolean);
			const L = perintah(hub).filter((a) => w.every((y) => nrm(`${a.t} ${a.s} ${a.kw}`).includes(y)));
			if (!L.length) { dsEmpty(res, "search-x", "Perintah tidak ditemukan", "Contoh: > mode gelap, > tab baru, > catat SOAP, > ganti mode dashboard.").addClass("mp-qs-empty"); btns = []; return; }
			btns = drawResults(res, [["Perintah", L]], pick, ""); return;
		}
		if (nrm(q).length < 2) {
			cats.addClass("is-hidden");
			const Dn = hub.navData;
			const sec = (title: string, pages: Page[]) => { if (!pages.length) return; drawGroupPages(res, title, pages, hub, close); };
			const rec = D.qsRecent ?? [];
			if (rec.length) {
				res.createDiv({ cls: "mp-mh-res-h", text: "Pencarian terakhir" });
				const rw = res.createDiv("mp-qs-recent");
				for (const r of rec) { const c = rw.createEl("button", { cls: "mp-ds-chip", attr: { type: "button" } }); setIcon(c.createSpan({ attr: { "aria-hidden": "true" } }), "history"); c.createSpan({ text: r }); c.onclick = () => { inp.value = r; draw(); inp.focus(); }; }
				const clr = rw.createEl("button", { cls: "mp-ds-link", text: "Hapus riwayat" }); clr.onclick = () => { D.qsRecent = []; hub.plugin.requestSave(); draw(); };
			}
			// 10.1: pekerjaan yang belum selesai dari semua modul, lalu bagian halaman ini
			let kj: Kerja[] = []; try { kj = pekerjaan(hub); } catch (e) { console.warn("MedPro: daftar pekerjaan dilewati", e); }
			if (kj.length) drawResults(res, [["Lanjutkan", [...kj.slice(0, 4).map((k): Hit => ({ t: k.t, s: [k.s, k.st].filter(Boolean).join(". "), ic: "", svg: k.ic, c: k.tone === "red" ? "#dc2626" : k.tone === "amber" ? "#d97706" : "#2563eb", go: k.go })), ...(kj.length > 4 ? [{ t: `Semua pekerjaan (${kj.length})`, s: "Draf, hasil, tugas, dan sesi yang belum selesai", ic: "", svg: "list-checks", c: "#475569", go: () => bukaKerja(hub) }] : [])]]], close);
			const ps = hub.page === "med" ? [] : pageSections(hub);
			if (ps.length >= 3) drawResults(res, [[`Bagian di ${PAGES[hub.page]?.label ?? "halaman ini"}`, ps.slice(0, 6).map((y) => ({ t: y.t, s: "Lompat ke bagian ini", ic: "↘", svg: "corner-right-down", c: PAGES[hub.page]?.color ?? "#64748b", go: y.go }))]], close);
			drawResults(res, [["Aksi cepat", actsFor(hub, 4).map(cmd)]], close);
			sec("Favorit", Dn.favPages);
			sec("Terakhir dibuka", Dn.recentPages.filter((p) => !Dn.favPages.includes(p)).slice(0, 6));
			res.createDiv({ cls: "mp-qs-tip", text: "Coba: sesak napas, amoxicillin, CHF, buka snellen, dosis amoksisilin 15 kg, atau tinjau hasil tertunda. Salah ketik dan bahasa Inggris tetap dikenali. Ketik > untuk semua perintah." });
			btns = Array.from(res.querySelectorAll<HTMLButtonElement>(".mp-mh-hit"));
			return;
		}
		const H = cariSemua(hub, q); let g: Group[] = [...H.grup]; if (H.pasien.length) g.push([KEL_PASIEN, H.pasien]);
		{ const n = nrm(q); const here = pageSections(hub).filter((y) => nrm(y.t).includes(n)).slice(0, 4); if (here.length) g.unshift([`Di halaman ini`, here.map((y) => ({ t: y.t, s: `${PAGES[hub.page]?.label ?? ""} · lompat ke bagian`, ic: "↘", svg: "corner-right-down", c: PAGES[hub.page]?.color ?? "#64748b", go: y.go }))]); }
		all = g;
		// 5.2: saring per kategori
		cats.toggleClass("is-hidden", g.length < 2);
		if (cat && !g.some(([t]) => t === cat)) cat = "";
		if (g.length >= 2) {
			const chip = (id: string, label: string, n: number) => { const on = cat === id; const c = cats.createEl("button", { cls: "mp-ds-chip" + (on ? " is-on" : ""), attr: { role: "tab", "aria-selected": String(on), type: "button" } }); c.createSpan({ text: label }); c.createSpan({ cls: "mp-qs-cn", text: String(n) }); c.onclick = () => { cat = id; draw(); inp.focus(); }; };
			chip("", "Semua", g.reduce((a, [, it]) => a + it.length, 0));
			for (const [t, it] of g) chip(t, t, it.length);
		}
		if (cat) g = g.filter(([t]) => t === cat);
		if (!g.length && !H.utama.length) { dsEmpty(res, "search-x", "Tidak ditemukan", "Coba kata lain, singkatan, ejaan lain, atau nama generik obat.").addClass("mp-qs-empty"); btns = []; return; }
		// yang paling cocok dan semua sudut satu entitas di depan, lalu kelompoknya; hasil yang sudah tampil di atas tidak diulang
		btns = []; if (!cat) { const u = new Set(H.utama.map((x) => `${x.t}|${x.s}`)), t = (x: Hit, k: string) => u.has(`${x.t}|${x.s ? `${k}. ${x.s}` : k}`) || u.has(`${x.t}|${x.s}`); if (H.utama.length) btns.push(...drawResults(res, [[H.mirip ? "Mungkin maksud Anda" : "Paling cocok", H.utama]], pick, q, preview)); if (H.kartu) btns.push(...gambarKartu(res, H.kartu, pick)); g = g.map(([k, L]): Group => [k, k === KEL_PASIEN ? L : L.filter((x) => !t(x, k))]).filter(([, L]) => L.length); }
		btns.push(...drawResults(res, g, pick, q, preview)); preview((btns[0] as (HTMLButtonElement & { hit?: Hit }) | undefined)?.hit ?? null);
	};
	inp.value = initial;
	inp.oninput = () => { cat = ""; window.clearTimeout(T); T = window.setTimeout(draw, 70); };
	// ditangkap lebih dulu daripada keyNav: Tab = ganti kategori, Ctrl+Enter = buka di tab baru
	inp.addEventListener("keydown", (e) => {
		if (e.key === "Tab" && all.length > 1) { e.preventDefault(); e.stopImmediatePropagation(); const ids = ["", ...all.map(([t]) => t)]; cat = ids[(ids.indexOf(cat) + (e.shiftKey ? -1 : 1) + ids.length) % ids.length]; draw(); }
		else if (e.key === "Enter") { window.clearTimeout(T); if (!btns.length || inp.dataset.q !== inp.value) draw(); hub.nextInNewTab = e.ctrlKey || e.metaKey; window.setTimeout(() => { hub.nextInNewTab = false; }, 0); }
		else if (e.key === "ArrowDown" || e.key === "ArrowUp") window.setTimeout(() => preview((res.querySelector(".mp-mh-hit.is-sel, .mp-mh-hit.is-cur, .mp-mh-hit:focus") as (HTMLButtonElement & { hit?: Hit }) | null)?.hit ?? shown), 0);
	}, true);
	keyNav(inp, () => btns, close);
	x.onclick = () => close();
	ov.onclick = (e) => { if (e.target === ov) close(); };
	draw();
	window.setTimeout(() => inp.focus(), 20);
	// indeksnya disiapkan selagi pengguna mulai mengetik, jadi huruf pertama tidak menunggu
	if (!initial) window.setTimeout(() => { if (ov.isConnected && !inp.value) try { cariSemua(hub, "demam"); } catch { /* dicoba lagi saat mengetik */ } }, 260);
}
/** Satu entitas dengan semua tempat yang berkaitan. */
function gambarKartu(host: HTMLElement, k: Kartu, done: () => void): HTMLButtonElement[] { const w = host.createDiv({ cls: "mp-qs-kartu", attr: { role: "group", "aria-label": `Terkait ${k.t}` } }); w.style.setProperty("--c", k.c); const h = w.createDiv("h"); pasangIkon(h.createSpan({ cls: "ic", attr: { "aria-hidden": "true" } }), k.ic); const t = h.createDiv(); t.createEl("b", { text: k.t }); if (k.s) t.createSpan({ text: k.s }); const g = w.createDiv("g"); return k.L.slice(0, 14).map((x) => { const b = g.createEl("button", { attr: { type: "button" } }); pasangIkon(b.createSpan({ attr: { "aria-hidden": "true" } }), x.ic); b.createSpan({ text: x.t }); b.onclick = () => { done(); x.go(); }; return b; }); }
function drawGroupPages(host: HTMLElement, title: string, pages: Page[], hub: HubView, done: () => void) {
	drawResults(host, [[title, pages.filter((p) => PAGES[p]).map((pg) => ({ t: PAGES[pg]!.label, s: PAGES[pg]!.desc, ic: "", svg: PAGES[pg]!.icon, c: PAGES[pg]!.color, go: () => hub.navigate(pg) }))]], done);
	host.querySelectorAll(".mp-mh-res-h").forEach((h) => { if (h.textContent?.startsWith(title)) h.textContent = title; });
}
