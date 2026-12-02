/**
 * Atlas anatomi 3D MedPro 3.0 — model Z-Anatomy (turunan BodyParts3D, CC BY-SA 4.0) dengan model HD bawaan (1 file)
 * dan mode ringan. Tampilan imersif: kanvas gelap, bilah alat, kubus pandang, panel lapisan (opasitas per sistem),
 * pencarian awam/Latin/salah ketik, kartu info Indonesia, pin & sesi, penggaris, ekspor gambar, serta mode kuis,
 * klinis, pencitraan, animasi, dan belajar.
 */
import { Notice, Platform } from "obsidian";
import type { HubView } from "./hub-view";
import { Atlas3D } from "./anat3d-viewer";
import { AObj, checkSource, cleanEn, groups, isHD, latinFull, latinOf, nameOf, objects, objsUnder, setSource, shortName, systems } from "./anat3d-store";
import { downloadPack, HD_FILE, importPack, readPack } from "./packs";
import { CLIN_MODES, ClinCtx, ClinMode, clinEnter, clinExit, clinPanel, clinPick } from "./f-clin3d";
import { AnatTopic, TOPICS } from "./anat3d-content";
import { disclaimer, med } from "./medis";
import { nrm } from "./med-ui";
import { setIcon } from "obsidian";
import { CATS, Ctx, Mode, MODES, modeById, regMode } from "./anat3/ctx";
import { LAYERS, PRESETS, TOPIC_LAYERS, objsForTopic, renderMateri, renderTree, tmeta } from "./anat3/topics";
import { groupCard3, objCard3, topicCard3 } from "./anat3/info";
import { T, addPinAt, exportImage, pins, pinsPanel, rulerPanel, rulerTap, syncPins, clearRuler } from "./anat3/tools";
import { search3 } from "./anat3/search";
import { registerClin3 } from "./anat3/clin3";
import { registerQuiz3 } from "./anat3/quiz3";
import { registerAnim3 } from "./anat3/anim3";
import { registerCitra3 } from "./anat3/citra3";
import { registerBelajar3 } from "./anat3/belajar3";
import { setImgPlugin } from "./anat3/img3";

type Tab = "info" | "lapisan" | "materi" | "daftar" | "pin" | "ukur";
const S = {
	mode: "jelajah", tab: "info" as Tab, cat: "jelajah", layers: ["1", "8", "5"] as string[], opac: {} as Record<string, number>,
	sel: -1, group: -1, topic: "", q: "", xray: false, clip: "none" as "none" | "x" | "y" | "z", clipT: 0.5, clipFlip: false, clipOpen: false,
	alt: false, pendingFocus: true, resetHidden: false,
};
interface AnatState { anatSeen?: Record<string, string[]>; anatBest?: Record<string, number> }
const st = (hub: HubView) => med(hub.plugin) as ReturnType<typeof med> & AnatState;

let V: Atlas3D | null = null;
let ACTIVE = "";
function viewer(): Atlas3D { if (!V) V = new Atlas3D({ mobile: Platform.isMobile }); return V; }
/** Bebaskan konteks WebGL (dipanggil saat plugin dimatikan). */
export function disposeAnat3D() { V?.dispose(); V = null; ACTIVE = ""; }
/** Untuk pengujian. */
export const anatViewer = () => V;

// ---------------------------------------------------------------- registri mode
let REG = false;
function registerAll() {
	if (REG) return; REG = true;
	regMode({ id: "jelajah", cat: "jelajah", icon: "🔍", label: "Jelajah bebas", desc: "Putar, perbesar, ketuk struktur untuk melihat nama Latin, penjelasan Indonesia, dan relevansi klinisnya.", panel: () => undefined });
	registerQuiz3();
	for (const [id, ic, lbl] of CLIN_MODES) {
		const desc: Record<string, string> = { lead: "Posisi elektroda EKG 12 sadapan, monitor, pad defibrilator, dan titik prosedur darurat.", bakar: "Hitung luas luka bakar langsung di tubuh 3D (%TBSA) beserta resusitasi cairan.", dermatom: "Peta dermatom dan nyeri alih pada kulit.", neuro: "Lokalisasi lesi neurologis dari gejala.", ausk: "Titik auskultasi jantung dan paru.", pocus: "Posisi probe USG POCUS (eFAST, BLUE, RUSH).", visum: "Pencatatan luka untuk visum et repertum." };
		const cm = id as ClinMode;
		regMode({ id, cat: "klinis", icon: ic, label: lbl, desc: desc[id] ?? "", enter: (c) => clinEnter(cm, c.v, clinCtx(c)), exit: (c) => clinExit(c.v), panel: (c, el) => clinPanel(cm, c.hub, el, c.v, clinCtx(c)), pick: (c, o, ev) => clinPick(cm, c.hub, c.v, o, ev, () => c.redraw()) });
	}
	registerClin3(); registerCitra3(); registerAnim3(); registerBelajar3();
}
const clinCtx = (c: Ctx): ClinCtx => ({ setLayers: (ls) => c.setLayers(ls), xray: (on) => c.xray(on), redraw: () => c.redraw() });

/** Atur mode atlas tanpa navigasi (dipakai hub saat masuk halaman Luka bakar/Dermatom/Lesi neuro/Elektroda). */
export function setAnatMode(mode: string) { if (S.mode !== mode) { S.mode = mode; S.sel = -1; S.group = -1; S.topic = ""; const m = modeById(mode); S.cat = m?.cat ?? "jelajah"; } }
/** Buka atlas langsung pada mode tertentu. */
export function openAnatMode(hub: HubView, mode: ClinMode | string) { setAnatMode(mode); S.pendingFocus = false; if (hub.page === "medanat") hub.renderPage(); else hub.navigate("medanat"); }
/** Buka atlas dengan lapisan tertentu (Lab Anatomi). */
export function openAnatLayers(hub: HubView, layers: string[]) { setAnatMode("jelajah"); S.layers = [...layers]; S.pendingFocus = true; S.resetHidden = true; if (hub.page === "medanat") hub.renderPage(); else hub.navigate("medanat"); }

// ---------------------------------------------------------------- API untuk modul lain (bentuk {s, p} dipertahankan)
type Ref = { s: { id: string; name: string; icon: string; color: string }; p: { id: string; name: string } };
const ref = (t: AnatTopic): Ref => ({ s: { id: t.topic, ...tmeta(t) }, p: { id: t.id, name: t.name } });
/** Buka atlas pada topik (`part` = id topik) atau objek 3D (`part` = "obj:<nama>"). */
export function openAnat(hub: HubView, _sys: string, part = "") {
	setAnatMode("jelajah"); S.group = -1; S.sel = -1; S.topic = "";
	if (part.startsWith("obj:")) {
		const o = objects().find((x) => x.n === part.slice(4)) ?? objects().find((x) => x.base === part.slice(4));
		if (o) { S.sel = o.i; S.tab = "info"; if (!S.layers.includes(o.sys)) S.layers = [...S.layers, o.sys]; }
	} else if (part.startsWith("grp:")) {
		const gi = groups().findIndex((g) => g.name === part.slice(4)); if (gi >= 0) { S.group = gi; S.tab = "info"; }
	} else if (part) {
		const t = TOPICS.find((x) => x.id === part);
		if (t) {
			S.topic = t.id; S.tab = "info";
			const ls = TOPIC_LAYERS[t.topic];
			if (ls) S.layers = hub.page === "medanat" ? [...new Set([...S.layers, ...ls])] : [...ls];
			for (const o of objsForTopic(t)) if (!S.layers.includes(o.sys)) S.layers.push(o.sys);
		}
	}
	S.pendingFocus = true; S.resetHidden = true;
	if (hub.page === "medanat") hub.renderPage(); else hub.navigate("medanat");
}
let DZ2A: Map<string, Ref[]> | null = null;
export function anatForDisease(id: string): Ref[] {
	if (!DZ2A) { DZ2A = new Map(); for (const t of TOPICS) for (const d of t.dz) { const a = DZ2A.get(d) ?? []; a.push(ref(t)); DZ2A.set(d, a); } }
	return DZ2A.get(id) ?? [];
}
let PF2A: Map<string, Ref[]> | null = null;
export function anatForPf(id: string): Ref[] {
	if (!PF2A) { PF2A = new Map(); for (const t of TOPICS) for (const x of t.pf) { const a = PF2A.get(x) ?? []; a.push(ref(t)); PF2A.set(x, a); } }
	return PF2A.get(id) ?? [];
}
/** Cari topik materi & struktur 3D (Indonesia, Latin, Inggris, istilah awam, salah ketik). */
export function anatSearch(q: string): Ref[] {
	const ws = nrm(q).split(" ").filter(Boolean); if (!ws.length) return [];
	const out: Ref[] = TOPICS.filter((t) => { const k = nrm(`${t.name} ${t.latin}`); return ws.every((w) => k.includes(w)); }).map(ref);
	const lay = new Map(LAYERS.map((l) => [l.id, l]));
	for (const h of search3(q, 40)) {
		if (out.length >= 40) break;
		if (h.group !== undefined) { out.push({ s: { id: "grp", name: "3D · Kelompok", icon: "🌳", color: "#64748b" }, p: { id: "grp:" + h.base.slice(2), name: h.name } }); continue; }
		const l = lay.get(h.o.sys)!; out.push({ s: { id: h.o.sys, name: `3D · ${l.label}`, icon: l.icon, color: l.color }, p: { id: "obj:" + h.o.n, name: nameOf(h.o.base) } });
	}
	return out;
}
export const anatStats = () => ({ objects: objects().length, bases: new Set(objects().map((o) => o.base)).size, topics: TOPICS.length });
export const anatTopics = () => TOPICS;

// ---------------------------------------------------------------- model HD (paket unduhan, di luar main.js)
const HDS = { st: "unknown" as "unknown" | "loading" | "absent" | "ready", dl: false, auto: false, msg: "" };
const hdCheck = (b: Uint8Array) => { const c = checkSource(b); return c.ok ? (c.profile === "hd" || (c.tris ?? 0) > 3e6 ? null : "bukan model HD") : c.err ?? "rusak"; };
async function getHD(hub: HubView) {
	if (HDS.dl) return; HDS.dl = true; HDS.msg = "Mengunduh model HD (±22 MB)… boleh tetap memakai atlas.";
	if (hub.page === "medanat") hub.renderPage();
	const b = await downloadPack(hub.plugin, HD_FILE, "model anatomi HD (±22 MB)", hdCheck, (t) => { HDS.msg = t; const x = document.querySelector(".mp-x3-hdbn .mp-grow"); if (x) x.textContent = t; });
	HDS.dl = false;
	if (b) { disposeAnat3D(); setSource(b); HDS.st = "ready"; HDS.msg = ""; new Notice("✅ Model anatomi HD terpasang — dipakai offline mulai sekarang"); }
	if (hub.page === "medanat") hub.renderPage();
}

// ================================================================ halaman
export function renderAnatomy(hub: HubView, el: HTMLElement) {
	registerAll(); setImgPlugin(hub.plugin);
	const wantHD = hub.plugin.data.settings.anatHD !== false;
	if (!wantHD && isHD()) { disposeAnat3D(); setSource(null); }
	if (wantHD && !isHD() && HDS.st === "unknown") {
		HDS.st = "loading";
		void readPack(hub.plugin, HD_FILE).then((b) => {
			const ok = b && checkSource(b).ok;
			if (ok) { disposeAnat3D(); setSource(b!); HDS.st = "ready"; }
			else { HDS.st = "absent"; if (Platform.isDesktop && !HDS.auto) { HDS.auto = true; void getHD(hub); } }
			if (hub.page === "medanat") hub.renderPage();
		});
	}
	const m = st(hub); m.anatSeen ??= {}; m.anatBest ??= {};
	const v = viewer(); const O = objects();
	el.addClass("mp-x3-page");

	// ---------- kepala ringkas
	const head = el.createDiv("mp-x3-head");
	const ht = head.createDiv("mp-grow");
	const mode0 = modeById(S.mode) ?? modeById("jelajah")!;
	ht.createEl("h2", { text: S.mode === "jelajah" ? "🫀 Anatomi 3D" : `${mode0.icon} ${mode0.label}` });
	const stats = anatStats();
	ht.createDiv({ cls: "mp-small mp-muted", text: `${stats.bases.toLocaleString("id-ID")} struktur bernama Latin + penjelasan Indonesia · ${systems().length} lapisan · ${MODES.length} mode` });
	const q = head.createDiv("mp-x3-quality");
	const tris = systems().reduce((a, s) => a + s.nt, 0);
	for (const [hd, lbl] of [[true, "HD"], [false, "Ringan"]] as [boolean, string][]) {
		const b = q.createEl("button", { cls: "mp-x3-qb" + (isHD() === hd ? " is-on" : ""), text: lbl, attr: { title: hd ? "Model detail tinggi (±6,9 juta segitiga)" : "Model ringan untuk HP lama (±1,5 juta segitiga)" } });
		b.onclick = () => {
			if (isHD() === hd) return;
			hub.plugin.data.settings.anatHD = hd; hub.plugin.requestSave();
			if (!hd) { disposeAnat3D(); setSource(null); new Notice("Beralih ke model ringan"); hub.renderPage(); return; }
			if (HDS.st === "absent") { void getHD(hub); return; }
			HDS.st = "unknown"; hub.renderPage();
		};
	}
	q.createSpan({ cls: "mp-x3-qtris", text: `${(tris / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt △` });
	if (wantHD && !isHD() && HDS.st !== "unknown" && HDS.st !== "loading") {
		const bn = el.createDiv("mp-x3-hdbn");
		bn.createSpan({ cls: "mp-grow", text: HDS.msg || "Model HD (±22 MB) belum diunduh — sekarang memakai model ringan. Unduh sekali, lalu bisa dipakai offline." });
		if (!HDS.dl) { const d = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Unduh HD" }); d.onclick = () => void getHD(hub); }
		const im = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Impor file" }); im.onclick = () => importPack(hub.plugin, HD_FILE, hdCheck, (b) => { disposeAnat3D(); setSource(b); HDS.st = "ready"; new Notice("✅ Model HD terpasang"); hub.renderPage(); });
		const r = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Tetap ringan" }); r.onclick = () => { hub.plugin.data.settings.anatHD = false; hub.plugin.requestSave(); hub.renderPage(); };
	}

	if (!v.ok) {
		el.createDiv({ cls: "mp-md-empty", text: "Perangkat ini tidak mendukung WebGL, jadi atlas 3D tidak bisa ditampilkan. Materi tetap bisa dibaca di bawah." });
		renderMateri(hub, el.createDiv("mp-x3-panel"), (t) => openAnat(hub, t.topic, t.id));
		return;
	}

	// ---------- tata letak
	const wrap = el.createDiv("mp-x3");
	const stage = wrap.createDiv("mp-x3-stage");
	const labelsEl = stage.createDiv("mp-a3-labels");
	const loading = stage.createDiv({ cls: "mp-x3-loading", text: isHD() ? "Memuat model 3D HD…" : "Memuat model 3D…" });
	const side = wrap.createDiv("mp-x3-side");
	const dock = side.createDiv("mp-x3-dock");
	const panel = side.createDiv("mp-x3-panel");

	// ---------- pencarian
	const sbox = stage.createDiv("mp-x3-search");
	const sic = sbox.createSpan("mp-x3-sic"); setIcon(sic, "search");
	const inp = sbox.createEl("input", { type: "text", cls: "mp-x3-sin", attr: { placeholder: "Cari: tulang kering, n. medianus, otot betis, jakun…", spellcheck: "false" } });
	inp.value = S.q;
	const sres = stage.createDiv("mp-x3-sres");
	const drawRes = () => {
		sres.empty(); const qq = S.q.trim();
		const isQuiz = modeById(S.mode)?.cat === "kuis";
		sres.toggleClass("is-open", qq.length > 1);
		if (qq.length < 2) return;
		if (isQuiz) { sres.createDiv({ cls: "mp-x3-sempty", text: "Pencarian dinonaktifkan selama kuis 😉" }); return; }
		const tops = TOPICS.filter((t) => nrm(`${t.name} ${t.latin}`).includes(nrm(qq))).slice(0, 3);
		const hits = search3(qq, 14);
		if (!hits.length && !tops.length) { sres.createDiv({ cls: "mp-x3-sempty", text: "Tidak ditemukan. Coba nama Latin, Indonesia, atau istilah awam." }); return; }
		for (const t of tops) { const b = sres.createEl("button", { cls: "mp-x3-sr" }); b.createSpan({ cls: "mp-x3-sri", text: tmeta(t).icon }); const tx = b.createDiv(); tx.createDiv({ cls: "mp-x3-srn", text: t.name }); tx.createDiv({ cls: "mp-x3-srl", text: `Materi · ${t.latin}` }); b.onclick = () => { S.q = ""; inp.value = ""; drawRes(); selectTopic(objsForTopicSafe(t), t); }; }
		const lay = new Map(LAYERS.map((l) => [l.id, l]));
		for (const h of hits) {
			const b = sres.createEl("button", { cls: "mp-x3-sr" });
			const l = h.group !== undefined ? { icon: "🌳", label: "Kelompok" } : lay.get(h.o.sys)!;
			b.createSpan({ cls: "mp-x3-sri", text: l.icon }); const tx = b.createDiv(); tx.createDiv({ cls: "mp-x3-srn", text: h.name });
			const la = h.group !== undefined ? latinOf(h.base.slice(2)) : latinFull(h.o.base);
			tx.createDiv({ cls: "mp-x3-srl", text: [l.label, la, h.group === undefined ? cleanEn(h.o.base) : ""].filter(Boolean).join(" · ") });
			b.onclick = () => { S.q = ""; inp.value = ""; drawRes(); if (ACTIVE !== "jelajah") switchMode("jelajah"); if (h.group !== undefined) selectGroup(h.group); else selectObj(h.o, true); };
		}
	};
	inp.oninput = () => { S.q = inp.value; drawRes(); };
	inp.onkeydown = (e) => { if (e.key === "Escape") { S.q = ""; inp.value = ""; drawRes(); } if (e.key === "Enter") (sres.querySelector(".mp-x3-sr") as HTMLButtonElement | null)?.click(); };

	// ---------- kubus pandang
	const cube = stage.createDiv("mp-x3-cube");
	for (const [t, lbl, id] of [["D", "Depan", "depan"], ["B", "Belakang", "belakang"], ["Ki", "Sisi kiri pasien", "kiri"], ["Ka", "Sisi kanan pasien", "kanan"], ["A", "Atas", "atas"], ["Bw", "Bawah", "bawah"]] as [string, string, Parameters<Atlas3D["view"]>[0]][]) {
		const b = cube.createEl("button", { cls: "mp-x3-cb", text: t, attr: { title: lbl, "aria-label": lbl } }); b.onclick = () => v.view(id);
	}

	// ---------- bilah alat
	const tools = stage.createDiv("mp-x3-tools");
	const tbtn = (icon: string, label: string, on: () => void, active = false) => { const b = tools.createEl("button", { cls: "mp-x3-tb" + (active ? " is-on" : ""), attr: { title: label, "aria-label": label } }); setIcon(b, icon); b.onclick = on; return b; };
	const toolBtns: Record<string, HTMLButtonElement> = {};
	const setTool = (t: typeof T.tool) => { T.tool = t; for (const [k, b] of Object.entries(toolBtns)) b.toggleClass("is-on", k === t); stage.toggleClass("is-crosshair", t !== "pilih"); hint(t === "pin" ? "Ketuk model untuk memasang pin" : t === "ukur" ? "Ketuk dua titik untuk mengukur jarak" : t === "trauma" ? "Ketuk struktur untuk menyembunyikannya (mengupas lapisan)" : null); if (t === "ukur") { S.tab = "ukur"; drawPanel(); } if (t === "pin") { S.tab = "pin"; drawPanel(); } };
	toolBtns.pilih = tbtn("mouse-pointer-2", "Pilih struktur", () => setTool("pilih"), T.tool === "pilih");
	toolBtns.trauma = tbtn("eraser", "Kupas: ketuk untuk menyembunyikan", () => setTool("trauma"), T.tool === "trauma");
	toolBtns.pin = tbtn("map-pin", "Pasang pin & catatan", () => setTool("pin"), T.tool === "pin");
	toolBtns.ukur = tbtn("ruler", "Penggaris 3D", () => setTool("ukur"), T.tool === "ukur");
	tools.createDiv("mp-x3-tsep");
	tbtn("scan", "Isolasi yang dipilih", () => { const os = selectedObjs(); if (os.length) { v.isolate(os); v.focus(os); refreshHidden(); } else toast("Pilih struktur dulu"); });
	tbtn("ghost", "Pudarkan yang lain", () => { const os = selectedObjs(); if (!os.length) { toast("Pilih struktur dulu"); return; } const keep = new Set(os.map((o) => o.sys)); for (const l of LAYERS) if (v.sys.has(l.id)) v.setOpacity(l.id, keep.has(l.id) ? 1 : 0.12); v.setGlow(os); toast("Lapisan lain dipudarkan — atur lagi di tab Lapisan"); });
	const xb = tbtn("scan-eye", "Tembus pandang kulit & otot", () => { S.xray = !S.xray; xb.toggleClass("is-on", S.xray); applyOpacity(); }, S.xray);
	const cb = tbtn("scissors", "Potongan (sagital/koronal/aksial)", () => { S.clipOpen = !S.clipOpen; cb.toggleClass("is-on", S.clipOpen); clipBar.toggleClass("is-open", S.clipOpen); if (!S.clipOpen) { S.clip = "none"; applyClip(); } }, S.clipOpen);
	const lb = tbtn("tag", "Label", () => { v.labelOn = !v.labelOn; lb.toggleClass("is-on", v.labelOn); v.requestRender(); }, v.labelOn);
	const pal = tbtn("palette", "Warna fungsi otot & lobus otak", () => { S.alt = !S.alt; pal.toggleClass("is-on", S.alt); v.setAltColors(S.alt); }, S.alt);
	tbtn("eye", "Tampilkan semua yang disembunyikan", () => { v.showAll(); refreshHidden(); });
	tbtn("rotate-ccw", "Reset tampilan", () => { v.view("depan"); v.setGlow([]); });
	tools.createDiv("mp-x3-tsep");
	tbtn("image-down", "Simpan gambar beranotasi ke catatan", () => void exportImage(ctx, selName() || "Atlas 3D", true));
	tbtn("maximize", "Layar penuh", () => { wrap.toggleClass("is-full", !wrap.hasClass("is-full")); v.requestRender(); });

	// ---------- potongan
	const clipBar = stage.createDiv("mp-x3-clip" + (S.clipOpen ? " is-open" : ""));
	const cpre = clipBar.createDiv("mp-x3-cpre");
	for (const [val, lbl] of [["z", "Koronal"], ["x", "Sagital"], ["y", "Aksial"]] as ["z" | "x" | "y", string][]) {
		const b = cpre.createEl("button", { cls: "mp-x3-cp" + (S.clip === val ? " is-on" : ""), text: lbl });
		b.onclick = () => { S.clip = S.clip === val ? "none" : val; S.clipT = val === "y" ? 0.75 : 0.5; cpre.querySelectorAll(".mp-x3-cp").forEach((x) => x.removeClass("is-on")); if (S.clip !== "none") b.addClass("is-on"); applyClip(); if (S.clip === "y") v.view("atas"); else if (S.clip === "x") v.view("kanan"); else if (S.clip === "z") v.view("depan"); };
	}
	const flip = cpre.createEl("button", { cls: "mp-x3-cp", text: "⇄", attr: { title: "Balik sisi potongan" } }); flip.onclick = () => { S.clipFlip = !S.clipFlip; applyClip(); };
	const clipR = clipBar.createEl("input", { type: "range", cls: "mp-x3-crange", attr: { min: "0", max: "1", step: "0.002", "aria-label": "Posisi potongan" } });
	clipR.value = String(S.clipT);
	clipR.oninput = () => { S.clipT = Number(clipR.value); applyClip(); };
	function applyClip() { v.setClip(S.clip, S.clipT, S.clipFlip); clipR.toggleClass("is-hidden", S.clip === "none"); clipR.value = String(S.clipT); }

	// ---------- catatan sembunyi, petunjuk, toast
	const hiddenNote = stage.createDiv("mp-x3-hid");
	const hintEl = stage.createDiv("mp-x3-hint is-hidden");
	const toastEl = stage.createDiv("mp-x3-toast");
	let toastT = 0;
	function toast(t: string) { toastEl.setText(t); toastEl.addClass("is-on"); window.clearTimeout(toastT); toastT = window.setTimeout(() => toastEl.removeClass("is-on"), 2600); }
	function hint(t: string | null) { hintEl.toggleClass("is-hidden", !t); hintEl.setText(t ?? ""); }
	function refreshHidden() {
		const n = O.filter((o) => !o.defHidden && v.isHidden(o) && S.layers.includes(o.sys)).length;
		hiddenNote.empty(); hiddenNote.toggleClass("is-hidden", !n);
		if (n) { hiddenNote.createSpan({ text: `${n} disembunyikan · ` }); const a = hiddenNote.createEl("a", { text: "tampilkan" }); a.onclick = () => { v.showAll(); refreshHidden(); }; }
	}

	// ---------- konteks mode
	const ctx: Ctx = {
		hub, v, stage,
		layers: () => S.layers,
		setLayers: (ls) => { S.layers = [...new Set(ls)]; syncLayers(); if (S.mode === "jelajah" && S.tab === "lapisan") drawPanel(); },
		xray: (on) => { S.xray = on; xb.toggleClass("is-on", on); applyOpacity(); },
		redraw: () => drawPanel(),
		select: (o, focus) => { if (o) selectObj(o, !!focus, true); else { v.select(null); S.sel = -1; drawPanel(); } },
		refreshHidden, toast, hint,
	};

	// ---------- lapisan & opasitas
	function applyOpacity() {
		for (const l of LAYERS) if (v.sys.has(l.id)) { const base = S.opac[l.id] ?? 1; const xr = S.xray && (l.id === "9" || l.id === "4") ? (l.id === "9" ? 0.14 : 0.13) : 1; v.setOpacity(l.id, Math.min(base, xr)); }
	}
	function syncLayers() { for (const l of LAYERS) v.setVisible(l.id, S.layers.includes(l.id)); applyOpacity(); refreshHidden(); }
	const selectedObjs = (): AObj[] => S.sel >= 0 ? [O[S.sel]] : S.group >= 0 ? objsUnder(S.group).map((i) => O[i]) : S.topic ? objsForTopicSafe(TOPICS.find((t) => t.id === S.topic)!) : [];
	const selName = () => S.sel >= 0 ? nameOf(O[S.sel]) : "";

	const markSeen = (o: AObj) => { const a = (m.anatSeen!["3d"] ??= []); if (!a.includes(o.base)) { a.push(o.base); if (a.length > 5000) a.shift(); hub.plugin.requestSave(); } };
	function selectObj(o: AObj | null, focus = false, keepMode = false) {
		S.sel = o ? o.i : -1; S.group = -1; S.topic = "";
		v.select(o); v.setGlow([]);
		if (o) { markSeen(o); if (!S.layers.includes(o.sys)) { S.layers.push(o.sys); syncLayers(); } v.show([o]); if (focus) v.focus([o]); if (!keepMode || S.mode === "jelajah") S.tab = "info"; }
		drawPanel();
	}
	function selectGroup(gi: number) {
		S.group = gi; S.sel = -1; S.topic = "";
		const os = objsUnder(gi).map((i) => O[i]);
		for (const o of os) if (!S.layers.includes(o.sys)) S.layers.push(o.sys);
		syncLayers(); v.show(os.filter((o) => !o.defHidden));
		v.select(null, os.map((o) => o.i), shortName(groups()[gi].name)); v.focus(os);
		S.tab = "info"; drawPanel();
	}
	function selectTopic(os: AObj[], t: AnatTopic, focus = true) {
		S.topic = t.id; S.sel = -1; S.group = -1;
		for (const o of os) if (!S.layers.includes(o.sys)) S.layers.push(o.sys);
		syncLayers();
		if (os.length && !t.t.includes("sys:9")) { v.show(os); v.select(os.length === 1 ? os[0] : null, os.length > 1 ? os.map((o) => o.i) : [], t.name); if (focus) v.focus(os); } else v.select(null);
		S.tab = "info"; drawPanel();
	}

	// ---------- ketukan
	v.opts.onPick = (o, ev) => {
		const md = modeById(S.mode);
		if (S.mode === "jelajah" || !md) {
			if (T.tool === "pin") { const h = v.surfaceAt(ev.x, ev.y, true); if (h) addPinAt(ctx, h.p, shortName(h.o), h.o.base); return; }
			if (T.tool === "ukur") { rulerTap(ctx, ev); return; }
			if (T.tool === "trauma") { if (o) { v.hide([o]); refreshHidden(); toast(`Disembunyikan: ${shortName(o)}`); } return; }
			selectObj(o); return;
		}
		if (md.pick) { md.pick(ctx, o, ev); return; }
		if (o) toast(nameOf(o));
	};
	v.onPin = (id) => {
		if (id.startsWith("pin:")) { T.editPin = id.slice(4); if (S.mode !== "jelajah") switchMode("jelajah"); S.tab = "pin"; drawPanel(); return; }
		modeById(S.mode)?.pin?.(ctx, id);
	};

	// ---------- dok kategori & mode
	function drawDock() {
		dock.empty();
		const cats = dock.createDiv("mp-x3-cats");
		for (const [id, ic, lbl] of CATS) {
			const b = cats.createEl("button", { cls: "mp-x3-cat" + (S.cat === id ? " is-on" : ""), attr: { "data-cat": id } });
			b.createSpan({ text: ic }); b.createSpan({ cls: "mp-x3-catl", text: lbl });
			b.onclick = () => { S.cat = id; if (id === "jelajah") switchMode("jelajah"); drawDock(); if (id !== "jelajah" && modeById(S.mode)?.cat !== id) drawModeList(); };
		}
	}
	function drawModeList() {
		panel.empty();
		const list = MODES.filter((x) => x.cat === S.cat);
		const cat = CATS.find((c) => c[0] === S.cat)!;
		panel.createDiv({ cls: "mp-x3-ph", text: `${cat[1]} ${cat[2]}` });
		const g = panel.createDiv("mp-x3-modes");
		for (const md of list) {
			const b = g.createEl("button", { cls: "mp-x3-mode" + (S.mode === md.id ? " is-on" : ""), attr: { "data-mode": md.id } });
			b.createDiv({ cls: "mp-x3-mi", text: md.icon }); const t = b.createDiv(); t.createDiv({ cls: "mp-x3-mn", text: md.label }); t.createDiv({ cls: "mp-x3-md", text: md.desc });
			b.onclick = () => switchMode(md.id);
		}
	}
	function resetViewerForMode() {
		v.onFrame = null; v.clearProps(); v.overlay = null; v.lines = []; v.pins = []; v.setGlow([]); v.select(null); v.quiz = false;
		if (v.style !== "normal") v.setStyle("normal");
		stage.removeClass("is-xray", "is-edu", "is-ar"); hint(null); clearRuler(ctx);
		S.opac = {}; applyOpacity(); v.recolor(); syncPins(ctx);
	}
	function switchMode(id: string) {
		const prev = modeById(ACTIVE);
		try { prev?.exit?.(ctx); } catch (e) { console.warn(e); }
		resetViewerForMode();
		S.mode = id; ACTIVE = id; const md = modeById(id)!; S.cat = md.cat; S.sel = -1; S.group = -1; S.topic = "";
		if (id !== "jelajah") T.tool = "pilih";
		if (md.layers) { S.layers = [...md.layers]; syncLayers(); }
		try { md.enter?.(ctx); } catch (e) { console.error(e); toast("Mode gagal dimulai: " + (e as Error).message); }
		const h2 = el.querySelector(".mp-x3-head h2"); if (h2) h2.textContent = id === "jelajah" ? "🫀 Anatomi 3D" : `${md.icon} ${md.label}`;
		drawDock(); drawPanel();
	}

	// ---------- panel
	function drawPanel() {
		const keep = panel.scrollTop; panel.empty();
		const md = modeById(S.mode);
		if (S.mode !== "jelajah" && md) {
			const back = panel.createDiv("mp-x3-back"); const b = back.createEl("button", { cls: "mp-x3-backb", text: `← ${CATS.find((c) => c[0] === md.cat)?.[2] ?? "Mode"}` }); b.onclick = () => { S.cat = md.cat; drawModeList(); };
			const x = back.createEl("button", { cls: "mp-x3-backb", text: "✕ Keluar mode" }); x.onclick = () => switchMode("jelajah");
			const body = panel.createDiv("mp-x3-pbody");
			try { md.panel(ctx, body); } catch (e) { console.error(e); body.createDiv({ cls: "mp-x3-empty", text: "Panel gagal dimuat: " + (e as Error).message }); }
			panel.scrollTop = keep; return;
		}
		const tabs = panel.createDiv("mp-x3-ptabs");
		for (const [id, lbl] of [["info", "ℹ️ Info"], ["lapisan", "🗂️ Lapisan"], ["materi", "📚 Materi"], ["daftar", "🌳 Struktur"], ["pin", "📍 Pin"], ["ukur", "📏 Ukur"]] as [Tab, string][]) {
			const b = tabs.createEl("button", { cls: "mp-x3-ptab" + (S.tab === id ? " is-on" : ""), attr: { "data-tab": id } });
			const sp = lbl.indexOf(" "); b.createSpan({ cls: "mp-x3-pti", text: lbl.slice(0, sp) }); b.createSpan({ cls: "mp-x3-ptl", text: lbl.slice(sp + 1) });
			b.onclick = () => { S.tab = id; if (id === "ukur") T.tool = "ukur"; else if (T.tool === "ukur") T.tool = "pilih"; for (const [k, bb] of Object.entries(toolBtns)) bb.toggleClass("is-on", k === T.tool); drawPanel(); };
		}
		const body = panel.createDiv("mp-x3-pbody");
		const act = { selectGroup, selectTopic: (t: AnatTopic) => selectTopic(objsForTopicSafe(t), t), selectObj: (o: AObj) => selectObj(o, true), refresh: () => { refreshHidden(); drawPanel(); }, clear: () => selectObj(null) };
		if (S.tab === "lapisan") { layerPanel(body); return; }
		if (S.tab === "materi") { renderMateri(hub, body, (t) => selectTopic(objsForTopicSafe(t), t), m.anatSeen?.["3d"] ?? []); return; }
		if (S.tab === "daftar") { renderTree(body, () => S.layers, (o) => selectObj(o, true), selectGroup); return; }
		if (S.tab === "pin") { pinsPanel(ctx, body, () => ({ layers: [...S.layers], cam: v.getCam(), hidden: O.filter((o) => !o.defHidden && v.isHidden(o)).map((o) => o.n), clip: S.clip, clipT: S.clipT, sel: S.sel >= 0 ? O[S.sel].n : undefined }), (ss) => { S.layers = [...ss.layers]; syncLayers(); v.showAll(); v.hide(O.filter((o) => ss.hidden.includes(o.n))); S.clip = ss.clip as typeof S.clip; S.clipT = ss.clipT; S.clipOpen = S.clip !== "none"; clipBar.toggleClass("is-open", S.clipOpen); applyClip(); v.setCam(ss.cam); syncPins(ctx); const so = ss.sel ? O.find((o) => o.n === ss.sel) : null; if (so) selectObj(so); refreshHidden(); new Notice(`📂 Sesi "${ss.name}" dibuka`); }); return; }
		if (S.tab === "ukur") { rulerPanel(ctx, body); return; }
		if (S.sel >= 0) { objCard3(ctx, body, O[S.sel], act); panel.scrollTop = 0; return; }
		if (S.group >= 0) { groupCard3(ctx, body, S.group, act); return; }
		if (S.topic) { const t = TOPICS.find((x) => x.id === S.topic); if (t) { topicCard3(ctx, body, t); return; } }
		const e = body.createDiv("mp-x3-welcome");
		e.createDiv({ cls: "mp-x3-wi", text: "👆" });
		e.createDiv({ cls: "mp-strong", text: "Ketuk struktur pada model" });
		e.createDiv({ cls: "mp-small mp-muted", text: "Seret untuk memutar · cubit/scroll untuk memperbesar · dua jari/klik kanan untuk menggeser · ketuk dua kali untuk fokus. Cari dengan nama Latin, Indonesia, atau istilah awam." });
		const tips = e.createDiv("mp-x3-chips");
		for (const t of TOPICS.filter((x) => x.t.length).sort(() => Math.random() - 0.5).slice(0, 6)) { const b = tips.createEl("button", { cls: "mp-x3-chip", text: `${tmeta(t).icon} ${t.name}` }); b.onclick = () => selectTopic(objsForTopicSafe(t), t); }
		const qk = e.createDiv("mp-x3-quick");
		for (const [id, lbl] of [["q:spot", "⏱️ Spot test OSCE"], ["c:injeksi", "💉 Titik injeksi"], ["a:jantung", "🫀 Siklus jantung"], ["i:ct", "🩻 CT berdampingan"], ["b:tur", "🎧 Tur suara"]]) { const b = qk.createEl("button", { cls: "mp-x3-qk", text: lbl }); b.onclick = () => switchMode(id); }
	}
	function layerPanel(el2: HTMLElement) {
		el2.createDiv({ cls: "mp-x3-ph", text: "🗂️ Lapisan sistem" });
		const pr = el2.createDiv("mp-x3-chips");
		for (const p of PRESETS) { const on = p.on.length === S.layers.length && p.on.every((x) => S.layers.includes(x)); const b = pr.createEl("button", { cls: "mp-x3-chip" + (on ? " is-on" : ""), text: p.label }); b.onclick = () => { S.layers = [...p.on]; S.opac = {}; v.showAll(); syncLayers(); drawPanel(); }; }
		for (const l of LAYERS) {
			const on = S.layers.includes(l.id);
			const row = el2.createDiv("mp-x3-layer" + (on ? " is-on" : ""));
			row.style.setProperty("--c", l.color);
			const ck = row.createEl("button", { cls: "mp-x3-lck", attr: { "aria-pressed": String(on), "data-id": l.id } }); ck.setText(on ? "✓" : "");
			ck.onclick = () => { S.layers = on ? S.layers.filter((x) => x !== l.id) : [...S.layers, l.id]; syncLayers(); drawPanel(); };
			const nm = row.createDiv("mp-x3-lname"); nm.createSpan({ text: `${l.icon} ${l.label}` });
			const sl = row.createEl("input", { type: "range", cls: "mp-x3-lop", attr: { min: "0.05", max: "1", step: "0.05", "aria-label": `Opasitas ${l.label}` } }); sl.value = String(S.opac[l.id] ?? 1); sl.disabled = !on;
			sl.oninput = () => { S.opac[l.id] = Number(sl.value); applyOpacity(); };
			const solo = row.createEl("button", { cls: "mp-x3-lsolo", text: "Solo", attr: { title: "Tampilkan hanya lapisan ini" } }); solo.onclick = () => { S.layers = [l.id]; syncLayers(); drawPanel(); };
		}
		const r = el2.createDiv("mp-x3-row");
		const a = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Tampilkan semua struktur" }); a.onclick = () => { v.showAll(); refreshHidden(); };
		const b2 = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Reset opasitas" }); b2.onclick = () => { S.opac = {}; applyOpacity(); drawPanel(); };
		el2.createDiv({ cls: "mp-small mp-muted", text: "Geser penggeser untuk membuat lapisan tembus pandang. Struktur yang disembunyikan bawaan (fasia, bursa, pleura) bisa ditampilkan dari tab Struktur." });
	}

	// ---------- pasang kanvas & muat
	v.labelText = (o) => shortName(o);
	v.attach(stage, labelsEl);
	drawDock(); drawPanel(); drawRes(); refreshHidden();
	window.setTimeout(() => {
		try {
			syncLayers(); applyClip();
			if (S.alt !== v.altColors) v.setAltColors(S.alt);
			loading.remove();
			if (S.resetHidden) { v.showAll(); S.resetHidden = false; }
			// (re)masuk mode aktif
			const target = S.mode;
			if (ACTIVE) { try { modeById(ACTIVE)?.exit?.(ctx); } catch { /* */ } }
			ACTIVE = "";
			if (target !== "jelajah") { switchMode(target); return; }
			ACTIVE = "jelajah"; resetViewerForMode();
			if (S.sel >= 0) { const o = O[S.sel]; v.show([o]); v.select(o); if (S.pendingFocus) v.focus([o], false); }
			else if (S.topic) { const t = TOPICS.find((x) => x.id === S.topic); if (t) selectTopic(objsForTopicSafe(t), t, S.pendingFocus); }
			else if (S.group >= 0) selectGroup(S.group);
			S.pendingFocus = false; syncPins(ctx); refreshHidden(); drawPanel();
		} catch (e) { console.error(e); loading.setText("Gagal memuat model 3D: " + (e as Error).message); }
	}, 30);
	disclaimer(el);
	attribution(el);
	void pins;
}
function objsForTopicSafe(t: AnatTopic | undefined): AObj[] { if (!t) return []; try { return objsForTopic(t); } catch { return []; } }

function attribution(el: HTMLElement) {
	const a = el.createDiv("mp-a3-attr mp-small mp-muted");
	a.createSpan({ text: "Model 3D: " });
	a.createEl("a", { text: "Z-Anatomy", href: "https://github.com/Z-Anatomy/Models-of-human-anatomy" });
	a.createSpan({ text: " (G. Kervyn, M. Zielinski), turunan " });
	a.createEl("a", { text: "BodyParts3D", href: "https://lifesciencedb.jp/bp3d/" });
	a.createSpan({ text: " © DBCLS — CC BY-SA. Definisi asli: Wikipedia (CC BY-SA). Penjelasan Indonesia: tim MedPro (merujuk Terminologia Anatomica, Wikipedia, buku ajar). Gambar medis: Wikimedia Commons (lisensi bebas, sumber dicantumkan pada tiap gambar). Model disederhanakan untuk MedPro; dibagikan ulang dengan lisensi CC BY-SA 4.0." });
}
export type { Mode };
