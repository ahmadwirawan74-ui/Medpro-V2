/**
 * MedPro 4.0 — Papan bed & pasien pulang.
 * Denah bangsal visual (kosong / terisi / rencana pulang / isolasi) dari pasien rawat CPPT, warna sesuai status klinis
 * otomatis (NEWS2), atur ruangan & jumlah bed, pindah bed, lalu alur pulang: checklist pulang, jadwal kontrol, dan
 * ringkasan pulang (PDF) yang tersusun otomatis dari CPPT, lab & resep terakhir.
 */
import { setActiveFromCppt } from "./smart";
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { ikutPasien, pakaiPasien } from "./padu/pasien";
import { siar } from "./padu/peristiwa";
import { penunjukPasien } from "./shell/state";
import { CpptPatient, cppt, cpptNewNote } from "./med-cppt";
import { autoSev } from "./rawat";
import { losDays } from "./cppt-plus";
import { openPasien } from "./pasien";
import { rxs } from "./rx-pro";
import { LABP, flag, labsOf } from "./f-labtren";
import { askText, docInfo, pdfBuild, pdfSave, store, tgl } from "./kit";
import { play } from "./sound";

export interface Room { id: string; name: string; beds: number; kind: string }
export interface BS { rooms: Room[]; plan: Record<string, string>; iso: Record<string, string>; chk: Record<string, Record<string, boolean>>; sel: string; view: "denah" | "pulang"; edu: Record<string, string> }
export const bs = (hub: HubView) => store<BS>(hub, "bed", () => ({ rooms: [], plan: {}, iso: {}, chk: {}, sel: "", view: "denah", edu: {} }));
const sv = (hub: HubView) => hub.plugin.requestSave();
const uid = () => Math.random().toString(36).slice(2, 9), hariTgl = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const SEVC: Record<string, string> = { kritis: "#dc2626", waspada: "#d97706", stabil: "#16a34a", "": "#64748b" };
const CHK: [string, string][] = [["resume", "Resume medis ditulis"], ["obat", "Obat pulang diresepkan & dijelaskan"], ["edu", "Edukasi tanda bahaya & kapan kembali"], ["kontrol", "Jadwal kontrol ditentukan"], ["alat", "Infus/kateter/drain dilepas"], ["lab", "Hasil lab/penunjang terakhir ditinjau"], ["surat", "Surat keterangan sakit/rujuk balik bila perlu"], ["adm", "Administrasi (BPJS/asuransi) selesai"]];
const EDU_DEF = "Segera kembali ke IGD bila: demam tinggi tidak turun, sesak napas, nyeri dada, muntah terus/tidak bisa minum, perdarahan, kejang, penurunan kesadaran, atau keluhan memburuk.";

penunjukPasien("bed", (hub, pid) => { const s = bs(hub); if (pid && cppt(hub).patients.some((p) => p.id === pid && !p.done)) s.sel = pid; });
/** Ruangan pada papan bed; ruangan yang sudah dipakai pasien ditambahkan sendiri. */
export function ruangBed(hub: HubView): Room[] { const s = bs(hub), act = cppt(hub).patients.filter((p) => !p.done); for (const p of act) if (p.room && !s.rooms.some((r) => r.name.toLowerCase() === p.room.toLowerCase())) s.rooms.push({ id: uid(), name: p.room, beds: Math.max(4, ...act.filter((x) => x.room === p.room).map((x) => parseInt(x.bed || "0") || 0)), kind: "" }); return s.rooms; }
export const isiBed = (hub: HubView, room: string, bed: string): CpptPatient | undefined => cppt(hub).patients.find((p) => !p.done && p.room.toLowerCase() === room.toLowerCase() && String(p.bed ?? "") === bed);
/** Pindah bed. Bed yang sudah terisi ditolak, supaya dua pasien tidak tercatat di tempat yang sama. */
export function pindahBed(hub: HubView, pid: string, room: string, bed: string): string { const p = cppt(hub).patients.find((x) => x.id === pid); if (!p) return "Pasien tidak ditemukan."; const o = bed ? isiBed(hub, room, bed) : undefined; if (o && o.id !== pid) return `Bed ${bed} di ${room} sudah terisi. Pilih bed lain.`; p.room = room; p.bed = bed; if (!p.admit) p.admit = hariTgl(new Date()); sv(hub); siar("encounter:changed", { pid, vid: "" }); return ""; }
export function openBed(hub: HubView, view: "denah" | "pulang" = "denah", pid = "") { const s = bs(hub); if (pid) pakaiPasien(hub, pid, { diam: true }); s.view = view; if (pid) s.sel = pid; hub.navigate("mbed"); }

export function renderBed(hub: HubView, el: HTMLElement) {
	const s = bs(hub); el.addClass("mp-bd");
	const act = cppt(hub).patients.filter((p) => !p.done);
	// ruang otomatis dari pasien bila belum diatur
	ruangBed(hub);
	const total = s.rooms.reduce((a, r) => a + r.beds, 0);
	const occ = act.filter((p) => p.room).length;
	const plan = act.filter((p) => s.plan[p.id]).length;
	// ---- kepala
	const hero = el.createDiv("mp-bd-hero");
	const pct = total ? Math.round((occ / total) * 100) : 0;
	const g = hero.createDiv("mp-bd-gauge"); g.style.setProperty("--p", String(pct));
	g.createDiv({ cls: "mp-bd-gv", text: `${pct}%` }); g.createDiv({ cls: "mp-bd-gl", text: "okupansi" });
	const st = hero.createDiv("mp-bd-stats");
	const k = (n: number | string, l: string, c = "") => { const d = st.createDiv("mp-bd-st " + c); d.createDiv({ cls: "mp-bd-stn", text: String(n) }); d.createDiv({ cls: "mp-bd-stl", text: l }); };
	k(occ, "terisi"); k(Math.max(0, total - occ), "kosong", "is-free"); k(plan, "rencana pulang", "is-plan"); k(Object.values(s.iso).filter(Boolean).length, "isolasi", "is-iso");
	const vw = el.createDiv("mp-bd-views");
	for (const [v, l] of [["denah", "🛏️ Denah bed"], ["pulang", `🏠 Pulang (${plan})`]] as const) { const b = vw.createEl("button", { cls: "mp-bd-vb" + (s.view === v ? " is-on" : ""), text: l }); b.onclick = () => { s.view = v; sv(hub); hub.renderPage(); }; }
	if (s.view === "pulang") return pulang(hub, el);
	// ---- legenda
	const lg = el.createDiv("mp-bd-legend");
	for (const [c, l] of [["#dc2626", "Kritis"], ["#d97706", "Waspada"], ["#16a34a", "Stabil"], ["#64748b", "Belum dinilai"], ["#7c3aed", "Isolasi"], ["#0ea5e9", "Rencana pulang"]]) { const x = lg.createSpan("mp-bd-lg"); x.createSpan({ cls: "mp-bd-dot" }).style.background = c; x.createSpan({ text: l }); }
	if (!s.rooms.length) { const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "🏥" }); e.createDiv({ text: "Belum ada ruangan. Tambahkan ruangan & jumlah bed, atau isi ruang/bed pasien di CPPT." }); }
	for (const r of s.rooms) {
		const box = el.createDiv("mp-bd-room");
		const h = box.createDiv("mp-bd-rh");
		const inRoom = act.filter((p) => p.room.toLowerCase() === r.name.toLowerCase());
		h.createDiv({ cls: "mp-bd-rn", text: r.name });
		h.createDiv({ cls: "mp-bd-rc", text: `${inRoom.length}/${r.beds} bed${r.kind ? " · " + r.kind : ""}` });
		const ed = h.createEl("button", { cls: "mp-bd-mini", attr: { type: "button", "aria-label": `Ubah jumlah bed ${r.name}`, title: "Ubah jumlah bed" } }); setIcon(ed, "settings-2");
		ed.onclick = async () => { const n = await askText(`Jumlah bed di ${r.name}`, String(r.beds)); if (n === null) return; const v = parseInt(n); if (v > 0 && v <= 60) { r.beds = v; sv(hub); hub.renderPage(); } };
		const grid = box.createDiv("mp-bd-grid");
		const n = Math.max(r.beds, inRoom.length);
		const byBed = new Map<string, CpptPatient>(); const loose: CpptPatient[] = [];
		for (const p of inRoom) { const bd = (p.bed || "").trim(); const k = parseInt(bd); if (bd && k >= 1 && k <= n && !byBed.has(String(k))) byBed.set(String(k), p); else loose.push(p); }
		for (let i = 1; i <= n; i++) { const key = String(i); const p = byBed.get(key) ?? (byBed.has(key) ? undefined : loose.shift()); tile(hub, grid, r, key, p); }
		for (const p of loose) tile(hub, grid, r, p.bed || "?", p);
	}
	const add = el.createEl("button", { cls: "mp-bd-add", text: "＋ Tambah ruangan" });
	add.onclick = async () => { const n = await askText("Nama ruangan (mis. Melati, ICU, Isolasi)"); if (!n) return; const b = await askText(`Jumlah bed di ${n}`, "6"); const v = parseInt(b ?? "6"); s.rooms.push({ id: uid(), name: n, beds: v > 0 ? Math.min(60, v) : 6, kind: /icu|hcu|picu|nicu/i.test(n) ? "intensif" : /isolasi/i.test(n) ? "isolasi" : "" }); sv(hub); hub.renderPage(); };
}

function tile(hub: HubView, el: HTMLElement, r: Room, bed: string, p?: CpptPatient) {
	const s = bs(hub);
	const t = el.createDiv("mp-bd-tile" + (p ? " is-occ" : " is-free"));
	t.createDiv({ cls: "mp-bd-bed", text: bed });
	if (!p) {
		t.createDiv({ cls: "mp-bd-free", text: "Kosong" });
		t.onclick = () => assign(hub, r, bed);
		return;
	}
	const sev = autoSev(hub, p.id).sev;
	t.style.setProperty("--c", SEVC[sev] ?? "#64748b");
	if (s.iso[p.id]) t.addClass("is-iso");
	if (s.plan[p.id]) t.addClass("is-plan");
	t.createDiv({ cls: "mp-bd-pn", text: p.name });
	const ln = cppt(hub).notes.filter((n) => n.pid === p.id).sort((a, b) => b.t - a.t)[0];
	t.createDiv({ cls: "mp-bd-dx", text: ln?.dx[0]?.name || ln?.a.split("\n")[0] || "—" });
	const f = t.createDiv("mp-bd-ft");
	f.createSpan({ text: `H${losDays(p)}` });
	if (p.allergy) f.createSpan({ text: "⚠" });
	if (s.iso[p.id]) f.createSpan({ cls: "mp-bd-tg is-iso", text: s.iso[p.id] });
	if (s.plan[p.id]) f.createSpan({ cls: "mp-bd-tg is-plan", text: "🏠 " + s.plan[p.id] });
	t.onclick = () => sheet(hub, r, p);
}

function overlay(title: string): { ov: HTMLElement; body: HTMLElement; close: () => void } {
	const ov = document.body.createDiv("mp-bd-ov");
	const card = ov.createDiv("mp mp-bd-sheet");
	const h = card.createDiv("mp-bd-sh"); h.createDiv({ cls: "mp-bd-sht", text: title });
	const x = h.createEl("button", { cls: "mp-bd-x" }); setIcon(x, "x");
	const close = () => ov.remove();
	x.onclick = close; ov.onclick = (e) => { if (e.target === ov) close(); };
	return { ov, body: card.createDiv("mp-bd-sb"), close };
}
function assign(hub: HubView, r: Room, bed: string) {
	const cand = cppt(hub).patients.filter((p) => !p.done && !p.bed);
	const { body, close } = overlay(`${r.name} · bed ${bed}`);
	if (!cand.length) body.createDiv({ cls: "mp-bd-mut", text: "Tidak ada pasien aktif tanpa bed. Tambahkan pasien baru di CPPT." });
	for (const p of cand) { const b = body.createEl("button", { cls: "mp-bd-opt", text: `${p.name}${p.room ? " (" + p.room + ")" : ""}` }); b.onclick = () => { p.room = r.name; p.bed = bed; if (!p.admit) p.admit = hariTgl(new Date()); sv(hub); close(); hub.renderPage(); new Notice(`${p.name} → ${r.name} bed ${bed}`); }; }
}
function sheet(hub: HubView, r: Room, p: CpptPatient) {
	const s = bs(hub);
	const { body, close } = overlay(p.name);
	body.createDiv({ cls: "mp-bd-mut", text: `${r.name} · bed ${p.bed || "?"} · hari ke-${losDays(p)}${p.allergy ? " · ⚠ " + p.allergy : ""}` });
	const g = body.createDiv("mp-bd-acts");
	const a = (e: string, l: string, on: () => void, c = "") => { const b = g.createEl("button", { cls: "mp-bd-act " + c }); b.createSpan({ cls: "mp-bd-ae", text: e }); b.createSpan({ text: l }); b.onclick = () => { close(); on(); }; };
	a("🗂️", "Profil pasien", () => openPasien(hub, p.id), "is-pri");
	a("👤", "Jadikan pasien aktif", () => { setActiveFromCppt(hub, p.id); hub.renderPage(); });
	a("✍️", "Tulis SOAP", () => cpptNewNote(hub, p.id, true));
	a("🏠", s.plan[p.id] ? "Batal rencana pulang" : "Rencana pulang", async () => { if (s.plan[p.id]) delete s.plan[p.id]; else { const d = await askText("Rencana pulang (mis. besok, 12/12)", "besok"); if (!d) return; s.plan[p.id] = d; } sv(hub); hub.renderPage(); });
	a("🦠", s.iso[p.id] ? "Lepas isolasi" : "Isolasi", async () => { if (s.iso[p.id]) delete s.iso[p.id]; else { const d = await askText("Jenis isolasi", "kontak", "kontak / droplet / udara"); if (!d) return; s.iso[p.id] = d; } sv(hub); hub.renderPage(); });
	a("↔️", "Pindah bed", async () => { const to = await askText("Pindah ke (ruang/bed), mis. Anggrek/3", `${p.room}/${p.bed}`); if (!to) return; const [rm, bd] = to.split("/").map((x) => x.trim()), g = pindahBed(hub, p.id, rm || p.room, bd || String(p.bed ?? "")); if (g) { new Notice(g); return; } hub.renderPage(); });
	a("✅", "Checklist pulang", () => { s.view = "pulang"; s.sel = p.id; sv(hub); hub.renderPage(); });
}

// ================================================================== PULANG
function pulang(hub: HubView, el: HTMLElement) {
	const s = bs(hub);
	const act = cppt(hub).patients.filter((p) => !p.done);
	const list = act.filter((p) => s.plan[p.id] || p.id === s.sel);
	const pick = el.createDiv("mp-bd-pick");
	pick.createSpan({ cls: "mp-bd-mut", text: "Pasien:" });
	const sel = pick.createEl("select");
	sel.createEl("option", { text: "— pilih pasien —", value: "" });
	for (const p of act) { const o = sel.createEl("option", { text: `${s.plan[p.id] ? "🏠 " : ""}${p.name}${p.room ? " · " + p.room : ""}`, value: p.id }); if (p.id === s.sel) o.selected = true; }
	sel.onchange = () => { s.sel = sel.value; sv(hub); hub.renderPage(); };
	if (!s.sel && list.length) s.sel = list[0].id;
	const p = act.find((x) => x.id === s.sel); if (p) ikutPasien(hub, p.id);
	if (!p) { el.createDiv({ cls: "mp-kl-empty", text: "Pilih pasien yang akan dipulangkan, atau tandai \"Rencana pulang\" di denah bed." }); return; }
	const chk = (s.chk[p.id] ??= {});
	const done = CHK.filter(([k]) => chk[k]).length;
	const card = el.createDiv("mp-bd-dc");
	const h = card.createDiv("mp-bd-dch");
	h.createDiv({ cls: "mp-bd-dcn", text: p.name });
	h.createDiv({ cls: "mp-bd-dcp", text: `${done}/${CHK.length}` });
	const bar = card.createDiv("mp-bd-prog"); bar.createDiv().style.width = `${(done / CHK.length) * 100}%`;
	for (const [k, l] of CHK) {
		const r = card.createEl("label", { cls: "mp-bd-ck" + (chk[k] ? " is-on" : "") });
		const i = r.createEl("input", { type: "checkbox" }); i.checked = !!chk[k];
		r.createSpan({ text: l });
		i.onchange = () => { chk[k] = i.checked; if (i.checked) play("coin"); sv(hub); hub.renderPage(); };
	}
	const f = card.createDiv("mp-bd-form");
	const ctl = f.createDiv("mp-bd-fi"); ctl.createEl("label", { text: "📅 Tanggal kontrol" });
	const ci = ctl.createEl("input", { type: "date" }); ci.value = p.ctrl ?? ""; ci.onchange = () => { p.ctrl = ci.value; chk.kontrol = !!ci.value; sv(hub); };
	const ed = f.createDiv("mp-bd-fi"); ed.createEl("label", { text: "⚠️ Edukasi tanda bahaya" });
	const ta = ed.createEl("textarea", { attr: { rows: "3" } }); ta.value = s.edu[p.id] ?? EDU_DEF; ta.oninput = () => { s.edu[p.id] = ta.value; sv(hub); };
	const acts = card.createDiv("mp-bd-dacts");
	const pdfB = acts.createEl("button", { cls: "mp-bd-btn", text: "📄 Ringkasan pulang (PDF)" }); pdfB.onclick = () => void dischargePdf(hub, p);
	const fin = acts.createEl("button", { cls: "mp-bd-btn is-go" + (done === CHK.length ? " is-ready" : ""), text: done === CHK.length ? "🏠 Pulangkan pasien" : `Pulangkan (${done}/${CHK.length})` });
	fin.onclick = () => {
		if (done < CHK.length && !confirmLike(fin)) return;
		p.done = true; p.doneAt = Date.now(); delete s.plan[p.id]; delete s.iso[p.id]; s.sel = "";
		play("achievement"); new Notice(`🏠 ${p.name} dipulangkan`); sv(hub); hub.renderPage();
	};
}
/** Ketuk dua kali untuk konfirmasi bila checklist belum lengkap (tanpa dialog). */
function confirmLike(b: HTMLElement): boolean { if (b.dataset.armed) return true; b.dataset.armed = "1"; b.setText("Checklist belum lengkap — ketuk lagi untuk tetap memulangkan"); b.addClass("is-warn"); window.setTimeout(() => { delete b.dataset.armed; }, 4000); return false; }

async function dischargePdf(hub: HubView, p: CpptPatient) {
	const s = bs(hub);
	const ns = cppt(hub).notes.filter((n) => n.pid === p.id).sort((a, b) => a.t - b.t);
	const first = ns[0], last = ns[ns.length - 1];
	const dx = [...new Map(ns.flatMap((n) => n.dx).map((d) => [d.name, d])).values()];
	const rx = rxs(hub).hist.filter((x) => x.pid === p.id).sort((a, b) => b.t - a.t)[0];
	const E = labsOf(hub, p.id); const L = E[E.length - 1];
	const d = docInfo(hub);
	const c = pdfBuild({
		title: "Ringkasan Pasien Pulang",
		kop: { title: cppt(hub).header.faskes || "Ringkasan Pulang", lines: [cppt(hub).header.addr, cppt(hub).header.unit].filter(Boolean) as string[], right: "RESUME" },
		blocks: [
			{ kv: [["Nama", p.name], ["No. RM", p.rm || "–"], ["Jenis kelamin / usia", [p.sex, p.age].filter(Boolean).join(" / ")], ["Ruang", [p.room, p.bed].filter(Boolean).join(" / ") || "–"], ["Tanggal masuk", p.admit ? tgl(new Date(p.admit)) : tgl(new Date(p.created))], ["Tanggal pulang", tgl(new Date())], ["Lama rawat", `${losDays(p)} hari`], ["DPJP", p.dpjp || d.name || "–"], ["Alergi", p.allergy || "Tidak ada"]] },
			{ h2: "Diagnosis" }, { list: dx.length ? dx.map((x) => `${x.name}${x.icd ? ` (${x.icd})` : ""}`) : ["–"] },
			{ h2: "Keluhan saat masuk" }, { p: first?.s || "–" },
			{ h2: "Kondisi saat pulang" }, { p: [last?.s && `S: ${last.s}`, last?.o && `O: ${last.o}`, last && Object.keys(last.vit ?? {}).length ? `TTV: ${Object.entries(last.vit).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(", ")}` : ""].filter(Boolean).join("\n") || "–" },
			...(L ? [{ h2: "Hasil lab terakhir" } as const, { p: Object.entries(L.v).map(([k, v]) => { const q = LABP.find((x) => x.k === k); if (!q) return ""; const fl = flag(q, v, p.sex); return `${q.l} ${v} ${q.u}${fl ? ` (${fl})` : ""}`; }).filter(Boolean).join(" · ") }] : []),
			{ h2: "Terapi pulang" }, { p: rx?.txt || last?.p || "–" },
			{ h2: "Jadwal kontrol" }, { p: p.ctrl ? tgl(new Date(p.ctrl)) : "Sesuai anjuran dokter" },
			{ h2: "Edukasi & tanda bahaya" }, { p: s.edu[p.id] ?? EDU_DEF },
			{ sign: { city: d.city, name: d.name ? (d.name.toLowerCase().startsWith("dr") ? d.name : "dr. " + d.name) : "", sub: d.sip ? "SIP " + d.sip : "" } },
		],
	});
	await pdfSave(hub, c, "Rawat/Pulang", `Ringkasan pulang ${p.name}`);
}
