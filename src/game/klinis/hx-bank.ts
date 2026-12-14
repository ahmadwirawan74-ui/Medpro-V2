/**
 * MedPro 5.9 — Pixel Clinic 4: BANK PERTANYAAN ANAMNESIS terstruktur.
 * Kategori: keluhan utama, RPS (OLDCARTS), gejala penyerta per sistem (review of systems), riwayat penyakit
 * dahulu, obat & alergi, keluarga, sosial & kebiasaan, haid & obstetri, anak (kelahiran, imunisasi, tumbang),
 * dan ICE (ide, kekhawatiran, harapan). Setiap pertanyaan punya label pendek, ikon, syarat pasien, dan
 * istilah klinis untuk catatan rekam medis (S pada SOAP).
 */
export type HxCat = "ku" | "rps" | "umum" | "saraf" | "mata" | "tht" | "napas" | "jantung" | "cerna" | "kemih" | "repro" | "kulit" | "otot" | "endo" | "darah" | "jiwa" | "rpd" | "obat" | "rpk" | "sosial" | "haid" | "anak" | "ice";
/** only: "P" perempuan ≥12 th · "L" laki-laki · "child" < 12 th · "adult" ≥ 15 th · "infant" < 2 th · "school" 5–18 th · "preg" sedang hamil */
export interface HxQ { id: string; cat: HxCat; q: string; s: string; ic: string; tag: string; only?: "P" | "L" | "child" | "adult" | "infant" | "school" | "preg" }

export const HX_CATS: { id: HxCat; name: string; ic: string; grp: "rps" | "ros" | "riw" }[] = [
	{ id: "ku", name: "Keluhan utama", ic: "💬", grp: "rps" },
	{ id: "rps", name: "Riwayat penyakit sekarang (OLDCARTS)", ic: "🕐", grp: "rps" },
	{ id: "umum", name: "Umum", ic: "🌡️", grp: "ros" },
	{ id: "saraf", name: "Kepala & saraf", ic: "🧠", grp: "ros" },
	{ id: "mata", name: "Mata", ic: "👁️", grp: "ros" },
	{ id: "tht", name: "Telinga, hidung, tenggorok", ic: "👂", grp: "ros" },
	{ id: "napas", name: "Pernapasan", ic: "🫁", grp: "ros" },
	{ id: "jantung", name: "Jantung & pembuluh darah", ic: "❤️", grp: "ros" },
	{ id: "cerna", name: "Pencernaan", ic: "🍽️", grp: "ros" },
	{ id: "kemih", name: "Saluran kemih", ic: "🚻", grp: "ros" },
	{ id: "repro", name: "Reproduksi & payudara", ic: "🌸", grp: "ros" },
	{ id: "kulit", name: "Kulit, rambut, kuku", ic: "🩹", grp: "ros" },
	{ id: "otot", name: "Otot, tulang, sendi", ic: "🦴", grp: "ros" },
	{ id: "endo", name: "Endokrin & metabolik", ic: "🍬", grp: "ros" },
	{ id: "darah", name: "Darah & kelenjar", ic: "🩸", grp: "ros" },
	{ id: "jiwa", name: "Suasana hati & perilaku", ic: "💭", grp: "ros" },
	{ id: "rpd", name: "Riwayat penyakit dahulu", ic: "📋", grp: "riw" },
	{ id: "obat", name: "Obat & alergi", ic: "💊", grp: "riw" },
	{ id: "rpk", name: "Riwayat keluarga & sekitar", ic: "👨‍👩‍👧", grp: "riw" },
	{ id: "sosial", name: "Sosial, pekerjaan & kebiasaan", ic: "🏠", grp: "riw" },
	{ id: "haid", name: "Haid, kehamilan & KB", ic: "🌙", grp: "riw" },
	{ id: "anak", name: "Kelahiran, imunisasi & tumbuh kembang", ic: "👶", grp: "riw" },
	{ id: "ice", name: "Pandangan pasien (ICE)", ic: "🤝", grp: "riw" },
];

const Q = (cat: HxCat, id: string, ic: string, s: string, q: string, tag: string, only?: HxQ["only"]): HxQ => ({ id, cat, ic, s, q, tag, only });

export const HX_BANK: HxQ[] = [
	/* keluhan utama */
	Q("ku", "ku_cerita", "💬", "Ceritakan keluhannya", "Silakan ceritakan keluhan yang dirasakan dari awal.", "riwayat keluhan"),
	Q("ku", "ku_lain", "➕", "Ada keluhan lain?", "Selain itu, ada keluhan lain yang mengganggu?", "keluhan tambahan"),
	/* RPS — OLDCARTS */
	Q("rps", "rps_onset", "🕐", "Sejak kapan? Mendadak?", "Sejak kapan keluhan ini muncul? Mendadak atau perlahan?", "onset"),
	Q("rps", "rps_lokasi", "📍", "Di mana tepatnya?", "Di mana tepatnya keluhan dirasakan? Bisa ditunjukkan?", "lokasi"),
	Q("rps", "rps_karakter", "🔎", "Seperti apa rasanya?", "Seperti apa rasanya — ditusuk, panas, melilit, ditekan?", "karakter"),
	Q("rps", "rps_pola", "⏳", "Terus-menerus / hilang-timbul?", "Keluhannya terus-menerus atau hilang-timbul? Berapa lama tiap kali?", "pola & durasi"),
	Q("rps", "rps_penjalaran", "↗️", "Menjalar ke mana?", "Apakah keluhannya menjalar ke tempat lain?", "penjalaran"),
	Q("rps", "rps_waktu", "🌗", "Kapan paling terasa?", "Kapan paling sering muncul — pagi, malam, setelah makan, saat aktivitas?", "waktu"),
	Q("rps", "rps_pemberat", "⚡", "Apa yang memperberat?", "Apa yang membuat keluhannya makin berat?", "faktor pemberat"),
	Q("rps", "rps_peringan", "🌿", "Apa yang meringankan?", "Apa yang membuat keluhannya berkurang?", "faktor peringan"),
	Q("rps", "rps_skala", "📊", "Seberapa berat (0–10)?", "Seberapa berat keluhannya, dari 0 sampai 10? Sampai mengganggu aktivitas?", "derajat keparahan"),
	Q("rps", "rps_perjalanan", "📈", "Membaik atau memburuk?", "Bagaimana perkembangannya sejak awal — membaik, menetap, atau memburuk?", "perjalanan penyakit"),
	Q("rps", "rps_upaya", "🧴", "Sudah diobati apa?", "Sudah berobat atau minum obat apa untuk keluhan ini? Bagaimana hasilnya?", "upaya pengobatan"),
	/* umum */
	Q("umum", "ros_demam", "🌡️", "Demam?", "Ada demam? Sejak kapan dan bagaimana polanya?", "demam"),
	Q("umum", "ros_menggigil", "🥶", "Menggigil?", "Pernah menggigil sampai badan gemetar?", "menggigil"),
	Q("umum", "ros_keringat", "💦", "Keringat malam?", "Sering berkeringat di malam hari walau tidak gerah?", "keringat malam"),
	Q("umum", "ros_lemas", "🥱", "Lemas / mudah lelah?", "Badan terasa lemas atau mudah lelah?", "lemas/malaise"),
	Q("umum", "ros_bbturun", "⚖️", "Berat badan turun?", "Berat badan turun tanpa disengaja belakangan ini?", "penurunan berat badan"),
	Q("umum", "ros_nafsu", "🍚", "Nafsu makan?", "Bagaimana nafsu makannya?", "nafsu makan menurun"),
	Q("umum", "ros_bengkak", "🫧", "Bengkak di badan?", "Ada bengkak di kaki, wajah, atau perut?", "edema"),
	/* kepala & saraf */
	Q("saraf", "ros_nyerikepala", "🤕", "Sakit kepala?", "Ada sakit kepala? Di bagian mana?", "nyeri kepala"),
	Q("saraf", "ros_vertigo", "🌀", "Pusing berputar?", "Pusing sampai terasa berputar atau goyang?", "vertigo"),
	Q("saraf", "ros_pingsan", "😵", "Pingsan?", "Pernah pingsan atau hampir pingsan?", "sinkop"),
	Q("saraf", "ros_kejang", "⚡", "Kejang?", "Pernah kejang? Seperti apa kejangnya?", "kejang"),
	Q("saraf", "ros_lemahsesisi", "🦾", "Lemah sesisi / lumpuh?", "Ada tangan atau kaki yang lemah, sulit digerakkan, atau mulut mencong?", "kelemahan anggota gerak"),
	Q("saraf", "ros_pelo", "🗣️", "Bicara pelo?", "Ada bicara pelo atau sulit bicara?", "disartria/afasia"),
	Q("saraf", "ros_kesemutan", "✨", "Kesemutan / baal?", "Ada kesemutan, baal, atau mati rasa?", "parestesia/hipestesia"),
	Q("saraf", "ros_kesadaran", "💤", "Penurunan kesadaran?", "Pernah sulit dibangunkan, bingung, atau tidak nyambung diajak bicara?", "penurunan kesadaran"),
	Q("saraf", "ros_kakukuduk", "🧣", "Leher kaku?", "Leher terasa kaku atau sakit ditekuk?", "kaku kuduk"),
	/* mata */
	Q("mata", "ros_kabur", "👓", "Penglihatan kabur?", "Penglihatan kabur atau berkurang?", "penurunan visus"),
	Q("mata", "ros_matamerah", "🔴", "Mata merah?", "Ada mata merah?", "mata merah"),
	Q("mata", "ros_nyerimata", "🎯", "Nyeri mata / silau?", "Mata terasa nyeri, mengganjal, atau silau?", "nyeri mata/fotofobia"),
	Q("mata", "ros_belek", "💧", "Belekan / berair?", "Mata berair atau keluar kotoran (belek)?", "sekret mata"),
	Q("mata", "ros_ganda", "👀", "Penglihatan ganda?", "Penglihatan menjadi ganda?", "diplopia"),
	/* THT */
	Q("tht", "ros_nyeritelinga", "👂", "Sakit telinga?", "Telinga terasa sakit atau penuh?", "otalgia"),
	Q("tht", "ros_cairantelinga", "💧", "Telinga keluar cairan?", "Ada cairan atau nanah keluar dari telinga?", "otore"),
	Q("tht", "ros_dengar", "🔈", "Pendengaran / berdenging?", "Pendengaran berkurang atau telinga berdenging?", "gangguan pendengaran/tinitus"),
	Q("tht", "ros_pilek", "🤧", "Pilek / hidung tersumbat?", "Ada pilek, bersin-bersin, atau hidung tersumbat?", "rinore/obstruksi hidung"),
	Q("tht", "ros_mimisan", "🩸", "Mimisan?", "Pernah mimisan?", "epistaksis"),
	Q("tht", "ros_nyerimenelan", "😣", "Nyeri menelan?", "Ada nyeri tenggorokan atau nyeri saat menelan?", "odinofagia"),
	Q("tht", "ros_serak", "🎙️", "Suara serak?", "Suara menjadi serak?", "suara serak"),
	Q("tht", "ros_benjolanleher", "🟤", "Benjolan di leher?", "Ada benjolan di leher?", "benjolan leher"),
	/* pernapasan */
	Q("napas", "ros_batuk", "😮‍💨", "Batuk?", "Ada batuk? Sudah berapa lama?", "batuk"),
	Q("napas", "ros_dahak", "🟡", "Berdahak? Warnanya?", "Batuknya berdahak? Warna dahaknya apa?", "sputum"),
	Q("napas", "ros_batukdarah", "🩸", "Batuk darah?", "Pernah batuk berdarah?", "hemoptisis"),
	Q("napas", "ros_sesak", "🫁", "Sesak napas?", "Ada sesak napas? Saat aktivitas atau istirahat?", "sesak napas"),
	Q("napas", "ros_mengi", "🎵", "Napas berbunyi (mengi)?", "Napasnya berbunyi 'ngik-ngik'?", "mengi"),
	Q("napas", "ros_nyeridadanapas", "🫀", "Nyeri dada saat bernapas?", "Dada terasa nyeri saat menarik napas atau batuk?", "nyeri dada pleuritik"),
	/* jantung */
	Q("jantung", "ros_nyeridada", "💔", "Nyeri dada?", "Ada nyeri atau rasa berat di dada?", "nyeri dada"),
	Q("jantung", "ros_berdebar", "💓", "Berdebar-debar?", "Jantung terasa berdebar-debar?", "palpitasi"),
	Q("jantung", "ros_ortopnea", "🛏️", "Sesak saat berbaring?", "Sesak kalau berbaring datar atau terbangun malam karena sesak?", "ortopnea/PND"),
	Q("jantung", "ros_bengkakkaki", "🦶", "Bengkak di kaki?", "Kaki bengkak, apalagi sore hari?", "edema tungkai"),
	Q("jantung", "ros_klaudikasio", "🚶", "Nyeri betis saat jalan?", "Betis nyeri kalau berjalan dan hilang saat istirahat?", "klaudikasio"),
	/* pencernaan */
	Q("cerna", "ros_mual", "🤢", "Mual?", "Ada rasa mual?", "mual"),
	Q("cerna", "ros_muntah", "🤮", "Muntah?", "Muntah? Berapa kali, isinya apa?", "muntah"),
	Q("cerna", "ros_nyeriperut", "🫃", "Nyeri perut?", "Ada nyeri perut? Di bagian mana?", "nyeri perut"),
	Q("cerna", "ros_ulurhati", "🔥", "Perih ulu hati / panas di dada?", "Ulu hati perih atau dada terasa panas naik ke kerongkongan?", "dispepsia/heartburn"),
	Q("cerna", "ros_kembung", "🎈", "Kembung?", "Perut terasa kembung atau begah?", "kembung"),
	Q("cerna", "ros_diare", "💩", "Mencret?", "BAB cair? Berapa kali sehari? Ada lendir atau darah?", "diare"),
	Q("cerna", "ros_sembelit", "🧱", "Sulit BAB?", "Sulit buang air besar atau jarang BAB?", "konstipasi"),
	Q("cerna", "ros_babdarah", "🟥", "BAB berdarah / hitam?", "Pernah BAB berdarah atau berwarna hitam seperti aspal?", "hematokezia/melena"),
	Q("cerna", "ros_kuning", "🟨", "Mata/kulit kuning?", "Mata atau kulit tampak kuning? Kencing seperti teh?", "ikterus"),
	Q("cerna", "ros_sulittelan", "🥄", "Sulit menelan?", "Makanan terasa tersangkut saat ditelan?", "disfagia"),
	/* kemih */
	Q("kemih", "ros_nyeribak", "🔥", "Nyeri / anyang-anyangan saat BAK?", "BAK terasa nyeri, panas, atau anyang-anyangan?", "disuria"),
	Q("kemih", "ros_seringbak", "🚽", "Sering BAK?", "Jadi sering BAK, termasuk malam hari?", "frekuensi/nokturia"),
	Q("kemih", "ros_bakdarah", "🩸", "BAK berdarah?", "Air kencing berwarna merah atau keruh?", "hematuria"),
	Q("kemih", "ros_baksedikit", "💧", "Kencing sedikit?", "Jumlah kencing berkurang?", "oliguria"),
	Q("kemih", "ros_nyeripinggang", "↔️", "Nyeri pinggang?", "Ada nyeri di pinggang belakang?", "nyeri pinggang"),
	Q("kemih", "ros_pancaran", "🌊", "Pancaran BAK lemah?", "Pancaran kencing lemah, harus mengejan, atau tidak tuntas?", "LUTS obstruktif"),
	/* reproduksi */
	Q("repro", "ros_keputihan", "🌸", "Keputihan?", "Ada keputihan? Warna, bau, dan gatalnya bagaimana?", "duh tubuh vagina", "P"),
	Q("repro", "ros_perdarahanvag", "🩸", "Perdarahan di luar haid?", "Ada perdarahan dari jalan lahir di luar jadwal haid?", "perdarahan pervaginam", "P"),
	Q("repro", "ros_benjolanpayudara", "🎗️", "Benjolan payudara?", "Ada benjolan, nyeri, atau keluar cairan dari payudara?", "keluhan payudara", "P"),
	Q("repro", "ros_duhuretra", "💧", "Keluar nanah dari kemaluan?", "Keluar cairan atau nanah dari ujung kemaluan?", "duh tubuh uretra", "L"),
	Q("repro", "ros_lukakemaluan", "🩹", "Luka di kemaluan?", "Ada luka, lenting, atau benjolan di kemaluan?", "lesi genital", "adult"),
	Q("repro", "ros_skrotum", "🔵", "Nyeri/bengkak buah zakar?", "Buah zakar terasa nyeri atau membengkak?", "keluhan skrotum", "L"),
	/* kulit */
	Q("kulit", "ros_ruam", "🔴", "Ruam / bercak?", "Ada ruam, bercak, atau bintik di kulit?", "ruam"),
	Q("kulit", "ros_gatal", "🖐️", "Gatal?", "Kulitnya terasa gatal? Lebih gatal kapan?", "pruritus"),
	Q("kulit", "ros_bintikdarah", "🟣", "Bintik merah tak hilang ditekan?", "Ada bintik-bintik merah yang tidak hilang saat kulit ditarik/ditekan?", "petekie"),
	Q("kulit", "ros_luka", "🩹", "Luka / borok?", "Ada luka atau borok yang belum sembuh?", "luka/ulkus"),
	Q("kulit", "ros_benjolankulit", "🟠", "Benjolan di kulit?", "Ada benjolan di kulit atau di bawah kulit?", "benjolan kulit"),
	Q("kulit", "ros_rambutkuku", "💅", "Rambut / kuku berubah?", "Ada rambut rontok atau kuku yang berubah?", "kelainan rambut/kuku"),
	/* otot & sendi */
	Q("otot", "ros_nyerisendi", "🦴", "Nyeri sendi?", "Ada nyeri sendi? Sendi mana saja?", "artralgia"),
	Q("otot", "ros_bengkaksendi", "🔶", "Sendi bengkak/merah?", "Ada sendi yang bengkak, merah, atau panas?", "artritis"),
	Q("otot", "ros_kakupagi", "🌅", "Kaku pagi hari?", "Sendi terasa kaku saat bangun pagi? Berapa lama?", "kaku pagi"),
	Q("otot", "ros_pegal", "💪", "Pegal / nyeri otot?", "Badan pegal-pegal atau nyeri otot?", "mialgia"),
	Q("otot", "ros_nyeripunggung", "🧍", "Nyeri punggung?", "Ada nyeri punggung atau pinggang bawah?", "nyeri punggung"),
	Q("otot", "ros_trauma", "🩼", "Jatuh / cedera?", "Sebelumnya pernah jatuh, terbentur, atau cedera?", "riwayat trauma"),
	/* endokrin */
	Q("endo", "ros_haus", "🥤", "Sering haus & lapar?", "Belakangan sering haus, sering lapar, dan sering kencing?", "polidipsia/polifagia/poliuria"),
	Q("endo", "ros_gemetar", "🫨", "Gemetar & tidak tahan panas?", "Tangan gemetar, mudah berkeringat, atau tidak tahan udara panas?", "tremor/intoleransi panas"),
	Q("endo", "ros_dingin", "🧊", "Tidak tahan dingin?", "Mudah kedinginan, kulit kering, atau sering mengantuk?", "intoleransi dingin"),
	Q("endo", "ros_benjolantiroid", "🦋", "Benjolan leher depan?", "Ada benjolan di leher depan yang ikut naik saat menelan?", "struma"),
	/* darah */
	Q("darah", "ros_pucat", "🫥", "Pucat?", "Kata keluarga, wajah atau bibir tampak pucat?", "pucat"),
	Q("darah", "ros_memar", "🟪", "Mudah memar / berdarah?", "Mudah memar atau gusi mudah berdarah?", "diatesis perdarahan"),
	Q("darah", "ros_kgb", "🔘", "Benjolan di ketiak/lipat paha?", "Ada benjolan kelenjar di leher, ketiak, atau lipat paha?", "limfadenopati"),
	/* jiwa */
	Q("jiwa", "ros_mood", "🌧️", "Murung / kehilangan minat?", "Belakangan sering murung atau kehilangan minat pada hal yang biasa disukai?", "mood depresif/anhedonia"),
	Q("jiwa", "ros_cemas", "😰", "Cemas / panik?", "Sering cemas, khawatir berlebihan, atau tiba-tiba panik?", "ansietas"),
	Q("jiwa", "ros_tidur", "🌙", "Pola tidur?", "Bagaimana tidurnya — sulit tidur, sering terbangun, atau tidur berlebihan?", "gangguan tidur"),
	Q("jiwa", "ros_halusinasi", "👂", "Mendengar/melihat sesuatu?", "Pernah mendengar suara atau melihat sesuatu yang orang lain tidak dengar/lihat?", "halusinasi"),
	Q("jiwa", "ros_curiga", "🕵️", "Merasa diawasi/dicelakai?", "Pernah merasa ada orang yang ingin mencelakai atau mengawasi?", "waham"),
	Q("jiwa", "ros_bunuhdiri", "🆘", "Pikiran menyakiti diri?", "Maaf saya tanyakan — pernah terpikir menyakiti diri atau mengakhiri hidup?", "ide bunuh diri", "adult"),
	Q("jiwa", "ros_zat", "🍺", "Alkohol / obat-obatan?", "Ada konsumsi alkohol atau obat-obatan tertentu?", "penggunaan zat", "adult"),
	/* riwayat penyakit dahulu */
	Q("rpd", "rpd_serupa", "🔁", "Pernah sakit serupa?", "Sebelumnya pernah mengalami keluhan seperti ini?", "riwayat keluhan serupa"),
	Q("rpd", "rpd_ht", "🩺", "Darah tinggi?", "Ada riwayat darah tinggi?", "riwayat hipertensi"),
	Q("rpd", "rpd_dm", "🍬", "Kencing manis?", "Ada riwayat kencing manis (diabetes)?", "riwayat DM"),
	Q("rpd", "rpd_asma", "🌬️", "Asma / alergi?", "Ada riwayat asma, alergi, atau eksim sejak kecil?", "riwayat atopi"),
	Q("rpd", "rpd_jantung", "❤️", "Sakit jantung / stroke?", "Pernah sakit jantung atau stroke?", "riwayat penyakit jantung/stroke"),
	Q("rpd", "rpd_tb", "🦠", "Pernah pengobatan TB?", "Pernah minum obat TB (paru-paru) 6 bulan?", "riwayat TB"),
	Q("rpd", "rpd_ginjalhati", "🫘", "Sakit ginjal / hati?", "Ada riwayat sakit ginjal, sakit kuning, atau hepatitis?", "riwayat penyakit ginjal/hati"),
	Q("rpd", "rpd_operasi", "🏥", "Pernah operasi / dirawat?", "Pernah dioperasi atau dirawat inap?", "riwayat operasi/rawat inap"),
	/* obat & alergi */
	Q("obat", "obat_rutin", "💊", "Obat rutin?", "Ada obat yang rutin diminum setiap hari?", "obat rutin"),
	Q("obat", "obat_jamu", "🌿", "Jamu / herbal?", "Ada minum jamu, herbal, atau suplemen?", "jamu/suplemen"),
	Q("obat", "obat_alergi", "⚠️", "Alergi obat?", "Ada alergi obat? Dulu pernah gatal atau bengkak setelah minum obat?", "alergi obat"),
	Q("obat", "obat_alergimakan", "🍤", "Alergi makanan?", "Ada alergi makanan, debu, atau dingin?", "alergi makanan/lingkungan"),
	/* keluarga */
	Q("rpk", "rpk_serupa", "👥", "Ada yang sakit serupa?", "Di rumah, sekolah, atau kantor ada yang sakit serupa?", "kontak/keluarga dengan keluhan serupa"),
	Q("rpk", "rpk_ht", "🩺", "Darah tinggi / gula di keluarga?", "Di keluarga ada yang darah tinggi, kencing manis, atau sakit jantung?", "riwayat penyakit kronik keluarga"),
	Q("rpk", "rpk_kanker", "🎗️", "Kanker di keluarga?", "Ada keluarga yang pernah sakit kanker atau benjolan ganas?", "riwayat keganasan keluarga"),
	Q("rpk", "rpk_tb", "🦠", "Batuk lama di rumah?", "Di rumah ada yang batuk lama atau sedang minum obat TB?", "kontak TB"),
	/* sosial */
	Q("sosial", "sos_kerja", "💼", "Pekerjaan?", "Sehari-hari bekerja atau beraktivitas sebagai apa?", "pekerjaan"),
	Q("sosial", "sos_rokok", "🚬", "Merokok?", "Apakah merokok? Sejak kapan, berapa batang sehari?", "merokok", "adult"),
	Q("sosial", "sos_alkohol", "🍶", "Minum alkohol?", "Apakah minum minuman beralkohol?", "alkohol", "adult"),
	Q("sosial", "sos_makan", "🥗", "Pola makan & minum?", "Bagaimana pola makan dan minumnya sehari-hari?", "pola makan"),
	Q("sosial", "sos_olahraga", "🏃", "Olahraga?", "Seberapa sering berolahraga?", "aktivitas fisik"),
	Q("sosial", "sos_rumah", "🏘️", "Kondisi rumah & lingkungan?", "Bagaimana kondisi rumah dan lingkungan — air bersih, jamban, genangan, ventilasi?", "lingkungan rumah"),
	Q("sosial", "sos_jalan", "🧳", "Bepergian?", "Dalam sebulan terakhir pernah bepergian ke luar kota atau daerah lain?", "riwayat perjalanan"),
	Q("sosial", "sos_hewan", "🐕", "Hewan / gigitan?", "Ada kontak dengan hewan, digigit, atau kena air banjir?", "kontak hewan/lingkungan"),
	Q("sosial", "sos_seksual", "💞", "Riwayat seksual?", "Maaf, saya perlu menanyakan riwayat hubungan seksual — pasangan tetap atau berganti-ganti?", "riwayat seksual", "adult"),
	/* haid */
	Q("haid", "haid_siklus", "📅", "Haid teratur? HPHT?", "Haidnya teratur? Kapan hari pertama haid terakhir?", "siklus haid & HPHT", "P"),
	Q("haid", "haid_hamil", "🤰", "Kemungkinan hamil?", "Ada kemungkinan sedang hamil? Terlambat haid?", "kemungkinan kehamilan", "P"),
	Q("haid", "haid_obstetri", "👶", "Riwayat kehamilan?", "Sudah berapa kali hamil, melahirkan, atau keguguran?", "riwayat obstetri (GPA)", "P"),
	Q("haid", "haid_kb", "💗", "Pakai KB?", "Sedang memakai KB? Jenis apa?", "kontrasepsi", "P"),
	Q("haid", "ros_gerakjanin", "🫄", "Gerak janin?", "Bagaimana gerakan bayinya di dalam perut, masih aktif?", "gerak janin", "preg"),
	Q("haid", "haid_anc", "📗", "Periksa hamil (ANC)?", "Selama hamil sudah periksa ke bidan atau dokter berapa kali? Ada catatan tensi atau masalah?", "riwayat ANC", "preg"),
	/* anak */
	Q("anak", "anak_lahir", "🍼", "Riwayat kelahiran?", "Dulu lahir cukup bulan? Berat lahirnya berapa? Langsung menangis?", "riwayat kelahiran", "child"),
	Q("anak", "anak_imunisasi", "💉", "Imunisasi?", "Imunisasinya lengkap sesuai jadwal?", "riwayat imunisasi", "child"),
	Q("anak", "anak_tumbang", "📏", "Tumbuh kembang?", "Pertumbuhan dan perkembangannya sesuai teman sebaya? Rutin ditimbang di posyandu?", "tumbuh kembang", "child"),
	Q("anak", "anak_asupan", "🍲", "Makan / minum / ASI?", "Bagaimana makan, minum, atau menyusunya belakangan ini?", "asupan", "child"),
	Q("anak", "anak_popok", "🧷", "BAK & BAB anak?", "BAK-nya masih sering? Popok basah seperti biasa?", "produksi urin anak", "child"),
	/* ICE */
	Q("ice", "ice_ide", "💡", "Menurut Anda karena apa?", "Menurut Bapak/Ibu, kira-kira sakitnya karena apa?", "persepsi pasien (ide)"),
	Q("ice", "ice_cemas", "😟", "Apa yang dikhawatirkan?", "Apa yang paling dikhawatirkan dari keluhan ini?", "kekhawatiran"),
	Q("ice", "ice_harap", "🎯", "Apa harapan hari ini?", "Apa yang diharapkan dari pemeriksaan hari ini?", "harapan"),
	Q("ice", "ice_dampak", "🏃", "Pengaruh ke aktivitas?", "Seberapa jauh keluhan ini mengganggu pekerjaan atau aktivitas sehari-hari?", "dampak fungsional"),
];
export const HX_BY_ID: Record<string, HxQ> = Object.fromEntries(HX_BANK.map((q) => [q.id, q]));

/** Pemetaan id anamnesis lama (MED_HX game ≤ 4.0) → id baru (untuk kasus kurasi). */
export const HX_LEGACY: Record<string, string[]> = {
	onset: ["rps_onset"], karakter: ["rps_karakter"], pencetus: ["rps_pemberat"], demam: ["ros_demam"],
	napas: ["ros_batuk", "ros_sesak", "ros_pilek"], cerna: ["ros_mual", "ros_muntah", "ros_diare", "ros_nyeriperut"],
	kemih: ["ros_nyeribak", "ros_seringbak", "ros_bakdarah"], neuro: ["ros_vertigo", "ros_kejang", "ros_lemahsesisi", "ros_kesemutan", "ros_nyerikepala"],
	mata: ["ros_kabur", "ros_matamerah"], tht: ["ros_nyeritelinga", "ros_pilek", "ros_nyerimenelan"], kulit: ["ros_ruam", "ros_gatal", "ros_luka"],
	psikis: ["ros_mood", "ros_tidur", "ros_halusinasi"], rpd: ["rpd_serupa", "rpd_ht", "rpd_dm", "rpd_asma", "rpd_jantung", "rpd_tb", "rpd_operasi"], obat: ["rps_upaya", "obat_rutin"], alergi: ["obat_alergi"],
	keluarga: ["rpk_serupa", "rpk_tb", "rpk_ht", "rpk_kanker"], sosial: ["sos_kerja", "sos_rokok", "sos_alkohol", "sos_makan"], obgyn: ["haid_siklus", "haid_hamil"],
};
