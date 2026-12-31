/**
 * MedPro 1.2 — Obstetri: HPL & usia kehamilan (Naegele/USG), partograf digital (WHO/APN), ringkasan ANC 10T,
 * skor Bishop, taksiran berat janin, dan keamanan obat pada kehamilan & menyusui (dari database obat MedPro).
 * Sumber: Buku Saku Pelayanan Kesehatan Ibu (Kemenkes/WHO 2013), Pedoman ANC Terpadu Kemenkes 2020, ACOG CO 700 (2017), Williams Obstetrics 26th ed.
 */
import { isianObjek } from "./shell/state";
import { ambilTab } from "./f9/galeri";
import { perjalananHamil } from "./f9/hamil";
import { studioPartograf } from "./f9/partograf";
import { DRAF_HIS } from "./instruments/hitung/his";
import { bukaAlatIP } from "./instruments/ui/umum";
import { OBS_EMERG } from "./f-g5";
import { md } from "./f-ref";
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { renderKb, renderKspr } from "./f-kspr";
import { addCpptNote, patientById, patientSelect } from "./f-common";
import { alertBox, backBar, badge, btn, bullets, card, checklist, empty, fmtN, grid, iconBtn, kv, lineChart, listItem, note, num, pageHead, pdfBuild, pdfSave, result, save, seg, select, store, table, tabs, text, tgl, toggle, Tone, uid } from "./kit";
import { allDrugs, drugPicker } from "./medis";
import { PCAT, lactCat, pregCat } from "./f-preg";
import { renderObsDose } from "./f-obsdose";
import type { Drug } from "./med-data";
import { tanya } from "./ui/ds";

const DAY = 864e5;
const ui = { tab: "hpl", hpht: "", usgDate: "", usgW: NaN, usgD: 0, part: "", tfu: NaN, pap: false, bishop: [-1, -1, -1, -1, -1], drug: "", baru: { name: "", gr: "" } }; isianObjek("obs", ui, "hpht usgDate usgW usgD part tfu pap bishop drug baru");
interface PRow { id: string; t: number; dil: number; desc: number; djj: number; his: number; hisDur: number; ket: string; mol: string; n: number; td: string; s: number; urin: string; obat: string }
interface Parto { id: string; pid: string; name: string; start: number; g: string; rows: PRow[]; done?: boolean }
interface OS { partos: Parto[]; anc: Record<string, boolean> }
const os = (hub: HubView) => store<OS>(hub, "obs", () => ({ partos: [], anc: {} }));
const gaOf = (lmp: Date, at = new Date()) => { const d = Math.floor((at.getTime() - lmp.getTime()) / DAY); return { w: Math.floor(d / 7), d: d % 7, days: d }; };
const addD = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

export function renderObs(hub: HubView, el: HTMLElement) {
	const t9 = ambilTab(hub, "mobstetri"); if (t9) ui.tab = t9;
	const s = os(hub);
	pageHead(el, { icon: "baby", title: "Obstetri", sub: "HPL & usia kehamilan, partograf digital, ringkasan ANC, skor Poedji Rochjati, KB (kriteria WHO), skor Bishop, taksiran berat janin, dan keamanan obat pada kehamilan & menyusui", color: "#db2777" });
	if (DRAF_HIS.part && s.partos.some((p) => p.id === DRAF_HIS.part)) { ui.tab = "parto"; ui.part = DRAF_HIS.part; }
	tabs(el, [{ id: "hpl", label: "HPL & UK", icon: "calendar-heart" }, { id: "hamil", label: "Perjalanan kehamilan", icon: "heart-handshake" }, { id: "parto", label: "Partograf", icon: "chart-line", n: s.partos.filter((p) => !p.done).length }, { id: "partograf", label: "Studio partograf", icon: "chart-spline" }, { id: "anc", label: "ANC", icon: "clipboard-list" }, { id: "kspr", label: "Skor Poedji Rochjati", icon: "list-checks" }, { id: "kb", label: "KB", icon: "shield-check" }, { id: "bishop", label: "Bishop & TBJ", icon: "gauge" }, { id: "obat", label: "Obat hamil/menyusui", icon: "pill" }, { id: "dosis", label: "Dosis obstetri", icon: "calculator" }, { id: "darurat", label: "Kegawatan obstetri", icon: "siren" }], ui.tab, (id) => { ui.tab = id; ui.part = ""; hub.renderPage(); });
	({ hpl, hamil: (h: HubView, e: HTMLElement) => perjalananHamil(h, e.createDiv()), partograf: (h: HubView, e: HTMLElement) => studioPartograf(h, e.createDiv()), parto, anc, bishop, obat, dosis: (h: HubView, e: HTMLElement) => renderObsDose(h, e), kspr: (h: HubView, e: HTMLElement) => renderKspr(h, e), kb: (h: HubView, e: HTMLElement) => renderKb(h, e), darurat: (_h: HubView, e: HTMLElement) => obsEmerg(e) } as Record<string, (h: HubView, e: HTMLElement, s: OS) => void>)[ui.tab](hub, el, s);
}

/** Kegawatan obstetri: simulasi langkah distosia bahu (HELPERR), prolaps tali pusat, persalinan sungsang. */
function obsEmerg(el: HTMLElement) { md(el, OBS_EMERG); }

/** HPL dari HPHT (Naegele) dan USG; USG dipakai bila selisihnya melebihi batas ACOG menurut usia kehamilan saat USG. */
export function tentukanHpl(hpht: string, usgDate: string, usgW: number, usgD: number): { edd: Date | null; src: string } {
	const lmp = hpht ? new Date(hpht) : null; let edd: Date | null = lmp && !isNaN(lmp.getTime()) ? addD(lmp, 280) : null, src = "Naegele (HPHT + 280 hari)";
	if (usgDate && isFinite(usgW)) {
		const ud = new Date(usgDate), gaUsg = usgW * 7 + usgD, eddUsg = addD(ud, 280 - gaUsg);
		if (edd) { const diff = Math.abs(Math.round((ud.getTime() - lmp!.getTime()) / DAY) - gaUsg), lim = gaUsg < 9 * 7 ? 5 : gaUsg < 14 * 7 ? 7 : gaUsg < 16 * 7 ? 7 : gaUsg < 22 * 7 ? 10 : gaUsg < 28 * 7 ? 14 : 21; if (diff > lim) { edd = eddUsg; src = `USG (selisih ${diff} hari > ${lim} hari → pakai USG, ACOG)`; } else src = `HPHT (selisih dengan USG ${diff} hari ≤ ${lim} hari)`; } else { edd = eddUsg; src = "USG"; }
	} return { edd, src };
}
export const JADWAL_HAMIL: [number, number, string][] = [[11, 14, "USG skrining: NT, konfirmasi UK & jumlah janin"], [16, 20, "Gerak janin mulai terasa (quickening)"], [18, 22, "USG anomali/morfologi"], [24, 28, "Skrining DM gestasional (TTGO 75 g)"], [27, 36, "Vaksin Tdap (bila tersedia); Td sesuai status T"], [28, 28, "Mulai hitung gerak janin; Rh(−): anti-D"], [36, 37, "Penilaian presentasi, rencana persalinan & P4K"], [40, 41, "Evaluasi kesejahteraan janin; pertimbangkan induksi ≥ 41 mgg"]];
export const BAHAYA_HAMIL = ["Perdarahan per vaginam", "Sakit kepala hebat, pandangan kabur, kejang, bengkak wajah/tangan", "Demam tinggi", "Keluar air ketuban sebelum waktunya", "Gerak janin berkurang (< 10 kali dalam 12 jam)", "Muntah terus-menerus, tidak bisa makan", "Sesak napas, nyeri perut hebat"];

// ------------------------------------------------------------------ HPL
function hpl(hub: HubView, el: HTMLElement) {
	const b = card(el, { title: "Hari pertama haid terakhir (HPHT)", icon: "calendar" });
	const r = b.createDiv("mp-k-row");
	text(r, "HPHT", ui.hpht, (v) => { ui.hpht = v; upd(); }, { type: "date", w: "160px" });
	const u = card(el, { title: "Koreksi dengan USG (opsional)", icon: "scan", sub: "USG trimester 1 (CRL) paling akurat" });
	const r2 = u.createDiv("mp-k-row");
	text(r2, "Tanggal USG", ui.usgDate, (v) => { ui.usgDate = v; upd(); }, { type: "date", w: "160px" });
	num(r2, "UK menurut USG", ui.usgW, (v) => { ui.usgW = v; upd(); }, { unit: "minggu", w: "130px" });
	num(r2, "+ hari", ui.usgD, (v) => { ui.usgD = isFinite(v) ? v : 0; upd(); }, { unit: "hari", w: "100px" });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const { edd, src } = tentukanHpl(ui.hpht, ui.usgDate, ui.usgW, ui.usgD);
		if (!edd) { note(out, "Isi HPHT atau data USG.", "blue"); return; }
		const lmpE = addD(edd, -280);
		const ga = gaOf(lmpE);
		const tri = ga.w < 14 ? "Trimester 1" : ga.w < 28 ? "Trimester 2" : "Trimester 3";
		const g = grid(out, 170);
		result(g, { label: "HPL", value: tgl(edd), sub: src, icon: "baby", tone: "violet", big: true });
		result(g, { label: "Usia kehamilan", value: ga.days < 0 ? "–" : `${ga.w} mgg ${ga.d} hr`, sub: tri + (ga.w >= 37 ? (ga.w >= 42 ? " · postterm" : ga.w >= 41 ? " · late term" : " · aterm") : ga.w >= 24 ? " · preterm bila lahir sekarang" : ""), icon: "calendar-clock" });
		result(g, { label: "Sisa waktu", value: `${Math.max(0, Math.round((edd.getTime() - Date.now()) / DAY))} hari`, icon: "hourglass" });
		const bar = out.createDiv("mp-obs-bar"); const f = bar.createDiv("mp-obs-bar-f"); f.style.width = Math.min(100, (ga.days / 280) * 100) + "%";
		for (const w of [14, 28, 37, 40]) { const m = bar.createDiv("mp-obs-bar-m"); m.style.left = (w * 7 / 280) * 100 + "%"; m.setText(w + ""); }
		const ms = JADWAL_HAMIL;
		table(card(out, { title: "Jadwal penting kehamilan", icon: "calendar-range" }), ["Usia kehamilan", "Tanggal", "Kegiatan"], ms.map(([a, z, t]) => [a === z ? `${a} mgg` : `${a}–${z} mgg`, a === z ? tgl(addD(lmpE, a * 7)) : `${tgl(addD(lmpE, a * 7))} – ${tgl(addD(lmpE, z * 7))}`, t]));
	};
	upd();
}

// ------------------------------------------------------------------ PARTOGRAF
function parto(hub: HubView, el: HTMLElement, s: OS) {
	const p = s.partos.find((x) => x.id === ui.part);
	if (!p) {
		const b = card(el, { title: "Partograf baru", icon: "plus", sub: "Mulai saat fase aktif (pembukaan ≥ 4 cm) sesuai APN" });
		let pid = ""; const B = ui.baru;
		const r = b.createDiv("mp-k-row");
		patientSelect(r, hub, "", (v) => { pid = v; const pt = patientById(hub, v); if (pt && !B.name) { B.name = pt.name; nm.value = pt.name; } }, "Pasien CPPT (opsional)");
		const nm = text(r, "Nama ibu / inisial", B.name, (v) => (B.name = v));
		text(r, "G P A", B.gr, (v) => (B.gr = v), { ph: "G2P1A0", w: "110px" });
		btn(b, "Mulai partograf", "play", () => { if (!B.name.trim()) { new Notice("Isi nama/inisial ibu."); return; } const x: Parto = { id: uid(), pid, name: B.name, g: B.gr, start: Date.now(), rows: [] }; s.partos.unshift(x); ui.baru = { name: "", gr: "" }; ui.part = x.id; save(hub); hub.renderPage(); }, "primary");
		if (!s.partos.length) { empty(el, "chart-line", "Belum ada partograf", "Partograf membantu mendeteksi persalinan lama (melewati garis waspada/bertindak)."); return; }
		for (const x of s.partos) { const last = x.rows[x.rows.length - 1]; listItem(el, { icon: "baby", title: `${x.name} ${x.g ? "· " + x.g : ""}`, sub: `Mulai ${tgl(x.start, true)} · ${x.rows.length} pemeriksaan${last ? " · pembukaan " + last.dil + " cm" : ""}`, right: x.done ? "Selesai" : "Aktif", tone: x.done ? undefined : "green", on: () => { ui.part = x.id; hub.renderPage(); } }); }
		return;
	}
	backBar(el, "Semua partograf", () => { ui.part = ""; hub.renderPage(); });
	const head = card(el, { title: `Partograf ${p.name}`, icon: "chart-line", sub: `${p.g} · mulai ${tgl(p.start, true)}`, right: (h) => { iconBtn(h, "file-down", "PDF", () => void partoPdf(hub, p)); iconBtn(h, "trash-2", "Hapus", async () => { if (await tanya("Hapus partograf ini?")) { s.partos = s.partos.filter((x) => x.id !== p.id); ui.part = ""; save(hub); hub.renderPage(); } }); } });
	// grafik
	const act = p.rows.filter((r) => r.dil >= 4);
	const t0 = act[0]?.t; const d0 = act[0]?.dil ?? 4;
	const hrs = (t: number) => (t - (t0 ?? p.start)) / 36e5;
	const series = [{ name: "Pembukaan (cm)", color: "#db2777", pts: p.rows.map((r) => [hrs(r.t), r.dil] as [number, number]) }, { name: "Penurunan kepala (/5)", color: "#2563eb", pts: p.rows.filter((r) => r.desc >= 0).map((r) => [hrs(r.t), r.desc * 2] as [number, number]), dash: true }];
	if (t0 !== undefined) { const end = 10 - d0; series.push({ name: "Garis waspada", color: "#f59e0b", pts: [[0, d0], [end, 10]], dash: true }); series.push({ name: "Garis bertindak", color: "#dc2626", pts: [[4, d0], [4 + end, 10]], dash: true }); }
	lineChart(head, series, { h: 240, yMin: 0, yMax: 10, xFmt: (x) => fmtN(x, 1) + " j", yFmt: (y) => fmtN(y, 0) });
	head.createDiv({ cls: "mp-k-muted", text: "Penurunan kepala digambar ×2 agar sejajar skala 0–10 (5/5 = 10)." });
	// peringatan
	const last = p.rows[p.rows.length - 1];
	const warn: [Tone, string][] = [];
	if (last && t0 !== undefined) {
		const expAlert = d0 + hrs(last.t), expAction = d0 + hrs(last.t) - 4;
		if (last.dil < expAction && last.dil < 10) warn.push(["red", "Melewati GARIS BERTINDAK — evaluasi penyebab (power/passage/passenger), rujuk/tindakan (augmentasi, SC) sesuai kewenangan."]);
		else if (last.dil < expAlert - 0.01 && last.dil < 10) warn.push(["amber", "Melewati garis waspada — pantau lebih ketat, nilai kontraksi & hidrasi; fasilitas dasar: rujuk."]);
	}
	if (last) {
		if (last.djj && (last.djj < 120 || last.djj > 160)) warn.push(["red", `DJJ ${last.djj}x/menit di luar 120–160 → posisi miring kiri, O₂, hentikan oksitosin, nilai ulang 10 menit; bila menetap → gawat janin, persiapan persalinan segera/rujuk.`]);
		if (/M/.test(last.ket)) warn.push(["amber", "Air ketuban bercampur mekonium — pantau DJJ lebih sering, siapkan resusitasi neonatus."]);
		if (/[23]/.test(last.mol)) warn.push(["amber", "Molase +2/+3 — curigai disproporsi kepala-panggul."]);
		if (last.his > 0 && last.his < 2 && last.dil >= 4) warn.push(["amber", "Kontraksi < 2 kali/10 menit pada fase aktif — inersia uteri? Pertimbangkan augmentasi sesuai indikasi."]);
		const [sys] = (last.td || "").split("/").map((x) => parseInt(x));
		if (sys >= 140) warn.push(["red", `TD ${last.td} — curigai preeklamsia: cek proteinuria, pertimbangkan MgSO₄.`]);
		if (last.s >= 38) warn.push(["red", `Suhu ${last.s} °C — curigai infeksi intrapartum (korioamnionitis).`]);
	}
	if (p.rows.length && t0 === undefined) warn.push(["blue", "Fase laten (< 4 cm). Fase laten > 8 jam = memanjang."]);
	for (const [t, w] of warn) alertBox(el, t, w, []);
	// input
	const f = card(el, { title: "Catat pemeriksaan", icon: "plus", sub: "Pembukaan/penurunan tiap 4 jam (lebih sering bila perlu); DJJ & kontraksi tiap 30 menit" });
	const row: PRow = { id: uid(), t: Date.now(), dil: last?.dil ?? 4, desc: last?.desc ?? 5, djj: 140, his: 3, hisDur: 40, ket: last?.ket ?? "U", mol: "0", n: 88, td: "", s: 36.8, urin: "", obat: "" };
	if (DRAF_HIS.part === p.id) { row.his = DRAF_HIS.his ?? row.his; row.hisDur = DRAF_HIS.dur ?? row.hisDur; note(f, `Kontraksi dan lamanya diisi dari Pencatat kontraksi, ${tgl(DRAF_HIS.t ?? Date.now(), true)}. Lengkapi isian lain lalu simpan.`, "blue"); DRAF_HIS.part = undefined; }
	btn(f.createDiv("mp-k-row"), "Catat kontraksi dengan waktu", "timer", () => bukaAlatIP(hub, "his", { pid: p.pid }), "soft");
	const r1 = f.createDiv("mp-k-row");
	text(r1, "Jam", new Date(row.t - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16), (v) => { const d = new Date(v); if (!isNaN(d.getTime())) row.t = d.getTime(); }, { type: "datetime-local", w: "200px" });
	num(r1, "Pembukaan", row.dil, (v) => (row.dil = v), { unit: "cm", w: "110px" });
	num(r1, "Penurunan", row.desc, (v) => (row.desc = v), { unit: "/5", w: "100px" });
	num(r1, "DJJ", row.djj, (v) => (row.djj = v), { unit: "x/mnt", w: "110px" });
	const r2 = f.createDiv("mp-k-row");
	num(r2, "Kontraksi", row.his, (v) => (row.his = v), { unit: "/10 mnt", w: "120px" });
	num(r2, "Lama", row.hisDur, (v) => (row.hisDur = v), { unit: "detik", w: "100px" });
	select(r2, "Ketuban", [["U", "U — utuh"], ["J", "J — jernih"], ["M", "M — mekonium"], ["D", "D — darah"], ["K", "K — kering"]], row.ket, (v) => (row.ket = v), { w: "150px" });
	select(r2, "Molase", [["0", "0"], ["1", "+1"], ["2", "+2"], ["3", "+3"]], "0", (v) => (row.mol = v), { w: "90px" });
	const r3 = f.createDiv("mp-k-row");
	num(r3, "Nadi", row.n, (v) => (row.n = v), { unit: "x/mnt", w: "100px" });
	text(r3, "TD", "", (v) => (row.td = v), { ph: "120/80", w: "100px" });
	num(r3, "Suhu", row.s, (v) => (row.s = v), { unit: "°C", w: "100px" });
	text(r3, "Urin (vol/protein/aseton)", "", (v) => (row.urin = v), { w: "160px" });
	text(f, "Oksitosin / obat / cairan", "", (v) => (row.obat = v), { ph: "mis. oksitosin 5 IU dalam 500 mL RL 8 tts/mnt" });
	const ra = f.createDiv("mp-k-row");
	btn(ra, "Simpan pemeriksaan", "save", () => { p.rows.push(row); p.rows.sort((a, b) => a.t - b.t); save(hub); hub.renderPage(); }, "primary");
	btn(ra, p.done ? "Buka lagi" : "Persalinan selesai", "flag", () => { p.done = !p.done; save(hub); hub.renderPage(); }, "ghost");
	if (p.pid) btn(ra, "Ringkasan ke CPPT", "clipboard-plus", () => { const l = p.rows[p.rows.length - 1]; if (!l) return; addCpptNote(hub, p.pid, { o: `Partograf: pembukaan ${l.dil} cm, penurunan ${l.desc}/5, DJJ ${l.djj}x/mnt, kontraksi ${l.his}x/10 mnt @${l.hisDur} dtk, ketuban ${l.ket}, molase ${l.mol}. TD ${l.td}, N ${l.n}, S ${l.s}.`, a: `${p.g} inpartu kala I fase ${l.dil >= 4 ? "aktif" : "laten"}`, p: warn.map((w) => w[1]).join(" ") }); });
	if (p.rows.length) table(card(el, { title: "Riwayat pemeriksaan", icon: "table" }), ["Jam", "Buka", "Turun", "DJJ", "His", "Ketuban", "Molase", "TD", "N", "S", "Obat"], p.rows.slice().reverse().map((r) => [new Date(r.t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }), r.dil + " cm", r.desc + "/5", String(r.djj), `${r.his}×${r.hisDur}"`, r.ket, r.mol, r.td, String(r.n), String(r.s), r.obat]));
}
async function partoPdf(hub: HubView, p: Parto) {
	const c = pdfBuild({ title: "Partograf", blocks: [{ kv: [["Nama ibu", p.name], ["G P A", p.g], ["Mulai", tgl(p.start, true)]] }, { table: { head: ["Jam", "Buka", "Turun", "DJJ", "His/10'", "Ketuban", "Molase", "TD", "Nadi", "Suhu", "Urin", "Obat/oksitosin"], rows: p.rows.map((r) => [new Date(r.t).toLocaleString("id-ID", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), String(r.dil), r.desc + "/5", String(r.djj), `${r.his}×${r.hisDur}"`, r.ket, r.mol, r.td, String(r.n), String(r.s), r.urin, r.obat]), widths: [20, 10, 11, 11, 15, 13, 12, 15, 11, 11, 20, 33] } }] });
	// grafik sederhana
	const d = c.doc; const x0 = c.M + 10, y0 = c.y + 4, W = c.W - 2 * c.M - 14, H = 60;
	if (y0 + H + 10 < c.H - 14) {
		d.setDrawColor(180); d.setLineWidth(0.2); for (let i = 0; i <= 10; i++) { const y = y0 + H - (i / 10) * H; d.line(x0, y, x0 + W, y); d.setFontSize(6); d.text(String(i), x0 - 4, y + 1); }
		for (let h = 0; h <= 12; h++) { const x = x0 + (h / 12) * W; d.line(x, y0, x, y0 + H); d.text(h + "j", x - 1, y0 + H + 4); }
		const act = p.rows.find((r) => r.dil >= 4); const t0 = act?.t ?? p.start; const d0 = act?.dil ?? 4;
		const X = (t: number) => x0 + Math.min(1, Math.max(0, (t - t0) / 36e5 / 12)) * W, Y = (v: number) => y0 + H - (v / 10) * H;
		d.setDrawColor(245, 158, 11); d.setLineWidth(0.5); d.line(X(t0), Y(d0), X(t0 + (10 - d0) * 36e5), Y(10));
		d.setDrawColor(220, 38, 38); d.line(X(t0 + 4 * 36e5), Y(d0), X(t0 + (14 - d0) * 36e5), Y(10));
		d.setDrawColor(219, 39, 119); d.setLineWidth(0.8);
		p.rows.forEach((r, i) => { if (i) d.line(X(p.rows[i - 1].t), Y(p.rows[i - 1].dil), X(r.t), Y(r.dil)); d.circle(X(r.t), Y(r.dil), 0.8, "F"); });
		d.setDrawColor(0);
	}
	await pdfSave(hub, c, "Obstetri", `Partograf ${p.name}`);
}

// ------------------------------------------------------------------ ANC
const ANC10T = ["Timbang berat badan & ukur tinggi badan", "Ukur tekanan darah", "Nilai status gizi (LiLA; KEK bila < 23,5 cm)", "Ukur tinggi fundus uteri", "Tentukan presentasi janin & denyut jantung janin", "Skrining status imunisasi Td & berikan bila perlu", "Tablet tambah darah minimal 90 tablet selama kehamilan", "Tes laboratorium: Hb, golongan darah, protein urin, gula darah, HIV, sifilis, hepatitis B (triple eliminasi), malaria di daerah endemis", "Tata laksana/penanganan kasus sesuai kewenangan", "Temu wicara (konseling), termasuk P4K dan KB pascasalin"];
function anc(hub: HubView, el: HTMLElement, s: OS) {
	const b = card(el, { title: "Standar pelayanan ANC 10T", icon: "clipboard-check", right: (h) => btn(h, "Reset", "rotate-ccw", () => { s.anc = {}; save(hub); hub.renderPage(); }, "ghost") });
	checklist(b, ANC10T, s.anc, () => save(hub), { key: "10t" });
	table(card(el, { title: "Jadwal kunjungan ANC minimal 6 kali (Kemenkes 2020)", icon: "calendar" }), ["Trimester", "Kunjungan", "Catatan"], [["1 (0–12 mgg)", "2 kali", "Minimal 1 kali oleh dokter: skrining faktor risiko + USG"], ["2 (> 12–24 mgg)", "1 kali", "Pemeriksaan rutin, TTGO 24–28 mgg bila berisiko"], ["3 (> 24 mgg – lahir)", "3 kali", "Minimal 1 kali oleh dokter: USG, rencana persalinan & rujukan"]]);
	bullets(card(el, { title: "Tanda bahaya kehamilan — segera ke fasilitas", icon: "triangle-alert", tone: "red" }), BAHAYA_HAMIL);
	const t = card(el, { title: "Tinggi fundus uteri yang diharapkan", icon: "ruler" });
	table(t, ["Usia kehamilan", "TFU (palpasi)", "TFU (cm, McDonald)"], [["12 mgg", "1–3 jari di atas simfisis", "—"], ["16 mgg", "Pertengahan simfisis–pusat", "—"], ["20 mgg", "3 jari di bawah pusat", "≈ 20 cm"], ["24 mgg", "Setinggi pusat", "≈ 24 cm"], ["28 mgg", "3 jari di atas pusat", "≈ 28 cm"], ["32 mgg", "Pertengahan pusat–xifoid", "≈ 32 cm"], ["36 mgg", "3 jari di bawah xifoid", "≈ 36 cm"], ["40 mgg", "Pertengahan pusat–xifoid (kepala masuk PAP)", "≈ 33–36 cm"]]);
}

// ------------------------------------------------------------------ BISHOP & TBJ
const BISHOP: [string, string[]][] = [["Pembukaan serviks", ["Tertutup (0)", "1–2 cm (1)", "3–4 cm (2)", "≥ 5 cm (3)"]], ["Pendataran", ["0–30% (0)", "40–50% (1)", "60–70% (2)", "≥ 80% (3)"]], ["Penurunan (station)", ["−3 (0)", "−2 (1)", "−1/0 (2)", "+1/+2 (3)"]], ["Konsistensi", ["Keras (0)", "Sedang (1)", "Lunak (2)"]], ["Posisi serviks", ["Posterior (0)", "Tengah (1)", "Anterior (2)"]]];
function bishop(hub: HubView, el: HTMLElement) {
	const b = card(el, { title: "Skor Bishop (kematangan serviks)", icon: "gauge" });
	const out = el.createDiv();
	BISHOP.forEach(([l, opts], i) => seg(b, opts.map((o, k) => [String(k), o] as [string, string]), ui.bishop[i] < 0 ? "" : String(ui.bishop[i]), (v) => { ui.bishop[i] = +v; upd(); }, l));
	const upd = () => {
		out.empty();
		const isi = ui.bishop.filter((x) => x >= 0), sc = isi.reduce((a, x) => a + x, 0); if (isi.length < BISHOP.length) { result(out, { label: "Skor Bishop", value: "-", big: true, sub: `${isi.length} dari ${BISHOP.length} komponen dinilai` }); return; }
		result(out, { label: "Skor Bishop", value: String(sc), tone: sc >= 8 ? "green" : sc >= 6 ? "amber" : "red", big: true, sub: sc >= 8 ? "Serviks matang — induksi dengan oksitosin/amniotomi kemungkinan berhasil" : sc >= 6 ? "Sedang — pertimbangkan pematangan serviks" : "Serviks belum matang — pematangan dulu (misoprostol 25 mcg pervaginam tiap 6 jam atau kateter Foley transservikal)" });
		note(out, "Misoprostol dikontraindikasikan pada riwayat SC/bekas operasi uterus. Pantau DJJ & kontraksi (takisistol) setelah pemberian.", "amber");
	};
	upd();
	const t = card(el, { title: "Taksiran berat janin (Johnson–Toshach)", icon: "scale" });
	const r = t.createDiv("mp-k-row");
	num(r, "TFU", isFinite(ui.tfu) ? ui.tfu : "", (v) => { ui.tfu = v; upd2(); }, { unit: "cm", w: "110px" });
	toggle(r, "Kepala sudah masuk PAP", ui.pap, (v) => { ui.pap = v; upd2(); });
	const o2 = t.createDiv();
	const upd2 = () => { o2.empty(); if (!(ui.tfu > 0)) { note(o2, "Isi tinggi fundus uteri untuk menghitung taksiran berat janin.", "blue"); return; } const g = (ui.tfu - (ui.pap ? 11 : 12)) * 155; result(o2, { label: "TBJ", value: fmtN(g, 0), unit: "gram", sub: `(TFU − ${ui.pap ? 11 : 12}) × 155 · galat ±10–15%`, tone: g < 2500 ? "amber" : g > 4000 ? "amber" : "green", icon: "baby" }); };
	upd2();
}

// ------------------------------------------------------------------ OBAT
function obat(hub: HubView, el: HTMLElement) {
	const b = card(el, { title: "Cek keamanan obat", icon: "pill", sub: "Dari database obat MedPro (data kehamilan & menyusui per obat)" });
	drugPicker(b, hub.plugin, (d) => { ui.drug = d.id; hub.renderPage(); });
	const d = allDrugs(hub.plugin).find((x) => x.id === ui.drug);
	if (d) drugSafety(el, d);
	const s = card(el, { title: "Pilihan umum yang relatif aman saat hamil", icon: "shield-check", tone: "green" });
	table(s, ["Keluhan", "Pilihan", "Hindari"], [["Nyeri/demam", "Parasetamol", "NSAID ≥ 20 mgg (oligohidramnion, penutupan duktus); aspirin dosis analgesik"], ["Infeksi bakteri", "Amoksisilin, ampisilin, sefalosporin, eritromisin/azitromisin, nitrofurantoin (bukan aterm)", "Tetrasiklin/doksisiklin, kuinolon, aminoglikosida (relatif), kotrimoksazol TM1 & aterm"], ["Hipertensi", "Metildopa, nifedipin, labetalol", "ACE-inhibitor, ARB (fetotoksik TM2–3), atenolol"], ["Mual-muntah", "Piridoksin ± doksilamin, metoklopramid, ondansetron (setelah TM1)", "—"], ["Diabetes", "Insulin; metformin (pilihan)", "Sulfonilurea (relatif)"], ["Kejang (eklamsia)", "MgSO₄", "Diazepam berulang dosis besar"], ["Asma", "Salbutamol, budesonid inhalasi", "—"], ["Antikoagulan", "Heparin/LMWH", "Warfarin (embriopati, kecuali katup mekanik dengan pertimbangan)"], ["Malaria", "TM1: kina + klindamisin; TM2–3: DHP (ACT)", "Primakuin (seluruh kehamilan)"]]);
}
function drugSafety(el: HTMLElement, d: Drug) {
	const pc = pregCat(d), lc = lactCat(d);
	const g = grid(el, 260);
	const c1 = card(g, { title: `Kehamilan · ${PCAT[pc].l}`, icon: "baby", tone: PCAT[pc].tone }); c1.createDiv({ text: d.preg || "Tidak ada data di MedPro — jangan dianggap aman. Periksa referensi (BNF, Briggs) sebelum meresepkan." }); c1.createDiv({ cls: "mp-k-muted", text: PCAT[pc].d });
	const c2 = card(g, { title: `Menyusui · ${PCAT[lc].l}`, icon: "milk", tone: PCAT[lc].tone }); c2.createDiv({ text: d.lact || "Tidak ada data di MedPro — periksa LactMed sebelum meresepkan." }); c2.createDiv({ cls: "mp-k-muted", text: PCAT[lc].d });
	kv(el, [["Obat", d.name], ["Golongan", d.cls]]);
	if (d.custom) note(el, "Obat pribadi: kategori ditebak dari teks yang Anda isi. Isi kolom kehamilan & menyusui dengan jelas.", "amber");
	badge(el, "Selalu timbang manfaat vs risiko & usia kehamilan");
}
export const _obs = { gaOf };
