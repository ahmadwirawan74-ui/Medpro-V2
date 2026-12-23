/**
 * MedPro 2.5 — tampilan mindmap patofisiologi (SVG digambar sendiri) + alur mekanisme + ekspor Canvas/Markdown.
 * 5.13 Enhanced: bentuk diagram tidak berubah; ditambah pemutar langkah, sorot jalur, ciutkan cabang, geser/cubit,
 * layar penuh, tautan ke bab materi, dan simpan SVG. Semua simpul & garis berasal dari `patoMap` (tidak ada hubungan baru).
 */
import { normalizePath, Notice, setIcon, TFile } from "obsidian";
import type { HubView } from "./hub-view";
import type { Disease } from "./med-dis";
import { PatoMap, patoCanvas, patoMap, patoMarkdown } from "./dz-pato";
import { dsBtn, dsIconBtn, jagaFokus } from "./ui/ds";
import { saatLepas } from "./ui/lepas";
import { svgToPng } from "./kit";
import { dariDataUrl, simpanBiner } from "./f9/dasar";
import { setTab } from "./f9/galeri";
import { mesinUntuk } from "./f9/mesin";

const C = { a: "#ea580c", m: "#2563eb", g: "#7c3aed", k: "#dc2626", t: "#16a34a" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function wrap(s: string, n: number): string[] {
	const out: string[] = []; let cur = "";
	for (const w of s.split(/\s+/)) { if ((cur + " " + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
	if (cur) out.push(cur);
	return out;
}

interface Leaf { t: string; sub?: string; n?: number }
interface Branch { key: keyof typeof C; title: string; leaves: Leaf[]; side: "L" | "R" }

type Cabang = keyof typeof C;
/** `tutup` = cabang yang diciutkan: labelnya tetap ada dengan jumlah isinya, daunnya tidak digambar. */
export function mindmapSvg(d: Disease, p: PatoMap, tutup?: Set<Cabang>): string {
	const semua: Branch[] = [
		{ key: "m", title: "Mekanisme", side: "R", leaves: p.m.map((t, i) => ({ t, n: i + 1 })) },
		{ key: "g", title: "Manifestasi klinis", side: "R", leaves: p.g.map(([t, sub]) => ({ t, sub })) },
		{ key: "t", title: "Sasaran terapi", side: "R", leaves: p.t.map(([t, sub]) => ({ t, sub: sub ? "→ " + sub : "" })) },
		{ key: "a", title: "Pemicu & faktor risiko", side: "L", leaves: p.a.map((t) => ({ t })) },
		{ key: "k", title: "Komplikasi", side: "L", leaves: p.k.map((t) => ({ t })) },
	].filter((b) => b.leaves.length) as Branch[];
	const N = new Map(semua.map((b) => [b.key, b.leaves.length])), B = semua.map((b) => (tutup?.has(b.key) ? { ...b, leaves: [{ t: `${b.leaves.length} butir diciutkan` }] } : b));
	const LW = 290, WR = 40, LH = 15, PAD = 9, GAP = 8, BGAP = 26;
	const leafH = (l: Leaf) => (wrap((l.n ? `${l.n}. ` : "") + l.t, WR).length + (l.sub ? wrap(l.sub, WR + 4).length : 0)) * LH + PAD * 2;
	const sideH = (s: "L" | "R") => { const bs = B.filter((b) => b.side === s); return bs.reduce((a, b) => a + b.leaves.reduce((x, l) => x + leafH(l) + GAP, 0) - GAP, 0) + Math.max(0, bs.length - 1) * BGAP; };
	const H = Math.max(sideH("L"), sideH("R"), 160) + 60;
	const xL = 10, xLB = xL + LW + 34, xC = xLB + 150 + 40, CW = 200, xRB = xC + CW + 40, xR = xRB + 150 + 34, W = xR + LW + 10;
	const cy = H / 2;
	let g = "";
	const cx1 = xC, cx2 = xC + CW;
	const nameL = wrap(d.name, 24); const ch = nameL.length * 19 + 26;
	const curve = (x1: number, y1: number, x2: number, y2: number, col: string, w = 2, id = "") => { const mx = (x1 + x2) / 2; return `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity=".7" pathLength="1" data-e="${id}"/>`; };
	for (const side of ["L", "R"] as const) {
		const bs = B.filter((b) => b.side === side);
		let y = cy - sideH(side) / 2;
		for (const b of bs) {
			const col = C[b.key];
			const bh = b.leaves.reduce((x, l) => x + leafH(l) + GAP, 0) - GAP;
			const by = y + bh / 2;
			const bx = side === "R" ? xRB : xLB, ciut = !!tutup?.has(b.key), nb = N.get(b.key) ?? 0;
			// cabang pusat → label cabang
			g += curve(side === "R" ? cx2 : cx1, cy, side === "R" ? bx : bx + 150, by, col, 3, b.key);
			g += `<g data-b="${b.key}" tabindex="0" role="button" aria-expanded="${!ciut}" aria-label="${esc(b.title)}, ${nb} butir, ${ciut ? "ketuk untuk membuka" : "ketuk untuk menciutkan"}"><rect x="${bx}" y="${by - 17}" width="150" height="34" rx="17" fill="${col}"/><text x="${bx + 75}" y="${by + 4.5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff">${esc(b.title)}</text></g>`;
			for (const [li, l] of b.leaves.entries()) {
				const lh = leafH(l); const lx = side === "R" ? xR : xL; const ly = y;
				g += curve(side === "R" ? bx + 150 : bx, by, side === "R" ? lx : lx + LW, ly + lh / 2, col, 1.4, `${b.key}${li}`);
				g += ciut ? `<g data-buka="${b.key}" role="button" tabindex="0" aria-label="Buka ${esc(b.title)}">` : `<g data-n="${b.key}${li}" tabindex="0" role="button" aria-label="${esc(`${b.title}: ${l.t}${l.sub ? ". " + l.sub.replace(/^→ /, "") : ""}`)}">`;
				g += `<rect x="${lx}" y="${ly}" width="${LW}" height="${lh}" rx="10" fill="${col}" fill-opacity=".09" stroke="${col}" stroke-opacity=".55"/>`;
				let ty = ly + PAD + 11;
				for (const [i, ln] of wrap((l.n ? `${l.n}. ` : "") + l.t, WR).entries()) { g += `<text x="${lx + 10}" y="${ty}" font-size="12" ${b.key === "g" || b.key === "t" ? 'font-weight="700"' : i === 0 && l.n ? 'font-weight="600"' : ""} fill="currentColor">${esc(ln)}</text>`; ty += LH; }
				if (l.sub) for (const ln of wrap(l.sub, WR + 4)) { g += `<text x="${lx + 10}" y="${ty}" font-size="11" fill="${col}">${esc(ln)}</text>`; ty += LH; }
				g += "</g>"; y += lh + GAP;
			}
			y += BGAP - GAP;
		}
	}
	g += `<rect x="${xC}" y="${cy - ch / 2}" width="${CW}" height="${ch}" rx="16" fill="var(--interactive-accent, #2563eb)"/>`;
	nameL.forEach((ln, i) => (g += `<text x="${xC + CW / 2}" y="${cy - ch / 2 + 26 + i * 19}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${esc(ln)}</text>`));
	return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="mp-pm-svg" role="img" aria-label="Mindmap patofisiologi ${esc(d.name)}" xmlns="http://www.w3.org/2000/svg" font-family="var(--font-interface, sans-serif)">${g}</svg>`;
}

function flow(parent: HTMLElement, p: PatoMap) {
	const box = (cls: string, title: string, color: string) => { const s = parent.createDiv("mp-pm-sec " + cls); s.style.setProperty("--pm", color); s.createDiv({ cls: "mp-pm-h", text: title }); return s; };
	const a = box("is-a", "Pemicu & faktor risiko", C.a); const w = a.createDiv("mp-pm-chips"); for (const x of p.a) w.createSpan({ cls: "mp-pm-chip", text: x });
	parent.createDiv({ cls: "mp-pm-arrow", text: "↓" });
	const m = box("is-m", "Mekanisme (berurutan)", C.m);
	p.m.forEach((x, i) => { if (i) m.createDiv({ cls: "mp-pm-arrow is-in", text: "↓" }); const r = m.createDiv("mp-pm-step"); r.createSpan({ cls: "mp-pm-n", text: String(i + 1) }); r.createSpan({ text: x }); });
	parent.createDiv({ cls: "mp-pm-arrow", text: "↓" });
	const g = box("is-g", p.g.some(([, x]) => x) ? "Manifestasi klinis — mengapa muncul" : "Manifestasi klinis", C.g); const gg = g.createDiv("mp-pm-grid");
	for (const [s, why] of p.g) { const c = gg.createDiv("mp-pm-card"); c.createDiv({ cls: "mp-pm-ct", text: s }); if (why) c.createDiv({ cls: "mp-pm-cw", text: why }); }
	if (p.k.length) { const k = box("is-k", "Komplikasi", C.k); const kw = k.createDiv("mp-pm-chips"); for (const x of p.k) kw.createSpan({ cls: "mp-pm-chip", text: x }); }
	const t = box("is-t", "Sasaran terapi", C.t); const tg = t.createDiv("mp-pm-grid");
	for (const [s, how] of p.t) { const c = tg.createDiv("mp-pm-card"); c.createDiv({ cls: "mp-pm-ct", text: s }); if (how) c.createDiv({ cls: "mp-pm-cw", text: "→ " + how }); }
}

let VIEW: "peta" | "alur" = "alur";
let ZOOM = 0;
/** Cabang diagram → bab materi yang memuat isinya (tombol "Buka bab"). */
const BAB: Record<Cabang, [string, string, (d: Disease) => unknown]> = {
	a: ["epi", "Epidemiologi, etiologi & faktor risiko", (d) => d.etio.length], m: ["pato", "Patofisiologi", (d) => d.pato.length], g: ["klinis", "Manifestasi klinis", (d) => d.klinis.length],
	k: ["komp", "Komplikasi & prognosis", (d) => d.komp?.length], t: ["tx", "Tata laksana", (d) => d.farm.length],
};
const JUDUL: Record<Cabang, string> = { a: "Pemicu & faktor risiko", m: "Mekanisme", g: "Manifestasi klinis", k: "Komplikasi", t: "Sasaran terapi" };
export function renderPatoMap(hub: HubView, parent: HTMLElement, d: Disease, bukaBab?: (bab: string) => void) {
	const p = patoMap(d), n = p.m.length;
	const wrapEl = parent.createDiv("mp-pm");
	const bar = wrapEl.createDiv("mp-pm-bar");
	const r1 = bar.createDiv("mp-pm-r1"), seg = r1.createDiv("mp-pm-seg"), alat = r1.createDiv("mp-pm-alat");
	const putar = wrapEl.createDiv({ cls: "mp-pmp", attr: { role: "group", "aria-label": "Pemutar langkah mekanisme" } }); putar.hidden = true;
	const body = wrapEl.createDiv(), info = wrapEl.createDiv({ cls: "mp-pmi", attr: { "aria-live": "polite" } }); info.hidden = true;
	let lapis: HTMLElement | null = null, tempat: Comment | null = null, lepasFokus: (() => void) | null = null;
	const tutup = new Set<Cabang>(); let step = -1, jam = 0, pilih = "", pas: (() => void) | null = null, terapkan: (() => void) | null = null, pusat: (() => void) | null = null;
	const diam = () => hub.contentEl.hasClass("mp-no-motion") || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
	const gulir = (e: Element | null | undefined) => e?.scrollIntoView({ block: "nearest", inline: "center", behavior: diam() ? "auto" : "smooth" });

	// ------------------------------------------------ pemutar langkah: urutannya sama dengan daftar mekanisme pada materi
	const mundur = dsIconBtn(putar, "skip-back", "Langkah sebelumnya", () => { henti(); ke(step - 1); }, { size: "sm" });
	const main = dsIconBtn(putar, "play", "Putar langkah", () => (jam ? henti() : mulai()), { size: "sm", cls: "is-main" });
	const maju = dsIconBtn(putar, "skip-forward", "Langkah berikutnya", () => { henti(); ke(step + 1); }, { size: "sm" });
	const label = putar.createSpan({ cls: "l", attr: { "aria-live": "polite" } }), isi = putar.createDiv("g").createEl("i");
	dsIconBtn(putar, "x", "Tutup pemutar", () => { henti(); step = -1; pilih = ""; putar.hidden = true; tandai(); }, { size: "sm" });
	const ikonMain = () => { main.empty(); const ulang = !jam && step >= n - 1; setIcon(main, jam ? "pause" : ulang ? "rotate-ccw" : "play"); const t = jam ? "Jeda" : ulang ? "Ulangi dari awal" : "Putar langkah"; main.setAttr("aria-label", t); main.title = t; };
	function henti() { window.clearTimeout(jam); jam = 0; ikonMain(); }
	/** Lama tiap langkah mengikuti panjang kalimatnya (±180 kata per menit). */
	function jadwal() { window.clearTimeout(jam); jam = window.setTimeout(() => { if (!wrapEl.isConnected) { jam = 0; return; } if (step >= n - 1) { henti(); return; } ke(step + 1); jadwal(); }, Math.max(2200, Math.min(6500, (p.m[Math.max(0, step)] ?? "").split(/\s+/).length * 330))); ikonMain(); }
	function mulai() { if (step >= n - 1) step = -1; putar.hidden = false; ke(step < 0 ? 0 : step); jadwal(); }
	function ke(i: number) { if (!n) return; step = Math.max(0, Math.min(n - 1, i)); putar.hidden = false; if (VIEW === "peta" && tutup.delete("m")) draw(); pilih = `m${step}`; tandai(); if (VIEW === "alur") gulir(body.querySelectorAll(".is-m .mp-pm-step")[step]); else pusat?.(); }
	saatLepas(wrapEl, () => window.clearTimeout(jam));

	// ------------------------------------------------ sorotan
	function tandai() {
		const jalan = step >= 0 && !putar.hidden; wrapEl.toggleClass("is-putar", jalan);
		if (jalan) { label.setText(`Langkah ${step + 1} dari ${n}`); isi.style.width = `${((step + 1) / n) * 100}%`; mundur.disabled = step <= 0; maju.disabled = step >= n - 1; ikonMain(); }
		body.querySelectorAll(".is-m .mp-pm-step").forEach((e, i) => { e.toggleClass("is-now", jalan && i === step); e.toggleClass("is-nanti", jalan && i > step); if (jalan && i === step) e.setAttr("aria-current", "step"); else e.removeAttribute("aria-current"); });
		const svg = body.querySelector("svg.mp-pm-svg"); if (!svg) { info.hidden = true; return; }
		const b = pilih.charAt(0) as Cabang, i = Number(pilih.slice(1)); svg.classList.toggle("has-sel", !!pilih);
		svg.querySelectorAll("[data-n], [data-b], [data-e]").forEach((e) => { const v = e as SVGElement; e.classList.toggle("is-sel", !!pilih && (v.dataset.n === pilih || v.dataset.b === b || v.dataset.e === pilih || v.dataset.e === b)); });
		info.empty(); info.hidden = !pilih; if (!pilih) return;
		const [t, s] = b === "a" ? [p.a[i], ""] : b === "m" ? [p.m[i], ""] : b === "g" ? p.g[i] : b === "k" ? [p.k[i], ""] : p.t[i];
		info.style.setProperty("--pm", C[b]); const k = info.createDiv("t"); k.createDiv({ cls: "k", text: b === "m" ? `Mekanisme, langkah ${i + 1} dari ${n}` : JUDUL[b] }); k.createDiv({ cls: "n", text: t }); if (s) k.createDiv({ cls: "s", text: (b === "g" ? "Mengapa muncul: " : "Terapi: ") + s });
		const [bab, nama, ada] = BAB[b]; if (bukaBab && ada(d)) { const x = dsBtn(info, "Buka bab", { icon: "book-open", size: "sm", title: `Buka bab ${nama} di Materi lengkap`, on: () => { keluar(); bukaBab(bab); } }); x.type = "button"; }
		dsIconBtn(info, "x", "Hapus sorotan", () => { pilih = ""; henti(); step = -1; putar.hidden = true; tandai(); }, { size: "sm" });
	}

	let baru = true;
	const draw = () => {
		body.empty(); pas = terapkan = pusat = null;
		seg.querySelectorAll("button").forEach((b) => { b.toggleClass("is-on", b.dataset.v === VIEW); b.setAttr("aria-pressed", String(b.dataset.v === VIEW)); });
		if (VIEW === "alur") {
			flow(body, p);
			body.querySelectorAll<HTMLElement>(".is-m .mp-pm-step").forEach((e, i) => { e.tabIndex = 0; e.setAttr("role", "button"); e.title = "Ketuk untuk mengikuti alur dari langkah ini"; const f = () => { henti(); ke(i); }; e.onclick = () => { if (!window.getSelection()?.toString()) f(); }; e.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); f(); } }; });
		} else {
			const z = body.createDiv("mp-pm-zoom");
			const sc = body.createDiv("mp-pm-scroll");
			sc.innerHTML = mindmapSvg(d, p, tutup);
			const svg = sc.querySelector("svg") as SVGSVGElement; const W0 = +svg.getAttribute("width")!, H0 = +svg.getAttribute("height")!;
			const fit = () => Math.min(1, (sc.clientWidth || 360) / W0), kini = () => ZOOM || fit();
			const apply = () => { const s = kini(); svg.setAttribute("width", String(Math.round(W0 * s))); svg.setAttribute("height", String(Math.round(H0 * s))); };
			/** Perbesar dengan titik (cx, cy) tetap di tempatnya. */
			const zoomKe = (s1: number, cx = sc.clientWidth / 2, cy = sc.clientHeight / 2) => { const s0 = kini(), x = (sc.scrollLeft + cx) / s0, y = (sc.scrollTop + cy) / s0; ZOOM = Math.max(0.25, Math.min(2.5, s1)); apply(); sc.scrollLeft = x * ZOOM - cx; sc.scrollTop = y * ZOOM - cy; };
			for (const [lab, ket, f] of [["−", "Perkecil", () => zoomKe(kini() / 1.25)], ["Pas", "Paskan ke lebar layar", () => { ZOOM = 0; apply(); }], ["+", "Perbesar", () => zoomKe(kini() * 1.25)]] as [string, string, () => void][]) { const b = z.createEl("button", { text: lab, attr: { type: "button", "aria-label": ket, title: ket } }); b.onclick = f; }
			// geser dengan tetikus, Ctrl+roda, dan cubit dua jari (satu jari tetap menggulir seperti biasa)
			let gx = 0, gy = 0, tahan = false, geser = false;
			sc.onpointerdown = (e) => { if (e.pointerType !== "mouse" || e.button) return; tahan = true; geser = false; gx = e.clientX; gy = e.clientY; };
			sc.onpointermove = (e) => { if (!tahan) return; const dx = e.clientX - gx, dy = e.clientY - gy; if (!geser && Math.hypot(dx, dy) < 5) return; if (!geser) { geser = true; sc.addClass("is-geser"); sc.setPointerCapture(e.pointerId); } sc.scrollLeft -= dx; sc.scrollTop -= dy; gx = e.clientX; gy = e.clientY; };
			sc.onpointerup = sc.onpointercancel = () => { tahan = false; sc.removeClass("is-geser"); window.setTimeout(() => (geser = false), 0); };
			sc.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = sc.getBoundingClientRect(); zoomKe(kini() * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
			let j0 = 0, s0 = 1; const jarak = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
			sc.addEventListener("touchstart", (e) => { if (e.touches.length === 2) { j0 = jarak(e); s0 = kini(); } }, { passive: true });
			sc.addEventListener("touchmove", (e) => { if (e.touches.length !== 2 || !j0) return; e.preventDefault(); const r = sc.getBoundingClientRect(); zoomKe(s0 * (jarak(e) / j0), (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top); }, { passive: false });
			const tekan = (t: EventTarget | null) => {
				const g = (t as Element | null)?.closest?.("[data-n], [data-b], [data-buka]") as SVGElement | null; if (!g) return false;
				const c = (g.dataset.b ?? g.dataset.buka) as Cabang | undefined;
				if (c) { if (!tutup.delete(c)) { tutup.add(c); if (pilih.startsWith(c)) pilih = ""; } const x = sc.scrollLeft, y = sc.scrollTop; draw(); const s2 = body.querySelector<HTMLElement>(".mp-pm-scroll"); if (s2) { s2.scrollLeft = x; s2.scrollTop = y; } (body.querySelector(`[data-b="${c}"]`) as SVGElement | null)?.focus?.({ preventScroll: true }); return true; }
				const id = g.dataset.n!; henti(); if (id.startsWith("m")) { ke(Number(id.slice(1))); return true; }
				step = -1; putar.hidden = true; pilih = pilih === id ? "" : id; tandai(); if (pilih && sc.clientWidth < 600) pusat?.(); return true;
			};
			sc.onclick = (e) => { if (geser) return; if (!tekan(e.target) && pilih) { pilih = ""; henti(); step = -1; putar.hidden = true; tandai(); } };
			sc.onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && tekan(e.target)) e.preventDefault(); };
			/** Layar sempit: seluruh peta selebar layar membuat tulisannya tak terbaca → buka pada ukuran terbaca, berpusat di nama penyakit. "Pas" tetap menampilkan semuanya. */
			const awal = () => { ZOOM = 0; apply(); if (fit() < 0.5) { ZOOM = 0.62; apply(); sc.scrollLeft = (W0 * ZOOM - sc.clientWidth) / 2; sc.scrollTop = (H0 * ZOOM - sc.clientHeight) / 2; } };
			/** Bawa simpul terpilih ke tengah bingkai (hanya bingkai yang bergeser, halaman tidak ikut meloncat); di HP sekaligus diperbesar sampai terbaca. */
			pusat = () => { const g = svg.querySelector<SVGGElement>(`[data-n="${pilih}"]`); if (!g) return; if (sc.clientWidth < 600 && kini() < 0.9) { ZOOM = 0.9; apply(); } const b = g.getBBox(), s = kini(); sc.scrollTo({ left: (b.x + b.width / 2) * s - sc.clientWidth / 2, top: (b.y + b.height / 2) * s - sc.clientHeight / 2, behavior: diam() ? "auto" : "smooth" }); };
			pas = () => { awal(); if (pilih) pusat?.(); }; terapkan = apply; if (baru) { pas(); baru = false; } else apply(); requestAnimationFrame(apply);
		}
		tandai();
		if (!p.rinci) body.createDiv({ cls: "mp-small mp-muted", text: "Peta ini disusun otomatis dari materi penyakit; versi rinci (mekanisme tiap gejala) sedang dilengkapi." });
	};
	for (const [v, lab] of [["alur", "🔽 Alur mekanisme"], ["peta", "🧠 Peta pikiran"]] as const) { const b = seg.createEl("button", { text: lab, attr: { "data-v": v } }); b.onclick = () => { VIEW = v; baru = true; draw(); if (!lapis && wrapEl.getBoundingClientRect().top < hub.mainEl.getBoundingClientRect().top + 190) wrapEl.scrollIntoView({ block: "start", behavior: "auto" }); }; }
	const act = bar.createDiv("mp-pm-act");
	const mk = (t: string, on: () => void) => { const b = act.createEl("button", { cls: "mp-pm-btn", text: t }); b.onclick = on; };
	mk("🗺️ Canvas", () => void saveCanvas(hub, d, p));
	mk("📋 Salin", () => { void navigator.clipboard.writeText(patoMarkdown(d, p)); new Notice("Garis besar patofisiologi disalin"); });
	mk("📝 Catatan", () => void saveNote(hub, d, p));
	const ik = (h: HTMLElement, ic: string, t: string, on: () => void) => { const b = h.createEl("button", { cls: "mp-pm-btn is-ic", attr: { type: "button", "aria-label": t, title: t } }); setIcon(b, ic); b.onclick = on; return b; };
	ik(act, "image-down", "Simpan peta sebagai gambar SVG", () => void saveSvg(hub, d, p));
	ik(act, "image", "Simpan peta sebagai gambar PNG", () => void savePng(hub, d, p));
	const ms = mesinUntuk(d.name); if (ms) ik(act, "workflow", `Buka mesin mekanisme: ${ms.t}`, () => { setTab(hub, "mpato", `mesin#${ms.id}`); if (hub.page === "mpato") hub.renderPage(); else hub.navigate("mpato"); });
	if (n > 1) ik(alat, "play", "Putar langkah mekanisme", () => { if (jam) henti(); else mulai(); });
	const pn = ik(alat, "maximize-2", "Layar penuh", () => (lapis ? keluar() : penuh()));

	// ------------------------------------------------ layar penuh: diagram dipindahkan utuh ke lapisan di atas halaman, lalu dikembalikan
	const esc2 = (e: KeyboardEvent) => { if (e.key !== "Escape" || !lapis) return; e.preventDefault(); e.stopPropagation(); if (pilih) { pilih = ""; henti(); step = -1; putar.hidden = true; tandai(); } else keluar(); };
	function penuh() {
		const root = hub.contentEl; tempat = document.createComment("patofisiologi"); wrapEl.before(tempat);
		lapis = root.createDiv({ cls: "mp-pmf", attr: { role: "dialog", "aria-modal": "true", "aria-label": `Patofisiologi ${d.name}`, tabindex: "-1" } }); lepasFokus = jagaFokus(lapis);
		const h = lapis.createDiv("h"); h.createSpan({ cls: "t", text: `Patofisiologi ${d.name}` }); dsIconBtn(h, "x", "Tutup layar penuh", () => keluar());
		lapis.appendChild(wrapEl); pn.empty(); setIcon(pn, "minimize-2"); pn.setAttr("aria-label", "Keluar dari layar penuh"); pn.title = "Keluar dari layar penuh"; document.addEventListener("keydown", esc2, true); lapis.focus({ preventScroll: true });
		const el = tempat.parentElement; if (el) saatLepas(el, () => { document.removeEventListener("keydown", esc2, true); lapis?.remove(); lapis = null; window.clearTimeout(jam); });
		pas?.(); tandai();
	}
	function keluar() {
		if (!lapis) return; document.removeEventListener("keydown", esc2, true); tempat?.replaceWith(wrapEl); tempat = null; const l = lapis; lapis = null; lepasFokus?.(); lepasFokus = null; l.remove();
		pn.empty(); setIcon(pn, "maximize-2"); pn.setAttr("aria-label", "Layar penuh"); pn.title = "Layar penuh"; terapkan?.(); pn.focus({ preventScroll: true });
	}
	draw();
}

async function ensureDir(hub: HubView, dir: string) { const v = hub.plugin.app.vault; if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* sudah ada */ } } }
const safe = (s: string) => s.replace(/[\\/:*?"<>|#^[\]]/g, "-").slice(0, 80);
async function savePng(hub: HubView, d: Disease, p: PatoMap) {
	const s = mindmapSvg(d, p).replace(/var\(--interactive-accent, #2563eb\)/g, "#2563eb").replace(/currentColor/g, "#14213d").replace(/var\(--font-interface, sans-serif\)/g, "Arial, sans-serif"), w = Number(/width="(\d+(?:\.\d+)?)" height/.exec(s)?.[1] ?? 1000), h = Number(/ height="(\d+(?:\.\d+)?)" class/.exec(s)?.[1] ?? 700);
	await simpanBiner(hub, "Mindmap", d.name, "png", dariDataUrl(await svgToPng(s, w, h, 2, "#ffffff")));
}
async function saveCanvas(hub: HubView, d: Disease, p: PatoMap) {
	const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Mindmap"); await ensureDir(hub, "MedPro"); await ensureDir(hub, dir);
	const path = normalizePath(`${dir}/${safe(d.name)}.canvas`); const data = patoCanvas(d, p);
	const f = v.getAbstractFileByPath(path);
	if (f instanceof TFile) await v.modify(f, data); else await v.create(path, data);
	const nf = v.getAbstractFileByPath(path);
	if (nf instanceof TFile) { try { await hub.plugin.app.workspace.getLeaf("tab").openFile(nf); } catch { /* lingkungan uji */ } }
	new Notice("🗺️ Mindmap disimpan: " + path);
}
async function saveNote(hub: HubView, d: Disease, p: PatoMap) {
	const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Mindmap"); await ensureDir(hub, "MedPro"); await ensureDir(hub, dir);
	const path = normalizePath(`${dir}/Patofisiologi ${safe(d.name)}.md`); const md = patoMarkdown(d, p);
	const f = v.getAbstractFileByPath(path);
	if (f instanceof TFile) await v.modify(f, md); else await v.create(path, md);
	new Notice("📝 Catatan disimpan: " + path);
}
/** Gambar mandiri: warna variabel diganti nilai tetap supaya tampil sama di luar MedPro. */
async function saveSvg(hub: HubView, d: Disease, p: PatoMap) {
	const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Mindmap"); await ensureDir(hub, "MedPro"); await ensureDir(hub, dir);
	const path = normalizePath(`${dir}/Patofisiologi ${safe(d.name)}.svg`);
	const svg = mindmapSvg(d, p).replace(/ (?:tabindex|role|aria-[a-z]+|data-[a-z]+|pathLength)="[^"]*"/g, "").replace(/currentColor/g, "#14213d").replace(/var\(--interactive-accent, #2563eb\)/g, "#2563eb").replace(/var\(--font-interface, sans-serif\)/g, "Inter, system-ui, sans-serif").replace(/(<svg[^>]*>)/, "$1<rect width=\"100%\" height=\"100%\" fill=\"#ffffff\"/>");
	const f = v.getAbstractFileByPath(path);
	if (f instanceof TFile) await v.modify(f, svg); else await v.create(path, svg);
	new Notice("Gambar disimpan: " + path);
}
