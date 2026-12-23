/**
 * Atlas anatomi 3D MedPro 5.7 — tubuh LENGKAP laki-laki dan perempuan, masing-masing versi Ringan & HD.
 * Laki-laki: Z-Anatomy (turunan BodyParts3D, CC BY-SA 4.0). Perempuan: komposit MedPro dari Z-Anatomy + HRA (HuBMAP).
 * Tampilan imersif: kubus orientasi 3D, dok lapisan, potongan padat berlabel (dengan level vertebra), diseksi lapis
 * demi lapis, urai, sorot nama saat kursor diam, pintasan keyboard, halaman Regio tubuh, pencarian awam/Latin/salah
 * ketik, kartu info Indonesia, pin & sesi, penggaris, ekspor gambar, serta mode kuis, klinis, pencitraan, animasi, belajar.
 */
import { Notice, Platform, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { Atlas3D, OBLIQUE_VIEWS } from "./anat3d-viewer";
import { COLOR_MODES, LIGHTS, type ColorMode, type LightPreset } from "./anat3d-look";
import type { MedProSettings } from "./main";
import { AObj, checkSource, cleanEn, groups, head, isFemale, isFemaleHD, isHD, latinFull, latinOf, modelBounds, nameOf, objects, objsUnder, prefetchGeo, setSource, shortName, systems } from "./anat3d-store";
import { downloadPack, FEMALE_FILE, FEMALE_HD_FILE, HD_FILE, importPack, OLD_FEMALE_FILE, packExists, packPath, readPack } from "./packs";
import { CLIN_MODES, ClinCtx, ClinMode, clinEnter, clinExit, clinPanel, clinPick } from "./f-clin3d";
import { AnatTopic, TOPICS } from "./anat3d-content";
import { disclaimer, med } from "./medis";
import { nrm } from "./med-ui";
import { NAV, CATS, Ctx, Mode, MODES, modeById, regMode } from "./anat3/ctx";
import { LAYERS, PRESETS, PRESETS_F, TOPIC_LAYERS, objsForTopic, renderMateri, renderTree, tmeta } from "./anat3/topics";
import { groupCard3, objCard3, topicCard3 } from "./anat3/info";
import { T, addPinAt, exportImage, pins, pinsPanel, rulerPanel, rulerTap, syncPins, clearRuler } from "./anat3/tools";
import { search3 } from "./anat3/search";
import { registerClin3 } from "./anat3/clin3";
import { registerQuiz3 } from "./anat3/quiz3";
import { registerAnim3 } from "./anat3/anim3";
import { registerCitra3 } from "./anat3/citra3";
import { registerBelajar3 } from "./anat3/belajar3";
import { setImgPlugin } from "./anat3/img3";
import { available as studioAvailable, organDef, registerOrgan3, studioOpen, STUDIO_GROUPS } from "./anat3/organ3";
import { registerKlinis56 } from "./anat3/klinis56";
import { registerSaraf57 } from "./anat3/saraf57";
import { registerKlinis58 } from "./anat3/klinis58";
import { registerKlinis58b } from "./anat3/klinis58b";
import { registerFisik58 } from "./anat3/fisik58";
import { registerFisik58b } from "./anat3/fisik58b";
import { registerCitra58 } from "./anat3/citra58";
import { registerBelajar58 } from "./anat3/belajar58";
import { registerBelajar58b } from "./anat3/belajar58b";
import { registerCompare58 } from "./anat3/compare58";
import { installUX, resumeButton, ux, uxName, uxOptions, type UXHost } from "./anat3/ux58";
import { boundsOf } from "./anat3/spec";
import { saatLepas } from "./ui/lepas";

type Tab = "info" | "lapisan" | "materi" | "daftar" | "pin" | "ukur";
type Axis = "none" | "x" | "y" | "z";
const S = {
	mode: "jelajah", tab: "info" as Tab, cat: "jelajah", layers: ["1", "8", "5"] as string[], opac: {} as Record<string, number>,
	sel: -1, selN: "", group: -1, groupN: "", topic: "", q: "", xray: false, clip: "none" as Axis, clipT: 0.5, clipFlip: false, clipOpen: false,
	alt: false, pendingFocus: true, resetHidden: false,
	/** 5.6: urai (explode) */ explode: 0, exOpen: false,
	/** 5.7: diseksi (kedalaman cm), label irisan, bantuan, cari mode, sorot saat diam, render */
	peelOpen: false, peel: 0, peelBox: false, secLab: true, help: false, mq: "", hover: true, solid: true, rim: true,
	/** 7.3: lembar bawah HP, panel tampilan, antarmuka disembunyikan, kamera dikunci */
	sheet: "min" as "min" | "half" | "full", lookOpen: false, clean: false, camLock: false,
};
/** 5.7: label pendek dok lapisan. */
const DOCK_LABEL: Record<string, string> = { "9": "Kulit", "4": "Otot", "1": "Tulang", "3": "Sendi", "5": "Pembuluh", "7": "Saraf", "8": "Organ", "6": "Limfoid", "10": "Reproduksi", "11": "Hamil" };
/** 5.6: lapisan bawaan per model. */
const DEF_LAYERS = { m: ["1", "8", "5"], f: ["1", "8", "5", "10"] };
/** 5.7: apakah mode dapat dipakai pada model — model perempuan 5.7 lengkap menjalankan semua mode kecuali `maleOnly`. */
function fits(m: Mode | undefined, f: boolean) {
	if (!m) return true; const ms = m.models ?? ["m"];
	return f ? ms.includes("f") || (ms.includes("m") && !m.maleOnly) : ms.includes("m");
}
/** Reset pilihan & tampilan saat jenis kelamin model berganti. */
function resetForModel(f: boolean) {
	S.sel = -1; S.selN = ""; S.group = -1; S.groupN = ""; S.topic = ""; S.q = ""; S.opac = {}; S.clip = "none"; S.clipOpen = false; S.explode = 0; S.exOpen = false; S.peel = 0; S.peelOpen = false;
	S.layers = [...(f ? DEF_LAYERS.f : DEF_LAYERS.m)]; S.pendingFocus = true; S.resetHidden = true;
	if (!fits(modeById(S.mode), f)) { S.mode = "jelajah"; S.cat = "jelajah"; }
}
/** 5.7: pertahankan pilihan (berdasarkan nama) saat kualitas model berganti (Ringan ↔ HD). */
function remapSelection() {
	const O = objects();
	if (S.selN) { const o = O.find((x) => x.n === S.selN); S.sel = o ? o.i : -1; if (!o) S.selN = ""; }
	if (S.groupN) { const gi = groups().findIndex((g) => g.name === S.groupN); S.group = gi; if (gi < 0) S.groupN = ""; }
}
interface AnatState { anatSeen?: Record<string, string[]>; anatBest?: Record<string, number> }
const st = (hub: HubView) => med(hub.plugin) as ReturnType<typeof med> & AnatState;

let V: Atlas3D | null = null;
/** 7.3: terapkan pilihan tampilan tersimpan ke penampil (hanya bila berbeda — mengganti warna menghitung ulang semua verteks). */
function applyLookSettings(v: Atlas3D, s: MedProSettings) {
	const mode = (s.anatLook as ColorMode) || "medis";
	if (v.look.mode !== mode) v.setLook({ mode, custom: v.look.custom });
	const lp = (s.anatLight as LightPreset) || "studio";
	if (v.lightPreset !== lp) v.setLighting(lp);
	const ao = s.anatAO !== false; if (v.aoOn !== ao) v.setAO(ao);
	const hair = !!s.anatHair; if (v.showHair !== hair) v.setHair(hair);
}
const BGS: [string, string, string][] = [["", "Otomatis", ""], ["navy", "Biru tua", "radial-gradient(120% 90% at 50% 35%, #18243a 0%, #0c1320 70%)"], ["arang", "Arang", "radial-gradient(120% 90% at 50% 35%, #2a2d33 0%, #17191d 75%)"], ["abu", "Abu lembut", "radial-gradient(120% 90% at 50% 35%, #f1f2f4 0%, #dfe2e7 80%)"], ["putih", "Putih klinis", "#fbfcfd"]];
/** Latar kanvas: pilihan pengguna, atau latar preset cahaya, atau bawaan tema. */
function stageBg(s: MedProSettings): string { const b = BGS.find((x) => x[0] === (s.anatBg ?? "")); if (b && b[2]) return b[2]; const lp = LIGHTS[(s.anatLight as LightPreset) || "studio"]; return lp?.bg ?? ""; }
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
	regMode({ models: ["m", "f"], id: "jelajah", cat: "jelajah", icon: "🔍", label: "Jelajah bebas", desc: "Putar, perbesar, ketuk struktur untuk melihat nama Latin, penjelasan Indonesia, dan relevansi klinisnya.", panel: () => undefined });
	registerQuiz3();
	for (const id of ["q:tunjuk", "q:nama", "q:spot"]) { const md = modeById(id); if (md) md.models = ["m", "f"]; }
	for (const [id, ic, lbl] of CLIN_MODES) {
		const desc: Record<string, string> = { lead: "Posisi elektroda EKG 12 sadapan, monitor, pad defibrilator, dan titik prosedur darurat.", bakar: "Hitung luas luka bakar langsung di tubuh 3D (%TBSA) beserta resusitasi cairan.", dermatom: "Peta dermatom dan nyeri alih pada kulit.", neuro: "Lokalisasi lesi neurologis dari gejala.", ausk: "Titik auskultasi jantung dan paru.", pocus: "Posisi probe USG POCUS (eFAST, BLUE, RUSH).", visum: "Pencatatan luka untuk visum et repertum." };
		const cm = id as ClinMode;
		regMode({ id, cat: "klinis", icon: ic, label: lbl, desc: desc[id] ?? "", enter: (c) => clinEnter(cm, c.v, clinCtx(c)), exit: (c) => clinExit(c.v), panel: (c, el) => clinPanel(cm, c.hub, el, c.v, clinCtx(c)), pick: (c, o, ev) => clinPick(cm, c.hub, c.v, o, ev, () => c.redraw()) });
	}
	registerClin3(); registerCitra3(); registerAnim3(); registerBelajar3();
	registerOrgan3();
	registerKlinis56();
	registerSaraf57();
	registerKlinis58(); registerKlinis58b(); registerFisik58(); registerFisik58b(); registerCitra58(); registerBelajar58(); registerBelajar58b(); registerCompare58();
	for (const id of ["i:rontgen"]) { const md = modeById(id); if (md) md.models = ["m", "f"]; }
}
const clinCtx = (c: Ctx): ClinCtx => ({ setLayers: (ls) => c.setLayers(ls), xray: (on) => c.xray(on), redraw: () => c.redraw() });

/** Atur mode atlas tanpa navigasi (dipakai hub saat masuk halaman Luka bakar/Dermatom/Lesi neuro/Elektroda). */
export function setAnatMode(mode: string) { if (S.mode !== mode) { S.mode = mode; S.sel = -1; S.selN = ""; S.group = -1; S.groupN = ""; S.topic = ""; const m = modeById(mode); S.cat = m?.cat ?? "jelajah"; } }
/** Buka atlas langsung pada mode tertentu. */
export function openAnatMode(hub: HubView, mode: ClinMode | string) { setAnatMode(mode); S.pendingFocus = false; if (hub.page === "medanat") hub.renderPage(); else hub.navigate("medanat"); }
/** Buka atlas dengan lapisan tertentu (Lab Anatomi). */
export function openAnatLayers(hub: HubView, layers: string[]) { setAnatMode("jelajah"); S.layers = [...layers]; S.pendingFocus = true; S.resetHidden = true; if (hub.page === "medanat") hub.renderPage(); else hub.navigate("medanat"); }
/** 5.7: buka Studio organ pada regio tertentu (mis. "mata", "mulut"). */
export function openAnatRegion(hub: HubView, id: string) { studioOpen(id); setAnatMode("o:studio"); S.cat = "regio"; S.pendingFocus = false; if (hub.page === "medanat") hub.renderPage(); else hub.navigate("medanat"); }

// ---------------------------------------------------------------- API untuk modul lain (bentuk {s, p} dipertahankan)
type Ref = { s: { id: string; name: string; icon: string; color: string }; p: { id: string; name: string } };
const ref = (t: AnatTopic): Ref => ({ s: { id: t.topic, ...tmeta(t) }, p: { id: t.id, name: t.name } });
/** Buka atlas pada topik (`part` = id topik) atau objek 3D (`part` = "obj:<nama>"). */
export function openAnat(hub: HubView, _sys: string, part = "") {
	setAnatMode("jelajah"); S.group = -1; S.groupN = ""; S.sel = -1; S.selN = ""; S.topic = "";
	if (part.startsWith("obj:")) {
		const o = objects().find((x) => x.n === part.slice(4)) ?? objects().find((x) => x.base === part.slice(4));
		if (o) { S.sel = o.i; S.selN = o.n; S.tab = "info"; if (!S.layers.includes(o.sys)) S.layers = [...S.layers, o.sys]; }
	} else if (part.startsWith("grp:")) {
		const gi = groups().findIndex((g) => g.name === part.slice(4)); if (gi >= 0) { S.group = gi; S.groupN = groups()[gi].name; S.tab = "info"; }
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

// ================================================================ 5.7: paket model (laki-laki HD, perempuan Ringan & HD)
type MKey = "m" | "mhd" | "f" | "fhd";
type PKey = Exclude<MKey, "m">;
const PFILE: Record<PKey, string> = { mhd: HD_FILE, f: FEMALE_FILE, fhd: FEMALE_HD_FILE };
const PLABEL: Record<PKey, string> = { mhd: "model laki-laki HD (±22 MB)", f: "model perempuan ringan (±7,4 MB)", fhd: "model perempuan HD (±23 MB)" };
const PK: Record<PKey, { st: "unknown" | "loading" | "absent" | "ready"; dl: boolean; auto: boolean; msg: string }> = {
	mhd: { st: "unknown", dl: false, auto: false, msg: "" }, f: { st: "unknown", dl: false, auto: false, msg: "" }, fhd: { st: "unknown", dl: false, auto: false, msg: "" },
};
const CHECK: Record<PKey, (b: Uint8Array) => string | null> = {
	mhd: (b) => { const c = checkSource(b); if (!c.ok) return c.err ?? "rusak"; if (c.profile === "female") return "bukan model laki-laki"; return c.profile === "hd" || (c.tris ?? 0) > 3e6 ? null : "bukan model HD"; },
	f: (b) => { const c = checkSource(b); if (!c.ok) return c.err ?? "rusak"; if (c.profile !== "female") return "bukan model perempuan"; return c.full && (c.gen ?? 1) >= 2 ? null : "model perempuan versi lama (5.6)"; },
	fhd: (b) => { const e = CHECK.f(b); if (e) return e; return (checkSource(b).tris ?? 0) > 3e6 ? null : "bukan model HD"; },
};
/** Model yang sedang dimuat. */
const curKey = (): MKey => (isFemale() ? (isFemaleHD() ? "fhd" : "f") : isHD() ? "mhd" : "m");
/** Model yang diinginkan pengguna (jenis kelamin × kualitas). */
function wantKey(hub: HubView): MKey { const st0 = hub.plugin.data.settings; const f = st0.anatModel === "f", hq = st0.anatHD !== false; return f ? (hq ? "fhd" : "f") : hq ? "mhd" : "m"; }
const rerender = (hub: HubView) => { if (hub.page === "medanat") hub.renderPage(); };
function setBannerText(t: string) { document.querySelectorAll(".mp-x3-hdbn .mp-grow").forEach((x) => (x.textContent = t)); }
/** Pasang sumber model baru (kualitas sama → pilihan dipertahankan; jenis kelamin beda → reset). */
function useSource(b: Uint8Array | null) {
	const wasF = isFemale();
	if (S.sel >= 0) S.selN = objects()[S.sel]?.n ?? S.selN;
	if (S.group >= 0) S.groupN = groups()[S.group]?.name ?? S.groupN;
	disposeAnat3D(); setSource(b);
	const nowF = isFemale();
	// 5.7: kedua model memakai nama struktur yang sama → pilihan dipertahankan bila struktur itu ada di model baru
	if (wasF !== nowF) { const sn = S.selN, gn = S.groupN; resetForModel(nowF); S.selN = sn; S.groupN = gn; }
	remapSelection();
	if (S.sel >= 0) { const o = objects()[S.sel]; if (o && !S.layers.includes(o.sys)) S.layers.push(o.sys); }
}
/** Hapus diam-diam paket model perempuan 5.6 (HRA organ saja) setelah model 5.7 terpasang. */
async function dropOldFemale(hub: HubView) {
	try { if (await packExists(hub.plugin, OLD_FEMALE_FILE)) await hub.plugin.app.vault.adapter.remove(packPath(hub.plugin, OLD_FEMALE_FILE)); } catch { /* */ }
}
async function getPack(hub: HubView, key: PKey) {
	const p = PK[key]; if (p.dl) return;
	p.dl = true; p.msg = `Mengunduh ${PLABEL[key]}… atlas tetap bisa dipakai.`;
	rerender(hub);
	const b = await downloadPack(hub.plugin, PFILE[key], PLABEL[key], CHECK[key], (t) => { p.msg = t; setBannerText(t); });
	p.dl = false;
	if (b) {
		p.st = "ready"; p.msg = "";
		const want = wantKey(hub); const cur = curKey();
		if (cur !== key && (want === key || (key === "f" && want === "fhd" && cur !== "fhd"))) useSource(b);
		new Notice(`✅ ${PLABEL[key].replace(/ \(.*\)/, "")} terpasang — dipakai offline mulai sekarang`);
		if (key !== "mhd") void dropOldFemale(hub);
	} else p.st = "absent";
	rerender(hub);
}
/** 5.8: perbarui paket model perempuan versi 5.7 (gen 2) ke 5.8 (gen 3) — tidak dipaksa, cukup satu ketukan. */
async function updatePack(hub: HubView, key: PKey) {
	const p = PK[key]; if (p.dl) return;
	p.dl = true; p.msg = `Memperbarui ${PLABEL[key]}… atlas tetap bisa dipakai.`; rerender(hub);
	const chk = (b: Uint8Array) => CHECK[key](b) ?? ((checkSource(b).gen ?? 1) >= 3 ? null : "paket di rilis masih versi lama");
	const b = await downloadPack(hub.plugin, PFILE[key], PLABEL[key], chk, (t) => { p.msg = t; setBannerText(t); });
	p.dl = false; p.msg = "";
	if (b) { if (curKey() === key) useSource(b); new Notice(`✅ ${PLABEL[key].replace(/ \(.*\)/, "")} diperbarui ke versi 5.8`); }
	else new Notice("Gagal memperbarui model — periksa koneksi, lalu coba lagi.");
	rerender(hub);
}
function updBanner(hub: HubView, el: HTMLElement, cur: MKey) {
	if ((cur !== "f" && cur !== "fhd") || (head().gen ?? 1) >= 3) return;
	const p = PK[cur]; const bn = el.createDiv("mp-x3-hdbn is-f mp-58-updbn");
	if (p.dl) { bn.addClass("is-dl"); bn.createSpan({ cls: "mp-grow", text: p.msg || "Memperbarui model perempuan…" }); bn.createDiv("mp-x7-prog"); return; }
	bn.createSpan({ cls: "mp-grow", text: "✨ Model perempuan 5.8 tersedia: laring & trakea berproporsi perempuan, kulit ketiak lebih rapi, pembuluh tidak lagi menembus kulit." });
	const b = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: cur === "fhd" ? "Perbarui (±23 MB)" : "Perbarui (±7,4 MB)" }); b.onclick = () => void updatePack(hub, cur);
}
/** Muat paket dari folder plugin; bila tidak ada → tandai absen lalu tangani (unduh otomatis/versi sementara). */
function loadPack(hub: HubView, key: PKey, interim = false) {
	const p = PK[key];
	if (p.st === "loading" || p.dl) return;
	if (p.st === "absent") { if (!interim) onAbsent(hub, key); return; }
	p.st = "loading";
	void readPack(hub.plugin, PFILE[key]).then((b) => {
		if (b && CHECK[key](b) === null) {
			p.st = "ready";
			const want = wantKey(hub);
			const cur = curKey();
			if (cur !== key && (want === key || (interim && want === "fhd" && cur !== "fhd"))) useSource(b);
			if (key !== "mhd") void dropOldFemale(hub);
		} else { p.st = "absent"; if (!interim) onAbsent(hub, key); }
		rerender(hub);
	});
}
function onAbsent(hub: HubView, key: PKey) {
	const p = PK[key];
	if (key === "mhd") { if (Platform.isDesktop && !p.auto) { p.auto = true; void getPack(hub, "mhd"); } return; }
	if (key === "f") { if (!p.auto) { p.auto = true; void getPack(hub, "f"); } return; }
	// HD perempuan tidak ada: pakai versi ringan sementara bila ada; desktop mengunduh HD otomatis, HP menawarkan tombol.
	if (PK.f.st !== "absent" && curKey() !== "f") loadPack(hub, "f", true);
	if (Platform.isDesktop) { if (!p.auto) { p.auto = true; void getPack(hub, "fhd"); } }
	else if (PK.f.st === "absent" && !PK.f.auto) { PK.f.auto = true; void getPack(hub, "f"); }
}
/** Pastikan model yang diinginkan dimuat (dipanggil setiap halaman digambar). */
function ensureModel(hub: HubView) {
	const want = wantKey(hub), cur = curKey();
	if (want === cur) return;
	if (want === "m") { useSource(null); return; }
	// paket sudah diketahui tidak ada: jangan baca ulang tiap render (versi ringan sementara cukup sekali dipasang)
	if (PK[want].st === "absent") { if (!(want === "fhd" && cur === "f")) onAbsent(hub, want); return; }
	loadPack(hub, want);
}
/** Ganti jenis kelamin model. */
function chooseModel(hub: HubView, f: boolean) {
	const s0 = hub.plugin.data.settings;
	if ((s0.anatModel === "f") === f && isFemale() === f) return;
	s0.anatModel = f ? "f" : "m"; hub.plugin.requestSave();
	hub.renderPage();
}
/** Ganti kualitas (HD/Ringan) untuk model yang sedang dipilih. */
function chooseQuality(hub: HubView, hd: boolean) {
	const s0 = hub.plugin.data.settings;
	if ((s0.anatHD !== false) === hd && wantKey(hub) === curKey()) return;
	s0.anatHD = hd; hub.plugin.requestSave();
	const key = wantKey(hub);
	if (key !== "m" && PK[key].st === "absent") { void getPack(hub, key); return; }
	if (!hd) new Notice("Beralih ke model ringan");
	hub.renderPage();
}

// ================================================================ halaman
export function renderAnatomy(hub: HubView, el: HTMLElement) {
	registerAll(); setImgPlugin(hub.plugin);
	NAV.mode = (id) => openAnatMode(hub, id); NAV.region = (id) => openAnatRegion(hub, id);
	const set0 = hub.plugin.data.settings;
	// mode khusus laki-laki (mis. dibuka dari halaman lain) → pakai model laki-laki
	if (set0.anatModel === "f" && !fits(modeById(S.mode), true)) { set0.anatModel = "m"; hub.plugin.requestSave(); }
	ensureModel(hub);
	const m = st(hub); m.anatSeen ??= {}; m.anatBest ??= {};
	const v = viewer(); const O = objects();
	applyLookSettings(v, set0);
	const FEM = isFemale();
	if (FEM) { const mb = modelBounds(); v.setBounds(mb.min, mb.max); }
	el.addClass("mp-x3-page"); el.addClass("is-studio"); el.toggleClass("is-female", FEM);
	const narrow = Platform.isMobile || !!hub.bodyEl?.closest?.(".mp-narrow") || !!el.closest(".mp-narrow");
	const want = wantKey(hub), cur = curKey();

	// ---------- kepala: logo, judul, cip info, pemilih model & kualitas
	const head = el.createDiv("mp-x3-head mp-x7-head");
	head.createDiv({ cls: "mp-x7-logo" + (FEM ? " is-f" : ""), text: FEM ? "♀" : "🫀" });
	const ht = head.createDiv("mp-grow mp-x7-ht");
	const mode0 = modeById(S.mode) ?? modeById("jelajah")!;
	ht.createEl("h2", { text: S.mode === "jelajah" ? "Atlas Anatomi 3D" : `${mode0.icon} ${mode0.label}` });
	const stats = anatStats();
	const tris = systems().reduce((a, s) => a + s.nt, 0);
	const meta = ht.createDiv("mp-x7-meta");
	const chip = (t: string, cls = "") => meta.createSpan({ cls: "mp-x7-mc " + cls, text: t });
	chip(FEM ? "♀ Perempuan · tubuh lengkap" : "♂ Laki-laki · tubuh lengkap", FEM ? "is-f" : "is-m");
	chip(`${cur === "mhd" || cur === "fhd" ? "HD" : "Ringan"} · ${(tris / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt △`, "is-q");
	chip(`${stats.bases.toLocaleString("id-ID")} struktur`);
	chip(`${MODES.filter((x) => fits(x, FEM)).length} mode`);
	const ctl = head.createDiv("mp-x3-models mp-x7-ctl");
	const seg = ctl.createDiv({ cls: "mp-x3-quality mp-x3-sex", attr: { role: "group", "aria-label": "Pilih model anatomi" } });
	const wantF = set0.anatModel === "f";
	for (const [f, ic, lbl, tip] of [[false, "♂", "Laki-laki", "Tubuh laki-laki lengkap (Z-Anatomy/BodyParts3D)"], [true, "♀", "Perempuan", "Tubuh perempuan lengkap: kerangka, otot, saraf, pembuluh, organ + rahim, ovarium, payudara, plasenta (diunduh sekali)"]] as [boolean, string, string, string][]) {
		const on = f === wantF;
		const b = seg.createEl("button", { cls: "mp-x3-qb mp-x3-sexb" + (on ? " is-on" : "") + (f ? " is-f" : " is-m"), attr: { title: tip, "aria-pressed": String(on) } });
		b.createSpan({ cls: "mp-x3-sexi", text: ic }); b.createSpan({ cls: "mp-x3-sexl", text: lbl });
		b.onclick = () => chooseModel(hub, f);
	}
	const q = ctl.createDiv({ cls: "mp-x3-quality", attr: { role: "group", "aria-label": "Kualitas model" } });
	const hqWant = set0.anatHD !== false;
	for (const [hd, lbl, tip] of [[true, "HD", "Detail tinggi (±7 juta segitiga) — untuk PC/HP kuat"], [false, "Ringan", "Ringan (±1,5–1,8 juta segitiga) — hemat memori & kuota"]] as [boolean, string, string][]) {
		const b = q.createEl("button", { cls: "mp-x3-qb" + (hqWant === hd ? " is-on" : ""), text: lbl, attr: { title: tip, "aria-pressed": String(hqWant === hd) } });
		b.onclick = () => chooseQuality(hub, hd);
	}
	if (!Platform.isMobile) {
		const hb = ctl.createEl("button", { cls: "mp-x7-hbtn", attr: { title: "Bantuan & pintasan keyboard (?)", "aria-label": "Bantuan" } }); setIcon(hb, "keyboard");
		hb.onclick = () => { S.help = !S.help; helpEl?.toggleClass("is-on", S.help); };
	}

	// ---------- spanduk paket (unduh/impor)
	packBanner(hub, el, want, cur);
	updBanner(hub, el, cur);

	if (!v.ok) {
		el.createDiv({ cls: "mp-md-empty", text: "Perangkat ini tidak mendukung WebGL, jadi atlas 3D tidak bisa ditampilkan. Materi tetap bisa dibaca di bawah." });
		renderMateri(hub, el.createDiv("mp-x3-panel"), (t) => openAnat(hub, t.topic, t.id));
		return;
	}

	// ---------- tata letak
	const wrap = el.createDiv("mp-x3 mp-x7" + (set0.anatLefty ? " is-lefty" : "") + (!narrow && set0.anatPanelOff ? " is-pnl-off" : ""));
	const stage = wrap.createDiv("mp-x3-stage");
	stage.tabIndex = -1;
	{ const bg = stageBg(set0); if (bg) stage.style.setProperty("--a3-bg", bg); stage.toggleClass("is-darkbg", /navy|arang/.test(set0.anatBg ?? "") || (!set0.anatBg && /gelap|kontras/.test(set0.anatLight ?? ""))); }
	// 7.3: ruang kerja setinggi layar — tinggi dihitung dari posisi atas kanvas (header MedPro, bilah atas, navigasi HP)
	const fitH = () => {
		if (!wrap.isConnected) { window.removeEventListener("resize", fitH); return; }
		const r = wrap.getBoundingClientRect(); const sc = (wrap.closest(".mp-body, .mp-scroll, .view-content") as HTMLElement | null)?.scrollTop ?? 0;
		// batas bawah = tepi atas navigasi bawah MedPro/Obsidian bila tampil di HP, selain itu tepi jendela
		let bottom = window.innerHeight;
		if (narrow) for (const n of [hub.contentEl.querySelector(".mp-bnav"), document.querySelector(".mobile-navbar")] as (HTMLElement | null)[]) { const t = n?.getBoundingClientRect(); if (t && t.height > 0 && t.top > window.innerHeight * 0.5) bottom = Math.min(bottom, t.top); }
		const h = Math.max(narrow ? 420 : 520, Math.round(bottom - (r.top + sc) - (narrow ? 6 : 14)));
		wrap.style.setProperty("--a3h", h + "px");
	};
	window.requestAnimationFrame(fitH); window.addEventListener("resize", fitH); saatLepas(wrap, () => window.removeEventListener("resize", fitH));
	const labelsEl = stage.createDiv("mp-a3-labels");
	// 5.8: host UX (sematkan, urungkan, mengajar, aksesibilitas)
	const uxHost: UXHost = { hub, v, root: wrap, stage, ctl, mode: () => S.mode, layers: () => [...S.layers], clip: () => [v.clip.axis, v.clip.t, v.clip.flip], toast: (t) => toast(t), redraw: () => drawPanel(), selectObj: (o) => selectObj(o, false, true), switchMode: (id) => switchMode(id), setLayers: (ls) => { S.layers = [...new Set(ls)]; syncLayers(); drawLDock(); } };
	const loading = stage.createDiv("mp-x3-loading");
	loading.createDiv("mp-x7-spin"); loading.createDiv({ text: cur === "mhd" || cur === "fhd" ? "Memuat model 3D HD…" : "Memuat model 3D…" });
	const side = wrap.createDiv("mp-x3-side");
	// 7.3: HP — panel menjadi lembar bawah tiga posisi (ringkas · setengah · penuh); desktop — panel bisa dilipat
	if (narrow) {
		const hnd = side.createEl("button", { cls: "mp-a3-sheeth", attr: { "aria-label": "Geser panel ke atas/bawah", title: "Ketuk atau geser" } }); hnd.createSpan("mp-a3-grip");
		let y0 = 0, h0 = 0, moved = false;
		hnd.onpointerdown = (e) => { y0 = e.clientY; h0 = side.getBoundingClientRect().height; moved = false; hnd.setPointerCapture(e.pointerId); side.addClass("is-drag"); };
		hnd.onpointermove = (e) => { if (!side.hasClass("is-drag")) return; const dy = y0 - e.clientY; if (Math.abs(dy) > 6) moved = true; side.style.height = Math.max(96, Math.min(wrap.clientHeight * 0.94, h0 + dy)) + "px"; };
		hnd.onpointerup = (e) => {
			side.removeClass("is-drag"); try { hnd.releasePointerCapture(e.pointerId); } catch { /* */ }
			const H = wrap.clientHeight, h = side.getBoundingClientRect().height; side.style.height = "";
			if (!moved) return; // ketukan ditangani onclick (juga keyboard)
			dragged = true; setSheet(h < H * 0.3 ? "min" : h < H * 0.72 ? "half" : "full");
		};
		let dragged = false;
		hnd.onclick = () => { if (dragged) { dragged = false; return; } setSheet(S.sheet === "min" ? "half" : S.sheet === "half" ? "full" : "min"); };
	} else {
		const pt = stage.createEl("button", { cls: "mp-a3-ptog", attr: { "aria-label": "Lipat/buka panel", title: "Lipat/buka panel samping" } });
		setIcon(pt, set0.anatPanelOff ? "panel-right-open" : "panel-right-close");
		pt.onclick = () => { set0.anatPanelOff = !set0.anatPanelOff; hub.plugin.requestSave(); wrap.toggleClass("is-pnl-off", !!set0.anatPanelOff); setIcon(pt, set0.anatPanelOff ? "panel-right-open" : "panel-right-close"); window.setTimeout(() => v.requestRender(), 60); };
	}
	function setSheet(k: "min" | "half" | "full") { S.sheet = k; wrap.removeClass("sheet-min", "sheet-half", "sheet-full"); wrap.addClass("sheet-" + k); window.setTimeout(() => v.requestRender(), 220); }
	const dock = side.createDiv("mp-x3-dock");
	const panel = side.createDiv("mp-x3-panel");
	let helpEl: HTMLElement | null = null;

	// ---------- pencarian
	const sbox = stage.createDiv("mp-x3-search");
	const sic = sbox.createSpan("mp-x3-sic"); setIcon(sic, "search");
	const inp = sbox.createEl("input", { type: "text", cls: "mp-x3-sin", attr: { placeholder: "Cari: tulang kering, n. medianus, otot betis, jakun…", spellcheck: "false", "aria-label": "Cari struktur" } });
	inp.value = S.q;
	if (!Platform.isMobile) sbox.createSpan({ cls: "mp-x7-kbd", text: "/" });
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
			const l = h.group !== undefined ? { icon: "🌳", label: "Kelompok" } : lay.get(h.o.sys) ?? { icon: "•", label: "" };
			b.createSpan({ cls: "mp-x3-sri", text: l.icon }); const tx = b.createDiv(); tx.createDiv({ cls: "mp-x3-srn", text: h.name });
			const la = h.group !== undefined ? latinOf(h.base.slice(2)) : latinFull(h.o.base);
			tx.createDiv({ cls: "mp-x3-srl", text: [l.label, la, h.group === undefined ? cleanEn(h.o.base) : ""].filter(Boolean).join(" · ") });
			b.onclick = () => { S.q = ""; inp.value = ""; drawRes(); if (ACTIVE !== "jelajah") switchMode("jelajah"); if (h.group !== undefined) selectGroup(h.group); else selectObj(h.o, true); };
		}
	};
	inp.oninput = () => { S.q = inp.value; drawRes(); };
	inp.onkeydown = (e) => {
		if (e.key === "Escape") { S.q = ""; inp.value = ""; drawRes(); inp.blur(); stage.focus({ preventScroll: true }); }
		if (e.key === "Enter") (sres.querySelector(".mp-x3-sr") as HTMLButtonElement | null)?.click();
		if (e.key === "ArrowDown") { e.preventDefault(); (sres.querySelector(".mp-x3-sr") as HTMLButtonElement | null)?.focus(); }
	};
	sres.onkeydown = (e) => {
		const items = [...sres.querySelectorAll<HTMLButtonElement>(".mp-x3-sr")]; const i = items.indexOf(document.activeElement as HTMLButtonElement);
		if (e.key === "ArrowDown" && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
		if (e.key === "ArrowUp") { e.preventDefault(); if (i > 0) items[i - 1].focus(); else inp.focus(); }
	};

	// ---------- 5.7: kubus orientasi 3D (ikut berputar bersama kamera; ketuk sisi untuk pandangan itu) + zum
	const giz = stage.createDiv({ cls: "mp-x7-giz", attr: { "aria-label": "Kubus orientasi" } });
	const cube = giz.createDiv("mp-x7-cube");
	const GH = 26;
	for (const [id, lbl, txt, rot] of [["depan", "Depan (anterior)", "DEPAN", ""], ["belakang", "Belakang (posterior)", "BLKG", "rotateY(180deg)"], ["kiri", "Sisi kiri pasien", "KIRI", "rotateY(90deg)"], ["kanan", "Sisi kanan pasien", "KANAN", "rotateY(-90deg)"], ["atas", "Atas (superior)", "ATAS", "rotateX(90deg)"], ["bawah", "Bawah (inferior)", "BAWAH", "rotateX(-90deg)"]] as [Parameters<Atlas3D["view"]>[0], string, string, string][]) {
		const f = cube.createEl("button", { cls: "mp-x7-face is-" + id, text: txt, attr: { title: lbl, "aria-label": "Pandang dari " + lbl } });
		f.style.transform = `${rot} translateZ(${GH}px)`;
		f.onclick = (e) => { e.stopPropagation(); v.view(id); };
	}
	const zoomBox = stage.createDiv("mp-x7-zoom");
	const zb = (icon: string, lbl: string, fn: () => void) => { const b = zoomBox.createEl("button", { cls: "mp-x7-zb", attr: { title: lbl, "aria-label": lbl } }); setIcon(b, icon); b.onclick = fn; };
	zb("plus", "Perbesar (+)", () => v.zoom(0.8));
	zb("minus", "Perkecil (−)", () => v.zoom(1.25));
	zb("scan", "Pas ke layar (F)", () => { const os = selectedObjs(); if (os.length) v.focus(os); else v.frameVisible(); });
	// 7.3: menu Pandangan — pandangan oblik + penanda kamera (maks. 8 per model, tersimpan)
	const vmenu = stage.createDiv("mp-a3-vmenu");
	const camKey = FEM ? "f" : "m";
	const drawVMenu = () => {
		vmenu.empty();
		vmenu.createDiv({ cls: "mp-a3-lkt", text: "Pandangan oblik" });
		const g = vmenu.createDiv("mp-a3-lkg");
		for (const [id, t] of OBLIQUE_VIEWS) { const b = g.createEl("button", { cls: "mp-a3-lkb", text: t }); b.onclick = () => { v.view(id); }; }
		vmenu.createDiv({ cls: "mp-a3-lkt", text: "Penanda kamera" });
		const list = (set0.anatCams ??= {})[camKey] ??= [];
		const ul = vmenu.createDiv("mp-a3-cams");
		if (!list.length) ul.createDiv({ cls: "mp-a3-lkn", text: "Belum ada. Atur sudut pandang, lalu simpan." });
		list.forEach((c, i) => {
			const r = ul.createDiv("mp-a3-cam");
			const go = r.createEl("button", { cls: "mp-a3-camgo", text: c.n }); go.onclick = () => v.setCam(c);
			const del = r.createEl("button", { cls: "mp-a3-lkx", attr: { "aria-label": "Hapus penanda " + c.n, title: "Hapus" } }); setIcon(del, "x");
			del.onclick = () => { list.splice(i, 1); hub.plugin.requestSave(); drawVMenu(); };
		});
		const add = vmenu.createEl("button", { cls: "mp-a3-lkb mp-a3-camadd", text: "Simpan sudut pandang ini" });
		add.disabled = list.length >= 8;
		add.onclick = () => { const c = v.getCam(); const n = (S.sel >= 0 ? nameOf(O[S.sel]) : "Pandangan") + " " + (list.length + 1); list.push({ n, p: c.p.map((x) => +x.toFixed(4)), t: c.t.map((x) => +x.toFixed(4)) }); hub.plugin.requestSave(); drawVMenu(); toast("Penanda kamera disimpan"); };
		vmenu.createDiv({ cls: "mp-a3-lkn", text: "Sesi lengkap (lapisan, potongan, struktur tersembunyi) disimpan di tab Pin." });
	};
	zb("bookmark", "Pandangan oblik & penanda kamera", () => { const on = !vmenu.hasClass("is-on"); vmenu.toggleClass("is-on", on); if (on) drawVMenu(); });
	let lastQ = "";
	v.onAfterDraw = () => {
		const [x, y, z, w] = v.camQuat(); const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)},${w.toFixed(3)}`;
		if (key === lastQ) return; lastQ = key;
		const R = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
		const s = [1, -1, 1]; const M = (i: number, j: number) => (s[i] * R[j][i] * s[j]).toFixed(4);
		cube.style.transform = `matrix3d(${M(0, 0)},${M(1, 0)},${M(2, 0)},0,${M(0, 1)},${M(1, 1)},${M(2, 1)},0,${M(0, 2)},${M(1, 2)},${M(2, 2)},0,0,0,0,1)`;
	};

	// ---------- bilah alat (berkelompok)
	const tools = stage.createDiv({ cls: "mp-x3-tools", attr: { role: "toolbar", "aria-label": "Alat atlas" } });
	const tbtn = (icon: string, label: string, on: () => void, active = false) => { const b = tools.createEl("button", { cls: "mp-x3-tb" + (active ? " is-on" : ""), attr: { title: label, "aria-label": label } }); setIcon(b, icon); b.onclick = on; return b; };
	const sep = () => tools.createDiv("mp-x3-tsep");
	const toolBtns: Record<string, HTMLButtonElement> = {};
	const setTool = (t: typeof T.tool) => { T.tool = t; for (const [k, b] of Object.entries(toolBtns)) b.toggleClass("is-on", k === t); stage.toggleClass("is-crosshair", t !== "pilih"); hint(t === "pin" ? "Ketuk model untuk memasang pin" : t === "ukur" ? "Ketuk dua titik untuk mengukur jarak" : t === "trauma" ? "Ketuk struktur untuk menyembunyikannya (mengupas lapisan)" : null); if (t === "ukur") { S.tab = "ukur"; drawPanel(); } if (t === "pin") { S.tab = "pin"; drawPanel(); } };
	toolBtns.pilih = tbtn("mouse-pointer-2", "Pilih struktur", () => setTool("pilih"), T.tool === "pilih");
	toolBtns.trauma = tbtn("eraser", "Kupas: ketuk untuk menyembunyikan (H)", () => setTool("trauma"), T.tool === "trauma");
	toolBtns.pin = tbtn("map-pin", "Pasang pin & catatan", () => setTool("pin"), T.tool === "pin");
	toolBtns.ukur = tbtn("ruler", "Penggaris 3D", () => setTool("ukur"), T.tool === "ukur");
	sep();
	tbtn("scan", "Isolasi yang dipilih (I)", () => isolateSel());
	tbtn("ghost", "Pudarkan yang lain", () => { const os = selectedObjs(); if (!os.length) { toast("Pilih struktur dulu"); return; } const keep = new Set(os.map((o) => o.sys)); for (const l of LAYERS) if (v.sys.has(l.id)) v.setOpacity(l.id, keep.has(l.id) ? 1 : 0.12); v.setGlow(os); toast("Lapisan lain dipudarkan — atur lagi di tab Lapisan"); });
	const xb = tbtn("scan-eye", "Tembus pandang kulit & otot (X)", () => toggleXray(), S.xray);
	const cb = tbtn("scissors", "Potongan sagital/koronal/aksial (C)", () => toggleClip(), S.clipOpen);
	const eb = tbtn("boxes", "Urai (explode): pisahkan struktur (E)", () => toggleExplode(), S.exOpen);
	const db = tbtn("layers", "Diseksi lapis demi lapis (D)", () => togglePeel(), S.peelOpen);
	const lb = tbtn("tag", "Label (L)", () => toggleLabels(), v.labelOn);
	const pal = tbtn("palette", "Tampilan: warna jaringan, cahaya, latar", () => toggleLook(), S.lookOpen);
	// 7.3: panel Tampilan (mode warna, preset cahaya, latar, bayangan halus, rambut, tangan kidal)
	const look = stage.createDiv("mp-a3-look" + (S.lookOpen ? " is-on" : ""));
	function toggleLook() { S.lookOpen = !S.lookOpen; look.toggleClass("is-on", S.lookOpen); pal.toggleClass("is-on", S.lookOpen); if (S.lookOpen) drawLook(); }
	function drawLook() {
		look.empty();
		const hd = look.createDiv("mp-a3-lkh"); hd.createSpan({ text: "Tampilan" });
		const x = hd.createEl("button", { cls: "mp-a3-lkx", attr: { "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = () => toggleLook();
		const grp = (t: string, items: [string, string, string][], cur: string, on: (id: string) => void) => {
			look.createDiv({ cls: "mp-a3-lkt", text: t });
			const g = look.createDiv("mp-a3-lkg");
			for (const [id, lbl, tip] of items) { const b = g.createEl("button", { cls: "mp-a3-lkb" + (id === cur ? " is-on" : ""), text: lbl, attr: { title: tip, "aria-pressed": String(id === cur) } }); b.onclick = () => { on(id); drawLook(); }; }
		};
		const curMode = S.alt ? "fungsi" : (set0.anatLook || "medis");
		grp("Warna", [...COLOR_MODES.filter((c) => c.id !== "kustom").map((c) => [c.id, c.t, c.d] as [string, string, string]), ["fungsi", "Fungsi otot & lobus", "Warna menurut fungsi otot (fleksor, ekstensor…) dan lobus otak."]], curMode, (id) => {
			if (id === "fungsi") { S.alt = true; v.setAltColors(true); return; }
			if (S.alt) { S.alt = false; v.altColors = false; }
			set0.anatLook = id; hub.plugin.requestSave(); v.setLook({ mode: id as ColorMode });
		});
		grp("Cahaya", (Object.keys(LIGHTS) as LightPreset[]).map((k) => [k, LIGHTS[k].t, LIGHTS[k].d] as [string, string, string]), set0.anatLight || "studio", (id) => {
			set0.anatLight = id; hub.plugin.requestSave(); v.setLighting(id as LightPreset); applyStageBg();
		});
		grp("Latar", BGS.map(([id, l]) => [id, l, ""] as [string, string, string]), set0.anatBg ?? "", (id) => { set0.anatBg = id; hub.plugin.requestSave(); applyStageBg(); });
		const tg = look.createDiv("mp-a3-lktg");
		const tog = (lbl: string, on: boolean, fn: (b: boolean) => void, tip = "") => { const l = tg.createEl("label", { cls: "mp-a3-lkc", attr: { title: tip } }); const c = l.createEl("input", { type: "checkbox" }); c.checked = on; c.onchange = () => fn(c.checked); l.createSpan({ text: lbl }); };
		tog("Bayangan halus (oklusi)", set0.anatAO !== false, (b) => { set0.anatAO = b; hub.plugin.requestSave(); v.setAO(b); }, "Celah antarstruktur lebih dalam; dihitung sekali per lapisan di kartu grafis.");
		tog("Rambut model", !!set0.anatHair, (b) => { set0.anatHair = b; hub.plugin.requestSave(); v.setHair(b); }, "Rambut pahatan dari model sumber (kasar); bawaan disembunyikan.");
		tog("Penampang padat", S.solid, (b) => { S.solid = b; v.setRender({ solid: b }); });
		tog("Cahaya tepi", S.rim, (b) => { S.rim = b; v.setRender({ rim: b }); });
		tog("Mode kidal (alat di kanan)", !!set0.anatLefty, (b) => { set0.anatLefty = b; hub.plugin.requestSave(); wrap.toggleClass("is-lefty", b); });
		look.createDiv({ cls: "mp-a3-lkn", text: "Warna adalah konvensi ilustrasi edukatif, bukan pengukuran warna jaringan. Arteri merah dan vena biru adalah konvensi atlas." });
	}
	function applyStageBg() { const bg = stageBg(set0); if (bg) stage.style.setProperty("--a3-bg", bg); else stage.style.removeProperty("--a3-bg"); stage.toggleClass("is-darkbg", /navy|arang/.test(set0.anatBg ?? "") || (!set0.anatBg && /gelap|kontras/.test(set0.anatLight ?? ""))); v.requestRender(); }
	sep();
	tbtn("eye", "Tampilkan semua yang disembunyikan (A)", () => showAll());
	tbtn("rotate-ccw", "Reset tampilan (R)", () => resetView());
	sep();
	tbtn("image-down", "Simpan gambar beranotasi ke catatan", () => void exportImage(ctx, selName() || "Atlas 3D", true));
	tbtn("maximize", "Layar penuh", () => { const on = !wrap.hasClass("is-full"); wrap.toggleClass("is-full", on); if (narrow) { wrap.toggleClass("is-sheet", on); setSheet(S.sheet); } window.requestAnimationFrame(fitH); v.requestRender(); });
	const lockB = tbtn("lock", "Kunci kamera (cegah putar tak sengaja)", () => { S.camLock = !S.camLock; v.controls.enabled = !S.camLock; lockB.toggleClass("is-on", S.camLock); toast(S.camLock ? "Kamera dikunci" : "Kamera dibuka"); }, S.camLock);
	v.controls.enabled = !S.camLock;
	tbtn("eye-off", "Sembunyikan antarmuka (hanya model)", () => { S.clean = true; wrap.addClass("is-clean"); });
	const unclean = stage.createEl("button", { cls: "mp-a3-unclean", text: "Tampilkan antarmuka" }); unclean.onclick = () => { S.clean = false; wrap.removeClass("is-clean"); };
	if (S.clean) wrap.addClass("is-clean");

	// ---------- bilah bawah: potongan, urai, diseksi (bertumpuk otomatis di atas dok lapisan)
	const bars = stage.createDiv("mp-x7-bars");
	const clipBar = bars.createDiv("mp-x3-clip mp-x7-bar" + (S.clipOpen ? " is-open" : ""));
	const cpre = clipBar.createDiv("mp-x3-cpre");
	for (const [val, lbl, tip] of [["z", "Koronal", "Potongan depan–belakang"], ["x", "Sagital", "Potongan kiri–kanan"], ["y", "Aksial", "Potongan atas–bawah (seperti CT)"]] as ["z" | "x" | "y", string, string][]) {
		const b = cpre.createEl("button", { cls: "mp-x3-cp" + (S.clip === val ? " is-on" : ""), text: lbl, attr: { title: tip, "data-ax": val } });
		// konvensi radiologi: aksial dilihat dari kaki (anterior di atas, kiri pasien di kanan layar — seperti CT),
		// sagital dari kiri pasien (anterior di kiri layar — seperti MRI), koronal dari depan
		b.onclick = () => { S.clip = S.clip === val ? "none" : val; S.clipT = val === "y" ? 0.75 : 0.5; if (val === "x") S.clipT = v.clipTFor("x", 0); S.clipFlip = val === "y"; syncClipBtns(); applyClip(); clipCam(); };
	}
	const flip = cpre.createEl("button", { cls: "mp-x3-cp", text: "⇄", attr: { title: "Balik sisi yang dibuang" } });
	flip.onclick = () => { S.clipFlip = !S.clipFlip; applyClip(); clipCam(); };
	/** Kamera menghadap permukaan potongan; irisan aksial dibingkai sebatas penampangnya (seperti potongan CT). */
	function clipCam() {
		if (S.clip === "none") return;
		const dirv = v.clipViewFor(S.clip, S.clipFlip);
		if (S.clip !== "y") { v.view(dirv); return; }
		const hits = v.sectionHits(80); const w = v.clipCoord();
		if (!hits.length) { v.view(dirv); return; }
		let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
		// jari-jari penampang tiap struktur ≈ keliling/2π (bukan bola pembatas objek yang bisa sangat panjang, mis. humerus)
		for (const h of hits) { const r = Math.min(h.len / (2 * Math.PI), 0.1); x0 = Math.min(x0, h.c[0] - r); x1 = Math.max(x1, h.c[0] + r); z0 = Math.min(z0, h.c[2] - r); z1 = Math.max(z1, h.c[2] + r); }
		// layar: tegak = anterior-posterior, mendatar = kiri-kanan (rasio panggung ±1,5)
		const asp = Math.max(1, stage.clientWidth / Math.max(1, stage.clientHeight));
		v.view(dirv, true, { c: [(x0 + x1) / 2, w, (z0 + z1) / 2], r: Math.max(0.07, Math.max((z1 - z0) / 2, (x1 - x0) / (2 * asp)) * 1.12) });
	}
	const clipR = clipBar.createEl("input", { type: "range", cls: "mp-x3-crange", attr: { min: "0", max: "1", step: "0.002", "aria-label": "Posisi potongan" } });
	clipR.value = String(S.clipT);
	clipR.oninput = () => { S.clipT = Number(clipR.value); applyClip(); };
	const clipInfo = clipBar.createSpan("mp-x7-cinfo");
	const secB = clipBar.createEl("button", { cls: "mp-x3-cp mp-x7-secb" + (S.secLab ? " is-on" : ""), attr: { title: "Beri label struktur yang terpotong", "aria-label": "Label irisan" } });
	secB.createSpan({ text: "🏷" }); secB.createSpan({ cls: "mp-x7-secl", text: " Label irisan" });
	secB.onclick = () => { S.secLab = !S.secLab; secB.toggleClass("is-on", S.secLab); updateSec(); };
	function syncClipBtns() { cpre.querySelectorAll<HTMLElement>(".mp-x3-cp[data-ax]").forEach((x) => x.toggleClass("is-on", x.dataset.ax === S.clip)); }
	let vert: { n: string; y: number }[] | null = null;
	const vertLevel = (y: number) => {
		vert ??= O.filter((o) => /^(Atlas \(C1\)|Axis \(C2\)|Vertebra [CTL]\d+|Sacrum|Coccyx)$/.test(o.base)).map((o) => ({ n: o.base.replace(/^Atlas \((C1)\)$/, "$1").replace(/^Axis \((C2)\)$/, "$1").replace(/^Vertebra /, "").replace("Sacrum", "sakrum").replace("Coccyx", "koksigis"), y: o.c[1] }));
		let best: { n: string; y: number } | null = null; for (const x of vert) if (!best || Math.abs(x.y - y) < Math.abs(best.y - y)) best = x;
		return best && Math.abs(best.y - y) < 0.03 ? best.n : "";
	};
	function clipText() {
		if (S.clip === "none") return "";
		const w = v.clipCoord(); const cm = (x: number) => Math.round(Math.abs(x) * 100);
		if (S.clip === "y") { const lv = vertLevel(w); return `${cm(w)} cm dari telapak${lv ? " · setinggi " + lv : ""}${S.clipFlip ? " · dilihat dari kaki (seperti CT)" : " · dilihat dari atas"}`; }
		if (S.clip === "x") return Math.abs(w) < 0.006 ? "garis tengah (midsagital)" : `${cm(w)} cm ke ${w > 0 ? "kiri" : "kanan"} pasien`;
		return Math.abs(w) < 0.006 ? "bidang tengah" : `${cm(w)} cm ${w > 0 ? "anterior" : "posterior"}`;
	}
	function applyClip() {
		v.setClip(S.clip, S.clipT, S.clipFlip); clipR.toggleClass("is-hidden", S.clip === "none"); clipR.value = String(S.clipT);
		clipInfo.setText(clipText()); clipInfo.toggleClass("is-hidden", S.clip === "none"); secB.toggleClass("is-hidden", S.clip === "none");
		updateSec();
	}
	let secT = 0;
	function updateSec() {
		window.clearTimeout(secT);
		const keep = () => v.pins.filter((p) => !p.id?.startsWith("sec:"));
		if (!S.secLab || S.clip === "none" || ACTIVE !== "jelajah" || !S.clipOpen) { if (v.pins.some((p) => p.id?.startsWith("sec:"))) { v.pins = keep(); v.requestRender(); } return; }
		secT = window.setTimeout(() => {
			const col = new Map(LAYERS.map((l) => [l.id, l.color]));
			const hits = v.sectionHits(Platform.isMobile ? 7 : 12);
			v.pins = [...keep(), ...hits.map((h) => ({ c: h.c, text: shortName(h.o), color: col.get(h.o.sys) ?? "#38bdf8", id: "sec:" + h.o.i }))];
			v.requestRender();
		}, 240);
	}

	// ---------- urai (explode)
	const exBar = bars.createDiv("mp-x3-clip mp-x3-exbar mp-x7-bar" + (S.exOpen ? " is-open" : ""));
	const exTop = exBar.createDiv("mp-x3-cpre");
	const exLbl = exTop.createSpan({ cls: "mp-x3-exl", text: "Urai" });
	for (const [k, t] of [[0, "Rapat"], [0.45, "Sedang"], [1, "Lebar"]] as [number, string][]) {
		const b = exTop.createEl("button", { cls: "mp-x3-cp", text: t }); b.onclick = () => { setEx(k, true); };
	}
	const exR = exBar.createEl("input", { type: "range", cls: "mp-x3-crange", attr: { min: "0", max: "1", step: "0.01", "aria-label": "Jarak urai" } });
	exR.value = String(S.explode);
	let exRaf = 0;
	exR.oninput = () => { if (exRaf) return; exRaf = window.requestAnimationFrame(() => { exRaf = 0; S.explode = Number(exR.value); updNote(); v.setExplode(S.explode); }); };
	/** Target urai: struktur terpilih (≥2) atau semua yang tampil. */
	function exTarget() {
		const os = selectedObjs();
		v.setExplode(S.explode, os.length >= 2 ? os : null);
		exLbl.setText(os.length >= 2 ? `Urai: ${selName() || (S.group >= 0 ? shortName(groups()[S.group].name) : "pilihan")} (${os.length})` : "Urai: semua yang tampil");
	}
	/** Animasi halus ke nilai urai tertentu. */
	function setEx(k: number, anim = false) {
		const from = S.explode; S.explode = k; updNote(); exR.value = String(k);
		if (!anim || Platform.isMobile) { v.setExplode(k); if (selectedObjs().length < 2) v.frameVisible(); return; }
		const t0 = performance.now();
		const all = selectedObjs().length < 2;
		const step = (t: number) => { const u = Math.min(1, (t - t0) / 420); const e = 1 - Math.pow(1 - u, 3); v.setExplode(from + (k - from) * e); if (u < 1) window.requestAnimationFrame(step); else if (all) v.frameVisible(); };
		window.requestAnimationFrame(step);
	}

	// ---------- 5.7: diseksi lapis demi lapis
	const peelBar = bars.createDiv("mp-x3-clip mp-x7-bar mp-x7-peel" + (S.peelOpen ? " is-open" : ""));
	const pTop = peelBar.createDiv("mp-x3-cpre");
	const pLbl = pTop.createSpan({ cls: "mp-x3-exl", text: "Diseksi" });
	const PEEL: [string, number, string][] = [["Kulit", 0.15, "Buka kulit saja"], ["Superfisial", 1.2, "Otot & pembuluh superfisial dikupas"], ["Dalam", 2.6, "Otot dalam, saraf & pembuluh besar"], ["Rongga", 4.5, "Rongga tubuh & organ dalam"]];
	for (const [t, d, tip] of PEEL) { const b = pTop.createEl("button", { cls: "mp-x3-cp", text: t, attr: { title: tip } }); b.onclick = () => { S.peel = d; pR.value = String(d); applyPeel(); }; }
	const pBox = pTop.createEl("button", { cls: "mp-x3-cp" + (S.peelBox ? " is-on" : ""), text: "📍 Sekitar pilihan", attr: { title: "Kupas hanya di sekitar struktur yang dipilih (jendela diseksi)" } });
	pBox.onclick = () => { S.peelBox = !S.peelBox; pBox.toggleClass("is-on", S.peelBox); applyPeel(); };
	const pR = peelBar.createEl("input", { type: "range", cls: "mp-x3-crange", attr: { min: "0", max: "8", step: "0.1", "aria-label": "Kedalaman diseksi (cm)" } });
	pR.value = String(S.peel);
	let peelRaf = 0;
	pR.oninput = () => { S.peel = Number(pR.value); if (peelRaf) return; peelRaf = window.requestAnimationFrame(() => { peelRaf = 0; applyPeel(); }); };
	let depthReady = false;
	function applyPeel() {
		pLbl.setText(S.peel > 0 ? `Diseksi: ${S.peel.toLocaleString("id-ID", { maximumFractionDigits: 1 })} cm` : "Diseksi");
		if (!S.peelOpen || S.peel <= 0) { v.resetPeel(); refreshHidden(); return; }
		const run = () => {
			const os = selectedObjs();
			const box = S.peelBox && os.length ? boundsOf(os, 0.07) : null;
			if (S.peelBox && !os.length) toast("Pilih struktur dulu — jendela diseksi mengikuti pilihan");
			v.peelTo(S.peel / 100, box); depthReady = true; refreshHidden();
		};
		if (depthReady) run(); else { toast("Menghitung kedalaman struktur dari kulit…"); window.setTimeout(run, 40); }
	}

	// ---------- 5.7: dok lapisan (ketuk = tampil/sembunyi · klik kanan/tekan lama = solo)
	const ldock = stage.createDiv({ cls: "mp-x7-ldock", attr: { role: "toolbar", "aria-label": "Lapisan sistem" } });
	ldock.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && ldock.scrollWidth > ldock.clientWidth) { ldock.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
	function drawLDock() {
		ldock.empty();
		const present = new Set(systems().map((x) => x.id));
		for (const l of LAYERS.filter((x) => present.has(x.id))) {
			const on = S.layers.includes(l.id);
			const b = ldock.createEl("button", { cls: "mp-x7-lchip" + (on ? " is-on" : ""), attr: { title: `${l.label} — ketuk: tampil/sembunyi · klik kanan/tekan lama: hanya lapisan ini`, "aria-pressed": String(on) } });
			b.style.setProperty("--c", l.color);
			b.createSpan({ cls: "mp-x7-lci", text: l.icon }); b.createSpan({ cls: "mp-x7-lcl", text: DOCK_LABEL[l.id] ?? l.label });
			let lp = 0, solo = false;
			b.onpointerdown = (e) => { if (e.pointerType !== "touch") return; solo = false; lp = window.setTimeout(() => { solo = true; soloLayer(l.id); }, 520); };
			b.onpointerup = b.onpointerleave = () => window.clearTimeout(lp);
			b.onclick = () => { if (solo) { solo = false; return; } toggleLayer(l.id); };
			b.oncontextmenu = (e) => { e.preventDefault(); soloLayer(l.id); };
		}
		const all = ldock.createEl("button", { cls: "mp-x7-lchip is-all", text: "Semua", attr: { title: "Tampilkan semua lapisan kecuali kulit" } });
		all.onclick = () => { const p = (FEM ? PRESETS_F : PRESETS).find((x) => x.label === "Semua"); if (p) { S.layers = [...p.on]; syncLayers(); if (S.tab === "lapisan") drawPanel(); } };
	}
	function toggleLayer(id: string) { S.layers = S.layers.includes(id) ? S.layers.filter((x) => x !== id) : [...S.layers, id]; syncLayers(); if (S.mode === "jelajah" && S.tab === "lapisan") drawPanel(); }
	function soloLayer(id: string) { S.layers = [id]; syncLayers(); toast(`Hanya lapisan ${LAYERS.find((l) => l.id === id)?.label ?? ""}`); if (S.mode === "jelajah" && S.tab === "lapisan") drawPanel(); }

	// ---------- catatan sembunyi, petunjuk, toast, tooltip, bantuan
	const hiddenNote = stage.createDiv("mp-x3-hid");
	const hintEl = stage.createDiv("mp-x3-hint is-hidden");
	const toastEl = stage.createDiv("mp-x3-toast");
	const tipEl = stage.createDiv("mp-x7-tip");
	let toastT = 0;
	function toast(t: string) { toastEl.setText(t); toastEl.addClass("is-on"); window.clearTimeout(toastT); toastT = window.setTimeout(() => toastEl.removeClass("is-on"), 2600); }
	function hint(t: string | null) { hintEl.toggleClass("is-hidden", !t); hintEl.setText(t ?? ""); }
	function refreshHidden() {
		const n = S.mode === "o:studio" ? 0 : O.filter((o) => !o.defHidden && v.isHidden(o) && S.layers.includes(o.sys)).length;
		hiddenNote.empty(); hiddenNote.toggleClass("is-hidden", !n);
		if (n) { hiddenNote.createSpan({ text: `${n.toLocaleString("id-ID")} disembunyikan · ` }); const a = hiddenNote.createEl("a", { text: "tampilkan" }); a.onclick = () => showAll(); }
	}
	helpEl = stage.createDiv("mp-x7-help" + (S.help ? " is-on" : ""));
	{
		const hh = helpEl.createDiv("mp-x7-helph"); hh.createSpan({ text: "⌨️ Pintasan & gerakan" });
		const x = hh.createEl("button", { cls: "mp-x7-hx", text: "✕", attr: { "aria-label": "Tutup" } }); x.onclick = () => { S.help = false; helpEl?.removeClass("is-on"); };
		const g = helpEl.createDiv("mp-x7-hg");
		const col = (title: string, rows: [string, string][]) => { const c = g.createDiv("mp-x7-hc"); c.createDiv({ cls: "mp-x7-hct", text: title }); for (const [k, d] of rows) { const r = c.createDiv("mp-x7-hr"); r.createSpan({ cls: "mp-x7-kbd", text: k }); r.createSpan({ text: d }); } };
		col("Gerakan", [["Seret", "putar model"], ["Scroll / cubit", "perbesar–perkecil"], ["Klik kanan / 2 jari", "geser"], ["Ketuk 2×", "fokus ke struktur"], ["Diam di atas", "nama struktur (desktop)"]]);
		col("Pandangan", [["1 – 6", "depan · belakang · kiri · kanan · atas · bawah"], ["F", "pas ke pilihan / semua"], ["R", "reset tampilan"], ["+ / −", "perbesar / perkecil"]]);
		col("Alat", [["/", "cari struktur"], ["I", "isolasi pilihan"], ["H", "sembunyikan pilihan"], ["A", "tampilkan semua"], ["X", "tembus pandang"], ["C", "potongan"], ["E", "urai"], ["D", "diseksi"], ["L", "label"], ["Esc", "batal / tutup"]]);
	}
	const kbdTip = Platform.isMobile ? null : stage.createDiv({ cls: "mp-x7-kh", text: "Tekan ? untuk pintasan" });
	if (kbdTip) { const kt = window.setTimeout(() => kbdTip.addClass("is-off"), 6000); saatLepas(wrap, () => window.clearTimeout(kt)); }

	// ---------- konteks mode
	const ctx: Ctx = {
		hub, v, stage,
		layers: () => S.layers,
		setLayers: (ls) => { S.layers = [...new Set(ls)]; syncLayers(); if (S.mode === "jelajah" && S.tab === "lapisan") drawPanel(); },
		xray: (on) => { S.xray = on; xb.toggleClass("is-on", on); applyOpacity(); },
		redraw: () => drawPanel(),
		select: (o, focus) => { if (o) selectObj(o, !!focus, true); else { v.select(null); S.sel = -1; S.selN = ""; drawPanel(); } },
		refreshHidden, toast, hint,
	};

	// ---------- lapisan & opasitas
	function applyOpacity() {
		for (const l of LAYERS) if (v.sys.has(l.id)) { const base = S.opac[l.id] ?? 1; const xr = S.xray && (l.id === "9" || l.id === "4") ? (l.id === "9" ? 0.14 : 0.13) : 1; v.setOpacity(l.id, Math.min(base, xr)); }
	}
	function syncLayers() {
		for (const l of LAYERS) v.setVisible(l.id, S.layers.includes(l.id)); applyOpacity();
		if (S.peelOpen && S.peel > 0 && depthReady) v.peelTo(S.peel / 100, S.peelBox && selectedObjs().length ? boundsOf(selectedObjs(), 0.07) : null);
		refreshHidden(); drawLDock(); updateSec(); updNote();
	}
	// 7.3: lapisan kehamilan (plasenta/amnion aterm, HRA) adalah model terpisah yang tidak diskalakan ke tubuh ini —
	// audit 7.3: plasenta menonjol ±11 cm di depan kulit perut. Tampilkan catatan jujur saat lapisan itu tampil.
	function updNote() {
		const note = (stage.querySelector(":scope > .mp-a3-note") as HTMLElement | null) ?? stage.createDiv("mp-a3-note");
		const ex = S.explode > 0;
		const on = (FEM && S.layers.includes("11")) || ex;
		note.toggleClass("is-on", on); note.empty(); if (!on) return;
		setIcon(note.createSpan("mp-a3-note-ic"), "info");
		if (ex) { note.createSpan({ text: "Tampilan urai: struktur digeser dari posisi anatomisnya. Kembalikan dengan menggeser urai ke 0." }); return; }
		note.createSpan({ text: S.layers.includes("9") ? "Lapisan kehamilan berasal dari model terpisah (kehamilan aterm) dan tidak diskalakan ke tubuh ini, sehingga menembus kulit perut. Posisinya konseptual." : "Lapisan kehamilan: model terpisah (kehamilan aterm), tidak diskalakan ke tubuh ini. Posisi konseptual." });
	}
	const selectedObjs = (): AObj[] => S.sel >= 0 ? [O[S.sel]] : S.group >= 0 ? objsUnder(S.group).map((i) => O[i]) : S.topic ? objsForTopicSafe(TOPICS.find((t) => t.id === S.topic)!) : [];
	const selName = () => S.sel >= 0 ? nameOf(O[S.sel]) : "";

	const markSeen = (o: AObj) => { const a = (m.anatSeen!["3d"] ??= []); if (!a.includes(o.base)) { a.push(o.base); if (a.length > 5000) a.shift(); hub.plugin.requestSave(); } };
	function selectObj(o: AObj | null, focus = false, keepMode = false) {
		S.sel = o ? o.i : -1; S.selN = o ? o.n : ""; S.group = -1; S.groupN = ""; S.topic = "";
		v.select(o); v.setGlow([]);
		if (o) { markSeen(o); if (!S.layers.includes(o.sys)) { S.layers.push(o.sys); syncLayers(); } v.show([o]); if (focus) v.focus([o]); if (!keepMode || S.mode === "jelajah") S.tab = "info"; if (narrow && S.sheet === "min") setSheet("half"); }
		if (S.exOpen) exTarget();
		drawPanel();
	}
	function selectGroup(gi: number) {
		S.group = gi; S.groupN = groups()[gi]?.name ?? ""; S.sel = -1; S.selN = ""; S.topic = "";
		const os = objsUnder(gi).map((i) => O[i]);
		for (const o of os) if (!S.layers.includes(o.sys)) S.layers.push(o.sys);
		syncLayers(); v.show(os.filter((o) => !o.defHidden));
		v.select(null, os.map((o) => o.i), shortName(groups()[gi].name)); v.focus(os);
		if (S.exOpen) exTarget();
		S.tab = "info"; drawPanel();
	}
	function selectTopic(os: AObj[], t: AnatTopic, focus = true) {
		S.topic = t.id; S.sel = -1; S.selN = ""; S.group = -1; S.groupN = "";
		for (const o of os) if (!S.layers.includes(o.sys)) S.layers.push(o.sys);
		syncLayers();
		if (os.length && !t.t.includes("sys:9")) { v.show(os); v.select(os.length === 1 ? os[0] : null, os.length > 1 ? os.map((o) => o.i) : [], t.name); if (focus) v.focus(os); } else v.select(null);
		S.tab = "info"; drawPanel();
	}

	// ---------- aksi bersama (tombol & keyboard)
	function isolateSel() { const os = selectedObjs(); if (os.length) { v.isolate(os); v.focus(os); refreshHidden(); } else toast("Pilih struktur dulu"); }
	function hideSel() { const os = selectedObjs(); if (!os.length) { toast("Pilih struktur dulu"); return; } v.hide(os); v.select(null); S.sel = -1; S.selN = ""; S.group = -1; S.groupN = ""; S.topic = ""; refreshHidden(); toast(`Disembunyikan: ${os.length === 1 ? shortName(os[0]) : os.length + " struktur"}`); drawPanel(); }
	function showAll() { v.showAll(); if (S.peelOpen && S.peel > 0) { S.peel = 0; pR.value = "0"; applyPeel(); } refreshHidden(); }
	function resetView() { v.view("depan"); v.setGlow([]); }
	function toggleXray() { S.xray = !S.xray; xb.toggleClass("is-on", S.xray); applyOpacity(); }
	/** HP: panggung sedikit lebih tinggi saat bilah potong/urai/diseksi terbuka agar model tetap terlihat. */
	function syncBars() { stage.toggleClass("has-bar", S.clipOpen || S.exOpen || S.peelOpen); }
	function toggleClip() { S.clipOpen = !S.clipOpen; cb.toggleClass("is-on", S.clipOpen); clipBar.toggleClass("is-open", S.clipOpen); if (!S.clipOpen) { S.clip = "none"; syncClipBtns(); applyClip(); } else updateSec(); syncBars(); }
	function toggleExplode() { S.exOpen = !S.exOpen; eb.toggleClass("is-on", S.exOpen); exBar.toggleClass("is-open", S.exOpen); if (S.exOpen) exTarget(); else { S.explode = 0; updNote(); v.setExplode(0); exR.value = "0"; } syncBars(); }
	function togglePeel() { S.peelOpen = !S.peelOpen; db.toggleClass("is-on", S.peelOpen); peelBar.toggleClass("is-open", S.peelOpen); if (S.peelOpen && S.peel <= 0) { S.peel = 1.2; pR.value = "1.2"; } applyPeel(); syncBars(); }
	function toggleLabels() { v.labelOn = !v.labelOn; lb.toggleClass("is-on", v.labelOn); v.requestRender(); }

	// ---------- ketukan
	v.opts.onPick = (o, ev) => {
		tipEl.removeClass("is-on");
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
		if (id.startsWith("sec:")) { const o = O[Number(id.slice(4))]; if (o) selectObj(o); return; }
		modeById(S.mode)?.pin?.(ctx, id);
	};
	// 5.7: nama struktur saat kursor diam (desktop; tidak saat kuis)
	v.enableHover(Platform.isMobile ? null : (o, x, y) => {
		const md = modeById(S.mode);
		if (!o || !S.hover || v.quiz || md?.cat === "kuis" || T.tool === "ukur" || T.tool === "pin") { tipEl.removeClass("is-on"); return; }
		const r = stage.getBoundingClientRect();
		tipEl.empty();
		const lc = LAYERS.find((l) => l.id === o.sys);
		tipEl.style.setProperty("--c", lc?.color ?? "#38bdf8");
		tipEl.createDiv({ cls: "mp-x7-tipn", text: ux().lang === "id" ? nameOf(o) : uxName(o) });
		tipEl.createDiv({ cls: "mp-x7-tips", text: lc?.label ?? "" });
		const nm = nameOf(o); const la = latinFull(o.base); if (la && nrm(la) !== nrm(nm)) tipEl.createDiv({ cls: "mp-x7-tipl", text: la });
		tipEl.addClass("is-on");
		const w = tipEl.offsetWidth, hgt = tipEl.offsetHeight;
		let lx = x - r.left + 14, ly = y - r.top + 16;
		if (lx + w > r.width - 8) lx = x - r.left - w - 12;
		if (ly + hgt > r.height - 60) ly = y - r.top - hgt - 12;
		tipEl.style.left = `${Math.max(6, lx)}px`; tipEl.style.top = `${Math.max(6, ly)}px`;
	});

	// ---------- 5.7: pintasan keyboard (hanya saat fokus di atlas, tidak saat mengetik)
	stage.addEventListener("pointerdown", () => { if (document.activeElement !== inp) stage.focus({ preventScroll: true }); });
	wrap.addEventListener("keydown", (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const tg = e.target as HTMLElement;
		if (tg?.closest?.("input, textarea, select, [contenteditable='true']")) return;
		const k = e.key; let ok = true;
		const views: Record<string, Parameters<Atlas3D["view"]>[0]> = { "1": "depan", "2": "belakang", "3": "kiri", "4": "kanan", "5": "atas", "6": "bawah" };
		const quiz = modeById(S.mode)?.cat === "kuis";
		if (views[k]) v.view(views[k]);
		else if (k === "/") { inp.focus(); inp.select(); }
		else if (k === "?") { S.help = !S.help; helpEl?.toggleClass("is-on", S.help); }
		else if (k === "+" || k === "=") v.zoom(0.8);
		else if (k === "-" || k === "_") v.zoom(1.25);
		else if (k === "Escape") { if (S.help) { S.help = false; helpEl?.removeClass("is-on"); } else if (T.tool !== "pilih") setTool("pilih"); else if (S.sel >= 0 || S.group >= 0 || S.topic) selectObj(null); else ok = false; }
		else if (quiz) ok = false;
		else switch (k.toLowerCase()) {
			case "f": { const os = selectedObjs(); if (os.length) v.focus(os); else v.frameVisible(); break; }
			case "r": resetView(); break;
			case "i": isolateSel(); break;
			case "h": case "delete": hideSel(); break;
			case "a": showAll(); break;
			case "x": toggleXray(); break;
			case "c": toggleClip(); break;
			case "e": toggleExplode(); break;
			case "d": togglePeel(); break;
			case "l": toggleLabels(); break;
			default: ok = false;
		}
		if (ok) { e.preventDefault(); e.stopPropagation(); }
	});

	// ---------- dok kategori & mode
	function drawDock() {
		dock.empty();
		const cats = dock.createDiv({ cls: "mp-x3-cats", attr: { role: "tablist" } });
		for (const [id, ic, lbl] of CATS) {
			const b = cats.createEl("button", { cls: "mp-x3-cat" + (S.cat === id ? " is-on" : ""), attr: { "data-cat": id, role: "tab", "aria-selected": String(S.cat === id) } });
			b.createSpan({ cls: "mp-x3-cati", text: ic }); b.createSpan({ cls: "mp-x3-catl", text: lbl });
			b.onclick = () => { S.cat = id; if (id === "jelajah") switchMode("jelajah"); drawDock(); if (id !== "jelajah" && modeById(S.mode)?.cat !== id) drawCat(); };
		}
	}
	function drawCat() { if (S.cat === "regio") drawRegio(); else drawModeList(); }
	function modeBadge(md: Mode, t: HTMLElement, b: HTMLElement) {
		const ms = md.models ?? ["m"];
		if (!fits(md, FEM)) { b.addClass("is-other"); t.createDiv({ cls: "mp-x3-mbadge", text: FEM ? "♂ Ketuk untuk beralih ke model laki-laki" : "♀ Ketuk untuk beralih ke model perempuan" }); }
		else if (ms.length === 1 && ms[0] === "f") t.createDiv({ cls: "mp-x3-mbadge is-f", text: "♀ Khusus model perempuan" });
		else if (md.maleOnly) t.createDiv({ cls: "mp-x3-mbadge", text: "♂ Khusus model laki-laki" });
	}
	function drawModeList() {
		panel.empty();
		const cat = CATS.find((c) => c[0] === S.cat)!;
		const hd = panel.createDiv("mp-x7-lh"); hd.createDiv({ cls: "mp-x3-ph", text: `${cat[1]} ${cat[2]}` });
		const all = MODES.filter((x) => x.cat === S.cat);
		hd.createSpan({ cls: "mp-x7-count", text: `${all.length} mode` });
		const sb = panel.createDiv("mp-x7-msearch"); const si = sb.createSpan(); setIcon(si, "search");
		const mi = sb.createEl("input", { type: "text", attr: { placeholder: "Saring mode…", "aria-label": "Saring mode" } }); mi.value = S.mq;
		const g = panel.createDiv("mp-x3-modes");
		const fill = () => {
			g.empty(); const qq = nrm(S.mq);
			const list = all.filter((x) => !qq || nrm(`${x.label} ${x.desc}`).includes(qq));
			if (!list.length) g.createDiv({ cls: "mp-x3-empty", text: "Tidak ada mode yang cocok." });
			for (const md of list) {
				const b = g.createEl("button", { cls: "mp-x3-mode" + (S.mode === md.id ? " is-on" : ""), attr: { "data-mode": md.id } });
				b.createDiv({ cls: "mp-x3-mi", text: md.icon }); const t = b.createDiv(); t.createDiv({ cls: "mp-x3-mn", text: md.label }); t.createDiv({ cls: "mp-x3-md", text: md.desc });
				modeBadge(md, t, b);
				b.onclick = () => switchMode(md.id);
			}
		};
		mi.oninput = () => { S.mq = mi.value; fill(); };
		fill();
	}
	/** 5.7: halaman Regio — semua regio tubuh (kepala-leher sampai kaki) → Studio organ. */
	function drawRegio() {
		panel.empty();
		const hd = panel.createDiv("mp-x7-lh"); hd.createDiv({ cls: "mp-x3-ph", text: "🧭 Regio tubuh" });
		panel.createDiv({ cls: "mp-small mp-muted", text: "Pilih regio → strukturnya tampil sendiri dengan label, potongan, urai, kupas lapis, poin klinis, dan kuis ketuk. Mata, hidung, mulut & gigi, tenggorokan, telinga, leher sampai tangan dan kaki." });
		const av = new Set(studioAvailable().map((d) => d.id));
		for (const grp of STUDIO_GROUPS) {
			const sec = panel.createDiv("mp-x7-rsec");
			sec.createDiv({ cls: "mp-x7-rsh", text: `${grp.icon} ${grp.name}` });
			const grid = sec.createDiv("mp-os-orgs mp-x7-rgrid");
			for (const id of grp.ids) {
				const d = organDef(id); if (!d) continue;
				const ok = av.has(id);
				const other = !ok && (FEM ? !!d.m && id === "repro-m" : !!d.f && !d.m);
				if (!ok && !other) continue;
				const b = grid.createEl("button", { cls: "mp-os-org" + (ACTIVE === "o:studio" && ok && S.mode === "o:studio" && curStudio === id ? " is-on" : "") + (ok ? "" : " is-other"), attr: { title: ok ? d.name : `${d.name} — ada di model ${FEM ? "laki-laki" : "perempuan"} (ketuk untuk beralih)` } });
				b.style.setProperty("--oc", d.color);
				b.createDiv({ cls: "mp-os-oi", text: d.icon }); b.createDiv({ cls: "mp-os-on", text: d.name });
				if (!ok) b.createDiv({ cls: "mp-x7-rsx", text: FEM ? "♂" : "♀" });
				b.onclick = () => openRegion(id, ok);
			}
		}
		const more = panel.createDiv("mp-x7-rsec");
		more.createDiv({ cls: "mp-x7-rsh", text: "🧠 Mode pendamping" });
		const mm = more.createDiv("mp-x3-quick");
		for (const [id, lbl] of [["c:kranial", "🧠 Saraf kranial"], ["c:dermatom", "🗺️ Dermatom"], ["c:keluhan", "🧭 Keluhan → DD"], ["q:tunjuk", "👆 Kuis tunjuk"]] as [string, string][]) { const md = modeById(id); if (!md || !fits(md, FEM)) continue; const b = mm.createEl("button", { cls: "mp-x3-qk", text: lbl }); b.onclick = () => switchMode(id); }
	}
	let curStudio = "";
	function openRegion(id: string, ok: boolean) {
		curStudio = id; S.cat = "regio";
		if (!ok) { studioOpen(id); S.mode = "o:studio"; new Notice(`Beralih ke model ${FEM ? "laki-laki" : "perempuan"}…`); chooseModel(hub, !FEM); return; }
		if (ACTIVE === "o:studio") { studioOpen(id, ctx); drawDock(); drawPanel(); return; }
		studioOpen(id); switchMode("o:studio");
	}
	function resetViewerForMode() {
		v.onFrame = null; v.clearProps(); v.overlay = null; v.lines = []; v.pins = []; v.setGlow([]); v.select(null); v.quiz = false; v.resetUp();
		if (v.style !== "normal") v.setStyle("normal");
		stage.removeClass("is-xray", "is-edu", "is-ar"); hint(null); clearRuler(ctx);
		S.opac = {}; applyOpacity(); v.recolor(); syncPins(ctx);
		v.restoreExplode(); S.explode = 0; updNote(); S.exOpen = false; exBar.removeClass("is-open"); eb.removeClass("is-on"); exR.value = "0";
		if (S.peelOpen) { S.peelOpen = false; S.peel = 0; pR.value = "0"; peelBar.removeClass("is-open"); db.removeClass("is-on"); v.resetPeel(); }
		tipEl.removeClass("is-on"); syncBars();
	}
	function switchMode(id: string) {
		const want0 = modeById(id);
		if (!fits(want0, FEM)) {
			S.mode = id; S.cat = want0!.cat;
			new Notice(FEM ? `${want0!.label} memakai model laki-laki — beralih model…` : `${want0!.label} memakai model perempuan — beralih model…`);
			chooseModel(hub, !FEM); return;
		}
		const prev = modeById(ACTIVE);
		try { prev?.exit?.(ctx); } catch (e) { console.warn(e); }
		resetViewerForMode();
		S.mode = id; ACTIVE = id; const md = modeById(id)!; S.cat = md.cat; S.sel = -1; S.selN = ""; S.group = -1; S.groupN = ""; S.topic = "";
		if (id !== "jelajah") T.tool = "pilih";
		if (md.layers) { S.layers = [...md.layers]; syncLayers(); }
		try { md.enter?.(ctx); } catch (e) { console.error(e); toast("Mode gagal dimulai: " + (e as Error).message); }
		const h2 = el.querySelector(".mp-x3-head h2"); if (h2) h2.textContent = id === "jelajah" ? "Atlas Anatomi 3D" : `${md.icon} ${md.label}`;
		updateSec(); drawDock(); drawPanel(); drawLDock();
	}

	// ---------- panel
	function drawPanel() {
		const keep = panel.scrollTop; panel.empty();
		const md = modeById(S.mode);
		if (S.mode !== "jelajah" && md) {
			const back = panel.createDiv("mp-x3-back");
			const b = back.createEl("button", { cls: "mp-x3-backb", text: `← ${CATS.find((c) => c[0] === md.cat)?.[2] ?? "Mode"}` }); b.onclick = () => { S.cat = md.cat; drawDock(); drawCat(); };
			const x = back.createEl("button", { cls: "mp-x3-backb", text: "✕ Keluar mode" }); x.onclick = () => switchMode("jelajah");
			const body = panel.createDiv("mp-x3-pbody");
			try { md.panel(ctx, body); } catch (e) { console.error(e); body.createDiv({ cls: "mp-x3-empty", text: "Panel gagal dimuat: " + (e as Error).message }); }
			panel.scrollTop = keep; return;
		}
		if (S.cat !== "jelajah") { drawCat(); return; }
		const tabs = panel.createDiv({ cls: "mp-x3-ptabs", attr: { role: "tablist" } });
		for (const [id, lbl] of [["info", "ℹ️ Info"], ["lapisan", "🗂️ Lapisan"], ["materi", "📚 Materi"], ["daftar", "🌳 Struktur"], ["pin", "📍 Pin"], ["ukur", "📏 Ukur"]] as [Tab, string][]) {
			const b = tabs.createEl("button", { cls: "mp-x3-ptab" + (S.tab === id ? " is-on" : ""), attr: { "data-tab": id, role: "tab", "aria-selected": String(S.tab === id) } });
			const sp = lbl.indexOf(" "); b.createSpan({ cls: "mp-x3-pti", text: lbl.slice(0, sp) }); b.createSpan({ cls: "mp-x3-ptl", text: lbl.slice(sp + 1) });
			b.onclick = () => { S.tab = id; if (id === "ukur") T.tool = "ukur"; else if (T.tool === "ukur") T.tool = "pilih"; for (const [k, bb] of Object.entries(toolBtns)) bb.toggleClass("is-on", k === T.tool); drawPanel(); };
		}
		const body = panel.createDiv("mp-x3-pbody");
		const act = { selectGroup, selectTopic: (t: AnatTopic) => selectTopic(objsForTopicSafe(t), t), selectObj: (o: AObj) => selectObj(o, true), refresh: () => { refreshHidden(); drawPanel(); }, clear: () => selectObj(null) };
		if (S.tab === "lapisan") { layerPanel(body); return; }
		if (S.tab === "materi") { renderMateri(hub, body, (t) => selectTopic(objsForTopicSafe(t), t), m.anatSeen?.["3d"] ?? []); return; }
		if (S.tab === "daftar") { renderTree(body, () => S.layers, (o) => selectObj(o, true), selectGroup); return; }
		if (S.tab === "pin") { pinsPanel(ctx, body, () => ({ layers: [...S.layers], cam: v.getCam(), hidden: O.filter((o) => !o.defHidden && v.isHidden(o)).map((o) => o.n), clip: S.clip, clipT: S.clipT, sel: S.sel >= 0 ? O[S.sel].n : undefined }), (ss) => { S.layers = [...ss.layers]; syncLayers(); v.showAll(); v.hide(O.filter((o) => ss.hidden.includes(o.n))); S.clip = ss.clip as Axis; S.clipT = ss.clipT; S.clipOpen = S.clip !== "none"; clipBar.toggleClass("is-open", S.clipOpen); cb.toggleClass("is-on", S.clipOpen); syncClipBtns(); applyClip(); v.setCam(ss.cam); syncPins(ctx); const so = ss.sel ? O.find((o) => o.n === ss.sel) : null; if (so) selectObj(so); refreshHidden(); new Notice(`📂 Sesi "${ss.name}" dibuka`); }); return; }
		if (S.tab === "ukur") { rulerPanel(ctx, body); return; }
		if (S.sel >= 0 && O[S.sel]) { objCard3(ctx, body, O[S.sel], act); panel.scrollTop = 0; return; }
		if (S.group >= 0 && groups()[S.group]) { groupCard3(ctx, body, S.group, act); return; }
		if (S.topic) { const t = TOPICS.find((x) => x.id === S.topic); if (t) { topicCard3(ctx, body, t); return; } }
		welcome(body);
	}
	/** 5.7: sambutan — gerakan, regio tubuh, mode unggulan, topik acak. */
	function welcome(body: HTMLElement) {
		const e = body.createDiv("mp-x7-wel");
		const h = e.createDiv("mp-x7-welh");
		h.createDiv({ cls: "mp-x7-weli", text: "👆" });
		const ht2 = h.createDiv(); ht2.createDiv({ cls: "mp-strong", text: "Ketuk struktur pada model" }); ht2.createDiv({ cls: "mp-small mp-muted", text: `${stats.bases.toLocaleString("id-ID")} struktur bernama Latin + penjelasan Indonesia dan relevansi klinis.` });
		resumeButton(e, uxHost);
		const gs = e.createDiv("mp-x7-gest");
		for (const [ic, t1, t2] of Platform.isMobile ? [["☝️", "Geser", "putar"], ["🤏", "Cubit", "zum"], ["✌️", "Dua jari", "geser"], ["👆", "Ketuk 2×", "fokus"]] : [["🖱️", "Seret", "putar"], ["🛞", "Scroll", "zum"], ["🖐️", "Klik kanan", "geser"], ["⌨️", "Tombol ?", "pintasan"]]) {
			const g = gs.createDiv("mp-x7-g"); g.createDiv({ cls: "mp-x7-gi", text: ic }); g.createDiv({ cls: "mp-x7-gt", text: t1 }); g.createDiv({ cls: "mp-x7-gd", text: t2 });
		}
		e.createDiv({ cls: "mp-x7-sec", text: "🧭 Jelajahi per regio" });
		const rg = e.createDiv("mp-x7-regs");
		for (const grp of STUDIO_GROUPS) { const b = rg.createEl("button", { cls: "mp-x7-reg" }); b.createDiv({ cls: "mp-x7-regi", text: grp.icon }); b.createDiv({ cls: "mp-x7-regn", text: grp.name }); b.onclick = () => { S.cat = "regio"; drawDock(); drawRegio(); }; }
		e.createDiv({ cls: "mp-x7-sec", text: "⭐ Mode unggulan" });
		const qk = e.createDiv("mp-x3-quick");
		const quick: [string, string][] = FEM
			? [["o:studio", "🔬 Studio organ"], ["c:kranial", "🧠 Saraf kranial"], ["c:obgin", "🤰 Obgin klinis"], ["c:keluhan", "🧭 Penalaran klinis"], ["q:spot", "⏱️ Spot test"], ["c:injeksi", "💉 Titik injeksi"]]
			: [["o:studio", "🔬 Studio organ"], ["c:kranial", "🧠 Saraf kranial"], ["c:keluhan", "🧭 Penalaran klinis"], ["q:spot", "⏱️ Spot test OSCE"], ["c:injeksi", "💉 Titik injeksi"], ["a:jantung", "🫀 Siklus jantung"], ["i:ct", "🩻 CT berdampingan"], ["b:tur", "🎧 Tur suara"]];
		for (const [id, lbl] of quick) { const md = modeById(id); if (!md || !fits(md, FEM)) continue; const b = qk.createEl("button", { cls: "mp-x3-qk", text: lbl }); b.onclick = () => switchMode(id); }
		e.createDiv({ cls: "mp-x7-sec", text: "🎲 Topik acak" });
		const tips = e.createDiv("mp-x3-chips");
		const pool = TOPICS.filter((x) => x.t.length).sort(() => Math.random() - 0.5); const chosen: AnatTopic[] = [];
		for (const t of pool) { if (chosen.length >= 6) break; if (objsForTopicSafe(t).length) chosen.push(t); }
		for (const t of chosen) { const b = tips.createEl("button", { cls: "mp-x3-chip", text: `${tmeta(t).icon} ${t.name}` }); b.onclick = () => selectTopic(objsForTopicSafe(t), t); }
	}
	function layerPanel(el2: HTMLElement) {
		el2.createDiv({ cls: "mp-x3-ph", text: "🗂️ Lapisan sistem" });
		const pr = el2.createDiv("mp-x3-chips");
		for (const p of (FEM ? PRESETS_F : PRESETS)) { const on = p.on.length === S.layers.length && p.on.every((x) => S.layers.includes(x)); const b = pr.createEl("button", { cls: "mp-x3-chip" + (on ? " is-on" : ""), text: p.label }); b.onclick = () => { S.layers = [...p.on]; S.opac = {}; v.showAll(); syncLayers(); drawPanel(); }; }
		const present = new Set(systems().map((x) => x.id));
		for (const l of LAYERS.filter((x) => present.has(x.id))) {
			const on = S.layers.includes(l.id);
			const row = el2.createDiv("mp-x3-layer" + (on ? " is-on" : ""));
			row.style.setProperty("--c", l.color);
			const ck = row.createEl("button", { cls: "mp-x3-lck", attr: { "aria-pressed": String(on), "data-id": l.id, "aria-label": l.label } }); ck.setText(on ? "✓" : "");
			ck.onclick = () => { toggleLayer(l.id); drawPanel(); };
			const nm = row.createDiv("mp-x3-lname"); nm.createSpan({ text: `${l.icon} ${l.label}` });
			const sl = row.createEl("input", { type: "range", cls: "mp-x3-lop", attr: { min: "0.05", max: "1", step: "0.05", "aria-label": `Opasitas ${l.label}` } }); sl.value = String(S.opac[l.id] ?? 1); sl.disabled = !on;
			sl.oninput = () => { S.opac[l.id] = Number(sl.value); applyOpacity(); };
			const solo = row.createEl("button", { cls: "mp-x3-lsolo", text: "Solo", attr: { title: "Tampilkan hanya lapisan ini" } }); solo.onclick = () => { soloLayer(l.id); drawPanel(); };
		}
		const r = el2.createDiv("mp-x3-row");
		const a = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Tampilkan semua struktur" }); a.onclick = () => showAll();
		const b2 = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Reset opasitas" }); b2.onclick = () => { S.opac = {}; applyOpacity(); drawPanel(); };
		// 5.7: tampilan
		el2.createDiv({ cls: "mp-x3-ph", text: "✨ Tampilan" });
		const opts = el2.createDiv("mp-x7-opts");
		const tog = (lbl: string, desc: string, val: boolean, on: (b: boolean) => void) => {
			const row = opts.createEl("label", { cls: "mp-x7-opt" });
			const cbx = row.createEl("input", { type: "checkbox" }); cbx.checked = val; cbx.onchange = () => on(cbx.checked);
			const tx = row.createDiv(); tx.createDiv({ cls: "mp-x7-optn", text: lbl }); tx.createDiv({ cls: "mp-x7-optd", text: desc });
		};
		tog("Penampang padat", "Permukaan potongan berwarna jaringan (tulang, otot, lemak, otak) — tidak tampak kopong.", S.solid, (b) => { S.solid = b; v.setRender({ solid: b }); });
		tog("Cahaya tepi", "Tepi struktur sedikit bercahaya agar bentuk 3D lebih jelas.", S.rim, (b) => { S.rim = b; v.setRender({ rim: b }); });
		if (!Platform.isMobile) tog("Nama saat kursor diam", "Tampilkan nama struktur di bawah kursor setelah ±¼ detik.", S.hover, (b) => { S.hover = b; if (!b) tipEl.removeClass("is-on"); });
		tog("Label irisan", "Beri label otomatis pada struktur yang terpotong saat memakai potongan.", S.secLab, (b) => { S.secLab = b; secB.toggleClass("is-on", b); updateSec(); });
		uxOptions(el2, uxHost, tog);
		el2.createDiv({ cls: "mp-small mp-muted", text: "Geser penggeser untuk membuat lapisan tembus pandang. Struktur yang disembunyikan bawaan (fasia, bursa, pleura) bisa ditampilkan dari tab Struktur. Tips: dok lapisan di bawah model — klik kanan/tekan lama untuk solo." });
	}

	// ---------- pasang kanvas & muat
	v.labelText = (o) => (ux().lang === "id" ? shortName(o) : uxName(o));
	v.attach(stage, labelsEl);
	if (v.solidCaps !== S.solid || v.rimLight !== S.rim) v.setRender({ solid: S.solid, rim: S.rim });
	drawDock(); drawPanel(); drawRes(); refreshHidden(); drawLDock();
	try { installUX(uxHost); } catch (e) { console.warn("ux58", e); }
	// 5.8: sistem yang akan tampil diinflasi paralel di worker dulu (layar tidak membeku), lalu geometri dibangun
	void prefetchGeo([...S.layers, ...(S.sel >= 0 && O[S.sel] ? [O[S.sel].sys] : [])]).then(() => window.setTimeout(() => {
		if (!stage.isConnected) return;
		try {
			syncLayers(); syncClipBtns(); applyClip(); syncBars();
			if (S.alt !== v.altColors) v.setAltColors(S.alt);
			loading.remove();
			if (S.resetHidden) { v.showAll(); S.resetHidden = false; }
			// (re)masuk mode aktif
			const target = S.mode;
			if (ACTIVE) { try { modeById(ACTIVE)?.exit?.(ctx); } catch { /* */ } }
			ACTIVE = "";
			if (target !== "jelajah") { switchMode(target); return; }
			ACTIVE = "jelajah"; resetViewerForMode();
			if (S.sel >= 0 && O[S.sel]) { const o = O[S.sel]; v.show([o]); v.select(o); if (S.pendingFocus) v.focus([o], false); }
			else if (S.topic) { const t = TOPICS.find((x) => x.id === S.topic); if (t) selectTopic(objsForTopicSafe(t), t, S.pendingFocus); }
			else if (S.group >= 0 && groups()[S.group]) selectGroup(S.group);
			if (S.clipOpen && S.clip !== "none") updateSec();
			S.pendingFocus = false; syncPins(ctx); refreshHidden(); drawPanel();
		} catch (e) { console.error(e); loading.setText("Gagal memuat model 3D: " + (e as Error).message); }
	}, 0));
	disclaimer(el);
	attribution(el, FEM);
	void pins;
}
function objsForTopicSafe(t: AnatTopic | undefined): AObj[] { if (!t) return []; try { return objsForTopic(t); } catch { return []; } }

/** 5.7: spanduk status paket model (sedang mengunduh / belum ada / versi sementara). */
function packBanner(hub: HubView, el: HTMLElement, want: MKey, cur: MKey) {
	if (want === cur || want === "m") return;
	const p = PK[want as PKey];
	const fWant = want === "f" || want === "fhd";
	const bn = el.createDiv("mp-x3-hdbn" + (fWant ? " is-f" : ""));
	let text: string;
	if (p.dl) text = p.msg || `Mengunduh ${PLABEL[want as PKey]}…`;
	else if (p.st === "loading" || p.st === "unknown") text = fWant ? "Memuat model perempuan…" : "Memuat model HD…";
	else if (want === "fhd" && cur === "f") text = p.msg || "Model perempuan HD (±23 MB) belum diunduh — sekarang memakai versi ringan. Unduh sekali, lalu dipakai offline.";
	else if (fWant) text = p.msg || `${PLABEL[want as PKey][0].toUpperCase()}${PLABEL[want as PKey].slice(1)} belum diunduh — sementara memakai model laki-laki. Unduh sekali, lalu dipakai offline.`;
	else text = p.msg || "Model HD (±22 MB) belum diunduh — sekarang memakai model ringan. Unduh sekali, lalu bisa dipakai offline.";
	bn.createSpan({ cls: "mp-grow", text });
	if (p.dl) { bn.addClass("is-dl"); bn.createDiv("mp-x7-prog"); }
	const key = want as PKey;
	if (!p.dl && p.st === "absent") { const d = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: want === "mhd" ? "Unduh HD" : want === "fhd" ? "Unduh HD (±23 MB)" : "Unduh (±7,4 MB)" }); d.onclick = () => void getPack(hub, key); }
	if (!p.dl) { const im = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Impor file" }); im.onclick = () => importPack(hub.plugin, PFILE[key], CHECK[key], (b) => { PK[key].st = "ready"; useSource(b); new Notice("✅ Model terpasang"); hub.renderPage(); }); }
	if (want === "fhd" || want === "mhd") { const r = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Pakai ringan" }); r.onclick = () => chooseQuality(hub, false); }
	if (fWant && cur !== "f" && cur !== "fhd") { const r = bn.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Kembali ke laki-laki" }); r.onclick = () => chooseModel(hub, false); }
}

function attribution(el: HTMLElement, fem = false) {
	const a = el.createDiv("mp-a3-attr mp-small mp-muted");
	if (fem) {
		a.createSpan({ text: "Model 3D perempuan (tubuh lengkap): komposit MedPro — kerangka, otot, saraf, pembuluh & organ dari " });
		a.createEl("a", { text: "Z-Anatomy", href: "https://github.com/Z-Anatomy/Models-of-human-anatomy" });
		a.createSpan({ text: " / " });
		a.createEl("a", { text: "BodyParts3D", href: "https://lifesciencedb.jp/bp3d/" });
		a.createSpan({ text: " (© DBCLS, CC BY-SA 4.0) yang dibentuk ulang mengikuti tubuh perempuan, ditambah rahim, ovarium, tuba, vagina, payudara, plasenta & tali pusat dari " });
		a.createEl("a", { text: "HRA 3D Reference Organ Library — united female v1.5", href: "https://doi.org/10.48539/HBM352.BTSQ.586" });
		a.createSpan({ text: " (Kristen Browne & Heidi Schlehlein, HuBMAP/NIH; turunan Visible Human Female, NLM — " });
		a.createEl("a", { text: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/" });
		a.createSpan({ text: "; disederhanakan oleh " });
		a.createEl("a", { text: "ashemag/human-atlas", href: "https://github.com/ashemag/human-atlas" });
		a.createSpan({ text: "). Hasil komposit dibagikan ulang dengan lisensi CC BY-SA 4.0. Nama Indonesia & penjelasan klinis oleh tim MedPro. Bentuk tubuh adalah pendekatan untuk belajar — bukan acuan ukuran klinis." });
		return;
	}
	a.createSpan({ text: "Model 3D: " });
	a.createEl("a", { text: "Z-Anatomy", href: "https://github.com/Z-Anatomy/Models-of-human-anatomy" });
	a.createSpan({ text: " (G. Kervyn, M. Zielinski), turunan " });
	a.createEl("a", { text: "BodyParts3D", href: "https://lifesciencedb.jp/bp3d/" });
	a.createSpan({ text: " © DBCLS — CC BY-SA. Definisi asli: Wikipedia (CC BY-SA). Penjelasan Indonesia: tim MedPro (merujuk Terminologia Anatomica, Wikipedia, buku ajar). Gambar medis: Wikimedia Commons (lisensi bebas, sumber dicantumkan pada tiap gambar). Model disederhanakan untuk MedPro; dibagikan ulang dengan lisensi CC BY-SA 4.0." });
}
export type { Mode };
