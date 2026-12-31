/**
 * Anatomy Lab — 15 sistem dan 14 regio.
 * Model menyimpan struktur dalam 8 sampai 10 lapisan besar. Di sini tiap struktur diberi sistemnya menurut silsilah kelompok pada data sumber,
 * jadi sistem yang tidak punya struktur pada model aktif memang tidak ditampilkan.
 */
import { groupChain, objects, regioDari, type AObj } from "../anat3d-store";
export type Sis = "rangka" | "sendi" | "otot" | "ikat" | "jantung" | "saraf" | "tepi" | "indra" | "napas" | "cerna" | "kemih" | "hormon" | "limfe" | "repro" | "kulit";
/** id, nama, nama pendek untuk daftar sempit, warna, gambar berwarna, lapisan model yang dipakai. */
export const SISTEM: { id: Sis; n: string; k?: string; p: string; c: string; g: string; lap: string[] }[] = [
	{ id: "rangka", n: "Rangka", p: "Tulang, gigi, dan kartilago", c: "#b08d57", g: "tulang", lap: ["1"] },
	{ id: "sendi", n: "Sendi dan ligamen", k: "Sendi", p: "Ligamen, kapsul, dan diskus", c: "#0d9488", g: "rehab", lap: ["3"] },
	{ id: "otot", n: "Otot", p: "Otot dan tendonya", c: "#c2413a", g: "otot", lap: ["4"] },
	{ id: "ikat", n: "Fasia dan jaringan ikat", k: "Fasia", p: "Fasia, bursa, dan selubung tendo", c: "#a16207", g: "otot", lap: ["4"] },
	{ id: "jantung", n: "Jantung dan pembuluh", k: "Pembuluh", p: "Jantung, arteri, dan vena", c: "#dc2626", g: "jantung", lap: ["5"] },
	{ id: "saraf", n: "Saraf pusat", p: "Otak dan medula spinalis", c: "#db7093", g: "otak", lap: ["7"] },
	{ id: "tepi", n: "Saraf tepi", p: "Saraf kranial, spinal, dan pleksus", c: "#d4a106", g: "saraf", lap: ["7"] },
	{ id: "indra", n: "Organ indra", k: "Indra", p: "Mata dan telinga", c: "#0891b2", g: "mata", lap: ["7", "1"] },
	{ id: "napas", n: "Pernapasan", p: "Laring, trakea, bronkus, dan paru", c: "#0ea5e9", g: "paru", lap: ["8"] },
	{ id: "cerna", n: "Pencernaan", p: "Mulut sampai anus, hati, dan pankreas", c: "#ea7a1f", g: "lambung", lap: ["8"] },
	{ id: "kemih", n: "Kemih", p: "Ginjal, ureter, dan kandung kemih", c: "#b45309", g: "ginjal", lap: ["8"] },
	{ id: "hormon", n: "Endokrin", p: "Tiroid, adrenal, dan hipofisis", c: "#7c3aed", g: "endokrin", lap: ["8", "7"] },
	{ id: "limfe", n: "Limfatik", p: "Kelenjar getah bening, limpa, dan timus", c: "#2f9e44", g: "imun", lap: ["6"] },
	{ id: "repro", n: "Reproduksi", p: "Organ genital dan payudara", c: "#d6336c", g: "rahim", lap: ["8", "10", "11"] },
	{ id: "kulit", n: "Kulit dan regio", k: "Kulit", p: "Regio permukaan tubuh", c: "#e07b4f", g: "kulit", lap: ["9"] },
];
export const REGIO: { id: string; n: string; g: string }[] = [
	{ id: "kp", n: "Kepala", g: "indra" }, { id: "tk", n: "Tengkorak", g: "tulang" }, { id: "wj", n: "Wajah", g: "hidung" }, { id: "ok", n: "Otak", g: "otak" }, { id: "lh", n: "Leher", g: "respirasi" },
	{ id: "td", n: "Toraks", g: "paru" }, { id: "ab", n: "Abdomen", g: "lambung" }, { id: "pv", n: "Panggul", g: "tulang" }, { id: "pg", n: "Punggung", g: "anatomi" }, { id: "sp", n: "Medula spinalis", g: "saraf" },
	{ id: "la", n: "Ekstremitas atas", g: "tangan" }, { id: "tg", n: "Tangan", g: "tangan" }, { id: "tb", n: "Ekstremitas bawah", g: "olahraga" }, { id: "kk", n: "Kaki", g: "anatomi" },
];
/** Tampilan awal: seluruh otot dengan tulang, sendi, dan matanya. */
export const INTI_AWAL: Sis[] = ["rangka", "sendi", "otot", "indra"];
const IKAT = /bursa|sheath|fascia|aponeurosis|septum|retinac|sesamoid|iliotibial tract|linea alba|inguinal ligament|tarsus$|tendinous ring|iliopectineal arch/i;
let UNTUK: AObj[] | null = null, SO: Sis[] = [], REG: string[][] = [];
const TEMBOLOK_G = new Map<number, string>();
function tentukan(o: AObj): Sis {
	let r = TEMBOLOK_G.get(o.g); if (r === undefined) { r = groupChain(o.g).map((g) => g.name).join(" | "); TEMBOLOK_G.set(o.g, r); }
	switch (o.sys) {
		case "1": return /Auditory ossicles|Cartilages of ear/.test(r) ? "indra" : "rangka"; case "3": return "sendi"; case "4": return IKAT.test(o.base) ? "ikat" : "otot"; case "5": return "jantung"; case "6": return "limfe"; case "9": return "kulit"; case "10": case "11": return "repro";
		case "7": return /\| (?:Sense organs|Eye|Ear)\b/.test(r) || /^(?:Sense organs|Eye|Ear)\b/.test(r) ? "indra" : /Endocrine/.test(r) ? "hormon" : /Peripheral nervous system/.test(r) ? "tepi" : "saraf";
		default: return /Endocrine/.test(r) ? "hormon" : /Respiratory/.test(r) ? "napas" : /Urinary/.test(r) ? "kemih" : /Genital|genital/.test(r) ? "repro" : /Eye|Ear|Sense/.test(r) ? "indra" : "cerna";
	}
}
function siap() { const O = objects(); if (UNTUK === O) return; UNTUK = O; TEMBOLOK_G.clear(); SO = O.map(tentukan); const m = new Map<string, string[]>(); REG = O.map((o) => { let r = m.get(o.base); if (!r) { const s = regioDari(o.base); r = []; for (let i = 0; i < s.length; i += 2) r.push(s.slice(i, i + 2)); m.set(o.base, r); } return r; }); }
export const sistemDari = (o: AObj): Sis => (siap(), SO[o.i]);
export const regioO = (o: AObj): string[] => (siap(), REG[o.i]);
/** Regio besar mencakup ujungnya: lengan dengan tangan, tungkai dengan kaki, kepala dengan tengkorak, wajah, dan otak. */
const CAKUP: Record<string, string[]> = { la: ["la", "tg"], tb: ["tb", "kk"], kp: ["kp", "tk", "wj", "ok"] }, BATANG = new Set(["td", "ab", "pv"]);
export const diRegio = (o: AObj, r: string): boolean => { const R = regioO(o), c = CAKUP[r]; return c ? R.some((x) => c.includes(x)) : R.includes(r); };
export const diBatang = (o: AObj): boolean => regioO(o).some((x) => BATANG.has(x));
export const infoS = (id: Sis) => SISTEM.find((x) => x.id === id)!;
/** Sistem dan regio yang benar-benar ada isinya pada model aktif, dengan jumlah nama strukturnya. */
export function tersedia(): { sis: Map<Sis, number>; reg: Map<string, number> } { siap(); const a = new Map<Sis, Set<string>>(), b = new Map<string, Set<string>>(); UNTUK!.forEach((o, i) => { (a.get(SO[i]) ?? a.set(SO[i], new Set()).get(SO[i])!).add(o.base); for (const r of REG[i]) (b.get(r) ?? b.set(r, new Set()).get(r)!).add(o.base); }); return { sis: new Map([...a].map(([k, v]) => [k, v.size])), reg: new Map([...b].map(([k, v]) => [k, v.size])) }; }
export const lapisanDari = (s: Iterable<Sis>): string[] => { const r = new Set<string>(); for (const k of s) for (const l of infoS(k).lap) r.add(l); return [...r]; };
