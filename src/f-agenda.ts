/**
 * MedPro 3.1 — Kalender & agenda + widget "Hari ini" di beranda.
 * Tab: Kalender (bulan/minggu/agenda) · To-do & kebiasaan · Ujian & stase · Rekap & aktivitas.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { addD, agenda, AgendaState, DAY, dOf, Ev, exams, Habit, habitDue, habitStreak, isoD, Kind, KIND, MANUAL, Occ, occurrences, remindLabel, uid } from "./agenda";
import { jaga, JagaTask } from "./med-jaga";
import { cppt, cpptOpenPatient } from "./med-cppt";
import { DISEASES } from "./med-dis";
import { SKDI_SYS } from "./med-skdi";
import { med, copyText } from "./medis";
import { openDisease } from "./medis3";
import { dueCards, focusMinBetween, minutesByDay, pomo, todayCount, streak } from "./pomo";
import { caseOfDay, currentStase, examSuggestion, staseInfo } from "./study";
import { PAGES } from "./hub-view";
import { play } from "./sound";
import { folderOf, vaultSync, vsCfg } from "./vaultsync";
import { exportIcs, holidayOf, quickAdd, shiftPattern, swipe, todayHero } from "./kal46";

const MON = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const fmtDay = (d: string, o: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dOf(d).toLocaleDateString("id-ID", o);
const UI = { day: isoD(), edit: null as Ev | null, habitNew: false, todoDate: "", rekap: isoD().slice(0, 7) };
const learnedIds = (hub: HubView) => ((med(hub.plugin) as unknown as { dzLearned?: string[] }).dzLearned) ?? [];

export function renderAgenda(hub: HubView, el: HTMLElement) {
	const a = agenda(hub.plugin);
	el.addClass("mp-ag-page");
	const head = el.createDiv("mp-ag-head");
	const ht = head.createDiv("mp-grow"); ht.createEl("h2", { text: "📅 Kalender & agenda" });
	ht.createDiv({ cls: "mp-small mp-muted", text: "Jaga, kontrol pasien, ujian, stase, tugas & kebiasaan dalam satu tempat — pengingat otomatis." });
	const vs = vsCfg(hub.plugin);
	const sy = head.createEl("button", { cls: "mp-ag-sync" + (vs.on ? (vs.err ? " is-err" : " is-on") : ""), attr: { title: vs.on ? "Tersinkron lewat Obsidian Sync — ketuk untuk sinkron sekarang" : "Sinkron antar perangkat mati — ketuk untuk mengaktifkan" } });
	setIcon(sy.createSpan(), vs.on ? "cloud" : "cloud-off"); sy.createSpan({ cls: "mp-ag-syncl", text: vs.on ? "Sinkron" : "Lokal" });
	sy.onclick = async () => { if (!vs.on) { vs.on = true; hub.plugin.requestSave(); } sy.addClass("is-busy"); const n = await vaultSync(hub.plugin); new Notice(n >= 0 ? `☁️ Kalender tersinkron${n ? ` · ${n} perubahan dari perangkat lain` : ""}` : "Sinkron gagal: " + (vs.err ?? "")); hub.renderPage(); };
	const nb = head.createEl("button", { cls: "mp-btn mp-btn-primary mp-ag-new" }); setIcon(nb.createSpan(), "plus"); nb.createSpan({ text: "Acara" });
	nb.onclick = () => { a.tab = "kalender"; UI.edit = newEv(UI.day); hub.renderPage(); };
	const tabs = el.createDiv("mp-ag-tabs");
	for (const [id, ic, l] of [["kalender", "calendar", "Kalender"], ["todo", "list-checks", "To-do & kebiasaan"], ["ujian", "graduation-cap", "Ujian & stase"], ["rekap", "bar-chart-3", "Rekap & aktivitas"]]) {
		const b = tabs.createEl("button", { cls: "mp-ag-tab" + (a.tab === id ? " is-on" : ""), attr: { "data-tab": id } }); setIcon(b.createSpan(), ic); b.createSpan({ text: l });
		b.onclick = () => { a.tab = id; UI.edit = null; hub.renderPage(); };
	}
	const body = el.createDiv("mp-ag-body");
	if (a.tab === "todo") return todoTab(hub, body, a);
	if (a.tab === "ujian") return examTab(hub, body, a);
	if (a.tab === "rekap") return rekapTab(hub, body);
	calTab(hub, body, a);
}
const newEv = (date: string, kind: Kind = "pribadi"): Ev => ({ id: uid(), title: "", kind, date, repeat: "none", remind: kind === "ujian" ? [1440 * 7, 1440] : [60] });

// ================================================================ kalender
function calTab(hub: HubView, el: HTMLElement, a: AgendaState) {
	const p = hub.plugin;
	if (UI.edit) { editor(hub, el, a, UI.edit); }
	// 4.6: hero hari ini + tambah cepat bahasa sehari-hari
	if (!UI.edit) {
		try { todayHero(hub, el, a, (d) => { UI.day = d; a.cursor = d; p.requestSave(); hub.renderPage(); }); } catch (e) { console.error(e); }
		try { quickAdd(hub, el, a, (ev) => { UI.day = ev.date; a.cursor = ev.date; if (a.hide.includes(ev.kind)) a.hide = a.hide.filter((k) => k !== ev.kind); p.requestSave(); hub.renderPage(); }); } catch (e) { console.error(e); }
	}
	const bar = el.createDiv("mp-ag-bar");
	const cur = dOf(a.cursor);
	const nav = bar.createDiv("mp-ag-nav");
	const mv = (n: number) => { const d = dOf(a.cursor); if (a.view === "bulan") d.setMonth(d.getMonth() + n, 1); else d.setDate(d.getDate() + n * (a.view === "minggu" ? 7 : 30)); a.cursor = isoD(d); p.requestSave(); hub.renderPage(); };
	const pv = nav.createEl("button", { cls: "mp-ag-ib", attr: { "aria-label": "Sebelumnya" } }); setIcon(pv, "chevron-left"); pv.onclick = () => mv(-1);
	nav.createDiv({ cls: "mp-ag-title", text: a.view === "bulan" ? `${MON[cur.getMonth()]} ${cur.getFullYear()}` : a.view === "minggu" ? `Minggu ${weekStart(a.cursor).slice(8)}–${addD(weekStart(a.cursor), 6).slice(8)} ${MON[dOf(weekStart(a.cursor)).getMonth()].slice(0, 3)}` : "30 hari ke depan" });
	const nx = nav.createEl("button", { cls: "mp-ag-ib", attr: { "aria-label": "Berikutnya" } }); setIcon(nx, "chevron-right"); nx.onclick = () => mv(1);
	const td = nav.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Hari ini" }); td.onclick = () => { a.cursor = isoD(); UI.day = isoD(); p.requestSave(); hub.renderPage(); };
	const seg = bar.createDiv("mp-ag-seg");
	for (const [v, l] of [["bulan", "Bulan"], ["minggu", "Minggu"], ["agenda", "Agenda"]] as [AgendaState["view"], string][]) { const b = seg.createEl("button", { cls: "mp-ag-sb" + (a.view === v ? " is-on" : ""), text: l }); b.onclick = () => { a.view = v; p.requestSave(); hub.renderPage(); }; }
	// legenda / saring
	const lg = el.createDiv("mp-ag-legend");
	for (const k of Object.keys(KIND) as Kind[]) {
		const on = !a.hide.includes(k);
		const b = lg.createEl("button", { cls: "mp-ag-lk" + (on ? " is-on" : ""), attr: { title: on ? "Sembunyikan" : "Tampilkan" } }); b.style.setProperty("--c", KIND[k].color);
		b.createSpan({ cls: "mp-ag-sw" }); b.createSpan({ text: KIND[k].label });
		b.onclick = () => { a.hide = on ? [...a.hide, k] : a.hide.filter((x) => x !== k); p.requestSave(); hub.renderPage(); };
	}
	const vis = (o: Occ) => !a.hide.includes(o.kind);
	if (a.view === "bulan") monthView(hub, el, a, vis);
	else if (a.view === "minggu") weekView(hub, el, a, vis);
	else agendaList(hub, el, isoD(), addD(isoD(), 30), vis);
	if (a.view !== "agenda") dayPanel(hub, el, a, UI.day);
	try { shiftPattern(hub, el, a); } catch (e) { console.error(e); }
	settingsStrip(hub, el, a);
}
const weekStart = (d: string) => { const x = dOf(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return isoD(x); };
function pill(parent: HTMLElement, o: Occ, cls = "") {
	const b = parent.createDiv({ cls: "mp-ag-pill " + cls + (o.done ? " is-done" : ""), attr: { title: [o.title, o.sub].filter(Boolean).join(" · ") } });
	b.style.setProperty("--c", KIND[o.kind].color);
	b.createSpan({ cls: "mp-ag-pt", text: `${o.start && !o.allDay ? o.start + " " : ""}${o.title}` });
	return b;
}
function monthView(hub: HubView, el: HTMLElement, a: AgendaState, vis: (o: Occ) => boolean) {
	const cur = dOf(a.cursor); const y = cur.getFullYear(), m = cur.getMonth();
	const first = new Date(y, m, 1); const off = (first.getDay() + 6) % 7; const start = addD(isoD(first), -off);
	const end = addD(start, 41);
	const occ = occurrences(hub.plugin, start, end).filter(vis);
	const by = new Map<string, Occ[]>(); for (const o of occ) { const arr = by.get(o.date) ?? []; arr.push(o); by.set(o.date, arr); if (o.multi) for (let d = addD(o.multi.from, 1); d <= o.multi.to && d <= end; d = addD(d, 1)) { const x = by.get(d) ?? []; x.push({ ...o, date: d, key: o.key + d }); by.set(d, x); } }
	const g = el.createDiv("mp-ag-month");
	const mvM = (n: number) => { const d0 = dOf(a.cursor); d0.setMonth(d0.getMonth() + n, 1); a.cursor = isoD(d0); hub.plugin.requestSave(); hub.renderPage(); };
	swipe(g, () => mvM(-1), () => mvM(1));
	for (const w of WD) g.createDiv({ cls: "mp-ag-wd", text: w });
	for (let i = 0; i < 42; i++) {
		const d = addD(start, i); const dd = dOf(d);
		const ho = holidayOf(d);
		const c = g.createEl("button", { cls: "mp-ag-cell" + (dd.getMonth() !== m ? " is-out" : "") + (d === isoD() ? " is-today" : "") + (d === UI.day ? " is-sel" : "") + (dd.getDay() === 0 ? " is-sun" : "") + (ho ? (ho.cuti ? " is-cuti" : " is-holi") : ""), attr: { "data-day": d, ...(ho ? { title: ho.name } : {}) } });
		c.createDiv({ cls: "mp-ag-dn", text: String(dd.getDate()) });
		if (ho) c.createDiv("mp-ag-holi").createSpan({ cls: "mp-ag-holit", text: ho.short });
		const xs = by.get(d) ?? [];
		const box = c.createDiv("mp-ag-pills");
		for (const o of xs.slice(0, 3)) pill(box, o);
		if (xs.length > 3) box.createDiv({ cls: "mp-ag-more", text: `+${xs.length - 3}` });
		const dots = c.createDiv("mp-ag-dots"); for (const o of xs.slice(0, 5)) dots.createSpan({ cls: "mp-ag-dot" }).style.background = KIND[o.kind].color;
		c.onclick = () => { UI.day = d; hub.renderPage(); };
	}
	// 4.7: daftar libur & cuti bersama bulan ini — nama lengkap terbaca di layar sempit
	const hs: { d: string; n: string; cuti: boolean }[] = [];
	for (let d = isoD(first); dOf(d).getMonth() === m; d = addD(d, 1)) { const ho = holidayOf(d); if (ho) hs.push({ d, n: ho.cuti ? ho.name : ho.short, cuti: ho.cuti }); }
	if (hs.length) {
		const hl = el.createDiv("mp-ag-hlist"); hl.createSpan({ cls: "mp-ag-hlh", text: "🇮🇩 Libur bulan ini" });
		for (const h of hs) {
			const b = hl.createEl("button", { cls: "mp-ag-hchip" + (h.cuti ? " is-cuti" : "") + (h.d === UI.day ? " is-sel" : "") });
			b.createSpan({ cls: "mp-ag-hcd", text: dOf(h.d).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) });
			b.createSpan({ text: h.n });
			b.onclick = () => { UI.day = h.d; hub.renderPage(); };
		}
	}
}
function weekView(hub: HubView, el: HTMLElement, a: AgendaState, vis: (o: Occ) => boolean) {
	const s = weekStart(a.cursor);
	const occ = occurrences(hub.plugin, s, addD(s, 6), true).filter(vis);
	const g = el.createDiv("mp-ag-week");
	for (let i = 0; i < 7; i++) {
		const d = addD(s, i);
		const col = g.createDiv("mp-ag-wcol" + (d === isoD() ? " is-today" : "") + (d === UI.day ? " is-sel" : ""));
		const h = col.createEl("button", { cls: "mp-ag-wh" }); h.createSpan({ cls: "mp-ag-wdn", text: WD[i] }); h.createSpan({ cls: "mp-ag-wdd", text: String(dOf(d).getDate()) });
		h.onclick = () => { UI.day = d; hub.renderPage(); };
		const xs = occ.filter((o) => o.date === d || (o.multi && o.multi.from <= d && o.multi.to >= d));
		if (!xs.length) col.createDiv({ cls: "mp-ag-wempty", text: "—" });
		for (const o of xs) { const b = pill(col, o, "is-big"); if (o.sub) b.createDiv({ cls: "mp-ag-ps", text: o.sub }); b.onclick = () => openOcc(hub, o); }
	}
}
function agendaList(hub: HubView, el: HTMLElement, from: string, to: string, vis: (o: Occ) => boolean) {
	const occ = occurrences(hub.plugin, from, to).filter(vis);
	const list = el.createDiv("mp-ag-list");
	if (!occ.length) { list.createDiv({ cls: "mp-ag-empty", text: "Tidak ada acara dalam 30 hari ke depan." }); return; }
	let last = "";
	for (const o of occ) {
		if (o.date !== last) { last = o.date; const h = list.createDiv("mp-ag-lday"); h.createSpan({ text: fmtDay(o.date) }); const n = Math.round((dOf(o.date).getTime() - dOf(isoD()).getTime()) / DAY); h.createSpan({ cls: "mp-ag-rel", text: n === 0 ? "hari ini" : n === 1 ? "besok" : `${n} hari lagi` }); }
		occRow(hub, list, o);
	}
}
function occRow(hub: HubView, parent: HTMLElement, o: Occ) {
	const r = parent.createDiv("mp-ag-row" + (o.done ? " is-done" : ""));
	r.style.setProperty("--c", KIND[o.kind].color);
	if (o.taskId) { const cb = r.createEl("input", { type: "checkbox", cls: "mp-ag-cb" }); cb.checked = !!o.done; cb.onclick = (e) => e.stopPropagation(); cb.onchange = () => { const t = jaga(hub.plugin).tasks.find((x) => x.id === o.taskId); if (t) { t.done = cb.checked; t.doneAt = cb.checked ? Date.now() : undefined; hub.plugin.requestSave(); if (cb.checked) play("correct"); window.setTimeout(() => hub.renderPage(), 200); } }; }
	else r.createSpan({ cls: "mp-ag-ric", text: KIND[o.kind].icon });
	const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-ag-rt", text: o.title });
	const sub = [o.allDay ? "sepanjang hari" : `${o.start ?? ""}${o.stop ? "–" + o.stop : ""}`, o.sub && !o.sub.startsWith(o.start ?? "§") ? o.sub : o.sub && o.allDay ? o.sub : "", o.multi ? `s.d. ${fmtDay(o.multi.to, { day: "numeric", month: "short" })}` : "", o.remind?.length ? "🔔" : ""].filter(Boolean).join(" · ");
	if (sub) t.createDiv({ cls: "mp-ag-rs", text: sub });
	r.onclick = () => openOcc(hub, o);
}
function openOcc(hub: HubView, o: Occ) {
	if (o.ev) { agenda(hub.plugin).tab = "kalender"; UI.edit = { ...o.ev, remind: [...(o.ev.remind ?? [])], topics: o.ev.topics ? [...o.ev.topics] : undefined }; hub.renderPage(); hub.mainEl.scrollTop = 0; return; }
	if (o.key.startsWith("sh:")) { hub.navigate("mkontak"); return; }
	if (o.pid && !o.taskId) { cpptOpenPatient(hub, o.pid); return; }
	if (o.taskId) { if (o.pid) cpptOpenPatient(hub, o.pid); else hub.navigate("medjaga"); return; }
	if (o.kind === "posyandu") hub.navigate(o.key.startsWith("bias") ? "msekolah" : "mposyandu");
}
function dayPanel(hub: HubView, el: HTMLElement, a: AgendaState, d: string) {
	const box = el.createDiv("mp-ag-day");
	const h = box.createDiv("mp-ag-dayh"); h.createSpan({ text: fmtDay(d) });
	{ const ho = holidayOf(d); if (ho) box.createDiv({ cls: "mp-ag-holib" + (ho.cuti ? " is-cuti" : ""), text: `🇮🇩 ${ho.cuti ? "Cuti bersama" : "Libur nasional"} — ${ho.name}` }); }
	const add = h.createEl("button", { cls: "mp-btn mp-btn-sm" }); setIcon(add.createSpan(), "plus"); add.createSpan({ text: "Tambah" }); add.onclick = () => { UI.edit = newEv(d); hub.renderPage(); hub.mainEl.scrollTop = 0; };
	const occ = occurrences(hub.plugin, d, d, true).filter((o) => !a.hide.includes(o.kind) || o.kind === "konsulen");
	const multi = occurrences(hub.plugin, addD(d, -60), d).filter((o) => o.multi && o.multi.from < d && o.multi.to >= d);
	const all = [...multi, ...occ];
	if (!all.length) box.createDiv({ cls: "mp-ag-empty", text: "Kosong. Ketuk “Tambah” untuk membuat acara." });
	for (const o of all) occRow(hub, box, o);
	const pm = pomo(hub.plugin); const mins = minutesByDay(pm).get(d);
	if (mins) box.createDiv({ cls: "mp-ag-note", text: `🍅 ${Math.round(mins)} menit fokus belajar` });
}
function settingsStrip(hub: HubView, el: HTMLElement, a: AgendaState) {
	const p = hub.plugin;
	const d = el.createEl("details", { cls: "mp-ag-set" }); d.createEl("summary", { text: "⚙️ Sumber otomatis & notifikasi" });
	const row = (label: string, sub: string, mk: (r: HTMLElement) => void) => { const r = d.createDiv("mp-ag-setr"); const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: label }); t.createDiv({ cls: "mp-small mp-muted", text: sub }); mk(r); };
	row("📤 Ekspor ke Google/Apple Calendar (.ics)", `${a.events.length} acara pribadi/jaga/ujian disimpan sebagai file .ics di vault — impor ke kalender ponsel`, (r) => { const b = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-kl-ics", text: "Ekspor .ics" }); b.onclick = () => void exportIcs(hub, a); });
	row("Hari Posyandu tiap bulan", "Tanggal rutin Posyandu (0 = tidak ditampilkan)", (r) => { const i = r.createEl("input", { type: "number", cls: "mp-md-in mp-ag-num", attr: { min: "0", max: "31" } }); i.value = String(a.posDay); i.onchange = () => { a.posDay = Math.max(0, Math.min(31, Number(i.value) || 0)); p.requestSave(); hub.renderPage(); }; });
	row("Bulan Imunisasi Anak Sekolah", "Penanda BIAS Agustus & November", (r) => { const c = r.createEl("input", { type: "checkbox" }); c.checked = a.bias; c.onchange = () => { a.bias = c.checked; p.requestSave(); hub.renderPage(); }; });
	row("☁️ Sinkron antar perangkat (Obsidian Sync)", `Acara, kebiasaan, to-do pribadi, shift jaga & log Pomodoro disimpan di folder “${folderOf(p)}” agar ikut Obsidian Sync ke semua perangkat${vsCfg(p).last ? ` · terakhir ${new Date(vsCfg(p).last!).toLocaleTimeString("id-ID")}` : ""}`, (r) => { const c = r.createEl("input", { type: "checkbox" }); c.checked = !!vsCfg(p).on; c.onchange = () => { vsCfg(p).on = c.checked; p.requestSave(); if (c.checked) void vaultSync(p).then(() => { new Notice("☁️ Kalender disinkronkan ke folder vault"); hub.renderPage(); }); }; });
	row("Widget “Hari ini” di beranda", "Ringkasan jadwal, tugas & belajar", (r) => { const c = r.createEl("input", { type: "checkbox" }); c.checked = a.widget; c.onchange = () => { a.widget = c.checked; p.requestSave(); }; });
	row("Notifikasi sistem (desktop)", "Selain pop-up di Obsidian, tampilkan notifikasi OS", (r) => { const c = r.createEl("input", { type: "checkbox" }); c.checked = a.sysNotif; c.onchange = async () => { if (c.checked && typeof Notification !== "undefined" && Notification.permission !== "granted") { const res = await Notification.requestPermission(); if (res !== "granted") { c.checked = false; new Notice("Izin notifikasi ditolak oleh sistem"); } } a.sysNotif = c.checked; p.requestSave(); }; });
	d.createDiv({ cls: "mp-small mp-muted", text: "Shift jaga diambil dari Kontak & jadwal → Kalender jaga saya; kontrol pasien dari CPPT; to-do dari Tugas jaga; konsulen jaga dari jadwal kontak konsulen." });
}

// ---------------------------------------------------------------- editor acara
function editor(hub: HubView, el: HTMLElement, a: AgendaState, e: Ev) {
	const p = hub.plugin;
	const exists = a.events.some((x) => x.id === e.id);
	const box = el.createDiv("mp-ag-editor");
	const h = box.createDiv("mp-ag-edh"); h.createSpan({ text: exists ? "✏️ Edit acara" : "➕ Acara baru" });
	const x = h.createEl("button", { cls: "mp-ag-ib", attr: { "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = () => { UI.edit = null; hub.renderPage(); };
	const kinds = box.createDiv("mp-ag-kinds");
	for (const k of MANUAL) { const b = kinds.createEl("button", { cls: "mp-ag-kind" + (e.kind === k ? " is-on" : "") }); b.style.setProperty("--c", KIND[k].color); b.setText(`${KIND[k].icon} ${KIND[k].label}`); b.onclick = () => { e.kind = k; if (k === "ujian" && !(e.remind ?? []).length) e.remind = [10080, 1440]; hub.renderPage(); }; }
	const f = box.createDiv("mp-ag-form");
	const fld = (label: string, cls = "") => { const w = f.createDiv("mp-ag-f " + cls); w.createEl("label", { text: label }); return w; };
	const ti = fld("Judul", "is-wide").createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: e.kind === "ujian" ? "mis. UKMPPD CBT / OSCE stase Anak" : e.kind === "stase" ? "mis. Stase Ilmu Kesehatan Anak" : "Judul acara" } }); ti.value = e.title; ti.oninput = () => (e.title = ti.value);
	const di = fld(e.kind === "stase" ? "Mulai" : "Tanggal").createEl("input", { type: "date", cls: "mp-md-in" }); di.value = e.date; di.onchange = () => (e.date = di.value || e.date);
	if (e.kind === "stase" || e.kind === "kuliah" || e.kind === "pribadi") { const en = fld(e.kind === "stase" ? "Selesai" : "Sampai (opsional)").createEl("input", { type: "date", cls: "mp-md-in" }); en.value = e.end ?? ""; en.onchange = () => (e.end = en.value || undefined); }
	if (e.kind !== "stase") {
		const st = fld("Jam mulai (kosong = sepanjang hari)").createEl("input", { type: "time", cls: "mp-md-in" }); st.value = e.start ?? ""; st.onchange = () => (e.start = st.value || undefined);
		const sp = fld("Jam selesai").createEl("input", { type: "time", cls: "mp-md-in" }); sp.value = e.stop ?? ""; sp.onchange = () => (e.stop = sp.value || undefined);
		const rp = fld("Ulangi").createEl("select", { cls: "dropdown" }); for (const [v, l] of [["none", "Tidak"], ["daily", "Setiap hari"], ["weekly", "Setiap minggu"], ["monthly", "Setiap bulan"]]) rp.createEl("option", { value: v, text: l }); rp.value = e.repeat ?? "none"; rp.onchange = () => (e.repeat = rp.value as Ev["repeat"]);
	}
	const pl = fld("Tempat (opsional)").createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: "Ruang/gedung/link" } }); pl.value = e.place ?? ""; pl.oninput = () => (e.place = pl.value || undefined);
	// pengingat
	const rw = box.createDiv("mp-ag-rem"); rw.createSpan({ cls: "mp-small mp-muted", text: "🔔 Pengingat:" });
	for (const m of [0, 15, 60, 180, 1440, 4320, 10080]) { const on = (e.remind ?? []).includes(m); const b = rw.createEl("button", { cls: "mp-ag-chip" + (on ? " is-on" : ""), text: remindLabel(m) }); b.onclick = () => { e.remind = on ? (e.remind ?? []).filter((y) => y !== m) : [...(e.remind ?? []), m]; b.toggleClass("is-on", !on); }; }
	if (e.kind === "ujian") {
		const tp = box.createDiv("mp-ag-topics"); tp.createDiv({ cls: "mp-small mp-muted", text: "Cakupan materi (kosong = semua sistem SKDI):" });
		const g = tp.createDiv("mp-ag-chips");
		for (const s of SKDI_SYS) { const on = (e.topics ?? []).includes(s.id); const b = g.createEl("button", { cls: "mp-ag-chip" + (on ? " is-on" : ""), text: `${s.icon} ${s.name.replace(/^Sistem /, "")}` }); b.onclick = () => { e.topics = on ? (e.topics ?? []).filter((y) => y !== s.id) : [...(e.topics ?? []), s.id]; b.toggleClass("is-on", !on); }; }
		const hr = tp.createDiv("mp-ag-f"); hr.createEl("label", { text: "Target jam belajar (Pomodoro)" }); const hi = hr.createEl("input", { type: "number", cls: "mp-md-in mp-ag-num", attr: { min: "0", max: "2000" } }); hi.value = String(e.hours ?? ""); hi.onchange = () => (e.hours = Number(hi.value) || undefined);
	}
	const nt = box.createEl("textarea", { cls: "mp-md-in mp-ag-note2", attr: { rows: "2", placeholder: "Catatan (opsional)" } }); nt.value = e.note ?? ""; nt.oninput = () => (e.note = nt.value || undefined);
	const act = box.createDiv("mp-ag-acts");
	const sv = act.createEl("button", { cls: "mp-btn mp-btn-primary", text: exists ? "Simpan perubahan" : "Simpan acara" });
	sv.onclick = () => {
		e.title = ti.value.trim() || KIND[e.kind].label; if (e.end && e.end < e.date) e.end = undefined;
		const i = a.events.findIndex((y) => y.id === e.id); if (i >= 0) a.events[i] = e; else a.events.push(e);
		for (const k of Object.keys(a.notified)) if (k.startsWith(`ev:${e.id}:`)) delete a.notified[k];
		UI.day = e.date; a.cursor = e.date; UI.edit = null; p.requestSave(); play("correct"); new Notice(`📅 ${e.title} disimpan`); hub.renderPage();
	};
	hub.pageSave = () => sv.click();
	const cn = act.createEl("button", { cls: "mp-btn mp-btn-ghost", text: "Batal" }); cn.onclick = () => { UI.edit = null; hub.renderPage(); };
	if (exists) { let armed = 0; const del = act.createEl("button", { cls: "mp-btn mp-btn-danger", text: "Hapus" }); del.onclick = () => { if (Date.now() - armed > 3500) { armed = Date.now(); del.setText("Ketuk lagi untuk hapus"); return; } a.events = a.events.filter((y) => y.id !== e.id); UI.edit = null; p.requestSave(); hub.renderPage(); }; }
	window.setTimeout(() => { if (!exists) ti.focus(); }, 30);
}

// ================================================================ to-do & kebiasaan
function todoTab(hub: HubView, el: HTMLElement, a: AgendaState) {
	const p = hub.plugin; const j = jaga(p);
	const pts = cppt(hub).patients.filter((x) => !x.done);
	const add = el.createDiv("mp-ag-tadd");
	const inp = add.createEl("input", { type: "text", cls: "mp-md-in mp-grow", attr: { placeholder: "To-do baru… (mis. Kumpulkan referat, cek lab Tn. A)" } });
	const dd = add.createEl("input", { type: "date", cls: "mp-md-in mp-ag-dd" }); dd.value = UI.todoDate;
	const tm = add.createEl("input", { type: "time", cls: "mp-md-in mp-ag-tm" });
	const ps = add.createEl("select", { cls: "dropdown mp-ag-ps2" }); ps.createEl("option", { value: "", text: "— pribadi —" }); for (const x of pts) ps.createEl("option", { value: x.id, text: `👤 ${x.name}` });
	const go = () => {
		const text = inp.value.trim(); if (!text) { inp.focus(); return; }
		let due: number | undefined;
		if (dd.value || tm.value) { const d = dd.value || isoD(); const tt = tm.value || "07:00"; due = new Date(`${d}T${tt}`).getTime(); }
		j.tasks.push({ id: uid(), text, pid: ps.value || undefined, due, t: Date.now(), pri: "normal" } as JagaTask);
		UI.todoDate = dd.value; p.requestSave(); play("click"); hub.renderPage();
	};
	inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
	const ab = add.createEl("button", { cls: "mp-btn mp-btn-primary" }); setIcon(ab.createSpan(), "plus"); ab.createSpan({ text: "Tambah" }); ab.onclick = go;
	const now = Date.now(); const endToday = dOf(addD(isoD(), 1)).getTime();
	const open = j.tasks.filter((t) => !t.done);
	const grp: [string, JagaTask[]][] = [
		["⏰ Terlambat", open.filter((t) => t.due && t.due < now)],
		["📌 Hari ini", open.filter((t) => t.due && t.due >= now && t.due < endToday)],
		["🗓️ Mendatang", open.filter((t) => t.due && t.due >= endToday)],
		["📝 Tanpa tanggal", open.filter((t) => !t.due)],
	];
	const list = el.createDiv("mp-ag-tlist");
	if (!open.length) list.createDiv({ cls: "mp-ag-empty", text: "Semua beres 🎉" });
	for (const [h, xs] of grp) {
		if (!xs.length) continue;
		list.createDiv({ cls: "mp-ag-th", text: `${h} (${xs.length})` });
		for (const t of xs.sort((x, y) => (x.due ?? 0) - (y.due ?? 0))) {
			const r = list.createDiv("mp-ag-trow" + (t.due && t.due < now ? " is-late" : ""));
			const cb = r.createEl("input", { type: "checkbox", cls: "mp-ag-cb" }); cb.onchange = () => { t.done = true; t.doneAt = Date.now(); p.requestSave(); play("correct"); r.addClass("is-done"); window.setTimeout(() => hub.renderPage(), 220); };
			const tx = r.createDiv("mp-grow"); tx.createDiv({ cls: "mp-ag-rt", text: (t.pri === "tinggi" ? "❗ " : "") + t.text });
			const pt = pts.find((x) => x.id === t.pid);
			const sub = [t.due ? new Date(t.due).toLocaleString("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "", pt ? `👤 ${pt.name}` : ""].filter(Boolean).join(" · ");
			if (sub) tx.createDiv({ cls: "mp-ag-rs", text: sub });
			const fo = r.createEl("button", { cls: "mp-ag-ib", attr: { "aria-label": "Kerjakan dengan Pomodoro", title: "Kerjakan dengan Pomodoro" } }); setIcon(fo, "timer");
			fo.onclick = () => { const s = pomo(p); s.task = "t:" + t.id; p.requestSave(); hub.navigate("mpomodoro" as Page); };
			const sn = r.createEl("button", { cls: "mp-ag-ib", attr: { "aria-label": "Tunda 1 jam" } }); setIcon(sn, "alarm-clock-plus"); sn.onclick = () => { t.due = Math.max(Date.now(), t.due ?? Date.now()) + 3600e3; t.notified = false; p.requestSave(); hub.renderPage(); };
			const dl = r.createEl("button", { cls: "mp-ag-ib", attr: { "aria-label": "Hapus" } }); setIcon(dl, "trash-2"); dl.onclick = () => { j.tasks = j.tasks.filter((x) => x.id !== t.id); p.requestSave(); hub.renderPage(); };
		}
	}
	const doneN = j.tasks.filter((t) => t.done).length;
	if (doneN) { const c = el.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: `Bersihkan ${doneN} to-do selesai` }); c.onclick = () => { j.tasks = j.tasks.filter((t) => !t.done); p.requestSave(); hub.renderPage(); }; }
	habits(hub, el, a);
}
const HICON = ["💧", "🏃", "📖", "🧘", "😴", "🍎", "🙏", "🫀", "🧠", "✍️", "🦷", "💊"];
function habits(hub: HubView, el: HTMLElement, a: AgendaState) {
	const p = hub.plugin;
	const box = el.createDiv("mp-ag-habits");
	const h = box.createDiv("mp-ag-hh"); h.createSpan({ text: "🔁 Kebiasaan harian" });
	const nb = h.createEl("button", { cls: "mp-btn mp-btn-sm" }); setIcon(nb.createSpan(), "plus"); nb.createSpan({ text: "Kebiasaan" }); nb.onclick = () => { UI.habitNew = !UI.habitNew; hub.renderPage(); };
	if (UI.habitNew) {
		const nh: Habit = { id: uid(), name: "", icon: "📖", days: [0, 1, 2, 3, 4, 5, 6], log: {}, created: Date.now() };
		const f = box.createDiv("mp-ag-hform");
		const ic = f.createDiv("mp-ag-hicons"); for (const x of HICON) { const b = ic.createEl("button", { cls: "mp-ag-hic" + (x === nh.icon ? " is-on" : ""), text: x }); b.onclick = () => { nh.icon = x; ic.querySelectorAll(".mp-ag-hic").forEach((y) => y.removeClass("is-on")); b.addClass("is-on"); }; }
		const ni = f.createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: "mis. Baca 1 penyakit SKDI, olahraga 20 menit, minum 8 gelas" } });
		const dw = f.createDiv("mp-ag-chips"); ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].forEach((w, i) => { const b = dw.createEl("button", { cls: "mp-ag-chip is-on", text: w }); b.onclick = () => { const on = nh.days.includes(i); nh.days = on ? nh.days.filter((x) => x !== i) : [...nh.days, i]; b.toggleClass("is-on", !on); }; });
		const sv = f.createEl("button", { cls: "mp-btn mp-btn-primary mp-btn-sm", text: "Simpan kebiasaan" });
		sv.onclick = () => { nh.name = ni.value.trim(); if (!nh.name) { ni.focus(); return; } if (!nh.days.length) nh.days = [0, 1, 2, 3, 4, 5, 6]; a.habits.push(nh); UI.habitNew = false; p.requestSave(); hub.renderPage(); };
		window.setTimeout(() => ni.focus(), 30);
	}
	if (!a.habits.length && !UI.habitNew) { box.createDiv({ cls: "mp-ag-empty", text: "Belum ada kebiasaan. Contoh: “Baca 1 penyakit SKDI”, “Olahraga 20 menit”." }); return; }
	const days = [...Array(7)].map((_, i) => addD(isoD(), i - 6));
	for (const hb of a.habits) {
		const r = box.createDiv("mp-ag-hrow");
		r.createSpan({ cls: "mp-ag-hicon", text: hb.icon });
		const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-ag-rt", text: hb.name }); const st = habitStreak(hb); t.createDiv({ cls: "mp-ag-rs", text: st ? `🔥 ${st} hari beruntun` : "Mulai hari ini" });
		const g = r.createDiv("mp-ag-hdays");
		for (const d of days) {
			const due = habitDue(hb, d); const on = !!hb.log[d];
			const b = g.createEl("button", { cls: "mp-ag-hd" + (on ? " is-on" : "") + (due ? "" : " is-off") + (d === isoD() ? " is-today" : ""), attr: { title: fmtDay(d, { weekday: "short", day: "numeric" }) } });
			b.setText(dOf(d).toLocaleDateString("id-ID", { weekday: "narrow" }));
			b.onclick = () => { if (on) delete hb.log[d]; else { hb.log[d] = 1; play("coin"); } p.requestSave(); hub.renderPage(); };
		}
		let armed = 0; const del = r.createEl("button", { cls: "mp-ag-ib", attr: { "aria-label": "Hapus kebiasaan" } }); setIcon(del, "trash-2");
		del.onclick = () => { if (Date.now() - armed > 3500) { armed = Date.now(); new Notice("Ketuk lagi untuk menghapus kebiasaan"); return; } a.habits = a.habits.filter((x) => x.id !== hb.id); p.requestSave(); hub.renderPage(); };
	}
}

// ================================================================ ujian & stase
function examTab(hub: HubView, el: HTMLElement, a: AgendaState) {
	const p = hub.plugin; const pm = pomo(p);
	const ex = exams(p, learnedIds(hub), DISEASES, (f, t) => focusMinBetween(pm, f, t));
	const top = el.createDiv("mp-ag-row2");
	const ab = top.createEl("button", { cls: "mp-btn mp-btn-primary" }); setIcon(ab.createSpan(), "plus"); ab.createSpan({ text: "Ujian" }); ab.onclick = () => { a.tab = "kalender"; UI.edit = newEv(addD(isoD(), 30), "ujian"); hub.renderPage(); };
	const sb = top.createEl("button", { cls: "mp-btn" }); setIcon(sb.createSpan(), "plus"); sb.createSpan({ text: "Stase" }); sb.onclick = () => { a.tab = "kalender"; const e = newEv(isoD(), "stase"); e.end = addD(isoD(), 27); e.remind = []; UI.edit = e; hub.renderPage(); };
	if (!ex.length) el.createDiv({ cls: "mp-ag-empty", text: "Belum ada ujian terjadwal. Tambahkan UKMPPD, OSCE, atau ujian stase untuk melihat hitung mundur & progres persiapan." });
	for (const x of ex) {
		const c = el.createDiv("mp-ag-exam");
		const l = c.createDiv("mp-ag-exl");
		l.createDiv({ cls: "mp-ag-exd", text: String(x.days) }); l.createDiv({ cls: "mp-small", text: x.days === 0 ? "HARI INI" : "hari lagi" });
		const b = c.createDiv("mp-grow");
		b.createDiv({ cls: "mp-ag-ext", text: x.ev.title });
		b.createDiv({ cls: "mp-ag-rs", text: `${fmtDay(x.date)}${x.ev.start ? " · " + x.ev.start : ""}${x.ev.topics?.length ? ` · ${x.ev.topics.length} sistem` : " · semua sistem"}` });
		const bar = (label: string, v: number, txt: string) => { const r = b.createDiv("mp-ag-pr"); r.createSpan({ cls: "mp-ag-prl", text: label }); const t = r.createDiv("mp-ag-prt"); t.createDiv().style.width = `${Math.round(Math.min(1, v) * 100)}%`; r.createSpan({ cls: "mp-ag-prv", text: txt }); };
		bar("Materi dipelajari", x.total ? x.learned / x.total : 0, `${x.learned}/${x.total}`);
		bar("Jam belajar", x.target ? x.hours / x.target : 0, x.target ? `${x.hours.toFixed(1)}/${x.target} j` : `${x.hours.toFixed(1)} j`);
		const ring = c.createDiv("mp-ag-pct"); ring.style.setProperty("--v", String(x.pct)); ring.setText(`${x.pct}%`);
		const left = x.total - x.learned; const perDay = Math.ceil(left / Math.max(1, x.days));
		b.createDiv({ cls: "mp-ag-plan", text: `📈 Rencana: ±${perDay} penyakit/hari${x.target ? ` · ±${Math.max(0, Math.ceil(((x.target - x.hours) * 60) / 25 / Math.max(1, x.days)))} 🍅/hari` : ""}` });
		const act = b.createDiv("mp-ag-acts");
		const go = act.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Belajar sekarang 🍅" });
		go.onclick = () => { const sg = examSuggestion(hub); const s = pomo(p); if (sg?.d) s.topic = { kind: "penyakit", id: sg.d.id, label: sg.d.name }; p.requestSave(); hub.navigate("mpomodoro" as Page); };
		const ed = act.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Edit" }); ed.onclick = () => { a.tab = "kalender"; UI.edit = { ...x.ev }; hub.renderPage(); };
	}
	// stase
	const st = currentStase(hub);
	const box = el.createDiv("mp-ag-stase");
	box.createDiv({ cls: "mp-ag-hh", text: st ? `🩺 Stase ${st.name}${st.to ? ` · s.d. ${fmtDay(st.to, { day: "numeric", month: "short" })}` : ""}` : "🩺 Stase minggu ini" });
	if (!st) { box.createDiv({ cls: "mp-small mp-muted", text: "Tambahkan acara “Stase” (mis. Stase Ilmu Kesehatan Anak, 4 minggu) atau pilih stase aktif di Logbook untuk mendapat topik & kasus harian yang relevan." }); }
	const info = st ? staseInfo(st.name) : null;
	if (info?.pages.length) { const g = box.createDiv("mp-ag-chips"); for (const pg of info.pages) { const m = PAGES[pg]; if (!m) continue; const b = g.createEl("button", { cls: "mp-ag-chip", text: m.label }); b.onclick = () => hub.navigate(pg); } }
	box.createDiv({ cls: "mp-small mp-muted", text: "Saran kasus untuk dipelajari:" });
	const cs = box.createDiv("mp-ag-cases");
	const seen = new Set<string>();
	for (let i = 0; i < 6 && cs.childElementCount < 3; i++) {
		const d = caseOfDay(hub, st?.name, i); if (seen.has(d.id)) continue; seen.add(d.id);
		const c = cs.createDiv("mp-ag-case"); c.createDiv({ cls: "mp-ag-casek", text: i === 0 ? "Kasus hari ini" : "Cadangan" }); c.createDiv({ cls: "mp-strong", text: d.name }); c.createDiv({ cls: "mp-small mp-muted", text: `SKDI ${d.lvl} · ${SKDI_SYS.find((s) => s.id === d.sys)?.name ?? d.sys}` });
		const r = c.createDiv("mp-ag-acts");
		const o = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Materi" }); o.onclick = () => openDisease(hub, d.id);
		const q = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Kuis" }); q.onclick = () => openDisease(hub, d.id, "quiz");
		const f = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "🍅" }); f.setAttr("title", "Pelajari dengan Pomodoro"); f.onclick = () => { pomo(p).topic = { kind: "penyakit", id: d.id, label: d.name }; p.requestSave(); hub.navigate("mpomodoro" as Page); };
	}
}

// ================================================================ rekap & aktivitas
function activityByDay(hub: HubView): Map<string, number> {
	const pm = pomo(hub.plugin); const m = minutesByDay(pm);
	for (const [d, n] of Object.entries(pm.reviews)) m.set(d, (m.get(d) ?? 0) + n * 2);
	const dq = (med(hub.plugin) as unknown as { dzQuiz?: Record<string, { at: number }> }).dzQuiz ?? {};
	for (const q of Object.values(dq)) { const d = isoD(q.at); m.set(d, (m.get(d) ?? 0) + 10); }
	for (const h of agenda(hub.plugin).habits) for (const d of Object.keys(h.log)) m.set(d, (m.get(d) ?? 0) + 3);
	return m;
}
export function heatmap(hub: HubView, el: HTMLElement, weeks = 26) {
	const m = activityByDay(hub);
	const wrap = el.createDiv("mp-ag-heat");
	const g = wrap.createDiv("mp-ag-hgrid"); g.style.setProperty("--w", String(weeks));
	const start = addD(weekStart(isoD()), -7 * (weeks - 1));
	for (let w = 0; w < weeks; w++) for (let i = 0; i < 7; i++) {
		const d = addD(start, w * 7 + i); const v = m.get(d) ?? 0; const fut = d > isoD();
		const c = g.createDiv("mp-ag-hc" + (fut ? " is-fut" : "")); c.setAttr("data-l", String(v === 0 ? 0 : v < 15 ? 1 : v < 40 ? 2 : v < 90 ? 3 : 4)); c.setAttr("title", `${fmtDay(d, { weekday: "short", day: "numeric", month: "short" })}: ${Math.round(v)} poin`);
	}
	const lg = wrap.createDiv("mp-ag-hleg"); lg.createSpan({ text: "Sedikit" }); for (let i = 0; i <= 4; i++) lg.createDiv({ cls: "mp-ag-hc", attr: { "data-l": String(i) } }); lg.createSpan({ text: "Banyak" });
	return streak(pomo(hub.plugin), new Map([...m.entries()].filter(([, v]) => v > 0)));
}
function rekapTab(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const top = el.createDiv("mp-ag-row2");
	const mi = top.createEl("input", { type: "month", cls: "mp-md-in" }); mi.value = UI.rekap; mi.onchange = () => { if (mi.value) { UI.rekap = mi.value; hub.renderPage(); } };
	const [y, mo] = UI.rekap.split("-").map(Number); const from = new Date(y, mo - 1, 1).getTime(), to = new Date(y, mo, 1).getTime() - 1; const fd = isoD(from), tdd = isoD(to);
	const x = (med(p) as unknown as { x?: Record<string, unknown> }).x ?? {};
	const shifts = (((x.kontak as { shifts?: { date: string; start: string; end: string; type: string }[] })?.shifts) ?? []).filter((s) => s.date >= fd && s.date <= tdd);
	const hrs = shifts.reduce((a, s) => { const [h1, m1] = s.start.split(":").map(Number), [h2, m2] = s.end.split(":").map(Number); let m = h2 * 60 + m2 - (h1 * 60 + m1); if (m <= 0) m += 1440; return a + m / 60; }, 0);
	const c = cppt(hub); const newPts = c.patients.filter((q) => q.created >= from && q.created <= to).length; const notes = c.notes.filter((n) => n.t >= from && n.t <= to).length;
	const pm = pomo(p); const fmin = focusMinBetween(pm, from, to); const ses = pm.log.filter((s) => s.phase === "focus" && s.full && s.t >= from && s.t <= to).length;
	const rev = Object.entries(pm.reviews).filter(([d]) => d >= fd && d <= tdd).reduce((a, [, n]) => a + n, 0);
	const done = jaga(p).tasks.filter((t) => t.done && (t.doneAt ?? 0) >= from && (t.doneAt ?? 0) <= to).length;
	const hb = agenda(p).habits; let hd = 0, ht = 0; for (const h of hb) for (let d = fd; d <= tdd && d <= isoD(); d = addD(d, 1)) if (habitDue(h, d)) { ht++; if (h.log[d]) hd++; }
	const dq = Object.values((med(p) as unknown as { dzQuiz?: Record<string, { at: number }> }).dzQuiz ?? {}).filter((q) => q.at >= from && q.at <= to).length;
	const g = el.createDiv("mp-ag-kpis");
	const K: [string, string, string][] = [["🏥", String(shifts.length), `shift jaga · ${hrs.toFixed(0)} jam`], ["👤", String(newPts), `pasien baru · ${notes} SOAP`], ["🍅", String(ses), `pomodoro · ${(fmin / 60).toFixed(1)} jam fokus`], ["🃏", String(rev), "kartu diulang"], ["🧠", String(dq), "kuis penyakit"], ["✅", String(done), "to-do selesai"], ["🔁", ht ? `${Math.round((hd / ht) * 100)}%` : "–", "kebiasaan tercapai"]];
	for (const [ic, n, l] of K) { const b = g.createDiv("mp-ag-kpi"); b.createDiv({ cls: "mp-ag-kpii", text: ic }); b.createDiv({ cls: "mp-ag-kpin", text: n }); b.createDiv({ cls: "mp-ag-kpil", text: l }); }
	el.createDiv({ cls: "mp-ag-hh", text: "🔥 Peta aktivitas belajar (26 minggu)" });
	const st = heatmap(hub, el);
	el.createDiv({ cls: "mp-small mp-muted", text: `Rangkaian belajar saat ini: ${st} hari. Poin = menit fokus + kartu diulang ×2 + kuis ×10 + kebiasaan ×3.` });
	const txt = [`Rekap ${MON[mo - 1]} ${y} — MedPro`, `• Jaga: ${shifts.length} shift (${hrs.toFixed(0)} jam)`, `• Pasien baru: ${newPts}; catatan SOAP: ${notes}`, `• Belajar: ${ses} pomodoro (${(fmin / 60).toFixed(1)} jam), ${rev} kartu diulang, ${dq} kuis`, `• To-do selesai: ${done}; kebiasaan tercapai: ${ht ? Math.round((hd / ht) * 100) + "%" : "–"}`, `• Rangkaian belajar: ${st} hari`].join("\n");
	const act = el.createDiv("mp-ag-acts");
	const cp = act.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Salin rekap" }); cp.onclick = () => copyText(txt, "Rekap bulanan disalin");
	const wa = act.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Bagikan WA" }); wa.onclick = () => window.open("https://wa.me/?text=" + encodeURIComponent(txt));
	const nt = act.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Simpan ke catatan logbook" });
	nt.onclick = async () => { const folder = `${p.data.settings.noteFolder || "MedPro"}/Logbook`; const f = await p.appendToNote(`${folder}/Rekap ${y}-${String(mo).padStart(2, "0")}.md`, "\n" + txt.replace(/^•/gm, "-") + "\n"); if (f) { new Notice(`📒 Rekap disimpan ke ${f.path}`); void p.openAt(f.path, 0); } };
}

// ================================================================ widget "Hari ini" (beranda)
export function todayWidget(hub: HubView, el: HTMLElement) {
	const p = hub.plugin; const a = agenda(p);
	if (!a.widget) return;
	const t = isoD();
	const box = el.createDiv("mp-tw" + (a.widgetOpen ? " is-open" : ""));
	const h = box.createDiv("mp-tw-h");
	const tog = h.createDiv({ cls: "mp-tw-tog", attr: { role: "button", tabindex: "0", "aria-expanded": String(a.widgetOpen) } });
	const trow = tog.createDiv("mp-tw-trow0"); trow.createSpan({ cls: "mp-tw-title", text: "📅 Hari ini" });
	const occ = occurrences(p, t, t, true);
	const tasks = jaga(p).tasks.filter((x) => !x.done && x.due && x.due < dOf(addD(t, 1)).getTime());
	const pm = pomo(p); const pc = todayCount(pm);
	const ex = exams(p, learnedIds(hub), DISEASES, (f, to) => focusMinBetween(pm, f, to))[0];
	const sum = tog.createDiv("mp-tw-sum");
	const chip = (txt: string, cls = "", on?: () => void) => { const c = sum.createEl(on ? "button" : "span", { cls: "mp-tw-chip " + cls, text: txt }); if (on) (c as HTMLButtonElement).onclick = (e) => { e.stopPropagation(); on(); }; return c; };
	const shift = occ.find((o) => o.kind === "jaga");
	if (shift) chip(`🏥 ${shift.title.replace(/^Jaga /, "")} ${shift.start ?? ""}`, "is-blue");
	const late = tasks.filter((x) => x.due! < Date.now()).length;
	chip(`✅ ${tasks.length} tugas${late ? ` · ${late} terlambat` : ""}`, late ? "is-red" : "");
	chip(`🍅 ${pc}/${pm.daily}`, pc >= pm.daily ? "is-green" : "");
	if (ex) chip(`📝 ${ex.ev.title.slice(0, 18)} · H-${ex.days}`, ex.days <= 7 ? "is-red" : "is-violet");
	const chev = trow.createSpan("mp-tw-chev"); setIcon(chev, "chevron-down");
	tog.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tog.click(); } };
	tog.onclick = () => { a.widgetOpen = !a.widgetOpen; p.requestSave(); box.toggleClass("is-open", a.widgetOpen); tog.setAttr("aria-expanded", String(a.widgetOpen)); };
	const cal = h.createEl("button", { cls: "mp-tw-cal", attr: { "aria-label": "Buka kalender", title: "Buka kalender" } }); setIcon(cal, "calendar-days"); cal.onclick = () => { a.tab = "kalender"; hub.navigate("magenda" as Page); };
	const body = box.createDiv("mp-tw-body");
	// strip minggu
	const ws = body.createDiv("mp-tw-week");
	const wst = weekStart(t); const wocc = occurrences(p, wst, addD(wst, 6));
	for (let i = 0; i < 7; i++) { const d = addD(wst, i); const b = ws.createEl("button", { cls: "mp-tw-wd" + (d === t ? " is-today" : "") }); b.createDiv({ cls: "mp-tw-wdn", text: WD[i] }); b.createDiv({ cls: "mp-tw-wdd", text: String(dOf(d).getDate()) }); const dots = b.createDiv("mp-tw-dots"); for (const o of wocc.filter((o) => o.date === d).slice(0, 4)) dots.createSpan().style.background = KIND[o.kind].color; b.onclick = () => { UI.day = d; a.cursor = d; a.tab = "kalender"; hub.navigate("magenda" as Page); }; }
	const cols = body.createDiv("mp-tw-cols");
	// jadwal
	const c1 = cols.createDiv("mp-tw-col"); c1.createDiv({ cls: "mp-tw-ch", text: "Jadwal" });
	const sched = occ.filter((o) => o.kind !== "tugas" && o.kind !== "konsulen");
	if (!sched.length) c1.createDiv({ cls: "mp-tw-empty", text: "Tidak ada jadwal" });
	for (const o of sched.slice(0, 5)) { const r = c1.createEl("button", { cls: "mp-tw-row" }); r.style.setProperty("--c", KIND[o.kind].color); r.createSpan({ cls: "mp-tw-rt", text: o.allDay ? "•" : o.start ?? "" }); r.createSpan({ cls: "mp-tw-rx", text: o.title }); r.onclick = () => openOcc(hub, o); }
	const now = new Date(); const nowM = now.getHours() * 60 + now.getMinutes();
	const ons = occ.filter((o) => o.kind === "konsulen" && o.start && o.stop && (() => { const [a1, b1] = o.start!.split(":").map(Number), [a2, b2] = o.stop!.split(":").map(Number); const f = a1 * 60 + b1, e = a2 * 60 + b2; return f <= e ? nowM >= f && nowM < e : nowM >= f || nowM < e; })());
	if (ons.length) c1.createDiv({ cls: "mp-tw-mini", text: `👨‍⚕️ Konsulen jaga: ${ons.slice(0, 3).map((o) => o.title).join(", ")}` });
	// tugas
	const c2 = cols.createDiv("mp-tw-col"); c2.createDiv({ cls: "mp-tw-ch", text: "Tugas" });
	if (!tasks.length) c2.createDiv({ cls: "mp-tw-empty", text: "Tidak ada tugas jatuh tempo" });
	const pts = cppt(hub).patients;
	for (const x of tasks.sort((q, r) => (q.due ?? 0) - (r.due ?? 0)).slice(0, 5)) {
		const r = c2.createDiv("mp-tw-trow" + (x.due! < Date.now() ? " is-late" : ""));
		const cb = r.createEl("input", { type: "checkbox" }); cb.onchange = () => { x.done = true; x.doneAt = Date.now(); p.requestSave(); play("correct"); r.addClass("is-done"); window.setTimeout(() => hub.renderPage(), 220); };
		r.createSpan({ cls: "mp-tw-rt", text: new Date(x.due!).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) });
		const pt = pts.find((q) => q.id === x.pid);
		r.createSpan({ cls: "mp-tw-rx", text: x.text + (pt ? ` · ${pt.name}` : "") });
	}
	const kt = pts.filter((q) => q.ctrl === t); if (kt.length) c2.createDiv({ cls: "mp-tw-mini", text: `📅 Kontrol: ${kt.map((q) => q.name).join(", ")}` });
	// belajar
	const c3 = cols.createDiv("mp-tw-col"); c3.createDiv({ cls: "mp-tw-ch", text: "Belajar" });
	const st = currentStase(hub); const cd = caseOfDay(hub, st?.name);
	const cr = c3.createEl("button", { cls: "mp-tw-row" }); cr.style.setProperty("--c", "#f59e0b"); cr.createSpan({ cls: "mp-tw-rt", text: "🩺" }); cr.createSpan({ cls: "mp-tw-rx", text: `Kasus hari ini: ${cd.name}` }); cr.onclick = () => openDisease(hub, cd.id);
	const due = dueCards(pm).length; if (due) c3.createDiv({ cls: "mp-tw-mini", text: `🃏 ${due} kartu siap diulang` });
	const ex2 = examSuggestion(hub); if (ex2?.d) { const r2 = c3.createEl("button", { cls: "mp-tw-row" }); r2.style.setProperty("--c", "#dc2626"); r2.createSpan({ cls: "mp-tw-rt", text: "📝" }); r2.createSpan({ cls: "mp-tw-rx", text: `${ex2.exam}: ${ex2.d.name}` }); r2.onclick = () => openDisease(hub, ex2.d!.id); }
	// kebiasaan
	if (a.habits.length) {
		const hr = body.createDiv("mp-tw-habits");
		for (const hb of a.habits.filter((x) => habitDue(x, t))) { const on = !!hb.log[t]; const b = hr.createEl("button", { cls: "mp-tw-hb" + (on ? " is-on" : ""), text: `${hb.icon} ${hb.name}` }); b.onclick = () => { if (on) delete hb.log[t]; else { hb.log[t] = 1; play("coin"); } p.requestSave(); b.toggleClass("is-on", !on); hub.renderPage(); }; }
	}
	void Notice;
}
