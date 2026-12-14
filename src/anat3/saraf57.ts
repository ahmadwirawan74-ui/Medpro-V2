/**
 * MedPro 5.7 — SARAF KRANIAL & JARAS PENGLIHATAN: 12 saraf kranial dengan jenis serabut, tempat keluar dari tengkorak,
 * fungsi, cara memeriksa, dan tanda lesi (saraf & intinya menyala di model 3D); simulasi lesi jaras penglihatan
 * beserta gambar defek lapang pandang; serta kuis kasus "saraf mana yang terkena?".
 */
import { AObj, nameOf, objects } from "../anat3d-store";
import { Ctx, regMode } from "./ctx";
import { boundsOf, centerOf, highlight, outerPoint, resolve, sysOf, type Spec } from "./spec";

type Kind = "s" | "m" | "c";
interface CN { n: string; rom: string; la: string; id: string; kind: Kind; color: string; spec: Spec; keluar: string; fungsi: string; periksa: string; lesi: string; klinis: string }
const KIND: Record<Kind, [string, string]> = { s: ["Sensorik", "#0ea5e9"], m: ["Motorik", "#ef4444"], c: ["Campuran", "#a855f7"] };
export const CNS: CN[] = [
	{ n: "1", rom: "I", la: "N. olfactorius", id: "Saraf penghidu", kind: "s", color: "#22d3ee", spec: { b: /^(Olfactory nerve \(I\)|Olfactory bulb|Olfactory tract)$/ },
		keluar: "Lamina kribrosa os etmoid", fungsi: "Penghidu (penciuman).",
		periksa: "Mata tertutup, satu lubang hidung ditutup; dekatkan bau yang dikenal dan tidak menusuk (kopi, teh, sabun) bergantian kiri–kanan.",
		lesi: "Anosmia/hiposmia pada sisi lesi.", klinis: "Anosmia setelah cedera kepala → curigai fraktur fosa kranii anterior (waspada rinore LCS). Anosmia juga khas pada COVID-19, meningioma olfaktorius, dan dapat mendahului penyakit Parkinson." },
	{ n: "2", rom: "II", la: "N. opticus", id: "Saraf penglihatan", kind: "s", color: "#38bdf8", spec: { b: /^(Optic nerve \(II\)|Optic chiasm|Optic tract|Lateral geniculate body)$/ },
		keluar: "Kanalis optikus (os sfenoid)", fungsi: "Penglihatan; lengan aferen refleks cahaya pupil.",
		periksa: "Visus (Snellen/hitung jari), lapang pandang (konfrontasi), refleks cahaya langsung & konsensual, uji senter bergantian (swinging flashlight), funduskopi.",
		lesi: "Lihat tab Jaras penglihatan. Lesi n. optikus satu sisi → defek pupil aferen relatif (RAPD/Marcus Gunn).", klinis: "Papiledema pada funduskopi menandakan tekanan intrakranial meningkat. Neuritis optik: nyeri saat menggerakkan mata + penurunan visus (dapat menjadi gejala awal multiple sclerosis)." },
	{ n: "3", rom: "III", la: "N. oculomotorius", id: "Saraf penggerak bola mata", kind: "m", color: "#f97316", spec: { b: /^(Oculomotor nerve \(III\)|Nucleus of oculomotor nerve|Accessory nucleus of oculomotor nerve)$/ },
		keluar: "Fisura orbitalis superior (melewati sinus kavernosus)", fungsi: "Motorik m. rektus superior, inferior, medial, oblikus inferior, dan levator palpebra; parasimpatis (sfingter pupil & m. siliaris untuk akomodasi).",
		periksa: "Gerak bola mata pola H, kelopak mata, ukuran pupil, refleks cahaya (eferen), dan akomodasi.",
		lesi: "Ptosis, bola mata ke bawah-luar (down and out), diplopia, pupil melebar tidak bereaksi.", klinis: "Paresis n. III DENGAN pupil melebar → curigai kompresi (aneurisma a. komunikans posterior, herniasi unkus) — gawat darurat. Tanpa keterlibatan pupil lebih sering mikrovaskular (diabetes, hipertensi)." },
	{ n: "4", rom: "IV", la: "N. trochlearis", id: "Saraf troklear", kind: "m", color: "#fb923c", spec: { b: /^(Trochlear nerve \(IV\)|Nucleus of trochlear nerve)$/ },
		keluar: "Fisura orbitalis superior; satu-satunya saraf kranial yang keluar dari sisi dorsal batang otak", fungsi: "Motorik m. oblikus superior (melirik ke bawah saat mata adduksi, intorsi).",
		periksa: "Minta pasien melirik ke bawah-dalam (ke arah hidung lalu ke bawah).",
		lesi: "Diplopia vertikal yang memberat saat menuruni tangga atau membaca; kepala dimiringkan ke sisi sehat.", klinis: "Saraf kranial dengan perjalanan intrakranial terpanjang sehingga rawan cedera pada trauma kepala tertutup." },
	{ n: "5", rom: "V", la: "N. trigeminus", id: "Saraf trigeminal", kind: "c", color: "#eab308", spec: { b: /^(Trigeminal nerve \(V\)|Ophthalmic nerve|Maxillary nerve|(Anterior|Posterior) division of mandibular nerve|(Sensory|Motor) root of trigeminal nerve|Inferior alveolar nerve|Lingual nerve|Infra-orbital nerve|Supra-orbital nerve|Auriculotemporal nerve|Buccal nerve|Mental nerve)$/ },
		keluar: "V1 fisura orbitalis superior · V2 foramen rotundum · V3 foramen ovale", fungsi: "Sensorik wajah (V1 dahi–mata–punggung hidung, V2 pipi–bibir atas–gigi atas, V3 dagu–bibir bawah–gigi bawah) dan motorik otot pengunyah (V3).",
		periksa: "Raba halus & nyeri di tiga wilayah, refleks kornea (aferen V1), kekuatan m. masseter & temporalis saat menggigit, refleks rahang (jaw jerk).",
		lesi: "Baal wajah sesuai cabang; rahang menyimpang ke sisi lesi saat membuka mulut.", klinis: "Neuralgia trigeminal: nyeri seperti tersetrum singkat dipicu menyentuh wajah/mengunyah (karbamazepin lini pertama). Herpes zoster V1 dengan lesi di ujung hidung (tanda Hutchinson) → risiko keterlibatan mata, rujuk." },
	{ n: "6", rom: "VI", la: "N. abducens", id: "Saraf abdusens", kind: "m", color: "#f43f5e", spec: { b: /^(Abducens nerve \(VI\)|Nucleus of abducens nerve)$/ },
		keluar: "Fisura orbitalis superior (melewati sinus kavernosus)", fungsi: "Motorik m. rektus lateral (abduksi bola mata).",
		periksa: "Minta pasien melirik ke samping (lateral) tiap mata.",
		lesi: "Mata tidak dapat abduksi, juling ke dalam (esotropia), diplopia horizontal yang memberat saat melihat jauh.", klinis: "Paresis n. VI dapat menjadi 'false localizing sign' pada tekanan intrakranial meningkat karena perjalanannya panjang di atas puncak os petrosus." },
	{ n: "7", rom: "VII", la: "N. facialis", id: "Saraf wajah", kind: "c", color: "#10b981", spec: { b: /^(Facial nerve \(VII\)|Motor nucleus of facial nerve|Chorda tympani)$/ },
		keluar: "Meatus akustikus internus → kanalis fasialis → foramen stilomastoideum", fungsi: "Motorik otot ekspresi wajah & m. stapedius; parasimpatis kelenjar lakrimal, submandibula, sublingual; pengecap 2/3 depan lidah (korda timpani).",
		periksa: "Kerutkan dahi, pejamkan mata kuat, gembungkan pipi, tunjukkan gigi/tersenyum; uji pengecap; tanyakan hiperakusis & mata kering.",
		lesi: "Lesi LMN (Bell's palsy): seluruh separuh wajah lumpuh termasuk dahi. Lesi UMN (stroke): dahi relatif terhindar.", klinis: "Bell's palsy: kortikosteroid dalam 72 jam pertama, lindungi kornea (air mata buatan, plester saat tidur). Vesikel di telinga + paresis fasialis → sindrom Ramsay Hunt (herpes zoster)." },
	{ n: "8", rom: "VIII", la: "N. vestibulocochlearis", id: "Saraf pendengaran & keseimbangan", kind: "s", color: "#06b6d4", spec: { b: /^(Vestibulocochlear nerve \(VIII\)|Cochlear nerve|Vestibular nerve|Cochlea|Vestibule|Vestibular nuclei|(Anterior|Posterior) cochlear nucleus)$/ },
		keluar: "Meatus akustikus internus", fungsi: "Pendengaran (bagian koklearis) dan keseimbangan (bagian vestibularis).",
		periksa: "Tes bisik, garpu tala 512 Hz (Rinne, Weber), Romberg, nistagmus, head impulse test, Dix–Hallpike.",
		lesi: "Tuli sensorineural, tinitus, vertigo, nistagmus.", klinis: "Tuli sensorineural: Weber lateralisasi ke telinga sehat, Rinne positif. Tuli konduktif: Weber ke telinga sakit, Rinne negatif. Neuroma akustik (schwannoma vestibular) di sudut serebelopontin: tuli unilateral progresif." },
	{ n: "9", rom: "IX", la: "N. glossopharyngeus", id: "Saraf lidah-faring", kind: "c", color: "#8b5cf6", spec: { b: /^Glossopharyngeal nerve \(IX\)$/ },
		keluar: "Foramen jugulare", fungsi: "Pengecap & sensasi 1/3 belakang lidah, sensasi faring (aferen refleks muntah), sinus & badan karotis; motorik m. stilofaringeus; parasimpatis kelenjar parotis.",
		periksa: "Sensasi dinding faring dan refleks muntah (aferen); pengecap 1/3 belakang lidah.",
		lesi: "Refleks muntah melemah/hilang di sisi lesi, sensasi faring berkurang.", klinis: "Biasanya terkena bersama n. X dan XI (sindrom foramen jugulare). Neuralgia glosofaringeal: nyeri tajam di tenggorok/telinga saat menelan." },
	{ n: "10", rom: "X", la: "N. vagus", id: "Saraf vagus", kind: "c", color: "#d946ef", spec: { b: /^(Vagus nerve \(X\)|Posterior nucleus of vagus nerve|.*recurrent laryngeal nerve.*|Recurrent laryngeal nerve)$/ },
		keluar: "Foramen jugulare", fungsi: "Motorik palatum, faring, laring; parasimpatis jantung, paru, saluran cerna sampai kolon transversum; sensorik telinga luar, faring, viseral.",
		periksa: "Minta mengucap \"aaa\": amati elevasi palatum & uvula; dengarkan suara (serak?), menelan, refleks muntah (eferen).",
		lesi: "Uvula menyimpang ke sisi SEHAT, palatum sisi lesi tidak terangkat, suara serak, disfagia.", klinis: "N. laringeus rekurens kiri melingkari arkus aorta — suara serak dapat menjadi tanda tumor paru kiri, aneurisma aorta, atau komplikasi tiroidektomi." },
	{ n: "11", rom: "XI", la: "N. accessorius", id: "Saraf aksesorius", kind: "m", color: "#ec4899", spec: { b: /^(Accessory nerve \(XI\)|Nucleus of accessory nerve)$/ },
		keluar: "Foramen jugulare", fungsi: "Motorik m. sternokleidomastoideus dan m. trapezius.",
		periksa: "Menoleh melawan tahanan (menilai SKM sisi berlawanan) dan mengangkat bahu melawan tahanan (trapezius).",
		lesi: "Bahu sisi lesi turun, sulit mengangkat lengan di atas kepala, lemah menoleh ke sisi berlawanan.", klinis: "Rawan cedera saat biopsi/eksisi KGB di segitiga posterior leher." },
	{ n: "12", rom: "XII", la: "N. hypoglossus", id: "Saraf lidah", kind: "m", color: "#f59e0b", spec: { b: /^(Hypoglossal nerve \(XII\)|Nucleus of hypoglossal nerve)$/ },
		keluar: "Kanalis hipoglosus (os oksipital)", fungsi: "Motorik otot-otot lidah (kecuali m. palatoglosus).",
		periksa: "Julurkan lidah lurus ke depan, gerakkan ke kiri–kanan; amati atrofi dan fasikulasi.",
		lesi: "Lesi LMN: lidah menyimpang ke SISI LESI, atrofi & fasikulasi. Lesi UMN (stroke): menyimpang ke sisi berlawanan lesi.", klinis: "Disartria (sulit artikulasi huruf l, t, d). Fasikulasi lidah bilateral → pikirkan penyakit motor neuron (ALS)." },
];

// ---------------------------------------------------------------- jaras penglihatan
type Q = "TS" | "TI" | "NS" | "NI";
interface Lesi { id: string; label: string; site: string; spec: Spec; off?: [number, number, number]; L: Q[]; R: Q[]; macula?: boolean; nama: string; sebab: string }
const LESI: Lesi[] = [
	{ id: "A", label: "N. optikus kanan", site: "Optic nerve (II)", spec: { b: /^Optic nerve \(II\)$/, side: "r" }, L: [], R: ["TS", "TI", "NS", "NI"], nama: "Buta total mata kanan (monokular)", sebab: "Neuritis optik, trauma kanalis optikus, iskemia (AION), glaukoma lanjut. Disertai RAPD kanan." },
	{ id: "B", label: "Kiasma optikum", site: "Optic chiasm", spec: { b: /^Optic chiasm$/ }, L: ["TS", "TI"], R: ["TS", "TI"], nama: "Hemianopia bitemporal", sebab: "Tumor hipofisis (makroadenoma) menekan serabut nasal yang menyilang — sering diawali defek kuadran temporal atas." },
	{ id: "C", label: "Traktus optikus kanan", site: "Optic tract", spec: { b: /^Optic tract$/, side: "r" }, L: ["TS", "TI"], R: ["NS", "NI"], nama: "Hemianopia homonim kiri (inkongruen)", sebab: "Stroke a. koroidalis anterior, tumor, demielinasi." },
	{ id: "D", label: "Radiasi optik temporal kanan (lengkung Meyer)", site: "Lateral geniculate body", spec: { b: /^Lateral geniculate body$/, side: "r" }, off: [-0.018, -0.012, 0.022], L: ["TS"], R: ["NS"], nama: "Kuadrantanopia homonim kiri atas (pie in the sky)", sebab: "Lesi lobus temporal: stroke a. serebri media divisi inferior, tumor, lobektomi temporal." },
	{ id: "E", label: "Radiasi optik parietal kanan", site: "Lateral geniculate body", spec: { b: /^Lateral geniculate body$/, side: "r" }, off: [-0.02, 0.024, -0.025], L: ["TI"], R: ["NI"], nama: "Kuadrantanopia homonim kiri bawah (pie on the floor)", sebab: "Lesi lobus parietal: stroke a. serebri media divisi superior, tumor." },
	{ id: "F", label: "Korteks visual oksipital kanan", site: "Calcarine sulcus", spec: { b: /^Calcarine sulcus$/, side: "r" }, L: ["TS", "TI"], R: ["NS", "NI"], macula: true, nama: "Hemianopia homonim kiri dengan macular sparing", sebab: "Stroke a. serebri posterior; makula terhindar karena kutub oksipital juga mendapat darah dari a. serebri media." },
];
function fieldSvg(el: HTMLElement, l: Lesi) {
	const NS = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 240 120"); svg.setAttribute("class", "mp-cn-field");
	const eye = (cx: number, lost: Q[], left: boolean, title: string) => {
		const g = document.createElementNS(NS, "g");
		const quad = (q: Q) => {
			// mata kiri: temporal di kiri gambar; mata kanan: temporal di kanan gambar
			const temporalLeft = left; const isT = q[0] === "T"; const sup = q[1] === "S";
			const xs = (isT === temporalLeft) ? -1 : 1; const ys = sup ? -1 : 1;
			const r = 44; const p = document.createElementNS(NS, "path");
			p.setAttribute("d", `M${cx},60 L${cx + xs * r},60 A${r},${r} 0 0 ${xs * ys > 0 ? 1 : 0} ${cx},${60 + ys * r} Z`);
			p.setAttribute("fill", lost.includes(q) ? "#0f172a" : "#e0f2fe"); p.setAttribute("stroke", "#94a3b8"); p.setAttribute("stroke-width", "1");
			g.appendChild(p);
		};
		(["TS", "TI", "NS", "NI"] as Q[]).forEach(quad);
		if (l.macula && lost.length) { const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", String(cx)); c.setAttribute("cy", "60"); c.setAttribute("r", "9"); c.setAttribute("fill", "#e0f2fe"); c.setAttribute("stroke", "#94a3b8"); g.appendChild(c); }
		const t = document.createElementNS(NS, "text"); t.setAttribute("x", String(cx)); t.setAttribute("y", "116"); t.setAttribute("text-anchor", "middle"); t.setAttribute("class", "mp-cn-ft"); t.textContent = title; g.appendChild(t);
		svg.appendChild(g);
	};
	eye(60, l.L, true, "Mata kiri"); eye(180, l.R, false, "Mata kanan");
	el.appendChild(svg);
}

// ---------------------------------------------------------------- kuis kasus
const KUIS: { q: string; a: number }[] = [
	{ q: "Kelopak mata kanan turun, bola mata kanan ke bawah-luar, pupil kanan melebar.", a: 3 },
	{ q: "Penglihatan ganda saat menuruni tangga; kepala dimiringkan ke kiri.", a: 4 },
	{ q: "Nyeri wajah seperti tersetrum beberapa detik saat menyikat gigi.", a: 5 },
	{ q: "Mata kanan tidak dapat melirik ke lateral; diplopia horizontal.", a: 6 },
	{ q: "Seluruh wajah kanan lumpuh termasuk dahi; pengecap 2/3 depan lidah berkurang.", a: 7 },
	{ q: "Tuli telinga kanan; Weber lateralisasi ke kiri, Rinne kanan positif.", a: 8 },
	{ q: "Saat mengucap \"aaa\" uvula menyimpang ke kiri; suara serak.", a: 10 },
	{ q: "Bahu kanan turun dan lemah saat menoleh ke kiri melawan tahanan.", a: 11 },
	{ q: "Lidah yang dijulurkan menyimpang ke kanan dengan atrofi sisi kanan.", a: 12 },
	{ q: "Tidak dapat mencium bau kopi setelah cedera kepala bagian depan.", a: 1 },
	{ q: "Refleks cahaya langsung mata kanan negatif, refleks konsensual dari mata kiri positif.", a: 2 },
	{ q: "Refleks muntah hilang; sensasi 1/3 belakang lidah berkurang.", a: 9 },
];
const SK = { tab: "saraf" as "saraf" | "jaras" | "kuis", cn: -1, lesi: "B", quiz: null as null | { order: number[]; k: number; ok: number; pick: number; opts: number[] } };

/** Gambaran awal: ke-12 saraf kranial menyala, tengkorak tembus pandang, dilihat dari anterolateral bawah. */
function overview(c: Ctx) {
	const all = CNS.flatMap((cn) => resolve(cn.spec));
	if (!all.length) return;
	c.setLayers([...new Set(["1", "7", ...sysOf(all)])]);
	c.v.setOpacity("1", 0.18);
	c.v.setGlow([]); c.v.select(null);
	// pusatkan pada bagian di dalam kepala (abaikan cabang panjang n. X & XI di leher/dada)
	const c1 = objects().find((o) => o.base === "Atlas (C1)");
	const y0 = c1 ? c1.c[1] - 0.01 : Math.max(...all.map((o) => o.c[1])) - 0.22;
	const head = all.filter((o) => o.c[1] > y0);
	const C = centerOf(c.v, head.length ? head : all);
	c.v.setCam({ p: [C[0] - 0.26, C[1] + 0.05, C[2] + 0.36], t: C });
	// 12 penanda berwarna bernomor Romawi pada bagian saraf di dalam kepala — ketuk untuk membuka
	const pins: typeof c.v.pins = [];
	CNS.forEach((cn, i) => {
		const os = resolve(cn.spec).filter((o) => o.c[1] > y0); if (!os.length) return;
		const big = os.reduce((a, o) => (o.vn > a.vn ? o : a));
		pins.push({ c: big.c, text: cn.rom, color: cn.color, big: true, id: "cn:" + i });
	});
	window.setTimeout(() => { c.v.pins = pins; c.v.requestRender(); }, 560);
	c.hint("Ketuk nomor Romawi pada model atau di panel untuk menyalakan saraf satu per satu.");
}
/** Kamera tegak lurus dari atas dengan anterior di atas layar → mata kiri pasien di kiri, seperti diagram jaras klasik. */
function topView(c: Ctx, os: AObj[]) {
	const b = boundsOf(os, 0.02); const C: [number, number, number] = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
	const r = Math.hypot(b.max[0] - b.min[0], b.max[2] - b.min[2]) / 2;
	const dist = Math.min(1.2, Math.max(0.22, (r / Math.sin((16 * Math.PI) / 180)) * 1.05));
	c.v.setCam({ p: [C[0], C[1] + dist, C[2] + 0.001], t: C, up: [0, 0, 1] });
}
function showCN(c: Ctx, i: number) {
	SK.cn = i; const cn = CNS[i]; c.hint(null);
	const os = resolve(cn.spec);
	if (!os.length) { c.toast("Saraf ini tidak ada pada model aktif"); c.redraw(); return; }
	c.setLayers([...new Set(["1", "7", ...sysOf(os)])]);
	c.v.setOpacity("1", 0.22);
	highlight(c.v, os, `${cn.rom} · ${cn.la}`, parseInt(cn.color.slice(1), 16), true);
	const C = centerOf(c.v, os); const cam = c.v.camPos(); const big = os.reduce((a, o) => (o.vn > a.vn ? o : a));
	window.setTimeout(() => { c.v.pins = [{ c: outerPoint(big, C, cam), text: `${cn.rom} ${cn.la}`, color: cn.color, big: true }]; c.v.requestRender(); }, 600);
	c.redraw();
}
function showLesi(c: Ctx, l: Lesi) {
	SK.lesi = l.id; c.hint(null);
	const path = resolve({ b: /^(Optic nerve \(II\)|Optic chiasm|Optic tract|Lateral geniculate body|Calcarine sulcus)$/ });
	if (!path.length) { c.toast("Jaras penglihatan tidak ada pada model aktif"); return; }
	c.setLayers([...new Set(["1", "7", ...sysOf(path)])]);
	c.v.setOpacity("1", 0.16);
	highlight(c.v, path, "Jaras penglihatan", 0x38bdf8, false);
	const at = resolve(l.spec)[0];
	let p: [number, number, number] = at ? [...at.c] : path[0].c;
	if (l.off) p = [p[0] + l.off[0], p[1] + l.off[1], p[2] + l.off[2]];
	window.setTimeout(() => { c.v.pins = [{ c: p, text: `Lesi ${l.id}`, color: "#ef4444", big: true }]; c.v.requestRender(); }, 600);
	topView(c, path);
	c.redraw();
}
function newQuiz() {
	const order = KUIS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 8);
	SK.quiz = { order, k: 0, ok: 0, pick: -1, opts: [] }; makeOpts();
}
function makeOpts() {
	const q = SK.quiz; if (!q || q.k >= q.order.length) return;
	const ans = KUIS[q.order[q.k]].a; const pool = CNS.map((x) => Number(x.n)).filter((x) => x !== ans).sort(() => Math.random() - 0.5).slice(0, 3);
	q.opts = [ans, ...pool].sort(() => Math.random() - 0.5); q.pick = -1;
}

export function registerSaraf57() {
	regMode({
		id: "c:kranial", cat: "klinis", icon: "🧠", label: "Saraf kranial & jaras penglihatan", models: ["m", "f"],
		desc: "12 saraf kranial: tempat keluar, fungsi, cara memeriksa, tanda lesi — saraf menyala di model 3D. Simulasi lesi jaras penglihatan dengan gambar defek lapang pandang, plus kuis kasus.",
		layers: ["1", "7"],
		enter: (c) => { c.v.labelOn = false; c.v.view("depan"); window.setTimeout(() => { if (SK.tab === "jaras") showLesi(c, LESI.find((x) => x.id === SK.lesi) ?? LESI[1]); else if (SK.cn >= 0) showCN(c, SK.cn); else overview(c); }, 60); },
		exit: (c) => { c.v.labelOn = true; c.v.pins = []; c.v.setGlow([]); c.v.setOpacity("1", 1); c.v.select(null); c.hint(null); },
		pick: (c, o) => { if (o) c.toast(nameOf(o)); },
		pin: (c, id) => { if (id.startsWith("cn:")) { SK.tab = "saraf"; showCN(c, Number(id.slice(3))); } },
		panel: (c, el) => panel(c, el),
	});
}

function panel(c: Ctx, el: HTMLElement) {
	el.createDiv({ cls: "mp-x3-ph", text: "🧠 Saraf kranial & jaras penglihatan" });
	const tabs = el.createDiv("mp-cn-tabs");
	for (const [id, t] of [["saraf", "12 Saraf kranial"], ["jaras", "Jaras penglihatan"], ["kuis", "Kuis kasus"]] as [typeof SK.tab, string][]) {
		const b = tabs.createEl("button", { cls: "mp-cn-tab" + (SK.tab === id ? " is-on" : ""), text: t });
		b.onclick = () => { SK.tab = id; if (id === "jaras") showLesi(c, LESI.find((x) => x.id === SK.lesi) ?? LESI[1]); else if (id === "kuis") { if (!SK.quiz) newQuiz(); c.redraw(); } else { if (SK.cn >= 0) showCN(c, SK.cn); else c.redraw(); } };
	}
	if (SK.tab === "saraf") {
		const g = el.createDiv("mp-cn-grid");
		CNS.forEach((cn, i) => {
			const b = g.createEl("button", { cls: "mp-cn-b" + (SK.cn === i ? " is-on" : ""), attr: { title: `${cn.la} — ${KIND[cn.kind][0]}` } });
			b.style.setProperty("--cc", cn.color);
			b.createSpan({ cls: "mp-cn-rom", text: cn.rom }); b.createSpan({ cls: "mp-cn-bn", text: cn.la.replace(/^N\. /, "") });
			b.createSpan({ cls: "mp-cn-k", text: KIND[cn.kind][0][0] }).style.background = KIND[cn.kind][1];
		});
		g.querySelectorAll<HTMLButtonElement>(".mp-cn-b").forEach((b, i) => (b.onclick = () => showCN(c, i)));
		const lg = el.createDiv("mp-cn-legend");
		for (const k of ["s", "m", "c"] as Kind[]) { const s = lg.createSpan({ cls: "mp-cn-lgi" }); s.createSpan({ cls: "mp-cn-lgd" }).style.background = KIND[k][1]; s.appendText(KIND[k][0]); }
		el.createDiv({ cls: "mp-small mp-muted", text: "Jembatan keledai jenis serabut (I–XII): Some Say Marry Money, But My Brother Says Big Brains Matter More (S = sensorik, M = motorik, B = keduanya)." });
		if (SK.cn >= 0) {
			const cn = CNS[SK.cn]; const card = el.createDiv("mp-cn-card"); card.style.setProperty("--cc", cn.color);
			const h = card.createDiv("mp-cn-ch"); h.createSpan({ cls: "mp-cn-crom", text: cn.rom }); const ht = h.createDiv(); ht.createDiv({ cls: "mp-cn-cla", text: cn.la }); ht.createDiv({ cls: "mp-cn-cid", text: `${cn.id} · ${KIND[cn.kind][0]}` });
			const kv = (k: string, v: string, cls = "") => { const r = card.createDiv("mp-cn-kv " + cls); r.createDiv({ cls: "mp-cn-kk", text: k }); r.createDiv({ cls: "mp-cn-vv", text: v }); };
			kv("🚪 Keluar tengkorak", cn.keluar); kv("⚙️ Fungsi", cn.fungsi); kv("🩺 Cara memeriksa", cn.periksa); kv("⚠️ Tanda lesi", cn.lesi, "is-warn"); kv("💡 Klinis", cn.klinis, "is-clin");
			const nav = card.createDiv("mp-cn-nav");
			const prev = nav.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "← Sebelumnya" }); prev.onclick = () => showCN(c, (SK.cn + 11) % 12);
			const next = nav.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Berikutnya →" }); next.onclick = () => showCN(c, (SK.cn + 1) % 12);
		}
		return;
	}
	if (SK.tab === "jaras") {
		el.createDiv({ cls: "mp-small mp-muted", text: "Pilih lokasi lesi (contoh di sisi kanan otak). Jaras dari retina → n. optikus → kiasma (serabut nasal menyilang) → traktus → korpus genikulatum lateral → radiasi optik → korteks oksipital." });
		const g = el.createDiv("mp-cn-lesis");
		for (const l of LESI) { const b = g.createEl("button", { cls: "mp-cn-lb" + (SK.lesi === l.id ? " is-on" : "") }); b.createSpan({ cls: "mp-cn-lid", text: l.id }); b.createSpan({ text: l.label }); b.onclick = () => showLesi(c, l); }
		const l = LESI.find((x) => x.id === SK.lesi) ?? LESI[1];
		const card = el.createDiv("mp-cn-card"); card.style.setProperty("--cc", "#ef4444");
		card.createDiv({ cls: "mp-cn-cla", text: `Lesi ${l.id}: ${l.label}` });
		fieldSvg(card, l);
		card.createDiv({ cls: "mp-cn-fn", text: l.nama });
		card.createDiv({ cls: "mp-small", text: "Penyebab tersering: " + l.sebab });
		card.createDiv({ cls: "mp-small mp-muted", text: "Gambar = lapang pandang yang dilihat pasien (hitam = buta). Lesi sebelum kiasma mengenai satu mata; lesi kiasma → bitemporal; lesi di belakang kiasma → homonim kontralateral. Model 3D dilihat dari atas dengan wajah di atas layar (mata kiri pasien di kiri)." });
		return;
	}
	// kuis
	const q = SK.quiz ?? (newQuiz(), SK.quiz!);
	const box = el.createDiv("mp-cn-quiz");
	if (q.k >= q.order.length) {
		box.createDiv({ cls: "mp-cn-qh", text: `Selesai: ${q.ok}/${q.order.length} benar ${q.ok >= 7 ? "🏆" : q.ok >= 5 ? "👍" : "💪"}` });
		const again = box.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Ulangi kuis" }); again.onclick = () => { newQuiz(); c.redraw(); };
		return;
	}
	const item = KUIS[q.order[q.k]];
	box.createDiv({ cls: "mp-cn-qh", text: `Kasus ${q.k + 1}/${q.order.length} · skor ${q.ok}` });
	box.createDiv({ cls: "mp-cn-qq", text: item.q });
	box.createDiv({ cls: "mp-small mp-muted", text: "Saraf kranial mana yang terkena?" });
	const opts = box.createDiv("mp-cn-opts");
	for (const n of q.opts) {
		const cn = CNS[n - 1];
		const b = opts.createEl("button", { cls: "mp-cn-opt" + (q.pick >= 0 ? (n === item.a ? " is-ok" : n === q.pick ? " is-bad" : "") : ""), text: `${cn.rom} · ${cn.la}` });
		b.disabled = q.pick >= 0;
		b.onclick = () => { q.pick = n; if (n === item.a) q.ok++; showCN(c, item.a - 1); SK.tab = "kuis"; c.redraw(); };
	}
	if (q.pick >= 0) {
		const cn = CNS[item.a - 1];
		box.createDiv({ cls: "mp-cn-qa", text: `${q.pick === item.a ? "✅ Benar" : "❌ Belum tepat"} — ${cn.rom} ${cn.la}: ${cn.lesi}` });
		const nx = box.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: q.k + 1 >= q.order.length ? "Lihat skor" : "Kasus berikutnya →" });
		nx.onclick = () => { q.k++; makeOpts(); c.redraw(); };
	}
}
export const _forTest = { CNS, LESI, objects: () => objects().length } as const;
export type { AObj };
