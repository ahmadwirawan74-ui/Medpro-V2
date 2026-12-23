/**
 * Ilustrasi sediaan obat (SVG buatan sendiri, 48×48). Warna mengikuti `--c`; bagian yang bergerak diberi kelas g-* dan hanya
 * bergerak saat disorot atau dipilih. Gambar menunjukkan BENTUK sediaan, bukan rupa produk, jadi tidak untuk mengenali obat.
 */
import type { Prep } from "../med-data";
import { sedOf, type Sed } from "../sediaan";

const C = "var(--c)", T = "color-mix(in srgb, var(--c) 62%, #fff)", M = "color-mix(in srgb, var(--c) 30%, #fff)", G = "color-mix(in srgb, var(--c) 72%, #0b1533)", P = "#fff", K = "#cbd5e6", KG = "#94a3bd";
const r = (x: number, y: number, w: number, h: number, f: string, rx = 0, a = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${a}/>`;
const e = (x: number, y: number, a: number, b: number, f: string, x2 = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${x2}/>`;
const p = (d: string, f: string, a = "") => `<path d="${d}" fill="${f}" ${a}/>`;
const l = (d: string, s: string, w = 1.6, a = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const g = (c: string, s: string) => `<g class="${c}">${s}</g>`;
const botol = (tutup: string, isi: string, extra = "") => `${r(18, 5, 12, 6, tutup, 1.6)}${r(20, 10, 8, 4, KG)}${p("M15 18q0-4 5-5h8q5 1 5 5v22q0 3-3 3H18q-3 0-3-3z", P)}${g("g-isi", p("M15 24h18v16q0 3-3 3H18q-3 0-3-3z", isi))}${l("M15 18q0-4 5-5h8q5 1 5 5v22q0 3-3 3H18q-3 0-3-3z", K, 1.4)}${extra}`;
const tube = (cap: string, isi: string, tanda: string) => `${p("M14 8h20l-2.4 27H16.4z", isi)}${p("M14 8h7l-1 27h-3.6z", "#fff", 'opacity=".28"')}${r(13, 5.4, 22, 3.6, T, 1)}${r(18, 35, 12, 7, cap, 1.8)}${l("M21 36.5v4M24 36.5v4M27 36.5v4", "#fff", 1, 'opacity=".7"')}${tanda}`;

const S: Record<string, string> = {
	tablet: g("g-putar", e(24, 27, 15, 11, G) + e(24, 24, 15, 11, T) + e(24, 23, 13, 9.2, M) + l("M14 25.6 34 20.6", C, 1.8)),
	kunyah: g("g-putar", p("M24 9c9 0 15 5 15 12s-6 12-15 12S9 28 9 21 15 9 24 9z", G, 'transform="translate(0 3)"') + p("M24 9c9 0 15 5 15 12s-6 12-15 12S9 28 9 21 15 9 24 9z", T) + p("M33 11c-2 1-2 3 0 4-1 2 0 3 2 3 0 2 1 3 4 3-.5-5-2.5-8-6-10z", M) + e(20, 20, 1.6, 1.4, C) + e(26, 25, 1.6, 1.4, C) + e(25, 16, 1.4, 1.2, C)),
	effervescent: `${p("M12 12h24l-3 30H15z", "#eef5ff")}${g("g-isi", p("M13.2 22h21.6L33 42H15z", M))}${l("M12 12h24l-3 30H15z", K, 1.5)}${e(24, 36, 6, 2.6, C)}${g("g-gelembung", e(20, 30, 1.5, 1.5, P) + e(26, 27, 1.8, 1.8, P) + e(29, 32, 1.2, 1.2, P) + e(22, 24, 1.1, 1.1, P))}`,
	kapsul: g("g-putar", `<g transform="rotate(-38 24 24)">${r(7, 16, 34, 16, P, 8)}${p("M24 16h9a8 8 0 0 1 0 16h-9z", C)}${p("M15 16h18a8 8 0 0 1 7.6 5.4H7.4A8 8 0 0 1 15 16z", "#fff", 'opacity=".34"')}${l("M15 16h18a8 8 0 0 1 0 16H15a8 8 0 0 1 0-16zM24 16v16", K, 1.3)}</g>`),
	lunak: g("g-putar", `<g transform="rotate(-24 24 24)">${e(24, 24, 17, 10, G)}${e(24, 23, 17, 9.6, T)}${e(24, 24.5, 12, 6, M, 'opacity=".55"')}${e(17, 19, 5, 2, "#fff", 'opacity=".8" transform="rotate(-14 17 19)"')}</g>`),
	sirup: g("g-miring", botol(C, T, r(15, 27, 18, 9, P, 0, 'opacity=".92"') + l("M19 30h10M19 33h6", C, 1.5))) + p("M35 34q6-2 9 1-1 5-6 5-3 0-3-6z", M) + l("M35 34q6-2 9 1", C, 1.4),
	suspensi: g("g-miring", botol(G, M, e(20, 39, 1.5, 1.2, C) + e(26, 40, 1.5, 1.2, C) + e(30, 37.5, 1.3, 1.1, C) + r(15, 26, 18, 8, P, 0, 'opacity=".92"') + l("M19 30h10", C, 1.5))) + l("M39 17q4 3 3 8M9 17q-4 3-3 8", C, 1.7, 'class="g-kocok"'),
	tetes: `${p("M20 4h8v8h-8z", C)}${r(18, 11, 12, 4, G, 1.2)}${p("M16 19q0-4 5-4h6q5 0 5 4v21q0 3-3 3H19q-3 0-3-3z", P)}${g("g-isi", p("M16 27h16v13q0 3-3 3H19q-3 0-3-3z", T))}${r(22.6, 15, 2.8, 20, "#e2e8f3")}${l("M16 19q0-4 5-4h6q5 0 5 4v21q0 3-3 3H19q-3 0-3-3z", K, 1.4)}${g("g-jatuh", p("M40 26q3 4 0 6-3-2 0-6z", C))}`,
	sachet: `${p("M11 9h26v31H11z", T)}${p("M11 9h11v31H11z", "#fff", 'opacity=".22"')}${p("M11 9l2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2v3H11z", C)}${p("M11 40l2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2v-3H11z", C)}${r(15, 18, 18, 13, P, 3)}${l("M19 22.5h10M19 26.5h6", C, 1.7)}`,
	puyer: `${p("M8 14h32l-5 26H13z", P)}${p("M8 14h32L24 27z", "#eef3fb")}${l("M8 14h32l-5 26H13zM8 14l16 13 16-13", K, 1.5)}${g("g-serbuk", p("M17 35q7-6 14 0l-.6 3H17.6z", T))}${p("M8 14 24 7l16 7z", M)}`,
	ampul: `${p("M21.5 5h5l-.8 9q6 2 6 8v18q0 3-3 3h-9.4q-3 0-3-3V22q0-6 6-8z", "#eef5ff")}${g("g-isi", p("M16.3 26h15.4v14q0 3-3 3h-9.4q-3 0-3-3z", T))}${l("M21.5 5h5l-.8 9q6 2 6 8v18q0 3-3 3h-9.4q-3 0-3-3V22q0-6 6-8z", KG, 1.4)}${r(21.4, 11.6, 5.2, 1.8, C, .6)}`,
	vial: `${r(16, 5, 16, 6, C, 1.6)}${r(18, 11, 12, 4, KG)}${p("M13 20q0-5 5-5h12q5 0 5 5v20q0 3-3 3H16q-3 0-3-3z", "#eef5ff")}${g("g-isi", p("M13 29h22v11q0 3-3 3H16q-3 0-3-3z", T))}${r(13, 21, 22, 11, P, 0, 'opacity=".94"')}${l("M17 25h12M17 28.4h8", C, 1.5)}${l("M13 20q0-5 5-5h12q5 0 5 5v20q0 3-3 3H16q-3 0-3-3z", K, 1.4)}`,
	injeksi: `<g transform="rotate(-45 24 24)">${r(13, 18, 22, 12, "#eef5ff", 2)}${g("g-spuit", r(13, 18, 14, 12, T, 2))}${l("M13 18h22v12H13zM17 18v3M21 18v3M25 18v3M29 18v3", KG, 1.3)}${r(35, 16, 2.6, 16, C, 1)}${r(37, 22, 7, 4, KG)}${r(43, 17.6, 2.6, 12.8, C, 1)}${p("M13 21.6 9.6 23v2l3.4 1.4z", C)}${l("M9.6 24H1.6", KG, 1.4)}</g>`,
	infus: `${l("M24 2v4", KG, 1.8)}${p("M14 6h20q3 0 3 3v19q0 6-6 7H17q-6-1-6-7V9q0-3 3-3z", "#eef5ff")}${g("g-surut", p("M11 15h26v13q0 6-6 7H17q-6-1-6-7z", T))}${l("M14 6h20q3 0 3 3v19q0 6-6 7H17q-6-1-6-7V9q0-3 3-3z", K, 1.5)}${r(16, 18, 16, 8, P, 2, 'opacity=".9"')}${l("M19.6 22h9", C, 1.6)}${r(22, 35, 4, 6, KG)}${l("M24 41v6", C, 1.6)}`,
	pen: `<g transform="rotate(-42 24 24)">${r(4, 19, 40, 10, T, 5)}${r(4, 19, 13, 10, C, 5)}${r(24, 21.6, 12, 4.8, P, 1.4)}${l("M27 24h6", C, 1.5)}${r(43, 21, 4, 6, G, 1.4)}</g>`,
	salep: tube(G, T, r(17.4, 14, 13, 11, P, 2, 'opacity=".93"') + l("M20.6 18h7M20.6 21.4h4.6", C, 1.5)), krim: tube(C, P, p("M14 8h20l-.6 6.6H14.6z", T) + l("M14 8h20l-2.4 27H16.4z", K, 1.3) + p("M19 26q5-7 10 0-2 5-5 5t-5-5z", M) + l("M18.6 19h10.6", C, 1.7)),
	gel: tube(C, "color-mix(in srgb, var(--c) 38%, #fff)", e(20, 16, 1.7, 1.7, "#fff", 'opacity=".85"') + e(27, 21, 2.2, 2.2, "#fff", 'opacity=".7"') + e(22, 27, 1.4, 1.4, "#fff", 'opacity=".8"')),
	losio: `${p("M22 6h4v5h-4z", KG)}${p("M17 4h11q5 0 5 3h-7v2h-9z", C)}${r(19, 11, 10, 4, G, 1)}${p("M14 21q0-6 6-6h8q6 0 6 6v19q0 3-3 3H17q-3 0-3-3z", T)}${p("M14 21q0-6 6-6h2v28h-5q-3 0-3-3z", "#fff", 'opacity=".28"')}${r(18, 23, 12, 12, P, 6)}${l("M21 29q3-4 6 0-3 4-6 0z", C, 1.4)}`,
	bedak: `${p("M14 14h20v26q0 3-3 3H17q-3 0-3-3z", M)}${r(12, 8, 24, 7, C, 2.4)}${e(19, 11, 1, 1, P)}${e(24, 11, 1, 1, P)}${e(29, 11, 1, 1, P)}${r(17, 21, 14, 12, P, 3)}${l("M20.6 25h7M20.6 29h4.6", C, 1.5)}${l("M14 14h20v26q0 3-3 3H17q-3 0-3-3z", K, 1.3)}`,
	supositoria: g("g-putar", `<g transform="rotate(-30 24 24)">${p("M8 17h18q14 1 16 7-2 6-16 7H8q-2-7 0-14z", T)}${p("M8 17h18q10 1 14 4.6Q26 20 7.4 21z", "#fff", 'opacity=".5"')}${l("M8 17h18q14 1 16 7-2 6-16 7H8q-2-7 0-14z", C, 1.4)}</g>`),
	ovula: g("g-putar", `${p("M24 7c8 6 12 14 12 21a12 12 0 0 1-24 0C12 21 16 13 24 7z", T)}${p("M24 7c-3 6-6 13-5 21 .4 5 2 9 5 12a12 12 0 0 1-12-12C12 21 16 13 24 7z", "#fff", 'opacity=".34"')}${l("M24 7c8 6 12 14 12 21a12 12 0 0 1-24 0C12 21 16 13 24 7z", C, 1.4)}`),
	inhaler: `${g("g-tekan", r(19, 3, 13, 17, KG, 3) + r(21, 5, 3, 12, "#fff", 1.5, 'opacity=".5"'))}${p("M16 14h19v17H20v12H7q-2-7 0-12 3-7 9-7z", C)}${p("M16 14h5v24H7.6q-1.4-7 .6-9 3-7 7.8-7z", "#fff", 'opacity=".2"')}${r(5, 30, 4, 13, G, 1.6)}${g("g-semprot", e(3.4, 25, 1.2, 1.2, C) + e(1.8, 20, 1, 1, T))}`,
	nebulizer: `${p("M10 20q14-12 28 0 2 14-6 20-8 5-16 0-8-6-6-20z", "#eef5ff")}${p("M14 24q10-8 20 0 1 10-4 13-6 4-12 0-5-3-4-13z", M)}${l("M10 20q14-12 28 0 2 14-6 20-8 5-16 0-8-6-6-20z", C, 1.6)}${r(20, 36, 8, 8, C, 2)}${l("M3 23q4 0 7-1M45 23q-4 0-7-1", KG, 1.8)}${g("g-uap", l("M20 10q-2-3 0-6M27 10q-2-3 0-6", C, 1.7))}`,
	mata: `${p("M3 30q12-14 26-6-6 13-17 11-6-1-9-5z", P)}${e(17, 29, 5, 5, C)}${e(17, 29, 2.2, 2.2, "#0b1533")}${l("M3 30q12-14 26-6", G, 2)}${g("g-miring", `<g transform="rotate(32 36 13)">${r(31, 3, 10, 11, T, 2)}${p("M33 14h6l-1.6 6h-2.8z", C)}</g>`)}${g("g-jatuh", p("M27 20q2.6 3.4 0 5-2.6-1.6 0-5z", C))}`,
	telinga: `${p("M10 22q0-13 12-13t12 12q0 6-4 9-3 2-3 6 0 6-6 6-5 0-6-5", "#fbd9c4")}${l("M10 22q0-13 12-13t12 12q0 6-4 9-3 2-3 6 0 6-6 6-5 0-6-5", "#d99a78", 1.6)}${l("M16 22q0-7 6-7t6 6-5 6q-3 1-1 5", "#d99a78", 1.7)}${g("g-miring", r(36, 2, 8, 9, T, 2) + p("M37.6 11h4.8l-1.2 5h-2.4z", C))}${g("g-jatuh", p("M40 18q2.4 3 0 4.8-2.4-1.6 0-4.8z", C))}`,
	hidung: `${r(19, 3, 6, 9, KG, 2)}${p("M15 12h14v5H15z", C)}${p("M12 21q0-4 5-4h10q5 0 5 4v19q0 3-3 3H15q-3 0-3-3z", T)}${r(16, 24, 12, 11, P, 2)}${l("M19 28h6M19 31.4h4", C, 1.5)}${g("g-semprot", e(31, 6, 1.4, 1.4, C) + e(36, 4, 1.2, 1.2, T) + e(36, 9, 1.2, 1.2, T) + e(41, 6.4, 1, 1, M))}`,
	patch: g("g-putar", `<g transform="rotate(-32 24 24)">${r(4, 15, 40, 18, T, 9)}${r(16, 15, 16, 18, M)}${e(20, 21, 1.1, 1.1, C)}${e(24, 24, 1.1, 1.1, C)}${e(28, 21, 1.1, 1.1, C)}${e(20, 27, 1.1, 1.1, C)}${e(28, 27, 1.1, 1.1, C)}</g>`),
	kumur: `${botol(C, M, "")}${l("M20 30q4-4 8 0t0 6", C, 1.7)}${g("g-gelembung", e(38, 20, 2, 2, M) + e(41, 14, 1.4, 1.4, T) + e(37, 11, 1.2, 1.2, C))}`,
	umum: `${p("M8 16 24 9l16 7v18l-16 7-16-7z", T)}${p("M8 16l16 7v18L8 34z", M)}${p("M40 16l-16 7v18l16-7z", C)}${l("M16 12.6 32 19.6v6", P, 1.6)}`,
};
const DARI: Record<string, string> = { tab: "tablet", kap: "kapsul", syr: "sirup", susp: "suspensi", drop: "tetes", inj: "ampul", inf: "infus", neb: "nebulizer", supp: "supositoria", krim: "krim", salep: "salep", gel: "gel", losio: "losio", bedak: "bedak", sampo: "losio", pasta: "salep", larutan: "kumur", mata: "mata", salepmata: "mata", telinga: "telinga", hidung: "hidung", mdi: "inhaler", dpi: "inhaler", vagina: "ovula", sachet: "sachet", patch: "patch", kumur: "kumur", oralgel: "gel", spraysl: "hidung", pen: "pen", lain: "umum" };
/** Kunci gambar dari sediaan aktual di database (label menentukan bentuk khusus). */
export function bentukDari(pr?: Prep, nama = "", sd?: Sed): string {
	const s = sd ?? sedOf(pr, nama), L = `${pr?.label ?? ""}`.toLowerCase();
	if (s.k === "tab") return /effer|larut/.test(L) ? "effervescent" : /kunyah|chew/.test(L) ? "kunyah" : "tablet"; if (s.k === "kap") return /lunak|soft/.test(L) ? "lunak" : "kapsul"; if (s.k === "inj") return /vial/.test(L) ? "vial" : /syringe|prefilled|siap suntik/.test(L) ? "injeksi" : "ampul"; return DARI[s.k] ?? "umum";
}
export const WARNA: Record<string, string> = { tablet: "#2f6bff", kunyah: "#e2574c", effervescent: "#0ea5b7", kapsul: "#f0702b", lunak: "#d99a11", sirup: "#c2410c", suspensi: "#db5a8c", tetes: "#0891b2", sachet: "#0f9488", puyer: "#6d5ae6", ampul: "#d9425b", vial: "#b83280", injeksi: "#d9425b", infus: "#2563eb", pen: "#4f46e5", salep: "#3f7d3a", krim: "#c0608f", gel: "#1597a5", losio: "#c98a1b", bedak: "#8b6cc9", supositoria: "#b7791f", ovula: "#c0508a", inhaler: "#3278d6", nebulizer: "#2b8a9c", mata: "#2a7bd0", telinga: "#d0713f", hidung: "#3b8fb5", patch: "#c4774a", kumur: "#1f9d8a", umum: "#64748b" };
export const BENTUK = Object.keys(S);
/** Pasang gambar sediaan. `hias` dianggap dekorasi untuk pembaca layar. */
/** SVG yang sudah diurai, sekali per bentuk; daftar obat memakai ulang salinannya. */
const JADI = new Map<string, Element>();
export function gambarBentuk(h: HTMLElement, k: string, sz = 40, label = ""): HTMLElement {
	const b = S[k] ? k : "umum", s = h.createSpan({ cls: "mp-bt", attr: label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" } }); s.dataset.b = b; s.style.setProperty("--c", WARNA[b]); s.style.setProperty("--sz", `${sz}px`);
	let d = JADI.get(b); if (!d) JADI.set(b, d = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${S[b]}</svg>`, "image/svg+xml").documentElement); s.appendChild(document.importNode(d, true)); return s;
}
