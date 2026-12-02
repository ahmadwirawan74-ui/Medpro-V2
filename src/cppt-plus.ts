/**
 * MedPro 3.1 — Tambahan CPPT:
 * - Foto hasil lab → OCR luring → tabel nilai (bisa dikoreksi) → masuk grafik lab serial dengan tanda abnormal.
 * - Papan visite per ruangan/bed (kartu: masalah utama, DPJP, hari rawat, TTV abnormal, tugas terbuka).
 * - Statistik kasus (per diagnosis, sistem & tingkat SKDI, lama rawat, kompetensi terpenuhi) untuk laporan stase.
 * - To-do per pasien dengan jam & pengingat (memakai Tugas jaga), jadwal kontrol & tindak lanjut.
 */
import { App, Modal, Notice, Platform, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import type { CpptNote, CpptPatient, CpptState } from "./med-cppt";
import { jaga, JagaTask } from "./med-jaga";
import { addLabEntry, flag, LABP } from "./f-labtren";
import { DISEASES, LEVELS } from "./med-dis";
import { SKDI_SYS } from "./med-skdi";
import { ocrImage, parseLabText, LabRead } from "./ocr";
import { copyText } from "./medis";
import { play } from "./sound";
import { addLogEntry } from "./f-logbook";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const DAY = 864e5;
export const isoD = (t: number | Date = new Date()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const hm = (t: number) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
const dmy = (t: number | string) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

/** Tanggal masuk (admit) → hari rawat ke-n (hari masuk = hari ke-1). */
export function losDays(pt: CpptPatient, end = Date.now()): number {
	const a = pt.admit ? new Date(pt.admit + "T00:00").getTime() : pt.created;
	const e = pt.done ? (pt.doneAt ?? end) : end;
	const d0 = new Date(a); d0.setHours(0, 0, 0, 0); const d1 = new Date(e); d1.setHours(0, 0, 0, 0);
	return Math.max(1, Math.round((d1.getTime() - d0.getTime()) / DAY) + 1);
}

// ================================================================ OCR hasil lab
export function openLabOcr(hub: HubView, pid: string, done?: () => void) { new LabOcrModal(hub.app, hub, pid, done).open(); }

class LabOcrModal extends Modal {
	rows: (LabRead & { on: boolean })[] = [];
	t = Date.now();
	text = "";
	constructor(app: App, private hub: HubView, private pid: string, private done?: () => void) { super(app); }
	onOpen() { this.modalEl.addClass("mp-ocr-modal"); this.titleEl.setText("📷 Foto hasil lab → tabel"); this.pick(); }
	onClose() { this.contentEl.empty(); }
	private pick() {
		const el = this.contentEl; el.empty(); el.addClass("mp", "mp-ocr");
		el.createDiv({ cls: "mp-ocr-lead", text: "Potret lembar hasil laboratorium (tegak lurus, terang, tidak miring). Teks dibaca di perangkat ini — tanpa internet, foto tidak diunggah." });
		const g = el.createDiv("mp-ocr-pick");
		const mk = (icon: string, title: string, sub: string, on: () => void) => { const b = g.createEl("button", { cls: "mp-ocr-src" }); setIcon(b.createSpan("mp-ocr-src-ic"), icon); const t = b.createDiv(); t.createDiv({ cls: "mp-strong", text: title }); t.createDiv({ cls: "mp-small mp-muted", text: sub }); b.onclick = on; };
		const file = (cap: boolean) => { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; if (cap) i.setAttribute("capture", "environment"); i.onchange = () => { const f = i.files?.[0]; if (f) void this.run(f); }; i.click(); };
		if (Platform.isMobile) mk("camera", "Kamera", "Ambil foto sekarang", () => file(true));
		mk("image", Platform.isMobile ? "Galeri / file" : "Pilih gambar", "JPG/PNG hasil lab", () => file(false));
		mk("clipboard-paste", "Tempel teks", "Dari Google Lens, Live Text, atau PDF", () => this.paste());
	}
	private paste() {
		const el = this.contentEl; el.empty();
		el.createDiv({ cls: "mp-small mp-muted", text: "Tempel teks hasil lab (satu pemeriksaan per baris lebih baik):" });
		const ta = el.createEl("textarea", { cls: "mp-ocr-ta", attr: { rows: "10", placeholder: "Hemoglobin 10,2 g/dL\nLeukosit 13.400 /µL\nTrombosit 87.000 /µL\nKreatinin 1,6 mg/dL" } });
		const r = el.createDiv("mp-ocr-acts");
		const b = r.createEl("button", { cls: "mp-btn mp-btn-primary", text: "Baca nilai" }); b.onclick = () => { this.text = ta.value; this.review(); };
		const k = r.createEl("button", { cls: "mp-btn mp-btn-ghost", text: "Kembali" }); k.onclick = () => this.pick();
		window.setTimeout(() => ta.focus(), 30);
	}
	private async run(f: File) {
		const el = this.contentEl; el.empty();
		const prev = el.createEl("img", { cls: "mp-ocr-prev" }); const u = URL.createObjectURL(f); prev.src = u;
		const st = el.createDiv({ cls: "mp-ocr-st", text: "Menyiapkan…" });
		const bar = el.createDiv("mp-ocr-bar").createDiv();
		try {
			this.text = await ocrImage(f, (p, s) => { bar.style.width = `${Math.round(p * 100)}%`; st.setText(s); });
			this.review();
		} catch (e) {
			console.error(e); st.setText("OCR gagal: " + (e as Error).message);
			const r = el.createDiv("mp-ocr-acts"); const b = r.createEl("button", { cls: "mp-btn", text: "Tempel teks saja" }); b.onclick = () => this.paste();
		} finally { URL.revokeObjectURL(u); }
	}
	private review() {
		const el = this.contentEl; el.empty();
		const sex = this.hub.plugin.data.med ? ((this.hub.plugin.data.med as unknown as { cppt?: CpptState }).cppt?.patients.find((x) => x.id === this.pid)?.sex ?? "") : "";
		const got = parseLabText(this.text);
		this.rows = got.map((r) => ({ ...r, on: true }));
		const head = el.createDiv("mp-ocr-row is-meta");
		head.createSpan({ cls: "mp-small mp-muted", text: "Waktu pengambilan sampel" });
		const dt = head.createEl("input", { type: "datetime-local", cls: "mp-md-in" });
		const d = new Date(this.t); dt.value = `${isoD(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
		dt.onchange = () => { const v = new Date(dt.value).getTime(); if (isFinite(v)) this.t = v; };
		if (!got.length) el.createDiv({ cls: "mp-ocr-empty", text: "Tidak ada nilai lab yang dikenali. Coba foto lebih dekat/terang, atau tambahkan baris manual di bawah." });
		const tb = el.createDiv("mp-ocr-table");
		const draw = () => {
			tb.empty();
			for (const r of this.rows) {
				const p = LABP.find((x) => x.k === r.k)!;
				const row = tb.createDiv("mp-ocr-row" + (r.on ? "" : " is-off"));
				const cb = row.createEl("input", { type: "checkbox" }); cb.checked = r.on; cb.onchange = () => { r.on = cb.checked; row.toggleClass("is-off", !r.on); };
				const n = row.createDiv("mp-ocr-n"); n.createDiv({ cls: "mp-strong", text: p.l }); n.createDiv({ cls: "mp-ocr-raw", text: r.raw });
				const vi = row.createEl("input", { type: "text", cls: "mp-md-in mp-ocr-v", attr: { inputmode: "decimal" } }); vi.value = String(r.v).replace(".", ",");
				row.createSpan({ cls: "mp-ocr-u", text: p.u });
				const fl = row.createSpan("mp-ocr-flag");
				const upd = () => { const v = Number(vi.value.replace(",", ".")); if (isFinite(v)) r.v = v; const f = flag(p, r.v, sex); fl.setText(f === "H" ? "▲ tinggi" : f === "L" ? "▼ rendah" : "normal"); fl.className = "mp-ocr-flag" + (f ? " is-ab" : ""); };
				vi.oninput = upd; upd();
				if (r.conf === "cek") row.createSpan({ cls: "mp-ocr-chk", text: "cek", attr: { title: "Satuan dikonversi atau angka meragukan — periksa kembali" } });
			}
		};
		draw();
		const add = el.createDiv("mp-ocr-add");
		const sel = add.createEl("select", { cls: "dropdown" }); sel.createEl("option", { text: "+ Tambah pemeriksaan…", value: "" });
		for (const p of LABP) sel.createEl("option", { text: `${p.l} (${p.u || "—"})`, value: p.k });
		sel.onchange = () => { const k = sel.value; sel.value = ""; if (!k || this.rows.some((x) => x.k === k)) return; this.rows.push({ k, v: NaN, raw: "ditambah manual", unit: "", conf: "ok", on: true }); draw(); (tb.lastElementChild?.querySelector(".mp-ocr-v") as HTMLInputElement | null)?.focus(); };
		if (this.text.trim()) { const det = el.createEl("details", { cls: "mp-ocr-txt" }); det.createEl("summary", { text: "Lihat teks hasil OCR" }); det.createEl("pre", { text: this.text }); }
		const r = el.createDiv("mp-ocr-acts");
		const s = r.createEl("button", { cls: "mp-btn mp-btn-primary", text: "Simpan ke grafik lab" });
		s.onclick = () => {
			const v: Record<string, number> = {};
			for (const x of this.rows) if (x.on && isFinite(x.v)) v[x.k] = x.v;
			if (!Object.keys(v).length) { new Notice("Belum ada nilai yang dipilih"); return; }
			addLabEntry(this.hub, this.pid, this.t, v); play("correct");
			const ab = Object.entries(v).filter(([k, val]) => flag(LABP.find((p) => p.k === k)!, val, sex)).length;
			new Notice(`🧪 ${Object.keys(v).length} hasil lab disimpan${ab ? ` · ${ab} abnormal` : ""}`);
			this.close(); this.done?.();
		};
		const b = r.createEl("button", { cls: "mp-btn mp-btn-ghost", text: "Ulangi" }); b.onclick = () => this.pick();
	}
}

// ================================================================ to-do per pasien
export function patientTodos(hub: HubView, el: HTMLElement, pt: CpptPatient, redraw: () => void) {
	const j = jaga(hub.plugin);
	const box = el.createDiv("mp-cpx-todo");
	const h = box.createDiv("mp-cpx-h"); h.createSpan({ text: "✅ To-do pasien" });
	const open = j.tasks.filter((t) => t.pid === pt.id && !t.done).sort((a, b) => (a.due ?? 9e15) - (b.due ?? 9e15));
	const doneN = j.tasks.filter((t) => t.pid === pt.id && t.done).length;
	h.createSpan({ cls: "mp-cpx-n", text: `${open.length} terbuka${doneN ? ` · ${doneN} selesai` : ""}` });
	const now = Date.now();
	for (const t of open) {
		const r = box.createDiv("mp-cpx-trow" + (t.due && t.due < now ? " is-late" : "") + (t.pri === "tinggi" ? " is-pri" : ""));
		const cb = r.createEl("input", { type: "checkbox", cls: "mp-cpx-cb" });
		cb.onchange = () => { t.done = true; t.doneAt = Date.now(); hub.plugin.requestSave(); play("correct"); r.addClass("is-done"); window.setTimeout(redraw, 220); };
		const tx = r.createDiv("mp-grow"); tx.createDiv({ cls: "mp-cpx-tt", text: t.text });
		if (t.due) tx.createDiv({ cls: "mp-cpx-due", text: `🕑 ${hm(t.due)}${isoD(t.due) !== isoD() ? ` · ${dmy(t.due)}` : ""}${t.due < now ? " · terlambat" : ""}` });
		const sn = r.createEl("button", { cls: "mp-cpx-ib", attr: { title: "Tunda 30 menit", "aria-label": "Tunda 30 menit" } }); setIcon(sn, "alarm-clock-plus");
		sn.onclick = () => { t.due = Math.max(Date.now(), t.due ?? Date.now()) + 30 * 60e3; t.notified = false; hub.plugin.requestSave(); redraw(); };
		const del = r.createEl("button", { cls: "mp-cpx-ib", attr: { title: "Hapus", "aria-label": "Hapus" } }); setIcon(del, "x");
		del.onclick = () => { j.tasks = j.tasks.filter((x) => x.id !== t.id); hub.plugin.requestSave(); redraw(); };
	}
	const f = box.createDiv("mp-cpx-add");
	const inp = f.createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: "Tambah to-do… (cek lab sore, konsul jantung, foto ulang)" } });
	const tm = f.createEl("input", { type: "time", cls: "mp-md-in mp-cpx-time", attr: { "aria-label": "Jam pengingat" } });
	const go = () => {
		const text = inp.value.trim(); if (!text) { inp.focus(); return; }
		let due: number | undefined;
		if (tm.value) { const [hh, mm] = tm.value.split(":").map(Number); const d = new Date(); d.setHours(hh, mm, 0, 0); if (d.getTime() < Date.now() - 60e3) d.setDate(d.getDate() + 1); due = d.getTime(); }
		j.tasks.push({ id: uid(), text, pid: pt.id, due, t: Date.now(), pri: "normal" } as JagaTask);
		hub.plugin.requestSave(); play("click"); redraw();
	};
	inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
	const ab = f.createEl("button", { cls: "mp-btn mp-btn-primary mp-btn-sm", text: "Tambah" }); ab.onclick = go;
	const qk = box.createDiv("mp-cpx-quick");
	for (const [t, hrs] of [["Cek lab ulang", 6], ["Cek GDS", 4], ["Observasi TTV", 2], ["Konsul spesialis", 0], ["Foto ulang", 24], ["Evaluasi nyeri", 4]] as [string, number][]) {
		const b = qk.createEl("button", { cls: "mp-cpx-qc", text: `+ ${t}${hrs ? ` (${hrs} j)` : ""}` });
		b.onclick = () => { j.tasks.push({ id: uid(), text: t, pid: pt.id, due: hrs ? Date.now() + hrs * 3600e3 : undefined, t: Date.now(), pri: "normal" } as JagaTask); hub.plugin.requestSave(); play("click"); redraw(); };
	}
}

/** Kontrol pasca-pulang & tindak lanjut (masuk kalender & pengingat). */
export function followUpCard(hub: HubView, el: HTMLElement, pt: CpptPatient, redraw: () => void) {
	const box = el.createDiv("mp-cpx-fu");
	const h = box.createDiv("mp-cpx-h"); h.createSpan({ text: "📅 Kontrol & tindak lanjut" });
	const r = box.createDiv("mp-cpx-furow");
	const lab = r.createDiv("mp-cpx-ful"); lab.createDiv({ cls: "mp-small mp-muted", text: "Jadwal kontrol" });
	const d = lab.createEl("input", { type: "date", cls: "mp-md-in" }); d.value = pt.ctrl ?? "";
	d.onchange = () => { pt.ctrl = d.value || undefined; hub.plugin.requestSave(); new Notice(pt.ctrl ? `📅 Kontrol ${dmy(pt.ctrl)} masuk kalender` : "Jadwal kontrol dihapus"); redraw(); };
	const q = r.createDiv("mp-cpx-quick");
	for (const n of [3, 5, 7, 14, 30]) { const b = q.createEl("button", { cls: "mp-cpx-qc", text: `+${n} hari` }); b.onclick = () => { const base = pt.done && pt.doneAt ? pt.doneAt : Date.now(); pt.ctrl = isoD(base + n * DAY); hub.plugin.requestSave(); redraw(); }; }
	const fu = box.createDiv("mp-cpx-quick");
	fu.createSpan({ cls: "mp-small mp-muted", text: "Pengingat cepat:" });
	const add = (text: string, ms: number) => { jaga(hub.plugin).tasks.push({ id: uid(), text, pid: pt.id, due: Date.now() + ms, t: Date.now(), pri: "normal" } as JagaTask); hub.plugin.requestSave(); play("click"); new Notice(`⏰ ${text} — ${dmy(Date.now() + ms)} ${hm(Date.now() + ms)}`); redraw(); };
	for (const [t, ms] of [["Cek ulang trombosit", DAY], ["Antibiotik hari ke-7: evaluasi/stop", 6 * DAY], ["Ganti kateter urin", 7 * DAY], ["Aff infus/ganti lokasi", 3 * DAY], ["Cek ulang elektrolit", DAY]] as [string, number][]) {
		const b = fu.createEl("button", { cls: "mp-cpx-qc", text: t }); b.onclick = () => add(t, ms);
	}
}

// ================================================================ papan visite per ruangan/bed
const VITAL_BAD = (n?: CpptNote): string[] => {
	if (!n) return [];
	const v = n.vit; const out: string[] = []; const f = (s?: string) => parseFloat((s ?? "").replace(",", "."));
	const sys = f(v.td?.split("/")[0]); if (sys && (sys < 90 || sys >= 180)) out.push(`TD ${v.td}`);
	if (f(v.n) > 120 || f(v.n) < 50) out.push(`N ${v.n}`); if (f(v.rr) > 24 || f(v.rr) < 10) out.push(`RR ${v.rr}`);
	if (f(v.t) >= 38.5 || f(v.t) < 35.5) out.push(`T ${v.t}`); if (f(v.spo2) && f(v.spo2) < 94) out.push(`SpO₂ ${v.spo2}`);
	return out;
};
export function wardBoard(hub: HubView, el: HTMLElement, c: CpptState, open: (pid: string) => void) {
	const act = c.patients.filter((x) => !x.done);
	if (!act.length) { el.createDiv({ cls: "mp-md-empty", text: "Belum ada pasien aktif. Tambahkan pasien beserta ruang & bed untuk papan visite." }); return; }
	const j = jaga(hub.plugin);
	const groups = new Map<string, CpptPatient[]>();
	for (const p of act) { const k = (p.room || "Tanpa ruang").trim(); const a = groups.get(k) ?? []; a.push(p); groups.set(k, a); }
	const bedN = (p: CpptPatient) => { const m = /(\d+)/.exec(p.bed || p.room || ""); return m ? Number(m[1]) : 999; };
	const sum = el.createDiv("mp-cpx-wsum");
	const late = j.tasks.filter((t) => !t.done && t.pid && t.due && t.due < Date.now()).length;
	const ctlToday = c.patients.filter((p) => p.ctrl === isoD()).length;
	for (const [n, l, cls] of [[act.length, "pasien aktif", ""], [groups.size, "ruangan", ""], [j.tasks.filter((t) => !t.done && t.pid).length, "to-do terbuka", ""], [late, "terlambat", late ? "is-red" : ""], [ctlToday, "kontrol hari ini", ""]] as [number, string, string][]) {
		const b = sum.createDiv("mp-cpx-ws " + cls); b.createDiv({ cls: "mp-cpx-wsn", text: String(n) }); b.createDiv({ cls: "mp-cpx-wsl", text: l });
	}
	for (const [room, ps] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
		const g = el.createDiv("mp-cpx-ward");
		const gh = g.createDiv("mp-cpx-wardh"); gh.createSpan({ text: `🛏️ ${room}` }); gh.createSpan({ cls: "mp-cpx-n", text: `${ps.length} pasien` });
		const grid = g.createDiv("mp-cpx-beds");
		for (const p of ps.sort((a, b) => bedN(a) - bedN(b))) {
			const ns = c.notes.filter((n) => n.pid === p.id).sort((a, b) => b.t - a.t); const ln = ns[0];
			const tasks = j.tasks.filter((t) => t.pid === p.id && !t.done);
			const bad = VITAL_BAD(ln);
			const card = grid.createEl("button", { cls: "mp-cpx-bed" + (bad.length ? " is-warn" : "") });
			const top = card.createDiv("mp-cpx-btop");
			top.createSpan({ cls: "mp-cpx-bedno", text: p.bed ? `Bed ${p.bed.replace(/^bed\s*/i, "")}` : "Bed –" });
			top.createSpan({ cls: "mp-cpx-hr", text: `H${losDays(p)}` });
			card.createDiv({ cls: "mp-cpx-bname", text: `${p.sex === "P" ? "👩" : p.sex === "L" ? "👨" : "🧑"} ${p.name}` });
			const prob = ln?.dx.length ? ln.dx.map((d) => d.name).join("; ") : (ln?.a || "").split("\n")[0];
			card.createDiv({ cls: "mp-cpx-prob", text: prob ? prob.slice(0, 90) : "Belum ada asesmen" });
			const meta = card.createDiv("mp-cpx-bmeta");
			if (p.dpjp) meta.createSpan({ text: `👨‍⚕️ ${p.dpjp}` });
			meta.createSpan({ text: ln ? `📝 ${dmy(ln.t)} ${hm(ln.t)}` : "📝 belum ada" });
			const chips = card.createDiv("mp-cpx-bchips");
			if (p.allergy) chips.createSpan({ cls: "mp-cpx-chip is-red", text: "⚠ alergi" });
			for (const b of bad.slice(0, 3)) chips.createSpan({ cls: "mp-cpx-chip is-amber", text: b });
			if (tasks.length) chips.createSpan({ cls: "mp-cpx-chip" + (tasks.some((t) => t.due && t.due < Date.now()) ? " is-red" : " is-blue"), text: `✅ ${tasks.length} to-do` });
			if (p.ctrl) chips.createSpan({ cls: "mp-cpx-chip", text: `📅 ${dmy(p.ctrl)}` });
			card.onclick = () => open(p.id);
		}
	}
}

// ================================================================ statistik kasus
const S = { per: "semua" as "bulan" | "3bulan" | "semua" };
export function caseStats(hub: HubView, el: HTMLElement, c: CpptState) {
	const per = el.createDiv("mp-cpx-per");
	for (const [id, l] of [["bulan", "Bulan ini"], ["3bulan", "3 bulan"], ["semua", "Semua"]] as [typeof S.per, string][]) {
		const b = per.createEl("button", { cls: "mp-k-chip" + (S.per === id ? " is-on" : ""), text: l }); b.onclick = () => { S.per = id; el.empty(); caseStats(hub, el, c); };
	}
	const now = new Date(); const from = S.per === "bulan" ? new Date(now.getFullYear(), now.getMonth(), 1).getTime() : S.per === "3bulan" ? Date.now() - 92 * DAY : 0;
	const pts = c.patients.filter((p) => (p.admit ? new Date(p.admit).getTime() : p.created) >= from || (p.doneAt ?? 0) >= from || !p.done);
	const dxOf = (pid: string) => { const m = new Map<string, { name: string; id?: string; icd: string }>(); for (const n of c.notes.filter((x) => x.pid === pid)) for (const d of n.dx) m.set(d.id || d.name, d); return [...m.values()]; };
	const byDx = new Map<string, { name: string; icd: string; id?: string; n: number }>();
	const seen = new Set<string>();
	for (const p of pts) for (const d of dxOf(p.id)) { const k = d.id || d.name.toLowerCase(); const x = byDx.get(k) ?? { ...d, n: 0 }; x.n++; byDx.set(k, x); if (d.id) seen.add(d.id); }
	const done = pts.filter((p) => p.done);
	const los = done.map((p) => losDays(p));
	const avg = los.length ? los.reduce((a, b) => a + b, 0) / los.length : 0;
	const kp = el.createDiv("mp-cpx-wsum");
	for (const [n, l] of [[pts.length, "pasien"], [done.length, "pulang/selesai"], [byDx.size, "diagnosis berbeda"], [avg ? avg.toLocaleString("id-ID", { maximumFractionDigits: 1 }) : "–", "rerata lama rawat (hari)"], [c.notes.filter((n) => n.t >= from).length, "catatan SOAP"]] as [number | string, string][]) {
		const b = kp.createDiv("mp-cpx-ws"); b.createDiv({ cls: "mp-cpx-wsn", text: String(n) }); b.createDiv({ cls: "mp-cpx-wsl", text: l });
	}
	if (!byDx.size) { el.createDiv({ cls: "mp-md-empty", text: "Belum ada diagnosis pada catatan SOAP di periode ini. Pilih diagnosis dari database saat menulis catatan agar terhitung per SKDI." }); return; }
	// kompetensi SKDI
	const lv = el.createDiv("mp-cpx-sec"); lv.createDiv({ cls: "mp-cpx-h", text: "🎯 Kompetensi SKDI terpenuhi (penyakit yang pernah ditangani)" });
	const lg = lv.createDiv("mp-cpx-lv");
	for (const [code, L] of Object.entries(LEVELS)) {
		const isL = (d: { lvl: string }) => d.lvl === code || (code === "4" && d.lvl.startsWith("4"));
		const tot = DISEASES.filter(isL).length; if (!tot) continue;
		const n = DISEASES.filter((d) => isL(d) && seen.has(d.id)).length;
		const r = lg.createDiv("mp-cpx-lvr"); r.style.setProperty("--c", L.color);
		r.createSpan({ cls: "mp-cpx-lvc", text: L.short });
		const bar = r.createDiv("mp-cpx-bar"); bar.createDiv().style.width = `${(n * 100) / tot}%`;
		r.createSpan({ cls: "mp-cpx-lvn", text: `${n}/${tot}` });
	}
	// per sistem
	const sy = el.createDiv("mp-cpx-sec"); sy.createDiv({ cls: "mp-cpx-h", text: "🫀 Kasus per sistem organ" });
	const sg = sy.createDiv("mp-cpx-sys");
	const bySys = new Map<string, number>();
	for (const x of byDx.values()) { const d = x.id ? DISEASES.find((y) => y.id === x.id) : undefined; const k = d?.sys ?? "lain"; bySys.set(k, (bySys.get(k) ?? 0) + x.n); }
	const mx = Math.max(...bySys.values());
	for (const [k, n] of [...bySys.entries()].sort((a, b) => b[1] - a[1])) {
		const s = SKDI_SYS.find((x) => x.id === k);
		const r = sg.createDiv("mp-cpx-sysr"); r.createSpan({ cls: "mp-cpx-sysn", text: s ? `${s.icon} ${s.name.replace(/^Sistem /, "")}` : "Lain-lain / bebas" });
		const bar = r.createDiv("mp-cpx-bar"); bar.createDiv().style.width = `${(n * 100) / mx}%`; r.createSpan({ cls: "mp-cpx-lvn", text: String(n) });
	}
	// tabel diagnosis
	const tb = el.createDiv("mp-cpx-sec"); tb.createDiv({ cls: "mp-cpx-h", text: "📋 Diagnosis terbanyak" });
	const t = tb.createEl("table", { cls: "mp-cpx-table" });
	const hr = t.createEl("tr"); for (const x of ["Diagnosis", "ICD-10", "SKDI", "Pasien"]) hr.createEl("th", { text: x });
	const rows = [...byDx.values()].sort((a, b) => b.n - a.n);
	for (const x of rows.slice(0, 40)) { const d = x.id ? DISEASES.find((y) => y.id === x.id) : undefined; const r = t.createEl("tr"); r.createEl("td", { text: x.name }); r.createEl("td", { text: x.icd || "–" }); r.createEl("td", { text: d?.lvl ?? "–" }); r.createEl("td", { text: String(x.n) }); }
	const act = el.createDiv("mp-cpx-acts");
	const cp = act.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Salin rekap" });
	cp.onclick = () => copyText([`Rekap kasus ${S.per === "bulan" ? "bulan ini" : S.per === "3bulan" ? "3 bulan terakhir" : "keseluruhan"}`, `Pasien: ${pts.length}; pulang: ${done.length}; rerata lama rawat ${avg.toFixed(1)} hari`, ...rows.map((x) => `- ${x.name}${x.icd ? ` (${x.icd})` : ""}: ${x.n}`)].join("\n"), "Rekap kasus disalin");
	const lb = act.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Catat semua ke logbook" });
	lb.onclick = () => { let n = 0; for (const p of pts) for (const d of dxOf(p.id)) { addLogEntry(hub, { kind: "kasus", title: d.name, icd: d.icd, pt: p.name.split(" ")[0] + (p.rm ? ` (RM ${p.rm})` : ""), date: isoD(p.admit ? new Date(p.admit).getTime() : p.created) }); n++; } new Notice(`📒 ${n} kasus dicatat ke logbook`); };
}

export const cpptDays = losDays;
