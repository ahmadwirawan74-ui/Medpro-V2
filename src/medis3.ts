/**
 * Bagian Medis v20: Penyakit (SKDI 2019 + materi lengkap), Pemeriksaan Fisik (Macleod), dan Resep lengkap.
 */
import { Notice, TFile } from "obsidian";
import type { HubView } from "./hub-view";
import { DISEASES, Disease, LEVELS, Rx } from "./med-dis";
import { ageText, apls, num } from "./med-engine";
import { parseAgeMonths, rxLine, rxText } from "./med-rx";
import { SKDI_SYS } from "./med-skdi";
import { copyText, disclaimer, list, med, openDrug } from "./medis";
import { play } from "./sound";
import { progressPanel } from "./dz-learn";
import { btn } from "./util";
import { cpptPrefill } from "./med-cppt";
import { rxPdfDoc, savePdf } from "./med-pdf";
import { loadTemplate, renderRxPro } from "./rx-pro";
import { DZ, openDisease } from "./dz/ruang";
import { patoMap } from "./dz-pato";

// ================================================================ util
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const sysOf = (id: string) => SKDI_SYS.find((s) => s.id === id) ?? { id, name: id, icon: "🩺" };
export function lvlBadge(parent: HTMLElement, lvl: string, long = false) {
	const L = LEVELS[lvl] ?? LEVELS["2"];
	const b = parent.createSpan({ cls: "mp-dz-lvl", text: long ? `SKDI ${lvl} · ${L.short}` : `SKDI ${lvl}` });
	b.style.setProperty("--c", L.color);
	b.setAttr("title", L.desc);
	return b;
}

export { openDisease, openDiseaseSys, renderMedDisease } from "./dz/ruang";

/** Yang harus dilakukan dokter umum menurut tingkat kompetensi SKDI. */
export const TODO: Record<string, string[]> = {
		"1": ["Kenali gambaran klinis utama.", "Jelaskan kepada pasien & keluarga, rujuk ke spesialis yang tepat.", "Tindak lanjuti setelah pasien kembali dari rujukan."],
		"2": ["Tegakkan diagnosis klinis dari anamnesis & pemeriksaan fisik.", "Rujuk ke fasilitas yang tepat dengan surat rujukan lengkap.", "Tindak lanjuti setelah rujukan."],
		"3A": ["Diagnosis dengan anamnesis, pemeriksaan fisik & penunjang sederhana.", "Berikan terapi pendahuluan (bukan gawat darurat).", "Rujuk untuk tata laksana lanjutan."],
		"3B": ["Kenali kegawatan dan stabilisasi (ABCDE) segera.", "Berikan terapi pendahuluan untuk menyelamatkan nyawa/mencegah kecacatan.", "Rujuk secepatnya dengan pendampingan bila perlu."],
		"4": ["Diagnosis klinis lengkap termasuk penunjang yang tersedia di FKTP.", "Tata laksana mandiri dan tuntas (farmakologi, nonfarmakologi, edukasi).", "Rujuk hanya bila ada komplikasi atau gagal terapi."],
};

// ================================================================ 3. RESEP
export function rxPanel(hub: HubView, el: HTMLElement, d: Disease) {
	const p = hub.plugin;
	const m = med(p);
	const doc = m.doc!;
	const pa = m.rxPt!;
	if (!d.rx.length) {
		const box = el.createDiv("mp-dz-empty");
		box.createDiv({ cls: "mp-strong", text: `Tingkat ${d.lvl}: tidak ada resep mandiri di layanan primer` });
		box.createDiv({ cls: "mp-small mp-muted", text: d.lvl === "1" || d.lvl === "2" ? "Dokter umum mengenali/mendiagnosis lalu merujuk. Tata laksana definitif dilakukan spesialis — lihat tab Tata laksana untuk terapi awal & persiapan rujukan." : "Tata laksana dilakukan sesuai tab Tata laksana." });
		return;
	}
	if (DZ.rx >= d.rx.length) DZ.rx = 0;
	const pick = el.createDiv("mp-dz-rxpick");
	d.rx.forEach((r, i) => {
		const b = pick.createEl("button", { cls: "mp-dz-rxopt" + (i === DZ.rx ? " is-on" : "") });
		b.createDiv({ cls: "mp-strong", text: r.label });
		b.createDiv({ cls: "mp-small mp-muted", text: r.who === "anak" ? "🧒 Anak" : "🧑 Dewasa" });
		b.onclick = () => { DZ.rx = i; hub.renderPage(); };
	});
	const rx = d.rx[DZ.rx];
	const hasKg = rx.items.some((i) => i.kg);
	if (pa.preg === undefined) pa.preg = false;
	// pasien
	const form = el.createDiv("mp-dz-rxform");
	const f = (label: string, val: string, on: (v: string) => void, ph = "", type = "text") => {
		const w = form.createDiv("mp-md-field");
		w.createEl("label", { text: label });
		const i = w.createEl("input", { type, cls: "mp-md-in", attr: { placeholder: ph } });
		i.value = val;
		i.oninput = () => { on(i.value); p.requestSave(); redraw(); };
		return i;
	};
	f("Nama pasien (Pro)", pa.name, (v) => (pa.name = v), "Tn./Ny./An. …");
	f("Umur", pa.age, (v) => (pa.age = v), rx.who === "anak" ? "4 tahun" : "35 tahun");
	f("BB (kg)", pa.w, (v) => (pa.w = v), hasKg ? "kosong = perkiraan dari usia" : "opsional", "number");
	f("Alamat", pa.addr, (v) => (pa.addr = v), "opsional");
	const pg = form.createEl("label", { cls: "mp-md-check" });
	const pgi = pg.createEl("input", { type: "checkbox" });
	pgi.checked = !!pa.preg;
	pg.append(" Hamil");
	pgi.onchange = () => { pa.preg = pgi.checked; p.requestSave(); redraw(); };
	const det = el.createEl("details", { cls: "mp-md-det" });
	det.createEl("summary", { text: `🧑‍⚕️ Identitas dokter (kop resep)${doc.name ? `: ${doc.name}` : ""}` });
	const df = det.createDiv("mp-dz-rxform");
	const g = (label: string, k: keyof typeof doc, ph: string) => { const w = df.createDiv("mp-md-field"); w.createEl("label", { text: label }); const i = w.createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: ph } }); i.value = doc[k]; i.oninput = () => { doc[k] = i.value; p.requestSave(); redraw(); }; };
	g("Nama dokter", "name", "dr. Nama Anda"); g("No. SIP", "sip", "SIP …"); g("Alamat praktik", "addr", "Jl. …"); g("Kota", "city", "Makassar"); g("Telepon", "phone", "08…");
	const out = el.createDiv("mp-dz-rxout");
	const redraw = () => {
		out.empty();
		const wIn = parseFloat(pa.w.replace(",", "."));
		const am0 = parseAgeMonths(pa.age, rx.who);
		const ageM = am0 ?? (rx.who === "anak" ? 48 : 360);
		const type: "anak" | "dewasa" = am0 !== null ? (ageM < 216 ? "anak" : "dewasa") : rx.who;
		const est = type === "anak" ? apls(ageM) : NaN;
		const wAuto = !(wIn > 0) && type === "anak" && isFinite(est);
		const w = wIn > 0 ? wIn : wAuto ? Math.round(est * 10) / 10 : 0;
		const pt = { ...m.pt, type, w, ageY: Math.floor(ageM / 12), ageM: ageM % 12, preg: !!pa.preg, wAuto };
		const lines = rx.items.map((it) => rxLine(it, pt));
		const warnBox = (t: string, act?: [string, () => void]) => { const x = out.createDiv({ cls: "mp-md-warnline", text: t }); if (act) { const b = x.createEl("a", { text: ` ${act[0]}`, href: "#" }); b.onclick = (e) => { e.preventDefault(); act[1](); }; } };
		const other = (who: "anak" | "dewasa") => d.rx.findIndex((r) => r.who === who);
		if (am0 === null && hasKg) warnBox(`Isi umur pasien (mis. "3 tahun", "8 bulan"). Sementara dihitung untuk ${rx.who === "anak" ? "anak 4 tahun" : "dewasa"}.`);
		if (rx.who === "dewasa" && type === "anak" && ageM < 144) { const j = other("anak"); warnBox(`Resep ini untuk dewasa, pasien berusia ${ageText(ageM)}.`, j >= 0 ? ["Pakai resep anak →", () => { DZ.rx = j; hub.renderPage(); }] : undefined); }
		if (rx.who === "anak" && type === "dewasa") { const j = other("dewasa"); warnBox(`Resep ini untuk anak, pasien berusia ${ageText(ageM)}.`, j >= 0 ? ["Pakai resep dewasa →", () => { DZ.rx = j; hub.renderPage(); }] : undefined); }
		if (wAuto && hasKg) out.createDiv({ cls: "mp-md-wnote", text: `⚖️ BB belum diisi — dipakai perkiraan dari usia (APLS): ${num(w)} kg. Timbang pasien untuk dosis yang tepat.` });
		if (wIn > 0 && type === "anak" && isFinite(est) && (wIn > est * 1.8 || wIn < est * 0.55)) warnBox(`BB ${num(wIn)} kg jauh dari perkiraan usia ${ageText(ageM)} (± ${num(Math.round(est))} kg). Cek ulang BB/usia; bila benar (gizi kurang/obesitas), dosis per kg tetap dipakai dengan batas maksimal.`);
		const paper = out.createDiv("mp-dz-paper");
		const kop = paper.createDiv("mp-dz-kop");
		kop.createDiv({ cls: "mp-dz-kop-n", text: doc.name ? (doc.name.toLowerCase().startsWith("dr") ? doc.name : `dr. ${doc.name}`) : "dr. ……………………" });
		kop.createDiv({ cls: "mp-small", text: `SIP: ${doc.sip || "……………………"}` });
		if (doc.addr || doc.phone) kop.createDiv({ cls: "mp-small", text: [doc.addr, doc.phone ? `Telp. ${doc.phone}` : ""].filter(Boolean).join(" · ") });
		paper.createDiv({ cls: "mp-dz-date", text: `${doc.city || "…………"}, ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` });
		for (const l of lines) {
			const r = paper.createDiv("mp-dz-r");
			const rl = r.createDiv("mp-dz-rl");
			rl.createSpan({ cls: "mp-dz-rsym", text: "R/" });
			const txt = rl.createDiv("mp-grow");
			for (const [i, ln] of l.r.split("\n").entries()) txt.createDiv({ cls: i ? "mp-dz-rsub" : "mp-dz-rmain", text: ln.trim() });
			txt.createDiv({ cls: "mp-dz-sig", text: l.s });
			if (l.auto && l.note) txt.createDiv({ cls: "mp-dz-auto", text: `⚖️ dihitung: ${l.note}` });
			if (l.warn) txt.createDiv({ cls: "mp-dz-auto is-warn", text: `⚠️ ${l.warn}` });
			r.createDiv({ cls: "mp-dz-paraf", text: "∫" });
			if (l.d) { const a = txt.createEl("a", { cls: "mp-small", text: "lihat obat ↗", href: "#" }); a.onclick = (e) => { e.preventDefault(); openDrug(hub, l.d!.id); }; }
		}
		const pro = paper.createDiv("mp-dz-pro");
		pro.createDiv({ text: `Pro : ${pa.name || "……………………"}` });
		pro.createDiv({ text: `Umur : ${pa.age || "……"}${pa.w ? `   BB: ${pa.w} kg` : wAuto && hasKg ? `   BB: ± ${num(w)} kg (perkiraan)` : ""}` });
		pro.createDiv({ text: `Alamat : ${pa.addr || "……………………"}` });
		if (rx.note) out.createDiv({ cls: "mp-dz-rxnote", text: `📝 ${rx.note}` });
		const act = out.createDiv("mp-dz-links");
		const txt = rxText(rx, lines, doc, pa);
		btn(act, { text: "Edit di Tulis resep", icon: "pen-line", cls: "mp-btn-primary", onClick: () => loadTemplate(hub, d, DZ.rx) });
		btn(act, { text: "Salin resep", icon: "copy", onClick: () => copyText(txt, "Resep disalin") });
		btn(act, { text: "Ekspor PDF", icon: "file-down", cls: "mp-dz-rxpdf", onClick: () => void savePdf(p, rxPdfDoc({ doc, pa, lines, title: rx.label, dx: d.name, note: rx.note, wText: pa.w ? `${pa.w} kg` : wAuto && hasKg ? `± ${num(w)} kg (perkiraan)` : "" }), "Medis/Resep", `Resep ${pa.name || d.name}`) });
		btn(act, { text: "Simpan ke catatan", icon: "file-plus", onClick: () => void saveRx(hub, d, rx, txt) });
		btn(act, { text: "Pakai di CPPT", icon: "clipboard-plus", onClick: () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }], p: [`${rx.label}:`, ...lines.map((l) => `- R/ ${l.r.replace(/\n/g, " ")} — ${l.s}`)].join("\n") }) });
		btn(act, { text: "Cek interaksi", icon: "zap", onClick: () => { m.inter = [...new Set(lines.map((l) => l.d?.id).filter((v): v is string => !!v))]; p.requestSave(); hub.navigate("medinter"); } });
		const legend = out.createEl("details", { cls: "mp-md-det" });
		legend.createEl("summary", { text: "📖 Singkatan resep" });
		list(legend, ["R/ = recipe (ambillah) · No. = jumlah (angka Romawi) · fl. = botol · m.f. pulv. dtd = buatlah puyer, berikan sebanyak", "S = signa (tandai/aturan pakai) · dd = de die (sehari) · cth = sendok teh 5 mL · C = sendok makan 15 mL · gtt = tetes", "a.c. = sebelum makan · p.c. = sesudah makan · p.r.n. = bila perlu · h.s. = sebelum tidur · mane = pagi · u.e. = pemakaian luar · imm = diberikan oleh dokter", "OD/OS/ODS = mata kanan/kiri/kedua · applic. = oleskan · ∫ = paraf dokter di akhir tiap R/"]);
	};
	redraw();
}

async function saveRx(hub: HubView, d: Disease, rx: Rx, txt: string) {
	const p = hub.plugin;
	const now = new Date();
	const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
	const path = `Medis/Resep/${stamp} ${d.name.replace(/[\\/:*?"<>|#^[\]()]/g, "").slice(0, 60)}.md`;
	const md = [`## ${rx.label}`, "", "```text", txt, "```", ""].join("\n");
	const f = await p.appendToNote(path, md);
	if (f) { new Notice(`💾 Resep disimpan di ${path}`); play("chime"); }
}

export async function diseaseCards(hub: HubView, d: Disease) {
	const p = hub.plugin;
	const path = `Medis/Penyakit/${d.name.replace(/[\\/:*?"<>|#^[\]()]/g, "").replace(/\s+/g, " ").trim()}.md`;
	if (p.app.vault.getAbstractFileByPath(path) instanceof TFile) { new Notice("Catatan sudah ada. Membukanya…"); void p.openAt(path, 0); return; }
	const c = (s: string) => s.replace(/::/g, ":").replace(/\{\{|\}\}/g, "");
	const blk = (q: string, items?: string[]) => (items?.length ? [`${q}`, "?", ...items.map((x) => `- ${c(x)}`), ""] : []);
	const L = [`> Dibuat dari bagian Medis · SKDI ${d.lvl} · ${(d.src[0] ?? "").replace(/::/g, ":")}`, "", `# ${d.name}`, "", `Definisi ${d.name} :: ${c(d.def)}`, `Tingkat kemampuan SKDI ${d.name} :: ${d.lvl} — ${LEVELS[d.lvl]?.short ?? ""}`, ""];
	L.push(...blk(`Etiologi & faktor risiko ${d.name}`, d.etio), ...blk(`Klasifikasi ${d.name}`, d.klas), ...blk(`Patofisiologi ${d.name}`, patoMap(d).m), ...blk(`Gambaran klinis ${d.name}`, d.klinis));
	L.push(...blk(`Kriteria diagnosis ${d.name}`, d.dx), ...blk(`Temuan pemeriksaan fisik ${d.name}`, d.pf), ...blk(`Diagnosis banding ${d.name}`, d.ddx));
	L.push(...blk(`Terapi farmakologi ${d.name}`, d.farm), ...blk(`Terapi nonfarmakologi ${d.name}`, d.non), ...blk(`Edukasi ${d.name}`, d.edu), ...blk(`Komplikasi ${d.name}`, d.komp), ...blk(`Kriteria rujukan ${d.name}`, d.rujuk));
	for (const r of d.rx) L.push(`Resep ${d.name} — ${c(r.label)}`, "?", ...r.items.map((i) => `- R/ ${c(i.r)} — ${c(i.s)}`), "");
	const f = await p.appendToNote(path, L.join("\n"));
	if (f) { new Notice(`🃏 Flashcard ${d.name} dibuat di ${path}`); play("chime"); void p.openAt(f.path, 0); }
}

// ================================================================ 4. PEMERIKSAAN FISIK — alur per sistem (Macleod); halaman utama ada di med-pfui.ts
// ================================================================ 5. HALAMAN RESEP (pilih penyakit)
export function renderMedRx(hub: HubView, el: HTMLElement) { renderRxPro(hub, el, (w) => rxDiseaseList(hub, w)); }
function rxDiseaseList(hub: HubView, el: HTMLElement) {
	const head = el.createDiv("mp-dz-head");
	head.createEl("h2", { text: "📝 Resep berdasarkan penyakit" });
	head.createDiv({ cls: "mp-small mp-muted", text: "Pilih penyakit → pilih regimen → isi data pasien. Dosis anak dihitung otomatis dari BB." });
	const box = el.createDiv("mp-md-search");
	box.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari penyakit…" } });
	progressPanel(hub, el, (sys) => { DZ.sys = DZ.sys === sys ? "" : sys; hub.renderPage(); }, DZ.sys);
	const listEl = el.createDiv("mp-dz-list");
	const draw = () => {
		listEl.empty();
		const q = norm(inp.value);
		for (const d of DISEASES.filter((x) => !q || norm(x.name + " " + (x.en ?? "")).includes(q))) {
			const row = listEl.createEl("button", { cls: "mp-dz-row" });
			row.createSpan({ cls: "mp-dz-row-ic", text: sysOf(d.sys).icon });
			const t = row.createDiv("mp-grow");
			t.createDiv({ cls: "mp-dz-row-t", text: d.name });
			t.createDiv({ cls: "mp-dz-row-s", text: d.rx.map((r) => r.label).join(" · ") });
			lvlBadge(row, d.lvl);
			row.onclick = () => { DZ.rx = 0; openDisease(hub, d.id, "rx"); };
		}
	};
	inp.oninput = draw;
	draw();
	disclaimer(el);
}
