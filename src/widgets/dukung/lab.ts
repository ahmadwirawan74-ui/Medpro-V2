/** Lima widget Anatomy Lab. Di sini hanya daftarnya; isinya dimuat saat widget itu benar-benar dipasang, dan tidak satu pun membaca model 3D. */
import type { HubView, Page } from "../../hub-view"; import type { Uk, Widget10 } from "../core/tipe";
type Def = [id: string, t: string, ket: string, ik: string, ig: string, c: string, uk: Uk[], awal: Uk];
const D: Def[] = [
	["alhari", "Anatomi hari ini", "Satu struktur setiap hari dengan penjelasan dan kaitan klinisnya.", "anatomi", "person-standing", "#c2413a", ["4x2", "4x3", "6x2"], "4x3"],
	["alkuasa", "Penguasaan anatomi", "Berapa struktur yang sudah dikuasai, dari jawaban latihan Anda.", "statistik", "chart-column", "#2b8a4b", ["2x2", "4x2", "4x3"], "4x2"],
	["allanjut", "Lanjutkan anatomi", "Struktur yang terakhir dibuka dan sesi latihan terakhir.", "kompas", "history", "#2f6fed", ["4x2", "4x3"], "4x2"],
	["allemah", "Struktur lemah", "Yang paling sering salah atau sudah waktunya diulang.", "target", "target", "#c2660c", ["4x2", "4x3"], "4x3"],
	["altantang", "Tantangan anatomi", "Sepuluh soal yang sama untuk semua orang hari ini.", "trofi", "trophy", "#d08700", ["2x2", "4x2"], "4x2"],
];
export const LAB: Widget10[] = D.map(([id, t, ket, ik, ig, warna, uk, awal]) => ({ id, t, ket, ik, ig, warna, uk, awal, kat: "pendidikan", buka: "medanat" as Page, render: (k) => { k.el.addClass("mp-al-wd"); const gambar = () => void import("../../anatomi/widgetisi").then((m) => { if (!k.hidup()) return; k.el.empty(); m.isi(k, id); }).catch((e) => { console.error("Widget Anatomy Lab", id, (e as Error)?.message); }); gambar(); let t0 = Date.now(); return { segarkan: gambar, tampak: (y) => { if (y && Date.now() - t0 > 6e4) { t0 = Date.now(); gambar(); } } }; } })); export type { HubView };
