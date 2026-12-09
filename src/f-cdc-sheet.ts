/**
 * MedPro 3.12.1 — Lembar grafik CDC 2000 bergaya lembar cetak resmi CDC (public domain, NCHS/CDC):
 *   1. Birth to 36 months — Length-for-age & Weight-for-age
 *   2. Birth to 36 months — Head circumference-for-age & Weight-for-length
 *   3. 2 to 20 years — Stature-for-age & Weight-for-age
 *   4. 2 to 20 years — Body mass index-for-age
 * Tata letak mengikuti lembar asli: judul berwarna (biru laki-laki / merah muda perempuan), kolom NAME/RECORD #,
 * kertas grid seragam, sumbu metrik + imperial di kedua sisi, kurva persentil berlabel (set 5–95 atau 3–97),
 * kotak data pengukuran yang terisi otomatis, dan catatan sumber di kaki lembar. Kurva dihitung dari tabel LMS resmi.
 */
import { GROWTH } from "./f-ped-data";
import { esc } from "./kit";

export type CdcSheet = "inf-lw" | "inf-hw" | "220-sw" | "220-bmi";
export type CdcSet = "5" | "3";
export interface CdcVisit { m: number; w: number; h: number; hc?: number; date: string }
export const CDC_SHEETS: [CdcSheet, string][] = [["inf-lw", "0–36 bulan · PB & BB/U"], ["inf-hw", "0–36 bulan · LK/U & BB/PB"], ["220-sw", "2–20 tahun · TB & BB/U"], ["220-bmi", "2–20 tahun · IMT/U"]];
export const CW = 850, CH = 1100;
const PX0 = 92, PX1 = 758, PY0 = 112, PY1 = 990;

const val = (l: [number, number, number], z: number) => (l[0] === 0 ? l[1] * Math.exp(l[2] * z) : l[1] * Math.pow(1 + l[0] * l[2] * z, 1 / l[0]));
const Z: Record<string, number> = { "3": -1.881, "5": -1.645, "10": -1.282, "25": -0.674, "50": 0, "75": 0.674, "85": 1.036, "90": 1.282, "95": 1.645, "97": 1.881 };
const pset = (set: CdcSet, bmi: boolean) => set === "5" ? ["5", "10", "25", "50", "75", ...(bmi ? ["85"] : []), "90", "95"] : ["3", "5", "10", "25", "50", "75", ...(bmi ? ["85"] : []), "90", "95", "97"];
const n1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString("id-ID");

interface Layer {
	key: string; xs: "m" | "cm"; x0: number; x1: number;
	/** nilai → piksel y */ y: (v: number) => number;
	/** rentang label sumbu (nilai) */ lab: [number, number]; step: number; minor: number;
	unit: string; imp?: { u: string; f: number; step: number }; name: string;
	/** baris grid horizontal dibatasi pada pita ini (px) */ band: [number, number];
	/** pita label sumbu kanan (bila berbeda dari kiri) */ bandR?: [number, number];
	/** sumbu x layer ini (px) */ xpx: (x: number) => number;
}
interface Def { title: (boy: boolean) => string; sub: string; layers: Layer[]; vgrid: { kind: "m" | "y" | "cm"; band: [number, number]; from: number; to: number; xpx: (x: number) => number; top?: boolean; bottom?: boolean; title: string }[]; table: [number, number, number, number]; tableCols: string[]; bmiNote?: [number, number]; strip?: [number, number] }

const xm = (a: number, b: number) => (x: number) => PX0 + ((x - a) / (b - a)) * (PX1 - PX0);
function def(sheet: CdcSheet, sex: "m" | "f"): Def {
	const boy = sex === "m";
	const sx = boy ? "Boys" : "Girls";
	if (sheet === "inf-lw") {
		const g = 11; const ax = xm(0, 36);
		return {
			title: () => `Birth to 36 months: ${sx}`, sub: "Length-for-age and Weight-for-age percentiles",
			layers: [
				{ key: "cdc_ilfa", xs: "m", x0: 0, x1: 36, y: (v) => PY0 + (105 - v) * g, lab: [45, 105], step: 5, minor: 1, unit: "cm", imp: { u: "in", f: 2.54, step: 1 }, name: "LENGTH", band: [PY0, 700], xpx: ax },
				{ key: "cdc_iwfa", xs: "m", x0: 0, x1: 36, y: (v) => PY1 - (v - 1) * 2 * g, lab: [2, 18], step: 1, minor: 0.5, unit: "kg", imp: { u: "lb", f: 0.4536, step: 2 }, name: "WEIGHT", band: [700, PY1], xpx: ax },
			],
			vgrid: [{ kind: "m", band: [PY0, PY1], from: 0, to: 36, xpx: ax, top: true, bottom: true, title: "AGE (MONTHS)" }],
			table: [440, 818, PX1 - 6, PY1 - 6], tableCols: ["Tanggal", "Umur", "BB", "PB", "LK"],
		};
	}
	if (sheet === "inf-hw") {
		const ax = xm(0, 36); const lx = xm(45, 104);
		const gh = (520 - PY0) / 24; const gw = (PY1 - 590) / 24;
		return {
			title: () => `Birth to 36 months: ${sx}`, sub: "Head circumference-for-age and Weight-for-length percentiles",
			layers: [
				{ key: "cdc_hc", xs: "m", x0: 0, x1: 36, y: (v) => PY0 + (54 - v) * gh, lab: [31, 54], step: 2, minor: 1, unit: "cm", imp: { u: "in", f: 2.54, step: 1 }, name: "HEAD CIRCUMFERENCE", band: [PY0, 520], xpx: ax },
				{ key: "cdc_iwfl", xs: "cm", x0: 45, x1: 103.5, y: (v) => PY1 - (v - 1) * gw, lab: [2, 24], step: 2, minor: 1, unit: "kg", imp: { u: "lb", f: 0.4536, step: 4 }, name: "WEIGHT", band: [590, PY1], xpx: lx },
			],
			vgrid: [{ kind: "m", band: [PY0, 520], from: 0, to: 36, xpx: ax, top: true, title: "AGE (MONTHS)" }, { kind: "cm", band: [590, PY1], from: 45, to: 104, xpx: lx, bottom: true, title: "LENGTH" }],
			table: [470, 878, PX1 - 6, PY1 - 6], tableCols: ["Tanggal", "Umur", "BB", "PB", "LK"], strip: [520, 590],
		};
	}
	if (sheet === "220-sw") {
		const g = 5; const ax = xm(2, 20);
		return {
			title: () => `2 to 20 years: ${sx}`, sub: "Stature-for-age and Weight-for-age percentiles",
			layers: [
				{ key: "cdc_hfa", xs: "m", x0: 24, x1: 240, y: (v) => PY0 + (200 - v) * g, lab: [80, 200], step: 5, minor: 1, unit: "cm", imp: { u: "in", f: 2.54, step: 2 }, name: "STATURE", band: [PY0, 745], bandR: [PY0, 395], xpx: (x) => ax(x / 12) },
				{ key: "cdc_wfa", xs: "m", x0: 24, x1: 240, y: (v) => PY1 - (v - 8) * g, lab: [10, 105], step: 5, minor: 1, unit: "kg", imp: { u: "lb", f: 0.4536, step: 10 }, name: "WEIGHT", band: [745, PY1], bandR: [395, PY1], xpx: (x) => ax(x / 12) },
			],
			vgrid: [{ kind: "y", band: [PY0, PY1], from: 2, to: 20, xpx: ax, top: true, bottom: true, title: "AGE (YEARS)" }],
			table: [PX0 + 8, PY0 + 24, 420, 340], tableCols: ["Tanggal", "Umur", "BB", "TB", "IMT"], bmiNote: [PX0 + 8, 356],
		};
	}
	const ax = xm(2, 20); const gb = (PY1 - PY0) / 24;
	return {
		title: () => `2 to 20 years: ${sx}`, sub: "Body mass index-for-age percentiles",
		layers: [{ key: "cdc_bfa", xs: "m", x0: 24, x1: 240, y: (v) => PY1 - (v - 12) * gb, lab: [12, 35], step: 1, minor: 0.5, unit: "kg/m²", name: "BMI", band: [PY0, PY1], xpx: (x) => ax(x / 12) }],
		vgrid: [{ kind: "y", band: [PY0, PY1], from: 2, to: 20, xpx: ax, bottom: true, title: "AGE (YEARS)" }],
		table: [PX0 + 8, PY0 + 8, 440, 318], tableCols: ["Tanggal", "Umur", "BB", "TB", "IMT"], bmiNote: [PX0 + 8, 334],
	};
}

/** Pilih lembar yang paling sesuai untuk usia (bulan) & cara ukur. */
export function cdcSheetFor(ageM: number, ind: "wfa" | "lhfa" | "wfh" | "bfa" | "hcfa", lying = false): CdcSheet {
	if (ind === "hcfa" || ind === "wfh") return "inf-hw";
	if (ind === "bfa") return "220-bmi";
	return ageM < 24 || (ageM <= 36 && lying) ? "inf-lw" : "220-sw";
}

export function cdcSheetSvg(o: { sheet: CdcSheet; sex: "m" | "f"; set: CdcSet; vs: CdcVisit[]; name?: string; record?: string }): string {
	const boy = o.sex === "m"; const D = def(o.sheet, o.sex);
	const C = boy ? { ink: "#1f4e96", curve: "#1f4e96", minor: "#d3e1f3", major: "#8fb0dc", head: "#1f4e96", paper: "#ffffff" } : { ink: "#c2185b", curve: "#c2185b", minor: "#f6d3e0", major: "#e695b6", head: "#c2185b", paper: "#ffffff" };
	const S: string[] = [];
	S.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CW} ${CH}" font-family="Helvetica, Arial, sans-serif">`);
	S.push(`<rect width="${CW}" height="${CH}" fill="#fff"/>`);
	// ---- kepala lembar
	S.push(`<text x="32" y="40" font-size="21" font-weight="700" fill="${C.head}">${esc(D.title(boy))}</text>`);
	S.push(`<text x="32" y="64" font-size="${D.sub.length > 48 ? 14.5 : 16.5}" font-weight="700" fill="${C.head}">${esc(D.sub)}</text>`);
	S.push(`<text x="560" y="36" font-size="12" fill="${C.head}">NAME</text><line x1="600" y1="38" x2="818" y2="38" stroke="${C.head}"/>`);
	if (o.name) S.push(`<text x="606" y="33" font-size="14" font-weight="700" fill="#0f172a">${esc(o.name)}</text>`);
	S.push(`<text x="560" y="62" font-size="12" fill="${C.head}">RECORD #</text><line x1="626" y1="64" x2="818" y2="64" stroke="${C.head}"/>`);
	if (o.record) S.push(`<text x="632" y="59" font-size="13" fill="#0f172a">${esc(o.record)}</text>`);
	// ---- bingkai luar & kolom sumbu
	S.push(`<rect x="6" y="${PY0 - 26}" width="${CW - 12}" height="${PY1 - PY0 + 52}" fill="none" stroke="${C.ink}" stroke-width="1.4"/>`);
	S.push(`<line x1="${PX0 - 34}" y1="${PY0 - 26}" x2="${PX0 - 34}" y2="${PY1 + 26}" stroke="${C.ink}" stroke-width=".8"/><line x1="${PX1 + 34}" y1="${PY0 - 26}" x2="${PX1 + 34}" y2="${PY1 + 26}" stroke="${C.ink}" stroke-width=".8"/>`);
	// ---- grid vertikal
	for (const vg of D.vgrid) {
		const [b0, b1] = vg.band;
		const steps: [number, boolean, string][] = [];
		if (vg.kind === "m") for (let x = vg.from; x <= vg.to + 1e-9; x += 1) steps.push([x, x % 3 === 0, x === 0 ? "Birth" : x % 3 === 0 ? String(x) : ""]);
		else if (vg.kind === "y") for (let x = vg.from; x <= vg.to + 1e-9; x += 0.25) steps.push([x, Math.abs(x - Math.round(x)) < 1e-6, Math.abs(x - Math.round(x)) < 1e-6 ? String(Math.round(x)) : ""]);
		else for (let x = vg.from; x <= vg.to + 1e-9; x += 1) steps.push([x, x % 2 === 0, x % 2 === 0 ? String(x) : ""]);
		for (const [x, maj, l] of steps) {
			const X = vg.xpx(x);
			S.push(`<line x1="${X.toFixed(1)}" y1="${b0}" x2="${X.toFixed(1)}" y2="${b1}" stroke="${maj ? C.major : C.minor}" stroke-width="${maj ? 0.9 : 0.5}"/>`);
			if (l && vg.top) S.push(`<text x="${X.toFixed(1)}" y="${b0 - 8}" font-size="11.5" font-weight="700" text-anchor="middle" fill="${C.ink}">${l}</text>`);
			if (l && vg.bottom) S.push(`<text x="${X.toFixed(1)}" y="${b1 + 17}" font-size="11.5" font-weight="700" text-anchor="middle" fill="${C.ink}">${l}</text>`);
		}
		if (vg.top) S.push(`<rect x="${PX0 + (PX1 - PX0) * 0.62 - 60}" y="${b0 + 2}" width="120" height="15" fill="#fff"/><text x="${PX0 + (PX1 - PX0) * 0.62}" y="${b0 + 13}" font-size="11" font-weight="800" text-anchor="middle" fill="${C.ink}">${vg.title}</text>`);
		if (vg.bottom) S.push(`<rect x="${PX0 + (PX1 - PX0) * 0.3 - 60}" y="${b1 - 17}" width="120" height="15" fill="#fff"/><text x="${PX0 + (PX1 - PX0) * 0.3}" y="${b1 - 6}" font-size="11" font-weight="800" text-anchor="middle" fill="${C.ink}">${vg.title}${vg.kind === "cm" ? " (cm)" : ""}</text>`);
	}
	// ---- grid horizontal + sumbu (kiri & kanan dapat memakai pita berbeda)
	for (const L of D.layers) {
		const [b0, b1] = L.band; const [r0, r1] = L.bandR ?? L.band;
		const g0 = Math.min(b0, r0), g1 = Math.max(b1, r1);
		for (let v = Math.floor(L.lab[0] - L.step * 4); v <= L.lab[1] + L.step * 4 + 1e-9; v += L.minor) {
			const Y = L.y(v); if (Y < g0 - 0.1 || Y > g1 + 0.1) continue;
			const maj = Math.abs(v / L.step - Math.round(v / L.step)) < 1e-6;
			const inL = Y >= b0 - 0.1 && Y <= b1 + 0.1, inR = Y >= r0 - 0.1 && Y <= r1 + 0.1;
			// garis grid hanya di pita kiri (pita utama) agar kertas tetap seragam
			if (inL) S.push(`<line x1="${PX0}" y1="${Y.toFixed(1)}" x2="${PX1}" y2="${Y.toFixed(1)}" stroke="${maj ? C.major : C.minor}" stroke-width="${maj ? 0.9 : 0.5}"/>`);
			if (maj && v >= L.lab[0] - 1e-9 && v <= L.lab[1] + 1e-9) {
				const t = String(v).replace(".", ",");
				if (inL) S.push(`<text x="${PX0 - 6}" y="${(Y + 4).toFixed(1)}" font-size="11" font-weight="700" text-anchor="end" fill="${C.ink}">${t}</text>`);
				if (inR) S.push(`<rect x="${PX1 + 2}" y="${(Y - 6).toFixed(1)}" width="26" height="12" fill="#fff"/><text x="${PX1 + 6}" y="${(Y + 4).toFixed(1)}" font-size="11" font-weight="700" fill="${C.ink}">${t}</text>`);
			}
		}
		const unitY = (p1: number) => { let low = L.lab[0]; while (L.y(low) > p1 + 0.1 && low < L.lab[1]) low += L.step; low = Math.ceil(low / L.step) * L.step; return Math.min(p1, L.y(low)) + 15; };
		const uL = unitY(b1), uR = unitY(r1);
		if (L.imp) {
			const lo = Math.ceil(L.lab[0] / L.imp.f), hi = Math.floor(L.lab[1] / L.imp.f);
			for (let u = lo; u <= hi; u++) {
				if (u % L.imp.step) continue; const Y = L.y(u * L.imp.f);
				if (Y >= b0 && Y <= b1 && Math.abs(Y + 4 - uL) > 11) S.push(`<text x="${PX0 - 44}" y="${(Y + 4).toFixed(1)}" font-size="10" text-anchor="end" fill="${C.ink}">${u}</text>`);
				if (Y >= r0 && Y <= r1 && Math.abs(Y + 4 - uR) > 11) S.push(`<text x="${PX1 + 44}" y="${(Y + 4).toFixed(1)}" font-size="10" fill="${C.ink}">${u}</text>`);
			}
		}
		// judul sumbu vertikal (huruf tersusun) di margin terluar + satuan di bawah label terendah
		const side = (x: number, p0: number, p1: number, unitX: number, impX: number, anchor: string) => {
			const top = Math.max(p0, L.y(L.lab[1])), bot = Math.min(p1, L.y(L.lab[0]));
			const letters = L.name.replace(/ /g, "").split(""); const lh = letters.length > 10 ? 11 : 13;
			const y0 = (top + bot) / 2 - (letters.length * lh) / 2 + 4;
			letters.forEach((ch, i) => S.push(`<text x="${x}" y="${(y0 + i * lh).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="${C.ink}">${ch}</text>`));
			const uy = unitY(p1);
			S.push(`<text x="${unitX}" y="${uy.toFixed(1)}" font-size="9.5" font-weight="800" text-anchor="${anchor}" fill="${C.ink}" font-style="italic">${L.unit}</text>`);
			if (L.imp) S.push(`<text x="${impX}" y="${uy.toFixed(1)}" font-size="9.5" font-weight="800" text-anchor="${anchor}" fill="${C.ink}" font-style="italic">${L.imp.u}</text>`);
		};
		side(16, b0, b1, PX0 - 6, PX0 - 44, "end");
		side(CW - 16, r0, r1, PX1 + 6, PX1 + 44, "start");
	}
	if (D.strip) S.push(`<polygon points="${PX0},${D.strip[1] - 6} ${PX1},${D.strip[0] + 6} ${PX1},${D.strip[0] + 24} ${PX0},${D.strip[1] + 12}" fill="#fff"/><line x1="${PX0}" y1="${D.strip[1] - 6}" x2="${PX1}" y2="${D.strip[0] + 6}" stroke="${C.ink}" stroke-width="1.2"/><line x1="${PX0}" y1="${D.strip[1] + 12}" x2="${PX1}" y2="${D.strip[0] + 24}" stroke="${C.ink}" stroke-width="1.2"/>`);
	// ---- kurva persentil
	const bmiSheet = o.sheet === "220-bmi";
	for (const L of D.layers) {
		const tab = (GROWTH[L.key]?.[o.sex] ?? []).filter((r) => r[0] >= L.x0 - 1e-6 && r[0] <= L.x1 + 1e-6);
		if (!tab.length) continue;
		const ps = pset(o.set, bmiSheet);
		const ends: { p: string; y: number }[] = [];
		for (const p of ps) {
			const z = Z[p]; const pts: string[] = [];
			for (const r of tab) { const v = val([r[1], r[2], r[3]], z); pts.push(`${L.xpx(r[0]).toFixed(1)},${L.y(v).toFixed(1)}`); }
			const main = p === "50"; const accent = p === "5" || p === "95" || p === "3" || p === "97";
			const col = bmiSheet && p === "95" ? "#dc2626" : bmiSheet && p === "85" ? "#d97706" : C.curve;
			S.push(`<polyline points="${pts.join(" ")}" fill="none" stroke="${col}" stroke-width="${main ? 2.4 : accent ? 1.8 : 1.3}" stroke-linejoin="round"${bmiSheet && p === "85" ? ' stroke-dasharray="6 4"' : ""}/>`);
			const last = tab[tab.length - 1]; ends.push({ p, y: L.y(val([last[1], last[2], last[3]], z)) });
		}
		// label persentil di ujung kurva (tidak saling tumpuk)
		ends.sort((a, b) => b.y - a.y);
		let prev = Infinity;
		const lastX = L.xpx(tab[tab.length - 1][0]);
		for (const e of ends) { let y = e.y; if (prev - y < 10) y = prev - 10; prev = y; S.push(`<rect x="${(lastX - 15).toFixed(1)}" y="${(y - 6).toFixed(1)}" width="14" height="11" fill="#fff" opacity=".9"/><text x="${(lastX - 8).toFixed(1)}" y="${(y + 3.5).toFixed(1)}" font-size="9" font-style="italic" font-weight="700" text-anchor="middle" fill="${C.curve}">${e.p}</text>`); }
	}
	// ---- kotak data
	const [tx0, ty0, tx1, ty1] = D.table;
	S.push(`<rect x="${tx0}" y="${ty0}" width="${tx1 - tx0}" height="${ty1 - ty0}" fill="#fff" stroke="${C.ink}" stroke-width="1"/>`);
	const cols = D.tableCols; const cw = (tx1 - tx0) / cols.length; const rh = 19;
	cols.forEach((c, i) => { S.push(`<text x="${(tx0 + cw * i + cw / 2).toFixed(1)}" y="${ty0 + 14}" font-size="10.5" font-weight="800" text-anchor="middle" fill="${C.ink}">${c}</text>`); if (i) S.push(`<line x1="${(tx0 + cw * i).toFixed(1)}" y1="${ty0}" x2="${(tx0 + cw * i).toFixed(1)}" y2="${ty1}" stroke="${C.major}"/>`); });
	const rows = Math.floor((ty1 - ty0 - 20) / rh);
	for (let i = 0; i <= rows; i++) S.push(`<line x1="${tx0}" y1="${ty0 + 20 + i * rh}" x2="${tx1}" y2="${ty0 + 20 + i * rh}" stroke="${C.major}" stroke-width="${i ? 0.5 : 1}"/>`);
	const infant = o.sheet.startsWith("inf");
	const vis = o.vs.filter((v) => (infant ? v.m <= 36.5 : v.m >= 23.5)).slice(-rows);
	vis.forEach((v, i) => {
		const ageT = v.m < 24 ? `${n1(v.m)} bl` : `${Math.floor(v.m / 12)} th ${Math.floor(v.m % 12)} bl`;
		const last = infant ? (v.hc ? n1(v.hc) : "–") : v.h > 0 ? n1(v.w / Math.pow(v.h / 100, 2)) : "–";
		const d = new Date(v.date); const dt = isNaN(d.getTime()) ? v.date : `${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`;
		[dt, ageT, n1(v.w), v.h > 0 ? n1(v.h) : "–", last].forEach((t, j) => S.push(`<text x="${(tx0 + cw * j + cw / 2).toFixed(1)}" y="${ty0 + 20 + i * rh + 14}" font-size="10.5" text-anchor="middle" fill="#0f172a">${esc(t)}</text>`));
	});
	if (D.bmiNote) S.push(`<text x="${D.bmiNote[0]}" y="${D.bmiNote[1]}" font-size="10.5" font-weight="700" fill="${C.ink}">*IMT = BB (kg) ÷ TB (cm) ÷ TB (cm) × 10.000</text>`);
	// ---- titik anak
	const plot = (L: Layer, xs: number[], ys: number[]) => {
		const P = xs.map((x, i) => [x, ys[i]] as [number, number]).filter(([x, y]) => isFinite(x) && isFinite(y) && y > 0 && x >= L.x0 - 0.5 && x <= L.x1 + 0.5).sort((a, b) => a[0] - b[0]);
		if (P.length > 1) S.push(`<polyline points="${P.map(([x, y]) => `${L.xpx(x).toFixed(1)},${L.y(y).toFixed(1)}`).join(" ")}" fill="none" stroke="#111827" stroke-width="1.6"/>`);
		P.forEach(([x, y], i) => { const last = i === P.length - 1; S.push(`<circle cx="${L.xpx(x).toFixed(1)}" cy="${L.y(y).toFixed(1)}" r="${last ? 5.5 : 4}" fill="${last ? "#111827" : "#fff"}" stroke="#111827" stroke-width="1.8"/>`); });
	};
	for (const L of D.layers) {
		const V = o.vs;
		if (L.key === "cdc_ilfa" || L.key === "cdc_hfa") plot(L, V.map((v) => v.m), V.map((v) => v.h));
		else if (L.key === "cdc_iwfa" || L.key === "cdc_wfa") plot(L, V.map((v) => v.m), V.map((v) => v.w));
		else if (L.key === "cdc_hc") plot(L, V.map((v) => v.m), V.map((v) => v.hc ?? NaN));
		else if (L.key === "cdc_iwfl") plot(L, V.filter((v) => v.m <= 36.5).map((v) => v.h), V.filter((v) => v.m <= 36.5).map((v) => v.w));
		else if (L.key === "cdc_bfa") plot(L, V.map((v) => v.m), V.map((v) => (v.h > 0 ? v.w / Math.pow(v.h / 100, 2) : NaN)));
	}
	// ---- kaki lembar
	S.push(`<text x="32" y="${CH - 72}" font-size="10" fill="#334155">Published May 30, 2000 (modified ${o.sheet.startsWith("inf") ? "4/20/01" : "11/21/00"}).</text>`);
	S.push(`<text x="32" y="${CH - 58}" font-size="10" fill="#334155">SOURCE: Developed by the National Center for Health Statistics in collaboration with</text>`);
	S.push(`<text x="32" y="${CH - 44}" font-size="10" fill="#334155">the National Center for Chronic Disease Prevention and Health Promotion (2000). http://www.cdc.gov/growthcharts</text>`);
	S.push(`<text x="32" y="${CH - 24}" font-size="9" fill="#94a3b8">Digambar ulang dari tabel LMS resmi CDC 2000 (domain publik) · persentil ${o.set === "5" ? "5–95" : "3–97"} · dibuat dengan MedPro</text>`);
	S.push(`<text x="${CW - 32}" y="${CH - 70}" font-size="15" font-weight="900" text-anchor="end" fill="${C.ink}">CDC Growth Charts</text><text x="${CW - 32}" y="${CH - 54}" font-size="10" text-anchor="end" fill="${C.ink}">United States · 2000</text>`);
	S.push("</svg>");
	return S.join("");
}
