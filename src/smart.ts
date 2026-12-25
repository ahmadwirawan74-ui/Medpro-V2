/**
 * MedPro 4.1 — lapisan "alur terhubung":
 *  • Pasien aktif lintas fitur (chip di bilah atas): usia, BB, TB, JK, kreatinin, hamil/menyusui — bisa diambil dari
 *    pasien rawat (CPPT). Dipakai langsung oleh dosis/resep, dan bisa MENGISI kolom BB/usia/TB/kreatinin di halaman mana pun.
 *  • Langkah berikutnya + alat terkait di bawah setiap halaman (IGD → SOAP → resep → rujukan/pulang, dst.).
 *  • Perintah cepat bahasa sehari-hari di pencarian ("dosis amoksisilin 15 kg", "anak 4 th 16 kg").
 *  • Data contoh satu ketukan untuk halaman yang masih kosong (dan bisa dihapus lagi).
 */
import { hapusPasienIP } from "./instruments/core/pasien";
import { hapusPasienA10 } from "./alur/pasien";
import { Notice, setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { PAGES } from "./hub-view";
import { openPusat, pusatOf, terkaitOf } from "./pusat";
import { allDrugs, calcDrug, med } from "./medis";
import { Patient, ageMonths, ageText, ckdEpi, searchDrugs } from "./med-engine";
import { cppt, cpptPrefillFor } from "./med-cppt";
import type { CpptPatient } from "./med-cppt";
import { labsOf } from "./f-labtren";
import { store } from "./kit";
import { ks } from "./klinik";
import { rxs } from "./rx-pro";
import { autoSev as sevOf } from "./rawat";
import { jaga } from "./med-jaga";
import type { Group, Hit } from "./nav-search";

// ================================================================ pasien aktif
export const PT = (hub: HubView) => med(hub.plugin).pt as Patient;
const f1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString("id-ID");
export const ptAge = (p: Patient) => (p.type === "anak" ? ageText(ageMonths(p)) : `${p.ageY} th`);
export const ptShort = (p: Patient) => `${ptAge(p)} · ${f1(p.w)} kg`;
/** Perkiraan BB anak (APLS): bayi 0,5×bulan+4; 1–5 th 2×usia+8; 6–12 th 3×usia+7. */
export function estW(m: number) { const y = m / 12; return m < 12 ? 0.5 * m + 4 : y <= 5 ? 2 * y + 8 : y <= 12 ? 3 * y + 7 : 50; }
const touch = (hub: HubView, patch: Partial<Patient>) => { const p = PT(hub); Object.assign(p, patch, { setAt: Date.now() }); p.type = ageMonths(p) < 216 ? "anak" : "dewasa"; hub.plugin.requestSave(); };

function monthsOf(c: CpptPatient): number | null {
	if (c.dob) { const b = new Date(c.dob), n = new Date(); if (!isNaN(b.getTime())) return Math.max(0, (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth() - (n.getDate() < b.getDate() ? 1 : 0)); }
	const s = (c.age ?? "").toLowerCase(); const mo = s.match(/(\d+)\s*(bulan|bln|bl)/); const y = s.match(/(\d+(?:[.,]\d+)?)/);
	if (mo && !/tahun|th/.test(s)) return +mo[1];
	if (y) return Math.round(parseFloat(y[1].replace(",", ".")) * 12) + (mo ? +mo[1] : 0);
	return null;
}
/** Jadikan pasien CPPT sebagai pasien aktif (usia, JK, BB terakhir, kreatinin terakhir, alergi). */
export function setActiveFromCppt(hub: HubView, pid: string, quiet = false) {
	const c = cppt(hub).patients.find((x) => x.id === pid); if (!c) return;
	const m = monthsOf(c); const notes = cppt(hub).notes.filter((n) => n.pid === pid && n.vit?.bb).sort((a, b) => b.t - a.t);
	const bb = notes[0] ? parseFloat(String(notes[0].vit.bb).replace(",", ".")) : NaN;
	const E = labsOf(hub, pid).filter((e) => e.v.cr !== undefined); const cr = E.length ? E[E.length - 1].v.cr : 0;
	const patch: Partial<Patient> = { name: c.name, pid, sex: c.sex === "P" ? "P" : "L", scr: cr || 0 };
	if (m !== null) { patch.ageY = Math.floor(m / 12); patch.ageM = m < 216 ? m % 12 : 0; }
	if (isFinite(bb) && bb > 0) { patch.w = bb; patch.wAuto = false; } else if (m !== null && m < 216) { patch.w = Math.round(estW(m) * 10) / 10; patch.wAuto = true; }
	touch(hub, patch);
	if (!quiet) new Notice(`👤 Pasien aktif: ${c.name} · ${ptShort(PT(hub))}`);
}
export function clearActive(hub: HubView) { const p = PT(hub); delete p.name; delete p.pid; delete p.setAt; hub.plugin.requestSave(); }

export function ctxChip(hub: HubView, top: HTMLElement, narrow: boolean) {
	const p = PT(hub), set = !!p.setAt;
	const b = top.createEl("button", { cls: "mp-ap-chip" + (set ? " is-set" : "") + (narrow ? " is-narrow" : ""), attr: { "aria-label": "Pasien aktif", title: set ? `Pasien aktif: ${p.name ?? ""} ${ptShort(p)} — ketuk untuk ubah` : "Atur pasien aktif — dipakai dosis, resep, kalkulator & skor" } });
	b.createSpan({ cls: "mp-ap-av", text: p.type === "anak" ? "🧒" : p.sex === "P" ? "👩" : "👨" });
	if (set) {
		const t = b.createSpan("mp-ap-t");
		if (!narrow) t.createSpan({ cls: "mp-ap-n", text: p.name || (p.type === "anak" ? "Pasien anak" : "Pasien dewasa") });
		t.createSpan({ cls: "mp-ap-s", text: narrow ? `${f1(p.w)} kg` : ptShort(p) });
	} else if (!narrow) b.createSpan({ cls: "mp-ap-t mp-ap-n", text: "Pasien aktif" });
	else b.addClass("is-empty");
	b.onclick = (e) => { e.stopPropagation(); ctxPop(hub); };
}

export function ctxPop(hub: HubView) {
	const root = hub.contentEl;
	root.querySelector(".mp-ap-ov")?.remove();
	const ov = root.createDiv("mp-ap-ov");
	const panel = ov.createDiv("mp-ap-panel");
	const close = () => { ov.remove(); hub.renderPage(); };
	ov.onclick = (e) => { if (e.target === ov) close(); };
	const draw = () => {
		panel.empty(); const p = PT(hub);
		const hd = panel.createDiv("mp-ap-hd");
		hd.createDiv({ cls: "mp-ap-hav", text: p.type === "anak" ? "🧒" : p.sex === "P" ? "👩" : "👨" });
		const ht = hd.createDiv(); ht.createDiv({ cls: "mp-ap-ht", text: p.setAt ? p.name || "Pasien aktif" : "Pasien aktif" }); ht.createDiv({ cls: "mp-ap-hs", text: "Terbawa otomatis ke dosis, resep, kalkulator, skor & cairan" });
		const x = hd.createEl("button", { cls: "mp-ap-x", attr: { "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = close;
		// dari pasien rawat
		const act = cppt(hub).patients.filter((c) => !c.done).slice(0, 10);
		if (act.length) {
			panel.createDiv({ cls: "mp-ap-lab", text: "Ambil dari pasien rawat" });
			const row = panel.createDiv("mp-ap-pts");
			for (const c of act) { const b = row.createEl("button", { cls: "mp-ap-pt" + (p.pid === c.id ? " is-on" : "") }); b.createSpan({ cls: "mp-ap-pti", text: c.sex === "P" ? "👩" : "👨" }); const t = b.createSpan(); t.createSpan({ cls: "mp-ap-ptn", text: c.name }); t.createSpan({ cls: "mp-ap-pts2", text: [c.room, c.bed && `bed ${c.bed}`].filter(Boolean).join(" · ") || c.age }); b.onclick = () => { setActiveFromCppt(hub, c.id, true); draw(); }; }
		}
		// jenis & identitas
		const g = panel.createDiv("mp-ap-grid");
		const seg = (lab: string, opts: [string, string][], cur: string, on: (v: string) => void, wide = false) => { const f = g.createDiv("mp-ap-f" + (wide ? " is-wide" : "")); f.createDiv({ cls: "mp-ap-fl", text: lab }); const s = f.createDiv("mp-ap-seg"); for (const [v, l] of opts) { const b = s.createEl("button", { cls: v === cur ? "is-on" : "", text: l }); b.onclick = () => { on(v); draw(); }; } };
		const numf = (lab: string, unit: string, val: number, on: (v: number) => void, step = 1) => {
			const f = g.createDiv("mp-ap-f"); f.createDiv({ cls: "mp-ap-fl", text: lab });
			const box = f.createDiv("mp-ap-in");
			const mi = box.createEl("button", { text: "−", attr: { type: "button", tabindex: "-1" } });
			const i = box.createEl("input", { attr: { inputmode: "decimal", value: val ? String(val).replace(".", ",") : "" } });
			box.createSpan({ cls: "mp-ap-u", text: unit });
			const pl = box.createEl("button", { text: "+", attr: { type: "button", tabindex: "-1" } });
			const commit = (v: number) => { if (!isFinite(v) || v < 0) return; on(v); hub.plugin.requestSave(); info(); };
			i.oninput = () => commit(parseFloat(i.value.replace(",", ".")));
			i.onblur = () => draw();
			mi.onclick = () => { const v = Math.max(0, Math.round(((parseFloat(i.value.replace(",", ".")) || 0) - step) * 10) / 10); i.value = String(v).replace(".", ","); commit(v); };
			pl.onclick = () => { const v = Math.round(((parseFloat(i.value.replace(",", ".")) || 0) + step) * 10) / 10; i.value = String(v).replace(".", ","); commit(v); };
		};
		seg("Kelompok", [["anak", "🧒 Anak"], ["dewasa", "🧑 Dewasa"]], p.type, (v) => { const q = PT(hub); if (v === "anak" && q.ageY >= 18) { q.ageY = 4; q.ageM = 0; q.w = 16; q.wAuto = true; } if (v === "dewasa" && q.ageY < 18) { q.ageY = 35; q.ageM = 0; q.w = 60; q.wAuto = false; } q.type = v as Patient["type"]; q.setAt = Date.now(); hub.plugin.requestSave(); });
		seg("Jenis kelamin", [["L", "♂ L"], ["P", "♀ P"]], p.sex, (v) => touch(hub, { sex: v as "L" | "P", ...(v === "L" ? { preg: false, lact: false } : {}) }));
		numf("Usia", "tahun", p.ageY, (v) => touch(hub, { ageY: Math.floor(v) }));
		if (p.type === "anak") numf("+ bulan", "bulan", p.ageM, (v) => touch(hub, { ageM: Math.min(11, Math.floor(v)) }));
		numf("Berat badan", "kg", p.w, (v) => touch(hub, { w: v, wAuto: false }), p.w < 10 ? 0.1 : 0.5);
		numf("Tinggi / panjang", "cm", p.h, (v) => touch(hub, { h: v }));
		numf("Kreatinin", "mg/dL", p.scr, (v) => touch(hub, { scr: v }), 0.1);
		if (p.type === "anak") { const f = g.createDiv("mp-ap-f"); f.createDiv({ cls: "mp-ap-fl", text: "Belum ditimbang?" }); const b = f.createEl("button", { cls: "mp-ap-est", text: `⚖️ Perkiraan APLS: ${f1(estW(ageMonths(p)))} kg` }); b.onclick = () => { touch(hub, { w: Math.round(estW(ageMonths(PT(hub))) * 10) / 10, wAuto: true }); draw(); }; }
		if (p.type === "dewasa" && p.sex === "P") seg("Kondisi", [["", "Tidak"], ["h", "🤰 Hamil"], ["l", "🤱 Menyusui"]], p.preg ? "h" : p.lact ? "l" : "", (v) => touch(hub, { preg: v === "h", lact: v === "l" }), true);
		const inf = panel.createDiv("mp-ap-info");
		const info = () => {
			inf.empty(); const q = PT(hub);
			const it = (k: string, v: string, tone = "") => { const d = inf.createDiv("mp-ap-ii " + tone); d.createDiv({ cls: "mp-ap-ik", text: k }); d.createDiv({ cls: "mp-ap-iv", text: v }); };
			it("Usia", ptAge(q)); it("BB", `${f1(q.w)} kg${q.wAuto ? " (perkiraan)" : ""}`);
			if (q.h > 0) { const bmi = q.w / Math.pow(q.h / 100, 2); it("IMT", f1(bmi), q.type === "dewasa" ? (bmi >= 25 ? "is-amber" : bmi < 18.5 ? "is-amber" : "is-ok") : ""); it("LPT", `${f1(Math.sqrt((q.h * q.w) / 3600))} m²`); }
			if (q.scr > 0) { const g2 = q.type === "anak" ? (q.h > 0 ? (0.413 * q.h) / q.scr : NaN) : ckdEpi(q.scr, q.ageY, q.sex); if (isFinite(g2)) it(q.type === "anak" ? "eGFR Schwartz" : "eGFR CKD-EPI", `${Math.round(g2)}`, g2 < 30 ? "is-bad" : g2 < 60 ? "is-amber" : "is-ok"); }
		};
		info();
		// aksi
		const a = panel.createDiv("mp-ap-acts");
		const page = hub.bodyEl.querySelector<HTMLElement>(".mp-page");
		const fs = page ? pending(hub, scanFields(page)) : [];
		if (fs.length) { const b = a.createEl("button", { cls: "mp-ap-btn is-pri", text: `✍️ Isi ${fs.length} kolom di halaman ini` }); b.onclick = async () => { ov.remove(); hub.renderPage(); await sleep(80); const n = await applyToPage(hub); new Notice(n ? `👤 ${n} kolom diisi dari pasien aktif` : "Semua kolom sudah sesuai"); }; }
		if (p.pid) { const b = a.createEl("button", { cls: "mp-ap-btn", text: "📋 Buka profil" }); b.onclick = () => { ov.remove(); void import("./pasien").then((m) => m.openPasien(hub, p.pid ?? "")); }; }
		const c = a.createEl("button", { cls: "mp-ap-btn is-ghost", text: "Kosongkan" }); c.onclick = () => { clearActive(hub); draw(); };
		const d = a.createEl("button", { cls: "mp-ap-btn is-done", text: "Selesai" }); d.onclick = close;
	};
	draw();
}

// ---------------------------------------------------------------- isi kolom halaman
type FK = "w" | "ageY" | "ageM" | "h" | "scr";
interface FF { el: HTMLInputElement; k: FK }
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
function labelOf(inp: HTMLInputElement): string {
	const f = inp.closest(".mp-k-field");
	if (f) return `${f.querySelector(".mp-k-label")?.textContent ?? ""} ${f.querySelector(".mp-k-unit")?.textContent ?? ""}`;
	const lab = inp.closest("label"); if (lab) return lab.textContent ?? "";
	let t = inp.getAttribute("aria-label") ?? "";
	const par = inp.parentElement;
	if (par) {
		const prev = inp.previousElementSibling; if (prev && (prev.textContent ?? "").length < 40) t += " " + prev.textContent;
		const pp = par.previousElementSibling; if (pp && (pp.textContent ?? "").length < 40) t += " " + pp.textContent;
		const lb = par.querySelector("label, .mp-label, [class*='-lbl'], [class*='-lab']"); if (lb && lb !== inp && (lb.textContent ?? "").length < 40) t += " " + lb.textContent;
		const next = inp.nextElementSibling; if (next && (next.textContent ?? "").length < 14) t += " " + next.textContent;
	}
	return `${t} ${inp.placeholder ?? ""}`;
}
function classify(t: string): FK | null {
	const s = ` ${t.toLowerCase()} `;
	if (/kreatinin|creatinin|\bscr\b/.test(s) && !/µmol|umol|urin|klirens|clearance/.test(s)) return "scr";
	if (/(berat( badan)?|\bbb\b|weight)/.test(s) && !/lahir|ideal|target|tujuan|sebelum|awal|donor|kering|sediaan|bahan|puyer|tablet|ditimbang obat|plasenta|janin/.test(s)) return "w";
	if (/(tinggi( badan)?|\btb\b|panjang badan|\bpb\b|height)/.test(s) && !/fundus|lutut|duduk|tfu|ombak|gelombang/.test(s)) return "h";
	if (/\b(usia|umur)\b/.test(s) && !/hamil|gestasi|kehamilan|minggu|mgg|hari|koreksi|tulang|jam|kandungan|ibu|janin|pma|kronologis/.test(s)) return /bulan|\bbl\b|bln/.test(s) ? "ageM" : "ageY";
	return null;
}
export function scanFields(root: HTMLElement): FF[] {
	const out: FF[] = [];
	root.querySelectorAll<HTMLInputElement>('input[type="number"], input[inputmode="decimal"], input[inputmode="numeric"]').forEach((el) => {
		if (!el.offsetParent || el.disabled || el.readOnly || el.closest(".mp-ap-ov, .mp-qs, .mp-flow")) return;
		const k = classify(labelOf(el)); if (k) out.push({ el, k });
	});
	return out;
}
function targetOf(p: Patient, f: FF, all: FF[]): number | null {
	const both = all.some((x) => x.k === "ageY") && all.some((x) => x.k === "ageM");
	switch (f.k) {
		case "w": return p.w > 0 ? p.w : null;
		case "h": return p.h > 0 ? p.h : null;
		case "scr": return p.scr > 0 ? p.scr : null;
		case "ageY": return both ? p.ageY : p.type === "anak" ? Math.round((ageMonths(p) / 12) * 10) / 10 : p.ageY;
		case "ageM": return both ? p.ageM : ageMonths(p);
	}
}
const cur = (el: HTMLInputElement) => parseFloat(el.value.replace(",", "."));
function pending(hub: HubView, fs: FF[]): FF[] { const p = PT(hub); return fs.filter((f) => { const t = targetOf(p, f, fs); return t !== null && !(Math.abs(cur(f.el) - t) < 0.01); }); }
/** Isi kolom satu per satu (halaman boleh menggambar ulang di antara pengisian). */
export async function applyToPage(hub: HubView): Promise<number> {
	let n = 0; const done = new Set<string>();
	for (let i = 0; i < 16; i++) {
		const page = hub.bodyEl.querySelector<HTMLElement>(".mp-page"); if (!page) break;
		const fs = scanFields(page); const p = PT(hub);
		const idx: Record<string, number> = {};
		const cand = fs.map((f) => ({ f, key: `${f.k}:${(idx[f.k] = (idx[f.k] ?? -1) + 1)}` })).find(({ f, key }) => { if (done.has(key)) return false; const t = targetOf(p, f, fs); return t !== null && !(Math.abs(cur(f.el) - t) < 0.01); });
		if (!cand) break;
		done.add(cand.key);
		const t = targetOf(p, cand.f, fs)!; const el = cand.f.el;
		el.value = el.type === "number" ? String(t) : String(t).replace(".", ",");
		el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
		el.closest(".mp-k-inbox, .mp-k-field")?.addClass("mp-ap-filled");
		n++; await sleep(70);
	}
	return n;
}
const dismissed = new Set<string>();
function fillPill(hub: HubView) {
	const root = hub.contentEl; const old = root.querySelector<HTMLElement>(".mp-ap-pill");
	const p = PT(hub); if (!p.setAt || dismissed.has(hub.page)) { old?.remove(); return; }
	const page = hub.bodyEl.querySelector<HTMLElement>(".mp-page"); if (!page) { old?.remove(); return; }
	const fs = pending(hub, scanFields(page)); if (!fs.length) { old?.remove(); return; }
	// 5.9.1: pil yang sama tetap di tempatnya (dulu dihapus & muncul lagi beranimasi setiap halaman digambar ulang)
	const sig = `${hub.page}|${p.type}|${p.sex}|${p.name ?? ""}|${ptShort(p)}|${fs.length}`;
	if (old && old.dataset.sig === sig) return;
	old?.remove();
	const pill = root.createDiv("mp-ap-pill" + (old ? " is-still" : ""));
	pill.dataset.sig = sig;
	pill.createSpan({ cls: "mp-ap-pav", text: p.type === "anak" ? "🧒" : p.sex === "P" ? "👩" : "👨" });
	const t = pill.createDiv("mp-ap-pt2"); t.createDiv({ cls: "mp-ap-ptt", text: `Isi dari pasien aktif` }); t.createDiv({ cls: "mp-ap-pts3", text: `${p.name ? p.name + " · " : ""}${ptShort(p)} → ${fs.length} kolom` });
	const go = pill.createEl("button", { cls: "mp-ap-pgo", text: "Isi" });
	go.onclick = async () => { pill.remove(); const n = await applyToPage(hub); new Notice(`👤 ${n} kolom diisi dari pasien aktif`); };
	const x = pill.createEl("button", { cls: "mp-ap-px", attr: { "aria-label": "Abaikan" } }); setIcon(x, "x");
	x.onclick = () => { dismissed.add(hub.page); pill.remove(); };
}

// ================================================================ langkah berikutnya & terkait
const FLOW: Partial<Record<Page, [Page, string][]>> = {
	migd: [["mtriase", "Triase ulang"], ["mgadar", "Tangani kegawatan"], ["medcppt", "Tulis SOAP"], ["medresep", "Buat resep"], ["mbed", "Rawat inap"], ["msurat", "Rujukan / surat"]],
	mtriase: [["migd", "Masukkan ke IGD"], ["mgadar", "Kegawatan"], ["mresus", "Resusitasi"]],
	mgadar: [["mresus", "Resusitasi"], ["malgo", "Algoritme bergambar"], ["migd", "Rekam di IGD"], ["mdosis", "Dosis cepat"]],
	mresus: [["malgo", "Algoritme lain"], ["mgadar", "Pusat gawat darurat"], ["migd", "Rekam di IGD"]],
	malgo: [["mresus", "Resusitasi"], ["mdosis", "Hitung dosis"], ["migd", "Rekam di IGD"]],
	mdarurat: [["mresus", "Resusitasi interaktif"], ["malgo", "Algoritme bergambar"], ["migd", "IGD"]],
	mpoli: [["mantrean", "Layar antrean"], ["medcppt", "SOAP"], ["medresep", "Resep"], ["msurat", "Surat / rujukan"], ["mkronis", "Pasien kronis"]],
	mantrean: [["mpoli", "Periksa pasien"], ["mdasbor", "Dasbor praktik"]],
	mpasien: [["medcppt", "Tulis SOAP"], ["medresep", "Resep"], ["mlabtren", "Tren lab"], ["mbed", "Papan bed"], ["msurat", "Surat / rujukan"]],
	medcppt: [["mpasien", "Profil pasien"], ["medresep", "Resep"], ["mlabtren", "Tren lab"], ["mbed", "Papan bed"], ["msurat", "Surat"]],
	medjaga: [["mronde", "Mode ronde"], ["medcppt", "Visite & SOAP"], ["mbed", "Papan bed"], ["mgadar", "Kegawatan"]],
	masesmen: [["medcppt", "Catat di SOAP"], ["mronde", "Mode ronde"], ["mgiziklinis", "Gizi klinik"], ["mpaliatif", "Analgesik & opioid"]],
	mkarier: [["minternsip", "Data internsip"], ["mlogbook", "Logbook kasus"], ["mskp", "Sertifikat & SKP"]],
	mfrasa: [["medcppt", "Pakai di CPPT"], ["msurat", "Pakai di surat"]],
	mbed: [["mronde", "Mode ronde"], ["medcppt", "Visite & SOAP"], ["mpasien", "Profil pasien"], ["mdasbor", "Dasbor"], ["msurat", "Resume / surat"]],
	mdasbor: [["mlogbook", "Logbook"], ["mbed", "Papan bed"], ["mpoli", "Poli"]],
	medresep: [["mcekresep", "Cek resep pintar"], ["medinter", "Interaksi obat"], ["mdosis", "Hitung dosis"], ["mleaflet", "Edukasi pasien"], ["mharga", "Perkiraan harga"]],
	mdosis: [["medresep", "Masukkan ke resep"], ["medobat", "Info obat"], ["mracik", "Racikan / puyer"]],
	mracik: [["medresep", "Masukkan ke resep"], ["mdosis", "Dosis"]],
	medobat: [["mdosis", "Hitung dosis"], ["medinter", "Cek interaksi"], ["medresep", "Resepkan"]],
	mcekresep: [["medresep", "Kembali ke resep"], ["medinter", "Interaksi"]],
	medinter: [["medresep", "Resep"], ["medobat", "Info obat"]],
	mddx: [["medpenyakit", "Baca penyakit"], ["medlab", "Interpretasi lab"], ["mantibiotik", "Antibiotik empiris"], ["medcppt", "Catat di SOAP"]],
	medpenyakit: [["mddx", "Diagnosis banding"], ["medresep", "Resep"], ["micd", "Kode ICD-10"], ["mleaflet", "Edukasi pasien"]],
	medlab: [["mlabtren", "Simpan ke tren lab"], ["mddx", "Diagnosis banding"], ["medcppt", "Catat di SOAP"]],
	mlabtren: [["mpasien", "Profil pasien"], ["medcppt", "SOAP"]],
	medekg: [["mkardio", "Hipertensi & jantung"], ["malgo", "Algoritme aritmia"], ["mgadar", "Kegawatan"]],
	mpediatri: [["mdosis", "Dosis anak"], ["mvaksin", "Imunisasi kejar"], ["mmtbs", "MTBS"], ["mneonat", "Neonatologi"]],
	mobstetri: [["mgine", "Ginekologi"], ["mneonat", "Bayi baru lahir"], ["mresus", "Resusitasi neonatus"]],
	mneonat: [["mresus", "Resusitasi neonatus"], ["mpediatri", "Grafik pertumbuhan"], ["mkoreksi", "Usia koreksi"]],
	msurat: [["mkop", "Kop & tanda tangan"], ["medcppt", "CPPT"]],
	mantibiotik: [["medresep", "Resepkan"], ["mdosis", "Dosis"], ["medpenyakit", "Materi penyakit"]],
	mcairan: [["mcairan37", "Transfusi & cairan"], ["mdosis", "Dosis"]],
	mcairan37: [["mcairan", "Analisis cairan"], ["mdosis", "Dosis"], ["mgadar", "Kegawatan"]],
	mkronis: [["medresep", "Resep ulang"], ["mlabtren", "Tren lab"], ["mjadwalwa", "Pengingat minum obat"]],
	msteroid: [["medresep", "Resepkan jadwal"], ["medobat", "Info obat"]],
	micd: [["medcppt", "Masukkan ke CPPT"], ["msurat", "Surat"]],
	mgiziklinis: [["mkronis", "Pasien kronis"], ["mleaflet", "Leaflet edukasi"]],
};
const NO_FLOW = new Set<string>(["med", "mpusat", "mronde", "medanat", "mlukabakar", "mdermatom", "mneuro", "melektroda", "mpomodoro", "mlayar", "mkios", "mbinder"]);
export function flowStrip(hub: HubView, host: HTMLElement) {
	if (NO_FLOW.has(hub.page)) return;
	const next = (FLOW[hub.page] ?? []).filter(([p]) => PAGES[p] && p !== hub.page);
	const pz = pusatOf(hub.page);
	const rel = terkaitOf(hub.page, (p) => !!PAGES[p] && !next.some(([n]) => n === p));
	const hasRes = !!host.querySelector(".mp-k-res");
	if (!next.length && !rel.length && !hasRes) return;
	const w = host.createDiv("mp-flow");
	if (hasRes) {
		const a = w.createDiv("mp-flow-acts");
		const p = PT(hub);
		const rec = a.createEl("button", { cls: "mp-flow-act is-pri" }); setIcon(rec.createSpan(), "clipboard-plus"); rec.createSpan({ text: p.pid ? `Catat hasil ke CPPT ${p.name ?? ""}` : "Catat hasil ke CPPT" });
		rec.onclick = () => { const t = harvest(hub); if (!t) { new Notice("Belum ada hasil untuk dicatat"); return; } cpptPrefillFor(hub, p.pid ?? "", { o: t }); };
		const cp = a.createEl("button", { cls: "mp-flow-act" }); setIcon(cp.createSpan(), "copy"); cp.createSpan({ text: "Salin semua hasil" });
		cp.onclick = () => { const t = harvest(hub); if (!t) { new Notice("Belum ada hasil untuk disalin"); return; } void navigator.clipboard?.writeText(t); new Notice("📋 Hasil disalin"); };
	}
	if (next.length) {
		w.createDiv({ cls: "mp-flow-h", text: "➜ Langkah berikutnya" });
		const row = w.createDiv("mp-flow-next");
		next.forEach(([pg, why], i) => {
			const m = PAGES[pg]!; const b = row.createEl("button", { cls: "mp-flow-card", attr: { "data-page": pg } }); b.style.setProperty("--c", m.color);
			b.createSpan({ cls: "mp-flow-n", text: String(i + 1) });
			setIcon(b.createSpan("mp-flow-ic"), m.icon);
			const t = b.createSpan("mp-flow-t"); t.createSpan({ cls: "mp-flow-why", text: why }); t.createSpan({ cls: "mp-flow-lab", text: m.label });
			b.onclick = () => hub.navigate(pg);
		});
	}
	if (rel.length) {
		const hh = w.createDiv({ cls: "mp-flow-h is-sub", text: `Terkait · ${pz!.e} Pusat ${pz!.t}` });
		const all = hh.createEl("button", { cls: "mp-flow-all", text: "Lihat pusat →" }); all.onclick = () => openPusat(hub, pz!.id);
		const row = w.createDiv("mp-flow-rel");
		for (const pg of rel) { const m = PAGES[pg]!; const b = row.createEl("button", { cls: "mp-flow-chip", attr: { "data-page": pg } }); b.style.setProperty("--c", m.color); setIcon(b.createSpan("mp-flow-cic"), m.icon); b.createSpan({ text: m.label }); b.onclick = () => hub.navigate(pg); }
	}
}

/** Kumpulkan hasil kalkulator yang sedang tampil sebagai teks (untuk CPPT / salin). */
export function harvest(hub: HubView): string {
	const page = hub.bodyEl.querySelector<HTMLElement>(".mp-page"); if (!page) return "";
	const lines: string[] = [];
	page.querySelectorAll<HTMLElement>(".mp-k-res").forEach((r) => {
		if (!r.offsetParent) return;
		const l = r.querySelector(".mp-k-res-l")?.textContent?.trim(); const v = r.querySelector(".mp-k-res-v")?.textContent?.trim(); const sub = r.querySelector(".mp-k-res-s")?.textContent?.trim();
		if (l && v && v !== "–") lines.push(`- ${l}: ${v}${sub ? ` (${sub})` : ""}`);
	});
	if (!lines.length) return "";
	const p = PT(hub);
	return `${PAGES[hub.page]?.label ?? "Kalkulator"} — ${new Date().toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}${p.setAt ? ` (pasien ${ptShort(p)})` : ""}\n${[...new Set(lines)].slice(0, 14).join("\n")}`;
}

/** Kartu pasien aktif di beranda: akses cepat ke alat yang memakai data pasien. */
export function activeCard(hub: HubView, el: HTMLElement) {
	const p = PT(hub); const set = !!p.setAt;
	const c = el.createDiv("mp-ap-home" + (set ? " is-set" : ""));
	const top = c.createDiv("mp-ap-home-top");
	top.createDiv({ cls: "mp-ap-home-av", text: p.type === "anak" ? "🧒" : p.sex === "P" ? "👩" : "👨" });
	const t = top.createDiv("mp-ap-home-t");
	t.createDiv({ cls: "mp-ap-home-k", text: set ? "PASIEN AKTIF" : "BELUM ADA PASIEN AKTIF" });
	t.createDiv({ cls: "mp-ap-home-n", text: set ? (p.name || (p.type === "anak" ? "Pasien anak" : "Pasien dewasa")) : "Atur sekali, terpakai di semua alat" });
	t.createDiv({ cls: "mp-ap-home-s", text: set ? `${ptShort(p)}${p.h ? ` · ${p.h} cm` : ""}${p.scr ? ` · Kr ${f1(p.scr)}` : ""}${p.preg ? " · hamil" : ""}` : "Dosis, resep, cairan, skor & kalkulator terisi otomatis" });
	const ch = top.createEl("button", { cls: "mp-ap-home-ch", text: set ? "Ubah" : "Atur" }); ch.onclick = () => ctxPop(hub);
	if (!set) return;
	const g = c.createDiv("mp-ap-home-acts");
	const A = (e: string, l: string, on: () => void) => { const b = g.createEl("button"); b.createSpan({ cls: "mp-ap-home-e", text: e }); b.createSpan({ text: l }); b.onclick = on; };
	A("💊", "Dosis obat", () => hub.navigate("mdosis"));
	A("📝", "Resep", () => hub.navigate("medresep"));
	A("🧮", "Kalkulator", () => hub.navigate("medtools"));
	A("💧", "Cairan", () => hub.navigate("mcairan37"));
	if (p.pid) { A("✍️", "SOAP", () => cpptPrefillFor(hub, p.pid ?? "", {})); A("🗂️", "Profil", () => { void import("./pasien").then((m) => m.openPasien(hub, p.pid ?? "")); }); }
}

// ================================================================ perlu perhatian (beranda)
interface Att { lvl: 3 | 2 | 1; ic: string; t: string; s: string; go: () => void }
/** Kumpulkan hal yang perlu ditindaklanjuti dari semua fitur: pasien kritis, lab kritis, tugas jaga terlambat, antibiotik ≥ hari ke-7, IGD menunggu lama, kontrol hari ini. */
export function attention(hub: HubView): Att[] {
	const out: Att[] = []; const N = Date.now(); const c = cppt(hub);
	const act = c.patients.filter((p) => !p.done);
	const goP = (pid: string) => () => { void import("./pasien").then((m) => m.openPasien(hub, pid)); };
	for (const p of act) {
		try { const a = sevOf(hub, p.id); if (a.sev === "kritis") out.push({ lvl: 3, ic: "🚨", t: `${p.name} — kritis (NEWS2 ${a.score})`, s: [p.room, p.bed && `bed ${p.bed}`].filter(Boolean).join(" · ") || "Nilai ulang segera", go: goP(p.id) }); else if (a.sev === "waspada") out.push({ lvl: 2, ic: "⚠️", t: `${p.name} — waspada (NEWS2 ${a.score})`, s: "Pantau TTV lebih sering", go: goP(p.id) }); } catch { /* */ }
		const E = labsOf(hub, p.id); const L = E[E.length - 1];
		if (L && N - L.t < 3 * 864e5) {
			const v = L.v; const crit: string[] = [];
			if (v.k !== undefined && (v.k < 3 || v.k > 6)) crit.push(`K ${v.k}`); if (v.na !== undefined && (v.na < 125 || v.na > 155)) crit.push(`Na ${v.na}`);
			if (v.hb !== undefined && v.hb < 7) crit.push(`Hb ${v.hb}`); if (v.gds !== undefined && (v.gds < 60 || v.gds > 400)) crit.push(`GDS ${v.gds}`);
			if (v.cr !== undefined && v.cr >= 2) crit.push(`Kreatinin ${v.cr}`); if (v.lak !== undefined && v.lak >= 4) crit.push(`Laktat ${v.lak}`); if (v.inr !== undefined && v.inr >= 3) crit.push(`INR ${v.inr}`);
			if (crit.length) out.push({ lvl: crit.length > 1 ? 3 : 2, ic: "🧪", t: `${p.name} — lab perlu tindak lanjut`, s: crit.join(" · "), go: () => { void import("./f-labtren").then((m) => m.labTrenFor(hub, p.id)); } });
		}
		if (p.ctrl && p.ctrl === new Date().toISOString().slice(0, 10)) out.push({ lvl: 1, ic: "📅", t: `${p.name} — jadwal kontrol hari ini`, s: "Siapkan resep & evaluasi", go: goP(p.id) });
	}
	try {
		for (const h of rxs(hub).hist.filter((h) => h.abx && act.some((p) => p.id === h.pid))) {
			const day = Math.floor((N - h.t) / 864e5) + 1;
			if (day >= 7 && day <= 21 && !rxs(hub).hist.some((x) => x.pid === h.pid && x.t > h.t && x.abx)) out.push({ lvl: 2, ic: "💊", t: `${h.pname} — antibiotik hari ke-${day}`, s: "Evaluasi: lanjut, de-eskalasi, atau stop", go: goP(h.pid) });
		}
	} catch { /* */ }
	try {
		const tasks = jaga(hub.plugin).tasks;
		const late = tasks.filter((t) => !t.done && t.due && t.due < N);
		if (late.length) out.push({ lvl: 2, ic: "⏰", t: `${late.length} tugas jaga terlambat`, s: late.slice(0, 2).map((t) => t.text).join(" · "), go: () => { void import("./med-jaga").then((m) => (late[0].pid ? m.jagaForPatient(hub, late[0].pid) : hub.navigate("medcppt"))); } });
	} catch { /* */ }
	try {
		const K = ks(hub);
		for (const v of K.visits.filter((v) => v.unit === "igd" && !v.dispo && v.status !== "selesai")) {
			const min = Math.round((N - v.t) / 60000); const pt = c.patients.find((x) => x.id === v.pid);
			if (min >= 120) out.push({ lvl: v.tri && v.tri <= 2 ? 3 : 2, ic: "🚑", t: `${pt?.name ?? "Pasien IGD"} — ${Math.floor(min / 60)} jam di IGD`, s: `Triase T${v.tri ?? "?"} · tentukan disposisi`, go: () => { void import("./igd").then((m) => m.igdOpen(hub)); } });
		}
		const wait = K.visits.filter((v) => v.unit === "poli" && v.status === "tunggu" && new Date(v.t).toDateString() === new Date().toDateString());
		const long = wait.filter((v) => N - v.t > 60 * 60000);
		if (long.length) out.push({ lvl: 1, ic: "🕐", t: `${long.length} pasien poli menunggu > 1 jam`, s: `${wait.length} total menunggu`, go: () => hub.navigate("mpoli") });
	} catch { /* */ }
	return out.sort((a, b) => b.lvl - a.lvl);
}
export function attentionCard(hub: HubView, el: HTMLElement, sunting: (t: string) => string = (t) => t) {
	const L = attention(hub); if (!L.length) return;
	const c = el.createDiv("mp-att");
	const h = c.createDiv("mp-att-h"); h.createSpan({ text: "Perlu perhatian" }); h.createSpan({ cls: "mp-att-n", text: String(L.length) });
	const list = c.createDiv("mp-att-list");
	for (const a of L.slice(0, 6)) { const r = list.createEl("button", { cls: "mp-att-row is-l" + a.lvl }); r.createSpan({ cls: "mp-att-ic", text: a.ic }); const t = r.createSpan("mp-att-t"); t.createSpan({ cls: "mp-att-tt", text: sunting(a.t) }); t.createSpan({ cls: "mp-att-s", text: a.s }); setIcon(r.createSpan("mp-att-go"), "chevron-right"); r.onclick = a.go; }
	if (L.length > 6) c.createDiv({ cls: "mp-att-more", text: `+${L.length - 6} lainnya` });
}

// ================================================================ perintah cepat (pencarian)
export function intents(hub: HubView, Q: string): Group | null {
	const q = ` ${Q.toLowerCase().replace(/,/g, ".")} `;
	const w = q.match(/(\d+(?:\.\d+)?)\s*(kg|kilo)\b/);
	const ay = q.match(/(\d+(?:\.\d+)?)\s*(th|thn|tahun|yo)\b/);
	const am = q.match(/(\d+)\s*(bl|bln|bulan)\b/);
	const sx = /\b(laki|pria|lk|cowok|tn)\b/.test(q) ? "L" : /\b(perempuan|wanita|cewek|ny|nn|bumil|hamil)\b/.test(q) ? "P" : "";
	const hits: Hit[] = [];
	let patch: Partial<Patient> | null = null;
	if (w || ay || am) {
		patch = {};
		if (w) { patch.w = parseFloat(w[1]); patch.wAuto = false; }
		if (ay || am) { const months = (ay ? parseFloat(ay[1]) * 12 : 0) + (am ? +am[1] : 0); patch.ageY = Math.floor(months / 12); patch.ageM = months < 216 ? Math.round(months % 12) : 0; if (!w && months < 216) { patch.w = Math.round(estW(months) * 10) / 10; patch.wAuto = true; } }
		if (sx) patch.sex = sx as "L" | "P";
		if (/\bhamil|bumil\b/.test(q)) { patch.preg = true; patch.sex = "P"; }
		const months = patch.ageY !== undefined ? patch.ageY * 12 + (patch.ageM ?? 0) : ageMonths(PT(hub));
		const lab = [patch.ageY !== undefined ? ageText(months) : "", patch.w !== undefined ? `${f1(patch.w)} kg${patch.wAuto ? " (perkiraan)" : ""}` : "", patch.sex ? (patch.sex === "P" ? "♀" : "♂") : ""].filter(Boolean).join(" · ");
		const pp = patch;
		hits.push({ t: `Jadikan pasien aktif: ${lab}`, s: "Terbawa ke dosis, resep, kalkulator & skor — kolom BB/usia bisa diisi otomatis", ic: "👤", c: "#0d9488", go: () => { delete PT(hub).name; delete PT(hub).pid; touch(hub, pp); hub.renderPage(); new Notice(`👤 Pasien aktif: ${ptShort(PT(hub))}`); } });
	}
	const rest = q.replace(/(\d+(?:\.\d+)?)\s*(kg|kilo|th|thn|tahun|yo|bl|bln|bulan)\b/g, " ").replace(/\b(dosis|berapa|untuk|anak|dewasa|pasien|laki|perempuan|pria|wanita|hitung|obat|tn|ny|hamil|bumil|bayi|balita|usia|umur|bb|kg)\b/g, " ").replace(/\s+/g, " ").trim();
	if (rest.length >= 3 && (patch || /\bdosis\b/.test(q))) {
		const ds = searchDrugs(rest, allDrugs(hub.plugin)).slice(0, 2);
		for (const d of ds) {
			const pp = patch;
			hits.push({ t: `Hitung dosis ${d.name}${pp?.w ? ` · ${f1(pp.w)} kg` : ` · ${ptShort(PT(hub))}`}`, s: `${d.cls} — langsung ke kalkulator dosis${pp ? " dengan data pasien ini" : " (pasien aktif)"}`, ic: "💊", c: "#7c3aed", go: () => { if (pp) { delete PT(hub).name; delete PT(hub).pid; touch(hub, pp); } calcDrug(hub, d.id); } });
		}
	}
	const pm = Q.match(/^\s*(aktifkan|aktif|pilih)\s+(.+)/i);
	if (pm) { const nq = pm[2].toLowerCase(); for (const c of cppt(hub).patients.filter((x) => x.name.toLowerCase().includes(nq)).slice(0, 3)) hits.push({ t: `Jadikan pasien aktif: ${c.name}`, s: [c.room, c.age].filter(Boolean).join(" · "), ic: "👤", c: "#0d9488", go: () => { setActiveFromCppt(hub, c.id); hub.renderPage(); } }); }
	return hits.length ? ["⚡ Perintah cepat", hits] : null;
}

// ================================================================ data contoh
export const demoIds = (hub: HubView) => cppt(hub).patients.filter((p) => p.demo).map((p) => p.id);
export function seedDemo(hub: HubView) {
	const c = cppt(hub); const N = Date.now(), d = 864e5;
	if (demoIds(hub).length) return;
	const uid = () => "demo" + Math.random().toString(36).slice(2, 9);
	type PD = [string, "L" | "P", string, string, string, string, [string, string][], Record<string, string>, number, string];
	const P: PD[] = [
		["Tn. Budi Santoso", "L", "68 tahun", "Melati", "3", "", [["Pneumonia komunitas", "J18.9"]], { td: "88/56", n: "118", rr: "31", t: "38.9", spo2: "90", gcs: "14", bb: "60" }, N - 3 * 36e5, "Sesak & demam 3 hari, batuk berdahak."],
		["Ny. Sari Wulandari", "P", "45 tahun", "Melati", "5", "Seftriakson", [["DM tipe 2 tidak terkontrol", "E11.6"]], { td: "130/80", n: "88", rr: "18", t: "36.8", spo2: "98", bb: "72", gds: "312" }, N - 1.2 * d, "Lemas, sering haus & berkemih."],
		["Tn. Joko Prasetyo", "L", "55 tahun", "Anggrek", "2", "", [["Sirosis hepatis dekompensata", "K74.6"]], { td: "105/70", n: "96", rr: "20", t: "37.2", spo2: "96", bb: "58" }, N - 2 * d, "Perut membesar, kaki bengkak."],
		["An. Dimas", "L", "4 tahun", "Anak", "1", "", [["Diare akut dehidrasi ringan–sedang", "A09"]], { td: "", n: "124", rr: "28", t: "38.1", spo2: "98", bb: "15" }, N - 5 * 36e5, "BAB cair 6×/hari sejak kemarin, muntah 2×."],
	];
	const ids: string[] = [];
	P.forEach(([name, sex, age, room, bed, al, dx, vit, t, s], i) => {
		const id = uid(); ids.push(id);
		c.patients.push({ id, name, rm: `DM-00${i + 1}`, sex, dob: "", age, addr: "", allergy: al, room, bed, dpjp: "", created: N - (i + 2) * d, admit: new Date(N - (i + 2) * d).toISOString().slice(0, 10), demo: true } as CpptPatient);
		const DX = dx.map(([n, icd]) => ({ name: n, icd }));
		c.notes.push({ id: uid(), pid: id, t: t - d, s: "Masuk rawat. " + s, o: "KU sedang", a: dx[0][0], p: "Terapi awal sesuai PPK", instr: "", vit: {}, dx: DX, by: "" });
		c.notes.push({ id: uid(), pid: id, t, s, o: "KU sedang, kesadaran CM", a: dx[0][0], p: "Lanjutkan terapi, evaluasi klinis & lab", instr: "", vit, dx: DX, by: "" });
	});
	const L = store<{ labs: Record<string, { id: string; t: number; v: Record<string, number> }[]>; pid: string; sel: string[] }>(hub, "labs", () => ({ labs: {}, pid: "", sel: ["hb", "cr", "k"] }));
	L.labs[ids[0]] = [{ id: uid(), t: N - 30 * 36e5, v: { leu: 18.4, cr: 1.5, hb: 12.6 } }, { id: uid(), t: N - 5 * 36e5, v: { leu: 16.2, ur: 64, cr: 1.8, lak: 3.1, hb: 12.1 } }];
	L.labs[ids[1]] = [{ id: uid(), t: N - d, v: { gds: 312, hba1c: 10.2, cr: 0.9, k: 4.1 } }];
	L.labs[ids[2]] = [{ id: uid(), t: N - d, v: { bil: 3.4, alb: 2.6, inr: 1.9, cr: 1.1, na: 131 } }];
	const R = rxs(hub);
	R.hist.unshift({ id: uid(), t: N - 2 * 36e5, pid: ids[0], pname: P[0][0], dx: "Pneumonia komunitas", dxId: "", lines: [{ k: "a", d: "seftriakson", name: "Seftriakson", prep: 0, dose: 2000, unit: "mg", freq: 1, days: 7, meal: "free" }, { k: "b", d: "paracetamol", name: "Paracetamol", prep: 0, dose: 500, unit: "mg", freq: 3, days: 5, meal: "pc" }] as never, pt: {} as never, txt: "R/ Seftriakson inj 2 g No VII\nR/ Paracetamol 500 mg No XV", n: 1, abx: true, inj: true });
	R.hist.unshift({ id: uid(), t: N - d, pid: ids[2], pname: P[2][0], dx: "Sirosis hepatis", dxId: "", lines: [{ k: "a", d: "spironolakton", name: "Spironolakton", prep: 0, dose: 100, unit: "mg", freq: 1, days: 7, meal: "pc" }, { k: "b", d: "propranolol", name: "Propranolol", prep: 0, dose: 10, unit: "mg", freq: 2, days: 7, meal: "pc" }] as never, pt: {} as never, txt: "R/ Spironolakton 100 mg\nR/ Propranolol 10 mg", n: 1, abx: false, inj: false });
	// poli hari ini (antrean) + IGD
	const K = ks(hub); const poli: [string, "L" | "P", string, string][] = [["Ibu Ani Lestari", "P", "32 tahun", "Batuk pilek 3 hari"], ["Bpk. Dodi Kurnia", "L", "51 tahun", "Kontrol hipertensi"], ["Ny. Eka Putri", "P", "27 tahun", "ANC trimester 2"], ["An. Fajar", "L", "6 tahun", "Demam 2 hari"]];
	let qn = Math.max(0, ...K.visits.filter((v) => new Date(v.t).toDateString() === new Date().toDateString()).map((v) => v.q ?? 0));
	poli.forEach(([name, sex, age, cc], i) => {
		const id = uid(); c.patients.push({ id, name, rm: `DM-1${i}`, sex, dob: "", age, addr: "", allergy: "", room: "", bed: "", dpjp: "", created: N, done: true, demo: true } as CpptPatient);
		K.visits.push({ id: uid(), pid: id, unit: "poli", t: N - (40 - i * 9) * 60000, status: "tunggu", cc, vit: [], timers: [], procs: [], log: [], dx: [], q: ++qn, poli: i === 2 ? "kia" : i === 3 ? "anak" : "umum" } as never);
	});
	K.visits.push({ id: uid(), pid: ids[0], unit: "igd", t: N - 3.2 * 36e5, status: "periksa", cc: "Sesak napas & demam", tri: 2, vit: [{ t: N - 3.2 * 36e5, td: "88/56", n: 118, rr: 31, s: 38.9, spo2: 90, gcs: 14 }], timers: [], procs: [], log: [], dx: [{ name: "Pneumonia komunitas", icd: "J18.9" }] } as never);
	hub.plugin.requestSave();
	new Notice("✨ Data contoh dimuat: 4 pasien rawat, 4 antrean poli, 1 pasien IGD. Hapus kapan saja dari menu pasien aktif atau tombol di halaman.");
}
export function clearDemo(hub: HubView) {
	const ids = new Set(demoIds(hub)); if (!ids.size) return;
	const c = cppt(hub);
	c.patients = c.patients.filter((p) => !ids.has(p.id)); c.notes = c.notes.filter((n) => !ids.has(n.pid)); for (const id of ids) { hapusPasienIP(hub, id); hapusPasienA10(hub, id); }
	const L = store<{ labs: Record<string, unknown> }>(hub, "labs", () => ({ labs: {} })); for (const id of ids) delete L.labs[id];
	const R = rxs(hub); R.hist = R.hist.filter((h) => !ids.has(h.pid));
	const K = ks(hub); K.visits = K.visits.filter((v) => !ids.has(v.pid));
	const p = PT(hub); if (p.pid && ids.has(p.pid)) clearActive(hub);
	hub.plugin.requestSave(); new Notice("Data contoh dihapus.");
}
const DEMO_PAGES = new Set<string>(["mpasien", "medcppt", "mbed", "mdasbor", "mlabtren", "mkronis", "mrme", "mqr", "migd", "mpoli", "mantrean", "medjaga", "mlayar", "mgeriatri", "mjiwa"]);
function demoCta(hub: HubView, page: HTMLElement) {
	if (!DEMO_PAGES.has(hub.page)) return;
	const has = demoIds(hub).length > 0;
	if (has) {
		const b = page.createDiv("mp-demo-bar");
		b.createSpan({ text: "✨ Sedang memakai data contoh" });
		const x = b.createEl("button", { text: "Hapus data contoh" }); x.onclick = () => { clearDemo(hub); hub.renderPage(); };
		page.prepend(b); return;
	}
	if (cppt(hub).patients.length > 0) return;
	const card = page.createDiv("mp-demo-cta");
	card.createDiv({ cls: "mp-demo-e", text: "✨" });
	const t = card.createDiv("mp-demo-t"); t.createDiv({ cls: "mp-demo-h", text: "Masih kosong — mau lihat cara kerjanya?" }); t.createDiv({ cls: "mp-demo-s", text: "Muat pasien contoh (rawat inap, IGD, antrean poli, lab & resep) untuk mencoba alur lengkap. Bisa dihapus lagi kapan saja." });
	const b = card.createEl("button", { cls: "mp-demo-go", text: "Muat data contoh" }); b.onclick = () => { seedDemo(hub); hub.renderPage(); };
	page.prepend(card);
}

// ================================================================ kait setelah halaman digambar
export function afterRender(hub: HubView, page: HTMLElement) {
	try { demoCta(hub, page); } catch (e) { console.error(e); }
	try { flowStrip(hub, page); } catch (e) { console.error(e); }
	window.setTimeout(() => { try { fillPill(hub); } catch (e) { console.error(e); } }, 120);
}
