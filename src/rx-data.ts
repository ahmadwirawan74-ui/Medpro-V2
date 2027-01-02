/**
 * MedPro 3.3 — Data pendukung "Tulis resep": penyesuaian dosis ginjal terstruktur, kriteria Beers/STOPP (lansia),
 * alternatif saat hamil/menyusui, penanda high-alert/LASA/narkotika/psikotropika/OOT, antibiotik (durasi standar),
 * dan interaksi obat–makanan dalam bahasa awam.
 * Rujukan: BNF 2024 (Renal impairment), Sanford Guide 2024, AGS Beers Criteria 2023, STOPP/START v3 (2023),
 * ISMP High-Alert Medications 2024, Permenkes 3/2015 & PerBPOM 10/2019 (OOT), Kemenkes Pedoman Penggunaan Antibiotik 2021,
 * Permenkes 5/2014 (PPK FKTP). Nilai adalah panduan praktis dewasa — selalu verifikasi dengan pedoman terbaru.
 */

// ------------------------------------------------------------------ ginjal
/** Aturan berlaku bila CrCl/eGFR < lt. Dipilih aturan dengan ambang terkecil yang masih terpenuhi. */
export interface RenalRule { lt: number; f?: number; freq?: number; maxDay?: number; avoid?: boolean; t: string }
const NSAID: RenalRule[] = [{ lt: 60, t: "CrCl 30–59: dosis efektif terendah, sesingkat mungkin; pantau kreatinin" }, { lt: 30, avoid: true, t: "CrCl < 30: hindari OAINS (memperburuk fungsi ginjal) — pakai parasetamol" }];
const ACEI: RenalRule[] = [{ lt: 30, f: 0.5, t: "CrCl < 30: mulai setengah dosis, titrasi pelan; pantau kalium & kreatinin" }];
export const RENAL: Record<string, RenalRule[]> = {
	paracetamol: [{ lt: 30, freq: 4, t: "CrCl < 30: interval minimal 6 jam" }],
	amoksisilin: [{ lt: 30, freq: 2, t: "CrCl 10–29: dosis lazim tiap 12 jam" }, { lt: 10, freq: 1, t: "CrCl < 10: dosis lazim tiap 24 jam" }],
	amoksiklav: [{ lt: 30, freq: 2, t: "CrCl 10–29: 500/125 mg tiap 12 jam (hindari tablet 875 mg)" }, { lt: 10, freq: 1, t: "CrCl < 10: 500/125 mg tiap 24 jam" }],
	ampisilin: [{ lt: 30, freq: 2, t: "CrCl 10–29: tiap 6–12 jam" }, { lt: 10, freq: 1, t: "CrCl < 10: tiap 12–24 jam" }],
	sefadroksil: [{ lt: 50, freq: 2, t: "CrCl 25–49: tiap 12 jam" }, { lt: 25, freq: 1, t: "CrCl 10–24: tiap 24 jam (< 10: tiap 36 jam)" }],
	sefaleksin: [{ lt: 30, freq: 2, t: "CrCl 10–29: tiap 8–12 jam" }, { lt: 10, freq: 1, t: "CrCl < 10: tiap 12–24 jam" }],
	sefiksim: [{ lt: 60, f: 0.75, t: "CrCl 21–59: 75% dosis" }, { lt: 21, f: 0.5, t: "CrCl ≤ 20: 50% dosis" }],
	sefuroksim: [{ lt: 30, freq: 1, t: "CrCl 10–29: dosis lazim tiap 24 jam" }],
	siprofloksasin: [{ lt: 30, freq: 1, t: "CrCl < 30: 250–500 mg tiap 18–24 jam" }],
	levofloksasin: [{ lt: 50, f: 0.5, t: "CrCl 20–49: dosis awal penuh, lanjut 50% tiap 24 jam" }, { lt: 20, f: 0.5, freq: 0.5, t: "CrCl 10–19: dosis awal penuh, lanjut 50% tiap 48 jam" }],
	kotrimoksazol: [{ lt: 30, f: 0.5, t: "CrCl 15–30: 50% dosis" }, { lt: 15, avoid: true, t: "CrCl < 15: hindari" }],
	nitrofurantoin: [{ lt: 30, avoid: true, t: "CrCl < 30: hindari (kadar urin tidak efektif, toksisitas meningkat)" }],
	klaritromisin: [{ lt: 30, f: 0.5, t: "CrCl < 30: 50% dosis" }],
	flukonazol: [{ lt: 50, f: 0.5, t: "CrCl ≤ 50: 50% dosis (kecuali dosis tunggal 150 mg)" }],
	asiklovir: [{ lt: 25, freq: 3, t: "CrCl 10–25: maksimal tiap 8 jam" }, { lt: 10, freq: 2, t: "CrCl < 10: tiap 12 jam" }],
	valasiklovir: [{ lt: 50, freq: 2, t: "CrCl 30–49: tiap 12 jam" }, { lt: 30, freq: 1, t: "CrCl 10–29: tiap 24 jam" }],
	oseltamivir: [{ lt: 60, f: 0.5, t: "CrCl 31–60: 30 mg 2× sehari" }, { lt: 31, f: 0.5, freq: 1, t: "CrCl 11–30: 30 mg 1× sehari" }],
	etambutol: [{ lt: 30, freq: 0.5, t: "CrCl < 30: 15–25 mg/kg 3× seminggu (bukan harian)" }],
	pirazinamid: [{ lt: 30, freq: 0.5, t: "CrCl < 30: 25–35 mg/kg 3× seminggu (bukan harian)" }],
	metformin: [{ lt: 45, maxDay: 1000, t: "eGFR 30–44: maksimal 1.000 mg/hari; jangan memulai terapi baru" }, { lt: 30, avoid: true, t: "eGFR < 30: kontraindikasi (asidosis laktat)" }],
	glibenklamid: [{ lt: 60, avoid: true, t: "Gangguan ginjal: hindari (hipoglikemia berkepanjangan) — ganti gliklazid atau insulin" }],
	glimepirid: [{ lt: 30, maxDay: 1, t: "CrCl < 30: mulai 1 mg/hari, titrasi hati-hati (risiko hipoglikemia)" }],
	sitagliptin: [{ lt: 45, f: 0.5, t: "eGFR 30–44: 50 mg/hari" }, { lt: 30, f: 0.25, t: "eGFR < 30: 25 mg/hari" }],
	allopurinol: [{ lt: 60, maxDay: 200, t: "CrCl 30–59: mulai ≤ 100 mg/hari, maksimal ± 200 mg/hari" }, { lt: 30, maxDay: 100, t: "CrCl < 30: 50–100 mg/hari" }],
	kolkisin: [{ lt: 30, f: 0.5, t: "CrCl < 30: kurangi dosis; jangan diulang dalam 2 minggu" }],
	famotidin: [{ lt: 60, f: 0.5, t: "CrCl < 60: 50% dosis atau interval 2× lebih panjang" }],
	ranitidin: [{ lt: 50, freq: 1, t: "CrCl < 50: 150 mg tiap 24 jam" }],
	metoklopramid: [{ lt: 60, f: 0.5, t: "CrCl < 60: 50% dosis" }],
	setirizin: [{ lt: 50, f: 0.5, t: "CrCl < 50: 5 mg/hari" }],
	levosetirizin: [{ lt: 50, freq: 0.5, t: "CrCl 30–49: 5 mg tiap 48 jam" }, { lt: 30, freq: 0.5, t: "CrCl < 30: 5 mg 2× seminggu" }],
	loratadin: [{ lt: 30, freq: 0.5, t: "CrCl < 30: 10 mg tiap 48 jam" }],
	gabapentin: [{ lt: 60, f: 0.5, t: "CrCl 30–59: total 400–1.400 mg/hari" }, { lt: 30, f: 0.25, t: "CrCl 15–29: total 200–700 mg/hari" }],
	pregabalin: [{ lt: 60, f: 0.5, t: "CrCl 30–59: 50% dosis" }, { lt: 30, f: 0.25, t: "CrCl 15–29: 25% dosis" }],
	levetirasetam: [{ lt: 50, f: 0.5, t: "CrCl 30–49: 250–750 mg 2× sehari" }],
	tramadol: [{ lt: 30, freq: 2, maxDay: 200, t: "CrCl < 30: tiap 12 jam, maksimal 200 mg/hari" }],
	kodein: [{ lt: 30, avoid: true, t: "CrCl < 30: hindari (metabolit menumpuk → depresi napas)" }],
	morfin: [{ lt: 50, f: 0.75, t: "CrCl 20–50: 75% dosis, interval lebih panjang" }, { lt: 20, f: 0.5, t: "CrCl < 20: 50% dosis — pertimbangkan opioid lain" }],
	digoksin: [{ lt: 50, f: 0.5, t: "CrCl < 50: kurangi dosis (± 0,0625–0,125 mg/hari) & pantau kadar/nadi" }],
	spironolakton: [{ lt: 30, avoid: true, t: "eGFR < 30: hindari (hiperkalemia)" }],
	hct: [{ lt: 30, avoid: true, t: "CrCl < 30: kurang efektif — ganti furosemid" }],
	kaptopril: ACEI, ramipril: ACEI, lisinopril: ACEI,
	enoksaparin: [{ lt: 30, freq: 1, t: "CrCl < 30: 1 mg/kg 1× sehari" }],
	antasida: [{ lt: 30, avoid: true, t: "CrCl < 30: hindari pemakaian rutin (akumulasi magnesium/aluminium)" }],
	alendronat: [{ lt: 35, avoid: true, t: "CrCl < 35: tidak dianjurkan" }],
	empagliflozin: [{ lt: 20, avoid: true, t: "eGFR < 20: jangan memulai" }], dapagliflozin: [{ lt: 25, avoid: true, t: "eGFR < 25: jangan memulai" }],
	// obat tambahan: BNF 85 (2023) bagian "Renal impairment" tiap monografi
	fondaparinuks: [{ lt: 50, t: "CrCl 20–49: risiko perdarahan naik, pertimbangkan dosis lebih rendah" }, { lt: 20, avoid: true, t: "CrCl < 20: hindari" }],
	dabigatran: [{ lt: 50, t: "CrCl 30–49: pertimbangkan 110 mg 2× sehari bila risiko perdarahan tinggi" }, { lt: 30, avoid: true, t: "CrCl < 30: kontraindikasi" }],
	"sakubitril-valsartan": [{ lt: 60, f: 0.5, t: "eGFR 30–59: pertimbangkan mulai 24/26 mg 2× sehari" }, { lt: 30, f: 0.5, t: "eGFR < 30: mulai 24/26 mg 2× sehari; hindari pada gagal ginjal tahap akhir" }],
	indapamid: [{ lt: 30, avoid: true, t: "CrCl < 30: hindari" }], telmisartan: [{ lt: 30, f: 0.5, t: "Gangguan berat: mulai 20 mg sekali sehari; pantau kalium dan kreatinin" }],
	tiotropium: [{ lt: 50, t: "CrCl ≤ 50: pakai hanya bila manfaat lebih besar dari risiko" }], sefepim: [{ lt: 60, f: 0.5, t: "CrCl < 60: kurangi dosis menurut label; waspada ensefalopati dan kejang" }],
	linezolid: [{ lt: 30, t: "CrCl < 30: hati-hati, pantau trombosit tiap minggu" }], fosfomisin: [{ lt: 10, avoid: true, t: "CrCl < 10: hindari" }], valgansiklovir: [{ lt: 60, f: 0.5, t: "CrCl < 60: kurangi dosis menurut label" }],
	klozapin: [{ lt: 30, avoid: true, t: "Gangguan berat: hindari" }], topiramat: [{ lt: 71, f: 0.5, t: "CrCl ≤ 70: separuh dosis awal dan rumatan" }], venlafaksin: [{ lt: 30, f: 0.5, t: "eGFR < 30: separuh dosis" }],
	duloksetin: [{ lt: 30, avoid: true, t: "CrCl < 30: hindari" }], paroksetin: [{ lt: 30, maxDay: 20, t: "CrCl < 30: hati-hati, pakai dosis terendah" }], memantin: [{ lt: 50, maxDay: 10, t: "eGFR 30–49: 10 mg/hari, boleh naik sampai 20 mg bila cocok" }, { lt: 30, maxDay: 10, t: "eGFR 5–29: 10 mg/hari" }, { lt: 5, avoid: true, t: "eGFR < 5: hindari" }],
	pramipeksol: [{ lt: 50, f: 0.5, freq: 2, t: "CrCl 20–50: dosis awal dibagi 2× sehari" }, { lt: 20, f: 0.5, freq: 1, t: "CrCl < 20: sekali sehari" }], febuksostat: [{ lt: 30, t: "CrCl < 30: hati-hati, data terbatas" }],
	leflunomid: [{ lt: 60, avoid: true, t: "Gangguan sedang–berat: hindari" }], azatioprin: [{ lt: 50, f: 0.75, t: "Pertimbangkan dosis awal lebih rendah; darah lengkap lebih sering" }], zoledronat: [{ lt: 30, avoid: true, t: "CrCl < 30: hindari (pada hiperkalsemia: hindari bila kreatinin > 400 µmol/L)" }],
	ibuprofen: NSAID, mefenamat: NSAID, diklofenak: NSAID, ketorolak: NSAID, meloksikam: NSAID, naproksen: NSAID, piroksikam: NSAID, celecoxib: NSAID, metamizol: NSAID, indometasin: NSAID,
};
export function renalRule(id: string | undefined, cr: number): RenalRule | null {
	if (!id || !(cr > 0)) return null;
	const rs = RENAL[id]; if (!rs) return null;
	const hit = rs.filter((r) => cr < r.lt).sort((a, b) => a.lt - b.lt)[0];
	return hit ?? null;
}

// ------------------------------------------------------------------ lansia (Beers 2023 / STOPP v3)
const AH1 = "Antihistamin generasi 1: antikolinergik kuat (bingung, retensi urin, konstipasi, jatuh) — pilih setirizin/loratadin.";
const BZD = "Benzodiazepin/barbiturat: risiko jatuh, fraktur, delirium, kecelakaan — hindari; atasi insomnia dengan sleep hygiene.";
const NS = "OAINS pada lansia: perdarahan saluran cerna & gangguan ginjal — hindari pemakaian lama; bila perlu, singkat + PPI.";
const NS2 = "Termasuk OAINS yang paling dihindari pada lansia (risiko perdarahan saluran cerna & ginjal tertinggi).";
const PPI = "PPI > 8 minggu tanpa indikasi jelas: hindari (infeksi C. difficile, fraktur, hipomagnesemia) — evaluasi untuk dihentikan bertahap.";
const AP = "Antipsikotik: hindari untuk gangguan perilaku pada demensia/delirium kecuali cara lain gagal (stroke, kematian meningkat).";
const SU = "Sulfonilurea: risiko hipoglikemia pada lansia — pilih dosis rendah, hindari kerja panjang.";
export const BEERS: Record<string, string> = {
	ctm: AH1, difenhidramin: AH1, prometazin: AH1, hidroksizin: AH1, deksklorfeniramin: AH1, dimenhidrinat: AH1, siproheptadin: AH1,
	diazepam: BZD, alprazolam: BZD, lorazepam: BZD, midazolam: BZD, fenobarbital: BZD, klonazepam: BZD, klobazam: BZD,
	amitriptilin: "TCA: antikolinergik kuat, hipotensi ortostatik, sedasi — hindari.",
	glibenklamid: "Glibenklamid (kerja panjang): hipoglikemia berkepanjangan — hindari, pilih gliklazid.", glimepirid: SU,
	ibuprofen: NS, mefenamat: NS, diklofenak: NS, naproksen: NS, meloksikam: NS, celecoxib: NS, metamizol: NS, ketorolak: NS2, piroksikam: NS2, indometasin: NS2,
	metoklopramid: "Efek ekstrapiramidal & tardive dyskinesia — hindari kecuali gastroparesis (maks 5 hari).",
	hiosin: "Antispasmodik antikolinergik — hindari pada lansia.", triheksifenidil: "Antikolinergik — hindari (bingung, retensi urin); tidak untuk mencegah efek samping antipsikotik.",
	nifedipin: "Nifedipin lepas cepat: hipotensi & iskemia miokard — hindari (pakai sediaan lepas lambat atau amlodipin).",
	digoksin: "Bukan lini pertama AF/gagal jantung; bila dipakai, dosis ≤ 0,125 mg/hari (risiko toksisitas).",
	spironolakton: "Hindari > 25 mg/hari pada gagal jantung atau CrCl < 30 (hiperkalemia).",
	omeprazol: PPI, lansoprazol: PPI, esomeprazol: PPI, pantoprazol: PPI,
	aspirin: "Hindari untuk pencegahan primer kardiovaskular (perdarahan > manfaat).",
	warfarin: "Hindari memulai warfarin sebagai pilihan pertama AF/VTE kecuali DOAC tidak bisa dipakai.",
	aripiprazol: AP, klozapin: AP, nortriptilin: "TCA: antikolinergik, hipotensi ortostatik — hindari bila ada demensia, jatuh, atau gangguan hantaran jantung.", paroksetin: "SSRI dengan antikolinergik kuat — pilih sertralin atau escitalopram; pantau natrium.",
	zolpidem: "Obat Z: risiko jatuh, fraktur, dan delirium — hindari; bila terpaksa 5 mg dan singkat.", doksazosin: "Penyekat alfa: hipotensi ortostatik — hindari sebagai obat hipertensi.", dabigatran: "Perdarahan saluran cerna lebih tinggi pada ≥ 75 tahun; cek fungsi ginjal.",
	haloperidol: AP, olanzapin: AP, kuetiapin: AP, risperidon: AP, klorpromazin: AP,
	metildopa: "Antihipertensi sentral: bradikardia, hipotensi ortostatik, depresi — hindari sebagai lini pertama.",
	nitrofurantoin: "Hindari bila CrCl < 30 atau untuk profilaksis jangka panjang (toksisitas paru/hati).",
	tramadol: "Hati-hati: hiponatremia/SIADH, kejang, risiko jatuh — pantau natrium.",
	fluoksetin: "SSRI: hiponatremia & risiko jatuh — pantau natrium di awal terapi.", sertralin: "SSRI: hiponatremia & risiko jatuh — pantau natrium di awal terapi.", escitalopram: "SSRI: hiponatremia & risiko jatuh — pantau natrium di awal terapi.",
	flunarizin: "(STOPP) Parkinsonisme & depresi pada lansia — hindari pemakaian lama.",
	insulin: "Hindari regimen sliding scale saja tanpa insulin basal (hipoglikemia).",
	kodein: "Opioid: konstipasi, sedasi, jatuh — beri pencahar bila > 3 hari.", morfin: "Opioid: mulai dosis rendah, beri pencahar; risiko jatuh & delirium.",
	prednison: "Kortikosteroid: delirium, hiperglikemia, osteoporosis — sesingkat mungkin.",
};

// ------------------------------------------------------------------ kehamilan & menyusui
export const PREG_ALT: Record<string, { alt: string[]; t?: string }> = {
	ibuprofen: { alt: ["paracetamol"], t: "OAINS dihindari (terutama ≥ 20 minggu: oligohidramnion, penutupan duktus arteriosus)." },
	mefenamat: { alt: ["paracetamol"] }, diklofenak: { alt: ["paracetamol"] }, ketorolak: { alt: ["paracetamol"] }, meloksikam: { alt: ["paracetamol"] }, naproksen: { alt: ["paracetamol"] }, piroksikam: { alt: ["paracetamol"] }, celecoxib: { alt: ["paracetamol"] }, metamizol: { alt: ["paracetamol"] },
	kaptopril: { alt: ["metildopa", "nifedipin", "labetalol"], t: "ACE-inhibitor/ARB kontraindikasi (fetotoksik trimester 2–3)." }, ramipril: { alt: ["metildopa", "nifedipin", "labetalol"] }, lisinopril: { alt: ["metildopa", "nifedipin", "labetalol"] },
	telmisartan: { alt: ["metildopa", "nifedipin", "labetalol"] }, "sakubitril-valsartan": { alt: [], t: "Kontraindikasi; rujuk kardiologi." }, indapamid: { alt: ["metildopa", "nifedipin", "labetalol"] }, topiramat: { alt: ["levetirasetam", "lamotrigin"], t: "Topiramat menaikkan risiko celah bibir — rujuk neurolog; jangan hentikan mendadak." }, leflunomid: { alt: [], t: "Kontraindikasi; perlu prosedur pembersihan obat." }, dabigatran: { alt: ["enoksaparin", "heparin"] }, letrozol: { alt: [] }, zoledronat: { alt: [] }, valgansiklovir: { alt: [] },
	kandesartan: { alt: ["metildopa", "nifedipin", "labetalol"] }, losartan: { alt: ["metildopa", "nifedipin", "labetalol"] }, valsartan: { alt: ["metildopa", "nifedipin", "labetalol"] },
	atorvastatin: { alt: [], t: "Statin dihentikan selama kehamilan." }, simvastatin: { alt: [], t: "Statin dihentikan selama kehamilan." }, rosuvastatin: { alt: [], t: "Statin dihentikan selama kehamilan." },
	siprofloksasin: { alt: ["sefiksim", "amoksisilin", "sefaleksin"], t: "Fluorokuinolon dihindari; untuk ISK pilih sefaleksin/amoksisilin." }, levofloksasin: { alt: ["sefiksim", "amoksisilin", "sefaleksin"] },
	doksisiklin: { alt: ["azitromisin", "amoksisilin"], t: "Tetrasiklin kontraindikasi (gigi & tulang janin)." }, tetrasiklin: { alt: ["azitromisin", "amoksisilin"] },
	kotrimoksazol: { alt: ["sefaleksin", "amoksisilin"], t: "Kotrimoksazol dihindari (trimester 1: antagonis folat; aterm: kernikterus)." },
	albendazol: { alt: ["pirantel"], t: "Albendazol/mebendazol dihindari trimester 1." }, mebendazol: { alt: ["pirantel"] },
	griseofulvin: { alt: ["klotrimazol", "mikonazol"], t: "Antijamur oral dihindari — pakai topikal." }, ketokonazol: { alt: ["klotrimazol", "mikonazol"] }, itrakonazol: { alt: ["klotrimazol", "mikonazol"] }, terbinafin: { alt: ["klotrimazol", "mikonazol"] },
	ivermektin: { alt: ["permetrin"], t: "Untuk skabies pakai permetrin topikal." },
	warfarin: { alt: ["enoksaparin", "heparin"], t: "Warfarin teratogenik — ganti heparin/LMWH (rujuk)." },
	valproat: { alt: ["levetirasetam"], t: "Valproat paling teratogenik — rujuk neurolog; jangan hentikan mendadak." }, fenitoin: { alt: ["levetirasetam"] }, karbamazepin: { alt: ["levetirasetam"] },
	glibenklamid: { alt: ["insulin", "metformin"], t: "Diabetes pada kehamilan: insulin pilihan utama." }, glimepirid: { alt: ["insulin", "metformin"] },
	spironolakton: { alt: ["furosemid"] }, metimazol: { alt: ["ptu"], t: "Trimester 1 pilih PTU." },
	kodein: { alt: ["paracetamol"] }, tramadol: { alt: ["paracetamol"] },
	tretinoin: { alt: ["benzoilperoksida", "klindamisintop"] }, podofilin: { alt: ["tca"] },
	misoprostol: { alt: [], t: "Kontraindikasi kecuali indikasi obstetri." }, metotreksat: { alt: [], t: "Kontraindikasi." }, primakuin: { alt: [], t: "Tunda sampai setelah persalinan." }, finasterid: { alt: [], t: "Kontraindikasi." }, amiodaron: { alt: [] },
	litium: { alt: [], t: "Rujuk psikiater." }, alendronat: { alt: [] }, tamoksifen: { alt: [] },
};
export const LACT_ALT: Record<string, { alt: string[]; t?: string }> = {
	kodein: { alt: ["paracetamol", "ibuprofen"], t: "Kodein dihindari saat menyusui (depresi napas bayi pada ibu metabolizer cepat)." }, tramadol: { alt: ["paracetamol", "ibuprofen"] },
	aspirin: { alt: ["paracetamol", "ibuprofen"], t: "Aspirin analgesik dihindari (sindrom Reye pada bayi)." },
	siprofloksasin: { alt: ["amoksisilin", "sefaleksin", "sefiksim"] }, levofloksasin: { alt: ["amoksisilin", "sefaleksin", "sefiksim"] },
	kotrimoksazol: { alt: ["amoksisilin", "sefaleksin"], t: "Hindari bila bayi < 1 bulan, prematur, atau ikterik." },
	pseudoefedrin: { alt: ["nasalsalin"], t: "Dapat mengurangi produksi ASI." }, kok: { alt: ["levonorgestrel"], t: "Pil kombinasi estrogen menurunkan produksi ASI — pilih kontrasepsi progestin." },
	diazepam: { alt: [], t: "Hindari dosis berulang (bayi mengantuk, sulit menyusu)." }, alprazolam: { alt: [] }, amiodaron: { alt: [] }, litium: { alt: [] }, metotreksat: { alt: [] },
};

// ------------------------------------------------------------------ penanda khusus
export const NARKO = new Set(["morfin", "kodein", "fentanil", "petidin", "metadon", "oksikodon", "hidromorfon"]);
export const PSIKO = new Set(["diazepam", "alprazolam", "lorazepam", "midazolam", "fenobarbital", "klonazepam", "klobazam", "zolpidem", "estazolam", "metilfenidat"]);
/** Obat-obat tertentu yang sering disalahgunakan (PerBPOM 10/2019). */
export const OOT = new Set(["tramadol", "triheksifenidil", "klorpromazin", "amitriptilin", "haloperidol", "dekstrometorfan"]);
export const HIGH_ALERT: Record<string, string> = {
	insulin: "Insulin: tulis unit dengan huruf lengkap (\"unit\", bukan \"U\"), jenis & jam suntik jelas.", glargin: "Insulin basal: tulis unit lengkap, jangan disingkat \"U\".",
	kcl: "Elektrolit pekat: wajib diencerkan, tidak boleh bolus IV.", natbik: "Elektrolit pekat: periksa pengenceran & kecepatan.", mgso4: "MgSO₄: cek refleks patela, napas, urin; siapkan kalsium glukonat.",
	heparin: "Antikoagulan: cek dosis ganda & tanda perdarahan.", enoksaparin: "Antikoagulan: cek dosis per kg & fungsi ginjal.", warfarin: "Antikoagulan: tulis dosis & jadwal INR jelas.", apixaban: "Antikoagulan oral: cek dosis & fungsi ginjal.", rivaroxaban: "Antikoagulan oral: minum bersama makan; cek fungsi ginjal.",
	fondaparinuks: "Antikoagulan: cek dosis, berat badan, dan fungsi ginjal.", dabigatran: "Antikoagulan oral: cek fungsi ginjal; jangan pada katup mekanik.", tikagrelor: "Antiplatelet kuat: cek lama terapi dan dosis aspirin ≤ 100 mg.", klozapin: "Wajib pantau neutrofil; mulai ulang dari 12,5 mg bila terputus > 48 jam.", teofilin: "Indeks terapi sempit: cek interaksi, rokok, dan kadar obat.", "amfoterisin-b": "Jangan tertukar bentuk biasa dan liposomal: dosisnya berbeda.", neostigmin: "Siapkan atropin.", azatioprin: "Jangan bersama alopurinol atau febuksostat tanpa pengurangan dosis.",
	morfin: "Opioid: cek dosis, frekuensi & pencahar.", fentanil: "Opioid poten: cek konversi dosis.", kodein: "Opioid: tulis jumlah dengan angka & huruf.",
	metotreksat: "Metotreksat oral 1× SEMINGGU (bukan harian) — tulis hari minum dengan jelas; berikan asam folat.",
	digoksin: "Indeks terapi sempit: cek nadi & dosis.", oksitosin: "Uterotonika: hanya di fasilitas dengan pemantauan.", epinefrin: "Cek konsentrasi (1:1.000 vs 1:10.000) & rute.",
	norepinefrin: "Vasopresor: lewat pompa, pantau tekanan darah.", dopamin: "Vasopresor: lewat pompa.", dobutamin: "Inotropik: lewat pompa.", streptokinase: "Trombolitik: hanya dengan protokol.",
	glibenklamid: "Sulfonilurea oral (high-alert ISMP): hipoglikemia — edukasi makan teratur.", glimepirid: "Sulfonilurea oral (high-alert ISMP): hipoglikemia — edukasi makan teratur.", gliklazid: "Sulfonilurea oral (high-alert ISMP): hipoglikemia.",
	dekstrosa: "Dekstrosa pekat (≥ 20%): cek konsentrasi & akses vena.",
};
/** Pasangan nama mirip (look-alike sound-alike) + penulisan tall-man. */
export const LASA: [string, string, string][] = [
	["metformin", "metronidazol", "metFORMIN vs metroNIDAZOL"], ["glibenklamid", "glimepirid", "gliBENKLAMID vs gliMEPIRID"], ["hidralazin", "hidroksizin", "hidrALAZIN vs hidrOXIZIN"],
	["klorpromazin", "klorpropamid", "klorproMAZIN vs klorproPAMID"], ["dopamin", "dobutamin", "DOPamin vs DOBUTamin"], ["epinefrin", "efedrin", "EPINEFrin vs EFEDrin"],
	["sefotaksim", "seftriakson", "sefoTAKSIM vs sefTRIAKSON"], ["seftriakson", "seftazidim", "sefTRIAKSON vs sefTAZIDIM"], ["mefenamat", "traneksamat", "asam MEFENamat vs asam TRANEKSamat"],
	["metildopa", "levodopa", "METILdopa vs LEVOdopa"], ["prednison", "prednisolon", "predniSON vs predniSOLON"], ["deksametason", "dekstrometorfan", "deksaMETASON vs dekstroMETORFAN"],
	["diltiazem", "diazepam", "dilTIAZEM vs diAZEPAM"], ["losartan", "valsartan", "LOsartan vs VALsartan"], ["amlodipin", "amilorid", "amLODIPIN vs amiLORID"],
	["lamivudin", "lamotrigin", "lamiVUDIN vs lamoTRIGIN"], ["karbamazepin", "okskarbazepin", "KARBAMazepin vs OKSKARBazepin"], ["omeprazol", "esomeprazol", "OMEprazol vs ESOMEprazol"],
	["hidrokortison", "hidroklorotiazid", "hidroKORTISON vs hidroKLOROTIAZID (HCT)"], ["setirizin", "sertralin", "seTIRIZIN vs SERTRAlin"], ["klonazepam", "klonidin", "klonAZEPAM vs klonIDIN"],
];
/** Terbilang (bahasa Indonesia) untuk jumlah narkotika/psikotropika. */
export function terbilang(n: number): string {
	const s = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
	n = Math.floor(Math.abs(n));
	if (n < 12) return s[n] || "nol";
	if (n < 20) return terbilang(n - 10) + " belas";
	if (n < 100) return (terbilang(Math.floor(n / 10)) + " puluh " + terbilang(n % 10)).trim();
	if (n < 200) return ("seratus " + terbilang(n - 100)).trim();
	if (n < 1000) return (terbilang(Math.floor(n / 100)) + " ratus " + terbilang(n % 100)).trim();
	if (n < 2000) return ("seribu " + terbilang(n - 1000)).trim();
	return (terbilang(Math.floor(n / 1000)) + " ribu " + terbilang(n % 1000)).trim();
}

// ------------------------------------------------------------------ antibiotik
export const ABX_EXTRA = new Set(["isoniazid", "rifampisin", "pirazinamid", "etambutol", "tinidazol", "dapson", "klofazimin", "metronidazol", "nitrofurantoin", "sefaleksin", "tiamfenikol", "kloramfenikol"]);
/** Durasi standar terapi antibiotik rawat jalan (dewasa, kecuali disebut). [kata kunci diagnosis, judul, anjuran, hari]. */
export const ABX_DUR: [RegExp, string, string, number][] = [
	[/faringitis|tonsil/i, "Faringitis/tonsilitis streptokokus", "Amoksisilin 10 hari (atau benzatin penisilin dosis tunggal)", 10],
	[/sinusitis|rinosinusitis/i, "Rinosinusitis bakterial akut", "5–7 hari dewasa; 10 hari anak", 7],
	[/otitis media|\boma\b/i, "Otitis media akut", "Anak < 2 tahun 10 hari; ≥ 2 tahun 5–7 hari", 7],
	[/pneumonia/i, "Pneumonia komunitas rawat jalan", "5 hari (minimal; bebas demam 48–72 jam)", 5],
	[/sistitis|isk|infeksi saluran kemih/i, "ISK bawah (sistitis) tanpa komplikasi", "Wanita: nitrofurantoin 5 hari / kotrimoksazol 3 hari; pria 7 hari", 5],
	[/pielonefritis/i, "Pielonefritis", "Siprofloksasin 7 hari; antibiotik lain 10–14 hari", 7],
	[/selulitis|erisipelas/i, "Selulitis/erisipelas", "5 hari, perpanjang bila belum membaik", 5],
	[/impetigo/i, "Impetigo", "Topikal 5 hari; oral 7 hari bila luas", 7],
	[/tifoid|demam tifoid|tipes/i, "Demam tifoid", "Sefiksim 10–14 hari / azitromisin 7 hari / kloramfenikol 14 hari", 14],
	[/disentri|shigel/i, "Disentri basiler", "Siprofloksasin 3 hari / azitromisin 3 hari / sefiksim 5 hari", 3],
	[/gonore/i, "Gonore", "Seftriakson IM dosis tunggal", 1], [/klamidia|uretritis non/i, "Klamidia", "Azitromisin dosis tunggal atau doksisiklin 7 hari", 7],
	[/pylori|ulkus peptik|dispepsia/i, "Eradikasi H. pylori", "Terapi kombinasi 14 hari", 14], [/tb|tuberkulosis/i, "Tuberkulosis", "2RHZE/4RH (6 bulan) — obat program", 180],
	[/leptospir/i, "Leptospirosis ringan", "Doksisiklin 7 hari", 7], [/kolera/i, "Kolera", "Doksisiklin dosis tunggal", 1],
	[/gigi|abses dentoalveolar|pulpitis/i, "Infeksi odontogenik", "Amoksisilin 5–7 hari (drainase lebih penting)", 5],
];
/** Diagnosis yang umumnya TIDAK memerlukan antibiotik (indikator POR Kemenkes). */
export const NO_ABX: [RegExp, string][] = [
	[/common cold|rinofaringitis|nasofaringitis|selesma|ispa non ?pneumonia|ispa/i, "ISPA non-pneumonia/common cold umumnya virus — antibiotik tidak diperlukan (target POR ≤ 20%)."],
	[/influenza|flu\b/i, "Influenza: virus — antibiotik hanya bila ada komplikasi bakteri."],
	[/bronkitis akut/i, "Bronkitis akut pada orang sehat umumnya virus — antibiotik tidak dianjurkan."],
	[/diare|gastroenteritis|gea\b/i, "Diare akut non-spesifik: cukup oralit + zinc; antibiotik hanya untuk disentri/kolera (target POR ≤ 8%)."],
	[/varisela|cacar air|campak|morbili|dengue|dbd/i, "Infeksi virus — antibiotik tidak diperlukan kecuali ada infeksi sekunder."],
	[/mialgia|myalgia/i, "Mialgia: tidak perlu antibiotik/injeksi (target injeksi POR ≤ 1%)."],
];

// ------------------------------------------------------------------ obat–makanan (bahasa awam, untuk dokter & pasien)
const ALC = "Jangan minum alkohol; obat ini bisa membuat mengantuk — hati-hati mengemudi.";
const GRAPE = "Hindari jus/buah jeruk bali (grapefruit) dalam jumlah banyak.";
const KAL = "Hindari garam pengganti (garam rendah natrium berisi kalium) dan suplemen kalium.";
const PPIF = "Diminum 30–60 menit sebelum makan pagi.";
export const FOOD: Record<string, string> = {
	doksisiklin: "Jangan diminum bersama susu, antasida, atau suplemen zat besi/kalsium (beri jarak 2–3 jam). Minum dengan segelas air, jangan langsung berbaring.",
	tetrasiklin: "Jangan bersama susu, antasida, zat besi/kalsium (jarak 2–3 jam); minum dengan perut kosong.",
	siprofloksasin: "Jangan diminum bersamaan dengan susu/yoghurt, antasida, zat besi, kalsium, atau zinc — beri jarak 2 jam sebelum atau 6 jam sesudah. Kurangi kopi.",
	levofloksasin: "Beri jarak 2 jam dengan antasida, zat besi, kalsium, atau zinc.",
	sulfasferosus: "Jangan bersama teh, kopi, atau susu (jarak 2 jam); lebih baik dengan air jeruk. Tinja berwarna hitam itu normal.",
	warfarin: "Jaga porsi sayuran hijau tetap stabil setiap hari; jangan minum jamu/herbal (kunyit, jahe, temulawak, ginkgo) tanpa bertanya dokter; hindari alkohol.",
	metronidazol: "Jangan minum alkohol selama minum obat dan 3 hari sesudahnya (bisa mual-muntah hebat).", tinidazol: "Jangan minum alkohol selama terapi dan 3 hari sesudahnya.",
	telmisartan: KAL, "sakubitril-valsartan": KAL, tikagrelor: GRAPE, dolutegravir: "Minum 2 jam sebelum atau 6 jam sesudah antasida, kalsium, atau zat besi.", linezolid: "Hindari keju tua, daging fermentasi, tauco, dan kecap dalam jumlah banyak (tinggi tiramin).", teofilin: "Kurangi kopi dan teh kental; beri tahu dokter bila berhenti atau mulai merokok.", zolpidem: "Jangan dengan alkohol; jangan langsung sesudah makan besar.", fosfomisin: "Diminum saat perut kosong, sebelum tidur, setelah kencing.",
	amlodipin: GRAPE, nifedipin: GRAPE, simvastatin: GRAPE + " Diminum malam hari.", atorvastatin: GRAPE,
	levotiroksin: "Diminum saat perut kosong pagi hari, 30–60 menit sebelum sarapan; beri jarak 4 jam dengan kopi, susu, kalsium, dan zat besi.",
	kaptopril: "Diminum 1 jam sebelum makan. " + KAL, ramipril: KAL, lisinopril: KAL, losartan: KAL, kandesartan: KAL, valsartan: KAL, spironolakton: KAL,
	isoniazid: "Diminum perut kosong. Hindari ikan tongkol/cakalang dan keju berlebihan (bisa kemerahan, berdebar).",
	rifampisin: "Diminum perut kosong (1 jam sebelum makan). Air seni, keringat, dan air mata bisa berwarna merah-oranye (normal). Pil KB menjadi kurang efektif.",
	paracetamol: "Hindari minum alkohol (merusak hati).", allopurinol: "Diminum sesudah makan dengan banyak air putih (minimal 2 liter sehari).",
	metformin: "Diminum bersama atau sesudah makan; hindari alkohol.", aminofilin: "Kurangi kopi, teh kental, dan minuman berkafein (berdebar).",
	azitromisin: "Beri jarak 2 jam dengan antasida.", alendronat: "Diminum saat bangun tidur dengan segelas air putih, perut kosong; tetap duduk/berdiri tegak 30 menit.",
	griseofulvin: "Diminum bersama makanan berlemak (misalnya susu) agar terserap baik; hindari alkohol.", kalsium: "Beri jarak 2 jam dengan zat besi dan antibiotik.",
	diazepam: ALC, alprazolam: ALC, lorazepam: ALC, ctm: ALC, difenhidramin: ALC, tramadol: ALC, kodein: ALC, morfin: ALC, gabapentin: ALC, pregabalin: ALC, amitriptilin: ALC, hidroksizin: ALC, dimenhidrinat: ALC,
	omeprazol: PPIF, lansoprazol: PPIF, esomeprazol: PPIF, pantoprazol: PPIF, digoksin: "Jangan bersamaan dengan makanan sangat tinggi serat.",
	nitrofurantoin: "Diminum bersama makan; air seni bisa berwarna coklat tua (normal).", aspirin: "Diminum sesudah makan; hindari jamu pengencer darah.", klopidogrel: "Hindari jamu/herbal pengencer darah.",
	litium: "Jaga asupan garam & minum air tetap stabil; hindari dehidrasi.",
};
