/** Alat Pemeriksaan (Diagnostic Toolkit) — pintu masuk halaman. Alat, kamera, mikrofon, dan sensor baru disiapkan saat pengguna membukanya. */
import type { HubView } from "../hub-view";
import { alatIP } from "./core/daftar";
import { tutupSemua } from "./core/media";
import { halAlat, lepasHasil } from "./ui/alur";
import { halBeranda, kepalaUtama } from "./ui/beranda";
import { halKalibrasi } from "./ui/kalibrasi";
import { halPerangkat } from "./ui/perangkat";
import { halRiwayat } from "./ui/riwayat";
import { ib, ikonIP, N, pergi, warnaAlat } from "./ui/umum";
import { halRemote } from "./lintas/remote";
import { halSesi } from "./lintas/sesi";
export function renderAlatPeriksa(hub: HubView, el0: HTMLElement) {
	tutupSemua(); const el = el0.createDiv("mp-9 mp-ip"); if (N.v === "alat") { const a = alatIP(N.id); if (a?.lama) { el.style.setProperty("--c", warnaAlat(a)); el.addClass("mp-k"); const h = el.createDiv("mp-ip-kp"); ib(h, "arrow-left", "Semua alat", () => pergi(hub, { v: "beranda", id: "" })); ikonIP(h.createDiv("i"), a.id, 30); const t = h.createDiv("t"); t.createEl("h2", { text: a.t }); t.createDiv("b").createSpan({ text: a.d }); ib(h.createDiv("r"), "ruler", "Kalibrasi layar", () => pergi(hub, { v: "kal" })); a.lama(el.createDiv(), hub); return; } if (a?.mulai) { halAlat(hub, el, a); return; } N.v = "beranda"; }
	lepasHasil(); if (N.v === "banding" || N.v === "ulang") N.v = "riwayat"; kepalaUtama(hub, el); ({ beranda: halBeranda, riwayat: halRiwayat, sesi: halSesi, remote: halRemote, kal: halKalibrasi, dev: halPerangkat } as Record<string, (h: HubView, e: HTMLElement) => void>)[N.v]?.(hub, el);
}
