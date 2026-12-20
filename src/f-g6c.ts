/**
 * MedPro 2.2 — Kasus klinis harian: satu kasus singkat per hari (bergilir antarspesialisasi), 2–3 soal berjenjang
 * (diagnosis → pemeriksaan/tata laksana), pembahasan, daily streak, XP, dan riwayat skor. Mode latihan untuk kasus lain.
 * Pembahasan merangkum pedoman: PNPK Kemenkes, ESC/AHA, GINA, WHO (diare/malaria/TB), IDAI, POGI, ATLS 10, SSC 2021, ADA.
 */
import type { HubView } from "./hub-view";
import { alertBox, btn, card, store } from "./kit";
import { md, refPage } from "./f-ref";
import { DISEASES } from "./med-dis";
import { openDisease } from "./medis3";
import { dayIndex } from "./med-ui";
import { play } from "./sound";

interface Qz { q: string; o: string[]; a: number; why: string }
interface Case { id: string; sp: string; v: string; qs: Qz[]; bahas: string; dz?: string }
const C = (id: string, sp: string, v: string, qs: Qz[], bahas: string, dz?: string): Case => ({ id, sp, v, qs, bahas, dz });
const Q = (q: string, o: string[], a: number, why: string): Qz => ({ q, o, a, why });
export const CASES: Case[] = [
	C("stemi", "Kardiologi / IGD", "Laki-laki 58 tahun, DM, nyeri dada kiri seperti ditekan menjalar ke rahang sejak 1 jam, keringat dingin. TD 100/70 mmHg, nadi 56 x/menit. EKG: elevasi ST di II, III, aVF dengan depresi ST di I dan aVL.", [
		Q("Diagnosis yang paling tepat?", ["STEMI inferior", "Perikarditis akut", "NSTEMI anterior", "Angina stabil"], 0, "Elevasi ST di sadapan inferior (II, III, aVF) dengan depresi resiprokal di I/aVL = STEMI inferior (umumnya RCA)."),
		Q("Pemeriksaan tambahan yang segera dilakukan?", ["EKG sadapan kanan (V3R–V4R)", "Ekokardiografi transesofageal", "Foto toraks lateral", "Treadmill test"], 0, "STEMI inferior + hipotensi/bradikardia → curigai infark ventrikel kanan; elevasi ST ≥ 1 mm di V4R."),
		Q("Bila V4R menunjukkan elevasi ST dan TD rendah, obat yang harus DIHINDARI?", ["Nitrat (ISDN/nitrogliserin)", "Aspirin", "Klopidogrel", "Cairan kristaloid"], 0, "Infark ventrikel kanan bergantung preload; nitrat/diuretik/morfin dapat memicu hipotensi berat. Beri cairan bila TD rendah."),
	], `## Pembahasan
- Aspirin 160–320 mg dikunyah + inhibitor P2Y12 (klopidogrel 300–600 mg / tikagrelor 180 mg)
- Reperfusi: PCI primer bila dapat dilakukan ≤ 120 menit sejak diagnosis; bila tidak, fibrinolitik ≤ 30 menit kedatangan (door-to-needle) pada onset < 12 jam
- Bradikardia simtomatik: atropin 1 mg IV; siapkan pacu transkutan
> Rujukan: ESC STEMI 2023 / PNPK Tata Laksana SKA.`, "infark miokard"),
	C("cap", "Paru / Penyakit dalam", "Perempuan 72 tahun, demam 3 hari, batuk berdahak kuning, tampak bingung. RR 32 x/menit, TD 85/50 mmHg, SpO₂ 89% udara ruang. Ureum 60 mg/dL. Foto toraks: konsolidasi lobus kanan bawah.", [
		Q("Skor CURB-65 pasien ini?", ["5", "3", "2", "4"], 0, "Confusion (1), Ureum > 40 mg/dL (1), RR ≥ 30 (1), TD sistolik < 90 (1), usia ≥ 65 (1) = 5."),
		Q("Tempat perawatan yang tepat?", ["Rawat intensif / ICU", "Rawat jalan dengan antibiotik oral", "Bangsal biasa tanpa pemantauan", "Observasi IGD 6 jam lalu pulang"], 0, "CURB-65 ≥ 3 = pneumonia berat; disertai hipotensi & hipoksemia → pertimbangkan ICU."),
		Q("Antibiotik empiris yang dianjurkan?", ["Seftriakson IV + azitromisin", "Amoksisilin oral saja", "Metronidazol IV", "Kotrimoksazol oral"], 0, "Pneumonia komunitas berat: beta-laktam IV + makrolid (atau fluorokuinolon respirasi)."),
	], `## Pembahasan
- Resusitasi sepsis: kultur darah, laktat, kristaloid 30 mL/kg bila hipotensi, vasopresor bila MAP < 65 setelah cairan
- Oksigen target SpO₂ 92–96%; antibiotik ≤ 1 jam pada syok sepsis
> Rujukan: IDSA/ATS CAP 2019, Surviving Sepsis Campaign 2021.`, "pneumonia"),
	C("diare", "Pediatri", "Anak laki-laki 18 bulan, diare cair 10 kali/hari sejak 2 hari, muntah. Anak letargis, mata sangat cekung, tidak bisa minum, cubitan kulit perut kembali sangat lambat. BB 10 kg.", [
		Q("Klasifikasi dehidrasi (MTBS)?", ["Dehidrasi berat", "Dehidrasi ringan-sedang", "Tanpa dehidrasi", "Syok septik"], 0, "≥ 2 tanda: letargis, mata cekung, tidak bisa minum, turgor sangat lambat → dehidrasi berat (Rencana C)."),
		Q("Pemberian cairan IV yang tepat (usia ≥ 12 bulan)?", ["RL 100 mL/kg: 30 mL/kg dalam 30 menit, lalu 70 mL/kg dalam 2½ jam", "RL 20 mL/kg dalam 24 jam", "Dekstrosa 5% 100 mL/kg dalam 1 jam", "Oralit 75 mL/kg dalam 3 jam"], 0, "Rencana C WHO: < 12 bulan 30 mL/kg dalam 1 jam lalu 70 mL/kg dalam 5 jam; ≥ 12 bulan 30 menit lalu 2½ jam."),
		Q("Suplemen yang diberikan bersama oralit?", ["Zinc 20 mg/hari selama 10 hari", "Vitamin A dosis tinggi setiap hari", "Probiotik intravena", "Loperamid sirup"], 0, "Zinc 10 hari (10 mg bila < 6 bulan) mengurangi lama & kekambuhan diare. Loperamid tidak untuk anak."),
	], `## Pembahasan — LINTAS diare
- Oralit, zinc 10 hari, ASI/makan diteruskan, antibiotik selektif (disentri, kolera), edukasi tanda bahaya
- Evaluasi ulang tiap 1–2 jam; beri oralit 5 mL/kg/jam segera setelah anak bisa minum
> Rujukan: WHO Treatment of Diarrhoea 2005; Kemenkes LINTAS Diare.`, "diare"),
	C("pe", "Obstetri", "Ibu G1P0A0 hamil 32 minggu, nyeri kepala hebat dan pandangan kabur. TD 168/112 mmHg (diulang 15 menit: 170/110), proteinuria +3, refleks patela meningkat.", [
		Q("Diagnosis?", ["Preeklamsia dengan gejala berat", "Hipertensi gestasional", "Hipertensi kronik", "Eklamsia"], 0, "TD ≥ 160/110 + gejala serebral/visual = preeklamsia berat; belum kejang sehingga bukan eklamsia."),
		Q("Obat untuk mencegah kejang?", ["MgSO₄ 4 g IV (15–20 menit), lanjut 1 g/jam", "Diazepam 10 mg IV tiap 6 jam", "Fenitoin 1 g IV", "Nifedipin 10 mg oral"], 0, "MgSO₄ adalah pilihan utama profilaksis & terapi kejang eklamsia."),
		Q("Antidot toksisitas MgSO₄?", ["Kalsium glukonat 10% 10 mL IV pelan", "Nalokson 0,4 mg IV", "Flumazenil 0,2 mg IV", "Atropin 1 mg IV"], 0, "Hentikan MgSO₄ bila refleks patela hilang, RR < 12, urin < 30 mL/jam; kalsium glukonat 1 g IV pelan."),
	], `## Pembahasan
- Syarat lanjut MgSO₄: refleks patela (+), RR ≥ 16, diuresis ≥ 30 mL/jam
- Antihipertensi bila ≥ 160/110: nifedipin oral 10 mg (ulang 30 menit) / labetalol / hidralazin
- Kortikosteroid pematangan paru (deksametason 6 mg IM tiap 12 jam × 4) pada < 34 minggu; rencanakan terminasi setelah stabil
> Rujukan: PNPK Preeklamsia POGI 2016, ACOG 2020.`, "preeklamsia"),
	C("kad", "Endokrin / IGD", "Laki-laki 19 tahun dengan DM tipe 1, muntah dan nyeri perut 1 hari, napas cepat dalam. GDS 480 mg/dL, pH 7,10, HCO₃ 8 mEq/L, keton urin +3, K⁺ 3,2 mEq/L.", [
		Q("Diagnosis?", ["Ketoasidosis diabetik", "Status hiperglikemik hiperosmolar", "Asidosis laktat karena metformin", "Gastroenteritis akut"], 0, "Hiperglikemia + asidosis metabolik + ketonemia/ketonuria = KAD; napas Kussmaul."),
		Q("Terapi pertama yang diberikan?", ["NaCl 0,9% 1–1,5 L dalam jam pertama", "Insulin bolus 0,1 U/kg segera", "Natrium bikarbonat 100 mEq", "Dekstrosa 5% 500 mL"], 0, "Rehidrasi adalah langkah awal; insulin dimulai setelah status kalium aman."),
		Q("Dengan K⁺ 3,2 mEq/L, yang benar adalah…", ["Tunda insulin, koreksi KCl sampai K⁺ ≥ 3,3", "Mulai insulin drip segera", "Beri insulin + bikarbonat", "Tidak perlu kalium"], 0, "Insulin menggeser K⁺ ke intrasel → hipokalemia berat/aritmia. ADA: tunda insulin bila K⁺ < 3,3."),
	], `## Pembahasan
- Insulin 0,1 U/kg/jam setelah K⁺ ≥ 3,3; GD < 250 mg/dL → tambahkan dekstrosa 5%, lanjutkan insulin sampai anion gap normal
- Kalium 20–30 mEq/L cairan bila K⁺ 3,3–5,2; pantau tiap 2–4 jam
> Rujukan: ADA Hyperglycemic Crises 2024.`, "ketoasidosis"),
	C("stroke", "Neurologi", "Perempuan 66 tahun, mendadak lemah lengan & tungkai kanan serta bicara pelo sejak 2 jam lalu (onset jelas). NIHSS 8. TD 172/96 mmHg. GDS 128 mg/dL. CT kepala non-kontras: tidak ada perdarahan.", [
		Q("Terapi definitif yang dipertimbangkan?", ["Trombolisis IV alteplase 0,9 mg/kg (maks 90 mg)", "Aspirin 325 mg lalu pulang", "Manitol 20%", "Nimodipin oral"], 0, "Stroke iskemik akut < 4,5 jam tanpa kontraindikasi → trombolisis IV (10% bolus, sisanya 60 menit)."),
		Q("Target TD sebelum trombolisis?", ["< 185/110 mmHg", "< 140/90 mmHg", "< 220/120 mmHg", "Tidak perlu diturunkan"], 0, "Sebelum dan selama 24 jam setelah trombolisis TD dijaga < 180/105."),
		Q("Pemeriksaan yang wajib sebelum CT/trombolisis?", ["Gula darah sewaktu", "Profil lipid", "HbA1c", "Ekokardiografi"], 0, "Hipoglikemia dapat menyerupai stroke; GDS wajib sebelum trombolisis."),
	], `## Pembahasan
- Waktu adalah otak: door-to-CT < 25 menit, door-to-needle < 60 menit
- Oklusi pembuluh besar → pertimbangkan trombektomi (hingga 24 jam pada kasus terpilih)
> Rujukan: AHA/ASA 2019 (update 2026), PERDOSNI.`, "stroke"),
	C("dbd", "Penyakit tropis", "Perempuan 20 tahun, demam hari ke-4, demam mulai turun hari ini, nyeri perut, muntah 3 kali, gusi berdarah. Hematokrit naik 22% dari awal, trombosit 45.000/µL. TD 110/80, nadi 98, akral hangat.", [
		Q("Fase penyakit dan klasifikasi?", ["Fase kritis, dengue dengan tanda bahaya", "Fase febris, dengue tanpa tanda bahaya", "Fase pemulihan", "Dengue berat dengan syok"], 0, "Demam turun hari 3–7 = fase kritis; nyeri perut, muntah persisten, perdarahan mukosa, Hct naik + trombosit turun = tanda bahaya."),
		Q("Tata laksana cairan awal?", ["Kristaloid 5–7 mL/kg/jam selama 1–2 jam, lalu titrasi sesuai klinis & Hct", "Cairan 20 mL/kg bolus berulang", "Hanya minum oralit di rumah", "Transfusi trombosit profilaksis"], 0, "WHO 2009: dengue dengan tanda bahaya → rawat inap, kristaloid 5–7 mL/kg/jam 1–2 jam, kemudian turunkan bertahap."),
		Q("Indikasi transfusi trombosit?", ["Perdarahan masif/bermakna, bukan angka trombosit semata", "Setiap trombosit < 100.000", "Setiap trombosit < 50.000", "Sebelum pulang"], 0, "Transfusi trombosit profilaksis tidak dianjurkan; tidak mencegah perdarahan atau syok."),
	], `## Pembahasan
- Pantau tanda vital, diuresis (≥ 0,5 mL/kg/jam), Hct tiap 4–6 jam; waspadai kelebihan cairan pada fase pemulihan
> Rujukan: WHO Dengue 2009, PNPK Infeksi Dengue Dewasa 2021.`, "dengue"),
	C("tifoid", "Penyakit tropis", "Laki-laki 25 tahun, demam 7 hari makin tinggi terutama sore-malam, nyeri perut, konstipasi. Lidah kotor dengan tepi hiperemis, nadi 84 x/menit saat suhu 39,5 °C.", [
		Q("Diagnosis klinis?", ["Demam tifoid", "Malaria tertiana", "Leptospirosis", "Infeksi saluran kemih"], 0, "Demam step-ladder, lidah tifoid, bradikardia relatif, gejala GI → tifoid."),
		Q("Pemeriksaan baku emas pada minggu pertama?", ["Kultur darah Salmonella typhi", "Widal tunggal", "Tes Tubex dari feses", "Urinalisis"], 0, "Kultur darah paling sensitif pada minggu pertama; Widal tunggal kurang spesifik di daerah endemis."),
		Q("Antibiotik lini pertama menurut pedoman Kemenkes?", ["Kloramfenikol 4 × 500 mg selama 14 hari", "Amoksisilin dosis tunggal", "Metronidazol 3 × 500 mg", "Gentamisin 1 × 80 mg"], 0, "Kloramfenikol masih lini pertama di Indonesia; alternatif seftriakson, kotrimoksazol, siprofloksasin, azitromisin (sesuai pola resistensi)."),
	], `## Pembahasan
- Tanda bahaya: perdarahan saluran cerna, perforasi usus (nyeri perut hebat, defans), ensefalopati → rujuk
> Rujukan: KMK 364/2006 Pedoman Pengendalian Demam Tifoid; WHO 2018.`, "tifoid"),
	C("malaria", "Penyakit tropis", "Laki-laki 30 tahun baru pulang dari Papua, demam menggigil berkeringat 3 hari. Sadar baik, bisa makan-minum, tidak ikterik. RDT: P. falciparum positif. Apus darah: parasit 1%.", [
		Q("Terapi yang tepat?", ["DHP 3 hari + primakuin dosis tunggal 0,25 mg/kg hari pertama", "Klorokuin 3 hari", "Kina oral 7 hari saja", "Artesunat IV"], 0, "Malaria falciparum tanpa komplikasi: ACT (DHP) 3 hari + primakuin dosis tunggal untuk gametosit."),
		Q("Temuan yang menandakan malaria berat?", ["Penurunan kesadaran, ikterik, Hb < 7, kreatinin > 3, hipoglikemia", "Menggigil diikuti berkeringat", "Splenomegali ringan", "Parasitemia 1%"], 0, "Malaria berat = gangguan kesadaran, anemia berat, ikterus, gagal ginjal, hipoglikemia, syok, edema paru, perdarahan, hiperparasitemia."),
		Q("Terapi pilihan malaria berat?", ["Artesunat IV 2,4 mg/kg pada jam 0, 12, 24, lalu tiap 24 jam", "DHP oral", "Primakuin 14 hari", "Doksisiklin oral"], 0, "Artesunat IV/IM minimal 24 jam, lanjut ACT oral bila bisa minum."),
	], `> Rujukan: Kemenkes, Buku Saku Tata Laksana Malaria 2023; WHO 2024.`, "malaria"),
	C("tb", "Paru / Penyakit tropis", "Perempuan 35 tahun, batuk > 3 minggu, keringat malam, BB turun 5 kg. TCM (Xpert MTB/RIF): MTB terdeteksi, resistansi rifampisin tidak terdeteksi. Tinggal bersama suami dan 2 anak (3 dan 8 tahun).", [
		Q("Diagnosis?", ["TB paru terkonfirmasi bakteriologis, sensitif rifampisin", "TB laten", "TB RO", "Pneumonia bakterial"], 0, "TCM positif tanpa resistansi rifampisin = TB SO terkonfirmasi bakteriologis."),
		Q("Paduan pengobatan?", ["2RHZE / 4RH (KDT)", "2RHZES / 1RHZE / 5RHE", "6H", "Levofloksasin 6 bulan"], 0, "Kasus baru TB SO: fase intensif 2 bulan RHZE, lanjutan 4 bulan RH."),
		Q("Tindakan untuk kedua anaknya?", ["Investigasi kontak; bila TB aktif disingkirkan → terapi pencegahan TB (TPT)", "Tidak perlu apa-apa", "Langsung OAT lengkap", "Hanya vaksin BCG ulang"], 0, "Kontak serumah, terutama anak < 5 tahun, diskrining; TB aktif disingkirkan lalu TPT (3HP/3HR/6H)."),
	], `> Rujukan: PNPK TB 2020, Juknis Investigasi Kontak & TPT Kemenkes 2020–2023.`, "tuberkulosis"),
	C("anafilaksis", "IGD", "Perempuan 28 tahun, 5 menit setelah injeksi seftriakson IV mengeluh sesak, gatal seluruh tubuh, bibir bengkak. Terdengar mengi, TD 70/40 mmHg, nadi 130.", [
		Q("Obat pertama yang diberikan?", ["Epinefrin 0,5 mg IM di paha anterolateral (1:1000)", "Difenhidramin 10 mg IV", "Deksametason 10 mg IV", "Salbutamol nebul"], 0, "Epinefrin IM 0,01 mg/kg (maks 0,5 mg dewasa) adalah terapi lini pertama anafilaksis."),
		Q("Bila belum membaik, epinefrin IM dapat diulang setiap…", ["5–15 menit", "Setiap 2 jam", "Setiap 24 jam", "Tidak boleh diulang"], 0, "Ulang tiap 5–15 menit; bila refrakter → infus epinefrin oleh tenaga berpengalaman."),
		Q("Posisi pasien dengan hipotensi?", ["Berbaring dengan tungkai ditinggikan", "Duduk tegak", "Berdiri dan berjalan", "Telungkup"], 0, "Jangan didudukkan/didirikan (risiko henti jantung); bila sesak berat setengah duduk dengan tungkai lurus."),
	], `## Pembahasan
- Hentikan pemicu, O₂ aliran tinggi, kristaloid 500–1000 mL bolus, pantau 6–12 jam (reaksi bifasik)
- Antihistamin & kortikosteroid hanya terapi tambahan, bukan pengganti epinefrin
> Rujukan: WAO 2020, Resuscitation Council UK 2021.`, "anafilaksis"),
	C("hipogli", "Endokrin / Geriatri", "Laki-laki 75 tahun dengan DM tipe 2 yang minum glibenklamid 2 × 5 mg, ditemukan tidak sadar pagi hari setelah tidak makan malam. GDS 35 mg/dL.", [
		Q("Tindakan segera?", ["Dekstrosa 40% 25–50 mL IV bolus, lanjut infus dekstrosa 10%", "Insulin reguler 5 U", "Glukagon intranasal saja lalu pulang", "Minum teh manis saat tidak sadar"], 0, "Hipoglikemia berat dengan penurunan kesadaran: dekstrosa IV; jangan beri minum pada pasien tidak sadar."),
		Q("Mengapa pasien perlu observasi lebih lama (≥ 24 jam)?", ["Sulfonilurea kerja panjang menyebabkan hipoglikemia berulang", "Dekstrosa menimbulkan alergi", "Untuk menunggu hasil HbA1c", "Tidak perlu observasi"], 0, "Glibenklamid berdurasi panjang, terutama pada lansia & gangguan ginjal."),
	], `## Pembahasan
- Hentikan/ganti glibenklamid pada lansia (pilih obat berisiko hipoglikemia rendah: metformin, DPP-4i, gliklazid dosis rendah)
- Edukasi aturan 15-15 (15 g gula, cek ulang 15 menit) untuk hipoglikemia ringan
> Rujukan: PERKENI 2021, ADA Standards of Care 2025.`, "diabetes"),
	C("hpp", "Obstetri", "Ibu P3 baru melahirkan bayi 3.900 g, 10 menit setelah plasenta lahir lengkap terjadi perdarahan ± 800 mL. Uterus teraba lembek, setinggi pusat. Nadi 118, TD 92/60.", [
		Q("Penyebab perdarahan tersering & paling mungkin?", ["Atonia uteri", "Robekan serviks", "Retensio plasenta", "Gangguan pembekuan"], 0, "Uterus lembek setelah plasenta lengkap = atonia (Tonus), penyebab HPP tersering."),
		Q("Uterotonika lini pertama?", ["Oksitosin 10 IU IM/IV (drip 20–40 IU dalam 1 L)", "Misoprostol 1000 µg per rektal sebagai satu-satunya terapi", "Nifedipin oral", "MgSO₄"], 0, "Oksitosin adalah uterotonika pilihan; ergometrin/misoprostol bila oksitosin tidak cukup (perhatikan kontraindikasi)."),
		Q("Tindakan mekanis segera?", ["Masase uterus & kompresi bimanual", "Kuretase tajam", "Tampon vagina saja", "Histerektomi langsung"], 0, "Masase fundus dan kompresi bimanual interna/eksterna sambil resusitasi."),
	], `## Pembahasan
- Asam traneksamat 1 g IV dalam 3 jam pascapersalinan (ulang 1 g bila masih berdarah setelah 30 menit)
- Kosongkan kandung kemih, 2 jalur IV, siapkan darah; bila gagal: tampon balon (kondom kateter), rujuk/bedah
> Rujukan: WHO 2017/2023 HPP, POGI.`, "perdarahan pascapersalinan"),
	C("kejangdemam", "Pediatri", "Anak perempuan 2 tahun, kejang seluruh tubuh selama 3 menit saat demam 39 °C akibat ISPA. Setelah kejang sadar penuh dalam 15 menit, tidak ada defisit neurologis, tidak ada kaku kuduk. Kejang tidak berulang dalam 24 jam.", [
		Q("Diagnosis?", ["Kejang demam sederhana", "Kejang demam kompleks", "Epilepsi", "Meningitis bakterial"], 0, "Kejang umum < 15 menit, tidak berulang dalam 24 jam, usia 6 bulan–5 tahun = kejang demam sederhana."),
		Q("Apakah pungsi lumbal rutin diperlukan?", ["Tidak rutin; dipertimbangkan bila ada tanda meningitis (terutama < 12 bulan)", "Ya, wajib pada semua kejang demam", "Ya, untuk menentukan dosis parasetamol", "Ya, sebelum memberi antipiretik"], 0, "IDAI: PL tidak rutin; dianjurkan bila curiga meningitis, dan dipertimbangkan pada usia < 12 bulan."),
		Q("Obat untuk orang tua bila kejang berulang di rumah?", ["Diazepam rektal 5 mg (BB < 12 kg) / 10 mg (≥ 12 kg)", "Fenitoin oral", "Parasetamol dosis ganda", "Asam valproat rumatan"], 0, "Diazepam rektal saat kejang > 5 menit; antipiretik tidak mencegah kejang demam."),
	], `> Rujukan: Rekomendasi IDAI Penatalaksanaan Kejang Demam 2016; AAP 2011.`, "kejang demam"),
	C("depresi", "Psikiatri", "Perempuan 24 tahun, 2 bulan merasa sedih hampir setiap hari, kehilangan minat, sulit tidur, merasa tidak berguna. Skor PHQ-9 = 22. Mengaku punya rencana mengakhiri hidup dengan obat yang sudah disimpan.", [
		Q("Langkah prioritas pertama?", ["Nilai risiko bunuh diri & pastikan keamanan: jangan ditinggal sendiri, amankan sarana, rujuk psikiatri segera", "Resepkan obat tidur 1 bulan lalu kontrol", "Sarankan berlibur", "Tunggu 2 minggu observasi"], 0, "Ide bunuh diri dengan rencana & sarana = risiko tinggi; keselamatan didahulukan."),
		Q("Antidepresan lini pertama yang aman?", ["SSRI (fluoksetin/sertralin)", "Amitriptilin dosis tinggi", "Benzodiazepin jangka panjang", "Haloperidol"], 0, "SSRI lebih aman bila overdosis dibanding trisiklik; pantau risiko bunuh diri pada awal terapi."),
	], `## Pembahasan
- Libatkan keluarga, rencana keselamatan tertulis, kontrol rapat; dosis obat diberikan terbatas
- PHQ-9: 20–27 = depresi berat
> Rujukan: PPDGJ-III, NICE NG222, Pedoman mhGAP WHO.`, "depresi"),
	C("skabies", "Kulit", "Anak laki-laki 10 tahun, santri, gatal terutama malam hari sejak 2 minggu. Papul dan terowongan di sela jari tangan, pergelangan, dan genital. Teman sekamar mengeluh sama.", [
		Q("Diagnosis?", ["Skabies", "Dermatitis atopik", "Prurigo", "Tinea korporis"], 0, "Gatal malam, kelompok, predileksi sela jari/genital, terowongan = skabies (4 tanda kardinal)."),
		Q("Terapi pilihan?", ["Permetrin 5% krim dioleskan seluruh tubuh dari leher ke bawah 8–12 jam, ulang 1 minggu", "Kortikosteroid topikal poten", "Antijamur topikal", "Antibiotik oral"], 0, "Permetrin 5% lini pertama; alternatif salep 2-4 atau ivermektin oral pada wabah/krustosa."),
		Q("Hal penting untuk mencegah kekambuhan?", ["Obati semua kontak serumah/sekamar bersamaan & cuci pakaian/linen air panas", "Mandi 5 kali sehari", "Hindari makanan laut", "Hanya obati yang bergejala"], 0, "Pengobatan massal kontak dekat dan dekontaminasi linen mencegah reinfestasi."),
	], `> Rujukan: PERDOSKI 2017, WHO Skin NTDs.`, "skabies"),
	C("glaukoma", "Mata", "Perempuan 62 tahun datang malam hari dengan nyeri mata kanan hebat, sakit kepala, mual muntah, penglihatan kabur dan melihat halo. Mata merah, kornea keruh, pupil midriasis tidak reaktif, bilik mata depan dangkal. TIO palpasi keras.", [
		Q("Diagnosis?", ["Glaukoma akut sudut tertutup", "Konjungtivitis bakteri", "Uveitis anterior", "Migren dengan aura"], 0, "Mata merah + nyeri hebat + visus turun + halo + pupil midriasis non-reaktif + TIO tinggi = glaukoma akut."),
		Q("Terapi awal untuk menurunkan TIO?", ["Asetazolamid 500 mg oral/IV + timolol 0,5% + pilokarpin 2% tetes", "Atropin tetes mata", "Steroid tetes saja", "Kompres hangat dan observasi"], 0, "Turunkan produksi akuos & buka sudut; atropin/midriatik justru memperberat."),
		Q("Tindakan definitif?", ["Iridotomi laser perifer (rujuk dokter spesialis mata segera)", "Kacamata baca", "Antibiotik tetes", "Operasi katarak elektif 6 bulan lagi"], 0, "Iridotomi laser pada mata yang terkena dan profilaksis mata sebelahnya."),
	], `> Rujukan: PERDAMI, AAO Preferred Practice Pattern 2020.`, "glaukoma"),
	C("oma", "THT / Pediatri", "Anak 3 tahun demam 38,8 °C, rewel, menarik-narik telinga kanan sejak 1 hari setelah pilek. Otoskopi: membran timpani hiperemis, menonjol (bulging), tidak ada perforasi.", [
		Q("Diagnosis & stadium?", ["Otitis media akut stadium supurasi", "Otitis eksterna", "OMSK tipe bahaya", "Otitis media efusi"], 0, "Bulging membran timpani dengan nyeri & demam = OMA stadium supurasi."),
		Q("Antibiotik lini pertama?", ["Amoksisilin 80–90 mg/kg/hari dibagi 2 dosis, 7–10 hari", "Siprofloksasin oral", "Kloramfenikol tetes telinga saja", "Tetrasiklin"], 0, "Amoksisilin dosis tinggi (AAP 2013); amoksisilin-klavulanat bila gagal/baru mendapat amoksisilin."),
		Q("Indikasi miringotomi?", ["Bulging dengan nyeri hebat/demam tinggi tidak membaik atau ancaman komplikasi", "Setiap OMA", "Tidak pernah", "Membran timpani normal"], 0, "Miringotomi untuk drainase pada supurasi berat atau komplikasi."),
	], `> Rujukan: AAP OMA 2013, Buku Ajar THT FKUI.`, "otitis media"),
	C("apendisitis", "Bedah", "Laki-laki 22 tahun nyeri ulu hati sejak 12 jam yang berpindah ke perut kanan bawah, anoreksia, mual, demam 38 °C. Nyeri tekan & nyeri lepas di titik McBurney. Leukosit 14.500 dengan neutrofilia.", [
		Q("Skor Alvarado dan interpretasi?", ["≥ 7–8: kemungkinan besar apendisitis", "≤ 2: hampir pasti bukan apendisitis", "Tidak bisa dihitung tanpa CT", "Skor tidak relevan"], 0, "Migrasi nyeri (1), anoreksia (1), mual (1), nyeri tekan kanan bawah (2), nyeri lepas (1), demam (1), leukositosis (2), shift kiri (1) = 10."),
		Q("Tata laksana?", ["Puasa, cairan IV, antibiotik, analgesik, rujuk bedah untuk apendektomi", "Pulang dengan antasida", "Enema/laksatif", "Observasi di rumah 3 hari"], 0, "Apendisitis akut ditangani apendektomi; laksatif dapat memicu perforasi."),
		Q("Tanda perforasi/peritonitis difus?", ["Nyeri seluruh perut, defans muskular generalisata, demam tinggi, takikardia", "Nyeri hanya saat batuk", "Bising usus meningkat", "Nafsu makan membaik"], 0, "Peritonitis difus memerlukan resusitasi dan operasi segera."),
	], `> Rujukan: WSES Jerusalem guidelines 2020.`, "apendisitis"),
	C("fraktur", "Ortopedi / Trauma", "Pengendara motor 30 tahun jatuh; tungkai bawah kanan deformitas dengan luka terbuka 3 cm, kontaminasi tanah ringan, tulang tidak menonjol. Nadi dorsalis pedis teraba, sensasi baik. Riwayat imunisasi tetanus tidak jelas.", [
		Q("Klasifikasi Gustilo-Anderson?", ["Tipe II (luka 1–10 cm, kerusakan jaringan lunak sedang)", "Tipe I (< 1 cm, bersih)", "Tipe IIIC (cedera arteri)", "Fraktur tertutup"], 0, "Luka 1–10 cm tanpa kerusakan jaringan lunak luas = Gustilo II."),
		Q("Antibiotik yang diberikan?", ["Sefazolin IV sesegera mungkin (≤ 1 jam)", "Tidak perlu antibiotik", "Antibiotik oral setelah operasi saja", "Antijamur IV"], 0, "Fraktur terbuka: antibiotik IV dini menurunkan infeksi (tipe III: + gentamisin)."),
		Q("Profilaksis tetanus?", ["Toksoid tetanus (Td) + imunoglobulin tetanus (HTIG/ATS) karena status imunisasi tidak jelas & luka kotor", "Tidak perlu", "Hanya antibiotik", "Vaksin BCG"], 0, "Luka rawan tetanus dengan imunisasi tidak jelas: Td + TIG."),
	], `## Pembahasan
- Bidai dengan posisi anatomis, tutup luka kasa basah steril, foto dokumentasi, rujuk ortopedi untuk debridement ≤ 24 jam
- Waspadai sindrom kompartemen (nyeri tidak sebanding, nyeri regang pasif)`, "fraktur"),
	C("af", "Kardiologi", "Perempuan 76 tahun dengan hipertensi dan DM, berdebar sejak 3 hari. EKG: irama tidak teratur tanpa gelombang P, laju 132 x/menit. Hemodinamik stabil. Tidak ada riwayat stroke.", [
		Q("Skor CHA₂DS₂-VASc?", ["5", "3", "2", "1"], 0, "Usia ≥ 75 (2) + perempuan (1) + hipertensi (1) + DM (1) = 5."),
		Q("Rekomendasi antikoagulan?", ["Antikoagulan oral (DOAC lebih dipilih daripada warfarin)", "Aspirin saja", "Tidak perlu antikoagulan", "Heparin seumur hidup"], 0, "Skor ≥ 2 (laki-laki) / ≥ 3 (perempuan) → antikoagulan; aspirin bukan pengganti."),
		Q("Kendali laju awal yang tepat (fungsi jantung baik)?", ["Beta-bloker (mis. bisoprolol) atau diltiazem/verapamil", "Adenosin", "Amiodaron sebagai pilihan rutin", "Digoksin dosis tinggi IV pada semua pasien"], 0, "Fraksi ejeksi baik: beta-bloker atau CCB non-dihidropiridin; target laju istirahat < 110 (lenient)."),
	], `> Rujukan: ESC AF 2024, PERKI.`, "fibrilasi atrium"),
	C("hiperk", "Nefrologi / IGD", "Laki-laki 60 tahun dengan PGK stadium 5 belum dialisis, lemas. K⁺ 7,2 mEq/L. EKG: gelombang T tinggi runcing, PR memanjang, QRS melebar.", [
		Q("Obat pertama untuk melindungi jantung?", ["Kalsium glukonat 10% 10 mL IV pelan (ulang bila EKG tidak membaik)", "Furosemid oral", "Kayexalate oral saja", "KCl"], 0, "Kalsium menstabilkan membran miokard dalam menit; tidak menurunkan kalium."),
		Q("Terapi untuk memindahkan K⁺ ke intrasel?", ["Insulin reguler 10 U IV + dekstrosa 25 g (pantau GD)", "Spironolakton", "NaCl 0,9% 2 L", "Kalsium glukonat diulang 10 kali"], 0, "Insulin-dekstrosa ± salbutamol nebul 10–20 mg menurunkan K⁺ 0,5–1,5 mEq/L dalam 30–60 menit."),
		Q("Eliminasi definitif pada PGK stadium 5?", ["Hemodialisis segera", "Diet rendah kalium saja", "Diuretik tiazid", "Observasi"], 0, "Hiperkalemia berat dengan gagal ginjal: hemodialisis."),
	], `> Rujukan: UK Kidney Association 2023, KDIGO.`, "penyakit ginjal kronik"),
	C("op", "Toksikologi", "Petani 40 tahun muntah, keringat banyak, air liur berlebih, sesak, setelah menyemprot pestisida. Pupil pinpoint, nadi 48 x/menit, ronki basah luas, fasikulasi otot.", [
		Q("Diagnosis?", ["Keracunan organofosfat/karbamat (sindrom kolinergik)", "Keracunan opioid", "Heat stroke", "Keracunan parasetamol"], 0, "SLUDGE/BBB (bradikardia, bronkore, bronkospasme) + miosis + fasikulasi = sindrom kolinergik."),
		Q("Antidot utama?", ["Atropin 1–2 mg IV, gandakan tiap 5 menit sampai sekret paru kering", "Nalokson", "N-asetilsistein", "Flumazenil"], 0, "Target atropinisasi: paru bersih, nadi > 80, TD sistolik > 80, pupil tidak lagi pinpoint — bukan pupil midriasis."),
		Q("Tindakan tambahan?", ["Lepas pakaian & cuci kulit (petugas memakai APD) + pralidoksim", "Kumbah lambung tanpa APD", "Diuresis paksa", "Beri susu untuk menetralkan"], 0, "Dekontaminasi kulit mencegah absorpsi lanjut dan melindungi petugas; oksim untuk organofosfat."),
	], `> Rujukan: Eddleston, Lancet 2008; WHO.`, "keracunan"),
	C("asmaanak", "Pediatri / Paru", "Anak 7 tahun dengan riwayat asma, sesak sejak 6 jam, bicara per kalimat, mengi ekspirasi, retraksi. SpO₂ 91%, RR 34 x/menit.", [
		Q("Terapi awal di IGD?", ["Salbutamol nebulisasi/MDI-spacer tiap 20 menit dalam jam pertama + O₂ + kortikosteroid sistemik", "Antibiotik IV", "Sedatif agar tenang", "Antitusif kodein"], 0, "Beta-2 agonis kerja pendek berulang + oksigen (target 94–98%) + prednison/metilprednisolon dini."),
		Q("Dosis prednison oral untuk anak?", ["1–2 mg/kg/hari (maks 40 mg) selama 3–5 hari", "10 mg/kg dosis tunggal", "0,1 mg/kg", "Tidak perlu steroid"], 0, "Kortikosteroid sistemik mempercepat resolusi dan mencegah relaps."),
	], `## Pembahasan
- Tambahkan ipratropium pada serangan sedang-berat; MgSO₄ IV pada serangan berat yang tidak respons
- Tindak lanjut: rencana aksi asma, inhaler pengontrol (ICS) sesuai GINA
> Rujukan: GINA 2024, PNAA IDAI.`, "asma"),
	C("htu", "Kardiologi", "Laki-laki 55 tahun kontrol rutin, TD 210/120 mmHg tanpa keluhan. Tidak ada nyeri dada, sesak, defisit neurologis, atau gangguan penglihatan. EKG & urinalisis normal.", [
		Q("Klasifikasi kondisi ini?", ["Hipertensi urgensi (tanpa kerusakan organ target akut)", "Hipertensi emergensi", "Hipotensi ortostatik", "Hipertensi jas putih pasti"], 0, "TD sangat tinggi tanpa kerusakan organ target akut = urgensi."),
		Q("Tata laksana yang tepat?", ["Obat oral (mis. kaptopril/amlodipin), turunkan bertahap dalam 24–48 jam, kontrol dekat", "Nitroprusid IV segera turunkan ke normal dalam 1 jam", "Nifedipin sublingual", "Tidak perlu diobati"], 0, "Penurunan cepat berisiko iskemia; nifedipin sublingual tidak dianjurkan."),
	], `> Rujukan: ESH 2023, PERHI 2021.`, "hipertensi"),
	C("tension", "Trauma / IGD", "Laki-laki 25 tahun korban tusukan dada kiri. Sesak berat, trakea deviasi ke kanan, vena leher distensi, suara napas kiri hilang dan hipersonor, TD 80/50.", [
		Q("Diagnosis?", ["Pneumotoraks tension", "Hematotoraks masif", "Tamponade jantung", "Kontusio paru"], 0, "Deviasi trakea menjauh, hipersonor, suara napas hilang, syok obstruktif = tension pneumothorax (diagnosis klinis)."),
		Q("Tindakan segera tanpa menunggu foto toraks?", ["Dekompresi jarum ICS 4–5 di depan linea aksilaris media (dewasa)", "Pasang NGT", "Tunggu CT toraks", "Intubasi lalu observasi"], 0, "ATLS 10: dekompresi jarum (kateter ≥ 8 cm) atau torakostomi jari, lalu WSD."),
	], `> Rujukan: ATLS 10th ed.`, "pneumotoraks"),
	C("rabies", "Penyakit tropis", "Perempuan 35 tahun digigit anjing liar di punggung tangan 1 jam lalu; luka dalam dan berdarah. Anjing kabur tidak bisa diobservasi. Belum pernah vaksin rabies.", [
		Q("Kategori paparan (WHO)?", ["Kategori III", "Kategori I", "Kategori II", "Bukan paparan"], 0, "Gigitan transdermal/luka berdarah = kategori III."),
		Q("Tindakan pertama yang paling penting?", ["Cuci luka dengan sabun & air mengalir 15 menit, lalu antiseptik", "Jahit luka rapat segera", "Tunggu observasi hewan 10 hari dulu", "Kompres es"], 0, "Pencucian luka menurunkan risiko rabies secara bermakna; hindari penjahitan primer bila memungkinkan."),
		Q("Profilaksis pascapajanan?", ["Vaksin anti rabies (VAR) + serum anti rabies (SAR) diinfiltrasikan di sekitar luka", "VAR saja dosis tunggal", "Antibiotik saja", "Tidak perlu karena luka di tangan"], 0, "Kategori III pada orang belum divaksin: VAR + immunoglobulin/SAR."),
	], `> Rujukan: WHO Rabies 2018; Kemenkes Juknis Rabies.`, "rabies"),
	C("isk", "Penyakit dalam", "Perempuan 26 tahun, tidak hamil, nyeri saat berkemih, sering berkemih, anyang-anyangan sejak 1 hari. Tidak demam, tidak nyeri pinggang. Urinalisis: leukosit esterase +, nitrit +.", [
		Q("Diagnosis?", ["Sistitis akut tanpa komplikasi", "Pielonefritis akut", "Uretritis gonore", "Batu ureter"], 0, "Gejala saluran kemih bawah tanpa demam/nyeri ketok CVA pada perempuan tidak hamil = sistitis tanpa komplikasi."),
		Q("Terapi yang tepat?", ["Nitrofurantoin 2 × 100 mg selama 5 hari (atau fosfomisin 3 g dosis tunggal)", "Seftriakson IV 14 hari", "Amoksisilin 1 hari", "Tidak perlu terapi"], 0, "Antibiotik lini pertama sistitis tanpa komplikasi sesuai IDSA/EAU; hindari fluorokuinolon untuk kasus sederhana."),
	], `> Rujukan: IDSA 2010/2025, EAU 2024.`, "infeksi saluran kemih"),
	C("etik", "Etika & medikolegal", "Laki-laki 40 tahun, sadar penuh dan kompeten, perdarahan saluran cerna dengan Hb 6 g/dL. Ia menolak transfusi darah karena keyakinan agama setelah mendapat penjelasan lengkap tentang risikonya.", [
		Q("Sikap dokter yang benar?", ["Menghormati penolakan, mendokumentasikan dengan formulir penolakan tindakan, menawarkan alternatif terapi", "Tetap melakukan transfusi saat pasien tidur", "Memulangkan pasien paksa", "Meminta keluarga memaksa pasien"], 0, "Pasien dewasa kompeten berhak menolak tindakan (otonomi); dokter tetap memberi perawatan terbaik yang diizinkan."),
		Q("Alternatif yang dapat ditawarkan?", ["Hentikan perdarahan (endoskopi), asam traneksamat, besi IV, eritropoietin, minimalkan pengambilan darah", "Tidak ada alternatif sama sekali", "Antibiotik spektrum luas", "Sedasi dalam"], 0, "Strategi 'bloodless medicine': kendalikan sumber perdarahan & optimalkan eritropoiesis."),
	], `## Pembahasan
- Penolakan harus didahului penjelasan lengkap (diagnosis, tindakan, risiko menolak, alternatif) dan dicatat di rekam medis, ditandatangani pasien & saksi
- Kaidah dasar bioetik: autonomy berhadapan dengan beneficence — pada pasien kompeten, autonomy dihormati
> Lihat modul Etika & medikolegal untuk generator formulir penolakan.`),
];

// ------------------------------------------------------------------ status harian
interface Hist { id: string; score: number; n: number; at: number }
interface KS { hist: Record<string, Hist>; xp: number; best: number }
const ks = (hub: HubView) => store<KS>(hub, "kasus", () => ({ hist: {}, xp: 0, best: 0 }));
const dkey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function streakOf(hist: Record<string, Hist>): number {
	let n = 0; const d = new Date(); if (!hist[dkey(d)]) d.setDate(d.getDate() - 1);
	while (hist[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
	return n;
}
/** Ringkasan kasus hari ini untuk beranda. */
export function dailyCaseInfo(hub: HubView): { sp: string; v: string; n: number; streak: number; done?: { score: number; n: number } } { const S = ks(hub), k = CASES[dayIndex(CASES.length, 3)]; return { sp: k.sp, v: k.v, n: k.qs.length, streak: streakOf(S.hist), done: S.hist[dkey()] }; }
const RUN: { id: string; i: number; ans: number[]; practice: boolean } = { id: "", i: 0, ans: [], practice: false };
function caseView(hub: HubView, el: HTMLElement) {
	const S = ks(hub); const today = dkey(); const daily = CASES[dayIndex(CASES.length, 3)];
	const done = S.hist[today];
	const head = el.createDiv("mp-kh-head");
	const stat = (ic: string, v: string, l: string) => { const b = head.createDiv("mp-kh-stat"); b.createDiv({ cls: "mp-kh-ic", text: ic }); b.createDiv({ cls: "mp-kh-v", text: v }); b.createDiv({ cls: "mp-kh-l", text: l }); };
	stat("🔥", String(streakOf(S.hist)), "hari beruntun"); stat("⭐", String(S.xp), "XP kasus"); stat("📚", String(Object.keys(S.hist).length), "kasus harian selesai"); stat("🏆", `${S.best}`, "streak terbaik");
	const cur = RUN.id ? CASES.find((c) => c.id === RUN.id)! : daily;
	if (!RUN.id) Object.assign(RUN, { id: daily.id, i: 0, ans: [], practice: !!done });
	const k = cur;
	const c = card(el, { title: `${RUN.practice ? "Latihan" : "Kasus hari ini"} · ${k.sp}`, icon: "stethoscope", sub: RUN.practice ? "Mode latihan — tidak memengaruhi streak" : done ? "Sudah dikerjakan hari ini" : "Kerjakan untuk menjaga streak harian" });
	c.createDiv({ cls: "mp-kh-v", text: k.v });
	const fin = RUN.i >= k.qs.length;
	k.qs.forEach((q, qi) => {
		if (qi > RUN.i) return;
		const b = c.createDiv("mp-dzq");
		b.createDiv({ cls: "mp-dzq-kind", text: `Pertanyaan ${qi + 1}/${k.qs.length}` }); b.createDiv({ cls: "mp-dzq-q", text: q.q });
		const order = q.o.map((_, i) => i).sort((a, b2) => ((a * 7 + k.id.length + qi) % 5) - ((b2 * 7 + k.id.length + qi) % 5));
		const ol = b.createDiv("mp-dzq-opts"); const picked = RUN.ans[qi];
		order.forEach((oi, pos) => {
			const bt = ol.createEl("button", { cls: "mp-dzq-opt", text: `${"ABCD"[pos]}. ${q.o[oi]}` });
			if (picked !== undefined) { bt.disabled = true; if (oi === q.a) bt.addClass("is-right"); else if (oi === picked) bt.addClass("is-wrong"); }
			bt.onclick = () => { if (picked !== undefined) return; RUN.ans[qi] = oi; play(oi === q.a ? "correct" : "wrong"); hub.renderPage(); };
		});
		if (picked !== undefined) {
			b.createDiv({ cls: "mp-dzq-why " + (picked === q.a ? "is-good" : "is-low"), text: (picked === q.a ? "✅ Benar. " : "❌ Kurang tepat. ") + q.why });
			if (qi === RUN.i) { const r = b.createDiv("mp-k-row"); r.style.setProperty("--c", "#2563eb"); btn(r, qi + 1 >= k.qs.length ? "Lihat pembahasan & skor" : "Pertanyaan berikutnya →", "arrow-right", () => { RUN.i++; if (RUN.i >= k.qs.length) finish(hub, k); hub.renderPage(); }, "primary"); }
		}
	});
	if (fin) {
		const sc = k.qs.filter((q, i) => RUN.ans[i] === q.a).length;
		alertBox(el, sc === k.qs.length ? "green" : sc >= k.qs.length / 2 ? "amber" : "red", `Skor ${sc}/${k.qs.length}`, RUN.practice ? "Latihan selesai." : `+${sc * 10 + (sc === k.qs.length ? 10 : 0)} XP · streak ${streakOf(S.hist)} hari`);
		md(el, k.bahas);
		const d = k.dz ? DISEASES.find((x) => x.name.toLowerCase().includes(k.dz!)) : undefined;
		const r = el.createDiv("mp-k-row"); r.style.setProperty("--c", "#2563eb");
		if (d) btn(r, `Pelajari: ${d.name}`, "book-open", () => openDisease(hub, d.id), "soft");
		btn(r, "Latihan kasus lain", "shuffle", () => { const pool = CASES.filter((x) => x.id !== k.id); const n = pool[Math.floor(Math.random() * pool.length)]; Object.assign(RUN, { id: n.id, i: 0, ans: [], practice: true }); hub.renderPage(); }, "ghost");
	}
}
function finish(hub: HubView, k: Case) {
	if (RUN.practice) return;
	const S = ks(hub); const sc = k.qs.filter((q, i) => RUN.ans[i] === q.a).length;
	const gain = sc * 10 + (sc === k.qs.length ? 10 : 0);
	S.hist[dkey()] = { id: k.id, score: sc, n: k.qs.length, at: Date.now() };
	S.xp += gain; S.best = Math.max(S.best, streakOf(S.hist));
	hub.plugin.data.xp = (hub.plugin.data.xp ?? 0) + gain;
	hub.plugin.requestSave(); play(sc === k.qs.length ? "victory" : "chime");
}
function historyView(hub: HubView, el: HTMLElement) {
	const S = ks(hub);
	const days = Object.entries(S.hist).sort((a, b) => b[0].localeCompare(a[0]));
	const cal = el.createDiv("mp-kh-cal");
	const d = new Date(); d.setDate(d.getDate() - 34);
	for (let i = 0; i < 35; i++) { const k = dkey(d); const h = S.hist[k]; const c = cal.createDiv("mp-kh-day" + (h ? (h.score === h.n ? " is-full" : " is-part") : "")); c.setAttr("title", `${k}${h ? ` · ${h.score}/${h.n}` : ""}`); c.setText(String(d.getDate())); d.setDate(d.getDate() + 1); }
	if (!days.length) { el.createDiv({ cls: "mp-k-muted", text: "Belum ada riwayat. Kerjakan kasus hari ini!" }); return; }
	const t = el.createEl("table", { cls: "mp-pff-tab" }); const hr = t.createEl("tr"); for (const x of ["Tanggal", "Kasus", "Skor"]) hr.createEl("th", { text: x });
	for (const [k, h] of days.slice(0, 60)) { const c = CASES.find((x) => x.id === h.id); const tr = t.createEl("tr"); tr.createEl("td", { text: k }); tr.createEl("td", { text: c ? c.sp : h.id }); tr.createEl("td", { text: `${h.score}/${h.n}` }); }
}
export function renderKasus(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "kasus", icon: "calendar-check", title: "Kasus klinis harian", sub: `1 kasus singkat setiap hari dari ${CASES.length} kasus lintas spesialisasi — jaga streak, kumpulkan XP, pelajari pembahasannya`, color: "#ea580c",
		tabs: [["hari", "Kasus hari ini", "calendar-check", caseView], ["riwayat", "Riwayat & streak", "flame", historyView]] });
}
