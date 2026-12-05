/**
 * MedPro 3.4 — Ilustrasi klinis skematis buatan MedPro (SVG, offline, bebas hak cipta pihak lain).
 * Bukan foto pasien; untuk mengenali pola temuan. Foto asli dapat ditambahkan pengguna lewat Galeri foto.
 */
const SK = { epi: "#f3c9a5", epiL: "#e7b48b", der: "#f8ddd0", sub: "#fbeee6", line: "#9a6a50", red: "#dc4a3d", pus: "#f2d36b", fluid: "#cfe8ff" };
const W = (inner: string, w: number, h: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="system-ui,sans-serif">${inner}</svg>`;
const lbl = (x: number, y: number, t: string, s = 12, c = "#334155", a = "middle", wgt = 600) => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${a}" font-weight="${wgt}">${t}</text>`;

/** Satu panel potongan kulit: lapisan + lesi. */
function skin(x: number, y: number, name: string, lesion: (X: number, T: number) => string, note: string): string {
	const w = 150, top = y + 34;
	return `<g>
	<rect x="${x}" y="${y}" width="${w}" height="150" rx="12" fill="#fff" stroke="#e2e8f0"/>
	${lbl(x + w / 2, y + 20, name, 13, "#0f172a", "middle", 700)}
	<rect x="${x + 10}" y="${top + 30}" width="${w - 20}" height="16" fill="${SK.epi}" stroke="${SK.epiL}"/>
	<rect x="${x + 10}" y="${top + 46}" width="${w - 20}" height="34" fill="${SK.der}"/>
	<rect x="${x + 10}" y="${top + 80}" width="${w - 20}" height="12" fill="${SK.sub}"/>
	${lesion(x + w / 2, top + 30)}
	${lbl(x + w / 2, y + 142, note, 10.5, "#64748b", "middle", 500)}
	</g>`;
}
function efloresensi(): string {
	const P: [string, (X: number, T: number) => string, string][] = [
		["Makula", (X: number, T: number) => `<rect x="${X-28}" y="${T}" width="56" height="6" fill="#b45309" opacity=".55"/>`, "datar, beda warna, < 1 cm"],
		["Papul", (X: number, T: number) => `<path d="M ${X-22} ${T} Q ${X} ${T-22} ${X+22} ${T} Z" fill="#e8a07c" stroke="${SK.line}"/>`, "menonjol padat, < 1 cm"],
		["Plak", (X: number, T: number) => `<path d="M ${X-50} ${T} L ${X-44} ${T-10} L ${X+44} ${T-10} L ${X+50} ${T} Z" fill="#e8a07c" stroke="${SK.line}"/>`, "meninggi datar, > 1 cm"],
		["Nodul", (X: number, T: number) => `<ellipse cx="${X}" cy="${T+30}" rx="24" ry="20" fill="#d98a6a" stroke="${SK.line}"/><path d="M ${X-26} ${T} Q ${X} ${T-14} ${X+26} ${T}" fill="${SK.epi}" stroke="${SK.epiL}"/>`, "padat, dalam (dermis)"],
		["Vesikel", (X: number, T: number) => `<path d="M ${X-18} ${T} Q ${X} ${T-22} ${X+18} ${T} Z" fill="${SK.fluid}" stroke="#60a5fa"/>`, "berisi cairan jernih, < 1 cm"],
		["Bula", (X: number, T: number) => `<path d="M ${X-42} ${T} Q ${X} ${T-36} ${X+42} ${T} Z" fill="${SK.fluid}" stroke="#60a5fa"/>`, "berisi cairan, > 1 cm"],
		["Pustul", (X: number, T: number) => `<path d="M ${X-18} ${T} Q ${X} ${T-22} ${X+18} ${T} Z" fill="${SK.pus}" stroke="#ca8a04"/>`, "berisi nanah"],
		["Urtika", (X: number, T: number) => `<path d="M ${X-46} ${T} Q ${X-30} ${T-14} ${X} ${T-12} Q ${X+30} ${T-14} ${X+46} ${T} Z" fill="#f6b8a8" stroke="${SK.red}" stroke-dasharray="3 2"/>`, "edema dermal, hilang < 24 jam"],
		["Skuama", (X: number, T: number) => `<path d="M ${X-40} ${T} L ${X-30} ${T-6} L ${X-18} ${T-2} L ${X-8} ${T-8} L ${X+4} ${T-2} L ${X+16} ${T-7} L ${X+28} ${T-2} L ${X+40} ${T-6} L ${X+44} ${T} Z" fill="#f8fafc" stroke="#94a3b8"/>`, "lapisan tanduk terlepas"],
		["Krusta", (X: number, T: number) => `<path d="M ${X-30} ${T} L ${X-24} ${T-10} L ${X+26} ${T-12} L ${X+32} ${T} Z" fill="#c2892f" stroke="#92400e"/>`, "cairan/nanah mengering"],
		["Erosi", (X: number, T: number) => `<rect x="${X-26}" y="${T}" width="52" height="9" fill="#f87171" opacity=".7"/>`, "hilang sebagian epidermis"],
		["Ulkus", (X: number, T: number) => `<path d="M ${X-28} ${T} L ${X-20} ${T+34} L ${X+20} ${T+34} L ${X+28} ${T} Z" fill="#ef4444" opacity=".75"/>`, "hilang sampai dermis/lebih"],
	];
	let s = lbl(480, 24, "Efloresensi (lesi kulit) — potongan melintang", 16, "#0f172a", "middle", 800);
	P.forEach(([n, l, t], i) => { s += skin(10 + (i % 6) * 158, 40 + Math.floor(i / 6) * 162, n, l, t); });
	s += lbl(480, 378, "Lapisan: epidermis (cokelat muda) · dermis (merah muda) · subkutis", 11, "#64748b", "middle", 500);
	return W(s, 960, 390);
}
function drum(cx: number, cy: number, kind: string): string {
	const base = kind === "normal" ? "#cbd5e1" : kind === "hiper" ? "#f87171" : kind === "bulging" ? "#ef4444" : kind === "ome" ? "#fcd34d" : "#e2e8f0";
	let s = `<circle cx="${cx}" cy="${cy}" r="62" fill="#7c2d12" opacity=".25"/><circle cx="${cx}" cy="${cy}" r="56" fill="${base}" stroke="#64748b" stroke-width="2"/>`;
	if (kind !== "bulging") s += `<path d="M ${cx - 4} ${cy - 44} L ${cx + 8} ${cy + 4}" stroke="#f8fafc" stroke-width="5" stroke-linecap="round"/><circle cx="${cx + 8}" cy="${cy + 4}" r="4" fill="#f8fafc"/>`;
	if (kind === "normal") s += `<path d="M ${cx + 10} ${cy + 10} L ${cx + 40} ${cy + 40} L ${cx + 24} ${cy + 46} Z" fill="#fff" opacity=".95"/>`;
	if (kind === "hiper") s += `<path d="M ${cx - 40} ${cy - 20} q 10 -6 20 0 M ${cx + 20} ${cy - 34} q 10 6 18 -2 M ${cx - 30} ${cy + 30} q 12 6 22 -2" stroke="#991b1b" stroke-width="2" fill="none"/>`;
	if (kind === "bulging") s += `<circle cx="${cx}" cy="${cy}" r="42" fill="#fde68a" opacity=".55"/><ellipse cx="${cx - 12}" cy="${cy - 14}" rx="18" ry="10" fill="#fff" opacity=".5"/>`;
	if (kind === "perf") s += `<ellipse cx="${cx - 18}" cy="${cy + 14}" rx="20" ry="16" fill="#1f2937"/><path d="M ${cx - 18} ${cy + 30} q -6 20 4 34" stroke="${SK.pus}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
	if (kind === "ome") s += `<path d="M ${cx - 54} ${cy + 6} L ${cx + 54} ${cy + 6}" stroke="#92400e" stroke-width="2.5"/><circle cx="${cx - 20}" cy="${cy + 24}" r="6" fill="none" stroke="#92400e"/><circle cx="${cx + 14}" cy="${cy + 30}" r="4" fill="none" stroke="#92400e"/><circle cx="${cx + 28}" cy="${cy + 18}" r="5" fill="none" stroke="#92400e"/>`;
	return s;
}
function timpani(): string {
	const K: [string, string, string][] = [["normal", "Normal", "abu-abu mutiara, refleks cahaya"], ["hiper", "OMA hiperemis", "merah, pembuluh melebar"], ["bulging", "OMA supurasi", "menonjol (bulging), kuning"], ["perf", "Perforasi / OMSK", "lubang + sekret mukopurulen"], ["ome", "OME", "kuning, air-fluid level, gelembung"]];
	let s = lbl(470, 24, "Membran timpani (otoskopi, telinga kanan)", 16, "#0f172a", "middle", 800);
	K.forEach(([k, n, t], i) => { const cx = 94 + i * 188; s += drum(cx, 118, k) + lbl(cx, 206, n, 13, "#0f172a", "middle", 700) + lbl(cx, 224, t, 10.5, "#64748b", "middle", 500); });
	return W(s, 940, 240);
}
function eye(cx: number, cy: number, kind: string): string {
	let s = `<path d="M ${cx - 74} ${cy} Q ${cx} ${cy - 54} ${cx + 74} ${cy} Q ${cx} ${cy + 54} ${cx - 74} ${cy} Z" fill="#fff" stroke="#94a3b8" stroke-width="2"/>`;
	if (kind === "konj") for (const [a, b, c] of [[-60, -6, -36], [-58, 8, -34], [60, -4, 38], [58, 10, 36], [-50, -18, -40], [52, -16, 40]] as const) s += `<path d="M ${cx + a} ${cy + b} q ${(c - a) / 2} -6 ${c - a} 0" stroke="${SK.red}" stroke-width="1.6" fill="none"/>`;
	if (kind === "siliar") s += `<circle cx="${cx}" cy="${cy}" r="33" fill="none" stroke="#b91c1c" stroke-width="8" opacity=".55"/>`;
	if (kind === "subkonj") s += `<path d="M ${cx + 26} ${cy - 22} Q ${cx + 64} ${cy - 14} ${cx + 66} ${cy + 4} Q ${cx + 52} ${cy + 26} ${cx + 30} ${cy + 22} Z" fill="#dc2626"/>`;
	s += `<circle cx="${cx}" cy="${cy}" r="26" fill="${kind === "glaukoma" ? "#94a3b8" : "#7c5c3b"}"/><circle cx="${cx}" cy="${cy}" r="${kind === "glaukoma" ? 15 : kind === "uveitis" ? 6 : 10}" fill="#111827"/>`;
	if (kind === "glaukoma") s += `<circle cx="${cx}" cy="${cy}" r="26" fill="#e2e8f0" opacity=".45"/>`;
	if (kind === "hipopion") s += `<path d="M ${cx - 24} ${cy + 12} L ${cx + 24} ${cy + 12} A 26 26 0 0 1 ${cx - 24} ${cy + 12} Z" fill="#fef3c7" stroke="#ca8a04"/>`;
	if (kind === "uveitis" || kind === "glaukoma" || kind === "hipopion") s += `<circle cx="${cx}" cy="${cy}" r="33" fill="none" stroke="#b91c1c" stroke-width="6" opacity=".45"/>`;
	if (kind === "hordeolum") s += `<ellipse cx="${cx + 18}" cy="${cy - 30}" rx="16" ry="10" fill="#f87171" stroke="#b91c1c"/><circle cx="${cx + 18}" cy="${cy - 32}" r="4" fill="${SK.pus}"/>`;
	s += `<circle cx="${cx - 8}" cy="${cy - 8}" r="4" fill="#fff" opacity=".9"/>`;
	return s;
}
function mataMerah(): string {
	const K: [string, string, string][] = [["konj", "Injeksi konjungtiva", "konjungtivitis — merah di tepi"], ["siliar", "Injeksi siliar", "keratitis/uveitis — merah di sekitar kornea"], ["glaukoma", "Glaukoma akut", "kornea keruh, pupil lebar tidak reaktif"], ["hipopion", "Hipopion", "nanah di bilik mata depan"], ["subkonj", "Perdarahan subkonjungtiva", "merah terang berbatas tegas"], ["hordeolum", "Hordeolum", "benjolan nyeri di tepi kelopak"]];
	let s = lbl(480, 24, "Mata merah — pola temuan", 16, "#0f172a", "middle", 800);
	const wrapT = (t: string) => { const w = t.split(" "); const a: string[] = []; let cur = ""; for (const x of w) { if ((cur + " " + x).trim().length > 34) { a.push(cur.trim()); cur = x; } else cur += " " + x; } if (cur.trim()) a.push(cur.trim()); return a; };
	K.forEach(([k, n, t], i) => { const cx = 100 + (i % 2) * 480, cy = 110 + Math.floor(i / 2) * 150; s += eye(cx, cy, k) + lbl(cx + 96, cy - 10, n, 15, "#0f172a", "start", 700) + wrapT(t).map((ln, j) => lbl(cx + 96, cy + 12 + j * 17, ln, 12, "#64748b", "start", 500)).join(""); });
	return W(s, 960, 520);
}
function tonsil(): string {
	const G: [string, number, string][] = [["T0", 0, "pascatonsilektomi"], ["T1", 0.15, "di dalam fossa"], ["T2", 0.3, "melewati pilar, < ½ jarak ke uvula"], ["T3", 0.45, "> ½ jarak ke uvula"], ["T4", 0.58, "saling menempel (kissing)"]];
	let s = lbl(470, 24, "Ukuran tonsil (T0–T4)", 16, "#0f172a", "middle", 800);
	G.forEach(([n, f, t], i) => {
		const cx = 94 + i * 188, cy = 112;
		s += `<path d="M ${cx - 70} ${cy - 60} Q ${cx} ${cy - 84} ${cx + 70} ${cy - 60} L ${cx + 70} ${cy + 64} L ${cx - 70} ${cy + 64} Z" fill="#7f1d1d"/><path d="M ${cx - 70} ${cy - 60} Q ${cx} ${cy - 84} ${cx + 70} ${cy - 60} Q ${cx} ${cy - 30} ${cx - 70} ${cy - 60} Z" fill="#fca5a5"/>`;
		s += `<ellipse cx="${cx}" cy="${cy - 30}" rx="9" ry="20" fill="#fca5a5"/><rect x="${cx - 70}" y="${cy + 40}" width="140" height="24" fill="#f87171"/>`;
		if (f > 0) { const r = 10 + f * 70; s += `<ellipse cx="${cx - 66 + r * 0.6}" cy="${cy + 8}" rx="${r * 0.62}" ry="${28 + f * 22}" fill="#f472b6" stroke="#9d174d"/><ellipse cx="${cx + 66 - r * 0.6}" cy="${cy + 8}" rx="${r * 0.62}" ry="${28 + f * 22}" fill="#f472b6" stroke="#9d174d"/>`; }
		s += lbl(cx, 204, n, 14, "#0f172a", "middle", 800) + lbl(cx, 222, t, 10.5, "#64748b", "middle", 500);
	});
	return W(s, 940, 236);
}
function rule9(): string {
	const body = (cx: number, front: boolean) => `<g fill="#fde2cf" stroke="#c2410c" stroke-width="1.5"><circle cx="${cx}" cy="70" r="24"/><rect x="${cx - 34}" y="98" width="68" height="110" rx="14"/><rect x="${cx - 62}" y="100" width="24" height="104" rx="10"/><rect x="${cx + 38}" y="100" width="24" height="104" rx="10"/><rect x="${cx - 32}" y="210" width="28" height="130" rx="10"/><rect x="${cx + 4}" y="210" width="28" height="130" rx="10"/></g>
	${lbl(cx, 75, "9", 13, "#9a3412", "middle", 800)}${lbl(cx, 158, front ? "18" : "18", 15, "#9a3412", "middle", 800)}${lbl(cx - 50, 158, front ? "4½" : "4½", 11, "#9a3412", "middle", 700)}${lbl(cx + 50, 158, "4½", 11, "#9a3412", "middle", 700)}${lbl(cx - 18, 280, "9", 12, "#9a3412", "middle", 700)}${lbl(cx + 18, 280, "9", 12, "#9a3412", "middle", 700)}${front ? lbl(cx, 206, "genital 1", 9, "#9a3412", "middle", 700) : ""}${lbl(cx, 362, front ? "Depan" : "Belakang", 12, "#334155")}`;
	return W(lbl(240, 22, "Rule of nines (dewasa) — % luas permukaan tubuh", 15, "#0f172a", "middle", 800) + body(130, true) + body(350, false), 480, 380);
}
function ruam(): string {
	const fig = (cx: number, title: string, sub: string, extra: string) => `<g><circle cx="${cx}" cy="62" r="20" fill="#fde2cf" stroke="#94a3b8"/><rect x="${cx - 30}" y="86" width="60" height="96" rx="14" fill="#fde2cf" stroke="#94a3b8"/><rect x="${cx - 54}" y="90" width="20" height="86" rx="9" fill="#fde2cf" stroke="#94a3b8"/><rect x="${cx + 34}" y="90" width="20" height="86" rx="9" fill="#fde2cf" stroke="#94a3b8"/><rect x="${cx - 28}" y="184" width="24" height="100" rx="9" fill="#fde2cf" stroke="#94a3b8"/><rect x="${cx + 4}" y="184" width="24" height="100" rx="9" fill="#fde2cf" stroke="#94a3b8"/>${extra}${lbl(cx, 306, title, 13, "#0f172a", "middle", 700)}${lbl(cx, 322, sub, 10.5, "#64748b", "middle", 500)}</g>`;
	const dots = (pts: [number, number][], c: string, r = 3.2) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("");
	const rnd = (cx: number, x0: number, x1: number, y0: number, y1: number, n: number, seed: number) => { const o: [number, number][] = []; let s = seed; for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; const a = s / 233280; s = (s * 9301 + 49297) % 233280; const b = s / 233280; o.push([cx + x0 + a * (x1 - x0), y0 + b * (y1 - y0)]); } return o; };
	let s = lbl(470, 22, "Pola sebaran ruam", 16, "#0f172a", "middle", 800);
	s += fig(94, "Campak", "wajah → badan → tungkai", dots(rnd(94, -16, 16, 50, 76, 16, 3), "#dc2626") + dots(rnd(94, -26, 26, 92, 170, 22, 7), "#ef4444", 2.6) + `<path d="M 94 40 v 220" stroke="#dc2626" stroke-dasharray="4 4"/><path d="M 88 250 l 6 10 l 6 -10" fill="none" stroke="#dc2626"/>`);
	s += fig(282, "Varisela", "sentripetal (badan > tungkai)", dots(rnd(282, -26, 26, 92, 178, 34, 11), "#60a5fa", 3.6) + dots(rnd(282, -14, 14, 50, 74, 6, 5), "#60a5fa", 3) + dots(rnd(282, -24, 24, 190, 270, 6, 13), "#60a5fa", 3));
	s += fig(470, "HFMD", "tangan, kaki, mulut", dots([[422, 172], [418, 166], [426, 168], [518, 172], [522, 166], [514, 168], [458, 282], [462, 276], [482, 282], [478, 276]], "#a855f7", 3.4) + `<ellipse cx="470" cy="70" rx="7" ry="4" fill="#a855f7"/>`);
	s += fig(658, "Herpes zoster", "satu dermatom, unilateral", `<path d="M 628 118 Q 650 132 658 128" stroke="#f59e0b" stroke-width="14" fill="none" opacity=".45"/>` + dots(rnd(640, -10, 18, 116, 132, 12, 17), "#d97706", 3));
	s += fig(846, "Pitiriasis rosea", "pola pohon cemara di punggung", `<ellipse cx="836" cy="110" rx="9" ry="6" fill="#f472b6"/>` + [0, 1, 2, 3].map((i) => `<path d="M 846 ${124 + i * 13} l -16 -7 M 846 ${124 + i * 13} l 16 -7" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/>`).join(""));
	return W(s, 940, 336);
}

export const ILLUS: Record<string, { t: string; svg: () => string }> = {
	efloresensi: { t: "Efloresensi kulit", svg: efloresensi },
	timpani: { t: "Membran timpani", svg: timpani },
	mata: { t: "Mata merah", svg: mataMerah },
	tonsil: { t: "Ukuran tonsil", svg: tonsil },
	rule9: { t: "Rule of nines", svg: rule9 },
	ruam: { t: "Pola sebaran ruam", svg: ruam },
};
const MAP: [RegExp, string[]][] = [
	[/^(oma|ome|omsk|otitis-eksterna|serumen|benda-asing-telinga)$/, ["timpani"]],
	[/^(konjungtivitis|keratitis|uveitis-anterior|glaukoma-akut|perdarahan-subkonjungtiva|hordeolum|episkleritis|blefaritis|benda-asing-konjungtiva|benda-asing-kornea|mata-kering|trikiasis)$/, ["mata"]],
	[/^(faringitis|tonsilitis-kronik|difteri)$/, ["tonsil"]],
	[/^luka-bakar/, ["rule9"]],
	[/^(campak|rubela|varisela|hfmd|herpes-zoster|pitiriasis-rosea|skarlatina)$/, ["ruam", "efloresensi"]],
];
export function illusFor(id: string, sys: string): string[] {
	const hit = MAP.filter(([re]) => re.test(id)).flatMap(([, k]) => k);
	if (sys === "kulit" && !hit.includes("efloresensi")) hit.push("efloresensi");
	return [...new Set(hit)];
}
