/** Alat Pemeriksaan — widget Beranda ringkas. Hasil terbaru ditampilkan tanpa identitas pasien. */
import { chip, dsDrawer, pane, type HubView } from "../../f9/dasar";
import { ALATS, alatIP, cariAlat } from "../core/daftar";
import { devAda, siapAlat } from "../core/perangkat";
import { terkalibrasi } from "../core/kalibrasi";
import { S, simpanS } from "../core/simpan";
import type { Alat } from "../core/tipe";
import { lanjutSesi } from "../lintas/sesi";
import { adaIkon } from "./ikon";
import { cepat } from "./alur";
import { buka } from "./beranda";
import { btn, fmtV, ib, icon, ikonIP, KATN, ket, N, status, tgl, warnaAlat } from "./umum";
const BAWAAN = ["napas", "infus", "visus", "ketuk", "gonio", "luka"];
export function wAlatPeriksa(h: HTMLElement, { hub }: { hub: HubView }) {
	const s = S(hub), ke = (p: Partial<typeof N>) => { Object.assign(N, p); hub.navigate("malat" as never); }, b = pane(h, { title: "Alat pemeriksaan", icon: "scan-search", right: (r) => { ib(r, "sliders-horizontal", "Pilih alat yang ditampilkan", () => atur()); ib(r, "arrow-right", "Buka semua alat", () => ke({ v: "beranda", id: "", r: "" })); } }).createDiv("mp-9-w mp-ip mp-ip-w"); const draf = s.draf ? alatIP(s.draf.alat) : null, se = s.sesi?.L.some((x) => x.st === "belum") ? s.sesi : null; if (draf || se) btn(b, draf ? `Lanjutkan ${draf.t}` : `Lanjutkan ${se!.nama}`, "play", () => { if (draf) ke({ v: "alat", id: draf.id }); else { hub.navigate("malat" as never); lanjutSesi(hub); } }, "soft", { sm: true });
	const w = b.createDiv("sb sb-cari"); icon(w, "search", 15); const q = w.createEl("input", { type: "search", attr: { placeholder: "Cari alat", "aria-label": "Cari alat pemeriksaan" } }), g = b.createDiv("g"); const L = (): Alat[] => { const v = q.value.trim(); if (v) return cariAlat(v, (k) => KATN[k].t).slice(0, 6); const id = s.widget?.length ? s.widget : [...new Set([...s.fav, ...s.akhir, ...BAWAAN])]; return id.map(alatIP).filter((a): a is Alat => !!a).slice(0, 6); };
	const gbr = () => { g.empty(); const D = devAda(), A = L(); if (!A.length) ket(g, "Tidak ada alat yang cocok"); for (const a of A) { const c = g.createDiv("c"); c.style.setProperty("--c", warnaAlat(a)); const x = c.createEl("button", { cls: "u", attr: { type: "button", title: a.d } }); ikonIP(x, adaIkon(a.id) ? a.id : `k_${a.kat}`, 26); x.createSpan({ text: a.t }); if (D && siapAlat(hub, a, D) === "tiada") x.addClass("is-no"); x.onclick = () => { if (a.buka) buka(hub, a); else ke({ v: "alat", id: a.id }); }; if (!a.buka && !a.lama) { const z = c.createEl("button", { cls: "p", attr: { type: "button", "aria-label": `Pemeriksaan cepat ${a.t}` } }); icon(z, "zap", 13); z.onclick = () => { hub.navigate("malat" as never); cepat(hub, a.id); }; } } }; q.oninput = gbr; q.onkeydown = (e) => { if (e.key === "Enter" && L()[0]) { const a = L()[0]; if (a.buka) buka(hub, a); else ke({ v: "alat", id: a.id }); } }; gbr();
	const kk = b.createDiv("k"); status(kk, terkalibrasi(hub) ? "green" : "amber", terkalibrasi(hub) ? "Layar terkalibrasi" : "Layar belum dikalibrasi"); const r = s.H.find((x) => !x.demo), ra = r && alatIP(r.alat); if (r && ra) { const n = r.N.find((x) => x.utama) ?? r.N[0], x = kk.createEl("button", { cls: "h", attr: { type: "button" } }); x.setText(`${ra.t}: ${fmtV(n)}, ${tgl(r.t, true)}`); x.onclick = () => ke({ v: "riwayat", id: "", r: r.id }); }
	const atur = () => dsDrawer(hub.contentEl, "Alat di widget", (d) => { ket(d, "Pilih paling banyak enam. Kosongkan untuk memakai favorit dan yang terakhir dipakai."); const c = d.createDiv("mp-9-chips"), f = () => { c.empty(); for (const a of ALATS) { const on = !!s.widget?.includes(a.id); chip(c, a.t, on, () => { const W = s.widget ?? []; s.widget = on ? W.filter((x) => x !== a.id) : W.length < 6 ? [...W, a.id] : W; simpanS(hub); f(); gbr(); }); } }; f(); });
}
