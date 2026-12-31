/** MedPro 10.1 — penjelajah pemeriksaan fisik: susunan bagian materi, ikhtisar, dan peninjauan contoh dokumentasi sebelum masuk ke catatan pasien. */
import type { HubView } from "../hub-view";
import { cpptPrefill } from "../med-cppt";
import type { PfMat } from "../med-pf-skdi";
import { pidAktif } from "../padu/pasien";
import { dsDrawer } from "../ui/ds";
import { ikhtisarKartu, type Grup } from "../ui/jangkar";
import { btn } from "../ui/kit8";
export const GRUP_PF: Grup[] = [{ id: "langkah", t: "Langkah", b: ["alur", "langkah"] }, { id: "materi", t: "Materi", b: ["buku"] }, { id: "temuan", t: "Temuan", b: ["temuan"] }, { id: "pasien", t: "Samping pasien", b: ["samping", "doc"] }, { id: "latih", t: "Latihan", b: ["latih"] }, { id: "terkait", t: "Kompetensi dan terkait", b: ["skdi"] }];
export const IKON_PF: Record<string, string> = { buku: "book", alur: "alur", latih: "osce", langkah: "checklist", temuan: "cari", doc: "tulis", skdi: "medali", samping: "bed" };
export function ikhtisarPf(h: HubView, el: HTMLElement, x: PfMat, ke: (id: string) => void) {
	ikhtisarKartu(h, el, [{ t: "Alat", ic: "kotakalat", L: x.tools.length ? x.tools : ["Tangan pemeriksa"] }, { t: "Poin kunci", ic: "star", L: x.key, ke: "latih" }, { t: "Temuan normal", ic: "shield", L: x.normal, ke: "temuan" }, { t: "Temuan abnormal", ic: "igd", L: x.abn.map(([a, b]) => `${a}: ${b}`), ke: "temuan" }], ke);
}
/** Angka pada contoh dikosongkan supaya tidak terbawa sebagai hasil pemeriksaan pasien. */
export const kosongkanAngka = (t: string): string => t.replace(/\bE\d\s*V\d\s*M\d\b/g, "E… V… M…").replace(/(?<![A-Za-z\d…])\d+(?:[.,/]\d+)*(?![\d]*[A-Za-z]*\d)/g, "…");
/** Contoh dokumentasi tidak pernah langsung masuk ke rekam: ditinjau dan disesuaikan dulu. */
export function dokumentasiKeCppt(h: HubView, nama: string, teks: string, contoh: boolean) {
	if (!contoh) { cpptPrefill(h, { o: teks }); return; }
	dsDrawer(h.contentEl, "Sesuaikan dengan temuan pasien", (b, tutup) => {
		b.addClass("mp-pfx-tj"); b.createEl("p", { text: `Ini contoh tulisan untuk ${nama.toLowerCase()}, bukan hasil pemeriksaan. Angkanya sudah dikosongkan. Ubah atau hapus kalimat yang tidak Anda periksa.` });
		const ta = b.createEl("textarea", { cls: "mp-ds-input", attr: { rows: "8", title: "Hasil pemeriksaan" } }); ta.value = kosongkanAngka(teks); const w = b.createEl("p", { cls: "ket", attr: { "aria-live": "polite" } }), a = b.createDiv("a"), ok = btn(a, pidAktif(h) ? "Masukkan ke draf CPPT" : "Lanjut pilih pasien", "clipboard-plus", () => { tutup(); cpptPrefill(h, { o: ta.value.trim() }); }, "primary"); btn(a, "Batal", "", () => tutup());
		const cek = () => { const n = (ta.value.match(/…/g) ?? []).length; ok.disabled = !ta.value.trim() || n > 0; w.setText(n ? `${n} bagian masih kosong. Isi angkanya atau hapus kalimatnya.` : ""); }; ta.oninput = cek; cek();
	});
}
