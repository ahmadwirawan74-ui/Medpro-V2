/**
 * MedPro 3.7 — "Cairan, transfusi & nebulisasi": satu halaman bertab.
 * Jenis cairan (bandingkan, pilih menurut kondisi) · Hitung cairan · Obat drip · Pengenceran & kompatibilitas IV ·
 * Transfusi (komponen, prosedur, reaksi + kalkulator) · Nebulisasi (alat, obat & dosis, cara pakai bergambar).
 */
import { tombolAlat } from "./ct/dwi";
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { BLOOD, FGROUPS, FLUIDS, IVDIL, NEB_DANGER, NEB_DEV, NEB_DRUGS, NEB_STEPS, TX_REACT, TX_STEPS, type Fluid, type FluidGroup } from "./cairan-data";
import { renderCairan26 } from "./f-cairan";
import { renderInfus, renderTransfusi } from "./f-icu";
import { DEV_ART, NEB_ART } from "./illus";
import { isiN, fmtN, store } from "./kit";
import { copyText, med, openDrug } from "./medis";
import { DRUGS } from "./med-data";
import { tabHub } from "./tab-hub";

interface CS { grp: FluidGroup | "all"; q: string; open: string; cmp: string[]; cond: string; ivq: string; ivAlert: boolean; ivOpen: string; tx: string; nebDrug: string; nebStep: number; nebAll: boolean }
const cs = (hub: HubView) => store<CS>(hub, "cairan37", () => ({ grp: "all", q: "", open: "", cmp: [], cond: "", ivq: "", ivAlert: false, ivOpen: "", tx: "prc", nebDrug: "salbutamol", nebStep: 0, nebAll: false }));
const nrm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ");
const has = (id?: string) => !!id && DRUGS.some((d) => d.id === id);
const svg = (el: HTMLElement, code: string, cls = "mp-cx-art") => { const d = el.createDiv(cls); d.innerHTML = code; return d; };   // SVG buatan sendiri (statis, tanpa input pengguna)

export function renderCairanHub(hub: HubView, el: HTMLElement) {
	tabHub(hub, el, {
		key: "cairan37", title: "Cairan, transfusi & nebulisasi", icon: "droplets", color: "#0284c7",
		sub: "Jenis cairan infus & komposisinya, hitung kebutuhan, obat drip, pengenceran obat IV, komponen darah & reaksi transfusi, serta nebulisasi bergambar — dalam satu tempat.",
		tabs: [
			{ id: "jenis", emoji: "💧", label: "Jenis cairan", icon: "droplet", desc: "Kristaloid, dekstrosa, koloid", render: jenisTab },
			{ id: "hitung", emoji: "🧮", label: "Hitung cairan", icon: "calculator", desc: "Rumatan, dehidrasi, syok, DBD", render: renderCairan26 },
			{ id: "drip", emoji: "💉", label: "Obat drip", icon: "syringe", desc: "Vasopresor, insulin, MgSO₄", render: renderInfus },
			{ id: "iv", emoji: "🧪", label: "Pengenceran IV", icon: "flask-conical", desc: "Pelarut, kecepatan, tak boleh dicampur", render: ivTab },
			{ id: "transfusi", emoji: "🩸", label: "Transfusi", icon: "droplet", desc: "Komponen, prosedur, reaksi", render: txTab },
			{ id: "nebu", emoji: "🌬️", label: "Nebulisasi", icon: "wind", desc: "Alat, obat, cara pakai", render: nebTab },
		],
	});
}

// ------------------------------------------------------------------ jenis cairan
const PLASMA = { na: 140, k: 4, cl: 102, ca: 5, mg: 2, osm: 290 };
const CONDS: { id: string; name: string; emoji: string; ids: string[]; txt: string }[] = [
	{ id: "syok", name: "Syok hipovolemik / sepsis", emoji: "🚨", ids: ["rl", "ra", "rf", "ns"], txt: "Kristaloid seimbang atau NaCl 0,9%: dewasa 500–1000 mL, anak 10–20 mL/kg tiap 15–30 menit, nilai ulang setiap bolus. Perdarahan → darah sedini mungkin." },
	{ id: "kepala", name: "Cedera kepala / edema otak", emoji: "🧠", ids: ["ns", "rf", "ns3", "manitol"], txt: "Gunakan cairan isotonik penuh. Hindari D5 dan volume besar RL (hipotonik). TIK tinggi → NaCl 3% atau manitol." },
	{ id: "kad", name: "Ketoasidosis diabetik", emoji: "🍬", ids: ["ns", "d5ns"], txt: "NaCl 0,9% 1–1,5 L pada jam pertama, lalu sesuai status hidrasi. Saat GDS < 250 mg/dL ganti/tambah dekstrosa (D5½NS) sambil insulin & kalium tetap jalan." },
	{ id: "hipo", name: "Hipoglikemia", emoji: "⚡", ids: ["d40", "d10"], txt: "Dewasa D40 25–50 mL IV; anak D10 2 mL/kg. Lanjutkan D10/D5 & cari penyebab." },
	{ id: "lb", name: "Luka bakar", emoji: "🔥", ids: ["rl", "ra"], txt: "Parkland 4 mL × kgBB × %TBSA per 24 jam (½ dalam 8 jam pertama). Target urin 0,5 mL/kg/jam (anak 1 mL/kg/jam)." },
	{ id: "diare", name: "Diare dengan dehidrasi berat", emoji: "🚽", ids: ["rl", "ra"], txt: "Rencana C WHO, 100 mL/kg: bayi < 12 bulan 30 mL/kg dalam 1 jam lalu 70 mL/kg dalam 5 jam; ≥ 1 tahun 30 mL/kg dalam 30 menit lalu 70 mL/kg dalam 2½ jam." },
	{ id: "dbd", name: "DBD fase kritis", emoji: "🦟", ids: ["rl", "ra", "ns"], txt: "Kristaloid isotonik sesuai protokol (mulai 5–7 mL/kg/jam pada DBD tanpa syok); titrasi dengan Ht, nadi & diuresis. Koloid hanya pada syok berulang di RS." },
	{ id: "rumat", name: "Rumatan (tidak bisa makan-minum)", emoji: "🛏️", ids: ["kaen3a", "kaen3b", "kaen1b", "d5ns"], txt: "Holliday–Segar (4-2-1 mL/kg/jam). Pada anak pedoman terbaru menganjurkan cairan isotonik + dekstrosa untuk mencegah hiponatremia." },
	{ id: "hiponat", name: "Hiponatremia berat simtomatik", emoji: "🧂", ids: ["ns3"], txt: "NaCl 3% bolus 100–150 mL dalam 10–20 menit (maks 3×). Naikkan Na ≤ 8–10 mmol/L per 24 jam." },
	{ id: "hati", name: "Gagal hati / sirosis", emoji: "🫀", ids: ["ra", "alb"], txt: "Ringer asetat lebih disukai daripada laktat. Albumin untuk parasentesis besar, SBP, sindrom hepatorenal." },
];
function jenisTab(hub: HubView, el: HTMLElement) {
	const s = cs(hub); const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	// ---- pilih menurut kondisi
	el.createDiv({ cls: "mp-cx-sec", text: "🎯 Pilih cairan menurut kondisi" });
	const cw = el.createDiv("mp-cx-conds");
	for (const c of CONDS) { const b = cw.createEl("button", { cls: "mp-cx-cond" + (s.cond === c.id ? " is-on" : "") }); b.createSpan({ text: c.emoji }); b.createSpan({ text: c.name }); b.onclick = () => { s.cond = s.cond === c.id ? "" : c.id; re(); }; }
	const cond = CONDS.find((c) => c.id === s.cond);
	if (cond) {
		const box = el.createDiv("mp-cx-condbox");
		box.createDiv({ cls: "mp-cx-condt", text: `${cond.emoji} ${cond.name}` });
		box.createDiv({ cls: "mp-cx-condx", text: cond.txt });
		const r = box.createDiv("mp-cx-chips");
		for (const id of cond.ids) { const f = FLUIDS.find((x) => x.id === id)!; const b = r.createEl("button", { cls: "mp-cx-chip is-on", text: f.name }); b.onclick = () => { s.open = id; re(); window.setTimeout(() => el.querySelector(`[data-f="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); }; }
	}
	// ---- filter
	el.createDiv({ cls: "mp-cx-sec", text: "💧 Semua cairan" });
	const q = el.createEl("input", { cls: "mp-cx-q", attr: { type: "search", placeholder: "Cari cairan / kegunaan… (RL, hipoglikemia, albumin)" } });
	q.value = s.q;
	const fr = el.createDiv("mp-cx-chips");
	const gchip = (id: FluidGroup | "all", name: string, col: string) => { const b = fr.createEl("button", { cls: "mp-cx-chip" + (s.grp === id ? " is-on" : ""), text: name }); b.style.setProperty("--fc", col); b.onclick = () => { s.grp = id; re(); }; };
	gchip("all", "Semua", "#0284c7"); for (const g of FGROUPS) gchip(g.id, g.name, g.color);
	const list = el.createDiv("mp-cx-fluids");
	const draw = () => {
		list.empty();
		const qq = nrm(s.q).trim();
		const fs = FLUIDS.filter((f) => (s.grp === "all" || f.g === s.grp) && (!qq || nrm(`${f.name} ${f.alias ?? ""} ${f.ind.join(" ")}`).includes(qq)));
		for (const f of fs) fluidCard(hub, list, f, s, re);
		if (!fs.length) list.createDiv({ cls: "mp-cx-empty", text: "Tidak ada cairan yang cocok." });
	};
	q.oninput = () => { s.q = q.value; draw(); };
	draw();
	// ---- bandingkan
	const cmp = s.cmp.map((id) => FLUIDS.find((f) => f.id === id)).filter((x): x is Fluid => !!x);
	const cb = el.createDiv("mp-cx-cmp");
	if (cmp.length < 2) { cb.createDiv({ cls: "mp-cx-cmph", text: `⚖️ Bandingkan cairan — centang ${cmp.length ? "1 lagi" : "2–4 cairan"} di kartu` }); return; }
	const h = cb.createDiv("mp-cx-cmph"); h.createSpan({ text: `⚖️ Perbandingan ${cmp.length} cairan` }); const x = h.createEl("button", { cls: "mp-cx-clr", text: "Kosongkan" }); x.onclick = () => { s.cmp = []; re(); };
	const tb = cb.createEl("table", { cls: "mp-cx-table" });
	const tr0 = tb.createEl("tr"); tr0.createEl("th", { text: "" }); for (const f of cmp) tr0.createEl("th", { text: f.name }); tr0.createEl("th", { cls: "is-ref", text: "Plasma" });
	const row = (lab: string, get: (f: Fluid) => string, ref = "") => { const tr = tb.createEl("tr"); tr.createEl("td", { cls: "mp-cx-tl", text: lab }); for (const f of cmp) tr.createEl("td", { text: get(f) }); tr.createEl("td", { cls: "is-ref", text: ref }); };
	const n = (v?: number) => (v === undefined ? "–" : fmtN(v, v % 1 ? 1 : 0));
	row("Na⁺ (mmol/L)", (f) => n(f.comp.na), "135–145"); row("K⁺", (f) => n(f.comp.k), "3,5–5"); row("Cl⁻", (f) => n(f.comp.cl), "98–106"); row("Ca²⁺ (mEq/L)", (f) => n(f.comp.ca), "4,5–5"); row("Mg²⁺", (f) => n(f.comp.mg), "1,5–2");
	row("Penyangga", (f) => f.comp.buf ?? "–", "HCO₃ 24"); row("Glukosa (g/L)", (f) => n(f.comp.glu), "0,7–1"); row("Kalori (kkal/L)", (f) => n(f.comp.kcal), "–"); row("Osmolaritas", (f) => n(f.comp.osm), "285–295");
	row("Tonisitas di tubuh", (f) => ({ iso: "isotonik", hipo: "hipotonik", hiper: "hipertonik" })[f.tone], "–");
}
function fluidCard(hub: HubView, list: HTMLElement, f: Fluid, s: CS, re: () => void) {
	const g = FGROUPS.find((x) => x.id === f.g)!;
	const open = s.open === f.id;
	const c = list.createDiv("mp-cx-fl" + (open ? " is-open" : "")); c.dataset.f = f.id; c.style.setProperty("--fc", g.color);
	const h = c.createDiv("mp-cx-flh");
	const t = h.createDiv("mp-cx-flt"); t.createDiv({ cls: "mp-cx-fln", text: f.name }); t.createDiv({ cls: "mp-cx-fla", text: `${g.name}${f.alias ? " · " + f.alias : ""}` });
	h.createSpan({ cls: "mp-cx-tone is-" + f.tone, text: f.tone === "iso" ? "isotonik" : f.tone === "hipo" ? "hipotonik" : "hipertonik" });
	const ck = h.createEl("label", { cls: "mp-cx-ck" }); const ci = ck.createEl("input", { attr: { type: "checkbox", "aria-label": `Bandingkan ${f.name}` } }); ci.checked = s.cmp.includes(f.id); ck.createSpan({ text: "⚖️" });
	ck.onclick = (e) => e.stopPropagation();
	ci.onchange = () => { s.cmp = ci.checked ? [...s.cmp, f.id].slice(-4) : s.cmp.filter((x) => x !== f.id); re(); };
	// bilah komposisi
	const bars = c.createDiv("mp-cx-bars");
	const bar = (lab: string, v: number | undefined, max: number, col: string, ref?: number) => { if (v === undefined) return; const b = bars.createDiv("mp-cx-bar"); b.createSpan({ cls: "mp-cx-bl", text: lab }); const tr = b.createDiv("mp-cx-bt"); const fi = tr.createDiv("mp-cx-bf"); fi.style.width = `${Math.min(100, (v / max) * 100)}%`; fi.style.background = col; if (ref) { const m = tr.createDiv("mp-cx-bm"); m.style.left = `${Math.min(100, (ref / max) * 100)}%`; } b.createSpan({ cls: "mp-cx-bv", text: fmtN(v, v % 1 ? 1 : 0) }); };
	bar("Na", f.comp.na, 520, "#0284c7", PLASMA.na); bar("Cl", f.comp.cl, 520, "#16a34a", PLASMA.cl); bar("K", f.comp.k, 25, "#a855f7", PLASMA.k); bar("Glu g/L", f.comp.glu, 400, "#f59e0b"); bar("Osm", f.comp.osm, 2300, "#dc2626", PLASMA.osm);
	c.onclick = () => { s.open = open ? "" : f.id; re(); };
	if (!open) { c.createDiv({ cls: "mp-cx-more", text: `${f.ind[0]} · ketuk untuk detail ▾` }); return; }
	const d = c.createDiv("mp-cx-det"); d.onclick = (e) => e.stopPropagation();
	const sec = (t: string, items: string[], cls = "") => { if (!items.length) return; const w = d.createDiv("mp-cx-ds " + cls); w.createDiv({ cls: "mp-cx-dt", text: t }); const ul = w.createEl("ul"); for (const i of items) ul.createEl("li", { text: i }); };
	sec("✅ Indikasi", f.ind, "is-ok"); sec("⛔ Kontraindikasi / hindari", f.ci, "is-no"); sec("⚠️ Perhatian", f.care, "is-warn");
	if (f.dose) d.createDiv({ cls: "mp-cx-dose", text: `💉 ${f.dose}` });
	if (f.pearl) d.createDiv({ cls: "mp-cx-pearl", text: `💡 ${f.pearl}` });
	d.createDiv({ cls: "mp-cx-g", text: `ℹ️ ${FGROUPS.find((x) => x.id === f.g)!.note}` });
}

// ------------------------------------------------------------------ pengenceran IV
function ivTab(hub: HubView, el: HTMLElement) {
	const s = cs(hub); const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	const top = el.createDiv("mp-cx-ivtop");
	const q = top.createEl("input", { cls: "mp-cx-q", attr: { type: "search", placeholder: "Cari obat IV… (seftriakson, fenitoin, KCl)" } }); q.value = s.ivq;
	const ab = top.createEl("button", { cls: "mp-cx-chip" + (s.ivAlert ? " is-on" : ""), text: "⚠️ High-alert saja" }); ab.style.setProperty("--fc", "#dc2626"); ab.onclick = () => { s.ivAlert = !s.ivAlert; re(); };
	el.createDiv({ cls: "mp-cx-hint", text: "Prinsip: satu obat satu jalur bila ragu · bilas NaCl 0,9% di antara obat · jangan campur obat ke kantong darah · cek label & kartu kompatibilitas RS." });
	const list = el.createDiv("mp-cx-ivlist");
	const draw = () => {
		list.empty(); const qq = nrm(s.ivq).trim();
		const xs = IVDIL.filter((x) => (!s.ivAlert || x.alert) && (!qq || nrm(`${x.name} ${x.dil} ${x.note}`).includes(qq)));
		for (const x of xs) {
			const open = s.ivOpen === x.id;
			const c = list.createDiv("mp-cx-iv" + (open ? " is-open" : "") + (x.alert ? " is-alert" : ""));
			const h = c.createDiv("mp-cx-ivh"); h.createSpan({ cls: "mp-cx-ivn", text: x.name }); if (x.alert) h.createSpan({ cls: "mp-cx-ha", text: "HIGH-ALERT" });
			h.createSpan({ cls: "mp-cx-ivok", text: x.ok.slice(0, 2).join(" · ") });
			h.onclick = () => { s.ivOpen = open ? "" : x.id; re(); };
			if (!open) continue;
			const g = c.createDiv("mp-cx-ivg");
			const kv = (k: string, v: string) => { const r = g.createDiv("mp-cx-kv"); r.createDiv({ cls: "mp-cx-k", text: k }); r.createDiv({ cls: "mp-cx-v", text: v }); };
			kv("🧪 Pengenceran", x.dil); kv("⏱️ Kecepatan", x.rate);
			const ok = c.createDiv("mp-cx-chips"); ok.createSpan({ cls: "mp-cx-cl", text: "Boleh:" }); for (const o of x.ok) ok.createSpan({ cls: "mp-cx-okc", text: "✓ " + o });
			const no = c.createDiv("mp-cx-chips"); no.createSpan({ cls: "mp-cx-cl", text: "Jangan:" }); for (const o of x.no) no.createSpan({ cls: "mp-cx-noc", text: "✕ " + o });
			c.createDiv({ cls: "mp-cx-pearl", text: `💡 ${x.note}` });
			if (has(x.drug)) { const b = c.createEl("button", { cls: "mp-cx-link", text: "Buka halaman obat →" }); b.onclick = () => openDrug(hub, x.drug!); }
		}
		if (!xs.length) list.createDiv({ cls: "mp-cx-empty", text: "Tidak ditemukan." });
	};
	q.oninput = () => { s.ivq = q.value; draw(); };
	draw();
}

// ------------------------------------------------------------------ transfusi
function txTab(hub: HubView, el: HTMLElement) {
	const s = cs(hub); const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	const pt = med(hub.plugin).pt;
	el.createDiv({ cls: "mp-cx-sec", text: "🩸 Komponen darah" });
	const tw = el.createDiv("mp-cx-bloods");
	for (const b of BLOOD) { const x = tw.createEl("button", { cls: "mp-cx-blood" + (s.tx === b.id ? " is-on" : "") }); x.style.setProperty("--bc", b.color); x.createSpan({ cls: "mp-cx-be", text: b.emoji }); x.createSpan({ cls: "mp-cx-bn", text: b.name.split(" (")[0] }); x.onclick = () => { s.tx = b.id; re(); }; }
	const b = BLOOD.find((x) => x.id === s.tx) ?? BLOOD[1];
	const card = el.createDiv("mp-cx-bcard"); card.style.setProperty("--bc", b.color);
	card.createDiv({ cls: "mp-cx-bt2", text: `${b.emoji} ${b.name}` });
	const meta = card.createDiv("mp-cx-bmeta"); meta.createSpan({ text: `📦 ${b.vol}` }); meta.createSpan({ text: `🌡️ ${b.store}` });
	const g = card.createDiv("mp-cx-bgrid");
	const col = (t: string, items: string[]) => { const w = g.createDiv("mp-cx-ds"); w.createDiv({ cls: "mp-cx-dt", text: t }); const ul = w.createEl("ul"); for (const i of items) ul.createEl("li", { text: i }); };
	col("✅ Indikasi", b.ind); col("⚠️ Perhatian", b.care);
	card.createDiv({ cls: "mp-cx-dose", text: `💉 ${b.dose}` }); card.createDiv({ cls: "mp-cx-pearl", text: `📈 ${b.rise}` });
	// kalkulator cepat
	const calc = card.createDiv("mp-cx-calc");
	const w = pt.w || 60;
	if (b.id === "prc" || b.id === "wb" || b.id === "we") {
		const st = store<{ hb: number; tg: number }>(hub, "cx37hb", () => ({ hb: 6, tg: 10 }));
		const row = calc.createDiv("mp-cx-crow");
		const inp = (lab: string, v: number, on: (n: number) => void) => { const f = row.createDiv("mp-cx-cf"); f.createDiv({ cls: "mp-cx-k", text: lab }); const i = f.createEl("input", { cls: "mp-cx-cin", attr: { inputmode: "decimal" } }); i.value = isiN(v, 1); i.oninput = () => { const n2 = parseFloat(i.value.replace(",", ".")); if (isFinite(n2)) { on(n2); out(); } }; };
		inp("BB (kg)", w, (n2) => { pt.w = n2; pt.wAuto = false; hub.plugin.requestSave(); }); inp("Hb sekarang", st.hb, (n2) => (st.hb = n2)); inp("Hb target", st.tg, (n2) => (st.tg = n2));
		const o = calc.createDiv("mp-cx-cout");
		const out = () => { o.empty(); const d = Math.max(0, st.tg - st.hb); const ml = d * pt.w * 4; const big = o.createDiv("mp-cx-cbig"); big.setText(`${fmtN(ml, 0)} mL`); o.createDiv({ cls: "mp-cx-csub", text: `ΔHb ${fmtN(d, 1)} × ${fmtN(pt.w, 1)} kg × 4${pt.w >= 40 ? ` ≈ ${Math.max(1, Math.round(d))} unit PRC (dewasa: 1 unit ↑ Hb ± 1 g/dL)` : " (anak: 10–15 mL/kg per kali, maks ± 20 mL/kg)"}` }); };
		out();
	} else {
		const o = calc.createDiv("mp-cx-cout");
		const txt = b.id === "tc" ? (pt.w >= 40 ? "4–6 unit donor (± 1 unit/10 kg) atau 1 unit apheresis" : `${fmtN(pt.w * 5, 0)}–${fmtN(pt.w * 10, 0)} mL (5–10 mL/kg)`) : b.id === "ffp" ? `${fmtN(pt.w * 10, 0)}–${fmtN(pt.w * 15, 0)} mL (10–15 mL/kg)` : `${Math.max(1, Math.round(pt.w / 10))} unit (1 unit/10 kg)`;
		o.createDiv({ cls: "mp-cx-cbig", text: txt }); o.createDiv({ cls: "mp-cx-csub", text: `Untuk BB ${fmtN(pt.w, 1)} kg (data pasien di halaman Dosis)` });
	}
	// prosedur
	el.createDiv({ cls: "mp-cx-sec", text: "📋 Langkah transfusi yang aman" });
	const ps = el.createDiv("mp-cx-steps");
	TX_STEPS.forEach(([t, d], i) => { const r = ps.createDiv("mp-cx-step"); r.createDiv({ cls: "mp-cx-sn", text: String(i + 1) }); const x = r.createDiv(); x.createDiv({ cls: "mp-cx-st", text: t }); x.createDiv({ cls: "mp-cx-sd", text: d }); });
	el.createDiv({ cls: "mp-cx-sec", text: "🚨 Reaksi transfusi — kenali & tangani" });
	const rl = el.createDiv("mp-cx-reacts");
	for (const r of TX_REACT) { const d = rl.createEl("details", { cls: "mp-cx-react is-" + r.tone }); const sm = d.createEl("summary"); sm.createSpan({ cls: "mp-cx-rn", text: r.name }); sm.createSpan({ cls: "mp-cx-rw", text: r.when }); d.createDiv({ cls: "mp-cx-rs", text: `Tanda: ${r.sign}` }); d.createDiv({ cls: "mp-cx-ra", text: `Tindakan: ${r.act}` }); }
	const sec = el.createDiv({ cls: "mp-cx-sec", text: "🧮 Kalkulator transfusi lengkap" }); tombolAlat(hub, sec, "mtransfusi", "Kecocokan, pelaksanaan & pemantauan", "clipboard-check").addClass("is-sm", "mp-cx-alat");
	const box = el.createDiv("mp-cx-embed"); renderTransfusi(hub, box); box.querySelector(":scope > .mp-k-head")?.remove();
}

// ------------------------------------------------------------------ nebulisasi
function nebTab(hub: HubView, el: HTMLElement) {
	const s = cs(hub); const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	const pt = med(hub.plugin).pt;
	// alat
	el.createDiv({ cls: "mp-cx-sec", text: "🌬️ Jenis nebulizer" });
	const dv = el.createDiv("mp-cx-devs");
	for (const d of NEB_DEV) {
		const c = dv.createDiv("mp-cx-dev"); svg(c, DEV_ART[d.id]);
		c.createDiv({ cls: "mp-cx-devn", text: d.name }); c.createDiv({ cls: "mp-cx-devh", text: d.how });
		const pc = c.createDiv("mp-cx-pc"); for (const p of d.pros) pc.createDiv({ cls: "mp-cx-pro", text: "＋ " + p }); for (const p of d.cons) pc.createDiv({ cls: "mp-cx-con", text: "－ " + p });
		c.createDiv({ cls: "mp-cx-fit", text: `Cocok: ${d.fit}` });
	}
	const mv = el.createDiv("mp-cx-maskvs"); svg(mv, DEV_ART.maskvs);
	const mt = mv.createDiv(); mt.createDiv({ cls: "mp-cx-devn", text: "Masker atau mouthpiece?" }); mt.createDiv({ cls: "mp-cx-devh", text: "Masker untuk anak < 5 tahun & pasien sesak berat. Mouthpiece (≥ 5–6 tahun) mengantar lebih banyak obat ke paru dan mencegah ipratropium/steroid mengenai mata & kulit wajah. Hindari cara “blow-by” (kabut hanya diarahkan ke wajah)." });
	// obat + dosis
	el.createDiv({ cls: "mp-cx-sec", text: "💊 Obat nebulisasi & dosis otomatis" });
	const ch = el.createDiv("mp-cx-chips");
	for (const d of NEB_DRUGS) { const b = ch.createEl("button", { cls: "mp-cx-chip" + (s.nebDrug === d.id ? " is-on" : ""), text: d.name }); b.style.setProperty("--fc", d.color); b.onclick = () => { s.nebDrug = d.id; re(); }; }
	const d = NEB_DRUGS.find((x) => x.id === s.nebDrug) ?? NEB_DRUGS[0];
	const dc = el.createDiv("mp-cx-nd"); dc.style.setProperty("--fc", d.color);
	const dh = dc.createDiv("mp-cx-ndh"); const dt = dh.createDiv(); dt.createDiv({ cls: "mp-cx-ndn", text: d.name }); dt.createDiv({ cls: "mp-cx-nds", text: `${d.cls} · ${d.prep}` });
	if (has(d.drug)) { const b = dh.createEl("button", { cls: "mp-cx-link", text: "Halaman obat →" }); b.onclick = () => openDrug(hub, d.drug!); }
	dc.createDiv({ cls: "mp-cx-ndu", text: `🎯 ${d.use}` });
	// kalkulator
	if (d.calc) {
		const k = dc.createDiv("mp-cx-nc");
		const ped = pt.type === "anak";
		const tg = k.createDiv("mp-cx-seg"); for (const [v, l] of [["anak", "🧒 Anak"], ["dewasa", "🧑 Dewasa"]] as const) { const b = tg.createEl("button", { cls: "mp-cx-segb" + (pt.type === v ? " is-on" : ""), text: l }); b.onclick = () => { pt.type = v; if (v === "dewasa" && pt.w < 30) pt.w = 60; hub.plugin.requestSave(); re(); }; }
		const f = k.createDiv("mp-cx-cf"); f.createDiv({ cls: "mp-cx-k", text: "BB pasien (kg)" }); const i = f.createEl("input", { cls: "mp-cx-cin", attr: { inputmode: "decimal" } }); i.value = isiN(pt.w, 1);
		const o = k.createDiv("mp-cx-cout");
		const out = () => {
			o.empty(); const c = d.calc!;
			const dose = !ped ? c.adult : c.mgkg ? Math.min(c.max, Math.max(c.min, c.mgkg * pt.w)) : (c.child ?? c.min);
			const ml = c.unit === "mL" ? dose : dose / c.conc;
			const ns = Math.max(0, 3.5 - ml);
			o.createDiv({ cls: "mp-cx-cbig", text: c.unit === "mL" ? `${fmtN(ml, 1)} mL` : `${fmtN(dose, 2)} mg = ${fmtN(ml, 2)} mL` });
			o.createDiv({ cls: "mp-cx-csub", text: `${ped ? "Anak" : "Dewasa"} ${fmtN(pt.w, 1)} kg${ped && c.mgkg ? ` · ${c.mgkg} ${c.unit}/kg (min ${c.min}, maks ${c.max})` : !ped ? " · dosis dewasa" : ""}${ns > 0.2 && d.id !== "epinefrin" ? ` · tambah NaCl 0,9% ± ${fmtN(ns, 1)} mL → total 3–4 mL` : d.id === "epinefrin" ? " · tanpa pengenceran" : ""}` });
		};
		i.oninput = () => { const n2 = parseFloat(i.value.replace(",", ".")); if (isFinite(n2) && n2 > 0) { pt.w = n2; pt.wAuto = false; hub.plugin.requestSave(); out(); } };
		out();
	}
	const dg = dc.createDiv("mp-cx-ndg");
	const kv = (k2: string, v: string) => { const r = dg.createDiv("mp-cx-kv"); r.createDiv({ cls: "mp-cx-k", text: k2 }); r.createDiv({ cls: "mp-cx-v", text: v }); };
	kv("🧑 Dewasa", d.adult); kv("🧒 Anak", d.child); kv("⚠️ Efek samping", d.se);
	dc.createDiv({ cls: "mp-cx-pearl", text: `💡 ${d.note}` });
	el.createDiv({ cls: "mp-cx-hint", text: "Jangan menebulisasi sediaan injeksi yang tidak ditujukan untuk inhalasi (mis. ambroksol/deksametason injeksi) kecuali protokol RS — bahan tambahannya dapat memicu bronkospasme." });
	// cara pakai bergambar
	const sh = el.createDiv("mp-cx-sec"); sh.setText("📸 Cara pakai nebulizer (bergambar)");
	const mode = sh.createEl("button", { cls: "mp-cx-clr", text: s.nebAll ? "Satu per satu" : "Lihat semua langkah" }); mode.onclick = () => { s.nebAll = !s.nebAll; re(); };
	if (s.nebAll) {
		const gw = el.createDiv("mp-cx-stepsg");
		NEB_STEPS.forEach((st, i) => { const c = gw.createDiv("mp-cx-sg"); svg(c, NEB_ART[st.art]); c.createDiv({ cls: "mp-cx-sgt", text: `${i + 1}. ${st.t}` }); c.createDiv({ cls: "mp-cx-sd", text: st.d }); });
	} else {
		const i = Math.min(s.nebStep, NEB_STEPS.length - 1); const st = NEB_STEPS[i];
		const pl = el.createDiv("mp-cx-player");
		const dots = pl.createDiv("mp-cx-dots"); NEB_STEPS.forEach((_, k) => { const b = dots.createEl("button", { cls: "mp-cx-dot" + (k === i ? " is-on" : k < i ? " is-done" : ""), attr: { "aria-label": `Langkah ${k + 1}` } }); b.onclick = () => { s.nebStep = k; re(); }; });
		svg(pl, NEB_ART[st.art], "mp-cx-art is-big");
		pl.createDiv({ cls: "mp-cx-pt", text: `Langkah ${i + 1} dari ${NEB_STEPS.length} · ${st.t}` });
		pl.createDiv({ cls: "mp-cx-pd", text: st.d });
		const nav = pl.createDiv("mp-cx-pnav");
		const pv = nav.createEl("button", { cls: "mp-cx-pb", text: "← Sebelumnya" }); pv.disabled = i === 0; pv.onclick = () => { s.nebStep = i - 1; re(); };
		const nx = nav.createEl("button", { cls: "mp-cx-pb is-main", text: i === NEB_STEPS.length - 1 ? "Ulangi dari awal ↺" : "Berikutnya →" }); nx.onclick = () => { s.nebStep = i === NEB_STEPS.length - 1 ? 0 : i + 1; re(); };
	}
	const dz = el.createDiv("mp-cx-danger"); dz.createDiv({ cls: "mp-cx-dt", text: "🚑 Segera ke IGD bila:" }); const ul = dz.createEl("ul"); for (const x of NEB_DANGER) ul.createEl("li", { text: x });
	const act = el.createDiv("mp-cx-acts");
	const txt = () => `Cara memakai nebulizer di rumah\n${NEB_STEPS.map((x, k) => `${k + 1}. ${x.t}: ${x.d}`).join("\n")}\n\nSegera ke IGD bila:\n${NEB_DANGER.map((x) => "- " + x).join("\n")}`;
	const b1 = act.createEl("button", { cls: "mp-cx-pb is-main", text: "📋 Salin edukasi" }); b1.onclick = () => copyText(txt(), "Edukasi nebulisasi disalin");
	const b2 = act.createEl("button", { cls: "mp-cx-pb", text: "💬 Kirim WhatsApp" }); b2.onclick = () => { window.open(`https://wa.me/?text=${encodeURIComponent(txt())}`); new Notice("Membuka WhatsApp…"); };
}
