/**
 * MedPro 5.13 — Image occlusion buatan sendiri (tanpa RemNote):
 * • gambar dari berkas/tempel, dari vault, atau dari Atlas 3D MedPro (label tertutup otomatis)
 * • kotak atau oval, beberapa kotak bisa digabung jadi satu kartu (grup), label untuk "ketik jawaban"
 * • mode: tutup semua/tebak satu atau hanya tutup sasaran; "berurutan" membuka label satu per satu sesuai nomor
 * Disimpan per gambar sebagai catatan `MedPro/Kartu/io/<id>.md` (ikut sinkron HP ↔ laptop); gambarnya di MedPro/RemNote/gambar/.
 */
import { Notice, normalizePath, TAbstractFile } from "obsidian";
import type { HubView } from "../hub-view";
import type MedProPlugin from "../main";
import { DISEASES } from "../med-dis";
import { dsBtn, dsCard, dsSection, tanya } from "../ui/ds";
import { decMd, encMd, ensureDir, fcDir } from "../fc/store";
import type { FcItem } from "../fc/types";
import { RN_DIR } from "./store";
import { overlay } from "./ov";
import { svg } from "../ui/kit8";
import { zoomImage } from "./render";
import type { Occ } from "./types";

export interface UserIo { id: string; t: string; img: string; w: number; h: number; r: Occ[]; dz?: string; made: number; upd?: number; seq?: 1; one?: 1; /** MedPro 9: keterangan gambar, pertanyaan dan penjelasan per kartu, label pencarian */ an?: IoAn[]; tq?: Record<string, { q?: string; b?: string }>; tag?: string[] }
export interface IoAn { id: string; j: "teks" | "panah" | "sorot" | "nomor"; x: number; y: number; x2?: number; y2?: number; t?: string; c?: string }
export const IMG_DIR = `${RN_DIR}/gambar`;
const LEGACY = `${RN_DIR}/io-saya.json`;
const ioDir = (p: MedProPlugin) => `${fcDir(p)}/io`;
let IO: Map<string, UserIo> | null = null;
let LOADING: Promise<Map<string, UserIo>> | null = null;
let watching = false;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dzName = (id?: string) => (id ? DISEASES.find((d) => d.id === id)?.name ?? "" : "");
export const ioSrc = (p: MedProPlugin, it: UserIo) => (it.img.startsWith("data:") ? it.img : p.app.vault.adapter.getResourcePath(normalizePath(it.img)));
const ioListeners = new Set<() => void>();
export const onIo = (f: () => void) => { ioListeners.add(f); return () => ioListeners.delete(f); };

function watch(p: MedProPlugin) {
	if (watching) return; watching = true;
	let t = 0;
	const kick = (f: TAbstractFile) => { if (!f.path.startsWith(ioDir(p) + "/")) return; window.clearTimeout(t); t = window.setTimeout(() => { IO = null; LOADING = null; for (const g of [...ioListeners]) { try { g(); } catch { /* */ } } }, 900); };
	p.registerEvent(p.app.vault.on("create", kick)); p.registerEvent(p.app.vault.on("modify", kick)); p.registerEvent(p.app.vault.on("delete", kick));
}
/** Muat semua IO (sekali; dimuat ulang bila perangkat lain mengirim perubahan). */
export function ioLoad(p: MedProPlugin): Promise<Map<string, UserIo>> {
	if (IO) return Promise.resolve(IO);
	if (LOADING) return LOADING;
	LOADING = (async () => {
		const a = p.app.vault.adapter; const m = new Map<string, UserIo>();
		try {
			await ensureDir(p, ioDir(p));
			for (const f of (await a.list(ioDir(p))).files.filter((x) => x.endsWith(".md"))) { const it = decMd<UserIo>(await a.read(f)); if (it?.id && it.r) m.set(it.id, it); }
			// pindahkan io-saya.json (5.12) sekali
			if (await a.exists(normalizePath(LEGACY))) {
				const j = JSON.parse(await a.read(normalizePath(LEGACY))) as { items?: UserIo[] };
				for (const it of j.items ?? []) if (!m.has(it.id)) { m.set(it.id, it); await writeIo(p, it); }
				try { await a.rename(normalizePath(LEGACY), normalizePath(`${RN_DIR}/io-saya-lama.json`)); } catch { /* */ }
			}
		} catch (e) { console.error("MedPro IO: gagal memuat", e); }
		watch(p); IO = m; LOADING = null; return m;
	})();
	return LOADING;
}
export const ioCount = () => (IO ? [...IO.values()].reduce((a, x) => a + groupsOf(x).length, 0) : 0);
async function writeIo(p: MedProPlugin, it: UserIo) {
	await ensureDir(p, ioDir(p));
	const sum = `**${it.t.replace(/[*_`]/g, "")}** · ${it.r.length} label${it.dz ? ` · ${dzName(it.dz)}` : ""}\n\n![[${it.img.startsWith("data:") ? "" : it.img}]]`;
	await p.app.vault.adapter.write(`${ioDir(p)}/${it.id}.md`, encMd("image occlusion", it, it.img.startsWith("data:") ? "" : sum));
}
export async function ioSave(p: MedProPlugin, it: UserIo) { const m = await ioLoad(p); it.upd = Date.now(); m.set(it.id, it); await writeIo(p, it); for (const g of [...ioListeners]) { try { g(); } catch { /* */ } } }
export async function ioDelete(p: MedProPlugin, it: UserIo) {
	const m = await ioLoad(p); m.delete(it.id); const a = p.app.vault.adapter;
	try { const f = `${ioDir(p)}/${it.id}.md`; if (await a.exists(f)) await a.remove(f); } catch { /* */ }
	try { if (it.img.startsWith(IMG_DIR) && (await a.exists(normalizePath(it.img)))) await a.remove(normalizePath(it.img)); } catch { /* */ }
	for (const g of [...ioListeners]) { try { g(); } catch { /* */ } }
}

// ------------------------------------------------------------------ kartu
/** Kelompok kartu: kotak ber-grup sama = satu kartu; urutan sesuai nomor kotak. */
export function groupsOf(it: UserIo): { key: string; rs: Occ[] }[] {
	const out: { key: string; rs: Occ[] }[] = []; const at = new Map<string, number>();
	for (const r of it.r) { const k = r.g ? `g${r.g}` : r.id; const i = at.get(k); if (i === undefined) { at.set(k, out.length); out.push({ key: k, rs: [r] }); } else out[i].rs.push(r); }
	return out;
}
function mask(w: HTMLElement, r: Occ, cls: string, label?: string) {
	const m = w.createDiv({ cls: `mp-rn-mask ${cls}${r.e ? " is-oval" : ""}` });
	m.style.left = `${r.x * 100}%`; m.style.top = `${r.y * 100}%`; m.style.width = `${r.w * 100}%`; m.style.height = `${r.h * 100}%`;
	if (r.p) { m.addClass("is-poli"); const s = svg("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" }); svg("polygon", { points: r.p.map(([a, b]) => `${(a * 100).toFixed(2)},${(b * 100).toFixed(2)}`).join(" "), "vector-effect": "non-scaling-stroke" }, s); m.appendChild(s); }
	if (label) m.createSpan({ cls: "mp-rn-mask-l", text: label });
	return m;
}
/** Keterangan di atas gambar: tulisan, panah, sorotan, dan nomor. */
export function lukisAn(w: Element, A: IoAn[], iw: number, ih: number): SVGSVGElement { const W = 1000, H = Math.round((1000 * ih) / Math.max(1, iw)), s = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "mp-io-an", "aria-hidden": "true" }) as SVGSVGElement; w.appendChild(s); for (const a of A) { const c = a.c ?? "#dc2626", x = a.x * W, y = a.y * H, x2 = (a.x2 ?? a.x) * W, y2 = (a.y2 ?? a.y) * H, g = svg("g", { "data-an": a.id }, s); if (a.j === "sorot") svg("rect", { x: Math.min(x, x2), y: Math.min(y, y2), width: Math.abs(x2 - x), height: Math.abs(y2 - y), fill: c, "fill-opacity": .3, rx: 4 }, g); else if (a.j === "panah") { const r = Math.atan2(y2 - y, x2 - x), l = 20; svg("path", { d: `M${x} ${y}L${x2} ${y2}M${x2 - Math.cos(r - .45) * l} ${y2 - Math.sin(r - .45) * l}L${x2} ${y2}L${x2 - Math.cos(r + .45) * l} ${y2 - Math.sin(r + .45) * l}`, stroke: c, "stroke-width": 5, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, g); } else if (a.j === "nomor") { svg("circle", { cx: x, cy: y, r: 17, fill: c, stroke: "#fff", "stroke-width": 2.5 }, g); svg("text", { x, y: y + 7, "text-anchor": "middle", "font-size": 20, "font-weight": 700, fill: "#fff" }, g).textContent = a.t ?? ""; } else svg("text", { x, y, "font-size": 25, "font-weight": 650, fill: c, stroke: "#fff", "stroke-width": 5, "paint-order": "stroke" }, g).textContent = a.t ?? ""; } return s; }
/** Gambar wajah kartu IO. */
export function ioFace(host: HTMLElement, p: MedProPlugin, hub: HubView, it: UserIo, key: string, reveal: boolean, forceOne?: boolean) {
	const gs = groupsOf(it); const gi = gs.findIndex((g) => g.key === key); const one = forceOne ?? !!it.one;
	const kt = it.tq?.[key]; if (kt?.q) host.createDiv({ cls: "mp-io-tq", text: kt.q });
	const draw = (w: HTMLElement) => {
		if (it.an?.length) lukisAn(w, it.an, it.w, it.h);
		gs.forEach((g, k) => {
			for (const r of g.rs) {
				if (k === gi) mask(w, r, reveal ? "is-ans" : "is-target", reveal ? undefined : "?");
				else if (it.seq && k < gi) { const m = mask(w, r, "is-done"); if (r.l) m.createSpan({ cls: "mp-rn-mask-t", text: r.l }); }
				else if (!one) { const m = mask(w, r, "is-other"); m.onclick = (e) => { e.stopPropagation(); m.toggleClass("is-peek", !m.hasClass("is-peek")); }; }
			}
		});
	};
	const fig = host.createDiv("mp-rn-fig mp-io-fig"); fig.style.maxWidth = `${Math.min(Math.max(it.w, 160), 760)}px`;
	const w = fig.createDiv("mp-rn-imgw"); w.style.aspectRatio = `${it.w} / ${it.h}`;
	const src = ioSrc(p, it);
	const im = w.createEl("img", { attr: { src, alt: it.t } }); im.onload = () => { w.style.aspectRatio = ""; };
	im.onerror = () => { w.empty(); w.style.aspectRatio = ""; w.addClass("is-err"); w.createDiv({ cls: "mp-rn-imgerr", text: "Gambar tidak ditemukan di vault — mungkin belum tersinkron." }); };
	draw(w);
	const bar = fig.createDiv("mp-rn-figbar");
	const z = bar.createEl("button", { cls: "mp-rn-chip", text: "🔍 Perbesar", attr: { type: "button" } });
	z.onclick = (e) => { e.stopPropagation(); zoomImage(hub, src, draw); };
	if (reveal) { const ls = gs[gi]?.rs.map((r) => r.l).filter(Boolean) ?? []; if (ls.length) host.createDiv({ cls: "mp-fc-a mp-io-ans", text: ls.join(" · ") }); if (kt?.b) host.createDiv({ cls: "mp-io-tb", text: kt.b }); }
}
/** Kartu Studio Flashcard dari satu IO. */
export function ioItems(hub: HubView, it: UserIo, ord0 = 0, forceOne?: boolean): FcItem[] {
	const p = hub.plugin;
	return groupsOf(it).map((g, k) => ({
		id: `io:${it.id}.${g.key}`, src: "io", grp: it.t, ord: ord0 + k, kind: it.seq ? "Image occlusion · berurutan" : "Image occlusion", img: true,
		ctx: [it.t, dzName(it.dz)].filter(Boolean).join(" · "), dz: it.dz ? [it.dz] : undefined,
		ans: g.rs.map((r) => r.l).filter(Boolean).join(" ") || undefined,
		face: (h, rev) => ioFace(h, p, hub, it, g.key, rev, forceOne),
		say: () => [`${it.t}. Label nomor ${k + 1}.`, g.rs.map((r) => r.l).filter(Boolean).join(", ")],
		open: () => openIoEditor(hub, it),
	}));
}

// ------------------------------------------------------------------ editor
export interface IoSeed { img: string; t?: string; rects?: Occ[]; w?: number; h?: number; dz?: string }
const IMG_RE = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;
/** Pemilih gambar dari vault (cari nama berkas). */
export function vaultPicker(hub: HubView, onPick: (path: string) => void) {
	const ov = overlay(hub, "Pilih gambar dari vault", "Gambar yang sudah ada di vault-mu (anatomi, rontgen, skema…)", "🗂️", { sticky: true });
	const inp = ov.body.createEl("input", { cls: "mp-rn-in", attr: { type: "search", placeholder: "Cari nama gambar…", "aria-label": "Cari gambar" } });
	const grid = ov.body.createDiv("mp-io-vgrid");
	const all = hub.plugin.app.vault.getFiles().filter((f) => IMG_RE.test(f.path) && !f.path.includes("/.trash/")).sort((a, b) => (b.stat?.mtime ?? 0) - (a.stat?.mtime ?? 0));
	const draw = () => {
		grid.empty(); const q = inp.value.trim().toLowerCase();
		const xs = all.filter((f) => !q || f.path.toLowerCase().includes(q)).slice(0, 60);
		if (!xs.length) { grid.createDiv({ cls: "mp-small mp-muted", text: all.length ? "Tidak ada yang cocok." : "Belum ada gambar di vault." }); return; }
		for (const f of xs) { const b = grid.createEl("button", { cls: "mp-io-vb", attr: { type: "button", title: f.path } }); b.createEl("img", { attr: { src: hub.plugin.app.vault.adapter.getResourcePath(f.path), loading: "lazy", alt: "" } }); b.createSpan({ text: f.name }); b.onclick = () => { ov.close(); onPick(f.path); }; }
	};
	let t = 0; inp.oninput = () => { window.clearTimeout(t); t = window.setTimeout(draw, 150); };
	draw();
}
/** Editor: pilih/tempel gambar, tarik kotak/oval di atas label, gabungkan kotak jadi satu kartu. */
export function openIoEditor(hub: HubView, edit?: UserIo, onDone?: () => void, seed?: IoSeed) {
	const p = hub.plugin;
	const ov = overlay(hub, edit ? "Ubah image occlusion" : "Buat image occlusion", "Tarik di atas label yang ingin dihafal", "✏️", { sticky: true, onClose: () => document.removeEventListener("paste", onPaste) });
	const b = ov.body; b.addClass("mp-io-ed");
	const t = b.createEl("input", { cls: "mp-rn-in", attr: { type: "text", placeholder: "Judul (mis. Anatomi telinga tengah)", "aria-label": "Judul" } }); t.value = edit?.t ?? seed?.t ?? "";
	const dzIn = b.createEl("input", { cls: "mp-rn-in", attr: { type: "text", placeholder: "Tautkan ke penyakit (opsional)", list: "mp-io-dz", "aria-label": "Penyakit terkait" } }); dzIn.value = dzName(edit?.dz ?? seed?.dz);
	const dl = b.createEl("datalist", { attr: { id: "mp-io-dz" } }); for (const d of DISEASES) dl.createEl("option", { attr: { value: d.name } });
	const pick = b.createDiv("mp-rn-prow");
	const file = pick.createEl("input", { attr: { type: "file", accept: "image/*" } }); file.style.display = "none";
	dsBtn(pick, edit || seed ? "Ganti gambar" : "Pilih berkas", { icon: "image-plus", size: "sm", on: () => file.click() });
	dsBtn(pick, "Dari vault", { icon: "folder-open", size: "sm", on: () => vaultPicker(hub, (path) => { vaultPath = path; blob = null; url = p.app.vault.adapter.getResourcePath(path); nat = { w: 0, h: 0 }; if (!edit) rects = []; draw(); list(); }) });
	pick.createSpan({ cls: "mp-small mp-muted", text: "atau tempel (Ctrl/⌘+V)" });
	// alat
	const tools = b.createDiv("mp-io-tools");
	let shape: 0 | 1 = 0;
	const shB = tools.createEl("button", { cls: "mp-rn-chip is-on", text: "▭ Kotak", attr: { type: "button", "aria-pressed": "true" } });
	const ovB = tools.createEl("button", { cls: "mp-rn-chip", text: "◯ Oval", attr: { type: "button", "aria-pressed": "false" } });
	const setShape = (s: 0 | 1) => { shape = s; shB.toggleClass("is-on", s === 0); ovB.toggleClass("is-on", s === 1); shB.setAttr("aria-pressed", String(s === 0)); ovB.setAttr("aria-pressed", String(s === 1)); };
	shB.onclick = () => setShape(0); ovB.onclick = () => setShape(1);
	const grpB = tools.createEl("button", { cls: "mp-rn-chip", text: "🔗 Gabung terpilih", attr: { type: "button" } });
	const unB = tools.createEl("button", { cls: "mp-rn-chip", text: "✂️ Pisahkan", attr: { type: "button" } });
	const undo = tools.createEl("button", { cls: "mp-rn-chip", text: "↶ Urungkan", attr: { type: "button" } });
	const stage = b.createDiv("mp-io-stage");
	b.createDiv({ cls: "mp-small mp-muted", text: "Tarik untuk membuat kotak. Ketuk nomor untuk memilih (lalu \"Gabung\" = beberapa kotak jadi satu kartu). Isi label agar bisa \"ketik jawaban\"." });
	const opts = b.createDiv("mp-io-opts");
	const optCb = (txt: string, on: boolean) => { const l = opts.createEl("label", { cls: "mp-rn-opt" }); const c = l.createEl("input", { attr: { type: "checkbox" } }); c.checked = on; l.appendText(" " + txt); return c; };
	const seqCb = optCb("Berurutan — label sebelumnya terbuka saat menebak nomor berikutnya (cocok untuk alur/siklus)", !!edit?.seq);
	const oneCb = optCb("Hanya tutup label yang ditanyakan (label lain terlihat)", !!edit?.one);
	let rects: Occ[] = edit ? edit.r.map((r) => ({ ...r })) : (seed?.rects ?? []).map((r) => ({ ...r }));
	let blob: Blob | null = null; let ext = "png"; let vaultPath = "";
	let url = edit ? ioSrc(p, edit) : seed?.img ?? "";
	let nat = { w: edit?.w ?? seed?.w ?? 0, h: edit?.h ?? seed?.h ?? 0 };
	const selSet = new Set<number>();
	let paint = () => { /* diganti setelah gambar ada */ };
	const draw = () => {
		stage.empty(); if (!url) { stage.createDiv({ cls: "mp-io-empty", text: "Belum ada gambar" }); return; }
		const w = stage.createDiv("mp-rn-imgw mp-io-w");
		const im = w.createEl("img", { attr: { src: url, alt: "" } }); im.draggable = false;
		im.onload = () => { if (!nat.w || blob || vaultPath) nat = { w: im.naturalWidth, h: im.naturalHeight }; };
		const layer = w.createDiv("mp-io-layer");
		paint = () => {
			layer.empty();
			rects.forEach((r, k) => {
				const m = layer.createDiv(`mp-rn-mask is-target mp-io-r${r.e ? " is-oval" : ""}${selSet.has(k) ? " is-sel" : ""}${r.g ? " is-grp" : ""}`);
				m.style.left = `${r.x * 100}%`; m.style.top = `${r.y * 100}%`; m.style.width = `${r.w * 100}%`; m.style.height = `${r.h * 100}%`;
				m.createSpan({ cls: "mp-rn-mask-l", text: r.g ? `${k + 1}·${r.g}` : String(k + 1) });
				const x = m.createEl("button", { cls: "mp-io-x", text: "×", attr: { type: "button", "aria-label": `Hapus kotak ${k + 1}` } });
				x.onpointerdown = (e) => e.stopPropagation();
				x.onclick = (e) => { e.stopPropagation(); rects.splice(k, 1); selSet.clear(); paint(); list(); };
				m.onpointerdown = (e) => { e.stopPropagation(); };
				m.onclick = (e) => { e.stopPropagation(); if (selSet.has(k)) selSet.delete(k); else selSet.add(k); paint(); list(); };
			});
		};
		let start: { x: number; y: number } | null = null; let tmp: HTMLElement | null = null;
		const rel = (e: PointerEvent) => { const bb = layer.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - bb.left) / bb.width)), y: Math.min(1, Math.max(0, (e.clientY - bb.top) / bb.height)) }; };
		layer.onpointerdown = (e) => { start = rel(e); layer.setPointerCapture(e.pointerId); tmp = layer.createDiv(`mp-rn-mask is-other mp-io-tmp${shape ? " is-oval" : ""}`); e.preventDefault(); };
		layer.onpointermove = (e) => { if (!start || !tmp) return; const q = rel(e); tmp.style.left = `${Math.min(start.x, q.x) * 100}%`; tmp.style.top = `${Math.min(start.y, q.y) * 100}%`; tmp.style.width = `${Math.abs(q.x - start.x) * 100}%`; tmp.style.height = `${Math.abs(q.y - start.y) * 100}%`; };
		layer.onpointerup = (e) => {
			if (!start) return; const q = rel(e); const r = { x: Math.min(start.x, q.x), y: Math.min(start.y, q.y), w: Math.abs(q.x - start.x), h: Math.abs(q.y - start.y) };
			start = null; tmp?.remove(); tmp = null;
			if (r.w >= 0.015 && r.h >= 0.015) { rects.push({ x: +r.x.toFixed(4), y: +r.y.toFixed(4), w: +r.w.toFixed(4), h: +r.h.toFixed(4), id: uid(), ...(shape ? { e: 1 as const } : {}) }); paint(); list(); }
		};
		paint();
	};
	const lst = b.createDiv("mp-io-list");
	const list = () => {
		lst.empty();
		rects.forEach((r, k) => {
			const row = lst.createDiv("mp-io-li" + (selSet.has(k) ? " is-sel" : ""));
			const n = row.createEl("button", { cls: "mp-io-n", text: String(k + 1), attr: { type: "button", "aria-label": `Pilih kotak ${k + 1}` } }); n.onclick = () => { if (selSet.has(k)) selSet.delete(k); else selSet.add(k); paint(); list(); };
			const inp = row.createEl("input", { cls: "mp-rn-in is-sm", attr: { type: "text", placeholder: `Label kotak ${k + 1} (jawaban)` } }); inp.value = r.l ?? ""; inp.oninput = () => { r.l = inp.value.trim() || undefined; };
			if (r.g) row.createSpan({ cls: "mp-io-g", text: `grup ${r.g}` });
			const sh = row.createEl("button", { cls: "mp-rn-chip", text: r.e ? "◯" : "▭", attr: { type: "button", title: "Ganti bentuk" } }); sh.onclick = () => { if (r.e) delete r.e; else r.e = 1; paint(); list(); };
		});
	};
	grpB.onclick = () => { if (selSet.size < 2) { new Notice("Pilih minimal 2 kotak (ketuk nomornya) untuk digabung."); return; } const used = new Set(rects.map((r) => r.g).filter(Boolean)); let g = "A"; for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") if (!used.has(c)) { g = c; break; } for (const k of selSet) rects[k].g = g; selSet.clear(); paint(); list(); };
	unB.onclick = () => { const ks = selSet.size ? [...selSet] : rects.map((_, k) => k); for (const k of ks) delete rects[k].g; selSet.clear(); paint(); list(); };
	undo.onclick = () => { rects.pop(); selSet.clear(); paint(); list(); };
	const setImg = (f: Blob, name = "") => { blob = f; vaultPath = ""; ext = (name.match(/\.(png|jpe?g|gif|webp)$/i)?.[1] ?? f.type.split("/")[1] ?? "png").replace("jpeg", "jpg").toLowerCase(); url = URL.createObjectURL(f); nat = { w: 0, h: 0 }; if (!edit) rects = []; draw(); list(); };
	file.onchange = () => { const f = file.files?.[0]; if (f) setImg(f, f.name); };
	const onPaste = (e: ClipboardEvent) => { const it = [...(e.clipboardData?.items ?? [])].find((x) => x.type.startsWith("image/")); const f = it?.getAsFile(); if (f) { e.preventDefault(); setImg(f, f.name || "tempel.png"); } };
	document.addEventListener("paste", onPaste);
	const save = b.createDiv("mp-rn-prow mp-io-save");
	dsBtn(save, "Simpan", { icon: "save", variant: "primary", on: async () => {
		if (!url) { new Notice("Pilih gambar dulu."); return; }
		if (!rects.length) { new Notice("Buat minimal satu kotak."); return; }
		const id = edit?.id ?? uid();
		let img = edit?.img ?? "";
		const a = p.app.vault.adapter;
		if (vaultPath) img = vaultPath;
		else if (blob || (!edit && url.startsWith("data:"))) {
			await ensureDir(p, IMG_DIR);
			const buf = blob ? await blob.arrayBuffer() : Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0)).buffer;
			img = `${IMG_DIR}/io-${id}-${Date.now().toString(36)}.${blob ? ext : "png"}`;
			await a.writeBinary(normalizePath(img), buf);
		}
		const dz = DISEASES.find((d) => d.name.toLowerCase() === dzIn.value.trim().toLowerCase())?.id;
		const item: UserIo = { id, t: t.value.trim() || "Image occlusion", img, w: nat.w || edit?.w || 600, h: nat.h || edit?.h || 400, r: rects, ...(dz ? { dz } : {}), made: edit?.made ?? Date.now(), ...(seqCb.checked ? { seq: 1 as const } : {}), ...(oneCb.checked ? { one: 1 as const } : {}) };
		await ioSave(p, item); new Notice(`🖼️ Image occlusion disimpan (${groupsOf(item).length} kartu).`); ov.close(); onDone?.();
	} });
	draw(); list();
}

/** Bagian "Image occlusion buatanmu" (halaman Catatan RemNote & Studio Flashcard). */
export function ioSection(hub: HubView, el: HTMLElement, onPractice?: (items: UserIo[], title: string) => void) {
	dsSection(el, "Image occlusion buatanmu", { sub: "Dari berkas, vault, atau Atlas 3D — tanpa perlu RemNote" });
	const c = dsCard(el, { cls: "mp-rn-box mp-io-box" });
	const top = c.createDiv("mp-rn-prow");
	dsBtn(top, "Buka studio oklusi", { icon: "square-dashed-mouse-pointer", size: "sm", on: () => hub.navigate("moklusi") });
	const grid = c.createDiv("mp-io-grid");
	const redraw = () => { el.empty(); ioSection(hub, el, onPractice); };
	dsBtn(top, "Buat image occlusion", { icon: "plus", variant: "primary", size: "sm", on: () => openIoEditor(hub, undefined, redraw) });
	void (async () => {
		const m = await ioLoad(hub.plugin); const items = [...m.values()].sort((a, b) => (b.upd ?? b.made) - (a.upd ?? a.made));
		if (!items.length) { grid.createDiv({ cls: "mp-small mp-muted", text: "Pilih gambar (anatomi, rontgen, skema, tabel…), tarik kotak di atas label, lalu latih seperti kartu: semua label tertutup, tebak satu per satu. Dari Atlas 3D: tombol \"Jadikan image occlusion\" menutup label otomatis." }); return; }
		if (onPractice) dsBtn(top, `Latih semua (${items.reduce((a, x) => a + groupsOf(x).length, 0)} kartu)`, { icon: "play", size: "sm", on: () => onPractice(items, "Image occlusion buatanmu") });
		for (const it of items) {
			const card = grid.createDiv("mp-io-it");
			const th = card.createDiv("mp-io-th"); const im = th.createEl("img", { attr: { src: ioSrc(hub.plugin, it), alt: "", loading: "lazy" } }); im.onerror = () => im.remove();
			card.createDiv({ cls: "mp-io-t", text: it.t });
			card.createDiv({ cls: "mp-small mp-muted", text: [`${groupsOf(it).length} kartu`, it.seq ? "berurutan" : "", dzName(it.dz)].filter(Boolean).join(" · ") });
			const row = card.createDiv("mp-rn-prow");
			if (onPractice) dsBtn(row, "Latih", { icon: "play", size: "sm", variant: "soft", on: () => onPractice([it], it.t) });
			dsBtn(row, "", { icon: "pencil", size: "sm", title: "Ubah", on: () => openIoEditor(hub, it, redraw) });
			dsBtn(row, "", { icon: "trash-2", size: "sm", title: "Hapus", on: async () => { if (!await tanya(`Hapus image occlusion "${it.t}"?`)) return; await ioDelete(hub.plugin, it); redraw(); } });
		}
	})();
}
