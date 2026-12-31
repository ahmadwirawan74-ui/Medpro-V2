/**
 * MedPro 1.3 — Panduan USG di samping tempat tidur (POCUS): FAST/eFAST, protokol BLUE (Lichtenstein), dan RUSH untuk syok.
 * Tiap pandangan: jenis probe, posisi & arah penanda, gambaran normal/abnormal (sketsa skematis buatan sendiri), jebakan.
 * Posisi probe juga ditampilkan di model 3D (mode klinis "USG").
 */
import type { HubView } from "./hub-view";
import { ingatPasien, penunjukPasien } from "./shell/state";
import type { Atlas3D } from "./anat3d-viewer";
import { objects, sysGeo } from "./anat3d-store";
import { addCpptNote, patientSelect } from "./f-common";
import { alertBox, btn, bullets, card, esc, note, pageHead, seg, tabs, Tone } from "./kit";

export interface PView { id: string; t: string; probe: string; pos: string; marker: string; normal: string[]; abn: string[]; pit?: string[]; sk: string; pin: string; color: string }
export const PV: Record<string, PView> = {
	ruq: { id: "ruq", t: "Kuadran kanan atas (Morison)", probe: "Konveks 2–5 MHz", pos: "Garis aksila tengah kanan, sela iga 8–11, probe sejajar sumbu tubuh (koronal)", marker: "Penanda ke arah kepala", normal: ["Hati & ginjal kanan menempel, garis hiperekoik tipis di antaranya", "Ujung kaudal hati tampak; diafragma & 'mirror image' di atas"], abn: ["Garis hitam (anekoik) di antara hati–ginjal = cairan bebas", "Cairan di atas diafragma (hilang mirror image, tampak tulang belakang) = efusi pleura/hemotoraks"], pit: ["Lihat juga ujung kaudal hati — lokasi tersering cairan pertama", "Kandung empedu, vena kava, lemak perirenal bisa menyerupai cairan"], sk: "ruq", pin: "RUQ", color: "#f59e0b" },
	luq: { id: "luq", t: "Kuadran kiri atas (splenorenal)", probe: "Konveks", pos: "Garis aksila posterior kiri, sela iga 6–9 (lebih tinggi & lebih ke belakang dari kanan)", marker: "Penanda ke arah kepala", normal: ["Limpa & ginjal kiri; ruang subdiafragma tanpa cairan"], abn: ["Cairan paling sering di SUBDIAFRAGMA (di atas limpa), bukan di antara limpa–ginjal", "Efusi pleura kiri di atas diafragma"], pit: ["'Knuckles to the bed' — tangan penolong sampai menyentuh kasur", "Bayangan iga: putar probe sedikit sejajar sela iga"], sk: "luq", pin: "LUQ", color: "#f59e0b" },
	pelvis: { id: "pelvis", t: "Pelvis (suprapubik)", probe: "Konveks", pos: "Tepat di atas simfisis pubis, arahkan ke kaudal; potongan transversal lalu longitudinal", marker: "Transversal: ke kanan pasien; longitudinal: ke kepala", normal: ["Kandung kemih anekoik berdinding tipis; tidak ada cairan di belakangnya"], abn: ["Cairan anekoik di belakang kandung kemih (pria: rektovesika) atau di belakang uterus (wanita: kavum Douglas)"], pit: ["Paling baik saat kandung kemih terisi — pasang klem kateter sebelum dikosongkan", "Cairan fisiologis sedikit di kavum Douglas pada wanita usia subur"], sk: "pelvis", pin: "Pelvis", color: "#f59e0b" },
	subx: { id: "subx", t: "Subxifoid (perikardium)", probe: "Konveks atau fased-array", pos: "Di bawah prosesus xifoideus, probe hampir datar, arahkan ke bahu kiri; hati sebagai jendela", marker: "Penanda ke kanan pasien", normal: ["Empat ruang jantung, perikardium hiperekoik menempel ke miokard"], abn: ["Garis/cincin anekoik mengelilingi jantung = efusi perikardium", "Tamponade: kolaps diastolik atrium/ventrikel kanan + vena kava inferior pletorik"], pit: ["Bantalan lemak epikardium (anterior, tidak di posterior) ≠ efusi", "Bila jendela buruk, pakai parasternal sumbu panjang"], sk: "subx", pin: "Subxifoid", color: "#ef4444" },
	lungA: { id: "lungA", t: "Dada anterior (pneumotoraks)", probe: "Linear 7–12 MHz (atau konveks)", pos: "Sela iga 2–3 linea midklavikula, kanan & kiri — titik tertinggi saat pasien terlentang", marker: "Penanda ke kepala, longitudinal melintang 2 iga ('bat sign')", normal: ["Lung sliding (garis pleura bergerak berkilau)", "A-line (garis horizontal berulang)", "M-mode: 'seashore sign'"], abn: ["Tidak ada sliding + A-line = curiga pneumotoraks", "M-mode: 'barcode/stratosphere sign'", "Lung point (batas sliding ada/tidak) = PASTI pneumotoraks"], pit: ["Sliding hilang juga pada intubasi endobronkial, pleurodesis, ARDS, apnea", "B-line atau lung pulse menyingkirkan pneumotoraks di titik itu"], sk: "lungA", pin: "Paru ant.", color: "#0ea5e9" },
	blueU: { id: "blueU", t: "Titik BLUE atas", probe: "Konveks/fased-array/linear", pos: "Letakkan dua telapak tangan pasien (kelingking atas di bawah klavikula): titik di pangkal jari tengah–manis tangan atas", marker: "Penanda ke kepala", normal: ["Sliding + A-line"], abn: ["≥ 3 B-line per lapang (bilateral) = sindrom interstisial", "Tidak ada sliding"], sk: "lungA", pin: "BLUE atas", color: "#0ea5e9" },
	blueL: { id: "blueL", t: "Titik BLUE bawah", probe: "Konveks/fased-array", pos: "Tengah telapak tangan bawah (dari susunan dua tangan yang sama)", marker: "Penanda ke kepala", normal: ["Sliding + A-line"], abn: ["B-line difus", "Konsolidasi anterior"], sk: "lungB", pin: "BLUE bawah", color: "#0ea5e9" },
	plaps: { id: "plaps", t: "Titik PLAPS (posterolateral)", probe: "Konveks", pos: "Garis aksila posterior setinggi titik BLUE bawah, sejauh mungkin ke posterior", marker: "Penanda ke kepala", normal: ["Diafragma bergerak, tanpa cairan/konsolidasi"], abn: ["Konsolidasi (gambaran seperti hati + air bronkogram) dan/atau efusi pleura = sindrom PLAPS"], sk: "plaps", pin: "PLAPS", color: "#0ea5e9" },
	ivc: { id: "ivc", t: "Vena kava inferior (IVC)", probe: "Konveks/fased-array", pos: "Subxifoid sedikit ke kanan, longitudinal; ukur 2 cm dari muara atrium kanan (atau 1 cm distal vena hepatika)", marker: "Penanda ke kepala", normal: ["Diameter 1,5–2,5 cm, kolaps > 50% saat inspirasi (napas spontan)"], abn: ["< 1,5 cm & kolaps hampir total = hipovolemia/syok distributif", "> 2,5 cm tanpa kolaps (pletorik) = tekanan atrium kanan tinggi: tamponade, emboli paru, gagal jantung, tension pneumotoraks"], pit: ["Pada ventilasi tekanan positif interpretasi berbeda", "Jangan tertukar dengan aorta (dinding tebal, berdenyut, di kiri)"], sk: "ivc", pin: "IVC", color: "#8b5cf6" },
	aorta: { id: "aorta", t: "Aorta abdominal", probe: "Konveks", pos: "Epigastrium garis tengah, transversal dari bawah xifoid sampai bifurkasio (setinggi umbilikus), tekan pelan menggeser gas usus", marker: "Penanda ke kanan pasien", normal: ["Diameter luar-ke-luar < 3 cm sepanjang aorta"], abn: ["≥ 3 cm = aneurisma aorta abdominal; ≥ 5 cm + syok/nyeri = curiga ruptur", "Flap intima = diseksi"], pit: ["Ukur dinding luar ke dinding luar, tegak lurus aorta", "Gas usus menutupi — tekan bertahap"], sk: "aorta", pin: "Aorta", color: "#dc2626" },
	dvt: { id: "dvt", t: "Kompresi vena (DVT 2 titik)", probe: "Linear", pos: "Vena femoral komunis di lipat paha (muara safena magna) dan vena poplitea di fossa poplitea, transversal", marker: "Penanda ke kanan pasien", normal: ["Vena kolaps total saat ditekan probe (arteri tidak)"], abn: ["Vena tidak kolaps penuh saat ditekan = trombosis vena dalam", "Trombus ekogenik di lumen"], pit: ["Tekan cukup kuat sampai arteri mulai berubah bentuk"], sk: "dvt", pin: "DVT", color: "#16a34a" },
};
export const PROTO: { id: string; t: string; sub: string; views: string[]; color: string }[] = [
	{ id: "fast", t: "FAST / eFAST", sub: "Trauma tumpul/tajam: cari cairan bebas, efusi perikardium, pneumotoraks", views: ["ruq", "luq", "pelvis", "subx", "lungA"], color: "#f59e0b" },
	{ id: "blue", t: "BLUE (sesak akut)", sub: "Lichtenstein: profil paru → edema paru, pneumonia, PPOK/asma, emboli paru, pneumotoraks", views: ["blueU", "blueL", "plaps", "dvt"], color: "#0ea5e9" },
	{ id: "rush", t: "RUSH (syok)", sub: "Pump · Tank · Pipes — jenis syok: hipovolemik, kardiogenik, obstruktif, distributif", views: ["subx", "ivc", "ruq", "lungA", "aorta", "dvt"], color: "#dc2626" },
];

// ------------------------------------------------------------------ sketsa skematis
export function sketch(id: string, abn: boolean): string {
	const W = 320, H = 230;
	const fan = `M160 8 L300 140 A200 200 0 0 1 20 140 Z`;
	const lin = id === "lungA" || id === "lungB" || id === "dvt";
	const S: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs><clipPath id="f${id}"><path d="${lin ? "M30 10 H290 V220 H30 Z" : fan}"/></clipPath><filter id="g${id}"><feTurbulence baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>`, `<rect width="${W}" height="${H}" fill="#050505"/>`, `<g clip-path="url(#f${id})"><rect width="${W}" height="${H}" fill="#151515"/>`];
	const T = (x: number, y: number, t: string, c = "#fbbf24") => S.push(`<text x="${x}" y="${y}" font-size="10" fill="${c}" font-family="sans-serif">${esc(t)}</text>`);
	const tis = (d: string, f = "#5b5b5b") => S.push(`<path d="${d}" fill="${f}"/>`);
	if (id === "ruq" || id === "luq") {
		tis("M0 0 H320 V120 Q200 150 150 120 Q90 95 0 120 Z", "#676767"); // hati/limpa
		S.push(`<ellipse cx="190" cy="168" rx="70" ry="34" fill="#4a4a4a" stroke="#9a9a9a" stroke-width="2"/><ellipse cx="190" cy="168" rx="35" ry="13" fill="#cfcfcf" opacity=".75"/>`);
		if (abn) S.push(id === "ruq" ? `<path d="M110 128 Q170 150 250 136 L255 142 Q170 158 108 136 Z" fill="#000"/>` : `<path d="M20 60 Q150 20 300 50 L300 62 Q150 34 20 72 Z" fill="#000"/>`);
		T(30, 70, id === "ruq" ? "hati" : "limpa"); T(175, 205, "ginjal"); if (abn) T(id === "ruq" ? 200 : 120, id === "ruq" ? 128 : 48, "cairan bebas", "#f87171");
	} else if (id === "pelvis") {
		S.push(`<rect x="100" y="60" width="120" height="80" rx="34" fill="#000" stroke="#a3a3a3" stroke-width="3"/>`);
		tis("M40 150 Q160 200 280 150 L300 230 H20 Z", "#555");
		if (abn) S.push(`<path d="M120 150 Q160 175 200 150 L210 160 Q160 195 110 160 Z" fill="#000"/>`);
		T(140, 105, "kandung kemih", "#e5e7eb"); if (abn) T(205, 172, "cairan", "#f87171");
	} else if (id === "subx") {
		tis("M0 0 H320 V70 Q160 100 0 70 Z", "#666");
		S.push(`<ellipse cx="160" cy="150" rx="${abn ? 92 : 84}" ry="${abn ? 58 : 50}" fill="${abn ? "#000" : "#bdbdbd"}"/><ellipse cx="160" cy="150" rx="80" ry="47" fill="#6a6a6a"/>`);
		for (const [x, y] of [[130, 135], [190, 135], [130, 168], [190, 168]]) S.push(`<ellipse cx="${x}" cy="${y}" rx="22" ry="14" fill="#060606"/>`);
		T(20, 40, "hati"); T(140, 112, "RA RV LA LV", "#e5e7eb"); if (abn) T(240, 108, "efusi", "#f87171");
	} else if (id === "lungA" || id === "lungB") {
		tis("M0 0 H320 V60 H0 Z", "#3c3c3c");
		for (const x of [40, 230]) { S.push(`<path d="M${x} 48 Q${x + 25} 30 ${x + 50} 48 Z" fill="#e5e5e5"/><rect x="${x}" y="48" width="50" height="190" fill="#000"/>`); }
		S.push(`<line x1="90" y1="62" x2="230" y2="62" stroke="#f5f5f5" stroke-width="4"/>`);
		if (!abn || id === "lungA" && !abn) for (const y of [112, 162, 210]) S.push(`<line x1="90" y1="${y}" x2="230" y2="${y}" stroke="#bdbdbd" stroke-width="2" opacity=".7"/>`);
		if (abn && id === "lungB") for (const x of [110, 150, 185, 215]) S.push(`<path d="M${x} 62 L${x - 6} 230 L${x + 6} 230 Z" fill="#e5e5e5" opacity=".75"/>`);
		if (abn && id === "lungA") for (const y of [112, 162, 210]) S.push(`<line x1="90" y1="${y}" x2="230" y2="${y}" stroke="#bdbdbd" stroke-width="2" opacity=".85"/>`);
		T(100, 56, "garis pleura", "#fde68a"); T(30, 225, "bayangan iga", "#9ca3af");
		T(100, 105, abn ? (id === "lungA" ? "A-line, TANPA sliding" : "B-line (roket)") : "A-line + sliding", abn ? "#f87171" : "#86efac");
	} else if (id === "plaps") {
		tis("M0 0 H320 V230 H0 Z", "#2a2a2a");
		S.push(`<path d="M40 40 Q160 10 280 40 L280 70 Q160 50 40 70 Z" fill="#bdbdbd"/>`);
		if (abn) { S.push(`<path d="M40 70 Q160 50 280 70 L280 120 Q160 100 40 120 Z" fill="#000"/>`); tis("M40 120 Q160 100 280 120 L280 220 H40 Z", "#6f6f6f"); for (const [x, y] of [[100, 150], [140, 170], [200, 160], [230, 190]]) S.push(`<circle cx="${x}" cy="${y}" r="4" fill="#fafafa"/>`); T(120, 96, "efusi", "#f87171"); T(150, 210, "konsolidasi + air bronkogram", "#f87171"); }
		else { for (const y of [110, 160, 205]) S.push(`<line x1="40" y1="${y}" x2="280" y2="${y}" stroke="#a3a3a3" stroke-width="2" opacity=".6"/>`); T(110, 100, "diafragma & paru normal", "#86efac"); }
	} else if (id === "ivc") {
		tis("M0 0 H320 V80 Q160 110 0 80 Z", "#686868");
		const d = abn ? 44 : 22;
		S.push(`<path d="M20 ${150 - d / 2} Q160 ${150 - d / 2} 300 ${120 - d / 2} L300 ${120 + d / 2} Q160 ${150 + d / 2} 20 ${150 + d / 2} Z" fill="#000" stroke="#999" stroke-width="2"/>`);
		T(200, 100, abn ? "IVC lebar > 2,5 cm, tidak kolaps" : "IVC 1,5–2,5 cm, kolaps saat inspirasi", abn ? "#f87171" : "#86efac"); T(20, 40, "hati");
	} else if (id === "aorta") {
		tis("M0 0 H320 V230 H0 Z", "#3a3a3a");
		const r = abn ? 52 : 22;
		S.push(`<circle cx="190" cy="130" r="${r}" fill="${abn ? "#555" : "#000"}" stroke="#d4d4d4" stroke-width="4"/>`);
		if (abn) S.push(`<circle cx="196" cy="126" r="30" fill="#000"/>`);
		S.push(`<rect x="120" y="190" width="140" height="40" fill="#e5e5e5"/><rect x="120" y="200" width="140" height="30" fill="#000"/>`);
		S.push(`<circle cx="120" cy="125" r="13" fill="#000" stroke="#777"/>`);
		T(80, 105, "IVC", "#e5e7eb"); T(170, abn ? 70 : 100, abn ? "aorta ≥ 3 cm + trombus" : "aorta < 3 cm", abn ? "#f87171" : "#86efac"); T(150, 186, "vertebra");
	} else if (id === "dvt") {
		tis("M0 0 H320 V230 H0 Z", "#474747");
		S.push(`<circle cx="120" cy="120" r="24" fill="#000" stroke="#ddd" stroke-width="3"/>`);
		S.push(abn ? `<ellipse cx="200" cy="122" rx="34" ry="28" fill="#555" stroke="#bbb" stroke-width="2"/>` : `<ellipse cx="200" cy="130" rx="34" ry="5" fill="#000" stroke="#bbb" stroke-width="2"/>`);
		T(100, 160, "arteri", "#e5e7eb"); T(170, 175, abn ? "vena tidak kolaps (trombus)" : "vena kolaps saat ditekan", abn ? "#f87171" : "#86efac");
	}
	S.push(`<rect width="${W}" height="${H}" filter="url(#g${id})" opacity=".55"/></g>`);
	if (!lin) S.push(`<path d="${fan}" fill="none" stroke="#333"/>`);
	S.push(`<circle cx="${lin ? 40 : 172}" cy="${lin ? 20 : 18}" r="4" fill="#38bdf8"/><text x="${lin ? 48 : 180}" y="${lin ? 24 : 22}" font-size="9" fill="#38bdf8" font-family="sans-serif">penanda</text></svg>`);
	return S.join("");
}

// ------------------------------------------------------------------ interpretasi
interface PS { proto: string; view: string; abn: Record<string, boolean>; blue: { slide: "" | "y" | "n"; pat: "" | "A" | "B" | "C"; bil: boolean; point: boolean; dvt: boolean; plaps: boolean }; rush: { eff: boolean; lv: "" | "hyper" | "normal" | "poor"; rv: boolean; ivc: "" | "small" | "normal" | "big"; fluid: boolean; bl: boolean; ptx: boolean; aaa: boolean; dvt: boolean }; pid: string }
const pusBaru = (): PS => ({ proto: "fast", view: "", abn: {}, blue: { slide: "", pat: "", bil: true, point: false, dvt: false, plaps: false }, rush: { eff: false, lv: "", rv: false, ivc: "", fluid: false, bl: false, ptx: false, aaa: false, dvt: false }, pid: "" });
export const PUI: PS = pusBaru();
/** Temuan USG milik satu pasien; pasien lain mulai dari kosong, dan kembali ke pasien tadi memulihkan temuannya. Yang diisi sebelum pasien dipilih ikut ke pasien itu. */
const isiUsg = (p: PS) => JSON.stringify([p.abn, p.blue, p.rush]), USG0 = isiUsg(pusBaru());
ingatPasien("pocus", { get: () => (isiUsg(PUI) === USG0 ? undefined : (JSON.parse(JSON.stringify(PUI)) as PS)), set: (v) => { const p = PUI.proto, w = PUI.view; Object.assign(PUI, (v as PS | undefined) ?? pusBaru(), { proto: p, view: w }); } });
penunjukPasien("pocus", (_h, pid) => { PUI.pid = pid; });

export function blueProfile(b: PS["blue"]): { p: string; dx: string; tone: Tone } | null {
	if (!b.slide || !b.pat) return null;
	if (b.slide === "n" && b.pat === "A") return b.point ? { p: "Profil A' + lung point", dx: "Pneumotoraks (pasti)", tone: "red" } : { p: "Profil A'", dx: "Curiga pneumotoraks — cari lung point", tone: "red" };
	if (b.pat === "B" && b.slide === "y" && b.bil) return { p: "Profil B", dx: "Edema paru hemodinamik (kardiogenik)", tone: "red" };
	if (b.pat === "B" && (b.slide === "n" || !b.bil)) return { p: b.slide === "n" ? "Profil B'" : "Profil A/B", dx: "Pneumonia", tone: "amber" };
	if (b.pat === "C") return { p: "Profil C", dx: "Pneumonia (konsolidasi anterior)", tone: "amber" };
	if (b.pat === "A" && b.slide === "y") {
		if (b.dvt) return { p: "Profil A + DVT", dx: "Emboli paru", tone: "red" };
		if (b.plaps) return { p: "Profil A tanpa DVT + PLAPS", dx: "Pneumonia", tone: "amber" };
		return { p: "Profil A tanpa DVT, tanpa PLAPS", dx: "PPOK eksaserbasi atau asma (bila klinis sesuai)", tone: "blue" };
	}
	return null;
}
export function rushType(r: PS["rush"]): { t: string; why: string[]; tone: Tone }[] {
	const out: { t: string; why: string[]; tone: Tone; s: number }[] = [];
	const add = (t: string, s: number, why: string[]) => { if (s > 0) out.push({ t, s, why, tone: s >= 2 ? "red" : "amber" }); };
	add("Syok obstruktif", (r.eff ? 2 : 0) + (r.rv ? 2 : 0) + (r.ptx ? 2 : 0) + (r.ivc === "big" ? 1 : 0) + (r.dvt ? 1 : 0), [r.eff ? "efusi perikardium (tamponade?)" : "", r.rv ? "ventrikel kanan dilatasi (emboli paru?)" : "", r.ptx ? "tanpa lung sliding (tension pneumotoraks?)" : "", r.ivc === "big" ? "IVC pletorik" : "", r.dvt ? "DVT" : ""].filter(Boolean));
	add("Syok kardiogenik", (r.lv === "poor" ? 2 : 0) + (r.bl ? 1 : 0) + (r.ivc === "big" ? 1 : 0), [r.lv === "poor" ? "kontraktilitas LV buruk" : "", r.bl ? "B-line difus" : "", r.ivc === "big" ? "IVC lebar" : ""].filter(Boolean));
	add("Syok hipovolemik / hemoragik", (r.ivc === "small" ? 2 : 0) + (r.lv === "hyper" ? 1 : 0) + (r.fluid ? 2 : 0) + (r.aaa ? 2 : 0), [r.ivc === "small" ? "IVC kecil & kolaps" : "", r.lv === "hyper" ? "jantung hiperdinamik" : "", r.fluid ? "cairan bebas abdomen" : "", r.aaa ? "aorta ≥ 3 cm (ruptur AAA?)" : ""].filter(Boolean));
	add("Syok distributif (sepsis/anafilaksis)", (r.lv === "hyper" ? 1 : 0) + (r.ivc === "small" || r.ivc === "normal" ? 1 : 0) - (r.fluid || r.aaa ? 1 : 0), ["jantung hiperdinamik/normal, IVC kecil–normal tanpa sumber perdarahan — cari sumber infeksi"]);
	return out.sort((a, b) => b.s - a.s);
}

// ------------------------------------------------------------------ halaman
export function renderPocus(hub: HubView, el: HTMLElement, open3d: () => void) {
	el.addClass("mp-k");
	pageHead(el, { icon: "scan-line", title: "USG samping tempat tidur (POCUS)", sub: "FAST/eFAST, protokol BLUE, dan RUSH — posisi probe di model 3D, sketsa gambaran normal & abnormal, interpretasi profil", color: "#0f766e" });
	tabs(el, PROTO.map((p) => ({ id: p.id, label: p.t, icon: p.id === "fast" ? "bandage" : p.id === "blue" ? "wind" : "heart-pulse" })), PUI.proto, (id) => { PUI.proto = id; PUI.view = ""; hub.renderPage(); });
	const P = PROTO.find((p) => p.id === PUI.proto)!;
	const top = el.createDiv("mp-k-row");
	top.createDiv({ cls: "mp-k-muted mp-grow", text: P.sub });
	btn(top, "Lihat posisi probe di 3D", "person-standing", open3d, "primary");
	const g = el.createDiv("mp-pc-grid");
	for (const vid of P.views) {
		const v = PV[vid]; const abn = !!PUI.abn[vid];
		const c = g.createDiv("mp-pc-card");
		const h = c.createDiv("mp-pc-h"); h.style.setProperty("--pc", v.color);
		h.createSpan({ cls: "mp-pc-pin", text: v.pin }); h.createDiv({ cls: "mp-strong mp-grow", text: v.t });
		const img = c.createDiv("mp-pc-img"); img.innerHTML = sketch(v.sk, abn);
		seg(c, [["n", "Normal"], ["a", "Abnormal"]], abn ? "a" : "n", (x) => { PUI.abn[vid] = x === "a"; img.innerHTML = sketch(v.sk, x === "a"); }, "");
		const meta = c.createDiv("mp-pc-meta");
		meta.createDiv({ text: `🔦 ${v.probe}` }); meta.createDiv({ text: `📍 ${v.pos}` }); meta.createDiv({ text: `🔵 ${v.marker}` });
		c.createDiv({ cls: "mp-k-h4", text: "Normal" }); bullets(c, v.normal);
		c.createDiv({ cls: "mp-k-h4 is-red", text: "Abnormal" }); bullets(c, v.abn);
		if (v.pit) { c.createDiv({ cls: "mp-k-h4", text: "Jebakan" }); bullets(c, v.pit); }
	}
	if (P.id === "fast") fastInterp(hub, el);
	if (P.id === "blue") blueInterp(hub, el);
	if (P.id === "rush") rushInterp(hub, el);
	note(el, "POCUS membantu, bukan menggantikan penilaian klinis. Hasil negatif tidak menyingkirkan cedera/penyakit — ulangi bila klinis berubah. Sketsa bersifat skematis.", "slate");
}
function fastInterp(hub: HubView, el: HTMLElement) {
	const pos = ["ruq", "luq", "pelvis"].filter((v) => PUI.abn[v]); const peri = PUI.abn.subx; const ptx = PUI.abn.lungA;
	const items: string[] = [];
	if (pos.length) items.push(`FAST POSITIF (${pos.map((v) => PV[v].pin).join(", ")}): pasien tidak stabil → resusitasi & bedah/laparotomi segera (rujuk); stabil → CT bila tersedia.`);
	if (peri) items.push("Efusi perikardium pada trauma: tamponade sampai terbukti lain — perikardiosentesis/torakotomi sesuai kemampuan, rujuk bedah toraks.");
	if (ptx) items.push("Tidak ada lung sliding: pneumotoraks — bila hipotensi/distres: dekompresi jarum ICS 4–5 aksila anterior, lalu WSD.");
	const c = card(el, { title: "Kesimpulan eFAST", icon: "clipboard-check", tone: items.length ? "red" : "green" });
	if (!items.length) c.createDiv({ text: "Semua pandangan diatur Normal: FAST negatif. Tidak menyingkirkan cedera retroperitoneal/organ padat — ulangi FAST bila hemodinamik memburuk." }); else bullets(c, items);
	save(hub, c, "eFAST", items.length ? items.join(" ") : "FAST negatif");
}
function blueInterp(hub: HubView, el: HTMLElement) {
	const b = PUI.blue;
	const c = card(el, { title: "Profil BLUE", icon: "wind" });
	const r = c.createDiv("mp-k-row");
	seg(r, [["", "?"], ["y", "Ada"], ["n", "Tidak ada"]], b.slide, (v) => { b.slide = v; hub.renderPage(); }, "Lung sliding anterior");
	seg(r, [["", "?"], ["A", "A-line dominan"], ["B", "B-line dominan"], ["C", "Konsolidasi anterior"]], b.pat, (v) => { b.pat = v; hub.renderPage(); }, "Pola anterior");
	const r2 = c.createDiv("mp-k-row");
	if (b.pat === "B") seg(r2, [["1", "Bilateral"], ["0", "Satu sisi"]], b.bil ? "1" : "0", (v) => { b.bil = v === "1"; hub.renderPage(); }, "B-line");
	if (b.slide === "n" && b.pat === "A") seg(r2, [["0", "Tidak ditemukan"], ["1", "Ditemukan"]], b.point ? "1" : "0", (v) => { b.point = v === "1"; hub.renderPage(); }, "Lung point");
	if (b.slide === "y" && b.pat === "A") { seg(r2, [["0", "Tidak"], ["1", "Ya"]], b.dvt ? "1" : "0", (v) => { b.dvt = v === "1"; hub.renderPage(); }, "DVT (kompresi vena)"); seg(r2, [["0", "Tidak"], ["1", "Ya"]], b.plaps ? "1" : "0", (v) => { b.plaps = v === "1"; hub.renderPage(); }, "PLAPS"); }
	const p = blueProfile(b);
	if (p) { alertBox(c, p.tone, `${p.p} → ${p.dx}`, ["Akurasi protokol BLUE asli ±90% untuk sesak akut berat; padukan dengan klinis, EKG, dan foto toraks bila ada."]); save(hub, c, "USG paru (BLUE)", `${p.p}: ${p.dx}`); }
	else c.createDiv({ cls: "mp-k-muted", text: "Isi temuan lung sliding & pola anterior." });
}
function rushInterp(hub: HubView, el: HTMLElement) {
	const r = PUI.rush;
	const c = card(el, { title: "Temuan RUSH", icon: "heart-pulse" });
	const row = (label: string, el2: (h: HTMLElement) => void) => { const d = c.createDiv("mp-k-row"); d.createDiv({ cls: "mp-pc-rl", text: label }); el2(d); };
	row("POMPA", (h) => { seg(h, [["", "?"], ["hyper", "Hiperdinamik"], ["normal", "Normal"], ["poor", "Buruk"]], r.lv, (v) => { r.lv = v; hub.renderPage(); }, "Kontraktilitas LV"); tg(h, "Efusi perikardium", "eff"); tg(h, "RV dilatasi (RV ≥ LV)", "rv"); });
	row("TANGKI", (h) => { seg(h, [["", "?"], ["small", "Kecil/kolaps"], ["normal", "Normal"], ["big", "Pletorik"]], r.ivc, (v) => { r.ivc = v; hub.renderPage(); }, "IVC"); tg(h, "Cairan bebas (FAST)", "fluid"); tg(h, "B-line difus", "bl"); tg(h, "Tanpa lung sliding", "ptx"); });
	row("PIPA", (h) => { tg(h, "Aorta ≥ 3 cm / diseksi", "aaa"); tg(h, "DVT", "dvt"); });
	function tg(h: HTMLElement, l: string, k: "eff" | "rv" | "fluid" | "bl" | "ptx" | "aaa" | "dvt") { const b2 = h.createEl("button", { cls: "mp-k-chip" + (r[k] ? " is-on" : ""), text: l }); b2.onclick = () => { r[k] = !r[k]; hub.renderPage(); }; }
	const res = rushType(r).filter((x) => x.why.length);
	if (!r.lv && !r.ivc) { c.createDiv({ cls: "mp-k-muted", text: "Isi minimal kontraktilitas LV dan IVC." }); return; }
	for (const x of res.slice(0, 2)) alertBox(c, x.tone, x.t, x.why);
	if (res[0]) save(hub, c, "USG RUSH", `${res[0].t}: ${res[0].why.join(", ")}`);
}
function save(hub: HubView, el: HTMLElement, title: string, txt: string) {
	const r = el.createDiv("mp-k-row");
	patientSelect(r, hub, PUI.pid, (v) => (PUI.pid = v));
	btn(r, "Simpan ke CPPT (O)", "clipboard-plus", () => addCpptNote(hub, PUI.pid, { o: `${title}: ${txt}` }), "soft");
}

// ------------------------------------------------------------------ 3D
function obj(base: string, side?: "l" | "r") { return objects().find((o) => o.base === base && (!side || o.side === side))?.c; }
/** Proyeksikan titik ke kulit terdekat (sistem 9). */
function skin(p: [number, number, number], push = 0.012): [number, number, number] {
	try {
		const g = sysGeo("9").pos; let best = 0, bd = Infinity;
		for (let i = 0; i < g.length; i += 3) { const dx = g[i] - p[0], dy = g[i + 1] - p[1], dz = g[i + 2] - p[2]; const d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = i; } }
		const v: [number, number, number] = [g[best], g[best + 1], g[best + 2]];
		const cx = 0, cz = p[2] < -0.05 ? -0.02 : 0.0; const dx = v[0] - cx, dz = v[2] - cz; const L = Math.hypot(dx, dz) || 1;
		return [v[0] + (dx / L) * push, v[1], v[2] + (dz / L) * push];
	} catch { return p; }
}
export function pocusPins(protoId: string): Atlas3D["pins"] {
	const st = obj("Body of sternum") ?? [0, 1.27, 0.1];
	const xi = obj("Xiphoid process") ?? [0, st[1] - 0.12, st[2]];
	const liver = obj("Liver") ?? [-0.08, xi[1] - 0.05, 0.02];
	const spleen = obj("Spleen") ?? [0.1, xi[1] - 0.04, -0.04];
	const blad = obj("Urinary bladder") ?? [0, xi[1] - 0.42, 0.06];
	const fem = obj("Femoral vein", "r") ?? [-0.09, blad[1] - 0.06, 0.06];
	const ao = obj("Abdominal aorta") ?? [0.01, xi[1] - 0.14, 0];
	const P = (id: string, p: [number, number, number]) => ({ c: skin(p), text: PV[id].pin, color: PV[id].color, big: true });
	const pts: Record<string, [number, number, number]> = {
		ruq: [-0.17, liver[1] - 0.02, liver[2] - 0.02], luq: [0.16, spleen[1] + 0.03, spleen[2] - 0.03], pelvis: [0, blad[1] + 0.05, blad[2] + 0.1], subx: [0, xi[1] - 0.04, xi[2] + 0.1],
		lungA: [-0.07, st[1] + 0.08, st[2] + 0.06], blueU: [-0.07, st[1] + 0.08, st[2] + 0.06], blueL: [-0.12, st[1] - 0.09, st[2] + 0.03], plaps: [-0.2, st[1] - 0.15, st[2] - 0.1],
		ivc: [-0.02, xi[1] - 0.05, xi[2] + 0.1], aorta: [0.01, ao[1] - 0.04, ao[2] + 0.15], dvt: [fem[0], fem[1], fem[2] + 0.06],
	};
	const P0 = PROTO.find((p) => p.id === protoId) ?? PROTO[0];
	const out = P0.views.map((v) => P(v, pts[v]));
	if (P0.id === "fast") out.push({ ...P("lungA", [0.07, st[1] + 0.07, st[2] + 0.06]) });
	return out;
}
export function pocusPanel(hub: HubView, el: HTMLElement, v: Atlas3D) {
	el.createDiv({ cls: "mp-clin-h", text: "🔊 Posisi probe USG" });
	seg(el, PROTO.map((p) => [p.id, p.t] as [string, string]), PUI.proto, (x) => { PUI.proto = x; v.pins = pocusPins(x); v.view("depan"); v.requestRender(); el.empty(); pocusPanel(hub, el, v); }, "Protokol");
	const P = PROTO.find((p) => p.id === PUI.proto)!;
	for (const id of P.views) { const x = PV[id]; const c = el.createDiv("mp-ausk-pt"); const k = c.createSpan({ cls: "mp-pc-pin", text: x.pin }); k.style.setProperty("--pc", x.color); const t = c.createDiv(); t.createDiv({ cls: "mp-strong", text: x.t }); t.createDiv({ cls: "mp-k-muted", text: `${x.probe} · ${x.pos}` }); }
	btn(el, "Buka panduan POCUS lengkap", "scan-line", () => hub.navigate("mpocus" as never), "primary");
}
