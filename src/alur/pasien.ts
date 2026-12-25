/**
 * Pasien dihapus atau dua data ganda digabung: data alur kasus, draf, dan versi yang bertabrakan ikut diurus.
 * Tugas jaga tidak dihapus di sini, karena tugas hilang lebih berbahaya daripada tugas tanpa nama pasien.
 */
import type { HubView } from "../hub-view"; import { med } from "../medis"; import { alur, type Alur } from "./inti"; import { isiSidik } from "./dok"; import { buangDraf, perangkat, semuaDraf, type DrafC, type KonflikD } from "./draf"; import { pasienR, type KonflikR } from "./perangkat";
const DAFTAR = ["fakta", "susul", "kalk", "dok", "msl", "alih", "tanda", "tanya", "beres"] as const; type Isi = { id?: string; pid?: string; vid?: string }; type X = { cpDrafs?: Record<string, DrafC>; cpDraft?: DrafC; drafK?: KonflikD[]; konf10?: KonflikR[] };
const punya = (h: HubView) => !!(med(h.plugin) as unknown as { x?: { alur10?: Alur } }).x?.alur10, xp = (h: HubView) => ((med(h.plugin) as unknown as { x?: X }).x ??= {});
/** Dipanggil sesudah pengguna memastikan penghapusan pasien. */
export function hapusPasienA10(h: HubView, pid: string) {
	if (punya(h)) { const A = alur(h), L = A as unknown as Record<string, Isi[]>; for (const s of A.susul) if (s.pid === pid) delete A.pj[s.id]; for (const k of DAFTAR) L[k] = L[k].filter((x) => x.pid !== pid); delete A.lihat[pid]; }
	for (const d of semuaDraf(h)) if (d.pid === pid) buangDraf(h, d.pid, d.nid); const x = xp(h); if (x.drafK) x.drafK = x.drafK.filter((q) => q.a.pid !== pid && q.b.pid !== pid); if (x.konf10) x.konf10 = x.konf10.filter((q) => pasienR(q) !== pid);
}
/** Data ganda digabung: semuanya berpindah ke pasien yang dipertahankan. Isi dokumen final tidak berubah; segelnya hanya diperbarui bila sebelumnya utuh. */
export function gabungPasienA10(h: HubView, dari: string, ke: string) {
	const x = xp(h), alergi = (s: string) => (s === `id:${dari}:alergi` ? `id:${ke}:alergi` : s);
	if (punya(h)) {
		const A = alur(h), utuh = new Set(A.dok.filter((d) => d.pid === dari && d.fin && d.fin.h === isiSidik(d)).map((d) => d.id)); for (const k of DAFTAR) for (const r of (A as unknown as Record<string, Isi[]>)[k]) if (r.pid === dari) { r.pid = ke; if (r.vid === "r:" + dari) r.vid = "r:" + ke; }
		for (const d of A.dok) { for (const t of d.tok) t.f = alergi(t.f); if (utuh.has(d.id)) d.fin!.h = isiSidik(d); } for (const q of A.kalk) for (const k in q.in) q.in[k] = alergi(q.in[k]); for (const f of A.fakta) if (f.ganti) f.ganti = alergi(f.ganti); for (const m of A.msl) for (const b of [...m.dukung, ...m.lawan]) if (b.f) b.f = alergi(b.f); for (const b of A.beres) { b.ids = b.ids.map(alergi); b.k = b.k.split(dari).join(ke); }
		const a = A.lihat[dari], b = A.lihat[ke]; if (a) { A.lihat[ke] = b ? { kini: Math.min(a.kini, b.kini), lalu: Math.min(a.lalu, b.lalu) } : a; delete A.lihat[dari]; }
	}
	/* draf: bila keduanya punya catatan baru yang belum disimpan, kedua versi masuk pusat beda versi */
	const D = (x.cpDrafs ??= {}); for (const d of semuaDraf(h)) if (d.pid === dari) { const n: DrafC = { ...d, pid: ke, note: { ...d.note, pid: ke } }, k = ke + "|" + (d.nid || ""), l = D[k]; buangDraf(h, dari, d.nid); if (l) (x.drafK ??= []).push({ id: "kd" + Date.now().toString(36) + (x.drafK?.length ?? 0), k, t: Date.now(), j: "cppt", a: JSON.parse(JSON.stringify(l)) as DrafC, b: n, da: perangkat(h.plugin), db: perangkat(h.plugin) }); else { D[k] = n; x.cpDraft ??= n; } }
	for (const q of x.drafK ?? []) for (const d of [q.a, q.b]) if (d.pid === dari) { d.pid = ke; d.note.pid = ke; q.k = ke + "|" + (d.nid || ""); } if (x.konf10) x.konf10 = x.konf10.filter((q) => !(q.j === "pasien" && q.a.id === dari)); for (const q of x.konf10 ?? []) for (const r of [q.a, q.b]) if (r.pid === dari) r.pid = ke;
}
