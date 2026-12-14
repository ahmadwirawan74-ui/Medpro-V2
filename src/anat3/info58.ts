/**
 * MedPro 5.8 — tambahan KARTU INFO struktur: kartu O-I-N-A otot + animasi gerak & penanda origo/insersio,
 * ukuran model vs ukuran normal organ (+ ukur otomatis), lafal Latin, jembatan keledai terkait, ekspor 3D.
 */
import { nameOf, objects, type AObj } from "../anat3d-store";
import { aid } from "../aid/index";
import type { Ctx } from "./ctx";
import { NAV } from "./ctx";
import { extents, vdist, type V3 } from "./geo58";
import { mnemFor } from "./belajar58";
import { romGroup, romPose } from "./rom58";
import { animate } from "./ui58";
import { export3D, pronounce, UXREF } from "./ux58";

const NORM: [RegExp, string][] = [
	[/^Liver$/, "Rentang di garis midklavikula 6–12 cm (perkusi); kraniokaudal USG ≤ 15–16 cm; berat 1,2–1,5 kg"],
	[/^Spleen$/, "Panjang < 12–13 cm, tebal < 5 cm (aturan 1-3-5-7-9-11: 1×3×5 inci, 7 ons, di bawah iga 9–11)"],
	[/^Kidney$/, "Panjang 10–12 cm, lebar 5–7 cm, tebal ±3 cm; selisih kiri–kanan < 2 cm"],
	[/^(Left ventricle|Right ventricle)$/, "Jantung ±12 × 8–9 × 6 cm (sebesar kepalan), 250–350 g; rasio kardiotoraks < 0,5; dinding VKi ≤ 11 mm"],
	[/^Pancreas$/, "Panjang 12–15 cm; tebal kaput ≤ 3 cm, korpus ≤ 2,5 cm; duktus Wirsung ≤ 3 mm"],
	[/^Gallbladder$/, "7–10 × 3–4 cm; dinding < 3 mm; duktus koledokus ≤ 6 mm"],
	[/^Urinary bladder$/, "Kapasitas 400–600 mL; sisa urin pascakemih < 50–100 mL"],
	[/^Prostate$/, "±4 × 3 × 2 cm, volume 20–25 mL (> 30 mL = membesar)"],
	[/^Uterus$/, "Nulipara ±7,5 × 5 × 2,5 cm; endometrium bervariasi menurut siklus"],
	[/^Ovary$/, "±3 × 2 × 1 cm (volume 5–10 mL pada usia reproduksi)"],
	[/^Testis$/, "±4–5 × 3 × 2,5 cm (volume 15–25 mL)"],
	[/^(Thyroid gland|Right lobe of thyroid gland|Left lobe of thyroid gland)$/, "Lobus 4–6 × 1,5–2 × 1–2 cm; istmus ≤ 3–5 mm; volume total 10–20 mL"],
	[/^Abdominal aorta$/, "Diameter < 2–3 cm; ≥ 3 cm = aneurisma aorta abdominal"],
	[/^Trachea$/, "Panjang 10–12 cm, diameter 1,5–2,5 cm"],
	[/^Oesophagus$/, "Panjang ±25 cm (dari gigi seri ke kardia ±40 cm)"],
	[/^Stomach$/, "Kapasitas ±1–1,5 L"],
	[/^(Sclera|Vitreous body)$/, "Bola mata: panjang aksial ±24 mm"],
	[/^Lens$/, "Diameter ±9–10 mm, tebal ±4 mm"],
	[/^Femur$/, "Tulang terpanjang, ±¼ tinggi badan (±45–48 cm)"],
	[/^Duodenum$/, "Panjang ±25 cm (C-loop mengelilingi kaput pankreas)"],
	[/^Humerus$/, "±30–33 cm pada dewasa"],
];
const cm = (m: number) => (m * 100).toFixed(1).replace(".", ",");
/** Tombol 🔊 lafal Latin (Web Speech; suara Italia/Latin bila ada). */
export function sayBtn(el: HTMLElement, o: AObj) { const b = el.createEl("button", { cls: "mp-58-say is-in", text: "🔊", attr: { title: "Dengarkan lafal Latin", "aria-label": "Dengarkan lafal Latin" } }); b.onclick = (e) => { e.stopPropagation(); pronounce(o); }; }
/** Bagian tambahan kartu info (O-I-N-A, ukuran, jembatan keledai, ekspor). */
export function infoExtra(c: Ctx, card: HTMLElement, o: AObj) {
	const uxh = UXREF.h;
	const a = aid(o.base) ?? {};
	// O-I-N-A
	if (o.sys === "4" && (a.o || a.i || a.v || a.a)) {
		const g = card.createDiv("mp-58-oina");
		for (const [k, t, v] of [["O", "Origo", a.o], ["I", "Insersio", a.i], ["N", "Inervasi", a.v], ["A", "Aksi", a.a]] as [string, string, string | undefined][]) { const q = g.createDiv("mp-58-oq"); q.createDiv({ cls: "mp-58-ok", text: k }); q.createDiv({ cls: "mp-58-ot", text: t }); q.createDiv({ cls: "mp-58-ov", text: v ?? "—" }); }
		const row = card.createDiv("mp-x3-acts");
		const e = extents([o]);
		if (e) { const b = row.createEl("button", { cls: "mp-btn mp-btn-sm", text: "📍 Tandai ujung origo/insersio" }); b.onclick = () => { const [p0, p1] = e.ends; const prox = p0[1] > p1[1] ? [p0, p1] : [p1, p0]; c.v.pins = [{ c: prox[0] as V3, text: "O (perkiraan)", color: "#22c55e", big: true }, { c: prox[1] as V3, text: "I (perkiraan)", color: "#ef4444", big: true }]; c.v.requestRender(); c.toast("Ujung proksimal ≈ origo, distal ≈ insersio (untuk otot anggota gerak)"); }; }
		const mv = findMotion(o);
		if (mv) {
			const b = row.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: `▶ Gerakkan (${mv.label})` });
			const side = o.side === "l" ? "l" : "r"; let busy = false;
			const angAt = (k: number) => { const sn = Math.sin(k * Math.PI); return mv.sign > 0 ? sn * mv.amp : mv.joint === "siku" || mv.joint === "lutut" ? 90 * (1 - sn) : -sn * mv.amp; };
			b.onclick = () => {
				if (busy) return; busy = true; b.addClass("is-busy"); c.toast(`Menyiapkan gerak ${mv.label}…`);
				// pose awal dihitung dulu (bobot kulit/otot per tulang), baru animasi dimulai — agar gerak terlihat utuh
				window.setTimeout(() => {
					const f0 = romPose(mv.joint, mv.motion, angAt(0), side); if (!f0) { busy = false; b.removeClass("is-busy"); return; }
					c.v.setPose(f0); c.v.setGlow(objects().filter((x) => x.base === o.base && x.side === o.side), 0x22c55e);
					window.requestAnimationFrame(() => animate(3000, (k) => { const f = romPose(mv.joint, mv.motion, angAt(k), side); if (f) c.v.refreshPose(f); }, () => { window.setTimeout(() => { c.v.setPose(null); c.v.setGlow([]); busy = false; b.removeClass("is-busy"); }, 350); }));
				}, 40);
			};
		}
	}
	// ukuran
	const nrm = NORM.find(([re]) => re.test(o.base));
	if (nrm || o.sys === "8" || o.sys === "1") {
		const e = extents(objects().filter((x) => x.base === o.base && x.side === o.side));
		if (e && (nrm || e.len[0] > 0.02)) {
			const box = card.createDiv("mp-58-size"); box.createDiv({ cls: "mp-58-szh", text: "📏 Ukuran" });
			box.createDiv({ text: `Model: ${cm(e.len[0])} × ${cm(e.len[1])} × ${cm(e.len[2])} cm (panjang × lebar × tebal)` });
			if (nrm) box.createDiv({ cls: "mp-58-szn", text: `Normal dewasa: ${nrm[1]}` });
			const b = box.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Ukur di model" }); b.onclick = () => { c.v.lines = [{ a: e.ends[0], b: e.ends[1], color: "#fbbf24", text: `${cm(vdist(e.ends[0], e.ends[1]))} cm` }]; c.v.requestRender(); };
		}
	}
	// jembatan keledai
	for (const m of mnemFor(o).slice(0, 2)) { const d = card.createDiv("mp-58-mn"); d.createDiv({ cls: "mp-58-mnh", text: `🧠 ${m.t}` }); d.createDiv({ cls: "mp-58-mnm", text: m.m }); const b = d.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Lihat di model" }); b.onclick = () => NAV.mode?.("b:jembatan"); }
	// ekspor
	if (uxh) { const row = card.createDiv("mp-x3-acts"); const g1 = row.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "📦 Ekspor GLB" }); g1.onclick = () => void export3D(uxh, objects().filter((x) => x.base === o.base && x.side === o.side), "glb", nameOf(o)); const g2 = row.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "🖨️ Ekspor STL (cetak 3D)" }); g2.onclick = () => void export3D(uxh, objects().filter((x) => x.base === o.base && x.side === o.side), "stl", nameOf(o)); }
}
/** Gerak sendi yang dikerjakan otot ini (dari tabel agonis ROM). */
function findMotion(o: AObj): { joint: string; motion: string; sign: number; amp: number; label: string } | null {
	const J: [string, string, number, string, string][] = [["siku", "fl", 110, "fleksi siku", "ekstensi siku"], ["bahu", "fl", 90, "fleksi bahu", "ekstensi bahu"], ["bahu", "ab", 80, "abduksi bahu", "adduksi bahu"], ["wrist", "fl", 60, "fleksi pergelangan", "ekstensi pergelangan"], ["wrist", "dev", 20, "deviasi radial", "deviasi ulnar"], ["panggul", "fl", 70, "fleksi panggul", "ekstensi panggul"], ["panggul", "ab", 35, "abduksi panggul", "adduksi panggul"], ["lutut", "fl", 90, "fleksi lutut", "ekstensi lutut"], ["ankle", "df", 25, "dorsofleksi", "plantarfleksi"]];
	for (const [j, m, amp, lp, ln] of J) { const g = romGroup(j, m); if (!g) continue; if (g.ag.test(o.base)) return { joint: j, motion: m, sign: 1, amp, label: lp }; if (g.an.test(o.base)) return { joint: j, motion: m, sign: -1, amp: Math.min(amp, j === "siku" || j === "lutut" ? 25 : amp), label: ln }; }
	return null;
}
