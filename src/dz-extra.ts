/**
 * MedPro 3.4 — Fitur tambahan halaman penyakit:
 * tanda bahaya di atas · tabel klasifikasi · algoritma bertahap · rujukan TACC/BPJS siap salin · skor bawaan ·
 * penunjang FKTP vs rujukan · edukasi WhatsApp · ICD-10/ICD-9-CM sekali ketuk · kontrol & target · populasi khusus ·
 * penyakit wajib lapor · komorbid · kartu hafalan berjeda (SRS) · tabel perbandingan · ilustrasi & galeri foto ·
 * target belajar harian · riwayat pasien CPPT · penyakit endemik · sumber & tanggal · bagikan PDF/gambar.
 */
import { Notice, TFile, normalizePath } from "obsidian";
import type { HubView } from "./hub-view";
import { acuanLvl, DISEASES, Disease, LEVELS, diseaseById } from "./med-dis";
import { DRUGS } from "./med-data";
import { copyText, med } from "./medis";
import { acc, mlist } from "./med-ui";
import { btn } from "./util";
import { cppt, cpptOpenPatient } from "./med-cppt";
import { ICD9 } from "./f-icd-data";
import { pregCat, lactCat, PCAT } from "./f-preg";
import { BEERS } from "./rx-data";
import { pdfBuild, pdfSave, isoDay } from "./kit";
import type { KT } from "./dz-plus";
import { A4_A } from "./dz-l4a";
import { A4_B } from "./dz-l4b";
import { A4_C } from "./dz-l4c";
import type { A4T } from "./dz-plus";
const A4: Record<string, A4T> = { ...A4_A, ...A4_B, ...A4_C };
import { KT4_A } from "./dz-kt4a";
import { KT4_B } from "./dz-kt4b";
const KT4: Record<string, KT[]> = { ...KT4_A, ...KT4_B };
import { ALGO, AN, CMPS, ENDEMIC, ICD9_HINT, KOMORB, KTAB, NOTIF, SCORES, SCORE_FOR, SC, labSplit } from "./dz-kb";
import { ILLUS, illusFor } from "./dz-illus";

import { PLUS } from "./dz-plus-all";
import { deepOf } from "./dz51/index";
import { allCards as fcAll } from "./fc/store";
import { BARU_T, CATAT_T } from "./dz-plus-t";
export { PLUS };
export const PLUS_REVIEWED = "Desember 2026";

// ------------------------------------------------------------------ penyimpanan
interface XState { srs: Record<string, { b: number; due: number }>; dzDay: Record<string, string[]>; dzTarget: number; endemic: string[]; dzPhotos: Record<string, { path: string; cap: string; src: string }[]>; algo: Record<string, string> }
export function xs(hub: HubView): XState {
	const m = med(hub.plugin) as unknown as Partial<XState>;
	m.srs ??= {}; m.dzDay ??= {}; m.dzTarget ??= 3; m.endemic ??= []; m.dzPhotos ??= {}; m.algo ??= {};
	return m as XState;
}
/** Dipanggil saat penyakit ditandai dipelajari — untuk target harian & streak. */
export function noteLearned(hub: HubView, id: string) { const s = xs(hub); const k = isoDay(); const a = (s.dzDay[k] ??= []); if (!a.includes(id)) a.push(id); hub.plugin.requestSave(); }
export const endemicIds = (hub: HubView) => xs(hub).endemic;

const sv = (hub: HubView) => hub.plugin.requestSave();
const short = (s: string, n = 140) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

// ------------------------------------------------------------------ data turunan
/** Tanda bahaya: dari materi pendalaman atau dari kriteria rujukan + komplikasi. */
export function redFlags(d: Disease): string[] {
	const p = PLUS[d.id];
	if (p?.rf?.length) return p.rf;
	const out: string[] = [];
	for (const x of d.rujuk ?? []) out.push(x);
	for (const x of d.klinis) if (/tanda bahaya|red flag|gawat|syok|penurunan kesadaran|sesak berat|kejang/i.test(x)) out.push(x);
	if (out.length < 2) for (const x of (d.komp ?? []).slice(0, 2)) out.push(`Komplikasi: ${x}`);
	return [...new Set(out)].slice(0, 5);
}
export function redFlagBox(el: HTMLElement, d: Disease) {
	const rf = redFlags(d);
	if (!rf.length) return;
	const b = el.createDiv("mp-dzx-rf");
	const h = b.createDiv("mp-dzx-rfh");
	h.createSpan({ text: "🚨 Tanda bahaya" });
	h.createSpan({ cls: "mp-dzx-rfs", text: PLUS[d.id]?.rf ? "segera rujuk/tangani" : "dari kriteria rujukan" });
	const ul = b.createEl("ul");
	for (const x of rf) ul.createEl("li", { text: x });
}

// ------------------------------------------------------------------ tabel
export function table(parent: HTMLElement, k: KT) {
	const w = parent.createDiv("mp-dzx-tw");
	if (k.t) w.createDiv({ cls: "mp-dzx-tt", text: k.t });
	const sc = w.createDiv("mp-dzx-ts");
	const t = sc.createEl("table", { cls: "mp-dzx-t" });
	t.style.minWidth = k.h.length >= 4 ? "560px" : "0";
	const hr = t.createEl("thead").createEl("tr");
	for (const h of k.h) hr.createEl("th", { text: h });
	const tb = t.createEl("tbody");
	for (const r of k.r) { const tr = tb.createEl("tr"); r.forEach((c, i) => tr.createEl(i === 0 ? "th" : "td", { text: c })); }
	if (k.n) w.createDiv({ cls: "mp-dzx-tn", text: k.n });
	return w;
}
/** Klasifikasi: tabel terkurasi, atau tabel otomatis dari butir "Dasar: isi". */
export function klasTables(parent: HTMLElement, d: Disease) {
	const kt = KTAB[d.id] ?? KT4[d.id];
	if (kt) { for (const k of kt) table(parent, k); }
	if (!d.klas.length) return;
	const rows = d.klas.map((x) => { const m = x.match(/^([^:—–]{2,60})\s*[:—–]\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : ["•", x]; });
	if (rows.every((r) => r[0] === "•")) { if (!kt) table(parent, { t: "", h: ["Klasifikasi"], r: d.klas.map((x) => [x]) }); else mlist(parent, d.klas); return; }
	table(parent, { t: kt ? "Klasifikasi lain" : "", h: ["Dasar / jenis", "Keterangan"], r: rows.map((r) => (r[0] === "•" ? ["—", r[1]] : r)) });
}

/** Peran dokter layanan primer menurut tingkat SKDI (penyakit non-tuntas). */
export function roleBox(body: HTMLElement, d: Disease) {
	const p = PLUS[d.id];
	if (d.lvl === "4" || !LEVELS[d.lvl]) return;
	const L = LEVELS[d.lvl];
	const k = acc(body, "🩺", `Peran dokter di layanan primer (${acuanLvl(d)} ${d.lvl})`, true, "is-role");
	k.createDiv({ cls: "mp-md-p", text: L.desc });
	const steps = d.lvl === "3B" ? ["Kenali cepat dari anamnesis & PF", "Stabilkan: ABC, akses IV, obat penyelamat", "Rujuk segera dengan pendampingan"] : d.lvl === "3A" ? ["Tegakkan diagnosis klinis + penunjang sederhana", "Beri terapi pendahuluan", "Rujuk terencana, terima rujuk balik"] : d.lvl === "2" ? ["Tegakkan diagnosis klinis", "Tangani keluhan yang aman ditangani", "Rujuk ke spesialis yang tepat"] : ["Kenali gambaran klinis", "Jelaskan ke pasien/keluarga", "Rujuk & tindak lanjuti"];
	const fl = k.createDiv("mp-dzx-flow");
	steps.forEach((x, i) => { const st = fl.createDiv("mp-dzx-fs"); st.style.setProperty("--c", L.color); st.createSpan({ cls: "mp-dzx-fn", text: String(i + 1) }); st.createSpan({ text: x }); });
	if (p?.ke) k.createDiv({ cls: "mp-dzx-ke", text: `🏥 Rujuk ke: ${p.ke}` });
}

// ------------------------------------------------------------------ RINGKASAN: prognosis, pencegahan, komorbid, poin ujian
export function ringkasExtra(hub: HubView, body: HTMLElement, d: Disease, openD: (id: string, tab?: string) => void) {
	const p = PLUS[d.id];
	if (p?.hy?.length || p?.mn) {
		const k = acc(body, "⭐", "Poin penting (klinis & UKMPPD)", true, "is-accent");
		if (p.hy) mlist(k, p.hy);
		if (p.mn) k.createDiv({ cls: "mp-dzx-mn", text: `🧠 Mnemonik: ${p.mn}` });
	}
	if (p?.prog) acc(body, "📈", "Prognosis", false).createDiv({ cls: "mp-md-p", text: p.prog });
	if (p?.cegah?.length && p.cegah[0] !== "—") { const k = acc(body, "🛡️", "Pencegahan", false); mlist(k, p.cegah); tandaT(k, d.id, "cegah"); }
	const kom = (KOMORB[d.id] ?? []).map((id) => diseaseById(id)).filter((x): x is Disease => !!x);
	if (kom.length) {
		const k = acc(body, "🔗", `Penyakit yang sering menyertai (${kom.length})`, false);
		const w = k.createDiv("mp-dz-links");
		for (const x of kom) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: `${x.name} ↗` }); b.onclick = () => openD(x.id, "ringkas"); }
		k.createDiv({ cls: "mp-small mp-muted", text: "Skrining penyakit penyerta ini saat kontrol — juga dasar 'Comorbidity' pada kriteria rujukan TACC." });
	}
}

// ------------------------------------------------------------------ DIAGNOSIS: penunjang, skor, perbandingan, ICD
export function dxExtra(hub: HubView, body: HTMLElement, d: Disease, openD: (id: string, tab?: string) => void) {
	const p = PLUS[d.id];
	const [a, b] = p?.lab ?? labSplit([...(d.lab ?? []), ...d.dx.filter((x) => /periksa|pemeriksaan|tes |uji |rapid|kultur|foto|usg|lab|darah|urin|feses/i.test(x))]);
	if (a.length || b.length) {
		const k = acc(body, "🧪", "Pemeriksaan penunjang: tersedia di FKTP vs perlu rujukan", true);
		const g = k.createDiv("mp-dzx-lab");
		const c1 = g.createDiv("mp-dzx-labc is-fktp"); c1.createDiv({ cls: "mp-dzx-labh", text: "🏥 Tersedia di Puskesmas/klinik" }); mlist(c1, a.length ? a : ["— (diagnosis klinis)"]);
		const c2 = g.createDiv("mp-dzx-labc is-rs"); c2.createDiv({ cls: "mp-dzx-labh", text: "🏨 Perlu rujukan/laboratorium RS" }); mlist(c2, b.length ? b : ["—"]);
		if (!p?.lab) k.createDiv({ cls: "mp-small mp-muted", text: "Dipilah otomatis dari materi — sesuaikan dengan ketersediaan di faskes Anda." });
	}
	for (const sid of SCORE_FOR[d.id] ?? []) { const sc = SCORES.find((x) => x.id === sid); if (sc) scoreCalc(hub, acc(body, "🧮", sc.t, true), sc); }
	for (const c of CMPS.filter((x) => x.ids.includes(d.id))) {
		const k = acc(body, "⚖️", `Perbandingan: ${c.t}`, false);
		table(k, { t: "", h: c.h, r: c.r });
		const w = k.createDiv("mp-dz-links");
		for (const id of c.ids) { if (id === d.id) continue; const x = diseaseById(id); if (!x) continue; const bb = w.createEl("button", { cls: "mp-md-rchip is-link", text: `${x.name} ↗` }); bb.onclick = () => openD(x.id, "dx"); }
	}
	icdBox(hub, body, d);
}
function scoreCalc(hub: HubView, el: HTMLElement, sc: SC) {
	const val: number[] = sc.items.map(() => 0);
	const out = el.createDiv("mp-dzx-scout");
	const draw = () => {
		const tot = val.reduce((a, b) => a + b, 0);
		const it = sc.interp.find(([mx]) => tot <= mx) ?? sc.interp[sc.interp.length - 1];
		out.empty(); out.className = "mp-dzx-scout is-" + it[2];
		out.createDiv({ cls: "mp-dzx-scv", text: String(Math.round(tot * 10) / 10) });
		out.createDiv({ cls: "mp-dzx-sct", text: it[1] });
	};
	const list = el.createDiv("mp-dzx-sc");
	sc.items.forEach((it, i) => {
		const r = list.createDiv("mp-dzx-sci");
		r.createDiv({ cls: "mp-dzx-scl", text: it.l });
		if (it.o) {
			const sg = r.createDiv("mp-dzx-seg");
			it.o.forEach(([lab, pts], j) => { const b = sg.createEl("button", { cls: "mp-dzx-sb" + (j === 0 ? " is-on" : ""), text: lab }); if (j === 0) val[i] = pts; b.onclick = () => { val[i] = pts; sg.querySelectorAll(".mp-dzx-sb").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; });
		} else {
			const b = r.createEl("button", { cls: "mp-dzx-tg", text: `+${it.p}` });
			b.onclick = () => { val[i] = val[i] ? 0 : it.p ?? 1; b.toggleClass("is-on", !!val[i]); draw(); };
		}
	});
	el.appendChild(out);
	if (sc.note) el.createDiv({ cls: "mp-small mp-muted", text: sc.note });
	draw();
	void hub;
}
function icdBox(hub: HubView, body: HTMLElement, d: Disease) {
	const k = acc(body, "🏷️", "Kode ICD-10 & ICD-9-CM (P-Care/RME)", false);
	const codes = (d.icd ?? "").split(/\s*[/,;]\s*/).filter(Boolean);
	const w = k.createDiv("mp-dz-links");
	for (const c of codes) { const b = w.createEl("button", { cls: "mp-md-rchip is-link mp-dzx-code", text: `📋 ${c}` }); b.onclick = () => copyText(c, `Kode ${c} disalin`); }
	if (codes.length) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: "📋 Format P-Care" }); b.onclick = () => copyText(`${codes[0]} - ${d.name}`, "Diagnosis + kode disalin"); }
	if (!codes.length) k.createDiv({ cls: "mp-small mp-muted", text: "Kode ICD belum tersedia untuk penyakit ini — cari di menu ICD-10." });
	const txt = [...d.non, ...d.farm, ...(d.dx ?? [])].join(" ");
	const keys = ICD9_HINT.filter(([re]) => re.test(txt)).flatMap(([, ks]) => ks);
	const hits = keys.length ? ICD9.filter((x) => keys.some((kw) => x[1].toLowerCase().includes(kw))).slice(0, 6) : [];
	if (hits.length) {
		k.createDiv({ cls: "mp-small mp-strong", text: "Tindakan terkait (ICD-9-CM):" });
		const w2 = k.createDiv("mp-dz-links");
		for (const h of hits) { const b = w2.createEl("button", { cls: "mp-md-rchip is-link", text: `📋 ${h[0]} ${short(h[1], 48)}` }); b.onclick = () => copyText(`${h[0]} - ${h[1]}`, "Kode tindakan disalin"); }
	}
	const lk = k.createEl("a", { cls: "mp-small", text: "Cari kode lain di menu ICD-10/ICD-9-CM ↗", href: "#" }); lk.onclick = (e) => { e.preventDefault(); hub.navigate("micd"); };
}

// ------------------------------------------------------------------ TATA LAKSANA: algoritma, kontrol, TACC, notifikasi
/** Bagian awal tab tata laksana: alur keputusan & terapi pendahuluan sebelum rujuk. */
export function txLead(hub: HubView, body: HTMLElement, d: Disease) {
	const al = ALGO[d.id] ?? algo4(d);
	if (al) algoBox(hub, acc(body, "🧭", `Alur tata laksana: ${al.t}`, true, "is-accent"), d.id, al.root);
	const p = PLUS[d.id];
	if (p?.pre?.length) {
		const k = acc(body, "🚑", d.lvl === "3B" ? "Terapi pendahuluan gawat darurat sebelum merujuk" : d.lvl === "3A" ? "Terapi pendahuluan sebelum merujuk" : "Tindakan awal di FKTP sebelum merujuk", true, d.lvl === "3B" ? "is-red" : "is-amber");
		mlist(k, p.pre);
		if (p.ke) k.createDiv({ cls: "mp-dzx-ke", text: `🏥 Rujuk ke: ${p.ke}` });
	} else if (p?.ke) acc(body, "🏥", "Rujuk ke", true).createDiv({ cls: "mp-md-p", text: p.ke });
}
export function txExtra(hub: HubView, body: HTMLElement, d: Disease) {
	const p = PLUS[d.id];
	if (p?.ktrl?.length) { const k = acc(body, "📅", d.lvl === "4" ? "Kontrol, pemantauan & target terapi" : "Tindak lanjut & rujuk balik", true); mlist(k, p.ktrl); tandaT(k, d.id, "ktrl"); }
	taccBox(hub, acc(body, "🚑", "Rujukan BPJS: kriteria TACC & alasan siap salin", false), d);
	const nf = NOTIF.filter((x) => x.re.test(`${d.name} ${d.en ?? ""} ${d.id}`));
	if (nf.length) {
		const k = acc(body, "📣", "Wajib lapor / notifikasi", true, "is-amber");
		for (const x of nf) { const r = k.createDiv("mp-dzx-nf"); r.createDiv({ cls: "mp-strong", text: x.jenis }); r.createDiv({ cls: "mp-small", text: `⏱️ ${x.waktu}` }); r.createDiv({ cls: "mp-small mp-muted", text: x.ket }); }
	}
}
/** Alur ringkas tingkat 4: tanda bahaya → pilihan klinis (data A4). */
function algo4(d: Disease): { t: string; root: AN } | undefined {
	const a = A4[d.id];
	if (!a) return undefined;
	const rf = redFlags(d);
	return { t: a.t, root: { q: `Ada tanda bahaya? (${rf.slice(0, 3).map((x) => x.split(/[(:—]/)[0].trim().toLowerCase()).join("; ")}${rf.length > 3 ? "; …" : ""})`, o: [
		["Ya", { r: "Stabilkan lalu rujuk", tone: "red", s: a.red ?? ["Stabilkan jalan napas, napas, sirkulasi; pasang akses IV bila perlu", "Beri terapi pendahuluan sesuai kondisi", "Rujuk ke RS dengan surat rujukan & pendampingan bila tidak stabil"] }],
		["Tidak", { q: a.q, o: a.o.map(([l, r, tone, s]) => [l, typeof r === "string" ? { r, tone, s } : r] as [string, AN]) }],
	] } };
}
function algoBox(hub: HubView, el: HTMLElement, id: string, root: AN) {
	const s = xs(hub);
	const path = (s.algo[id] ?? "").split(".").filter(Boolean).map(Number);
	const wrap = el.createDiv("mp-dzx-algo");
	const draw = () => {
		wrap.empty();
		let node = root;
		const trail: string[] = [];
		for (const ix of path) { const o = node.o?.[ix]; if (!o) break; trail.push(`${node.q} → ${o[0]}`); node = o[1]; }
		for (const t of trail) wrap.createDiv({ cls: "mp-dzx-algot", text: `✓ ${t}` });
		if (node.q && node.o) {
			const q = wrap.createDiv("mp-dzx-algoq"); q.createDiv({ cls: "mp-strong", text: node.q });
			const opts = q.createDiv("mp-dzx-algoo");
			node.o.forEach(([lab], i) => { const b = opts.createEl("button", { cls: "mp-dzx-algob", text: lab }); b.onclick = () => { path.push(i); s.algo[id] = path.join("."); sv(hub); draw(); }; });
		}
		if (node.r) {
			const r = wrap.createDiv("mp-dzx-algor is-" + (node.tone ?? "blue"));
			r.createDiv({ cls: "mp-strong", text: node.r });
			if (node.s) { const ul = r.createEl("ul"); for (const x of node.s) ul.createEl("li", { text: x }); }
		}
		if (path.length) { const b = wrap.createEl("button", { cls: "mp-dzx-algoreset", text: "↺ Ulangi dari awal" }); b.onclick = () => { path.length = 0; s.algo[id] = ""; sv(hub); draw(); }; }
	};
	draw();
}
function taccBox(hub: HubView, el: HTMLElement, d: Disease) {
	const lv = LEVELS[d.lvl];
	const tuntas = d.lvl === "4";
	el.createDiv({ cls: "mp-dzx-tacc0 " + (tuntas ? "is-t" : "is-r"), text: tuntas ? `Tingkat ${d.lvl}: penyakit yang harus tuntas di FKTP (non-spesialistik). Rujukan BPJS hanya bila memenuhi kriteria TACC.` : `${lv?.label ?? d.lvl} — ${lv?.short ?? ""}: rujukan sesuai kompetensi (tidak perlu TACC).` });
	const T: [string, string, string[]][] = [
		["T", "Time — perjalanan penyakit/terapi melewati batas waktu", ["Tidak membaik setelah terapi standar di FKTP", "Penyakit menjadi kronik/berulang di luar kemampuan FKTP"]],
		["A", "Age — usia ekstrem meningkatkan risiko", ["Bayi/anak kecil dengan risiko perburukan", "Lansia dengan risiko komplikasi"]],
		["C", "Complication — komplikasi yang memperberat", [...(d.komp ?? []).slice(0, 4), ...(PLUS[d.id]?.rf ?? []).slice(0, 3)]],
		["C2", "Comorbidity — penyakit penyerta yang memperberat", (KOMORB[d.id] ?? []).map((x) => diseaseById(x)?.name).filter((x): x is string => !!x).slice(0, 6)],
	];
	const sel = new Map<string, Set<string>>();
	const box = el.createDiv("mp-dzx-tacc");
	for (const [key, title, opts] of T) {
		const g = box.createDiv("mp-dzx-taccg");
		g.createDiv({ cls: "mp-strong", text: title });
		const w = g.createDiv("mp-k-chips");
		const set = new Set<string>(); sel.set(key, set);
		for (const o of opts.filter(Boolean)) { const b = w.createEl("button", { cls: "mp-dzx-sb", text: short(o, 70) }); b.onclick = () => { if (set.has(o)) set.delete(o); else set.add(o); b.toggleClass("is-on", set.has(o)); upd(); }; }
		const inp = g.createEl("input", { type: "text", cls: "mp-dzx-in", attr: { placeholder: "Tulis alasan lain…" } });
		inp.oninput = () => upd();
		inp.dataset.k = key;
	}
	const out = el.createEl("textarea", { cls: "mp-md-note mp-dzx-taccout", attr: { rows: "5" } });
	const upd = () => {
		const parts: string[] = [];
		const nm: Record<string, string> = { T: "Time", A: "Age", C: "Complication", C2: "Comorbidity" };
		for (const [key] of T) { const extra = (box.querySelector(`input[data-k="${key}"]`) as HTMLInputElement | null)?.value.trim(); const xs2 = [...(sel.get(key) ?? []), ...(extra ? [extra] : [])]; if (xs2.length) parts.push(`${nm[key]}: ${xs2.join("; ")}`); }
		out.value = `Diagnosis: ${d.name}${d.icd ? ` (${d.icd})` : ""}\n${tuntas ? "Alasan rujukan (TACC) — " : "Alasan rujukan — "}${parts.length ? parts.join(" | ") : (tuntas ? "pilih kriteria di atas" : `kompetensi ${lv?.label ?? d.lvl}: ${lv?.short ?? "perlu penanganan spesialis"}`)}\nTerapi yang sudah diberikan: …\nMohon evaluasi dan tata laksana lanjutan.`;
	};
	upd();
	const r = el.createDiv("mp-dz-links");
	btn(r, { text: "Salin alasan rujukan", icon: "copy", cls: "mp-btn-primary", onClick: () => copyText(out.value, "Alasan rujukan disalin") });
	if (d.rujuk?.length) { const k2 = el.createDiv("mp-small mp-muted"); k2.setText(`Kriteria rujukan dari materi: ${d.rujuk.join(" · ")}`); }
}

// ------------------------------------------------------------------ POPULASI KHUSUS
/** penanda kecil untuk isi 9.1 yang belum ditelaah klinisi */
export function tandaT(el: HTMLElement, id: string, bag: "ktrl" | "cegah" | "pop") { if (BARU_T.has(`${id}:${bag}`)) el.createDiv({ cls: "mp-small mp-muted mp-tandat", text: CATAT_T }); }
export function popTab(hub: HubView, body: HTMLElement, d: Disease) {
	const p = PLUS[d.id]?.pop ?? {};
	const ids = [...new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter((v): v is string => !!v))])];
	const ds = ids.map((id) => DRUGS.find((x) => x.id === id)).filter((x): x is (typeof DRUGS)[number] => !!x);
	const pane = (icon: string, title: string, note: string | undefined, rows: [string, string, string][], empty: string) => {
		const k = acc(body, icon, title, true, "is-pop");
		if (note) k.createDiv({ cls: "mp-dzx-pnote", text: note });
		if (rows.length) table(k, { t: "Obat terkait penyakit ini", h: ["Obat", "Status", "Catatan"], r: rows });
		else if (!note) k.createDiv({ cls: "mp-small mp-muted", text: empty });
	};
	const anakRows: [string, string, string][] = ds.map((x) => { const reg = x.regs.find((r) => r.who === "anak"); const minAge = (x as unknown as { minAge?: number }).minAge; return [x.name, reg ? "Ada dosis anak" : "Tidak ada dosis anak di database", reg ? (reg.note ?? "Lihat kalkulator dosis anak") : "Konsultasikan/rujuk"] as [string, string, string]; void minAge; });
	pane("🧒", "Anak", p.a, anakRows, "Belum ada catatan khusus anak.");
	const pr: [string, string, string][] = ds.map((x) => { const c = pregCat(x); return [x.name, PCAT[c]?.l ?? c, x.preg ?? PCAT[c]?.d ?? ""] as [string, string, string]; });
	pane("🤰", "Kehamilan", p.h, pr, "Belum ada catatan khusus kehamilan.");
	const lr: [string, string, string][] = ds.map((x) => { const c = lactCat(x); return [x.name, PCAT[c]?.l ?? c, x.lact ?? PCAT[c]?.d ?? ""] as [string, string, string]; });
	pane("🤱", "Menyusui", p.m, lr, "Belum ada catatan khusus menyusui.");
	const lsRows: [string, string, string][] = ds.filter((x) => BEERS[x.id] || x.renal).map((x) => [x.name, BEERS[x.id] ? "Beers/STOPP" : "Sesuaikan ginjal", BEERS[x.id] ?? x.renal ?? ""] as [string, string, string]);
	pane("👵", "Lansia (≥ 65 tahun)", p.l, lsRows, "Tidak ada obat terkait yang masuk kriteria Beers di database. Tetap mulai dosis rendah & cek fungsi ginjal.");
	tandaT(body, d.id, "pop");
	body.createDiv({ cls: "mp-small mp-muted", text: "Status obat kehamilan/menyusui dari database MedPro (ringkasan LactMed/kategori risiko). Verifikasi untuk tiap pasien." });
}

// ------------------------------------------------------------------ GAMBAR: ilustrasi, 3D, galeri foto
export function fotoTab(hub: HubView, body: HTMLElement, d: Disease, anat: (el: HTMLElement) => void) {
	const keys = illusFor(d.id, d.sys);
	for (const k of keys) {
		const a = acc(body, "🖍️", `Ilustrasi: ${ILLUS[k].t}`, true);
		const w = a.createDiv("mp-dzx-illus");
		w.innerHTML = ILLUS[k].svg();
		if (k === "rule9") w.addClass("is-narrow");
		a.createDiv({ cls: "mp-small mp-muted", text: "Ilustrasi skematis buatan MedPro (bukan foto pasien) — untuk mengenali pola temuan." });
	}
	anat(body);
	gallery(hub, acc(body, "📷", "Galeri foto klinis (offline)", true), d);
	const k = acc(body, "🔎", "Cari foto berlisensi terbuka", false);
	const q = encodeURIComponent(d.en || d.name);
	const links: [string, string, string][] = [
		["Wikimedia Commons", `https://commons.wikimedia.org/w/index.php?search=${q}&title=Special:MediaSearch&type=image`, "Banyak foto CC BY / CC BY-SA / domain publik — boleh dipakai dengan mencantumkan sumber & lisensi."],
		["Open-i (NIH)", `https://openi.nlm.nih.gov/gridquery?q=${q}`, "Gambar dari jurnal akses terbuka — periksa lisensi tiap gambar."],
	];
	for (const [n, u, t] of links) { const r = k.createDiv("mp-dzx-lk"); r.createEl("a", { text: `${n} ↗`, attr: { href: u } }); r.createDiv({ cls: "mp-small mp-muted", text: t }); }
	k.createDiv({ cls: "mp-small mp-muted", text: "Simpan foto ke HP, lalu tambahkan lewat Galeri di atas beserta sumber & lisensinya. Jangan memakai foto DermNet/MSD/atlas berbayar tanpa izin." });
}
function gallery(hub: HubView, el: HTMLElement, d: Disease) {
	const s = xs(hub);
	const items = (s.dzPhotos[d.id] ??= []);
	const grid = el.createDiv("mp-dzx-gal");
	const app = hub.plugin.app;
	const viewer = el.createDiv("mp-dzx-view");
	const draw = () => {
		grid.empty();
		if (!items.length) grid.createDiv({ cls: "mp-small mp-muted", text: "Belum ada foto. Tambahkan foto klinis Anda (dengan izin pasien, tanpa wajah/identitas) atau foto berlisensi terbuka." });
		items.forEach((it, i) => {
			const f = app.vault.getAbstractFileByPath(it.path);
			const c = grid.createDiv("mp-dzx-gi");
			if (f instanceof TFile) { const im = c.createEl("img", { attr: { src: app.vault.getResourcePath(f), alt: it.cap } }); im.onclick = () => { viewer.empty(); const big = viewer.createEl("img", { attr: { src: app.vault.getResourcePath(f) } }); big.onclick = () => viewer.empty(); viewer.createDiv({ cls: "mp-small", text: `${it.cap}${it.src ? ` — ${it.src}` : ""}` }); }; }
			else c.createDiv({ cls: "mp-small mp-muted", text: "File tidak ditemukan" });
			c.createDiv({ cls: "mp-dzx-gcap", text: it.cap || "(tanpa keterangan)" });
			if (it.src) c.createDiv({ cls: "mp-dzx-gsrc", text: it.src });
			const del = c.createEl("button", { cls: "mp-dzx-gdel", text: "✕", attr: { "aria-label": "Hapus dari galeri" } });
			del.onclick = () => { items.splice(i, 1); sv(hub); draw(); };
		});
	};
	draw();
	const add = el.createDiv("mp-dzx-gadd");
	const cap = add.createEl("input", { type: "text", cls: "mp-dzx-in", attr: { placeholder: "Keterangan (mis. lesi target di punggung)" } });
	const src = add.createEl("input", { type: "text", cls: "mp-dzx-in", attr: { placeholder: "Sumber & lisensi (mis. Koleksi pribadi / Wikimedia, CC BY-SA 4.0)" } });
	const file = add.createEl("input", { type: "file", attr: { accept: "image/*" } });
	file.style.display = "none";
	btn(add, { text: "Tambah foto", icon: "image-plus", cls: "mp-btn-primary", onClick: () => file.click() });
	file.onchange = async () => {
		const f = file.files?.[0]; if (!f) return;
		const dir = normalizePath(`${hub.plugin.data.settings.noteFolder || "MedPro"}/Foto penyakit/${d.id}`);
		try { if (!app.vault.getAbstractFileByPath(dir)) await app.vault.createFolder(dir); } catch { /* sudah ada */ }
		const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
		const path = normalizePath(`${dir}/${Date.now()}.${ext}`);
		await app.vault.createBinary(path, await f.arrayBuffer());
		items.push({ path, cap: cap.value.trim(), src: src.value.trim() });
		sv(hub); cap.value = ""; src.value = ""; file.value = ""; draw();
		new Notice("📷 Foto ditambahkan ke galeri (tersimpan offline di vault)");
	};
}

// ------------------------------------------------------------------ PASIEN: edukasi WA, riwayat CPPT, bagikan
export function pasienTab(hub: HubView, body: HTMLElement, d: Disease) {
	const p = PLUS[d.id];
	const k = acc(body, "💬", "Edukasi pasien siap kirim WhatsApp", true, "is-accent");
	const lay = (s: string) => s.replace(/\s*\([^)]*\)/g, "").replace(/\s{2,}/g, " ");
	const rf = redFlags(d).slice(0, 4).map(lay);
	const msg = [`Halo Bapak/Ibu 👋`, `Berikut penjelasan singkat tentang *${d.name}*:`, "", lay(d.def.split(/(?<=\.)\s/)[0]), "", "✅ *Yang perlu dilakukan di rumah:*", ...[...d.edu, ...d.non].slice(0, 5).map((x) => `• ${lay(x)}`), ...(p?.cegah?.length && p.cegah[0] !== "—" && !BARU_T.has(d.id + ":cegah") ? ["", "🛡️ *Pencegahan:*", ...p.cegah.slice(0, 3).map((x) => `• ${lay(x)}`)] : []), "", "⚠️ *Segera kembali/ke IGD bila:*", ...rf.map((x) => `• ${x}`), "", "Semoga lekas sembuh 🙏"].join("\n");
	const ta = k.createEl("textarea", { cls: "mp-md-note mp-dzx-wa", attr: { rows: "12" } });
	ta.value = msg;
	const r = k.createDiv("mp-dz-links");
	const ph = r.createEl("input", { type: "tel", cls: "mp-dzx-in", attr: { placeholder: "No. WA pasien (opsional)" } });
	btn(r, { text: "Kirim WhatsApp", icon: "message-circle", cls: "mp-btn-primary", onClick: () => { const n = ph.value.replace(/\D/g, "").replace(/^0/, "62"); window.open(`https://wa.me/${n}?text=${encodeURIComponent(ta.value)}`); } });
	btn(r, { text: "Salin", icon: "copy", onClick: () => copyText(ta.value, "Pesan edukasi disalin") });
	k.createDiv({ cls: "mp-small mp-muted", text: "Teks bisa diedit dulu sebelum dikirim (bahasa awam)." });
	// riwayat pasien CPPT
	const C = cppt(hub);
	const nm = d.name.toLowerCase();
	const notes = C.notes.filter((n) => n.dx?.some((x) => x.id === d.id || (x.name && (x.name.toLowerCase() === nm || nm.includes(x.name.toLowerCase()) || x.name.toLowerCase().includes(nm.split(/[ (/&,]/)[0]))))).sort((a, b) => b.t - a.t);
	const pids = [...new Set(notes.map((n) => n.pid))];
	const h = acc(body, "🗂️", `Pasien Anda dengan diagnosis ini (${pids.length})`, pids.length > 0);
	if (!pids.length) h.createDiv({ cls: "mp-small mp-muted", text: "Belum ada catatan CPPT dengan diagnosis ini." });
	for (const pid of pids.slice(0, 30)) {
		const pt = C.patients.find((x) => x.id === pid); if (!pt) continue;
		const last = notes.find((n) => n.pid === pid)!;
		const row = h.createEl("button", { cls: "mp-dzx-ptrow" });
		row.createDiv({ cls: "mp-strong", text: pt.name });
		row.createDiv({ cls: "mp-small mp-muted", text: `${new Date(last.t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · ${notes.filter((n) => n.pid === pid).length} catatan${pt.room ? ` · ${pt.room}` : ""}` });
		row.onclick = () => cpptOpenPatient(hub, pid);
	}
	// bagikan
	const s = acc(body, "📤", "Bagikan ringkasan ke rekan", true);
	const r2 = s.createDiv("mp-dz-links");
	btn(r2, { text: "PDF ringkasan", icon: "file-down", cls: "mp-btn-primary", onClick: () => void sharePdf(hub, d) });
	btn(r2, { text: "Gambar kartu (PNG)", icon: "image", onClick: () => void sharePng(hub, d) });
	btn(r2, { text: "Salin teks ringkas", icon: "copy", onClick: () => copyText(summaryText(d), "Ringkasan disalin") });
}
export function summaryText(d: Disease): string {
	const p = PLUS[d.id];
	const L = [`*${d.name}*${d.icd ? ` (${d.icd})` : ""} — ${acuanLvl(d)} ${d.lvl}`, "", d.def, "", "*Klinis:*", ...d.klinis.slice(0, 4).map((x) => `• ${x}`), "", "*Diagnosis:*", ...d.dx.slice(0, 3).map((x) => `• ${x}`), "", "*Terapi:*", ...d.farm.slice(0, 4).map((x) => `• ${x}`)];
	const rf = redFlags(d); if (rf.length) L.push("", "*Tanda bahaya:*", ...rf.slice(0, 4).map((x) => `• ${x}`));
	if (p?.hy?.length) L.push("", "*Poin penting:*", ...p.hy.slice(0, 3).map((x) => `• ${x}`));
	L.push("", "— dibagikan dari MedPro");
	return L.join("\n");
}
async function sharePdf(hub: HubView, d: Disease) {
	const p = PLUS[d.id];
	const blocks: Parameters<typeof pdfBuild>[0]["blocks"] = [{ kv: [["Penyakit", d.name], ["ICD-10", d.icd ?? "-"], ["Kompetensi", `${LEVELS[d.lvl]?.label ?? d.lvl} — ${LEVELS[d.lvl]?.short ?? ""}`]] }, { h2: "Definisi" }, { p: d.def }];
	const L = (t: string, xs2?: string[]) => { if (xs2?.length) blocks.push({ h2: t }, { list: xs2 }); };
	const rf = redFlags(d);
	L("Tanda bahaya", rf);
	L("Gambaran klinis", d.klinis); L("Kriteria diagnosis", d.dx);
	if (p?.lab) { L("Penunjang di FKTP", p.lab[0]); L("Penunjang rujukan", p.lab[1]); } else L("Penunjang", d.lab);
	for (const k of KTAB[d.id] ?? []) blocks.push({ h2: k.t }, { table: { head: k.h, rows: k.r } });
	L("Farmakologi", d.farm); L("Nonfarmakologi", d.non); L("Kontrol & target", p?.ktrl); L("Edukasi", d.edu); L("Kriteria rujukan", d.rujuk); L("Poin penting", p?.hy);
	blocks.push({ p: `Sumber: ${d.src.join("; ")}. Ditinjau MedPro ${PLUS_REVIEWED}.`, size: 8, style: "italic" });
	await pdfSave(hub, pdfBuild({ title: `Ringkasan — ${d.name}`, blocks }), "Ringkasan penyakit", `Ringkasan ${d.name}`);
}
async function sharePng(hub: HubView, d: Disease) {
	const cv = document.createElement("canvas"); const Wd = 1080; cv.width = Wd; cv.height = 1350;
	const g = cv.getContext("2d")!;
	const gr = g.createLinearGradient(0, 0, 0, 1350); gr.addColorStop(0, "#0b1f5c"); gr.addColorStop(1, "#071234"); g.fillStyle = gr; g.fillRect(0, 0, Wd, 1350);
	const wrap = (t: string, x: number, y: number, mw: number, lh: number, max = 99) => { const words = t.split(" "); let line = "", n = 0; for (const w of words) { const tt = line ? line + " " + w : w; if (g.measureText(tt).width > mw && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= max) return y; } else line = tt; } if (line) { g.fillText(line, x, y); y += lh; } return y; };
	g.fillStyle = "#9fd6ff"; g.font = "bold 30px sans-serif"; g.fillText(`MedPro · ${d.icd ?? ""} · ${acuanLvl(d)} ${d.lvl}`, 70, 100);
	g.fillStyle = "#fff"; g.font = "bold 64px sans-serif"; let y = wrap(d.name, 70, 180, Wd - 140, 72, 3);
	g.font = "30px sans-serif"; g.fillStyle = "#cbd5e1"; y = wrap(d.def, 70, y + 20, Wd - 140, 40, 4);
	const sec = (title: string, items: string[], color: string) => { if (!items.length) return; y += 30; g.fillStyle = color; g.font = "bold 34px sans-serif"; g.fillText(title, 70, y); y += 46; g.font = "28px sans-serif"; g.fillStyle = "#e2e8f0"; for (const it of items.slice(0, 3)) { y = wrap(`• ${it}`, 80, y, Wd - 160, 38, 2); if (y > 1250) return; } };
	sec("Klinis kunci", d.klinis, "#7dd3fc"); sec("Terapi", d.farm, "#86efac"); sec("🚨 Tanda bahaya", redFlags(d), "#fca5a5");
	g.fillStyle = "#64748b"; g.font = "24px sans-serif"; g.fillText("Referensi belajar — verifikasi dengan pedoman terbaru", 70, 1310);
	const blob = pngBlob(cv);
	const dir = normalizePath(`${hub.plugin.data.settings.noteFolder || "MedPro"}/Ringkasan penyakit`);
	const v = hub.plugin.app.vault;
	try { if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir); } catch { /* */ }
	const path = normalizePath(`${dir}/${d.name.replace(/[\\/:*?"<>|#^[\]()]/g, "").slice(0, 60)} ${Date.now()}.png`);
	await v.createBinary(path, await blob.arrayBuffer());
	new Notice("🖼️ Kartu ringkasan disimpan: " + path);
	try { const file = new File([blob], "ringkasan.png", { type: "image/png" }); const nav = navigator as Navigator & { canShare?: (x: unknown) => boolean }; if (nav.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: d.name }); } catch { /* batal */ }
}

// ------------------------------------------------------------------ KARTU HAFALAN berjeda (Leitner)
interface Card { id: string; q: string; a: string }
export function cardsOf(d: Disease): Card[] {
	const p = PLUS[d.id];
	const C: Card[] = [{ id: `${d.id}#def`, q: `Apa definisi ${d.name}?`, a: d.def }];
	if (d.klinis.length) C.push({ id: `${d.id}#klin`, q: `Sebutkan gambaran klinis kunci ${d.name}.`, a: d.klinis.slice(0, 4).join("\n") });
	if (d.dx.length) C.push({ id: `${d.id}#dx`, q: `Bagaimana menegakkan diagnosis ${d.name}?`, a: d.dx.slice(0, 3).join("\n") });
	if (d.farm.length) C.push({ id: `${d.id}#tx`, q: `Terapi farmakologi ${d.name}?`, a: d.farm.slice(0, 3).join("\n") });
	const rf = redFlags(d); if (rf.length) C.push({ id: `${d.id}#rf`, q: `Tanda bahaya/kapan merujuk pada ${d.name}?`, a: rf.join("\n") });
	if (d.ddx.length) C.push({ id: `${d.id}#ddx`, q: `Diagnosis banding ${d.name}?`, a: d.ddx.slice(0, 5).join(", ") });
	(p?.hy ?? []).forEach((h, i) => { const m = h.match(/^([^:]{3,60}):\s*(.+)$/); if (m) C.push({ id: `${d.id}#hy${i}`, q: `${m[1]}?`, a: m[2] }); });
	if (p?.mn) C.push({ id: `${d.id}#mn`, q: `Mnemonik untuk ${d.name}?`, a: p.mn });
	for (const k of KTAB[d.id] ?? []) C.push({ id: `${d.id}#kt${k.t.slice(0, 12)}`, q: `${k.t}: jelaskan tiap kategori.`, a: k.r.map((r) => r.join(" — ")).join("\n") });
	// 5.1: kartu dari materi lengkap
	const v = deepOf(d);
	if (v.man.anam) C.push({ id: `${d.id}#anam`, q: `Pertanyaan anamnesis kunci pada ${d.name}?`, a: v.x.anam.slice(0, 6).join("\n") });
	if (v.man.bd) C.push({ id: `${d.id}#bd`, q: `Bagaimana membedakan ${d.name} dari ${v.x.bd.slice(0, 3).map(([n]) => n).join(", ")}?`, a: v.x.bd.slice(0, 4).map(([n, w]) => `${n}: ${w}`).join("\n") });
	if (v.man.tl) C.push({ id: `${d.id}#tl`, q: `Urutan tata laksana ${d.name}?`, a: v.x.tl.map((t, i) => `${i + 1}. ${t}`).join("\n") });
	if (v.man.pj) C.push({ id: `${d.id}#pj`, q: `Hasil penunjang khas pada ${d.name}?`, a: v.x.pj.map(([t, r]) => `${t}: ${r}`).join("\n") });
	if (v.man.kasus) C.push({ id: `${d.id}#kasus`, q: `Kasus: ${v.x.kasus.s}\n\n${v.x.kasus.q ?? "Diagnosis & langkah awal?"}`, a: v.x.kasus.a });
	if (v.man.pearl) v.x.pearl.slice(0, 3).forEach((t, i) => { const m = t.match(/^([^:]{3,70}):\s*(.+)$/); if (m) C.push({ id: `${d.id}#pl${i}`, q: `${m[1]}?`, a: m[2] }); });
	return C;
}
/** 5.13: kartu penyakit dijadwalkan FSRS (Studio Flashcard). Kartu jatuh tempo hari ini (+ kartu baru bila penyakit dipilih). */
export function dueCards(hub: HubView, ids?: string[]): { d: Disease; c: Card }[] {
	const rows = fcAll(); const eod = new Date(); eod.setHours(23, 59, 59, 999); const end = eod.getTime();
	const started = new Set<string>(); for (const k of rows.keys()) { const i = k.indexOf("#"); if (i > 0) started.add(k.slice(0, i)); }
	const pool = ids ? ids.map((i) => diseaseById(i)).filter((x): x is Disease => !!x) : DISEASES.filter((d) => started.has(d.id));
	return pool.flatMap((d) => cardsOf(d).map((c) => ({ d, c }))).filter(({ c }) => { const r = rows.get(c.id); if (!r || !r[6]) return !!ids; return r[2] <= end; });
}
/** Panel ringkas: mulai ulang kartu penyakit di layar kartu FSRS (balik 3D, 4 tombol, geser di HP). */
export function srsPanel(hub: HubView, el: HTMLElement, items: { d: Disease; c: Card }[], title: string) {
	const box = el.createDiv("mp-dzx-srs mp-fc-mini");
	const head = box.createDiv("mp-dzx-srsh");
	head.createSpan({ cls: "mp-strong", text: `🗂️ ${title}` });
	const rows = fcAll(); const fresh = items.filter(({ c }) => !rows.get(c.id)?.[6]).length;
	head.createSpan({ cls: "mp-small mp-muted", text: items.length ? `${items.length - fresh} jatuh tempo · ${fresh} baru` : "tidak ada yang jatuh tempo" });
	const ids = [...new Set(items.map((x) => x.d.id))];
	const row = box.createDiv("mp-rn-prow");
	const go = (practice: boolean) => void (async () => {
		const { dzItems } = await import("./fc/sources"); const { openReview } = await import("./fc/review");
		const all = ids.flatMap((id) => { const d = diseaseById(id); return d ? dzItems(hub, d) : []; });
		const want = new Set(items.map((x) => x.c.id));
		const q = practice ? all : all.filter((x) => want.has(x.id));
		if (!q.length) { new Notice("Tidak ada kartu jatuh tempo — kembali lagi nanti, atau latih semua kartu."); return; }
		await openReview(hub, { title, icon: "🩺", items: all, queue: q, q: { order: "urut", scope: practice ? "semua" : "jadwal", newMax: 20, revMax: 200, practice } });
	})();
	const b1 = row.createEl("button", { cls: "mp-ds-btn is-primary is-sm", text: items.length ? `▶ Mulai (${items.length} kartu)` : "Tidak ada yang jatuh tempo" }); b1.disabled = !items.length; b1.onclick = () => go(false);
	if (ids.length) { const b2 = row.createEl("button", { cls: "mp-ds-btn is-sm", text: "Latihan semua kartu (berurutan)" }); b2.onclick = () => go(true); }
	box.createDiv({ cls: "mp-small mp-muted", text: "Dijadwalkan FSRS: kartu muncul lagi dalam menit → jam → hari → bulan sesuai seberapa kuat ingatanmu. Atur di Studio Flashcard." });
}

// ------------------------------------------------------------------ halaman daftar: target harian & endemik
export function dzStats(hub: HubView) {
	const s = xs(hub);
	const today = s.dzDay[isoDay()]?.length ?? 0;
	let streak = 0; for (let k = 0; k < 400; k++) { const day = isoDay(new Date(Date.now() - k * 864e5)); if ((s.dzDay[day]?.length ?? 0) >= 1) streak++; else if (k > 0) break; }
	return { today, target: s.dzTarget, streak, due: dueCards(hub) };
}
/** Pengaturan belajar harian + penyakit endemik (di panel filter beranda Penyakit). */
export function dzSettings(hub: HubView, el: HTMLElement) {
	const s = xs(hub);
	const r = el.createDiv("mp-dzh-set");
	r.createSpan({ cls: "mp-small", text: "🎯 Target" });
	const sel = r.createEl("select", { cls: "mp-dzx-sel" });
	for (const n of [1, 2, 3, 5, 8, 10]) { const o = sel.createEl("option", { text: `${n} penyakit/hari`, value: String(n) }); if (n === s.dzTarget) o.selected = true; }
	sel.onchange = () => { s.dzTarget = +sel.value; sv(hub); hub.renderPage(); };
	el.createDiv({ cls: "mp-small mp-muted", text: `🌏 Penyakit endemik di daerah Anda${s.endemic.length ? ` (${s.endemic.length})` : ""} — dinaikkan di Diagnosis Banding` });
	const ch = el.createDiv("mp-k-chips mp-dzh-end");
	for (const [id, n] of ENDEMIC) { const b = ch.createEl("button", { cls: "mp-dzx-sb" + (s.endemic.includes(id) ? " is-on" : ""), text: n }); b.onclick = () => { s.endemic = s.endemic.includes(id) ? s.endemic.filter((x) => x !== id) : [...s.endemic, id]; sv(hub); b.toggleClass("is-on", s.endemic.includes(id)); }; }
}
export function listExtras(hub: HubView, el: HTMLElement) {
	const s = xs(hub);
	const today = s.dzDay[isoDay()]?.length ?? 0;
	let streak = 0; for (let k = 0; k < 400; k++) { const day = isoDay(new Date(Date.now() - k * 864e5)); if ((s.dzDay[day]?.length ?? 0) >= 1) streak++; else if (k > 0) break; }
	const due = dueCards(hub);
	const w = el.createDiv("mp-dzx-daily");
	const c1 = w.createDiv("mp-dzx-dc");
	c1.createDiv({ cls: "mp-small mp-muted", text: "Target hari ini" });
	c1.createDiv({ cls: "mp-dzx-dv", text: `${today}/${s.dzTarget}` });
	const bar = c1.createDiv("mp-dzx-bar"); bar.createDiv({ cls: "mp-dzx-barf" }).style.width = `${Math.min(100, (today / Math.max(1, s.dzTarget)) * 100)}%`;
	const sel = c1.createEl("select", { cls: "mp-dzx-sel" });
	for (const n of [1, 2, 3, 5, 8, 10]) { const o = sel.createEl("option", { text: `${n} penyakit/hari`, value: String(n) }); if (n === s.dzTarget) o.selected = true; }
	sel.onchange = () => { s.dzTarget = +sel.value; sv(hub); hub.renderPage(); };
	const c2 = w.createDiv("mp-dzx-dc"); c2.createDiv({ cls: "mp-small mp-muted", text: "Beruntun" }); c2.createDiv({ cls: "mp-dzx-dv", text: `🔥 ${streak} hari` }); c2.createDiv({ cls: "mp-small", text: "tandai ≥ 1 penyakit dipelajari tiap hari" });
	const c3 = w.createDiv("mp-dzx-dc is-btn"); c3.createDiv({ cls: "mp-small mp-muted", text: "Kartu hafalan jatuh tempo" }); c3.createDiv({ cls: "mp-dzx-dv", text: `🗂️ ${due.length}` }); c3.createDiv({ cls: "mp-small", text: due.length ? "ketuk untuk mengulang" : "mulai dari tab Kuis tiap penyakit" });
	const rev = el.createDiv();
	c3.onclick = () => { rev.empty(); if (due.length) srsPanel(hub, rev, due.slice(0, 30), "Ulangan hari ini"); };
	const en = el.createEl("details", { cls: "mp-dzx-end" });
	en.createEl("summary", { text: `🌏 Penyakit endemik di daerah Anda${s.endemic.length ? ` (${s.endemic.length})` : ""} — dinaikkan di DDx` });
	const ch = en.createDiv("mp-k-chips");
	for (const [id, n] of ENDEMIC) { const b = ch.createEl("button", { cls: "mp-dzx-sb" + (s.endemic.includes(id) ? " is-on" : ""), text: n }); b.onclick = () => { s.endemic = s.endemic.includes(id) ? s.endemic.filter((x) => x !== id) : [...s.endemic, id]; sv(hub); b.toggleClass("is-on", s.endemic.includes(id)); }; }
	en.createDiv({ cls: "mp-small mp-muted", text: "Penyakit yang ditandai akan muncul lebih atas di Diagnosis Banding (DDx) bila gejalanya cocok." });
}

// ------------------------------------------------------------------ sumber & tanggal
export function srcExtra(body: HTMLElement, d: Disease) {
	const years = (d.src.join(" ").match(/\b(19|20)\d{2}\b/g) ?? []).map(Number);
	const newest = years.length ? Math.max(...years) : 0;
	const k = acc(body, "🗓️", "Pembaruan materi", true);
	const rows: [string, string][] = [["Materi pendalaman (penunjang, tanda bahaya, kontrol, poin ujian)", PLUS[d.id] ? `Ditinjau ${PLUS_REVIEWED}` : "Belum — menyusul di versi berikutnya"], ["Tahun sumber terbaru yang dikutip", newest ? String(newest) : "—"], ["Rujukan utama", "PPK FKTP (KMK 1186/2022), PNPK terkait, CMDT 2026, Macleod 15th, SKD 2026"]];
	table(k, { t: "", h: ["Bagian", "Status"], r: rows });
	if (newest && newest < 2020) k.createDiv({ cls: "mp-dzx-old", text: "⚠️ Sebagian sumber berusia > 5 tahun — periksa pedoman terbaru." });
}

/** Canvas → PNG Blob secara sinkron (toBlob kadang tidak memanggil balik di WebView tertentu). */
function pngBlob(cv: HTMLCanvasElement): Blob { const b64 = cv.toDataURL("image/png").split(",")[1]; const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: "image/png" }); }
