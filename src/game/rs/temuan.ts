/** Kamus temuan pemeriksaan. Skenario hanya menyebut id dan nilainya; kalimat dan syarat tindakannya seragam di sini. */
import type { DefTemuan, IdStasiun } from "./tipe";

export const NAMA_ST: Record<IdStasiun, string> = { umum: "Keadaan umum", suhu: "Suhu", nadi: "Nadi", napas: "Napas", tensi: "Tekanan darah", saturasi: "Saturasi", antropo: "Berat, tinggi, LILA", mata: "Mata", telinga: "Telinga", hidung: "Hidung", mulut: "Mulut dan tenggorok", leher: "Leher", paru: "Paru", jantung: "Jantung", perut: "Perut", saraf: "Saraf", monitor: "Monitor pasien" };
export const KAMUS: DefTemuan[] = [
	// keadaan umum
	{ id: "px.umum.sakit", st: "umum", n: "Keadaan umum", normal: "baik", p: { baik: "Tampak baik", ringan: "Tampak sakit ringan", sedang: "Tampak sakit sedang", berat: "Tampak sakit berat" }, perlu: ["umum.amati"], bantu: "Nilai cara duduk, bicara, dan apakah pasien tampak kesakitan atau lelah." },
	{ id: "px.umum.sadar", st: "umum", n: "Kesadaran", normal: "cm", p: { cm: "Kompos mentis", apatis: "Apatis", somnolen: "Somnolen", sopor: "Sopor" }, perlu: ["umum.sapa"], bantu: "Pasien yang sadar penuh membuka mata, menoleh, dan menjawab dengan nyambung." },
	{ id: "px.umum.postur", st: "umum", n: "Postur", normal: "tegak", p: { tegak: "Duduk tegak nyaman", tripod: "Condong ke depan menopang tangan", membungkuk: "Membungkuk memegang perut" }, perlu: ["umum.amati"], bantu: "Posisi tubuh sering menunjukkan sesak atau nyeri." },
	{ id: "px.umum.suara", st: "umum", n: "Suara", normal: "jelas", p: { jelas: "Jelas", sengau: "Sengau (bindeng)", serak: "Serak", terputus: "Terputus-putus karena sesak" }, perlu: ["umum.sapa"], bantu: "Dengarkan suara pasien saat menjawab." },
	{ id: "px.umum.kulit", st: "umum", n: "Warna kulit", normal: "normal", p: { normal: "Tidak pucat, tidak kuning, tidak biru", pucat: "Pucat", ikterik: "Kuning", sianosis: "Bibir kebiruan" }, perlu: ["umum.dekat"], bantu: "Lihat bibir, kuku, dan kulit wajah dari dekat." },
	// napas dan nadi (mutu; angkanya ada di tanda vital)
	{ id: "px.napas.usaha", st: "napas", n: "Usaha napas", normal: "biasa", p: { biasa: "Tidak memakai otot bantu napas", meningkat: "Memakai otot bantu napas" }, perlu: ["napas.hitung"], bantu: "Perhatikan otot leher dan cekungan di sela iga." },
	{ id: "px.nadi.irama", st: "nadi", n: "Irama nadi", normal: "teratur", p: { teratur: "Teratur", tidakteratur: "Tidak teratur" }, perlu: ["nadi.raba"], bantu: "Rasakan jarak antardenyut, bukan hanya jumlahnya." },
	{ id: "px.nadi.isi", st: "nadi", n: "Isi nadi", normal: "cukup", p: { lemah: "Lemah", cukup: "Cukup", kuat: "Kuat" }, perlu: ["nadi.raba"] },
	// mata
	{ id: "px.mata.konj", st: "mata", n: "Konjungtiva", normal: "normal", p: { normal: "Merah muda", pucat: "Pucat (anemis)", merah: "Merah (injeksi)" }, perlu: ["mata.tarik"], bantu: "Tarik kelopak bawah, lalu bandingkan kiri dan kanan." },
	{ id: "px.mata.sklera", st: "mata", n: "Sklera", normal: "putih", p: { putih: "Putih", ikterik: "Kuning (ikterik)" }, perlu: ["mata.tarik"] },
	{ id: "px.mata.pupil", st: "mata", n: "Pupil dan refleks cahaya", normal: "normal", p: { normal: "Bulat, sama besar, refleks cahaya +/+", anisokor: "Tidak sama besar", negatif: "Refleks cahaya menurun" }, perlu: ["mata.sinarki", "mata.sinarka"], bantu: "Arahkan senter dari samping, satu mata bergantian." },
	{ id: "px.mata.gerak", st: "mata", n: "Gerak bola mata", normal: "bebas", p: { bebas: "Bebas ke segala arah", terbatas: "Terbatas" }, perlu: ["mata.gerak"], bantu: "Minta pasien mengikuti jari membentuk huruf H." },
	// telinga
	{ id: "px.telinga.luar", st: "telinga", n: "Daun telinga dan tragus", normal: "normal", p: { normal: "Tidak nyeri tekan", nyeri: "Nyeri tekan tragus" }, perlu: ["telinga.tragus"] },
	{ id: "px.telinga.membran", st: "telinga", n: "Membran timpani", normal: "normal", p: { normal: "Utuh, abu-abu mengilap, refleks cahaya baik", merah: "Merah dan menonjol", cairan: "Ada cairan di baliknya", perforasi: "Berlubang" }, perlu: ["telinga.membranki|telinga.membranka"], bantu: "Tarik daun telinga ke belakang atas (dewasa), lalu masukkan otoskop perlahan." },
	{ id: "px.telinga.dengar", st: "telinga", n: "Tes garpu tala", normal: "normal", p: { normal: "Rinne positif dua sisi, Weber di tengah", konduktif: "Pola tuli hantaran", saraf: "Pola tuli saraf" }, perlu: ["telinga.rinne", "telinga.weber"] },
	// hidung
	{ id: "px.hidung.mukosa", st: "hidung", n: "Mukosa hidung", normal: "normal", p: { normal: "Merah muda, tidak bengkak", merah: "Merah dan bengkak", pucat: "Pucat kebiruan, bengkak" }, perlu: ["hidung.sinar"], bantu: "Angkat ujung hidung, lalu arahkan senter ke dalam." },
	{ id: "px.hidung.sekret", st: "hidung", n: "Sekret", normal: "tidak", p: { tidak: "Tidak ada", bening: "Encer bening", keruh: "Kental keruh", hijau: "Kental kuning kehijauan" }, perlu: ["hidung.sinar"] },
	{ id: "px.hidung.sinus", st: "hidung", n: "Nyeri ketuk sinus", normal: "tidak", p: { tidak: "Tidak nyeri di dahi dan pipi", nyeri: "Nyeri di pipi atau dahi" }, perlu: ["hidung.frontal", "hidung.maksila"], bantu: "Ketuk lembut dahi dan pipi, kiri lalu kanan." },
	// mulut dan tenggorok
	{ id: "px.mulut.faring", st: "mulut", n: "Dinding faring", normal: "normal", p: { normal: "Merah muda", merah: "Merah ringan (hiperemis)", merahberat: "Merah menyala dan bengkak" }, perlu: ["mulut.buka", "mulut.sinar", "mulut.tekan|mulut.aaa"], bantu: "Butuh cahaya, mulut terbuka lebar, dan lidah yang turun." },
	{ id: "px.mulut.tonsil", st: "mulut", n: "Tonsil", normal: "t1", p: { t0: "T0/T0", t1: "T1/T1", t2: "T2/T2", t3: "T3/T3", t4: "T4/T4" }, perlu: ["mulut.buka", "mulut.sinar", "mulut.tekan"], bantu: "T1 masih di dalam pilar, T2 melewati pilar, T3 mendekati uvula, T4 bertemu di tengah." },
	{ id: "px.mulut.eksudat", st: "mulut", n: "Eksudat atau detritus", normal: "tidak", p: { tidak: "Tidak ada", ada: "Ada bercak putih kekuningan" }, perlu: ["mulut.buka", "mulut.sinar", "mulut.tekan"] },
	{ id: "px.mulut.uvula", st: "mulut", n: "Uvula", normal: "tengah", p: { tengah: "Di tengah", bergeser: "Terdorong ke satu sisi" }, perlu: ["mulut.buka", "mulut.sinar", "mulut.aaa"], bantu: "Lihat uvula saat pasien berkata “aaa”." },
	// leher
	{ id: "px.leher.kgb", st: "leher", n: "Kelenjar getah bening leher", normal: "tidak", p: { tidak: "Tidak teraba membesar, tidak nyeri", nyeri: "Membesar dan nyeri tekan", keras: "Membesar, keras, tidak nyeri" }, perlu: ["leher.submandibula", "leher.depan", "leher.belakang"], bantu: "Raba kiri dan kanan bersamaan, dari bawah rahang ke rantai depan lalu belakang." },
	{ id: "px.leher.tiroid", st: "leher", n: "Tiroid", normal: "normal", p: { normal: "Tidak membesar", membesar: "Membesar" }, perlu: ["leher.telan"], bantu: "Minta pasien menelan dan lihat gerakan di leher depan." },
	{ id: "px.leher.kaku", st: "leher", n: "Kaku kuduk", normal: "tidak", p: { tidak: "Tidak ada", ada: "Ada tahanan" }, perlu: ["leher.tunduk"] },
	// paru
	{ id: "px.paru.gerak", st: "paru", n: "Pengembangan dada", normal: "simetris", p: { simetris: "Simetris", kananlambat: "Kanan tertinggal", kirilambat: "Kiri tertinggal" }, perlu: ["paru.kembang"], bantu: "Letakkan kedua tangan di punggung bawah dan lihat ibu jari menjauh." },
	{ id: "px.paru.perkusi", st: "paru", n: "Perkusi paru", normal: "sonor", p: { sonor: "Sonor, kiri dan kanan sama", redupka: "Redup di basal kanan", redupki: "Redup di basal kiri", hipersonor: "Hipersonor" }, perlu: ["paru.ketuk4"], bantu: "Ketuk titik kiri lalu titik kanan yang setinggi." },
	{ id: "px.paru.dasar", st: "paru", n: "Suara napas dasar", normal: "vesikuler", p: { vesikuler: "Vesikuler, kiri dan kanan sama", menurun: "Melemah", bronkial: "Bronkial di satu tempat" }, perlu: ["paru.dengar4"], bantu: "Satu napas penuh tiap titik, bandingkan kiri dan kanan." },
	{ id: "px.paru.tambahan", st: "paru", n: "Suara napas tambahan", normal: "tidak", p: { tidak: "Tidak ada ronki, tidak ada mengi", mengi: "Mengi", halus: "Ronki basah halus", kasar: "Ronki basah kasar" }, perlu: ["paru.dengar4"] },
	// jantung
	{ id: "px.jantung.bunyi", st: "jantung", n: "Bunyi jantung", normal: "normal", p: { normal: "S1 dan S2 normal, teratur", tidakteratur: "Tidak teratur", gallop: "Ada bunyi tambahan (gallop)" }, perlu: ["jantung.dengar3"], bantu: "Dengar aorta, pulmonal, trikuspid, dan mitral." },
	{ id: "px.jantung.bising", st: "jantung", n: "Murmur", normal: "tidak", p: { tidak: "Tidak ada", sistolik: "Murmur sistolik", diastolik: "Murmur diastolik" }, perlu: ["jantung.dengar3"] },
	// perut
	{ id: "px.perut.bentuk", st: "perut", n: "Bentuk perut", normal: "datar", p: { datar: "Datar, tidak tegang", kembung: "Kembung" }, perlu: ["perut.lihat"] },
	{ id: "px.perut.bising", st: "perut", n: "Bising usus", normal: "normal", p: { normal: "Normal", meningkat: "Meningkat", menurun: "Menurun", tidak: "Tidak terdengar" }, perlu: ["perut.dengar"], bantu: "Dengarkan sebelum menekan perut." },
	{ id: "px.perut.nyeri", st: "perut", n: "Nyeri tekan", normal: "tidak", p: { tidak: "Tidak ada", kananbawah: "Kanan bawah", uluhati: "Ulu hati", kananatas: "Kanan atas", merata: "Seluruh perut" }, perlu: ["perut.raba4"], bantu: "Mulai dari daerah yang tidak nyeri, tekan ringan dulu." },
	{ id: "px.perut.defans", st: "perut", n: "Ketegangan otot perut", normal: "tidak", p: { tidak: "Lemas", ada: "Menegang saat ditekan (defans)" }, perlu: ["perut.raba4"] },
	// saraf (skrining)
	{ id: "px.saraf.kranial", st: "saraf", n: "Wajah dan lidah", normal: "simetris", p: { simetris: "Simetris, lidah di tengah", asimetris: "Tidak simetris" }, perlu: ["saraf.senyum", "saraf.lidah"], bantu: "Minta pasien tersenyum, mengangkat alis, dan menjulurkan lidah." },
	{ id: "px.saraf.motorik", st: "saraf", n: "Kekuatan lengan", normal: "normal", p: { normal: "Dua lengan bertahan 10 detik", jatuh: "Satu lengan turun" }, perlu: ["saraf.lengan"] },
	{ id: "px.saraf.refleks", st: "saraf", n: "Refleks patela", normal: "normal", p: { normal: "Normal (+2)", meningkat: "Meningkat", menurun: "Menurun" }, perlu: ["saraf.patela"], bantu: "Ketuk tendon tepat di bawah tempurung lutut." },
	{ id: "px.saraf.raba", st: "saraf", n: "Rasa raba", normal: "normal", p: { normal: "Sama di kedua sisi", menurun: "Berkurang di satu sisi" }, perlu: ["saraf.kapas"] },
];
export const TEMUAN = new Map(KAMUS.map((k) => [k.id, k]));
export const temuanSt = (st: IdStasiun) => KAMUS.filter((k) => k.st === st);
/** Nama tindakan untuk linimasa dan evaluasi. */
export const NAMA_AKSI: Record<string, string> = {
	"umum.amati": "Mengamati keadaan umum", "umum.sapa": "Menilai kesadaran dan suara", "umum.dekat": "Melihat warna kulit dari dekat", "suhu.ukur": "Mengukur suhu", "nadi.raba": "Meraba nadi", "napas.hitung": "Menghitung napas", "tensi.ukur": "Mengukur tekanan darah", "tensi.manset": "Memasang manset", "saturasi.pasang": "Memasang oksimeter", "antropo.bb": "Menimbang", "antropo.tb": "Mengukur tinggi", "antropo.lila": "Mengukur lingkar lengan atas",
	"mata.tarik": "Menarik kelopak bawah", "mata.sinarki": "Refleks cahaya mata kiri", "mata.sinarka": "Refleks cahaya mata kanan", "mata.gerak": "Memeriksa gerak bola mata", "mata.visus": "Memeriksa ketajaman penglihatan", "mata.fundus": "Oftalmoskopi", "telinga.tragus": "Menekan tragus", "telinga.membranki": "Otoskopi telinga kiri", "telinga.membranka": "Otoskopi telinga kanan", "telinga.rinne": "Tes Rinne", "telinga.weber": "Tes Weber",
	"hidung.sinar": "Memeriksa rongga hidung", "hidung.frontal": "Mengetuk sinus frontal", "hidung.maksila": "Mengetuk sinus maksila", "mulut.buka": "Meminta pasien membuka mulut", "mulut.sinar": "Menyinari tenggorok", "mulut.tekan": "Menekan lidah dengan spatel", "mulut.aaa": "Meminta pasien berkata “aaa”", "mulut.muntah": "Spatel terlalu dalam, pasien mual",
	"leher.submandibula": "Meraba KGB submandibula", "leher.depan": "Meraba KGB servikal anterior", "leher.belakang": "Meraba KGB servikal posterior", "leher.telan": "Menilai tiroid saat menelan", "leher.tunduk": "Memeriksa kaku kuduk", "paru.kembang": "Menilai pengembangan dada", "paru.ketuk4": "Perkusi kedua sisi", "paru.dengar4": "Auskultasi paru kedua sisi", "jantung.dengar3": "Auskultasi area katup",
	"perut.lihat": "Inspeksi perut", "perut.dengar": "Auskultasi perut", "perut.ketuk": "Perkusi perut", "perut.raba4": "Palpasi empat kuadran", "perut.henti": "Menghentikan palpasi saat nyeri", "perut.tekanterus": "Tetap menekan walau pasien kesakitan", "saraf.senyum": "Meminta pasien tersenyum", "saraf.lidah": "Meminta pasien menjulurkan lidah", "saraf.lengan": "Tes jatuh lengan", "saraf.patela": "Refleks patela", "saraf.kapas": "Memeriksa rasa raba", "saraf.gcs": "Menilai GCS", "monitor.elektroda": "Memasang elektroda monitor", "monitor.oksimeter": "Memasang oksimeter monitor", "monitor.tensi": "Mengukur tensi lewat monitor",
};
