/**
 * MedPro 1.3 — Kartu Skor Poedji Rochjati (KSPR) untuk skrining risiko kehamilan, dan pemilihan kontrasepsi
 * berdasarkan Kriteria Kelayakan Medis WHO (MEC, ringkas) + pengingat jadwal KB.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { addCpptNote, addTask, patientSelect } from "./f-common";
import { alertBox, btn, card, empty, fmtN, isoDay, listItem, note, pdfBuild, pdfSave, result, select, store, table, text, tgl, uid } from "./kit";
import { tanya } from "./ui/ds";

// ------------------------------------------------------------------ KSPR
export const KSPR: [string, string, number][] = [
	["I", "Terlalu muda, hamil pertama ≤ 16 tahun", 4], ["I", "Terlalu tua, hamil pertama ≥ 35 tahun", 4], ["I", "Terlalu lambat hamil pertama, kawin ≥ 4 tahun", 4],
	["I", "Terlalu lama hamil lagi (≥ 10 tahun)", 4], ["I", "Terlalu cepat hamil lagi (< 2 tahun)", 4], ["I", "Terlalu banyak anak, 4 atau lebih", 4],
	["I", "Terlalu tua, umur ≥ 35 tahun", 4], ["I", "Terlalu pendek, tinggi ≤ 145 cm", 4], ["I", "Pernah gagal kehamilan", 4],
	["I", "Pernah melahirkan dengan tarikan tang/vakum", 4], ["I", "Pernah melahirkan dengan uri dirogoh", 4], ["I", "Pernah melahirkan dengan diberi infus/transfusi", 4],
	["I", "Pernah operasi sesar", 8],
	["II", "Penyakit: kurang darah (anemia)", 4], ["II", "Penyakit: malaria", 4], ["II", "Penyakit: TBC paru", 4], ["II", "Penyakit: payah jantung", 4],
	["II", "Penyakit: kencing manis (diabetes)", 4], ["II", "Penyakit: penyakit menular seksual", 4],
	["II", "Bengkak pada muka/tungkai dan tekanan darah tinggi", 4], ["II", "Hamil kembar 2 atau lebih", 4], ["II", "Hamil kembar air (hidramnion)", 4],
	["II", "Bayi mati dalam kandungan", 4], ["II", "Kehamilan lebih bulan", 4], ["II", "Letak sungsang", 8], ["II", "Letak lintang", 8],
	["III", "Perdarahan dalam kehamilan ini", 8], ["III", "Preeklampsia berat / kejang-kejang", 8],
];
const KG: Record<string, string> = { I: "Kelompok I — Ada potensi gawat obstetri (APGO)", II: "Kelompok II — Ada gawat obstetri (AGO)", III: "Kelompok III — Ada gawat darurat obstetri (AGDO)" };
interface KS { sel: Record<number, boolean>; pid: string; name: string; uk: string }
interface KbClient { id: string; name: string; pid?: string; method: string; date: string; note?: string }
interface KbS { cond: Record<string, boolean>; clients: KbClient[] }
const ks = (hub: HubView) => store<KS>(hub, "kspr", () => ({ sel: {}, pid: "", name: "", uk: "" }));
const kb = (hub: HubView) => store<KbS>(hub, "kb", () => ({ cond: {}, clients: [] }));

export function ksprScore(sel: Record<number, boolean>) { return 2 + KSPR.reduce((a, r, i) => a + (sel[i] ? r[2] : 0), 0); }
export function ksprCat(n: number): { k: string; long: string; tone: "green" | "amber" | "red"; who: string; where: string } {
	if (n >= 12) return { k: "KRST", long: "Kehamilan Risiko Sangat Tinggi", tone: "red", who: "Dokter (spesialis)", where: "Rumah sakit — rencanakan persalinan di RS, rujuk terencana" };
	if (n >= 6) return { k: "KRT", long: "Kehamilan Risiko Tinggi", tone: "amber", who: "Bidan atau dokter", where: "Puskesmas PONED / rumah sakit" };
	return { k: "KRR", long: "Kehamilan Risiko Rendah", tone: "green", who: "Bidan", where: "Polindes/PKD/Puskesmas, persalinan normal oleh tenaga kesehatan" };
}

export function renderKspr(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const top = card(el, { title: "Identitas", icon: "user" });
	const r = top.createDiv("mp-k-row");
	patientSelect(r, hub, s.pid, (v) => { s.pid = v; hub.plugin.requestSave(); });
	text(r, "Nama ibu (bila bukan pasien CPPT)", s.name, (v) => { s.name = v; hub.plugin.requestSave(); });
	text(r, "Usia kehamilan", s.uk, (v) => { s.uk = v; hub.plugin.requestSave(); }, { ph: "mis. 28 minggu", w: "140px" });
	const sum = el.createDiv("mp-kspr-sum");
	const draw = () => {
		sum.empty();
		const n = ksprScore(s.sel); const c = ksprCat(n);
		const g = sum.createDiv("mp-kspr-badge is-" + c.tone);
		g.createDiv({ cls: "mp-kspr-n", text: String(n) }); const t = g.createDiv(); t.createDiv({ cls: "mp-kspr-k", text: `${c.k} · ${c.long}` }); t.createDiv({ text: `Penolong: ${c.who} · Tempat: ${c.where}` });
	};
	for (const grp of ["I", "II", "III"]) {
		const c = card(el, { title: KG[grp], icon: grp === "III" ? "siren" : grp === "II" ? "triangle-alert" : "info", tone: grp === "III" ? "red" : grp === "II" ? "amber" : "" });
		KSPR.forEach(([g, t, sk], i) => {
			if (g !== grp) return;
			const b = c.createEl("button", { cls: "mp-kspr-row" + (s.sel[i] ? " is-on" : "") });
			b.createSpan({ cls: "mp-kspr-box" }); b.createSpan({ cls: "mp-grow", text: t }); b.createSpan({ cls: "mp-kspr-sk", text: String(sk) });
			b.onclick = () => { s.sel[i] = !s.sel[i]; b.toggleClass("is-on", !!s.sel[i]); hub.plugin.requestSave(); draw(); };
		});
	}
	draw();
	note(el, "Skor awal ibu hamil = 2. Faktor bernilai 4 atau 8 dijumlahkan. Skrining ulang tiap kunjungan ANC — skor bisa naik seiring kehamilan.", "blue");
	const act = el.createDiv("mp-k-row");
	const txt = () => { const n = ksprScore(s.sel); const c = ksprCat(n); const f = KSPR.filter((_, i) => s.sel[i]).map((x) => `${x[1]} (${x[2]})`); return { n, c, f }; };
	btn(act, "Simpan ke CPPT", "clipboard-plus", () => { const { n, c, f } = txt(); addCpptNote(hub, s.pid, { o: `KSPR${s.uk ? ` (UK ${s.uk})` : ""}: skor ${n}. Faktor: ${f.join("; ") || "tidak ada"}.`, a: `${c.long} (${c.k})`, p: `Rencana persalinan: ${c.who} di ${c.where}.` }); }, "primary");
	btn(act, "PDF KSPR", "file-down", () => { const { n, c, f } = txt(); void pdfSave(hub, pdfBuild({ title: "Kartu Skor Poedji Rochjati", blocks: [{ kv: [["Nama ibu", s.name || "-"], ["Usia kehamilan", s.uk || "-"], ["Tanggal skrining", tgl(Date.now())]] }, { table: { head: ["Kelompok", "Faktor risiko", "Skor"], rows: [["", "Skor awal ibu hamil", "2"], ...KSPR.map((x, i) => [x[0], x[1], s.sel[i] ? String(x[2]) : "-"])], widths: [22, 138, 20] } }, { h: `Jumlah skor: ${n} — ${c.long} (${c.k})` }, { kv: [["Penolong", c.who], ["Tempat persalinan", c.where], ["Faktor", f.join("; ") || "Tidak ada"]] }] }), "Obstetri", `KSPR ${s.name || "ibu"}`); }, "soft");
	btn(act, "Reset", "rotate-ccw", () => { s.sel = {}; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
}

// ------------------------------------------------------------------ KB (WHO MEC ringkas)
export const KB_METHODS: { id: string; l: string; eff: string; dur: string; next?: number }[] = [
	{ id: "coc", l: "Pil kombinasi", eff: "gagal ±7%/th (pemakaian biasa)", dur: "1 pil/hari", next: 28 },
	{ id: "cic", l: "Suntik 1 bulan", eff: "gagal ±3%/th", dur: "tiap 4 minggu (±7 hari)", next: 28 },
	{ id: "pop", l: "Minipil (progestin)", eff: "gagal ±7%/th", dur: "1 pil/hari, jam sama", next: 28 },
	{ id: "dmpa", l: "Suntik 3 bulan", eff: "gagal ±4%/th", dur: "tiap 13 minggu (boleh terlambat s.d. 4 minggu)", next: 91 },
	{ id: "imp", l: "Implan", eff: "gagal < 0,1%/th", dur: "3 th (1 batang) / 5 th (2 batang)", next: 3 * 365 },
	{ id: "cu", l: "AKDR tembaga (Cu T380A)", eff: "gagal ±0,8%/th", dur: "10 tahun", next: 10 * 365 },
	{ id: "lng", l: "AKDR levonorgestrel", eff: "gagal ±0,2%/th", dur: "5 tahun", next: 5 * 365 },
];
/** [kondisi, kategori untuk coc, cic, pop, dmpa, imp, cu, lng] — WHO MEC edisi 5 (2015), ringkas. */
export const MEC: [string, string, number[]][] = [
	["Pascapersalinan", "Menyusui, < 6 minggu pascapersalinan", [4, 4, 2, 3, 2, 0, 0]],
	["Pascapersalinan", "Menyusui, 6 minggu – < 6 bulan", [3, 3, 1, 1, 1, 1, 1]],
	["Pascapersalinan", "Tidak menyusui, < 21 hari pascapersalinan", [4, 4, 1, 1, 1, 0, 0]],
	["Pascapersalinan", "AKDR: 48 jam – < 4 minggu pascapersalinan", [0, 0, 0, 0, 0, 3, 3]],
	["Pascapersalinan", "Sepsis puerperalis / pascaabortus septik", [0, 0, 0, 0, 0, 4, 4]],
	["Kardiovaskular", "Usia ≥ 35 th dan merokok < 15 batang/hari", [3, 2, 1, 1, 1, 1, 1]],
	["Kardiovaskular", "Usia ≥ 35 th dan merokok ≥ 15 batang/hari", [4, 3, 1, 1, 1, 1, 1]],
	["Kardiovaskular", "Hipertensi terkontrol / TD 140–159/90–99", [3, 3, 1, 2, 1, 1, 1]],
	["Kardiovaskular", "TD ≥ 160/100 atau penyakit vaskular", [4, 4, 2, 3, 2, 1, 2]],
	["Kardiovaskular", "Riwayat/saat ini trombosis vena dalam/emboli paru", [4, 4, 2, 2, 2, 1, 2]],
	["Kardiovaskular", "Penyakit jantung iskemik / stroke", [4, 4, 2, 3, 2, 1, 2]],
	["Kardiovaskular", "Penyakit katup jantung dengan komplikasi", [4, 4, 1, 1, 1, 2, 2]],
	["Neurologi", "Migren dengan aura", [4, 4, 2, 2, 2, 1, 2]],
	["Neurologi", "Epilepsi dengan fenitoin/karbamazepin/fenobarbital", [3, 2, 3, 1, 2, 1, 1]],
	["Endokrin", "Diabetes dengan komplikasi vaskular atau > 20 tahun", [3, 3, 2, 3, 2, 1, 2]],
	["Endokrin", "IMT ≥ 30 kg/m²", [2, 2, 1, 1, 1, 1, 1]],
	["Kanker", "Kanker payudara saat ini", [4, 4, 4, 4, 4, 1, 4]],
	["Kanker", "Kanker serviks/endometrium menunggu terapi", [2, 2, 1, 2, 2, 4, 4]],
	["Hati", "Sirosis berat / tumor hati / hepatitis akut", [4, 3, 3, 3, 3, 1, 3]],
	["Infeksi", "PID / servisitis purulen / gonore-klamidia saat ini", [1, 1, 1, 1, 1, 4, 4]],
	["Infeksi", "Pengobatan TB dengan rifampisin", [3, 2, 3, 1, 2, 1, 1]],
	["Infeksi", "HIV dengan ARV (efavirenz/nevirapin)", [2, 2, 2, 1, 2, 2, 2]],
	["Lain", "Perdarahan vagina tak jelas penyebabnya (curiga serius)", [2, 2, 2, 3, 3, 4, 4]],
	["Lain", "Anemia defisiensi besi", [1, 1, 1, 1, 1, 2, 1]],
	["Lain", "Lupus dengan antibodi antifosfolipid positif", [4, 4, 3, 3, 3, 1, 3]],
];
const CATL: Record<number, [string, string]> = { 1: ["1", "Boleh dipakai tanpa batasan"], 2: ["2", "Umumnya boleh; manfaat > risiko"], 3: ["3", "Umumnya tidak dianjurkan; risiko > manfaat"], 4: ["4", "Jangan dipakai"] };

export function renderKb(hub: HubView, el: HTMLElement) {
	const s = kb(hub);
	const res = el.createDiv();
	const pick = card(el, { title: "Kondisi klien", icon: "list-checks", sub: "Pilih semua yang sesuai" });
	let last = "";
	MEC.forEach(([g, t]) => {
		if (g !== last) { pick.createDiv({ cls: "mp-k-h4", text: g }); last = g; }
		const b = pick.createEl("button", { cls: "mp-k-chip" + (s.cond[t] ? " is-on" : ""), text: t });
		b.onclick = () => { s.cond[t] = !s.cond[t]; b.toggleClass("is-on", s.cond[t]); hub.plugin.requestSave(); draw(); };
	});
	const draw = () => {
		res.empty();
		const sel = MEC.filter((m) => s.cond[m[1]]);
		const b = card(res, { title: "Kelayakan metode (WHO MEC)", icon: "shield-check", sub: sel.length ? `${sel.length} kondisi dipilih` : "Tanpa kondisi khusus: semua metode kategori 1" });
		const g = b.createDiv("mp-kb-grid");
		KB_METHODS.forEach((m, i) => {
			const cat = Math.max(1, ...sel.map((x) => x[2][i] || 1));
			const why = sel.filter((x) => (x[2][i] || 1) === cat && cat > 1).map((x) => x[1]);
			const c = g.createDiv("mp-kb-m is-c" + cat);
			c.createDiv({ cls: "mp-kb-cat", text: String(cat) });
			c.createDiv({ cls: "mp-strong", text: m.l });
			c.createDiv({ cls: "mp-k-muted", text: CATL[cat][1] });
			c.createDiv({ cls: "mp-k-muted", text: `${m.eff} · ${m.dur}` });
			if (why.length) c.createDiv({ cls: "mp-kb-why", text: "Karena: " + why.join("; ") });
		});
		note(b, "Kategori 1–2: boleh. Kategori 3: hanya bila metode lain tidak tersedia/tidak diterima, dengan pemantauan klinis ketat. Kategori 4: jangan. Kondom dianjurkan bersama metode lain untuk mencegah IMS/HIV. Ringkasan MEC edisi 5 — verifikasi kondisi khusus dengan roda/aplikasi MEC WHO.", "blue");
	};
	draw();
	// pengingat
	const r = card(el, { title: "Klien KB & pengingat kunjungan ulang", icon: "bell" });
	const f = { name: "", method: "dmpa", date: isoDay(), pid: "" };
	const row = r.createDiv("mp-k-row");
	text(row, "Nama klien", "", (v) => (f.name = v), { w: "180px" });
	select(row, "Metode", KB_METHODS.map((m) => [m.id, m.l] as [string, string]), f.method, (v) => (f.method = v));
	text(row, "Tanggal pemasangan/suntik", f.date, (v) => (f.date = v), { type: "date", w: "160px" });
	btn(r, "Tambah & buat pengingat", "bell-plus", () => {
		if (!f.name.trim()) { new Notice("Isi nama klien"); return; }
		const m = KB_METHODS.find((x) => x.id === f.method)!; const c: KbClient = { id: uid(), name: f.name.trim(), method: f.method, date: f.date };
		s.clients.unshift(c); const due = nextDue(c); if (due) addTask(hub, `KB ${m.l}: kunjungan ulang ${c.name}`, { due: due.getTime() - 3 * 864e5 });
		hub.plugin.requestSave(); hub.renderPage();
	}, "primary");
	if (!s.clients.length) empty(r, "calendar-heart", "Belum ada klien", "Pengingat masuk ke Tugas jaga 3 hari sebelum jadwal.");
	for (const c of s.clients) {
		const m = KB_METHODS.find((x) => x.id === c.method); const due = nextDue(c); const d = due ? Math.round((due.getTime() - Date.now()) / 864e5) : NaN;
		listItem(r, { icon: "💉", title: `${c.name} · ${m?.l ?? c.method}`, sub: `Mulai ${tgl(new Date(c.date))}${due ? ` · jadwal ulang ${tgl(due)}` : ""}`, right: isFinite(d) ? (d < 0 ? `terlambat ${-d} hari` : `${d} hari lagi`) : "", tone: isFinite(d) ? (d < 0 ? "red" : d <= 7 ? "amber" : "green") : "", on: async () => { if (await tanya(`Catat kunjungan ulang ${c.name} hari ini?`)) { c.date = isoDay(); const nd = nextDue(c); if (nd) addTask(hub, `KB ${m?.l}: kunjungan ulang ${c.name}`, { due: nd.getTime() - 3 * 864e5 }); hub.plugin.requestSave(); hub.renderPage(); } } });
	}
	if (s.clients.length) note(r, "Ketuk klien untuk mencatat kunjungan ulang hari ini (jadwal berikutnya dihitung otomatis).", "slate");
	void result; void table; void alertBox; void fmtN; void patientSelect;
}
function nextDue(c: KbClient): Date | null { const m = KB_METHODS.find((x) => x.id === c.method); const d = new Date(c.date); if (!m?.next || isNaN(d.getTime())) return null; return new Date(d.getTime() + m.next * 864e5); }
