/**
 * MedPro 1.2 — helper bersama untuk fitur baru yang terhubung ke pasien CPPT dan Tugas jaga.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { cppt, CpptNote, CpptPatient } from "./med-cppt";
import { jaga } from "./med-jaga";
import { med } from "./medis";
import { select } from "./kit";
import { segarkanBilah, tawarPindah } from "./padu/bilah";
import { lepasPasien, pakaiPasien, pidAktif } from "./padu/pasien";
import { tanganiSisip } from "./padu/sisip";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const docName = (hub: HubView) => { const d = med(hub.plugin).doc!; return d?.name ? (d.name.toLowerCase().startsWith("dr") ? d.name : `dr. ${d.name}`) : "Dokter"; };
export const activePatients = (hub: HubView) => cppt(hub).patients.filter((p) => !p.done);
export const patientById = (hub: HubView, id: string) => cppt(hub).patients.find((p) => p.id === id);

/** Pilih pasien CPPT (aktif lebih dulu). value "" = tanpa pasien. */
/** `konteks`: memilih pasien di sini berarti bekerja dengan pasien itu, dan pasien yang sudah aktif langsung terpilih (10.1). Matikan untuk isian yang hanya menautkan. */
export function patientSelect(el: HTMLElement, hub: HubView, cur: string, on: (pid: string) => void, label = "Pasien CPPT", allowNone = true, konteks = true): HTMLSelectElement {
	if (konteks && !cur) { const a = pidAktif(hub); if (a) { cur = a; queueMicrotask(() => { if (el.isConnected) on(a); }); } }
	const c = cppt(hub);
	const pts = [...c.patients].sort((a, b) => Number(!!a.done) - Number(!!b.done) || b.created - a.created);
	const opts: [string, string][] = allowNone ? [["", pts.length ? "— Tanpa pasien —" : "— Belum ada pasien CPPT —"]] : [];
	for (const p of pts) opts.push([p.id, `${p.name}${p.rm ? " · RM " + p.rm : ""}${p.room ? " · " + p.room : ""}${p.done ? " (selesai)" : ""}`]);
	return select(el, label, opts, cur, konteks ? (v) => { const dari = pidAktif(hub); if (v) pakaiPasien(hub, v, { diam: true }); else lepasPasien(hub, true); let sudah = false; const lepas = hub.onRender(() => { sudah = true; }); on(v); lepas(); hub.syncTop(); segarkanBilah(hub); /* isian di halaman ini sekarang milik pasien yang dipilih, jadi halamannya digambar ulang */ if (dari !== v) { if (!sudah) hub.renderPage(); tawarPindah(hub, dari, v); } } : on);
}

/** Tambah catatan CPPT baru untuk pasien. */
export function addCpptNote(hub: HubView, pid: string, n: Partial<CpptNote>): CpptNote | null {
	if (tanganiSisip(hub, [n.s, n.o, n.a, n.p].filter(Boolean).join("\n"), n.o ? "o" : n.s ? "s" : n.a ? "a" : "p")) return null;
	const c = cppt(hub);
	if (!c.patients.some((p) => p.id === pid)) { new Notice("Pilih pasien CPPT terlebih dahulu."); return null; }
	const note: CpptNote = { id: uid(), pid, t: Date.now(), s: "", o: "", a: "", p: "", instr: "", vit: {}, dx: [], by: docName(hub), ...n };
	c.notes.push(note);
	hub.plugin.requestSave();
	new Notice("✅ Catatan ditambahkan ke CPPT");
	return note;
}

/** Tambah tugas jaga (pengingat). due = epoch ms. */
export function addTask(hub: HubView, text: string, o: { pid?: string; due?: number; pri?: "tinggi" | "normal" } = {}) {
	const j = jaga(hub.plugin);
	j.tasks.push({ id: uid(), text, pid: o.pid, due: o.due, t: Date.now(), pri: o.pri ?? "normal" });
	hub.plugin.requestSave();
	hub.refreshBadges();
}

/** Usia (tahun, bulan) dari pasien CPPT bila ada. */
export function patientAge(pt: CpptPatient): { y: number; m: number } | null {
	if (pt.dob) {
		const b = new Date(pt.dob), n = new Date();
		if (!isNaN(b.getTime())) { let mo = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth(); if (n.getDate() < b.getDate()) mo--; return { y: Math.floor(mo / 12), m: mo }; }
	}
	const s = (pt.age || "").toLowerCase();
	const y = s.match(/(\d+)\s*(th|tahun|thn|y)/), mo = s.match(/(\d+)\s*(bl|bulan|bln|m)/);
	if (y || mo) { const yy = y ? +y[1] : 0, mm = mo ? +mo[1] : 0; return { y: yy, m: yy * 12 + mm }; }
	const n = parseFloat(s); return isFinite(n) ? { y: n, m: n * 12 } : null;
}
/** BB terakhir dari tanda vital CPPT. */
export function lastWeight(hub: HubView, pid: string): number | null {
	const ns = cppt(hub).notes.filter((n) => n.pid === pid && n.vit?.bb).sort((a, b) => b.t - a.t);
	const v = ns[0] ? parseFloat(ns[0].vit.bb!.replace(",", ".")) : NaN;
	return isFinite(v) ? v : null;
}
