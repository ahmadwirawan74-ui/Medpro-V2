/**
 * MedPro 9 — pohon pertanyaan anamnesis untuk 20 kelompok keluhan. Materi ajar umum; belum ditelaah klinisi.
 * Satu baris = satu pertanyaan:  id[!wajib][*tanda bahaya][-bahaya bila Tidak] tipe: pertanyaan = pilihan; pilihan > gejala ? syarat ^ alasan bertanya
 * tipe: y ya/tidak · o satu pilihan · m boleh lebih dari satu · t teks · n angka. Pilihan berawalan ~ = tanda bahaya. "syarat" id=nilai (atau id~teks) menampilkan pertanyaan lanjutan.
 */
export type TipeQ = "y" | "o" | "m" | "t" | "n";
export interface Tanya { id: string; q: string; tp: TipeQ; o: string[]; wajib: boolean; bahaya: boolean; /** ya/tidak: jawaban Tidak yang berbahaya */ balik: boolean; /** pilihan yang berbahaya */ buruk: string[]; sym?: string; jika?: [string, string, boolean]; why?: string; bab: string }
export interface Keluhan { id: string; t: string; i: string; L: Tanya[]; bh: string[] }
const urai = (bab: string, s: string): Tanya[] => s.trim().split("\n").map((b0) => {
	let b = b0.trim(), why: string | undefined, jika: Tanya["jika"], sym: string | undefined, o: string[] = []; const ptg = (c: string) => { const i = b.lastIndexOf(c); if (i < 0) return undefined; const x = b.slice(i + c.length).trim(); b = b.slice(0, i).trim(); return x; };
	why = ptg(" ^ "); const j = ptg(" ? "); if (j) { const m = /^(\w+)([=~])(.+)$/.exec(j); if (m) jika = [m[1], m[3].trim(), m[2] === "~"]; } sym = ptg(" > "); const p = ptg(" = "); if (p) o = p.split(";").map((x) => x.trim()); const buruk = o.filter((x) => x.startsWith("~")).map((x) => x.slice(1)); o = o.map((x) => x.replace(/^~/, ""));
	const m = /^(\w+)([!*-]*) (\w): (.*)$/.exec(b); if (!m) throw new Error("anamnesis: " + b0); return { id: m[1], q: m[4], tp: m[3] as TipeQ, o, wajib: m[2].includes("!"), bahaya: m[2].includes("*"), balik: m[2].includes("-"), buruk, sym, jika, why, bab };
});
/** Bagian umum yang ditanyakan pada semua keluhan. */
export const UMUM: Tanya[] = [
	...urai("Riwayat pengobatan", `
obat! t: Obat apa saja yang sudah diminum untuk keluhan ini? Dosis dan hasilnya?
obatrutin! t: Obat rutin, jamu, atau suplemen yang sedang dipakai? ^ Interaksi dan efek samping obat bisa menjadi penyebab keluhan.
`), ...urai("Alergi", `
alergi! o: Ada alergi obat, makanan, atau lateks? = Tidak ada; Ada; Belum tahu
alergid t: Alergi terhadap apa, dan reaksinya seperti apa? ? alergi=Ada
`), ...urai("Riwayat penyakit", `
rpd! m: Penyakit yang pernah atau sedang dialami? = Hipertensi; Diabetes; Asma; TB; Penyakit jantung; Penyakit ginjal; Penyakit hati; Stroke; Kejang; Keganasan; Tidak ada
operasi t: Pernah dirawat atau dioperasi? Kapan dan karena apa?
`), ...urai("Riwayat keluarga", `
keluarga m: Penyakit pada keluarga inti? = Hipertensi; Diabetes; Penyakit jantung; Stroke; Asma atau alergi; TB; Keganasan; Kelainan darah; Tidak ada
serupa o: Ada orang serumah atau sekantor dengan keluhan serupa? = Tidak; Ya; Tidak tahu
`), ...urai("Riwayat sosial", `
rokok o: Kebiasaan merokok? = Tidak pernah; Sudah berhenti; Masih merokok; Perokok pasif
alkohol o: Minum alkohol atau memakai zat lain? = Tidak; Kadang; Rutin; Tidak bersedia menjawab
kerja t: Pekerjaan dan pajanan di tempat kerja?
rumah t: Kondisi rumah, sumber air, dan siapa yang tinggal bersama?
`)];
const K = (id: string, t: string, i: string, s: string, bh: string[] = []): Keluhan => ({ id, t, i, L: urai("Riwayat penyakit sekarang", s), bh });
export const KELUHAN: Keluhan[] = [
	K("demam", "Demam", "termometer", `
onset! o: Sejak kapan demam? = Hari ini; 2–3 hari; 4–7 hari; Lebih dari 7 hari
lama y: Pernah lepas demam lebih dari 24 jam dalam periode ini? ? onset=Lebih dari 7 hari
pola o: Bagaimana pola demamnya? = Terus-menerus; Naik turun; Muncul sore atau malam; Berselang hari; Tidak tahu
ukur n: Suhu tertinggi yang diukur (°C)
gigil! y: Menggigil? > menggigil
batuk! y: Batuk atau pilek? > batuk
telan y: Nyeri menelan? > nyeri_tenggorok
bak! y: Nyeri saat berkemih atau anyang-anyangan? > disuria
diare! y: Diare? > diare
kepala y: Nyeri kepala atau nyeri di belakang mata? > sakit_kepala
otot y: Nyeri otot atau sendi? > nyeri_otot
ruam! y: Muncul ruam atau bintik merah? > ruam
darah!* y: Ada perdarahan: gusi, mimisan, bintik merah, atau tinja hitam? > perdarahan_kulit
pergi! y: Bepergian ke daerah malaria atau pedalaman dalam 1 bulan terakhir? ^ Malaria perlu dipikirkan pada demam setelah dari daerah endemis.
pergid t: Ke mana dan berapa lama? ? pergi=Ya
banjir y: Kontak banjir, sawah, atau kencing tikus?
kuduk!* y: Leher kaku, silau, atau bingung? > kaku_kuduk
lemas!* y: Sangat lemas, tangan kaki dingin, atau tidak bisa minum? > hipotensi`, ["ABC", "infeksi"]),
	K("batuk", "Batuk", "paru", `
onset! o: Berapa lama batuknya? = Kurang dari 1 minggu; 1–2 minggu; 2–8 minggu; Lebih dari 8 minggu
lama2 y: Batuk terus hampir setiap hari selama 2 minggu atau lebih? > batuk_lama ^ Batuk 2 minggu atau lebih perlu pemeriksaan TB.
jenis! o: Kering atau berdahak? = Kering; Berdahak; Berubah-ubah
dahak o: Warna dahaknya? = Bening; Putih; Kuning atau hijau; Berkarat; Berbusa merah muda ? jenis=Berdahak
darah!* y: Batuk disertai darah? > hemoptisis
darahn o: Berapa banyak darahnya? = Bercak; Beberapa sendok; Lebih dari satu gelas ? darah=Ya
sesak!* y: Sesak napas? > sesak
mengi y: Napas berbunyi ngik? > mengi
demam! y: Demam? > demam
malam! y: Keringat malam tanpa aktivitas? > keringat_malam
bb! y: Berat badan turun tanpa sengaja? > bb_turun
kontak! y: Pernah serumah atau dekat dengan pasien TB?
picu m: Apa yang memicu atau memperberat? = Malam hari; Debu; Udara dingin; Aktivitas; Berbaring; Setelah makan; Tidak ada
acei y: Sedang minum obat darah tinggi golongan ACE inhibitor (mis. kaptopril, ramipril)? ^ Batuk kering adalah efek samping yang dikenal.
nyeri y: Nyeri dada saat batuk atau menarik napas? > nyeri_dada_pleuritik`, ["ABC", "respirasi"]),
	K("sesak", "Sesak napas", "respirasi", `
onset! o: Mulainya mendadak atau perlahan? = Mendadak (detik–menit); Beberapa jam; Beberapa hari; Berminggu-minggu
derajat! o: Seberapa berat sesaknya? = Saat aktivitas berat; Saat berjalan biasa; Saat berganti baju; Saat istirahat
bicara!* o: Bisa berbicara sampai berapa kata? = Kalimat penuh; ~Beberapa kata; ~Sulit bicara
mengi! y: Napas berbunyi ngik? > mengi
batuk! y: Batuk? > batuk
demam! y: Demam? > demam
baring! y: Lebih sesak saat berbaring, atau terbangun malam karena sesak? > ortopnea
kaki! y: Kaki bengkak? > edema
dada!* y: Nyeri dada? > nyeri_dada
dadaj o: Seperti apa nyerinya? = Tertekan atau tertindih; Tajam saat bernapas; Terbakar; Sulit dijelaskan ? dada=Ya
betis y: Betis bengkak atau nyeri sebelah? > nyeri_betis ^ Trombosis vena dalam dapat menyebabkan emboli paru.
imobil y: Baru operasi, tirah baring lama, atau perjalanan jauh dalam 4 minggu terakhir?
alergi1!* y: Baru terpajan makanan, obat, atau sengatan sebelum sesak?
biru!* y: Bibir atau kuku kebiruan?
trauma y: Ada benturan di dada? > trauma
debar y: Berdebar? > berdebar`, ["ABC", "respirasi", "kardio"]),
	K("dada", "Nyeri dada", "jantung", `
onset! o: Kapan mulai dan berapa lama? = Kurang dari 20 menit; 20 menit sampai 12 jam; Lebih dari 12 jam; Hilang timbul berhari-hari
sifat! o: Seperti apa rasanya? = Tertekan atau tertindih; Tajam; Terbakar; Robek atau tersayat; Pegal
lokasi! o: Di mana paling terasa? = Tengah dada; Dada kiri; Dada kanan; Ulu hati; Punggung
jalar!* m: Menjalar ke mana? = ~Lengan kiri; ~Kedua lengan; ~Rahang atau leher; ~Punggung; Ulu hati; Tidak menjalar > nyeri_dada_kiri
picu! m: Muncul atau memberat saat apa? = Aktivitas; Istirahat; Menarik napas; Ditekan; Setelah makan; Berbaring; Emosi
reda m: Membaik dengan apa? = Istirahat; Nitrat; Duduk membungkuk; Antasida; Tidak ada
keringat!* y: Keringat dingin?
sesak!* y: Sesak napas? > sesak
mual y: Mual atau muntah? > mual
pingsan!* y: Pingsan atau hampir pingsan? > sinkop
debar y: Berdebar? > berdebar
robek!* y: Nyeri paling berat sejak awal dan menembus ke punggung? ^ Diseksi aorta perlu dipikirkan.
demam y: Demam atau batuk? > demam
risiko! m: Faktor risiko jantung? = Hipertensi; Diabetes; Merokok; Kolesterol tinggi; Keluarga sakit jantung usia muda; Pernah sakit jantung; Tidak ada
betis y: Betis bengkak sebelah? > nyeri_betis`, ["ABC", "kardio"]),
	K("kepala", "Nyeri kepala", "otak", `
onset!* o: Bagaimana mulainya? = ~Mendadak, langsung paling berat; Beberapa jam; Beberapa hari; Berulang sejak lama
usia50* y: Pertama kali muncul pada usia di atas 50 tahun?
lokasi! m: Di mana nyerinya? = Satu sisi; Kedua sisi; Dahi; Belakang kepala; Sekitar mata; Seluruh kepala
sifat! o: Seperti apa rasanya? = Berdenyut; Terikat; Tertusuk; Terbakar
berat! o: Mengganggu aktivitas? = Tidak; Aktivitas terganggu; Harus berbaring
mual! y: Mual atau muntah? > mual
silau! y: Silau atau terganggu suara? > fotofobia
aura y: Ada kilatan, garis zig-zag, atau kesemutan sebelum nyeri?
demam!* y: Demam? > demam
kuduk!* y: Leher kaku? > kaku_kuduk
neuro!* y: Lemah sesisi, bicara pelo, pandangan ganda, atau bingung? > kelemahan
batuk1!* y: Dipicu batuk, bersin, atau mengejan?
posisi* y: Berubah jelas saat berdiri atau berbaring?
trauma!* y: Setelah benturan kepala? > trauma
obatn y: Minum obat nyeri lebih dari 10–15 hari sebulan? ^ Nyeri kepala akibat penggunaan obat berlebih.
mata1* y: Mata merah dan nyeri, atau melihat pelangi di sekitar lampu? > mata_merah
hamil y: Sedang hamil atau nifas? > hamil`, ["neuro", "ABC"]),
	K("perut", "Nyeri perut", "lambung", `
lokasi! o: Di mana paling nyeri? = Ulu hati; Kanan atas; Kiri atas; Sekitar pusar; Kanan bawah; Kiri bawah; Perut bawah tengah; Pinggang; Seluruh perut
onset! o: Mulainya? = Mendadak; Beberapa jam; Beberapa hari; Berulang
pindah y: Awalnya di sekitar pusar lalu pindah ke kanan bawah? > nyeri_kanan_bawah
sifat! o: Seperti apa? = Kolik hilang timbul; Terus-menerus; Terbakar; Tajam
jalar m: Menjalar ke mana? = Punggung; Bahu kanan; Selangkangan; Tidak menjalar
makan o: Hubungannya dengan makan? = Memberat setelah makan; Membaik setelah makan; Setelah makan berlemak; Tidak berhubungan
muntah! y: Mual atau muntah? > muntah
bab! o: BAB terakhir? = Normal; Diare; Sembelit; Tidak bisa BAB dan kentut
bab2* y: Perut makin kembung dan tidak bisa kentut? > perut_kembung ? bab=Tidak bisa BAB dan kentut
darah!* y: Muntah darah, BAB hitam, atau BAB berdarah? > hematemesis
demam! y: Demam? > demam
kuning! y: Mata atau kulit kuning? > ikterus
bak! y: Nyeri berkemih atau kencing merah? > disuria
haid! o: Bila perempuan usia subur, haid terakhir? = Normal bulan ini; Terlambat; Sedang hamil; Tidak berlaku ^ Kehamilan ektopik harus dipikirkan.
flek* y: Ada bercak atau perdarahan dari jalan lahir? > perdarahan_vagina ? haid=Terlambat
nsaid y: Sering minum obat nyeri atau jamu pegal linu? ^ Risiko tukak dan perforasi.
diam!* y: Nyeri memberat bila bergerak sampai harus diam?`, ["ABC", "obstetri"]),
	K("muntah", "Mual & muntah", "lambung", `
onset! o: Sejak kapan? = Hari ini; 2–3 hari; Lebih dari 3 hari; Berulang
kali! n: Berapa kali muntah dalam 24 jam terakhir?
isi! o: Isi muntahan? = Makanan; Cairan bening; Kuning atau hijau; Darah atau seperti kopi; Berbau tinja
proyektil* y: Menyemprot tanpa didahului mual? ^ Tanda tekanan intrakranial meningkat.
minum!*- y: Masih bisa minum tanpa dimuntahkan?
diare! y: Diare? > diare
nyeri! y: Nyeri perut? > nyeri_perut_difus
demam! y: Demam? > demam
kepala!* y: Nyeri kepala berat atau bingung? > sakit_kepala
bak!* y: Kencing jauh berkurang atau pekat? > oliguria
hamil! y: Mungkin hamil atau terlambat haid? > hamil
makanan t: Makanan terakhir dan siapa lagi yang makan?
gula y: Banyak minum dan banyak kencing sebelum ini? > polidipsia ^ Ketoasidosis diabetik dapat datang dengan muntah.`, ["ABC"]),
	K("diare", "Diare", "usus", `
onset! o: Berapa lama? = Kurang dari 3 hari; 3–7 hari; 7–14 hari; Lebih dari 14 hari
kali! n: Berapa kali BAB dalam 24 jam?
wujud! o: Bentuknya? = Cair; Lembek; Seperti air cucian beras; Berlemak
darah!* y: Ada darah atau lendir? > diare_darah
muntah! y: Muntah? > muntah
demam! y: Demam? > demam
minum!* o: Kemampuan minum? = Normal; Sangat haus; ~Malas minum; ~Tidak bisa minum
bak!* o: Kencing terakhir? = Kurang dari 6 jam; 6–12 jam; ~Lebih dari 12 jam; Tidak tahu
lemas!* y: Sangat lemas, mata cekung, atau mengantuk terus?
nyeri y: Nyeri perut melilit? > nyeri_perut_difus
makanan t: Makanan, minuman, atau perjalanan sebelum diare?
abx y: Memakai antibiotik dalam 3 bulan terakhir? ^ Pikirkan infeksi Clostridioides difficile.
air o: Sumber air minum? = Air kemasan; Air dimasak; Air tidak dimasak; Isi ulang
bb y: Berat badan turun? > bb_turun`, ["ABC", "pediatri"]),
	K("pusing", "Pusing", "otak", `
jenis! o: Seperti apa pusingnya? = Berputar; Melayang; Mau pingsan; Kepala berat ^ Menentukan arah: vestibular, sirkulasi, atau lainnya.
putar y: Ruangan terasa berputar? > vertigo ? jenis=Berputar
lama! o: Berapa lama tiap serangan? = Beberapa detik; Beberapa menit; Berjam-jam; Terus-menerus
posisi! y: Dipicu perubahan posisi kepala?
berdiri! y: Muncul saat bangun atau berdiri?
telinga! y: Telinga berdenging atau pendengaran turun? > tuli
mual y: Mual atau muntah? > mual
neuro!* y: Pandangan ganda, bicara pelo, sulit menelan, lemah, atau tidak bisa berjalan? > kelemahan
kepala* y: Nyeri kepala atau leher hebat yang mendadak? > sakit_kepala
debar!* y: Berdebar atau nyeri dada? > berdebar
pingsan!* y: Sampai pingsan? > sinkop
darah y: Ada perdarahan atau haid sangat banyak? > pucat
gula y: Membaik setelah makan atau minum manis?
obatb y: Baru mulai atau ganti obat darah tinggi, gula, atau penenang?`, ["neuro", "kardio"]),
	K("sadar", "Penurunan kesadaran", "sirene", `
sumber! t: Siapa yang memberi keterangan dan kapan terakhir pasien terlihat normal?
onset!* o: Mulainya? = ~Mendadak; Beberapa jam; Beberapa hari; Hilang timbul
gula!* o: Gula darah sewaktu sudah diperiksa? = Belum; ~Rendah; Normal; Tinggi ^ Hipoglikemia harus disingkirkan lebih dulu.
trauma!* y: Jatuh atau benturan kepala? > trauma
kejang!* y: Didahului kejang? > kejang
kepala!* y: Mengeluh nyeri kepala hebat atau muntah sebelumnya? > sakit_kepala
demam!* y: Demam? > demam
lemah!* y: Mulut mencong, lemah sesisi, atau bicara pelo sebelumnya? > kelemahan
dm! y: Penderita diabetes, atau memakai insulin?
ginjal y: Ada penyakit ginjal, hati, jantung, atau paru berat?
minumobat!* y: Kemungkinan minum obat berlebihan, racun, pestisida, atau alkohol?
minumd t: Zat apa, berapa banyak, dan kapan? ? minumobat=Ya
co* y: Ditemukan di ruang tertutup dengan genset, arang, atau mobil menyala?
jiwa y: Ada masalah berat atau pernah ingin melukai diri? ^ Tanyakan dengan tenang dan rahasia kepada pengantar.`, ["ABC", "neuro"]),
	K("kejang", "Kejang", "saraf", `
saksi! t: Siapa yang melihat dan bagaimana gerakannya dari awal sampai akhir?
pertama! y: Ini kejang pertama?
lama!* o: Berapa lama? = Kurang dari 5 menit; ~5–30 menit; ~Lebih dari 30 menit; Tidak tahu
bentuk! o: Bentuknya? = Seluruh tubuh kelojotan; Satu sisi; Kaku saja; Tatapan kosong; Hentakan singkat
sadar!*- y: Sadar kembali di antara kejang dan sesudahnya?
ulang!* y: Berulang dalam 24 jam?
demam!* y: Demam saat atau sebelum kejang? > demam
kuduk* y: Leher kaku, ubun-ubun menonjol, atau muntah menyemprot? > kaku_kuduk
trauma!* y: Setelah benturan kepala? > trauma
hamil!* y: Sedang hamil atau baru melahirkan? > hamil ^ Kejang pada hamil atau nifas: pikirkan eklampsia.
obatk! o: Bila sudah epilepsi, obatnya? = Bukan pasien epilepsi; Teratur; Sering lupa; Baru berhenti
kurangtidur y: Kurang tidur, minum alkohol, atau baru berhenti minum?
lemah* y: Setelah kejang ada lemah sesisi atau sulit bicara? > kelemahan
lidah y: Lidah tergigit atau mengompol?`, ["ABC", "neuro", "pediatri"]),
	K("kulit", "Keluhan kulit", "kulit", `
onset! o: Sejak kapan? = Hari ini; Beberapa hari; Beberapa minggu; Berulang atau menahun
bentuk! m: Bentuk awalnya? = Bercak datar; Bintil; Lenting berair; Bernanah; Bersisik; Luka; Benjolan
lokasi! t: Muncul pertama kali di mana dan menyebar ke mana?
gatal! y: Gatal? > gatal
malam y: Lebih gatal di malam hari, dan ada orang serumah yang gatal juga? ^ Mengarah ke skabies.
nyeri y: Nyeri atau panas?
baal!* y: Bercaknya baal atau mati rasa? > kesemutan ^ Tanda utama kusta.
demam! y: Demam? > demam
obatb!* y: Muncul setelah minum obat baru?
obatd t: Obat apa dan berapa hari setelah diminum? ? obatb=Ya
mukosa!* y: Bibir, mulut, mata, atau kelamin ikut melepuh? ^ Reaksi obat berat.
bengkak!* y: Bibir atau kelopak bengkak, atau sesak?
kontak y: Kontak dengan bahan baru: sabun, logam, tanaman, serangga?
oles t: Salep atau krim yang sudah dipakai?`, ["infeksi", "ABC"]),
	K("mata", "Keluhan mata", "mata", `
sisi! o: Mata yang mana? = Kanan; Kiri; Keduanya
utama! m: Keluhannya apa? = Merah; Kabur; Nyeri; Gatal; Berair; Kotoran; Mengganjal; Silau
lihat!* o: Tajam penglihatan sekarang? = Seperti biasa; Kabur perlahan; ~Turun mendadak; ~Gelap total
nyeri!* y: Nyeri sedang sampai berat? > mata_merah
silau!* y: Silau berlebihan? > fotofobia
kotoran o: Kotoran matanya? = Tidak ada; Cair; Kental kekuningan
halo* y: Melihat pelangi di sekitar lampu, mual, atau nyeri kepala? ^ Glaukoma akut.
trauma!* y: Terkena benda, serpihan, atau bahan kimia? > trauma
kimia* o: Bahannya apa? = ~Asam; ~Basa atau semen; Lainnya ? trauma=Ya
tirai* y: Melihat kilatan, bintik terbang banyak, atau seperti tirai? > penglihatan_turun
lensa y: Memakai lensa kontak?
serumah y: Ada orang serumah yang matanya merah?
dm y: Penderita diabetes atau hipertensi?`, ["neuro"]),
	K("tht", "Keluhan THT", "telinga", `
bagian! m: Bagian mana? = Telinga; Hidung; Tenggorokan; Leher
onset! o: Sejak kapan? = Kurang dari 1 minggu; 1–12 minggu; Lebih dari 12 minggu
nyeritel y: Nyeri telinga atau keluar cairan? > nyeri_telinga
dengar! y: Pendengaran turun? > tuli
dengarm!* y: Turunnya mendadak dalam 3 hari? ? dengar=Ya ^ Tuli mendadak perlu penanganan cepat.
belakang* y: Bengkak atau nyeri di belakang telinga?
pilek! y: Pilek atau hidung tersumbat? > pilek
mimisan y: Mimisan? > mimisan
telan! y: Nyeri menelan? > nyeri_tenggorok
serak y: Suara serak? > suara_serak
serakl* y: Serak lebih dari 3 minggu? ? serak=Ya
sumbat!* y: Sulit membuka mulut, air liur menetes, atau suara bergumam?
napas!* y: Napas berbunyi saat menarik napas? > stridor
demam! y: Demam? > demam
putar y: Pusing berputar? > vertigo
leher* y: Benjolan di leher yang menetap? > benjolan`, ["ABC"]),
	K("kemih", "Keluhan berkemih", "ginjal", `
utama! m: Keluhannya? = Nyeri; Sering; Tidak tahan; Tidak lampias; Pancaran lemah; Mengompol; Tidak bisa kencing
onset! o: Sejak kapan? = Kurang dari 3 hari; 3–14 hari; Lebih dari 14 hari; Berulang
nyeri! y: Nyeri saat berkemih? > disuria
darah!* y: Kencing merah atau berdarah? > hematuria
demam!* y: Demam atau menggigil? > demam
pinggang! y: Nyeri pinggang? > nyeri_pinggang
kolik y: Nyeri hilang timbul menjalar ke selangkangan? ? pinggang=Ya
henti!* y: Tidak bisa kencing sama sekali? > retensi
jumlah! o: Jumlah kencing sehari? = Biasa; Banyak sekali; Sedikit; Hampir tidak ada
duh y: Keluar cairan dari kelamin? > keputihan
seks o: Berganti pasangan atau berhubungan tanpa kondom dalam 3 bulan? = Tidak; Ya; Tidak bersedia menjawab
hamil y: Sedang hamil? > hamil
batu y: Pernah batu saluran kemih atau infeksi berulang?
kateter y: Baru memakai kateter?`, ["infeksi"]),
	K("trauma", "Trauma", "plester", `
kapan! t: Kapan kejadiannya?
mek!* o: Mekanismenya? = Kecelakaan motor; Kecelakaan mobil; Pejalan kaki tertabrak; Jatuh; Benda tajam; Benda tumpul; Luka bakar; Gigitan; Lainnya
tinggi* n: Jatuh dari ketinggian berapa meter? ? mek=Jatuh
helm o: Memakai helm atau sabuk pengaman? = Ya; Tidak; Tidak berlaku
pingsan!* y: Sempat pingsan atau lupa kejadian? > penurunan_kesadaran
muntah!* y: Muntah setelah kejadian? > muntah
leher!* y: Nyeri leher, kesemutan, atau lemah anggota gerak? > kesemutan
sesak!* y: Sesak atau nyeri dada? > sesak
perut!* y: Nyeri perut? > nyeri_perut_difus
darah!* y: Perdarahan yang sulit berhenti?
gerak! y: Ada bagian yang tidak bisa digerakkan atau bentuknya berubah? > deformitas
encer!* y: Minum pengencer darah? ^ Risiko perdarahan intrakranial meningkat.
tetanus! o: Imunisasi tetanus terakhir? = Kurang dari 5 tahun; 5–10 tahun; Lebih dari 10 tahun; Tidak tahu
makan t: Makan dan minum terakhir jam berapa? ^ Penting bila perlu tindakan dengan anestesi.
aman* y: Ada kemungkinan kekerasan atau cerita yang tidak cocok dengan luka? ^ Tanyakan terpisah dari pengantar.`, ["ABC", "trauma"]),
	K("obstetri", "Keluhan kehamilan", "bumil", `
gpa! t: Kehamilan ke berapa, persalinan, dan keguguran (G P A)?
hpht! t: Hari pertama haid terakhir atau usia kehamilan?
utama! o: Keluhan utamanya? = Perdarahan; Nyeri perut; Keluar air; Kontraksi; Nyeri kepala; Gerakan janin berkurang; Muntah berat; Lainnya
darah!* y: Perdarahan dari jalan lahir? > perdarahan_vagina
darahj* o: Berapa banyak? = Bercak; Seperti haid; ~Lebih dari haid; ~Bergumpal ? darah=Ya
nyeri!* y: Nyeri perut hebat? > nyeri_panggul
kepala!* y: Nyeri kepala berat, pandangan kabur, atau nyeri ulu hati? > sakit_kepala ^ Gejala preeklamsia berat.
kejang!* y: Kejang? > kejang
gerak!* o: Gerakan janin? = Aktif; ~Berkurang; ~Tidak terasa; Belum waktunya
air!* y: Keluar air merembes atau menyembur?
demam!* y: Demam? > demam
bengkak y: Bengkak di wajah atau tangan? > edema
sesak!* y: Sesak atau napas cepat? > sesak
anc! n: Berapa kali periksa kehamilan?
lalu m: Riwayat kehamilan lalu? = Preeklamsia; Perdarahan; Operasi sesar; Prematur; Bayi meninggal; Tidak ada`, ["obstetri", "ABC"]),
	K("anak", "Keluhan pada anak", "bayi", `
siapa! o: Usia anak? = 0–2 bulan; 2–12 bulan; 1–5 tahun; Di atas 5 tahun
utama! t: Apa yang paling dikhawatirkan orang tua?
minum!*- y: Bisa minum atau menyusu?
muntah!* y: Memuntahkan semuanya? > muntah
kejang!* y: Kejang dalam sakit ini? > kejang
lemas!* y: Sangat mengantuk, lemas, atau sulit dibangunkan? > penurunan_kesadaran
demam! y: Demam? > demam
batuk! y: Batuk atau sulit bernapas? > batuk
diare! y: Diare? > diare
telinga y: Sakit telinga? > nyeri_telinga
ruam y: Ruam? > ruam
bak!* o: Kencing terakhir atau popok basah? = Seperti biasa; Berkurang; ~Tidak ada lebih dari 6 jam
lahir! t: Riwayat lahir: usia kehamilan, berat lahir, dan cara lahir?
imun! o: Imunisasi sesuai usia? = Lengkap; Tertinggal; Tidak pernah; Tidak tahu
tumbuh! o: Tumbuh kembang menurut orang tua? = Sesuai; Ada yang terlambat; Tidak tahu
makan t: ASI, makanan pendamping, dan nafsu makan?`, ["ABC", "pediatri"]),
	K("otot", "Keluhan otot, tulang & sendi", "tulang", `
lokasi! t: Bagian mana yang sakit?
onset! o: Mulainya? = Setelah cedera; Mendadak tanpa cedera; Perlahan; Berulang
bengkak! y: Bengkak, merah, atau hangat? > nyeri_sendi
panas!* y: Demam bersama satu sendi yang bengkak dan sangat nyeri? ^ Artritis septik.
banyak o: Berapa sendi yang terkena? = Satu; Dua sampai empat; Lebih dari empat; Bukan sendi
kaku! o: Kaku pagi hari? = Tidak; Kurang dari 30 menit; Lebih dari 1 jam
punggung y: Nyeri punggung bawah? > nyeri_punggung
kencing!* y: Bersama nyeri punggung, sulit menahan kencing atau BAB, atau baal di selangkangan? ? punggung=Ya ^ Sindrom kauda ekuina.
kaki!* y: Lemah atau kesemutan menjalar? > kesemutan
trauma! y: Setelah jatuh atau benturan? > trauma
bb* y: Berat badan turun atau nyeri malam hari yang membangunkan? > bb_turun
kerja t: Pekerjaan, olahraga, atau gerakan berulang?
asam y: Pernah serangan serupa di ibu jari kaki?`, ["trauma", "neuro", "infeksi"]),
	K("lain", "Keluhan lain", "pesan", `
utama! t: Apa keluhan utamanya, dengan kata-kata pasien sendiri?
onset! o: Mulainya? = Mendadak; Beberapa hari; Beberapa minggu; Menahun
lokasi t: Di bagian mana?
sifat! t: Seperti apa rasanya dan seberapa berat?
picu t: Apa yang memperberat atau meringankan?
ganggu! o: Seberapa mengganggu kegiatan? = Tidak mengganggu; Kadang; Sering; Tidak bisa beraktivitas
demam! y: Demam? > demam
bb!* y: Berat badan turun tanpa sengaja? > bb_turun
malam y: Keringat malam? > keringat_malam
tidur y: Sulit tidur? > insomnia
sedih! y: Sedih atau kehilangan minat hampir setiap hari selama 2 minggu? > sedih
diri!* y: Pernah terpikir melukai diri atau mengakhiri hidup? ? sedih=Ya ^ Tanyakan langsung dan tenang; bertanya tidak menambah risiko.
harap t: Apa yang paling dikhawatirkan pasien, dan apa harapannya dari kunjungan ini?`, ["ABC"]),
];
/** Kata sehari-hari pada keluhan yang sudah ditulis di IGD atau poli, menuju kelompok pertanyaan yang sesuai. Yang paling awal ditulis dianggap keluhan utama. */
const KATA: [RegExp, string][] = [[/\b(sesak|mengi|bengek|asma|napas (pendek|berat)|susah bernapas|sulit bernapas)\b/, "sesak"], [/\b(nyeri|sakit) dada\b|\bdada (terasa )?(berat|tertekan|nyeri|sakit)\b/, "dada"], [/\b(nyeri|sakit) kepala\b|\bsefalgia\b|\bmigrai?n\b|\bcephalgia\b/, "kepala"], [/\b(nyeri|sakit) (perut|ulu hati|pinggang kanan bawah)\b|\bulu hati\b|\bmaag\b|\bkembung\b|\bmulas\b/, "perut"], [/\b(mual|muntah)\b/, "muntah"], [/\b(diare|mencret|bab cair)\b/, "diare"], [/\b(pusing|vertigo|melayang)\b/, "pusing"], [/\b(tidak sadar|penurunan kesadaran|pingsan|sinkop)\b/, "sadar"], [/\bkejang\b/, "kejang"], [/\b(demam|panas|meriang)\b/, "demam"], [/\bbatuk\b/, "batuk"], [/\b(gatal|ruam|bentol|bercak|biduran|kulit)\b/, "kulit"], [/\bmata\b/, "mata"], [/\b(telinga|tenggorok(an)?|hidung|pilek|mimisan|nyeri menelan)\b/, "tht"], [/\b(kencing|berkemih|bak|anyang anyangan|disuria)\b/, "kemih"], [/\b(jatuh|kecelakaan|kll|luka|tertusuk|terbentur|patah|dislokasi)\b/, "trauma"], [/\b(hamil|kontraksi|ketuban|keputihan|haid)\b/, "obstetri"], [/\b(sendi|lutut|pinggang|punggung|otot|bahu|pegal|kram)\b/, "otot"]];
export function kelompokKeluhan(cc: string): Keluhan | undefined { const t = ` ${cc.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `; let r: [number, string] | null = null; for (const [re, id] of KATA) { const m = re.exec(t); if (m && (!r || m.index < r[0])) r = [m.index, id]; } return r ? KELUHAN.find((k) => k.id === r![1]) : undefined; }
