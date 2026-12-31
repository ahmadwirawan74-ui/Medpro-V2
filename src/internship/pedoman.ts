/**
 * MedPro 11 — profil regulasi internsip. Setiap butir membawa sumber dan statusnya.
 * Yang tidak ditemukan sumber resminya ditulis "belum terverifikasi" dan dibiarkan kosong untuk diisi sendiri; tidak ada angka yang dikarang.
 * MedPro adalah pendamping peserta, bukan aplikasi resmi Kementerian Kesehatan.
 */
export type StSumber = "resmi" | "pernyataan" | "lama" | "belum";
export const NAMA_SUMBER: Record<StSumber, [string, string]> = { resmi: ["Dokumen resmi", "Isi dokumen resminya dibaca langsung"], pernyataan: ["Pernyataan resmi", "Dari siaran pers atau pernyataan pejabat Kemenkes; teks lampirannya belum dibaca langsung"], lama: ["Acuan lama", "Dari pedoman sebelumnya; belum dipastikan masih berlaku"], belum: ["Belum terverifikasi", "Sumber resminya belum ditemukan. Isi sendiri menurut wahana atau pendamping"] };
export interface Butir { k: string; t: string; v: string; st: StSumber; src?: string; url?: string; cat?: string }
export interface Regulasi { n: string; no: string; th: number; berlaku: string; tinjau: string; butir: Butir[] }
/** Diperiksa 25 Desember 2026. */
export const PEDOMAN: Regulasi = {
	n: "Pedoman Penyelenggaraan Internsip Dokter dan Dokter Gigi Indonesia", no: "HK.01.07/MENKES/594/2026", th: 2026, berlaku: "2026-06-08", tinjau: "2026-12-25",
	butir: [
		{ k: "jamMinggu", t: "Jam kerja per minggu", v: "Paling banyak 40 jam, tidak termasuk istirahat, dan tidak boleh dipadatkan", st: "pernyataan", src: "Kemenkes, 7 Mei 2026; KMK 594/2026 menurut Biro Komunikasi Kemenkes, 28 Juli 2026", url: "https://www.kemkes.go.id/id/menkes-instruksikan-revisi-regulasi-internship-kedokteran-berlaku-segera" },
		{ k: "polaBangsal", t: "Bangsal dan poli", v: "Lima hari kerja 8 jam per hari, atau enam hari kerja 6 sampai 7 jam per hari", st: "pernyataan", src: "KMK 594/2026 menurut Biro Komunikasi Kemenkes, 28 Juli 2026", url: "https://nasional.kompas.com/read/2026/07/28/20065751/kemenkes-atur-jam-kerja-dokter-magang-maksimal-40-jam-per-minggu" },
		{ k: "polaIgd", t: "IGD", v: "Tiga giliran jaga menurut wahana. Seminggu boleh lebih dari 40 jam, tetapi empat minggu tidak lebih dari 160 jam", st: "pernyataan", src: "KMK 594/2026 menurut Biro Komunikasi Kemenkes, 28 dan 30 Juli 2026", url: "https://nasional.kompas.com/read/2026/07/30/12140001/6-dokter-magang-meninggal-pada-2026-kemenkes-ingatkan-wahana-patuhi-aturan" },
		{ k: "pascaMalam", t: "Sesudah jaga malam", v: "Libur pada hari itu", st: "pernyataan", src: "KMK 594/2026 menurut Biro Komunikasi Kemenkes, 28 Juli 2026", url: "https://nasional.kompas.com/read/2026/07/28/20065751/kemenkes-atur-jam-kerja-dokter-magang-maksimal-40-jam-per-minggu" },
		{ k: "pkmMalam", t: "Puskesmas", v: "Berfokus pada kesehatan masyarakat, tanpa kewajiban jaga malam", st: "pernyataan", src: "Dirjen SDM Kesehatan, pembekalan angkatan III, 1 Oktober 2026", url: "https://mediaindonesia.com/humaniora/939993/kemenkes-perketat-perlindungan-dokter-internsip-dari-perundungan" },
		{ k: "cuti", t: "Cuti", v: "10 hari tanpa kewajiban mengganti, selama target kompetensi tercapai", st: "pernyataan", src: "Kemenkes, 7 Mei 2026", url: "https://www.kemkes.go.id/eng/tata-kelola-internsip-dokter-diperbaiki-perkuat-perlindungan-dan-kesejahteraan-peserta" },
		{ k: "gantiJaga", t: "Berhalangan jaga", v: "Tidak lagi wajib digantikan peserta lain", st: "pernyataan", src: "Kemenkes, 7 Mei 2026", url: "https://www.kemkes.go.id/eng/tata-kelola-internsip-dokter-diperbaiki-perkuat-perlindungan-dan-kesejahteraan-peserta" },
		{ k: "lama", t: "Lama program", v: "Paling lama satu tahun menurut kurikulum", st: "resmi", src: "Permenkes 13/2025 Pasal 61 ayat (3)", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf" },
		{ k: "stase", t: "Pembagian stase", v: "Lazimnya enam bulan rumah sakit dan enam bulan puskesmas; ikuti surat penempatan Anda", st: "belum", cat: "Angka ini banyak disebut di berita dan pedoman lama, tetapi teks pedoman 2026 belum terbaca langsung" },
		{ k: "targetIsi", t: "Isi target kinerja", v: "Kompetensi klinis dan profesionalisme, serta pengembangan profesi berkelanjutan", st: "resmi", src: "Permenkes 13/2025 Pasal 67 ayat (1) dan (2)", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf" },
		{ k: "targetAngka", t: "Jumlah kasus, tindakan, dan laporan", v: "", st: "belum", cat: "Angka target 2026 belum ditemukan pada dokumen resmi yang bisa dibaca. Isi dari pendamping, atau pakai acuan lama sebagai pembanding" },
		{ k: "hadir", t: "Kehadiran", v: "Harus dipenuhi sesuai lama program; yang kurang diganti di akhir program", st: "resmi", src: "Permenkes 13/2025 Pasal 67 ayat (3) sampai (5)", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf", cat: "Ketentuan cuti 10 hari dari 2026 mengecualikan cuti dan sakit bila target tercapai" },
		{ k: "logbook", t: "Logbook", v: "Capaian dicatat di logbook elektronik, dinilai dokter pendamping, dan diverifikasi komite", st: "resmi", src: "Permenkes 13/2025 Pasal 67 ayat (6)", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf" },
		{ k: "selesai", t: "Dinyatakan selesai", v: "Target tercapai dengan nilai kinerja baik atau sangat baik; yang belum, penempatannya diperpanjang", st: "resmi", src: "Permenkes 13/2025 Pasal 67 ayat (7) dan (8)", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf" },
		{ k: "stsi", t: "Surat tanda selesai internsip", v: "Diterbitkan Direktur Jenderal, memuat capaian target dan nilai kinerja", st: "resmi", src: "Permenkes 13/2025 Pasal 68", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf" },
		{ k: "pendamping", t: "Dokter pendamping", v: "Peserta wajib didampingi dokter pendamping dari wahana; pendamping menilai kinerja secara kuantitatif dan kualitatif", st: "resmi", src: "Permenkes 13/2025 Pasal 66", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf" },
		{ k: "bbh", t: "Bantuan biaya hidup", v: "Paling lama 12 bulan; besarannya berbeda menurut wilayah", st: "resmi", src: "Permenkes 13/2025 Pasal 70", url: "https://pgds.kemkes.go.id/filesa/peraturan/9.pdf", cat: "Isi nominal yang benar-benar Anda terima di Keuangan" },
		{ k: "mini", t: "Mini project", v: "Satu peserta satu mini project pada buku log 2019", st: "lama", src: "Buku Log Puskesmas PIDI edisi 7, 2019", url: "https://repositori-ditjen-nakes.kemkes.go.id/607/2/Buku%20Log%20kumpulan%20borang%20program%20internsip%20dokter%20Indonesia%20di%20puskesmas.pdf" },
	],
};
/** Batas jam kerja yang dipakai pemeriksaan jadwal. Bisa diubah pengguna di Pedoman. */
export interface BatasJam { minggu: number; empat: number; hari: number; pascaMalam: boolean; istMin: number; cuti: number }
export const BATAS0: BatasJam = { minggu: 40, empat: 160, hari: 8, pascaMalam: true, istMin: 0, cuti: 10 };
/** Buku Log PIDI edisi 7 (2019) untuk rumah sakit dan puskesmas. Dipakai hanya bila pengguna memilihnya, dan selalu bertanda "acuan lama". */
export const ACUAN_2019: { t: string; n: number; sat: string; per: "rs" | "pkm" | ""; hit: import("./inti").Hit; cat?: string }[] = [
	{ t: "Kasus UKP", n: 400, sat: "kasus", per: "", hit: { k: "kasus" }, cat: "Selama satu tahun" },
	{ t: "Pasang infus", n: 50, sat: "kali", per: "", hit: { k: "tindakan", q: "infus" } }, { t: "Pasang kateter", n: 5, sat: "kali", per: "", hit: { k: "tindakan", q: "kateter" } }, { t: "Jahit luka", n: 10, sat: "kali", per: "", hit: { k: "tindakan", q: "jahit|penjahitan|heacting|hecting" } }, { t: "Bedah minor", n: 10, sat: "kali", per: "", hit: { k: "tindakan", q: "bedah minor|insisi|eksisi|ekstraksi kuku|sirkumsisi|eksterpasi|ekstirpasi" } }, { t: "Pasang NGT", n: 2, sat: "kali", per: "", hit: { k: "tindakan", q: "ngt|nasogastrik" } }, { t: "Menolong persalinan normal", n: 2, sat: "kali", per: "", hit: { k: "tindakan", q: "persalinan|partus" } },
	{ t: "Laporan kasus", n: 5, sat: "laporan", per: "", hit: { k: "laporan" } }, { t: "Presentasi di forum ilmiah rumah sakit", n: 1, sat: "kali", per: "rs", hit: { k: "presentasi" } }, { t: "Kegiatan UKM tiap kelompok", n: 6, sat: "kelompok", per: "pkm", hit: { k: "ukmjenis" }, cat: "Sekurangnya satu untuk tiap kode" }, { t: "Mini project", n: 1, sat: "proyek", per: "pkm", hit: { k: "proyek" } },
];
export const SRC_2019 = "Buku Log PIDI edisi 7, Kemenkes 2019";
/** Sebaran jenis kasus UKP pada buku log 2019, persen paling sedikit dan paling banyak. */
export const SEBAR_2019: Record<string, [number, number]> = { A: [40, 60], B: [20, 30], C: [20, 30], D: [10, 20], E: [1, 5], F: [0, 5] };
/** Aspek penilaian pada buku log 2019. */
export const ASPEK_NILAI = ["Disiplin", "Partisipasi", "Argumentasi", "Tanggung jawab", "Kerja sama", "Ilmu pengetahuan", "Keterampilan medis klinis", "Pengambilan keputusan klinis", "Penanganan kegawatan", "Keterampilan prosedural", "Komunikasi", "Kepribadian dan profesionalisme", "Menyadari keterbatasan", "Menghargai pasien", "Manajemen waktu", "Pengelolaan rekam medis"];
