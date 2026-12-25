/** Mesin tata letak Widget Studio: kisi berkolom tetap, tanpa tumpang tindih, rapat ke atas. Murni hitungan supaya bisa diuji tanpa layar. */
export interface Kotak { id: string; x: number; y: number; w: number; h: number; /** terkunci: tidak pernah digeser oleh widget lain */ diam?: boolean }
export const tabrak = (a: Kotak, b: Kotak) => a.id !== b.id && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const baca = (a: Kotak, b: Kotak) => a.y - b.y || a.x - b.x;
/** Pastikan kotak muat di kisi. */
export const jepit = (k: Kotak, kol: number): Kotak => { const w = Math.max(1, Math.min(kol, Math.round(k.w))), h = Math.max(1, Math.round(k.h)); return { ...k, w, h, x: Math.max(0, Math.min(kol - w, Math.round(k.x) || 0)), y: Math.max(0, Math.round(k.y) || 0) }; };
const bebas = (k: Kotak, L: Kotak[]) => !L.some((o) => tabrak(k, o));
/** Naik setinggi mungkin; bila bertabrakan, turun sampai bebas. */
function taruh(k: Kotak, L: Kotak[]): Kotak { const q = { ...k }; while (!bebas(q, L)) q.y++; while (q.y > 0 && bebas({ ...q, y: q.y - 1 }, L)) q.y--; return q; }
/** Rapatkan semua widget ke atas. Kolom tiap widget tetap; yang terkunci tidak bergerak. */
export function rapat(L: Kotak[], kol: number): Kotak[] {
	const A = L.map((k) => jepit(k, kol)), out: Kotak[] = []; for (const k of A.filter((x) => x.diam).sort(baca)) { const q = { ...k }; while (!bebas(q, out)) q.y++; out.push(q); }
	for (const k of A.filter((x) => !x.diam).sort(baca)) out.push(taruh(k, out)); const P = new Map(out.map((k) => [k.id, k])); return L.map((k) => P.get(k.id)!);
}
/** Bertukar tempat: widget yang tertindih masuk ke tempat lama widget yang dipindah, bila di sana muat tanpa mengganggu yang lain. */
function tukar(k: Kotak, m: Kotak, L: Kotak[]): Kotak[] | null {
	if (k.w !== m.w || k.h !== m.h) return null; const T = L.filter((q) => tabrak(q, m)); if (!T.length || T.some((q) => q.diam)) return null; const x0 = Math.min(...T.map((q) => q.x)), y0 = Math.min(...T.map((q) => q.y)); if (Math.max(...T.map((q) => q.x + q.w)) - x0 > k.w || Math.max(...T.map((q) => q.y + q.h)) - y0 > k.h) return null;
	const S = L.filter((q) => !T.includes(q)), P = T.map((q) => ({ ...q, x: k.x + q.x - x0, y: k.y + q.y - y0 })); return P.every((q) => bebas(q, S) && !tabrak(q, m)) ? [...S, ...P] : null;
}
/** Pindahkan atau ubah ukuran satu widget; yang lain menyingkir lalu dirapatkan. */
export function pindah(L: Kotak[], id: string, ke: Partial<Pick<Kotak, "x" | "y" | "w" | "h">>, kol: number): Kotak[] {
	const k = L.find((q) => q.id === id); if (!k || k.diam) return rapat(L, kol); const m = jepit({ ...k, ...ke }, kol), T = tukar(k, m, L.filter((q) => q.id !== id)); if (T) return rapat(L.map((q) => (q.id === id ? m : T.find((z) => z.id === q.id)!)), kol); const lain = rapat(L.filter((q) => q.id !== id), kol), out: Kotak[] = lain.filter((q) => q.diam);
	while (!bebas(m, out)) m.y++; out.push(m); for (const q of lain.filter((x) => !x.diam).sort(baca)) { const z = { ...q }; while (!bebas(z, out)) z.y++; out.push(z); }
	// yang dipindah menang bila sebaris; lalu semuanya dirapatkan dengan urutan baru
	const urut = out.filter((q) => !q.diam).sort((a, b) => a.y - b.y || (a.id === id ? -1 : b.id === id ? 1 : a.x - b.x)), jadi: Kotak[] = out.filter((q) => q.diam); for (const q of urut) jadi.push(taruh(q, jadi)); const P = new Map(jadi.map((q) => [q.id, q])); return L.map((q) => P.get(q.id)!);
}
/** Susun dari daftar berurut: tiap widget masuk ke celah paling atas, lalu paling kiri, yang muat. */
export function susun(L: { id: string; w: number; h: number; diam?: boolean }[], kol: number, awal: Kotak[] = []): Kotak[] {
	const out: Kotak[] = [...awal], baru: Kotak[] = []; for (const k of L) { const w = Math.min(kol, k.w); let q: Kotak | null = null; for (let y = 0; !q; y++) for (let x = 0; x + w <= kol; x++) { const c: Kotak = { id: k.id, x, y, w, h: k.h, diam: k.diam }; if (bebas(c, out)) { q = c; break; } } out.push(q); baru.push(q); } return baru;
}
/** Ubah susunan ke jumlah kolom lain dengan urutan baca yang sama. */
export const alih = (L: Kotak[], kol: number): Kotak[] => { const S = susun([...L].sort(baca), kol), P = new Map(S.map((k) => [k.id, k])); return L.map((k) => P.get(k.id)!); };
export const tinggi = (L: Kotak[]) => L.reduce((n, k) => Math.max(n, k.y + k.h), 0);
/** Periksa susunan: tidak keluar kisi dan tidak tumpang tindih. */
export const sah = (L: Kotak[], kol: number) => L.every((k) => k.x >= 0 && k.y >= 0 && k.x + k.w <= kol) && L.every((k, i) => L.slice(i + 1).every((o) => !tabrak(k, o)));
