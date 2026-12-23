/** MedPro 9.1 — catatan pemantauan untuk obat yang kolomnya masih kosong setelah label resmi. Hanya tampilan; tidak dipakai hitung dosis atau skrining. Tanpa impor agar aman dimuat database. */
const X = `paracetamol|Total dosis harian dari semua produk; enzim hati bila dipakai lama atau ada penyakit hati
metamizol|Demam atau sakit tenggorok baru: periksa darah lengkap
sefotaksim|Respons klinis 48–72 jam, diare, dan reaksi alergi
oseltamivir|Mual, perubahan perilaku pada anak, dan respons klinis
nistatin|Lesi mulut hilang; teruskan 48 jam setelah bersih
pirantel|Tinja ulang bila gejala menetap
mebendazol|Tinja ulang bila perlu; enzim hati dan darah pada terapi lama
budesonid|Kontrol asma, teknik alat, sariawan, dan tinggi badan anak
ambroksol|Ruam kulit dan perubahan dahak
nac|Bronkospasme pada inhalasi dan reaksi anafilaktoid pada infus
setirizin|Kantuk dan kendali gatal
loratadin|Kendali gejala alergi dan kantuk
ctm|Kantuk, retensi urine, dan bingung pada lansia
difenhidramin|Kantuk, jatuh, dan retensi urine pada lansia
domperidon|EKG pada risiko QT panjang dan lama pakai
metoklopramid|Gerakan tak terkendali, gelisah, dan lama pakai maksimal 5 hari
lansoprazol|Magnesium dan B12 pada pemakaian lama; tinjau kebutuhan
antasida|Pola BAB, jarak dengan obat lain, dan kadar elektrolit pada gangguan ginjal
sukralfat|Konstipasi dan jarak 2 jam dengan obat lain
loperamid|Frekuensi BAB, kembung, dan tanda diare berdarah
oralit|Tanda dehidrasi, urine, dan berat badan
zinc|Muntah setelah minum; lengkapi 10 hari
laktulosa|Frekuensi BAB, kembung, dan elektrolit pada dosis tinggi
bisakodil|Kram perut dan pemakaian tidak berkepanjangan
hiosin|Mulut kering, retensi urine, dan nadi
nifedipin|Tekanan darah, nyeri kepala, dan bengkak kaki
isdn|Tekanan darah, nyeri kepala, dan jeda bebas nitrat
aspirin|Perdarahan, nyeri lambung, dan sesak pada asma
midazolam|Saturasi, napas, dan kesadaran sampai pulih
epinefrin|Nadi, tekanan darah, irama jantung, dan kekambuhan reaksi
nalokson|Napas dan kesadaran karena efeknya lebih singkat daripada opioid
adenosin|EKG terus-menerus saat pemberian dan rekaman irama
atropin|Nadi, sekret, pupil, dan suhu
dekstrosa|Gula darah 15 menit kemudian dan berulang; lokasi infus
vitk|INR dan tanda perdarahan
diltiazem|Nadi, tekanan darah, EKG, dan bengkak kaki
verapamil|Nadi, tekanan darah, EKG, dan konstipasi
gtn|Tekanan darah, nyeri dada, dan nyeri kepala
ismn|Tekanan darah, nyeri kepala, dan jeda bebas nitrat
streptokinase|Perdarahan, tekanan darah, dan EKG reperfusi
dobutamin|EKG, tekanan darah, urine, dan perfusi
dopamin|EKG, tekanan darah, urine, dan lokasi infus
hidralazin|Tekanan darah, nadi, dan nyeri sendi mirip lupus
metildopa|Tekanan darah, enzim hati, hemoglobin, dan suasana hati
labetalol|Tekanan darah, nadi, sesak, dan enzim hati
nikardipin|Tekanan darah ketat dan peradangan vena
kcl|Kalium berulang, EKG, dan kecepatan infus
natbik|pH, bikarbonat, natrium, dan kalium
sitagliptin|HbA1c, fungsi ginjal, dan nyeri perut hebat
alendronat|Kalsium, vitamin D, nyeri menelan, dan DXA berkala
asamfolat|Hemoglobin; pastikan B12 tidak kurang
vitb12|Hemoglobin, B12, dan kalium pada awal terapi berat
tiamin|Perbaikan gejala dan reaksi alergi pada suntikan
fenoksimetilpenisilin|Ruam, respons klinis, dan lengkapnya hari minum
benzatin|Reaksi alergi 30 menit setelah suntik dan jadwal berikutnya
sefuroksim|Respons klinis, diare, dan ruam
seftazidim|Fungsi ginjal, kesadaran, dan respons klinis
piptazo|Fungsi ginjal, kalium, dan darah lengkap
nitrofurantoin|Fungsi ginjal, batuk atau sesak, dan kesemutan pada pemakaian lama
terbinafin|Enzim hati sebelum mulai, perubahan rasa, dan ruam
valasiklovir|Fungsi ginjal, asupan cairan, dan bingung pada lansia
ivermektin|Gatal pascaterapi dan kesadaran pada beban Loa loa tinggi
praziquantel|Pusing, kejang pada neurosistiserkosis, dan tinja ulang
artemeter|Parasit hari ke-3, respons demam, dan QT bila berisiko
dhp|Parasit hari ke-3 dan ke-28, serta QT
kina|Gula darah, QT, dan telinga berdenging
artesunat|Parasitemia, hemoglobin sampai 4 minggu, dan gula darah
alprazolam|Kantuk, jatuh, dan tanda ketergantungan
levodopa|Gerakan tak terkendali, tekanan darah berdiri, dan halusinasi
triheksifenidil|Bingung, retensi urine, dan tekanan bola mata
betahistin|Frekuensi vertigo dan keluhan lambung
sumatriptan|Nyeri dada, tekanan darah, dan jumlah hari pakai per bulan
kodein|Napas, kantuk, dan konstipasi
fentanil|Napas, saturasi, kesadaran, dan kekakuan dada
pantoprazol|Magnesium dan B12 pada pemakaian lama; tinjau kebutuhan
mesalazin|Kreatinin sebelum mulai dan berkala; perburukan diare
prometazin|Kantuk, napas pada anak, dan lokasi suntik
montelukast|Suasana hati, tidur, dan perilaku
budform|Kontrol asma, jumlah hisapan, nadi, dan sariawan
tamsulosin|Tekanan darah berdiri dan pancaran urine
sildenafil|Tekanan darah, gangguan penglihatan, dan pemakaian nitrat
misoprostol|Kontraksi, perdarahan, suhu, dan diare
metilergometrin|Tekanan darah, kontraksi rahim, dan nyeri dada
dmpa|Pola haid, berat badan, dan jadwal 12 minggu
arangaktif|Jalan napas, suara usus, dan konstipasi
flumazenil|Kesadaran, kantuk berulang, dan kejang
glukagon|Gula darah 15 menit kemudian, muntah, dan beri makan saat sadar
pralidoksim|Kekuatan otot, napas, dan tekanan darah
nacl|Volume, natrium, klorida, dan tanda kelebihan cairan
rl|Volume, kalium, dan tanda kelebihan cairan
permetrin|Gatal dapat menetap 2–4 minggu; lesi baru berarti ulangi evaluasi
salep24|Iritasi kulit dan lesi baru
mikonazol|Lesi 2–4 minggu; INR bila gel mulut bersama warfarin
ketokonazol|Lesi 2–4 minggu; iritasi kulit
klotrimazol|Lesi 2–4 minggu; iritasi kulit
asamfusidat|Respons 7 hari dan resistansi bila dipakai lama
mupirosin|Respons 3–5 hari dan iritasi
gentamisintop|Respons luka; hindari area luas agar tidak terserap
hidrokortisontop|Penipisan kulit pada wajah dan lipatan
betametason|Penipisan kulit, stria, dan lama pakai
desoksimetason|Penipisan kulit, stria, dan lama pakai
klobetasol|Lama pakai maksimal 2 minggu, jumlah maksimal 50 g per minggu, dan penipisan kulit
mometason|Penipisan kulit, atau mimisan pada semprot hidung
asiklovirkrim|Penyembuhan lesi 7–10 hari
kalamin|Kekeringan kulit dan iritasi
tretinoin|Iritasi, pengelupasan, dan pemakaian tabir surya
benzoilperoksida|Iritasi dan pemutihan kain
klindamisintop|Iritasi, dan diare berat walau jarang
asamsalisilat|Iritasi; hindari area luas pada anak
urea|Rasa perih dan kelembapan kulit
emolien|Kelembapan kulit dan iritasi
podofilin|Iritasi setempat dan luas pemakaian
tca|Nyeri terbakar, luka, dan jaringan parut
griseofulvin|Enzim hati pada terapi lama, ruam, dan sensitif matahari
itrakonazol|Enzim hati, gejala gagal jantung, dan interaksi obat
silversulfadiazin|Penyembuhan luka, leukosit pada area luas, dan alergi sulfa
minoksidil|Iritasi kulit kepala, jantung berdebar, dan foto rambut 4–6 bulan
hidrokuinon|Iritasi, warna kulit kebiruan, dan lama pakai
povidoniodin|Iritasi; fungsi tiroid pada area luas atau bayi
klorheksidin|Iritasi dan reaksi alergi; jauhkan dari mata dan telinga tengah
kloramfenikoltm|Perbaikan 48–72 jam dan iritasi mata
gentamisintm|Perbaikan 48–72 jam dan kornea
levofloksasintm|Perbaikan 48–72 jam dan endapan kornea
tetrasiklinsm|Perbaikan mata dan penglihatan kabur sementara
prednisolontm|Tekanan bola mata bila lebih dari 10 hari dan infeksi
airmata|Kenyamanan mata dan jumlah pemakaian per hari
timolol|Tekanan bola mata, nadi, dan sesak
asetazolamid|Kalium, bikarbonat, kesemutan, dan batu ginjal
pilokarpin|Tekanan bola mata, nyeri alis, dan penglihatan malam
atropintm|Silau, tekanan bola mata, dan demam pada anak
olopatadin|Kendali gatal mata dan iritasi
ofloksasin|Perbaikan 48–72 jam dan cairan telinga atau mata
h2o2|Iritasi liang telinga atau luka
karbogliserin|Kelunakan serumen dan nyeri telinga
tetestelinga|Nyeri, cairan telinga, dan keutuhan gendang telinga
oksimetazolin|Lama pakai maksimal 3–5 hari dan hidung tersumbat berulang
flutikason|Teknik semprot atau hirup, mimisan, dan sariawan
nasalsalin|Kenyamanan hidung
pseudoefedrin|Tekanan darah, nadi, dan sulit tidur
dekstrometorfan|Kantuk dan sindrom serotonin bila bersama antidepresan
guaifenesin|Perubahan dahak dan mual
vitamina|Tanda kelebihan: nyeri kepala, muntah, dan ubun-ubun menonjol
vitd|Kalsium dan 25-OH vitamin D pada dosis tinggi
kalsium|Kalsium, konstipasi, dan batu ginjal
piridoksin|Kesemutan pada dosis tinggi jangka panjang
bkompleks|Perbaikan gejala; urine kuning tidak berbahaya
vitc|Keluhan lambung dan batu ginjal pada dosis tinggi
mekobalamin|Kesemutan, hemoglobin, dan B12
klofazimin|Warna kulit, nyeri perut, dan kulit kering
dec|Demam dan nyeri akibat matinya cacing
tinidazol|Mual, rasa logam, dan larangan alkohol
pirimetamin|Darah lengkap dan pemberian asam folinat
spiramisin|Keluhan lambung dan USG janin
entekavir|HBV DNA, enzim hati, dan fungsi ginjal
sofdak|HCV RNA 12 minggu setelah terapi dan aktivasi hepatitis B
tetanusig|Reaksi alergi 30 menit
vaksintd|Nyeri lokal, demam, dan jadwal lanjutan
rabiesvaksin|Reaksi lokal dan kelengkapan jadwal
rabiesig|Reaksi alergi dan luka setelah infiltrasi
ads|Uji kulit, anafilaksis, dan demam seminggu kemudian
sabu|Anafilaksis, waktu bekuan, dan bengkak
prokainpenisilin|Reaksi alergi 30 menit dan gelisah mendadak setelah suntik
sulfasalazin|Darah lengkap dan enzim hati tiap 2–4 minggu di awal
donepezil|Nadi, berat badan, dan fungsi kognitif
flunarizin|Suasana hati, berat badan, dan gejala parkinson
dimenhidrinat|Kantuk dan bingung pada lansia
diosmin|Keluhan nyeri dan perdarahan wasir
hemoroidsupp|Perdarahan dan lama pakai maksimal 7 hari
psilium|Cukup minum, kembung, dan pola BAB
mebeverin|Nyeri perut dan pola BAB
medroksiprogesteron|Pola perdarahan, berat badan, dan suasana hati
noretisteron|Pola perdarahan dan tanda trombosis
kok|Tekanan darah, migrain, dan tanda trombosis
levonorgestrel|Tes hamil bila haid terlambat lebih dari 1 minggu
finasterid|Fungsi seksual, suasana hati, dan PSA yang turun setengah
tamoksifen|Perdarahan vagina, trombosis, dan mata
pentoksifilin|Jarak jalan, tekanan darah, dan perdarahan
cilostazol|Nadi, bengkak, dan tanda gagal jantung
terbutalin|Nadi, kalium, gula darah, dan getaran tangan
atosiban|Kontraksi, denyut jantung janin, dan tekanan darah
karboprost|Perdarahan, tekanan darah, dan sesak
progesteron|Kantuk, perdarahan, dan panjang serviks
ranitidin|Ketersediaan produk: ditarik di banyak negara karena NDMA
esomeprazol|Magnesium dan B12 pada pemakaian lama; tinjau kebutuhan
simetikon|Perut kembung
deksklorfeniramin|Kantuk dan retensi urine
levosetirizin|Kantuk dan fungsi ginjal
ketotifen|Kantuk dan berat badan
bromheksin|Ruam kulit dan keluhan lambung
triamsinolon|Gula darah, infeksi, dan penipisan jaringan di lokasi suntik
triamsinolontop|Penipisan kulit dan lama pakai
sefaleksin|Respons 48–72 jam, diare, dan ruam
akarbose|Kembung, gula darah 2 jam setelah makan, dan enzim hati
fenofibrat|Trigliserida, kreatinin, enzim hati, dan nyeri otot
vaselin|Kelembapan dan folikulitis
lanolin|Reaksi alergi wol
krimdasar|Iritasi kulit
coldcream|Iritasi kulit
zno|Kulit di bawah olesan dan tanda infeksi
pastalassar|Iritasi dan kulit di bawah pasta
sulfurpres|Iritasi dan lesi baru skabies
whitfield|Iritasi dan lesi 2–4 minggu
krotamiton|Gatal dan lesi baru
lcd|Folikulitis, sensitif matahari, dan iritasi
mentol|Iritasi; jauhkan dari wajah bayi
kamfer|Iritasi; tertelan dapat menyebabkan kejang
lidokaintop|Luas area, baal, dan methemoglobinemia pada bayi
azelaik|Rasa perih dan warna kulit
metronidazoltop|Kemerahan 8–12 minggu dan iritasi
eritromisintop|Iritasi dan respons 8–12 minggu
terbinafintop|Lesi 1–2 minggu dan iritasi
nistatintop|Lesi 1–2 minggu dan iritasi
adapalen|Iritasi 2–4 minggu pertama dan tabir surya
kalsipotriol|Jumlah maksimal 100 g per minggu dan kalsium pada area luas
takrolimustop|Rasa terbakar awal dan infeksi kulit
basitrasin|Alergi kontak dan penyembuhan luka
heparinoid|Memar, nyeri, dan iritasi
diklofenakgel|Iritasi kulit; hindari digabung OAINS minum
fluosinolon|Penipisan kulit dan lama pakai
triamsinolonorabase|Penyembuhan sariawan 7 hari dan jamur mulut
gentianviolet|Noda, iritasi, dan luka mukosa
tobramisintm|Perbaikan 48–72 jam dan iritasi mata`;
export const PANTAU_91: Record<string, string> = Object.fromEntries(X.split("\n").map((b) => b.split("|")));
const TANDA = " (ringkasan 9.1, belum ditelaah klinisi)";
export function isiPantau<T extends { id: string; monitor?: string }>(d: T): T { return d.monitor || !PANTAU_91[d.id] ? d : { ...d, monitor: PANTAU_91[d.id] + TANDA }; }
