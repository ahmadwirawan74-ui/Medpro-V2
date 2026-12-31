/** MedPro 10.1 — penjelajah penyakit: susunan bagian, ikhtisar klinis, dan alat terkait untuk satu materi penyakit. */
import type { HubView } from "../hub-view";
import { deretKaitan, kaitanDx, obatPenyakit } from "../padu/kaitan";
import type { Disease } from "../med-dis";
import { redFlags } from "../dz-extra";
import { PLUS } from "../dz-plus-all";
import { gbr } from "../ui/gbr";
import { ikhtisarKartu, type Grup } from "../ui/jangkar";
/** Urutan bagian: dari depan pasien, ke materi, lalu ke latihan dan sumber. */
export const GRUP: Grup[] = [{ id: "alur", t: "Alur klinis", b: ["alur", "ws"] }, { id: "materi", t: "Materi", b: ["buku", "ringkas", "dalaman"] }, { id: "dx", t: "Diagnosis", b: ["dx"] }, { id: "tx", t: "Tata laksana", b: ["tx", "rx", "obat"] }, { id: "lihat", t: "Mekanisme dan gambar", b: ["pato", "foto", "graf"] }, { id: "khusus", t: "Pasien dan edukasi", b: ["pop", "pasien"] }, { id: "latih", t: "Latihan", b: ["quiz", "poin"] }, { id: "sumber", t: "Catatan dan sumber", b: ["rn", "epi", "src"] }];
export const IKON_DZ: Record<string, string> = { alur: "alur", ws: "clipboard", buku: "book", ringkas: "dokumen", dx: "target", tx: "farmasi", rx: "rx", obat: "capsule", pato: "dna", foto: "gambar", graf: "graf", pop: "keluarga", pasien: "pesan", quiz: "kuis", poin: "ide", rn: "catatan", epi: "peta", src: "rak", dalaman: "ide" };
export function ikhtisar(h: HubView, el: HTMLElement, d: Disease, ke: (id: string) => void) {
	const src = d.src?.length ? `Sumber materi: ${d.src.slice(0, 2).join("; ")}${d.src.length > 2 ? `, dan ${d.src.length - 2} lainnya` : ""}` : "";
	ikhtisarKartu(h, el, [{ t: "Temuan penting", ic: "stethoscope", L: d.klinis, ke: "dx" }, { t: "Tanda bahaya", ic: "igd", L: redFlags(d), ke: "alur", nada: "red", ket: PLUS[d.id]?.rf ? "segera ditangani atau dirujuk" : "dari kriteria rujukan" }, { t: "Cara memastikan", ic: "target", L: d.dx, ke: "dx" }, { t: "Tata laksana ringkas", ic: "farmasi", L: d.farm.length ? d.farm.slice(0, 5) : d.non.slice(0, 4), ke: "tx" }], ke, { awal: d.def, akhir: src });
}
/** Alat, obat, dan materi yang berhubungan dengan penyakit ini, dari satu peta relasi yang diperiksa otomatis. */
export function terkait(h: HubView, el: HTMLElement, d: Disease) { const L = kaitanDx({ id: d.id, icd: d.icd, name: d.name }), O = obatPenyakit(h, d); if (!L.length && !O.length) return; const w = el.createDiv("mp-jz-tk mp-pd"); if (L.length) deretKaitan(h, w, L, { judul: "Alat dan materi terkait", maks: 6 }); if (O.length) { const r = w.createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": "Obat dalam materi ini" } }); r.createSpan({ cls: "l", text: "Obat dalam materi" }); for (const x of O.slice(0, 6)) { const b = r.createEl("button", { cls: "mp-pd-kp", attr: { type: "button" } }); gbr(b, "farmasi", 20); b.createSpan({ text: x.t }); b.onclick = x.go; } } }
