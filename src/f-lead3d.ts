/**
 * MedPro 2.2 — Mode klinis atlas 3D "Elektroda & titik prosedur": posisi elektroda EKG 12 sadapan (termasuk V3R–V4R &
 * V7–V9), monitor 3/5 sadapan, pad defibrilator (anterolateral & anteroposterior), lokasi suntikan IM, dan titik prosedur
 * darurat (dekompresi jarum, WSD segitiga aman, perikardiosentesis, krikotiroidotomi, pungsi lumbal, akses intraoseus).
 * Titik dihitung dari landmark model Z-Anatomy (kosta, sternum, klavikula, vertebra, otot) lalu diproyeksikan ke kulit.
 * Rujukan: AHA/ACCF/HRS ECG standardization (2007); IEC 60601-2-25 kode warna; ERC/AHA 2020–2021 (pad defibrilasi);
 * ATLS 10th ed. (dekompresi ICS 4–5 linea aksilaris anterior/media dewasa); BTS pleural (2023); WHO injection safety.
 */
import type { HubView } from "./hub-view";
import type { Atlas3D } from "./anat3d-viewer";
import { objects, sysGeo } from "./anat3d-store";
import { btn, note, seg, table } from "./kit";

type V3 = [number, number, number];
export type LeadView = "ekg12" | "kanan" | "posterior" | "monitor" | "defib" | "im" | "prosedur";
export const LV: { view: LeadView } = { view: "ekg12" };
const obj = (base: string, side?: "l" | "r"): V3 | undefined => objects().find((o) => o.base === base && (!side || o.side === side))?.c;
function skin(p: V3, push = 0.012): V3 {
	try {
		const g = sysGeo("9").pos; let best = 0, bd = Infinity;
		for (let i = 0; i < g.length; i += 3) { const dx = g[i] - p[0], dy = g[i + 1] - p[1], dz = g[i + 2] - p[2]; const d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = i; } }
		const v: V3 = [g[best], g[best + 1], g[best + 2]]; const cz = p[2] < -0.05 ? -0.02 : 0; const dx = v[0], dz = v[2] - cz; const L = Math.hypot(dx, dz) || 1;
		return [v[0] + (dx / L) * push, v[1], v[2] + (dz / L) * push];
	} catch { return p; }
}
function marks() {
	const st = obj("Body of sternum") ?? [0, 1.27, 0.1];
	const cc = (n: string, s: "l" | "r") => obj(`Costal cartilage of ${n} rib`, s)?.[1];
	const ics = (a: string, b: string, s: "l" | "r", fb: number) => { const y1 = cc(a, s), y2 = cc(b, s); return y1 !== undefined && y2 !== undefined ? (y1 + y2) / 2 : fb; };
	const clav = obj("Clavicle", "l") ?? [0.09, 1.42, 0.05];
	const mcl = Math.abs(clav[0]) * 0.95;
	const y4 = ics("fourth", "fifth", "l", st[1] - 0.03), y5 = ics("fifth", "sixth", "l", st[1] - 0.06);
	const y4r = ics("fourth", "fifth", "r", y4), y5r = ics("fifth", "sixth", "r", y5);
	const y2 = ics("second", "third", "l", st[1] + 0.07), y2r = ics("second", "third", "r", y2);
	return { st, mcl, y4, y5, y4r, y5r, y2, y2r, zf: st[2] + 0.04 };
}
const C = { V1: "#dc2626", V2: "#eab308", V3: "#16a34a", V4: "#92400e", V5: "#111827", V6: "#7c3aed", RA: "#dc2626", LA: "#eab308", LL: "#16a34a", RL: "#111827" };

export function leadPins(view: LeadView): Atlas3D["pins"] {
	const m = marks(); const P = (p: V3, text: string, color: string, big = true) => ({ c: skin(p), text, color, big });
	const limbs = () => { const out: Atlas3D["pins"] = []; for (const [s, sx] of [["r", -1], ["l", 1]] as ["l" | "r", number][]) { const ra = obj("Radius", s) ?? [sx * 0.28, 0.95, 0.03]; const ti = obj("Tibia", s) ?? [sx * 0.1, 0.3, 0.02]; out.push(P([ra[0], ra[1] - 0.06, ra[2]], s === "r" ? "RA" : "LA", s === "r" ? C.RA : C.LA)); out.push(P([ti[0], ti[1] + 0.12, ti[2] + 0.02], s === "r" ? "RL" : "LL", s === "r" ? C.RL : C.LL)); } return out; };
	if (view === "ekg12") return [
		P([-0.03, m.y4r, m.zf], "V1", C.V1), P([0.03, m.y4, m.zf], "V2", C.V2), P([(0.03 + m.mcl) / 2, (m.y4 + m.y5) / 2, m.zf - 0.01], "V3", C.V3),
		P([m.mcl, m.y5, m.zf - 0.02], "V4", C.V4), P([m.mcl + 0.055, m.y5, m.zf - 0.05], "V5", C.V5), P([m.mcl + 0.1, m.y5, m.zf - 0.11], "V6", C.V6), ...limbs()];
	if (view === "kanan") return [P([0.03, m.y4, m.zf], "V1", C.V1), P([-0.03, m.y4r, m.zf], "V2", C.V2), P([-(0.03 + m.mcl) / 2, (m.y4r + m.y5r) / 2, m.zf - 0.01], "V3R", "#0891b2"), P([-m.mcl, m.y5r, m.zf - 0.02], "V4R", "#0e7490"), P([-(m.mcl + 0.055), m.y5r, m.zf - 0.05], "V5R", "#155e75"), P([-(m.mcl + 0.1), m.y5r, m.zf - 0.11], "V6R", "#164e63")];
	if (view === "posterior") return [P([m.mcl + 0.1, m.y5, m.zf - 0.11], "V6", C.V6), P([m.mcl + 0.09, m.y5, -0.12], "V7", "#be123c"), P([0.08, m.y5, -0.16], "V8", "#9f1239"), P([0.035, m.y5, -0.17], "V9", "#881337")];
	if (view === "monitor") { const cl = (s: "l" | "r") => obj("Clavicle", s) ?? [s === "l" ? 0.09 : -0.09, 1.42, 0.05]; const r = cl("r"), l = cl("l"); return [P([r[0] * 1.15, r[1] - 0.03, r[2]], "RA", "#dc2626"), P([l[0] * 1.15, l[1] - 0.03, l[2]], "LA", "#eab308"), P([m.mcl + 0.03, m.st[1] - 0.2, m.zf - 0.05], "LL", "#16a34a"), P([-(m.mcl + 0.03), m.st[1] - 0.2, m.zf - 0.05], "RL", "#111827"), P([0.03, m.y4, m.zf], "V", "#92400e")]; }
	if (view === "defib") { const r = obj("Clavicle", "r") ?? [-0.09, 1.42, 0.05]; return [P([r[0] * 0.8, r[1] - 0.05, m.zf], "① Sternal", "#dc2626"), P([m.mcl + 0.09, m.y5 - 0.02, m.zf - 0.1], "② Apeks", "#dc2626"), P([0.06, m.y4 + 0.02, -0.16], "③ AP (punggung)", "#7c3aed")]; }
	if (view === "im") { const d = obj("Deltoid", "r") ?? obj("Deltoid muscle", "r") ?? [-0.2, 1.33, 0]; const vl = obj("Vastus lateralis", "r") ?? obj("Vastus lateralis muscle", "r") ?? [-0.14, 0.62, 0.02]; const gm = obj("Gluteus medius", "r") ?? obj("Gluteus medius muscle", "r") ?? [-0.13, 0.95, -0.02]; return [P([d[0] - 0.02, d[1] + 0.01, d[2]], "① Deltoid", "#2563eb"), P([vl[0] - 0.03, vl[1], vl[2] + 0.02], "② Vastus lateralis", "#16a34a"), P([gm[0] - 0.04, gm[1] - 0.02, gm[2] + 0.04], "③ Ventrogluteal", "#ea580c")]; }
	// prosedur
	const xi = obj("Xiphoid process") ?? [0, m.st[1] - 0.12, m.st[2]];
	const cric = obj("Cricothyroid ligament") ?? obj("Cricoid cartilage") ?? [0, 1.5, 0.06];
	const l4 = obj("Vertebra L4") ?? obj("Fourth lumbar vertebra") ?? [0, 1.0, -0.08];
	const tib = obj("Tibia", "r") ?? [-0.1, 0.38, 0.03];
	return [
		P([-(m.mcl + 0.07), m.y5r + 0.015, m.zf - 0.07], "① Dekompresi", "#dc2626"),
		P([-m.mcl, m.y2r, m.zf - 0.01], "② ICS 2 MCL", "#f97316"),
		P([m.mcl + 0.11, m.y5, m.zf - 0.12], "③ WSD", "#7c3aed"),
		P([-0.015, xi[1] - 0.02, xi[2] + 0.05], "④ Perikardiosentesis", "#be123c"),
		P([cric[0], cric[1], cric[2] + 0.04], "⑤ Krikotiroidotomi", "#0f766e"),
		P([0, l4[1] + 0.02, l4[2] - 0.08], "⑥ Pungsi lumbal", "#2563eb"),
		P([tib[0], tib[1] + 0.13, tib[2] + 0.04], "⑦ Intraoseus", "#ca8a04"),
	];
}

export function leadPanel(hub: HubView, el: HTMLElement, v: Atlas3D, ctx: { redraw: () => void }) {
	el.createDiv({ cls: "mp-clin-h", text: "⚡ Elektroda & titik prosedur" });
	seg(el, [["ekg12", "EKG 12 sadapan"], ["kanan", "Sisi kanan (V3R–V6R)"], ["posterior", "Posterior (V7–V9)"], ["monitor", "Monitor 5 sadapan"], ["defib", "Pad defibrilator"], ["im", "Suntikan IM"], ["prosedur", "Titik prosedur"]], LV.view, (x) => { LV.view = x; v.pins = leadPins(x); v.view(x === "posterior" ? "belakang" : x === "im" ? "kanan" : "depan"); v.requestRender(); ctx.redraw(); }, "Tampilan");
	if (LV.view === "ekg12") table(el, ["Elektroda", "Posisi", "Warna IEC"], [["V1", "ICS 4 tepi kanan sternum", "merah"], ["V2", "ICS 4 tepi kiri sternum", "kuning"], ["V3", "Di antara V2 dan V4", "hijau"], ["V4", "ICS 5 linea midklavikula kiri", "cokelat"], ["V5", "Setinggi V4, linea aksilaris anterior", "hitam"], ["V6", "Setinggi V4, linea aksilaris media", "ungu"], ["RA / LA", "Lengan kanan / kiri (pergelangan atau lengan bawah)", "merah / kuning"], ["RL / LL", "Tungkai kanan (netral) / kiri", "hitam / hijau"]]);
	if (LV.view === "kanan") note(el, "Sadapan kanan dipasang seperti cermin V3–V6 di dada kanan. Elevasi ST ≥ 1 mm di V4R = infark ventrikel kanan (RCA proksimal) — hindari nitrat, beri cairan. Rekam pada setiap STEMI inferior.", "blue");
	if (LV.view === "posterior") note(el, "V7 aksilaris posterior, V8 ujung bawah skapula (midskapula), V9 paraspinal kiri — setinggi V6. Pindahkan elektroda V4–V6 ke posisi ini. Elevasi ST ≥ 0,5 mm = STEMI posterior (depresi ST V1–V3 dengan R tinggi adalah cerminnya).", "blue");
	if (LV.view === "monitor") table(el, ["Elektroda", "Posisi", "Warna AHA / IEC"], [["RA", "Bawah klavikula kanan", "putih / merah"], ["LA", "Bawah klavikula kiri", "hitam / kuning"], ["LL", "Abdomen kiri bawah / di bawah iga kiri", "merah / hijau"], ["RL", "Abdomen kanan bawah (netral)", "hijau / hitam"], ["V", "Posisi V1 (umumnya) — deteksi aritmia & iskemia", "cokelat / putih"]]);
	if (LV.view === "defib") table(el, ["No", "Pad", "Posisi"], [["①", "Sternal", "Di bawah klavikula kanan, sebelah kanan sternum"], ["②", "Apeks", "ICS 5 linea aksilaris media kiri (setinggi V6), sumbu panjang vertikal"], ["③", "Posterior (AP)", "Punggung kiri, antara skapula & tulang belakang — pasangan pad anterior di prekordium kiri"]]);
	if (LV.view === "defib") note(el, "Anterolateral: satu pad di bawah klavikula kanan sebelah kanan sternum, satu pad di linea aksilaris media kiri setinggi V6 (sumbu panjang vertikal). Anteroposterior bila ada alat pacu/ICD atau anak kecil. Jauhkan pad ≥ 8 cm dari alat implan; keringkan dada, cukur rambut tebal; lepas plester nitrat.", "red");
	if (LV.view === "im") table(el, ["Lokasi", "Volume maks", "Catatan"], [["① Deltoid", "1 mL (dewasa)", "Vaksin; 2–3 jari di bawah akromion; hindari n. radialis (posterior)"], ["② Vastus lateralis", "0,5–1 mL bayi, 3–5 mL dewasa", "Pilihan utama bayi < 12 bulan; sepertiga tengah paha anterolateral"], ["③ Ventrogluteal", "3 mL", "Telapak tangan di trokanter mayor, telunjuk ke SIAS, jari tengah menyebar — suntik di segitiga di antaranya"], ["Dorsogluteal", "—", "Tidak dianjurkan (risiko n. iskiadikus)"]]);
	if (LV.view === "prosedur") table(el, ["No", "Prosedur", "Titik"], [["①", "Dekompresi jarum dewasa", "ICS 4–5 di depan linea aksilaris media (kateter ≥ 8 cm)"], ["②", "Dekompresi alternatif", "ICS 2 linea midklavikula (anak / dinding dada tipis)"], ["③", "WSD", "Segitiga aman ICS 4–5, antara aksilaris anterior & media"], ["④", "Perikardiosentesis", "Subxifoid, jarum 30–45° ke arah bahu kiri"], ["⑤", "Krikotiroidotomi", "Membran krikotiroid (antara tiroid & krikoid)"], ["⑥", "Pungsi lumbal", "L3–L4 atau L4–L5, setinggi garis antar krista iliaka (Tuffier)"], ["⑦", "Intraoseus", "Tibia proksimal, 1–2 cm medial-distal tuberositas tibia"]]);
	if (LV.view === "prosedur") note(el, "Titik adalah panduan anatomis untuk belajar. Dekompresi jarum dewasa ATLS 10: ICS 4–5 di depan linea aksilaris media (kateter ≥ 8 cm); anak: ICS 2 midklavikula. WSD di segitiga aman: batas otot pektoralis mayor, latissimus dorsi, dan garis setinggi puting — insisi di atas tepi atas iga bawah.", "amber");
	btn(el, "Buka EKG — anatomi & 12 sadapan", "activity", () => hub.navigate("medekg"), "soft");
}
