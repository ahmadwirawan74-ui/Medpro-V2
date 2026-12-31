/** MedPro 10.1 — Tentang MedPro: versi, jumlah isi yang dihitung dari data, status telaah, dan jalan ke dokumen lisensi. */
import type { HubView } from "../hub-view";
import { ALATS } from "../instruments/core/daftar";
import { KALK } from "../kalk/def";
import { DISEASES } from "../med-dis";
import { DRUGS } from "../med-data";
import { dsDrawer } from "../ui/ds";
import { btn } from "../ui/kit8";
import { registri } from "./modul";
export function bukaTentang(hub: HubView) {
	dsDrawer(hub.contentEl, "Tentang MedPro", (b, tutup) => { b.addClass("mp-pd-tt"); b.createEl("p", { text: `MedPro All In One versi ${hub.plugin.manifest.version}. Plugin Obsidian untuk dokter dan mahasiswa kedokteran, dibuat oleh ${hub.plugin.manifest.author}.` });
		const d = b.createEl("dl"); for (const [k, v] of [["Halaman", registri().size], ["Materi penyakit", DISEASES.length], ["Obat", DRUGS.length], ["Kalkulator dan skor", KALK.length], ["Alat pemeriksaan", ALATS.length]] as [string, number][]) { d.createEl("dt", { text: k }); d.createEl("dd", { text: v.toLocaleString("id-ID") }); }
		b.createEl("h3", { text: "Status isi" }); b.createEl("p", { text: "Isi disusun dari pedoman dan buku ajar yang disebut di tiap halaman, dan belum ditelaah klinisi di luar pengembang. Hitungan membantu menimbang, bukan memutuskan. Keputusan klinis tetap pada dokter yang memeriksa." }); b.createEl("h3", { text: "Data Anda" }); b.createEl("p", { text: "Data pasien disimpan di perangkat ini, di berkas data plugin. Tidak ada yang dikirim kecuali Anda sendiri mengaktifkan sinkron atau membagikannya." });
		const a = b.createDiv("mp-acts"); btn(a, "Sumber isi", "library", () => { tutup(); hub.navigate("mrujukan"); }, "soft", { sm: true }); btn(a, "Paket dan lisensi aset", "boxes", () => { tutup(); hub.navigate("mmodul"); }, "soft", { sm: true }); btn(a, "Akun dan lisensi", "badge-check", () => { tutup(); hub.plugin.openSettings(); }, "", { sm: true }); });
}
