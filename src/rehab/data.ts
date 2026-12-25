/**
 * MedPro 7.0 — Rehab & Olahraga: latihan terkurasi (bahasa Indonesia) dan program rehabilitasi per kondisi.
 * Teks langkah ditulis MedPro sendiri. Gambar ilustrasi diambil dari paket RepDB (lihat lib.ts) melalui `r`.
 * Ringkasan berbasis pedoman (lihat `ref` tiap program); bukan pengganti penilaian dokter/fisioterapis.
 */
export type Kind = "mobilitas" | "peregangan" | "penguatan" | "isometrik" | "keseimbangan" | "napas" | "aerobik" | "fungsional";
export interface RX { id: string; n: string; r?: string; reg: string; k: Kind; lv: 1 | 2 | 3; eq: string; st: string[]; cue?: string }
export interface Phase { t: string; wk: string; goal: string[]; go: string; ex: [string, string][]; aero?: string }
export interface Prog { id: string; t: string; grp: string; ic: string; col: string; dz: string[]; sum: string; red: string[]; pre: string[]; ph: Phase[]; edu: string[]; ref: string[] }

const T = "Tanpa alat", B = "Pita resistensi (band)", K = "Kursi", D = "Dinding", M = "Matras";
const x = (id: string, n: string, r: string, reg: string, k: Kind, lv: 1 | 2 | 3, eq: string, st: string[], cue?: string): RX => ({ id, n, r: r || undefined, reg, k, lv, eq, st, cue });

export const RXS: RX[] = [
	// ---------------------------------------------------------------- leher & punggung atas
	x("chin-tuck", "Chin tuck (retraksi leher)", "chin-tuck-hold", "Leher", "mobilitas", 1, T, ["Duduk atau berdiri tegak, pandangan lurus ke depan.", "Tarik dagu lurus ke belakang seolah membuat “dagu ganda”, tanpa menunduk.", "Tahan sesuai dosis, lalu lepaskan perlahan."], "Gerakan kecil. Hentikan bila kesemutan atau nyeri menjalar ke lengan bertambah."),
	x("neck-iso", "Isometrik leher 4 arah", "isometric-neck-side", "Leher", "isometrik", 1, T, ["Letakkan telapak tangan di dahi.", "Dorong kepala ke tangan sementara tangan menahan sehingga kepala tidak bergerak (±30% tenaga).", "Tahan, lalu ulangi ke belakang (tangan di belakang kepala) dan ke kedua sisi."]),
	x("neck-side", "Peregangan leher samping", "neck-side-stretch", "Leher", "peregangan", 1, T, ["Duduk tegak, turunkan bahu.", "Miringkan telinga ke arah bahu sampai terasa tarikan ringan di sisi leher.", "Tahan, napas tenang, lalu ganti sisi."]),
	x("scap-squeeze", "Remas tulang belikat", "", "Bahu", "penguatan", 1, T, ["Duduk atau berdiri tegak dengan lengan di samping.", "Tarik kedua tulang belikat ke belakang-bawah seakan menjepit pensil di antaranya.", "Tahan sesuai dosis tanpa mengangkat bahu, lalu lepaskan."]),
	x("thoracic-ext", "Ekstensi punggung atas di kursi", "", "Punggung & inti", "mobilitas", 1, K, ["Duduk di kursi bersandaran rendah, tangan menyilang di dada atau di belakang kepala.", "Condongkan punggung atas ke belakang di atas sandaran sambil membuka dada.", "Kembali tegak perlahan; jangan memaksa leher menengadah."]),
	x("band-pull-apart", "Band pull-apart", "band-pull-apart", "Bahu", "penguatan", 2, B, ["Pegang band setinggi bahu dengan lengan lurus ke depan.", "Tarik band ke samping hingga menyentuh dada sambil merapatkan tulang belikat.", "Kembali perlahan dengan terkendali."]),
	// ---------------------------------------------------------------- bahu
	x("pendulum", "Pendulum (Codman)", "", "Bahu", "mobilitas", 1, "Meja", ["Bertumpu dengan tangan yang sehat di meja, badan condong ke depan.", "Biarkan lengan yang sakit menggantung lemas.", "Goyangkan badan pelan sehingga lengan berayun maju-mundur, ke samping, lalu melingkar kecil."], "Lengan dibiarkan pasif, jangan diangkat dengan otot bahu."),
	x("table-slide", "Geser lengan di meja", "", "Bahu", "mobilitas", 1, "Meja & handuk", ["Duduk menyamping meja, letakkan lengan di atas handuk.", "Dorong handuk ke depan sambil membungkukkan badan sehingga bahu terangkat.", "Tahan 3–5 detik, kembali perlahan."]),
	x("wall-walk", "Jalan jari di dinding", "", "Bahu", "mobilitas", 1, D, ["Berdiri menghadap dinding sejauh satu lengan.", "“Jalankan” jari naik setinggi mungkin tanpa nyeri tajam.", "Tahan, lalu turunkan perlahan. Ulangi dengan posisi menyamping dinding."]),
	x("cross-body", "Peregangan bahu menyilang", "cross-body-shoulder-stretch", "Bahu", "peregangan", 1, T, ["Bawa lengan menyilang di depan dada.", "Tarik lembut di atas siku dengan tangan lainnya.", "Tahan sampai terasa regang di bahu belakang, lalu ganti sisi."]),
	x("towel-ir", "Peregangan rotasi internal dengan handuk", "", "Bahu", "peregangan", 2, "Handuk", ["Pegang ujung handuk di atas bahu dengan tangan sehat dan ujung lain di belakang punggung dengan tangan yang sakit.", "Tarik handuk ke atas dengan tangan sehat sehingga tangan bawah terangkat menyusuri punggung.", "Tahan pada regangan ringan–sedang, turunkan perlahan."]),
	x("er-iso", "Isometrik rotasi eksternal bahu", "", "Bahu", "isometrik", 1, D, ["Berdiri di samping kusen pintu, siku menekuk 90° dan menempel di badan.", "Dorong punggung tangan ke kusen ke arah luar (±50–70% tenaga) tanpa ada gerakan.", "Tahan sesuai dosis, istirahat 1 menit di antara set."], "Isometrik dipakai untuk meredakan nyeri pada fase awal."),
	x("er-band", "Rotasi eksternal bahu dengan band", "band-shoulder-external-rotation", "Bahu", "penguatan", 2, B, ["Siku menekuk 90° dan menempel di sisi badan (boleh selipkan handuk kecil).", "Putar lengan bawah ke luar melawan band tanpa melepas siku dari badan.", "Kembali perlahan selama 2–3 detik."]),
	x("ir-band", "Rotasi internal bahu dengan band", "", "Bahu", "penguatan", 2, B, ["Ikat band setinggi siku di samping Anda.", "Siku menekuk 90° menempel di badan, tarik tangan ke arah perut.", "Kembali perlahan dengan terkendali."]),
	x("row-band", "Row dengan band", "banded-standing-row", "Bahu", "penguatan", 1, B, ["Kaitkan band setinggi dada, pegang kedua ujungnya dengan lengan lurus.", "Tarik siku ke belakang sambil merapatkan tulang belikat.", "Kembali perlahan; jaga badan tetap tegak."]),
	x("scaption", "Angkat lengan bidang skapula (scaption)", "", "Bahu", "penguatan", 2, "Beban ringan/botol air", ["Berdiri, ibu jari menghadap atas, lengan sedikit ke depan (±30° dari samping).", "Angkat lengan sampai setinggi bahu atau senyaman mungkin.", "Turunkan perlahan 3 detik."], "Mulai tanpa beban; tambah beban bila 3 set terasa ringan dan nyeri ≤ 4/10."),
	x("wall-pushup", "Push-up dinding", "wall-push-ups", "Bahu", "penguatan", 1, D, ["Berdiri menghadap dinding, telapak tangan setinggi bahu.", "Tekuk siku hingga dada mendekati dinding, badan tetap lurus.", "Dorong kembali hingga lengan lurus."]),
	x("doorway", "Peregangan dada di kusen pintu", "doorway-chest-stretch", "Bahu", "peregangan", 1, "Kusen pintu", ["Letakkan lengan bawah di kusen, siku setinggi bahu.", "Langkahkan satu kaki ke depan hingga terasa regang di dada depan.", "Tahan, napas tenang, lalu ganti sisi."]),
	x("arm-raise", "Angkat lengan ke atas", "bodyweight-overhead-press", "Bahu", "penguatan", 1, T, ["Duduk atau berdiri tegak, tangan setinggi bahu.", "Dorong kedua tangan lurus ke atas kepala sambil membuang napas.", "Turunkan perlahan; tambahkan botol air bila sudah mudah."]),
	// ---------------------------------------------------------------- siku & tangan
	x("wrist-iso", "Isometrik ekstensor pergelangan", "", "Siku & tangan", "isometrik", 1, "Meja", ["Lengan bawah di atas meja, telapak menghadap bawah.", "Tahan punggung tangan dengan tangan lain lalu coba angkat pergelangan tanpa bergerak (±50% tenaga).", "Tahan sesuai dosis, istirahat di antara set."]),
	x("wrist-ecc", "Ekstensi pergelangan eksentrik", "db-reverse-wrist-curl", "Siku & tangan", "penguatan", 2, "Beban ringan/botol air", ["Lengan bawah bertumpu di meja, telapak menghadap bawah, pergelangan menjulur di tepi.", "Angkat beban dengan bantuan tangan lain.", "Turunkan perlahan selama 3–5 detik hanya dengan tangan yang sakit."], "Nyeri ringan (≤ 3/10) diperbolehkan asal mereda dalam 24 jam."),
	x("wrist-stretch", "Peregangan ekstensor pergelangan", "", "Siku & tangan", "peregangan", 1, T, ["Luruskan siku di depan badan, telapak menghadap bawah.", "Tekuk pergelangan ke bawah dengan bantuan tangan lainnya.", "Tahan sampai terasa regang di lengan bawah luar."]),
	x("forearm-rot", "Putar lengan bawah dengan palu", "", "Siku & tangan", "penguatan", 2, "Palu/botol", ["Lengan bawah di meja, pegang gagang palu tegak.", "Putar perlahan sehingga telapak menghadap bawah, lalu ke atas.", "Gerakan terkendali; pegang lebih dekat kepala palu bila terlalu berat."]),
	x("grip", "Remas bola/handuk", "", "Siku & tangan", "penguatan", 1, "Bola lunak/handuk", ["Pegang bola lunak atau gulungan handuk.", "Remas sekuatnya tanpa nyeri tajam.", "Tahan sesuai dosis lalu lepaskan perlahan."]),
	// ---------------------------------------------------------------- punggung & inti
	x("pelvic-tilt", "Pelvic tilt", "", "Punggung & inti", "mobilitas", 1, M, ["Berbaring telentang, lutut ditekuk, telapak kaki di lantai.", "Kencangkan perut dan tekan punggung bawah ke lantai dengan memiringkan panggul.", "Tahan, napas tetap berjalan, lalu lepaskan."]),
	x("knee-chest", "Lutut ke dada", "knee-to-chest-stretch", "Punggung & inti", "peregangan", 1, M, ["Berbaring telentang, lutut ditekuk.", "Peluk satu lutut ke arah dada sampai terasa regang di punggung bawah/bokong.", "Tahan lalu ganti sisi; bisa kedua lutut sekaligus bila nyaman."]),
	x("cat-cow", "Cat–cow", "cat-cow", "Punggung & inti", "mobilitas", 1, M, ["Posisi merangkak, tangan di bawah bahu dan lutut di bawah panggul.", "Lengkungkan punggung ke atas sambil menunduk (kucing).", "Lalu turunkan perut dan angkat dada perlahan (sapi), dalam rentang nyaman."]),
	x("bird-dog", "Bird dog", "bird-dog", "Punggung & inti", "penguatan", 2, M, ["Posisi merangkak, punggung datar dan perut dikencangkan.", "Luruskan satu lengan ke depan dan kaki seberangnya ke belakang tanpa memutar panggul.", "Tahan sesuai dosis, kembali perlahan, ganti sisi."]),
	x("dead-bug", "Dead bug", "dead-bug", "Punggung & inti", "penguatan", 2, M, ["Berbaring telentang, lengan lurus ke atas, panggul & lutut menekuk 90°.", "Turunkan satu lengan dan kaki seberangnya perlahan sambil menjaga punggung bawah menempel lantai.", "Kembali ke tengah lalu ganti sisi."]),
	x("bridge", "Glute bridge", "glute-bridge", "Panggul", "penguatan", 1, M, ["Berbaring telentang, lutut ditekuk, kaki selebar panggul.", "Kencangkan bokong lalu angkat panggul hingga bahu–panggul–lutut segaris.", "Tahan 2 detik, turunkan perlahan."]),
	x("side-plank", "Side plank (bertumpu lutut atau kaki)", "side-plank", "Punggung & inti", "isometrik", 2, M, ["Berbaring miring, siku tepat di bawah bahu, lutut ditekuk (versi mudah).", "Angkat panggul hingga badan lurus dari kepala ke lutut/kaki.", "Tahan sesuai dosis, napas tetap berjalan, ganti sisi."]),
	x("plank", "Plank", "plank", "Punggung & inti", "isometrik", 2, M, ["Bertumpu pada lengan bawah dan ujung kaki (atau lutut untuk versi mudah).", "Kencangkan perut dan bokong; badan lurus seperti papan.", "Tahan sesuai dosis tanpa panggul turun."]),
	x("prone-ext", "Ekstensi tengkurap (sphinx)", "sphinx-pose", "Punggung & inti", "mobilitas", 1, M, ["Tengkurap lalu bertumpu pada lengan bawah, siku di bawah bahu.", "Biarkan punggung bawah melengkung rileks, panggul tetap di lantai.", "Tahan sambil bernapas tenang."], "Bagus bila nyeri tungkai berkurang/memusat ke punggung (sentralisasi); hentikan bila nyeri makin menjalar."),
	x("press-up", "Press-up McKenzie", "cobra-stretch", "Punggung & inti", "mobilitas", 2, M, ["Tengkurap, telapak tangan di samping bahu.", "Luruskan siku untuk mengangkat dada, panggul tetap menempel di lantai dan bokong rileks.", "Turunkan perlahan; naikkan lebih tinggi bertahap."]),
	x("child-pose", "Child’s pose", "childs-pose", "Punggung & inti", "peregangan", 1, M, ["Berlutut, duduk di atas tumit.", "Bungkukkan badan ke depan dengan lengan lurus di lantai.", "Tahan sambil bernapas dalam ke punggung."]),
	x("trunk-rot", "Rotasi batang tubuh berbaring", "supine-spinal-twist", "Punggung & inti", "mobilitas", 1, M, ["Berbaring telentang, lutut ditekuk dan rapat.", "Jatuhkan kedua lutut perlahan ke satu sisi, bahu tetap di lantai.", "Kembali ke tengah lalu ke sisi lain."]),
	x("hip-flexor", "Peregangan fleksor panggul berlutut", "kneeling-hip-flexor-stretch", "Panggul", "peregangan", 1, M, ["Berlutut satu kaki, kaki lain di depan (posisi melamar).", "Kencangkan bokong sisi belakang lalu dorong panggul sedikit ke depan.", "Tahan sampai terasa regang di depan panggul, ganti sisi."]),
	x("hamstring", "Peregangan hamstring di dinding", "wall-hamstring-stretch", "Panggul", "peregangan", 1, D, ["Berbaring di depan kusen/dinding, satu tungkai lurus bersandar di dinding.", "Geser bokong mendekat sampai terasa regang di belakang paha.", "Tahan, napas tenang, ganti sisi."]),
	x("pallof", "Pallof press", "banded-pallof-press", "Punggung & inti", "isometrik", 2, B, ["Kaitkan band setinggi dada di samping Anda, pegang dengan kedua tangan di dada.", "Dorong lurus ke depan dan tahan agar badan tidak ikut berputar.", "Tarik kembali ke dada; ganti sisi."]),
	x("suitcase", "Suitcase carry", "suitcase-carry", "Punggung & inti", "fungsional", 3, "Beban/tas belanja", ["Pegang beban di satu tangan di samping badan.", "Berjalan tegak tanpa miring ke sisi beban.", "Ganti tangan setiap set."]),
	x("hip-hinge", "Hip hinge (engsel panggul)", "bodyweight-good-morning", "Panggul", "fungsional", 1, T, ["Berdiri, lutut sedikit ditekuk, tangan di pinggang.", "Dorong bokong ke belakang sambil membungkuk dengan punggung tetap lurus.", "Kembali tegak dengan mengencangkan bokong."], "Pola dasar untuk mengangkat benda dengan aman."),
	x("superman", "Superman ringan", "superman", "Punggung & inti", "penguatan", 2, M, ["Tengkurap, lengan lurus ke depan atau di samping badan.", "Angkat sedikit dada, lengan dan tungkai dari lantai, leher tetap netral.", "Tahan 2–3 detik, turunkan perlahan."]),
	// ---------------------------------------------------------------- panggul & lutut
	x("quad-set", "Quad set (kencangkan paha depan)", "", "Lutut", "isometrik", 1, M, ["Duduk atau berbaring dengan tungkai lurus, gulungan handuk di bawah lutut.", "Kencangkan otot paha depan sehingga lutut menekan handuk dan tempurung lutut tertarik ke atas.", "Tahan sesuai dosis lalu lemaskan."]),
	x("slr", "Angkat tungkai lurus (SLR)", "", "Lutut", "penguatan", 1, M, ["Berbaring telentang, satu lutut ditekuk dan tungkai lain lurus.", "Kencangkan paha depan lalu angkat tungkai lurus setinggi lutut yang ditekuk.", "Turunkan perlahan; jangan sampai lutut melengkung."]),
	x("heel-slide", "Geser tumit", "", "Lutut", "mobilitas", 1, M, ["Berbaring telentang, tungkai lurus.", "Geser tumit ke arah bokong sejauh nyaman sehingga lutut menekuk.", "Luruskan kembali perlahan."]),
	x("heel-prop", "Ekstensi lutut pasif (tumit diganjal)", "", "Lutut", "peregangan", 1, "Handuk", ["Duduk atau berbaring, letakkan gulungan handuk di bawah tumit sehingga lutut menggantung.", "Biarkan lutut lurus karena gravitasi, otot rileks.", "Tahan sesuai dosis; boleh beri beban ringan di atas lutut bila dianjurkan."], "Target awal pasca cedera/operasi lutut: lurus penuh seperti lutut sehat."),
	x("tke", "Terminal knee extension dengan band", "banded-terminal-knee-extension", "Lutut", "penguatan", 1, B, ["Lingkarkan band di belakang lutut, ujungnya dikaitkan di depan.", "Mulai dengan lutut sedikit ditekuk, lalu luruskan penuh melawan band.", "Tahan 2 detik, kembali perlahan."]),
	x("clamshell", "Clamshell", "banded-clamshell", "Panggul", "penguatan", 1, M, ["Berbaring miring, panggul & lutut ditekuk ±45°, tumit rapat.", "Buka lutut atas seperti kerang tanpa memutar panggul ke belakang.", "Turunkan perlahan; tambah band di atas lutut bila mudah."]),
	x("side-abd", "Abduksi panggul berbaring miring", "side-lying-hip-abduction", "Panggul", "penguatan", 1, M, ["Berbaring miring, tungkai bawah ditekuk untuk stabilitas.", "Angkat tungkai atas lurus sedikit ke belakang, jari kaki menghadap depan.", "Turunkan perlahan."]),
	x("stand-abd", "Abduksi panggul berdiri", "standing-hip-abduction", "Panggul", "penguatan", 1, K, ["Berdiri berpegangan pada sandaran kursi.", "Angkat satu tungkai lurus ke samping tanpa memiringkan badan.", "Turunkan perlahan, ganti sisi."]),
	x("sit-stand", "Duduk–berdiri dari kursi", "box-squat", "Lutut", "fungsional", 1, K, ["Duduk di tepi kursi kokoh, kaki selebar panggul sedikit ke belakang.", "Condongkan badan ke depan lalu berdiri tegak (pakai tangan bila perlu).", "Duduk kembali perlahan dan terkendali."], "Naikkan tingkat dengan menyilangkan tangan di dada atau memakai kursi lebih rendah."),
	x("mini-squat", "Squat (sebagian–penuh)", "bodyweight-squat", "Lutut", "penguatan", 2, T, ["Berdiri kaki selebar bahu, berpegangan bila perlu.", "Tekuk lutut & panggul seolah hendak duduk, lutut searah jari kaki.", "Mulai dangkal lalu dalamkan bertahap; kembali berdiri."]),
	x("wall-sit", "Wall sit", "wall-sit", "Lutut", "isometrik", 2, D, ["Bersandar di dinding, geser turun hingga lutut menekuk 45–90° (sesuai kenyamanan).", "Lutut sejajar jari kaki, berat di tumit.", "Tahan sesuai dosis lalu naik perlahan."]),
	x("step-up", "Step-up", "step-ups", "Lutut", "fungsional", 2, "Anak tangga", ["Berdiri menghadap anak tangga, pegangan di dekat Anda.", "Naik dengan satu kaki dan dorong tumit sampai badan tegak di atas anak tangga.", "Turun perlahan dengan kaki yang sama; ganti sisi."]),
	x("split-squat", "Split squat", "split-squat", "Lutut", "penguatan", 3, T, ["Langkahkan satu kaki ke depan, tumit belakang terangkat.", "Turunkan badan lurus ke bawah hingga lutut belakang mendekati lantai.", "Dorong kembali naik; ganti sisi."]),
	x("lat-walk", "Jalan samping dengan band", "banded-lateral-walk", "Panggul", "penguatan", 2, B, ["Pasang band di atas lutut atau pergelangan kaki, posisi setengah jongkok.", "Melangkah ke samping tanpa membiarkan lutut jatuh ke dalam.", "Kembali ke arah sebaliknya dengan jumlah langkah yang sama."]),
	x("quad-stretch", "Peregangan paha depan", "standing-quad-stretch", "Lutut", "peregangan", 1, K, ["Berdiri berpegangan, tekuk satu lutut dan pegang pergelangan kaki.", "Dekatkan tumit ke bokong, lutut menunjuk ke bawah dan panggul tetap lurus.", "Tahan lalu ganti sisi."]),
	x("sl-rdl", "Romanian deadlift satu kaki", "single-leg-romanian-deadlift", "Panggul", "penguatan", 3, T, ["Berdiri satu kaki, lutut sedikit ditekuk.", "Condongkan badan ke depan sementara tungkai lain lurus ke belakang, punggung tetap lurus.", "Kembali tegak dengan mengencangkan bokong."]),
	x("nordic", "Nordic hamstring curl", "nordic-hamstring-curl", "Lutut", "penguatan", 3, "Pasangan/pengait kaki", ["Berlutut di matras, pergelangan kaki ditahan pasangan.", "Condongkan badan ke depan perlahan selama mungkin dengan badan lurus.", "Tahan jatuh dengan tangan, dorong kembali ke atas."], "Tahap lanjut; mulai dengan rentang kecil dan volume rendah."),
	// ---------------------------------------------------------------- pergelangan kaki & kaki
	x("ankle-pump", "Pompa pergelangan kaki", "", "Pergelangan & kaki", "mobilitas", 1, T, ["Berbaring atau duduk dengan tungkai lurus.", "Tarik ujung kaki ke arah Anda, lalu tunjuk menjauh.", "Lakukan berirama; membantu aliran darah balik."]),
	x("ankle-abc", "Menulis abjad dengan kaki", "", "Pergelangan & kaki", "mobilitas", 1, T, ["Duduk dengan kaki menggantung atau tungkai diselonjorkan.", "“Tulis” huruf A sampai Z di udara dengan ujung jempol kaki.", "Gerakan dari pergelangan, bukan dari lutut."]),
	x("band-ankle", "Eversi–inversi dengan band", "", "Pergelangan & kaki", "penguatan", 1, B, ["Duduk, lingkarkan band di punggung kaki dan kaitkan ke samping.", "Putar telapak kaki ke luar melawan band (eversi), kembali perlahan.", "Ganti arah kaitan untuk melatih ke dalam (inversi)."]),
	x("calf-raise", "Jinjit (calf raise)", "bodyweight-calf-raise", "Pergelangan & kaki", "penguatan", 1, K, ["Berdiri berpegangan, kaki selebar panggul.", "Angkat tumit setinggi mungkin, tahan 1–2 detik.", "Turunkan perlahan 2–3 detik."]),
	x("calf-raise-1", "Jinjit satu kaki", "single-leg-calf-raise", "Pergelangan & kaki", "penguatan", 2, K, ["Berdiri satu kaki berpegangan ringan.", "Angkat tumit setinggi mungkin.", "Turunkan perlahan; ganti sisi."]),
	x("heel-drop", "Penurunan tumit eksentrik", "single-leg-calf-raise", "Pergelangan & kaki", "penguatan", 2, "Anak tangga", ["Berdiri dengan ujung kaki di tepi anak tangga.", "Naik jinjit dengan dua kaki, lalu pindahkan beban ke kaki yang sakit.", "Turunkan tumit perlahan 3 detik; lakukan dengan lutut lurus dan lutut sedikit ditekuk."], "Pada nyeri Achilles insersional, jangan turunkan tumit di bawah bidang anak tangga."),
	x("calf-hold", "Jinjit isometrik", "calf-raise-hold", "Pergelangan & kaki", "isometrik", 1, K, ["Berdiri berpegangan, naik jinjit setengah tinggi.", "Tahan posisi sesuai dosis.", "Turunkan perlahan dan istirahat 1–2 menit."]),
	x("calf-stretch", "Peregangan betis di dinding", "standing-calf-stretch", "Pergelangan & kaki", "peregangan", 1, D, ["Bertumpu tangan di dinding, satu kaki di belakang dengan tumit menempel lantai.", "Condongkan badan ke depan sampai terasa regang di betis belakang.", "Ulangi dengan lutut belakang sedikit ditekuk untuk otot soleus."]),
	x("towel-curl", "Remas handuk dengan jari kaki", "", "Pergelangan & kaki", "penguatan", 1, "Handuk", ["Duduk, letakkan handuk di lantai di bawah telapak kaki.", "Tarik handuk ke arah Anda dengan menggenggamkan jari-jari kaki.", "Ratakan lagi handuk dan ulangi."]),
	x("plantar-stretch", "Peregangan fasia plantar", "", "Pergelangan & kaki", "peregangan", 1, T, ["Duduk, silangkan kaki yang sakit di atas lutut lainnya.", "Tarik jari-jari kaki ke arah tulang kering hingga terasa regang di telapak.", "Tahan; lakukan terutama sebelum langkah pertama di pagi hari."]),
	x("foot-roll", "Gulung telapak dengan bola/botol", "", "Pergelangan & kaki", "mobilitas", 1, "Bola/botol air dingin", ["Duduk, letakkan bola atau botol air dingin di bawah telapak kaki.", "Gulirkan maju-mundur dari tumit sampai pangkal jari dengan tekanan nyaman.", "Lakukan 1–2 menit."]),
	x("heel-raise-towel", "Jinjit dengan handuk di bawah jari", "", "Pergelangan & kaki", "penguatan", 2, "Handuk & anak tangga", ["Berdiri satu kaki di anak tangga dengan gulungan handuk di bawah jari-jari kaki.", "Naik jinjit 3 detik, tahan 2 detik di atas.", "Turun 3 detik. Lakukan setiap dua hari; tambah beban ransel bila mudah."], "Program penguatan beban tinggi untuk fasiitis plantaris."),
	x("pogo", "Lompat ringan di tempat", "jump-rope", "Pergelangan & kaki", "fungsional", 3, T, ["Berdiri tegak, lutut sedikit lentur.", "Lompat kecil berirama dengan ujung kaki (atau lompat tali).", "Mulai 20–30 detik; hentikan bila nyeri > 3/10."]),
	// ---------------------------------------------------------------- keseimbangan
	x("sl-stand", "Berdiri satu kaki", "supported-single-leg-stand", "Keseimbangan", "keseimbangan", 1, K, ["Berdiri di samping kursi/meja kokoh untuk pegangan.", "Angkat satu kaki dan pertahankan keseimbangan.", "Kurangi pegangan bertahap; ganti sisi."]),
	x("tandem", "Berdiri tandem", "tandem-stance", "Keseimbangan", "keseimbangan", 1, K, ["Berdiri dengan tumit satu kaki tepat di depan jari kaki lainnya.", "Tahan keseimbangan dengan pegangan bila perlu.", "Tukar kaki depan."]),
	x("tandem-walk", "Jalan tumit ke jari", "heel-to-toe-walk", "Keseimbangan", "keseimbangan", 2, "Lorong/dinding", ["Berjalan lurus dengan tumit menyentuh ujung jari kaki belakang.", "Pandangan ke depan, dekat dinding untuk pegangan.", "Lakukan sesuai jumlah langkah."]),
	x("step-bal", "Step-up ke posisi seimbang", "step-up-to-balance", "Keseimbangan", "keseimbangan", 2, "Anak tangga", ["Naik ke anak tangga dengan satu kaki.", "Angkat lutut kaki lain dan tahan seimbang 2–3 detik.", "Turun perlahan; ganti sisi."]),
	x("wobble", "Berdiri satu kaki di permukaan tidak stabil", "balance-dome-single-leg-stand", "Keseimbangan", "keseimbangan", 3, "Bantal/papan keseimbangan", ["Berdiri satu kaki di atas bantal tebal atau papan keseimbangan.", "Pertahankan lutut sedikit lentur dan panggul rata.", "Tingkatkan dengan memejamkan mata atau menangkap bola."]),
	x("stepping", "Melangkah ke berbagai arah", "", "Keseimbangan", "keseimbangan", 1, K, ["Berdiri di samping pegangan.", "Melangkah ke depan, ke samping lalu ke belakang dan kembali ke tengah.", "Ganti kaki; langkah makin besar bila sudah stabil."]),
	x("weight-shift", "Geser berat badan", "", "Keseimbangan", "keseimbangan", 1, K, ["Berdiri dengan kaki selebar bahu, pegangan di depan.", "Pindahkan berat badan perlahan ke kanan, lalu ke kiri (kemudian depan–belakang).", "Tahan 2–3 detik di setiap sisi."], "Untuk pasien pascastroke: dorong beban ke sisi yang lemah."),
	x("reach-grasp", "Meraih dan menggenggam benda", "", "Siku & tangan", "fungsional", 1, "Gelas/benda ringan", ["Duduk di depan meja dengan benda ringan di berbagai posisi.", "Raih, genggam, angkat, lalu letakkan benda di posisi lain.", "Gunakan tangan yang lemah sebanyak mungkin."]),
	x("big-steps", "Langkah besar & ayunan lengan", "", "Keseimbangan", "fungsional", 1, T, ["Berdiri tegak di area lapang dengan pegangan di dekat Anda.", "Melangkah sebesar-besarnya ke depan sambil mengayun lengan lebar.", "Hitung keras atau ikuti ketukan musik untuk menjaga irama."], "Latihan beramplitudo besar untuk penyakit Parkinson."),
	// ---------------------------------------------------------------- napas & dasar panggul
	x("diaphragm", "Napas diafragma (perut)", "", "Napas & dasar panggul", "napas", 1, T, ["Duduk atau berbaring, satu tangan di dada dan satu di perut.", "Tarik napas lewat hidung sehingga perut mengembang, dada relatif diam.", "Embuskan perlahan lewat mulut; napas keluar lebih lama dari masuk."]),
	x("pursed-lip", "Pursed-lip breathing", "", "Napas & dasar panggul", "napas", 1, T, ["Tarik napas lewat hidung sekitar 2 hitungan.", "Bibir dimonyongkan seperti hendak bersiul.", "Embuskan perlahan 4 hitungan; gunakan saat sesak atau berjalan."]),
	x("huff", "Ekspansi dada & batuk efektif (huff)", "", "Napas & dasar panggul", "napas", 1, T, ["Tarik napas dalam, tahan 3 detik (3–4 kali).", "Lalu embuskan kuat dengan mulut terbuka seperti mengembunkan kaca (“huff”) 1–2 kali.", "Akhiri dengan batuk untuk mengeluarkan dahak; istirahat bila pusing."]),
	x("kegel", "Latihan otot dasar panggul (Kegel)", "", "Napas & dasar panggul", "isometrik", 1, T, ["Kosongkan kandung kemih, duduk atau berbaring nyaman.", "Kencangkan otot seolah menahan kencing dan kentut, tanpa mengencangkan bokong/paha.", "Tahan sesuai dosis, lalu lemaskan sama lamanya; tambah 10 kontraksi cepat."], "Jangan berlatih dengan menghentikan aliran kencing berulang kali."),
	x("iso-grip", "Isometrik genggam (handgrip)", "", "Siku & tangan", "isometrik", 1, "Hand grip/bola", ["Genggam alat dengan ±30% tenaga maksimal.", "Tahan 2 menit sambil tetap bernapas (jangan menahan napas).", "Istirahat 1–3 menit, ganti tangan."], "Dosis klasik: 4 × 2 menit, 3 kali per minggu, untuk menurunkan tekanan darah."),
	// ---------------------------------------------------------------- aerobik & umum
	x("walk", "Jalan kaki", "walking", "Aerobik", "aerobik", 1, T, ["Mulai dengan 5 menit jalan santai sebagai pemanasan.", "Lanjutkan dengan langkah cepat: napas lebih cepat tetapi masih bisa berbicara satu kalimat (sedang).", "Akhiri 5 menit jalan santai."]),
	x("bike", "Sepeda statis", "stationary-bike", "Aerobik", "aerobik", 1, "Sepeda statis", ["Atur sadel sehingga lutut sedikit menekuk saat pedal di bawah.", "Kayuh dengan beban ringan sebagai pemanasan 5 menit.", "Naikkan beban/kecepatan ke intensitas sedang sesuai dosis."]),
	x("heel-impact", "Hentakan tumit", "", "Pergelangan & kaki", "fungsional", 2, K, ["Berdiri berpegangan, naik jinjit.", "Jatuhkan tumit ke lantai dengan hentakan ringan–sedang.", "Ulangi berirama; jangan dilakukan bila ada fraktur vertebra baru/nyeri."], "Latihan berdampak untuk merangsang kepadatan tulang (sesuai toleransi)."),
	// ---------------------------------------------------------------- tambahan 9.3.0
	x("wrist-flex-iso", "Isometrik fleksor pergelangan", "", "Siku & tangan", "isometrik", 1, "Meja", ["Duduk dengan lengan bawah di atas meja, telapak menghadap ke atas.", "Letakkan tangan yang sehat di telapak itu.", "Tekuk pergelangan ke atas melawan tangan sehat (±50% tenaga) tanpa ada gerakan, tahan sesuai dosis."], "Untuk nyeri siku sisi dalam. Nyeri ringan sampai 3–4/10 masih boleh."),
	x("wrist-flex-st", "Peregangan fleksor pergelangan", "", "Siku & tangan", "peregangan", 1, T, ["Luruskan siku ke depan dengan telapak menghadap ke atas atau ke depan.", "Tarik telapak dan jari ke arah badan dengan tangan lain sampai terasa regang di lengan bawah sisi dalam.", "Tahan, lalu lepaskan perlahan."], "Hentikan bila kesemutan bertambah."),
	x("thumb-iso", "Isometrik ibu jari", "", "Siku & tangan", "isometrik", 1, "Meja", ["Letakkan tangan di meja dengan ibu jari di atas, seperti hendak bersalaman.", "Tekan ibu jari ke atas melawan jari tangan yang lain tanpa ada gerakan.", "Tahan sesuai dosis, lalu lemaskan."], "Tekanan kecil saja pada awalnya."),
	x("tendon-glide", "Luncur tendon jari", "", "Siku & tangan", "mobilitas", 1, T, ["Tegakkan tangan dengan semua jari lurus.", "Bentuk kait: tekuk ruas tengah dan ujung, pangkal jari tetap lurus. Luruskan lagi.", "Kepalkan penuh, lalu luruskan lagi.", "Bentuk meja: tekuk pangkal jari saja, lanjutkan ke kepalan dengan ujung jari lurus, lalu luruskan."], "Setiap posisi ditahan 1–2 detik tanpa dipaksa."),
	x("gaze", "Stabilisasi pandangan", "", "Leher", "keseimbangan", 1, "Sasaran di dinding", ["Tempel huruf atau titik di dinding setinggi mata, sejauh 1–2 meter.", "Tatap sasaran terus sambil menoleh kecil ke kiri dan kanan (±20°) secepat sasaran masih terlihat jelas.", "Lakukan sesuai waktu, istirahat, lalu ulangi dengan mengangguk."], "Pusing ringan wajar dan harus hilang dalam 15–20 menit. Mulai sambil duduk."),
	x("kursi-dorong", "Angkat badan dari kursi (push-up duduk)", "", "Bahu", "penguatan", 2, "Kursi berlengan", ["Duduk dengan kedua tangan di sandaran lengan, rem kursi roda terkunci.", "Tekan ke bawah sampai siku lurus dan bokong terangkat, bahu tetap turun.", "Tahan 2–5 detik, lalu turun perlahan."], "Juga berguna untuk melepaskan tekanan di bokong."),
	x("tengkurap", "Berbaring tengkurap", "", "Panggul", "peregangan", 1, M, ["Berbaring telungkup di permukaan rata dan padat, kepala menoleh ke sisi yang nyaman.", "Rapatkan kedua paha dan luruskan panggul serta lutut.", "Bertahan 10–15 menit, 2–3 kali sehari."], "Mencegah panggul kaku menekuk, terutama setelah amputasi. Hindari bila sulit bernapas dalam posisi ini."),
	x("march-duduk", "Jalan di tempat sambil duduk", "", "Panggul", "penguatan", 1, K, ["Duduk tegak agak ke depan kursi dengan kaki rata di lantai.", "Angkat satu lutut setinggi yang nyaman tanpa menyandar ke belakang.", "Turunkan perlahan, lalu ganti sisi."]),
	x("lutut-duduk", "Luruskan lutut sambil duduk", "", "Lutut", "penguatan", 1, K, ["Duduk tegak dengan paha tertopang kursi.", "Luruskan satu lutut sampai otot paha depan mengencang, ujung kaki ditarik ke arah badan.", "Tahan 2–3 detik, turunkan perlahan, lalu ganti sisi."]),
	x("miring-duduk", "Miring lalu duduk di tepi tempat tidur", "", "Fungsional", "fungsional", 1, "Tempat tidur", ["Tekuk kedua lutut dengan kaki rata di kasur.", "Putar bahu dan lutut bersamaan ke sisi tepi tempat tidur.", "Turunkan kedua tungkai sambil mendorong kasur dengan siku lalu tangan sampai duduk.", "Duduk 1 menit sebelum berdiri."], "Pendamping berdiri di depan, bukan menarik lengan pasien."),
	x("wajah", "Latihan otot wajah di depan cermin", "", "Wajah", "mobilitas", 1, "Cermin", ["Duduk di depan cermin dan lemaskan wajah.", "Lakukan gerakan kecil satu per satu: mengangkat alis, menutup mata lembut, mengerutkan hidung, tersenyum tanpa membuka bibir, dan memonyongkan bibir.", "Tahan 3–5 detik, jaga kedua sisi bergerak sama besar. Bantu sisi lemah dengan ujung jari bila perlu."], "Jangan memaksa. Hentikan gerakan yang membuat bagian lain ikut tertarik."),
	x("lari-jalan", "Lari dan jalan bergantian", "running", "Aerobik", "aerobik", 2, T, ["Jalan cepat 5 menit sebagai pemanasan.", "Lari santai 1–2 menit, lalu jalan 1–2 menit. Ulangi sampai waktu tercapai.", "Tutup dengan jalan pelan 5 menit."], "Naikkan waktu lari hanya bila tidak nyeri sampai esok hari."),
];
export const RX_BY = new Map(RXS.map((r) => [r.id, r]));

// ==================================================================== PROGRAM
const P = (o: Prog) => o;
export const PROGS: Prog[] = [
	P({ id: "lbp", t: "Nyeri punggung bawah", grp: "Muskuloskeletal", ic: "bone", col: "#0ea5e9", dz: ["lbp", "hnp", "stenosis-lumbal", "spondilolistesis"],
		sum: "Tetap aktif dan latihan bertahap (mobilitas, stabilisasi inti, penguatan, aerobik) adalah terapi lini pertama. Tirah baring tidak dianjurkan.",
		red: ["Retensi urine/inkontinensia atau baal daerah sadel (curiga sindrom kauda ekuina) → rujuk segera", "Kelemahan tungkai progresif atau defisit neurologis berat", "Demam, riwayat kanker, penurunan BB tanpa sebab, nyeri malam menetap, trauma berat/osteoporosis (curiga fraktur)"],
		pre: ["Nyeri boleh sedikit naik saat latihan (≤ 5/10) asal kembali seperti semula dalam 24 jam", "Hindari tirah baring lebih dari 1–2 hari", "Nyeri menjalar: pilih gerakan yang memusatkan nyeri ke punggung (sentralisasi), hentikan yang membuat nyeri makin turun ke kaki"],
		ph: [
			{ t: "Redakan & tetap bergerak", wk: "Minggu 1–2", goal: ["Kurangi nyeri, pertahankan aktivitas harian", "Mobilitas lumbal tanpa provokasi"], go: "Nyeri ≤ 3/10 saat aktivitas harian dan mampu jalan 15–20 menit", ex: [["pelvic-tilt", "2x10@5"], ["knee-chest", "3x20d/s"], ["cat-cow", "2x10"], ["prone-ext", "3x30d"], ["walk", "2x10m"]] },
			{ t: "Stabilisasi inti", wk: "Minggu 3–6", goal: ["Kontrol otot inti & bokong", "Kelenturan panggul"], go: "Bird dog & side plank 3 set tanpa nyeri bertambah", ex: [["bird-dog", "3x8@5/s"], ["dead-bug", "3x8/s"], ["bridge", "3x12"], ["side-plank", "3x20d/s"], ["hip-flexor", "2x30d/s"], ["hamstring", "2x30d/s"], ["walk", "1x20m"]] },
			{ t: "Penguatan & kembali bekerja", wk: "Minggu 6–12", goal: ["Kekuatan untuk mengangkat & bekerja", "Aerobik ≥ 150 menit/minggu"], go: "Kembali ke pekerjaan/olahraga dengan nyeri minimal", ex: [["hip-hinge", "3x10"], ["sit-stand", "3x12"], ["plank", "3x30d"], ["pallof", "3x10/s"], ["suitcase", "3x30d/s"], ["walk", "1x30m"]] },
		],
		edu: ["Sebagian besar nyeri punggung membaik dalam beberapa minggu; nyeri tidak selalu berarti kerusakan", "Selingi duduk lama setiap 30–45 menit", "Angkat beban dekat tubuh dengan menekuk panggul dan lutut"],
		ref: ["NICE NG59 Low back pain and sciatica (2016, diperbarui 2020)", "WHO guideline for non-surgical management of chronic primary low back pain (2023)", "Lancet Low Back Pain Series (2018)"] }),
	P({ id: "leher", t: "Nyeri leher mekanik", grp: "Muskuloskeletal", ic: "user-round", col: "#06b6d4", dz: ["nyeri-leher"],
		sum: "Latihan kontrol leher dalam, penguatan bahu–punggung atas dan ergonomi memperbaiki nyeri dan fungsi.",
		red: ["Gejala mielopati: tangan kikuk, gangguan berjalan, gangguan berkemih", "Trauma leher atau curiga instabilitas (artritis reumatoid, sindrom Down)", "Demam, riwayat kanker; pusing berputar, penglihatan ganda, bicara pelo atau jatuh tiba-tiba (curiga gangguan arteri vertebralis)"],
		pre: ["Gerakan pelan dalam rentang nyaman", "Radikulopati: hentikan gerakan yang memperberat kesemutan/nyeri lengan"],
		ph: [
			{ t: "Mobilitas & kontrol", wk: "Minggu 1–2", goal: ["Kurangi nyeri", "Postur & kontrol fleksor leher dalam"], go: "Chin tuck 10 × 10 detik tanpa nyeri", ex: [["chin-tuck", "2x10@5"], ["neck-side", "2x20d/s"], ["scap-squeeze", "2x10@5"], ["thoracic-ext", "2x10"], ["walk", "1x15m"]] },
			{ t: "Penguatan", wk: "Minggu 3–8", goal: ["Daya tahan leher & bahu", "Kembali bekerja di depan layar tanpa nyeri"], go: "Aktivitas kerja penuh dengan nyeri minimal", ex: [["chin-tuck", "3x10@10"], ["neck-iso", "3x5@10"], ["band-pull-apart", "3x12"], ["row-band", "3x12"], ["er-band", "3x12/s"], ["doorway", "2x30d"]] },
		],
		edu: ["Layar setinggi mata, siku 90°, istirahat mikro tiap 30 menit", "Bantal yang menopang lekuk leher", "Kurangi menunduk lama ke ponsel"],
		ref: ["Blanpied et al. JOSPT Clinical Practice Guideline: Neck Pain (2017)"] }),
	P({ id: "bahu", t: "Nyeri bahu & rotator cuff", grp: "Muskuloskeletal", ic: "biceps-flexed", col: "#8b5cf6", dz: ["rotator-cuff", "tendinitis-bursitis"],
		sum: "Latihan penguatan rotator cuff dan otot skapula secara bertahap setara hasilnya dengan operasi dekompresi untuk nyeri bahu subakromial.",
		red: ["Trauma lalu tidak mampu mengangkat lengan (curiga robekan akut) → rujuk ortopedi < 2–3 minggu", "Dislokasi/deformitas; bahu merah, panas, demam", "Nyeri bahu kiri disertai sesak/keringat dingin (curiga jantung)", "Massa, penurunan BB, riwayat kanker"],
		pre: ["Nyeri saat latihan ≤ 4/10 dan mereda < 24 jam masih diterima", "Kurangi angkat beban di atas kepala berulang pada fase awal"],
		ph: [
			{ t: "Redakan nyeri & isometrik", wk: "Minggu 1–2", goal: ["Kurangi nyeri", "Gerak bahu terjaga"], go: "Nyeri istirahat minimal, isometrik tanpa nyeri", ex: [["pendulum", "2x1m"], ["table-slide", "2x10"], ["er-iso", "5x30d"], ["scap-squeeze", "2x10@5"], ["cross-body", "2x30d"]] },
			{ t: "Penguatan rotator cuff & skapula", wk: "Minggu 3–8", goal: ["Kekuatan rotasi & stabilitas skapula"], go: "3 set tiap latihan dengan nyeri ≤ 3/10", ex: [["er-band", "3x12"], ["ir-band", "3x12"], ["row-band", "3x12"], ["scaption", "3x10"], ["wall-pushup", "3x10"], ["band-pull-apart", "3x12"]] },
			{ t: "Fungsi di atas kepala", wk: "Minggu 8–12", goal: ["Kembali bekerja/olahraga di atas kepala"], go: "Aktivitas di atas kepala tanpa nyeri berarti", ex: [["scaption", "3x12"], ["arm-raise", "3x10"], ["er-band", "3x15"], ["plank", "3x20d"], ["row-band", "3x15"]] },
		],
		edu: ["Tendinopati membutuhkan 12 minggu latihan konsisten", "Tidur miring ke sisi yang sehat dengan bantal di bawah lengan"],
		ref: ["BESS/BOA patient care pathway: subacromial shoulder pain", "Littlewood et al. — self-managed loaded exercise for rotator cuff tendinopathy"] }),
	P({ id: "frozen", t: "Bahu beku (frozen shoulder)", grp: "Muskuloskeletal", ic: "snowflake", col: "#3b82f6", dz: ["frozen-shoulder"],
		sum: "Perjalanan alami: fase nyeri → fase kaku → fase mencair (1–3 tahun). Latihan disesuaikan fase: lembut saat nyeri dominan, peregangan lebih kuat saat kaku dominan.",
		red: ["Trauma, dislokasi, demam atau bahu merah-panas", "Nyeri bahu kiri dengan gejala jantung", "Kelemahan berat (bukan kaku) — curiga robekan rotator cuff/saraf"],
		pre: ["Fase nyeri: regangan hanya sampai tegang ringan, jangan memaksa", "Pada diabetes, kendalikan gula darah (faktor risiko dan pemulihan lebih lambat)"],
		ph: [
			{ t: "Fase nyeri (freezing)", wk: "Bulan 0–3", goal: ["Redakan nyeri", "Pertahankan gerak yang ada"], go: "Nyeri malam berkurang, kaku mendominasi", ex: [["pendulum", "3x1m"], ["table-slide", "2x10"], ["wall-walk", "2x10"], ["cross-body", "2x20d"]] },
			{ t: "Fase kaku (frozen)", wk: "Bulan 3–9", goal: ["Tambah rentang gerak secara bertahap"], go: "Rentang gerak bertambah tiap bulan", ex: [["wall-walk", "3x10@10"], ["cross-body", "3x30d"], ["doorway", "3x30d"], ["towel-ir", "3x30d"], ["er-band", "2x12"]] },
			{ t: "Fase mencair (thawing)", wk: "Bulan 9+", goal: ["Kekuatan & fungsi penuh"], go: "Aktivitas harian normal", ex: [["er-band", "3x12"], ["ir-band", "3x12"], ["row-band", "3x12"], ["scaption", "3x10"], ["wall-pushup", "3x10"]] },
		],
		edu: ["Hampir semua pasien membaik, walau bisa lama", "Injeksi kortikosteroid intraartikular dapat membantu fase nyeri (diskusikan dengan dokter)"],
		ref: ["Kelley et al. JOSPT Clinical Practice Guideline: Adhesive Capsulitis (2013)", "BESS/BOA patient care pathway: frozen shoulder"] }),
	P({ id: "siku", t: "Nyeri siku lateral (tennis elbow)", grp: "Muskuloskeletal", ic: "hand", col: "#a855f7", dz: ["epikondilitis"],
		sum: "Edukasi beban, isometrik lalu penguatan progresif (eksentrik/beban lambat) adalah inti terapi; kebanyakan membaik dalam 6–12 bulan.",
		red: ["Bengkak hebat, merah-panas (bursitis septik) atau trauma dengan deformitas", "Kesemutan atau kelemahan otot tangan (curiga jebakan saraf)"],
		pre: ["Kurangi genggaman kuat/berulang, bukan berhenti total", "Injeksi kortikosteroid berulang memperbesar risiko kambuh"],
		ph: [
			{ t: "Isometrik & atur beban", wk: "Minggu 1–2", goal: ["Kurangi nyeri saat menggenggam"], go: "Isometrik 5 × 30 detik tanpa nyeri bertambah", ex: [["wrist-iso", "5x30d"], ["wrist-stretch", "3x30d"], ["grip", "2x10"]] },
			{ t: "Penguatan progresif", wk: "Minggu 3–12", goal: ["Kekuatan ekstensor & genggam"], go: "Genggam & angkat benda tanpa nyeri berarti", ex: [["wrist-ecc", "3x15"], ["forearm-rot", "3x15"], ["grip", "3x10@5"], ["row-band", "3x12"]] },
		],
		edu: ["Pegang benda dengan telapak menghadap atas bila memungkinkan", "Band penahan lengan bawah dapat membantu sementara"],
		ref: ["Coombes, Bisset & Vicenzino. JOSPT (2015) — management of lateral elbow tendinopathy", "Bisset et al. BMJ 2006;333:939"] }),
	P({ id: "oa", t: "Osteoartritis lutut", grp: "Muskuloskeletal", ic: "footprints", col: "#16a34a", dz: ["osteoartritis"],
		sum: "Latihan penguatan + aerobik + penurunan BB (bila berlebih) adalah terapi inti untuk semua derajat osteoartritis.",
		red: ["Lutut panas, merah, bengkak dengan demam (artritis septik)", "Lutut terkunci, tidak bisa menumpu atau trauma akut", "Nyeri malam hebat dan penurunan BB"],
		pre: ["Nyeri saat latihan ≤ 5/10 diterima bila mereda dalam 24 jam", "Pilih aerobik beban rendah: sepeda statis, berenang, jalan"],
		ph: [
			{ t: "Aktivasi & gerak", wk: "Minggu 1–2", goal: ["Kontrol kuadrisep", "Rentang gerak"], go: "SLR 3 × 10 tanpa lutut melengkung", ex: [["quad-set", "3x10@5"], ["slr", "3x10"], ["heel-slide", "2x10"], ["tke", "3x12"], ["bike", "1x10m"]] },
			{ t: "Penguatan", wk: "Minggu 3–8", goal: ["Kekuatan paha & pinggul"], go: "Duduk–berdiri 3 × 10 tanpa tangan", ex: [["sit-stand", "3x10"], ["clamshell", "3x12/s"], ["bridge", "3x12"], ["step-up", "3x10/s"], ["calf-raise", "3x15"], ["walk", "1x20m"]] },
			{ t: "Fungsi & ketahanan", wk: "Minggu 8–12+", goal: ["Naik tangga & berjalan jauh"], go: "Jalan 30 menit dengan nyeri ≤ 3/10", ex: [["mini-squat", "3x12"], ["lat-walk", "3x10/s"], ["sl-stand", "3x30d/s"], ["split-squat", "2x8/s"], ["bike", "1x30m"]] },
		],
		edu: ["Turun BB 5–10% mengurangi nyeri bermakna", "Latihan perlu dilanjutkan jangka panjang (≥ 2–3×/minggu)"],
		ref: ["OARSI guidelines for non-surgical management of knee OA (2019)", "ACR/Arthritis Foundation guideline (2019)", "NICE NG226 Osteoarthritis (2022)"] }),
	P({ id: "pfp", t: "Nyeri lutut depan (patelofemoral)", grp: "Muskuloskeletal", ic: "footprints", col: "#22c55e", dz: [],
		sum: "Gabungan penguatan pinggul dan lutut lebih efektif daripada latihan lutut saja; atur beban lari dan lompat.",
		red: ["Bengkak besar setelah trauma, lutut terasa goyah atau terkunci", "Nyeri tulang terlokalisir dan nyeri malam (fraktur stres/tumor)"],
		pre: ["Atur volume lari/lompat, bukan berhenti total", "Mulai squat dangkal (0–45°) lalu dalamkan bertahap"],
		ph: [
			{ t: "Pinggul & isometrik", wk: "Minggu 1–3", goal: ["Redakan nyeri", "Aktivasi gluteus"], go: "Wall sit 5 × 30 detik nyeri ≤ 2/10", ex: [["clamshell", "3x15/s"], ["side-abd", "3x12/s"], ["bridge", "3x12"], ["wall-sit", "5x30d"], ["quad-stretch", "2x30d/s"]] },
			{ t: "Penguatan fungsional", wk: "Minggu 4–8", goal: ["Kontrol lutut saat menumpu satu kaki"], go: "Step-up & split squat tanpa lutut jatuh ke dalam", ex: [["mini-squat", "3x12"], ["step-up", "3x10/s"], ["lat-walk", "3x12/s"], ["split-squat", "3x8/s"], ["sl-stand", "3x30d/s"]] },
			{ t: "Kembali berlari", wk: "Minggu 8+", goal: ["Lari & olahraga bertahap"], go: "Lari 20–30 menit tanpa nyeri berarti", ex: [["sl-rdl", "3x8/s"], ["step-bal", "3x10/s"], ["pogo", "3x20d"], ["walk", "1x30m"]] },
		],
		edu: ["Mulai lari dengan jalan–lari selang-seling", "Naikkan jarak lari ≤ 10% per minggu"],
		ref: ["Willy et al. JOSPT Clinical Practice Guideline: Patellofemoral Pain (2019)", "Crossley et al. BJSM consensus (2016)"] }),
	P({ id: "acl", t: "Cedera ACL (garis besar rehab)", grp: "Muskuloskeletal", ic: "activity", col: "#ef4444", dz: ["cedera-acl", "cedera-ligamen-lutut"],
		sum: "Program berbasis kriteria, bukan hanya waktu. Pascaoperasi ikuti protokol dokter bedah/fisioterapis; ini garis besar fase.",
		red: ["Demam, luka operasi merah atau bernanah", "Betis nyeri dan bengkak (curiga DVT)", "Lutut terkunci atau efusi menetap/bertambah"],
		pre: ["Prioritas awal: ekstensi lutut penuh dan kontrol kuadrisep", "Kembali ke olahraga dengan gerakan berputar umumnya ≥ 9 bulan pascaoperasi dan setelah lulus uji fungsi (indeks simetri tungkai ≥ 90%)"],
		ph: [
			{ t: "Bengkak turun & lutut lurus", wk: "Minggu 0–2", goal: ["Ekstensi penuh", "Kuadrisep aktif", "Bengkak berkurang"], go: "Lurus penuh, SLR tanpa lag, jalan tanpa tongkat", ex: [["quad-set", "3x10@5"], ["slr", "3x10"], ["heel-slide", "3x10"], ["heel-prop", "3x5m"], ["ankle-pump", "3x20"]] },
			{ t: "Kekuatan & jalan normal", wk: "Minggu 2–8", goal: ["Pola jalan normal", "Kekuatan dasar"], go: "Squat satu kaki terkontrol, naik-turun tangga normal", ex: [["mini-squat", "3x12"], ["bridge", "3x12"], ["calf-raise", "3x15"], ["step-up", "3x10/s"], ["sl-stand", "3x30d/s"], ["bike", "1x15m"]] },
			{ t: "Kekuatan lanjut & neuromuskular", wk: "Bulan 2–6", goal: ["Kekuatan simetris", "Kontrol mendarat & berpindah arah"], go: "Kekuatan paha ≥ 80% sisi sehat sebelum mulai lari", ex: [["split-squat", "3x10/s"], ["sl-rdl", "3x8/s"], ["lat-walk", "3x12/s"], ["wobble", "3x30d/s"], ["nordic", "3x5"]] },
		],
		edu: ["Latihan pencegahan (pemanasan neuromuskular seperti FIFA 11+) menurunkan risiko cedera ulang", "Kembali olahraga terlalu cepat meningkatkan risiko robek ulang"],
		ref: ["Kotsifaki et al. Aspetar clinical practice guideline on rehabilitation after ACL reconstruction. BJSM (2023)", "van Melick et al. BJSM (2016)"] }),
	P({ id: "ankle", t: "Sprain pergelangan kaki", grp: "Muskuloskeletal", ic: "footprints", col: "#f97316", dz: ["sprain-strain", "instabilitas-ankle"],
		sum: "Prinsip PEACE & LOVE: lindungi sebentar, lalu beban bertahap; latihan keseimbangan menurunkan risiko kambuh.",
		red: ["Ottawa ankle rules positif → rontgen", "Tidak mampu menumpu, deformitas, baal/pucat (gangguan neurovaskular)", "Nyeri betis/bengkak luas (DVT) atau nyeri hebat tidak sebanding (sindrom kompartemen)"],
		pre: ["Hindari kompres panas, alkohol dan pijat kuat pada 72 jam pertama", "Pakai brace/taping saat kembali berolahraga (hingga 6–12 bulan)"],
		ph: [
			{ t: "Akut · lindungi", wk: "Hari 0–3", goal: ["Kendalikan bengkak", "Gerak dini"], go: "Bisa menumpu dengan nyeri ringan", ex: [["ankle-pump", "3x20"], ["ankle-abc", "2x1m"], ["walk", "3x5m"]] },
			{ t: "Gerak & kekuatan", wk: "Hari 3 – minggu 3", goal: ["Rentang gerak penuh", "Kekuatan peroneus & betis"], go: "Jinjit satu kaki 10 kali", ex: [["band-ankle", "3x15"], ["calf-raise", "3x15"], ["calf-stretch", "3x30d"], ["sl-stand", "3x30d/s"]] },
			{ t: "Fungsional & kembali olahraga", wk: "Minggu 3–6+", goal: ["Keseimbangan & daya ledak"], go: "Berdiri satu kaki di permukaan tidak stabil 30 detik, lompat tanpa nyeri", ex: [["calf-raise-1", "3x12/s"], ["wobble", "3x30d/s"], ["step-bal", "3x10/s"], ["lat-walk", "3x12/s"], ["pogo", "3x20d"]] },
		],
		edu: ["Latihan keseimbangan sebaiknya dilanjutkan ±3 bulan untuk mencegah kambuh"],
		ref: ["Vuurberg et al. BJSM (2018) — ankle sprain guideline", "Martin et al. JOSPT CPG Ankle Stability & Movement Coordination (2021)", "Dubois & Esculier. BJSM (2020) — PEACE & LOVE"] }),
	P({ id: "plantar", t: "Fasiitis plantaris (nyeri tumit)", grp: "Muskuloskeletal", ic: "footprints", col: "#eab308", dz: ["fasiitis-plantaris"],
		sum: "Peregangan fasia & betis, penguatan beban tinggi, alas kaki yang tepat dan pengaturan beban memperbaiki nyeri dalam 3–6 bulan.",
		red: ["Nyeri setelah jatuh/trauma atau nyeri malam hebat", "Baal/kesemutan telapak kaki (tarsal tunnel/neuropati)", "Bengkak di banyak sendi dan kaku pagi > 1 jam (artritis inflamasi)"],
		pre: ["Gunakan sepatu bersol empuk dengan penopang lengkung", "Hindari jalan tanpa alas kaki di lantai keras", "Turunkan BB bila berlebih"],
		ph: [
			{ t: "Peregangan & redakan", wk: "Minggu 1–4", goal: ["Kurangi nyeri langkah pertama pagi"], go: "Nyeri pagi berkurang", ex: [["plantar-stretch", "3x30d"], ["calf-stretch", "3x30d/s"], ["foot-roll", "1x2m"], ["towel-curl", "3x15"]] },
			{ t: "Penguatan beban tinggi", wk: "Minggu 4–12", goal: ["Kekuatan fasia & betis"], go: "Jinjit satu kaki 3 × 12 tanpa nyeri berarti", ex: [["heel-raise-towel", "3x12"], ["calf-raise-1", "3x10/s"], ["plantar-stretch", "2x30d"]] },
		],
		edu: ["Lakukan peregangan sebelum langkah pertama di pagi hari", "Insole/heel cup dapat membantu sementara"],
		ref: ["Koc et al. JOSPT Clinical Practice Guideline: Heel Pain–Plantar Fasciitis (2023)", "Rathleff et al. Scand J Med Sci Sports (2015)"] }),
	P({ id: "achilles", t: "Tendinopati Achilles", grp: "Muskuloskeletal", ic: "footprints", col: "#d97706", dz: ["tendinitis-bursitis"],
		sum: "Latihan beban progresif (isometrik → beban lambat/eksentrik → pliometrik) selama ≥ 12 minggu adalah terapi utama.",
		red: ["Bunyi “pop” dan sulit jinjit (curiga ruptur) → uji Thompson, rujuk", "Riwayat penggunaan fluorokuinolon atau steroid (risiko ruptur)"],
		pre: ["Monitor nyeri: ≤ 5/10 saat & setelah latihan, kembali normal keesokan pagi", "Tipe insersional: jangan turunkan tumit di bawah bidang datar"],
		ph: [
			{ t: "Isometrik & redakan", wk: "Minggu 1–2", goal: ["Kurangi nyeri"], go: "Jinjit isometrik 5 × 45 detik nyaman", ex: [["calf-hold", "5x45d"], ["bike", "1x15m"]] },
			{ t: "Beban berat-lambat / eksentrik", wk: "Minggu 2–12", goal: ["Kekuatan & kapasitas tendon"], go: "Jinjit satu kaki 25 kali", ex: [["heel-drop", "3x15"], ["calf-raise", "3x15"], ["calf-raise-1", "3x12/s"]] },
			{ t: "Pliometrik & lari", wk: "Minggu 8+", goal: ["Kembali berlari/melompat"], go: "Lari 30 menit tanpa nyeri keesokan pagi", ex: [["pogo", "3x20d"], ["calf-raise-1", "3x15/s"], ["walk", "1x30m"]] },
		],
		edu: ["Jangan berhenti total; aktivitas disesuaikan dengan aturan nyeri", "Injeksi steroid ke tendon tidak dianjurkan"],
		ref: ["Martin et al. JOSPT CPG Achilles Pain, Stiffness & Muscle Power Deficits (2018)", "Alfredson et al. Am J Sports Med (1998)", "Beyer et al. Am J Sports Med (2015) — heavy slow resistance"] }),
	P({ id: "stroke", t: "Pascastroke", grp: "Neurologi", ic: "brain", col: "#7c3aed", dz: ["stroke-iskemik"],
		sum: "Latihan berorientasi tugas yang intensif dan berulang, ditambah aerobik dan penguatan, memperbaiki fungsi berjalan dan aktivitas sehari-hari.",
		red: ["Defisit neurologis baru atau memburuk (stroke berulang) → IGD", "TD istirahat > 180/110 mmHg, nyeri dada atau sesak berat", "Jatuh dengan cedera; nyeri bahu sisi lemah yang hebat"],
		pre: ["Lindungi bahu sisi lemah: jangan menarik lengan saat memindahkan pasien", "Selalu ada pegangan/pendamping untuk latihan berdiri", "Mulai sesi pendek berulang; pantau TD dan nadi"],
		ph: [
			{ t: "Duduk, berdiri & transfer", wk: "Fase awal", goal: ["Keseimbangan duduk-berdiri", "Transfer mandiri"], go: "Berdiri 1 menit tanpa bantuan", ex: [["weight-shift", "3x10"], ["sit-stand", "3x8"], ["bridge", "3x10"], ["reach-grasp", "3x10"], ["ankle-pump", "2x20"]] },
			{ t: "Berjalan & keseimbangan", wk: "Fase menengah", goal: ["Jalan aman di dalam rumah"], go: "Jalan 10 menit dengan atau tanpa alat bantu", ex: [["stepping", "3x10/s"], ["tandem", "3x20d"], ["sl-stand", "3x10d/s"], ["step-up", "2x8/s"], ["calf-raise", "2x10"], ["walk", "1x10m"]] },
			{ t: "Kebugaran & kekuatan", wk: "Jangka panjang", goal: ["Aerobik 3–5×/minggu", "Kekuatan 2–3×/minggu"], go: "Jalan 20–30 menit di luar rumah", ex: [["walk", "1x20m"], ["bike", "1x20m"], ["sit-stand", "3x12"], ["mini-squat", "3x12"], ["row-band", "2x12"], ["wall-pushup", "2x10"]], aero: "Aerobik 3–5 hari/minggu, 20–60 menit, 40–70% cadangan denyut atau RPE 11–14" },
		],
		edu: ["Pemulihan tercepat dalam 3–6 bulan pertama, tetapi kemajuan tetap mungkin setelahnya", "Kendalikan faktor risiko: TD, gula darah, kolesterol, rokok"],
		ref: ["Billinger et al. AHA/ASA scientific statement: physical activity & exercise for stroke survivors (2014)", "Winstein et al. AHA/ASA guidelines for adult stroke rehabilitation & recovery (2016)"] }),
	P({ id: "parkinson", t: "Penyakit Parkinson", grp: "Neurologi", ic: "brain", col: "#6366f1", dz: ["parkinson"],
		sum: "Latihan rutin (aerobik, kekuatan, keseimbangan, gerakan beramplitudo besar) memperlambat penurunan fungsi dan mengurangi risiko jatuh.",
		red: ["Jatuh berulang atau hampir jatuh", "Pusing saat berdiri (hipotensi ortostatik)", "Freezing memburuk mendadak, halusinasi atau kebingungan"],
		pre: ["Berlatih saat obat bekerja (“on”)", "Pegangan di dekat Anda; latihan keseimbangan dengan pengawasan bila sering jatuh"],
		ph: [
			{ t: "Gerak besar & postur", wk: "Minggu 1–4", goal: ["Langkah & ayunan lengan lebih besar", "Postur tegak"], go: "Duduk–berdiri 10 kali tanpa tangan", ex: [["big-steps", "3x10"], ["arm-raise", "2x10"], ["thoracic-ext", "2x10"], ["sit-stand", "3x10"], ["trunk-rot", "2x10/s"]] },
			{ t: "Jalan & keseimbangan", wk: "Minggu 5+", goal: ["Jalan lebih cepat & stabil"], go: "Jalan 20–30 menit dengan langkah panjang", ex: [["walk", "1x20m"], ["tandem-walk", "3x10"], ["sl-stand", "3x15d/s"], ["stepping", "3x10/s"], ["bike", "1x20m"]], aero: "Aerobik intensitas sedang–berat 3×/minggu bila aman (isyarat ritme/metronom membantu langkah)" },
		],
		edu: ["Isyarat ritme (hitungan, musik) membantu mengatasi freezing", "Tari, tai chi dan tinju nonkontak adalah pilihan aktivitas yang baik"],
		ref: ["Osborne et al. APTA CPG: Physical therapist management of Parkinson disease (2022)", "European Physiotherapy Guideline for Parkinson's Disease (2014)"] }),
	P({ id: "jantung", t: "Rehabilitasi jantung (fase II–III)", grp: "Kardiorespirasi", ic: "heart-pulse", col: "#e11d48", dz: ["gagal-jantung", "angina", "ska"],
		sum: "Program terawasi 8–12 minggu menurunkan mortalitas kardiovaskular dan rawat inap serta memperbaiki kualitas hidup.",
		red: ["Hentikan: nyeri dada, sesak tidak sebanding, pusing/hampir pingsan, denyut tidak teratur baru", "TD sistolik turun > 10 mmHg saat beban naik atau TD > 250/115 saat latihan", "Kontraindikasi: angina tidak stabil, gagal jantung dekompensasi, aritmia tidak terkontrol, stenosis aorta berat simtomatik, TD istirahat > 180/110"],
		pre: ["Idealnya didahului uji latih jantung dan diawasi", "Pemakai penyekat beta: gunakan RPE 11–14 (Borg 6–20), bukan denyut target", "Pemanasan & pendinginan 5–10 menit; jangan mengejan atau menahan napas"],
		ph: [
			{ t: "Fase II awal", wk: "Minggu 1–4", goal: ["Toleransi aktivitas 15–20 menit"], go: "Jalan 20 menit RPE ≤ 13 tanpa gejala", ex: [["walk", "1x15m"], ["bike", "1x15m"], ["sit-stand", "2x10"], ["arm-raise", "2x10"], ["row-band", "2x10"]], aero: "RPE 11–12, bertahap naik" },
			{ t: "Fase II lanjut", wk: "Minggu 5–12", goal: ["Aerobik 30–45 menit", "Kekuatan otot besar"], go: "Aerobik 30 menit RPE 12–14", ex: [["walk", "1x30m"], ["bike", "1x30m"], ["mini-squat", "2x12"], ["wall-pushup", "2x12"], ["step-up", "2x10/s"], ["calf-raise", "2x15"]], aero: "F 3–5×/minggu · I 40–80% cadangan denyut / RPE 11–14 · T 20–60 menit · T jalan, sepeda" },
			{ t: "Fase III · pemeliharaan", wk: "Seumur hidup", goal: ["Aktivitas teratur mandiri"], go: "≥ 150 menit/minggu", ex: [["walk", "1x40m"], ["sit-stand", "3x12"], ["row-band", "3x12"], ["wall-pushup", "3x12"]] },
		],
		edu: ["Bawa nitrat sublingual bila diresepkan", "Kenali gejala: hentikan dan cari bantuan bila nyeri dada tidak hilang 5 menit setelah istirahat/nitrat"],
		ref: ["ACSM's Guidelines for Exercise Testing and Prescription, 11th ed. (2021)", "AACVPR Guidelines for Cardiac Rehabilitation Programs, 6th ed. (2021)", "ESC 2021 Guidelines on cardiovascular disease prevention"] }),
	P({ id: "paru", t: "Rehabilitasi paru (PPOK & asma)", grp: "Kardiorespirasi", ic: "wind", col: "#0891b2", dz: ["ppok", "asma"],
		sum: "Rehab paru (latihan + edukasi) mengurangi sesak, meningkatkan kapasitas latihan dan kualitas hidup; mulai ≤ 4 minggu setelah eksaserbasi.",
		red: ["SpO₂ < 88% saat latihan (tanpa oksigen tambahan) → berhenti dan evaluasi", "Nyeri dada, batuk darah, sesak berat yang tidak membaik dengan istirahat", "Tanda eksaserbasi: dahak purulen bertambah, demam"],
		pre: ["Pakai bronkodilator kerja cepat sebelum latihan bila diresepkan (asma: ±15 menit sebelumnya)", "Target sesak Borg CR10 4–6", "Pemanasan ≥ 10 menit mengurangi bronkospasme akibat latihan"],
		ph: [
			{ t: "Napas & toleransi", wk: "Minggu 1–3", goal: ["Kendalikan sesak", "Jalan interval"], go: "Jalan 10 menit dengan istirahat seperlunya", ex: [["pursed-lip", "3x10"], ["diaphragm", "3x10"], ["huff", "2x5"], ["walk", "2x5m"], ["sit-stand", "2x8"], ["arm-raise", "2x10"]], aero: "Interval: 1–2 menit jalan, 1 menit istirahat" },
			{ t: "Ketahanan & kekuatan", wk: "Minggu 4–12", goal: ["Aerobik 20–30 menit", "Kekuatan tungkai & lengan"], go: "Jarak 6MWT naik ≥ 30 m", ex: [["walk", "1x20m"], ["bike", "1x20m"], ["sit-stand", "3x10"], ["step-up", "2x10/s"], ["row-band", "2x12"], ["wall-pushup", "2x10"], ["calf-raise", "2x12"]] },
		],
		edu: ["Berhenti merokok adalah intervensi terpenting", "Vaksin influenza dan pneumokokus sesuai anjuran", "Teknik pursed-lip saat naik tangga"],
		ref: ["GOLD 2025 Report", "Spruit et al. ATS/ERS statement on pulmonary rehabilitation (2013)", "Rochester et al. ATS clinical practice guideline: pulmonary rehabilitation (2023)"] }),
	P({ id: "dm", t: "Diabetes tipe 2 & prediabetes", grp: "Metabolik", ic: "droplet", col: "#2563eb", dz: ["dm2", "prediabetes", "neuropati-diabetik"],
		sum: "≥ 150 menit/minggu aerobik sedang + 2–3 sesi kekuatan memperbaiki HbA1c dan sensitivitas insulin; jangan lebih dari 2 hari berturut-turut tanpa aktivitas.",
		red: ["Gula darah < 70 mg/dL atau gejala hipoglikemia → hentikan, beri 15 g karbohidrat cepat", "GD > 250 mg/dL dengan keton positif → tunda latihan", "Retinopati proliferatif aktif: hindari latihan berat/mengejan; luka kaki: hindari latihan menumpu beban"],
		pre: ["Pengguna insulin/sulfonilurea: cek GD sebelum latihan; bila < 100 mg/dL makan 15–30 g karbohidrat", "Periksa kaki setiap hari; sepatu dan kaus kaki yang pas (neuropati)", "Selingi duduk lama setiap 30 menit dengan gerak ringan 3–5 menit"],
		ph: [
			{ t: "Mulai", wk: "Minggu 1–4", goal: ["Kebiasaan jalan setelah makan", "Kekuatan dasar"], go: "Jalan 20 menit 5×/minggu", ex: [["walk", "1x15m"], ["sit-stand", "2x10"], ["wall-pushup", "2x10"], ["row-band", "2x12"], ["calf-raise", "2x12"], ["bridge", "2x10"]], aero: "Jalan 10–15 menit setelah makan sangat efektif menurunkan gula darah" },
			{ t: "Target", wk: "Minggu 5–12", goal: ["≥ 150 menit/minggu", "Kekuatan 2–3×/minggu"], go: "Target mingguan tercapai 4 minggu berturut-turut", ex: [["walk", "1x30m"], ["bike", "1x30m"], ["mini-squat", "3x12"], ["step-up", "3x10/s"], ["row-band", "3x12"], ["plank", "3x20d"]] },
		],
		edu: ["Bawa permen/glukosa saat latihan", "Catat gula darah sebelum & sesudah latihan beberapa kali pertama"],
		ref: ["ADA Standards of Care in Diabetes—2025, bagian 5", "Kanaley et al. ACSM consensus statement: exercise/physical activity in type 2 diabetes (2022)", "PERKENI Pedoman pengelolaan DM tipe 2 di Indonesia (2021)"] }),
	P({ id: "ht", t: "Hipertensi", grp: "Metabolik", ic: "gauge", col: "#dc2626", dz: ["hipertensi", "hipertensi-penyulit"],
		sum: "Aerobik teratur menurunkan TD sistolik ±5–8 mmHg; latihan isometrik (genggam/wall sit) juga efektif.",
		red: ["TD istirahat ≥ 180/110 mmHg → tunda latihan, kontrol dulu", "Nyeri kepala hebat, nyeri dada, gangguan penglihatan atau sesak"],
		pre: ["Jangan menahan napas (Valsava) saat angkat beban", "Pendinginan bertahap — beberapa obat (penyekat alfa, CCB, vasodilator) dapat menimbulkan hipotensi pascalatihan"],
		ph: [
			{ t: "Mulai", wk: "Minggu 1–4", goal: ["Aerobik hampir setiap hari"], go: "Jalan 30 menit 5×/minggu", ex: [["walk", "1x30m"], ["iso-grip", "4x2m"], ["sit-stand", "2x12"], ["row-band", "2x12"]] },
			{ t: "Lanjut", wk: "Minggu 5–12", goal: ["90–150 menit/minggu aerobik + kekuatan 2–3×/minggu"], go: "TD rumah turun & stabil", ex: [["walk", "1x40m"], ["wall-sit", "4x2m"], ["mini-squat", "3x12"], ["step-up", "3x10/s"], ["wall-pushup", "3x12"], ["calf-raise", "3x15"]] },
		],
		edu: ["Ukur TD di rumah sebelum latihan beberapa kali pertama", "Kombinasikan dengan diet rendah garam (DASH)"],
		ref: ["ESH 2023 Guidelines for the management of arterial hypertension", "Konsensus Penatalaksanaan Hipertensi PERHI (2021)", "Edwards et al. BJSM (2023) — exercise training & resting blood pressure"] }),
	P({ id: "obes", t: "Obesitas & penurunan BB", grp: "Metabolik", ic: "scale", col: "#f59e0b", dz: ["obesitas", "ohs"],
		sum: "Untuk turun BB: naikkan dari 150 ke 250–300 menit/minggu aktivitas sedang, dikombinasikan defisit 500–750 kkal/hari; latihan kekuatan menjaga massa otot.",
		red: ["Nyeri dada atau sesak tidak sebanding", "Nyeri lutut/pinggul menetap → ganti ke sepeda atau kolam"],
		pre: ["Mulai dengan aktivitas beban rendah (sepeda, berenang, jalan)", "Pecah menjadi 10 menit beberapa kali sehari"],
		ph: [
			{ t: "Mulai bergerak", wk: "Minggu 1–4", goal: ["Kebiasaan aktif harian"], go: "150 menit/minggu tercapai", ex: [["walk", "3x10m"], ["bike", "1x15m"], ["sit-stand", "2x10"], ["wall-pushup", "2x10"], ["bridge", "2x12"], ["row-band", "2x12"]] },
			{ t: "Bakar & bangun", wk: "Minggu 5–24", goal: ["250–300 menit/minggu", "Kekuatan 2–3×/minggu"], go: "Turun BB 5–10% dalam 6 bulan", ex: [["walk", "1x45m"], ["bike", "1x30m"], ["mini-squat", "3x12"], ["step-up", "3x10/s"], ["plank", "3x20d"], ["row-band", "3x12"]] },
		],
		edu: ["Hitung langkah: naikkan bertahap menuju 7.000–10.000/hari", "Kurangi waktu duduk & layar"],
		ref: ["WHO Guidelines on physical activity and sedentary behaviour (2020)", "Donnelly et al. ACSM position stand: physical activity for weight loss (2009)"] }),
	P({ id: "osteoporosis", t: "Osteoporosis", grp: "Metabolik", ic: "bone", col: "#64748b", dz: ["osteoporosis"],
		sum: "Latihan beban progresif + latihan berdampak (sesuai kemampuan) + keseimbangan menjaga kepadatan tulang dan mengurangi jatuh.",
		red: ["Nyeri punggung mendadak (curiga fraktur kompresi) → evaluasi", "Fraktur vertebra multipel: hindari beban berat tanpa pengawasan"],
		pre: ["Hindari membungkuk dengan beban dan puntiran kuat (sit-up, menyentuh jari kaki)", "Utamakan postur tegak dan engsel panggul saat mengangkat"],
		ph: [
			{ t: "Dasar", wk: "Minggu 1–6", goal: ["Kekuatan & postur", "Keseimbangan"], go: "Semua latihan 2 set tanpa nyeri", ex: [["sit-stand", "3x10"], ["calf-raise", "3x12"], ["hip-hinge", "3x10"], ["row-band", "3x12"], ["thoracic-ext", "2x10"], ["sl-stand", "3x15d/s"], ["walk", "1x30m"]] },
			{ t: "Progresif", wk: "Minggu 7+", goal: ["Beban lebih berat & dampak ringan"], go: "Latihan kekuatan 2×/minggu rutin", ex: [["mini-squat", "3x10"], ["step-up", "3x10/s"], ["heel-impact", "3x10"], ["suitcase", "3x30d/s"], ["superman", "3x8"], ["tandem-walk", "3x10"]] },
		],
		edu: ["Cukupi kalsium, vitamin D dan protein", "Rumah aman: lampu terang, lantai tidak licin"],
		ref: ["Giangregorio et al. Too Fit To Fracture (2014)", "Royal Osteoporosis Society: Strong, Steady and Straight (2019)"] }),
	P({ id: "lansia", t: "Lansia: cegah jatuh & sarkopenia", grp: "Siklus hidup", ic: "accessibility", col: "#0d9488", dz: ["hipotensi-ortostatik"],
		sum: "Program multikomponen (keseimbangan + kekuatan) ≥ 3×/minggu menurunkan angka jatuh sekitar 23%.",
		red: ["Jatuh dengan cedera kepala, tidak bisa bangun atau nyeri panggul (fraktur)", "Pusing saat berdiri — periksa TD duduk–berdiri", "Penurunan BB dan kelemahan yang cepat"],
		pre: ["Latihan keseimbangan selalu dengan pegangan kokoh (kursi/meja)", "Alas kaki tertutup dan lantai tidak licin"],
		ph: [
			{ t: "Dasar", wk: "Minggu 1–4", goal: ["Kekuatan tungkai", "Keseimbangan statis"], go: "Berdiri tandem 10 detik", ex: [["sit-stand", "2x8"], ["calf-raise", "2x10"], ["stand-abd", "2x10/s"], ["tandem", "3x10d"], ["sl-stand", "3x10d/s"], ["walk", "1x10m"]] },
			{ t: "Progresif", wk: "Minggu 5–12", goal: ["Kekuatan & keseimbangan dinamis"], go: "Duduk–berdiri tanpa tangan, jalan 30 menit", ex: [["sit-stand", "3x10"], ["calf-raise", "3x12"], ["tandem-walk", "3x10"], ["stepping", "3x10/s"], ["step-up", "2x10/s"], ["walk", "1x30m"]] },
		],
		edu: ["Asupan protein 1,0–1,2 g/kg/hari mendukung massa otot", "Tinjau obat yang menyebabkan pusing/kantuk"],
		ref: ["Otago Exercise Programme", "Sherrington et al. Cochrane Review (2019)", "Montero-Odasso et al. World Guidelines for Falls Prevention (2022)", "AWGS 2019 (sarkopenia Asia)"] }),
	P({ id: "hamil", t: "Kehamilan & pascapersalinan", grp: "Siklus hidup", ic: "baby", col: "#ec4899", dz: ["kehamilan-normal", "kb-nifas"],
		sum: "Tanpa kontraindikasi, ibu hamil dianjurkan ≥ 150 menit/minggu aktivitas sedang; latihan dasar panggul mencegah inkontinensia.",
		red: ["Hentikan & periksa: perdarahan, keluar air ketuban, kontraksi teratur yang nyeri, nyeri dada, pusing/pingsan, sakit kepala hebat, sesak sebelum aktivitas, betis nyeri/bengkak, gerak janin berkurang", "Kontraindikasi: penyakit jantung/paru bermakna, serviks inkompeten/serklase, plasenta previa > 26 minggu, preeklamsia, ketuban pecah, ancaman persalinan prematur, anemia berat"],
		pre: ["Hindari olahraga kontak/berisiko jatuh, menyelam (scuba), dan berbaring telentang lama setelah trimester pertama", "Cukup minum dan hindari kepanasan", "Pascapersalinan: mulai bertahap; utamakan dasar panggul & otot perut dalam; pascasesar tunggu luka nyaman"],
		ph: [
			{ t: "Selama kehamilan", wk: "Trimester 1–3", goal: ["Kebugaran & dasar panggul", "Kurangi nyeri punggung"], go: "150 menit/minggu sesuai toleransi", ex: [["walk", "1x30m"], ["kegel", "3x10@5"], ["cat-cow", "2x10"], ["side-abd", "2x12/s"], ["wall-pushup", "2x12"], ["sit-stand", "2x12"]] },
			{ t: "Pascapersalinan", wk: "≥ 6 minggu atau sesuai pemulihan", goal: ["Pulihkan dasar panggul & perut", "Kembali aktif bertahap"], go: "Tidak ada kebocoran urine/beban di panggul saat aktivitas", ex: [["kegel", "3x10@10"], ["diaphragm", "2x10"], ["bridge", "3x10"], ["bird-dog", "2x8/s"], ["dead-bug", "2x8/s"], ["walk", "1x20m"]] },
		],
		edu: ["Uji bicara: masih bisa bercakap saat berolahraga", "Kebocoran urine, rasa berat di vagina atau perut “menonjol” → konsultasi fisioterapi dasar panggul"],
		ref: ["ACOG Committee Opinion No. 804 (2020)", "WHO Guidelines on physical activity and sedentary behaviour (2020)"] }),
	P({ id: "onko", t: "Kanker (selama & setelah terapi)", grp: "Siklus hidup", ic: "ribbon", col: "#db2777", dz: ["keganasan-umum", "kanker-payudara", "kanker-kolorektal", "kanker-prostat"],
		sum: "Aerobik 3×/minggu (±30 menit) + kekuatan 2×/minggu mengurangi kelelahan, cemas dan depresi; aman untuk limfedema dengan progresi bertahap.",
		red: ["Trombosit < 20.000/µL, Hb < 8 g/dL atau neutropenia febril → tunda latihan berat", "Metastasis tulang: hindari beban berdampak/puntiran di area lesi (konsultasi)", "Demam, sesak, nyeri dada atau nyeri tulang baru"],
		pre: ["Sesuaikan dengan siklus kemoterapi; hari lelah → intensitas lebih rendah", "Limfedema/pascadiseksi aksila: mulai beban ringan, naikkan bertahap, pakai garmen kompresi bila diresepkan", "Kateter/port: hindari berenang sampai diizinkan"],
		ph: [
			{ t: "Selama terapi", wk: "Sesuai siklus", goal: ["Pertahankan fungsi", "Kurangi fatig"], go: "Jalan 20 menit 3×/minggu", ex: [["walk", "1x20m"], ["bike", "1x15m"], ["sit-stand", "2x10"], ["row-band", "2x12"], ["wall-pushup", "2x10"], ["diaphragm", "2x10"]] },
			{ t: "Setelah terapi", wk: "Pemulihan", goal: ["Aerobik 90–150 menit/minggu", "Kekuatan 2×/minggu"], go: "Target mingguan tercapai", ex: [["walk", "1x30m"], ["mini-squat", "2x12"], ["step-up", "2x10/s"], ["row-band", "2x12"], ["er-band", "2x12"], ["plank", "2x20d"]] },
		],
		edu: ["Sedikit bergerak lebih baik daripada tidak sama sekali", "Konsultasikan dengan tim onkologi sebelum latihan berat"],
		ref: ["Campbell et al. ACSM roundtable: exercise guidelines for cancer survivors (2019)", "Ligibel et al. ASCO guideline: exercise, diet & weight management during cancer treatment (2022)"] }),
	P({ id: "dekondisi", t: "Dekondisi pascarawat inap", grp: "Siklus hidup", ic: "bed", col: "#475569", dz: [],
		sum: "Mulai sangat ringan dan naik bertahap; pantau saturasi, nadi dan kelelahan. Pada long COVID dengan kelelahan pascaaktivitas (PEM), gunakan prinsip pacing, bukan program bertahap yang kaku.",
		red: ["SpO₂ < 92% (atau turun ≥ 3%) saat aktivitas, nyeri dada, berdebar atau pusing berat", "Sesak memburuk atau betis bengkak-nyeri (DVT/emboli paru)", "Kelelahan berat 24–72 jam setelah aktivitas (curiga PEM) → kurangi beban"],
		pre: ["Aturan bicara: masih bisa mengucapkan satu kalimat penuh", "Mulai 5–10 menit, 2–3 kali sehari"],
		ph: [
			{ t: "Tempat tidur & kursi", wk: "Minggu 1–2", goal: ["Sirkulasi & napas", "Mandiri duduk–berdiri"], go: "Duduk–berdiri 5 kali tanpa sesak berat", ex: [["ankle-pump", "3x20"], ["diaphragm", "3x10"], ["heel-slide", "2x10"], ["quad-set", "2x10@5"], ["bridge", "2x8"], ["arm-raise", "2x10"], ["sit-stand", "2x5"]] },
			{ t: "Jalan & kekuatan", wk: "Minggu 3–8", goal: ["Jalan 20 menit", "Kekuatan fungsional"], go: "Aktivitas harian tanpa kelelahan berkepanjangan", ex: [["walk", "3x5m"], ["sit-stand", "3x10"], ["calf-raise", "2x12"], ["step-up", "2x8/s"], ["row-band", "2x12"], ["tandem", "3x15d"]] },
		],
		edu: ["Catat gejala setiap hari untuk menemukan batas aman", "Tidur, nutrisi dan hidrasi yang cukup mendukung pemulihan"],
		ref: ["WHO — Support for rehabilitation: self-management after COVID-19-related illness (2021)", "NICE NG188 Long-term effects of COVID-19"] }),
];
export const PROG_BY = new Map(PROGS.map((p) => [p.id, p]));
export const progForDisease = (dz: string) => PROGS.filter((p) => p.dz.includes(dz));

// ==================================================================== dosis
export interface Dose { sets: number; reps: number; unit: "rep" | "dtk" | "mnt"; hold: number; side: boolean }
export function parseDose(s: string): Dose {
	const m = /^(\d+)x(\d+)(d|m)?(?:@(\d+))?(\/s)?$/.exec(s.trim());
	if (!m) return { sets: 1, reps: 10, unit: "rep", hold: 0, side: false };
	return { sets: +m[1], reps: +m[2], unit: m[3] === "d" ? "dtk" : m[3] === "m" ? "mnt" : "rep", hold: m[4] ? +m[4] : 0, side: !!m[5] };
}
export function doseText(s: string | Dose): string {
	const d = typeof s === "string" ? parseDose(s) : s;
	const side = d.side ? " per sisi" : "";
	if (d.unit === "mnt") return (d.sets > 1 ? `${d.sets} × ` : "") + `${d.reps} menit` + side;
	if (d.unit === "dtk") return `${d.sets} × tahan ${d.reps} detik` + side;
	return `${d.sets} set × ${d.reps} repetisi` + (d.hold ? `, tahan ${d.hold} detik` : "") + side;
}
export function encDose(d: Dose): string {
	return `${d.sets}x${d.reps}${d.unit === "dtk" ? "d" : d.unit === "mnt" ? "m" : ""}${d.hold ? "@" + d.hold : ""}${d.side ? "/s" : ""}`;
}
/** Perkiraan lama satu latihan (detik), termasuk istirahat antarset. */
export function doseSecs(s: string, rest: number): number {
	const d = parseDose(s), sides = d.side ? 2 : 1;
	const work = d.unit === "mnt" ? d.reps * 60 : d.unit === "dtk" ? d.reps : d.reps * (3 + d.hold);
	return d.sets * work * sides + Math.max(0, d.sets - 1) * rest;
}
