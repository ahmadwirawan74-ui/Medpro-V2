/** Widget Beranda 7.x–9.x tetap bisa dipakai di kisi baru. Isinya tidak diubah; hanya diberi bingkai dan ukuran kisi. */
import type { HubView } from "../hub-view";
import { homeMode } from "../shell/mode";
import { WIDGETS } from "../home/registri";
import type { Cat, Widget } from "../home/ruang";
import type { Kat, Uk, Widget10 } from "./core/tipe";
import { tertutup } from "./rupa/bagian";
const K: Record<Cat, Kat> = { esensial: "pribadi", belajar: "pendidikan", klinis: "klinis", referensi: "pendidikan", interaktif: "interaktif", produktif: "produktif", statistik: "pendidikan", hiburan: "interaktif" };
/** Sudah digantikan widget baru yang fungsinya sama; tetap dikenal supaya susunan lama utuh, tetapi tidak ditawarkan dua kali. */
export const GANTI: Record<string, string> = { today: "agenda", review: "kartu", soal: "kuis", ekg: "ekg", dzhari: "dzhari", obathari: "obathari", tip: "mutiara", jaga: "sif", tugas: "tugas", pasien: "pasien", radhari: "radiologi", alathari: "rlalat", alatperiksa: "instrumen", darurat: "gawat", pomodoro: "fokus", cari: "cari", note: "catatan", baru: "terakhir", heat: "kebun", prestasi: "capaian", sapa: "today", calc: "kalk", klrotasi: "magang", kalender: "agenda", rehab: "latihan", tubuh: "anatomi", atlas: "anatomi" };
/** Ubin nonklinis yang tetap memuat tugas atau jadwal pasien; ikut tertutup pada mode presentasi. */
const PRIBADI = new Set(["today", "jaga", "kalender", "baru", "sapa"]), pribadi = (w: Widget) => w.cat === "klinis" || w.id.startsWith("kl") || PRIBADI.has(w.id);
const ukur = (w: Widget): Uk[] => { const S = new Set<Uk>(); for (const s of w.sizes ?? [w.size]) for (const u of ({ xs: ["2x2"], s: ["4x2"], m: ["4x3", "4x4"], w5: ["4x4"], l: ["6x3", "6x4"], w7: ["6x4"], xl: ["6x4", "8x4"] } as Record<string, Uk[]>)[s] ?? []) S.add(u); return [...S]; };
export function widgetLama(h: HubView): Widget10[] {
	return WIDGETS(h).map((w) => { const uk = ukur(w); return { id: "lama:" + w.id, t: w.t, ket: w.desc, ik: w.tile ?? "kotak", ig: "layout-grid", kat: K[w.cat ?? "esensial"], warna: w.color ?? "#2f6fed", uk, awal: uk.includes("4x3") ? "4x3" : uk[0], lama: true, genting: !!w.alert, peka: w.cat === "klinis", polos: true, render: (k) => { if (pribadi(w) && tertutup(k, w.t)) return; const b = k.el.createDiv("mp-w10-lm mp-hw-w"); b.addClass(k.w >= 6 ? "is-l" : "is-m"); const i = b.createDiv("mp-hw-b"), m = homeMode(k.hub); w.render(i, { hub: k.hub, mode: m, clinic: m === "clinic" || w.modes?.[0] === "clinic", narrow: k.bentuk === "hp" }); } } satisfies Widget10; });
}
