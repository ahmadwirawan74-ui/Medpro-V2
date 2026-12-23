/**
 * MedPro 3.7 — 20 fitur obat tambahan (antarmuka):
 * Ginjal & hati · Konversi · Tapering · Obat program · Herbal/jamu/makanan · QT · lencana regulasi/high-alert/LASA/
 * Fornas/stok · pemantauan & efek samping · laktasi · merek · pengenceran IV · pengganti saat kosong · bandingkan obat ·
 * formularium & stok klinik · pindai kemasan (OCR) · kirim edukasi WhatsApp.
 */
import { labelDari } from "./resep/label";
import { comparePdf } from "./ui/cmp-pdf";
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { IVDIL } from "./cairan-data";
import { renderTropis } from "./f-tropis";
import { fmtN, store } from "./kit";
import { setHubTab } from "./tab-hub";
import { DRUGS, type Drug } from "./med-data";
import { ixOf, regText } from "./med-engine";
import { OPIOIDS, STEROIDS } from "./med-ref";
import { allDrugs, copyText, med, openDrug } from "./medis";
import { MEREK } from "./obat-merek";
import { CONVS, FKRTL_SEED, FKTP_SEED, HEP, HERBS, INSULIN_TIPS, MON, POPM_FILARIA, QT_KNOWN, QT_POSS, childPugh, qtList, type Herb } from "./obat-x-data";
import { HIGH_ALERT, LACT_ALT, LASA, NARKO, OOT, PSIKO, RENAL, type RenalRule } from "./rx-data";

type X = Record<string, unknown>;
const nrm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ");
const byId = (id: string, list: Drug[] = DRUGS) => list.find((d) => d.id === id);

// ================================================================== status & formularium (disimpan per pengguna)
interface FS { fornas: Record<string, "fktp" | "fkrtl" | "non">; stok: Record<string, boolean>; stokOn: boolean; cmp: string[] }
export const fst = (hub: HubView) => store<FS>(hub, "formularium", () => ({ fornas: {}, stok: {}, stokOn: false, cmp: [] }));
export function fornasOf(hub: HubView, id: string): "fktp" | "fkrtl" | "non" | "" {
	const f = fst(hub).fornas[id]; if (f) return f;
	return FKTP_SEED.has(id) ? "fktp" : FKRTL_SEED.has(id) ? "fkrtl" : "";
}
export const inStock = (hub: HubView, id: string) => { const s = fst(hub); return !s.stokOn || !!s.stok[id]; };
export function lactCat(d: Drug): "aman" | "hati" | "hindari" {
	if (LACT_ALT[d.id]) return "hindari";
	const t = (d.lact ?? "").toLowerCase();
	if (/hindari|kontraindikasi|jangan|tidak dianjurkan|hentikan menyusui/.test(t)) return "hindari";
	if (/hati|pantau|singkat|dosis rendah|terbatas|sebaiknya|pertimbangkan|mengantuk/.test(t)) return "hati";
	return "aman";
}
export function regStatus(id: string): { t: string; cls: string; rule: string } | null {
	if (NARKO.has(id)) return { t: "Narkotika", cls: "is-narko", rule: "Resep asli bertanda tangan & alamat lengkap dokter, jumlah ditulis angka + huruf, tidak boleh diulang (iter) atau copy resep untuk sisa, dilaporkan apotek." };
	if (PSIKO.has(id)) return { t: "Psikotropika", cls: "is-psiko", rule: "Resep asli, jumlah angka + huruf, tidak boleh iter, apotek wajib mencatat & melaporkan; hindari peresepan jangka panjang tanpa evaluasi." };
	if (OOT.has(id)) return { t: "OOT (sering disalahgunakan)", cls: "is-oot", rule: "Obat-obat tertentu (PerBPOM 10/2019): hanya dengan resep, jumlah wajar sesuai indikasi, waspadai permintaan berulang." };
	if (id === "pseudoefedrin") return { t: "Prekursor", cls: "is-oot", rule: "Prekursor farmasi: diawasi peredarannya, berikan jumlah sesuai kebutuhan." };
	return null;
}
export function lasaOf(id: string) { return LASA.filter(([a, b]) => a === id || b === id).map((x) => x[2]); }

/** Lencana di hero halaman obat. */
export function drugBadges(hub: HubView, chips: HTMLElement, d: Drug) {
	const add = (t: string, cls: string, title = "") => chips.createSpan({ cls: "mp-mx-pill mp-ox-b " + cls, text: t, attr: title ? { title } : {} });
	const fz = fornasOf(hub, d.id);
	if (fz === "fktp") add("🏥 Fornas FKTP", "is-fornas", "Perkiraan status Fornas — sesuaikan di Formularium klinik");
	else if (fz === "fkrtl") add("🏨 Fornas FKRTL", "is-fornas2", "Perkiraan status Fornas — sesuaikan di Formularium klinik");
	const rs = regStatus(d.id); if (rs) add(`🔒 ${rs.t}`, rs.cls, rs.rule);
	if (HIGH_ALERT[d.id]) add("⚠️ High-alert", "is-ha", HIGH_ALERT[d.id]);
	if (lasaOf(d.id).length) add("👀 LASA", "is-lasa", lasaOf(d.id).join(" · "));
	if (QT_KNOWN.has(d.id)) add("💓 QT ↑", "is-qt", "Risiko QT memanjang (dikenal)"); else if (QT_POSS.has(d.id)) add("💓 QT?", "is-qt2", "Mungkin memperpanjang QT (kondisional)");
	const lc = lactCat(d); add(lc === "aman" ? "🤱 Menyusui aman" : lc === "hati" ? "🤱 Menyusui hati-hati" : "🤱 Hindari saat menyusui", "is-lact-" + lc);
	const s = fst(hub); if (s.stokOn) add(s.stok[d.id] ? "📦 Ada di klinik" : "📦 Kosong di klinik", s.stok[d.id] ? "is-stok" : "is-nostok");
}

// ================================================================== bagian tambahan di halaman obat
function sec(el: HTMLElement, icon: string, title: string, cls = "") { const s = el.createDiv("mp-ox-sec " + cls); s.createDiv({ cls: "mp-ox-sech", text: `${icon} ${title}` }); return s; }
function ul(el: HTMLElement, items: string[]) { const u = el.createEl("ul", { cls: "mp-ox-ul" }); for (const i of items) u.createEl("li", { text: i }); return u; }
const pickRule = (rules: RenalRule[], g: number) => [...rules].sort((a, b) => a.lt - b.lt).find((r) => g < r.lt);

export function drugExtraDosis(hub: HubView, el: HTMLElement, d: Drug) {
	const rr = RENAL[d.id];
	if (rr || d.renal) {
		const s = sec(el, "🫘", "Penyesuaian ginjal — geser eGFR/CrCl");
		const st = store<{ g: number }>(hub, "oxGfr", () => ({ g: 60 }));
		const row = s.createDiv("mp-ox-gfr");
		const sl = row.createEl("input", { cls: "mp-ox-range", attr: { type: "range", min: "5", max: "120", step: "1", "aria-label": "eGFR" } }); sl.value = String(st.g);
		const v = row.createDiv("mp-ox-gv");
		const out = s.createDiv("mp-ox-gout");
		const draw = () => {
			const g = st.g; v.setText(`${g}`); v.dataset.st = g >= 60 ? "ok" : g >= 30 ? "mid" : g >= 15 ? "low" : "crit";
			sl.style.setProperty("--p", `${((g - 5) / 115) * 100}%`);
			out.empty();
			const r = rr ? pickRule(rr, g) : undefined;
			const card = out.createDiv("mp-ox-gcard" + (r?.avoid ? " is-avoid" : r ? " is-adj" : " is-ok"));
			card.createDiv({ cls: "mp-ox-gt", text: r ? (r.avoid ? "⛔ Hindari" : "⚠️ Sesuaikan dosis") : rr ? "✅ Dosis lazim" : "ℹ️ Catatan ginjal" });
			card.createDiv({ cls: "mp-ox-gd", text: r ? r.t : rr ? `Tidak perlu penyesuaian pada eGFR/CrCl ${g} mL/menit.` : d.renal ?? "" });
			if (rr && d.renal) out.createDiv({ cls: "mp-ox-gn", text: d.renal });
		};
		sl.oninput = () => { st.g = parseInt(sl.value); draw(); };
		sl.onchange = () => hub.plugin.requestSave();
		draw();
		const lk = s.createEl("button", { cls: "mp-ox-link", text: "Kalkulator ginjal & hati lengkap →" }); lk.onclick = () => { setTabGH(hub); };
	}
	const hp = HEP[d.id];
	if (hp || d.hepar) {
		const s = sec(el, "🫀", "Gangguan hati (Child-Pugh)");
		if (hp) { const g = s.createDiv("mp-ox-cp"); for (const [k, t] of [["A", hp.a], ["B", hp.b], ["C", hp.c]] as const) { const c = g.createDiv("mp-ox-cpc is-" + k.toLowerCase()); c.createDiv({ cls: "mp-ox-cpk", text: `Child-Pugh ${k}` }); c.createDiv({ text: t }); } }
		if (d.hepar) s.createDiv({ cls: "mp-ox-gn", text: d.hepar });
	}
	const iv = IVDIL.find((x) => x.drug === d.id);
	if (iv) {
		const s = sec(el, "💉", "Pengenceran & pemberian IV");
		const g = s.createDiv("mp-ox-kv2");
		const kv = (k: string, t: string) => { const r = g.createDiv(); r.createDiv({ cls: "mp-ox-k", text: k }); r.createDiv({ text: t }); };
		kv("Pengenceran", iv.dil); kv("Kecepatan", iv.rate); kv("Boleh", iv.ok.join(" · ")); kv("Jangan", iv.no.join(" · "));
		s.createDiv({ cls: "mp-ox-gn", text: `💡 ${iv.note}` });
	}
	const br = MEREK[d.id];
	if (br?.length) { const s = sec(el, "🏷️", `Merek di Indonesia (${br.length})`); const w = s.createDiv("mp-ox-tags"); for (const b of br.slice(0, 30)) w.createSpan({ cls: "mp-ox-tag", text: b }); }
}
export function drugExtraAman(hub: HubView, el: HTMLElement, d: Drug) {
	const mn = MON.find((x) => x.ids.includes(d.id));
	if (mn) {
		const s = sec(el, "📈", `Efek samping penting & pemantauan — ${mn.t}`, "is-mon");
		const g = s.createDiv("mp-ox-two");
		const a = g.createDiv(); a.createDiv({ cls: "mp-ox-k", text: "Efek samping yang harus diwaspadai" }); ul(a, mn.se);
		const b = g.createDiv(); b.createDiv({ cls: "mp-ox-k", text: "Yang perlu dipantau" }); ul(b, mn.mon);
	}
	const lc = lactCat(d);
	const sl = sec(el, "🤱", "Menyusui", "is-lact-" + lc);
	sl.createDiv({ cls: "mp-ox-lc", text: lc === "aman" ? "✅ Umumnya aman saat menyusui" : lc === "hati" ? "⚠️ Boleh dengan hati-hati / pemantauan bayi" : "⛔ Hindari — pilih alternatif" });
	sl.createDiv({ cls: "mp-ox-gn", text: d.lact });
	const la = LACT_ALT[d.id]; if (la) { const w = sl.createDiv("mp-ox-tags"); w.createSpan({ cls: "mp-ox-k", text: "Alternatif:" }); for (const id of la.alt) { const x = byId(id); const b = w.createEl("button", { cls: "mp-ox-tag is-link", text: x?.name ?? id }); if (x) b.onclick = () => openDrug(hub, id); } }
	if (QT_KNOWN.has(d.id) || QT_POSS.has(d.id)) {
		const s = sec(el, "💓", "QT memanjang", "is-qt");
		s.createDiv({ text: QT_KNOWN.has(d.id) ? "Risiko torsades de pointes DIKENAL. Hindari kombinasi dengan obat pemanjang QT lain, koreksi K & Mg, EKG bila ada faktor risiko (perempuan, lansia, bradikardia, gagal jantung, QTc > 470/480 ms)." : "Dapat memperpanjang QT pada kondisi tertentu (dosis tinggi, hipokalemia, kombinasi). Waspadai bila diberi bersama obat QT lain." });
	}
	const rs = regStatus(d.id); if (rs) { const s = sec(el, "🔒", `Peresepan ${rs.t}`, "is-reg"); s.createDiv({ text: rs.rule }); }
	if (HIGH_ALERT[d.id] || lasaOf(d.id).length) { const s = sec(el, "⚠️", "High-alert & nama mirip", "is-ha"); if (HIGH_ALERT[d.id]) s.createDiv({ text: HIGH_ALERT[d.id] }); for (const l of lasaOf(d.id)) s.createDiv({ cls: "mp-ox-lasa", text: `👀 ${l}` }); }
	const hs = HERBS.filter((h) => h.ids.includes(d.id));
	if (hs.length) { const s = sec(el, "🌿", "Herbal, jamu & makanan"); for (const h of hs) { const r = s.createDiv("mp-ox-herb is-" + h.sev); r.createDiv({ cls: "mp-ox-hn", text: `${h.emoji} ${h.name}` }); r.createDiv({ cls: "mp-ox-gn", text: `${h.eff} ${h.act}` }); } }
	// pengganti bila kosong
	const alt = allDrugs(hub.plugin).filter((x) => x.id !== d.id && x.cls === d.cls && x.cat === d.cat).slice(0, 8);
	if (alt.length) {
		const s = sec(el, "🔁", fst(hub).stokOn && !inStock(hub, d.id) ? "Obat ini kosong — pengganti yang tersedia" : "Pengganti satu golongan");
		const w = s.createDiv("mp-ox-tags");
		for (const x of alt) { const ok = inStock(hub, x.id); const b = w.createEl("button", { cls: "mp-ox-tag is-link" + (fst(hub).stokOn ? (ok ? " is-ok" : " is-no") : ""), text: `${fst(hub).stokOn ? (ok ? "✓ " : "✕ ") : ""}${x.name}` }); b.onclick = () => openDrug(hub, x.id); }
	}
}

// ================================================================== Ginjal & hati (tab Dosis)
function setTabGH(hub: HubView) { setHubTab(hub, "dosis", "ginjal"); hub.navigate("mdosis"); }
interface GH { g: number; useCG: boolean; bil: number; alb: number; inr: number; asc: 1 | 2 | 3; enc: 1 | 2 | 3; ids: string[]; q: string }
export function renalHepTab(hub: HubView, el: HTMLElement) {
	const s = store<GH>(hub, "oxGH", () => ({ g: 45, useCG: true, bil: 1, alb: 3.8, inr: 1.1, asc: 1, enc: 1, ids: [], q: "" }));
	const pt = med(hub.plugin).pt; const m = med(hub.plugin);
	if (!s.ids.length && m.inter.length) s.ids = [...m.inter];
	const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	el.addClass("mp-ox");
	// ---- ginjal
	const kc = el.createDiv("mp-ox-card");
	kc.createDiv({ cls: "mp-ox-h", text: "🫘 Fungsi ginjal" });
	const cg = pt.scr > 0 && pt.w > 0 && pt.ageY > 0 ? ((140 - pt.ageY) * pt.w) / (72 * pt.scr) * (pt.sex === "P" ? 0.85 : 1) : NaN;
	const r1 = kc.createDiv("mp-ox-row");
	const fld = (lab: string, val: number, on: (n: number) => void, unit = "", w = "86px") => { const f = r1.createDiv("mp-ox-f"); f.createDiv({ cls: "mp-ox-k", text: lab }); const b = f.createDiv("mp-ox-inb"); const i = b.createEl("input", { cls: "mp-ox-in", attr: { inputmode: "decimal" } }); i.style.width = w; i.value = val ? fmtN(val, 2) : ""; if (unit) b.createSpan({ cls: "mp-ox-u", text: unit }); i.onchange = () => { const n = parseFloat(i.value.replace(",", ".")); on(isFinite(n) ? n : 0); re(); }; };
	fld("Usia", pt.ageY, (n) => (pt.ageY = n), "th"); fld("BB", pt.w, (n) => { pt.w = n; pt.wAuto = false; }, "kg"); fld("Kreatinin", pt.scr, (n) => (pt.scr = n), "mg/dL");
	const sx = r1.createDiv("mp-ox-f"); sx.createDiv({ cls: "mp-ox-k", text: "Jenis kelamin" }); const sg = sx.createDiv("mp-ox-seg"); for (const [v, l] of [["L", "Laki-laki"], ["P", "Perempuan"]] as const) { const b = sg.createEl("button", { cls: "mp-ox-segb" + (pt.sex === v ? " is-on" : ""), text: l }); b.onclick = () => { pt.sex = v; re(); }; }
	if (isFinite(cg) && s.useCG) s.g = Math.round(Math.max(5, Math.min(120, cg)));
	const gw = kc.createDiv("mp-ox-gfr is-big");
	const sl = gw.createEl("input", { cls: "mp-ox-range", attr: { type: "range", min: "5", max: "120", step: "1" } }); sl.value = String(s.g);
	const gv = gw.createDiv("mp-ox-gv");
	const stage = kc.createDiv("mp-ox-stage");
	kc.createDiv({ cls: "mp-ox-gn", text: isFinite(cg) ? `CrCl Cockcroft–Gault = ${fmtN(cg, 0)} mL/menit${s.useCG ? " (dipakai)" : " — geser slider untuk memakai nilai lain"}` : "Isi usia, BB & kreatinin untuk menghitung CrCl otomatis, atau geser slider eGFR." });
	const paint = () => { gv.setText(`${s.g}`); gv.dataset.st = s.g >= 60 ? "ok" : s.g >= 30 ? "mid" : s.g >= 15 ? "low" : "crit"; sl.style.setProperty("--p", `${((s.g - 5) / 115) * 100}%`); stage.setText(s.g >= 90 ? "G1 · normal" : s.g >= 60 ? "G2 · turun ringan" : s.g >= 45 ? "G3a · ringan–sedang" : s.g >= 30 ? "G3b · sedang–berat" : s.g >= 15 ? "G4 · berat" : "G5 · gagal ginjal"); stage.dataset.st = gv.dataset.st; };
	sl.oninput = () => { s.g = parseInt(sl.value); s.useCG = false; paint(); drawList(); };
	sl.onchange = () => hub.plugin.requestSave();
	paint();
	// ---- hati
	const hc = el.createDiv("mp-ox-card");
	hc.createDiv({ cls: "mp-ox-h", text: "🫀 Child-Pugh" });
	const r2 = hc.createDiv("mp-ox-row");
	const f2 = (lab: string, val: number, unit: string, on: (n: number) => void) => { const f = r2.createDiv("mp-ox-f"); f.createDiv({ cls: "mp-ox-k", text: lab }); const b = f.createDiv("mp-ox-inb"); const i = b.createEl("input", { cls: "mp-ox-in", attr: { inputmode: "decimal" } }); i.value = fmtN(val, 1); b.createSpan({ cls: "mp-ox-u", text: unit }); i.oninput = () => { const n = parseFloat(i.value.replace(",", ".")); if (isFinite(n)) { on(n); cpOut(); drawList(); } }; i.onchange = () => hub.plugin.requestSave(); };
	f2("Bilirubin", s.bil, "mg/dL", (n) => (s.bil = n)); f2("Albumin", s.alb, "g/dL", (n) => (s.alb = n)); f2("INR", s.inr, "", (n) => (s.inr = n));
	const seg3 = (lab: string, cur: 1 | 2 | 3, opts: [string, string, string], on: (v: 1 | 2 | 3) => void) => { const f = hc.createDiv("mp-ox-f is-row"); f.createDiv({ cls: "mp-ox-k", text: lab }); const g = f.createDiv("mp-ox-seg"); opts.forEach((o, i) => { const b = g.createEl("button", { cls: "mp-ox-segb" + (cur === i + 1 ? " is-on" : ""), text: o }); b.onclick = () => { on((i + 1) as 1 | 2 | 3); re(); }; }); };
	seg3("Asites", s.asc, ["Tidak ada", "Ringan", "Sedang–berat"], (v) => (s.asc = v)); seg3("Ensefalopati", s.enc, ["Tidak ada", "Derajat 1–2", "Derajat 3–4"], (v) => (s.enc = v));
	const cpo = hc.createDiv("mp-ox-cpout");
	const cpOut = () => { cpo.empty(); const r = childPugh(s); cpo.dataset.c = r.cls; cpo.createDiv({ cls: "mp-ox-cpbig", text: `Child-Pugh ${r.cls.toUpperCase()} · ${r.s} poin` }); cpo.createDiv({ cls: "mp-ox-gn", text: r.cls === "a" ? "Kompensasi baik — sebagian besar obat dosis lazim, hindari obat hepatotoksik." : r.cls === "b" ? "Gangguan bermakna — kurangi dosis obat yang dimetabolisme hati, hindari sedatif & OAINS." : "Dekompensasi berat — hindari banyak obat; konsultasi spesialis." }); };
	cpOut();
	// ---- daftar obat pasien
	const lc = el.createDiv("mp-ox-card");
	lc.createDiv({ cls: "mp-ox-h", text: "💊 Obat pasien → dosis yang disesuaikan" });
	const q = lc.createEl("input", { cls: "mp-ox-q", attr: { type: "search", placeholder: "Tambah obat… (ketik nama)" } });
	const sug = lc.createDiv("mp-ox-sug");
	const list = lc.createDiv("mp-ox-adjl");
	q.oninput = () => { sug.empty(); const qq = nrm(q.value).trim(); if (qq.length < 2) return; for (const d of allDrugs(hub.plugin).filter((x) => nrm(`${x.name} ${(x.alias ?? []).join(" ")}`).includes(qq) && !s.ids.includes(x.id)).slice(0, 8)) { const b = sug.createEl("button", { cls: "mp-ox-tag is-link", text: "+ " + d.name }); b.onclick = () => { s.ids.push(d.id); q.value = ""; re(); }; } };
	const drawList = () => {
		list.empty();
		const cp = childPugh(s).cls;
		if (!s.ids.length) list.createDiv({ cls: "mp-ox-gn", text: "Belum ada obat. Obat dari daftar Cek interaksi otomatis dimuat di sini." });
		for (const id of s.ids) {
			const d = byId(id, allDrugs(hub.plugin)); if (!d) continue;
			const rr = RENAL[id]; const r = rr ? pickRule(rr, s.g) : undefined; const hp = HEP[id];
			const tone = r?.avoid || (hp && (hp.avoid === "all" || (hp.avoid === "bc" && cp !== "a") || (hp.avoid === "c" && cp === "c"))) ? "is-avoid" : r || (hp && cp !== "a") ? "is-adj" : "is-ok";
			const c = list.createDiv("mp-ox-adj " + tone);
			const h = c.createDiv("mp-ox-adjh"); const nb = h.createEl("button", { cls: "mp-ox-adjn", text: d.name }); nb.onclick = () => openDrug(hub, id);
			const x = h.createEl("button", { cls: "mp-ox-x", text: "✕" }); x.onclick = () => { s.ids = s.ids.filter((y) => y !== id); re(); };
			c.createDiv({ cls: "mp-ox-adjr", text: `🫘 ${r ? r.t : rr ? `eGFR ${s.g}: dosis lazim` : d.renal ? d.renal : "Tidak ada data penyesuaian ginjal khusus"}` });
			if (hp) c.createDiv({ cls: "mp-ox-adjr", text: `🫀 Child-Pugh ${cp.toUpperCase()}: ${hp[cp]}` }); else if (d.hepar && cp !== "a") c.createDiv({ cls: "mp-ox-adjr", text: `🫀 ${d.hepar}` });
		}
		// semua obat yang perlu disesuaikan
		const need = Object.entries(RENAL).filter(([, rs]) => pickRule(rs, s.g)).map(([id]) => id);
		const det = list.createEl("details", { cls: "mp-ox-all" });
		det.createEl("summary", { text: `Semua obat yang perlu disesuaikan pada eGFR ${s.g} (${need.length})` });
		const w = det.createDiv("mp-ox-tags");
		for (const id of need) { const d = byId(id); if (!d) continue; const r = pickRule(RENAL[id], s.g)!; const b = w.createEl("button", { cls: "mp-ox-tag is-link" + (r.avoid ? " is-no" : ""), text: `${r.avoid ? "⛔ " : ""}${d.name}`, attr: { title: r.t } }); b.onclick = () => { if (!s.ids.includes(id)) { s.ids.push(id); re(); } }; }
	};
	drawList();
}

// ================================================================== Konversi
interface KV { cls: string; from: string; dose: number }
export function konversiTab(hub: HubView, el: HTMLElement) {
	const s = store<KV>(hub, "oxConv", () => ({ cls: "steroid", from: "prednison", dose: 40 }));
	const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	el.addClass("mp-ox");
	type It = { id: string; name: string; eq: number; extra?: string };
	const sets: { id: string; name: string; emoji: string; unit: string; note: string; items: It[]; mme?: boolean }[] = [
		{ id: "steroid", name: "Kortikosteroid", emoji: "🧪", unit: "mg", note: "Ekuivalen efek glukokortikoid. Hidrokortison & kortison punya efek mineralokortikoid; deksametason/betametason tidak.", items: STEROIDS.map((x) => ({ id: x.id, name: x.name, eq: x.eq, extra: `${x.dur} · mineralokortikoid ${x.mc}` })) },
		{ id: "opioid", name: "Opioid", emoji: "💊", unit: "", mme: true, note: "Ekuivalen morfin oral (MME). Saat rotasi opioid, KURANGI 25–50% dari dosis hasil hitung (toleransi silang tidak lengkap), lalu titrasi.", items: OPIOIDS.map((x) => ({ id: x.id, name: `${x.name} (${x.unit})`, eq: x.f, extra: x.note })) },
		...CONVS.filter((c) => c.id !== "steroid"),
	];
	const ch = el.createDiv("mp-ox-chips");
	for (const c of [...sets, { id: "insulin", name: "Insulin", emoji: "💉" }]) { const b = ch.createEl("button", { cls: "mp-ox-chip" + (s.cls === c.id ? " is-on" : ""), text: `${c.emoji} ${c.name}` }); b.onclick = () => { s.cls = c.id; const set = sets.find((x) => x.id === c.id); if (set) { s.from = set.items[0].id; s.dose = set.mme ? 30 : set.items[0].eq * 2; } re(); }; }
	if (s.cls === "insulin") { const c = el.createDiv("mp-ox-card"); c.createDiv({ cls: "mp-ox-h", text: "💉 Konversi & inisiasi insulin" }); ul(c, INSULIN_TIPS); insulinCalc(hub, c); return; }
	const set = sets.find((x) => x.id === s.cls) ?? sets[0];
	const from = set.items.find((x) => x.id === s.from) ?? set.items[0];
	const c = el.createDiv("mp-ox-card");
	c.createDiv({ cls: "mp-ox-h", text: `${set.emoji} Dari obat` });
	const sel = c.createDiv("mp-ox-chips");
	for (const it of set.items) { const b = sel.createEl("button", { cls: "mp-ox-chip is-sm" + (it.id === from.id ? " is-on" : ""), text: it.name }); b.onclick = () => { s.from = it.id; re(); }; }
	const dw = c.createDiv("mp-ox-dose");
	const di = dw.createEl("input", { cls: "mp-ox-in is-big", attr: { inputmode: "decimal", "aria-label": "Dosis" } }); di.value = fmtN(s.dose, 2);
	dw.createSpan({ cls: "mp-ox-u", text: set.mme ? (OPIOIDS.find((x) => x.id === from.id)?.unit ?? "") : `${set.unit} ${from.name}` });
	const quick = c.createDiv("mp-ox-chips");
	const mult = set.mme ? [10, 30, 60, 120] : [1, 2, 4, 8].map((k) => from.eq * k);
	for (const q of mult) { const b = quick.createEl("button", { cls: "mp-ox-chip is-sm", text: fmtN(q, 2) }); b.onclick = () => { s.dose = q; di.value = fmtN(q, 2); out(); hub.plugin.requestSave(); }; }
	const res = el.createDiv("mp-ox-convs");
	const out = () => {
		res.empty();
		const base = set.mme ? s.dose * from.eq : s.dose / from.eq;   // MME, atau "unit ekuivalen"
		if (set.mme) { const b = res.createDiv("mp-ox-mme"); b.createDiv({ cls: "mp-ox-cpbig", text: `${fmtN(base, 0)} mg MME/hari` }); b.createDiv({ cls: "mp-ox-gn", text: base >= 90 ? "≥ 90 MME: risiko overdosis tinggi — evaluasi ulang, sediakan nalokson." : base >= 50 ? "≥ 50 MME: tingkatkan kewaspadaan & pemantauan." : "Rentang rendah." }); }
		for (const it of set.items) {
			if (it.id === from.id) continue;
			const v = set.mme ? base / it.eq : base * it.eq;
			const r = res.createDiv("mp-ox-conv");
			r.createDiv({ cls: "mp-ox-cn", text: it.name });
			r.createDiv({ cls: "mp-ox-cv", text: `${fmtN(v, v < 10 ? 2 : 0)}${set.mme ? "" : " " + set.unit}` });
			if (set.mme) r.createDiv({ cls: "mp-ox-cr", text: `mulai ${fmtN(v * 0.5, v < 10 ? 2 : 0)}–${fmtN(v * 0.75, v < 10 ? 2 : 0)} (dikurangi 25–50%)` });
			if (it.extra) r.createDiv({ cls: "mp-ox-ce", text: it.extra });
			if (byId(it.id)) { r.addClass("is-link"); r.onclick = () => openDrug(hub, it.id); }
		}
		res.createDiv({ cls: "mp-ox-gn", text: `ℹ️ ${set.note}` });
	};
	di.oninput = () => { const n = parseFloat(di.value.replace(",", ".")); if (isFinite(n) && n >= 0) { s.dose = n; out(); } };
	di.onchange = () => hub.plugin.requestSave();
	out();
}
function insulinCalc(hub: HubView, el: HTMLElement) {
	const pt = med(hub.plugin).pt;
	const s = store<{ f: number; mode: string; tdd: number }>(hub, "oxIns", () => ({ f: 0.5, mode: "baru", tdd: 30 }));
	const box = el.createDiv("mp-ox-ins");
	const seg = box.createDiv("mp-ox-seg");
	for (const [v, l] of [["baru", "Mulai basal-bolus"], ["nph", "NPH 2× → glargin"], ["iv", "Drip IV → SC"]] as const) { const b = seg.createEl("button", { cls: "mp-ox-segb" + (s.mode === v ? " is-on" : ""), text: l }); b.onclick = () => { s.mode = v; hub.plugin.requestSave(); hub.renderPage(); }; }
	const r = box.createDiv("mp-ox-row");
	const f = r.createDiv("mp-ox-f"); f.createDiv({ cls: "mp-ox-k", text: s.mode === "baru" ? "BB (kg)" : s.mode === "nph" ? "Total NPH/hari (unit)" : "Insulin IV 24 jam terakhir (unit)" });
	const b = f.createDiv("mp-ox-inb"); const i = b.createEl("input", { cls: "mp-ox-in", attr: { inputmode: "decimal" } }); i.value = fmtN(s.mode === "baru" ? pt.w : s.tdd, 1);
	if (s.mode === "baru") { const g = r.createDiv("mp-ox-f"); g.createDiv({ cls: "mp-ox-k", text: "Unit/kg/hari" }); const sg = g.createDiv("mp-ox-seg"); for (const v of [0.3, 0.4, 0.5]) { const bb = sg.createEl("button", { cls: "mp-ox-segb" + (s.f === v ? " is-on" : ""), text: String(v).replace(".", ",") }); bb.onclick = () => { s.f = v; hub.plugin.requestSave(); hub.renderPage(); }; } }
	const o = box.createDiv("mp-ox-insout");
	const out = () => {
		o.empty(); const n = parseFloat(i.value.replace(",", ".")) || 0;
		const tdd = s.mode === "baru" ? n * s.f : s.mode === "nph" ? n * 0.8 : n * 0.8;
		const basal = s.mode === "nph" ? tdd : tdd / 2, bolus = s.mode === "nph" ? 0 : tdd / 2;
		const t = (v: string, l: string) => { const d = o.createDiv("mp-ox-it"); d.createDiv({ cls: "mp-ox-cv", text: v }); d.createDiv({ cls: "mp-ox-k", text: l }); };
		t(`${Math.round(basal)} unit`, "Basal (glargin) 1× sehari"); if (bolus) t(`${Math.round(bolus / 3)} unit × 3`, "Prandial sebelum makan"); t(`${Math.round(tdd)} unit`, "Total/hari");
	};
	i.oninput = () => { const n = parseFloat(i.value.replace(",", ".")); if (isFinite(n)) { if (s.mode === "baru") { pt.w = n; pt.wAuto = false; } else s.tdd = n; out(); } };
	i.onchange = () => hub.plugin.requestSave();
	out();
}

// ================================================================== Tapering
interface TP { type: string; start: number; floor: number; step: number; pct: number; days: number; date: string; name: string }
export function taperTab(hub: HubView, el: HTMLElement) {
	const s = store<TP>(hub, "oxTaper", () => ({ type: "steroid", start: 40, floor: 0, step: 5, pct: 25, days: 7, date: new Date().toISOString().slice(0, 10), name: "Prednison" }));
	const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	el.addClass("mp-ox");
	const presets: Record<string, { n: string; emoji: string; name: string; start: number; step: number; pct: number; days: number; note: string }> = {
		steroid: { n: "Kortikosteroid", emoji: "🧪", name: "Prednison", start: 40, step: 5, pct: 0, days: 7, note: "Terapi < 3 minggu umumnya boleh langsung dihentikan. > 3 minggu/dosis tinggi: turun 5–10 mg/minggu sampai 20 mg, lalu 2,5 mg tiap 1–2 minggu (≤ 7,5 mg = dosis fisiologis — turunkan lebih pelan, waspadai insufisiensi adrenal)." },
		benzo: { n: "Benzodiazepin", emoji: "😴", name: "Diazepam", start: 20, step: 0, pct: 15, days: 14, note: "Ganti ke diazepam ekuivalen (tab Konversi), turunkan 10–25% tiap 2 minggu; bagian akhir lebih pelan. Total 2–6 bulan atau lebih." },
		ad: { n: "Antidepresan", emoji: "🧠", name: "Sertralin", start: 100, step: 0, pct: 25, days: 14, note: "Turunkan 25–50% tiap 2–4 minggu (fluoksetin waktu paruh panjang — bisa lebih cepat). Waspadai gejala putus obat: pusing, 'kesetrum', mudah marah, sulit tidur." },
		custom: { n: "Bebas", emoji: "✍️", name: "Obat", start: 10, step: 2, pct: 0, days: 7, note: "Atur sendiri langkah penurunan." },
	};
	const ch = el.createDiv("mp-ox-chips");
	for (const [k, p] of Object.entries(presets)) { const b = ch.createEl("button", { cls: "mp-ox-chip" + (s.type === k ? " is-on" : ""), text: `${p.emoji} ${p.n}` }); b.onclick = () => { Object.assign(s, { type: k, name: p.name, start: p.start, step: p.step, pct: p.pct, days: p.days, floor: 0 }); re(); }; }
	const P = presets[s.type] ?? presets.custom;
	const c = el.createDiv("mp-ox-card");
	const r = c.createDiv("mp-ox-row");
	const f = (lab: string, val: string | number, on: (v: string) => void, unit = "", w = "90px", type = "text") => { const x = r.createDiv("mp-ox-f"); x.createDiv({ cls: "mp-ox-k", text: lab }); const b = x.createDiv("mp-ox-inb"); const i = b.createEl("input", { cls: "mp-ox-in", attr: { type, inputmode: type === "text" && typeof val === "number" ? "decimal" : "" } }); i.style.width = w; i.value = typeof val === "number" ? fmtN(val, 2) : val; if (unit) b.createSpan({ cls: "mp-ox-u", text: unit }); i.onchange = () => { on(i.value); re(); }; };
	const n = (v: string) => { const x = parseFloat(v.replace(",", ".")); return isFinite(x) ? x : 0; };
	f("Nama obat", s.name, (v) => (s.name = v), "", "130px");
	f("Dosis awal/hari", s.start, (v) => (s.start = n(v)), "mg");
	if (s.type === "steroid" || s.type === "custom") f("Turun tiap langkah", s.step, (v) => (s.step = n(v)), "mg"); else f("Turun tiap langkah", s.pct, (v) => (s.pct = n(v)), "%");
	f("Tiap", s.days, (v) => (s.days = Math.max(1, Math.round(n(v)))), "hari", "70px");
	f("Mulai", s.date, (v) => (s.date = v), "", "140px", "date");
	c.createDiv({ cls: "mp-ox-gn", text: `ℹ️ ${P.note}` });
	// jadwal
	const rows: { from: Date; to: Date; dose: number }[] = [];
	let dose = s.start; let t = new Date(s.date || Date.now()); let guard = 0;
	const round = (x: number) => s.type === "steroid" ? Math.max(0, x >= 7.5 ? Math.round(x / 2.5) * 2.5 : Math.floor(x + 0.01)) : Math.max(0, Math.round(x * 4) / 4);
	while (dose > 0.01 && guard++ < 60) {
		const to = new Date(t.getTime() + (s.days - 1) * 864e5);
		rows.push({ from: t, to, dose });
		let nx: number;
		if (s.type === "steroid") nx = dose > 40 ? dose - 10 : dose > 20 ? dose - Math.max(5, s.step) : dose > 7.5 ? dose - Math.min(2.5, s.step || 2.5) : dose - 1;
		else if (s.type === "custom") nx = dose - Math.max(0.25, s.step);
		else nx = dose * (1 - Math.max(5, s.pct) / 100);
		nx = round(nx);
		if (s.type !== "steroid" && s.type !== "custom" && nx < s.start * 0.1) nx = 0;
		if (nx >= dose) nx = Math.max(0, dose - (s.type === "steroid" ? (dose > 7.5 ? 2.5 : 1) : 0.25));
		dose = nx; t = new Date(to.getTime() + 864e5);
	}
	const end = rows.length ? rows[rows.length - 1].to : new Date();
	const sum = el.createDiv("mp-ox-tsum");
	sum.createDiv({ cls: "mp-ox-cpbig", text: `${rows.length} langkah · selesai ${end.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` });
	const tl = el.createDiv("mp-ox-tl");
	const max = Math.max(...rows.map((x) => x.dose), 1);
	const fd = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
	rows.forEach((x, i) => { const r2 = tl.createDiv("mp-ox-tr"); r2.createDiv({ cls: "mp-ox-ti", text: String(i + 1) }); r2.createDiv({ cls: "mp-ox-td", text: `${fd(x.from)} – ${fd(x.to)}` }); const bw = r2.createDiv("mp-ox-tbw"); const bar = bw.createDiv("mp-ox-tb"); bar.style.width = `${(x.dose / max) * 100}%`; r2.createDiv({ cls: "mp-ox-tv", text: `${fmtN(x.dose, 2)} mg` }); });
	const txt = `Jadwal penurunan ${s.name}\n${rows.map((x, i) => `${i + 1}. ${fd(x.from)}–${fd(x.to)}: ${fmtN(x.dose, 2)} mg/hari`).join("\n")}\nLalu berhenti. Jangan berhenti mendadak; kembali bila lemas berat, pusing, mual-muntah, atau gejala kambuh.`;
	const a = el.createDiv("mp-ox-acts");
	const b1 = a.createEl("button", { cls: "mp-ox-btn is-main", text: "📋 Salin jadwal" }); b1.onclick = () => copyText(txt, "Jadwal tapering disalin");
	const b2 = a.createEl("button", { cls: "mp-ox-btn", text: "💬 Kirim WhatsApp" }); b2.onclick = () => window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`);
}

// ================================================================== Obat program
export function programTab(hub: HubView, el: HTMLElement) {
	el.addClass("mp-ox");
	const c = el.createDiv("mp-ox-card");
	c.createDiv({ cls: "mp-ox-h", text: "🦟 POPM Filariasis (dosis per usia, sekali setahun)" });
	const tb = c.createEl("table", { cls: "mp-ox-table" });
	const h = tb.createEl("tr"); for (const t of ["Usia", "DEC 100 mg", "Albendazol 400 mg"]) h.createEl("th", { text: t });
	for (const [u, a, b] of POPM_FILARIA) { const r = tb.createEl("tr"); r.createEl("td", { text: u }); r.createEl("td", { text: a }); r.createEl("td", { text: b }); }
	c.createDiv({ cls: "mp-ox-gn", text: "Ditunda pada: anak < 2 tahun, ibu hamil, sakit berat, epilepsi tidak terkontrol, usia lanjut lemah. Diminum sesudah makan, di depan petugas. Efek samping ringan (demam, pusing, mual) tanda cacing mati — tidak berbahaya." });
	const a = el.createDiv("mp-ox-card");
	a.createDiv({ cls: "mp-ox-h", text: "🎗️ ARV lini pertama (dewasa & remaja ≥ 30 kg)" });
	ul(a, ["TLD (tenofovir 300 + lamivudin 300 + dolutegravir 50 mg) 1 tablet sekali sehari, mulai secepatnya setelah diagnosis (tunda pada meningitis kriptokokus/TB meningitis).", "Pemberian bersama rifampisin: tambahkan dolutegravir 50 mg 12 jam kemudian (DTG 2× sehari) selama dan 2 minggu setelah OAT.", "Pantau: kreatinin awal, viral load bulan ke-6 & 12 lalu tiap tahun; kepatuhan ≥ 95%.", "Profilaksis kotrimoksazol bila CD4 < 200 atau stadium klinis 3–4."]);
	const t = el.createDiv("mp-ox-card mp-ox-embed");
	t.createDiv({ cls: "mp-ox-h", text: "🧫 TB (OAT KDT), malaria, kusta, rabies — dosis per BB" });
	const box = t.createDiv(); renderTropis(hub, box); box.querySelector(":scope > .mp-k-head")?.remove();
}

// ================================================================== Herbal, jamu & makanan (tab Interaksi)
export function herbalTab(hub: HubView, el: HTMLElement) {
	const s = store<{ k: string; sel: string; q: string }>(hub, "oxHerb", () => ({ k: "semua", sel: "", q: "" }));
	const m = med(hub.plugin); const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	el.addClass("mp-ox");
	const mine = new Set(m.inter);
	const hit = (h: Herb) => h.ids.filter((x) => mine.has(x));
	if (mine.size) {
		const hs = HERBS.filter((h) => hit(h).length);
		const c = el.createDiv("mp-ox-card " + (hs.length ? "is-warn" : "is-okc"));
		c.createDiv({ cls: "mp-ox-h", text: hs.length ? `⚠️ ${hs.length} herbal/makanan perlu diwaspadai untuk obat di daftar Cek interaksi` : "✅ Tidak ada interaksi herbal/makanan penting untuk daftar obat Anda" });
		const w = c.createDiv("mp-ox-tags"); for (const h of hs) { const b = w.createEl("button", { cls: "mp-ox-tag is-link is-" + h.sev, text: `${h.emoji} ${h.name} · ${hit(h).map((x) => byId(x)?.name ?? x).join(", ")}` }); b.onclick = () => { s.sel = h.id; re(); }; }
	}
	const ch = el.createDiv("mp-ox-chips");
	for (const [k, l] of [["semua", "Semua"], ["herbal", "🌿 Herbal & jamu"], ["makanan", "🍽️ Makanan"], ["minuman", "☕ Minuman"]] as const) { const b = ch.createEl("button", { cls: "mp-ox-chip" + (s.k === k ? " is-on" : ""), text: l }); b.onclick = () => { s.k = k; re(); }; }
	const q = el.createEl("input", { cls: "mp-ox-q", attr: { type: "search", placeholder: "Cari herbal/makanan atau nama obat… (kunyit, warfarin)" } }); q.value = s.q;
	const g = el.createDiv("mp-ox-herbs");
	const draw = () => {
		g.empty(); const qq = nrm(s.q).trim();
		const xs = HERBS.filter((h) => (s.k === "semua" || h.kind === s.k) && (!qq || nrm(`${h.name} ${h.eff} ${h.ids.map((x) => byId(x)?.name ?? x).join(" ")}`).includes(qq)));
		for (const h of xs) {
			const open = s.sel === h.id;
			const c = g.createDiv("mp-ox-hc is-" + h.sev + (open ? " is-open" : ""));
			const hh = c.createDiv("mp-ox-hh"); hh.createSpan({ cls: "mp-ox-he", text: h.emoji }); const tt = hh.createDiv(); tt.createDiv({ cls: "mp-ox-hn", text: h.name }); tt.createDiv({ cls: "mp-ox-k", text: `${h.sev === "mayor" ? "🔴 Mayor" : h.sev === "sedang" ? "🟠 Sedang" : "🟡 Minor"} · ${h.ids.length} obat` });
			if (hit(h).length) hh.createSpan({ cls: "mp-ox-mine", text: "obat Anda" });
			hh.onclick = () => { s.sel = open ? "" : h.id; re(); };
			if (!open) continue;
			c.createDiv({ cls: "mp-ox-gn", text: `Efek: ${h.eff}` }); c.createDiv({ cls: "mp-ox-act", text: `Saran: ${h.act}` });
			const w = c.createDiv("mp-ox-tags"); for (const id of h.ids) { const d = byId(id); if (!d) continue; const b = w.createEl("button", { cls: "mp-ox-tag is-link" + (mine.has(id) ? " is-no" : ""), text: d.name }); b.onclick = () => openDrug(hub, id); }
		}
	};
	q.oninput = () => { s.q = q.value; draw(); };
	draw();
}

/** Peringatan QT untuk daftar obat (dipakai Cek interaksi & Resep). */
export function qtAlert(el: HTMLElement, ids: string[]) {
	const { known, poss } = qtList(ids);
	if (known.length + poss.length < 2 || !known.length) return;
	const c = el.createDiv("mp-ox-qtal");
	c.createDiv({ cls: "mp-ox-h", text: `💓 ${known.length + poss.length} obat pemanjang QT dalam satu resep` });
	c.createDiv({ cls: "mp-ox-gn", text: `${[...known, ...poss].map((x) => byId(x)?.name ?? x).join(", ")}. Risiko torsades de pointes bertambah — pilih alternatif bila bisa; bila tetap diberikan: EKG (QTc), koreksi kalium & magnesium, hindari pada QTc > 500 ms.` });
}

// ================================================================== Bandingkan obat
export function addCompare(hub: HubView, id: string) { const s = fst(hub); if (!s.cmp.includes(id)) s.cmp = [...s.cmp, id].slice(-4); hub.plugin.requestSave(); new Notice(`Ditambahkan ke perbandingan (${s.cmp.length}/4)`); }
export function renderCompare(hub: HubView, el: HTMLElement) {
	const s = fst(hub); const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	const all = allDrugs(hub.plugin);
	el.addClass("mp-ox");
	const top = el.createDiv("mp-ox-card");
	top.createDiv({ cls: "mp-ox-h", text: "Bandingkan 2–4 obat" });
	const q = top.createEl("input", { cls: "mp-ox-q", attr: { type: "search", placeholder: "Tambah obat… (mis. amlodipin, nifedipin)" } });
	const sug = top.createDiv("mp-ox-tags");
	q.oninput = () => { sug.empty(); const qq = nrm(q.value).trim(); if (qq.length < 2) return; for (const d of all.filter((x) => nrm(`${x.name} ${(x.alias ?? []).join(" ")}`).includes(qq) && !s.cmp.includes(x.id)).slice(0, 8)) { const b = sug.createEl("button", { cls: "mp-ox-tag is-link", text: "+ " + d.name }); b.onclick = () => { s.cmp = [...s.cmp, d.id].slice(-4); re(); }; } };
	const ds = s.cmp.map((id) => byId(id, all)).filter((x): x is Drug => !!x);
	if (ds.length) {
		const w = top.createDiv("mp-ox-tags"); for (const d of ds) { const b = w.createEl("button", { cls: "mp-ox-tag is-sel", text: `✕ ${d.name}` }); b.onclick = () => { s.cmp = s.cmp.filter((x) => x !== d.id); re(); }; }
		if (ds.length === 1) { const same = all.filter((x) => x.cls === ds[0].cls && x.id !== ds[0].id).slice(0, 6); if (same.length) { const w2 = top.createDiv("mp-ox-tags"); w2.createSpan({ cls: "mp-ox-k", text: "Satu golongan:" }); for (const x of same) { const b = w2.createEl("button", { cls: "mp-ox-tag is-link", text: "+ " + x.name }); b.onclick = () => { s.cmp = [...s.cmp, x.id].slice(-4); re(); }; } } }
	}
	if (ds.length < 2) { el.createDiv({ cls: "mp-ox-empty", text: "Pilih minimal 2 obat. Bisa juga dari halaman obat → ⋯ → Bandingkan." }); return; }
	const cv = store<{ diff: boolean }>(hub, "oxCmpView", () => ({ diff: false })), md: string[] = [`| | ${ds.map((d) => d.name).join(" | ")} |`, `|---|${ds.map(() => "---").join("|")}|`], tbl: string[][] = [];
	const tl = el.createDiv("mp-dzc-tools"); const b1 = tl.createEl("button", { cls: "mp-dzc-tool" + (cv.diff ? " is-on" : ""), text: cv.diff ? "Tampilkan semua baris" : "Hanya perbedaan", attr: { type: "button", "aria-pressed": String(cv.diff) } }); b1.onclick = () => { cv.diff = !cv.diff; re(); };
	tl.createEl("button", { cls: "mp-dzc-tool", text: "Salin Markdown", attr: { type: "button" } }).onclick = () => { void navigator.clipboard?.writeText(md.join("\n")).then(() => new Notice("Tabel perbandingan disalin (Markdown)")); };
	if (ds.length > 1) tl.createEl("button", { cls: "mp-dzc-tool", text: "Urutan ⇄", attr: { type: "button", title: "Pindahkan kolom pertama ke akhir" } }).onclick = () => { s.cmp = [...s.cmp.slice(1), s.cmp[0]]; re(); };
	tl.createEl("button", { cls: "mp-dzc-tool", text: "Ekspor PDF", attr: { type: "button" } }).onclick = () => void comparePdf(hub.plugin, { title: `Perbandingan ${ds.map((d) => d.name).join(" vs ")}`, heads: ds.map((d) => d.name), rows: tbl, note: "Data dari database obat MedPro. Tabel ini tidak menetapkan obat terbaik dan tidak menyatakan obat-obat ini setara/dapat saling menggantikan. Tanda \u2013 berarti data belum tersedia." + (cv.diff ? " Hanya baris yang berbeda yang ditampilkan." : "") });
	tl.createSpan({ cls: "mp-dzc-tn", text: `${ds.length}/4 obat · tidak menetapkan obat terbaik` });
	const tb = el.createDiv("mp-ox-cmpt"); tb.style.setProperty("--n", String(ds.length));
	const row = (lab: string, f: (d: Drug) => string | HTMLElement | void, cls = "") => { const vs = ds.map((d) => f(d)), txt = vs.map((v) => (typeof v === "string" ? v || "–" : "–")); if (lab && cv.diff && txt.every((t) => t === txt[0])) return; if (lab) md.push(`| ${lab} | ${txt.map((t) => t.replace(/\|/g, "/")).join(" | ")} |`); if (lab) tbl.push([lab, ...txt]); tb.createDiv({ cls: "mp-ox-cl " + cls, text: lab }); for (const t of txt) tb.createDiv({ cls: "mp-ox-cc " + cls, text: t }); };
	row("", (d) => d.name, "is-head");
	row("Golongan", (d) => d.cls);
	row("Sediaan", (d) => d.preps.map((p) => p.label).join(" · "));
	row("Indikasi", (d) => d.ind.slice(0, 4).join(" · "));
	row("Dosis dewasa", (d) => d.regs.filter((r) => r.who === "dewasa").slice(0, 2).map((r) => `${r.label}: ${regText(r)}`).join(" | ") || "–");
	row("Dosis anak", (d) => d.regs.filter((r) => r.who === "anak").slice(0, 2).map((r) => `${r.label}: ${regText(r)}`).join(" | ") || "Tidak ada");
	row("Mekanisme", (d) => d.mech ?? "Belum tersedia");
	row("Peringatan", (d) => d.warn.slice(0, 3).join(" · ") || "Belum tersedia");
	row("Pemantauan", (d) => d.monitor ?? MON.find((m) => m.ids.includes(d.id))?.mon.join(" · ") ?? labelDari(d.id)?.pantau.join(" · ") ?? "Belum tersedia");
	if (ds.some((d) => labelDari(d.id))) for (const [t, k] of [["Waktu paruh (label FDA)", "t12"], ["Kadar puncak (label FDA)", "tmax"], ["Makanan (label FDA)", "makan"]] as const) row(t, (d) => labelDari(d.id)?.[k] || "Belum tersedia");
	row("Interaksi berat", (d) => ixOf(d, all).filter((x) => x.rule.sev === "kontra" || x.rule.sev === "mayor").slice(0, 6).map((x) => x.other.name).join(", ") || "Tidak tercatat");
	row("Kontraindikasi", (d) => d.ci.slice(0, 3).join(" · "));
	row("Efek samping", (d) => d.se.slice(0, 4).join(" · "));
	row("Kehamilan", (d) => d.preg);
	row("Menyusui", (d) => ({ aman: "✅ Aman", hati: "⚠️ Hati-hati", hindari: "⛔ Hindari" })[lactCat(d)]);
	row("Ginjal", (d) => (RENAL[d.id] ? [...RENAL[d.id]].sort((a, b) => b.lt - a.lt).map((r) => r.t).join(" · ") : d.renal ?? "Belum tersedia"));
	row("Hati", (d) => (HEP[d.id] ? `B: ${HEP[d.id].b} · C: ${HEP[d.id].c}` : d.hepar ?? "Belum tersedia"));
	row("QT", (d) => (QT_KNOWN.has(d.id) ? "Dikenal ↑" : QT_POSS.has(d.id) ? "Kondisional" : "–"));
	row("Status", (d) => [fornasOf(hub, d.id) === "fktp" ? "Fornas FKTP" : fornasOf(hub, d.id) === "fkrtl" ? "Fornas FKRTL" : "", regStatus(d.id)?.t ?? "", HIGH_ALERT[d.id] ? "High-alert" : ""].filter(Boolean).join(" · ") || "–");
	const a = el.createDiv("mp-ox-acts");
	for (const d of ds) { const b = a.createEl("button", { cls: "mp-ox-btn", text: `Buka ${d.name} →` }); b.onclick = () => openDrug(hub, d.id); }
}

// ================================================================== Formularium & stok klinik
export function renderFormularium(hub: HubView, el: HTMLElement) {
	const s = fst(hub); const st = store<{ q: string; f: string }>(hub, "oxForm", () => ({ q: "", f: "semua" }));
	const re = () => { hub.plugin.requestSave(); hub.renderPage(); };
	const all = allDrugs(hub.plugin);
	el.addClass("mp-ox");
	const top = el.createDiv("mp-ox-card");
	top.createDiv({ cls: "mp-ox-h", text: "🏥 Formularium & stok klinik saya" });
	top.createDiv({ cls: "mp-ox-gn", text: "Status Fornas terisi otomatis sebagai PERKIRAAN awal — ubah sesuai e-Fornas & formularium faskes Anda. Nyalakan mode stok untuk menandai obat yang tersedia; obat kosong akan diberi saran pengganti di halaman obat." });
	const sw = top.createDiv("mp-ox-sw" + (s.stokOn ? " is-on" : "")); sw.createDiv({ cls: "mp-ox-swt", text: "📦 Mode stok klinik" }); const tg = sw.createDiv("mp-ox-tg"); tg.createDiv("mp-ox-knob"); sw.onclick = () => { s.stokOn = !s.stokOn; re(); };
	const nStok = Object.values(s.stok).filter(Boolean).length;
	if (s.stokOn) top.createDiv({ cls: "mp-ox-k", text: `${nStok} obat ditandai tersedia` });
	const ch = el.createDiv("mp-ox-chips");
	for (const [k, l] of [["semua", "Semua"], ["fktp", "Fornas FKTP"], ["fkrtl", "Fornas FKRTL"], ["non", "Non-Fornas/belum diisi"], ...(s.stokOn ? [["ada", "📦 Tersedia"], ["kosong", "Kosong"]] : [])] as [string, string][]) { const b = ch.createEl("button", { cls: "mp-ox-chip" + (st.f === k ? " is-on" : ""), text: l }); b.onclick = () => { st.f = k; re(); }; }
	const q = el.createEl("input", { cls: "mp-ox-q", attr: { type: "search", placeholder: "Cari obat…" } }); q.value = st.q;
	const list = el.createDiv("mp-ox-fl");
	const draw = () => {
		list.empty(); const qq = nrm(st.q).trim();
		const xs = all.filter((d) => { const f = fornasOf(hub, d.id); if (st.f === "fktp" && f !== "fktp") return false; if (st.f === "fkrtl" && f !== "fkrtl") return false; if (st.f === "non" && (f === "fktp" || f === "fkrtl")) return false; if (st.f === "ada" && !s.stok[d.id]) return false; if (st.f === "kosong" && s.stok[d.id]) return false; return !qq || nrm(d.name).includes(qq); }).slice(0, 120);
		for (const d of xs) {
			const r = list.createDiv("mp-ox-fr");
			const nb = r.createEl("button", { cls: "mp-ox-frn", text: d.name }); nb.onclick = () => openDrug(hub, d.id);
			const sg = r.createDiv("mp-ox-seg is-sm"); const cur = fornasOf(hub, d.id) || "non";
			for (const [v, l] of [["fktp", "FKTP"], ["fkrtl", "FKRTL"], ["non", "–"]] as const) { const b = sg.createEl("button", { cls: "mp-ox-segb" + (cur === v ? " is-on" : ""), text: l }); b.onclick = () => { s.fornas[d.id] = v; hub.plugin.requestSave(); draw(); }; }
			if (s.stokOn) { const b = r.createEl("button", { cls: "mp-ox-stk" + (s.stok[d.id] ? " is-on" : ""), text: s.stok[d.id] ? "📦 Ada" : "Kosong" }); b.onclick = () => { s.stok[d.id] = !s.stok[d.id]; hub.plugin.requestSave(); draw(); }; }
		}
		if (!xs.length) list.createDiv({ cls: "mp-ox-empty", text: "Tidak ada obat." });
	};
	q.oninput = () => { st.q = q.value; draw(); };
	draw();
}

// ================================================================== Pindai kemasan (OCR)
export function scanPack(hub: HubView) {
	const inp = document.body.createEl("input", { attr: { type: "file", accept: "image/*", capture: "environment" } });
	inp.style.display = "none";
	inp.onchange = async () => {
		const f = inp.files?.[0]; inp.remove(); if (!f) return;
		const n = new Notice("📷 Membaca kemasan…", 0);
		try {
			const { ocrImage } = await import("./ocr");
			const text = await ocrImage(f, (p) => n.setMessage(`📷 Membaca kemasan… ${Math.round(p * 100)}%`));
			n.hide();
			const hits = matchDrugs(hub, text);
			if (!hits.length) { new Notice("Tidak menemukan nama obat pada foto. Coba foto lebih dekat & terang, fokus pada nama obat."); return; }
			if (hits.length === 1) { openDrug(hub, hits[0].id); new Notice(`✅ Terdeteksi: ${hits[0].name}`); return; }
			SCAN_HITS = hits.slice(0, 8).map((h) => h.id); hub.renderPage();
			new Notice(`Ditemukan ${hits.length} kemungkinan — pilih di atas daftar obat.`);
		} catch (e) { n.hide(); new Notice("Gagal membaca foto: " + (e as Error).message); }
	};
	inp.click();
}
export let SCAN_HITS: string[] = [];
export function clearScan() { SCAN_HITS = []; }
function matchDrugs(hub: HubView, text: string): Drug[] {
	const t = " " + nrm(text).replace(/\s+/g, " ") + " ";
	const all = allDrugs(hub.plugin);
	const score = new Map<string, number>();
	const bump = (id: string, v: number) => score.set(id, (score.get(id) ?? 0) + v);
	for (const d of all) {
		for (const nm of [d.name.split(/[ (]/)[0], ...(d.alias ?? [])]) { const k = nrm(nm).trim(); if (k.length >= 4 && t.includes(" " + k)) bump(d.id, k.length); }
	}
	for (const [id, bs] of Object.entries(MEREK)) for (const b of bs) { const k = nrm(b.replace(/\(.*\)/, "")).trim(); if (k.length >= 4 && t.includes(" " + k + " ")) bump(id, k.length + 3); }
	return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => all.find((d) => d.id === id)!).filter(Boolean);
}
export function scanBanner(hub: HubView, el: HTMLElement) {
	if (!SCAN_HITS.length) return;
	const c = el.createDiv("mp-ox-scan");
	const h = c.createDiv("mp-ox-h"); h.setText("📷 Hasil pindai kemasan — pilih obat:");
	const x = h.createEl("button", { cls: "mp-ox-x", text: "✕" }); x.onclick = () => { clearScan(); hub.renderPage(); };
	const w = c.createDiv("mp-ox-tags"); for (const id of SCAN_HITS) { const d = byId(id, allDrugs(hub.plugin)); if (!d) continue; const b = w.createEl("button", { cls: "mp-ox-tag is-link", text: d.name }); b.onclick = () => { clearScan(); openDrug(hub, id); }; }
}
export function icon(el: HTMLElement, name: string) { const s = el.createSpan(); setIcon(s, name); return s; }
export type { X };
