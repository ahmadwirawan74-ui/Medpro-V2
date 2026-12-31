/**
 * MedPro 3.0 — pencarian atlas: nama Indonesia, Latin, Inggris, istilah awam (tulang kering → tibia),
 * ejaan Indonesia/Inggris/Latin (servikal = cervical = cervicalis), singkatan (m., a., n., v., lig.), dan salah ketik.
 */
import { AObj, cleanEn, groupName, groups, latinOf, nameOf, objects } from "../anat3d-store";
import { NAME_ID } from "../anat3d-names";
import { aid } from "../aid/index";

/** Kata awam umum → kata kunci yang dicari di indeks. */
const LAY: Record<string, string> = {
	otot: "m musculus muscle", saraf: "n nervus nerve", urat: "n nervus tendon v vena", tulang: "os bone", pembuluh: "a v arteria vena artery vein", nadi: "a arteria artery",
	vena: "v vena vein", arteri: "a arteria artery", kelenjar: "glandula gland nodi", kgb: "nodi node kelenjar getah bening", ligamen: "lig ligamentum ligament", sendi: "articulatio joint kapsul",
	kanan: "kanan", kiri: "kiri", jantung: "cor heart atrium ventrikel", paru: "pulmo lung lobus", hati: "hepar liver", ginjal: "ren kidney", lambung: "gaster stomach", usus: "intestinum kolon jejunum ileum",
	otak: "cerebrum encephalon girus lobus", mata: "oculus bulbus eye", telinga: "auris ear", hidung: "nasus nose", mulut: "oris mouth", lidah: "lingua tongue", gigi: "dens tooth", leher: "collum cervical neck",
	dada: "thorax pectoral chest", perut: "abdomen", punggung: "dorsum back", pinggang: "lumbal lumbar", panggul: "pelvis coxae hip", paha: "femur femoris thigh", betis: "sura calf gastrocnemius", lutut: "genu knee patella",
	kaki: "pes foot pedis", tangan: "manus hand", jari: "digitus finger phalanx", lengan: "brachium antebrachium arm", bahu: "humeri shoulder deltoid", siku: "cubiti elbow", pergelangan: "carpi tali wrist ankle",
	tengkorak: "cranium skull", rahang: "mandibula maxilla jaw", tenggorokan: "pharynx larynx trachea", kerongkongan: "oesophagus esophagus", kemih: "vesica urinaria urethra", kandung: "vesica",
	empedu: "biliaris fellea bile", limpa: "lien spleen", rusuk: "costa rib", iga: "costa rib", belikat: "scapula", selangka: "clavicula", tulang_belakang: "vertebra",
};
/** Singkatan dan kata golongan. Kata ini membantu urutan, tetapi hasilnya tidak ditolak hanya karena kata golongannya tidak tertulis di datanya. */
const GOL: Record<string, string[]> = { m: ["muskulus", "muskuli", "otot"], a: ["arteria", "arterie", "arteri"], v: ["vena", "vene"], n: ["nervus", "nervi", "saraf"], lig: ["ligamentum", "ligamenta", "ligamen"], r: ["ramus", "rami"], os: ["os", "osa", "tulang"], g: ["ganglion", "ganglia"] };
const GOLK = new Map<string, string[]>(); for (const [k, L] of Object.entries(GOL)) for (const w of [k, ...L]) GOLK.set(w, [k, ...L]);
const ROM: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10", xi: "11", xii: "12" };
/** Angka Romawi menjadi angka biasa sebelum huruf ganda diringkas, supaya "kosta II" tidak sama dengan "kosta I". Kata pertama dibiarkan karena bisa berupa singkatan (v. = vena). */
export const angka = (s: string) => s.toLowerCase().split(/([^a-z0-9]+)/).map((w, k) => (k && ROM[w] ? ROM[w] : w)).join("");

/** Kanonisasi ejaan agar Latin/Inggris/Indonesia bertemu: cervicalis ≈ servikal, thoracica ≈ torakal, oesophagus ≈ esofagus. */
export function canon(s: string): string {
	let t = s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ");
	t = t.replace(/ph/g, "f").replace(/th/g, "t").replace(/ch/g, "k").replace(/rh/g, "r").replace(/ae|oe/g, "e").replace(/qu/g, "kw").replace(/x/g, "ks")
		.replace(/j/g, "i").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/ku(?=[ae])/g, "kw").replace(/y/g, "i").replace(/([a-z])\1+/g, "$1");
	return t.replace(/\s+/g, " ").trim();
}
/** Akar kata kasar (buang akhiran Latin/Inggris/Indonesia yang sering beda). */
export const stem = (w: string) => w.length < 5 ? w : w.replace(/(alis|aris|ale|al|ik|ika|ikus|ius|ium|ia|is|us|um|e|es|a|i)$/, "");

function lev(a: string, b: string, max: number): number {
	if (Math.abs(a.length - b.length) > max) return max + 1;
	const v = new Array(b.length + 1).fill(0).map((_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		let prev = v[0]; v[0] = i; let best = v[0];
		for (let j = 1; j <= b.length; j++) {
			const tmp = v[j];
			v[j] = Math.min(v[j] + 1, v[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
			prev = tmp; best = Math.min(best, v[j]);
		}
		if (best > max) return max + 1;
	}
	return v[b.length];
}

interface Entry { base: string; o: AObj; name: string; key: string; toks: string[]; stems: string[]; group?: number; lay: string[]; /** nama khas struktur ini sendiri, tanpa nama induk */ khas: string[][] }
const inti = (t: string[]) => t.filter((w) => !GOLK.has(w));
/** Kata khas sebuah nama yang sudah dikanonkan, tanpa kata golongan seperti musculus atau nervus. */
export const intiKata = (s: string) => inti(s.split(" ").filter(Boolean)).join(" ");
const pecah = (t: string) => canon(angka(t.replace(/\([^)]*\)/g, " "))).split(" ").filter(Boolean);
let IDX: Entry[] | null = null, SUMBER: AObj[] | null = null;
function index(): Entry[] {
	const O = objects(); if (IDX && SUMBER === O) return IDX; // model bisa berganti (laki-laki, perempuan, HD) tanpa memuat ulang plugin
	IDX = []; SUMBER = O;
	const seen = new Set<string>(), pakai = new Map<string, number>(), pakaiL = new Map<string, number>(); { const l = new Set<string>(); for (const o of objects()) if (!l.has(o.base)) { l.add(o.base); const n = nameOf(o.base), t = latinOf(o.base); pakai.set(n, (pakai.get(n) ?? 0) + 1); if (t) pakaiL.set(t, (pakaiL.get(t) ?? 0) + 1); } }
	for (const o of objects()) {
		if (seen.has(o.base) || o.base.startsWith("?")) continue; seen.add(o.base);
		const a = aid(o.base);
		const raw = [nameOf(o.base), a?.la ?? "", latinOf(o.base), cleanEn(o.base), NAME_ID[o.base] ?? "", a?.aw ?? ""].map(angka).join(" ");
		const key = canon(raw.replace(/\bmm?\./g, "musculus"));
		const toks = [...new Set(key.split(" ").filter(Boolean))];
		const lay = [...(a?.aw ?? "").split(","), ...(/\(([^)]+)\)/.exec(nameOf(o.base))?.[1] ?? "").split(",")].map((x) => canon(x)).filter(Boolean);
		const nm = nameOf(o.base), sama = (pakai.get(nm) ?? 0) > 1; IDX.push({ base: o.base, o, name: !sama || !latinOf(o.base) ? nm : (pakaiL.get(latinOf(o.base)) ?? 0) > 1 ? `${latinOf(o.base)} (${cleanEn(o.base)})` : latinOf(o.base), key: " " + key + " ", toks, stems: toks.map(stem), lay, khas: [latinOf(o.base), cleanEn(o.base), ...(sama ? [] : [nm, NAME_ID[o.base] ?? ""])].filter(Boolean).map((x) => inti(pecah(x))) });
	}
	groups().forEach((g, gi) => {
		const a = aid(g.name);
		const raw = [groupName(g), a?.la ?? "", latinOf(g.name), cleanEn(g.name), a?.aw ?? ""].map(angka).join(" ");
		const key = canon(raw.replace(/\bmm?\./g, "musculus")); const toks = [...new Set(key.split(" ").filter(Boolean))];
		const first = objects()[g.objs[0] ?? -1];
		if (first || g.children.length) IDX!.push({ base: "g:" + g.name, o: first ?? objects()[0], name: groupName(g), key: " " + key + " ", toks, stems: toks.map(stem), group: gi, lay: (a?.aw ?? "").split(",").map((x) => canon(x)).filter(Boolean), khas: [groupName(g), latinOf(g.name), cleanEn(g.name)].filter(Boolean).map((x) => inti(pecah(x))) });
	});
	return IDX;
}

export interface Hit { base: string; o: AObj; name: string; score: number; group?: number; why?: string; /** semua kata yang dicari ada pada nama khasnya sendiri */ pas?: boolean }
/** Cari struktur. Mengembalikan hasil terurut skor; setiap struktur muncul dengan nama khasnya sendiri. */
export function search3(q: string, limit = 30): Hit[] {
	const words = canon(angka(q.replace(/[.]/g, " "))).split(" ").filter(Boolean), qc0 = words.join(" "); if (qc0.length < 2) return [];
	const penting = inti(words), W = penting.length ? penting : words, qi = W.join(" "), alt = words.map((w) => GOLK.get(w) ?? [w, ...(LAY[w] ? canon(LAY[w]).split(" ") : [])]);
	const out: (Hit & { kabur: boolean })[] = [];
	for (const e of index()) {
		let score = 0, ok = true, kabur = false; if (e.lay.includes(qc0)) score += 45;
		if (e.key.includes(" " + qc0 + " ")) score += 60; else if (e.key.includes(" " + qc0)) score += 40; else if (qc0.length > 3 && e.key.includes(qc0)) score += 25;
		for (let k = 0; k < words.length; k++) {
			let best = 0; const gol = GOLK.has(words[k]);
			for (const w of alt[k]) {
				if (e.key.includes(" " + w + " ")) best = Math.max(best, gol ? 5 : 12); else if (gol) continue; else if (/^\d+$/.test(w)) continue; else if (e.key.includes(" " + w)) best = Math.max(best, 9);
				else if (w.length >= 4 && e.key.includes(w)) best = Math.max(best, 6); else if (w.length >= 5 && e.stems.includes(stem(w))) best = Math.max(best, 7);
				else if (w.length >= 4) { const max = w.length >= 7 ? 2 : 1; for (const t of e.toks) if (Math.abs(t.length - w.length) <= max && lev(w, t, max) <= max) { best = Math.max(best, 4); break; } }
			}
			if (!best && !gol) { ok = false; break; } if (best === 4) kabur = true; score += best;
		}
		if (!ok || score <= 0) continue;
		// nama khasnya sendiri lebih berarti daripada kecocokan lewat nama induknya
		let dekat = 0; for (const t of e.khas) { const n = t.join(" "); if (n === qi) dekat = Math.max(dekat, 60); else if (t.length === 1 && W.length === 1 && (n.startsWith(qi) || stem(n) === stem(qi))) dekat = Math.max(dekat, 46); else if (t.length && W.every((w) => t.includes(w))) dekat = Math.max(dekat, 34 - 5 * (t.length - W.length)); else if (n.startsWith(qi)) dekat = Math.max(dekat, 16); }
		score += dekat; if (e.group !== undefined) score -= dekat >= 60 ? -4 : 2; score -= Math.min(6, e.name.length / 20);
		out.push({ base: e.base, o: e.o, name: e.name, score, group: e.group, pas: dekat > 16, kabur });
	}
	out.sort((a, b) => b.score - a.score); const pasti = out.some((h) => !h.kabur), seen = new Set<string>(), res: Hit[] = [];
	for (const { kabur, ...h } of out) { if (kabur && pasti) continue; const k = h.group === undefined ? h.base : "g:" + h.name; if (seen.has(k)) continue; seen.add(k); res.push(h); if (res.length >= limit) break; }
	return res;
}
