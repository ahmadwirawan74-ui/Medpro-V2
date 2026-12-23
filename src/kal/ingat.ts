/** Mesin pengingat. Hanya berjalan selama Obsidian terbuka; yang lewat saat tertutup dicatat sebagai terlewat, bukan dianggap sudah muncul. */
import { Notice } from "obsidian";
import type MedProPlugin from "../main";
import { agenda } from "../agenda";
import { play } from "../sound";
import { kal, tugas, zona, type Kal } from "./data";
import { dinas, hariIni, kejadian, kini, segar, tandai, Ubah, type Kej } from "./mesin";
import { hariKe, jamT, HARI, keEp, tambah, tglP } from "./waktu";
import type { JagaTask } from "../med-jaga";

export interface Butir { key: string; at: number; s: number; t: string; sub: string; kej?: Kej; tk?: JagaTask; menit: number; penting: boolean }
const LEWAT = 6 * 36e5;
/** semua pengingat pada rentang waktu, urut waktu muncul */
export function daftarIngat(p: MedProPlugin, dari: number, sampai: number): Butir[] {
	const t = hariIni(p), z = zona(p), k = kal(p), L: Butir[] = [], n = Math.ceil((sampai - Date.now()) / 864e5) + 8;
	for (const q of kejadian(p, tambah(t, -2), tambah(t, Math.max(2, n)))) { if (q.src !== "ev" || !q.rem.length || (q.st && ["selesai", "batal", "lewat"].includes(q.st))) continue; const s = q.hari ? keEp(q.d, 420, z) : q.s; for (const m of q.rem) { const at = s - m * 6e4; if (at >= dari && at <= sampai) L.push({ key: `${q.key}:${m}`, at, s, t: q.t, sub: kapan(p, q), kej: q, menit: m, penting: dinas(q) || q.ev?.pri === 1 }); } }
	for (const x of tugas(p)) if (!x.done && !x.arc && x.due) { const at = x.hari ? x.due + 420 * 6e4 : x.due; if (at >= dari && at <= sampai) { const pt = x.pid && k.set.nama ? pasien(p, x.pid) : ""; L.push({ key: `td:${x.id}:${x.due}`, at, s: at, t: x.pid && !k.set.nama ? "Tugas pasien jatuh tempo" : x.text, sub: [pt, x.pid && !k.set.nama ? "Buka Tugas untuk rinciannya" : "Tenggat tugas"].filter(Boolean).join(", "), tk: x, menit: 0, penting: x.pri === "tinggi" }); } }
	return L.sort((a, b) => a.at - b.at);
}
const pasien = (p: MedProPlugin, id: string) => { const q = (p.data.med as unknown as { cppt?: { patients?: { id: string; name: string; room?: string }[] } })?.cppt?.patients?.find((x) => x.id === id); return q ? `${q.name}${q.room ? ` (${q.room})` : ""}` : ""; };
function kapan(p: MedProPlugin, k: Kej) { const t = hariIni(p), h = k.d === t ? "Hari ini" : k.d === tambah(t, 1) ? "Besok" : k.d > t && k.d < tambah(t, 7) ? HARI[hariKe(k.d)] : tglP(k.d, { pendek: true }); return [k.hari ? h : `${h} ${jamT(k.m)}`, k.loc].filter(Boolean).join(", "); }
export const tenangKini = (p: MedProPlugin) => { const s = kal(p).set; if (!s.tenang || s.tenangA === s.tenangZ) return false; const m = kini(p).m; return s.tenangA < s.tenangZ ? m >= s.tenangA && m < s.tenangZ : m >= s.tenangA || m < s.tenangZ; };
export const izinSistem = (): "tidak" | "granted" | "denied" | "default" => (typeof Notification === "undefined" ? "tidak" : (Notification.permission as "granted"));
type Riw = Kal["ingat"][number];
const tulis = (p: MedProPlugin, x: Riw) => { const k = kal(p), i = k.ingat.findIndex((y) => y.k === x.k); if (i >= 0) k.ingat.splice(i, 1); k.ingat.unshift(x); if (k.ingat.length > 200) k.ingat.length = 200; };
export function tunda(p: MedProPlugin, key: string, menit: number) { const k = kal(p), at = Date.now() + menit * 6e4; k.tunda[key] = at; const r = k.ingat.find((x) => x.k === key); if (r) { r.st = "tunda"; r.at = at; } p.requestSave(); }
export function tandaiR(p: MedProPlugin, key: string, st: Riw["st"]) { const k = kal(p), r = k.ingat.find((x) => x.k === key); if (r) { r.st = st; delete r.at; } delete k.tunda[key]; p.requestSave(); }
/** cari kembali sumber sebuah pengingat dari kuncinya */
export function sumber(p: MedProPlugin, key: string): Butir | null { if (key.startsWith("td:")) { const x = tugas(p).find((t) => t.id === key.split(":")[1]); return x ? { key, at: x.due ?? 0, s: x.due ?? 0, t: x.text, sub: "", tk: x, menit: 0, penting: false } : null; } const i = key.lastIndexOf(":"), ek = key.slice(0, i), d = ek.slice(ek.lastIndexOf(":") + 1), q = /^\d{4}-/.test(d) ? kejadian(p, d, d).find((x) => x.key === ek) : null; return q ? { key, at: q.s, s: q.s, t: q.t, sub: kapan(p, q), kej: q, menit: +key.slice(i + 1), penting: false } : null; }
export function selesaikan(p: MedProPlugin, b: Butir) { const u = new Ubah(p, "tandai selesai"); if (b.kej) tandai(u, b.kej, "selesai"); else if (b.tk) u.simpan("td", { ...b.tk, done: true, doneAt: Date.now(), st: "selesai" } as JagaTask); u.selesai(); tandaiR(p, b.key, "selesai"); p.refreshViews(true); }
function munculkan(p: MedProPlugin, b: Butir, diam: boolean) {
	const k = kal(p), f = document.createDocumentFragment(), w = f.createDiv("mp-kal-ntf"); w.createDiv({ cls: "t", text: b.t }); if (b.sub) w.createDiv({ cls: "s", text: b.sub }); const q = w.createDiv("b"); const n = new Notice(f, 0); const T = (t: string, on: () => void) => { const e = q.createEl("button", { text: t, attr: { type: "button" } }); e.onclick = (x) => { x.stopPropagation(); on(); n.hide(); }; };
	T("Buka", () => { tandaiR(p, b.key, "tutup"); void bukaSumber(p, b); }); T("Tunda 10 mnt", () => tunda(p, b.key, 10)); T("Tunda 1 jam", () => tunda(p, b.key, 60)); T("Selesai", () => selesaikan(p, b)); T("Tutup", () => tandaiR(p, b.key, "tutup"));
	if (!diam && k.set.bunyi) play("chime"); if (!diam && agenda(p).sysNotif && izinSistem() === "granted") try { new Notification("MedPro", { body: `${b.t}\n${b.sub}`, tag: b.key }); } catch { /* perangkat menolak */ }
	tulis(p, { k: b.key, t: Date.now(), j: b.t, s: b.sub, st: "muncul" });
}
export async function bukaSumber(p: MedProPlugin, b: Butir) { const v = await p.open("magenda"); const { bukaBag, bukaTgl } = await import("./ui/halaman"); if (b.kej) bukaTgl(v, b.kej.d, "hari"); else bukaBag(v, "todo"); }
/** dipanggil saat mulai dan tiap 30 detik */
export function ingatTick(p: MedProPlugin) {
	const a = agenda(p), k = kal(p), now = Date.now(), tn = tenangKini(p); let ubah = false; const miss: Butir[] = [];
	for (const b of daftarIngat(p, now - 864e5, now)) { if (a.notified[b.key] || (b.tk && b.tk.notified && !k.tunda[b.key])) continue; if (now - b.at > LEWAT || (now - b.at > 9e5 && b.s < now - 36e5)) { a.notified[b.key] = now; if (b.tk) b.tk.notified = true; tulis(p, { k: b.key, t: b.at, j: b.t, s: b.sub, st: "terlewat" }); miss.push(b); ubah = true; continue; } if (tn && !b.penting) continue; a.notified[b.key] = now; if (b.tk) b.tk.notified = true; munculkan(p, b, tn); ubah = true; }
	for (const [key, at] of Object.entries(k.tunda)) if (at <= now) { if (tn) continue; delete k.tunda[key]; ubah = true; const b = sumber(p, key); if (b && !(b.kej?.st === "selesai" || b.tk?.done)) munculkan(p, b, false); }
	if (miss.length) new Notice(miss.length === 1 ? `Pengingat terlewat saat Obsidian tertutup: ${miss[0].t}` : `${miss.length} pengingat terlewat saat Obsidian tertutup. Lihat Pengingat di Kalender.`, 9000);
	for (const [q, t] of Object.entries(a.notified)) if (now - t > 30 * 864e5) { delete a.notified[q]; ubah = true; }
	if (ubah) { segar(); p.requestSave(); p.refreshViews(true); }
}
