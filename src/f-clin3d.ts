/**
 * MedPro 1.2 — mode klinis di atlas 3D: luka bakar (%TBSA + Parkland), dermatom & nyeri alih, lokalisasi lesi neurologis, titik auskultasi.
 */
import { Notice} from "obsidian";
import type { HubView } from "./hub-view";
import { ingatPasien, penunjukPasien } from "./shell/state";
import type { Atlas3D } from "./anat3d-viewer";
import { AObj, objects, sysGeo } from "./anat3d-store";
import { DERMS, dermColor, REFERRED, SEGS, segNines, segPct, skinMap } from "./f-skinmap";
import { DEFICITS, LOCS, Loc } from "./f-neuro-data";
import { addCpptNote, patientSelect } from "./f-common";
import { alertBox, btn, bullets, fmtN, grid, kv, note, num, result, seg, select, table, Tone } from "./kit";
import { diseaseById } from "./med-dis";
import { openDisease } from "./medis3";
import { play } from "./sound";
import { pocusPanel, pocusPins, PUI } from "./f-pocus";
import { LV, leadPanel, leadPins } from "./f-lead3d";
import { visumPanel, visumPick, visumPins } from "./f-visum";
/** Materi untuk penyebab lesi. Ditulis satu per satu, karena kata pertama saja pernah mengarahkan PRES ke depresi dan adenoma hipofisis ke usus besar. Penyebab tanpa materi tidak diberi tautan. */
const MATERI_NEURO: [RegExp, string][] = [[/^perdarahan (intraserebral|putamen|talamus)/i, "perdarahan-intraserebral"], [/^stroke/i, "stroke-iskemik"], [/^(tumor otak|tumor$|tumor fosa posterior|meningioma|medulloblastoma|kraniofaringioma|adenoma hipofisis)/i, "tumor-otak"], [/^multiple sclerosis/i, "sklerosis-multipel"], [/^bell/i, "bells-palsy"], [/^mielitis/i, "mielitis"], [/^siringomielia/i, "siringomielia"], [/^(kompresi medula|tumor ekstramedular|abses epidural)/i, "kompresi-medula-akut"], [/^trauma( tusuk)?$|^hiperekstensi leher/i, "trauma-medula-spinalis"], [/^hnp/i, "hnp"], [/diseksi aorta/i, "aneurisma-aorta"], [/^herpes zoster/i, "herpes-zoster"], [/^otitis media/i, "oma"], [/^mononeuropati dm/i, "neuropati-diabetik"], [/^carpal tunnel/i, "cts"], [/^(kompresi di|kanal guyon)/i, "neuropati-jeratan"]];
const materiNeuro = (t: string) => { const x = MATERI_NEURO.find(([re]) => re.test(t)); return x ? diseaseById(x[1]) : undefined; };

export type ClinMode = "bakar" | "dermatom" | "neuro" | "ausk" | "pocus" | "visum" | "lead";
export const CLIN_MODES: [ClinMode, string, string][] = [["lead", "⚡", "Elektroda & prosedur"], ["bakar", "🔥", "Luka bakar"], ["dermatom", "🗺️", "Dermatom"], ["neuro", "🧠", "Lesi neuro"], ["ausk", "🩺", "Auskultasi"], ["pocus", "🔊", "USG"], ["visum", "⚖️", "Visum"]];
export interface ClinCtx { setLayers: (ls: string[]) => void; xray: (on: boolean) => void; redraw: () => void }

/** Dipanggil saat memasuki mode klinis. */
export function clinEnter(mode: ClinMode, v: Atlas3D, ctx: ClinCtx) {
	v.select(null); v.pins = []; v.overlay = null; v.showAll();
	if (mode === "bakar" || mode === "dermatom" || mode === "visum") { ctx.setLayers(["9"]); ctx.xray(false); v.view("depan"); }
	else if (mode === "pocus") { ctx.setLayers(["9", "8", "1", "5"]); v.setOpacity("9", 0.3); v.view("depan"); }
	else if (mode === "lead") { ctx.setLayers(["9", "1", "5"]); v.setOpacity("9", 0.55); v.view(LV.view === "posterior" ? "belakang" : "depan"); }
	else if (mode === "neuro") { ctx.setLayers(["7", "5"]); ctx.xray(false); }
	else { ctx.setLayers(["1", "9", "8"]); v.setOpacity("9", 0.28); v.view("depan"); }
	if (mode === "bakar") v.overlay = burnOverlay;
	if (mode === "dermatom") v.overlay = dermOverlay;
	if (mode === "ausk") v.pins = auskPins(AU.view);
	if (mode === "pocus") v.pins = pocusPins(PUI.proto);
	if (mode === "lead") v.pins = leadPins(LV.view);
	if (mode === "neuro") { NHL.obj.clear(); NHL.art.clear(); N.pick = ""; v.overlay = neuroOverlay; }
	v.recolor();
}
export function clinExit(v: Atlas3D) { v.overlay = null; v.pins = []; v.select(null); v.recolor(); }

/** Ketukan pada model saat mode klinis. */
export function clinPick(mode: ClinMode, hub: HubView, v: Atlas3D, o: AObj | null, ev: { x: number; y: number }, redraw: () => void) {
	if (mode === "bakar") return burnPick(v, ev, redraw);
	if (mode === "dermatom") return dermPick(v, ev, redraw);
	if (mode === "neuro") { if (o) { new Notice(o.base); } return; }
	if (mode === "visum") return visumPick(hub, v, ev, redraw);
}

export function clinPanel(mode: ClinMode, hub: HubView, el: HTMLElement, v: Atlas3D, ctx: ClinCtx) {
	el.addClass("mp-k"); el.addClass("mp-clin");
	if (mode === "bakar") burnPanel(hub, el, v, ctx);
	else if (mode === "dermatom") dermPanel(hub, el, v, ctx);
	else if (mode === "neuro") neuroPanel(hub, el, v, ctx);
	else if (mode === "pocus") pocusPanel(hub, el, v);
	else if (mode === "lead") leadPanel(hub, el, v, ctx);
	else if (mode === "visum") { v.pins = visumPins(hub); visumPanel(hub, el, v, ctx.redraw); }
	else auskPanel(hub, el, v, ctx);
}

// ================================================================ LUKA BAKAR
const B = { depth: 2 as 1 | 2 | 3, brush: 0.06, fill: false, age: 99, w: 60, hrs: 0, method: "lb" as "lb" | "r9", paint: null as Uint8Array | null, key: "", area: null as Float32Array | null, segArea: null as Float64Array | null, pid: "" };
/** Gambar luka bakar milik satu pasien. Saat pasien berganti disimpan di memori dan dipasang lagi bila kembali; yang digambar sebelum pasien dipilih ikut ke pasien itu. */
ingatPasien("bakar", { get: () => (B.paint?.some((x) => x) ? { paint: B.paint, w: B.w, age: B.age, hrs: B.hrs } : undefined), sidik: () => { let n = 0; for (const x of B.paint ?? []) n = (n * 5 + x) % 1000003; return `${n}|${B.w}|${B.age}|${B.hrs}`; }, set: (v) => { const m = v as { paint: Uint8Array; w: number; age: number; hrs: number } | undefined; B.paint = m?.paint ?? null; B.w = m?.w ?? 60; B.age = m?.age ?? 99; B.hrs = m?.hrs ?? 0; } });
penunjukPasien("bakar", (_h, pid) => { B.pid = pid; });
const BC: Record<number, [number, number, number]> = { 1: [0.98, 0.62, 0.62], 2: [0.93, 0.22, 0.2], 3: [0.36, 0.16, 0.08] };
function burnInit(): boolean {
	const sm = skinMap(); if (!sm) return false;
	if (B.key !== sm.key || !B.paint) {
		B.key = sm.key; B.paint = new Uint8Array(sm.nv);
		const g = sysGeo("9"); const P = g.pos, I = g.idx;
		const area = new Float32Array(sm.nv); const segA = new Float64Array(SEGS.length);
		for (let t = 0; t < I.length; t += 3) {
			const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
			const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
			const A = 0.5 * Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 3;
			area[I[t]] += A; area[I[t + 1]] += A; area[I[t + 2]] += A;
		}
		for (let i = 0; i < sm.nv; i++) segA[sm.seg[i]] += area[i];
		B.area = area; B.segArea = segA;
	}
	return true;
}
function burnOverlay(sysId: string, arr: Float32Array) {
	if (sysId !== "9" || !B.paint) return;
	const P = B.paint;
	for (let i = 0; i < P.length; i++) { const d = P[i]; if (!d) continue; const c = BC[d]; arr[i * 3] = c[0] * c[0]; arr[i * 3 + 1] = c[1] * c[1]; arr[i * 3 + 2] = c[2] * c[2]; }
}
function burnPick(v: Atlas3D, ev: { x: number; y: number }, redraw: () => void) {
	if (!burnInit()) return;
	const h = v.raycast(ev.x, ev.y, "9"); if (!h) return;
	const sm = skinMap()!; const P = B.paint!; const g = sysGeo("9").pos;
	const sg = sm.seg[h.v];
	const erase = P[h.v] === B.depth && B.fill;
	if (B.fill) { for (let i = 0; i < P.length; i++) if (sm.seg[i] === sg) P[i] = erase ? 0 : B.depth; }
	else {
		const r2 = B.brush * B.brush; const [x, y, z] = h.p;
		const toggleOff = P[h.v] === B.depth;
		for (let i = 0; i < P.length; i++) { const dx = g[i * 3] - x, dy = g[i * 3 + 1] - y, dz = g[i * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz <= r2) P[i] = toggleOff ? 0 : B.depth; }
	}
	play("click"); v.recolor(); redraw();
}
interface BurnRes { tbsa: number; part: number; full: number; sup: number; bySeg: { seg: number; pct: number; d: number }[] }
function burnCalc(): BurnRes {
	const out: BurnRes = { tbsa: 0, part: 0, full: 0, sup: 0, bySeg: [] };
	if (!B.paint || !B.area || !B.segArea) return out;
	const sm = skinMap()!; const acc = new Map<number, [number, number, number]>();
	for (let i = 0; i < B.paint.length; i++) { const d = B.paint[i]; if (!d) continue; const s = sm.seg[i]; const a = acc.get(s) ?? [0, 0, 0]; a[d - 1] += B.area[i]; acc.set(s, a); }
	for (const [s, a] of acc) {
		const tot = B.segArea[s] || 1; const pct = B.method === "lb" ? segPct(s, B.age) : segNines(s);
		const [sp, pp, fp] = a.map((x) => (x / tot) * pct);
		out.sup += sp; out.part += pp; out.full += fp;
		out.bySeg.push({ seg: s, pct: pp + fp, d: fp > pp ? 3 : pp > 0 ? 2 : 1 });
	}
	out.tbsa = out.part + out.full;
	out.bySeg.sort((a, b) => b.pct - a.pct);
	return out;
}
function burnPanel(hub: HubView, el: HTMLElement, v: Atlas3D, ctx: ClinCtx) {
	if (!burnInit()) { note(el, "Lapisan kulit tidak tersedia.", "red"); return; }
	el.createDiv({ cls: "mp-clin-h", text: "🔥 Kalkulator luka bakar 3D" });
	el.createDiv({ cls: "mp-k-muted", text: "Pilih kedalaman, lalu ketuk/oles kulit pada model. Putar model untuk sisi belakang. %TBSA dihitung dari luas area yang diwarnai." });
	const r = el.createDiv("mp-k-row");
	seg(r, [["1", "Superfisial"], ["2", "Parsial"], ["3", "Penuh"]], String(B.depth) as "1" | "2" | "3", (x) => { B.depth = +x as 1 | 2 | 3; }, "Kedalaman (kuas)");
	const r2 = el.createDiv("mp-k-row");
	seg(r2, [["0", "Kuas"], ["1", "Isi segmen"]], B.fill ? "1" : "0", (x) => { B.fill = x === "1"; ctx.redraw(); }, "Cara");
	if (!B.fill) { const rr = r2.createDiv("mp-k-field"); rr.createEl("label", { cls: "mp-k-label", text: `Ukuran kuas ${Math.round(B.brush * 100)} cm` }); const s = rr.createEl("input", { type: "range", attr: { min: "2", max: "20", step: "1" } }); s.value = String(Math.round(B.brush * 100)); s.oninput = () => { B.brush = +s.value / 100; (rr.querySelector(".mp-k-label") as HTMLElement).setText(`Ukuran kuas ${s.value} cm`); }; }
	const r3 = el.createDiv("mp-k-row");
	select(r3, "Usia", [["0", "< 1 tahun"], ["1", "1–4 tahun"], ["5", "5–9 tahun"], ["10", "10–14 tahun"], ["15", "15 tahun"], ["99", "Dewasa"]], String(B.age), (x) => { B.age = +x; ctx.redraw(); }, { w: "140px" });
	num(r3, "Berat badan", B.w, (x) => { if (x > 0) { B.w = x; upd(); } }, { unit: "kg", w: "110px" });
	num(r3, "Jam sejak terbakar", B.hrs, (x) => { B.hrs = isFinite(x) ? x : 0; upd(); }, { unit: "jam", w: "130px" });
	seg(el, [["lb", "Lund–Browder"], ["r9", "Rule of nines"]], B.method, (x) => { B.method = x; upd(); }, "Metode");
	const tools = el.createDiv("mp-k-row");
	btn(tools, "Depan", "user", () => v.view("depan"), "ghost"); btn(tools, "Belakang", "user", () => v.view("belakang"), "ghost");
	btn(tools, "Hapus semua", "eraser", () => { B.paint?.fill(0); v.recolor(); upd(); }, "ghost");
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const R = burnCalc();
		const child = B.age < 15;
		const tone: Tone = R.tbsa >= 20 ? "red" : R.tbsa >= 10 ? "amber" : R.tbsa > 0 ? "blue" : "slate";
		const g = grid(out, 140);
		result(g, { label: "%TBSA (parsial + penuh)", value: fmtN(R.tbsa, 1) + "%", tone, big: true, icon: "flame" });
		result(g, { label: "Parsial", value: fmtN(R.part, 1) + "%", icon: "droplet" });
		result(g, { label: "Penuh", value: fmtN(R.full, 1) + "%", tone: R.full > 0 ? "red" : "slate", icon: "square" });
		if (R.sup > 0.05) out.createDiv({ cls: "mp-k-muted", text: `Superfisial ${fmtN(R.sup, 1)}% tidak dihitung dalam TBSA/resusitasi.` });
		const resus = (child ? R.tbsa >= 10 : R.tbsa >= 15) || R.tbsa >= 20;
		if (R.tbsa > 0) {
			const tot = 4 * B.w * R.tbsa;
			const first = tot / 2, firstLeft = Math.max(0, 8 - B.hrs);
			const rate1 = firstLeft > 0 ? first / firstLeft : 0, rate2 = tot / 2 / 16;
			const pk = out.createDiv();
			alertBox(pk, resus ? "red" : "amber", resus ? "Resusitasi cairan diperlukan (Parkland)" : "Cairan: Parkland (bila resusitasi diperlukan)", [
				`Total 24 jam: 4 mL × ${fmtN(B.w)} kg × ${fmtN(R.tbsa, 1)}% = ${fmtN(tot, 0)} mL Ringer laktat`,
				firstLeft > 0 ? `8 jam pertama (sejak kejadian): ${fmtN(first, 0)} mL → ${fmtN(rate1, 0)} mL/jam selama ${fmtN(firstLeft, 1)} jam tersisa` : `Sudah > 8 jam: berikan ${fmtN(first, 0)} mL secepatnya lalu lanjut fase 2`,
				`16 jam berikutnya: ${fmtN(tot / 2, 0)} mL → ${fmtN(rate2, 0)} mL/jam`,
				child && B.w < 30 ? `Anak < 30 kg: TAMBAH cairan rumatan berdekstrosa (Holliday–Segar ≈ ${fmtN(B.w <= 10 ? 4 * B.w : B.w <= 20 ? 40 + 2 * (B.w - 10) : 60 + (B.w - 20), 0)} mL/jam D5½NS)` : "Alternatif: Modified Brooke 2 mL/kg/%TBSA (risiko fluid creep lebih kecil)",
				`Titrasi dengan diuresis: ${child && B.w < 30 ? "1 mL/kg/jam = " + fmtN(B.w, 0) : "0,5 mL/kg/jam = " + fmtN(0.5 * B.w, 0)} mL/jam (kateter urin)`,
			]);
		}
		// kriteria rujuk
		const segs = new Set(R.bySeg.filter((x) => x.pct > 0.05).map((x) => x.seg));
		const crit: string[] = [];
		if (R.part >= 10) crit.push("Luka bakar parsial ≥ 10% TBSA");
		if (R.full > 0) crit.push("Ada luka bakar derajat penuh (full thickness)");
		if (segs.has(1)) crit.push("Mengenai wajah/kepala (curigai trauma inhalasi)");
		if ([18, 19, 20, 21].some((s) => segs.has(s))) crit.push("Mengenai tangan");
		if ([30, 31, 32, 33].some((s) => segs.has(s))) crit.push("Mengenai kaki");
		if (segs.has(9)) crit.push("Mengenai genitalia/perineum");
		if (crit.length) alertBox(out, "red", "Kriteria rujuk ke unit luka bakar", [...crit, "Juga rujuk: luka bakar listrik, kimia, trauma inhalasi, sirkumferensial, disertai trauma/komorbid berat, atau anak di fasilitas tanpa tenaga terlatih."]);
		else note(out, "Kriteria rujuk: parsial ≥ 10% TBSA, derajat penuh, wajah/tangan/kaki/genitalia/sendi besar, listrik, kimia, inhalasi, sirkumferensial, komorbid/trauma.", "blue");
		if (R.bySeg.length) table(out, ["Segmen", "% TBSA"], R.bySeg.filter((x) => x.pct > 0.05).map((x) => [SEGS[x.seg], fmtN(x.pct, 1) + (x.d === 3 ? " (penuh)" : "")]));
		bullets(out, ["Hentikan proses terbakar, siram air mengalir 20 menit (≤ 3 jam pertama), jaga tetap hangat.", "Nilai jalan napas: suara serak, jelaga di hidung/mulut, bulu hidung terbakar → intubasi dini.", "Analgesia IV, profilaksis tetanus, tutup luka dengan balutan bersih/plastik wrap."]);
		const pr = out.createDiv("mp-k-row");
		patientSelect(pr, hub, B.pid, (x) => (B.pid = x), "Simpan ke CPPT");
		btn(pr, "Tambah ke CPPT", "clipboard-plus", () => { if (!R.tbsa) { new Notice("Belum ada area luka bakar."); return; } addCpptNote(hub, B.pid, { o: `Luka bakar: TBSA ${fmtN(R.tbsa, 1)}% (parsial ${fmtN(R.part, 1)}%, penuh ${fmtN(R.full, 1)}%) — ${B.method === "lb" ? "Lund–Browder" : "rule of nines"}. Regio: ${R.bySeg.filter((x) => x.pct > 0.05).map((x) => SEGS[x.seg] + " " + fmtN(x.pct, 1) + "%").join(", ")}.`, a: `Luka bakar ${fmtN(R.tbsa, 1)}% TBSA`, p: R.tbsa ? `Parkland 4 mL × ${B.w} kg × ${fmtN(R.tbsa, 1)}% = ${fmtN(4 * B.w * R.tbsa, 0)} mL RL/24 jam (½ dalam 8 jam pertama). Target diuresis ${B.age < 15 && B.w < 30 ? "1" : "0,5"} mL/kg/jam.` : "" }); }, "soft");
	};
	upd();
}

// ================================================================ DERMATOM
/** 3.0: pilih organ nyeri alih dari mode lain. */
export function dermRef(v: Atlas3D, id: string) { D.ref = id; D.focus = 0; D.info = ""; D.quiz = false; v.pins = []; v.recolor(); }
const D = { focus: 0, ref: "", showAll: true, info: "" as string, side: "" as "" | "l" | "r", quiz: false, ans: 0, qv: -1, score: [0, 0] };
const MYO: Record<string, string> = { C5: "Fleksi siku (biseps); refleks biseps", C6: "Ekstensi pergelangan; refleks brakioradialis", C7: "Ekstensi siku (triseps); refleks triseps", C8: "Fleksi jari (fleksor digitorum profundus jari tengah)", T1: "Abduksi jari kelingking", L2: "Fleksi panggul (iliopsoas)", L3: "Ekstensi lutut (kuadriseps); refleks patela L3–L4", L4: "Dorsofleksi pergelangan kaki (tibialis anterior)", L5: "Ekstensi ibu jari kaki (EHL)", S1: "Plantarfleksi (gastroknemius); refleks Achilles" };
const KEYPT: Record<string, string> = { C2: "Protuberansia oksipitalis", C3: "Fossa supraklavikula", C4: "Puncak sendi akromioklavikula", C5: "Sisi lateral fossa antekubiti", C6: "Ibu jari, falang proksimal dorsal", C7: "Jari tengah, falang proksimal dorsal", C8: "Jari kelingking, falang proksimal dorsal", T1: "Sisi medial fossa antekubiti", T2: "Apeks aksila", T4: "Papila mammae (garis midklavikula)", T10: "Umbilikus", T12: "Pertengahan ligamentum inguinale", L1: "Setengah jarak T12–L2", L2: "Paha anterior tengah", L3: "Kondilus femoralis medial", L4: "Maleolus medial", L5: "Dorsum kaki MTP III", S1: "Tumit lateral", S2: "Fossa poplitea garis tengah", S3: "Tuberositas iskiadika", S5: "Perianal", V1: "Dahi (n. oftalmikus)", V2: "Pipi/bibir atas (n. maksilaris)", V3: "Dagu/bibir bawah (n. mandibularis)" };
function dermActive(d: number, side: number): boolean {
	if (D.quiz) return false;
	if (D.ref) { const r = REFERRED.find((x) => x.id === D.ref); if (!r) return false; return r.derm.includes(DERMS[d]); }
	return D.focus ? d === D.focus : D.showAll;
}
function dermOverlay(sysId: string, arr: Float32Array) {
	if (sysId !== "9") return;
	const sm = skinMap(); if (!sm) return;
	const P = sysGeo("9").pos;
	const r = D.ref ? REFERRED.find((x) => x.id === D.ref) : null;
	for (let i = 0; i < sm.nv; i++) {
		const d = sm.derm[i]; if (!d) continue;
		if (D.quiz) { if (i === D.qv || (D.qv >= 0 && sm.derm[i] === sm.derm[D.qv] && near(P, i, D.qv, 0.04))) { arr[i * 3] = 0.05; arr[i * 3 + 1] = 0.55; arr[i * 3 + 2] = 0.95; } continue; }
		let on = dermActive(d, 0);
		if (on && r) {
			const x = P[i * 3], z = P[i * 3 + 2];
			if (r.side === "l" && x < -0.005) on = false; if (r.side === "r" && x > 0.005) on = false;
			if (r.view === "a" && z < -0.02) on = false; if (r.view === "p" && z > 0.02) on = false;
		}
		if (!on) { if (D.focus || D.ref) { arr[i * 3] *= 0.75; arr[i * 3 + 1] *= 0.75; arr[i * 3 + 2] *= 0.75; } continue; }
		const c = r ? [0.95, 0.25, 0.2] : dermColor(d);
		arr[i * 3] = c[0] * c[0]; arr[i * 3 + 1] = c[1] * c[1]; arr[i * 3 + 2] = c[2] * c[2];
	}
}
function near(P: Float32Array, a: number, b: number, r: number) { const dx = P[a * 3] - P[b * 3], dy = P[a * 3 + 1] - P[b * 3 + 1], dz = P[a * 3 + 2] - P[b * 3 + 2]; return dx * dx + dy * dy + dz * dz < r * r; }
function dermPick(v: Atlas3D, ev: { x: number; y: number }, redraw: () => void) {
	const sm = skinMap(); if (!sm) return;
	const h = v.raycast(ev.x, ev.y, "9"); if (!h) return;
	const d = sm.derm[h.v];
	if (D.quiz) return;
	D.info = DERMS[d] ?? ""; D.focus = d; D.ref = "";
	v.pins = [{ c: h.p, text: DERMS[d] || "?", big: true, color: "#0ea5e9" }];
	v.recolor(); redraw();
}
function dermPanel(hub: HubView, el: HTMLElement, v: Atlas3D, ctx: ClinCtx) {
	el.createDiv({ cls: "mp-clin-h", text: "🗺️ Dermatom & nyeri alih" });
	el.createDiv({ cls: "mp-k-muted", text: "Ketuk kulit untuk melihat dermatomnya. Peta bersifat skematik (batas dermatom antarindividu tumpang-tindih)." });
	const r = el.createDiv("mp-k-row");
	btn(r, "Depan", "user", () => v.view("depan"), "ghost"); btn(r, "Belakang", "user", () => v.view("belakang"), "ghost");
	btn(r, "Semua warna", "palette", () => { D.focus = 0; D.ref = ""; D.showAll = true; D.quiz = false; v.pins = []; v.recolor(); ctx.redraw(); }, D.showAll && !D.focus && !D.ref ? "soft" : "ghost");
	btn(r, D.quiz ? "Keluar kuis" : "Kuis dermatom", "target", () => { D.quiz = !D.quiz; D.focus = 0; D.ref = ""; v.pins = []; if (D.quiz) newQ(v); v.recolor(); ctx.redraw(); }, D.quiz ? "primary" : "ghost");
	if (D.quiz) return dermQuiz(el, v, ctx);
	if (D.info) {
		const g = grid(el, 150);
		result(g, { label: "Dermatom", value: D.info, tone: "violet", big: true, icon: "map" });
		if (KEYPT[D.info]) result(g, { label: "Titik kunci (ASIA)", value: KEYPT[D.info], icon: "crosshair" });
		if (MYO[D.info]) note(el, "Miotom/refleks " + D.info + ": " + MYO[D.info], "blue", "dumbbell");
	}
	const ch = el.createDiv("mp-k-chips mp-derm-chips");
	for (let d = 1; d < DERMS.length; d++) {
		const b = ch.createEl("button", { cls: "mp-k-chip" + (D.focus === d ? " is-on" : ""), text: DERMS[d] });
		const c = dermColor(d); b.style.setProperty("--c", `rgb(${c.map((x) => Math.round(x * 255)).join(",")})`);
		b.onclick = () => { D.focus = D.focus === d ? 0 : d; D.ref = ""; D.info = D.focus ? DERMS[d] : ""; v.pins = []; v.recolor(); ctx.redraw(); };
	}
	el.createDiv({ cls: "mp-clin-h2", text: "Nyeri alih (referred pain)" });
	const rc = el.createDiv("mp-k-chips");
	for (const x of REFERRED) {
		const b = rc.createEl("button", { cls: "mp-k-chip is-red" + (D.ref === x.id ? " is-on" : ""), text: x.organ.split(" (")[0] });
		b.onclick = () => {
			D.ref = D.ref === x.id ? "" : x.id; D.focus = 0; D.info = "";
			v.pins = [];
			const org = x.organObj ? objects().filter((o) => x.organObj!.test(o.base)) : [];
			if (D.ref && org.length) { const c = org[0].c; v.pins = [{ c: [c[0], c[1], c[2] + 0.12], text: x.organ.split(" (")[0], color: "#dc2626", big: true }]; }
			v.view(x.view === "p" ? "belakang" : "depan");
			v.recolor(); ctx.redraw();
		};
	}
	const cur = REFERRED.find((x) => x.id === D.ref);
	if (cur) { alertBox(el, "red", cur.organ, cur.note, "zap"); kv(el, [["Dermatom", cur.derm.join(", ")], ["Sisi", cur.side === "l" ? "Kiri" : cur.side === "r" ? "Kanan" : "Bilateral / sesuai sisi organ"]]); }
}
function newQ(v: Atlas3D) {
	const sm = skinMap(); if (!sm) return;
	let i = 0, guard = 0; do { i = Math.floor(Math.random() * sm.nv); } while ((!sm.derm[i] || DERMS[sm.derm[i]].startsWith("S5")) && guard++ < 999);
	D.qv = i; D.ans = 0;
	const P = sysGeo("9").pos;
	v.pins = [{ c: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], text: "?", big: true, color: "#0ea5e9" }];
	const z = P[i * 3 + 2]; v.view(z < -0.02 ? "belakang" : "depan");
}
function dermQuiz(el: HTMLElement, v: Atlas3D, ctx: ClinCtx) {
	const sm = skinMap(); if (!sm || D.qv < 0) return;
	const right = sm.derm[D.qv];
	el.createDiv({ cls: "mp-an-qlabel", text: "Area biru termasuk dermatom apa?" });
	const near = [right - 2, right - 1, right + 1, right + 2, right + 3].filter((x) => x > 0 && x < DERMS.length && x !== right);
	const opts = [right, ...near.sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
	const g = el.createDiv("mp-k-chips");
	for (const o of opts) {
		const b = g.createEl("button", { cls: "mp-k-chip", text: DERMS[o] });
		b.onclick = () => {
			D.score[1]++; if (o === right) { D.score[0]++; play("correct"); new Notice("✅ Benar: " + DERMS[right]); } else { play("wrong"); new Notice(`❌ Jawaban: ${DERMS[right]}`); }
			newQ(v); v.recolor(); ctx.redraw();
		};
	}
	el.createDiv({ cls: "mp-k-muted", text: `Skor ${D.score[0]}/${D.score[1]}` });
}

// ================================================================ LESI NEUROLOGIS
const N = { side: "r" as "l" | "r", sel: new Set<string>(), pick: "" };
ingatPasien("lokalisasi", { get: () => (N.sel.size ? { side: N.side, sel: [...N.sel], pick: N.pick } : undefined), set: (v) => { const m = v as { side: "l" | "r"; sel: string[]; pick: string } | undefined; N.side = m?.side ?? "r"; N.sel = new Set(m?.sel ?? []); N.pick = m?.pick ?? ""; } });
function score(l: Loc): number {
	if (!N.sel.size) return 0;
	let s = 0;
	for (const r of l.req) s += N.sel.has(r) ? 3 : -2.5;
	for (const o of l.opt) if (N.sel.has(o)) s += 1.5;
	for (const e of l.ex) if (N.sel.has(e)) s -= 3;
	if (l.any && !l.any.some((x) => N.sel.has(x))) s -= 3;
	for (const x of N.sel) if (!l.req.includes(x) && !l.opt.includes(x) && !l.ex.includes(x)) s -= 0.5;
	return s;
}
const BODY = ["hemi_fa", "hemi_leg", "hemi_eq", "hemisens", "propr_ipsi"];
function lesionSide(l: Loc): "l" | "r" | "" {
	if (l.lat === "mid") return "";
	const other = N.side === "r" ? "l" : "r";
	if (l.lat === "contra") return other;
	if (l.lat === "cn") return BODY.some((b) => N.sel.has(b)) ? other : N.side; // sindrom silang: lesi berlawanan dgn defisit tubuh; saraf kranial saja: sisi saraf yang lumpuh
	return N.side;
}
/** Sorot kuat struktur lesi (oranye) & pembuluh (magenta) lewat overlay warna. */
const NHL = { obj: new Set<number>(), art: new Set<number>() };
function neuroOverlay(_sys: string, arr: Float32Array, objs: AObj[]) {
	if (!NHL.obj.size && !NHL.art.size) return;
	for (const o of objs) {
		const a = NHL.obj.has(o.i), b = NHL.art.has(o.i); if (!a && !b) continue;
		const c = a ? [1, 0.32, 0.02] : [0.95, 0.05, 0.6];
		for (let v = o.v0; v < o.v0 + o.vn; v++) { arr[v * 3] = c[0]; arr[v * 3 + 1] = c[1]; arr[v * 3 + 2] = c[2]; }
	}
}
function showLoc(v: Atlas3D, l: Loc) {
	const side = lesionSide(l);
	const names = new Set([...l.obj, ...l.art]);
	const os = objects().filter((o) => names.has(o.base) && (!side || !o.side || o.side === side));
	NHL.obj = new Set(os.filter((o) => l.obj.includes(o.base)).map((o) => o.i)); NHL.art = new Set(os.filter((o) => l.art.includes(o.base)).map((o) => o.i));
	v.overlay = neuroOverlay;
	if (!os.length) { v.select(null); return; }
	v.show(os);
	v.select(null, os.map((o) => o.i), l.name.split(" (")[0]);
	v.focus(os.filter((o) => NHL.obj.has(o.i)).length ? os.filter((o) => NHL.obj.has(o.i)) : os);
}
function neuroPanel(hub: HubView, el: HTMLElement, v: Atlas3D, ctx: ClinCtx) {
	el.createDiv({ cls: "mp-clin-h", text: "🧠 Lokalisasi lesi neurologis" });
	seg(el, [["r", "Sisi KANAN"], ["l", "Sisi KIRI"]], N.side, (x) => { N.side = x; N.pick = ""; ctx.redraw(); }, "Sisi defisit tubuh (bila hanya saraf kranial: sisi saraf yang lumpuh)");
	const groups = [...new Set(DEFICITS.map((d) => d.grp))];
	const wrap = el.createDiv("mp-neuro-defs");
	for (const g of groups) {
		const d = wrap.createEl("details", { cls: "mp-neuro-grp" }); d.open = ["Motorik", "Sensorik"].includes(g) || DEFICITS.some((x) => x.grp === g && N.sel.has(x.id));
		d.createEl("summary", { text: g + (DEFICITS.filter((x) => x.grp === g && N.sel.has(x.id)).length ? ` (${DEFICITS.filter((x) => x.grp === g && N.sel.has(x.id)).length})` : "") });
		const c = d.createDiv("mp-k-chips");
		for (const x of DEFICITS.filter((y) => y.grp === g)) {
			const b = c.createEl("button", { cls: "mp-k-chip" + (N.sel.has(x.id) ? " is-on" : ""), text: x.label });
			b.onclick = () => { if (N.sel.has(x.id)) N.sel.delete(x.id); else N.sel.add(x.id); N.pick = ""; if (!N.sel.size) { NHL.obj.clear(); NHL.art.clear(); v.select(null); } ctx.redraw(); };
		}
	}
	if (N.sel.size) btn(el, "Reset temuan", "rotate-ccw", () => { N.sel.clear(); N.pick = ""; v.select(null); ctx.redraw(); }, "ghost");
	if (!N.sel.size) { note(el, "Pilih temuan pemeriksaan neurologis. MedPro mengurutkan lokasi lesi yang paling sesuai dan menyorotnya di otak/medula spinalis 3D.", "blue"); return; }
	const ranked = LOCS.map((l) => ({ l, s: score(l) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6);
	if (!ranked.length) { alertBox(el, "amber", "Tidak ada pola klasik yang cocok", "Kombinasi temuan tidak sesuai satu lokasi lesi. Pertimbangkan lesi multifokal (stroke multipel, MS, metastasis), penyebab metabolik, atau periksa ulang temuan."); return; }
	const max = Math.max(...ranked.map((x) => x.s));
	if (!N.pick) { N.pick = ranked[0].l.id; window.setTimeout(() => showLoc(v, ranked[0].l), 50); }
	for (const { l, s } of ranked) {
		const side = lesionSide(l);
		const on = N.pick === l.id;
		const c = el.createDiv("mp-neuro-res" + (on ? " is-on" : ""));
		const h = c.createDiv("mp-neuro-res-h");
		h.createSpan({ cls: "mp-neuro-res-t", text: l.name });
		h.createSpan({ cls: "mp-k-badge is-teal", text: Math.round((s / max) * 100) + "%" });
		c.createDiv({ cls: "mp-k-muted", text: `${l.syndrome} · ${l.level}${side ? " · lesi di sisi " + (side === "l" ? "KIRI" : "KANAN") : ""}` });
		c.onclick = () => { N.pick = l.id; showLoc(v, l); ctx.redraw(); };
		if (!on) continue;
		kv(c, [["Pembuluh darah", l.vessel], ["Penyebab tersering", l.dz.join("; ")]]);
		c.createDiv({ cls: "mp-neuro-note", text: l.note });
		const links = c.createDiv("mp-k-chips");
		for (const dz of l.dz) {
			const hit = materiNeuro(dz);
			if (hit) { const b = links.createEl("button", { cls: "mp-k-chip", text: "📖 " + hit.name }); b.onclick = (e) => { e.stopPropagation(); openDisease(hub, hit.id); }; }
		}
	}
	note(el, "Lokalisasi berbasis pola klasik untuk penalaran klinis; konfirmasi dengan pencitraan (CT/MRI) sesuai indikasi.", "amber");
}

// ================================================================ AUSKULTASI
const AU = { view: "jantung" as "jantung" | "paru-a" | "paru-p" };
export const AUSK_POINTS: Record<string, { t: string; d: string; snd?: string }> = {
	A: { t: "Aorta", d: "ICS 2 linea parasternal kanan — murmur stenosis aorta (sistolik ejeksi, menjalar ke karotis), S2 komponen aorta.", snd: "as" },
	P: { t: "Pulmonal", d: "ICS 2 linea parasternal kiri — split S2, murmur stenosis pulmonal/ASD (aliran).", snd: "split" },
	E: { t: "Erb", d: "ICS 3 linea parasternal kiri — murmur regurgitasi aorta paling jelas (diastolik dini, pasien condong ke depan).", snd: "ar" },
	T: { t: "Trikuspid", d: "ICS 4–5 linea parasternal kiri — regurgitasi trikuspid (pansistolik, bertambah saat inspirasi/Carvallo), VSD.", snd: "mr" },
	M: { t: "Mitral (apeks)", d: "ICS 5 linea midklavikula kiri — S3/S4, regurgitasi mitral (pansistolik ke aksila), stenosis mitral (rumble, posisi dekubitus kiri).", snd: "ms" },
};
function rib(name: string, side: "l" | "r") { return objects().find((o) => o.base === name && o.side === side)?.c; }
function auskPins(view: typeof AU.view): Atlas3D["pins"] {
	const st = objects().find((o) => o.base === "Body of sternum")?.c ?? [0, 1.27, 0.1];
	const zf = st[2] + 0.05;
	const yc = (n: string, s: "l" | "r") => rib(`Costal cartilage of ${n} rib`, s)?.[1] ?? NaN;
	const ics = (a: string, b: string, s: "l" | "r") => (yc(a, s) + yc(b, s)) / 2;
	const clav = objects().find((o) => o.base === "Clavicle" && o.side === "l")?.c ?? [0.09, 1.42, 0.05];
	const mcl = Math.abs(clav[0]) * 0.95;
	if (view === "jantung") {
		return [
			{ c: [-0.035, ics("second", "third", "r") || st[1] + 0.07, zf], text: "A", color: "#dc2626", big: true },
			{ c: [0.035, ics("second", "third", "l") || st[1] + 0.07, zf], text: "P", color: "#2563eb", big: true },
			{ c: [0.038, ics("third", "fourth", "l") || st[1] + 0.03, zf], text: "E", color: "#7c3aed", big: true },
			{ c: [0.03, ics("fourth", "fifth", "l") || st[1] - 0.03, zf], text: "T", color: "#16a34a", big: true },
			{ c: [mcl, ics("fifth", "sixth", "l") || st[1] - 0.06, zf - 0.02], text: "M", color: "#ea580c", big: true },
		];
	}
	if (view === "paru-a") {
		const pts: Atlas3D["pins"] = [];
		for (const [s, sx] of [["r", -1], ["l", 1]] as ["l" | "r", number][]) {
			pts.push({ c: [sx * 0.04, (yc("first", s) || st[1] + 0.12) + 0.03, zf - 0.01], text: "1", color: "#0ea5e9" });
			pts.push({ c: [sx * mcl, ics("second", "third", s) || st[1] + 0.06, zf - 0.02], text: "2", color: "#0ea5e9" });
			pts.push({ c: [sx * mcl, ics("fourth", "fifth", s) || st[1] - 0.02, zf - 0.02], text: s === "r" ? "3 (lobus tengah)" : "3 (lingula)", color: "#0ea5e9" });
			pts.push({ c: [sx * (mcl + 0.06), ics("sixth", "seventh", s) || st[1] - 0.08, zf - 0.07], text: "4", color: "#0ea5e9" });
		}
		return pts;
	}
	const vy = (n: string) => objects().find((o) => o.base === "Vertebra " + n)?.c;
	const pts: Atlas3D["pins"] = [];
	for (const sx of [-1, 1]) for (const [n, lbl] of [["T2", "Apeks"], ["T5", "Atas"], ["T8", "Bawah"], ["T10", "Basal"]] as [string, string][]) { const c = vy(n); if (c) pts.push({ c: [sx * 0.065, c[1], c[2] - 0.09], text: lbl, color: "#0ea5e9" }); }
	return pts;
}
function auskPanel(hub: HubView, el: HTMLElement, v: Atlas3D, ctx: ClinCtx) {
	el.createDiv({ cls: "mp-clin-h", text: "🩺 Titik auskultasi" });
	seg(el, [["jantung", "Jantung"], ["paru-a", "Paru depan"], ["paru-p", "Paru belakang"]], AU.view, (x) => { AU.view = x; v.pins = auskPins(x); v.view(x === "paru-p" ? "belakang" : "depan"); v.requestRender(); ctx.redraw(); }, "Area");
	if (AU.view === "jantung") {
		for (const [k, p] of Object.entries(AUSK_POINTS)) {
			const c = el.createDiv("mp-ausk-pt");
			c.createSpan({ cls: "mp-ausk-pt-k is-" + k, text: k });
			const t = c.createDiv(); t.createDiv({ cls: "mp-strong", text: p.t }); t.createDiv({ cls: "mp-k-muted", text: p.d });
		}
		note(el, "Urutan: inspeksi-palpasi (iktus kordis, thrill) → auskultasi A–P–E–T–M dengan diafragma, lalu bel di apeks (S3/S4, rumble MS) dan Erb (AR).", "blue");
	} else {
		bullets(el, ["Bandingkan kiri dan kanan pada setiap tingkat (simetris, zig-zag).", "Minta pasien bernapas dalam lewat mulut; dengarkan minimal satu siklus penuh per titik.", AU.view === "paru-a" ? "Lobus tengah kanan & lingula hanya terdengar dari depan (ICS 4–5)." : "Sebagian besar lobus bawah terdengar dari belakang; minta pasien menyilangkan lengan agar skapula tersibak.", "Nilai: suara napas (vesikuler/bronkial/menurun), suara tambahan (ronki, mengi, gesekan pleura), dan resonansi vokal."]);
	}
	btn(el, "Buka simulator bunyi jantung & paru", "audio-lines", () => hub.navigate("mauskultasi"), "primary");
}
