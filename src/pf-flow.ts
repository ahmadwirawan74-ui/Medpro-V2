/**
 * MedPro 2.2 — Alur materi pemeriksaan fisik yang terstruktur:
 * Persiapan alat → Persiapan & posisi pasien → Inspeksi → Palpasi → Perkusi → Auskultasi → manuver khusus →
 * Normal vs patologis → Interpretasi & red flags → Dokumentasi. (Abdomen: Inspeksi → Auskultasi → Perkusi → Palpasi.)
 * Langkah diklasifikasikan otomatis dari materi SKDI; centang latihan memakai penyimpanan yang sama dengan tab Langkah.
 */
import type { HubView } from "./hub-view";
import type { PfMat } from "./med-pf-skdi";
import { PREP } from "./med-pf";
import { copyText, med } from "./medis";
import { dokumentasiKeCppt } from "./pf/jelajah";
import { openAnatMode } from "./med-anat";
import { play } from "./sound";

type Ph = "inspeksi" | "palpasi" | "perkusi" | "auskultasi" | "khusus";
const PH: Record<Ph, [string, string, string]> = {
	inspeksi: ["👁️", "Inspeksi", "Lihat: bentuk, warna, simetri, gerakan"], palpasi: ["✋", "Palpasi", "Raba: nyeri, massa, konsistensi, getaran"],
	perkusi: ["🥁", "Perkusi", "Ketuk: sonor, redup, timpani, pekak"], auskultasi: ["🩺", "Auskultasi", "Dengar: bunyi napas, jantung, usus, bruit"],
	khusus: ["🧪", "Langkah & manuver khusus", "Uji spesifik, pengukuran, interpretasi"],
};
const RX: [Ph, RegExp][] = [["auskultasi", /auskultasi|dengar|stetoskop|bising|bunyi (jantung|napas|usus)|bruit/i], ["perkusi", /perkusi|ketuk(?!an refleks)|batas paru|batas jantung|shifting|redup|timpani/i],
	["palpasi", /palpasi|raba|tekan|pijat|bimanual|ballotement|nyeri tekan|fremitus|iktus/i], ["inspeksi", /inspeksi|amati|lihat|observasi|perhatikan bentuk/i]];
const phaseOf = (t: string, d: string): Ph => { const s = `${t} ${d}`; const tt = t.toLowerCase(); for (const [p, r] of RX) if (r.test(tt)) return p; for (const [p, r] of RX) if (r.test(s.slice(0, 80))) return p; return "khusus"; };
const RED = /segera|darurat|kegawat|rujuk|syok|herniasi|mengancam|emergen|stroke|tamponade|ruptur|gagal napas|bedah|sepsis|perdarahan|peritonitis|meningitis|torsio|iskemi|infark|kompartemen|eklamsia/i;
const POS = /posisi|berbaring|duduk|terlentang|supin|miring|berdiri|lithotomi|fowler|knee-chest|jongkok/i;

export function pfFlowTab(hub: HubView, body: HTMLElement, x: PfMat) {
	const m = med(hub.plugin); const key = `pfm:${x.id}`;
	const done = new Set((m.notes[key] ?? "").split(",").filter(Boolean));
	const order: Ph[] = x.g === "abdomen" ? ["inspeksi", "auskultasi", "perkusi", "palpasi", "khusus"] : ["inspeksi", "palpasi", "perkusi", "auskultasi", "khusus"];
	let last: Ph = "khusus";
	const steps = x.steps.map(([t, d], i) => { let ph = phaseOf(t, d); if (ph === "khusus" && last !== "khusus" && !/uji|tes |test|manuver|refleks|ukur|hitung|skor|interpret/i.test(t)) ph = last; last = ph; return { t, d, i, ph }; });
	const used = order.filter((p) => steps.some((s) => s.ph === p));
	const prepAll = [...PREP, ...x.prep];
	const pos = prepAll.filter((p) => POS.test(p));
	const red = x.abn.filter(([, mn]) => RED.test(mn));

	// alur tahap
	const rail = body.createDiv("mp-pff-rail");
	const stages: [string, string, string][] = [["🧰", "Alat", "alat"], ["🛏️", "Pasien & posisi", "pasien"], ...used.map((p) => [PH[p][0], PH[p][1], p] as [string, string, string]), ["⚖️", "Normal vs patologis", "banding"], ["🚩", "Interpretasi", "interp"], ["📝", "Dokumentasi", "doc"]];
	stages.forEach(([ic, l, id], i) => { const b = rail.createEl("button", { cls: "mp-pff-st" }); b.createSpan({ cls: "mp-pff-sn", text: String(i + 1) }); b.createSpan({ text: `${ic} ${l}` }); b.onclick = () => body.querySelector(`#pff-${x.id}-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); });
	const sec = (id: string, ic: string, title: string, sub = "", tone = "") => { const s = body.createDiv("mp-pff-sec " + tone); s.id = `pff-${x.id}-${id}`; const h = s.createDiv("mp-pff-h"); h.createSpan({ cls: "mp-pff-ic", text: ic }); const t = h.createDiv(); t.createDiv({ cls: "mp-pff-t", text: title }); if (sub) t.createDiv({ cls: "mp-pff-sub", text: sub }); return s; };
	const ul = (host: HTMLElement, items: string[]) => { const u = host.createEl("ul", { cls: "mp-pff-ul" }); for (const t of items) u.createEl("li", { text: t }); };

	const goal = body.createDiv("mp-pff-goal"); goal.createSpan({ cls: "mp-strong", text: "🎯 Tujuan: " }); goal.createSpan({ text: x.goal });
	const s1 = sec("alat", "🧰", "1. Persiapan alat"); ul(s1, x.tools.length ? x.tools : ["Tangan pemeriksa (tanpa alat khusus)"]);
	const s2 = sec("pasien", "🛏️", "2. Persiapan & posisi pasien");
	if (pos.length) { const pb = s2.createDiv("mp-pff-pos"); pb.createSpan({ cls: "mp-strong", text: "Posisi: " }); pb.createSpan({ text: pos.join(" · ") }); }
	ul(s2, prepAll.filter((p) => !pos.includes(p)));
	let n = 3;
	const progress = body.createDiv("mp-pff-prog"); const bar = progress.createDiv("mp-pff-bar"); const fill = bar.createDiv("mp-pff-fill"); const lab = progress.createSpan({ cls: "mp-small mp-strong" });
	const upd = () => { const k = x.steps.filter((_, i) => done.has(String(i))).length; fill.style.width = `${(k * 100) / x.steps.length}%`; lab.setText(`Latihan langkah: ${k}/${x.steps.length}`); if (k === x.steps.length && !m.pfDone?.[x.id]) { (m.pfDone ??= {})[x.id] = Date.now(); play("chime"); } };
	s2.after(progress);
	for (const p of used) {
		const [ic, l, sub] = PH[p];
		const s = sec(p, ic, `${n++}. ${l}`, sub, "is-" + p);
		const ol = s.createDiv("mp-pff-steps");
		for (const st of steps.filter((y) => y.ph === p)) {
			const row = ol.createEl("label", { cls: "mp-pff-step" + (done.has(String(st.i)) ? " is-done" : "") });
			const cb = row.createEl("input", { type: "checkbox" }); cb.checked = done.has(String(st.i));
			const tx = row.createDiv("mp-pff-stx"); tx.createDiv({ cls: "mp-strong", text: st.t }); if (st.d) tx.createDiv({ cls: "mp-pff-how", text: st.d });
			cb.onchange = () => { if (cb.checked) done.add(String(st.i)); else done.delete(String(st.i)); row.toggleClass("is-done", cb.checked); m.notes[key] = [...done].join(","); hub.plugin.requestSave(); upd(); };
		}
		if (p === "auskultasi" && (x.g === "kardio" || x.g === "respirasi")) { const b = s.createEl("button", { cls: "mp-pff-link", text: "🫀 Lihat titik auskultasi di model 3D" }); b.onclick = () => openAnatMode(hub, "ausk"); }
	}
	upd();
	const sb = sec("banding", "⚖️", `${n++}. Normal vs patologis`);
	const tb = sb.createEl("table", { cls: "mp-pff-tab" });
	const hr = tb.createEl("tr"); hr.createEl("th", { text: "✅ Normal" }); hr.createEl("th", { text: "⚠️ Temuan patologis" }); hr.createEl("th", { text: "Makna klinis" });
	const rows = Math.max(x.normal.length, x.abn.length);
	for (let i = 0; i < rows; i++) { const tr = tb.createEl("tr"); tr.createEl("td", { text: x.normal[i] ?? "" }); const a = x.abn[i]; const td = tr.createEl("td", { text: a?.[0] ?? "" }); const tm = tr.createEl("td", { text: a?.[1] ?? "" }); if (a && RED.test(a[1])) { td.addClass("is-red"); tm.addClass("is-red"); } }
	const si = sec("interp", "🚩", `${n++}. Interpretasi klinis & red flags`, "", red.length ? "is-red" : "");
	if (red.length) { const g = si.createDiv("mp-pff-reds"); for (const [a, b] of red) { const c = g.createDiv("mp-pff-red"); c.createDiv({ cls: "mp-strong", text: "🚩 " + a }); c.createDiv({ text: b }); } }
	else si.createDiv({ cls: "mp-pff-how", text: "Tidak ada temuan kegawatan khusus pada materi ini — interpretasikan bersama anamnesis & tanda vital." });
	if (x.key.length) { si.createDiv({ cls: "mp-pff-sub mp-strong", text: "⭐ Poin kritis (penilaian OSCE)" }); ul(si, x.key); }
	if (x.tips.length) { si.createDiv({ cls: "mp-pff-sub mp-strong", text: "💡 Tips klinis" }); ul(si, x.tips); }
	const sd = sec("doc", "📝", `${n++}. Dokumentasi`);
	sd.createEl("pre", { cls: "mp-pff-doc", text: x.doc });
	const r = sd.createDiv("mp-pff-row");
	const c1 = r.createEl("button", { cls: "mp-pff-link", text: "Salin contoh" }); c1.onclick = () => copyText(x.doc, "Dokumentasi disalin");
	const c2 = r.createEl("button", { cls: "mp-pff-link", text: "Catat ke CPPT" }); c2.onclick = () => dokumentasiKeCppt(hub, x.name, x.doc, true);
}
