/**
 * MedPro 5.12 — Image occlusion buatan sendiri: pilih/tempel gambar, tarik kotak di atas label, lalu latih
 * ("tutup semua, tebak satu"). Bisa dipakai tanpa RemNote. Tersimpan di vault:
 *   MedPro/RemNote/io-saya.json  + gambarnya di MedPro/RemNote/gambar/
 * Jadwal ulangannya ikut progres.json (kunci "io:<id gambar>.<id kotak>").
 */
import { Notice, normalizePath } from "obsidian";
import type { HubView } from "../hub-view";
import { isoDay } from "../kit";
import { DISEASES } from "../med-dis";
import { play } from "../sound";
import { arenaAddXp } from "../arena";
import { dsBtn, dsCard, dsSection } from "../ui/ds";
import { cardState, isDue, nextGaps, rnGrade, rnProg, rnState, RN_DIR, type Grade } from "./store";
import { overlay, setBar, RN_C } from "./ov";
import type { Occ, RnCard } from "./types";

export interface UserIo { id: string; t: string; img: string; w: number; h: number; r: Occ[]; dz?: string; made: number }
interface IoFile { v: 1; items: UserIo[] }
const IO_FILE = `${RN_DIR}/io-saya.json`;
const IMG_DIR = `${RN_DIR}/gambar`;
let IO: IoFile | null = null;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export async function ioLoad(hub: HubView): Promise<IoFile> {
	if (IO) return IO;
	try { const a = hub.plugin.app.vault.adapter; const f = normalizePath(IO_FILE); if (await a.exists(f)) { const j = JSON.parse(await a.read(f)) as IoFile; j.items ??= []; IO = j; return j; } } catch (e) { console.error(e); }
	IO = { v: 1, items: [] }; return IO;
}
async function ioSave(hub: HubView) {
	if (!IO) return; const a = hub.plugin.app.vault.adapter;
	for (const d of [RN_DIR.split("/")[0], RN_DIR]) if (!(await a.exists(d))) { try { await a.mkdir(d); } catch { /* */ } }
	await a.write(normalizePath(IO_FILE), JSON.stringify(IO));
	const st = rnState(hub) as { ioN?: number }; st.ioN = IO.items.length; hub.plugin.requestSave();
}
const src = (hub: HubView, it: UserIo) => hub.plugin.app.vault.adapter.getResourcePath(normalizePath(it.img));
const cardOf = (it: UserIo, r: Occ): RnCard => ({ id: `io:${it.id}.${r.id}`, n: -1, k: "o", z: r.id });
const dzName = (id?: string) => (id ? DISEASES.find((d) => d.id === id)?.name ?? "" : "");

/** Gambar + kotak: sasaran "?" (oranye), kotak lain abu-abu (bisa diketuk untuk mengintip). */
function ioFigure(host: HTMLElement, hub: HubView, it: UserIo, target: string, reveal: boolean, all: boolean) {
	const fig = host.createDiv("mp-rn-fig"); fig.style.maxWidth = `${Math.min(Math.max(it.w, 160), 720)}px`;
	const w = fig.createDiv("mp-rn-imgw"); w.style.aspectRatio = `${it.w} / ${it.h}`;
	const im = w.createEl("img", { attr: { src: src(hub, it), alt: it.t } }); im.onload = () => { w.style.aspectRatio = ""; };
	im.onerror = () => { w.empty(); w.style.aspectRatio = ""; w.addClass("is-err"); w.createDiv({ cls: "mp-rn-imgerr", text: "Gambar tidak ditemukan di vault (MedPro/RemNote/gambar)." }); };
	for (const r of it.r) {
		const isT = r.id === target; if (!isT && !all) continue;
		const m = w.createDiv({ cls: "mp-rn-mask " + (isT ? (reveal ? "is-ans" : "is-target") : "is-other") });
		m.style.left = `${r.x * 100}%`; m.style.top = `${r.y * 100}%`; m.style.width = `${r.w * 100}%`; m.style.height = `${r.h * 100}%`;
		if (isT && !reveal) m.createSpan({ cls: "mp-rn-mask-l", text: "?" });
		if (!isT) m.onclick = (e) => { e.stopPropagation(); m.toggleClass("is-peek", !m.hasClass("is-peek")); };
	}
}

/** Latih image occlusion buatan sendiri (jatuh tempo dulu, lalu yang baru). */
export async function openIoReview(hub: HubView, items?: UserIo[], title = "Image occlusion buatanmu") {
	const f = await ioLoad(hub); const list = items ?? f.items;
	const p = await rnProg(hub); const today = isoDay();
	const pairs = list.flatMap((it) => it.r.map((r) => ({ it, r, c: cardOf(it, r) })));
	if (!pairs.length) { new Notice("Belum ada image occlusion — buat dulu dari halaman Catatan RemNote."); return; }
	const due = pairs.filter((x) => isDue(x.c, p, today)); const fresh = pairs.filter((x) => cardState(x.c, p).fresh);
	const rest = pairs.filter((x) => !isDue(x.c, p, today) && !cardState(x.c, p).fresh);
	const deck = (items ? [...due, ...fresh, ...rest] : [...due, ...fresh]).slice(0, 40);
	if (!deck.length) { new Notice("Semua image occlusion sudah diulang — kembali lagi nanti 🎉"); return; }
	const ov = overlay(hub, title, "Tutup semua, tebak satu · ulangan berjarak", "🖼️");
	let i = 0, xp = 0; const all = rnState(hub).ioAll;
	const show = () => {
		ov.body.empty(); ov.key(null); setBar(ov, i / deck.length); ov.score.setText(`${Math.min(i + 1, deck.length)}/${deck.length}`);
		if (i >= deck.length) { setBar(ov, 1); const r = ov.body.createDiv("mp-ar-res"); r.createDiv({ cls: "mp-ar-big", text: `${deck.length} kotak` }); r.createDiv({ cls: "mp-ar-small", text: "Selesai — jadwal ulangannya sudah diatur." }); if (xp) { arenaAddXp(hub, xp); r.createDiv({ cls: "mp-ar-xpg", text: `+${xp} XP` }); } const a = r.createDiv("mp-ar-act"); const cl = a.createEl("button", { cls: "mp-ar-btn is-primary", text: "Selesai" }); cl.onclick = () => ov.close(); play("victory"); return; }
		const { it, r, c } = deck[i]; const s = cardState(c, p);
		const card = ov.body.createDiv("mp-rn-card");
		const tg = card.createDiv("mp-rn-ctag"); tg.createSpan({ text: "Image occlusion" }); tg.createSpan({ text: s.fresh ? "kotak baru" : `kotak ${s.b + 1}` });
		card.createDiv({ cls: "mp-rn-cctx", text: [it.t, dzName(it.dz)].filter(Boolean).join(" · ") });
		const face = card.createDiv("mp-rn-face"); ioFigure(face, hub, it, r.id, false, all);
		const act = ov.body.createDiv("mp-rn-act");
		const rev = () => {
			face.empty(); ioFigure(face, hub, it, r.id, true, all); act.empty(); play("flip");
			if (r.l) face.createDiv({ cls: "mp-rn-ca", text: r.l });
			const g = nextGaps(c, p);
			for (const [k, l, cls] of [[0, "😵 Lupa", "is-bad"], [1, "🤔 Ragu", "is-mid"], [2, "😎 Ingat", "is-good"]] as [Grade, string, string][]) { const b = act.createEl("button", { cls: "mp-ar-rb " + cls }); b.createSpan({ text: l }); b.createSpan({ cls: "mp-rn-gap", text: g[k] === 1 ? "besok" : `${g[k]} hr` }); b.onclick = () => grade(k); }
			ov.key((e) => { if (["1", "2", "3"].includes(e.key)) { e.preventDefault(); grade((parseInt(e.key, 10) - 1) as Grade); } });
		};
		const grade = (k: Grade) => { rnGrade(hub, p, c, k); xp += k === 2 ? 6 : 4; play(k === 2 ? "coin" : "click"); i++; show(); };
		dsBtn(act, "Tampilkan jawaban", { icon: "eye", variant: "primary", block: true, on: rev });
		ov.key((e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); rev(); } });
	};
	show();
}

/** Editor: pilih/tempel gambar, tarik kotak di atas label yang ingin dihafal. */
export function openIoEditor(hub: HubView, edit?: UserIo, onDone?: () => void) {
	const ov = overlay(hub, edit ? "Ubah image occlusion" : "Buat image occlusion", "Tarik kotak di atas label yang ingin dihafal", "✏️", { sticky: true, onClose: () => document.removeEventListener("paste", onPaste) });
	const b = ov.body; b.addClass("mp-io-ed");
	const t = b.createEl("input", { cls: "mp-rn-in", attr: { type: "text", placeholder: "Judul (mis. Anatomi telinga tengah)", "aria-label": "Judul" } }); t.value = edit?.t ?? "";
	const dzIn = b.createEl("input", { cls: "mp-rn-in", attr: { type: "text", placeholder: "Tautkan ke penyakit (opsional)", list: "mp-io-dz", "aria-label": "Penyakit terkait" } }); dzIn.value = dzName(edit?.dz);
	const dl = b.createEl("datalist", { attr: { id: "mp-io-dz" } }); for (const d of DISEASES) dl.createEl("option", { attr: { value: d.name } });
	const pick = b.createDiv("mp-rn-prow");
	const file = pick.createEl("input", { attr: { type: "file", accept: "image/*" } }); file.style.display = "none";
	dsBtn(pick, edit ? "Ganti gambar" : "Pilih gambar", { icon: "image-plus", size: "sm", on: () => file.click() });
	pick.createSpan({ cls: "mp-small mp-muted", text: "atau tempel gambar (Ctrl/⌘+V)" });
	const stage = b.createDiv("mp-io-stage");
	const hint = b.createDiv({ cls: "mp-small mp-muted", text: "Tarik untuk membuat kotak. Ketuk × untuk menghapus kotak. Label (opsional) muncul saat jawaban dibuka." });
	const tools = b.createDiv("mp-rn-prow");
	let rects: Occ[] = edit ? edit.r.map((r) => ({ ...r })) : [];
	let blob: Blob | null = null; let ext = "png"; let url = edit ? hub.plugin.app.vault.adapter.getResourcePath(normalizePath(edit.img)) : ""; let nat = { w: edit?.w ?? 0, h: edit?.h ?? 0 };
	const draw = () => {
		stage.empty(); if (!url) { stage.createDiv({ cls: "mp-io-empty", text: "Belum ada gambar" }); return; }
		const w = stage.createDiv("mp-rn-imgw mp-io-w");
		const im = w.createEl("img", { attr: { src: url, alt: "" } }); im.draggable = false;
		im.onload = () => { if (!nat.w || blob) nat = { w: im.naturalWidth, h: im.naturalHeight }; };
		const layer = w.createDiv("mp-io-layer");
		const paint = () => {
			layer.empty();
			rects.forEach((r, k) => {
				const m = layer.createDiv("mp-rn-mask is-target mp-io-r");
				m.style.left = `${r.x * 100}%`; m.style.top = `${r.y * 100}%`; m.style.width = `${r.w * 100}%`; m.style.height = `${r.h * 100}%`;
				m.createSpan({ cls: "mp-rn-mask-l", text: String(k + 1) });
				const x = m.createEl("button", { cls: "mp-io-x", text: "×", attr: { type: "button", "aria-label": `Hapus kotak ${k + 1}` } });
				x.onpointerdown = (e) => e.stopPropagation();
				x.onclick = (e) => { e.stopPropagation(); rects.splice(k, 1); paint(); list(); };
			});
		};
		let start: { x: number; y: number } | null = null; let tmp: HTMLElement | null = null;
		const rel = (e: PointerEvent) => { const bb = layer.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - bb.left) / bb.width)), y: Math.min(1, Math.max(0, (e.clientY - bb.top) / bb.height)) }; };
		layer.onpointerdown = (e) => { start = rel(e); layer.setPointerCapture(e.pointerId); tmp = layer.createDiv("mp-rn-mask is-other mp-io-tmp"); e.preventDefault(); };
		layer.onpointermove = (e) => { if (!start || !tmp) return; const q = rel(e); tmp.style.left = `${Math.min(start.x, q.x) * 100}%`; tmp.style.top = `${Math.min(start.y, q.y) * 100}%`; tmp.style.width = `${Math.abs(q.x - start.x) * 100}%`; tmp.style.height = `${Math.abs(q.y - start.y) * 100}%`; };
		layer.onpointerup = (e) => {
			if (!start) return; const q = rel(e); const r = { x: Math.min(start.x, q.x), y: Math.min(start.y, q.y), w: Math.abs(q.x - start.x), h: Math.abs(q.y - start.y) };
			start = null; tmp?.remove(); tmp = null;
			if (r.w >= 0.015 && r.h >= 0.015) { rects.push({ x: +r.x.toFixed(4), y: +r.y.toFixed(4), w: +r.w.toFixed(4), h: +r.h.toFixed(4), id: uid() }); paint(); list(); }
		};
		paint();
	};
	const lst = b.createDiv("mp-io-list");
	const list = () => {
		lst.empty();
		rects.forEach((r, k) => { const row = lst.createDiv("mp-io-li"); row.createSpan({ cls: "mp-io-n", text: String(k + 1) }); const inp = row.createEl("input", { cls: "mp-rn-in is-sm", attr: { type: "text", placeholder: `Label kotak ${k + 1} (opsional)` } }); inp.value = r.l ?? ""; inp.oninput = () => { r.l = inp.value.trim() || undefined; }; });
	};
	const setImg = (f: Blob, name = "") => { blob = f; ext = (name.match(/\.(png|jpe?g|gif|webp)$/i)?.[1] ?? f.type.split("/")[1] ?? "png").replace("jpeg", "jpg").toLowerCase(); url = URL.createObjectURL(f); nat = { w: 0, h: 0 }; if (!edit) rects = []; draw(); list(); };
	file.onchange = () => { const f = file.files?.[0]; if (f) setImg(f, f.name); };
	const onPaste = (e: ClipboardEvent) => { const it = [...(e.clipboardData?.items ?? [])].find((x) => x.type.startsWith("image/")); const f = it?.getAsFile(); if (f) { e.preventDefault(); setImg(f, f.name || "tempel.png"); } };
	document.addEventListener("paste", onPaste);
	dsBtn(tools, "Urungkan kotak", { icon: "undo-2", size: "sm", on: () => { rects.pop(); draw(); list(); } });
	dsBtn(tools, "Simpan", { icon: "save", variant: "primary", size: "sm", on: async () => {
		if (!url) { new Notice("Pilih gambar dulu."); return; }
		if (!rects.length) { new Notice("Buat minimal satu kotak."); return; }
		const f = await ioLoad(hub); const id = edit?.id ?? uid();
		let img = edit?.img ?? "";
		if (blob) {
			const a = hub.plugin.app.vault.adapter;
			for (const d of [RN_DIR.split("/")[0], RN_DIR, IMG_DIR]) if (!(await a.exists(d))) { try { await a.mkdir(d); } catch { /* */ } }
			img = `${IMG_DIR}/io-${id}-${Date.now().toString(36)}.${ext}`;
			await a.writeBinary(normalizePath(img), await blob.arrayBuffer());
		}
		const dz = DISEASES.find((d) => d.name.toLowerCase() === dzIn.value.trim().toLowerCase())?.id;
		const item: UserIo = { id, t: t.value.trim() || "Image occlusion", img, w: nat.w || edit?.w || 600, h: nat.h || edit?.h || 400, r: rects, ...(dz ? { dz } : {}), made: edit?.made ?? Date.now() };
		const at = f.items.findIndex((x) => x.id === id); if (at >= 0) f.items[at] = item; else f.items.unshift(item);
		await ioSave(hub); new Notice(`🖼️ Image occlusion disimpan (${rects.length} kotak).`); ov.close(); onDone?.();
	} });
	void hint; void RN_C;
	draw(); list();
}

/** Bagian "Image occlusion buatanmu" di halaman Catatan RemNote. */
export function ioSection(hub: HubView, el: HTMLElement) {
	dsSection(el, "Image occlusion buatanmu", { sub: "Dari gambar apa saja — tanpa perlu RemNote" });
	const c = dsCard(el, { cls: "mp-rn-box mp-io-box" });
	const top = c.createDiv("mp-rn-prow");
	const grid = c.createDiv("mp-io-grid");
	const redraw = () => { el.empty(); ioSection(hub, el); };
	dsBtn(top, "Buat image occlusion", { icon: "plus", variant: "primary", size: "sm", on: () => openIoEditor(hub, undefined, redraw) });
	void (async () => {
		const f = await ioLoad(hub);
		if (!f.items.length) { grid.createDiv({ cls: "mp-small mp-muted", text: "Pilih gambar (anatomi, rontgen, skema, tabel…), tarik kotak di atas label, lalu latih seperti kartu: semua label tertutup, tebak satu per satu." }); return; }
		dsBtn(top, `Latih semua (${f.items.reduce((a, x) => a + x.r.length, 0)} kotak)`, { icon: "play", size: "sm", on: () => void openIoReview(hub) });
		for (const it of f.items) {
			const card = grid.createDiv("mp-io-it");
			const th = card.createDiv("mp-io-th"); const im = th.createEl("img", { attr: { src: src(hub, it), alt: "", loading: "lazy" } }); im.onerror = () => im.remove();
			card.createDiv({ cls: "mp-io-t", text: it.t });
			card.createDiv({ cls: "mp-small mp-muted", text: [`${it.r.length} kotak`, dzName(it.dz)].filter(Boolean).join(" · ") });
			const row = card.createDiv("mp-rn-prow");
			dsBtn(row, "Latih", { icon: "play", size: "sm", variant: "soft", on: () => void openIoReview(hub, [it], it.t) });
			dsBtn(row, "", { icon: "pencil", size: "sm", title: "Ubah", on: () => openIoEditor(hub, it, redraw) });
			dsBtn(row, "", { icon: "trash-2", size: "sm", title: "Hapus", on: async () => { if (!window.confirm(`Hapus image occlusion "${it.t}"?`)) return; const ff = await ioLoad(hub); ff.items = ff.items.filter((x) => x.id !== it.id); await ioSave(hub); try { const a = hub.plugin.app.vault.adapter; if (await a.exists(normalizePath(it.img))) await a.remove(normalizePath(it.img)); } catch { /* */ } redraw(); } });
		}
	})();
}
/** Tombol kecil di panel latihan (bila ada IO buatan sendiri). */
export function ioPracticeBtn(hub: HubView, row: HTMLElement) {
	const n = (rnState(hub) as { ioN?: number }).ioN ?? 0; if (!n) return;
	dsBtn(row, `Image occlusion buatanmu (${n})`, { icon: "image", size: "sm", on: () => void openIoReview(hub) });
}
