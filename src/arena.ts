/**
 * MedPro 4.6 — Arena belajar: permainan belajar interaktif untuk Pemeriksaan fisik, Obat, Penyakit & Prosedur.
 * XP, level, target harian, hari beruntun, rekor per mode.
 * Mode: ⚡ Kuis kilat 60 detik · 👆 Benar/salah (geser kartu) · 🧩 Urutkan langkah · 🕵️ Kasus misteri · 🃏 Kartu flash (pengulangan berjarak).
 * Semua soal dibuat otomatis dari database MedPro (obat, penyakit, materi PF, prosedur) — tiap soal bisa langsung membuka materinya.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { isoDay, store } from "./kit";
import { play } from "./sound";
import { DRUGS, Drug } from "./med-data";
import { DISEASES, Disease, LEVELS } from "./med-dis";
import { PFM, PfMat } from "./med-pf-skdi";
import { PROCS, Proc } from "./f-proc-data";
import { regText } from "./med-engine";
import { openDrug } from "./medis";
import { openDisease } from "./medis3";
import { openPfMat } from "./med-pfui";
import { openProc } from "./f-proc";
import { isLearned, toggleLearned } from "./dz-learn";

export type Dom = "obat" | "penyakit" | "pf" | "prosedur";
type Mode = "kilat" | "bs" | "urut" | "kasus" | "kartu" | "latih";
const DOM: Record<Dom, { label: string; color: string; ic: string }> = {
	obat: { label: "Obat", color: "#7c3aed", ic: "💊" },
	penyakit: { label: "Penyakit", color: "#16a34a", ic: "🩺" },
	pf: { label: "Pemeriksaan fisik", color: "#db2777", ic: "🫀" },
	prosedur: { label: "Prosedur", color: "#0d9488", ic: "🧰" },
};
const MODES: Record<Mode, { t: string; ic: string; d: string; doms: Dom[] }> = {
	kilat: { t: "Kuis kilat", ic: "⚡", d: "60 detik, jawab sebanyak mungkin — kombo melipatgandakan XP", doms: ["obat", "penyakit", "pf", "prosedur"] },
	bs: { t: "Benar atau salah", ic: "👆", d: "Geser kartu: kanan = benar, kiri = salah", doms: ["obat", "penyakit", "pf", "prosedur"] },
	urut: { t: "Urutkan langkah", ic: "🧩", d: "Ketuk langkah sesuai urutan yang benar", doms: ["pf", "prosedur"] },
	kasus: { t: "Kasus misteri", ic: "🕵️", d: "Buka petunjuk satu per satu, tebak diagnosisnya secepat mungkin", doms: ["penyakit"] },
	kartu: { t: "Kartu flash", ic: "🃏", d: "Ingat-ungkap dengan pengulangan berjarak (Leitner)", doms: ["obat", "penyakit", "pf", "prosedur"] },
	latih: { t: "Latih materi ini", ic: "🎯", d: "Soal tentang satu materi", doms: [] },
};
const LV_NAME = ["Mahasiswa", "Koas", "Dokter muda", "Internsip", "Dokter umum", "Residen", "Spesialis", "Konsultan", "Guru besar", "Legenda"];
const GAP = [1, 2, 4, 7, 15, 30];

// ------------------------------------------------------------------ penyimpanan & statistik
interface Srs { b: number; due: string }
interface AS { xp: number; days: Record<string, number>; goal: number; best: Record<string, number>; srs: Record<string, Srs>; plays: number }
const st = (hub: HubView) => { const a = store<AS>(hub, "arena", () => ({ xp: 0, days: {}, goal: 60, best: {}, srs: {}, plays: 0 })); a.days ??= {}; a.best ??= {}; a.srs ??= {}; a.goal ||= 60; return a; };
const lvStart = (n: number) => 50 * n * (n - 1); // L1 0 · L2 100 · L3 300 · L4 600 · L5 1000 …
export function levelOf(xp: number) { let n = 1; while (xp >= lvStart(n + 1)) n++; const a = lvStart(n), b = lvStart(n + 1); return { n, name: LV_NAME[Math.min(n, LV_NAME.length) - 1], into: xp - a, need: b - a }; }
const addD = (d: string, k: number) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + k); return isoDay(x); };
export function arenaStreak(hub: HubView): number { const a = st(hub); let d = isoDay(); if (!a.days[d]) d = addD(d, -1); let n = 0; while (a.days[d] > 0 && n < 999) { n++; d = addD(d, -1); } return n; }
function addXp(hub: HubView, n: number): boolean {
	if (n <= 0) return false;
	const a = st(hub); const before = levelOf(a.xp).n;
	a.xp += n; const d = isoDay(); a.days[d] = (a.days[d] ?? 0) + n;
	hub.plugin.requestSave();
	const up = levelOf(a.xp).n > before;
	if (up) { play("levelup"); new Notice(`🎉 Naik level! Sekarang Level ${levelOf(a.xp).n} — ${levelOf(a.xp).name}`, 5000); }
	return up;
}
/** 5.0: XP belajar dari Pixel Clinic (kasus game) ikut dihitung di level, target harian & hari beruntun Arena. */
export function arenaAddXp(hub: HubView, n: number): boolean { return addXp(hub, n); }
export function arenaToday(hub: HubView) { const a = st(hub); return { xp: a.days[isoDay()] ?? 0, goal: a.goal, total: a.xp }; }

// ------------------------------------------------------------------ utilitas
const R = () => Math.random();
const pick = <T,>(a: T[]): T => a[Math.floor(R() * a.length)];
const shuffle = <T,>(a: T[]): T[] => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const nz = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const clip = (s: string, n = 120) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const head = (c: string) => nz(c.split(/—|–|\(|,|\/|:/)[0]);
const firstClause = (s: string) => s.split(/(?<!\d)[.;(]/)[0].trim();
/** Ambil n pengecoh yang berbeda jelas dari jawaban (tidak sama/mengandung satu sama lain). */
function distinct(ans: string, pool: string[], n: number, ban: string[] = []): string[] {
	const t = nz(ans); const seen = new Set([t, ...ban.map(nz)]); const out: string[] = [];
	for (const x of shuffle(pool)) {
		const k = nz(x); if (!k || seen.has(k) || k.includes(t) || t.includes(k) || ban.some((b) => { const bb = nz(b); return bb && (k.includes(bb) || bb.includes(k)); })) continue;
		seen.add(k); out.push(x); if (out.length >= n) break;
	}
	return out;
}
function mask(text: string, names: (string | undefined)[]): string {
	let s = text;
	for (const nm of names) for (const w of (nm ?? "").split(/[\s,()/–—-]+/).filter((w) => w.length >= 5)) s = s.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "▢▢▢");
	return s;
}

// ------------------------------------------------------------------ bentuk soal
interface Q { q: string; sub?: string; opts: string[]; ans: number; why?: string; open?: () => void; tag?: string }
interface TF { s: string; v: boolean; why: string; open?: () => void; tag?: string }
interface Ord { title: string; steps: string[]; open?: () => void }
interface Card { id: string; front: string; fsub?: string; back: [string, string][]; open?: () => void }
interface Kasus { name: string; clues: [string, string][]; opts: string[]; ans: number; why: string; open?: () => void }
const mk = (q: string, ans: string, dist: string[], o: Partial<Q> = {}): Q | null => { if (dist.length < 3) return null; const opts = shuffle([ans, ...dist.slice(0, 3)]); return { q, opts, ans: opts.indexOf(ans), ...o }; };
const tryN = <T,>(f: () => T | null, n = 25): T | null => { for (let i = 0; i < n; i++) { const x = f(); if (x) return x; } return null; };
const lvKeys = () => Object.keys(LEVELS);
const lvTxt = (k: string) => `Tingkat ${k} — ${LEVELS[k]?.short ?? ""}`;

// ---------- Obat
const drugs = () => DRUGS.filter((d) => !d.custom && d.cls && d.name && d.cls.length < 70);
const regOf = (d: Drug) => { const r = d.regs.find((x) => x.who === "dewasa") ?? d.regs[0]; try { return r ? `${r.label}: ${regText(r)} (${r.route})` : ""; } catch { return r?.label ?? ""; } };
function qObat(hub: HubView, fix?: Drug): Q | null {
	const ds = drugs(); const t = R();
	const pk = () => fix ?? pick(ds);
	if (t < 0.45) return tryN(() => { const d = pk(); return mk(`${d.name} termasuk golongan…`, d.cls, distinct(d.cls, ds.filter((x) => head(x.cls) !== head(d.cls)).map((x) => x.cls), 3), { tag: "Golongan", why: `${d.name}: ${d.cls}. Indikasi utama: ${d.ind.slice(0, 2).join("; ")}.`, open: () => openDrug(hub, d.id) }); });
	if (t < 0.85) return tryN(() => { const d = pk(); const wrong = ds.filter((x) => head(x.cls) !== head(d.cls) && !nz(x.cls).includes(head(d.cls)) && !nz(d.cls).includes(head(x.cls))); return mk(`Obat mana yang termasuk ${d.cls}?`, d.name, distinct(d.name, wrong.map((x) => x.name), 3), { tag: "Golongan", why: `${d.name} = ${d.cls}.`, open: () => openDrug(hub, d.id) }); });
	return tryN(() => { const xs = ds.filter((x) => x.antidote); if (xs.length < 4) return null; const d = fix ? (fix.antidote ? fix : null) : pick(xs); if (!d) return null; const a = clip(firstClause(d.antidote!), 70); return mk(`Antidotum / penawar untuk ${d.name}?`, a, distinct(a, xs.filter((x) => x.id !== d.id).map((x) => clip(firstClause(x.antidote!), 70)), 3), { tag: "Antidotum", why: `${d.name}: ${d.antidote}`, open: () => openDrug(hub, d.id) }); });
}
function tfObat(hub: HubView, fix?: Drug): TF | null {
	const ds = drugs();
	return tryN(() => { const d = fix ?? pick(ds); if (R() < 0.5) return { s: `${d.name} termasuk golongan ${d.cls}.`, v: true, why: `Benar — ${d.name} adalah ${d.cls}.`, open: () => openDrug(hub, d.id), tag: "Golongan" };
		const o = pick(ds.filter((x) => head(x.cls) !== head(d.cls))); return { s: `${d.name} termasuk golongan ${o.cls}.`, v: false, why: `Salah — ${d.name} adalah ${d.cls}.`, open: () => openDrug(hub, d.id), tag: "Golongan" }; });
}
function cardObat(hub: HubView, d: Drug): Card {
	const back: [string, string][] = [["Indikasi", d.ind.slice(0, 3).join("; ")], ["Dosis dewasa", regOf(d)], ["Kontraindikasi", d.ci.slice(0, 2).join("; ")], ["Efek samping", d.se.slice(0, 3).join("; ")], ["Kehamilan", d.preg]];
	return { id: `obat:${d.id}`, front: d.name, fsub: d.cls, back: back.filter(([, v]) => v && v.trim()), open: () => openDrug(hub, d.id) };
}

// ---------- Penyakit
/** 4.7: kumpulan soal penyakit bisa dibatasi pada satu bagian klinis. */
let POOL: { id: string; label: string; color: string; ids: Set<string> } | null = null;
const dzs = () => DISEASES.filter((d) => d.def && d.name && (!POOL || POOL.ids.has(d.id)));
const sameSys = (d: Disease) => { const xs = dzs().filter((x) => x.sys === d.sys && x.id !== d.id); return xs.length >= 3 ? xs : dzs().filter((x) => x.id !== d.id); };
function qPenyakit(hub: HubView, fix?: Disease): Q | null {
	const t = R();
	const pk = (xs: Disease[]) => (fix ? (xs.includes(fix) ? fix : null) : pick(xs));
	if (t < 0.25) return tryN(() => { const d = pk(dzs().filter((x) => x.icd)); if (!d) return null; return mk(`Kode ICD-10 untuk ${d.name}?`, d.icd!, distinct(d.icd!, sameSys(d).filter((x) => x.icd).map((x) => x.icd!), 3), { tag: "ICD-10", why: `${d.name}: ${d.icd}.`, open: () => openDisease(hub, d.id) }); });
	if (t < 0.45) return tryN(() => { const d = pk(dzs().filter((x) => LEVELS[x.lvl])); if (!d) return null; const others = lvKeys().filter((k) => k !== d.lvl).map(lvTxt); return mk(`Tingkat kemampuan SKDI untuk ${d.name}?`, lvTxt(d.lvl), shuffle(others).slice(0, 3), { tag: "SKDI", why: `${d.name}: ${LEVELS[d.lvl].label} — ${LEVELS[d.lvl].desc}`, open: () => openDisease(hub, d.id) }); });
	if (t < 0.72) return tryN(() => { const d = pk(dzs()); if (!d) return null; const sub = mask(clip(d.def, 210), [d.name, d.en]); if (sub.length < 40) return null; return mk("Definisi ini menggambarkan penyakit…", d.name, distinct(d.name, sameSys(d).map((x) => x.name), 3), { sub, tag: "Definisi", why: `${d.name}: ${clip(d.def, 220)}`, open: () => openDisease(hub, d.id) }); });
	return tryN(() => { const d = pk(dzs().filter((x) => x.klinis.length >= 2)); if (!d) return null; const sub = mask(d.klinis.slice(0, 3).map((x) => clip(x, 90)).join(" · "), [d.name, d.en]); return mk("Gambaran klinis ini paling khas untuk…", d.name, distinct(d.name, sameSys(d).map((x) => x.name), 3), { sub, tag: "Klinis", why: `${d.name} — klinis khas: ${d.klinis.slice(0, 3).join("; ")}`, open: () => openDisease(hub, d.id) }); });
}
function tfPenyakit(hub: HubView, fix?: Disease): TF | null {
	return tryN(() => {
		const d = fix ?? pick(dzs()); const truth = R() < 0.5;
		if (R() < 0.5 && LEVELS[d.lvl]) { const lv = truth ? d.lvl : pick(lvKeys().filter((k) => k !== d.lvl)); return { s: `${d.name} adalah kompetensi SKDI tingkat ${lv}.`, v: truth, why: `${truth ? "Benar" : "Salah"} — ${d.name}: ${LEVELS[d.lvl].label} (${LEVELS[d.lvl].short}).`, open: () => openDisease(hub, d.id), tag: "SKDI" }; }
		if (!d.icd) return null;
		const o = truth ? d.icd : pick(sameSys(d).filter((x) => x.icd && nz(x.icd) !== nz(d.icd!)))?.icd; if (!o) return null;
		return { s: `Kode ICD-10 untuk ${d.name} adalah ${o}.`, v: truth, why: `${truth ? "Benar" : "Salah"} — kodenya ${d.icd}.`, open: () => openDisease(hub, d.id), tag: "ICD-10" };
	});
}
function kasusOf(hub: HubView): Kasus | null {
	return tryN(() => {
		const d = pick(dzs().filter((x) => x.klinis.length >= 1));
		const nm = [d.name, d.en];
		const two = (a?: string[]) => (a ?? []).slice(0, 2).map((x) => clip(x, 110)).join(" · ");
		const clues: [string, string][] = [["🗣️ Keluhan & riwayat", mask(two(d.klinis), nm)], ["🩺 Pemeriksaan fisik", mask(two(d.pf.length ? d.pf : d.klinis.slice(2)), nm)], ["🧪 Penunjang", mask(two(d.lab?.length ? d.lab : d.dx), nm)], ["📊 Faktor risiko / epidemiologi", mask(two(d.epi.length ? d.epi : d.etio), nm)]];
		const cl = clues.filter(([, v]) => v.trim().length > 10);
		if (cl.length < 3) return null;
		const ddx = d.ddx.map((x) => dzs().find((y) => y.id !== d.id && (nz(y.name) === nz(x) || nz(y.name).startsWith(nz(x).split(" ").slice(0, 2).join(" "))))).filter((y): y is Disease => !!y);
		const dist = distinct(d.name, [...shuffle(ddx).map((x) => x.name)], 3);
		const fill = distinct(d.name, sameSys(d).map((x) => x.name), 3, dist);
		const all = [...dist, ...fill].slice(0, 3);
		if (all.length < 3) return null;
		const opts = shuffle([d.name, ...all]);
		return { name: d.name, clues: cl, opts, ans: opts.indexOf(d.name), why: clip(d.def, 200), open: () => openDisease(hub, d.id) };
	});
}
function cardPenyakit(hub: HubView, d: Disease): Card {
	const back: [string, string][] = [["Definisi", clip(d.def, 220)], ["Klinis khas", d.klinis.slice(0, 3).join("; ")], ["Diagnosis", d.dx.slice(0, 2).join("; ")], ["Terapi", d.farm.slice(0, 3).join("; ")], ["Rujuk bila", (d.rujuk ?? []).slice(0, 1).join("")]];
	return { id: `dz:${d.id}`, front: d.name, fsub: [d.icd, LEVELS[d.lvl] ? `SKDI ${d.lvl}` : ""].filter(Boolean).join(" · "), back: back.filter(([, v]) => v && v.trim()), open: () => openDisease(hub, d.id) };
}

// ---------- Pemeriksaan fisik
const abnAll = () => PFM.flatMap((m) => m.abn.map(([f, mean]) => ({ m, f, mean })));
function qPf(hub: HubView, fix?: PfMat): Q | null {
	const t = R(); const all = abnAll(); const ab = fix ? all.filter((y) => y.m.id === fix.id) : all; if (!ab.length) return null;
	if (t < 0.45) return tryN(() => { const x = pick(ab); return mk(`Temuan: “${x.f}” — interpretasinya?`, clip(x.mean, 110), distinct(x.mean, all.filter((y) => y.m.id !== x.m.id).map((y) => clip(y.mean, 110)), 3), { sub: `Pemeriksaan: ${x.m.name}`, tag: "Interpretasi", why: `${x.f} → ${x.mean}`, open: () => openPfMat(hub, x.m.id) }); });
	if (t < 0.75) return tryN(() => { const x = pick(ab); return mk(`Temuan mana yang mengarah ke: ${clip(x.mean, 100)}?`, x.f, distinct(x.f, all.filter((y) => y.m.id !== x.m.id).map((y) => y.f), 3), { tag: "Temuan", why: `${x.f} → ${x.mean} (${x.m.name})`, open: () => openPfMat(hub, x.m.id) }); });
	return tryN(() => { const m = fix ?? pick(PFM.filter((y) => y.steps.length >= 3)); const s = pick(m.steps.filter(([t0]) => t0.length >= 16)); if (!s) return null; return mk(`Langkah “${s[0]}” adalah bagian dari pemeriksaan…`, m.name, distinct(m.name, PFM.filter((y) => y.g !== m.g).map((y) => y.name), 3), { tag: "Langkah", why: `${m.name}: ${s[0]} — ${clip(s[1], 160)}`, open: () => openPfMat(hub, m.id) }); });
}
function tfPf(hub: HubView, fix?: PfMat): TF | null {
	const all = abnAll(); const ab = fix ? all.filter((y) => y.m.id === fix.id) : all; if (!ab.length) return null;
	return tryN(() => { const x = pick(ab); if (R() < 0.5) return { s: `${x.f} → ${clip(x.mean, 110)}`, v: true, why: `Benar — ${x.mean}.`, open: () => openPfMat(hub, x.m.id), tag: x.m.name };
		const o = pick(all.filter((y) => y.m.g !== x.m.g)); if (nz(o.mean).includes(nz(x.mean)) || nz(x.mean).includes(nz(o.mean))) return null;
		return { s: `${x.f} → ${clip(o.mean, 110)}`, v: false, why: `Salah — ${x.f} mengarah ke: ${x.mean}.`, open: () => openPfMat(hub, x.m.id), tag: x.m.name }; });
}
function ordPf(hub: HubView): Ord | null { const m = pick(PFM.filter((y) => y.steps.length >= 4 && y.steps.length <= 7)); return m ? { title: m.name, steps: m.steps.map(([t0]) => t0), open: () => openPfMat(hub, m.id) } : null; }
function cardPf(hub: HubView, m: PfMat): Card {
	const back: [string, string][] = [["Tujuan", m.goal], ["Langkah kunci", m.steps.slice(0, 6).map(([t0]) => t0).join(" → ")], ["Normal", m.normal.slice(0, 2).join("; ")], ["Temuan penting", m.abn.slice(0, 3).map(([f, mean]) => `${f} → ${firstClause(mean)}`).join("; ")], ["Dokumentasi", m.doc]];
	return { id: `pf:${m.id}`, front: m.name, fsub: "Pemeriksaan fisik", back: back.filter(([, v]) => v && v.trim()), open: () => openPfMat(hub, m.id) };
}

// ---------- Prosedur
const GENERIC = /^(infeksi|perdarahan|nyeri|hematoma|alergi|reaksi alergi|gagal)\b/i;
function qProc(hub: HubView, fix?: Proc): Q | null {
	const t = R();
	const pk = (xs: Proc[]) => (fix ? (xs.includes(fix) ? fix : null) : pick(xs));
	if (t < 0.3) return tryN(() => { const p = pk(PROCS.filter((x) => x.tools.length)); if (!p) return null; const tool = clip(pick(p.tools), 80); return mk(`Alat yang dibutuhkan untuk ${p.name}?`, tool, distinct(tool, PROCS.filter((x) => x.id !== p.id && x.group !== p.group).flatMap((x) => x.tools).map((x) => clip(x, 80)), 3, p.tools), { tag: "Alat", why: `Alat ${p.name}: ${p.tools.slice(0, 6).join(", ")}.`, open: () => openProc(hub, p.id) }); });
	if (t < 0.6) return tryN(() => { const p = pk(PROCS.filter((x) => x.ind.length)); if (!p) return null; const a = clip(pick(p.ind), 100); return mk(`Indikasi ${p.name}?`, a, distinct(a, PROCS.filter((x) => x.group !== p.group).flatMap((x) => x.ind).map((x) => clip(x, 100)), 3, p.ind), { tag: "Indikasi", why: `${p.name} — indikasi: ${p.ind.slice(0, 3).join("; ")}.`, open: () => openProc(hub, p.id) }); });
	if (t < 0.88) return tryN(() => { const p = pk(PROCS.filter((x) => x.comp.length)); if (!p) return null; const cands = p.comp.filter((c) => !GENERIC.test(c)); if (!cands.length) return null; const a = clip(pick(cands), 100); return mk(`Komplikasi yang perlu diwaspadai pada ${p.name}?`, a, distinct(a, PROCS.filter((x) => x.group !== p.group).flatMap((x) => x.comp).filter((c) => !GENERIC.test(c)).map((x) => clip(x, 100)), 3, p.comp), { tag: "Komplikasi", why: `${p.name} — komplikasi: ${p.comp.slice(0, 4).join("; ")}.`, open: () => openProc(hub, p.id) }); });
	return tryN(() => { const p = fix ?? pick(PROCS); const lv = [...new Set(["1", "2", "3A", "3B", "4A", ...PROCS.map((x) => x.skdi)])]; return mk(`Tingkat kemampuan SKDI untuk ${p.name}?`, `SKDI ${p.skdi}`, shuffle(lv.filter((x) => x !== p.skdi)).slice(0, 3).map((x) => `SKDI ${x}`), { tag: "SKDI", why: `${p.name}: SKDI ${p.skdi}.`, open: () => openProc(hub, p.id) }); });
}
function tfProc(hub: HubView, fix?: Proc): TF | null {
	return tryN(() => { const p = fix ? (fix.ci.length ? fix : null) : pick(PROCS.filter((x) => x.ci.length)); if (!p) return null; const c = pick(p.ci);
		if (R() < 0.5) return { s: `Kontraindikasi ${p.name}: ${clip(c, 110)}`, v: true, why: `Benar — kontraindikasi ${p.name}: ${p.ci.slice(0, 3).join("; ")}.`, open: () => openProc(hub, p.id), tag: "Kontraindikasi" };
		const o = distinct(c, PROCS.filter((x) => x.group !== p.group).flatMap((x) => x.ci), 1, p.ci)[0]; if (!o) return null;
		return { s: `Kontraindikasi ${p.name}: ${clip(o, 110)}`, v: false, why: `Salah — kontraindikasi ${p.name}: ${p.ci.slice(0, 3).join("; ")}.`, open: () => openProc(hub, p.id), tag: "Kontraindikasi" }; });
}
function ordProc(hub: HubView): Ord | null {
	const p = pick(PROCS.filter((x) => x.steps.length >= 4)); if (!p) return null;
	const n = Math.min(6, p.steps.length); const s0 = Math.floor(R() * (p.steps.length - n + 1));
	return { title: p.name + (p.steps.length > n ? ` (langkah ${s0 + 1}–${s0 + n})` : ""), steps: p.steps.slice(s0, s0 + n).map((x) => clip(x.t, 120)), open: () => openProc(hub, p.id) };
}
function cardProc(hub: HubView, p: Proc): Card {
	const back: [string, string][] = [["Indikasi", p.ind.slice(0, 3).join("; ")], ["Alat", p.tools.slice(0, 6).join(", ")], ["Langkah kunci", p.steps.slice(0, 5).map((x) => firstClause(x.t)).join(" → ")], ["Komplikasi", p.comp.slice(0, 3).join("; ")]];
	return { id: `proc:${p.id}`, front: p.name, fsub: p.sub, back: back.filter(([, v]) => v && v.trim()), open: () => openProc(hub, p.id) };
}

// ---------- pemilih penyedia
/** Tiap panggilan memilih jenis soal acak; ulangi bila satu jenis kebetulan tidak bisa dibuat. */
const genQ = (hub: HubView, d: Dom): Q | null => { for (let i = 0; i < 10; i++) { const q = d === "obat" ? qObat(hub) : d === "penyakit" ? qPenyakit(hub) : d === "pf" ? qPf(hub) : qProc(hub); if (q) return q; } return null; };
const genTF = (hub: HubView, d: Dom): TF | null => { for (let i = 0; i < 6; i++) { const t = d === "obat" ? tfObat(hub) : d === "penyakit" ? tfPenyakit(hub) : d === "pf" ? tfPf(hub) : tfProc(hub); if (t) return t; } return null; };
const genOrd = (hub: HubView, d: Dom) => (d === "pf" ? ordPf(hub) : ordProc(hub));
function allCards(hub: HubView, d: Dom): Card[] {
	if (d === "obat") return drugs().map((x) => cardObat(hub, x));
	if (d === "penyakit") return dzs().map((x) => cardPenyakit(hub, x));
	if (d === "pf") return PFM.map((x) => cardPf(hub, x));
	return PROCS.map((x) => cardProc(hub, x));
}
const prefix = (d: Dom) => (d === "obat" ? "obat:" : d === "penyakit" ? "dz:" : d === "pf" ? "pf:" : "proc:");
export function dueCount(hub: HubView, d: Dom): number { const a = st(hub); const p = prefix(d); const t = isoDay(); return Object.entries(a.srs).filter(([k, v]) => k.startsWith(p) && v.due <= t).length; }

// ------------------------------------------------------------------ kerangka layar permainan
interface Shell { ov: HTMLElement; box: HTMLElement; bar: HTMLElement; body: HTMLElement; score: HTMLElement; close: () => void; onKey: (f: ((e: KeyboardEvent) => void) | null) => void }
function shell(hub: HubView, dom: Dom, mode: Mode): Shell {
	const root = (hub.mainEl?.closest(".mp") as HTMLElement | null) ?? hub.containerEl;
	root.querySelector(".mp-ar-ov")?.remove();
	const ov = root.createDiv("mp-ar-ov");
	const box = ov.createDiv("mp-ar-box"); box.style.setProperty("--c", POOL && dom === "penyakit" ? POOL.color : DOM[dom].color);
	const h = box.createDiv("mp-ar-head");
	h.createSpan({ cls: "mp-ar-hic", text: MODES[mode].ic });
	const ht = h.createDiv("mp-grow"); ht.createDiv({ cls: "mp-ar-ht", text: MODES[mode].t }); ht.createDiv({ cls: "mp-ar-hs", text: `${DOM[dom].ic} ${DOM[dom].label}${POOL && dom === "penyakit" ? " · " + POOL.label : ""}` });
	const score = h.createDiv("mp-ar-score");
	const x = h.createEl("button", { cls: "mp-ar-x", text: "✕", attr: { "aria-label": "Tutup permainan" } });
	const bar = box.createDiv("mp-ar-bar"); bar.createDiv();
	const body = box.createDiv("mp-ar-body");
	let key: ((e: KeyboardEvent) => void) | null = null;
	const kd = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(); return; } key?.(e); };
	const close = () => { document.removeEventListener("keydown", kd, true); ov.addClass("is-out"); window.setTimeout(() => ov.remove(), 220); stopAll(); };
	document.addEventListener("keydown", kd, true);
	x.onclick = close;
	ov.onclick = (e) => { if (e.target === ov) close(); };
	return { ov, box, bar, body, score, close, onKey: (f) => (key = f) };
}
let timers: number[] = []; let rafs: number[] = [];
const later = (f: () => void, ms: number) => { const t = window.setTimeout(f, ms); timers.push(t); return t; };
function stopAll() { timers.forEach((t) => window.clearTimeout(t)); rafs.forEach((r) => window.cancelAnimationFrame(r)); timers = []; rafs = []; }
function floatTxt(host: HTMLElement, txt: string, cls = "") { const f = host.createDiv({ cls: "mp-ar-float " + cls, text: txt }); later(() => f.remove(), 900); }
const setBar = (sh: Shell, frac: number) => { (sh.bar.firstElementChild as HTMLElement).style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`; };

interface Miss { q: string; a: string; open?: () => void }
function results(hub: HubView, sh: Shell, dom: Dom, mode: Mode, o: { big: string; small: string; pct: number; xp: number; best?: number; newBest?: boolean; miss: Miss[]; again: () => void; extra?: string }) {
	stopAll(); sh.onKey(null); setBar(sh, 1);
	sh.body.empty(); sh.body.className = "mp-ar-body mp-ar-res";
	const stars = o.pct >= 0.9 ? 3 : o.pct >= 0.6 ? 2 : o.pct > 0 ? 1 : 0;
	const sr = sh.body.createDiv("mp-ar-stars");
	for (let i = 0; i < 3; i++) { const s = sr.createSpan({ cls: "mp-ar-star" + (i < stars ? " is-on" : ""), text: "★" }); s.style.setProperty("--i", String(i)); }
	sh.body.createDiv({ cls: "mp-ar-big", text: o.big });
	sh.body.createDiv({ cls: "mp-ar-small", text: o.small });
	if (o.newBest) { sh.body.createDiv({ cls: "mp-ar-badge", text: "🏆 Rekor baru!" }); confetti(sh.box); }
	else if (o.best !== undefined) sh.body.createDiv({ cls: "mp-ar-small", text: `Rekor Anda: ${o.best}` });
	const up = addXp(hub, o.xp);
	const a = st(hub); a.plays = (a.plays ?? 0) + 1; hub.plugin.requestSave();
	const lv = levelOf(a.xp);
	const xr = sh.body.createDiv("mp-ar-xprow");
	xr.createDiv({ cls: "mp-ar-xpg", text: `+${o.xp} XP` });
	const lb = xr.createDiv("mp-grow");
	lb.createDiv({ cls: "mp-ar-lvn", text: `Level ${lv.n} · ${lv.name}${up ? " 🎉" : ""}` });
	const tr = lb.createDiv("mp-ar-lvbar"); const fill = tr.createDiv(); window.requestAnimationFrame(() => (fill.style.width = `${(lv.into / lv.need) * 100}%`));
	const td = a.days[isoDay()] ?? 0;
	sh.body.createDiv({ cls: "mp-ar-small", text: td >= a.goal ? `🎯 Target harian tercapai (${td}/${a.goal} XP) · 🔥 ${arenaStreak(hub)} hari beruntun` : `🎯 ${td}/${a.goal} XP hari ini · 🔥 ${arenaStreak(hub)} hari beruntun` });
	if (o.extra) sh.body.createDiv({ cls: "mp-ar-small", text: o.extra });
	if (o.miss.length) {
		const rv = sh.body.createDiv("mp-ar-review");
		rv.createDiv({ cls: "mp-ar-rvh", text: `Tinjau ${o.miss.length} jawaban yang keliru` });
		for (const m of o.miss.slice(0, 8)) { const r = rv.createDiv("mp-ar-rvi"); r.createDiv({ cls: "mp-ar-rvq", text: m.q }); r.createDiv({ cls: "mp-ar-rva", text: `✓ ${m.a}` }); if (m.open) { const b = r.createEl("button", { cls: "mp-ar-link", text: "Buka materi →" }); b.onclick = () => { sh.close(); m.open!(); }; } }
	}
	const act = sh.body.createDiv("mp-ar-act");
	const again = act.createEl("button", { cls: "mp-ar-btn is-primary", text: "↻ Main lagi" }); again.onclick = o.again;
	const done = act.createEl("button", { cls: "mp-ar-btn", text: "Selesai" }); done.onclick = sh.close;
	play(stars >= 2 ? "victory" : "chime");
	sh.score.setText("");
	void mode; void dom;
}
function confetti(host: HTMLElement) {
	const c = host.createDiv("mp-ar-confetti");
	const cols = ["#f43f5e", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#14b8a6"];
	for (let i = 0; i < 36; i++) { const p = c.createDiv(); p.style.left = `${R() * 100}%`; p.style.background = pick(cols); p.style.setProperty("--d", `${0.9 + R() * 1.1}s`); p.style.setProperty("--x", `${(R() - 0.5) * 140}px`); p.style.setProperty("--r", `${R() * 720}deg`); p.style.animationDelay = `${R() * 0.25}s`; }
	later(() => c.remove(), 2600);
}
const bestKey = (dom: Dom, mode: Mode) => `${dom}:${mode}${POOL && dom === "penyakit" ? ":" + POOL.id : ""}`;
function saveBest(hub: HubView, dom: Dom, mode: Mode, v: number): { best: number; isNew: boolean } { const a = st(hub); const k = bestKey(dom, mode); const old = a.best[k]; if (old === undefined || v > old) { a.best[k] = v; hub.plugin.requestSave(); return { best: v, isNew: old !== undefined && v > 0 }; } return { best: old, isNew: false }; }

// ------------------------------------------------------------------ ⚡ Kuis kilat
function kilat(hub: HubView, dom: Dom) {
	const sh = shell(hub, dom, "kilat");
	const DUR = 60000; let left = DUR, last = performance.now(), paused = false, over = false;
	let score = 0, combo = 0, bestCombo = 0, n = 0, xp = 0; const miss: Miss[] = [];
	const card = sh.body.createDiv("mp-ar-qcard");
	const comboEl = sh.body.createDiv("mp-ar-combo");
	const tick = (t: number) => { if (over) return; const dt = t - last; last = t; if (!paused) left -= dt; setBar(sh, left / DUR); sh.bar.toggleClass("is-low", left < 10000); if (left <= 0) return end(); rafs.push(window.requestAnimationFrame(tick)); };
	const paint = () => { sh.score.setText(`${score} benar · ${Math.max(0, Math.ceil(left / 1000))} dtk`); comboEl.setText(combo >= 3 ? `🔥 Kombo ×${combo}` : ""); comboEl.toggleClass("is-on", combo >= 3); };
	const next = () => {
		if (over) return;
		const q = genQ(hub, dom); card.empty();
		if (!q) { end(); return; }
		card.removeClass("is-in"); void card.offsetWidth; card.addClass("is-in");
		if (q.tag) card.createDiv({ cls: "mp-ar-tag", text: q.tag });
		card.createDiv({ cls: "mp-ar-q", text: q.q });
		if (q.sub) card.createDiv({ cls: "mp-ar-qsub", text: q.sub });
		const g = card.createDiv("mp-ar-opts");
		let lock = false;
		const btns = q.opts.map((o, i) => { const b = g.createEl("button", { cls: "mp-ar-opt" }); b.createSpan({ cls: "mp-ar-ok", text: String(i + 1) }); b.createSpan({ text: o }); b.onclick = () => answer(i); return b; });
		const answer = (i: number) => {
			if (lock || over) return; lock = true; n++;
			btns[q.ans].addClass("is-right");
			if (i === q.ans) {
				score++; combo++; bestCombo = Math.max(bestCombo, combo);
				const gain = 10 + (combo >= 3 ? Math.min(combo - 2, 6) * 3 : 0); xp += gain;
				floatTxt(btns[i], `+${gain}`, "is-good"); play("correct"); paint();
				later(next, 420);
			} else {
				btns[i].addClass("is-wrong"); combo = 0; play("wrong"); paint();
				miss.push({ q: q.q + (q.sub ? ` — ${clip(q.sub, 80)}` : ""), a: q.opts[q.ans], open: q.open });
				if (q.why) card.createDiv({ cls: "mp-ar-why", text: q.why });
				paused = true; later(() => { paused = false; last = performance.now(); next(); }, 1700);
			}
		};
		sh.onKey((e) => { const k = parseInt(e.key, 10); if (k >= 1 && k <= btns.length) { e.preventDefault(); answer(k - 1); } });
		paint();
	};
	const end = () => {
		if (over) return; over = true;
		const b = saveBest(hub, dom, "kilat", score);
		results(hub, sh, dom, "kilat", { big: `${score} benar`, small: `${n} soal dijawab · akurasi ${n ? Math.round((score / n) * 100) : 0}% · kombo terbaik ×${bestCombo}`, pct: n ? (score / n) * Math.min(1, score / 8) : 0, xp: xp + (n ? 10 : 0), best: b.best, newBest: b.isNew, miss, again: () => kilat(hub, dom) });
	};
	// hitung mundur 3-2-1
	const cd = sh.body.createDiv({ cls: "mp-ar-count", text: "3" }); card.style.display = "none";
	[2, 1].forEach((v, i) => later(() => { cd.setText(String(v)); cd.removeClass("is-pop"); void cd.offsetWidth; cd.addClass("is-pop"); play("click"); }, 600 * (i + 1)));
	later(() => { cd.remove(); card.style.display = ""; last = performance.now(); next(); rafs.push(window.requestAnimationFrame(tick)); }, 1800);
	play("click");
}

// ------------------------------------------------------------------ 👆 Benar atau salah
function bs(hub: HubView, dom: Dom) {
	const sh = shell(hub, dom, "bs");
	const N = 10; let i = 0, score = 0, xp = 0; const miss: Miss[] = [];
	const deck: TF[] = []; for (let k = 0; k < N * 3 && deck.length < N; k++) { const t = genTF(hub, dom); if (t && !deck.some((x) => x.s === t.s)) deck.push(t); }
	const stage = sh.body.createDiv("mp-ar-stage");
	const fb = sh.body.createDiv("mp-ar-fb");
	const btns = sh.body.createDiv("mp-ar-tfbtns");
	const no = btns.createEl("button", { cls: "mp-ar-tfb is-no", text: "✗ Salah" });
	const yes = btns.createEl("button", { cls: "mp-ar-tfb is-yes", text: "✓ Benar" });
	let cur: HTMLElement | null = null; let busy = false;
	const show = () => {
		fb.empty(); fb.removeClass("is-on");
		sh.score.setText(`${i + 1}/${deck.length} · ${score} benar`); setBar(sh, i / deck.length);
		if (i >= deck.length) return end();
		const t = deck[i];
		const c = stage.createDiv("mp-ar-tf"); cur = c; busy = false;
		if (t.tag) c.createDiv({ cls: "mp-ar-tag", text: t.tag });
		c.createDiv({ cls: "mp-ar-tfs", text: t.s });
		c.createDiv({ cls: "mp-ar-tfh", text: "← salah · geser · benar →" });
		// geser dengan jari / tetikus
		let x0 = 0, dx = 0, drag = false;
		c.onpointerdown = (e) => { if (busy) return; drag = true; x0 = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.addClass("is-drag"); };
		c.onpointermove = (e) => { if (!drag) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.toggleClass("is-yes", dx > 40); c.toggleClass("is-no", dx < -40); };
		c.onpointerup = () => { if (!drag) return; drag = false; c.removeClass("is-drag"); if (dx > 90) answer(true); else if (dx < -90) answer(false); else { c.style.transform = ""; c.removeClass("is-yes"); c.removeClass("is-no"); } };
	};
	const answer = (v: boolean) => {
		if (busy || !cur || i >= deck.length) return; busy = true;
		const t = deck[i]; const ok = v === t.v;
		cur.addClass(v ? "is-out-r" : "is-out-l");
		const old = cur; later(() => old.remove(), 400);
		if (ok) { score++; xp += 8; play("correct"); } else { play("wrong"); miss.push({ q: t.s, a: t.why, open: t.open }); }
		fb.addClass("is-on"); fb.toggleClass("is-good", ok); fb.toggleClass("is-bad", !ok);
		fb.createDiv({ cls: "mp-ar-fbt", text: ok ? "✓ Tepat!" : `✗ Kurang tepat — pernyataan ini ${t.v ? "BENAR" : "SALAH"}` });
		fb.createDiv({ cls: "mp-ar-fbw", text: t.why });
		i++;
		if (ok) later(show, 1100); else { const nx = fb.createEl("button", { cls: "mp-ar-btn is-primary", text: "Lanjut →" }); nx.onclick = show; }
	};
	no.onclick = () => answer(false); yes.onclick = () => answer(true);
	sh.onKey((e) => { if (e.key === "ArrowRight") { e.preventDefault(); if (busy && !fb.querySelector("button")) return; if (fb.querySelector("button")) show(); else answer(true); } else if (e.key === "ArrowLeft") { e.preventDefault(); if (!busy) answer(false); } else if (e.key === "Enter" && fb.querySelector("button")) show(); });
	const end = () => { btns.style.display = "none"; const b = saveBest(hub, dom, "bs", score); results(hub, sh, dom, "bs", { big: `${score}/${deck.length}`, small: "pernyataan dijawab benar", pct: deck.length ? score / deck.length : 0, xp: xp + 10, best: b.best, newBest: b.isNew, miss, again: () => bs(hub, dom) }); };
	show();
}

// ------------------------------------------------------------------ 🧩 Urutkan langkah
function urut(hub: HubView, dom: Dom, fixed?: Ord) {
	const o = fixed ?? genOrd(hub, dom); const sh = shell(hub, dom, "urut");
	if (!o) { sh.body.setText("Tidak ada materi untuk diurutkan."); return; }
	let next = 0, mistakes = 0;
	sh.body.createDiv({ cls: "mp-ar-q", text: o.title });
	sh.body.createDiv({ cls: "mp-ar-qsub", text: "Ketuk langkah berikutnya sesuai urutan yang benar." });
	const done = sh.body.createDiv("mp-ar-olist");
	const slots = o.steps.map((_, k) => { const s = done.createDiv("mp-ar-slot"); s.createSpan({ cls: "mp-ar-sn", text: String(k + 1) }); s.createSpan({ cls: "mp-ar-st", text: "…" }); return s; });
	const pool = sh.body.createDiv("mp-ar-pool");
	let order = shuffle(o.steps.map((s, k) => ({ s, k })));
	if (order.every((x, k) => x.k === k)) order = order.reverse();
	const paint = () => { sh.score.setText(`${next}/${o.steps.length} · ${mistakes} salah`); setBar(sh, next / o.steps.length); };
	order.forEach(({ s, k }, idx) => {
		const b = pool.createEl("button", { cls: "mp-ar-piece" }); b.style.setProperty("--i", String(idx)); b.setText(s);
		b.onclick = () => {
			if (k === next) { b.addClass("is-used"); b.disabled = true; later(() => b.remove(), 260); slots[k].addClass("is-fill"); (slots[k].querySelector(".mp-ar-st") as HTMLElement).setText(s); next++; play("click"); paint(); if (next >= o.steps.length) later(end, 500); }
			else { mistakes++; b.removeClass("is-shake"); void b.offsetWidth; b.addClass("is-shake"); later(() => b.removeClass("is-shake"), 450); play("wrong"); paint(); }
		};
	});
	paint();
	const end = () => { const score = Math.max(0, 100 - mistakes * 15); const b = saveBest(hub, dom, "urut", score); results(hub, sh, dom, "urut", { big: `${score}%`, small: mistakes ? `${mistakes} kali salah ketuk` : "Sempurna — tanpa salah!", pct: score / 100, xp: Math.round(score / 5) + 10, best: b.best, newBest: b.isNew, miss: mistakes ? [{ q: `Urutan benar — ${o.title}`, a: o.steps.map((s, k) => `${k + 1}. ${s}`).join("  "), open: o.open }] : [], again: () => urut(hub, dom, fixed) }); };
}

// ------------------------------------------------------------------ 🕵️ Kasus misteri
function kasus(hub: HubView, dom: Dom) {
	const sh = shell(hub, dom, "kasus");
	const N = 5; const PTS = [100, 70, 45, 25]; let ci = 0, total = 0, xp = 0; const miss: Miss[] = [];
	const play1 = () => {
		sh.body.empty(); sh.body.className = "mp-ar-body";
		setBar(sh, ci / N); sh.score.setText(`Kasus ${ci + 1}/${N} · ${total} poin`);
		if (ci >= N) return end();
		const k = kasusOf(hub); if (!k) { sh.body.setText("Kasus tidak tersedia."); return; }
		let shown = 1, lock = false;
		const cl = sh.body.createDiv("mp-ar-clues");
		const drawClues = () => { cl.empty(); k.clues.forEach(([t, v], j) => { const c = cl.createDiv("mp-ar-clue" + (j < shown ? " is-on" : "")); c.createDiv({ cls: "mp-ar-clt", text: j < shown ? t : `Petunjuk ${j + 1}` }); c.createDiv({ cls: "mp-ar-clv", text: j < shown ? v : "🔒 terkunci" }); }); };
		drawClues();
		const pts = sh.body.createDiv("mp-ar-pts");
		const more = sh.body.createEl("button", { cls: "mp-ar-btn mp-ar-more" });
		const paintPts = () => { pts.setText(`Tebak sekarang: ${PTS[shown - 1]} poin`); more.setText(shown < k.clues.length ? `🔓 Buka petunjuk berikutnya (→ ${PTS[shown]} poin)` : "Semua petunjuk terbuka"); more.disabled = shown >= k.clues.length; };
		more.onclick = () => { if (lock || shown >= k.clues.length) return; shown++; play("flip"); drawClues(); paintPts(); };
		paintPts();
		const g = sh.body.createDiv("mp-ar-opts");
		const btns = k.opts.map((o, i) => { const b = g.createEl("button", { cls: "mp-ar-opt" }); b.createSpan({ cls: "mp-ar-ok", text: String(i + 1) }); b.createSpan({ text: o }); b.onclick = () => guess(i); return b; });
		const guess = (i: number) => {
			if (lock) return; lock = true; more.disabled = true;
			btns[k.ans].addClass("is-right");
			if (i === k.ans) { const p = PTS[shown - 1]; total += p; xp += Math.round(p / 5); floatTxt(btns[i], `+${p}`, "is-good"); play("correct"); }
			else { btns[i].addClass("is-wrong"); play("wrong"); miss.push({ q: `Kasus: ${k.clues.map(([, v]) => v).slice(0, 1).join("")}`, a: k.name, open: k.open }); }
			shown = k.clues.length; drawClues();
			const w = sh.body.createDiv("mp-ar-why"); w.setText(`${k.name}: ${k.why}`);
			const row = sh.body.createDiv("mp-ar-act");
			if (k.open) { const ob = row.createEl("button", { cls: "mp-ar-btn", text: "Buka materi" }); ob.onclick = () => { sh.close(); k.open!(); }; }
			const nx = row.createEl("button", { cls: "mp-ar-btn is-primary", text: ci + 1 >= N ? "Lihat hasil →" : "Kasus berikutnya →" }); nx.onclick = () => { ci++; play1(); };
			sh.score.setText(`Kasus ${ci + 1}/${N} · ${total} poin`);
		};
		sh.onKey((e) => { const n = parseInt(e.key, 10); if (n >= 1 && n <= btns.length) { e.preventDefault(); guess(n - 1); } });
	};
	const end = () => { const b = saveBest(hub, dom, "kasus", total); results(hub, sh, dom, "kasus", { big: `${total} poin`, small: `dari maksimal ${N * 100} · ${N - miss.length}/${N} kasus terpecahkan`, pct: total / (N * 100), xp: xp + 10, best: b.best, newBest: b.isNew, miss, again: () => kasus(hub, dom) }); };
	play1();
}

// ------------------------------------------------------------------ 🃏 Kartu flash (Leitner)
function kartu(hub: HubView, dom: Dom, only?: Card[]) {
	const sh = shell(hub, dom, "kartu");
	const a = st(hub); const today = isoDay(); const all = only ?? allCards(hub, dom);
	const due = all.filter((c) => a.srs[c.id] && a.srs[c.id].due <= today);
	const fresh = shuffle(all.filter((c) => !a.srs[c.id])).slice(0, Math.max(0, 10 - due.length));
	const deck = only ? [...only] : [...shuffle(due).slice(0, 20), ...fresh];
	let i = 0, xp = 0; const tally = { lupa: 0, ragu: 0, ingat: 0 };
	const host = sh.body.createDiv("mp-ar-flashwrap");
	const rate = sh.body.createDiv("mp-ar-rate");
	const show = () => {
		host.empty(); rate.empty(); rate.removeClass("is-on");
		setBar(sh, i / Math.max(1, deck.length)); sh.score.setText(`${Math.min(i + 1, deck.length)}/${deck.length}`);
		if (i >= deck.length) return end();
		const c = deck[i]; const s = a.srs[c.id];
		const f = host.createDiv("mp-ar-flash");
		const inner = f.createDiv("mp-ar-fin");
		const fr = inner.createDiv("mp-ar-face mp-ar-front");
		fr.createDiv({ cls: "mp-ar-tag", text: s ? `Kotak ${s.b + 1} · ulangan` : "Kartu baru" });
		fr.createDiv({ cls: "mp-ar-fft", text: c.front });
		if (c.fsub) fr.createDiv({ cls: "mp-ar-ffs", text: c.fsub });
		fr.createDiv({ cls: "mp-ar-tfh", text: "Ingat-ingat dulu isinya, lalu ketuk untuk membalik" });
		const bk = inner.createDiv("mp-ar-face mp-ar-back");
		bk.createDiv({ cls: "mp-ar-bft", text: c.front });
		for (const [l, v] of c.back) { const r = bk.createDiv("mp-ar-brow"); r.createDiv({ cls: "mp-ar-bl", text: l }); r.createDiv({ cls: "mp-ar-bv", text: v }); }
		if (c.open) { const ob = bk.createEl("button", { cls: "mp-ar-link", text: "Buka materi lengkap →" }); ob.onclick = (e) => { e.stopPropagation(); sh.close(); c.open!(); }; }
		const flip = () => { if (f.hasClass("is-flip")) return; f.addClass("is-flip"); play("flip"); rate.addClass("is-on"); };
		f.onclick = flip;
		const R3: [keyof typeof tally, string, string][] = [["lupa", "😵 Lupa", "is-bad"], ["ragu", "🤔 Ragu", "is-mid"], ["ingat", "😎 Ingat", "is-good"]];
		for (const [k, l, cls] of R3) { const b = rate.createEl("button", { cls: "mp-ar-rb " + cls, text: l }); b.onclick = () => grade(k); }
		const grade = (k: keyof typeof tally) => {
			if (!f.hasClass("is-flip")) return;
			const cur = a.srs[c.id] ?? { b: 0, due: today };
			const b = k === "lupa" ? 0 : k === "ragu" ? cur.b : Math.min(GAP.length - 1, cur.b + (a.srs[c.id] ? 1 : 0));
			a.srs[c.id] = { b, due: addD(today, k === "lupa" ? 1 : k === "ragu" ? Math.max(1, Math.round(GAP[b] / 2)) : GAP[b]) };
			tally[k]++; xp += k === "ingat" ? 6 : 4; hub.plugin.requestSave();
			play(k === "ingat" ? "coin" : "click"); i++; show();
		};
		sh.onKey((e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } else if (f.hasClass("is-flip") && ["1", "2", "3"].includes(e.key)) { e.preventDefault(); grade((["lupa", "ragu", "ingat"] as const)[parseInt(e.key, 10) - 1]); } });
	};
	const end = () => {
		const n = tally.lupa + tally.ragu + tally.ingat;
		const tomorrow = Object.entries(a.srs).filter(([k, v]) => k.startsWith(prefix(dom)) && v.due <= addD(today, 1)).length;
		results(hub, sh, dom, "kartu", { big: `${n} kartu`, small: `😎 ${tally.ingat} ingat · 🤔 ${tally.ragu} ragu · 😵 ${tally.lupa} lupa`, pct: n ? (tally.ingat + tally.ragu * 0.5) / n : 0, xp: xp + (n ? 10 : 0), miss: [], again: () => kartu(hub, dom, only), extra: `${tomorrow} kartu dijadwalkan diulang besok — pengulangan berjarak membuat hafalan bertahan lama.` });
	};
	if (!deck.length) { sh.body.setText("Belum ada kartu."); return; }
	show();
}

const RUN: Record<Exclude<Mode, "latih">, (hub: HubView, dom: Dom) => void> = { kilat, bs, urut: (h, d) => urut(h, d), kasus, kartu: (h, d) => kartu(h, d) };
export function startArena(hub: HubView, dom: Dom, mode: Exclude<Mode, "latih">) { POOL = null; RUN[mode](hub, dom); }
/** 4.7: mainkan Arena penyakit hanya dari satu bagian klinis. */
export function startArenaPool(hub: HubView, mode: "kilat" | "bs" | "kasus" | "kartu", pool: { id: string; label: string; color: string; ids: string[] }) { POOL = { ...pool, ids: new Set(pool.ids) }; RUN[mode](hub, "penyakit"); }
/** Kartu penyakit bagian yang siap diulang hari ini. */
export function dueCountIds(hub: HubView, ids: string[]): number { const a = st(hub); const t = isoDay(); return ids.filter((id) => { const v = a.srs[`dz:${id}`]; return v && v.due <= t; }).length; }
/** Rekor mode penyakit untuk satu bagian. */
export function poolBest(hub: HubView, id: string, mode: string): number | undefined { return st(hub).best[`penyakit:${mode}:${id}`]; }

// ------------------------------------------------------------------ 🎯 latih satu materi (dari halaman detail)
type Item = Drug | Disease | PfMat | Proc;
function itemOf(dom: Dom, id: string): Item | undefined {
	if (dom === "obat") return drugs().find((x) => x.id === id);
	if (dom === "penyakit") return dzs().find((x) => x.id === id);
	if (dom === "pf") return PFM.find((x) => x.id === id);
	return PROCS.find((x) => x.id === id);
}
const cardOf = (hub: HubView, dom: Dom, it: Item): Card => (dom === "obat" ? cardObat(hub, it as Drug) : dom === "penyakit" ? cardPenyakit(hub, it as Disease) : dom === "pf" ? cardPf(hub, it as PfMat) : cardProc(hub, it as Proc));
function ordFor(hub: HubView, dom: Dom, it: Item): Ord | null {
	if (dom === "pf") { const m = it as PfMat; if (m.steps.length < 3) return null; return { title: m.name, steps: m.steps.slice(0, 7).map(([t0]) => t0), open: () => openPfMat(hub, m.id) }; }
	if (dom === "prosedur") { const p = it as Proc; if (p.steps.length < 3) return null; const n = Math.min(7, p.steps.length); const s0 = Math.floor(R() * (p.steps.length - n + 1)); return { title: p.name + (p.steps.length > n ? ` (langkah ${s0 + 1}–${s0 + n})` : ""), steps: p.steps.slice(s0, s0 + n).map((x) => clip(x.t, 120)), open: () => openProc(hub, p.id) }; }
	return null;
}
const qFix = (hub: HubView, dom: Dom, it: Item) => (dom === "obat" ? qObat(hub, it as Drug) : dom === "penyakit" ? qPenyakit(hub, it as Disease) : dom === "pf" ? qPf(hub, it as PfMat) : qProc(hub, it as Proc));
const tfFix = (hub: HubView, dom: Dom, it: Item) => (dom === "obat" ? tfObat(hub, it as Drug) : dom === "penyakit" ? tfPenyakit(hub, it as Disease) : dom === "pf" ? tfPf(hub, it as PfMat) : tfProc(hub, it as Proc));
function latih(hub: HubView, dom: Dom, id: string) { POOL = null;
	const it = itemOf(dom, id); if (!it) return;
	const sh = shell(hub, dom, "latih");
	const deck: Q[] = []; const seen = new Set<string>();
	for (let i = 0; i < 60 && deck.length < 5; i++) {
		let q: Q | null = null;
		if (R() < 0.35) { const t = tfFix(hub, dom, it); if (t) q = { q: t.s, opts: ["✓ Benar", "✗ Salah"], ans: t.v ? 0 : 1, why: t.why, open: t.open, tag: "Benar atau salah?" }; }
		else q = qFix(hub, dom, it);
		const k = q ? q.q + "|" + (q.sub ?? "") + "|" + q.opts[q.ans] : "";
		if (q && !seen.has(k)) { seen.add(k); deck.push(q); }
	}
	const name = (it as { name: string }).name;
	if (!deck.length) { sh.body.createDiv({ cls: "mp-ar-q", text: "Belum cukup data untuk membuat soal dari materi ini." }); const b = sh.body.createEl("button", { cls: "mp-ar-btn is-primary", text: "🃏 Latih dengan kartu flash" }); b.onclick = () => kartu(hub, dom, [cardOf(hub, dom, it)]); return; }
	let i = 0, score = 0; const miss: Miss[] = [];
	const show = () => {
		sh.body.empty(); setBar(sh, i / deck.length); sh.score.setText(`${Math.min(i + 1, deck.length)}/${deck.length} · ${score} benar`);
		if (i >= deck.length) return end();
		const q = deck[i];
		const card = sh.body.createDiv("mp-ar-qcard is-in");
		card.createDiv({ cls: "mp-ar-tag", text: q.tag ?? name });
		card.createDiv({ cls: "mp-ar-q", text: q.q });
		if (q.sub) card.createDiv({ cls: "mp-ar-qsub", text: q.sub });
		const g = card.createDiv("mp-ar-opts" + (q.opts.length === 2 ? " is-tf" : ""));
		let lock = false;
		const btns = q.opts.map((o, j) => { const b = g.createEl("button", { cls: "mp-ar-opt" }); b.createSpan({ cls: "mp-ar-ok", text: String(j + 1) }); b.createSpan({ text: o }); b.onclick = () => answer(j); return b; });
		const answer = (j: number) => {
			if (lock) return; lock = true; btns[q.ans].addClass("is-right");
			const ok = j === q.ans;
			if (ok) { score++; play("correct"); floatTxt(btns[j], "+8", "is-good"); } else { btns[j].addClass("is-wrong"); play("wrong"); miss.push({ q: q.q + (q.sub ? ` — ${clip(q.sub, 80)}` : ""), a: q.opts[q.ans] === "✓ Benar" || q.opts[q.ans] === "✗ Salah" ? (q.why ?? q.opts[q.ans]) : q.opts[q.ans], open: q.open }); }
			if (q.why) card.createDiv({ cls: "mp-ar-why" + (ok ? " is-ok" : ""), text: q.why });
			const nx = card.createEl("button", { cls: "mp-ar-btn is-primary mp-ar-next", text: i + 1 >= deck.length ? "Lihat hasil →" : "Lanjut →" });
			nx.onclick = () => { i++; show(); };
			sh.onKey((e) => { if (e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); i++; show(); } });
			sh.score.setText(`${i + 1}/${deck.length} · ${score} benar`);
		};
		sh.onKey((e) => { const n = parseInt(e.key, 10); if (n >= 1 && n <= btns.length) { e.preventDefault(); answer(n - 1); } });
	};
	const end = () => {
		const a = st(hub); const pct = Math.round((score / deck.length) * 100);
		const k = `item:${dom}:${id}`; const old = a.best[k]; const isNew = old !== undefined && pct > old; if (old === undefined || pct > old) a.best[k] = pct;
		// hasil latihan ikut menjadwalkan kartu materi ini (dikuasai → diulang lebih jarang)
		const c = cardOf(hub, dom, it); const cur = a.srs[c.id] ?? { b: 0, due: isoDay() };
		const b = pct >= 80 ? Math.min(GAP.length - 1, cur.b + 1) : 0;
		a.srs[c.id] = { b, due: addD(isoDay(), pct >= 80 ? GAP[b] : 1) }; hub.plugin.requestSave();
		results(hub, sh, dom, "latih", { big: `${score}/${deck.length}`, small: `${name} · ${pct >= 80 ? "materi ini semakin dikuasai 💪" : "ulangi besok agar melekat"}`, pct: score / deck.length, xp: score * 8 + 10, best: a.best[k], newBest: isNew, miss, again: () => latih(hub, dom, id), extra: `Kartu materi ini dijadwalkan ulang ${b >= 3 ? "dalam " + GAP[b] + " hari (dikuasai)" : pct >= 80 ? "dalam " + GAP[b] + " hari" : "besok"}.` });
	};
	show();
}
const fmtDue = (d: string) => { const t = isoDay(); if (d <= t) return "hari ini"; if (d === addD(t, 1)) return "besok"; return new Date(d + "T12:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }); };
export function practiceStrip(hub: HubView, el: HTMLElement, dom: Dom, id: string) {
	const it = itemOf(dom, id); if (!it) return;
	const a = st(hub); const card = cardOf(hub, dom, it); const s = a.srs[card.id]; const best = a.best[`item:${dom}:${id}`];
	const w = el.createDiv("mp-ar-strip"); w.style.setProperty("--c", DOM[dom].color);
	const h = w.createDiv("mp-ar-sh");
	h.createSpan({ cls: "mp-ar-stt", text: "🎮 Latih materi ini" });
	const [lt, lc] = !s ? ["Belum dilatih", "is-new"] : s.b >= 3 ? ["✓ Dikuasai", "is-ok"] : [`Kotak ${s.b + 1}/6 · ulang ${fmtDue(s.due)}`, s.due <= isoDay() ? "is-due" : ""];
	h.createSpan({ cls: "mp-ar-sst " + lc, text: lt });
	const g = w.createDiv("mp-ar-sbtns");
	const B = (ic: string, t: string, sub: string, on: () => void, cls = "") => { const b = g.createEl("button", { cls: "mp-ar-sb " + cls }); b.createSpan({ cls: "mp-ar-sbi", text: ic }); const tt = b.createDiv("mp-grow"); tt.createDiv({ cls: "mp-ar-sbt", text: t }); tt.createDiv({ cls: "mp-ar-sbs", text: sub }); b.onclick = on; return b; };
	B("🎯", "Kuis 5 soal", best !== undefined ? `rekor ${best}%` : "uji pemahaman materi ini", () => latih(hub, dom, id), "is-main");
	B("🃏", "Kartu flash", "ingat-ungkap, lalu nilai diri", () => kartu(hub, dom, [card]));
	const ord = ordFor(hub, dom, it);
	if (ord) B("🧩", "Urutkan langkah", `${Math.min(7, (it as PfMat | Proc).steps.length)} langkah acak`, () => urut(hub, dom, ordFor(hub, dom, it) ?? ord));
	// kartu "Selesai membaca?" di akhir materi (setelah halaman selesai digambar)
	window.setTimeout(() => { try { finishCard(hub, el, dom, it, card); } catch (e) { console.error(e); } }, 0);
}

/** Materi sebelum/berikutnya dalam kelompok yang sama (sistem, golongan, kelompok tindakan). */
function siblings(hub: HubView, dom: Dom, it: Item): { prev?: [string, () => void]; next?: [string, () => void]; pos: string } {
	let xs: Item[] = []; let grp = "";
	if (dom === "obat") { const d = it as Drug; xs = drugs().filter((x) => x.cat === d.cat); grp = "golongan ini"; }
	else if (dom === "penyakit") { const d = it as Disease; xs = dzs().filter((x) => x.sys === d.sys); grp = "sistem ini"; }
	else if (dom === "pf") { const m = it as PfMat; xs = PFM.filter((x) => x.g === m.g); grp = "kelompok ini"; }
	else { const p = it as Proc; xs = PROCS.filter((x) => x.group === p.group); grp = "kelompok ini"; }
	const i = xs.indexOf(it); const op = (x: Item) => () => (dom === "obat" ? openDrug(hub, x.id) : dom === "penyakit" ? openDisease(hub, x.id) : dom === "pf" ? openPfMat(hub, x.id) : openProc(hub, x.id));
	const nm = (x: Item) => (x as { name: string }).name;
	return { prev: i > 0 ? [nm(xs[i - 1]), op(xs[i - 1])] : undefined, next: i >= 0 && i < xs.length - 1 ? [nm(xs[i + 1]), op(xs[i + 1])] : undefined, pos: i >= 0 ? `${i + 1} dari ${xs.length} di ${grp}` : "" };
}
function finishCard(hub: HubView, el: HTMLElement, dom: Dom, it: Item, card: Card) {
	if (!el.isConnected || el.querySelector(".mp-ar-finish")) return;
	const name = (it as { name: string }).name; const a = st(hub); const s = a.srs[card.id];
	const f = document.createElement("div"); f.className = "mp-ar-finish"; f.style.setProperty("--c", DOM[dom].color);
	const h = f.createDiv("mp-ar-fh");
	h.createDiv({ cls: "mp-ar-fhi", text: s && s.b >= 3 ? "🏆" : "✅" });
	const ht = h.createDiv("mp-grow"); ht.createDiv({ cls: "mp-ar-fht", text: "Selesai membaca?" }); ht.createDiv({ cls: "mp-ar-fhs", text: `Kunci pemahaman ${name} dengan latihan singkat — lalu lanjut ke materi berikutnya.` });
	const g = f.createDiv("mp-ar-fbtns");
	const B = (t: string, on: () => void, cls = "") => { const b = g.createEl("button", { cls: "mp-ar-fb2 " + cls, text: t }); b.onclick = on; return b; };
	B("🎯 Uji diri 5 soal", () => latih(hub, dom, it.id), "is-main");
	B("🃏 Kartu flash", () => kartu(hub, dom, [card]));
	const ord = ordFor(hub, dom, it); if (ord) B("🧩 Urutkan langkah", () => urut(hub, dom, ordFor(hub, dom, it) ?? ord));
	if (dom === "penyakit") { const on = isLearned(hub, it.id); const lb = B(on ? "✓ Sudah dipelajari" : "☐ Tandai sudah dipelajari", () => { toggleLearned(hub, it.id); const now = isLearned(hub, it.id); lb.setText(now ? "✓ Sudah dipelajari" : "☐ Tandai sudah dipelajari"); lb.toggleClass("is-on", now); if (now) play("coin"); }, on ? "is-on" : ""); }
	const sib = siblings(hub, dom, it);
	const pnEx = el.querySelector(".mp-mx-prevnext"); // halaman sudah punya navigasi sebelum/berikutnya sendiri
	if (!pnEx && (sib.next || sib.prev)) {
		const nv = f.createDiv("mp-ar-fnav");
		if (sib.prev) { const pb = nv.createEl("button", { cls: "mp-ar-fprev" }); pb.createSpan({ cls: "mp-ar-fk", text: "← Sebelumnya" }); pb.createSpan({ cls: "mp-ar-fn", text: sib.prev[0] }); pb.onclick = sib.prev[1]; }
		if (sib.next) { const nb = nv.createEl("button", { cls: "mp-ar-fnext" }); nb.createSpan({ cls: "mp-ar-fk", text: "Berikutnya →" }); nb.createSpan({ cls: "mp-ar-fn", text: sib.next[0] }); nb.onclick = sib.next[1]; }
		if (sib.pos) f.createDiv({ cls: "mp-ar-fpos", text: sib.pos });
	}
	const before = pnEx ?? el.querySelector(":scope > .mp-md-disc, :scope > .mp-flow, :scope .mp-dz-body ~ .mp-md-disc");
	if (before && before.parentElement) before.parentElement.insertBefore(f, before); else el.appendChild(f);
}

// ------------------------------------------------------------------ panel di halaman modul
export function arenaPanel(hub: HubView, el: HTMLElement, dom: Dom) {
	const a = st(hub); const lv = levelOf(a.xp); const td = a.days[isoDay()] ?? 0; const sk = arenaStreak(hub);
	const p = el.createDiv("mp-ar-panel"); p.style.setProperty("--c", DOM[dom].color);
	const h = p.createDiv("mp-ar-ph");
	const ht = h.createDiv("mp-grow");
	ht.createDiv({ cls: "mp-ar-pk", text: "🎮 ARENA BELAJAR" });
	ht.createDiv({ cls: "mp-ar-pt", text: `Belajar ${DOM[dom].label.toLowerCase()} sambil bermain` });
	const ring = h.createDiv("mp-ar-ring"); ring.style.setProperty("--p", String(Math.min(100, Math.round((td / a.goal) * 100))));
	ring.createDiv({ cls: "mp-ar-ringv", text: `${td}` }); ring.createDiv({ cls: "mp-ar-ringl", text: `/${a.goal} XP` });
	const sr = p.createDiv("mp-ar-pstats");
	const lvb = sr.createDiv("mp-ar-plv");
	lvb.createDiv({ cls: "mp-ar-plvt", text: `Lv ${lv.n} · ${lv.name}` });
	const bar = lvb.createDiv("mp-ar-lvbar"); bar.createDiv().style.width = `${(lv.into / lv.need) * 100}%`;
	lvb.createDiv({ cls: "mp-ar-plvs", text: `${lv.into}/${lv.need} XP ke level berikutnya` });
	const sb = sr.createDiv("mp-ar-pst"); sb.createDiv({ cls: "mp-ar-pstv", text: `🔥 ${sk}` }); sb.createDiv({ cls: "mp-ar-pstl", text: "hari beruntun" });
	const g = p.createDiv("mp-ar-modes");
	(Object.keys(MODES) as Mode[]).filter((m) => MODES[m].doms.includes(dom)).forEach((m, i) => {
		const b = g.createEl("button", { cls: "mp-ar-mode", attr: { "data-mode": m } }); b.style.setProperty("--i", String(i));
		b.createSpan({ cls: "mp-ar-mic", text: MODES[m].ic });
		const t = b.createDiv("mp-grow"); t.createDiv({ cls: "mp-ar-mt", text: MODES[m].t }); t.createDiv({ cls: "mp-ar-md", text: MODES[m].d });
		const best = a.best[bestKey(dom, m)];
		const due = m === "kartu" ? dueCount(hub, dom) : 0;
		const badge = m === "kartu" ? (due ? `${due} siap diulang` : "") : best !== undefined ? `rekor ${m === "urut" ? best + "%" : m === "bs" ? best + "/10" : best}` : "";
		if (badge) b.createSpan({ cls: "mp-ar-mb" + (m === "kartu" && due ? " is-due" : ""), text: badge });
		b.onclick = () => startArena(hub, dom, m as Exclude<Mode, "latih">);
	});
	const gl = p.createDiv("mp-ar-goal"); gl.createSpan({ text: "Target harian" });
	for (const v of [30, 60, 100, 150]) { const b = gl.createEl("button", { cls: "mp-ar-gb" + (a.goal === v ? " is-on" : ""), text: `${v}` }); b.onclick = () => { a.goal = v; hub.plugin.requestSave(); hub.renderPage(); }; }
	gl.createSpan({ cls: "mp-ar-gx", text: "XP" });
	void setIcon;
}
