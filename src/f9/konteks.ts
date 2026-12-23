/** MedPro 9 — pintasan kontekstual: dari penyakit ke latihan dan alat yang terkait. Tidak pernah membawa data pasien. */
import type { Disease } from "../med-dis";
import { btn, gudang, simpan, type HubView } from "./dasar";
import { bukaFitur, setTab } from "./galeri";
import { FITUR } from "./katalog";
import { SKEN } from "./data/virtual";
import { bentuk } from "./virtual";
import { dariDz, type Peta } from "./petapikir";
import { dzStase, mulaiLisan, STASE } from "./lisan";
import { TUJU } from "./semesta";
import { uid } from "./dasar";
export function pintasDz(hub: HubView, h: HTMLElement, d: Disease) {
	const w = h.createDiv("mp-9-kx"); w.createDiv({ cls: "t", text: "Latih penyakit ini" }); const r = w.createDiv("mp-9-baris"), sk = SKEN.find((x) => x.dz === d.id);
	if (sk) btn(r, "Pasien virtual", "user", () => { const S = gudang<{ k: unknown; r: unknown[] }>(hub, "simulasi", "virtual", () => ({ k: null, r: [] })); S.k = bentuk(sk, sk.set[0]); setTab(hub, "mvpasien", "bebas"); simpan(hub); hub.navigate("mvpasien"); }, "soft", { sm: true });
	const st = STASE.find(([s]) => dzStase(s).some((x) => x.id === d.id)); if (st) btn(r, "Ujian lisan", "messages-square", () => { mulaiLisan(st[0], d.id); hub.navigate("mlisan"); }, "soft", { sm: true });
	btn(r, "Peta pikiran", "network", () => { const S = gudang<{ L: Peta[]; buka: string }>(hub, "konten", "petapikir", () => ({ L: [], buka: "" })), t = d.name.replace(/\s*\(.*$/, ""); let p = S.L.find((x) => x.t === t); if (!p) { p = { id: uid(), t, G: dariDz(d), ub: Date.now(), sulit: {}, lat: [] }; S.L.unshift(p); } S.buka = p.id; simpan(hub); hub.navigate("mpetapikir"); }, "soft", { sm: true });
	btn(r, "Hubungan materi", "share-2", () => { TUJU.id = `dz:${d.id}`; hub.navigate("msemesta"); }, "soft", { sm: true });
}
/** Hasil pencarian untuk 70 fitur; membuka tab yang tepat. */
export const cariFitur = (hub: HubView, q: string) => { const W = q.toLowerCase().split(/\s+/).filter(Boolean); return FITUR.filter((f) => W.every((w) => `${f.t} ${f.d}`.toLowerCase().includes(w))).sort((a, b) => Number(!a.t.toLowerCase().includes(W[0])) - Number(!b.t.toLowerCase().includes(W[0]))).slice(0, 5).map((f) => ({ f, go: () => bukaFitur(hub, f) })); };
