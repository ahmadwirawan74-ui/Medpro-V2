/**
 * MedPro 8 — isi widget beranda. Semua angka & daftar berasal dari data pengguna atau database medis bawaan;
 * bila belum ada data, widget menampilkan keadaan kosong dengan langkah pertama yang bisa dilakukan.
 */
import { normalizePath, Notice, TFile } from "obsidian";
import { addD, agenda, dOf, exams, habitDue, isoD, KIND, occurrences } from "../agenda";
import { arenaDays, arenaStreak, arenaToday, dueCount, levelOf } from "../arena";
import { isLearned, learnedCount } from "../dz-learn";
import { DEEP, deepOf } from "../dz51/index";
import { SYMS, ddxRank, detectSyms, openDdxWith } from "../f-ddx";
import { dailyCaseInfo } from "../f-g6c";
import { openKalk } from "../kalk/ruang";
import { forecast } from "../fc/queue";
import { fcInit, fcSet, allCards, logAll, streak as fcStreak, todayCounts } from "../fc/store";
import { summary } from "../fc/stats";
import { studyDue } from "../fc/studio";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { isoDay, store } from "../kit";
import { ks } from "../klinik";
import { cppt, cpptNewNote, cpptNewPatient, cpptOpenPatient } from "../med-cppt";
import type { Disease } from "../med-dis";
import { DISEASES } from "../med-dis";
import type { Drug } from "../med-data";
import { jaga } from "../med-jaga";
import { SKDI_SYS } from "../med-skdi";
import { allDrugs, catOf, med, openDrug } from "../medis";
import { openDisease, openDiseaseSys } from "../medis3";
import { setDosisTab } from "../f-dosis2";
import { focusMinBetween, minutesByDay, mmss, onPomo, pause, PHASE, pomo, PRESETS, remaining, resume, startPhase, stop, todayCount } from "../pomo";
import { openPusat } from "../pusat";
import { autoSev } from "../rawat";
import { openPlayerQuick, rehabState, rehabWeekMin } from "../rehab/ui";
import { searchPages } from "../nav-search";
import { modColor, modIcon, modName, NAV_TREE } from "../shell/modul";
import { currentStase, examSuggestion } from "../study";
import { setHubTab } from "../tab-hub";
import { play } from "../sound";
import { activeDrafts } from "../v45";
import { drugForm } from "../ui/art";
import { PAGE_TILE, tile } from "../ui/tiles";
import { setHomeMode } from "../shell/mode";
import { dsDrawer } from "../ui/ds";
import { SYS_ICON } from "../ui/icons";
import { bars, btn, empty, heat, ib, icon, line, pane, radar, ring, seg, spark, status, tag, type Tone } from "../ui/kit8";
import { dayNumber, ofDay, PF_TIPS, PHARMA_TIPS, QUOTES } from "../ui/quotes";
import { illustrations } from "../ui/v6/illustrations";
import type { Ctx } from "./engine";

const DAY = 864e5, go = (h: HubView, p: Page) => () => h.navigate(p), sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const hm = (t: number) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
const more = (h: HTMLElement, label: string, on: () => void) => ib(h, "arrow-up-right", label, on, { cls: "is-sm" });
const sysName = (id: string) => SKDI_SYS.find((s) => s.id === id)?.name.replace(/^Sistem /, "") ?? id;
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "baru saja" : m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : m < 10080 ? `${Math.round(m / 1440)} hari lalu` : new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" }); };
const dzLine = (h: HTMLElement, hub: HubView, d: Disease, s?: string) => line(h, { icon: SYS_ICON[d.sys] ?? "stetoskop", color: modColor("medpenyakit"), t: d.name, s: s ?? sysName(d.sys), on: () => openDisease(hub, d.id), right: (r) => { if (d.icd) tag(r, d.icd.split(/[,;]/)[0].trim(), { code: true }); if (isLearned(hub, d.id)) icon(r, "check", 14); } });

// ================================================================ hari ini
export function wToday(h: HTMLElement, { hub, clinic }: Ctx) {
	const p = hub.plugin, a = agenda(p), t = isoD(), b = pane(h, { title: "Agenda hari ini", icon: "kalender", right: (r) => { ib(r, "plus", "Tambah agenda", go(hub, "magenda"), { cls: "is-sm" }); more(r, "Buka kalender", () => { a.tab = "kalender"; hub.navigate("magenda"); }); } });
	const ws = addD(t, -((dOf(t).getDay() + 6) % 7)), wk = occurrences(p, ws, addD(ws, 6)), strip = b.createDiv("mph-week");
	for (let i = 0; i < 7; i++) { const d = addD(ws, i), o = wk.filter((x) => x.date === d && x.kind !== "konsulen"), c = strip.createEl("button", { cls: "mph-wd" + (d === t ? " is-on" : ""), attr: { type: "button", "aria-label": `${dOf(d).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}, ${o.length} agenda` } }); c.createSpan({ text: dOf(d).toLocaleDateString("id-ID", { weekday: "short" }).slice(0, 3) }); c.createSpan({ cls: "n", text: String(dOf(d).getDate()) }); const k = c.createSpan("d"); for (const x of [...new Set(o.map((x) => KIND[x.kind].color))].slice(0, 3)) k.createSpan().style.background = x; c.onclick = () => { a.cursor = d; a.tab = "kalender"; hub.navigate("magenda"); }; }
	const occ = occurrences(p, t, t, true), T = b.createDiv("mph-tl"), now = new Date(), nm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
	const sched = occ.filter((o) => o.kind !== "tugas" && o.kind !== "konsulen" && (clinic || !o.pid)), due = jaga(p).tasks.filter((x) => !x.done && x.due && x.due < dOf(addD(t, 1)).getTime()).sort((x, y) => (x.due ?? 0) - (y.due ?? 0)), pts = cppt(hub).patients;
	// mode Belajar = dashboard umum: tugas yang terkait pasien diringkas jadi hitungan tanpa nama (data pendidikan & pasien tidak dicampur)
	const tasks = clinic ? due : due.filter((x) => !x.pid), ptTasks = clinic ? 0 : due.length - tasks.length;
	for (const o of sched.slice(0, 5)) { const r = T.createEl("button", { cls: "mph-ev" + (!o.allDay && (o.stop ?? o.start ?? "") < nm ? " is-past" : ""), attr: { type: "button" } }); r.style.setProperty("--mp-mod", KIND[o.kind].color); r.createSpan({ cls: "t", text: o.allDay ? "Hari ini" : o.start ?? "" }); const x = r.createSpan("x"); x.createSpan({ text: o.title }); if (o.sub) x.createSpan({ cls: "s", text: o.sub }); r.onclick = () => (o.pid ? cpptOpenPatient(hub, o.pid) : hub.navigate("magenda")); }
	for (const x of tasks.slice(0, 4)) { const late = x.due! < Date.now(), r = T.createEl("label", { cls: "mph-ev is-task" + (late ? " is-late" : "") }); r.createSpan({ cls: "t", text: hm(x.due!) }); const k = r.createEl("input", { type: "checkbox" }); const y = r.createSpan("x"); y.createSpan({ text: x.text }); const pt = pts.find((q) => q.id === x.pid); if (pt) y.createSpan({ cls: "s mpu-id", text: pt.name }); k.onchange = () => { x.done = true; x.doneAt = Date.now(); p.requestSave(); play("correct"); r.addClass("is-done"); window.setTimeout(() => { r.remove(); hub.refreshBadges(); }, 400); }; }
	if (ptTasks) line(T, { icon: "stetoskop", t: `${ptTasks} tugas klinis jatuh tempo`, s: "Rincian pasien ada di mode Klinis", on: () => { setHomeMode(hub, "clinic"); hub.renderPage(); } });
	const kt = pts.filter((q) => q.ctrl === t); if (kt.length) line(T, { icon: "kalender", t: `${kt.length} pasien kontrol hari ini`, s: clinic ? kt.map((q) => q.name).join(", ") : "Nama pasien hanya tampil di mode Klinis", on: go(hub, "mpoli") });
	const st = currentStase(hub); if (st) T.createDiv({ cls: "mpu-hint", text: `Stase ${st.name}${st.to ? `, sampai ${dOf(st.to).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}` : ""}` });
	const ex = exams(p, (med(p) as unknown as { dzLearned?: string[] }).dzLearned ?? [], DISEASES, (f, to) => focusMinBetween(pomo(p), f, to))[0];
	if (ex) { const sg = examSuggestion(hub); line(T, { icon: "kuis", color: "#dc2626", t: `${ex.ev.title}, H-${ex.days}`, s: sg?.d ? `Disarankan hari ini: ${sg.d.name}` : `${ex.learned}/${ex.total} materi dipelajari`, on: () => (sg?.d ? openDisease(hub, sg.d.id) : hub.navigate("magenda")) }); }
	if (!T.childElementCount) { const e = T.createDiv("mph-none"); e.createSpan({ text: clinic ? "Tidak ada jadwal atau tugas jatuh tempo." : "Belum ada agenda untuk hari ini." }); btn(e, "Tambah", "plus", go(hub, "magenda"), "ghost", { sm: true }); }
	const hb = a.habits.filter((x) => habitDue(x, t)); if (hb.length) { const r = b.createDiv("mph-hab"); for (const x of hb) { const on = !!x.log[t], c = r.createEl("button", { cls: "mpu-chip" + (on ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(on) }, text: x.name }); c.onclick = () => { if (x.log[t]) delete x.log[t]; else x.log[t] = Date.now(); p.requestSave(); const v = !!x.log[t]; c.toggleClass("is-on", v); c.setAttr("aria-pressed", String(v)); }; } }
}
/** Jadwal jaga: giliran berikutnya + strip 14 hari + konsulen yang sedang jaga. */
export function wShift(h: HTMLElement, { hub }: Ctx) {
	const p = hub.plugin, t = isoD(), b = pane(h, { title: "Jadwal jaga", icon: "fokus", right: (r) => more(r, "Buka jadwal jaga", go(hub, "mkontak")) }), occ = occurrences(p, t, addD(t, 13), true), N = Date.now();
	const sh = occ.filter((o) => o.kind === "jaga").sort((a, c) => a.t - c.t), nx = sh.find((o) => (o.stop && o.stop > (o.start ?? "") ? dOf(o.date).getTime() + (+o.stop.split(":")[0] * 60 + +o.stop.split(":")[1]) * 6e4 : o.t + 12 * 36e5) > N);
	if (nx) { const on = nx.t <= N, m = Math.max(0, Math.round((nx.t - N) / 6e4)), w = b.createDiv("mph-shift"); w.createDiv({ cls: "v", text: on ? "Sedang jaga" : m < 60 ? `${m} menit lagi` : m < 2880 ? `${Math.floor(m / 60)} jam ${m % 60} mnt lagi` : `${Math.ceil(m / 1440)} hari lagi` }); w.createDiv({ cls: "n", text: nx.title }); w.createDiv({ cls: "s", text: `${dOf(nx.date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })}${nx.start ? `, ${nx.start}${nx.stop ? "–" + nx.stop : ""}` : ""}` }); }
	else { const e = b.createDiv("mph-none"); e.createSpan({ text: "Belum ada jaga dalam 14 hari ke depan." }); btn(e, "Isi jadwal", "plus", go(hub, "mkontak"), "ghost", { sm: true }); }
	const s = b.createDiv({ cls: "mph-14", attr: { role: "img", "aria-label": `${sh.length} giliran jaga dalam 14 hari` } }); for (let i = 0; i < 14; i++) { const d = addD(t, i), o = sh.filter((x) => x.date === d); s.createDiv({ cls: (o.length ? "is-on " : "") + ([0, 6].includes(dOf(d).getDay()) ? "is-we" : ""), text: String(dOf(d).getDate()), attr: { title: `${dOf(d).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}${o.length ? ": " + o.map((x) => x.title).join(", ") : ""}` } }); }
	const now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), mi = (x: string) => +x.split(":")[0] * 60 + +x.split(":")[1]; const kon = occ.filter((o) => o.date === t && o.kind === "konsulen" && o.start && o.stop && (mi(o.start) <= mi(o.stop) ? nm >= mi(o.start) && nm < mi(o.stop) : nm >= mi(o.start) || nm < mi(o.stop)));
	if (kon.length) b.createDiv({ cls: "mpu-hint", text: "Konsulen jaga: " + kon.map((o) => o.title).join(", ") });
}

// ================================================================ fokus
export function wPomo(h: HTMLElement, { hub }: Ctx) {
	const p = hub.plugin, b = pane(h, { title: "Fokus", icon: "fokus", right: (r) => { ib(r, "maximize-2", "Mode fokus layar penuh", () => { if (!hub.fullMode) hub.setFull(true); hub.navigate("mpomodoro"); }, { cls: "is-sm" }); ib(r, "statistik", "Statistik fokus", go(hub, "mpomodoro"), { cls: "is-sm" }); } }), w = b.createDiv("mph-pomo"); let off: (() => void) | null = null, iv = 0, sig = "";
	const of = () => { const s = pomo(p), r = s.run; return `${!!r}|${r?.waiting}|${r?.left !== undefined}|${r?.phase}|${r?.topic?.label}|${s.preset}|${s.focus}|${todayCount(s)}`; }; let R: ReturnType<typeof ring> | null = null;
	const draw = () => {
		sig = of(); w.empty(); const s = pomo(p), r = s.run, left = r ? (r.waiting ? r.total : remaining(r)) : s.focus * 6e4, run = !!r && !r.waiting && r.left === undefined;
		R = ring(w, r && !r.waiting ? 1 - left / r.total : 0, { size: 88, w: 7, big: mmss(left), tone: r && r.phase !== "focus" ? "green" : "", label: "Sisa waktu" }); const t = w.createDiv("mph-pomo-t");
		t.createDiv({ cls: "n", text: !r ? "Siap mulai" : r.waiting ? "Lanjut ke sesi berikutnya?" : r.left !== undefined ? "Dijeda" : PHASE[r.phase].label + (r.topic ? `: ${r.topic.label}` : "") }); t.createDiv({ cls: "s", text: `${todayCount(s)} dari ${s.daily} sesi, ${Math.round(focusMinBetween(s, sod(), Date.now()))} menit hari ini` });
		const c = t.createDiv("mph-pomo-c"); btn(c, !r ? "Mulai" : r.waiting ? "Lanjut" : run ? "Jeda" : "Lanjutkan", run ? "pause" : "play", () => { if (!r) startPhase(p, "focus", 0); else if (run) pause(p); else resume(p); }, run ? "" : "primary", { sm: true }); if (r) ib(c, "rotate-ccw", "Hentikan & atur ulang", () => stop(p), { cls: "is-sm" });
		else seg(c, PRESETS.slice(0, 3).map(([id]) => [id, id] as const), s.preset, (v) => { const x = PRESETS.find((q) => q[0] === v)!; s.preset = x[0]; s.focus = x[1]; s.short = x[2]; s.long = x[3]; p.requestSave(); draw(); }, "Durasi fokus/istirahat");
	}; draw();
	const stopAll = () => { window.clearInterval(iv); off?.(); off = null; }; off = onPomo(() => { if (!w.isConnected) stopAll(); else if (of() !== sig) draw(); });
	iv = window.setInterval(() => { if (!w.isConnected) { stopAll(); return; } const r = pomo(p).run; if (r && !r.waiting && r.left === undefined) R?.set(1 - remaining(r) / r.total, mmss(remaining(r))); }, 1000);
}

// ================================================================ akses cepat
const Q_LEARN: Page[] = ["medpenyakit", "medobat", "medresep", "medanat", "medpf", "medtools", "medlab", "medekg", "migd", "medinter", "medtox", "mprosedur"], Q_CLIN: Page[] = ["mpasien", "medcppt", "medresep", "mdosis", "medlab", "medtools", "medobat", "medinter", "migd", "msurat"];
const qKey = (c: boolean) => "medpro-6-links-" + (c ? "clinic" : "learn");
export function quickOf(hub: HubView, clinic: boolean): Page[] { let v: unknown = null; try { v = hub.app.loadLocalStorage(qKey(clinic)); } catch { /* */ } const L = Array.isArray(v) ? [...new Set(v.filter((x): x is Page => typeof x === "string" && x !== "med" && !!PAGES[x as Page]))].slice(0, 12) : []; return L.length ? L : clinic ? Q_CLIN : Q_LEARN; }
export function wQuick(h: HTMLElement, { hub, clinic }: Ctx) {
	const B = !!h.closest(".mph-skin-b"); // tampilan B: kepala "Akses cepat" + tautan Atur, ubin besar 6 kolom
	if (B) { h.addClass("mpb-tile"); h.addClass("mpb-quick"); const t = h.createDiv("mpb-th"); const k = t.createSpan({ cls: "mpb-k", text: "Akses cepat" }); k.style.setProperty("--c", "#4f46e5"); const a = t.createEl("button", { cls: "mpb-lnk", text: "Atur", attr: { type: "button" } }); a.onclick = () => quickEdit(hub, clinic); }
	const g = h.createEl("nav", { cls: "mph-quick", attr: { "aria-label": "Akses cepat" } });
	for (const pg of quickOf(hub, clinic)) { const b = g.createEl("button", { cls: "mph-q", attr: { type: "button", title: PAGES[pg]!.desc } }); b.style.setProperty("--mp-mod", modColor(pg)); { const ic = b.createSpan("mph-q-ic"); if (!PAGE_TILE[pg] || !tile(ic, PAGE_TILE[pg], B ? 52 : 34)) icon(ic, modIcon(pg), 24); else b.addClass("has-tile"); } b.createSpan({ cls: "mph-q-t", text: modName(pg) }); const n = hub.badge(pg); if (n) b.createSpan({ cls: "mph-q-n", text: n }); b.onclick = go(hub, pg); }
	if (B) return;
	const all = g.createEl("button", { cls: "mph-q is-all", attr: { type: "button", title: "Semua fitur MedPro" } }); { const ic = all.createSpan("mph-q-ic"); if (!tile(ic, "cari", 34)) icon(ic, "layout-grid", 22); } all.createSpan({ cls: "mph-q-t", text: "Semua fitur" }); all.onclick = () => openPusat(hub);
	const e = g.createEl("button", { cls: "mph-q is-add", attr: { type: "button", title: "Atur akses cepat" } }); icon(e.createSpan("mph-q-ic"), "pencil", 18); e.createSpan({ cls: "mph-q-t", text: "Atur" }); e.onclick = () => quickEdit(hub, clinic);
}
function quickEdit(hub: HubView, clinic: boolean) {
	dsDrawer(hub.contentEl, "Atur akses cepat", (b, close) => {
		let L = [...quickOf(hub, clinic)]; const top = b.createDiv("mph-qe-h"), n = top.createSpan("mpu-hint"), A = top.createDiv("mpu-actrow"); const cur = b.createDiv("mph-qe"); const inp = b.createEl("input", { type: "search", attr: { placeholder: "Cari modul untuk ditambahkan", "aria-label": "Cari modul untuk ditambahkan" } }); const res = b.createDiv("mph-qe");
		btn(A, "Bawaan", "rotate-ccw", () => { L = [...(clinic ? Q_CLIN : Q_LEARN)]; draw(); }, "ghost", { sm: true }); btn(A, "Simpan", "check", () => { hub.app.saveLocalStorage(qKey(clinic), L); close(); hub.renderPage(); }, "primary", { sm: true });
		const draw = () => {
			n.setText(`${L.length} dari 12 pintasan`); cur.empty(); L.forEach((p, i) => line(cur, { icon: modIcon(p), color: modColor(p), t: modName(p), right: (r) => { const mv = (d: number) => { const j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; draw(); }; ib(r, "arrow-up", "Naikkan", () => mv(-1), { cls: "is-sm" }); ib(r, "arrow-down", "Turunkan", () => mv(1), { cls: "is-sm" }); ib(r, "x", "Hapus", () => { L.splice(i, 1); draw(); }, { cls: "is-sm" }); } }));
			res.empty(); const q = inp.value.trim(), hit = (q ? searchPages(q) : NAV_TREE.flatMap((c) => c.subs.flatMap((s) => s[1]))).filter((p) => !L.includes(p) && p !== "med").slice(0, q ? 14 : 8); for (const p of hit) line(res, { icon: modIcon(p), color: modColor(p), t: modName(p), right: (r) => void ib(r, "plus", "Tambahkan", () => { if (L.length >= 12) { new Notice("Maksimal 12 pintasan"); return; } L.push(p); draw(); }, { cls: "is-sm" }) });
		}; inp.oninput = draw; draw();
	});
}

// ================================================================ lanjutkan & riwayat
export function wResume(h: HTMLElement, { hub }: Ctx) {
	const m = med(hub.plugin), rec = (m.disRecent ?? []).map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is Disease => !!d), dr = activeDrafts(hub), b = pane(h, { title: "Lanjutkan", icon: "buku", right: (r) => more(r, "Semua penyakit", go(hub, "medpenyakit")) });
	const IC: Record<string, string> = { rx: "resep", cppt: "dokumen", ronde: "bed", racik: "lab", puyer: "lab" };
	for (const d of dr.slice(0, 3)) line(b, { icon: IC[d.k] ?? "dokumen", color: modColor(d.page as Page), t: d.t, s: d.s || "Draf belum selesai", cls: "is-draft", on: () => (d.go ? d.go() : hub.navigate(d.page as Page)), right: "Draf" });
	const top = rec[0]; if (top) { const n = DEEP[top.id]?.nar?.[0] ?? top.def, c = b.createEl("button", { cls: "mph-cont", attr: { type: "button" } }); icon(c.createSpan("mph-cont-ic"), SYS_ICON[top.sys] ?? "stetoskop", 30); const t = c.createSpan("mph-cont-t"); t.createSpan({ cls: "n", text: top.name }); const k = t.createSpan("k"); if (top.icd) tag(k, top.icd.split(/[,;]/)[0].trim(), { code: true }); tag(k, top.lvl, { code: true, title: "Tingkat kompetensi SKDI" }); const z = (m as unknown as { dzQuiz?: Record<string, { best: number }> }).dzQuiz?.[top.id]; if (z) tag(k, `Kuis ${Math.round(z.best)}%`); t.createSpan({ cls: "s", text: n.split(/(?<=[.;])\s/)[0] }); c.onclick = () => openDisease(hub, top.id); }
	for (const d of rec.slice(1, 4)) dzLine(b, hub, d); if (!rec.length && !dr.length) { const d = diseaseOfDay(); empty(b, "buku", "Mulai dari satu penyakit", "Materi yang Anda buka akan muncul di sini.", { label: d.name, on: () => openDisease(hub, d.id) }); }
}
export function wRecent(h: HTMLElement, { hub }: Ctx) {
	const m = med(hub.plugin), all = allDrugs(hub.plugin), b = pane(h, { title: "Terakhir dibuka", icon: "history" }); let n = 0;
	for (const p of (hub.navData.recentPages as Page[]).filter((x) => PAGES[x] && x !== "med").slice(0, 4)) { n++; line(b, { icon: modIcon(p), color: modColor(p), t: modName(p), on: go(hub, p) }); }
	for (const id of m.recent.slice(0, 3)) { const d = all.find((x) => x.id === id); if (d) { n++; line(b, { icon: "obat", color: modColor("medobat"), t: d.name, s: d.cls, on: () => openDrug(hub, d.id) }); } } if (!n) empty(b, "history", "Belum ada riwayat");
}
export function wPinned(h: HTMLElement, { hub }: Ctx) {
	const m = med(hub.plugin), all = allDrugs(hub.plugin), F = hub.navData.favPages, b = pane(h, { title: "Tersemat", icon: "bintang", color: "", right: (r: HTMLElement) => more(r, "Semua favorit", go(hub, "mfavorit")) } as never), g = b.createDiv("mph-pins"); const pin = (ic: string, c: string, t: string, on: () => void) => { const x = g.createEl("button", { cls: "mph-pin", attr: { type: "button" } }); x.style.setProperty("--mp-mod", c); icon(x, ic, 15); x.createSpan({ text: t }); x.onclick = on; };
	for (const p of F) pin(modIcon(p), modColor(p), modName(p), go(hub, p)); for (const id of (m.disFav ?? []).slice(0, 8)) { const d = DISEASES.find((x) => x.id === id); if (d) pin(SYS_ICON[d.sys] ?? "stetoskop", modColor("medpenyakit"), d.name, () => openDisease(hub, d.id)); } for (const id of m.fav.slice(0, 8)) { const d = all.find((x) => x.id === id); if (d) pin("obat", modColor("medobat"), d.name, () => openDrug(hub, d.id)); }
	if (!g.childElementCount) { g.remove(); empty(b, "bintang", "Belum ada yang disematkan", "Tekan ikon bintang di halaman, penyakit, atau obat."); }
}

// ================================================================ materi harian
const POOL4 = DISEASES.filter((d) => /^(4|3)/.test(d.lvl) && DEEP[d.id]);
export const diseaseOfDay = (off = 0): Disease => { const P = POOL4.length ? POOL4 : DISEASES; return P[(dayNumber() * 37 + off * 101) % P.length]; };
export function wDisease(h: HTMLElement, { hub }: Ctx) {
	let off = 0; const b = pane(h, { title: "Penyakit hari ini", icon: "virus", right: (r) => ib(r, "shuffle", "Penyakit lain", () => { off++; draw(); }, { cls: "is-sm" }) }), w = b.createDiv();
	const draw = () => {
		w.empty(); const d = diseaseOfDay(off), v = deepOf(d), t = w.createDiv("mph-day"); icon(t.createSpan("mph-day-ic"), SYS_ICON[d.sys] ?? "stetoskop", 38); const x = t.createDiv("mph-day-t"); x.createDiv({ cls: "n", text: d.name }); if (d.en && d.en !== d.name) x.createDiv({ cls: "s", text: d.en }); const k = x.createDiv("k"); if (d.icd) tag(k, d.icd, { code: true }); tag(k, d.lvl, { code: true, title: "Tingkat kompetensi SKDI" }); tag(k, sysName(d.sys));
		w.createDiv({ cls: "mph-day-p", text: d.def }); const f = d.rujuk?.[0] ?? v.x.pearl[0]; if (f) { const r = w.createDiv("mph-day-f" + (d.rujuk?.length ? " is-red" : "")); icon(r, d.rujuk?.length ? "triangle-alert" : "lightbulb", 14); r.createSpan({ text: (d.rujuk?.length ? "Rujuk bila " : "") + f }); }
		const a = w.createDiv("mpu-actrow"); btn(a, "Baca materi", "", () => openDisease(hub, d.id), "soft", { sm: true }); btn(a, "Diagnosis banding", "", () => hub.navigate("mddx"), "ghost", { sm: true });
	}; draw();
}
export function wDrug(h: HTMLElement, { hub }: Ctx) {
	const all = allDrugs(hub.plugin).filter((d) => !d.custom && d.ind.length && d.warn.length); let off = 0; const b = pane(h, { title: "Obat hari ini", icon: "obat", right: (r) => ib(r, "shuffle", "Obat lain", () => { off++; draw(); }, { cls: "is-sm" }) }), w = b.createDiv();
	const draw = () => { w.empty(); const d = all[(dayNumber() * 13 + off * 47) % all.length], t = w.createDiv("mph-day"); t.createSpan("mph-day-ic").appendChild(drugForm(`${d.preps[0]?.label ?? ""} ${d.preps[0]?.form ?? ""}`, "mph-form")); const x = t.createDiv("mph-day-t"); x.createDiv({ cls: "n", text: d.name }); x.createDiv({ cls: "s", text: d.cls }); const kv = w.createDiv("mph-kv"); const row = (k: string, v: string | undefined, red = false) => { if (!v) return; const r = kv.createDiv(red ? "is-red" : ""); r.createSpan({ text: k }); r.createSpan({ text: v }); }; row("Indikasi", d.ind.slice(0, 3).join(", ")); row("Perhatian", d.warn[0], true); row("Kehamilan", d.preg); btn(w.createDiv("mpu-actrow"), "Monografi & dosis", "", () => openDrug(hub, d.id), "soft", { sm: true }); }; draw();
}
export function wCase(h: HTMLElement, { hub }: Ctx) {
	const c = dailyCaseInfo(hub), b = pane(h, { title: "Kasus klinis hari ini", icon: "kuis", right: (r) => { if (c.streak) tag(r, `${c.streak} hari beruntun`, { tone: "amber" }); more(r, "Semua kasus", go(hub, "mkasus")); } }); const k = b.createDiv("mph-case"); k.createDiv({ cls: "k", text: c.sp }); k.createDiv({ cls: "v", text: c.v }); const a = b.createDiv("mpu-actrow"); if (c.done) { status(a, c.done.score === c.done.n ? "green" : "amber", `Skor ${c.done.score}/${c.done.n}`); btn(a, "Lihat pembahasan", "", go(hub, "mkasus"), "soft", { sm: true }); } else { btn(a, "Kerjakan kasus", "", go(hub, "mkasus"), "mod", { sm: true }); a.createSpan({ cls: "mpu-hint", text: `${c.n} pertanyaan` }); }
}
export function wTip(h: HTMLElement, { hub }: Ctx) {
	type K = "mutiara" | "obat" | "pf" | "kutipan"; let kind: K = "mutiara", off = 0; const ids = Object.keys(DEEP).filter((id) => DEEP[id].pearl?.length && DISEASES.some((d) => d.id === id)); const w = h.createDiv("mph-tip"), hd = w.createDiv("mph-tip-h"); seg(hd, [["mutiara", "Mutiara klinis"], ["obat", "Farmakoterapi"], ["pf", "Pemeriksaan"], ["kutipan", "Kutipan"]] as const, kind as K, (v) => { kind = v; off = 0; draw(); }, "Jenis tips", "is-line"); const p = w.createDiv("mph-tip-p"), f = w.createDiv("mph-tip-f");
	const draw = () => { p.empty(); f.empty(); let t = ""; if (kind === "mutiara") { const id = ids[(dayNumber() + off) % ids.length], d = DISEASES.find((x) => x.id === id)!; t = DEEP[id].pearl![off % DEEP[id].pearl!.length]; const a = f.createEl("button", { cls: "mph-link", text: d.name, attr: { type: "button" } }); a.onclick = () => { (hub.plugin.data as { dashPearl?: string }).dashPearl = isoD(); hub.plugin.requestSave(); openDisease(hub, d.id); }; } else { const L = kind === "obat" ? PHARMA_TIPS : kind === "pf" ? PF_TIPS : QUOTES; t = ofDay(L, off); f.createSpan({ cls: "mpu-hint", text: kind === "obat" ? "Prinsip umum farmakoterapi" : kind === "pf" ? "Tips pemeriksaan fisik" : "Kutipan hari ini" }); } p.setText(t); const r = f.createSpan("mph-tip-a"); ib(r, "copy", "Salin", () => { void navigator.clipboard?.writeText(t); new Notice("Tips disalin"); }, { cls: "is-sm" }); ib(r, "arrow-right", "Tips berikutnya", () => { off++; draw(); }, { cls: "is-sm" }); }; draw();
}
/** Pencarian gejala → peringkat diagnosis (mesin yang sama dengan Diagnosis banding). */
export function wSymptom(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Cari dari gejala", icon: "pasien", right: (r) => more(r, "Diagnosis banding lengkap", go(hub, "mddx")) }), inp = b.createEl("input", { type: "search", cls: "mph-sy-in", attr: { placeholder: "mis. demam, ruam, nyeri sendi", "aria-label": "Gejala pasien, pisahkan dengan koma", "data-nosave": "1" } }), try0 = b.createDiv("mph-try"), out = b.createDiv();
	for (const w of ["demam ruam nyeri sendi", "batuk sesak demam", "nyeri dada keringat dingin", "kejang demam"]) { const c = try0.createEl("button", { cls: "mpu-chip", text: w, attr: { type: "button" } }); c.onclick = () => { inp.value = w; draw(); inp.focus(); }; }
	const draw = () => {
		out.empty(); const q = inp.value.trim(), s = q.length > 2 ? detectSyms(q) : []; try0.toggleClass("is-hidden", !!s.length); if (!s.length) { if (q.length > 3) out.createDiv({ cls: "mpu-hint", text: "Gejala belum dikenali. Coba istilah lain, misalnya “sesak”, “ruam”, atau “muntah”." }); return; }
		const k = out.createDiv("mph-try"); for (const id of s) tag(k, SYMS.find((x) => x.id === id)?.l ?? id, { tone: "blue" }); const R = ddxRank(s).slice(0, 5), mx = Math.max(1, ...R.map((r) => r.score)); for (const r of R) { const x = out.createEl("button", { cls: "mph-dd" + (r.urgent ? " is-urgent" : ""), attr: { type: "button" } }); x.createSpan("b").style.width = `${(r.score / mx) * 100}%`; const t = x.createSpan("n"); if (r.urgent) icon(t, "triangle-alert", 13); t.createSpan({ text: r.d.name }); x.createSpan({ cls: "c", text: `${r.hit.length}/${s.length}` }); x.onclick = () => openDisease(hub, r.d.id); }
		const a = out.createDiv("mpu-actrow"); btn(a, "Lengkapi di diagnosis banding", "", () => openDdxWith(hub, s), "soft", { sm: true }); a.createSpan({ cls: "mpu-hint", text: "Urutan kecocokan, bukan diagnosis." });
	}; let t = 0; inp.oninput = () => { window.clearTimeout(t); t = window.setTimeout(draw, 160); };
}

// ================================================================ progres belajar
export function wReview(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Ulangan flashcard", icon: "kartu", right: (r) => more(r, "Studio Flashcard", go(hub, "mflash")) }), w = b.createDiv("mph-rev"); w.createDiv({ cls: "mpu-hint", text: "Memuat jadwal kartu…" });
	void fcInit(hub.plugin).then(() => {
		if (!w.isConnected) return; w.empty(); const s = summary(fcSet().leech), due = s.due + s.dueNow, tc = todayCounts(), f = forecast(allCards() as never, 7) as number[]; if (!s.total) { empty(w, "kartu", "Belum ada kartu", "Buat kartu dari penyakit, obat, atau catatan; jadwal ulangnya diatur otomatis.", { label: "Susun dek pertama", on: go(hub, "mflash") }); return; }
		const t = w.createDiv("mph-rev-t"), n = t.createDiv("mph-num"); n.createSpan({ cls: "v", text: String(due) }); n.createSpan({ cls: "u", text: due ? "kartu jatuh tempo" : "semua beres" }); t.createDiv({ cls: "mpu-hint", text: `${tc.rev} ulangan hari ini, retensi ${Math.round(s.retention * 100)}%, ${fcStreak()} hari beruntun` });
		bars(w, f.slice(0, 7).map((x, i) => ({ l: i ? new Date(Date.now() + i * DAY).toLocaleDateString("id-ID", { weekday: "short" }).slice(0, 2) : "Kini", n: x, on: !i, t: `${i ? `${i} hari lagi` : "Hari ini"}: ${x} kartu` })), { h: 54 }); btn(b.createDiv("mpu-actrow"), due ? "Mulai ulangan" : "Buka studio", due ? "play" : "", () => (due ? void studyDue(hub) : hub.navigate("mflash")), due ? "mod" : "soft", { sm: true });
	}).catch(() => { w.empty(); empty(w, "triangle-alert", "Jadwal kartu gagal dimuat"); });
}
export function wXp(h: HTMLElement, { hub }: Ctx) {
	const x = arenaToday(hub), st = arenaStreak(hub), lv = levelOf(x.total), b = pane(h, { title: "Latihan minggu ini", icon: "statistik", right: (r) => more(r, "Kuis & latihan", go(hub, "mlatihan")) }), t = b.createDiv("mph-num"); t.createSpan({ cls: "v", text: String(x.xp) }); t.createSpan({ cls: "u", text: `dari ${x.goal} XP hari ini` });
	const D = arenaDays(hub, 7); bars(b, D.map((d, i) => ({ l: dOf(d.d).toLocaleDateString("id-ID", { weekday: "short" }).slice(0, 2), n: d.xp, on: i === 6, t: `${dOf(d.d).toLocaleDateString("id-ID", { weekday: "long" })}: ${d.xp} XP` })), { h: 62, goal: x.goal }); b.createDiv({ cls: "mpu-hint", text: `Jenjang ${lv.n} ${lv.name}, ${lv.into}/${lv.need} XP${st ? `, ${st} hari beruntun` : ""}` });
}
export function wPlan(h: HTMLElement, { hub }: Ctx) {
	const p = hub.plugin, D = p.data as { dashPearl?: string }, due = (["penyakit", "obat", "pf", "prosedur"] as const).reduce((a, d) => a + dueCount(hub, d), 0), x = arenaToday(hub), pm = pomo(p), dz = diseaseOfDay(); const L = [
		{ t: due ? `Ulang ${due} kartu latihan` : "Kartu latihan sudah beres", s: "Pengulangan berjarak", d: !due, go: go(hub, "mlatihan") }, { t: `Capai ${x.goal} XP latihan`, s: `${x.xp} XP hari ini`, d: x.xp >= x.goal, go: go(hub, "mlatihan") }, { t: "Satu sesi fokus", s: `${todayCount(pm)} dari ${pm.daily} sesi`, d: todayCount(pm) >= 1, go: () => { if (!pm.run) startPhase(p, "focus", 0); hub.navigate("mpomodoro"); } }, { t: `Baca ${dz.name}`, s: "Penyakit hari ini", d: D.dashPearl === isoD(), go: () => { D.dashPearl = isoD(); p.requestSave(); openDisease(hub, dz.id); } }];
	const n = L.filter((i) => i.d).length, b = pane(h, { title: "Rencana belajar", icon: "toga", right: (r) => void r.createSpan({ cls: "mph-frac", text: `${n}/${L.length}` }) }); for (const i of L) { const r = line(b, { t: i.t, s: i.s, on: i.go, cls: "is-step" + (i.d ? " is-done" : "") }); const k = r.createSpan("mph-ck"); if (i.d) icon(k, "check", 12); r.prepend(k); }
}
let SPAN: 7 | 30 | 365 = 30;
export function wInsight(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Progres per sistem", icon: "statistik", right: (r) => void seg(r, [["7", "7 hari"], ["30", "30 hari"], ["365", "1 tahun"]] as const, String(SPAN) as "7", (v) => { SPAN = +v as 7; draw(); }, "Rentang waktu", "is-sm") }), w = b.createDiv(); const L = new Set((med(hub.plugin) as unknown as { dzLearned?: string[] }).dzLearned ?? []), S = SKDI_SYS.map((s) => { const a = DISEASES.filter((d) => d.sys === s.id); return { id: s.id, n: sysName(s.id), all: a.length, got: a.filter((d) => L.has(d.id)).length }; }).filter((s) => s.all);
	const draw = () => {
		w.empty(); const days = arenaDays(hub, SPAN * 2), cur = days.slice(SPAN), prev = days.slice(0, SPAN), xp = cur.reduce((a, d) => a + d.xp, 0), xp0 = prev.reduce((a, d) => a + d.xp, 0), mn = Math.round(focusMinBetween(pomo(hub.plugin), sod() - (SPAN - 1) * DAY, Date.now())); const k = w.createDiv("mph-kpi"); const kp = (v: string, l: string, s = "") => { const x = k.createDiv(); x.createDiv({ cls: "v", text: v }); x.createDiv({ cls: "l", text: l }); if (s) x.createDiv({ cls: "s", text: s }); };
		kp(`${learnedCount(hub)}/${DISEASES.length}`, "penyakit dipelajari"); kp(String(xp), "XP latihan", xp0 ? `${xp >= xp0 ? "+" : "−"}${Math.abs(Math.round(((xp - xp0) / xp0) * 100))}% dari periode lalu` : ""); kp(mn >= 60 ? `${Math.floor(mn / 60)} j ${mn % 60} m` : `${mn} mnt`, "waktu fokus");
		const g = w.createDiv("mph-ins"); radar(g, S.slice(0, 12).map((s) => ({ l: s.n.split(/[ ,&]/)[0].slice(0, 11), v: s.got / s.all, t: `${s.n}: ${s.got}/${s.all}` }))); const r = g.createDiv("mph-sys"); for (const s of [...S].sort((a, c) => a.got / a.all - c.got / c.all).slice(0, 6)) { const x = r.createEl("button", { cls: "mph-sy", attr: { type: "button", title: `${s.got} dari ${s.all} dipelajari` } }); icon(x, SYS_ICON[s.id] ?? "stetoskop", 15); x.createSpan({ cls: "n", text: s.n }); const z = x.createSpan("b").createSpan(); z.style.width = `${(s.got / s.all) * 100}%`; x.createSpan({ cls: "c", text: `${Math.round((s.got / s.all) * 100)}%` }); x.onclick = () => openDiseaseSys(hub, s.id); }
	}; draw();
}
export function wHeat(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Peta aktivitas belajar", icon: "kalender", right: (r) => more(r, "Rekap di kalender", go(hub, "magenda")) }), w = b.createDiv("mph-heat"); const draw = () => { w.empty(); const xp = new Map(arenaDays(hub, 200).map((d) => [d.d, d.xp])), mn = minutesByDay(pomo(hub.plugin)); let fc: Map<string, number[]> | null = null; try { fc = logAll(); } catch { /* belum dimuat */ } const val = (d: string) => Math.round((xp.get(d) ?? 0) + (mn.get(d) ?? 0) + (() => { const v = fc?.get(d); return v ? v[0] + v[1] + v[2] + v[3] : 0; })()); heat(w, val, 26, { unit: "poin (XP, menit fokus, ulangan kartu)" }); let n = 0, tot = 0; for (let i = 0; i < 182; i++) { const v = val(addD(isoD(), -i)); if (v) { n++; tot += v; } } const f = w.createDiv("mph-heat-f"); f.createSpan({ text: n ? `${n} hari aktif dalam 26 minggu, ${tot.toLocaleString("id-ID")} poin` : "Belum ada aktivitas tercatat. Kuis, flashcard, dan sesi fokus akan mewarnai kalender ini." }); const s = f.createSpan("mph-heat-k"); s.createSpan({ text: "Sedikit" }); for (let i = 0; i < 5; i++) s.createSpan("mpu-heat-c l" + i); s.createSpan({ text: "Banyak" }); }; draw(); void fcInit(hub.plugin).then(() => { if (w.isConnected) draw(); }).catch(() => undefined);
}

// ================================================================ klinis
export function wClinic(h: HTMLElement, { hub }: Ctx) {
	const V = ks(hub).visits, N = Date.now(), igd = V.filter((v) => v.unit === "igd" && !v.dispo && v.status !== "selesai"), crit = igd.filter((v) => (v.tri ?? 5) <= 2).length, late = igd.reduce((n, v) => n + (v.timers ?? []).filter((t: { done?: number; start: number; min: number }) => !t.done && t.start + t.min * 6e4 < N).length, 0), poli = V.filter((v) => v.unit === "poli"), wait = poli.filter((v) => v.status === "tunggu" && N - v.t < DAY).length, done = poli.filter((v) => v.status === "selesai" && isoDay(new Date(v.t)) === isoDay()).length, c = cppt(hub), t = isoDay(), ctl = c.patients.filter((p) => !p.done && p.ctrl && p.ctrl <= t && p.ctrl >= isoDay(new Date(N - 30 * DAY))).length, act = c.patients.filter((p) => !p.done).length, T = jaga(hub.plugin).tasks.filter((x) => !x.done), tl = T.filter((x) => x.due && x.due < N).length;
	const s = h.createDiv({ cls: "mph-strip", attr: { role: "list", "aria-label": "Status klinik hari ini" } }); const m = (ic: string, v: number, l: string, sub: string, tone: Tone, on: () => void) => { const b = s.createEl("button", { cls: "mph-m" + (tone ? " is-" + tone : ""), attr: { type: "button", role: "listitem" } }); icon(b.createSpan("mph-m-ic"), ic, 22); const x = b.createSpan("mph-m-t"); x.createSpan({ cls: "v", text: String(v) }); x.createSpan({ cls: "l", text: l }); const z = b.createSpan({ cls: "s" }); if (tone) icon(z, "triangle-alert", 12); z.createSpan({ text: sub }); b.onclick = on; };
	m("pasien", act, "pasien dirawat", "CPPT aktif", "", go(hub, "medcppt")); m("ambulans", igd.length, "di IGD", crit ? `${crit} prioritas T1–T2` : "papan IGD", crit ? "red" : "", () => { setHubTab(hub, "igd", "papan"); hub.navigate("migd"); }); m("fokus", late, "timer terlambat", late ? "segera periksa" : "tepat waktu", late ? "red" : "", () => { setHubTab(hub, "igd", "timer"); hub.navigate("migd"); }); m("komunitas", wait, "menunggu poli", `${done} selesai hari ini`, "", () => { setHubTab(hub, "poli", "antrean"); hub.navigate("mpoli"); }); m("kalender", ctl, "jadwal kontrol", "hari ini & terlewat", "", () => { setHubTab(hub, "poli", "kontrol"); hub.navigate("mpoli"); }); m("kuis", T.length, "tugas jaga", tl ? `${tl} terlambat` : "belum selesai", tl ? "amber" : "", () => { setHubTab(hub, "rawat", "tugas"); hub.navigate("medcppt"); });
}
export function wPatients(h: HTMLElement, { hub }: Ctx) {
	const c = cppt(hub), A = c.patients.filter((x) => !x.done), last = (id: string) => c.notes.filter((n) => n.pid === id).sort((a, b) => b.t - a.t)[0], b = pane(h, { title: "Pasien aktif", icon: "pasien", right: (r) => { ib(r, "user-plus", "Pasien baru", () => cpptNewPatient(hub), { cls: "is-sm" }); more(r, "Semua pasien", go(hub, "medcppt")); } }); if (!A.length) { empty(b, "pasien", "Belum ada pasien aktif", "Tambahkan pasien untuk mencatat SOAP, visite, dan serah terima.", { label: "Tambah pasien", icon: "user-plus", on: () => cpptNewPatient(hub) }); return; }
	const R = A.map((p) => ({ p, s: autoSev(hub, p.id), n: last(p.id) })).sort((x, y) => (y.s.score ?? -1) - (x.s.score ?? -1)); for (const { p, s, n } of R.slice(0, 6)) { const tone: Tone = s.score === null ? "slate" : s.score >= 7 ? "red" : s.score >= 5 ? "amber" : "green", r = b.createDiv("mph-pt"); const o = r.createEl("button", { cls: "mph-pt-o", attr: { type: "button" } }); const k = o.createSpan({ cls: "mph-news is-" + tone, attr: { title: s.score === null ? "Belum ada tanda vital lengkap" : `NEWS2 ${s.score}` } }); k.createSpan({ cls: "v", text: s.score === null ? "–" : String(s.score) }); k.createSpan({ cls: "l", text: "NEWS2" }); const t = o.createSpan("mpu-line-t"); t.createSpan({ cls: "mpu-line-n mpu-id", text: p.name }); t.createSpan({ cls: "mpu-line-s", text: [p.room ? `${p.room}${p.bed ? " " + p.bed : ""}` : "", n?.dx.map((x) => x.name).join("; ") || "belum ada diagnosis"].filter(Boolean).join(", ") }); o.createSpan({ cls: "mpu-line-r", text: n ? ago(n.t) : "" }); o.onclick = () => cpptOpenPatient(hub, p.id); ib(r, "file-pen-line", "Tulis SOAP " + p.name, () => cpptNewNote(hub, p.id), { cls: "is-sm" }); } if (R.length > 6) line(b, { t: `${R.length - 6} pasien lain`, on: go(hub, "medcppt"), cls: "is-more" });
}
export function wTasks(h: HTMLElement, { hub }: Ctx) {
	const J = jaga(hub.plugin), b = pane(h, { title: "Tugas klinis", icon: "kuis", right: (r) => more(r, "Semua tugas", () => { setHubTab(hub, "rawat", "tugas"); hub.navigate("medcppt"); }) }), w = b.createDiv(), P = cppt(hub).patients; const draw = () => { w.empty(); const T = J.tasks.filter((x) => !x.done).sort((a, c) => (a.due ?? 9e15) - (c.due ?? 9e15)); if (!T.length) { w.createDiv({ cls: "mpu-hint", text: "Tidak ada tugas tertunda." }); } for (const x of T.slice(0, 6)) { const late = !!x.due && x.due < Date.now(), r = w.createEl("label", { cls: "mph-ev is-task" + (late ? " is-late" : "") }); const k = r.createEl("input", { type: "checkbox" }), t = r.createSpan("x"); t.createSpan({ text: x.text }); const pt = P.find((q) => q.id === x.pid); const s = [pt?.name, x.due ? (late ? "terlambat, " : "") + new Date(x.due).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""].filter(Boolean).join(" · "); if (s) t.createSpan({ cls: "s", text: s }); k.onchange = () => { x.done = true; x.doneAt = Date.now(); hub.plugin.requestSave(); play("correct"); r.addClass("is-done"); window.setTimeout(() => { draw(); hub.refreshBadges(); }, 350); }; } }; draw();
	const f = b.createDiv("mph-add"), i = f.createEl("input", { type: "text", attr: { placeholder: "Tugas baru, lalu Enter", "aria-label": "Tugas klinis baru", "data-nosave": "1" } }); i.onkeydown = (e) => { if (e.key !== "Enter" || !i.value.trim()) return; J.tasks.unshift({ id: Date.now().toString(36), text: i.value.trim(), t: Date.now(), pri: "normal" }); i.value = ""; hub.plugin.requestSave(); draw(); hub.refreshBadges(); };
}
export function wEmergency(h: HTMLElement, { hub }: Ctx) {
	const g = h.createEl("nav", { cls: "mph-em", attr: { "aria-label": "Gawat darurat" } }); for (const [p, t, s] of [["mdarurat", "Code Blue", "timer RJP & obat"], ["mresus", "Resusitasi", "dewasa, anak, neonatus"], ["malgo", "Algoritme", "aritmia, anafilaksis, KAD"], ["migd", "Triase & papan IGD", "ABCDE, tindakan, disposisi"], ["mdosis", "Dosis darurat", "per berat badan"], ["medtox", "Antidot", "keracunan & overdosis"]] as [Page, string, string][]) { const b = g.createEl("button", { attr: { type: "button" } }); icon(b, modIcon(p), 24); const x = b.createSpan("t"); x.createSpan({ text: t }); x.createSpan({ cls: "s", text: s }); b.onclick = () => { if (p === "mdosis") setDosisTab(hub, "darurat"); hub.navigate(p); }; }
}

// ================================================================ obat, penyakit, kalkulator
const CD = [/^parasetamol|^paracetamol/i, /^amoksisilin\b|^amoxicillin\b/i, /^omeprazol/i, /^metformin/i, /^amlodipin/i, /^setirizin|^cetirizin/i, /^ibuprofen/i], CZ = [/^tuberkulosis/i, /diabetes mel/i, /^hipertensi/i, /dengue/i, /^pneumonia/i, /^asma/i, /^gastritis|dispepsia/i];
export function wDrugs(h: HTMLElement, { hub }: Ctx) {
	const m = med(hub.plugin), all = allDrugs(hub.plugin), mine = [...m.fav, ...m.recent.filter((x) => !m.fav.includes(x))].map((id) => all.find((d) => d.id === id)).filter((d): d is Drug => !!d), own = mine.length >= 3, L = own ? mine.slice(0, 5) : CD.map((r) => all.find((d) => r.test(d.name))).filter((d): d is Drug => !!d).slice(0, 5), b = pane(h, { title: own ? "Obat favorit & terakhir" : "Obat sering dipakai", icon: "obat", right: (r) => more(r, "Semua obat", go(hub, "medobat")) }); for (const d of L) { const r = line(b, { t: d.name, s: d.cls, color: catOf(d.cat)?.color ?? modColor("medobat"), on: () => openDrug(hub, d.id), right: d.preps[0]?.label?.match(/\d[\d.,]*\s?(mg|g|mcg|µg|IU|mL|%)(\/\d*\s?mL)?/i)?.[0] ?? "" }); const k = r.createSpan("mpu-line-ic"); k.appendChild(drugForm(`${d.preps[0]?.label ?? ""} ${d.preps[0]?.form ?? ""}`, "mph-form is-sm")); r.prepend(k); }
}
export function wCommon(h: HTMLElement, { hub }: Ctx) { const b = pane(h, { title: "Penyakit tersering", icon: "virus", right: (r) => more(r, "Semua penyakit", go(hub, "medpenyakit")) }); for (const re of CZ.slice(0, 6)) { const d = DISEASES.find((x) => re.test(x.name)); if (d) dzLine(b, hub, d); } }
export function wCalc(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Kalkulator cepat", icon: "kalkulator", right: (r) => more(r, "Semua kalkulator", go(hub, "medtools")) }), g = b.createDiv("mph-calc"); for (const [ic, t, s, f] of [["gizi", "IMT & BSA", "antropometri", () => openKalk(hub, "imt")], ["bayi", "Dosis anak", "mg/kg ke mL", go(hub, "mdosis")], ["ginjal", "eGFR & CrCl", "fungsi ginjal", () => openKalk(hub, "ginjal")], ["paru", "CURB-65", "pneumonia", () => openKalk(hub, "s-curb65")], ["infus", "Tetesan infus", "mL/jam, tts/menit", () => openKalk(hub, "tetes")], ["otak", "GCS", "kesadaran", () => openKalk(hub, "gcs")]] as [string, string, string, () => void][]) { const x = g.createEl("button", { attr: { type: "button" } }); icon(x, ic, 20); const y = x.createSpan("t"); y.createSpan({ text: t }); y.createSpan({ cls: "s", text: s }); x.onclick = f; }
}

// ================================================================ catatan
export function wNote(h: HTMLElement, { hub }: Ctx) {
	const s = store(hub, "home7note", () => ({ txt: "", upd: 0 })); let st: HTMLElement; const b = pane(h, { title: "Catatan cepat", icon: "pencil", right: (r) => { st = r.createSpan({ cls: "mpu-hint", text: s.upd ? `Tersimpan ${ago(s.upd)}` : "" }); } }), ta = b.createEl("textarea", { cls: "mph-note", attr: { rows: "5", placeholder: "Pengingat, daftar tugas, atau ide belajar", "aria-label": "Catatan cepat", "data-nosave": "1" } }); ta.value = s.txt; let t = 0; ta.oninput = () => { st.setText("Menyimpan…"); window.clearTimeout(t); t = window.setTimeout(() => { s.txt = ta.value; s.upd = Date.now(); hub.plugin.requestSave(); st.setText("Tersimpan"); }, 500); };
	const a = b.createDiv("mpu-actrow"); btn(a, "Simpan ke vault", "file-down", async () => { const x = ta.value.trim(); if (!x) { new Notice("Catatan masih kosong"); return; } const dir = normalizePath((hub.plugin.data.settings.noteFolder || "MedPro") + "/Catatan"), path = normalizePath(dir + "/Catatan cepat.md"), v = hub.plugin.app.vault; try { if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir).catch(() => undefined); const ln = `\n## ${new Date().toLocaleString("id-ID")}\n${x}\n`, f = v.getAbstractFileByPath(path); if (f && "extension" in f) await v.append(f as TFile, ln); else await v.create(path, "# Catatan cepat MedPro\n" + ln); new Notice("Disimpan ke " + path); } catch (e) { new Notice("Gagal menyimpan: " + (e as Error).message); } }, "", { sm: true }); btn(a, "Kosongkan", "", () => { const o = ta.value; if (!o) return; ta.value = s.txt = ""; s.upd = Date.now(); hub.plugin.requestSave(); st.setText("Dikosongkan"); }, "ghost", { sm: true });
}
export function wNotes(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Catatan terbaru", icon: "buku", right: (r) => more(r, "Rak buku & catatan", go(hub, "mrak")) }), root = normalizePath(hub.plugin.data.settings.noteFolder || "MedPro"), F = hub.app.vault.getMarkdownFiles(), inb = F.filter((f) => f.path.startsWith(root + "/") && !/\/(Kartu|Sinkron|Data)\//.test(f.path)), L = (inb.length >= 3 ? inb : F).sort((a, c) => c.stat.mtime - a.stat.mtime).slice(0, 5); if (!L.length) { empty(b, "buku", "Belum ada catatan", "Catatan Obsidian yang baru diubah akan muncul di sini."); return; } for (const f of L) line(b, { icon: "dokumen", color: modColor("mrak"), t: f.basename, s: f.parent?.path && f.parent.path !== "/" ? f.parent.path : "Vault", right: ago(f.stat.mtime), on: () => void hub.app.workspace.getLeaf(true).openFile(f) });
}

// ================================================================ jelajah organ
const ORG: { l: string; sys: string; img: number; dz: RegExp[]; tools: [Page, string][] }[] = [
	{ l: "Jantung", sys: "kardio", img: 0, dz: [/^gagal jantung/i, /fibrilasi atrium/i, /stemi|infark miokard/i, /^hipertensi/i], tools: [["medekg", "EKG"], ["mkardio", "Hipertensi & HF"], ["mauskultasi", "Auskultasi"]] },
	{ l: "Paru", sys: "respirasi", img: 1, dz: [/^pneumonia/i, /^tuberkulosis/i, /^asma/i, /ppok|paru obstruktif/i], tools: [["mparu", "Asma & PPOK"], ["mventilator", "Ventilator"], ["mauskultasi", "Auskultasi"]] },
	{ l: "Otak", sys: "saraf", img: 2, dz: [/^stroke|infark serebral/i, /^epilepsi/i, /^meningitis/i, /^migren/i], tools: [["mneuro", "Lesi neurologis"], ["mneurodx", "Lokalisasi"], ["mdermatom", "Dermatom"]] },
]; let ORGN = 0;
export function wAtlas(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Jelajah organ", icon: "tubuh", cls: "mph-atlas", right: (r) => btn(r, "Atlas 3D", "", go(hub, "medanat"), "ghost", { sm: true }) }), w = b.createDiv("mph-org"), L = w.createDiv("mph-org-l"), img = L.createEl("img", { attr: { alt: "", draggable: "false" } }), R = w.createDiv("mph-org-r"); const s = L.createDiv(); let x0 = 0; L.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true }); L.addEventListener("touchend", (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) { ORGN = (ORGN + (d < 0 ? 1 : 2)) % 3; draw(); } }, { passive: true });
	const draw = () => { const o = ORG[ORGN]; img.src = illustrations[o.img]; s.empty(); seg(s, ORG.map((x, i) => [String(i), x.l, SYS_ICON[x.sys]] as const), String(ORGN), (v) => { ORGN = +v; draw(); }, "Organ"); R.empty(); R.createDiv({ cls: "mpu-hint", text: "Materi" }); for (const re of o.dz) { const d = DISEASES.find((x) => x.sys === o.sys && re.test(x.name)) ?? DISEASES.find((x) => re.test(x.name)); if (d) dzLine(R, hub, d, undefined).querySelector(".mpu-line-s")?.remove(); } R.createDiv({ cls: "mpu-hint", text: "Alat" }); const t = R.createDiv("mph-pins"); for (const [p, l] of o.tools) { const x = t.createEl("button", { cls: "mph-pin", attr: { type: "button" } }); x.style.setProperty("--mp-mod", modColor(p)); icon(x, modIcon(p), 15); x.createSpan({ text: l }); x.onclick = go(hub, p); } }; draw();
}

// ================================================================ rehab & ruang kerja
export function wRehab(h: HTMLElement, { hub }: Ctx) {
	const s = rehabState(hub), b = pane(h, { title: "Rehab & olahraga", icon: "rehab", right: (r) => more(r, "Buka Rehab & olahraga", go(hub, "mrehab")) }), w = b.createDiv("mph-pomo"); ring(w, Math.min(1, rehabWeekMin(hub) / Math.max(1, s.target)), { size: 76, w: 7, big: String(rehabWeekMin(hub)), small: `/${s.target} mnt`, label: "Menit aktif minggu ini" }); const t = w.createDiv("mph-pomo-t"); t.createDiv({ cls: "n", text: s.title }); t.createDiv({ cls: "s", text: s.sub }); btn(t.createDiv("mph-pomo-c"), s.act, "play", () => openPlayerQuick(hub), "mod", { sm: true });
}
export function wSpaces(h: HTMLElement, { hub }: Ctx) { const g = h.createEl("nav", { cls: "mph-spaces", attr: { "aria-label": "Ruang kerja" } }); for (const c of NAV_TREE) { const b = g.createEl("button", { attr: { type: "button" } }); b.style.setProperty("--mp-mod", modColor(c.subs[0][1][0])); icon(b, c.icon, 20); b.createSpan({ cls: "n", text: c.t }); b.createSpan({ cls: "c", text: String(c.subs.reduce((a, s) => a + s[1].length, 0)) }); b.onclick = () => openPusat(hub, c.id); } }
void spark; void dsDrawer;
