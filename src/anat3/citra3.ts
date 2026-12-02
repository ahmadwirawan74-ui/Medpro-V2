/**
 * MedPro 3.0 — pencitraan: potongan aksial 3D berdampingan dengan CT asli pada level yang sama,
 * mode rontgen (pseudo-radiograf dari model 3D) + foto rontgen asli, serta mata & telinga dalam perbesaran
 * dengan simulasi funduskopi dan otoskopi memakai foto asli.
 */
import { objects } from "../anat3d-store";
import { Ctx, findAll, Mode, openUrl, radiopaedia, regMode } from "./ctx";
import { CAT, ImgModal, imgThumbs, resolveImg, SERIES, seriesFiles, sliceImg, srcOf } from "./img3";

// ================================================================ 1. CT BERDAMPINGAN
const CT = { y: 1.3, flip: false, busy: 0 };
function seriesAt(y: number) { return SERIES.find((s) => y <= s.yTop && y >= s.yBot) ?? (y > 1.46 ? SERIES[0] : y > 1.2 ? SERIES[1] : SERIES[2]); }
const LEVELS: [string, number][] = [["Ventrikel lateral", 1.63], ["Orbita", 1.59], ["Leher C5", 1.47], ["Arkus aorta (T4)", 1.376], ["Jantung 4 ruang (T8)", 1.285], ["Hati & limpa (T11)", 1.16], ["Ginjal & pankreas (L1–L2)", 1.1], ["Umbilikus (L3–L4)", 1.02], ["Panggul & kandung kemih", 0.86]];
async function showSlice(c: Ctx, box: HTMLElement) {
	const tk = ++CT.busy; const s = seriesAt(CT.y);
	box.empty(); box.createDiv({ cls: "mp-x3-imgph", text: `Memuat ${s.name}…` });
	let files: string[] = [];
	try { files = await seriesFiles(s.id); } catch { /* offline */ }
	if (tk !== CT.busy) return;
	if (!files.length) { box.empty(); box.createDiv({ cls: "mp-x3-imgph", text: "CT asli belum bisa dimuat — perlu koneksi internet sekali, lalu tersimpan untuk offline." }); return; }
	let k = (s.yTop - CT.y) / (s.yTop - s.yBot); k = Math.max(0, Math.min(1, k)); if (CT.flip) k = 1 - k;
	const file = files[Math.round(k * (files.length - 1))];
	const info = await sliceImg(s.id, file);
	if (tk !== CT.busy) return;
	box.empty();
	if (!info) { box.createDiv({ cls: "mp-x3-imgph", text: "Irisan tidak tersedia." }); return; }
	const img = box.createEl("img", { attr: { src: srcOf(info), alt: s.name } });
	img.onclick = () => new ImgModal(info, `${s.name} — irisan ${files.indexOf(file) + 1}/${files.length}`, s.name).open();
	box.createDiv({ cls: "mp-x3-imgcap", text: `${s.name} · irisan ${files.indexOf(file) + 1}/${files.length} · gambar kiri = sisi KANAN pasien (konvensi radiologi)` });
	box.createDiv({ cls: "mp-small mp-muted", text: `${info.artist} · ${info.lic} (Wikimedia Commons)` });
	void c;
}
const CTMODE: Mode = {
	id: "i:ct", cat: "citra", icon: "🩻", label: "CT/MRI berdampingan", desc: "Geser level potongan aksial: model 3D terpotong pada ketinggian yang sama dengan irisan CT asli di sebelahnya. Cocokkan struktur di CT dengan modelnya.",
	layers: ["1", "8", "5", "7"],
	enter(c) { c.setLayers(["1", "8", "5", "7", "4"]); applyCut(c); c.v.view("depan"); },
	exit(c) { c.v.setClip("none"); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🩻 CT berdampingan" });
		const lv = el.createDiv("mp-x3-chips");
		for (const [t, y] of LEVELS) { const b = lv.createEl("button", { cls: "mp-x3-chip", text: t }); b.onclick = () => { CT.y = y; r.value = String(y); applyCut(c); void showSlice(c, box); }; }
		const row = el.createDiv("mp-x3-row"); row.createSpan({ text: "Level" });
		const r = row.createEl("input", { type: "range", cls: "mp-x3-range", attr: { min: "0.8", max: "1.71", step: "0.004" } }); r.value = String(CT.y);
		let deb = 0; r.oninput = () => { CT.y = Number(r.value); applyCut(c); window.clearTimeout(deb); deb = window.setTimeout(() => void showSlice(c, box), 220); };
		const box = el.createDiv("mp-x3-ct");
		void showSlice(c, box);
		const r2 = el.createDiv("mp-x3-row");
		const fl = r2.createEl("label", { cls: "mp-x3-check" }); const cb = fl.createEl("input", { type: "checkbox" }); cb.checked = CT.flip; fl.appendText(" Balik urutan irisan");
		cb.onchange = () => { CT.flip = cb.checked; void showSlice(c, box); };
		const top = r2.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Lihat dari atas" }); top.onclick = () => c.v.view("atas");
		el.createDiv({ cls: "mp-small mp-muted", text: "CT normal domain publik (M. Häggström, Wikimedia Commons). Level dicocokkan secara perkiraan berdasarkan patokan tulang; proporsi tubuh model dan pasien CT berbeda." });
		el.createDiv({ cls: "mp-x3-ph", text: "MRI & CT lainnya" });
		imgThumbs(el, ["mri-otak", "ct-otak", "ct-toraks", "ct-abd", "ct-3d-toraks", "mri-lumbal", "mri-lutut"]);
	},
};
function applyCut(c: Ctx) {
	const t = (CT.y - 0) / 1.72; c.v.setClip("y", Math.max(0, Math.min(1, t)), false); c.v.requestRender(); // bagian atas dibuang → lihat penampang dari atas
}

// ================================================================ 2. RONTGEN
const RG = { region: "toraks" };
const REG: Record<string, { name: string; t: [number, number, number]; d: number; imgs: string[]; tips: string }> = {
	toraks: { name: "Toraks", t: [0, 1.3, 0], d: 0.9, imgs: ["cxr", "cxr-lat", "cxr-med", "cardiomegali", "pneumotoraks"], tips: "Baca foto toraks sistematis: identitas–proyeksi–kualitas (rotasi, inspirasi: 9–10 iga posterior, penetrasi), lalu ABCDE: Airway, Breathing (paru & pleura), Cardiac (CTR <0,5), Diafragma, Everything else (tulang, jaringan lunak, alat)." },
	panggul: { name: "Panggul", t: [0, 0.9, 0], d: 0.75, imgs: ["pelvis", "kolum-femur"], tips: "Periksa cincin panggul (garis Shenton), kolum femur, foramen obturator, simfisis, dan sendi sakroiliaka." },
	tangan: { name: "Tangan & pergelangan", t: [-0.27, 0.82, 0.03], d: 0.4, imgs: ["tangan", "colles"], tips: "Lihat garis karpal (arkus Gilula), skafoid, sudut radius distal (inklinasi radial ±22°, tilt volar ±11°)." },
	lutut: { name: "Lutut", t: [-0.08, 0.45, 0], d: 0.5, imgs: ["lutut-x"], tips: "Celah sendi medial-lateral, plato tibia, patela; efusi tampak di bursa suprapatelar pada foto lateral." },
	siku: { name: "Siku (anak)", t: [-0.21, 1.11, -0.02], d: 0.4, imgs: ["suprakondiler"], tips: "Garis humerus anterior harus melewati sepertiga tengah kapitulum; fat pad posterior selalu abnormal (curigai fraktur tersembunyi)." },
};
const RONTGEN: Mode = {
	id: "i:rontgen", cat: "citra", icon: "☢️", label: "Mode rontgen", desc: "Model 3D ditampilkan seperti foto rontgen (tulang terang, jaringan lunak samar). Ketuk bayangan untuk mengetahui strukturnya, lalu bandingkan dengan foto rontgen asli.",
	layers: ["1", "8", "5", "4", "9"],
	enter(c) { c.setLayers(["1", "8", "5", "4", "9", "3"]); c.v.setStyle("xray"); c.stage.addClass("is-xray"); frame(c); },
	exit(c) { c.v.setStyle("normal"); c.stage.removeClass("is-xray"); },
	pick(c, o) { if (o) { c.v.select(o); c.toast(`🦴 ${o ? (o.side ? o.base + (o.side === "r" ? " (kanan)" : " (kiri)") : o.base) : ""}`); c.select(o, false); } },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "☢️ Mode rontgen" });
		const ch = el.createDiv("mp-x3-chips");
		for (const [k, r] of Object.entries(REG)) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (RG.region === k ? " is-on" : ""), text: r.name }); b.onclick = () => { RG.region = k; frame(c); c.redraw(); }; }
		const r = REG[RG.region];
		el.createDiv({ cls: "mp-x3-klinis", text: "📖 " + r.tips });
		imgThumbs(el, r.imgs);
		el.createDiv({ cls: "mp-small mp-muted", text: "Pseudo-radiograf dibuat dari kepadatan relatif model 3D — bukan foto rontgen sungguhan." });
	},
};
function frame(c: Ctx) { const r = REG[RG.region]; c.v.setCam({ t: r.t, p: [r.t[0], r.t[1] + 0.02, r.t[2] + r.d] }); }

// ================================================================ 3. MATA & TELINGA
const MT = { organ: "mata" as "mata" | "telinga", img: "fundus" };
const EYE = ["Cornea", "Lens", "Iris", "Retina", "Sclera", "Vitreous body", "Anterior chamber of eyeball", "Zonular fibres", "Optic nerve (II)", "Lateral rectus muscle", "Medial rectus muscle", "Superior rectus muscle", "Inferior rectus muscle", "Superior oblique muscle", "Inferior oblique muscle", "Levator palpebrae superioris", "Lacrimal gland", "Lacrimal sac", "Nasolacrimal duct"];
const EAR = ["Tympanic membrane", "Malleus", "Incus", "Stapes", "Cochlea", "Vestibule", "Auditory tube", "Vestibulocochlear nerve (VIII)", "Facial nerve (VII)", "Chorda tympani"];
const FUNDUS: [string, string, string][] = [["fundus", "Normal", "Diskus optikus oranye-merah muda berbatas tegas, cup-to-disc ratio ≤0,3–0,5, arteri:vena ≈ 2:3, refleks makula/fovea di tengah."], ["papiledema", "Papiledema", "Diskus membengkak, batas kabur, cup hilang, vena melebar, perdarahan peripapil — tanda peningkatan TIK (tumor, IIH, trombosis sinus). Rujuk segera dan CT/MRI kepala."], ["retinopati-dm", "Retinopati diabetik", "Mikroaneurisma, perdarahan titik-bercak, eksudat keras, cotton wool spots (NPDR); neovaskularisasi pada PDR. Skrining funduskopi tahunan pada penderita diabetes."], ["retinopati-pro", "Retinopati proliferatif", "Pembuluh baru rapuh dan jaringan fibrosa di permukaan retina — risiko perdarahan vitreus dan ablasio traksional; perlu laser/anti-VEGF."]];
const OTO: [string, string, string][] = [["tm-normal", "Normal", "Membran abu-abu mutiara semitransparan; tampak manubrium maleus, umbo, dan refleks cahaya di kuadran anteroinferior; pars flaccida di atas."], ["oma", "Otitis media akut", "Membran merah, menonjol (bulging), refleks cahaya hilang, bisa tampak nanah di belakangnya. Terapi analgesik ± amoksisilin."], ["ome", "Otitis media efusi", "Cairan kekuningan/gelembung udara di belakang membran yang retraksi, tanpa tanda radang akut; menyebabkan tuli konduktif (perhatikan pada anak yang terlambat bicara)."], ["perforasi", "Perforasi + kolesteatoma", "Lubang pada membran timpani; massa putih seperti mutiara (kolesteatoma) dapat merusak tulang pendengaran — rujuk THT."]];
const MATA: Mode = {
	id: "i:mata", cat: "citra", icon: "👁️", label: "Mata & telinga (funduskopi, otoskopi)", desc: "Perbesaran struktur mata dan telinga di model 3D, ditambah tampilan simulasi funduskopi dan otoskopi dengan foto asli kondisi normal dan sakit.",
	layers: ["7", "1"],
	enter(c) { show(c); },
	exit(c) { c.v.setGlow([]); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "👁️ Mata & telinga" });
		const t = el.createDiv("mp-x3-tabs");
		for (const [k, l] of [["mata", "👁️ Mata · funduskopi"], ["telinga", "👂 Telinga · otoskopi"]] as const) { const b = t.createEl("button", { cls: "mp-x3-tab" + (MT.organ === k ? " is-on" : ""), text: l }); b.onclick = () => { MT.organ = k; MT.img = k === "mata" ? "fundus" : "tm-normal"; show(c); c.redraw(); }; }
		const list = MT.organ === "mata" ? FUNDUS : OTO;
		const scope = el.createDiv("mp-x3-scope" + (MT.organ === "telinga" ? " is-oto" : ""));
		const cap = el.createDiv("mp-x3-card");
		const draw = () => {
			scope.empty(); cap.empty();
			const cur = list.find((x) => x[0] === MT.img) ?? list[0];
			scope.createDiv({ cls: "mp-x3-imgph", text: "Memuat…" });
			void resolveImg(cur[0]).then((info) => { scope.empty(); if (!info) { scope.createDiv({ cls: "mp-x3-imgph", text: "Perlu internet sekali untuk memuat foto." }); return; } const img = scope.createEl("img", { attr: { src: srcOf(info), alt: cur[1] } }); img.onclick = () => new ImgModal(info, CAT[cur[0]]?.cap ?? cur[1], CAT[cur[0]]?.rp ?? cur[1]).open(); });
			cap.createEl("h3", { cls: "mp-x3-name", text: cur[1] }); cap.createDiv({ cls: "mp-x3-desc", text: cur[2] });
			const b = cap.createEl("button", { cls: "mp-x3-srcb", text: "🩻 Kasus di Radiopaedia" }); b.onclick = () => openUrl(radiopaedia(CAT[cur[0]]?.rp ?? cur[1]));
		};
		const ch = el.createDiv("mp-x3-chips"); el.insertBefore(ch, scope);
		for (const [id, nm] of list) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (MT.img === id ? " is-on" : ""), text: nm }); b.onclick = () => { MT.img = id; ch.querySelectorAll(".mp-x3-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; }
		draw();
		const howto = el.createDiv("mp-x3-klinis");
		howto.createDiv({ cls: "mp-x3-kh", text: MT.organ === "mata" ? "🔦 Cara funduskopi langsung" : "🔦 Cara otoskopi" });
		howto.setText(MT.organ === "mata" ? "Ruangan redup; mata kanan pemeriksa untuk mata kanan pasien. Mulai dari ±30 cm dengan lensa 0 untuk melihat refleks merah (red reflex), mendekat ke 2–3 cm sedikit dari temporal, ikuti pembuluh ke diskus optikus, nilai diskus–pembuluh–makula (minta pasien melihat cahaya)." : "Tarik daun telinga ke atas-belakang (dewasa) atau ke bawah-belakang (anak) untuk meluruskan liang telinga; pegang otoskop seperti pena dengan tumpuan jari di pipi; nilai liang telinga lalu membran timpani: warna, posisi (retraksi/bulging), refleks cahaya, perforasi, dan gerakan (otoskopi pneumatik).");
	},
};
function show(c: Ctx) {
	const bases = MT.organ === "mata" ? EYE : EAR; const os = findAll(objects(), bases, "r");
	c.setLayers(["7", "1", "4"]); c.v.setOpacity("1", 0.25); c.v.setOpacity("4", 0.4);
	c.v.show(os); c.v.setGlow([]); c.v.select(null, os.map((o) => o.i));
	const core = os.filter((o) => (MT.organ === "mata" ? ["Cornea", "Lens", "Retina", "Sclera"] : ["Tympanic membrane", "Cochlea", "Malleus"]).includes(o.base));
	c.v.focus(core.length ? core : os);
}

export function registerCitra3() { for (const m of [CTMODE, RONTGEN, MATA]) regMode(m); }
