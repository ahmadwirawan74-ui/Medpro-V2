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
const ABBR: [RegExp, string][] = [[/\bm\b/g, "musculus"], [/\bmm\b/g, "musculi"], [/\ba\b/g, "arteria"], [/\baa\b/g, "arteriae"], [/\bv\b/g, "vena"], [/\bvv\b/g, "venae"], [/\bn\b/g, "nervus"], [/\bnn\b/g, "nervi"], [/\blig\b/g, "ligamentum"], [/\br\b/g, "ramus"]];

/** Kanonisasi ejaan agar Latin/Inggris/Indonesia bertemu: cervicalis ≈ servikal, thoracica ≈ torakal, oesophagus ≈ esofagus. */
export function canon(s: string): string {
	let t = s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ");
	t = t.replace(/ph/g, "f").replace(/th/g, "t").replace(/ch/g, "k").replace(/rh/g, "r").replace(/ae|oe/g, "e").replace(/qu/g, "kw").replace(/x/g, "ks")
		.replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/y/g, "i").replace(/([a-z])\1+/g, "$1");
	return t.replace(/\s+/g, " ").trim();
}
/** Akar kata kasar (buang akhiran Latin/Inggris/Indonesia yang sering beda). */
const stem = (w: string) => w.length < 5 ? w : w.replace(/(alis|aris|ale|al|ik|ika|ikus|ius|ium|ia|is|us|um|e|es|a|i)$/, "");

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

interface Entry { base: string; o: AObj; name: string; key: string; toks: string[]; stems: string[]; group?: number; lay: string[] }
let IDX: Entry[] | null = null;
function index(): Entry[] {
	if (IDX) return IDX;
	IDX = [];
	const seen = new Set<string>();
	for (const o of objects()) {
		if (seen.has(o.base)) continue; seen.add(o.base);
		const a = aid(o.base);
		const raw = [nameOf(o.base), a?.la ?? "", latinOf(o.base), cleanEn(o.base), NAME_ID[o.base] ?? "", a?.aw ?? ""].join(" ");
		const key = canon(raw.replace(/\b(M|Mm|A|Aa|V|Vv|N|Nn|Lig|Ligg|R|Rr)\./g, (x) => x.replace(".", "").toLowerCase() === "m" ? "musculus" : x));
		const toks = [...new Set(key.split(" ").filter(Boolean))];
		const lay = [...(a?.aw ?? "").split(","), ...(/\(([^)]+)\)/.exec(nameOf(o.base))?.[1] ?? "").split(",")].map((x) => canon(x)).filter(Boolean);
		IDX.push({ base: o.base, o, name: nameOf(o.base), key: " " + key + " ", toks, stems: toks.map(stem), lay });
	}
	groups().forEach((g, gi) => {
		const a = aid(g.name);
		const raw = [groupName(g), a?.la ?? "", latinOf(g.name), cleanEn(g.name), a?.aw ?? ""].join(" ");
		const key = canon(raw); const toks = [...new Set(key.split(" ").filter(Boolean))];
		const first = objects()[g.objs[0] ?? -1];
		if (first || g.children.length) IDX!.push({ base: "g:" + g.name, o: first ?? objects()[0], name: groupName(g), key: " " + key + " ", toks, stems: toks.map(stem), group: gi, lay: (a?.aw ?? "").split(",").map((x) => canon(x)).filter(Boolean) });
	});
	return IDX;
}

export interface Hit { base: string; o: AObj; name: string; score: number; group?: number; why?: string }
/** Cari struktur. Mengembalikan hasil terurut skor. */
export function search3(q: string, limit = 30): Hit[] {
	const qc0 = canon(q.replace(/[.]/g, " ")); if (qc0.length < 2) return [];
	let qc = qc0;
	for (const [re, r] of ABBR) qc = qc.replace(re, r);
	const words = qc.split(" ").filter(Boolean);
	// perluas kata awam
	const groupsW: string[][] = words.map((w) => [w, ...(LAY[w] ? canon(LAY[w]).split(" ") : [])]);
	const out: Hit[] = [];
	for (const e of index()) {
		let score = 0; let ok = true;
		if (e.lay.includes(qc0)) score += 45;
		if (e.key.includes(" " + qc0 + " ")) score += 60; else if (e.key.includes(" " + qc0)) score += 40; else if (e.key.includes(qc0)) score += 25;
		for (const alts of groupsW) {
			let best = 0;
			for (const w of alts) {
				if (e.key.includes(" " + w + " ")) best = Math.max(best, 12);
				else if (e.key.includes(" " + w)) best = Math.max(best, 9);
				else if (w.length >= 4 && e.key.includes(w)) best = Math.max(best, 6);
				else if (w.length >= 5 && e.stems.includes(stem(w))) best = Math.max(best, 7);
				else if (w.length >= 4) {
					const max = w.length >= 7 ? 2 : 1;
					for (const t of e.toks) if (Math.abs(t.length - w.length) <= max && lev(w, t, max) <= max) { best = Math.max(best, 4); break; }
				}
			}
			if (!best) { ok = false; break; }
			score += best;
		}
		if (!ok) continue;
		if (e.group !== undefined) score -= 2;
		score -= Math.min(6, e.name.length / 20);
		out.push({ base: e.base, o: e.o, name: e.name, score, group: e.group });
	}
	out.sort((a, b) => b.score - a.score);
	const seen = new Set<string>(); const res: Hit[] = [];
	for (const h of out) { if (seen.has(h.name)) continue; seen.add(h.name); res.push(h); if (res.length >= limit) break; }
	return res;
}
