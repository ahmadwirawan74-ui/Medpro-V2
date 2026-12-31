/**
 * MedPro 2.1 — Gizi klinis dewasa: IMT (Asia-Pasifik, WHO, Kemenkes), berat badan ideal, kebutuhan energi
 * (Harris-Benedict revisi, Mifflin-St Jeor, PERKENI), daftar diet medis, dan template menu harian bergambar dengan
 * nilai gizi per item.
 * Rujukan: WHO Expert Consultation, Lancet 2004 (IMT Asia); Kemenkes P2PTM (klasifikasi IMT Indonesia); PERKENI
 * Pedoman Pengelolaan DM Tipe 2 (2021); Penuntun Diet & Terapi Diet (Persagi/AsDI, 4th ed. 2019); KDOQI Nutrition in CKD
 * (2020); ESPEN guideline on clinical nutrition in liver disease (2019); ACR Gout guideline (2020).
 * Nilai gizi bahan makanan: perkiraan per porsi dari Tabel Komposisi Pangan Indonesia (TKPI, Kemenkes 2017/2019);
 * nilai sebenarnya bergantung pada cara masak, merek, dan ukuran porsi.
 */
import type { HubView } from "./hub-view";
import { renderMenuku } from "./f-menuku";
import { enteral } from "./f-g5";
import { alertBox, btn, bullets, card, fmtN, grid, note, num, pageHead, result, seg, select, store, table, tabs, Tone } from "./kit";

type Sex = "L" | "P";
interface GK { tab: string; w: number; h: number; age: number; sex: Sex; act: string; stress: string; diet: string; menu: string }
const gk = (hub: HubView) => store<GK>(hub, "giziklinis", () => ({ tab: "imt", w: 65, h: 165, age: 40, sex: "L", act: "1.3", stress: "1.0", diet: "dm", menu: "dm" }));

// ------------------------------------------------------------------ ilustrasi makanan (SVG datar, digambar sendiri)
type Sh = [string, Record<string, string | number>];
const bowl = (fill: string, top: string): Sh[] => [["ellipse", { cx: 32, cy: 30, rx: 22, ry: 9, fill: top }], ["path", { d: "M10 30 Q12 52 32 52 Q52 52 54 30 Z", fill }], ["ellipse", { cx: 32, cy: 30, rx: 22, ry: 4, fill: "rgba(0,0,0,.08)" }]];
const ART: Record<string, Sh[]> = {
	nasi: [...bowl("#e9e2d4", "#fbfaf6"), ["circle", { cx: 26, cy: 26, r: 1.4, fill: "#e8e2d2" }], ["circle", { cx: 36, cy: 24, r: 1.4, fill: "#e8e2d2" }], ["circle", { cx: 31, cy: 28, r: 1.4, fill: "#e8e2d2" }]],
	nasimerah: [...bowl("#e9e2d4", "#b9806a"), ["circle", { cx: 27, cy: 27, r: 1.5, fill: "#8f5a46" }], ["circle", { cx: 36, cy: 25, r: 1.5, fill: "#8f5a46" }]],
	bubur: [...bowl("#dfe7ef", "#f6f1e3"), ["path", { d: "M22 28 q10 -4 20 0", stroke: "#e2d6b8", "stroke-width": 2, fill: "none" }]],
	tempe: [["rect", { x: 12, y: 20, width: 40, height: 22, rx: 3, fill: "#d9b26f" }], ["rect", { x: 12, y: 20, width: 40, height: 6, rx: 3, fill: "#e8c98d" }], ["circle", { cx: 20, cy: 33, r: 2, fill: "#f3e1b6" }], ["circle", { cx: 30, cy: 36, r: 2, fill: "#f3e1b6" }], ["circle", { cx: 41, cy: 32, r: 2, fill: "#f3e1b6" }], ["circle", { cx: 46, cy: 38, r: 2, fill: "#f3e1b6" }]],
	tahu: [["path", { d: "M14 26 L32 18 L50 26 L50 44 L32 52 L14 44 Z", fill: "#f4e7c4" }], ["path", { d: "M14 26 L32 34 L50 26 L32 18 Z", fill: "#fdf6e3" }], ["path", { d: "M32 34 L32 52 L50 44 L50 26 Z", fill: "#e9d7a7" }]],
	ikan: [["path", { d: "M10 32 Q26 16 44 32 Q26 48 10 32 Z", fill: "#7fa3b8" }], ["path", { d: "M44 32 L56 22 L56 42 Z", fill: "#5f879e" }], ["circle", { cx: 18, cy: 30, r: 2, fill: "#1e293b" }], ["path", { d: "M26 26 q4 6 0 12", stroke: "#5f879e", "stroke-width": 1.5, fill: "none" }]],
	ayam: [["ellipse", { cx: 28, cy: 30, rx: 16, ry: 13, fill: "#c98a4b" }], ["rect", { x: 40, y: 34, width: 14, height: 5, rx: 2, fill: "#f1e3cf", transform: "rotate(25 40 34)" }], ["circle", { cx: 54, cy: 44, r: 3.5, fill: "#f1e3cf" }], ["ellipse", { cx: 24, cy: 26, rx: 7, ry: 4, fill: "#dca36a" }]],
	telur: [["ellipse", { cx: 32, cy: 34, rx: 22, ry: 15, fill: "#ffffff", stroke: "#e5e7eb" }], ["circle", { cx: 32, cy: 34, r: 8, fill: "#f6b93b" }], ["circle", { cx: 29, cy: 31, r: 2.5, fill: "#fcd77f" }]],
	sayur: [["path", { d: "M32 50 Q14 40 18 18 Q30 22 32 50", fill: "#3f9a4a" }], ["path", { d: "M32 50 Q50 40 46 18 Q34 22 32 50", fill: "#52b35d" }], ["path", { d: "M32 50 Q30 30 32 12 Q36 30 32 50", fill: "#2f7f39" }], ["path", { d: "M32 50 L32 22", stroke: "#a7d9a0", "stroke-width": 1.2 }]],
	sop: [...bowl("#e2e8f0", "#f3c97a"), ["circle", { cx: 24, cy: 28, r: 3, fill: "#f08a24" }], ["circle", { cx: 38, cy: 27, r: 3, fill: "#5aaa4f" }], ["rect", { x: 29, y: 25, width: 5, height: 4, fill: "#f6e7b0" }]],
	pisang: [["path", { d: "M14 20 Q20 48 50 44 Q46 50 30 50 Q12 46 10 22 Z", fill: "#f7d348" }], ["path", { d: "M14 20 Q20 44 50 44", stroke: "#d8a920", "stroke-width": 1.5, fill: "none" }], ["rect", { x: 9, y: 16, width: 6, height: 6, rx: 1, fill: "#6b4f1d" }]],
	pepaya: [["path", { d: "M8 40 Q32 10 56 40 Z", fill: "#f28c38" }], ["path", { d: "M8 40 Q32 4 56 40", stroke: "#7fb24a", "stroke-width": 3, fill: "none" }], ["circle", { cx: 26, cy: 34, r: 1.8, fill: "#222" }], ["circle", { cx: 32, cy: 31, r: 1.8, fill: "#222" }], ["circle", { cx: 38, cy: 34, r: 1.8, fill: "#222" }]],
	jeruk: [["circle", { cx: 32, cy: 34, r: 17, fill: "#f59e0b" }], ["circle", { cx: 32, cy: 34, r: 13, fill: "#fbbf24" }], ["path", { d: "M32 21 V47 M19 34 H45 M23 25 L41 43 M41 25 L23 43", stroke: "#fde68a", "stroke-width": 1.4 }], ["path", { d: "M32 17 q6 -6 10 -4", stroke: "#4d7c0f", "stroke-width": 2.5, fill: "none" }]],
	apel: [["path", { d: "M32 22 C14 14 8 40 22 50 C28 54 36 54 42 50 C56 40 50 14 32 22 Z", fill: "#dc3b3b" }], ["path", { d: "M32 22 q-1 -8 3 -12", stroke: "#6b4f1d", "stroke-width": 2, fill: "none" }], ["ellipse", { cx: 39, cy: 13, rx: 6, ry: 3, fill: "#5aaa4f", transform: "rotate(-20 39 13)" }], ["ellipse", { cx: 24, cy: 30, rx: 3, ry: 6, fill: "rgba(255,255,255,.35)" }]],
	susu: [["path", { d: "M20 14 H44 L41 54 H23 Z", fill: "#f1f5f9", stroke: "#cbd5e1" }], ["path", { d: "M21.5 24 H42.5 L41 54 H23 Z", fill: "#ffffff" }], ["path", { d: "M21.5 24 q5 3 10 0 q5 -3 11 0", stroke: "#e2e8f0", fill: "none" }]],
	roti: [["path", { d: "M14 26 Q14 14 32 14 Q50 14 50 26 L48 50 H16 Z", fill: "#d89a52" }], ["path", { d: "M18 27 Q18 18 32 18 Q46 18 46 27 L44.5 47 H19.5 Z", fill: "#f7e3c0" }]],
	oat: [...bowl("#e0e7ff", "#e7d3a8"), ["circle", { cx: 26, cy: 27, r: 2, fill: "#c9a96b" }], ["circle", { cx: 34, cy: 25, r: 2, fill: "#c9a96b" }], ["circle", { cx: 39, cy: 29, r: 2, fill: "#7c3aed" }]],
	kentang: [["ellipse", { cx: 32, cy: 34, rx: 20, ry: 14, fill: "#c8a066" }], ["circle", { cx: 24, cy: 30, r: 1.5, fill: "#9a7742" }], ["circle", { cx: 38, cy: 38, r: 1.5, fill: "#9a7742" }], ["circle", { cx: 40, cy: 28, r: 1.2, fill: "#9a7742" }]],
	ubi: [["path", { d: "M10 36 Q18 20 36 22 Q54 24 54 34 Q50 46 32 46 Q14 46 10 36 Z", fill: "#a8465a" }], ["path", { d: "M18 34 Q30 28 46 32", stroke: "#c96b7f", "stroke-width": 1.5, fill: "none" }]],
	kacang: [...bowl("#fde68a", "#86b85b"), ["circle", { cx: 25, cy: 27, r: 2.2, fill: "#5f9638" }], ["circle", { cx: 31, cy: 25, r: 2.2, fill: "#5f9638" }], ["circle", { cx: 37, cy: 28, r: 2.2, fill: "#5f9638" }], ["circle", { cx: 42, cy: 25, r: 2.2, fill: "#5f9638" }]],
	daging: [["path", { d: "M12 30 Q14 16 34 18 Q54 20 52 34 Q48 48 30 46 Q10 44 12 30 Z", fill: "#a33a3a" }], ["path", { d: "M20 30 Q30 24 44 30", stroke: "#f3d1c8", "stroke-width": 2.5, fill: "none" }]],
	minyak: [["path", { d: "M32 12 Q46 32 46 40 A14 14 0 0 1 18 40 Q18 32 32 12 Z", fill: "#f6c445" }], ["ellipse", { cx: 27, cy: 38, rx: 3, ry: 5, fill: "rgba(255,255,255,.45)" }]],
	semangka: [["path", { d: "M8 26 A24 24 0 0 0 56 26 Z", fill: "#3f9a4a" }], ["path", { d: "M11 26 A21 21 0 0 0 53 26 Z", fill: "#ef4444" }], ["circle", { cx: 26, cy: 34, r: 1.6, fill: "#111" }], ["circle", { cx: 34, cy: 38, r: 1.6, fill: "#111" }], ["circle", { cx: 40, cy: 32, r: 1.6, fill: "#111" }]],
	putih: [["ellipse", { cx: 32, cy: 34, rx: 22, ry: 15, fill: "#ffffff", stroke: "#e5e7eb" }], ["ellipse", { cx: 32, cy: 34, rx: 9, ry: 6, fill: "#f8fafc", stroke: "#e2e8f0" }]],
	teh: [["path", { d: "M16 22 H44 V44 Q44 52 30 52 Q16 52 16 44 Z", fill: "#ffffff", stroke: "#cbd5e1" }], ["rect", { x: 18, y: 24, width: 24, height: 4, fill: "#b45309", opacity: .6 }], ["path", { d: "M44 28 q10 2 0 12", stroke: "#cbd5e1", "stroke-width": 3, fill: "none" }]],
};
export function foodArt(host: HTMLElement, kind: string, size = 44) {
	const NS = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 64 64"); svg.setAttribute("width", String(size)); svg.setAttribute("height", String(size)); svg.setAttribute("class", "mp-food-art"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", kind);
	for (const [tag, at] of ART[kind] ?? ART.nasi) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); svg.appendChild(e); }
	host.appendChild(svg); return svg;
}

// ------------------------------------------------------------------ bahan makanan per porsi (perkiraan TKPI)
/** [nama, URT/porsi, gambar, kkal, KH g, protein g, lemak g, serat g, natrium mg] */
type F = [string, string, string, number, number, number, number, number, number];
const FOOD: Record<string, F> = {
	nasi: ["Nasi putih", "100 g (¾ gelas)", "nasi", 180, 39.8, 3.0, 0.3, 0.2, 1],
	nasimerah: ["Nasi merah", "100 g (¾ gelas)", "nasimerah", 149, 32.5, 2.8, 0.4, 0.3, 2],
	nasi150: ["Nasi putih", "150 g (1 gelas)", "nasi", 270, 59.7, 4.5, 0.5, 0.3, 2],
	tim: ["Nasi tim", "200 g (1 mangkuk)", "bubur", 180, 39.6, 3.2, 0.4, 0.4, 2],
	bubur: ["Bubur beras", "200 g (1 mangkuk)", "bubur", 144, 31.6, 2.4, 0.2, 0.4, 2],
	roti: ["Roti gandum utuh", "2 lembar (50 g)", "roti", 124, 23, 5.0, 1.7, 3.0, 220],
	rotitawar: ["Roti tawar putih", "2 lembar (50 g)", "roti", 136, 25, 4.4, 1.6, 1.2, 250],
	oat: ["Oatmeal (masak dengan air)", "40 g kering", "oat", 156, 26, 5.6, 2.8, 4.0, 2],
	kentang: ["Kentang rebus", "150 g (1½ buah sedang)", "kentang", 125, 28.7, 3.0, 0.2, 2.2, 10],
	ubi: ["Ubi jalar rebus", "100 g (1 buah sedang)", "ubi", 119, 28, 1.4, 0.4, 3.0, 9],
	tempe: ["Tempe (bacem/kukus)", "50 g (2 potong sedang)", "tempe", 100, 6.8, 10.4, 4.4, 0.7, 5],
	tahu: ["Tahu kukus", "100 g (1 potong besar)", "tahu", 80, 0.8, 10.9, 4.7, 0.1, 2],
	ikan: ["Ikan kembung kukus/pepes", "50 g (1 potong sedang)", "ikan", 56, 0, 10.7, 1.7, 0, 30],
	ikanbesar: ["Ikan (nila/kakap) kukus", "75 g", "ikan", 75, 0, 15.2, 1.5, 0, 45],
	ayam: ["Ayam tanpa kulit, rebus/panggang", "50 g (1 potong sedang)", "ayam", 85, 0, 15.5, 2.0, 0, 35],
	daging: ["Daging sapi has, rebus", "50 g", "daging", 95, 0, 9.5, 6.0, 0, 30],
	telur: ["Telur ayam rebus", "1 butir (55 g)", "telur", 85, 0.4, 6.8, 5.9, 0, 78],
	putih: ["Putih telur rebus", "2 butir (66 g)", "putih", 34, 0.5, 7.2, 0.1, 0, 110],
	bayam: ["Sayur bayam bening", "100 g (1 mangkuk)", "sayur", 16, 2.9, 0.9, 0.4, 0.7, 16],
	sop: ["Sayur sop (wortel, kol, buncis)", "100 g (1 mangkuk)", "sop", 30, 6.0, 1.2, 0.3, 2.0, 30],
	kangkung: ["Tumis kangkung (1 sdt minyak)", "100 g", "sayur", 73, 5.4, 3.0, 5.3, 2.5, 49],
	labu: ["Sayur labu siam / oyong", "100 g", "sop", 20, 4.0, 0.8, 0.1, 1.5, 3],
	kacang: ["Kacang hijau rebus (tanpa santan)", "25 g kering", "kacang", 80, 15, 5.7, 0.3, 1.9, 2],
	pisang: ["Pisang ambon", "1 buah sedang (100 g)", "pisang", 108, 24.3, 1.0, 0.8, 1.9, 1],
	pepaya: ["Pepaya", "1 potong (150 g)", "pepaya", 69, 18.3, 0.8, 0, 2.4, 6],
	jeruk: ["Jeruk manis", "2 buah sedang (150 g)", "jeruk", 68, 16.8, 1.4, 0.3, 2.1, 2],
	apel: ["Apel", "1 buah kecil (100 g)", "apel", 58, 14.9, 0.3, 0.4, 2.6, 1],
	semangka: ["Semangka", "1 potong (180 g)", "semangka", 50, 12.4, 0.9, 0.4, 0.7, 2],
	susu: ["Susu sapi segar", "1 gelas (200 mL)", "susu", 122, 8.6, 6.4, 7.0, 0, 72],
	skim: ["Susu skim/rendah lemak", "1 gelas (200 mL)", "susu", 72, 10, 7.0, 0.2, 0, 100],
	minyak: ["Minyak sayur (untuk menumis)", "1 sdt (5 g)", "minyak", 45, 0, 0, 5, 0, 0],
	teh: ["Teh tawar", "1 gelas", "teh", 2, 0.4, 0, 0, 0, 2],
	tehmanis: ["Teh manis (gula 1 sdm)", "1 gelas", "teh", 41, 10, 0, 0, 0, 2],
	madu: ["Madu", "1 sdm (15 g)", "minyak", 46, 12.4, 0, 0, 0, 1],
};

// ------------------------------------------------------------------ diet medis
interface Diet { id: string; t: string; ind: string; goal: string; syarat: string[]; ok: string[]; no: string[]; menu?: string }
const DIETS: Diet[] = [
	{ id: "dm", t: "Diet diabetes melitus (3J)", ind: "DM tipe 2, prediabetes, DM gestasional", goal: "Gula darah, lipid, dan berat badan mendekati target tanpa hipoglikemia", menu: "dm",
		syarat: ["Energi sesuai kebutuhan (kalkulator PERKENI di tab Energi)", "Karbohidrat 45–65% energi, utamakan karbohidrat kompleks berserat; sukrosa ≤ 5% energi", "Protein 10–20% (PGK: 0,8 g/kg)", "Lemak 20–25%, lemak jenuh < 7%", "Serat 20–35 g/hari, natrium < 2.300 mg/hari", "3J: Jadwal teratur (3 makan + 2–3 selingan), Jumlah sesuai porsi, Jenis rendah indeks glikemik"],
		ok: ["Nasi merah, roti gandum, oat, ubi, jagung (porsi terukur)", "Sayur bebas (sayur A) hampir tanpa batas", "Ikan, ayam tanpa kulit, tempe, tahu", "Buah utuh 2–3 porsi/hari"], no: ["Gula, sirup, minuman manis, susu kental manis", "Kue manis, dodol, buah kaleng bersirup", "Gorengan & santan kental berlebihan"] },
	{ id: "rg", t: "Diet rendah garam (hipertensi, DASH)", ind: "Hipertensi, gagal jantung, edema/asites, sirosis dengan asites, preeklamsia (garam normal)", goal: "Menurunkan tekanan darah dan retensi cairan", menu: "rg",
		syarat: ["RG I: Na 200–400 mg/hari (edema berat, tanpa garam dapur)", "RG II: Na 600–800 mg/hari (½ sdt garam tidak dipakai; makanan tanpa garam)", "RG III: Na 1.000–1.200 mg/hari (≈ ½ sdt garam dapur/hari untuk memasak)", "Pola DASH: banyak sayur, buah, susu rendah lemak, biji-bijian utuh"], ok: ["Bahan segar dimasak tanpa garam, bumbu rempah/jeruk nipis", "Sayur & buah tinggi kalium (pisang, pepaya, bayam) bila fungsi ginjal baik", "Ikan, ayam, tempe, tahu segar"], no: ["Ikan asin, telur asin, kecap, saus, terasi, MSG berlebih", "Makanan kaleng, mi instan, keripik, biskuit asin", "Sosis, kornet, abon, dendeng"] },
	{ id: "rp", t: "Diet rendah protein (PGK pra-dialisis)", ind: "Penyakit ginjal kronik stadium 3–5 belum dialisis", goal: "Memperlambat penurunan fungsi ginjal, mengurangi uremia, mempertahankan status gizi", menu: "rp",
		syarat: ["Protein 0,6–0,8 g/kg BB ideal/hari (KDOQI 2020: 0,55–0,6; dengan ketoanalog 0,28–0,43)", "≥ 50% protein bernilai biologis tinggi (telur, ikan, ayam, susu)", "Energi cukup 30–35 kkal/kg agar protein tidak dipakai sebagai energi", "Natrium < 2.300 mg; kalium & fosfor dibatasi bila tinggi di lab", "Cairan = urin 24 jam + 500 mL bila oliguria"], ok: ["Sumber energi: nasi, bihun, makaroni, roti, ubi, gula/madu secukupnya (bukan DM)", "Putih telur, ikan, ayam dalam porsi kecil", "Sayur & buah rendah kalium (labu siam, apel, semangka) bila K tinggi"], no: ["Lauk berlebihan, kacang-kacangan & olahannya berlebih", "Jeroan, minuman bersoda (fosfor)", "Buah tinggi kalium (pisang, alpukat, durian) saat hiperkalemia"] },
	{ id: "hd", t: "Diet hemodialisis", ind: "PGK stadium 5 dengan dialisis", goal: "Mengganti protein yang hilang saat dialisis, mencegah kelebihan cairan & kalium", syarat: ["Protein 1,0–1,2 g/kg BB/hari", "Energi 30–35 kkal/kg", "Cairan: urin 24 jam + 500–750 mL; kenaikan BB antar-dialisis ≤ 2–2,5 kg", "Kalium 2.000–3.000 mg, fosfor 800–1.000 mg, natrium 2.000 mg"], ok: ["Telur, ikan, ayam, daging tanpa lemak", "Sayur direbus & air rebusan dibuang (mengurangi kalium)"], no: ["Air & kuah berlebihan", "Buah tinggi kalium, makanan asin, soda"] },
	{ id: "hati", t: "Diet hati (sirosis)", ind: "Sirosis hati, hepatitis kronik", goal: "Mencegah malnutrisi & sarkopenia, membantu regenerasi hati", syarat: ["Energi 30–35 kkal/kg; protein 1,2–1,5 g/kg (jangan dibatasi, termasuk pada ensefalopati)", "Makan sedikit-sering 4–6 kali + kudapan malam karbohidrat kompleks (late evening snack)", "Natrium < 2.000 mg bila asites", "Pertimbangkan BCAA bila intoleran protein"], ok: ["Protein nabati & susu/olahan susu, ikan, telur", "Nasi/roti/oat sebagai kudapan malam"], no: ["Alkohol", "Makanan asin bila asites", "Puasa lama"] },
	{ id: "lambung", t: "Diet lambung", ind: "Dispepsia, gastritis, tukak peptik, GERD", goal: "Mengurangi iritasi & sekresi asam lambung", menu: "lambung", syarat: ["Makan porsi kecil, sering (5–6 kali), teratur; kunyah perlahan", "Tekstur lunak bertahap (Lambung I saring → II lunak → III biasa)", "Tidak berbaring 2–3 jam setelah makan (GERD); makan malam ≥ 3 jam sebelum tidur"], ok: ["Nasi tim/bubur, roti, kentang", "Ikan, ayam, telur, tahu dikukus/direbus", "Sayur tidak berserat kasar, buah tidak asam (pepaya, pisang)"], no: ["Cabai, lada, cuka, makanan asam", "Kopi, teh kental, cokelat, soda, alkohol", "Gorengan, santan kental, makanan berlemak", "Merokok"] },
	{ id: "tktp", t: "Diet tinggi kalori tinggi protein (TKTP)", ind: "Malnutrisi, TB, HIV, luka bakar, pascaoperasi, kanker, infeksi berat", goal: "Memenuhi kebutuhan yang meningkat & mencegah katabolisme", menu: "tktp", syarat: ["Energi 35–45 kkal/kg BB/hari", "Protein 1,5–2,0 g/kg BB/hari (luka bakar luas hingga 2,5)", "Tambahan susu/makanan cair formula di antara makan utama", "Naikkan bertahap bila asupan lama kurang (waspada refeeding syndrome)"], ok: ["Telur, susu, ikan, ayam, daging, tempe, tahu dalam setiap makan", "Selingan padat energi: bubur kacang hijau, roti isi telur, susu"], no: ["Minuman tinggi volume rendah energi sebelum makan", "Pembatasan makanan tanpa indikasi"] },
	{ id: "purin", t: "Diet rendah purin (gout/hiperurisemia)", ind: "Artritis gout, hiperurisemia, batu asam urat", goal: "Menurunkan kadar asam urat & frekuensi serangan", menu: "purin", syarat: ["Purin 120–150 mg/hari (fase serangan)", "Cairan ≥ 2–2,5 L/hari bila tidak ada kontraindikasi", "Turunkan berat badan bertahap bila obesitas (jangan puasa drastis)"], ok: ["Nasi, roti, kentang, susu rendah lemak, telur", "Sebagian besar sayur & buah (purin sayur tidak meningkatkan risiko serangan)", "Tahu & tempe dalam porsi sedang"], no: ["Jeroan (hati, ginjal, otak, usus), kaldu daging pekat", "Sarden, kerang, cumi, udang, ikan teri berlebihan", "Alkohol (terutama bir), minuman tinggi fruktosa"] },
	{ id: "lemak", t: "Diet rendah lemak & kolesterol", ind: "Dislipidemia, penyakit jantung koroner, pascastroke", goal: "Menurunkan LDL & risiko kardiovaskular", syarat: ["Lemak 20–25% energi, lemak jenuh < 7%, kolesterol < 200 mg/hari", "Lemak trans dihindari; serat larut 10–25 g/hari", "Ikan berlemak (omega-3) 2 kali/minggu"], ok: ["Ikan, ayam tanpa kulit, tempe, tahu, kacang-kacangan", "Oat, kacang hijau, sayur & buah", "Minyak nabati tak jenuh secukupnya"], no: ["Jeroan, kulit ayam, lemak daging, santan kental", "Gorengan, margarin padat, makanan cepat saji", "Kuning telur berlebihan (≤ 1 butir/hari pada LDL tinggi)"] },
	{ id: "sisa", t: "Diet rendah sisa/serat", ind: "Persiapan kolonoskopi/operasi usus, diare berat, IBD fase akut, divertikulitis akut", goal: "Mengurangi volume feses & residu di usus", syarat: ["Serat < 10–15 g/hari, sementara", "Tekstur lunak, tanpa kulit & biji"], ok: ["Nasi putih/tim, roti putih, kentang tanpa kulit", "Ikan, ayam, telur, tahu", "Sari buah tanpa ampas, pisang matang"], no: ["Sayur berserat, kacang, biji-bijian utuh", "Buah berkulit/berbiji, susu bila intoleran laktosa"] },
	{ id: "serat", t: "Diet tinggi serat", ind: "Konstipasi, hemoroid, divertikulosis, dislipidemia, DM", goal: "Melunakkan & memperbanyak feses", syarat: ["Serat 25–35 g/hari, dinaikkan bertahap", "Cairan ≥ 2 L/hari, aktivitas fisik teratur"], ok: ["Beras merah, oat, roti gandum", "Sayur 3–5 porsi, buah 2–3 porsi utuh", "Kacang-kacangan, psilium"], no: ["Makanan olahan rendah serat sebagai makanan pokok"] },
	{ id: "hamil", t: "Gizi ibu hamil & menyusui", ind: "Kehamilan, menyusui", goal: "Kenaikan berat badan sesuai IMT pra-hamil, cegah anemia & KEK", syarat: ["Tambahan energi: TM1 +180, TM2–3 +300 kkal/hari; menyusui +330 (6 bln pertama)", "Protein tambahan +1 (TM1), +10 (TM2), +30 g (TM3) per hari (AKG 2019)", "Tablet tambah darah ≥ 90 tablet; asam folat sejak prakonsepsi", "Kenaikan BB: IMT < 18,5 → 12,5–18 kg; normal 11,5–16; lebih 7–11,5; obesitas 5–9 kg"], ok: ["Isi Piringku: ½ piring sayur & buah, ⅙ lauk, ⅓ makanan pokok", "Ikan (rendah merkuri), telur, kacang-kacangan, sayur hijau"], no: ["Daging/telur mentah, ikan tinggi merkuri", "Alkohol, rokok, jamu tanpa izin dokter"] },
];

// ------------------------------------------------------------------ template menu harian
type Meal = [string, [string, number?][]]; // [waktu, [[kode bahan, kali porsi]]]
interface Menu { id: string; t: string; target: string; meals: Meal[] }
const MENUS: Menu[] = [
	{ id: "dm", t: "Diabetes ± 1.700 kkal", target: "KH 50–55%, serat ≥ 25 g, gula tambahan 0", meals: [["Pagi (06.30)", [["nasimerah"], ["telur"], ["bayam"], ["minyak"], ["teh"]]], ["Selingan (09.30)", [["pepaya"]]], ["Siang (12.30)", [["nasimerah", 1.5], ["ikanbesar"], ["tempe"], ["sop"], ["minyak"]]], ["Selingan (15.30)", [["apel"], ["skim"]]], ["Malam (18.30)", [["nasimerah"], ["ayam"], ["tahu"], ["kangkung"]]]] },
	{ id: "rg", t: "Rendah garam (RG III) ± 1.800 kkal", target: "Na ≤ 1.200 mg dari bahan (masak tanpa garam/bumbu instan)", meals: [["Pagi", [["oat"], ["skim"], ["pisang"]]], ["Selingan", [["pepaya"]]], ["Siang", [["nasi"], ["ikanbesar"], ["tempe"], ["bayam"], ["minyak"]]], ["Selingan", [["kacang"]]], ["Malam", [["nasi"], ["ayam"], ["tahu"], ["sop"], ["minyak"]], ]] },
	{ id: "rp", t: "Rendah protein 40 g ± 1.800 kkal (BB 60 kg)", target: "Protein ± 0,6–0,7 g/kg; energi cukup dari karbohidrat & lemak", meals: [["Pagi", [["rotitawar"], ["putih"], ["minyak"], ["tehmanis"]]], ["Selingan", [["apel"]]], ["Siang", [["nasi150"], ["ikan"], ["labu"], ["minyak", 2]]], ["Selingan", [["semangka"], ["madu"]]], ["Malam", [["nasi150"], ["telur"], ["labu"], ["minyak", 2]]]] },
	{ id: "lambung", t: "Lambung (lunak) ± 1.700 kkal", target: "5–6 kali makan porsi kecil, tidak pedas/asam, tidak digoreng", meals: [["Pagi", [["bubur"], ["telur"], ["teh"]]], ["Selingan", [["pisang"], ["roti"]]], ["Siang", [["tim"], ["ikan"], ["tahu"], ["labu"]]], ["Selingan", [["pepaya"], ["skim"]]], ["Malam", [["tim"], ["ayam"], ["sop"]]], ["Sebelum tidur (≥ 3 jam)", [["roti"]]]] },
	{ id: "tktp", t: "TKTP ± 2.500 kkal, protein ± 100 g", target: "35–40 kkal/kg dan 1,5 g protein/kg untuk BB 60–65 kg", meals: [["Pagi", [["nasi150"], ["telur", 2], ["tempe"], ["sop"], ["minyak"]]], ["Selingan", [["susu"], ["roti"]]], ["Siang", [["nasi150"], ["ayam", 2], ["tahu"], ["bayam"], ["minyak"]]], ["Selingan", [["kacang"], ["susu"]]], ["Malam", [["nasi150"], ["ikanbesar"], ["tempe"], ["kangkung"]]], ["Kudapan malam", [["pisang"]]]] },
	{ id: "purin", t: "Rendah purin ± 1.900 kkal", target: "Lauk hewani 1–2 porsi kecil/hari, tanpa jeroan/seafood, cairan ≥ 2 L", meals: [["Pagi", [["nasi"], ["telur"], ["sop"], ["minyak"], ["teh"]]], ["Selingan", [["jeruk"]]], ["Siang", [["nasi150"], ["ayam"], ["tahu"], ["labu"], ["minyak"]]], ["Selingan", [["skim"], ["pisang"]]], ["Malam", [["nasi"], ["telur"], ["tempe"], ["bayam"], ["minyak"]]]] },
	{ id: "normal", t: "Gizi seimbang ± 2.000 kkal (Isi Piringku)", target: "½ piring sayur & buah, ⅓ makanan pokok, ⅙ lauk", meals: [["Pagi", [["nasi"], ["telur"], ["tempe"], ["sop"], ["minyak"]]], ["Selingan", [["pisang"]]], ["Siang", [["nasi150"], ["ikanbesar"], ["tahu"], ["kangkung"]]], ["Selingan", [["kacang"]]], ["Malam", [["nasi150"], ["ayam"], ["tempe"], ["bayam"], ["minyak"]]]] },
];

// ------------------------------------------------------------------ halaman
export function renderGiziKlinis(hub: HubView, el: HTMLElement) {
	const s = gk(hub); el.addClass("mp-k");
	pageHead(el, { icon: "salad", title: "Gizi klinis & diet", sub: "IMT (Asia-Pasifik, WHO, Kemenkes), berat badan ideal, kebutuhan energi, 12 diet medis lengkap dengan syaratnya, menu harian bergambar, serta susun menu & makanan sendiri dengan nilai gizi per item + ekspor PDF", color: "#16a34a" });
	tabs(el, [{ id: "imt", label: "IMT & BB ideal", icon: "scale" }, { id: "energi", label: "Kebutuhan energi", icon: "flame" }, { id: "diet", label: "Pilihan diet", icon: "list" }, { id: "menu", label: "Template menu", icon: "utensils" }, { id: "susun", label: "Susun menu sendiri", icon: "chef-hat" }, { id: "enteral", label: "Enteral & parenteral", icon: "droplets" }], s.tab, (id) => { s.tab = id; hub.plugin.requestSave(); hub.renderPage(); });
	const sv = () => hub.plugin.requestSave();
	if (s.tab === "imt" || s.tab === "energi") {
		const r = card(el, { title: "Data pasien", icon: "user" }).createDiv("mp-k-row mp-k-wrap");
		num(r, "Berat", s.w, (v) => { if (v > 0) { s.w = v; sv(); draw(); } }, { tetap: () => s.w, unit: "kg", w: "110px" });
		num(r, "Tinggi", s.h, (v) => { if (v > 0) { s.h = v; sv(); draw(); } }, { tetap: () => s.h, unit: "cm", w: "110px" });
		num(r, "Usia", s.age, (v) => { if (v > 0) { s.age = v; sv(); draw(); } }, { tetap: () => s.age, unit: "th", w: "100px" });
		seg(r, [["L", "Laki-laki"], ["P", "Perempuan"]], s.sex, (v) => { s.sex = v; sv(); draw(); }, "Jenis kelamin");
	}
	const body = el.createDiv();
	const draw = () => { body.empty(); if (s.tab === "susun") return renderMenuku(hub, body); if (s.tab === "enteral") return enteral(hub, body); ({ imt, energi, diet, menu } as Record<string, (h: HubView, e: HTMLElement, s: GK) => void>)[s.tab](hub, body, s); };
	draw();
	note(el, "Nilai gizi adalah perkiraan per porsi (TKPI). Untuk pasien dengan penyakit berat, susun diet bersama ahli gizi (dietisien).", "slate");
}

function bmiClass(b: number): { asia: [string, Tone]; who: string; kem: string } {
	const asia: [string, Tone] = b < 18.5 ? ["Berat badan kurang", "amber"] : b < 23 ? ["Normal", "green"] : b < 25 ? ["Berat badan lebih (berisiko)", "amber"] : b < 30 ? ["Obesitas I", "red"] : ["Obesitas II", "red"];
	const who = b < 16 ? "Kurus berat (thinness III)" : b < 17 ? "Kurus sedang (II)" : b < 18.5 ? "Kurus ringan (I)" : b < 25 ? "Normal" : b < 30 ? "Pra-obesitas" : b < 35 ? "Obesitas kelas I" : b < 40 ? "Obesitas kelas II" : "Obesitas kelas III";
	const kem = b < 17 ? "Kurus (kekurangan BB tingkat berat)" : b < 18.5 ? "Kurus (tingkat ringan)" : b <= 25 ? "Normal" : b <= 27 ? "Gemuk (kelebihan BB tingkat ringan)" : "Obesitas (kelebihan BB tingkat berat)";
	return { asia, who, kem };
}
function imt(hub: HubView, el: HTMLElement, s: GK) {
	const m = s.h / 100; const b = s.w / (m * m); const c = bmiClass(b);
	const broca = (s.sex === "L" ? s.h < 160 : s.h < 150) ? s.h - 100 : (s.h - 100) * 0.9;
	const g = grid(el, 200);
	result(g, { label: "IMT", value: fmtN(b, 1), unit: "kg/m²", sub: `Asia-Pasifik: ${c.asia[0]}`, tone: c.asia[1], big: true });
	result(g, { label: "BB ideal (Broca modifikasi)", value: fmtN(broca, 1), unit: "kg", sub: `Rentang ±10%: ${fmtN(broca * 0.9, 1)}–${fmtN(broca * 1.1, 1)} kg` });
	result(g, { label: "BB untuk IMT normal Asia", value: `${fmtN(18.5 * m * m, 1)}–${fmtN(22.9 * m * m, 1)}`, unit: "kg", sub: "IMT 18,5–22,9" });
	table(el, ["Klasifikasi", "Kategori pasien", "Batas"], [["Asia-Pasifik (WHO 2000/2004)", c.asia[0], "< 18,5 kurang · 18,5–22,9 normal · 23–24,9 lebih · 25–29,9 obesitas I · ≥ 30 obesitas II"], ["WHO global", c.who, "< 18,5 kurus · 18,5–24,9 normal · 25–29,9 pra-obesitas · ≥ 30 obesitas"], ["Kemenkes RI", c.kem, "< 17 · 17–18,4 · 18,5–25 · 25,1–27 · > 27"]]);
	const lp = card(el, { title: "Lingkar perut (obesitas sentral)", icon: "ruler" }); lp.createDiv({ text: "Asia: pria ≥ 90 cm, wanita ≥ 80 cm → risiko kardiometabolik meningkat walau IMT normal. Ukur di pertengahan krista iliaka dan iga terbawah, akhir ekspirasi." });
}
function energi(hub: HubView, el: HTMLElement, s: GK) {
	const sv = () => hub.plugin.requestSave();
	const r = el.createDiv("mp-k-row mp-k-wrap");
	select(r, "Aktivitas", [["1.2", "Tirah baring (×1,2)"], ["1.3", "Ringan / rawat jalan (×1,3)"], ["1.5", "Sedang (×1,5)"], ["1.7", "Berat (×1,7)"]], s.act, (v) => { s.act = v; sv(); hub.renderPage(); });
	select(r, "Faktor stres", [["1.0", "Tidak ada (×1,0)"], ["1.2", "Operasi minor / infeksi ringan (×1,2)"], ["1.35", "Trauma / operasi mayor (×1,35)"], ["1.5", "Sepsis (×1,5)"], ["1.8", "Luka bakar luas (×1,8–2,0)"]], s.stress, (v) => { s.stress = v; sv(); hub.renderPage(); });
	const hb = s.sex === "L" ? 88.362 + 13.397 * s.w + 4.799 * s.h - 5.677 * s.age : 447.593 + 9.247 * s.w + 3.098 * s.h - 4.33 * s.age;
	const mf = 10 * s.w + 6.25 * s.h - 5 * s.age + (s.sex === "L" ? 5 : -161);
	const tee = mf * +s.act * +s.stress;
	const g = grid(el, 200);
	result(g, { label: "BMR Mifflin-St Jeor", value: fmtN(mf, 0), unit: "kkal/hari", sub: "Paling akurat untuk dewasa" });
	result(g, { label: "BMR Harris-Benedict revisi", value: fmtN(hb, 0), unit: "kkal/hari" });
	result(g, { label: "Total kebutuhan energi", value: fmtN(tee, 0), unit: "kkal/hari", sub: `BMR × aktivitas ${s.act} × stres ${s.stress}`, tone: "green", big: true });
	// PERKENI
	const m = s.h / 100; const bmi = s.w / (m * m);
	const bbi = (s.sex === "L" ? s.h < 160 : s.h < 150) ? s.h - 100 : (s.h - 100) * 0.9;
	const basal = bbi * (s.sex === "L" ? 30 : 25);
	const ageCut = s.age >= 70 ? 0.2 : s.age >= 60 ? 0.1 : s.age >= 40 ? 0.05 : 0;
	const actAdd = { "1.2": 0.1, "1.3": 0.2, "1.5": 0.3, "1.7": 0.4 }[s.act] ?? 0.2;
	const wAdj = bmi >= 25 ? -0.2 : bmi < 18.5 ? 0.2 : 0;
	const dm = basal * (1 - ageCut + actAdd + wAdj);
	const p = card(el, { title: "Kebutuhan kalori diabetes (PERKENI 2021)", icon: "droplet", tone: "blue" });
	table(p, ["Komponen", "Nilai"], [["BB ideal", `${fmtN(bbi, 1)} kg`], ["Kalori basal", `${fmtN(basal, 0)} kkal (${s.sex === "L" ? "30" : "25"} kkal/kg BBI)`], ["Koreksi usia", ageCut ? `−${ageCut * 100}%` : "0%"], ["Aktivitas", `+${actAdd * 100}%`], ["Status gizi", wAdj ? `${wAdj > 0 ? "+" : ""}${wAdj * 100}% (IMT ${fmtN(bmi, 1)})` : "0%"], ["Total", `${fmtN(dm, 0)} kkal/hari (minimal 1.000 wanita / 1.200 pria)`]]);
	const k = card(el, { title: "Pembagian makronutrien dari total energi", icon: "pie-chart" });
	const E = tee;
	table(k, ["Zat gizi", "Proporsi", "Per hari"], [["Karbohidrat", "50–60%", `${fmtN((E * 0.5) / 4, 0)}–${fmtN((E * 0.6) / 4, 0)} g`], ["Protein", "15–20% (atau 0,8–1 g/kg)", `${fmtN((E * 0.15) / 4, 0)}–${fmtN((E * 0.2) / 4, 0)} g`], ["Lemak", "20–30%", `${fmtN((E * 0.2) / 9, 0)}–${fmtN((E * 0.3) / 9, 0)} g`], ["Serat", "25–35 g", "—"], ["Natrium", "< 2.000–2.300 mg", "≈ 1 sdt garam"]]);
}
function diet(hub: HubView, el: HTMLElement, s: GK) {
	const list = el.createDiv("mp-k-chips");
	for (const d of DIETS) { const b = list.createEl("button", { cls: "mp-k-chip" + (s.diet === d.id ? " is-on" : ""), text: d.t }); b.onclick = () => { s.diet = d.id; hub.plugin.requestSave(); hub.renderPage(); }; }
	const d = DIETS.find((x) => x.id === s.diet) ?? DIETS[0];
	const c = card(el, { title: d.t, icon: "clipboard-list" });
	table(c, ["", ""], [["Indikasi", d.ind], ["Tujuan", d.goal]]);
	const sy = card(el, { title: "Syarat diet", icon: "list-checks" }); bullets(sy, d.syarat);
	const g = grid(el, 260);
	const ok = card(g, { title: "Dianjurkan", icon: "check", tone: "green" }); bullets(ok, d.ok);
	const no = card(g, { title: "Dibatasi / dihindari", icon: "x", tone: "red" }); bullets(no, d.no);
	if (d.menu) { const r = el.createDiv("mp-k-row"); btn(r, "Lihat contoh menu harian", "arrow-right", () => { s.menu = d.menu!; s.tab = "menu"; hub.plugin.requestSave(); hub.renderPage(); }, "primary"); }
}
function menu(hub: HubView, el: HTMLElement, s: GK) {
	const r = el.createDiv("mp-k-chips");
	for (const m of MENUS) { const b = r.createEl("button", { cls: "mp-k-chip" + (s.menu === m.id ? " is-on" : ""), text: m.t }); b.onclick = () => { s.menu = m.id; hub.plugin.requestSave(); hub.renderPage(); }; }
	const m = MENUS.find((x) => x.id === s.menu) ?? MENUS[0];
	const tot = [0, 0, 0, 0, 0, 0];
	const wrap = el.createDiv("mp-food-day");
	for (const [when, items] of m.meals) {
		const sec = wrap.createDiv("mp-food-meal");
		const sub = [0, 0, 0, 0, 0, 0];
		const h = sec.createDiv("mp-food-mh");
		const list = sec.createDiv("mp-food-list");
		for (const [code, k = 1] of items) {
			const f = FOOD[code]; if (!f) continue;
			const it = list.createDiv("mp-food-it");
			foodArt(it, f[2]);
			const tx = it.createDiv("mp-food-tx");
			tx.createDiv({ cls: "mp-strong", text: f[0] }); tx.createDiv({ cls: "mp-k-muted", text: k !== 1 ? `${fmtN(k, 1)} × ${f[1]}` : f[1] });
			const v = [f[3], f[4], f[5], f[6], f[7], f[8]].map((x) => x * k);
			tx.createDiv({ cls: "mp-food-nut", text: `${fmtN(v[0], 0)} kkal · KH ${fmtN(v[1], 0)} g · P ${fmtN(v[2], 1)} g · L ${fmtN(v[3], 1)} g · serat ${fmtN(v[4], 1)} g · Na ${fmtN(v[5], 0)} mg` });
			v.forEach((x, i) => { sub[i] += x; tot[i] += x; });
		}
		h.createSpan({ cls: "mp-strong", text: when }); h.createSpan({ cls: "mp-food-kk", text: `${fmtN(sub[0], 0)} kkal` });
	}
	const E = tot[0] || 1;
	const g = grid(el, 150);
	result(g, { label: "Energi", value: fmtN(tot[0], 0), unit: "kkal", tone: "green", big: true });
	result(g, { label: "Karbohidrat", value: fmtN(tot[1], 0), unit: "g", sub: `${fmtN((tot[1] * 4 * 100) / E, 0)}% energi` });
	result(g, { label: "Protein", value: fmtN(tot[2], 0), unit: "g", sub: `${fmtN((tot[2] * 4 * 100) / E, 0)}% energi` });
	result(g, { label: "Lemak", value: fmtN(tot[3], 0), unit: "g", sub: `${fmtN((tot[3] * 9 * 100) / E, 0)}% energi` });
	result(g, { label: "Serat", value: fmtN(tot[4], 0), unit: "g" });
	result(g, { label: "Natrium (bahan)", value: fmtN(tot[5], 0), unit: "mg", sub: "Belum termasuk garam dapur/bumbu" });
	alertBox(el, "blue", `Target menu: ${m.t}`, m.target);
	if (m.id === "rp") note(el, "Protein disesuaikan BB ideal pasien: kurangi/tambah lauk hewani setengah porsi untuk tiap selisih ± 4 g protein.", "slate");
}
/** 3.8: diet medis + contoh menu harian, untuk tab "Diet medis" di hub Gizi Klinik. */
export function renderDietMedis(hub: HubView, el: HTMLElement) {
	const s = gk(hub); el.addClass("mp-k");
	if (s.tab !== "menu") s.tab = "diet";
	seg(el, [["diet", "📋 12 diet medis & syaratnya"], ["menu", "🍱 Contoh menu harian bergambar"]], s.tab, (v) => { s.tab = v; hub.plugin.requestSave(); hub.renderPage(); });
	const body = el.createDiv();
	if (s.tab === "menu") menu(hub, body, s); else diet(hub, body, s);
	note(el, "Nilai gizi adalah perkiraan per porsi (TKPI). Untuk pasien dengan penyakit berat, susun diet bersama ahli gizi (dietisien).", "slate");
}
export const _gk = { FOOD, MENUS, DIETS, bmiClass };
