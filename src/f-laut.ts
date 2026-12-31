/**
 * MedPro 1.3 — Darurat laut & penyelaman: sengatan/tusukan biota laut, keracunan makanan laut, penyakit dekompresi
 * & barotrauma, tenggelam & hipotermia, plus alat bantu evakuasi (oksigen tabung, timer rendam air panas).
 * Disusun ulang dengan bahasa sendiri dari: Australian Resuscitation Council (envenomation), DAN Diving Medicine,
 * Wilderness Medical Society Practice Guidelines (drowning 2019, hypothermia 2019), Auerbach's Wilderness Medicine.
 */
import { isianObjek, penunjukPasien } from "./shell/state";
import type { HubView } from "./hub-view";
import { addCpptNote, patientSelect } from "./f-common";
import { lengkap, belumHasil, alertBox, btn, bullets, card, fmtN, grid, mmss, note, num, pageHead, result, seg, steps, store, tabs, ticker, Tone } from "./kit";
import { play } from "./sound";

interface Topic { id: string; icon: string; t: string; sub: string; tone?: Tone; first: { t: string; d?: string; tone?: Tone }[]; signs?: string[]; dont?: string[]; rujuk?: string[]; extra?: [string, string[]][] }

export const SENGAT: Topic[] = [
	{ id: "box", icon: "🪼", t: "Ubur-ubur kotak (box jellyfish) / tidak dikenal di perairan tropis", sub: "Tentakel panjang, nyeri hebat seketika, bekas seperti tangga; bisa henti jantung dalam menit", tone: "red",
		first: [{ t: "Keluarkan dari air, nilai ABC — siap RJP", d: "Henti jantung/napas bisa terjadi < 5 menit", tone: "red" }, { t: "Siram CUKA (asam asetat 4–6%) ≥ 30 detik", d: "Menonaktifkan nematosis yang belum meletus. Bila tidak ada cuka: bilas air LAUT (bukan air tawar)" }, { t: "Angkat sisa tentakel dengan pinset/sarung tangan" }, { t: "Analgesia: kompres es atau rendam air panas 45 °C setelah dicuka; parasetamol, opioid bila berat" }, { t: "Observasi ≥ 6 jam — waspadai sindrom Irukandji (30 menit–2 jam kemudian)" }],
		signs: ["Nyeri membakar hebat, bekas garis-garis merah", "Gelisah, sesak, kejang, aritmia, henti jantung", "Irukandji: nyeri punggung/perut/dada hebat tertunda, berkeringat, gelisah, takikardia, hipertensi berat, edema paru"],
		dont: ["Jangan gosok kulit atau pakai pasir", "Jangan bilas air tawar/alkohol/urin — memicu nematosis meletus", "Jangan tunda RJP untuk mencari cuka"],
		rujuk: ["Semua kasus dengan gejala sistemik, Irukandji, nyeri tak terkontrol, atau luas > ½ tungkai", "Antibisa ubur-ubur kotak (CSL) jarang tersedia — rujuk ke RS yang punya ICU"] },
	{ id: "physalia", icon: "🫧", t: "Ubur-ubur api / botol biru (Physalia)", sub: "Kantung biru mengapung, tentakel biru; nyeri tajam, jarang sistemik",
		first: [{ t: "Bilas dengan air laut, angkat tentakel" }, { t: "Rendam air panas 45 °C selama 20 menit (uji dengan tangan penolong)", d: "Paling efektif meredakan nyeri" }, { t: "Bila tidak ada air panas: kompres es dibungkus kain" }, { t: "Antihistamin/steroid topikal untuk reaksi kulit lanjut" }],
		dont: ["Cuka tidak dianjurkan untuk Physalia (bisa memicu pelepasan racun pada sebagian spesies)", "Jangan gosok"], rujuk: ["Sesak, mengi, pingsan → tata laksana anafilaksis"] },
	{ id: "duri", icon: "🐟", t: "Ikan berbisa: ikan batu (lepu), lionfish, pari, sembilang", sub: "Tusukan duri → nyeri luar biasa yang menjalar, bengkak, kadang pingsan", tone: "amber",
		first: [{ t: "Rendam bagian tertusuk di air panas 40–45 °C selama 30–90 menit", d: "Racun protein rusak oleh panas. Uji suhu dengan tangan/tungkai yang SEHAT agar tidak melepuh — pasien mati rasa" }, { t: "Angkat duri yang tampak; irigasi luka", d: "Ikan pari: luka robek dalam — eksplorasi, cuci bersih" }, { t: "Analgesia: blok saraf/infiltrasi lidokain tanpa epinefrin, opioid" }, { t: "Profilaksis tetanus; foto rontgen/USG untuk sisa duri" }, { t: "Antibiotik bila luka dalam/kotor: doksisiklin atau siprofloksasin (cakupan Vibrio)" }],
		signs: ["Ikan batu: bengkak hebat, kulit kebiruan, hipotensi, aritmia, edema paru (jarang)", "Pari: luka dalam di tungkai; tusukan dada/perut bisa fatal"],
		dont: ["Duri pari yang menancap di dada/perut/leher JANGAN dicabut — stabilkan dan rujuk segera", "Jangan torniket ketat"],
		rujuk: ["Gejala sistemik (pingsan, sesak, hipotensi) — antibisa ikan batu (CSL) hanya di RS tertentu", "Luka pari di batang tubuh, sisa duri, infeksi, atau tendon/sendi terlibat"] },
	{ id: "babi", icon: "🦔", t: "Bulu babi (landak laut)", sub: "Duri rapuh patah di kulit; bercak ungu/hitam",
		first: [{ t: "Rendam air panas 40–45 °C 30–90 menit untuk nyeri" }, { t: "Cabut duri yang menonjol dengan pinset — jangan diremas" }, { t: "Duri kecil yang terbenam sering terserap sendiri dalam beberapa hari–minggu" }, { t: "Bercak ungu tanpa duri = pewarna, akan hilang 1–2 hari" }],
		rujuk: ["Duri di sendi/tendon (bisa sinovitis, kekakuan), banyak duri di telapak, tanda infeksi, nodul granuloma berbulan-bulan"] },
	{ id: "kerucut", icon: "🐚", t: "Siput kerucut (cone snail) & gurita cincin biru", sub: "Sengatan kecil hampir tanpa nyeri → kelumpuhan & henti napas", tone: "red",
		first: [{ t: "Balut tekan-imobilisasi (seperti gigitan ular) seluruh anggota gerak + bidai", tone: "red" }, { t: "Pantau napas terus — siapkan bantuan napas (bag-mask) BERJAM-JAM", d: "Pasien bisa sadar penuh meski lumpuh: bicara menenangkan; sedasi bila diintubasi" }, { t: "Rujuk segera ke RS dengan ventilator; tidak ada antibisa" }],
		signs: ["Kebas di sekitar mulut, gangguan bicara/menelan, ptosis, penglihatan ganda", "Kelemahan menjalar → henti napas (dalam 10 menit–beberapa jam)"] },
	{ id: "ular", icon: "🐍", t: "Ular laut", sub: "Gigitan sering tidak nyeri; racun miotoksik & neurotoksik", tone: "red",
		first: [{ t: "Balut tekan-imobilisasi + bidai, pasien jangan berjalan", tone: "red" }, { t: "Observasi minimal 12–24 jam walau tanpa gejala" }, { t: "Periksa: urin (mioglobinuria, coklat), CK, kalium, kreatinin, tes pembekuan 20 menit" }, { t: "Antibisa ular laut (CSL) di RS rujukan — SABU Biofarma TIDAK mencakup ular laut" }, { t: "Hidrasi agresif untuk rabdomiolisis; tangani hiperkalemia" }],
		signs: ["Nyeri & kaku otot menyeluruh (30 mnt–3 jam), urin gelap", "Ptosis, kelumpuhan bulbar, gagal napas", "Henti jantung karena hiperkalemia, gagal ginjal akut"] },
	{ id: "karang", icon: "🪸", t: "Luka karang & infeksi Vibrio", sub: "Luka kecil mudah infeksi; Vibrio vulnificus fatal pada sirosis/imunokompromais",
		first: [{ t: "Cuci luka dengan air bersih/NaCl yang banyak, buang serpihan karang" }, { t: "Antiseptik, tutup longgar; kontrol 24–48 jam" }, { t: "Profilaksis tetanus" }, { t: "Tanda Vibrio (selulitis cepat, bula hemoragik, sepsis): doksisiklin 100 mg 2× + seftriakson/seftazidim IV, debridemen bedah segera" }],
		rujuk: ["Selulitis meluas cepat, bula, nyeri tidak sesuai klinis (curiga fasiitis nekrotikans), pasien sirosis/diabetes"] },
];

export const RACUN: Topic[] = [
	{ id: "ciguatera", icon: "🐠", t: "Ciguatera (ikan karang besar: kerapu, kakap, barakuda)", sub: "Racun tahan panas — dimasak tetap beracun", tone: "amber",
		first: [{ t: "Suportif: antiemetik, cairan, atasi bradikardia (atropin) & hipotensi" }, { t: "Arang aktif 1 g/kg bila < 1–2 jam dan jalan napas aman" }, { t: "Manitol 20% 1 g/kg IV 30–45 menit dapat dipertimbangkan < 48–72 jam pada gejala neurologis berat (bukti terbatas)" }, { t: "Gejala kronis (kesemutan): amitriptilin atau gabapentin" }],
		signs: ["2–12 jam: mual, muntah, diare, kram perut", "Neurologis: kesemutan bibir/ujung jari, gatal, nyeri gigi terasa goyang", "Khas: PEMBALIKAN SENSASI SUHU (dingin terasa panas/terbakar)", "Bradikardia, hipotensi"],
		dont: ["Hindari alkohol, ikan, kacang, kafein beberapa minggu — memicu kekambuhan", "Penyakit bisa berbulan-bulan; edukasi pasien"] },
	{ id: "scombroid", icon: "🐟", t: "Scombroid (histamin: tongkol, cakalang, tuna, kembung yang tidak segar)", sub: "Mirip alergi — dalam menit sampai 1 jam setelah makan",
		first: [{ t: "Antihistamin H1 (difenhidramin 25–50 mg IV/IM atau setirizin oral) + H2 (famotidin/simetidin)" }, { t: "Bronkospasme/hipotensi: tangani seperti anafilaksis (epinefrin IM 0,5 mg)" }, { t: "Biasanya sembuh dalam 12–24 jam" }],
		signs: ["Kemerahan wajah & leher, rasa pedas/logam di mulut", "Sakit kepala berdenyut, berdebar, urtikaria, diare", "Sering beberapa orang yang makan ikan sama"],
		dont: ["Bukan alergi ikan — pasien boleh makan ikan segar lagi; laporkan ke dinas kesehatan bila KLB"] },
	{ id: "buntal", icon: "🐡", t: "Tetrodotoksin (ikan buntal) & keracunan kerang (PSP, pasang merah)", sub: "Kelumpuhan cepat; tidak ada antidot", tone: "red",
		first: [{ t: "Jalan napas & bantuan napas — banyak pasien selamat bila diventilasi 24–48 jam", tone: "red" }, { t: "Arang aktif bila < 1 jam dan jalan napas terlindungi" }, { t: "Atropin untuk bradikardia, cairan/vasopresor untuk hipotensi" }, { t: "Rujuk segera ke RS dengan ventilator" }],
		signs: ["10 menit–6 jam: kebas bibir & lidah, kesemutan menjalar", "Mual, muntah, pusing, bicara pelo", "Kelumpuhan menaik, gagal napas; pupil bisa tetap, pasien bisa sadar"] },
];

export const SELAM: Topic[] = [
	{ id: "dcs", icon: "🤿", t: "Penyakit dekompresi (DCS) & emboli gas arteri (AGE)", sub: "Gelembung nitrogen setelah menyelam; AGE dalam menit setelah naik ke permukaan", tone: "red",
		first: [{ t: "Baringkan datar (terlentang/posisi pemulihan bila muntah); jangan posisi kepala-bawah", tone: "red" }, { t: "OKSIGEN 100% secepatnya (non-rebreather 15 L/mnt atau demand valve) — terus sampai rekompresi, walau gejala membaik" }, { t: "Cairan: oral 1 L/jam bila sadar (tanpa alkohol/kafein), atau NaCl/RL IV — tanpa glukosa" }, { t: "Cegah hipotermia; kateter urin bila retensi" }, { t: "Hubungi pusat hiperbarik/RUBT terdekat; catat profil selam (kedalaman, durasi, kecepatan naik, berhenti dekompresi, komputer selam)" }, { t: "Evakuasi lewat laut/darat; bila udara: kabin bertekanan setara permukaan laut atau terbang < 300 m" }],
		signs: ["DCS tipe I (biasanya < 6 jam): nyeri sendi (bends), kulit belang/marmorata, gatal, bengkak limfatik", "DCS tipe II: kesemutan/lemah tungkai, retensi urin (medula spinalis), vertigo & muntah (telinga dalam), sesak & batuk (chokes)", "AGE (≤ 10 menit setelah naik): pingsan, kejang, hemiparesis, gangguan bicara, henti jantung"],
		dont: ["Jangan rekompresi dalam air kecuali tim terlatih", "Jangan terbang komersial", "Curiga pneumotoraks: dekompresi jarum dulu sebelum masuk ruang hiperbarik"],
		extra: [["Waktu aman terbang setelah menyelam (DAN)", ["Sekali selam tanpa dekompresi: ≥ 12 jam", "Beberapa kali sehari/beberapa hari: ≥ 18 jam", "Selam dengan dekompresi: > 24 jam", "Setelah DCS diterapi: tunggu sesuai saran dokter hiperbarik (umumnya ≥ 72 jam)"]]] },
	{ id: "baro", icon: "👂", t: "Barotrauma (telinga, sinus, paru)", sub: "Akibat perubahan tekanan saat turun/naik",
		first: [{ t: "Telinga tengah (paling sering, saat turun): analgesik, dekongestan, larang menyelam sampai sembuh" }, { t: "Telinga dalam (tuli mendadak, tinitus, vertigo): tirah baring kepala ditinggikan, hindari mengejan, rujuk THT segera" }, { t: "Paru (naik sambil menahan napas): pneumotoraks, emfisema mediastinum, AGE — oksigen 100%, rontgen, rujuk" }, { t: "Sinus & masker: analgesik, dekongestan" }],
		signs: ["Nyeri telinga, darah dari hidung/telinga, pendengaran turun", "Sesak, nyeri dada, krepitasi leher, suara serak (paru)"],
		dont: ["Vertigo + tuli setelah menyelam bisa DCS telinga dalam atau barotrauma — bila ragu, beri oksigen & konsultasi hiperbarik"] },
	{ id: "lain", icon: "⚠️", t: "Narkosis nitrogen, keracunan oksigen & CO", sub: "Masalah di kedalaman atau dari udara tabung",
		first: [{ t: "Narkosis nitrogen (> 30 m): seperti mabuk — hilang saat naik lebih dangkal" }, { t: "Keracunan oksigen (nitrox/kedalaman): kejang di dalam air — naikkan perlahan, jangan tahan napas penyelam" }, { t: "Keracunan CO (kompresor tercemar): sakit kepala, mual, bingung beberapa penyelam — oksigen 100%" }, { t: "Edema paru imersi: sesak & batuk berbuih saat/setelah menyelam — oksigen, posisi duduk, rujuk" }] },
];

const SZ: [string, string, string, Tone][] = [
	["Penyelamatan", "Tidak batuk, auskultasi normal", "Nilai di tempat, boleh pulang bila tanpa keluhan", "green"],
	["Derajat 1", "Batuk, auskultasi normal", "Istirahat, hangatkan, tenangkan; tidak perlu oksigen/RS", "green"],
	["Derajat 2", "Ronki di sebagian lapang paru", "Oksigen nasal 5 L/mnt, hangatkan; observasi di RS 6–24 jam", "amber"],
	["Derajat 3", "Edema paru akut tanpa hipotensi", "Oksigen masker 15 L/mnt, CPAP/intubasi; rawat ICU", "red"],
	["Derajat 4", "Edema paru akut dengan hipotensi", "Oksigen, ventilasi mekanik, cairan kristaloid, vasopresor; ICU", "red"],
	["Derajat 5", "Henti napas, nadi teraba", "Ventilasi segera (bag-mask), lalu tata laksana seperti derajat 4", "red"],
	["Derajat 6", "Henti jantung", "RJP: MULAI 5 napas bantuan, lalu 30:2; AED (keringkan dada); lanjutkan lebih lama bila hipotermia", "red"],
];

const ui = { tab: "sengat", open: "" as string, sz: -1, cyl: "1000", custL: NaN, bar: NaN, flow: 15, hotStart: 0, hotMin: 60, pid: "" };
isianObjek("laut", ui, "cyl custL bar flow");
penunjukPasien("laut", (_h, pid) => { ui.pid = pid; });
const ls = (hub: HubView) => store<{ log: string[] }>(hub, "laut", () => ({ log: [] }));

export function renderLaut(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k"); void ls(hub);
	pageHead(el, { icon: "waves", title: "Darurat laut & penyelaman", sub: "Sengatan ubur-ubur, tusukan ikan batu & bulu babi, ular laut, keracunan ikan (ciguatera, scombroid, buntal), dekompresi, barotrauma, tenggelam, hipotermia", color: "#0369a1" });
	tabs(el, [{ id: "sengat", label: "Sengatan & tusukan", icon: "shell" }, { id: "racun", label: "Keracunan makanan laut", icon: "fish" }, { id: "selam", label: "Penyelaman", icon: "anchor" }, { id: "tenggelam", label: "Tenggelam & hipotermia", icon: "life-buoy" }, { id: "alat", label: "Alat evakuasi", icon: "timer" }], ui.tab, (id) => { ui.tab = id; ui.open = ""; hub.renderPage(); });
	if (ui.tab === "sengat") topics(hub, el, SENGAT);
	else if (ui.tab === "racun") topics(hub, el, RACUN);
	else if (ui.tab === "selam") topics(hub, el, SELAM);
	else if (ui.tab === "tenggelam") drown(hub, el);
	else tools(hub, el);
	note(el, "Catat nomor puskesmas, RS rujukan, dan pusat ruang udara bertekanan tinggi (RUBT) terdekat di menu Kontak & jadwal agar siap saat sinyal terbatas.", "slate");
}

function topics(hub: HubView, el: HTMLElement, list: Topic[]) {
	const g = el.createDiv("mp-laut-grid");
	for (const t of list) {
		const open = ui.open === t.id;
		const c = g.createDiv("mp-laut-card" + (open ? " is-open" : "") + (t.tone ? " is-" + t.tone : ""));
		const h = c.createEl("button", { cls: "mp-laut-h" });
		h.createSpan({ cls: "mp-laut-ic", text: t.icon });
		const tt = h.createDiv("mp-grow"); tt.createDiv({ cls: "mp-strong", text: t.t }); tt.createDiv({ cls: "mp-k-muted", text: t.sub });
		h.onclick = () => { ui.open = open ? "" : t.id; hub.renderPage(); };
		if (!open) continue;
		c.createDiv({ cls: "mp-k-h4", text: "Pertolongan pertama" });
		steps(c, t.first);
		if (t.signs) { c.createDiv({ cls: "mp-k-h4", text: "Gejala & tanda" }); bullets(c, t.signs); }
		if (t.dont) alertBox(c, "amber", "Jangan", t.dont);
		if (t.rujuk) alertBox(c, "red", "Rujuk bila", t.rujuk);
		for (const [k, v] of t.extra ?? []) { c.createDiv({ cls: "mp-k-h4", text: k }); bullets(c, v); }
		const act = c.createDiv("mp-k-row");
		patientSelect(act, hub, ui.pid, (v) => (ui.pid = v));
		btn(act, "Catat ke CPPT", "clipboard-plus", () => addCpptNote(hub, ui.pid, { a: t.t.split(" (")[0], p: t.first.map((x) => x.t).join("; ") }), "soft");
	}
}

function drown(hub: HubView, el: HTMLElement) {
	const c = card(el, { title: "Klasifikasi tenggelam (Szpilman)", icon: "life-buoy", sub: "Ketuk derajat yang sesuai" });
	SZ.forEach(([k, d, tx, tone], i) => {
		const b = c.createEl("button", { cls: "mp-sz-row is-" + tone + (ui.sz === i ? " is-on" : "") });
		b.createSpan({ cls: "mp-sz-k", text: k }); const t = b.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: d }); if (ui.sz === i) t.createDiv({ cls: "mp-k-muted", text: tx });
		b.onclick = () => { ui.sz = i; hub.renderPage(); };
	});
	alertBox(el, "blue", "Prinsip tenggelam", [
		"Masalah utama adalah HIPOKSIA — prioritaskan ventilasi & oksigen, bukan mengeluarkan air (jangan Heimlich/menekan perut).",
		"Imobilisasi leher hanya bila ada riwayat terjun ke air dangkal, trauma, atau tanda cedera.",
		"Semua yang sempat tidak sadar, sesak, atau ronki → observasi di fasilitas ≥ 6–8 jam (edema paru tertunda).",
		"Air tawar vs air laut tidak mengubah tata laksana awal.",
	]);
	const h = card(el, { title: "Hipotermia (sering bersamaan)", icon: "thermometer-snowflake" });
	steps(h, [
		{ t: "Tahap 1 — sadar, menggigil (± 32–35 °C)", d: "Lepas pakaian basah, selimut/kantong tidur, minuman hangat manis, gerak aktif" },
		{ t: "Tahap 2 — kesadaran turun, tidak menggigil (± 28–32 °C)", d: "Tangani sangat hati-hati (risiko VF), posisi horizontal, penghangatan aktif (bungkus hangat di dada/ketiak), cairan IV hangat 40–42 °C", tone: "amber" },
		{ t: "Tahap 3 — tidak sadar, tanda vital ada (< 28 °C)", d: "Seperti tahap 2 + jalan napas; rujuk ke RS dengan ICU/ECMO", tone: "red" },
		{ t: "Tahap 4 — tanpa tanda vital", d: "RJP; maksimal 3 kejut bila VF; epinefrin ditunda sampai > 30 °C; lanjutkan RJP selama evakuasi — 'tidak mati sampai hangat dan tetap mati'", tone: "red" },
	]);
	
}

function tools(hub: HubView, el: HTMLElement) {
	// oksigen
	const o = card(el, { title: "Lama oksigen tabung selama evakuasi", icon: "gauge", sub: "Untuk perjalanan kapal/speedboat ke RS rujukan" });
	const r = o.createDiv("mp-k-row");
	seg(r, [["1000", "1 m³"], ["2000", "2 m³"], ["6000", "6 m³"], ["cust", "Isi sendiri"]], ui.cyl as "1000" | "2000" | "6000" | "cust", (v) => { ui.cyl = v; upd(); }, "Ukuran tabung (gas penuh)");
	const r2 = o.createDiv("mp-k-row");
	num(r2, "Volume air tabung", ui.custL, (v) => { ui.custL = v; upd(); }, { unit: "L", w: "120px", hint: "tertera di leher tabung" });
	num(r2, "Tekanan manometer", ui.bar, (v) => { ui.bar = v; upd(); }, { unit: "bar", w: "130px", hint: "150 bar = penuh (± 2000 psi)" });
	num(r2, "Aliran", ui.flow, (v) => { ui.flow = v; upd(); }, { unit: "L/mnt", w: "110px" });
	const out = o.createDiv();
	const upd = () => {
		out.empty();
		if (!lengkap(ui.bar, ui.flow, ...(ui.cyl === "cust" ? [ui.custL] : []))) { belumHasil(out, "Cukup untuk", "Isi tekanan manometer dan aliran" + (ui.cyl === "cust" ? ", serta volume air tabung" : ""), true); return; }
		const gas = ui.cyl === "cust" ? ui.custL * ui.bar : (+ui.cyl * ui.bar) / 150;
		const usable = gas * 0.9; const min = usable / Math.max(0.5, ui.flow);
		const g = grid(out, 170);
		result(g, { label: "Gas tersedia (90%)", value: fmtN(usable, 0), unit: "L", tone: "blue", icon: "cylinder" });
		result(g, { label: "Cukup untuk", value: min >= 60 ? `${Math.floor(min / 60)} j ${Math.round(min % 60)} m` : `${Math.round(min)} menit`, tone: min < 60 ? "red" : min < 120 ? "amber" : "green", icon: "clock", big: true });
		note(out, "Tambahkan cadangan ≥ 30% dari perkiraan lama perjalanan. DCS/AGE butuh oksigen 100% terus-menerus (NRM 15 L/mnt) — siapkan lebih dari satu tabung.", "amber");
	};
	upd();
	// timer air panas
	const t = card(el, { title: "Timer rendam air panas (racun ikan/ubur-ubur)", icon: "timer" });
	const tr = t.createDiv("mp-k-row");
	seg(tr, [["20", "20 mnt (Physalia)"], ["30", "30 mnt"], ["60", "60 mnt"], ["90", "90 mnt"]], String(ui.hotMin) as "20" | "30" | "60" | "90", (v) => { ui.hotMin = +v; }, "Durasi");
	const disp = t.createDiv({ cls: "mp-laut-timer", text: ui.hotStart ? "" : mmss(ui.hotMin * 60000) });
	const tick = () => { if (!ui.hotStart) return; const left = ui.hotMin * 60000 - (Date.now() - ui.hotStart); disp.setText(mmss(left)); if (left <= 0) { ui.hotStart = 0; disp.setText("Selesai"); play("chime"); } };
	ticker(disp, 1000, tick); tick();
	const ta = t.createDiv("mp-k-row");
	btn(ta, ui.hotStart ? "Ulang" : "Mulai", "play", () => { ui.hotStart = Date.now(); hub.renderPage(); }, "primary");
	btn(ta, "Henti", "square", () => { ui.hotStart = 0; hub.renderPage(); }, "ghost");
	bullets(t, ["Air 40–45 °C — uji dengan tangan penolong/anggota tubuh pasien yang sehat.", "Tambah air panas berkala agar suhu stabil.", "Hentikan bila nyeri hilang; boleh diulang bila nyeri kambuh."]);
}
