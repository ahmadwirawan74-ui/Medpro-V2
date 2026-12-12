/**
 * MedPro 5.3 — kutipan & tips harian yang berganti setiap hari (zona waktu perangkat).
 * Semua kalimat ditulis untuk MedPro (bukan kutipan tokoh), kecuali peribahasa Indonesia
 * "sedikit demi sedikit, lama-lama menjadi bukit" (milik umum). Tips bersifat prinsip umum
 * yang lazim di pedoman klinis — sengaja TANPA angka dosis (dosis ada di modul obat beserta sumbernya).
 */
import { art } from "./art";
import { setIcon } from "obsidian";

/** Nomor hari lokal sejak 1970 — berganti tepat pukul 00.00 waktu perangkat. */
export function dayNumber(t = Date.now()): number {
	const d = new Date(t);
	return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
}
/** Pilih butir harian; `slot` berbeda → butir berbeda di hari yang sama (untuk beberapa tempat sekaligus). */
export function ofDay<T>(list: readonly T[], slot = 0, t = Date.now()): T {
	const n = list.length;
	// langkah 37 relatif prima terhadap panjang daftar yang dipakai, sehingga slot tidak saling bertabrakan
	return list[((dayNumber(t) + slot * 37) % n + n) % n];
}

/** Kutipan semangat belajar & praktik klinis. */
export const QUOTES: readonly string[] = [
	"Terus belajar — setiap pengetahuan baru bisa menyelamatkan satu nyawa.",
	"Sedikit tapi setiap hari lebih kuat daripada banyak tapi sesekali.",
	"Pasien tidak membaca buku teks; mereka datang dengan cerita. Pahami ceritanya.",
	"Ulangi yang lupa, perdalam yang sudah paham, tanyakan yang ragu.",
	"Dokter yang baik adalah pelajar seumur hidup.",
	"Satu sesi fokus hari ini, satu langkah lebih siap besok.",
	"Pahami patofisiologinya, maka gejala dan terapinya ikut masuk akal.",
	"Ilmu hari ini adalah pertolongan untuk pasien esok.",
	"Pengetahuan adalah langkah pertama menuju pelayanan yang lebih baik.",
	"Belajar pelan-pelan tetap belajar. Yang penting tidak berhenti.",
	"Setiap kasus adalah guru; setiap pasien alasan untuk lebih teliti.",
	"Anamnesis yang baik sudah setengah jalan menuju diagnosis.",
	"Dengarkan pasien sedikit lebih lama — jawabannya sering ada di sana.",
	"Ragu itu wajar. Yang berbahaya adalah berhenti bertanya.",
	"Lebih baik bertanya hari ini daripada menyesal di bangsal esok.",
	"Hafalan bisa pudar, pemahaman akan bertahan.",
	"Kompetensi dibangun dari pengulangan kecil yang konsisten.",
	"Lelah itu manusiawi; istirahat juga bagian dari belajar.",
	"Empati tidak tertulis di resep, tetapi pasien selalu merasakannya.",
	"Diagnosis yang tepat dimulai dari pemeriksaan yang teliti.",
	"Kesalahan adalah bahan belajar — asal tidak diulang.",
	"Tidak ada pasien \"biasa\"; setiap orang membawa cerita yang berbeda.",
	"Hari ini cukup satu topik, asal benar-benar dipahami.",
	"Kebiasaan kecil yang rutin mengalahkan semangat besar yang sebentar.",
	"Ilmu yang dibagikan tidak berkurang, justru makin kuat.",
	"Jadilah dokter yang ingin kamu temui saat kamu sakit.",
	"Keselamatan pasien di atas segalanya — cek ulang tidak pernah sia-sia.",
	"Jangan hanya mengobati angka di hasil lab; obati manusianya.",
	"Fokus pada proses — hasil yang baik akan mengikuti.",
	"Belajar itu maraton, bukan lari cepat. Atur napasmu.",
	"Tidak ada pertanyaan bodoh; yang rugi adalah pertanyaan yang tak pernah diajukan.",
	"Setiap halaman yang kamu baca hari ini mendekatkanmu pada pasien yang tertolong.",
	"Dokter hebat pun pernah bingung di awal. Teruskan!",
	"Jam terbang mengasah intuisi; membaca menjaga intuisi tetap benar.",
	"Catat, ulangi, ajarkan — tiga cara agar ilmu menempel.",
	"Kenali pola penyakit yang sering, waspadai yang berbahaya.",
	"Dalam kegawatan: tenang, nilai ABCDE, tangani yang paling mengancam nyawa lebih dulu.",
	"Kerja tim yang baik menolong lebih banyak pasien daripada satu orang yang hebat.",
	"Rasa ingin tahu adalah obat terbaik untuk rasa malas.",
	"Sedikit lebih teliti hari ini, banyak masalah terhindar esok.",
	"Bacalah dengan tujuan: apa yang akan kulakukan bila bertemu pasien ini?",
	"Ilmu kedokteran terus berkembang; tetaplah memperbarui diri.",
	"Mulai dari yang sederhana: tanda vital, keluhan utama, lalu pikirkan bandingnya.",
	"Mengakui tidak tahu adalah awal untuk menjadi tahu.",
	"Hargai waktu belajarmu seperti kamu menghargai waktu pasienmu.",
	"Mengulang sedikit setiap hari menjaga ingatan tetap segar.",
	"Senyum dan sapaan hangat menenangkan sebelum pemeriksaan dimulai.",
	"Belajar dari kasus nyata membuat teori terasa hidup.",
	"Bandingkan dirimu dengan dirimu kemarin, bukan dengan orang lain.",
	"Konsistensi kecil hari ini, kepercayaan diri besar saat ujian.",
	"Ketelitian adalah salah satu bentuk kasih sayang kepada pasien.",
	"Tidur cukup dan makan teratur — dokter juga perlu dirawat.",
	"Tujuan belajar bukan sekadar lulus ujian, tetapi siap saat dibutuhkan.",
	"Setiap \"kenapa\" yang kamu jawab hari ini memperkuat pemahamanmu.",
	"Pahami dulu yang normal, maka yang abnormal mudah dikenali.",
	"Komunikasi yang jelas mencegah banyak kesalahan medis.",
	"Hari yang berat pun bisa ditutup dengan satu hal baru yang dipelajari.",
	"Sedikit demi sedikit, lama-lama menjadi bukit. Teruslah melangkah.",
	"Jangan takut salah saat belajar; takutlah bila berhenti belajar.",
	"Ilmu tanpa empati terasa dingin; empati tanpa ilmu berbahaya.",
	"Ragu dengan dosis? Cek ulang sumbernya — jangan mengandalkan ingatan.",
	"Semua dokter hebat memulai dari halaman pertama.",
	"Percaya pada proses, bersabarlah pada kemajuan.",
	"Hari ini belajar, esok menolong.",
];

/** Kalimat pendek untuk kartu sidebar. */
export const SHORT: readonly string[] = [
	"Ilmu hari ini, untuk pasien esok.",
	"Sedikit demi sedikit, lama-lama jadi bukit.",
	"Belajar hari ini, menolong esok.",
	"Pelan tapi pasti, tetap melangkah.",
	"Teliti adalah bentuk peduli.",
	"Hafalan pudar, pemahaman bertahan.",
	"Satu topik, benar-benar paham.",
	"Dokter hebat juga pernah bingung.",
	"Istirahat juga bagian dari belajar.",
	"Ragu? Tanyakan dan cek ulang.",
	"Jadilah dokter yang ingin kamu temui.",
	"Konsisten mengalahkan semangat sesaat.",
	"Rasa ingin tahu mengalahkan malas.",
	"Lebih baik dari dirimu kemarin.",
	"Dengarkan pasien, ia memberi petunjuk.",
	"Kecil tapi rutin, hasilnya besar.",
];

/** Tips farmakoterapi — prinsip umum peresepan yang aman (tanpa angka dosis). */
export const PHARMA_TIPS: readonly string[] = [
	"Tanyakan riwayat alergi obat setiap kali sebelum menulis resep — termasuk reaksi yang pernah dialami.",
	"Pastikan indikasi antibiotik jelas; pilih spektrum sesempit mungkin dengan durasi sesuai pedoman.",
	"Pada gangguan ginjal, hitung CrCl/eGFR lebih dulu — banyak obat perlu penyesuaian dosis atau interval.",
	"Pada lansia, mulai dari dosis rendah, naikkan perlahan, dan tinjau obat yang sudah tidak diperlukan.",
	"Cegah dosis ganda: cek apakah obat kombinasi (mis. obat flu) sudah mengandung parasetamol.",
	"Tulis aturan pakai lengkap: dosis, frekuensi, durasi, dan waktu minum terhadap makan.",
	"Setiap menambah obat pada pasien polifarmasi, cek interaksinya lebih dulu.",
	"Pada ibu hamil dan menyusui, pilih obat dengan data keamanan terbaik pada dosis efektif terendah.",
	"Ajarkan teknik inhaler lalu minta pasien memperagakannya — teknik keliru sering membuat asma tak terkontrol.",
	"Dosis anak dihitung per kgBB, lalu pastikan tidak melebihi dosis maksimal dewasa.",
	"Obat high-alert (insulin, antikoagulan, elektrolit pekat, opioid) layak diverifikasi ganda sebelum diberikan.",
	"Jelaskan efek samping yang sering terjadi dan tanda bahaya yang membuat pasien harus segera kembali.",
	"Pasien dengan antikoagulan: pantau tanda perdarahan dan waspadai obat lain yang berinteraksi.",
	"Setelah memulai atau menaikkan ACE-inhibitor/ARB, periksa kalium dan kreatinin.",
	"Tulis nama generik dengan jelas dan hindari singkatan yang mudah disalahartikan.",
	"Sesuaikan bentuk sediaan dengan kemampuan pasien, misalnya sirup untuk anak kecil.",
	"Kortikosteroid sistemik jangka panjang diturunkan bertahap, bukan dihentikan mendadak.",
	"Pada pengguna metformin, pantau fungsi ginjal secara berkala.",
	"OAINS berisiko bagi lambung, ginjal, dan jantung — pakai dosis efektif terendah dalam waktu sesingkat mungkin.",
	"Sebelum menyimpulkan obat tidak mempan, cek dulu kepatuhan dan cara minum pasien.",
	"Catat semua obat yang sedang dipakai pasien, termasuk jamu, suplemen, dan obat bebas.",
	"Antibiotik tidak mempercepat kesembuhan selesma akibat virus — edukasi pasien dengan sabar.",
	"Saat meresepkan opioid, cegah konstipasi dan nilai risiko depresi napas, terutama bila digabung obat sedatif.",
	"Gunakan sumber terpercaya (formularium, BNF, pedoman nasional) setiap kali ragu tentang dosis.",
];

/** Tips pemeriksaan fisik — prinsip umum keterampilan klinis. */
export const PF_TIPS: readonly string[] = [
	"Perkenalkan diri, jelaskan pemeriksaan, dan minta izin sebelum menyentuh pasien.",
	"Cuci tangan sebelum dan sesudah memeriksa pasien.",
	"Urutan baku: inspeksi, palpasi, perkusi, auskultasi — pada abdomen, auskultasi dilakukan sebelum perkusi dan palpasi.",
	"Selalu bandingkan sisi kiri dan kanan.",
	"Hangatkan tangan dan stetoskop sebelum menyentuh kulit pasien.",
	"Jaga privasi: tutup tirai, buka hanya bagian yang diperiksa, hadirkan pendamping untuk pemeriksaan sensitif.",
	"Periksa bagian yang tidak nyeri lebih dulu; bagian yang nyeri terakhir.",
	"Amati pasien sejak ia masuk ruangan — cara berjalan, napas, dan raut wajah adalah data.",
	"Tanda vital adalah pemeriksaan fisik pertama; jangan dilewatkan.",
	"Posisikan pasien dengan benar, misalnya setengah duduk 45° untuk menilai JVP.",
	"Gunakan diafragma stetoskop untuk bunyi bernada tinggi dan bel untuk bunyi bernada rendah.",
	"Perhatikan wajah pasien saat palpasi — ekspresi nyeri sering lebih jujur daripada jawaban.",
	"Catat temuan negatif yang penting, bukan hanya temuan positif.",
	"Ragu dengan temuan? Ulangi pemeriksaan dan minta pendapat senior.",
	"Refleks sulit muncul? Bandingkan kanan-kiri dan gunakan manuver penguatan (Jendrassik).",
	"Saat auskultasi paru, minta pasien bernapas lewat mulut sedikit lebih dalam dari biasa.",
	"Akhiri pemeriksaan dengan menjelaskan temuan dan rencana memakai bahasa awam.",
];

export interface QuoteOpts { label?: string; slot?: number; list?: readonly string[]; mascot?: "doctor" | "brain" | "pill" | "tomato"; icon?: string; cls?: string; tone?: "blue" | "violet" | "teal" | "pink" }
/** Kartu kutipan/tips harian yang ringkas, dengan maskot di sisi kanan. */
export function quoteCard(host: HTMLElement, o: QuoteOpts = {}): HTMLElement {
	const list = o.list ?? QUOTES;
	const text = ofDay(list, o.slot ?? 0);
	const c = host.createEl("aside", { cls: `mp-qc is-${o.tone ?? "blue"} ${o.cls ?? ""}`.trim(), attr: { "aria-label": o.label ?? "Kutipan hari ini" } });
	const t = c.createDiv("mp-qc-t");
	const lab = t.createDiv("mp-qc-lab");
	setIcon(lab.createSpan({ cls: "mp-qc-ic", attr: { "aria-hidden": "true" } }), o.icon ?? "quote");
	lab.createSpan({ text: o.label ?? "Kutipan hari ini" });
	t.createEl("p", { cls: "mp-qc-q", text: list === QUOTES ? `“${text}”` : text });
	t.createDiv({ cls: "mp-qc-by", text: `— MedPro · ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long" })}` });
	c.appendChild(art(o.mascot ?? "doctor", "mp-qc-art"));
	return c;
}
