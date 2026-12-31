/**
 * MedPro 4.0 — Konversi kortikosteroid & jadwal tapering.
 * Ekuivalensi anti-inflamasi (glukokortikoid) sistemik: hidrokortison 20 mg = kortison 25 = prednison/prednisolon 5 =
 * metilprednisolon/triamsinolon 4 = deksametason 0,75 = betametason 0,6–0,75 mg (BNF 88; Lexicomp; Liu et al. Allergy
 * Asthma Clin Immunol 2013). Tapering mengikuti prinsip umum (pengurangan bertahap; makin kecil saat mendekati dosis
 * fisiologis ± 5–7,5 mg prednison/hari) — sesuaikan dengan penyakit dasar & respons pasien.
 */
import type { HubView } from "./hub-view";
import { isoDay, copy, pageHead, pdfBuild, pdfSave, store } from "./kit";

interface St { id: string; name: string; eq: number; gc: number; mc: number; dur: string; t12: string; tabs: number[] }
export const STEROIDS: St[] = [
	{ id: "hc", name: "Hidrokortison", eq: 20, gc: 1, mc: 1, dur: "Singkat (8–12 jam)", t12: "8–12 jam", tabs: [10, 20] },
	{ id: "kort", name: "Kortison asetat", eq: 25, gc: 0.8, mc: 0.8, dur: "Singkat (8–12 jam)", t12: "8–12 jam", tabs: [25] },
	{ id: "pred", name: "Prednison", eq: 5, gc: 4, mc: 0.8, dur: "Sedang (12–36 jam)", t12: "12–36 jam", tabs: [5] },
	{ id: "predl", name: "Prednisolon", eq: 5, gc: 4, mc: 0.8, dur: "Sedang (12–36 jam)", t12: "12–36 jam", tabs: [5] },
	{ id: "mp", name: "Metilprednisolon", eq: 4, gc: 5, mc: 0.5, dur: "Sedang (12–36 jam)", t12: "12–36 jam", tabs: [4, 8, 16] },
	{ id: "tri", name: "Triamsinolon", eq: 4, gc: 5, mc: 0, dur: "Sedang (12–36 jam)", t12: "12–36 jam", tabs: [4] },
	{ id: "dex", name: "Deksametason", eq: 0.75, gc: 25, mc: 0, dur: "Panjang (36–72 jam)", t12: "36–72 jam", tabs: [0.5, 0.75] },
	{ id: "beta", name: "Betametason", eq: 0.6, gc: 30, mc: 0, dur: "Panjang (36–72 jam)", t12: "36–72 jam", tabs: [0.5] },
];
interface TS { from: string; dose: number; to: string; start: number; step: number; every: number; low: number; lowStep: number; tab: number; startDate: string; name: string }
const ts = (hub: HubView) => store<TS>(hub, "steroid", () => ({ from: "mp", dose: 16, to: "pred", start: 40, step: 10, every: 5, low: 10, lowStep: 2.5, tab: 5, startDate: isoDay(), name: "" }));
const f = (n: number, d = 2) => n.toLocaleString("id-ID", { maximumFractionDigits: d });
const frac = (x: number) => { const w = Math.floor(x + 1e-9); const r = Math.round((x - w) * 4); const fr = ["", "¼", "½", "¾"][r % 4]; const ww = r === 4 ? w + 1 : w; return `${ww || !fr ? ww : ""}${fr ? (ww ? " " : "") + fr : ""}` || "0"; };

export function renderSteroid(hub: HubView, el: HTMLElement) {
	const s = ts(hub);
	pageHead(el, { icon: "pill", title: "Konversi steroid & tapering", sub: "Dosis setara antarkortikosteroid, potensi gluko/mineralokortikoid, dan jadwal turun dosis siap cetak atau kirim WA.", color: "#d97706" });
	el.addClass("mp-st");
	const sv = () => hub.plugin.requestSave();
	// ---- konversi
	const c1 = el.createDiv("mp-st-card");
	c1.createDiv({ cls: "mp-st-h", text: "🔁 Konversi dosis setara" });
	const r = c1.createDiv("mp-st-row");
	const sel = r.createEl("select"); for (const x of STEROIDS) { const o = sel.createEl("option", { text: x.name, value: x.id }); if (x.id === s.from) o.selected = true; }
	const di = r.createEl("input", { type: "number", attr: { step: "0.25", min: "0", inputmode: "decimal" } }); di.value = String(s.dose);
	r.createSpan({ cls: "mp-st-u", text: "mg/hari" });
	const out = c1.createDiv("mp-st-grid");
	const draw = () => {
		out.empty();
		const src = STEROIDS.find((x) => x.id === s.from)!; const pe = (s.dose / src.eq) * 5;
		for (const x of STEROIDS) {
			const v = (pe / 5) * x.eq;
			const c = out.createDiv("mp-st-eq" + (x.id === s.from ? " is-src" : ""));
			c.createDiv({ cls: "mp-st-en", text: x.name });
			c.createDiv({ cls: "mp-st-ev", text: `${f(v)} mg` });
			c.createDiv({ cls: "mp-st-es", text: `${x.dur} · mineralokortikoid ${x.mc ? f(x.mc, 1) + "×" : "—"}` });
		}
		const phys = pe <= 7.5;
		note.setText(pe > 7.5 ? `Setara prednison ${f(pe, 1)} mg/hari — di atas dosis fisiologis (± 5–7,5 mg/hari). Pemakaian > 3 minggu → supresi aksis HPA: turunkan bertahap, jangan berhenti mendadak.` : `Setara prednison ${f(pe, 1)} mg/hari — sekitar dosis fisiologis.`);
		note.toggleClass("is-warn", !phys);
	};
	const note = c1.createDiv("mp-st-note");
	sel.onchange = () => { s.from = sel.value; sv(); draw(); };
	di.oninput = () => { const v = parseFloat(di.value); if (v >= 0) { s.dose = v; sv(); draw(); } };
	draw();
	// ---- potensi tabel
	const c2 = el.createDiv("mp-st-card");
	c2.createDiv({ cls: "mp-st-h", text: "📊 Potensi relatif" });
	const tb = c2.createEl("table", { cls: "mp-st-tbl" });
	const hr = tb.createEl("tr"); for (const h of ["Obat", "Dosis setara", "Glukokortikoid", "Mineralokortikoid", "Lama kerja"]) hr.createEl("th", { text: h });
	for (const x of STEROIDS) { const tr = tb.createEl("tr"); [x.name, `${f(x.eq)} mg`, `${f(x.gc, 1)}×`, x.mc ? `${f(x.mc, 1)}×` : "—", x.dur].forEach((t) => tr.createEl("td", { text: t })); }
	c2.createDiv({ cls: "mp-st-mut", text: "Ekuivalensi untuk efek anti-inflamasi; tidak berlaku untuk efek mineralokortikoid (pakai fludrokortison bila perlu). Pemberian topikal/inhalasi tidak setara dosis sistemik." });
	// ---- tapering
	const c3 = el.createDiv("mp-st-card");
	c3.createDiv({ cls: "mp-st-h", text: "📉 Jadwal turun dosis (tapering)" });
	const g = c3.createDiv("mp-st-form");
	const fld = (l: string, v: string | number, on: (x: string) => unknown, type = "number", w = "") => { const d = g.createDiv("mp-st-f" + (w ? " " + w : "")); d.createEl("label", { text: l }); const i = d.createEl("input", { type, attr: { step: "0.25", inputmode: type === "number" ? "decimal" : "text" } }); i.value = String(v); i.onchange = () => { const r = on(i.value); /* kolom yang dikosongkan menampilkan lagi angka yang masih dipakai jadwalnya */ if (type === "number" && !i.value.trim() && r) i.value = String(r); sv(); drawT(); }; return i; };
	const ds = g.createDiv("mp-st-f"); ds.createEl("label", { text: "Obat" });
	const sel2 = ds.createEl("select"); for (const x of STEROIDS.filter((x) => ["pred", "predl", "mp", "dex", "tri", "hc"].includes(x.id))) { const o = sel2.createEl("option", { text: x.name, value: x.id }); if (x.id === s.to) o.selected = true; }
	sel2.onchange = () => { s.to = sel2.value; const x = STEROIDS.find((y) => y.id === s.to)!; s.tab = x.tabs[0]; s.start = Math.round((40 / 5) * x.eq * 100) / 100; s.step = Math.round((10 / 5) * x.eq * 100) / 100; s.low = Math.round((10 / 5) * x.eq * 100) / 100; s.lowStep = Math.round((2.5 / 5) * x.eq * 100) / 100; sv(); hub.renderPage(); };
	fld("Dosis awal (mg/hari)", s.start, (v) => (s.start = parseFloat(v) || s.start));
	fld("Turun tiap langkah (mg)", s.step, (v) => (s.step = parseFloat(v) || s.step));
	fld("Setiap (hari)", s.every, (v) => (s.every = Math.max(1, parseInt(v) || s.every)));
	fld("Di bawah dosis (mg) turun lebih pelan", s.low, (v) => (s.low = parseFloat(v) || 0));
	fld("Langkah pelan (mg)", s.lowStep, (v) => (s.lowStep = parseFloat(v) || s.lowStep));
	fld("Tablet (mg)", s.tab, (v) => (s.tab = parseFloat(v) || s.tab));
	fld("Mulai tanggal", s.startDate, (v) => (s.startDate = v), "date");
	fld("Nama pasien (opsional)", s.name, (v) => (s.name = v), "text", "is-wide");
	const pres = c3.createDiv("mp-st-pres");
	for (const [l, a, b, e, lo, ls] of [["Asma/PPOK (5–7 hari, tanpa taper)", 40, 0, 7, 0, 0], ["Umum 4–6 minggu", 40, 10, 7, 10, 2.5], ["Cepat 2 minggu", 30, 10, 4, 10, 5], ["Lama > 3 bulan (pelan)", 20, 2.5, 14, 7.5, 1]] as [string, number, number, number, number, number][]) {
		const b2 = pres.createEl("button", { cls: "mp-st-pre", text: l });
		b2.onclick = () => { const x = STEROIDS.find((y) => y.id === s.to)!; const k = x.eq / 5; s.start = a * k; s.step = b * k; s.every = e; s.low = lo * k; s.lowStep = ls * k; sv(); hub.renderPage(); };
	}
	const tout = c3.createDiv("mp-st-sched");
	const drawT = () => {
		tout.empty();
		const x = STEROIDS.find((y) => y.id === s.to)!;
		const rows: { d0: Date; d1: Date; mg: number }[] = [];
		let dose = s.start; let day = 0; const d0 = new Date(s.startDate || Date.now());
		let guard = 0;
		while (dose > 0.001 && guard++ < 80) {
			rows.push({ d0: new Date(d0.getTime() + day * 864e5), d1: new Date(d0.getTime() + (day + s.every - 1) * 864e5), mg: dose });
			day += s.every;
			if (!s.step) break;
			const st = s.low && dose <= s.low + 1e-9 ? s.lowStep || s.step : s.step;
			dose = Math.round((dose - st) * 100) / 100;
		}
		if (!rows.length) return;
		const total = rows[rows.length - 1].d1;
		tout.createDiv({ cls: "mp-st-sum", text: `${rows.length} langkah · ${Math.round((total.getTime() - d0.getTime()) / 864e5) + 1} hari · selesai ${total.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` });
		const mx = rows[0].mg;
		for (const r of rows) {
			const row = tout.createDiv("mp-st-step");
			row.createDiv({ cls: "mp-st-sd", text: `${r.d0.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} – ${r.d1.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}` });
			const bar = row.createDiv("mp-st-sb"); bar.createDiv().style.width = `${(r.mg / mx) * 100}%`;
			row.createDiv({ cls: "mp-st-sm", text: `${f(r.mg)} mg = ${frac(r.mg / s.tab)} tab` });
		}
		const txt = [`*Jadwal ${x.name}${s.name ? " — " + s.name : ""}* (tablet ${f(s.tab)} mg, diminum pagi sesudah makan)`, ...rows.map((r) => `${r.d0.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}–${r.d1.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}: ${f(r.mg)} mg (${frac(r.mg / s.tab)} tablet)`), "Jangan berhenti mendadak. Segera kontrol bila lemas berat, muntah, pusing saat berdiri, atau demam."].join("\n");
		const a = tout.createDiv("mp-st-acts");
		const b1 = a.createEl("button", { cls: "mp-st-btn", text: "Salin (WhatsApp)" }); b1.onclick = () => void copy(txt, "Jadwal disalin");
		const b2 = a.createEl("button", { cls: "mp-st-btn is-pri", text: "PDF untuk pasien" });
		b2.onclick = () => void pdfSave(hub, pdfBuild({ title: `Jadwal Minum ${x.name}`, blocks: [{ kv: [["Pasien", s.name || "–"], ["Obat", `${x.name} tablet ${f(s.tab)} mg`], ["Waktu minum", "Pagi hari sesudah makan"]] }, { table: { head: ["Tanggal", "Dosis/hari", "Jumlah tablet"], rows: rows.map((r) => [`${r.d0.toLocaleDateString("id-ID")} – ${r.d1.toLocaleDateString("id-ID")}`, `${f(r.mg)} mg`, frac(r.mg / s.tab)]) } }, { h2: "Penting" }, { list: ["Jangan berhenti mendadak tanpa petunjuk dokter.", "Segera kontrol bila lemas berat, mual-muntah, pusing saat berdiri, nyeri perut, atau demam.", "Saat sakit berat/operasi beri tahu dokter bahwa Anda sedang/baru selesai minum steroid."] }] }), "Steroid", `Jadwal ${x.name} ${s.name || ""}`.trim());
		if (s.start / x.eq * 5 > 20 && rows.length * s.every > 21) tout.createDiv({ cls: "mp-st-note is-warn", text: "Dosis tinggi > 3 minggu: pertimbangkan profilaksis PPI bila ada faktor risiko, kalsium + vitamin D, pantau gula darah & TD; dosis stres saat sakit berat/operasi." });
	};
	drawT();
}
