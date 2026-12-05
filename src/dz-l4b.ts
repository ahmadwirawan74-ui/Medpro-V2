/**
 * MedPro 3.5 — Alur tata laksana ringkas penyakit tingkat 4 (bagian B: respirasi, GI, parasit, urogenital, obstetri, endokrin).
 * Ditulis ulang dengan bahasa sendiri dari PPK FKTP (KMK 1186/2022), Buku KIA, PNPK, WHO, Pedoman IMS Kemenkes.
 */
import type { A4T } from "./dz-plus";

export const A4_B: Record<string, A4T> = {
	pneumotoraks: { t: "Pneumotoraks", q: "Ada tanda tension pneumothorax (hipotensi, trakea bergeser, distensi vena leher, SpO₂ turun cepat)?", o: [
		["Ya", "Dekompresi jarum segera", "red", ["Jarum 14–16G di ICS 4–5 linea aksilaris anterior/media (ATLS 10) atau ICS 2 midklavikula", "O₂ aliran tinggi; jangan tunggu foto toraks", "Lanjut WSD; rujuk segera"]],
		["Tidak", { q: "Sesak bermakna atau pneumotoraks besar (≥ 2 cm di hilus) / sekunder (PPOK, TB)?", o: [
			["Ya", { r: "Aspirasi/WSD — rujuk", tone: "amber", s: ["O₂ tinggi (mempercepat resorpsi udara)", "Rujuk untuk aspirasi jarum atau pemasangan WSD"] }],
			["Tidak — kecil, primer, sesak minimal", { r: "Observasi", tone: "green", s: ["O₂, observasi 4–6 jam, foto ulang", "Kontrol 2–4 minggu; hindari menyelam & terbang sampai sembuh", "Berhenti merokok (risiko kambuh)"] }],
		] }],
	] },
	"gawat-napas": { t: "Gawat napas", q: "Jalan napas terancam (stridor, tidak bisa bicara, sianosis, kesadaran turun)?", o: [
		["Ya", "Amankan jalan napas", "red", ["Head tilt–chin lift/jaw thrust, isap lendir, OPA/NPA", "BVM dengan O₂ 100%; siapkan intubasi/rujuk", "Sumbatan benda asing → Heimlich/back blow-chest thrust"]],
		["Tidak", "O₂ + cari penyebab", "amber", ["O₂ target SpO₂ 94–98% (PPOK 88–92%), posisi setengah duduk", "Mengi → nebul SABA; ronki basah + edema → furosemid IV; demam + ronki → antibiotik", "Curiga pneumotoraks → dekompresi bila tension", "Rujuk dengan pendampingan"]],
	] },
	"fraktur-kosta": { t: "Fraktur kosta", q: "Ada flail chest, pneumo/hematotoraks, emfisema subkutis, fraktur ≥ 3 iga, atau lansia dengan sesak?", o: [
		["Tidak — fraktur sederhana", "Analgesia adekuat", "green", ["Parasetamol + OAINS terjadwal; tambah tramadol bila perlu", "Latihan napas dalam & batuk efektif tiap jam (cegah atelektasis/pneumonia)", "Jangan dibebat melingkar dada", "Sembuh 4–6 minggu; kembali bila sesak/demam"]],
		["Ya", "Rujuk", "red", ["O₂, analgesia, dekompresi bila tension", "Fraktur iga 1–2 atau 9–12 → curiga cedera pembuluh/organ abdomen"]],
	] },
	"hipertensi-sekunder": { t: "Curiga hipertensi sekunder", q: "Ada petunjuk spesifik (usia < 30 th, resisten ≥ 3 obat, hipokalemia, bruit renal, episodik berdebar-keringat, ngorok)?", o: [
		["Ya", "Rujuk untuk evaluasi penyebab", "amber", ["Cek kreatinin, urinalisis, kalium, GD sebelum rujuk", "Kendalikan TD sementara (CCB aman untuk hampir semua penyebab)", "Rujuk ke SpPD/SpJP; pasien rujuk balik dilanjutkan sesuai saran spesialis"]],
		["Tidak", "Tatalaksana hipertensi esensial", "green", ["Pastikan kepatuhan & teknik ukur benar", "Tinjau obat pemicu (OAINS, steroid, pil KB, dekongestan)", "Skrining OSA bila ngorok & mengantuk siang"]],
	] },
	"kandidiasis-oral": { t: "Kandidiasis oral", q: "Bayi sehat atau dewasa dengan faktor pencetus jelas (antibiotik, steroid inhalasi, gigi palsu)?", o: [
		["Ya", "Antijamur topikal", "green", ["Nistatin suspensi 100.000 IU/mL: bayi 1 mL 4×/hari, dewasa 4–6 mL kumur-telan 4×/hari, 7–14 hari", "Ibu menyusui: oles nistatin/mikonazol pada puting", "Kumur setelah inhaler steroid; bersihkan gigi palsu", "Sterilkan dot & botol"]],
		["Tidak — berulang/luas/disfagia", "Cari imunodefisiensi", "amber", ["Flukonazol 100–200 mg/hari 7–14 hari", "Tes HIV, cek GD", "Odinofagia → curiga kandidiasis esofagus"]],
	] },
	"ulkus-mulut": { t: "Ulkus mulut", q: "Ulkus > 3 minggu, tunggal keras/indurasi, atau disertai gejala sistemik/genital/mata?", o: [
		["Tidak", "Simtomatik", "green", ["Stomatitis aftosa: triamsinolon 0,1% in orabase 2–3×/hari, obat kumur antiseptik/benzidamin", "Herpes labialis/gingivostomatitis: asiklovir ≤ 72 jam; anak cukup cairan & analgesik", "Hindari makanan pedas/asam, sikat gigi lembut", "Cari defisiensi besi/B12/folat bila sering kambuh"]],
		["Ya", "Rujuk", "red", ["Curiga keganasan → biopsi (SpBM/SpTHT)", "Ulkus oral + genital + uveitis → curiga Behçet"]],
	] },
	parotitis: { t: "Parotitis", q: "Pus keluar dari duktus Stensen/demam tinggi dengan pembengkakan merah unilateral (bakteri)?", o: [
		["Tidak — gondongan (viral)", "Suportif & isolasi", "green", ["Analgesik, kompres hangat/dingin, makanan lunak, cukup minum", "Isolasi 5 hari sejak pembengkakan", "Pantau komplikasi: orkitis, meningitis, pankreatitis, tuli", "Imunisasi MMR bila tersedia"]],
		["Ya — bakteri", "Antibiotik + sialogog", "amber", ["Amoksisilin-klavulanat/kloksasilin 7–10 hari", "Hidrasi, pijat kelenjar, permen asam (sialogog)", "Abses → rujuk insisi"]],
	] },
	"infeksi-umbilikus": { t: "Omfalitis (MTBS)", q: "Kemerahan meluas ke kulit perut > 1 cm atau tanda bahaya umum (malas menyusu, demam/hipotermia, kejang)?", o: [
		["Ya", "Infeksi bakteri berat — rujuk", "red", ["Ampisilin 50 mg/kg + gentamisin 5 mg/kg IM dosis pertama", "Cegah hipotermia (metode kanguru), cegah hipoglikemia (ASI/gula)", "Rujuk segera"]],
		["Tidak — infeksi lokal", "Perawatan lokal", "green", ["Bersihkan tali pusat dengan air bersih/antiseptik, biarkan kering terbuka", "Antibiotik oral (amoksisilin) 5 hari bila bernanah", "Kunjungan ulang 2 hari"]],
	] },
	"intoleransi-makanan": { t: "Intoleransi laktosa/makanan", q: "Ada BB turun, BAB berdarah, gagal tumbuh, atau gejala sistemik?", o: [
		["Tidak", "Diet eliminasi & tantang ulang", "green", ["Kurangi/hindari makanan pencetus 2–4 minggu lalu coba kembali", "Laktosa: susu rendah/bebas laktosa, yoghurt, keju keras; bayi ASI tetap lanjut", "Pascadiare pada bayi: intoleransi sementara, biasanya pulih 2–4 minggu", "Buku harian makanan-gejala"]],
		["Ya", "Rujuk", "amber", ["Singkirkan alergi, celiac, IBD, infeksi parasit"]],
	] },
	"alergi-makanan": { t: "Alergi makanan", q: "Reaksi sistemik (sesak, mengi, hipotensi, muntah berulang, angioedema)?", o: [
		["Ya", { r: "Anafilaksis", tone: "red", s: ["Adrenalin 0,01 mg/kg IM (maks 0,5 mg dewasa, 0,3 mg anak)", "Baringkan, O₂, cairan IV; antihistamin & steroid sebagai tambahan", "Observasi ≥ 6–12 jam / rujuk"] }],
		["Tidak — kulit/GI ringan", "Eliminasi & antihistamin", "green", ["Antihistamin (setirizin) untuk urtikaria", "Hindari alergen, baca label; bayi ASI: ibu eliminasi susu sapi 2–4 minggu", "Bayi susu formula: formula hidrolisat ekstensif", "Rujuk untuk konfirmasi (uji tusuk kulit/IgE spesifik/oral food challenge)"]],
	] },
	"keracunan-makanan": { t: "Keracunan makanan", q: "Ada tanda neurologis (pandangan ganda, kelumpuhan → botulisme), dehidrasi berat, atau syok?", o: [
		["Tidak", "Rehidrasi & simtomatik", "green", ["Oralit sesuai derajat dehidrasi; anak + zinc", "Antiemetik bila muntah (ondansetron/domperidon)", "Antibiotik tidak rutin; hindari antimotilitas bila BAB berdarah/demam", "KLB (≥ 2 orang dari makanan sama) → lapor 1×24 jam, simpan sampel makanan"]],
		["Ya", "Stabilisasi & rujuk", "red", ["Cairan IV RL", "Curiga botulisme/pestisida → rujuk segera (antitoksin/atropin)"]],
	] },
	"cacing-tambang": { t: "Cacing tambang", q: "Ada anemia berat (Hb < 7 g/dL) atau gagal jantung?", o: [
		["Tidak", "Obat cacing + besi", "green", ["Albendazol 400 mg dosis tunggal (atau 3 hari bila berat) / mebendazol 2×100 mg 3 hari", "Sulfas ferosus 3 bulan, gizi seimbang", "Pakai alas kaki, jamban sehat; cek feses ulang 2 minggu"]],
		["Ya", "Rujuk", "red", ["Anemia berat simtomatik → transfusi di RS"]],
	] },
	strongiloidiasis: { t: "Strongiloidiasis", q: "Pasien akan/sedang mendapat kortikosteroid, HIV, atau tampak sakit berat (hiperinfeksi)?", o: [
		["Tidak", "Obat cacing", "green", ["Ivermektin 200 mcg/kg 1×/hari 1–2 hari (pilihan)", "Alternatif: albendazol 2×400 mg 3–7 hari", "Ulang pemeriksaan feses 2–4 minggu"]],
		["Ya", "Hiperinfeksi — rujuk", "red", ["Hentikan/kurangi steroid bila mungkin", "Ivermektin dosis berulang + antibiotik spektrum luas (sepsis gram negatif)"]],
	] },
	skistosomiasis: { t: "Skistosomiasis (Lindu, Napu, Bada)", q: "Ada hepatosplenomegali berat, hematemesis, asites (hipertensi portal)?", o: [
		["Tidak", "Praziquantel", "green", ["Praziquantel 60 mg/kg dosis terbagi 2–3 dalam 1 hari (S. japonicum)", "Hindari kontak air terkontaminasi, pakai sepatu bot; lapor & ikut POPM", "Ulangi pemeriksaan tinja (Kato-Katz) 1–3 bulan"]],
		["Ya", "Rujuk", "red", ["Varises esofagus → tatalaksana perdarahan"]],
	] },
	taeniasis: { t: "Taeniasis & sistiserkosis", q: "Ada kejang, nyeri kepala menetap, atau benjolan subkutan multipel (curiga neurosistiserkosis)?", o: [
		["Tidak — taeniasis usus", "Praziquantel/niklosamid", "green", ["Praziquantel 5–10 mg/kg dosis tunggal, atau niklosamid 2 g dosis tunggal dikunyah", "Periksa proglotid di tinja 1–3 bulan", "Masak daging babi/sapi sampai matang; jamban sehat (cegah autoinfeksi T. solium)"]],
		["Ya", "Rujuk neurologi", "red", ["Kejang → antikonvulsan", "Jangan beri praziquantel tanpa evaluasi CT/MRI & steroid (bisa memicu edema otak)"]],
	] },
	trikuriasis: { t: "Trikuriasis", q: "Ada prolaps rektum, disentri, anemia, atau gagal tumbuh (infeksi berat)?", o: [
		["Tidak", "Dosis tunggal", "green", ["Albendazol 400 mg dosis tunggal (efektivitas sedang)", "POPM berkala, cuci tangan, potong kuku"]],
		["Ya", "Dosis berulang", "amber", ["Albendazol 400 mg 3 hari atau mebendazol 2×100 mg 3 hari", "Prolaps rektum: reposisi manual, rujuk bila tidak bisa", "Besi & gizi"]],
	] },
	oksiuriasis: { t: "Oksiuriasis (cacing kremi)", q: "Pasien anak/dewasa yang tidak hamil?", o: [
		["Ya", "Obati seluruh keluarga", "green", ["Albendazol 400 mg (anak 1–2 th 200 mg) atau mebendazol 100 mg dosis tunggal; ulangi 2 minggu", "Pirantel pamoat 11 mg/kg sebagai alternatif", "Cuci sprei & pakaian dalam, potong kuku, mandi pagi", "Obati serumah bersamaan"]],
		["Hamil", "Pertimbangkan hati-hati", "blue", ["Utamakan higiene; pirantel pamoat dapat dipakai trimester 2–3"]],
	] },
	"hepatitis-b": { t: "Hepatitis B kronik (FKTP & rujuk balik)", q: "Ada sirosis, SGPT > 2× batas atas, HBV DNA tinggi, hamil, atau riwayat keluarga KHS?", o: [
		["Ya", "Rujuk untuk antivirus", "amber", ["Tenofovir (TDF/TAF) atau entekavir oleh SpPD-KGEH", "Hamil dengan HBV DNA tinggi → tenofovir trimester 3 (cegah transmisi)", "Rujuk balik: lanjutkan obat, pantau kepatuhan & fungsi ginjal"]],
		["Tidak — karier inaktif", "Pantau berkala", "green", ["SGPT tiap 6–12 bulan; HBeAg/HBV DNA sesuai fasilitas", "Skrining KHS (USG + AFP) tiap 6 bulan bila risiko tinggi", "Hindari alkohol; vaksin pasangan & keluarga", "Bayi dari ibu HBsAg+: HB0 + HBIg < 24 jam"]],
	] },
	"hepatitis-c": { t: "Hepatitis C", q: "Anti-HCV reaktif?", o: [
		["Ya", "Konfirmasi & terapi DAA", "amber", ["Rujuk/konfirmasi HCV RNA", "Sofosbuvir + daklatasvir/velpatasvir 12 minggu (program nasional)", "Nilai fibrosis (APRI); sirosis → skrining KHS", "Rujuk balik: pantau kepatuhan & SVR12"]],
		["Tidak, tapi berisiko", "Skrining ulang", "blue", ["Penasun, HIV, hemodialisis, transfusi sebelum 1992 → tes berkala", "Program jarum suntik steril & harm reduction"]],
	] },
	hemoroid: { t: "Hemoroid", q: "Derajat & penyulit?", o: [
		["Derajat 1–2 tanpa penyulit", "Konservatif", "green", ["Diet tinggi serat 25–30 g/hari + air 2 L; laksatif pembentuk massa (psyllium)", "Rendam duduk air hangat 10–15 menit, jangan mengejan lama", "Krim/supositoria (anestetik/steroid ringan) ≤ 1 minggu", "Flavonoid (diosmin) untuk serangan akut"]],
		["Derajat 3–4, trombosis, perdarahan berulang/anemia", "Rujuk bedah", "amber", ["Trombosis < 72 jam: eksisi oleh dokter terlatih", "Usia > 45–50 th dengan perdarahan rektum → singkirkan kanker kolorektal (kolonoskopi)"]],
	] },
	fimosis: { t: "Fimosis", q: "Ada retensi urin, balanitis berulang, ISK, atau parafimosis?", o: [
		["Tidak", "Edukasi / steroid topikal", "green", ["Fimosis fisiologis < 3–5 th: tidak perlu ditarik paksa", "Patologis/keluhan: krim betametason 0,05–0,1% 2×/hari 4–8 minggu + retraksi lembut", "Sirkumsisi bila gagal atau atas permintaan"]],
		["Ya", "Atasi & sirkumsisi", "amber", ["Balanitis: higiene, antijamur/antibiotik topikal", "Parafimosis → reposisi manual segera (kompres dingin, tekan glans); gagal → insisi dorsal/rujuk", "Retensi → rujuk"]],
	] },
	chancroid: { t: "Ulkus genital (chancroid)", q: "Ulkus nyeri, dasar kotor, tepi bergaung ± bubo?", o: [
		["Ya", "Terapi sindromik ulkus genital", "green", ["Azitromisin 1 g oral dosis tunggal ATAU seftriakson 250 mg IM", "+ benzatin penisilin 2,4 juta IU IM (sifilis) sesuai pedoman sindromik", "Bubo fluktuatif → aspirasi jarum (jangan insisi terbuka)", "Obati pasangan; tes HIV & sifilis"]],
		["Tidak (vesikel berkelompok/tidak nyeri)", "Pertimbangkan herpes/sifilis", "blue", ["Vesikel → asiklovir; ulkus tidak nyeri indurasi → sifilis"]],
	] },
	"uretritis-non-gonore": { t: "Uretritis non-gonore", q: "Duh uretra dengan pewarnaan Gram tanpa diplokokus intraseluler?", o: [
		["Ya", "Terapi klamidia", "green", ["Doksisiklin 2×100 mg 7 hari (pilihan) atau azitromisin 1 g dosis tunggal", "Obati pasangan; abstinensi 7 hari", "Tes HIV & sifilis"]],
		["Tidak/ditemukan diplokokus", "Tatalaksana gonore", "amber", ["Seftriakson + doksisiklin"]],
	] },
	"duh-tubuh-genital": { t: "Duh tubuh vagina (sindromik)", q: "Ada nyeri perut bawah/nyeri goyang serviks (PID) atau risiko IMS tinggi (pasangan bergejala, > 1 pasangan)?", o: [
		["Ya", "Obati servisitis ± PID", "amber", ["Seftriakson 250 mg IM + doksisiklin 2×100 mg 7–14 hari + metronidazol 2×500 mg 7–14 hari (PID)", "Rujuk bila demam tinggi, abses, hamil, atau gagal 72 jam", "Obati pasangan"]],
		["Tidak", "Obati vaginitis", "green", ["Metronidazol 2×500 mg 7 hari (vaginosis/trikomonas)", "+ flukonazol 150 mg bila duh putih bergumpal & gatal", "Trikomonas: obati pasangan"]],
	] },
	"herpes-genital": { t: "Herpes genital", q: "Episode pertama, rekuren, atau hamil?", o: [
		["Episode pertama", "Antivirus 7–10 hari", "green", ["Asiklovir 3×400 mg atau 5×200 mg 7–10 hari / valasiklovir 2×1 g", "Analgesik, rendam duduk; abstinensi sampai lesi sembuh", "Tes HIV & sifilis"]],
		["Rekuren", "Terapi episodik/supresi", "blue", ["Episodik: asiklovir 3×800 mg 2 hari / 3×400 mg 5 hari, mulai saat prodromal", "≥ 6 kali/tahun: supresi asiklovir 2×400 mg"]],
		["Hamil", "Rujuk SpOG", "amber", ["Lesi aktif saat persalinan → seksio sesarea", "Supresi mulai 36 minggu"]],
	] },
	vaginitis: { t: "Vaginitis", q: "Jenis?", o: [
		["Trikomoniasis (duh hijau-kuning berbusa, strawberry cervix)", "Metronidazol", "green", ["Metronidazol 2×500 mg 7 hari (atau 2 g dosis tunggal); obati pasangan", "Hindari alkohol"]],
		["Atrofik (pascamenopause)", "Lubrikan/estrogen lokal", "green", ["Pelembap vagina; estriol krim intravaginal bila tersedia", "Perdarahan pascamenopause → rujuk (singkirkan keganasan)"]],
		["Pada anak", "Higiene & cari benda asing/kekerasan", "amber", ["Higiene perineum, cebok depan ke belakang", "Duh berbau/berdarah → curiga benda asing, IMS → pertimbangkan kekerasan seksual"]],
	] },
	servisitis: { t: "Servisitis", q: "Ada tanda PID (nyeri goyang serviks, nyeri adneksa) atau hamil?", o: [
		["Tidak", "Terapi gonore + klamidia", "green", ["Seftriakson 250 mg IM + doksisiklin 2×100 mg 7 hari", "Obati pasangan; tes HIV & sifilis; pap smear/IVA sesuai jadwal"]],
		["Ya", "Terapi PID/hamil", "amber", ["PID: tambah metronidazol 14 hari; rujuk bila berat", "Hamil: seftriakson + azitromisin 1 g (hindari doksisiklin)"]],
	] },
	abortus: { t: "Perdarahan kehamilan muda", q: "Ada syok/perdarahan hebat atau tanda infeksi (demam, duh berbau)?", o: [
		["Ya", "Stabilisasi & rujuk", "red", ["2 jalur IV, RL/NaCl cepat; O₂", "Sisa jaringan tampak di ostium → keluarkan dengan forsep cincin", "Abortus septik: ampisilin + gentamisin + metronidazol IV; rujuk"]],
		["Tidak", { q: "Ostium serviks terbuka?", o: [
			["Tertutup, janin hidup", { r: "Abortus iminens", tone: "green", s: ["Tirah baring relatif, hindari hubungan seksual", "Tidak perlu hormon rutin; USG konfirmasi", "Kontrol bila perdarahan bertambah"] }],
			["Terbuka, jaringan masih di dalam", { r: "Abortus insipiens/inkomplit", tone: "amber", s: ["Misoprostol 400–600 mcg oral/sublingual (usia < 13 minggu) atau AVM/kuretase (rujuk)", "Oksitosin bila > 16 minggu", "Analgesik, konseling KB pascakeguguran"] }],
			["Tertutup, jaringan sudah keluar semua", { r: "Abortus komplit", tone: "green", s: ["Observasi perdarahan, Hb", "Besi; konseling & KB"] }],
		] }],
	] },
	"ruptur-perineum": { t: "Robekan perineum", q: "Derajat robekan?", o: [
		["Derajat 1–2", "Penjahitan di FKTP", "green", ["Anestesi lokal lidokain 1%", "Jahit mukosa vagina jelujur, otot perineum terputus, kulit subkutikuler (benang absorbable)", "Periksa colok dubur setelah jahit", "Analgesik, higiene, rendam duduk"]],
		["Derajat 3–4 (sfingter ani/mukosa rektum)", "Rujuk", "red", ["Tekan perdarahan dengan kasa, antibiotik profilaksis", "Rujuk ke SpOG untuk repair sfingter di kamar operasi"]],
	] },
	"infeksi-nifas": { t: "Infeksi nifas", q: "Ada tanda sepsis (demam ≥ 38 °C + nadi > 100, hipotensi, kesadaran turun) atau nyeri perut hebat?", o: [
		["Ya", "Sepsis maternal — rujuk", "red", ["Cairan IV, O₂; ampisilin 2 g IV + gentamisin 5 mg/kg + metronidazol 500 mg IV", "Sisa plasenta → evakuasi di RS"]],
		["Tidak", "Antibiotik oral & sumber infeksi", "amber", ["Endometritis ringan: amoksisilin-klavulanat + metronidazol 7 hari (rujuk bila tidak membaik 48 jam)", "Infeksi luka episiotomi/SC: buka jahitan, drainase, rawat luka", "Lanjutkan menyusui"]],
	] },
	"abses-folikel": { t: "Abses kulit", q: "Fluktuasi (+), ukuran ≥ 2 cm?", o: [
		["Ya", "Insisi & drainase", "green", ["Anestesi lokal, insisi sepanjang garis kulit, evakuasi pus, irigasi", "Antibiotik oral bila selulitis sekitar, demam, DM, atau lokasi wajah: kloksasilin/sefaleksin 5–7 hari", "Ganti balutan harian"]],
		["Tidak — masih indurasi", "Kompres hangat ± antibiotik", "blue", ["Kompres hangat 3–4×/hari", "Antibiotik oral bila meluas", "Abses wajah segitiga berbahaya → jangan dipencet, rujuk bila meluas"]],
	] },
	mastitis: { t: "Mastitis laktasi", q: "Ada massa fluktuatif (abses) atau gejala sistemik berat?", o: [
		["Tidak", "Lanjutkan menyusui + antibiotik bila perlu", "green", ["Kosongkan payudara: susui dari sisi sakit, perah bila perlu", "Kompres dingin setelah menyusu, analgesik (ibuprofen/parasetamol)", "Gejala > 24 jam atau berat: kloksasilin/dikloksasilin 4×500 mg 10–14 hari (alergi: eritromisin)", "Perbaiki pelekatan"]],
		["Ya — abses", "Aspirasi/insisi", "amber", ["Aspirasi jarum berulang atau insisi & drainase (rujuk bila perlu)", "Tetap menyusui dari sisi sehat; sisi sakit diperah"]],
	] },
	"bendungan-asi": { t: "Bendungan ASI", q: "Demam > 38,5 °C, area merah keras unilateral > 24 jam?", o: [
		["Tidak — bendungan", "Pengosongan payudara", "green", ["Susui lebih sering (8–12×/hari), pelekatan benar", "Pijat lembut & perah sedikit sebelum menyusu bila areola keras", "Kompres dingin di antara menyusui; daun kubis dingin boleh", "Parasetamol/ibuprofen"]],
		["Ya", "Tatalaksana mastitis", "amber", ["Lihat alur mastitis"]],
	] },
	puting: { t: "Puting lecet/tenggelam", q: "Ada tanda infeksi (pus, kemerahan meluas) atau kandida (nyeri menusuk, puting mengkilap, bayi sariawan)?", o: [
		["Tidak", "Perbaiki pelekatan", "green", ["Evaluasi posisi & pelekatan; mulai dari sisi yang tidak lecet", "Oles ASI terakhir pada puting, biarkan kering", "Puting tenggelam: tarik dengan spuit terbalik/nipple puller sebelum menyusu", "Lepas isapan dengan jari kelingking"]],
		["Ya", "Obati infeksi", "amber", ["Kandida: mikonazol krim puting + nistatin oral untuk bayi", "Bakteri: antibiotik topikal; meluas → mastitis"]],
	] },
	dm1: { t: "DM tipe 1 (pemeliharaan & rujuk balik)", q: "Ada KAD (muntah, napas Kussmaul, dehidrasi, ketonuria, GD > 250) atau hipoglikemia berat?", o: [
		["Ya", "Gawat darurat", "red", ["KAD: NaCl 0,9% 10–20 mL/kg jam pertama, rujuk segera (insulin IV drip)", "Hipoglikemia: dekstrosa IV/glukagon"]],
		["Tidak", "Lanjutkan insulin basal-bolus", "green", ["Jangan pernah hentikan insulin basal, termasuk saat sakit (sick day rules)", "Pantau GD mandiri 4×/hari; target HbA1c < 7%", "Edukasi hitung karbohidrat & tanda hipoglikemia", "Skrining komplikasi tahunan (mata, ginjal, kaki, tiroid)"]],
	] },
	goiter: { t: "Goiter", q: "Ada nodul keras/cepat membesar, suara serak, sulit menelan/sesak, atau KGB leher?", o: [
		["Ya", "Rujuk (curiga keganasan/kompresi)", "red", ["USG & BAJAH di RS", "Stridor → rujuk segera"]],
		["Tidak", { q: "Status fungsi tiroid (TSH/FT4 atau klinis)?", o: [
			["Hipertiroid", { r: "Obati hipertiroid", tone: "amber", s: ["PTU/metimazol + propranolol; rujuk untuk evaluasi"] }],
			["Hipotiroid", { r: "Levotiroksin", tone: "blue", s: ["Mulai 25–50 mcg/hari, titrasi sesuai TSH"] }],
			["Eutiroid/difus", { r: "Observasi", tone: "green", s: ["Garam beryodium; evaluasi ukuran tiap 6–12 bulan", "Daerah endemik GAKY → kapsul yodium sesuai program"] }],
		] }],
	] },
	malnutrisi: { t: "Gizi buruk/gizi kurang anak", q: "Ada komplikasi medis (malas makan/gagal uji nafsu makan, edema derajat 3, infeksi berat, dehidrasi, hipoglikemia, hipotermia) atau usia < 6 bulan?", o: [
		["Ya", "Rawat inap (fase stabilisasi) — rujuk", "red", ["Cegah/atasi hipoglikemia (gula 10%), hipotermia (kanguru/selimut)", "Rehidrasi hati-hati dengan ReSoMal; antibiotik", "F-75 dimulai sedikit-sedikit"]],
		["Tidak — lulus uji nafsu makan", "Rawat jalan (PGBT)", "green", ["RUTF/F-100 sesuai BB; antibiotik oral 5 hari (amoksisilin)", "Vitamin A, asam folat; obat cacing", "Kontrol tiap minggu: target naik BB ≥ 5 g/kg/hari", "Gizi kurang: PMT pemulihan + konseling PMBA"]],
	] },
	"defisiensi-vitamin": { t: "Defisiensi vitamin", q: "Vitamin yang dicurigai?", o: [
		["Vitamin A (rabun senja, bercak Bitot, xeroftalmia)", "Kapsul vitamin A", "amber", ["Hari 1, 2, dan 14: < 6 bl 50.000 IU; 6–11 bl 100.000 IU; ≥ 12 bl 200.000 IU", "Kerusakan kornea → rujuk SpM segera"]],
		["Tiamin/B1 (beri-beri, ensefalopati Wernicke)", "Tiamin segera", "red", ["Tiamin 100 mg IV/IM sebelum glukosa pada pasien alkoholik/malnutrisi", "Beri-beri basah (gagal jantung) → rujuk"]],
		["B12/folat, C, D, niasin", "Suplementasi sesuai defisit", "green", ["B12: sianokobalamin 1.000 mcg IM; folat 1–5 mg/hari", "C: 300–1.000 mg/hari (skorbut); D: 1.000–4.000 IU/hari", "Niasin (pelagra: dermatitis, diare, demensia): nikotinamid 300 mg/hari"]],
	] },
	"defisiensi-mineral": { t: "Defisiensi mineral", q: "Mineral yang dicurigai?", o: [
		["Besi", "Lihat anemia defisiensi besi", "green", ["Sulfas ferosus + cari sumber kehilangan darah"]],
		["Yodium (goiter, kretinisme)", "Garam beryodium/kapsul", "amber", ["Kapsul minyak beryodium di daerah endemik; ibu hamil prioritas", "Bayi dengan hipotiroid kongenital (SHK) → rujuk segera"]],
		["Zinc/kalsium", "Suplementasi", "green", ["Zinc 10–20 mg/hari 10–14 hari (diare, akrodermatitis)", "Kalsium 500–1.000 mg/hari + vitamin D; hipokalsemia simtomatik (tetani) → kalsium glukonas IV, rujuk"]],
	] },
	obesitas: { t: "Obesitas dewasa", q: "IMT ≥ 40, atau ≥ 35 dengan komorbid tidak terkendali, atau curiga penyebab sekunder (Cushing, hipotiroid)?", o: [
		["Ya", "Rujuk", "amber", ["Evaluasi farmakoterapi/bedah bariatrik oleh spesialis"]],
		["Tidak", "Intervensi gaya hidup terstruktur", "green", ["Target turun 5–10% BB dalam 6 bulan (0,5–1 kg/minggu)", "Defisit 500–750 kkal/hari; piring makan 'Isi Piringku'", "Aktivitas 150–300 menit/minggu + latihan beban 2×/minggu", "Skrining DM, hipertensi, dislipidemia, OSA, NAFLD; kontrol bulanan"]],
	] },
	"sindrom-metabolik": { t: "Sindrom metabolik", q: "Sudah ada DM, PJK/stroke, atau LDL ≥ 190?", o: [
		["Ya", "Tatalaksana penyakit dasar", "amber", ["Kelola sesuai DM/PJK; statin; target TD < 130/80"]],
		["Tidak", "Gaya hidup + koreksi tiap komponen", "green", ["Turunkan BB 7–10%, olahraga 150 menit/minggu, berhenti merokok", "Obati komponen yang melewati ambang: hipertensi, dislipidemia, prediabetes (metformin bila risiko tinggi)", "Hitung risiko kardiovaskular; skrining NAFLD & OSA", "Evaluasi tiap 3–6 bulan"]],
	] },
	stunting: { t: "Stunting (TB/U < −2 SD)", q: "Ada red flag (gizi buruk/BB/TB < −3 SD, dismorfik, kelainan bawaan, curiga endokrin, TB, infeksi kronik)?", o: [
		["Ya", "Rujuk SpA", "amber", ["Cari penyebab: penyakit kronik, endokrin (hipotiroid, defisiensi GH), sindrom genetik"]],
		["Tidak", "Intervensi gizi & lingkungan", "green", ["Konseling PMBA: ASI + MP-ASI kaya protein hewani (telur, ikan, daging) tiap hari", "Pantau BB/PB tiap bulan di Posyandu; obati infeksi berulang, obat cacing", "Imunisasi lengkap, sanitasi & air bersih", "Usia < 2 th adalah jendela emas koreksi"]],
	] },
	les: { t: "LES (rujuk balik)", q: "Ada flare berat (nefritis lupus, sitopenia berat, neuropsikiatri, serositis berat)?", o: [
		["Ya", "Rujuk segera", "red", ["Kortikosteroid dosis tinggi di RS"]],
		["Tidak — stabil", "Lanjutkan terapi rujuk balik", "green", ["Hidroksiklorokuin 200–400 mg/hari (periksa mata tahunan)", "Steroid dosis efektif terendah; kalsium-vitamin D", "Tabir surya, hindari paparan matahari", "Pantau urinalisis, darah lengkap, TD tiap kontrol; KB terencana"]],
	] },
	"artritis-reumatoid": { t: "Artritis reumatoid", q: "Diagnosis baru atau aktivitas tinggi meski terapi?", o: [
		["Ya", "Rujuk SpPD-KR (window of opportunity)", "amber", ["OAINS + steroid dosis rendah sementara", "DMARD (metotreksat) dimulai sedini mungkin oleh spesialis"]],
		["Tidak — rujuk balik stabil", "Lanjutkan DMARD", "green", ["Metotreksat 7,5–25 mg 1×/minggu + asam folat 5 mg/minggu (hari lain)", "Pantau darah lengkap, SGPT, kreatinin tiap 1–3 bulan", "Latihan sendi & proteksi sendi; skrining TB sebelum biologik"]],
	] },
	"ulkus-tungkai": { t: "Ulkus tungkai", q: "Pulsasi dorsalis pedis/tibialis posterior teraba dan ABI ≥ 0,8?", o: [
		["Ya — vena/neuropatik", "Rawat luka + kompresi", "green", ["Ulkus vena: kompresi elastis (setelah PAD disingkirkan), elevasi tungkai", "Ulkus diabetik: off-loading, kontrol GD, debridemen jaringan nekrotik", "Lembapkan luka, ganti balutan sesuai eksudat", "Antibiotik bila tanda infeksi"]],
		["Tidak — iskemik", "Rujuk vaskular", "red", ["Jangan pasang kompresi", "Nyeri istirahat/gangren → rujuk segera"]],
	] },
	lipoma: { t: "Lipoma", q: "Ukuran > 5 cm, cepat membesar, keras/terfiksir, nyeri, atau di bawah fasia?", o: [
		["Tidak", "Observasi/eksisi elektif", "green", ["Edukasi jinak; eksisi bila mengganggu kosmetik/fungsi (bedah minor)", "Kirim jaringan ke PA bila dieksisi"]],
		["Ya", "Curiga liposarkoma — rujuk", "red", ["USG/MRI & biopsi oleh SpB/SpOT onkologi"]],
	] },
};
