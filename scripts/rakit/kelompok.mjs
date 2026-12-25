/**
 * Pembagian modul untuk perakit. Salah menaruh modul tidak merusak apa pun, hanya membuat kelompok lain ikut dikembangkan.
 * "awal" dibaca setiap Obsidian dibuka, jadi harus tetap kecil.
 */
const AWAL = new Set("main medis med-helpers med-data2 med-data5 med-engine alur/perangkat alur/draf alur/salinan alur/luar replica packs paket-dasar letterhead med-pdf ocr license license-ui license-config theme sound f-g6c f-cases2 f9/daftar nav-spaces hub-view ui/logo ui/gerak game/view fc/remind fc/fsrs fc/store rn/kenali vaultsync f-sync f-qr pomo f-pomo ct/timer shell/prefs shell/state medis3".split(" ").map((x) => `src/${x}.ts`));
/** Kerangka MedPro dan Beranda. */
const BERANDA = new RegExp("^src/(?:" + ["(?:ui|shell|widgets|alur|home|pages|kal/ui)/.*", "kal/(?:benturan|data|mesin|waktu|ingat|tugas)", "ct/(?:simpan|widget|dwi)", "fc/(?:queue|stats)", "game/launcher", "geo/(?:data|kemenkes|lib)", "instruments/ui/widget", "f9/(?:dasar|katalog)", "rehab/studio/inti", "kalk/def", "agenda|anat3d-store|arena|aset|dz-kb|dz-learn|f-common|f-g1|f-labtren|f-pfcppt|float|kal46|kit|klinik|med-cppt|med-jaga|med-ref|med-ref54|med-skdi|nav-profile|pusat|rawat|reader|rx-data|rx-extra|rx-pro|smart|v45"].join("|") + ")\\.ts$|geo/(?:kemenkes|ski2023|idn-lo|idn-ref)\\.json$|widgets/dunia\\.json$");
export function KELOMPOK(k) {
	if (AWAL.has(k)) return "awal"; if (BERANDA.test(k)) return "beranda";
	if (/^v:three$|^src\/(?:anat|aid\/|f-three-kit|f-clin3d|f-pocus|f-visum|f-lead3d|f-skinmap|med-anat)/.test(k)) return "anatomi";
	if (/^v:(?:fflate|lz-string|qrcode-generator)$/.test(k)) return "alat-umum"; if (/^v:/.test(k)) return k.slice(2).replace(/[^a-z]/g, "");
	if (/^pcl:|^src\/game\//.test(k)) return "game"; if (/^src\/rehab\//.test(k)) return "rehab"; if (/^src\/f9\//.test(k)) return "sembilan"; if (/^src\/kal\//.test(k)) return "kalender"; if (/^src\/instruments\//.test(k)) return "periksa"; if (/geo\/|maplibre/.test(k)) return "geo";
	if (/^src\/(?:med-dis|dz51\/|dz-plus-[rs]\.)/.test(k)) return "penyakit"; if (/^src\/(?:dz|pato|med-pf|pf|bagian|skd|f-skd|internsip)/.test(k)) return "materi"; if (/^src\/(?:med-|obat|rx|resep|drug|renal|racik|cairan|f-obat|f-abx|f-dosis|icd|f-icd)|icd\.bin$/.test(k)) return "obat"; return "klinik";
}
/** Modul yang menambah isi milik modul lain. Begitu pemiliknya dijalankan, penambahnya ikut dijalankan, supaya isinya selalu lengkap. */
export const SESUDAH = {
	"src/med-data.ts": ["src/f-obat2.ts"], // nama dagang masuk ke alias obat
	"src/f-g6c.ts": ["src/f-cases2.ts"], // kasus tambahan
	"src/ct/rujukan.ts": ["src/f9/rujuk.ts", "src/instruments/core/rujuk.ts"], // daftar rujukan
	"src/ct/sumber.ts": ["src/ct/luka.ts", "src/ct/hemo.ts", "src/ct/polalab.ts", "src/ct/transfusi.ts", "src/ct/neuro.ts", "src/ct/kaliper.ts", "src/ct/elektrolit.ts"], // ringkasan modul untuk laporan
	"src/dz-plus-t.ts": ["src/dz-plus-all.ts"], "src/f9/citra.ts": ["src/f9/usg.ts"], // tanda materi baru, nama jaringan USG
	"src/ui/gerak.ts": ["src/medis3.ts"], // menu klik kanan penyakit
	"src/f-sync.ts": ["src/f-qr.ts"], // pembuka pengaturan tim
	"src/rn/render.ts": ["src/rn/ui.ts"], // lompat ke catatan RemNote
	"src/rehab/studio/potret.ts": ["src/rehab/studio/napas.ts"], "src/anat3/pose58.ts": ["src/anat3/klinis58.ts"], "src/game/rs/ui/debrief.ts": ["src/game/rs/index.ts"],
};
/** Impor tanpa nama yang sudah dijamin oleh SESUDAH, jadi tidak perlu dijalankan saat pemakainya dimuat. */
export const TUNDA = new Set(["src/f-cases2.ts", "src/f9/rujuk.ts", "src/instruments/core/rujuk.ts"]);
