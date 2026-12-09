/**
 * MedPro 4.0 — Dasbor praktik: ringkasan aktivitas klinis per periode dari data yang sudah tercatat
 * (CPPT, IGD/Poli, resep, pasien pulang): KPI, tren kunjungan harian, diagnosis terbanyak, triase & disposisi IGD,
 * sebaran usia/jenis kelamin, lama rawat, BOR (bila denah bed diisi), dan rekap kasus untuk logbook (CSV).
 */
import type { HubView } from "./hub-view";
import { cppt } from "./med-cppt";
import { ks } from "./klinik";
import { rxs } from "./rx-pro";
import { patientAge } from "./f-common";
import { copy, store } from "./kit";

type Per = "7" | "30" | "bln" | "thn";
interface DS { per: Per }
const ds = (hub: HubView) => store<DS>(hub, "dasbor", () => ({ per: "30" }));
const DAY = 864e5;
const fmt = (n: number, d = 0) => (isFinite(n) ? n.toLocaleString("id-ID", { maximumFractionDigits: d }) : "–");

function range(p: Per): [number, number, string] {
	const now = new Date(); const end = now.getTime();
	if (p === "7") return [end - 7 * DAY, end, "7 hari terakhir"];
	if (p === "30") return [end - 30 * DAY, end, "30 hari terakhir"];
	if (p === "bln") return [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), end, now.toLocaleDateString("id-ID", { month: "long", year: "numeric" })];
	return [new Date(now.getFullYear(), 0, 1).getTime(), end, `Tahun ${now.getFullYear()}`];
}

export function renderDasbor(hub: HubView, el: HTMLElement) {
	const s = ds(hub); el.addClass("mp-db");
	const [t0, t1, lab] = range(s.per);
	const prev: [number, number] = [t0 - (t1 - t0), t0];
	const C = cppt(hub), K = ks(hub), R = rxs(hub);
	const inR = (t: number, r: [number, number] = [t0, t1]) => t >= r[0] && t <= r[1];
	const visits = K.visits.filter((v) => inR(v.t));
	const igd = visits.filter((v) => v.unit === "igd"), poli = visits.filter((v) => v.unit !== "igd");
	const notes = C.notes.filter((n) => inR(n.t));
	const newPts = C.patients.filter((p) => inR(p.created));
	const rx = R.hist.filter((h) => inR(h.t));
	const dis = C.patients.filter((p) => p.done && p.doneAt && inR(p.doneAt));
	const los = dis.map((p) => ((p.doneAt ?? 0) - (p.admit ? new Date(p.admit).getTime() : p.created)) / DAY).filter((x) => x >= 0 && x < 365);
	const prevN = K.visits.filter((v) => inR(v.t, prev)).length + C.notes.filter((n) => inR(n.t, prev)).length;
	const curN = visits.length + notes.length;
	// ---- kepala
	const hero = el.createDiv("mp-db-hero");
	const hl = hero.createDiv(); hl.createDiv({ cls: "mp-db-kick", text: "DASBOR PRAKTIK" }); hl.createDiv({ cls: "mp-db-h", text: lab });
	const trend = prevN ? Math.round(((curN - prevN) / prevN) * 100) : 0;
	hl.createDiv({ cls: "mp-db-sub", text: prevN ? `${trend >= 0 ? "▲" : "▼"} ${Math.abs(trend)}% aktivitas dibanding periode sebelumnya` : "Aktivitas klinis dari data yang tercatat di MedPro" });
	const seg = hero.createDiv("mp-db-seg");
	for (const [k, l] of [["7", "7 hari"], ["30", "30 hari"], ["bln", "Bulan ini"], ["thn", "Tahun ini"]] as const) { const b = seg.createEl("button", { cls: "mp-db-sb" + (s.per === k ? " is-on" : ""), text: l }); b.onclick = () => { s.per = k; hub.plugin.requestSave(); hub.renderPage(); }; }
	// ---- KPI
	const kp = el.createDiv("mp-db-kpi");
	const K1 = (e: string, n: string, l: string, c: string, go?: () => void) => { const d = kp.createDiv("mp-db-k"); d.style.setProperty("--c", c); d.createDiv({ cls: "mp-db-ke", text: e }); d.createDiv({ cls: "mp-db-kn", text: n }); d.createDiv({ cls: "mp-db-kl", text: l }); if (go) { d.addClass("is-link"); d.onclick = go; } };
	K1("🚑", fmt(igd.length), "kunjungan IGD", "#dc2626", () => hub.navigate("migd"));
	K1("🩺", fmt(poli.length), "kunjungan Poli", "#16a34a", () => hub.navigate("mpoli"));
	K1("📋", fmt(notes.length), "catatan SOAP", "#0ea5e9", () => hub.navigate("medcppt"));
	K1("👤", fmt(newPts.length), "pasien baru", "#7c3aed", () => hub.navigate("mpasien"));
	K1("💊", fmt(rx.length), "resep", "#a855f7", () => hub.navigate("medresep"));
	K1("🏠", fmt(dis.length), "pasien pulang", "#0d9488");
	K1("⏱️", los.length ? `${fmt(los.reduce((a, b) => a + b, 0) / los.length, 1)} h` : "–", "rata-rata lama rawat", "#d97706");
	const bedS = (hub.plugin.data.med as unknown as { x?: { bed?: { rooms?: { beds: number }[] } } }).x?.bed;
	const beds = (bedS?.rooms ?? []).reduce((a, r) => a + r.beds, 0);
	if (beds) { const days = Math.max(1, (t1 - t0) / DAY); const occDays = C.patients.reduce((a, p) => { const s0 = Math.max(t0, p.admit ? new Date(p.admit).getTime() : p.created); const s1 = Math.min(t1, p.done ? p.doneAt ?? t1 : t1); return a + Math.max(0, (s1 - s0) / DAY); }, 0); K1("🛏️", `${fmt(Math.min(100, (occDays / (beds * days)) * 100))}%`, "BOR (okupansi bed)", "#0284c7", () => hub.navigate("mbed")); }
	// ---- tren harian
	const tb = el.createDiv("mp-db-card"); tb.createDiv({ cls: "mp-db-ch", text: "📈 Kunjungan & catatan per hari" });
	const nDays = Math.min(60, Math.max(7, Math.ceil((t1 - t0) / DAY)));
	const start = new Date(t1 - (nDays - 1) * DAY); start.setHours(0, 0, 0, 0);
	const buck = Array.from({ length: nDays }, (_, i) => ({ d: new Date(start.getTime() + i * DAY), igd: 0, poli: 0, cppt: 0 }));
	const idx = (t: number) => Math.floor((t - start.getTime()) / DAY);
	for (const v of K.visits) { const i = idx(v.t); if (i >= 0 && i < nDays) buck[i][v.unit === "igd" ? "igd" : "poli"]++; }
	for (const n of C.notes) { const i = idx(n.t); if (i >= 0 && i < nDays) buck[i].cppt++; }
	const mx = Math.max(1, ...buck.map((b) => b.igd + b.poli + b.cppt));
	const W = 700, H = 180, bw = W / nDays;
	const bars = buck.map((b, i) => {
		let y = H; const seg2 = (v: number, c: string) => { const h = (v / mx) * (H - 20); y -= h; return v ? `<rect x="${(i * bw + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${c}"><title>${b.d.toLocaleDateString("id-ID")}: ${v}</title></rect>` : ""; };
		return seg2(b.igd, "#ef4444") + seg2(b.poli, "#22c55e") + seg2(b.cppt, "#38bdf8") + (i % Math.ceil(nDays / 7) === 0 ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H + 14}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${b.d.getDate()}/${b.d.getMonth() + 1}</text>` : "");
	}).join("");
	const sv = tb.createDiv("mp-db-svg"); sv.innerHTML = `<svg viewBox="0 0 ${W} ${H + 18}">${bars}</svg>`;
	const lg = tb.createDiv("mp-db-lg"); for (const [c, l] of [["#ef4444", "IGD"], ["#22c55e", "Poli"], ["#38bdf8", "CPPT"]]) { const x = lg.createSpan(); x.createSpan({ cls: "mp-db-dot" }).style.background = c; x.createSpan({ text: l }); }
	// ---- diagnosis terbanyak
	const g2 = el.createDiv("mp-db-two");
	const dxc = new Map<string, { n: number; icd: string }>();
	const addDx = (name: string, icd: string) => { const k = name.trim(); if (!k) return; const x = dxc.get(k) ?? { n: 0, icd }; x.n++; dxc.set(k, x); };
	for (const v of visits) for (const d of v.dx) addDx(d.name, d.icd);
	const seenPt = new Set<string>();
	for (const n of notes) for (const d of n.dx) { const key = n.pid + d.name; if (seenPt.has(key)) continue; seenPt.add(key); addDx(d.name, d.icd); }
	const top = [...dxc.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10);
	const c2 = g2.createDiv("mp-db-card"); c2.createDiv({ cls: "mp-db-ch", text: "🏷️ 10 diagnosis terbanyak" });
	if (!top.length) c2.createDiv({ cls: "mp-db-mut", text: "Belum ada diagnosis pada periode ini." });
	const tmx = top[0]?.[1].n ?? 1;
	top.forEach(([n, x], i) => { const r = c2.createDiv("mp-db-hb"); r.createSpan({ cls: "mp-db-hr", text: String(i + 1) }); const m = r.createDiv("mp-db-hm"); m.createDiv({ cls: "mp-db-hn", text: `${n}${x.icd ? ` · ${x.icd}` : ""}` }); const bar = m.createDiv("mp-db-hbar"); bar.createDiv().style.width = `${(x.n / tmx) * 100}%`; r.createSpan({ cls: "mp-db-hv", text: String(x.n) }); });
	// ---- IGD: triase & disposisi
	const c3 = g2.createDiv("mp-db-card"); c3.createDiv({ cls: "mp-db-ch", text: "🚑 IGD: triase & disposisi" });
	const tri = [1, 2, 3, 4, 5].map((k) => igd.filter((v) => v.tri === k).length);
	const TC = ["#dc2626", "#f97316", "#eab308", "#22c55e", "#3b82f6"];
	const tsum = tri.reduce((a, b) => a + b, 0);
	const stack = c3.createDiv("mp-db-stack");
	tri.forEach((n, i) => { if (!n) return; const d = stack.createDiv(); d.style.flex = String(n); d.style.background = TC[i]; d.setText(String(n)); d.setAttr("title", `Triase ${i + 1}: ${n}`); });
	if (!tsum) stack.createDiv({ cls: "mp-db-mut", text: "Belum ada data triase." });
	const dmap = new Map<string, number>(); for (const v of igd) { const k = v.dispo?.k ?? (v.status || "aktif"); dmap.set(k, (dmap.get(k) ?? 0) + 1); }
	for (const [k, n] of [...dmap.entries()].sort((a, b) => b[1] - a[1])) { const r = c3.createDiv("mp-db-row"); r.createSpan({ text: k }); r.createSpan({ cls: "mp-db-hv", text: `${n} (${fmt((n / Math.max(1, igd.length)) * 100)}%)` }); }
	// ---- demografi
	const c4 = g2.createDiv("mp-db-card"); c4.createDiv({ cls: "mp-db-ch", text: "👥 Usia & jenis kelamin (pasien aktif periode ini)" });
	const pids = new Set([...visits.map((v) => v.pid), ...notes.map((n) => n.pid)]);
	const pts = C.patients.filter((p) => pids.has(p.id));
	const AG: [string, number, number][] = [["< 1 th", 0, 1], ["1–4", 1, 5], ["5–14", 5, 15], ["15–24", 15, 25], ["25–44", 25, 45], ["45–64", 45, 65], ["≥ 65", 65, 200]];
	const am = AG.map(([l, a, b]) => ({ l, L: pts.filter((p) => { const y = patientAge(p)?.y ?? -1; return p.sex === "L" && y >= a && y < b; }).length, P: pts.filter((p) => { const y = patientAge(p)?.y ?? -1; return p.sex === "P" && y >= a && y < b; }).length }));
	const pm = Math.max(1, ...am.map((x) => Math.max(x.L, x.P)));
	for (const x of am) { const r = c4.createDiv("mp-db-pyr"); const l = r.createDiv("mp-db-pl"); l.createDiv({ cls: "mp-db-pbar is-l" }).style.width = `${(x.L / pm) * 100}%`; r.createDiv({ cls: "mp-db-pa", text: x.l }); const rr = r.createDiv("mp-db-pr"); rr.createDiv({ cls: "mp-db-pbar is-p" }).style.width = `${(x.P / pm) * 100}%`; l.setAttr("title", `L ${x.L}`); rr.setAttr("title", `P ${x.P}`); }
	c4.createDiv({ cls: "mp-db-mut", text: `♂ ${pts.filter((p) => p.sex === "L").length} · ♀ ${pts.filter((p) => p.sex === "P").length} · total ${pts.length}` });
	// ---- logbook
	const c5 = g2.createDiv("mp-db-card"); c5.createDiv({ cls: "mp-db-ch", text: "📒 Rekap kasus untuk logbook" });
	c5.createDiv({ cls: "mp-db-mut", text: `${dxc.size} diagnosis berbeda · ${pids.size} pasien · ${fmt(rx.filter((h) => h.abx).length)} resep antibiotik (${fmt(rx.length ? (rx.filter((h) => h.abx).length / rx.length) * 100 : 0)}%)` });
	const r5 = c5.createDiv("mp-db-acts");
	const b1 = r5.createEl("button", { cls: "mp-db-btn", text: "Salin CSV kasus" });
	b1.onclick = () => void copy(["Diagnosis;ICD-10;Jumlah", ...[...dxc.entries()].sort((a, b) => b[1].n - a[1].n).map(([n, x]) => `${n};${x.icd};${x.n}`)].join("\n"), "CSV kasus disalin");
	const b2 = r5.createEl("button", { cls: "mp-db-btn", text: "Buka logbook →" }); b2.onclick = () => hub.navigate("mlogbook");
}
