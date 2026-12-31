/**
 * MedPro 2.5 — Atlas patofisiologi (mindmap semua penyakit + latihan menyusun alur mekanisme)
 * dan Mekanisme tanda klinis (indeks "mengapa tanda ini muncul" + temuan EKG).
 * Ditulis ulang dengan bahasa sendiri; rujukan: Mechanisms of Clinical Signs 2e, Porth's Essentials of Pathophysiology 5e,
 * Huppert's Notes, ECG Interpretation: From Pathophysiology to Clinical Application. Tidak ada teks/gambar buku yang disalin.
 */
import type { HubView } from "./hub-view";
import { card, empty, note, pageHead, seg, tabs, text } from "./kit";
import { DISEASES, Disease } from "./med-dis";
import { med } from "./medis";
import { openDisease } from "./medis3";
import { patoMap } from "./dz-pato";
import { bookJump } from "./dz-book";
import { renderPatoMap } from "./dz-mindmap";
import { ambilTab } from "./f9/galeri";
import { renderMesin } from "./f9/mesin";

const SYS: [string, string][] = [["", "Semua"], ["respirasi", "🫁 Respirasi"], ["kardio", "❤️ Kardio"], ["gi", "🍽️ Cerna"], ["hemato", "🩸 Hemato-imun"], ["endokrin", "🧪 Endokrin"], ["ginjal", "🫘 Ginjal"], ["saraf", "🧠 Saraf"], ["psikiatri", "💭 Psikiatri"], ["indra", "👁️ Indra"], ["kulit", "🧴 Kulit"], ["reproduksi", "🤰 Reproduksi"], ["muskulo", "🦴 Muskulo"], ["forensik", "⚖️ Forensik"]];
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
interface PS { tab: string; sys: string; q: string; open: string; quiz: { id: string; order: number[]; picked: number[]; score: number; done: number } | null; best: number }
const st = (hub: HubView): PS => { const m = med(hub.plugin) as unknown as { patoAtlas?: PS }; m.patoAtlas = { tab: "atlas", sys: "", q: "", open: "", quiz: null, best: 0, ...(m.patoAtlas ?? {}) }; return m.patoAtlas; };

export function renderPatoAtlas(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = st(hub), dari = ambilTab(hub, "mpato"); if (dari) s.tab = dari.split("#")[0];
	pageHead(el, { icon: "network", title: "Atlas patofisiologi", sub: `Mindmap mekanisme ${DISEASES.length} penyakit: pemicu → mekanisme → mengapa gejala muncul → komplikasi → sasaran terapi`, color: "#7c3aed" });
	tabs(el, [{ id: "atlas", label: "Atlas mindmap", icon: "network" }, { id: "mesin", label: "Mesin mekanisme", icon: "workflow" }, { id: "latih", label: "Latihan alur", icon: "list-ordered" }], s.tab, (v) => { s.tab = v; hub.plugin.requestSave(); hub.renderPage(); });
	if (s.tab === "latih") return latihan(hub, el, s);
	if (s.tab === "mesin") { renderMesin(hub, el.createDiv(), dari?.split("#")[1]); return; }
	const f = card(el, { title: "Cari penyakit", icon: "search" });
	text(f, "", s.q, (v) => { s.q = v; draw(); }, { ph: "mis. dengue, preeklamsia, gagal jantung…" });
	const chips = f.createDiv("mp-pa-sys");
	for (const [id, lab] of SYS) { const b = chips.createEl("button", { cls: "mp-pa-chip" + (s.sys === id ? " is-on" : ""), text: lab }); b.onclick = () => { s.sys = id; hub.plugin.requestSave(); hub.renderPage(); }; }
	const view = el.createDiv();
	const list = el.createDiv();
	const showOne = (d: Disease) => {
		view.empty();
		const c = card(view, { title: d.name, icon: "network", sub: d.en ?? "" });
		const bar = c.createDiv("mp-k-row");
		const b1 = bar.createEl("button", { cls: "mp-pm-btn", text: "📖 Buka materi lengkap" }); b1.onclick = () => openDisease(hub, d.id, "ringkas");
		const b2 = bar.createEl("button", { cls: "mp-pm-btn", text: "🧩 Latih alur ini" }); b2.onclick = () => { s.tab = "latih"; s.quiz = newQuiz(d); hub.renderPage(); };
		const b3 = bar.createEl("button", { cls: "mp-pm-btn", text: "✕ Tutup" }); b3.onclick = () => { s.open = ""; view.empty(); };
		renderPatoMap(hub, c, d, (ch) => { bookJump(ch, d.id); openDisease(hub, d.id, "buku"); });
		view.scrollIntoView({ block: "start" });
	};
	const draw = () => {
		list.empty(); const q = norm(s.q);
		const xs = DISEASES.filter((d) => (!s.sys || d.sys === s.sys) && (!q || norm(d.name + " " + (d.en ?? "") + " " + d.id).includes(q)));
		if (!xs.length) { empty(list, "search-x", "Tidak ditemukan", "Ubah kata kunci atau sistem."); return; }
		const c = card(list, { title: `${xs.length} penyakit`, icon: "list" });
		const g = c.createDiv("mp-pa-grid");
		for (const d of xs.slice(0, 400)) {
			const p = patoMap(d);
			const r = g.createDiv("mp-pa-item");
			r.createDiv({ cls: "mp-pa-nm", text: d.name });
			r.createDiv({ cls: "mp-pa-sub", text: `${p.m.length} langkah · ${p.g.length} tanda · ${p.k.length} komplikasi` });
			r.onclick = () => { s.open = d.id; hub.plugin.requestSave(); showOne(d); };
		}
		if (xs.length > 400) c.createDiv({ cls: "mp-k-muted", text: "Persempit pencarian untuk melihat sisanya." });
	};
	draw();
	const o = DISEASES.find((d) => d.id === s.open); if (o) showOne(o);
}

function shuffle<T>(a: T[]): T[] { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function newQuiz(d?: Disease) {
	const pool = DISEASES.filter((x) => patoMap(x).m.length >= 4);
	const dz = d && patoMap(d).m.length >= 3 ? d : pool[Math.floor(Math.random() * pool.length)];
	const n = patoMap(dz).m.length; let order = shuffle([...Array(n).keys()]); if (order.every((v, i) => v === i)) order = order.reverse();
	return { id: dz.id, order, picked: [] as number[], score: 0, done: 0 };
}
function latihan(hub: HubView, el: HTMLElement, s: PS) {
	s.quiz ??= newQuiz();
	const q = s.quiz; const d = DISEASES.find((x) => x.id === q.id)!; const steps = patoMap(d).m;
	const c = card(el, { title: `Susun alur patofisiologi: ${d.name}`, icon: "list-ordered", sub: "Ketuk langkah mekanisme sesuai urutan dari pemicu sampai manifestasi. Salah urutan = langkah kembali." });
	const done = q.picked.length === steps.length;
	const ans = c.createDiv("mp-pa-ans");
	q.picked.forEach((i, k) => { const r = ans.createDiv("mp-pa-ok"); r.createSpan({ cls: "mp-pm-n", text: String(k + 1) }); r.createSpan({ text: steps[i] }); });
	if (!done) {
		const pool = c.createDiv("mp-pa-pool");
		for (const i of q.order) {
			if (q.picked.includes(i)) continue;
			const b = pool.createEl("button", { cls: "mp-pa-opt", text: steps[i] });
			b.onclick = () => {
				if (i === q.picked.length) { q.picked.push(i); if (q.picked.length === steps.length) { q.done++; q.score++; s.best = Math.max(s.best, q.score); } }
				else { b.addClass("is-bad"); q.score = 0; window.setTimeout(() => b.removeClass("is-bad"), 500); return; }
				hub.plugin.requestSave(); hub.renderPage();
			};
		}
	} else {
		c.createDiv({ cls: "mp-pa-win", text: `✅ Benar! Rangkaian berturut-turut: ${q.score} · rekor ${s.best}` });
		const g = c.createDiv("mp-pm-grid");
		for (const [sg, why] of patoMap(d).g.slice(0, 6)) { const k = g.createDiv("mp-pm-card"); k.style.setProperty("--pm", "#7c3aed"); k.createDiv({ cls: "mp-pm-ct", text: sg }); if (why) k.createDiv({ cls: "mp-pm-cw", text: why }); }
	}
	const r = el.createDiv("mp-k-row");
	const nx = r.createEl("button", { cls: "mod-cta", text: done ? "Penyakit berikutnya ›" : "Lewati ›" }); nx.onclick = () => { const sc = q.score; s.quiz = newQuiz(); s.quiz.score = done ? sc : 0; hub.plugin.requestSave(); hub.renderPage(); };
	const op = r.createEl("button", { text: "📖 Buka materi" }); op.onclick = () => openDisease(hub, d.id, "pato");
	note(el, "Latihan ini memakai rantai mekanisme dari mindmap patofisiologi tiap penyakit — cocok untuk persiapan UKMPPD/OSCE dan memahami 'mengapa', bukan sekadar menghafal.", "slate");
}

// ------------------------------------------------------------------ Mekanisme tanda klinis
/** [tanda, kategori, mekanisme, penyebab tersering] — ditulis ulang dengan bahasa sendiri. */
const TANDA: [string, string, string, string][] = [
	["Sianosis sentral", "Umum", "Hemoglobin tereduksi lebih dari ±5 g/dL di darah arteri memberi warna kebiruan pada lidah dan bibir; tidak tampak bila anemia berat.", "Penyakit paru berat, pirau kanan-kiri (PJB sianotik), methemoglobinemia"],
	["Sianosis perifer", "Umum", "Aliran darah perifer lambat sehingga jaringan mengambil lebih banyak oksigen; lidah tetap merah.", "Syok, gagal jantung curah rendah, dingin, Raynaud"],
	["Jari tabuh (clubbing)", "Umum", "Megakariosit/trombosit besar yang lolos dari paru (pirau atau kerusakan kapiler) tersangkut di ujung jari dan melepas PDGF-VEGF sehingga jaringan lunak bantalan kuku berproliferasi.", "Kanker paru, bronkiektasis, abses paru, PJB sianotik, endokarditis, IBD, sirosis"],
	["Ikterus", "Umum", "Bilirubin serum lebih dari ±2–3 mg/dL berikatan dengan elastin sklera dan kulit; indirek (hemolisis, Gilbert) atau direk (hepatoseluler, kolestasis).", "Hepatitis, sirosis, batu saluran empedu, hemolisis, malaria"],
	["Pucat (anemia)", "Umum", "Hemoglobin rendah dan vasokonstriksi kulit untuk mengalihkan darah ke organ vital.", "Anemia defisiensi besi, perdarahan, penyakit kronik, syok"],
	["Edema pitting", "Umum", "Keseimbangan Starling terganggu: tekanan hidrostatik kapiler naik (gagal jantung, retensi natrium), tekanan onkotik turun (hipoalbuminemia), atau permeabilitas naik; cairan bebas di interstisium dapat ditekan.", "Gagal jantung, sindrom nefrotik, sirosis, PGK, malnutrisi"],
	["Edema non-pitting", "Umum", "Cairan kaya protein atau glikosaminoglikan menumpuk di interstisium dan menarik air, jaringan menjadi padat.", "Limfedema (filariasis), miksedema (hipotiroid)"],
	["Demam", "Umum", "Pirogen (IL-1, IL-6, TNF) memicu prostaglandin E2 di hipotalamus sehingga titik setel suhu naik; tubuh menggigil dan vasokonstriksi untuk mencapai suhu baru.", "Infeksi, inflamasi, keganasan, reaksi obat"],
	["Takikardia", "Kardiovaskular", "Aktivasi simpatis dan penurunan tonus vagal untuk mempertahankan curah jantung saat isi sekuncup turun atau kebutuhan metabolik naik.", "Demam, hipovolemia, anemia, hipertiroid, nyeri, aritmia"],
	["Peningkatan JVP", "Kardiovaskular", "Tekanan atrium kanan naik diteruskan ke vena jugularis interna yang tidak berkatup.", "Gagal jantung kanan, kelebihan cairan, tamponade, emboli paru, tension pneumothorax"],
	["Bunyi jantung III (S3)", "Kardiovaskular", "Darah mengalir cepat ke ventrikel yang dilatasi/komplians tinggi di awal diastol sehingga dinding ventrikel bergetar.", "Gagal jantung sistolik, regurgitasi mitral (normal pada anak/atlet muda)"],
	["Bunyi jantung IV (S4)", "Kardiovaskular", "Kontraksi atrium mendorong darah ke ventrikel yang kaku di akhir diastol.", "Hipertensi dengan hipertrofi ventrikel kiri, stenosis aorta, iskemia"],
	["Pulsus paradoksus", "Kardiovaskular", "Penurunan TD sistolik lebih dari 10 mmHg saat inspirasi karena septum terdorong ke kiri (interdependensi ventrikel) dan tekanan intratoraks sangat negatif.", "Tamponade jantung, asma/PPOK berat"],
	["Pulsus alternans", "Kardiovaskular", "Kekuatan denyut berselang-seling akibat siklus kalsium miosit yang terganggu pada ventrikel yang gagal berat.", "Gagal jantung kiri berat"],
	["Bising sistolik ejeksi", "Kardiovaskular", "Aliran turbulen melewati katup aorta/pulmonal yang menyempit atau aliran yang sangat cepat (hiperdinamik).", "Stenosis aorta, anemia, kehamilan, demam"],
	["Hipotensi ortostatik", "Kardiovaskular", "Refleks baroreseptor atau volume intravaskular tidak cukup mengompensasi pengumpulan darah di tungkai saat berdiri.", "Dehidrasi, obat antihipertensi, neuropati otonom"],
	["Napas Kussmaul", "Respirasi", "Asidosis metabolik merangsang kemoreseptor perifer dan sentral sehingga napas dalam dan cepat untuk membuang CO2.", "KAD, gagal ginjal, sepsis dengan asidosis laktat, keracunan metanol"],
	["Cheyne-Stokes", "Respirasi", "Waktu sirkulasi panjang dan sensitivitas pusat napas terhadap CO2 berlebihan menimbulkan siklus hiperpnea-apnea.", "Gagal jantung berat, stroke, ketinggian"],
	["Mengi (wheezing)", "Respirasi", "Udara melewati saluran napas yang menyempit menimbulkan getaran dinding (flutter) bernada musikal, terutama saat ekspirasi.", "Asma, PPOK, bronkiolitis, edema paru (cardiac asthma)"],
	["Stridor", "Respirasi", "Aliran turbulen melewati penyempitan jalan napas atas; inspirasi bila ekstratoraks karena saluran kolaps saat tekanan negatif.", "Croup, epiglotitis, benda asing, anafilaksis, difteri"],
	["Ronki basah halus (crackles)", "Respirasi", "Saluran napas kecil/alveoli yang tertutup cairan atau kaku membuka mendadak saat inspirasi.", "Edema paru, pneumonia, fibrosis paru"],
	["Suara napas bronkial", "Respirasi", "Jaringan paru padat (konsolidasi) menghantarkan bunyi trakea-bronkus lebih baik dibanding paru berisi udara.", "Pneumonia lobaris, atelektasis dengan bronkus terbuka"],
	["Perkusi redup", "Respirasi", "Cairan atau jaringan padat menggantikan udara sehingga getaran perkusi teredam.", "Efusi pleura, konsolidasi, massa"],
	["Hipersonor", "Respirasi", "Udara berlebih (rongga pleura atau paru hiperinflasi) beresonansi lebih kuat.", "Pneumotoraks, emfisema"],
	["Deviasi trakea", "Respirasi", "Trakea terdorong menjauhi sisi yang bertekanan/volume besar atau tertarik ke sisi yang volumenya berkurang.", "Tension pneumothorax/efusi masif (menjauh); kolaps/fibrosis (mendekat)"],
	["Asites", "Gastrointestinal", "Hipertensi porta + hipoalbuminemia + retensi natrium (vasodilatasi splanknik mengaktifkan RAAS) mengumpulkan cairan di peritoneum.", "Sirosis, gagal jantung, keganasan peritoneum, TB, sindrom nefrotik"],
	["Caput medusae", "Gastrointestinal", "Kolateral portosistemik lewat vena paraumbilikal melebar pada hipertensi porta.", "Sirosis, trombosis vena porta"],
	["Spider nevi & eritema palmar", "Gastrointestinal", "Hati gagal memetabolisme estrogen sehingga arteriol kulit melebar.", "Sirosis, kehamilan"],
	["Asteriksis (flapping tremor)", "Gastrointestinal", "Toksin metabolik (amonia, ureum, CO2) mengganggu jalur motorik yang mempertahankan postur sehingga tonus hilang sesaat.", "Ensefalopati hepatik, uremia, hiperkapnia"],
	["Murphy sign", "Gastrointestinal", "Kandung empedu yang meradang turun menyentuh tangan pemeriksa saat inspirasi dan menimbulkan nyeri tiba-tiba sehingga napas tertahan.", "Kolesistitis akut"],
	["Defans muskular & nyeri lepas", "Gastrointestinal", "Peritoneum parietal yang meradang dipersarafi somatik; otot dinding perut berkontraksi refleks melindunginya dan pergeseran peritoneum menimbulkan nyeri.", "Peritonitis, apendisitis, perforasi"],
	["Bising usus metalik", "Gastrointestinal", "Usus proksimal sumbatan terisi cairan-gas dan berkontraksi kuat sehingga bunyi bernada tinggi.", "Ileus obstruktif"],
	["Kaku kuduk", "Neurologi", "Meningen yang meradang teregang saat fleksi leher; otot leher spasme refleks untuk mencegahnya.", "Meningitis, perdarahan subaraknoid"],
	["Babinski positif", "Neurologi", "Hilangnya kontrol traktus kortikospinal membuat refleks primitif (ekstensi ibu jari) muncul kembali.", "Stroke, cedera medula spinalis, tumor otak (lesi UMN)"],
	["Hiperrefleksia & klonus", "Neurologi", "Lesi UMN menghilangkan inhibisi desendens terhadap neuron motorik alfa dan gamma.", "Stroke, mielopati, MS"],
	["Fasikulasi", "Neurologi", "Unit motorik yang kehilangan persarafan sebagian melepaskan muatan spontan.", "ALS, lesi kornu anterior, radikulopati, hipokalsemia"],
	["Papiledema", "Neurologi", "Peningkatan TIK diteruskan ke selubung saraf optik sehingga aliran aksoplasma terhambat dan diskus bengkak.", "Tumor otak, hidrosefalus, hipertensi intrakranial idiopatik, hipertensi maligna"],
	["Pupil anisokor (dilatasi satu sisi)", "Neurologi", "Serabut parasimpatis di permukaan saraf III tertekan (misal herniasi unkus) sehingga sfingter pupil lumpuh.", "Herniasi otak, aneurisma arteri komunikans posterior"],
	["Chvostek & Trousseau", "Endokrin", "Kalsium ekstraseluler rendah menurunkan ambang depolarisasi saraf sehingga mudah tereksitasi.", "Hipokalsemia (hipoparatiroid, pascatiroidektomi), alkalosis"],
	["Moon face & striae ungu", "Endokrin", "Kortisol berlebih meredistribusi lemak dan memecah kolagen sehingga kulit tipis dan robek.", "Cushing (sering steroid eksogen)"],
	["Eksoftalmus", "Endokrin", "Antibodi reseptor TSH merangsang fibroblas orbita memproduksi glikosaminoglikan dan lemak sehingga volume orbita bertambah.", "Penyakit Graves"],
	["Akantosis nigrikans", "Endokrin", "Hiperinsulinemia merangsang reseptor IGF-1 keratinosit dan fibroblas sehingga kulit lipatan menebal gelap.", "Resistensi insulin, obesitas, DM2, PCOS"],
	["Petekie & purpura", "Hematologi", "Trombosit rendah/disfungsi atau vaskulitis membuat eritrosit keluar dari kapiler.", "ITP, dengue, leukemia, DIC, vaskulitis"],
	["Koilonikia", "Hematologi", "Matriks kuku membutuhkan besi; defisiensi menipiskan dan melengkungkan lempeng kuku.", "Anemia defisiensi besi"],
	["Splenomegali", "Hematologi", "Hiperplasia kerja (menyaring sel abnormal), kongesti (hipertensi porta), atau infiltrasi.", "Malaria, talasemia, sirosis, leukemia, tifoid"],
	["Koplik spot", "Kulit & infeksi", "Fokus nekrosis epitel mukosa pipi akibat replikasi virus campak sebelum ruam.", "Campak"],
	["Uji torniket positif", "Kulit & infeksi", "Tekanan vena meningkat pada kapiler yang rapuh dan trombosit rendah sehingga petekie muncul.", "Dengue"],
	["Lesi target", "Kulit & infeksi", "Inflamasi berlapis di dermis-epidermis akibat sitotoksisitas sel T terhadap keratinosit.", "Eritema multiforme (HSV, obat)"],
	["Nikolsky positif", "Kulit & infeksi", "Adhesi antar keratinosit atau epidermis-dermis rusak sehingga kulit terkelupas dengan gesekan.", "Pemfigus, SJS-TEN, SSSS"],
	["Gelombang T tinggi runcing (EKG)", "EKG", "Kalium ekstraseluler tinggi mempercepat repolarisasi (arus IKr meningkat) sehingga T tinggi sempit; berlanjut QRS melebar.", "Hiperkalemia (PGK, ACEi/spironolakton, rabdomiolisis)"],
	["Gelombang U & ST depresi (EKG)", "EKG", "Kalium rendah memperlambat repolarisasi akhir serabut Purkinje sehingga U menonjol.", "Hipokalemia (diare, diuretik)"],
	["Elevasi ST (EKG)", "EKG", "Cedera transmural menimbulkan arus cedera antara miokard sehat dan iskemik selama fase plateau.", "STEMI, perikarditis (difus, PR depresi), aneurisma ventrikel"],
	["Gelombang Q patologis (EKG)", "EKG", "Miokard nekrotik tidak terdepolarisasi sehingga sadapan di atasnya merekam vektor menjauh.", "Infark miokard lama"],
	["QT memanjang (EKG)", "EKG", "Repolarisasi ventrikel lambat (kanal kalium terhambat) membuka peluang afterdepolarisasi awal → torsades de pointes.", "Obat (makrolida, antipsikotik, antimalaria), hipokalemia, hipokalsemia, hipomagnesemia, kongenital"],
	["Gelombang delta (EKG)", "EKG", "Sebagian ventrikel teraktivasi lebih awal lewat jalur aksesori yang melewati nodus AV.", "Sindrom WPW"],
	["S1Q3T3 & RBBB baru (EKG)", "EKG", "Ventrikel kanan teregang mendadak oleh peningkatan afterload.", "Emboli paru"],
	["Low voltage & alternans elektrik (EKG)", "EKG", "Cairan perikardium meredam sinyal dan jantung berayun di dalamnya.", "Efusi perikardium/tamponade"],
	["Gelombang Osborn/J (EKG)", "EKG", "Hipotermia memperbesar perbedaan potensial epikardium-endokardium di awal repolarisasi.", "Hipotermia"],
];
const KAT = ["Semua", ...[...new Set(TANDA.map((t) => t[1]))]];
interface TS { q: string; kat: string; src: "kurasi" | "penyakit" }
const tst = (hub: HubView): TS => { const m = med(hub.plugin) as unknown as { tanda?: TS }; m.tanda = { q: "", kat: "Semua", src: "kurasi", ...(m.tanda ?? {}) }; return m.tanda; };
let INDEX: { sign: string; why: string; d: Disease }[] | null = null;
const signIndex = () => (INDEX ??= DISEASES.flatMap((d) => patoMap(d).g.filter(([, w]) => w).map(([sign, why]) => ({ sign, why, d }))));

export function renderTanda(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = tst(hub);
	pageHead(el, { icon: "lightbulb", title: "Mekanisme tanda klinis", sub: `Mengapa tanda ini muncul? ${TANDA.length} tanda kunci & temuan EKG terkurasi + ${signIndex().length} mekanisme gejala dari seluruh penyakit`, color: "#0f766e" });
	const f = card(el, { title: "Cari tanda/gejala", icon: "search" });
	text(f, "", s.q, (v) => { s.q = v; draw(); }, { ph: "mis. edema, mengi, ikterus, kaku kuduk, gelombang T…" });
	seg(f, [["kurasi", "Tanda kunci & EKG"], ["penyakit", "Dari semua penyakit"]], s.src, (v) => { s.src = v; hub.plugin.requestSave(); draw(); });
	const kat = f.createDiv("mp-pa-sys");
	const out = el.createDiv();
	const drawKat = () => { kat.empty(); if (s.src !== "kurasi") return; for (const k of KAT) { const b = kat.createEl("button", { cls: "mp-pa-chip" + (s.kat === k ? " is-on" : ""), text: k }); b.onclick = () => { s.kat = k; hub.plugin.requestSave(); drawKat(); draw(); }; } };
	const draw = () => {
		out.empty(); drawKat(); const q = norm(s.q);
		if (s.src === "kurasi") {
			const xs = TANDA.filter((t) => (s.kat === "Semua" || t[1] === s.kat) && (!q || norm(t.join(" ")).includes(q)));
			if (!xs.length) { empty(out, "search-x", "Tidak ditemukan", "Coba tab 'Dari semua penyakit'."); return; }
			for (const [sg, k, why, cause] of xs) {
				const c = out.createDiv("mp-td-card");
				c.createDiv({ cls: "mp-td-k", text: k });
				c.createDiv({ cls: "mp-td-t", text: sg });
				c.createDiv({ cls: "mp-td-w", text: why });
				c.createDiv({ cls: "mp-td-c", text: "Sering pada: " + cause });
			}
		} else {
			if (q.length < 3) { empty(out, "search", "Ketik minimal 3 huruf", "Contoh: 'nyeri', 'ruam', 'sesak'."); return; }
			const xs = signIndex().filter((x) => norm(x.sign + " " + x.why).includes(q)).slice(0, 120);
			if (!xs.length) { empty(out, "search-x", "Tidak ditemukan", ""); return; }
			out.createDiv({ cls: "mp-k-muted", text: `${xs.length}${xs.length === 120 ? "+" : ""} hasil` });
			for (const x of xs) {
				const c = out.createDiv("mp-td-card is-link");
				c.createDiv({ cls: "mp-td-k", text: x.d.name });
				c.createDiv({ cls: "mp-td-t", text: x.sign });
				c.createDiv({ cls: "mp-td-w", text: x.why });
				c.onclick = () => openDisease(hub, x.d.id, "pato");
			}
		}
	};
	draw();
	note(el, "Penjelasan ditulis ulang dengan bahasa sendiri dari rujukan patofisiologi & semiologi; gunakan bersama pemeriksaan klinis dan pedoman terkini.", "slate");
}
