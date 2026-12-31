/**
 * MedPro 1.2 — Penyakit tropis Indonesia: malaria (DHP + primakuin, artesunat), TB (OAT KDT dewasa & anak), kusta (MDT),
 * cairan DBD sesuai fase/derajat, profilaksis rabies pasca pajanan (VAR/SAR), dan demam tifoid (2.1).
 * Rujukan: Buku Saku Tata Laksana Kasus Malaria (Kemenkes 2020) & WHO Guidelines for Malaria (2023); PNPK Tata Laksana TB (Kemenkes 2020)
 * & Petunjuk Teknis TB Anak (2023); Pedoman Nasional Pencegahan & Pengendalian Kusta (Kemenkes 2019), WHO 2018;
 * Pedoman Diagnosis & Tata Laksana DBD (Kemenkes 2017), WHO SEARO 2011; Pedoman Penanggulangan Rabies (Kemenkes 2019), WHO 2018.
 */
import { isianObjek } from "./shell/state";
import { tbKontak } from "./f-g5";
import type { HubView } from "./hub-view";
import { tifoid } from "./f-tifoid";
import { alertBox, bullets, card, fmtN, grid, kv, note, num, pageHead, result, save, seg, select, steps, store, table, tabs, toggle, Tone } from "./kit";

const ui = { tab: "malaria" };
interface TS { w: number; ageY: number }
const ts = (hub: HubView) => store<TS>(hub, "tropis", () => ({ w: 50, ageY: 25 }));
const M = { sp: "f" as "f" | "v" | "o" | "m" | "k" | "mix", preg: "0" as "0" | "1" | "2", severe: false, g6pd: false }; isianObjek("tropis.malaria", M);
const T = { cat: "dewasa" as "dewasa" | "anak" }; isianObjek("tropis.tb", T);
const K = { type: "PB" as "PB" | "MB" };
const DB = { stage: "1" as "1" | "2" | "3" | "4", hctUp: true }; isianObjek("tropis.dbd", DB);
const RB = { animal: "anjing", exp: "", hist: false, loc: false }; isianObjek("tropis.rabies", RB);

export function renderTropis(hub: HubView, el: HTMLElement) {
	const s = ts(hub);
	pageHead(el, { icon: "bug", title: "Penyakit tropis Indonesia", sub: "Dosis berbasis berat badan untuk malaria, TB, dan kusta; cairan DBD sesuai fase; dan pohon keputusan profilaksis rabies — mengacu pedoman Kemenkes", color: "#65a30d" });
	tabs(el, [{ id: "malaria", label: "Malaria", icon: "bug" }, { id: "tb", label: "TB (OAT)", icon: "wind" }, { id: "kusta", label: "Kusta", icon: "hand" }, { id: "dbd", label: "DBD", icon: "droplets" }, { id: "rabies", label: "Rabies", icon: "dog" }, { id: "tifoid", label: "Tifoid", icon: "thermometer" }, { id: "tpt", label: "TB kontak & TPT", icon: "users" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	const bb = el.createDiv("mp-k-card mp-tr-pt").createDiv("mp-k-card-b mp-k-row");
	num(bb, "Berat badan", s.w, (v) => { if (v > 0) { s.w = v; save(hub); draw(); } }, { tetap: () => s.w, unit: "kg", w: "120px" });
	num(bb, "Usia", s.ageY, (v) => { if (v >= 0) { s.ageY = v; save(hub); draw(); } }, { tetap: () => s.ageY, unit: "tahun", w: "110px" });
	const body = el.createDiv();
	const draw = () => { body.empty(); if (ui.tab === "tpt") return tbKontak(hub, body); ({ malaria, tb, kusta, dbd, rabies, tifoid } as Record<string, (h: HubView, e: HTMLElement, s: TS, d: () => void) => void>)[ui.tab](hub, body, s, draw); };
	draw();
	note(el, "Ringkasan pedoman nasional untuk membantu di lapangan. Periksa pembaruan pedoman program (Malaria, TB, Kusta, Zoonosis) dan ketersediaan obat di fasilitas Anda.", "amber");
}

// ------------------------------------------------------------------ MALARIA
const DHP_BANDS: [number, number, string, number][] = [[0, 5, "< 5 kg", 0.33], [5, 8, "5–< 8 kg", 0.5], [8, 11, "8–< 11 kg", 0.75], [11, 17, "11–< 17 kg", 1], [17, 25, "17–< 25 kg", 1.5], [25, 36, "25–< 36 kg", 2], [36, 60, "36–< 60 kg", 3], [60, 80, "60–< 80 kg", 4], [80, 999, "≥ 80 kg", 5]];
function malaria(hub: HubView, el: HTMLElement, s: TS, draw: () => void) {
	const b = card(el, { title: "Pasien & jenis plasmodium", icon: "bug" });
	seg(b, [["f", "P. falciparum"], ["v", "P. vivax"], ["o", "P. ovale"], ["m", "P. malariae"], ["k", "P. knowlesi"], ["mix", "Campuran"]], M.sp, (v) => { M.sp = v; draw(); }, "Spesies");
	seg(b, [["0", "Tidak hamil"], ["1", "Hamil TM 1"], ["2", "Hamil TM 2–3"]], M.preg, (v) => { M.preg = v; draw(); }, "Kehamilan");
	const r = b.createDiv("mp-k-row");
	toggle(r, "Malaria berat / tidak bisa minum obat", M.severe, (v) => { M.severe = v; draw(); });
	toggle(r, "Defisiensi G6PD", M.g6pd, (v) => { M.g6pd = v; draw(); });
	const w = s.w, ageM = s.ageY * 12;
	if (M.severe) {
		const dose = (w < 20 ? 3 : 2.4) * w;
		alertBox(el, "red", "MALARIA BERAT — artesunat intravena", [`Artesunat ${w < 20 ? "3" : "2,4"} mg/kg = ${fmtN(dose, 0)} mg IV pada jam 0, 12, 24, lalu tiap 24 jam`, `Sediaan 60 mg: larutkan dengan 1 mL natrium bikarbonat 5%, lalu encerkan 5 mL dekstrosa 5%/NaCl (10 mg/mL) → ${fmtN(dose / 10, 1)} mL IV pelan`, "Minimal 24 jam (3 dosis); bila sudah bisa minum → lanjutkan DHP 3 hari penuh + primakuin", "Tidak ada artesunat: artemeter IM 3,2 mg/kg hari 1 lalu 1,6 mg/kg/hari; atau kina dihidroklorida drip", "Fasilitas tanpa perawatan intensif: berikan dosis pertama (artesunat IM/rektal anak) lalu RUJUK"]);
		bullets(card(el, { title: "Kriteria malaria berat (WHO)", icon: "triangle-alert", tone: "red" }), ["Gangguan kesadaran (GCS < 11 dewasa, Blantyre < 3 anak), kejang berulang (> 2/24 jam)", "Prostrasi (sangat lemah), syok (TD sistolik < 80 dewasa / < 70 anak)", "Distres napas / edema paru, perdarahan spontan, ikterus (bilirubin > 3 mg/dL) + parasitemia > 100.000/µL", "Hipoglikemia (< 40 mg/dL), asidosis (HCO₃ < 15, laktat ≥ 5), anemia berat (Hb < 7 dewasa, < 5 anak)", "Gangguan ginjal (kreatinin > 3 mg/dL), hiperparasitemia (> 10% eritrosit)"]);
		return;
	}
	if (M.preg === "1") {
		alertBox(el, "amber", "Hamil trimester 1 (pedoman Kemenkes)", [`Kina 10 mg/kg = ${fmtN(10 * w, 0)} mg 3x/hari selama 7 hari`, `+ Klindamisin 10 mg/kg = ${fmtN(10 * w, 0)} mg 2x/hari selama 7 hari`, "WHO 2023: ACT (artemeter-lumefantrin/DHP) juga boleh di trimester 1 bila kina tidak tersedia", "Primakuin DIKONTRAINDIKASIKAN selama kehamilan & menyusui bayi < 6 bulan"]);
		return;
	}
	const band = DHP_BANDS.find(([a, z]) => w >= a && w < z);
	if (!band || !isFinite(w) || w <= 0) { note(el, "Isi berat badan (kg) yang valid untuk menghitung dosis DHP & primakuin.", "slate"); return; }
	const g = grid(el, 180);
	result(g, { label: "DHP (DHA 40 mg + piperakuin 320 mg)", value: `${fmtN(band[3], 2)} tablet`, unit: "1x/hari", sub: `Selama 3 hari (hari 0, 1, 2) · berat ${band[2]} · diminum saat perut kosong`, tone: "green", big: true, icon: "pill" });
	const noPQ = M.preg !== "0" || ageM < 6 || M.sp === "m";
	const pqDay = 0.25 * w;
	if (noPQ) result(g, { label: "Primakuin", value: "Tidak diberikan", sub: M.preg !== "0" ? "Kehamilan" : ageM < 6 ? "Bayi < 6 bulan" : "P. malariae tidak perlu primakuin", tone: "slate", icon: "ban" });
	else if (M.sp === "f" || M.sp === "k") result(g, { label: "Primakuin (gametosidal)", value: fmtN(pqDay, 1) + " mg", sub: `0,25 mg/kg dosis tunggal hari 1 = ${fmtN(pqDay / 15, 2)} tablet (15 mg basa)`, tone: "blue", icon: "pill" });
	else result(g, { label: "Primakuin (radikal, cegah relaps)", value: fmtN(pqDay, 1) + " mg/hari", sub: `0,25 mg/kg/hari × 14 hari = ${fmtN(pqDay / 15, 2)} tablet/hari${M.g6pd ? " — TIDAK untuk G6PD (lihat bawah)" : ""}`, tone: M.g6pd ? "red" : "blue", icon: "pill" });
	if (M.g6pd && !noPQ) alertBox(el, "red", "Defisiensi G6PD", ["Risiko hemolisis dengan primakuin harian.", `Alternatif vivax/ovale: primakuin 0,75 mg/kg = ${fmtN(0.75 * w, 1)} mg seminggu sekali × 8 minggu dengan pemantauan Hb/urin.`, "Dosis tunggal 0,25 mg/kg untuk falciparum umumnya aman."]);
	table(card(el, { title: "Tabel dosis DHP berdasarkan berat badan", icon: "table" }), ["Berat badan", "Tablet DHP/hari", "Hari"], DHP_BANDS.map(([a, z, l, t]) => [l + (w >= a && w < z ? "  ◀" : ""), fmtN(t, 2), "0, 1, 2"]));
	bullets(card(el, { title: "Pemantauan", icon: "clipboard-check" }), ["Ulang sediaan darah hari 3, 7, 14, 21, 28 (falciparum) — kegagalan pengobatan bila parasit masih ada/kembali.", "Muntah < 30 menit setelah minum DHP: ulangi dosis penuh; 30–60 menit: setengah dosis.", "Edukasi kelambu berinsektisida, minum obat sampai habis."]);
}

// ------------------------------------------------------------------ TB
const KDT_DEWASA: [number, number, string, number][] = [[30, 38, "30–37 kg", 2], [38, 55, "38–54 kg", 3], [55, 71, "55–70 kg", 4], [71, 999, "≥ 71 kg", 5]];
const KDT_ANAK: [number, number, string, number][] = [[5, 8, "5–7 kg", 1], [8, 12, "8–11 kg", 2], [12, 17, "12–16 kg", 3], [17, 23, "17–22 kg", 4], [23, 31, "23–30 kg", 5]];
function tb(hub: HubView, el: HTMLElement, s: TS, draw: () => void) {
	const w = s.w;
	T.cat = s.ageY < 15 && w < 31 ? "anak" : "dewasa";
	if (T.cat === "dewasa") {
		const band = KDT_DEWASA.find(([a, z]) => w >= a && w < z);
		const g = grid(el, 200);
		if (!band) { alertBox(el, "amber", "BB < 30 kg", "Gunakan OAT dosis terpisah sesuai mg/kg (lihat tabel) atau KDT anak bila usia < 15 tahun."); }
		else {
			result(g, { label: "Fase intensif (2 bulan)", value: `${band[3]} tablet 4KDT`, unit: "1x/hari", sub: "RHZE 150/75/400/275 mg — tiap hari, 56 dosis", tone: "red", big: true, icon: "pill" });
			result(g, { label: "Fase lanjutan (4 bulan)", value: `${band[3]} tablet 2KDT`, unit: "1x/hari", sub: "RH 150/75 mg — tiap hari (PNPK 2020)", tone: "blue", big: true, icon: "pill" });
		}
		table(card(el, { title: "Paduan OAT KDT dewasa (TB sensitif obat): 2RHZE/4RH", icon: "table" }), ["Berat badan", "Intensif 4KDT", "Lanjutan 2KDT"], KDT_DEWASA.map(([a, z, l, n]) => [l + (w >= a && w < z ? "  ◀" : ""), `${n} tablet`, `${n} tablet`]));
	} else {
		const band = KDT_ANAK.find(([a, z]) => w >= a && w < z);
		const g = grid(el, 200);
		if (!band) alertBox(el, "amber", w < 5 ? "BB < 5 kg" : "BB ≥ 31 kg", w < 5 ? "Gunakan OAT dosis terpisah (konsultasi dokter spesialis anak)." : "Gunakan KDT dewasa.");
		else {
			result(g, { label: "Intensif 2 bulan — KDT anak RHZ", value: `${band[3]} tablet`, unit: "1x/hari", sub: "R 75 / H 50 / Z 150 mg (dispersibel); + etambutol bila TB berat/ BTA+", tone: "red", big: true, icon: "pill" });
			result(g, { label: "Lanjutan 4 bulan — KDT anak RH", value: `${band[3]} tablet`, unit: "1x/hari", sub: "R 75 / H 50 mg", tone: "blue", big: true, icon: "pill" });
		}
		table(card(el, { title: "KDT anak", icon: "table" }), ["Berat badan", "RHZ (2 bln)", "RH (4 bln)"], KDT_ANAK.map(([a, z, l, n]) => [l + (w >= a && w < z ? "  ◀" : ""), `${n} tablet`, `${n} tablet`]));
	}
	const ad = s.ageY >= 15;
	const dose = (kg: [number, number], max: number) => `${kg[0]}${kg[1] !== kg[0] ? "–" + kg[1] : ""} mg/kg → ${fmtN(Math.min(max, kg[0] * w), 0)}–${fmtN(Math.min(max, kg[1] * w), 0)} mg${max < 9999 ? " (maks " + max + ")" : ""}`;
	table(card(el, { title: `Dosis terpisah per kg (${ad ? "dewasa" : "anak"})`, icon: "calculator" }), ["Obat", "Dosis harian"], ad ? [["Isoniazid (H)", dose([4, 6], 300)], ["Rifampisin (R)", dose([8, 12], 600)], ["Pirazinamid (Z)", dose([20, 30], 2000)], ["Etambutol (E)", dose([15, 20], 1600)]] : [["Isoniazid (H)", dose([7, 15], 300)], ["Rifampisin (R)", dose([10, 20], 600)], ["Pirazinamid (Z)", dose([30, 40], 2000)], ["Etambutol (E)", dose([15, 25], 1200)]]);
	bullets(card(el, { title: "Hal penting", icon: "lightbulb" }), ["Minum saat perut kosong, sekaligus, dengan PMO/pengawas.", "Piridoksin 10–25 mg/hari pada risiko neuropati (DM, HIV, gizi buruk, hamil, alkohol).", "Pantau hepatotoksisitas: hentikan OAT bila ikterus atau ALT > 3× normal dengan gejala (> 5× tanpa gejala).", "Evaluasi BTA akhir bulan ke-2, ke-5, dan akhir pengobatan (TB paru BTA+).", "TB-HIV: mulai ARV dalam 2 minggu setelah OAT (kecuali meningitis TB).", "Terapi pencegahan TB (TPT) kontak serumah: 3HP (isoniazid + rifapentin mingguan, 12 dosis), 6H, atau 3RH."]);
}

// ------------------------------------------------------------------ KUSTA
function kusta(hub: HubView, el: HTMLElement, s: TS, draw: () => void) {
	seg(el, [["PB", "Pausibasiler (PB)"], ["MB", "Multibasiler (MB)"]], K.type, (v) => { K.type = v; draw(); }, "Tipe kusta");
	table(card(el, { title: "Klasifikasi (WHO/Kemenkes)", icon: "table" }), ["Tanda", "PB", "MB"], [["Bercak kulit (mati rasa)", "1–5", "> 5"], ["Penebalan saraf + gangguan fungsi", "Tidak ada / 1 saraf", "> 1 saraf"], ["BTA kerokan jaringan kulit", "Negatif", "Positif"]]);
	const a = s.ageY, w = s.w;
	const pb = K.type === "PB";
	let rows: string[][];
	if (a >= 15) rows = [["Rifampisin", "600 mg sebulan sekali (diawasi)"], ["Dapson (DDS)", "100 mg setiap hari"], ...(pb ? [] : [["Klofazimin (Lampren)", "300 mg sebulan sekali (diawasi) + 50 mg setiap hari"]])];
	else if (a >= 10) rows = [["Rifampisin", "450 mg sebulan sekali"], ["Dapson", "50 mg setiap hari"], ...(pb ? [] : [["Klofazimin", "150 mg sebulan sekali + 50 mg selang sehari"]])];
	else rows = [["Rifampisin", `10–15 mg/kg sebulan sekali = ${fmtN(10 * w, 0)}–${fmtN(15 * w, 0)} mg`], ["Dapson", `1–2 mg/kg/hari = ${fmtN(w, 0)}–${fmtN(2 * w, 0)} mg`], ...(pb ? [] : [["Klofazimin", `6 mg/kg sebulan sekali = ${fmtN(6 * w, 0)} mg + 1 mg/kg selang sehari`]])];
	const c = card(el, { title: `MDT ${K.type} — ${a >= 15 ? "dewasa" : a >= 10 ? "anak 10–14 tahun" : "anak < 10 tahun"}`, icon: "pill", sub: pb ? "6 blister, selesai dalam 6–9 bulan" : "12 blister, selesai dalam 12–18 bulan" });
	table(c, ["Obat", "Dosis"], rows);
	note(el, "WHO 2018 merekomendasikan paduan 3 obat (termasuk klofazimin) untuk PB maupun MB; ikuti kebijakan program kusta nasional yang berlaku.", "blue");
	bullets(card(el, { title: "Reaksi kusta & efek samping", icon: "triangle-alert", tone: "amber" }), ["Reaksi tipe 1 (reversal): bercak meradang + neuritis → prednison 40 mg/hari, tapering 12 minggu; MDT tetap dilanjutkan.", "Reaksi tipe 2 (ENL): nodul nyeri, demam → prednison; berat → rujuk (klofazimin dosis tinggi/talidomid).", "Neuritis akut = darurat (cegah cacat): steroid segera, imobilisasi.", "Dapson: anemia hemolitik (G6PD), sindrom dapson (hipersensitivitas) — hentikan bila ruam/demam/ikterus.", "Klofazimin: kulit kecokelatan (reversibel), kulit kering.", "Periksa fungsi saraf (POD) tiap bulan; edukasi perawatan diri mata-tangan-kaki."]);
}

// ------------------------------------------------------------------ DBD
function hs(w: number) { return w <= 10 ? 100 * w : w <= 20 ? 1000 + 50 * (w - 10) : 1500 + 20 * (w - 20); }
function dbd(hub: HubView, el: HTMLElement, s: TS, draw: () => void) {
	const child = s.ageY < 15;
	const w = s.w;
	seg(el, [["1", "DD / DBD tanpa syok (I–II)"], ["2", "Dengan tanda bahaya"], ["3", "Syok terkompensasi (III)"], ["4", "Syok berat (IV)"]], DB.stage, (v) => { DB.stage = v; draw(); }, "Derajat");
	const st = DB.stage;
	const m = hs(w);
	const mp5 = m + 50 * w;
	const g = grid(el, 180);
	result(g, { label: "Rumatan (Holliday–Segar)", value: fmtN(m, 0), unit: "mL/hari", sub: `${fmtN(m / 24, 0)} mL/jam`, icon: "droplet" });
	result(g, { label: "Kebutuhan M + 5% (fase kritis)", value: fmtN(mp5, 0), unit: "mL/24–48 jam", sub: "Rumatan + defisit 5% (50 mL/kg)", icon: "droplets", tone: "blue" });
	if (st === "1") {
		alertBox(el, "green", "Tanpa syok, tanpa tanda bahaya", ["Bisa minum: rawat jalan, minum ≥ 2,5 L/hari (dewasa) / sesuai rumatan (anak) — oralit, jus, susu; parasetamol untuk demam (hindari NSAID).", "Kontrol harian: tanda vital, hematokrit, trombosit, tanda bahaya, sampai 24–48 jam setelah bebas demam.", "Tidak bisa minum/Ht naik ≥ 20%: kristaloid IV 2–3 mL/kg/jam (≈ rumatan), sesuaikan klinis & Ht."]);
	} else if (st === "2") {
		const rates: [number, number, string][] = [[5, 7, "1–2 jam"], [3, 5, "2–4 jam"], [2, 3, "2–4 jam / lanjut sesuai klinis"]];
		alertBox(el, "amber", "Dengan tanda bahaya — rawat inap, kristaloid bertahap (WHO)", ["Periksa Ht sebelum cairan.", ...rates.map(([a, b, d]) => `${a}–${b} mL/kg/jam = ${fmtN(a * w, 0)}–${fmtN(b * w, 0)} mL/jam selama ${d}`), "Nilai ulang tiap 1–2 jam: membaik → turunkan bertahap; Ht naik / tanda vital memburuk → naikkan 5–10 mL/kg/jam (tatalaksana seperti syok).", "Kurangi bertahap dan hentikan dalam 24–48 jam setelah stabil (cegah kelebihan cairan saat reabsorpsi)."]);
	} else {
		const bolus = st === "4" ? (child ? 20 : 20) : child ? 10 : 10;
		steps(card(el, { title: st === "4" ? "Syok berat (tekanan darah/nadi tidak teraba) — DBD derajat IV" : "Syok terkompensasi — DBD derajat III", icon: "siren", tone: "red" }), [
			{ t: `Bolus kristaloid ${bolus === 20 ? "20" : child ? "10–20" : "5–10"} mL/kg dalam ${st === "4" ? "15–30 menit" : "1 jam"} = ${fmtN((st === "4" ? 20 : child ? 10 : 7.5) * w, 0)} mL`, d: "O₂, ambil darah Ht/DL/golongan darah sebelum cairan.", tone: "red" },
			{ t: "Membaik (nadi teraba, TD naik, Ht turun)?", d: `Turunkan bertahap: 10 → 7 → 5 → 3 mL/kg/jam, masing-masing 1–2 jam (≈ ${fmtN(10 * w, 0)} → ${fmtN(7 * w, 0)} → ${fmtN(5 * w, 0)} → ${fmtN(3 * w, 0)} mL/jam). Total infus ≤ 24–48 jam.` },
			{ t: "Belum membaik → cek Ht", d: `Ht naik/tinggi: koloid (HES/dekstran/gelatin) 10–20 mL/kg (= ${fmtN(10 * w, 0)}–${fmtN(20 * w, 0)} mL) dalam 1 jam.\nHt turun (perdarahan tersembunyi): transfusi darah segar/PRC 10 mL/kg (WB) atau 5 mL/kg (PRC).`, tone: "amber" },
			{ t: "Syok berulang / tidak respons", d: "Cari perdarahan, asidosis, hipoglikemia, hipokalsemia; pertimbangkan inotropik; rawat ICU / rujuk." },
		]);
	}
	table(card(el, { title: "Fase penyakit dengue", icon: "calendar-range" }), ["Fase", "Hari", "Yang diwaspadai"], [["Demam", "1–3", "Dehidrasi, kejang demam; trombosit mulai turun"], ["Kritis", "3–6 (saat demam turun)", "Kebocoran plasma 24–48 jam: syok, perdarahan, Ht naik ≥ 20%"], ["Penyembuhan", "6–9", "Reabsorpsi cairan: edema paru/ kelebihan cairan bila infus tidak dikurangi; bradikardia, ruam konvalesen"]]);
	bullets(card(el, { title: "Tanda bahaya (warning signs)", icon: "triangle-alert", tone: "red" }), ["Nyeri perut hebat / nyeri tekan", "Muntah terus-menerus", "Akumulasi cairan (efusi pleura, asites)", "Perdarahan mukosa", "Letargi / gelisah", "Pembesaran hati > 2 cm", "Ht naik bersamaan trombosit turun cepat"]);
	kv(el, [["Target diuresis", `${child ? "1" : "0,5"} mL/kg/jam = ${fmtN((child ? 1 : 0.5) * w, 0)} mL/jam`], ["Obesitas", "Gunakan berat badan ideal untuk menghitung cairan"]]);
}

// ------------------------------------------------------------------ RABIES
function rabies(hub: HubView, el: HTMLElement, s: TS, draw: () => void) {
	const b = card(el, { title: "Penilaian pajanan (gigitan hewan penular rabies)", icon: "dog" });
	select(b, "Hewan", [["anjing", "Anjing"], ["kucing", "Kucing"], ["kera", "Kera/monyet"], ["kelelawar", "Kelelawar"], ["lain", "Hewan liar/lain"]], RB.animal, (v) => { RB.animal = v; draw(); });
	seg(b, [["1", "Kategori I"], ["2", "Kategori II"], ["3", "Kategori III"]], (RB.exp || "") as "1" | "2" | "3", (v) => { RB.exp = v; draw(); }, "Jenis kontak");
	table(b, ["Kategori", "Jenis kontak"], [["I", "Menyentuh/memberi makan hewan, jilatan pada kulit utuh"], ["II", "Gigitan kecil/cakaran pada kulit terbuka tanpa perdarahan, luka lecet"], ["III", "Gigitan/cakaran menembus kulit (berdarah), tunggal/multipel; jilatan pada kulit luka/mukosa; kontak dengan kelelawar"]]);
	const r = b.createDiv("mp-k-row");
	toggle(r, "Pernah vaksin rabies lengkap sebelumnya", RB.hist, (v) => { RB.hist = v; draw(); });
	toggle(r, "Luka di kepala, leher, tangan/jari, atau genital (risiko tinggi)", RB.loc, (v) => { RB.loc = v; draw(); });
	alertBox(el, "blue", "Cuci luka SEGERA (semua kategori II–III)", ["Cuci dengan sabun/deterjen di bawah air mengalir selama 15 menit.", "Beri antiseptik (povidon iodin 10% atau alkohol 70%).", "Jangan menjahit luka; bila terpaksa, jahit longgar setelah infiltrasi SAR.", "Profilaksis tetanus dan antibiotik (amoksisilin-klavulanat) bila luka dalam/terkontaminasi."], "droplets");
	const e = RB.exp;
	if (!e) { note(el, "Pilih kategori kontak untuk melihat rekomendasi."); return; }
	if (e === "1") { alertBox(el, "green", "Kategori I — tidak perlu VAR/SAR", "Cuci area kontak. Edukasi."); return; }
	const w = s.w;
	const sar = e === "3" && !RB.hist;
	const recs: string[] = [];
	if (RB.hist) recs.push("Riwayat vaksinasi lengkap: VAR 2 dosis (hari 0 dan 3), TANPA SAR.");
	else recs.push("VAR hari 0 (2 dosis, lengan kiri & kanan), hari 7 (1 dosis), dan hari 21 (1 dosis) — regimen Zagreb (Kemenkes); atau Essen 4 dosis IM hari 0, 3, 7, 14–28.");
	if (sar) recs.push(`SAR: HRIG 20 IU/kg = ${fmtN(20 * w, 0)} IU, atau ERIG 40 IU/kg = ${fmtN(40 * w, 0)} IU — infiltrasikan sebanyak mungkin ke dalam & sekitar luka (WHO 2018: hanya infiltrasi luka). Diberikan bersamaan VAR hari 0, paling lambat hari ke-7.`);
	alertBox(el, e === "3" ? "red" : "amber", e === "3" ? "Kategori III — cuci luka + VAR + SAR" : "Kategori II — cuci luka + VAR", recs);
	bullets(card(el, { title: "Observasi hewan & tindak lanjut", icon: "eye" }), [
		RB.animal === "anjing" || RB.animal === "kucing" ? "Observasi anjing/kucing 10–14 hari: bila hewan tetap sehat → VAR dapat dihentikan (sesuai kebijakan setempat); bila mati/sakit/hilang → VAR lengkap, laporkan, otak hewan diperiksa." : "Hewan liar/kera/kelelawar tidak dapat diobservasi → berikan VAR (+ SAR bila kategori III) lengkap.",
		RB.loc ? "Lokasi luka risiko tinggi: berikan VAR + SAR segera tanpa menunggu observasi hewan." : "Laporkan ke petugas kesehatan hewan (Puskeswan) dan Puskesmas untuk Tata Laksana Kasus Gigitan (TAKGIT).",
		"Edukasi gejala rabies: demam, nyeri/kesemutan di area gigitan, hidrofobia, aerofobia — rabies klinis hampir selalu fatal.",
	]);
}
export const _tr = { DHP_BANDS, hs, Tone: null as Tone | null };
