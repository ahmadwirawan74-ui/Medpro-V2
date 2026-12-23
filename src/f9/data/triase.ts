/**
 * MedPro 9 — pasien virtual simulasi triase. Kategori mengikuti deskriptor Australasian Triage Scale (Emergency Triage Education Kit, 2024);
 * semua pasien fiktif. Deskriptor bersifat indikatif: satu kasus bisa dinilai berbeda oleh petugas terlatih. Belum ditelaah klinisi.
 */
import type { Rasa } from "../avatar";
export interface Tv { td?: string; n: number; rr: number; s: number; sp: number; g: number }
export interface PasienT { id: string; u: number; jk: "L" | "P"; k: string; c: string; v: Tv; a: 1 | 2 | 3 | 4 | 5; w: string; r: Rasa; /** lama penanganan (menit simulasi) */ d: number; ubah?: { m: number; c: string; v: Tv; a: 1 | 2 | 3; r: Rasa; w: string } }
const p = (id: string, u: number, jk: "L" | "P", k: string, c: string, v: Tv, a: PasienT["a"], r: Rasa, d: number, w: string, ubah?: PasienT["ubah"]): PasienT => ({ id, u, jk, k, c, v, a, w, r, d, ubah }), t = (td: string | undefined, n: number, rr: number, s: number, sp: number, g = 15): Tv => ({ td, n, rr, s, sp, g });
export const PASIENT: PasienT[] = [
	p("t1", 61, "L", "Nyeri dada 40 menit", "Nyeri tertekan di tengah dada, menjalar ke lengan kiri, keringat dingin.", t("138/86", 96, 20, 36.7, 96), 2, "nyeri", 45, "Nyeri dada yang kemungkinan berasal dari jantung termasuk kategori 2."),
	p("t2", 34, "L", "Terkilir saat futsal", "Pergelangan kaki bengkak, masih bisa menumpu, nyeri ringan.", t("122/78", 80, 16, 36.6, 99), 4, "tenang", 18, "Cedera ringan anggota gerak dengan tanda vital normal dan nyeri ringan sampai sedang."),
	p("t3", 27, "P", "Tidak responsif", "Ditemukan teman kos, di sampingnya ada botol obat kosong. Hanya merespons nyeri.", t("94/58", 58, 8, 35.9, 86, 7), 1, "pingsan", 60, "GCS di bawah 9 dan frekuensi napas di bawah 10 per menit; overdosis dengan hipoventilasi."),
	p("t4", 5, "L", "Demam dan muntah", "Demam dua hari, muntah enam kali hari ini, masih mau minum sedikit.", t(undefined, 124, 26, 38.6, 98), 3, "lemas", 30, "Muntah menetap dan dehidrasi masuk kategori 3.", { m: 35, c: "Sekarang sangat lemas, tangan dingin, sulit dibangunkan.", v: t(undefined, 168, 38, 38.9, 95, 11), a: 1, r: "pingsan", w: "Syok berat pada anak. Pasien yang menunggu harus dinilai ulang." }),
	p("t5", 45, "P", "Minta surat keterangan", "Sudah sembuh, butuh surat untuk kantor.", t("118/74", 72, 14, 36.5, 99), 5, "tenang", 8, "Kunjungan administratif."),
	p("t6", 72, "P", "Bicara pelo mendadak", "Mulut mencong dan tangan kanan lemah sejak 50 menit lalu.", t("176/98", 88, 18, 36.6, 96, 14), 2, "lemas", 50, "Stroke akut termasuk kategori 2."),
	p("t7", 23, "L", "Luka robek di tangan", "Terkena pisau, perdarahan berhenti dengan ditekan, perlu dijahit.", t("124/76", 84, 16, 36.6, 99), 4, "tenang", 22, "Laserasi tanpa komplikasi dengan tanda vital normal."),
	p("t8", 19, "P", "Sesak dengan mengi", "Riwayat asma. Bicara per beberapa kata, memakai otot bantu napas.", t("130/80", 128, 32, 36.8, 91), 2, "sesak", 40, "Distres napas berat masuk kategori 2.", { m: 14, c: "Mulai mengantuk, mengi menghilang, hanya mengangguk.", v: t("104/62", 142, 9, 36.8, 82, 12), a: 1, r: "pingsan", w: "Dada senyap dan napas melambat menandakan gagal napas." }),
	p("t9", 38, "L", "Nyeri pinggang kolik", "Nyeri hebat hilang timbul menjalar ke selangkangan, tidak bisa diam.", t("142/88", 104, 20, 36.9, 98), 2, "nyeri", 35, "Nyeri sangat berat dari sebab apa pun termasuk kategori 2."),
	p("t10", 8, "P", "Benturan kepala", "Jatuh dari sepeda, pingsan sekitar satu menit, sekarang sadar penuh.", t(undefined, 96, 20, 36.7, 99), 3, "cemas", 30, "Cedera kepala dengan hilang kesadaran singkat dan sekarang sadar."),
	p("t11", 29, "P", "Nyeri perut bawah", "Terlambat haid 7 minggu, nyeri perut bawah kanan, pusing saat berdiri.", t("102/64", 112, 20, 36.7, 98), 2, "nyeri", 45, "Dugaan kehamilan ektopik adalah riwayat risiko tinggi.", { m: 16, c: "Pucat, perut membesar, hampir pingsan.", v: t("74/42", 138, 28, 36.4, 95, 13), a: 1, r: "pingsan", w: "Sistolik di bawah 80 mmHg pada dewasa." }),
	p("t12", 52, "L", "Mata terkena soda api", "Cairan pembersih saluran memercik ke mata kanan 10 menit lalu.", t("138/84", 100, 18, 36.6, 99), 2, "nyeri", 30, "Percikan asam atau basa pada mata membutuhkan irigasi segera."),
	p("t13", 41, "P", "Nyeri menelan", "Dua hari, bisa minum, tidak sesak, suara biasa.", t("120/76", 82, 16, 37.6, 99), 5, "tenang", 10, "Gejala ringan tanpa tanda risiko tinggi. Sebagian petugas dapat memilih kategori 4."),
	p("t14", 66, "L", "Diabetes, bingung", "Keringat dingin, gemetar, bicara kacau. Gula darah jari 42 mg/dL.", t("148/90", 110, 18, 36.2, 97, 12), 2, "cemas", 20, "Gula darah di bawah 3 mmol/L (54 mg/dL) dan kesadaran menurun."),
	p("t15", 15, "L", "Nyeri buah zakar", "Mendadak tiga jam lalu, sangat nyeri, mual.", t("126/78", 104, 18, 36.8, 99), 2, "nyeri", 40, "Dugaan torsio testis termasuk kategori 2 karena waktunya terbatas."),
	p("t16", 0.6, "P", "Kejang", "Sedang kejang seluruh tubuh, sudah lebih dari 10 menit. Demam sejak pagi.", t(undefined, 176, 40, 39.6, 88, 6), 1, "pingsan", 45, "Kejang yang masih berlangsung atau lama."),
	p("t17", 58, "P", "Kontrol jahitan", "Datang untuk mengangkat jahitan sesuai jadwal.", t("128/80", 76, 14, 36.6, 98), 5, "tenang", 10, "Kunjungan ulang terjadwal."),
	p("t18", 47, "L", "Demam pada kemoterapi", "Kemoterapi 9 hari lalu, demam sejak semalam, tampak baik.", t("116/70", 106, 20, 38.7, 97), 2, "lemas", 40, "Demam neutropenia harus dianggap sampai terbukti bukan."),
	p("t19", 25, "P", "Diare", "Enam kali sejak kemarin, tidak ada tanda dehidrasi.", t("114/72", 86, 16, 37.4, 99), 4, "lemas", 15, "Diare tanpa dehidrasi."),
	p("t20", 33, "L", "Kecelakaan motor", "Paha kanan berubah bentuk, sangat nyeri, kulit dingin dan lembap.", t("92/60", 132, 26, 36.3, 95, 14), 2, "nyeri", 60, "Trauma berat setempat dengan perfusi buruk.", { m: 12, c: "Sangat pucat, gelisah lalu mengantuk.", v: t("72/40", 148, 32, 36, 91, 10), a: 1, r: "pingsan", w: "Sistolik di bawah 80 mmHg pada dewasa." }),
	p("t21", 70, "L", "Nyeri perut", "Nyeri sedang di seluruh perut sejak pagi, belum buang angin.", t("134/82", 98, 20, 37.3, 97), 3, "nyeri", 35, "Nyeri perut pada pasien di atas 65 tahun."),
	p("t22", 31, "P", "Kelilipan", "Mata kiri mengganjal setelah menggerinda, penglihatan normal.", t("118/76", 78, 15, 36.6, 99), 4, "cemas", 15, "Benda asing mata dengan penglihatan normal."),
	p("t23", 22, "L", "Bengkak setelah makan udang", "Bibir bengkak, suara serak, gatal seluruh tubuh, sesak.", t("88/50", 134, 30, 36.7, 90, 14), 1, "sesak", 40, "Jalan napas terancam dengan perfusi buruk."),
	p("t24", 49, "P", "Pusing berputar", "Muncul saat mengubah posisi kepala, mual, tidak ada kelemahan.", t("132/82", 84, 16, 36.6, 98), 4, "cemas", 18, "Gejala sedang tanpa ciri risiko tinggi."),
];
export const ATS: [1 | 2 | 3 | 4 | 5, string, number, string][] = [[1, "Segera", 0, "#dc2626"], [2, "10 menit", 10, "#ea580c"], [3, "30 menit", 30, "#ca8a04"], [4, "60 menit", 60, "#16a34a"], [5, "120 menit", 120, "#2563eb"]];
