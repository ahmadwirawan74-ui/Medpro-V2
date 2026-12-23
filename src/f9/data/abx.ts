/**
 * MedPro 9 — keterangan penatagunaan antibiotik untuk obat yang ada di database MedPro.
 * Kategori AWaRe mengikuti klasifikasi WHO (daftar 2025 dikonfirmasi keberadaannya; kategori tiap obat belum dicocokkan satu per satu dengan lembar aslinya).
 * Aktivitas adalah spektrum umum, bukan hasil uji kepekaan. "r" = resistansi yang diharapkan (EUCAST expected resistant phenotypes v1.2) atau tidak punya sasaran kerja.
 */
export type Aware = "A" | "W" | "R"; export type Akt = "2" | "1" | "0" | "r" | "-";
export const AWARE: Record<Aware, [string, string, string]> = { A: ["Access", "Pilihan pertama atau kedua untuk infeksi umum, potensi resistansi lebih rendah", "#16a34a"], W: ["Watch", "Potensi resistansi lebih tinggi; dipakai untuk indikasi terbatas", "#d97706"], R: ["Reserve", "Pilihan terakhir untuk kuman multiresisten", "#dc2626"] };
export const KUMAN: [string, string, string][] = [["sa", "MSSA", "Staphylococcus aureus peka metisilin"], ["mr", "MRSA", "Staphylococcus aureus resisten metisilin"], ["st", "Streptokokus", "Streptokokus grup A dan pneumokokus"], ["en", "Enterokokus", "Enterococcus faecalis"], ["eb", "E. coli & Klebsiella", "Enterobacterales"], ["hi", "H. influenzae", "Haemophilus influenzae dan Moraxella"], ["pa", "Pseudomonas", "Pseudomonas aeruginosa"], ["ao", "Anaerob mulut", "Anaerob mulut dan Clostridium"], ["bf", "Bacteroides", "Bacteroides fragilis"], ["at", "Atipikal", "Mycoplasma, Chlamydia, Legionella"]];
export const AKT: Record<Akt, [string, string]> = { "2": ["Umumnya aktif", "Spektrum umum mencakup kelompok ini. Tetap ikuti hasil kultur bila ada."], "1": ["Bervariasi", "Resistansi didapat sering, atau berbeda antarspesies. Butuh uji kepekaan."], "0": ["Tidak dianjurkan", "Aktivitas lemah atau resistansi didapat sangat umum."], r: ["Resistansi yang diharapkan", "Kuman ini secara alami tidak peka, atau obat tidak punya sasaran kerja padanya. Uji kepekaan tidak diperlukan."], "-": ["Tidak relevan", "Obat ini hanya mencapai kadar efektif di urine."] };
export interface AbxX { g: string; a: Aware; s: string; p: string; c?: Partial<Record<string, string>> }
const x = (g: string, a: Aware, s: string, p: string, c?: AbxX["c"]): AbxX => ({ g, a, s: s.replace(/ /g, ""), p, c });
/** urutan aktivitas mengikuti KUMAN: sa mr st en eb hi pa ao bf at */
export const ABXX: Record<string, AbxX> = {
	amoksisilin: x("Penisilin", "A", "0 0 2 2 1 1 r 1 0 r", "Baik di telinga tengah, sinus, paru, dan urine", { sa: "Sebagian besar isolat menghasilkan penisilinase.", eb: "Klebsiella diharapkan resisten; E. coli sering resisten karena beta-laktamase." }),
	amoksiklav: x("Penisilin + penghambat", "A", "2 0 2 2 1 2 r 2 1 r", "Baik di sinus, paru, kulit, dan urine", { bf: "Resistansi Bacteroides meningkat di banyak tempat." }),
	ampisilin: x("Penisilin", "A", "0 0 2 2 1 1 r 1 0 r", "Masuk LCS saat meningen meradang; aktif terhadap Listeria", { eb: "Klebsiella diharapkan resisten; E. coli sering resisten." }),
	gentamisin: x("Aminoglikosida", "A", "1 1 r r 1 2 1 r r r", "Baik di urine; buruk di LCS, paru, dan abses", { st: "Resistansi tingkat rendah. Dipakai hanya sebagai kombinasi sinergis.", en: "Hanya sinergis bersama penisilin bila tidak ada resistansi tingkat tinggi." }),
	amikasin: x("Aminoglikosida", "A", "1 0 r r 2 2 2 r r r", "Baik di urine; buruk di LCS, paru, dan abses"),
	seftriakson: x("Sefalosporin generasi 3", "W", "2 0 2 r 1 2 r 1 0 r", "Masuk LCS; ekskresi empedu tinggi", { eb: "Penghasil ESBL resisten.", en: "Semua sefalosporin tidak aktif terhadap enterokokus." }),
	sefotaksim: x("Sefalosporin generasi 3", "W", "2 0 2 r 1 2 r 1 0 r", "Masuk LCS saat meningen meradang", { eb: "Penghasil ESBL resisten." }),
	sefiksim: x("Sefalosporin generasi 3", "W", "0 0 1 r 1 2 r 0 0 r", "Kadar baik di urine; kadar serum rendah", { eb: "Penghasil ESBL resisten." }),
	seftazidim: x("Sefalosporin generasi 3", "W", "0 0 1 r 1 2 2 0 0 r", "Masuk LCS; baik di paru dan urine", { pa: "Punya aktivitas antipseudomonas, tetapi tetap perlu uji kepekaan." }),
	sefadroksil: x("Sefalosporin generasi 1", "A", "2 0 2 r 1 0 r 1 0 r", "Baik di kulit dan urine; tidak masuk LCS"), sefaleksin: x("Sefalosporin generasi 1", "A", "2 0 2 r 1 0 r 1 0 r", "Baik di kulit dan urine; tidak masuk LCS"), sefazolin: x("Sefalosporin generasi 1", "A", "2 0 2 r 1 0 r 1 0 r", "Baik di jaringan lunak dan tulang; tidak masuk LCS. Umum untuk profilaksis bedah"),
	sefuroksim: x("Sefalosporin generasi 2", "W", "2 0 2 r 1 2 r 1 0 r", "Baik di paru dan sinus"),
	azitromisin: x("Makrolida", "W", "1 0 1 0 0 2 r 1 0 2", "Menumpuk di dalam sel dan paru; kadar serum dan LCS rendah", { eb: "Pengecualian: Salmonella Typhi dan Shigella." }), eritromisin: x("Makrolida", "W", "1 0 1 0 r 0 r 1 0 2", "Baik di jaringan lunak dan paru; tidak masuk LCS"), klaritromisin: x("Makrolida", "W", "1 0 1 0 r 1 r 1 0 2", "Menumpuk di dalam sel dan paru"),
	siprofloksasin: x("Fluorokuinolon", "W", "1 0 0 0 1 2 1 0 0 1", "Baik di urine, prostat, tulang, dan saluran cerna", { st: "Aktivitas terhadap pneumokokus lemah.", eb: "Resistansi E. coli tinggi di banyak negara." }), levofloksasin: x("Fluorokuinolon", "W", "1 0 2 1 1 2 1 1 0 2", "Baik di paru, urine, prostat, dan tulang", { st: "Dikenal sebagai kuinolon respiratori.", eb: "Resistansi E. coli tinggi di banyak negara." }),
	kotrimoksazol: x("Sulfonamida", "A", "1 1 1 0 1 1 r 0 0 0", "Baik di urine, prostat, paru, dan LCS", { mr: "MRSA komunitas sering masih peka; tetap uji." }),
	metronidazol: x("Nitroimidazol", "A", "r r r r r r r 2 2 r", "Baik di abses, LCS, dan saluran cerna. Aktif juga terhadap protozoa", { ao: "Kecuali Actinomyces dan Cutibacterium." }),
	doksisiklin: x("Tetrasiklin", "A", "1 1 1 0 1 1 r 1 0 2", "Baik di dalam sel dan paru. Dipakai untuk riketsia, leptospira, dan klamidia"),
	klindamisin: x("Linkosamida", "A", "1 1 1 r r 0 r 2 1 0", "Baik di tulang, kulit, dan abses; tidak masuk LCS", { sa: "Uji D diperlukan bila resisten eritromisin.", bf: "Resistansi Bacteroides meningkat." }),
	kloramfenikol: x("Amfenikol", "A", "1 1 1 1 1 2 r 2 2 1", "Masuk LCS dan mata dengan baik"), tiamfenikol: x("Amfenikol", "A", "1 1 1 1 1 2 r 2 2 1", "Ekskresi aktif di urine dan empedu", { eb: "Data klinis lebih terbatas daripada kloramfenikol." }),
	fenoksimetilpenisilin: x("Penisilin", "A", "0 0 2 0 r 0 r 1 0 r", "Kadar serum rendah; untuk infeksi ringan"), benzatin: x("Penisilin", "A", "0 0 2 0 r 0 r 1 0 r", "Kadar rendah bertahan lama; tidak masuk LCS. Pilihan untuk sifilis dan profilaksis demam rematik"), prokainpenisilin: x("Penisilin", "A", "0 0 2 0 r 0 r 1 0 r", "Kadar sedang selama 12–24 jam"),
	dikloksasilin: x("Penisilin tahan penisilinase", "A", "2 r 1 r r r r 0 0 r", "Baik di kulit dan jaringan lunak"),
	meropenem: x("Karbapenem", "W", "2 0 2 1 2 2 2 2 2 r", "Masuk LCS saat meningen meradang; luas di jaringan", { eb: "Aktif juga terhadap penghasil ESBL. Penghasil karbapenemase resisten.", pa: "Tetap perlu uji kepekaan." }),
	piptazo: x("Penisilin + penghambat", "W", "2 0 2 2 1 2 2 2 2 r", "Baik di abdomen dan paru; tidak andal di LCS", { pa: "Punya aktivitas antipseudomonas, tetapi tetap perlu uji kepekaan.", eb: "Kurang andal untuk penghasil ESBL berat." }),
	vankomisin: x("Glikopeptida", "W", "2 2 2 2 r r r 1 r r", "Masuk LCS terbatas saat meradang; tidak diserap dari usus", { sa: "Untuk MSSA, beta-laktam lebih baik daripada vankomisin.", ao: "Aktif terhadap Clostridium." }),
	nitrofurantoin: x("Nitrofuran", "A", "1 1 - 2 1 - r - - -", "Hanya mencapai kadar efektif di urine kandung kemih", { eb: "E. coli umumnya peka; Proteus, Morganella, dan Serratia diharapkan resisten." }),
};
export const aktOf = (id: string, k: string): Akt => (ABXX[id]?.s[KUMAN.findIndex((q) => q[0] === k)] ?? "-") as Akt;
