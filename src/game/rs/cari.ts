/** Pencarian lokal tanpa AI: pencocokan maksud pertanyaan bebas dan pencarian diagnosis yang tahan salah ketik. */
import type { RefDx, Tanya } from "./tipe";

const HENTI = new Set("yang di ke dari dan atau itu ini nya ya dok dokter pak bu mbak mas bapak ibu saya anda kamu boleh mau tolong apa apakah ada adakah gimana bagaimana kalau kalo sih dong deh kah pernah sudah sedang lagi juga dengan untuk pada jadi kan coba ceritakan jelaskan sebutkan rasanya merasa terasa".split(" "));
const SAMA: Record<string, string> = { gak: "tidak", ga: "tidak", nggak: "tidak", enggak: "tidak", udah: "sudah", demem: "demam", panas: "demam", meriang: "demam", anget: "demam", pilek: "ingus", ingusan: "ingus", umbel: "ingus", mampet: "mampet", tersumbat: "mampet", buntu: "mampet", tenggorok: "tenggorokan", nelen: "telan", menelan: "telan", telen: "telan", sesek: "sesak", ngos: "sesak", engap: "sesak", bengek: "sesak", asma: "asma", pusing: "kepala", obatnya: "obat", obatan: "obat", minum: "minum", makan: "makan", kapan: "kapan", lama: "kapan", mulai: "kapan", awal: "kapan", alergik: "alergi", elergi: "alergi", rokok: "rokok", merokok: "rokok", ngerokok: "rokok", kerja: "kerja", pekerjaan: "kerja", bekerja: "kerja", kerjaan: "kerja", kantor: "kerja", keluarga: "keluarga", serumah: "rumah", tertular: "tular", menular: "tular", nular: "tular", hamil: "hamil", mens: "haid", menstruasi: "haid", takut: "khawatir", kuatir: "khawatir", cemas: "khawatir", harapan: "harap", berharap: "harap", vaksin: "imun", vaksinasi: "imun", imunisasi: "imun", bepergian: "pergi", perjalanan: "pergi", berpergian: "pergi", dahak: "dahak", berdahak: "dahak", lendir: "dahak", riak: "dahak", darah: "darah", berdarah: "darah", bab: "bab", mencret: "diare", muntah: "muntah", mual: "mual", eneg: "mual", kuping: "telinga", idung: "hidung", penyakit: "sakit", diderita: "sakit", dahulu: "dulu", sebelumnya: "dulu", terdahulu: "dulu", nyeri: "nyeri", sakit: "sakit", perih: "nyeri", skala: "skala", nafas: "napas", bernafas: "napas", bernapas: "napas", nginep: "rawat", dirawat: "rawat", opname: "rawat", operasi: "operasi", jamu: "herbal", suplemen: "herbal", vitamin: "herbal", diabetes: "gula", kencing: "kencing", turunan: "keluarga", keturunan: "keluarga" };
/** Kata yang terlalu umum untuk dianggap topik tersendiri. */
const UMUM = new Set("sakit badan orang siapa tinggal berapa hari sering lain rumah banyak sama malam".split(" "));
/** Buang imbuhan ringan supaya “batuknya”, “berbatuk”, dan “batuk” dianggap sama. */
export function akar(k: string): string {
	if (SAMA[k]) return SAMA[k]; let s = k.replace(/(nya|kah|lah|pun)$/, ""); if (SAMA[s]) return SAMA[s];
	if (s.length > 6) s = s.replace(/^(ber|ter|di|per)/, ""); if (s.length > 6) s = s.replace(/^(meng|men|mem|me)/, ""); if (s.length > 6) s = s.replace(/(kan|an|i)$/, ""); return SAMA[s] ?? s;
}
export const katakan = (t: string) => t.toLowerCase().replace(/[^a-z0-9₂° ]+/g, " ").split(/\s+/).filter(Boolean);
const pokok = (t: string) => katakan(t).filter((k) => !HENTI.has(k)).map(akar).filter((k) => k && !HENTI.has(k));
/** Jarak sunting dengan batas, untuk salah ketik. */
export function jarak(a: string, b: string, maks = 2): number {
	if (Math.abs(a.length - b.length) > maks) return maks + 1; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) { const c = [i]; let m = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p[j - 1]); m = Math.min(m, c[j]); } if (m > maks) return maks + 1; p = c; } return p[b.length];
}
const mirip = (a: string, b: string) => (a === b ? 1 : a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)) ? 0.86 : a.length >= 5 && b.length >= 5 && jarak(a, b, 1) <= 1 ? 0.8 : a.length >= 8 && jarak(a, b, 2) <= 2 ? 0.66 : 0);

export interface Cocok { t: Tanya; nilai: number }
/** Urutkan pertanyaan skenario menurut kedekatan maksud. Tidak pernah membuat jawaban baru. */
export function cocokkan(teks: string, daftar: Tanya[]): Cocok[] {
	const P = pokok(teks); if (!P.length) return []; const D = daftar.map((t) => ({ t, frasa: t.k.split(",").map((f) => pokok(f)).filter((f) => f.length), d: new Set(pokok(t.d)) }));
	const df = new Map<string, number>(); for (const x of D) for (const w of new Set([...x.frasa.flat(), ...x.d])) df.set(w, (df.get(w) ?? 0) + 1); const idf = (w: string) => Math.log(1 + D.length / (df.get(w) ?? 0.6)), total = P.reduce((a, w) => a + idf(w), 0) || 1;
	return D.map(({ t, frasa, d }) => {
		let s = 0; for (const f of frasa) { let kena = 0, bobot = 0; for (const w of f) { const m = Math.max(0, ...P.map((p) => mirip(p, w))); kena += m * idf(w); bobot += idf(w); } const lengkap = kena / (bobot || 1), dipakai = P.reduce((a, p) => a + Math.max(0, ...f.map((w) => mirip(p, w))) * idf(p), 0) / total; s = Math.max(s, lengkap * 0.62 + dipakai * 0.46); }
		const k = P.reduce((a, p) => a + Math.max(0, ...[...d].map((w) => mirip(p, w))) * idf(p), 0) / total; return { t, nilai: Math.min(1, Math.max(s, k * 0.86)) };
	}).filter((x) => x.nilai > 0.16).sort((a, b) => b.nilai - a.nilai);
}
/** Keputusan: tanya langsung bila yakin, minta pemain memilih bila ragu, atau tidak dikenali. */
export function maksud(teks: string, daftar: Tanya[]): { yakin: Tanya | null; pilihan: Tanya[] } {
	const c = cocokkan(teks, daftar); if (!c.length) return { yakin: null, pilihan: [] }; const [a, b] = c, kata = (t: Tanya) => [...t.k.split(",").flatMap(pokok), ...pokok(t.d)], semua = daftar.flatMap(kata), punya = kata(a.t);
	// kata pokok lain yang dikenal (mis. “demam sejak kapan”) tidak boleh diabaikan: lebih baik pemain memilih sendiri
	const sisa = pokok(teks).some((p) => !UMUM.has(p) && !punya.some((w) => mirip(p, w) > 0) && semua.some((w) => mirip(p, w) >= 0.8)), yakin = a.nilai >= 0.62 && !(sisa && b && b.nilai > 0.3) && (!b || a.nilai - b.nilai >= 0.07 || (a.nilai >= 0.97 && b.nilai < 0.97)) ? a.t : null;
	return { yakin, pilihan: c.slice(0, 4).map((x) => x.t) };
}

/** Cari diagnosis lewat nama Indonesia, nama Inggris, singkatan, atau kode ICD-10. */
export function cariDx(q: string, daftar: RefDx[], n = 12): RefDx[] {
	const s = q.trim().toLowerCase(); if (s.length < 2) return []; const K = katakan(s).map((w) => w.replace(/^ph/, "f")), icd = s.replace(/[^a-z0-9.]/g, "");
	return daftar.map((d) => {
		const nama = d.n.toLowerCase(), lain = (d.s ?? "").toLowerCase(), kata = katakan(nama + " " + lain).map((w) => w.replace(/^ph/, "f")); let v = 0; if (/^[a-z]\d/.test(icd) && d.icd.toLowerCase().startsWith(icd)) v = 3; else if (nama.startsWith(s)) v = 2.6; else if (lain.split(",").some((x) => x.trim() === s)) v = 2.5; else if (nama.includes(s) || lain.includes(s)) v = 2; else { const m = K.map((w) => Math.max(0, ...kata.map((x) => (x.startsWith(w) ? 1 : w.length > 3 && jarak(w, x.slice(0, w.length + 1), w.length > 6 ? 2 : 1) <= (w.length > 6 ? 2 : 1) ? 0.7 : 0)))); v = Math.min(...m) > 0 ? m.reduce((a, b) => a + b, 0) / m.length : 0; } return { d, v: v ? v - d.n.length / 400 : 0 };
	}).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n).map((x) => x.d);
}
