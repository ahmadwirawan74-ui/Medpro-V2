/**
 * MedPro 5.8 — BELAJAR: ODONTOGRAM PASIEN (DMF-T, simpan ke catatan, cetak) · TUR DISEKSI TERPANDU ·
 * SEGMEN PARU & HATI · PETA PENGUASAAN + PENGULANGAN BERJARAK · JEMBATAN KELEDAI.
 */
import { normalizePath, Notice } from "obsidian";
import { nameOf, objects, sysGeo, type AObj } from "../anat3d-store";
import { aid } from "../aid/index";
import { Ctx, Mode, regMode } from "./ctx";
import { extents, extreme, O, vadd, vdist, vmul, type V3 } from "./geo58";
import { allMastery, dueList, level, record, resetMastery, stats } from "./mastery58";
import { FDI_TYPE, toothObj } from "./organ3";
import { btn, chips, kv, legend, note, ph, row, say, sec, store } from "./ui58";
import { play } from "../sound";

const OS = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));
const lin = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [Math.pow(((n >> 16) & 255) / 255, 2.2), Math.pow(((n >> 8) & 255) / 255, 2.2), Math.pow((n & 255) / 255, 2.2)]; };
const paintObjs = (c: Ctx, map: Map<number, string>, dim = false) => {
	const cols = new Map([...map.entries()].map(([k, v]) => [k, lin(v)]));
	c.v.overlay = (_id, arr, objs) => { for (const o of objs) { const col = cols.get(o.i); if (!col) { if (dim) for (let v = o.v0; v < o.v0 + o.vn; v++) { const g = (arr[v * 3] + arr[v * 3 + 1] + arr[v * 3 + 2]) / 3; arr[v * 3] = arr[v * 3 + 1] = arr[v * 3 + 2] = g * 0.6; } continue; } for (let v = o.v0; v < o.v0 + o.vn; v++) { arr[v * 3] = col[0]; arr[v * 3 + 1] = col[1]; arr[v * 3 + 2] = col[2]; } } };
	c.v.recolor();
};

// ================================================================ 7. ODONTOGRAM PASIEN
type TS = "" | "D" | "F" | "M" | "R" | "C" | "X";
const TST: Record<Exclude<TS, "">, { n: string; col: string; dmf: "D" | "M" | "F" | "" }> = {
	D: { n: "Karies", col: "#ef4444", dmf: "D" }, F: { n: "Tambalan", col: "#3b82f6", dmf: "F" }, M: { n: "Hilang (karena karies)", col: "#64748b", dmf: "M" },
	R: { n: "Sisa akar", col: "#7f1d1d", dmf: "D" }, C: { n: "Mahkota/crown", col: "#eab308", dmf: "F" }, X: { n: "Indikasi cabut", col: "#f97316", dmf: "D" },
};
const CYCLE: TS[] = ["", "D", "F", "M", "R", "C", "X"];
const OD = { pasien: "", tgl: new Date().toISOString().slice(0, 10), status: {} as Record<string, TS>, catatan: "", susu: false };
const PERM = [[18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]];
const PRIM = [[55, 54, 53, 52, 51, 61, 62, 63, 64, 65], [85, 84, 83, 82, 81, 71, 72, 73, 74, 75]];
function dmf() { let D = 0, M = 0, F = 0; for (const [k, v] of Object.entries(OD.status)) { if (!v) continue; if (OD.susu !== Number(k) > 50) continue; const t = TST[v as Exclude<TS, "">].dmf; if (t === "D") D++; else if (t === "M") M++; else if (t === "F") F++; } return { D, M, F, T: D + M + F }; }
function odoSvg(): string {
	const rows = OD.susu ? PRIM : PERM; const n = rows[0].length; const W = n * 34 + 20, H = 150;
	let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="sans-serif">`;
	rows.forEach((r, j) => r.forEach((fdi, i) => {
		const x = 10 + i * 34, y = j ? 82 : 18; const st = OD.status[fdi] ?? ""; const col = st ? TST[st as Exclude<TS, "">].col : "#ffffff";
		s += `<rect x="${x}" y="${y}" width="30" height="30" rx="5" fill="${col}" stroke="#334155" stroke-width="1.2"/>`;
		if (st === "M") s += `<line x1="${x + 4}" y1="${y + 4}" x2="${x + 26}" y2="${y + 26}" stroke="#fff" stroke-width="2"/><line x1="${x + 26}" y1="${y + 4}" x2="${x + 4}" y2="${y + 26}" stroke="#fff" stroke-width="2"/>`;
		s += `<text x="${x + 15}" y="${j ? y + 44 : y - 4}" font-size="10" text-anchor="middle" fill="#334155">${fdi}</text>`;
		if (st) s += `<text x="${x + 15}" y="${y + 20}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">${st}</text>`;
	}));
	s += `<line x1="${W / 2}" y1="6" x2="${W / 2}" y2="${H - 6}" stroke="#94a3b8" stroke-dasharray="3 3"/></svg>`;
	return s;
}
function paintTeeth(c: Ctx) {
	const m = new Map<number, string>();
	for (const [k, v] of Object.entries(OD.status)) { const fdi = Number(k); if (!v || fdi > 50) continue; const o = toothObj(Math.floor(fdi / 10), fdi % 10); if (o) m.set(o.i, TST[v as Exclude<TS, "">].col); }
	const hidden = Object.entries(OD.status).filter(([k, v]) => v === "M" && Number(k) < 50).map(([k]) => toothObj(Math.floor(Number(k) / 10), Number(k) % 10)).filter((o): o is AObj => !!o);
	c.v.showAll(); if (hidden.length) c.v.hide(hidden);
	paintObjs(c, m);
}
async function saveOdo(c: Ctx) {
	const v = c.hub.plugin.app.vault; const d = dmf(); const dir = normalizePath(`${c.hub.plugin.data.settings.noteFolder || "MedPro"}/Odontogram`);
	try { if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir); } catch { /* */ }
	const nm = (OD.pasien || "Pasien").replace(/[\\/:*?"<>|#^[\]]/g, "").slice(0, 50);
	const base = normalizePath(`${dir}/${nm} ${OD.tgl}`);
	await v.adapter.write(base + ".svg", odoSvg());
	const rowsT = Object.entries(OD.status).filter(([, s]) => s).sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, s]) => `| ${k} | ${FDI_TYPE[(Number(k) % 10) - 1]?.[1] ?? "gigi susu"} | ${TST[s as Exclude<TS, "">].n} |`);
	const md = [`# Odontogram — ${OD.pasien || "Pasien"}`, "", `Tanggal pemeriksaan: ${OD.tgl}  `, `Gigi: ${OD.susu ? "sulung (def-t)" : "permanen (DMF-T)"}`, "", `![[${nm} ${OD.tgl}.svg]]`, "",
		`**${OD.susu ? "def-t" : "DMF-T"} = ${d.T}** (${OD.susu ? "d" : "D"} ${d.D} · ${OD.susu ? "e" : "M"} ${d.M} · ${OD.susu ? "f" : "F"} ${d.F})`, "", "| Gigi (FDI) | Jenis | Status |", "|---|---|---|", ...rowsT, "", OD.catatan ? `Catatan: ${OD.catatan}` : "", "", "_Dibuat dengan MedPro — Odontogram 3D._"].join("\n");
	const path = base + ".md";
	if (await v.adapter.exists(path)) await v.adapter.write(path, md); else await v.create(path, md);
	new Notice("🦷 Odontogram disimpan: " + path);
	try { await c.hub.app.workspace.openLinkText(path, "", true); } catch { /* */ }
}
function printOdo() {
	const d = dmf(); const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; document.body.appendChild(f);
	const doc = f.contentDocument!; doc.open();
	doc.write(`<html><head><title>Odontogram</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}h1{font-size:20px}td,th{border:1px solid #cbd5e1;padding:4px 8px;font-size:12px}table{border-collapse:collapse;margin-top:12px}</style></head><body><h1>Odontogram — ${OD.pasien || "Pasien"}</h1><div>Tanggal: ${OD.tgl}</div>${odoSvg()}<p><b>${OD.susu ? "def-t" : "DMF-T"} = ${d.T}</b> (D ${d.D} · M ${d.M} · F ${d.F})</p><table><tr><th>FDI</th><th>Status</th></tr>${Object.entries(OD.status).filter(([, s]) => s).map(([k, s]) => `<tr><td>${k}</td><td>${TST[s as Exclude<TS, "">].n}</td></tr>`).join("")}</table><p>${OD.catatan}</p></body></html>`);
	doc.close(); window.setTimeout(() => { try { f.contentWindow?.focus(); f.contentWindow?.print(); } catch { /* */ } window.setTimeout(() => f.remove(), 2000); }, 300);
}
const ODONTO: Mode = {
	id: "b:odonto", cat: "belajar", icon: "🦷", label: "Odontogram pasien (DMF-T)", models: ["m", "f"],
	desc: "Isi status tiap gigi (karies, tambalan, hilang, sisa akar, mahkota, indikasi cabut) pada odontogram FDI — gigi 3D ikut berwarna, indeks DMF-T/def-t dihitung otomatis, lalu simpan sebagai catatan Obsidian atau cetak.",
	layers: ["1", "8"],
	enter: (c) => { c.setLayers(["1", "8"]); c.v.showAll(); OD.status = store.get("odo-draft", {}); const t = O("Upper medial incisor", "r"); if (t) c.v.view("depan", true, { c: [0, t.c[1] - 0.012, t.c[2] - 0.02], r: 0.055 }); paintTeeth(c); },
	exit: (c) => { store.set("odo-draft", OD.status); c.v.overlay = null; c.v.recolor(); c.v.showAll(); },
	pick: (c, o) => { if (!o) return; const m = /^(Upper|Lower) (.+)$/.exec(o.base); if (!m) { c.toast(nameOf(o)); return; } const n = FDI_TYPE.findIndex(([e]) => e === m[2]) + 1; if (!n) return; const q = m[1] === "Upper" ? (o.side === "r" ? 1 : 2) : (o.side === "r" ? 4 : 3); const fdi = q * 10 + n; const cur = OD.status[fdi] ?? ""; OD.status[fdi] = CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length]; store.set("odo-draft", OD.status); paintTeeth(c); c.redraw(); },
	panel(c, el) {
		ph(el, "🦷 Odontogram pasien", "Ketuk kotak gigi (atau giginya di model 3D) untuk mengganti status.");
		const f = el.createDiv("mp-58-form");
		const i1 = f.createEl("input", { attr: { type: "text", placeholder: "Nama/inisial pasien" } }); i1.value = OD.pasien; i1.oninput = () => (OD.pasien = i1.value);
		const i2 = f.createEl("input", { attr: { type: "date" } }); i2.value = OD.tgl; i2.oninput = () => (OD.tgl = i2.value);
		chips(el, [{ id: "p", label: "Gigi permanen (DMF-T)" }, { id: "s", label: "Gigi sulung (def-t)" }], OD.susu ? "s" : "p", (id) => { OD.susu = id === "s"; c.redraw(); }, "is-mini");
		const g = el.createDiv("mp-58-odo"); g.innerHTML = odoSvg();
		g.querySelectorAll("rect").forEach((r, k) => { const all = (OD.susu ? PRIM : PERM).flat(); const fdi = all[k]; (r as SVGRectElement).style.cursor = "pointer"; r.addEventListener("click", () => { const cur = OD.status[fdi] ?? ""; OD.status[fdi] = CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length]; store.set("odo-draft", OD.status); paintTeeth(c); c.redraw(); }); });
		legend(el, Object.values(TST).map((t) => [t.col, t.n] as [string, string]));
		const d = dmf(); const big = el.createDiv("mp-58-big"); big.setText(`${OD.susu ? "def-t" : "DMF-T"} = ${d.T}  (${OD.susu ? "d" : "D"} ${d.D} · ${OD.susu ? "e" : "M"} ${d.M} · ${OD.susu ? "f" : "F"} ${d.F})`);
		const ta = el.createEl("textarea", { cls: "mp-58-ta", attr: { placeholder: "Catatan (keluhan, rencana perawatan, OHI-S…)" } }); ta.value = OD.catatan; ta.oninput = () => (OD.catatan = ta.value);
		const r = row(el); btn(r, "💾 Simpan ke catatan", () => void saveOdo(c), true); btn(r, "🖨️ Cetak", () => printOdo()); btn(r, "Kosongkan", () => { OD.status = {}; store.set("odo-draft", {}); paintTeeth(c); c.redraw(); });
		note(el, "DMF-T = jumlah gigi permanen Decayed (karies, sisa akar, indikasi cabut) + Missing (hilang karena karies) + Filled (tambalan/mahkota). Kriteria WHO: DMF-T usia 12 tahun < 1,2 = sangat rendah. Model 3D tidak memuat molar ketiga.");
		note(el, "Data pasien hanya tersimpan sebagai catatan di vault Anda sendiri — jangan unggah vault berisi data pasien ke tempat umum.", "warn");
	},
};

// ================================================================ 10. TUR DISEKSI TERPANDU
interface DStep { t: string; text: string; hl: RegExp; side?: "l" | "r"; peel?: number; layers: string[]; num?: boolean; hide?: RegExp }
interface Tour { id: string; n: string; side: "l" | "r"; anchor: () => V3 | null; r: number; view: "depan" | "belakang" | "kanan" | "kiri"; steps: DStep[] }
const TOURS: Tour[] = [
	{ id: "kubiti", n: "Fossa kubiti", side: "r", r: 0.09, view: "depan", anchor: () => OS(/^Cubital fossa$/, "r")[0]?.c ?? null, steps: [
		{ t: "Permukaan", text: "Fossa kubiti adalah cekungan segitiga di depan siku. Di kulitnya berjalan vena superfisial: v. sefalika (lateral), v. basilika (medial), dan v. mediana kubiti yang menghubungkan keduanya — vena favorit untuk pengambilan darah.", hl: /^(Cephalic vein|Basilic vein|Median cubital vein)$/, layers: ["5", "9"] },
		{ t: "Batas", text: "Batas lateral: m. brakioradialis. Batas medial: m. pronator teres. Batas atas: garis khayal antara kedua epikondilus humerus. Dasar: m. brakialis & m. supinator.", hl: /^(Brachioradialis muscle|Superficial head of pronator teres|Deep head of pronator teres|Brachialis muscle|Supinator)$/, layers: ["1", "4"], num: true },
		{ t: "Isi (medial → lateral)", text: "Isi fossa dari medial ke lateral: n. MEDIANUS, a. BRAKIALIS, tendon BISEPS, n. RADIALIS (dalam, di bawah brakioradialis). Jembatan keledai: 'MBBR' — atau dari lateral: 'TAN' (Tendon, Arteri, Nervus).", hl: /^(Median nerve|Brachial artery|Long head of biceps brachii|Short head of biceps brachii|Radial nerve)$/, layers: ["1", "4", "5", "7"], num: true, peel: 0.012 },
		{ t: "Klinis", text: "Tekanan darah diukur dengan stetoskop di atas a. brakialis di fossa kubiti. Fraktur suprakondiler humerus pada anak dapat mencederai a. brakialis (iskemia Volkmann) dan n. medianus.", hl: /^(Brachial artery|Median nerve)$/, layers: ["1", "4", "5", "7"] },
	] },
	{ id: "leher", n: "Segitiga leher", side: "r", r: 0.11, view: "depan", anchor: () => O("Sternocleidomastoid muscle", "r")?.c ?? null, steps: [
		{ t: "Pembagi", text: "M. sternokleidomastoideus membagi leher menjadi segitiga anterior (medial) dan posterior (lateral).", hl: /^Sternocleidomastoid muscle$/, layers: ["1", "4"] },
		{ t: "Segitiga anterior", text: "Dibagi lagi oleh m. digastrikus & omohioid: submental, submandibular, karotis, dan muskular. Segitiga karotis berisi selubung karotis.", hl: /^(Anterior belly of digastric muscle|Posterior belly of digastric muscle|Omohyoid muscle|Submandibular gland)$/, layers: ["1", "4", "8"], num: true },
		{ t: "Selubung karotis", text: "Isi selubung karotis: a. karotis komunis (medial), v. jugularis interna (lateral), n. vagus (di belakang, di antara keduanya). Titik denyut karotis setinggi kartilago tiroid.", hl: /^(Right common carotid artery|Internal jugular vein|Vagus nerve \(X\)|External carotid artery|Internal carotid artery)$/, layers: ["1", "5", "7"], num: true, peel: 0.02 },
		{ t: "Segitiga posterior", text: "Batas: SKM, m. trapezius, klavikula. Isi penting: n. aksesorius (XI) yang superfisial (rawan cedera saat biopsi KGB), trunkus pleksus brakialis, a. subklavia bagian ketiga, v. jugularis eksterna.", hl: /^(Accessory nerve \(XI\)|Superior trunk of brachial plexus|Middle trunk of brachial plexus|Inferior trunk of brachial plexus|External jugular vein|Right subclavian artery)$/, layers: ["1", "4", "5", "7"], num: true },
	] },
	{ id: "inguinal", n: "Kanalis inguinalis", side: "r", r: 0.09, view: "depan", anchor: () => O("Inguinal ligament", "r")?.c ?? null, steps: [
		{ t: "Lantai & dinding", text: "Kanalis inguinalis ±4 cm, sejajar & di atas ligamen inguinal. Dinding anterior: aponeurosis m. obliquus eksternus; lantai: ligamen inguinal; atap: serabut melengkung m. obliquus internus & transversus; dinding posterior: fasia transversalis (+ tendo konjungtiva di medial).", hl: /^(Inguinal ligament|External abdominal oblique muscle|Internal abdominal oblique muscle|Transversus abdominis muscle)$/, layers: ["1", "4"], num: true },
		{ t: "Cincin dalam & pembuluh epigastrika", text: "Cincin inguinal dalam terletak LATERAL dari a./v. epigastrika inferior. Hernia indirek masuk lewat cincin dalam (lateral pembuluh); hernia direk menonjol di segitiga Hesselbach (MEDIAL pembuluh).", hl: /^(Inferior epigastric artery|Inferior epigastric vein)$/, layers: ["1", "4", "5"], peel: 0.015 },
		{ t: "Isi", text: "Pria: funikulus spermatikus (duktus deferens, a. testikularis, pleksus pampiniformis) + n. ilioinguinalis. Wanita: ligamen rotundum + n. ilioinguinalis.", hl: /^(Ductus deferens|Testicular artery|Ilio-inguinal nerve|Round ligament of uterus|Genitofemoral nerve)$/, layers: ["1", "4", "5", "7", "8", "10"], num: true, peel: 0.015 },
	] },
	{ id: "poplitea", n: "Fossa poplitea", side: "r", r: 0.09, view: "belakang", anchor: () => OS(/^Popliteal fossa$/, "r")[0]?.c ?? null, steps: [
		{ t: "Batas", text: "Fossa berbentuk belah ketupat di belakang lutut. Atas-lateral: m. biseps femoris; atas-medial: m. semimembranosus & semitendinosus; bawah: kaput medial & lateral m. gastroknemius.", hl: /^(Long head of biceps femoris|Short head of biceps femoris|Semimembranosus muscle|Semitendinosus muscle|Medial head of gastrocnemius|Lateral head of gastrocnemius)$/, layers: ["1", "4"], num: true },
		{ t: "Isi (superfisial → dalam)", text: "Dari superfisial ke dalam: n. TIBIALIS, v. POPLITEA, a. POPLITEA (paling dalam, menempel kapsul sendi). N. peroneus komunis berjalan di sepanjang tepi biseps femoris ke leher fibula.", hl: /^(Tibial nerve|Popliteal vein|Popliteal artery|Common fibular nerve|Small saphenous vein)$/, layers: ["1", "5", "7"], num: true, peel: 0.02 },
		{ t: "Klinis", text: "Denyut a. poplitea diraba dengan lutut sedikit fleksi (paling dalam, sulit teraba). Aneurisma a. poplitea = aneurisma perifer tersering. Kista Baker (bursa semimembranosus) muncul di sisi medial fossa.", hl: /^(Popliteal artery|Semimembranosus bursa)$/, layers: ["1", "4", "5"] },
	] },
	{ id: "femoral", n: "Segitiga femoral (Scarpa)", side: "r", r: 0.1, view: "depan", anchor: () => OS(/^Femoral triangle$/, "r")[0]?.c ?? null, steps: [
		{ t: "Batas", text: "Atas: ligamen inguinal; lateral: m. sartorius; medial: m. adduktor longus. Dasar: m. iliopsoas & pektineus.", hl: /^(Inguinal ligament|Sartorius muscle|Adductor longus|Pectineus muscle|Iliacus muscle|Psoas major)$/, layers: ["1", "4"], num: true },
		{ t: "Isi: NAVEL", text: "Dari lateral ke medial: Nervus femoralis, Arteri femoralis, Vena femoralis, Empty space (kanalis femoralis), Lymph (KGB Cloquet). Hernia femoralis keluar lewat kanalis femoralis — di bawah & lateral tuberkulum pubikum.", hl: /^(Femoral nerve|Femoral artery|Femoral vein|Great saphenous vein)$/, layers: ["1", "4", "5", "7"], num: true, peel: 0.015 },
		{ t: "Klinis", text: "Akses arteri femoralis (kateterisasi jantung, AGD) di titik tengah inguinal; akses vena femoralis 1 cm medialnya. Blok n. femoralis untuk fraktur leher femur dilakukan lateral dari arteri.", hl: /^(Femoral artery|Femoral vein|Femoral nerve)$/, layers: ["1", "5", "7", "9"] },
	] },
];
const DT = { tour: "kubiti", step: 0 };
function showTour(c: Ctx) {
	const tr = TOURS.find((t) => t.id === DT.tour)!; const st = tr.steps[DT.step];
	c.setLayers(st.layers); c.v.showAll(); c.v.resetPeel(); c.v.setOpacity("9", st.layers.includes("9") ? 1 : 1);
	const a = tr.anchor() ?? [0, 1, 0];
	const os = OS(st.hl, tr.side).filter((o) => vdist(o.c, a) < tr.r * 2.4 + 0.06 || o.r > 0.08);
	if (st.peel) { const box = { min: [a[0] - 0.07, a[1] - 0.08, a[2] - 0.08] as V3, max: [a[0] + 0.07, a[1] + 0.08, a[2] + 0.08] as V3 }; c.v.peelTo(st.peel, box); c.v.show(os); }
	c.v.select(null, os.map((o) => o.i)); c.v.setGlow(os.filter((o) => o.r < 0.05 || o.sys === "5" || o.sys === "7"), 0x22d3ee);
	c.v.pins = st.num ? [...new Map(os.map((o) => [o.base, o])).values()].slice(0, 9).map((o, i) => ({ c: o.c, text: `${i + 1}. ${nameOf(o.base)}`, color: "#22d3ee" })) : [];
	c.v.view(tr.view, true, { c: a, r: tr.r });
	c.redraw();
}
const DISEKSI: Mode = {
	id: "b:diseksi", cat: "belajar", icon: "🔬", label: "Tur diseksi terpandu", models: ["m", "f"],
	desc: "Tur bertahap di fossa kubiti, segitiga leher, kanalis inguinalis, fossa poplitea, dan segitiga femoral: lapisan dikupas, batas & isinya menyala bernomor, lengkap dengan narasi (bisa dibacakan) dan relevansi klinis.",
	layers: ["1", "4", "5", "7", "9"],
	enter: (c) => { c.v.labelOn = false; showTour(c); },
	exit: (c) => { c.v.resetPeel(); c.v.setGlow([]); c.v.select(null); c.v.pins = []; window.speechSynthesis?.cancel(); c.v.labelOn = true; },
	panel(c, el) {
		ph(el, "🔬 Tur diseksi terpandu");
		chips(el, TOURS.map((t) => ({ id: t.id, label: t.n })), DT.tour, (id) => { DT.tour = id; DT.step = 0; showTour(c); });
		const tr = TOURS.find((t) => t.id === DT.tour)!; const st = tr.steps[DT.step];
		const prog = el.createDiv("mp-58-steps-dots"); tr.steps.forEach((s, i) => { const d = prog.createEl("button", { cls: "mp-58-sdot" + (i === DT.step ? " is-on" : i < DT.step ? " is-done" : ""), text: String(i + 1), attr: { title: s.t } }); d.onclick = () => { DT.step = i; showTour(c); }; });
		el.createDiv({ cls: "mp-58-big", text: `${DT.step + 1}. ${st.t}` });
		el.createDiv({ cls: "mp-58-narr", text: st.text });
		const r = row(el);
		btn(r, "← Sebelumnya", () => { if (DT.step > 0) { DT.step--; showTour(c); } });
		btn(r, "🔊 Bacakan", () => say(`${st.t}. ${st.text}`));
		btn(r, DT.step < tr.steps.length - 1 ? "Berikutnya →" : "✓ Selesai", () => { if (DT.step < tr.steps.length - 1) { DT.step++; showTour(c); } else { c.toast("Tur selesai 🎉"); } }, true);
	},
};

// ================================================================ 11. SEGMEN PARU & HATI
const LSEG: { re: RegExp; lobe: RegExp; n: string; col: string }[] = [
	{ re: /^Apical segmental bronchus of right lung/, lobe: /^Superior lobe of right lung$/, n: "S1 apikal (kanan)", col: "#ef4444" }, { re: /^Posterior segmental bronchus of right lung/, lobe: /^Superior lobe of right lung$/, n: "S2 posterior (kanan)", col: "#f97316" },
	{ re: /^Anterior segmental bronchus of right lung/, lobe: /^Superior lobe of right lung$/, n: "S3 anterior (kanan)", col: "#eab308" }, { re: /^Lateral segmental bronchus of right lung/, lobe: /^Middle lobe of right lung$/, n: "S4 lateral (lobus tengah)", col: "#22c55e" },
	{ re: /^Medial segmental bronchus of right lung/, lobe: /^Middle lobe of right lung$/, n: "S5 medial (lobus tengah)", col: "#14b8a6" }, { re: /^Superior segmental bronchus of right lung/, lobe: /^Inferior lobe of right lung$/, n: "S6 superior (kanan)", col: "#06b6d4" },
	{ re: /^Medial basal segmental bronchus of right lung/, lobe: /^Inferior lobe of right lung$/, n: "S7 basal medial (kanan)", col: "#3b82f6" }, { re: /^Anterior basal segmental bronchus of right lung/, lobe: /^Inferior lobe of right lung$/, n: "S8 basal anterior (kanan)", col: "#6366f1" },
	{ re: /^Lateral basal segmental bronchus of right lung/, lobe: /^Inferior lobe of right lung$/, n: "S9 basal lateral (kanan)", col: "#a855f7" }, { re: /^Posterior basal segmental bronchus of right lung/, lobe: /^Inferior lobe of right lung$/, n: "S10 basal posterior (kanan)", col: "#ec4899" },
	{ re: /^Apicoposterior segmental bronchus of left lung/, lobe: /^Superior lobe of left lung$/, n: "S1+2 apikoposterior (kiri)", col: "#ef4444" }, { re: /^Anterior segmental bronchus of left lung/, lobe: /^Superior lobe of left lung$/, n: "S3 anterior (kiri)", col: "#eab308" },
	{ re: /^Superior lingular segmental bronchus of left lung/, lobe: /^Superior lobe of left lung$/, n: "S4 lingula superior", col: "#22c55e" }, { re: /^Inferior lingular segmental bronchus of left lung/, lobe: /^Superior lobe of left lung$/, n: "S5 lingula inferior", col: "#14b8a6" },
	{ re: /^Superior segmental bronchus of left lung/, lobe: /^Inferior lobe of left lung$/, n: "S6 superior (kiri)", col: "#06b6d4" }, { re: /^(\(Anteromedial basal segmental bronchus of left lung\)|Anterior basal segmental bronchus of left lung|Medial basal segmental bronchus of left lung)/, lobe: /^Inferior lobe of left lung$/, n: "S7+8 basal anteromedial (kiri)", col: "#6366f1" },
	{ re: /^Lateral basal segmental bronchus of left lung/, lobe: /^Inferior lobe of left lung$/, n: "S9 basal lateral (kiri)", col: "#a855f7" }, { re: /^Posterior basal segmental bronchus of left lung/, lobe: /^Inferior lobe of left lung$/, n: "S10 basal posterior (kiri)", col: "#ec4899" },
];
const HSEG: { re: RegExp; n: string; rom: string; col: string }[] = [
	{ re: /^Posterior segment of liver \(I\)$/, rom: "I", n: "Lobus kaudatus", col: "#a855f7" }, { re: /^Left posterior lateral segment of liver \(II\)$/, rom: "II", n: "Lateral superior kiri", col: "#ef4444" },
	{ re: /^Left anterior lateral segment of liver \(III\)$/, rom: "III", n: "Lateral inferior kiri", col: "#f97316" }, { re: /^Left medial segment of liver \(IV\)$/, rom: "IV", n: "Medial kiri (IVa/IVb)", col: "#eab308" },
	{ re: /^Anterior medial segment of liver \(V\)$/, rom: "V", n: "Anterior inferior kanan", col: "#22c55e" }, { re: /^Anterior lateral segment of liver \(VI\)$/, rom: "VI", n: "Posterior inferior kanan", col: "#06b6d4" },
	{ re: /^Posterior lateral segment of liver \(VII\)$/, rom: "VII", n: "Posterior superior kanan", col: "#3b82f6" }, { re: /^Posterior medial segment of liver \(VIII\)$/, rom: "VIII", n: "Anterior superior kanan", col: "#ec4899" },
];
const SG = { tab: "paru" as "paru" | "hati", sel: -1 };
function lungSeg(c: Ctx) {
	const tips = LSEG.map((s) => { const os = OS(s.re); if (!os.length) return null; const car = O("Trachea"); const ref = car ? extreme(car, [0, -1, 0]) ?? car.c : [0, 1.3, 0] as V3; let far: V3 = os[0].c, fd = -1; for (const o of os) { const P = sysGeo(o.sys).pos; for (let v = o.v0; v < o.v0 + o.vn; v += 2) { const p: V3 = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; const d = vdist(p, ref as V3); if (d > fd) { fd = d; far = p; } } } return far; });
	const lobes = OS(/lobe of (right|left) lung$/);
	const cols = LSEG.map((s) => lin(s.col));
	c.v.overlay = (id, arr, objs) => {
		if (id !== "8") return; const P = sysGeo("8").pos;
		for (const o of objs) {
			if (!lobes.includes(o)) continue;
			const cand = LSEG.map((s, k) => (s.lobe.test(o.base) && tips[k] ? k : -1)).filter((k) => k >= 0); if (!cand.length) continue;
			for (let v = o.v0; v < o.v0 + o.vn; v++) {
				let best = cand[0], bd = Infinity; for (const k of cand) { const t = tips[k]!; const d = (P[v * 3] - t[0]) ** 2 + (P[v * 3 + 1] - t[1]) ** 2 + (P[v * 3 + 2] - t[2]) ** 2; if (d < bd) { bd = d; best = k; } }
				const col = SG.sel >= 0 && SG.sel !== best ? null : cols[best];
				if (col) { arr[v * 3] = col[0]; arr[v * 3 + 1] = col[1]; arr[v * 3 + 2] = col[2]; } else { const g = (arr[v * 3] + arr[v * 3 + 1] + arr[v * 3 + 2]) / 3; arr[v * 3] = arr[v * 3 + 1] = arr[v * 3 + 2] = g * 0.5; }
			}
		}
	};
	c.v.recolor();
	c.v.pins = tips.map((t, k) => (t ? { c: t, text: LSEG[k].n.split(" ")[0], color: LSEG[k].col } : null)).filter((x): x is NonNullable<typeof x> => !!x && (SG.sel < 0 || x.text === LSEG[SG.sel].n.split(" ")[0]));
}
function showSeg(c: Ctx) {
	c.v.overlay = null; c.v.pins = [];
	if (SG.tab === "paru") {
		c.setLayers(["8"]); c.v.showAll(); c.v.isolate(objects().filter((o) => /lobe of (right|left) lung$|bronch|^Trachea$/i.test(o.base) && o.sys === "8"));
		lungSeg(c); const l = O("Superior lobe of right lung"); if (l) c.v.view("depan", true, { c: [0, l.c[1] - 0.06, l.c[2]], r: 0.2 });
	} else {
		c.setLayers(["8", "5"]); c.v.showAll();
		const segs = HSEG.flatMap((h) => OS(h.re)); c.v.isolate([...segs, ...OS(/^(Gallbladder|Hepatic portal vein|Hepatic veins|Inferior vena cava \(abdominal part\))$/)]);
		paintObjs(c, new Map(HSEG.flatMap((h, k) => OS(h.re).map((o) => [o.i, SG.sel < 0 || SG.sel === k ? h.col : "#475569"] as [number, string]))));
		c.v.pins = HSEG.map((h) => { const o = OS(h.re)[0]; return o ? { c: o.c, text: h.rom, color: h.col, big: true } : null; }).filter((x): x is NonNullable<typeof x> => !!x);
		const lv = O("Liver"); if (lv) c.v.view("depan", true, { c: lv.c, r: 0.14 });
	}
	c.redraw();
}
const SEGMEN: Mode = {
	id: "b:segmen", cat: "belajar", icon: "🧩", label: "Segmen paru & hati (Couinaud)", models: ["m", "f"],
	desc: "10 segmen bronkopulmonal tiap paru diwarnai dari bronkus segmental model (wilayah tiap bronkus), dan 8 segmen hati Couinaud (I–VIII) — dasar segmentektomi, lokasi pneumonia aspirasi, dan reseksi hati.",
	layers: ["8"],
	enter: (c) => { c.v.labelOn = false; showSeg(c); },
	exit: (c) => { c.v.overlay = null; c.v.recolor(); c.v.pins = []; c.v.showAll(); c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "🧩 Segmen paru & hati");
		chips(el, [{ id: "paru", label: "🫁 Segmen bronkopulmonal" }, { id: "hati", label: "🟤 Segmen hati (Couinaud)" }], SG.tab, (t) => { SG.tab = t as typeof SG.tab; SG.sel = -1; showSeg(c); });
		if (SG.tab === "paru") {
			const g = el.createDiv("mp-58-cutl"); LSEG.forEach((s, k) => { const b = g.createEl("button", { cls: "mp-58-cut" + (SG.sel === k ? " is-on" : "") }); b.createSpan({ cls: "mp-58-ld" }).style.background = s.col; b.createSpan({ text: s.n }); b.onclick = () => { SG.sel = SG.sel === k ? -1 : k; showSeg(c); }; });
			note(el, "Pneumonia aspirasi: posisi berbaring → segmen posterior lobus atas (S2) & superior lobus bawah (S6); posisi tegak → segmen basal lobus bawah. Lebih sering di KANAN (bronkus utama kanan lebih lebar, pendek, & vertikal).", "warn");
			note(el, "Segmen = unit bronkovaskular dengan bronkus & a. pulmonalis segmental sendiri (vena di antara segmen) → dapat direseksi terpisah (segmentektomi). Paru kanan 10 segmen, kiri 8–10 (S1+2 dan S7+8 sering menyatu).");
		} else {
			const g = el.createDiv("mp-58-cutl"); HSEG.forEach((h, k) => { const b = g.createEl("button", { cls: "mp-58-cut" + (SG.sel === k ? " is-on" : "") }); b.createSpan({ cls: "mp-58-ld" }).style.background = h.col; b.createSpan({ text: `${h.rom} — ${h.n}` }); b.onclick = () => { SG.sel = SG.sel === k ? -1 : k; showSeg(c); }; });
			note(el, "Pembagian Couinaud: bidang vertikal v. hepatika kanan, tengah (garis Cantlie: fossa kandung empedu → VKI), dan kiri + bidang horizontal percabangan v. porta. Segmen I (kaudatus) mendapat darah dari kedua cabang porta & mengalir langsung ke VKI — sering membesar pada sindrom Budd–Chiari.");
			note(el, "Hepatektomi kanan = segmen V–VIII; kiri = II–IV; segmentektomi lateral kiri = II–III (donor hati hidup untuk anak).", "info");
		}
	},
};

// ================================================================ 13. PETA PENGUASAAN
const KU = { q: "" as string, fb: "", streak: 0 };
function masteryPaint(c: Ctx) {
	const lvColor = (l: number) => (l < 0 ? null : l < 0.4 ? "#ef4444" : l < 0.75 ? "#f59e0b" : "#22c55e");
	const map = new Map<number, string>(); for (const o of objects()) { const col = lvColor(level(o.base)); if (col) map.set(o.i, col); }
	paintObjs(c, map, true);
}
function nextDue(c: Ctx) { const d = dueList(40).filter((b) => objects().some((o) => o.base === b)); KU.q = d[0] ?? ""; KU.fb = ""; c.v.quiz = !!KU.q; c.v.select(null); c.redraw(); }
const KUASAI: Mode = {
	id: "b:kuasai", cat: "belajar", icon: "📈", label: "Peta penguasaan & ulangan", models: ["m", "f"],
	desc: "Struktur yang sudah dikuasai menyala hijau, sedang kuning, lemah merah (dari semua kuis atlas). Pengulangan berjarak (SM-2): struktur yang jatuh tempo ditanyakan lagi — ketuk strukturnya di model.",
	layers: ["1", "4", "5", "7", "8"],
	enter: (c) => { c.setLayers(["1", "4", "5", "7", "8"]); c.v.showAll(); masteryPaint(c); },
	exit: (c) => { c.v.overlay = null; c.v.recolor(); c.v.quiz = false; },
	pick: (c, o) => {
		if (!KU.q) { if (o) { const it = allMastery()[o.base]; c.toast(it ? `${nameOf(o)} — ${it.ok}/${it.n} benar` : `${nameOf(o)} — belum pernah diuji`); } return; }
		const ok = !!o && o.base === KU.q; record(KU.q, ok); play(ok ? "correct" : "wrong");
		const tgt = objects().filter((x) => x.base === KU.q);
		KU.fb = ok ? "✓ Tepat!" : `✗ ${o ? "Itu " + nameOf(o) + ". " : ""}Yang benar menyala.`; c.v.setGlow(tgt, ok ? 0x22c55e : 0xef4444); if (!ok) c.v.focus(tgt);
		masteryPaint(c); window.setTimeout(() => { c.v.setGlow([]); nextDue(c); }, ok ? 900 : 2200); c.redraw();
	},
	panel(c, el) {
		ph(el, "📈 Peta penguasaan & ulangan");
		const s = stats();
		kv(el, [["Struktur pernah diuji", String(s.tested)], ["Dikuasai (≥ 80%)", String(s.mastered)], ["Jatuh tempo diulang", String(s.due)], ["Akurasi total", s.total ? Math.round(s.acc * 100) + "% dari " + s.total + " jawaban" : "—"]]);
		legend(el, [["#22c55e", "dikuasai"], ["#f59e0b", "sedang"], ["#ef4444", "lemah"], ["#64748b", "belum diuji"]]);
		if (KU.q) { el.createDiv({ cls: "mp-x3-qlabel", text: `🎯 Ketuk: ${nameOf(KU.q)}` }); if (KU.fb) note(el, KU.fb, KU.fb.startsWith("✓") ? "ok" : "bad"); btn(row(el), "Berhenti", () => { KU.q = ""; c.v.quiz = false; c.redraw(); }); }
		else { const r = row(el); btn(r, s.due ? `▶ Ulangi ${s.due} struktur jatuh tempo` : "Tidak ada yang jatuh tempo 🎉", () => { if (s.due) nextDue(c); }, !!s.due); btn(r, "Atur ulang data", () => { resetMastery(); masteryPaint(c); c.redraw(); }); }
		const lemah = Object.entries(allMastery()).filter(([b]) => level(b) >= 0 && level(b) < 0.5).slice(0, 12);
		if (lemah.length) { sec(el, "Perlu diulang"); const l = el.createDiv("mp-58-olist"); for (const [b] of lemah) { const btn2 = l.createEl("button", { cls: "mp-58-oi is-red", text: nameOf(b) }); btn2.onclick = () => { const os = objects().filter((o) => o.base === b); c.v.select(os[0] ?? null); c.v.focus(os); }; } }
		note(el, "Data penguasaan tersimpan di perangkat ini. Kuis yang tercatat: Tunjuk, Sebut nama, OIIA otot, Kuis irisan, dan ulangan di sini.");
	},
};

// ================================================================ 34. JEMBATAN KELEDAI
export interface Mnem { id: string; t: string; m: string; items: string[]; re: RegExp[]; side?: "l" | "r"; layers: string[]; note?: string }
export const MNEM: Mnem[] = [
	{ id: "karpal", t: "Tulang karpal", m: "\"Some Lovers Try Positions That They Can't Handle\"", items: ["Skafoid", "Lunatum", "Triquetrum", "Pisiformis", "Trapezium", "Trapezoid", "Kapitatum", "Hamatum"], re: [/^Scaphoid bone$/, /^Lunate bone$/, /^Triquetrum bone$/, /^Pisiform bone$/, /^Trapezium bone$/, /^Trapezoid bone$/, /^Capitate bone$/, /^Hamate bone$/], side: "r", layers: ["1"], note: "Baris proksimal lateral→medial, lalu baris distal lateral→medial. Skafoid paling sering fraktur (nyeri tabatiere anatomique, risiko nekrosis avaskular)." },
	{ id: "tarsal", t: "Tulang tarsal", m: "\"Tiger Cubs Need MILC\"", items: ["Talus", "Kalkaneus", "Navikular", "Kuneiformis Medial", "Intermedia", "Lateral", "Kuboid"], re: [/^Talus$/, /^Calcaneus$/, /^Navicular bone$/, /^Medial cuneiform bone$/, /^Intermediate cuneiform bone$/, /^Lateral cuneiform bone$/, /^Cuboid bone$/], side: "r", layers: ["1"] },
	{ id: "karotis", t: "Cabang a. karotis eksterna", m: "\"Some Anatomists Like Freaking Out Poor Medical Students\"", items: ["Superior thyroid", "Ascending pharyngeal", "Lingual", "Facial", "Occipital", "Posterior auricular", "Maxillary", "Superficial temporal"], re: [/^Superior thyroid artery$/, /^Ascending pharyngeal artery$/, /^Lingual artery$/, /^Facial artery$/, /^Occipital artery$/, /^Posterior auricular artery$/, /^Maxillary artery$/, /^Superficial temporal artery$/], side: "r", layers: ["1", "5"] },
	{ id: "kubiti", t: "Isi fossa kubiti (medial → lateral)", m: "\"MBBR\" (atau lateral→medial \"TAN\")", items: ["n. Medianus", "a. Brakialis", "tendon Biseps", "n. Radialis"], re: [/^Median nerve$/, /^Brachial artery$/, /biceps brachii$/, /^Radial nerve$/], side: "r", layers: ["1", "4", "5", "7"] },
	{ id: "navel", t: "Isi segitiga femoral (lateral → medial)", m: "\"NAVEL\"", items: ["Nervus femoralis", "Arteri femoralis", "Vena femoralis", "Empty space (kanalis femoralis)", "Lymph (KGB Cloquet)"], re: [/^Femoral nerve$/, /^Femoral artery$/, /^Femoral vein$/], side: "r", layers: ["1", "5", "7"] },
	{ id: "rotator", t: "Otot rotator cuff", m: "\"SITS\"", items: ["Supraspinatus", "Infraspinatus", "Teres minor", "Subskapularis"], re: [/^Supraspinatus muscle$/, /^Infraspinatus muscle$/, /^Teres minor muscle$/, /^Subscapularis muscle$/], side: "r", layers: ["1", "4"], note: "Supraspinatus paling sering robek (impingement); uji 'empty can'." },
	{ id: "aorta", t: "Cabang arkus aorta", m: "\"ABC's\": Aortic arch → Brachiocephalic, left Common carotid, left Subclavian", items: ["Trunkus brakiosefalika", "A. karotis komunis kiri", "A. subklavia kiri"], re: [/^Brachiocephalic trunk$/, /^Left common carotid artery$/, /^Left subclavian artery$/], layers: ["5"] },
	{ id: "diafragma", t: "Lubang diafragma", m: "\"I 8 10 Eggs At 12\"", items: ["IVC — T8", "(O)Esofagus — T10", "Aorta — T12"], re: [/^Inferior vena cava \(thoracic part\)$/, /^Oesophagus$/, /^(Thoracic aorta|Abdominal aorta)$/], layers: ["4", "5", "8"], note: "Hiatus esofagus T10 (bersama n. vagus); hiatus aorta T12 (bersama duktus torasikus & v. azigos)." },
	{ id: "fasial", t: "Cabang n. fasialis di wajah", m: "\"To Zanzibar By Motor Car\"", items: ["Temporal", "Zigomatik", "Bukal", "Mandibular marginal", "Servikal"], re: [/^Facial nerve \(VII\)$/], layers: ["7", "8"], note: "Kelima cabang keluar dari tepi kelenjar parotis — tumor/operasi parotis berisiko paralisis wajah." },
	{ id: "pleksus", t: "Pleksus brakialis", m: "\"Randy Travis Drinks Cold Beer\"", items: ["Roots (radiks C5–T1)", "Trunks", "Divisions", "Cords", "Branches"], re: [/^Roots of brachial plexus$/, /trunk of brachial plexus$/, /division of .* trunk of brachial plexus$/, /cord of brachial plexus$/, /^(Musculocutaneous nerve|Axillary nerve|Radial nerve|Median nerve|Ulnar nerve)$/], side: "r", layers: ["1", "7"] },
	{ id: "lumbal", t: "Pleksus lumbal", m: "\"I, I Get Laid On Fridays\"", items: ["Iliohipogastrikus", "Ilioinguinalis", "Genitofemoralis", "Kutaneus femoris Lateralis", "Obturatorius", "Femoralis"], re: [/^Iliohypogastric nerve$/, /^Ilio-inguinal nerve$/, /^Genitofemoral nerve$/, /^Lateral femoral cutaneous nerve$/, /^Obturator nerve$/, /^Femoral nerve$/], side: "r", layers: ["1", "7"] },
	{ id: "tarsaltunnel", t: "Isi terowongan tarsal", m: "\"Tom, Dick And Very Nervous Harry\"", items: ["Tibialis posterior", "fleksor Digitorum longus", "a. tibialis posterior (Artery)", "Vena", "Nervus tibialis", "fleksor Halusis longus"], re: [/^Tibialis posterior muscle$/, /^Flexor digitorum longus$/, /^Posterior tibial artery$/, /^Posterior tibial veins?$/, /^Tibial nerve$/, /^Flexor hallucis longus$/], side: "r", layers: ["1", "4", "5", "7"] },
	{ id: "interkostal", t: "Berkas interkostal (atas → bawah)", m: "\"VAN\"", items: ["Vena", "Arteri", "Nervus"], re: [/^Posterior intercostal veins?$/, /^Posterior intercostal arteries$/, /^Intercostal nerves$/], side: "r", layers: ["1", "5", "7"], note: "Berjalan di alur iga (tepi BAWAH) → tusukan dada selalu di tepi ATAS iga bawah." },
	{ id: "scalp", t: "Lapisan kulit kepala", m: "\"SCALP\"", items: ["Skin", "Connective tissue (padat, pembuluh)", "Aponeurosis (galea)", "Loose areolar tissue ('danger zone')", "Pericranium"], re: [/^(Epicranial aponeurosis|Galea aponeurotica)$/, /^Occipitofrontalis.*$/], layers: ["1", "4", "9"], note: "Lapisan ke-4 (jaringan ikat longgar) disebut daerah berbahaya: infeksi dapat menyebar ke sinus dural via vena emisaria." },
	{ id: "saraf", t: "Saraf kranial (urutan & jenis)", m: "\"Oh Oh Oh To Touch And Feel Very Good Velvet, AH!\" · jenis: \"Some Say Marry Money But My Brother Says Big Brains Matter More\"", items: ["I olfaktorius", "II optikus", "III okulomotorius", "IV troklearis", "V trigeminus", "VI abdusens", "VII fasialis", "VIII vestibulokoklearis", "IX glosofaringeus", "X vagus", "XI aksesorius", "XII hipoglosus"], re: [/^Olfactory nerve \(I\)$/, /^Optic nerve \(II\)$/, /^Oculomotor nerve \(III\)$/, /^Trochlear nerve \(IV\)$/, /^Trigeminal nerve \(V\)$/, /^Abducens nerve \(VI\)$/, /^Facial nerve \(VII\)$/, /^Vestibulocochlear nerve \(VIII\)$/, /^Glossopharyngeal nerve \(IX\)$/, /^Vagus nerve \(X\)$/, /^Accessory nerve \(XI\)$/, /^Hypoglossal nerve \(XII\)$/], layers: ["1", "7"] },
	{ id: "retro", t: "Organ retroperitoneal", m: "\"SAD PUCKER\"", items: ["Suprarenal (adrenal)", "Aorta & IVC", "Duodenum (bagian 2–4)", "Pankreas (kecuali ekor)", "Ureter", "Colon asendens & desendens", "Kidney (ginjal)", "Esofagus (abdominal)", "Rektum"], re: [/^(Suprarenal gland|Adrenal gland)$/, /^Abdominal aorta$/, /^Duodenum$/, /^Pancreas$/, /^Ureter$/, /^(Ascending colon|Descending colon)$/, /^Kidney$/, /^Oesophagus$/, /^Rectum$/], layers: ["5", "8"] },
	{ id: "trigeminus", t: "Lubang keluar n. V", m: "\"Standing Room Only\"", items: ["V1 → fisura orbitalis Superior", "V2 → foramen Rotundum", "V3 → foramen Ovale"], re: [/^Ophthalmic nerve$/, /^Maxillary nerve$/, /division of mandibular nerve$/], layers: ["1", "7"] },
];
const JB = { id: "karpal" };
function showMnem(c: Ctx) {
	const m = MNEM.find((x) => x.id === JB.id)!; c.setLayers(m.layers); c.v.showAll();
	const groups = m.re.map((re) => OS(re, m.side)); const all = groups.flat();
	c.v.select(null, all.map((o) => o.i)); c.v.setGlow(all, 0x22d3ee);
	c.v.pins = groups.map((os, k) => (os[0] ? { c: os[0].c, text: `${k + 1}. ${m.items[k] ?? nameOf(os[0].base)}`, color: "#22d3ee" } : null)).filter((x): x is NonNullable<typeof x> => !!x);
	if (all.length) c.v.focus(all);
	c.redraw();
}
const JEMBATAN: Mode = {
	id: "b:jembatan", cat: "belajar", icon: "🧠", label: "Jembatan keledai (mnemonik)", models: ["m", "f"],
	desc: "Jembatan keledai klasik anatomi — tulang karpal & tarsal, cabang a. karotis eksterna, isi fossa kubiti, NAVEL, SITS, saraf kranial, SAD PUCKER, dll. — tiap butir menyala bernomor di model 3D sesuai urutannya.",
	layers: ["1"],
	enter: (c) => { c.v.labelOn = false; showMnem(c); },
	exit: (c) => { c.v.setGlow([]); c.v.select(null); c.v.pins = []; c.v.labelOn = true; },
	panel(c, el) {
		ph(el, "🧠 Jembatan keledai");
		chips(el, MNEM.map((m) => ({ id: m.id, label: m.t })), JB.id, (id) => { JB.id = id; showMnem(c); });
		const m = MNEM.find((x) => x.id === JB.id)!;
		el.createDiv({ cls: "mp-58-big", text: m.m });
		const ol = el.createEl("ol", { cls: "mp-58-steps" }); for (const it of m.items) ol.createEl("li", { text: it });
		if (m.note) note(el, m.note);
		btn(row(el), "🔊 Bacakan", () => say(`${m.t}. ${m.items.join(", ")}`));
	},
};
/** Jembatan keledai yang memuat struktur ini (untuk kartu info). */
export function mnemFor(o: AObj): Mnem[] { return MNEM.filter((m) => m.re.some((re) => re.test(o.base))); }

export function registerBelajar58() { for (const m of [ODONTO, DISEKSI, SEGMEN, KUASAI, JEMBATAN]) regMode(m); void extents; void vadd; void vmul; void aid; }
