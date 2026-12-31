/**
 * MedPro 1.3 — Leaflet edukasi bergambar siap cetak (bahasa sederhana) dan kartu minum obat bergambar
 * (matahari/bulan, jumlah tablet digambar) untuk pasien yang tidak bisa membaca. Semua gambar vektor buatan sendiri.
 */
import { Notice } from "obsidian";
import { dsBuang } from "./ui/ds";
import type { HubView } from "./hub-view";
import { cppt } from "./med-cppt";
import { newPdf, savePdf } from "./med-pdf";
import { ambilTab } from "./f9/galeri";
import { studioLeaflet } from "./f9/leaflet";
import { btn, card, esc, iconBtn, note, pageHead, select, store, svgToPng, tabs, text, uid } from "./kit";

// ------------------------------------------------------------------ ikon vektor
type Ic = (x: number, y: number, s: number, c?: string) => string;
const g = (x: number, y: number, s: number, inner: string) => `<g transform="translate(${x} ${y}) scale(${s / 100})">${inner}</g>`;
export const IC: Record<string, Ic> = {
	sun: (x, y, s, c = "#f59e0b") => g(x, y, s, `<circle cx="50" cy="50" r="22" fill="${c}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="47" y="6" width="6" height="16" rx="3" fill="${c}" transform="rotate(${i * 45} 50 50)"/>`).join("")}`),
	sunset: (x, y, s) => g(x, y, s, `<path d="M18 62 A32 32 0 0 1 82 62 Z" fill="#fb923c"/><rect x="6" y="62" width="88" height="6" rx="3" fill="#0ea5e9"/>${[-60, -30, 0, 30, 60].map((a) => `<rect x="47" y="12" width="6" height="14" rx="3" fill="#fb923c" transform="rotate(${a} 50 62)"/>`).join("")}`),
	noon: (x, y, s) => g(x, y, s, `<circle cx="50" cy="44" r="24" fill="#facc15"/><rect x="10" y="80" width="80" height="6" rx="3" fill="#16a34a"/>`),
	moon: (x, y, s) => g(x, y, s, `<path d="M62 14 A38 38 0 1 0 86 70 A30 30 0 1 1 62 14 Z" fill="#6366f1"/><circle cx="78" cy="22" r="3" fill="#a5b4fc"/><circle cx="88" cy="40" r="2" fill="#a5b4fc"/>`),
	pill: (x, y, s, c = "#ef4444") => g(x, y, s, `<rect x="10" y="34" width="80" height="32" rx="16" fill="#fff" stroke="#334155" stroke-width="4"/><path d="M50 34 H74 A16 16 0 0 1 74 66 H50 Z" fill="${c}"/>`),
	tablet: (x, y, s, c = "#e2e8f0") => g(x, y, s, `<circle cx="50" cy="50" r="34" fill="${c}" stroke="#334155" stroke-width="4"/><line x1="22" y1="50" x2="78" y2="50" stroke="#334155" stroke-width="4"/>`),
	half: (x, y, s) => g(x, y, s, `<path d="M16 50 A34 34 0 0 1 84 50 Z" fill="#e2e8f0" stroke="#334155" stroke-width="4"/>`),
	plate: (x, y, s) => g(x, y, s, `<circle cx="50" cy="50" r="40" fill="#fff" stroke="#94a3b8" stroke-width="4"/><path d="M50 50 L50 12 A38 38 0 0 1 86 56 Z" fill="#86efac"/><path d="M50 50 L86 56 A38 38 0 0 1 30 84 Z" fill="#fde68a"/><path d="M50 50 L30 84 A38 38 0 0 1 16 34 Z" fill="#fca5a5"/><path d="M50 50 L16 34 A38 38 0 0 1 50 12 Z" fill="#fdba74"/>`),
	before: (x, y, s) => g(x, y, s, `${IC.plate(0, 10, 70)}<path d="M80 30 l14 0 m-6 -6 l6 6 -6 6" stroke="#0f172a" stroke-width="5" fill="none"/><text x="74" y="80" font-size="22" font-weight="700" fill="#0f172a">sblm</text>`),
	after: (x, y, s) => g(x, y, s, `<circle cx="36" cy="50" r="28" fill="#fff" stroke="#94a3b8" stroke-width="4"/><path d="M20 46 q16 12 32 0" stroke="#94a3b8" stroke-width="4" fill="none"/><path d="M72 30 l14 0 m-6 -6 l6 6 -6 6" stroke="#0f172a" stroke-width="5" fill="none" transform="rotate(180 79 30)"/><text x="66" y="80" font-size="22" font-weight="700" fill="#0f172a">ssdh</text>`),
	person: (x, y, s, c = "#0ea5e9") => g(x, y, s, `<circle cx="50" cy="20" r="13" fill="${c}"/><path d="M32 40 h36 l-4 34 h-8 l-2 22 h-8 l-2 -22 h-8 Z" fill="${c}"/>`),
	walk: (x, y, s, c = "#16a34a") => g(x, y, s, `<circle cx="56" cy="14" r="11" fill="${c}"/><path d="M50 30 l-12 26 l10 4 l6 -14 l4 20 l-14 26 l10 4 l16 -30 l-4 -16 l12 12 l8 -6 l-20 -22 Z" fill="${c}"/>`),
	salt: (x, y, s) => g(x, y, s, `<rect x="30" y="34" width="40" height="54" rx="8" fill="#e2e8f0" stroke="#334155" stroke-width="4"/><path d="M34 34 Q50 10 66 34 Z" fill="#94a3b8"/><circle cx="44" cy="24" r="2" fill="#334155"/><circle cx="56" cy="24" r="2" fill="#334155"/>${IC.no(0, 0, 100)}`),
	no: (x, y, s) => g(x, y, s, `<circle cx="50" cy="50" r="44" fill="none" stroke="#dc2626" stroke-width="8"/><line x1="20" y1="80" x2="80" y2="20" stroke="#dc2626" stroke-width="8"/>`),
	cig: (x, y, s) => g(x, y, s, `<rect x="14" y="44" width="62" height="12" fill="#f8fafc" stroke="#334155" stroke-width="3"/><rect x="76" y="44" width="12" height="12" fill="#f97316"/><path d="M84 38 q6 -10 0 -18" stroke="#94a3b8" stroke-width="3" fill="none"/>${IC.no(0, 0, 100)}`),
	drop: (x, y, s, c = "#0ea5e9") => g(x, y, s, `<path d="M50 8 C50 8 18 48 18 64 A32 32 0 0 0 82 64 C82 48 50 8 50 8 Z" fill="${c}"/><path d="M36 64 a14 14 0 0 0 14 14" stroke="#fff" stroke-width="5" fill="none"/>`),
	heart: (x, y, s, c = "#e11d48") => g(x, y, s, `<path d="M50 86 L14 50 A20 20 0 0 1 50 22 A20 20 0 0 1 86 50 Z" fill="${c}"/>`),
	mosq: (x, y, s) => g(x, y, s, `<ellipse cx="50" cy="56" rx="8" ry="22" fill="#334155"/><circle cx="50" cy="30" r="8" fill="#334155"/><line x1="50" y1="24" x2="50" y2="6" stroke="#334155" stroke-width="3"/><ellipse cx="30" cy="44" rx="18" ry="8" fill="#cbd5e1" opacity=".8"/><ellipse cx="70" cy="44" rx="18" ry="8" fill="#cbd5e1" opacity=".8"/>${[0, 1, 2].map((i) => `<line x1="44" y1="${52 + i * 8}" x2="22" y2="${62 + i * 12}" stroke="#334155" stroke-width="2"/><line x1="56" y1="${52 + i * 8}" x2="78" y2="${62 + i * 12}" stroke="#334155" stroke-width="2"/>`).join("")}`),
	drum: (x, y, s) => g(x, y, s, `<rect x="22" y="28" width="56" height="62" rx="6" fill="#38bdf8"/><ellipse cx="50" cy="28" rx="28" ry="8" fill="#0369a1"/><rect x="18" y="16" width="64" height="10" rx="4" fill="#475569"/>`),
	hand: (x, y, s) => g(x, y, s, `<path d="M30 90 V44 a6 6 0 0 1 12 0 V30 a6 6 0 0 1 12 0 V28 a6 6 0 0 1 12 0 V36 a6 6 0 0 1 12 0 V68 q0 22 -24 22 Z" fill="#fcd34d" stroke="#92400e" stroke-width="3"/>${[20, 40, 70].map((cx, i) => `<circle cx="${cx}" cy="${20 + i * 6}" r="${6 - i}" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>`).join("")}`),
	baby: (x, y, s) => g(x, y, s, `<circle cx="36" cy="30" r="16" fill="#f9a8d4"/><path d="M16 56 Q36 40 58 56 L60 90 H14 Z" fill="#f472b6"/><circle cx="68" cy="58" r="12" fill="#fde68a"/><ellipse cx="74" cy="78" rx="16" ry="10" fill="#fef3c7"/>`),
	cough: (x, y, s) => g(x, y, s, `<circle cx="40" cy="44" r="26" fill="#fcd34d"/><rect x="26" y="50" width="30" height="16" rx="4" fill="#e0f2fe" stroke="#0284c7" stroke-width="3"/><circle cx="78" cy="40" r="4" fill="#94a3b8"/><circle cx="88" cy="52" r="3" fill="#94a3b8"/>`),
	doctor: (x, y, s) => g(x, y, s, `<circle cx="50" cy="22" r="14" fill="#fcd34d"/><path d="M26 44 h48 l6 50 h-60 Z" fill="#f8fafc" stroke="#0f766e" stroke-width="3"/><path d="M40 50 q0 18 10 18 q10 0 10 -18" stroke="#0f766e" stroke-width="3" fill="none"/><rect x="45" y="58" width="10" height="4" fill="#dc2626"/><rect x="48" y="55" width="4" height="10" fill="#dc2626"/>`),
	cal: (x, y, s) => g(x, y, s, `<rect x="14" y="20" width="72" height="66" rx="8" fill="#fff" stroke="#334155" stroke-width="4"/><rect x="14" y="20" width="72" height="16" fill="#ef4444"/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${22 + c * 16}" y="${44 + r * 13}" width="10" height="8" fill="#cbd5e1"/>`).join("")).join("")}`),
	glass: (x, y, s) => g(x, y, s, `<path d="M28 14 h44 l-6 76 h-32 Z" fill="#e0f2fe" stroke="#0284c7" stroke-width="4"/><path d="M32 44 h36 l-4 44 h-28 Z" fill="#38bdf8"/>`),
	scale: (x, y, s) => g(x, y, s, `<rect x="14" y="70" width="72" height="16" rx="6" fill="#64748b"/><rect x="24" y="40" width="52" height="32" rx="6" fill="#e2e8f0" stroke="#334155" stroke-width="4"/><path d="M38 58 A12 12 0 0 1 62 58" stroke="#ef4444" stroke-width="4" fill="none"/><line x1="50" y1="58" x2="56" y2="48" stroke="#0f172a" stroke-width="3"/><circle cx="50" cy="22" r="12" fill="#f9a8d4"/>`),
	ruler: (x, y, s) => g(x, y, s, `<rect x="40" y="6" width="20" height="88" rx="4" fill="#fde68a" stroke="#92400e" stroke-width="3"/>${[16, 28, 40, 52, 64, 76].map((yy) => `<line x1="40" y1="${yy}" x2="${yy % 24 === 4 ? 54 : 48}" y2="${yy}" stroke="#92400e" stroke-width="3"/>`).join("")}`),
	syringe: (x, y, s) => g(x, y, s, `<rect x="22" y="40" width="48" height="20" rx="4" fill="#e0f2fe" stroke="#0369a1" stroke-width="4"/><rect x="26" y="44" width="26" height="12" fill="#38bdf8"/><rect x="70" y="46" width="14" height="8" fill="#0369a1"/><line x1="84" y1="50" x2="98" y2="50" stroke="#475569" stroke-width="3"/><rect x="8" y="44" width="14" height="12" fill="#475569"/>`),
	shield: (x, y, s) => g(x, y, s, `<path d="M50 8 L84 20 V48 Q84 76 50 92 Q16 76 16 48 V20 Z" fill="#22c55e"/><path d="M34 50 l12 12 l22 -24" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>`),
	bowl: (x, y, s) => g(x, y, s, `<path d="M12 46 H88 Q86 84 50 86 Q14 84 12 46 Z" fill="#fb923c"/><ellipse cx="50" cy="46" rx="38" ry="9" fill="#fde68a"/><circle cx="40" cy="44" r="5" fill="#f97316"/><circle cx="58" cy="44" r="5" fill="#16a34a"/><path d="M66 12 q-8 14 0 26" stroke="#94a3b8" stroke-width="4" fill="none"/>`),
	pregnant: (x, y, s) => g(x, y, s, `<circle cx="46" cy="16" r="11" fill="#f9a8d4"/><path d="M36 32 h18 q22 10 18 34 q-2 10 -14 10 l2 20 h-10 l-2 -20 h-6 l-2 20 h-10 l2 -30 Z" fill="#ec4899"/>`),
	alert: (x, y, s) => g(x, y, s, `<path d="M50 8 L94 88 H6 Z" fill="#facc15" stroke="#a16207" stroke-width="4"/><rect x="45" y="34" width="10" height="30" rx="4" fill="#0f172a"/><circle cx="50" cy="74" r="6" fill="#0f172a"/>`),
	hospital: (x, y, s) => g(x, y, s, `<rect x="14" y="30" width="72" height="60" fill="#f8fafc" stroke="#334155" stroke-width="4"/><rect x="42" y="12" width="16" height="44" fill="#ef4444"/><rect x="28" y="26" width="44" height="16" fill="#ef4444"/><rect x="42" y="66" width="16" height="24" fill="#94a3b8"/>`),
};
export interface Leaf { id: string; t: string; color: string; hero: string[]; sec: { ic: string; t: string; p: string[] }[]; foot: string }
export const LEAFS: Leaf[] = [
	{ id: "dm", t: "Kencing Manis (Diabetes)", color: "#0ea5e9", hero: ["plate", "walk", "pill"], foot: "Kontrol gula darah teratur di Puskesmas/Prolanis.", sec: [
		{ ic: "plate", t: "Atur makan", p: ["Isi piring: ½ sayur & buah, ¼ nasi, ¼ lauk.", "Kurangi gula, teh/kopi manis, kue, minuman kemasan.", "Makan teratur 3 kali + selingan sehat."] },
		{ ic: "walk", t: "Bergerak setiap hari", p: ["Jalan kaki 30 menit, 5 hari seminggu.", "Kurangi duduk lama."] },
		{ ic: "pill", t: "Minum obat teratur", p: ["Jangan berhenti obat tanpa bertanya dokter.", "Bawa obat & kartu saat bepergian."] },
		{ ic: "drop", t: "Tanda gula rendah", p: ["Gemetar, keringat dingin, lemas, bingung → segera makan/minum manis, lalu periksa."] },
		{ ic: "hand", t: "Rawat kaki", p: ["Periksa kaki setiap hari; luka kecil segera ke Puskesmas.", "Pakai alas kaki, jangan bertelanjang kaki."] },
	] },
	{ id: "ht", t: "Darah Tinggi (Hipertensi)", color: "#e11d48", hero: ["heart", "salt", "walk"], foot: "Ukur tekanan darah minimal sebulan sekali.", sec: [
		{ ic: "salt", t: "Kurangi garam", p: ["Garam ≤ 1 sendok teh sehari (termasuk kecap, ikan asin, mi instan)."] },
		{ ic: "cig", t: "Berhenti merokok", p: ["Rokok merusak pembuluh darah dan jantung."] },
		{ ic: "walk", t: "Olahraga & berat badan ideal", p: ["Jalan cepat 30 menit sehari.", "Turunkan berat badan bila gemuk."] },
		{ ic: "pill", t: "Obat setiap hari", p: ["Darah tinggi sering tanpa keluhan — tetap minum obat walau merasa sehat."] },
		{ ic: "doctor", t: "Segera ke Puskesmas bila", p: ["Sakit kepala hebat, nyeri dada, sesak, lemah sebelah badan, bicara pelo."] },
	] },
	{ id: "asi", t: "ASI Eksklusif 6 Bulan", color: "#db2777", hero: ["baby", "heart", "cal"], foot: "Lanjutkan ASI sampai 2 tahun dengan makanan pendamping mulai 6 bulan.", sec: [
		{ ic: "baby", t: "Hanya ASI", p: ["0–6 bulan: hanya ASI, tanpa air putih, madu, susu formula, atau makanan lain."] },
		{ ic: "cal", t: "Sesering bayi mau", p: ["Susui 8–12 kali sehari, siang dan malam.", "Kosongkan satu payudara lalu pindah."] },
		{ ic: "heart", t: "Pelekatan benar", p: ["Mulut bayi terbuka lebar, dagu menempel payudara, sebagian besar areola masuk."] },
		{ ic: "glass", t: "Ibu makan & minum cukup", p: ["Makan bergizi, minum air putih setiap menyusui."] },
		{ ic: "doctor", t: "Periksa bila", p: ["Bayi malas menyusu, kuning, BAK < 6 kali sehari, berat badan tidak naik."] },
	] },
	{ id: "tb", t: "TBC Bisa Sembuh", color: "#ca8a04", hero: ["cough", "pill", "cal"], foot: "Obat TBC GRATIS di Puskesmas.", sec: [
		{ ic: "cough", t: "Curigai TBC bila", p: ["Batuk 2 minggu atau lebih, demam, keringat malam, berat badan turun."] },
		{ ic: "pill", t: "Minum obat setiap hari", p: ["Minimal 6 bulan tanpa putus, walau sudah merasa sehat.", "Putus obat → kuman kebal obat."] },
		{ ic: "person", t: "Ada pengawas minum obat", p: ["Keluarga mengingatkan & melihat obat diminum."] },
		{ ic: "sun", t: "Rumah terang & berventilasi", p: ["Buka jendela, biarkan sinar matahari masuk.", "Tutup mulut saat batuk, pakai masker, jangan meludah sembarangan."] },
		{ ic: "doctor", t: "Periksa keluarga", p: ["Anggota keluarga serumah ikut diperiksa, terutama anak."] },
	] },
	{ id: "dbd", t: "Cegah Demam Berdarah: 3M Plus", color: "#16a34a", hero: ["mosq", "drum", "no"], foot: "Demam tinggi mendadak 2–7 hari → segera periksa.", sec: [
		{ ic: "drum", t: "Menguras & menutup", p: ["Kuras bak mandi seminggu sekali.", "Tutup rapat tempat penampungan air."] },
		{ ic: "no", t: "Mendaur ulang barang bekas", p: ["Kaleng, ban, botol yang bisa menampung air dibuang/didaur ulang."] },
		{ ic: "mosq", t: "Plus: cegah gigitan", p: ["Kelambu, obat nyamuk, baju lengan panjang, tanaman pengusir nyamuk."] },
		{ ic: "drop", t: "Saat anak demam", p: ["Banyak minum, parasetamol (bukan ibuprofen/aspirin)."] },
		{ ic: "doctor", t: "Tanda bahaya — segera ke fasilitas", p: ["Muntah terus, nyeri perut, gusi/hidung berdarah, lemas, tangan kaki dingin — terutama saat demam turun."] },
	] },
	{ id: "diare", t: "Diare: Oralit & Zinc", color: "#0d9488", hero: ["glass", "pill", "hand"], foot: "Lanjutkan ASI & makan seperti biasa.", sec: [
		{ ic: "glass", t: "Oralit setiap mencret", p: ["< 2 tahun: ¼–½ gelas; ≥ 2 tahun: ½–1 gelas; dewasa: sebanyak mau.", "1 bungkus oralit dilarutkan dalam 1 gelas (200 mL) air matang."] },
		{ ic: "pill", t: "Zinc 10 hari (anak)", p: ["< 6 bulan: ½ tablet; ≥ 6 bulan: 1 tablet sehari, 10 hari walau diare sudah berhenti."] },
		{ ic: "plate", t: "Tetap makan & ASI", p: ["Makan sedikit-sedikit tapi sering."] },
		{ ic: "hand", t: "Cuci tangan pakai sabun", p: ["Sebelum makan, setelah BAB, setelah menceboki anak."] },
		{ ic: "doctor", t: "Segera ke fasilitas bila", p: ["Mencret terus, muntah terus, sangat haus, tidak mau minum, BAB berdarah, demam tinggi, anak lemas."] },
	] },
	{ id: "ctps", t: "Cuci Tangan Pakai Sabun", color: "#2563eb", hero: ["hand", "drop", "heart"], foot: "Mencegah diare, tifus, ISPA, dan cacingan.", sec: [
		{ ic: "drop", t: "1. Basahi tangan", p: ["Pakai air mengalir."] },
		{ ic: "hand", t: "2. Gosok dengan sabun", p: ["Telapak, punggung tangan, sela jari, kuku, ibu jari — 20 detik."] },
		{ ic: "drop", t: "3. Bilas", p: ["Bilas bersih dengan air mengalir."] },
		{ ic: "sun", t: "4. Keringkan", p: ["Pakai lap bersih atau angin-anginkan."] },
		{ ic: "plate", t: "Waktu penting", p: ["Sebelum makan & menyiapkan makanan, setelah BAB, sebelum menyusui, setelah memegang hewan."] },
	] },
	{ id: "gizi", t: "Isi Piringku (Gizi Seimbang)", color: "#ea580c", hero: ["plate", "glass", "walk"], foot: "Timbang balita setiap bulan di Posyandu.", sec: [
		{ ic: "plate", t: "Setiap makan", p: ["Sayur & buah ½ piring, makanan pokok ¼, lauk ¼."] },
		{ ic: "heart", t: "Lauk bergizi", p: ["Ikan, telur, tahu, tempe, daging — protein penting untuk anak tumbuh tinggi."] },
		{ ic: "glass", t: "Minum air putih", p: ["8 gelas sehari; kurangi minuman manis."] },
		{ ic: "salt", t: "Batasi gula, garam, minyak", p: ["Gula 4 sendok makan, garam 1 sendok teh, minyak 5 sendok makan per hari."] },
		{ ic: "walk", t: "Aktif bergerak", p: ["Anak bermain aktif, dewasa olahraga 30 menit/hari."] },
	] },
	// ---- 2.1
	{ id: "stunting", t: "Cegah Gizi Buruk & Stunting", color: "#ea580c", hero: ["scale", "ruler", "bowl"], foot: "Timbang & ukur panjang/tinggi anak setiap bulan di Posyandu.", sec: [
		{ ic: "scale", t: "Tanda bahaya — segera ke Puskesmas", p: ["Anak sangat kurus, tulang iga terlihat, wajah tampak tua.", "Bengkak di kedua punggung kaki.", "Berat badan tidak naik 2 bulan berturut-turut (garis KMS mendatar/turun).", "Lingkar lengan atas < 11,5 cm (pita LiLA merah)."] },
		{ ic: "ruler", t: "Stunting = anak pendek karena kurang gizi lama", p: ["Ukur panjang/tinggi badan rutin; bandingkan dengan grafik.", "Pencegahan paling penting di 1.000 hari pertama: sejak hamil sampai anak 2 tahun."] },
		{ ic: "baby", t: "ASI & MPASI", p: ["ASI saja 6 bulan, lanjut sampai 2 tahun.", "Mulai 6 bulan: MPASI kaya protein hewani setiap hari (telur, ikan, ayam, hati)."] },
		{ ic: "bowl", t: "Bila anak gizi buruk dirawat", p: ["Dokter akan memberi susu khusus F-75 lalu F-100 atau makanan siap saji (RUTF) — berikan sesuai jadwal, sedikit tapi sering.", "Lanjutkan pemberian makanan tambahan (PMT) dari Puskesmas sampai berat badan normal."] },
		{ ic: "hand", t: "Kebersihan", p: ["Cuci tangan pakai sabun sebelum menyiapkan makanan dan menyuapi anak.", "Air minum dimasak; jamban sehat untuk mencegah diare & cacingan."] },
	] },
	{ id: "imunisasi", t: "Imunisasi Anak: Lengkap & Tepat Waktu", color: "#16a34a", hero: ["syringe", "shield", "cal"], foot: "Imunisasi gratis di Posyandu & Puskesmas. Bawa buku KIA setiap kali datang.", sec: [
		{ ic: "cal", t: "Jadwal utama (program Kemenkes)", p: ["Lahir: Hepatitis B0 (< 24 jam), Polio 0 (oral) — BCG sebelum 1 bulan.", "2, 3, 4 bulan: DPT-HB-Hib, Polio tetes, PCV (2 & 3 bln), Rotavirus (2, 3, 4 bln).", "4 bulan: Polio suntik (IPV) dosis 1; 9 bulan: IPV 2 & Campak-Rubela (MR), PCV booster 12 bln.", "18 bulan: DPT-HB-Hib & Campak-Rubela lanjutan.", "Usia sekolah (BIAS): MR, DT, Td, HPV untuk anak perempuan."] },
		{ ic: "shield", t: "Manfaat", p: ["Melindungi dari penyakit berat: campak, difteri, polio, TBC berat, pneumonia, kanker leher rahim.", "Anak yang diimunisasi juga melindungi adik bayi dan teman di sekitarnya."] },
		{ ic: "drop", t: "Setelah imunisasi (KIPI ringan)", p: ["Demam ringan, rewel, bengkak/merah di bekas suntikan 1–2 hari adalah wajar.", "Kompres air biasa, beri ASI lebih sering, parasetamol bila dokter menganjurkan.", "Segera ke Puskesmas bila kejang, sesak, bengkak wajah, atau demam tinggi > 2 hari."] },
		{ ic: "no", t: "Mitos vs fakta", p: ["Mitos: imunisasi menyebabkan autisme. Fakta: tidak ada hubungan menurut penelitian besar.", "Mitos: batuk pilek ringan tidak boleh imunisasi. Fakta: tetap boleh, kecuali demam tinggi.", "Terlambat? Tetap datang — imunisasi bisa dikejar, tidak perlu mengulang dari awal."] },
	] },
	{ id: "bahayahamil", t: "Tanda Bahaya Kehamilan", color: "#db2777", hero: ["pregnant", "alert", "hospital"], foot: "Periksa hamil minimal 6 kali, 2 kali dengan dokter. Siapkan rencana persalinan (P4K).", sec: [
		{ ic: "alert", t: "Segera ke fasilitas kesehatan bila", p: ["Perdarahan dari jalan lahir.", "Keluar air ketuban sebelum waktunya.", "Bengkak di wajah/tangan disertai sakit kepala hebat, pandangan kabur, atau kejang.", "Gerakan bayi berkurang atau tidak terasa (< 10 kali dalam 12 jam)."] },
		{ ic: "drop", t: "Tanda bahaya lain", p: ["Demam tinggi, menggigil.", "Muntah terus-menerus, tidak bisa makan/minum.", "Sesak napas, jantung berdebar, sangat lemas.", "Nyeri perut hebat atau kencang-kencang sebelum 37 minggu."] },
		{ ic: "pill", t: "Selama hamil", p: ["Minum tablet tambah darah setiap hari (minimal 90 tablet).", "Makan beragam: lauk hewani, sayur, buah; tidur pakai kelambu di daerah malaria."] },
		{ ic: "hospital", t: "Siapkan sejak awal", p: ["Tentukan tempat bersalin, transportasi, calon pendonor darah, dan dana/JKN.", "Bersalin di fasilitas kesehatan ditolong tenaga kesehatan."] },
	] },
	{ id: "mpasi", t: "MPASI Mulai 6 Bulan", color: "#ca8a04", hero: ["baby", "bowl", "cal"], foot: "Lanjutkan ASI sampai 2 tahun atau lebih.", sec: [
		{ ic: "cal", t: "Tekstur & frekuensi", p: ["6–8 bulan: bubur kental/lumat, 2–3 kali + 1–2 selingan, mulai 2–3 sendok makan.", "9–11 bulan: cincang halus/kasar, 3–4 kali, ½ mangkuk (125 mL).", "12–23 bulan: makanan keluarga, 3–4 kali + 1–2 selingan, ¾–1 mangkuk."] },
		{ ic: "bowl", t: "Isi setiap kali makan", p: ["Makanan pokok + protein hewani (telur, ikan, ayam, hati, daging) setiap hari.", "Kacang-kacangan, sayur & buah; tambahkan sedikit minyak/santan untuk energi.", "Tanpa gula & garam berlebihan sebelum 1 tahun."] },
		{ ic: "hand", t: "Cara memberi", p: ["Cuci tangan, peralatan bersih; sajikan segera.", "Suapi dengan sabar, tanpa paksaan; matikan TV/HP saat makan.", "Bila anak sakit: tetap beri makan & ASI lebih sering."] },
		{ ic: "no", t: "Hindari", p: ["Madu sebelum usia 1 tahun.", "Teh/kopi, minuman manis kemasan, makanan ringan kemasan.", "Makanan keras bulat kecil (kacang utuh) — risiko tersedak."] },
	] },
];
const PW = 794, PH = 1123;
const FONT = "Helvetica, Arial, sans-serif";
let mctx: CanvasRenderingContext2D | null = null;
/** Lebar teks (px) sesuai font sebenarnya; cadangan perkiraan bila canvas tidak tersedia. */
function tw(t: string, size: number, bold = false): number {
	try { mctx ??= document.createElement("canvas").getContext("2d"); } catch { mctx = null; }
	if (mctx) { mctx.font = `${bold ? "bold " : ""}${size}px ${FONT}`; return mctx.measureText(t).width; }
	return t.length * size * (bold ? 0.58 : 0.53);
}
/** Bungkus teks berdasarkan lebar piksel; kata yang sangat panjang dipotong per huruf (tidak pernah keluar batas). */
function wrapPx(t: string, size: number, maxW: number, bold = false, indent = 0): string[] {
	const out: string[] = []; let cur = "";
	const lim = () => maxW - (out.length ? indent : 0);
	for (let w of t.split(/\s+/).filter(Boolean)) {
		while (tw(w, size, bold) > lim()) { let k = w.length - 1; while (k > 1 && tw(w.slice(0, k) + "-", size, bold) > lim()) k--; if (cur) { out.push(cur); cur = ""; } out.push(w.slice(0, k) + "-"); w = w.slice(k); }
		const next = cur ? cur + " " + w : w;
		if (tw(next, size, bold) <= lim()) cur = next; else { out.push(cur); cur = w; }
	}
	if (cur) out.push(cur);
	return out;
}
/** Leaflet A4: tata letak otomatis tanpa teks terpotong — huruf dikecilkan seperlunya (min ±80%), lalu lanjut ke halaman berikutnya. */
export function leafPages(L: Leaf, faskes = "", besar = 0): string[] {
	if (besar) return layoutLeaf(L, faskes, besar, true)!;
	for (const sc of [1, 0.94, 0.88, 0.82]) { const r = layoutLeaf(L, faskes, sc, false); if (r) return r; }
	return layoutLeaf(L, faskes, 0.82, true)!;
}
function layoutLeaf(L: Leaf, faskes: string, sc: number, split: boolean): string[] | null {
	const heroW = L.hero.length * 92;
	let tf = 46; let tl = wrapPx(L.t, tf, PW - 90 - heroW, true);
	if (tl.length > 2) { tf = 38; tl = wrapPx(L.t, tf, PW - 90 - heroW, true); }
	const headH = Math.max(210, 56 + tl.length * tf * 1.12 + 36);
	const ff = 20; const faskW = faskes ? Math.min(260, tw(faskes, 15) + 10) : 0;
	const fl = wrapPx(L.foot, ff, PW - 80 - faskW - (faskes ? 20 : 0), true);
	const footH = Math.max(70, 30 + fl.length * ff * 1.3);
	const bf = 22 * sc, hf = 27 * sc, blh = bf * 1.36, hlh = hf * 1.2, X = 178, MW = PW - 30 - 22 - X;
	const secs = L.sec.map((s) => {
		const hl = wrapPx(s.t, hf, MW, true);
		const bl: { t: string; first: boolean }[] = [];
		for (const p of s.p) wrapPx(p, bf, MW - 22, false).forEach((t, i) => bl.push({ t, first: i === 0 }));
		const h = Math.max(118 * Math.max(sc, 0.9), 26 + hl.length * hlh + 10 + bl.length * blh + 16);
		return { s, hl, bl, h };
	});
	const top0 = headH + 26, bottom = PH - footH - 18, top1 = 120;
	const pages: typeof secs[] = [[]]; let y = top0;
	for (const x of secs) {
		if (y + x.h > bottom) { if (!split) return null; pages.push([]); y = top1; }
		pages[pages.length - 1].push(x); y += x.h + 14;
	}
	return pages.map((sec, pi) => {
		const S: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" font-family="${FONT}">`, `<rect width="${PW}" height="${PH}" fill="#fff"/>`];
		let yy: number;
		if (pi === 0) {
			S.push(`<rect width="${PW}" height="${headH}" fill="${L.color}"/><circle cx="${PW - 60}" cy="40" r="120" fill="#fff" opacity=".12"/>`);
			const ty = (headH - tl.length * tf * 1.12) / 2 + tf * 0.9;
			tl.forEach((ln, i) => S.push(`<text x="40" y="${ty + i * tf * 1.12}" font-size="${tf}" font-weight="800" fill="#fff">${esc(ln)}</text>`));
			L.hero.forEach((k, i) => { const cx = PW - 40 - heroW + 46 + i * 92; S.push(`<g><circle cx="${cx}" cy="${headH / 2}" r="40" fill="#fff"/>${IC[k](cx - 40, headH / 2 - 40, 80)}</g>`); });
			yy = top0;
		} else {
			const cl = wrapPx(`${L.t} (lanjutan)`, 22, PW - 80, true).slice(0, 2);
			S.push(`<rect width="${PW}" height="${cl.length > 1 ? 92 : 74}" fill="${L.color}"/>`);
			cl.forEach((ln, i) => S.push(`<text x="40" y="${44 + i * 28}" font-size="22" font-weight="800" fill="#fff">${esc(ln)}</text>`));
			yy = top1;
		}
		for (const { s, hl, bl, h } of sec) {
			S.push(`<rect x="30" y="${yy}" width="${PW - 60}" height="${h}" rx="22" fill="${L.color}" opacity=".08"/>`);
			const ic = Math.min(96, h - 24);
			S.push(`<circle cx="100" cy="${yy + h / 2}" r="${ic * 0.54}" fill="#fff" stroke="${L.color}" stroke-width="4"/>${IC[s.ic](100 - ic / 2, yy + h / 2 - ic / 2, ic)}`);
			let ty = yy + 24 + hf * 0.85;
			hl.forEach((ln) => { S.push(`<text x="${X}" y="${ty}" font-size="${hf}" font-weight="800" fill="#0f172a">${esc(ln)}</text>`); ty += hlh; });
			ty += 8;
			bl.forEach((ln) => { if (ln.first) S.push(`<circle cx="${X + 7}" cy="${ty - bf * 0.33}" r="${bf * 0.18}" fill="${L.color}"/>`); S.push(`<text x="${X + 22}" y="${ty}" font-size="${bf}" fill="#1f2937">${esc(ln.t)}</text>`); ty += blh; });
			yy += h + 14;
		}
		S.push(`<rect x="0" y="${PH - footH}" width="${PW}" height="${footH}" fill="${L.color}"/>`);
		if (pi === pages.length - 1) fl.forEach((ln, i) => S.push(`<text x="40" y="${PH - footH + 30 + ff * 0.4 + i * ff * 1.3}" font-size="${ff}" font-weight="700" fill="#fff">${esc(ln)}</text>`));
		if (faskes) S.push(`<text x="${PW - 40}" y="${PH - footH / 2 + 6}" font-size="15" text-anchor="end" fill="#fff">${esc(faskes)}</text>`);
		if (pages.length > 1) S.push(`<text x="${PW / 2}" y="${PH - 8}" font-size="12" text-anchor="middle" fill="#fff" opacity=".85">Halaman ${pi + 1}/${pages.length}</text>`);
		S.push("</svg>");
		return S.join("");
	});
}
/** Kompatibel dengan pemanggil lama: halaman pertama saja. */
export function leafSvg(L: Leaf, faskes = ""): string { return leafPages(L, faskes)[0]; }

// ------------------------------------------------------------------ kartu obat
interface Med { id: string; name: string; dose: number; times: Record<"pagi" | "siang" | "sore" | "malam", boolean>; meal: "" | "sebelum" | "sesudah"; note: string; color: string }
interface LS { name: string; meds: Med[]; pid: string }
const ls = (hub: HubView) => store<LS>(hub, "kartuobat", () => ({ name: "", meds: [], pid: "" }));
const COLS: ["pagi" | "siang" | "sore" | "malam", string, string][] = [["pagi", "sun", "PAGI"], ["siang", "noon", "SIANG"], ["sore", "sunset", "SORE"], ["malam", "moon", "MALAM"]];
const PCOL = ["#ef4444", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed", "#0ea5e9", "#db2777"];
const CARD_ROWS = 4;
/** Kartu minum obat A4 mendatar; 4 obat per halaman, nama obat dibungkus (tidak dipotong). */
export function pillCardPages(s: { name: string; meds: Med[] }): { svg: string; h: number }[] {
	const chunks: Med[][] = []; for (let i = 0; i < Math.max(1, s.meds.length); i += CARD_ROWS) chunks.push(s.meds.slice(i, i + CARD_ROWS));
	return chunks.map((meds, pi) => pillCardSvg({ name: s.name, meds }, pi, chunks.length));
}
export function pillCardSvg(s: { name: string; meds: Med[] }, pi = 0, pn = 1): { svg: string; h: number } {
	const W = 1123, rowH = 150, H = 200 + Math.max(1, s.meds.length) * rowH + 60;
	const S: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="${FONT}"><rect width="${W}" height="${H}" fill="#fff"/>`];
	S.push(`<text x="30" y="56" font-size="36" font-weight="800" fill="#0f172a">KARTU MINUM OBAT${pn > 1 ? ` (${pi + 1}/${pn})` : ""}</text>`);
	wrapPx(s.name || "Nama: ..................................", 26, 1060).slice(0, 1).forEach((ln) => S.push(`<text x="30" y="96" font-size="26" fill="#334155">${esc(ln)}</text>`));
	const X0 = 330, cw = (W - X0 - 30) / 4, NW = X0 - 122 - 12;
	COLS.forEach(([, ic, l], i) => { const x = X0 + i * cw; S.push(`<rect x="${x + 6}" y="120" width="${cw - 12}" height="74" rx="14" fill="#f1f5f9"/>${IC[ic](x + 16, 124, 66)}<text x="${x + 92}" y="168" font-size="24" font-weight="800" fill="#0f172a">${l}</text>`); });
	s.meds.forEach((m, r) => {
		const y = 200 + r * rowH;
		S.push(`<rect x="20" y="${y + 6}" width="${W - 40}" height="${rowH - 12}" rx="18" fill="${r % 2 ? "#fff" : "#f8fafc"}" stroke="#e2e8f0"/>`);
		S.push(IC.pill(32, y + 30, 80, m.color));
		let nf = 26; let nl = wrapPx(m.name || "Obat", nf, NW, true);
		if (nl.length > 2) { nf = 20; nl = wrapPx(m.name || "Obat", nf, NW, true); }
		nl = nl.slice(0, 3);
		nl.forEach((ln, i) => S.push(`<text x="122" y="${y + 40 + nf * 0.8 + i * nf * 1.1}" font-size="${nf}" font-weight="800" fill="#0f172a">${esc(ln)}</text>`));
		let ny = y + 40 + nl.length * nf * 1.1 + 4;
		if (m.meal) { S.push(`${IC.plate(122, ny - 4, 30)}<text x="158" y="${ny + 17}" font-size="16" font-weight="700" fill="#0f172a">${m.meal === "sebelum" ? "SEBELUM makan" : "SESUDAH makan"}</text>`); ny += 30; }
		if (m.note) wrapPx(m.note, 14, NW).slice(0, Math.max(1, Math.floor((y + rowH - 14 - ny) / 17))).forEach((ln, i) => S.push(`<text x="122" y="${ny + 12 + i * 17}" font-size="14" fill="#475569">${esc(ln)}</text>`));
		COLS.forEach(([k], i) => {
			if (!m.times[k]) return; const x = X0 + i * cw + 16; const whole = Math.floor(m.dose), half = m.dose - whole >= 0.5;
			for (let j = 0; j < Math.min(4, whole); j++) S.push(IC.tablet(x + j * 52, y + 44, 56, "#fff"));
			if (half) S.push(IC.half(x + Math.min(4, whole) * 52, y + 44, 56));
		});
	});
	S.push(`<text x="30" y="${H - 22}" font-size="18" fill="#64748b">Satu gambar tablet = 1 tablet. Setengah lingkaran = ½ tablet. Tanyakan petugas bila ragu.</text></svg>`);
	return { svg: S.join(""), h: H };
}

const ui = { tab: "leaf", leaf: "dm" };
export function renderLeaflet(hub: HubView, el: HTMLElement) {
	if (ambilTab(hub, "mleaflet") === "studio") ui.tab = "studio";
	el.addClass("mp-k");
	pageHead(el, { icon: "newspaper", title: "Leaflet & kartu obat bergambar", sub: "Materi edukasi siap cetak berbahasa sederhana, dan kartu minum obat bergambar matahari/bulan untuk pasien yang tidak bisa membaca", color: "#ea580c" });
	tabs(el, [{ id: "leaf", label: "Leaflet edukasi", icon: "newspaper" }, { id: "studio", label: "Studio", icon: "palette" }, { id: "kartu", label: "Kartu minum obat", icon: "pill" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "studio") { studioLeaflet(hub, el.createDiv()); return; }
	const faskes = cppt(hub).header.faskes || "";
	if (ui.tab === "leaf") {
		const chips = el.createDiv("mp-k-chips");
		for (const L of LEAFS) { const b = chips.createEl("button", { cls: "mp-k-chip" + (ui.leaf === L.id ? " is-on" : ""), text: L.t }); b.onclick = () => { ui.leaf = L.id; hub.renderPage(); }; }
		const L = LEAFS.find((x) => x.id === ui.leaf)!;
		const r = el.createDiv("mp-k-row");
		const pages = leafPages(L, faskes);
		btn(r, `PDF A4 siap cetak${pages.length > 1 ? ` (${pages.length} halaman)` : ""}`, "printer", () => void leafPdf(hub, pages.map((svg) => ({ svg, h: PH })), `Leaflet ${L.t}`, PW), "primary");
		for (const svg of pages) { const pv = el.createDiv("mp-lf-prev"); pv.innerHTML = svg; }
		note(el, "Cetak hitam-putih tetap terbaca. Nama fasilitas di bagian bawah diambil dari pengaturan CPPT.", "slate");
	} else {
		const s = ls(hub); const sv = () => hub.plugin.requestSave();
		const c = card(el, { title: "Data kartu", icon: "user" });
		const r = c.createDiv("mp-k-row");
		text(r, "Nama pasien", s.name, (v) => { s.name = v; sv(); upd(); });
		const pts = cppt(hub).patients.filter((p) => !p.done);
		if (pts.length) select(r, "Ambil dari CPPT", [["", "—"], ...pts.map((p) => [p.id, p.name] as [string, string])], s.pid, (v) => { s.pid = v; const p = pts.find((x) => x.id === v); if (p) s.name = p.name; sv(); hub.renderPage(); });
		const list = el.createDiv();
		const draw = () => {
			list.empty();
			s.meds.forEach((m) => {
				const b = card(list, { title: m.name || "Obat", icon: "pill", right: (h) => iconBtn(h, "trash-2", "Hapus", () => dsBuang(hub.contentEl, () => s.meds, (L) => { s.meds = L; sv(); }, m, m.name || "Obat", () => { draw(); upd(); })) });
				const rr = b.createDiv("mp-k-row");
				text(rr, "Nama obat", m.name, (v) => { m.name = v; sv(); upd(); }, { w: "180px" });
				select(rr, "Jumlah tiap minum", [["0.5", "½ tablet"], ["1", "1 tablet"], ["1.5", "1½ tablet"], ["2", "2 tablet"], ["3", "3 tablet"]], String(m.dose), (v) => { m.dose = +v; sv(); upd(); });
				select(rr, "Makan", [["", "—"], ["sebelum", "Sebelum makan"], ["sesudah", "Sesudah makan"]], m.meal, (v) => { m.meal = v as Med["meal"]; sv(); upd(); });
				const ch = b.createDiv("mp-k-chips");
				for (const [k, , l] of COLS) { const x = ch.createEl("button", { cls: "mp-k-chip" + (m.times[k] ? " is-on" : ""), text: l }); x.onclick = () => { m.times[k] = !m.times[k]; x.toggleClass("is-on", m.times[k]); sv(); upd(); }; }
				text(b, "Catatan singkat", m.note, (v) => { m.note = v; sv(); upd(); }, { ph: "mis. habiskan, bila demam" });
			});
			btn(list, "Tambah obat", "plus", () => { s.meds.push({ id: uid(), name: "", dose: 1, times: { pagi: true, siang: false, sore: false, malam: true }, meal: "sesudah", note: "", color: PCOL[s.meds.length % PCOL.length] }); sv(); draw(); upd(); }, "soft");
		};
		draw();
		const pv = el.createDiv("mp-lf-prev is-card");
		const upd = () => { pv.empty(); for (const p of pillCardPages(s)) pv.createDiv("mp-lf-page").innerHTML = p.svg; };
		upd();
		btn(el, "PDF kartu (A4 mendatar)", "printer", () => void leafPdf(hub, pillCardPages(s), `Kartu obat ${s.name || "pasien"}`, 1123, "l"), "primary");
	}
}
export async function leafPdf(hub: HubView, pages: { svg: string; h: number }[], name: string, w: number, orient: "p" | "l" = "p") {
	new Notice("Menyiapkan PDF…");
	const c = newPdf("a4", orient); const mw = c.W - 16, mh = c.H - 16;
	for (let i = 0; i < pages.length; i++) {
		const { svg, h } = pages[i];
		const img = await svgToPng(svg, w, h, 2); const k = Math.min(mw / w, mh / h);
		if (i) c.doc.addPage("a4", orient);
		c.doc.addImage(img, "PNG", (c.W - w * k) / 2, 8, w * k, h * k);
	}
	await savePdf(hub.plugin, c, `${hub.plugin.data.settings.noteFolder || "MedPro"}/Leaflet`, name);
}
