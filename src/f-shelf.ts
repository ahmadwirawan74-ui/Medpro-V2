/**
 * MedPro 1.3 — Rak buku taktil ("Tactile Shelf & Binder" di dalam MedPro):
 *  1. Rak: koleksi materi MedPro & folder/MOC vault tampil sebagai punggung buku vertikal (lebar, tinggi, warna, & tipografi
 *     berbeda; bisa diatur lewat YAML `spine_color`, `spine_font`, `spine_width`, `spine_icon`, `summary`). Buku aktif miring & neon.
 *  2. Pratinjau akordeon 3D: buku berputar (rotateY) menjadi sampul; buku di sebelahnya tergeser.
 *  3. Arsip map bertab: isi koleksi sebagai tumpukan map kertas tumpang-tindih berlabel warna; hover → map terangkat + metadata.
 *  4. (lihat f-binder.ts) Mode baca dua halaman dengan balik halaman, kliping & catatan tempel.
 */
import { TFile } from "obsidian";
import type { HubView } from "./hub-view";
import { acuanLvl, DISEASES, LEVELS } from "./med-dis";
import { SKDI_SYS } from "./med-skdi";
import { firstSentence, nrm, sysColor } from "./med-ui";
import { PFM } from "./med-pf-skdi";
import { PF_GROUPS, openPfMat } from "./med-pfui";
import { CATS } from "./med-data";
import { allDrugs, med, openDrug } from "./medis";
import { PROCS } from "./f-proc-data";
import { openProc } from "./f-proc";
import { FLOWS, openFlow } from "./f-emerg";
import { openBinder } from "./f-binder";
import { empty, fmtN, pageHead, searchBox, store, tgl } from "./kit";
import { play } from "./sound";

export interface ShItem { id: string; title: string; sub?: string; code?: string; date?: number; summary?: string; color?: string; open: () => void }
export interface ShFolder { id: string; title: string; code?: string; color: string; date?: number; summary?: string; items: ShItem[]; open?: () => void }
export interface Book { id: string; title: string; sub: string; count: number; color: string; font: "serif" | "sans" | "mono"; w?: number; h?: number; icon: string; summary: string; stats: [string, string][]; recent: ShItem[]; folders: () => ShFolder[]; kind: "built" | "vault"; read?: () => void }

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
const FONTS: Book["font"][] = ["serif", "sans", "mono"];
export const TAB_COLORS = ["#ff5d5d", "#ffb020", "#ffe14a", "#4ade80", "#38bdf8", "#a78bfa", "#f472b6", "#2dd4bf", "#fb923c"];
const levelOrder = ["4", "3B", "3A", "2", "1"];
const ui = { view: "rak" as "rak" | "arsip", book: "", q: "", openF: "" };
export const sh = (hub: HubView) => store<{ last: string; recentBooks: string[] }>(hub, "shelf", () => ({ last: "", recentBooks: [] }));

// ------------------------------------------------------------------ koleksi bawaan
export function builtinBooks(hub: HubView): Book[] {
	const m = med(hub.plugin); const recentDz = (m.disRecent ?? []) as string[];
	const books: Book[] = [];
	for (const s of SKDI_SYS) {
		const dz = DISEASES.filter((d) => d.sys === s.id); if (!dz.length) continue;
		const lv = (k: string) => dz.filter((d) => d.lvl.startsWith(k)).length;
		const rec = recentDz.map((id) => dz.find((d) => d.id === id)).filter(Boolean).slice(0, 4) as typeof dz;
		const item = (d: typeof dz[number]): ShItem => ({ id: d.id, title: d.name, sub: d.icd ? `ICD-10 ${d.icd}` : d.en, code: `${acuanLvl(d)} ${d.lvl}`, summary: firstSentence(d.def, 140), color: LEVELS[d.lvl.startsWith("4") ? "4" : d.lvl]?.color, open: () => openBinder(hub, { kind: "dz", id: d.id }) });
		books.push({ id: "sys-" + s.id, kind: "built", title: s.name.replace(/^Sistem /, ""), sub: "Penyakit SKDI 2019", count: dz.length, color: sysColor(s.id), font: FONTS[hash(s.id) % 3], icon: s.icon,
			summary: `${dz.length} materi penyakit ${s.name.toLowerCase()}: definisi, klinis, diagnosis, tata laksana, resep, edukasi.`, stats: [["Materi", String(dz.length)], ["Tingkat 4", String(lv("4"))], ["3A/3B", String(lv("3"))], ["Resep", String(dz.reduce((a, d) => a + d.rx.length, 0))]],
			recent: (rec.length ? rec : dz.slice(0, 4)).map(item), read: () => openBinder(hub, { kind: "dz", id: (rec[0] ?? dz[0]).id }),
			folders: () => levelOrder.map((k, i) => ({ id: k, title: LEVELS[k].label + " — " + LEVELS[k].short, code: `SKDI-${k}`, color: TAB_COLORS[i * 2 % TAB_COLORS.length], summary: LEVELS[k].desc, items: dz.filter((d) => (k === "4" ? d.lvl.startsWith("4") : d.lvl === k)).map(item) })).filter((f) => f.items.length) });
	}
	books.push({ id: "pf", kind: "built", title: "Pemeriksaan Fisik", sub: "SKDI 2019 · OSCE", count: PFM.length, color: "#db2777", font: "serif", icon: "🩺", summary: "Langkah pemeriksaan fisik per sistem, temuan abnormal, Mode OSCE.", stats: [["Materi", String(PFM.length)], ["Kelompok", String(PF_GROUPS.length)]],
		recent: PFM.slice(0, 4).map((x) => ({ id: x.id, title: x.name, open: () => openPfMat(hub, x.id) })),
		folders: () => PF_GROUPS.map((g, i) => ({ id: g.id, title: `${g.icon} ${g.name}`, code: `PF-${g.id.toUpperCase().slice(0, 4)}`, color: TAB_COLORS[i % TAB_COLORS.length], items: PFM.filter((x) => x.g === g.id).map((x) => ({ id: x.id, title: x.name, summary: x.goal, open: () => openPfMat(hub, x.id) })) })).filter((f) => f.items.length) });
	const drugs = allDrugs(hub.plugin);
	books.push({ id: "obat", kind: "built", title: "Formularium Obat", sub: "Dosis dewasa & anak", count: drugs.length, color: "#7c3aed", font: "mono", icon: "💊", summary: "Database obat: dosis, sediaan, kontraindikasi, kehamilan, ginjal, interaksi.", stats: [["Obat", String(drugs.length)], ["Golongan", String(CATS.length)], ["Favorit", String(m.fav.length)]],
		recent: (m.fav.length ? m.fav.map((id) => drugs.find((d) => d.id === id)).filter(Boolean) : drugs.slice(0, 4)).slice(0, 4).map((d) => ({ id: d!.id, title: d!.name, open: () => openDrug(hub, d!.id) })),
		folders: () => CATS.map((c, i) => ({ id: c.id, title: `${c.icon} ${c.name}`, code: `ATC-${c.id.slice(0, 3).toUpperCase()}`, color: c.color || TAB_COLORS[i % TAB_COLORS.length], items: drugs.filter((d) => d.cat === c.id).map((d) => ({ id: d.id, title: d.name, sub: (d.alias ?? []).slice(0, 2).join(", "), open: () => openDrug(hub, d.id) })) })).filter((f) => f.items.length) });
	books.push({ id: "proc", kind: "built", title: "Atlas Prosedur", sub: "Langkah & checklist", count: PROCS.length, color: "#0d9488", font: "sans", icon: "🖐️", summary: "Tindakan klinis langkah demi langkah, alat, komplikasi, mode tindakan.", stats: [["Prosedur", String(PROCS.length)]],
		recent: PROCS.slice(0, 4).map((p) => ({ id: p.id, title: p.name, open: () => openProc(hub, p.id) })),
		folders: () => [...new Set(PROCS.map((p) => p.group))].map((g, i) => ({ id: g, title: g, code: `PRC-${i + 1}`, color: TAB_COLORS[(i + 3) % TAB_COLORS.length], items: PROCS.filter((p) => p.group === g).map((p) => ({ id: p.id, title: `${p.icon} ${p.name}`, sub: p.sub, code: `ICD-9 ${p.icd9}`, open: () => openProc(hub, p.id) })) })) });
	books.push({ id: "flow", kind: "built", title: "Algoritma Darurat", sub: "BLS · ACLS · anafilaksis", count: FLOWS.length, color: "#dc2626", font: "sans", icon: "🚨", summary: "Algoritma interaktif langkah demi langkah dengan dosis.", stats: [["Algoritma", String(FLOWS.length)]],
		recent: FLOWS.slice(0, 4).map((f) => ({ id: f.id, title: f.name, open: () => openFlow(hub, f.id) })),
		folders: () => [{ id: "all", title: "Semua algoritma", code: "ALG", color: TAB_COLORS[0], items: FLOWS.map((f) => ({ id: f.id, title: `${f.icon} ${f.name}`, sub: f.sub, open: () => openFlow(hub, f.id) })) }] });
	return books;
}

// ------------------------------------------------------------------ koleksi vault
interface VNote { path: string; title: string; folder: string; fm: Record<string, string>; mtime: number; ctime: number; summary: string }
let VCACHE: { t: number; books: Book[] } | null = null;
export function parseFm(src: string): Record<string, string> {
	const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(src); if (!m) return {};
	const o: Record<string, string> = {};
	for (const ln of m[1].split(/\r?\n/)) { const k = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(ln); if (k) o[k[1].toLowerCase()] = k[2].replace(/^["']|["']$/g, "").trim(); }
	return o;
}
const bodySummary = (src: string) => firstSentence(src.replace(/^---[\s\S]*?---/, "").replace(/^#+ .*$/gm, "").replace(/[#*_`>[\]]/g, "").replace(/\s+/g, " ").trim(), 150);
export async function vaultBooks(hub: HubView, force = false): Promise<Book[]> {
	if (VCACHE && !force && Date.now() - VCACHE.t < 60000) return VCACHE.books;
	const app = hub.plugin.app; const skip = (hub.plugin.data.settings.noteFolder || "MedPro") + "/";
	const files = (app.vault.getMarkdownFiles() as TFile[]).filter((f) => !f.path.startsWith(".") && !f.path.startsWith(skip));
	const notes: VNote[] = [];
	for (const f of files.slice(0, 1500)) {
		let fm: Record<string, string> = {};
		const fc = app.metadataCache.getFileCache(f)?.frontmatter as Record<string, unknown> | undefined;
		if (fc && Object.keys(fc).length) for (const [k, v] of Object.entries(fc)) fm[k.toLowerCase()] = Array.isArray(v) ? v.join(", ") : String(v ?? "");
		let summary = fm.summary ?? fm.description ?? "";
		if (notes.length < 400) { try { const src = await app.vault.cachedRead(f); if (!Object.keys(fm).length) fm = parseFm(src); if (!summary) summary = bodySummary(src); } catch { /* */ } }
		notes.push({ path: f.path, title: f.basename, folder: f.path.includes("/") ? f.path.split("/")[0] : "", fm, mtime: f.stat?.mtime ?? 0, ctime: f.stat?.ctime ?? 0, summary });
	}
	const groups = new Map<string, VNote[]>();
	for (const n of notes) { const isMoc = /^(true|ya|yes)$/i.test(n.fm.moc ?? "") || /moc/i.test(n.fm.type ?? "") || /(^|,|\s)#?moc\b/i.test(n.fm.tags ?? ""); const key = isMoc ? "moc:" + n.path : n.folder || "(akar)"; if (!groups.has(key)) groups.set(key, []); groups.get(key)!.push(n); if (isMoc && n.folder) { if (!groups.has(n.folder)) groups.set(n.folder, []); } }
	const books: Book[] = [];
	for (const [key, ns] of groups) {
		const isMoc = key.startsWith("moc:");
		const folder = isMoc ? "" : key;
		const members = isMoc ? linkedFrom(hub, ns[0], notes) : notes.filter((n) => (folder === "(akar)" ? !n.folder : n.folder === folder));
		if (!members.length) continue;
		const head = isMoc ? ns[0] : members.find((n) => nrm(n.title) === nrm(folder) || /^(index|readme|_index|moc)$/i.test(n.title)) ?? members.find((n) => n.fm.spine_color || n.fm.spine_font);
		const fm = head?.fm ?? {};
		const title = fm.spine_title || fm.title || (isMoc ? ns[0].title : folder === "(akar)" ? "Catatan lepas" : folder);
		const color = /^#?[0-9a-f]{3,8}$/i.test(fm.spine_color ?? "") ? (fm.spine_color!.startsWith("#") ? fm.spine_color! : "#" + fm.spine_color) : fm.spine_color || TAB_COLORS[hash(title) % TAB_COLORS.length];
		const font = (["serif", "sans", "mono"].includes((fm.spine_font ?? "").toLowerCase()) ? fm.spine_font!.toLowerCase() : FONTS[hash(title) % 3]) as Book["font"];
		const sorted = members.slice().sort((a, b) => b.mtime - a.mtime);
		const it = (n: VNote): ShItem => ({ id: n.path, title: n.title, sub: n.path.split("/").slice(0, -1).join(" / "), code: n.fm.index_code || n.fm.kode || n.fm.code || `IDX-${(hash(n.path) % 9000) + 1000}`, date: n.ctime || n.mtime, summary: n.summary, open: () => openBinder(hub, { kind: "note", path: n.path }) });
		books.push({ id: "v:" + key, kind: "vault", title, sub: isMoc ? "Map of Content" : "Folder vault", count: members.length, color, font, w: +fm.spine_width || undefined, icon: fm.spine_icon || (isMoc ? "🗺️" : "📁"), summary: fm.summary || head?.summary || `${members.length} catatan.`,
			stats: [["Catatan", String(members.length)], ["Diubah", sorted[0]?.mtime ? tgl(sorted[0].mtime) : "–"]], recent: sorted.slice(0, 4).map(it), read: () => sorted[0] && openBinder(hub, { kind: "note", path: (head ?? sorted[0]).path }),
			folders: () => {
				const sub = new Map<string, VNote[]>();
				for (const n of members) { const parts = n.path.split("/"); const k = isMoc ? n.folder || "Catatan" : parts.length > 2 ? parts[1] : "Catatan utama"; if (!sub.has(k)) sub.set(k, []); sub.get(k)!.push(n); }
				return [...sub.entries()].map(([k, xs], i) => ({ id: k, title: k, code: `${title.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(2, "0")}`, color: TAB_COLORS[(hash(k) + i) % TAB_COLORS.length], date: Math.min(...xs.map((x) => x.ctime || x.mtime)), summary: `${xs.length} catatan · ${xs.slice(0, 3).map((x) => x.title).join(", ")}`, items: xs.sort((a, b) => a.title.localeCompare(b.title)).map(it) }));
			} });
	}
	books.sort((a, b) => b.count - a.count);
	VCACHE = { t: Date.now(), books };
	return books;
}
function linkedFrom(hub: HubView, moc: VNote, all: VNote[]): VNote[] {
	const links = (hub.plugin.app.metadataCache as unknown as { resolvedLinks?: Record<string, Record<string, number>> }).resolvedLinks?.[moc.path] ?? {};
	const out = all.filter((n) => links[n.path]);
	return out.length ? out : [moc];
}

// ------------------------------------------------------------------ komponen rak
const spineW = (b: Book) => b.w ?? Math.round(Math.max(34, Math.min(78, 30 + Math.log2(1 + b.count) * 7)));
const spineH = (b: Book) => b.h ?? 214 + (hash(b.id) % 6) * 12;
/** Satu baris rak buku dengan akordeon 3D. */
export function shelfRow(hub: HubView, el: HTMLElement, books: Book[], o: { active?: string; onActive?: (id: string) => void; onArchive?: (b: Book) => void; label?: string; compact?: boolean } = {}) {
	const wrap = el.createDiv("mp-shelf" + (o.compact ? " is-compact" : ""));
	if (o.label) wrap.createDiv({ cls: "mp-shelf-label", text: o.label });
	const row = wrap.createDiv("mp-shelf-row");
	let activeEl: HTMLElement | null = null;
	for (const b of books) {
		const sw = spineW(b), hh = spineH(b), cw = o.compact ? 250 : 300;
		const bk = row.createDiv("mp-bk mp-bk-" + b.font + (o.active === b.id ? " is-open is-active is-flat" : ""));
		bk.style.setProperty("--c", b.color); bk.style.setProperty("--sw", `${sw}px`); bk.style.setProperty("--cw", `${cw}px`); bk.style.setProperty("--h", `${hh}px`);
		bk.setAttr("data-id", b.id); bk.setAttr("tabindex", "0"); bk.setAttr("role", "button"); bk.setAttr("aria-label", `${b.title}, ${b.count} item`);
		const inn = bk.createDiv("mp-bk-in");
		const sp = inn.createDiv("mp-bk-spine");
		sp.createDiv({ cls: "mp-bk-band is-top" });
		sp.createDiv({ cls: "mp-bk-title", text: b.title });
		if (b.title.length <= 14) sp.createDiv({ cls: "mp-bk-sub", text: b.sub });
		sp.setAttr("title", `${b.title} — ${b.sub}`);
		const foot = sp.createDiv("mp-bk-foot"); foot.createDiv({ cls: "mp-bk-ic", text: b.icon }); foot.createDiv({ cls: "mp-bk-n", text: b.count > 999 ? fmtN(b.count / 1000, 1) + "k" : String(b.count) });
		sp.createDiv({ cls: "mp-bk-band is-bot" });
		const cv = inn.createDiv("mp-bk-cover");
		cv.createDiv({ cls: "mp-bk-cv-kick", text: `${b.icon} ${b.sub}` });
		cv.createDiv({ cls: "mp-bk-cv-title", text: b.title });
		cv.createDiv({ cls: "mp-bk-cv-sum", text: b.summary });
		const st = cv.createDiv("mp-bk-cv-stats"); for (const [k, v] of b.stats) { const s = st.createDiv("mp-bk-stat"); s.createDiv({ cls: "mp-bk-stat-v", text: v }); s.createDiv({ cls: "mp-bk-stat-k", text: k }); }
		const rl = cv.createDiv("mp-bk-cv-list"); rl.createDiv({ cls: "mp-bk-cv-h", text: "Terbaru" });
		for (const r of b.recent.slice(0, o.compact ? 2 : 3)) { const x = rl.createEl("button", { cls: "mp-bk-cv-it", text: r.title }); x.onclick = (e) => { e.stopPropagation(); r.open(); }; }
		const act = cv.createDiv("mp-bk-cv-act");
		const a1 = act.createEl("button", { cls: "mp-bk-cv-btn is-main", text: "Buka arsip" }); a1.onclick = (e) => { e.stopPropagation(); o.onArchive?.(b); };
		if (b.read) { const a2 = act.createEl("button", { cls: "mp-bk-cv-btn", text: "Baca ▸" }); a2.onclick = (e) => { e.stopPropagation(); b.read!(); }; }
		const toggle = () => {
			const was = bk.hasClass("is-open");
			row.querySelectorAll(".mp-bk.is-open, .mp-bk.is-active").forEach((x) => x.removeClass("is-open", "is-active", "is-flat"));
			if (!was) { bk.addClass("is-open", "is-active"); window.setTimeout(() => { if (bk.hasClass("is-open")) bk.addClass("is-flat"); }, 640); activeEl = bk; window.setTimeout(() => bk.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }), 380); o.onActive?.(b.id); play("flip"); }
			else { activeEl = null; o.onActive?.(""); }
		};
		bk.onclick = (e) => { if ((e.target as HTMLElement).closest(".mp-bk-cv-it, .mp-bk-cv-btn")) return; toggle(); };
		bk.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } };
		if (o.active === b.id) activeEl = bk;
	}
	if (!books.length) row.createDiv({ cls: "mp-shelf-empty", text: "Rak masih kosong" });
	wrap.createDiv("mp-shelf-board");
	if (activeEl) window.setTimeout(() => activeEl?.scrollIntoView({ block: "nearest", inline: "center" }), 60);
	return wrap;
}

/** Arsip map bertab tumpang-tindih. */
export function archive(el: HTMLElement, folders: ShFolder[], o: { openId?: string; onToggle?: (id: string) => void; empty?: string } = {}) {
	const st = el.createDiv("mp-arch");
	if (!folders.length) { empty(st, "folder-open", o.empty ?? "Arsip kosong", ""); return st; }
	folders.forEach((f, i) => {
		const open = o.openId === f.id;
		const fo = st.createDiv("mp-arch-f" + (open ? " is-open" : "")); fo.style.setProperty("--c", f.color); fo.style.setProperty("--i", String(i)); fo.style.zIndex = String(i + 1);
		const tab = fo.createDiv("mp-arch-tab"); tab.style.setProperty("--tx", `${(i % 5) * 18}%`);
		tab.createSpan({ cls: "mp-arch-tab-code", text: f.code ?? "" }); tab.createSpan({ cls: "mp-arch-tab-t", text: f.title });
		const body = fo.createDiv("mp-arch-body");
		const meta = body.createDiv("mp-arch-meta");
		meta.createDiv({ cls: "mp-arch-idx", text: f.code ? `No. indeks ${f.code}` : "" });
		meta.createDiv({ cls: "mp-arch-date", text: f.date ? `Dibuat ${tgl(f.date)}` : `${f.items.length} berkas` });
		if (f.summary) meta.createDiv({ cls: "mp-arch-sum", text: f.summary });
		body.createDiv({ cls: "mp-arch-count", text: `${f.items.length}` });
		fo.onclick = (e) => { if ((e.target as HTMLElement).closest(".mp-arch-sheet")) return; if (f.open && !f.items.length) { f.open(); return; } o.onToggle?.(open ? "" : f.id); play("flip"); };
		if (open) {
			const sheets = fo.createDiv("mp-arch-sheets");
			f.items.forEach((it, k) => {
				const s = sheets.createEl("button", { cls: "mp-arch-sheet" }); s.style.setProperty("--r", `${((hash(it.id) % 5) - 2) * 0.35}deg`); s.style.animationDelay = `${Math.min(k, 12) * 25}ms`;
				if (it.color) s.style.setProperty("--sc", it.color);
				const top = s.createDiv("mp-arch-sheet-top"); top.createSpan({ cls: "mp-arch-sheet-code", text: it.code ?? "" }); if (it.date) top.createSpan({ text: tgl(it.date) });
				s.createDiv({ cls: "mp-arch-sheet-t", text: it.title });
				if (it.sub) s.createDiv({ cls: "mp-arch-sheet-s", text: it.sub });
				if (it.summary) s.createDiv({ cls: "mp-arch-sheet-sum", text: it.summary });
				s.onclick = (e) => { e.stopPropagation(); it.open(); };
			});
			if (f.open) { const b = sheets.createEl("button", { cls: "mp-arch-sheet is-more", text: "Buka halaman lengkap ▸" }); b.onclick = (e) => { e.stopPropagation(); f.open!(); }; }
		}
	});
	return st;
}

// ------------------------------------------------------------------ halaman rak
let VB: Book[] | null = null; let VLOAD = false;
export function openShelfBook(hub: HubView, id: string, view: "rak" | "arsip" = "rak") { ui.book = id; ui.view = view; ui.openF = ""; hub.navigate("mrak" as never); }
export function renderRak(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k"); el.addClass("mp-rak-page");
	const S = sh(hub);
	const built = builtinBooks(hub);
	if (!VB && !VLOAD) { VLOAD = true; void vaultBooks(hub).then((b) => { VB = b; VLOAD = false; if (hub.page === ("mrak" as never)) hub.renderPage(); }).catch(() => { VB = []; VLOAD = false; }); }
	const all = [...built, ...(VB ?? [])];
	if (ui.view === "arsip") {
		const b = all.find((x) => x.id === ui.book);
		if (b) return archiveView(hub, el, b);
		ui.view = "rak";
	}
	const hero = el.createDiv("mp-rak-hero");
	pageHead(hero, { icon: "library-big", title: "Rak buku", sub: "Materi MedPro & catatan vault sebagai rak buku taktil — ketuk punggung buku untuk sampul 3D, buka arsip map, atau baca dua halaman", color: "#e6ff3f" });
	const q = ui.q.trim();
	searchBox(el, "Cari buku atau isi (judul materi/catatan)…", ui.q, (v) => { ui.q = v; drawShelves(); });
	const host = el.createDiv("mp-rak-room");
	const drawShelves = () => {
		host.empty();
		const qq = nrm(ui.q.trim());
		const match = (b: Book) => !qq || nrm(b.title + " " + b.sub).includes(qq) || b.folders().some((f) => f.items.some((i) => nrm(i.title).includes(qq)));
		const sysBooks = built.filter((b) => b.id.startsWith("sys-")).filter(match);
		const toolBooks = built.filter((b) => !b.id.startsWith("sys-")).filter(match);
		const onActive = (id: string) => { ui.book = id; S.last = id; if (id) S.recentBooks = [id, ...S.recentBooks.filter((x) => x !== id)].slice(0, 8); hub.plugin.requestSave(); };
		const onArchive = (b: Book) => { ui.book = b.id; ui.view = "arsip"; ui.openF = ""; hub.renderPage(); };
		shelfRow(hub, host, sysBooks, { label: "Penyakit per sistem (SKDI 2019)", active: ui.book, onActive, onArchive });
		shelfRow(hub, host, toolBooks, { label: "Panduan klinis", active: ui.book, onActive, onArchive });
		const vb = (VB ?? []).filter(match);
		if (VLOAD && !VB) host.createDiv({ cls: "mp-shelf-loading", text: "Menata catatan vault di rak…" });
		else shelfRow(hub, host, vb, { label: vb.length ? "Catatan vault (folder & MOC)" : "Catatan vault — belum ada folder catatan", active: ui.book, onActive, onArchive });
		if (qq) {
			const hits = all.flatMap((b) => b.folders().flatMap((f) => f.items.filter((i) => nrm(i.title).includes(qq)).map((i) => ({ b, i })))).slice(0, 24);
			if (hits.length) { const box = host.createDiv("mp-rak-hits"); box.createDiv({ cls: "mp-shelf-label", text: `${hits.length} isi cocok` }); for (const { b, i } of hits) { const x = box.createEl("button", { cls: "mp-arch-sheet is-hit" }); x.style.setProperty("--sc", b.color); x.createDiv({ cls: "mp-arch-sheet-code", text: b.title }); x.createDiv({ cls: "mp-arch-sheet-t", text: i.title }); x.onclick = () => i.open(); } }
		}
		const tip = host.createDiv("mp-rak-tip");
		tip.createSpan({ text: "Atur tampilan buku folder vault lewat YAML catatan indeks folder: " });
		tip.createEl("code", { text: "spine_color: \"#ff5d5d\" · spine_font: serif|sans|mono · spine_width: 60 · spine_icon: 📘 · summary: …" });
	};
	drawShelves();
	void q;
}
function archiveView(hub: HubView, el: HTMLElement, b: Book) {
	const top = el.createDiv("mp-arch-head"); top.style.setProperty("--c", b.color);
	const back = top.createEl("button", { cls: "mp-arch-back", text: "← Rak" }); back.onclick = () => { ui.view = "rak"; hub.renderPage(); };
	const t = top.createDiv("mp-grow"); t.createDiv({ cls: "mp-arch-head-k", text: `${b.icon} ${b.sub}` }); t.createDiv({ cls: "mp-arch-head-t", text: b.title });
	top.createDiv({ cls: "mp-arch-head-n", text: `${b.count}` });
	const folders = b.folders();
	searchBox(el, "Saring berkas di arsip ini…", ui.q, (v) => { ui.q = v; draw(); });
	const host = el.createDiv();
	const draw = () => {
		host.empty();
		const qq = nrm(ui.q.trim());
		const fs = qq ? folders.map((f) => ({ ...f, items: f.items.filter((i) => nrm(i.title + " " + (i.sub ?? "")).includes(qq)) })).filter((f) => f.items.length) : folders;
		archive(host, fs, { openId: qq && fs.length ? fs[0].id : ui.openF, onToggle: (id) => { ui.openF = id; draw(); } });
	};
	draw();
}
