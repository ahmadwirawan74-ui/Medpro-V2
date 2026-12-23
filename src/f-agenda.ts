/** Widget "Hari ini" pada beranda lama. Halaman kalender ada di src/kal/ui. */
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { addD, agenda, dOf, exams, habitDue, isoD, KIND, occurrences } from "./agenda";
import { jaga } from "./med-jaga";
import { cppt } from "./med-cppt";
import { DISEASES } from "./med-dis";
import { med } from "./medis";
import { openDisease } from "./medis3";
import { dueCards, focusMinBetween, pomo, todayCount } from "./pomo";
import { caseOfDay, currentStase, examSuggestion } from "./study";
import { play } from "./sound";

const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const learnedIds = (hub: HubView) => ((med(hub.plugin) as unknown as { dzLearned?: string[] }).dzLearned) ?? [];
const weekStart = (d: string) => { const x = dOf(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return isoD(x); };
const bukaHari = (hub: HubView, d: string) => void import("./kal/ui/halaman").then((q) => q.bukaTgl(hub, d));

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
	for (let i = 0; i < 7; i++) { const d = addD(wst, i); const b = ws.createEl("button", { cls: "mp-tw-wd" + (d === t ? " is-today" : "") }); b.createDiv({ cls: "mp-tw-wdn", text: WD[i] }); b.createDiv({ cls: "mp-tw-wdd", text: String(dOf(d).getDate()) }); const dots = b.createDiv("mp-tw-dots"); for (const o of wocc.filter((o) => o.date === d).slice(0, 4)) dots.createSpan().style.background = KIND[o.kind].color; b.onclick = () => bukaHari(hub, d); }
	const cols = body.createDiv("mp-tw-cols");
	// jadwal
	const c1 = cols.createDiv("mp-tw-col"); c1.createDiv({ cls: "mp-tw-ch", text: "Jadwal" });
	const sched = occ.filter((o) => o.kind !== "tugas" && o.kind !== "konsulen");
	if (!sched.length) c1.createDiv({ cls: "mp-tw-empty", text: "Tidak ada jadwal" });
	for (const o of sched.slice(0, 5)) { const r = c1.createEl("button", { cls: "mp-tw-row" }); r.style.setProperty("--c", KIND[o.kind].color); r.createSpan({ cls: "mp-tw-rt", text: o.allDay ? "•" : o.start ?? "" }); r.createSpan({ cls: "mp-tw-rx", text: o.title }); r.onclick = () => bukaHari(hub, o.date); }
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
}
