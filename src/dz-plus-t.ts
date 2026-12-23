/**
 * MedPro 9.1 — jadwal kontrol, pencegahan, dan catatan kelompok khusus (anak, hamil, menyusui, lansia) per penyakit.
 * Baris: id|kontrol;kontrol|cegah;cegah|a:…;h:…;m:…;l:… (kolom kosong = sudah ada di lapisan lama).
 * Hanya mengisi bagian yang kosong. Ringkasan belajar; belum ditelaah klinisi, jadi ditandai di layar lewat BARU_T.
 */
import type { DzPlus } from "./dz-plus";

const X = `
ards|Oksigenasi dan tekanan ventilator dipantau ketat;Fungsi paru, kekuatan, dan suasana hati dinilai setelah pulang|Obati sepsis dan pneumonia dini;Cegah aspirasi;Transfusi hanya bila perlu
sars|Saturasi dan gejala dinilai selama isolasi;Fungsi paru dinilai bila sesak menetap|
flu-burung|Kontak erat dipantau sesuai masa inkubasi;Fungsi paru dinilai setelah sembuh|
difteri|EKG dan tanda miokarditis dipantau;Fungsi saraf dinilai beberapa minggu|
faringitis-kronik|Pencetus dan gejala dinilai setelah 4–6 minggu;Rujuk bila sulit menelan atau berat badan turun|Berhenti merokok;Kendalikan refluks dan alergi;Cukup minum
tonsilitis-kronik|Jumlah kekambuhan setahun dicatat;Nilai mendengkur dan henti napas saat tidur|Obati radang akut dengan benar;Kebersihan mulut
laringitis-kronik|Suara dinilai ulang;Suara serak lebih dari 3–4 minggu perlu laringoskopi|Berhenti merokok;Istirahat suara dan teknik bicara benar;Kendalikan refluks
hipertrofi-adenoid|Mendengkur, pendengaran, dan pertumbuhan dinilai berkala|Hindari asap rokok;Obati alergi hidung|a:Napas mulut lama memengaruhi pertumbuhan wajah
abses-peritonsil|Buka mulut, menelan, dan jalan napas dinilai 24–48 jam|Obati tonsilitis bakteri sampai tuntas;Kebersihan gigi dan mulut
croup|Stridor saat istirahat dan saturasi dinilai setelah nebulisasi;Kontrol bila kambuh malam|Cuci tangan dan hindari kontak dengan penderita batuk pilek;Lengkapi imunisasi|a:Jangan memeriksa tenggorok dengan paksa bila dicurigai epiglotitis
karsinoma-laring|Laringoskopi berkala setelah terapi;Rehabilitasi suara dan menelan|Berhenti merokok dan kurangi alkohol;Suara serak lama segera diperiksa
karsinoma-nasofaring|Nasofaring, leher, dan pendengaran dinilai berkala;Pantau fungsi tiroid setelah radiasi|Kurangi ikan asin dan makanan diawetkan;Periksakan benjolan leher dan telinga tersumbat sebelah
trakeitis|Jalan napas dan sekret dipantau ketat|Lengkapi vaksin influenza dan Hib;Cuci tangan
aspirasi|Kemampuan menelan dinilai sebelum makan lagi;Foto toraks bila demam menetap|Makan dalam posisi tegak;Kebersihan mulut;Tekstur makanan disesuaikan|l:Stroke dan demensia meningkatkan risiko
benda-asing-saluran-napas|Suara napas dan foto toraks dinilai setelah benda dikeluarkan|Jangan beri kacang utuh, anggur bulat, dan permen keras pada balita;Jauhkan benda kecil|a:Ajarkan orang tua pertolongan tersedak
bronkiektasis|Eksaserbasi, dahak, dan fungsi paru dinilai berkala|Vaksin influenza dan pneumokokus;Latihan mengeluarkan dahak;Berhenti merokok
bpd|Oksigen, pertumbuhan, dan perkembangan dipantau berkala|Cegah kelahiran prematur;Steroid antenatal sesuai indikasi;Hindari asap rokok|a:Rentan infeksi RSV pada tahun pertama
kanker-paru|CT berkala setelah terapi;Status gizi, nyeri, dan sesak dinilai|
pneumokoniosis|Spirometri dan foto toraks berkala;Skrining TB pada silikosis|
hap-vap|Respons dinilai dalam 48–72 jam lalu antibiotik disempitkan|Kepala tempat tidur ditinggikan;Kebersihan tangan dan mulut;Lepas ventilator secepat mungkin
ild|Spirometri, difusi, dan saturasi saat berjalan dinilai tiap 3–6 bulan|Berhenti merokok;Hindari debu organik dan obat toksik paru;Vaksin influenza dan pneumokokus
tb-komplikasi|Dahak, berat badan, dan gejala dinilai sesuai jadwal OAT;Spirometri bila sesak menetap|Temukan dan obati TB sejak dini;Selesaikan OAT;Berhenti merokok
tb-hiv||Terapi pencegahan TB pada orang dengan HIV yang memenuhi syarat;ARV teratur;Skrining gejala TB tiap kunjungan
tb-mdr||Minum OAT dengan pengawasan sampai selesai;Pemeriksaan kontak serumah;Etika batuk dan ventilasi
hematotoraks|Produksi selang dada dan foto toraks dipantau;Nilai empiema bila demam|Sabuk pengaman dan helm;Keselamatan kerja di ketinggian
emboli-paru|Gejala, perdarahan, dan fungsi ginjal dinilai selama antikoagulan;Sesak menetap 3 bulan perlu evaluasi hipertensi pulmonal|Mobilisasi dini setelah operasi;Profilaksis pada pasien rawat berisiko;Bergerak saat perjalanan panjang|h:Heparin dipilih selama hamil
efusi-pleura|Foto toraks ulang setelah terapi;Penyebab dicari sampai jelas|Obati pneumonia, TB, dan gagal jantung dengan benar
emfisema-subkutan|Luas krepitasi dan pneumotoraks dipantau|Cegah trauma dada;Teknik pemasangan selang yang benar
empiema|Produksi selang, suhu, dan foto toraks dipantau;Fungsi paru dinilai setelah pulih|Obati pneumonia dan efusi parapneumonik sejak dini;Vaksin pneumokokus
atelektasis|Suara napas dan foto toraks dinilai ulang|Latihan napas dalam dan mobilisasi setelah operasi;Kendalikan nyeri dan berhenti merokok
edema-paru|Berat badan, sesak, dan elektrolit dinilai dalam 1–2 minggu|Kurangi garam dan minum obat jantung teratur;Kendalikan tekanan darah
infark-paru|Antikoagulan dan gejala dinilai seperti emboli paru|Cegah trombosis vena dalam;Mobilisasi dini
abses-paru|Demam, dahak, dan foto toraks dinilai sampai kavitas menutup|Rawat gigi dan mulut;Cegah aspirasi;Hindari mabuk alkohol
kistik-fibrosis|Fungsi paru, gizi, dan kuman dahak dinilai berkala|Tidak dapat dicegah;Konseling genetik;Vaksin influenza
svcs|Bengkak wajah, sesak, dan respons terapi dinilai|Tangani tumor dada dini;Kateter vena sentral dipakai seperlunya
tumor-mediastinum|CT berkala setelah terapi;Skrining miastenia pada timoma|Tidak dapat dicegah;Periksakan batuk atau sesak yang menetap
osa|Kantuk, kepatuhan CPAP, dan tekanan darah dinilai|Turunkan berat badan;Hindari alkohol dan obat tidur;Tidur miring|a:Pada anak penyebab tersering tonsil dan adenoid besar
gawat-napas||Kendalikan asma dan PPOK;Obati pneumonia sejak dini;Cegah tersedak
gagal-napas|Gas darah dan kesadaran dipantau;Penyakit dasar dioptimalkan sebelum pulang|Vaksin influenza dan pneumokokus;Hindari obat penekan napas;Obat inhalasi teratur
ohs|Gas darah, berat badan, dan kepatuhan alat bantu napas dinilai|Turunkan berat badan;Hindari obat penenang
fraktur-kosta||Sabuk pengaman dan pencegahan jatuh;Latihan napas dalam agar tidak pneumonia|l:Risiko pneumonia lebih tinggi
flail-chest|Saturasi, nyeri, dan foto toraks dipantau;Fungsi paru dinilai setelah pulih|Sabuk pengaman dan keselamatan kerja
kontusio-paru|Saturasi dan foto toraks diulang dalam 24–48 jam|Sabuk pengaman dan pelindung dada
mikosis-paru|Pencitraan dan kadar obat antijamur dipantau;Fungsi hati berkala|Masker saat membersihkan kotoran burung atau tanah;Kurangi imunosupresi bila mungkin
pneumonia-parasit|Eosinofil dan foto toraks diulang setelah terapi|Cuci tangan, alas kaki, dan jamban sehat;Obat cacing sesuai program
pjb||Vaksin rubela sebelum hamil;Hindari alkohol dan obat teratogenik saat hamil;Kebersihan gigi untuk mencegah endokarditis|a:Pantau pertumbuhan dan sianosis
radang-jantung|Kultur darah, ekokardiografi, dan gagal jantung dipantau;Aktivitas berat ditunda setelah miokarditis|Kebersihan gigi;Profilaksis antibiotik pada kelompok berisiko tinggi;Obati faringitis streptokokus
syok|Tekanan darah, urine, laktat, dan kesadaran dipantau sampai stabil;Penyebab dituntaskan sebelum pulang|Kenali dehidrasi, perdarahan, dan infeksi sejak dini;Hindari alergen yang diketahui
henti-jantung|Fungsi saraf dan jantung dinilai setelah pulih;Nilai kebutuhan ICD dan skrining keluarga|Kendalikan penyakit jantung koroner;Pelatihan RJP bagi keluarga|a:Pada anak umumnya akibat gangguan napas
penyakit-katup||Obati faringitis streptokokus untuk mencegah demam rematik;Kebersihan gigi;Profilaksis sekunder penisilin bila rematik|h:Stenosis mitral berat berisiko tinggi saat hamil
bradikardia|EKG, gejala, dan obat ditinjau;Alat pacu jantung diperiksa berkala|Tinjau beta-bloker, digoksin, dan verapamil;Atasi hipotiroid dan hiperkalemia
takikardia|EKG dan frekuensi serangan dinilai;Nilai kandidat ablasi|Kurangi kafein dan alkohol;Atasi anemia, hipertiroid, dan kalium rendah
fibrilasi-atrium||Kendalikan tekanan darah, berat badan, dan henti napas saat tidur;Kurangi alkohol;Antikoagulan teratur mencegah stroke|l:Risiko jatuh saja bukan alasan menghentikan antikoagulan
fibrilasi-ventrikel|Fungsi jantung dan ICD dinilai;Elektrolit berkala|Obati penyakit jantung koroner;Hindari obat pemanjang QT;Pelatihan RJP
atrial-flutter|Irama, laju, dan antikoagulan dinilai|Kendalikan penyakit paru dan jantung;Kurangi alkohol
ekstrasistol|EKG ulang bila gejala bertambah;Holter bila sering|Kurangi kafein, rokok, dan alkohol;Tidur cukup
bbb|EKG dan ekokardiografi sesuai gejala;Pingsan perlu evaluasi segera|Kendalikan faktor risiko jantung
aritmia-lain|EKG berkala dan tinjau obat pemanjang QT|Hindari obat pemanjang QT pada QT panjang;Skrining keluarga
kardiomiopati|Ekokardiografi, berat badan, dan irama dinilai|Hindari alkohol berlebihan;Skrining keluarga;Vaksin influenza|h:Kehamilan perlu konseling karena berisiko
kor-pulmonal-akut|Penyebab dan fungsi jantung kanan dinilai|Cegah emboli paru dengan mobilisasi dan profilaksis
kor-pulmonal-kronik|Saturasi, bengkak, dan fungsi paru dinilai|Berhenti merokok;Obati PPOK;Oksigen jangka panjang bila memenuhi syarat
kawasaki|Ekokardiografi saat diagnosis, 1–2 minggu, dan 4–6 minggu setelah terapi;Vaksin hidup ditunda setelah imunoglobulin|Tidak dapat dicegah;Aneurisma koroner dicegah dengan terapi dalam 10 hari pertama|a:Terutama usia di bawah 5 tahun
spell-hipoksik|Frekuensi serangan dan rencana operasi dinilai|Cegah dehidrasi, demam, dan menangis lama;Atasi anemia|a:Ajarkan posisi lutut ke dada
hipertensi-anak|Tekanan darah sesuai usia dan tinggi;Skrining ginjal dan jantung|Berat badan sehat;Kurangi garam dan minuman manis;Aktif bergerak
hipertensi-penyulit||Obat teratur dan garam dikurangi;Pantau ginjal, jantung, dan mata;Berhenti merokok
hipertensi-sekunder||Hindari OAINS, dekongestan, dan jamu mengandung steroid;Cari penyebab pada usia muda atau hipertensi resisten
hipertensi-pulmonal|Jarak jalan 6 menit dan ekokardiografi berkala|Obati penyakit paru dan jantung;Hindari obat penurun nafsu makan tertentu|h:Kehamilan berisiko tinggi dan perlu kontrasepsi efektif
raynaud|Ujung jari dan tanda penyakit jaringan ikat dinilai|Jaga tangan hangat;Berhenti merokok;Hindari obat vasokonstriktor
trombosis-arteri|Nadi, luka, dan antitrombotik dinilai|Berhenti merokok;Kendalikan fibrilasi atrium, lipid, dan gula darah
koarktasio-aorta|Tekanan darah lengan dan tungkai serta pencitraan aorta berkala|Tidak dapat dicegah;Raba nadi femoralis pada bayi
buerger|Luka, nyeri, dan nadi dinilai|Berhenti total dari semua bentuk tembakau;Lindungi jari dari dingin dan luka
subclavian-steal|Beda tekanan darah kedua lengan dan gejala dinilai|Berhenti merokok;Kendalikan lipid dan tekanan darah
aneurisma-aorta|Ukuran aorta dipantau dengan pencitraan sesuai diameter|Berhenti merokok;Kendalikan tekanan darah;USG pada pria perokok usia 65–75 tahun
iskemia-tungkai-akut|Nadi, warna, dan sindrom kompartemen dipantau;Antikoagulan ditinjau|Antikoagulan pada fibrilasi atrium;Berhenti merokok
pad||Berhenti merokok;Program jalan teratur;Kendalikan gula darah, tekanan darah, dan lipid;Rawat kaki
anomali-vaskular|Ukuran, nyeri, dan perdarahan dinilai|Tidak dapat dicegah;Hindari trauma pada lesi
trauma-vaskular|Nadi, luka, dan sensasi dinilai berkala|Keselamatan berkendara dan kerja
tromboflebitis|Nilai perluasan dalam 7–10 hari;USG bila dekat vena dalam|Ganti lokasi infus tepat waktu;Mobilisasi dan stoking kompresi
limfangitis|Garis merah dan demam dinilai 24–48 jam|Rawat luka kecil;Obati jamur kaki
varises|Gejala dan kulit dinilai berkala|Hindari berdiri lama;Stoking kompresi;Berat badan sehat|h:Sering membaik setelah melahirkan
obstruksi-vena|Bengkak dan penyebab dinilai|Cegah trombosis dan pakai kateter seperlunya
limfedema|Lingkar tungkai dan infeksi kulit dinilai|Obat massal filariasis;Perawatan kulit;Hindari luka pada tungkai yang bengkak
insufisiensi-vena|Kulit, luka, dan bengkak dinilai|Stoking kompresi;Tinggikan tungkai;Aktif berjalan
sinkop-vasovagal||Cukup minum;Kenali tanda awal lalu berbaring;Hindari berdiri lama di tempat panas
hipotensi-ortostatik||Bangun bertahap;Cukup minum;Tinjau obat hipertensi dan diuretik|l:Penyebab penting jatuh pada lansia
anemia-aplastik|Darah lengkap berkala dan kebutuhan transfusi dinilai;Feritin pada transfusi berulang|Hindari obat dan bahan kimia toksik sumsum seperti benzena;Lapor demam segera
anemia-megaloblastik|Retikulosit 1–2 minggu dan hemoglobin 4–8 minggu;Kalium pada awal terapi berat|Pangan hewani, sayuran, dan folat cukup;B12 pada vegan dan setelah operasi lambung|h:Folat sebelum dan awal kehamilan
anemia-hemolitik|Hemoglobin, retikulosit, dan LDH dinilai|Hindari obat pemicu pada defisiensi G6PD;Vaksin sebelum angkat limpa
talasemia||Skrining pembawa sifat sebelum menikah atau hamil;Konseling genetik;Vaksin hepatitis B
polisitemia|Hematokrit dan trombosit tiap 1–3 bulan|Berhenti merokok;Cukup minum;Aspirin dosis rendah sesuai anjuran
hemofilia|Sendi, frekuensi perdarahan, dan inhibitor dinilai|Hindari aspirin dan suntikan otot;Konseling genetik;Olahraga aman seperti renang|a:Vaksin diberikan dengan jarum kecil dan ditekan lama
dic|Trombosit, PT, dan fibrinogen diulang;Penyebab dituntaskan|Tangani sepsis dan komplikasi kehamilan sejak dini
agranulositosis|Neutrofil dipantau sampai pulih;Obat penyebab dicatat|Pantau darah pada klozapin dan antitiroid;Demam atau sakit tenggorok diperiksa hari itu juga
reaksi-transfusi|Tanda vital, urine, dan hemolisis dipantau;Reaksi dicatat di rekam medis|Identifikasi pasien dan kantong oleh dua petugas;Pantau 15 menit pertama
timoma|CT dada tahunan;Skrining miastenia|Tidak dapat dicegah;Evaluasi miastenia pada tumor dada depan
limfoma|Kelenjar, darah, dan efek terapi berkala|Obati HIV, hepatitis C, dan H. pylori;Lapor benjolan yang menetap
leukemia|Darah lengkap berkala;Demam saat neutrofil rendah adalah darurat|Hindari benzena dan radiasi;Pencegahan utama komplikasi adalah mencegah infeksi|a:Pucat, memar, dan demam berulang perlu darah lengkap
mieloma|Protein M, kalsium, ginjal, dan tulang dinilai|Hindari OAINS;Cukup minum;Vaksin influenza dan pneumokokus|l:Nyeri punggung dengan anemia perlu dievaluasi
limfadenopati|Ukuran dinilai 2–4 minggu;Biopsi bila membesar atau menetap|Obati infeksi gigi dan kulit;Skrining TB bila sesuai
limfadenitis|Bengkak dan nanah dinilai 48–72 jam|Rawat luka dan gigi;Imunisasi BCG
leishmaniasis|Limpa, darah, dan kekambuhan 6 bulan|Kelambu dan pakaian tertutup di daerah lalat pasir
itp|Trombosit dan perdarahan dinilai|Hindari OAINS dan olahraga benturan;Vaksin sebelum angkat limpa|a:Pada anak sering sembuh sendiri
vaskulitis|Urine, ginjal, dan paru dipantau;Efek samping imunosupresan|Tidak dapat dicegah;Kekambuhan dikurangi dengan minum obat teratur
polimialgia|Gejala dan CRP saat steroid diturunkan|Tidak dapat dicegah;Nyeri kepala atau gangguan lihat harus diperiksa segera|l:Lindungi tulang saat steroid lama
miositis|CK, kekuatan, menelan, dan paru dinilai|Tidak dapat dicegah;Skrining kanker pada dermatomiositis dewasa
jia|Sendi, tinggi badan, dan mata diperiksa berkala|Tidak dapat dicegah;Skrining uveitis dengan lampu celah|a:Mata dapat meradang tanpa keluhan
henoch-schonlein|Urine dan tekanan darah tiap 1–2 minggu sampai 6 bulan|Tidak dapat dicegah;Pantau ginjal agar kerusakan ditemukan dini
eritema-multiforme|Lesi dinilai 1–2 minggu;Evaluasi herpes bila berulang|Antivirus supresi pada kambuh akibat herpes;Hindari obat pemicu
imunodefisiensi|Infeksi, pertumbuhan, dan imunoglobulin dinilai|Hindari vaksin hidup sampai dinilai spesialis;Konseling genetik|a:Infeksi berat berulang atau gagal tumbuh perlu evaluasi imun
spondilitis-ankilosa|Gerak punggung, CRP, dan mata dinilai|Latihan punggung harian;Berhenti merokok
skleroderma|Tekanan darah, ginjal, paru, dan jantung berkala|Jaga tangan hangat;Berhenti merokok;Hindari steroid dosis tinggi
artritis-psoriatik|Sendi, kuku, dan kulit dinilai|Penderita psoriasis dengan nyeri sendi diperiksa dini;Berat badan sehat
artritis-autoimun-lain|Sendi, darah, dan efek obat dinilai|Berhenti merokok;Kenali kaku pagi yang lama
keganasan-umum|Gejala, gizi, dan efek terapi dinilai|Berhenti merokok, batasi alkohol, dan aktif;Vaksin HPV dan hepatitis B;Skrining sesuai usia
hipertiroid||Yodium sesuai kebutuhan, tidak berlebihan;Berhenti merokok;Jangan menghentikan obat sendiri|h:PTU lebih dipilih pada trimester pertama
dm-tipe-lain|Gula darah, HbA1c, dan penyebab dasarnya dinilai tiap 3 bulan|Steroid dosis terkecil sesingkat mungkin;Hindari alkohol pada pankreatitis
kaki-diabetik|Luka dinilai tiap 1–2 minggu, lebih cepat bila ada infeksi;Nadi dan rasa kaki dinilai|
diabetes-insipidus|Natrium, jumlah urine, dan berat badan dinilai;Obat ditinjau berkala|Tidak dapat dicegah;Jangan membatasi minum;Bawa kartu identitas medis
akromegali|IGF-1, MRI, jantung, dan kolon dinilai berkala|Tidak dapat dicegah;Perhatikan ukuran sepatu atau cincin yang membesar
defisiensi-gh|Tinggi, IGF-1, dan usia tulang dinilai tiap 3–6 bulan|Tidak dapat dicegah;Plot kurva pertumbuhan secara rutin|a:Kecepatan tumbuh kurang perlu evaluasi sebelum lempeng tumbuh menutup
elektrolit-neonatal|Kalsium, natrium, dan gula darah diulang sampai stabil|Kendalikan diabetes ibu;Cairan bayi dihitung cermat|a:Kejang pada bayi baru lahir harus diperiksa gula dan kalsium
hiperparatiroid|Kalsium, fungsi ginjal, dan kepadatan tulang dinilai tiap tahun|Cukup minum;Kendalikan penyakit ginjal kronik dan vitamin D
hipoparatiroid|Kalsium, fosfat, dan kalsium urine tiap 3–6 bulan|Kelenjar paratiroid dijaga saat operasi leher;Kenali kesemutan sebagai tanda awal
tirotoksikosis|Nadi, FT4, dan TSH dinilai 4–6 minggu|Minum levotiroksin sesuai dosis;Tinjau amiodaron dan yodium
hipotiroid||Garam beryodium;Skrining bayi baru lahir;Pantau TSH setelah operasi atau radioyodium
tiroiditis|TSH dan FT4 tiap 4–8 minggu sampai stabil|Tidak dapat dicegah;Perempuan dengan antibodi tiroid dipantau setelah melahirkan
cushing|Kortisol, tekanan darah, gula, dan tulang dinilai|Steroid dosis terkecil dan sesingkat mungkin;Waspada jamu atau krim yang mengandung steroid
krisis-adrenal|Tekanan darah, natrium, dan kalium dipantau;Edukasi dosis sakit sebelum pulang|Steroid tidak dihentikan mendadak;Naikkan dosis saat sakit;Kartu steroid dan suntikan darurat
addison|Tekanan darah, elektrolit, dan berat badan tiap 6–12 bulan|Dosis dinaikkan saat demam atau operasi;Kartu steroid;Obati TB sampai tuntas
pubertas-prekoks|Tinggi, usia tulang, dan pubertas tiap 3–6 bulan|Berat badan sehat;Jauhkan krim hormon dari anak|a:Pada anak laki-laki perlu pencitraan otak
hipogonadisme|Hormon, hematokrit, dan tulang dinilai|Lindungi dari orkitis dengan vaksin MMR;Bank sperma sebelum kemoterapi
hiperprolaktinemia|Prolaktin 1–3 bulan dan lapang pandang|Tinjau obat antipsikotik dan metoklopramid|h:Obat dan penglihatan ditinjau saat hamil
nodul-tiroid|USG ulang 6–24 bulan sesuai risiko|Yodium cukup;Hindari radiasi leher pada anak
kanker-tiroid|Tiroglobulin, TSH, dan USG leher berkala|Hindari radiasi leher yang tidak perlu;Skrining gen RET pada keluarga tipe meduler
porfiria|Frekuensi serangan, natrium, dan fungsi hati dinilai|Hindari obat pemicu, puasa, dan alkohol;Bawa daftar obat aman
obesitas-anak|IMT menurut usia, tekanan darah, dan gula dinilai tiap 1–3 bulan|Batasi minuman manis dan layar;Bermain aktif 60 menit sehari;Tidur cukup|a:Libatkan seluruh keluarga tanpa mengejek berat badan anak
gangguan-elektrolit|Elektrolit diulang setelah koreksi;Obat pemicu ditinjau|Oralit saat diare;Tinjau diuretik dan ACE-inhibitor|l:Hiponatremia sering akibat diuretik tiazid
anisometropia|Tajam penglihatan dan ukuran kacamata diperiksa tiap 6–12 bulan pada anak;Nilai ambliopia|Skrining penglihatan sebelum masuk sekolah
presbiopia||Tidak dapat dicegah karena bagian dari penuaan;Cahaya cukup saat membaca
ambliopia|Tajam penglihatan dipantau tiap 6–12 minggu selama terapi tutup mata;Awasi kekambuhan setelah terapi berhenti|Skrining mata usia 3–5 tahun;Koreksi refraksi dan juling sejak dini|a:Hasil terapi terbaik sebelum usia 7 tahun
trauma-palpebra|Luka, posisi kelopak, dan saluran air mata dinilai setelah jahitan dibuka|Kacamata pelindung saat bekerja dan olahraga;Helm berkaca
herpes-palpebra|Kornea diperiksa ulang bila mata merah atau nyeri;Penyembuhan lesi dinilai dalam 1 minggu|Jangan menyentuh lesi lalu mata;Vaksin herpes zoster pada usia lanjut
kalazion|Nilai ulang setelah 4–6 minggu kompres;Berulang di tempat sama perlu biopsi|Kebersihan tepi kelopak;Kompres hangat pada blefaritis
kelainan-kongenital-palpebra|Penglihatan dan perlindungan kornea dinilai berkala;Waktu operasi ditentukan spesialis|Umumnya tidak dapat dicegah;Pemeriksaan kehamilan teratur dan hindari obat teratogenik
hemangioma|Ukuran dan tajam penglihatan dipantau, lebih sering pada tahun pertama;Port-wine stain wajah: periksa tekanan bola mata|Tidak dapat dicegah;Ambliopia dicegah dengan rujukan dini|a:Lesi yang menutupi pupil harus segera dirujuk
tumor-jinak-palpebra|Foto lesi untuk membandingkan ukuran;Rujuk bila berdarah, membesar, atau bulu mata rontok|Kendalikan lipid pada xantelasma;Lindungi dari matahari
keganasan-palpebra|Kelopak dan kelenjar getah bening diperiksa berkala setelah operasi|Topi dan kacamata pelindung ultraviolet;Periksakan luka kelopak yang tidak sembuh
ptosis|Lebar celah mata, pupil, dan gerak bola mata dinilai ulang;Pada anak periksa ambliopia|Tidak ada pencegahan khusus;Ptosis mendadak dengan pupil lebar adalah darurat
lagoftalmos|Kornea diperiksa untuk kekeringan dan ulkus;Pulihnya saraf wajah dinilai berkala|Air mata buatan dan salep malam;Plester kelopak saat tidur
epikantus|Bedakan dari juling dengan refleks cahaya kornea;Nilai ulang saat wajah tumbuh|Tidak perlu dicegah karena variasi normal pada banyak anak Asia
ektropion-entropion|Kornea dan iritasi dinilai sampai koreksi dilakukan;Nilai kekambuhan setelah operasi|Hindari mengusap mata kuat-kuat;Obati radang kelopak kronik
trikiasis||Obati trakoma dan blefaritis;Jangan mencabut bulu mata sendiri
oftalmopati-tiroid|Tajam penglihatan, penglihatan warna, dan tonjolan mata dinilai berkala;Fungsi tiroid dijaga normal|Berhenti merokok;Hindari hipotiroid setelah terapi
laserasi-lakrimal|Kepatenan saluran dan posisi silikon dinilai|Awasi anak dari benda tajam dan anjing;Kacamata pelindung kerja
dakriosistitis|Nilai bengkak dan nanah dalam 48–72 jam;Rencana operasi setelah radang reda|Pijat sakus pada bayi dengan saluran tersumbat;Obati sumbatan kronik
obstruksi-nasolakrimal|Bayi: nilai sampai usia 12 bulan karena banyak membaik sendiri;Dewasa: rujuk bila berulang|Pijat sakus dan kebersihan mata;Obati rinitis dan sinusitis
laserasi-konjungtiva|Luka, infeksi, dan bola mata dinilai ulang dalam beberapa hari|Kacamata pelindung saat menggerinda atau memotong
perdarahan-subkonjungtiva||Kendalikan tekanan darah;Hindari mengucek dan mengejan;Tinjau pengencer darah bila berulang
tanda-konjungtiva|Gejala dinilai setelah penyebab diobati;Rujuk bila penglihatan turun|Jangan mengucek mata;Cuci tangan dan hindari alergen
oftalmia-neonatorum|Mata diperiksa tiap hari sampai bersih;Ibu dan pasangan diperiksa serta diobati|
pinguekula|Nilai peradangan dan pertumbuhan ke kornea|Kacamata pelindung ultraviolet dan topi;Air mata buatan di lingkungan berdebu
pterigium|Ukuran dan jarak ke pupil diukur tiap 6–12 bulan;Awasi kambuh setelah operasi|Kacamata hitam dan topi di luar ruangan;Hindari debu dan angin
tumor-konjungtiva|Foto berkala dan rujuk bila membesar;Kontrol setelah eksisi untuk kekambuhan|Lindungi mata dari matahari;Tes HIV pada karsinoma konjungtiva usia muda
episkleritis||Hindari iritan mata;Cari penyakit autoimun bila berulang
skleritis|Nyeri, penglihatan, dan efek samping steroid dinilai;Cari penyakit sistemik|Kendalikan artritis reumatoid dan vaskulitis;Jangan menghentikan obat sendiri
abrasi-kornea|Diperiksa ulang dalam 24–48 jam;Rujuk bila belum sembuh dalam 3 hari|Kacamata pelindung;Lepas lensa kontak saat tidur;Jangan memakai tetes anestesi di rumah
trauma-kimia-mata|pH, kornea, dan tekanan bola mata diperiksa ulang;Nilai jaringan parut kelopak|Kacamata pelindung dan pancuran mata di tempat kerja;Bilas segera dengan banyak air sebelum ke rumah sakit
benda-asing-kornea|Diperiksa ulang 24–48 jam setelah diangkat;Nilai cincin karat|Kacamata pelindung saat menggerinda dan mengelas
trauma-bola-mata|Tekanan bola mata, retina, dan sudut bilik mata diperiksa berkala seumur hidup|Pelindung mata saat olahraga dan kerja;Jauhkan petasan dari anak;Sabuk pengaman|a:Mainan dengan proyektil berbahaya
keratitis|Diperiksa ulang dalam 1–3 hari;Pantau tajam penglihatan dan jaringan parut|Kebersihan lensa kontak;Hindari tetes steroid tanpa pemeriksaan
ulkus-kornea|Diperiksa tiap hari pada fase awal;Hasil kultur menentukan antibiotik|Lepas lensa kontak saat tidur dan berenang;Obati luka mata petani segera
edema-kornea|Ketebalan kornea dan tekanan bola mata dinilai|Batasi pemakaian lensa kontak;Lindungi mata setelah operasi
xeroftalmia|Penglihatan malam dan kornea dinilai setelah vitamin A;Status gizi dipantau|
kornea-lensa-kontak|Lensa tidak dipakai sampai sembuh;Kornea diperiksa ulang 24–48 jam|Cuci tangan dan ganti cairan setiap hari;Jangan bilas dengan air keran;Jangan dipakai tidur
keratokonus|Topografi kornea tiap 6–12 bulan pada usia muda;Nilai kacamata atau lensa kaku|Jangan mengucek mata;Obati alergi mata
megalokornea|Tekanan bola mata dan panjang bola mata diperiksa;Bedakan dari glaukoma kongenital|Tidak dapat dicegah;Periksa saudara kandung
hifema|Tekanan bola mata dan perdarahan ulang dinilai tiap hari selama 5 hari;Sudut bilik mata diperiksa kemudian|Pelindung mata saat olahraga;Hindari OAINS setelah kejadian|a:Skrining penyakit sel sabit pada populasi berisiko
hipopion|Dinilai tiap hari sampai mereda;Cari infeksi atau uveitis|Obati keratitis sejak dini;Kebersihan lensa kontak
uveitis-anterior|Tekanan bola mata dan sel radang dinilai dalam 1 minggu;Steroid diturunkan bertahap|Kendalikan spondiloartritis;Kenali tanda kambuh: nyeri, silau, merah
iridodialisis|Tekanan bola mata diperiksa berkala karena risiko glaukoma|Pelindung mata saat kerja dan olahraga
kelainan-kongenital-iris|Tekanan bola mata dan penglihatan diperiksa berkala;Aniridia: skrining tumor Wilms pada anak|Tidak dapat dicegah;Konseling genetik
tumor-iris|Foto berkala;Rujuk bila membesar atau pupil berubah bentuk|Lindungi mata dari ultraviolet;Periksa bintik iris yang baru
anisokoria|Pupil dinilai di tempat terang dan gelap;Rujuk segera bila dengan ptosis, nyeri kepala, atau kesadaran turun|Hindari kontak mata dengan obat atau tanaman antikolinergik
leukokoria|Rujuk mata segera dan pastikan kunjungan terlaksana;Kedua mata diperiksa dengan pupil lebar|Tidak dapat dicegah tetapi bisa ditemukan dini;Periksa refleks merah pada bayi|a:Foto dengan pupil putih harus diperiksa untuk retinoblastoma
katarak-kongenital|Penglihatan, ambliopia, dan tekanan bola mata dipantau bertahun-tahun setelah operasi|
katarak-senilis||Kacamata pelindung ultraviolet;Berhenti merokok;Kendalikan gula darah dan batasi steroid
afakia|Refraksi, tekanan bola mata, dan retina diperiksa berkala|Tidak dapat dicegah;Lindungi mata dari benturan
pseudofakia|Penglihatan dinilai bila kabur lagi karena kekeruhan kapsul;Periksa retina bila ada kilatan cahaya|Lindungi mata setelah operasi;Pakai tetes sesuai jadwal
dislokasi-lensa|Tekanan bola mata dan posisi lensa dinilai|Pelindung mata;Skrining sindrom Marfan bila tanpa trauma
perdarahan-vitreus|USG mata bila retina tidak terlihat;Diperiksa berkala sampai jernih|Kendalikan diabetes;Laser retina tepat waktu
endoftalmitis|Penglihatan dan nyeri dinilai tiap hari|Segera ke dokter bila nyeri atau kabur setelah operasi mata;Pakai tetes sesuai anjuran
komosio-retina|Retina diperiksa ulang dalam 1–2 minggu dan 1 bulan|Pelindung mata saat olahraga raket dan bola kecil
perdarahan-retina|Penyebab sistemik dicari;Retina diperiksa berkala|Kendalikan tekanan darah dan gula darah;Pada bayi pikirkan kekerasan
oklusi-retina|Penglihatan, tekanan bola mata, dan pembuluh baru dinilai berkala;Evaluasi risiko stroke|Kendalikan tekanan darah, lipid, dan gula;Berhenti merokok
rop|Skrining sesuai jadwal sampai pembuluh retina matang;Refraksi dan juling dipantau setelahnya|Cegah kelahiran prematur;Oksigen bayi prematur diatur sesuai target|a:Bayi prematur tidak boleh melewatkan jadwal skrining
retinopati-diabetik|Pemeriksaan retina minimal tiap tahun, lebih sering bila berat|Kendalikan gula darah, tekanan darah, dan lipid;Berhenti merokok|h:Periksa retina pada awal kehamilan penyandang diabetes
retinopati-hipertensi|Tekanan darah dan retina dinilai berkala|Minum obat hipertensi teratur;Kurangi garam
amd|Kisi Amsler di rumah dan pemeriksaan retina berkala|Berhenti merokok;Sayuran hijau dan ikan;Kacamata pelindung ultraviolet|l:Penglihatan bengkok mendadak perlu pemeriksaan segera
macular-hole|OCT berkala;Posisi kepala sesuai anjuran setelah operasi|Tidak ada pencegahan khusus;Periksakan penglihatan bengkok segera
makulopati-toksik|Lapang pandang dan OCT berkala pada pengguna hidroksiklorokuin lama|Dosis sesuai berat badan;Pemeriksaan mata dasar sebelum obat jangka panjang
ablasio-retina|Retina kedua mata diperiksa berkala setelah operasi|Rabun jauh tinggi diperiksa retina berkala;Kilatan dan bayangan baru diperiksa hari itu juga
uveitis-posterior|Penglihatan, OCT, dan efek samping obat dipantau|Hindari daging mentah dan kotoran kucing;Obati sifilis dan TB
retinitis-pigmentosa|Lapang pandang dan katarak dinilai berkala;Alat bantu penglihatan rendah|Tidak dapat dicegah;Konseling genetik;Kacamata pelindung cahaya
retinoblastoma|Kedua mata diperiksa berkala sampai usia sekolah;Pantau kanker kedua|Tidak dapat dicegah;Saudara kandung dan keturunan diperiksa sejak lahir
massa-retina|Ultrasonografi dan foto retina berkala;Skrining hati pada melanoma|Nevus koroid dipantau berkala;Lindungi mata dari ultraviolet
papiledema|Lapang pandang dan penyebab tekanan intrakranial dipantau|Jaga berat badan pada hipertensi intrakranial idiopatik;Hindari vitamin A berlebihan
neuritis-optik|Penglihatan dinilai dalam 2–4 minggu;MRI untuk menilai risiko sklerosis multipel|Tidak ada pencegahan khusus;Hindari kepanasan bila gejala memberat
neuropati-optik|Penglihatan warna dan lapang pandang dipantau;Obat toksik dihentikan|Hindari alkohol oplosan yang mengandung metanol;Pantau penglihatan pada pengguna etambutol
atrofi-papil|Penyebab dicari dan lapang pandang dipantau;Rehabilitasi penglihatan rendah|Obati glaukoma, papiledema, dan neuropati sejak dini
glaukoma-akut||Mata sebelah dilaser iris untuk pencegahan;Hindari obat antikolinergik pada sudut sempit
glaukoma-kronik||Skrining tekanan bola mata usia di atas 40 tahun dan bila ada riwayat keluarga;Pakai tetes setiap hari|l:Tetes timolol dapat memperburuk asma dan bradikardia
selulitis-orbita|Penglihatan, gerak mata, dan suhu dinilai tiap hari|Obati sinusitis dan infeksi kelopak;Lengkapi vaksin Hib dan pneumokokus|a:Anak lebih cepat memburuk dan perlu dirawat
mikroftalmos|Pertumbuhan rongga mata dan penglihatan mata sebelah dipantau|Cegah rubela dengan imunisasi sebelum hamil;Hindari obat teratogenik
tumor-jinak-orbita|Tonjolan mata, penglihatan warna, dan pencitraan dipantau|Tidak dapat dicegah;Periksakan mata menonjol sebelah
tumor-ganas-orbita|Pencitraan dan pemeriksaan metastasis berkala|Tidak dapat dicegah;Mata menonjol cepat pada anak dirujuk segera
atrofi-bulbi|Kenyamanan dan mata sebelah diperiksa;Protesa ditinjau berkala|Obati trauma dan peradangan mata sejak dini;Lindungi mata yang tersisa
strabismus|Kesejajaran mata dan ambliopia dipantau|Koreksi refraksi sejak dini;Skrining mata balita|a:Juling yang menetap setelah usia 4 bulan perlu dirujuk
nistagmus|Penglihatan dan penyebab saraf dinilai|Hindari alkohol dan obat pemicu;Nistagmus baru pada dewasa dicari penyebab sentral
palsi-saraf-okulomotor|Gerak mata dinilai tiap 4–6 minggu;Belum pulih dalam 3 bulan perlu pencitraan|Kendalikan diabetes dan hipertensi;Cegah cedera kepala
diplopia-monokular|Refraksi dan lensa dinilai ulang|Koreksi kacamata;Periksa katarak dan mata kering
diplopia-binokular|Gerak mata dan saraf kranial dinilai ulang;Tutup satu mata saat gejala|Kendalikan faktor risiko pembuluh darah;Jangan menyetir sampai pulih
skotoma|Lapang pandang diulang;Penyebab retina atau saraf dicari|Kendalikan gula darah dan tekanan darah;Periksa mata rutin
gangguan-lapang-pandang|Perimetri berkala;Penilaian keamanan menyetir|Kendalikan faktor risiko stroke;Skrining glaukoma
cvi|Fungsi penglihatan dan perkembangan dinilai berkala|Cegah kelahiran prematur dan asfiksia;Stimulasi penglihatan dini
ome|Pendengaran dan membran timpani dinilai setelah 3 bulan;Rujuk bila gangguan dengar menetap|ASI eksklusif dan hindari asap rokok;Obati alergi hidung|a:Perhatikan keterlambatan bicara
omsk||Jaga telinga tetap kering;Obati otitis media akut sampai tuntas;Jangan mengorek telinga
mastoiditis|Demam, bengkak belakang telinga, dan saraf wajah dinilai tiap hari;Audiometri setelah sembuh|Obati otitis media dengan benar;Vaksin pneumokokus
miringitis-bulosa|Nyeri dan pendengaran dinilai dalam 1 minggu|Cuci tangan dan hindari kontak dengan penderita infeksi saluran napas
benda-asing-telinga|Liang telinga dan membran timpani diperiksa setelah diangkat|Jauhkan manik-manik dan baterai kancing dari anak;Jangan memakai cotton bud|a:Baterai kancing harus dikeluarkan segera
perforasi-mt|Penutupan dinilai dalam 6–8 minggu;Audiometri bila menetap|Jangan memasukkan benda ke telinga;Jaga telinga kering
barotrauma-telinga|Membran timpani dan pendengaran dinilai ulang|Jangan terbang atau menyelam saat pilek berat;Menelan atau manuver Valsalva pelan saat turun
otosklerosis|Audiometri berkala|Tidak dapat dicegah;Periksa pendengaran bila ada riwayat keluarga|h:Gangguan dengar dapat memberat saat hamil
presbiakusis|Audiometri dan penyetelan alat bantu dengar berkala|Lindungi telinga dari bising sejak muda;Hindari obat ototoksik|l:Alat bantu dengar mengurangi isolasi sosial
nihl|Audiometri tiap tahun pada pekerja terpajan bising|
tuli-mendadak|Audiometri ulang setelah terapi dan dalam beberapa bulan;MRI bila asimetris|Segera ke THT karena waktu menentukan;Kendalikan faktor risiko pembuluh darah
tuli-kongenital|Pendengaran, bahasa, dan alat bantu dinilai berkala|Skrining pendengaran bayi baru lahir;Vaksin rubela sebelum hamil;Hindari obat ototoksik|a:Alat bantu dengar sebaiknya sebelum usia 6 bulan
furunkel-hidung||Jangan memencet atau mencabut bulu hidung;Kendalikan gula darah
rinitis-vasomotor||Hindari perubahan suhu mendadak dan asap;Tetes dekongestan tidak lebih dari beberapa hari
rinosinusitis-kronik|Gejala dan endoskopi dinilai setelah terapi;Nilai asma penyerta|Cuci hidung dengan larutan garam;Berhenti merokok dan kendalikan alergi
benda-asing-hidung||Jauhkan benda kecil dan baterai kancing dari anak
deviasi-septum|Sumbatan dan sinusitis dinilai;Rujuk bila mengganggu|Pelindung wajah saat olahraga kontak
hematoma-septum|Hidung diperiksa ulang 24–48 jam untuk hematoma berulang dan infeksi|Pelindung wajah;Periksa septum setelah setiap benturan hidung
fraktur-nasal|Bentuk hidung dinilai setelah 3–5 hari saat bengkak turun;Septum diperiksa|Pelindung wajah saat olahraga;Sabuk pengaman
tinitus||Lindungi telinga dari bising;Kurangi kafein dan stres bila memicu
tortikolis|Gerak leher dinilai dalam 1–2 minggu;Bayi: fisioterapi dan bentuk kepala|Posisi tidur dan kerja yang baik;Pemanasan sebelum aktivitas
vcd|Terapi wicara dan pencetus dinilai;Laringoskopi ulang bila perlu|Kendalikan refluks, alergi, dan stres;Teknik napas laring
labirinitis|Pendengaran dan keseimbangan dinilai dalam beberapa minggu|Obati otitis media sampai tuntas;Lengkapi vaksin
delirium|Perhatian dan kesadaran dinilai tiap hari sampai pulih;Nilai kognisi beberapa minggu setelah pulang|Orientasi, kacamata, dan alat bantu dengar tersedia;Tidur malam cukup, minum cukup, dan mobilisasi dini;Hindari benzodiazepin dan antikolinergik|l:Penyebab sering infeksi, obat, retensi urine, atau konstipasi
gangguan-mental-organik|Penyakit dasar dan gejala jiwa dinilai bersamaan;Tinjau obat yang memicu|Kendalikan penyakit saraf, endokrin, dan ginjal;Cegah cedera kepala|l:Mulai psikotropika dengan dosis paling rendah
gangguan-alkohol|Konsumsi alkohol, fungsi hati, dan suasana hati dinilai tiap kunjungan;Rencana pencegahan kambuh ditinjau|
gangguan-opioida|Kepatuhan terapi substitusi dan kekambuhan dinilai;Skrining HIV, hepatitis B, dan hepatitis C berkala|Resep opioid sesingkat mungkin;Edukasi overdosis dan ketersediaan nalokson;Layanan pengurangan dampak buruk|h:Jangan menghentikan opioid mendadak saat hamil
gangguan-sedativa|Penurunan dosis dipantau tiap 1–2 minggu;Nilai kecemasan, tidur, dan kejang|Batasi resep benzodiazepin 2–4 minggu;Tidak dicampur alkohol atau opioid|l:Risiko jatuh dan gangguan ingatan lebih tinggi
gangguan-stimulansia|Suasana hati, gejala psikotik, tekanan darah, dan jantung dinilai;Dukungan psikososial berkala|Edukasi dini di sekolah;Kelola tekanan teman sebaya dan stres|h:Meningkatkan risiko solusio plasenta dan bayi berat lahir rendah
gangguan-tembakau|Status merokok ditanyakan tiap kunjungan;Kontak ulang pada minggu pertama setelah berhenti|Jangan mulai merokok atau vape;Rumah dan mobil bebas asap|h:Berhenti merokok saat hamil menurunkan risiko prematur;a:Lindungi anak dari asap rokok
intoksikasi-zat-akut|Kesadaran, napas, dan irama jantung dipantau sampai stabil;Nilai risiko bunuh diri sebelum pulang|Simpan obat terkunci;Tidak mencampur zat dengan alkohol
penggunaan-merugikan|Pola penggunaan dan dampaknya dinilai tiap kontrol;Naikkan ke layanan adiksi bila berlanjut|Skrining singkat dan nasihat di layanan primer;Kenali pemicu
putus-zat|Tanda putus zat dinilai dengan skala yang sama secara berulang;Rencana rehabilitasi setelah detoksifikasi|Turunkan dosis bertahap dengan pengawasan;Jangan berhenti mendadak dari alkohol atau benzodiazepin
putus-zat-delirium|Tanda vital, elektrolit, dan kesadaran dipantau ketat;Terapi adiksi dilanjutkan setelah pulih|Peminum berat yang akan berhenti atau dirawat perlu pencegahan putus alkohol;Tiamin pada pasien berisiko
gangguan-psikotik|Gejala, kepatuhan, berat badan, gula darah, dan lipid dinilai;Pantau gejala ekstrapiramidal|Deteksi dini pada remaja dengan perubahan perilaku;Hindari ganja dan zat lain|h:Obat ditinjau bersama psikiater sebelum hamil
skizoafektif||Obat diteruskan walau gejala mereda;Kenali tanda awal kambuh bersama keluarga;Hindari zat adiktif
skizofrenia-komorbid||Skrining berat badan, gula darah, dan lipid berkala;Bantu berhenti merokok;Obat jangka panjang sesuai pilihan pasien
bipolar||Tidur teratur dan obat tidak dihentikan sendiri;Kenali tanda awal mania dan depresi;Hindari antidepresan tunggal|h:Hindari valproat pada perempuan yang dapat hamil
depresi-berat||Lanjutkan antidepresan beberapa bulan setelah membaik;Aktivitas fisik dan dukungan sosial;Batasi akses ke obat dalam jumlah besar|l:Pantau natrium pada pengguna SSRI;a:Pantau pikiran bunuh diri pada awal SSRI
depresi-resisten|Diagnosis, kepatuhan, dan dosis ditinjau ulang;Risiko bunuh diri dinilai tiap kunjungan|Obati episode pertama sampai tuntas;Atasi hipotiroid, alkohol, dan gangguan tidur
fobia|Kemajuan latihan paparan dinilai berkala;Nilai penghindaran dan dampaknya|Hadapi situasi secara bertahap sejak dini;Jangan mendukung penghindaran terus-menerus
panik|Frekuensi serangan dan penghindaran dinilai tiap 2–4 minggu;Tinjau obat setelah membaik|Kurangi kafein;Latihan napas dan mengenali gejala yang tidak berbahaya
gad||Aktivitas fisik, tidur cukup, dan batasi kafein;Latihan relaksasi dan pemecahan masalah;Hindari benzodiazepin jangka panjang
campuran-cemas-depresi|Gejala dinilai dengan kuesioner yang sama tiap kunjungan;Naikkan terapi bila menetap|Dukungan sosial saat tekanan hidup;Tidur dan aktivitas fisik teratur
ocd|Waktu yang habis untuk ritual dinilai berkala;Respons obat dinilai setelah 8–12 minggu|Tidak dapat dicegah;Keluarga tidak ikut menjalankan ritual pasien
ptsd|Gejala dinilai setelah 4 minggu dan berkala;Nilai penggunaan zat dan risiko bunuh diri|Dukungan psikologis awal setelah trauma;Hindari debriefing paksa dan benzodiazepin|a:Anak dapat menunjukkan gejala lewat permainan dan perilaku mundur
somatoform|Kunjungan terjadwal dengan dokter yang sama;Fungsi sehari-hari lebih penting daripada jumlah gejala|Akui bahwa keluhan nyata;Batasi pemeriksaan berulang tanpa indikasi
gangguan-makan|Berat badan, tanda vital, elektrolit, dan EKG dipantau tenaga kesehatan;Nilai suasana hati dan pikiran bunuh diri|Hindari komentar tentang bentuk tubuh;Kenali perubahan pola makan sejak dini|a:Remaja perlu terapi yang melibatkan keluarga
gangguan-jiwa-nifas|Skrining depresi pada kunjungan nifas dan imunisasi bayi;Nilai pikiran menyakiti diri atau bayi|Dukungan keluarga dan istirahat ibu;Rencana khusus bagi ibu dengan riwayat depresi atau bipolar|m:Beberapa SSRI dapat dipakai saat menyusui atas anjuran dokter
gangguan-kepribadian|Rencana krisis ditinjau berkala;Hubungan terapi yang konsisten dengan batas jelas|Lingkungan masa kanak yang aman;Tangani trauma dan kekerasan sejak dini
identitas-gender|Kesejahteraan psikologis dan dukungan keluarga dinilai;Skrining depresi dan risiko bunuh diri|Penekanan ada pada mencegah stigma, perundungan, dan isolasi;Layanan yang menghormati pasien
preferensi-seksual|Distres, fungsi, dan risiko merugikan orang lain dinilai psikiater;Terapi psikologis berkala|Cari bantuan sejak dini bila dorongan berisiko merugikan orang lain;Lindungi anak dan orang yang rentan
disabilitas-intelektual|Kemandirian, sekolah, dan kesehatan umum dinilai berkala;Skrining penglihatan, pendengaran, dan kejang|Skrining hipotiroid bayi baru lahir;Yodium dan gizi cukup saat hamil;Hindari alkohol selama hamil;Imunisasi lengkap
gangguan-bicara-khas|Perkembangan bahasa dinilai tiap 3–6 bulan;Pendengaran diperiksa sejak awal|Sering mengajak bicara dan membaca bersama;Batasi layar pada anak kecil
gangguan-belajar-khas|Kemajuan membaca, menulis, dan berhitung dinilai bersama sekolah;Nilai kepercayaan diri anak|Kenali kesulitan sejak kelas awal;Periksa penglihatan dan pendengaran
gangguan-motorik-khas|Keterampilan motorik dinilai tiap 6 bulan;Latihan okupasi sesuai tugas sehari-hari|Beri kesempatan bermain aktif sejak dini;Hindari mengejek kecanggungan anak
gangguan-perkembangan-campuran|Bahasa, motorik, dan belajar dinilai terpadu;Rencana terapi disesuaikan tiap semester|Skrining perkembangan di posyandu;Stimulasi sesuai usia
autisme|Komunikasi, perilaku, tidur, dan makan dinilai berkala;Dukungan orang tua dan sekolah|Tidak dapat dicegah dan tidak disebabkan vaksin;Deteksi dini usia 18–24 bulan mempercepat terapi
adhd|Gejala di rumah dan sekolah dinilai tiap kontrol;Pengguna stimulan: tinggi, berat, nadi, dan tekanan darah|Jadwal harian teratur dan tidur cukup;Hindari rokok dan alkohol saat hamil
gangguan-tingkah-laku|Perilaku, keamanan, dan prestasi sekolah dinilai;Skrining ADHD dan depresi|Pola asuh konsisten tanpa kekerasan;Tangani kekerasan di rumah sejak dini
gangguan-emosional-anak|Kecemasan dan kehadiran di sekolah dinilai;Libatkan orang tua dalam terapi|Rutinitas yang aman;Kembali ke sekolah sesegera mungkin
disfungsi-seksual-nonorganik|Kepuasan dan hubungan pasangan dinilai;Tinjau obat yang mengganggu fungsi seksual|Komunikasi terbuka dengan pasangan;Kelola stres dan depresi
gaduh-gelisah-organik|Tanda vital dan penyebab dicari berulang;Kesadaran dipantau setelah obat penenang|Atasi nyeri, hipoksia, retensi urine, dan hipoglikemia sejak dini;Lingkungan tenang|l:Dosis penenang paling rendah
snm|CK, fungsi ginjal, dan suhu dipantau sampai normal;Tunda antipsikotik dan mulai lagi dengan sangat hati-hati|Naikkan antipsikotik perlahan;Cegah dehidrasi;Catat riwayat ini di rekam medis
acute-stress-disorder|Nilai ulang dalam 4 minggu untuk PTSD;Tidur dan fungsi harian dinilai|Rasa aman dan dukungan segera setelah kejadian;Hindari alkohol dan obat tidur
gangguan-waham|Kepatuhan dan dampak waham dinilai;Nilai risiko terhadap orang yang menjadi sasaran|Tidak ada pencegahan khusus;Bangun kepercayaan tanpa membantah atau membenarkan waham|l:Periksa pendengaran dan penglihatan
gangguan-disosiatif|Frekuensi episode dan stresor dinilai;Singkirkan epilepsi bila gambaran berubah|Terapi dini setelah trauma;Hindari pemeriksaan berulang yang tidak perlu
adiksi-game|Jam bermain, tidur, dan sekolah dinilai tiap kontrol;Skrining depresi dan ADHD|Batas waktu layar yang disepakati;Kegiatan luring bersama keluarga;Gawai di luar kamar tidur
veruka|Lesi dinilai tiap 2–4 minggu|Jangan memencet atau menggaruk;Alas kaki di kamar mandi umum
moluskum|Lesi baru dinilai 4–8 minggu|Jangan berbagi handuk;Tutup lesi saat berenang|a:Pada anak sering sembuh sendiri;h:Pada dewasa dengan lesi luas periksa HIV
phn|Nyeri dan tidur dinilai tiap 2–4 minggu|
rubela|Kontak hamil dilacak;Bayi terpapar dievaluasi|
hfmd|Minum, demam, dan tanda saraf dinilai 24–48 jam|Cuci tangan dan bersihkan mainan;Tidak sekolah sampai demam hilang|a:Mengantuk, muntah, atau gemetar perlu rujuk
selulitis|Tandai tepi merah lalu nilai 24–48 jam|Obati jamur kaki;Rawat luka;Kendalikan bengkak tungkai|l:Kulit kering dilembapkan
eritrasma|Lesi dinilai 2–4 minggu|Jaga lipatan kering;Berat badan sehat
tb-kutis|Respons OAT dinilai bulanan|Obati TB paru;Periksa kontak
reaksi-kusta|Saraf, mata, dan kekuatan dinilai tiap 1–2 minggu|MDT diselesaikan;Kenali nyeri saraf sejak dini|h:Reaksi dapat muncul saat hamil dan nifas
skarlatina|Demam dan urine dinilai setelah 2 minggu|Antibiotik dihabiskan;Jangan berbagi alat makan
tinea-lain|Lesi dinilai 2–4 minggu;Kuku dinilai 3–6 bulan|Jaga kering;Jangan berbagi sepatu;Obati anggota keluarga
mikosis-sistemik|Kadar obat, hati, dan pencitraan dinilai|Obati HIV;Masker saat pajanan tanah atau kotoran burung
skabies-krustosa|Tungau diperiksa ulang tiap minggu|Isolasi kontak;Semua kontak diobati;Cuci linen panas
dermatitis-kontak|Kulit dinilai 1–2 minggu;Uji tempel bila berulang|Hindari pemicu;Sarung tangan dan pelembap saat bekerja
dermatitis-atopik|Gatal, tidur, dan infeksi dinilai 2–4 minggu|Pelembap setiap hari;Mandi singkat air suam;Hindari wol dan sabun keras|a:Lokasi berubah menurut usia, pipi pada bayi dan lipatan pada anak
dermatitis-stasis|Kulit dan luka tungkai dinilai|Stoking kompresi;Tinggikan tungkai;Pelembap
liken-simpleks|Gatal dan ketebalan dinilai 4 minggu|Hentikan garuk;Tutup lesi saat tidur;Kelola stres
napkin-eczema|Dinilai 3–5 hari dan jamur bila menetap|Ganti popok sering;Krim pelindung;Bersihkan dengan air|a:Bintik satelit mengarah ke Candida
pitiriasis-alba||Pelembap;Tabir surya agar warna tidak makin kontras
psoriasis|Luas lesi, sendi, dan tekanan darah dinilai|Hindari luka, rokok, dan alkohol;Jangan menghentikan steroid oral mendadak|h:Hindari metotreksat dan retinoid oral
dermatitis-seboroik||Sampo antijamur berkala;Kelola stres dan tidur
pitiriasis-rosea||Tidak dapat dicegah;Hindari sabun keras dan panas|h:Pada awal kehamilan konsultasikan ke dokter
eritroderma|Suhu, cairan, dan infeksi dipantau tiap hari|Kendalikan psoriasis dan eksim;Hindari obat pemicu
hidradenitis|Nyeri, nanah, dan suasana hati dinilai|Berhenti merokok;Berat badan sehat;Pakaian longgar
rosasea|Kemerahan dan mata dinilai 6–12 minggu|Tabir surya;Hindari pemicu panas, pedas, dan alkohol;Hindari steroid wajah
miliaria||Ruang sejuk;Pakaian katun longgar;Hindari membedong tebal
hiperhidrosis|Respons dinilai 4–8 minggu|Tidak dapat dicegah;Pakaian menyerap keringat;Cari tiroid bila baru muncul
akne-sedang-berat|Dinilai 8–12 minggu;Isotretinoin: tes hamil, lipid, dan hati|Jangan memencet;Produk nonkomedogenik;Hindari krim steroid|h:Isotretinoin dilarang saat hamil karena menyebabkan cacat janin
xerosis|Kulit dinilai 2–4 minggu|Mandi singkat air suam;Pelembap dalam 3 menit setelah mandi|l:Penyebab gatal tersering pada lansia
penyakit-bulosa|Lepuh, infeksi, dan efek steroid dinilai|Tidak dapat dicegah;Tinjau obat pemicu;Vaksin sesuai anjuran
sjs-ten|Mata, kulit, dan cairan dipantau;Mata diperiksa jangka panjang|Obat penyebab dihindari seumur hidup;Skrining HLA-B*15:02 sebelum karbamazepin pada orang Asia
urtikaria-kronik|Skor gatal 7 hari dinilai 2–4 minggu|Hindari OAINS bila memicu;Kelola stres dan panas
angioedema|Jalan napas dan pemicu dinilai|Hentikan ACE-inhibitor selamanya bila penyebabnya;Pena epinefrin bila alergi
dishidrosis||Hindari iritan dan nikel;Kelola stres dan keringat tangan
morfea|Lesi dan pergerakan sendi dinilai 3–6 bulan|Tidak dapat dicegah;Terapi dini mencegah kaku sendi|a:Lesi pada wajah atau tungkai dapat mengganggu pertumbuhan
iktiosis|Kulit, infeksi, dan pertumbuhan dinilai|Tidak dapat dicegah;Pelembap harian;Hindari kepanasan
klavus||Sepatu yang pas;Bantalan pada titik tekanan;Periksa kaki pada diabetes
liken-planus|Lesi mulut diperiksa tiap 6–12 bulan|Tidak dapat dicegah;Tinjau obat pemicu;Tes hepatitis C pada lesi mulut
granuloma-anulare|Dinilai bila menyebar|Tidak dapat dicegah;Periksa gula darah pada lesi luas
erupsi-obat|Kulit, demam, dan darah dinilai;Riwayat alergi dicatat|Hindari obat penyebab;Kartu alergi obat;Tanyakan alergi sebelum resep
vitiligo|Foto lesi tiap 3–6 bulan;Skrining tiroid|Tidak dapat dicegah;Tabir surya dan hindari luka
melasma|Dinilai 8–12 minggu|Tabir surya tiap hari;Hindari krim pemutih bermerkuri|h:Sering memudar setelah melahirkan, hidrokuinon ditunda
albinisme|Kulit dan mata diperiksa tiap tahun|Tidak dapat dicegah;Tabir surya, topi, dan kacamata sejak bayi
pih|Dinilai 2–3 bulan|Obati jerawat dini;Jangan menggaruk;Tabir surya
tumor-epitel-jinak|Foto bila berubah|Lindungi dari matahari;Periksakan bila berdarah atau cepat tumbuh
kista-epidermal|Dinilai bila merah atau nyeri|Jangan memencet;Eksisi saat tidak meradang
kanker-kulit-nonmelanoma|Kulit seluruh tubuh diperiksa tiap 6–12 bulan|Tabir surya dan pakaian tertutup;Luka lebih dari 4 minggu diperiksa
xantoma|Lipid dan lesi dinilai|Kendalikan kolesterol dan trigliserida;Skrining keluarga
limfangioma|Ukuran dan infeksi dinilai|Tidak dapat dicegah;Infeksi dicegah dengan menjaga kulit di atas lesi tetap utuh
angiosarkoma|Pencitraan lokal dan paru berkala|Kendalikan limfedema;Lebam wajah atau kepala yang menetap diperiksa|l:Lebam kulit kepala tanpa benturan perlu biopsi
nevus|Foto dan kriteria ABCDE tiap tahun|Tabir surya;Laporkan tahi lalat yang berubah
melanoma|Kulit dan kelenjar tiap 3–12 bulan|Hindari terbakar matahari;Periksa telapak dan kuku
alopesia-areata|Pertumbuhan rambut dinilai 3 bulan|Tidak dapat dicegah;Dukungan psikologis|a:Perhatikan ejekan di sekolah
alopesia-androgenik|Foto kulit kepala 6–12 bulan|Tidak dapat dicegah;Terapi dini lebih berhasil|h:Perempuan hamil tidak boleh memegang tablet finasterid yang pecah
telogen-effluvium|Dinilai 3–6 bulan;Hemoglobin, feritin, dan TSH bila perlu|Gizi dan protein cukup;Hindari diet ekstrem
vulnus-penetratum|Luka, saraf, dan infeksi dinilai 24–48 jam|Benda menancap jangan dicabut sebelum di RS;Status tetanus lengkap
trauma-dingin|Jaringan dan rasa dinilai 24–72 jam|Pakaian berlapis kering;Jangan menggosok kulit beku
akne-scar||Obati jerawat dini;Jangan memencet;Tabir surya
forensik-luka||Dokumentasi awal yang lengkap;Rujukan ke layanan perlindungan bila ada kekerasan
kejahatan-seksual|Tes HIV, sifilis, dan hepatitis sesuai jadwal;Dukungan psikologis berulang|Profilaksis HIV dalam 72 jam;Kontrasepsi darurat dalam 5 hari;Hubungkan dengan layanan SAPA 129|a:Anak didampingi petugas terlatih dan tidak ditanyai berulang
luka-tembak|Luka, nadi, dan saraf dinilai berkala|Senjata disimpan terkunci dan terpisah dari peluru
barotrauma|Telinga, paru, dan saraf dinilai|Naik perlahan saat menyelam dan jangan menahan napas;Tidak menyelam saat pilek
trauma-suhu|Kulit, ginjal, dan elektrolit dinilai|Minum dan jeda di tempat teduh saat panas;Jauhkan air panas dari anak|l:Lansia dan bayi paling rentan cuaca ekstrem
asfiksia|Kesadaran dan fungsi saraf dinilai setelah selamat|Pasang detektor dan ventilasi untuk karbon monoksida;Bayi tidur telentang
tenggelam|Napas dipantau minimal 6–8 jam;Fungsi saraf dinilai|
toksikologi-forensik|Hasil laboratorium dan rantai barang bukti ditinjau|Simpan racun dan obat terkunci;Tolak minuman yang tidak jelas
pemeriksaan-jenazah||Alat pelindung diri lengkap;Jenazah infeksius ditangani sesuai protokol
diagnosis-kematian||Periksa tanda pasti kematian sebelum menerbitkan surat;Lapor kematian tidak wajar
pengguguran-kandungan|Perdarahan, infeksi, dan suasana hati dinilai 1–2 minggu;Kontrasepsi dibahas|Kontrasepsi efektif;Layanan aman sesuai peraturan
forensik-kematian|Hasil autopsi dan laboratorium dilaporkan ke penyidik;Keluarga didampingi|Kematian mendadak pada usia muda: skrining jantung keluarga
kematian-bayi-forensik|Dukungan berduka keluarga;Evaluasi penyakit bawaan bagi kehamilan berikutnya|Bayi tidur telentang di alas rata tanpa bantal;Hindari asap rokok
identifikasi-forensik|Data ante mortem dan post mortem dicocokkan ulang sebelum diserahkan|Simpan rekam gigi dan sidik jari;Data keluarga tersedia
apendisitis|Luka operasi dan demam dinilai dalam 7–10 hari;Nyeri atau demam setelah pulang: pikirkan abses|Tidak ada pencegahan yang terbukti;Perforasi dicegah dengan datang dini saat nyeri pindah ke kanan bawah|a:Anak balita lebih sering datang sudah perforasi;h:Nyeri dapat lebih ke atas karena rahim membesar;l:Gejala sering samar
sumbing|Berat badan dan cara minum dinilai sejak lahir;Pendengaran, bicara, dan gigi dipantau sampai remaja|Asam folat sebelum hamil;Hindari rokok, alkohol, dan obat teratogenik saat hamil|a:Botol khusus dan posisi tegak saat minum
anomali-kraniofasial|Jalan napas, makan, pendengaran, dan perkembangan dinilai berkala|Hindari obat teratogenik saat hamil;Konseling genetik|a:Rahang kecil dapat menyumbat napas saat telentang
ulkus-mulut||Sikat gigi lembut dan perbaiki gigi tajam;Cukupi zat besi, folat, dan B12;Kelola stres
glositis|Lidah dan status gizi dinilai setelah 2–4 minggu;Hemoglobin dan B12 diulang bila kurang|Makanan cukup zat besi, folat, dan B12;Hindari iritan seperti rokok
leukoplakia|Lesi difoto dan dinilai ulang 2 minggu setelah iritan dihentikan;Biopsi bila menetap, lalu kontrol berkala|Berhenti merokok, menyirih, dan alkohol;Perbaiki gigi yang mengiritasi
angina-ludwig|Jalan napas dipantau ketat;Gigi penyebab dituntaskan setelah infeksi reda|Rawat gigi berlubang dan sakit gigi sejak dini;Kendalikan gula darah
karies-gigi|Periksa gigi tiap 6 bulan;Tambalan dan lubang baru dinilai|
infeksi-gusi|Perdarahan dan kedalaman saku gusi dinilai setelah pembersihan karang|Sikat gigi dua kali sehari dan bersihkan sela gigi;Berhenti merokok;Kendalikan diabetes|h:Gusi lebih mudah berdarah saat hamil dan aman dibersihkan
tumor-mulut|Rongga mulut dan leher diperiksa berkala setelah terapi;Gizi dan kemampuan menelan dinilai|Berhenti merokok, menyirih, dan alkohol;Sariawan lebih dari 3 minggu diperiksa
atresia-esofagus|Menelan, refluks, dan penyempitan sambungan dinilai berkala|Tidak dapat dicegah;Kecurigaan muncul dari polihidramnion saat hamil|a:Bayi yang berbusa dan tersedak saat minum pertama jangan diberi minum lagi
akalasia|Gejala menelan dan berat badan dinilai setelah tindakan;Endoskopi bila kambuh|Tidak dapat dicegah;Makan perlahan dan tidur dengan kepala tinggi mencegah aspirasi
esofagitis-refluks|Gejala dinilai setelah 4–8 minggu terapi;Endoskopi bila ada tanda bahaya|Turunkan berat badan;Tidak berbaring 2–3 jam setelah makan;Berhenti merokok
esofagitis-korosif|Penyempitan esofagus dinilai dalam beberapa minggu;Endoskopi jangka panjang karena risiko kanker|Simpan pembersih dan cairan aki dalam wadah asli dan terkunci|a:Jangan memindahkan cairan pembersih ke botol minuman
varises-esofagus||Hindari alkohol dan OAINS;Beta-bloker nonselektif atau ligasi sesuai anjuran;Obati hepatitis B dan C
ruptur-esofagus|Demam, nyeri dada, dan kebocoran dinilai dengan pencitraan|Hindari muntah paksa;Endoskopi oleh tenaga terlatih
kanker-esofagus|Menelan, berat badan, dan kekambuhan dinilai berkala|Berhenti merokok dan alkohol;Hindari minuman sangat panas;Kendalikan refluks
hernia-inguinal|Luka dan kekambuhan dinilai setelah operasi;Benjolan yang nyeri dan tidak bisa masuk adalah darurat|Obati batuk kronik dan konstipasi;Teknik mengangkat yang benar|a:Pada bayi perlu operasi dini karena mudah terjepit
hernia-hiatus|Gejala refluks dan anemia dinilai|Berat badan sehat;Porsi makan kecil dan tidak langsung berbaring
hernia-umbilikalis|Anak: ukuran dinilai berkala sampai sekitar 4–5 tahun;Dewasa: rujuk karena mudah terjepit|Jangan ditempel koin;Dewasa: turunkan berat badan dan kendalikan asites
peritonitis|Demam, nyeri, dan abses dinilai setelah operasi|Obati apendisitis dan tukak lambung sejak dini;Teknik steril pada dialisis peritoneal
perforasi-usus|Luka, demam, dan asupan dinilai;Penyebab seperti tifoid atau tukak dituntaskan|Obati tifoid sampai tuntas;Hindari OAINS tanpa pelindung lambung pada risiko tinggi
malrotasi|Berat badan dan gizi dinilai, terutama bila usus dipotong|Tidak dapat dicegah;Muntah hijau pada bayi adalah darurat|a:Muntah hijau berarti rujuk segera walau bayi tampak baik
sindrom-reye|Kesadaran, amonia, dan gula darah dipantau;Perkembangan dinilai setelah pulih|
kanker-lambung|Berat badan, B12, dan gejala kambuh dinilai|Eradikasi H. pylori;Kurangi makanan asin dan asap;Berhenti merokok
ulkus-peptikum|Eradikasi H. pylori dibuktikan minimal 4 minggu setelah terapi;Endoskopi ulang pada tukak lambung|Hindari OAINS atau tambahkan PPI bila perlu;Berhenti merokok;Eradikasi H. pylori|l:Tukak dapat berdarah tanpa nyeri
stenosis-pilorik|Muntah dan kenaikan berat badan dinilai setelah operasi|Tidak dapat dicegah;Dehidrasi dicegah dengan rujukan dini saat muntah menyemprot|a:Khas usia 3–6 minggu
atresia-usus|Gizi, berat badan, dan fungsi usus dinilai berkala|Tidak dapat dicegah;Polihidramnion saat hamil menjadi petunjuk|a:Skrining sindrom Down pada atresia duodenum
meckel|Hemoglobin dan luka operasi dinilai|Tidak dapat dicegah;Buang air besar berdarah tanpa nyeri pada balita perlu diperiksa
omfalokel-gastroskisis|Gizi, pertumbuhan, dan penyakit penyerta dinilai|USG kehamilan untuk merencanakan persalinan;Hindari rokok saat hamil|a:Usus dibungkus steril dan bayi dijaga hangat sebelum rujuk
ileus-obstruksi|Buang gas, muntah, dan elektrolit dinilai;Kambuh karena perlengketan mungkin terjadi|Operasi hernia sebelum terjepit;Obat cacing pada anak sesuai program
ileus-paralitik|Suara usus, buang gas, dan kalium dinilai tiap hari|Mobilisasi dini setelah operasi;Koreksi kalium;Batasi opioid
abses-apendiks|Demam dan ukuran abses dinilai;Rencana apendektomi atau kolonoskopi ditinjau|Obati apendisitis sejak dini
tifoid-komplikasi|Tanda vital dan perut dinilai berulang;Kekambuhan dalam 2–3 minggu setelah sembuh diwaspadai|Vaksin tifoid;Air dan makanan matang;Antibiotik dihabiskan
malabsorpsi|Berat badan, zat besi, B12, folat, dan vitamin D dinilai|Diet sesuai penyebab, misalnya bebas gluten pada penyakit seliak;Obati giardiasis|a:Pantau kurva pertumbuhan
intoleransi-makanan||Baca label makanan;Batasi pemicu, bukan menghindari semua makanan;Ganti kalsium bila membatasi susu
keracunan-racun-alam|Fungsi hati, ginjal, dan saraf dipantau sesuai racun|Jangan makan jamur liar;Rendam dan masak singkong dengan benar;Hindari ikan buntal
keracunan-insektisida|Napas, sekret, dan kelemahan otot dipantau 24–96 jam;Evaluasi risiko bunuh diri|Simpan pestisida terkunci;Pakai pelindung dan jangan menyemprot melawan angin
pes|Suhu dan kelenjar dinilai;Kontak pneumonik mendapat profilaksis|Hindari kontak dengan tikus dan pinjal;Lapor dinas kesehatan
abses-hati-amuba|Demam dan nyeri dinilai dalam 3–5 hari;USG tidak perlu normal cepat|Air matang dan cuci tangan;Tuntaskan dengan obat amuba dalam usus
nafld|Berat badan, enzim hati, dan skor fibrosis dinilai tiap 1–2 tahun|Turunkan berat badan bertahap;Kurangi minuman manis;Aktif bergerak dan hindari alkohol
sirosis||Hentikan alkohol;Obati hepatitis B dan C;Vaksin hepatitis A dan B;Hindari OAINS dan obat penenang
gagal-hati|INR, gula darah, dan kesadaran dipantau ketat|Parasetamol tidak melebihi dosis;Vaksin hepatitis B;Hindari jamu yang tidak jelas
tumor-hati|Pencitraan dan AFP dinilai berkala setelah terapi|Vaksin hepatitis B sejak lahir;Obati hepatitis B dan C;USG tiap 6 bulan pada sirosis
kolelitiasis|Nyeri dan demam dinilai;Rencana operasi bila bergejala|Berat badan sehat tanpa turun terlalu cepat;Makanan berserat|h:Lebih sering saat hamil, terapi awal umumnya konservatif
atresia-biliaris|Bilirubin, gizi, dan vitamin larut lemak dinilai;Rujukan transplantasi ditinjau|Tidak dapat dicegah;Periksa bilirubin direk bila bayi kuning lebih dari 2 minggu|a:Tinja dempul adalah tanda bahaya dan hasil operasi terbaik sebelum 60 hari
kista-koledokus|Fungsi hati dan kolangitis dinilai jangka panjang|Tidak dapat dicegah;Eksisi dini mengurangi risiko kanker
kolangiokarsinoma|Bilirubin, stent, dan gizi dinilai|Obati batu saluran empedu dan cacing hati;Kendalikan kolangitis sklerosans
kanker-pankreas|Nyeri, gizi, gula darah, dan kuning dinilai|Berhenti merokok;Batasi alkohol;Diabetes baru dengan berat badan turun perlu diperiksa
divertikulitis|Nyeri dan demam dinilai 2–3 hari;Kolonoskopi setelah reda bila belum pernah|Makanan berserat dan aktif bergerak;Berhenti merokok
kolitis|Frekuensi diare dan darah dinilai;Kolonoskopi bila menetap|Air dan makanan bersih;Antibiotik hanya bila perlu
ibd|Gejala, CRP, dan anemia dinilai berkala;Kolonoskopi pengawasan setelah sekitar 8 tahun|Tidak dapat dicegah;Berhenti merokok dan hindari OAINS untuk mengurangi kambuh|h:Hamil sebaiknya saat penyakit tenang
ibs|Gejala dinilai setelah 4–8 minggu;Tanda bahaya baru mengubah diagnosis|Makan teratur dan kenali pemicu;Kelola stres;Aktivitas fisik
polip-kolon|Kolonoskopi ulang sesuai jumlah dan jenis polip|Serat cukup, berhenti merokok, dan batasi alkohol;Skrining mulai usia 45–50 tahun
kanker-kolorektal|CEA, pencitraan, dan kolonoskopi berkala sesuai stadium|
hirschsprung|Pola BAB dan tanda enterokolitis dinilai jangka panjang|Tidak dapat dicegah;Mekonium terlambat lebih dari 24–48 jam perlu diperiksa|a:Perut kembung, demam, dan diare menyemprot adalah tanda enterokolitis
nec|Perut, trombosit, dan foto dinilai berulang;Penyempitan usus diwaspadai kemudian|ASI untuk bayi prematur;Minum dinaikkan bertahap;Steroid antenatal sesuai indikasi
intususepsi|Dipantau 24–48 jam setelah reduksi karena dapat berulang|Tidak dapat dicegah;Datang segera bila anak menangis hilang timbul|a:Khas usia 6–36 bulan
atresia-ani|BAB, dilatasi, dan kontinensia dinilai;Skrining jantung, ginjal, dan tulang belakang|Tidak dapat dicegah;Periksa anus semua bayi baru lahir
proktitis|Gejala dinilai dan tes infeksi menular seksual ditinjau|Pakai kondom;Tes berkala pada kelompok berisiko
abses-perianal|Luka dinilai sampai menutup;Kambuh mengarah ke fistula|Kebersihan anus;Kendalikan gula darah;Hindari konstipasi
fistula-ani|Keluaran, nyeri, dan kontinensia dinilai|Tangani abses perianal dengan baik;Evaluasi Crohn bila berulang
fisura-ani|Nyeri dan penyembuhan dinilai 6–8 minggu|Serat dan air cukup;Jangan menahan BAB;Rendam duduk air hangat
prolaps-rektum|Kontinensia dan kekambuhan dinilai|Atasi konstipasi dan batuk kronik;Latihan dasar panggul|a:Pada anak cari cacingan, gizi buruk, dan kistik fibrosis
limfoma-gi|Endoskopi dan status H. pylori dinilai berkala|Eradikasi H. pylori;Diet bebas gluten pada penyakit seliak
gna||Obati infeksi kulit dan tenggorok streptokokus;Obati skabies dan jaga kebersihan kulit
gn-kronik|Tekanan darah, protein urine, dan laju filtrasi tiap 3–6 bulan|Kendalikan tekanan darah;Hindari OAINS;Skrining keluarga pada penyakit turunan
karsinoma-sel-renal|Pencitraan dan fungsi ginjal dinilai berkala|Berhenti merokok;Berat badan sehat;Kendalikan tekanan darah
tumor-wilms|Pencitraan perut dan dada berkala;Pantau ginjal tersisa dan efek kemoterapi|Tidak dapat dicegah;USG berkala pada sindrom berisiko|a:Jangan menekan benjolan perut berulang
aki|Kreatinin dan kalium diulang sampai stabil lalu 3 bulan kemudian|Cukup cairan saat diare atau demam;Hindari OAINS;Hentikan sementara obat tertentu saat dehidrasi sesuai anjuran|l:Tinjau kombinasi ACE-inhibitor, diuretik, dan OAINS
ckd||Kendalikan diabetes dan tekanan darah;Hindari OAINS dan jamu;Kurangi garam dan berhenti merokok
sindrom-nefrotik||Kekambuhan sering dipicu infeksi;Vaksin sesuai jadwal dan tunda vaksin hidup saat steroid dosis tinggi;Pantau protein urine di rumah
batu-saluran-kemih|Batu keluar dibuktikan dengan pencitraan;Analisis batu bila didapat|
ginjal-polikistik|Tekanan darah dan fungsi ginjal dinilai tiap tahun|Tidak dapat dicegah;Kendalikan tekanan darah dan cukup minum;Skrining keluarga
ginjal-tapal-kuda|Infeksi, batu, dan sumbatan dinilai bila bergejala|Tidak dapat dicegah;Cukup minum;Lindungi dari trauma perut
mikropenis|Pertumbuhan penis dan hormon dinilai setelah terapi|Tidak dapat dicegah;Evaluasi hormon pada bayi mencegah hipoglikemia yang terlewat|a:Evaluasi dini karena testosteron efektif pada masa bayi
hipospadia|Pancaran urine, fistula, dan kosmetik dinilai setelah operasi|Tidak dapat dicegah;Jangan disunat sebelum diperiksa karena kulup dipakai untuk perbaikan
kriptorkismus|Letak dan ukuran testis dinilai;Ajarkan periksa testis saat remaja|Tidak dapat dicegah;Operasi usia 6–18 bulan melindungi kesuburan
varikokel|Ukuran testis dan analisis sperma dinilai|Tidak dapat dicegah;Varikokel kanan mendadak perlu pencitraan|a:Remaja dipantau ukuran testisnya
hidrokel|Bayi: dinilai sampai usia 1–2 tahun;Dewasa: USG bila testis tidak teraba|Obat massal filariasis di daerah endemis;Hindari cedera skrotum
parafimosis|Warna dan bengkak glans dinilai 24 jam|Selalu kembalikan kulup setelah dibersihkan atau pemasangan kateter
spermatokel|Dinilai bila membesar atau nyeri|Tidak perlu dicegah;Periksa testis sendiri dan laporkan benjolan keras
epididimitis|Nyeri dinilai 48–72 jam;Pasangan diobati bila akibat infeksi menular seksual|Pakai kondom;Obati infeksi saluran kemih;Singkirkan torsio lebih dahulu
prostatitis|Demam dan BAK dinilai 48–72 jam;Antibiotik dihabiskan|Pakai kondom;Hindari menahan BAK;Kateter seperlunya
torsio-testis|Ukuran testis dinilai 3–6 bulan setelah operasi|Testis sebelah difiksasi;Nyeri testis mendadak datang dalam 6 jam|a:Remaja diajari bahwa nyeri testis adalah darurat
ruptur-uretra|Pancaran urine dan penyempitan dinilai jangka panjang|Sabuk pengaman dan pelindung;Jangan pasang kateter bila ada darah di meatus
ruptur-buli|Kateter, urine, dan sistografi dinilai|Kosongkan kandung kemih sebelum perjalanan;Sabuk pengaman
ruptur-ginjal|Hemoglobin, tekanan darah, dan pencitraan dinilai|Pelindung saat olahraga;Sabuk pengaman
karsinoma-urotelial|Sistoskopi berkala karena sering kambuh|Berhenti merokok;Pelindung pada pekerja cat dan bahan kimia;Darah pada urine tanpa nyeri diperiksa
tumor-testis|Penanda tumor dan pencitraan berkala|Koreksi testis tidak turun;Periksa testis sendiri;Bank sperma sebelum terapi
bph||Batasi minum malam, kafein, dan dekongestan;Kosongkan kandung kemih sebelum tidur|l:Obat alfa-bloker dapat memicu pusing saat berdiri
kanker-prostat|PSA dan efek samping terapi dinilai berkala|Berat badan sehat dan aktif;Diskusikan skrining PSA mulai usia 50 tahun
striktur-uretra|Pancaran urine dan sisa urine dinilai|Teknik kateter yang lembut;Obati gonore dan klamidia
priapismus|Fungsi ereksi dan kekambuhan dinilai|Pantau penyakit sel sabit;Pakai obat ereksi sesuai dosis;Datang bila ereksi lebih dari 4 jam
orkitis|Bengkak dan ukuran testis dinilai|Vaksin MMR;Pakai kondom
ppok|||l:Nilai teknik inhaler, kekuatan genggam, dan gizi
ards|||a:Kriteria anak memakai definisi PALICC;h:Posisi miring kiri dan target oksigen ibu lebih tinggi
sars|||h:Kelahiran prematur lebih sering bila pneumonia berat;l:Risiko perburukan paling tinggi
flu-burung|||h:Oseltamivir tetap diberikan saat hamil bila dicurigai;a:Anak sering tertular dari unggas di rumah
difteri|||a:Leher bengkak dan selaput abu-abu berarti rujuk segera;h:Antitoksin tetap diberikan bila terindikasi
faringitis-kronik|||l:Sulit menelan atau berat badan turun perlu menyingkirkan kanker
tonsilitis-kronik|||a:Tanyakan mendengkur, henti napas, dan prestasi sekolah
laringitis-akut|||a:Suara serak dengan stridor mengarah ke croup
laringitis-kronik|||l:Perokok lanjut usia dengan suara serak menetap perlu laringoskopi
abses-peritonsil|||a:Anak kecil lebih sering abses retrofaring daripada peritonsil
karsinoma-laring|||l:Nilai gizi, aspirasi, dan dukungan suara setelah terapi
karsinoma-nasofaring|||a:Dapat muncul pada remaja di daerah endemis
trakeitis|||a:Anak tampak toksik dan tidak membaik dengan epinefrin nebulisasi
bronkitis-akut|||a:Madu dapat meredakan batuk pada usia di atas 1 tahun, jangan untuk bayi;l:Singkirkan pneumonia dan gagal jantung
bronkitis-kronis|||l:Sering disertai gagal jantung sehingga sesak perlu dinilai ulang
bronkiektasis|||a:Cari fibrosis kistik, defisiensi imun, dan benda asing;h:Fisioterapi dada tetap aman saat hamil
kanker-paru|||l:Keputusan terapi berdasar kebugaran, bukan umur saja
pneumokoniosis|||l:Gejala dapat baru muncul puluhan tahun setelah pajanan
hap-vap|||l:Gejala dapat berupa bingung tanpa demam
ild|||l:Fibrosis paru idiopatik terutama di atas 60 tahun
tb-komplikasi|||a:Meningitis dan TB milier lebih sering pada balita;h:OAT lini pertama diteruskan, streptomisin dihindari
tb-laten|||a:Kontak serumah balita diprioritaskan untuk terapi pencegahan;h:Tambahkan piridoksin bila memakai isoniazid
tb-hiv|||a:Diagnosis lebih sulit karena dahak sedikit;h:ARV dan OAT tetap diberikan
tb-mdr|||h:Aminoglikosida dihindari saat hamil;a:Dosis mengikuti berat badan dan ditinjau tiap bulan
tb-ekstraparu|||a:TB kelenjar dan meningitis sering pada anak
pneumotoraks|||h:Dapat kambuh saat persalinan sehingga perlu rencana bersama
hematotoraks|||a:Tanpa riwayat trauma jelas, pikirkan kekerasan;l:Pengencer darah memperberat perdarahan
efusi-pleura|||a:Penyebab tersering pneumonia dan TB;l:Pikirkan gagal jantung dan keganasan
emfisema-paru|||l:Gizi buruk dan tulang keropos sering menyertai
empiema|||a:Hasil akhir umumnya baik bila drainase dini
ppok-stabil|||l:Pilih alat inhaler yang sanggup dipakai pasien
atelektasis|||a:Sumbatan lendir atau benda asing sering menjadi penyebab;l:Berisiko tinggi setelah operasi perut
edema-paru|||h:Pikirkan preeklamsia dan kardiomiopati peripartum;l:Diuretik dimulai hati-hati karena risiko hipotensi
infark-paru|||h:Kehamilan dan nifas meningkatkan risiko
abses-paru|||l:Aspirasi dan gigi buruk adalah pencetus utama
kistik-fibrosis|||a:Gagal tumbuh dan tinja berminyak menjadi petunjuk
tumor-mediastinum|||a:Tumor mediastinum anterior dapat menyumbat napas saat telentang
gawat-napas|||a:Napas cuping hidung dan tarikan dada adalah tanda berat;h:Saturasi ibu dijaga minimal 95%
gagal-napas|||a:Kelelahan dapat muncul tiba-tiba;h:Kadar CO2 normal pada ibu hamil lebih rendah sehingga nilai normal bisa berarti gagal napas
ohs|||h:Risiko anestesi dan persalinan lebih tinggi
flail-chest|||l:Angka kematian lebih tinggi, rawat lebih awal
kontusio-paru|||a:Dapat terjadi tanpa patah iga karena dada lentur
mikosis-paru|||h:Azol sistemik dihindari pada trimester pertama
pneumonia-parasit|||a:Batuk dengan eosinofilia pada daerah endemis mengarah ke cacing
krisis-ht|||h:ACE-inhibitor dan nitroprusid dihindari, labetalol atau nikardipin lazim dipakai;l:Penurunan terlalu cepat dapat memicu stroke
radang-jantung|||a:Miokarditis dapat tampak seperti sesak atau muntah biasa
syok|||a:Hipotensi adalah tanda lambat, nilai isi kapiler dan nadi;h:Kehilangan darah dapat tersembunyi sampai banyak;l:Beta-bloker dapat menutupi takikardia
angina|||l:Gejala dapat berupa sesak atau lelah
bradikardia|||a:Laju normal lebih tinggi menurut umur;l:Tinjau digoksin dan beta-bloker termasuk tetes mata
atrial-flutter|||h:Kardioversi dapat dilakukan bila tidak stabil
ekstrasistol|||h:Sering dan umumnya jinak saat hamil;a:Sering jinak bila hilang saat aktivitas
bbb|||l:Lebih sering akibat penuaan sistem konduksi
kor-pulmonal-akut|||h:Emboli paru adalah penyebab penting saat hamil dan nifas
hipertensi-anak|||a:Pakai tabel tekanan darah menurut usia, jenis kelamin, dan tinggi
hipertensi-penyulit|||h:Ganti ACE-inhibitor dan ARB sebelum hamil;l:Target diturunkan bertahap agar tidak jatuh
hipertensi-sekunder|||a:Penyebab ginjal paling sering;h:Aldosteronisme dan feokromositoma perlu spesialis
raynaud|||a:Bila muncul pada anak, cari lupus atau skleroderma;m:Dapat terjadi pada puting saat menyusui
trombosis-arteri|||l:Fibrilasi atrium adalah sumber tersering
koarktasio-aorta|||a:Nadi paha lemah dan syok pada minggu-minggu awal kehidupan;h:Aorta perlu dinilai sebelum hamil
subclavian-steal|||l:Aterosklerosis adalah penyebab tersering
aneurisma-aorta|||l:Nyeri perut atau punggung mendadak pada lansia harus dipikirkan;h:Pada sindrom Marfan risiko diseksi naik saat hamil
demam-reumatik|||a:Terutama usia 5–15 tahun;h:Penisilin profilaksis diteruskan saat hamil
iskemia-tungkai-akut|||l:Emboli dari fibrilasi atrium sering menjadi penyebab
pad|||l:Gejala dapat tersamar oleh artritis dan aktivitas yang sedikit
anomali-vaskular|||a:Hemangioma tumbuh cepat pada bulan pertama lalu mengecil
tromboflebitis|||h:Kehamilan meningkatkan risiko, USG dianjurkan
limfangitis|||a:Garis merah dari luka kecil perlu antibiotik segera
tvd|||h:Heparin berat molekul rendah dipilih, warfarin dihindari;m:Heparin dan warfarin dapat dipakai saat menyusui;l:Tinjau fungsi ginjal dan risiko jatuh
limfedema|||a:Bengkak tungkai sejak lahir mengarah ke penyebab bawaan
insufisiensi-vena|||h:Bengkak sering memberat, stoking kompresi membantu;l:Periksa nadi sebelum kompresi
sinkop-vasovagal|||a:Pingsan saat olahraga bukan vasovagal sampai terbukti;h:Berbaring miring kiri dan cukup minum
kad|||a:Risiko edema otak lebih tinggi, cairan diberikan hati-hati;h:Dapat terjadi pada gula darah tidak terlalu tinggi;l:Tinjau jantung saat rehidrasi
dm-tipe-lain|||a:Diabetes sebelum usia 6 bulan perlu tes genetik
kaki-diabetik|||l:Pasien sulit melihat kakinya, libatkan keluarga
hhs|||l:Dehidrasi berat dan infeksi pencetus sering terlewat;a:Mulai muncul pada remaja obesitas
diabetes-insipidus|||a:Haus dan ngompol berlebihan menjadi petunjuk;h:Dapat muncul akibat enzim plasenta dan diobati desmopresin
hiperparatiroid|||h:Kalsium tinggi berisiko bagi janin, rujuk;l:Sering tanpa gejala atau hanya bingung
hipoparatiroid|||h:Kebutuhan kalsium dan vitamin D berubah saat hamil dan menyusui
tirotoksikosis|||h:Bedakan dari peningkatan hormon sementara akibat hCG;l:Gejala bisa hanya lemas, berat badan turun, dan fibrilasi atrium
hipotiroid|||a:Skrining bayi baru lahir mencegah gangguan kecerdasan;h:Dosis levotiroksin umumnya naik sejak awal hamil;l:Mulai dosis rendah bila ada penyakit jantung
goiter|||h:Kebutuhan yodium meningkat;a:Gondok pada anak sekolah menandai kekurangan yodium
tiroiditis|||m:Tiroiditis pascapersalinan muncul dalam 1 tahun setelah melahirkan
cushing|||a:Gemuk disertai tinggi badan berhenti bertambah
krisis-adrenal|||a:Bayi dengan kelamin ambigu dan muntah perlu dipikirkan hiperplasia adrenal
addison|||h:Dosis steroid dinaikkan saat persalinan
hipogonadisme|||l:Gejala tidak spesifik, periksa testosteron pagi dua kali
nodul-tiroid|||a:Risiko ganas pada anak lebih tinggi daripada dewasa;h:Biopsi boleh dilakukan, pemindaian radioaktif tidak
kanker-tiroid|||h:Radioyodium dilarang saat hamil dan menyusui
defisiensi-vitamin|||a:Vitamin A dosis program diberikan Februari dan Agustus;h:Vitamin A dosis tinggi dihindari saat hamil;l:B12 sering kurang
defisiensi-mineral|||a:Kekurangan zink memperlama diare;h:Kebutuhan besi dan yodium meningkat
porfiria|||h:Serangan dapat dipicu perubahan hormon
obesitas|||h:Kenaikan berat hamil dibatasi sesuai IMT awal;l:Jaga massa otot saat menurunkan berat badan
sindrom-metabolik|||a:Sudah dapat muncul pada remaja obesitas;h:Meningkatkan risiko diabetes gestasional
prediabetes|||h:Skrining gula darah sejak awal hamil;a:Skrining pada anak obesitas dengan riwayat keluarga
toksoplasmosis|||h:Infeksi saat trimester pertama jarang menular tetapi lebih berat bagi janin;a:Bayi kongenital perlu pemeriksaan mata
duh-tubuh-genital|||a:Pada anak pikirkan benda asing atau kekerasan seksual;h:Obati karena berisiko ketuban pecah dini
kondiloma|||h:Podofilin dilarang saat hamil, krioterapi dapat dipakai;a:Pikirkan kekerasan seksual
vaginitis|||h:Krim azol topikal 7 hari untuk kandida;a:Sebelum pubertas penyebab tersering iritasi;l:Atrofi setelah menopause dapat menyerupai infeksi
servisitis|||h:Azitromisin dipakai untuk klamidia, doksisiklin dihindari
lgv|||h:Doksisiklin diganti makrolida
abortus|||h:Berikan anti-D bila ibu Rh negatif sesuai pedoman
kehamilan-ektopik|||h:Berikan anti-D bila ibu Rh negatif sesuai pedoman;m:Metotreksat tidak diberikan saat menyusui
hipertensi-kehamilan|||m:Nifedipin dan enalapril lazim dipakai saat menyusui
eklamsia|||m:Kejang masih dapat terjadi pada masa nifas
preeklamsia|||m:Tekanan darah diperiksa pada 1–2 minggu nifas
dmg|||m:Menyusui menurunkan risiko diabetes, tes toleransi glukosa 6–12 minggu nifas
persalinan-preterm|||a:Bayi prematur perlu kehangatan, ASI, dan metode kanguru
kpd|||a:Bayi dipantau tanda sepsis 48 jam
hpp|||m:Kehilangan darah banyak dapat menunda produksi ASI
infeksi-nifas|||m:Umumnya ibu tetap dapat menyusui selama terapi
gemelli|||a:Lahir prematur dan berat rendah lebih sering
pjt|||a:Periksa gula darah bayi setelah lahir
tromboflebitis-kehamilan|||m:Heparin dan warfarin tidak menghalangi menyusui
prolaps-organ-panggul|||l:Pesarium dan estrogen vagina menjadi pilihan tanpa operasi
malformasi-genital|||a:Nyeri siklik tanpa haid pada remaja mengarah ke sumbatan;h:Risiko prematur dan letak sungsang meningkat
polip-serviks|||h:Umumnya dibiarkan selama hamil bila tidak bergejala;l:Setelah menopause perlu diperiksa patologi
endometriosis|||a:Nyeri haid berat pada remaja jangan dianggap biasa;h:Gejala sering mereda saat hamil
menopause|||l:Terapi hormon baru setelah usia 60 tahun umumnya dihindari
pcos|||a:Diagnosis pada remaja menunggu 2–3 tahun setelah haid pertama;h:Risiko diabetes gestasional lebih tinggi
kanker-serviks|||h:Pap smear dan kolposkopi aman, kuretase endoserviks dihindari;l:Skrining dapat dihentikan sesuai riwayat hasil negatif
kanker-endometrium|||l:Perdarahan setelah menopause adalah tanda utama
kanker-ovarium|||a:Tumor sel germinal lebih sering pada remaja;l:Kembung dan cepat kenyang sering disangka maag
kista-ovarium|||h:Kista korpus luteum biasanya hilang setelah trimester pertama;l:Kista setelah menopause perlu CA-125;a:Torsi dapat terjadi pada anak
torsi-ruptur-kista|||h:Torsi lebih sering pada trimester pertama
bendungan-asi|||m:Teruskan menyusui, kompres dingin, dan hindari memompa berlebihan
puting|||m:Perbaiki pelekatan, oleskan ASI, dan tetap menyusui
fam|||a:Benjolan payudara tersering pada remaja;h:Dapat membesar saat hamil
kanker-payudara|||h:Benjolan lebih dari 2 minggu saat hamil tetap diperiksa USG;l:Tetap perlu SADANIS;m:Benjolan yang tidak hilang setelah menyusui diperiksa
ginekomastia|||a:Pada bayi dan remaja umumnya sementara;l:Sering akibat obat
infertilitas|||l:Kesuburan menurun nyata setelah usia 35 tahun
disfungsi-ereksi|||l:Nitrat tidak boleh digabung dengan penghambat PDE5
vulvitis|||a:Sebelum pubertas sering akibat iritasi dan cacing kremi;l:Lichen sklerosus perlu dipikirkan
hematoma-vulva|||a:Cedera terjatuh mengangkang, cocokkan cerita dengan luka
dismenore-primer|||a:Remaja boleh memakai OAINS saat haid;h:Tidak relevan saat hamil, nyeri perut perlu dicari sebab lain
pms|||a:Remaja dinilai juga untuk depresi
tth|||a:Hindari aspirin pada anak;h:Parasetamol adalah pilihan utama;l:Nyeri kepala baru setelah 50 tahun perlu menyingkirkan arteritis temporal
kejang-neonatus|||a:Gerakan dapat halus seperti mengecap atau mengayuh
ensefalitis|||a:Imunisasi JE diberikan sesuai program daerah;h:Asiklovir dapat diberikan saat hamil
malaria-serebral|||a:Hipoglikemia sering, periksa gula darah berulang;h:Artesunat intravena diberikan pada semua trimester bila berat
tetanus|||h:Imunoglobulin dan vaksin tetanus dapat diberikan;l:Kekebalan menurun sehingga perlu booster
toksoplasmosis-serebral|||h:Pirimetamin dihindari trimester pertama atas keputusan spesialis
hiv-anak|||a:Tes virologi untuk usia di bawah 18 bulan
mielitis|||a:Pemulihan pada anak bervariasi dan perlu rehabilitasi dini
poliomielitis|||a:Imunisasi tetes dan suntik lengkap;l:Sindrom pascapolio dapat muncul puluhan tahun kemudian
rabies|||a:Anak sering tidak melaporkan gigitan;h:Vaksin dan serum tetap diberikan saat hamil
koma|||a:Pikirkan hipoglikemia, kejang, dan kekerasan;l:Tinjau obat penenang dan insulin
cluster-headache|||h:Oksigen adalah pilihan aman saat hamil
tia|||l:Risiko stroke tinggi dalam 48 jam pertama;h:Kehamilan dan nifas meningkatkan risiko
perdarahan-intraserebral|||l:Angiopati amiloid sering pada lansia;h:Pikirkan eklamsia
sah|||h:Aneurisma ditangani sesuai alasan bedah saraf, bukan ditunda karena hamil
vertigo-sentral|||l:Pusing mendadak dengan jalan goyah adalah stroke sampai terbukti bukan
gangguan-gerak-lain|||a:Korea dapat menandai demam reumatik;l:Diskinesia akibat obat lebih sering
kejang|||a:Kejang demam sederhana umumnya jinak;h:Setelah 20 minggu pikirkan eklamsia;l:Stroke adalah penyebab tersering
sklerosis-multipel|||h:Kambuh berkurang saat hamil dan naik setelah melahirkan;m:Obat dipilih bersama dokter
als|||l:Rencana gizi dan napas dibicarakan sejak dini
transeksi-spinal|||a:Cedera dapat terjadi tanpa kelainan foto;h:Waspadai disrefleksia otonom saat persalinan
sindrom-kauda-ekuina|||h:Hernia besar dapat terjadi saat hamil, MRI tanpa kontras boleh
kandung-kemih-neurogenik|||a:Kateter berkala bersih dapat dimulai sejak bayi
mielopati|||l:Penyebab tersering adalah spondilosis leher, sering dikira penuaan
kompresi-medula-akut|||l:Riwayat kanker dengan nyeri punggung adalah tanda bahaya
sindrom-radikular|||h:Utamakan parasetamol dan fisioterapi;l:Pikirkan herpes zoster
hematoma-epidural|||a:Anemia dapat terjadi pada bayi karena kepala relatif besar
hematoma-subdural|||a:Pada bayi cari tanda kekerasan;l:Dapat muncul berminggu-minggu setelah benturan ringan
trauma-medula-spinalis|||a:Imobilisasi dengan ganjal di bawah bahu balita;h:Miringkan ke kiri setelah imobilisasi
fraktur-basis-kranii|||a:Kebocoran cairan hidung setelah jatuh harus dirujuk
neuropati-simetris|||l:Kekurangan B12 dan obat menjadi penyebab yang dapat diperbaiki
gbs|||a:Anak dapat menolak berjalan karena nyeri;h:Imunoglobulin intravena dapat dipakai
krisis-miastenik|||h:Magnesium sulfat dihindari karena memperberat kelemahan
krisis-kolinergik|||a:Pertimbangkan pestisida yang tertelan
mci|||l:Tidak semua berlanjut menjadi demensia
neuropati-diabetik|||l:Mulai dosis rendah, risiko jatuh tinggi;h:Pregabalin dan duloksetin perlu pertimbangan spesialis
tremor-esensial|||l:Beta-bloker dapat memicu bradikardia dan hipotensi
gangguan-alkohol|||h:Tidak ada batas aman alkohol saat hamil;l:Batas toleransi lebih rendah dan interaksi obat lebih banyak
intoksikasi-zat-akut|||a:Obat tertelan tidak sengaja sering pada balita;l:Dapat menyerupai delirium
putus-zat|||a:Bayi dari ibu pengguna opioid dapat mengalami putus zat;h:Detoksifikasi mendadak berisiko bagi janin
putus-zat-delirium|||l:Pikirkan putus alkohol pada bingung hari ke-2 sampai ke-4 rawat inap
psikotik-akut|||h:Pada masa nifas ini adalah darurat;a:Singkirkan ensefalitis dan zat
skizoafektif|||h:Valproat dan litium perlu tinjauan spesialis
skizofrenia|||h:Obat jangan dihentikan mendadak;l:Dosis lebih rendah, antipsikotik menambah risiko pada demensia
skizofrenia-eps|||a:Distonia akut lebih sering pada usia muda;l:Parkinsonisme akibat obat lebih sering
depresi-resisten|||l:Terapi elektrokonvulsi sering efektif pada lansia;h:Dinilai bersama psikiater
fobia|||a:Bedakan dari takut yang normal menurut usia
panik|||h:Terapi perilaku kognitif diutamakan;l:Serangan pertama pada lansia perlu dicari penyakit jantung atau paru
gad|||a:Sering tampil sebagai sakit perut dan sulit tidur;h:Terapi psikologis diutamakan;l:Hindari benzodiazepin
campuran-cemas-depresi|||h:Skrining EPDS saat hamil dan nifas
ocd|||a:Gejala mendadak pada anak perlu evaluasi;h:Dapat muncul atau memberat saat nifas
gangguan-penyesuaian|||a:Tampak sebagai rewel atau menolak sekolah;l:Sering setelah kehilangan pasangan
somatoform|||a:Nyeri perut berulang sering berhubungan dengan tekanan di sekolah
gangguan-kepribadian|||a:Diagnosis pada usia di bawah 18 tahun sangat hati-hati
disabilitas-intelektual|||a:Intervensi sebelum usia 5 tahun memberi manfaat terbesar
gangguan-bicara-khas|||a:Belum ada kata bermakna usia 16 bulan perlu evaluasi
gangguan-belajar-khas|||a:Penilaian formal umumnya setelah masuk kelas awal
autisme|||a:Skrining M-CHAT-R usia 16–30 bulan
adhd|||a:Usia prasekolah mengutamakan pelatihan orang tua;h:Obat stimulan ditinjau ulang sebelum hamil
gangguan-tingkah-laku|||a:Libatkan orang tua dan sekolah dalam satu rencana
percobaan-bunuh-diri|||a:Tanyakan langsung dengan bahasa sederhana dan amankan rumah;l:Risiko meninggal lebih tinggi pada pria lanjut usia;h:Depresi nifas harus ditapis
distonia-akut|||a:Metoklopramid sering menjadi penyebab pada remaja
snm|||l:Dehidrasi memperbesar risiko
acute-stress-disorder|||a:Rutinitas dan rasa aman lebih penting daripada memaksa bercerita
adiksi-game|||a:Batas layar disepakati bersama keluarga
gaduh-gelisah-nonorganik|||l:Singkirkan delirium lebih dahulu;h:Hindari pengikatan dalam posisi telentang
kelainan-refraksi|||a:Skrining sebelum sekolah, duduk terlalu dekat menjadi petunjuk;h:Ukuran kacamata dapat berubah sementara;l:Rabun jauh yang bertambah dapat akibat katarak
trauma-palpebra|||a:Gigitan anjing pada wajah anak perlu perhatian saluran air mata
blefaritis|||a:Dapat menyertai dermatitis seboroik;l:Mata kering sering menyertai
herpes-palpebra|||a:Infeksi pertama sering pada balita;h:Asiklovir dapat diberikan;l:Zoster di ujung hidung menandai risiko mata
hordeolum|||a:Kompres hangat singkat dan jangan dipencet
kalazion|||l:Berulang di tempat sama perlu biopsi untuk karsinoma sebasea;a:Lesi besar dapat memicu ambliopia
ptosis|||a:Ptosis yang menutup pupil perlu operasi dini;l:Umumnya akibat otot melemah karena usia
lagoftalmos|||l:Kelopak turun menambah risiko kornea kering
ektropion-entropion|||a:Pada bayi Asia lipatan kelopak bawah sering membaik sendiri;l:Tersering pada lansia
oftalmopati-tiroid|||h:Steroid dan radiasi perlu keputusan spesialis
dakriosistitis|||a:Pada bayi berisiko selulitis orbita, rujuk;l:Benjolan tanpa nyeri perlu menyingkirkan tumor
obstruksi-nasolakrimal|||a:Sebagian besar membaik sebelum usia 12 bulan
perdarahan-subkonjungtiva|||a:Pada bayi bisa akibat persalinan atau batuk hebat;l:Periksa tekanan darah dan pengencer darah
oftalmia-neonatorum|||a:Nanah hebat dalam 5 hari pertama mengarah ke gonore
pterigium|||l:Biasanya stabil, operasi bila mengganggu penglihatan
mata-kering|||l:Sering akibat menopause dan obat antihistamin;h:Dapat memberat karena hormon
abrasi-kornea|||a:Bayi rewel tanpa sebab dapat mengalami goresan kornea
trauma-kimia-mata|||a:Kapur dan pembersih rumah tangga harus dijauhkan
keratitis|||a:Kekurangan vitamin A memperberat;h:Antibiotik tetes umumnya aman
ulkus-kornea|||a:Periksa status gizi dan vitamin A
xeroftalmia|||a:Vitamin A sesuai usia, bayi di bawah 6 bulan dosis lebih rendah;h:Dosis tinggi dihindari pada perempuan usia subur
keratokonus|||a:Perburukan lebih cepat pada remaja
uveitis-anterior|||a:Skrining artritis idiopatik juvenil;l:Pikirkan limfoma bila tidak membaik
katarak-kongenital|||a:Katarak padat umumnya dioperasi sebelum usia 6–8 minggu
katarak-senilis|||l:Operasi mengurangi risiko jatuh
ablasio-retina|||l:Risiko naik setelah operasi katarak
retinopati-hipertensi|||h:Preeklamsia dapat menyebabkan penglihatan kabur sebagai tanda bahaya
retinitis-pigmentosa|||a:Rabun senja pada anak perlu diperiksa
retinoblastoma|||a:Terutama di bawah 5 tahun dengan pupil putih atau juling
papiledema|||a:Ubun-ubun menonjol dapat menjadi tanda lain;h:Pikirkan trombosis vena otak
neuritis-optik|||a:Sering mengenai dua mata setelah infeksi virus
glaukoma-akut|||l:Muntah dan nyeri kepala dapat disangka penyakit perut
nistagmus|||a:Pada bayi perlu evaluasi mata dan otak
palsi-saraf-okulomotor|||a:Pikirkan trauma dan tumor;l:Diabetes dan hipertensi menjadi penyebab umum
otitis-eksterna|||l:Nyeri hebat pada penyandang diabetes mengarah ke otitis eksterna maligna
omsk|||a:Gangguan dengar dapat menghambat belajar
mastoiditis|||a:Daun telinga terdorong ke depan adalah tanda khas
serumen|||l:Penyebab gangguan dengar yang mudah diperbaiki;a:Jangan memakai cotton bud
perforasi-mt|||a:Jaga kering saat mandi dan berenang
epistaksis|||a:Mengorek hidung adalah penyebab tersering;h:Mukosa lebih mudah berdarah saat hamil;l:Perdarahan belakang dan pengencer darah lebih sering
rinitis-akut|||a:Obat batuk pilek kombinasi dihindari pada anak kecil;h:Larutan garam menjadi pilihan pertama
rinitis-vasomotor|||h:Hidung tersumbat saat hamil sering membaik setelah melahirkan;l:Rinitis pada lansia sering tipe ini
rinosinusitis-akut|||a:Bengkak sekitar mata harus dirujuk;h:Amoksisilin lazim dipakai bila perlu antibiotik
rinosinusitis-kronik|||a:Cari alergi, adenoid, dan fibrosis kistik
benda-asing-hidung|||a:Cairan bau satu sisi mengarah ke benda asing
fraktur-nasal|||a:Selalu periksa hematoma septum
tinitus|||h:Tinitus berdenyut saat hamil perlu tekanan darah diperiksa;l:Sering menyertai gangguan dengar
tortikolis|||a:Benjolan leher bayi mengarah ke tortikolis otot kongenital
kandidiasis-oral|||a:Obati juga puting ibu yang menyusui;l:Periksa gigi palsu dan steroid hirup
ulkus-mulut|||a:Gel lidokain dihindari pada anak kecil;l:Luka lebih dari 3 minggu perlu biopsi
glositis|||l:B12 kurang sering pada usia lanjut
angina-ludwig|||a:Jalan napas anak lebih cepat tersumbat
parotitis|||a:Imunisasi MR atau MMR sesuai program;h:Mumps pada trimester pertama perlu konsultasi;l:Parotitis bakteri akibat dehidrasi lebih sering
karies-gigi|||a:Jangan tidur sambil minum susu botol;h:Perawatan gigi aman, terbaik trimester kedua;l:Mulut kering mempercepat karies akar
esofagitis-refluks|||a:Gumoh pada bayi umumnya normal bila berat badan naik;h:Antasida dan alginat menjadi langkah awal;l:Dapat tanpa nyeri ulu hati
varises-esofagus|||a:Obstruksi vena porta sering menjadi penyebab;h:Risiko berdarah naik pada trimester kedua dan ketiga
kanker-esofagus|||l:Sulit menelan baru pada lansia dianggap tumor sampai terbukti bukan
hernia-umbilikalis|||a:Umumnya menutup sendiri sebelum usia sekolah;h:Dapat membesar sementara
peritonitis|||a:Anak kecil lebih cepat memburuk;h:Tanda perut dapat samar;l:Demam dan perut keras dapat tidak ada
perforasi-usus|||l:Nyeri dapat minimal pada pengguna steroid
infeksi-umbilikus|||a:Kemerahan meluas pada kulit pusar berarti rawat inap
kanker-lambung|||l:Anemia tanpa sebab perlu endoskopi
ileus-obstruksi|||a:Cacing gelang dan intususepsi menjadi penyebab;l:Volvulus dan kanker lebih sering
ileus-paralitik|||l:Opioid dan kalium rendah sering menjadi pencetus
perdarahan-gi|||a:Darah ibu yang tertelan dapat menyerupai pada bayi baru lahir;l:OAINS dan antiplatelet adalah penyebab umum
alergi-makanan|||a:Susu dan telur sering membaik dengan usia;m:Ibu menghindari makanan pemicu hanya bila terbukti
keracunan-makanan|||a:Oralit sejak dini;h:Listeria dan toksoplasma dapat mengenai janin;l:Dehidrasi lebih cepat terjadi
keracunan-insektisida|||a:Mungkin tertelan, bawa wadah aslinya;h:Atropin tetap diberikan bila terindikasi
botulisme|||a:Madu dilarang untuk bayi di bawah 1 tahun
cacing-tambang|||a:Anemia dan gangguan belajar;h:Obat cacing setelah trimester pertama
strongiloidiasis|||l:Skrining sebelum steroid karena risiko hiperinfeksi
skistosomiasis|||a:Terapi massal di daerah endemis Sulawesi Tengah;h:WHO membolehkan prazikuantel saat hamil bila perlu
taeniasis|||h:Terapi neurosistiserkosis ditunda sesuai pertimbangan
trikuriasis|||a:Infeksi berat dapat menyebabkan prolaps rektum
oksiuriasis|||a:Gatal anus malam hari, obati seluruh keluarga;h:Kebersihan dahulu, obat setelah trimester pertama
hepatitis-c|||h:Skrining dianjurkan, terapi umumnya setelah menyusui;a:Bayi dites setelah 18 bulan
nafld|||a:Mulai banyak pada anak obesitas;h:Bedakan dari perlemakan hati akut kehamilan
sirosis|||h:Kehamilan berisiko tinggi, periksa varises;l:Dosis obat diturunkan dan hindari penenang
gagal-hati|||a:Kelainan metabolik dan virus lebih sering;h:Pikirkan perlemakan hati akut dan sindrom HELLP
tumor-hati|||a:Hepatoblastoma pada balita dengan AFP tinggi
kolesistitis|||h:Laparoskopi dapat dilakukan, terbaik trimester kedua;l:Demam dan nyeri dapat minimal
pankreatitis|||a:Trauma dan kelainan bawaan lebih sering;h:Batu empedu dan trigliserida tinggi menjadi penyebab
kanker-pankreas|||l:Diabetes baru dengan berat badan turun perlu CT
divertikulitis|||l:Tanda perut dapat ringan walau perforasi
ibs|||l:Gejala baru setelah usia 50 tahun bukan IBS sampai diperiksa
polip-kolon|||a:Polip juvenil dengan darah segar umumnya jinak;l:Lanjut skrining menyesuaikan kesehatan umum
kanker-kolorektal|||l:Skrining dilanjutkan sampai sekitar 75 tahun
abses-perianal|||a:Pada bayi sering membaik dengan perawatan lokal
fisura-ani|||a:Atasi konstipasi dan pelatihan toilet;h:Serat dan pelunak tinja aman
konstipasi|||a:Laktulosa atau PEG dan pelatihan toilet;h:Serat, air, dan laktulosa;l:Tinjau opioid, antikolinergik, dan kalsium
gna|||a:Khas usia 5–12 tahun setelah radang tenggorok atau koreng;l:Lebih berat dan sering disertai gagal jantung
gn-kronik|||h:ACE-inhibitor dihentikan sebelum atau saat hamil
ckd|||a:Pantau pertumbuhan dan gizi;h:Rujuk nefrologi sebelum hamil;l:Perhatikan dosis obat yang keluar lewat ginjal
sindrom-nefrotik|||a:Umumnya perubahan minimal dan peka steroid;h:Bedakan dari preeklamsia;l:Pikirkan amiloidosis dan kanker
kolik-renal|||h:USG menjadi pemeriksaan pertama;l:Nyeri pinggang pertama kali pada lansia, singkirkan aneurisma aorta;a:Batu pada anak perlu evaluasi metabolik
batu-saluran-kemih|||a:Cari kelainan metabolik dan anatomi;h:Batu kecil sering keluar sendiri
ginjal-polikistik|||h:Risiko preeklamsia lebih tinggi;a:Tipe resesif muncul sejak bayi
hipospadia|||a:Operasi umumnya usia 6–18 bulan
kriptorkismus|||a:Bila belum turun pada usia 6 bulan, rujuk
hidrokel|||a:Umumnya membaik sebelum usia 1–2 tahun
fimosis|||a:Fimosis normal pada balita, jangan ditarik paksa;l:Radang berulang mengarah ke diabetes
parafimosis|||l:Sering terjadi setelah pemasangan kateter
epididimitis|||a:Selalu singkirkan torsio;l:Kuman usus lebih sering
prostatitis|||l:Demam dan sulit BAK sering menjadi gejala
karsinoma-urotelial|||l:Kencing darah tanpa nyeri pada lansia harus diperiksa
kanker-prostat|||l:Harapan hidup menentukan perlunya skrining dan terapi
priapismus|||a:Pikirkan penyakit sel sabit dan leukemia
chancroid|||h:Azitromisin atau seftriakson dapat dipakai
orkitis|||a:Setelah gondongan pada remaja perlu istirahat dan penyangga
uretritis-non-gonore|||h:Azitromisin menggantikan doksisiklin
anemia-aplastik|||a:Cari anemia Fanconi;h:Dapat memburuk saat hamil dan perlu rujukan
anemia-hemolitik|||a:Kuning berulang mengarah ke defisiensi G6PD atau sferositosis;h:Hindari obat pemicu pada G6PD
talasemia|||a:Pantau tumbuh dan limpa;h:Skrining pasangan, zat besi hanya bila feritin rendah
polisitemia|||a:Bayi baru lahir dengan hematokrit tinggi perlu cairan;h:Risiko trombosis lebih tinggi
dic|||h:Solusio plasenta dan emboli air ketuban menjadi penyebab;a:Sepsis meningokokus perlu diwaspadai
agranulositosis|||h:Antitiroid memerlukan edukasi demam
reaksi-transfusi|||a:Volume dan laju transfusi dihitung menurut berat badan;l:Kelebihan cairan lebih sering
limfoma|||a:Burkitt tumbuh sangat cepat;h:Terapi dipertimbangkan menurut trimester
limfadenopati|||a:Kelenjar kecil bergerak umumnya normal;l:Kelenjar supraklavikula harus dibiopsi
limfadenitis|||a:TB kelenjar sering pada anak
leishmaniasis|||a:Bentuk viseral lebih berat pada anak
les|||a:Ginjal lebih sering terkena;h:Hidroksiklorokuin diteruskan dan hamil saat penyakit tenang 6 bulan;m:Hidroksiklorokuin dapat dipakai
vaskulitis|||l:Arteritis temporal khas di atas 50 tahun
miositis|||a:Dermatomiositis anak jarang berkaitan dengan kanker;l:Skrining kanker pada dewasa
artritis-reumatoid|||h:Metotreksat dan leflunomid dihentikan sebelum hamil;l:Risiko infeksi dan tulang keropos lebih tinggi
henoch-schonlein|||a:Khas usia 3–10 tahun dan umumnya sembuh;l:Ginjal lebih sering terkena pada dewasa
eritema-multiforme|||a:Sering dipicu herpes atau Mycoplasma
spondilitis-ankilosa|||a:Bentuk remaja sering mulai di sendi kaki;h:OAINS dihindari sejak 20 minggu
skleroderma|||h:Risiko krisis ginjal, pantau ketat
artritis-psoriatik|||h:Metotreksat dilarang saat hamil
keganasan-umum|||a:Deteksi dini pucat, memar, benjolan, dan pupil putih;l:Skrining sesuai manfaat dan harapan hidup
artritis|||a:Pincang dengan demam adalah darurat;h:OAINS dihindari sejak 20 minggu;l:Gout dan osteoartritis lebih sering
artritis-septik|||a:Panggul bayi yang tidak bergerak perlu USG segera;l:Artritis reumatoid menutupi gejala
fraktur-klavikula|||a:Umumnya sembuh dengan gendongan;l:Evaluasi osteoporosis
trauma-vertebra|||l:Patah dapat terjadi karena jatuh ringan;a:Cedera leher atas lebih sering
dislokasi|||a:Siku tertarik balita direposisi pada pemeriksaan;l:Sering disertai robek rotator cuff
rakitis|||a:Tungkai bengkok dan tasbih tulang rusuk
osteoporosis|||l:Skrining perempuan mulai 65 tahun;h:Patah tulang saat hamil jarang dan perlu evaluasi
deformitas-spinal|||a:Paling cepat memburuk saat lonjakan pertumbuhan;l:Kifosis dapat akibat patah tulang kompresi
spondilitis-tb|||a:Nyeri punggung menetap pada anak perlu pencitraan;h:OAT tetap diberikan, streptomisin dihindari
spondilolistesis|||a:Atlet remaja senam sering terkena;l:Tipe degeneratif lebih sering
nekrosis-kaput-femur|||a:Penyakit Perthes pada anak 4–8 tahun
tendinitis-bursitis|||l:OAINS oral dibatasi
ruptur-achilles|||l:Steroid dan kuinolon meningkatkan risiko
cedera-ligamen-lutut|||a:Pada anak periksa cedera lempeng tumbuh
osteomielitis|||a:Umumnya dari darah pada tulang panjang;l:Sering dari luka kaki atau dekubitus
ulkus-tungkai|||l:Periksa nadi sebelum kompresi
ulkus-dekubitus|||a:Perhatikan kulit di bawah alat medis;l:Risiko terbesar pada pasien tirah baring
sprain-strain|||a:Nyeri tekan tulang dekat sendi dapat berarti patah lempeng tumbuh
lbp|||a:Nyeri punggung pada anak perlu evaluasi;h:Latihan dan penyangga perut;l:Pikirkan patah tulang kompresi dan kanker
stenosis-lumbal|||l:Bedakan dari penyakit arteri tungkai dengan memeriksa nadi
piriformis|||h:Peregangan lembut dapat meredakan
nyeri-leher|||a:Demam dan leher kaku harus dipikirkan meningitis;l:Lemah tangan mengarah ke mielopati
frozen-shoulder|||l:Lebih lama membaik pada penyandang diabetes
rotator-cuff|||l:Robekan sering tanpa keluhan
trigger-finger|||a:Jempol pelatuk bawaan dapat membaik sendiri
fasiitis-plantaris|||h:Kenaikan berat badan memperberat;a:Nyeri tumit anak lebih sering penyakit Sever
fibromialgia|||h:Terapi tanpa obat diutamakan
kram-otot|||h:Sering pada trimester akhir, peregangan membantu;l:Kinin tidak dianjurkan
cedera-acl|||a:Tindakan memperhatikan lempeng tumbuh
veruka|||h:Asam salisilat luas dihindari;a:Banyak yang hilang sendiri
phn|||l:Risiko naik sesuai usia, vaksin zoster membantu
rubela|||h:Infeksi trimester pertama berisiko sindrom rubela kongenital;a:Bayi terinfeksi menyebarkan virus sampai 1 tahun
herpes-simpleks|||h:Lesi genital saat persalinan menjadi alasan sesar;a:Infeksi neonatus adalah darurat
ektima|||a:Sering setelah gigitan serangga yang digaruk
furunkel|||l:Berulang perlu tes gula darah
paronikia|||a:Kebiasaan mengisap jari menjadi pencetus
kusta|||h:MDT diteruskan saat hamil;m:Kulit bayi dapat kecokelatan sementara akibat klofazimin;a:Kontak serumah diperiksa
skarlatina|||a:Terutama usia 5–15 tahun
tinea-lain|||a:Tinea kapitis perlu obat minum;h:Utamakan antijamur topikal;l:Antijamur oral perlu tinjau interaksi
kandidosis-kutis|||a:Ruam popok dengan bintik satelit;h:Azol topikal menjadi pilihan;l:Lipatan payudara dan popok dewasa
mikosis-sistemik|||h:Amfoterisin B lebih dipilih daripada azol saat trimester pertama
pedikulosis|||a:Obati seluruh kontak, anak tidak perlu dikeluarkan dari sekolah;h:Permetrin 1% dapat dipakai
gigitan-serangga|||a:Reaksi bengkak besar sering dan umumnya bukan infeksi
clm|||a:Bermain di pasir tanpa alas kaki;h:Obat oral ditunda bila memungkinkan
filariasis|||h:Tidak ikut obat massal saat hamil;a:Obat massal mulai usia 2 tahun
dermatitis-kontak|||a:Pikirkan popok, sabun, dan perhiasan nikel;l:Obat oles sering menjadi pemicu
dermatitis-numularis|||l:Kulit kering menjadi pencetus utama
dermatitis-stasis|||l:Sering dikira selulitis dua sisi
dermatitis-seboroik|||a:Kerak kepala bayi membaik dalam beberapa bulan;l:Lebih berat pada penyakit Parkinson
eritroderma|||l:Pikirkan limfoma kulit dan obat;a:Bayi mudah dehidrasi
hidradenitis|||h:Tetrasiklin dan retinoid dihindari
rosasea|||h:Metronidazol topikal lebih dipilih
miliaria|||a:Bayi terlalu tebal dibungkus menjadi penyebab
penyakit-bulosa|||l:Pemfigoid bulosa khas usia di atas 70 tahun;h:Pemfigoid gestasional muncul di sekitar pusar
sjs-ten|||a:Mycoplasma sering menjadi pencetus;l:Angka kematian lebih tinggi
urtikaria-kronik|||h:Loratadin atau setirizin lazim dipakai;a:Umumnya sembuh dalam beberapa tahun;l:Hindari antihistamin generasi pertama
angioedema|||h:Pembengkakan herediter dapat berubah saat hamil;l:ACE-inhibitor adalah penyebab umum
liken-planus|||a:Jarang pada anak
erupsi-obat|||a:Bedakan dari ruam virus;l:Obat yang banyak meningkatkan risiko
vitiligo|||a:Dukungan psikologis di sekolah
tumor-epitel-jinak|||l:Keratosis seboroik sangat umum
kanker-kulit-nonmelanoma|||l:Risiko naik karena pajanan matahari seumur hidup
nevus|||a:Tahi lalat bawaan besar perlu kontrol;h:Perubahan mencurigakan tetap dibiopsi
melanoma|||h:Eksisi tidak ditunda karena hamil;a:Jarang, sering tampak tidak khas
telogen-effluvium|||m:Rambut rontok 2–4 bulan setelah melahirkan umumnya pulih
vulnus|||a:Lem jaringan dapat menggantikan jahitan pada luka kecil;l:Kulit rapuh mudah robek
luka-bakar-ringan|||a:Luas dinilai dengan telapak tangan anak, curigai kekerasan bila pola tidak wajar;l:Kulit tipis menyembuh lebih lambat
luka-bakar-kimia|||a:Tertelan pembersih harus dirujuk
luka-listrik|||a:Mulut anak dapat berdarah terlambat setelah menggigit kabel;h:Pantau denyut jantung janin
frambusia|||a:Terutama usia di bawah 15 tahun dan diberi azitromisin massal
barotrauma|||h:Menyelam tidak dianjurkan saat hamil
asfiksia|||a:Alas tidur empuk dan tali tirai menjadi bahaya
tenggelam|||a:Balita dapat tenggelam di ember, awasi terus
ensefalokel|||a:Lindungi kantong dengan kasa steril lembap dan jangan tertekan
mikrosefali|||h:Infeksi Zika, CMV, dan rubela saat hamil dapat menjadi penyebab
tetanus-neonatorum|||h:Lima dosis vaksin tetanus melindungi ibu dan bayi
mati-batang-otak|||a:Kriteria dan jarak pemeriksaan pada anak berbeda;h:Keputusan melibatkan kebidanan dan etik
lesi-batang-otak|||a:Glioma pons perlu dipikirkan bila saraf kranial terganggu bertahap;l:Stroke adalah penyebab tersering
siringomielia|||a:Skoliosis dapat menjadi tanda pertama
amnesia-pasca-trauma|||a:Dinilai dengan pertanyaan sesuai usia;l:Periksa pengencer darah dan hematoma terlambat
penggunaan-merugikan|||a:Remaja mendapat skrining singkat dan pelibatan keluarga;h:Tanyakan semua zat tanpa menghakimi
skizofrenia-komorbid|||l:Penyakit jantung dan diabetes menentukan pilihan obat
identitas-gender|||a:Pendekatan pada anak bersifat mendukung dan melibatkan keluarga serta spesialis
gangguan-motorik-khas|||a:Penilaian formal umumnya mulai usia 5 tahun
gangguan-perkembangan-campuran|||a:Terapi terpadu lebih baik daripada menunggu satu diagnosis pasti
gangguan-emosional-anak|||a:Cemas berpisah normal pada usia balita, tidak normal bila menghambat sekolah
disfungsi-seksual-nonorganik|||l:Penyakit dan obat lebih sering berperan;m:Gairah dapat menurun sementara saat menyusui
gangguan-disosiatif|||a:Tanyakan perundungan dan kekerasan dengan hati-hati
anisometropia|||a:Anak jarang mengeluh karena satu mata melihat jelas
kelainan-kongenital-palpebra|||a:Koloboma besar perlu pelumas sejak lahir untuk melindungi kornea
tumor-jinak-palpebra|||l:Benjolan baru pada lansia lebih layak dibiopsi
keganasan-palpebra|||l:Karsinoma sel basal terutama di kelopak bawah
epikantus|||a:Sering tampak seperti juling dan berkurang saat hidung tumbuh
trikiasis|||l:Mata berair dan mengganjal pada lansia perlu diperiksa bulu matanya
laserasi-lakrimal|||a:Anak sering perlu pembiusan umum untuk perbaikan
benda-asing-konjungtiva|||a:Balik kelopak atas karena anak sulit menunjuk lokasi
laserasi-konjungtiva|||a:Pemeriksaan dalam bius bila anak tidak kooperatif dan curiga bola mata robek
pinguekula|||l:Sangat umum dan jarang perlu terapi
tumor-konjungtiva|||a:Papiloma jinak akibat HPV lebih sering;l:Lesi putih atau merah menetap perlu dirujuk
skleritis|||l:Nyeri hebat membangunkan malam dengan artritis reumatoid adalah khas;h:Imunosupresan perlu tinjauan spesialis
benda-asing-kornea|||a:Tidak kooperatif berarti rujuk, jangan dicungkil paksa
edema-kornea|||a:Kornea keruh pada bayi mengarah ke glaukoma kongenital;l:Distrofi Fuchs dan bekas operasi katarak
kornea-lensa-kontak|||a:Remaja pemakai lensa hias tanpa resep berisiko infeksi
megalokornea|||a:Bayi dengan mata besar, silau, dan berair harus disingkirkan glaukoma
hipopion|||a:Pikirkan leukemia dan retinoblastoma bila tanpa infeksi
iridodialisis|||a:Curigai cedera mainan atau bola
kelainan-kongenital-iris|||a:Aniridia perlu USG ginjal berkala
anisokoria|||a:Pada bayi dengan ptosis pikirkan neuroblastoma;l:Pupil kecil simetris umum pada lansia
afakia|||a:Kacamata atau lensa kontak segera setelah operasi mencegah ambliopia
pseudofakia|||l:Kabur kembali sering karena kapsul keruh dan mudah dilaser
dislokasi-lensa|||a:Sindrom Marfan dan homosistinuria perlu dievaluasi
perdarahan-vitreus|||a:Pada bayi pikirkan kekerasan;l:Robekan retina harus disingkirkan
endoftalmitis|||l:Terbanyak setelah operasi katarak, gejala pada minggu pertama
komosio-retina|||a:Nilai juga robekan retina akibat bola
perdarahan-retina|||a:Perdarahan luas dua mata pada bayi mengarah ke kekerasan;h:Dapat menyertai preeklamsia
oklusi-retina|||l:Pada oklusi arteri periksa LED dan CRP untuk arteritis temporal
macular-hole|||l:Terutama perempuan di atas 60 tahun
makulopati-toksik|||l:Fungsi ginjal menurun menambah risiko hidroksiklorokuin
uveitis-posterior|||a:Toksoplasmosis kongenital adalah penyebab penting;h:Toksoplasmosis baru saat hamil perlu rujukan
massa-retina|||a:Retinoblastoma harus disingkirkan;l:Metastasis lebih sering daripada tumor primer
neuropati-optik|||l:Bengkak papil mendadak dengan nyeri kepala mengarah ke arteritis;a:Pikirkan glioma optik pada neurofibromatosis
atrofi-papil|||a:Tumor kelenjar pituitari dan hidrosefalus perlu disingkirkan
mikroftalmos|||a:Konformer dipasang dini agar rongga mata tumbuh;h:Cegah rubela dan toksoplasmosis
tumor-jinak-orbita|||a:Kista dermoid dan hemangioma tersering
tumor-ganas-orbita|||a:Rabdomiosarkoma dapat menonjol cepat dalam hitungan hari;l:Limfoma dan metastasis lebih sering
diplopia-binokular|||l:Diabetes dan hipertensi sering merusak saraf keenam;a:Pikirkan tekanan intrakranial tinggi
diplopia-monokular|||l:Katarak adalah penyebab tersering
skotoma|||h:Bintik buta dengan nyeri kepala saat hamil mengarah ke preeklamsia;l:Pikirkan degenerasi makula
gangguan-lapang-pandang|||a:Sering menabrak benda menjadi petunjuk;l:Stroke oksipital dapat hanya bergejala ini
cvi|||a:Penyebab gangguan penglihatan yang sering pada anak dengan cedera otak lahir
miringitis-bulosa|||a:Nyeri hebat mendadak, terapi seperti otitis media akut
barotrauma-telinga|||a:Bayi disusui saat pesawat turun;h:Hidung tersumbat menambah risiko
nihl|||a:Batasi volume dan lama memakai penyuara telinga
tuli-mendadak|||a:Pikirkan gondongan;h:Steroid dipertimbangkan spesialis;l:Tapis risiko stroke
furunkel-hidung|||l:Diabetes memperberat dan meningkatkan risiko penyebaran
deviasi-septum|||a:Operasi umumnya ditunda sampai wajah selesai tumbuh
hematoma-septum|||a:Dapat terjadi tanpa patah hidung dan merusak bentuk hidung
vcd|||a:Remaja atlet dengan sesak saat olahraga yang tidak membaik dengan inhaler
labirinitis|||a:Meningitis dapat merusak telinga dalam, periksa pendengaran segera
emfisema-subkutan|||a:Setelah asma berat atau batuk hebat;l:Setelah pemasangan selang dada
svcs|||a:Limfoma adalah penyebab tersering, jangan dibaringkan telentang;l:Kanker paru adalah penyebab tersering
aritmia-lain|||a:Pingsan saat olahraga atau berenang perlu EKG;h:Elektrolit dijaga normal
kor-pulmonal-kronik|||h:Hipertensi pulmonal sangat berisiko saat hamil;l:Diuretik diberikan hati-hati
buerger|||l:Umumnya di bawah 50 tahun, pada usia lanjut lebih mungkin aterosklerosis
trauma-vaskular|||a:Patah siku suprakondilar dapat menjepit arteri
obstruksi-vena|||h:Rahim besar dapat menekan vena panggul kiri;l:Singkirkan keganasan panggul
leukoplakia|||l:Risiko menjadi ganas meningkat dengan usia
tumor-mulut|||l:Sariawan di bawah gigi palsu yang tidak sembuh perlu biopsi
akalasia|||l:Penurunan berat badan cepat mengarah ke pseudoakalasia akibat tumor;h:Gizi dan aspirasi dipantau
ruptur-esofagus|||h:Hiperemesis berat adalah pencetus yang jarang
hernia-hiatus|||h:Refluks dapat memberat pada trimester akhir;l:Sering tanpa gejala atau hanya anemia
sindrom-reye|||a:Hindari aspirin pada anak dengan influenza atau cacar air
meckel|||a:Perdarahan tanpa nyeri di bawah 2 tahun
abses-apendiks|||a:Lebih sering karena diagnosis terlambat;l:Setelah reda perlu kolonoskopi
tifoid-komplikasi|||a:Ensefalopati dan perforasi dapat terjadi;h:Fluorokuinolon dihindari, seftriakson dipakai
intoleransi-makanan|||a:Laktosa sementara setelah diare umumnya membaik;l:Hindari pembatasan yang menyebabkan gizi kurang
keracunan-racun-alam|||a:Dosis kecil sudah berbahaya bagi anak
pes|||h:Aminoglikosida atau fluorokuinolon dipertimbangkan karena penyakit mengancam jiwa
abses-hati-amuba|||h:Metronidazol dipakai bila manfaat lebih besar
kista-koledokus|||a:Trias nyeri, benjolan, dan kuning jarang lengkap;h:Dapat pecah atau meradang saat hamil
kolitis|||l:Kolitis iskemik dan C. difficile lebih sering;a:Pada bayi pikirkan alergi susu sapi
nec|||a:Hanya pada bayi, terutama prematur
proktitis|||h:Tes infeksi menular seksual tetap dilakukan
fistula-ani|||a:Pada bayi laki-laki dapat membaik tanpa operasi
limfoma-gi|||a:Burkitt dapat tampak sebagai intususepsi pada anak lebih besar
karsinoma-sel-renal|||l:Tumor kecil dapat diawasi aktif;h:Operasi terbaik pada trimester kedua
ginjal-tapal-kuda|||a:Berkaitan dengan sindrom Turner
ruptur-uretra|||a:Prostat anak belum matang sehingga cedera dapat lebih tinggi
ruptur-buli|||a:Kandung kemih anak lebih tinggi dan mudah cedera;h:Dapat terjadi pada ruptur uteri
ruptur-ginjal|||a:Ginjal anak kurang terlindung dan lebih mudah robek
tumor-testis|||a:Balita lebih sering tumor yolk sac dan teratoma;l:Limfoma tersering di atas 60 tahun
striktur-uretra|||a:Sering setelah sunat atau operasi hipospadia
korioamnionitis|||a:Bayi dipantau sepsis dini
inkompatibilitas-darah|||a:Fototerapi dini dan pantau anemia sampai 6–8 minggu
posterm|||a:Kulit kering mengelupas, mekonium, dan gula darah rendah diperiksa
polihidramnion|||a:Pastikan esofagus dan anus bayi terbuka
distosia|||a:Periksa pleksus brakialis dan klavikula bayi
hipoksia-janin|||a:Pendinginan terapeutik dimulai dalam 6 jam bila memenuhi syarat
iufd|||m:ASI dapat tetap keluar, bantu ibu mengatasinya
retensio-plasenta|||m:Menyusui dini membantu rahim berkontraksi
syok-obstetri|||m:Tidak keluar ASI setelah perdarahan berat mengarah ke sindrom Sheehan
subinvolusio|||m:Menyusui membantu rahim kembali mengecil
ruptur-perineum|||m:Parasetamol dan ibuprofen dapat dipakai saat menyusui
inkontinensia-pascapersalinan|||l:Gejala dapat muncul kembali setelah menopause
fistula-obstetri|||h:Kehamilan berikutnya umumnya direncanakan sesar
vulnus-vulva|||a:Pemeriksaan oleh petugas terlatih dan pertimbangkan kekerasan
koriokarsinoma|||h:Kehamilan ditunda sekitar 1 tahun setelah kemoterapi
hipomastia|||m:Payudara kecil umumnya tetap mampu menghasilkan ASI cukup
gangguan-ejakulasi|||l:Obat prostat dapat menyebabkan ejakulasi mundur
akromegali|||a:Sebelum lempeng tumbuh menutup menyebabkan gigantisme;h:Penglihatan dipantau
timoma|||h:Miastenia penyerta menentukan rencana persalinan
artritis-autoimun-lain|||a:Demam menahun dan sendi bengkak perlu evaluasi JIA;h:Tinjau obat sebelum hamil
fraktur-wajah|||a:Patah rahang anak dapat mengganggu pertumbuhan gigi;l:Jatuh menjadi penyebab utama
displasia-fibrosa|||a:Pubertas dini dan bercak kopi susu mengarah ke McCune-Albright
mikrosomia-hemifasial|||a:Pendengaran dan makan dinilai sejak lahir
tenosinovitis-supuratif|||l:Diabetes memperburuk hasil
kista-ganglion|||a:Umumnya hilang sendiri
instabilitas-ankle|||a:Hipermobilitas sendi umum pada anak;l:Neuropati menambah risiko jatuh
claw-drop|||l:Menyilangkan kaki dan berat badan turun menekan saraf peroneus
sindaktili-polidaktili|||a:Operasi umumnya usia 1–2 tahun
sarkoma-jaringan-lunak|||a:Rabdomiosarkoma tersering pada anak
nyeri-sendi-nonspesifik|||a:Nyeri tungkai malam hari yang hilang pagi umumnya nyeri tumbuh;l:Pikirkan osteoartritis dan polimialgia
epikondilitis|||a:Nyeri siku pada atlet lempar muda dapat mengenai lempeng tumbuh
nyeri-miofasial|||h:Pijat dan peregangan diutamakan;l:Hindari pelemas otot
eritrasma|||l:Diabetes dan obesitas sering menyertai
tb-kutis|||a:Skrofuloderma sering di leher anak
ingrowing-toenail|||a:Potong kuku lurus dan sepatu longgar;l:Diabetes perlu rujukan dini
skabies-krustosa|||l:Penghuni panti dan pasien demensia berisiko;h:Permetrin lebih dipilih daripada ivermektin
dermatitis-venenata|||a:Garis merah melepuh setelah tidur sering akibat Paederus
liken-simpleks|||l:Gatal menetap perlu menyingkirkan penyakit ginjal dan hati
pitiriasis-alba|||a:Terutama usia 3–16 tahun dan membaik sendiri
hiperhidrosis|||a:Sering mulai saat remaja dan memengaruhi sekolah;l:Keringat malam baru perlu dicari infeksi atau kanker
iktiosis|||a:Bayi kolodion perlu ruang intensif;h:Retinoid oral dilarang
klavus|||l:Diabetes tidak boleh mengerok sendiri
albinisme|||a:Duduk di depan kelas dan alat bantu lihat
pih|||h:Hidrokuinon dan retinoid ditunda, tabir surya diutamakan
xantoma|||a:Xantoma pada anak mengarah ke hiperkolesterolemia familial
limfangioma|||a:Kista leher besar dapat menekan jalan napas
vulnus-penetratum|||a:Luka tusuk mata, langit-langit mulut, atau telapak perlu pencitraan
trauma-dingin|||a:Bayi kehilangan panas cepat;l:Rasa dingin berkurang sehingga terlambat disadari
akne-scar|||h:Laser dan pengelupasan dalam ditunda
luka-tembak|||a:Volume darah kecil sehingga syok lebih cepat
toksikologi-forensik|||a:Pertimbangkan kelalaian atau kekerasan
forensik-luka|||a:Memar pada bayi yang belum merangkak patut dicurigai;l:Tanyakan kekerasan di rumah saat berdua saja
kematian-bayi-forensik|||a:Pemeriksaan lokasi tidur dan autopsi lengkap diperlukan
infeksi-kehamilan|||a:Bayi dinilai sejak lahir sesuai kuman ibu
kecacingan-hamil|||m:Albendazol dapat dipakai saat menyusui
gea-hamil|||m:Menyusui diteruskan saat ibu diare
ispa-hamil|||m:Ibu tetap menyusui dengan masker dan cuci tangan
persalinan-normal|||a:Kontak kulit dan menyusu dalam 1 jam pertama;m:ASI eksklusif 6 bulan
kehamilan-normal|||m:Bahas rencana menyusui sejak trimester ketiga
solusio-plasenta|||a:Bayi dinilai hipoksia dan anemia
plasenta-previa|||a:Lahir prematur lebih sering, siapkan perawatan bayi
prolaps-tali-pusat|||a:Resusitasi bayi disiapkan sebelum lahir
ruptur-uteri|||a:Resusitasi bayi disiapkan segera
inkompetensi-serviks|||a:Steroid antenatal bila ancaman lahir prematur
kelainan-janin|||a:Lahir di rumah sakit yang mempunyai bedah anak dan NICU
malpresentasi|||a:Bayi sungsang perlu USG panggul
toksoplasmosis|Ibu hamil: serologi dan USG janin berkala;Bayi: mata dan perkembangan diperiksa berkala|
kondiloma|Lesi dinilai tiap 1–2 minggu selama terapi dan 3 bulan setelah bersih|
pid|Dinilai ulang dalam 72 jam;Pasangan diobati;Tes ulang infeksi 3 bulan|Pakai kondom;Skrining klamidia dan gonore;Hindari bilas vagina|h:Radang panggul saat hamil perlu rawat inap
trikomoniasis|Tes ulang dalam 3 bulan;Pasangan diobati bersamaan|Pakai kondom;Hindari hubungan seksual sampai keduanya selesai terapi|h:Metronidazol dapat dipakai atas anjuran dokter
lgv|Gejala dinilai sampai hilang;Tes HIV dan sifilis|Pakai kondom;Pasangan 60 hari terakhir diperiksa
korioamnionitis|Suhu ibu dan tanda sepsis bayi dipantau 24–48 jam|Batasi periksa dalam setelah ketuban pecah;Antibiotik pada ketuban pecah lama sesuai indikasi
infeksi-kehamilan|Kultur atau tes dinilai setelah terapi;Pertumbuhan janin dipantau|Skrining HIV, sifilis, dan hepatitis B pada kunjungan pertama;Vaksin influenza dan tetanus
hiperemesis|Berat badan, keton, dan elektrolit dinilai tiap 1–2 minggu|Makan sedikit tetapi sering;Vitamin sebelum hamil dapat mengurangi mual;Mulai antiemetik sejak dini|h:Tiamin diberikan sebelum cairan glukosa untuk mencegah Wernicke
inkompatibilitas-darah|Titer antibodi dan tanda anemia janin dipantau;Bilirubin bayi diperiksa dini|Anti-D pada ibu Rh negatif usia hamil 28 minggu dan dalam 72 jam setelah lahir;Skrining golongan darah
mola||Tunda hamil sampai hCG dinyatakan aman;Kontrasepsi andal selama pemantauan;USG dini pada kehamilan berikutnya
kehamilan-ektopik|hCG diulang sampai negatif, terutama setelah metotreksat|Cegah dan obati infeksi menular seksual;Berhenti merokok;USG dini pada kehamilan berikutnya
hipertensi-kehamilan||Aspirin dosis rendah sejak trimester pertama pada risiko tinggi;Kalsium bila asupannya rendah;Periksa tekanan darah tiap kunjungan
dmg||Berat badan sehat sebelum hamil;Aktif bergerak;Skrining gula darah 24–28 minggu
posterm|Gerak janin, NST, dan cairan ketuban dinilai mulai 41 minggu|USG trimester pertama untuk umur hamil yang tepat;Induksi ditawarkan pada 41 minggu
pjt|USG pertumbuhan tiap 2–4 minggu dan Doppler;Tumbuh kembang bayi dipantau|Berhenti merokok;Gizi cukup;Aspirin dosis rendah pada risiko preeklamsia
plasenta-previa|Letak plasenta dinilai ulang pada 32–36 minggu;Rencana sesar bila menetap|Batasi sesar tanpa indikasi;Berhenti merokok;Hindari periksa dalam dan hubungan seksual
solusio-plasenta|Perdarahan, hemoglobin, dan pembekuan dipantau;Kehamilan berikutnya diawasi ketat|
inkompetensi-serviks|Panjang serviks dinilai berkala|Jarak hamil cukup;Cerclage atau progesteron sesuai indikasi pada kehamilan berikutnya
polihidramnion|USG cairan ketuban dan pertumbuhan tiap 1–2 minggu|Kendalikan diabetes;Skrining kelainan janin
malpresentasi|Letak janin dinilai ulang mulai 36 minggu|Versi luar ditawarkan mulai 36–37 minggu bila memenuhi syarat;Rencana persalinan di rumah sakit
gemelli|USG tiap 2–4 minggu sesuai korionisitas|Pemindahan satu embrio pada bayi tabung;Zat besi dan folat cukup
kelainan-janin|USG lanjutan dan rencana persalinan bersama spesialis anak|
cpd|Kemajuan persalinan dinilai dengan partograf;Rencana kehamilan berikutnya|Tidak selalu dapat dicegah;Gizi baik sejak kecil dan kendalikan diabetes
anemia-kehamilan|Hemoglobin diulang setelah 4 minggu zat besi|Tablet tambah darah selama hamil;Obat cacing setelah trimester pertama;Makanan kaya zat besi|h:Minum dengan vitamin C, jauhkan dari teh dan kopi
iufd|Dukungan berduka, luka, dan suasana hati dinilai 2–6 minggu;Penyebab dicari sebelum hamil lagi|Hitung gerak janin;Kendalikan diabetes, hipertensi, dan sifilis;Berhenti merokok
ruptur-uteri|Hemoglobin, luka, dan rencana kontrasepsi dinilai|Persalinan bekas sesar di rumah sakit;Hati-hati dengan oksitosin dan misoprostol
distosia|Trauma jalan lahir, fistula, dan bayi dinilai|Partograf;Kendalikan berat bayi pada diabetes;Persalinan oleh tenaga terlatih
prolaps-tali-pusat|Kondisi bayi dan ibu dinilai setelah lahir|Hindari memecah ketuban saat kepala belum masuk;Ibu letak lintang segera ke RS saat ketuban pecah
hipoksia-janin|Skor Apgar, kejang, dan perkembangan bayi dinilai|Pantau denyut jantung janin saat persalinan;Hindari kontraksi berlebihan
robekan-serviks|Perdarahan dan luka dinilai;Panjang serviks pada kehamilan berikutnya|Jangan mengejan sebelum pembukaan lengkap;Persalinan bantuan sesuai syarat
retensio-plasenta|Perdarahan, demam, dan sisa plasenta dinilai|Manajemen aktif kala III;Waspada plasenta melekat pada bekas sesar
inversio-uteri|Perdarahan dan letak rahim dinilai|Jangan menarik tali pusat sebelum rahim berkontraksi
hpp|Hemoglobin diulang dan zat besi diberikan;Suasana hati ibu dinilai|Oksitosin segera setelah bayi lahir;Atasi anemia sebelum persalinan;Persalinan di fasilitas
syok-obstetri|Urine, laktat, dan fungsi organ dipantau;Evaluasi sindrom Sheehan bila tidak bisa menyusui|Atasi anemia;Deteksi dini perdarahan dan sepsis
inkontinensia-pascapersalinan|Gejala dinilai 6 minggu dan 3 bulan|Latihan dasar panggul saat hamil dan nifas;Hindari konstipasi
tromboflebitis-kehamilan|Bengkak, sesak, dan antikoagulan dinilai|Mobilisasi dini;Cukup minum;Profilaksis pada risiko tinggi
subinvolusio|Tinggi rahim dan lokia dinilai|Menyusui dini;Pastikan plasenta lengkap;Kosongkan kandung kemih
bartholin|Bengkak dinilai 48–72 jam dan kateter kecil dinilai|Pakai kondom;Kebersihan area kelamin|l:Usia di atas 40 tahun perlu biopsi untuk menyingkirkan kanker
malformasi-genital|Haid, fungsi seksual, dan kesuburan dinilai;Skrining ginjal|Tidak dapat dicegah;Nyeri tiap bulan tanpa haid pada remaja perlu diperiksa
prolaps-organ-panggul|Derajat prolaps dan pesarium dinilai tiap 3–6 bulan|Latihan dasar panggul;Atasi batuk kronik dan konstipasi;Berat badan sehat
corpus-alienum-vagina|Keputihan dinilai 1–2 minggu|Ganti tampon tiap 4–8 jam;Edukasi anak|a:Pertimbangkan kekerasan seksual pada anak
kista-gartner|Dinilai bila membesar atau mengganggu|Tidak dapat dicegah;Periksa saluran kemih bila besar
fistula-obstetri|Kebocoran urine dinilai setelah perbaikan;Dukungan sosial dan psikologis|Persalinan oleh tenaga terlatih;Partograf dan rujukan tepat waktu
kista-nabothi|Tidak perlu kontrol khusus;Skrining serviks tetap sesuai jadwal|Tidak perlu dicegah karena jinak
polip-serviks|Hasil patologi ditinjau dan perdarahan dinilai|Tidak dapat dicegah;Perdarahan setelah hubungan diperiksa
vulnus-vulva|Luka dan BAK dinilai|Alas pelindung saat bersepeda;Curigai kekerasan seksual bila cerita tidak cocok
endometriosis|Nyeri dan efek hormon dinilai 3–6 bulan|Tidak dapat dicegah;Nyeri haid yang mengganggu sekolah atau kerja diperiksa dini
pua|Pola perdarahan dan hemoglobin dinilai 1–3 bulan|Berat badan sehat;Kendalikan tiroid dan PCOS|l:Perdarahan setelah menopause selalu perlu diperiksa
menopause|Gejala, tekanan darah, dan risiko tulang dinilai tiap tahun|Kalsium dan vitamin D cukup;Latihan beban;Berhenti merokok
pcos|Berat badan, gula darah, dan siklus haid dinilai tiap 6–12 bulan|Berat badan sehat dan aktif;Lindungi endometrium bila haid jarang
kanker-serviks|Pemeriksaan panggul dan gejala berkala setelah terapi|
kanker-endometrium|Perdarahan dan pemeriksaan panggul berkala|Berat badan sehat;Atasi haid jarang;Progestin saat estrogen pada wanita dengan rahim
kanker-ovarium|CA-125, pencitraan, dan gejala dinilai|Konseling BRCA pada riwayat keluarga;Kembung menetap pada wanita di atas 50 tahun diperiksa
kista-ovarium|USG ulang 6–12 minggu pada kista fungsional|Pil kontrasepsi dapat mencegah kista baru;Nyeri mendadak adalah darurat
torsi-ruptur-kista|Nyeri, hemoglobin, dan USG dinilai|Pantau kista besar;Batasi aktivitas berat selama kista besar
koriokarsinoma|hCG tiap minggu sampai normal, lalu tiap bulan|Kontrol hCG setelah mola;Kontrasepsi selama pemantauan
mioma-adenomiosis|Perdarahan, hemoglobin, dan ukuran dinilai 6–12 bulan|Tidak dapat dicegah;Atasi anemia sejak dini|h:Dapat menyebabkan nyeri saat hamil
pubertas-terlambat|Tinggi, pubertas, dan hormon tiap 6 bulan|Gizi cukup;Kendalikan penyakit kronik|a:Perhatikan dampak psikologis di sekolah
fam|USG ulang 6–12 bulan bila tidak diangkat|Tidak dapat dicegah;Kenali perubahan payudara
kanker-payudara|Pemeriksaan tiap 3–6 bulan dan mamografi tahunan|Menyusui, aktif, dan batasi alkohol;SADARI, SADANIS, dan mamografi sesuai usia
ginekomastia|Dinilai 6 bulan, sering membaik pada remaja|Tinjau obat seperti spironolakton;Hindari steroid anabolik
hipomastia|Perkembangan pubertas dan dampak psikologis dinilai|Umumnya variasi normal dan tidak perlu dicegah
infertilitas|Rencana dievaluasi tiap 3–6 bulan|Cegah infeksi menular seksual;Berat badan sehat;Berhenti merokok;Jangan menunda evaluasi pada usia di atas 35 tahun
disfungsi-ereksi|Fungsi seksual dan jantung dinilai 3 bulan|Kendalikan diabetes dan tekanan darah;Berhenti merokok;Aktif bergerak
gangguan-ejakulasi|Kepuasan dan obat dinilai 4–8 minggu|Kelola cemas;Komunikasi pasangan;Tinjau SSRI
emesis-gravidarum||Makan porsi kecil sebelum lapar;Jahe dan istirahat cukup;Hindari bau yang memicu
kecacingan-hamil||Alas kaki, jamban, dan cuci tangan;Obat cacing setelah trimester pertama sesuai program
gea-hamil||Air matang dan cuci tangan;Hindari makanan mentah;Oralit sejak diare pertama
kb-nifas||Bahas kontrasepsi sejak kunjungan hamil;Metode amenore laktasi hanya efektif dengan syarat ASI penuh|m:Metode progestin dan IUD tidak mengurangi ASI
vulvitis||Hindari sabun wangi dan bilas vagina;Pakaian dalam katun dan kering;Kendalikan gula darah
hematoma-vulva|Ukuran, nyeri, dan hemoglobin dinilai 24 jam|Episiotomi hanya bila perlu;Penjahitan yang teliti;Pelindung saat olahraga
spina-bifida|Fungsi tungkai, BAK, BAB, dan kulit dinilai berkala;Waspadai hidrosefalus dan tethered cord bila fungsi memburuk;Kontrol multidisiplin bedah saraf, urologi, rehabilitasi||a:Hindari paparan lateks berulang karena risiko alergi;h:Asam folat dosis lebih tinggi sebelum kehamilan berikutnya atas anjuran dokter
fenilketonuria|Kadar fenilalanin darah dipantau rutin, lebih sering pada bayi;Tumbuh kembang dan status gizi dinilai berkala;Diet dijalankan seumur hidup|Skrining bayi baru lahir agar diet dimulai sebelum terjadi kerusakan otak;Konseling genetik untuk kehamilan berikutnya|h:Kendalikan fenilalanin sebelum dan selama hamil karena kadar tinggi merusak janin
hidrosefalus|Lingkar kepala bayi diukur tiap kunjungan;Pasien dengan pirau dinilai untuk sumbatan dan infeksi: nyeri kepala, muntah, demam, mengantuk|Asam folat sebelum dan awal kehamilan;Cegah dan obati infeksi TORCH serta meningitis;Cegah cedera kepala|a:Ubun-ubun menonjol dan mata seperti matahari terbenam adalah tanda darurat;l:Gangguan jalan, demensia, dan inkontinensia mengarah ke hidrosefalus tekanan normal
ensefalokel|Luka operasi, kebocoran cairan otak, dan tanda infeksi dipantau;Tumbuh kembang serta lingkar kepala dinilai berkala|
anensefali|Dukungan berduka dan pendampingan psikologis keluarga;Konsultasi prakonsepsi sebelum kehamilan berikutnya|
mikrosefali|Lingkar kepala dan perkembangan dipantau tiap kunjungan;Skrining kejang, penglihatan, dan pendengaran|
dmd|Fungsi paru dan jantung dinilai berkala walau belum ada keluhan;Pantau kekuatan, kontraktur, skoliosis, dan efek samping steroid|Konseling genetik dan pemeriksaan pembawa sifat pada ibu serta saudara perempuan;Vaksin influenza dan pneumokokus untuk mencegah komplikasi paru|a:Anak laki-laki yang terlambat berjalan atau sering jatuh perlu pemeriksaan CK
cerebral-palsy|Tumbuh kembang, gizi, dan kemampuan menelan dinilai berkala;Pantau panggul, skoliosis, nyeri, dan kejang|Pemeriksaan kehamilan teratur dan persalinan aman;Cegah kelahiran prematur, asfiksia, ikterus berat, dan meningitis|a:Mulai stimulasi dan fisioterapi sedini mungkin
infeksi-cmv|Bayi kongenital: pendengaran dan perkembangan diperiksa berulang sampai usia sekolah;Pasien imunokompromais: pantau penglihatan dan darah lengkap selama antivirus|Cuci tangan setelah mengganti popok atau menyeka air liur anak;Ibu hamil tidak berbagi alat makan dengan balita|h:Infeksi primer saat hamil perlu dirujuk ke fetomaternal
meningitis|Pendengaran diperiksa setelah sembuh, terutama pada anak;Pantau kejang, gangguan belajar, dan kelemahan sisa|
ensefalitis|Nilai fungsi kognitif, perilaku, dan kejang setelah pulang;Rehabilitasi sesuai gejala sisa|
malaria-serebral|Parasitemia diperiksa berulang sampai negatif;Pantau gula darah, kejang, dan gejala sisa saraf|
tetanus|Spasme, napas, dan ketidakstabilan otonom dipantau di ruang intensif;Lengkapi vaksin tetanus karena penyakit ini tidak menimbulkan kekebalan|
neuritis-vestibularis|Nilai ulang keseimbangan dalam beberapa minggu;Pusing menetap memerlukan rehabilitasi vestibular|Tidak ada pencegahan khusus;Mulai latihan gerak sedini mungkin agar tidak berkepanjangan|l:Cegah jatuh selama fase pusing dan hentikan obat penekan vestibular secepatnya
tetanus-neonatorum|Pantau spasme, napas, dan asupan nutrisi;Tumbuh kembang dinilai setelah pulang|
toksoplasmosis-serebral|Respons klinis dan pencitraan dinilai setelah sekitar 2 minggu terapi;Profilaksis sekunder sampai kekebalan pulih|
abses-otak|Pencitraan otak ulang untuk menilai penyusutan abses;Pantau kejang dan defisit neurologis|Obati tuntas infeksi telinga, sinus, dan gigi;Cegah endokarditis pada penyakit jantung berisiko tinggi|a:Anak dengan penyakit jantung bawaan sianotik lebih berisiko
aids-komplikasi||Tes HIV dini dan ARV segera tanpa putus;Profilaksis kotrimoksazol dan terapi pencegahan TB bila memenuhi syarat|h:ARV diteruskan selama hamil dan menyusui;a:Bayi dari ibu HIV mendapat profilaksis dan tes dini
mielitis|Kekuatan, sensasi, BAK, dan BAB dinilai berkala;Cari penyakit demielinasi bila berulang|Tidak ada pencegahan khusus;Cegah luka tekan, trombosis, dan infeksi saluran kemih selama lemah
poliomielitis|Kekuatan otot dinilai ulang setelah 60 hari;Setiap lumpuh layu akut dilaporkan untuk surveilans|
rabies|Pastikan jadwal vaksin pascapajanan selesai;Pantau reaksi vaksin dan serum|
tumor-otak|Pencitraan berkala sesuai jenis tumor;Pantau kejang, fungsi kognitif, dan efek samping steroid|Umumnya tidak dapat dicegah;Hindari radiasi kepala yang tidak perlu|a:Muntah pagi, jalan goyah, dan kepala membesar perlu pemeriksaan segera
ensefalopati|Kesadaran dan penyebab metabolik dinilai berulang;Fungsi kognitif dinilai setelah pulih|Kendalikan penyakit hati, ginjal, dan gula darah;Hindari obat penenang pada pasien berisiko|l:Dosis obat disesuaikan dengan fungsi ginjal
koma|GCS, pupil, dan refleks batang otak dicatat berkala;Cegah luka tekan, aspirasi, dan trombosis|Kendalikan gula darah dan tekanan darah;Simpan obat dan bahan kimia dengan aman;Helm dan sabuk pengaman
mati-batang-otak|Pemeriksaan ulang sesuai protokol rumah sakit oleh tim yang berwenang;Komunikasi jelas dan pendampingan keluarga|Cegah cedera kepala dan stroke;Tangani henti jantung dan edema otak sedini mungkin
arteritis-kranial|Gejala, LED, dan CRP dipantau selama steroid diturunkan;Pantau gula darah, tekanan darah, dan kepadatan tulang|Tidak dapat dicegah;Kebutaan dicegah dengan memulai steroid segera saat dicurigai|l:Hampir selalu mengenai usia di atas 50 tahun
neuralgia-trigeminal|Respons dan efek samping obat dinilai berkala;Pengguna karbamazepin: natrium dan darah lengkap|Serangan dikurangi dengan menghindari pencetus seperti angin dingin atau sentuhan;Jangan menghentikan obat mendadak|l:Mulai dosis rendah karena mudah pusing dan jatuh
cluster-headache|Catat frekuensi serangan dan respons terapi;Pengguna verapamil: EKG berkala|Hindari alkohol dan rokok selama periode serangan;Tidur teratur
sah|Pantau vasospasme, hidrosefalus, dan natrium pada fase akut;Setelah pulang: fungsi kognitif, suasana hati, dan pencitraan aneurisma|Berhenti merokok;Kendalikan tekanan darah;Skrining aneurisma bila dua atau lebih keluarga inti terkena
ensefalopati-hipertensi|Tekanan darah diturunkan bertahap dan dipantau ketat;Kontrol dalam beberapa hari setelah pulang|Minum obat hipertensi teratur;Periksa tekanan darah berkala dan kurangi garam|h:Pada kehamilan pikirkan eklamsia
lesi-batang-otak|Fungsi menelan, napas, dan gerak mata dinilai berkala;Rehabilitasi terpadu|Kendalikan faktor risiko stroke;Cegah cedera kepala
meniere|Audiometri berkala;Catat frekuensi vertigo, tinitus, dan pendengaran|Kurangi garam dan kafein bila memicu serangan;Kelola stres dan tidur cukup|l:Cegah jatuh saat serangan
vertigo-sentral|Tanda serebelum dan saraf kranial diperiksa ulang;Tindak lanjut stroke bila itu penyebabnya|Kendalikan tekanan darah, gula darah, dan lipid;Berhenti merokok
alzheimer||Aktivitas fisik, interaksi sosial, dan kegiatan yang merangsang otak;Kendalikan hipertensi, diabetes, dan gangguan pendengaran;Tidak merokok|l:Hindari obat antikolinergik dan obat penenang
parkinson||Tidak ada pencegahan yang terbukti;Olahraga teratur mempertahankan gerak;Cegah jatuh dengan rumah yang aman|l:Hindari metoklopramid dan antipsikotik tipikal karena memperberat gejala
tics-facialis|Nilai dampak pada sekolah atau kerja;Pantau efek samping obat bila diberikan|Kurangi stres dan kelelahan yang memicu;Jangan menegur anak karena tic|a:Banyak tic anak mereda saat remaja
gangguan-gerak-lain|Nilai gangguan aktivitas dan efek samping obat;Tinjau obat yang dapat memicu gangguan gerak|Pakai antipsikotik dan antiemetik penghambat dopamin sesingkat mungkin;Skrining penyakit Wilson pada usia muda
epilepsi||Minum obat teratur dan tidur cukup;Cegah cedera kepala, infeksi otak, dan stroke;Hindari alkohol berlebihan|h:Hindari valproat pada perempuan yang dapat hamil dan beri asam folat;a:Pantau prestasi belajar dan perilaku
sklerosis-multipel|Kekambuhan dan MRI dipantau berkala;Laboratorium sesuai obat pengubah penyakit|Tidak ada pencegahan yang terbukti;Berhenti merokok dan cukupi vitamin D;Hindari kepanasan yang memperberat gejala
als|Fungsi napas, menelan, dan berat badan dinilai berkala;Rencana perawatan lanjutan dibahas sejak awal|Tidak dapat dicegah;Aspirasi dan malnutrisi dicegah dengan penilaian menelan dini
transeksi-spinal||Helm, sabuk pengaman, dan tidak menyelam di air dangkal;Cegah luka tekan, trombosis, dan infeksi saluran kemih
sindrom-kauda-ekuina|Fungsi BAK, BAB, seksual, dan kekuatan tungkai dinilai setelah operasi;Rehabilitasi dasar panggul|Kenali baal sadel dan gangguan BAK sebagai darurat;Tangani HNP besar dengan kontrol ketat
kandung-kemih-neurogenik||Kateter berkala bersih dengan teknik benar;Cukup minum;Lindungi ginjal dengan mencegah urine tertahan
siringomielia|Kekuatan, sensasi suhu, dan MRI dipantau berkala;Waspadai luka bakar tanpa nyeri|Hindari mengejan dan mengangkat beban berat;Lindungi tangan yang baal
mielopati|Cara berjalan, kekuatan tangan, dan refleks dinilai berkala;Memburuk berarti rujuk segera|Hindari manipulasi leher;Atasi defisiensi B12 dan stenosis servikal sejak dini
dorsal-root-syndrome|Nyeri dan sensasi per dermatom dinilai ulang;Cari lesi struktural bila menetap|Vaksin herpes zoster pada usia lanjut;Posisi kerja yang baik
kompresi-medula-akut|Kekuatan, sensasi, BAK, dan BAB dinilai ketat;Nilai ulang nyeri punggung pada pasien kanker|Pasien kanker dengan nyeri punggung baru diperiksa segera;Obati TB tulang dan osteoporosis
sindrom-radikular|Nilai kekuatan dan nyeri dalam 4–6 minggu;Defisit yang bertambah berarti rujuk|Teknik mengangkat yang benar;Penguatan otot inti dan berat badan ideal
hnp|Nilai ulang dalam 4–6 minggu;Rujuk bila lemah memberat atau ada gangguan BAK dan BAB|Penguatan otot inti;Hindari mengangkat sambil memutar;Berhenti merokok|l:Pikirkan stenosis dan fraktur kompresi
fraktur-basis-kranii|Kebocoran cairan dari hidung atau telinga, demam, dan pendengaran dipantau;Nilai fungsi saraf wajah|Helm standar dan sabuk pengaman;Cegah jatuh dari ketinggian
nyeri-nosiseptik|Skala nyeri dan fungsi dinilai tiap kunjungan;Hentikan analgesik yang tidak bermanfaat|Pemanasan sebelum aktivitas;Perbaiki posisi kerja|l:Utamakan parasetamol dan OAINS topikal
nyeri-neuropatik|Respons dinilai setelah 2–4 minggu lalu dosis disesuaikan;Pantau kantuk, pusing, dan suasana hati|Kendalikan gula darah;Vaksin herpes zoster;Cukupi vitamin B12 pada pengguna metformin lama|l:Mulai dosis rendah untuk mencegah jatuh
sindrom-horner|Penyebab dicari sampai jelas;Nilai ulang pupil dan kelopak|Tidak ada pencegahan khusus;Horner dengan nyeri leher mendadak diperlakukan sebagai diseksi karotis|a:Pada bayi singkirkan neuroblastoma
neuropati-jeratan|Kekuatan dan sensasi dinilai tiap 4–6 minggu;Rujuk bila otot mengecil|Hindari tekanan lama pada siku, pergelangan, dan lutut;Jeda pada pekerjaan berulang
neuropati-simetris|Sensasi kaki, refleks, dan luka diperiksa tiap kontrol;Gula darah dan B12 berkala|Kendalikan diabetes;Batasi alkohol;Periksa kaki setiap hari
pleksopati|Kekuatan dinilai berkala dan EMG bila belum pulih;Latihan mencegah kontraktur|Alat pelindung saat berkendara dan olahraga kontak;Posisi yang benar saat operasi|a:Cedera pleksus saat lahir perlu latihan dini
gbs|Kapasitas vital, menelan, dan irama jantung dipantau pada fase akut;Rehabilitasi dan nyeri dinilai setelah pulang|Tidak ada pencegahan khusus;Makanan matang mengurangi infeksi Campylobacter yang dapat mendahuluinya
miastenia-gravis||Hindari obat pemicu seperti aminoglikosida, kuinolon, dan makrolida;Vaksin influenza dan segera obati infeksi|h:Kehamilan perlu pemantauan bersama neurologi;a:Bayi dari ibu miastenia dipantau untuk kelemahan sementara
krisis-miastenik|Kapasitas vital dan kemampuan batuk dipantau;Obat jangka panjang ditinjau sebelum pulang|Obati infeksi sejak dini;Jangan menghentikan obat sendiri;Bawa daftar obat yang harus dihindari
krisis-kolinergik|Napas, sekret, dan nadi dipantau;Dosis antikolinesterase ditinjau ulang|Minum piridostigmin sesuai dosis;Simpan pestisida terkunci
neurofibromatosis|Tekanan darah, kulit, tulang belakang, dan penglihatan diperiksa tiap tahun;Benjolan yang membesar cepat atau nyeri dirujuk|Tidak dapat dicegah;Konseling genetik keluarga|a:Periksa mata dan perkembangan belajar secara berkala
amnesia-pasca-trauma||Helm dan sabuk pengaman;Jangan kembali berolahraga kontak sebelum pulih penuh
mci|Fungsi kognitif dinilai tiap 6–12 bulan;Tinjau obat, depresi, dan gangguan tidur|Aktivitas fisik teratur;Kendalikan tekanan darah dan gula darah;Alat bantu dengar bila perlu
insomnia|Catatan tidur dinilai setelah 2–4 minggu;Hentikan obat tidur secepat mungkin|Jam tidur teratur;Hindari layar, kafein, dan tidur siang lama;Kamar gelap dan tenang|l:Hindari benzodiazepin karena risiko jatuh dan bingung
tremor-esensial||Kurangi kafein dan kelelahan;Tinjau obat yang memperberat, misalnya beta-agonis
cts|Nilai gejala setelah 4–6 minggu bidai;Rujuk bila otot tenar mengecil|Pergelangan netral saat mengetik;Jeda pada gerakan berulang;Kendalikan diabetes dan hipotiroid|h:Pada kehamilan sering membaik setelah melahirkan
artritis|Nyeri, bengkak, dan fungsi dinilai 2–6 minggu;Efek OAINS dipantau|Berat badan sehat;Latihan teratur;Lindungi sendi dari cedera
osteoartritis|Nyeri dan fungsi tiap 3 bulan|Turunkan berat badan;Latihan kuatkan paha;Hindari jongkok lama|l:Parasetamol dan OAINS topikal lebih aman
artritis-septik|Sendi, CRP, dan gerak dinilai tiap hari|Kendalikan diabetes dan artritis reumatoid;Teknik steril suntikan sendi
fraktur-klavikula|Foto dan gerak bahu dinilai 2–6 minggu|Pelindung saat olahraga;Cegah jatuh
fraktur-wajah|Gigitan, penglihatan, dan rasa wajah dinilai|Helm penuh dan sabuk pengaman;Pelindung mulut
trauma-vertebra|Saraf dan foto dinilai berkala|Jangan memindahkan korban tanpa imobilisasi;Sabuk pengaman
dislokasi|Gerak, stabilitas, dan saraf dinilai 1–3 minggu|Penguatan otot;Hindari posisi berisiko setelah reposisi
osteogenesis-imperfekta|Patah tulang, pendengaran, dan tulang belakang dinilai|Tidak dapat dicegah;Konseling genetik;Cegah jatuh|a:Jangan langsung mengira kekerasan, tetapi tetap dievaluasi
rakitis|Vitamin D, fosfatase alkali, dan pertumbuhan dinilai 3 bulan|Sinar matahari cukup;Vitamin D pada bayi ASI sesuai anjuran
osteoporosis|DXA tiap 1–2 tahun;Kepatuhan obat dinilai|Kalsium dan vitamin D;Latihan beban;Cegah jatuh dan berhenti merokok
akondroplasia|Lingkar kepala, perkembangan, dan henti napas dinilai|Tidak dapat dicegah;Konseling genetik;Berat badan sehat|a:Hindari posisi duduk tanpa sandaran pada bayi
displasia-fibrosa|Foto, nyeri, dan hormon dinilai|Tidak dapat dicegah;Hindari trauma pada tulang yang terkena
mikrosomia-hemifasial|Rahang, pendengaran, dan napas dinilai sampai selesai tumbuh|Tidak dapat dicegah;Skrining pendengaran saat lahir
tenosinovitis-supuratif|Gerak jari dan luka dinilai 24–48 jam|Rawat luka tusuk tangan segera;Sarung tangan kerja
tumor-tulang|Foto lokal dan dada berkala|Tidak dapat dicegah;Nyeri tulang malam hari diperiksa|a:Osteosarkoma sering muncul di sekitar lutut remaja
kista-ganglion|Dinilai bila nyeri atau kambuh|Tidak perlu dicegah;Jangan dipukul dengan benda berat
deformitas-spinal|Sudut Cobb tiap 4–12 bulan selama tumbuh|Tidak dapat dicegah;Skrining sekolah
teratoma-sakrokoksigeal|AFP dan colok dubur berkala sampai 3 tahun|Tidak dapat dicegah;Persalinan direncanakan di rumah sakit rujukan
spondilolistesis|Nyeri, saraf, dan foto dinilai|Penguatan otot inti;Hindari hiperekstensi berulang
cedera-ligamen-panggul|Nyeri dan jalan dinilai 2–4 minggu|Pemanasan;Sabuk pengaman|h:Nyeri simfisis saat hamil biasanya membaik setelah melahirkan
ddh|Panggul diperiksa pada setiap kunjungan bayi sampai berjalan|Bedong longgar pada panggul;USG panggul pada letak sungsang|a:Gendongan dengan paha terbuka mendukung panggul
nekrosis-kaput-femur|MRI atau foto dan nyeri dinilai|Steroid sesingkat mungkin;Hindari alkohol berlebihan
tendinitis-bursitis|Nyeri dan gerak dinilai 2–6 minggu|Pemanasan dan beban bertahap;Jeda pada gerakan berulang
ruptur-achilles|Kekuatan jinjit dinilai 6–12 minggu|Pemanasan;Hindari kuinolon pada lansia berisiko
cedera-ligamen-lutut|Stabilitas dan otot paha dinilai|Latihan keseimbangan dan teknik mendarat;Sepatu sesuai
instabilitas-ankle|Keseimbangan dan cedera ulang dinilai|Latihan keseimbangan dan penyangga pergelangan
deformitas-kongenital-kaki|Koreksi gips dan sepatu dinilai sampai usia 4 tahun|Tidak dapat dicegah;Kekambuhan dicegah dengan brace yang dipakai benar|a:Gips Ponseti dimulai pada minggu-minggu awal
claw-drop|Kekuatan dan luka kaki dinilai|Cegah tekanan pada siku dan lutut;Periksa saraf pada kusta
sindaktili-polidaktili|Fungsi dan parut jari dinilai|Tidak dapat dicegah;Tanyakan riwayat keluarga dan cari kelainan bawaan lain
osteomielitis|CRP dan foto dinilai 2–6 minggu|Rawat patah tulang terbuka segera;Kendalikan gula darah dan rawat kaki
sarkoma-jaringan-lunak|MRI lokal dan CT dada berkala|Tidak dapat dicegah;Benjolan dalam lebih dari 5 cm dirujuk
lipoma||Tidak dapat dicegah;Biopsi bila cepat membesar atau nyeri
ulkus-dekubitus|Ukuran dan infeksi luka dinilai tiap minggu|Ubah posisi tiap 2 jam;Kasur khusus;Protein cukup dan kulit kering
sprain-strain|Bengkak dan fungsi dinilai 1–2 minggu|Pemanasan dan sepatu sesuai;Latihan keseimbangan
nyeri-sendi-nonspesifik||Aktif bergerak;Berat badan sehat;Hindari posisi sama terlalu lama
stenosis-lumbal||Aktif dan berat badan sehat;Latihan fleksi;Hindari berdiri lama
frozen-shoulder|Gerak bahu dinilai 4–6 minggu|Gerakkan bahu dini setelah cedera;Kendalikan diabetes
fibromialgia||Aktivitas aerobik bertahap;Tidur cukup;Kelola stres
`;

type P = NonNullable<DzPlus["pop"]>;
export const ISI_T: [string, Partial<DzPlus>][] = X.trim().split("\n").map((b) => {
	const [id, k, c, p] = b.split("|"), pisah = (s?: string) => (s ? s.split(";") : []), pop: P = {};
	for (const s of pisah(p)) pop[s[0] as keyof P] = s.slice(2);
	return [id, { ...(k ? { ktrl: pisah(k) } : {}), ...(c ? { cegah: pisah(c) } : {}), ...(p ? { pop } : {}) }];
});
/** bagian yang benar-benar diisi berkas ini, diisi saat penggabungan: "id:ktrl", "id:cegah", "id:pop" */
export const BARU_T = new Set<string>();
export const CATAT_T = "Ringkasan belajar 9.1, belum ditelaah klinisi. Cocokkan dengan pedoman setempat.";
