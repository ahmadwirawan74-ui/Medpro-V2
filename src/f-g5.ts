/**
 * MedPro 2.2 — Luka kronis & kaki diabetik, ginekologi, urologi, MTBS/MTBM interaktif, dan tab tambahan untuk modul lama:
 * TB kontak & TPT, kegawatan obstetri, nutrisi enteral/parenteral, TDM antibiotik.
 * Rujukan: IWGDF/IDSA 2023; Wagner (1981); Braden Scale; NPIAP 2019; FIGO PALM-COEIN (2018); WHO Emergency contraception (2021);
 * IMS Menopause 2016; AUA BPH (IPSS); EAU Urolithiasis 2024; Buku Bagan MTBS (Kemenkes 2019/2022); Petunjuk Teknis TPT (Kemenkes 2020);
 * WHO TB consolidated guidelines module 1 (2024); RCOG GTG 42 (distosia bahu), GTG 50 (prolaps tali pusat), GTG 20b (sungsang);
 * ESPEN clinical nutrition (2019/2023), NICE CG32 refeeding; ASHP/IDSA vancomycin AUC (2020); Hartford gentamicin (Nicolau 1995).
 */
import { tombolAlat } from "./ct/dwi";
import type { HubView } from "./hub-view";
import { lengkap, belumHasil, card, fmtN, note, result, store } from "./kit";
import { md, numIn, refPage, scoreCalc } from "./f-ref";
import { play } from "./sound";

// ================================================================== LUKA KRONIS
const LUKA = `## Klasifikasi Wagner (ulkus kaki diabetik)
| Derajat | Gambaran | Tata laksana |
| 0 | Kulit utuh, kaki berisiko (deformitas, kalus) | Edukasi, alas kaki, perawatan kuku |
| 1 | Ulkus superfisial | Debridemen, off-loading, balutan lembap |
| 2 | Ulkus dalam sampai tendon/kapsul sendi | + kultur jaringan, antibiotik bila infeksi |
| 3 | Ulkus dalam dengan abses/osteomielitis | Rawat inap, antibiotik IV, debridemen bedah, foto/MRI |
| 4 | Gangren sebagian kaki (jari/forefoot) | Rujuk bedah, nilai vaskularisasi |
| 5 | Gangren seluruh kaki | Amputasi |
## Derajat infeksi IWGDF/IDSA
| Derajat | Kriteria | Terapi |
| Tidak terinfeksi | Tanpa tanda infeksi | Tanpa antibiotik |
| Ringan | ≥ 2 tanda lokal (bengkak, eritema 0,5–2 cm, nyeri, hangat, pus), terbatas kulit/subkutan | Oral 1–2 minggu: amoksisilin-klavulanat / sefaleksin / klindamisin |
| Sedang | Eritema > 2 cm atau jaringan lebih dalam (abses, osteomielitis, fasiitis), tanpa SIRS | Oral/IV; rawat bila perlu |
| Berat | Infeksi + ≥ 2 tanda SIRS | Rawat inap, antibiotik IV spektrum luas, bedah |
!! Pemeriksaan wajib setiap ulkus kaki diabetik :: Neuropati (monofilamen 10 g), vaskular (nadi dorsalis pedis & tibialis posterior; ABI < 0,9 = PAD; > 1,3 = kalsifikasi), probe-to-bone positif = curiga osteomielitis
## Memilih balutan (prinsip TIME: Tissue, Infection, Moisture, Edge)
| Kondisi luka | Pilihan balutan |
| Nekrotik kering / slough | Debridemen; hidrogel (autolitik) |
| Eksudat banyak | Alginat, foam, hidrofiber |
| Eksudat sedikit, granulasi | Hidrokoloid, foam tipis, kasa lembap NaCl |
| Terinfeksi / kolonisasi berat | Antimikroba topikal (silver, PHMB, madu medis, iodin kadeksomer) + antibiotik sistemik bila infeksi klinis |
| Kering | Hidrogel, film transparan |
> Off-loading (mengurangi tekanan) adalah kunci ulkus plantar neuropatik: total contact cast/sepatu khusus, kurangi berjalan. Kontrol gula darah & berhenti merokok.`;
function braden(hub: HubView, el: HTMLElement) {
	scoreCalc(hub, el, { id: "braden", t: "Skala Braden (risiko luka tekan/dekubitus)", items: [["Persepsi sensorik", [["Sangat terbatas/tidak responsif", 1], ["Sangat terbatas", 2], ["Sedikit terbatas", 3], ["Tidak terganggu", 4]]], ["Kelembapan kulit", [["Selalu lembap", 1], ["Sering lembap", 2], ["Kadang lembap", 3], ["Jarang lembap", 4]]], ["Aktivitas", [["Tirah baring", 1], ["Di kursi", 2], ["Kadang berjalan", 3], ["Sering berjalan", 4]]], ["Mobilitas", [["Tidak bergerak", 1], ["Sangat terbatas", 2], ["Sedikit terbatas", 3], ["Tidak terbatas", 4]]], ["Nutrisi", [["Sangat buruk", 1], ["Kurang adekuat", 2], ["Adekuat", 3], ["Sangat baik", 4]]], ["Gesekan & pergeseran", [["Bermasalah", 1], ["Potensial bermasalah", 2], ["Tidak bermasalah", 3]]]], bands: [[0, "Risiko sangat tinggi (≤ 9)", "red", "Reposisi tiap 2 jam, kasur dekubitus, nutrisi & kulit kering, periksa tonjolan tulang tiap shift"], [10, "Risiko tinggi (10–12)", "red", "Reposisi tiap 2 jam, alas pressure-redistributing"], [13, "Risiko sedang (13–14)", "amber", "Jadwal reposisi, bantal pelindung tumit"], [15, "Risiko ringan (15–18)", "amber", "Mobilisasi, kulit bersih kering"], [19, "Tanpa risiko bermakna (19–23)", "green"]] });
	md(el, `## Stadium luka tekan (NPIAP)
| Stadium | Gambaran |
| 1 | Eritema tidak memucat pada kulit utuh |
| 2 | Kehilangan sebagian ketebalan kulit (lepuh/ulkus dangkal merah muda) |
| 3 | Kehilangan seluruh ketebalan kulit, lemak terlihat |
| 4 | Tulang/tendon/otot terpapar |
| Unstageable | Dasar tertutup slough/eskar |
| Deep tissue injury | Kulit utuh ungu-marun, lepuh berisi darah |`);
}
// ================================================================== GINEKOLOGI
const GINE = `## Perdarahan uterus abnormal — FIGO PALM-COEIN
| Struktural (PALM) | Non-struktural (COEIN) |
| Polip | Coagulopathy (von Willebrand, antikoagulan) |
| Adenomiosis | Ovulatory dysfunction (SOPK, tiroid, prolaktin, perimenopause) |
| Leiomioma | Endometrial (gangguan lokal endometrium) |
| Malignancy & hiperplasia | Iatrogenic (KB hormonal, IUD, antikoagulan) |
| | Not yet classified |
1. Singkirkan kehamilan (tes hCG) :: Abortus, KET, mola.
2. Stabilisasi bila perdarahan banyak :: Asam traneksamat 1 g 3×/hari; perdarahan akut berat: estrogen konjugasi/progestin dosis tinggi atau rujuk.
3. Pemeriksaan :: Darah rutin, USG transvaginal/abdomen, TSH, biopsi endometrium bila usia ≥ 45 th atau faktor risiko (obesitas, SOPK, anovulasi lama).
4. Terapi :: Ovulatori: OAINS, asam traneksamat, LNG-IUS; anovulatori: progestin siklik/kontrasepsi kombinasi; struktural: sesuai penyebab (rujuk).
## Kontrasepsi darurat
| Metode | Waktu setelah senggama | Catatan |
| IUD tembaga | ≤ 5 hari (120 jam) | Paling efektif (> 99%), sekaligus kontrasepsi jangka panjang |
| Ulipristal asetat 30 mg | ≤ 120 jam | Lebih efektif dari LNG pada hari 3–5 dan IMT tinggi |
| Levonorgestrel 1,5 mg dosis tunggal | ≤ 72 jam (paling baik < 24 jam) | Tersedia luas; IMT > 30: pertimbangkan dosis 3 mg |
> Bukan abortif; tidak mengganggu kehamilan yang sudah terjadi. Tawarkan kontrasepsi rutin, tes kehamilan bila haid terlambat > 7 hari, skrining IMS.
## Keputihan (vaginitis)
| | Vaginosis bakterial | Kandidiasis | Trikomoniasis |
| Duh | Abu-abu tipis homogen, bau amis | Putih kental seperti keju, gatal | Kuning-hijau berbusa, bau |
| pH | > 4,5 | < 4,5 | > 4,5 |
| Whiff test (KOH) | Positif | Negatif | Sering positif |
| Mikroskop | Clue cells | Hifa/pseudohifa (KOH) | Trikomonas bergerak |
| Terapi | Metronidazol 2 × 500 mg 7 hari | Flukonazol 150 mg dosis tunggal / klotrimazol vaginal 7 hari (hamil) | Metronidazol 2 g dosis tunggal / 2 × 500 mg 7 hari + pasangan |
> Kriteria Amsel (≥ 3 dari 4): duh homogen, pH > 4,5, whiff test positif, clue cells > 20%.
## Menopause
- Gejala vasomotor (hot flush), gangguan tidur, kekeringan vagina, mood; diagnosis klinis (amenore 12 bulan, usia > 45 th)
- Terapi hormon (estrogen ± progestin bila ada uterus) paling efektif untuk gejala vasomotor; mulai < 60 th atau < 10 tahun sejak menopause
- Kontraindikasi: kanker payudara/endometrium, tromboemboli, penyakit hati aktif, perdarahan vagina belum jelas
- Non-hormonal: SSRI/SNRI dosis rendah, gabapentin; estrogen vaginal dosis rendah untuk atrofi; kalsium-vitamin D, latihan beban (osteoporosis)
!! Perdarahan pascamenopause :: Selalu dievaluasi — USG (ketebalan endometrium > 4 mm) & biopsi; curiga kanker endometrium`;
// ================================================================== UROLOGI
function uro(hub: HubView, el: HTMLElement) {
	const Q: [string, [string, number][]][] = ["Rasa tidak tuntas setelah berkemih", "Berkemih lagi < 2 jam", "Aliran terputus-putus", "Sulit menahan berkemih", "Pancaran lemah", "Harus mengejan saat mulai berkemih"].map((t) => [t, [["Tidak pernah", 0], ["< 1 dari 5 kali", 1], ["< separuh", 2], ["± separuh", 3], ["> separuh", 4], ["Hampir selalu", 5]]] as [string, [string, number][]]);
	Q.push(["Bangun malam untuk berkemih (nokturia)", [["0×", 0], ["1×", 1], ["2×", 2], ["3×", 3], ["4×", 4], ["≥ 5×", 5]]]);
	scoreCalc(hub, el, { id: "ipss", t: "IPSS (gejala saluran kemih bawah / BPH)", items: Q, bands: [[0, "Ringan (0–7)", "green", "Watchful waiting, kurangi minum malam, hindari kafein/alkohol, latihan kandung kemih"], [8, "Sedang (8–19)", "amber", "Alfa-bloker (tamsulosin 0,4 mg malam); prostat > 30–40 mL: tambah 5-ARI (finasterid/dutasterid)"], [20, "Berat (20–35)", "red", "Terapi kombinasi; rujuk urologi bila gagal obat, retensi berulang, batu, hematuria, ISK berulang, gangguan ginjal"]], note: "Periksa colok dubur, urinalisis, kreatinin, PSA (setelah diskusi), residu urin." });
	const s = store<{ age: number }>(hub, "kateter", () => ({ age: 6 }));
	const c = card(el, { title: "Ukuran kateter urin", icon: "ruler" }); const r = c.createDiv("mp-ref-row"); const o = c.createDiv();
	numIn(r, "Usia anak", s.age, (v) => { s.age = v; u(); }, "tahun");
	const u = () => { o.empty(); hub.plugin.requestSave(); const fr = Math.round(s.age / 2 + 8); result(o, { label: "Kateter Foley anak", value: `${fr} Fr`, sub: "Rumus (usia ÷ 2) + 8. Neonatus 5–6 Fr (feeding tube); dewasa 14–16 Fr; hematuria berbekuan 20–22 Fr (3 jalur)" }); };
	u();
	md(el, `## Jenis kateter urin
| Jenis | Ciri | Indikasi |
| Foley 2 jalur | Balon fiksasi + 1 saluran drainase | Kateter menetap standar (retensi, monitor diuresis) |
| Foley 3 jalur (three-way) | Tambahan saluran irigasi, ukuran 20–24 Fr | Hematuria berbekuan, irigasi kandung kemih kontinu pascaoperasi |
| Nelaton | Lurus tanpa balon | Kateterisasi intermiten / sesaat (residu, spesimen steril) |
| Coudé (Tiemann) | Ujung bengkok ke atas | Pemasangan sulit pada BPH (ujung diarahkan ke atas/arah jam 12) — oleh tenaga terlatih |
| Silikon penuh | Lebih lama (hingga 12 minggu), lebih jarang kerak | Kateter jangka panjang, alergi lateks |
> Pilih ukuran terkecil yang mengalirkan dengan baik (dewasa 14–16 Fr). Isi balon dengan aqua steril sesuai label (umumnya 10 mL), bukan udara/NaCl.
`);
	md(el, `## Retensi urin akut
1. Pasang kateter uretra (atau suprapubik bila striktur/trauma uretra) :: Pada trauma pelvis dengan darah di meatus: JANGAN kateter uretra → uretrografi/rujuk.
2. Catat volume residu :: > 1 L → pantau diuresis pasca-obstruksi & elektrolit.
3. Cari penyebab :: BPH, obat antikolinergik/opioid, konstipasi, ISK, pascaoperasi, kompresi medula (tanda neurologis!).
4. Mulai alfa-bloker, trial without catheter (TWOC) 2–3 hari kemudian :: Gagal → rujuk urologi.
## Batu saluran kemih
| Ukuran batu ureter | Peluang keluar spontan | Tata laksana |
| ≤ 5 mm | ± 70–80% | Analgesik + terapi ekspulsi medis (tamsulosin 0,4 mg ≤ 4 minggu), minum cukup |
| 5–10 mm | ± 50% (distal) | Tamsulosin; bila gagal → ESWL/URS |
| > 10 mm | Rendah | Rujuk (URS, ESWL, PCNL) |
- Kolik renal: OAINS (ketorolak 30 mg IV / diklofenak) adalah pilihan pertama; opioid bila gagal
!! Kegawatan :: Batu obstruktif + demam/infeksi (pionefrosis) → dekompresi segera (nefrostomi/DJ stent) + antibiotik; anuria (ginjal soliter/bilateral); nyeri tak terkontrol
## Skrotum akut
!! Torsio testis :: Nyeri mendadak hebat, testis tinggi melintang, refleks kremaster hilang, usia remaja → eksplorasi bedah < 6 jam; jangan menunggu USG bila klinis kuat
- Epididimitis: onset bertahap, demam, Prehn sign (nyeri berkurang bila diangkat), piuria → seftriakson + doksisiklin (< 35 th, risiko IMS) atau kuinolon`);
}
// ================================================================== MTBS / MTBM
interface Cls { t: string; tone: "red" | "amber" | "green"; tx: string[]; when: string[] }
interface MMod { id: string; t: string; signs: [string, string][]; cls: (s: Set<string>, age: number) => Cls | null }
const MTBS: MMod[] = [
	{ id: "bahaya", t: "Tanda bahaya umum", signs: [["tbm", "Tidak bisa minum/menyusu"], ["mut", "Memuntahkan semua"], ["kej", "Kejang (sekarang/dalam penyakit ini)"], ["let", "Letargi atau tidak sadar"], ["gel", "Gelisah/rewel"]], cls: (s) => (["tbm", "mut", "kej", "let"].some((x) => s.has(x)) ? { t: "PENYAKIT SANGAT BERAT", tone: "red", when: ["Satu tanda bahaya umum"], tx: ["Lengkapi pemeriksaan segera, beri antibiotik IM dosis pertama bila perlu", "Kejang: diazepam rektal 0,5 mg/kg", "Cegah gula darah turun (ASI/air gula), jaga hangat", "RUJUK SEGERA"] } : null) },
	{ id: "batuk", t: "Batuk / sukar bernapas", signs: [["cepat", "Napas cepat (< 2 bln ≥ 60; 2–12 bln ≥ 50; 1–5 th ≥ 40 x/mnt)"], ["tdd", "Tarikan dinding dada ke dalam"], ["stridor", "Stridor saat tenang"], ["spo", "SpO₂ < 90% (bila ada oksimeter)"], ["whz", "Wheezing"]], cls: (s) => (["tdd", "stridor", "spo"].some((x) => s.has(x)) ? { t: "PNEUMONIA BERAT", tone: "red", when: ["Tarikan dinding dada / stridor / saturasi rendah"], tx: ["Antibiotik dosis pertama (amoksisilin oral atau ampisilin + gentamisin IM)", "O₂ bila tersedia", "RUJUK SEGERA"] } : s.has("cepat") ? { t: "PNEUMONIA", tone: "amber", when: ["Napas cepat"], tx: ["Amoksisilin 2 × 40–45 mg/kg (± 2 × 250 mg 2–12 bln, 2 × 500 mg 1–5 th) selama 3–5 hari", "Wheezing: salbutamol inhalasi", "Pelega tenggorokan aman, kunjungan ulang 2 hari"] } : { t: "BATUK BUKAN PNEUMONIA", tone: "green", when: ["Tanpa napas cepat & tarikan dinding dada"], tx: ["Pelega tenggorokan & pereda batuk aman (madu ≥ 1 th)", "Batuk > 14 hari: rujuk untuk pemeriksaan TB/asma", "Kunjungan ulang 5 hari bila tidak membaik"] }) },
	{ id: "diare", t: "Diare", signs: [["let2", "Letargi/tidak sadar"], ["gel2", "Gelisah/rewel"], ["cekung", "Mata cekung"], ["tbm2", "Tidak bisa minum / malas minum"], ["haus", "Haus, minum dengan lahap"], ["turgor2", "Cubitan kulit perut kembali sangat lambat (> 2 detik)"], ["turgor1", "Cubitan kulit perut kembali lambat"], ["darah", "Darah dalam tinja"], ["14", "Diare ≥ 14 hari"]], cls: (s) => {
		const berat = [s.has("let2"), s.has("cekung"), s.has("tbm2"), s.has("turgor2")].filter(Boolean).length >= 2;
		const ringan = [s.has("gel2"), s.has("cekung"), s.has("haus"), s.has("turgor1")].filter(Boolean).length >= 2;
		const extra = [s.has("darah") ? "DISENTRI: siprofloksasin 15 mg/kg 2× sehari 3 hari" : "", s.has("14") ? "DIARE PERSISTEN: nasihat pemberian makan, vitamin A, rujuk bila dehidrasi" : ""].filter(Boolean);
		if (berat) return { t: "DIARE DEHIDRASI BERAT", tone: "red", when: ["≥ 2 tanda: letargi, mata cekung, tidak bisa minum, cubitan sangat lambat"], tx: ["Rencana terapi C: RL 100 mL/kg (bayi < 12 bln 30 mL/kg 1 jam lalu 70 mL/kg 5 jam; ≥ 12 bln 30 mL/kg 30 menit lalu 70 mL/kg 2½ jam)", "Tidak bisa infus: rujuk, beri oralit sedikit-sedikit selama perjalanan", ...extra] };
		if (ringan) return { t: "DIARE DEHIDRASI RINGAN/SEDANG", tone: "amber", when: ["≥ 2 tanda: gelisah, mata cekung, haus, cubitan lambat"], tx: ["Rencana terapi B: oralit 75 mL/kg dalam 3 jam di fasilitas", "Zinc 10 hari (< 6 bln 10 mg, ≥ 6 bln 20 mg)", "Lanjutkan ASI", ...extra] };
		return { t: "DIARE TANPA DEHIDRASI", tone: "green", when: ["Tanda dehidrasi tidak cukup"], tx: ["Rencana terapi A: oralit setiap mencret (< 2 th 50–100 mL, ≥ 2 th 100–200 mL)", "Zinc 10 hari, lanjutkan makan & ASI", "Kembali bila memburuk, ada darah, tidak bisa minum", ...extra] };
	} },
	{ id: "demam", t: "Demam (daerah tanpa malaria/rendah)", signs: [["kk", "Kaku kuduk"], ["bahaya2", "Ada tanda bahaya umum"], ["tbmal", "Daerah endemis malaria / RDT positif"], ["dbd", "Demam 2–7 hari + nyeri ulu hati/gelisah/perdarahan/petekie/syok"], ["campak", "Ruam + batuk/pilek/mata merah (campak)"]], cls: (s) => (s.has("kk") || s.has("bahaya2") ? { t: "PENYAKIT BERAT DENGAN DEMAM", tone: "red", when: ["Kaku kuduk / tanda bahaya umum"], tx: ["Antibiotik dosis pertama, cegah hipoglikemia, parasetamol bila ≥ 38,5 °C", "RUJUK SEGERA"] } : s.has("dbd") ? { t: "DEMAM BERDARAH DENGUE (curiga)", tone: "red", when: ["Tanda perdarahan / syok / nyeri ulu hati"], tx: ["Cairan & oralit, uji tourniquet, pantau tanda syok", "Rujuk bila ada tanda bahaya/syok"] } : s.has("tbmal") ? { t: "MALARIA", tone: "amber", when: ["Endemis / RDT positif"], tx: ["DHP sesuai BB + primakuin (P. falciparum dosis tunggal, P. vivax 14 hari)", "Kunjungan ulang 3 hari"] } : s.has("campak") ? { t: "CAMPAK", tone: "amber", when: ["Ruam + batuk/pilek/mata merah"], tx: ["Vitamin A hari 1 & 2", "Cari komplikasi mata/mulut/pneumonia; rujuk bila berat"] } : { t: "DEMAM MUNGKIN BUKAN MALARIA", tone: "green", when: ["Tanpa tanda di atas"], tx: ["Parasetamol bila ≥ 38,5 °C, cari penyebab lain", "Kunjungan ulang 2 hari bila tetap demam"] }) },
	{ id: "gizi", t: "Status gizi & anemia", signs: [["edema", "Edema kedua punggung kaki"], ["zm3", "BB/PB < −3 SD atau LiLA < 11,5 cm"], ["zm2", "BB/PB −3 s.d. −2 SD atau LiLA 11,5–12,5 cm"], ["komp", "Ada komplikasi medis / tidak nafsu makan"], ["pucat2", "Telapak tangan sangat pucat"], ["pucat1", "Telapak tangan agak pucat"]], cls: (s) => (s.has("edema") || (s.has("zm3") && s.has("komp")) ? { t: "GIZI BURUK DENGAN KOMPLIKASI", tone: "red", when: ["Edema / gizi buruk + komplikasi"], tx: ["Cegah hipoglikemia & hipotermia, antibiotik", "RUJUK ke TFC/RS (lihat Pediatri → Gizi buruk)"] } : s.has("zm3") ? { t: "GIZI BURUK TANPA KOMPLIKASI", tone: "red", when: ["< −3 SD / LiLA < 11,5 tanpa komplikasi, nafsu makan baik"], tx: ["Rawat jalan dengan RUTF/F100, antibiotik oral", "Kontrol tiap minggu"] } : s.has("pucat2") ? { t: "ANEMIA BERAT", tone: "red", when: ["Sangat pucat"], tx: ["RUJUK"] } : s.has("zm2") ? { t: "GIZI KURANG", tone: "amber", when: ["−3 s.d. −2 SD"], tx: ["Konseling pemberian makan, PMT", "Kontrol 14 hari"] } : s.has("pucat1") ? { t: "ANEMIA", tone: "amber", when: ["Agak pucat"], tx: ["Zat besi 3 bulan, obat cacing (≥ 1 th) bila belum 6 bulan terakhir, tes malaria di daerah endemis"] } : { t: "TIDAK GIZI KURANG / TIDAK ANEMIA", tone: "green", when: ["Normal"], tx: ["Puji ibu, konseling makan sesuai usia"] }) },
];
const MTBM: MMod[] = [
	{ id: "ibb", t: "Bayi muda < 2 bulan: infeksi bakteri berat", signs: [["tm", "Tidak mau menyusu / memuntahkan semua"], ["kj", "Kejang"], ["nc", "Napas cepat ≥ 60 x/mnt"], ["tdd", "Tarikan dinding dada kuat"], ["suhu", "Suhu ≥ 37,5 °C atau < 35,5 °C"], ["gerak", "Hanya bergerak bila dirangsang / tidak bergerak"], ["pusar", "Pusar merah meluas ke kulit / bernanah"], ["pustul", "Pustul kulit"]], cls: (s) => (["tm", "kj", "nc", "tdd", "suhu", "gerak"].some((x) => s.has(x)) ? { t: "INFEKSI BAKTERI BERAT", tone: "red", when: ["Satu tanda bahaya"], tx: ["Antibiotik IM dosis pertama: ampisilin 50 mg/kg + gentamisin 5 mg/kg (BB ≥ 2 kg)", "Cegah hipoglikemia (ASI/air gula), jaga hangat (metode kanguru)", "RUJUK SEGERA"] } : s.has("pusar") || s.has("pustul") ? { t: "INFEKSI BAKTERI LOKAL", tone: "amber", when: ["Pusar merah/bernanah atau pustul"], tx: ["Amoksisilin oral 5 hari, gentian violet/antiseptik pada pusar/kulit", "Kunjungan ulang 2 hari"] } : { t: "MUNGKIN BUKAN INFEKSI", tone: "green", when: ["Tanpa tanda"], tx: ["Nasihati perawatan bayi muda di rumah"] }) },
	{ id: "ikterus", t: "Bayi muda: ikterus", signs: [["i24", "Kuning hari pertama (< 24 jam)"], ["itelapak", "Kuning sampai telapak tangan/kaki"], ["i14", "Kuning > 14 hari"], ["feses", "Tinja pucat"], ["ikuning", "Kuning sampai lutut/siku, usia > 24 jam"]], cls: (s) => (["i24", "itelapak", "i14", "feses"].some((x) => s.has(x)) ? { t: "IKTERUS BERAT", tone: "red", when: ["< 24 jam / telapak / > 14 hari / tinja pucat"], tx: ["Cegah hipoglikemia, rujuk segera untuk pemeriksaan bilirubin & fototerapi"] } : s.has("ikuning") ? { t: "IKTERUS", tone: "amber", when: ["Kuning terbatas"], tx: ["Sering menyusu, jemur pagi tidak dianjurkan sebagai terapi — periksa bilirubin bila tersedia (Neonatologi)", "Kunjungan ulang 1 hari"] } : { t: "TIDAK ADA IKTERUS", tone: "green", when: ["Tidak kuning"], tx: ["Nasihati tanda kuning"] }) },
	{ id: "asi", t: "Bayi muda: BB rendah & pemberian ASI", signs: [["bbsr", "BB < 2 kg (atau BB/U < −3 SD)"], ["lekat", "Perlekatan menyusu tidak baik / mengisap tidak efektif"], ["<8", "Menyusu < 8× dalam 24 jam"], ["lain", "Diberi makanan/minuman lain selain ASI"], ["ttlang", "Ada bercak putih di mulut (thrush)"]], cls: (s) => (s.has("bbsr") ? { t: "BERAT BADAN SANGAT RENDAH", tone: "red", when: ["< 2 kg"], tx: ["Cegah hipotermia (kanguru), cegah hipoglikemia, rujuk"] } : ["lekat", "<8", "lain", "ttlang"].some((x) => s.has(x)) ? { t: "MASALAH PEMBERIAN ASI", tone: "amber", when: ["Perlekatan/frekuensi/makanan lain/thrush"], tx: ["Ajari posisi & perlekatan, menyusu ≥ 8× sehari, hentikan makanan lain", "Thrush: nistatin oral; kunjungan ulang 2 hari"] } : { t: "TIDAK ADA MASALAH PEMBERIAN ASI", tone: "green", when: ["Normal"], tx: ["Puji ibu, lanjutkan ASI eksklusif"] }) },
];
function mtbsUi(hub: HubView, el: HTMLElement, mods: MMod[], key: string) {
	const s = store<Record<string, string[]>>(hub, key, () => ({}));
	for (const m of mods) {
		const c = card(el, { title: m.t, icon: "clipboard-check" }); const sel = new Set(s[m.id] ?? []);
		const ch = c.createDiv("mp-k-chips"); const out = c.createDiv();
		const draw = () => { out.empty(); const r = m.cls(sel, 0); if (!r) { out.createDiv({ cls: "mp-k-muted", text: "Tidak ada klasifikasi pada modul ini." }); return; } const box = out.createDiv("mp-mtbs-cls is-" + r.tone); box.createDiv({ cls: "mp-mtbs-t", text: r.t }); box.createDiv({ cls: "mp-k-muted", text: r.when.join(" · ") }); const ul = box.createEl("ul"); for (const t of r.tx) ul.createEl("li", { text: t }); };
		for (const [k, l] of m.signs) { const b = ch.createEl("button", { cls: "mp-k-chip" + (sel.has(k) ? " is-on" : ""), text: l }); b.onclick = () => { if (sel.has(k)) sel.delete(k); else sel.add(k); s[m.id] = [...sel]; hub.plugin.requestSave(); b.toggleClass("is-on", sel.has(k)); play("click"); draw(); }; }
		draw();
	}
}
// ================================================================== TAB TAMBAHAN
export const TB_KONTAK = `## Investigasi kontak (Kemenkes 2020 / WHO 2024)
1. Data semua kontak serumah & kontak erat dari kasus indeks TB paru terkonfirmasi :: Target skrining ≥ 90% kontak dalam 2 minggu.
2. Skrining gejala :: Batuk berapa pun lamanya, demam, BB turun/tidak naik, keringat malam, pembesaran KGB; foto toraks bila tersedia.
3. Bergejala → evaluasi TB aktif :: TCM (GeneXpert) dahak; anak: sistem skoring/foto toraks.
4. Tidak bergejala & TB aktif disingkirkan → TPT :: Tes infeksi (TST/IGRA) tidak wajib untuk kontak serumah anak < 5 th & ODHIV.
## Sasaran terapi pencegahan TB (TPT)
- Kontak serumah semua usia (prioritas anak < 5 tahun)
- ODHIV (dewasa & anak)
- Kelompok risiko lain: pasien dialisis, persiapan anti-TNF/transplantasi, silikosis, warga binaan, petugas kesehatan dengan infeksi TB laten
## Regimen TPT
| Regimen | Dosis | Lama |
| 3HP (isoniazid + rifapentin) | Mingguan: INH 15 mg/kg (maks 900 mg) + rifapentin sesuai BB (≥ 50 kg: 900 mg) | 12 dosis (3 bulan), usia ≥ 2 tahun |
| 3HR (isoniazid + rifampisin) | Harian, terutama anak (tablet dispersibel KDT) | 3 bulan |
| 6H (isoniazid) | Harian INH 5 mg/kg (anak 10 mg/kg, maks 300 mg) + piridoksin | 6 bulan |
| 6Lfx (levofloksasin) | Kontak TB resisten obat (MDR/RR) | 6 bulan |
!! Pantau :: Gejala hepatitis (mual, ikterus) — hentikan bila transaminase > 3× dengan gejala atau > 5× tanpa gejala. Interaksi rifamisin dengan ARV (dolutegravir 2× sehari bila 3HR/rifampisin; 3HP aman dengan DTG 1× sehari pada dewasa).`;
export const OBS_EMERG = `## Distosia bahu — HELPERR (RCOG GTG 42)
1. H — Help :: Panggil bantuan (bidan senior, dokter anak, anestesi); catat waktu kepala lahir. Jangan menarik kepala kuat atau menekan fundus.
2. E — Evaluate episiotomi :: Tidak melepaskan bahu, hanya memberi ruang untuk manuver internal.
3. L — Legs (McRoberts) :: Hiperfleksi paha ibu ke perut — berhasil ± 40%.
4. P — Pressure suprapubik :: Dari sisi punggung janin, tekan ke bawah-samping 30 detik (kontinu lalu mengayun) bersamaan traksi ringan.
5. E — Enter (manuver internal) :: Rubin II, Woods screw, reverse Woods untuk memutar bahu ke diameter oblik.
6. R — Remove posterior arm :: Keluarkan lengan posterior dengan menyusuri humerus, fleksi siku, sapu ke depan dada.
7. R — Roll (Gaskin) :: Posisi merangkak (all-fours), ulangi manuver.
> Target: bayi lahir < 5 menit sejak kepala lahir. Setelahnya: resusitasi neonatus, periksa fraktur klavikula/humerus & cedera pleksus brakialis (Erb), waspada PPH & robekan derajat 3–4.
## Prolaps tali pusat (RCOG GTG 50)
1. Panggil bantuan, catat waktu :: Jangan memasukkan kembali tali pusat; minimalkan pegangan (vasospasme).
2. Kurangi tekanan bagian terendah :: Posisi knee-chest atau Trendelenburg lateral kiri; dorong bagian terendah ke atas secara manual, atau isi kandung kemih 500–750 mL NaCl via kateter.
3. Tokolisis bila ada his & gawat janin :: Terbutalin 0,25 mg SK.
4. Persalinan segera :: SC kategori 1 (target < 30 menit) bila pembukaan belum lengkap; pembukaan lengkap & kepala rendah → persalinan vaginal dengan bantuan.
5. Siapkan resusitasi neonatus
## Persalinan sungsang tak terduga (RCOG GTG 20b)
1. Hands off — biarkan bokong & tubuh lahir spontan sampai skapula terlihat :: Ibu mengejan; jangan menarik (memicu lengan menjungkit & kepala defleksi).
2. Bila lengan tidak lahir — manuver Løvset :: Putar badan 180° memegang panggul (bukan perut), keluarkan lengan posterior yang menjadi anterior, ulangi sisi lain.
3. Kepala — manuver Mauriceau-Smellie-Veit :: Jari di tulang pipi (maksila) untuk fleksi, tangan lain menekan oksiput; asisten menekan suprapubik.
4. Kepala tertahan (entrapment) :: Pertimbangkan insisi serviks (Dührssen) oleh ahli; siapkan resusitasi.`;
/** Tab TB kontak: kalkulator dosis TPT (WHO 2024 / Juknis TPT Kemenkes) + materi investigasi kontak. */
export function tbKontak(hub: HubView, el: HTMLElement) {
	const s = store<{ w: number; age: number }>(hub, "tpt", () => ({ w: 20, age: 8 }));
	const c = card(el, { title: "Kalkulator dosis Terapi Pencegahan TB (TPT)", icon: "pill", sub: "Hanya setelah TB aktif disingkirkan (gejala, foto toraks/TCM sesuai indikasi)" }); const r = c.createDiv("mp-ref-row"); const o = c.createDiv();
	numIn(r, "Berat badan", s.w, (v) => { s.w = v; u(); }, "kg"); numIn(r, "Usia", s.age, (v) => { s.age = v; u(); }, "tahun");
	const band = (w: number, B: [number, number][]) => { for (const [lim, d] of B) if (w <= lim) return d; return B[B.length - 1][1]; };
	const u = () => {
		o.empty(); hub.plugin.requestSave();
		if (!lengkap(s.w, s.age) || s.w <= 0) { belumHasil(o, "Dosis terapi pencegahan TB", "Isi berat badan dan usia. Dosis anak dan dewasa berbeda", true); return; }
		const adult = s.age >= 14 && s.w >= 30;
		if (s.age < 2) note(o, "3HP belum dianjurkan untuk anak < 2 tahun → pilih 3HR atau 6H.", "amber");
		if (s.age >= 2) {
			const H = adult ? 900 : band(s.w, [[15, 300], [23, 500], [30, 600], [999, 700]]);
			const P = adult ? 900 : band(s.w, [[15, 300], [23, 450], [30, 600], [999, 750]]);
			result(o, { label: "3HP — 12 dosis, seminggu sekali", value: `H ${fmtN(H, 0)} mg + Rpt ${fmtN(P, 0)} mg`, sub: adult ? "Dewasa: isoniazid 900 mg + rifapentin 900 mg" : "Anak 2–14 tahun: dosis menurut pita berat badan", tone: "blue" });
		}
		const hd = Math.min(300, Math.round(s.w * (s.age < 10 ? 10 : 5))), rd = Math.min(600, Math.round(s.w * (s.age < 10 ? 15 : 10)));
		result(o, { label: "3HR — 3 bulan setiap hari", value: `H ${fmtN(hd, 0)} mg + R ${fmtN(rd, 0)} mg`, sub: s.age < 10 ? "Anak: H 10 mg/kg (7–15), R 15 mg/kg (10–20); maks H 300, R 600 (atau KDT anak)" : "Dewasa: H 5 mg/kg, R 10 mg/kg; maks H 300, R 600" });
		result(o, { label: "6H — 6 bulan setiap hari", value: `H ${fmtN(hd, 0)} mg`, sub: "Tambahkan piridoksin (vitamin B6) 10–25 mg/hari pada dewasa, gizi kurang, HIV, DM, hamil/menyusui" });
	};
	u();
	md(el, `## Pemantauan TPT
- Kontrol tiap bulan (3HP: tiap minggu saat dosis): kepatuhan, efek samping, gejala TB aktif
- Hentikan & evaluasi bila ikterus, mual-muntah hebat, nyeri perut, ruam, kesemutan, gejala mirip flu berat (3HP)
- Rifampisin/rifapentin: urine kemerahan normal; interaksi dengan kontrasepsi hormonal, ARV tertentu, antikoagulan
! 3HP & rifampisin berinteraksi dengan ARV (mis. dolutegravir perlu penyesuaian dosis, nevirapin/protease inhibitor tidak boleh) :: Konsultasikan pada ODHA.`);
	md(el, TB_KONTAK);
}
export function enteral(hub: HubView, el: HTMLElement) {
	const s = store<{ w: number; kcal: number; prot: number; dens: number; h: number; gl: number; aa: number; lip: number; vol: number }>(hub, "enteral", () => ({ w: 60, kcal: 25, prot: 1.3, dens: 1, h: 20, gl: 3, aa: 1.3, lip: 1, vol: 2000 }));
	const c = card(el, { title: "Nutrisi enteral (sonde/NGT)", icon: "droplets" }); const r = c.createDiv("mp-ref-row"); const o = c.createDiv();
	numIn(r, "Berat badan", s.w, (v) => { s.w = v; u(); }, "kg"); numIn(r, "Target energi", s.kcal, (v) => { s.kcal = v; u(); }, "kkal/kg"); numIn(r, "Target protein", s.prot, (v) => { s.prot = v; u(); }, "g/kg"); numIn(r, "Densitas formula", s.dens, (v) => { s.dens = v; u(); }, "kkal/mL"); numIn(r, "Jam pemberian", s.h, (v) => { s.h = v; u(); }, "jam/hari");
	const u = () => { o.empty(); hub.plugin.requestSave(); const E = s.w * s.kcal, vol = E / s.dens; result(o, { label: "Kebutuhan", value: fmtN(E, 0), unit: "kkal/hari", sub: `Protein ${fmtN(s.w * s.prot, 0)} g/hari` }); result(o, { label: "Kontinu", value: fmtN(vol / s.h, 0), unit: "mL/jam", sub: `${fmtN(vol, 0)} mL/hari selama ${s.h} jam`, tone: "green" }); result(o, { label: "Bolus (6× sehari)", value: fmtN(vol / 6, 0), unit: "mL tiap 4 jam", sub: "Mulai 50–100 mL, naikkan 50 mL tiap pemberian bila ditoleransi" }); };
	u();
	const c2 = card(el, { title: "Nutrisi parenteral sederhana (dewasa)", icon: "syringe" }); const r2 = c2.createDiv("mp-ref-row"); const o2 = c2.createDiv();
	numIn(r2, "Glukosa", s.gl, (v) => { s.gl = v; u2(); }, "g/kg/hari"); numIn(r2, "Asam amino", s.aa, (v) => { s.aa = v; u2(); }, "g/kg/hari"); numIn(r2, "Lipid", s.lip, (v) => { s.lip = v; u2(); }, "g/kg/hari"); numIn(r2, "Volume total", s.vol, (v) => { s.vol = v; u2(); }, "mL/hari");
	const u2 = () => { o2.empty(); const g = s.gl * s.w, a = s.aa * s.w, l = s.lip * s.w; const E = g * 3.4 + a * 4 + l * 10; const osm = ((g * 5.05 + a * 10) / s.vol) * 1000; result(o2, { label: "Energi total", value: fmtN(E, 0), unit: "kkal/hari", sub: `Glukosa ${fmtN(g, 0)} g (${fmtN((g * 1000) / (s.w * 1440), 1)} mg/kg/mnt — maks 4–5) · asam amino ${fmtN(a, 0)} g · lipid ${fmtN(l, 0)} g (maks 1–1,5 g/kg)` }); result(o2, { label: "Perkiraan osmolaritas", value: fmtN(osm, 0), unit: "mOsm/L", sub: osm > 900 ? "> 900: harus via vena sentral" : "≤ 900: boleh vena perifer (PPN)", tone: osm > 900 ? "red" : "green" }); };
	u2();
	md(el, `## Sindrom refeeding (NICE CG32)
- Risiko tinggi bila ≥ 1: IMT < 16, BB turun > 15% dalam 3–6 bulan, asupan sangat sedikit > 10 hari, kadar K/P/Mg rendah sebelum makan; atau ≥ 2: IMT < 18,5, BB turun > 10%, asupan sedikit > 5 hari, alkohol/insulin/kemoterapi/antasida/diuretik
- Mulai 10 kkal/kg/hari (5 kkal/kg bila ekstrem), naikkan bertahap 4–7 hari
- Tiamin 200–300 mg/hari + vitamin B kompleks sebelum & 10 hari pertama
- Pantau & ganti fosfat, kalium, magnesium harian selama 3–5 hari pertama
> Enteral lebih dipilih daripada parenteral bila saluran cerna berfungsi. Residu lambung > 500 mL/6 jam: tunda & evaluasi; posisi kepala 30–45°.`);
}
export function tdm(hub: HubView, el: HTMLElement) {
	const s = store<{ w: number; crcl: number; dose: number; tau: number; trough: number; target: number; gw: number; gcr: number }>(hub, "tdm", () => ({ w: 70, crcl: 80, dose: 1000, tau: 12, trough: 9, target: 15, gw: 70, gcr: 70 }));
	const c = card(el, { title: "Vankomisin", icon: "flask-conical" }); const r = c.createDiv("mp-ref-row"); const o = c.createDiv();
	numIn(r, "Berat badan", s.w, (v) => { s.w = v; u(); }, "kg"); numIn(r, "CrCl", s.crcl, (v) => { s.crcl = v; u(); }, "mL/mnt"); numIn(r, "Dosis saat ini", s.dose, (v) => { s.dose = v; u(); }, "mg"); numIn(r, "Interval", s.tau, (v) => { s.tau = v; u(); }, "jam"); numIn(r, "Kadar lembah terukur", s.trough, (v) => { s.trough = v; u(); }, "mg/L", "150px"); numIn(r, "Target lembah", s.target, (v) => { s.target = v; u(); }, "mg/L", "130px");
	const u = () => { o.empty(); hub.plugin.requestSave(); const ld = Math.min(3000, Math.round((25 * s.w) / 250) * 250); const tau0 = s.crcl > 90 ? 8 : s.crcl > 50 ? 12 : s.crcl > 20 ? 24 : 48; result(o, { label: "Dosis muatan (sakit berat)", value: fmtN(ld, 0), unit: "mg", sub: "20–35 mg/kg (maks 3 g), infus ≥ 1 jam per 1 g" }); if (!lengkap(s.w, s.crcl)) belumHasil(o, "Rumatan empiris", "Isi berat badan dan CrCl"); else result(o, { label: "Rumatan empiris", value: fmtN(Math.round((15 * s.w) / 250) * 250, 0), unit: `mg tiap ${tau0} jam`, sub: "15–20 mg/kg sesuai CrCl" }); const nd = lengkap(s.dose, s.target, s.tau, s.trough) && s.trough > 0 ? Math.round(((s.dose * s.target) / s.trough) / 250) * 250 : NaN; result(o, { label: "Penyesuaian dari kadar lembah (proporsional)", value: fmtN(nd, 0), unit: `mg tiap ${s.tau} jam`, sub: s.trough > 20 ? "Lembah > 20: risiko nefrotoksik — tunda dosis berikut, periksa ulang" : "Asumsi farmakokinetik linier, kadar steady state (sebelum dosis ke-4)", tone: s.trough > 20 ? "red" : "green", big: true }); };
	u();
	const c2 = card(el, { title: "Gentamisin dosis sekali sehari (extended interval)", icon: "flask-conical" }); const r2 = c2.createDiv("mp-ref-row"); const o2 = c2.createDiv();
	numIn(r2, "Berat badan", s.gw, (v) => { s.gw = v; u2(); }, "kg"); numIn(r2, "CrCl", s.gcr, (v) => { s.gcr = v; u2(); }, "mL/mnt");
	const u2 = () => { o2.empty(); if (!lengkap(s.gw, s.gcr)) { belumHasil(o2, "Dosis", "Isi berat badan dan CrCl", true); return; } const iv = s.gcr >= 60 ? 24 : s.gcr >= 40 ? 36 : s.gcr >= 20 ? 48 : 0; result(o2, { label: "Dosis", value: fmtN(Math.round(s.gw * 7), 0), unit: "mg (7 mg/kg)", sub: iv ? `Interval tiap ${iv} jam (CrCl ${s.gcr})` : "CrCl < 20: dosis konvensional + pemantauan kadar, konsultasi", tone: iv ? "green" : "red", big: true }); o2.createDiv({ cls: "mp-k-muted", text: "Periksa kadar acak 6–14 jam setelah dosis pertama dan plot pada nomogram Hartford; target lembah < 1 mg/L. Obesitas: pakai BB koreksi = BBI + 0,4 × (BB aktual − BBI). Hindari > 7 hari bila mungkin; pantau kreatinin & pendengaran." }); };
	u2();
	const c3 = card(el, { title: "Amikasin dosis sekali sehari", icon: "flask-conical" }); const r3 = c3.createDiv("mp-ref-row"); const o3 = c3.createDiv();
	numIn(r3, "Berat badan", s.gw, (v) => { s.gw = v; u3(); }, "kg"); numIn(r3, "CrCl", s.gcr, (v) => { s.gcr = v; u3(); }, "mL/mnt");
	const u3 = () => { o3.empty(); hub.plugin.requestSave(); if (!lengkap(s.gw, s.gcr)) { belumHasil(o3, "Dosis", "Isi berat badan dan CrCl"); return; } const iv = s.gcr >= 60 ? 24 : s.gcr >= 40 ? 36 : s.gcr >= 20 ? 48 : 0; result(o3, { label: "Dosis", value: fmtN(Math.min(1500, Math.round(s.gw * 15)), 0), unit: "mg (15 mg/kg, maks 1,5 g)", sub: iv ? `Interval tiap ${iv} jam` : "CrCl < 20: dosis tunggal lalu pantau kadar (konsul farmasi klinis)", tone: iv ? "" : "red" }); };
	u3();
	md(el, `| Obat | Target puncak (30–60 mnt pasca-infus) | Target lembah (sebelum dosis berikut) |
| Gentamisin (sekali sehari) | 15–20 mg/L (perlu MIC tinggi) | < 1 mg/L |
| Gentamisin (konvensional tiap 8 jam) | 5–10 mg/L | < 2 mg/L |
| Amikasin (sekali sehari) | 50–64 mg/L | < 4 mg/L (idealnya < 1) |
| Vankomisin | — | 10–20 mg/L (AUC24 400–600 lebih dianjurkan) |
> Aminoglikosida: pantau kreatinin tiap 2–3 hari dan pendengaran/keseimbangan bila > 5–7 hari; hindari kombinasi dengan obat nefrotoksik/ototoksik lain (furosemid dosis tinggi, vankomisin, NSAID).`);
	md(el, `> Pedoman ASHP/IDSA 2020 menganjurkan dosis vankomisin berbasis AUC (target AUC24 400–600 mg·jam/L) dengan 2 kadar (puncak & lembah) atau perangkat Bayesian; kadar lembah 10–20 mg/L tetap dipakai bila AUC tidak tersedia.`);
}

export function renderLuka(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "luka", icon: "bandage", title: "Luka kronis & kaki diabetik", sub: "Wagner, derajat infeksi IWGDF/IDSA, pemilihan balutan (TIME), skala Braden & stadium luka tekan", color: "#b45309", act: (h) => tombolAlat(hub, h, "mluka", "Peta & pemantauan luka", "person-standing"), tabs: [["kaki", "Kaki diabetik & balutan", "footprints", LUKA], ["braden", "Luka tekan (Braden)", "bed", braden]] }); }
export function renderGine(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "gine", icon: "venus", title: "Ginekologi", sub: "Perdarahan uterus abnormal (PALM-COEIN), kontrasepsi darurat, keputihan & kriteria Amsel, menopause", color: "#db2777", tabs: [["g", "Ginekologi", "venus", GINE]] }); }
export function renderUro(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "uro", icon: "droplet", title: "Urologi", sub: "Skor IPSS untuk BPH, ukuran kateter, retensi urin, batu saluran kemih, torsio testis & epididimitis", color: "#0e7490", tabs: [["u", "Urologi", "droplet", uro]] }); }
export function renderMtbs(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "mtbs", icon: "baby", title: "MTBS & MTBM interaktif", sub: "Ketuk tanda yang ditemukan — klasifikasi berwarna (merah/kuning/hijau) dan tindakan langsung muncul", color: "#16a34a", tabs: [["mtbs", "Anak 2 bln–5 th (MTBS)", "baby", (h, e) => mtbsUi(h, e, MTBS, "mtbs")], ["mtbm", "Bayi muda < 2 bln (MTBM)", "milk", (h, e) => mtbsUi(h, e, MTBM, "mtbm")]], foot: "Ringkasan Buku Bagan MTBS Kemenkes. Selalu periksa tanda bahaya umum terlebih dahulu dan ikuti bagan resmi terbaru." }); }

