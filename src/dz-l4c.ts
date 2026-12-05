/**
 * MedPro 3.5 — Alur tata laksana ringkas penyakit tingkat 4 (bagian C: kulit, THT, mata, saraf, obstetri, forensik).
 * Ditulis ulang dengan bahasa sendiri dari PPK FKTP (KMK 1186/2022), PPK PERDOSKI, Buku KIA, APN, PNPK.
 */
import type { A4T } from "./dz-plus";

export const A4_C: Record<string, A4T> = {
	"herpes-simpleks": { t: "Herpes simpleks (labialis/gingivostomatitis)", q: "Ada eksema herpetikum, lesi dekat mata, neonatus, atau imunokompromais?", o: [
		["Tidak", "Simtomatik ± antivirus", "green", ["Herpes labialis: asiklovir krim 5×/hari atau oral 5×400 mg 5 hari bila dini", "Gingivostomatitis anak: asiklovir 5×15 mg/kg 7 hari bila ≤ 72–96 jam, cairan & analgesik", "Hindari kontak dengan bayi/penderita eksim"]],
		["Ya", "Rujuk", "red", ["Mulai asiklovir oral/IV; lesi mata → SpM"]],
	] },
	ektima: { t: "Ektima", q: "Lesi multipel luas, demam, atau DM/imunokompromais?", o: [
		["Tidak", "Rawat luka + antibiotik", "green", ["Lepaskan krusta dengan kompres NaCl, salep mupirosin/asam fusidat", "Antibiotik oral (kloksasilin/sefaleksin) 7–10 hari karena lesi lebih dalam dari impetigo", "Atasi faktor predisposisi: gigitan serangga, skabies, higiene"]],
		["Ya", "Pertimbangkan rawat/rujuk", "amber", ["Antibiotik parenteral; ektima gangrenosum (Pseudomonas) pada imunokompromais → rujuk"]],
	] },
	furunkel: { t: "Folikulitis, furunkel & karbunkel", q: "Karbunkel, lesi di wajah segitiga berbahaya, demam, atau berulang?", o: [
		["Tidak", "Lokal", "green", ["Folikulitis: antiseptik/antibiotik topikal", "Furunkel: kompres hangat; insisi bila fluktuatif", "Jangan dipencet; higiene, jangan berbagi pisau cukur/handuk"]],
		["Ya", "Antibiotik oral ± drainase", "amber", ["Kloksasilin/sefaleksin 7–10 hari; karbunkel → insisi & drainase", "Berulang: cek GD, dekolonisasi (mupirosin nasal)", "Wajah meluas/demam → rujuk (risiko trombosis sinus kavernosus)"]],
	] },
	paronikia: { t: "Paronikia", q: "Akut dengan abses/fluktuasi?", o: [
		["Ya", "Drainase", "green", ["Blok digital, angkat lipatan kuku dengan bilah/elevator untuk drainase", "Rendam air hangat 3–4×/hari", "Antibiotik oral bila selulitis (kloksasilin/sefaleksin)"]],
		["Tidak — kronik (> 6 minggu, tanpa pus)", "Hindari basah & iritan", "blue", ["Sarung tangan saat basah, jaga kering", "Steroid topikal ± antijamur (kandida)", "Tidak membaik → rujuk"]],
	] },
	kusta: { t: "Kusta (MDT WHO)", q: "Klasifikasi (bercak & saraf)?", o: [
		["PB: 1–5 bercak, ≤ 1 saraf menebal, BTA (−)", "MDT-PB 6 bulan", "green", ["Dewasa: rifampisin 600 mg + dapson 100 mg + klofazimin 300 mg sebulan sekali diawasi; dapson 100 mg + klofazimin 50 mg tiap hari", "6 blister dalam 9 bulan (regimen MDT seragam WHO)", "Periksa fungsi saraf (VMT) tiap bulan"]],
		["MB: > 5 bercak, > 1 saraf, atau BTA (+)", "MDT-MB 12 bulan", "amber", ["Regimen sama, 12 blister dalam 18 bulan", "Kemoprofilaksis kontak: rifampisin dosis tunggal (SDR-PEP)"]],
		["Reaksi (bercak meradang, nyeri saraf, nodul nyeri/ENL)", "Atasi reaksi", "red", ["Prednison 40 mg/hari diturunkan bertahap 12 minggu (reaksi tipe 1/neuritis)", "MDT tetap dilanjutkan", "ENL berat/mata → rujuk"]],
	] },
	"kandidosis-kutis": { t: "Kandidosis kutis", q: "Luas, mengenai kuku/mukosa berulang, atau imunokompromais?", o: [
		["Tidak", "Antijamur topikal", "green", ["Mikonazol/klotrimazol/nistatin krim 2×/hari 2–4 minggu", "Jaga lipatan kulit kering (bedak/kasa), turunkan BB", "Ruam popok kandida: ganti popok sering + krim antijamur"]],
		["Ya", "Antijamur oral", "amber", ["Flukonazol 50–150 mg/hari 2–4 minggu", "Cek GD & HIV bila berulang"]],
	] },
	"ingrowing-toenail": { t: "Kuku tumbuh ke dalam", q: "Stadium?", o: [
		["Ringan (nyeri, merah, tanpa pus/granulasi)", "Konservatif", "green", ["Rendam air hangat, selipkan kapas/benang gigi di bawah tepi kuku", "Potong kuku lurus, jangan terlalu pendek; sepatu longgar"]],
		["Sedang–berat (pus, granulasi, berulang)", "Ekstraksi parsial", "amber", ["Blok digital, ekstraksi kuku parsial ± matriksektomi (fenol/bedah)", "Antibiotik bila selulitis", "DM/PAD → hati-hati, rujuk bila iskemik"]],
	] },
	pedikulosis: { t: "Pedikulosis", q: "Kapitis (kepala) atau pubis?", o: [
		["Kapitis", "Pedikulisid", "green", ["Permetrin 1% (krim bilas/sampo) 10 menit, ulangi hari ke-7–10", "Sisir serit tiap 2–3 hari selama 2 minggu", "Periksa & obati anggota keluarga; cuci sarung bantal, sisir"]],
		["Pubis", "IMS — obati & skrining", "amber", ["Permetrin 1–5% area pubis dan rambut tubuh, ulangi 7–10 hari", "Alis/bulu mata: vaselin tebal 2×/hari 10 hari", "Obati pasangan; skrining HIV/sifilis/IMS lain"]],
	] },
	"gigitan-serangga": { t: "Reaksi gigitan serangga", q: "Ada reaksi sistemik (urtikaria luas, sesak, hipotensi) atau sengatan multipel/lebah di jalan napas?", o: [
		["Ya", { r: "Anafilaksis", tone: "red", s: ["Adrenalin IM 0,01 mg/kg; O₂; cairan", "Cabut sengat lebah dengan dikerok (jangan dijepit)", "Rujuk/observasi"] }],
		["Tidak — lokal", "Simtomatik", "green", ["Kompres dingin, losion kalamin/kortikosteroid topikal potensi sedang", "Antihistamin oral bila gatal", "Infeksi sekunder → antibiotik", "Paederus (dermatitis tomcat): cuci segera dengan sabun, kompres, steroid topikal"]],
	] },
	clm: { t: "Cutaneous larva migrans", q: "Lesi sedikit (≤ 3 terowongan)?", o: [
		["Ya", "Topikal atau oral dosis tunggal", "green", ["Albendazol 400 mg/hari 3 hari (pilihan) atau ivermektin 200 mcg/kg dosis tunggal", "Tiabendazol 10–15% topikal bila tersedia", "Pakai alas kaki, hindari pasir terpapar tinja anjing/kucing"]],
		["Tidak — luas", "Terapi oral", "amber", ["Albendazol 400 mg 3–7 hari; antihistamin untuk gatal"]],
	] },
	filariasis: { t: "Filariasis limfatik", q: "Fase akut (limfangitis/adenolimfangitis) atau kronik (limfedema)?", o: [
		["Akut", "Istirahat + antibiotik bila infeksi sekunder", "amber", ["Tungkai ditinggikan, kompres, analgesik", "Antibiotik bila ada portal infeksi bakteri", "DEC 6 mg/kg/hari 12 hari setelah fase akut (bila tidak ada kontraindikasi)"]],
		["Kronik", "Perawatan limfedema", "green", ["Cuci kaki dengan sabun & air tiap hari, keringkan sela jari", "Elevasi, latihan tungkai, alas kaki", "Ikut POPM filariasis (DEC + albendazol ± ivermektin) tahunan", "Hidrokel → rujuk bedah"]],
	] },
	"dermatitis-numularis": { t: "Dermatitis numularis", q: "Ada infeksi sekunder (krusta kuning, pus) atau lesi sangat luas?", o: [
		["Tidak", "Steroid topikal + emolien", "green", ["Kortikosteroid potensi sedang–kuat (mometason/betametason) 2×/hari 2–3 minggu, lalu turunkan", "Emolien rutin, sabun lembut, hindari mandi air panas", "Antihistamin sedatif malam bila gatal mengganggu tidur"]],
		["Ya", "Atasi infeksi/rujuk", "amber", ["Antibiotik topikal/oral (stafilokokus)", "Luas/tidak membaik → rujuk SpKK"]],
	] },
	"dermatitis-venenata": { t: "Dermatitis venenata/iritan (tomcat dll.)", q: "Lesi luas, di mata/genital, atau bula besar?", o: [
		["Tidak", "Cuci & steroid topikal", "green", ["Cuci area dengan sabun & air mengalir segera", "Kompres NaCl/air dingin bila basah", "Steroid topikal potensi sedang + antihistamin", "Edukasi: jangan menepuk serangga di kulit, pakai kelambu"]],
		["Ya", "Rujuk/steroid sistemik singkat", "amber", ["Mata → bilas & rujuk SpM", "Prednison singkat bila luas"]],
	] },
	"pitiriasis-alba": { t: "Pitiriasis alba", q: "Bercak hipopigmentasi berskuama halus, batas tidak tegas, tanpa anestesi?", o: [
		["Ya", "Edukasi & emolien", "green", ["Emolien teratur, tabir surya", "Steroid topikal ringan (hidrokortison 1%) singkat bila meradang", "Pulih perlahan (berbulan-bulan); terkait atopi"]],
		["Tidak/ada anestesi", "Singkirkan kusta & tinea", "amber", ["Uji sensibilitas; KOH untuk pitiriasis versikolor"]],
	] },
	"dermatitis-seboroik": { t: "Dermatitis seboroik", q: "Bayi (cradle cap) atau dewasa?", o: [
		["Bayi", "Konservatif", "green", ["Oles minyak zaitun/kelapa sebelum mandi, sikat lembut", "Sampo bayi; ketokonazol 2% krim bila meradang", "Biasanya sembuh sendiri usia 6–12 bulan"]],
		["Dewasa", "Antijamur ± steroid ringan", "green", ["Sampo ketokonazol 2%/selenium sulfida 2–3×/minggu, diamkan 5 menit", "Wajah: ketokonazol krim ± hidrokortison 1% singkat", "Berat/luas mendadak → pertimbangkan HIV, Parkinson"]],
	] },
	"pitiriasis-rosea": { t: "Pitiriasis rosea", q: "Hamil, lesi atipik, atau curiga sifilis sekunder (telapak tangan/kaki terkena, faktor risiko IMS)?", o: [
		["Tidak", "Edukasi — sembuh sendiri", "green", ["Sembuh 6–8 minggu; tidak menular secara bermakna", "Antihistamin & steroid topikal ringan untuk gatal", "Asiklovir dapat mempercepat bila dini & berat"]],
		["Ya", "Pemeriksaan tambahan", "amber", ["Tes sifilis (RPR/TPHA)", "Hamil trimester awal: konsultasikan (risiko keguguran)"]],
	] },
	miliaria: { t: "Miliaria", q: "Ada pustul/nodul (periporitis/abses multipel) atau demam?", o: [
		["Tidak", "Dinginkan kulit", "green", ["Lingkungan sejuk, pakaian tipis menyerap keringat, mandi teratur", "Bedak/losion kalamin; hindari salep tebal", "Bayi: jangan dibedong berlebihan"]],
		["Ya", "Antibiotik", "amber", ["Periporitis stafilogenes: kompres, antibiotik topikal/oral, insisi abses"]],
	] },
	dishidrosis: { t: "Dishidrosis", q: "Ada infeksi sekunder, mengenai sebagian besar telapak, atau tinea pedis/id reaction?", o: [
		["Tidak", "Steroid topikal kuat", "green", ["Kortikosteroid potensi kuat (klobetasol/betametason) 2×/hari 2 minggu", "Kompres basah bila vesikel banyak", "Emolien, hindari sabun keras & kontak air berlebihan; tangani stres"]],
		["Ya", "Atasi penyebab", "amber", ["Infeksi → antibiotik; tinea pedis → antijamur", "Berulang/berat → rujuk SpKK (patch test)"]],
	] },
	klavus: { t: "Klavus & kalus", q: "Pasien DM, PAD, atau neuropati?", o: [
		["Tidak", "Keratolitik & perbaiki tekanan", "green", ["Rendam air hangat lalu kikis dengan batu apung", "Asam salisilat 10–40% plester/salep", "Sepatu longgar, bantalan pelindung; koreksi deformitas"]],
		["Ya", "Hati-hati — rujuk perawatan kaki", "amber", ["Hindari keratolitik kuat & pemotongan sendiri (risiko ulkus)", "Debridemen oleh tenaga terlatih; edukasi kaki diabetik"]],
	] },
	vulnus: { t: "Luka robek/tusuk", q: "Ada perdarahan arteri tak terkendali, cedera tendon/saraf/sendi, atau luka tembus rongga?", o: [
		["Ya", "Hentikan perdarahan & rujuk", "red", ["Tekan langsung, elevasi; torniket bila perdarahan ekstremitas masif", "Tutup luka steril; luka tembus dada → kasa 3 sisi; organ keluar → tutup basah", "Rujuk bedah"]],
		["Tidak", "Tata laksana luka", "green", ["Irigasi NaCl berlimpah, eksplorasi, debridemen", "Jahit primer bila < 6–8 jam (wajah hingga 24 jam) dan bersih", "Profilaksis tetanus sesuai status imunisasi (TT/Td ± ATS/HTIG)", "Luka tusuk kotor/gigitan → jangan dijahit rapat; antibiotik", "Gigitan hewan penular rabies → cuci 15 menit + VAR ± SAR"]],
	] },
	"luka-bakar-ringan": { t: "Luka bakar", q: "Luas & lokasi: ≥ 10% LPTT (anak ≥ 5–10%), derajat 3, wajah/tangan/kaki/genital/sendi besar, inhalasi, listrik/kimia?", o: [
		["Ya", "Luka bakar berat — rujuk", "red", ["Hentikan proses bakar, dinginkan air mengalir 20 menit", "O₂; curiga inhalasi → amankan jalan napas", "Cairan RL (Parkland 2–4 mL × kgBB × %LPTT dalam 24 jam, setengah dalam 8 jam pertama)", "Tutup kasa bersih kering, cegah hipotermia, analgesik IV"]],
		["Tidak", "Rawat jalan", "green", ["Dinginkan air mengalir 20 menit (≤ 3 jam pasca kejadian)", "Bersihkan, bula besar/pecah didebridemen; bula kecil biarkan", "Tutup dengan tulle/salep (SSD, kecuali wajah & hamil/neonatus)", "Analgesik, profilaksis tetanus; ganti balutan 2–3 hari"]],
	] },
	"forensik-luka": { t: "Pemeriksaan korban luka (VeR)", q: "Kondisi korban mengancam nyawa?", o: [
		["Ya", "Pertolongan medis dahulu", "red", ["Stabilisasi & rujuk; dokumentasi luka tetap dilakukan sejauh mungkin", "Simpan barang bukti (pakaian) dalam kantong kertas"]],
		["Tidak", "Dokumentasi forensik", "blue", ["Periksa atas permintaan tertulis penyidik (SPV) untuk visum", "Deskripsikan setiap luka: regio, koordinat, jenis, bentuk, ukuran, tepi, dasar, sekitar, jembatan jaringan", "Foto dengan skala; simpulkan jenis kekerasan & derajat luka (ringan/sedang/berat — KUHP)", "Rahasia medis tetap dijaga; VeR diserahkan ke penyidik"]],
	] },
	"pemeriksaan-jenazah": { t: "Pemeriksaan jenazah", q: "Ada permintaan tertulis penyidik (SPV jenazah)?", o: [
		["Ya", "Pemeriksaan luar (± dalam bila diminta & disetujui)", "blue", ["Identifikasi: label, pakaian, ciri fisik, gigi, sidik jari", "Tanda kematian: lebam, kaku, penurunan suhu, pembusukan → perkiraan waktu kematian", "Deskripsi luka & tanda kekerasan; foto", "Otopsi dalam di RS dengan dokter forensik bila diminta"]],
		["Tidak", "Sertifikat kematian bila wajar", "green", ["Kematian wajar dengan riwayat penyakit jelas → isi surat keterangan kematian", "Curiga tidak wajar (trauma, keracunan, mendadak tanpa penyebab) → lapor polisi, jangan terbitkan surat wajar"]],
	] },
	"diagnosis-kematian": { t: "Menentukan kematian", q: "Henti napas & henti jantung (tanpa nadi karotis, bunyi jantung, napas) menetap setelah RJP adekuat?", o: [
		["Ya", "Nyatakan meninggal", "blue", ["Konfirmasi: pupil midriasis tetap tanpa refleks cahaya, refleks kornea (−), EKG asistol bila tersedia", "Catat waktu kematian; komunikasikan ke keluarga dengan empati", "Isi sertifikat kematian (ICD-10: penyebab langsung → antara → dasar)"]],
		["Belum pasti", "Lanjutkan resusitasi/observasi", "amber", ["Hipotermia, intoksikasi, tenggelam → resusitasi lebih lama", "Mati batang otak ditegakkan tim di RS"]],
	] },
	"otitis-eksterna": { t: "Otitis eksterna", q: "DM/lansia dengan nyeri hebat, jaringan granulasi di dasar liang, atau paresis saraf fasialis (otitis eksterna maligna)?", o: [
		["Tidak", "Toilet telinga + tetes", "green", ["Bersihkan liang telinga (suction/kapas)", "Tetes ofloksasin 0,3% 2×5 tetes 7 hari (aman bila MT perforasi) atau antibiotik-steroid", "Edema berat: pasang tampon (wick) dengan tetes obat", "Furunkel: kompres hangat, analgesik, antibiotik oral; insisi bila abses", "Otomikosis: bersihkan + tetes/krim antijamur"]],
		["Ya", "Rujuk segera", "red", ["Siprofloksasin oral/IV, kontrol GD; rujuk SpTHT"]],
	] },
	serumen: { t: "Serumen prop", q: "Ada riwayat perforasi membran timpani, operasi telinga, atau OMSK?", o: [
		["Tidak", "Pelunak + irigasi/ekstraksi", "green", ["Tetes karbogliserin/minyak/NaCl 3–5 hari", "Irigasi air hangat suhu tubuh ke dinding posterosuperior, atau ekstraksi dengan pengait/suction", "Periksa ulang MT setelah bersih; edukasi jangan pakai cotton bud"]],
		["Ya", "Hindari irigasi", "amber", ["Ekstraksi kering dengan pengait/suction di bawah visualisasi; rujuk bila sulit"]],
	] },
	"furunkel-hidung": { t: "Furunkel hidung (vestibulitis)", q: "Ada selulitis wajah meluas, bengkak kelopak mata, nyeri kepala hebat, atau demam tinggi?", o: [
		["Tidak", "Antibiotik & kompres", "green", ["Salep mupirosin/asam fusidat + antibiotik oral (kloksasilin/sefaleksin) 7 hari", "Kompres hangat; jangan dipencet (segitiga berbahaya)", "Insisi hanya bila abses jelas, oleh tenaga terlatih"]],
		["Ya", "Curiga trombosis sinus kavernosus — rujuk", "red", ["Antibiotik IV, rujuk segera"]],
	] },
	epistaksis: { t: "Epistaksis", q: "Hemodinamik stabil & sumber anterior (pleksus Kiesselbach)?", o: [
		["Ya", { r: "Kontrol perdarahan anterior", tone: "green", s: ["Duduk condong ke depan, tekan cuping hidung 10–15 menit tanpa dilepas", "Tampon kapas + vasokonstriktor (oksimetazolin/adrenalin 1:10.000) + lidokain", "Sumber terlihat → kaustik AgNO₃ (satu sisi septum)", "Masih berdarah → tampon anterior 1–2 hari + antibiotik", "Cek TD, riwayat antikoagulan/kelainan darah"] }],
		["Tidak — syok/berdarah terus/posterior", { r: "Stabilisasi & rujuk", tone: "red", s: ["Jalan napas, akses IV, cairan; cek Hb", "Tampon posterior (kateter Foley) bila terlatih", "Rujuk SpTHT"] }],
	] },
	"rinitis-akut": { t: "Rinitis akut (common cold)", q: "Gejala > 10 hari, memburuk setelah membaik (double worsening), atau demam tinggi + nyeri wajah?", o: [
		["Tidak", "Simtomatik", "green", ["Istirahat, cairan, cuci hidung NaCl", "Parasetamol; dekongestan topikal ≤ 3–5 hari (dewasa)", "Antibiotik tidak bermanfaat", "Anak < 6 th: hindari obat batuk-pilek kombinasi"]],
		["Ya", "Curiga rinosinusitis bakteri", "amber", ["Lihat alur rinosinusitis akut"]],
	] },
	"rinitis-vasomotor": { t: "Rinitis vasomotor/nonalergi", q: "Ada riwayat pemakaian dekongestan topikal berkepanjangan (rinitis medikamentosa)?", o: [
		["Ya", "Hentikan dekongestan", "amber", ["Stop dekongestan topikal; steroid nasal 2–4 minggu menggantikan", "Edukasi rebound"]],
		["Tidak", "Hindari pencetus + semprot hidung", "green", ["Hindari pencetus (asap, bau, suhu, AC)", "Dominan sumbatan → steroid nasal; dominan berair → ipratropium nasal", "Cuci hidung NaCl; olahraga teratur", "Gagal 2–3 bulan → rujuk SpTHT"]],
	] },
	"rinosinusitis-akut": { t: "Rinosinusitis akut", q: "Ada tanda komplikasi (bengkak/merah periorbita, gangguan visus/gerak mata, nyeri kepala hebat, kaku kuduk, penurunan kesadaran)?", o: [
		["Ya", "Rujuk segera", "red", ["Antibiotik IV; CT; SpTHT/SpM/bedah saraf"]],
		["Tidak", { q: "Gejala ≥ 10 hari, double worsening, atau berat (demam ≥ 39 °C + sekret purulen ≥ 3 hari)?", o: [
			["Ya — bakteri", { r: "Antibiotik", tone: "amber", s: ["Amoksisilin 3×500 mg (atau 2×875 mg) 5–7 hari; berat/risiko → amoksisilin-klavulanat", "Steroid nasal + cuci NaCl", "Kontrol 3–5 hari"] }],
			["Tidak — viral", { r: "Simtomatik", tone: "green", s: ["Cuci hidung NaCl, steroid nasal, analgesik", "Dekongestan singkat"] }],
		] }],
	] },
	"benda-asing-hidung": { t: "Benda asing hidung", q: "Benda berupa baterai kancing atau magnet berpasangan, atau sudah lama dengan infeksi/perdarahan?", o: [
		["Ya", "Ekstraksi segera (rujuk bila tidak bisa)", "red", ["Baterai → nekrosis septum dalam jam; jangan tetes cairan", "Rujuk SpTHT segera bila tidak dapat dikeluarkan"]],
		["Tidak", "Ekstraksi di FKTP", "green", ["Coba 'parent's kiss': tutup lubang hidung sehat, tiup mulut anak dengan cepat", "Dekongestan topikal, posisi anak difiksasi, ekstraksi dengan pengait/forsep aligator", "Benda bulat → pengait di belakang benda (jangan forsep, bisa terdorong)", "Periksa kedua lubang hidung & telinga"]],
	] },
	"neuropati-diabetik": { t: "Neuropati diabetik", q: "Ada ulkus, infeksi, deformitas Charcot, atau iskemik (pulsasi tidak teraba)?", o: [
		["Ya", "Rujuk/kaki diabetik", "red", ["Off-loading, debridemen, antibiotik bila infeksi; rujuk"]],
		["Tidak", "Kontrol GD + nyeri neuropatik + perawatan kaki", "green", ["Optimalkan GD, TD, lipid; berhenti merokok", "Nyeri: amitriptilin 10–25 mg malam, gabapentin 300–900 mg/hari, atau pregabalin 75–300 mg/hari", "Periksa kaki tiap kunjungan (monofilamen 10 g); edukasi alas kaki & cek kaki tiap hari", "Cek B12 bila memakai metformin lama"]],
	] },
	"tremor-esensial": { t: "Tremor esensial", q: "Tremor istirahat, rigiditas, bradikinesia, atau onset mendadak/unilateral (bukan tremor esensial)?", o: [
		["Tidak", "Terapi bila mengganggu", "green", ["Propranolol 2–3×10–40 mg (hindari asma, bradikardia) atau primidon 25–250 mg malam", "Kurangi kafein, cukup tidur; alkohol mengurangi tapi jangan dianjurkan", "Cek TSH, obat pemicu (salbutamol, valproat, lithium)"]],
		["Ya", "Cari penyebab lain/rujuk", "amber", ["Curiga Parkinson, tiroid, obat; rujuk neurologi"]],
	] },
	tinitus: { t: "Tinitus", q: "Unilateral, berdenyut (pulsatile), disertai tuli mendadak/vertigo/defisit neurologis?", o: [
		["Ya", "Rujuk", "amber", ["Tuli mendadak → rujuk ≤ 72 jam (steroid)", "Pulsatile/unilateral → evaluasi vaskular/schwannoma vestibular"]],
		["Tidak", "Edukasi & atasi penyebab", "green", ["Bersihkan serumen, obati otitis; hentikan obat ototoksik bila mungkin", "Sound therapy (suara latar), perbaiki tidur, kelola cemas", "Hindari bising; alat pelindung telinga", "Audiometri bila ada penurunan pendengaran"]],
	] },
	"sinkop-vasovagal": { t: "Sinkop", q: "Ada tanda risiko tinggi (saat aktivitas/berbaring, nyeri dada, berdebar sebelumnya, riwayat penyakit jantung, EKG abnormal, riwayat keluarga mati mendadak)?", o: [
		["Ya", "Curiga sinkop kardiak — rujuk", "red", ["EKG 12 sadapan; monitor; rujuk SpJP"]],
		["Tidak — pencetus khas (berdiri lama, panas, nyeri, takut) + prodromal", "Sinkop refleks", "green", ["Edukasi kenali prodromal: segera duduk/berbaring", "Counter-pressure maneuver (silangkan kaki, kepal tangan)", "Minum 2–3 L/hari, cukup garam bila tanpa hipertensi", "EKG dasar tetap dianjurkan"]],
	] },
	"hipotensi-ortostatik": { t: "Hipotensi ortostatik", q: "Ada perdarahan/dehidrasi akut atau sinkop berulang dengan cedera?", o: [
		["Ya", "Koreksi volume/rujuk", "amber", ["Rehidrasi; cari perdarahan saluran cerna (melena)"]],
		["Tidak", "Tinjau obat & non-farmakologi", "green", ["Turunkan/hentikan obat pemicu (diuretik, alfa-bloker, nitrat, antidepresan trisiklik)", "Bangun bertahap (duduk 1–2 menit sebelum berdiri), stoking kompresi", "Cairan 2–2,5 L/hari, kepala tempat tidur ditinggikan 10–20°", "Cari neuropati otonom (DM, Parkinson)"]],
	] },
	"kehamilan-normal": { t: "ANC terpadu (Buku KIA)", q: "Ada faktor risiko/tanda bahaya (perdarahan, ketuban pecah, kejang, TD ≥ 140/90, demam, gerak janin berkurang, Hb < 8)?", o: [
		["Ya", "Tatalaksana sesuai masalah & rujuk", "red", ["Preeklamsia berat: MgSO₄ dosis awal, antihipertensi, rujuk", "Perdarahan: jangan periksa dalam bila curiga plasenta previa; IV & rujuk"]],
		["Tidak", "ANC rutin (min. 6×, 2× oleh dokter + USG)", "green", ["10T: timbang & TB, TD, LiLA, TFU, presentasi & DJJ, imunisasi Td, tablet Fe ≥ 90, tes lab (Hb, golongan darah, HIV, sifilis, HBsAg, protein urin, GD), tatalaksana kasus, temu wicara", "Kunjungan: 1× trimester 1, 2× trimester 2, 3× trimester 3", "Skrining preeklamsia trimester 1 → aspirin 80 mg bila risiko tinggi", "P4K & rencana KB pascasalin"]],
	] },
	"emesis-gravidarum": { t: "Mual muntah kehamilan", q: "Dehidrasi, ketonuria, BB turun > 5%, atau tidak bisa minum (hiperemesis)?", o: [
		["Tidak", "Diet & antiemetik ringan", "green", ["Makan porsi kecil sering, makanan kering pagi hari, hindari bau pencetus", "Jahe; vitamin B6 (piridoksin) 3×10–25 mg", "Bila perlu: doksilamin + B6, atau metoklopramid/dimenhidrinat"]],
		["Ya — hiperemesis", "Rehidrasi & rawat", "amber", ["Infus RL/NaCl + tiamin 100 mg sebelum dekstrosa", "Antiemetik IV (metoklopramid/ondansetron)", "Rujuk bila tidak membaik, ikterik, atau gangguan elektrolit berat"]],
	] },
	"kecacingan-hamil": { t: "Kecacingan pada kehamilan", q: "Usia kehamilan trimester 1?", o: [
		["Ya", "Tunda obat cacing", "blue", ["Higiene & tablet Fe; obati setelah trimester 1 (kecuali sangat berat)"]],
		["Tidak (trimester 2–3)", "Obat cacing dosis tunggal", "green", ["Albendazol 400 mg dosis tunggal atau mebendazol 500 mg (WHO: aman trimester 2–3)", "Pirantel pamoat untuk oksiuriasis", "Lanjutkan Fe; pantau Hb"]],
	] },
	"ispa-hamil": { t: "ISPA pada kehamilan", q: "Ada sesak, SpO₂ < 95%, demam tinggi > 3 hari, atau curiga pneumonia/influenza berat?", o: [
		["Ya", "Rujuk", "red", ["O₂ target SpO₂ ≥ 95%; antibiotik (amoksisilin/seftriakson ± azitromisin)", "Influenza: oseltamivir"]],
		["Tidak", "Simtomatik aman hamil", "green", ["Istirahat, cairan, parasetamol", "Cuci hidung NaCl, madu & lemon hangat", "Hindari dekongestan oral trimester 1, kodein, tetrasiklin, kuinolon", "Faringitis bakteri: amoksisilin/penisilin"]],
	] },
	"gea-hamil": { t: "Gastroenteritis akut pada kehamilan", q: "Dehidrasi sedang–berat, BAB berdarah, demam tinggi, atau kontraksi/perdarahan?", o: [
		["Ya", "Rehidrasi IV & rujuk", "amber", ["RL IV; pantau DJJ & kontraksi", "Disentri: seftriakson/azitromisin (hindari kuinolon)"]],
		["Tidak", "Oralit & diet", "green", ["Oralit sedikit-sedikit sering, makan lunak", "Hindari loperamid bila ada demam/darah", "Probiotik boleh", "Kembali bila muntah terus atau gerak janin berkurang"]],
	] },
	"persalinan-normal": { t: "Pertolongan persalinan (APN)", q: "Ada penyulit (presentasi bukan kepala, KPD > 18 jam, ketuban hijau kental, perdarahan, partus lama, preeklamsia, DJJ < 120/> 160)?", o: [
		["Ya", "Rujuk dengan BAKSOKUDAPONI", "red", ["Bidan/dokter mendampingi, Alat, Keluarga, Surat, Obat, Kendaraan, Uang, Donor darah, Posisi, Nutrisi", "Pasang infus, catat partograf"]],
		["Tidak", "60 langkah APN", "green", ["Kala I: pantau dengan partograf (DJJ tiap 30 menit, VT tiap 4 jam)", "Kala II: pimpin mengejan saat pembukaan lengkap, lindungi perineum", "Manajemen aktif kala III: oksitosin 10 IU IM ≤ 1 menit, PTT, masase fundus", "IMD ≥ 1 jam; pantau kala IV tiap 15 menit jam pertama, 30 menit jam kedua"]],
	] },
	"kb-nifas": { t: "KB pascasalin", q: "Ibu menyusui eksklusif?", o: [
		["Ya", "Pilih metode non-estrogen", "green", ["IUD pascaplasenta (≤ 10 menit) atau ≥ 4 minggu pascasalin", "Implan/suntik progestin (3 bulan)/pil progestin dapat dimulai segera atau 6 minggu", "MAL (amenore laktasi) efektif bila eksklusif, belum haid, < 6 bulan", "Tubektomi pascasalin bila keluarga cukup"]],
		["Tidak", "Semua metode dapat dipertimbangkan", "blue", ["Kombinasi estrogen mulai ≥ 3 minggu (≥ 6 minggu bila risiko VTE)", "Konseling ABPK; catat di Buku KIA"]],
	] },
	vulvitis: { t: "Vulvitis", q: "Ada ulkus, lesi putih/menebal kronik, atau pascamenopause dengan lesi menetap?", o: [
		["Tidak", "Hindari iritan & atasi penyebab", "green", ["Pakaian dalam katun, hindari sabun wangi/douching", "Kandida → antijamur topikal; dermatitis kontak → steroid ringan singkat", "Anak: higiene, cebok depan ke belakang, cari oksiuriasis"]],
		["Ya", "Rujuk", "amber", ["Biopsi untuk liken sklerosus/keganasan; ulkus → tatalaksana IMS"]],
	] },
	"nyeri-sendi-nonspesifik": { t: "Nyeri sendi", q: "Ada red flag (sendi panas-merah-bengkak dengan demam, trauma berat, BB turun, nyeri malam, defisit neurologis)?", o: [
		["Ya", "Curiga artritis septik/fraktur/keganasan — rujuk", "red", ["Jangan injeksi steroid intraartikular", "Imobilisasi, analgesik, rujuk"]],
		["Tidak", "Terapi simtomatik", "green", ["Parasetamol/OAINS jangka pendek (topikal untuk lansia)", "Kompres, istirahat relatif, latihan peregangan & penguatan", "Kontrol 2–4 minggu; menetap > 6 minggu → evaluasi (asam urat, LED/CRP, RF)"]],
	] },
	frambusia: { t: "Frambusia", q: "Lesi aktif (papiloma/ulkus) dengan tes cepat sifilis/frambusia positif atau di daerah endemik?", o: [
		["Ya", "Azitromisin dosis tunggal", "green", ["Azitromisin 30 mg/kg (maks 2 g) oral dosis tunggal", "Alternatif: benzatin penisilin 1,2 juta IU (dewasa)/0,6 juta IU (< 10 th) IM", "Obati seluruh kontak; lapor (program eradikasi frambusia)"]],
		["Tidak/ragu", "Konfirmasi", "blue", ["Tes serologi; pertimbangkan diagnosis lain (impetigo, ulkus tropikum)"]],
	] },
	"akne-scar": { t: "Skar akne", q: "Akne masih aktif?", o: [
		["Ya", "Kendalikan akne dahulu", "amber", ["Tatalaksana akne aktif sampai tenang (cegah skar baru)", "Retinoid topikal membantu remodeling"]],
		["Tidak", "Edukasi & rujuk prosedur", "blue", ["Skar atrofi (icepick, boxcar, rolling): chemical peeling, microneedling, laser, subsisi oleh SpKK", "Skar hipertrofik/keloid: injeksi triamsinolon intralesi", "Tabir surya untuk hiperpigmentasi pascainflamasi"]],
	] },
	konjungtivitis: { t: "Mata merah — konjungtivitis", q: "Ada visus turun, nyeri hebat, fotofobia, pupil abnormal, atau injeksi siliar (curiga keratitis, uveitis, glaukoma akut)?", o: [
		["Ya", "Bukan konjungtivitis sederhana — rujuk SpM", "red", ["Jangan beri steroid topikal"]],
		["Tidak", { q: "Sekret dominan?", o: [
			["Purulen/mukopurulen (bakteri)", { r: "Antibiotik topikal", tone: "green", s: ["Kloramfenikol 0,5% atau ofloksasin 0,3% 4–6×/hari 5–7 hari", "Bersihkan sekret; cuci tangan", "Neonatus/sekret sangat banyak → curiga gonore, rujuk"] }],
			["Berair + folikel + KGB preaurikular (virus)", { r: "Simtomatik", tone: "green", s: ["Kompres dingin, air mata buatan", "Sangat menular 10–14 hari: jangan berbagi handuk, cuci tangan"] }],
			["Gatal dominan, bilateral (alergi)", { r: "Antialergi", tone: "green", s: ["Kompres dingin, hindari alergen", "Tetes antihistamin/stabilisator sel mast (ketotifen/olopatadin)", "Antihistamin oral bila disertai rinitis"] }],
		] }],
	] },
	"rinitis-alergi": { t: "Rinitis alergi (ARIA)", q: "Klasifikasi ARIA?", o: [
		["Intermiten ringan", "Antihistamin oral/nasal", "green", ["Setirizin/loratadin 10 mg saat gejala", "Hindari alergen; cuci hidung NaCl"]],
		["Persisten atau sedang–berat", "Steroid nasal", "amber", ["Mometason/flutikason nasal 1–2 semprot tiap lubang 1×/hari, teknik benar (arah lateral)", "+ antihistamin oral bila perlu", "Evaluasi 2–4 minggu; gagal → rujuk (imunoterapi)", "Cari asma penyerta"]],
	] },
};
