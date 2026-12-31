/**
 * MedPro 1.2 — Panduan antibiotik empiris dewasa: pilihan per infeksi, alternatif alergi penisilin, penyesuaian ginjal (CrCl),
 * dan antibiogram lokal yang diisi sendiri dari data RS (memberi peringatan bila kepekaan < 80%).
 * Rujukan: IDSA/ATS CAP 2019, IDSA cUTI 2025 & ISK 2010, IDSA SSTI 2014, IDSA meningitis 2004/ESCMID 2016, Surviving Sepsis 2021,
 * Sanford Guide 2025, PPK Kemenkes & PPRA. Selalu sesuaikan pola kuman & kebijakan PPRA RS.
 */
import { isianObjek } from "./shell/state";
import type { HubView } from "./hub-view";
import { alertBox, badge, btn, card, fmtN, note, num, pageHead, result, save, searchBox, seg, store, table, tabs, text, toggle, Tone } from "./kit";
import { nrm } from "./med-ui";
import { tanya } from "./ui/ds";

interface Abx { id: string; name: string; grp: string; first: string[]; alt?: string[]; allergy: string[]; dur: string; notes?: string[]; org?: string }
export const INFEKSI: Abx[] = [
	{ id: "cap-oral", grp: "Pernapasan", name: "Pneumonia komunitas — rawat jalan", first: ["Tanpa komorbid: amoksisilin 1 g PO 3x/hari", "atau doksisiklin 100 mg PO 2x/hari"], alt: ["Komorbid (PPOK, DM, gagal ginjal/jantung, alkohol): amoksisilin-klavulanat 875/125 mg 2x + azitromisin 500 mg hari 1 lalu 250 mg/hari (atau doksisiklin)", "atau levofloksasin 750 mg PO 1x/hari"], allergy: ["Doksisiklin 100 mg 2x/hari", "Levofloksasin 750 mg 1x/hari / moksifloksasin 400 mg 1x/hari"], dur: "Minimal 5 hari dan stabil klinis ≥ 48 jam", notes: ["Nilai keparahan dengan CURB-65 (Kalkulator klinis).", "Curigai TB bila batuk > 2 minggu — hindari kuinolon sebelum TB disingkirkan."], org: "S. pneumoniae, H. influenzae, atipik" },
	{ id: "cap-ward", grp: "Pernapasan", name: "Pneumonia komunitas — rawat inap", first: ["Seftriakson 1–2 g IV 1x/hari + azitromisin 500 mg IV/PO 1x/hari", "atau levofloksasin 750 mg IV 1x/hari (monoterapi)"], alt: ["ICU: seftriakson + azitromisin atau + levofloksasin", "Risiko Pseudomonas: piperasilin-tazobaktam 4,5 g IV/6 jam atau sefepim 2 g IV/8 jam atau meropenem 1 g IV/8 jam", "Risiko MRSA: + vankomisin 15–20 mg/kg IV/8–12 jam"], allergy: ["Levofloksasin 750 mg IV 1x/hari", "Alergi berat β-laktam + Pseudomonas: aztreonam 2 g/8 jam + levofloksasin"], dur: "5–7 hari", org: "S. pneumoniae, atipik, Klebsiella" },
	{ id: "hap", grp: "Pernapasan", name: "Pneumonia nosokomial / VAP", first: ["Piperasilin-tazobaktam 4,5 g IV/6 jam", "atau sefepim 2 g IV/8 jam", "atau meropenem 1 g IV/8 jam (risiko ESBL/MDR)"], alt: ["Risiko tinggi mortalitas/MDR: tambah amikasin 15–20 mg/kg/hari", "Risiko MRSA: + vankomisin"], allergy: ["Aztreonam 2 g IV/8 jam + vankomisin", "Levofloksasin 750 mg IV"], dur: "7 hari", notes: ["Sesuaikan dengan antibiogram ICU/ruangan & kultur."], org: "P. aeruginosa, K. pneumoniae, Acinetobacter, S. aureus" },
	{ id: "pharyng", grp: "Pernapasan", name: "Faringitis streptokokus", first: ["Amoksisilin 500 mg PO 2x/hari atau 1 g 1x/hari", "atau benzatin penisilin G 1,2 juta IU IM dosis tunggal"], allergy: ["Sefaleksin 500 mg 2x/hari (alergi ringan)", "Azitromisin 500 mg hari 1 lalu 250 mg/hari × 4 hari", "Klindamisin 300 mg 3x/hari"], dur: "10 hari (azitromisin 5 hari)", notes: ["Gunakan skor Centor/McIsaac; sebagian besar faringitis viral."] },
	{ id: "sinus", grp: "Pernapasan", name: "Rinosinusitis bakterial akut", first: ["Amoksisilin-klavulanat 500/125 mg PO 3x/hari atau 875/125 mg 2x/hari"], allergy: ["Doksisiklin 100 mg 2x/hari", "Levofloksasin 500 mg 1x/hari"], dur: "5–7 hari", notes: ["Antibiotik bila gejala > 10 hari, berat (demam ≥ 39 °C + nyeri wajah ≥ 3 hari), atau memburuk lagi."] },
	{ id: "isk-sist", grp: "Saluran kemih", name: "Sistitis akut non-komplikata (wanita)", first: ["Nitrofurantoin 100 mg PO 2x/hari × 5 hari", "atau fosfomisin 3 g PO dosis tunggal"], alt: ["Kotrimoksazol 960 mg 2x/hari × 3 hari (bila resistensi lokal < 20%)", "Sefiksim 400 mg 1x/hari × 5–7 hari"], allergy: ["Nitrofurantoin / fosfomisin (bukan β-laktam)"], dur: "3–5 hari", notes: ["Hindari kuinolon untuk sistitis sederhana (simpan untuk infeksi berat)."], org: "E. coli, Klebsiella" },
	{ id: "pielo", grp: "Saluran kemih", name: "Pielonefritis / ISK komplikata", first: ["Rawat jalan: siprofloksasin 500 mg 2x/hari × 7 hari atau levofloksasin 750 mg 1x/hari × 5 hari (bila resistensi lokal < 10%), dapat diawali seftriakson 1 g IV dosis tunggal", "Rawat inap: seftriakson 1–2 g IV 1x/hari"], alt: ["Risiko ESBL (riwayat ESBL, antibiotik ≤ 3 bulan, rawat inap): ertapenem 1 g IV 1x/hari atau meropenem 1 g IV/8 jam", "Syok/urosepsis: piperasilin-tazobaktam atau meropenem ± amikasin"], allergy: ["Levofloksasin / siprofloksasin", "Gentamisin 5–7 mg/kg 1x/hari / amikasin"], dur: "7 hari (kuinolon 5–7 hari; β-laktam 10–14 hari)", org: "E. coli, Klebsiella, Proteus, Enterococcus" },
	{ id: "isk-hamil", grp: "Saluran kemih", name: "ISK / bakteriuria pada kehamilan", first: ["Sefaleksin 500 mg PO 2–4x/hari", "atau amoksisilin-klavulanat 500/125 mg 3x/hari", "atau nitrofurantoin 100 mg 2x/hari (hindari aterm/38+ minggu)"], alt: ["Pielonefritis: seftriakson 1–2 g IV 1x/hari, rawat inap"], allergy: ["Nitrofurantoin (bukan aterm)", "Fosfomisin 3 g dosis tunggal"], dur: "5–7 hari; pielonefritis 10–14 hari", notes: ["Hindari kuinolon & tetrasiklin; kotrimoksazol hindari TM1 & aterm.", "Skrining & obati bakteriuria asimtomatik pada kehamilan."] },
	{ id: "sepsis", grp: "Sepsis", name: "Sepsis / syok septik, sumber belum jelas", first: ["Komunitas: seftriakson 2 g IV 1x/hari (+ azitromisin bila curiga paru)", "Risiko MDR/nosokomial: piperasilin-tazobaktam 4,5 g IV/6 jam atau meropenem 1 g IV/8 jam"], alt: ["Risiko MRSA: + vankomisin 25–30 mg/kg loading", "Syok + risiko MDR gram negatif: tambah amikasin 25 mg/kg dosis tunggal", "Curiga infeksi jamur (imunokompromais, TPN): pertimbangkan flukonazol/ekinokandin"], allergy: ["Aztreonam 2 g IV/8 jam + vankomisin ± metronidazol", "Levofloksasin + metronidazol (komunitas)"], dur: "7–10 hari, sesuaikan sumber", notes: ["Berikan antibiotik DALAM 1 JAM, ambil kultur darah 2 set sebelum antibiotik bila tidak menunda.", "Resusitasi cairan 30 mL/kg kristaloid pada hipotensi/laktat ≥ 4; norepinefrin bila MAP < 65.", "De-eskalasi setelah kultur keluar (48–72 jam)."] },
	{ id: "fn", grp: "Sepsis", name: "Neutropenia febril", first: ["Sefepim 2 g IV/8 jam", "atau piperasilin-tazobaktam 4,5 g IV/6 jam", "atau meropenem 1 g IV/8 jam"], alt: ["Tambah vankomisin bila: infeksi kateter, kulit/jaringan lunak, pneumonia, hemodinamik tidak stabil"], allergy: ["Aztreonam + vankomisin", "Siprofloksasin + klindamisin (risiko rendah, rawat jalan)"], dur: "Sampai bebas demam ≥ 48 jam & neutrofil > 500", notes: ["ANC < 500/µL + demam ≥ 38,3 °C sekali atau ≥ 38 °C > 1 jam."] },
	{ id: "cellulitis", grp: "Kulit & jaringan lunak", name: "Selulitis / erisipelas (non-purulen)", first: ["Sefaleksin 500 mg PO 4x/hari", "atau dikloksasilin 500 mg PO 4x/hari", "Berat/IV: sefazolin 1–2 g IV/8 jam"], alt: ["Purulen/abses/curiga MRSA: insisi-drainase + kotrimoksazol 960–1920 mg 2x/hari atau doksisiklin 100 mg 2x/hari atau klindamisin 300–450 mg 3x/hari", "Berat dengan MRSA: vankomisin"], allergy: ["Klindamisin 300–450 mg PO 3x/hari", "Purulen: doksisiklin 100 mg 2x/hari atau kotrimoksazol"], dur: "5–6 hari, perpanjang bila belum membaik", notes: ["Tandai batas kemerahan; elevasi tungkai; obati tinea pedis.", "Curigai fasiitis nekrotikans bila nyeri tak sebanding, krepitasi, syok → bedah segera + pip-tazo + klindamisin + vankomisin."] },
	{ id: "dfi", grp: "Kulit & jaringan lunak", name: "Infeksi kaki diabetik", first: ["Ringan: sefaleksin 500 mg 4x/hari atau amoksisilin-klavulanat 875/125 mg 2x/hari", "Sedang–berat: amoksisilin-klavulanat IV / seftriakson 2 g + metronidazol 500 mg IV/8 jam / piperasilin-tazobaktam"], allergy: ["Klindamisin + siprofloksasin/levofloksasin"], dur: "1–2 minggu (jaringan lunak); osteomielitis 6 minggu", notes: ["Debridemen, offloading, evaluasi vaskular; foto polos untuk osteomielitis."] },
	{ id: "bite", grp: "Kulit & jaringan lunak", name: "Gigitan hewan / manusia", first: ["Amoksisilin-klavulanat 875/125 mg PO 2x/hari"], allergy: ["Doksisiklin + metronidazol", "Kotrimoksazol + klindamisin"], dur: "Profilaksis 3–5 hari; terapi 7–14 hari", notes: ["Lihat Rabies di menu Penyakit tropis; profilaksis tetanus."] },
	{ id: "mening", grp: "Sistem saraf", name: "Meningitis bakterial (dewasa)", first: ["Seftriakson 2 g IV/12 jam + vankomisin 15–20 mg/kg IV/8–12 jam", "Usia > 50 tahun, hamil, imunokompromais, alkohol: + ampisilin 2 g IV/4 jam (Listeria)"], alt: ["Pasca bedah saraf/trauma tembus: vankomisin + sefepim/meropenem"], allergy: ["Vankomisin + moksifloksasin 400 mg IV (± kotrimoksazol untuk Listeria)", "Kloramfenikol 1 g IV/6 jam (bila lain tidak ada)"], dur: "Pneumokokus 10–14 hari; meningokokus 7 hari; Listeria 21 hari", notes: ["Deksametason 0,15 mg/kg IV/6 jam × 4 hari, mulai sebelum/bersama dosis antibiotik pertama.", "JANGAN tunda antibiotik untuk CT/LP; ambil kultur darah dulu."], org: "S. pneumoniae, N. meningitidis, Listeria" },
	{ id: "typhoid", grp: "Saluran cerna", name: "Demam tifoid", first: ["Seftriakson 2 g IV 1x/hari × 7–14 hari", "atau azitromisin 1 g hari 1 lalu 500 mg PO 1x/hari × 7 hari (tanpa komplikasi)"], alt: ["Sefiksim 200 mg PO 2x/hari × 10–14 hari", "Kloramfenikol 500 mg PO/IV 4x/hari × 14 hari (pantau leukosit)", "Levofloksasin 500–750 mg 1x/hari (bila sensitif; resistensi kuinolon meningkat)"], allergy: ["Azitromisin", "Kloramfenikol"], dur: "7–14 hari", notes: ["Tifoid berat (ensefalopati/syok): deksametason 3 mg/kg lalu 1 mg/kg/6 jam × 48 jam.", "Waspadai perdarahan & perforasi usus minggu ke-2–3."] },
	{ id: "iai", grp: "Saluran cerna", name: "Infeksi intraabdomen (peritonitis, apendisitis perforasi)", first: ["Ringan–sedang: seftriakson 2 g IV 1x/hari + metronidazol 500 mg IV/8 jam", "Berat / nosokomial: piperasilin-tazobaktam 4,5 g IV/6 jam atau meropenem 1 g IV/8 jam"], allergy: ["Siprofloksasin 400 mg IV/12 jam + metronidazol", "Aztreonam + metronidazol + vankomisin (berat)"], dur: "4 hari setelah kontrol sumber adekuat", notes: ["Kontrol sumber (operasi/drainase) adalah kunci."] },
	{ id: "biliary", grp: "Saluran cerna", name: "Kolangitis / kolesistitis akut", first: ["Seftriakson 2 g IV 1x/hari + metronidazol 500 mg IV/8 jam", "Berat (Tokyo grade III): piperasilin-tazobaktam / meropenem"], allergy: ["Siprofloksasin + metronidazol"], dur: "4–7 hari setelah kontrol sumber (drainase bilier/kolesistektomi)" },
	{ id: "diare", grp: "Saluran cerna", name: "Diare infeksius (disentri, kolera, amebiasis)", first: ["Disentri (darah + demam): azitromisin 500 mg 1x/hari × 3 hari (anak 10 mg/kg) atau siprofloksasin 500 mg 2x/hari × 3 hari", "Kolera: doksisiklin 300 mg dosis tunggal atau azitromisin 1 g dosis tunggal", "Amebiasis: metronidazol 500–750 mg 3x/hari × 7–10 hari"], allergy: ["Bukan β-laktam — pilihan sama"], dur: "Lihat pilihan", notes: ["Mayoritas diare akut tidak perlu antibiotik: oralit, zink (anak 10–20 mg × 10 hari), makan biasa."] },
	{ id: "gono", grp: "IMS", name: "Gonore / uretritis / servisitis", first: ["Seftriakson 500 mg IM dosis tunggal (≥ 150 kg: 1 g)", "+ doksisiklin 100 mg 2x/hari × 7 hari bila klamidia belum disingkirkan"], allergy: ["Gentamisin 240 mg IM + azitromisin 2 g PO dosis tunggal"], dur: "Dosis tunggal (+ 7 hari doksisiklin)", notes: ["Obati pasangan; tes HIV & sifilis."] },
	{ id: "syph", grp: "IMS", name: "Sifilis (primer/sekunder/laten dini)", first: ["Benzatin penisilin G 2,4 juta IU IM dosis tunggal"], alt: ["Laten lanjut/tak diketahui: 2,4 juta IU IM tiap minggu × 3"], allergy: ["Doksisiklin 100 mg 2x/hari × 14 hari (hamil: desensitisasi penisilin)"], dur: "Dosis tunggal" },
	{ id: "lepto", grp: "Lain", name: "Leptospirosis", first: ["Ringan: doksisiklin 100 mg 2x/hari × 7 hari atau amoksisilin 500 mg 3x/hari", "Berat (Weil): penisilin G 1,5 juta IU IV/6 jam atau seftriakson 1 g IV 1x/hari × 7 hari"], allergy: ["Doksisiklin / azitromisin"], dur: "7 hari", notes: ["Profilaksis setelah pajanan banjir: doksisiklin 200 mg dosis tunggal."] },
];

const RENAL: [string, string, string, string, string][] = [
	["Amoksisilin", "Normal", "250–500 mg/8–12 jam", "250–500 mg/12 jam", "250–500 mg/24 jam"],
	["Amoksisilin-klavulanat", "Normal", "Normal (hindari 875 mg bila < 30)", "250–500 mg/12 jam", "250–500 mg/24 jam"],
	["Sefazolin", "Normal", "1–2 g/8 jam", "1 g/12 jam", "1 g/24 jam"],
	["Seftriakson", "Normal", "Normal", "Normal", "Normal (maks 2 g/hari bila gagal hati+ginjal)"],
	["Sefepim", "Normal", "2 g/12 jam", "1 g/24 jam", "500 mg/24 jam"],
	["Piperasilin-tazobaktam", "Normal", "Normal", "2,25 g/6 jam (CrCl 20–40: 3,375 g/6 jam)", "2,25 g/8 jam"],
	["Meropenem", "Normal", "1 g/12 jam", "500 mg/12 jam", "500 mg/24 jam"],
	["Ertapenem", "Normal", "Normal", "500 mg/24 jam", "500 mg/24 jam"],
	["Siprofloksasin", "Normal", "Normal", "250–500 mg PO/12–24 jam", "250–500 mg/24 jam"],
	["Levofloksasin 750", "Normal", "750 mg/48 jam", "750 mg lalu 500 mg/48 jam", "750 mg lalu 500 mg/48 jam"],
	["Kotrimoksazol", "Normal", "Normal", "50% dosis (CrCl 15–30)", "Hindari (< 15)"],
	["Nitrofurantoin", "Normal", "Hindari bila < 45 (relatif)", "Hindari", "Hindari"],
	["Vankomisin", "Loading 25 mg/kg", "TDM — interval diperpanjang (12–24 jam)", "TDM — 24–48 jam", "Dosis berdasarkan kadar"],
	["Gentamisin (sekali sehari)", "5–7 mg/kg/24 jam", "5 mg/kg/36 jam", "5 mg/kg/48 jam", "Dosis berdasarkan kadar"],
	["Amikasin", "15–20 mg/kg/24 jam", "15 mg/kg/36 jam", "15 mg/kg/48 jam", "Berdasarkan kadar"],
	["Metronidazol", "Normal", "Normal", "Normal", "Normal (HD: dosis setelah dialisis)"],
	["Azitromisin / doksisiklin / klindamisin", "Normal", "Normal", "Normal", "Normal"],
	["Flukonazol", "Normal", "50% dosis (≤ 50)", "50% dosis", "50% dosis / setelah HD"],
	["Asiklovir IV", "5–10 mg/kg/8 jam", "/12 jam", "/24 jam", "50% /24 jam"],
];
const ORG = ["E. coli", "K. pneumoniae", "P. aeruginosa", "A. baumannii", "S. aureus (MSSA)", "MRSA", "Enterococcus spp."];
const ABX = ["Ampisilin", "Amoksisilin-klavulanat", "Seftriakson", "Sefepim", "Piperasilin-tazobaktam", "Meropenem", "Siprofloksasin", "Levofloksasin", "Gentamisin", "Amikasin", "Kotrimoksazol", "Nitrofurantoin", "Vankomisin", "Oksasilin", "Klindamisin"];
interface AS { abg: Record<string, Record<string, number>>; abgName: string; abgYear: string; crcl: number }
const ui = { tab: "infeksi", q: "", grp: "", allergy: false, open: "" };
isianObjek("abx", ui, "allergy");
const as = (hub: HubView) => store<AS>(hub, "abx", () => ({ abg: {}, abgName: "", abgYear: "", crcl: NaN }));

export function renderAbx(hub: HubView, el: HTMLElement) {
	const s = as(hub);
	pageHead(el, { icon: "shield-plus", title: "Antibiotik empiris", sub: "Pilihan per jenis infeksi dengan alternatif alergi penisilin, penyesuaian dosis ginjal, dan antibiogram lokal yang bisa Anda isi sendiri", color: "#0f766e" });
	tabs(el, [{ id: "infeksi", label: "Per infeksi", icon: "list" }, { id: "ginjal", label: "Dosis ginjal", icon: "filter" }, { id: "abg", label: "Antibiogram lokal", icon: "layout-grid" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "infeksi") infeksi(hub, el, s);
	else if (ui.tab === "ginjal") ginjal(hub, el, s);
	else abg(hub, el, s);
	note(el, "Panduan empiris untuk dewasa dengan fungsi hati normal. Ambil kultur sebelum antibiotik bila memungkinkan, de-eskalasi setelah hasil kultur, dan ikuti kebijakan PPRA/antibiogram RS.", "amber");
}
function lowSens(s: AS, line: string): string[] {
	const out: string[] = [];
	for (const org of ORG) for (const ab of ABX) { const v = s.abg[org]?.[ab]; if (v !== undefined && v < 80 && nrm(line).includes(nrm(ab).split(" ")[0])) out.push(`${ab} vs ${org}: ${v}% sensitif`); }
	return [...new Set(out)];
}
function infeksi(hub: HubView, el: HTMLElement, s: AS) {
	const top = el.createDiv("mp-k-row");
	toggle(top, "Pasien alergi penisilin", ui.allergy, (v) => { ui.allergy = v; draw(); }, "Tampilkan alternatif non-β-laktam di atas");
	const sb = searchBox(el, "Cari infeksi (pneumonia, ISK, sepsis, selulitis, meningitis, tifoid…)", ui.q, (q) => { ui.q = q; draw(); });
	sb.addClass("mp-abx-q");
	const chips = el.createDiv("mp-k-chips");
	const groups = ["", ...new Set(INFEKSI.map((x) => x.grp))];
	for (const g of groups) { const b = chips.createEl("button", { cls: "mp-k-chip" + (ui.grp === g ? " is-on" : ""), text: g || "Semua" }); b.onclick = () => { ui.grp = g; chips.querySelectorAll(".mp-k-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; }
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		const q = nrm(ui.q);
		const list = INFEKSI.filter((x) => (!ui.grp || x.grp === ui.grp) && (!q || nrm(x.name + " " + x.grp + " " + (x.org ?? "")).includes(q)));
		for (const x of list) {
			const c = card(body, { title: x.name, icon: "shield-plus", sub: x.grp + (x.org ? " · " + x.org : "") });
			const sec = (t: string, items: string[], tone: Tone) => { const d = c.createDiv("mp-abx-sec is-" + tone); d.createDiv({ cls: "mp-abx-sec-h", text: t }); const u = d.createEl("ul"); for (const i of items) u.createEl("li", { text: i }); };
			if (ui.allergy) sec("Alergi penisilin", x.allergy, "amber");
			sec("Pilihan pertama", x.first, "green");
			if (x.alt?.length) sec("Alternatif / kondisi khusus", x.alt, "blue");
			if (!ui.allergy) sec("Alergi penisilin", x.allergy, "amber");
			const meta = c.createDiv("mp-k-chips"); badge(meta, "⏱ Durasi: " + x.dur);
			if (x.notes?.length) { const u = c.createEl("ul", { cls: "mp-k-ul mp-k-muted" }); for (const n of x.notes) u.createEl("li", { text: n }); }
			const low = lowSens(s, [...x.first, ...(x.alt ?? [])].join(" "));
			if (low.length) alertBox(c, "red", "Antibiogram lokal: kepekaan < 80%", low);
		}
		if (!list.length) body.createDiv({ cls: "mp-k-muted", text: "Tidak ditemukan." });
	};
	draw();
}
function ginjal(hub: HubView, el: HTMLElement, s: AS) {
	const b = card(el, { title: "Fungsi ginjal", icon: "filter" });
	const r = b.createDiv("mp-k-row");
	let age = 60, w = 60, scr = 1, sex: "L" | "P" = "L";
	const calc = () => { const c = ((140 - age) * w) / (72 * scr) * (sex === "P" ? 0.85 : 1); s.crcl = Math.round(c); save(hub); upd(); };
	num(r, "Usia", age, (v) => { age = v; calc(); }, { unit: "th", w: "90px" });
	num(r, "BB", w, (v) => { w = v; calc(); }, { unit: "kg", w: "90px" });
	num(r, "Kreatinin", scr, (v) => { scr = v; calc(); }, { unit: "mg/dL", w: "120px" });
	seg(r, [["L", "L"], ["P", "P"]], sex, (v) => { sex = v; calc(); }, "JK");
	num(r, "atau CrCl langsung", s.crcl, (v) => { s.crcl = v; save(hub); upd(); }, { unit: "mL/mnt", w: "150px" });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const c = s.crcl;
		const col = !isFinite(c) ? -1 : c > 50 ? 1 : c >= 30 ? 2 : c >= 10 ? 3 : 4;
		if (isFinite(c)) result(out, { label: "CrCl (Cockcroft–Gault)", value: fmtN(c, 0), unit: "mL/menit", tone: c > 50 ? "green" : c >= 30 ? "amber" : "red", sub: col === 1 ? "Kolom > 50" : col === 2 ? "Kolom 30–50" : col === 3 ? "Kolom 10–29" : "Kolom < 10 / hemodialisis" });
		const t = table(out, ["Antibiotik", "CrCl > 50", "30–50", "10–29", "< 10 / HD"], RENAL.map((x) => [...x]));
		if (col > 0) t.querySelectorAll("tr").forEach((tr) => { const td = tr.children[col] as HTMLElement | undefined; td?.addClass("is-hl-col"); });
	};
	upd();
}
function abg(hub: HubView, el: HTMLElement, s: AS) {
	const b = card(el, { title: "Antibiogram lokal (% sensitif)", icon: "layout-grid", sub: "Isi dari laporan mikrobiologi/PPRA RS Anda. Nilai < 80% ditandai merah dan memunculkan peringatan pada panduan infeksi." });
	const r = b.createDiv("mp-k-row");
	text(r, "Nama RS / unit", s.abgName, (v) => { s.abgName = v; save(hub); });
	text(r, "Periode", s.abgYear, (v) => { s.abgYear = v; save(hub); }, { ph: "2025", w: "120px" });
	const wrap = b.createDiv("mp-k-tablewrap");
	const t = wrap.createEl("table", { cls: "mp-k-table mp-abg" });
	const hr = t.createEl("thead").createEl("tr"); hr.createEl("th", { text: "Antibiotik \\ Kuman" }); for (const o of ORG) hr.createEl("th", { text: o });
	const tb = t.createEl("tbody");
	for (const ab of ABX) {
		const tr = tb.createEl("tr"); tr.createEl("td", { text: ab, cls: "mp-strong" });
		for (const o of ORG) {
			const td = tr.createEl("td"); const i = td.createEl("input", { type: "text", cls: "mp-abg-in", attr: { inputmode: "numeric", placeholder: "–" } });
			const v = s.abg[o]?.[ab]; if (v !== undefined) i.value = String(v);
			const tone = () => { const n = parseFloat(i.value); td.toggleClass("is-red", isFinite(n) && n < 80); td.toggleClass("is-amber", isFinite(n) && n >= 80 && n < 90); td.toggleClass("is-green", isFinite(n) && n >= 90); };
			tone();
			i.oninput = () => { const n = parseFloat(i.value); s.abg[o] ??= {}; if (isFinite(n)) s.abg[o][ab] = Math.max(0, Math.min(100, n)); else delete s.abg[o][ab]; save(hub); tone(); };
		}
	}
	const a = el.createDiv("mp-k-row");
	btn(a, "Kosongkan antibiogram", "trash-2", async () => { if (await tanya("Hapus semua nilai antibiogram?")) { s.abg = {}; save(hub); hub.renderPage(); } }, "ghost");
}
