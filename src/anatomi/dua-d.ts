/** Anatomy Lab tanpa WebGL: pencarian, kartu bacaan, dan materi tetap bisa dipakai. */
import type { HubView } from "../hub-view";
import { aid } from "../aid/index";
import { cariSemua } from "./cari-bantu";
import { tmeta, topicBody } from "../anat3/topics";
import { TOPICS } from "../anat3d-content";
import { note } from "../kit";
import { btn, search } from "../ui/kit8";
import { namaK, namaU } from "./tampil";
/** Materi per topik sebagai bacaan. Tidak memerlukan model tubuh maupun WebGL. */
export function daftarBaca(hub: HubView, h: HTMLElement) {
	const c = h.createDiv("mp-al-baca"); c.createEl("h3", { text: "Materi per topik" }); c.createDiv({ cls: "kt", text: `${TOPICS.length} topik dengan kaitan klinis, penyakit terkait, dan cara memeriksanya. Bisa dibaca tanpa model 3D.` });
	const tulis = (q: string) => { l.empty(); const w = q.toLowerCase().trim(), G = new Map<string, typeof TOPICS>(); for (const t of TOPICS) if (!w || `${t.name} ${t.latin}`.toLowerCase().includes(w)) (G.get(t.topic) ?? G.set(t.topic, []).get(t.topic)!).push(t); for (const L of G.values()) { l.createDiv({ cls: "mp-al-j", text: tmeta(L[0]).name }); for (const t of L) { const d = l.createEl("details", { cls: "mp-al-lp" }); d.createEl("summary", { text: t.name }); d.addEventListener("toggle", () => { if (d.open && d.childElementCount < 2) topicBody(hub, d.createDiv("b"), t, false); }); } } if (!G.size) l.createDiv({ cls: "kt", text: "Tidak ada materi dengan nama itu." }); };
	search(c, "Cari materi", "", tulis); const l = c.createDiv(); tulis("");
}
export function tanpa3D(hub: HubView, h: HTMLElement, coba?: () => void) {
	const c = h.createDiv("mp-al-2d"); note(c, "Tampilan 3D (WebGL) sedang tidak bisa dijalankan di perangkat ini. Pencarian, keterangan struktur, dan materi tetap tersedia.", "amber", "monitor-off"); if (coba) btn(c, "Coba tampilkan 3D lagi", "rotate-ccw", coba, "", { sm: true }); const i = c.createEl("input", { type: "search", cls: "sr", attr: { placeholder: "Cari struktur", "aria-label": "Cari struktur" } }), l = c.createDiv("mp-al-kt");
	i.oninput = () => { l.empty(); const C = i.value.trim().length > 1 ? cariSemua(i.value, 12) : null; if (C?.belum) l.createDiv({ cls: "kt", text: `${C.belum} belum ada di data model.` }); if (C?.model) l.createDiv({ cls: "kt", text: `${C.model.n} ada di model ${C.model.j === "f" ? "perempuan" : "laki-laki"}.` }); for (const x of C ? [...C.pas, ...C.lain] : []) { const a = aid(x.o.base), d = l.createEl("details", { cls: "mp-al-lp" }); d.createEl("summary", { text: namaU(x.o.base) }); const b = d.createDiv("b"); b.createDiv({ cls: "la", text: namaK(x.o.base) }); for (const t of [a?.d, a?.o && `Origo: ${a.o}`, a?.i && `Insersio: ${a.i}`, a?.v && `Persarafan: ${a.v}`, a?.a && `Aksi: ${a.a}`, a?.k && `Kaitan klinis: ${a.k}`]) if (t) b.createEl("p", { text: t }); } }; daftarBaca(hub, c.createDiv());
}
