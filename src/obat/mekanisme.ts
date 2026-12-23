/**
 * 7.5 · Penjelajah mekanisme kerja — diagram langkah demi langkah per golongan obat.
 * Setiap golongan punya gambar sendiri (bukan satu animasi generik). Isi langkah mengikuti teks mekanisme
 * di basis data golongan MedPro (med-ref.ts) dan merupakan penyederhanaan konseptual, bukan skala anatomis.
 * Rujukan umum: Katzung BG, Vanderah TW. Basic & Clinical Pharmacology (McGraw-Hill).
 */
import type { DrugClass } from "../med-ref";

interface Step { t: string; k: string[]; drug: boolean }
interface Scene { svg: string; steps: Step[] }
const T = (x: number, y: number, s: string, a = "") => `<text x="${x}" y="${y}" ${a}>${s}</text>`;
const ion = (cx: number, cy: number, c: string, l: string, k: string) => `<g data-k="${k}" class="mo-ion"><circle cx="${cx}" cy="${cy}" r="9" fill="${c}"/>${T(cx, cy + 3.5, l, 'text-anchor="middle" font-size="8.5" fill="#fff" font-weight="700"')}</g>`;
const arrow = (d: string, k: string, c = "#64748b", cls = "") => `<path data-k="${k}" class="mo-ar ${cls}" d="${d}" stroke="${c}" stroke-width="3" fill="none" marker-end="url(#moa)"/>`;
const box = (x: number, y: number, w: number, h: number, c: string, l: string, k: string, sub = "") => `<g data-k="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}" opacity=".95"/>${T(x + w / 2, y + (sub ? h / 2 - 2 : h / 2 + 4), l, 'text-anchor="middle" font-size="12" font-weight="700" fill="#fff"')}${sub ? T(x + w / 2, y + h / 2 + 12, sub, 'text-anchor="middle" font-size="9.5" fill="#fff" opacity=".9"') : ""}</g>`;
const drug = (x: number, y: number, l: string) => `<g class="mo-drug"><rect x="${x - 34}" y="${y - 13}" width="68" height="26" rx="13" fill="#7c3aed"/>${T(x, y + 4, l, 'text-anchor="middle" font-size="11" font-weight="800" fill="#fff"')}</g>`;
const cross = (x: number, y: number) => `<g class="mo-blk"><circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="#dc2626" stroke-width="3"/><path d="M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}" stroke="#dc2626" stroke-width="3"/></g>`;

const SC: Record<string, Scene> = {
	acei: { svg: `${box(14, 120, 112, 44, "#64748b", "Angiotensinogen", "a")}${arrow("M128 142 H170", "a1")}${T(149, 132, "renin", 'text-anchor="middle" font-size="10" fill="currentColor"')}${box(172, 120, 96, 44, "#0ea5e9", "Angiotensin I", "b")}
<g data-k="ace"><path d="M290 118 a26 26 0 1 1 0 48 l18 -24 z" fill="#f59e0b"/>${T(296, 184, "ACE", 'text-anchor="middle" font-size="11" font-weight="800" fill="currentColor"')}</g>${arrow("M270 142 H286", "a2")}${arrow("M330 142 H372", "a3")}${box(374, 120, 110, 44, "#dc2626", "Angiotensin II", "c")}
${arrow("M484 132 L520 92", "a4")}${arrow("M484 152 L520 196", "a5")}${box(522, 66, 110, 44, "#b91c1c", "Vasokonstriksi", "d")}${box(522, 176, 110, 44, "#9a3412", "Aldosteron ↑", "e", "retensi Na⁺ & air")}
${box(172, 234, 96, 40, "#16a34a", "Bradikinin", "f")}${arrow("M270 254 Q298 230 300 172", "a6", "#16a34a")}${T(372, 262, "dipecah ACE → inaktif", 'font-size="10.5" fill="currentColor"')}
${drug(300, 80, "ACE-I")}${cross(300, 142)}`,
		steps: [
			{ t: "Renin memotong angiotensinogen menjadi angiotensin I.", k: ["a", "a1", "b"], drug: false },
			{ t: "Enzim pengubah angiotensin (ACE) mengubah angiotensin I menjadi angiotensin II; ACE juga memecah bradikinin.", k: ["b", "a2", "ace", "a3", "c", "f", "a6"], drug: false },
			{ t: "Angiotensin II menyebabkan vasokonstriksi dan memicu aldosteron (retensi natrium & air).", k: ["c", "a4", "a5", "d", "e"], drug: false },
			{ t: "ACE inhibitor menghambat ACE → angiotensin II & aldosteron turun, bradikinin naik → vasodilatasi, natriuresis, efek antiproteinuria.", k: ["ace", "c", "f", "d", "e"], drug: true },
		] },
	ccb: { svg: `<rect x="20" y="40" width="600" height="230" rx="26" fill="#fee2e2" opacity=".55"/>${T(40, 64, "Sel otot polos arteri", 'font-size="12" font-weight="700" fill="#9f1239"')}
<rect x="20" y="118" width="600" height="16" fill="#fda4af" data-k="mem"/>${T(600, 112, "membran sel", 'text-anchor="end" font-size="10" fill="#9f1239"')}
<g data-k="ch"><rect x="282" y="108" width="22" height="36" rx="5" fill="#0ea5e9"/><rect x="316" y="108" width="22" height="36" rx="5" fill="#0ea5e9"/>${T(310, 160, "kanal Ca²⁺ tipe L", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#0369a1"')}</g>
<g class="mo-flow" data-k="ions">${ion(310, 70, "#f59e0b", "Ca²⁺", "i1")}${ion(270, 86, "#f59e0b", "Ca²⁺", "i2")}${ion(350, 84, "#f59e0b", "Ca²⁺", "i3")}</g>${arrow("M310 92 V196", "a1", "#f59e0b")}
<g data-k="musc"><rect x="200" y="204" width="220" height="34" rx="17" fill="#e11d48"/>${T(310, 226, "kontraksi otot polos", 'text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff"')}</g>
${box(470, 196, 140, 48, "#be123c", "Vasokonstriksi", "vc", "tekanan darah naik")}${arrow("M422 221 H466", "a2")}
${drug(150, 126, "CCB")}${cross(310, 126)}`,
		steps: [
			{ t: "Saat depolarisasi, ion kalsium masuk ke sel otot polos arteri melalui kanal kalsium tipe L.", k: ["ions", "i1", "i2", "i3", "ch", "mem", "a1"], drug: false },
			{ t: "Kalsium di dalam sel memicu kontraksi otot polos pembuluh darah.", k: ["a1", "musc"], drug: false },
			{ t: "Kontraksi otot polos arteri menyempitkan pembuluh dan menaikkan resistensi perifer.", k: ["musc", "a2", "vc"], drug: false },
			{ t: "CCB dihidropiridin memblok kanal kalsium tipe L terutama di otot polos arteri → kalsium masuk lebih sedikit → vasodilatasi; efek pada jantung minimal.", k: ["ch", "musc", "vc"], drug: true },
		] },
	bb: { svg: `${box(14, 40, 140, 46, "#475569", "Saraf simpatis", "s")}<g data-k="ne">${ion(176, 100, "#f59e0b", "NE", "n1")}${ion(196, 122, "#f59e0b", "NE", "n2")}</g>${arrow("M156 70 Q210 80 236 128", "a1", "#f59e0b")}
<g data-k="r1"><path d="M238 120 h26 v-10 h12 v28 h-12 v-10 h-26 z" fill="#0ea5e9"/>${T(262, 158, "reseptor β1", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#0369a1"')}</g>
<g data-k="heart"><path d="M330 104 c0 -26 40 -30 44 -4 c4 -26 44 -22 44 4 c0 30 -44 54 -44 54 s-44 -24 -44 -54z" fill="#e11d48"/>${T(374, 186, "Jantung", 'text-anchor="middle" font-size="11" font-weight="700" fill="currentColor"')}</g>${arrow("M290 128 H324", "a2")}
${box(456, 64, 168, 46, "#be123c", "Laju & kontraktilitas ↑", "hr")}${arrow("M420 112 L452 92", "a3")}
<g data-k="r2"><path d="M238 228 h26 v-10 h12 v28 h-12 v-10 h-26 z" fill="#0ea5e9"/>${T(262, 266, "β1 di ginjal", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#0369a1"')}</g>${arrow("M200 140 Q206 200 234 232", "a4", "#f59e0b")}
${box(330, 210, 120, 44, "#9a3412", "Renin ↑", "rn")}${arrow("M290 236 H326", "a5")}
${drug(262, 82, "β-bloker")}${cross(262, 128)}<g class="mo-blk">${cross(262, 236).replace('class="mo-blk"', "")}</g>`,
		steps: [
			{ t: "Saraf simpatis melepaskan norepinefrin yang menempel pada reseptor β1.", k: ["s", "ne", "n1", "n2", "a1", "a4", "r1", "r2"], drug: false },
			{ t: "Rangsangan β1 di jantung menaikkan laju dan kontraktilitas jantung.", k: ["r1", "a2", "heart", "a3", "hr"], drug: false },
			{ t: "Rangsangan β1 di ginjal menaikkan pelepasan renin.", k: ["r2", "a5", "rn"], drug: false },
			{ t: "Beta-blocker mengantagonis reseptor β → laju & kontraktilitas jantung turun, pelepasan renin turun. Kardioselektif (β1): bisoprolol; non-selektif: propranolol.", k: ["r1", "r2", "hr", "rn", "heart"], drug: true },
		] },
	ppi: { svg: `<rect x="40" y="40" width="330" height="230" rx="30" fill="#ecfccb"/>${T(60, 66, "Sel parietal lambung", 'font-size="12" font-weight="700" fill="#3f6212"')}
<rect x="370" y="40" width="250" height="230" rx="20" fill="#fef9c3" opacity=".7"/>${T(600, 66, "Lumen lambung", 'text-anchor="end" font-size="12" font-weight="700" fill="#854d0e"')}
<g data-k="pump"><rect x="350" y="122" width="40" height="64" rx="12" fill="#65a30d"/>${T(370, 206, "H⁺/K⁺-ATPase", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#3f6212"')}</g>
<g data-k="h" class="mo-flow">${ion(300, 140, "#dc2626", "H⁺", "h1")}${ion(470, 130, "#dc2626", "H⁺", "h2")}${ion(520, 170, "#dc2626", "H⁺", "h3")}${ion(560, 120, "#dc2626", "H⁺", "h4")}</g>${arrow("M312 146 H346", "a1", "#dc2626")}${arrow("M394 146 H440", "a2", "#dc2626")}
<g data-k="k">${ion(452, 210, "#2563eb", "K⁺", "k1")}</g>${arrow("M440 212 Q410 220 394 176", "a3", "#2563eb")}
<g data-k="acid">${T(520, 240, "asam lambung (HCl)", 'text-anchor="middle" font-size="11.5" font-weight="700" fill="#b91c1c"')}</g>
<g data-k="pro"><rect x="430" y="80" width="84" height="26" rx="13" fill="#a78bfa"/>${T(472, 97, "prodrug PPI", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff"')}</g>
${drug(370, 96, "PPI aktif")}${cross(370, 154)}`,
		steps: [
			{ t: "Pompa proton H⁺/K⁺-ATPase pada sel parietal menukar K⁺ dengan H⁺ ke lumen lambung.", k: ["pump", "h", "h1", "h2", "a1", "a2", "k", "k1", "a3"], drug: false },
			{ t: "Ion H⁺ yang dikeluarkan membentuk asam lambung.", k: ["h", "h2", "h3", "h4", "acid"], drug: false },
			{ t: "PPI adalah prodrug yang diaktifkan oleh suasana asam.", k: ["pro", "acid"], drug: false },
			{ t: "Bentuk aktif mengikat ireversibel H⁺/K⁺-ATPase → sekresi asam turun > 90%.", k: ["pump", "acid"], drug: true },
		] },
	nsaid: { svg: `${box(14, 120, 124, 44, "#64748b", "Fosfolipid membran", "a")}${arrow("M140 142 H176", "a1")}${box(178, 120, 112, 44, "#d97706", "Asam arakidonat", "b")}
<g data-k="cox"><circle cx="336" cy="142" r="28" fill="#f59e0b"/>${T(336, 140, "COX-1", 'text-anchor="middle" font-size="10" font-weight="800" fill="#fff"')}${T(336, 152, "COX-2", 'text-anchor="middle" font-size="10" font-weight="800" fill="#fff"')}</g>${arrow("M292 142 H306", "a2")}${arrow("M366 142 H396", "a3")}
${box(398, 120, 110, 44, "#ea580c", "Prostaglandin", "pg")}${arrow("M510 132 L540 92", "a4")}${arrow("M510 152 L540 196", "a5")}
${box(542, 64, 92, 44, "#dc2626", "Nyeri, demam", "e1", "inflamasi")}${box(542, 176, 92, 44, "#0d9488", "Proteksi", "e2", "lambung & ginjal")}
${drug(336, 84, "OAINS")}${cross(336, 142)}`,
		steps: [
			{ t: "Fosfolipid membran diubah menjadi asam arakidonat.", k: ["a", "a1", "b"], drug: false },
			{ t: "Enzim siklooksigenase (COX-1 dan COX-2) mengubah asam arakidonat menjadi prostaglandin.", k: ["b", "a2", "cox", "a3", "pg"], drug: false },
			{ t: "Prostaglandin berperan pada nyeri, demam, dan inflamasi, juga menjaga mukosa lambung dan aliran darah ginjal.", k: ["pg", "a4", "a5", "e1", "e2"], drug: false },
			{ t: "OAINS menghambat COX → prostaglandin turun: analgesik, antipiretik, antiinflamasi. Celecoxib selektif COX-2. Turunnya efek proteksi menjelaskan risiko lambung dan ginjal.", k: ["cox", "pg", "e1", "e2"], drug: true },
		] },
	insulin: { svg: `<rect x="150" y="40" width="470" height="230" rx="30" fill="#e0e7ff" opacity=".7"/>${T(600, 64, "Sel otot / lemak", 'text-anchor="end" font-size="12" font-weight="700" fill="#3730a3"')}<rect x="150" y="40" width="14" height="230" fill="#a5b4fc" data-k="mem"/>
<g data-k="ins">${ion(70, 110, "#4f46e5", "Ins", "i1")}</g>${arrow("M82 112 H138", "a1", "#4f46e5")}
<g data-k="rec"><path d="M142 96 h18 v-12 h10 v54 h-10 v-12 h-18 z" fill="#6366f1"/>${T(188, 88, "reseptor insulin", 'font-size="10.5" font-weight="700" fill="#3730a3"')}${T(188, 100, "(tirosin kinase)", 'font-size="9.5" fill="#3730a3"')}</g>
${arrow("M176 128 Q240 150 260 196", "a2", "#6366f1")}<g data-k="glut"><rect x="246" y="200" width="46" height="26" rx="8" fill="#14b8a6"/>${T(269, 217, "GLUT4", 'text-anchor="middle" font-size="10" font-weight="800" fill="#fff"')}</g>${arrow("M246 213 Q200 213 170 218", "a3", "#14b8a6")}
<g data-k="glc">${ion(60, 220, "#16a34a", "Glu", "g1")}${ion(100, 236, "#16a34a", "Glu", "g2")}</g>${arrow("M112 228 H150", "a4", "#16a34a")}
<g data-k="kp">${ion(70, 170, "#2563eb", "K⁺", "k1")}</g>${arrow("M82 170 H150", "a5", "#2563eb")}
${box(360, 112, 220, 40, "#4338ca", "Ambilan glukosa ↑", "up")}${box(360, 166, 220, 40, "#7c3aed", "Glukoneogenesis & lipolisis ↓", "gn")}${box(360, 220, 220, 40, "#2563eb", "Kalium masuk sel", "kk")}
${drug(70, 70, "Insulin")}`,
		steps: [
			{ t: "Insulin menempel dan mengaktifkan reseptor tirosin kinase insulin di permukaan sel.", k: ["ins", "i1", "a1", "rec", "mem"], drug: true },
			{ t: "Sinyal reseptor memindahkan transporter GLUT4 ke membran sel otot dan lemak.", k: ["rec", "a2", "glut", "a3"], drug: true },
			{ t: "Glukosa masuk ke sel lewat GLUT4 → ambilan glukosa otot/lemak naik.", k: ["glc", "g1", "g2", "a4", "glut", "up"], drug: true },
			{ t: "Glukoneogenesis dan lipolisis turun; kalium ikut masuk ke sel (alasan insulin dipakai pada hiperkalemia dan perlu pemantauan kalium).", k: ["gn", "kp", "k1", "a5", "kk"], drug: true },
		] },
};
SC.antihis = { svg: `${box(14, 40, 150, 46, "#d97706", "Sel mast / basofil", "mast", "alergen memicu degranulasi")}<g data-k="his" class="mo-flow">${ion(190, 110, "#f59e0b", "H", "h1")}${ion(214, 130, "#f59e0b", "H", "h2")}${ion(236, 104, "#f59e0b", "H", "h3")}</g>${arrow("M166 66 Q220 80 262 122", "a1", "#f59e0b")}
<rect x="270" y="40" width="356" height="230" rx="26" fill="#e0f2fe" opacity=".7"/>${T(606, 64, "Jaringan target (kulit, hidung, bronkus)", 'text-anchor="end" font-size="11.5" font-weight="700" fill="#075985"')}
<g data-k="rec"><path d="M270 118 h22 v-12 h12 v40 h-12 v-12 h-22 z" fill="#0ea5e9"/>${T(300, 166, "reseptor H1", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#0369a1"')}</g>${arrow("M306 126 H352", "a2", "#0ea5e9")}
${box(356, 86, 120, 40, "#e11d48", "Gatal, bersin", "s1")}${box(356, 136, 120, 40, "#db2777", "Edema, urtika", "s2", "permeabilitas ↑")}${box(486, 86, 128, 40, "#9333ea", "Rinore", "s3")}${box(486, 136, 128, 40, "#64748b", "Bronkokonstriksi", "s4")}
<g data-k="bbb"><rect x="300" y="200" width="312" height="44" rx="14" fill="#fef3c7" stroke="#d97706" stroke-dasharray="5 4"/>${T(456, 218, "Generasi I menembus sawar darah otak", 'text-anchor="middle" font-size="11" font-weight="700" fill="#92400e"')}${T(456, 234, "→ sedasi & efek antikolinergik; generasi II minim sedasi", 'text-anchor="middle" font-size="10" fill="#92400e"')}</g>
${drug(288, 88, "AH1")}${cross(288, 126)}`,
	steps: [
		{ t: "Paparan alergen membuat sel mast dan basofil melepaskan histamin.", k: ["mast", "his", "h1", "h2", "h3", "a1"], drug: false },
		{ t: "Histamin menempel pada reseptor H1 di jaringan target.", k: ["his", "h1", "h2", "h3", "rec", "a2"], drug: false },
		{ t: "Aktivasi H1 menimbulkan gatal, bersin, rinore, edema/urtika, dan bronkokonstriksi.", k: ["rec", "a2", "s1", "s2", "s3", "s4"], drug: false },
		{ t: "Antihistamin H1 bekerja sebagai agonis invers reseptor H1 sehingga gejala berkurang. Generasi I (CTM, difenhidramin, prometazin) menembus sawar darah otak: sedatif & antikolinergik; generasi II (setirizin, loratadin) minim sedasi.", k: ["rec", "s1", "s2", "s3", "s4", "bbb"], drug: true },
	] };
SC.penisilin = { svg: `<rect x="40" y="36" width="560" height="236" rx="80" fill="#dcfce7" opacity=".6"/>${T(320, 60, "Bakteri", 'text-anchor="middle" font-size="12" font-weight="700" fill="#166534"')}
<g data-k="wall"><rect x="70" y="76" width="500" height="22" rx="11" fill="#86efac"/>${[...Array(12)].map((_, i) => `<path d="M${92 + i * 40} 76 v22" stroke="#16a34a" stroke-width="2"/>`).join("")}${T(320, 92, "dinding sel (peptidoglikan)", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d"')}</g>
<g data-k="pbp"><path d="M290 128 a20 20 0 1 1 0 36 l14 -18 z" fill="#f59e0b"/>${T(296, 182, "PBP (transpeptidase)", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400e"')}</g>
${arrow("M200 146 H280", "a1", "#16a34a")}${box(84, 124, 114, 44, "#22c55e", "Rantai baru", "nag", "NAG–NAM")}${arrow("M314 140 Q330 112 320 102", "a2", "#16a34a")}${T(400, 140, "ikatan silang → dinding kuat", 'font-size="10.5" fill="currentColor"')}
<g data-k="lys"><path d="M420 196 q20 -20 40 0 q20 20 40 0 q20 -20 40 0" stroke="#dc2626" stroke-width="3" fill="none"/>${T(480, 230, "dinding lemah → sel lisis", 'text-anchor="middle" font-size="11.5" font-weight="700" fill="#b91c1c"')}</g>
<g data-k="bl"><rect x="80" y="200" width="170" height="40" rx="12" fill="#a78bfa"/>${T(165, 218, "beta-laktamase bakteri", 'text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff"')}${T(165, 232, "dapat merusak beta-laktam", 'text-anchor="middle" font-size="9.5" fill="#fff"')}</g>
${drug(300, 114, "β-laktam")}${cross(300, 146)}`,
	steps: [
		{ t: "Bakteri terus membangun dinding sel dari rantai peptidoglikan baru.", k: ["wall", "nag", "a1"], drug: false },
		{ t: "Penicillin-binding protein (transpeptidase) membuat ikatan silang sehingga dinding sel kuat.", k: ["pbp", "a2", "wall"], drug: false },
		{ t: "Beta-laktam mengikat PBP → transpeptidasi peptidoglikan terhenti → dinding sel bakteri lisis (bakterisidal, tergantung waktu di atas MIC).", k: ["pbp", "wall", "lys"], drug: true },
		{ t: "Sefalosporin juga beta-laktam tetapi lebih tahan beta-laktamase; spektrum Gram-negatif bertambah dari generasi I ke III.", k: ["bl", "pbp", "lys"], drug: true },
	] };
SC.sefalosporin = SC.penisilin;
SC.ccbnd = SC.ccb; // kanal yang sama; perbedaan jantung dijelaskan di teks golongan

export const hasMoa = (c: DrugClass) => !!SC[c.id];

/** Pasang diagram mekanisme beranimasi untuk golongan; mengembalikan false bila belum tersedia. */
export function moaDiagram(host: HTMLElement, c: DrugClass): boolean {
	const sc = SC[c.id]; if (!sc) return false;
	const w = host.createDiv("mp-moa"); w.style.setProperty("--c", c.color);
	const hd = w.createDiv("mp-moa-h"); hd.createEl("h3", { text: `Mekanisme kerja: ${c.name}` }); hd.createDiv({ cls: "mp-k-hint", text: "Diagram konseptual (bukan skala). Isi mengikuti teks mekanisme golongan di MedPro; rujukan umum: Katzung, Basic & Clinical Pharmacology." });
	const tg = w.createDiv({ cls: "mp-k-seg mp-moa-tg", attr: { role: "radiogroup", "aria-label": "Perbandingan" } });
	const stage = w.createDiv("mp-moa-s"); stage.innerHTML = `<svg viewBox="0 0 640 290" role="img" aria-label="Diagram mekanisme ${c.name}"><defs><marker id="moa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#64748b"/></marker></defs>${sc.svg}</svg>`;
	const txt = w.createDiv({ cls: "mp-moa-t", attr: { "aria-live": "polite" } }), nav = w.createDiv("mp-moa-n");
	const dots = nav.createDiv("mp-moa-dots"), prev = nav.createEl("button", { cls: "mp-k-btn", text: "‹ Sebelumnya", attr: { type: "button" } }), play = nav.createEl("button", { cls: "mp-k-btn is-primary", text: "Putar", attr: { type: "button" } }), next = nav.createEl("button", { cls: "mp-k-btn", text: "Berikutnya ›", attr: { type: "button" } });
	type Mode = "step" | "tanpa" | "dengan"; let i = 0, timer = 0, mode = "step" as Mode;
	const svg = stage.querySelector("svg")!, all = Array.from(svg.querySelectorAll<SVGElement>("[data-k]"));
	const drugAlways = sc.steps.every((s) => s.drug);
	const modes: [Mode, string][] = drugAlways ? [["step", "Langkah demi langkah"]] : [["step", "Langkah demi langkah"], ["tanpa", "Tanpa obat"], ["dengan", "Dengan obat"]];
	const mb = modes.map(([m, l]) => { const b = tg.createEl("button", { cls: "mp-k-seg-b", text: l, attr: { type: "button", role: "radio" } }); b.onclick = () => { stop(); mode = m; draw(); }; return [m, b] as const; });
	sc.steps.forEach((_, k) => { const d = dots.createEl("button", { cls: "d", attr: { type: "button", "aria-label": `Langkah ${k + 1}` } }); d.onclick = () => { stop(); mode = "step"; i = k; draw(); }; });
	const draw = () => {
		for (const [m, b] of mb) { b.toggleClass("is-on", m === mode); b.setAttr("aria-checked", String(m === mode)); }
		let lit: Set<string>, on: boolean, t: string;
		if (mode === "step") { const s = sc.steps[i]; lit = new Set(s.k); on = s.drug; t = `${i + 1}. ${s.t}`; }
		else { on = mode === "dengan"; lit = new Set(all.map((e) => e.dataset.k!)); t = on ? sc.steps[sc.steps.length - 1].t : sc.steps.filter((s) => !s.drug).map((s) => s.t).join(" "); }
		for (const e of all) e.classList.toggle("is-dim", !lit.has(e.dataset.k!));
		svg.classList.toggle("is-drug", on); txt.setText(t);
		dots.querySelectorAll(".d").forEach((d, k) => d.toggleClass("is-on", mode === "step" && k === i));
		prev.disabled = mode !== "step" || i === 0; next.disabled = mode !== "step" || i === sc.steps.length - 1;
	};
	const stop = () => { window.clearInterval(timer); timer = 0; play.setText("Putar"); };
	prev.onclick = () => { stop(); i = Math.max(0, i - 1); draw(); }; next.onclick = () => { stop(); i = Math.min(sc.steps.length - 1, i + 1); draw(); };
	play.onclick = () => { if (timer) { stop(); return; } mode = "step"; if (i >= sc.steps.length - 1) i = 0; draw(); play.setText("Jeda"); timer = window.setInterval(() => { if (!w.isConnected) { stop(); return; } if (i >= sc.steps.length - 1) { stop(); return; } i++; draw(); }, 2600); };
	const cl = w.createDiv("mp-moa-cl"); const col = (t: string, xs: string[], tone: string) => { if (!xs.length) return; const b = cl.createDiv("c " + tone); b.createDiv({ cls: "l", text: t }); const u = b.createEl("ul"); for (const x of xs.slice(0, 5)) u.createEl("li", { text: x }); };
	col("Korelasi klinis: dipakai untuk", c.use, "is-use"); col("Efek samping yang dijelaskan mekanisme ini", c.ae, "is-ae");
	draw(); return true;
}
