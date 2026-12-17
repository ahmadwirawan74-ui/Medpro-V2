/**
 * MedPro 5.13 — tampilan isi catatan RemNote: teks kaya, tautan obat & pemeriksaan fisik, gambar (zoom),
 * image occlusion (tutup semua / satu, kotak & oval), garis besar yang bisa dilipat, dan wajah kartu.
 */
import type { HubView } from "../hub-view";
import { openDrug } from "../medis";
import { openPfMat } from "../med-pfui";
import { nodePath, nodeTitle, segText } from "./convert";
import { splitTerms, type Hit } from "./links";
import { rnImgSrc } from "./store";
import type { Occ, RnCard, RnPack, Seg } from "./types";

/** Navigasi ke node catatan (diisi oleh rn/ui agar tidak saling impor). */
export const RN_NAV: { goNode: (hub: HubView, i: number) => void } = { goNode: () => undefined };

export interface OccOpt { target?: string; reveal?: boolean; mode?: "all" | "one" }
export interface SegOpt { hub: HubView; pk: RnPack; cloze?: string; reveal?: boolean; occ?: OccOpt; peek?: boolean; links?: boolean }

function termEl(host: HTMLElement, hub: HubView, h: Hit, text: string) {
	const a = host.createSpan({ cls: `mp-rn-term is-${h.t.kind}`, text, attr: { role: "link", tabindex: "0", "aria-label": `${h.t.kind === "obat" ? "Buka obat" : "Buka pemeriksaan fisik"}: ${h.t.name}`, title: h.t.kind === "obat" ? `💊 ${h.t.name} — buka di Obat` : `🩺 ${h.t.name} — cara periksa` } });
	const go = (e: Event) => { e.stopPropagation(); e.preventDefault(); if (h.t.kind === "obat") openDrug(hub, h.t.id); else openPfMat(hub, h.t.id); };
	a.onclick = go; a.onkeydown = (e) => { if (e.key === "Enter") go(e); };
}
function textWithTerms(host: HTMLElement, o: SegOpt, s: string, cls?: string) {
	if (o.links === false || s.length < 4) { if (cls) host.createSpan({ cls, text: s }); else host.appendText(s); return; }
	const parts = splitTerms(s);
	const into = cls ? host.createSpan({ cls }) : host;
	for (const x of parts) { if (typeof x === "string") into.appendText(x); else termEl(into, o.hub, x, s.slice(x.a, x.b)); }
}
export function segs(host: HTMLElement, s: Seg[] | undefined, o: SegOpt) {
	for (const x of s ?? []) {
		if (typeof x === "string") { textWithTerms(host, o, x); continue; }
		if ("t" in x) {
			if (!x.c && !x.f) { textWithTerms(host, o, x.t); continue; }
			const sp = host.createSpan({ text: x.t });
			if (x.f) { if (x.f & 1) sp.addClass("is-b"); if (x.f & 2) sp.addClass("is-i"); if (x.f & 4) sp.addClass("is-u"); if (x.f & 8) sp.addClass("is-code"); if (x.f & 16) sp.addClass("is-hl"); }
			if (x.c) {
				sp.addClass("mp-rn-cz");
				const hide = o.cloze === "*" || o.cloze === x.c;
				if (hide && !o.reveal) { sp.addClass("is-hidden"); sp.setText("[ … ]"); sp.setAttr("role", "button"); sp.setAttr("tabindex", "0"); sp.onclick = (e) => { e.stopPropagation(); sp.removeClass("is-hidden"); sp.setText(x.t); }; }
				else if (hide && o.reveal) sp.addClass("is-ans");
			}
			continue;
		}
		if ("r" in x) { const t = segText(o.pk, o.pk.nodes[x.r]?.k) || "…"; const a = host.createSpan({ cls: "mp-rn-ref", text: t, attr: { role: "link", tabindex: "0" } }); a.onclick = (e) => { e.stopPropagation(); RN_NAV.goNode(o.hub, x.r); }; continue; }
		if ("m" in x) { imgEl(host, o.hub, o.pk.img[x.m], x, o); continue; }
		if ("x" in x) { host.createSpan({ cls: "mp-rn-tex", text: x.x }); continue; }
		if ("s" in x) host.createSpan({ cls: "mp-rn-sep", text: " → " });
	}
}

// ------------------------------------------------------------------ gambar, zoom & image occlusion
function placeMask(wrap: HTMLElement, r: Occ, cls: string, label?: string) {
	const m = wrap.createDiv({ cls: "mp-rn-mask " + cls + (r.e ? " is-oval" : "") });
	m.style.left = `${r.x * 100}%`; m.style.top = `${r.y * 100}%`; m.style.width = `${r.w * 100}%`; m.style.height = `${r.h * 100}%`;
	if (label) m.createSpan({ cls: "mp-rn-mask-l", text: label });
	return m;
}
/** Pembesar gambar layar penuh: cubit dua jari / roda tetikus untuk zoom, geser untuk menggeser, ketuk dua kali = 2,5×. */
export function zoomImage(hub: HubView, src: string, build?: (wrap: HTMLElement) => void) {
	const root = (hub.mainEl?.closest(".mp") as HTMLElement | null) ?? hub.containerEl;
	const ov = root.createDiv("mp-rn-zoom");
	const bar = ov.createDiv("mp-rn-zbar");
	const sc = ov.createDiv("mp-rn-zsc"); const wrap = sc.createDiv("mp-rn-imgw mp-rn-zw");
	const im = wrap.createEl("img", { attr: { src, alt: "" } }); im.draggable = false; build?.(wrap);
	let z = 1, tx = 0, ty = 0;
	const apply = () => { wrap.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`; lbl.setText(`${Math.round(z * 100)}%`); };
	const fit = () => { const W = sc.clientWidth, H = sc.clientHeight; const iw = wrap.offsetWidth || W, ih = wrap.offsetHeight || H; tx = (W - iw * z) / 2; ty = Math.max(0, (H - ih * z) / 2); apply(); };
	const zoomAt = (nz: number, cx: number, cy: number) => { nz = Math.min(6, Math.max(1, nz)); const bb = sc.getBoundingClientRect(); const px = cx - bb.left, py = cy - bb.top; tx = px - ((px - tx) * nz) / z; ty = py - ((py - ty) * nz) / z; z = nz; if (z === 1) fit(); else apply(); };
	const mid = () => { const bb = sc.getBoundingClientRect(); return [bb.left + bb.width / 2, bb.top + bb.height / 2] as const; };
	const mk = (t: string, f: () => void, aria: string) => { const b = bar.createEl("button", { cls: "mp-rn-zb", text: t, attr: { type: "button", "aria-label": aria } }); b.onclick = (e) => { e.stopPropagation(); f(); }; };
	mk("−", () => zoomAt(z - 0.5, ...mid()), "Perkecil"); const lbl = bar.createSpan({ cls: "mp-rn-zl", text: "100%" }); mk("+", () => zoomAt(z + 0.5, ...mid()), "Perbesar"); mk("✕", () => close(), "Tutup");
	const pts = new Map<number, { x: number; y: number }>(); let pinch: { d: number; z: number } | null = null; let pan: { x: number; y: number; tx: number; ty: number } | null = null; let lastTap = 0; let moved = false;
	sc.onpointerdown = (e) => { sc.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z }; pan = null; } else { pan = { x: e.clientX, y: e.clientY, tx, ty }; } };
	sc.onpointermove = (e) => {
		if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
		if (pinch && pts.size >= 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((pinch.z * d) / Math.max(1, pinch.d), (a.x + b.x) / 2, (a.y + b.y) / 2); moved = true; }
		else if (pan) { const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; tx = pan.tx + dx; ty = pan.ty + dy; apply(); }
	};
	const up = (e: PointerEvent) => {
		pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
		if (!pts.size) { pan = null; if (!moved) { const now = Date.now(); if (now - lastTap < 320) zoomAt(z > 1.2 ? 1 : 2.5, e.clientX, e.clientY); else if (e.target === sc) window.setTimeout(() => { if (Date.now() - lastTap >= 320 && z === 1) close(); }, 340); lastTap = now; } }
		else { const [a] = [...pts.values()]; pan = { x: a.x, y: a.y, tx, ty }; }
	};
	sc.onpointerup = up; sc.onpointercancel = up;
	sc.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
	const kd = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === "+" || e.key === "=") zoomAt(z + 0.5, ...mid()); else if (e.key === "-") zoomAt(z - 0.5, ...mid()); };
	const close = () => { document.removeEventListener("keydown", kd, true); ov.remove(); };
	document.addEventListener("keydown", kd, true);
	im.onload = () => fit(); window.setTimeout(fit, 30);
}
export function imgEl(host: HTMLElement, hub: HubView, url: string | undefined, x: { w?: number; h?: number; o?: Occ[] }, o: { occ?: OccOpt; peek?: boolean }) {
	if (!url) return;
	const src = rnImgSrc(hub.plugin, url);
	const fig = host.createDiv("mp-rn-fig");
	if (x.w) fig.style.maxWidth = `${Math.min(Math.max(x.w, 120), 720)}px`;
	const wrap = fig.createDiv("mp-rn-imgw");
	if (x.w && x.h) wrap.style.aspectRatio = `${x.w} / ${x.h}`;
	const im = wrap.createEl("img", { attr: { src, loading: "lazy", alt: "Gambar catatan", referrerpolicy: "no-referrer" } });
	im.onload = () => { wrap.style.aspectRatio = ""; };
	im.onerror = () => { wrap.addClass("is-err"); wrap.style.aspectRatio = ""; im.remove(); wrap.createDiv({ cls: "mp-rn-imgerr", text: "🖼️ Gambar belum bisa dimuat — perlu internet, atau simpan gambar offline di halaman Catatan RemNote." }); };
	const rects = x.o ?? [];
	const bar = fig.createDiv("mp-rn-figbar");
	const zb = bar.createEl("button", { cls: "mp-rn-chip", text: "🔍 Perbesar", attr: { type: "button" } });
	if (o.occ) {
		// kartu image occlusion: sasaran "?" (oranye); kotak lain tertutup (mode "semua") atau terbuka (mode "satu")
		const all = (o.occ.mode ?? "all") === "all";
		const target = rects.find((r) => r.id === o.occ!.target);
		const grp = target?.g;
		for (const r of rects) {
			const isT = r.id === o.occ.target || (!!grp && r.g === grp);
			if (isT) { if (o.occ.reveal) placeMask(wrap, r, "is-ans"); else placeMask(wrap, r, "is-target", "?"); }
			else if (all) { const m = placeMask(wrap, r, "is-other"); m.onclick = (e) => { e.stopPropagation(); m.toggleClass("is-peek", !m.hasClass("is-peek")); }; }
		}
		zb.onclick = (e) => { e.stopPropagation(); zoomImage(hub, src, (w) => { for (const r of rects) { const isT = r.id === o.occ!.target || (!!grp && r.g === grp); if (isT) placeMask(w, r, o.occ!.reveal ? "is-ans" : "is-target", o.occ!.reveal ? undefined : "?"); else if (all) placeMask(w, r, "is-other"); } }); };
		return;
	}
	zb.onclick = (e) => { e.stopPropagation(); zoomImage(hub, src); };
	if (!rects.length) return;
	// mode baca: tutup semua label lalu buka satu per satu
	const b = bar.createEl("button", { cls: "mp-rn-chip", text: `🙈 Tutup ${rects.length} label`, attr: { type: "button" } });
	let on = false; const ms: HTMLElement[] = [];
	b.onclick = (e) => {
		e.stopPropagation(); on = !on; b.setText(on ? "👀 Buka semua" : `🙈 Tutup ${rects.length} label`);
		ms.splice(0).forEach((m) => m.remove());
		if (on) for (const r of rects) { const m = placeMask(wrap, r, "is-quiz", "?"); m.onclick = (ev) => { ev.stopPropagation(); m.toggleClass("is-peek", !m.hasClass("is-peek")); }; ms.push(m); }
	};
	if (o.peek) b.click();
}

// ------------------------------------------------------------------ garis besar
function line(host: HTMLElement, pk: RnPack, i: number, o: SegOpt, hide: boolean) {
	const n = pk.nodes[i];
	const row = host.createDiv("mp-rn-line" + (n.pt ? " is-portal" : ""));
	const k = row.createDiv("mp-rn-k"); segs(k, n.k, { ...o, cloze: hide ? "*" : undefined });
	if (!n.k.length && !n.v) k.setText("·");
	if (n.v?.length) {
		row.addClass("has-v");
		const v = row.createDiv("mp-rn-v");
		if (hide) { v.addClass("is-hidden"); v.setAttr("role", "button"); v.setAttr("tabindex", "0"); v.setAttr("aria-label", "Tampilkan jawaban"); v.createSpan({ cls: "mp-rn-vh", text: "ketuk untuk lihat" }); v.onclick = (e) => { e.stopPropagation(); v.empty(); v.removeClass("is-hidden"); segs(v, n.v, o); }; }
		else segs(v, n.v, o);
	}
	return row;
}
export function outline(host: HTMLElement, pk: RnPack, i: number, o: SegOpt & { open: number; hide: boolean }, depth = 0) {
	const n = pk.nodes[i];
	const kids = n.c ?? [];
	if (!kids.length) { line(host, pk, i, o, o.hide); return; }
	const det = host.createEl("details", { cls: "mp-rn-node" });
	const sum = det.createEl("summary", { cls: "mp-rn-sum" });
	line(sum, pk, i, o, o.hide);
	sum.createSpan({ cls: "mp-rn-cnt", text: String(kids.length) });
	const body = det.createDiv("mp-rn-kids");
	let drawn = false;
	const draw = () => { if (drawn) return; drawn = true; for (const c of kids) outline(body, pk, c, o, depth + 1); };
	if (depth < o.open) { det.open = true; draw(); }
	det.addEventListener("toggle", () => { if (det.open) draw(); });
}
/** Teks polos isi satu node + anaknya (untuk dibacakan / perbandingan). */
export function nodeSpeech(pk: RnPack, i: number, maxDepth = 3): string {
	const out: string[] = [];
	const walk = (n: number, d: number) => { const nd = pk.nodes[n]; const k = segText(pk, nd.k); const v = segText(pk, nd.v); if (k || v) out.push(v ? `${k}: ${v}` : k); if (d < maxDepth) for (const c of nd.c ?? []) walk(c, d + 1); };
	walk(i, 0); return out.join(". ");
}

// ------------------------------------------------------------------ wajah kartu RemNote
export function rnCardFace(host: HTMLElement, hub: HubView, pk: RnPack, c: RnCard, reveal: boolean, mode: "all" | "one" = "all") {
	const n = pk.nodes[c.n]; const o: SegOpt = { hub, pk };
	const q = host.createDiv("mp-fc-q"); const a = host.createDiv("mp-fc-a");
	const kidsList = (into: HTMLElement) => { const ul = into.createEl("ul", { cls: "mp-rn-clist" }); for (const k of (n.c ?? []).slice(0, 14)) { const li = ul.createEl("li"); segs(li, pk.nodes[k].k, o); if (pk.nodes[k].v?.length) { li.createSpan({ cls: "mp-rn-sep", text: " → " }); segs(li, pk.nodes[k].v, o); } } if ((n.c ?? []).length > 14) into.createDiv({ cls: "mp-rn-more", text: `+${(n.c ?? []).length - 14} lagi` }); };
	if (c.k === "f") { segs(q, n.k, o); if (reveal) { if (n.v?.length) segs(a, n.v, o); else kidsList(a); } }
	else if (c.k === "b") { if (n.v?.length) segs(q, n.v, o); else kidsList(q); if (reveal) segs(a, n.k, o); }
	else if (c.k === "c") { segs(q, n.k, { ...o, cloze: c.z, reveal }); if (n.v?.length) { q.createSpan({ cls: "mp-rn-sep", text: " → " }); segs(q, n.v, { ...o, cloze: c.z, reveal }); } }
	else { segs(q, n.k, { ...o, occ: { target: c.z, reveal, mode } }); if (n.v?.length) segs(q, n.v, { ...o, occ: { target: c.z, reveal, mode } }); }
	if (!a.childElementCount && !a.textContent) a.remove();
}
export const rnCtx = (pk: RnPack, n: number) => [...nodePath(pk, n).slice(-2).map((i) => nodeTitle(pk, i))].filter(Boolean).join(" › ");
