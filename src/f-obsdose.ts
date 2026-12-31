/**
 * MedPro 2.1 — Dosis obat obstetri: MgSO₄ (preeklamsia/eklamsia), oksitosin (induksi/augmentasi & PPH), uterotonika
 * PPH, tokolitik, kortikosteroid pematangan paru, dan antihipertensi krisis kehamilan.
 * Rujukan: PNPK Diagnosis & Tata Laksana Preeklamsia (POGI/Kemenkes 2017), PNPK Persalinan Preterm (POGI 2018),
 * Buku Saku Pelayanan Kesehatan Ibu (Kemenkes 2013/2023), WHO recommendations for PPH (2012, 2023), WOMAN trial
 * (asam traneksamat), ACOG Committee Opinion 767 (2019, hipertensi akut), ACOG PB 171 (persalinan preterm).
 * Kalkulator membantu menghitung — keputusan klinis, kontraindikasi, dan protokol setempat tetap dipegang dokter.
 */
import type { HubView } from "./hub-view";
import { lengkap, alertBox, card, fmtN, grid, kv, note, num, result, seg, steps, store, table, tabs, toggle } from "./kit";

type T = "mg" | "oks" | "pph" | "toko" | "ht";
interface DS { t: T; mgPct: number; mgReg: "iv" | "im"; mgRate: number; mgBag: number; mgG: number; ren: boolean; oksIU: number; oksMl: number; df: number; oksMu: number; w: number }
const ds = (hub: HubView) => store<DS>(hub, "obsdose", () => ({ t: "mg", mgPct: 40, mgReg: "iv", mgRate: 1, mgBag: 500, mgG: 6, ren: false, oksIU: 5, oksMl: 500, df: 20, oksMu: 2, w: 60 }));

export function renderObsDose(hub: HubView, el: HTMLElement) {
	const s = ds(hub);
	tabs(el, [{ id: "mg", label: "MgSO₄", icon: "zap" }, { id: "oks", label: "Oksitosin drip", icon: "droplets" }, { id: "pph", label: "Uterotonika PPH", icon: "siren" }, { id: "toko", label: "Tokolitik & steroid", icon: "pause" }, { id: "ht", label: "Krisis hipertensi", icon: "activity" }], s.t, (id) => { s.t = id as T; hub.plugin.requestSave(); hub.renderPage(); }, "mp-k-tabs-sub");
	({ mg, oks, pph, toko, ht } as Record<T, (h: HubView, e: HTMLElement, s: DS) => void>)[s.t](hub, el, s);
	note(el, "Kalkulator membantu menghitung. Kontraindikasi, protokol rumah sakit, dan penilaian klinis tetap menjadi dasar keputusan.", "slate");
}

// ---------------------------------------------------------------- MgSO4
function mg(hub: HubView, el: HTMLElement, s: DS) {
	const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Magnesium sulfat — preeklamsia berat / eklamsia", icon: "zap", sub: "PNPK Preeklamsia POGI 2017 · WHO" });
	const r = c.createDiv("mp-k-row mp-k-wrap");
	seg(r, [["40", "Ampul/flakon 40%"], ["20", "20%"]], String(s.mgPct) as "40" | "20", (v) => { s.mgPct = +v; sv(); upd(); }, "Sediaan");
	seg(r, [["iv", "Rumatan IV (Zuspan)"], ["im", "Rumatan IM (Pritchard)"]], s.mgReg, (v) => { s.mgReg = v; sv(); hub.renderPage(); }, "Regimen");
	const out = c.createDiv();
	const r2 = c.createDiv("mp-k-row mp-k-wrap");
	if (s.mgReg === "iv") {
		num(r2, "Rumatan", s.mgRate, (v) => { s.mgRate = v; sv(); upd(); }, { unit: "g/jam", w: "120px", hint: "1 g/jam (POGI); 2 g/jam bila protokol" });
		num(r2, "Larutan: MgSO₄", s.mgG, (v) => { s.mgG = v; sv(); upd(); }, { unit: "g", w: "110px" });
		num(r2, "dalam cairan", s.mgBag, (v) => { s.mgBag = v; sv(); upd(); }, { unit: "mL", w: "120px" });
		num(r2, "Faktor tetes", s.df, (v) => { s.df = v; sv(); upd(); }, { unit: "tts/mL", w: "120px", hint: "Makro 20 · mikro 60" });
	}
	toggle(c, "Gangguan ginjal / oliguria", s.ren, (v) => { s.ren = v; sv(); hub.renderPage(); }, "Kreatinin > 1,1 mg/dL atau urin < 30 mL/jam");
	const upd = () => {
		out.empty();
		const mlPerG = 100 / s.mgPct; // mL larutan per gram
		const load4 = 4 * mlPerG;
		const g = grid(out, 200);
		result(g, { label: "Dosis awal 4 g IV", value: fmtN(load4, 1), unit: `mL MgSO₄ ${s.mgPct}%`, sub: s.mgPct === 40 ? "Encerkan dengan 10 mL aquadest → 20 mL (20%), IV pelan 15–20 menit" : "IV pelan 15–20 menit", tone: "blue" });
		if (s.mgReg === "iv") {
			const conc = lengkap(s.mgRate, s.mgG, s.mgBag, s.df) && s.mgBag > 0 ? s.mgG / s.mgBag : NaN; // g/mL
			const mlh = conc > 0 ? s.mgRate / conc : NaN;
			const tpm = (mlh * s.df) / 60;
			const prep = s.mgG * mlPerG;
			result(g, { label: `Rumatan ${fmtN(s.mgRate, 1)} g/jam`, value: fmtN(mlh, 1), unit: "mL/jam", sub: `≈ ${fmtN(tpm, 0)} tetes/menit (faktor ${s.df}) · ${fmtN(s.mgG, 1)} g = ${fmtN(prep, 1)} mL MgSO₄ ${s.mgPct}% dalam ${fmtN(s.mgBag, 0)} mL RL`, tone: s.ren ? "amber" : "green" });
			result(g, { label: "Satu larutan habis dalam", value: fmtN(s.mgG / s.mgRate, 1), unit: "jam", sub: "Lanjutkan hingga 24 jam pascapersalinan / kejang terakhir" });
		} else {
			const im5 = 5 * (100 / 50);
			result(g, { label: "Dosis awal IM 10 g (bersama 4 g IV)", value: fmtN(im5, 0) + " + " + fmtN(im5, 0), unit: "mL MgSO₄ 50%", sub: "5 g bokong kanan + 5 g bokong kiri, IM dalam (+ lidokain 2% 1 mL di spuit)", tone: "blue" });
			result(g, { label: "Rumatan IM", value: "5 g", unit: "tiap 4 jam", sub: `= ${fmtN(im5, 0)} mL MgSO₄ 50%, bokong bergantian — hanya bila syarat terpenuhi`, tone: s.ren ? "amber" : "green" });
		}
		if (s.ren) alertBox(out, "amber", "Gangguan ginjal", ["Dosis awal tetap 4 g; rumatan diturunkan (mis. 0,5 g/jam) atau ditunda sampai ada urin", "Periksa kadar Mg serum bila tersedia, nilai refleks & napas lebih sering"]);
	};
	upd();
	const syarat = card(el, { title: "Syarat setiap pemberian rumatan", icon: "list-checks", tone: "amber" });
	table(syarat, ["Pemeriksaan", "Syarat", "Bila tidak terpenuhi"], [["Refleks patela", "Positif", "Tunda rumatan"], ["Frekuensi napas", "≥ 16 x/menit", "Tunda; < 12 x/menit → antidot"], ["Produksi urin", "≥ 30 mL/jam (≥ 100 mL/4 jam)", "Kurangi/tunda rumatan"], ["Antidot tersedia", "Ca glukonat 10% di samping pasien", "Siapkan sebelum mulai"]]);
	const tox = card(el, { title: "Toksisitas & kejang berulang", icon: "alert-triangle", tone: "red" });
	table(tox, ["Kadar Mg serum", "Temuan"], [["4–7 mEq/L (4,8–8,4 mg/dL)", "Rentang terapeutik"], ["7–10 mEq/L", "Refleks patela hilang"], ["10–13 mEq/L", "Depresi napas"], ["> 15 mEq/L", "Gangguan konduksi jantung"], ["> 25 mEq/L", "Henti jantung"]]);
	steps(tox, [{ t: "Henti napas / RR < 12", d: "Hentikan MgSO₄. Ca glukonat 10% 10 mL (1 g) IV pelan 3–10 menit. Bantu napas (BVM/intubasi).", tone: "red" }, { t: "Kejang berulang", d: "Tambahan MgSO₄ 2 g IV (20%) dalam 5 menit (4 g bila BB > 70 kg). Bila tetap kejang: diazepam/benzodiazepin dan rujuk ICU.", tone: "amber" }]);
}

// ---------------------------------------------------------------- Oksitosin
function oks(hub: HubView, el: HTMLElement, s: DS) {
	const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Oksitosin drip — induksi/augmentasi persalinan", icon: "droplets", sub: "Ubah konsentrasi & faktor tetes sesuai alat di RS/PKM" });
	const r = c.createDiv("mp-k-row mp-k-wrap");
	num(r, "Oksitosin", s.oksIU, (v) => { s.oksIU = v; sv(); upd(); }, { unit: "IU", w: "110px" });
	num(r, "dalam", s.oksMl, (v) => { s.oksMl = v; sv(); upd(); }, { unit: "mL", w: "110px", hint: "D5% atau RL" });
	num(r, "Faktor tetes", s.df, (v) => { s.df = v; sv(); upd(); }, { unit: "tts/mL", w: "120px" });
	num(r, "Dosis yang diinginkan", s.oksMu, (v) => { s.oksMu = v; sv(); upd(); }, { unit: "mU/menit", w: "150px" });
	const out = c.createDiv();
	const upd = () => {
		out.empty();
		const muMl = (s.oksIU * 1000) / s.oksMl;
		const mlMin = s.oksMu / muMl;
		const g = grid(out, 200);
		result(g, { label: "Konsentrasi", value: fmtN(muMl, 1), unit: "mU/mL" });
		result(g, { label: `${fmtN(s.oksMu, 1)} mU/menit`, value: fmtN(mlMin * s.df, 1), unit: "tetes/menit", sub: `= ${fmtN(mlMin * 60, 1)} mL/jam (pompa infus)`, tone: s.oksMu > 20 ? "red" : "green" });
		const tbl: (string | number)[][] = [];
		for (const mu of [1, 2, 4, 6, 8, 10, 12, 16, 20]) { const m = mu / muMl; tbl.push([`${mu} mU/mnt`, fmtN(m * s.df, 1), fmtN(m * 60, 1)]); }
		table(out, ["Dosis", "Tetes/menit", "mL/jam"], tbl);
		if (s.oksMu > 20) alertBox(out, "red", "Di atas 20 mU/menit", "Melebihi dosis lazim maksimal di fasilitas dasar — risiko takisistol & ruptur uteri.");
	};
	upd();
	const p = card(el, { title: "Cara titrasi (Kemenkes / WHO)", icon: "list-ordered" });
	steps(p, [{ t: "Mulai 2 mU/menit", d: "5 IU dalam 500 mL dengan set makro 20 tts/mL: ± 4 tetes/menit. Protokol Kemenkes lazim: mulai 8 tetes/menit (± 4 mU/menit)." }, { t: "Naikkan tiap 30 menit", d: "Tambah 2 mU/menit (atau 4 tetes/menit) sampai his adekuat: 3–4 kali dalam 10 menit, masing-masing 40–60 detik." }, { t: "Batas", d: "Maksimal lazim 20 mU/menit (40 tetes/menit pada 5 IU/500 mL). Tidak ada kemajuan setelah dosis maksimal → evaluasi/rujuk.", tone: "amber" }, { t: "Hentikan bila", d: "His > 5 kali/10 menit atau > 90 detik, DJJ < 110 atau > 160 x/menit, tanda gawat janin, nyeri hebat terus-menerus.", tone: "red" }]);
	alertBox(el, "red", "Kontraindikasi induksi oksitosin", ["Disproporsi kepala-panggul, malpresentasi (letak lintang)", "Plasenta previa, vasa previa", "Bekas SC klasik / miomektomi menembus kavum", "Gawat janin"]);
}

// ---------------------------------------------------------------- PPH
function pph(hub: HubView, el: HTMLElement) {
	alertBox(el, "red", "Perdarahan pascapersalinan — langkah paralel", ["Panggil bantuan, 2 jalur IV besar, kristaloid hangat, ambil darah (Hb, golongan darah, crossmatch)", "Masase uterus, kosongkan kandung kemih, cek kelengkapan plasenta & robekan jalan lahir", "Kompresi bimanual interna/eksterna bila uterus tetap lembek; KBE/KBI hingga rujukan"]);
	const c = card(el, { title: "Uterotonika & asam traneksamat", icon: "siren", sub: "WHO 2012/2023 · WOMAN trial · Buku Saku Pelayanan Kesehatan Ibu" });
	table(c, ["Obat", "Dosis", "Ulangan / maksimal", "Jangan diberikan bila"], [
		["Oksitosin (lini 1)", "Manajemen aktif kala III: 10 IU IM. Terapi PPH: 20–40 IU dalam 1.000 mL NaCl 0,9%/RL, 60 tetes/menit", "Rumatan 20 IU/1.000 mL 40 tetes/menit; maks 3 L larutan oksitosin/24 jam", "— (jangan bolus IV cepat > 5 IU: hipotensi)"],
		["Metilergometrin / ergometrin", "0,2 mg IM (atau IV pelan ≥ 60 detik)", "Ulang 0,2 mg setelah 15 menit, lalu tiap 4 jam; maks 5 dosis (1 mg)/24 jam", "Hipertensi, preeklamsia, penyakit jantung; sebelum bayi lahir"],
		["Misoprostol", "800 mcg sublingual (terapi); 600 mcg oral (pencegahan bila oksitosin tidak ada)", "Dosis tunggal", "— (efek: menggigil, demam)"],
		["Asam traneksamat", "1 g (10 mL 100 mg/mL) IV dalam 10 menit — sesegera mungkin, dalam 3 jam setelah lahir", "1 g kedua bila masih berdarah setelah 30 menit atau berdarah lagi dalam 24 jam", "Lewat 3 jam (manfaat hilang); riwayat tromboemboli aktif"],
		["Karboprost (lini 3)", "0,25 mg IM dalam", "Ulang tiap 15–90 menit; maks 8 dosis (2 mg)", "Asma; penyakit jantung/paru"],
	]);
	const r = card(el, { title: "Kehilangan darah & syok", icon: "droplet" });
	table(r, ["Kehilangan darah", "TD sistolik", "Gejala", "Derajat syok"], [["500–1.000 mL (10–15%)", "Normal", "Palpitasi, pusing, takikardia ringan", "Terkompensasi"], ["1.000–1.500 mL (15–25%)", "Turun ringan (80–100)", "Lemah, berkeringat, takikardia", "Ringan"], ["1.500–2.000 mL (25–35%)", "70–80", "Gelisah, pucat, oliguria", "Sedang"], ["2.000–3.000 mL (35–45%)", "50–70", "Kolaps, sesak, anuria", "Berat"]]);
	r.createDiv({ cls: "mp-k-muted", text: "Indeks syok (nadi ÷ sistolik) ≥ 1 menandakan perdarahan bermakna; ≥ 1,4 perlu transfusi segera dan rujukan." });
}

// ---------------------------------------------------------------- Tokolitik & steroid
function toko(hub: HubView, el: HTMLElement) {
	alertBox(el, "blue", "Tujuan tokolisis", ["Menunda persalinan 48 jam untuk kortikosteroid & rujukan ke fasilitas dengan NICU — bukan mencegah persalinan preterm jangka panjang", "Hanya usia kehamilan 24–34 minggu, tanpa kontraindikasi"]);
	const c = card(el, { title: "Tokolitik", icon: "pause", sub: "PNPK Persalinan Preterm POGI 2018 · ACOG PB 171" });
	table(c, ["Obat", "Dosis", "Batas", "Perhatian"], [
		["Nifedipin (pilihan)", "20 mg oral dosis awal; bila his menetap 10–20 mg tiap 4–6 jam", "Maks 120 mg/hari, ≤ 48 jam", "Hipotensi, takikardia ibu; jangan bersama MgSO₄ dosis tinggi (hipotensi berat)"],
		["Terbutalin", "0,25 mg SK tiap 20–30 menit", "Maks 4 dosis; ≤ 48–72 jam", "Hentikan bila nadi ibu > 120 x/mnt, nyeri dada, sesak (edema paru)"],
		["Indometasin", "50–100 mg oral/rektal, lalu 25 mg tiap 4–6 jam", "Hanya < 32 minggu, ≤ 48 jam", "Penutupan duktus arteriosus, oligohidramnion"],
		["Atosiban", "6,75 mg IV bolus 1 menit → 18 mg/jam 3 jam → 6 mg/jam", "Total ≤ 330 mg/48 jam; 24–33 minggu", "Ketersediaan terbatas (RS rujukan)"],
	]);
	alertBox(el, "red", "Kontraindikasi tokolisis", ["IUFD, kelainan janin letal, gawat janin", "Preeklamsia berat/eklamsia, perdarahan antepartum dengan hemodinamik tidak stabil", "Korioamnionitis, KPD dengan infeksi", "Pembukaan > 4 cm (relatif)"]);
	const k = card(el, { title: "Kortikosteroid pematangan paru janin", icon: "wind", tone: "green" });
	table(k, ["Obat", "Dosis", "Indikasi"], [["Deksametason", "6 mg IM tiap 12 jam × 4 dosis (total 24 mg)", "Risiko persalinan dalam 7 hari, 24–34 minggu (pertimbangkan 34⁺⁰–36⁺⁶ sesuai protokol)"], ["Betametason", "12 mg IM tiap 24 jam × 2 dosis", "Sama"]]);
	k.createDiv({ cls: "mp-k-muted", text: "Efek optimal 24 jam–7 hari setelah dosis pertama. Pantau gula darah pada ibu diabetes. MgSO₄ untuk neuroproteksi janin dipertimbangkan bila persalinan < 32 minggu diperkirakan dalam 24 jam (4 g IV dosis awal, 1 g/jam)." });
}

// ---------------------------------------------------------------- Krisis hipertensi
function ht(hub: HubView, el: HTMLElement) {
	alertBox(el, "red", "Hipertensi berat dalam kehamilan: TD ≥ 160/110 mmHg menetap 15 menit", ["Turunkan dalam 30–60 menit — target 140–150 / 90–100 mmHg (jangan turunkan terlalu cepat: perfusi plasenta)", "Berikan MgSO₄ bila preeklamsia dengan gejala berat", "Pantau DJJ selama penurunan tekanan darah"]);
	const c = card(el, { title: "Pilihan obat lini pertama", icon: "activity", sub: "ACOG CO 767 (2019) · PNPK Preeklamsia POGI 2017" });
	steps(c, [
		{ t: "Nifedipin oral (paling tersedia)", d: "10 mg oral (kapsul kerja cepat ditelan, bukan sublingual). Ukur TD 20 menit: bila masih ≥ 160/110 beri 20 mg; 20 menit lagi 20 mg. Bila tetap tinggi → labetalol IV dan konsultasi." },
		{ t: "Labetalol IV", d: "20 mg IV dalam 2 menit → ulang 10 menit: 40 mg → 10 menit: 80 mg → 10 menit: 80 mg. Maks kumulatif 300 mg. Hindari pada asma, gagal jantung, bradikardia." },
		{ t: "Hidralazin IV", d: "5–10 mg IV dalam 2 menit, ulang tiap 20 menit. Maks kumulatif 20–30 mg. Waspada hipotensi & takikardia ibu." },
		{ t: "Rumatan oral", d: "Metildopa 250–500 mg 2–4 x/hari (maks 3 g/hari) atau nifedipin lepas lambat 30–60 mg/hari. Hindari ACE-inhibitor/ARB selama hamil.", tone: "green" },
	]);
	kv(el, [["Gejala berat preeklamsia", "TD ≥ 160/110, trombosit < 100.000, kreatinin > 1,1 atau 2× lipat, transaminase 2× normal, edema paru, nyeri kepala/gangguan visus baru, nyeri epigastrium/kuadran kanan atas"]]);
}
