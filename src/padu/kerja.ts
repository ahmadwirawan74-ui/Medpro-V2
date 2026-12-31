/** MedPro 10.1 — lembar "Lanjutkan pekerjaan": draf, hasil, tugas, dan sesi yang belum selesai dari semua modul, dengan satu tombol untuk melanjutkan. */
import type { HubView } from "../hub-view";
import { dsDrawer } from "../ui/ds";
import { baris, kosongT } from "./ruang";
import { pekerjaan, sesiTerhenti, type JKerja, type Kerja } from "./lanjut";
import { lamaTeks } from "./pasien";
const SAR: [string, string, (x: Kerja) => boolean][] = [["semua", "Semua", () => true], ["draf", "Draf", (x) => x.j === "draf"], ["hasil", "Hasil ditunggu", (x) => x.j === "hasil"], ["tugas", "Tugas", (x) => x.j === "tugas" || x.j === "kontrol"], ["tinjau", "Perlu ditinjau", (x) => x.j === "tinjau" || x.j === "tanya"], ["sesi", "Belajar dan latihan", (x) => x.j === "sesi"]];
/** Satu baris pekerjaan. Tugas diselesaikan di tempat; yang lain membuka tempat kerjanya. */
export function barisKerja(w: HTMLElement, x: Kerja, usai: (tetap: boolean) => void) { const r = baris(w, { ic: x.ic, t: x.t, s: `${x.s.replace(/\.$/, "")}${x.j === "draf" ? `${x.s ? ". " : ""}Diubah ${lamaTeks(x.at)}` : ""}`, tone: x.tone, st: x.st, aksi: [x.aksi, () => { if (x.j === "tugas") { x.go(); usai(true); } else { usai(false); x.go(); } }] }); r.dataset.id = x.id; return r; }
export function bukaKerja(h: HubView, saring = "semua") {
	dsDrawer(h.contentEl, "Lanjutkan pekerjaan", (b, tutup) => {
		b.addClass("mp-pd", "mp-pd-kj"); let s = SAR.some((x) => x[0] === saring) ? saring : "semua"; const ch = b.createDiv("mp-pd-ch"), w = b.createDiv();
		const gambar = () => { const L = pekerjaan(h); ch.empty(); for (const [id, n, f] of SAR) { const j = L.filter(f).length; if (!j && id !== "semua" && id !== s) continue; const c = ch.createEl("button", { cls: "mp-pd-cp" + (id === s ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(id === s) } }); c.createSpan({ text: n }); c.createEl("small", { text: String(j) }); c.onclick = () => { s = id; gambar(); }; } w.empty(); const X = L.filter(SAR.find((x) => x[0] === s)![2]); if (!X.length) kosongT(w, s === "semua" ? "Tidak ada pekerjaan yang tertunda. Draf, hasil yang ditunggu, dan tugas akan muncul di sini." : s === "hasil" ? "Tidak ada hasil yang terlambat atau belum ditinjau." : "Tidak ada yang tertunda di sini."); for (const x of X.slice(0, 60)) barisKerja(w, x, (tetap) => { if (tetap) gambar(); else tutup(); }); if (X.length > 60) w.createEl("p", { cls: "mp-pd-ku", text: `${X.length - 60} lainnya muncul setelah yang di atas selesai.` }); }; gambar();
	});
}
export type { JKerja };
/** Latihan yang terhenti dilanjutkan tepat di tempatnya; bila tidak ada, dibuka rencana latihan hari ini. */
export function lanjutLatihan(h: HubView) { const d = sesiTerhenti(h).find((x) => x.id === "latihan"); if (d) { d.go(); return; } void import("../rehab/studio/inti").then((m) => { m.S9(h).mode = "p"; if (h.page !== "mrehab") h.navigate("mrehab"); m.pergi9(h, { b: "ringkas", s: "", a: "" }); }); }
