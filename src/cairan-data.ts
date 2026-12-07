/**
 * MedPro 3.7 — Data cairan infus, komponen darah, pengenceran obat IV, dan nebulisasi.
 * Dirangkum dengan bahasa sendiri dari: PPK & Pedoman Nasional Pelayanan Kedokteran (Kemenkes), Pedoman Pelayanan
 * Darah (Permenkes 91/2015), WHO Clinical Use of Blood, GINA 2024, PPK IDAI (croup, bronkiolitis), label produsen
 * (KaEN, Asering, Ringerfundin, Pulmicort, Combivent), Trissel's/BNF untuk kompatibilitas. Selalu cek label kemasan.
 */
export type FluidGroup = "iso" | "seimbang" | "dekstrosa" | "rumatan" | "hiper" | "koloid";
export const FGROUPS: { id: FluidGroup; name: string; color: string; note: string }[] = [
	{ id: "iso", name: "Kristaloid isotonik", color: "#0284c7", note: "Mengisi cairan ekstraseluler; ±25% tetap di intravaskular setelah 1 jam." },
	{ id: "seimbang", name: "Kristaloid seimbang", color: "#0d9488", note: "Komposisi mirip plasma (klorida lebih rendah) — risiko asidosis hiperkloremik lebih kecil." },
	{ id: "dekstrosa", name: "Dekstrosa", color: "#d97706", note: "Glukosa cepat dimetabolisme → praktis menjadi air bebas. Bukan untuk resusitasi." },
	{ id: "rumatan", name: "Rumatan elektrolit", color: "#7c3aed", note: "Dekstrosa + elektrolit untuk kebutuhan harian (bukan untuk syok)." },
	{ id: "hiper", name: "Hipertonik & khusus", color: "#dc2626", note: "Menarik air dari sel/jaringan — dosis terukur, pantau ketat." },
	{ id: "koloid", name: "Koloid", color: "#be185d", note: "Molekul besar bertahan lebih lama di intravaskular; lebih mahal, ada risiko alergi/ginjal." },
];
export interface Fluid {
	id: string; name: string; alias?: string; g: FluidGroup; tone: "iso" | "hipo" | "hiper";
	comp: { na?: number; k?: number; cl?: number; ca?: number; mg?: number; buf?: string; glu?: number; kcal?: number; osm: number; ph?: string };
	ind: string[]; ci: string[]; care: string[]; dose?: string; pearl?: string;
}
export const FLUIDS: Fluid[] = [
	{ id: "ns", name: "NaCl 0,9%", alias: "Normal saline, salin normal", g: "iso", tone: "iso", comp: { na: 154, cl: 154, osm: 308, ph: "4,5–7" },
		ind: ["Resusitasi syok hipovolemik/sepsis (bila kristaloid seimbang tidak ada)", "Cedera kepala & edema serebral (hindari cairan hipotonik)", "Ketoasidosis diabetik fase awal", "Alkalosis metabolik hipokloremik (muntah lama)", "Satu-satunya cairan yang boleh satu jalur dengan transfusi darah", "Pelarut sebagian besar obat IV"],
		ci: ["Hipernatremia, hiperkloremia", "Gagal jantung/edema paru (hati-hati volume)"],
		care: ["Volume besar (> 2–3 L) → asidosis metabolik hiperkloremik & cedera ginjal; pertimbangkan beralih ke kristaloid seimbang", "Pantau natrium & klorida bila dipakai lama"],
		dose: "Bolus resusitasi dewasa 500–1000 mL (anak 10–20 mL/kg) dalam 15–30 menit, nilai ulang tiap bolus.", pearl: "Klorida 154 mmol/L jauh di atas plasma (±100) — itulah sebab asidosis hiperkloremik." },
	{ id: "rl", name: "Ringer Laktat", alias: "RL, Hartmann", g: "seimbang", tone: "iso", comp: { na: 130, k: 4, cl: 109, ca: 3, buf: "laktat 28", osm: 273, ph: "6–7,5" },
		ind: ["Resusitasi syok hipovolemik & perdarahan (sambil menunggu darah)", "Luka bakar (formula Parkland/Baxter)", "Dehidrasi berat akibat diare (rencana terapi C WHO)", "Cairan perioperatif & DBD fase kritis (sesuai protokol)"],
		ci: ["Satu jalur dengan transfusi darah (kalsium → bekuan) dan seftriakson (endapan)", "Hiperkalemia berat (relatif)", "Gagal hati berat / asidosis laktat (laktat sulit dimetabolisme)"],
		care: ["Sedikit hipotonik (273) → hindari volume besar pada cedera kepala berat", "Laktat diubah hati menjadi bikarbonat — efek alkalinisasi ringan"],
		dose: "Parkland: 4 mL × kgBB × %TBSA dalam 24 jam (½ dalam 8 jam pertama sejak kejadian).", pearl: "Kalium 4 mmol/L tidak memperburuk hiperkalemia ringan — RL tetap lebih aman daripada NaCl pada banyak pasien ginjal." },
	{ id: "ra", name: "Ringer Asetat", alias: "Asering", g: "seimbang", tone: "iso", comp: { na: 130, k: 4, cl: 109, ca: 3, buf: "asetat 28", osm: 273, ph: "6–8" },
		ind: ["Resusitasi & rumatan perioperatif", "Pilihan seimbang pada gangguan fungsi hati (asetat dimetabolisme di otot)", "DBD fase kritis, diare berat, luka bakar"],
		ci: ["Satu jalur dengan transfusi darah & seftriakson (kalsium)"], care: ["Sedikit hipotonik — hati-hati pada cedera kepala berat"],
		dose: "Seperti RL.", pearl: "Asetat dimetabolisme lebih cepat daripada laktat dan tidak bergantung pada hati." },
	{ id: "rf", name: "Ringerfundin", alias: "Kristaloid seimbang isotonik (asetat + malat)", g: "seimbang", tone: "iso", comp: { na: 145, k: 4, cl: 127, ca: 5, mg: 2, buf: "asetat 24 + malat 5", osm: 304, ph: "5,1–5,9" },
		ind: ["Resusitasi volume besar (ICU, perioperatif) dengan risiko asidosis hiperkloremik lebih kecil", "Cedera kepala yang butuh cairan isotonik seimbang"],
		ci: ["Satu jalur dengan transfusi darah (kalsium)", "Hiperkalemia berat"], care: ["Belum tentu tersedia di semua faskes"],
		pearl: "Isotonik penuh (304) sehingga lebih aman untuk otak dibanding RL." },
	{ id: "d5", name: "Dekstrosa 5% (D5W)", alias: "Glukosa 5%", g: "dekstrosa", tone: "hipo", comp: { glu: 50, kcal: 170, osm: 278, ph: "3,5–6,5" },
		ind: ["Hipernatremia (mengganti defisit air bebas, pelan)", "Mencegah hipoglikemia/ketosis saat puasa (bersama elektrolit)", "Pelarut obat tertentu (amiodaron, nitrogliserin)"],
		ci: ["Resusitasi syok", "Cedera kepala, edema serebral, stroke", "Hiponatremia", "Hiperglikemia tak terkontrol"],
		care: ["Secara efektif hipotonik di tubuh → risiko hiponatremia, terutama anak & pascaoperasi", "Pantau gula darah"],
		pearl: "1 L D5 hanya ±70 mL yang tinggal di intravaskular — sisanya masuk ke sel." },
	{ id: "d10", name: "Dekstrosa 10%", g: "dekstrosa", tone: "hiper", comp: { glu: 100, kcal: 340, osm: 556 },
		ind: ["Hipoglikemia anak & neonatus (bolus 2 mL/kg)", "Rumatan glukosa neonatus (GIR 4–8 mg/kg/menit)", "Setelah bolus D40 untuk mencegah hipoglikemia berulang"],
		ci: ["Hiperglikemia", "Perdarahan intrakranial"], care: ["Iritatif — pilih vena besar; pantau gula darah tiap 1–2 jam saat titrasi"],
		dose: "Hipoglikemia anak: 2 mL/kg IV pelan (0,2 g/kg), ulangi bila GDS < 60 mg/dL." },
	{ id: "d40", name: "Dekstrosa 40%", alias: "D40, flakon 25 mL", g: "hiper", tone: "hiper", comp: { glu: 400, kcal: 1360, osm: 2220 },
		ind: ["Hipoglikemia simtomatik dewasa (tidak bisa minum)"], ci: ["Neonatus & anak kecil (gunakan D10)", "Hiperglikemia"],
		care: ["Sangat hipertonik → flebitis & nekrosis bila ekstravasasi; suntik lewat vena besar, bilas NaCl", "Lanjutkan D10/D5 & cari penyebab (insulin/sulfonilurea → risiko berulang)"],
		dose: "Dewasa: 25–50 mL (1–2 flakon) IV pelan, cek GDS 15 menit kemudian." },
	{ id: "d5ns", name: "D5 ½NS (dekstrosa 5% + NaCl 0,45%)", g: "rumatan", tone: "hiper", comp: { na: 77, cl: 77, glu: 50, kcal: 170, osm: 432 },
		ind: ["Ketoasidosis diabetik saat GDS < 250 mg/dL (bersama insulin & kalium)", "Rumatan dewasa tertentu"], ci: ["Cedera kepala", "Hiponatremia", "Rumatan anak (pedoman kini menganjurkan cairan isotonik + dekstrosa)"],
		care: ["Di tubuh menjadi hipotonik setelah glukosa dimetabolisme"] },
	{ id: "kaen1b", name: "KaEN 1B", alias: "Larutan awal (tanpa kalium)", g: "rumatan", tone: "iso", comp: { na: 38.5, cl: 38.5, glu: 37.5, kcal: 150, osm: 285 },
		ind: ["Cairan awal saat status kalium/fungsi ginjal belum diketahui", "Dehidrasi hipertonik (awal)"], ci: ["Hiponatremia", "Cedera kepala"],
		care: ["Rendah natrium → bukan untuk resusitasi; ganti ke rumatan berkalium setelah diuresis baik"], pearl: "Komposisi per label produsen — cek kemasan." },
	{ id: "kaen3a", name: "KaEN 3A", alias: "Rumatan (K 10)", g: "rumatan", tone: "iso", comp: { na: 60, k: 10, cl: 50, buf: "laktat 20", glu: 27, kcal: 108, osm: 290 },
		ind: ["Rumatan dewasa yang tidak bisa makan-minum"], ci: ["Hiperkalemia, anuria", "Hiponatremia berat"], care: ["Pantau elektrolit bila > 2–3 hari"], pearl: "Komposisi per label produsen — cek kemasan." },
	{ id: "kaen3b", name: "KaEN 3B", alias: "Rumatan (K 20)", g: "rumatan", tone: "iso", comp: { na: 50, k: 20, cl: 50, buf: "laktat 20", glu: 27, kcal: 108, osm: 290 },
		ind: ["Rumatan dengan kebutuhan kalium lebih tinggi"], ci: ["Hiperkalemia, anuria, gagal ginjal oligurik"], care: ["Kecepatan sesuai kebutuhan (Holliday–Segar); pantau elektrolit"], pearl: "Komposisi per label produsen — cek kemasan." },
	{ id: "ns3", name: "NaCl 3%", alias: "Salin hipertonik", g: "hiper", tone: "hiper", comp: { na: 513, cl: 513, osm: 1026 },
		ind: ["Hiponatremia berat simtomatik (kejang, penurunan kesadaran)", "Peningkatan tekanan intrakranial (alternatif manitol)"], ci: ["Hiponatremia kronik asimtomatik (koreksi terlalu cepat → demielinasi osmotik)"],
		care: ["Target naik Na 4–6 mmol/L dalam 6 jam pertama; maksimal 8–10 mmol/L per 24 jam", "Cek natrium tiap 2–4 jam", "Lebih aman lewat vena besar; jangka pendek boleh perifer"],
		dose: "Hiponatremia berat dewasa: bolus 100–150 mL dalam 10–20 menit, boleh diulang hingga 3×. Anak: 2–5 mL/kg." },
	{ id: "manitol", name: "Manitol 20%", g: "hiper", tone: "hiper", comp: { osm: 1098 },
		ind: ["Peningkatan tekanan intrakranial (sambil menunggu tindakan definitif)", "Glaukoma akut sudut tertutup"], ci: ["Anuria", "Hipovolemia/syok", "Gagal jantung, edema paru", "Perdarahan intrakranial aktif (kecuali saat kraniotomi)"],
		care: ["Diuresis osmotik → pasang kateter, pantau elektrolit & osmolalitas (< 320)", "Kristal mengendap bila dingin — hangatkan & gunakan filter"], dose: "0,25–1 g/kg (1,25–5 mL/kg) dalam 15–30 menit." },
	{ id: "alb", name: "Albumin 20–25%", alias: "Albumin manusia", g: "koloid", tone: "hiper", comp: { osm: 1500, buf: "albumin 200–250 g/L" },
		ind: ["Parasentesis volume besar > 5 L (6–8 g albumin per liter asites dibuang)", "Peritonitis bakterial spontan (bersama antibiotik)", "Sindrom hepatorenal", "Hipoalbuminemia berat dengan edema refrakter (terbatas)"],
		ci: ["Gagal jantung berat", "Anemia berat"], care: ["Mahal & terbatas — gunakan sesuai indikasi", "Albumin 5% (isotonik) dipakai untuk resusitasi di beberapa senter"] },
	{ id: "gel", name: "Gelatin 4% (suksinil gelatin)", alias: "Gelofusine", g: "koloid", tone: "iso", comp: { na: 154, cl: 120, osm: 274 },
		ind: ["Pengganti volume intravaskular sementara (perdarahan, syok) bila kristaloid saja tidak cukup"], ci: ["Alergi gelatin", "Overload cairan"],
		care: ["Risiko reaksi anafilaktoid lebih tinggi daripada kristaloid", "Efek volume hanya ±2–3 jam"] },
	{ id: "hes", name: "HES 6% 130/0,4", alias: "Hidroksietil kanji", g: "koloid", tone: "iso", comp: { na: 154, cl: 154, osm: 308 },
		ind: ["Hipovolemia akibat perdarahan akut bila kristaloid saja tidak cukup (sangat terbatas)"], ci: ["Sepsis, pasien kritis, luka bakar", "Gangguan ginjal", "Koagulopati", "Penyakit hati berat"],
		care: ["Dikaitkan dengan cedera ginjal & kematian pada sepsis — dibatasi/ditarik di banyak negara", "Jika dipakai: dosis terendah, ≤ 24 jam"] },
];

// ---------------------------------------------------------------- komponen darah
export interface Blood { id: string; name: string; vol: string; store: string; ind: string[]; dose: string; rise: string; care: string[]; color: string; emoji: string }
export const BLOOD: Blood[] = [
	{ id: "wb", name: "Whole blood (darah lengkap)", emoji: "🩸", color: "#991b1b", vol: "± 350–450 mL + antikoagulan", store: "2–6 °C, ± 35 hari",
		ind: ["Perdarahan masif bila komponen tidak tersedia", "Transfusi tukar neonatus (darah segar)"], dose: "Sesuai kehilangan darah", rise: "Hb naik ± 1 g/dL per unit (dewasa)",
		care: ["Risiko kelebihan volume — kurang efisien dibanding komponen"] },
	{ id: "prc", name: "PRC (packed red cells)", emoji: "🔴", color: "#dc2626", vol: "± 200–300 mL", store: "2–6 °C, ± 35–42 hari",
		ind: ["Anemia simtomatik", "Hb < 7 g/dL (strategi restriktif) pada pasien stabil", "Hb < 8 g/dL pada penyakit jantung, operasi ortopedi/jantung", "Perdarahan akut dengan tanda syok"],
		dose: "Dewasa: 1 unit lalu nilai ulang. Anak: 10–15 mL/kg. Rumus: volume (mL) = ΔHb × BB × 4", rise: "Hb ± 1 g/dL (Ht 3%) per unit dewasa; anak 10–15 mL/kg → Hb naik ± 2–3 g/dL",
		care: ["Selesai ≤ 4 jam sejak keluar dari bank darah", "Anemia kronik stabil (mis. defisiensi besi) → terapi penyebab, bukan transfusi"] },
	{ id: "we", name: "Washed erythrocyte (WE)", emoji: "🫧", color: "#ef4444", vol: "± 200–250 mL", store: "Gunakan ≤ 24 jam setelah dicuci",
		ind: ["Riwayat reaksi alergi/anafilaksis berulang terhadap transfusi", "Defisiensi IgA", "Hiperkalemia berat yang butuh transfusi"], dose: "Seperti PRC", rise: "Sedikit lebih rendah dari PRC",
		care: ["Butuh waktu proses — pesan lebih awal"] },
	{ id: "tc", name: "Trombosit konsentrat (TC)", emoji: "🟡", color: "#ca8a04", vol: "± 50 mL/unit donor tunggal; apheresis ± 200–300 mL", store: "20–24 °C, digoyang terus, ≤ 5 hari (JANGAN di kulkas)",
		ind: ["Trombosit < 10.000/µL (profilaksis, mis. leukemia/kemoterapi)", "< 50.000/µL dengan perdarahan aktif atau sebelum tindakan invasif", "< 100.000/µL sebelum bedah saraf/mata atau perdarahan intrakranial", "Gangguan fungsi trombosit dengan perdarahan"],
		dose: "Dewasa: 4–6 unit donor (atau 1 unit apheresis). Anak: 5–10 mL/kg", rise: "± 5.000–10.000/µL per unit donor pada dewasa",
		care: ["DBD: trombositopenia TANPA perdarahan bermakna TIDAK memerlukan TC", "Tidak berguna pada ITP kecuali perdarahan mengancam nyawa; kontraindikasi relatif pada TTP/HIT", "Diberikan cepat ± 30 menit per kantong"] },
	{ id: "ffp", name: "FFP (fresh frozen plasma)", emoji: "🟨", color: "#eab308", vol: "± 150–250 mL", store: "≤ −25 °C (1 tahun); cairkan 30–37 °C, berikan segera (idealnya ≤ 6 jam)",
		ind: ["Perdarahan dengan PT/APTT > 1,5× normal atau INR > 1,5", "DIC dengan perdarahan", "Pembalikan warfarin bila PCC tidak ada", "Transfusi masif (rasio PRC:FFP mendekati 1:1–2:1)", "TTP (plasmaferesis)"],
		dose: "10–15 mL/kg", rise: "Faktor pembekuan naik ± 15–20%",
		care: ["Bukan untuk pengganti volume atau albumin", "Golongan ABO harus cocok (AB = donor universal plasma)"] },
	{ id: "cryo", name: "Kriopresipitat (AHF)", emoji: "❄️", color: "#0ea5e9", vol: "± 15–20 mL/unit", store: "≤ −25 °C; setelah dicairkan berikan ≤ 4–6 jam",
		ind: ["Fibrinogen < 150 mg/dL (1,5 g/L) dengan perdarahan (DIC, perdarahan pascapersalinan, transfusi masif)", "Hemofilia A / penyakit von Willebrand bila konsentrat faktor tidak tersedia"],
		dose: "1 unit per 10 kg BB (dewasa ± 8–10 unit)", rise: "Fibrinogen naik ± 50 mg/dL per 10 unit pada dewasa",
		care: ["Kaya faktor VIII, fibrinogen, faktor XIII, vWF"] },
];
export const TX_STEPS: [string, string][] = [
	["Indikasi & persetujuan", "Pastikan indikasi jelas, jelaskan manfaat-risiko, isi informed consent, kirim sampel crossmatch dengan label lengkap."],
	["Cek identitas di samping pasien", "Dua petugas mencocokkan nama, tanggal lahir/RM, golongan darah ABO & Rh, nomor kantong, tanggal kedaluwarsa, dan hasil crossmatch."],
	["Siapkan jalur", "Kateter 18–20 G (dewasa), set transfusi dengan filter 170–200 µm. Hanya NaCl 0,9% boleh satu jalur — bukan RL, D5, atau obat lain."],
	["Mulai pelan", "15 menit pertama pelan (± 2 mL/menit) dan perawat tetap di samping pasien — reaksi berat biasanya muncul di awal."],
	["Pantau tanda vital", "Sebelum mulai, 15 menit pertama, tiap jam, dan di akhir transfusi: suhu, nadi, tekanan darah, napas, keluhan."],
	["Selesaikan tepat waktu", "PRC selesai ≤ 4 jam, TC & FFP ± 30–60 menit. Gunakan penghangat darah pada transfusi cepat/masif."],
	["Dokumentasi", "Catat nomor kantong, jam mulai-selesai, volume, tanda vital, dan reaksi bila ada. Simpan label kantong di rekam medis."],
];
export interface TxReact { name: string; when: string; sign: string; act: string; tone: "red" | "amber" }
export const TX_REACT: TxReact[] = [
	{ name: "Reaksi hemolitik akut (ABO tidak cocok)", when: "Menit-menit awal", sign: "Demam, menggigil, nyeri pinggang/dada, hipotensi, urin merah gelap, perdarahan (DIC)", act: "HENTIKAN transfusi, pertahankan jalur dengan NaCl 0,9%, resusitasi cairan, jaga diuresis > 1 mL/kg/jam, lapor bank darah, kirim kantong + sampel darah & urin, cek ulang identitas.", tone: "red" },
	{ name: "Anafilaksis", when: "Menit-menit awal", sign: "Sesak/mengi, hipotensi, angioedema, urtikaria luas", act: "HENTIKAN, epinefrin IM 0,01 mg/kg (maks 0,5 mg) paha anterolateral, O₂, cairan, ulangi epinefrin 5–15 menit bila perlu. Selanjutnya gunakan WE.", tone: "red" },
	{ name: "TRALI (cedera paru akut terkait transfusi)", when: "≤ 6 jam", sign: "Sesak berat, hipoksemia, hipotensi, demam; foto toraks infiltrat bilateral", act: "HENTIKAN, O₂/ventilasi, dukungan hemodinamik. JANGAN diuretik. Lapor bank darah.", tone: "red" },
	{ name: "TACO (kelebihan volume)", when: "Selama/≤ 12 jam", sign: "Sesak, ortopnea, hipertensi, JVP naik, ronki basah", act: "HENTIKAN/perlambat, posisi duduk, O₂, furosemid IV. Pencegahan: transfusi pelan (1 mL/kg/jam) pada lansia/gagal jantung.", tone: "amber" },
	{ name: "Kontaminasi bakteri (sepsis)", when: "Selama/segera setelah (sering TC)", sign: "Demam tinggi, menggigil hebat, hipotensi", act: "HENTIKAN, kultur darah pasien & kantong, antibiotik spektrum luas, tata laksana syok sepsis.", tone: "red" },
	{ name: "Reaksi demam non-hemolitik (FNHTR)", when: "Selama/≤ 4 jam", sign: "Suhu naik ≥ 1 °C, menggigil, tanpa tanda hemolisis", act: "Hentikan sementara, singkirkan hemolisis, parasetamol. Boleh dilanjutkan pelan bila stabil (kantong baru bila curiga).", tone: "amber" },
	{ name: "Alergi ringan (urtikaria)", when: "Selama", sign: "Gatal & biduran lokal tanpa gejala lain", act: "Hentikan sementara, antihistamin (difenhidramin/CTM). Lanjutkan pelan bila gejala hilang.", tone: "amber" },
	{ name: "Hipokalsemia/hiperkalemia, hipotermia", when: "Transfusi masif", sign: "Parestesia, aritmia, menggigil", act: "Kalsium glukonat sesuai kadar, penghangat darah, pantau elektrolit.", tone: "amber" },
];

// ---------------------------------------------------------------- pengenceran & kompatibilitas obat IV
export interface IvDrug { id: string; name: string; drug?: string; dil: string; rate: string; ok: string[]; no: string[]; note: string; alert?: boolean }
export const IVDIL: IvDrug[] = [
	{ id: "seftriakson", name: "Seftriakson", drug: "seftriakson", dil: "Rekonstitusi 1 g dengan 10 mL aqua; drip dalam 50–100 mL NaCl 0,9% atau D5", rate: "Bolus 2–4 menit, atau drip 30 menit (dosis > 1 g → drip)", ok: ["NaCl 0,9%", "D5"], no: ["RL, Ringer asetat & semua larutan berkalsium (endapan kalsium-seftriakson, terutama neonatus)", "Aminoglikosida dalam satu kantong"], note: "Neonatus: jangan diberikan dalam 48 jam bersama kalsium IV." },
	{ id: "ampisilin", name: "Ampisilin (± sulbaktam)", drug: "ampisilin", dil: "Rekonstitusi lalu encerkan dengan NaCl 0,9%", rate: "Bolus 3–5 menit, atau drip 15–30 menit", ok: ["NaCl 0,9%"], no: ["D5 (cepat terurai)", "Aminoglikosida dalam satu kantong/selang"], note: "Berikan segera setelah dilarutkan (stabil ± 4–8 jam di NaCl)." },
	{ id: "sefotaksim", name: "Sefotaksim", drug: "sefotaksim", dil: "Rekonstitusi; drip dalam 50–100 mL NaCl/D5", rate: "Bolus 3–5 menit atau drip 20–60 menit", ok: ["NaCl 0,9%", "D5", "RL"], no: ["Natrium bikarbonat", "Aminoglikosida dalam satu kantong"], note: "Pilihan sefalosporin untuk neonatus bila butuh kalsium IV." },
	{ id: "gentamisin", name: "Gentamisin", drug: "gentamisin", dil: "Encerkan dalam 50–100 mL NaCl 0,9%/D5", rate: "Drip 30–60 menit", ok: ["NaCl 0,9%", "D5"], no: ["Penisilin/sefalosporin dalam satu kantong (inaktivasi) — beri terpisah, bilas di antaranya", "Furosemid (ototoksik aditif)"], note: "Dosis sekali sehari lebih aman; pantau fungsi ginjal." },
	{ id: "metronidazol", name: "Metronidazol infus", drug: "metronidazol", dil: "Siap pakai 500 mg/100 mL — jangan diencerkan", rate: "Drip 20–60 menit", ok: ["Selang terpisah"], no: ["Dicampur obat lain dalam kantong"], note: "Lindungi dari cahaya; jangan disimpan di kulkas (mengkristal)." },
	{ id: "meropenem", name: "Meropenem", drug: "meropenem", dil: "Rekonstitusi; 50–100 mL NaCl 0,9%", rate: "Drip 15–30 menit, atau diperpanjang 3 jam pada infeksi berat", ok: ["NaCl 0,9% (paling stabil)", "D5 (stabilitas singkat)"], no: ["Dicampur obat lain"], note: "Gunakan ≤ 1 jam (D5) atau ≤ 3–8 jam (NaCl) setelah dilarutkan." },
	{ id: "vankomisin", name: "Vankomisin", drug: "vankomisin", dil: "Rekonstitusi; encerkan hingga ≤ 5 mg/mL (500 mg dalam ≥ 100 mL)", rate: "≥ 60 menit (maks 10 mg/menit)", ok: ["NaCl 0,9%", "D5"], no: ["Beta-laktam dalam satu kantong", "Bolus cepat"], note: "Infus terlalu cepat → red man syndrome (kemerahan, gatal, hipotensi): perlambat." },
	{ id: "levofloksasin", name: "Levofloksasin / siprofloksasin infus", drug: "levofloksasin", dil: "Siap pakai (levo 500 mg/100 mL; cipro 200 mg/100 mL)", rate: "Levo 500 mg ≥ 60 menit; cipro ≥ 60 menit", ok: ["NaCl 0,9%", "D5"], no: ["Larutan berkation (Ca, Mg) satu selang", "Heparin (cipro)"], note: "Infus cepat → hipotensi." },
	{ id: "omeprazol", name: "Omeprazol / esomeprazol IV", drug: "omeprazol", dil: "40 mg dalam 100 mL NaCl 0,9% (atau D5)", rate: "Drip 20–30 menit; atau bolus 40 mg dalam 10 mL ≥ 3–5 menit", ok: ["NaCl 0,9% (stabil 12 jam)", "D5 (stabil ± 6 jam)"], no: ["Dicampur obat lain"], note: "Perdarahan SCBA: bolus 80 mg lalu drip 8 mg/jam (praktik lokal dapat 40 mg tiap 12 jam)." },
	{ id: "ondansetron", name: "Ondansetron", drug: "ondansetron", dil: "Bolus tanpa encer atau dalam 50 mL NaCl/D5", rate: "Bolus ≥ 30 detik (lebih aman 2–5 menit) atau drip 15 menit", ok: ["NaCl 0,9%", "D5", "RL"], no: ["Larutan basa (bikarbonat, furosemid dalam satu spuit)"], note: "Dosis tunggal IV > 16 mg → risiko QT memanjang." },
	{ id: "furosemid", name: "Furosemid", drug: "furosemid", dil: "Bolus langsung atau drip dalam NaCl 0,9%", rate: "Bolus ≤ 4 mg/menit (cegah ototoksik); drip 5–40 mg/jam", ok: ["NaCl 0,9%", "RL"], no: ["D5/larutan asam (dapat mengendap)", "Ondansetron, dobutamin, midazolam satu spuit"], note: "Lindungi dari cahaya." },
	{ id: "fenitoin", name: "Fenitoin", drug: "fenitoin", dil: "HANYA NaCl 0,9% (1–10 mg/mL), gunakan filter in-line", rate: "Dewasa ≤ 50 mg/menit; anak ≤ 1 mg/kg/menit", ok: ["NaCl 0,9% saja"], no: ["D5 & semua larutan dekstrosa (endapan)", "Obat lain satu selang"], note: "Bilas NaCl sebelum & sesudah; pantau EKG & TD (aritmia, hipotensi); ekstravasasi → purple glove syndrome.", alert: true },
	{ id: "diazepam", name: "Diazepam IV", drug: "diazepam", dil: "Tidak diencerkan (mengendap dalam cairan)", rate: "Bolus pelan ≤ 5 mg/menit (anak ≤ 1–2 mg/menit)", ok: ["Langsung ke vena/port terdekat"], no: ["Dicampur obat/cairan apa pun", "Drip"], note: "Siapkan bantuan napas (depresi napas).", alert: true },
	{ id: "amiodaron", name: "Amiodaron", drug: "amiodaron", dil: "HANYA D5: loading 150–300 mg dalam 100 mL D5", rate: "Loading 10–20 menit (henti jantung: 300 mg bolus), lalu 1 mg/menit 6 jam → 0,5 mg/menit 18 jam", ok: ["D5"], no: ["NaCl untuk infus lama (kurang stabil)", "Heparin, bikarbonat satu selang"], note: "Konsentrasi > 2 mg/mL lewat vena sentral; flebitis sering.", alert: true },
	{ id: "norepinefrin", name: "Norepinefrin", drug: "norepinefrin", dil: "4 mg dalam 50 mL D5 (80 mcg/mL) atau 250 mL (16 mcg/mL)", rate: "0,05–0,5 mcg/kg/menit, titrasi MAP ≥ 65", ok: ["D5 (mencegah oksidasi)", "NaCl 0,9% (dapat dipakai)"], no: ["Natrium bikarbonat/larutan basa (inaktivasi)"], note: "Idealnya vena sentral; ekstravasasi → fentolamin lokal.", alert: true },
	{ id: "dopamin", name: "Dopamin / dobutamin", drug: "dopamin", dil: "200 mg dalam 50 mL (4 mg/mL) NaCl/D5", rate: "Dopamin 5–20 mcg/kg/menit; dobutamin 2,5–20 mcg/kg/menit", ok: ["NaCl 0,9%", "D5", "RL"], no: ["Natrium bikarbonat", "Furosemid (dobutamin)"], note: "Gunakan syringe pump; jangan dibilas cepat (bolus obat).", alert: true },
	{ id: "insulin", name: "Insulin reguler (drip)", drug: "insulin", dil: "50 IU dalam 50 mL NaCl 0,9% (1 IU/mL)", rate: "KAD: 0,1 IU/kg/jam (setelah K ≥ 3,3 mmol/L)", ok: ["NaCl 0,9%"], no: ["Dicampur obat lain"], note: "Alirkan ± 20 mL lewat selang sebelum dipasang (insulin menempel di plastik). Cek GDS tiap jam.", alert: true },
	{ id: "heparin", name: "Heparin (UFH)", drug: "heparin", dil: "25.000 IU dalam 250–500 mL NaCl/D5 (atau 50 mL syringe pump)", rate: "Bolus 80 IU/kg lalu 18 IU/kg/jam, titrasi aPTT", ok: ["NaCl 0,9%", "D5"], no: ["Amiodaron, levofloksasin, vankomisin satu selang"], note: "Obat high-alert: cek ganda dosis & pompa.", alert: true },
	{ id: "kcl", name: "KCl pekat (7,46% = 1 mEq/mL)", drug: "kcl", dil: "WAJIB diencerkan; perifer ≤ 40 mEq/L (mis. 20 mEq dalam 500 mL)", rate: "≤ 10 mEq/jam perifer; ≤ 20 mEq/jam lewat vena sentral dengan monitor EKG", ok: ["NaCl 0,9%", "RL", "D5 (kurang disukai pada hipokalemia berat)"], no: ["BOLUS/IV langsung — fatal", "Menambahkan ke kantong yang sedang menggantung tanpa dikocok"], note: "Obat high-alert: simpan terpisah, label merah, kocok kantong setelah ditambahkan.", alert: true },
	{ id: "mgso4", name: "MgSO₄ 20%/40%", drug: "mgso4", dil: "Loading: 4 g (10 mL MgSO₄ 40% + 10 mL aqua = 20%) IV pelan; rumatan 6 g dalam 500 mL RL/NaCl", rate: "Loading 15–20 menit; rumatan 1 g/jam (28 tetes/menit makro)", ok: ["NaCl 0,9%", "RL", "D5"], no: ["Natrium bikarbonat, kalsium (endapan)"], note: "Pantau refleks patela, napas ≥ 12/menit, diuresis ≥ 30 mL/jam; antidot kalsium glukonat 1 g IV.", alert: true },
	{ id: "oksitosin", name: "Oksitosin", drug: "oksitosin", dil: "Induksi: 5 IU dalam 500 mL RL/NaCl; pencegahan PPH: 10 IU IM atau 20–40 IU dalam 1 L", rate: "Induksi mulai 8 tetes/menit, naik 4 tetes tiap 30 menit (maks 40); PPH 60 tetes/menit", ok: ["RL", "NaCl 0,9%"], no: ["Bolus IV cepat (hipotensi)"], note: "Pantau his & DJJ; hentikan bila hiperstimulasi." },
	{ id: "kalsium", name: "Kalsium glukonat 10%", drug: "kalsiumglukonat", dil: "10 mL diencerkan dengan 10–20 mL NaCl/D5", rate: "≥ 5–10 menit dengan monitor EKG", ok: ["NaCl 0,9%", "D5"], no: ["Natrium bikarbonat & fosfat (endapan)", "Seftriakson (neonatus)"], note: "Ekstravasasi → nekrosis jaringan." },
	{ id: "bikarbonat", name: "Natrium bikarbonat 8,4%", drug: "natbik", dil: "Encerkan 1:1 dengan aqua/D5 untuk perifer (anak & neonatus 4,2%)", rate: "Pelan; 1 mEq/kg", ok: ["D5", "aqua"], no: ["Kalsium, katekolamin (adrenalin, NE, dopamin) — bilas selang sebelum & sesudah"], note: "Sangat iritatif; hanya untuk indikasi spesifik (hiperkalemia berat, keracunan TCA, asidosis berat tertentu)." },
	{ id: "parasetamol", name: "Parasetamol infus", drug: "paracetamol", dil: "Siap pakai 1 g/100 mL", rate: "Drip 15 menit", ok: ["Selang tersendiri"], no: ["Dicampur obat lain"], note: "BB < 50 kg: 15 mg/kg (≤ 60 mg/kg/hari)." },
	{ id: "traneksamat", name: "Asam traneksamat", drug: "traneksamat", dil: "1 g dalam 100 mL NaCl 0,9%", rate: "10 menit (± 100 mg/menit); jangan bolus cepat", ok: ["NaCl 0,9%", "D5", "RL"], no: ["Darah/komponen darah dalam satu jalur", "Penisilin"], note: "Trauma: berikan ≤ 3 jam sejak cedera; PPH: 1 g, ulangi 30 menit bila masih berdarah." },
	{ id: "aminofilin", name: "Aminofilin", drug: "aminofilin", dil: "Encerkan dalam 50–100 mL NaCl/D5", rate: "Loading 5 mg/kg dalam ≥ 20–30 menit, lalu 0,5 mg/kg/jam", ok: ["NaCl 0,9%", "D5"], no: ["Bolus cepat (aritmia, kejang)"], note: "Lewati loading bila pasien sudah minum teofilin." },
	{ id: "nikardipin", name: "Nikardipin", drug: "nikardipin", dil: "10 mg dalam 100 mL (0,1 mg/mL) NaCl/D5", rate: "Mulai 5 mg/jam, naik 2,5 mg/jam tiap 5–15 menit (maks 15 mg/jam)", ok: ["NaCl 0,9%", "D5"], no: ["Natrium bikarbonat, RL"], note: "Lewat perifer: ganti lokasi infus tiap 12 jam (flebitis)." },
	{ id: "asiklovir", name: "Asiklovir IV", drug: "asiklovir", dil: "Encerkan ≤ 7 mg/mL dalam NaCl/D5", rate: "Drip ≥ 60 menit", ok: ["NaCl 0,9%", "D5"], no: ["Bolus (kristal di tubulus ginjal)"], note: "Hidrasi adekuat; sesuaikan dosis ginjal." },
];

// ---------------------------------------------------------------- nebulisasi
export interface NebDev { id: string; name: string; how: string; pros: string[]; cons: string[]; fit: string }
export const NEB_DEV: NebDev[] = [
	{ id: "jet", name: "Jet (kompresor)", how: "Udara bertekanan dari kompresor atau tabung O₂ (6–8 L/menit) memecah cairan obat menjadi kabut halus.", pros: ["Paling umum & murah", "Bisa semua obat, termasuk suspensi (budesonid)", "Bisa memakai oksigen di IGD"], cons: ["Bising, butuh listrik", "Waktu 10–15 menit", "Sisa obat ± 1 mL tertinggal di cup"], fit: "Rumah, puskesmas, IGD" },
	{ id: "us", name: "Ultrasonik", how: "Kristal bergetar frekuensi tinggi mengubah cairan menjadi kabut.", pros: ["Senyap & cepat", "Kabut banyak"], cons: ["TIDAK untuk suspensi (budesonid kurang efektif)", "Panas dapat merusak obat tertentu", "Lebih mahal"], fit: "Obat larutan (salbutamol, NaCl)" },
	{ id: "mesh", name: "Mesh (vibrating mesh)", how: "Membran berlubang mikro bergetar dan mendorong obat menjadi partikel seragam.", pros: ["Senyap, kecil, pakai baterai — praktis dibawa", "Cepat, sisa obat sangat sedikit"], cons: ["Mahal", "Mesh mudah tersumbat — harus rajin dibersihkan"], fit: "Pasien kronik yang sering bepergian" },
];
export interface NebDrug { id: string; name: string; drug?: string; cls: string; prep: string; use: string; adult: string; child: string; calc?: { mgkg?: number; min: number; max: number; conc: number; unit: string; adult: number; child?: number }; se: string; note: string; color: string }
export const NEB_DRUGS: NebDrug[] = [
	{ id: "salbutamol", name: "Salbutamol", drug: "salbutamol", cls: "Bronkodilator β2-agonis kerja singkat", prep: "Nebule 2,5 mg/2,5 mL", color: "#0284c7",
		use: "Serangan asma, PPOK eksaserbasi, mengi akibat bronkospasme", adult: "2,5–5 mg; serangan: tiap 20 menit 3× dalam jam pertama, lalu tiap 1–4 jam sesuai respons", child: "0,15 mg/kg (min 1,25 mg, maks 5 mg); < 5 tahun umumnya 2,5 mg; serangan: tiap 20 menit 3×",
		calc: { mgkg: 0.15, min: 1.25, max: 5, conc: 1, unit: "mg", adult: 2.5 }, se: "Berdebar, takikardia, tremor, hipokalemia", note: "Serangan ringan–sedang: MDI + spacer (4–10 semprot) sama efektifnya dengan nebulisasi." },
	{ id: "ipratropium", name: "Ipratropium bromida", drug: "ipratropium", cls: "Bronkodilator antikolinergik", prep: "Larutan 0,25 mg/mL (vial 2 mL = 0,5 mg)", color: "#7c3aed",
		use: "Tambahan salbutamol pada serangan asma sedang–berat; PPOK", adult: "0,5 mg (2 mL) bersama salbutamol, tiap 20 menit 3× pada jam pertama, lalu tiap 4–6 jam", child: "6–12 tahun 0,25 mg; < 6 tahun 0,125–0,25 mg, bersama salbutamol",
		calc: { min: 0.125, max: 0.5, conc: 0.25, unit: "mg", adult: 0.5, child: 0.25 }, se: "Mulut kering; glaukoma akut bila kabut masuk mata (gunakan mouthpiece)", note: "Manfaat terbesar pada 1 jam pertama serangan berat; tidak untuk rumatan asma anak." },
	{ id: "combivent", name: "Salbutamol + ipratropium", drug: "ipratropium", cls: "Kombinasi bronkodilator", prep: "UDV 2,5 mL = salbutamol 2,5 mg + ipratropium 0,5 mg", color: "#4f46e5",
		use: "Serangan asma sedang–berat & PPOK eksaserbasi (dewasa)", adult: "1 vial, tiap 20 menit 3× pada jam pertama lalu tiap 4–6 jam", child: "< 12 tahun: gunakan sediaan terpisah sesuai dosis masing-masing",
		se: "Seperti kedua obat", note: "Satu vial praktis untuk IGD dewasa." },
	{ id: "budesonid", name: "Budesonid", drug: "budesonid", cls: "Kortikosteroid inhalasi", prep: "Respules 0,25 mg/mL & 0,5 mg/mL (2 mL)", color: "#16a34a",
		use: "Croup ringan–sedang (alternatif deksametason), asma persisten anak yang sulit memakai inhaler", adult: "Asma: 1–2 mg 2× sehari", child: "Croup: 2 mg dosis tunggal. Asma persisten: 0,25–0,5 mg 2× sehari (maks 1 mg/hari pada anak kecil)",
		se: "Kandidiasis mulut, suara serak, iritasi kulit wajah", note: "Suspensi — gunakan nebulizer JET (bukan ultrasonik). Kumur & cuci muka sesudahnya." },
	{ id: "epinefrin", name: "Epinefrin (adrenalin) 1:1000", drug: "epinefrin", cls: "Agonis α/β — mengurangi edema laring", prep: "Ampul 1 mg/mL", color: "#dc2626",
		use: "Croup sedang–berat (stridor saat istirahat), angioedema saluran napas atas (sambil epinefrin IM)", adult: "Edema laring: 1–5 mL (1–5 mg) tanpa pengenceran", child: "Croup: 0,5 mL/kg (maks 5 mL) larutan 1:1000 tanpa diencerkan",
		calc: { mgkg: 0.5, min: 0.5, max: 5, conc: 1, unit: "mL", adult: 5 }, se: "Takikardia, pucat, tremor", note: "Efek mulai 10–30 menit & hilang ± 2 jam → observasi ≥ 2–3 jam setelah dosis terakhir (rebound). Selalu beri juga deksametason." },
	{ id: "ns3", name: "NaCl 3% (salin hipertonik)", cls: "Mukoaktif/osmotik", prep: "4 mL per nebulisasi", color: "#0891b2",
		use: "Bronkiolitis yang dirawat inap (bukti terbatas), bronkiektasis & fibrosis kistik (7%)", adult: "4 mL (3–7%) 1–2× sehari", child: "Bronkiolitis rawat inap: 4 mL tiap 6–8 jam",
		se: "Batuk, bronkospasme", note: "Pada pasien asma beri salbutamol lebih dahulu. Tidak dianjurkan rutin di IGD." },
	{ id: "ns09", name: "NaCl 0,9%", cls: "Pengencer & pelembap", prep: "Ampul/flakon", color: "#64748b",
		use: "Pengencer obat hingga volume 3–4 mL; melembapkan jalan napas", adult: "2–4 mL", child: "2–3 mL",
		se: "—", note: "Nebulisasi NaCl saja tidak terbukti memperbaiki batuk pilek biasa." },
	{ id: "nac", name: "N-asetilsistein", drug: "nac", cls: "Mukolitik", prep: "Ampul inhalasi 300 mg/3 mL (10%)", color: "#a16207",
		use: "Sekret kental pada bronkiektasis, PPOK, pasien terintubasi", adult: "3 mL (300 mg) 1–2× sehari, 5–10 hari", child: "> 2 tahun: 1–3 mL 1–2× sehari",
		se: "Bronkospasme, bau belerang, mual", note: "Beri bronkodilator lebih dahulu; siapkan suction pada pasien lemah batuk." },
];
export const NEB_STEPS: { t: string; d: string; art: string }[] = [
	{ t: "Siapkan alat", d: "Cuci tangan. Rakit kompresor – selang – cup obat – masker/mouthpiece di permukaan datar dekat stopkontak.", art: "prep" },
	{ t: "Masukkan obat", d: "Tuang dosis obat ke cup. Tambahkan NaCl 0,9% hingga total 3–4 mL bila perlu. Tutup rapat, cup tetap tegak.", art: "fill" },
	{ t: "Pasang masker", d: "Duduk tegak (anak dipangku). Masker menutupi hidung & mulut rapat — atau mouthpiece di antara gigi, bibir menutup.", art: "mask" },
	{ t: "Nyalakan & hirup", d: "Bernapas biasa lewat mulut; sesekali tarik napas dalam dan tahan 2–3 detik. Ketuk cup bila tetesan menempel di dinding.", art: "breathe" },
	{ t: "Selesai", d: "Hentikan saat kabut habis atau berbunyi berderak (± 10–15 menit). Setelah steroid: kumur dan cuci muka.", art: "done" },
	{ t: "Bersihkan", d: "Cuci cup & masker dengan air sabun hangat, bilas, keringkan di udara. Selang jangan dicuci. Ganti kit sesuai anjuran.", art: "clean" },
];
export const NEB_DANGER = ["Tetap sesak atau mengi setelah 3× nebulisasi dalam 1 jam", "Bibir/ujung jari kebiruan, SpO₂ < 92%", "Sulit bicara/menyusu, tampak lelah atau mengantuk", "Retraksi dada dalam, napas sangat cepat", "Stridor saat istirahat pada anak (croup berat)"];
