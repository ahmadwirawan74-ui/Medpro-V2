/**
 * MedPro 3.11 — Pusat Gawat Darurat: satu pintu untuk semua fitur kegawatan.
 * - Status langsung (IGD aktif, prioritas, timer terlambat, code blue berjalan) + tombol besar SOS.
 * - "Apa yang terjadi?": 17 skenario kegawatan → ceklis 60 detik pertama, pertanyaan kunci, dan tombol yang langsung
 *   membuka bundel IGD, algoritma, kalkulator, POCUS, antidot, dll. (semua fitur gawat darurat saling terhubung).
 * - Kartu dosis darurat cepat sesuai BB (dewasa/anak) dan rak semua alat gawat darurat.
 * Rujukan: AHA BLS/ACLS/PALS 2020–2025, ATLS 10th ed., WAO 2020, SSC 2021, ESETT/NCS, PERKI 2024, ADA 2025.
 */
import { isianObjek } from "./shell/state";
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { PAGES } from "./hub-view";
import { openFlow } from "./f-emerg";
import { igdOpen } from "./igd";
import { openAlgo, openResus } from "./resus";
import { setHubTab } from "./tab-hub";
import { activeIgd, ks } from "./klinik";
import { fmtN, store } from "./kit";
import { play } from "./sound";

type Act = { e: string; l: string; go: string };
interface Scen { k: string; e: string; t: string; c: string; sub: string; kw: string; first: string[]; ask: string[]; acts: Act[] }
const A = (e: string, l: string, go: string): Act => ({ e, l, go });
export const SCEN: Scen[] = [
	{ k: "henti", e: "💔", t: "Henti jantung", c: "#e11d48", sub: "Tidak respons, tidak bernapas normal", kw: "cardiac arrest rjp cpr code blue vf asistol pea",
		first: ["Cek respons + napas & nadi karotis ≤ 10 detik", "Panggil bantuan, minta defibrilator/AED", "RJP 30:2 — 100–120×/mnt, dalam 5–6 cm, rekoil penuh", "Pasang pad/monitor → irama shockable?", "Akses IV/IO, adrenalin 1 mg tiap 3–5 menit"],
		ask: ["Kapan kolaps & sudah berapa lama RJP?", "Irama: VF/pVT atau PEA/asistol?", "Penyebab reversibel 5H5T?"],
		acts: [A("💓", "Mulai lembar Code Blue", "resus"), A("🗺️", "Resusitasi dewasa bergambar", "rsx:dewasa"), A("🧒", "Henti jantung anak (PALS)", "rsx:anak"), A("👶", "Resusitasi neonatus", "rsx:neo"), A("🧭", "Algoritma BLS", "flow:bls"), A("⚡", "Algoritma ACLS", "flow:acls"), A("💚", "Pasca-ROSC", "flow:rosc")] },
	{ k: "sesak", e: "🫁", t: "Sesak napas berat", c: "#0284c7", sub: "SpO₂ turun, kerja napas berat", kw: "dispnea asma ppok edema paru pneumotoraks gagal napas",
		first: ["Posisi duduk/setengah duduk", "O₂ target SpO₂ 94–98% (PPOK 88–92%)", "Nilai RR, SpO₂, suara napas, trakea", "Wheezing → nebul salbutamol", "Ronki + edema + hipertensi → edem paru (nitrat, furosemid)", "Trakea bergeser + suara hilang → tension pneumotoraks: dekompresi"],
		ask: ["Riwayat asma/PPOK/jantung?", "Demam & batuk (pneumonia)?", "Trauma dada?"],
		acts: [A("🧰", "Bundel asma berat", "bun:asma"), A("🌫️", "Obat nebulisasi", "cairan:nebu"), A("🌬️", "Ventilator & O₂ (ROX)", "page:mventilator"), A("📡", "POCUS paru (BLUE)", "page:mpocus"), A("🧪", "Tabung O₂ cukup berapa lama?", "page:mo2")] },
	{ k: "dada", e: "❤️", t: "Nyeri dada", c: "#dc2626", sub: "Curiga SKA / diseksi / emboli paru", kw: "angina ska stemi nstemi infark jantung",
		first: ["EKG 12 sadapan ≤ 10 menit", "Monitor, akses IV, ambil troponin", "Aspirin 160–320 mg kunyah (bila tidak kontraindikasi)", "Nitrat SL bila sistolik > 90", "O₂ hanya bila SpO₂ < 90%"],
		ask: ["Onset & karakter nyeri (> 20 menit, menjalar)?", "ST elevasi? → reperfusi", "Beda TD lengan kanan-kiri (diseksi)?"],
		acts: [A("🧰", "Bundel SKA", "bun:ska"), A("⏱️", "Timer door-to-EKG/needle", "tab:timer"), A("🐢", "Bradikardia bergambar", "alg:brady"), A("🐇", "Takikardia", "flow:tachy")] },
	{ k: "syok", e: "🩸", t: "Syok / hipotensi", c: "#b91c1c", sub: "Akral dingin, takikardi, TD turun", kw: "hipovolemik sepsis septik kardiogenik distributif perdarahan",
		first: ["2 jalur IV besar, ambil darah & cross-match", "Bolus kristaloid 500–1000 mL (anak 10–20 mL/kg), nilai ulang", "Cari jenis: hipovolemik, distributif, kardiogenik, obstruktif", "Kateter urin, target diuresis ≥ 0,5 mL/kg/jam", "MAP < 65 setelah cairan → vasopresor"],
		ask: ["Ada perdarahan/trauma?", "Demam/sumber infeksi (sepsis)?", "Gatal/bengkak setelah paparan (anafilaksis)?"],
		acts: [A("🦠", "Bundel sepsis", "bun:sepsis"), A("🧒", "Syok anak bergambar", "alg:syok"), A("🚑", "Bundel syok hemoragik", "bun:syok"), A("📡", "POCUS RUSH", "page:mpocus"), A("💧", "Hitung cairan", "cairan:hitung"), A("💉", "Obat drip (norepinefrin)", "cairan:drip")] },
	{ k: "sadar", e: "😵", t: "Penurunan kesadaran", c: "#7c3aed", sub: "GCS turun, tidak sadar", kw: "koma stupor somnolen gcs",
		first: ["Amankan jalan napas, posisi miring stabil", "Cek GDS SEGERA", "GCS, pupil, lateralisasi", "Curiga opioid (pupil pin-point) → nalokson", "Cari stroke, infeksi SSP, keracunan, trauma kepala"],
		ask: ["Hipoglikemia?", "Riwayat obat/racun?", "Demam + kaku kuduk?"],
		acts: [A("🍬", "Bundel hipoglikemia", "bun:hipo"), A("🤕", "Bundel cedera kepala", "bun:cks"), A("☠️", "Antidot & keracunan", "page:medtox"), A("🧠", "Bundel stroke", "bun:stroke")] },
	{ k: "kejang", e: "⚡", t: "Kejang", c: "#9333ea", sub: "Kejang ≥ 5 menit / berulang", kw: "status epileptikus kejang demam epilepsi",
		first: ["Amankan dari cedera, miringkan, jangan masukkan benda ke mulut", "O₂, cek GDS", "Catat jam mulai kejang", "≥ 5 menit → benzodiazepin (diazepam IV/rektal, midazolam IM)", "Tidak berhenti → fenitoin/valproat/levetirasetam"],
		ask: ["Sudah berapa lama?", "Demam? Anak usia 6 bln–5 th?", "Hamil > 20 minggu (eklampsia)?"],
		acts: [A("🗺️", "Status epileptikus bergambar", "alg:se"), A("🧭", "Algoritma status epileptikus", "flow:se"), A("🧰", "Bundel kejang", "bun:se"), A("🤰", "Bundel eklampsia", "bun:pe")] },
	{ k: "stroke", e: "🧠", t: "Stroke", c: "#6d28d9", sub: "Wajah mencong, lemah sebelah, bicara pelo", kw: "befast lemah sebelah hemiparese afasia",
		first: ["BE-FAST & catat jam terakhir terlihat normal", "GDS segera", "NIHSS & GCS", "CT kepala tanpa kontras ≤ 25 menit", "Jangan turunkan TD agresif kecuali kandidat trombolisis"],
		ask: ["Onset < 4,5 jam?", "Kontraindikasi trombolisis?", "Ada nyeri kepala hebat (perdarahan)?"],
		acts: [A("🧰", "Bundel stroke (alteplase)", "bun:stroke"), A("⏱️", "Timer door-to-CT/needle", "tab:timer"), A("➕", "Masukkan ke IGD", "add:Lemah sebelah")] },
	{ k: "anaf", e: "⚠️", t: "Anafilaksis", c: "#db2777", sub: "Gatal, bengkak, sesak, syok setelah paparan", kw: "alergi syok anafilaktik angioedema",
		first: ["Hentikan pencetus, panggil bantuan", "ADRENALIN IM 0,01 mg/kg (maks 0,5 mg) paha lateral", "Baringkan, tungkai diangkat", "O₂ & cairan cepat", "Ulang adrenalin tiap 5–15 menit bila perlu"],
		ask: ["Pencetus (obat, makanan, sengatan)?", "Stridor/wheezing?", "Hipotensi?"],
		acts: [A("🗺️", "Anafilaksis bergambar", "alg:anaf"), A("🧭", "Algoritma anafilaksis", "flow:anaf"), A("🧰", "Bundel anafilaksis", "bun:anaf")] },
	{ k: "racun", e: "☠️", t: "Keracunan / overdosis", c: "#475569", sub: "Obat, pestisida, metanol, dll.", kw: "intoksikasi organofosfat paracetamol overdosis antidot",
		first: ["ABC, dekontaminasi (lepas pakaian, cuci kulit)", "Identifikasi zat, jumlah, waktu", "Cek GDS, EKG (QT/QRS)", "Pertimbangkan antidot spesifik", "Bilas lambung hanya < 1 jam & jalan napas aman"],
		ask: ["Zat apa & kapan?", "Sengaja (risiko bunuh diri)?", "Toksidrom: kolinergik, antikolinergik, opioid, simpatomimetik?"],
		acts: [A("☠️", "Antidot & dosis", "page:medtox"), A("🛠️", "Catat bilas lambung", "tab:pasien")] },
	{ k: "ular", e: "🐍", t: "Gigitan ular / hewan", c: "#15803d", sub: "Hemotoksik, neurotoksik, rabies", kw: "bisa sabu antivenom rabies anjing",
		first: ["Imobilisasi anggota gerak, jangan diikat ketat/diisap", "Lepas cincin/gelang", "20WBCT tiap jam pertama", "Tanda neurotoksik (ptosis) atau koagulopati → SABU", "Gigitan HPR → cuci luka 15 menit, VAR/SAR"],
		ask: ["Jenis ular/hewan?", "Ptosis, sulit menelan, sesak?", "Perdarahan gusi/urin?"],
		acts: [A("🐍", "Gigitan ular & hewan", "page:mbisa"), A("🌊", "Hewan laut", "page:mlaut")] },
	{ k: "trauma", e: "🚑", t: "Trauma / KLL", c: "#ea580c", sub: "Multitrauma, perdarahan, cedera kepala", kw: "kecelakaan atls fraktur perdarahan multitrauma",
		first: ["Kontrol perdarahan masif (bebat/turniket)", "Airway + proteksi servikal", "Breathing: tension/open pneumotoraks?", "Circulation: 2 IV, cairan hangat, asam traneksamat ≤ 3 jam", "Disability (GCS, pupil), Exposure (cegah hipotermia)"],
		ask: ["Mekanisme cedera?", "Syok? Kelas perdarahan?", "eFAST positif?"],
		acts: [A("➕", "Pasien datang (triase)", "add:KLL"), A("🚑", "Bundel syok hemoragik", "bun:syok"), A("🤕", "Bundel cedera kepala", "bun:cks"), A("📡", "eFAST", "page:mpocus"), A("🪡", "Catat hecting/bidai", "tab:pasien")] },
	{ k: "bakar", e: "🔥", t: "Luka bakar", c: "#f97316", sub: "Hitung %TBSA & cairan Parkland", kw: "combustio parkland tbsa",
		first: ["Hentikan proses terbakar, siram air mengalir 20 menit", "Curiga trauma inhalasi (suara serak, jelaga) → amankan airway dini", "Hitung %TBSA (derajat II–III)", "Cairan Parkland 4 mL × BB × %TBSA (½ dalam 8 jam pertama)", "Analgesik, tutup luka bersih, cegah hipotermia"],
		ask: ["Luka bakar di wajah/inhalasi?", "Listrik/kimia?", "Kriteria rujuk ke unit luka bakar?"],
		acts: [A("🔥", "Luka bakar 3D (%TBSA)", "page:mlukabakar"), A("💧", "Hitung cairan", "cairan:hitung")] },
	{ k: "obs", e: "🤰", t: "Darurat obstetri", c: "#be123c", sub: "Perdarahan, eklampsia, persalinan", kw: "hpp perdarahan pascasalin eklampsia preeklamsia",
		first: ["Panggil bantuan, 2 IV besar", "Perdarahan pascasalin → masase uterus + oksitosin", "Asam traneksamat 1 g ≤ 3 jam", "TD ≥ 160/110 / kejang → MgSO₄", "Pantau DJJ bila masih hamil"],
		ask: ["Usia kehamilan / sudah melahirkan?", "Plasenta lahir lengkap?", "TD & protein urin?"],
		acts: [A("🩸", "Bundel HPP", "bun:hpp"), A("🤰", "Bundel preeklamsia/eklampsia", "bun:pe"), A("👶", "Resusitasi bayi baru lahir", "rsx:neo")] },
	{ k: "gula", e: "🍬", t: "Gula darah (hipo / KAD)", c: "#f59e0b", sub: "GDS < 70 atau > 250 + keton", kw: "hipoglikemia kad hhs ketoasidosis diabetes",
		first: ["Cek GDS", "Hipoglikemia: sadar → gula oral; tidak sadar → D40 IV", "KAD: cairan NaCl 0,9% 15–20 mL/kg jam pertama", "Cek kalium SEBELUM insulin", "Insulin 0,1 U/kg/jam"],
		ask: ["Pakai insulin/sulfonilurea?", "Keton, pH, HCO₃?", "Pencetus (infeksi, putus obat)?"],
		acts: [A("🍬", "Bundel hipoglikemia", "bun:hipo"), A("🩸", "Bundel KAD", "bun:kad"), A("🗺️", "KAD bergambar", "alg:kad"), A("🧭", "Algoritma KAD & HHS", "flow:kad")] },
	{ k: "aritmia", e: "💓", t: "Berdebar / aritmia", c: "#e11d48", sub: "Takikardia atau bradikardia", kw: "svt af vt bradikardia blok takikardia",
		first: ["Monitor, EKG 12 sadapan, akses IV", "Stabil atau tidak? (hipotensi, nyeri dada, sesak, penurunan kesadaran)", "Tidak stabil + takikardia → kardioversi sinkron", "Tidak stabil + bradikardia → atropin 1 mg, pacu/adrenalin drip", "Stabil: QRS sempit/lebar → algoritma"],
		ask: ["Laju & irama?", "QRS sempit atau lebar?", "Elektrolit/obat?"],
		acts: [A("🐇", "Takikardia bergambar", "alg:tachy"), A("🐢", "Bradikardia bergambar", "alg:brady"), A("🧭", "Takikardia (ringkas)", "flow:tachy")] },
	{ k: "laut", e: "🌊", t: "Tenggelam & darurat laut", c: "#0369a1", sub: "Tenggelam, sengatan, dekompresi", kw: "tenggelam ubur-ubur dekompresi ikan batu",
		first: ["Tenggelam: 5 napas bantuan awal lalu RJP", "O₂, hangatkan, pantau 6–8 jam", "Sengatan ubur-ubur: siram cuka/air laut", "Ikan batu/pari: rendam air panas 45°C", "Penyelam bergejala → O₂ 100%, rujuk hiperbarik"],
		ask: ["Berapa lama tenggelam?", "Hewan apa?", "Riwayat menyelam?"],
		acts: [A("🌊", "Darurat laut", "page:mlaut"), A("💓", "Code Blue", "resus")] },
	{ k: "massal", e: "🏷️", t: "Korban massal / bencana", c: "#b91c1c", sub: "Triase lapangan START/SALT", kw: "bencana triase start salt mci",
		first: ["Keamanan lokasi & komando", "Triase cepat START (dewasa) / JumpSTART (anak)", "Label merah–kuning–hijau–hitam", "Papan korban & komunikasi rujukan", "Laporan berkala"],
		ask: ["Jumlah korban?", "Bahaya lanjutan (api, kimia)?", "Kapasitas RS rujukan?"],
		acts: [A("🏷️", "Triase bencana", "page:mtriase"), A("🧪", "Tabung O₂ transport", "page:mo2")] },
];
const TOOLS: Page[] = ["migd", "mdarurat", "medtox", "mbisa", "mcairan37", "mventilator", "mpocus", "mlukabakar", "mtriase", "mo2", "mlaut"];
const UI = { open: "", q: "", tick: {} as Record<string, boolean> }; isianObjek("gadar", UI, "tick");

function go(hub: HubView, g: string) {
	const [k, v] = g.split(":");
	play("click");
	if (g === "resus") return igdOpen(hub, { tab: "resus" });
	if (k === "flow") return openFlow(hub, v);
	if (k === "bun") return igdOpen(hub, { bun: v });
	if (k === "add") return igdOpen(hub, { add: true, cc: v });
	if (k === "tab") return igdOpen(hub, { tab: v });
	if (k === "cairan") { setHubTab(hub, "cairan37", v); return hub.navigate("mcairan37"); }
	if (k === "page") return hub.navigate(v as Page);
	if (k === "rsx") return openResus(hub, v as "neo" | "anak" | "dewasa");
	if (k === "alg") return openAlgo(hub, v);
}

export function renderGadar(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const pref = store(hub, "gadar", () => ({ bw: 60, fav: [] as string[] }));
	const act = activeIgd(hub);
	const crit = act.filter((v) => (v.tri ?? 5) <= 2).length;
	const late = act.reduce((n, v) => n + v.timers.filter((t) => !t.done && t.start + t.min * 6e4 < Date.now()).length, 0);
	const root = el.createDiv("mp-gd");
	// ---- hero
	const hero = root.createDiv("mp-gd-hero");
	const ht = hero.createDiv("mp-gd-hero-t");
	ht.createDiv({ cls: "mp-gd-kick", text: "PUSAT GAWAT DARURAT" });
	ht.createDiv({ cls: "mp-gd-h1", text: "Apa yang sedang terjadi?" });
	ht.createDiv({ cls: "mp-gd-sub", text: "Pilih kegawatan → langkah 60 detik pertama + semua alat yang dibutuhkan, saling tersambung dengan IGD." });
	const live = hero.createDiv("mp-gd-live");
	const lv = (e: string, n: number | string, l: string, on: () => void, hot = false) => { const b = live.createEl("button", { cls: "mp-gd-lv" + (hot ? " is-hot" : "") }); b.createSpan({ cls: "mp-gd-lv-e", text: e }); b.createSpan({ cls: "mp-gd-lv-n", text: String(n) }); b.createSpan({ cls: "mp-gd-lv-l", text: l }); b.onclick = on; };
	lv("🛏️", act.length, "pasien IGD", () => igdOpen(hub, {}));
	lv("🔴", crit, "T1–T2", () => igdOpen(hub, {}), crit > 0);
	lv("⏰", late, "timer terlambat", () => igdOpen(hub, { tab: "timer" }), late > 0);
	lv("💓", s.resus?.on ? "AKTIF" : "–", "code blue", () => igdOpen(hub, { tab: "resus" }), !!s.resus?.on);
	const sos = root.createDiv("mp-gd-sos");
	const big = (cls: string, e: string, t: string, sub: string, on: () => void) => { const b = sos.createEl("button", { cls: "mp-gd-big " + cls }); b.createSpan({ cls: "mp-gd-big-e", text: e }); const x = b.createDiv(); x.createDiv({ cls: "mp-gd-big-t", text: t }); x.createDiv({ cls: "mp-gd-big-s", text: sub }); b.onclick = on; };
	big("is-red", "💓", "CODE BLUE", "Timer RJP, kejut, adrenalin", () => go(hub, "resus"));
	big("is-orange", "➕", "Pasien datang", "Triase cepat → rekam IGD", () => go(hub, "add:"));
	big("is-blue", "🗺️", "Resusitasi", "Neonatus · anak · dewasa bergambar", () => { play("click"); openResus(hub, "dewasa"); });
	big("is-blue", "🧭", "Algoritma bergambar", "Bradi/takikardia, anafilaksis, SE, KAD, syok anak", () => { play("click"); hub.navigate("malgo"); });
	big("is-violet", "🎮", "Simulasi megacode", "Latihan kasus + skor", () => { play("click"); openResus(hub, "sim"); });
	// ---- cari
	const sb = root.createDiv("mp-gd-search");
	setIcon(sb.createSpan("mp-gd-search-ic"), "search");
	const qi = sb.createEl("input", { type: "text", attr: { placeholder: "Ketik kegawatan… (mis. sesak, kejang, ular, KLL)" } }); qi.value = UI.q;
	const area = root.createDiv();
	const draw = () => {
		area.empty();
		const q = UI.q.toLowerCase().trim();
		const sc = SCEN.find((x) => x.k === UI.open);
		if (sc) return scenario(hub, area, sc, () => { UI.open = ""; draw(); });
		const list = SCEN.filter((x) => !q || `${x.t} ${x.sub} ${x.kw}`.toLowerCase().includes(q));
		const g = area.createDiv("mp-gd-grid");
		list.forEach((x, i) => {
			const b = g.createEl("button", { cls: "mp-gd-sc" });
			b.style.setProperty("--c", x.c); b.style.animationDelay = `${i * 25}ms`;
			b.createSpan({ cls: "mp-gd-sc-e", text: x.e });
			b.createSpan({ cls: "mp-gd-sc-t", text: x.t });
			b.createSpan({ cls: "mp-gd-sc-s", text: x.sub });
			b.onclick = () => { UI.open = x.k; play("click"); draw(); hub.scrollTopNext = false; area.scrollIntoView({ behavior: "smooth", block: "start" }); };
		});
		if (!list.length) area.createDiv({ cls: "mp-kl-muted", text: "Tidak ada skenario yang cocok — coba kata lain atau buka alat di bawah." });
	};
	qi.oninput = () => { UI.q = qi.value; UI.open = ""; draw(); };
	draw();
	// ---- dosis darurat cepat
	doses(hub, root, pref);
	// ---- semua alat
	const tl = root.createDiv("mp-gd-sec");
	tl.createDiv({ cls: "mp-gd-sec-h", text: "🧰 Semua alat gawat darurat" });
	const tg = tl.createDiv("mp-gd-tools");
	for (const pg of TOOLS) {
		const m = PAGES[pg]; if (!m) continue;
		const b = tg.createEl("button", { cls: "mp-gd-tool" }); b.style.setProperty("--c", m.color);
		setIcon(b.createSpan("mp-gd-tool-ic"), m.icon);
		const t = b.createDiv(); t.createDiv({ cls: "mp-gd-tool-t", text: m.label }); t.createDiv({ cls: "mp-gd-tool-d", text: m.desc });
		b.onclick = () => hub.navigate(pg);
	}
}

function scenario(hub: HubView, el: HTMLElement, sc: Scen, back: () => void) {
	const w = el.createDiv("mp-gd-panel"); w.style.setProperty("--c", sc.c);
	const h = w.createDiv("mp-gd-ph");
	const bk = h.createEl("button", { cls: "mp-gd-back", attr: { "aria-label": "Kembali" } }); setIcon(bk, "arrow-left"); bk.onclick = back;
	h.createSpan({ cls: "mp-gd-ph-e", text: sc.e });
	const tt = h.createDiv(); tt.createDiv({ cls: "mp-gd-ph-t", text: sc.t }); tt.createDiv({ cls: "mp-gd-ph-s", text: sc.sub });
	const done = sc.first.filter((_, i) => UI.tick[`${sc.k}:${i}`]).length;
	const pr = h.createDiv("mp-gd-prog"); pr.setText(`${done}/${sc.first.length}`); pr.style.setProperty("--p", `${(done / sc.first.length) * 100}%`);
	w.createDiv({ cls: "mp-gd-lbl", text: "⏱️ 60 detik pertama — centang yang sudah dilakukan" });
	const ck = w.createDiv("mp-gd-first");
	sc.first.forEach((t, i) => {
		const key = `${sc.k}:${i}`;
		const r = ck.createEl("button", { cls: "mp-gd-step" + (UI.tick[key] ? " is-on" : "") });
		r.createSpan({ cls: "mp-gd-step-n", text: UI.tick[key] ? "✓" : String(i + 1) });
		r.createSpan({ text: t });
		r.onclick = () => { UI.tick[key] = !UI.tick[key]; if (UI.tick[key]) play("coin"); const p = el.parentElement; el.empty(); scenario(hub, el, sc, back); void p; };
	});
	w.createDiv({ cls: "mp-gd-lbl", text: "🚀 Langsung ke" });
	const ag = w.createDiv("mp-gd-acts");
	for (const a of sc.acts) { const b = ag.createEl("button", { cls: "mp-gd-act" }); b.createSpan({ cls: "mp-gd-act-e", text: a.e }); b.createSpan({ text: a.l }); b.onclick = () => go(hub, a.go); }
	w.createDiv({ cls: "mp-gd-lbl", text: "❓ Pertanyaan kunci" });
	const q = w.createDiv("mp-gd-ask");
	for (const t of sc.ask) q.createDiv({ cls: "mp-gd-askq", text: t });
	const rs = w.createEl("button", { cls: "mp-gd-reset", text: "Ulangi ceklis" });
	rs.onclick = () => { sc.first.forEach((_, i) => delete UI.tick[`${sc.k}:${i}`]); el.empty(); scenario(hub, el, sc, back); };
}

function doses(hub: HubView, el: HTMLElement, pref: { bw: number }) {
	const c = el.createDiv("mp-gd-sec mp-gd-dose");
	const h = c.createDiv("mp-gd-sec-h"); h.setText("💉 Dosis darurat cepat");
	const r = c.createDiv("mp-gd-bw");
	r.createSpan({ text: "Berat badan" });
	const sl = r.createEl("input", { type: "range", cls: "mp-gd-range", attr: { min: "3", max: "120", step: "1" } }); sl.value = String(pref.bw);
	const v = r.createSpan({ cls: "mp-gd-bwv" });
	const list = c.createDiv("mp-gd-doses");
	const f1 = (n: number) => fmtN(Math.round(n * 100) / 100, 2);
	const drawD = () => {
		const w = pref.bw; const kid = w < 40;
		v.setText(`${w} kg${kid ? " · anak" : " · dewasa"}`);
		list.empty();
		const D: [string, string, string][] = [
			["💓", "Adrenalin (henti jantung)", kid ? `${f1(Math.min(1, w * 0.01))} mg IV/IO = ${f1(Math.min(10, w * 0.1))} mL (1:10.000)` : "1 mg IV/IO tiap 3–5 menit"],
			["⚠️", "Adrenalin IM (anafilaksis)", `${f1(Math.min(kid ? 0.3 : 0.5, w * 0.01))} mg = ${f1(Math.min(kid ? 0.3 : 0.5, w * 0.01))} mL (1 mg/mL) paha lateral`],
			["⚡", "Defibrilasi", kid ? `${Math.round(w * 2)} J → ${Math.round(w * 4)} J (2→4 J/kg)` : "200 J bifasik (sesuai alat)"],
			["💊", "Amiodaron (VF/pVT)", kid ? `${f1(w * 5)} mg (5 mg/kg)` : "300 mg, lalu 150 mg"],
			["🐢", "Atropin (bradikardia)", kid ? `${f1(Math.max(0.1, Math.min(0.5, w * 0.02)))} mg (0,02 mg/kg)` : "1 mg tiap 3–5 menit (maks 3 mg)"],
			["🍬", "Dekstrosa (hipoglikemia)", kid ? `D10% ${Math.round(w * 2)}–${Math.round(w * 5)} mL (2–5 mL/kg)` : "D40% 25–50 mL IV"],
			["⚡", "Diazepam (kejang)", `${f1(Math.min(10, w * 0.2))} mg IV · rektal ${f1(Math.min(w < 12 ? 5 : 10, w * 0.5))} mg`],
			["💉", "Midazolam IM (kejang)", `${f1(Math.min(10, w * 0.2))} mg (0,2 mg/kg, maks 10)`],
			["🔄", "Nalokson (opioid)", kid ? `${f1(Math.min(2, w * 0.1))} mg (0,1 mg/kg)` : "0,4–2 mg IV, ulang 2–3 menit"],
			["💧", "Bolus cairan", kid ? `${Math.round(w * 10)}–${Math.round(w * 20)} mL kristaloid (10–20 mL/kg)` : `500–1.000 mL kristaloid, nilai ulang (20 mL/kg = ${Math.round(w * 20)} mL)`],
			["🛌", "Ketamin induksi (RSI)", `${f1(w * 1)}–${f1(w * 2)} mg IV (1–2 mg/kg)`],
			["🫁", "Suksinilkolin (RSI)", `${f1(w * (kid ? 2 : 1.5))} mg IV`],
		];
		for (const [e, t, d] of D) { const x = list.createDiv("mp-gd-di"); x.createSpan({ cls: "mp-gd-di-e", text: e }); const y = x.createDiv(); y.createDiv({ cls: "mp-gd-di-t", text: t }); y.createDiv({ cls: "mp-gd-di-d", text: d }); }
	};
	sl.oninput = () => { pref.bw = +sl.value; drawD(); };
	sl.onchange = () => hub.plugin.requestSave();
	drawD();
	c.createDiv({ cls: "mp-kl-muted", text: "Dosis lazim AHA/PALS — selalu cek ulang sebelum memberi. Daftar lengkap: Dosis → Darurat." });
}
