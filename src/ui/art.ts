/**
 * MedPro 5.2 — pustaka ilustrasi "Ceria": maskot orisinal MedPro (dokter chibi, tomat Pomodoro, otak pintar,
 * kapsul ramah), ilustrasi banner (paru, resep, rumah sakit, jantung), ikon modul gaya 3D lembut, ikon organ per sistem,
 * dan ikon bentuk sediaan obat. Semua digambar sendiri sebagai SVG (tanpa aset luar) agar tajam di layar apa pun.
 * Dipasang lewat DOMParser (bukan innerHTML); id gradien dibuat unik per salinan agar tidak bentrok.
 */

export const lg = (id: string, a: string, b: string, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
export const rg = (id: string, a: string, b: string, cx = .35, cy = .3, r = .8) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
export const sh = (cx: number, cy: number, rx: number, ry: number, o = .14) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#1e3a8a" opacity="${o}"/>`;
export const gl = (cx: number, cy: number, rx: number, ry: number, o = .55, rot = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ""}/>`;
const svg = (vb: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none">${body}</svg>`;
const spark = (x: number, y: number, s: number, c = "#fff", o = .9) => `<path class="mp-a-spark" d="M${x} ${y - s}C${x + s * .18} ${y - s * .18} ${x + s * .18} ${y - s * .18} ${x + s} ${y}C${x + s * .18} ${y + s * .18} ${x + s * .18} ${y + s * .18} ${x} ${y + s}C${x - s * .18} ${y + s * .18} ${x - s * .18} ${y + s * .18} ${x - s} ${y}C${x - s * .18} ${y - s * .18} ${x - s * .18} ${y - s * .18} ${x} ${y - s}Z" fill="${c}" opacity="${o}"/>`;
const plus = (x: number, y: number, s: number, c = "#fff", o = .5) => `<path class="mp-a-plus" d="M${x} ${y - s}v${s * 2}M${x - s} ${y}h${s * 2}" stroke="${c}" stroke-width="${s * .7}" stroke-linecap="round" opacity="${o}"/>`;

// ------------------------------------------------------------------ wajah lucu (dipakai beberapa maskot)
const face = (x: number, y: number, s = 1, o: { glasses?: boolean; blush?: boolean; open?: boolean } = {}) => {
	const ex = 13 * s, er = 5.2 * s;
	const eyes = `<ellipse cx="${x - ex}" cy="${y}" rx="${er}" ry="${er * 1.18}" fill="#2a2440"/><ellipse cx="${x + ex}" cy="${y}" rx="${er}" ry="${er * 1.18}" fill="#2a2440"/>`
		+ `<circle cx="${x - ex - er * .35}" cy="${y - er * .45}" r="${er * .42}" fill="#fff"/><circle cx="${x + ex - er * .35}" cy="${y - er * .45}" r="${er * .42}" fill="#fff"/>`
		+ `<circle cx="${x - ex + er * .4}" cy="${y + er * .45}" r="${er * .2}" fill="#fff" opacity=".8"/><circle cx="${x + ex + er * .4}" cy="${y + er * .45}" r="${er * .2}" fill="#fff" opacity=".8"/>`;
	const blush = o.blush === false ? "" : `<ellipse cx="${x - ex * 1.55}" cy="${y + 8 * s}" rx="${6 * s}" ry="${3.6 * s}" fill="#ff7a8a" opacity=".45"/><ellipse cx="${x + ex * 1.55}" cy="${y + 8 * s}" rx="${6 * s}" ry="${3.6 * s}" fill="#ff7a8a" opacity=".45"/>`;
	const mouth = o.open
		? `<path d="M${x - 6 * s} ${y + 9 * s}q${6 * s} ${9 * s} ${12 * s} 0z" fill="#8a1c2c"/><path d="M${x - 3.2 * s} ${y + 12.6 * s}q${3.2 * s} ${3 * s} ${6.4 * s} 0" fill="#ff8fa0"/>`
		: `<path d="M${x - 5.5 * s} ${y + 9 * s}q${5.5 * s} ${6 * s} ${11 * s} 0" stroke="#2a2440" stroke-width="${2.2 * s}" stroke-linecap="round"/>`;
	const gls = o.glasses ? `<circle cx="${x - ex}" cy="${y}" r="${er * 2}" stroke="#3b2f5c" stroke-width="${2.2 * s}" fill="#fff" fill-opacity=".18"/><circle cx="${x + ex}" cy="${y}" r="${er * 2}" stroke="#3b2f5c" stroke-width="${2.2 * s}" fill="#fff" fill-opacity=".18"/><path d="M${x - ex + er * 2} ${y}h${(ex - er * 2) * 2}" stroke="#3b2f5c" stroke-width="${2.2 * s}"/>` : "";
	return `<g class="mp-a-eyes">${eyes}</g>` + blush + mouth + gls;
};

// ------------------------------------------------------------------ MASKOT
const DOCTOR = svg("0 0 220 260", `<defs>${lg("dc-skin", "#ffe4cf", "#f6c39d")}${lg("dc-hair", "#3a3463", "#1c1836")}${lg("dc-coat", "#ffffff", "#dfe7f5")}${lg("dc-tube", "#3b4a6b", "#1f2a44")}${rg("dc-cp", "#f8fafc", "#94a3b8")}${lg("dc-pant", "#2b3f7a", "#1d2b57")}</defs>
	${sh(110, 250, 66, 8, .16)}
	<rect x="78" y="226" width="26" height="22" rx="8" fill="url(#dc-pant)"/><rect x="116" y="226" width="26" height="22" rx="8" fill="url(#dc-pant)"/>
	<ellipse cx="89" cy="248" rx="17" ry="7" fill="#24314f"/><ellipse cx="131" cy="248" rx="17" ry="7" fill="#24314f"/>
	<path d="M70 160c4-10 18-16 40-16s36 6 40 16l12 60c1 7-4 12-11 12H69c-7 0-12-5-11-12z" fill="url(#dc-coat)"/>
	<path d="M95 147l15 30 15-30z" fill="#93c5fd"/><path d="M106 152h8l-1 9 3 20-6 7-6-7 3-20z" fill="#2563eb"/>
	<path d="M90 146l20 48-30-30zM130 146l-20 48 30-30z" fill="#e7edf8"/>
	<path d="M90 146l20 48M130 146l-20 48" stroke="#c9d5ea" stroke-width="2"/>
	<rect x="122" y="190" width="18" height="14" rx="3" fill="#e7edf8" stroke="#c9d5ea" stroke-width="1.5"/><rect x="128" y="183" width="4" height="12" rx="2" fill="#f59e0b"/>
	<path d="M70 166c-10 10-14 30-12 48" stroke="url(#dc-coat)" stroke-width="22" stroke-linecap="round"/><circle cx="60" cy="216" r="10" fill="url(#dc-skin)"/>
	<g class="mp-a-arm"><path d="M152 166c12-6 22-18 24-30" stroke="#f1f5fb" stroke-width="22" stroke-linecap="round"/>
	<g transform="translate(176 122)"><circle r="12.5" fill="url(#dc-skin)"/><rect x="-5" y="-24" width="10" height="18" rx="5" fill="url(#dc-skin)"/><path d="M-9-2h14M-9 4h13" stroke="#e2a77f" stroke-width="1.6" stroke-linecap="round"/></g></g>
	<path d="M88 150c-6 18-4 40 12 50M132 150c6 18 4 40-12 50" stroke="url(#dc-tube)" stroke-width="5" stroke-linecap="round" fill="none"/>
	<path d="M100 200c4 8 16 8 20 0" stroke="url(#dc-tube)" stroke-width="5" stroke-linecap="round" fill="none"/>
	<circle cx="110" cy="214" r="10" fill="url(#dc-cp)" stroke="#64748b" stroke-width="2"/><circle cx="110" cy="214" r="4.5" fill="#cbd5e1"/>
	<rect x="99" y="136" width="22" height="16" rx="6" fill="url(#dc-skin)"/>
	<circle cx="47" cy="98" r="13" fill="url(#dc-skin)"/><circle cx="173" cy="98" r="13" fill="url(#dc-skin)"/>
	<circle cx="110" cy="92" r="64" fill="url(#dc-skin)"/>
	<path d="M46 98c-6-46 26-74 66-74 38 0 70 24 64 72-6-16-16-28-32-34-6 10-22 18-44 18-10 0-18-2-24-6-8 8-18 14-30 24z" fill="url(#dc-hair)"/>
	<path d="M80 40c14-8 34-10 52-4" stroke="#5b5394" stroke-width="5" stroke-linecap="round" opacity=".7"/>
	<path d="M76 88c5-5 12-6 18-3M126 85c6-3 13-2 18 3" stroke="#2a2440" stroke-width="3.2" stroke-linecap="round"/>
	${face(110, 104, 1.45, { open: true })}
	<path d="M107 112q3 2 6 0" stroke="#d99a75" stroke-width="2" stroke-linecap="round"/>`);

const TOMATO = svg("0 0 170 170", `<defs>${rg("tm-b", "#ff8f8f", "#e23b3b", .35, .3, .85)}${lg("tm-l", "#4ade80", "#16a34a")}</defs>
	${sh(85, 160, 52, 7, .16)}
	<circle cx="85" cy="94" r="62" fill="url(#tm-b)"/>
	<path d="M30 110a62 62 0 0 0 110 0" stroke="#fff" stroke-width="6" opacity=".9" stroke-linecap="round"/>
	${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => { const a = Math.PI * (0.18 + i * 0.064); const x1 = 85 - Math.cos(a) * 58, y1 = 94 + Math.sin(a) * 58 * .62 + 12, x2 = 85 - Math.cos(a) * 52, y2 = 94 + Math.sin(a) * 52 * .62 + 12; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#e23b3b" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`; }).join("")}
	${gl(58, 62, 16, 9, .55, -30)}${gl(46, 82, 5, 4, .45)}
	<g class="mp-a-leaf"><path d="M85 40c-8-12-26-14-34-6 10 2 18 6 22 12-12-2-24 4-26 14 12-6 24-6 32-2 0 10 6 16 6 16s6-6 6-16c8-4 20-4 32 2-2-10-14-16-26-14 4-6 12-10 22-12-8-8-26-6-34 6z" fill="url(#tm-l)"/>
	<path d="M85 40v-14" stroke="#15803d" stroke-width="6" stroke-linecap="round"/></g>
	${face(85, 92, 1.3, { open: true })}`);

const BRAIN = svg("0 0 200 190", `<defs>${rg("br-b", "#ffc4dd", "#f472b6", .4, .3, .85)}${lg("br-k", "#60a5fa", "#2563eb")}${lg("br-p", "#ffffff", "#e0ecff")}</defs>
	${sh(100, 180, 62, 7, .14)}
	<g>
	<circle cx="62" cy="78" r="34" fill="url(#br-b)"/><circle cx="96" cy="56" r="36" fill="url(#br-b)"/><circle cx="136" cy="70" r="34" fill="url(#br-b)"/>
	<circle cx="150" cy="104" r="28" fill="url(#br-b)"/><circle cx="52" cy="108" r="28" fill="url(#br-b)"/><ellipse cx="100" cy="104" rx="56" ry="40" fill="url(#br-b)"/>
	<path d="M100 28c-6 20 6 30 0 48s8 30 0 52" stroke="#db2777" stroke-width="3" stroke-linecap="round" opacity=".45"/>
	<path d="M58 66c10 2 14 10 12 18M140 58c-10 4-12 12-8 20M44 104c10-4 18 0 20 8M156 100c-10-2-16 4-16 12M78 40c6 6 6 14 2 20M124 42c-6 6-6 14-2 20" stroke="#db2777" stroke-width="3" stroke-linecap="round" opacity=".4"/>
	${gl(76, 50, 14, 7, .5, -25)}
	</g>
	${face(100, 96, 1.25, { glasses: true, open: true })}
	<path d="M48 142l52 10 52-10v24l-52 10-52-10z" fill="url(#br-k)"/><path d="M52 140l48 9v22l-48-9zM148 140l-48 9v22l48-9z" fill="url(#br-p)"/>
	<path d="M60 148l30 6M60 156l30 6M140 148l-30 6M140 156l-30 6" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>
	<circle cx="46" cy="146" r="9" fill="url(#br-b)"/><circle cx="154" cy="146" r="9" fill="url(#br-b)"/>
	${spark(168, 34, 9, "#facc15")}${spark(28, 40, 6, "#60a5fa")}`);

const PILL = svg("0 0 150 200", `<defs>${lg("pl-t", "#60a5fa", "#2563eb", 0, 0, 1, 0)}${lg("pl-w", "#ffffff", "#dbe4f2", 0, 0, 1, 0)}${lg("pl-s", "#ffe4cf", "#f6c39d")}</defs>
	${sh(75, 190, 40, 6, .15)}
	<path d="M40 70a35 35 0 0 1 70 0v40H40z" fill="url(#pl-t)"/>
	<path d="M40 110h70v36a35 35 0 0 1-70 0z" fill="url(#pl-w)"/>
	<path d="M40 110h70" stroke="#bcd0ee" stroke-width="2"/>
	${gl(56, 62, 7, 18, .45, 15)}
	<path d="M40 120c-14 4-22 14-24 26" stroke="url(#pl-w)" stroke-width="12" stroke-linecap="round"/><circle cx="16" cy="148" r="8" fill="url(#pl-w)" stroke="#cbd5e1" stroke-width="1.5"/>
	<g class="mp-a-arm2"><path d="M110 118c12-4 20-16 22-30" stroke="url(#pl-w)" stroke-width="12" stroke-linecap="round"/>
	<g transform="translate(133 84)"><circle r="9" fill="url(#pl-w)" stroke="#cbd5e1" stroke-width="1.5"/><rect x="-3.5" y="-17" width="7" height="12" rx="3.5" fill="url(#pl-w)" stroke="#cbd5e1" stroke-width="1.5"/></g></g>
	<rect x="52" y="168" width="12" height="18" rx="6" fill="#94a3b8"/><rect x="86" y="168" width="12" height="18" rx="6" fill="#94a3b8"/>
	${face(75, 98, 1.05, { open: true })}
	${spark(128, 40, 8, "#facc15")}`);

// ------------------------------------------------------------------ ILUSTRASI BANNER
const LUNGS = svg("0 0 280 220", `<defs>${rg("lu-glow", "#ffffff", "#ffffff00", .5, .5, .5)}${lg("lu-l", "#ffb3c1", "#e8576f", 0, 0, .3, 1)}${lg("lu-t", "#ffe4ea", "#f9b4c2")}</defs>
	<circle cx="140" cy="112" r="104" fill="url(#lu-glow)" opacity=".55"/>
	<path d="M131 18h18v52l26 22-8 10-28-24-28 24-8-10 26-22z" fill="url(#lu-t)"/>
	<path d="M134 26h12M134 36h12M134 46h12M134 56h12" stroke="#f08ca0" stroke-width="3" stroke-linecap="round"/>
	<g class="mp-a-breathe"><path d="M118 96c-6-26-30-44-54-30-30 18-40 72-30 108 6 22 30 28 52 18 22-10 34-30 36-54 1-16 0-30-4-42z" fill="url(#lu-l)"/>
	<path d="M162 96c6-26 30-44 54-30 30 18 40 72 30 108-6 22-30 28-52 18-22-10-34-30-36-54-1-16 0-30 4-42z" fill="url(#lu-l)"/>
	<path d="M112 104c-18 4-32 20-36 40M106 130c-12 6-20 18-22 32M206 102c-20 2-34 18-38 40M178 128c12 6 20 18 22 32" stroke="#ffd1da" stroke-width="4" stroke-linecap="round" opacity=".9"/>
	${gl(62, 92, 10, 20, .45, 20)}${gl(222, 92, 10, 20, .35, -20)}</g>
	${plus(36, 40, 9)}${plus(246, 52, 7)}${spark(250, 160, 8)}${spark(28, 150, 6)}`);

const RX = svg("0 0 280 220", `<defs>${lg("rx-b", "#60a5fa", "#1d4ed8")}${lg("rx-c", "#93c5fd", "#2563eb")}${lg("rx-bt", "#3b82f6", "#1e40af")}${lg("rx-bl", "#ffffff", "#e2e8f0")}</defs>
	${sh(140, 206, 96, 8, .16)}
	<rect x="70" y="26" width="124" height="166" rx="16" fill="url(#rx-b)"/>
	<rect x="82" y="40" width="100" height="140" rx="10" fill="#fff"/>
	<rect x="108" y="16" width="48" height="24" rx="9" fill="url(#rx-c)"/><circle cx="132" cy="24" r="5" fill="#dbeafe"/>
	<text x="94" y="82" font-family="MedPro Poppins, Poppins, Arial, sans-serif" font-weight="700" font-size="34" fill="#1d4ed8">Rx</text>
	<path class="mp-a-check" pathLength="100" d="M98 100l6 6 10-12M98 124l6 6 10-12M98 148l6 6 10-12" stroke="#22c55e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
	<path d="M124 102h44M124 126h44M124 150h30" stroke="#bfdbfe" stroke-width="7" stroke-linecap="round"/>
	<g transform="translate(196 104)"><rect x="0" y="22" width="56" height="70" rx="12" fill="url(#rx-bl)" stroke="#cbd5e1" stroke-width="2"/><rect x="4" y="0" width="48" height="24" rx="7" fill="url(#rx-bt)"/><rect x="8" y="40" width="40" height="28" rx="6" fill="#dbeafe"/><path d="M28 46v16M20 54h16" stroke="#2563eb" stroke-width="5" stroke-linecap="round"/>${gl(14, 50, 3, 12, .6)}</g>
	<g transform="translate(22 120) rotate(-14)"><rect width="56" height="72" rx="10" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="2"/>${[0, 1, 2].map((r) => [0, 1].map((c) => `<circle cx="${16 + c * 24}" cy="${16 + r * 20}" r="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>`).join("")).join("")}</g>
	${plus(222, 40, 10)}${spark(40, 70, 8)}${spark(250, 196, 6)}`);

const HOSPITAL = svg("0 0 260 200", `<defs>${lg("hp-w", "#ffffff", "#dde8fb")}${lg("hp-g", "#4ade80", "#16a34a")}${lg("hp-r", "#fb7185", "#e11d48")}</defs>
	<rect x="40" y="60" width="180" height="130" rx="10" fill="url(#hp-w)"/>
	<rect x="96" y="30" width="68" height="60" rx="8" fill="#fff"/>
	<g class="mp-a-cross"><rect x="116" y="40" width="28" height="28" rx="6" fill="url(#hp-r)"/><path d="M130 45v18M121 54h18" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
	${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => `<rect x="${54 + c * 32}" y="${102 + r * 26}" width="20" height="16" rx="3" fill="#93c5fd" opacity="${.65 + ((r + c) % 3) * .12}"/>`).join("")).join("")}
	<rect x="114" y="156" width="32" height="34" rx="4" fill="#60a5fa"/>
	<circle cx="26" cy="168" r="22" fill="url(#hp-g)"/><circle cx="234" cy="170" r="20" fill="url(#hp-g)"/><rect x="24" y="176" width="5" height="18" fill="#7c5a3c"/><rect x="232" y="176" width="5" height="18" fill="#7c5a3c"/>`);

const HEART = svg("0 0 240 200", `<defs>${lg("ht-r", "#ff8a8a", "#dc2626", 0, 0, .4, 1)}</defs>
	${sh(120, 190, 70, 7, .16)}
	<g class="mp-a-beat"><path d="M120 180C40 130 18 96 18 64c0-28 22-48 48-48 22 0 40 12 54 30 14-18 32-30 54-30 26 0 48 20 48 48 0 32-22 66-102 116z" fill="url(#ht-r)"/>
	${gl(64, 48, 20, 11, .5, -28)}
	<path class="mp-a-ecgline" pathLength="100" d="M30 100h46l12-26 18 52 16-40 10 14h78" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>
	${plus(214, 30, 10, "#fff", .7)}${spark(24, 26, 8)}`);

const ECG = svg("0 0 300 60", `<path class="mp-a-ecg" pathLength="100" d="M0 34h90l10-18 16 34 14-30 10 14h40c8 0 10-14 22-14s14 14 22 14h76" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`);

// ------------------------------------------------------------------ IKON MODUL (gaya 3D lembut, 64×64)
export const I = (body: string, defs = "") => svg("0 0 64 64", `<defs>${defs}</defs>${sh(32, 58, 20, 3.4)}${body}`);
const ICONS: Record<string, string> = {
	home: I(`<path d="M10 30L32 11l22 19v20a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="url(#a)"/><path d="M6 31L32 8l26 23" stroke="url(#b)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="18" rx="3" fill="#fbbf24"/>${gl(20, 30, 5, 3)}`, lg("a", "#7cb7ff", "#2f6fe4") + lg("b", "#3b82f6", "#1e40af")),
	book: I(`<path d="M5 17c9-4 18-4 27 2 9-6 18-6 27-2v34c-9-3-18-3-27 3-9-6-18-6-27-3z" fill="url(#a)"/><path d="M9 14c8-3 15-2 23 3v31c-8-5-15-6-23-3zM55 14c-8-3-15-2-23 3v31c8-5 15-6 23-3z" fill="url(#b)"/><path d="M14 23c5-1 9-.4 13 1.4M14 29c5-1 9-.4 13 1.4M14 35c5-1 9-.4 13 1.4M37 24.4c4-1.8 8-2.4 13-1.4M37 30.4c4-1.8 8-2.4 13-1.4M37 36.4c4-1.8 8-2.4 13-1.4" stroke="#93c5fd" stroke-width="2.2" stroke-linecap="round"/>${gl(18, 17, 6, 1.8)}`, lg("a", "#60a5fa", "#1d4ed8") + lg("b", "#ffffff", "#dbeafe")),
	capsule: I(`<g transform="rotate(-40 32 31)"><path d="M12 31a11 11 0 0 1 11-11h9v22h-9a11 11 0 0 1-11-11z" fill="url(#a)"/><path d="M32 20h9a11 11 0 0 1 0 22h-9z" fill="url(#b)"/><rect x="16" y="23.5" width="30" height="4.5" rx="2.2" fill="#fff" opacity=".55"/></g>`, lg("a", "#fb7185", "#dc2626") + lg("b", "#ffffff", "#d6deea")),
	clipboard: I(`<rect x="11" y="9" width="38" height="47" rx="8" fill="url(#a)"/><rect x="15.5" y="14" width="29" height="37" rx="4" fill="#fff"/><rect x="22" y="5.5" width="16" height="9" rx="3.5" fill="url(#b)"/><path d="M20.5 24h19M20.5 30h19M20.5 36h11" stroke="#93c5fd" stroke-width="2.8" stroke-linecap="round"/><circle cx="46" cy="46" r="10" fill="url(#c)"/><path d="M46 41v10M41 46h10" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>`, lg("a", "#60a5fa", "#1d4ed8") + lg("b", "#93c5fd", "#2563eb") + lg("c", "#fb7185", "#e11d48")),
	stethoscope: I(`<path d="M17 9v15a12 12 0 0 0 24 0V9" stroke="url(#a)" stroke-width="5.5" stroke-linecap="round"/><path d="M29 36v6a11 11 0 0 0 22 0v-4" stroke="url(#a)" stroke-width="5.5" stroke-linecap="round"/><circle cx="17" cy="8" r="3.6" fill="#64748b"/><circle cx="41" cy="8" r="3.6" fill="#64748b"/><circle cx="51" cy="33" r="9" fill="url(#b)"/><circle cx="51" cy="33" r="4.2" fill="#e0f2fe"/>${gl(48, 29, 2.6, 1.6, .8)}`, lg("a", "#60a5fa", "#1d4ed8") + lg("b", "#e2e8f0", "#64748b")),
	calculator: I(`<rect x="13" y="6" width="38" height="51" rx="9" fill="url(#a)"/><rect x="18" y="11" width="28" height="12" rx="3.5" fill="#e0f2fe"/><path d="M38 17h4" stroke="#2563eb" stroke-width="2.6" stroke-linecap="round"/>${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${18.5 + c * 9.5}" y="${28 + r * 8.6}" width="7.4" height="6.4" rx="2" fill="${r === 2 && c === 2 ? "#fb923c" : "#fff"}" opacity="${r === 2 && c === 2 ? 1 : .92}"/>`).join("")).join("")}${gl(20, 10, 4, 1.4, .5)}`, lg("a", "#60a5fa", "#1d4ed8")),
	chart: I(`<rect x="7" y="11" width="50" height="35" rx="8" fill="url(#a)"/><rect x="11.5" y="15.5" width="41" height="26" rx="4.5" fill="#eff6ff"/><path d="M16 35l8-8 6 5 9-11 9 7" stroke="url(#b)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="27" y="46" width="10" height="6" rx="2" fill="#1d4ed8"/><rect x="19" y="51" width="26" height="5" rx="2.5" fill="url(#a)"/>`, lg("a", "#60a5fa", "#1d4ed8") + lg("b", "#34d399", "#059669", 0, 0, 1, 0)),
	firstaid: I(`<rect x="23" y="8" width="18" height="11" rx="4" stroke="#b91c1c" stroke-width="4"/><rect x="7" y="16" width="50" height="38" rx="10" fill="url(#a)"/><path d="M32 25v20M22 35h20" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/>${gl(19, 22, 8, 2.6, .45)}`, lg("a", "#fb7185", "#dc2626")),
	interaction: I(`<path d="M15 27a18 18 0 0 1 30-11" stroke="url(#a)" stroke-width="7" stroke-linecap="round"/><path d="M48 8l2 14-14-2z" fill="#2563eb" stroke="#2563eb" stroke-width="2" stroke-linejoin="round"/><path d="M49 37a18 18 0 0 1-30 11" stroke="url(#b)" stroke-width="7" stroke-linecap="round"/><path d="M16 56l-2-14 14 2z" fill="#0d9488" stroke="#0d9488" stroke-width="2" stroke-linejoin="round"/>`, lg("a", "#60a5fa", "#2563eb", 0, 0, 1, 0) + lg("b", "#5eead4", "#0d9488", 1, 0, 0, 0)),
	flask: I(`<path d="M25 7h14v3.5h-2.5V24l12.5 20a6.5 6.5 0 0 1-5.5 10H20.5a6.5 6.5 0 0 1-5.5-10l12.5-20V10.5H25z" fill="url(#a)"/><path d="M19.5 39h25l5.2 8.4a5 5 0 0 1-4.3 7.6H18.6a5 5 0 0 1-4.3-7.6z" fill="url(#b)"/><circle cx="28" cy="46" r="2.4" fill="#fff" opacity=".75"/><circle cx="36" cy="49.5" r="1.7" fill="#fff" opacity=".75"/><circle cx="33" cy="34" r="2" fill="#99f6e4"/><circle cx="29" cy="28" r="1.4" fill="#99f6e4"/>${gl(26, 22, 1.6, 6, .7)}`, lg("a", "#f0f9ff", "#cfe3f7") + lg("b", "#5eead4", "#0f766e")),
	checklist: I(`<rect x="11" y="9" width="38" height="47" rx="8" fill="url(#a)"/><rect x="15.5" y="14" width="29" height="37" rx="4" fill="#fff"/><rect x="22" y="5.5" width="16" height="9" rx="3.5" fill="url(#b)"/><path d="M19.5 25l3 3 5-6M19.5 36l3 3 5-6" stroke="#22c55e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 26h9M31 37h9" stroke="#93c5fd" stroke-width="2.8" stroke-linecap="round"/>`, lg("a", "#818cf8", "#4f46e5") + lg("b", "#a5b4fc", "#6366f1")),
	notebook: I(`<rect x="13" y="7" width="36" height="49" rx="7" fill="url(#a)"/><rect x="19" y="7" width="30" height="49" rx="6" fill="url(#b)"/><path d="M13 15h6M13 25h6M13 35h6M13 45h6" stroke="#312e81" stroke-width="3" stroke-linecap="round"/><rect x="25" y="15" width="18" height="8" rx="2.5" fill="#fff" opacity=".9"/><g transform="rotate(35 48 38)"><rect x="44.5" y="22" width="7" height="28" rx="3" fill="url(#c)"/><path d="M44.5 50l3.5 7 3.5-7z" fill="#fde68a"/></g>`, lg("a", "#6366f1", "#3730a3") + lg("b", "#818cf8", "#4f46e5") + lg("c", "#fbbf24", "#d97706")),
	heart: I(`<path d="M32 54C13 42 7 32 7 23c0-8 6.5-14 14-14 5 0 9 2.5 11 6.5C34 11.5 38 9 43 9c7.5 0 14 6 14 14 0 9-6 19-25 31z" fill="url(#a)"/>${gl(19, 18, 6, 3.5, .55, -30)}`, lg("a", "#fb7185", "#e11d48")),
	star: I(`<path d="M32 7l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 45.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="url(#a)" stroke="url(#a)" stroke-width="3" stroke-linejoin="round"/>${gl(26, 22, 4, 2.4, .6, -20)}`, lg("a", "#fde047", "#f59e0b")),
	calendar: I(`<rect x="8" y="11" width="48" height="44" rx="9" fill="url(#a)"/><path d="M8 20a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9v6H8z" fill="url(#b)"/><rect x="18" y="6" width="5" height="11" rx="2.5" fill="#475569"/><rect x="41" y="6" width="5" height="11" rx="2.5" fill="#475569"/>${[0, 1].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${15 + c * 9.2}" y="${32 + r * 9}" width="6" height="5.5" rx="1.6" fill="${r === 1 && c === 2 ? "#2563eb" : "#bfdbfe"}"/>`).join("")).join("")}`, lg("a", "#ffffff", "#dbe6f7") + lg("b", "#fb7185", "#e11d48")),
	tomato: I(`<circle cx="32" cy="36" r="21" fill="url(#a)"/><path d="M32 17c-3-5-9-6-12-3 3 1 6 2 8 4-4 0-8 2-9 5 4-2 8-2 11-1 0 3 2 5 2 5s2-2 2-5c3-1 7-1 11 1-1-3-5-5-9-5 2-2 5-3 8-4-3-3-9-2-12 3z" fill="url(#b)"/>${gl(23, 28, 5, 3, .6, -30)}<path d="M32 36v-8M32 36l6 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, rg("a", "#ff8f8f", "#e23b3b") + lg("b", "#4ade80", "#16a34a")),
	user: I(`<circle cx="32" cy="23" r="12" fill="url(#a)"/><path d="M11 54c0-12 9.5-20 21-20s21 8 21 20z" fill="url(#b)"/>${gl(27, 18, 4, 2.4, .6, -25)}`, lg("a", "#ffd9bd", "#f0b58e") + lg("b", "#60a5fa", "#1d4ed8")),
	grid: I(`<rect x="9" y="9" width="20" height="20" rx="6" fill="url(#a)"/><rect x="35" y="9" width="20" height="20" rx="6" fill="url(#b)"/><rect x="9" y="35" width="20" height="20" rx="6" fill="url(#c)"/><rect x="35" y="35" width="20" height="20" rx="6" fill="url(#d)"/>`, lg("a", "#60a5fa", "#2563eb") + lg("b", "#fb7185", "#e11d48") + lg("c", "#34d399", "#059669") + lg("d", "#fbbf24", "#d97706")),
	syringe: I(`<g transform="rotate(-45 32 32)"><rect x="20" y="22" width="30" height="16" rx="4" fill="url(#a)"/><rect x="22" y="26" width="18" height="8" rx="2" fill="url(#b)"/><rect x="50" y="27" width="8" height="6" rx="2" fill="#94a3b8"/><path d="M58 30h6" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/><rect x="8" y="27" width="12" height="6" rx="2" fill="#64748b"/><rect x="4" y="22" width="6" height="16" rx="2.4" fill="#475569"/></g>`, lg("a", "#f8fafc", "#cbd5e1") + lg("b", "#60a5fa", "#2563eb")),
	shield: I(`<path d="M32 6l20 7v15c0 13-8.5 23-20 29-11.5-6-20-16-20-29V13z" fill="url(#a)"/><path d="M24 31l6 6 11-12" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${gl(24, 17, 5, 2.5, .5, -20)}`, lg("a", "#34d399", "#047857")),
	brain: I(`<g transform="translate(5 6) scale(.27)">${BRAIN.replace(/^<svg[^>]*>|<\/svg>$/g, "").replace(/id="br-/g, 'id="bri-').replace(/url\(#br-/g, "url(#bri-")}</g>`),
};

// ------------------------------------------------------------------ IKON ORGAN per sistem SKDI (48×48)
const O = (body: string, defs = "") => svg("0 0 48 48", `<defs>${defs}</defs>${body}`);
const ORGANS: Record<string, string> = {
	saraf: O(`<path d="M24 9c-4-4-12-3-14 3-5 1-7 7-4 11-3 4-1 10 4 11 1 5 7 7 11 4 2 1 2 1 3 1V9z" fill="url(#a)"/><path d="M24 9c4-4 12-3 14 3 5 1 7 7 4 11 3 4 1 10-4 11-1 5-7 7-11 4-2 1-2 1-3 1V9z" fill="url(#a)"/><path d="M24 9v30M14 16c3 1 4 4 3 7M34 16c-3 1-4 4-3 7M12 27c3-1 6 0 7 3M36 27c-3-1-6 0-7 3" stroke="#be185d" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>${gl(15, 13, 4, 2, .55, -25)}`, rg("a", "#fbcfe8", "#ec4899")),
	psikiatri: O(`<path d="M10 20a14 14 0 0 1 27-5c3 1 4 4 3 6l-2 2 2 3c1 1 0 3-2 3h-2v5c0 2-2 3-4 3h-4v4H14v-7c-3-3-4-7-4-14z" fill="url(#a)"/><path d="M19 15a3 3 0 0 1 6 0h3v4a3 3 0 0 1 0 6v4h-4a3 3 0 0 0-6 0h-3v-4a3 3 0 0 0 0-6v-4z" fill="#fff" opacity=".85"/>`, lg("a", "#c4b5fd", "#7c3aed")),
	indra: O(`<path d="M4 24C9 15 16 11 24 11s15 4 20 13c-5 9-12 13-20 13S9 33 4 24z" fill="#fff" stroke="#93c5fd" stroke-width="2"/><circle cx="24" cy="24" r="9" fill="url(#a)"/><circle cx="24" cy="24" r="4.2" fill="#1e293b"/><circle cx="21" cy="21" r="2.2" fill="#fff"/>`, rg("a", "#7dd3fc", "#0369a1")),
	respirasi: O(`<path d="M22 6h4v13l6 5-2 2-6-5-6 5-2-2 6-5z" fill="#f9a8b8"/><path d="M20 19c-2-6-8-9-12-5-6 6-7 18-4 24 2 4 8 4 11 1 4-4 6-10 5-20z" fill="url(#a)"/><path d="M28 19c2-6 8-9 12-5 6 6 7 18 4 24-2 4-8 4-11 1-4-4-6-10-5-20z" fill="url(#a)"/>${gl(9, 22, 2, 5, .5, 15)}`, lg("a", "#fda4af", "#e11d48")),
	kardio: O(`<path d="M18 10c0-3 3-4 5-2v6M28 6v8M33 9v6" stroke="url(#b)" stroke-width="4" stroke-linecap="round"/><path d="M24 43C11 35 7 27 7 21c0-6 4.5-10 10-10 3.5 0 6 2 7 4 1-2 3.5-4 7-4 5.5 0 10 4 10 10 0 6-4 14-17 22z" fill="url(#a)"/>${gl(15, 18, 4, 2.4, .55, -30)}`, lg("a", "#f87171", "#b91c1c") + lg("b", "#93c5fd", "#2563eb")),
	gi: O(`<path d="M18 6v10c0 4-6 6-8 12-3 9 3 16 12 16 8 0 12-6 18-4 3 1 4-3 1-5-5-3-8-2-11-6-3-5 2-9 0-15-1-3-3-5-6-6V6z" fill="url(#a)"/>${gl(15, 26, 3, 6, .45, 20)}`, lg("a", "#fdba74", "#ea580c")),
	ginjal: O(`<path d="M15 9c-6 0-10 6-10 14s4 14 10 14c4 0 6-3 5-6-1-2-3-3-3-5s2-3 3-5c1-3 0-12-5-12zM33 9c6 0 10 6 10 14s-4 14-10 14c-4 0-6-3-5-6 1-2 3-3 3-5s-2-3-3-5c-1-3 0-12 5-12z" fill="url(#a)"/><path d="M19 24c2 4 3 10 4 16M29 24c-2 4-3 10-4 16" stroke="#fcd34d" stroke-width="2.2" stroke-linecap="round"/>${gl(11, 17, 2, 4, .5)}`, lg("a", "#f87171", "#991b1b")),
	reproduksi: O(`<path d="M17 14c0-3 3-5 7-5s7 2 7 5c0 6-3 9-4 14v8h-6v-8c-1-5-4-8-4-14z" fill="url(#a)"/><path d="M17 15c-3-1-6 0-8 2M31 15c3-1 6 0 8 2" stroke="url(#a)" stroke-width="3" stroke-linecap="round"/><circle cx="7" cy="19" r="3.4" fill="url(#a)"/><circle cx="41" cy="19" r="3.4" fill="url(#a)"/>${gl(21, 14, 2, 3, .5)}`, lg("a", "#f9a8d4", "#db2777")),
	endokrin: O(`<path d="M24 20c-3-8-14-12-17-6-3 7 3 18 12 18 3 0 4-2 5-4 1 2 2 4 5 4 9 0 15-11 12-18-3-6-14-2-17 6z" fill="url(#a)"/><path d="M22 14h4v10h-4z" fill="#fbbf24"/>${gl(12, 17, 3, 2, .55, -20)}`, lg("a", "#fcd34d", "#d97706")),
	hemato: O(`<path d="M24 5c7 10 14 17 14 25a14 14 0 0 1-28 0c0-8 7-15 14-25z" fill="url(#a)"/>${gl(18, 26, 3, 6, .5, 20)}<circle cx="29" cy="33" r="3" fill="#fff" opacity=".35"/>`, lg("a", "#f87171", "#b91c1c")),
	muskulo: O(`<g transform="rotate(-45 24 24)"><rect x="14" y="20" width="20" height="8" rx="3" fill="url(#a)"/><circle cx="11" cy="19" r="5.5" fill="url(#a)"/><circle cx="11" cy="29" r="5.5" fill="url(#a)"/><circle cx="37" cy="19" r="5.5" fill="url(#a)"/><circle cx="37" cy="29" r="5.5" fill="url(#a)"/></g>`, lg("a", "#fefce8", "#d6c49a")),
	kulit: O(`<g transform="rotate(-35 24 24)"><rect x="4" y="16" width="40" height="16" rx="8" fill="url(#a)"/><rect x="17" y="16" width="14" height="16" fill="#fde7d6"/><circle cx="21" cy="21" r="1.2" fill="#d8a47f"/><circle cx="27" cy="21" r="1.2" fill="#d8a47f"/><circle cx="21" cy="27" r="1.2" fill="#d8a47f"/><circle cx="27" cy="27" r="1.2" fill="#d8a47f"/></g>`, lg("a", "#f5c9a4", "#d99a6c")),
	forensik: O(`<circle cx="20" cy="20" r="12" fill="url(#a)" stroke="#475569" stroke-width="4"/><path d="M29 29l11 11" stroke="#475569" stroke-width="6" stroke-linecap="round"/>${gl(16, 15, 4, 2.4, .7, -30)}`, rg("a", "#e0f2fe", "#7dd3fc")),
};

// ------------------------------------------------------------------ IKON SEDIAAN OBAT (48×48)
const D = (body: string, defs = "") => svg("0 0 48 48", `<defs>${defs}</defs>${sh(24, 44, 15, 2.6, .12)}${body}`);
const FORMS: Record<string, string> = {
	tablet: D(`<ellipse cx="18" cy="26" rx="12" ry="9" fill="url(#a)"/><path d="M8 26h20" stroke="#cbd5e1" stroke-width="1.6"/><ellipse cx="31" cy="20" rx="12" ry="9" fill="url(#a)"/><path d="M21 20h20" stroke="#cbd5e1" stroke-width="1.6"/>${gl(27, 15, 4, 1.6, .9)}`, lg("a", "#ffffff", "#d7dfeb")),
	kapsul: D(`<g transform="rotate(-35 24 24)"><path d="M8 24a8 8 0 0 1 8-8h8v16h-8a8 8 0 0 1-8-8z" fill="url(#a)"/><path d="M24 16h8a8 8 0 0 1 0 16h-8z" fill="url(#b)"/><rect x="11" y="18.5" width="22" height="3" rx="1.5" fill="#fff" opacity=".55"/></g>`, lg("a", "#fbbf24", "#d97706") + lg("b", "#fff7ed", "#fde7c7")),
	sirup: D(`<rect x="15" y="5" width="18" height="7" rx="2.5" fill="url(#c)"/><path d="M17 12h14v4l5 5v19a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V21l5-5z" fill="url(#a)"/><rect x="15" y="25" width="18" height="12" rx="2" fill="url(#b)"/>${gl(17, 22, 1.6, 4, .55)}`, lg("a", "#d97706", "#92400e") + lg("b", "#ffffff", "#e5e7eb") + lg("c", "#60a5fa", "#1d4ed8")),
	injeksi: D(`<g transform="rotate(-45 24 24)"><rect x="12" y="19" width="22" height="10" rx="3" fill="url(#a)"/><rect x="14" y="21.5" width="13" height="5" rx="1.5" fill="#60a5fa"/><rect x="34" y="22" width="6" height="4" rx="1.5" fill="#94a3b8"/><path d="M40 24h6" stroke="#64748b" stroke-width="1.8" stroke-linecap="round"/><rect x="6" y="21" width="6" height="6" rx="1.5" fill="#64748b"/><rect x="3" y="18" width="4" height="12" rx="1.6" fill="#475569"/></g>`, lg("a", "#f8fafc", "#cbd5e1")),
	salep: D(`<g transform="rotate(-30 24 24)"><path d="M10 18h22l6 4v4l-6 4H10a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" fill="url(#a)"/><rect x="38" y="21" width="6" height="6" rx="1.6" fill="#2563eb"/><rect x="13" y="20.5" width="12" height="7" rx="1.6" fill="#dbeafe"/></g>`, lg("a", "#ffffff", "#cbd5e1")),
	tetes: D(`<path d="M24 4l4 8h-8z" fill="#2563eb"/><rect x="19" y="11" width="10" height="6" rx="2" fill="url(#b)"/><path d="M17 17h14v21a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="url(#a)"/>${gl(20, 26, 1.4, 5, .6)}`, lg("a", "#e0f2fe", "#7dd3fc") + lg("b", "#60a5fa", "#1d4ed8")),
	inhaler: D(`<path d="M18 6h12a3 3 0 0 1 3 3v20H15V9a3 3 0 0 1 3-3z" fill="url(#b)"/><path d="M13 27h22a4 4 0 0 1 4 4v8a3 3 0 0 1-3 3H25v-6H13a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z" fill="url(#a)"/>`, lg("a", "#60a5fa", "#1d4ed8") + lg("b", "#e2e8f0", "#94a3b8")),
};

const ALL: Record<string, string> = { doctor: DOCTOR, tomato: TOMATO, brain: BRAIN, pill: PILL, lungs: LUNGS, rx: RX, hospital: HOSPITAL, heart: HEART, ecg: ECG };

let SEQ = 0;
const TPL = new Map<string, Element | null>();
/** Pasang SVG sebagai elemen. Markup diurai sekali lalu disalin; id gradien dibuat unik per salinan agar tidak bentrok. */
export function mount(markup: string, cls: string, label = ""): HTMLElement {
	let t = TPL.get(markup); if (t === undefined) { const e = new DOMParser().parseFromString(markup, "image/svg+xml").documentElement; t = e && e.nodeName.toLowerCase() === "svg" ? e : null; TPL.set(markup, t); }
	const n = ++SEQ, wrap = document.createElement("span");
	wrap.className = cls;
	if (label) { wrap.setAttribute("role", "img"); wrap.setAttribute("aria-label", label); } else wrap.setAttribute("aria-hidden", "true");
	if (t) {
		const el = document.importNode(t, true); wrap.appendChild(el);
		if (markup.includes("url(#")) for (const x of Array.from(el.querySelectorAll("*"))) { if (x.id) x.id += `-m${n}`; for (const k of ["fill", "stroke", "filter", "clip-path", "mask"]) { const v = x.getAttribute(k); if (v && v.startsWith("url(#")) x.setAttribute(k, v.replace(")", `-m${n})`)); } }
	}
	return wrap;
}
export type ArtName = "doctor" | "tomato" | "brain" | "pill" | "lungs" | "rx" | "hospital" | "heart" | "ecg";
/** Maskot/ilustrasi besar. */
export function art(name: ArtName, cls = "", label = ""): HTMLElement { return mount(ALL[name] ?? "", `mp-art mp-art-${name} ${cls}`.trim(), label); }
/** Ikon modul gaya 3D lembut. Mengembalikan null bila nama tidak dikenal. */
export function chubby(name: string, cls = ""): HTMLElement | null { const m = ICONS[name]; return m ? mount(m, `mp-cb ${cls}`.trim()) : null; }
/** Ikon organ untuk sistem SKDI (saraf, respirasi, kardio, …). */
export function organ(sys: string, cls = ""): HTMLElement | null { const m = ORGANS[sys]; return m ? mount(m, `mp-organ ${cls}`.trim()) : null; }
/** Ikon bentuk sediaan obat dari teks sediaan/nama. */
export function drugForm(text: string, cls = ""): HTMLElement {
	const t = text.toLowerCase();
	const k = /sirup|syr|suspensi|drop(?!s? mata)|eliksir/.test(t) ? "sirup" : /inj|amp|vial|iv\b|im\b/.test(t) ? "injeksi" : /salep|krim|gel|oint|cream/.test(t) ? "salep" : /tetes|drops?/.test(t) ? "tetes" : /inhal|mdi|nebul|puff/.test(t) ? "inhaler" : /kaps|caps/.test(t) ? "kapsul" : "tablet";
	return mount(FORMS[k], `mp-dform ${cls}`.trim());
}
/** Peta halaman → ikon modul & ilustrasi banner. */
export const PAGE_ART: Record<string, { icon: string; art?: ArtName; tone: string }> = {
	med: { icon: "home", art: "doctor", tone: "blue" },
	medpenyakit: { icon: "book", art: "lungs", tone: "blue" },
	medobat: { icon: "capsule", art: "pill", tone: "blue" },
	medresep: { icon: "clipboard", art: "rx", tone: "blue" },
	medpf: { icon: "stethoscope", art: "doctor", tone: "indigo" },
	mdosis: { icon: "calculator", art: "pill", tone: "teal" },
	medtools: { icon: "chart", art: "brain", tone: "indigo" },
	medinter: { icon: "interaction", art: "pill", tone: "teal" },
	mgadar: { icon: "firstaid", art: "heart", tone: "red" },
	medtox: { icon: "flask", art: "pill", tone: "teal" },
	mlatihan: { icon: "checklist", art: "brain", tone: "violet" },
	mrak: { icon: "notebook", art: "brain", tone: "indigo" },
	mfavorit: { icon: "heart", art: "doctor", tone: "pink" },
	magenda: { icon: "calendar", tone: "blue" },
	mpomodoro: { icon: "tomato", art: "tomato", tone: "violet" },
	medcppt: { icon: "clipboard", tone: "blue" },
	mpasien: { icon: "user", tone: "blue" },
	mpusat: { icon: "grid", tone: "blue" },
	mresus: { icon: "heart", art: "heart", tone: "red" },
	mdarurat: { icon: "heart", art: "heart", tone: "red" },
};
