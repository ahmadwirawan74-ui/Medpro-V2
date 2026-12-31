/**
 * MedPro 1.3 — Surat keterangan kematian & formulir keterangan penyebab kematian (format sertifikat medis WHO):
 * rantai sebab Bagian I (a→d) + Bagian II, kode ICD-10, pemeriksaan kualitas otomatis, penyebab dasar, PDF.
 * Plus panduan autopsi verbal untuk kematian di rumah (disederhanakan dari instrumen WHO 2016/2022).
 */
import type { HubView } from "./hub-view";
import { docName } from "./f-common";
import { pasienKini, umurP } from "./padu/pasien";
import { penunjukPasien } from "./shell/state";
import { icdSearch } from "./f-icd";
import { alertBox, btn, card, checklist, docInfo, isoDay, note, pageHead, pdfBuild, pdfSave, seg, select, store, tabs, text, tgl, uid } from "./kit";

interface Line { txt: string; icd: string; int: string }
interface DCase { id: string; name: string; nik: string; sex: "L" | "P" | ""; dob: string; age: string; addr: string; date: string; time: string; place: string; placeTxt: string; basis: string; lines: Line[]; part2: Line[]; manner: string; preg: string; infant: { bw: string; ga: string }; created: number; /** 11.0: pasien yang sedang dikerjakan saat kasus dibuat */ pid?: string }
interface KS { cases: DCase[]; cur: string; va: Record<string, boolean> }
const ks = (hub: HubView) => store<KS>(hub, "kematian", () => ({ cases: [], cur: "", va: {} }));
const ui = { tab: "form", q: { i: -1, part: 1, text: "" } };
const BAD = [/henti jantung|cardiac arrest|henti napas|respiratory arrest|gagal napas|respiratory failure/i, /^syok$|^shock$/i, /gagal (multi ?organ|organ multipel)|mods/i, /usia lanjut|tua|senilitas|senility/i, /^sepsis$/i, /^gagal jantung$|^heart failure$/i, /^koma$/i, /^anemia$/i];
const MAN: [string, string][] = [["wajar", "Wajar (penyakit)"], ["kecelakaan", "Kecelakaan"], ["bunuh diri", "Bunuh diri"], ["pembunuhan", "Pembunuhan/kekerasan"], ["menunggu", "Menunggu penyelidikan"], ["tidak diketahui", "Tidak dapat ditentukan"]];

/** Pasien berganti: yang terbuka adalah sertifikat milik pasien itu. Yang lama tetap tersimpan di daftar. */
penunjukPasien("kematian", (h, pid) => { const s = ks(h), c = s.cases.find((x) => x.id === s.cur); if ((c?.pid ?? "") === pid) return; s.cur = pid ? s.cases.find((x) => x.pid === pid)?.id ?? "" : s.cases.find((x) => !x.pid)?.id ?? ""; s.va = {}; ui.q = { i: -1, part: 1, text: "" }; });
/** Belum ada yang ditulis selain identitas yang terisi sendiri. */
const hampa = (c: DCase) => !c.nik && !c.time && !c.placeTxt && !c.preg && !c.infant.bw && !c.infant.ga && [...c.lines, ...c.part2].every((l) => !l.txt && !l.icd && !l.int);
function cur(hub: HubView): DCase {
	const s = ks(hub); let c = s.cases.find((x) => x.id === s.cur);
	if (!c) { const p = pasienKini(hub); s.cases = s.cases.filter((x) => !hampa(x)); c = { id: uid(), ...(p ? { pid: p.id } : {}), name: p?.name ?? "", nik: "", sex: p?.sex ?? "", dob: p?.dob ?? "", age: p ? umurP(p).replace("umur belum diisi", "") : "", addr: p?.addr ?? "", date: isoDay(), time: "", place: "rs", placeTxt: "", basis: "pemeriksaan", lines: [0, 1, 2, 3].map(() => ({ txt: "", icd: "", int: "" })), part2: [{ txt: "", icd: "", int: "" }, { txt: "", icd: "", int: "" }], manner: "wajar", preg: "", infant: { bw: "", ga: "" }, created: Date.now() }; s.cases.unshift(c); s.cur = c.id; hub.plugin.requestSave(); }
	return c;
}
export function underlying(c: { lines: Line[] }): Line | null { for (let i = c.lines.length - 1; i >= 0; i--) if (c.lines[i].txt.trim()) return c.lines[i]; return null; }
export function qualityCheck(c: DCase): { tone: "red" | "amber"; t: string }[] {
	const out: { tone: "red" | "amber"; t: string }[] = [];
	const filled = c.lines.map((l, i) => ({ l, i })).filter((x) => x.l.txt.trim());
	if (!filled.length) out.push({ tone: "red", t: "Bagian I baris (a) wajib diisi." });
	const u = underlying(c);
	if (u && BAD.some((r) => r.test(u.txt.trim()))) out.push({ tone: "red", t: `"${u.txt}" adalah cara/mekanisme kematian, bukan penyebab dasar — tambahkan penyakit/cedera yang memulai rangkaian di baris bawahnya.` });
	for (const x of filled) if (x !== filled[filled.length - 1] && /^(R|r)\d/.test(x.l.icd)) out.push({ tone: "amber", t: `Baris (${"abcd"[x.i]}) memakai kode gejala (R…). Pertimbangkan diagnosis yang lebih spesifik.` });
	if (u && /^R/i.test(u.icd)) out.push({ tone: "red", t: "Penyebab dasar berkode R (gejala/tidak jelas) — usahakan penyebab yang spesifik; bila tak diketahui, tulis 'tidak diketahui' dan pertimbangkan autopsi verbal." });
	const gaps = c.lines.map((l) => !!l.txt.trim()); const firstEmpty = gaps.indexOf(false); if (firstEmpty >= 0 && gaps.slice(firstEmpty).some(Boolean)) out.push({ tone: "amber", t: "Ada baris kosong di tengah rantai Bagian I — isi berurutan dari (a) ke bawah." });
	const yrs = (s: string) => { const n = parseFloat(s.replace(",", ".")); if (!isFinite(n)) return NaN; return /tahun|th/i.test(s) ? n * 365 : /bulan|bl/i.test(s) ? n * 30 : /minggu/i.test(s) ? n * 7 : /jam/i.test(s) ? n / 24 : /menit/i.test(s) ? n / 1440 : n; };
	for (let i = 1; i < filled.length; i++) { const a = yrs(filled[i - 1].l.int), b = yrs(filled[i].l.int); if (isFinite(a) && isFinite(b) && b < a) out.push({ tone: "amber", t: `Interval baris (${"abcd"[filled[i].i]}) lebih pendek dari baris di atasnya — penyebab di bawah seharusnya mulai lebih dulu.` }); }
	if (c.manner !== "wajar") out.push({ tone: "red", t: "Kematian tidak wajar/curiga tidak wajar: laporkan ke kepolisian; surat keterangan penyebab kematian menunggu pemeriksaan forensik (visum jenazah/autopsi)." });
	if (c.sex === "P" && !c.preg) { const a = parseFloat(c.age); if (a >= 10 && a <= 54) out.push({ tone: "amber", t: "Perempuan usia subur: isi status kehamilan (penting untuk angka kematian ibu)." }); }
	return out;
}

export function renderKematian(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = ks(hub); const c = cur(hub); const sv = () => hub.plugin.requestSave();
	pageHead(el, { icon: "file-x", title: "Sertifikat kematian", sub: "Rantai penyebab kematian (format WHO) dengan kode ICD-10, cek kualitas otomatis, penyebab dasar, PDF, dan panduan autopsi verbal untuk kematian di rumah", color: "#475569" });
	const bar = el.createDiv("mp-k-row");
	select(bar, "Kasus", s.cases.map((x) => [x.id, `${x.name || "Tanpa nama"} · ${tgl(new Date(x.date))}`] as [string, string]), c.id, (v) => { s.cur = v; sv(); hub.renderPage(); }, { w: "260px" });
	btn(bar, "Kasus baru", "plus", () => { s.cur = ""; cur(hub); hub.renderPage(); }, "soft");
	tabs(el, [{ id: "form", label: "Identitas", icon: "user" }, { id: "sebab", label: "Penyebab kematian", icon: "git-commit-vertical" }, { id: "va", label: "Autopsi verbal", icon: "messages-square" }, { id: "pdf", label: "Cek & PDF", icon: "file-check" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "form") {
		const k = card(el, { title: "Identitas jenazah", icon: "user" });
		const r = k.createDiv("mp-k-row");
		text(r, "Nama", c.name, (v) => { c.name = v; sv(); }); text(r, "NIK", c.nik, (v) => { c.nik = v; sv(); }, { w: "180px" });
		seg(r, [["L", "Laki-laki"], ["P", "Perempuan"]], (c.sex || "L") as "L" | "P", (v) => { c.sex = v; sv(); hub.renderPage(); }, "JK");
		const r2 = k.createDiv("mp-k-row");
		text(r2, "Tanggal lahir", c.dob, (v) => { c.dob = v; sv(); }, { type: "date", w: "150px" }); text(r2, "Umur", c.age, (v) => { c.age = v; sv(); }, { w: "110px", ph: "tahun" }); text(r2, "Alamat", c.addr, (v) => { c.addr = v; sv(); });
		const m = card(el, { title: "Waktu & tempat meninggal", icon: "clock" });
		const r3 = m.createDiv("mp-k-row");
		text(r3, "Tanggal", c.date, (v) => { c.date = v; sv(); }, { type: "date", w: "150px" }); text(r3, "Jam", c.time, (v) => { c.time = v; sv(); }, { type: "time", w: "110px" });
		select(r3, "Tempat", [["rs", "Rumah sakit"], ["pkm", "Puskesmas/klinik"], ["rumah", "Rumah"], ["jalan", "Dalam perjalanan"], ["lain", "Lainnya"]], c.place, (v) => { c.place = v; sv(); });
		text(m, "Nama fasilitas / keterangan tempat", c.placeTxt, (v) => { c.placeTxt = v; sv(); });
		select(m, "Dasar diagnosis", [["pemeriksaan", "Pemeriksaan dokter sebelum/saat meninggal"], ["rekam", "Rekam medis"], ["va", "Autopsi verbal"], ["autopsi", "Autopsi/pemeriksaan forensik"]], c.basis, (v) => { c.basis = v; sv(); });
		seg(m, MAN as [string, string][], c.manner, (v) => { c.manner = v; sv(); hub.renderPage(); }, "Cara kematian");
		if (c.sex === "P") select(m, "Status kehamilan (10–54 th)", [["", "—"], ["tidak", "Tidak hamil"], ["hamil", "Hamil saat meninggal"], ["42hr", "≤ 42 hari setelah kehamilan berakhir"], ["1th", "43 hari – 1 tahun setelah kehamilan"], ["tdk tahu", "Tidak diketahui"]], c.preg, (v) => { c.preg = v; sv(); });
		const inf = card(el, { title: "Bila bayi < 1 tahun / perinatal", icon: "baby" });
		const r4 = inf.createDiv("mp-k-row"); text(r4, "Berat lahir (g)", c.infant.bw, (v) => { c.infant.bw = v; sv(); }, { w: "130px" }); text(r4, "Usia gestasi (minggu)", c.infant.ga, (v) => { c.infant.ga = v; sv(); }, { w: "150px" });
	} else if (ui.tab === "sebab") chain(hub, el, c);
	else if (ui.tab === "va") verbal(hub, el, s);
	else {
		const q = qualityCheck(c); const u = underlying(c);
		const r = card(el, { title: "Penyebab dasar kematian", icon: "target", tone: u ? "blue" : "amber" });
		r.createDiv({ cls: "mp-skk-under", text: u ? `${u.txt}${u.icd ? ` (${u.icd})` : ""}` : "Belum diisi" });
		r.createDiv({ cls: "mp-k-muted", text: "Penyebab dasar = penyakit/cedera yang memulai rangkaian kejadian menuju kematian (baris terbawah Bagian I yang diisi)." });
		if (q.length) for (const tone of ["red", "amber"] as const) { const xs = q.filter((x) => x.tone === tone).map((x) => x.t); if (xs.length) alertBox(el, tone, tone === "red" ? "Perlu diperbaiki" : "Saran", xs); }
		else alertBox(el, "green", "Lolos pemeriksaan kualitas", ["Rantai penyebab berurutan dan penyebab dasar spesifik."]);
		btn(el, "PDF surat keterangan & formulir penyebab kematian", "file-down", () => void pdf(hub, c), "primary");
	}
}

function chain(hub: HubView, el: HTMLElement, c: DCase) {
	const sv = () => hub.plugin.requestSave();
	const b = card(el, { title: "Bagian I — rangkaian penyebab", icon: "git-commit-vertical", sub: "Dari penyebab langsung (a) ke penyebab dasar (paling bawah). Satu diagnosis per baris." });
	const L = ["(a) Penyebab langsung — penyakit/kondisi yang langsung menyebabkan kematian", "(b) disebabkan oleh / akibat dari", "(c) disebabkan oleh / akibat dari", "(d) disebabkan oleh / akibat dari"];
	c.lines.forEach((l, i) => line(hub, b, l, L[i], 1, i, sv));
	const p2 = card(el, { title: "Bagian II — kondisi lain yang berkontribusi", icon: "plus-circle", sub: "Penting, tetapi bukan bagian rantai di atas" });
	c.part2.forEach((l, i) => line(hub, p2, l, `Kondisi ${i + 1}`, 2, i, sv));
	note(el, "Contoh benar: (a) Edema paru akut — 2 jam; (b) Infark miokard akut — 1 hari; (c) Penyakit jantung hipertensi — 10 tahun. Hindari menulis hanya 'henti jantung' atau 'gagal napas'.", "blue");
}
function line(hub: HubView, el: HTMLElement, l: Line, label: string, part: number, i: number, sv: () => void) {
	const w = el.createDiv("mp-skk-line");
	w.createDiv({ cls: "mp-k-muted", text: label });
	const r = w.createDiv("mp-k-row");
	const t = text(r, "Diagnosis", l.txt, (v) => { l.txt = v; sv(); }); void t;
	text(r, "ICD-10", l.icd, (v) => { l.icd = v.toUpperCase(); sv(); }, { w: "100px" });
	text(r, "Interval sampai meninggal", l.int, (v) => { l.int = v; sv(); }, { w: "170px", ph: "mis. 3 hari, 10 tahun" });
	const sug = w.createDiv("mp-skk-sug");
	btn(r, "Cari ICD", "search", () => {
		sug.empty(); const hits = icdSearch(l.txt || "", 6);
		if (!hits.length) { sug.createDiv({ cls: "mp-k-muted", text: "Ketik diagnosis dulu (Indonesia/Inggris)." }); return; }
		for (const h of hits) { const b = sug.createEl("button", { cls: "mp-k-chip", text: `${h.code} ${h.title}` }); b.onclick = () => { l.icd = h.code; if (!l.txt.trim()) l.txt = h.title; sv(); hub.renderPage(); }; }
	}, "ghost");
	void part; void i;
}

const VA: [string, string[]][] = [
	["Riwayat umum", ["Umur & jenis kelamin almarhum", "Lama sakit sebelum meninggal", "Tempat meninggal & apakah sempat berobat", "Riwayat penyakit kronis (darah tinggi, kencing manis, jantung, TB, HIV, kanker, asma/PPOK)"]],
	["Gejala menjelang meninggal", ["Demam (lama, menggigil)", "Batuk (lama, berdarah), sesak napas", "Nyeri dada, berdebar, tiba-tiba pingsan", "Muntah, diare (berdarah/cair banyak), nyeri perut", "Kuning, perut membesar, bengkak kaki", "Lemah sebelah tubuh, bicara pelo, kejang, penurunan kesadaran", "Penurunan berat badan, benjolan, perdarahan abnormal"]],
	["Cedera & sebab luar", ["Kecelakaan lalu lintas/jatuh/tenggelam/terbakar", "Gigitan ular/hewan, keracunan (pestisida, makanan)", "Kekerasan atau melukai diri"]],
	["Perempuan 12–49 th", ["Hamil saat meninggal atau baru melahirkan/keguguran (≤ 42 hari)", "Perdarahan banyak, kejang, demam setelah melahirkan", "Persalinan lama/macet"]],
	["Bayi & anak", ["Umur bayi; lahir cukup bulan? berat lahir?", "Menangis saat lahir? biru? tidak mau menyusu?", "Demam, kejang, sesak, diare, campak, gizi buruk"]],
];
function verbal(hub: HubView, el: HTMLElement, s: KS) {
	alertBox(el, "blue", "Cara wawancara", ["Wawancarai keluarga/pengasuh terdekat yang merawat saat sakit, minimal 2–4 minggu setelah kematian bila memungkinkan, dengan empati.", "Mulai dengan narasi bebas: 'Ceritakan sakitnya sejak awal sampai meninggal.' Lalu tanyakan gejala satu per satu.", "Catat urutan waktu gejala. Simpulkan rantai penyebab dan isi di tab Penyebab kematian dengan dasar 'Autopsi verbal'."]);
	for (const [g, items] of VA) { const c = card(el, { title: g, icon: "check-square" }); checklist(c, items, s.va, () => hub.plugin.requestSave()); }
	btn(el, "Reset centang", "rotate-ccw", () => { s.va = {}; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	note(el, "Panduan disederhanakan dari instrumen Autopsi Verbal WHO. Untuk klasifikasi penyebab, padukan dengan penilaian klinis.", "slate");
}

async function pdf(hub: HubView, c: DCase) {
	const d = docInfo(hub); const dn = docName(hub); const u = underlying(c);
	const place: Record<string, string> = { rs: "Rumah sakit", pkm: "Puskesmas/klinik", rumah: "Rumah", jalan: "Dalam perjalanan", lain: "Lainnya" };
	const row = (l: Line, k: string) => [k, l.txt || "-", l.icd || "-", l.int || "-"];
	await pdfSave(hub, pdfBuild({ title: "SURAT KETERANGAN KEMATIAN", blocks: [
		{ p: `Yang bertanda tangan di bawah ini, ${dn}${d.sip ? ` (SIP ${d.sip})` : ""}, menerangkan bahwa:` },
		{ kv: [["Nama", c.name || "-"], ["NIK", c.nik || "-"], ["Jenis kelamin", c.sex === "P" ? "Perempuan" : "Laki-laki"], ["Tanggal lahir / umur", `${c.dob ? tgl(new Date(c.dob)) : "-"} / ${c.age || "-"} tahun`], ["Alamat", c.addr || "-"]] },
		{ p: `telah meninggal dunia pada tanggal ${tgl(new Date(c.date))}${c.time ? ` pukul ${c.time}` : ""} di ${place[c.place] ?? c.place}${c.placeTxt ? ` (${c.placeTxt})` : ""}.` },
		{ h: "Keterangan penyebab kematian" },
		{ table: { head: ["Bagian I", "Penyakit/kondisi", "ICD-10", "Interval"], rows: c.lines.map((l, i) => row(l, ["(a) langsung", "(b) akibat dari", "(c) akibat dari", "(d) akibat dari"][i])), widths: [28, 92, 24, 36] } },
		{ table: { head: ["Bagian II", "Kondisi lain yang berkontribusi", "ICD-10", "Interval"], rows: c.part2.map((l, i) => row(l, String(i + 1))), widths: [28, 92, 24, 36] } },
		{ kv: [["Penyebab dasar", u ? `${u.txt}${u.icd ? ` (${u.icd})` : ""}` : "-"], ["Cara kematian", MAN.find((m) => m[0] === c.manner)?.[1] ?? c.manner], ["Dasar diagnosis", { pemeriksaan: "Pemeriksaan dokter", rekam: "Rekam medis", va: "Autopsi verbal", autopsi: "Autopsi/forensik" }[c.basis] ?? c.basis], ...(c.sex === "P" && c.preg ? [["Status kehamilan", c.preg] as [string, string]] : []), ...(c.infant.bw || c.infant.ga ? [["Bayi", `berat lahir ${c.infant.bw || "-"} g, gestasi ${c.infant.ga || "-"} minggu`] as [string, string]] : [])] },
		{ p: "Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya." },
		{ sign: { city: d.city, name: dn, sub: d.sip ? `SIP ${d.sip}` : "" } },
	], footer: "Surat keterangan kematian · rahasia medis" }), "Kematian", `Surat kematian ${c.name || "jenazah"}`);
}
