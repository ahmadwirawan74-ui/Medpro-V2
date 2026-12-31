/**
 * MedPro 3.8 — Segmen IGD: papan pasien langsung (geser kartu antarkolom), triase cepat yang langsung membuka rekam
 * pasien, primary survey ABCDE interaktif, grafik tanda vital + NEWS2/PEWS, penanda waktu kritis dengan bunyi,
 * lembar resusitasi (code blue), bundel kegawatan berdosis BB, catatan tindakan (ICD-9-CM), disposisi otomatis,
 * serah terima SBAR, dan rekap.
 */
import { dsToast } from "./ui/ds";
import { Menu, Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { ikutPasien, pakaiPasien } from "./padu/pasien";
import { isianObjek, penunjukPasien } from "./shell/state";
import { tabHub, setHubTab } from "./tab-hub";
import { isoDay, btn, copy, lineChart, mmss, ticker, uid } from "./kit";
import { play } from "./sound";
import { cppt } from "./med-cppt";
import { openSurat } from "./f-surat";
import { rxFromVisit } from "./rx-pro";
import { ddxFromVisit } from "./f-ddx";
import { ABCDE, BUNDLES, ESI_Q, PROC_T, RES_OPTS, TIMERS, eduFor, f0, f1 } from "./igd-data";
import { beratDosis, DISPO_NAME, Dispo, KVit, STATUS_NAME, TRI, Visit, activeIgd, ageText, ageYears, dur, ewsOf, hm, ks, logEv, losOf, newPatient, newVisit, ptOf, sbar, shareWa, sv, toCppt, visitSummary, vitLine, weightOf } from "./klinik";
import { NewPt, chips, dxPicker, ewsChip, flash, inp, patientField, renderRekap, ring, sect, setRing, vitForm } from "./klinik-ui";

const COLS: [string, string, string][] = [["baru", "🆕", "Baru / triase"], ["obs", "👀", "Observasi"], ["lab", "🧪", "Tunggu penunjang"], ["konsul", "📞", "Konsul / kamar"], ["siap", "✅", "Siap keluar"]];
const U = { adding: false, f: { name: "", sex: "" as "L" | "P" | "", age: "", allergy: "", pid: "" } as NewPt, cc: "", bed: "", tri: 0, esi: [-1, -1] as number[], res: [] as string[], proc: "", pv: {} as Record<string, string>, bun: "sepsis", tmp: {} as Record<string, number>, dispo: "" as Dispo | "", dTo: "", dNote: "", dCtrl: "", note: "" }; isianObjek("igd", U, "proc pv bun tmp dispo dTo dNote dCtrl note");
const CC = ["Nyeri dada", "Sesak napas", "Demam", "Nyeri perut", "Muntah/diare", "Penurunan kesadaran", "Kejang", "Lemah sebelah", "Luka/trauma", "KLL", "Perdarahan", "Gatal/bengkak (alergi)", "Nyeri kepala", "Hamil/perdarahan"];

/** 3.11: buka IGD langsung ke tab/bundel/form tertentu (dari Pusat Gawat Darurat, beranda, dll.). */
export function igdOpen(hub: HubView, o: { tab?: string; bun?: string; add?: boolean; cc?: string } = {}) {
	if (o.bun) U.bun = o.bun;
	if (o.add) { U.adding = true; if (o.cc) U.cc = o.cc; }
	setHubTab(hub, "igd", o.tab ?? (o.bun ? "bundel" : "papan"));
	hub.scrollTopNext = true; hub.navigate("migd");
}
export function renderIgd(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const act = activeIgd(hub);
	const late = act.reduce((n, v) => n + v.timers.filter((t) => !t.done && t.start + t.min * 60000 < Date.now()).length, 0);
	tabHub(hub, el, {
		key: "igd", title: "IGD", icon: "siren", color: "#dc2626",
		patient: (bar) => { bar.addClass("mp-gd-link"); bar.setText("🆘 Pusat Gawat Darurat"); bar.onclick = () => hub.navigate("mgadar"); },
		sub: "Papan pasien, triase → rekam, ABCDE, TTV + NEWS2, timer kritis, code blue, bundel, tindakan, disposisi & SBAR",
		tabs: [
			{ id: "papan", emoji: "🗂️", label: "Papan IGD", desc: "Pasien aktif & triase", icon: "kanban", badge: act.length ? String(act.length) : undefined, render: board },
			{ id: "pasien", emoji: "🩺", label: "Rekam pasien", desc: "ABCDE · TTV · tindakan", icon: "user", render: patient },
			{ id: "bundel", emoji: "🧰", label: "Bundel", desc: "Sepsis, SKA, stroke…", icon: "list-checks", render: bundles },
			{ id: "resus", emoji: "💓", label: "Code blue", desc: "Lembar resusitasi", icon: "heart-pulse", badge: s.resus?.on ? "●" : undefined, render: resus },
			{ id: "timer", emoji: "⏱️", label: "Timer kritis", desc: "Semua pasien", icon: "timer", badge: late ? `${late}!` : undefined, render: timersAll },
			{ id: "sbar", emoji: "🔁", label: "Serah terima", desc: "SBAR otomatis", icon: "repeat", render: handover },
			{ id: "rekap", emoji: "📊", label: "Rekap", desc: "Harian & bulanan", icon: "bar-chart-3", render: (h, e) => renderRekap(h, e, "igd") },
		],
	});
	// pengingat timer berbunyi selama halaman IGD terbuka
	ticker(el, 5000, () => alarm(hub));
}
function alarm(hub: HubView) {
	for (const v of activeIgd(hub)) for (const t of v.timers) {
		if (t.done || t.rung || t.start + t.min * 60000 > Date.now()) continue;
		t.rung = true; sv(hub); play("chime");
		new Notice(`⏰ ${ptOf(hub, v.pid)?.name ?? "Pasien"}: ${t.label} jatuh tempo`, 8000);
	}
}
penunjukPasien("igd", (hub, pid) => { const s = ks(hub), v = s.visits.find((x) => x.id === s.sel); if (v?.pid === pid) return; s.sel = s.visits.find((x) => x.pid === pid && x.unit === "igd" && !x.dispo)?.id ?? ""; });
const openPt = (hub: HubView, id: string, sub?: string) => { const s = ks(hub); s.sel = id; if (sub) s.sub = sub; setHubTab(hub, "igd", "pasien"); sv(hub); hub.scrollTopNext = true; hub.renderPage(); };
export function startTimer(v: Visit, k: string, label?: string, min?: number) {
	const p = TIMERS.find((x) => x.k === k);
	if (v.timers.some((t) => t.k === k && !t.done)) return false;
	v.timers.push({ id: uid(), k, label: label ?? p?.t ?? k, start: Date.now(), min: min ?? p?.min ?? 15 });
	logEv(v, `⏱️ Timer: ${label ?? p?.t ?? k}`);
	return true;
}

// ================================================================== PAPAN
function board(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const act = activeIgd(hub);
	const stats = el.createDiv("mp-igd-stats");
	const st = (e: string, v: string, l: string, c = "") => { const d = stats.createDiv("mp-igd-stat" + (c ? " is-" + c : "")); d.createSpan({ cls: "mp-igd-stat-e", text: e }); d.createSpan({ cls: "mp-igd-stat-v", text: v }); d.createSpan({ cls: "mp-igd-stat-l", text: l }); };
	st("👥", String(act.length), "aktif");
	const crit = act.filter((v) => (v.tri ?? 5) <= 2).length; st("🔴", String(crit), "T1–T2", crit ? "red" : "");
	const warn = act.filter((v) => ewsOf(hub, v)?.tone === "red").length; st("📉", String(warn), "EWS tinggi", warn ? "red" : "");
	const long = act.filter((v) => losOf(v) > 4 * 3600000).length; st("⌛", String(long), "> 4 jam", long ? "amber" : "");
	const tribar = el.createDiv("mp-igd-tribar");
	TRI.forEach((t, i) => { const n = act.filter((v) => v.tri === i + 1).length; const x = tribar.createDiv("mp-igd-trib"); x.style.setProperty("--tc", t.c); x.style.flex = String(Math.max(n, 0.35)); x.setText(n ? `T${i + 1} · ${n}` : `T${i + 1}`); x.toggleClass("is-zero", !n); });

	const addB = el.createEl("button", { cls: "mp-igd-add" + (U.adding ? " is-open" : ""), text: U.adding ? "✕ Tutup form" : "＋ Pasien datang (triase cepat)" });
	addB.onclick = () => { U.adding = !U.adding; hub.renderPage(); };
	if (U.adding) addForm(hub, el);

	if (!act.length && !U.adding) {
		const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "🛏️" }); e.createDiv({ cls: "mp-strong", text: "IGD kosong" }); e.createDiv({ cls: "mp-kl-muted", text: "Tekan “Pasien datang” — triase dalam 20 detik, lalu rekam pasien langsung terbuka." });
	}
	const kb = el.createDiv("mp-igd-kanban");
	const live: [HTMLElement, Visit][] = [];
	for (const [k, e, l] of COLS) {
		const col = kb.createDiv("mp-igd-col"); col.dataset.st = k;
		const h = col.createDiv("mp-igd-col-h");
		const list = act.filter((v) => (v.status in STATUS_NAME ? v.status : "baru") === k).sort((a, b) => (a.tri ?? 9) - (b.tri ?? 9) || a.t - b.t);
		h.createSpan({ text: `${e} ${l}` }); h.createSpan({ cls: "mp-igd-col-n", text: String(list.length) });
		const body = col.createDiv("mp-igd-col-b");
		if (!list.length) body.createDiv({ cls: "mp-igd-drop", text: "Geser kartu ke sini" });
		for (const v of list) live.push([card(hub, body, v), v]);
	}
	ticker(el, 30000, () => { for (const [c, v] of live) { c.querySelector(".mp-igd-los")?.setText(dur(losOf(v))); c.toggleClass("is-long", losOf(v) > 4 * 3600000); } });
	const done = ks(hub).visits.filter((v) => v.unit === "igd" && v.dispo && Date.now() - v.dispo.t < 12 * 3600000);
	if (done.length) {
		const c = sect(el, "🚪", "Keluar dari IGD (12 jam terakhir)", `${done.length} pasien`);
		for (const v of done) {
			const pt = ptOf(hub, v.pid);
			const r = c.createDiv("mp-igd-out");
			r.createSpan({ cls: "mp-igd-out-d", text: DISPO_NAME[v.dispo!.k] });
			r.createSpan({ cls: "mp-strong", text: pt?.name ?? "?" });
			r.createSpan({ cls: "mp-kl-muted", text: `${hm(v.dispo!.t)} · ${dur(losOf(v))}` });
			r.onclick = () => openPt(hub, v.id, "dispo");
		}
	}
	void s;
}
function card(hub: HubView, el: HTMLElement, v: Visit): HTMLElement {
	const pt = ptOf(hub, v.pid);
	const t = TRI[(v.tri ?? 5) - 1];
	const c = el.createDiv("mp-igd-card" + (losOf(v) > 4 * 3600000 ? " is-long" : ""));
	c.style.setProperty("--tc", t.c);
	const top = c.createDiv("mp-igd-card-top");
	top.createSpan({ cls: "mp-igd-tri", text: `T${v.tri ?? "?"}` });
	if (v.bed) top.createSpan({ cls: "mp-igd-bed", text: `🛏 ${v.bed}` });
	top.createSpan({ cls: "mp-igd-los", text: dur(losOf(v)) });
	const grip = top.createSpan({ cls: "mp-igd-grip", text: "⋮⋮", attr: { title: "Tahan & geser ke kolom lain" } });
	c.createDiv({ cls: "mp-igd-name", text: pt?.name ?? "?" });
	c.createDiv({ cls: "mp-igd-meta", text: [[pt?.sex, ageText(pt)].filter(Boolean).join(" "), pt?.allergy && "⚠ " + pt.allergy].filter(Boolean).join(" · ") || "—" });
	if (v.cc) c.createDiv({ cls: "mp-igd-cc", text: v.cc });
	const bot = c.createDiv("mp-igd-card-bot");
	ewsChip(bot, ewsOf(hub, v));
	const next = v.timers.filter((x) => !x.done).sort((a, b) => a.start + a.min * 6e4 - (b.start + b.min * 6e4))[0];
	if (next) { const due = next.start + next.min * 6e4 - Date.now(); bot.createSpan({ cls: "mp-igd-tm" + (due < 0 ? " is-late" : ""), text: `⏱ ${due < 0 ? "terlambat " + mmss(-due) : mmss(due)}` }); }
	if (v.procs.length) bot.createSpan({ cls: "mp-igd-chip", text: `🛠 ${v.procs.length}` });
	if (v.dx.length) bot.createSpan({ cls: "mp-igd-chip", text: v.dx[0].name.slice(0, 22) });
	const mv = bot.createEl("button", { cls: "mp-igd-mv", text: "Pindah ▸" });
	mv.onclick = (e) => {
		e.stopPropagation();
		const m = new Menu();
		for (const [k, ic, l] of COLS) if (k !== v.status) m.addItem((i) => i.setTitle(`${ic} ${l}`).onClick(() => move(hub, v, k)));
		m.addSeparator();
		m.addItem((i) => i.setTitle("🚪 Disposisi…").onClick(() => openPt(hub, v.id, "dispo")));
		m.showAtMouseEvent(e);
	};
	c.onclick = () => openPt(hub, v.id);
	drag(hub, c, grip, v);
	return c;
}
function move(hub: HubView, v: Visit, st: string) {
	if (v.status === st) return;
	v.status = st; logEv(v, `Status → ${STATUS_NAME[st]}`); sv(hub); hub.renderPage();
}
/** Geser kartu dengan pointer (jalan di mouse & layar sentuh). */
function drag(hub: HubView, c: HTMLElement, grip: HTMLElement, v: Visit) {
	grip.onclick = (e) => e.stopPropagation();
	grip.onpointerdown = (e) => {
		e.preventDefault(); e.stopPropagation();
		const r = c.getBoundingClientRect();
		const ghost = c.cloneNode(true) as HTMLElement; ghost.addClass("mp-igd-ghost");
		ghost.style.width = r.width + "px"; ghost.style.left = r.left + "px"; ghost.style.top = r.top + "px";
		document.body.appendChild(ghost); c.addClass("is-dragging");
		const dx = e.clientX - r.left, dy = e.clientY - r.top;
		let over: HTMLElement | null = null;
		const mvh = (ev: PointerEvent) => {
			ghost.style.left = ev.clientX - dx + "px"; ghost.style.top = ev.clientY - dy + "px";
			ghost.style.display = "none"; const t = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null; ghost.style.display = "";
			const col = t?.closest<HTMLElement>(".mp-igd-col") ?? null;
			if (col !== over) { over?.removeClass("is-over"); col?.addClass("is-over"); over = col; }
			const kb = c.closest<HTMLElement>(".mp-igd-kanban"); if (kb) { const kr = kb.getBoundingClientRect(); if (ev.clientX > kr.right - 30) kb.scrollLeft += 12; else if (ev.clientX < kr.left + 30) kb.scrollLeft -= 12; }
		};
		const up = () => {
			window.removeEventListener("pointermove", mvh); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
			ghost.remove(); c.removeClass("is-dragging"); over?.removeClass("is-over");
			if (over?.dataset.st && over.dataset.st !== v.status) { play("click"); move(hub, v, over.dataset.st); }
		};
		window.addEventListener("pointermove", mvh); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
	};
}

// ------------------------------------------------------------------ triase cepat
function addForm(hub: HubView, el: HTMLElement) {
	const w = el.createDiv("mp-igd-form");
	w.createDiv({ cls: "mp-igd-form-t", text: "1 · Identitas" });
	patientField(hub, w, U.f, () => { /* data di U */ });
	w.createDiv({ cls: "mp-igd-form-t", text: "2 · Keluhan utama" });
	const ccIn = inp(w, "", U.cc, "Ketik keluhan atau pilih di bawah", (v) => { U.cc = v; }, "mp-kl-grow");
	chips(w, CC, (t) => U.cc.includes(t), (t) => { U.cc = U.cc.includes(t) ? U.cc.replace(t, "").replace(/^,\s*|,\s*,|,\s*$/g, "").trim() : (U.cc ? U.cc + ", " : "") + t; ccIn.value = U.cc; suggest(); });
	const r = w.createDiv("mp-kl-ptf-r");
	inp(r, "Bed / ruang", U.bed, "mis. 3 / resus", (v) => { U.bed = v; }, "mp-kl-w110");
	w.createDiv({ cls: "mp-igd-form-t", text: "3 · Triase (ATS)" });
	const help = w.createDiv("mp-igd-esi");
	const tg = w.createDiv("mp-igd-trigrid");
	const draw = () => {
		tg.empty();
		TRI.forEach((t, i) => {
			const b = tg.createEl("button", { cls: "mp-igd-trib-b" + (U.tri === i + 1 ? " is-on" : "") + (sug === i + 1 && U.tri !== i + 1 ? " is-sug" : "") });
			b.style.setProperty("--tc", t.c);
			b.createDiv({ cls: "mp-igd-trib-l", text: t.l });
			b.createDiv({ cls: "mp-igd-trib-s", text: t.s });
			b.createDiv({ cls: "mp-igd-trib-x", text: t.ex });
			b.onclick = () => { U.tri = i + 1; draw(); };
		});
	};
	let sug = 0;
	const suggest = () => {
		help.empty();
		help.createDiv({ cls: "mp-igd-esi-h", text: "🧭 Bantu tentukan (ESI) — jawab cepat:" });
		ESI_Q.forEach((q, qi) => {
			const row = help.createDiv("mp-igd-esi-q");
			const tx = row.createDiv(); tx.createDiv({ cls: "mp-strong", text: q.q }); tx.createDiv({ cls: "mp-kl-muted", text: q.s });
			const yn = row.createDiv("mp-kl-seg");
			for (const [val, l] of [[1, "Ya"], [0, "Tidak"]] as const) { const b = yn.createEl("button", { cls: "mp-kl-seg-b" + (U.esi[qi] === val ? " is-on" : ""), text: l }); b.onclick = () => { U.esi[qi] = val; suggest(); }; }
		});
		if (U.esi[0] === 0 && U.esi[1] === 0) {
			help.createDiv({ cls: "mp-strong", text: "Perkiraan sumber daya yang dibutuhkan:" });
			chips(help, RES_OPTS, U.res, (t) => { U.res = U.res.includes(t) ? U.res.filter((x) => x !== t) : [...U.res, t]; suggest(); });
		}
		sug = U.esi[0] === 1 ? 1 : U.esi[1] === 1 ? 2 : U.esi[0] === 0 && U.esi[1] === 0 ? (U.res.length >= 2 ? 3 : U.res.length === 1 ? 4 : 5) : 0;
		if (/nyeri dada|penurunan kesadaran|lemah sebelah|kejang/i.test(U.cc) && (!sug || sug > 2)) sug = 2;
		if (sug) { const x = help.createDiv("mp-igd-esi-r"); x.style.setProperty("--tc", TRI[sug - 1].c); x.setText(`Saran: ${TRI[sug - 1].l} (${TRI[sug - 1].s})`); const b = x.createEl("button", { text: "Pakai" }); b.onclick = () => { U.tri = sug; draw(); }; }
		draw();
	};
	suggest();
	const go = w.createEl("button", { cls: "mp-kl-cta is-wide", text: "Masukkan ke IGD & buka rekam →" });
	go.onclick = () => {
		if (!U.f.name.trim() && !U.f.pid) { new Notice("Isi nama pasien (atau 'Tn. X' bila belum diketahui)."); return; }
		if (!U.tri) { new Notice("Pilih kategori triase."); return; }
		const pid = U.f.pid || newPatient(hub, { name: U.f.name, sex: U.f.sex, age: U.f.age, allergy: U.f.allergy, room: "IGD" }).id;
		const pt = ptOf(hub, pid); if (pt) { pt.room = "IGD"; pt.done = false; if (U.f.allergy) pt.allergy = U.f.allergy; }
		const v = newVisit(hub, pid, "igd", { cc: U.cc, tri: U.tri, bed: U.bed, status: U.tri <= 2 ? "obs" : "baru" });
		if (U.tri <= 2) startTimer(v, "ttv15");
		if (/nyeri dada/i.test(U.cc)) startTimer(v, "ekg");
		if (/lemah sebelah/i.test(U.cc)) startTimer(v, "ct");
		play("coin");
		U.adding = false; U.f = { name: "", sex: "", age: "", allergy: "", pid: "" }; U.cc = ""; U.bed = ""; U.tri = 0; U.esi = [-1, -1]; U.res = [];
		ks(hub).sub = "abcde";
		openPt(hub, v.id);
	};
}

// ================================================================== REKAM PASIEN
const SUBS: [string, string, string][] = [["abcde", "🅰️", "ABCDE"], ["ttv", "📈", "TTV & EWS"], ["timer", "⏱️", "Timer"], ["tindakan", "🛠️", "Tindakan"], ["dx", "🏷️", "Diagnosis & terapi"], ["dispo", "🚪", "Disposisi"], ["log", "🕘", "Log"]];
function patient(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const v = s.visits.find((x) => x.id === s.sel && x.unit === "igd"); if (v && !v.dispo) ikutPasien(hub, v.pid, "v:" + v.id);
	if (!v) {
		const act = activeIgd(hub);
		if (!act.length) { const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "🩺" }); e.createDiv({ text: "Belum ada pasien aktif." }); btn(e, "Tambah pasien di Papan IGD", "plus", () => { U.adding = true; setHubTab(hub, "igd", "papan"); hub.renderPage(); }, "primary"); return; }
		el.createDiv({ cls: "mp-kl-h", text: "Pilih pasien" });
		const g = el.createDiv("mp-igd-pick");
		for (const x of act) card(hub, g, x);
		return;
	}
	const pt = ptOf(hub, v.pid);
	const t = TRI[(v.tri ?? 5) - 1];
	const e = ewsOf(hub, v);
	const hero = el.createDiv("mp-igd-hero"); hero.style.setProperty("--tc", t.c);
	const hl = hero.createDiv("mp-igd-hero-l");
	const tri = hl.createEl("button", { cls: "mp-igd-hero-tri", text: `T${v.tri ?? "?"}`, attr: { title: "Ubah triase" } });
	tri.onclick = (ev) => { const m = new Menu(); TRI.forEach((x, i) => m.addItem((it) => it.setTitle(x.l).setChecked(v.tri === i + 1).onClick(() => { logEv(v, `Triase ulang: ${TRI[v.tri! - 1]?.l ?? "-"} → ${x.l}`); v.tri = i + 1; sv(hub); hub.renderPage(); }))); m.showAtMouseEvent(ev); };
	const ht = hl.createDiv();
	ht.createDiv({ cls: "mp-igd-hero-n", text: pt?.name ?? "?" });
	ht.createDiv({ cls: "mp-igd-hero-m", text: `${[pt?.sex, ageText(pt)].filter(Boolean).map((x) => x + " · ").join("")}RM ${pt?.rm ?? "-"}${v.bed ? " · 🛏 " + v.bed : ""}` });
	if (pt?.allergy) ht.createDiv({ cls: "mp-igd-allergy", text: `⚠ Alergi: ${pt.allergy}` });
	const hr = hero.createDiv("mp-igd-hero-r");
	const los = hr.createDiv({ cls: "mp-igd-hero-los", text: dur(losOf(v)) });
	hr.createDiv({ cls: "mp-kl-muted", text: `datang ${hm(v.t)}` });
	ewsChip(hr, e, true);
	ticker(el, 30000, () => los.setText(dur(losOf(v))));
	if (e && e.tone !== "green") { const w = el.createDiv("mp-igd-warn is-" + e.tone); w.setText(`${e.kind} ${e.score}: ${e.label}`); }
	const stRow = el.createDiv("mp-igd-strow");
	for (const [k, ic, l] of COLS) { const b = stRow.createEl("button", { cls: "mp-kl-pill" + (v.status === k ? " is-on" : ""), text: `${ic} ${l}` }); b.onclick = () => move(hub, v, k); }
	const qa = el.createDiv("mp-kl-actions is-tight");
	btn(qa, "SBAR", "repeat", () => void copy(sbar(hub, v), "SBAR disalin"), "soft");
	btn(qa, "Ringkasan", "copy", () => void copy(visitSummary(hub, v)), "soft");
	btn(qa, "Resep", "pill", () => rxFromVisit(hub, { pid: v.pid, name: pt?.name ?? "", age: ageText(pt), sex: (pt?.sex || "L") as "L" | "P", w: weightOf(hub, v) ? String(weightOf(hub, v)) : "", allergy: pt?.allergy ?? "", dx: v.dx }), "soft");
	btn(qa, "Kirim ke CPPT", "clipboard-list", () => { toCppt(hub, v); new Notice("✅ Catatan IGD masuk ke CPPT pasien"); }, "soft");
	btn(qa, "Jadikan pasien aktif", "user-check", () => { pakaiPasien(hub, v.pid, { vid: "v:" + v.id, diam: true }); new Notice(`👤 Pasien aktif: ${pt?.name ?? ""}`); hub.renderPage(); }, "soft");
	const nav = el.createDiv("mp-igd-subnav");
	for (const [k, ic, l] of SUBS) {
		const b = nav.createEl("button", { cls: "mp-igd-sub" + (s.sub === k ? " is-on" : "") });
		b.createSpan({ text: ic }); b.createSpan({ text: l });
		if (k === "timer") { const n = v.timers.filter((x) => !x.done).length; if (n) b.createSpan({ cls: "mp-igd-sub-n", text: String(n) }); }
		if (k === "tindakan" && v.procs.length) b.createSpan({ cls: "mp-igd-sub-n", text: String(v.procs.length) });
		b.onclick = () => { s.sub = k; sv(hub); hub.renderPage(); };
	}
	const body = el.createDiv("mp-igd-subbody");
	const fn = ({ abcde, ttv, timer, tindakan, dx: dxTab, dispo, log } as Record<string, (h: HubView, e: HTMLElement, v: Visit) => void>)[s.sub] ?? abcde;
	fn(hub, body, v);
}

function abcde(hub: HubView, el: HTMLElement, v: Visit) {
	v.abcde ??= {};
	const bd = beratDosis(hub, v), w = bd.w, asalB = bd.kira ? ` (BB ${bd.ket})` : "";
	const done = ABCDE.filter((st) => st.checks.some((_, i) => v.abcde![`${st.k}:${i}`])).length;
	const head = el.createDiv("mp-igd-abh");
	ring(head, done / 5, "#dc2626", `${done}/5`, "dinilai", 58);
	const ht = head.createDiv(); ht.createDiv({ cls: "mp-strong", text: "Primary survey" }); ht.createDiv({ cls: "mp-kl-muted", text: `Centang temuan yang sudah dinilai; tombol tindakan otomatis tercatat di log dengan jam. Dosis memakai BB ${bd.ket}.` });
	for (const st of ABCDE) {
		const c = el.createDiv("mp-igd-step"); c.style.setProperty("--sc", st.c);
		const any = st.checks.some((_, i) => v.abcde![`${st.k}:${i}`]);
		c.toggleClass("is-done", any);
		const h = c.createDiv("mp-igd-step-h");
		h.createSpan({ cls: "mp-igd-step-k", text: st.k });
		h.createSpan({ cls: "mp-igd-step-t", text: `${st.e} ${st.t}` });
		const cl = c.createDiv("mp-igd-checks");
		st.checks.forEach((t, i) => {
			const key = `${st.k}:${i}`;
			const b = cl.createEl("button", { cls: "mp-igd-check" + (v.abcde![key] ? " is-on" : ""), text: t });
			b.onclick = () => { v.abcde![key] = !v.abcde![key]; b.toggleClass("is-on", v.abcde![key]); sv(hub); };
		});
		const ac = c.createDiv("mp-igd-acts");
		for (const a of st.acts) {
			const b = ac.createEl("button", { cls: "mp-igd-act" });
			b.createSpan({ cls: "mp-igd-act-t", text: "＋ " + a.t });
			if (a.d) b.createSpan({ cls: "mp-igd-act-d", text: a.d(w) });
			b.onclick = () => { logEv(v, `${st.k}: ${a.t}${a.d ? " — " + a.d(w) + asalB : ""}`, "act"); if (a.timer) startTimer(v, a.timer); sv(hub); flash(b); new Notice(`✓ ${a.t} (${hm(Date.now())})`, 2000); };
		}
	}
	const r = el.createDiv("mp-kl-actions");
	btn(r, "Salin primary survey", "copy", () => {
		const L = ABCDE.map((st) => `${st.k} (${st.t}): ${st.checks.filter((_, i) => v.abcde![`${st.k}:${i}`]).join("; ") || "-"}`);
		const acts = v.log.filter((l) => l.k === "act").map((l) => `${hm(l.t)} ${l.txt}`);
		void copy([...L, acts.length ? "\nTindakan:\n" + acts.join("\n") : ""].join("\n"));
	}, "soft");
	btn(r, "Lanjut: TTV & EWS →", null, () => { ks(hub).sub = "ttv"; sv(hub); hub.renderPage(); }, "primary");
}

function ttv(hub: HubView, el: HTMLElement, v: Visit) {
	const ageY = ageYears(ptOf(hub, v.pid));
	const c1 = sect(el, "🩺", "Input tanda vital", ageY < 16 ? "Anak: skor PEWS" : "Dewasa: skor NEWS2");
	vitForm(c1, ageY, (x: KVit) => {
		v.vit.push(x);
		const e = ewsOf(hub, v, x)!;
		logEv(v, `TTV: ${vitLine(x)} · ${e.kind} ${e.score}`);
		const prev = v.vit.length > 1 ? ewsOf(hub, v, v.vit[v.vit.length - 2]) : null;
		if (prev && e.score - prev.score >= 2) { play("wrong"); new Notice(`⚠ ${e.kind} naik ${prev.score} → ${e.score}: pasien memburuk`, 8000); }
		const k = e.recheck <= 15 ? "ttv15" : e.recheck <= 30 ? "ttv30" : "ttv60";
		for (const t of v.timers) if (!t.done && t.k.startsWith("ttv")) t.done = Date.now();
		startTimer(v, k);
		sv(hub); hub.renderPage();
	});
	const e = ewsOf(hub, v);
	if (e) {
		const c = sect(el, "🚦", `${e.kind} terakhir: ${e.score}`, e.label, "is-" + e.tone);
		const g = c.createDiv("mp-igd-ewsparts");
		for (const [k, p] of e.parts) { const x = g.createDiv("mp-igd-ewsp is-p" + p); x.createDiv({ cls: "mp-igd-ewsp-v", text: String(p) }); x.createDiv({ cls: "mp-igd-ewsp-l", text: k }); }
		c.createDiv({ cls: "mp-kl-muted", text: `Saran ulang TTV: tiap ${e.recheck} menit (timer otomatis dipasang).` });
	}
	if (v.vit.length) {
		const c = sect(el, "📈", "Tren tanda vital");
		const ser = (k: keyof KVit, name: string, color: string, f?: (x: KVit) => number | undefined) => ({ name, color, pts: v.vit.map((x) => [x.t, f ? f(x) : (x[k] as number)] as [number, number]).filter((p) => p[1] !== undefined && isFinite(p[1])) });
		lineChart(c, [ser("n", "Nadi", "#e11d48"), ser("rr", "RR", "#0ea5e9"), ser("td", "Sistolik", "#7c3aed", (x) => x.td ? parseInt(x.td, 10) : undefined), ser("spo2", "SpO₂", "#16a34a")], { h: 200, xFmt: (x) => hm(x) });
		const es = v.vit.map((x) => [x.t, ewsOf(hub, v, x)!.score] as [number, number]);
		lineChart(c, [{ name: e?.kind ?? "EWS", color: "#f97316", pts: es }], { h: 130, xFmt: (x) => hm(x), yMin: 0, band: [0, 4] });
		const tb = c.createDiv("mp-igd-vtab");
		for (const x of [...v.vit].reverse()) {
			const r = tb.createDiv("mp-igd-vrow");
			r.createSpan({ cls: "mp-igd-vrow-t", text: hm(x.t) });
			r.createSpan({ text: vitLine(x) });
			ewsChip(r, ewsOf(hub, v, x));
		}
	}
}

function timer(hub: HubView, el: HTMLElement, v: Visit) {
	const act = v.timers.filter((t) => !t.done);
	const c = sect(el, "⏱️", "Timer berjalan", act.length ? "Berbunyi saat jatuh tempo (halaman IGD terbuka)" : "Belum ada timer");
	const g = c.createDiv("mp-igd-tgrid");
	const live: [HTMLElement, typeof act[number]][] = [];
	for (const t of act) {
		const box = g.createDiv("mp-igd-tbox");
		const rg = ring(box, 0, "#16a34a", "", "", 72);
		const tx = box.createDiv("mp-igd-tbox-t");
		tx.createDiv({ cls: "mp-strong", text: t.label });
		tx.createDiv({ cls: "mp-kl-muted", text: `mulai ${hm(t.start)} · target ${t.min} mnt` });
		const r = tx.createDiv("mp-kl-actions is-tight");
		btn(r, "Selesai", "check", () => { t.done = Date.now(); logEv(v, `✓ ${t.label} (${dur(t.done - t.start)})`); sv(hub); hub.renderPage(); }, "primary");
		btn(r, "Ulang", "rotate-ccw", () => { t.start = Date.now(); t.rung = false; sv(hub); hub.renderPage(); }, "soft");
		live.push([rg, t]);
	}
	const upd = () => { for (const [rg, t] of live) { const left = t.start + t.min * 6e4 - Date.now(); const f = 1 - left / (t.min * 6e4); setRing(rg, left < 0 ? 1 : f, left < 0 ? "+" + mmss(-left) : mmss(left), left < 0 ? "#dc2626" : f > 0.8 ? "#d97706" : "#16a34a"); rg.parentElement?.toggleClass("is-late", left < 0); } };
	upd(); ticker(el, 1000, upd);
	const p = sect(el, "➕", "Pasang timer");
	const groups = [...new Set(TIMERS.map((t) => t.g))];
	for (const gname of groups) {
		p.createDiv({ cls: "mp-kl-sub", text: gname });
		const row = p.createDiv("mp-igd-tpre");
		for (const t of TIMERS.filter((x) => x.g === gname)) {
			const b = row.createEl("button", { cls: "mp-igd-tpre-b" + (v.timers.some((x) => x.k === t.k && !x.done) ? " is-on" : "") });
			b.createSpan({ text: t.e }); b.createSpan({ cls: "mp-igd-tpre-t", text: t.t }); b.createSpan({ cls: "mp-igd-tpre-m", text: t.min >= 60 ? `${t.min / 60} jam` : `${t.min} mnt` });
			b.onclick = () => { if (startTimer(v, t.k)) { sv(hub); hub.renderPage(); } else new Notice("Timer ini sudah berjalan"); };
		}
	}
	const cr = p.createDiv("mp-kl-ptf-r");
	let lbl = "", mn = "10";
	inp(cr, "Timer bebas", "", "mis. Cek urin output", (x) => { lbl = x; }, "mp-kl-grow");
	inp(cr, "Menit", mn, "10", (x) => { mn = x; }, "mp-kl-w80", "num");
	const b = cr.createEl("button", { cls: "mp-kl-cta", text: "Pasang" });
	b.onclick = () => { const m = parseFloat(mn.replace(",", ".")); if (!lbl || !(m > 0)) return; startTimer(v, "c" + uid(), lbl, m); sv(hub); hub.renderPage(); };
	const old = v.timers.filter((t) => t.done);
	if (old.length) { const o = sect(el, "✅", "Selesai"); for (const t of old) o.createDiv({ cls: "mp-igd-told", text: `${t.label} · ${hm(t.start)} → ${hm(t.done!)} (${dur(t.done! - t.start)})${t.done! - t.start > t.min * 6e4 ? " ⚠ melewati target" : " ✓ sesuai target"}` }); }
}

function tindakan(hub: HubView, el: HTMLElement, v: Visit) {
	const g = el.createDiv("mp-igd-pgrid");
	for (const p of PROC_T) {
		const b = g.createEl("button", { cls: "mp-igd-pb" + (U.proc === p.k ? " is-on" : "") });
		b.createSpan({ cls: "mp-igd-pb-e", text: p.e }); b.createSpan({ cls: "mp-igd-pb-t", text: p.t }); b.createSpan({ cls: "mp-igd-pb-c", text: p.icd9 });
		b.onclick = () => { U.proc = U.proc === p.k ? "" : p.k; U.pv = {}; hub.renderPage(); };
	}
	const p = PROC_T.find((x) => x.k === U.proc);
	if (p) {
		const c = sect(el, p.e, p.t, `ICD-9-CM ${p.icd9}`);
		const vals = U.pv;
		for (const [k, , , opts, def] of p.f) if (vals[k] === undefined) vals[k] = def ?? opts?.[0] ?? "";
		const fg = c.createDiv("mp-igd-pform");
		const prev = c.createDiv("mp-igd-pprev");
		const upd = () => prev.setText(p.out(vals));
		for (const [k, l, ty, opts] of p.f) {
			if (ty === "opt" && opts) {
				const f = fg.createDiv("mp-igd-pf is-opt"); f.createEl("label", { text: l });
				chips(f, opts, (t) => vals[k] === t, (t) => { vals[k] = t; f.querySelectorAll(".mp-kl-chip").forEach((x) => x.toggleClass("is-on", x.textContent === t)); upd(); });
			} else inp(fg, l, vals[k], "", (x) => { vals[k] = x; upd(); }, ty === "num" ? "mp-kl-w110" : "mp-kl-grow", ty === "num" ? "num" : "text");
		}
		upd();
		const r = c.createDiv("mp-kl-actions");
		btn(r, "Simpan tindakan", "check", () => { v.procs.push({ id: uid(), t: Date.now(), k: p.k, name: p.t, icd9: p.icd9, text: p.out(vals) }); logEv(v, `🛠 ${p.t}`); U.proc = ""; play("coin"); sv(hub); hub.renderPage(); }, "primary");
		btn(r, "Salin", "copy", () => void copy(p.out(vals)), "soft");
	}
	if (v.procs.length) {
		const c = sect(el, "📋", "Tindakan tercatat", `${v.procs.length} tindakan · ikut CPPT, resume & rekap ICD-9-CM`);
		for (const x of v.procs) {
			const r = c.createDiv("mp-igd-proc");
			const h = r.createDiv("mp-igd-proc-h"); h.createSpan({ cls: "mp-strong", text: `${hm(x.t)} · ${x.name}` }); h.createSpan({ cls: "mp-igd-pb-c", text: x.icd9 });
			r.createDiv({ cls: "mp-igd-proc-t", text: x.text });
			const a = r.createDiv("mp-kl-actions is-tight");
			btn(a, "Salin", "copy", () => void copy(x.text), "ghost");
			btn(a, "Hapus", "trash", () => { const i = v.procs.findIndex((y) => y.id === x.id); v.procs = v.procs.filter((y) => y.id !== x.id); sv(hub); hub.renderPage(); dsToast(hub.contentEl, `${x.name} dihapus`, { kind: "info", action: { label: "Urungkan", on: () => { v.procs.splice(Math.max(0, i), 0, x); sv(hub); hub.renderPage(); } } }); }, "ghost");
		}
	}
}

function dxTab(hub: HubView, el: HTMLElement, v: Visit) {
	const c = sect(el, "🏷️", "Diagnosis kerja (ICD-10)", "Diagnosis pertama = utama; ikut rekap 10 besar");
	dxPicker(c, v.dx, () => sv(hub));
	btn(c.createDiv("mp-kl-actions is-tight"), "Diagnosis banding dari keluhan & temuan", "list-tree", () => ddxFromVisit(hub, v), "soft");
	const t = sect(el, "📝", "Anamnesis, pemeriksaan & terapi");
	const ta = (label: string, key: "s" | "o" | "p", ph: string) => { const b = t.createDiv("mp-kl-in"); b.createEl("label", { text: label }); const x = b.createEl("textarea", { attr: { rows: "3", placeholder: ph } }); x.value = v[key] ?? ""; x.oninput = () => { v[key] = x.value; sv(hub); }; };
	ta("S — anamnesis", "s", `${v.cc || "Keluhan utama"} sejak …`);
	ta("O — pemeriksaan fisik & penunjang", "o", "KU, kepala-leher, toraks, abdomen, ekstremitas, lab/EKG/rontgen …");
	ta("P — terapi di IGD", "p", "IVFD …, inj. …, nebul …");
	const r = t.createDiv("mp-kl-actions");
	const pt = ptOf(hub, v.pid);
	btn(r, "Tulis resep", "pill", () => rxFromVisit(hub, { pid: v.pid, name: pt?.name ?? "", age: ageText(pt), sex: (pt?.sex || "L") as "L" | "P", w: weightOf(hub, v) ? String(weightOf(hub, v)) : "", allergy: pt?.allergy ?? "", dx: v.dx }), "primary");
	btn(r, "Lanjut: Disposisi →", null, () => { ks(hub).sub = "dispo"; sv(hub); hub.renderPage(); }, "soft");
}

const DOPTS: [Dispo, string, string, string][] = [["pulang", "🏠", "Pulang", "Edukasi + kontrol"], ["rawat", "🛏️", "Rawat inap", "Pindah ruangan"], ["icu", "🫀", "ICU/HCU", "Perawatan intensif"], ["rujuk", "🚑", "Rujuk", "Surat rujukan otomatis"], ["aps", "✍️", "Pulang APS", "Atas permintaan sendiri"], ["meninggal", "🕯️", "Meninggal", "Surat kematian"]];
function dispo(hub: HubView, el: HTMLElement, v: Visit) {
	const pt = ptOf(hub, v.pid);
	if (v.dispo) {
		const c = sect(el, "✅", `Disposisi: ${DISPO_NAME[v.dispo.k]}`, `${hm(v.dispo.t)} · lama di IGD ${dur(losOf(v))}${v.dispo.to ? " · " + v.dispo.to : ""}`, "is-green");
		if (v.dispo.note) c.createDiv({ text: v.dispo.note });
		docs(hub, c, v);
		const r = c.createDiv("mp-kl-actions");
		btn(r, "Batalkan disposisi (kembali ke papan)", "undo-2", () => { logEv(v, `Disposisi dibatalkan`); delete v.dispo; v.status = "obs"; sv(hub); hub.renderPage(); }, "ghost");
		return;
	}
	const g = el.createDiv("mp-igd-dgrid");
	for (const [k, e, l, s] of DOPTS) {
		const b = g.createEl("button", { cls: "mp-igd-db" + (U.dispo === k ? " is-on" : "") });
		b.createSpan({ cls: "mp-igd-db-e", text: e }); b.createSpan({ cls: "mp-strong", text: l }); b.createSpan({ cls: "mp-kl-muted", text: s });
		b.onclick = () => { U.dispo = k; U.dTo = ""; U.dNote = ""; U.dCtrl = ""; hub.renderPage(); };
	}
	if (!U.dispo) { el.createDiv({ cls: "mp-kl-muted", text: "Pilih disposisi — resume, rujukan, atau edukasi pulang disusun otomatis." }); return; }
	const c = sect(el, "📝", "Lengkapi");
	if (!v.dx.length) { c.createDiv({ cls: "mp-kl-muted", text: "Diagnosis (untuk resume & rekap):" }); dxPicker(c, v.dx, () => sv(hub)); }
	if (U.dispo === "rujuk" || U.dispo === "rawat" || U.dispo === "icu") inp(c, U.dispo === "rujuk" ? "RS / faskes tujuan" : "Ruangan", U.dTo, U.dispo === "rujuk" ? "RSUD …" : "Bangsal penyakit dalam", (x) => { U.dTo = x; }, "mp-kl-grow");
	if (U.dispo === "pulang") {
		const r = c.createDiv("mp-kl-ptf-r");
		const d = r.createDiv("mp-kl-in"); d.createEl("label", { text: "Tanggal kontrol" });
		const di = d.createEl("input", { type: "date" }); di.value = U.dCtrl; di.onchange = () => { U.dCtrl = di.value; };
		chips(r, ["3 hari", "1 minggu", "Bila perlu"], [], (t) => { const n = t === "3 hari" ? 3 : t === "1 minggu" ? 7 : 0; if (!n) { U.dCtrl = ""; di.value = ""; return; } const x = new Date(Date.now() + n * 86400000); U.dCtrl = isoDay(x); di.value = U.dCtrl; });
	}
	inp(c, "Catatan", U.dNote, U.dispo === "aps" ? "Alasan & risiko sudah dijelaskan, pasien/keluarga tanda tangan" : U.dispo === "meninggal" ? "Jam kematian, sebab" : "Kondisi saat keluar", (x) => { U.dNote = x; }, "mp-kl-grow");
	if (U.dispo === "pulang" || U.dispo === "aps") {
		const ed = eduFor(v.cc, v.dx.map((d) => d.name).join(" "));
		c.createDiv({ cls: "mp-kl-sub", text: "Edukasi pulang (otomatis dari keluhan/diagnosis)" });
		const pre = c.createEl("textarea", { cls: "mp-igd-edu", attr: { rows: "6" } }); pre.value = v.edu || ed; pre.oninput = () => { v.edu = pre.value; };
		if (!v.edu) v.edu = ed;
	}
	const go = c.createEl("button", { cls: "mp-kl-cta is-wide", text: `Selesaikan: ${DISPO_NAME[U.dispo]} → CPPT` });
	go.onclick = () => {
		const k = U.dispo as Dispo;
		v.dispo = { k, t: Date.now(), note: U.dNote, to: U.dTo };
		if (U.dCtrl) { v.ctrl = U.dCtrl; v.ctrlWhy = "kontrol pasca-IGD"; }
		v.status = "siap";
		for (const t of v.timers) if (!t.done) t.done = Date.now();
		logEv(v, `🚪 Disposisi: ${DISPO_NAME[k]}${U.dTo ? " → " + U.dTo : ""}`);
		if (pt) { if (k === "rawat" || k === "icu") pt.room = U.dTo || (k === "icu" ? "ICU" : "Rawat inap"); else if (k !== "rujuk") pt.done = k === "meninggal" ? true : pt.done; }
		toCppt(hub, v); U.dispo = ""; play("achievement");
		new Notice("✅ Disposisi tersimpan & masuk CPPT");
		sv(hub); hub.renderPage();
	};
}
function docs(hub: HubView, el: HTMLElement, v: Visit) {
	const k = v.dispo!.k;
	const g = el.createDiv("mp-igd-docs");
	const doc = (e: string, t: string, on: () => void) => { const b = g.createEl("button", { cls: "mp-igd-doc" }); b.createSpan({ text: e }); b.createSpan({ text: t }); b.onclick = on; };
	if (k === "rujuk") doc("📨", "Surat rujukan", () => { toCppt(hub, v); openSurat(hub, "rujukan", v.pid); });
	doc("📄", "Resume medis", () => { toCppt(hub, v); openSurat(hub, "resume", v.pid); });
	if (k === "pulang" || k === "aps") { doc("🤒", "Surat sakit", () => openSurat(hub, "sakit", v.pid)); doc("💬", "Edukasi via WA", () => void shareWa(`Edukasi pulang — ${ptOf(hub, v.pid)?.name ?? ""}\n\n${v.edu || eduFor(v.cc, "")}`)); }
	if (k === "aps") doc("✍️", "Persetujuan / penolakan", () => openSurat(hub, "consent", v.pid));
	if (k === "meninggal") doc("🕯️", "Sertifikat kematian", () => hub.navigate("mkematian"));
	doc("📋", "Salin ringkasan", () => void copy(visitSummary(hub, v)));
}
function log(hub: HubView, el: HTMLElement, v: Visit) {
	const c = sect(el, "🕘", "Linimasa", `${v.log.length} kejadian`);
	const r = c.createDiv("mp-kl-ptf-r");
	const i = inp(r, "", U.note, "Catatan cepat (mis. lapor dr. Sp.PD, setuju rawat)", (x) => { U.note = x; }, "mp-kl-grow");
	const b = r.createEl("button", { cls: "mp-kl-cta", text: "＋" });
	b.onclick = () => { if (!U.note.trim()) return; logEv(v, U.note.trim()); U.note = ""; i.value = ""; sv(hub); hub.renderPage(); };
	const tl = c.createDiv("mp-igd-tl");
	for (const l of [...v.log].reverse()) { const x = tl.createDiv("mp-igd-tl-i"); x.createSpan({ cls: "mp-igd-tl-t", text: hm(l.t) }); x.createSpan({ text: l.txt }); }
	btn(c.createDiv("mp-kl-actions"), "Salin linimasa", "copy", () => void copy(v.log.map((l) => `${hm(l.t)} ${l.txt}`).join("\n")), "soft");
}

// ================================================================== BUNDEL
function bundles(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const v = s.visits.find((x) => x.id === s.sel && x.unit === "igd" && !x.dispo);
	const pt = v ? ptOf(hub, v.pid) : undefined;
	const bd = beratDosis(hub, v), w = bd.w;
	const kid = v ? ageYears(pt) < 12 : w < 35;
	const ctx = el.createDiv("mp-igd-ctx");
	if (v) { ctx.createSpan({ text: `👤 ${pt?.name} · ${ageText(pt)} · BB ` }); }
	else ctx.createSpan({ text: "Tanpa pasien terpilih · BB " });
	const wi = ctx.createEl("input", { type: "text", cls: "mp-igd-bw", attr: { inputmode: "decimal" } }); wi.value = String(w).replace(".", ",");
	ctx.createSpan({ text: ` kg${kid ? " · dosis anak" : ""}${bd.kira ? (v ? `, ${bd.ket.split(", ")[1]}` : ", ubah sesuai pasien") : ""}` });
	wi.onchange = () => { const n = parseFloat(wi.value.replace(",", ".")); if (n > 0) { if (v) v.vit.push({ t: Date.now(), bb: n }); else s.bw = n; sv(hub); hub.renderPage(); } };
	const g = el.createDiv("mp-igd-bgrid");
	for (const b of BUNDLES) {
		const st = v?.bun ?? U.tmp;
		const n = b.items.filter((_, i) => st[`${b.id}:${i}`]).length;
		const x = g.createEl("button", { cls: "mp-igd-bb" + (U.bun === b.id ? " is-on" : "") });
		x.style.setProperty("--bc", b.c);
		x.createSpan({ cls: "mp-igd-bb-e", text: b.e }); x.createSpan({ cls: "mp-igd-bb-t", text: b.t });
		if (n) x.createSpan({ cls: "mp-igd-bb-n", text: `${n}/${b.items.length}` });
		x.onclick = () => { U.bun = b.id; hub.renderPage(); };
	}
	const b = BUNDLES.find((x) => x.id === U.bun) ?? BUNDLES[0];
	const st = v ? (v.bun ??= {}) : U.tmp;
	const c = el.createDiv("mp-igd-bundle"); c.style.setProperty("--bc", b.c);
	const h = c.createDiv("mp-igd-bundle-h");
	const n = b.items.filter((_, i) => st[`${b.id}:${i}`]).length;
	const rg = ring(h, n / b.items.length, b.c, `${n}/${b.items.length}`, "", 60);
	const ht = h.createDiv(); ht.createDiv({ cls: "mp-igd-bundle-t", text: `${b.e} ${b.t}` }); ht.createDiv({ cls: "mp-kl-muted", text: b.sub });
	const list = c.createDiv("mp-igd-bl");
	b.items.forEach((it, i) => {
		const key = `${b.id}:${i}`;
		const r = list.createDiv("mp-igd-bi" + (st[key] ? " is-on" : "") + (it.crit ? " is-crit" : ""));
		const ck = r.createDiv("mp-igd-bi-c"); ck.setText(st[key] ? "✓" : String(i + 1));
		const tx = r.createDiv("mp-igd-bi-tx");
		tx.createDiv({ cls: "mp-igd-bi-t", text: it.t });
		if (it.d) tx.createDiv({ cls: "mp-igd-bi-d", text: it.d(w, kid) });
		if (st[key]) tx.createDiv({ cls: "mp-igd-bi-time", text: `✓ ${hm(st[key])}` });
		if (it.timer) tx.createDiv({ cls: "mp-igd-bi-tm", text: `⏱ ${TIMERS.find((t) => t.k === it.timer)?.t}` });
		r.onclick = () => {
			if (st[key]) delete st[key]; else { st[key] = Date.now(); if (v) { logEv(v, `🧰 ${b.t}: ${it.t}${it.d ? " — " + it.d(w, kid) : ""}`); if (it.timer) startTimer(v, it.timer); } }
			sv(hub); hub.renderPage();
		};
	});
	void rg;
	const r = el.createDiv("mp-kl-actions");
	btn(r, "Salin bundel", "copy", () => void copy([`${b.t} (BB ${bd.ket})`, ...b.items.map((it, i) => `${st[`${b.id}:${i}`] ? "☑" : "☐"} ${it.t}${it.d ? ": " + it.d(w, kid) : ""}${st[`${b.id}:${i}`] ? ` (${hm(st[`${b.id}:${i}`])})` : ""}`)].join("\n")), "soft");
	if (!v) el.createDiv({ cls: "mp-kl-muted", text: "Tip: buka pasien di Papan IGD dulu — centang bundel akan tercatat di log pasien beserta jamnya & timer terpasang otomatis." });
}

// ================================================================== CODE BLUE
const HT = ["Hipoksia", "Hipovolemia", "Hidrogen ion (asidosis)", "Hipo/hiperkalemia", "Hipotermia", "Tension pneumotoraks", "Tamponade jantung", "Toksin", "Trombosis paru", "Trombosis koroner"];
function resus(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const R = s.resus;
	const v = s.visits.find((x) => x.id === s.sel && x.unit === "igd" && !x.dispo);
	if (!R?.on) {
		const st = el.createDiv("mp-cb-start");
		st.createDiv({ cls: "mp-cb-start-e", text: "💓" });
		st.createDiv({ cls: "mp-cb-start-t", text: "Lembar resusitasi (ACLS/PALS)" });
		st.createDiv({ cls: "mp-kl-muted", text: v ? `Akan dicatat untuk: ${ptOf(hub, v.pid)?.name}` : "Pilih pasien di papan bila ingin terlampir otomatis" });
		const bd = beratDosis(hub, v), bw = bd.w;
		const child = v ? ageYears(ptOf(hub, v.pid)) < 12 : false;
		const b = st.createEl("button", { cls: "mp-cb-go", text: "▶ MULAI KOMPRESI" });
		b.onclick = () => { s.resus = { on: true, t0: Date.now(), ev: [{ t: Date.now(), txt: `Henti jantung dikenali — RJP dimulai${child && bd.kira ? `, dosis anak memakai BB ${bd.ket}` : ""}` }], shocks: 0, adr: 0, lastAdr: 0, cyc: Date.now(), rhythm: "", bw, child, hst: {} }; play("hit"); sv(hub); hub.renderPage(); };
		if (R && !R.on && R.ev.length) { const c = sect(el, "📄", "Resusitasi terakhir"); c.createEl("pre", { cls: "mp-cb-sum", text: resusText(R) }); btn(c.createDiv("mp-kl-actions"), "Salin", "copy", () => void copy(resusText(R)), "soft"); }
		return;
	}
	const ev = (txt: string) => { R.ev.push({ t: Date.now(), txt }); sv(hub); };
	const top = el.createDiv("mp-cb-top");
	const clock = top.createDiv("mp-cb-clock");
	const cyc = ring(top, 0, "#dc2626", "2:00", "siklus RJP", 92);
	const adr = top.createDiv("mp-cb-adr");
	const upd = () => {
		const now = Date.now();
		clock.setText(mmss(now - R.t0));
		const cl = 120000 - (now - R.cyc);
		setRing(cyc, (now - R.cyc) / 120000, cl < 0 ? "CEK!" : mmss(cl), cl < 15000 ? "#f59e0b" : "#dc2626");
		if (cl < 0 && cl > -1100) play("chime");
		adr.empty();
		if (!R.lastAdr) adr.createDiv({ text: R.rhythm === "VF/pVT" ? "Adrenalin: setelah kejut ke-2" : "Adrenalin: berikan SEGERA (non-shockable)" });
		else { const a = now - R.lastAdr; adr.createDiv({ cls: "mp-cb-adr-v" + (a > 300000 ? " is-red" : a > 180000 ? " is-amber" : ""), text: `💉 ${mmss(a)}` }); adr.createDiv({ cls: "mp-kl-muted", text: a > 180000 ? "Adrenalin jatuh tempo (tiap 3–5 mnt)" : `Adrenalin ke-${R.adr}` }); }
	};
	upd(); ticker(el, 1000, upd);
	const rh = el.createDiv("mp-cb-rhythm");
	rh.createSpan({ cls: "mp-kl-muted", text: "Ritme:" });
	for (const k of ["VF/pVT", "PEA", "Asistol"]) {
		const b = rh.createEl("button", { cls: "mp-cb-rb" + (R.rhythm === k ? " is-on" : "") + (k === "VF/pVT" ? " is-shock" : ""), text: k });
		b.onclick = () => { R.rhythm = k; R.cyc = Date.now(); ev(`Cek ritme: ${k}${k === "VF/pVT" ? " (shockable)" : " (non-shockable)"}`); hub.renderPage(); };
	}
	const nxt = el.createDiv("mp-cb-next");
	const tip = R.rhythm === "VF/pVT" ? (R.shocks === 0 ? "⚡ Kejut segera, lanjut RJP 2 menit" : R.shocks === 2 && R.adr === 0 ? "💉 Adrenalin sekarang (setelah kejut ke-2)" : R.shocks === 3 ? "💊 Amiodaron 300 mg (setelah kejut ke-3)" : R.shocks === 5 ? "💊 Amiodaron 150 mg (setelah kejut ke-5)" : "Kejut tiap cek ritme bila tetap VF/pVT; adrenalin tiap 3–5 menit") : R.rhythm ? "RJP 2 menit, adrenalin tiap 3–5 menit, cari & atasi 5H5T" : "Pasang monitor/defibrilator, tentukan ritme";
	nxt.setText("Berikutnya: " + tip);
	const g = el.createDiv("mp-cb-grid");
	const kid = R.child;
	const J = kid ? `${f0(R.shocks === 0 ? R.bw * 2 : R.bw * 4)} J` : "200 J bifasik";
	const act = (e: string, t: string, sub: string, cls: string, on: () => void) => { const b = g.createEl("button", { cls: "mp-cb-b " + cls }); b.createSpan({ cls: "mp-cb-b-e", text: e }); b.createSpan({ cls: "mp-cb-b-t", text: t }); b.createSpan({ cls: "mp-cb-b-s", text: sub }); b.onclick = () => { on(); flash(b); hub.renderPage(); }; };
	act("⚡", `Kejut #${R.shocks + 1}`, J, "is-shock", () => { R.shocks++; R.cyc = Date.now(); play("hit"); ev(`⚡ Kejut ke-${R.shocks} (${J})`); });
	act("💉", "Adrenalin", kid ? `${f1(R.bw * 0.01)} mg IV/IO (0,01 mg/kg)` : "1 mg IV/IO", "is-adr", () => { R.adr++; R.lastAdr = Date.now(); ev(`💉 Adrenalin ke-${R.adr} ${kid ? f1(R.bw * 0.01) + " mg" : "1 mg"}`); });
	act("💊", "Amiodaron", kid ? `${f0(R.bw * 5)} mg (5 mg/kg)` : R.shocks >= 5 ? "150 mg" : "300 mg", "is-drug", () => ev(`💊 Amiodaron ${kid ? f0(R.bw * 5) : R.shocks >= 5 ? 150 : 300} mg`));
	act("🔄", "Ganti kompresor", "tiap 2 menit", "", () => { R.cyc = Date.now(); ev("Ganti kompresor / siklus baru"); });
	act("🫁", "Airway lanjut", "ETT/LMA + kapnografi", "", () => ev("Airway lanjut terpasang — ventilasi 10x/mnt, kompresi kontinu"));
	act("💧", "Akses IV/IO", "", "", () => ev("Akses IV/IO terpasang"));
	act("🧂", "Natrium bikarbonat", kid ? `${f0(R.bw)} mEq (1 mEq/kg)` : "50 mEq", "is-drug", () => ev("Natrium bikarbonat"));
	act("🦴", "Kalsium glukonat 10%", kid ? `${f0(R.bw * 0.6)} mL` : "30 mL", "is-drug", () => ev("Kalsium glukonat 10%"));
	act("🧲", "MgSO₄", kid ? `${f0(R.bw * 40)} mg` : "2 g (torsades)", "is-drug", () => ev("MgSO₄"));
	const hc = sect(el, "🔍", "5H 5T (penyebab reversibel)");
	chips(hc, HT, (t) => !!R.hst[t], (t) => { R.hst[t] = !R.hst[t]; if (R.hst[t]) ev(`Dievaluasi: ${t}`); sv(hub); });
	const lg = sect(el, "🕘", "Log", `${R.ev.length} kejadian`);
	for (const e of [...R.ev].reverse().slice(0, 12)) { const x = lg.createDiv("mp-igd-tl-i"); x.createSpan({ cls: "mp-igd-tl-t", text: mmss(e.t - R.t0) }); x.createSpan({ text: e.txt }); }
	const end = el.createDiv("mp-cb-end");
	const fin = (txt: string) => {
		ev(txt); R.on = false;
		if (v) { logEv(v, `💓 ${txt} — durasi RJP ${mmss(Date.now() - R.t0)}`); v.procs.push({ id: uid(), t: Date.now(), k: "rjp", name: "Resusitasi jantung paru", icd9: "99.60", text: resusText(R) }); }
		sv(hub); hub.renderPage();
	};
	const b1 = end.createEl("button", { cls: "mp-cb-rosc", text: "💚 ROSC" }); b1.onclick = () => fin("ROSC tercapai");
	const b2 = end.createEl("button", { cls: "mp-cb-stop", text: "Hentikan RJP" }); b2.onclick = () => fin("RJP dihentikan — pasien dinyatakan meninggal");
	if (R.ev.some((e) => e.txt.startsWith("ROSC"))) void 0;
}
function resusText(R: NonNullable<ReturnType<typeof ks>["resus"]>): string {
	const end = R.ev[R.ev.length - 1]?.t ?? Date.now();
	return [`Resusitasi mulai ${hm(R.t0)}, durasi ${mmss(end - R.t0)} · kejut ${R.shocks}× · adrenalin ${R.adr}×`, ...R.ev.map((e) => `[${mmss(e.t - R.t0)}] ${e.txt}`)].join("\n");
}

// ================================================================== TIMER SEMUA PASIEN
function timersAll(hub: HubView, el: HTMLElement) {
	const rows: { v: Visit; t: Visit["timers"][number]; due: number }[] = [];
	for (const v of activeIgd(hub)) for (const t of v.timers) if (!t.done) rows.push({ v, t, due: t.start + t.min * 6e4 });
	rows.sort((a, b) => a.due - b.due);
	if (!rows.length) { const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "⏱️" }); e.createDiv({ text: "Tidak ada timer berjalan." }); e.createDiv({ cls: "mp-kl-muted", text: "Timer terpasang otomatis dari triase, TTV, ABCDE, dan bundel — atau pasang manual di rekam pasien." }); return; }
	const live: [HTMLElement, number][] = [];
	for (const x of rows) {
		const pt = ptOf(hub, x.v.pid);
		const r = el.createDiv("mp-igd-trow"); r.style.setProperty("--tc", TRI[(x.v.tri ?? 5) - 1].c);
		const cd = r.createDiv("mp-igd-trow-cd");
		const tx = r.createDiv("mp-igd-trow-tx"); tx.createDiv({ cls: "mp-strong", text: x.t.label }); tx.createDiv({ cls: "mp-kl-muted", text: `${pt?.name ?? "?"}${x.v.bed ? " · 🛏 " + x.v.bed : ""} · jatuh tempo ${hm(x.due)}` });
		const b = r.createEl("button", { cls: "mp-kl-pill", text: "✓" });
		b.onclick = (e) => { e.stopPropagation(); x.t.done = Date.now(); logEv(x.v, `✓ ${x.t.label}`); sv(hub); hub.renderPage(); };
		r.onclick = () => openPt(hub, x.v.id, "timer");
		live.push([cd, x.due]);
	}
	const upd = () => { for (const [cd, due] of live) { const l = due - Date.now(); cd.setText(l < 0 ? "+" + mmss(-l) : mmss(l)); cd.parentElement?.toggleClass("is-late", l < 0); cd.parentElement?.toggleClass("is-soon", l >= 0 && l < 120000); } };
	upd(); ticker(el, 1000, upd);
}

// ================================================================== SERAH TERIMA
function handover(hub: HubView, el: HTMLElement) {
	const act = activeIgd(hub).sort((a, b) => (a.tri ?? 9) - (b.tri ?? 9));
	const h = new Date().getHours();
	const shift = h >= 7 && h < 14 ? "pagi" : h >= 14 && h < 21 ? "siang" : "malam";
	const head = el.createDiv("mp-igd-ho");
	head.createDiv({ cls: "mp-strong", text: `Serah terima jaga ${shift} · ${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}` });
	head.createDiv({ cls: "mp-kl-muted", text: `${act.length} pasien aktif · ${act.filter((v) => (v.tri ?? 5) <= 2).length} prioritas tinggi · ${act.filter((v) => ewsOf(hub, v)?.tone === "red").length} EWS tinggi` });
	const all = [`*SERAH TERIMA IGD — jaga ${shift}* (${new Date().toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })})`, `${act.length} pasien aktif`, "", ...act.map((v, i) => `${i + 1}. ${sbar(hub, v)}\n`)].join("\n");
	const r = head.createDiv("mp-kl-actions");
	btn(r, "Salin semua", "copy", () => void copy(all, "SBAR semua pasien disalin"), "primary");
	btn(r, "Kirim WA", "send", () => void shareWa(all), "soft");
	if (!act.length) { el.createDiv({ cls: "mp-kl-empty", text: "Tidak ada pasien aktif untuk diserahterimakan." }); return; }
	for (const v of act) {
		const c = el.createDiv("mp-igd-sbar"); c.style.setProperty("--tc", TRI[(v.tri ?? 5) - 1].c);
		const t = sbar(hub, v).split("\n");
		c.createDiv({ cls: "mp-igd-sbar-h", text: t[0].replace(/\*/g, "") });
		for (const line of t.slice(1)) { const x = c.createDiv("mp-igd-sbar-l"); const m = /^(\s*)([SBAR]):\s?(.*)$/s.exec(line); if (m) { x.createSpan({ cls: "mp-igd-sbar-k", text: m[2] }); x.createSpan({ text: m[3] }); } else x.setText(line.trim()); }
		const a = c.createDiv("mp-kl-actions is-tight");
		btn(a, "Salin", "copy", () => void copy(sbar(hub, v)), "ghost");
		btn(a, "Buka", "arrow-right", () => openPt(hub, v.id), "ghost");
	}
	void cppt;
}
