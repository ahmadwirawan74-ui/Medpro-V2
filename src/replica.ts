/**
 * MedPro 3.2 — Mesin replika sederhana (dipakai server CPPT tim & sinkron kalender lewat Obsidian Sync).
 * Setiap butir punya kunci (mis. "pt:abc"), stempel waktu `u`, dan isi `d` (null = dihapus).
 * Perubahan lokal dideteksi dengan sidik (hash) isi; butir terbaru (u terbesar) menang.
 */
export interface RepItem { k: string; u: number; d: unknown | null; by?: string; /** 10.0: hitungan versi per perangkat (butir klinis) */ v?: Record<string, number>; /** 10.0: sidik isi, untuk mengenali berkas yang rusak atau tercampur */ c?: string }
export interface RepMeta { h: Record<string, string>; u: Record<string, number>; since: number }
export const newMeta = (): RepMeta => ({ h: {}, u: {}, since: 0 });
export function hashOf(x: unknown): string { const s = JSON.stringify(x) ?? ""; let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ":" + s.length; }

/** Butir lokal yang berubah/dihapus sejak sinkron terakhir. */
export function localChanges(meta: RepMeta, cur: Map<string, unknown>, by: string): RepItem[] {
	const out: RepItem[] = []; const now = Date.now();
	for (const [k, d] of cur) { const h = hashOf(d); if (meta.h[k] !== h) out.push({ k, u: Math.max(now, (meta.u[k] ?? 0) + 1), d, by }); }
	for (const k of Object.keys(meta.h)) if (!cur.has(k) && meta.h[k] !== "∅") out.push({ k, u: Math.max(now, (meta.u[k] ?? 0) + 1), d: null, by });
	return out;
}
/** Tandai butir sebagai tersinkron. */
export function markSynced(meta: RepMeta, items: RepItem[]) { for (const it of items) { meta.h[it.k] = it.d === null ? "∅" : hashOf(it.d); meta.u[it.k] = it.u; } }
/** Terapkan butir dari luar bila lebih baru. Mengembalikan jumlah yang diterapkan. */
export function applyRemote(meta: RepMeta, items: RepItem[], cur: Map<string, unknown>, apply: (k: string, d: unknown | null) => void): number {
	let n = 0;
	for (const it of items) {
		const have = meta.u[it.k] ?? 0;
		if (it.u <= have) continue;
		const localDirty = cur.has(it.k) ? meta.h[it.k] !== hashOf(cur.get(it.k)) : false;
		if (localDirty && (meta.u[it.k] ?? 0) > it.u) continue;
		if (it.d === null) { if (cur.has(it.k)) { apply(it.k, null); n++; } meta.h[it.k] = "∅"; }
		else { if (hashOf(cur.get(it.k)) !== hashOf(it.d)) { apply(it.k, it.d); n++; } meta.h[it.k] = hashOf(it.d); }
		meta.u[it.k] = it.u;
	}
	return n;
}
