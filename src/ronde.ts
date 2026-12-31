/**
 * MedPro 4.3 — Mode ronde (visite pagi) & Laporan jaga.
 *  Mode ronde: kartu pasien satu per satu (urut prioritas NEWS2) — masalah aktif, tren TTV, lab, asesmen, tugas,
 *  keluhan hari ini, TTV, checklist FAST HUGS BID, rencana hari ini (→ tugas jaga), kesiapan pulang → CPPT sekali ketuk.
 *  Akhir ronde: ringkasan & daftar tugas tim siap kirim.
 *  Laporan jaga: rekap satu shift dari IGD, poli, ruang rawat, CPPT & tugas jaga → WA / PDF / riwayat.
 * Rujukan: Vincent JL. Give your patient a fast hug (at least) once a day. Crit Care Med 2005 (FAST HUG);
 * Vincent WR & Hatton KW. FAST HUGS BID (Crit Care Nurse 2009); kriteria pulang mengikuti praktik umum —
 * keputusan tetap pada DPJP.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { ikutPasien } from "./padu/pasien";
import { penunjukPasien } from "./shell/state";
import { btn, copy, isoDay, note, pdfBuild, pdfSave, store, uid } from "./kit";
import { CpptNote, CpptPatient, CpptVit, cppt, cpptOpenPatient } from "./med-cppt";
import { jaga } from "./med-jaga";
import { autoSev, vitToK } from "./rawat";
import { news2, rekap, shareWa, DISPO_NAME } from "./klinik";
import { labSummary } from "./f-labtren";
import { losDays } from "./cppt-plus";
import { docName } from "./f-common";
import { play } from "./sound";
import { setActiveFromCppt } from "./smart";
import { lastAssess, histLine, openAsesmen } from "./asesmen";
import { setHubTab } from "./tab-hub";

// ================================================================== MODE RONDE
type Mark = 0 | 1 | 2; // 0 belum, 1 sesuai, 2 perlu tindakan
interface RD { chk: Record<string, Mark>; s: string; sc: string[]; vit: CpptVit; plan: string; toTask: boolean; pul: Record<string, boolean>; done?: number; noteId?: string; skip?: boolean }
interface RS { day: string; idx: number; order: string[]; d: Record<string, RD>; view: "kartu" | "ringkas"; room: string }
const rs = (hub: HubView) => store<RS>(hub, "ronde", () => ({ day: "", idx: 0, order: [], d: {}, view: "kartu", room: "" }));
const sv = (hub: HubView) => hub.plugin.requestSave();

export const FHB: [string, string, string][] = [
	["F", "Feeding", "Diet/nutrisi sesuai, puasa beralasan?"],
	["A", "Analgesia", "Nyeri terkontrol?"],
	["S", "Sedation", "Sedasi/tidur cukup, tidak berlebihan?"],
	["T", "Thromboprophylaxis", "Profilaksis TVD perlu/sudah?"],
	["H", "Head of bed", "Kepala 30–45° bila risiko aspirasi"],
	["U", "Ulcer prophylaxis", "Profilaksis stres ulkus perlu?"],
	["G", "Glucose", "Gula darah terkontrol?"],
	["S2", "Skin / Spontaneous breathing", "Kulit/dekubitus; uji napas spontan (ventilator)"],
	["B", "Bowel", "BAB lancar? Laksatif?"],
	["I", "Indwelling lines", "Infus/kateter masih perlu? Aff?"],
	["D", "De-escalation", "Antibiotik bisa de-eskalasi / IV→oral?"],
];
export const PULANG: [string, string][] = [
	["afeb", "Afebris > 24 jam"], ["ttv", "TTV stabil"], ["oral", "Makan-minum oral baik"], ["mob", "Mobilisasi mandiri / dengan bantuan aman"],
	["nyeri", "Nyeri terkontrol obat oral"], ["obat", "Obat sudah dapat diganti oral"], ["edu", "Edukasi & jadwal kontrol siap"],
];
const S_CHIPS = ["Keluhan berkurang", "Masih demam", "Nyeri", "Sesak", "Mual/muntah", "Lemas", "BAB/BAK normal", "Makan-minum baik", "Tidur cukup", "Tidak ada keluhan baru"];
const P_CHIPS = ["Lanjut terapi", "Cek DL ulang", "Cek GDS", "Cek elektrolit", "Rontgen thorax ulang", "Aff infus", "Aff kateter", "Mobilisasi bertahap", "Diet lunak", "Konsul gizi", "Edukasi keluarga", "Rencana pulang besok"];

const today = () => isoDay();
const notesOf = (hub: HubView, pid: string): CpptNote[] => cppt(hub).notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
const SEVC: Record<string, [string, string]> = { kritis: ["🔴 Kritis", "#dc2626"], waspada: ["🟡 Waspada", "#d97706"], stabil: ["🟢 Stabil", "#16a34a"], "": ["⚪ Belum ada TTV", "#94a3b8"] };
const sevRank = (x: string) => (x === "kritis" ? 0 : x === "waspada" ? 1 : x === "stabil" ? 2 : 3);
const newRD = (): RD => ({ chk: {}, s: "", sc: [], vit: {}, plan: "", toTask: true, pul: {} });

function sync(hub: HubView): CpptPatient[] {
	const s = rs(hub); const c = cppt(hub);
	const act = c.patients.filter((p) => !p.done && (!s.room || p.room === s.room));
	if (s.day !== today()) { s.day = today(); s.d = {}; s.idx = 0; s.order = []; s.view = "kartu"; }
	const ids = new Set(act.map((p) => p.id));
	s.order = s.order.filter((x) => ids.has(x));
	const add = act.filter((p) => !s.order.includes(p.id)).sort((a, b) => sevRank(autoSev(hub, a.id).sev) - sevRank(autoSev(hub, b.id).sev) || `${a.room}${a.bed}`.localeCompare(`${b.room}${b.bed}`));
	s.order.push(...add.map((p) => p.id));
	if (s.idx >= s.order.length) s.idx = Math.max(0, s.order.length - 1);
	return s.order.map((id) => c.patients.find((p) => p.id === id)!).filter(Boolean);
}

penunjukPasien("ronde", (hub, pid) => { const s = rs(hub), i = s.order.indexOf(pid); if (i >= 0) s.idx = i; });
export function startRonde(hub: HubView, pid = "") { const s = rs(hub); const list = sync(hub); s.view = "kartu"; if (pid) { const i = list.findIndex((p) => p.id === pid); if (i >= 0) s.idx = i; } hub.scrollTopNext = true; if (hub.page === "mronde") hub.renderPage(); else hub.navigate("mronde"); }

export function renderRonde(hub: HubView, el: HTMLElement) {
	const s = rs(hub); const list = sync(hub);
	const c = cppt(hub);
	const rooms = [...new Set(c.patients.filter((p) => !p.done).map((p) => p.room).filter(Boolean))].sort();
	const wrap = el.createDiv("mp-rd"); wrap.style.setProperty("--c", "#0284c7");
	// kepala
	const hd = wrap.createDiv("mp-rd-head");
	const ht = hd.createDiv("mp-rd-ht");
	ht.createDiv({ cls: "mp-rd-k", text: "MODE RONDE · " + new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }).toUpperCase() });
	const nDone = list.filter((p) => s.d[p.id]?.done).length;
	ht.createDiv({ cls: "mp-rd-t", text: list.length ? `${nDone}/${list.length} pasien divisit` : "Belum ada pasien rawat" });
	const hv = hd.createDiv("mp-rd-hv");
	const vb = (id: RS["view"], ic: string, l: string) => { const b = hv.createEl("button", { cls: "mp-rd-vb" + (s.view === id ? " is-on" : "") }); setIcon(b.createSpan(), ic); b.createSpan({ text: l }); b.onclick = () => { s.view = id; sv(hub); hub.renderPage(); }; };
	vb("kartu", "layers", "Kartu"); vb("ringkas", "list-checks", "Ringkasan");
	if (list.length) {
		const seg = wrap.createDiv("mp-rd-seg");
		list.forEach((p, i) => {
			const d = s.d[p.id]; const sev = autoSev(hub, p.id).sev;
			const b = seg.createEl("button", { cls: "mp-rd-sg" + (d?.done ? " is-done" : "") + (i === s.idx && s.view === "kartu" ? " is-cur" : ""), attr: { "aria-label": p.name, title: p.name } });
			b.style.setProperty("--c", SEVC[sev][1]);
			b.onclick = () => { s.idx = i; s.view = "kartu"; sv(hub); hub.renderPage(); };
		});
	}
	if (rooms.length > 1) {
		const fl = wrap.createDiv("mp-rd-rooms");
		for (const r of ["", ...rooms]) { const b = fl.createEl("button", { cls: "mp-rd-room" + (s.room === r ? " is-on" : ""), text: r || "Semua ruang" }); b.onclick = () => { s.room = r; s.order = []; s.idx = 0; sv(hub); hub.renderPage(); }; }
	}
	if (!list.length) {
		const e = wrap.createDiv("mp-rd-empty");
		e.createDiv({ cls: "mp-rd-ee", text: "🛏️" });
		e.createDiv({ cls: "mp-rd-et", text: "Belum ada pasien rawat aktif" });
		e.createDiv({ cls: "mp-rd-es", text: "Tambahkan pasien di CPPT, atau coba dulu dengan pasien contoh." });
		const r = e.createDiv("mp-in-arow");
		btn(r, "Coba dengan data contoh", "sparkles", () => { void import("./smart").then((m) => { m.seedDemo(hub); hub.renderPage(); }); }, "primary");
		btn(r, "Buka CPPT", "clipboard-list", () => hub.navigate("medcppt"), "soft");
		return;
	}
	if (s.view === "ringkas") { summary(hub, wrap, list); return; }
	const pt = list[s.idx]; if (pt) ikutPasien(hub, pt.id);
	patientCard(hub, wrap, pt, list);
}

function spark(host: HTMLElement, label: string, vals: number[], unit: string, bad: (v: number) => boolean, fmt = (v: number) => String(v)) {
	const b = host.createDiv("mp-rd-sp" + (vals.length && bad(vals[vals.length - 1]) ? " is-bad" : ""));
	b.createDiv({ cls: "mp-rd-spl", text: label });
	b.createDiv({ cls: "mp-rd-spv", text: vals.length ? `${fmt(vals[vals.length - 1])}${unit}` : "–" });
	if (vals.length > 1) {
		const W = 84, H = 26; const mn = Math.min(...vals), mx = Math.max(...vals); const rg = mx - mn || 1;
		const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${H - 3 - ((v - mn) / rg) * (H - 6)}`).join(" ");
		const ns = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("class", "mp-rd-spg");
		const pl = document.createElementNS(ns, "polyline"); pl.setAttribute("points", pts); svg.appendChild(pl);
		const [lx, ly] = pts.split(" ").pop()!.split(",");
		const ci = document.createElementNS(ns, "circle"); ci.setAttribute("cx", lx); ci.setAttribute("cy", ly); ci.setAttribute("r", "2.6"); svg.appendChild(ci);
		b.appendChild(svg);
	}
}
const nv = (x?: string) => { const n = parseFloat(String(x ?? "").replace(",", ".")); return isFinite(n) ? n : NaN; };

function patientCard(hub: HubView, wrap: HTMLElement, pt: CpptPatient, list: CpptPatient[]) {
	const s = rs(hub); s.d[pt.id] ??= newRD(); const d = s.d[pt.id];
	const ns = notesOf(hub, pt.id); const ln = ns[0];
	const auto = autoSev(hub, pt.id);
	const card = wrap.createDiv("mp-rd-card" + (d.done ? " is-done" : ""));
	card.style.setProperty("--c", SEVC[auto.sev][1]);
	// geser kiri/kanan untuk pindah pasien
	let x0 = 0, y0 = 0;
	card.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
	card.addEventListener("touchend", (e) => { const t = e.target as HTMLElement; if (t.closest("input, textarea, .mp-rd-fhb, .mp-rd-chips")) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(hub, list, dx < 0 ? 1 : -1); }, { passive: true });
	const top = card.createDiv("mp-rd-top");
	top.createSpan({ cls: "mp-rd-sev", text: `${SEVC[auto.sev][0]}${auto.score !== null ? ` · NEWS2 ${auto.score}` : ""}` });
	top.createSpan({ cls: "mp-rd-n", text: `${s.idx + 1} / ${list.length}` });
	if (d.done) top.createSpan({ cls: "mp-rd-ok", text: "✓ tercatat " + new Date(d.done).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) });
	const nm = card.createDiv("mp-rd-name"); nm.setText(pt.name);
	card.createDiv({ cls: "mp-rd-meta", text: [[pt.sex, pt.age].filter(Boolean).join(" "), pt.room && `${pt.room}${pt.bed ? " · bed " + pt.bed : ""}`, `hari rawat ke-${losDays(pt)}`, pt.dpjp && `DPJP ${pt.dpjp}`].filter(Boolean).join(" · ") });
	if (pt.allergy) card.createDiv({ cls: "mp-igd-allergy is-sm", text: `⚠ Alergi: ${pt.allergy}` });
	const dx = ln?.dx.map((x) => x.name).join("; ") || ln?.a?.split("\n")[0] || "Belum ada asesmen";
	const dxe = card.createDiv("mp-rd-dx"); dxe.createSpan({ cls: "mp-rd-lbl", text: "Masalah aktif" }); dxe.createSpan({ text: dx });
	// tren TTV
	const chron = [...ns].reverse().filter((n) => n.vit && Object.keys(n.vit).length).slice(-8);
	const sp = card.createDiv("mp-rd-spk");
	spark(sp, "TD sistolik", chron.map((n) => nv(n.vit.td?.split("/")[0])).filter(isFinite), "", (v) => v < 90 || v > 180);
	spark(sp, "Nadi", chron.map((n) => nv(n.vit.n)).filter(isFinite), "", (v) => v < 50 || v > 120);
	spark(sp, "Suhu", chron.map((n) => nv(n.vit.t)).filter(isFinite), "°", (v) => v >= 38 || v < 35.5, (v) => v.toLocaleString("id-ID"));
	spark(sp, "SpO₂", chron.map((n) => nv(n.vit.spo2)).filter(isFinite), "%", (v) => v < 94);
	spark(sp, "RR", chron.map((n) => nv(n.vit.rr)).filter(isFinite), "", (v) => v > 24 || v < 10);
	// lab & asesmen
	const info = card.createDiv("mp-rd-info");
	const lab = labSummary(hub, pt.id, 4);
	if (lab.length) { const b = info.createDiv("mp-rd-box"); b.createDiv({ cls: "mp-rd-lbl", text: "🧪 Lab" }); for (const l of lab) b.createDiv({ cls: "mp-rd-li" + (/\((tinggi|rendah|kritis|H|L)/i.test(l) ? " is-ab" : ""), text: l }); }
	const asx = lastAssess(hub, pt.id);
	const ab = info.createDiv("mp-rd-box"); ab.createDiv({ cls: "mp-rd-lbl", text: "🩹 Asesmen" });
	if (asx.length) for (const h of asx) ab.createDiv({ cls: "mp-rd-li is-" + h.tone, text: histLine(h) }); else ab.createDiv({ cls: "mp-rd-li is-mut", text: "Belum ada (jatuh, nyeri, gizi, dekubitus)" });
	const abb = ab.createEl("button", { cls: "mp-rd-link", text: "Nilai sekarang →" }); abb.onclick = () => openAsesmen(hub, pt.id, "jatuh");
	const tk = jaga(hub.plugin).tasks.filter((t) => t.pid === pt.id && !t.done);
	if (tk.length) {
		const b = info.createDiv("mp-rd-box"); b.createDiv({ cls: "mp-rd-lbl", text: `✅ Tugas terbuka (${tk.length})` });
		for (const t of tk.slice(0, 5)) { const r = b.createEl("label", { cls: "mp-rd-task" }); const cb = r.createEl("input", { type: "checkbox" }); r.createSpan({ text: t.text }); cb.onchange = () => { t.done = true; t.doneAt = Date.now(); play("coin"); sv(hub); r.addClass("is-done"); }; }
	}
	// S
	const sec = (e: string, t: string, sub = "") => { const x = card.createDiv("mp-rd-sec"); const h = x.createDiv("mp-rd-sh"); h.createSpan({ cls: "mp-rd-se", text: e }); h.createSpan({ cls: "mp-rd-st", text: t }); if (sub) h.createSpan({ cls: "mp-rd-ss", text: sub }); return x; };
	const sS = sec("💬", "Keluhan hari ini (S)");
	const sch = sS.createDiv("mp-rd-chips");
	for (const x of S_CHIPS) { const b = sch.createEl("button", { cls: "mp-rd-chip" + (d.sc.includes(x) ? " is-on" : ""), text: x }); b.onclick = () => { d.sc = d.sc.includes(x) ? d.sc.filter((y) => y !== x) : [...d.sc, x]; b.toggleClass("is-on", d.sc.includes(x)); play("click"); sv(hub); }; }
	const si = sS.createEl("input", { cls: "mp-rd-in", type: "text", attr: { placeholder: "Tambahan keluhan / cerita pasien…" } }); si.value = d.s; si.oninput = () => { d.s = si.value; sv(hub); };
	// TTV
	const sV = sec("🩺", "TTV sekarang (O)", "kosongkan bila belum diukur");
	const vg = sV.createDiv("mp-rd-vit");
	const vin = (k: keyof CpptVit, l: string, ph: string) => { const f = vg.createDiv("mp-rd-vf"); f.createEl("label", { text: l }); const i = f.createEl("input", { type: "text", attr: { placeholder: ph, inputmode: k === "td" ? "text" : "decimal" } }); i.value = d.vit[k] ?? ""; i.oninput = () => { d.vit[k] = i.value.trim() || undefined; sv(hub); upd(); }; };
	vin("td", "TD", "120/80"); vin("n", "Nadi", "88"); vin("rr", "RR", "20"); vin("t", "Suhu", "36,8"); vin("spo2", "SpO₂", "98");
	const nw = sV.createDiv("mp-rd-news");
	const upd = () => { const k = vitToK(d.vit); nw.empty(); if (!(k.rr || k.n || k.spo2 || k.td || k.s)) return; const e = news2(k); nw.setText(`NEWS2 sekarang ${e.score} — ${e.label}`); nw.className = "mp-rd-news is-" + e.tone; };
	upd();
	// FAST HUGS BID
	const sF = sec("🤗", "FAST HUGS BID", "ketuk: ✓ sesuai → ⚠ perlu tindakan");
	const fg = sF.createDiv("mp-rd-fhb");
	for (const [k, l, h] of FHB) {
		const b = fg.createEl("button", { cls: "mp-rd-f is-m" + (d.chk[k] ?? 0) });
		b.createSpan({ cls: "mp-rd-fk", text: k.replace("2", "") }); const tx = b.createSpan({ cls: "mp-rd-ft" }); tx.createSpan({ cls: "mp-rd-fl", text: l }); tx.createSpan({ cls: "mp-rd-fh", text: h });
		const mk = b.createSpan({ cls: "mp-rd-fm", text: ["", "✓", "⚠"][d.chk[k] ?? 0] });
		b.onclick = () => { const v = (((d.chk[k] ?? 0) + 1) % 3) as Mark; d.chk[k] = v; b.className = "mp-rd-f is-m" + v; mk.setText(["", "✓", "⚠"][v]); play("click"); sv(hub); };
	}
	// rencana
	const sP = sec("🗒️", "Rencana hari ini (P)");
	const pch = sP.createDiv("mp-rd-chips");
	const pa = sP.createEl("textarea", { cls: "mp-rd-ta", attr: { rows: "3", placeholder: "Satu baris = satu rencana. Ketik ;; untuk frasa cepat." } });
	pa.value = d.plan; pa.oninput = () => { d.plan = pa.value; sv(hub); };
	for (const x of P_CHIPS) { const b = pch.createEl("button", { cls: "mp-rd-chip", text: "＋ " + x }); b.onclick = () => { d.plan = (d.plan.trim() ? d.plan.replace(/\s*$/, "") + "\n" : "") + x; pa.value = d.plan; sv(hub); play("click"); }; }
	const tt = sP.createEl("label", { cls: "mp-rd-tog" }); const tcb = tt.createEl("input", { type: "checkbox" }); tcb.checked = d.toTask; tt.createSpan({ text: "Jadikan tiap baris rencana & item ⚠ sebagai tugas jaga" }); tcb.onchange = () => { d.toTask = tcb.checked; sv(hub); };
	// pulang
	const sQ = sec("🏠", "Kesiapan pulang");
	const qn = PULANG.filter(([k]) => d.pul[k]).length;
	const qr = sQ.createDiv("mp-rd-pul");
	const ring = qr.createDiv("mp-rd-pr"); ring.style.setProperty("--p", String(qn / PULANG.length)); const rv = ring.createSpan({ text: `${qn}/${PULANG.length}` });
	const qg = qr.createDiv("mp-rd-pg");
	const ready = sQ.createDiv("mp-rd-ready");
	const rdy = () => { const n = PULANG.filter(([k]) => d.pul[k]).length; ring.style.setProperty("--p", String(n / PULANG.length)); rv.setText(`${n}/${PULANG.length}`); ready.empty(); ready.toggleClass("is-on", n === PULANG.length); if (n === PULANG.length) { ready.createSpan({ text: "🎉 Semua kriteria terpenuhi — usulkan pulang ke DPJP" }); const b = ready.createEl("button", { text: "Papan pulang →" }); b.onclick = () => { void import("./bed").then((m) => m.openBed(hub, "pulang", pt.id)); }; } };
	for (const [k, l] of PULANG) { const b = qg.createEl("button", { cls: "mp-rd-q" + (d.pul[k] ? " is-on" : ""), text: l }); b.onclick = () => { d.pul[k] = !d.pul[k]; b.toggleClass("is-on", !!d.pul[k]); play("click"); sv(hub); rdy(); }; }
	rdy();
	// aksi
	const bar = wrap.createDiv("mp-rd-bar");
	const prev = bar.createEl("button", { cls: "mp-rd-nav", attr: { "aria-label": "Pasien sebelumnya" } }); setIcon(prev, "chevron-left"); prev.onclick = () => go(hub, list, -1); prev.disabled = s.idx === 0;
	const more = bar.createEl("button", { cls: "mp-rd-sk", text: "Lewati" }); more.onclick = () => go(hub, list, 1);
	const hist = bar.createEl("button", { cls: "mp-rd-sk is-hist", text: "Riwayat" }); hist.onclick = () => cpptOpenPatient(hub, pt.id);
	const save = bar.createEl("button", { cls: "mp-rd-save" }); setIcon(save.createSpan(), "check"); save.createSpan({ text: d.done ? "Perbarui & lanjut" : "Simpan ke CPPT & lanjut" }); save.title = "Tulis catatan SOAP ke CPPT, buat tugas, lalu ke pasien berikutnya";
	save.onclick = () => { commit(hub, pt, d, ln); play("coin"); const nx = list.findIndex((p, i) => i > s.idx && !s.d[p.id]?.done); if (nx >= 0) s.idx = nx; else if (list.every((p) => s.d[p.id]?.done)) s.view = "ringkas"; else s.idx = Math.min(list.length - 1, s.idx + 1); sv(hub); hub.scrollTopNext = true; hub.renderPage(); };
	// keyboard ← →
	wrap.tabIndex = -1;
	wrap.onkeydown = (e) => { const t = e.target as HTMLElement; if (t.closest("input, textarea")) return; if (e.key === "ArrowRight") go(hub, list, 1); else if (e.key === "ArrowLeft") go(hub, list, -1); };
	setActiveFromCppt(hub, pt.id, true);
}
function go(hub: HubView, list: CpptPatient[], dir: number) { const s = rs(hub); const n = s.idx + dir; if (n < 0 || n >= list.length) return; s.idx = n; sv(hub); play("click"); hub.scrollTopNext = true; hub.renderPage(); }

function commit(hub: HubView, pt: CpptPatient, d: RD, ln?: CpptNote) {
	const c = cppt(hub); const j = jaga(hub.plugin);
	const ok = FHB.filter(([k]) => d.chk[k] === 1).map(([, l]) => l);
	const need = FHB.filter(([k]) => d.chk[k] === 2).map(([, l, h]) => `${l} (${h.replace(/\?$/, "")})`);
	const vl = [d.vit.td && `TD ${d.vit.td} mmHg`, d.vit.n && `N ${d.vit.n} x/mnt`, d.vit.rr && `RR ${d.vit.rr} x/mnt`, d.vit.t && `S ${d.vit.t} °C`, d.vit.spo2 && `SpO₂ ${d.vit.spo2}%`].filter(Boolean).join(", ");
	const pq = PULANG.filter(([k]) => d.pul[k]).length;
	const S = [d.sc.join(", "), d.s].filter(Boolean).join(". ") || "Keluhan tidak berubah";
	const O = [vl && `TTV: ${vl}`, ok.length && `FAST HUGS BID sesuai: ${ok.join(", ")}`, need.length && `Perlu tindakan: ${need.join("; ")}`, pq && `Kesiapan pulang ${pq}/${PULANG.length}${pq === PULANG.length ? " — memenuhi kriteria pulang" : ""}`].filter(Boolean).join("\n");
	const A = ln?.a || ln?.dx.map((x) => `${x.name}${x.icd ? ` (${x.icd})` : ""}`).join("; ") || "";
	const planLines = d.plan.split("\n").map((x) => x.trim()).filter(Boolean);
	const P = [...planLines.map((x) => "- " + x), ...(pq === PULANG.length ? ["- Usul pulang ke DPJP"] : [])].join("\n") || (ln?.p ?? "");
	const vit: CpptVit = { ...d.vit };
	const old = d.noteId ? c.notes.find((n) => n.id === d.noteId) : undefined;
	if (old) { Object.assign(old, { s: S, o: O, a: A, p: P, vit, edited: Date.now() }); }
	else {
		const n: CpptNote = { id: uid(), pid: pt.id, t: Date.now(), s: S, o: O, a: A, p: P, instr: ln?.instr ?? "", vit, dx: (ln?.dx ?? []).map((x) => ({ ...x })), by: docName(hub) };
		c.notes.push(n); d.noteId = n.id;
		if (d.toTask) {
			for (const x of planLines.filter((x) => !/^lanjut terapi$/i.test(x))) j.tasks.push({ id: uid(), text: x, pid: pt.id, t: Date.now(), pri: "normal" });
			for (const x of FHB.filter(([k]) => d.chk[k] === 2)) j.tasks.push({ id: uid(), text: `${x[1]}: ${x[2]}`, pid: pt.id, t: Date.now(), pri: "normal" });
		}
	}
	d.done = Date.now();
}

function summary(hub: HubView, wrap: HTMLElement, list: CpptPatient[]) {
	const s = rs(hub); const j = jaga(hub.plugin);
	const done = list.filter((p) => s.d[p.id]?.done);
	const ready = list.filter((p) => PULANG.every(([k]) => s.d[p.id]?.pul[k]));
	const crit = list.filter((p) => autoSev(hub, p.id).sev === "kritis");
	const tk = j.tasks.filter((t) => !t.done && list.some((p) => p.id === t.pid));
	const hero = wrap.createDiv("mp-rd-sum" + (done.length === list.length ? " is-done" : ""));
	hero.createDiv({ cls: "mp-rd-sume", text: done.length === list.length ? "🎉" : "🚶" });
	hero.createDiv({ cls: "mp-rd-sumt", text: done.length === list.length ? "Ronde selesai!" : `${list.length - done.length} pasien belum divisit` });
	const st = hero.createDiv("mp-rd-sumg");
	const tile = (n: number, l: string, c: string) => { const x = st.createDiv("mp-bc-st"); x.style.setProperty("--c", c); x.createDiv({ cls: "mp-bc-sn", text: String(n) }); x.createDiv({ cls: "mp-bc-sl", text: l }); };
	tile(done.length, "divisit", "#0ea5e9"); tile(tk.length, "tugas terbuka", "#7c3aed"); tile(ready.length, "siap pulang", "#16a34a"); tile(crit.length, "kritis", "#dc2626");
	const lines: string[] = [`*TO-DO TIM PASCA-VISITE* — ${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}`];
	const lst = wrap.createDiv("mp-rd-sl");
	for (const p of list) {
		const d = s.d[p.id]; const sev = autoSev(hub, p.id).sev;
		const r = lst.createDiv("mp-rd-sr" + (d?.done ? " is-done" : ""));
		r.style.setProperty("--c", SEVC[sev][1]);
		const h = r.createDiv("mp-rd-srh"); h.createSpan({ cls: "mp-rd-srn", text: p.name }); h.createSpan({ cls: "mp-rd-srm", text: [p.room, d?.done ? "✓ divisit" : "belum"].filter(Boolean).join(" · ") });
		const ts = j.tasks.filter((t) => t.pid === p.id && !t.done);
		if (ts.length) { const u = r.createDiv("mp-rd-srt"); for (const t of ts) u.createDiv({ text: "☐ " + t.text }); }
		if (PULANG.every(([k]) => d?.pul[k])) r.createDiv({ cls: "mp-rd-srp", text: "🏠 Memenuhi kriteria pulang" });
		r.onclick = () => { s.idx = list.indexOf(p); s.view = "kartu"; sv(hub); hub.renderPage(); };
		lines.push("", `*${p.name}*${p.room ? ` (${p.room}${p.bed ? "/" + p.bed : ""})` : ""}${sev === "kritis" ? " 🔴" : sev === "waspada" ? " 🟡" : ""}`);
		if (ts.length) ts.forEach((t) => lines.push(`☐ ${t.text}`)); else lines.push("— tidak ada tugas terbuka");
		if (PULANG.every(([k]) => d?.pul[k])) lines.push("🏠 usul pulang");
	}
	const txt = lines.join("\n");
	const r = wrap.createDiv("mp-in-arow");
	btn(r, "WhatsApp tim", "send", () => void shareWa(txt), "primary");
	btn(r, "Salin to-do", "copy", () => void copy(txt), "soft");
	btn(r, "Serah terima SBAR", "repeat", () => { setHubTab(hub, "rawat", "serah"); hub.navigate("medcppt"); }, "soft");
	btn(r, "Ulang ronde", "rotate-ccw", () => { s.d = {}; s.idx = 0; s.order = []; s.view = "kartu"; sv(hub); hub.renderPage(); }, "ghost");
	note(wrap, "Catatan ronde masuk ke CPPT pasien masing-masing; tugas muncul di Tugas jaga & pengingat.", "", "info");
}

// ================================================================== LAPORAN JAGA
type Shift = "pagi" | "siang" | "malam";
interface LJ { shift: Shift; date: string; ev: string; kendala: string; to: string; meninggal: string; hist: { id: string; t: number; label: string; txt: string }[]; set: string }
const lj = (hub: HubView) => store<LJ>(hub, "lapjaga", () => ({ shift: "pagi", date: "", ev: "", kendala: "", to: "", meninggal: "", hist: [], set: "" }));
const SHIFT: Record<Shift, [string, number, number]> = { pagi: ["Pagi 07.00–14.00", 7, 14], siang: ["Siang 14.00–21.00", 14, 21], malam: ["Malam 21.00–07.00", 21, 31] };
function curShift(): [Shift, string] { const n = new Date(); const h = n.getHours(); if (h < 7) { const y = new Date(n.getTime() - 864e5); return ["malam", isoDay(y)]; } return [h < 14 ? "pagi" : h < 21 ? "siang" : "malam", isoDay(n)]; }
function windowOf(date: string, sh: Shift): [number, number] { const [y, m, d] = date.split("-").map(Number); const [, a, b] = SHIFT[sh]; return [new Date(y, m - 1, d, a).getTime(), new Date(y, m - 1, d, b).getTime()]; }

export function renderLapJaga(hub: HubView, el: HTMLElement) {
	const L = lj(hub);
	const stamp = isoDay() + new Date().getHours();
	if (!L.date || L.set !== stamp.slice(0, 10)) { const [sh, dt] = curShift(); L.shift = sh; L.date = dt; L.set = stamp.slice(0, 10); }
	const [from, to] = windowOf(L.date, L.shift);
	const c = cppt(hub); const j = jaga(hub.plugin);
	const igd = rekap(hub, from, to, "igd"); const poli = rekap(hub, from, to, "poli");
	const act = c.patients.filter((p) => !p.done);
	const masuk = c.patients.filter((p) => p.created >= from && p.created < to);
	const pulang = c.patients.filter((p) => p.done && p.doneAt && p.doneAt >= from && p.doneAt < to);
	const notes = c.notes.filter((n) => n.t >= from && n.t < to);
	const tDone = j.tasks.filter((t) => t.doneAt && t.doneAt >= from && t.doneAt < to);
	const tOpen = j.tasks.filter((t) => !t.done);
	const watch = act.map((p) => ({ p, a: autoSev(hub, p.id) })).filter((x) => x.a.sev === "kritis" || x.a.sev === "waspada").sort((a, b) => sevRank(a.a.sev) - sevRank(b.a.sev));
	// pemilih shift
	const top = el.createDiv("mp-lj-top");
	const sg = top.createDiv("mp-lj-seg");
	for (const k of ["pagi", "siang", "malam"] as Shift[]) { const b = sg.createEl("button", { cls: "mp-lj-sb" + (L.shift === k ? " is-on" : "") }); b.createSpan({ text: k === "pagi" ? "🌅" : k === "siang" ? "🌤️" : "🌙" }); b.createSpan({ text: SHIFT[k][0] }); b.onclick = () => { L.shift = k; sv(hub); hub.renderPage(); }; }
	const di = top.createEl("input", { cls: "mp-lj-date", type: "date" }); di.value = L.date; di.onchange = () => { L.date = di.value || isoDay(); sv(hub); hub.renderPage(); };
	// angka
	const g = el.createDiv("mp-bc-stats mp-lj-stats");
	const tile = (n: number | string, l: string, col: string) => { const x = g.createDiv("mp-bc-st"); x.style.setProperty("--c", col); x.createDiv({ cls: "mp-bc-sn", text: String(n) }); x.createDiv({ cls: "mp-bc-sl", text: l }); };
	tile(igd.igd, "pasien IGD", "#dc2626"); tile(poli.poli, "pasien poli", "#0891b2"); tile(act.length, "rawat aktif", "#0ea5e9"); tile(masuk.length, "masuk rawat", "#7c3aed");
	tile(pulang.length, "pulang", "#16a34a"); tile((igd.dispo.rujuk ?? 0), "dirujuk", "#d97706"); tile(watch.length, "perlu dipantau", "#e11d48"); tile(tOpen.length, "tugas terbuka", "#64748b");
	if (igd.igd) {
		const tb = el.createDiv("mp-lj-tri");
		const TC = ["#dc2626", "#f97316", "#eab308", "#22c55e", "#3b82f6"];
		igd.tri.forEach((n, i) => { if (!n) return; const x = tb.createDiv("mp-lj-tr"); x.style.flex = String(n); x.style.background = TC[i]; x.setText(`T${i + 1}: ${n}`); });
	}
	// pantau
	if (watch.length) {
		const w = el.createDiv("mp-lj-watch");
		w.createDiv({ cls: "mp-pz-sec", text: "Pasien perlu dipantau shift berikutnya" });
		for (const { p, a } of watch) { const ln = notesOf(hub, p.id)[0]; const r = w.createDiv("mp-lj-w"); r.style.setProperty("--c", SEVC[a.sev][1]); r.createSpan({ cls: "mp-lj-wn", text: `${SEVC[a.sev][0].split(" ")[0]} ${p.name}` }); r.createSpan({ cls: "mp-lj-ws", text: [p.room, a.score !== null ? `NEWS2 ${a.score}` : "", ln?.a?.split("\n")[0]].filter(Boolean).join(" · ") }); }
	}
	// isian manual
	const f = el.createDiv("mp-in-g2");
	const ta = (lbl: string, k: "ev" | "kendala" | "meninggal" | "to", ph: string, rows = 2) => { const x = f.createDiv("mp-k-field"); x.createEl("label", { cls: "mp-k-label", text: lbl }); const t = x.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: String(rows), placeholder: ph } }); t.value = L[k]; t.oninput = () => { L[k] = t.value; sv(hub); pre.setText(build()); }; };
	ta("Kejadian penting", "ev", "mis. 1 pasien code blue berhasil ROSC, 2 tindakan hecting, pasien jatuh 0", 3);
	ta("Kendala (obat, alat, SDM, kamar)", "kendala", "mis. ruang ICU penuh, stok ceftriaxone menipis", 3);
	ta("Meninggal (inisial, jam, penyebab)", "meninggal", "kosongkan bila tidak ada");
	ta("Diserahkan kepada", "to", "dr. … (jaga berikutnya)", 1);
	const build = () => {
		const D = new Date(from);
		const L2 = [`*LAPORAN JAGA ${L.shift.toUpperCase()}* — ${D.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} (${SHIFT[L.shift][0].split(" ")[1]})`, `Dokter jaga: ${docName(hub)}`, ""];
		L2.push(`IGD: ${igd.igd} pasien${igd.igd ? ` (${igd.tri.map((n, i) => n ? `T${i + 1}=${n}` : "").filter(Boolean).join(", ")})` : ""}`);
		const dsp = Object.entries(igd.dispo).map(([k, n]) => `${DISPO_NAME[k as keyof typeof DISPO_NAME] ?? k} ${n}`).join(", ");
		if (dsp) L2.push(`Disposisi IGD: ${dsp}`);
		if (poli.poli) L2.push(`Poli: ${poli.poli} pasien`);
		L2.push(`Rawat inap: ${act.length} aktif · masuk ${masuk.length} · pulang ${pulang.length}`, `CPPT ditulis: ${notes.length} · tugas selesai ${tDone.length} · terbuka ${tOpen.length}`);
		if (igd.dx.length) L2.push("", "Diagnosis terbanyak IGD: " + igd.dx.slice(0, 5).map((d) => `${d[0]} (${d[2]})`).join(", "));
		if (watch.length) { L2.push("", "*Perlu dipantau:*"); for (const { p, a } of watch) L2.push(`${a.sev === "kritis" ? "🔴" : "🟡"} ${p.name}${p.room ? ` (${p.room})` : ""}${a.score !== null ? ` NEWS2 ${a.score}` : ""} — ${notesOf(hub, p.id)[0]?.a?.split("\n")[0] ?? ""}`); }
		if (L.meninggal.trim()) L2.push("", `Meninggal: ${L.meninggal.trim()}`);
		if (L.ev.trim()) L2.push("", `Kejadian penting: ${L.ev.trim()}`);
		if (L.kendala.trim()) L2.push("", `Kendala: ${L.kendala.trim()}`);
		if (L.to.trim()) L2.push("", `Diserahkan kepada: ${L.to.trim()}`);
		return L2.join("\n");
	};
	const pre = el.createEl("pre", { cls: "mp-in-msg mp-lj-pre", text: build() });
	const r = el.createDiv("mp-in-arow");
	btn(r, "WhatsApp", "send", () => void shareWa(build()), "primary");
	btn(r, "Salin", "copy", () => void copy(build()), "soft");
	btn(r, "PDF", "file-text", () => void lapPdf(hub, build()), "soft");
	btn(r, "Simpan ke riwayat", "save", () => { L.hist.unshift({ id: uid(), t: Date.now(), label: `${SHIFT[L.shift][0]} · ${L.date}`, txt: build() }); if (L.hist.length > 90) L.hist.length = 90; L.ev = ""; L.kendala = ""; L.meninggal = ""; play("coin"); sv(hub); hub.renderPage(); }, "ghost");
	if (L.hist.length) {
		el.createDiv({ cls: "mp-pz-sec", text: "Riwayat laporan jaga" });
		for (const h of L.hist.slice(0, 20)) {
			const row = el.createDiv("mp-lj-h");
			row.createSpan({ cls: "mp-lj-hl", text: h.label });
			const cp = row.createEl("button", { attr: { "aria-label": "Salin" } }); setIcon(cp, "copy"); cp.onclick = () => void copy(h.txt);
			const pd = row.createEl("button", { attr: { "aria-label": "PDF" } }); setIcon(pd, "file-text"); pd.onclick = () => void lapPdf(hub, h.txt);
			const x = row.createEl("button", { attr: { "aria-label": "Hapus" } }); setIcon(x, "trash-2"); x.onclick = () => { L.hist = L.hist.filter((y) => y.id !== h.id); sv(hub); hub.renderPage(); };
		}
	}
}
async function lapPdf(hub: HubView, txt: string) {
	const ls = txt.split("\n"); const title = ls[0].replace(/\*/g, "");
	const blocks = ls.slice(1).map((l) => (l.trim() ? { p: l.replace(/\*/g, ""), style: (/^\*.*\*$/.test(l.trim()) ? "bold" : "normal") as "bold" | "normal" } : { space: 2 }));
	const c = pdfBuild({ title, kop: { title: cppt(hub).header?.faskes || "LAPORAN JAGA", lines: [cppt(hub).header?.unit || "", cppt(hub).header?.addr || ""].filter(Boolean) }, blocks: [...blocks, { sign: { name: docName(hub), sub: "Dokter jaga" } }] });
	await pdfSave(hub, c, "Laporan jaga", `Laporan jaga ${isoDay()} ${Date.now() % 10000}`);
}
