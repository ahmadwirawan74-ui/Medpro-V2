/** Gerak sendi yang dikerjakan sebuah otot, dan ukuran struktur pada model dibanding ukuran normal dewasa. */
import { objects, type AObj } from "../anat3d-store";
import type { Ctx } from "./ctx";
import { extents, vdist, type V3 } from "./geo58";
import { romGroup, romPose } from "./rom58";
import { animate } from "./ui58";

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
/** Gerak sendi yang dikerjakan otot ini (dari tabel agonis ROM). */
export function findMotion(o: AObj): { joint: string; motion: string; sign: number; amp: number; label: string } | null {
	const J: [string, string, number, string, string][] = [["siku", "fl", 110, "fleksi siku", "ekstensi siku"], ["bahu", "fl", 90, "fleksi bahu", "ekstensi bahu"], ["bahu", "ab", 80, "abduksi bahu", "adduksi bahu"], ["wrist", "fl", 60, "fleksi pergelangan", "ekstensi pergelangan"], ["wrist", "dev", 20, "deviasi radial", "deviasi ulnar"], ["panggul", "fl", 70, "fleksi panggul", "ekstensi panggul"], ["panggul", "ab", 35, "abduksi panggul", "adduksi panggul"], ["lutut", "fl", 90, "fleksi lutut", "ekstensi lutut"], ["ankle", "df", 25, "dorsofleksi", "plantarfleksi"]];
	for (const [j, m, amp, lp, ln] of J) { const g = romGroup(j, m); if (!g) continue; if (g.ag.test(o.base)) return { joint: j, motion: m, sign: 1, amp, label: lp }; if (g.an.test(o.base)) return { joint: j, motion: m, sign: -1, amp: Math.min(amp, j === "siku" || j === "lutut" ? 25 : amp), label: ln }; }
	return null;
}
/** Mainkan satu gerak sendi yang dikerjakan otot ini; `selesai` dipanggil setelah kembali ke posisi awal. */
export function mainkanGerak(c: Ctx, o: AObj, selesai: () => void): boolean {
	const mv = findMotion(o); if (!mv) return false; const side = o.side === "l" ? "l" : "r", ang = (k: number) => { const sn = Math.sin(k * Math.PI); return mv.sign > 0 ? sn * mv.amp : mv.joint === "siku" || mv.joint === "lutut" ? 90 * (1 - sn) : -sn * mv.amp; };
	/* bobot kulit dan otot per tulang dihitung dulu supaya geraknya utuh sejak bingkai pertama */ window.setTimeout(() => { const f0 = romPose(mv.joint, mv.motion, ang(0), side); if (!f0) { selesai(); return; } c.v.setPose(f0); window.requestAnimationFrame(() => animate(3000, (k) => { const f = romPose(mv.joint, mv.motion, ang(k), side); if (f) c.v.refreshPose(f); }, () => { window.setTimeout(() => { c.v.setPose(null); selesai(); }, 500); })); }, 40); return true;
}
/** Ukuran struktur pada model ini dan ukuran normal dewasa bila ada di daftar. */
export function ukuranStruktur(o: AObj): { model: string; normal?: string; ujung: [V3, V3]; cm: number } | null { const n = NORM.find(([re]) => re.test(o.base)); if (!n && o.sys !== "8" && o.sys !== "1") return null; const e = extents(objects().filter((x) => x.base === o.base && x.side === o.side)); if (!e || (!n && e.len[0] <= .02)) return null; return { model: `${cm(e.len[0])} x ${cm(e.len[1])} x ${cm(e.len[2])} cm`, normal: n?.[1], ujung: [e.ends[0] as V3, e.ends[1] as V3], cm: vdist(e.ends[0], e.ends[1]) * 100 }; }
