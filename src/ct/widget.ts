/** MedPro 8 — widget Beranda untuk alat klinis: timer berjalan, balans cairan pasien, pintasan alat, dan kartu darurat anak yang disematkan. */
import { bukaAlat } from "./dwi";
import type { Ctx } from "../home/ruang";
import type { HubView } from "../hub-view";
import { modColor, modIcon } from "../shell/modul";
import { btn, icon, line, pane, status } from "../ui/kit8";
import { ALAT, alatById } from "./alat";
import { angka } from "./angka";
import { balansRingkas } from "./balans";
import { waktuPendek } from "./grafik";
import { jenisT, keadaan } from "./inti-timer";
import { pasienAktif, umum } from "./simpan";
import { dengarTimer, timerAktif } from "./timer";
import { saatLepas } from "../ui/lepas";

/** Timer klinis: diperbarui sendiri tanpa menggambar ulang beranda. */
export function wTimer(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Timer klinis", icon: "jamklinis", right: (r) => btn(r, "Buka", "arrow-right", () => hub.navigate("mtimer"), "ghost", { sm: true }) }), box = b.createDiv();
	const gambar = () => { if (!box.isConnected) { off(); window.clearInterval(id); return; } box.empty(); const kini = Date.now(), A = timerAktif(hub).filter((t) => t.status === "jalan").sort((x, y) => (x.dueAt ?? 9e15) - (y.dueAt ?? 9e15)); if (!A.length) { box.createDiv({ cls: "mp-k-hint", text: "Tidak ada timer berjalan." }); btn(box, "Timer baru", "plus", () => hub.navigate("mtimer"), "", { sm: true }); return; }
		const lambat = A.filter((t) => keadaan(t, kini) === "terlambat"); if (lambat.length) status(box, "red", `${lambat.length} timer terlambat`);
		for (const t of A.slice(0, 5)) { const k = keadaan(t, kini); line(box, { icon: jenisT(t.jenis).ic, t: t.title, s: t.dueAt ? `${waktuPendek(t.dueAt)}${k === "terlambat" ? " · terlambat" : ""}` : "stopwatch", right: (r) => { if (k === "terlambat") status(r, "red", "terlambat"); else if (k === "segera") status(r, "amber", "segera"); }, on: () => hub.navigate("mtimer") }); } };
	const off = dengarTimer(gambar), id = window.setInterval(() => { if (!document.hidden) gambar(); }, 3e4); gambar(); saatLepas(box, () => { window.clearInterval(id); off(); });
}
/** Balans cairan pasien yang dipantau. */
export function wBalans(h: HTMLElement, { hub }: Ctx) {
	const b = pane(h, { title: "Monitoring cairan", icon: "balans", right: (r) => btn(r, "Buka", "arrow-right", () => hub.navigate("mbalans"), "ghost", { sm: true }) }), L = balansRingkas(hub);
	if (!L.length) { b.createDiv({ cls: "mp-k-hint", text: "Belum ada pasien dengan monitoring cairan berjalan." }); btn(b, "Mulai monitoring", "plus", () => hub.navigate("mbalans"), "", { sm: true }); return; }
	for (const x of L.slice(0, 5)) line(b, { icon: "balans", t: x.n, s: x.s, right: (r) => { if (x.tone) status(r, x.tone, x.tone === "red" ? "urine rendah" : "perhatikan"); }, on: () => hub.navigate("mbalans") });
}
/** Pintasan alat klinis: favorit lalu yang sering dipakai. */
export function wAlat(h: HTMLElement, { hub }: Ctx) {
	const u = umum(hub), b = pane(h, { title: "Alat klinis", icon: "kotakalat", right: (r) => btn(r, "Semua", "arrow-right", () => hub.navigate("mklinis"), "ghost", { sm: true }) });
	const pin = u.pin.map((x) => alatById(x)).filter(Boolean), fav = u.fav.map((x) => alatById(x)).filter(Boolean), sering = [...ALAT].filter((a) => (u.n[a.id] ?? 0) > 0).sort((x, y) => (u.n[y.id] ?? 0) - (u.n[x.id] ?? 0));
	const L = [...new Set([...pin, ...fav, ...sering, ...ALAT.slice(0, 6)])].slice(0, 8), g = b.createDiv("mp-hw-alat");
	for (const a of L) { if (!a) continue; const x = g.createEl("button", { cls: "t", attr: { type: "button" } }); x.style.setProperty("--mp-mod", modColor(a.id)); icon(x.createSpan("ic"), modIcon(a.id), 19); x.createSpan({ cls: "n", text: a.t }); x.onclick = () => bukaAlat(hub, a.id); }
	const p = pasienAktif(hub); if (p) b.createDiv({ cls: "mp-k-hint", text: `Pasien aktif: ${p.name}` });
}
/** Ringkasan singkat untuk angka di samping sapaan. */
export const alatStat = (hub: HubView) => { const kini = Date.now(), A = timerAktif(hub).filter((t) => t.status === "jalan"), lambat = A.filter((t) => keadaan(t, kini) === "terlambat").length; return { n: A.length, lambat, teks: A.length ? `${A.length} timer${lambat ? `, ${lambat} terlambat` : ""}` : "" }; };
export const alatAngka = (hub: HubView) => angka(umum(hub).riw.length, 0);
