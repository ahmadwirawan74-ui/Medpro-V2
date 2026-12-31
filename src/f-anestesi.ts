/**
 * MedPro 2.1 — Anestesi: evaluasi pra-anestesi (ASA, prediksi jalan napas sulit, puasa), manajemen jalan napas (ETT/LMA),
 * obat anestesi umum per BB, anestesi regional & lokal (dosis maksimal), cairan perioperatif & batas perdarahan,
 * nyeri pascaoperasi, pemantauan intraoperatif, dan kegawatdaruratan anestesi (hipotensi, laringospasme, bronkospasme,
 * hipertermia maligna, LAST, anafilaksis, spinal tinggi, aspirasi, CICO).
 * Rujukan: ASA Physical Status Classification (2020); ASA Practice Guidelines for Preoperative Fasting (2023) & Difficult
 * Airway (2022); DAS guidelines (2015); Miller's Anesthesia 9th ed.; Morgan & Mikhail's Clinical Anesthesiology 7th ed.;
 * ASRA Checklist for LAST (2020); MHAUS Malignant Hyperthermia protocol; AAGBI Quick Reference Handbook.
 */
import { ALAT } from "./ct/ped-data";
import type { HubView } from "./hub-view";
import { lengkap, belumHasil, alertBox, bullets, card, fmtN, grid, note, num, pageHead, result, seg, steps, store, table, tabs } from "./kit";

interface AS { tab: string; w: number; ageY: number; sex: "L" | "P"; hb0: number; hbT: number; fastH: number; la: string; conc: number; epi: boolean }
const ast = (hub: HubView) => store<AS>(hub, "anestesi", () => ({ tab: "pra", w: 60, ageY: 35, sex: "L", hb0: 13, hbT: 8, fastH: 8, la: "lido", conc: 2, epi: false }));
const n0 = (x: number) => fmtN(x, 0), n1 = (x: number) => fmtN(x, 1);

export function renderAnestesi(hub: HubView, el: HTMLElement) {
	const s = ast(hub); el.addClass("mp-k");
	pageHead(el, { icon: "syringe", title: "Anestesi", sub: "Pra-anestesi (ASA, jalan napas, puasa), ETT/LMA, obat induksi & pelumpuh otot per BB, regional & lokal, cairan & batas perdarahan, nyeri pascaoperasi, dan kartu krisis anestesi", color: "#475569" });
	tabs(el, [{ id: "pra", label: "Pra-anestesi", icon: "clipboard-check" }, { id: "napas", label: "Jalan napas", icon: "wind" }, { id: "obat", label: "Obat anestesi", icon: "syringe" }, { id: "regional", label: "Regional", icon: "spline" }, { id: "lokal", label: "Anestesi lokal", icon: "droplet" }, { id: "cairan", label: "Cairan & darah", icon: "droplets" }, { id: "nyeri", label: "Nyeri & pemantauan", icon: "activity" }, { id: "krisis", label: "Krisis", icon: "siren" }], s.tab, (id) => { s.tab = id; hub.plugin.requestSave(); hub.renderPage(); });
	if (s.tab !== "pra" && s.tab !== "regional" && s.tab !== "nyeri") {
		const r = card(el, { title: "Pasien", icon: "user" }).createDiv("mp-k-row mp-k-wrap");
		num(r, "Berat badan", s.w, (v) => { if (v > 0) { s.w = v; hub.plugin.requestSave(); draw(); } }, { tetap: () => s.w, unit: "kg", w: "120px" });
		num(r, "Usia", s.ageY, (v) => { if (v >= 0) { s.ageY = v; hub.plugin.requestSave(); draw(); } }, { tetap: () => s.ageY, unit: "tahun", w: "110px" });
		seg(r, [["L", "Laki-laki"], ["P", "Perempuan"]], s.sex, (v) => { s.sex = v; hub.plugin.requestSave(); draw(); }, "Jenis kelamin");
	}
	const body = el.createDiv();
	const draw = () => { body.empty(); ({ pra, napas, obat, regional, lokal, cairan, nyeri, krisis } as Record<string, (h: HubView, e: HTMLElement, s: AS) => void>)[s.tab](hub, body, s); };
	draw();
	note(el, "Ringkasan untuk belajar & persiapan. Anestesi hanya dilakukan oleh tenaga yang kompeten dengan alat resusitasi lengkap; ikuti SOP fasilitas.", "amber");
}

function pra(hub: HubView, el: HTMLElement) {
	const a = card(el, { title: "Status fisik ASA (2020)", icon: "user-check" });
	table(a, ["Kelas", "Definisi", "Contoh"], [["ASA I", "Pasien sehat normal", "Sehat, tidak merokok, alkohol minimal"], ["ASA II", "Penyakit sistemik ringan tanpa keterbatasan fungsional", "Perokok aktif, HT/DM terkontrol, obesitas IMT 30–40, hamil"], ["ASA III", "Penyakit sistemik berat, ada keterbatasan fungsional", "DM/HT tidak terkontrol, PPOK, IMT ≥ 40, hepatitis aktif, PGK dialisis rutin, riwayat IMA/stroke > 3 bulan"], ["ASA IV", "Penyakit sistemik berat yang terus mengancam jiwa", "IMA/stroke < 3 bulan, iskemia jantung berlanjut, disfungsi katup berat, sepsis, DIC"], ["ASA V", "Moribund, tidak diharapkan hidup tanpa operasi", "Ruptur aneurisma aorta, trauma masif, perdarahan intrakranial dengan efek massa"], ["ASA VI", "Mati batang otak, donor organ", "—"], ["+ E", "Operasi darurat", "Penundaan meningkatkan risiko jiwa/organ"]]);
	const j = card(el, { title: "Prediksi jalan napas sulit", icon: "scan-face" });
	table(j, ["Pemeriksaan", "Normal", "Prediksi sulit"], [["Mallampati (duduk, lidah dijulurkan, tanpa fonasi)", "I: palatum mole, fauses, uvula, pilar terlihat · II: sebagian uvula", "III: hanya palatum mole & dasar uvula · IV: hanya palatum durum"], ["Jarak tiromental (TMD)", "≥ 6,5 cm (≥ 3 jari)", "< 6 cm"], ["Buka mulut (jarak antar-insisivus)", "≥ 3 jari (≥ 4 cm)", "< 3 cm"], ["Gerak leher (atlanto-oksipital)", "Ekstensi ≥ 35°", "Terbatas (artritis, kolar servikal)"], ["Upper lip bite test", "Kelas I–II", "Kelas III: gigi bawah tidak dapat menyentuh bibir atas"], ["Lain", "—", "Leher pendek-besar, janggut tebal, gigi tonggos, obesitas, OSA, hamil, riwayat sulit"]]);
	bullets(j, ["LEMON: Look externally · Evaluate 3-3-2 (buka mulut 3 jari, hyoid–dagu 3 jari, tiroid–dasar mulut 2 jari) · Mallampati · Obstruksi · Neck mobility", "MOANS (sulit ventilasi sungkup): Mask seal, Obesity/Obstruction, Age > 55, No teeth, Stiff lungs"]);
	const p = card(el, { title: "Puasa pra-operasi elektif (ASA 2023)", icon: "clock" });
	table(p, ["Asupan", "Puasa minimal"], [["Cairan jernih (air, teh tanpa susu, jus tanpa ampas, minuman karbohidrat)", "2 jam"], ["ASI", "4 jam"], ["Susu formula bayi, susu non-manusia", "6 jam"], ["Makanan ringan (roti, teh)", "6 jam"], ["Makanan berlemak, gorengan, daging", "8 jam"]]);
	note(p, "Diabetes: insulin basal 75–80% malam sebelumnya, tunda OHO pagi hari; SGLT2-inhibitor stop 3 hari sebelumnya (ertugliflozin 4 hari). Agonis GLP-1 mingguan: pertimbangkan tunda 1 minggu/diet cair 24 jam (risiko lambung penuh).", "slate");
	const c = card(el, { title: "Persiapan & informed consent", icon: "list-checks" });
	bullets(c, ["Anamnesis: riwayat anestesi/keluarga (hipertermia maligna, pseudokolinesterase), alergi, obat rutin, kapasitas fungsional (≥ 4 MET = naik 2 lantai)", "Pemeriksaan: jalan napas, gigi palsu/goyang, jantung–paru, tulang belakang (bila regional)", "Penunjang sesuai indikasi (bukan rutin): Hb, faal hemostasis, gula darah, elektrolit, EKG (usia > 50–65 atau penyakit jantung), foto toraks", "Lanjutkan beta-bloker, statin; tunda ACE-i/ARB 24 jam (pertimbangkan), antikoagulan sesuai jenis", "Persetujuan tindakan anestesi: jenis anestesi, risiko, alternatif, rencana nyeri pascaoperasi"]);
}

function napas(hub: HubView, el: HTMLElement, s: AS) {
	const anak = s.ageY < 12;
	const g = grid(el, 200);
	if (anak) {
		/* satu sumber ukuran untuk semua kartu anak: neonatus dan bayi memakai tabel, bukan rumus usia */ const uk = (id: string) => ALAT.find((x) => x.id === id)!.f(s.ageY * 12, s.w);
		result(g, { label: "ETT berkaf", value: uk("ettc") ?? "–", unit: "mm ID", sub: s.ageY < 2 ? "Menurut tabel usia. Siapkan ½ ukuran di atas dan di bawah" : "usia/4 + 3,5. Siapkan ½ ukuran di atas dan di bawah", tone: "blue" });
		result(g, { label: "ETT tanpa kaf", value: uk("ettu") ?? "–", unit: "mm ID", sub: s.ageY < 2 ? "Menurut tabel usia dan berat" : "usia/4 + 4" });
		result(g, { label: "Kedalaman oral", value: uk("ettd") ?? "–", unit: "cm di bibir", sub: uk("ettd") ? (s.ageY < 1 / 12 ? "Berat + 6" : "12 + usia/2 (atau 3 × ID)") : "Belum ada rumus untuk 1–23 bulan. Pakai 3 × ID, lalu pastikan dengan auskultasi dan foto toraks" });
	} else {
		result(g, { label: "ETT", value: s.sex === "L" ? "7,5–8,0" : "7,0–7,5", unit: "mm ID", tone: "blue" });
		result(g, { label: "Kedalaman oral", value: s.sex === "L" ? "23" : "21", unit: "cm di gigi seri" });
	}
	const lma = s.w < 5 ? "1" : s.w < 10 ? "1,5" : s.w < 20 ? "2" : s.w < 30 ? "2,5" : s.w < 50 ? "3" : s.w < 70 ? "4" : s.w < 100 ? "5" : "6";
	result(g, { label: "LMA / i-gel", value: lma, unit: "ukuran", sub: "Berdasarkan BB (i-gel: 3 untuk 30–60 kg, 4 untuk 50–90 kg, 5 > 90 kg)" });
	result(g, { label: "Bilah laringoskop Macintosh", value: s.ageY < 2 ? "Miller 0–1" : s.ageY < 12 ? "Mac 2" : "Mac 3–4", unit: "" });
	const c = card(el, { title: "Rapid sequence induction (RSI)", icon: "zap", tone: "amber" });
	steps(c, [{ t: "Siapkan", d: "Suction menyala, ETT + stilet + ukuran lebih kecil, LMA cadangan, obat terencana, monitor lengkap, rencana gagal intubasi (A–B–C–D)." }, { t: "Preoksigenasi", d: "O₂ 100% 3–5 menit atau 8 napas dalam; posisi ramp/head-up 20–30° (obesitas); target ETCO₂ O₂ ≥ 90%." }, { t: "Induksi + pelumpuh", d: `Mis. propofol ${n0(1.5 * s.w)}–${n0(2 * s.w)} mg atau ketamin ${n0(1 * s.w)}–${n0(2 * s.w)} mg (syok) → suksinilkolin ${n0(1.5 * s.w)} mg atau rokuronium ${n0(1.2 * s.w)} mg.` }, { t: "Intubasi", d: "Tanpa ventilasi sungkup tekanan tinggi (ventilasi lembut ≤ 20 cmH₂O boleh pada risiko hipoksia). Tekanan krikoid opsional — lepas bila mengganggu visualisasi." }, { t: "Konfirmasi", d: "Kapnografi gelombang (baku emas), auskultasi 5 titik, gerak dada simetris." }]);
	const d = card(el, { title: "Gagal intubasi (DAS 2015)", icon: "alert-triangle", tone: "red" });
	steps(d, [{ t: "Plan A — laringoskopi", d: "Maksimal 3 + 1 percobaan (oleh yang paling berpengalaman); optimalkan posisi, BURP, bougie, video laringoskop." }, { t: "Plan B — alat supraglotik", d: "i-gel/LMA generasi 2, maksimal 3 percobaan. Berhasil → bangunkan pasien atau intubasi lewat SAD." }, { t: "Plan C — ventilasi sungkup", d: "Dua orang, oropharyngeal airway; pastikan pelumpuh penuh. Gagal → nyatakan CICO." }, { t: "Plan D — CICO", d: "Krikotiroidotomi skalpel–bougie–tube (ETT 6,0 berkaf): insisi transversal membran krikotiroid, putar 90°, bougie, tube.", tone: "red" }]);
}

function obat(hub: HubView, el: HTMLElement, s: AS) {
	const w = s.w;
	const c = card(el, { title: `Obat induksi & pemeliharaan — BB ${n0(w)} kg`, icon: "syringe" });
	table(c, ["Obat", "Dosis", "Untuk pasien ini", "Catatan"], [
		["Propofol", "1,5–2,5 mg/kg IV (lansia/syok 1)", `${n0(1.5 * w)}–${n0(2.5 * w)} mg`, "Hipotensi, nyeri suntik; TIVA 4–12 mg/kg/jam"],
		["Ketamin", "1–2 mg/kg IV · 4–6 mg/kg IM", `${n0(w)}–${n0(2 * w)} mg IV`, "Stabil hemodinamik, bronkodilator; emergence delirium (beri midazolam)"],
		["Etomidat", "0,2–0,3 mg/kg IV", `${n1(0.2 * w)}–${n1(0.3 * w)} mg`, "Stabil kardiovaskular; supresi adrenal"],
		["Tiopental", "3–5 mg/kg IV", `${n0(3 * w)}–${n0(5 * w)} mg`, "Ketersediaan terbatas; hindari pada porfiria"],
		["Midazolam (premedikasi)", "0,02–0,05 mg/kg IV", `${n1(0.02 * w)}–${n1(0.05 * w)} mg`, "Lansia kurangi dosis"],
		["Fentanil", "1–2 mcg/kg IV (intubasi)", `${n0(w)}–${n0(2 * w)} mcg`, "Kekakuan dada pada bolus cepat dosis besar"],
		["Morfin", "0,05–0,1 mg/kg IV", `${n1(0.05 * w)}–${n1(0.1 * w)} mg`, "Pelepasan histamin"],
	]);
	const m = card(el, { title: "Pelumpuh otot & reversal", icon: "pause" });
	table(m, ["Obat", "Dosis", "Untuk pasien ini", "Onset · durasi · catatan"], [
		["Suksinilkolin", "1–1,5 mg/kg IV", `${n0(w)}–${n0(1.5 * w)} mg`, "45–60 detik · 5–10 menit · KI: hiperkalemia, luka bakar/crush > 24 jam, riwayat MH, distrofi otot"],
		["Rokuronium", "0,6 mg/kg (RSI 1,2)", `${n0(0.6 * w)} mg (RSI ${n0(1.2 * w)} mg)`, "60–90 detik (RSI) · 30–60 menit"],
		["Atrakurium", "0,5 mg/kg IV", `${n0(0.5 * w)} mg`, "2–3 menit · 20–35 menit · eliminasi Hofmann (aman gagal ginjal/hati)"],
		["Vekuronium", "0,1 mg/kg IV", `${n1(0.1 * w)} mg`, "2–3 menit · 25–40 menit"],
		["Neostigmin + atropin", "0,04–0,07 mg/kg + atropin 0,02 mg/kg", `${n1(0.05 * w)} mg + ${n1(0.02 * w)} mg`, "Berikan bila TOF ≥ 2 respons; maks neostigmin 5 mg"],
		["Sugammadex", "2 mg/kg (TOF 2) · 4 mg/kg (PTC 1–2) · 16 mg/kg (segera)", `${n0(2 * w)} / ${n0(4 * w)} / ${n0(16 * w)} mg`, "Khusus rokuronium/vekuronium"],
	]);
	const inh = card(el, { title: "Agen inhalasi (MAC dewasa 40 th, dalam O₂)", icon: "wind" });
	table(inh, ["Agen", "MAC", "Catatan"], [["Sevofluran", "2,0%", "Induksi inhalasi anak; bau tidak menyengat"], ["Isofluran", "1,15%", "Murah; iritatif untuk induksi"], ["Desfluran", "6,0%", "Pulih cepat; iritatif, takikardia"], ["N₂O", "104%", "Hindari pada pneumotoraks, obstruksi usus, operasi telinga tengah"]]);
	note(inh, "MAC turun ± 6% per dekade usia di atas 40 tahun, saat hamil, hipotermia, dan bersama opioid/benzodiazepin.", "slate");
}

function regional(hub: HubView, el: HTMLElement) {
	const sp = card(el, { title: "Anestesi spinal (subaraknoid)", icon: "spline" });
	table(sp, ["Aspek", "Ringkasan"], [["Indikasi", "Operasi abdomen bawah, perineum, ekstremitas bawah, seksio sesarea"], ["Obat", "Bupivakain 0,5% hiperbarik 10–15 mg (2–3 mL); seksio sesarea 7,5–12,5 mg; ± fentanil 10–25 mcg / morfin 50–100 mcg intratekal"], ["Level", "L3–L4 atau L4–L5 (garis Tuffier = puncak krista iliaka ≈ L4); jarum pensil 25–27 G"], ["Target blok", "SC: T4 · TURP: T10 · ekstremitas bawah: T10–T12 · perineum: S1–S5 (saddle block)"], ["Kontraindikasi absolut", "Pasien menolak, infeksi di lokasi suntikan, koagulopati/antikoagulan belum dihentikan, hipovolemia berat tidak terkoreksi, TIK meningkat"], ["Efek samping", "Hipotensi (beri cairan co-load, efedrin 5–10 mg / fenilefrin 50–100 mcg), bradikardia, mual, PDPH (nyeri kepala posisional), retensi urin, spinal tinggi"]]);
	const ep = card(el, { title: "Epidural", icon: "spline" });
	bullets(ep, ["Loss of resistance dengan jarum Tuohy 16–18 G; kateter 3–5 cm di ruang epidural", "Dosis uji: lidokain 2% + epinefrin 1:200.000 3 mL (deteksi intratekal/intravaskular)", "Analgesia persalinan: bupivakain 0,0625–0,1% + fentanil 2 mcg/mL, 8–12 mL/jam atau PIEB", "Anestesi operasi: lidokain 2% atau bupivakain 0,5% 1–2 mL per segmen", "Jeda antikoagulan (ASRA): heparin profilaksis SK 4–6 jam; LMWH profilaksis 12 jam, terapi 24 jam; rivaroksaban 72 jam; klopidogrel 5–7 hari; aspirin tidak perlu dihentikan"]);
	const bl = card(el, { title: "Blok saraf tepi (dipandu USG)", icon: "scan" });
	table(bl, ["Blok", "Indikasi", "Volume lazim (bupivakain/ropivakain 0,25–0,5%)"], [["Interskalenus", "Bahu, lengan atas proksimal", "10–20 mL (paralisis frenikus ipsilateral)"], ["Supraklavikula", "Lengan atas–tangan", "20–30 mL"], ["Aksila", "Siku–tangan", "20–30 mL"], ["Femoral / fascia iliaca", "Fraktur kolum femur, lutut", "20–30 mL"], ["Adductor canal", "Analgesia lutut (motorik terjaga)", "10–20 mL"], ["Popliteal sciatic", "Pergelangan kaki & kaki", "20–30 mL"], ["TAP block", "Analgesia dinding abdomen (SC, laparotomi)", "15–20 mL per sisi"], ["Blok digital", "Jari tangan/kaki", "2–3 mL per sisi lidokain 1–2% TANPA epinefrin"]]);
}

const LA: Record<string, { t: string; max: number; maxEpi: number; cap: number; capEpi: number; dur: string }> = {
	lido: { t: "Lidokain", max: 4.5, maxEpi: 7, cap: 300, capEpi: 500, dur: "Onset cepat · 1–2 jam (dengan epinefrin 2–4 jam)" },
	bupi: { t: "Bupivakain", max: 2.5, maxEpi: 3, cap: 175, capEpi: 225, dur: "Onset lambat · 4–8 jam · paling kardiotoksik" },
	ropi: { t: "Ropivakain", max: 3, maxEpi: 3, cap: 200, capEpi: 200, dur: "4–8 jam · kardiotoksisitas lebih rendah" },
	mepi: { t: "Mepivakain", max: 5, maxEpi: 7, cap: 400, capEpi: 500, dur: "1,5–3 jam" },
	proc: { t: "Prokain", max: 7, maxEpi: 10, cap: 500, capEpi: 750, dur: "Singkat; ester (alergi lebih sering)" },
};
function lokal(hub: HubView, el: HTMLElement, s: AS) {
	const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Dosis maksimal anestesi lokal", icon: "droplet" });
	const r = c.createDiv("mp-k-row mp-k-wrap");
	seg(r, Object.entries(LA).map(([k, v]) => [k, v.t] as [string, string]), s.la, (v) => { s.la = v; sv(); hub.renderPage(); }, "Obat");
	num(r, "Konsentrasi", s.conc, (v) => { s.conc = v; sv(); upd(); }, { unit: "%", w: "100px", hint: "1% = 10 mg/mL" });
	seg(r, [["0", "Tanpa epinefrin"], ["1", "Dengan epinefrin"]], s.epi ? "1" : "0", (v) => { s.epi = v === "1"; sv(); upd(); }, "Vasokonstriktor");
	const out = c.createDiv();
	const upd = () => {
		out.empty();
		const L = LA[s.la]; const perKg = s.epi ? L.maxEpi : L.max; const cap = s.epi ? L.capEpi : L.cap;
		const mg = Math.min(perKg * s.w, cap); const mgMl = s.conc * 10;
		const g = grid(out, 200);
		result(g, { label: `Dosis maksimal ${L.t}${s.epi ? " + epinefrin" : ""}`, value: n0(mg), unit: "mg", sub: `${fmtN(perKg, 1)} mg/kg × ${n0(s.w)} kg (batas absolut ${cap} mg)`, tone: "amber", big: true });
		result(g, { label: s.conc > 0 ? `Volume maksimal (${fmtN(s.conc, 2)}%)` : "Volume maksimal", value: n1(mgMl > 0 ? mg / mgMl : NaN), unit: "mL", sub: `${n0(mgMl)} mg/mL`, tone: "red" });
		out.createDiv({ cls: "mp-k-muted", text: L.dur });
	};
	upd();
	alertBox(el, "red", "Kurangi dosis maksimal", ["Bayi < 6 bulan, lansia, gagal jantung/hati, hamil", "Injeksi di area kaya pembuluh darah: interkostal > epidural > pleksus brakialis > subkutan", "Selalu aspirasi sebelum menyuntik, suntik bertahap 3–5 mL, ajak pasien bicara"]);
	note(el, "Epinefrin 1:200.000 (5 mcg/mL) memperpanjang efek & menurunkan absorpsi sistemik. Hindari di ujung organ (jari, penis, telinga) bila sirkulasi kolateral diragukan.", "slate");
}

function cairan(hub: HubView, el: HTMLElement, s: AS) {
	const sv = () => hub.plugin.requestSave();
	const w = s.w;
	const maint = w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : 60 + (w - 20);
	const ebvK = s.ageY < 0.1 ? 90 : s.ageY < 1 ? 80 : s.ageY < 12 ? 75 : s.sex === "L" ? 70 : 65;
	const ebv = ebvK * w;
	const r = el.createDiv("mp-k-row mp-k-wrap");
	num(r, "Lama puasa", s.fastH, (v) => { s.fastH = v; sv(); hub.renderPage(); }, { unit: "jam", w: "110px" });
	num(r, "Hb awal", s.hb0, (v) => { s.hb0 = v; sv(); hub.renderPage(); }, { unit: "g/dL", w: "110px" });
	num(r, "Hb terendah yang diterima", s.hbT, (v) => { s.hbT = v; sv(); hub.renderPage(); }, { unit: "g/dL", w: "170px" });
	const g = grid(el, 200);
	result(g, { label: "Rumatan (4-2-1)", value: n0(maint), unit: "mL/jam", tone: "blue" });
	result(g, { label: "Defisit puasa", value: n0(maint * s.fastH), unit: "mL", sub: "½ jam pertama, ¼ jam ke-2, ¼ jam ke-3 (pendekatan klasik)" });
	result(g, { label: "Perkiraan volume darah (EBV)", value: n0(ebv), unit: "mL", sub: `${ebvK} mL/kg` });
	if (!lengkap(s.hb0, s.hbT)) belumHasil(g, "Batas perdarahan yang diizinkan (ABL)", "Isi Hb awal dan Hb terendah yang diterima", true); const abl = s.hb0 > s.hbT ? (ebv * (s.hb0 - s.hbT)) / ((s.hb0 + s.hbT) / 2) : 0;
	if (lengkap(s.hb0, s.hbT)) result(g, { label: "Batas perdarahan yang diizinkan (ABL)", value: n0(abl), unit: "mL", sub: "EBV × (Hb awal − Hb target) / Hb rata-rata", tone: "amber", big: true });
	const c = card(el, { title: "Kehilangan cairan intraoperatif (insensible/third space)", icon: "droplets" });
	table(c, ["Jenis operasi", "Tambahan kristaloid"], [["Trauma jaringan minimal (hernia, ortopedi tertutup)", `2–4 mL/kg/jam (${n0(2 * w)}–${n0(4 * w)} mL/jam)`], ["Sedang (kolesistektomi terbuka, histerektomi)", `4–6 mL/kg/jam (${n0(4 * w)}–${n0(6 * w)} mL/jam)`], ["Berat (laparotomi usus)", `6–8 mL/kg/jam (${n0(6 * w)}–${n0(8 * w)} mL/jam)`]]);
	note(c, "Praktik modern cenderung goal-directed / restriktif-seimbang. Ganti darah 1:1 dengan koloid/darah atau 3:1 dengan kristaloid. Transfusi PRC umumnya bila Hb < 7 g/dL (< 8 pada penyakit jantung).", "slate");
}

function nyeri(hub: HubView, el: HTMLElement) {
	const c = card(el, { title: "Analgesia pascaoperasi multimodal", icon: "heart-pulse" });
	steps(c, [{ t: "Dasar (semua pasien)", d: "Parasetamol 1 g IV/oral tiap 6 jam (maks 4 g; 3 g bila BB < 50 kg/gangguan hati) + OAINS bila tidak ada KI (ketorolak 30 mg IV tiap 8 jam ≤ 5 hari, ibuprofen 400 mg tiap 8 jam)." }, { t: "Regional/lokal", d: "Infiltrasi luka, TAP block, blok saraf tepi, epidural — mengurangi kebutuhan opioid." }, { t: "Opioid bila nyeri sedang–berat", d: "Morfin 1–2 mg IV titrasi tiap 5–10 menit (PCA: bolus 1 mg, lockout 5–10 menit) atau tramadol 50–100 mg tiap 6–8 jam. Pantau sedasi & RR." }, { t: "Adjuvan", d: "Ketamin dosis rendah, deksametason 4–8 mg (juga antiemetik), gabapentinoid (hati-hati sedasi lansia)." }]);
	const m = card(el, { title: "Standar pemantauan intraoperatif (ASA)", icon: "monitor" });
	table(m, ["Parameter", "Alat", "Frekuensi"], [["Oksigenasi", "Pulse oksimetri + FiO₂ analyzer", "Kontinu"], ["Ventilasi", "Kapnografi (wajib pada ETT/LMA), gerak dada, volume tidal", "Kontinu"], ["Sirkulasi", "EKG kontinu; tekanan darah", "TD minimal tiap 5 menit"], ["Suhu", "Termometer inti", "Bila perubahan suhu diantisipasi/operasi > 30 menit"], ["Kedalaman anestesi", "Tanda klinis, MAC end-tidal, BIS (bila ada)", "Kontinu"], ["Pelumpuh otot", "TOF (train-of-four)", "Sebelum reversal & ekstubasi"]]);
	const p = card(el, { title: "Kriteria pindah dari ruang pemulihan (Aldrete ≥ 9)", icon: "check" });
	table(p, ["Komponen", "2", "1", "0"], [["Aktivitas", "Gerak 4 ekstremitas", "2 ekstremitas", "Tidak bergerak"], ["Napas", "Napas dalam & batuk", "Dispnea/terbatas", "Apnea"], ["Sirkulasi (TD)", "± 20% praoperasi", "± 20–49%", "± ≥ 50%"], ["Kesadaran", "Sadar penuh", "Bangun bila dipanggil", "Tidak respons"], ["SpO₂", "> 92% udara ruang", "Perlu O₂ untuk > 90%", "< 90% dengan O₂"]]);
}

function krisis(hub: HubView, el: HTMLElement, s: AS) {
	const w = s.w;
	const K = (title: string, tone: "red" | "amber", list: string[]) => { const c = card(el, { title, icon: "siren", tone }); steps(c, list.map((t) => ({ t }))); };
	K("Hipotensi intraoperatif (MAP < 65)", "amber", ["Kurangi agen anestesi, nilai kedalaman & perdarahan, angkat tungkai", `Bolus kristaloid 250–500 mL`, "Efedrin 5–10 mg IV (bila bradikardia) atau fenilefrin 50–100 mcg IV (bila takikardia)", "Pertimbangkan: anafilaksis, tension pneumotoraks, emboli, IMA, spinal tinggi, hipovolemia"]);
	K("Laringospasme", "red", ["O₂ 100% dengan sungkup rapat + CPAP 20–30 cmH₂O; buang rangsang (suction sekret)", "Manuver Larson: tekan kuat takik di belakang kondilus mandibula sambil jaw thrust", `Perdalam anestesi: propofol 0,5–1 mg/kg (${n0(0.5 * w)}–${n0(w)} mg)`, `Suksinilkolin 0,1–0,5 mg/kg IV (${n0(0.1 * w)}–${n0(0.5 * w)} mg) atau 4 mg/kg IM (${n0(4 * w)} mg) bila tanpa akses; atropin pada anak (bradikardia)`, "Intubasi bila menetap; waspada edema paru tekanan negatif"]);
	K("Bronkospasme", "amber", ["O₂ 100%, perdalam anestesi (sevofluran/ketamin), cek posisi ETT (intubasi endobronkial, tertekuk, sekret)", "Salbutamol 4–8 semprot MDI via ETT atau nebul", `Epinefrin 10–50 mcg IV titrasi bila berat; ketamin ${n0(0.5 * w)}–${n0(w)} mg`, "Hidrokortison 200 mg IV; MgSO₄ 2 g IV 20 menit (anak 50 mg/kg)"]);
	K("Hipertermia maligna", "red", ["Tanda: ETCO₂ naik tak terjelaskan, takikardia, rigiditas (masseter), asidosis, hiperkalemia, suhu naik (lambat)", "HENTIKAN agen volatil & suksinilkolin, panggil bantuan, O₂ 100% aliran tinggi ≥ 10 L/mnt, ganti sirkuit/filter arang", `Dantrolen 2,5 mg/kg IV (${n0(2.5 * w)} mg) diulang tiap 5 menit hingga gejala reda; total bisa > 10 mg/kg`, "Dinginkan aktif (cairan dingin, kompres) hingga 38 °C; atasi hiperkalemia & aritmia (jangan pakai Ca-channel blocker)", "Urin ≥ 2 mL/kg/jam (mioglobinuria); rawat ICU 24 jam"]);
	K("Toksisitas sistemik anestesi lokal (LAST)", "red", ["Tanda: lidah kebas, rasa logam, tinitus, gelisah → kejang → aritmia/henti jantung", "Hentikan suntikan, panggil bantuan, jalan napas & O₂ 100%; kejang → benzodiazepin (hindari propofol dosis besar)", `Emulsi lipid 20%: bolus 1,5 mL/kg dalam 2–3 menit (${n0(1.5 * w)} mL) → infus 0,25 mL/kg/menit (${n1(0.25 * w)} mL/menit)`, "Ulang bolus 1–2 kali bila tetap tidak stabil; gandakan infus ke 0,5 mL/kg/menit; maks ± 12 mL/kg", "Henti jantung: RJP; epinefrin dosis kecil ≤ 1 mcg/kg; hindari vasopresin, Ca-channel blocker, beta-bloker, anestesi lokal lain"]);
	K("Anafilaksis perioperatif", "red", ["Penyebab tersering: pelumpuh otot, antibiotik, klorheksidin, lateks", "Hentikan pemicu, O₂ 100%, panggil bantuan, angkat tungkai", "Epinefrin IV titrasi 50–100 mcg (dewasa) atau 0,5 mg IM; infus 0,05–0,1 mcg/kg/menit bila refrakter", "Kristaloid 20 mL/kg cepat; ambil triptase 1–2 jam setelah kejadian", "Lanjutan: hidrokortison 200 mg, klorfeniramin 10 mg; sugammadex bila rokuronium dicurigai (efek tidak pasti)"]);
	K("Spinal tinggi / total", "red", ["Tanda: hipotensi berat, bradikardia, sesak, tangan lemah, sulit bicara, apnea, penurunan kesadaran", "Oksigenasi & ventilasi (intubasi bila perlu), posisi telentang dengan tungkai diangkat (jangan Trendelenburg ekstrem)", "Efedrin/fenilefrin/epinefrin, atropin untuk bradikardia, cairan cepat; pada SC: dorong uterus ke kiri", "Sedasi setelah intubasi (pasien bisa sadar)"]);
	K("Aspirasi isi lambung", "amber", ["Posisi kepala bawah + miring, suction faring, intubasi untuk proteksi", "Suction trakea sebelum ventilasi tekanan positif bila partikel; bronkoskopi bila partikel besar", "Ventilasi protektif, PEEP; antibiotik hanya bila ada tanda infeksi (bukan profilaksis rutin), steroid tidak dianjurkan"]);
}
