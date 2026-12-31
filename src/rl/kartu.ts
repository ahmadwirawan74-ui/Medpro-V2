/** MedPro 12 — kartu visual Radiologi dan Alat Medis sebagai sumber di Studio Flashcard (jadwal FSRS yang sama, tidak ada mesin kedua). */
import type { FcItem } from "../fc/types";
import { gRL, type KartuRL, type ModulRL } from "./inti";
import type { HubView } from "./dasar";
export function rlItems(hub: HubView, m?: ModulRL | ""): FcItem[] {
	return gRL(hub).K.filter((k) => !m || k.m === m).map((k, i): FcItem => ({ id: `rl:${k.id}`, src: "rl", grp: k.m === "rad" ? "Radiologi" : "Alat medis", ord: i, kind: k.m === "rad" ? "Citra" : "Alat medis", img: true, ctx: k.m === "rad" ? "Radiologi" : "Alat medis", dz: k.dz ? [k.dz] : undefined, face: (h, r) => wajah(hub, h, k, r), say: () => [k.q, k.a], open: () => { if (k.m === "rad") void import("../rad/halaman").then((x) => x.bukaTemuan(hub, k.tem ?? "", k.o)); else void import("../il/pintu").then((x) => x.bukaAlatId(hub, k.o)); } }));
}
/** Gambar dulu, lalu penjelasan. Nama tidak ada di sisi depan maupun di teks alternatifnya. */
function wajah(hub: HubView, h: HTMLElement, k: KartuRL, buka: boolean) {
	h.addClass("mp-rl-kartu"); const g = h.createDiv("g"); g.createDiv({ cls: "q", text: k.q }); const c = g.createEl("canvas", { attr: { role: "img", "aria-label": k.m === "rad" ? "Citra kartu" : "Alat pada kartu" } }); c.width = c.height = 320;
	if (k.m === "rad") void (async () => { const [{ kasusR }, { siapkanPaket }, { gambarKecil }] = await Promise.all([import("../rad/kasus"), import("../rad/paket"), import("../rad/penampil")]); await siapkanPaket(hub); const x = kasusR(k.o); if (!x) { g.createEl("small", { text: "Citra kartu ini sudah dihapus." }); return; } try { const st = await x.buka(); if (!c.isConnected) return; const p = k.ps as { s?: number; i?: number; w?: number; l?: number } | undefined; gambarKecil(c, st, { sisi: 320, s: p?.s, i: p?.i, w: p?.w, l: p?.l, acuan: buka }); c.addClass("is-ada"); } catch { g.createEl("small", { text: "Paket citranya belum terpasang di perangkat ini." }); } })();
	else void import("../il/kartu").then((m) => m.gambarKartu(hub, c, k, buka)); if (buka) h.createDiv({ cls: "mp-fc-a j", text: k.a });
}
