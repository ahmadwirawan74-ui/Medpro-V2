/**
 * Pemeriksaan Fisik v22: 116 materi pemeriksaan fisik yang mencakup seluruh keterampilan pemeriksaan fisik
 * SKDI 2019 (Lampiran 3). Interaktif: checklist langkah, mode OSCE (ingat-ungkap + skor), kartu temuan
 * abnormal, kuis temuan, dokumentasi siap salin / kirim ke CPPT. Alur per sistem (Macleod) tetap tersedia.
 */
import { ISI_PF } from "./isi/data-pf"; import "./isi/ke-pfm"; import { daftarSumber, sumberBuku, tandaiSumber } from "./isi/sumber"; import { AKURASI, kuat } from "./isi/baru-pf";
import { sisipPfSk } from "./sk/pintu";
import type { HubView } from "./hub-view";
import { rnMentions, rnOsceBox } from "./rn/ui";
import { studySel } from "./fc/studio";
/** Istilah khas materi (eponim di nama) untuk mencari catatan OSCE. */
const pfTerms = (x: { name: string }) => (x.name.match(/\b[A-Z][a-zà-ÿ]{3,}(?:[- ][A-Z][a-zà-ÿ]+)?/g) ?? []).filter((w) => !/^(Pemeriksaan|Palpasi|Inspeksi|Perkusi|Auskultasi|Tanda|Tes|Uji|Refleks|Penilaian|Pengukuran)$/.test(w));
import { arenaPanel, practiceStrip } from "./arena";
import { ttsButton } from "./f-tts";
import { PF, PREP } from "./med-pf";
import { PFM, PfMat } from "./med-pf-skdi";
import { SKDI_SKILLS, SKDI_SYS } from "./med-skdi";
import { DISEASES } from "./med-dis";
import { copyText, disclaimer, med } from "./medis";
import { openDisease, pfFlowDetail } from "./medis3";
import { anatForPf, openAnat } from "./med-anat";
import { acc, chipRow, dayIndex, heroCard, ibtn, mlist, nrm, sysColor } from "./med-ui";
import { play } from "./sound";
import { pfFlowTab } from "./pf-flow";
import { btn } from "./util";
import { moreMenu } from "./mx-kit";
import { aksiCepat, jangkar, type Bag, type Jangkar } from "./ui/jangkar";
import { gbr } from "./ui/gbr";
import { dokumentasiKeCppt, GRUP_PF, IKON_PF, ikhtisarPf } from "./pf/jelajah";
import { moduleHero, quickRow, stepPlayer, tileRow } from "./learn-kit";
import { PF_X } from "./pf-extra";
import { pfBookTab } from "./pf-book";
import { konteksPf, samping } from "./pf/fitur";
import { bodyMap } from "./pf/peta";
import { pageState } from "./shell/state";
import { organ } from "./ui/art";
import { fokusBaca } from "./ui/fokus";
import { pasangSaran } from "./ui/saran";
import { sisipPf } from "./rl/sisip";

export const PF_GROUPS: { id: string; name: string; icon: string; flow?: string }[] = [
	{ id: "umum", name: "Umum & tanda vital", icon: "🩺", flow: "umum" },
	{ id: "saraf", name: "Neurologi", icon: "🧠", flow: "neuro" },
	{ id: "psikiatri", name: "Psikiatri", icon: "🧩" },
	{ id: "mata", name: "Mata", icon: "👁️", flow: "mata" },
	{ id: "tht", name: "THT & leher", icon: "👂", flow: "tht" },
	{ id: "respirasi", name: "Respirasi", icon: "🫁", flow: "respirasi" },
	{ id: "kardio", name: "Kardiovaskular", icon: "🫀", flow: "kardio" },
	{ id: "abdomen", name: "Abdomen & urologi", icon: "🫃", flow: "abdomen" },
	{ id: "reproduksi", name: "Reproduksi & obstetri", icon: "🤰", flow: "obstetri" },
	{ id: "muskulo", name: "Muskuloskeletal", icon: "🦴", flow: "muskulo" },
	{ id: "kulit", name: "Kulit & kelamin", icon: "🧴", flow: "kulit" },
	{ id: "anak", name: "Anak & neonatus", icon: "👶", flow: "anak" },
	{ id: "forensik", name: "Forensik", icon: "⚖️" },
];
export const pfGroup = (id: string) => PF_GROUPS.find((g) => g.id === id) ?? PF_GROUPS[0];

/** Tingkat keterampilan klinis SKDI (berbeda dengan tingkat kemampuan penyakit). */
export const SKILL_LV: Record<string, { label: string; color: string }> = {
	"4": { label: "4 · Mampu mandiri", color: "#16a34a" },
	"3": { label: "3 · Di bawah supervisi", color: "#f59e0b" },
	"2": { label: "2 · Pernah melihat/demonstrasi", color: "#0ea5e9" },
	"1": { label: "1 · Mengetahui teori", color: "#64748b" },
};
const lvNorm = (l: string) => (l.startsWith("4") ? "4" : l.startsWith("3") ? "3" : l === "2" ? "2" : l === "1" ? "1" : "");
export function matLevel(x: PfMat): string {
	const ls = x.sk.map((i) => lvNorm(SKDI_SKILLS[i]?.[2] ?? "")).filter(Boolean);
	return ls.sort().reverse()[0] ?? "4";
}
function skillBadge(parent: HTMLElement, lv: string, long = false) {
	const L = SKILL_LV[lv] ?? SKILL_LV["4"];
	const b = parent.createSpan({ cls: "mp-dz-lvl", text: long ? `Keterampilan ${L.label}` : `K${lv}` });
	b.style.setProperty("--c", L.color);
	b.setAttr("title", `Tingkat keterampilan klinis SKDI 2019: ${L.label}`);
	return b;
}
/** Keterampilan SKDI → materi yang membahasnya. */
let SK2M: Map<number, PfMat> | null = null;
export function matForSkill(i: number) {
	if (!SK2M) { SK2M = new Map(); for (const x of PFM) for (const k of x.sk) if (!SK2M.has(k)) SK2M.set(k, x); }
	return SK2M.get(i);
}

/** Wilayah pemeriksaan → ikon organ 5.13. */
const ORG: Record<string, string> = { saraf: "saraf", psikiatri: "psikiatri", mata: "indra", respirasi: "respirasi", kardio: "kardio", abdomen: "gi", reproduksi: "reproduksi", muskulo: "muskulo", kulit: "kulit", forensik: "forensik" };
// ---------------------------------------------------------------- state
const S = { q: "", g: "", lv: "", open: "", flow: "", tab: "alur", osce: false, filt: "all", fopen: false, peta: false, buka: undefined as string[] | undefined, ke: false };
pageState("medpf", { get: () => ({ open: S.open, flow: S.flow, tab: S.tab, g: S.g, osce: S.osce, buka: S.open ? S.buka : undefined }), set: (s) => Object.assign(S, { open: "", flow: "", osce: false, buka: undefined, ke: false }, (s as object) ?? {}), title: () => (S.open ? PFM.find((x) => x.id === S.open)?.name : S.flow ? PF.find((x) => x.id === S.flow)?.name : undefined) });
export function openPf(hub: HubView, flowId: string) { if (hub.page === "medpf") hub.pushHist(); S.open = ""; S.flow = flowId; go(hub); }
/** `tab` "osce" membuka materi langsung di mode OSCE. */
export function openPfMat(hub: HubView, id: string, tab = "") { if (hub.page === "medpf") hub.pushHist(); S.flow = ""; S.open = id; S.osce = tab === "osce"; S.buka = undefined; S.ke = !!tab && !S.osce; S.tab = tab && !S.osce ? tab : "alur"; go(hub); }
const go = (hub: HubView) => { hub.scrollTopNext = true; if (hub.page === "medpf") hub.renderPage(); else hub.navigate("medpf"); };
const STX = new Map<string, string>();
const stext = (x: PfMat) => { let t = STX.get(x.id); if (t === undefined) { t = nrm([x.name, x.goal, ...x.steps.map((s) => s[0]), ...x.abn.map((a) => a[0] + " " + a[1]), ...x.sk.map((i) => SKDI_SKILLS[i]?.[1] ?? "")].join(" ")); STX.set(x.id, t); } return t; };

function checks(hub: HubView, x: PfMat): Set<string> { return new Set((med(hub.plugin).notes[`pfm:${x.id}`] ?? "").split(",").filter(Boolean)); }

// ================================================================ daftar
export function renderMedPf(hub: HubView, el: HTMLElement) {
	if (S.flow) { const mod = PF.find((m) => m.id === S.flow); if (mod) return pfFlowDetail(hub, el, mod, () => { S.flow = ""; hub.renderPage(); }); S.flow = ""; }
	const cur = S.open ? PFM.find((x) => x.id === S.open) : undefined;
	if (cur) { matDetail(hub, el, cur); tandaiSumber(el, ISI_PF, "pf", cur.id); return; }
	const m = med(hub.plugin);
	const done = m.pfDone ?? {};
	const best = m.pfBest ?? {};
	const nSk = new Set(PFM.flatMap((x) => x.sk)).size;
	const nDone = PFM.filter((x) => done[x.id]).length;
	const bs = Object.values(best);
	const tday = PFM[dayIndex(PFM.length, 3)];
	const root = el.createDiv("mp-dzh");
	const hero = moduleHero(root, {
		eye: "Keterampilan klinis · SKDI 2019", title: "Pemeriksaan Fisik", color: "#db2777",
		sub: `${PFM.length} materi · ${nSk} keterampilan · ${PFM.reduce((a, x) => a + x.steps.length, 0)} langkah · latihan ingat-ungkap & OSCE`,
		pct: (nDone / PFM.length) * 100, ring: `${nDone}/${PFM.length} dikuasai`,
		stats: [
			{ ic: "✅", v: `${nDone}`, l: "dikuasai", pr: (nDone / PFM.length) * 100 },
			{ ic: "⏱️", v: bs.length ? `${Math.round(bs.reduce((a, b) => a + b, 0) / bs.length)}%` : "—", l: bs.length ? `rata OSCE (${bs.length})` : "belum OSCE" },
			{ ic: "🎯", v: "Hari ini", l: tday.name, on: () => openPfMat(hub, tday.id, "latih") },
		],
	});
	const box = hero.slot.createDiv("mp-md-search mp-mx-search mp-dzh-search");
	box.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari pemeriksaan, tanda, atau temuan… (Lasègue, JVP, ronki)", enterkeyhint: "search" } });
	inp.value = S.q;
	const qa = quickRow(root);
	qa("🧠", "Latihan hari ini", () => openPfMat(hub, tday.id, "latih"), "is-primary");
	qa("⏱️", "OSCE acak", () => { const x = PFM[Math.floor(Math.random() * PFM.length)]; openPfMat(hub, x.id); S.osce = true; hub.renderPage(); });
	qa("🎲", "Acak", () => { const pool = PFM.filter((x) => !done[x.id]); const xs = pool.length ? pool : PFM; openPfMat(hub, xs[Math.floor(Math.random() * xs.length)].id); });
	qa("⏳", "Belum dikuasai", () => { S.filt = S.filt === "todo" ? "all" : "todo"; hub.renderPage(); }, S.filt === "todo" ? "is-on" : "");
	qa("🧍", "Peta tubuh", () => { S.peta = !S.peta; hub.renderPage(); }, S.peta ? "is-on" : "");
	qa("🧭", "Alur head-to-toe", () => { const d = el.querySelector(".mp-pf-flowacc") as HTMLElement | null; d?.scrollIntoView({ behavior: "smooth" }); });
	if (S.peta) bodyMap(root.createDiv("mp-pf-peta"), PF_GROUPS.map((g) => { const X = PFM.filter((x) => x.g === g.id); return { id: g.id, name: g.name, icon: g.icon, n: X.length, done: X.filter((x) => done[x.id]).length }; }).filter((g) => g.n), S.g, (id) => { S.g = S.g === id ? "" : id; hub.renderPage(); window.requestAnimationFrame(() => hub.mainEl.querySelector(".mp-dzh-listhead")?.scrollIntoView({ behavior: "smooth", block: "start" })); });
	try { arenaPanel(hub, root, "pf"); } catch (e) { console.error(e); }
	tileRow(root, "Jelajahi per sistem", PF_GROUPS.filter((g) => PFM.some((x) => x.g === g.id)).map((g) => { const xs = PFM.filter((x) => x.g === g.id); const n = xs.filter((x) => done[x.id]).length; return { id: g.id, icon: g.icon, name: g.name, sub: `${n}/${xs.length} dikuasai`, pct: (n / xs.length) * 100, color: sysColor(g.id), on: S.g === g.id }; }), (id) => { S.g = S.g === id ? "" : id; hub.renderPage(); }, S.g ? () => { S.g = ""; hub.renderPage(); } : undefined);
	const lh = root.createDiv("mp-dzh-listhead");
	const lt = lh.createDiv("mp-grow"); lt.createDiv({ cls: "mp-dzh-lt", text: S.g ? `${pfGroup(S.g).icon} ${pfGroup(S.g).name}` : "Semua materi" });
	const nAct = [S.filt !== "all", !!S.lv].filter(Boolean).length;
	const fb = lh.createEl("button", { cls: "mp-dzh-fbtn" + (nAct ? " is-on" : ""), text: nAct ? `Filter · ${nAct}` : "Filter" });
	const fp = root.createDiv("mp-dzh-filter" + (S.fopen ? " is-open" : ""));
	fb.onclick = () => { S.fopen = !S.fopen; fp.toggleClass("is-open", S.fopen); };
	fp.createDiv({ cls: "mp-dzh-fl", text: "Status" });
	chipRow(fp, [{ id: "all", label: "Semua", icon: "✨" }, { id: "todo", label: "Belum dikuasai", icon: "⏳" }, { id: "done", label: "Dikuasai", icon: "✅" }, { id: "osce", label: "Pernah OSCE", icon: "⏱️" }], S.filt, (v) => { S.filt = v; hub.renderPage(); }, "mp-pf-filt");
	fp.createDiv({ cls: "mp-dzh-fl", text: "Tingkat keterampilan SKDI" });
	chipRow(fp, [{ id: "", label: "Semua" }, ...["4", "3", "2", "1"].map((k) => ({ id: k, label: SKILL_LV[k].label, color: SKILL_LV[k].color, n: PFM.filter((x) => matLevel(x) === k).length })).filter((c) => c.n > 0)], S.lv, (v) => { S.lv = v; hub.renderPage(); }, "mp-pf-lvls");
	el = root;
	const grid = el.createDiv("mp-pf-mgrid");
	const draw = () => {
		grid.empty();
		const q = nrm(S.q);
		let xs = PFM.filter((x) => (!S.g || x.g === S.g) && (!S.lv || matLevel(x) === S.lv));
		if (S.filt === "todo") xs = xs.filter((x) => !done[x.id]);
		else if (S.filt === "done") xs = xs.filter((x) => done[x.id]);
		else if (S.filt === "osce") xs = xs.filter((x) => best[x.id] !== undefined);
		if (q) { const ws = q.split(" "); xs = xs.map((x) => ({ x, s: ws.every((w) => nrm(x.name).includes(w)) ? 2 : ws.every((w) => stext(x).includes(w)) ? 1 : 0 })).filter((r) => r.s).sort((a, b) => b.s - a.s).map((r) => r.x); }
		grid.createDiv({ cls: "mp-small mp-muted mp-pf-count", text: `${xs.length} materi` });
		if (!xs.length) grid.createDiv({ cls: "mp-md-empty", text: "Tidak ditemukan. Coba kata lain." });
		let lastG = "";
		for (const x of xs) {
			const g = pfGroup(x.g);
			if (!q && !S.g && x.g !== lastG) { grid.createDiv({ cls: "mp-dz-cat mp-pf-gh", text: `${g.icon} ${g.name}` }); lastG = x.g; }
			const c = grid.createEl("button", { cls: "mp-pf-mcard" + (done[x.id] ? " is-done" : "") });
			c.style.setProperty("--c", sysColor(x.g));
			const top = c.createDiv("mp-pf-mcard-top");
			const og = organ(ORG[x.g] ?? ""), oi = top.createSpan({ cls: "mp-pf-mcard-ic" + (og ? " has-organ" : ""), text: og ? "" : g.icon }); if (og) oi.appendChild(og);
			skillBadge(top, matLevel(x));
			if (done[x.id]) top.createSpan({ cls: "mp-pf-mcard-ok", text: "✓" });
			c.createDiv({ cls: "mp-pf-mcard-t", text: x.name });
			const n = checks(hub, x).size;
			const meta = c.createDiv("mp-pf-mcard-s");
			meta.createSpan({ text: `${x.steps.length} langkah · ${x.abn.length} temuan` });
			if (best[x.id] !== undefined) meta.createSpan({ cls: "mp-pf-mcard-osce", text: `⏱️ ${best[x.id]}%` });
			const bar = c.createDiv("mp-mx-bar is-thin");
			bar.createDiv("mp-mx-bar-f").style.width = `${done[x.id] ? 100 : (n / x.steps.length) * 100}%`;
			c.onclick = () => openPfMat(hub, x.id);
		}
	};
	const cari = (t: string) => { const q = nrm(t), ws = q.split(" ").filter(Boolean); return PFM.map((x) => ({ x, s: ws.every((w) => nrm(x.name).includes(w)) ? 2 : ws.every((w) => stext(x).includes(w)) ? 1 : 0 })).filter((r) => r.s).sort((a, b) => b.s - a.s).map((r) => r.x); };
	const sg = pasangSaran(root, box, inp, { kosong: "Tidak ditemukan. Coba nama pemeriksaan, tanda, atau temuan (mis. JVP, Lasègue, ronki).", semua: () => lh.scrollIntoView({ behavior: "smooth", block: "start" }), cari: (t) => { const L = cari(t); return { total: L.length, rows: L.slice(0, 6).map((x) => ({ n: x.name, s: `${pfGroup(x.g).name} · ${x.steps.length} langkah`, ic: (h) => { const og = organ(ORG[x.g] ?? ""); if (og) h.appendChild(og); else h.setText(pfGroup(x.g).icon); }, r: (h) => { skillBadge(h, matLevel(x)); }, on: () => openPfMat(hub, x.id) })) }; } });
	let tm = 0; inp.oninput = () => { S.q = inp.value; window.clearTimeout(tm); tm = window.setTimeout(() => { draw(); sg.buka(); }, 90); };
	draw();

	const fl = acc(el, "🧭", `Alur pemeriksaan per sistem — head-to-toe (${PF.length} modul, Macleod)`, false);
	fl.closest(".mp-mx-acc")?.addClass("mp-pf-flowacc");
	const fg = fl.createDiv("mp-pf-grid");
	for (const x of PF) {
		const b = fg.createEl("button", { cls: "mp-pf-card" });
		b.style.setProperty("--c", x.color);
		b.createSpan({ cls: "mp-pf-ic", text: x.icon });
		const t = b.createDiv("mp-grow");
		t.createDiv({ cls: "mp-strong", text: x.name });
		t.createDiv({ cls: "mp-small mp-muted", text: `${x.sections.length} bagian · ${x.sections.reduce((a, s) => a + s.steps.length, 0)} langkah` });
		b.onclick = () => openPf(hub, x.id);
	}
	const sk = acc(el, "📋", "Daftar keterampilan klinis SKDI 2019 (Lampiran 3) → materi", false);
	sk.createDiv({ cls: "mp-small mp-muted", text: "Keterampilan pemeriksaan fisik bertanda ✓ memiliki materi lengkap di sini; ketuk untuk membuka. Keterampilan penunjang/prosedur tercantum sebagai rujukan." });
	for (const sys of SKDI_SYS) {
		const rows = SKDI_SKILLS.map((r, i) => [r, i] as const).filter(([r]) => r[0] === sys.id || (sys.id === "forensik" && false));
		if (!rows.length) continue;
		const d = sk.createEl("details", { cls: "mp-md-det" });
		const nCov = rows.filter(([, i]) => matForSkill(i)).length;
		d.createEl("summary", { text: `${sys.icon} ${sys.name} — ${nCov} bermateri / ${rows.length}` });
		const t = d.createDiv("mp-pf-skills");
		for (const [[, name, lvl], i] of rows) {
			const mt = matForSkill(i);
			const r = t.createEl(mt ? "button" : "div", { cls: "mp-pf-skill" + (mt ? " is-link" : "") });
			r.createDiv({ cls: "mp-grow", text: (mt ? "✓ " : "") + name });
			if (lvNorm(lvl)) skillBadge(r, lvNorm(lvl));
			if (mt) r.onclick = () => openPfMat(hub, mt.id);
		}
	}
	disclaimer(el);
}

// ================================================================ detail materi
const TABS: [string, string, string][] = [["buku", "Materi lengkap", "📘"], ["alur", "Alur pemeriksaan", "🧭"], ["latih", "Latihan", "🧠"], ["langkah", "Daftar langkah", "✅"], ["temuan", "Temuan", "🔍"], ["doc", "Dokumentasi", "📝"], ["skdi", "SKDI & terkait", "🎯"]];

let LAST_PF = "";
function matDetail(hub: HubView, el: HTMLElement, x: PfMat) {
	if (LAST_PF !== x.id) { LAST_PF = x.id; hub.scrollTopNext = true; }
	const p = hub.plugin;
	const m = med(p);
	m.pfDone ??= {}; m.pfBest ??= {};
	const g = pfGroup(x.g);
	const color = sysColor(x.g);
	const seq = PFM.filter((y) => y.g === x.g);
	const at = seq.indexOf(x);
	const prev = seq[at - 1], next = seq[at + 1];
	const done0 = !!m.pfDone[x.id];
	el.addClass("mp-mx-page", "mp-jz"); el.dataset.note = `pfnote:${x.id}`;
	let st: Jangkar | undefined;
	const top = el.createDiv("mp-dz-dtop mp-mx-top");
	btn(top, { icon: "arrow-left", text: "Semua materi", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { S.open = ""; hub.renderPage(); } });
	const nav = top.createDiv("mp-mx-nav");
	const pb = ibtn(nav, "chevron-left", prev ? `Sebelumnya: ${prev.name}` : "Sebelumnya", () => prev && openPfMat(hub, prev.id), "mp-mx-only-ic"); pb.disabled = !prev;
	nav.createSpan({ cls: "mp-small mp-muted", text: `${at + 1}/${seq.length}` });
	const nb = ibtn(nav, "chevron-right", next ? `Berikutnya: ${next.name}` : "Berikutnya", () => next && openPfMat(hub, next.id), "mp-mx-only-ic"); nb.disabled = !next;
	top.createDiv("mp-grow");
	ibtn(top, "timer", S.osce ? "Tutup OSCE" : "Mode OSCE", () => { S.osce = !S.osce; hub.renderPage(); }, "mp-pf-osce-btn" + (S.osce ? " is-on" : ""));
	ttsButton(hub, top, x.name, () => (el.querySelector(".mp-dz-body, .mp-pf-body") as HTMLElement | null ?? el).innerText);
	moreMenu(top, [
		{ icon: "panel-right", label: "Konteks cepat", on: () => konteksPf(hub, x, checks(hub, x).size, (t) => st?.go(t, true)), cls: "mp-dz-ctx" },
		{ icon: "maximize-2", label: "Mode fokus membaca", on: () => fokusBaca(hub) },
		{ icon: "copy", label: "Salin dokumentasi", on: () => copyText(docText(hub, x), "Dokumentasi pemeriksaan disalin") },
		{ icon: done0 ? "rotate-ccw" : "check-circle-2", label: done0 ? "Batalkan tanda dikuasai" : "Tandai dikuasai", on: () => { if (done0) delete m.pfDone![x.id]; else m.pfDone![x.id] = Date.now(); p.requestSave(); hub.renderPage(); } },
	]);

	const { chips, ring } = heroCard(el, { color, emoji: g.icon, kicker: `Pemeriksaan fisik · ${g.name}`, title: x.name, titleCls: "mp-pf-title", sub: x.goal });
	if (done0) chips.createSpan({ cls: "mp-mx-pill is-ok", text: "✅ Dikuasai" });
	skillBadge(chips, matLevel(x), true);
	chips.createSpan({ cls: "mp-mx-pill", text: `🧭 ${x.steps.length} langkah` });
	chips.createSpan({ cls: "mp-mx-pill", text: `🔍 ${x.abn.length} temuan` });
	if (m.pfBest[x.id] !== undefined) chips.createSpan({ cls: "mp-mx-pill", text: `⏱️ OSCE terbaik ${m.pfBest[x.id]}%` });

	if (S.osce) return osce(hub, el, x);
	const ke = (id: string) => st?.go(id, true), contoh = !m.notes[`pfdoc:${x.id}`]?.trim();
	aksiCepat(hub, el, [["stethoscope", "Mulai di samping pasien", "Langkah demi langkah dengan pengukur waktu", () => ke("samping"), true], ["clipboard", "Catat ke CPPT", contoh ? "Sesuaikan contoh dokumentasi, lalu masukkan ke draf" : "Masukkan templat Anda ke draf", () => dokumentasiKeCppt(hub, x.name, docText(hub, x), contoh)], ["osce", "Mode OSCE", "Simulasi ujian dengan waktu dan nilai", () => { S.osce = true; hub.renderPage(); }]]);
	ikhtisarPf(hub, el, x, ke);
	{ const an = anatForPf(x.id).slice(0, 5), dz = x.dz.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d).slice(0, 5); if (an.length || dz.length) { const w = el.createDiv("mp-jz-tk mp-pd"), brs = (t: string, L: [string, string, () => void][]) => { if (!L.length) return; const r = w.createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": t } }); r.createSpan({ cls: "l", text: t }); for (const [ic, n, fn] of L) { const b = r.createEl("button", { cls: "mp-pd-kp", attr: { type: "button" } }); gbr(b, ic, 20); b.createSpan({ text: n }); b.onclick = fn; } }; brs("Penyakit terkait", dz.map((d) => ["stethoscope", d.name, () => openDisease(hub, d.id, "dx")])); brs("Anatomi terkait", an.map(({ s: sy, p: pt }) => ["anatomi", pt.name, () => openAnat(hub, sy.id, pt.id)])); } }
	try { sisipPf(hub, el, x.id, x.name.replace(/\s*\(.*\)\s*$/, "").split(":")[0]); sisipPfSk(hub, el, x.id); } catch (e) { console.error(e); }
	const best = m.pfBest[x.id];
	const bag: Bag[] = ([["alur", "Alur pemeriksaan", "Dari persiapan sampai interpretasi", 0], ["langkah", "Daftar langkah", "Centang yang sudah dilakukan", x.steps.length], ["buku", "Materi lengkap", "Dasar teori, teknik, kesalahan umum, dan kasus", 0], ["temuan", "Temuan normal dan abnormal", "Makna klinis tiap temuan", x.abn.length], ["samping", "Samping pasien", "Panduan langkah dengan pengukur waktu", 0], ["doc", "Dokumentasi", "Templat tulisan yang bisa Anda ubah", 0], ["latih", "Latihan", "Kuis, kartu hafalan, dan urutan langkah", 0], ["skdi", "SKDI dan terkait", "Kompetensi, penyakit, dan anatomi", x.sk.length]] as [string, string, string, number][]).map(([id, t, s, n]) => ({ id, t, s, n, ic: IKON_PF[id] }));
	st = jangkar(hub, el, { kunci: `pf:${x.id}`, warna: color, bag, grup: GRUP_PF, hitung: TABS.map((t) => t[0]), K: S, bawaan: "alur", cls: "mp-pf-body", render: (body, id) => {
		if (id === "buku") { rnMentions(hub, body, "pf", x.id, x.name); pfBookTab(hub, body, x, { goTab: (t) => { if (t === "__osce") { S.osce = true; hub.renderPage(); } else ke(t); }, openDz: (dz) => openDisease(hub, dz), onAllDone: () => { m.pfDone![x.id] ??= Date.now(); p.requestSave(); } }, color); }
		else if (id === "alur") pfFlowTab(hub, body, x);
		else if (id === "latih") { try { practiceStrip(hub, body, "pf", x.id); } catch (e) { console.error(e); } btn(body.createDiv("mp-pf-fcrow"), { text: "Kartu hafalan langkah dan temuan (FSRS)", icon: "layers", cls: "mp-btn-sm", onClick: () => void studySel(hub, [{ k: "pf", id: x.id }], x.name, { icon: "🩻", order: "urut" }) }); latihTab(hub, body, x); rnOsceBox(hub, body, [x.name, ...pfTerms(x)]); }
		else if (id === "langkah") stepsTab(hub, body, x);
		else if (id === "temuan") findingsTab(body, x);
		else if (id === "doc") docTab(hub, body, x);
		else if (id === "samping") samping(hub, body, x);
		else skdiTab(hub, body, x);
	}, maju: (n, t) => ring(done0 ? 100 : best !== undefined ? Math.max(best, (n / t) * 100) : (n / t) * 100, done0 ? "dikuasai ✓" : best !== undefined ? `OSCE ${best}%` : `${n}/${t} bagian`) });
	if (prev || next) {
		const pn = el.createDiv("mp-mx-prevnext");
		for (const [y, lbl, cls] of [[prev, "← Sebelumnya", "is-prev"], [next, "Berikutnya →", "is-next"]] as const) {
			if (!y) { pn.createDiv(); continue; }
			const b = pn.createEl("button", { cls: "mp-mx-pn " + cls });
			b.createDiv({ cls: "mp-small mp-muted", text: lbl });
			b.createDiv({ cls: "mp-strong", text: y.name });
			b.onclick = () => openPfMat(hub, y.id);
		}
	}
	disclaimer(el);
}

function latihTab(hub: HubView, body: HTMLElement, x: PfMat) {
	const m = med(hub.plugin);
	stepPlayer(hub, body, { key: `pf:${x.id}`, title: x.name, color: sysColor(x.g), steps: x.steps.map(([t, d]) => ({ t, d })), onFinish: (pct) => { if (pct >= 85) { (m.pfDone ??= {})[x.id] ??= Date.now(); hub.plugin.requestSave(); } } });
	pitfalls(body, x);
}
function pitfalls(body: HTMLElement, x: PfMat) {
	const px = PF_X[x.g];
	if (!px) return;
	const k = acc(body, "🧭", `Urutan sistematis — ${pfGroup(x.g).name}`, true);
	const fl = k.createDiv("mp-pfx-flow");
	px.urut.split(/\s*→\s*/).forEach((t, i) => { const c = fl.createDiv("mp-pfx-st"); c.createSpan({ cls: "mp-pfx-n", text: String(i + 1) }); c.createSpan({ text: t.charAt(0).toUpperCase() + t.slice(1) }); });
	if (px.ucap) k.createDiv({ cls: "mp-pfx-say", text: `💬 ${px.ucap}` });
	mlist(acc(body, "⚠️", "Kesalahan yang sering terjadi saat OSCE", true, "is-amber"), px.salah);
}
function stepsTab(hub: HubView, body: HTMLElement, x: PfMat) {
	const p = hub.plugin;
	const m = med(p);
	const key = `pfm:${x.id}`;
	const done = checks(hub, x);
	const pr = acc(body, "🤝", "Persiapan", false);
	mlist(pr, [...PREP, ...x.prep]);
	if (x.tools.length) mlist(acc(body, "🧰", "Alat & bahan", false), x.tools);
	const box = acc(body, "🧭", "Langkah pemeriksaan", true, "is-accent");
	const progT = box.createDiv("mp-pf-prog");
	const bar = progT.createDiv("mp-mx-bar");
	const fill = bar.createDiv("mp-mx-bar-f");
	const lbl = progT.createSpan({ cls: "mp-small mp-strong" });
	const upd = () => {
		const n = x.steps.filter((_, i) => done.has(String(i))).length;
		fill.style.width = `${(n / x.steps.length) * 100}%`;
		lbl.setText(`${n}/${x.steps.length}`);
		if (n === x.steps.length && !m.pfDone![x.id]) { m.pfDone![x.id] = Date.now(); play("chime"); }
	};
	const ol = box.createEl("ol", { cls: "mp-pf-steps mp-pf-msteps" });
	x.steps.forEach(([t, how], i) => {
		const li = ol.createEl("li", { cls: done.has(String(i)) ? "is-done" : "" });
		const lab = li.createEl("label", { cls: "mp-pf-step" });
		const cb = lab.createEl("input", { type: "checkbox" });
		cb.checked = done.has(String(i));
		const tx = lab.createDiv("mp-grow");
		tx.createDiv({ cls: "mp-strong", text: t });
		if (how) tx.createDiv({ cls: "mp-small mp-pf-how", text: how });
		cb.onchange = () => { if (cb.checked) done.add(String(i)); else done.delete(String(i)); li.toggleClass("is-done", cb.checked); m.notes[key] = [...done].join(","); upd(); p.requestSave(); };
	});
	upd();
	const act = box.createDiv("mp-dz-links");
	btn(act, { text: m.pfDone![x.id] ? "✓ Dikuasai" : "Tandai dikuasai", icon: "check-circle", cls: "mp-btn-sm" + (m.pfDone![x.id] ? " mp-btn-primary" : ""), onClick: () => { if (m.pfDone![x.id]) delete m.pfDone![x.id]; else m.pfDone![x.id] = Date.now(); p.requestSave(); hub.renderPage(); } });
	btn(act, { text: "Reset centang", icon: "rotate-ccw", cls: "mp-btn-sm", onClick: () => { m.notes[key] = ""; delete m.pfDone![x.id]; p.requestSave(); hub.renderPage(); } });
	btn(act, { text: "Latihan OSCE", icon: "timer", cls: "mp-btn-sm", onClick: () => { S.osce = true; hub.renderPage(); } });
	if (x.key.length) mlist(acc(body, "⭐", "Poin kritis (penilaian OSCE)", true, "is-amber"), x.key);
	if (x.tips.length) mlist(acc(body, "💡", "Tips klinis", false), x.tips);
}

function findingsTab(body: HTMLElement, x: PfMat) {
	const n = acc(body, "✅", "Temuan normal", true, "is-accent");
	mlist(n, x.normal);
	const ab = acc(body, "🔍", `Temuan abnormal → makna klinis (${x.abn.length})`, true);
	ab.createDiv({ cls: "mp-small mp-muted", text: "Ketuk kartu untuk membalik dan melihat maknanya. Coba tebak dulu!" });
	const grid = ab.createDiv("mp-pf-flips");
	for (const [a, b] of x.abn) {
		const c = grid.createEl("button", { cls: "mp-pf-flip" });
		const inner = c.createDiv("mp-pf-flip-in");
		const f = inner.createDiv("mp-pf-flip-f");
		f.createDiv({ cls: "mp-pf-flip-k", text: "Temuan" });
		f.createDiv({ text: a });
		const bk = inner.createDiv("mp-pf-flip-b");
		bk.createDiv({ cls: "mp-pf-flip-k", text: "Makna" });
		bk.createDiv({ text: b });
		c.onclick = () => c.toggleClass("is-flipped", !c.hasClass("is-flipped"));
	}
	const rw = ab.createDiv("mp-dz-links");
	btn(rw, { text: "Balik semua", icon: "repeat", cls: "mp-btn-sm", onClick: () => { const all = [...grid.querySelectorAll(".mp-pf-flip")]; const any = all.some((c) => !c.hasClass("is-flipped")); all.forEach((c) => c.toggleClass("is-flipped", any)); } });
	const ak = AKURASI[x.id] ?? [];
	if (ak.length) {
		const k = acc(body, "📊", `Seberapa kuat tandanya (${ak.length})`, true); const w = k.createDiv("mp-dzx-tw").createDiv("mp-dzx-ts").createEl("table", { cls: "mp-dzx-t" }), r = w.createEl("thead").createEl("tr"); for (const t of ["Tanda", "Untuk menemukan", "Sens.", "Spes.", "LR+", "LR−"]) r.createEl("th", { text: t });
		const b = w.createEl("tbody"); for (const [t, u, se, sp, lp, ln, h] of ak) { const q = b.createEl("tr", { attr: { title: `Mechanisms of Clinical Signs (2016), hlm. ${h}` } }); q.createEl("td").createEl("b", { text: t }); q.createEl("td", { text: u }); q.createEl("td", { text: se ? `${se}%` : "–" }); q.createEl("td", { text: sp ? `${sp}%` : "–" }); const c = q.createEl("td", { text: lp || "–" }), kk = kuat(lp); if (kk === "kuat" || kk === "cukup") c.createSpan({ cls: "mp-mx-pill" + (kk === "kuat" ? " is-ok" : ""), text: kk, attr: { style: "margin-left:6px" } }); q.createEl("td", { text: ln || "–" }); }
		k.createDiv({ cls: "mp-small mp-muted", text: `Sens. = sensitivitas, Spes. = spesifisitas. LR+ ≥ 10 sangat mendukung, 5–10 cukup mendukung, di bawah 2 hampir tidak mengubah dugaan. LR− ≤ 0,1 kuat menyingkirkan. Angka berasal dari penelitian pada kelompok pasien tertentu, jadi bukan peluang untuk pasien Anda. Sumber: Mechanisms of Clinical Signs (2016), hlm. ${[...new Set(ak.map((q) => q[6]))].sort((m, n) => m - n).join(", ")}.` });
	}
	// kuis temuan
	const qz = acc(body, "🎯", "Kuis temuan (5 soal)", false);
	const start = () => quiz(qz, x);
	btn(qz.createDiv("mp-dz-links"), { text: "Mulai kuis", icon: "play", cls: "mp-btn-primary mp-btn-sm mp-pf-qstart", onClick: start });
}

function quiz(host: HTMLElement, x: PfMat) {
	const pool = PFM.filter((y) => y.g === x.g).flatMap((y) => y.abn);
	const others = PFM.flatMap((y) => y.abn);
	const qs = [...x.abn].sort(() => Math.random() - 0.5).slice(0, Math.min(5, x.abn.length));
	let i = 0, score = 0;
	const show = () => {
		host.empty();
		if (i >= qs.length) {
			const r = host.createDiv("mp-pf-qres");
			r.createDiv({ cls: "mp-pf-qscore", text: `${score}/${qs.length}` });
			r.createDiv({ cls: "mp-small", text: score === qs.length ? "Sempurna! 🎉" : score >= qs.length * 0.6 ? "Bagus, ulangi yang salah." : "Pelajari lagi kartu temuan di atas." });
			if (score === qs.length) play("chime");
			btn(host.createDiv("mp-dz-links"), { text: "Ulangi", icon: "rotate-ccw", cls: "mp-btn-sm", onClick: () => quiz(host, x) });
			return;
		}
		const [a, b] = qs[i];
		host.createDiv({ cls: "mp-small mp-muted", text: `Soal ${i + 1}/${qs.length}` });
		host.createDiv({ cls: "mp-pf-qq", text: `Temuan: ${a}` });
		host.createDiv({ cls: "mp-small", text: "Apa makna klinisnya?" });
		const wrong = [...new Set([...pool, ...others].map((y) => y[1]).filter((y) => y !== b))].sort(() => Math.random() - 0.5).slice(0, 3);
		const opts = [b, ...wrong].sort(() => Math.random() - 0.5);
		const box = host.createDiv("mp-pf-qopts");
		for (const o of opts) {
			const ob = box.createEl("button", { cls: "mp-pf-qopt", text: o });
			ob.onclick = () => {
				box.querySelectorAll("button").forEach((z) => { (z as HTMLButtonElement).disabled = true; if (z.textContent === b) z.addClass("is-right"); });
				if (o === b) { score++; play("correct"); } else { ob.addClass("is-wrong"); play("wrong"); }
				window.setTimeout(() => { i++; show(); }, 1100);
			};
		}
	};
	show();
}

export function docText(hub: HubView, x: PfMat): string {
	const v = med(hub.plugin).notes[`pfdoc:${x.id}`];
	return v?.trim() ? v : x.doc;
}
function docTab(hub: HubView, body: HTMLElement, x: PfMat) {
	const p = hub.plugin;
	const m = med(p);
	const c = acc(body, "📝", "Templat dokumentasi (rekam medis/CPPT)", true, "is-accent");
	c.createDiv({ cls: "mp-small mp-muted", text: "Ubah sesuai temuan pasien. Perubahan Anda disimpan sebagai templat pribadi untuk materi ini." });
	const ta = c.createEl("textarea", { cls: "mp-md-note mp-pf-doc" });
	ta.value = docText(hub, x);
	ta.oninput = () => { m.notes[`pfdoc:${x.id}`] = ta.value; p.requestSave(); };
	const act = c.createDiv("mp-dz-links");
	btn(act, { text: "Salin", icon: "copy", cls: "mp-btn-primary mp-btn-sm", onClick: () => copyText(ta.value, "Dokumentasi disalin") });
	btn(act, { text: "Catat ke CPPT", icon: "clipboard-plus", cls: "mp-btn-sm", onClick: () => dokumentasiKeCppt(hub, x.name, ta.value, ta.value.trim() === x.doc.trim()) });
	btn(act, { text: "Kembalikan templat asli", icon: "rotate-ccw", cls: "mp-btn-sm", onClick: () => { delete m.notes[`pfdoc:${x.id}`]; p.requestSave(); ta.value = x.doc; } });
	const ab = acc(body, "🧩", "Sisipkan kalimat temuan abnormal", false);
	const w = ab.createDiv("mp-dz-links");
	for (const [a] of x.abn) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: `+ ${a}` }); b.onclick = () => { ta.value = `${ta.value.trimEnd()}\n${a}.`; ta.dispatchEvent(new Event("input")); }; }
}

function skdiTab(hub: HubView, body: HTMLElement, x: PfMat) {
	const k = acc(body, "🎯", `Keterampilan klinis SKDI 2019 yang dicakup (${x.sk.length})`, true, "is-accent");
	for (const i of x.sk) {
		const r = SKDI_SKILLS[i];
		if (!r) continue;
		const row = k.createDiv("mp-pf-skill");
		row.createDiv({ cls: "mp-grow", text: `${SKDI_SYS.find((s) => s.id === r[0])?.icon ?? ""} ${r[1]}` });
		if (lvNorm(r[2])) skillBadge(row, lvNorm(r[2]), true);
	}
	const dz = x.dz.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d);
	const rel = DISEASES.filter((d) => !x.dz.includes(d.id) && d.pf.some((t) => { const n = nrm(t); return nrm(x.name).split(" ").filter((w) => w.length > 5).some((w) => n.includes(w)); })).slice(0, 8);
	if (dz.length || rel.length) {
		const s = acc(body, "🩺", "Penyakit terkait", true);
		const w = s.createDiv("mp-dz-links");
		for (const d of [...dz, ...rel]) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: d.name }); b.onclick = () => openDisease(hub, d.id, "dx"); }
	}
	const an = anatForPf(x.id);
	if (an.length) {
		const s2 = acc(body, "🫀", "Anatomi terkait", true);
		const w = s2.createDiv("mp-dz-links");
		for (const { s: sy, p: pt } of an.slice(0, 16)) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: `${sy.icon} ${pt.name}` }); b.onclick = () => openAnat(hub, sy.id, pt.id); }
	}
	const g = pfGroup(x.g);
	if (g.flow) {
		const mod = PF.find((y) => y.id === g.flow);
		if (mod) { const s = acc(body, "🧭", "Alur pemeriksaan sistem (head-to-toe)", true); btn(s, { text: `${mod.icon} ${mod.name}`, cls: "mp-btn-sm", onClick: () => openPf(hub, mod.id) }); }
	}
	body.createDiv({ cls: "mp-small mp-muted", text: "Materi ditulis ulang dengan bahasa sendiri merujuk Macleod's Clinical Examination 15th ed., Bates' Guide to Physical Examination, dan modul keterampilan klinis; tingkat keterampilan sesuai SKDI 2019 (KKI)." });
	daftarSumber(body, sumberBuku(ISI_PF, "pf", x.id));
}

// ================================================================ mode OSCE
function osce(hub: HubView, el: HTMLElement, x: PfMat) {
	const p = hub.plugin;
	const m = med(p);
	const box = el.createDiv("mp-pf-osce");
	const hd = box.createDiv("mp-pf-osce-h");
	hd.createDiv({ cls: "mp-strong", text: "⏱️ Mode OSCE — ingat & ungkap" });
	const clock = hd.createDiv({ cls: "mp-pf-clock", text: "00:00" });
	box.createDiv({ cls: "mp-small mp-muted", text: "Sebutkan (atau peragakan) tiap langkah secara berurutan, lalu ketuk untuk membuka dan nilai diri: Ingat ✓ atau Lupa ✗. Target waktu ±5–7 menit." });
	const t0 = Date.now();
	const tick = window.setInterval(() => { if (!clock.isConnected) { window.clearInterval(tick); return; } const s = Math.floor((Date.now() - t0) / 1000); clock.setText(`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`); clock.toggleClass("is-over", s > 420); }, 500);
	const res: (boolean | null)[] = x.steps.map(() => null);
	const ol = box.createEl("ol", { cls: "mp-pf-osce-list" });
	const sumEl = box.createDiv("mp-pf-osce-sum");
	const finish = box.createDiv("mp-dz-links");
	const upd = () => {
		const ans = res.filter((r) => r !== null).length;
		const ok = res.filter((r) => r === true).length;
		sumEl.setText(`${ans}/${x.steps.length} dinilai · ${ok} ingat`);
		fb.disabled = ans < x.steps.length;
	};
	x.steps.forEach(([t, how], i) => {
		const li = ol.createEl("li", { cls: "mp-pf-osce-item" });
		const hid = li.createEl("button", { cls: "mp-pf-osce-hid", text: `Langkah ${i + 1} — ketuk untuk membuka` });
		const shown = li.createDiv("mp-pf-osce-shown");
		shown.createDiv({ cls: "mp-strong", text: t });
		if (how) shown.createDiv({ cls: "mp-small mp-muted", text: how });
		const rb = shown.createDiv("mp-pf-osce-rate");
		const y = rb.createEl("button", { cls: "mp-pf-osce-y", text: "✓ Ingat" });
		const n = rb.createEl("button", { cls: "mp-pf-osce-n", text: "✗ Lupa" });
		y.onclick = () => { res[i] = true; li.removeClass("is-miss"); li.addClass("is-ok"); upd(); };
		n.onclick = () => { res[i] = false; li.removeClass("is-ok"); li.addClass("is-miss"); upd(); };
		hid.onclick = () => li.addClass("is-open");
	});
	const fb = btn(finish, { text: "Selesai & hitung skor", icon: "flag", cls: "mp-btn-primary mp-pf-osce-done", onClick: () => {
		window.clearInterval(tick);
		const ok = res.filter((r) => r === true).length;
		const pct = Math.round((ok / x.steps.length) * 100);
		const secs = Math.floor((Date.now() - t0) / 1000);
		m.pfBest ??= {};
		const prevBest = m.pfBest[x.id];
		m.pfBest[x.id] = Math.max(prevBest ?? 0, pct);
		if (pct === 100) { m.pfDone ??= {}; m.pfDone[x.id] ??= Date.now(); }
		p.requestSave();
		play(pct >= 80 ? "chime" : "click");
		finish.empty();
		const r = finish.createDiv("mp-pf-qres");
		r.createDiv({ cls: "mp-pf-qscore", text: `${pct}%` });
		r.createDiv({ cls: "mp-small", text: `${ok}/${x.steps.length} langkah diingat · waktu ${Math.floor(secs / 60)}m ${secs % 60}d${prevBest !== undefined && pct > prevBest ? " · rekor baru! 🎉" : ""}` });
		const missed = x.steps.filter((_, i) => res[i] === false).map((s) => s[0]);
		if (missed.length) { r.createDiv({ cls: "mp-small mp-strong", text: "Perlu diulang:" }); mlist(r, missed); }
		if (x.key.length) { r.createDiv({ cls: "mp-small mp-strong", text: "Poin kritis penguji:" }); mlist(r, x.key); }
		const a = finish.createDiv("mp-dz-links");
		btn(a, { text: "Ulangi OSCE", icon: "rotate-ccw", cls: "mp-btn-sm", onClick: () => hub.renderPage() });
		btn(a, { text: "Kembali ke materi", icon: "book-open", cls: "mp-btn-sm", onClick: () => { S.osce = false; hub.renderPage(); } });
		btn(a, { text: "OSCE acak berikutnya", icon: "shuffle", cls: "mp-btn-sm", onClick: () => { const y = PFM[Math.floor(Math.random() * PFM.length)]; S.open = y.id; hub.renderPage(); } });
	} });
	upd();
}
