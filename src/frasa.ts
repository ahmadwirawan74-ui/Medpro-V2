/**
 * MedPro 4.3 — Frasa cepat (template teks klinis).
 * Ketik ";;" di kolom teks mana pun di MedPro → pilih frasa; atau ";;kode" + spasi untuk langsung menyisipkan.
 * Isian otomatis dari pasien aktif: {nama} {usia} {jk} {bb} {rm} {ruang} {dpjp} {alergi} {tgl} {jam} {dokter}.
 * Isian manual: {?Label} → muncul formulir kecil sebelum disisipkan.
 */
import { Notice, setIcon } from "obsidian";
import { dsBuang } from "./ui/ds";
import type { HubView } from "./hub-view";
import { btn, copy, note, store, uid } from "./kit";
import { cppt } from "./med-cppt";
import { PT, ptAge } from "./smart";
import { docName } from "./f-common";
import { play } from "./sound";

export interface Tpl { id: string; k: string; t: string; cat: string; body: string; custom?: boolean }
interface FS { on: boolean; custom: Tpl[]; hide: string[]; used: Record<string, number>; cat: string; q: string; edit: string; draft: Tpl | null }
const fs = (hub: HubView) => store<FS>(hub, "frasa", () => ({ on: true, custom: [], hide: [], used: {}, cat: "", q: "", edit: "", draft: null }));
const sv = (hub: HubView) => hub.plugin.requestSave();

export const CATS = ["Pemeriksaan", "Anamnesis", "Edukasi", "Instruksi", "Administrasi", "Komunikasi"];
export const DEF: Tpl[] = [
	{ id: "d-pfn", k: "pfn", t: "PF dewasa normal", cat: "Pemeriksaan", body: "KU: tampak sakit ringan, kesadaran compos mentis, GCS E4V5M6\nTTV: TD {?TD} mmHg, N {?Nadi} x/mnt reguler kuat angkat, RR {?RR} x/mnt, S {?Suhu} °C, SpO₂ {?SpO2}% udara ruang\nKepala: normocephal; mata: konjungtiva anemis -/-, sklera ikterik -/-, pupil isokor 3 mm/3 mm, refleks cahaya +/+\nLeher: JVP 5+2 cmH₂O, pembesaran KGB (-)\nThorax: simetris, retraksi (-)\nCor: S1-S2 reguler, murmur (-), gallop (-)\nPulmo: vesikuler +/+, rhonki -/-, wheezing -/-\nAbdomen: datar, supel, bising usus (+) normal, nyeri tekan (-), hepar & lien tidak teraba\nEkstremitas: akral hangat, CRT < 2 detik, edema -/-" },
	{ id: "d-pfa", k: "pfa", t: "PF anak normal", cat: "Pemeriksaan", body: "KU: tampak aktif, kesadaran compos mentis\nTTV: N {?Nadi} x/mnt, RR {?RR} x/mnt, S {?Suhu} °C, SpO₂ {?SpO2}%; BB {bb}\nKepala: ubun-ubun besar datar (bila belum menutup), mata cekung (-), air mata (+), mukosa bibir basah\nTHT: faring hiperemis (-), tonsil T1-T1, membran timpani intak\nThorax: retraksi (-), napas cuping hidung (-)\nCor: S1-S2 reguler, murmur (-)\nPulmo: vesikuler +/+, rhonki -/-, wheezing -/-\nAbdomen: supel, turgor kembali cepat, bising usus (+) normal\nEkstremitas: akral hangat, CRT < 2 detik" },
	{ id: "d-neuro", k: "neuro", t: "Status neurologis", cat: "Pemeriksaan", body: "GCS E{?E}V{?V}M{?M}, pupil isokor 3 mm/3 mm, refleks cahaya +/+\nTanda rangsang meningeal: kaku kuduk (-), Brudzinski I/II (-), Kernig (-)\nNervus kranialis: dalam batas normal, parese N. VII & XII (-)\nMotorik: kekuatan 5555/5555 | 5555/5555, tonus normal\nRefleks fisiologis ++/++, refleks patologis (Babinski) -/-\nSensorik: dalam batas normal" },
	{ id: "d-luka", k: "luka", t: "Status lokalis luka", cat: "Pemeriksaan", body: "Status lokalis regio {?Regio}:\nTampak luka {?Jenis luka} ukuran {?Panjang} × {?Lebar} × {?Dalam} cm, tepi {?Tepi (rata/tidak rata)}, dasar {?Dasar luka}, perdarahan aktif (-), benda asing (-), jembatan jaringan (-)\nNVD distal: sensorik baik, motorik baik, pulsasi teraba, CRT < 2 detik" },
	{ id: "d-obs", k: "obs", t: "Status obstetri", cat: "Pemeriksaan", body: "Status obstetri:\nTFU {?TFU} cm, letak {?Letak}, DJJ {?DJJ} x/mnt reguler, his {?His (frek/durasi)}\nVT: portio {?Portio}, pembukaan {?Pembukaan} cm, ketuban {?Ketuban}, presentasi {?Presentasi}, penurunan Hodge {?Hodge}" },
	{ id: "d-anam", k: "anam", t: "Kerangka anamnesis", cat: "Anamnesis", body: "Keluhan utama: {?Keluhan utama} sejak {?Onset} SMRS.\nRPS: \nRPD: riwayat HT (-), DM (-), asma (-), penyakit jantung (-), keluhan serupa (-)\nRPK: keluhan serupa (-), HT (-), DM (-)\nRiwayat obat: \nRiwayat alergi: {alergi}\nRiwayat sosial & kebiasaan: merokok (-), alkohol (-)" },
	{ id: "d-mrs", k: "mrs", t: "Advis rawat inap", cat: "Instruksi", body: "Advis rawat inap ruang {?Ruang} (DPJP {dpjp}):\n- Tirah baring / mobilisasi sesuai toleransi\n- Diet {?Diet}\n- IVFD {?Cairan} {?Tetesan} tpm\n- Terapi: \n- Cek: {?Pemeriksaan}\n- Observasi KU & TTV tiap {?Jam} jam" },
	{ id: "d-instr", k: "instr", t: "Instruksi perawat & lapor bila", cat: "Instruksi", body: "Observasi KU, kesadaran & TTV tiap {?Jam} jam. Lapor dokter jaga bila:\n- TD sistolik < 90 atau > 180 mmHg\n- Nadi < 50 atau > 120 x/mnt\n- RR > 24 x/mnt atau SpO₂ < 94%\n- Suhu > 38,5 °C\n- Penurunan kesadaran / kejang / nyeri dada\n- Urin < 0,5 mL/kg/jam" },
	{ id: "d-pulang", k: "pulang", t: "Edukasi pulang", cat: "Edukasi", body: "Edukasi pulang kepada pasien/keluarga ({nama}):\n- Minum obat sesuai resep sampai habis, jangan berhenti sendiri\n- Makan bergizi, cukup minum, istirahat cukup\n- Kembali ke IGD bila: demam tinggi > 3 hari, sesak, nyeri hebat, muntah terus, lemas/pingsan, perdarahan\n- Kontrol tanggal {?Tanggal kontrol} di {?Poli}" },
	{ id: "d-edudbd", k: "dbd", t: "Edukasi demam berdarah (rawat jalan)", cat: "Edukasi", body: "Edukasi DBD: minum cukup (oralit/air/jus) sedikit-sedikit tapi sering, kompres & parasetamol bila demam (hindari ibuprofen/aspirin). Waspada fase kritis hari ke-3–5 walau demam turun. Segera ke IGD bila: nyeri perut hebat, muntah terus, perdarahan (gusi, mimisan, BAB hitam), gelisah/lemas, tangan-kaki dingin, tidak BAK > 6 jam. Cek darah ulang {?Tanggal cek ulang}." },
	{ id: "d-ic", k: "ic", t: "Informed consent (catatan)", cat: "Administrasi", body: "Telah dijelaskan kepada pasien/keluarga ({?Hubungan}) mengenai diagnosis, rencana tindakan {?Tindakan}, tujuan, tata cara, risiko & komplikasi, alternatif tindakan, serta prognosis. Pasien/keluarga memahami, diberi kesempatan bertanya, dan menyatakan SETUJU. Saksi: {?Saksi}. {tgl} pukul {jam}." },
	{ id: "d-aps", k: "aps", t: "Pulang atas permintaan sendiri", cat: "Administrasi", body: "Pasien/keluarga ({?Nama keluarga}) meminta pulang atas permintaan sendiri pada {tgl} pukul {jam}. Telah dijelaskan kondisi pasien saat ini, risiko bila tidak melanjutkan perawatan, dan tanda bahaya untuk segera kembali. Keluarga memahami dan menandatangani surat pernyataan pulang APS." },
	{ id: "d-tolak", k: "tolak", t: "Penolakan tindakan", cat: "Administrasi", body: "Pasien/keluarga MENOLAK tindakan {?Tindakan} setelah dijelaskan diagnosis, manfaat, risiko bila menolak, dan alternatif. Pasien/keluarga menandatangani surat penolakan tindakan. Saksi: {?Saksi}. {tgl} pukul {jam}." },
	{ id: "d-mati", k: "mati", t: "Keterangan meninggal", cat: "Administrasi", body: "Pukul {jam} pasien {nama} dinyatakan meninggal dunia di hadapan keluarga dan perawat. Henti napas (+), nadi karotis tidak teraba, bunyi jantung (-), pupil midriasis maksimal, refleks cahaya -/-, EKG asistol. Penyebab: {?Penyebab langsung}." },
	{ id: "d-lapor", k: "lapor", t: "Lapor DPJP via telepon (SBAR)", cat: "Komunikasi", body: "S: Lapor dr. {dpjp}, pasien {nama} ({usia}), ruang {ruang}, {?Masalah saat ini}\nB: Dirawat dengan {?Diagnosis}, terapi saat ini {?Terapi}\nA: TTV TD {?TD}, N {?Nadi}, RR {?RR}, S {?Suhu}, SpO₂ {?SpO2}%\nR: Mohon advis\nAdvis (TBaK — tulis, baca ulang, konfirmasi): " },
	{ id: "d-rujuk", k: "rujuk", t: "Alasan rujukan", cat: "Komunikasi", body: "Pasien {nama} ({usia}) dirujuk ke {?Faskes tujuan} untuk {?Tujuan (diagnosis/tatalaksana lanjut)} karena {?Alasan (keterbatasan sarana/kompetensi/TACC)}. Kondisi saat dirujuk: KU {?KU}, TTV TD {?TD}, N {?Nadi}, RR {?RR}, SpO₂ {?SpO2}%. Terapi yang telah diberikan: {?Terapi}. Didampingi {?Pendamping}." },
	{ id: "d-normal", k: "ttv", t: "TTV satu baris", cat: "Pemeriksaan", body: "TD {?TD} mmHg, N {?Nadi} x/mnt, RR {?RR} x/mnt, S {?Suhu} °C, SpO₂ {?SpO2}%" },
	{ id: "d-terima", k: "terima", t: "Terima kasih konsul", cat: "Komunikasi", body: "Terima kasih atas advis dan kesediaannya, dok. Advis sudah kami catat di CPPT dan akan kami laksanakan. Kami kabari perkembangan pasien {nama}. 🙏" },
];

// ---------------------------------------------------------------- data & isian
export function allTpl(hub: HubView, withHidden = false): Tpl[] {
	const s = fs(hub); const ck = new Set(s.custom.map((x) => x.k));
	return [...s.custom, ...DEF.filter((d) => !ck.has(d.k) && (withHidden || !s.hide.includes(d.id)))];
}
function ctx(hub: HubView): Record<string, string> {
	const p = PT(hub); const c = p.pid ? cppt(hub).patients.find((x) => x.id === p.pid) : undefined;
	const now = new Date();
	return {
		nama: p.name || c?.name || "pasien", usia: p.name || c ? ptAge(p) : "…", bb: p.w ? `${String(p.w).replace(".", ",")} kg` : "…",
		jk: c?.sex === "L" ? "laki-laki" : c?.sex === "P" ? "perempuan" : "…", rm: c?.rm || "…", ruang: c?.room || "…", dpjp: c?.dpjp || "…",
		alergi: c?.allergy || "disangkal", tgl: now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }), jam: now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }), dokter: docName(hub),
	};
}
export const promptsOf = (body: string) => [...new Set([...body.matchAll(/\{\?([^}]+)\}/g)].map((m) => m[1]))];
export function fill(hub: HubView, body: string, ans: Record<string, string> = {}): string {
	const c = ctx(hub);
	return body.replace(/\{\?([^}]+)\}/g, (_, l: string) => (ans[l]?.trim() ? ans[l].trim() : "…")).replace(/\{(\w+)\}/g, (m, k: string) => c[k] ?? m);
}

// ---------------------------------------------------------------- pemicu global ";;"
type Field = HTMLInputElement | HTMLTextAreaElement;
let busy = false; let pop: HTMLElement | null = null;
/** Pemilih aktif: fokus tetap di kolom teks, huruf setelah ";;" menyaring daftar (autocomplete). */
let act: { t: Field; a: number; sel: number; items: Tpl[]; list: HTMLElement; q: HTMLElement; key: (e: Event) => void; hub: HubView } | null = null;
const closePop = () => { pop?.remove(); pop = null; if (act) { act.t.removeEventListener("keydown", act.key, true); act = null; } };
export function frasaInput(hub: HubView, e: Event) {
	if (busy) return;
	const t = e.target as Field;
	if (!t || !(t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && (t.type === "text" || t.type === "search")))) return;
	if (t.closest(".mp-fr-pop, .mp-nav, .mp-qs, [data-no-frasa]")) return;
	const s = fs(hub); if (!s.on) return;
	const pos = t.selectionStart ?? t.value.length; const bt = t.value.slice(0, pos);
	if (act && act.t === t) {
		const q = t.value.slice(act.a + 2, pos);
		if (pos < act.a + 2 || t.value.slice(act.a, act.a + 2) !== ";;" || /\n/.test(q) || q.length > 24) { closePop(); return; }
		if (/\s$/.test(q)) { const k = q.trim().toLowerCase(); const tp = allTpl(hub).find((x) => x.k.toLowerCase() === k) ?? (k && act.items.length === 1 ? act.items[0] : undefined); const a = act.a; closePop(); if (tp) pick(hub, t, tp, a, pos); return; }
		act.sel = 0; drawPicker(q); return;
	}
	const m = /;;([a-z0-9]{2,12})\s$/i.exec(bt);
	if (m) { const tp = allTpl(hub).find((x) => x.k.toLowerCase() === m[1].toLowerCase()); if (tp) { pick(hub, t, tp, pos - m[0].length, pos); return; } }
	if (bt.endsWith(";;")) openPicker(hub, t, pos - 2);
}
function insert(t: Field, a: number, b: number, txt: string) {
	busy = true;
	const v = t.value; t.value = v.slice(0, a) + txt + v.slice(b);
	const c = a + txt.length; t.focus(); try { t.setSelectionRange(c, c); } catch { /* input date dll. */ }
	t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true }));
	if (t instanceof HTMLTextAreaElement) { t.style.height = "auto"; t.style.height = Math.min(600, t.scrollHeight + 4) + "px"; }
	busy = false;
}
function place(t: HTMLElement, p: HTMLElement) {
	const r = t.getBoundingClientRect(); const W = Math.min(380, window.innerWidth - 16);
	p.style.width = W + "px"; p.style.left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8)) + "px";
	const below = r.bottom + 6; const h = Math.min(360, window.innerHeight * 0.55);
	if (below + h < window.innerHeight - 8) { p.style.top = below + "px"; p.style.maxHeight = h + "px"; }
	else { p.style.bottom = Math.max(8, window.innerHeight - r.top + 6) + "px"; p.style.maxHeight = Math.min(h, r.top - 16) + "px"; }
}
function drawPicker(q: string) {
	if (!act) return; const A = act; const s = fs(A.hub);
	const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
	A.items = allTpl(A.hub).filter((x) => w.every((y) => `${x.k} ${x.t} ${x.cat} ${x.body}`.toLowerCase().includes(y)))
		.sort((x, y) => Number(!x.k.startsWith(w[0] ?? "~")) - Number(!y.k.startsWith(w[0] ?? "~")) || (s.used[y.id] ?? 0) - (s.used[x.id] ?? 0));
	A.sel = Math.min(A.sel, Math.max(0, A.items.length - 1));
	A.q.setText(q ? `;;${q}` : "ketik untuk menyaring…");
	A.list.empty();
	if (!A.items.length) A.list.createDiv({ cls: "mp-fr-pe", text: "Tidak ada frasa cocok — Esc untuk batal" });
	A.items.slice(0, 40).forEach((x, i) => {
		const r = A.list.createDiv("mp-fr-pi" + (i === A.sel ? " is-sel" : ""));
		r.createSpan({ cls: "mp-fr-pk", text: ";;" + x.k }); const tx = r.createDiv("mp-fr-pt"); tx.createDiv({ cls: "mp-fr-ptt", text: x.t }); tx.createDiv({ cls: "mp-fr-pts", text: x.body.replace(/\n/g, " · ").slice(0, 90) });
		r.onmousedown = (e) => e.preventDefault(); r.onclick = () => { choose(i); };
	});
	A.list.querySelector(".is-sel")?.scrollIntoView({ block: "nearest" });
}
function choose(i: number) {
	if (!act) return; const A = act; const x = A.items[i]; if (!x) return;
	const end = A.t.selectionStart ?? A.t.value.length; const a = A.a; const t = A.t; const hub = A.hub;
	closePop(); pick(hub, t, x, a, Math.max(end, a + 2));
}
function openPicker(hub: HubView, t: Field, a: number) {
	closePop();
	const p = document.body.createDiv("mp-fr-pop"); pop = p; place(t, p);
	const hd = p.createDiv("mp-fr-ph"); setIcon(hd.createSpan(), "zap");
	const q = hd.createSpan({ cls: "mp-fr-pq" });
	hd.createSpan({ cls: "mp-fr-phk", text: "↑↓ · Enter · Esc" });
	const list = p.createDiv("mp-fr-pl");
	const key = (ev: Event) => {
		const e = ev as KeyboardEvent; if (!act) return;
		if (e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); act.sel = Math.min(act.items.length - 1, act.sel + 1); drawPicker(t.value.slice(a + 2, t.selectionStart ?? 0)); }
		else if (e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); act.sel = Math.max(0, act.sel - 1); drawPicker(t.value.slice(a + 2, t.selectionStart ?? 0)); }
		else if (e.key === "Enter" || e.key === "Tab") { if (!act.items.length) return; e.preventDefault(); e.stopPropagation(); choose(act.sel); }
		else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePop(); }
	};
	t.addEventListener("keydown", key, true);
	act = { t, a, sel: 0, items: [], list, q, key, hub };
	drawPicker("");
	const off = (e: MouseEvent) => { if (pop && !pop.contains(e.target as Node) && e.target !== t) { closePop(); document.removeEventListener("mousedown", off, true); } };
	document.addEventListener("mousedown", off, true);
}
function pick(hub: HubView, t: Field, x: Tpl, a: number, b: number) {
	const s = fs(hub); s.used[x.id] = (s.used[x.id] ?? 0) + 1; sv(hub);
	const ps = promptsOf(x.body);
	if (!ps.length) { insert(t, a, b, fill(hub, x.body)); play("click"); return; }
	closePop();
	const p = document.body.createDiv("mp-fr-pop is-form"); pop = p; place(t, p);
	const hd = p.createDiv("mp-fr-fh"); hd.createSpan({ cls: "mp-fr-pk", text: ";;" + x.k }); hd.createSpan({ text: x.t });
	const ans: Record<string, string> = {};
	const f = p.createDiv("mp-fr-ff");
	const ins: HTMLInputElement[] = [];
	for (const l of ps) { const r = f.createDiv("mp-fr-fr"); r.createEl("label", { text: l }); const i = r.createEl("input", { type: "text" }); i.oninput = () => { ans[l] = i.value; pv.setText(fill(hub, x.body, ans)); }; ins.push(i); }
	const pv = p.createDiv({ cls: "mp-fr-pv", text: fill(hub, x.body, ans) });
	const go = () => { closePop(); insert(t, a, b, fill(hub, x.body, ans)); play("click"); };
	ins.forEach((i, k) => { i.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); if (k < ins.length - 1) ins[k + 1].focus(); else go(); } else if (e.key === "Escape") { closePop(); t.focus(); } }; });
	const r = p.createDiv("mp-fr-fb");
	const ok = r.createEl("button", { cls: "mod-cta", text: "Sisipkan" }); ok.onclick = go;
	const sk = r.createEl("button", { text: "Sisipkan tanpa isian" }); sk.onclick = () => { closePop(); insert(t, a, b, fill(hub, x.body)); };
	const off = (e: MouseEvent) => { if (pop && !pop.contains(e.target as Node)) { closePop(); document.removeEventListener("mousedown", off, true); } };
	document.addEventListener("mousedown", off, true);
	window.setTimeout(() => ins[0]?.focus(), 10);
}

// ---------------------------------------------------------------- halaman pengelola
export function renderFrasa(hub: HubView, el: HTMLElement) {
	const s = fs(hub);
	el.style.setProperty("--c", "#ca8a04");
	const hero = el.createDiv("mp-fr-hero");
	const hl = hero.createDiv("mp-fr-hl");
	hl.createDiv({ cls: "mp-bh-hk", text: "PRODUKTIVITAS" });
	hl.createDiv({ cls: "mp-bh-ht", text: "Frasa cepat" });
	hl.createDiv({ cls: "mp-bh-hs", text: "Ketik ;; di kolom teks mana pun di MedPro (CPPT, SOAP, surat, konsul…) untuk menyisipkan template. Data pasien aktif terisi otomatis." });
	const sw = hero.createEl("button", { cls: "mp-fr-sw" + (s.on ? " is-on" : "") }); sw.createSpan({ cls: "mp-fr-swk" }); sw.createSpan({ text: s.on ? "Aktif" : "Mati" });
	sw.onclick = () => { s.on = !s.on; sv(hub); hub.renderPage(); };
	// coba
	const tr = el.createDiv("mp-fr-try");
	tr.createDiv({ cls: "mp-fr-tryh", text: "✍️ Coba di sini — ketik ;; atau ;;pfn lalu spasi" });
	const ta = tr.createEl("textarea", { attr: { rows: "4", placeholder: "Ketik ;; …" } });
	void ta;
	const keys = tr.createDiv("mp-fr-keys");
	for (const k of ["nama", "usia", "jk", "bb", "rm", "ruang", "dpjp", "alergi", "tgl", "jam", "dokter"]) keys.createSpan({ text: `{${k}}` });
	keys.createSpan({ cls: "is-q", text: "{?Isian}" });
	// filter
	const fb = el.createDiv("mp-bh-search");
	setIcon(fb.createSpan(), "search");
	const q = fb.createEl("input", { type: "text", attr: { placeholder: "Cari frasa…", "data-no-frasa": "1" } }); q.value = s.q;
	q.oninput = () => { s.q = q.value; drawList(); };
	const cats = el.createDiv("mp-bh-cats");
	for (const c of ["", ...CATS]) { const b = cats.createEl("button", { cls: "mp-bh-cat" + (s.cat === c ? " is-on" : ""), text: c || "Semua" }); b.onclick = () => { s.cat = c; sv(hub); hub.renderPage(); }; }
	const addb = el.createEl("button", { cls: "mp-bh-add mp-fr-add", text: "＋ Buat frasa sendiri" });
	addb.onclick = () => { s.draft = { id: uid(), k: "", t: "", cat: s.cat || "Pemeriksaan", body: "", custom: true }; s.edit = s.draft.id; sv(hub); hub.renderPage(); };
	if (s.draft && s.edit === s.draft.id) editor(hub, el, s.draft, true);
	const list = el.createDiv("mp-fr-list");
	const drawList = () => {
		list.empty();
		const w = s.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
		const all = allTpl(hub, true).filter((x) => (!s.cat || x.cat === s.cat) && w.every((y) => `${x.k} ${x.t} ${x.body}`.toLowerCase().includes(y)));
		if (!all.length) { list.createDiv({ cls: "mp-fr-pe", text: "Tidak ada frasa." }); return; }
		for (const x of all) {
			const hid = s.hide.includes(x.id);
			const c = list.createDiv("mp-fr-item" + (hid ? " is-hid" : ""));
			const h = c.createDiv("mp-fr-ih");
			h.createSpan({ cls: "mp-fr-pk", text: ";;" + x.k });
			h.createSpan({ cls: "mp-fr-it", text: x.t });
			if (x.custom) h.createSpan({ cls: "mp-fr-tag", text: "milik saya" });
			if (s.used[x.id]) h.createSpan({ cls: "mp-fr-tag is-n", text: `${s.used[x.id]}×` });
			const pre = c.createDiv({ cls: "mp-fr-body", text: x.body });
			pre.onclick = () => pre.toggleClass("is-open", !pre.hasClass("is-open"));
			const a = c.createDiv("mp-fr-ia");
			const ib = (ic: string, l: string, on: () => void) => { const b = a.createEl("button", { attr: { "aria-label": l, title: l } }); setIcon(b, ic); b.onclick = on; };
			ib("copy", "Salin (terisi)", () => void copy(fill(hub, x.body)));
			ib("pencil", "Edit", () => { s.draft = x.custom ? x : { ...x, id: uid(), custom: true }; s.edit = s.draft.id; sv(hub); hub.renderPage(); hub.mainEl?.scrollTo({ top: 0 }); });
			if (x.custom) ib("trash-2", "Hapus", () => { const c = s.custom.find((y) => y.id === x.id); if (c) dsBuang(hub.contentEl, () => s.custom, (L) => { s.custom = L; sv(hub); }, c, "Frasa", drawList); });
			else ib(hid ? "eye" : "eye-off", hid ? "Tampilkan" : "Sembunyikan dari pemilih", () => { s.hide = hid ? s.hide.filter((y) => y !== x.id) : [...s.hide, x.id]; sv(hub); drawList(); });
		}
	};
	drawList();
	note(el, "Frasa adalah kerangka — selalu sesuaikan dengan temuan nyata pasien sebelum disimpan.", "", "info");
}
function editor(hub: HubView, el: HTMLElement, d: Tpl, isNew: boolean) {
	const s = fs(hub);
	const c = el.createDiv("mp-fr-ed");
	c.createDiv({ cls: "mp-fr-edh", text: isNew && !s.custom.some((x) => x.id === d.id) ? "Frasa baru" : "Edit frasa" });
	const r1 = c.createDiv("mp-fr-edr");
	const f = (l: string, v: string, on: (x: string) => void, ph = "", w = "") => { const x = r1.createDiv("mp-k-field"); if (w) x.style.flex = w; x.createEl("label", { cls: "mp-k-label", text: l }); const i = x.createEl("input", { cls: "mp-k-in", type: "text", attr: { placeholder: ph, "data-no-frasa": "1" } }); i.value = v; i.oninput = () => on(i.value); return i; };
	f("Kode (setelah ;;)", d.k, (v) => { d.k = v.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 12); }, "mis. pfthorax", "0 0 160px");
	f("Judul", d.t, (v) => { d.t = v; }, "mis. PF thorax lengkap", "1");
	const cs = c.createDiv("mp-bh-cats");
	for (const k of CATS) { const b = cs.createEl("button", { cls: "mp-bh-cat" + (d.cat === k ? " is-on" : ""), text: k }); b.onclick = () => { d.cat = k; cs.querySelectorAll(".mp-bh-cat").forEach((y) => y.removeClass("is-on")); b.addClass("is-on"); }; }
	const ta = c.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: "8", placeholder: "Isi frasa… gunakan {nama}, {usia}, {?Isian manual}", "data-no-frasa": "1" } });
	ta.value = d.body; ta.oninput = () => { d.body = ta.value; };
	const ins = c.createDiv("mp-fr-keys");
	for (const k of ["{nama}", "{usia}", "{jk}", "{bb}", "{ruang}", "{dpjp}", "{tgl}", "{jam}", "{dokter}", "{?…}"]) { const b = ins.createEl("button", { text: k }); b.onclick = () => { const p = ta.selectionStart ?? ta.value.length; const v = k === "{?…}" ? "{?Isian}" : k; ta.value = ta.value.slice(0, p) + v + ta.value.slice(p); d.body = ta.value; ta.focus(); }; }
	const r = c.createDiv("mp-in-arow");
	btn(r, "Simpan", "save", () => {
		if (!d.k || !d.t.trim() || !d.body.trim()) { new Notice("Isi kode, judul, dan isi frasa."); return; }
		if (s.custom.some((x) => x.k === d.k && x.id !== d.id)) { new Notice(`Kode ;;${d.k} sudah dipakai.`); return; }
		const i = s.custom.findIndex((x) => x.id === d.id); if (i >= 0) s.custom[i] = d; else s.custom.unshift(d);
		s.draft = null; s.edit = ""; play("coin"); sv(hub); hub.renderPage();
	}, "primary");
	btn(r, "Batal", "x", () => { s.draft = null; s.edit = ""; sv(hub); hub.renderPage(); }, "ghost");
}
