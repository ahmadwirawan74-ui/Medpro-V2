/**
 * MedPro 5.13 — pengingat flashcard: pemberitahuan saat membuka Obsidian, pengingat harian pada jam pilihan,
 * angka di status bar, notifikasi sistem (desktop), ekspor .ics ke kalender HP, dan peringatan bila data tampak tereset.
 */
import { Notice, normalizePath, Platform } from "obsidian";
import type MedProPlugin from "../main";
import type { Page } from "../hub-view";
import { dueToday } from "./stats";
import { ensureDir, fcDir, fcInit, fcLoaded, fcSet, looksReset, onFc, todayCounts } from "./store";

const LS_DAY = "medpro-fc-remind-day";
const LS_OPEN = "medpro-fc-open-day";
const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const ls = (p: MedProPlugin, k: string, v?: string) => { try { if (v === undefined) return String(p.app.loadLocalStorage(k) ?? ""); p.app.saveLocalStorage(k, v); } catch { /* */ } return ""; };
const openStudio = (p: MedProPlugin, tab?: string) => { if (tab) (window as unknown as { __mpFcTab?: string }).__mpFcTab = tab; void p.open("mflash" as Page); };

function clickable(msg: string, p: MedProPlugin, tab?: string, ms = 9000) {
	const n = new Notice(msg, ms);
	const el = (n as unknown as { noticeEl?: HTMLElement }).noticeEl;
	if (el) { el.addClass("mp-fc-notice"); el.onclick = () => { openStudio(p, tab); n.hide(); }; }
	return n;
}
function sysNotify(title: string, body: string, p: MedProPlugin) {
	try {
		if (Platform.isMobile || typeof Notification === "undefined" || Notification.permission !== "granted") return false;
		const n = new Notification(title, { body, silent: false }); n.onclick = () => { window.focus(); openStudio(p); }; return true;
	} catch { return false; }
}
/** Minta izin notifikasi sistem (desktop). */
export async function askNotifyPermission(): Promise<boolean> {
	try { if (typeof Notification === "undefined") return false; if (Notification.permission === "granted") return true; return (await Notification.requestPermission()) === "granted"; } catch { return false; }
}
/** Dipanggil saat Obsidian siap: muat jadwal, peringatan reset, sapaan "N kartu jatuh tempo". */
export async function fcStartup(p: MedProPlugin) {
	await fcInit(p);
	const r = looksReset(p);
	if (r) clickable(`⚠️ Progres flashcard tampak berkurang (${r.was} → ${r.now} kartu berjadwal). Mungkin sinkron belum selesai atau data tereset — ketuk untuk membuka Cadangan & pemulihan.`, p, "sinkron", 0);
	const s = fcSet(); if (!s.remind.on) return;
	if (ls(p, LS_OPEN) === day()) return;
	window.setTimeout(() => {
		const n = dueToday(); if (!n) return;
		ls(p, LS_OPEN, day());
		clickable(`🗂️ ${n} kartu flashcard jatuh tempo hari ini — ketuk untuk mulai.`, p);
	}, 6000);
}
/** Detak tiap 30 detik: pengingat harian pada jam yang dipilih. */
export function fcReminderTick(p: MedProPlugin) {
	if (!fcLoaded()) return;
	const s = fcSet(); if (!s.remind.on) return;
	const [hh, mm] = (s.remind.time || "19:00").split(":").map(Number); const now = new Date();
	if (now.getHours() * 60 + now.getMinutes() < (hh || 0) * 60 + (mm || 0)) return;
	if (ls(p, LS_DAY) === day()) return;
	const n = dueToday(); ls(p, LS_DAY, day());
	if (!n) return;
	const tc = todayCounts();
	const msg = `${n} kartu menunggu diulang${tc.rev ? ` · hari ini sudah ${tc.rev}` : ""}. Beberapa menit sekarang menjaga ingatan tetap kuat 💪`;
	if (!(s.remind.sys && sysNotify("MedPro · Waktunya mengulang flashcard", msg, p))) clickable(`⏰ ${msg}`, p, undefined, 15000);
}
/** Angka kartu jatuh tempo di status bar (desktop). */
export function fcStatusBar(p: MedProPlugin) {
	const sb = p.addStatusBarItem(); sb.addClass("mp-status-fc"); sb.setAttr("aria-label", "Flashcard MedPro jatuh tempo"); sb.onclick = () => openStudio(p);
	const draw = () => { if (!fcLoaded()) { sb.style.display = "none"; return; } const n = dueToday(); sb.style.display = n ? "" : "none"; sb.setText(`🗂️ ${n}`); };
	p.register(onFc(draw)); p.registerInterval(window.setInterval(draw, 60000)); window.setTimeout(draw, 4000);
}
/** Berkas .ics berisi pengingat harian berulang (impor ke Google Calendar / Kalender HP). */
export async function icsExport(p: MedProPlugin): Promise<string | null> {
	const s = fcSet(); const [hh, mm] = (s.remind.time || "19:00").split(":").map(Number);
	const d = new Date(); d.setHours(hh || 19, mm || 0, 0, 0); if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
	const pad = (n: number) => String(n).padStart(2, "0");
	const dt = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
	const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
	const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MedPro//Flashcard//ID", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:medpro-flashcard-${stamp}@medpro`, `DTSTAMP:${stamp}`, `DTSTART:${dt}`, "DURATION:PT15M", "RRULE:FREQ=DAILY", "SUMMARY:🗂️ Ulang flashcard MedPro", "DESCRIPTION:Buka Obsidian › MedPro › Studio Flashcard lalu tekan Mulai belajar. 10–15 menit sehari cukup.", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Waktunya mengulang flashcard MedPro", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
	try {
		await ensureDir(p, fcDir(p)); const path = normalizePath(`${fcDir(p)}/pengingat-flashcard.ics`); await p.app.vault.adapter.write(path, ics);
		try { if (!Platform.isMobile) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "pengingat-flashcard-medpro.ics"; a.click(); } } catch { /* */ }
		return path;
	} catch (e) { console.error(e); return null; }
}
