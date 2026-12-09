/**
 * MedPro 3.9 — Cetak lembar diet untuk pasien (PDF A4): identitas, jenis diet ala rumah sakit, target energi & zat gizi,
 * aturan makan, anjuran–batasi–hindari, menu 30 hari per minggu, daftar belanja, porsi bahan penukar, lembar pantau BB,
 * dan tanda tangan (memakai kop surat & TTD dari Pengaturan bila ada).
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { btn, copy, docInfo, fmtN, isoDay } from "./kit";
import { cppt } from "./med-cppt";
import { PdfCtx, drawInk, footerPages, kop, measure, newPdf, para, pdfSafe, savePdf, signExtra, tglIndoLong } from "./med-pdf";
import { CONDS, COND_NOTE, EXCH, FOOD_GUIDE, GOALS, STYLES, dietName } from "./gizi-data";
import { Calc, DAYS, GS, calc, dayPlan, gs, rankStyles, shop, slots, startOf, targetW } from "./gizi";
import { NewPt, patientField, sect } from "./klinik-ui";
import { ageText } from "./klinik";

const SECS: [string, string, string][] = [["sum", "📋", "Identitas, jenis diet & target gizi"], ["guide", "✅", "Aturan makan + anjuran / batasi / hindari"], ["menu", "📅", "Menu 30 hari (tabel per minggu)"], ["shop", "🛒", "Daftar belanja per minggu"], ["exch", "🔁", "Porsi bahan penukar sehari"], ["mon", "📈", "Lembar pantau berat badan"]];

export function renderCetak(hub: HubView, el: HTMLElement) {
	const s = gs(hub); const k = calc(s);
	s.pt ??= { name: "", rm: "", dx: "", by: "", note: "", pid: "", sexAge: "" };
	s.pr ??= { sum: true, guide: true, menu: true, shop: true, exch: true, mon: true };
	if (!s.style) s.style = rankStyles(s)[0].st.k;
	const st = STYLES.find((x) => x.k === s.style)!;
	const hero = el.createDiv("mp-gz-phero");
	const ht = hero.createDiv();
	ht.createDiv({ cls: "mp-gz-phero-k", text: "Jenis diet" });
	ht.createDiv({ cls: "mp-gz-phero-t", text: dietName(k.target, s.conds, s.goal) });
	ht.createDiv({ cls: "mp-gz-phero-s", text: `${st.e} ${st.t} · ${k.goal.e} ${k.goal.t} · ${DAYS} hari mulai ${new Date(startOf(s)).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}` });
	hero.createDiv({ cls: "mp-gz-phero-i", text: "🖨️" });

	const pc = sect(el, "👤", "Data pasien", "Ketik nama — pasien CPPT lama otomatis tersambung"); pc.addClass("mp-gz-ptf");
	const f: NewPt = { name: s.pt.name, sex: s.sex, age: s.pt.sexAge || `${s.age} th`, allergy: "", pid: s.pt.pid };
	patientField(hub, pc, f, () => {
		s.pt.name = f.name; s.pt.pid = f.pid; s.pt.sexAge = f.age;
		if (f.sex) s.sex = f.sex as "L" | "P";
		const n = parseFloat(f.age); if (n > 0 && /th|tahun|^\d+$/.test(f.age.trim())) s.age = n;
		if (f.pid) { const p = cppt(hub).patients.find((x) => x.id === f.pid); if (p) { s.pt.rm = p.rm; rmI.value = p.rm; } }
		hub.plugin.requestSave();
	});
	const r = pc.createDiv("mp-kl-ptf-r");
	const inp = (label: string, key: "rm" | "dx" | "by", ph: string, cls: string) => { const b = r.createDiv("mp-kl-in " + cls); b.createEl("label", { text: label }); const i = b.createEl("input", { type: "text", attr: { placeholder: ph } }); i.value = s.pt[key]; i.oninput = () => { s.pt[key] = i.value; hub.plugin.requestSave(); }; return i; };
	const rmI = inp("No. RM", "rm", "opsional", "mp-kl-w110");
	inp("Diagnosis", "dx", "mis. DM tipe 2, obesitas I", "mp-kl-grow");
	if (!s.pt.by) s.pt.by = docInfo(hub).name || "";
	inp("Disusun oleh", "by", "dr. … / ahli gizi", "mp-kl-grow");
	const nb = pc.createDiv("mp-kl-in"); nb.createEl("label", { text: "Pesan khusus untuk pasien (opsional)" });
	const nt = nb.createEl("textarea", { attr: { rows: "2", placeholder: "mis. Kontrol gula darah 2 minggu lagi; jalan kaki 30 menit setiap pagi" } }); nt.value = s.pt.note; nt.oninput = () => { s.pt.note = nt.value; hub.plugin.requestSave(); };
	pc.createDiv({ cls: "mp-kl-muted", text: `Data gizi dari tab Profil: ${s.sex === "L" ? "laki-laki" : "perempuan"}, ${s.age} th, BB ${fmtN(s.w, 1)} kg, TB ${s.h} cm, target ${fmtN(k.target, 0)} kkal.` });

	const oc = sect(el, "🧾", "Isi lembar cetak", "Pilih bagian yang ingin dicetak");
	const g = oc.createDiv("mp-gz-psecs");
	for (const [key, e, t] of SECS) {
		const b = g.createEl("button", { cls: "mp-gz-psec" + (s.pr[key] ? " is-on" : "") });
		b.createSpan({ cls: "mp-gz-psec-c", text: s.pr[key] ? "✓" : "" }); b.createSpan({ text: e }); b.createSpan({ cls: "mp-gz-psec-t", text: t });
		b.onclick = () => { s.pr[key] = !s.pr[key]; hub.plugin.requestSave(); b.toggleClass("is-on", s.pr[key]); b.querySelector(".mp-gz-psec-c")?.setText(s.pr[key] ? "✓" : ""); };
	}
	const go = el.createEl("button", { cls: "mp-gz-print" });
	go.createDiv({ cls: "mp-gz-print-t", text: "📄 Buat PDF untuk pasien (A4)" });
	go.createDiv({ cls: "mp-gz-print-s", text: "Tersimpan di vault → buka & cetak, atau bagikan dari HP" });
	go.onclick = async () => {
		if (!Object.values(s.pr).some(Boolean)) { new Notice("Pilih minimal satu bagian."); return; }
		go.addClass("is-busy");
		try { const c = buildPdf(hub, s, k); await savePdf(hub.plugin, c, `${hub.plugin.data.settings.noteFolder || "MedPro"}/Gizi`, `Diet ${s.pt.name || "pasien"}`); }
		catch (e) { console.error(e); new Notice("Gagal membuat PDF: " + (e as Error).message); }
		go.removeClass("is-busy");
	};
	const a = el.createDiv("mp-kl-actions");
	btn(a, "Salin ringkasan diet", "copy", () => void copy(summaryText(s, k)), "soft");
	el.createDiv({ cls: "mp-kl-muted", text: "Kop surat, tanda tangan & stempel otomatis dipakai bila sudah diatur di Pengaturan → Kop surat. Nilai gizi hidangan adalah perkiraan." });
}

function summaryText(s: GS, k: Calc): string {
	const st = STYLES.find((x) => x.k === s.style);
	const L = [`*${dietName(k.target, s.conds, s.goal)}*`];
	if (s.pt.name) L.push(`Pasien: ${s.pt.name}${s.pt.rm ? " (RM " + s.pt.rm + ")" : ""}`);
	L.push(`Pola: ${st?.t ?? "-"} · Tujuan: ${k.goal.t}`, `Energi ${fmtN(k.target, 0)} kkal · protein ${fmtN(k.p, 0)} g · KH ${fmtN(k.c, 0)} g · lemak ${fmtN(k.f, 0)} g · serat ${fmtN(k.fib, 0)} g · cairan ${fmtN(k.water / 1000, 1)} L`, "", ...(st?.rules ?? []).map((r) => "• " + r));
	return L.join("\n");
}

// ================================================================== PDF
type RGB = [number, number, number];
const GREEN: RGB = [22, 163, 74], AMBER: RGB = [217, 119, 6], RED: RGB = [220, 38, 38], SLATE: RGB = [71, 85, 105];
function buildPdf(hub: HubView, s: GS, k: Calc): PdfCtx {
	const c = newPdf("a4"); const { doc, W, M } = c; const CW = W - 2 * M;
	const need = (h: number) => { if (c.y + h > c.H - 14) { doc.addPage(); c.y = M; return true; } return false; };
	const st = STYLES.find((x) => x.k === s.style) ?? STYLES[0];
	const H = cppt(hub).header;
	const t0 = startOf(s); const t1 = new Date(t0.getTime() + (DAYS - 1) * 86400000);
	kop(c, H.faskes || "Lembar Edukasi Gizi", [H.unit, H.addr].filter(Boolean), tglIndoLong());
	// pita judul
	const band = (txt: string, col: RGB, size = 12) => { need(11); doc.setFillColor(...col); doc.roundedRect(M, c.y, CW, 9, 1.5, 1.5, "F"); doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(size); doc.text(pdfSafe(txt), W / 2, c.y + 6.1, { align: "center" }); doc.setTextColor(0); c.y += 12; };
	const head = (txt: string, col: RGB = GREEN) => { need(16); c.y += 1.5; doc.setFillColor(...col); doc.rect(M, c.y + 0.8, 1.6, 5.2, "F"); c.y += para(c, txt, M + 4, CW - 4, 11.5, "bold") + 1.8; };
	const bullets = (items: string[], x = M, w = CW, size = 9.5) => { for (const i of items) { const h = measure(c, i, w - 5, size); need(h); doc.setFillColor(...GREEN); doc.circle(x + 1.3, c.y + 1.9, 0.7, "F"); c.y += para(c, i, x + 4, w - 4, size) + 0.6; } };
	const sexAge = [s.sex === "L" ? "Laki-laki" : "Perempuan", s.pt.sexAge || `${s.age} th`].join(", ");
	if (s.pr.sum) {
		band(`PANDUAN DIET & MENU ${DAYS} HARI`, GREEN, 12.5);
		// identitas
		const id: [string, string][] = [["Nama", s.pt.name || "...................................."], ["No. RM", s.pt.rm || "-"], ["Jenis kelamin / umur", sexAge], ["BB / TB / IMT", `${fmtN(s.w, 1)} kg / ${s.h} cm / ${fmtN(k.bmi, 1)} (${k.cat})`], ["Diagnosis", s.pt.dx || "-"], ["Periode menu", `${tglIndoLong(t0)} – ${tglIndoLong(t1)}`]];
		const half = CW / 2, rowH = 6.2, boxH = Math.ceil(id.length / 2) * rowH + 3;
		need(boxH + 2);
		doc.setFillColor(248, 250, 252); doc.setDrawColor(226, 232, 240); doc.roundedRect(M, c.y, CW, boxH, 2, 2, "FD");
		id.forEach(([kk, v], i) => { const x = M + 3 + (i % 2) * half, y = c.y + 2 + Math.floor(i / 2) * rowH; doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(100); doc.text(pdfSafe(kk), x, y + 2.4); doc.setTextColor(0); doc.setFont("helvetica", "bold"); doc.setFontSize(9.2); doc.text((doc.splitTextToSize(pdfSafe(v), half - 6) as string[])[0], x, y + 5.6); });
		c.y += boxH + 4;
		// jenis diet
		const dn = dietName(k.target, s.conds, s.goal);
		const sub = `Pola diet: ${st.t}  |  Tujuan: ${k.goal.t}  |  Bentuk makanan: biasa`;
		const freq = `Jadwal makan: ${slots(st).map((x) => `${x.t} ${x.at}`).join(" · ")}`;
		const dh = 8 + measure(c, dn, CW - 8, 12, "bold") + measure(c, sub, CW - 8, 9) + measure(c, freq, CW - 8, 8.5);
		need(dh);
		doc.setFillColor(236, 253, 245); doc.setDrawColor(...GREEN); doc.setLineWidth(0.4); doc.roundedRect(M, c.y, CW, dh, 2, 2, "FD"); doc.setDrawColor(0);
		const y0 = c.y; c.y += 2.5;
		doc.setTextColor(100); para(c, "JENIS DIET", M + 4, 40, 7.5, "bold"); c.y += 3.6; doc.setTextColor(21, 128, 61);
		c.y += para(c, dn, M + 4, CW - 8, 12, "bold"); doc.setTextColor(0);
		c.y += para(c, sub, M + 4, CW - 8, 9); c.y += para(c, freq, M + 4, CW - 8, 8.5);
		c.y = y0 + dh + 4;
		// target zat gizi: kartu
		const cards: [string, string, string, RGB][] = [["Energi", `${fmtN(Math.round(k.target / 50) * 50, 0)}`, "kkal/hari", GREEN], ["Protein", `${fmtN(k.p, 0)} g`, `${fmtN((k.p * 4 / k.target) * 100, 0)}% energi`, RED], ["Karbohidrat", `${fmtN(k.c, 0)} g`, `${fmtN((k.c * 4 / k.target) * 100, 0)}% energi`, AMBER], ["Lemak", `${fmtN(k.f, 0)} g`, `${fmtN((k.f * 9 / k.target) * 100, 0)}% energi`, [124, 58, 237]]];
		const cw = (CW - 9) / 4; need(20);
		cards.forEach(([t, v, u, col], i) => { const x = M + i * (cw + 3); doc.setFillColor(...col); doc.roundedRect(x, c.y, cw, 17, 2, 2, "F"); doc.setTextColor(255); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.text(pdfSafe(t), x + cw / 2, c.y + 4.5, { align: "center" }); doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(pdfSafe(v), x + cw / 2, c.y + 10.5, { align: "center" }); doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.text(pdfSafe(u), x + cw / 2, c.y + 14.5, { align: "center" }); });
		doc.setTextColor(0); c.y += 20;
		const tw = targetW(s, k);
		const mini: [string, string][] = [["Serat", `${fmtN(k.fib, 0)} g/hari`], ["Natrium", s.conds.includes("ht") ? "< 1.500–2.000 mg (≤ 1 sdt garam)" : "< 2.000 mg (≤ 1 sdt garam)"], ["Cairan", `${fmtN(k.water / 1000, 1)} L/hari (± ${Math.round(k.water / 250)} gelas)`], ["Target BB", tw !== s.w ? `${fmtN(tw, 1)} kg (${k.weekly > 0 ? "+" : ""}${fmtN(k.weekly, 2)} kg/minggu)` : "pertahankan"]];
		need(12);
		mini.forEach(([t, v], i) => { const x = M + (i % 2) * (CW / 2), y = c.y + Math.floor(i / 2) * 5; doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.text(pdfSafe(t + ":"), x, y + 3); doc.setFont("helvetica", "normal"); doc.text(pdfSafe(v), x + 18, y + 3); });
		c.y += 12;
		const notes = s.conds.map((x) => COND_NOTE[x]).filter(Boolean);
		if (notes.length) { head("Catatan sesuai kondisi", [2, 132, 199]); bullets(notes); }
		for (const w of k.warn) { need(6); doc.setTextColor(...AMBER); c.y += para(c, "(!) " + w, M, CW, 8.5, "italic") + 0.5; doc.setTextColor(0); }
		if (s.pt.note) { head("Pesan untuk Anda", [124, 58, 237]); c.y += para(c, s.pt.note, M, CW, 10) + 2; }
	}
	if (s.pr.guide) {
		head(`Aturan makan — ${st.t}`);
		bullets(st.rules.map((r) => r.replace(/\s*\(tab [^)]*\)/g, "")));
		const keys = ["umum", ...s.conds.filter((x) => FOOD_GUIDE[x])];
		const pick = (f: "ok" | "lim" | "no") => [...new Set(keys.flatMap((x) => FOOD_GUIDE[x][f]))].slice(0, f === "ok" ? 9 : 8);
		const cols: [string, RGB, string[]][] = [["DIANJURKAN", GREEN, pick("ok")], ["DIBATASI", AMBER, pick("lim")], ["DIHINDARI", RED, pick("no")]];
		const cw = (CW - 6) / 3;
		const hgt = Math.max(...cols.map(([, , it]) => it.reduce((a, t) => a + measure(c, t, cw - 7, 8.5) + 0.8, 0))) + 11;
		need(hgt + 4); c.y += 2;
		cols.forEach(([t, col, it], i) => {
			const x = M + i * (cw + 3); const y0 = c.y;
			doc.setDrawColor(...col); doc.setLineWidth(0.4); doc.roundedRect(x, y0, cw, hgt, 2, 2, "S"); doc.setFillColor(...col); doc.roundedRect(x, y0, cw, 7, 2, 2, "F"); doc.rect(x, y0 + 4, cw, 3, "F");
			doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.text(t, x + cw / 2, y0 + 4.9, { align: "center" }); doc.setTextColor(0);
			c.y = y0 + 9;
			for (const s2 of it) { doc.setFillColor(...col); doc.circle(x + 2.6, c.y + 1.8, 0.7, "F"); c.y += para(c, s2, x + 4.5, cw - 6.5, 8.5) + 0.8; }
			c.y = y0;
		});
		doc.setDrawColor(0); c.y += hgt + 4;
	}
	if (s.pr.menu) {
		doc.addPage(); c.y = M;
		band(`MENU ${DAYS} HARI · ${dietName(k.target, s.conds, s.goal)}`, GREEN, 10.5);
		const sl = slots(st);
		const nameW = 20, kW = 13, rest = CW - nameW - kW;
		const share = sl.map((x) => (x.s === "s" ? 0.6 : 1)); const tot = share.reduce((a, b) => a + b, 0);
		const widths = [nameW, ...share.map((x) => (rest * x) / tot), kW];
		const headRow = ["Hari", ...sl.map((x) => `${x.t} (${x.at})`), "kkal"];
		for (let w = 0; w * 7 < DAYS; w++) {
			need(30);
			c.y += para(c, `Minggu ${w + 1}`, M, CW, 10, "bold") + 1;
			table(c, headRow, Array.from({ length: Math.min(7, DAYS - w * 7) }, (_, i) => {
				const d = w * 7 + i; const dt = new Date(t0.getTime() + d * 86400000); const plan = dayPlan(s, d, k.target);
				return [`${d + 1}. ${dt.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}`, ...plan.map((p) => `${p.d.n}${p.x !== 1 ? ` (x${fmtN(p.x, 2)})` : ""}`), fmtN(plan.reduce((a, p) => a + p.d.kcal * p.x, 0), 0)];
			}), widths, 7.2);
			c.y += 2;
		}
		c.y += para(c, "Porsi (x1,25 dst.) = kelipatan porsi standar rumah tangga. Hidangan boleh ditukar dengan hidangan lain pada kolom yang sama. Masak dengan sedikit minyak & garam.", M, CW, 8, "italic") + 2;
	}
	if (s.pr.shop) {
		head("Daftar belanja (jumlah = berapa kali dimasak)");
		for (let w = 0; w * 7 < DAYS; w++) {
			const list = shop(s, w, k.target);
			const txt = list.map(([cat, it]) => `${cat.replace(/^\S+\s/, "")}: ${it.map(([n, x]) => `${n} (${x})`).join(", ")}`);
			need(10); c.y += para(c, w * 7 + 7 <= DAYS ? `Minggu ${w + 1} (hari ${w * 7 + 1}–${w * 7 + 7})` : `Hari ${w * 7 + 1}–${DAYS}`, M, CW, 9.5, "bold") + 0.5;
			for (const t of txt) { const h = measure(c, t, CW - 5, 8.3); need(h); doc.rect(M + 0.5, c.y + 0.8, 2.6, 2.6); c.y += para(c, t, M + 5, CW - 5, 8.3) + 0.4; }
			c.y += 1.5;
		}
	}
	if (s.pr.exch) {
		head("Porsi bahan penukar sehari");
		const T = Math.round(k.target / 100) * 100;
		const kh = Math.max(3, Math.round((T * 0.5) / 175 * 2) / 2);
		const hr = T < 1500 ? 2 : T < 2100 ? 3 : 4, nb = T < 1500 ? 2 : 3, bh = T < 1500 ? 3 : 4, su = T >= 1900 ? 1 : 0;
		const used = kh * 175 + hr * 50 + 75 + nb * 75 + 3 * 25 + bh * 50 + su * 125; const mi = Math.max(2, Math.round((T - used) / 50));
		const n: Record<string, number> = { kh, hr, hs: 1, nb, sy: 3, bh, su, mi };
		table(c, ["Golongan", "Porsi/hari", "Contoh 1 porsi (penukar)"], EXCH.filter((x) => n[x.k]).map((x) => [x.t.replace(/^Golongan [IVX]+ — /, ""), fmtN(n[x.k], 1), x.items.slice(0, 4).map(([a, b]) => `${a} ${b}`).join("; ")]), [46, 20, CW - 66], 8);
	}
	if (s.pr.mon) {
		head("Lembar pantau (isi setiap minggu)");
		table(c, ["Minggu", "Tanggal", "BB (kg)", "Lingkar perut (cm)", "Makan sesuai menu", "Catatan / keluhan"], Array.from({ length: Math.ceil(DAYS / 7) + 1 }, (_, i) => [i === 0 ? "Awal" : String(i), i === 0 ? tglIndoLong(t0) : "", i === 0 ? fmtN(s.w, 1) : "", "", i === 0 ? "-" : "  [ ] ya  [ ] sebagian  [ ] tidak", ""]), [16, 28, 18, 26, 50, CW - 138], 8.5, 9);
	}
	// tanda tangan
	need(36); c.y += 4;
	const x = W - M - 62;
	const d = docInfo(hub);
	c.y += para(c, `${d.city ? d.city + ", " : ""}${tglIndoLong()}`, x, 62, 9.5);
	drawInk(c, x, c.y + 0.5, 58, 18); c.y += 19.5;
	c.y += para(c, s.pt.by || d.name || "(.................................)", x, 62, 9.5, "bold");
	const ex = signExtra(); if (ex) c.y += para(c, ex, x, 62, 8);
	doc.setFontSize(7.5); doc.setTextColor(120); doc.text(pdfSafe(`Dibuat ${isoDay()} dengan MedPro All In One. Nilai gizi perkiraan; ikuti saran dokter/ahli gizi Anda.`), M, c.H - 10); doc.setTextColor(0);
	footerPages(c, `Lembar diet ${s.pt.name || ""} · ${dietName(k.target, s.conds, s.goal)}`);
	void GOALS; void CONDS; void SLATE; void ageText;
	return c;
}
/** Tabel dengan kepala berwarna, baris belang, dan kepala diulang saat pindah halaman. */
function table(c: PdfCtx, headRow: string[], rows: string[][], ws: number[], size = 8, minH = 0) {
	const { doc, M } = c; const CW = ws.reduce((a, b) => a + b, 0);
	const rh = (cells: string[], st: "normal" | "bold") => Math.max(minH, ...cells.map((t, i) => measure(c, t || "", ws[i] - 2, size, st))) + 2;
	const draw = (cells: string[], hd: boolean, zebra: boolean) => {
		const h = rh(cells, hd ? "bold" : "normal");
		if (c.y + h > c.H - 14) { doc.addPage(); c.y = M; if (!hd) draw(headRow, true, false); }
		if (hd) { doc.setFillColor(...GREEN); doc.rect(M, c.y, CW, h, "F"); doc.setTextColor(255); }
		else if (zebra) { doc.setFillColor(246, 250, 247); doc.rect(M, c.y, CW, h, "F"); }
		let x = M; const y0 = c.y;
		cells.forEach((t, i) => { c.y = y0 + 1; para(c, t || "", x + 1, ws[i] - 2, size, hd ? "bold" : "normal", 1.25); x += ws[i]; });
		doc.setTextColor(0); doc.setDrawColor(210); doc.setLineWidth(0.15);
		doc.rect(M, y0, CW, h, "S"); let xx = M; for (const w of ws.slice(0, -1)) { xx += w; doc.line(xx, y0, xx, y0 + h); }
		doc.setDrawColor(0); c.y = y0 + h;
	};
	if (rows.length && c.y + rh(headRow, "bold") + rh(rows[0], "normal") > c.H - 14) { doc.addPage(); c.y = M; }
	draw(headRow, true, false);
	rows.forEach((r, i) => draw(r, false, i % 2 === 1));
	c.y += 3;
}
