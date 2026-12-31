/** Sidik isi resep. Dicatat saat resep masuk riwayat, supaya resep yang sudah disimpan tidak lagi ditawarkan sebagai pekerjaan yang belum selesai. Tanpa impor modul resep, karena dibaca juga oleh kerangka MedPro. */
interface D { pid?: string; pt?: unknown; dx?: string; dxId?: string; more?: unknown[]; lines?: object[]; tsp?: string }
const sidik = (d: D) => { const s = JSON.stringify([d.pid, d.pt, d.dx, d.dxId, d.more ?? [], (d.lines ?? []).map((l) => { const { k: _k, ...x } = l as { k?: string }; return x; })]); let n = 5381; for (let i = 0; i < s.length; i++) n = ((n << 5) + n + s.charCodeAt(i)) | 0; return `${s.length}.${n >>> 0}`; };
export const tandaiTersimpan = (d: object) => { (d as D).tsp = sidik(d as D); };
export const sudahDisimpan = (d?: object | null): boolean => { const t = (d as D | null | undefined)?.tsp; return !!d && !!t && t === sidik(d as D); };
