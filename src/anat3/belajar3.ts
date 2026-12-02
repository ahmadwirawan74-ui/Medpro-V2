/**
 * MedPro 3.0 — belajar: tur terpandu per regio dengan narasi suara bahasa Indonesia, mode edukasi pasien
 * (bahasa awam, siap dibagikan sebagai gambar), dan mode AR (kamera/WebXR bila perangkat mendukung).
 */
import { objects } from "../anat3d-store";
import { Ctx, findAll, Mode, regMode } from "./ctx";
import { exportImage } from "./tools";

// ================================================================ narasi
function speak(t: string, onEnd?: () => void): boolean {
	const ss = window.speechSynthesis; if (!ss) return false;
	ss.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "id-ID"; u.rate = TR.rate;
	const v = ss.getVoices().find((x) => /^id|ind/i.test(x.lang)); if (v) u.voice = v;
	if (onEnd) u.onend = onEnd; ss.speak(u); return true;
}
const stopSpeak = () => window.speechSynthesis?.cancel();

// ================================================================ 1. TUR TERPANDU
interface Step { t: string; s: string; glow: string[]; layers: string[]; side?: "l" | "r"; fade?: string[] }
interface Tour { id: string; name: string; steps: Step[] }
const TOURS: Tour[] = [
	{ id: "jantung", name: "🫀 Jantung", steps: [
		{ t: "Posisi jantung", s: "Jantung terletak di mediastinum tengah, di belakang sternum, dua pertiganya berada di sisi kiri garis tengah. Apeksnya menunjuk ke kiri bawah, setinggi sela iga kelima.", glow: ["Right atrium", "Left atrium", "Right ventricle", "Left ventricle"], layers: ["5", "1"] },
		{ t: "Sisi kanan", s: "Atrium kanan menerima darah dari vena kava superior dan inferior. Darah lalu melewati katup trikuspid menuju ventrikel kanan yang memompa ke paru.", glow: ["Right atrium", "Right ventricle", "Superior vena cava", "Inferior vena cava (thoracic part)"], layers: ["5"] },
		{ t: "Sirkulasi paru", s: "Dari ventrikel kanan, darah keluar melalui katup pulmonal ke trunkus pulmonalis, bercabang ke arteri pulmonalis kanan dan kiri untuk mengambil oksigen.", glow: ["Pulmonary trunk", "Right pulmonary artery", "Left pulmonary artery"], layers: ["5"] },
		{ t: "Sisi kiri", s: "Darah kaya oksigen kembali melalui empat vena pulmonalis ke atrium kiri, melewati katup mitral, lalu dipompa ventrikel kiri yang berdinding paling tebal.", glow: ["Left atrium", "Left ventricle", "Right superior pulmonary vein", "Left superior pulmonary vein"], layers: ["5"] },
		{ t: "Aorta", s: "Ventrikel kiri memompa darah melalui katup aorta ke aorta asendens, arkus aorta dengan tiga cabangnya, lalu aorta desendens ke seluruh tubuh.", glow: ["Ascending aorta", "Aortic arch", "Brachiocephalic trunk", "Left common carotid artery", "Left subclavian artery", "Thoracic aorta"], layers: ["5"] },
		{ t: "Arteri koroner", s: "Otot jantung mendapat darah dari arteri koronaria kanan dan kiri. Arteri koronaria kiri bercabang menjadi LAD dan sirkumfleksa. Sumbatan arteri inilah yang menyebabkan serangan jantung.", glow: ["Right coronary artery", "Left coronary artery", "Anterior interventricular artery", "Circumflex artery of heart"], layers: ["5"] },
	] },
	{ id: "pleksus", name: "💪 Pleksus brakialis & lengan", steps: [
		{ t: "Asal pleksus", s: "Pleksus brakialis berasal dari radiks saraf servikal lima sampai torakal satu, keluar di antara otot skalenus anterior dan medius.", glow: ["Roots of brachial plexus", "Superior trunk of brachial plexus", "Middle trunk of brachial plexus", "Inferior trunk of brachial plexus"], layers: ["7", "1"], side: "r" },
		{ t: "Saraf muskulokutaneus", s: "Saraf muskulokutaneus menembus otot korakobrakialis dan mempersarafi otot fleksor lengan atas, yaitu biseps dan brakialis.", glow: ["Musculocutaneous nerve"], layers: ["7", "1"], side: "r" },
		{ t: "Saraf medianus", s: "Saraf medianus berjalan bersama arteri brakialis, melewati fossa kubiti, lalu masuk terowongan karpal. Penekanannya di pergelangan menyebabkan sindrom terowongan karpal.", glow: ["Median nerve", "Anterior interosseous nerve of forearm"], layers: ["7", "1"], side: "r" },
		{ t: "Saraf ulnaris", s: "Saraf ulnaris lewat di belakang epikondilus medial, bagian yang kita sebut tulang lucu, lalu ke tangan melalui kanal Guyon. Lesinya menyebabkan tangan seperti cakar.", glow: ["Ulnar nerve"], layers: ["7", "1"], side: "r" },
		{ t: "Saraf radialis", s: "Saraf radialis melingkari humerus di sulkus spiralis dan mempersarafi semua otot ekstensor. Fraktur batang humerus dapat menyebabkan wrist drop.", glow: ["Radial nerve", "Deep branch of radial nerve", "Superficial branch of radial nerve"], layers: ["7", "1"], side: "r" },
		{ t: "Saraf aksilaris", s: "Saraf aksilaris melingkari leher bedah humerus dan mempersarafi otot deltoid. Selalu periksa sensasi bahu sebelum dan sesudah reposisi dislokasi bahu.", glow: ["Axillary nerve"], layers: ["7", "1"], side: "r" },
	] },
	{ id: "abdomen", name: "🫃 Organ perut", steps: [
		{ t: "Hati & kandung empedu", s: "Hati adalah organ padat terbesar di kuadran kanan atas, terlindung iga. Kandung empedu menempel di permukaan bawahnya dan menyimpan empedu.", glow: ["Liver", "Gallbladder", "Bile duct"], layers: ["8", "1"] },
		{ t: "Lambung & limpa", s: "Lambung berada di kuadran kiri atas dan epigastrium. Limpa terletak di belakang-kiri lambung, di bawah iga sembilan sampai sebelas.", glow: ["Stomach", "Spleen"], layers: ["8", "6", "1"] },
		{ t: "Pankreas & duodenum", s: "Pankreas terletak di belakang lambung setinggi vertebra lumbal satu dan dua. Kepalanya dikelilingi duodenum yang berbentuk huruf C.", glow: ["Pancreas", "Duodenum"], layers: ["8"] },
		{ t: "Usus halus & besar", s: "Usus halus mengisi bagian tengah perut. Usus besar membingkainya: kolon asendens di kanan, transversum melintang, desendens di kiri, lalu sigmoid.", glow: ["Jejunum", "Ascending colon", "Transverse colon", "Descending colon", "Sigmoid colon"], layers: ["8"] },
		{ t: "Apendiks", s: "Apendiks melekat pada sekum di kanan bawah. Titik McBurney, sepertiga lateral garis dari spina iliaka anterior superior ke pusar, adalah patokan nyeri apendisitis.", glow: ["Vermiform appendix"], layers: ["8", "1"] },
		{ t: "Ginjal", s: "Ginjal terletak di retroperitoneum setinggi torakal dua belas sampai lumbal tiga, ginjal kanan sedikit lebih rendah karena terdorong hati.", glow: ["Kidney", "Ureter", "Urinary bladder"], layers: ["8", "5", "1"] },
	] },
	{ id: "otak", name: "🧠 Otak", steps: [
		{ t: "Lobus frontal", s: "Lobus frontal mengatur gerakan, perencanaan, dan kepribadian. Girus presentral adalah korteks motorik primer. Area Broca untuk berbicara ada di girus frontal inferior kiri.", glow: ["Precentral gyrus", "Superior frontal gyrus", "Middle frontal gyrus", "Opercular part of inferior frontal gyrus", "Triangular part of inferior frontal gyrus"], layers: ["7"] },
		{ t: "Lobus parietal", s: "Lobus parietal menerima rasa raba dan posisi di girus postsentral, serta mengolah orientasi ruang.", glow: ["Postcentral gyrus", "Superior parietal lobule", "Supramarginal gyrus", "Angular gyrus"], layers: ["7"] },
		{ t: "Lobus temporal", s: "Lobus temporal berisi korteks pendengaran dan area Wernicke untuk memahami bahasa. Di bagian dalamnya terdapat hipokampus untuk ingatan.", glow: ["Superior temporal gyrus (Lateral part)", "Middle temporal gyrus", "Inferior temporal gyrus", "Hippocampus"], layers: ["7"] },
		{ t: "Lobus oksipital", s: "Lobus oksipital adalah pusat penglihatan, terutama di sekitar sulkus kalkarina.", glow: ["Cuneus", "Lingual gyrus", "Calcarine sulcus"], layers: ["7"] },
		{ t: "Serebelum & batang otak", s: "Serebelum mengatur koordinasi dan keseimbangan. Batang otak, terdiri atas mesensefalon, pons, dan medula oblongata, mengatur napas, jantung, dan kesadaran.", glow: ["Midbrain", "Pons", "Medulla oblongata", "Tonsil of cerebellum"], layers: ["7"] },
	] },
	{ id: "tungkai", name: "🦵 Tungkai bawah", steps: [
		{ t: "Segitiga femoral", s: "Di lipat paha terdapat segitiga femoral. Dari lateral ke medial: saraf femoralis, arteri femoralis, dan vena femoralis.", glow: ["Femoral nerve", "Femoral artery", "Femoral vein", "Inguinal ligament"], layers: ["7", "5", "1"], side: "r" },
		{ t: "Paha depan", s: "Otot kuadriseps — rektus femoris dan tiga vastus — meluruskan lutut dan dipersarafi saraf femoralis.", glow: ["Rectus femoris muscle", "Vastus lateralis muscle", "Vastus medialis muscle", "Vastus intermedius muscle"], layers: ["4", "1"], side: "r" },
		{ t: "Saraf iskiadikus", s: "Saraf iskiadikus, saraf terbesar tubuh, keluar di bawah otot piriformis dan turun di paha belakang, lalu bercabang menjadi saraf tibialis dan peroneus komunis.", glow: ["Sciatic nerve", "Tibial nerve", "Common fibular nerve"], layers: ["7", "1"], side: "r" },
		{ t: "Lutut", s: "Sendi lutut distabilkan ligamen krusiatum anterior dan posterior serta ligamen kolateral, dengan meniskus sebagai bantalan.", glow: ["Anterior cruciate ligament", "Posterior cruciate ligament", "Medial meniscus", "Lateral meniscus", "Fibular collateral ligament"], layers: ["3", "1"], side: "r" },
		{ t: "Betis & pergelangan kaki", s: "Otot gastroknemius dan soleus menyatu menjadi tendon Achilles untuk berjinjit. Di pergelangan kaki, ligamen talofibular anterior paling sering robek saat keseleo.", glow: ["Medial head of gastrocnemius", "Lateral head of gastrocnemius", "Soleus muscle", "Calcaneal tendon", "Anterior talofibular ligament"], layers: ["4", "3", "1"], side: "r" },
	] },
];
const TR = { sel: "jantung", i: 0, voice: true, auto: true, rate: 1, playing: false };
function tourGo(c: Ctx) {
	const t = TOURS.find((x) => x.id === TR.sel)!; const s = t.steps[TR.i]; if (!s) { TR.playing = false; c.redraw(); return; }
	c.setLayers(s.layers); const os = findAll(objects(), s.glow, s.side); c.v.show(os); c.v.setGlow(os, 0x22d3ee); c.v.select(null, os.map((o) => o.i)); if (os.length) c.v.focus(os);
	c.redraw();
	if (TR.playing && TR.voice) { const ok = speak(`${s.t}. ${s.s}`, () => { if (TR.playing && TR.auto) { TR.i++; if (TR.i < t.steps.length) tourGo(c); else { TR.playing = false; c.redraw(); } } }); if (!ok) c.toast("Narasi suara tidak didukung perangkat ini"); }
	else if (TR.playing && TR.auto) window.setTimeout(() => { if (TR.playing) { TR.i++; tourGo(c); } }, 6500);
}
const TUR: Mode = {
	id: "b:tur", cat: "belajar", icon: "🎧", label: "Tur terpandu (narasi suara)", desc: "Belajar santai: kamera bergerak sendiri dari struktur ke struktur, disertai narasi suara bahasa Indonesia.",
	enter(c) { TR.i = 0; TR.playing = false; tourGo(c); },
	exit(c) { TR.playing = false; stopSpeak(); c.v.setGlow([]); c.v.select(null); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🎧 Tur terpandu" });
		const ch = el.createDiv("mp-x3-chips");
		for (const t of TOURS) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (TR.sel === t.id ? " is-on" : ""), text: t.name }); b.onclick = () => { stopSpeak(); TR.sel = t.id; TR.i = 0; TR.playing = false; tourGo(c); }; }
		const t = TOURS.find((x) => x.id === TR.sel)!; const s = t.steps[Math.min(TR.i, t.steps.length - 1)];
		const card = el.createDiv("mp-x3-card"); card.createDiv({ cls: "mp-x3-qmeta", text: `Langkah ${Math.min(TR.i + 1, t.steps.length)} dari ${t.steps.length}` });
		card.createEl("h3", { cls: "mp-x3-name", text: s.t }); card.createDiv({ cls: "mp-x3-desc mp-x3-tourtext", text: s.s });
		const r = el.createDiv("mp-x3-row");
		const pv = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "◀" }); pv.onclick = () => { stopSpeak(); TR.i = Math.max(0, TR.i - 1); tourGo(c); };
		const pl = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: TR.playing ? "⏸ Jeda" : "▶ Putar tur" }); pl.onclick = () => { TR.playing = !TR.playing; if (!TR.playing) stopSpeak(); if (TR.i >= t.steps.length) TR.i = 0; tourGo(c); };
		const nx = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "▶" }); nx.onclick = () => { stopSpeak(); TR.i = Math.min(t.steps.length - 1, TR.i + 1); tourGo(c); };
		const r2 = el.createDiv("mp-x3-row");
		const vc = r2.createEl("label", { cls: "mp-x3-check" }); const cb = vc.createEl("input", { type: "checkbox" }); cb.checked = TR.voice; vc.appendText(" Narasi suara"); cb.onchange = () => { TR.voice = cb.checked; if (!cb.checked) stopSpeak(); };
		const sp = r2.createEl("select", { cls: "dropdown" }); for (const v of [0.8, 1, 1.2, 1.4]) sp.createEl("option", { value: String(v), text: `${v}×` }); sp.value = String(TR.rate); sp.onchange = () => (TR.rate = Number(sp.value));
		el.createDiv({ cls: "mp-small mp-muted", text: "Narasi memakai suara bahasa Indonesia bawaan perangkat (bila tersedia)." });
	},
};

// ================================================================ 2. EDUKASI PASIEN
interface Edu { id: string; name: string; glow: string[]; layers: string[]; text: string[]; side?: "l" | "r" }
const EDU: Edu[] = [
	{ id: "empedu", name: "Batu empedu", glow: ["Gallbladder", "Bile duct", "Liver"], layers: ["8", "1"], text: ["Kantong empedu adalah kantong kecil di bawah hati yang menyimpan cairan empedu untuk mencerna lemak.", "Batu bisa terbentuk di dalamnya. Bila menyumbat saluran, timbul nyeri perut kanan atas, terutama setelah makan berlemak.", "Bila sering kambuh atau terjadi radang, dokter biasanya menyarankan operasi pengangkatan kantong empedu (laparoskopi). Hidup tetap normal tanpa kantong empedu."] },
	{ id: "apendiks", name: "Radang usus buntu", glow: ["Vermiform appendix", "Ascending colon"], layers: ["8"], text: ["Usus buntu adalah tonjolan kecil seperti jari di ujung usus besar, di perut kanan bawah.", "Bila tersumbat, usus buntu meradang dan bengkak. Nyeri biasanya mulai di sekitar pusar lalu pindah ke kanan bawah, disertai demam dan mual.", "Pengobatannya umumnya operasi. Jangan ditunda karena usus buntu bisa pecah dan menyebabkan infeksi di seluruh perut."] },
	{ id: "jantung", name: "Serangan jantung", glow: ["Right coronary artery", "Left coronary artery", "Anterior interventricular artery", "Left ventricle"], layers: ["5"], text: ["Otot jantung mendapat darah dari pembuluh kecil di permukaannya yang disebut pembuluh koroner.", "Bila pembuluh ini tersumbat lemak dan gumpalan darah, otot jantung kekurangan oksigen: nyeri dada seperti ditindih, menjalar ke lengan kiri atau rahang, berkeringat dingin.", "Ini keadaan darurat — segera ke IGD. Makin cepat pembuluh dibuka (obat atau pemasangan ring), makin banyak otot jantung yang selamat."] },
	{ id: "stroke", name: "Stroke", glow: ["Internal carotid artery", "Middle cerebral artery (M1-segment)", "Precentral gyrus"], layers: ["5", "7"], text: ["Otak mendapat darah dari pembuluh di leher dan di dalam kepala.", "Stroke terjadi bila pembuluh otak tersumbat atau pecah, sehingga bagian otak berhenti bekerja: wajah mencong, lengan/tungkai lemah sebelah, bicara pelo.", "Ingat SeGeRa Ke RS: Senyum tidak simetris, Gerak lemah sesisi, bicaRa pelo, Kebas, Rabun — segera ke rumah sakit. Waktu sangat menentukan."] },
	{ id: "ginjal", name: "Batu ginjal", glow: ["Kidney", "Renal pelvis", "Ureter", "Urinary bladder"], layers: ["8", "1"], text: ["Ginjal menyaring darah dan membuat urin, yang mengalir lewat saluran (ureter) ke kandung kemih.", "Batu dapat terbentuk di ginjal dan tersangkut di ureter, menimbulkan nyeri pinggang hebat yang menjalar ke perut bawah, kadang kencing berdarah.", "Minum air cukup (urin bening) membantu batu kecil keluar dan mencegah kambuh. Batu besar mungkin perlu dipecah atau diangkat."] },
	{ id: "hernia", name: "Turun berok (hernia)", glow: ["Inguinal ligament", "External abdominal oblique muscle"], layers: ["4", "1"], side: "r", text: ["Dinding perut bagian bawah memiliki celah alami di lipat paha.", "Bila dinding lemah, usus dapat menonjol keluar membentuk benjolan yang hilang saat berbaring.", "Benjolan yang tidak bisa masuk, nyeri, disertai muntah adalah keadaan darurat. Hernia diperbaiki dengan operasi."] },
	{ id: "hnp", name: "Saraf kejepit (HNP)", glow: ["Intervertebral disc L4-L5", "Intervertebral disc L5-S1", "Nucleus pulposus L4-L5", "Nucleus pulposus L5-S1", "Cauda equina"], layers: ["1", "3", "7"], text: ["Di antara ruas tulang belakang terdapat bantalan (diskus) seperti kue berisi jeli.", "Bila bantalan robek, isinya menonjol dan menekan saraf, sehingga nyeri pinggang menjalar ke tungkai disertai kesemutan.", "Sebagian besar membaik dengan obat dan fisioterapi. Segera ke dokter bila tungkai sangat lemah atau sulit menahan BAK/BAB."] },
	{ id: "cts", name: "Kesemutan tangan (CTS)", glow: ["Median nerve", "Flexor retinaculum of wrist"], layers: ["7", "4", "1"], side: "r", text: ["Di pergelangan tangan ada terowongan sempit tempat lewatnya saraf ke ibu jari sampai jari manis.", "Bila terowongan menyempit (pekerjaan berulang, hamil, diabetes), saraf tertekan: kesemutan dan baal terutama malam hari.", "Istirahatkan tangan, pakai bidai malam hari, dan periksa ke dokter. Bila berat, operasi kecil dapat membebaskan saraf."] },
	{ id: "maag", name: "Sakit maag", glow: ["Stomach", "Duodenum", "Oesophagus"], layers: ["8", "1"], text: ["Lambung menghasilkan asam kuat untuk mencerna makanan, dan dindingnya punya lapisan pelindung.", "Bila pelindung rusak (kuman H. pylori, obat antinyeri, stres) timbul nyeri ulu hati, kembung, mual.", "Makan teratur porsi kecil, hindari obat antinyeri tanpa resep. BAB hitam atau muntah darah adalah tanda bahaya — segera ke IGD."] },
	{ id: "patah", name: "Patah tulang pergelangan", glow: ["Radius", "Ulna"], layers: ["1"], side: "r", text: ["Lengan bawah memiliki dua tulang: radius (sisi ibu jari) dan ulna (sisi kelingking).", "Jatuh bertumpu tangan sering mematahkan ujung radius dekat pergelangan sehingga bentuknya bengkok seperti garpu.", "Tulang perlu diluruskan lalu digips 4–6 minggu. Gerakkan jari-jari selama digips dan segera kontrol bila jari bengkak, biru, atau sangat nyeri."] },
];
const ED = { sel: "empedu" };
const EDUMODE: Mode = {
	id: "b:edu", cat: "belajar", icon: "🗣️", label: "Edukasi pasien", desc: "Tampilan sederhana dengan bahasa awam untuk menjelaskan penyakit kepada pasien dan keluarga — bisa disimpan sebagai gambar untuk dibagikan.",
	enter(c) { c.stage.addClass("is-edu"); eduGo(c); },
	exit(c) { c.stage.removeClass("is-edu"); c.v.setGlow([]); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🗣️ Edukasi pasien" });
		const ch = el.createDiv("mp-x3-chips");
		for (const e of EDU) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (ED.sel === e.id ? " is-on" : ""), text: e.name }); b.onclick = () => { ED.sel = e.id; eduGo(c); c.redraw(); }; }
		const e = EDU.find((x) => x.id === ED.sel)!;
		const card = el.createDiv("mp-x3-card mp-x3-edu"); card.createEl("h3", { cls: "mp-x3-name", text: e.name });
		e.text.forEach((t, i) => card.createDiv({ cls: "mp-x3-edup", text: `${i + 1}. ${t}` }));
		const r = el.createDiv("mp-x3-row");
		const sp = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "🔊 Bacakan" }); sp.onclick = () => { if (!speak(`${e.name}. ${e.text.join(" ")}`)) c.toast("Suara tidak didukung"); };
		const ex = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "🖼️ Simpan gambar untuk dibagikan" }); ex.onclick = () => void exportImage(c, `Edukasi: ${e.name}`, true);
	},
};
function eduGo(c: Ctx) { const e = EDU.find((x) => x.id === ED.sel)!; c.setLayers(e.layers); const os = findAll(objects(), e.glow, e.side); c.v.show(os); c.v.select(null, os.map((o) => o.i)); c.v.setGlow(os, 0xf97316); if (os.length) c.v.focus(os); c.v.labelOn = true; }

// ================================================================ 3. AR
const AR = { on: false, stream: null as MediaStream | null };
function arStop(c: Ctx) { AR.stream?.getTracks().forEach((t) => t.stop()); AR.stream = null; AR.on = false; c.stage.querySelector(".mp-x3-arvid")?.remove(); c.stage.removeClass("is-ar"); }
const ARMODE: Mode = {
	id: "b:ar", cat: "belajar", icon: "📱", label: "Mode AR (kamera)", desc: "Tampilkan model 3D di atas gambar kamera, seolah-olah model berada di meja atau di depan tubuh. Putar dan perbesar seperti biasa.",
	exit(c) { arStop(c); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "📱 Mode AR" });
		el.createDiv({ cls: "mp-small mp-muted", text: "Memakai kamera belakang sebagai latar. Bila Obsidian di perangkat ini tidak diberi izin kamera, mode ini tidak bisa berjalan (tampilan 3D biasa tetap bisa dipakai)." });
		const b = el.createEl("button", { cls: "mp-btn mp-btn-primary", text: AR.on ? "⏹ Matikan kamera" : "📷 Nyalakan kamera" });
		b.onclick = async () => {
			if (AR.on) { arStop(c); c.redraw(); return; }
			try {
				const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
				AR.stream = st; AR.on = true;
				const vid = createEl("video", { cls: "mp-x3-arvid", attr: { autoplay: "", playsinline: "", muted: "" } }); vid.muted = true; vid.srcObject = st;
				c.stage.prepend(vid); c.stage.addClass("is-ar"); void vid.play();
				c.toast("Kamera aktif — geser untuk memutar model, cubit untuk memperbesar");
			} catch (e) { c.toast("Kamera tidak bisa diakses: " + (e as Error).message); }
			c.redraw();
		};
		const xr = (navigator as Navigator & { xr?: { isSessionSupported(m: string): Promise<boolean> } }).xr;
		const st = el.createDiv({ cls: "mp-small mp-muted", text: "Memeriksa dukungan WebXR…" });
		if (xr) void xr.isSessionSupported("immersive-ar").then((ok) => st.setText(ok ? "Perangkat mendukung WebXR immersive-ar (penempatan pada permukaan nyata tersedia di browser yang mendukung)." : "WebXR AR tidak tersedia di aplikasi ini — memakai mode kamera.")).catch(() => st.setText("WebXR tidak tersedia — memakai mode kamera."));
		else st.setText("WebXR tidak tersedia di aplikasi ini — memakai mode kamera.");
	},
};

export function registerBelajar3() { for (const m of [TUR, EDUMODE, ARMODE]) regMode(m); }
