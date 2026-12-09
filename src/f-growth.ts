/**
 * MedPro 1.3 — grafik pertumbuhan bergaya lembar resmi WHO & CDC.
 * Kurva dihitung langsung dari tabel LMS resmi (WHO Child Growth Standards 2006, WHO Growth Reference 2007,
 * CDC 2000) lalu digambar ulang mengikuti tata letak lembar aslinya: pita judul berwarna (biru laki-laki / merah muda
 * perempuan), garis z-score/persentil berlabel di tepi kanan, grid bulan-tahun. Satu SVG dipakai untuk layar & PDF.
 */
import { GROWTH, LMS } from "./f-ped-data";
import { esc } from "./kit";

export type GInd = "wfa" | "lhfa" | "wfh" | "bfa" | "hcfa";
export type GStd = "who" | "cdc";
export type GMode = "z" | "p";
export interface GChart { id: string; std: GStd; ind: GInd; x0: number; x1: number; cm?: boolean; keys: string[]; period: string; restricted: boolean }

const C = (id: string, std: GStd, ind: GInd, x0: number, x1: number, keys: string[], period: string, cm = false): GChart => ({ id, std, ind, x0, x1, keys, period, cm, restricted: ind !== "lhfa" && ind !== "hcfa" });
/** Katalog lembar grafik, mengikuti set lembar resmi WHO & CDC. */
export const GCHARTS: GChart[] = [
	C("w-wfa-06", "who", "wfa", 0, 6, ["wfa"], "Lahir – 6 bulan"), C("w-wfa-02", "who", "wfa", 0, 24, ["wfa"], "Lahir – 2 tahun"), C("w-wfa-25", "who", "wfa", 24, 60, ["wfa"], "2 – 5 tahun"),
	C("w-wfa-05", "who", "wfa", 0, 60, ["wfa"], "Lahir – 5 tahun"), C("w-wfa-510", "who", "wfa", 60, 120, ["wfa", "wfa7"], "5 – 10 tahun"),
	C("w-lhfa-06", "who", "lhfa", 0, 6, ["lhfa"], "Lahir – 6 bulan"), C("w-lhfa-02", "who", "lhfa", 0, 24, ["lhfa"], "Lahir – 2 tahun"), C("w-lhfa-25", "who", "lhfa", 24, 60, ["lhfa"], "2 – 5 tahun"),
	C("w-lhfa-05", "who", "lhfa", 0, 60, ["lhfa"], "Lahir – 5 tahun"), C("w-hfa-519", "who", "lhfa", 60, 228, ["lhfa", "hfa7"], "5 – 19 tahun"),
	C("w-wfl", "who", "wfh", 45, 110, ["wfl"], "Lahir – 2 tahun", true), C("w-wfh", "who", "wfh", 65, 120, ["wfh"], "2 – 5 tahun", true),
	C("w-bfa-02", "who", "bfa", 0, 24, ["bfa"], "Lahir – 2 tahun"), C("w-bfa-25", "who", "bfa", 24, 60, ["bfa"], "2 – 5 tahun"), C("w-bfa-05", "who", "bfa", 0, 60, ["bfa"], "Lahir – 5 tahun"),
	C("w-bfa-519", "who", "bfa", 60, 228, ["bfa", "bfa7"], "5 – 19 tahun"),
	C("w-hc-06", "who", "hcfa", 0, 6, ["hcfa"], "Lahir – 6 bulan"), C("w-hc-02", "who", "hcfa", 0, 24, ["hcfa"], "Lahir – 2 tahun"), C("w-hc-05", "who", "hcfa", 0, 60, ["hcfa"], "Lahir – 5 tahun"),
	C("c-wfa-036", "cdc", "wfa", 0, 36, ["cdc_iwfa"], "Lahir – 36 bulan"), C("c-lfa-036", "cdc", "lhfa", 0, 36, ["cdc_ilfa"], "Lahir – 36 bulan"), C("c-hc-036", "cdc", "hcfa", 0, 36, ["cdc_hc"], "Lahir – 36 bulan"),
	C("c-wfl", "cdc", "wfh", 45, 103.5, ["cdc_iwfl"], "Lahir – 36 bulan", true),
	C("c-wfa-220", "cdc", "wfa", 24, 240, ["cdc_wfa"], "2 – 20 tahun"), C("c-hfa-220", "cdc", "lhfa", 24, 240, ["cdc_hfa"], "2 – 20 tahun"), C("c-bfa-220", "cdc", "bfa", 24, 240, ["cdc_bfa"], "2 – 20 tahun"),
];
export const gchart = (id: string) => GCHARTS.find((c) => c.id === id);

export function gTab(ch: GChart, sex: "m" | "f"): LMS[] {
	const out = new Map<number, LMS>();
	for (const k of ch.keys) for (const r of GROWTH[k]?.[sex] ?? []) if (r[0] >= ch.x0 - 1e-6 && r[0] <= ch.x1 + 1e-6) out.set(r[0], r);
	return [...out.values()].sort((a, b) => a[0] - b[0]);
}
export function gInterp(tab: LMS[], x: number): [number, number, number] | null {
	if (!tab.length || x < tab[0][0] - 1e-9 || x > tab[tab.length - 1][0] + 1e-9) return null;
	let lo = 0, hi = tab.length - 1;
	while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m][0] <= x) lo = m; else hi = m; }
	const a = tab[lo], b = tab[hi], t = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
	return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}
export const gVal = (L: number, M: number, S: number, z: number) => (L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L));
/** Nilai pada z tertentu; untuk indikator berat (restricted) di luar ±3 SD pakai ekstrapolasi WHO. */
function valAt(lms: [number, number, number], z: number, restricted: boolean) {
	const [L, M, S] = lms;
	if (!restricted || Math.abs(z) <= 3) return gVal(L, M, S, z);
	const s3 = gVal(L, M, S, Math.sign(z) * 3), s2 = gVal(L, M, S, Math.sign(z) * 2);
	return s3 + (Math.abs(z) - 3) * Math.sign(z) * Math.abs(s3 - s2);
}
export const indName = (ch: GChart) => {
	if (ch.ind === "wfa") return "Berat badan menurut umur";
	if (ch.ind === "lhfa" && ch.std === "cdc") return ch.x1 <= 36 ? "Panjang badan menurut umur" : "Tinggi badan menurut umur";
	if (ch.ind === "lhfa") return ch.x1 <= 24 ? "Panjang badan menurut umur" : ch.x0 >= 24 ? "Tinggi badan menurut umur" : "Panjang/tinggi badan menurut umur";
	if (ch.ind === "wfh") return ch.x1 <= 110 ? "Berat badan menurut panjang badan" : "Berat badan menurut tinggi badan";
	if (ch.ind === "bfa") return "Indeks massa tubuh menurut umur";
	return "Lingkar kepala menurut umur";
};
export const indShort: Record<GInd, string> = { wfa: "BB/U", lhfa: "PB/TB/U", wfh: "BB/PB-TB", bfa: "IMT/U", hcfa: "LK/U" };
const unitOf = (ind: GInd) => (ind === "wfa" || ind === "wfh" ? "kg" : ind === "bfa" ? "kg/m²" : "cm");

/** Garis acuan: [z, label, warna, tebal, putus-putus]. */
function lines(std: GStd, mode: GMode, sexC: string, bmi = false): [number, string, string, number, boolean][] {
	if (std === "cdc") return [[-1.881, "3", sexC, 1.2, false], [-1.645, "5", sexC, 1.4, false], [-1.282, "10", sexC, 1.2, false], [-0.674, "25", sexC, 1.2, false], [0, "50", sexC, 2.6, false], [0.674, "75", sexC, 1.2, false], ...(bmi ? [[1.036, "85", "#d97706", 1.6, true] as [number, string, string, number, boolean]] : []), [1.282, "90", sexC, 1.2, false], [1.645, "95", bmi ? "#dc2626" : sexC, bmi ? 2 : 1.4, false], [1.881, "97", sexC, 1.2, false]];
	if (mode === "p") return [[-1.881, "3rd", "#d6262b", 2, false], [-1.036, "15th", "#e8902a", 2, false], [0, "50th", "#2c9a49", 2.6, false], [1.036, "85th", "#e8902a", 2, false], [1.881, "97th", "#d6262b", 2, false]];
	return [[-3, "-3", "#1f1f1f", 2, false], [-2, "-2", "#d6262b", 2.2, false], [-1, "-1", "#e8902a", 1.6, false], [0, "0", "#2c9a49", 2.6, false], [1, "1", "#e8902a", 1.6, false], [2, "2", "#d6262b", 2.2, false], [3, "3", "#1f1f1f", 2, false]];
}
const nice = (span: number, target: number) => { const raw = span / target; const p = Math.pow(10, Math.floor(Math.log10(raw))); const f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };

export interface GPoint { x: number; y: number; label?: string }
export interface GSvgOpts { ch: GChart; sex: "m" | "f"; mode: GMode; pts: GPoint[]; name?: string; info?: string; w?: number; h?: number }
export const GW = 1000, GH = 720;

/** Gambar satu lembar grafik sebagai string SVG. */
export function growthSvg(o: GSvgOpts): string {
	const { ch, sex } = o; const mode: GMode = ch.std === "cdc" ? "p" : o.mode;
	const tab = gTab(ch, sex);
	const boy = sex === "m";
	const pal = ch.std === "who"
		? { head: boy ? "#8ec5ec" : "#f5b2cd", ink: boy ? "#0b3a5e" : "#6e1136", grid: boy ? "#cfe4f4" : "#f7d4e3", gridM: boy ? "#9fc6e4" : "#eaa5c3", plot: "#ffffff", curve: "" }
		: { head: boy ? "#1f5aa6" : "#ad2f68", ink: "#ffffff", grid: boy ? "#dfe9f6" : "#f6e0ea", gridM: boy ? "#b4c9e6" : "#e6b6cb", plot: boy ? "#f6f9fd" : "#fdf6f9", curve: boy ? "#1f4f93" : "#9b2a5c" };
	const L = lines(ch.std, mode, pal.curve || "#333", ch.ind === "bfa");
	const X0 = 78, X1 = 918, Y0 = 118, Y1 = 640;
	// rentang y
	let ylo = Infinity, yhi = -Infinity;
	const zs = L.map((l) => l[0]); const zmin = Math.min(...zs), zmax = Math.max(...zs);
	for (const r of tab) { const lms: [number, number, number] = [r[1], r[2], r[3]]; ylo = Math.min(ylo, valAt(lms, zmin, ch.restricted)); yhi = Math.max(yhi, valAt(lms, zmax, ch.restricted)); }
	for (const p of o.pts) if (p.x >= ch.x0 && p.x <= ch.x1) { ylo = Math.min(ylo, p.y); yhi = Math.max(yhi, p.y); }
	if (!isFinite(ylo)) { ylo = 0; yhi = 1; }
	const step = nice(yhi - ylo, 11); const minor = step / (step % 2 === 0 || step === 1 ? 2 : step === 2.5 ? 5 : 5);
	ylo = Math.floor(ylo / step) * step; yhi = Math.ceil(yhi / step) * step;
	const sx = (x: number) => X0 + ((x - ch.x0) / (ch.x1 - ch.x0)) * (X1 - X0);
	const sy = (y: number) => Y1 - ((y - ylo) / (yhi - ylo)) * (Y1 - Y0);
	const S: string[] = [];
	S.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GW} ${GH}" width="${o.w ?? GW}" height="${o.h ?? GH}" font-family="Helvetica, Arial, sans-serif">`);
	S.push(`<rect width="${GW}" height="${GH}" fill="#ffffff"/>`);
	// pita judul
	S.push(`<rect x="0" y="0" width="${GW}" height="92" fill="${pal.head}"/>`);
	const sexTxt = boy ? "LAKI-LAKI" : "PEREMPUAN";
	S.push(`<text x="28" y="44" font-size="30" font-weight="700" fill="${pal.ink}">${esc(indName(ch))} <tspan font-weight="800">${sexTxt}</tspan></text>`);
	S.push(`<text x="28" y="76" font-size="18" fill="${pal.ink}">${esc(ch.period)} (${mode === "z" ? "z-score" : "persentil"})</text>`);
	S.push(`<text x="${GW - 28}" y="44" font-size="15" font-weight="700" text-anchor="end" fill="${pal.ink}">${ch.std === "who" ? "WHO" : "CDC"}</text>`);
	S.push(`<text x="${GW - 28}" y="66" font-size="12" text-anchor="end" fill="${pal.ink}">${ch.std === "who" ? (!ch.cm && ch.x0 >= 60 ? "Referensi Pertumbuhan WHO 2007" : "Standar Pertumbuhan Anak WHO") : "CDC Growth Charts 2000"}</text>`);
	if (o.name) S.push(`<text x="${GW - 28}" y="84" font-size="12" text-anchor="end" fill="${pal.ink}">${esc(o.name)}${o.info ? " · " + esc(o.info) : ""}</text>`);
	// area plot & grid
	S.push(`<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="${pal.plot}" stroke="${pal.gridM}" stroke-width="1.2"/>`);
	for (let v = ylo; v <= yhi + 1e-9; v += minor) { const y = sy(v); const major = Math.abs(v / step - Math.round(v / step)) < 1e-6; S.push(`<line x1="${X0}" x2="${X1}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${major ? pal.gridM : pal.grid}" stroke-width="${major ? 1 : 0.6}"/>`); if (major) { const t = +v.toFixed(2); S.push(`<text x="${X0 - 8}" y="${(y + 4).toFixed(1)}" font-size="13" text-anchor="end" fill="#334155">${String(t).replace(".", ",")}</text><text x="${X1 + 8}" y="${(y + 4).toFixed(1)}" font-size="13" fill="#334155">${String(t).replace(".", ",")}</text>`); } }
	// sumbu x
	const span = ch.x1 - ch.x0;
	if (ch.cm) {
		for (let x = Math.ceil(ch.x0); x <= ch.x1; x++) { const X = sx(x); const major = x % 5 === 0; S.push(`<line x1="${X.toFixed(1)}" x2="${X.toFixed(1)}" y1="${Y0}" y2="${Y1}" stroke="${major ? pal.gridM : pal.grid}" stroke-width="${major ? 1 : 0.5}"/>`); if (major) S.push(`<text x="${X.toFixed(1)}" y="${Y1 + 20}" font-size="13" text-anchor="middle" fill="#334155">${x}</text>`); }
		S.push(`<text x="${(X0 + X1) / 2}" y="${Y1 + 46}" font-size="15" font-weight="700" text-anchor="middle" fill="#1f2937">${ch.x1 <= 110 ? "Panjang badan (cm)" : "Tinggi badan (cm)"}</text>`);
	} else {
		const minorM = span <= 6 ? 0.25 : span <= 60 ? 1 : 3;
		const labEvery = span <= 6 ? 1 : span <= 36 ? 1 : span <= 60 ? 2 : 12;
		for (let x = ch.x0; x <= ch.x1 + 1e-9; x += minorM) {
			const X = sx(x); const isYear = Math.abs(x % 12) < 1e-6; const isMonth = Math.abs(x - Math.round(x)) < 1e-6;
			S.push(`<line x1="${X.toFixed(1)}" x2="${X.toFixed(1)}" y1="${Y0}" y2="${Y1}" stroke="${isYear ? pal.gridM : pal.grid}" stroke-width="${isYear ? 1.2 : isMonth ? 0.6 : 0.4}"/>`);
			if (span <= 60 && isMonth && Math.round(x) % labEvery === 0 && !isYear) S.push(`<text x="${X.toFixed(1)}" y="${Y1 + 18}" font-size="12" text-anchor="middle" fill="#334155">${Math.round(x) % 12}</text>`);
			if (isYear || (x === ch.x0 && x === 0)) { const y = Math.round(x / 12); S.push(`<text x="${X.toFixed(1)}" y="${Y1 + (span <= 60 ? 38 : 20)}" font-size="${span <= 60 ? 14 : 13}" font-weight="700" text-anchor="middle" fill="#1f2937">${x === 0 ? "Lahir" : span <= 60 ? `${y} tahun` : y}</text>`); }
		}
		S.push(`<text x="${(X0 + X1) / 2}" y="${Y1 + (span <= 60 ? 58 : 44)}" font-size="15" font-weight="700" text-anchor="middle" fill="#1f2937">${span <= 60 ? "Umur (bulan &amp; tahun genap)" : "Umur (tahun)"}</text>`);
	}
	S.push(`<text transform="translate(26 ${(Y0 + Y1) / 2}) rotate(-90)" font-size="15" font-weight="700" text-anchor="middle" fill="#1f2937">${ch.ind === "wfa" || ch.ind === "wfh" ? "Berat badan (kg)" : ch.ind === "bfa" ? "IMT (kg/m²)" : ch.ind === "hcfa" ? "Lingkar kepala (cm)" : ch.x1 <= 24 ? "Panjang badan (cm)" : "Tinggi badan (cm)"}</text>`);
	// kurva acuan
	const n = tab.length; const every = Math.max(1, Math.floor(n / 220));
	const lastY: number[] = [];
	for (const [z, lab, col, wd, dash] of L) {
		const pts: string[] = [];
		tab.forEach((r, i) => { if (i % every && i !== n - 1) return; const v = valAt([r[1], r[2], r[3]], z, ch.restricted); pts.push(`${sx(r[0]).toFixed(1)},${sy(v).toFixed(1)}`); });
		S.push(`<polyline points="${pts.join(" ")}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linejoin="round"${dash ? ' stroke-dasharray="6 5"' : ""}/>`);
		const r = tab[n - 1]; let ly = sy(valAt([r[1], r[2], r[3]], z, ch.restricted));
		for (const y of lastY) if (Math.abs(y - ly) < 12) ly = y - 12;
		lastY.push(ly);
		S.push(`<text x="${X1 + 38}" y="${(ly + 4).toFixed(1)}" font-size="13" font-weight="700" fill="${col}">${lab}</text>`);
	}
	// titik anak
	const P = o.pts.filter((p) => p.x >= ch.x0 - 1e-6 && p.x <= ch.x1 + 1e-6 && isFinite(p.y)).sort((a, b) => a.x - b.x);
	if (P.length > 1) S.push(`<polyline points="${P.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ")}" fill="none" stroke="#111827" stroke-width="2"/>`);
	P.forEach((p, i) => { const X = sx(p.x), Y = sy(p.y); const last = i === P.length - 1; S.push(`<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${last ? 7 : 5}" fill="${last ? "#2563eb" : "#111827"}" stroke="#fff" stroke-width="2"/>`); if (last) S.push(`<rect x="${(X + 10).toFixed(1)}" y="${(Y - 24).toFixed(1)}" width="${(String(p.label ?? "").length * 7.6 + 14).toFixed(0)}" height="22" rx="6" fill="#1e3a8a"/><text x="${(X + 17).toFixed(1)}" y="${(Y - 8).toFixed(1)}" font-size="13" font-weight="700" fill="#fff">${esc(p.label ?? "")}</text>`); });
	S.push(`<text x="${GW - 28}" y="${GH - 6}" font-size="11" text-anchor="end" fill="#64748b">${ch.std === "who" ? "Kurva dari tabel LMS resmi WHO" : "Kurva dari tabel LMS CDC 2000 (NCHS), domain publik"} · ${unitOf(ch.ind)} · dibuat dengan MedPro</text>`);
	S.push("</svg>");
	return S.join("");
}

/** Pilih lembar yang paling pas untuk umur (bulan) anak. */
export function bestChart(std: GStd, ind: GInd, ageM: number, hCm = 0): GChart | undefined {
	const list = GCHARTS.filter((c) => c.std === std && c.ind === ind);
	if (ind === "wfh") return std === "cdc" ? gchart("c-wfl") : ageM < 24 && hCm <= 110 ? gchart("w-wfl") : gchart("w-wfh");
	const fit = list.filter((c) => ageM >= c.x0 - 1e-6 && ageM <= c.x1 + 1e-6).sort((a, b) => (a.x1 - a.x0) - (b.x1 - b.x0));
	if (std === "who" && ageM < 6 && fit.length) return fit.find((c) => c.x1 === 24) ?? fit[0];
	return fit[0] ?? list[list.length - 1];
}

/** Lembar terkecil yang memuat semua titik (riwayat); bila tidak ada, lembar terbaik untuk umur terakhir. */
export function coverChart(std: GStd, ind: GInd, xs: number[], ageM: number, hCm = 0): GChart | undefined {
	if (xs.length) { const lo = Math.min(...xs), hi = Math.max(...xs); const c = GCHARTS.filter((g) => g.std === std && g.ind === ind && g.x0 <= lo + 1e-6 && g.x1 >= hi - 1e-6).sort((a, b) => (a.x1 - a.x0) - (b.x1 - b.x0))[0]; if (c) return c; }
	return bestChart(std, ind, ageM, hCm);
}
