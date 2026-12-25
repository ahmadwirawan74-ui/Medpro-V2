/**
 * MedPro 2.6 — Kalkulator cairan & infus terpadu (anak & dewasa) berdasarkan berat badan dan kebutuhan klinis:
 * rumatan, dehidrasi diare (WHO rencana A/B/C), syok/resusitasi, DBD (WHO), luka bakar (ATLS/Parkland), dan
 * tetesan infus (makro 20 · 15 · mikro 60). Hasil = rencana per tahap: volume, lama, mL/jam, tetes/menit.
 * Rujukan: Holliday & Segar 1957; AAP Clinical Practice Guideline Maintenance IV Fluids in Children 2018;
 * NICE CG174 IV fluid therapy in adults (2017); WHO Pocket Book of Hospital Care for Children 2013 & WHO
 * Treatment of Diarrhoea 2005; Surviving Sepsis Campaign Adult 2021 & Children 2020; ATLS 10th ed (2018);
 * WHO SEARO Comprehensive Guideline Dengue 2011 & WHO Handbook Clinical Management of Dengue 2012; Kemenkes
 * Pedoman Tatalaksana DBD.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { bukaAlatIP } from "./instruments/ui/umum";
import { alertBox, btn, card, fmtN, grid, note, num, result, seg, store, toggle } from "./kit";
import { copyText, med } from "./medis";
import { apls, holliday } from "./med-engine";

type Who = "anak" | "dewasa";
type Cond = "rumatan" | "dehidrasi" | "syok" | "dbd" | "luka";
interface CS { who: Who; w: number; ageY: number; ageM: number; h: number; cond: Cond; deh: "a" | "b" | "c"; gizi: boolean; syok: "sepsis" | "perdarahan" | "umum"; icu: boolean; dbd: "warn" | "komp" | "hipo"; tbsa: number; jam: number; listrik: boolean; frail: boolean; restr: boolean; df: number; vol: number; dur: number; wAuto: boolean }
const cs = (hub: HubView) => store<CS>(hub, "cairan26", () => {
	const pt = med(hub.plugin).pt;
	return { who: pt.type, w: pt.w || 15, ageY: pt.ageY || 4, ageM: pt.ageM || 0, h: 0, cond: "rumatan", deh: "b", gizi: false, syok: "sepsis", icu: true, dbd: "warn", tbsa: 20, jam: 0, listrik: false, frail: false, restr: false, df: 20, vol: 500, dur: 8, wAuto: false };
});

interface Step { t: string; fluid: string; ml: number; min: number; note?: string; bolus?: boolean }
const tpm = (mlh: number, df: number) => (mlh * df) / 60;
const ibw = (hCm: number, child: boolean) => child ? NaN : Math.max(0, hCm - 100 - (hCm - 150) / 4); // Broca modifikasi (perkiraan)

export function renderCairan26(hub: HubView, el: HTMLElement) {
	const s = cs(hub);
	const sv = () => hub.plugin.requestSave();
	const re = () => { sv(); hub.renderPage(); };

	// ---------------------------------------------------------------- 1. pasien
	const c1 = card(el, { title: "1 · Pasien", icon: "user", sub: "Anak atau dewasa, berat badan, usia" });
	seg(c1, [["anak", "🧒 Anak (< 18 th)"], ["dewasa", "🧑 Dewasa"]], s.who, (v) => { s.who = v; if (v === "dewasa" && s.w < 30) { s.w = 60; s.ageY = 30; } if (v === "anak" && s.ageY >= 18) { s.ageY = 4; s.w = 16; } re(); });
	const r1 = c1.createDiv("mp-k-row mp-k-wrap");
	const wIn = num(r1, "Berat badan", s.w, (v) => { s.w = v; s.wAuto = false; sv(); out(); }, { unit: "kg", w: "120px" });
	num(r1, "Usia", s.ageY, (v) => { s.ageY = v; autoW(); sv(); out(); }, { unit: "tahun", w: "110px" });
	if (s.who === "anak") num(r1, "", s.ageM, (v) => { s.ageM = v; autoW(); sv(); out(); }, { unit: "bulan", w: "100px" });
	if (s.who === "dewasa") num(r1, "Tinggi (opsional)", s.h, (v) => { s.h = v; sv(); out(); }, { unit: "cm", w: "130px", hint: s.cond === "dbd" ? "Untuk BB ideal bila gemuk" : "" });
	const autoW = () => { if (s.who !== "anak" || !s.wAuto) return; const w = apls(s.ageY * 12 + s.ageM); if (isFinite(w)) { s.w = Math.round(w * 10) / 10; wIn.value = String(s.w).replace(".", ","); } };
	if (s.who === "anak") { const a = c1.createEl("a", { cls: "mp-k-hint", text: "BB tidak diketahui? Pakai perkiraan dari usia (APLS)", href: "#" }); a.onclick = (e) => { e.preventDefault(); s.wAuto = true; autoW(); sv(); out(); new Notice("BB diperkirakan dari usia — timbang bila memungkinkan"); }; }

	// ---------------------------------------------------------------- 2. kebutuhan
	const c2 = card(el, { title: "2 · Kebutuhan cairan", icon: "droplets", sub: "Pilih kondisi pasien" });
	const conds: [Cond, string, string][] = [["rumatan", "💧", "Rumatan"], ["dehidrasi", "🚽", "Dehidrasi (diare)"], ["syok", "🚨", "Syok / resusitasi"], ["dbd", "🦟", "DBD"], ["luka", "🔥", "Luka bakar"]];
	const cg = c2.createDiv("mp-cr-conds");
	for (const [id, ic, l] of conds) {
		const b = cg.createEl("button", { cls: "mp-cr-cond" + (s.cond === id ? " is-on" : "") });
		b.createSpan({ cls: "mp-cr-cond-ic", text: ic }); b.createSpan({ text: l });
		b.onclick = () => { s.cond = id; re(); };
	}
	const opt = c2.createDiv("mp-k-row mp-k-wrap");
	if (s.cond === "rumatan") {
		if (s.who === "dewasa") toggle(opt, "Lansia rapuh / gagal jantung / gagal ginjal / malnutrisi", s.frail, (v) => { s.frail = v; sv(); out(); }, "Pakai 20–25 mL/kg/hari");
		else toggle(opt, "Batasi 2/3 rumatan", s.restr, (v) => { s.restr = v; sv(); out(); }, "Risiko SIADH: meningitis, pneumonia berat, pascaoperasi, cedera kepala");
	}
	if (s.cond === "dehidrasi") {
		seg(opt, [["a", "Tanpa dehidrasi (A)"], ["b", "Ringan–sedang (B)"], ["c", "Berat (C)"]], s.deh, (v) => { s.deh = v; sv(); out(); }, "Derajat dehidrasi");
		if (s.who === "anak") toggle(opt, "Gizi buruk (marasmus/kwashiorkor)", s.gizi, (v) => { s.gizi = v; sv(); out(); });
		const h = c2.createDiv("mp-cr-help");
		h.createDiv({ text: "Berat: ≥ 2 dari letargis/tidak sadar, mata cekung, tidak bisa/malas minum, cubitan perut kembali sangat lambat (≥ 2 detik)." });
		h.createDiv({ text: "Ringan–sedang: ≥ 2 dari gelisah/rewel, mata cekung, haus/minum lahap, cubitan kembali lambat." });
	}
	if (s.cond === "syok") {
		seg(opt, [["sepsis", "Sepsis / septik"], ["perdarahan", "Perdarahan / trauma"], ["umum", "Hipovolemik lain"]], s.syok, (v) => { s.syok = v; sv(); out(); }, "Penyebab");
		if (s.who === "anak") toggle(opt, "Ada fasilitas ICU/ventilator", s.icu, (v) => { s.icu = v; sv(); out(); }, "Menentukan batas bolus pada sepsis anak");
		if (s.who === "anak") toggle(opt, "Gizi buruk / anemia berat / gagal jantung", s.gizi, (v) => { s.gizi = v; sv(); out(); }, "Bolus lebih kecil & lebih lambat");
	}
	if (s.cond === "dbd") {
		seg(opt, [["warn", "Tanda bahaya / fase kritis (tanpa syok)"], ["komp", "Syok terkompensasi"], ["hipo", "Syok hipotensif"]], s.dbd, (v) => { s.dbd = v; sv(); out(); }, "Derajat");
		const h = c2.createDiv("mp-cr-help");
		h.createDiv({ text: "Syok terkompensasi: TD sistolik masih normal tetapi nadi cepat, tekanan nadi sempit (≤ 20 mmHg), CRT > 2 detik, akral dingin. Hipotensif: TD turun/tak terukur, nadi lemah." });
	}
	if (s.cond === "luka") {
		num(opt, "Luas luka bakar (derajat 2–3)", s.tbsa, (v) => { s.tbsa = v; sv(); out(); }, { unit: "% LPT", w: "170px" });
		num(opt, "Jam sejak kejadian", s.jam, (v) => { s.jam = v; sv(); out(); }, { unit: "jam", w: "140px" });
		toggle(opt, "Luka bakar listrik", s.listrik, (v) => { s.listrik = v; sv(); out(); }, "4 mL/kg/%LPT");
		const a = c2.createEl("a", { cls: "mp-k-hint", text: "Hitung % luas (rule of nines/Lund-Browder) di menu Luka bakar →", href: "#" });
		a.onclick = (e) => { e.preventDefault(); hub.navigate("mlukabakar"); };
	}

	// ---------------------------------------------------------------- 3. hasil
	const c3 = card(el, { title: "3 · Rencana cairan", icon: "clipboard-list" });
	const dfRow = c3.createDiv("mp-k-row mp-k-wrap");
	seg(dfRow, [["20", "Set makro 20 tts/mL"], ["15", "Set 15 tts/mL"], ["60", "Set mikro 60 tts/mL"]], String(s.df) as "20", (v) => { s.df = +v; sv(); out(); }, "Set infus yang dipakai");
	const body = c3.createDiv();
	const out = () => draw(hub, body, s);
	out();

	// ---------------------------------------------------------------- 4. tetesan cepat
	const c4 = card(el, { title: "Hitung tetesan cepat", icon: "timer", sub: "Volume ÷ waktu → mL/jam & tetes/menit" });
	const r4 = c4.createDiv("mp-k-row mp-k-wrap");
	num(r4, "Volume", s.vol, (v) => { s.vol = v; sv(); t4(); }, { unit: "mL", w: "120px" });
	num(r4, "Habis dalam", s.dur, (v) => { s.dur = v; sv(); t4(); }, { unit: "jam", w: "120px" });
	btn(c4.createDiv("mp-k-row"), "Ukur tetesan yang berjalan", "droplets", () => bukaAlatIP(hub, "infus", { opsi: { ft: [10, 15, 20, 60].includes(s.df) ? s.df : 20, target: s.vol > 0 && s.dur > 0 ? Math.round(s.vol / s.dur) : 0 } }), "soft");
	const o4 = c4.createDiv();
	const t4 = () => {
		o4.empty();
		if (!(s.vol > 0 && s.dur > 0)) { o4.createDiv({ cls: "mp-k-muted", text: "Isi volume dan lama pemberian." }); return; }
		const mlh = s.vol / s.dur;
		const g = grid(o4, 150);
		result(g, { label: "Kecepatan", value: fmtN(mlh, 0), unit: "mL/jam", tone: "blue" });
		result(g, { label: "Makro (20 tts/mL)", value: fmtN(Math.round(tpm(mlh, 20)), 0), unit: "tts/menit", sub: `1 tetes tiap ${fmtN(60 / tpm(mlh, 20), 1)} detik`, tone: "green" });
		result(g, { label: "Set 15 tts/mL", value: fmtN(Math.round(tpm(mlh, 15)), 0), unit: "tts/menit" });
		result(g, { label: "Mikro (60 tts/mL)", value: fmtN(Math.round(mlh), 0), unit: "tts/menit", sub: "= mL/jam" });
	};
	t4();
	note(el, "Rumus: tetes/menit = mL/jam × faktor tetes ÷ 60 → makro 20: mL/jam ÷ 3; mikro 60: sama dengan mL/jam. Hitungan adalah titik awal — nilai ulang klinis (nadi, CRT, kesadaran, diuresis, edema/ronki) dan sesuaikan.", "amber", "shield-alert");
}

function draw(hub: HubView, el: HTMLElement, s: CS) {
	el.empty();
	const child = s.who === "anak";
	const months = s.ageY * 12 + s.ageM;
	if (!(s.w > 0)) { el.createDiv({ cls: "mp-k-muted", text: "Isi berat badan." }); return; }
	let w = s.w;
	const steps: Step[] = [];
	const extra: { tone: "red" | "amber" | "blue" | "green"; t: string; items: string[] }[] = [];
	const sum: [string, string, string?][] = [];
	const H = holliday(w);

	if (child && months < 1) extra.push({ tone: "amber", t: "Neonatus (< 1 bulan)", items: ["Kebutuhan cairan neonatus berbeda (hari 1: 60–80 mL/kg/hari, naik bertahap sampai 150 mL/kg/hari) — gunakan menu Neonatologi."] });
	if (child && w >= 40) extra.push({ tone: "blue", t: "BB ≥ 40 kg", items: ["Volume anak besar mendekati dewasa — jangan melebihi dosis/volume dewasa."] });

	if (s.cond === "rumatan") {
		if (child) {
			const day = s.restr ? (H.day * 2) / 3 : H.day;
			sum.push(["Kebutuhan per hari", `${fmtN(day, 0)} mL`], ["Rumus", s.restr ? "Holliday-Segar × 2/3" : "Holliday-Segar 100/50/20 mL/kg"]);
			steps.push({ t: "Rumatan 24 jam", fluid: "Isotonik berdekstrosa: D5 NaCl 0,9% atau D5 Ringer laktat (+ KCl sesuai kalium)", ml: day, min: 24 * 60, note: "Rumus 4-2-1 mL/kg/jam. Hindari cairan hipotonik pada anak sakit akut (risiko hiponatremia)." });
			extra.push({ tone: "blue", t: "Pantau", items: ["BB harian, balans cairan, diuresis (target ≥ 1 mL/kg/jam)", "Natrium & gula darah bila infus > 24 jam", "Kembalikan ke oral sesegera mungkin"] });
		} else {
			const lo = s.frail ? 20 : 25, hi = s.frail ? 25 : 30;
			let wu = w;
			if (s.h > 0) { const ib = ibw(s.h, false); if (ib > 0 && w > ib * 1.2) { wu = ib; sum.push(["BB ideal dipakai (obesitas)", `${fmtN(ib, 0)} kg`]); } }
			const day = wu * (lo + hi) / 2;
			sum.push(["Kebutuhan per hari", `${fmtN(wu * lo, 0)}–${fmtN(wu * hi, 0)} mL`], ["Natrium & kalium", `± ${fmtN(wu, 0)} mmol/hari masing-masing`], ["Glukosa", "50–100 g/hari (mencegah ketosis)"]);
			steps.push({ t: "Rumatan 24 jam", fluid: "Mis. NaCl 0,9%/RL 500 mL + D5% 1.000–1.500 mL, atau cairan rumatan siap pakai (sesuai elektrolit)", ml: Math.min(day, 3000), min: 24 * 60, note: `${lo}–${hi} mL/kg/hari (NICE). Jarang perlu > 3 L/hari.` });
			extra.push({ tone: "blue", t: "Pantau", items: ["Balans cairan, BB, diuresis ≥ 0,5 mL/kg/jam", "Elektrolit & fungsi ginjal tiap hari selama infus", "Hentikan bila pasien sudah bisa minum cukup"] });
		}
	}

	if (s.cond === "dehidrasi") {
		if (s.gizi && child) {
			extra.push({ tone: "red", t: "Gizi buruk — protokol berbeda", items: ["JANGAN pakai rencana C biasa (risiko gagal jantung).", "Tanpa syok: ReSoMal 5 mL/kg tiap 30 menit selama 2 jam, lalu 5–10 mL/kg/jam selang-seling F-75 selama 4–10 jam.", "Syok: D5 ½ NaCl 0,9% atau RL dengan D5, 15 mL/kg dalam 1 jam; bila membaik ulang 15 mL/kg 1 jam lalu lanjut oral/NGT ReSoMal; bila tidak membaik → rumatan 4 mL/kg/jam & transfusi 10 mL/kg."] });
			if (s.deh === "c") steps.push({ t: "Syok pada gizi buruk", fluid: "D5 ½ NaCl 0,9% atau RL + D5", ml: 15 * w, min: 60, note: "Nilai nadi & napas tiap 5–10 menit; hentikan bila nadi/napas naik (tanda overload)." });
			else steps.push({ t: "ReSoMal oral/NGT (2 jam pertama)", fluid: "ReSoMal", ml: 5 * w * 4, min: 120, note: "5 mL/kg tiap 30 menit" });
		} else if (s.deh === "a") {
			const per = months < 24 ? "50–100 mL" : months < 120 ? "100–200 mL" : "sebanyak yang diinginkan";
			sum.push(["Oralit setiap kali BAB cair", per]);
			extra.push({ tone: "green", t: "Rencana A — di rumah", items: [`Oralit ${per} setiap kali BAB cair/muntah; teruskan ASI & makan.`, child ? `Zinc ${months < 6 ? "10" : "20"} mg sekali sehari selama 10 hari.` : "Cukupi minum (air, kuah, oralit).", "Kembali bila tidak bisa minum, makin lemas, demam, BAB berdarah, atau muntah terus."] });
		} else if (s.deh === "b") {
			const ml = 75 * w;
			sum.push(["Oralit 3 jam pertama", `${fmtN(ml, 0)} mL (75 mL/kg)`]);
			steps.push({ t: "Rencana B — oralit 3 jam (di fasilitas)", fluid: "Oralit per oral (sendok/gelas sedikit-sedikit) atau NGT", ml, min: 180, note: "Bila muntah: tunggu 10 menit lalu lanjut lebih pelan. Nilai ulang setelah 3 jam → rencana A/B/C." });
			if (child) extra.push({ tone: "green", t: "Tambahan", items: [`Zinc ${months < 6 ? "10" : "20"} mg/hari selama 10 hari`, "Teruskan ASI"] });
		} else {
			const infant = months < 12;
			const a = 30 * w, b = 70 * w;
			sum.push(["Total cairan rencana C", `${fmtN(a + b, 0)} mL (100 mL/kg)`]);
			steps.push({ t: "Tahap 1", fluid: "Ringer laktat (atau NaCl 0,9%)", ml: a, min: infant ? 60 : 30, note: "30 mL/kg. Ulangi sekali bila nadi radial masih lemah/tak teraba.", bolus: !infant });
			steps.push({ t: "Tahap 2", fluid: "Ringer laktat", ml: b, min: infant ? 300 : 150, note: "70 mL/kg. Beri oralit 5 mL/kg/jam begitu pasien bisa minum." });
			extra.push({ tone: "amber", t: "Nilai ulang", items: ["Tiap 15–30 menit sampai nadi radial kuat; lalu tiap jam.", "Setelah selesai (bayi 6 jam, anak/dewasa 3 jam) klasifikasi ulang derajat dehidrasi → lanjut rencana A/B/C.", "Tidak ada akses IV dalam 30 menit: oralit 20 mL/kg/jam lewat NGT selama 6 jam & rujuk."] });
		}
	}

	if (s.cond === "syok") {
		if (child) {
			if (s.syok === "perdarahan") {
				steps.push({ t: "Bolus kristaloid hangat", fluid: "Ringer laktat / NaCl 0,9% hangat", ml: 20 * w, min: 15, bolus: true, note: "20 mL/kg (ATLS). Respons sementara/tidak respons → darah." });
				steps.push({ t: "Transfusi bila tidak stabil", fluid: "PRC (atau whole blood)", ml: 10 * w, min: 30, bolus: true, note: "10–20 mL/kg; aktifkan protokol transfusi masif & kontrol sumber perdarahan." });
			} else {
				const v = s.gizi ? 10 : 20; const mins = s.gizi ? 60 : 15;
				steps.push({ t: "Bolus 1", fluid: "Ringer laktat / NaCl 0,9%", ml: (s.gizi ? 15 : v) * w, min: mins, bolus: !s.gizi, note: s.gizi ? "Gizi buruk/anemia berat/gagal jantung: 10–15 mL/kg dalam 1 jam, nilai tiap 5–10 menit." : "10–20 mL/kg dalam 5–20 menit, nilai ulang setelah tiap bolus." });
				if (!s.gizi) steps.push({ t: "Bolus berikutnya (bila belum membaik & tanpa tanda overload)", fluid: "Ringer laktat / NaCl 0,9%", ml: v * w, min: 15, bolus: true, note: s.syok === "sepsis" ? (s.icu ? "Sampai 40–60 mL/kg pada jam pertama; mulai vasopresor (epinefrin/norepinefrin) bila tetap syok setelah 40–60 mL/kg." : "Tanpa ICU: bila TIDAK hipotensi, jangan bolus — beri rumatan; bila hipotensi, sampai 40 mL/kg pada jam pertama.") : "Cari & atasi penyebab kehilangan cairan." });
			}
			steps.push({ t: "Lanjut rumatan setelah stabil", fluid: "Isotonik berdekstrosa", ml: H.day, min: 24 * 60 });
			extra.push({ tone: "red", t: "Hentikan bolus bila", items: ["Hepatomegali bertambah, ronki/krepitasi paru, irama gallop, saturasi turun", "Nilai: nadi, CRT, kesadaran, TD, diuresis, laktat bila ada"] });
		} else {
			if (s.syok === "sepsis") {
				const ml = 30 * w;
				sum.push(["Target resusitasi awal", `${fmtN(ml, 0)} mL (30 mL/kg) dalam 3 jam`]);
				steps.push({ t: "Bolus 1", fluid: "Kristaloid seimbang (Ringer laktat) atau NaCl 0,9%", ml: 500, min: 15, bolus: true, note: "Beri bertahap 250–500 mL, nilai respons tiap bolus." });
				steps.push({ t: "Sisa resusitasi 3 jam pertama", fluid: "Ringer laktat", ml: Math.max(0, ml - 500), min: 165, note: "Total 30 mL/kg (SSC 2021). Norepinefrin bila MAP < 65 mmHg tetap setelah cairan." });
			} else if (s.syok === "perdarahan") {
				steps.push({ t: "Bolus kristaloid hangat", fluid: "Ringer laktat / NaCl 0,9% hangat", ml: 1000, min: 15, bolus: true, note: "ATLS: 1 L awal; jangan berlebihan (hipotensi permisif bila tanpa cedera kepala)." });
				steps.push({ t: "Darah (respons sementara / tidak respons)", fluid: "PRC : FFP : trombosit ≈ 1:1:1", ml: 500, min: 30, bolus: true, note: "Asam traneksamat 1 g IV dalam 10 menit bila < 3 jam sejak trauma, lalu 1 g dalam 8 jam." });
			} else {
				steps.push({ t: "Bolus", fluid: "Ringer laktat / NaCl 0,9%", ml: 500, min: 15, bolus: true, note: "250–500 mL tiap bolus (lansia/gagal jantung 250 mL), nilai ulang tiap bolus." });
				steps.push({ t: "Rehidrasi lanjutan", fluid: "Ringer laktat", ml: 20 * w, min: 120, note: "Sesuaikan dengan perkiraan defisit & respons." });
			}
			extra.push({ tone: "red", t: "Hentikan/kurangi cairan bila", items: ["Ronki/sesak bertambah, saturasi turun, JVP naik", "Target: MAP ≥ 65 mmHg, diuresis ≥ 0,5 mL/kg/jam, laktat turun, perbaikan kesadaran & CRT"] });
		}
	}

	if (s.cond === "dbd") {
		if (s.h > 0) { const ib = child ? NaN : ibw(s.h, false); if (ib > 0 && w > ib * 1.15) { w = ib; sum.push(["BB ideal dipakai (gemuk)", `${fmtN(ib, 0)} kg`]); } }
		const M = holliday(w).day;
		sum.push(["Kebutuhan 24–48 jam (M + 5%)", `${fmtN(M + 50 * w, 0)} mL`], ["Rumatan (M)", `${fmtN(M, 0)} mL/hari`]);
		const st = (t: string, perKgH: number, hours: number, note?: string, bolus = false) => steps.push({ t, fluid: "Kristaloid isotonik (RL / NaCl 0,9%)", ml: perKgH * w * hours, min: hours * 60, note: note ?? `${fmtN(perKgH, 0)} mL/kg/jam`, bolus });
		if (s.dbd === "warn") {
			st("Mulai", 6, 2, "5–7 mL/kg/jam selama 1–2 jam");
			st("Bila membaik", 4, 3, "3–5 mL/kg/jam selama 2–4 jam");
			st("Lanjut", 2.5, 12, "2–3 mL/kg/jam, kurangi bertahap; hentikan 24–48 jam (fase kritis lewat)");
			extra.push({ tone: "amber", t: "Bila memburuk", items: ["Hematokrit naik / tanda vital memburuk: naikkan ke 5–10 mL/kg/jam selama 1–2 jam", "Pantau tanda vital tiap 1 jam, Ht tiap 4–6 jam, diuresis tiap 4 jam (target 0,5 mL/kg/jam)"] });
		} else if (s.dbd === "komp") {
			if (child) { st("Resusitasi", 15, 1, "10–20 mL/kg/jam selama 1 jam"); st("Bila membaik", 10, 2, "10 mL/kg/jam 1–2 jam"); st("Turunkan", 7, 2, "7 mL/kg/jam 2 jam"); st("Turunkan", 5, 4, "5 mL/kg/jam 4 jam"); st("Turunkan", 3, 12, "3 mL/kg/jam, hentikan 24–48 jam"); }
			else { st("Resusitasi", 7.5, 1, "5–10 mL/kg/jam selama 1 jam"); st("Bila membaik", 6, 2, "5–7 mL/kg/jam 1–2 jam"); st("Turunkan", 4, 3, "3–5 mL/kg/jam 2–4 jam"); st("Turunkan", 2.5, 12, "2–3 mL/kg/jam, hentikan 24–48 jam"); }
		} else {
			steps.push({ t: "Bolus segera", fluid: "Kristaloid isotonik (RL / NaCl 0,9%)", ml: 20 * w, min: 15, bolus: true, note: "20 mL/kg dalam 15 menit" });
			st("Bila membaik", 10, 1, "10 mL/kg/jam selama 1 jam");
			if (child) { st("Turunkan", 7, 2, "7 mL/kg/jam"); st("Turunkan", 5, 4, "5 mL/kg/jam"); st("Turunkan", 3, 12, "3 mL/kg/jam"); }
			else { st("Turunkan", 6, 2, "5–7 mL/kg/jam"); st("Turunkan", 4, 3, "3–5 mL/kg/jam"); st("Turunkan", 2.5, 12, "2–3 mL/kg/jam"); }
		}
		if (s.dbd !== "warn") extra.push({ tone: "red", t: "Bila tidak membaik setelah bolus/1 jam", items: ["Cek hematokrit: Ht NAIK/tetap tinggi → koloid 10–20 mL/kg dalam 30–60 menit", "Ht TURUN (tanpa perbaikan) → curiga perdarahan: transfusi PRC 5–10 mL/kg atau whole blood 10–20 mL/kg", "Rujuk/ICU; pantau tanda vital tiap 15–30 menit sampai syok teratasi"] });
		extra.push({ tone: "blue", t: "Penting", items: ["Hentikan cairan IV setelah 24–48 jam syok teratasi (fase reabsorpsi → risiko edema paru)", "Gunakan BB ideal pada pasien gemuk", "Hindari injeksi IM & OAINS"] });
	}

	if (s.cond === "luka") {
		const k = s.listrik ? 4 : child && s.ageY <= 14 ? 3 : 2;
		const tb = Math.min(100, Math.max(0, s.tbsa));
		const total = k * w * tb;
		const first = total / 2;
		const left8 = Math.max(0, 8 - s.jam);
		sum.push(["Total 24 jam pertama", `${fmtN(total, 0)} mL Ringer laktat`], ["Rumus", `${k} mL × ${fmtN(w, 1)} kg × ${fmtN(tb, 0)}% (ATLS 10)`], ["Target urin", child && w < 30 ? "1 mL/kg/jam" : s.listrik ? "1–1,5 mL/kg/jam sampai jernih" : "0,5 mL/kg/jam (30–50 mL/jam)"]);
		if (tb < (child ? 10 : 20)) extra.push({ tone: "blue", t: "Luas kecil", items: [`Resusitasi formal umumnya untuk luka bakar ≥ ${child ? 10 : 20}% LPT; di bawahnya cukup oral/rumatan bila bisa minum.`] });
		if (left8 > 0) steps.push({ t: `Separuh pertama — sisa ${fmtN(left8, 1)} jam dari 8 jam sejak kejadian`, fluid: "Ringer laktat (hangat)", ml: first, min: left8 * 60, note: s.jam > 0 ? "Waktu dihitung sejak kejadian, bukan sejak tiba." : undefined });
		else { steps.push({ t: "8 jam pertama sudah lewat — kejar defisit", fluid: "Ringer laktat", ml: first, min: 60, note: "Berikan sisa separuh pertama secepat aman sesuai respons, lalu lanjut tahap berikut." }); }
		steps.push({ t: "Separuh kedua — 16 jam berikutnya", fluid: "Ringer laktat", ml: first, min: 16 * 60 });
		if (child && w < 30) steps.push({ t: "Tambahan rumatan (anak < 30 kg)", fluid: "D5 ½ NaCl 0,9% / D5 RL", ml: H.day, min: 24 * 60, note: "Holliday-Segar, berjalan bersamaan" });
		extra.push({ tone: "amber", t: "Titrasi", items: ["Laju diubah tiap jam sesuai urin: kurang dari target → naikkan 20–30%; jauh di atas → turunkan", "Pasang kateter urin; awasi sindrom kompartemen abdomen & edema paru bila cairan berlebihan", "Rujuk ke unit luka bakar bila > 20% (dewasa) / > 10% (anak), wajah/tangan/genital, inhalasi, listrik"] });
	}

	// ---------------------------------------------------------------- tampilkan
	if (sum.length) {
		const k = el.createDiv("mp-cr-sum");
		for (const [a, b] of sum) { const x = k.createDiv("mp-cr-sum-i"); x.createDiv({ cls: "mp-small mp-muted", text: a }); x.createDiv({ cls: "mp-strong", text: b }); }
	}
	const lines: string[] = [`Instruksi cairan — ${child ? "anak" : "dewasa"} ${fmtN(s.w, 1)} kg`];
	if (steps.length) {
		const list = el.createDiv("mp-cr-steps");
		steps.forEach((st, i) => {
			const mlh = st.ml / (st.min / 60);
			const it = list.createDiv("mp-cr-step" + (st.bolus ? " is-bolus" : ""));
			it.createDiv({ cls: "mp-cr-step-n", text: String(i + 1) });
			const b = it.createDiv("mp-cr-step-b");
			b.createDiv({ cls: "mp-cr-step-t", text: st.t });
			b.createDiv({ cls: "mp-small mp-muted", text: st.fluid });
			const nums = b.createDiv("mp-cr-step-nums");
			const chip = (l: string, v: string, cl = "") => { const c = nums.createDiv("mp-cr-chip " + cl); c.createDiv({ cls: "mp-cr-chip-v", text: v }); c.createDiv({ cls: "mp-cr-chip-l", text: l }); };
			chip("volume", `${fmtN(st.ml, 0)} mL`);
			chip("lama", durTxt(st.min));
			chip("kecepatan", `${fmtN(mlh, 0)} mL/jam`, "is-main");
			const t = tpm(mlh, s.df);
			chip(`tetes/menit (set ${s.df})`, st.bolus && t > 120 ? "guyur" : fmtN(Math.round(t), 0), "is-main");
			if (st.bolus) b.createDiv({ cls: "mp-small", text: "Bolus: guyur dengan klem terbuka penuh, pressure bag, atau dorong dengan spuit 50 mL (push-pull)." });
			if (st.note) b.createDiv({ cls: "mp-small", text: st.note });
			lines.push(`${i + 1}. ${st.t}: ${st.fluid} ${fmtN(st.ml, 0)} mL dalam ${durTxt(st.min)} = ${fmtN(mlh, 0)} mL/jam${st.bolus ? " (bolus)" : ` ≈ ${fmtN(Math.round(t), 0)} tpm (set ${s.df})`}${st.note ? ` — ${st.note}` : ""}`);
		});
	}
	for (const x of extra) alertBox(el, x.tone, x.t, x.items);
	for (const [a, b] of sum) lines.push(`${a}: ${b}`);
	const r = el.createDiv("mp-k-row");
	btn(r, "Salin instruksi", "copy", () => copyText(lines.join("\n")), "soft");
}

function durTxt(min: number) {
	if (min < 60) return `${fmtN(min, 0)} menit`;
	const h = min / 60;
	return Number.isInteger(h) ? `${h} jam` : `${fmtN(h, 1)} jam`;
}

/** Buka tab "Cairan & infus" pada kondisi tertentu (dipakai kalkulator & halaman penyakit). */
export function setCairanCond(hub: HubView, c: string) { cs(hub).cond = c as Cond; }
