/**
 * MedPro 11 — ruang gabungan. Halaman yang saling melengkapi dibaca sebagai satu ruang kerja: menekan nama halaman di bilah atas memperlihatkan isinya,
 * jadi berpindah dari hasil pasien ke nilai rujukan atau ke simulasi cukup satu ketukan.
 * Jenis tiap isi selalu ditulis, karena referensi, data pasien, kalkulator, dan simulasi memakai komponen yang sama tetapi tidak boleh tertukar.
 *
 * Satu ruang: `nomor | nama | keterangan | mesin yang dipakai bersama`, lalu isinya per jenis dengan bentuk butir yang sama seperti peta navigasi.
 */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { ikonHalaman } from "../ui/art2";
import { dsPopover } from "../ui/ds";
import { pasangIkon } from "../ui/ikon-aman";
import { bukaButir } from "./buka";
import { lokasiDari, type Butir } from "./peta";

export type Jenis = "pasien" | "rujukan" | "hitung" | "simulasi" | "dokumen" | "pribadi";
export const JENIS: Record<Jenis, string> = { pasien: "Data pasien", rujukan: "Referensi", hitung: "Kalkulator", simulasi: "Simulasi", dokumen: "Dokumen", pribadi: "Data saya" };
export interface IsiR { j: Jenis; b: Butir }
export interface Ruang { id: string; no: number; n: string; d: string; mesin: string; isi: IsiR[] }
const R = (no: number, id: string, n: string, d: string, mesin: string, isi: string): Ruang => ({ id, no, n, d, mesin, isi: isi.split(";").map((x) => x.trim()).filter(Boolean).map((x) => { const [j, r] = x.split(">"), [p, t, ke, ic] = r.split("|").map((y) => y.trim()); return { j: j.trim() as Jenis, b: { p: p as Page, t: t || undefined, ke: ke || undefined, ic: ic || undefined, pintas: true } }; }) });

export const RUANG: Ruang[] = [
	R(1, "pasien", "Ruang pasien", "Satu pasien dari datang sampai pulang", "src/padu/ruang.ts, src/alur/inti.ts", "pasien>mpasien|Ruang pasien; dokumen>medcppt|Visite dan CPPT|rawat:visite|bed-double; dokumen>medcppt|Serah terima SBAR|rawat:serah|repeat; pasien>mronde|Mode ronde; pasien>mbed|Papan bed; pasien>mkronis|Penyakit kronis"),
	R(2, "obat", "Penjelajah obat", "Obat, golongan, dan nama dagang", "src/obat, src/med-data.ts", "rujukan>medobat|Obat; rujukan>medclass|Farmakologi; rujukan>mmerek|Nama dagang; rujukan>mantibiotik|Antibiotik empiris; rujukan>mantikoag|Antikoagulan; rujukan>mharga|Perkiraan harga"),
	R(3, "resep", "Studio resep", "Menulis, memeriksa, dan menghitung resep", "src/rx-pro.ts, src/resep", "dokumen>medresep|Tulis resep; pasien>medinter|Interaksi dan cek resep; pasien>mobataman|Keamanan obat; hitung>mdosis|Kalkulator dosis; pasien>mjadwalwa|Jadwal minum obat"),
	R(4, "lab", "Laboratorium", "Hasil pasien, polanya, dan nilai rujukan", "src/f-labtren.ts, src/med-lab.ts, src/ct/polalab.ts", "pasien>mlabtren|Hasil dan tren pasien; pasien>mpolalab|Pola hasil; hitung>medlab|Gas darah dan nilai rujukan; hitung>melektrolit|Elektrolit; rujukan>mcairan|Cairan tubuh; rujukan>mmikro|Mikrobiologi"),
	R(5, "waktu", "Timer dan pengingat", "Satu mesin hitung waktu untuk semua keperluan", "src/ct/timer.ts, src/kal/ingat.ts", "pasien>mtimer|Timer klinis; pribadi>mpomodoro|Fokus; pribadi>magenda|Pengingat di kalender"),
	R(6, "jaga", "Jaga dan operan", "Tugas jaga, serah terima, dan konsultasi", "src/med-jaga.ts, src/med-cppt.ts", "dokumen>medjaga|Tugas jaga dan operan; pasien>mkomando|Meja komando IGD; dokumen>mqr|Serah terima QR; dokumen>mkonsul|Konsul DPJP; dokumen>mrujuk|Rujuk atau tuntas"),
	R(7, "anatomi", "Anatomy Lab", "Satu model untuk struktur, dermatom, lesi, dan luka bakar", "src/anatomi, src/anat3d-viewer.ts", "rujukan>medanat|Anatomy Lab; rujukan>mdermatom|Dermatom; rujukan>mneuro|Lesi neurologis; hitung>mlukabakar|Luka bakar; rujukan>melektroda|Titik elektroda; rujukan>mfisiologi|Fisiologi"),
	R(8, "latih", "Latihan soal", "Kartu, kuis, dan buku kesalahan memakai satu penilaian", "src/fc, src/rn", "pribadi>mflash|Flashcard; pribadi>mlatihan|Kuis dan latihan; pribadi>mcerdas|Buku kesalahan|cerdas:salah|notebook-pen; simulasi>mkasus|Kasus harian; simulasi>mlisan|Ujian lisan; pribadi>mcerdas|Analisis belajar"),
	R(9, "kalk", "Kalkulator", "Satu daftar kalkulator untuk umum dan spesialis", "src/kalk/def.ts", "hitung>medtools|Kalkulator klinis; hitung>mdosis|Dosis obat; hitung>mencer|Pengenceran IV; hitung>msteroid|Steroid dan tapering; hitung>mcairan37|Cairan dan transfusi; hitung>mkonversi|Konversi satuan; hitung>mbandskor|Bandingkan skor"),
	R(10, "tahu", "Pengetahuan klinis", "Penyakit, keluhan, diagnosis banding, dan algoritme", "src/dz, src/padu/kaitan-peta.ts", "rujukan>medpenyakit|Penyakit; rujukan>mkeluhan|Pendekatan keluhan; pasien>mddx|Diagnosis banding; rujukan>malgo|Algoritme gawat; rujukan>mtanda|Mekanisme tanda; rujukan>mpato|Patofisiologi; rujukan>micd|Kode ICD"),
	R(11, "gerak", "Latihan dan rehabilitasi", "Satu pustaka gerak untuk pasien dan untuk Anda", "src/rehab/studio", "pasien>mrehab|Rehabilitasi pasien|rehab:pasien; pasien>mrehab|Tes fungsi dan ROM|rehab:tes; rujukan>mrehab|Pustaka latihan|rehab:pustaka; pribadi>mrehab|Latihan saya|rehab:latih; pribadi>mrehab|Pemulihan dan tidur|rehab:pulih; rujukan>molahraga|Kedokteran olahraga; rujukan>mortho|Ortopedi"),
	R(12, "agenda", "Agenda", "Kalender, jadwal jaga, dan tugas dalam satu catatan waktu", "src/kal/mesin.ts", "pribadi>magenda|Kalender; pribadi>magenda|Tambah tugas|tugas|list-plus; pasien>medjaga|Tugas jaga; pribadi>mpomodoro|Fokus"),
	R(13, "dokumen", "Studio dokumen", "Surat, laporan, dan resume dari satu rangkaian pemeriksaan", "src/padu/dokumen.ts, src/alur/dok.ts", "dokumen>msurat|Surat medis; dokumen>mlapor|Laporan klinis; dokumen>mleaflet|Leaflet pasien; dokumen>mrme|Ekspor RME; dokumen>mvisum|Visum; dokumen>mkematian|Sertifikat kematian; pribadi>mkop|Kop dan tanda tangan"),
	R(14, "peta", "Peta kesehatan", "Satu mesin peta untuk wilayah, penyakit, dan fasilitas", "src/geo (MapLibre)", "rujukan>mgeo|Peta Indonesia; rujukan>mgeopenyakit|Sebaran penyakit; rujukan>mgeofaskes|Fasilitas; hitung>mgeoepid|Analisis epidemiologi; rujukan>mgeoling|Kesehatan lingkungan; rujukan>mgeobanding|Bandingkan wilayah; rujukan>mendemis|Penyakit endemis; rujukan>mepid|Epidemiologi dan KLB"),
	R(15, "ekg", "Studio EKG", "Rekaman pasien, materi, dan simulasi dipisahkan", "src/instruments (kaliper), src/f9/ekg12.ts", "pasien>mkaliper|Ukur EKG pasien; rujukan>medekg|Baca EKG dan galeri irama; simulasi>mmonitor|Monitor virtual; rujukan>melektroda|Titik elektroda; rujukan>mkardio|Jantung"),
	R(16, "gizi", "Gizi", "Satu hitungan kebutuhan gizi untuk pasien dan untuk Anda", "src/gizi.ts, src/f-giziklinis.ts", "pasien>mgiziklinis|Diet medis|gizi:medis; pasien>mgiziklinis|Enteral dan parenteral|gizi:enteral; pribadi>mgiziklinis|Profil dan target|gizi:profil; pribadi>mgiziklinis|Menu 30 hari|gizi:menu; pribadi>mgiziklinis|Pantau berat dan air|gizi:pantau; hitung>mpediatri|Tumbuh kembang anak"),
	R(17, "periksa", "Pemeriksaan fisik", "Cara memeriksa, tes khusus, dan alat ukurnya", "src/pf, src/instruments, src/rehab", "rujukan>medpf|Pemeriksaan fisik; pasien>malat|Alat pemeriksaan; pasien>mpfneuro|Status neurologis; rujukan>mrehab|Tes khusus sendi|rehab:tes|bone; rujukan>mauskultasi|Auskultasi; rujukan>mkranial|Saraf kranial; rujukan>mskopi|Funduskopi dan otoskopi"),
	R(18, "tindakan", "Studio prosedur", "Langkah tindakan, instrumen, dan simulasinya", "src/f-proc.ts, src/f-g6a.ts", "rujukan>mprosedur|Prosedur klinis; simulasi>mprosim|Simulasi prosedur; simulasi>mbedahlab|Jahit dan instrumen; pasien>mklinis|Alat klinis; pribadi>mlogbook|Logbook tindakan"),
	R(19, "pantau", "Pemantauan", "Tanda vital, cairan, dan tren dengan grafik yang sama", "src/kit.ts (lineChart), src/padu/vital.ts", "pasien>mbalans|Balans cairan; pasien>mhemo|Hemodinamik; pasien>mlayar|Monitor pasien; pasien>mventilator|Ventilator; pasien>mtransfusi|Transfusi"),
	R(20, "koleksi", "Koleksi", "Favorit, catatan, dan semua fitur", "src/padu/koleksi.ts", "pribadi>mfavorit|Favorit dan koleksi; pribadi>mrak|Catatan saya; pribadi>mkartusaku|Kartu saku; rujukan>mpusat|Semua fitur"),
];
let DARI: Map<string, Ruang> | null = null;
/** Ruang tempat satu halaman berada. Halaman yang ada di dua ruang memakai yang pertama. */
export function ruangDari(p: string): Ruang | undefined { if (!DARI) { DARI = new Map(); for (const r of RUANG) for (const x of r.isi) if (!DARI.has(x.b.p)) DARI.set(x.b.p, r); } return DARI.get(p); }
const nama = (b: Butir) => b.t ?? lokasiDari(b.p)?.b.t ?? PAGES[b.p]?.label ?? b.p;
/** Daftar isi ruang dan penjelasan halaman, menempel pada nama halaman di bilah atas. Halaman yang tidak punya ruang hanya menampilkan penjelasannya. */
export function bukaRuang(hub: HubView, anchor: HTMLElement, r?: Ruang) {
	dsPopover(hub.contentEl, anchor, (p, tutup) => {
		p.setAttr("aria-label", r?.n ?? PAGES[hub.page]?.label ?? "Tentang halaman ini"); if (r) { const k = p.createDiv("hd"); k.createEl("b", { text: r.n }); k.createSpan({ text: r.d }); }
		for (const x of r?.isi ?? []) { const kini = x.b.p === hub.page && (!x.b.ke || r!.isi.filter((y) => y.b.p === x.b.p).length === 1), b = p.createEl("button", { cls: kini ? "is-on" : "", attr: { type: "button", ...(kini ? { "aria-current": "page" } : {}) } }); const g = b.createSpan({ cls: "g", attr: { "aria-hidden": "true" } }); if (x.b.ic) pasangIkon(g, x.b.ic); else g.appendChild(ikonHalaman(x.b.p)); b.createSpan({ cls: "n", text: nama(x.b) }); b.createSpan({ cls: `j is-${x.j}`, text: JENIS[x.j] }); b.onclick = () => { tutup(); bukaButir(hub, x.b); }; }
		tentangHal(hub, p.createDiv("tt"), !r, tutup);
	}, "mp-pd-rgp");
}
/** Kegunaan halaman, data yang dipakainya, izin perangkat, dan halaman terkait. Semuanya dari registri modul, jadi tidak ada penjelasan kedua yang harus dirawat. */
function tentangHal(hub: HubView, h: HTMLElement, sendiri: boolean, tutup: () => void) {
	const pg = hub.page, k = h.createDiv("jd"); k.createEl("b", { text: sendiri ? PAGES[pg]?.label ?? pg : "Tentang halaman ini" }); h.createEl("p", { text: PAGES[pg]?.desc ?? "" });
	void Promise.all([import("./modul"), import("./asal")]).then(([m, a]) => {
		const x = m.modulDari(pg); if (!x || !h.isConnected) return; const d = h.createEl("dl"), it = (t: string, v: string) => { if (v) { d.createEl("dt", { text: t }); d.createEl("dd", { text: v }); } };
		if (x.mampu.includes("tanpa pasien")) it("Pemakaian", "Bisa tanpa pasien, atau memakai data pasien aktif"); it("Data", x.data.join(", ")); it("Izin perangkat", x.izin.join(", ")); it("Letak di 10.0", a.letakLama(pg));
		const T = x.terkait.filter((q) => PAGES[q]).slice(0, 4); if (T.length) { h.createDiv({ cls: "tk", text: "Terkait" }); const w = h.createDiv("tb"); for (const q of T) { const b = w.createEl("button", { attr: { type: "button" }, text: m.namaMenu(q) }); b.onclick = () => { tutup(); hub.navigate(q); }; } }
	});
}
