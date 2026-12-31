/**
 * MedPro 1.2 — Protokol infus kontinu (insulin, heparin, kalium, magnesium, vasopresor), ventilator & terapi oksigen, transfusi & hematologi.
 * Sumber: konsensus ADA 2024, nomogram Raschke (Ann Intern Med 1993) / ACCP, ARDSNet (NEJM 2000), Berlin ARDS 2012, Roca 2019 (ROX),
 * pedoman transfusi Kemenkes/PMI & AABB 2023, ACC 2020 (pembalikan antikoagulan). Selalu sesuaikan protokol RS.
 */
import { isianObjek} from "./shell/state";
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { addTask, patientSelect } from "./f-common";
import { lengkap, belumHasil, alertBox, bullets, btn, card, clamp, fmtN, grid, kv, meter, note, num, pageHead, result, save, seg, select, store, table, tabs, toggle, Tone } from "./kit";

interface IS { w: number; h: number; sex: "L" | "P"; pid: string }
const shared = (hub: HubView) => store<IS>(hub, "icu", () => ({ w: 60, h: 165, sex: "L", pid: "" }));
const uiI = { tab: "insulin" };
const uiV = { tab: "setel" };
const uiT = { tab: "dosis" };

function bbRow(hub: HubView, el: HTMLElement, s: IS, rerender: () => void, height = false) {
	const r = el.createDiv("mp-k-row");
	num(r, "Berat badan", s.w, (v) => { if (v > 0) { s.w = v; save(hub); rerender(); } }, { tetap: () => s.w, unit: "kg", w: "120px" });
	if (height) {
		num(r, "Tinggi badan", s.h, (v) => { if (v > 0) { s.h = v; save(hub); rerender(); } }, { tetap: () => s.h, unit: "cm", w: "120px" });
		seg(r, [["L", "Laki-laki"], ["P", "Perempuan"]], s.sex, (v) => { s.sex = v; save(hub); rerender(); }, "Jenis kelamin");
	}
}
function tasksBtn(hub: HubView, el: HTMLElement, s: IS, label: string, items: [string, number][]) {
	const r = el.createDiv("mp-k-row mp-icu-task");
	patientSelect(r, hub, s.pid, (v) => { s.pid = v; save(hub); }, "Pengingat untuk pasien");
	btn(r, label, "alarm-clock-plus", () => { const now = Date.now(); for (const [t, min] of items) addTask(hub, t, { pid: s.pid || undefined, due: now + min * 60000, pri: "tinggi" }); new Notice(`⏰ ${items.length} pengingat ditambahkan ke Tugas jaga`); }, "soft");
}

// ================================================================ PROTOKOL INFUS
export function renderInfus(hub: HubView, el: HTMLElement) {
	const s = shared(hub);
	pageHead(el, { icon: "syringe", title: "Protokol infus kontinu", sub: "Insulin drip KAD/HHS, nomogram heparin aPTT, koreksi kalium & magnesium IV, titrasi vasopresor — tabel laju per jam & pengingat cek lab", color: "#0891b2" });
	tabs(el, [{ id: "insulin", label: "Insulin drip", icon: "droplets" }, { id: "heparin", label: "Heparin", icon: "activity" }, { id: "kalium", label: "Kalium", icon: "zap" }, { id: "mg", label: "Magnesium", icon: "atom" }, { id: "vaso", label: "Vasopresor", icon: "gauge" }], uiI.tab, (id) => { uiI.tab = id; hub.renderPage(); });
	const body = el.createDiv();
	const draw = () => { body.empty(); ({ insulin, heparin, kalium, mg: magnes, vaso } as Record<string, (h: HubView, e: HTMLElement, s: IS, d: () => void) => void>)[uiI.tab](hub, body, s, draw); };
	draw();
	note(el, "Hitungan bersifat bantu. Verifikasi pengenceran, pompa, dan protokol institusi; dua perawat memeriksa obat risiko tinggi (insulin, heparin, KCl pekat).", "amber", "shield-alert");
}

/** Satu protokol infus tanpa kepala & tab (dipakai ruang kalkulator). */
export function renderDrip(hub: HubView, el: HTMLElement, id: string) { const s = shared(hub), draw = () => { el.empty(); ({ insulin, heparin, kalium, mg: magnes, vaso } as Record<string, (h: HubView, e: HTMLElement, s: IS, d: () => void) => void>)[id]?.(hub, el, s, draw); }; draw(); }

/* 11.0: hasil pemeriksaan pasien selalu mulai kosong; hanya setelan (target, konsentrasi, jalur) yang punya nilai awal */
const IN = { gd: NaN, prev: NaN, k: NaN, type: "kad" as "kad" | "hhs", conc: 1, cur: NaN }; isianObjek("icu.insulin", IN);
function insulin(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Insulin reguler intravena", icon: "droplets", sub: "Pengenceran standar 50 unit dalam 50 mL NaCl 0,9% (1 unit/mL)" });
	bbRow(hub, b, s, draw);
	const r = b.createDiv("mp-k-row");
	seg(r, [["kad", "KAD"], ["hhs", "HHS"]], IN.type, (v) => { IN.type = v; draw(); }, "Kondisi");
	num(r, "GD sekarang", IN.gd, (v) => { IN.gd = v; upd(); }, { unit: "mg/dL", w: "130px" });
	num(r, "GD 1 jam lalu", IN.prev, (v) => { IN.prev = v; upd(); }, { unit: "mg/dL", w: "130px", ph: "opsional" });
	num(r, "Kalium", IN.k, (v) => { IN.k = v; upd(); }, { unit: "mEq/L", w: "110px" });
	num(r, "Laju sekarang", IN.cur, (v) => { IN.cur = v; upd(); }, { unit: "U/jam", w: "120px", ph: "kosong = mulai" });
	select(r, "Konsentrasi", [["1", "1 U/mL (50 U/50 mL)"], ["0.5", "0,5 U/mL (50 U/100 mL)"]], String(IN.conc), (v) => { IN.conc = +v; upd(); }, { w: "190px" });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const w = s.w; if (!lengkap(IN.k, IN.gd)) { belumHasil(out, "Laju insulin", !lengkap(IN.k) ? "Isi kalium dulu. Insulin ditunda bila kalium < 3,5 mEq/L" : "Isi gula darah sekarang", true); return; }
		if (IN.k < 3.5) { alertBox(out, "red", "TUNDA insulin — kalium < 3,5 mEq/L", ["Beri KCl 10–20 mEq/jam (jalur sentral bila >10 mEq/jam) sampai K ≥ 3,5, cek ulang tiap 1–2 jam.", "Insulin memindahkan K ke intrasel → risiko aritmia fatal."]); return; }
		const start = IN.type === "kad" ? 0.1 * w : 0.05 * w;
		let rate = isFinite(IN.cur) ? IN.cur : start;
		const why: string[] = [];
		let tone: Tone = "blue";
		const low = IN.type === "kad" ? 250 : 300;
		if (!isFinite(IN.cur)) { why.push(IN.type === "kad" ? `Mulai 0,1 U/kg/jam = ${fmtN(start)} U/jam (boleh bolus 0,1 U/kg = ${fmtN(0.1 * w)} U IV) — atau 0,14 U/kg/jam tanpa bolus.` : `HHS: mulai 0,05 U/kg/jam = ${fmtN(start)} U/jam setelah resusitasi cairan bila GD tidak lagi turun dengan cairan saja.`); }
		else if (IN.gd < low) { const nr = clamp(rate * 0.5, 0.02 * w, 0.05 * w); why.push(`GD < ${low}: turunkan ke 0,02–0,05 U/kg/jam (${fmtN(0.02 * w)}–${fmtN(0.05 * w)} U/jam) dan TAMBAHKAN dekstrosa 5–10%. Target GD 150–250 mg/dL sampai ${IN.type === "kad" ? "KAD" : "HHS"} teratasi.`); rate = nr; tone = "amber"; }
		else if (isFinite(IN.prev)) {
			const drop = IN.prev - IN.gd;
			if (drop < 50) { rate = rate + Math.max(1, rate * 0.25); why.push(`Penurunan ${fmtN(drop, 0)} mg/dL/jam (< 50): naikkan laju (mis. +1 U/jam atau +25%). Pastikan hidrasi cukup.`); tone = "amber"; }
			else if (drop > 100) { rate = Math.max(0.02 * w, rate * 0.75); why.push(`Penurunan ${fmtN(drop, 0)} mg/dL/jam terlalu cepat (> 100): turunkan laju ±25% — cegah edema serebri & hipoglikemia.`); tone = "amber"; }
			else { why.push(`Penurunan ${fmtN(drop, 0)} mg/dL/jam sesuai target (50–75; ≤100). Pertahankan laju.`); tone = "green"; }
		} else why.push("Isi GD 1 jam lalu untuk saran penyesuaian.");
		const g = grid(out, 170);
		result(g, { label: "Laju insulin", value: fmtN(rate, 1), unit: "U/jam", tone, icon: "droplets", big: true });
		result(g, { label: "Kecepatan pompa", value: fmtN(rate / IN.conc, 1), unit: "mL/jam", icon: "gauge" });
		result(g, { label: "Dosis per kg", value: fmtN(rate / w, 3), unit: "U/kg/jam", icon: "scale" });
		alertBox(out, tone, "Saran", why);
		if (IN.k <= 5) alertBox(out, "violet", "Kalium", IN.k < 3.5 ? "Koreksi dulu." : `K ${fmtN(IN.k)}: tambahkan 20–40 mEq KCl per liter cairan infus, target K 4–5 mEq/L.`, "zap");
		const t = card(out, { title: "Tabel penyesuaian per jam", icon: "table" });
		table(t, ["GD (mg/dL)", "Tindakan"], [
			[`≥ ${low}, turun < 50/jam`, "Naikkan laju 1 U/jam (atau 25%), periksa hidrasi"],
			[`≥ ${low}, turun 50–75/jam`, "Pertahankan laju"],
			[`≥ ${low}, turun > 100/jam`, "Turunkan laju 25%"],
			[`< ${low}`, "Laju 0,02–0,05 U/kg/jam + dekstrosa 5–10% (target 150–250)"],
			["< 150", "Turunkan laju/tambah dekstrosa; JANGAN hentikan insulin pada KAD (keton belum teratasi)"],
			["< 70", "Hentikan sementara, D40% 25 mL IV, cek GD 15 menit, mulai lagi dengan laju lebih rendah"],
		]);
		bullets(card(out, { title: "Kriteria selesai & transisi", icon: "flag" }), ["KAD: keton < 0,6 mmol/L dan pH vena ≥ 7,3 (atau HCO₃ ≥ 18).", "HHS: osmolalitas < 300, GD < 250, kesadaran pulih.", "Insulin basal SC 1–2 jam sebelum drip dihentikan."]);
		tasksBtn(hub, out, s, "Buat pengingat 6 jam (GD tiap jam, K tiap 2 jam)", [...[1, 2, 3, 4, 5, 6].map((h) => [`Cek GD (insulin drip) — jam ke-${h}`, h * 60] as [string, number]), ...[2, 4, 6].map((h) => [`Cek kalium & pH vena — jam ke-${h}`, h * 60] as [string, number])]);
	};
	upd();
}

const HP = { ind: "vte" as "vte" | "acs", aptt: NaN, rate: NaN, conc: 100 }; isianObjek("icu.heparin", HP);
function heparin(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Nomogram heparin (UFH) berbasis berat badan", icon: "activity", sub: "Raschke: target aPTT 1,5–2,3× kontrol (≈ 46–70 detik; sesuaikan lab setempat)" });
	bbRow(hub, b, s, draw);
	const r = b.createDiv("mp-k-row");
	seg(r, [["vte", "TVD / emboli paru"], ["acs", "SKA / AF"]], HP.ind, (v) => { HP.ind = v; draw(); }, "Indikasi");
	select(r, "Pengenceran", [["100", "25.000 U / 250 mL (100 U/mL)"], ["50", "25.000 U / 500 mL (50 U/mL)"]], String(HP.conc), (v) => { HP.conc = +v; upd(); }, { w: "220px" });
	const r2 = b.createDiv("mp-k-row");
	num(r2, "aPTT terakhir", HP.aptt, (v) => { HP.aptt = v; upd(); }, { unit: "detik", w: "130px", ph: "kosong = mulai" });
	num(r2, "Laju sekarang", HP.rate, (v) => { HP.rate = v; upd(); }, { unit: "U/kg/jam", w: "140px", ph: HP.ind === "vte" ? "18" : "12" });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const w = s.w;
		const acs = HP.ind === "acs";
		const bolusK = acs ? 60 : 80, rateK = acs ? 12 : 18;
		const bolus = acs ? Math.min(4000, bolusK * w) : bolusK * w;
		const startU = acs ? Math.min(1000, rateK * w) : rateK * w;
		const g = grid(out, 170);
		if (!isFinite(HP.aptt)) {
			result(g, { label: "Bolus awal", value: fmtN(bolus, 0), unit: "unit IV", sub: `${bolusK} U/kg${acs ? " (maks 4.000)" : ""}`, icon: "syringe", tone: "blue" });
			result(g, { label: "Infus awal", value: fmtN(startU, 0), unit: "U/jam", sub: `${rateK} U/kg/jam${acs ? " (maks 1.000)" : ""}`, icon: "gauge", tone: "blue", big: true });
			result(g, { label: "Kecepatan pompa", value: fmtN(startU / HP.conc, 1), unit: "mL/jam", icon: "droplets" });
			alertBox(out, "blue", "Cek aPTT 6 jam setelah mulai", "Lalu 6 jam setelah tiap perubahan dosis; bila 2× berturut-turut dalam target → cek tiap pagi. Pantau trombosit (HIT) tiap 2–3 hari.");
		} else {
			const cur = isFinite(HP.rate) ? HP.rate : rateK;
			const a = HP.aptt;
			let bol = 0, d = 0, hold = 0, msg = "";
			if (a < 35) { bol = 80; d = 4; msg = "aPTT < 35 detik (< 1,2× kontrol)"; }
			else if (a <= 45) { bol = 40; d = 2; msg = "aPTT 35–45 detik (1,2–1,5×)"; }
			else if (a <= 70) { msg = "aPTT 46–70 detik — dalam target"; }
			else if (a <= 90) { d = -2; msg = "aPTT 71–90 detik (2,3–3×)"; }
			else { hold = 1; d = -3; msg = "aPTT > 90 detik (> 3×)"; }
			if (acs && bol) bol = Math.round(bol * 0.75);
			const nr = Math.max(0, cur + d);
			result(g, { label: "Bolus", value: bol ? fmtN(bol * w, 0) : "—", unit: bol ? "unit" : "", sub: bol ? `${bol} U/kg` : "Tidak perlu", icon: "syringe" });
			result(g, { label: "Laju baru", value: fmtN(nr * w, 0), unit: "U/jam", sub: `${fmtN(nr)} U/kg/jam (${d > 0 ? "+" : ""}${d} U/kg/jam)`, icon: "gauge", tone: d === 0 ? "green" : "amber", big: true });
			result(g, { label: "Kecepatan pompa", value: fmtN((nr * w) / HP.conc, 1), unit: "mL/jam", icon: "droplets" });
			alertBox(out, d === 0 ? "green" : hold ? "red" : "amber", msg, hold ? "HENTIKAN infus 1 jam, lalu lanjut dengan laju baru. Cek aPTT 6 jam lagi. Cari tanda perdarahan." : d === 0 ? "Pertahankan laju; cek aPTT berikutnya sesuai jadwal." : "Cek aPTT 6 jam setelah perubahan.");
		}
		table(card(out, { title: "Nomogram (Raschke)", icon: "table" }), ["aPTT", "Bolus", "Perubahan laju", "Cek ulang"], [["< 35 dtk", "80 U/kg", "+4 U/kg/jam", "6 jam"], ["35–45", "40 U/kg", "+2 U/kg/jam", "6 jam"], ["46–70", "—", "Tetap", "6 jam / pagi"], ["71–90", "—", "−2 U/kg/jam", "6 jam"], ["> 90", "Stop 1 jam", "−3 U/kg/jam", "6 jam"]]);
		alertBox(out, "violet", "Antidot", "Protamin sulfat 1 mg per 100 unit heparin yang diberikan dalam 2–3 jam terakhir (maks 50 mg), IV lambat ≤ 5 mg/menit. Lihat Transfusi → Pembalikan antikoagulan.", "shield");
		tasksBtn(hub, out, s, "Pengingat cek aPTT 6 jam lagi", [["Cek aPTT (heparin drip)", 360], ["Cek trombosit (pantau HIT)", 60 * 48]]);
	};
	upd();
}

const KP = { k: NaN, route: "perifer" as "perifer" | "sentral", renal: false }; isianObjek("icu.kalium", KP);
function kalium(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Koreksi hipokalemia", icon: "zap", sub: "Perkiraan: tiap 10 mEq KCl menaikkan K serum ±0,1 mEq/L (bervariasi)" });
	const r = b.createDiv("mp-k-row");
	num(r, "Kalium serum", KP.k, (v) => { KP.k = v; upd(); }, { unit: "mEq/L", w: "130px" });
	seg(r, [["perifer", "Vena perifer"], ["sentral", "Vena sentral"]], KP.route, (v) => { KP.route = v; upd(); }, "Jalur");
	toggle(b, "Gangguan ginjal / oliguria", KP.renal, (v) => { KP.renal = v; upd(); }, "Kurangi dosis & cek lebih sering");
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const k = KP.k;
		if (!isFinite(k)) { belumHasil(out, "Tingkat hipokalemia", "Isi kalium serum", true); return; }
		let tone: Tone = "green", sev = "Normal", need = "Tidak perlu koreksi", dose = 0;
		if (k < 2.5) { tone = "red"; sev = "Hipokalemia berat"; dose = 100; need = "80–120 mEq dalam 24 jam, IV dengan monitor EKG"; }
		else if (k < 3.0) { tone = "red"; sev = "Hipokalemia sedang"; dose = 70; need = "60–80 mEq; IV bila ada gejala/EKG abnormal/tidak bisa oral"; }
		else if (k < 3.5) { tone = "amber"; sev = "Hipokalemia ringan"; dose = 40; need = "40–60 mEq; utamakan oral (KCl tablet 600 mg = 8 mEq)"; }
		else if (k > 5.0) { tone = "red"; sev = "Hiperkalemia"; need = "Lihat penanganan hiperkalemia di Lab & AGD"; }
		if (KP.renal && dose) dose = Math.round(dose * 0.5);
		const maxRate = KP.route === "perifer" ? 10 : 20;
		const g = grid(out, 170);
		result(g, { label: "Tingkat", value: sev, tone, icon: "zap" });
		result(g, { label: "Perkiraan kebutuhan", value: dose ? `±${dose}` : "—", unit: dose ? "mEq" : "", sub: need, tone, icon: "flask-conical" });
		result(g, { label: "Laju maksimal", value: String(maxRate), unit: "mEq/jam", sub: KP.route === "perifer" ? "Konsentrasi ≤ 40 mEq/L (bisa hingga 10 mEq/100 mL dengan pompa)" : "Hingga 20 mEq/jam (≤ 40 pada henti jantung/aritmia, monitor EKG)", icon: "gauge" });
		if (dose) {
			const bags = Math.ceil(dose / 20);
			table(card(out, { title: "Contoh regimen IV", icon: "list-ordered" }), ["Langkah", "Isi"], [
				["Sediaan", "KCl 7,46% = 1 mEq/mL (ampul 25 mL = 25 mEq) — WAJIB diencerkan"],
				["Pengenceran", KP.route === "perifer" ? "20 mEq dalam 500 mL NaCl 0,9% (40 mEq/L)" : "20 mEq dalam 100 mL NaCl 0,9%"],
				["Kecepatan", KP.route === "perifer" ? "≤ 10 mEq/jam → 20 mEq/500 mL habis dalam ≥ 2 jam (250 mL/jam)" : "≤ 20 mEq/jam → 20 mEq/100 mL habis dalam ≥ 1 jam (100 mL/jam)"],
				["Jumlah", `${bags} × 20 mEq (${bags * 20} mEq), lalu cek ulang K`],
				["Cek ulang", "K serum setelah tiap 40–60 mEq, atau tiap 4–6 jam"],
			]);
		}
		bullets(card(out, { title: "Perhatian", icon: "triangle-alert", tone: "amber" }), ["JANGAN pernah memberi KCl pekat IV bolus/push.", "Periksa & koreksi magnesium — hipokalemia sulit dikoreksi bila Mg rendah.", "Cari penyebab: diuretik, muntah/diare, insulin, beta-agonis, hipomagnesemia.", "Pantau diuresis; hati-hati pada gagal ginjal."]);
		if (dose) tasksBtn(hub, out, s, "Pengingat cek K", [["Cek kalium serum setelah koreksi", 240]]);
	};
	upd();
}

const MG = { mg: NaN, ctx: "hipo" as "hipo" | "pe" | "torsade" | "asma" }; isianObjek("icu.magnesium", MG);
function magnes(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Magnesium sulfat IV", icon: "atom", sub: "MgSO₄ 40%: 1 mL = 400 mg (ampul 25 mL = 10 g) · MgSO₄ 20%: 1 mL = 200 mg" });
	seg(b, [["hipo", "Hipomagnesemia"], ["pe", "Preeklamsia/eklamsia"], ["torsade", "Torsade de pointes"], ["asma", "Asma berat"]], MG.ctx, (v) => { MG.ctx = v; draw(); }, "Indikasi");
	if (MG.ctx === "hipo") num(b, "Mg serum", MG.mg, (v) => { MG.mg = v; draw(); }, { unit: "mg/dL", w: "130px", hint: "Normal 1,7–2,2 mg/dL" });
	const out = el.createDiv();
	if (MG.ctx === "hipo") {
		const m = MG.mg; if (!lengkap(m)) { belumHasil(out, "Saran dosis", "Isi kadar magnesium serum", true); return; }
		const rows = m < 1.0 ? ["4–8 g MgSO₄ IV dalam 12–24 jam (berat); bila kejang/aritmia: 1–2 g dalam 5–15 menit dulu", "red"] : m < 1.5 ? ["2–4 g MgSO₄ IV dalam 4–12 jam", "amber"] : m < 1.7 ? ["1–2 g MgSO₄ IV dalam 1–2 jam, atau oral", "amber"] : ["Tidak perlu koreksi", "green"];
		result(grid(out, 200), { label: "Saran dosis", value: rows[0], tone: rows[1] as Tone, icon: "atom" });
		note(out, "Gangguan ginjal: kurangi 50% dan pantau ketat. Cek ulang Mg 6–12 jam setelah selesai.", "amber");
	} else if (MG.ctx === "pe") {
		table(card(out, { title: "Regimen MgSO₄ (Zuspan/IV) — POGI/WHO", icon: "baby" }), ["Tahap", "Dosis", "Cara (MgSO₄ 40%)"], [["Dosis awal", "4 g IV", "10 mL MgSO₄ 40% + 10 mL aquades/NaCl, IV pelan 15–20 menit"], ["Rumatan", "1 g/jam IV, 24 jam pasca persalinan/kejang terakhir", "15 mL (6 g) dalam 500 mL RL → 28 tetes/menit (makro) ≈ 6 jam/kolf"], ["Kejang ulang", "2 g IV", "5 mL MgSO₄ 40% IV pelan 5 menit"], ["Alternatif IM (Pritchard)", "4 g IV + 10 g IM (5 g tiap bokong), lalu 5 g IM tiap 4 jam", "Bila tidak ada pompa/infus"]]);
		bullets(card(out, { title: "Syarat setiap pemberian & pemantauan", icon: "clipboard-check", tone: "amber" }), ["Refleks patela (+)", "Frekuensi napas ≥ 16x/menit", "Diuresis ≥ 30 mL/jam (≥ 0,5 mL/kg/jam) dalam 4 jam terakhir", "Toksisitas: refleks hilang (Mg 8–10 mEq/L) → depresi napas (> 13) → henti jantung (> 25)", "ANTIDOT: kalsium glukonat 10% 10 mL (1 g) IV pelan 10 menit"]);
	} else if (MG.ctx === "torsade") alertBox(out, "red", "Torsade de pointes", ["MgSO₄ 1–2 g IV dalam 15 menit (henti jantung: bolus 1–2 g dalam 1–2 menit).", "Hentikan obat pemanjang QT, koreksi K (target > 4) dan Mg.", "Pertimbangkan isoproterenol atau pacu overdrive bila berulang."]);
	else alertBox(out, "amber", "Asma eksaserbasi berat", ["MgSO₄ 2 g IV dalam 20 menit (dewasa); anak 25–50 mg/kg (maks 2 g) dalam 20 menit.", "Diberikan bila tidak respons dengan bronkodilator inhalasi & steroid awal."]);
}

const VZ: Record<string, { name: string; unit: "mcgkgmin" | "mcgmin" | "Umin"; range: string; conc: [string, number][]; start: number; step: string; note: string }> = {
	ne: { name: "Norepinefrin", unit: "mcgkgmin", range: "0,05–0,5 (maks ±1–3)", conc: [["4 mg / 50 mL (80 mcg/mL)", 80], ["8 mg / 50 mL (160 mcg/mL)", 160], ["4 mg / 250 mL (16 mcg/mL)", 16]], start: 0.05, step: "Naikkan 0,02–0,05 tiap 5–15 menit sampai MAP ≥ 65", note: "Pilihan pertama syok septik. Jalur sentral lebih aman; perifer boleh sementara via vena besar." },
	epi: { name: "Epinefrin", unit: "mcgkgmin", range: "0,02–0,5", conc: [["2 mg / 50 mL (40 mcg/mL)", 40], ["4 mg / 50 mL (80 mcg/mL)", 80], ["1 mg / 100 mL (10 mcg/mL)", 10]], start: 0.05, step: "Titrasi 0,02–0,05 tiap 5–10 menit", note: "Tambahan pada syok septik refrakter, anafilaksis, bradikardia." },
	dop: { name: "Dopamin", unit: "mcgkgmin", range: "5–20", conc: [["200 mg / 50 mL (4.000 mcg/mL)", 4000], ["400 mg / 250 mL (1.600 mcg/mL)", 1600]], start: 5, step: "Naikkan 2–5 tiap 5–10 menit", note: "Lebih aritmogenik; alternatif hanya pada pasien risiko takiaritmia rendah/bradikardia." },
	dob: { name: "Dobutamin", unit: "mcgkgmin", range: "2,5–20", conc: [["250 mg / 50 mL (5.000 mcg/mL)", 5000], ["250 mg / 250 mL (1.000 mcg/mL)", 1000]], start: 2.5, step: "Naikkan 2,5 tiap 10–15 menit", note: "Inotropik untuk hipoperfusi dengan disfungsi miokard; bisa menurunkan TD." },
	vaso: { name: "Vasopresin", unit: "Umin", range: "0,03 (tetap; maks 0,04)", conc: [["20 U / 100 mL (0,2 U/mL)", 0.2], ["20 U / 50 mL (0,4 U/mL)", 0.4]], start: 0.03, step: "Dosis tetap, tidak dititrasi", note: "Ditambahkan bila NE ≥ 0,25 mcg/kg/menit untuk mengurangi dosis NE." },
	ntg: { name: "Nitrogliserin", unit: "mcgmin", range: "5–200", conc: [["50 mg / 250 mL (200 mcg/mL)", 200], ["10 mg / 50 mL (200 mcg/mL)", 200]], start: 10, step: "Naikkan 5–10 mcg/menit tiap 3–5 menit", note: "Edema paru hipertensif, SKA dengan nyeri berlanjut. KI: sildenafil < 24–48 jam, infark ventrikel kanan, TD sistolik < 90." },
};
const VP = { d: "ne", ci: 0, dose: NaN }; isianObjek("icu.vaso", VP);
function vaso(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Titrasi vasopresor & inotropik", icon: "gauge" });
	const v = VZ[VP.d];
	const r = b.createDiv("mp-k-row");
	select(r, "Obat", Object.entries(VZ).map(([k, x]) => [k, x.name] as [string, string]), VP.d, (x) => { VP.d = x; VP.ci = 0; VP.dose = NaN; draw(); }, { w: "180px" });
	select(r, "Pengenceran", v.conc.map(([l], i) => [String(i), l] as [string, string]), String(VP.ci), (x) => { VP.ci = +x; upd(); }, { w: "240px" });
	bbRow(hub, b, s, draw);
	const unitL = v.unit === "mcgkgmin" ? "mcg/kg/menit" : v.unit === "mcgmin" ? "mcg/menit" : "U/menit";
	num(b, "Dosis target", isFinite(VP.dose) ? VP.dose : v.start, (x) => { VP.dose = x; upd(); }, { unit: unitL, w: "180px", hint: "Rentang lazim: " + v.range });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const conc = v.conc[VP.ci][1];
		const dose = isFinite(VP.dose) ? VP.dose : v.start;
		const perH = (d: number) => (v.unit === "mcgkgmin" ? d * s.w * 60 : d * 60) / conc;
		const g = grid(out, 170);
		result(g, { label: "Kecepatan pompa", value: fmtN(perH(dose), 1), unit: "mL/jam", icon: "gauge", tone: "blue", big: true });
		result(g, { label: "Dosis", value: fmtN(dose, 3), unit: unitL, sub: v.unit === "mcgkgmin" ? `= ${fmtN(dose * s.w, 1)} mcg/menit` : "", icon: "syringe" });
		alertBox(out, "blue", "Titrasi", [v.step, v.note]);
		const steps = v.unit === "mcgkgmin" ? (VP.d === "dop" || VP.d === "dob" ? [2.5, 5, 7.5, 10, 12.5, 15, 20] : [0.02, 0.05, 0.08, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5]) : v.unit === "mcgmin" ? [5, 10, 20, 40, 60, 100, 150, 200] : [0.01, 0.02, 0.03, 0.04];
		table(card(out, { title: `Tabel dosis → mL/jam (BB ${fmtN(s.w)} kg)`, icon: "table" }), [unitL, "mL/jam"], steps.map((d) => [fmtN(d, 3), fmtN(perH(d), 1)]));
	};
	upd();
}

// ================================================================ VENTILATOR & OKSIGEN
const OX: [string, string, string, string][] = [["Nasal kanul", "1–6 L/menit", "24–44%", "≈ 21% + 4% per L/menit"], ["Masker sederhana", "5–10 L/menit", "35–55%", "Minimal 5 L/menit agar CO₂ tidak terhirup ulang"], ["Masker rebreathing parsial", "6–10 L/menit", "35–60%", "Kantong harus tetap mengembang"], ["Masker non-rebreathing (NRM)", "10–15 L/menit", "60–90%", "Untuk hipoksemia berat jangka pendek"], ["Venturi", "Sesuai warna (2–15 L/menit)", "24–60% (tepat)", "Biru 24%, putih 28%, kuning 35%, merah 40%, hijau 60%"], ["HFNC", "30–60 L/menit", "21–100% (diatur)", "Pantau indeks ROX"], ["NIV (CPAP/BiPAP)", "—", "21–100%", "Edema paru, PPOK eksaserbasi dengan asidosis respiratorik"]];
const ARDSNET: [number, string][] = [[0.3, "5"], [0.4, "5–8"], [0.5, "8–10"], [0.6, "10"], [0.7, "10–14"], [0.8, "14"], [0.9, "14–18"], [1.0, "18–24"]];
const VS = { mlkg: 6, rr: 18, peep: 5, fio2: 0.5, pao2: NaN, paco2: NaN, ph: NaN, pplat: NaN, spo2: NaN, rox_f: NaN, rox_rr: NaN, target: 40 }; isianObjek("icu.ventilator", VS);
export function renderVent(hub: HubView, el: HTMLElement) {
	const s = shared(hub);
	pageHead(el, { icon: "wind", title: "Ventilator & terapi oksigen", sub: "Setelan awal ventilator berbasis berat badan ideal (ARDS), tabel FiO₂ alat oksigen, HFNC & indeks ROX, serta penyesuaian setelan dari hasil AGD", color: "#0284c7" });
	tabs(el, [{ id: "setel", label: "Setelan awal", icon: "sliders-horizontal" }, { id: "agd", label: "Sesuaikan dari AGD", icon: "flask-conical" }, { id: "o2", label: "Alat oksigen & ROX", icon: "wind" }], uiV.tab, (id) => { uiV.tab = id; hub.renderPage(); });
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		if (uiV.tab === "setel") ventStart(hub, body, s, draw);
		else if (uiV.tab === "agd") ventAbg(hub, body, s, draw);
		else oxy(hub, body);
	};
	draw();
	note(el, "Setelan awal adalah titik mulai; pantau AGD 30–60 menit, tekanan plateau, dan sinkroni pasien. Konsultasi intensivis/anestesi bila tersedia.", "amber", "shield-alert");
}
function ventStart(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Pasien", icon: "user" });
	bbRow(hub, b, s, draw, true);
	seg(b, [["6", "ARDS / proteksi paru (6 mL/kg)"], ["7", "Umum (7 mL/kg)"], ["8", "Paru normal (8 mL/kg)"]], String(VS.mlkg), (v) => { VS.mlkg = +v; draw(); }, "Volume tidal");
	const pbw = (s.sex === "L" ? 50 : 45.5) + 0.91 * (s.h - 152.4);
	const vt = pbw * VS.mlkg;
	const g = grid(el, 160);
	result(g, { label: "Berat badan ideal (PBW)", value: fmtN(pbw), unit: "kg", sub: s.sex === "L" ? "50 + 0,91 × (TB − 152,4)" : "45,5 + 0,91 × (TB − 152,4)", icon: "scale" });
	result(g, { label: "Volume tidal", value: fmtN(Math.round(vt / 10) * 10, 0), unit: "mL", sub: `${VS.mlkg} mL/kg PBW (rentang ${fmtN(pbw * 4, 0)}–${fmtN(pbw * 8, 0)})`, icon: "wind", tone: "blue", big: true });
	result(g, { label: "Frekuensi napas", value: VS.mlkg === 6 ? "18–22" : "14–18", unit: "x/menit", sub: "Sesuaikan agar pH 7,30–7,45 (maks 35)", icon: "repeat" });
	result(g, { label: "PEEP awal", value: "5–8", unit: "cmH₂O", sub: "ARDS: ikuti tabel PEEP/FiO₂", icon: "arrow-down-to-line" });
	result(g, { label: "FiO₂ awal", value: "100%", sub: "Turunkan cepat → target SpO₂ 92–96% (PaO₂ 55–80)", icon: "percent" });
	result(g, { label: "I:E / aliran", value: "1:2", sub: "Aliran 60 L/menit; PPOK/asma 1:3–1:4", icon: "timer" });
	const t = card(el, { title: "Target proteksi paru", icon: "shield-check", tone: "green" });
	const r = t.createDiv("mp-k-row");
	num(r, "Tekanan plateau terukur", VS.pplat, (v) => { VS.pplat = v; draw(); }, { unit: "cmH₂O", w: "160px" });
	num(r, "PEEP terpasang", VS.peep, (v) => { VS.peep = v; draw(); }, { unit: "cmH₂O", w: "140px" });
	if (isFinite(VS.pplat)) {
		const dp = VS.pplat - VS.peep;
		const gg = grid(t, 160);
		result(gg, { label: "Plateau", value: fmtN(VS.pplat), unit: "cmH₂O", tone: VS.pplat > 30 ? "red" : "green", sub: VS.pplat > 30 ? "> 30: turunkan VT 1 mL/kg (hingga 4 mL/kg)" : "≤ 30: aman" });
		result(gg, { label: "Driving pressure", value: fmtN(dp), unit: "cmH₂O", tone: dp > 15 ? "red" : "green", sub: dp > 15 ? "> 15: risiko mortalitas naik, kurangi VT" : "≤ 15: target tercapai" });
	} else bullets(t, ["Tekanan plateau ≤ 30 cmH₂O (tahan inspirasi 0,5 detik)", "Driving pressure (Pplat − PEEP) ≤ 15 cmH₂O", "Hiperkapnia permisif boleh bila pH ≥ 7,20–7,25"]);
	const at = card(el, { title: "Tabel PEEP/FiO₂ ARDSNet (PEEP rendah)", icon: "table" });
	table(at, ["FiO₂", "PEEP (cmH₂O)"], ARDSNET.map(([f, p]) => [Math.round(f * 100) + "%", p]));
	bullets(card(el, { title: "Klasifikasi ARDS (Berlin)", icon: "wind" }), ["Ringan: PaO₂/FiO₂ 200–300 dengan PEEP ≥ 5", "Sedang: 100–200", "Berat: < 100 → pertimbangkan posisi prone ≥ 16 jam/hari, pelumpuh otot singkat"]);
}
function ventAbg(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Setelan sekarang & hasil AGD", icon: "flask-conical", right: (h) => { btn(h, "Analisis AGD lengkap", "external-link", () => hub.navigate("medlab"), "ghost"); } });
	const r = b.createDiv("mp-k-row");
	num(r, "FiO₂", VS.fio2 * 100, (v) => { VS.fio2 = v / 100; upd(); }, { unit: "%", w: "100px" });
	num(r, "PEEP", VS.peep, (v) => { VS.peep = v; upd(); }, { unit: "cmH₂O", w: "110px" });
	num(r, "RR set", VS.rr, (v) => { VS.rr = v; upd(); }, { unit: "x/mnt", w: "110px" });
	const r2 = b.createDiv("mp-k-row");
	num(r2, "pH", VS.ph, (v) => { VS.ph = v; upd(); }, { w: "100px" });
	num(r2, "PaO₂", VS.pao2, (v) => { VS.pao2 = v; upd(); }, { unit: "mmHg", w: "120px" });
	num(r2, "PaCO₂", VS.paco2, (v) => { VS.paco2 = v; upd(); }, { unit: "mmHg", w: "120px" });
	num(r2, "PaCO₂ target", VS.target, (v) => { VS.target = v; upd(); }, { unit: "mmHg", w: "130px" });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const sug: [Tone, string, string][] = [];
		const g = grid(out, 160);
		if (isFinite(VS.pao2) && VS.fio2 > 0) {
			const pf = VS.pao2 / VS.fio2;
			result(g, { label: "Rasio P/F", value: fmtN(pf, 0), tone: pf < 100 ? "red" : pf < 200 ? "amber" : pf < 300 ? "amber" : "green", sub: pf < 100 ? "ARDS berat (bila kriteria lain terpenuhi)" : pf < 200 ? "ARDS sedang" : pf < 300 ? "ARDS ringan" : "Normal/≥ 300", icon: "wind" });
			if (VS.pao2 < 55) sug.push(["red", "Hipoksemia (PaO₂ < 55)", `Naikkan FiO₂ dan/atau PEEP sesuai tabel ARDSNet (FiO₂ ${Math.round(VS.fio2 * 100)}% → PEEP ${ARDSNET.find((x) => x[0] >= VS.fio2 - 0.001)?.[1] ?? "18–24"}). Periksa posisi ETT, sekret, pneumotoraks.`]);
			else if (VS.pao2 > 100 && VS.fio2 > 0.4) sug.push(["amber", "Hiperoksia", "Turunkan FiO₂ lebih dulu (bertahap 10%) sampai ≤ 40–60%, lalu PEEP. Target SpO₂ 92–96%."]);
			else sug.push(["green", "Oksigenasi dalam target", "Pertahankan; turunkan FiO₂ bila > 60% secara bertahap."]);
		}
		if (isFinite(VS.paco2) && VS.rr > 0) {
			const nr = clamp(VS.rr * (VS.paco2 / VS.target), 8, 35);
			result(g, { label: "RR baru (perkiraan)", value: fmtN(Math.round(nr), 0), unit: "x/menit", sub: `RR × PaCO₂ / target = ${VS.rr} × ${VS.paco2} / ${VS.target}`, tone: Math.abs(nr - VS.rr) < 2 ? "green" : "blue", icon: "repeat" });
			if (isFinite(VS.ph) && VS.ph < 7.2 && VS.paco2 > 50) sug.push(["red", "Asidosis respiratorik berat", "Naikkan RR (maks 35), pertimbangkan VT hingga 8 mL/kg bila Pplat ≤ 30. Cari auto-PEEP pada PPOK/asma (perpanjang ekspirasi)."]);
			else if (VS.paco2 < 32) sug.push(["amber", "Hipokapnia", "Turunkan RR; cari penyebab hiperventilasi (nyeri, cemas, asidosis metabolik kompensasi)."]);
		}
		for (const [t, h, d] of sug) alertBox(out, t, h, d);
		if (!sug.length) note(out, "Isi hasil AGD untuk melihat saran penyesuaian.");
	};
	upd();
}
function oxy(hub: HubView, el: HTMLElement) {
	table(card(el, { title: "Perkiraan FiO₂ per alat", icon: "wind" }), ["Alat", "Aliran", "FiO₂", "Catatan"], OX.map((x) => [...x]));
	const b = card(el, { title: "Indeks ROX (HFNC)", icon: "gauge", sub: "ROX = (SpO₂ / FiO₂) / RR — nilai pada jam 2, 6, dan 12" });
	const r = b.createDiv("mp-k-row");
	num(r, "SpO₂", VS.spo2, (v) => { VS.spo2 = v; upd(); }, { unit: "%", w: "100px" });
	num(r, "FiO₂", VS.rox_f * 100, (v) => { VS.rox_f = v / 100; upd(); }, { unit: "%", w: "100px" });
	num(r, "Frekuensi napas", VS.rox_rr, (v) => { VS.rox_rr = v; upd(); }, { unit: "x/mnt", w: "130px" });
	const out = b.createDiv();
	const upd = () => {
		out.empty();
		if (!(VS.rox_f > 0 && VS.rox_rr > 0) || !lengkap(VS.spo2)) { belumHasil(out, "Indeks ROX", "Isi SpO₂, FiO₂, dan frekuensi napas", true); return; }
		const rox = VS.spo2 / VS.rox_f / VS.rox_rr;
		const tone: Tone = rox >= 4.88 ? "green" : rox < 3.85 ? "red" : "amber";
		result(out, { label: "Indeks ROX", value: fmtN(rox, 2), tone, big: true, sub: rox >= 4.88 ? "≥ 4,88: risiko intubasi rendah — lanjutkan HFNC" : rox < 3.85 ? "< 3,85: risiko gagal HFNC tinggi — pertimbangkan intubasi" : "3,85–4,88: ulang penilaian 1–2 jam" });
		meter(out, clamp((rox - 2) / 6, 0, 1), [[0.31, "red"], [0.48, "amber"], [1, "green"]], "2 ← ROX → 8");
		const sf = VS.spo2 / VS.rox_f;
		kv(out, [["Rasio SpO₂/FiO₂", fmtN(sf, 0) + (VS.spo2 <= 97 ? (sf < 235 ? " (≈ P/F < 200)" : sf < 315 ? " (≈ P/F 200–300)" : "") : " (akurat bila SpO₂ ≤ 97%)")]]);
	};
	upd();
	bullets(card(el, { title: "Target saturasi", icon: "target" }), ["Umum: SpO₂ 92–96% (hindari > 96% berkepanjangan)", "PPOK/risiko hiperkapnia: 88–92%", "Henti jantung pasca-ROSC: 92–98%", "Keracunan CO, pneumotoraks kecil: O₂ aliran tinggi"]);
}

// ================================================================ TRANSFUSI & HEMATOLOGI
const TR = { hb: NaN, target: 10, plt: NaN, fib: NaN, child: false, kind: "prc" as "prc" | "wb" }; isianObjek("icu.transfusi", TR);
/** Bagian lanjutan transfusi (pembalikan antikoagulan & transfusi masif) dipakai halaman Transfusi 8. */
export function renderTransfusiLanjut(hub: HubView, el: HTMLElement, which: "antikoag" | "masif") { const s = shared(hub); if (which === "antikoag") reversal(el, s); else massive(el, s); }
export function renderTransfusi(hub: HubView, el: HTMLElement) {
	const s = shared(hub);
	pageHead(el, { icon: "droplet", title: "Transfusi & hematologi", sub: "Kebutuhan PRC, trombosit, FFP, kriopresipitat; kecocokan golongan darah; reaksi transfusi; pembalikan antikoagulan", color: "#dc2626" });
	tabs(el, [{ id: "dosis", label: "Kebutuhan komponen", icon: "calculator" }, { id: "abo", label: "Golongan darah", icon: "blend" }, { id: "reaksi", label: "Reaksi transfusi", icon: "siren" }, { id: "antikoag", label: "Pembalikan antikoagulan", icon: "shield" }, { id: "masif", label: "Transfusi masif", icon: "activity" }], uiT.tab, (id) => { uiT.tab = id; hub.renderPage(); });
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		if (uiT.tab === "dosis") trDose(hub, body, s, draw);
		else if (uiT.tab === "abo") abo(body);
		else if (uiT.tab === "reaksi") reaction(body);
		else if (uiT.tab === "antikoag") reversal(body, s);
		else massive(body, s);
	};
	draw();
}
function trDose(hub: HubView, el: HTMLElement, s: IS, draw: () => void) {
	const b = card(el, { title: "Pasien", icon: "user" });
	const r = b.createDiv("mp-k-row");
	num(r, "Berat badan", s.w, (v) => { if (v > 0) { s.w = v; save(hub); draw(); } }, { tetap: () => s.w, unit: "kg", w: "120px" });
	seg(r, [["d", "Dewasa"], ["a", "Anak"]], TR.child ? "a" : "d", (v) => { TR.child = v === "a"; draw(); }, "Pasien");
	const w = s.w;
	// PRC
	const p = card(el, { title: "Sel darah merah (PRC / WB)", icon: "droplet", tone: "red" });
	const r2 = p.createDiv("mp-k-row");
	num(r2, "Hb sekarang", TR.hb, (v) => { TR.hb = v; draw(); }, { unit: "g/dL", w: "120px" });
	num(r2, "Hb target", TR.target, (v) => { TR.target = v; draw(); }, { unit: "g/dL", w: "120px" });
	seg(r2, [["prc", "PRC"], ["wb", "Darah lengkap (WB)"]], TR.kind, (v) => { TR.kind = v; draw(); }, "Komponen");
	const dHb = Math.max(0, TR.target - TR.hb);
	const fac = TR.kind === "prc" ? 4 : 6;
	const vol = dHb * w * fac;
	const unitVol = TR.kind === "prc" ? 250 : 350;
	const g = grid(p, 160);
	result(g, { label: "Kebutuhan", value: fmtN(Math.round(vol / 10) * 10, 0), unit: "mL", sub: `ΔHb ${fmtN(dHb)} × BB ${fmtN(w)} × ${fac}`, tone: "red", big: true, icon: "droplet" });
	result(g, { label: "Perkiraan kantong", value: fmtN(vol / unitVol, 1), unit: "kantong", sub: `±${unitVol} mL/kantong (cek volume dari UTD)`, icon: "package" });
	result(g, { label: "Kecepatan", value: TR.child ? "≤ 5 mL/kg/jam" : "1 kantong / 2–4 jam", sub: TR.child ? `= ${fmtN(5 * w, 0)} mL/jam (selesai ≤ 4 jam/kantong)` : "15 menit pertama pelan (2 mL/menit), pantau reaksi", icon: "timer" });
	bullets(p, ["Ambang transfusi restriktif (AABB 2023): Hb < 7 g/dL pada pasien rawat inap stabil; < 8 pada penyakit jantung/operasi ortopedi/jantung.", "Satu kantong PRC menaikkan Hb ±1 g/dL pada dewasa 70 kg.", "Anak: 10–15 mL/kg PRC menaikkan Hb ±2–3 g/dL.", "Gagal jantung/anemia kronis berat: berikan pelan, pertimbangkan furosemid di antara kantong."]);
	// trombosit
	const t = card(el, { title: "Trombosit (TC)", icon: "dot", tone: "amber" });
	num(t, "Trombosit", TR.plt, (v) => { TR.plt = v; draw(); }, { unit: "×10³/µL", w: "160px" });
	const tc = TR.child ? `${fmtN(10 * w, 0)}–${fmtN(15 * w, 0)} mL (10–15 mL/kg)` : `${Math.max(4, Math.round(w / 10))} unit TC donor tunggal (1 unit/10 kg) atau 1 unit apheresis`;
	const gt = grid(t, 200);
	result(gt, { label: "Dosis", value: tc, icon: "package", tone: "amber" });
	if (!lengkap(TR.plt)) belumHasil(gt, "Indikasi?", "Isi jumlah trombosit"); else result(gt, { label: "Indikasi?", value: TR.plt < 10 ? "Ya — profilaksis" : TR.plt < 20 ? "Bila demam/sepsis/perdarahan ringan" : TR.plt < 50 ? "Bila perdarahan aktif / prosedur invasif" : TR.plt < 100 ? "Bedah saraf/mata, perdarahan SSP" : "Umumnya tidak", tone: TR.plt < 10 ? "red" : TR.plt < 50 ? "amber" : "green", icon: "help-circle" });
	note(t, "Satu unit TC donor tunggal menaikkan trombosit ±5.000–10.000/µL pada dewasa. DBD: transfusi trombosit profilaksis TIDAK dianjurkan tanpa perdarahan bermakna.");
	// FFP & cryo
	const f = card(el, { title: "Plasma (FFP) & kriopresipitat", icon: "flask-round" });
	num(f, "Fibrinogen", TR.fib, (v) => { TR.fib = v; draw(); }, { unit: "mg/dL", w: "150px" });
	const gf = grid(f, 200);
	result(gf, { label: "FFP", value: `${fmtN(10 * w, 0)}–${fmtN(15 * w, 0)}`, unit: "mL", sub: "10–15 mL/kg · indikasi: perdarahan + INR/aPTT > 1,5× normal, DIC, transfusi masif", icon: "flask-round" });
	result(gf, { label: "Kriopresipitat", value: `${Math.max(1, Math.round(w / 10))}`, unit: "unit", sub: `1 unit/10 kg · ${!lengkap(TR.fib) ? "Isi fibrinogen untuk menilai indikasinya" : TR.fib < 150 ? "Indikasi: fibrinogen < 150 mg/dL dengan perdarahan" : "Fibrinogen ≥ 150: umumnya tidak perlu"}`, tone: !lengkap(TR.fib) ? "slate" : TR.fib < 150 ? "amber" : "green", icon: "snowflake" });
}
function abo(el: HTMLElement) {
	const b = card(el, { title: "Kecocokan PRC (sel darah merah)", icon: "blend" });
	table(b, ["Resipien", "Boleh menerima PRC dari"], [["O", "O"], ["A", "A, O"], ["B", "B, O"], ["AB", "AB, A, B, O (resipien universal)"], ["Rh −", "Rh − (Rh + hanya darurat; hindari pada wanita usia subur)"], ["Rh +", "Rh + atau Rh −"]]);
	const p = card(el, { title: "Kecocokan plasma (FFP) — kebalikannya", icon: "flask-round" });
	table(p, ["Resipien", "Boleh menerima plasma dari"], [["O", "O, A, B, AB"], ["A", "A, AB"], ["B", "B, AB"], ["AB", "AB (donor plasma universal = AB)"]]);
	bullets(card(el, { title: "Keamanan", icon: "shield-check", tone: "green" }), ["Darurat sebelum crossmatch: PRC golongan O (Rh − untuk wanita usia subur), plasma AB.", "Verifikasi 2 orang di samping tempat tidur: identitas pasien, golongan, nomor kantong, kedaluwarsa.", "Hangatkan darah bila transfusi cepat/masif; jangan campur dengan cairan selain NaCl 0,9% (bukan RL/dekstrosa)."]);
}
function reaction(el: HTMLElement) {
	alertBox(el, "red", "Langkah pertama untuk SEMUA reaksi", ["HENTIKAN transfusi, pertahankan akses IV dengan NaCl 0,9% (selang baru).", "Periksa tanda vital, ABC; cocokkan ulang identitas pasien & label kantong.", "Laporkan ke bank darah/UTD; kirim kantong + set + sampel darah pasien (crossmatch ulang, DAT, DL, LDH, bilirubin) dan urin pertama."]);
	const rows: [string, string, string][] = [
		["Demam non-hemolitik", "Demam ≥ 1 °C naik, menggigil, tanpa hipotensi", "Parasetamol; boleh lanjut pelan setelah hemolisis disingkirkan"],
		["Alergi ringan", "Urtikaria/gatal saja", "Antihistamin (difenhidramin 25–50 mg IV / klorfeniramin); boleh lanjut pelan bila membaik"],
		["Anafilaksis", "Hipotensi, bronkospasme, angioedema", "Epinefrin 0,5 mg IM, cairan, O₂ — lihat algoritma Anafilaksis"],
		["Hemolitik akut (ABO)", "Demam, nyeri pinggang/dada, hipotensi, urin merah gelap, DIC", "Cairan kristaloid, pertahankan diuresis > 1 mL/kg/jam (furosemid bila perlu), atasi DIC, ICU"],
		["TACO (kelebihan cairan)", "Sesak, hipertensi, ronki, edema paru, BNP naik", "Posisi duduk, O₂, furosemid 20–40 mg IV, perlambat transfusi berikutnya"],
		["TRALI", "Hipoksemia akut < 6 jam, edema paru non-kardiogenik, sering hipotensi", "Suportif: O₂/ventilasi; diuretik tidak membantu; laporkan donor"],
		["Kontaminasi bakteri", "Demam tinggi, menggigil, syok septik", "Kultur darah pasien & kantong, antibiotik spektrum luas, resusitasi"],
	];
	table(card(el, { title: "Jenis reaksi & penanganan", icon: "siren" }), ["Jenis", "Tanda", "Tindakan"], rows);
}
const RV = { inr: NaN, bleed: false, hep: NaN, hepH: NaN, enox: NaN, enoxH: NaN }; isianObjek("icu.reversal", RV);
function reversal(el: HTMLElement, s: IS) {
	const w = card(el, { title: "Warfarin", icon: "pill" });
	const r = w.createDiv("mp-k-row");
	num(r, "INR", RV.inr, (v) => { RV.inr = v; rerW(); }, { w: "100px" });
	toggle(r, "Perdarahan mayor / mengancam nyawa", RV.bleed, (v) => { RV.bleed = v; rerW(); });
	const wo = w.createDiv();
	const rerW = () => {
		wo.empty();
		const i = RV.inr; if (!lengkap(i)) { belumHasil(wo, "Pembalikan warfarin", RV.bleed ? "Isi INR untuk dosis PCC. Perdarahan mengancam nyawa: hentikan warfarin, vitamin K 10 mg IV pelan, dan jangan menunggu bila INR belum ada" : "Isi INR"); return; }
		if (RV.bleed) {
			const pcc = i < 4 ? 25 : i <= 6 ? 35 : 50;
			alertBox(wo, "red", "Perdarahan mayor", [`Hentikan warfarin. Vitamin K 10 mg IV pelan (dalam 20–30 menit).`, `PCC 4-faktor ${pcc} U/kg = ${fmtN(pcc * s.w, 0)} unit (INR ${fmtN(i)}; maks berdasarkan 100 kg).`, `Bila PCC tidak tersedia: FFP 15 mL/kg = ${fmtN(15 * s.w, 0)} mL.`, "Cek INR 30 menit pasca PCC dan 6–12 jam kemudian."]);
		} else if (i > 10) alertBox(wo, "amber", "INR > 10 tanpa perdarahan", ["Tunda warfarin; vitamin K 2,5–5 mg oral.", "Cek INR 24 jam; lanjut warfarin dosis lebih rendah bila INR terapeutik."]);
		else if (i > 4.5) alertBox(wo, "amber", "INR 4,5–10 tanpa perdarahan", ["Tunda 1–2 dosis warfarin; vitamin K oral 1–2,5 mg bila risiko perdarahan tinggi.", "Cek INR ulang dalam 24–48 jam."]);
		else if (i > 3) alertBox(wo, "blue", "INR di atas target, < 4,5", ["Kurangi atau tunda 1 dosis, cek ulang INR."]);
		else alertBox(wo, "green", "INR dalam/di bawah target", ["Tidak perlu pembalikan."]);
	};
	rerW();
	const h = card(el, { title: "Heparin (UFH)", icon: "activity" });
	const r2 = h.createDiv("mp-k-row");
	num(r2, "Heparin diberikan", RV.hep, (v) => { RV.hep = v; rerH(); }, { unit: "unit", w: "140px", hint: "Infus: hitung dosis 2–3 jam terakhir" });
	num(r2, "Jam sejak dosis", RV.hepH, (v) => { RV.hepH = v; rerH(); }, { unit: "jam", w: "110px" });
	const ho = h.createDiv();
	const rerH = () => { ho.empty(); if (!lengkap(RV.hep, RV.hepH)) { belumHasil(ho, "Protamin sulfat", "Isi jumlah heparin dan jam sejak dosis"); return; } const f = RV.hepH <= 0.5 ? 1 : RV.hepH <= 2 ? 0.5 : 0.25; const p = Math.min(50, (RV.hep / 100) * f); result(ho, { label: "Protamin sulfat", value: fmtN(p, 0), unit: "mg IV", sub: `1 mg/100 U × faktor waktu ${f} (maks 50 mg), IV ≤ 5 mg/menit`, tone: "violet" }); };
	rerH();
	const e = card(el, { title: "Enoksaparin (LMWH)", icon: "syringe" });
	const r3 = e.createDiv("mp-k-row");
	num(r3, "Dosis enoksaparin terakhir", RV.enox, (v) => { RV.enox = v; rerE(); }, { unit: "mg", w: "160px" });
	num(r3, "Jam sejak dosis", RV.enoxH, (v) => { RV.enoxH = v; rerE(); }, { unit: "jam", w: "110px" });
	const eo = e.createDiv();
	const rerE = () => { eo.empty(); if (!lengkap(RV.enox, RV.enoxH)) { belumHasil(eo, "Protamin sulfat", "Isi dosis enoksaparin terakhir dan jam sejak dosis"); return; } const p = RV.enoxH <= 8 ? RV.enox : RV.enoxH <= 12 ? RV.enox * 0.5 : 0; result(eo, { label: "Protamin sulfat", value: p ? fmtN(Math.min(50, p), 0) : "Umumnya tidak perlu", unit: p ? "mg IV" : "", sub: RV.enoxH <= 8 ? "≤ 8 jam: 1 mg per 1 mg enoksaparin (maks 50 mg)" : RV.enoxH <= 12 ? "8–12 jam: 0,5 mg per 1 mg" : "> 12 jam: pertimbangkan bila perdarahan berlanjut", tone: "violet" }); note(eo, "Protamin hanya menetralkan ±60% aktivitas anti-Xa LMWH."); };
	rerE();
	table(card(el, { title: "Antikoagulan oral langsung (DOAC)", icon: "pill" }), ["Obat", "Pembalikan spesifik", "Bila tidak tersedia"], [["Dabigatran", "Idarusizumab 5 g IV", "Hemodialisis; PCC 50 U/kg"], ["Rivaroksaban / apiksaban / edoksaban", "Andeksanet alfa", "PCC 4-faktor 50 U/kg; arang aktif bila < 2–4 jam"], ["Fibrinolitik (alteplase/streptokinase)", "Kriopresipitat 10 unit, asam traneksamat 1 g IV", "FFP, trombosit bila perlu"]]);
}
function massive(el: HTMLElement, s: IS) {
	alertBox(el, "red", "Protokol transfusi masif (aktivasi)", ["Perdarahan berat: > 4 kantong PRC/jam, atau skor ABC ≥ 2 (trauma tembus, TD sistolik ≤ 90, nadi ≥ 120, FAST positif).", "Rasio komponen 1:1:1 (PRC : FFP : trombosit) atau sesuai ketersediaan.", "Asam traneksamat 1 g IV dalam 10 menit (≤ 3 jam sejak trauma), lalu 1 g dalam 8 jam.", "Kalsium glukonat 10% 30 mL (atau CaCl₂ 10 mL) tiap 4 kantong / bila Ca ion < 1,1.", "Cegah triad letal: hipotermia (hangatkan), asidosis, koagulopati.", "Target: Hb 7–9, trombosit > 50.000 (> 100.000 cedera otak), fibrinogen > 150–200, INR < 1,5."]);
	kv(el, [["Perkiraan volume darah", `${fmtN(70 * s.w, 0)} mL (70 mL/kg dewasa; anak 80 mL/kg)`], ["Kehilangan darah kelas III (30–40%)", `${fmtN(0.3 * 70 * s.w, 0)}–${fmtN(0.4 * 70 * s.w, 0)} mL`]]);
}
