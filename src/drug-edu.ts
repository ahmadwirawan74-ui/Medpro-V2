/**
 * MedPro 2.2 — Edukasi obat untuk pasien (dipisah dari kalkulator dosis).
 * - Waktu terbaik minum tiap obat: terhadap makan, pagi/malam, jeda dengan obat/makanan lain.
 *   Kurasi manual untuk obat oral yang sering diresepkan (rujukan: label produk/PIO BPOM, BNF 85, Lexicomp patient
 *   information, Pedoman OAT Kemenkes, pedoman malaria Kemenkes 2023); sisanya dibaca otomatis dari teks "cara pakai".
 * - Tab "Edukasi & waktu minum" per obat (bisa ditampilkan besar ke pasien) dan panduan cara pakai sediaan
 *   (inhaler, tetes mata/telinga, supositoria, insulin pen, sirup/puyer).
 */
import type { HubView } from "./hub-view";
import { NEB_ART, USE_ART } from "./illus";
import { NEB_STEPS } from "./cairan-data";
import type { Drug } from "./med-data";
import { btn, card, note, steps, type Tone } from "./kit";
import { copyText } from "./medis";

export type Meal = "sebelum" | "sesudah" | "bersama" | "kosong" | "bebas" | "-";
export interface Timing { meal: Meal; when?: string; gap?: string; note?: string; auto?: boolean }
type T = [string, string?, string?, string?];
/** Kode: S = sebelum makan, P = sesudah makan, B = bersama makan, K = perut kosong, F = boleh dengan/tanpa makan. */
const CUR: Record<string, T> = {
	paracetamol: ["F", "", "", "Jarak antardosis minimal 4–6 jam; maksimal 4 kali sehari"],
	ibuprofen: ["P", "", "", "Minum dengan segelas air"], mefenamat: ["P"], diklofenak: ["P", "", "", "Telan utuh, jangan dikunyah"], naproksen: ["P"], meloksikam: ["P"], celecoxib: ["B"], indometasin: ["P"],
	tramadol: ["F", "", "", "Dapat menimbulkan kantuk — hindari menyetir"], kodein: ["F"], morfin: ["F", "", "", "Tablet lepas lambat ditelan utuh"],
	amoksisilin: ["F"], amoksiklav: ["B", "", "", "Minum di awal makan agar perut tidak mual"], fenoksimetilpenisilin: ["K", "", "", "1 jam sebelum atau 2 jam sesudah makan"], dikloksasilin: ["K", "", "", "1 jam sebelum makan"],
	sefiksim: ["F"], sefadroksil: ["F"], sefuroksim: ["B", "", "", "Penyerapan lebih baik bersama makanan"],
	azitromisin: ["F", "", "Jeda 2 jam dari antasida"], eritromisin: ["K", "", "", "Bentuk etilsuksinat boleh bersama makan"], klaritromisin: ["F"],
	siprofloksasin: ["F", "", "Jeda 2 jam sebelum / 6 jam sesudah antasida, kalsium, zat besi, zink, susu", "Banyak minum air"],
	levofloksasin: ["F", "", "Jeda 2 jam dari antasida, kalsium, zat besi, zink"], kotrimoksazol: ["F", "", "", "Minum banyak air"],
	metronidazol: ["P", "", "", "Jangan minum alkohol selama terapi dan 2 hari sesudahnya"], tinidazol: ["B", "", "", "Hindari alkohol"],
	doksisiklin: ["P", "", "Jeda 2–3 jam dari antasida, susu, kalsium, zat besi", "Minum dengan segelas penuh air, tetap tegak 30 menit (jangan langsung berbaring)"],
	klindamisin: ["F", "", "", "Minum dengan segelas penuh air"], kloramfenikol: ["K"], nitrofurantoin: ["B"],
	isoniazid: ["K", "pagi", "Jeda 1 jam dari antasida", "Minum bersama OAT lain sekaligus pada jam yang sama"], rifampisin: ["K", "pagi", "", "Urine/air mata bisa berwarna merah-oranye — tidak berbahaya"],
	pirazinamid: ["K", "pagi"], etambutol: ["K", "pagi", "", "Lapor bila penglihatan kabur/buta warna"],
	asiklovir: ["F", "", "", "Minum banyak air"], valasiklovir: ["F"], oseltamivir: ["B", "", "", "Bersama makan mengurangi mual"], flukonazol: ["F"], terbinafin: ["F"],
	griseofulvin: ["B", "", "", "Bersama makanan berlemak (susu) agar terserap"], itrakonazol: ["P", "", "Jeda 2 jam dari antasida; hindari PPI bila memungkinkan"],
	nistatin: ["P", "", "", "Kumur & tahan di mulut sebelum ditelan, sesudah makan"], albendazol: ["B", "", "", "Untuk cacing usus boleh kapan saja; dikunyah"], pirantel: ["F"], mebendazol: ["F", "", "", "Dikunyah"],
	ivermektin: ["K", "", "", "Dengan segelas air"], praziquantel: ["B", "", "", "Telan utuh, jangan dikunyah (pahit)"],
	artemeter: ["B", "", "", "Artemeter-lumefantrin bersama makanan berlemak atau susu"], dhp: ["K", "", "Tidak makan 3 jam sebelum & sesudah minum", "DHA-piperakuin: minum dengan air putih"],
	primakuin: ["B", "", "", "Bersama makan mengurangi nyeri perut; hentikan & lapor bila urine gelap"], kina: ["P"], pirimetamin: ["B"], dec: ["P"], dapson: ["F"], klofazimin: ["B"], spiramisin: ["S"],
	tld: ["F", "", "Jeda 2 jam dari antasida/suplemen besi-kalsium (dolutegravir)", "Minum di jam yang sama setiap hari"], nevirapin: ["F"], tenofovir: ["F", "", "", "Jam yang sama setiap hari"], entekavir: ["K", "", "2 jam sebelum atau 2 jam sesudah makan"], sofdak: ["F"],
	salbutamol: ["F"], ambroksol: ["P"], nac: ["F"], setirizin: ["F", "malam bila mengantuk"], loratadin: ["F"], ctm: ["F", "malam", "", "Menyebabkan kantuk — hindari menyetir"], difenhidramin: ["F", "malam", "", "Menyebabkan kantuk"], hidroksizin: ["F", "malam", "", "Mengantuk"],
	prometazin: ["F", "malam", "", "Mengantuk"], montelukast: ["F", "malam"], aminofilin: ["P"], terbutalin: ["F"], dekstrometorfan: ["F"], guaifenesin: ["F", "", "", "Minum banyak air"], pseudoefedrin: ["F", "pagi/siang", "", "Hindari malam hari (sulit tidur)"],
	deksametason: ["P", "pagi"], prednison: ["P", "pagi", "", "Jangan berhenti mendadak bila dipakai > 2 minggu"], metilprednisolon: ["P", "pagi", "", "Jangan berhenti mendadak bila dipakai > 2 minggu"],
	ondansetron: ["F", "", "", "Untuk mual karena kemoterapi: 30 menit sebelum terapi"], domperidon: ["S", "", "", "15–30 menit sebelum makan"], metoklopramid: ["S", "", "", "30 menit sebelum makan"],
	omeprazol: ["S", "pagi", "", "30–60 menit sebelum sarapan; telan utuh"], lansoprazol: ["S", "pagi", "", "30–60 menit sebelum sarapan"], pantoprazol: ["S", "pagi", "", "30–60 menit sebelum sarapan; telan utuh"],
	famotidin: ["F", "malam"], antasida: ["P", "", "Jeda 2 jam dari obat lain", "1–3 jam sesudah makan dan sebelum tidur; tablet dikunyah"], sukralfat: ["S", "", "Jeda 2 jam dari obat lain", "1 jam sebelum makan dan sebelum tidur"],
	loperamid: ["F", "", "", "Diminum sesudah BAB cair; jangan untuk diare berdarah/demam tinggi"], zinc: ["F", "", "", "Larutkan dalam sedikit air/ASI; teruskan 10 hari"], oralit: ["F", "", "", "Sedikit-sedikit tapi sering; buang larutan sisa setelah 24 jam"],
	laktulosa: ["F"], bisakodil: ["F", "malam", "Jeda 1 jam dari susu & antasida", "Telan utuh, jangan dikunyah"], hiosin: ["F"], mebeverin: ["S", "", "", "20 menit sebelum makan"], psilium: ["F", "", "Jeda 2 jam dari obat lain", "Dengan segelas penuh air"],
	amlodipin: ["F", "", "", "Jam yang sama setiap hari"], nifedipin: ["F", "", "", "Tablet lepas lambat ditelan utuh"], kaptopril: ["S", "", "", "1 jam sebelum makan"], ramipril: ["F"], lisinopril: ["F"], kandesartan: ["F"], losartan: ["F"], valsartan: ["F"],
	bisoprolol: ["F", "pagi", "", "Jangan berhenti mendadak"], propranolol: ["B", "", "", "Konsisten setiap hari; jangan berhenti mendadak"], karvedilol: ["B", "", "", "Bersama makan mengurangi pusing saat berdiri"], labetalol: ["B"],
	diltiazem: ["F"], verapamil: ["B"], hidralazin: ["B"], metildopa: ["F"],
	furosemid: ["F", "pagi", "", "Hindari sore/malam agar tidak sering BAK malam"], hct: ["F", "pagi"], spironolakton: ["B", "pagi"], isdn: ["F", "", "", "Tablet sublingual: taruh di bawah lidah saat nyeri dada"], ismn: ["F", "pagi"],
	aspirin: ["P", "", "", "Telan utuh (salut enterik)"], klopidogrel: ["F"], warfarin: ["F", "malam (jam yang sama)", "", "Jumlah sayuran hijau (vitamin K) dijaga konstan; periksa INR rutin"],
	apixaban: ["F"], rivaroxaban: ["B", "", "", "Dosis 15/20 mg wajib bersama makan"], atorvastatin: ["F"], rosuvastatin: ["F"], simvastatin: ["F", "malam"], digoksin: ["F", "", "", "Jam yang sama; hitung nadi sebelum minum bila diajarkan"], amiodaron: ["B"],
	metformin: ["B", "", "", "Bersama atau segera sesudah makan untuk mengurangi mual"], glibenklamid: ["S", "pagi", "", "15–30 menit sebelum sarapan; jangan lewatkan makan (risiko hipoglikemia)"],
	glimepirid: ["B", "pagi", "", "Sebelum atau bersama sarapan; jangan lewatkan makan"], gliklazid: ["B", "pagi"], pioglitazon: ["F"], sitagliptin: ["F"], empagliflozin: ["F", "pagi", "", "Minum cukup air; jaga kebersihan area kelamin"], dapagliflozin: ["F", "pagi"],
	levotiroksin: ["K", "pagi", "Jeda 4 jam dari kalsium, zat besi, antasida", "30–60 menit sebelum sarapan dengan air putih"], ptu: ["F"], metimazol: ["F"],
	allopurinol: ["P", "", "", "Minum banyak air"], kolkisin: ["F"], alendronat: ["K", "pagi", "Tunggu 30 menit sebelum makan, minum, atau obat lain", "Segelas penuh air putih, tetap tegak 30 menit"],
	sulfasferosus: ["K", "", "Jeda 2 jam dari teh, kopi, susu, antasida, kalsium", "Bila mual boleh sesudah makan; jus jeruk membantu penyerapan; BAB hitam normal"], asamfolat: ["F"], vitb12: ["F"], tiamin: ["F"], piridoksin: ["F"], bkompleks: ["P"], vitc: ["F"], mekobalamin: ["F"],
	kalsium: ["B", "", "Jeda 2 jam dari zat besi, levotiroksin, kuinolon, tetrasiklin"], vitd: ["B", "", "", "Bersama makanan berlemak"], vitamina: ["B"], kcl: ["P", "", "", "Dengan segelas air; telan utuh"],
	diazepam: ["F"], lorazepam: ["F"], alprazolam: ["F"], fenitoin: ["F", "", "Jeda 2 jam dari antasida", "Jam yang sama setiap hari; jangan berhenti mendadak"], valproat: ["P", "", "", "Jangan berhenti mendadak"], karbamazepin: ["B", "", "", "Jangan berhenti mendadak"],
	fenobarbital: ["F", "malam"], levetirasetam: ["F"], gabapentin: ["F"], pregabalin: ["F"], amitriptilin: ["F", "malam", "", "1–2 jam sebelum tidur"], fluoksetin: ["F", "pagi"], sertralin: ["F", "pagi"], escitalopram: ["F", "pagi"], mirtazapin: ["F", "malam"],
	haloperidol: ["F"], olanzapin: ["F", "malam"], kuetiapin: ["F", "malam"], risperidon: ["F"], klorpromazin: ["F", "malam"], litium: ["P", "", "", "Minum cukup air & garam secara konsisten; cek kadar rutin"],
	levodopa: ["S", "", "Jauhkan dari makanan tinggi protein", "30 menit sebelum makan"], triheksifenidil: ["B"], betahistin: ["P"], sumatriptan: ["F", "saat serangan"], flunarizin: ["F", "malam"], dimenhidrinat: ["F", "", "", "30–60 menit sebelum perjalanan"], donepezil: ["F", "malam"],
	tamsulosin: ["P", "", "", "30 menit sesudah makan yang sama setiap hari; telan utuh"], finasterid: ["F"], sildenafil: ["K", "", "", "± 1 jam sebelum aktivitas seksual; jangan bersama nitrat (ISDN/GTN)"],
	misoprostol: ["P", "", "", "Sesudah makan dan sebelum tidur"], hidroksiklorokuin: ["B"], metotreksat: ["F", "1× seminggu (hari yang sama)", "", "Asam folat di hari lain sesuai resep"], sulfasalazin: ["P"],
	pentoksifilin: ["P"], cilostazol: ["S", "", "", "30 menit sebelum atau 2 jam sesudah makan"], diosmin: ["B"], medroksiprogesteron: ["F"], noretisteron: ["F"], kok: ["F", "jam yang sama setiap hari"], levonorgestrel: ["F", "segera, ≤ 72 jam"], tamoksifen: ["F"], progesteron: ["F", "malam"],
};
const MEAL_OF: Record<string, Meal> = { S: "sebelum", P: "sesudah", B: "bersama", K: "kosong", F: "bebas" };
const ORAL = new Set(["tab", "kap", "syr", "drop"]);

export function timingOf(d: Drug): Timing {
	const c = CUR[d.id];
	if (c) return { meal: MEAL_OF[c[0]], when: c[1] || undefined, gap: c[2] || undefined, note: c[3] || undefined };
	const oral = d.preps.some((p) => ORAL.has(p.form));
	if (!oral) return { meal: "-", auto: true };
	const h = (d.how || "").toLowerCase();
	const meal: Meal = /perut kosong|1 jam sebelum makan|2 jam sesudah makan/.test(h) ? "kosong" : /boleh sebelum atau sesudah|dengan atau tanpa makan|tanpa memperhatikan makan|bersama atau tanpa/.test(h) ? "bebas"
		: /bersama makan|saat makan/.test(h) ? "bersama" : /sebelum makan/.test(h) ? "sebelum" : /sesudah makan|setelah makan/.test(h) ? "sesudah" : "bebas";
	const when = /pagi hari|di pagi|setiap pagi/.test(h) ? "pagi" : /malam|sebelum tidur/.test(h) ? "malam" : undefined;
	const g = /(jeda|pisahkan|jarak)[^.]*\./.exec(d.how || "");
	return { meal, when, gap: g ? g[0] : undefined, auto: true };
}
const MEAL_TXT: Record<Meal, [string, string, string]> = {
	sebelum: ["🍽️⬅️", "Sebelum makan", "30–60 menit sebelum makan"], sesudah: ["🍽️✔️", "Sesudah makan", "segera atau ≤ 30 menit sesudah makan"], bersama: ["🍽️", "Bersama makan", "di tengah atau akhir makan"],
	kosong: ["⭕", "Perut kosong", "1 jam sebelum atau 2 jam sesudah makan"], bebas: ["🔁", "Boleh sebelum/sesudah makan", "yang penting jam yang sama setiap hari"], "-": ["💉", "Bukan obat minum", "ikuti cara pakai sediaannya"],
};

// ------------------------------------------------------------------ tab per obat
export function drugEduTab(hub: HubView, el: HTMLElement, d: Drug, big: boolean, toggle: () => void) {
	const t = timingOf(d);
	const r = el.createDiv("mp-k-row"); r.style.setProperty("--c", "#2563eb");
	btn(r, big ? "Tampilan biasa" : "Tampilkan besar ke pasien", big ? "minimize" : "maximize", toggle, "primary");
	btn(r, "Salin edukasi", "copy", () => copyText(eduText(d)), "soft");
	btn(r, "Kirim WhatsApp", "message-circle", () => window.open(`https://wa.me/?text=${encodeURIComponent(eduText(d))}`), "soft");
	btn(r, "Kartu minum obat bergambar", "image", () => hub.navigate("mleaflet"), "ghost");
	const w = el.createDiv("mp-de" + (big ? " is-big" : ""));
	const g = w.createDiv("mp-de-time");
	const [ic, lab, sub] = MEAL_TXT[t.meal];
	const tile = (icon: string, k: string, v: string, s = "", tone = "") => { const x = g.createDiv("mp-de-tile " + tone); x.createDiv({ cls: "mp-de-ic", text: icon }); x.createDiv({ cls: "mp-de-k", text: k }); x.createDiv({ cls: "mp-de-v", text: v }); if (s) x.createDiv({ cls: "mp-de-s", text: s }); };
	tile(ic, "Kapan diminum", lab, sub, "is-blue");
	tile(t.when?.startsWith("malam") ? "🌙" : t.when?.startsWith("pagi") ? "☀️" : "🕒", "Waktu dalam sehari", t.when ? t.when[0].toUpperCase() + t.when.slice(1) : "Sesuai jadwal resep", "\"3× sehari\" = tiap 8 jam", "is-amber");
	tile("⏳", "Jeda dengan obat/makanan lain", t.gap ?? "Tidak ada jeda khusus", "", t.gap ? "is-red" : "is-green");
	if (t.note) w.createDiv({ cls: "mp-de-note", text: "💡 " + t.note });
	if (t.auto && t.meal !== "-") w.createDiv({ cls: "mp-k-muted mp-de-src", text: "Waktu minum dibaca otomatis dari teks cara pakai — pastikan sesuai label sediaan." });
	const sec = (title: string, items: string[], tone: Tone = "") => { if (!items.length) return; const c = card(w, { title, icon: "", tone }); steps(c, items.map((x) => ({ t: x }))); };
	sec("🧭 Cara pakai", [d.how].filter(Boolean));
	sec("⚙️ Cara kerja singkat", [d.mech ? d.mech : `Golongan ${d.cls}.`]);
	sec("🗣️ Pesan untuk pasien", d.edu?.length ? d.edu : autoEdu(d));
	sec("😕 Efek samping yang mungkin dirasakan", d.se.slice(0, 5));
	sec("⛔ Jangan dipakai bila", d.ci.slice(0, 5), "red");
	sec("🚑 Segera kembali ke dokter bila", danger(d), "amber");
	note(w, "Informasi edukasi umum — sesuaikan dengan kondisi pasien, label sediaan, dan instruksi dokter/apoteker.", "slate");
}
function autoEdu(d: Drug): string[] {
	const out: string[] = [];
	if (/antibiotik|antiinfeksi/.test(d.cat)) out.push("Minum tepat waktu dan habiskan sesuai lama yang ditulis dokter, walau sudah merasa sehat.");
	out.push(...d.warn.slice(0, 3));
	if (d.tags.some((x) => /kantuk|sedasi/.test(x)) || /kantuk|sedasi/i.test(d.se.join(" "))) out.push("Dapat menyebabkan kantuk — hindari menyetir atau mengoperasikan mesin.");
	return out.length ? out : ["Minum sesuai dosis dan jadwal yang ditulis dokter."];
}
function danger(d: Drug): string[] {
	const out = ["Sesak napas, bengkak wajah/bibir, atau ruam luas (reaksi alergi)."];
	const se = d.se.join(" ").toLowerCase();
	if (/perdarahan|melena|bab hitam/.test(se)) out.push("Perdarahan tidak biasa, BAB hitam, atau muntah darah.");
	if (/hepat|kuning|ikterik/.test(se)) out.push("Mata/kulit kuning, urine seperti teh.");
	if (/hipoglik/.test(se)) out.push("Gemetar, keringat dingin, lemas, bingung (gula darah rendah) — segera makan/minum manis.");
	if (/sjs|stevens|toksik epidermal|melepuh/.test(se)) out.push("Kulit melepuh atau sariawan luas.");
	return out;
}
export function eduText(d: Drug): string {
	const t = timingOf(d); const [, lab, sub] = MEAL_TXT[t.meal];
	return [`${d.name}`, `Kapan diminum: ${lab} (${sub})`, t.when ? `Waktu: ${t.when}` : "", t.gap ? `Jeda: ${t.gap}` : "", t.note ? `Catatan: ${t.note}` : "", `Cara pakai: ${d.how}`,
		`Pesan: ${(d.edu?.length ? d.edu : autoEdu(d)).join(" ")}`, `Kembali ke dokter bila: ${danger(d).join(" ")}`].filter(Boolean).join("\n");
}

// ------------------------------------------------------------------ panduan cara pakai sediaan (dipindah dari kalkulator dosis)
export const EDU_GUIDES: { id: string; t: string; ic: string; steps: string[]; tip?: string }[] = [
	{ id: "waktu", t: "Waktu minum obat", ic: "🕒", steps: ["\"3 kali sehari\" = tiap 8 jam (mis. 06.00, 14.00, 22.00), bukan hanya saat makan", "Sebelum makan (a.c.): 30–60 menit sebelum makan, perut kosong", "Sesudah makan (p.c.): segera atau sampai 30 menit setelah makan", "Bersama makan (d.c.): di tengah atau di akhir makan", "Malam (h.s.): menjelang tidur", "Bila perlu (p.r.n.): hanya saat keluhan muncul, perhatikan jarak minimal antardosis"], tip: "Pakai alarm HP atau kotak obat mingguan agar tidak lupa." },
	{ id: "ab", t: "Antibiotik", ic: "💊", steps: ["Minum tepat waktu dan habiskan sesuai lama yang ditulis dokter, walau sudah merasa sehat", "Jangan menyimpan sisa antibiotik atau memberikannya ke orang lain", "Sirup kering: tambah air matang sampai garis tanda, kocok; simpan sesuai label (umumnya ≤ 7 hari, sebagian di kulkas)", "Kembali bila ruam, gatal, bengkak bibir/kelopak mata, sesak, atau diare berat"] },
	{ id: "simpan", t: "Penyimpanan obat", ic: "🏠", steps: ["Simpan di tempat sejuk & kering, terhindar dari sinar matahari langsung, jauh dari jangkauan anak", "Jangan di kamar mandi atau dalam mobil yang panas", "Insulin & vaksin belum dipakai: kulkas 2–8 °C (bukan freezer); insulin yang sedang dipakai suhu ruang ≤ 4 minggu", "Tetes mata: buang 4 minggu setelah dibuka", "Simpan dalam kemasan asli beserta etiketnya"] },
	{ id: "es", t: "Efek samping & kapan kembali", ic: "⚠️", steps: ["Ringan & sering: mual, mengantuk, pusing — biasanya berkurang setelah beberapa hari", "Segera ke fasilitas kesehatan bila: sesak, bengkak wajah/bibir, ruam luas atau kulit melepuh, kuning, BAB hitam, perdarahan, pingsan", "Bawa semua obat yang sedang diminum saat kontrol", "Beri tahu dokter bila hamil, menyusui, atau memakai obat/jamu lain"] },
	{ id: "mdi", t: "Inhaler semprot (MDI)", ic: "🫁", steps: ["Buka tutup, kocok inhaler 4–5 kali", "Duduk/berdiri tegak, buang napas pelan sampai habis (jauh dari inhaler)", "Tempelkan mulut rapat di corong", "Mulai tarik napas pelan dan dalam, tekan inhaler 1 kali di awal tarikan", "Terus tarik napas sampai penuh, tahan 5–10 detik", "Tunggu 30–60 detik sebelum semprotan berikutnya", "Kortikosteroid hirup: berkumur & buang airnya setelah pakai"] },
	{ id: "spacer", t: "Inhaler dengan spacer", ic: "🧪", steps: ["Kocok inhaler, pasang ke spacer", "Anak kecil: pakai masker yang menutup hidung & mulut rapat", "Tekan inhaler 1 kali ke dalam spacer", "Tarik-buang napas biasa 5–6 kali (atau 1 tarikan dalam + tahan 10 detik)", "Ulangi untuk setiap semprotan", "Cuci spacer seminggu sekali dengan sabun, keringkan tanpa dilap"] },
	{ id: "dpi", t: "Inhaler serbuk (DPI: Turbuhaler/Diskus)", ic: "🌀", steps: ["Jangan dikocok; siapkan dosis (putar pegangan bolak-balik sampai klik / geser tuas)", "Buang napas jauh dari inhaler (jangan meniup ke dalamnya)", "Tempelkan bibir rapat, tarik napas CEPAT dan KUAT dalam-dalam", "Tahan napas 5–10 detik", "Tutup kembali, berkumur bila mengandung steroid"] },
	{ id: "matatetes", t: "Tetes mata", ic: "👁️", steps: ["Cuci tangan; jangan menyentuhkan ujung botol ke mata atau bulu mata", "Tengadahkan kepala, tarik kelopak bawah membentuk kantong", "Teteskan 1 tetes ke kantong kelopak bawah", "Pejamkan mata 1–2 menit dan tekan sudut mata dekat hidung", "Jarak antar obat tetes mata berbeda minimal 5 menit; salep dipakai paling akhir"] },
	{ id: "matasalep", t: "Salep mata", ic: "🧴", steps: ["Cuci tangan, tarik kelopak bawah", "Oleskan salep ± 1 cm memanjang di kantong kelopak bawah tanpa menyentuh mata", "Pejamkan dan gerakkan bola mata pelan", "Penglihatan kabur sementara — sebaiknya dipakai sebelum tidur"] },
	{ id: "telinga", t: "Tetes telinga", ic: "👂", steps: ["Hangatkan botol di genggaman tangan beberapa menit (tetes dingin memicu pusing)", "Berbaring miring, telinga sakit menghadap ke atas", "Dewasa: tarik daun telinga ke atas-belakang; anak < 3 th: ke bawah-belakang", "Teteskan sesuai jumlah, tekan tragus beberapa kali", "Tetap berbaring 3–5 menit"] },
	{ id: "hidung", t: "Semprot hidung", ic: "👃", steps: ["Buang ingus, kocok botol", "Tundukkan kepala sedikit", "Masukkan ujung semprot ke lubang hidung, arahkan ke luar (menjauhi sekat hidung)", "Semprot sambil menarik napas pelan lewat hidung; tutup lubang lain", "Dekongestan (oksimetazolin): maksimal 3–5 hari"] },
	{ id: "supp", t: "Supositoria (obat lewat anus)", ic: "🔻", steps: ["Cuci tangan, buka bungkus; bila lembek dinginkan dulu di kulkas", "Berbaring miring, kaki atas ditekuk ke dada", "Masukkan ujung runcing lebih dulu sedalam ± 2 cm (anak 1 cm) melewati otot anus", "Rapatkan bokong dan tetap berbaring 15 menit", "Bila keluar dalam 15 menit, boleh dimasukkan ulang"] },
	{ id: "insulin", t: "Insulin pen", ic: "💉", steps: ["Pasang jarum baru, putar 2 unit dan semprotkan ke atas (uji aliran)", "Putar dosis sesuai resep", "Suntik tegak lurus di perut (≥ 5 cm dari pusar), paha, atau lengan atas; cubit kulit bila kurus", "Tekan penuh, tahan 10 detik sebelum jarum dicabut", "Rotasi lokasi suntikan; buang jarum di wadah keras tertutup", "Kenali hipoglikemia (gemetar, keringat dingin, lapar, bingung): segera minum/makan manis"] },
	{ id: "sirup", t: "Menakar sirup & puyer", ic: "🥄", steps: ["Pakai sendok takar/spuit dari apotek, bukan sendok makan rumah", "1 sendok takar = 5 mL; ½ sendok = 2,5 mL", "Suspensi (cairan keruh): kocok dahulu", "Puyer: larutkan 1 bungkus dalam sedikit air/ASI di sendok, berikan segera", "Bayi: teteskan pelan di pipi bagian dalam, bukan di tenggorokan"] },
];
const G = { id: "mdi", big: false, step: 0 };
/** Panduan cara pakai — tiap sediaan bergambar, mode langkah demi langkah atau semua langkah. */
export function renderUseGuides(hub: HubView, el: HTMLElement) {
	const NEB = { id: "nebu", t: "Nebulizer", ic: "🌬️", steps: NEB_STEPS.map((x) => `${x.t}: ${x.d}`), tip: "Serangan ringan–sedang: inhaler + spacer sama efektifnya. Tetap sesak setelah 3× nebulisasi dalam 1 jam → IGD." };
	const list = [...EDU_GUIDES.filter((g) => USE_ART[g.id]), NEB, ...EDU_GUIDES.filter((g) => !USE_ART[g.id])];
	const grid = el.createDiv("mp-ug-grid");
	for (const e of list) {
		const b = grid.createEl("button", { cls: "mp-ug-tile" + (G.id === e.id ? " is-on" : "") });
		const art = USE_ART[e.id] ?? (e.id === "nebu" ? NEB_ART.breathe : "");
		if (art) { const a = b.createDiv("mp-ug-thumb"); a.innerHTML = art; } else b.createDiv({ cls: "mp-ug-emo", text: e.ic });   // SVG statis buatan sendiri
		b.createDiv({ cls: "mp-ug-t", text: e.t });
		b.onclick = () => { G.id = e.id; G.step = 0; hub.renderPage(); };
	}
	const e = list.find((x) => x.id === G.id) ?? list[0];
	const rr = el.createDiv("mp-k-row"); rr.style.setProperty("--c", "#2563eb");
	btn(rr, G.big ? "Langkah demi langkah" : "Lihat semua langkah", G.big ? "list-ordered" : "list", () => { G.big = !G.big; hub.renderPage(); }, "soft");
	const txt = `${e.t}\n${e.steps.map((x, i) => `${i + 1}. ${x}`).join("\n")}${e.tip ? "\n" + e.tip : ""}`;
	btn(rr, "Salin teks", "copy", () => copyText(txt), "soft");
	btn(rr, "Kirim WhatsApp", "message-circle", () => window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`), "primary");
	const c = el.createDiv("mp-ug-card");
	c.createDiv({ cls: "mp-ug-h", text: `${e.ic} ${e.t}` });
	const art = (i: number) => e.id === "nebu" ? NEB_ART[NEB_STEPS[i]?.art ?? "prep"] : USE_ART[e.id];
	if (G.big) {
		const a = art(0); if (a && e.id !== "nebu") { const x = c.createDiv("mp-ug-art"); x.innerHTML = a; }
		const ol = c.createDiv("mp-ug-all");
		e.steps.forEach((t, i) => { const r = ol.createDiv("mp-ug-row"); if (e.id === "nebu") { const x = r.createDiv("mp-ug-mini"); x.innerHTML = art(i); } r.createDiv({ cls: "mp-ug-n", text: String(i + 1) }); r.createDiv({ cls: "mp-ug-s", text: t }); });
	} else {
		const i = Math.min(G.step, e.steps.length - 1);
		const dots = c.createDiv("mp-ug-dots"); e.steps.forEach((_, k) => { const d = dots.createEl("button", { cls: "mp-ug-dot" + (k === i ? " is-on" : k < i ? " is-done" : ""), attr: { "aria-label": `Langkah ${k + 1}` } }); d.onclick = () => { G.step = k; hub.renderPage(); }; });
		const a = art(i); if (a) { const x = c.createDiv("mp-ug-art"); x.innerHTML = a; }
		c.createDiv({ cls: "mp-ug-k", text: `Langkah ${i + 1} dari ${e.steps.length}` });
		c.createDiv({ cls: "mp-ug-big", text: e.steps[i] });
		const nav = c.createDiv("mp-ug-nav");
		const pv = nav.createEl("button", { cls: "mp-ug-b", text: "← Sebelumnya" }); pv.disabled = i === 0; pv.onclick = () => { G.step = i - 1; hub.renderPage(); };
		const nx = nav.createEl("button", { cls: "mp-ug-b is-main", text: i === e.steps.length - 1 ? "Selesai ✓ — ulangi" : "Berikutnya →" }); nx.onclick = () => { G.step = i === e.steps.length - 1 ? 0 : i + 1; hub.renderPage(); };
	}
	if (e.tip) note(c, e.tip, "blue", "lightbulb");
}
