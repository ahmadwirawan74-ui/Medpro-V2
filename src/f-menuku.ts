/**
 * MedPro 2.2 — Gizi klinis: "Susun menu sendiri".
 * - Menu harian saya: susun menu per waktu makan dari ± 110 bahan/makanan Indonesia, lihat nilai gizi tiap item,
 *   subtotal per waktu makan, total sehari vs target, distribusi makronutrien; ekspor PDF.
 * - Makanan buatan saya: racik makanan/resep dari beberapa bahan, nilai gizi per bahan, total & per porsi; hasilnya
 *   bisa dipakai di menu harian; ekspor PDF.
 * - Daftar bahan & nilai gizi: daftar lengkap nilai gizi per porsi (bisa dicari, difilter, ditambah bahan sendiri); ekspor PDF.
 * Nilai gizi: perkiraan per porsi dari Tabel Komposisi Pangan Indonesia (TKPI, Kemenkes) dan USDA FoodData Central
 * untuk makanan olahan/siap saji; nilai sebenarnya bergantung pada resep, merek, cara masak, dan ukuran porsi.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { foodArt, _gk } from "./f-giziklinis";
import { alertBox, btn, fmtN, grid, meter, note, pdfBuild, pdfSave, result, seg, store, type PdfBlock } from "./kit";
import { tanya } from "./ui/ds";

// ------------------------------------------------------------------ basis data bahan makanan (nilai per 1 porsi)
export type Cat = "pokok" | "hewani" | "nabati" | "sayur" | "buah" | "susu" | "lemak" | "minum" | "jajan" | "saya";
export const CATS: [Cat, string][] = [["pokok", "Makanan pokok"], ["hewani", "Lauk hewani"], ["nabati", "Lauk nabati"], ["sayur", "Sayur"], ["buah", "Buah"], ["susu", "Susu & olahan"], ["lemak", "Minyak & lemak"], ["minum", "Gula & minuman"], ["jajan", "Jajanan & siap saji"], ["saya", "Buatan saya"]];
/** [nama, kategori, URT, gram/porsi, gambar, kkal, KH g, protein g, lemak g, serat g, natrium mg] */
type D = [string, Cat, string, number, string, number, number, number, number, number, number];
export const DB: Record<string, D> = {
	nasi: ["Nasi putih", "pokok", "¾ gelas", 100, "nasi", 180, 39.8, 3.0, 0.3, 0.2, 1],
	nasimerah: ["Nasi merah", "pokok", "¾ gelas", 100, "nasimerah", 149, 32.5, 2.8, 0.4, 0.3, 2],
	nasiuduk: ["Nasi uduk", "pokok", "¾ gelas", 100, "nasi", 220, 34, 3.5, 7.5, 0.5, 200],
	nasigoreng: ["Nasi goreng", "pokok", "1 piring", 200, "nasimerah", 400, 56, 10, 15, 1.5, 900],
	tim: ["Nasi tim", "pokok", "1 mangkuk", 200, "bubur", 180, 39.6, 3.2, 0.4, 0.4, 2],
	bubur: ["Bubur beras polos", "pokok", "1 mangkuk", 200, "bubur", 144, 31.6, 2.4, 0.2, 0.4, 2],
	buburayam: ["Bubur ayam lengkap", "pokok", "1 mangkuk", 300, "bubur", 285, 39, 12, 9, 1, 750],
	lontong: ["Lontong / ketupat", "pokok", "1 buah sedang", 100, "nasi", 144, 31.7, 2.3, 0.6, 0.3, 2],
	mikuning: ["Mi kuning rebus", "pokok", "1 gelas", 100, "bubur", 138, 25, 4.5, 2, 1.2, 5],
	bihun: ["Bihun rebus", "pokok", "1 gelas", 100, "bubur", 108, 24, 1.8, 0.2, 1, 19],
	migoreng: ["Mi instan goreng (dengan bumbu)", "pokok", "1 bungkus", 85, "bubur", 390, 54, 8, 16, 2, 1100],
	mikuah: ["Mi instan kuah (dengan bumbu)", "pokok", "1 bungkus", 75, "sop", 350, 50, 7, 13.5, 2, 1500],
	roti: ["Roti gandum utuh", "pokok", "2 lembar", 50, "roti", 124, 21.5, 5, 1.7, 3.5, 225],
	rotitawar: ["Roti tawar putih", "pokok", "2 lembar", 50, "roti", 133, 24.5, 4.4, 1.7, 1.2, 245],
	oat: ["Oatmeal (berat kering)", "pokok", "4 sdm", 40, "oat", 156, 26.5, 6.8, 2.8, 4.2, 1],
	sereal: ["Sereal jagung (cornflakes)", "pokok", "1 mangkuk kecil", 30, "oat", 107, 25, 2.3, 0.1, 1, 220],
	kentang: ["Kentang rebus", "pokok", "1½ buah sedang", 150, "kentang", 130, 30, 2.9, 0.2, 2.7, 6],
	ubi: ["Ubi jalar rebus", "pokok", "1 buah sedang", 100, "ubi", 119, 28, 1.4, 0.4, 3.0, 9],
	singkong: ["Singkong rebus", "pokok", "1 potong", 100, "ubi", 146, 35, 1.2, 0.3, 1.5, 10],
	jagung: ["Jagung rebus (pipilan)", "pokok", "1 tongkol sedang", 100, "kacang", 96, 21, 3.4, 1.5, 2.4, 1],
	biskuit: ["Biskuit marie", "pokok", "4 keping", 30, "roti", 132, 22, 2.1, 3.9, 0.6, 120],

	ayamdada: ["Ayam dada tanpa kulit, rebus/panggang", "hewani", "1 potong sedang", 50, "ayam", 83, 0, 15.5, 1.8, 0, 37],
	ayamgoreng: ["Ayam goreng (paha, dengan kulit)", "hewani", "1 potong", 80, "ayam", 208, 3, 21, 12.8, 0, 240],
	ayamtepung: ["Ayam goreng tepung (fried chicken)", "hewani", "1 potong", 110, "ayam", 320, 11, 24, 20, 0.5, 660],
	telur: ["Telur ayam rebus", "hewani", "1 butir", 55, "telur", 85, 0.6, 6.9, 5.8, 0, 68],
	telurgoreng: ["Telur ceplok / dadar", "hewani", "1 butir", 55, "telur", 108, 0.4, 7.5, 8.3, 0, 114],
	puyuh: ["Telur puyuh rebus", "hewani", "5 butir", 50, "telur", 79, 0.2, 6.5, 5.5, 0, 70],
	putih: ["Putih telur rebus", "hewani", "2 butir", 66, "putih", 34, 0.5, 7.2, 0.1, 0, 110],
	kembung: ["Ikan kembung kukus/pepes", "hewani", "1 potong sedang", 50, "ikan", 63, 0, 11, 2, 0, 35],
	nila: ["Ikan nila kukus/bakar", "hewani", "1 potong", 75, "ikan", 96, 0, 19.7, 2, 0, 42],
	lele: ["Ikan lele goreng", "hewani", "1 ekor sedang", 75, "ikan", 173, 0, 13.5, 13, 0, 60],
	bandeng: ["Ikan bandeng kukus/presto", "hewani", "1 potong", 50, "ikan", 65, 0, 10, 2.4, 0, 40],
	tongkol: ["Ikan tongkol/tuna rebus", "hewani", "1 potong", 50, "ikan", 59, 0, 12.5, 0.8, 0, 25],
	sarden: ["Sarden kaleng saus tomat", "hewani", "1 potong", 50, "ikan", 93, 0.4, 10.5, 5.2, 0, 207],
	ikanasin: ["Ikan asin goreng", "hewani", "1 potong", 15, "ikan", 50, 0, 7.5, 2, 0, 375],
	udang: ["Udang rebus", "hewani", "5 ekor sedang", 50, "ikan", 50, 0.1, 12, 0.2, 0, 56],
	daging: ["Daging sapi tanpa lemak, rebus", "hewani", "1 potong", 50, "daging", 100, 0, 14, 4.8, 0, 30],
	rendang: ["Rendang daging", "hewani", "1 potong", 50, "daging", 135, 3, 11, 9, 0.5, 225],
	hati: ["Hati ayam rebus", "hewani", "1 buah", 30, "daging", 50, 0.3, 7.4, 2, 0, 23],
	bakso: ["Bakso sapi", "hewani", "5 butir", 75, "daging", 143, 9, 9, 7.5, 0.3, 450],
	sosis: ["Sosis sapi", "hewani", "1 batang", 40, "daging", 120, 1.2, 4.8, 10.8, 0, 360],

	tempe: ["Tempe kukus/bacem", "nabati", "2 potong sedang", 50, "tempe", 100, 6.8, 10.4, 4.4, 0.7, 5],
	tempegoreng: ["Tempe goreng", "nabati", "2 potong sedang", 50, "tempe", 170, 6, 10, 12, 0.8, 10],
	tahu: ["Tahu kukus", "nabati", "1 potong besar", 100, "tahu", 80, 0.8, 10.9, 4.7, 0.1, 2],
	tahugoreng: ["Tahu goreng", "nabati", "1 potong", 50, "tahu", 100, 2.5, 7, 7, 0.3, 8],
	kacanghijau: ["Kacang hijau rebus (tanpa gula/santan)", "nabati", "½ gelas", 100, "kacang", 105, 19, 7, 0.4, 7.6, 2],
	kacangmerah: ["Kacang merah rebus", "nabati", "½ gelas", 100, "kacang", 127, 22.8, 8.7, 0.5, 6.4, 2],
	kacangtanah: ["Kacang tanah sangrai", "nabati", "1 sdm", 15, "kacang", 88, 3.2, 3.6, 7.4, 1.2, 1],
	edamame: ["Edamame rebus", "nabati", "1 mangkuk kecil", 100, "kacang", 121, 8.9, 11.9, 5.2, 5.2, 6],

	bayam: ["Bayam rebus / bening", "sayur", "1 mangkuk", 100, "sayur", 23, 3.8, 3.0, 0.3, 2.4, 70],
	kangkung: ["Tumis kangkung (1 sdt minyak)", "sayur", "1 mangkuk", 100, "sayur", 73, 5.4, 3.0, 5.3, 2.5, 49],
	brokoli: ["Brokoli rebus", "sayur", "1 mangkuk", 100, "sayur", 35, 7.2, 2.4, 0.4, 3.3, 41],
	wortel: ["Wortel rebus", "sayur", "1 mangkuk", 100, "sop", 35, 8.2, 0.8, 0.2, 3.0, 58],
	kol: ["Kubis rebus", "sayur", "1 mangkuk", 100, "sayur", 23, 5.5, 1.3, 0.1, 1.9, 8],
	sop: ["Sayur sop (wortel, kol, buncis)", "sayur", "1 mangkuk", 100, "sop", 30, 6.0, 1.2, 0.3, 2.0, 30],
	asem: ["Sayur asem", "sayur", "1 mangkuk", 150, "sop", 44, 8, 1.8, 0.6, 2.7, 300],
	lodeh: ["Sayur lodeh (santan)", "sayur", "1 mangkuk", 150, "sop", 128, 9, 3, 9, 3, 375],
	capcay: ["Capcay", "sayur", "1 mangkuk", 150, "sayur", 105, 9, 4.5, 6, 3, 450],
	labu: ["Labu siam / oyong rebus", "sayur", "1 mangkuk", 100, "sop", 24, 5.1, 0.6, 0.5, 2.8, 1],
	tomat: ["Tomat segar", "sayur", "1 buah sedang", 100, "apel", 18, 3.9, 0.9, 0.2, 1.2, 5],
	timun: ["Mentimun", "sayur", "1 buah kecil", 100, "sayur", 15, 3.6, 0.7, 0.1, 0.5, 2],
	gado: ["Gado-gado dengan bumbu kacang", "sayur", "1 piring", 250, "sayur", 350, 25, 15, 22.5, 7.5, 750],

	pisang: ["Pisang ambon", "buah", "1 buah sedang", 100, "pisang", 108, 24.3, 1.0, 0.8, 1.9, 1],
	pepaya: ["Pepaya", "buah", "1 potong", 150, "pepaya", 69, 18.3, 0.8, 0, 2.4, 6],
	jeruk: ["Jeruk manis", "buah", "2 buah sedang", 150, "jeruk", 68, 16.8, 1.4, 0.3, 2.1, 2],
	apel: ["Apel", "buah", "1 buah kecil", 100, "apel", 58, 14.9, 0.3, 0.4, 2.6, 1],
	semangka: ["Semangka", "buah", "1 potong", 180, "semangka", 50, 12.4, 0.9, 0.4, 0.7, 2],
	mangga: ["Mangga", "buah", "½ buah sedang", 100, "pepaya", 60, 15, 0.8, 0.4, 1.6, 1],
	melon: ["Melon", "buah", "1 potong", 150, "semangka", 51, 12.3, 1.2, 0.3, 1.4, 24],
	salak: ["Salak", "buah", "2 buah sedang", 65, "ubi", 50, 13.6, 0.3, 0, 0.3, 1],
	jambu: ["Jambu biji", "buah", "1 buah sedang", 100, "apel", 68, 14.3, 2.6, 1, 5.4, 2],
	alpukat: ["Alpukat", "buah", "½ buah", 60, "apel", 96, 5.1, 1.2, 8.8, 4, 4],
	anggur: ["Anggur", "buah", "10 buah", 50, "jeruk", 35, 9, 0.4, 0.1, 0.5, 1],
	nanas: ["Nanas", "buah", "1 potong", 100, "pepaya", 50, 13, 0.5, 0.1, 1.4, 1],
	kurma: ["Kurma kering", "buah", "3 butir", 25, "ubi", 70, 18.8, 0.6, 0.1, 2, 1],

	susu: ["Susu sapi full cream", "susu", "1 gelas (200 mL)", 200, "susu", 122, 8.6, 6.4, 7.0, 0, 86],
	skim: ["Susu skim / rendah lemak", "susu", "1 gelas (200 mL)", 200, "susu", 72, 10, 7.0, 0.2, 0, 100],
	skm: ["Susu kental manis", "susu", "1 sdm", 20, "susu", 64, 10.8, 1.6, 1.7, 0, 25],
	yogurt: ["Yogurt plain", "susu", "1 cup", 150, "susu", 92, 7, 5.3, 5, 0, 69],
	keju: ["Keju lembaran olahan", "susu", "1 lembar", 20, "tahu", 70, 1, 3.6, 5.6, 0, 300],
	susukedelai: ["Susu kedelai manis", "susu", "1 gelas (200 mL)", 200, "susu", 108, 12.6, 6.6, 3.6, 1.2, 102],

	minyak: ["Minyak sayur", "lemak", "1 sdt", 5, "minyak", 45, 0, 0, 5, 0, 0],
	santan: ["Santan kental", "lemak", "¼ gelas", 50, "susu", 115, 2.8, 1.2, 12, 0, 8],
	margarin: ["Margarin", "lemak", "1 sdt", 5, "minyak", 36, 0, 0, 4, 0, 40],
	mayones: ["Mayones", "lemak", "1 sdm", 15, "minyak", 100, 0.1, 0.1, 11, 0, 95],

	gula: ["Gula pasir", "minum", "1 sdm", 12, "putih", 46, 12, 0, 0, 0, 0],
	madu: ["Madu", "minum", "1 sdm", 15, "minyak", 46, 12.4, 0, 0, 0, 1],
	air: ["Air putih", "minum", "1 gelas (250 mL)", 250, "teh", 0, 0, 0, 0, 0, 0],
	teh: ["Teh tawar", "minum", "1 gelas", 250, "teh", 2, 0.4, 0, 0, 0, 2],
	tehmanis: ["Teh manis (gula 1 sdm)", "minum", "1 gelas", 250, "teh", 48, 12.4, 0, 0, 0, 2],
	esteh: ["Es teh manis (gula 2 sdm)", "minum", "1 gelas besar", 300, "teh", 94, 24, 0, 0, 0, 3],
	kopi: ["Kopi hitam tanpa gula", "minum", "1 cangkir", 150, "teh", 2, 0, 0.3, 0, 0, 5],
	kopisachet: ["Kopi susu sachet 3-in-1", "minum", "1 sachet", 20, "teh", 90, 14, 1, 3.5, 0, 50],
	soda: ["Minuman bersoda (cola)", "minum", "1 kaleng (330 mL)", 330, "teh", 139, 35, 0, 0, 0, 15],
	jus: ["Jus jeruk tanpa gula", "minum", "1 gelas (200 mL)", 200, "jeruk", 90, 20.8, 1.4, 0.4, 0.4, 2],
	boba: ["Milk tea boba", "minum", "1 cup (500 mL)", 500, "susu", 350, 60, 3, 10, 0.5, 100],

	bakwan: ["Bakwan sayur goreng", "jajan", "1 buah", 40, "tempe", 112, 12, 2.4, 6, 0.8, 120],
	pisgor: ["Pisang goreng", "jajan", "1 buah", 75, "pisang", 173, 25, 1.5, 7.5, 1.5, 38],
	martabakmanis: ["Martabak manis", "jajan", "1 potong", 75, "roti", 263, 37.5, 5.3, 9.8, 0.8, 188],
	martabaktelur: ["Martabak telur", "jajan", "1 potong", 50, "tempe", 125, 10, 5, 7.5, 0.5, 200],
	siomay: ["Siomay bumbu kacang", "jajan", "1 porsi", 200, "tahu", 300, 30, 18, 12, 2, 800],
	sate: ["Sate ayam + bumbu kacang", "jajan", "10 tusuk", 150, "ayam", 390, 15, 33, 22.5, 1.5, 900],
	soto: ["Soto ayam (tanpa nasi)", "jajan", "1 mangkuk", 300, "sop", 150, 6, 15, 7.5, 1, 900],
	baksokuah: ["Bakso kuah + mi", "jajan", "1 mangkuk", 350, "sop", 280, 31.5, 15.8, 10.5, 1.5, 1225],
	mieayam: ["Mi ayam", "jajan", "1 mangkuk", 300, "bubur", 420, 54, 18, 15, 2, 900],
	burger: ["Burger daging", "jajan", "1 buah", 110, "roti", 279, 33, 14.3, 10.2, 1.5, 543],
	kentanggoreng: ["Kentang goreng", "jajan", "1 porsi sedang", 110, "kentang", 343, 45, 3.7, 16.5, 4, 231],
	pizza: ["Pizza keju", "jajan", "1 potong", 100, "roti", 266, 33, 11, 10, 2.3, 600],
	donat: ["Donat gula", "jajan", "1 buah", 50, "roti", 211, 25.5, 2.5, 11, 0.7, 165],
	keripik: ["Keripik kentang", "jajan", "1 bungkus kecil", 30, "kentang", 161, 16, 2.1, 10.5, 1.3, 158],
	cokelat: ["Cokelat susu batang", "jajan", "1 batang", 40, "daging", 214, 23.6, 3.1, 12, 1.4, 32],
	eskrim: ["Es krim", "jajan", "1 scoop", 60, "susu", 124, 14.4, 2.1, 6.6, 0.4, 48],
};
/** Kode bahan template menu (f-giziklinis) → [kode basis data, pengali]. */
const TPL_MAP: Record<string, [string, number]> = { nasi150: ["nasi", 1.5], ikan: ["kembung", 1], ikanbesar: ["nila", 1], ayam: ["ayamdada", 1], kacang: ["kacanghijau", 1] };

// ------------------------------------------------------------------ penyimpanan
interface It { f: string; q: number }
interface Meal { n: string; items: It[] }
interface Menu { id: string; name: string; who: string; target: number; prot: number; meals: Meal[]; ts: number }
interface Dish { id: string; name: string; porsi: number; urt: string; items: It[] }
interface Own { id: string; name: string; urt: string; g: number; v: number[] }
export interface MK { view: "menu" | "resep" | "daftar"; menus: Menu[]; cur: string; dishes: Dish[]; curD: string; own: Own[] }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const MEALS = ["Pagi", "Selingan pagi", "Siang", "Selingan sore", "Malam"];
export const newMenu = (name = "Menu saya"): Menu => ({ id: uid(), name, who: "", target: 1800, prot: 60, meals: MEALS.map((n) => ({ n, items: [] })), ts: Date.now() });
export const mk = (hub: HubView) => store<MK>(hub, "menuku", () => ({ view: "menu", menus: [], cur: "", dishes: [], curD: "", own: [] }));

export interface Food { id: string; name: string; cat: Cat; urt: string; g: number; art: string; v: number[] }
const N0 = () => [0, 0, 0, 0, 0, 0];
const add = (a: number[], b: number[], k = 1) => a.forEach((_, i) => (a[i] += b[i] * k));
function dishTotal(s: MK, d: Dish): number[] { const t = N0(); for (const it of d.items) { const f = food(s, it.f, false); if (f) add(t, f.v, it.q); } return t; }
export function food(s: MK, id: string, dishes = true): Food | null {
	if (id.startsWith("u:")) { const o = s.own.find((x) => "u:" + x.id === id); return o ? { id, name: o.name, cat: "saya", urt: o.urt, g: o.g, art: "nasi", v: o.v } : null; }
	if (id.startsWith("d:")) {
		if (!dishes) return null;
		const d = s.dishes.find((x) => "d:" + x.id === id); if (!d) return null;
		const t = dishTotal(s, d); const p = Math.max(1, d.porsi); const g = d.items.reduce((a, it) => a + (food(s, it.f, false)?.g ?? 0) * it.q, 0) / p;
		return { id, name: d.name || "Makanan tanpa nama", cat: "saya", urt: d.urt || "1 porsi", g, art: "sop", v: t.map((x) => x / p) };
	}
	const r = DB[id]; if (!r) return null;
	return { id, name: r[0], cat: r[1], urt: r[2], g: r[3], art: r[4], v: r.slice(5) as number[] };
}
export function allFoods(s: MK, dishes: boolean): Food[] {
	const out: Food[] = [];
	for (const id of Object.keys(DB)) out.push(food(s, id)!);
	for (const o of s.own) out.push(food(s, "u:" + o.id)!);
	if (dishes) for (const d of s.dishes) out.push(food(s, "d:" + d.id)!);
	return out.filter(Boolean);
}
const nutTx = (v: number[]) => `${fmtN(v[0], 0)} kkal · KH ${fmtN(v[1], 1)} g · P ${fmtN(v[2], 1)} g · L ${fmtN(v[3], 1)} g · serat ${fmtN(v[4], 1)} g · Na ${fmtN(v[5], 0)} mg`;
const porsiTx = (f: Food, q: number) => `${q !== 1 ? fmtN(q, 2) + " × " : ""}${f.urt}${f.g ? ` (${fmtN(f.g * q, 0)} g)` : ""}`;
const row6 = (v: number[]) => [fmtN(v[0], 0), fmtN(v[1], 1), fmtN(v[2], 1), fmtN(v[3], 1), fmtN(v[4], 1), fmtN(v[5], 0)];
const PDF_HEAD = ["Makanan", "Porsi", "Energi (kkal)", "KH (g)", "Protein (g)", "Lemak (g)", "Serat (g)", "Na (mg)"];
const PDF_W = [52, 40, 16, 15, 15, 15, 14, 15];
const tgl = () => new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// ------------------------------------------------------------------ UI bersama
const UI = { pick: "", q: "", cat: "" as Cat | "", dq: "", dcat: "" as Cat | "", form: false };
/** Saring + urutkan: nama yang diawali kata kunci lebih dulu, lalu awal kata, lalu mengandung. */
function search(L: Food[], q: string, cat: Cat | ""): Food[] {
	q = q.trim().toLowerCase();
	const r = L.filter((f) => (!cat || f.cat === cat) && (!q || f.name.toLowerCase().includes(q)));
	if (!q) return r;
	const rank = (f: Food) => { const n = f.name.toLowerCase(); return n.startsWith(q) ? 0 : new RegExp(`(^|[\\s(/])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(n) ? 1 : 2; };
	return r.map((f, i) => [f, rank(f), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]);
}
const pdfTx = (t: string) => t.replace(/(\d)([½¼¾⅓])/g, "$1 $2");
/** Pemilih bahan makanan: cari + filter kategori; klik untuk menambahkan. */
function picker(host: HTMLElement, s: MK, dishes: boolean, onPick: (id: string) => void, onClose: () => void) {
	const box = host.createDiv("mp-mk-pick");
	const top = box.createDiv("mp-mk-pick-top");
	const inp = top.createEl("input", { type: "search", cls: "mp-mk-in", attr: { placeholder: "Cari makanan… (mis. nasi, tempe, pisang)" } });
	inp.value = UI.q;
	const x = top.createEl("button", { cls: "mp-mk-x", text: "Tutup" }); x.onclick = onClose;
	const chips = box.createDiv("mp-k-chips mp-mk-chips");
	const res = box.createDiv("mp-mk-res");
	const drawChips = () => {
		chips.empty();
		for (const [c, l] of [["", "Semua"], ...CATS] as [Cat | "", string][]) { const b = chips.createEl("button", { cls: "mp-k-chip" + (UI.cat === c ? " is-on" : ""), text: l }); b.onclick = () => { UI.cat = c; drawChips(); drawRes(); }; }
	};
	const drawRes = () => {
		res.empty();
		const list = search(allFoods(s, dishes), UI.q, UI.cat);
		if (!list.length) res.createDiv({ cls: "mp-k-muted mp-mk-none", text: UI.cat === "saya" ? "Belum ada makanan buatan sendiri. Buat di bagian “Makanan buatan saya” atau tambah bahan manual di “Daftar bahan”." : "Tidak ditemukan. Tambahkan sebagai bahan sendiri di “Daftar bahan & nilai gizi”." });
		for (const f of list.slice(0, 60)) {
			const r = res.createEl("button", { cls: "mp-mk-ritem" });
			foodArt(r, f.art, 28);
			const t = r.createDiv("mp-mk-rtx"); t.createDiv({ cls: "mp-strong", text: f.name }); t.createDiv({ cls: "mp-k-muted", text: `${f.urt}${f.g ? ` · ${fmtN(f.g, 0)} g` : ""}` });
			r.createSpan({ cls: "mp-mk-rk", text: `${fmtN(f.v[0], 0)} kkal` });
			r.onclick = () => onPick(f.id);
		}
	};
	inp.oninput = () => { UI.q = inp.value; drawRes(); };
	drawChips(); drawRes();
	window.setTimeout(() => { if (window.innerWidth > 700) inp.focus(); }, 30);
}
/** Satu baris item makanan: gambar, nama, porsi, nilai gizi, kontrol jumlah porsi. */
function itemRow(host: HTMLElement, s: MK, it: It, onChange: () => void, onDel: () => void) {
	const f = food(s, it.f); const r = host.createDiv("mp-mk-row");
	if (!f) { r.createDiv({ cls: "mp-k-muted", text: "(bahan sudah dihapus)" }); const d = r.createEl("button", { cls: "mp-mk-del", text: "✕" }); d.onclick = onDel; return; }
	foodArt(r, f.art, 34);
	const t = r.createDiv("mp-mk-tx");
	t.createDiv({ cls: "mp-strong", text: f.name });
	t.createDiv({ cls: "mp-k-muted", text: porsiTx(f, it.q) });
	t.createDiv({ cls: "mp-food-nut", text: nutTx(f.v.map((x) => x * it.q)) });
	const c = r.createDiv("mp-mk-q");
	const mn = c.createEl("button", { cls: "mp-mk-qb", text: "−", attr: { "aria-label": "Kurangi porsi" } });
	const inp = c.createEl("input", { type: "number", cls: "mp-mk-qi", attr: { step: "0.25", min: "0.25", "aria-label": "Jumlah porsi" } }); inp.value = String(it.q);
	const pl = c.createEl("button", { cls: "mp-mk-qb", text: "+", attr: { "aria-label": "Tambah porsi" } });
	const del = c.createEl("button", { cls: "mp-mk-del", text: "✕", attr: { "aria-label": "Hapus" } });
	const set = (q: number) => { it.q = Math.max(0.25, Math.round(q * 4) / 4); onChange(); };
	mn.onclick = () => set(it.q - (it.q > 1 ? 0.5 : 0.25)); pl.onclick = () => set(it.q + (it.q >= 1 ? 0.5 : 0.25));
	inp.onchange = () => { const v = parseFloat(inp.value.replace(",", ".")); if (v > 0) set(v); };
	del.onclick = onDel;
}
function field(host: HTMLElement, label: string, val: string | number, on: (v: string) => void, o: { type?: string; w?: string; ph?: string } = {}) {
	const f = host.createDiv("mp-k-field"); if (o.w) f.style.setProperty("--w", o.w);
	f.createEl("label", { cls: "mp-k-label", text: label });
	const i = f.createDiv("mp-k-inbox").createEl("input", { type: o.type ?? "text", cls: "mp-k-in", attr: o.ph ? { placeholder: o.ph } : {} });
	i.value = String(val); i.onchange = () => on(i.value); return i;
}
function summary(host: HTMLElement, t: number[], target?: number, prot?: number) {
	const E = t[0] || 1;
	const g = grid(host, 140);
	result(g, { label: "Energi", value: fmtN(t[0], 0), unit: "kkal", tone: "green", big: true, sub: target ? `${fmtN((t[0] * 100) / target, 0)}% dari target ${fmtN(target, 0)}` : undefined });
	result(g, { label: "Karbohidrat", value: fmtN(t[1], 0), unit: "g", sub: `${fmtN((t[1] * 400) / E, 0)}% energi` });
	result(g, { label: "Protein", value: fmtN(t[2], 0), unit: "g", sub: `${fmtN((t[2] * 400) / E, 0)}% energi${prot ? ` · target ${fmtN(prot, 0)} g` : ""}` });
	result(g, { label: "Lemak", value: fmtN(t[3], 0), unit: "g", sub: `${fmtN((t[3] * 900) / E, 0)}% energi` });
	result(g, { label: "Serat", value: fmtN(t[4], 0), unit: "g", sub: "Anjuran 25–30 g/hari" });
	result(g, { label: "Natrium (bahan)", value: fmtN(t[5], 0), unit: "mg", sub: "Belum termasuk garam dapur", tone: t[5] > 2000 ? "red" : "" });
	if (target) meter(host, Math.min(1.3, t[0] / target) / 1.3, [[0.69, "amber"], [0.85, "green"], [1, "red"]], `Energi ${fmtN(t[0], 0)} / ${fmtN(target, 0)} kkal`);
	if (t[0] > 0) {
		const bar = host.createDiv("mp-mk-macro");
		for (const [k, mult, cls, lab] of [[1, 4, "kh", "KH"], [2, 4, "p", "Protein"], [3, 9, "l", "Lemak"]] as [number, number, string, string][]) {
			const pc = (t[k] * mult * 100) / E; const sp = bar.createDiv("mp-mk-mac-" + cls); sp.style.width = `${Math.max(0, pc)}%`; if (pc >= 9) sp.setText(`${lab} ${fmtN(pc, 0)}%`);
		}
	}
}

// ------------------------------------------------------------------ halaman utama
export function renderMenuku(hub: HubView, el: HTMLElement) {
	const s = mk(hub);
	if (!s.menus.length) { const m = newMenu(); s.menus.push(m); s.cur = m.id; }
	const sv = () => hub.plugin.requestSave();
	seg(el, [["menu", "Menu harian saya"], ["resep", "Makanan buatan saya"], ["daftar", "Daftar bahan & nilai gizi"]], s.view, (v) => { s.view = v; UI.pick = ""; sv(); draw(); }, "", "mp-mk-seg");
	const body = el.createDiv("mp-mk");
	const real = () => { body.empty(); (s.view === "menu" ? viewMenu : s.view === "resep" ? viewResep : viewDaftar)(hub, body, s, draw, sv); };
	// gambar ulang ditunda satu tick agar tidak bentrok dengan event blur/change yang sedang berjalan
	let pend = false; const draw = () => { if (pend) return; pend = true; window.setTimeout(() => { pend = false; if (body.isConnected) real(); }, 0); };
	real();
}

function viewMenu(hub: HubView, el: HTMLElement, s: MK, draw: () => void, sv: () => void) {
	const m = s.menus.find((x) => x.id === s.cur) ?? s.menus[0]; s.cur = m.id;
	const ch = () => { m.ts = Date.now(); sv(); draw(); };
	// pemilih & aksi menu
	const bar = el.createDiv("mp-mk-bar");
	const sel = bar.createEl("select", { cls: "mp-k-in mp-k-sel mp-mk-sel" });
	for (const x of s.menus) { const o = sel.createEl("option", { text: x.name || "Tanpa nama", value: x.id }); if (x.id === m.id) o.selected = true; }
	sel.onchange = () => { s.cur = sel.value; UI.pick = ""; sv(); draw(); };
	btn(bar, "Menu baru", "plus", () => { const n = newMenu(`Menu ${s.menus.length + 1}`); s.menus.push(n); s.cur = n.id; sv(); draw(); }, "soft");
	btn(bar, "Duplikat", "copy", () => { const n: Menu = JSON.parse(JSON.stringify(m)); n.id = uid(); n.name = m.name + " (salinan)"; s.menus.push(n); s.cur = n.id; sv(); draw(); }, "ghost");
	btn(bar, "Hapus", "trash-2", async () => { if (!await tanya(`Hapus menu “${m.name}”?`)) return; s.menus = s.menus.filter((x) => x.id !== m.id); if (!s.menus.length) s.menus.push(newMenu()); s.cur = s.menus[0].id; sv(); draw(); }, "ghost");

	const f = el.createDiv("mp-k-row mp-k-wrap mp-mk-fields");
	field(f, "Nama menu", m.name, (v) => { m.name = v.trim() || "Menu saya"; ch(); }, { w: "220px" });
	field(f, "Untuk (opsional)", m.who, (v) => { m.who = v; ch(); }, { w: "200px", ph: "nama pasien / keluarga" });
	field(f, "Target energi (kkal)", m.target, (v) => { const n = parseFloat(v); if (n > 0) { m.target = n; ch(); } }, { type: "number", w: "140px" });
	field(f, "Target protein (g)", m.prot, (v) => { const n = parseFloat(v); if (n >= 0) { m.prot = n; ch(); } }, { type: "number", w: "130px" });

	// isi dari template
	const tp = el.createDiv("mp-mk-tpl");
	tp.createSpan({ cls: "mp-k-muted", text: "Mulai dari template:" });
	const ts = tp.createEl("select", { cls: "mp-k-in mp-k-sel" }); ts.createEl("option", { text: "— pilih template diet —", value: "" });
	for (const t of _gk.MENUS) ts.createEl("option", { text: t.t, value: t.id });
	ts.onchange = async () => {
		const t = _gk.MENUS.find((x) => x.id === ts.value); if (!t) return;
		if (m.meals.some((x) => x.items.length) && !await tanya("Ganti isi menu saat ini dengan template?")) { ts.value = ""; return; }
		m.meals = t.meals.map(([n, items]) => ({ n, items: items.map(([c, k = 1]) => { const [id, mul] = TPL_MAP[c] ?? [c, 1]; return { f: id, q: k * mul }; }).filter((it) => DB[it.f]) }));
		const kk = /([\d.]+)\s*kkal/.exec(t.t.replace(/\./g, "")); if (kk) m.target = parseFloat(kk[1]);
		ch(); new Notice("Template dimuat — ubah porsi atau tambah makanan sesuai kebutuhan");
	};

	// waktu makan
	const day = N0();
	const wrap = el.createDiv("mp-mk-day");
	m.meals.forEach((meal, mi) => {
		const sub = N0(); for (const it of meal.items) { const fd = food(s, it.f); if (fd) add(sub, fd.v, it.q); } add(day, sub);
		const sec = wrap.createDiv("mp-food-meal mp-mk-meal");
		const h = sec.createDiv("mp-food-mh");
		const ni = h.createEl("input", { cls: "mp-mk-mname", attr: { "aria-label": "Nama waktu makan" } }); ni.value = meal.n; ni.onchange = () => { meal.n = ni.value.trim() || meal.n; ch(); };
		h.createSpan({ cls: "mp-food-kk", text: `${fmtN(sub[0], 0)} kkal · P ${fmtN(sub[2], 0)} g` });
		const dm = h.createEl("button", { cls: "mp-mk-del", text: "✕", attr: { "aria-label": "Hapus waktu makan", title: "Hapus waktu makan" } });
		dm.onclick = async () => { if (meal.items.length && !await tanya(`Hapus “${meal.n}” beserta isinya?`)) return; m.meals.splice(mi, 1); ch(); };
		const list = sec.createDiv("mp-mk-list");
		if (!meal.items.length) list.createDiv({ cls: "mp-k-muted mp-mk-none", text: "Belum ada makanan." });
		meal.items.forEach((it, ii) => itemRow(list, s, it, ch, () => { meal.items.splice(ii, 1); ch(); }));
		const key = `${m.id}:${mi}`;
		if (UI.pick === key) picker(sec, s, true, (id) => { const ex = meal.items.find((x) => x.f === id); if (ex) ex.q += 1; else meal.items.push({ f: id, q: 1 }); ch(); }, () => { UI.pick = ""; draw(); });
		else { const ab = sec.createEl("button", { cls: "mp-mk-addbtn", text: "＋ Tambah makanan" }); ab.onclick = () => { UI.pick = key; UI.q = ""; draw(); }; }
	});
	const am = el.createEl("button", { cls: "mp-mk-addbtn mp-mk-addmeal", text: "＋ Tambah waktu makan" });
	am.onclick = () => { m.meals.push({ n: `Waktu makan ${m.meals.length + 1}`, items: [] }); ch(); };

	el.createDiv({ cls: "mp-mk-h", text: "Total sehari" });
	summary(el, day, m.target, m.prot);
	if (day[0] && m.target && Math.abs(day[0] - m.target) / m.target > 0.1) alertBox(el, "amber", day[0] < m.target ? "Energi masih kurang dari target" : "Energi melebihi target", day[0] < m.target ? `Kurang ± ${fmtN(m.target - day[0], 0)} kkal — tambah makanan pokok atau selingan.` : `Lebih ± ${fmtN(day[0] - m.target, 0)} kkal — kurangi porsi makanan pokok, gorengan, atau minuman manis.`);
	if (m.prot && day[2] && day[2] < m.prot * 0.9) note(el, `Protein ${fmtN(day[2], 0)} g masih di bawah target ${fmtN(m.prot, 0)} g — tambah lauk hewani/nabati.`, "amber");
	const act = el.createDiv("mp-k-row mp-k-wrap mp-mk-act");
	btn(act, "Ekspor PDF", "file-down", () => void pdfMenu(hub, s, m), "primary");
	btn(act, "Salin sebagai teks", "clipboard", () => void navigator.clipboard.writeText(textMenu(s, m)).then(() => new Notice("📋 Menu disalin")), "soft");
}

function viewResep(hub: HubView, el: HTMLElement, s: MK, draw: () => void, sv: () => void) {
	note(el, "Racik makanan sendiri dari beberapa bahan (mis. “Sop ayam buatan rumah” = ayam + wortel + kentang + minyak). Nilai gizi per porsi dihitung otomatis dan makanan ini bisa dipilih di menu harian (kategori “Buatan saya”).", "blue");
	const bar = el.createDiv("mp-mk-bar");
	if (s.dishes.length) {
		const sel = bar.createEl("select", { cls: "mp-k-in mp-k-sel mp-mk-sel" });
		for (const x of s.dishes) { const o = sel.createEl("option", { text: x.name || "Tanpa nama", value: x.id }); if (x.id === s.curD) o.selected = true; }
		sel.onchange = () => { s.curD = sel.value; UI.pick = ""; sv(); draw(); };
	}
	btn(bar, "Makanan baru", "plus", () => { const d: Dish = { id: uid(), name: `Makanan ${s.dishes.length + 1}`, porsi: 1, urt: "1 porsi", items: [] }; s.dishes.push(d); s.curD = d.id; UI.pick = "resep"; sv(); draw(); }, s.dishes.length ? "soft" : "primary");
	const d = s.dishes.find((x) => x.id === s.curD) ?? s.dishes[0];
	if (!d) { el.createDiv({ cls: "mp-k-muted mp-mk-none", text: "Belum ada makanan buatan sendiri. Klik “Makanan baru” untuk mulai." }); return; }
	s.curD = d.id;
	btn(bar, "Hapus", "trash-2", async () => { if (!await tanya(`Hapus “${d.name}”? Makanan ini juga hilang dari menu harian.`)) return; s.dishes = s.dishes.filter((x) => x.id !== d.id); s.curD = s.dishes[0]?.id ?? ""; sv(); draw(); }, "ghost");
	const ch = () => { sv(); draw(); };
	const f = el.createDiv("mp-k-row mp-k-wrap mp-mk-fields");
	field(f, "Nama makanan", d.name, (v) => { d.name = v.trim() || d.name; ch(); }, { w: "240px" });
	field(f, "Hasil masakan (jumlah porsi)", d.porsi, (v) => { const n = parseFloat(v); if (n > 0) { d.porsi = n; ch(); } }, { type: "number", w: "190px" });
	field(f, "Ukuran 1 porsi", d.urt, (v) => { d.urt = v.trim() || "1 porsi"; ch(); }, { w: "170px", ph: "mis. 1 mangkuk" });

	const sec = el.createDiv("mp-food-meal mp-mk-meal");
	const tot = dishTotal(s, d);
	const h = sec.createDiv("mp-food-mh"); h.createSpan({ cls: "mp-strong", text: `Bahan (${d.items.length})` }); h.createSpan({ cls: "mp-food-kk", text: `total ${fmtN(tot[0], 0)} kkal` });
	const list = sec.createDiv("mp-mk-list");
	if (!d.items.length) list.createDiv({ cls: "mp-k-muted mp-mk-none", text: "Tambahkan bahan-bahannya." });
	d.items.forEach((it, i) => itemRow(list, s, it, ch, () => { d.items.splice(i, 1); ch(); }));
	if (UI.pick === "resep") picker(sec, s, false, (id) => { const ex = d.items.find((x) => x.f === id); if (ex) ex.q += 1; else d.items.push({ f: id, q: 1 }); ch(); }, () => { UI.pick = ""; draw(); });
	else { const ab = sec.createEl("button", { cls: "mp-mk-addbtn", text: "＋ Tambah bahan" }); ab.onclick = () => { UI.pick = "resep"; UI.q = ""; draw(); }; }

	const per = tot.map((x) => x / Math.max(1, d.porsi));
	el.createDiv({ cls: "mp-mk-h", text: `Nilai gizi per porsi (${d.urt}) — dari ${fmtN(d.porsi, 1)} porsi` });
	summary(el, per);
	const act = el.createDiv("mp-k-row mp-k-wrap mp-mk-act");
	btn(act, "Ekspor PDF", "file-down", () => void pdfDish(hub, s, d), "primary");
	const m = s.menus.find((x) => x.id === s.cur) ?? s.menus[0];
	if (m && m.meals.length) {
		const ms = act.createEl("select", { cls: "mp-k-in mp-k-sel" }); ms.createEl("option", { text: `Tambahkan 1 porsi ke “${m.name}”…`, value: "" });
		m.meals.forEach((x, i) => ms.createEl("option", { text: x.n, value: String(i) }));
		ms.onchange = () => { const i = parseInt(ms.value); if (isNaN(i)) return; m.meals[i].items.push({ f: "d:" + d.id, q: 1 }); sv(); new Notice(`✅ ${d.name} ditambahkan ke ${m.meals[i].n}`); ms.value = ""; };
	}
}

function viewDaftar(hub: HubView, el: HTMLElement, s: MK, draw: () => void, sv: () => void) {
	const top = el.createDiv("mp-mk-bar");
	const inp = top.createEl("input", { type: "search", cls: "mp-mk-in", attr: { placeholder: "Cari bahan makanan…" } }); inp.value = UI.dq;
	btn(top, UI.form ? "Tutup formulir" : "Tambah bahan sendiri", UI.form ? "x" : "plus", () => { UI.form = !UI.form; draw(); }, "soft");
	if (UI.form) ownForm(el, s, () => { UI.form = false; sv(); draw(); });
	const chips = el.createDiv("mp-k-chips mp-mk-chips");
	for (const [c, l] of [["", "Semua"], ...CATS] as [Cat | "", string][]) { const b = chips.createEl("button", { cls: "mp-k-chip" + (UI.dcat === c ? " is-on" : ""), text: l }); b.onclick = () => { UI.dcat = c; draw(); }; }
	const box = el.createDiv();
	const list = () => search(allFoods(s, true), UI.dq, UI.dcat);
	const drawList = () => {
		box.empty();
		const L = list();
		box.createDiv({ cls: "mp-k-muted", text: `${L.length} bahan · nilai gizi per 1 porsi` });
		for (const [c, lab] of CATS) {
			const items = L.filter((f) => f.cat === c); if (!items.length) continue;
			box.createDiv({ cls: "mp-mk-h", text: lab });
			const g = box.createDiv("mp-mk-cards");
			for (const fd of items) {
				const r = g.createDiv("mp-mk-card");
				foodArt(r, fd.art, 36);
				const t = r.createDiv("mp-mk-tx");
				t.createDiv({ cls: "mp-strong", text: fd.name });
				t.createDiv({ cls: "mp-k-muted", text: `${fd.urt}${fd.g ? ` · ${fmtN(fd.g, 0)} g` : ""}` });
				const n = t.createDiv("mp-mk-nutg");
				for (const [k, lb, u, dd] of [[0, "Energi", "kkal", 0], [1, "KH", "g", 1], [2, "Protein", "g", 1], [3, "Lemak", "g", 1], [4, "Serat", "g", 1], [5, "Natrium", "mg", 0]] as [number, string, string, number][]) {
					const c2 = n.createDiv(); c2.createSpan({ text: lb }); c2.createEl("b", { text: `${fmtN(fd.v[k], dd)} ${u}` });
				}
				if (fd.id.startsWith("u:")) { const del = r.createEl("button", { cls: "mp-mk-del", text: "✕", attr: { title: "Hapus bahan buatan saya" } }); del.onclick = async () => { if (!await tanya(`Hapus “${fd.name}”?`)) return; s.own = s.own.filter((o) => "u:" + o.id !== fd.id); sv(); draw(); }; }
			}
		}
	};
	inp.oninput = () => { UI.dq = inp.value; drawList(); };
	drawList();
	const act = el.createDiv("mp-k-row mp-k-wrap mp-mk-act");
	btn(act, "Ekspor daftar ke PDF", "file-down", () => void pdfList(hub, list()), "primary");
}

function ownForm(el: HTMLElement, s: MK, done: () => void) {
	const c = el.createDiv("mp-mk-form");
	c.createDiv({ cls: "mp-strong", text: "Bahan / makanan baru (nilai gizi per 1 porsi)" });
	c.createDiv({ cls: "mp-k-muted", text: "Salin dari label informasi nilai gizi kemasan atau tabel TKPI." });
	const o = { name: "", urt: "1 porsi", g: 100, v: N0() };
	const r = c.createDiv("mp-k-row mp-k-wrap");
	field(r, "Nama", "", (v) => (o.name = v.trim()), { w: "220px", ph: "mis. Pecel lele" });
	field(r, "Ukuran porsi (URT)", o.urt, (v) => (o.urt = v.trim() || "1 porsi"), { w: "150px" });
	field(r, "Berat (g)", o.g, (v) => (o.g = parseFloat(v) || 0), { type: "number", w: "100px" });
	const r2 = c.createDiv("mp-k-row mp-k-wrap");
	(["Energi (kkal)", "Karbohidrat (g)", "Protein (g)", "Lemak (g)", "Serat (g)", "Natrium (mg)"] as const).forEach((lb, i) => field(r2, lb, "", (v) => (o.v[i] = parseFloat(v.replace(",", ".")) || 0), { type: "number", w: "118px" }));
	btn(c, "Simpan bahan", "check", () => {
		if (!o.name) { new Notice("Isi nama bahan dulu"); return; }
		if (!o.v[0] && (o.v[1] || o.v[2] || o.v[3])) o.v[0] = Math.round(o.v[1] * 4 + o.v[2] * 4 + o.v[3] * 9);
		s.own.push({ id: uid(), ...o }); new Notice(`✅ ${o.name} disimpan di kategori “Buatan saya”`); UI.dcat = "saya"; done();
	}, "primary");
}

// ------------------------------------------------------------------ ekspor
function textMenu(s: MK, m: Menu): string {
	const L = [`MENU: ${m.name}${m.who ? ` — ${m.who}` : ""}`, `Target: ${fmtN(m.target, 0)} kkal, protein ${fmtN(m.prot, 0)} g`, ""]; const day = N0();
	for (const meal of m.meals) {
		const sub = N0(); const rows: string[] = [];
		for (const it of meal.items) { const f = food(s, it.f); if (!f) continue; const v = f.v.map((x) => x * it.q); add(sub, v); rows.push(`- ${f.name}, ${porsiTx(f, it.q)}: ${fmtN(v[0], 0)} kkal, P ${fmtN(v[2], 1)} g`); }
		add(day, sub); L.push(`${meal.n} (${fmtN(sub[0], 0)} kkal)`, ...(rows.length ? rows : ["- (kosong)"]), "");
	}
	L.push(`TOTAL: ${nutTx(day)}`); return L.join("\n");
}
async function pdfMenu(hub: HubView, s: MK, m: Menu) {
	const blocks: PdfBlock[] = [{ kv: [["Untuk", m.who || "-"], ["Tanggal", tgl()], ["Target energi", `${fmtN(m.target, 0)} kkal`], ["Target protein", `${fmtN(m.prot, 0)} g`]] }];
	const day = N0();
	for (const meal of m.meals) {
		const sub = N0(); const rows: string[][] = [];
		for (const it of meal.items) { const f = food(s, it.f); if (!f) continue; const v = f.v.map((x) => x * it.q); add(sub, v); rows.push([f.name, pdfTx(porsiTx(f, it.q)), ...row6(v)]); }
		if (!rows.length) continue;
		add(day, sub); rows.push(["Subtotal", "", ...row6(sub)]);
		blocks.push({ h2: `${meal.n} — ${fmtN(sub[0], 0)} kkal` }, { table: { head: PDF_HEAD, rows, widths: PDF_W } });
	}
	const E = day[0] || 1;
	blocks.push({ h: "Ringkasan sehari" }, { table: { head: ["Zat gizi", "Jumlah", "% energi", "Target / anjuran"], rows: [
		["Energi", `${fmtN(day[0], 0)} kkal`, "100%", `${fmtN(m.target, 0)} kkal (${fmtN((day[0] * 100) / (m.target || 1), 0)}% tercapai)`],
		["Karbohidrat", `${fmtN(day[1], 1)} g`, `${fmtN((day[1] * 400) / E, 0)}%`, "45–65% energi"],
		["Protein", `${fmtN(day[2], 1)} g`, `${fmtN((day[2] * 400) / E, 0)}%`, `${fmtN(m.prot, 0)} g`],
		["Lemak", `${fmtN(day[3], 1)} g`, `${fmtN((day[3] * 900) / E, 0)}%`, "20–35% energi"],
		["Serat", `${fmtN(day[4], 1)} g`, "-", "25–30 g"],
		["Natrium (bahan)", `${fmtN(day[5], 0)} mg`, "-", "< 2.000 mg (belum termasuk garam dapur)"],
	], widths: [40, 36, 26, 80] } });
	blocks.push({ p: "Nilai gizi adalah perkiraan per porsi (TKPI Kemenkes & USDA). Nilai sebenarnya bergantung pada resep, cara memasak, dan ukuran porsi. Untuk pasien dengan penyakit berat, susun diet bersama ahli gizi.", size: 8, style: "italic" });
	await pdfSave(hub, pdfBuild({ title: `Menu Harian — ${m.name}`, blocks }), "Gizi", `Menu ${m.name}`);
}
async function pdfDish(hub: HubView, s: MK, d: Dish) {
	const rows: string[][] = []; const tot = N0();
	for (const it of d.items) { const f = food(s, it.f); if (!f) continue; const v = f.v.map((x) => x * it.q); add(tot, v); rows.push([f.name, pdfTx(porsiTx(f, it.q)), ...row6(v)]); }
	const p = Math.max(1, d.porsi);
	rows.push(["Total", `${fmtN(p, 1)} porsi`, ...row6(tot)], [`Per porsi`, d.urt, ...row6(tot.map((x) => x / p))]);
	await pdfSave(hub, pdfBuild({ title: `Makanan Buatan Saya — ${d.name}`, blocks: [{ kv: [["Hasil masakan", `${fmtN(p, 1)} porsi (${d.urt})`], ["Tanggal", tgl()]] }, { h: "Bahan & nilai gizi" }, { table: { head: PDF_HEAD.map((x) => x === "Makanan" ? "Bahan" : x === "Porsi" ? "Jumlah" : x), rows, widths: PDF_W } }, { p: "Nilai gizi perkiraan dari bahan mentah/masak per porsi (TKPI & USDA).", size: 8, style: "italic" }] }), "Gizi", `Makanan ${d.name}`);
}
async function pdfList(hub: HubView, L: Food[]) {
	const blocks: PdfBlock[] = [{ p: `Nilai gizi per 1 porsi · ${L.length} bahan · ${tgl()}`, size: 9 }];
	for (const [c, lab] of CATS) {
		const items = L.filter((f) => f.cat === c); if (!items.length) continue;
		blocks.push({ h: lab }, { table: { head: PDF_HEAD, rows: items.map((f) => [f.name, pdfTx(`${f.urt}${f.g ? ` (${fmtN(f.g, 0)} g)` : ""}`), ...row6(f.v)]), widths: PDF_W } });
	}
	blocks.push({ p: "Sumber: perkiraan dari Tabel Komposisi Pangan Indonesia (Kemenkes) dan USDA FoodData Central. KH = karbohidrat, Na = natrium.", size: 8, style: "italic" });
	await pdfSave(hub, pdfBuild({ title: "Daftar Bahan Makanan & Nilai Gizi per Porsi", blocks }), "Gizi", "Daftar bahan makanan");
}
