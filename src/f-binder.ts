/**
 * MedPro 1.3 — Mode baca "binder" dua halaman: materi penyakit, pemeriksaan fisik, atau catatan Markdown vault
 * dipaginasi menjadi buku terbuka (dua halaman berdampingan di layar lebar, satu halaman di HP) dengan animasi
 * balik halaman melengkung. Di meja sekitarnya: kliping kertas (tautan/backlink/obat/PF terkait), polaroid gambar,
 * dan catatan tempel berwarna — bisa digeser dan diketuk untuk diperbesar.
 */
import { MarkdownRenderer, Notice, TFile, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { diseaseById, LEVELS } from "./med-dis";
import { SKDI_SYS } from "./med-skdi";
import { sysColor } from "./med-ui";
import { PFM } from "./med-pf-skdi";
import { allDrugs, openDrug } from "./medis";
import { openPfMat } from "./med-pfui";
import { PF } from "./med-pf";
import { esc, store, uid } from "./kit";
import { diseaseSpeech, speak } from "./f-tts";
import { play } from "./sound";

export type BSrc = { kind: "dz"; id: string } | { kind: "note"; path: string } | { kind: "pf"; id: string };
interface Sticky { id: string; text: string; color: string; x: number; y: number; r: number }
interface Clip { id: string; kind: "clip" | "photo" | "link"; title: string; text?: string; img?: string; open?: () => void; x: number; y: number; r: number }
const bs = (hub: HubView) => store<{ sticky: Record<string, Sticky[]>; pos: Record<string, Record<string, [number, number]>>; last: Record<string, number>; single: boolean }>(hub, "binder", () => ({ sticky: {}, pos: {}, last: {}, single: false }));
const B = { src: null as BSrc | null, spread: 0, pages: [] as string[], key: "", title: "", color: "#0d9488", busy: false, zoom: null as null | { html: string; actions: [string, () => void][] } };
const keyOf = (s: BSrc) => (s.kind === "note" ? `note:${s.path}` : `${s.kind}:${s.id}`);
export function openBinder(hub: HubView, src: BSrc) { B.src = src; B.key = keyOf(src); B.spread = bs(hub).last[B.key] ?? 0; B.pages = []; hub.navigate("mbinder" as never); }
const STK = ["#fff176", "#ffab91", "#a5d6a7", "#90caf9", "#f48fb1", "#ce93d8"];

// ------------------------------------------------------------------ isi
function li(xs?: string[]) { return xs?.length ? `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""; }
function sec(t: string, xs?: string[]) { return xs?.length ? `<h2>${esc(t)}</h2>${li(xs)}` : ""; }
function dzHtml(id: string): { title: string; color: string; html: string; plain: string } | null {
	const d = diseaseById(id); if (!d) return null;
	const sys = SKDI_SYS.find((s) => s.id === d.sys); const lv = LEVELS[d.lvl.startsWith("4") ? "4" : d.lvl];
	const html = `<div class="mp-bd-cover"><div class="mp-bd-kick">${esc(sys?.icon ?? "")} ${esc(sys?.name ?? "")}</div><h1>${esc(d.name)}</h1>${d.en ? `<div class="mp-bd-en">${esc(d.en)}</div>` : ""}<div class="mp-bd-tags">${d.icd ? `<span>ICD-10 ${esc(d.icd)}</span>` : ""}<span style="--tc:${lv?.color ?? "#64748b"}">${esc(lv?.label ?? d.lvl)} · ${esc(lv?.short ?? "")}</span></div></div>`
		+ `<h2>Definisi</h2><p class="mp-bd-lead">${esc(d.def)}</p>` + sec("Epidemiologi", d.epi) + sec("Etiologi & faktor risiko", d.etio) + sec("Klasifikasi", d.klas) + sec("Patofisiologi", d.pato) + sec("Gambaran klinis", d.klinis) + sec("Subtipe", d.sub)
		+ sec("Diagnosis", d.dx) + sec("Temuan pemeriksaan fisik", d.pf) + sec("Laboratorium & penunjang", d.lab) + sec("Diagnosis banding", d.ddx) + sec("Terapi farmakologi", d.farm) + sec("Terapi nonfarmakologi", d.non) + sec("Edukasi", d.edu) + sec("Komplikasi", d.komp) + sec("Kriteria rujukan", d.rujuk)
		+ (d.rx.length ? `<h2>Contoh resep</h2>${d.rx.map((r) => `<div class="mp-bd-rx"><b>${esc(r.label)}</b>${r.items.map((i) => `<div>R/ ${esc(i.r)}<br><i>${esc(i.s)}</i></div>`).join("")}</div>`).join("")}` : "") + sec("Sumber", d.src);
	return { title: d.name, color: sysColor(d.sys), html, plain: diseaseSpeech(d) };
}
function pfHtml(id: string): { title: string; color: string; html: string; plain: string } | null {
	const x = PFM.find((p) => p.id === id) as unknown as Record<string, unknown> & { name: string; goal: string }; if (!x) return null;
	const arr = (k: string) => (Array.isArray(x[k]) ? (x[k] as unknown[]).map((v) => (Array.isArray(v) ? v.filter(Boolean).join(" — ") : String(v))) : []);
	const html = `<div class="mp-bd-cover"><div class="mp-bd-kick">🩺 Pemeriksaan fisik</div><h1>${esc(x.name)}</h1><p>${esc(x.goal)}</p></div>` + sec("Alat", arr("tools")) + sec("Persiapan", arr("prep")) + sec("Langkah", arr("steps")) + sec("Interpretasi", arr("interp")) + sec("Temuan abnormal", arr("abn")) + sec("Mutiara klinis", arr("pearls"));
	return { title: x.name, color: "#db2777", html, plain: `${x.name}. ${x.goal}. ${arr("steps").join(". ")}` };
}
async function noteHtml(hub: HubView, path: string): Promise<{ title: string; color: string; html: string; plain: string } | null> {
	const f = hub.plugin.app.vault.getAbstractFileByPath(path); if (!(f instanceof TFile)) return null;
	const src = await hub.plugin.app.vault.cachedRead(f);
	const body = src.replace(/^---[\s\S]*?---\s*/, "");
	const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(src)?.[1] ?? "";
	const color = /spine_color:\s*["']?(#?[0-9a-fA-F]{3,8})/.exec(fm)?.[1] ?? "#0f766e";
	const tmp = document.createElement("div");
	try { await MarkdownRenderer.render(hub.plugin.app, body, tmp, path, hub); } catch { tmp.textContent = body; }
	return { title: f.basename, color: color.startsWith("#") ? color : "#" + color, html: `<div class="mp-bd-cover is-note"><div class="mp-bd-kick">📄 ${esc(f.parent?.path && f.parent.path !== "/" ? f.parent.path : "Vault")}</div><h1>${esc(f.basename)}</h1></div>` + tmp.innerHTML, plain: tmp.textContent ?? body };
}

// ------------------------------------------------------------------ paginasi
function paginate(html: string, w: number, h: number): string[] {
	const meas = document.body.createDiv("mp-bd-meas mp-bd-flow"); meas.style.width = `${w}px`;
	const src = document.createElement("div"); src.innerHTML = html;
	const pages: string[] = []; let cur = meas.createDiv("mp-bd-mpage");
	const flush = () => { if (cur.childNodes.length) pages.push(cur.innerHTML); cur.remove(); cur = meas.createDiv("mp-bd-mpage"); };
	const blocks = [...src.childNodes].filter((n) => n.nodeType === 1 || (n.textContent ?? "").trim());
	for (let i = 0; i < blocks.length; i++) {
		const n = blocks[i];
		const node = n.nodeType === 1 ? n : (() => { const p = document.createElement("p"); p.textContent = n.textContent; return p; })();
		cur.appendChild(node);
		if (cur.scrollHeight <= h) {
			// jangan biarkan judul sendirian di dasar halaman
			if ((node as HTMLElement).tagName === "H2" && cur.scrollHeight > h * 0.86) { cur.removeChild(node); flush(); cur.appendChild(node); }
			continue;
		}
		const el = node as HTMLElement;
		if ((el.tagName === "UL" || el.tagName === "OL") && el.children.length > 1) {
			cur.removeChild(el);
			const items = [...el.children];
			let part = el.cloneNode(false) as HTMLElement; cur.appendChild(part);
			for (const it of items) { part.appendChild(it); if (cur.scrollHeight > h && part.children.length > 1) { part.removeChild(it); flush(); part = el.cloneNode(false) as HTMLElement; cur.appendChild(part); part.appendChild(it); } }
		} else if (el.tagName === "P" && (el.textContent ?? "").length > 400 && !el.querySelector("img")) {
			cur.removeChild(el);
			const words = (el.textContent ?? "").split(" "); let p = document.createElement("p"); cur.appendChild(p);
			for (const wd of words) { p.textContent = (p.textContent ? p.textContent + " " : "") + wd; if (cur.scrollHeight > h && (p.textContent ?? "").includes(" ")) { p.textContent = (p.textContent ?? "").slice(0, -(wd.length + 1)); flush(); p = document.createElement("p"); cur.appendChild(p); p.textContent = wd; } }
		} else if (cur.childNodes.length > 1) { cur.removeChild(el); flush(); cur.appendChild(el); }
	}
	flush(); meas.remove();
	return pages.length ? pages : ["<p>(kosong)</p>"];
}

// ------------------------------------------------------------------ meja: kliping & catatan tempel
function clipsFor(hub: HubView, src: BSrc): Omit<Clip, "x" | "y" | "r">[] {
	const out: Omit<Clip, "x" | "y" | "r">[] = [];
	if (src.kind === "dz") {
		const d = diseaseById(src.id); if (!d) return out;
		const drugs = allDrugs(hub.plugin);
		for (const id of [...new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter(Boolean) as string[])])].slice(0, 5)) { const dr = drugs.find((x) => x.id === id); if (dr) out.push({ id: "drug:" + id, kind: "clip", title: `💊 ${dr.name}`, text: (dr as unknown as { ind?: string[] }).ind?.slice(0, 2).join(" · ") ?? "Database obat", open: () => openDrug(hub, id) }); }
		for (const pid of d.pfMod.slice(0, 2)) { const m = PF.find((x) => x.id === pid); if (m) out.push({ id: "pf:" + pid, kind: "link", title: `${m.icon} PF ${m.name}`, text: m.intro.slice(0, 110), open: () => openPfMat(hub, PFM.find((x) => x.g === pid)?.id ?? pid) }); }
		if (d.ddx.length) out.push({ id: "ddx", kind: "clip", title: "🧭 Diagnosis banding", text: d.ddx.slice(0, 5).join(" · ") });
		if (d.rujuk?.length) out.push({ id: "rujuk", kind: "clip", title: "🚑 Rujuk bila", text: d.rujuk.slice(0, 3).join(" · ") });
	} else if (src.kind === "note") {
		const app = hub.plugin.app; const mc = app.metadataCache as unknown as { resolvedLinks?: Record<string, Record<string, number>>; getFileCache: (f: TFile) => { embeds?: { link: string }[] } | null; getFirstLinkpathDest?: (l: string, from: string) => TFile | null };
		const rl = mc.resolvedLinks ?? {};
		const outL = Object.keys(rl[src.path] ?? {}).filter((p) => p.endsWith(".md")).slice(0, 4);
		const back = Object.keys(rl).filter((p) => rl[p]?.[src.path]).slice(0, 4);
		for (const p of outL) out.push({ id: "out:" + p, kind: "link", title: `↗ ${p.split("/").pop()!.replace(/\.md$/, "")}`, text: "Tautan dari catatan ini", open: () => openBinder(hub, { kind: "note", path: p }) });
		for (const p of back) out.push({ id: "back:" + p, kind: "clip", title: `↩ ${p.split("/").pop()!.replace(/\.md$/, "")}`, text: "Backlink — menyebut catatan ini", open: () => openBinder(hub, { kind: "note", path: p }) });
		const f = app.vault.getAbstractFileByPath(src.path);
		if (f instanceof TFile) for (const e of (mc.getFileCache(f)?.embeds ?? []).slice(0, 3)) { const t = mc.getFirstLinkpathDest?.(e.link, src.path); if (t && /\.(png|jpe?g|gif|webp|svg)$/i.test(t.path)) out.push({ id: "img:" + t.path, kind: "photo", title: t.basename, img: app.vault.getResourcePath(t) }); }
	} else {
		const p = PFM.find((x) => x.id === src.id); if (p) out.push({ id: "pfgo", kind: "link", title: "🩺 Buka materi lengkap & OSCE", text: p.name, open: () => openPfMat(hub, p.id) });
	}
	return out;
}
function zoom(hub: HubView, html: string, actions: [string, () => void][] = []) { B.zoom = { html, actions }; drawZoom(hub); }
function drawZoom(hub: HubView) {
	document.querySelectorAll(".mp-bd-zoom").forEach((x) => x.remove());
	if (!B.zoom) return;
	const host = hub.contentEl.querySelector(".mp-shell") ?? hub.contentEl;
	const o = (host as HTMLElement).createDiv("mp-bd-zoom");
	const card = o.createDiv("mp-bd-zoom-card"); card.innerHTML = B.zoom.html;
	const act = card.createDiv("mp-bd-zoom-act");
	for (const [l, fn] of B.zoom.actions) { const b = act.createEl("button", { cls: "mp-bd-zbtn", text: l }); b.onclick = (e) => { e.stopPropagation(); B.zoom = null; o.remove(); fn(); }; }
	const c = act.createEl("button", { cls: "mp-bd-zbtn is-ghost", text: "Tutup" }); c.onclick = () => { B.zoom = null; o.remove(); };
	o.onclick = (e) => { if (e.target === o) { B.zoom = null; o.remove(); } };
}
function draggable(el: HTMLElement, onTap: () => void, onMove: (x: number, y: number) => void) {
	let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, id = -1;
	el.onpointerdown = (e) => { if ((e.target as HTMLElement).closest("button, textarea")) return; id = e.pointerId; el.setPointerCapture(id); sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop; moved = false; el.addClass("is-drag"); };
	el.onpointermove = (e) => { if (e.pointerId !== id) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; if (moved) { el.style.left = `${ox + dx}px`; el.style.top = `${oy + dy}px`; } };
	el.onpointerup = (e) => { if (e.pointerId !== id) return; el.releasePointerCapture(id); id = -1; el.removeClass("is-drag"); if (moved) onMove(el.offsetLeft, el.offsetTop); else onTap(); };
}

// ------------------------------------------------------------------ render
export function renderBinder(hub: HubView, el: HTMLElement) {
	el.addClass("mp-bd-page");
	if (!B.src) {
		const e = el.createDiv("mp-rx4-empty mp-bd-empty");
		e.createDiv({ cls: "mp-rx4-emi", text: "📚" });
		e.createDiv({ cls: "mp-rx4-emt", text: "Mode baca buku" });
		e.createDiv({ cls: "mp-rx4-ems", text: "Pilih materi penyakit, obat, atau catatan dari Rak buku untuk dibaca seperti buku — halaman demi halaman, tanpa gangguan." });
		const r = e.createDiv("mp-in-arow"); r.style.justifyContent = "center";
		const b = r.createEl("button", { cls: "mp-k-btn is-primary", text: "📚 Buka Rak buku" }); b.onclick = () => hub.navigate("mrak");
		const b2 = r.createEl("button", { cls: "mp-k-btn", text: "🩺 Pilih penyakit" }); b2.onclick = () => hub.navigate("medpenyakit");
		return;
	}
	const S = bs(hub);
	const narrow = (hub.contentEl.clientWidth || window.innerWidth) < 820 || S.single;
	const top = el.createDiv("mp-bd-top");
	const back = top.createEl("button", { cls: "mp-bd-tbtn", attr: { "aria-label": "Kembali" } }); setIcon(back, "arrow-left"); back.onclick = () => hub.back();
	const tt = top.createDiv("mp-bd-ttl"); tt.setText(B.title || "Memuat…");
	const ind = top.createDiv("mp-bd-ind");
	const mk = (icon: string, label: string, fn: () => void, cls = "") => { const b = top.createEl("button", { cls: "mp-bd-tbtn " + cls, attr: { "aria-label": label, title: label } }); setIcon(b, icon); b.onclick = fn; return b; };
	const desk = el.createDiv("mp-bd-desk");
	const book = desk.createDiv("mp-bd-book" + (narrow ? " is-single" : ""));
	const W = Math.min(narrow ? (hub.contentEl.clientWidth || 380) - 40 : 470, 520); const H = narrow ? Math.max(420, Math.min(640, window.innerHeight - 250)) : 620;
	book.style.setProperty("--pw", `${W}px`); book.style.setProperty("--ph", `${H}px`);
	const load = async () => {
		const src = B.src!;
		const data = src.kind === "dz" ? dzHtml(src.id) : src.kind === "pf" ? pfHtml(src.id) : await noteHtml(hub, src.path);
		if (!data) { book.setText("Materi tidak ditemukan."); return; }
		B.title = data.title; B.color = data.color; tt.setText(data.title); book.style.setProperty("--c", data.color);
		B.pages = paginate(data.html, W - 64, H - 86);
		const per = narrow ? 1 : 2; const max = Math.max(0, Math.ceil(B.pages.length / per) - 1); B.spread = Math.min(B.spread, max);
		mk("chevron-left", "Halaman sebelumnya", () => flip(-1));
		mk("chevron-right", "Halaman berikutnya", () => flip(1));
		mk("volume-2", "Dengarkan", () => speak(data.title, data.plain, hub.contentEl.querySelector(".mp-shell") as HTMLElement ?? hub.contentEl));
		mk("sticky-note", "Catatan tempel baru", () => { const list = (S.sticky[B.key] ??= []); const nClip = clipsFor(hub, B.src!).length; const dw0 = desk.clientWidth || 900; const below = narrow || (dw0 - W * 2 - 30) / 2 < 205 ? Math.ceil(nClip / Math.max(2, Math.floor((dw0 - 20) / 215))) * 165 : 0; list.push({ id: uid(), text: "", color: STK[list.length % STK.length], x: 20 + (list.length % 4) * 190, y: H + 50 + below + Math.floor(list.length / 4) * 40, r: ((list.length % 5) - 2) * 2 }); hub.plugin.requestSave(); drawDesk(); });
		mk(narrow ? "book-open" : "file", narrow ? "Dua halaman" : "Satu halaman", () => { S.single = !S.single; hub.plugin.requestSave(); hub.renderPage(); });
		if (src.kind === "note") mk("pencil", "Buka di editor Obsidian", () => void hub.plugin.app.workspace.openLinkText(src.path, "", false));
		draw(); drawDesk();
	};
	const pageEl = (host: HTMLElement, i: number, side: "l" | "r" | "s") => {
		const p = host.createDiv("mp-bd-pg is-" + side);
		if (i < B.pages.length) { const inner = p.createDiv("mp-bd-pin mp-bd-flow"); inner.innerHTML = B.pages[i]; p.createDiv({ cls: "mp-bd-num", text: String(i + 1) }); }
		else p.addClass("is-blank");
		return p;
	};
	const draw = () => {
		book.empty();
		const per = narrow ? 1 : 2; const total = Math.ceil(B.pages.length / per);
		ind.setText(`${B.spread + 1}/${total}`);
		if (narrow) pageEl(book, B.spread, "s");
		else { pageEl(book, B.spread * 2, "l"); book.createDiv("mp-bd-rings"); pageEl(book, B.spread * 2 + 1, "r"); }
		S.last[B.key] = B.spread; hub.plugin.requestSave();
		book.querySelectorAll<HTMLAnchorElement>("a.internal-link").forEach((a) => a.onclick = (e) => { e.preventDefault(); const href = a.getAttribute("data-href") ?? a.getAttribute("href") ?? ""; const t = (hub.plugin.app.metadataCache as unknown as { getFirstLinkpathDest?: (l: string, f: string) => TFile | null }).getFirstLinkpathDest?.(href, B.src?.kind === "note" ? B.src.path : ""); if (t) openBinder(hub, { kind: "note", path: t.path }); else new Notice("Catatan tidak ditemukan"); });
		book.querySelectorAll<HTMLImageElement>(".mp-bd-pin img").forEach((im) => im.onclick = () => zoom(hub, `<img src="${im.src}" class="mp-bd-zimg">`));
	};
	const flip = (dir: 1 | -1) => {
		if (B.busy) return;
		const per = narrow ? 1 : 2; const total = Math.ceil(B.pages.length / per);
		const nx = B.spread + dir; if (nx < 0 || nx >= total) { book.addClass("is-bump"); window.setTimeout(() => book.removeClass("is-bump"), 300); return; }
		B.busy = true; play("flip");
		const leaf = book.createDiv("mp-bd-leaf is-" + (dir > 0 ? "next" : "prev") + (narrow ? " is-single" : ""));
		const front = leaf.createDiv("mp-bd-face is-front"), backF = leaf.createDiv("mp-bd-face is-back");
		const fill = (host: HTMLElement, i: number) => { if (i >= 0 && i < B.pages.length) { const inner = host.createDiv("mp-bd-pin mp-bd-flow"); inner.innerHTML = B.pages[i]; host.createDiv({ cls: "mp-bd-num", text: String(i + 1) }); } };
		if (narrow) { fill(front, dir > 0 ? B.spread : nx); const under = book.querySelector(".mp-bd-pg") as HTMLElement; if (dir > 0) { under.empty(); fill(under, nx); } else { leaf.addClass("is-rev"); } }
		else if (dir > 0) { fill(front, B.spread * 2 + 1); fill(backF, nx * 2); const r = book.querySelector(".mp-bd-pg.is-r") as HTMLElement; r.empty(); fill(r, nx * 2 + 1); }
		else { fill(front, B.spread * 2); fill(backF, nx * 2 + 1); const l = book.querySelector(".mp-bd-pg.is-l") as HTMLElement; l.empty(); fill(l, nx * 2); }
		window.setTimeout(() => { B.spread = nx; B.busy = false; draw(); }, 680);
	};
	// geser (swipe) & keyboard
	let sx = 0; book.onpointerdown = (e) => { sx = e.clientX; }; book.onpointerup = (e) => { const dx = e.clientX - sx; if (Math.abs(dx) > 60) flip(dx < 0 ? 1 : -1); };
	el.tabIndex = 0; el.onkeydown = (e) => { if (e.key === "ArrowRight") flip(1); if (e.key === "ArrowLeft") flip(-1); };
	const drawDesk = () => {
		desk.querySelectorAll(".mp-bd-item").forEach((x) => x.remove());
		const pos = (S.pos[B.key] ??= {});
		const dw = desk.clientWidth || (narrow ? W + 40 : 1100); const bookW = narrow ? W : W * 2 + 30; const bookL = (dw - bookW) / 2;
		const clips = clipsFor(hub, B.src!);
		const sides = !narrow && bookL >= 205; const cols = Math.max(2, Math.floor((dw - 20) / 215));
		clips.forEach((c, i) => {
			const def: [number, number] = sides ? (i % 2 === 0 ? [Math.max(4, bookL - 210), 30 + Math.floor(i / 2) * 170] : [Math.min(dw - 210, bookL + bookW + 16), 50 + Math.floor(i / 2) * 170]) : [10 + (i % cols) * ((dw - 20) / cols), H + 60 + Math.floor(i / cols) * 165];
			const [x, y] = pos[c.id] ?? def;
			const it = desk.createDiv("mp-bd-item mp-bd-" + c.kind); it.style.left = `${x}px`; it.style.top = `${y}px`; it.style.setProperty("--r", `${((i * 37) % 9) - 4}deg`);
			if (c.kind === "photo") { it.createEl("img", { attr: { src: c.img!, alt: c.title } }); it.createDiv({ cls: "mp-bd-cap", text: c.title }); }
			else { it.createDiv({ cls: "mp-bd-ct", text: c.title }); if (c.text) it.createDiv({ cls: "mp-bd-cx", text: c.text }); }
			draggable(it, () => zoom(hub, c.kind === "photo" ? `<img src="${c.img}" class="mp-bd-zimg"><div class="mp-bd-cap">${esc(c.title)}</div>` : `<div class="mp-bd-zclip"><h3>${esc(c.title)}</h3><p>${esc(c.text ?? "")}</p></div>`, c.open ? [["Buka", c.open]] : []), (nx, ny) => { pos[c.id] = [nx, ny]; hub.plugin.requestSave(); });
		});
		for (const s of S.sticky[B.key] ?? []) {
			const it = desk.createDiv("mp-bd-item mp-bd-sticky"); it.style.left = `${s.x}px`; it.style.top = `${s.y}px`; it.style.setProperty("--sc", s.color); it.style.setProperty("--r", `${s.r}deg`);
			const ta = it.createEl("textarea", { attr: { placeholder: "Tulis catatan…" } }); ta.value = s.text; ta.oninput = () => { s.text = ta.value; hub.plugin.requestSave(); };
			const bar = it.createDiv("mp-bd-sbar");
			for (const c of STK) { const d = bar.createEl("button", { cls: "mp-bd-sdot" }); d.style.background = c; d.onclick = () => { s.color = c; it.style.setProperty("--sc", c); hub.plugin.requestSave(); }; }
			const del = bar.createEl("button", { cls: "mp-bd-sdel", text: "✕" }); del.onclick = () => { S.sticky[B.key] = (S.sticky[B.key] ?? []).filter((x) => x.id !== s.id); hub.plugin.requestSave(); it.remove(); };
			draggable(it, () => zoom(hub, `<div class="mp-bd-zsticky" style="--sc:${s.color}">${esc(s.text || "(kosong)").replace(/\n/g, "<br>")}</div>`), (nx, ny) => { s.x = nx; s.y = ny; hub.plugin.requestSave(); });
		}
		const need = Math.max(H + 60, ...[...desk.querySelectorAll<HTMLElement>(".mp-bd-item")].map((x) => x.offsetTop + x.offsetHeight + 30));
		desk.style.minHeight = `${need}px`;
	};
	if (B.zoom) drawZoom(hub);
	void load();
}
