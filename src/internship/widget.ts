/** MedPro 11 — dua belas widget internsip untuk Widget Studio. Di sini hanya daftarnya; isinya dimuat saat widget itu benar-benar dipasang, supaya Beranda tetap ringan. */
import type { HubView } from "../hub-view";
import type { Uk, Widget10 } from "../widgets/core/tipe";
type Def = [id: string, t: string, ket: string, ik: string, ig: string, c: string, uk: Uk[], awal: Uk, tab: string, v: string, tambahan?: Partial<Widget10>];
const D: Def[] = [
	["nsjalan", "Perjalanan internsip", "Hari yang sudah dijalani dan letak stase sekarang.", "rs", "route", "#4f46e5", ["4x2", "4x3", "6x2", "6x3"], "6x2", "ringkas", "perjalanan"],
	["nsmundur", "Hitung mundur internsip", "Sisa hari stase dan program.", "jampasir", "hourglass", "#7c3aed", ["2x2", "4x2"], "4x2", "ringkas", "mundur"],
	["nsrotasi", "Stase hari ini", "Unit, wahana, pendamping, dan stase berikutnya.", "igd", "hospital", "#0369a1", ["4x2", "4x3"], "4x3", "rs", ""],
	["nslog", "Kemajuan logbook", "Yang tercatat, terverifikasi, dan belum masuk.", "catatan", "notebook-pen", "#7c3aed", ["2x2", "4x2", "4x3"], "4x3", "log", ""],
	["nsverif", "Menunggu verifikasi", "Catatan yang perlu diajukan atau ditinjau pendamping.", "checklist", "badge-check", "#0f8a6d", ["4x2", "4x3"], "4x3", "log", "verif"],
	["nsradar", "Radar kompetensi", "Kelengkapan dokumentasi enam domain. Bukan nilai resmi.", "statistik", "radar", "#7c3aed", ["4x3", "4x4"], "4x4", "log", "kompetensi"],
	["nssif", "Giliran internsip", "Dinas hari ini dan berikutnya, serta kehadiran.", "jaga", "calendar-clock", "#c2660c", ["4x2", "4x3"], "4x3", "agenda", ""],
	["nsproyek", "Mini project", "Langkah yang sudah jalan dan tenggat terdekat.", "puzzle", "puzzle", "#0e8f9c", ["4x2", "4x3"], "4x3", "proyek", "studio"],
	["nsuang", "Keuangan internsip", "Masuk, keluar, dan selisih bulan ini.", "uang", "wallet", "#475f8f", ["2x2", "4x2"], "4x2", "admin", "uang", { peka: true }],
	["nspeta", "Peta wahana", "Letak wahana dan tempat kegiatan.", "peta", "map", "#0f8a6d", ["4x3", "6x3"], "4x3", "ringkas", "jejak"],
	["nseval", "Evaluasi berikutnya", "Evaluasi dari kalender dan umpan balik pendamping.", "trofi", "flag", "#c0317f", ["4x2", "4x3"], "4x2", "ringkas", "mundur"],
	["nsjam", "Jam kerja", "Jam minggu ini dan empat minggu terhadap batas.", "jam", "clock", "#c2660c", ["2x2", "4x2"], "4x2", "agenda", "jam"],
];
/** Halaman tujuan dibuka lewat modul Internsip, bukan salinannya. */
const ke = (h: HubView, tab: string, v: string) => void import("./layar").then((m) => m.keLayar(h, tab, v));
export const INTERNSIP: Widget10[] = D.map(([id, t, ket, ik, ig, warna, uk, awal, tab, v, x]) => ({ id, t, ket, ik, ig, warna, uk, awal, kat: "produktif", buka: (h: HubView) => ke(h, tab, v), render: (k) => { k.el.addClass("mp-ns-wd"); const gambar = () => void import("./widgetisi").then((m) => { if (!k.hidup()) return; k.el.empty(); m.isi(k, id); }).catch((e) => { console.error("Widget internsip", id, (e as Error)?.message); }); gambar(); let t0 = Date.now(); k.menit(() => { if (Date.now() - t0 > 6e5) { t0 = Date.now(); gambar(); } }); return { segarkan: gambar, tampak: (y) => { if (y && Date.now() - t0 > 6e4) { t0 = Date.now(); gambar(); } } }; }, ...x }));
