/**
 * MedPro 1.3 — Triase korban massal & bencana: START (dewasa), JumpSTART (anak 1–8 th), dan SALT; kartu triase digital,
 * papan jumlah korban per kategori, triase ulang, penugasan transportasi, laporan PDF & teks SMS.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { cppt } from "./med-cppt";
import { askText, alertBox, btn, card, copy, empty, iconBtn, jam, note, pageHead, pdfBuild, pdfSave, seg, select, store, tabs, text, tgl, Tone, uid } from "./kit";
import { tanya } from "./ui/ds";

export type TCat = "merah" | "kuning" | "hijau" | "hitam" | "abu";
export const TC: Record<TCat, { l: string; sub: string; color: string; tone: Tone }> = {
	merah: { l: "MERAH", sub: "Segera (immediate)", color: "#dc2626", tone: "red" },
	kuning: { l: "KUNING", sub: "Tertunda (delayed)", color: "#eab308", tone: "amber" },
	hijau: { l: "HIJAU", sub: "Ringan (minor/walking wounded)", color: "#16a34a", tone: "green" },
	abu: { l: "ABU-ABU", sub: "Harapan hidup kecil (expectant, SALT)", color: "#64748b", tone: "slate" },
	hitam: { l: "HITAM", sub: "Meninggal", color: "#111827", tone: "slate" },
};
const ORDER: TCat[] = ["merah", "kuning", "hijau", "abu", "hitam"];
interface Victim { id: string; no: string; cat: TCat; sys: "start" | "jump" | "salt"; t: number; age: "dewasa" | "anak"; sex: "" | "L" | "P"; name: string; where: string; inj: string; acts: string[]; hist: { t: number; cat: TCat }[]; dest?: { to: string; by: string; t: number }; pid?: string }
interface Incident { id: string; name: string; type: string; place: string; start: number; victims: Victim[]; dests: string[]; closed?: boolean }
interface TS { incidents: Incident[]; cur: string }
const ts = (hub: HubView) => store<TS>(hub, "triase", () => ({ incidents: [], cur: "" }));
const ui = { tab: "papan", sys: "start" as "start" | "jump" | "salt", step: 0, path: [] as string[], draft: null as Partial<Victim> | null, filt: "" as "" | TCat, open: "" };

export function renderTriase(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = ts(hub);
	pageHead(el, { icon: "users-round", title: "Triase korban massal", sub: "START, JumpSTART & SALT · kartu triase digital · papan korban · laporan untuk gempa, kecelakaan kapal, banjir", color: "#b91c1c" });
	let inc = s.incidents.find((x) => x.id === s.cur);
	if (!inc) { setup(hub, el, s); return; }
	const bar = el.createDiv("mp-tri-incbar");
	bar.createSpan({ cls: "mp-tri-inc-t", text: `${inc.type} · ${inc.name}` });
	bar.createSpan({ cls: "mp-k-muted", text: `${inc.place || "lokasi belum diisi"} · mulai ${tgl(inc.start, true)}` });
	bar.createDiv("mp-grow");
	iconBtn(bar, "repeat", "Ganti insiden", () => { s.cur = ""; hub.plugin.requestSave(); hub.renderPage(); });
	tabs(el, [{ id: "papan", label: "Papan korban", icon: "layout-grid", n: inc.victims.length }, { id: "triase", label: "Triase korban baru", icon: "plus-circle" }, { id: "daftar", label: "Kartu & daftar", icon: "id-card" }, { id: "laporan", label: "Laporan", icon: "file-text" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	inc = inc!;
	if (ui.tab === "papan") board(hub, el, inc);
	else if (ui.tab === "triase") wizard(hub, el, inc);
	else if (ui.tab === "daftar") list(hub, el, inc);
	else report(hub, el, inc);
}

function setup(hub: HubView, el: HTMLElement, s: TS) {
	const f = { name: "", type: "Gempa bumi", place: "" };
	const c = card(el, { title: "Mulai insiden baru", icon: "siren", tone: "red" });
	const r = c.createDiv("mp-k-row");
	select(r, "Jenis", [["Gempa bumi", "Gempa bumi"], ["Kecelakaan kapal", "Kecelakaan kapal"], ["Banjir/longsor", "Banjir/longsor"], ["Tsunami", "Tsunami"], ["Kebakaran", "Kebakaran"], ["Kecelakaan lalu lintas", "Kecelakaan lalu lintas"], ["Lainnya", "Lainnya"]], f.type, (v) => (f.type = v));
	text(r, "Nama insiden", "", (v) => (f.name = v), { ph: "mis. KM Bahari tenggelam" });
	text(r, "Lokasi / pos", "", (v) => (f.place = v), { ph: "mis. Dermaga Pulau X" });
	btn(c, "Mulai", "play", () => { const inc: Incident = { id: uid(), name: f.name || `${f.type} ${tgl(Date.now())}`, type: f.type, place: f.place, start: Date.now(), victims: [], dests: ["Puskesmas", "RSUD rujukan"] }; s.incidents.unshift(inc); s.cur = inc.id; ui.tab = "triase"; hub.plugin.requestSave(); hub.renderPage(); }, "danger");
	if (s.incidents.length) {
		const h = card(el, { title: "Insiden sebelumnya", icon: "history" });
		for (const i of s.incidents) {
			const b = h.createEl("button", { cls: "mp-k-li" });
			const t = b.createDiv("mp-k-li-t"); t.createDiv({ cls: "mp-k-li-title", text: `${i.type} · ${i.name}` }); t.createDiv({ cls: "mp-k-li-sub", text: `${tgl(i.start, true)} · ${i.victims.length} korban` });
			b.onclick = () => { s.cur = i.id; ui.tab = "papan"; hub.plugin.requestSave(); hub.renderPage(); };
		}
	}
	alertBox(el, "blue", "Prinsip triase massal", ["Triase cepat < 30–60 detik per korban; hanya tindakan penyelamat nyawa (hentikan perdarahan masif, buka jalan napas, dekompresi dada, posisi).", "Triase ulang berkala — kondisi berubah; kategori bisa naik atau turun.", "Korban yang bisa berjalan diarahkan ke titik kumpul HIJAU, tetap dinilai ulang."]);
}

const counts = (inc: Incident) => { const c: Record<TCat, number> = { merah: 0, kuning: 0, hijau: 0, abu: 0, hitam: 0 }; for (const v of inc.victims) c[v.cat]++; return c; };

function board(hub: HubView, el: HTMLElement, inc: Incident) {
	const c = counts(inc);
	const g = el.createDiv("mp-tri-board");
	for (const k of ORDER) {
		if (k === "abu" && !c.abu) continue;
		const b = g.createEl("button", { cls: "mp-tri-tile is-" + k });
		b.createDiv({ cls: "mp-tri-n", text: String(c[k]) }); b.createDiv({ cls: "mp-tri-l", text: TC[k].l }); b.createDiv({ cls: "mp-tri-s", text: TC[k].sub });
		b.onclick = () => { ui.filt = k; ui.tab = "daftar"; hub.renderPage(); };
	}
	const ev = inc.victims.filter((v) => v.dest).length;
	const sum = el.createDiv("mp-tri-sum");
	sum.createSpan({ text: `Total ${inc.victims.length} korban` }); sum.createSpan({ text: `· dievakuasi ${ev}` }); sum.createSpan({ text: `· menunggu transport ${inc.victims.filter((v) => !v.dest && (v.cat === "merah" || v.cat === "kuning")).length} (merah/kuning)` });
	const act = el.createDiv("mp-k-row");
	btn(act, "Triase korban baru", "plus", () => { ui.tab = "triase"; ui.step = 0; ui.path = []; ui.draft = null; hub.renderPage(); }, "danger");
	btn(act, "Salin laporan singkat (SMS/WA)", "message-square", () => void copy(smsText(inc)), "soft");
	const due = inc.victims.filter((v) => !v.dest && v.cat !== "hitam" && Date.now() - (v.hist[v.hist.length - 1]?.t ?? v.t) > 15 * 60000);
	if (due.length) alertBox(el, "amber", `Triase ulang: ${due.length} korban belum dinilai ulang > 15 menit`, due.slice(0, 8).map((v) => `${v.no} (${TC[v.cat].l}) — terakhir ${jam(v.hist[v.hist.length - 1]?.t ?? v.t)}`));
	// garis waktu
	const tl = card(el, { title: "Kedatangan korban per 15 menit", icon: "chart-column" });
	const bins = new Map<number, Record<TCat, number>>();
	for (const v of inc.victims) { const k = Math.floor((v.t - inc.start) / 9e5); const o = bins.get(k) ?? { merah: 0, kuning: 0, hijau: 0, abu: 0, hitam: 0 }; o[v.cat]++; bins.set(k, o); }
	if (!bins.size) { empty(tl, "users", "Belum ada korban", "Mulai triase."); return; }
	const mx = Math.max(...[...bins.values()].map((o) => Object.values(o).reduce((a, b) => a + b, 0)));
	const bars = tl.createDiv("mp-tri-bars");
	const last = Math.max(...bins.keys());
	for (let k = 0; k <= last; k++) {
		const o = bins.get(k); const col = bars.createDiv("mp-tri-col");
		const stack = col.createDiv("mp-tri-stack");
		for (const cat of ORDER) { const n = o?.[cat] ?? 0; if (!n) continue; const seg2 = stack.createDiv("mp-tri-seg is-" + cat); seg2.style.height = `${(n / mx) * 100}%`; seg2.title = `${TC[cat].l}: ${n}`; }
		col.createDiv({ cls: "mp-tri-colt", text: jam(inc.start + k * 9e5).slice(0, 5) });
	}
}

// ------------------------------------------------------------------ wizard
interface Q { q: string; hint?: string; opts: [string, string | TCat][] }
const START: Record<string, Q> = {
	s0: { q: "Bisa berjalan sendiri?", hint: "Minta semua yang bisa berjalan menuju titik kumpul", opts: [["Ya", "hijau"], ["Tidak", "s1"]] },
	s1: { q: "Bernapas?", opts: [["Ya", "s3"], ["Tidak", "s2"]] },
	s2: { q: "Buka jalan napas (head tilt–chin lift / jaw thrust). Bernapas sekarang?", opts: [["Ya → MERAH", "merah"], ["Tidak → HITAM", "hitam"]] },
	s3: { q: "Frekuensi napas > 30 x/menit?", opts: [["Ya", "merah"], ["Tidak (≤ 30)", "s4"]] },
	s4: { q: "Nadi radial teraba DAN CRT ≤ 2 detik?", hint: "Hentikan perdarahan masif dengan tekan langsung/torniket", opts: [["Ya", "s5"], ["Tidak", "merah"]] },
	s5: { q: "Mengikuti perintah sederhana? (\"Pegang tangan saya\")", opts: [["Ya → KUNING", "kuning"], ["Tidak → MERAH", "merah"]] },
};
const JUMP: Record<string, Q> = {
	s0: { q: "Bisa berjalan sendiri?", hint: "Bayi/anak yang belum bisa berjalan dinilai di langkah berikut", opts: [["Ya", "hijau"], ["Tidak / belum bisa berjalan", "s1"]] },
	s1: { q: "Bernapas spontan?", opts: [["Ya", "s4"], ["Tidak", "s2"]] },
	s2: { q: "Buka jalan napas. Bernapas sekarang?", opts: [["Ya → MERAH", "merah"], ["Tidak", "s3"]] },
	s3: { q: "Nadi perifer teraba? Bila ya, beri 5 napas bantuan — bernapas setelahnya?", opts: [["Nadi ada & mulai bernapas → MERAH", "merah"], ["Tanpa nadi, atau tetap apnea → HITAM", "hitam"]] },
	s4: { q: "Frekuensi napas 15–45 x/menit?", opts: [["Ya", "s5"], ["Tidak (< 15 atau > 45)", "merah"]] },
	s5: { q: "Nadi perifer teraba?", opts: [["Ya", "s6"], ["Tidak", "merah"]] },
	s6: { q: "AVPU", hint: "P tidak tepat = tidak melokalisasi/menarik, postur abnormal", opts: [["A / V / P tepat → KUNING", "kuning"], ["P tidak tepat atau U → MERAH", "merah"]] },
};
const SALT: Record<string, Q> = {
	s0: { q: "SORT — respons terhadap panggilan", hint: "Jalan → dinilai terakhir; melambai/gerak bertujuan → kedua; diam/ancaman nyawa jelas → pertama", opts: [["Bisa berjalan", "s1"], ["Melambai / gerak bertujuan", "s1"], ["Diam / ancaman nyawa jelas", "s1"]] },
	s1: { q: "Tindakan penyelamat nyawa (LSI) bila perlu: hentikan perdarahan masif, buka jalan napas (anak: 2 napas bantuan), dekompresi dada, autoinjektor antidot. Bernapas?", opts: [["Ya", "s2"], ["Tidak", "hitam"]] },
	s2: { q: "Semua YA? Mengikuti perintah/gerak bertujuan · nadi perifer ada · tidak distres napas · perdarahan masif terkontrol", opts: [["Semua ya", "s4"], ["Ada yang tidak", "s3"]] },
	s3: { q: "Kemungkinan selamat dengan sumber daya yang ADA saat ini?", opts: [["Ya → SEGERA (MERAH)", "merah"], ["Tidak → EXPECTANT (ABU-ABU)", "abu"]] },
	s4: { q: "Hanya cedera ringan?", opts: [["Ya → MINIMAL (HIJAU)", "hijau"], ["Tidak → TERTUNDA (KUNING)", "kuning"]] },
};
const FLOW = { start: START, jump: JUMP, salt: SALT };
const ACTS = ["Torniket", "Tekan langsung/balut tekan", "Buka jalan napas", "Posisi pemulihan", "Dekompresi jarum", "Oksigen", "Bidai", "Selimut/hangatkan", "Infus", "Antidot autoinjektor"];

function wizard(hub: HubView, el: HTMLElement, inc: Incident) {
	const d = (ui.draft ??= { age: "dewasa", sex: "", name: "", where: "", inj: "", acts: [] });
	const top = el.createDiv("mp-k-row");
	seg(top, [["start", "START (dewasa)"], ["jump", "JumpSTART (anak 1–8 th)"], ["salt", "SALT"]], ui.sys, (v) => { ui.sys = v; ui.path = []; d.age = v === "jump" ? "anak" : d.age; hub.renderPage(); }, "Sistem");
	const F = FLOW[ui.sys];
	const cur = ui.path.length ? ui.path[ui.path.length - 1] : "s0";
	const done = (Object.keys(TC) as string[]).includes(cur) ? (cur as TCat) : null;
	const box = el.createDiv("mp-tri-wiz");
	const crumbs = box.createDiv("mp-tri-crumbs");
	ui.path.forEach((p, i) => { const b = crumbs.createEl("button", { cls: "mp-k-chip", text: `${i + 1}` }); b.onclick = () => { ui.path = ui.path.slice(0, i); hub.renderPage(); }; });
	if (!done) {
		const q = F[cur];
		box.createDiv({ cls: "mp-tri-q", text: q.q });
		if (q.hint) box.createDiv({ cls: "mp-k-muted", text: q.hint });
		const opts = box.createDiv("mp-tri-opts");
		for (const [l, nx] of q.opts) { const b = opts.createEl("button", { cls: "mp-tri-opt" + ((Object.keys(TC) as string[]).includes(nx) ? " is-" + nx : ""), text: l }); b.onclick = () => { ui.path.push(nx); hub.renderPage(); }; }
		return;
	}
	const tc = TC[done];
	const res = box.createDiv("mp-tri-result is-" + done);
	res.createDiv({ cls: "mp-tri-res-l", text: tc.l }); res.createDiv({ text: tc.sub });
	const f = card(el, { title: "Data kartu (opsional, cepat)", icon: "id-card" });
	const r = f.createDiv("mp-k-row");
	seg(r, [["dewasa", "Dewasa"], ["anak", "Anak"]], d.age as "dewasa" | "anak", (v) => (d.age = v), "Usia");
	seg(r, [["", "?"], ["L", "L"], ["P", "P"]], d.sex as "" | "L" | "P", (v) => (d.sex = v), "JK");
	text(r, "Nama / ciri", d.name ?? "", (v) => (d.name = v), { ph: "bila diketahui" });
	text(r, "Ditemukan di", d.where ?? "", (v) => (d.where = v), { ph: "sektor/lokasi" });
	text(f, "Cedera utama", d.inj ?? "", (v) => (d.inj = v), { ph: "mis. fraktur femur terbuka kanan, perdarahan" });
	const ac = f.createDiv("mp-k-chips");
	for (const a of ACTS) { const b = ac.createEl("button", { cls: "mp-k-chip" + (d.acts!.includes(a) ? " is-on" : ""), text: a }); b.onclick = () => { d.acts = d.acts!.includes(a) ? d.acts!.filter((x) => x !== a) : [...d.acts!, a]; b.toggleClass("is-on", d.acts!.includes(a)); }; }
	const act = el.createDiv("mp-k-row");
	btn(act, `Simpan kartu ${tc.l}`, "save", () => {
		const no = `T-${String(inc.victims.length + 1).padStart(3, "0")}`;
		const v: Victim = { id: uid(), no, cat: done, sys: ui.sys, t: Date.now(), age: (d.age as "dewasa" | "anak") ?? "dewasa", sex: (d.sex as "" | "L" | "P") ?? "", name: d.name ?? "", where: d.where ?? "", inj: d.inj ?? "", acts: d.acts ?? [], hist: [{ t: Date.now(), cat: done }] };
		inc.victims.push(v); hub.plugin.requestSave(); new Notice(`Kartu ${no} — ${tc.l}`);
		ui.path = []; ui.draft = null; ui.open = v.id; ui.tab = "daftar"; hub.renderPage();
	}, done === "merah" ? "danger" : "primary");
	btn(act, "Ulang", "rotate-ccw", () => { ui.path = []; hub.renderPage(); }, "ghost");
}

function tagCard(el: HTMLElement, v: Victim) {
	const c = el.createDiv("mp-tri-tag is-" + v.cat);
	const h = c.createDiv("mp-tri-tag-h"); h.createSpan({ cls: "mp-tri-tag-no", text: v.no }); h.createSpan({ text: TC[v.cat].l });
	const b = c.createDiv("mp-tri-tag-b");
	b.createDiv({ text: `${v.name || "Tanpa nama"} · ${v.age}${v.sex ? " · " + v.sex : ""}` });
	b.createDiv({ cls: "mp-k-muted", text: `Triase ${jam(v.t).slice(0, 5)} (${v.sys.toUpperCase()})${v.where ? " · " + v.where : ""}` });
	if (v.inj) b.createDiv({ text: "Cedera: " + v.inj });
	if (v.acts.length) b.createDiv({ cls: "mp-k-muted", text: "Tindakan: " + v.acts.join(", ") });
	if (v.hist.length > 1) b.createDiv({ cls: "mp-k-muted", text: "Riwayat: " + v.hist.map((x) => `${jam(x.t).slice(0, 5)} ${TC[x.cat].l}`).join(" → ") });
	if (v.dest) b.createDiv({ cls: "mp-tri-dest", text: `🚑 ${v.dest.to} · ${v.dest.by} · ${jam(v.dest.t).slice(0, 5)}` });
	const strip = c.createDiv("mp-tri-strip"); for (const k of ["hitam", "merah", "kuning", "hijau"] as TCat[]) strip.createDiv("mp-tri-strip-s is-" + k + (k === v.cat ? " is-on" : ""));
	return c;
}

function list(hub: HubView, el: HTMLElement, inc: Incident) {
	const c = counts(inc);
	const ch = el.createDiv("mp-k-chips");
	const all = ch.createEl("button", { cls: "mp-k-chip" + (!ui.filt ? " is-on" : ""), text: `Semua ${inc.victims.length}` }); all.onclick = () => { ui.filt = ""; hub.renderPage(); };
	for (const k of ORDER) { if (!c[k]) continue; const b = ch.createEl("button", { cls: "mp-k-chip mp-tri-chip is-" + k + (ui.filt === k ? " is-on" : ""), text: `${TC[k].l} ${c[k]}` }); b.onclick = () => { ui.filt = k; hub.renderPage(); }; }
	const vs = inc.victims.filter((v) => !ui.filt || v.cat === ui.filt).sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || a.t - b.t);
	if (!vs.length) { empty(el, "id-card", "Belum ada kartu", "Triase korban untuk membuat kartu."); return; }
	const g = el.createDiv("mp-tri-tags");
	for (const v of vs) {
		const w = g.createDiv("mp-tri-tagwrap");
		tagCard(w, v).onclick = () => { ui.open = ui.open === v.id ? "" : v.id; hub.renderPage(); };
		if (ui.open !== v.id) continue;
		const a = w.createDiv("mp-tri-tagact");
		a.createDiv({ cls: "mp-k-h4", text: "Triase ulang" });
		const rr = a.createDiv("mp-k-chips");
		for (const k of ORDER) { const b = rr.createEl("button", { cls: "mp-k-chip mp-tri-chip is-" + k + (v.cat === k ? " is-on" : ""), text: TC[k].l }); b.onclick = () => { if (v.cat !== k) { v.cat = k; } v.hist.push({ t: Date.now(), cat: k }); hub.plugin.requestSave(); hub.renderPage(); }; }
		a.createDiv({ cls: "mp-k-h4", text: "Transportasi" });
		const tr = a.createDiv("mp-k-row");
		const dd = { to: v.dest?.to ?? inc.dests[0] ?? "", by: v.dest?.by ?? "Ambulans" };
		select(tr, "Tujuan", inc.dests.map((x) => [x, x] as [string, string]), dd.to, (x) => (dd.to = x));
		select(tr, "Moda", [["Ambulans", "Ambulans"], ["Speedboat/kapal", "Speedboat/kapal"], ["Helikopter", "Helikopter"], ["Kendaraan umum", "Kendaraan umum"], ["Jalan kaki", "Jalan kaki"]], dd.by, (x) => (dd.by = x));
		btn(tr, "Berangkat", "truck", () => { v.dest = { to: dd.to, by: dd.by, t: Date.now() }; hub.plugin.requestSave(); hub.renderPage(); }, "primary");
		btn(tr, "+ Tujuan", "plus", async () => { const n = await askText("Nama fasilitas tujuan"); if (n) { inc.dests.push(n); hub.plugin.requestSave(); hub.renderPage(); } }, "ghost");
		const ar = a.createDiv("mp-k-row");
		btn(ar, v.pid ? "Sudah jadi pasien CPPT" : "Jadikan pasien CPPT", "user-plus", () => {
			if (v.pid) return; const c2 = cppt(hub); const id = uid();
			c2.patients.push({ id, name: v.name || `Korban ${v.no}`, rm: v.no, sex: v.sex, dob: "", age: v.age === "anak" ? "anak" : "", addr: "", allergy: "", room: `Triase ${TC[v.cat].l}`, dpjp: "", created: Date.now() });
			c2.notes.push({ id: uid(), pid: id, t: Date.now(), s: `Korban ${inc.type} (${inc.name}), ditemukan di ${v.where || "-"}.`, o: v.inj, a: `Triase ${TC[v.cat].l} (${v.sys.toUpperCase()})`, p: v.acts.join(", "), instr: "", vit: {}, dx: [], by: "" });
			v.pid = id; hub.plugin.requestSave(); new Notice("Pasien CPPT dibuat"); hub.renderPage();
		}, "soft");
		btn(ar, "Hapus kartu", "trash-2", async () => { if (await tanya(`Hapus ${v.no}?`)) { inc.victims = inc.victims.filter((x) => x.id !== v.id); hub.plugin.requestSave(); hub.renderPage(); } }, "ghost");
	}
}

function smsText(inc: Incident) {
	const c = counts(inc); const ev = inc.victims.filter((v) => v.dest).length;
	return `LAPORAN KORBAN ${inc.type.toUpperCase()} ${inc.name} ${jam(Date.now()).slice(0, 5)}: total ${inc.victims.length} — Merah ${c.merah}, Kuning ${c.kuning}, Hijau ${c.hijau}${c.abu ? `, Abu ${c.abu}` : ""}, Hitam ${c.hitam}. Dievakuasi ${ev}. Lokasi ${inc.place || "-"}.`;
}
function report(hub: HubView, el: HTMLElement, inc: Incident) {
	const t = smsText(inc);
	const c = card(el, { title: "Laporan singkat (≤ 1 SMS)", icon: "message-square", sub: `${t.length} karakter` });
	c.createDiv({ cls: "mp-tri-sms", text: t });
	const r = c.createDiv("mp-k-row");
	btn(r, "Salin", "copy", () => void copy(t), "soft");
	const a = r.createEl("a", { cls: "mp-k-btn is-primary", text: "Buka SMS", attr: { href: `sms:?body=${encodeURIComponent(t)}` } }); void a;
	btn(el, "PDF laporan insiden", "file-down", () => {
		const cc = counts(inc);
		void pdfSave(hub, pdfBuild({ title: `Laporan Triase — ${inc.type}: ${inc.name}`, blocks: [
			{ kv: [["Lokasi", inc.place || "-"], ["Mulai", tgl(inc.start, true)], ["Dibuat", tgl(Date.now(), true)], ["Total korban", String(inc.victims.length)]] },
			{ table: { head: ["Kategori", "Jumlah"], rows: ORDER.filter((k) => k !== "abu" || cc.abu).map((k) => [`${TC[k].l} — ${TC[k].sub}`, String(cc[k])]), widths: [130, 50] } },
			{ h: "Daftar korban" },
			{ table: { head: ["No", "Kat.", "Nama/ciri", "Usia/JK", "Cedera & tindakan", "Transport"], rows: inc.victims.map((v) => [v.no, TC[v.cat].l, v.name || "-", `${v.age}${v.sex ? "/" + v.sex : ""}`, [v.inj, v.acts.join(", ")].filter(Boolean).join(" · ") || "-", v.dest ? `${v.dest.to} (${v.dest.by}) ${jam(v.dest.t).slice(0, 5)}` : "-"]), widths: [14, 18, 30, 20, 62, 36] } },
		] }), "Triase", `Triase ${inc.name}`);
	}, "primary");
	btn(el, inc.closed ? "Buka kembali insiden" : "Tutup insiden", inc.closed ? "unlock" : "lock", () => { inc.closed = !inc.closed; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	note(el, "Laporan teks memakai format ringkas agar muat satu SMS saat sinyal hanya cukup untuk SMS.", "slate");
}
