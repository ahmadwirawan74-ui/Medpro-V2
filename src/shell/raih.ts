/**
 * MedPro 11.0 — mode satu tangan di HP: tombol yang biasanya ada di bilah atas tersedia di dekat ibu jari, dan isi halaman bisa diturunkan
 * supaya bagian atasnya terjangkau. Dinyalakan di Pusat tampilan, di sisi kanan atau kiri.
 */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { pilihPasienPop } from "../padu/bilah";
import { ui } from "./prefs";

let HAL = "";
export function pasangRaih(hub: HubView, root: HTMLElement): void {
	root.querySelector(":scope > .mp-pd-raih")?.remove(); if (HAL !== hub.page) { HAL = hub.page; /* pindah halaman mengembalikan halaman ke tempatnya */ root.removeClass("mp-raih-turun"); } const s = ui(hub.plugin).raih, ada = !!s && root.hasClass("mp-narrow"); root.toggleClass("mp-ada-raih", ada); if (!ada) { root.removeClass("mp-raih-turun"); return; }
	const w = root.createDiv({ cls: `mp-pd-raih is-${s}`, attr: { role: "group", "aria-label": "Tombol satu tangan" } }), isi = w.createDiv("i"), u = w.createEl("button", { cls: "u", attr: { type: "button", "aria-expanded": "false", "aria-label": "Buka tombol satu tangan" } }); setIcon(u, "hand");
	const lipat = (v: boolean) => { w.toggleClass("is-buka", v); u.setAttr("aria-expanded", String(v)); u.setAttr("aria-label", v ? "Tutup tombol satu tangan" : "Buka tombol satu tangan"); setIcon(u, v ? "x" : "hand"); }, main = () => hub.tabs.cur.pane;
	const tb = (ic: string, t: string, f: (b: HTMLElement) => void, tetap = false) => { const b = isi.createEl("button", { attr: { type: "button", "aria-label": t } }); setIcon(b.createSpan("ic"), ic); b.createSpan({ text: t }); b.onclick = (e) => { e.stopPropagation(); f(b); if (!tetap) lipat(false); }; };
	const gambar = () => { isi.empty(); if (hub.tabs?.cur.back.length) tb("arrow-left", "Kembali", () => hub.back()); tb("user-round", "Pasien", () => pilihPasienPop(hub, u), false); tb("panel-right", "Panel cepat", () => hub.panel()); tb("star", hub.isFav(hub.page) ? "Hapus favorit" : "Favoritkan", () => hub.toggleFav(hub.page)); tb("arrow-up", "Ke atas", () => main().scrollTo({ top: 0, behavior: "smooth" })); tb(root.hasClass("mp-raih-turun") ? "chevrons-up" : "chevrons-down", root.hasClass("mp-raih-turun") ? "Naikkan halaman" : "Turunkan halaman", () => { const v = !root.hasClass("mp-raih-turun"); root.toggleClass("mp-raih-turun", v); if (v) main().scrollTo({ top: 0 }); }); };
	u.onclick = () => { const v = !w.hasClass("is-buka"); if (v) gambar(); lipat(v); };
	/* mengetuk ruang kosong di atas halaman yang sedang diturunkan mengembalikannya */ if (!root.dataset.raih) { root.dataset.raih = "1"; root.addEventListener("click", (e) => { if (e.target === root && root.hasClass("mp-raih-turun")) root.removeClass("mp-raih-turun"); }); }
}
