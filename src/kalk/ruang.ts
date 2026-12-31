/**
 * MedPro — "Semua kalkulator": katalog + isian + hasil (mesin 7.x) dengan kartu, isian, segmen, dan ubin hasil asli 5.13.
 * Hasil hanya tampil bila isian wajib lengkap dan masuk akal; nilai di luar rentang lazim ditandai, bukan diam-diam dihitung.
 * Nilai isian hidup selama sesi (tidak disimpan) supaya angka satu pasien tidak terbawa ke pasien lain.
 */
import { setIcon } from "obsidian";
import { setCairanCond } from "../f-cairan";
import { setKalkTab } from "../f-kalk";
import type { HubView } from "../hub-view";
import { card, note, result, store } from "../kit";
import { cppt, cpptPrefill, cpptPrefillFor } from "../med-cppt";
import { ageMonths } from "../med-engine";
import { copyText } from "../medis";
import { modColor, modIcon } from "../shell/modul";
import { pageState } from "../shell/state";
import { tanganiSisip } from "../padu/sisip";
import { ctxPop, PT, ptShort } from "../smart";
import { dsConfirm, dsToast } from "../ui/ds";
import { lineName } from "../ui/ikon";
import { btn, ib, status, type Tone } from "../ui/kit8";
import { KALK, kalkById, KCAT, type KDef, type KIn, type KRes } from "./def";
import { riwayat, umum } from "../ct/simpan";
import { waktuPendek } from "../ct/grafik";

const KL = { open: "" };
interface KS { fav: string[]; rec: string[]; unit: Record<string, string> }
const ks = (hub: HubView) => store<KS>(hub, "kalk8", () => ({ fav: ["ginjal", "imt", "tetes", "gcs"], rec: [], unit: {} }));
const VAL = new Map<string, Record<string, string>>(); let PKEY = "";
pageState("medtools", { get: () => ({ open: KL.open }), set: (s) => Object.assign(KL, { open: "" }, (s as object) ?? {}), title: () => (KL.open ? kalkById(KL.open)?.t : undefined) });

/** Buka satu kalkulator (dipakai beranda, pencarian, halaman penyakit, dan Bagian klinis). Tanpa id: daftar. */
export function openKalk(hub: HubView, id = "") {
	const k = kalkById(id); if (k?.page) { hub.navigate(k.page); return; }
	if (hub.page === "medtools") hub.pushHist();
	// rencana cairan & obat drip sudah punya tab sendiri di halaman 5.13
	if (k?.ui) { if (k.id.startsWith("c-")) { setKalkTab(hub, "cairan"); setCairanCond(hub, k.id.slice(2)); } else { setKalkTab(hub, "drip"); store<Record<string, string>>(hub, "infusTab", () => ({})).tab = k.id.slice(2); } KL.open = ""; }
	else { setKalkTab(hub, "semua"); KL.open = k?.id ?? ""; if (k) { const s = ks(hub); s.rec = [k.id, ...s.rec.filter((x) => x !== k.id)].slice(0, 8); } }
	hub.plugin.requestSave(); hub.scrollTopNext = true; if (hub.page === "medtools") hub.renderPage(); else hub.navigate("medtools");
}
/** Isi tab "Semua kalkulator". */
export function renderSemua(hub: HubView, el: HTMLElement) {
	const s = ks(hub), narrow = hub.contentEl.hasClass("mp-narrow"), pk = PT(hub).setAt ? `${PT(hub).pid ?? ""}|${PT(hub).setAt}` : ""; if (pk !== PKEY) { PKEY = pk; VAL.clear(); }
	const k = kalkById(KL.open); if (k && !k.ui) { const m = el.createDiv("mp-klk"); const a = headK(hub, m, k); if (k.score) score(hub, m, k, a, narrow); else calc(hub, m, k, a, narrow); foot(m, k); return; }
	// katalog
	const item = (h: HTMLElement, x: KDef) => {
		const r = h.createDiv("mp-klk-i"), b = r.createEl("button", { cls: "mp-klk-o", attr: { type: "button" } }); if (x.page) r.style.setProperty("--c", modColor(x.page));
		setIcon(b.createSpan({ cls: "mp-klk-ic", attr: { "aria-hidden": "true" } }), x.page ? modIcon(x.page) : lineName(x.ic)); const t = b.createSpan("mp-klk-t"); t.createSpan({ cls: "mp-klk-n", text: x.t }); t.createSpan({ cls: "mp-klk-s", text: x.s }); if (x.page) setIcon(b.createSpan("mp-klk-go"), "arrow-up-right");
		b.onclick = () => openKalk(hub, x.id); if (!x.page && !x.ui) ib(r, "star", s.fav.includes(x.id) ? "Hapus dari favorit" : "Tambahkan ke favorit", () => { fav(hub, x.id); hub.renderPage(); }, { on: s.fav.includes(x.id), cls: "is-star" });
	};
	const pick = (ids: string[]) => ids.map(kalkById).filter((x): x is KDef => !!x), grp = (t: string, ic: string, L: KDef[]) => { if (!L.length) return; const g = card(el, { title: t, icon: ic, right: (h) => h.createSpan({ cls: "mp-k-muted", text: String(L.length) }) }).createDiv("mp-klk-g"); for (const x of L) item(g, x); };
	grp("Favorit", "star", pick(s.fav)); grp("Terakhir dipakai", "history", pick(s.rec.filter((x) => !s.fav.includes(x))).slice(0, 6));
	for (const [id, t, ic] of KCAT) grp(t, lineName(ic), KALK.filter((x) => x.cat === id));
	riwayatKalk(hub, el);
}
/** Hasil yang pernah disalin/disimpan pengguna (tanpa nama pasien), terlipat di akhir daftar. */
function riwayatKalk(hub: HubView, el: HTMLElement) {
	const u = umum(hub), L = u.riw.filter((r) => r.kalk); if (!L.length) return;
	const d = el.createEl("details", { cls: "mp-md-det mp-klk-rw" }); d.createEl("summary", { text: `Riwayat hasil (${L.length})` });
	for (const r of L.slice(0, 15)) { const w = d.createDiv("r"), t = w.createDiv("t"); t.createDiv({ cls: "n", text: r.judul }); t.createDiv({ cls: "v", text: r.teks }); t.createDiv({ cls: "s", text: waktuPendek(r.t) }); const a = w.createDiv("a"); ib(a, "copy", "Salin lagi", () => void copyText(r.teks, "Hasil disalin")); ib(a, "arrow-up-right", `Buka ${r.judul}`, () => openKalk(hub, r.kalk)); ib(a, "trash-2", "Hapus dari riwayat", () => { u.riw = u.riw.filter((x) => x.id !== r.id); hub.plugin.requestSave(); d.remove(); riwayatKalk(hub, el); el.querySelector<HTMLDetailsElement>(".mp-klk-rw")?.setAttribute("open", ""); }); }
	const x = d.createDiv("k"); btn(x, "Kosongkan riwayat kalkulator", "trash-2", async () => { if (!(await dsConfirm(hub.contentEl, { title: "Kosongkan riwayat kalkulator?", message: `${L.length} hasil akan dihapus. Catatan yang sudah masuk CPPT tidak terpengaruh.`, confirm: "Hapus", danger: true }))) return; u.riw = u.riw.filter((r) => !r.kalk); hub.plugin.requestSave(); d.remove(); }, "ghost", { sm: true });
}
function fav(hub: HubView, id: string) { const s = ks(hub); s.fav = s.fav.includes(id) ? s.fav.filter((x) => x !== id) : [...s.fav, id]; hub.plugin.requestSave(); }

// ---------------------------------------------------------------- kepala & kaki
function headK(hub: HubView, m: HTMLElement, k: KDef): HTMLElement {
	const h = m.createDiv("mp-klk-h"), bk = h.createEl("button", { cls: "mp-ds-btn is-ghost is-sm", attr: { type: "button" } }); setIcon(bk.createSpan("mp-ds-btn-ic"), "arrow-left"); bk.createSpan({ text: "Semua kalkulator" }); bk.onclick = () => openKalk(hub);
	const t = h.createDiv("mp-klk-ht"); setIcon(t.createDiv("mp-klk-hic"), lineName(k.ic)); const x = t.createDiv("mp-grow"); x.createDiv({ cls: "mp-klk-hn", text: k.t, attr: { "data-title": k.t, role: "heading", "aria-level": "2" } }); x.createDiv({ cls: "mp-k-muted", text: k.s });
	const a = t.createDiv("mp-klk-a"); ib(a, "star", "Favorit", () => { fav(hub, k.id); hub.renderPage(); }, { on: ks(hub).fav.includes(k.id), cls: "is-star" }); return a;
}
function foot(m: HTMLElement, k: KDef) {
	if (!k.f && !k.ref && !k.note) return; const d = card(m, { title: "Rumus dan rujukan", icon: "sigma" }); if (k.f) for (const x of k.f) d.createDiv({ cls: "mp-klk-f", text: x }); if (k.note) note(d, k.note, "blue"); if (k.ref) d.createDiv({ cls: "mp-k-muted", text: `Rujukan: ${k.ref}` });
}
const actions = (hub: HubView, a: HTMLElement, k: KDef, txt: () => string) => {
	const catat = (t: string) => riwayat(hub, { alat: "medtools", judul: k.t, teks: t, kalk: k.id, d: { ...VAL.get(k.id) }, ...(PT(hub).pid ? { pid: PT(hub).pid } : {}) }); // hanya saat pengguna menyalin/menyimpan, tidak pernah otomatis
	const need = (f: (t: string) => void) => () => { const t = txt(); if (!t) { dsToast(hub.contentEl, "Hasil belum ada; lengkapi isiannya dulu", { kind: "warning" }); return; } f(t); };
	ib(a, "copy", "Salin hasil", need((t) => { catat(t); void copyText(t, "Hasil disalin"); })); ib(a, "clipboard-plus", "Simpan ke CPPT pasien", need(async (t) => { if (tanganiSisip(hub, t, "o")) return; const p = PT(hub), c = p.pid ? cppt(hub).patients.find((x) => x.id === p.pid) : undefined; if (!(await dsConfirm(hub.contentEl, { title: c ? `Simpan ke CPPT ${c.name}?` : "Simpan ke CPPT?", message: `${t}\n\n${c ? `${[c.room && `Ruang ${c.room}`, c.age].filter(Boolean).join(", ")}. Hasil masuk ke bagian Objektif catatan baru dan masih bisa diperiksa sebelum disimpan.` : "Belum ada pasien aktif; pilih pasiennya di langkah berikutnya."}`, confirm: c ? "Masukkan ke catatan" : "Pilih pasien" }))) return; catat(t); if (c) cpptPrefillFor(hub, c.id, { o: t }); else cpptPrefill(hub, { o: t }); }));
	ib(a, "eraser", "Kosongkan isian", () => { VAL.delete(k.id); const p = VAL.get("@"); if (p) VAL.set("@", {}); NOPT.add(k.id); hub.renderPage(); });
};
const NOPT = new Set<string>();

// ---------------------------------------------------------------- hasil: angka besar, skala, rincian
const T5 = (t?: Tone) => (t || "") as "" | "red" | "amber" | "green" | "blue" | "violet";
function showRes(h: HTMLElement, R: KRes) {
	result(h, { label: R.main.l, value: R.main.v, unit: R.main.u, sub: R.main.s, tone: T5(R.main.tone) || "blue", big: true });
	if (R.scale) { const s = R.scale, w = h.createDiv({ cls: "mp-klk-sc", attr: { role: "img", "aria-label": `Posisi pada skala: ${s.b.find((x) => s.v < x[0])?.[1] ?? s.b[s.b.length - 1][1]}` } }), P = (n: number) => Math.max(0, Math.min(100, ((n - s.min) / (s.max - s.min)) * 100)), tr = w.createDiv("tr"); let a = s.min; for (const [to, l, t] of s.b) { const g = tr.createDiv("g" + (t ? " is-" + t : "") + (s.v >= a && (s.v < to || to === s.max) ? " is-on" : "")); g.style.width = `${P(to) - P(a)}%`; g.createSpan({ text: l }); a = to; } w.createDiv("mk").style.left = `${P(s.v)}%`; const ax = w.createDiv("ax"); for (const [to] of s.b.slice(0, -1)) { const x = ax.createSpan({ text: String(to).replace(".", ",") }); x.style.left = `${P(to)}%`; } }
	if (R.rows?.length) { const g = h.createDiv("mp-k-grid"); g.style.setProperty("--min", "170px"); for (const r of R.rows) result(g, { label: r.l, value: r.v, unit: r.u, sub: r.s, tone: T5(r.tone) }); }
	for (const [t, x] of R.say ?? []) note(h, x, T5(t)); if (R.calc) { const c = h.createDiv("mp-klk-c"); c.createSpan({ text: "Perhitungan" }); c.createEl("code", { text: R.calc }); }
}
const dock = (m: HTMLElement) => { const d = m.createDiv("mp-klk-dock"); d.onclick = () => m.querySelector(".mp-klk-out")?.scrollIntoView({ behavior: "smooth", block: "start" }); return (l: string, v: string, u: string, t: Tone, s: string) => { d.empty(); d.className = "mp-klk-dock" + (t ? " is-" + t : ""); d.createSpan({ cls: "l", text: l }); if (v) { const x = d.createSpan("v"); x.createSpan({ cls: "n", text: v }); x.createSpan({ text: ` ${u}` }); } if (s) d.createSpan({ cls: "s", text: s }); }; };

// ---------------------------------------------------------------- kalkulator angka
const nOf = (s: string) => { const n = parseFloat(String(s ?? "").trim().replace(/\s/g, "").replace(",", ".")); return isFinite(n) ? n : NaN; }, fmt = (n: number) => String(Math.round(n * 1e4) / 1e4).replace(".", ",");
function fromPt(hub: HubView, k: KDef, V: Record<string, string>, unit: (i: KIn) => string): boolean { const p = PT(hub); if (!p.setAt || NOPT.has(k.id)) return false; const M: Record<string, number | string> = { w: p.wAuto ? 0 : p.w, h: p.h, sex: p.sex, scr: p.scr, c: p.scr, age: p.usiaKosong ? 0 : ageMonths(p) / 12 }; let any = false; for (const i of k.ins ?? []) { const x = M[i.k]; if (V[i.k] || !x || (i.k === "c" && k.id !== "meld")) continue; const f = i.alt?.find((a) => a[0] === unit(i))?.[1] ?? 1; V[i.k] = typeof x === "number" ? fmt(x / f) : x; any = true; } return any; }
function calc(hub: HubView, m: HTMLElement, k: KDef, a: HTMLElement, narrow: boolean) {
	const s = ks(hub), V = VAL.get(k.id) ?? {}, ins = k.ins!; VAL.set(k.id, V); const uk = (i: KIn) => `${k.id}.${i.k}`, unit = (i: KIn) => { const u = s.unit[uk(i)]; return u && i.alt?.some((x) => x[0] === u) ? u : i.u ?? ""; }, fac = (i: KIn) => i.alt?.find((x) => x[0] === unit(i))?.[1] ?? 1; for (const i of ins) if (i.d !== undefined) V[i.k] ??= i.d; const ptOn = fromPt(hub, k, V, unit);
	const g = m.createDiv("mp-klk-2"), f = card(g, { title: "Isian", icon: "pencil-line" }).createEl("form", { cls: "mp-klk-fm", attr: { autocomplete: "off" } }), o = card(g, { title: "Hasil", icon: "gauge", cls: "mp-klk-rc" }).createDiv({ cls: "mp-klk-out", attr: { "aria-live": "polite" } }); f.onsubmit = (e) => e.preventDefault(); if (ptOn) { const p = f.createDiv("mp-klk-pt"); status(p, "blue", `Diisi dari pasien aktif: ${ptShort(PT(hub))}`); btn(p, "Ganti", "", () => ctxPop(hub), "ghost", { sm: true }); } const put = narrow ? dock(m) : null; let out = "";
	const W = new Map<string, HTMLElement>(); ins.forEach((i) => {
		const r = f.createDiv("mp-k-field" + (i.t === "opt" ? " mp-k-segf" : "")), id = `mp-klk-${k.id}-${i.k}`; r.createEl("label", { cls: "mp-k-label", text: i.l, attr: i.t === "opt" ? {} : { for: id } }); if (i.need === false) r.querySelector("label")!.createSpan({ cls: "mp-klk-op", text: " opsional" }); const c = r;
		if (i.t === "opt") { const gp = c.createDiv({ cls: "mp-k-seg", attr: { role: "radiogroup", "aria-label": i.l } }); const set = () => gp.querySelectorAll("button").forEach((b, n) => { const on = i.o![n][0] === V[i.k]; b.toggleClass("is-on", on); b.setAttr("aria-checked", String(on)); }); for (const [v, l] of i.o!) gp.createEl("button", { cls: "mp-k-seg-b", text: l, attr: { type: "button", role: "radio" } }).onclick = () => { V[i.k] = v; set(); upd(); }; set(); }
		else if (i.t === "sel") { const x = c.createDiv("mp-k-inbox").createEl("select", { cls: "mp-k-in mp-k-sel", attr: { id } }); for (const [v, l] of i.o!) x.createEl("option", { value: v, text: l }); x.value = V[i.k]; x.onchange = () => { V[i.k] = x.value; upd(); }; }
		else { const b = c.createDiv("mp-k-inbox"), x = b.createEl("input", { cls: "mp-k-in", type: i.t === "date" ? "date" : "text", attr: { id, "data-nosave": "1", ...(i.t === "date" ? {} : { inputmode: "decimal" }) } }); x.value = V[i.k] ?? ""; x.oninput = () => { V[i.k] = x.value; upd(); }; x.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); const F = Array.from(f.querySelectorAll<HTMLElement>("input, select")); F[F.indexOf(x) + 1]?.focus(); } }; if (i.alt) { const q = b.createEl("select", { cls: "mp-klk-un", attr: { "aria-label": `Satuan ${i.l}` } }); for (const l of [i.u!, ...i.alt.map((y) => y[0])]) q.createEl("option", { value: l, text: l }); q.value = unit(i); q.onchange = () => { const n = nOf(V[i.k]), old = fac(i); s.unit[uk(i)] = q.value; hub.plugin.requestSave(); if (isFinite(n)) { V[i.k] = fmt((n * old) / fac(i)); x.value = V[i.k]; } upd(); }; } else if (i.u) b.createSpan({ cls: "mp-k-unit", text: i.u }); }
		const w = r.createDiv({ cls: "mp-klk-w", attr: { id: id + "-w" } }); if (i.hint) w.createDiv({ cls: "mp-k-hint", text: i.hint }); W.set(i.k, w);
	});
	const upd = () => {
		o.empty(); out = ""; const N: Record<string, number> = {}, miss: string[] = [], bad: string[] = []; for (const i of ins) { const raw = V[i.k] ?? "", w = W.get(i.k)!; w.querySelector(".e")?.remove(); if (i.t && i.t !== "num") { if (!raw && i.need !== false) miss.push(i.l); continue; } const n = nOf(raw) * fac(i); N[i.k] = n; if (!raw.trim()) { if (i.need !== false) miss.push(i.l); continue; } const e = !isFinite(n) ? "Isi dengan angka" : n < 0 || (n === 0 && (i.lo ?? 0) > 0) ? "Harus lebih dari 0" : ""; if (e) { status(w.createDiv("e"), "red", e); bad.push(i.l); } else if ((i.lo !== undefined && n < i.lo) || (i.hi !== undefined && n > i.hi)) status(w.createDiv("e"), "amber", `Di luar rentang lazim (${fmt(i.lo! / fac(i))}–${fmt(i.hi! / fac(i))} ${unit(i)}); periksa angka dan satuannya`); }
		let R: KRes | string | null = null; if (!miss.length && !bad.length) R = k.run!(N, V); if (typeof R === "string") { if (R[0] === "!") bad.push(R.slice(1)); else miss.push(R); R = null; }
		if (!R) { const e = o.createDiv("mp-klk-no"); e.createDiv({ cls: "d", text: "—" }); if (bad.length) status(e, "red", bad[0].includes(" ") && !ins.some((i) => i.l === bad[0]) ? bad[0] : `Periksa ${bad.join(", ")}`); else { e.createDiv({ text: "Hasil muncul setelah isian lengkap" }); e.createDiv({ cls: "mp-k-muted", text: `Belum diisi: ${miss.join(", ")}` }); } put?.(bad.length ? "Periksa isian" : `Belum lengkap: ${miss[0]}${miss.length > 1 ? ` +${miss.length - 1}` : ""}`, "", "", "", ""); return; }
		showRes(o, R); const r = R; out = `${k.t}: ${r.main.l} ${r.main.v}${r.main.u ? ` ${r.main.u}` : ""}${r.main.s ? ` (${r.main.s})` : ""}${r.rows?.length && r.rows.length < 5 ? `; ${r.rows.map((x) => `${x.l} ${x.v}${x.u ? ` ${x.u}` : ""}`).join("; ")}` : ""}. Data: ${ins.filter((i) => V[i.k]).map((i) => `${i.l} ${i.o ? i.o.find((x) => x[0] === V[i.k])?.[1] ?? V[i.k] : `${V[i.k]}${unit(i) ? ` ${unit(i)}` : ""}`}`).join(", ")}.`; put?.(r.main.l, r.main.v, r.main.u ?? "", r.main.tone ?? "", r.main.s ?? "");
	}; actions(hub, a, k, () => out); upd(); if (!narrow && !ptOn) window.setTimeout(() => f.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true }), 0);
}

// ---------------------------------------------------------------- skor berpoin
function score(hub: HubView, m: HTMLElement, k: KDef, a: HTMLElement, narrow: boolean) {
	const S = k.score!, V = VAL.get(k.id) ?? {}; VAL.set(k.id, V); const g = m.createDiv("mp-klk-2 is-score"), f = card(g, { title: "Butir penilaian", icon: "list-checks" }), o = card(g, { title: "Hasil", icon: "gauge", cls: "mp-klk-rc" }).createDiv({ cls: "mp-klk-out", attr: { "aria-live": "polite" } }), put = narrow ? dock(m) : null, yn = S.items.some((x) => x.yn), bar = f.createDiv("mp-klk-sb"), pr = bar.createSpan("mp-k-muted"); let out = ""; if (yn) btn(bar, "Sisanya tidak ada", "", () => { S.items.forEach((x, i) => { if (x.yn && V[i] === undefined) V[i] = "0"; }); sync(); upd(); }, "ghost", { sm: true });
	const rows = S.items.map((x, i) => { const r = f.createDiv({ cls: "mp-klk-q" + (x.yn ? " is-yn" : ""), attr: { role: "radiogroup", "aria-label": x.l } }); r.createDiv({ cls: "l", text: x.l }); const c = r.createDiv("c"); x.o.forEach(([l, p], j) => { const b = c.createEl("button", { attr: { type: "button", role: "radio" } }); b.createSpan({ text: l }); if (!x.yn || j) b.createSpan({ cls: "p", text: p > 0 ? `+${p.toLocaleString("id-ID")}` : String(p).replace("-", "−") }); b.onclick = () => { if (V[i] === String(j)) delete V[i]; else V[i] = String(j); sync(); upd(); }; }); r.onkeydown = (e) => { const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0; if (!d) return; e.preventDefault(); const B = Array.from(c.children) as HTMLElement[], n = Math.max(0, Math.min(B.length - 1, B.indexOf(document.activeElement as HTMLElement) + d)); B[n].focus(); }; return r; });
	const sync = () => rows.forEach((r, i) => r.querySelectorAll("button").forEach((b, j) => { const on = V[i] === String(j); b.toggleClass("is-on", on); b.setAttr("aria-checked", String(on)); b.tabIndex = on || (V[i] === undefined && !j) ? 0 : -1; }));
	const lo = S.items.reduce((n, x) => n + Math.min(...x.o.map((y) => y[1])), 0), hi = S.items.reduce((n, x) => n + Math.max(...x.o.map((y) => y[1])), 0), half = S.items.some((x) => x.o.some((y) => y[1] % 1)), st = half ? .5 : 1, B: [number, number, string, Tone, string?][] = []; for (let n = lo; n <= hi + 1e-9; n += st) { const [t, c, x] = S.band(n), l = B[B.length - 1]; if (l && l[2] === t) l[1] = n; else B.push([n, n, t, c, x]); }
	const F = (n: number) => n.toLocaleString("id-ID"), upd = () => {
		o.empty(); out = ""; const done = S.items.filter((_, i) => V[i] !== undefined).length, all = done === S.items.length, n = Math.round(S.items.reduce((t, x, i) => t + (V[i] === undefined ? 0 : x.o[+V[i]][1]), 0) * 10) / 10, [txt, tone, act] = S.band(n); pr.setText(`${done} dari ${S.items.length} butir dinilai`); result(o, { label: all ? k.t : done ? "Skor sementara" : k.t, value: done ? F(n) : "—", unit: S.max ? `dari ${S.max}` : `poin (rentang ${F(lo)}–${F(hi)})`, sub: all ? txt : done ? `Interpretasi muncul setelah ${S.items.length - done} butir lagi dinilai` : "Nilai setiap butir untuk melihat hasilnya", tone: all ? T5(tone) || "blue" : "", big: true });
		const t = o.createEl("table", { cls: "mp-klk-band", attr: { "data-no-hl": "1" } }).createEl("tbody"); for (const [x, y, l, c] of B) { const on = all && n >= x && n <= y, r = t.createEl("tr", { cls: on ? "is-on" + (c ? " is-" + c : "") : "" }); r.createEl("th", { text: x === y ? F(x) : `${F(x)}–${F(y)}`, attr: { scope: "row" } }); r.createEl("td", { text: l.replace(/^(≥|≤|<|>)?\s?\d+([–-]\d+)?(\s\((pria|wanita)\)( \/ \d+ \(wanita\))?)?:\s*/, "") }); } if (all && act) { note(o, `Tindak lanjut: ${act}`, T5(tone) || "blue"); }
		if (all) out = `${k.t}${k.id === "gcs" ? ` ${n} (E${S.items[0].o[+V[0]][1]}V${S.items[1].o[+V[1]][1]}M${S.items[2].o[+V[2]][1]})` : `: ${F(n)} poin`}; ${txt}.${k.id === "gcs" ? "" : ` Positif: ${S.items.filter((x, i) => x.o[+V[i]][1]).map((x) => (x.yn ? x.l : `${x.l} ${x.o[+V[S.items.indexOf(x)]][0]}`)).join(", ") || "tidak ada"}.`}`; put?.(all ? k.t : `${done}/${S.items.length} dinilai`, done ? F(n) : "", S.max ? `/${S.max}` : "poin", all ? tone : "", all ? txt : "");
	}; sync(); actions(hub, a, k, () => out); upd();
}
