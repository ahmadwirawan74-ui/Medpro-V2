/**
 * MedPro 1.2 — Kartu saku siap cetak: pilih isi (dosis obat darurat sesuai BB, skor klinis, nilai lab, algoritma singkat, rumus,
 * imunisasi) → PDF ukuran saku A7 (74 × 105 mm) atau lembar A4 berisi 8 kartu untuk digunting & dilaminasi.
 */
import { jsPDF } from "jspdf";
import type { HubView } from "./hub-view";
import { pdfSafe, PdfCtx, savePdf } from "./med-pdf";
import { LABP } from "./f-labtren";
import { VAX } from "./f-ped";
import { btn, card, empty, fmtN, grid, note, num, pageHead, save, searchBox, seg, store, tile } from "./kit";
import { CARDS2 } from "./f-pocket2";

interface Card { id: string; title: string; color: [number, number, number]; grp?: string; lines: (w: number, ped: boolean) => string[] }
const CARDS: Card[] = [
	{ id: "darurat", title: "Obat resusitasi", color: [220, 38, 38], lines: (w, ped) => ped ? [`BB ${fmtN(w)} kg`, `Epinefrin henti jantung: ${fmtN(0.01 * w, 2)} mg IV (0,1 mL/kg 1:10.000)`, `Epinefrin anafilaksis IM: ${fmtN(Math.min(0.5, 0.01 * w), 2)} mg (1:1000)`, `Amiodaron: ${fmtN(5 * w, 0)} mg IV/IO`, `Adenosin: ${fmtN(Math.min(6, 0.1 * w), 1)} → ${fmtN(Math.min(12, 0.2 * w), 1)} mg`, `Atropin: ${fmtN(Math.max(0.1, Math.min(0.5, 0.02 * w)), 2)} mg`, `Dekstrosa 10%: ${fmtN(2 * w, 0)}–${fmtN(5 * w, 0)} mL`, `Diazepam rektal: ${fmtN(Math.min(10, 0.5 * w), 1)} mg; IV ${fmtN(Math.min(10, 0.2 * w), 1)} mg`, `Midazolam IM/bukal: ${fmtN(Math.min(10, 0.2 * w), 1)} mg`, `Defibrilasi: ${fmtN(2 * w, 0)} J → ${fmtN(4 * w, 0)} J`, `Kardioversi: ${fmtN(0.5 * w, 0)}–${fmtN(1 * w, 0)} J`, `Bolus cairan: ${fmtN(10 * w, 0)}–${fmtN(20 * w, 0)} mL kristaloid`, `ETT: ${fmtN(w < 5 ? 3 : Math.min(7, 3.5 + Math.max(0, (w - 8) / 2) / 4), 1)} (berkaf) — cek usia/4 + 3,5`] : ["Epinefrin henti jantung: 1 mg IV/IO tiap 3–5 mnt", "Epinefrin anafilaksis: 0,5 mg IM (1:1000), ulang 5 mnt", "Amiodaron: 300 mg → 150 mg", "Lidokain: 1–1,5 mg/kg → 0,5–0,75 mg/kg", "Adenosin: 6 mg → 12 mg bolus cepat", "Atropin: 1 mg tiap 3–5 mnt (maks 3 mg)", "D40% 50 mL bila GDS < 60 (tiamin 100 mg)", "MgSO₄ 2 g (torsade/asma); 4 g (eklamsia)", "Ca glukonat 10% 30 mL (hiperkalemia)", "Nalokson 0,4–2 mg IV/IM/IN", "Defib bifasik 120–200 J · kardioversi 50–200 J"] },
	{ id: "acls", title: "ACLS ringkas", color: [190, 18, 60], lines: () => ["RJP 30:2 · 100–120x/mnt · 5–6 cm · recoil penuh", "Cek irama tiap 2 menit, ganti kompresor", "VF/pVT: kejut → RJP → kejut + EPI → kejut + AMIO", "PEA/asistol: EPI secepatnya, RJP, cari H&T", "H: hipovolemia, hipoksia, H⁺, hipo/hiperK, hipotermia", "T: tension pneumotoraks, tamponade, toksin, trombosis paru/koroner", "Jalan napas lanjut: 1 napas/6 dtk + kompresi kontinu", "ETCO₂ < 10 → perbaiki RJP; naik tiba-tiba → ROSC", "Pasca-ROSC: SpO₂ 92–98%, MAP ≥ 65, EKG 12 sadapan, TTM"] },
	{ id: "anaf", title: "Anafilaksis", color: [219, 39, 119], lines: () => ["Hentikan alergen, panggil bantuan", "Epinefrin IM paha 0,01 mg/kg (maks 0,5 mg) — ulang 5 mnt", "Baringkan, kaki diangkat (sesak: setengah duduk)", "O₂ aliran tinggi; 2 jalur IV", "Kristaloid 500–1000 mL (anak 10–20 mL/kg)", "Bronkospasme: salbutamol nebul", "Refrakter: infus epinefrin 0,05–0,1 mcg/kg/mnt", "Beta-bloker: glukagon 1–5 mg IV", "Observasi ≥ 6–12 jam (bifasik)"] },
	{ id: "kejang", title: "Status epileptikus", color: [124, 58, 237], lines: () => ["0–5': ABC, O₂, GDS, akses IV", "5–20': diazepam IV 0,15–0,2 mg/kg (maks 10) ulang 1x", "  atau midazolam IM 10 mg (> 40 kg) / 5 mg", "  atau diazepam rektal 0,5 mg/kg (maks 20)", "20–40': fenitoin 20 mg/kg (≤ 50 mg/mnt)", "  atau valproat 40 mg/kg / levetirasetam 60 mg/kg", "  atau fenobarbital 15–20 mg/kg", "> 40': refrakter → intubasi, midazolam/propofol infus, ICU"] },
	{ id: "kad", title: "KAD / HHS", color: [8, 145, 178], lines: () => ["Cairan: NaCl 0,9% 1–1,5 L jam ke-1, lalu 250–500 mL/jam", "K < 3,5: TUNDA insulin, KCl 10–20 mEq/jam", "K 3,5–5: 20–40 mEq/L cairan · K > 5: tunda K", "Insulin 0,1 U/kg/jam (atau 0,14 tanpa bolus)", "Target GD turun 50–75 mg/dL/jam", "GD < 250: 0,02–0,05 U/kg/jam + D5–10%", "Bikarbonat hanya bila pH < 7,0", "Teratasi: keton < 0,6 & pH ≥ 7,3 → insulin SC 1–2 jam sebelum stop drip"] },
	{ id: "skor", title: "Skor klinis", color: [99, 102, 241], lines: () => ["GCS: E4 V5 M6 (≤ 8 → amankan jalan napas)", "qSOFA ≥ 2: RR ≥ 22, GCS < 15, TDS ≤ 100", "CURB-65: Confusion, Ureum > 40, RR ≥ 30, TD < 90/≤ 60, usia ≥ 65", "  0–1 rawat jalan · 2 rawat inap · ≥ 3 berat", "NEWS2 ≥ 5 → evaluasi segera; ≥ 7 → tim gawat", "Wells DVT ≥ 2 → USG; Wells PE > 4 → CTPA", "Centor/McIsaac ≥ 4 → antibiotik/uji strep", "APGAR 1 & 5 mnt: < 7 → resusitasi/pantau", "Skor Bishop ≥ 8 → induksi berhasil"] },
	{ id: "lab", title: "Nilai lab normal", color: [245, 158, 11], lines: () => LABP.filter((p) => p.lo !== undefined).slice(0, 18).map((p) => `${p.l}: ${fmtN(p.lo!, p.d)}–${fmtN(p.hi!, p.d)} ${p.u}`) },
	{ id: "rumus", title: "Rumus cepat", color: [13, 148, 136], lines: (w) => ["Tetes/mnt (makro 20) = mL/jam ÷ 3", "Tetes/mnt (mikro 60) = mL/jam", "Holliday–Segar: 4-2-1 mL/kg/jam", `  BB ${fmtN(w)} kg → ${fmtN(w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : 60 + (w - 20), 0)} mL/jam`, "MAP = (TDS + 2×TDD) / 3", "Anion gap = Na − (Cl + HCO₃) (N 8–12)", "Na koreksi = Na + 1,6 × (GD − 100)/100", "CrCl = (140 − usia) × BB / (72 × Cr) (×0,85 ♀)", "Parkland = 4 mL × BB × %TBSA (½ dlm 8 jam)", "Osmolalitas = 2Na + GD/18 + BUN/2,8", "Defisit air = 0,6 × BB × (Na/140 − 1)"] },
	{ id: "imun", title: "Imunisasi IDAI ringkas", color: [22, 163, 74], lines: () => VAX.slice(0, 11).map((v) => `${v.name}: ${v.doses.map((d) => (d.m < 1 ? "lahir" : d.m < 24 ? d.m + "bl" : Math.round(d.m / 12) + "th")).join(", ")}`) },
	{ id: "o2", title: "Oksigen & ventilasi", color: [2, 132, 199], lines: () => ["Nasal kanul 1–6 L: FiO₂ 24–44%", "Masker sederhana 5–10 L: 35–55%", "NRM 10–15 L: 60–90%", "Target SpO₂ 92–96% (PPOK 88–92%)", "ROX = (SpO₂/FiO₂)/RR: ≥ 4,88 aman; < 3,85 intubasi", "Vent ARDS: VT 6 mL/kg PBW, Pplat ≤ 30", "PBW ♂ 50 + 0,91×(TB−152,4) · ♀ 45,5 + …", "PEEP/FiO₂: 0,5→8–10 · 0,7→10–14 · 0,9→14–18"] },
];
type Layout = "a4" | "a7" | "a6" | "a4a6";
interface PS { sel: Record<string, boolean>; w: number; ped: boolean; layout: Layout; pin?: Record<string, boolean> }
let Q = "";
const ALL = (): Card[] => [...CARDS.map((c) => ({ ...c, grp: c.grp ?? "Umum" })), ...CARDS2];
const ps = (hub: HubView) => store<PS>(hub, "pocket", () => ({ sel: { "darurat:0": true, "acls:0": true, "skor:0": true, "rumus:0": true }, w: 60, ped: false, layout: "a4" }));
const isSel = (s: PS, id: string) => !!s.sel[id + ":0"];

export function renderPocket(hub: HubView, el: HTMLElement) {
	const s = ps(hub);
	const act = pageHead(el, { icon: "id-card", title: "Kartu saku siap cetak", sub: "Pilih isi kartu, atur berat badan untuk dosis darurat, lalu cetak PDF kartu saku A7 (74×105 mm) atau A6 (105×148 mm) — siap digunting & dilaminasi, teks tidak pernah terpotong", color: "#0d9488" });
	btn(act, "Buat PDF", "file-down", () => void make(hub, s), "primary");
	const opt = card(el, { title: "Pengaturan", icon: "settings" });
	const r = opt.createDiv("mp-k-row");
	seg(r, [["d", "Dewasa"], ["a", "Anak (dosis per BB)"]], s.ped ? "a" : "d", (v) => { s.ped = v === "a"; save(hub); hub.renderPage(); }, "Kartu obat darurat");
	num(r, "Berat badan", s.w, (v) => { if (v > 0) { s.w = v; save(hub); hub.renderPage(); } }, { tetap: () => s.w, unit: "kg", w: "120px" });
	seg(r, [["a4", "A4 · 4 kartu saku A7 + garis potong"], ["a4a6", "A4 mendatar · 2 kartu A6 (besar)"], ["a7", "A7 · 1 kartu/halaman"], ["a6", "A6 · 1 kartu/halaman"]], s.layout, (v) => { s.layout = v; save(hub); hub.renderPage(); }, "Ukuran & tata letak");
	s.pin ??= {};
	const sr = el.createDiv("mp-k-row");
	searchBox(sr, `Cari ${ALL().length} kartu (judul atau isi)…`, Q, (q) => { Q = q; drawList(); });
	const list = el.createDiv();
	const drawList = () => {
		list.empty();
		const q = Q.trim().toLowerCase();
		const hit = ALL().filter((c) => !q || (c.title + " " + c.lines(s.w, s.ped).join(" ")).toLowerCase().includes(q));
		if (!hit.length) { empty(list, "search-x", "Tidak ada kartu cocok", "Coba kata lain, mis. \"syok\", \"AGD\", \"MgSO4\""); return; }
		const pinned = hit.filter((c) => s.pin![c.id]);
		const groups: [string, Card[]][] = [];
		if (pinned.length) groups.push(["📌 Disematkan", pinned]);
		for (const c of hit.filter((x) => !s.pin![x.id])) { let g = groups.find((x) => x[0] === c.grp); if (!g) groups.push((g = [c.grp!, []])); g[1].push(c); }
		for (const [gname, cs] of groups) {
			list.createDiv({ cls: "mp-k-h4", text: `${gname} (${cs.length})` });
			const g = grid(list, 230);
			for (const c of cs) {
				const t = tile(g, { icon: isSel(s, c.id) ? "square-check" : "square", title: c.title, sub: c.lines(s.w, s.ped).slice(0, 2).join(" · "), color: `rgb(${c.color.join(",")})`, cls: isSel(s, c.id) ? "is-on" : "", on: () => { s.sel[c.id + ":0"] = !isSel(s, c.id); save(hub); hub.renderPage(); } });
				t.addClass("mp-pk-tile");
				const pb = t.createEl("button", { cls: "mp-pk-pin" + (s.pin![c.id] ? " is-on" : ""), text: s.pin![c.id] ? "📌" : "📍", attr: { "aria-label": s.pin![c.id] ? "Lepas sematan" : "Sematkan" } });
				pb.onclick = (e) => { e.stopPropagation(); s.pin![c.id] = !s.pin![c.id]; save(hub); drawList(); };
			}
		}
	};
	drawList();
	const pv = card(el, { title: "Pratinjau", icon: "eye" });
	const wrap = pv.createDiv("mp-pk-prev");
	for (const c of ALL().filter((x) => isSel(s, x.id))) {
		const k = wrap.createDiv("mp-pk-card"); k.style.setProperty("--pc", `rgb(${c.color.join(",")})`);
		k.createDiv({ cls: "mp-pk-card-h", text: c.title });
		const u = k.createEl("ul"); for (const l of c.lines(s.w, s.ped)) u.createEl("li", { text: l });
		k.createDiv({ cls: "mp-pk-card-f", text: "MedPro All In One" });
	}
	note(el, "Cetak dengan skala 100% (tanpa 'fit to page') agar ukuran kartu tepat. Verifikasi dosis dengan protokol fasilitas Anda.", "amber");
}
const SZ: Record<Layout, { card: [number, number]; page: [number, number] | "a4"; orient: "p" | "l"; per: number; base: number; min: number }> = {
	a4: { card: [74, 105], page: "a4", orient: "p", per: 4, base: 9.2, min: 6.2 },
	a7: { card: [74, 105], page: [74, 105], orient: "p", per: 1, base: 9.2, min: 6.2 },
	a6: { card: [105, 148], page: [105, 148], orient: "p", per: 1, base: 12.5, min: 8.2 },
	a4a6: { card: [105, 148], page: "a4", orient: "l", per: 2, base: 12.5, min: 8.2 },
};
interface Piece { c: Card; title: string; lines: string[]; fs: number; part: number; parts: number }
/** Susun potongan kartu: kecilkan huruf sampai batas terbaca; bila masih tidak muat, lanjut ke kartu "(lanjutan)". */
function pieces(doc: jsPDF, c: Card, W: number, H: number, s: PS, base: number, min: number): Piece[] {
	const body = c.lines(s.w, s.ped);
	const head = 16.5, foot = 7;
	const lay = (fs: number) => { doc.setFontSize(fs); return body.flatMap((l) => doc.splitTextToSize(pdfSafe((l.startsWith("  ") ? "   " : "• ") + l.trim()), W - 9) as string[]); };
	for (let fs = base; fs >= min - 1e-9; fs -= 0.2) {
		const lines = lay(fs); const lh = fs * 0.3528 * 1.25;
		if (lines.length * lh <= H - head - foot) return [{ c, title: c.title, lines, fs, part: 1, parts: 1 }];
	}
	const lines = lay(min); const lh = min * 0.3528 * 1.25; const cap = Math.max(1, Math.floor((H - head - foot) / lh));
	const out: Piece[] = []; for (let i = 0; i < lines.length; i += cap) out.push({ c, title: c.title, lines: lines.slice(i, i + cap), fs: min, part: out.length + 1, parts: 0 });
	out.forEach((p) => (p.parts = out.length));
	return out;
}
async function make(hub: HubView, s: PS) {
	const cs = ALL().filter((c) => isSel(s, c.id));
	if (!cs.length) return;
	const L = SZ[s.layout] ?? SZ.a4;
	const [CW, CH] = L.card;
	const doc = new jsPDF({ unit: "mm", format: L.page, orientation: L.orient, compress: true });
	const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight();
	const all = cs.flatMap((c) => pieces(doc, c, CW, CH, s, L.base, L.min));
	const cols = L.per === 4 ? 2 : L.per === 2 ? 2 : 1, rows = L.per === 4 ? 2 : 1, gap = L.per > 1 ? 8 : 0;
	const x0 = (PW - (cols * CW + (cols - 1) * gap)) / 2, y0 = (PH - (rows * CH + (rows - 1) * gap)) / 2;
	all.forEach((pc, i) => {
		const k = i % L.per;
		if (i > 0 && k === 0) doc.addPage(L.page, L.orient);
		const x = x0 + (k % cols) * (CW + gap), y = y0 + Math.floor(k / cols) * (CH + gap);
		drawCard(doc, pc, x, y, CW, CH);
		if (L.per > 1) cropMarks(doc, x, y, CW, CH);
	});
	const ctx: PdfCtx = { doc, W: PW, H: PH, M: 0, y: 0 };
	await savePdf(hub.plugin, ctx, `${hub.plugin.data.settings.noteFolder || "MedPro"}/Kartu saku`, "Kartu saku MedPro");
}
function cropMarks(doc: jsPDF, x: number, y: number, W: number, H: number) {
	doc.setDrawColor(150); doc.setLineWidth(0.15); const m = 3, o = 1;
	for (const [cx, cy, dx, dy] of [[x, y, -1, -1], [x + W, y, 1, -1], [x, y + H, -1, 1], [x + W, y + H, 1, 1]] as [number, number, number, number][]) {
		doc.line(cx + dx * o, cy, cx + dx * (o + m), cy); doc.line(cx, cy + dy * o, cx, cy + dy * (o + m));
	}
}
function drawCard(doc: jsPDF, p: Piece, x: number, y: number, W: number, H: number) {
	const c = p.c; const big = W > 90;
	doc.setDrawColor(190); doc.setLineWidth(0.25);
	doc.roundedRect(x + 1, y + 1, W - 2, H - 2, 3, 3);
	const hh = big ? 14 : 11;
	doc.setFillColor(...c.color); doc.roundedRect(x + 1, y + 1, W - 2, hh, 3, 3, "F"); doc.rect(x + 1, y + hh - 4, W - 2, 5, "F");
	doc.setTextColor(255); doc.setFont("helvetica", "bold");
	const title = pdfSafe(p.title + (p.parts > 1 ? ` (${p.part}/${p.parts})` : ""));
	let tf = big ? 13 : 10.5; doc.setFontSize(tf);
	while (tf > 7 && doc.getTextWidth(title) > W - 9) { tf -= 0.5; doc.setFontSize(tf); }
	const tl = doc.splitTextToSize(title, W - 9) as string[];
	tl.slice(0, 2).forEach((l, i) => doc.text(l, x + 4.5, y + (tl.length > 1 ? 5.6 : big ? 9.6 : 8.2) + i * tf * 0.36));
	doc.setTextColor(25); doc.setFont("helvetica", "normal"); doc.setFontSize(p.fs);
	let yy = y + hh + (big ? 7 : 5.5); const lh = p.fs * 0.3528 * 1.25;
	for (const l of p.lines) { doc.text(l, x + 4.5, yy); yy += lh; }
	doc.setFontSize(big ? 6.5 : 5.5); doc.setTextColor(130); doc.text("MedPro All In One · verifikasi dengan protokol setempat", x + 4.5, y + H - 4);
	doc.setTextColor(0);
}
