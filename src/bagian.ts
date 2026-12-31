/**
 * MedPro 4.7 — "Bagian klinis": 11 bagian (Psikiatri, Indera, Respirasi, Kardiovaskular, Gastro, Ginjal, Obgyn, Endokrin,
 * Hematologi-Imunologi-Infeksi, Bedah, Integumen). Tiap bagian: hero + progres, alat interaktif bergambar, daftar penyakit
 * (per subbagian & tingkat SKDI), keterampilan SKDI dengan centang "mahir", latihan Arena khusus bagian, dan tautan ke alat lama.
 */
import { setIcon } from "obsidian";
import { topicsForBagian } from "./geo/kemenkes";
import { epiCard } from "./geo/epi-card";
import { rnBagianCard } from "./rn/ui";
import type { HubView, Page } from "./hub-view";
import { PAGES } from "./hub-view";
import { isoDay, note, store } from "./kit";
import { pageState } from "./shell/state";
import { BAGIAN, Bagian, BTool, bagianById, dzOf, dzKey, allTools } from "./bagian-data";
import { masihContoh, S, saatKeep } from "./bagian-ui";
import { T1 } from "./bagian-t1";
import { T2 } from "./bagian-t2";
import { T3 } from "./bagian-t3";
import { openSkor } from "./bagian-link";
import { LEVELS, Disease } from "./med-dis";
import { SKDI_SKILLS } from "./med-skdi";
import { PFM } from "./med-pf-skdi";
import { PROCS } from "./f-proc-data";
import { DRUGS } from "./med-data";
import { openDisease } from "./medis3";
import { openDrug } from "./medis";
import { openPfMat } from "./med-pfui";
import { openProc } from "./f-proc";
import { isLearned, toggleLearned } from "./dz-learn";
import { sk26Of } from "./skd26";
import { arenaStreak, arenaToday, dueCountIds, poolBest, startArenaPool } from "./arena";

/** Warna tingkat yang lebih gelap untuk lencana berteks putih (kontras ≥ 4,5:1). */
const lvDark = (lv: string): string => (lv.startsWith("4") ? "#15803d" : lv === "3B" ? "#dc2626" : lv.startsWith("3") ? "#b45309" : lv === "2" ? "#0369a1" : "#475569");
const RUN: Record<string, (hub: HubView, el: HTMLElement) => void> = { ...T1, ...T2, ...T3 };
type Tab = "alat" | "penyakit" | "skill" | "latih";
interface BS { id: string; tool: string; tab: Tab; dq: string; sub: string; lvl: string; stat: string; skill: Record<string, 1>; last: { id: string; tool: string } | null; q: string }
const bs = (hub: HubView) => { const s = store<BS>(hub, "bagian", () => ({ id: "", tool: "", tab: "alat", dq: "", sub: "", lvl: "", stat: "", skill: {}, last: null, q: "" })); s.skill ??= {}; s.tab ||= "alat"; return s; };

/** Buka halaman Bagian (beranda, satu bagian, atau langsung satu alat). */
/** Bagian dan alat yang terbuka ikut riwayat dan tab, jadi tombol kembali mengembalikan alat yang tepat. */
let HB: HubView | null = null;
pageState("mbagian", { get: () => (HB ? { id: bs(HB).id, tool: bs(HB).tool } : undefined), set: (v) => { if (HB) Object.assign(bs(HB), { id: "", tool: "" }, (v as object) ?? {}); }, title: (h) => { const s = bs(h), b = s.id ? bagianById(s.id) : undefined; return b ? b.tools.find((t) => t.id === s.tool)?.t ?? b.name : undefined; } });
export function openBagian(hub: HubView, id = "", tool = "") {
	if (hub.page === "mbagian") hub.pushHist();
	const s = bs(hub); s.id = id; s.tool = tool; if (id && !tool) s.tab = s.tab || "alat";
	if (id) s.last = { id, tool };
	hub.scrollTopNext = true; hub.plugin.requestSave();
	if (hub.page === "mbagian") hub.renderPage(); else hub.navigate("mbagian");
}

// ------------------------------------------------------------------ ikon organ (garis putih di atas gradien)
const ICON: Record<string, string> = {
	psikiatri: "M22 54V45C15 41 12 33 14 25C17 14 27 8 37 9C48 10 55 19 54 30L58 37L53 39V44C53 48 50 50 46 50H41V54|F:M26 27C26 22 31 19 35 21C37 17 44 18 45 23C49 24 49 30 46 32C46 36 41 38 38 36C35 39 29 38 28 34C24 34 23 29 26 27Z",
	indera: "M7 32C15 20 25 15 32 15C39 15 49 20 57 32C49 44 39 49 32 49C25 49 15 44 7 32Z|F:M32 23A9 9 0 1 0 32.01 23Z|M32 29A3 3 0 1 0 32.01 29Z|M51 9Q57 15 51 21|M55 6Q63 15 55 24",
	respirasi: "M32 7V28M32 24L25 31M32 24L39 31|F:M27 21C18 21 10 34 10 46C10 54 16 56 22 54C27 52 28 46 28 40V24C28 22 28 21 27 21Z|F:M37 21C46 21 54 34 54 46C54 54 48 56 42 54C37 52 36 46 36 40V24C36 22 36 21 37 21Z",
	kardio: "F:M32 54C22 46 10 38 10 25C10 17 16 11 23 11C27 11 30 13 32 16C34 13 37 11 41 11C48 11 54 17 54 25C54 38 42 46 32 54Z|M7 32H19L23 24L28 40L33 19L37 36L40 32H57",
	gastro: "F:M26 8V16C26 20 22 22 20 26C16 34 18 46 28 50C38 54 50 50 52 40C54 32 48 28 42 30C36 32 36 38 32 38C28 38 28 32 30 26C32 20 34 18 34 8|M52 40C57 44 55 53 48 55",
	ginjal: "F:M24 11C14 11 10 21 10 31C10 43 16 51 24 51C30 51 32 45 29 39C27 35 27 29 29 25C32 19 31 11 24 11Z|F:M40 11C50 11 54 21 54 31C54 43 48 51 40 51C34 51 32 45 35 39C37 35 37 29 35 25C32 19 33 11 40 11Z|M29 36C31 45 31 51 32 58M35 36C33 45 33 51 32 58",
	obgyn: "F:M22 22C22 18 26 15 32 15C38 15 42 18 42 22C42 32 38 38 35 42V53H29V42C26 38 22 32 22 22Z|M22 22C16 17 11 20 9 26M42 22C48 17 53 20 55 26|F:M12 26A4 5 0 1 0 12.01 26Z|F:M52 26A4 5 0 1 0 52.01 26Z",
	endokrin: "F:M32 29C29 39 22 43 16 41C10 39 10 29 13 23C16 17 22 17 26 21C29 24 30 27 32 29C34 27 35 24 38 21C42 17 48 17 51 23C54 29 54 39 48 41C42 43 35 39 32 29Z|M28 6V17M36 6V17|F:M32 45C32 45 27 51 27 54A5 5 0 0 0 37 54C37 51 32 45 32 45Z",
	hii: "F:M24 9C24 9 10 27 10 38A14 14 0 0 0 38 38C38 27 24 9 24 9Z|F:M47 16A7 7 0 1 0 47.01 16Z|M47 6V9M47 30V33M37 23H40M54 23H57M40 16L42 18M52 28L54 30M54 16L52 18M42 28L40 30",
	bedah: "M10 54L33 31|F:M33 31L50 12C55 14 55 19 51 23L38 36Z|M28 56C34 47 43 51 49 45C53 41 51 36 46 38|M20 38L26 44",
	integumen: "F:M7 25C15 21 23 29 32 25C41 21 49 29 57 25V33H7Z|M7 33H57M7 45H57|M30 25C30 17 34 11 39 7|M28 41C28 37 31 35 32 31|M14 52A3 3 0 1 0 14.01 52ZM26 53A3 3 0 1 0 26.01 53ZM38 52A3 3 0 1 0 38.01 52ZM50 53A3 3 0 1 0 50.01 53Z",
};
export function bagianIcon(parent: HTMLElement, id: string, cls = ""): SVGElement {
	const sv = S("svg", { viewBox: "0 0 64 64", class: "mp-bgn-ic " + cls, "aria-hidden": "true" }, parent);
	for (const part of (ICON[id] ?? "").split("|")) { const fill = part.startsWith("F:"); S("path", { d: fill ? part.slice(2) : part, class: fill ? "is-f" : "" }, sv); }
	return sv;
}

// ------------------------------------------------------------------ statistik bagian
const lvGroup = (l: string) => (l.startsWith("4") ? "4" : l === "3B" ? "3B" : l === "3A" ? "3A" : l === "2" ? "2" : l === "1" ? "1" : "–");
function skillsOf(b: Bagian): { i: number; t: string; l: string }[] {
	const out: { i: number; t: string; l: string }[] = [];
	SKDI_SKILLS.forEach(([sy, t, l], i) => { if (b.skill.includes(sy) || (b.skillX ?? []).includes(i)) out.push({ i, t, l: l || "–" }); });
	return out;
}
function statsOf(hub: HubView, b: Bagian) {
	const dz = dzOf(b); const learned = dz.filter((d) => isLearned(hub, d.id)).length;
	const sk = skillsOf(b); const s = bs(hub); const mah = sk.filter((x) => s.skill[`${b.id}:${x.i}`]).length;
	return { dz, n: dz.length, learned, pct: dz.length ? Math.round((learned * 100) / dz.length) : 0, t4: dz.filter((d) => lvGroup(d.lvl) === "4").length, g3b: dz.filter((d) => d.lvl === "3B").length, sk, mah };
}
const ringEl = (parent: HTMLElement, pct: number, big: string, small: string, cls = "") => { const r = parent.createDiv("mp-bgn-ring " + cls); r.style.setProperty("--p", String(Math.max(pct, pct ? 3 : 0))); r.createDiv({ cls: "mp-bgn-ringv", text: big }); r.createDiv({ cls: "mp-bgn-ringl", text: small }); return r; };

// ------------------------------------------------------------------ halaman
export function renderBagian(hub: HubView, el: HTMLElement) {
	HB = hub; const s = bs(hub);
	const b = s.id ? bagianById(s.id) : undefined;
	el.addClass("mp-bgn-page");
	if (b && s.tool && RUN[s.tool] && b.tools.some((t) => t.id === s.tool)) return toolView(hub, el, b, b.tools.find((t) => t.id === s.tool)!);
	if (b) return detail(hub, el, b);
	home(hub, el);
}

function home(hub: HubView, el: HTMLElement) {
	const s = bs(hub);
	const root = el.createDiv("mp-bgn");
	const all = BAGIAN.map((b) => ({ b, st: statsOf(hub, b) }));
	const uniq = new Set<string>(); all.forEach((x) => x.st.dz.forEach((d) => uniq.add(d.id)));
	const learnedAll = [...uniq].filter((id) => isLearned(hub, id)).length;
	const hero = root.createDiv("mp-bgn-hero");
	const ht = hero.createDiv("mp-grow");
	ht.createDiv({ cls: "mp-bgn-eye", text: "Bagian klinis · 11 stase" });
	ht.createEl("h2", { cls: "mp-bgn-h", text: "Belajar per bagian" });
	ht.createDiv({ cls: "mp-bgn-sub", text: `${allTools().length} alat interaktif bergambar · ${uniq.size} penyakit · keterampilan SKDI & latihan khusus tiap bagian` });
	const pct = uniq.size ? Math.round((learnedAll * 100) / uniq.size) : 0;
	ringEl(hero, pct, `${pct}%`, `${learnedAll}/${uniq.size}`);
	const tdy = arenaToday(hub); const stx = hero.createDiv("mp-bgn-hstats");
	for (const [ic, v, l] of [["🔥", `${arenaStreak(hub)}`, "hari beruntun"], ["⚡", `${tdy.xp}/${tdy.goal}`, "XP hari ini"], ["🧰", `${allTools().length}`, "alat"]] as [string, string, string][]) { const c = stx.createDiv("mp-bgn-hst"); c.createSpan({ cls: "mp-bgn-hsti", text: ic }); const t = c.createDiv(); t.createDiv({ cls: "mp-bgn-hstv", text: v }); t.createDiv({ cls: "mp-bgn-hstl", text: l }); }
	// cari
	const box = root.createDiv("mp-bgn-search"); box.setAttr("data-no-save", "");
	box.createSpan({ cls: "mp-bgn-searchic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-bgn-searchin", attr: { placeholder: "Cari bagian atau alat… (mis. garpu tala, dengue, PPDGJ)", enterkeyhint: "search" } });
	inp.value = s.q;
	const results = root.createDiv("mp-bgn-results");
	const drawRes = () => {
		results.empty(); const q = s.q.trim().toLowerCase(); if (q.length < 2) return;
		const ws = q.split(/\s+/);
		const hits = allTools().filter(({ b, t }) => { const h = `${t.t} ${t.d} ${t.kw} ${b.name} ${b.kw}`.toLowerCase(); return ws.every((w) => h.includes(w)); }).slice(0, 8);
		if (!hits.length) { results.createDiv({ cls: "mp-bgn-none", text: "Tidak ada alat yang cocok." }); return; }
		hits.forEach(({ b, t }, i) => toolPill(hub, results, b, t, i));
	};
	inp.oninput = () => { s.q = inp.value; drawRes(); };
	drawRes();
	if (s.last && bagianById(s.last.id)) {
		const lb = bagianById(s.last.id)!; const lt = lb.tools.find((t) => t.id === s.last!.tool);
		const c = root.createEl("button", { cls: "mp-bgn-cont" }); c.style.setProperty("--c", lb.c); c.style.setProperty("--c2", lb.c2);
		bagianIcon(c, lb.id, "is-sm"); const t = c.createDiv("mp-grow"); t.createDiv({ cls: "mp-bgn-contk", text: "Lanjutkan" }); t.createDiv({ cls: "mp-bgn-contt", text: lt ? `${lb.name} · ${lt.t}` : lb.name });
		c.createSpan({ cls: "mp-bgn-go", text: "›" });
		c.onclick = () => openBagian(hub, lb.id, lt ? lt.id : "");
	}
	const grid = root.createDiv("mp-bgn-grid");
	all.forEach(({ b, st }, i) => {
		const c = grid.createEl("button", { cls: "mp-bgn-card", attr: { "aria-label": `${b.name}: ${st.n} penyakit, ${b.tools.length} alat, ${st.pct}% dipelajari` } });
		c.style.setProperty("--c", b.c); c.style.setProperty("--c2", b.c2); c.style.setProperty("--i", String(i));
		const top = c.createDiv("mp-bgn-ctop"); const art = top.createDiv("mp-bgn-cart"); bagianIcon(art, b.id);
		top.createDiv({ cls: "mp-bgn-cpct", text: `${st.pct}%` });
		c.createDiv({ cls: "mp-bgn-cname", text: b.name });
		c.createDiv({ cls: "mp-bgn-ctag", text: b.tag });
		const meta = c.createDiv("mp-bgn-cmeta"); meta.createSpan({ text: `🩺 ${st.n}` }); meta.createSpan({ text: `🧰 ${b.tools.length}` }); meta.createSpan({ text: `✅ ${st.t4} tuntas` });
		const bar = c.createDiv("mp-bgn-cbar"); bar.createDiv().style.width = `${st.pct}%`;
		c.onclick = () => openBagian(hub, b.id);
	});
	// tantangan harian
	const day = Math.floor(new Date(isoDay() + "T12:00:00").getTime() / 864e5); const tb = BAGIAN[day % BAGIAN.length];
	const ch = root.createDiv("mp-bgn-daily"); ch.style.setProperty("--c", tb.c); ch.style.setProperty("--c2", tb.c2);
	const ca = ch.createDiv("mp-bgn-dart"); bagianIcon(ca, tb.id);
	const ct = ch.createDiv("mp-grow"); ct.createDiv({ cls: "mp-bgn-dk", text: "🎯 Tantangan hari ini" }); ct.createDiv({ cls: "mp-bgn-dt", text: `Bagian ${tb.name}` }); ct.createDiv({ cls: "mp-bgn-dd", text: "Kuis kilat 60 detik khusus penyakit bagian ini" });
	const cb = ch.createDiv("mp-bgn-dbtns");
	const pool = (b: Bagian) => ({ id: b.id, label: b.name, color: b.c, ids: dzOf(b).map((d) => d.id) });
	const b1 = cb.createEl("button", { cls: "mp-bgn-dbtn is-pri", text: "⚡ Mulai" }); b1.onclick = () => startArenaPool(hub, "kilat", pool(tb));
	const b2 = cb.createEl("button", { cls: "mp-bgn-dbtn", text: "Buka bagian" }); b2.onclick = () => openBagian(hub, tb.id);
	// semua alat
	const sh = root.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Semua alat interaktif" });
	const tl = root.createDiv("mp-bgn-alltools");
	allTools().forEach(({ b, t }, i) => toolPill(hub, tl, b, t, i));
}

function toolPill(hub: HubView, host: HTMLElement, b: Bagian, t: BTool, i: number) {
	const p = host.createEl("button", { cls: "mp-bgn-pill" }); p.style.setProperty("--c", b.c); p.style.setProperty("--i", String(i));
	p.createSpan({ cls: "mp-bgn-pilli", text: t.ic });
	const tx = p.createDiv("mp-grow"); tx.createDiv({ cls: "mp-bgn-pillt", text: t.t }); tx.createDiv({ cls: "mp-bgn-pills", text: b.name });
	p.onclick = () => openBagian(hub, b.id, t.id);
}

function backBar(hub: HubView, el: HTMLElement, label: string, on: () => void) {
	const r = el.createDiv("mp-bgn-back");
	const b = r.createEl("button", { cls: "mp-bgn-backb", attr: { "aria-label": `Kembali ke ${label}` } }); setIcon(b.createSpan(), "arrow-left"); b.createSpan({ text: label });
	b.onclick = on;
	return r;
}

function detail(hub: HubView, el: HTMLElement, b: Bagian) {
	const s = bs(hub); const st = statsOf(hub, b);
	const root = el.createDiv("mp-bgn is-detail"); root.style.setProperty("--c", b.c); root.style.setProperty("--c2", b.c2);
	backBar(hub, root, "Semua bagian", () => openBagian(hub));
	const hero = root.createDiv("mp-bgn-dhero");
	const art = hero.createDiv("mp-bgn-dhart"); bagianIcon(art, b.id, "is-big");
	const ht = hero.createDiv("mp-grow");
	ht.createDiv({ cls: "mp-bgn-eye", text: "Bagian" });
	ht.createEl("h2", { cls: "mp-bgn-dh", text: b.name });
	ht.createDiv({ cls: "mp-bgn-sub", text: b.tag });
	ringEl(hero, st.pct, `${st.pct}%`, "dipelajari", "is-light");
	const tiles = root.createDiv("mp-bgn-dstats");
	const tile = (ic: string, v: string, l: string, on?: () => void) => { const t = tiles.createEl(on ? "button" : "div", { cls: "mp-bgn-dst" + (on ? " is-btn" : "") }); t.createSpan({ cls: "mp-bgn-dsti", text: ic }); const x = t.createDiv(); x.createDiv({ cls: "mp-bgn-dstv", text: v }); x.createDiv({ cls: "mp-bgn-dstl", text: l }); if (on) (t as HTMLButtonElement).onclick = on; };
	tile("🩺", `${st.learned}/${st.n}`, "penyakit dipelajari", () => { s.tab = "penyakit"; s.lvl = ""; s.stat = ""; hub.renderPage(); });
	tile("✅", String(st.t4), "wajib tuntas (4)", () => { s.tab = "penyakit"; s.lvl = "4"; hub.renderPage(); });
	tile("🚨", String(st.g3b), "gawat darurat (3B)", () => { s.tab = "penyakit"; s.lvl = "3B"; hub.renderPage(); });
	tile("🖐️", `${st.mah}/${st.sk.length}`, "keterampilan mahir", () => { s.tab = "skill"; hub.renderPage(); });
	const pool = { id: b.id, label: b.name, color: b.c, ids: st.dz.map((d) => d.id) };
	const due = dueCountIds(hub, pool.ids);
	const cta = root.createDiv("mp-bgn-cta");
	const cb = (ic: string, t: string, on: () => void, cls = "") => { const x = cta.createEl("button", { cls: "mp-bgn-ctab " + cls }); x.createSpan({ cls: "mp-bgn-ctai", text: ic }); x.createSpan({ text: t }); x.onclick = on; };
	cb("⚡", "Kuis kilat", () => startArenaPool(hub, "kilat", pool), "is-pri");
	cb("🕵️", "Kasus misteri", () => startArenaPool(hub, "kasus", pool));
	cb("🃏", due ? `Kartu flash · ${due}` : "Kartu flash", () => startArenaPool(hub, "kartu", pool));
	const tb = root.createDiv("mp-bgn-tabs");
	const TABS: [Tab, string, string, number][] = [["alat", "✨", "Alat", b.tools.length], ["penyakit", "🩺", "Penyakit", st.n], ["skill", "🖐️", "Keterampilan", st.sk.length], ["latih", "🎯", "Latihan", 0]];
	for (const [k, ic, l, n] of TABS) { const x = tb.createEl("button", { cls: "mp-bgn-tab" + (s.tab === k ? " is-on" : ""), attr: { "aria-pressed": String(s.tab === k) } }); x.createSpan({ cls: "mp-bgn-tabi", text: ic }); const lb = x.createSpan({ cls: "mp-bgn-tabl", text: l }); if (n) lb.createSpan({ cls: "mp-bgn-tabn", text: String(n) }); x.onclick = () => { if (s.tab === k) return; s.tab = k; hub.plugin.requestSave(); hub.renderPage(); }; }
	const body = root.createDiv("mp-bgn-body");
	if (s.tab === "penyakit") tabPenyakit(hub, body, b, st.dz);
	else if (s.tab === "skill") tabSkill(hub, body, b, st.sk);
	else if (s.tab === "latih") tabLatih(hub, body, b, st.dz);
	else tabAlat(hub, body, b);
}

function tabAlat(hub: HubView, el: HTMLElement, b: Bagian) {
	const g = el.createDiv("mp-bgn-tgrid");
	b.tools.forEach((t, i) => {
		const c = g.createEl("button", { cls: "mp-bgn-tcard" }); c.style.setProperty("--i", String(i));
		c.createDiv({ cls: "mp-bgn-tci", text: t.ic });
		const x = c.createDiv("mp-grow"); x.createDiv({ cls: "mp-bgn-tct", text: t.t }); x.createDiv({ cls: "mp-bgn-tcd", text: t.d });
		c.createSpan({ cls: "mp-bgn-go", text: "›" });
		c.onclick = () => openBagian(hub, b.id, t.id);
	});
	if (b.skor?.length) {
		const sh = el.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Skor klinis terkait" });
		const r = el.createDiv("mp-bgn-chips"); for (const [id, l] of b.skor) { const x = r.createEl("button", { cls: "mp-bgn-chip", text: "🧮 " + l }); x.onclick = () => openSkor(hub, id); }
	}
	// 5.10: epidemiologi Indonesia untuk bagian ini (data resmi Kemenkes) → peta
	try { const tps = topicsForBagian(b.id); if (tps.length) { const sh = el.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Situasi di Indonesia" }); epiCard(hub, el, tps, { title: `Data Indonesia · ${b.name}`, sub: "Kemenkes, per provinsi — ketuk untuk membuka peta" }); } } catch (e) { console.error(e); }
	// 5.12: catatan RemNote pengguna untuk spesialisasi ini
	try { rnBagianCard(hub, el, b.id, b.name); } catch (e) { console.error(e); }
	const pages = b.pages.filter((p) => PAGES[p]);
	if (pages.length) {
		const sh = el.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Alat MedPro lain untuk bagian ini" });
		const l = el.createDiv("mp-bgn-pages");
		pages.forEach((p: Page, i) => { const m = PAGES[p]!; const r = l.createEl("button", { cls: "mp-bgn-pg" }); r.style.setProperty("--pc", m.color); r.style.setProperty("--i", String(i)); setIcon(r.createSpan("mp-bgn-pgi"), m.icon); const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-bgn-pgt", text: m.label }); t.createDiv({ cls: "mp-bgn-pgd", text: m.desc }); r.createSpan({ cls: "mp-bgn-go", text: "›" }); r.onclick = () => hub.navigate(p); });
	}
}

function tabPenyakit(hub: HubView, el: HTMLElement, b: Bagian, dz: Disease[]) {
	const s = bs(hub);
	const sb = el.createDiv("mp-bgn-search is-sm"); sb.setAttr("data-no-save", "");
	sb.createSpan({ cls: "mp-bgn-searchic", text: "🔎" });
	const inp = sb.createEl("input", { type: "text", cls: "mp-bgn-searchin", attr: { placeholder: `Cari di ${dz.length} penyakit ${b.name}…` } }); inp.value = s.dq;
	const subs = b.subs ?? [];
	if (s.sub && !subs.some((x) => x[0] === s.sub)) s.sub = "";
	const fr = el.createDiv("mp-bgn-filters");
	const chip = (host: HTMLElement, on: boolean, t: string, f: () => void, n?: number) => { const x = host.createEl("button", { cls: "mp-bgn-fchip" + (on ? " is-on" : "") }); x.createSpan({ text: t }); if (n !== undefined) x.createSpan({ cls: "mp-bgn-fn", text: String(n) }); x.onclick = f; };
	if (subs.length) { const r = fr.createDiv("mp-bgn-frow"); chip(r, !s.sub, "Semua", () => { s.sub = ""; hub.renderPage(); }); for (const [k, l, f] of subs) chip(r, s.sub === k, l, () => { s.sub = s.sub === k ? "" : k; hub.renderPage(); }, dz.filter((d) => f(d, dzKey(d))).length); }
	const r2 = fr.createDiv("mp-bgn-frow");
	chip(r2, !s.lvl, "Semua tingkat", () => { s.lvl = ""; hub.renderPage(); });
	for (const lv of ["4", "3B", "3A", "2", "1"]) { const n = dz.filter((d) => lvGroup(d.lvl) === lv).length; if (n) chip(r2, s.lvl === lv, `SKDI ${lv}`, () => { s.lvl = s.lvl === lv ? "" : lv; hub.renderPage(); }, n); }
	const r3 = fr.createDiv("mp-bgn-frow");
	for (const [k, l] of [["", "Semua"], ["todo", "Belum dipelajari"], ["done", "Sudah dipelajari"], ["t26", "SKD 2026: tuntas"]] as [string, string][]) chip(r3, s.stat === k, l, () => { s.stat = k; hub.renderPage(); });
	const list = el.createDiv("mp-bgn-dzlist");
	const ORDER = ["4", "3B", "3A", "2", "1", "–"];
	const draw = () => {
		list.empty();
		const q = s.dq.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
		const subF = subs.find((x) => x[0] === s.sub)?.[2];
		let xs = dz.filter((d) => (!subF || subF(d, dzKey(d))) && (!s.lvl || lvGroup(d.lvl) === s.lvl));
		if (s.stat === "todo") xs = xs.filter((d) => !isLearned(hub, d.id)); else if (s.stat === "done") xs = xs.filter((d) => isLearned(hub, d.id)); else if (s.stat === "t26") xs = xs.filter((d) => sk26Of(d.id) === "T");
		if (q) { const ws = q.split(/\s+/); xs = xs.filter((d) => { const h = `${d.name} ${d.en ?? ""} ${d.icd ?? ""}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); return ws.every((w) => h.includes(w)); }); }
		if (!xs.length) { list.createDiv({ cls: "mp-bgn-none", text: "Tidak ada penyakit yang cocok dengan filter." }); return; }
		for (const lv of ORDER) {
			const g = xs.filter((d) => lvGroup(d.lvl) === lv).sort((a, c) => a.name.localeCompare(c.name, "id")); if (!g.length) continue;
			const h = list.createDiv("mp-bgn-lvh"); const L = LEVELS[lv];
			h.style.setProperty("--lc", L?.color ?? "#64748b"); h.style.setProperty("--lcd", lvDark(lv));
			h.createSpan({ cls: "mp-bgn-lvb", text: lv === "–" ? "Lainnya" : `SKDI ${lv}` }); h.createSpan({ cls: "mp-bgn-lvt", text: L?.short ?? "" }); h.createSpan({ cls: "mp-bgn-lvn", text: `${g.filter((d) => isLearned(hub, d.id)).length}/${g.length}` });
			g.forEach((d, i) => {
				const row = list.createDiv("mp-bgn-dz" + (isLearned(hub, d.id) ? " is-done" : "")); row.style.setProperty("--i", String(Math.min(i, 12)));
				const ck = row.createEl("button", { cls: "mp-bgn-dzck", attr: { "aria-label": `Tandai ${d.name} sudah dipelajari`, "aria-pressed": String(isLearned(hub, d.id)) } });
				ck.onclick = (e) => { e.stopPropagation(); const on = !isLearned(hub, d.id); toggleLearned(hub, d.id, on); row.toggleClass("is-done", on); ck.setAttr("aria-pressed", String(on)); ck.addClass("is-pop"); window.setTimeout(() => ck.removeClass("is-pop"), 300); };
				const t = row.createDiv("mp-grow"); t.createDiv({ cls: "mp-bgn-dzn", text: d.name });
				const k26 = sk26Of(d.id);
				t.createDiv({ cls: "mp-bgn-dzm", text: [d.icd, k26 === "T" ? "SKD 2026 tuntas" : k26 === "R" ? "SKD 2026 awal & rujuk" : ""].filter(Boolean).join(" · ") });
				row.createSpan({ cls: "mp-bgn-go", text: "›" });
				row.onclick = () => openDisease(hub, d.id);
				row.setAttr("role", "button"); row.tabIndex = 0; row.onkeydown = (e) => { if (e.key === "Enter") openDisease(hub, d.id); };
			});
		}
	};
	inp.oninput = () => { s.dq = inp.value; draw(); };
	draw();
	// obat kunci: diambil dari obat yang paling sering disebut di penyakit bagian ini
	const freq = new Map<string, number>(); for (const d of dz) for (const id of d.drugs ?? []) freq.set(id, (freq.get(id) ?? 0) + 1);
	const top = [...freq.entries()].sort((a, c) => c[1] - a[1]).map(([id]) => DRUGS.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x).slice(0, 14);
	if (top.length) {
		const sh = el.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Obat kunci bagian ini" }); sh.createSpan({ cls: "mp-bgn-secs", text: "paling sering dipakai pada penyakitnya" });
		const r = el.createDiv("mp-bgn-chips"); for (const d of top) { const x = r.createEl("button", { cls: "mp-bgn-chip", text: "💊 " + d.name }); x.onclick = () => openDrug(hub, d.id); }
	}
}

function tabSkill(hub: HubView, el: HTMLElement, b: Bagian, sk: { i: number; t: string; l: string }[]) {
	const s = bs(hub);
	const mah = sk.filter((x) => s.skill[`${b.id}:${x.i}`]).length;
	const sum = el.createDiv("mp-bgn-skhead");
	ringEl(sum, sk.length ? Math.round((mah * 100) / sk.length) : 0, `${mah}`, `dari ${sk.length}`);
	const st = sum.createDiv("mp-grow"); st.createDiv({ cls: "mp-bgn-skt", text: "Keterampilan klinis SKDI" }); st.createDiv({ cls: "mp-bgn-sks", text: "Centang yang sudah Anda kuasai. Ketuk 📖 untuk membuka materi pemeriksaan fisik terkait." });
	const pfBySk = new Map<number, string>(); for (const m of PFM) for (const i of m.sk) if (!pfBySk.has(i)) pfBySk.set(i, m.id);
	for (const lv of ["4", "3", "3B", "2", "1", "–"]) {
		const g = sk.filter((x) => (lv === "3" ? x.l === "3" || x.l === "3A" : x.l === lv)); if (!g.length) continue;
		const h = el.createDiv("mp-bgn-lvh"); h.style.setProperty("--lc", lv.startsWith("4") ? "#16a34a" : lv.startsWith("3") ? "#f59e0b" : lv === "2" ? "#0ea5e9" : "#64748b"); h.style.setProperty("--lcd", lvDark(lv));
		h.createSpan({ cls: "mp-bgn-lvb", text: lv === "–" ? "Lainnya" : `Tingkat ${lv}` }); h.createSpan({ cls: "mp-bgn-lvt", text: lv === "4" ? "mampu melakukan mandiri" : lv.startsWith("3") ? "pernah melakukan di bawah supervisi" : lv === "2" ? "pernah melihat/didemonstrasikan" : lv === "1" ? "mengetahui & menjelaskan" : "" }); h.createSpan({ cls: "mp-bgn-lvn", text: `${g.filter((x) => s.skill[`${b.id}:${x.i}`]).length}/${g.length}` });
		g.forEach((x, i) => {
			const key = `${b.id}:${x.i}`; const on = !!s.skill[key];
			const r = el.createDiv("mp-bgn-sk" + (on ? " is-done" : "")); r.style.setProperty("--i", String(Math.min(i, 12)));
			const ck = r.createEl("button", { cls: "mp-bgn-dzck", attr: { "aria-label": `Tandai mahir: ${x.t}`, "aria-pressed": String(on) } });
			ck.onclick = () => { if (s.skill[key]) delete s.skill[key]; else s.skill[key] = 1; const v = !!s.skill[key]; r.toggleClass("is-done", v); ck.setAttr("aria-pressed", String(v)); hub.plugin.requestSave(); };
			r.createDiv({ cls: "mp-grow mp-bgn-skn", text: x.t });
			const pf = pfBySk.get(x.i); if (pf) { const m = r.createEl("button", { cls: "mp-bgn-skm", text: "📖", attr: { "aria-label": "Buka materi", title: "Buka materi pemeriksaan fisik" } }); m.onclick = () => openPfMat(hub, pf); }
		});
	}
	const pfs = PFM.filter((m) => b.pf.includes(m.g));
	if (pfs.length) { const sh = el.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Materi pemeriksaan fisik" }); const r = el.createDiv("mp-bgn-chips"); for (const m of pfs) { const x = r.createEl("button", { cls: "mp-bgn-chip", text: "🫀 " + m.name }); x.onclick = () => openPfMat(hub, m.id); } }
	const pr = PROCS.filter((p) => b.proc.includes(p.id));
	if (pr.length) { const sh = el.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Prosedur klinis" }); const r = el.createDiv("mp-bgn-chips"); for (const p of pr) { const x = r.createEl("button", { cls: "mp-bgn-chip", text: "🧰 " + p.name }); x.onclick = () => openProc(hub, p.id); } }
}

function tabLatih(hub: HubView, el: HTMLElement, b: Bagian, dz: Disease[]) {
	const pool = { id: b.id, label: b.name, color: b.c, ids: dz.map((d) => d.id) };
	const due = dueCountIds(hub, pool.ids);
	const g = el.createDiv("mp-bgn-modes");
	const M: ["kilat" | "bs" | "kasus" | "kartu", string, string, string, string][] = [
		["kilat", "⚡", "Kuis kilat", "60 detik, jawab sebanyak mungkin — kombo melipatgandakan XP", "kilat"],
		["bs", "👆", "Benar atau salah", "Geser kartu: kanan = benar, kiri = salah", "bs"],
		["kasus", "🕵️", "Kasus misteri", "Buka petunjuk satu per satu, tebak diagnosisnya", "kasus"],
		["kartu", "🃏", "Kartu flash", "Ingat-ungkap dengan pengulangan berjarak", "kartu"],
	];
	M.forEach(([m, ic, t, d], i) => {
		const x = g.createEl("button", { cls: "mp-bgn-mode" }); x.style.setProperty("--i", String(i));
		x.createSpan({ cls: "mp-bgn-modei", text: ic }); const tx = x.createDiv("mp-grow"); tx.createDiv({ cls: "mp-bgn-modet", text: t }); tx.createDiv({ cls: "mp-bgn-moded", text: d });
		const best = poolBest(hub, b.id, m); const badge = m === "kartu" ? (due ? `${due} siap diulang` : "") : best !== undefined ? `rekor ${m === "bs" ? best + "/10" : best}` : "";
		if (badge) x.createSpan({ cls: "mp-bgn-modeb" + (m === "kartu" && due ? " is-due" : ""), text: badge });
		x.onclick = () => startArenaPool(hub, m, pool);
	});
	const todo = dz.filter((d) => !isLearned(hub, d.id));
	const sh = el.createDiv("mp-bgn-sec"); sh.createSpan({ text: "Pelajari berikutnya" }); sh.createSpan({ cls: "mp-bgn-secs", text: "prioritas: wajib tuntas & gawat darurat yang belum dipelajari" });
	const pri = [...todo.filter((d) => lvGroup(d.lvl) === "4"), ...todo.filter((d) => d.lvl === "3B"), ...todo.filter((d) => !["4", "3B"].includes(lvGroup(d.lvl)))];
	const day = Math.floor(Date.now() / 864e5);
	const pick5 = pri.length > 5 ? Array.from({ length: 5 }, (_, i) => pri[(day * 7 + i * 13) % pri.length]).filter((d, i, a) => a.indexOf(d) === i) : pri;
	const l = el.createDiv("mp-bgn-dzlist");
	if (!pick5.length) l.createDiv({ cls: "mp-bgn-none", text: "🎉 Semua penyakit di bagian ini sudah ditandai dipelajari!" });
	pick5.forEach((d, i) => { const r = l.createEl("button", { cls: "mp-bgn-next" }); r.style.setProperty("--i", String(i)); r.style.setProperty("--lc", LEVELS[lvGroup(d.lvl)]?.color ?? "#64748b"); r.style.setProperty("--lcd", lvDark(lvGroup(d.lvl))); r.createSpan({ cls: "mp-bgn-nextl", text: lvGroup(d.lvl) }); r.createSpan({ cls: "mp-grow", text: d.name }); r.createSpan({ cls: "mp-bgn-go", text: "›" }); r.onclick = () => openDisease(hub, d.id); });
	if (todo.length) { const a = el.createDiv("mp-bgn-acts"); const x = a.createEl("button", { cls: "mp-bgn-ctab", text: "🎲 Penyakit acak dari bagian ini" }); x.onclick = () => openDisease(hub, todo[Math.floor(Math.random() * todo.length)].id); }
}

function toolView(hub: HubView, el: HTMLElement, b: Bagian, t: BTool) {
	const root = el.createDiv("mp-bgn is-tool"); root.style.setProperty("--c", b.c); root.style.setProperty("--c2", b.c2);
	backBar(hub, root, b.name, () => openBagian(hub, b.id));
	const hero = root.createDiv("mp-bt-hero");
	hero.createDiv({ cls: "mp-bt-heroi", text: t.ic });
	const ht = hero.createDiv("mp-grow"); ht.createDiv({ cls: "mp-bgn-eye", text: `Bagian ${b.name}` }); ht.createEl("h2", { cls: "mp-bt-heroh", text: t.t }); ht.createDiv({ cls: "mp-bgn-sub", text: t.d });
	const body = root.createDiv("mp-bt-body"); body.setAttr("data-no-save", "");
	const ct = createDiv(); try { RUN[t.id](hub, body); } catch (e) { console.error(e); body.createDiv({ cls: "mp-bgn-none", text: "Alat gagal dimuat." }); }
	/* angka yang terisi saat pertama dibuka hanya contoh; tandanya hilang begitu satu isian diubah */ const tanda = () => { ct.style.display = masihContoh(hub, t.id) ? "" : "none"; }; note(ct, "Angka di bawah masih contoh. Ganti dengan data pasien sebelum hasilnya dipakai.", "amber", "flask-conical-off"); body.before(ct); tanda(); saatKeep(() => { if (ct.isConnected) tanda(); });
	const others = b.tools.filter((x) => x.id !== t.id);
	if (others.length) { const sh = root.createDiv("mp-bgn-sec"); sh.createSpan({ text: `Alat lain di bagian ${b.name}` }); const r = root.createDiv("mp-bgn-alltools is-row"); others.forEach((x, i) => toolPill(hub, r, b, x, i)); }
}

// ------------------------------------------------------------------ strip di halaman Penyakit & pencarian
export function bagianStrip(hub: HubView, el: HTMLElement) {
	const w = el.createDiv("mp-bgn-strip");
	const h = w.createDiv("mp-bgn-striph"); h.createSpan({ cls: "mp-bgn-stript", text: "🏥 Bagian klinis" }); h.createSpan({ cls: "mp-bgn-strips", text: `${allTools().length} alat interaktif` });
	const all = h.createEl("button", { cls: "mp-bgn-stripall", text: "Semua ›" }); all.onclick = () => openBagian(hub);
	const r = w.createDiv("mp-bgn-stripr");
	BAGIAN.forEach((b, i) => { const c = r.createEl("button", { cls: "mp-bgn-mini", attr: { "aria-label": `Bagian ${b.name}` } }); c.style.setProperty("--c", b.c); c.style.setProperty("--c2", b.c2); c.style.setProperty("--i", String(i)); bagianIcon(c.createDiv("mp-bgn-minia"), b.id); c.createDiv({ cls: "mp-bgn-minit", text: b.name.split(/[ ,&]/)[0] }); c.onclick = () => openBagian(hub, b.id); });
}
export interface BHit { t: string; s: string; ic: string; c: string; go: () => void }
export function bagianSearch(hub: HubView, q: string): BHit[] {
	const ws = q.toLowerCase().split(/\s+/).filter(Boolean); if (!ws.length) return [];
	const out: BHit[] = [];
	for (const b of BAGIAN) { const h = `${b.name} ${b.tag} ${b.kw} bagian stase`.toLowerCase(); if (ws.every((w) => h.includes(w))) out.push({ t: `Bagian ${b.name}`, s: b.tag, ic: "🏥", c: b.c, go: () => openBagian(hub, b.id) }); }
	for (const { b, t } of allTools()) { const h = `${t.t} ${t.d} ${t.kw}`.toLowerCase(); if (ws.every((w) => h.includes(w))) out.push({ t: t.t, s: `Alat · Bagian ${b.name}`, ic: t.ic, c: b.c, go: () => openBagian(hub, b.id, t.id) }); }
	return out.slice(0, 6);
}
