/**
 * MedPro 7.4 — widget dashboard baru. Semua memakai data aktual MedPro; bila data belum ada, tampil keadaan kosong
 * (tanpa angka contoh). Pencarian tidak pernah memuat data pasien. EKG memakai sinyal sintetis yang diberi label.
 */
import { addD, exams, isoD, occurrences } from "../agenda";
import { arenaDays, arenaStreak, arenaToday, levelOf } from "../arena";
import { buildDzQuiz, rng, type DzQ } from "../dz-quiz51";
import { learnedCount } from "../dz-learn";
import { fcInit, fcSet, logAll, todayCounts } from "../fc/store";
import { summary } from "../fc/stats";
import { studyDue } from "../fc/studio";
import type { Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { DISEASES, type Disease } from "../med-dis";
import { ekgSamples, RHYTHMS } from "../med-ekg";
import { allDrugs, med, openDrug } from "../medis";
import { openDisease } from "../medis3";
import { searchPages } from "../nav-search";
import { focusMinBetween, mmss, pomo } from "../pomo";
import { modColor, modName } from "../shell/modul";
import { SKDI_SYS } from "../med-skdi";
import { dsToast } from "../ui/ds";
import { btn, empty, ib, icon, pane, ring, seg } from "../ui/kit8";
import { dayNumber } from "../ui/quotes";
import { tile } from "../ui/ikon";
import { ikonHalaman } from "../ui/art2";
import { homeStore, type Ctx } from "./ruang";
import { pclHomeData } from "../game/launcher";
import { openPixelClinic } from "../game/view";

const sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const nf = (n: number) => n.toLocaleString("id-ID");
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// ================================================================ 03 sapaan ringkas
/** Ilustrasi kecil sesuai waktu: pagi (matahari terbit + stetoskop), siang, sore, malam (bulan + buku). */
function timeArt(host: HTMLElement, hr: number) {
	const k = hr < 11 ? "pagi" : hr < 15 ? "siang" : hr < 18 ? "sore" : "malam";
	const sky = { pagi: ["#fde68a", "#fbcfe8"], siang: ["#bae6fd", "#e0f2fe"], sore: ["#fdba74", "#fecdd3"], malam: ["#312e81", "#1e1b4b"] }[k];
	const orb = k === "malam" ? `<circle cx="44" cy="18" r="9" fill="#fef3c7"/><circle cx="48" cy="15" r="8" fill="${sky[0]}"/><circle cx="18" cy="12" r="1.2" fill="#fff"/><circle cx="28" cy="22" r="1" fill="#fff"/>` : `<circle cx="44" cy="${k === "sore" ? 26 : 18}" r="9" fill="${k === "siang" ? "#facc15" : "#fb923c"}"/>`;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48" width="64" height="48" aria-hidden="true"><defs><linearGradient id="mp-hw-sky-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="64" height="48" rx="12" fill="url(#mp-hw-sky-${k})"/>${orb}<path d="M0 38c10-4 20-4 32 0s22 4 32 0v10H0Z" fill="${k === "malam" ? "#4338ca" : "#86efac"}" opacity=".9"/><path d="M14 30v-6a5 5 0 0 1 10 0v6" stroke="#334155" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="24" cy="32" r="3" fill="#e2e8f0" stroke="#334155" stroke-width="1.6"/></svg>`;
	const doc = new DOMParser().parseFromString(svg, "image/svg+xml"); const w = host.createDiv({ cls: "mp-hw-sapa-art is-" + k }); w.appendChild(document.importNode(doc.documentElement, true));
}
export function wGreet(h: HTMLElement, { hub }: Ctx) {
	const p = hub.plugin, S = homeStore(hub), now = new Date(), hr = now.getHours();
	const raw = (S.st.nick || med(p).doc?.name || "").trim().replace(/^dr\.?\s+/i, "").split(/[\s,]+/)[0];
	const box = h.createDiv("mp-hw-sapa"); timeArt(box, hr);
	const tx = box.createDiv("mp-hw-sapa-t"); tx.createDiv({ cls: "mp-hw-sapa-h", text: `${hr < 11 ? "Selamat pagi" : hr < 15 ? "Selamat siang" : hr < 18 ? "Selamat sore" : "Selamat malam"}${raw ? ", " + (S.st.nick ? raw : "dr. " + raw) : ""}` });
	tx.createDiv({ cls: "mp-hw-sapa-d", text: now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) });
	const facts = box.createDiv({ cls: "mp-hw-sapa-f", attr: { role: "list" } });
	const fact = (ic: string, v: string, l: string, go?: () => void) => { const b = facts.createEl("button", { cls: "mp-hw-sapa-i", attr: { type: "button", role: "listitem" } }); icon(b, ic, 16); b.createSpan({ cls: "v", text: v }); b.createSpan({ cls: "l", text: l }); if (go) b.onclick = go; else b.disabled = true; return b; };
	// agenda berikutnya (tanpa jadwal kontrol pasien — privasi)
	const t = isoD(), nm = `${String(hr).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
	const next = occurrences(p, t, addD(t, 1), false).filter((o) => !o.pid && !o.done && (o.date > t || (o.start ?? "23:59") >= nm))[0];
	fact("kalender", next ? `${next.date === t ? next.start ?? "Hari ini" : "Besok " + (next.start ?? "")}`.trim() : "–", next ? next.title : "Tidak ada agenda dekat", () => hub.navigate("magenda"));
	const x = arenaToday(hub); fact("statistik", `${x.xp}/${x.goal}`, "XP hari ini", () => hub.navigate("mlatihan"));
	fact("fokus", `${Math.round(focusMinBetween(pomo(p), sod(), Date.now()))} mnt`, "fokus hari ini", () => hub.navigate("mpomodoro"));
	const fc = fact("kartu", "…", "kartu jatuh tempo", () => void studyDue(hub));
	void fcInit(p).then(() => { const s = summary(fcSet().leech); (fc.querySelector(".v") as HTMLElement).setText(String(s.due + s.dueNow)); }).catch(() => (fc.querySelector(".v") as HTMLElement).setText("–"));
}

// ================================================================ 01 pencarian medis universal
type Hit = { k: "Penyakit" | "Obat" | "Fitur" | "Catatan"; t: string; s: string; ic: string; go: () => void; score: number };
const HKEY = "medpro-74-cari-riwayat";
/** Jarak edit terbatas (≤ 2) untuk toleransi salah ketik. */
function near(a: string, b: string): number { if (Math.abs(a.length - b.length) > 2) return 3; const v = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let prev = v[0]; v[0] = i; let rowMin = v[0]; for (let j = 1; j <= b.length; j++) { const tmp = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; rowMin = Math.min(rowMin, v[j]); } if (rowMin > 2) return 3; } return v[b.length]; }
function scoreOf(q: string, hay: string[]): number {
	let best = 0; for (const raw of hay) { const s = norm(raw); if (!s) continue; if (s === q) return 100; if (s.startsWith(q)) best = Math.max(best, 80); else if (s.includes(" " + q)) best = Math.max(best, 65); else if (s.includes(q)) best = Math.max(best, 50);
		else if (q.length >= 4) for (const w of s.split(" ")) if (w.length >= 4 && near(q, w.slice(0, Math.max(q.length, 4))) <= (q.length >= 7 ? 2 : 1)) { best = Math.max(best, 35); break; } }
	return best;
}
export function wSearch(h: HTMLElement, { hub }: Ctx) {
	const box = h.createDiv({ cls: "mp-hw-cari", attr: { role: "search" } });
	const f = box.createDiv("mp-hw-cari-f"); icon(f, "search", 18);
	const inp = f.createEl("input", { type: "search", attr: { placeholder: "Cari penyakit, obat, kalkulator, anatomi, ICD, catatan…", "aria-label": "Cari materi MedPro", "aria-autocomplete": "list", role: "combobox", "aria-expanded": "false" } });
	const kbd = f.createEl("kbd", { text: "/" }); kbd.setAttr("aria-hidden", "true");
	box.createDiv({ cls: "mp-hw-cari-n", text: "Pencarian materi saja — data pasien tidak ikut dicari." });
	const res = box.createDiv({ cls: "mp-hw-cari-r", attr: { role: "listbox", "aria-label": "Hasil pencarian" } }); let hits: Hit[] = [], sel = 0, t = 0;
	const hist = (): string[] => { try { const v = hub.app.loadLocalStorage(HKEY); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : []; } catch { return []; } };
	const remember = (q: string) => { try { hub.app.saveLocalStorage(HKEY, [q, ...hist().filter((x) => x !== q)].slice(0, 6)); } catch { /* */ } };
	const run = () => {
		const q = norm(inp.value); res.empty(); hits = []; sel = 0; inp.setAttr("aria-expanded", String(!!q));
		if (!q) { const H = hist(); if (H.length) { const r = res.createDiv("mp-hw-cari-h"); r.createSpan({ cls: "mp-k-hint", text: "Terakhir:" }); for (const x of H) { const b = r.createEl("button", { text: x, attr: { type: "button" } }); b.onclick = () => { inp.value = x; run(); inp.focus(); }; } } return; }
		for (const d of DISEASES) { const sc = scoreOf(q, [d.name, d.en ?? "", String(d.icd ?? "")]); if (sc) hits.push({ k: "Penyakit", t: d.name, s: `${d.icd ?? ""} · ${SKDI_SYS.find((x) => x.id === d.sys)?.name.replace(/^Sistem /, "") ?? ""}`, ic: "buku", go: () => openDisease(hub, d.id), score: sc + 2 }); }
		for (const d of allDrugs(hub.plugin)) { const sc = scoreOf(q, [d.name, ...(d.alias ?? []), d.cls ?? ""]); if (sc) hits.push({ k: "Obat", t: d.name, s: d.cls ?? "", ic: "kapsul", go: () => openDrug(hub, d.id), score: sc + 1 }); }
		for (const pg of searchPages(inp.value.trim()).slice(0, 8)) hits.push({ k: "Fitur", t: modName(pg), s: PAGES[pg]?.desc?.slice(0, 70) ?? "", ic: "@" + pg, go: () => hub.navigate(pg as Page), score: 60 });
		if (q.length >= 3) for (const fl of hub.app.vault.getMarkdownFiles().slice(0, 4000)) { const sc = scoreOf(q, [fl.basename]); if (sc >= 50) hits.push({ k: "Catatan", t: fl.basename, s: fl.parent?.path ?? "", ic: "catatan", go: () => void hub.app.workspace.getLeaf(false).openFile(fl), score: sc - 5 }); }
		hits.sort((a, b) => b.score - a.score); hits = hits.slice(0, 8);
		if (!hits.length) { empty(res, "search", "Tidak ditemukan", "Coba ejaan lain, nama Inggris, atau kode ICD."); return; }
		hits.forEach((x, i) => { const b = res.createEl("button", { cls: "mp-hw-cari-i" + (i === 0 ? " is-sel" : ""), attr: { type: "button", role: "option", "aria-selected": String(i === 0) } }); if (x.ic[0] === "@") b.appendChild(ikonHalaman(x.ic.slice(1))); else tile(b, x.ic, 28); const tt = b.createDiv("mp-hw-cari-t"); tt.createDiv({ cls: "n", text: x.t }); if (x.s) tt.createDiv({ cls: "s", text: x.s }); b.createSpan({ cls: "mp-hw-cari-k", text: x.k }); b.onclick = () => { remember(inp.value.trim()); x.go(); }; });
	};
	const mark = () => res.querySelectorAll(".mp-hw-cari-i").forEach((b, i) => { b.toggleClass("is-sel", i === sel); b.setAttr("aria-selected", String(i === sel)); if (i === sel) (b as HTMLElement).scrollIntoView({ block: "nearest" }); });
	inp.oninput = () => { window.clearTimeout(t); t = window.setTimeout(run, 140); };
	inp.onkeydown = (e) => { if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, hits.length - 1); mark(); } else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); } else if (e.key === "Enter" && hits[sel]) { e.preventDefault(); remember(inp.value.trim()); hits[sel].go(); } else if (e.key === "Escape") { inp.value = ""; run(); } };
	run();
}

// ================================================================ 09 target harian (cincin aktivitas)
export function wTarget(h: HTMLElement, { hub }: Ctx) {
	const S = homeStore(hub), tg = (S.st.tgt ??= {}), p = hub.plugin;
	const b = pane(h, { title: "Target harian", icon: "fokus", right: (r) => ib(r, "pencil", "Ubah target", () => edit(), { cls: "is-sm" }) });
	const box = b.createDiv("mp-hw-tgt"); const x = arenaToday(hub);
	const R = [
		{ id: "xp", l: "Latihan", u: "XP", v: x.xp, g: x.goal, c: "#4f46e5", go: () => hub.navigate("mlatihan") },
		{ id: "fc", l: "Flashcard", u: "kartu", v: 0, g: tg.fc ?? 20, c: "#7c3aed", go: () => void studyDue(hub) },
		{ id: "fokus", l: "Fokus", u: "menit", v: Math.round(focusMinBetween(pomo(p), sod(), Date.now())), g: tg.fokus ?? 50, c: "#2563eb", go: () => hub.navigate("mpomodoro") },
	];
	const rings = box.createDiv("mp-hw-tgt-r"), list = box.createDiv("mp-hw-tgt-l");
	const draw = () => {
		rings.empty(); list.empty(); const sz = 112;
		const svgNS = "http://www.w3.org/2000/svg", svg = document.createElementNS(svgNS, "svg"); svg.setAttribute("viewBox", "0 0 120 120"); svg.setAttribute("width", String(sz)); svg.setAttribute("height", String(sz)); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", R.map((r) => `${r.l} ${r.v} dari ${r.g} ${r.u}`).join(", "));
		R.forEach((r, i) => { const rad = 52 - i * 15, L = 2 * Math.PI * rad, f = Math.min(1, r.g ? r.v / r.g : 0);
			const bg = document.createElementNS(svgNS, "circle"); bg.setAttribute("cx", "60"); bg.setAttribute("cy", "60"); bg.setAttribute("r", String(rad)); bg.setAttribute("fill", "none"); bg.setAttribute("stroke", r.c); bg.setAttribute("stroke-opacity", ".15"); bg.setAttribute("stroke-width", "11"); svg.appendChild(bg);
			const fg = document.createElementNS(svgNS, "circle"); fg.setAttribute("cx", "60"); fg.setAttribute("cy", "60"); fg.setAttribute("r", String(rad)); fg.setAttribute("fill", "none"); fg.setAttribute("stroke", r.c); fg.setAttribute("stroke-width", "11"); fg.setAttribute("stroke-linecap", "round"); fg.setAttribute("stroke-dasharray", `${L * f} ${L}`); fg.setAttribute("transform", "rotate(-90 60 60)"); fg.addClass("mp-hw-tgt-arc"); svg.appendChild(fg); });
		rings.appendChild(svg); if (R.every((r) => r.g && r.v >= r.g)) rings.addClass("is-done"); else rings.removeClass("is-done");
		for (const r of R) { const row = list.createEl("button", { cls: "mp-hw-tgt-i", attr: { type: "button" } }); row.style.setProperty("--c", r.c); row.createSpan({ cls: "d" }); const t = row.createSpan("t"); t.createSpan({ cls: "l", text: r.l }); t.createSpan({ cls: "v", text: `${nf(r.v)} / ${nf(r.g)} ${r.u}` }); row.createSpan({ cls: "p", text: r.g ? `${Math.min(100, Math.round((r.v / r.g) * 100))}%` : "–" }); row.onclick = r.go; }
		const wk = arenaDays(hub, 7).reduce((a, d) => a + d.xp, 0); box.querySelector(".mp-hw-tgt-w")?.remove(); box.createDiv({ cls: "mp-hw-tgt-w", text: `Minggu ini: ${nf(wk)} / ${nf(x.goal * 7)} XP` });
	};
	void fcInit(p).then(() => { const c = todayCounts(); R[1].v = c.rev + c.fresh; if (box.isConnected) draw(); }).catch(() => undefined);
	function edit() {
		const f = b.createDiv("mp-hw-tgt-e"); for (const [k, l, d] of [["fc", "Flashcard per hari", 20], ["fokus", "Menit fokus per hari", 50]] as const) { const r = f.createEl("label"); r.createSpan({ text: l }); const i = r.createEl("input", { type: "number", attr: { min: "1", max: "1000", inputmode: "numeric" } }); i.value = String(tg[k] ?? d); i.onchange = () => { const v = Math.round(+i.value); if (v > 0 && v <= 1000) { tg[k] = v; hub.plugin.requestSave(); R.find((x) => x.id === k)!.g = v; draw(); } }; }
		f.createDiv({ cls: "mp-k-hint", text: "Target XP latihan diatur di halaman Kuis & latihan." }); btn(f, "Selesai", "check", () => f.remove(), "", { sm: true });
	}
	draw();
}

// ================================================================ 10 prestasi & hari beruntun
export function wAchieve(h: HTMLElement, { hub }: Ctx) {
	const x = arenaToday(hub), lv = levelOf(x.total), st = arenaStreak(hub), p = hub.plugin;
	const b = pane(h, { title: "Prestasi", icon: "medali", right: (r) => ib(r, "arrow-up-right", "Lencana & jenjang", () => hub.navigate("mlevel"), { cls: "is-sm" }) });
	const top = b.createDiv("mp-hw-ach"); const lvb = top.createDiv("mp-hw-ach-lv"); lvb.createDiv({ cls: "n", text: String(lv.n) }); lvb.createDiv({ cls: "l", text: "Level" });
	const mid = top.createDiv("mp-hw-ach-m"); mid.createDiv({ cls: "t", text: lv.name }); const bar = mid.createDiv({ cls: "mp-hw-ach-bar", attr: { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(lv.need), "aria-valuenow": String(lv.into), "aria-label": "XP menuju level berikutnya" } }); bar.createDiv().style.width = `${Math.min(100, (lv.into / Math.max(1, lv.need)) * 100)}%`;
	mid.createDiv({ cls: "s", text: `${nf(lv.into)} / ${nf(lv.need)} XP menuju level ${lv.n + 1}` });
	const fl = top.createDiv("mp-hw-ach-st"); icon(fl, "flame", 20); fl.createSpan({ cls: "n", text: String(st) }); fl.createSpan({ cls: "l", text: "hari beruntun" });
	const B = b.createDiv({ cls: "mp-hw-bdg", attr: { role: "list", "aria-label": "Lencana" } });
	const focusTotal = Math.round(focusMinBetween(pomo(p), 0, Date.now()));
	const add = (t: string, d: string, ok: boolean, ic: string, prog: string) => { const e = B.createDiv({ cls: "mp-hw-bdg-i" + (ok ? " is-ok" : ""), attr: { role: "listitem", title: `${t}: ${d}${ok ? " (diraih)" : ` (${prog})`}` } }); tile(e, ic, 36); e.createDiv({ cls: "t", text: t }); e.createDiv({ cls: "s", text: ok ? "Diraih" : prog }); };
	const lc = learnedCount(hub);
	add("Diagnosis pertama", "Tandai satu penyakit sudah dipelajari", lc >= 1, "buku", `${lc}/1`);
	add("Konsisten", "Belajar 7 hari berturut-turut", st >= 7, "kalender", `${st}/7 hari`);
	add("Fokus 10 jam", "Total 600 menit Pomodoro", focusTotal >= 600, "pomodoro", `${nf(focusTotal)}/600 mnt`);
	const fcb = B.createDiv(); fcb.remove();
	void fcInit(p).then(() => { let n = 0; for (const L of logAll().values()) n += (L[0] ?? 0) + (L[1] ?? 0); if (B.isConnected) add("Pengulang setia", "Ulang 500 kartu", n >= 500, "flashcard", `${nf(n)}/500 kartu`); }).catch(() => undefined);
	const wk = arenaDays(hub, 7).reduce((a, d) => a + d.xp, 0), goal = x.goal * 5; b.createDiv({ cls: "mp-hw-ach-ch", text: `Tantangan minggu ini: ${nf(Math.min(wk, goal))} / ${nf(goal)} XP (5 hari target)` });
}

// ================================================================ 12 mini kuis (soal latihan dari database penyakit)
export function wQuiz(h: HTMLElement, { hub }: Ctx) {
	const S = homeStore(hub); let sys = (S.st as { qsys?: string }).qsys ?? "", n = 0; let q: DzQ | null = null, d: Disease | null = null, done = false;
	const b = pane(h, { title: "Mini kuis", icon: "kuis", right: (r) => ib(r, "arrow-up-right", "Kuis & latihan", () => hub.navigate("mlatihan"), { cls: "is-sm" }) });
	const sel = b.createEl("select", { cls: "mp-hw-qz-sys", attr: { "aria-label": "Pilih sistem" } }); sel.createEl("option", { value: "", text: "Semua sistem (acak)" }); for (const s of SKDI_SYS) sel.createEl("option", { value: s.id, text: s.name.replace(/^Sistem /, "") }); sel.value = sys;
	sel.onchange = () => { sys = sel.value; (S.st as { qsys?: string }).qsys = sys; hub.plugin.requestSave(); n++; pick(); };
	const box = b.createDiv("mp-hw-qz");
	function pick() {
		const pool = DISEASES.filter((x) => (!sys || x.sys === sys) && (String(x.lvl) === "4" || String(x.lvl).startsWith("3")));
		if (!pool.length) { box.empty(); empty(box, "kuis", "Belum ada soal untuk sistem ini"); return; }
		const r = rng(dayNumber() * 7919 + n * 104729 + sys.length); d = pool[Math.floor(r() * pool.length)];
		const L = buildDzQuiz(d, dayNumber() + n, 4).filter((x) => x.opts.length >= 3); q = L[Math.floor(r() * L.length)] ?? null; done = false; draw();
	}
	function draw() {
		box.empty(); if (!q || !d) { empty(box, "kuis", "Soal tidak tersedia", "Coba sistem lain."); return; }
		const meta = box.createDiv("mp-hw-qz-m"); meta.createSpan({ cls: "mp-hw-qz-k", text: q.kind }); meta.createSpan({ text: SKDI_SYS.find((x) => x.id === d!.sys)?.name.replace(/^Sistem /, "") ?? "" });
		box.createDiv({ cls: "mp-hw-qz-q", text: q.q }); if (q.sub) box.createDiv({ cls: "mp-hw-qz-sub", text: q.sub });
		const O = box.createDiv({ cls: "mp-hw-qz-o", attr: { role: "radiogroup", "aria-label": "Pilihan jawaban" } });
		q.opts.forEach((o, i) => { const bt = O.createEl("button", { cls: "mp-hw-qz-op", attr: { type: "button" } }); bt.createSpan({ cls: "k", text: "ABCDE"[i] }); bt.createSpan({ text: o }); bt.onclick = () => answer(i); });
		const f = box.createDiv("mp-hw-qz-a"); btn(f, "Soal lain", "shuffle", () => { n++; pick(); }, "ghost", { sm: true });
		function answer(i: number) {
			if (done || !q) return; done = true; const ok = i === q.ans;
			O.querySelectorAll(".mp-hw-qz-op").forEach((x, j) => { x.toggleClass("is-ok", j === q!.ans); x.toggleClass("is-no", j === i && !ok); (x as HTMLButtonElement).disabled = true; });
			const w = box.createDiv({ cls: "mp-hw-qz-why " + (ok ? "is-ok" : "is-no"), attr: { role: "status" } }); icon(w, ok ? "circle-check" : "circle-x", 18); const t = w.createDiv(); t.createDiv({ cls: "b", text: ok ? "Benar" : `Jawaban: ${q.opts[q.ans]}` }); t.createDiv({ text: q.why });
			btn(f, "Buka materi", "buku", () => openDisease(hub, d!.id), "soft", { sm: true });
		}
	}
	box.createDiv({ cls: "mp-k-hint", text: "Soal latihan disusun otomatis dari database penyakit MedPro." }); pick();
}

// ================================================================ 13 hitung mundur ujian (dari agenda pengguna)
export function wExam(h: HTMLElement, { hub }: Ctx) {
	const p = hub.plugin, L = exams(p, (med(p) as unknown as { dzLearned?: string[] }).dzLearned ?? [], DISEASES, (f, to) => focusMinBetween(pomo(p), f, to));
	const b = pane(h, { title: "Hitung mundur ujian", icon: "toga", right: (r) => ib(r, "plus", "Tambah ujian di agenda", () => hub.navigate("magenda"), { cls: "is-sm" }) });
	if (!L.length) { empty(b, "kalender", "Belum ada ujian di agenda", "Tambahkan UKMPPD, OSCE, ujian stase, atau presentasi — tanggalnya dari Anda.", { label: "Tambah di agenda", icon: "plus", on: () => hub.navigate("magenda") }); return; }
	const e = L[0], c = b.createDiv("mp-hw-exam"); const big = c.createDiv("mp-hw-exam-d"); big.createDiv({ cls: "n", text: String(e.days) }); big.createDiv({ cls: "l", text: e.days === 1 ? "hari lagi" : "hari lagi" });
	const tx = c.createDiv("mp-hw-exam-t"); tx.createDiv({ cls: "t", text: e.ev.title }); tx.createDiv({ cls: "s", text: new Date(e.date + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) });
	if (e.total) { const pr = tx.createDiv({ cls: "mp-hw-exam-p", attr: { role: "progressbar", "aria-valuenow": String(Math.round(e.pct * 100)), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": "Persiapan materi" } }); pr.createDiv().style.width = `${Math.round(e.pct * 100)}%`; tx.createDiv({ cls: "s", text: `Persiapan: ${e.learned}/${e.total} topik · ${nf(Math.round(e.hours))} jam fokus${e.target ? ` · target ${nf(e.target)} topik/hari` : ""}` }); }
	if (L.length > 1) { const o = b.createDiv("mp-hw-exam-o"); for (const x of L.slice(1, 4)) { const r = o.createDiv("mp-hw-exam-i"); r.createSpan({ cls: "n", text: `${x.days} hr` }); r.createSpan({ text: x.ev.title }); } }
	btn(b, "Buat rencana belajar", "toga", () => hub.navigate("magenda"), "soft", { sm: true });
}

// ================================================================ 20 tantangan EKG (sinyal sintetis, diberi label)
export function wEcg(h: HTMLElement, { hub }: Ctx) {
	const pool = RHYTHMS.filter((r) => !r.noBeats || true); let n = 0, rh = pool[(dayNumber() * 13) % pool.length], done = false, anim = false, af = 0, x0 = 0;
	const b = pane(h, { title: "Tantangan EKG", icon: "ekg", right: (r) => ib(r, "arrow-up-right", "Modul EKG", () => hub.navigate("medekg"), { cls: "is-sm" }) });
	const mon = b.createDiv("mp-hw-ecg"); const cv = mon.createEl("canvas", { attr: { role: "img", "aria-label": "Strip EKG lead II, sinyal simulasi" } }); mon.createDiv({ cls: "mp-hw-ecg-tag", text: "Lead II · simulasi" });
	const ctl = mon.createDiv("mp-hw-ecg-c"); const play = ib(ctl, "play", "Putar monitor", () => { anim = !anim; play.empty(); icon(play, anim ? "pause" : "play", 16); loop(); }, { cls: "is-sm" });
	const O = b.createDiv({ cls: "mp-hw-ecg-o", attr: { role: "radiogroup", "aria-label": "Tebak irama" } }), why = b.createDiv("mp-hw-ecg-w"); const F = b.createDiv("mp-hw-ecg-f");
	let sm: number[] = [];
	const draw = () => {
		const w = Math.max(200, mon.clientWidth), hh = 110, dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = w * dpr; cv.height = hh * dpr; cv.style.width = w + "px"; cv.style.height = hh + "px";
		const g = cv.getContext("2d"); if (!g) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#0b1a2e"; g.fillRect(0, 0, w, hh);
		g.strokeStyle = "rgba(45,212,191,.12)"; g.lineWidth = 1; for (let x = 0; x < w; x += 10) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, hh); g.stroke(); } for (let y = 0; y < hh; y += 10) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke(); }
		g.strokeStyle = "rgba(45,212,191,.25)"; for (let x = 0; x < w; x += 50) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, hh); g.stroke(); }
		const pps = 50; // 25 mm/s → 50 px/s (kotak besar 0,2 s = 10 px kecil)
		g.strokeStyle = "#5eead4"; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); const fs = 200;
		for (let x = 0; x < w; x++) { const i = Math.floor(((x + x0) / pps) * fs) % sm.length; const v = sm[i] ?? 0; const y = hh * 0.62 - v * 34; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
		g.stroke();
	};
	const loop = () => { cancelAnimationFrame(af); if (!anim || !cv.isConnected || reduced()) { draw(); return; } const step = () => { if (!cv.isConnected || !anim) return; if (mon.closest(".mp-hw-w")?.hasClass("is-vis") !== false) { x0 += 1.6; draw(); } af = requestAnimationFrame(step); }; af = requestAnimationFrame(step); };
	function pick() {
		done = false; sm = ekgSamples(rh.id, 12, 200); x0 = 0; draw(); O.empty(); why.empty(); F.empty();
		const r = rng(dayNumber() * 31 + n), opts = [rh, ...pool.filter((x) => x.id !== rh.id).sort(() => r() - 0.5).slice(0, 3)].sort(() => r() - 0.5);
		for (const o of opts) { const bt = O.createEl("button", { cls: "mp-hw-ecg-op", text: o.name, attr: { type: "button" } }); bt.onclick = () => { if (done) return; done = true; O.querySelectorAll("button").forEach((x) => { x.toggleClass("is-ok", x.textContent === rh.name); x.toggleClass("is-no", x === bt && o.id !== rh.id); (x as HTMLButtonElement).disabled = true; }); why.createDiv({ cls: "b", text: o.id === rh.id ? "Tepat: " + rh.name : "Jawaban: " + rh.name }); const ul = why.createEl("ul"); for (const c of rh.crit.slice(0, 3)) ul.createEl("li", { text: c }); }; }
		btn(F, "Irama lain", "shuffle", () => { n++; rh = pool[Math.floor(rng(dayNumber() + n * 97)() * pool.length)]; pick(); }, "ghost", { sm: true });
	}
	b.createDiv({ cls: "mp-k-hint", text: "Sinyal sintetis untuk latihan pola, bukan rekaman pasien." });
	const ro = new ResizeObserver(() => { if (!cv.isConnected) { ro.disconnect(); cancelAnimationFrame(af); return; } draw(); }); ro.observe(mon);
	pick();
}

/* ================================================================ 30 · Pixel Clinic Live (mini) */
/** Adegan piksel kecil (SVG statis + satu animasi CSS langkah perawat yang hanya jalan saat widget terlihat) dan progres dari simpanan gim yang sama. */
export function wPixel(b: HTMLElement, c: Ctx) {
	const h = c.hub, p = h.plugin; const { S, total, D, sysName, random } = pclHomeData(h);
	const P = pane(b, { title: "Pixel Clinic", icon: "gamepad-2" });
	const box = P.createDiv("mp-hw-pix");
	const sc = box.createDiv({ cls: "mp-hw-pix-sc", attr: { "aria-hidden": "true" } });
	// 24×14 piksel: lantai, dinding, jendela, ranjang pasien, meja, perawat (sprite 2 frame)
	const px = (x: number, y: number, w: number, hh: number, f: string) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${f}"/>`;
	let svg = `<svg viewBox="0 0 48 28" shape-rendering="crispEdges" width="100%" height="100%" preserveAspectRatio="xMidYMax meet">`;
	svg += px(0, 0, 48, 18, "#dbeafe") + px(0, 18, 48, 10, "#c7d2fe") + px(0, 17, 48, 1, "#94a3b8");
	for (let i = 0; i < 48; i += 4) svg += px(i, 18 + ((i / 4) % 2), 2, 1, "#a5b4fc");
	svg += px(4, 4, 8, 6, "#0ea5e9") + px(4, 4, 8, 1, "#0369a1") + px(7, 4, 1, 6, "#e0f2fe") + px(4, 7, 8, 1, "#e0f2fe");
	svg += px(19, 3, 7, 7, "#fff") + px(21, 4, 3, 5, "#e11d48") + px(20, 5, 5, 3, "#e11d48");
	svg += px(30, 13, 14, 4, "#f8fafc") + px(30, 12, 4, 2, "#fff") + px(30, 17, 1, 3, "#64748b") + px(43, 17, 1, 3, "#64748b") + px(34, 12, 9, 2, "#60a5fa") + px(31, 11, 3, 2, "#fcd34d");
	svg += px(36, 5, 1, 7, "#94a3b8") + px(34, 4, 5, 3, "#e2e8f0") + px(35, 7, 3, 1, "#22c55e");
	svg += px(4, 14, 9, 4, "#a16207") + px(5, 12, 3, 2, "#e2e8f0") + px(9, 12, 3, 2, "#fef3c7");
	svg += `<g class="mp-hw-pix-n">` + px(0, 0, 4, 2, "#fde68a") + px(0, 2, 4, 3, "#fcd9b6") + px(1, 3, 1, 1, "#1e293b") + px(-1, 5, 6, 5, "#14b8a6") + px(1, 6, 2, 1, "#fff") + `<g class="f1">${px(0, 10, 1, 3, "#0f766e") + px(3, 10, 1, 3, "#0f766e")}</g><g class="f2">${px(1, 10, 1, 3, "#0f766e") + px(2, 10, 1, 2, "#0f766e")}</g></g>`;
	svg += `</svg>`;
	sc.innerHTML = svg; // SVG statis buatan sendiri, tanpa masukan pengguna
	const lv = sc.createDiv({ cls: "mp-hw-pix-lv", text: S ? `Lv ${S.level}` : "Baru" });
	void lv;
	const tx = box.createDiv("mp-hw-pix-tx");
	tx.createDiv({ cls: "t", text: S ? `${S.tier} · hari ke-${S.day}` : "Simulasi rumah sakit piksel" });
	tx.createDiv({ cls: "s", text: S ? `${S.cases} kasus ditangani · ${S.seen}/${S.total} penyakit dikuasai` : `${total} kasus SKDI 4A/3A/3B, terhubung ke materi MedPro.` });
	const bar = tx.createDiv("mp-hw-pix-bar"); bar.createDiv().style.width = `${S ? Math.round((S.seen / Math.max(1, S.total)) * 100) : 0}%`;
	const dl = tx.createDiv({ cls: "mp-hw-pix-d" + (D.done ? " is-done" : "") }); icon(dl, D.done ? "circle-check" : "target", 14);
	dl.createSpan({ text: D.done ? `Pasien harian selesai · nilai ${D.score}${D.streak > 1 ? ` · ${D.streak} hari beruntun` : ""}` : `Pasien harian: ${sysName(D.sys)} · SKDI ${D.lv} · +${D.bonus} XP` });
	const a = box.createDiv("mp-hw-pix-a");
	btn(a, S ? "Lanjutkan" : "Mulai main", "play", () => void openPixelClinic(p), "primary", { sm: true });
	if (!D.done) btn(a, "Pasien harian", "target", () => void openPixelClinic(p, D.mp), "soft", { sm: true });
	else btn(a, "Kasus acak", "shuffle", () => void openPixelClinic(p, random()), "soft", { sm: true });
	ib(a, "maximize-2", "Layar penuh", () => void openPixelClinic(p, undefined, { full: true }));
}

void dsToast; void seg; void ring; void mmss; void modColor; void PAGES;
