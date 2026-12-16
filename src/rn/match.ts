/**
 * MedPro 5.12 — menautkan topik catatan RemNote ke penyakit MedPro (dan spesialisasi ke bagian klinis).
 * Pencocokan nama: ejaan Inggris/Indonesia disamakan (tuberculosis = tuberkulosis, mellitus = melitus, ph→f, c→k/s, y→i,
 * huruf ganda), singkatan resmi dari nama penyakit (PPOK, GERD, HFMD…), dan judul gabungan ("Dispepsia dan GERD").
 * Modul murni (tanpa obsidian).
 */
import { DISEASES } from "../med-dis";
import { segText } from "./convert";
import type { RnPack, RnTopic } from "./types";

/** Naikkan bila aturan berubah — topik di paket lama dihitung ulang otomatis. */
export const MATCH_VERSION = 11;

const STOP = new Set("pada di ke dan yang dengan atau et of the and in on for dari untuk oleh".split(" "));
const GENERIC_RAW = `infeksi dewasa anak bayi ringan sedang berat akut kronik kronis primer sekunder kongenital tipe jenis derajat stadium lokal umum sistemik
gangguan penyakit sindrom kelainan trauma cedera luka tumor kanker kista benjolan nyeri demam perdarahan syok obat terapi tatalaksana tata laksana diagnosis klasifikasi etiologi
manifestasi klinis komplikasi pemeriksaan penunjang fisik definisi faktor risiko resiko patofisiologi epidemiologi edukasi pencegahan prognosis lain lainnya
bakteri virus jamur parasit hamil kehamilan neonatus lansia wanita pria laki perempuan persalinan operasi bedah rujuk rujukan gejala tanda keluhan penyebab
primary secondary acute chronic type complete incomplete partial total simple complex disease disorder syndrome infection treatment
kasus contoh catatan materi ringkasan anatomi fisiologi farmakologi mekanisme indikasi kontraindikasi dosis efek samping interpretasi kriteria skor
kepala leher dada perut abdomen tangan kaki mata telinga hidung tenggorok kulit ginjal jantung paru hati otak darah tulang sendi otot saraf
mental perilaku jiwa psikologis campuran simptomatik asimptomatik vaskular vascular obstruksi restriksi cluster tension ventil iskemik hemoragik spontan idiopatik
fungsional organik fisiologis patologis maligna benigna jinak ganas posterior anterior superior inferior medial lateral proksimal distal unilateral bilateral
kanan kiri atas bawah dalam luar tengah perifer sentral difus fokal parsial didapat herediter berulang rekuren persisten intermiten episodik menetap
stabil tidak normal abnormal positif negatif tinggi rendah besar kecil awal lanjut dini terlambat massa lesi ulkus abses karsinoma adenokarsinoma sel
childhood adolescent adult infant neonatal pediatric pediatrik geriatric geriatri elderly pregnancy maternal remaja balita usia lanjut
grade derajat kelas fase level golongan general fraktur dislokasi ruptur robekan laserasi kontusio perforasi anomali malformasi metabolik diagnostik
terbuka tertutup forensik keracunan aspirasi emergensi urgensi inflamasi radang
servikal cervical lumbal torakal sakral abdominal femoral inguinal umbilikal hepatik serebral spinal kranial okular nasal oral anal vaginal oftalmik intrakranial ekstrakranial`;

// ------------------------------------------------------------------ normalisasi & pelipatan ejaan
const strip = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’`]/g, "");
const SYN: Record<string, string> = { hepar: "hati", hepatis: "hati", pulmo: "paru", pulmonis: "paru", kutis: "kulit", cutis: "kulit", kordis: "jantung", cordis: "jantung", renal: "ginjal", mammae: "payudara", mamae: "payudara", mamma: "payudara", ca: "karsinoma", carcinoma: "karsinoma", migrain: "migren", migraine: "migren" };
function foldTok(w: string): string {
	let x = SYN[w] ?? w;
	x = x.replace(/ae|oe/g, "e").replace(/ph/g, "f").replace(/th/g, "t").replace(/ch/g, "k").replace(/rh/g, "r");
	x = x.replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/x/g, "ks").replace(/q/g, "k").replace(/y/g, "i");
	x = x.replace(/([a-z])\1+/g, "$1");
	x = x.replace(/^sindrom[ae]?$/, "sindrom");
	return x;
}
/** Bentuk pembanding: huruf kecil, tanpa aksen/tanda baca, ejaan dilipat, kata sambung dibuang. */
export function fold(s: string): string {
	return strip(s).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter((w) => w && !STOP.has(w)).map(foldTok).join(" ");
}
const GENERIC = new Set(GENERIC_RAW.split(/\s+/).filter(Boolean).map(foldTok));
GENERIC.add(fold("tata laksana")); GENERIC.add(fold("efek samping")); GENERIC.add(fold("faktor risiko")); GENERIC.add(fold("manifestasi klinis")); GENERIC.add(fold("pemeriksaan penunjang")); GENERIC.add(fold("pemeriksaan fisik"));
const isGeneric = (f: string) => !f || GENERIC.has(f) || f.split(" ").every((w) => GENERIC.has(w) || /^(\d+|[ivx]+)$/.test(w));

const SPLIT = /\s*\/\s*|\s+(?:dan|&|atau|vs\.?|versus|et)\s+|,\s*|;\s*|:\s+/i;
const LEAD = /^(termasuk|mis|misalnya|contoh|tanpa|dengan|terutama|khusus|bukan|selain|pada|akibat|karena|dan|atau|di|ke|non|bila|jika|kecuali|lihat|tipe|type|derajat|grade|stadium|kelas|fase|golongan)\b/i;
/** Singkatan sah bila hurufnya berurutan muncul di nama dan huruf pertamanya sama (PPOK ← penyakit paru obstruktif kronik). */
function acroOk(acr: string, name: string): boolean {
	const a = strip(acr).replace(/[^a-z0-9]/g, ""); const n = strip(name).replace(/[^a-z0-9 ]/g, " ").trim();
	if (a.length < 2 || !n || a[0] !== n[0]) return false;
	let j = 0; for (const ch of n) if (ch === a[j]) j++;
	return j >= a.length;
}

// ------------------------------------------------------------------ indeks nama penyakit
interface Hit { rank: number; len: number; id: string }
type Kind = "full" | "part" | "acro" | "alias" | "paren";
const RANK: Record<Kind, number> = { full: 0, part: 1, acro: 2, alias: 2, paren: 3 };
let IDX: Map<string, Hit[]> | null = null;
let BY_HEAD: Map<string, string[]> | null = null;
function index() {
	if (IDX && BY_HEAD) return { IDX, BY_HEAD };
	const m = new Map<string, Hit[]>();
	const add = (raw: string, id: string, kind: Kind, len: number) => {
		const k = fold(raw); if (!k || isGeneric(k)) return;
		if (kind !== "acro" && k.length < 4) return;
		const a = m.get(k); const h = { rank: RANK[kind], len, id };
		if (!a) m.set(k, [h]); else if (!a.some((x) => x.id === id)) a.push(h);
	};
	for (const d of DISEASES) {
		const len = d.name.length;
		for (const nm of [d.name, d.en ?? ""]) {
			if (!nm) continue;
			add(nm, d.id, "full", len);
			const base = nm.replace(/\s*\(.*?\)\s*/g, " ").trim(); add(base, d.id, "full", len);
			for (const p of nm.match(/\(([^)]*)\)/g) ?? []) {
				const inner = p.slice(1, -1); const list = /[,;&]|\s(?:dan|atau)\s/i.test(inner);
				for (const q0 of inner.split(SPLIT)) {
					const q = q0.trim(); if (!q) continue;
					if (/^[A-Z][A-Za-z0-9-]{1,9}$/.test(q) && (q.match(/[A-Z]/g) ?? []).length >= 2) { if (acroOk(q, base)) add(q, d.id, "acro", len); }
					else if (LEAD.test(q)) continue;
					else if (fold(q).split(" ").length >= 2) add(q, d.id, "paren", len);
					else if (!list && fold(q).length >= 5) add(q, d.id, "alias", len); // "(lepra)", "(kutil)"
				}
			}
			for (const part of base.split(SPLIT)) if (fold(part).length >= 5) add(part, d.id, "part", len);
		}
	}
	for (const a of m.values()) a.sort((x, y) => x.rank - y.rank || x.len - y.len);
	const bh = new Map<string, string[]>();
	for (const k of m.keys()) { const h = k.split(" ")[0]; const a = bh.get(h); if (a) a.push(k); else bh.set(h, [k]); }
	for (const a of bh.values()) a.sort((x, y) => y.length - x.length);
	IDX = m; BY_HEAD = bh;
	return { IDX: m, BY_HEAD: bh };
}

/** Kandidat nama dari satu judul catatan. */
function cands(title: string): { whole: string[]; swap: string[]; parts: string[] } {
	let t = title.replace(/\s+/g, " ").trim();
	t = t.split(/\s+(?:adalah|merupakan|yaitu|ialah|disebut)\s+/i)[0].replace(/[:：]\s*$/, "").trim();
	t = t.replace(/^\s*(?:\d+[.)]|[a-z][.)]|[-•–])\s+/i, "");
	if ((t.match(/\(/g) ?? []).length > (t.match(/\)/g) ?? []).length) t += ")";
	const base = t.replace(/\s*\(.*?\)\s*/g, " ").trim();
	const whole = [t, base, ...(t.match(/\(([^)]*)\)/g) ?? []).map((p) => p.slice(1, -1))];
	const parts = base.split(SPLIT);
	const f = (a: string[]) => [...new Set(a.map(fold).filter((x) => x && !isGeneric(x)))];
	const w = f(whole);
	// urutan Inggris ↔ Indonesia untuk judul dua kata ("Gout arthritis" ↔ "artritis gout")
	const sw: string[] = [];
	for (const x of w) { const t2 = x.split(" "); if (t2.length === 2) sw.push(`${t2[1]} ${t2[0]}`); }
	return { whole: w, swap: sw.filter((x) => !w.includes(x)), parts: f(parts).filter((x) => !w.includes(x)) };
}

/** Penyakit MedPro yang cocok dengan satu judul catatan (0–6 id). `loose` = judul tingkat atas (boleh mewakili beberapa penyakit). */
export function matchTitle(title: string, o: { loose?: boolean; why?: string[] } = {}): string[] {
	const { IDX: m, BY_HEAD: bh } = index();
	const { whole: w0, swap, parts } = cands(title);
	if (!w0.length && !parts.length) return [];
	const whole = [...w0, ...swap]; // urutan tertukar dipakai untuk "persis", "kelompok" & "mirip" — tidak untuk "awalan"
	const single = (k: string) => !k.includes(" ");
	// 1) sama persis (judul utuh dulu, lalu tiap bagian judul gabungan); kata tunggal hanya bila itu nama penyakit utuh
	const okKey = (c: string, x: Hit) => !single(c) || x.rank !== 1 || c.length >= 6;
	for (const c of whole) { const h = m.get(c)?.filter((x) => okKey(c, x)); if (h?.length) { o.why?.push(`persis:${c}`); return [h[0].id]; } }
	const multi = new Set<string>();
	for (const c of parts) { const h = m.get(c)?.filter((x) => x.rank <= 2 && okKey(c, x)); if (h?.length) multi.add(h[0].id); }
	if (multi.size) { o.why?.push("bagian"); return [...multi].slice(0, 4); }
	// 2) judul diawali nama penyakit ("Impetigo bulosa" → impetigo) — hanya nama utuh, atau bagian nama ≥ 2 kata
	for (const c of [...w0, ...parts]) {
		if (c.length < 5) continue;
		for (const k of bh.get(c.split(" ")[0]) ?? []) {
			if (k.length >= c.length || !c.startsWith(k + " ")) continue;
			if (single(k) && k.length < 6) continue;
			const h = m.get(k)!.find((x) => x.rank === 0 || (x.rank === 1 && (!single(k) || (k.length >= 7 && DZ_SUF.test(k))))); if (h) { o.why?.push(`awalan:${k}`); return [h.id]; }
		}
	}
	// 3) judul = awal nama penyakit ("Psoriasis" → psoriasis vulgaris; "Pneumonia" → pneumonia komunitas, …)
	for (const c of whole) {
		if (c.length < 5) continue;
		const ids = new Set<string>();
		for (const k of bh.get(c.split(" ")[0]) ?? []) if (k.startsWith(c + " ")) for (const h of m.get(k)!) if (h.rank === 0 || (h.rank >= 2 && !single(c))) ids.add(h.id);
		if (ids.size && ids.size <= (o.loose ? 6 : 3)) { o.why?.push(`kelompok:${c}`); return [...ids]; }
	}
	// 4) salah ketik ringan per kata ("Pancreatititis", "Ptyriasis rosea", "Delerium") — kata tunggal hanya bila panjang
	for (const c of [...whole, ...parts]) {
		const ct = c.split(" "); if (c.length < 6 || (ct.length === 1 && c.length < 10)) continue;
		const pre = new Set<string>();
		for (const k of [...(bh.get(ct[0]) ?? []), ...fuzzyHeads(bh, ct[0])]) {
			const kt = k.split(" "); if (kt.length < ct.length) continue;
			if (!ct.every((w, i) => w === kt[i] || (Math.min(w.length, kt[i].length) >= 9 && near(w, kt[i], ct.length === 1 ? 1 : 2)) || ext(w, kt[i]))) continue;
			const h = m.get(k)!.find((x) => x.rank <= 1 || (x.rank === 2 && !single(k))); if (!h) continue;
			if (kt.length === ct.length) { o.why?.push(`mirip:${k}`); return [h.id]; }
			if (h.rank === 0) pre.add(h.id);
		}
		if (pre.size && pre.size <= (o.loose ? 6 : 3)) { o.why?.push("mirip-awal"); return [...pre]; }
	}
	return [];
}
/** Jarak sunting ≤ 1 (kata 5–8 huruf) atau ≤ 2 (≥ 9 huruf). */
/** Akhiran khas nama penyakit — kata tunggal dari nama gabungan hanya dipakai sebagai awalan bila berakhiran begini. */
const DZ_SUF = /(itis|osis|oma|emia|iasis|ia|pati|patia|kel|isme|ism|asis|esis|plegia|algia|trofi|rea|ragia)$/;
/** Kata yang hanya berbeda akhiran (numular ~ numularis, migran ~ migrans). */
const ext = (a: string, b: string) => Math.min(a.length, b.length) >= 6 && a !== b && Math.abs(a.length - b.length) <= 3 && (a.startsWith(b) || b.startsWith(a));
function near(a: string, b: string, cap = 2): boolean {
	const L = Math.min(a.length, b.length); if (L < 5) return false;
	if (ext(a, b)) return true;
	const max = Math.min(cap, L >= 9 ? 2 : 1); if (Math.abs(a.length - b.length) > max) return false;
	let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		const cur = [i]; let best = i;
		for (let j = 1; j <= b.length; j++) { const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); cur.push(v); if (v < best) best = v; }
		if (best > max) return false; prev = cur;
	}
	return prev[b.length] <= max;
}
function fuzzyHeads(bh: Map<string, string[]>, w: string): string[] { if (w.length < 5) return []; const out: string[] = []; for (const [h, ks] of bh) if (h !== w && h[0] === w[0] && near(h, w)) out.push(...ks); return out; }

// ------------------------------------------------------------------ spesialisasi → bagian klinis MedPro
const SPEC: [RegExp, string][] = [
	[/^(ilmu )?(kesehatan )?(kulit|derma|ikkk|dermatovenereologi)/, "integumen"],
	[/^(geh|gastro|hepato|ilmu penyakit dalam gastro|pencernaan|saluran cerna|digestif)/, "gastro"],
	[/^(psikiatri|kesehatan jiwa|ilmu kedokteran jiwa|jiwa)\b/, "psikiatri"],
	[/^(kardio|jantung|kardiovaskular)/, "kardio"],
	[/^(pulmo|paru|respirasi|respirologi)/, "respirasi"],
	[/^(hemato|imunologi|tropmed|tropik|penyakit tropis|infeksi tropis|penyakit infeksi)/, "hii"],
	[/^(endokrin|metabolik)/, "endokrin"],
	[/^(ilmu )?bedah\b/, "bedah"],
	[/^(obstetri|ginekologi|obgyn|obsgyn|obsgin|kebidanan|kandungan)/, "obgyn"],
	[/^(nefro|ginjal)/, "ginjal"],
	[/^(mata|oftalmologi|tht|telinga hidung|indera|indra)/, "indera"],
];
export function bagOfTitle(t: string): string | undefined { const s = strip(t).replace(/\s+/g, " ").trim(); if (s.length > 45) return undefined; for (const [re, id] of SPEC) if (re.test(s)) return id; return undefined; }

// ------------------------------------------------------------------ hitung tautan untuk satu paket
export function linkPack(pk: RnPack): void {
	const N = pk.nodes.length;
	const desc = new Array<number>(N).fill(0);
	for (let i = N - 1; i >= 0; i--) { const p = pk.nodes[i].p; if (p >= 0) desc[p] += 1 + desc[i]; }
	const depth = new Array<number>(N).fill(0);
	for (let i = 0; i < N; i++) { const p = pk.nodes[i].p; depth[i] = p >= 0 ? depth[p] + 1 : 0; }
	const topics: RnTopic[] = []; const of = new Map<number, string[]>();
	for (let i = 0; i < N; i++) {
		const n = pk.nodes[i];
		if (n.pt || desc[i] < 2 || depth[i] < 1) continue;
		if (n.v && segText(pk, n.v).length > 0) continue;
		const t = segText(pk, n.k); if (!t || t.length > 100) continue;
		const ids = matchTitle(t, { loose: depth[i] <= 3 }); if (!ids.length) continue;
		// penyakit yang sudah diwakili leluhurnya tidak diulang
		const up = new Set<string>(); let p = n.p; let g = 0; while (p >= 0 && g++ < 60) { for (const x of of.get(p) ?? []) up.add(x); p = pk.nodes[p].p; }
		const keep = ids.filter((x) => !up.has(x)); of.set(i, ids);
		if (keep.length) topics.push({ n: i, dz: keep });
	}
	pk.topics = topics;
	const bag: [number, string][] = []; const bagged = new Set<number>();
	for (let i = 0; i < N; i++) {
		if (depth[i] > 3 || desc[i] < 3) continue;
		let p = pk.nodes[i].p; let inside = false; while (p >= 0) { if (bagged.has(p)) { inside = true; break; } p = pk.nodes[p].p; }
		if (inside) continue;
		const b = bagOfTitle(segText(pk, pk.nodes[i].k)); if (b) { bag.push([i, b]); bagged.add(i); }
	}
	pk.bag = bag;
	pk.mv = MATCH_VERSION;
}

/** Judul label umum ("Etiologi", "Tatalaksana", "Manifestasi klinis") — bukan nama topik. */
export const genericTitle = (t: string) => isGeneric(fold(t));
