/** Alat Pemeriksaan — jembatan perintah antara alat yang sedang berjalan dan pengendali (papan tik, jendela kedua, atau perangkat kedua). Tidak pernah membawa identitas pasien. */
import type { Perintah } from "../core/tipe";
type Per = (c: Perintah, isi?: string) => boolean;
interface Pendengar { status: (t: string) => void; alat: (nama: string, L: Perintah[]) => void }
const L = new Set<Pendengar>(); let per: Per | null = null, nama = "", boleh: Perintah[] = [], akhir = "";
export const REMOTE = {
	pasang(n: string, b: Perintah[], f: Per) { nama = n; boleh = b; per = f; for (const x of L) x.alat(n, b); },
	lepas() { per = null; nama = ""; boleh = []; akhir = ""; for (const x of L) { x.alat("", []); x.status("Tidak ada pemeriksaan berjalan"); } },
	/** Kalimat keadaan (tingkat, optotipe, hitungan), tanpa nama atau nomor rekam medis. */
	kirim(t: string) { akhir = t; for (const x of L) x.status(t); },
	perintah(c: Perintah, isi?: string): boolean { return !!per && (boleh.includes(c) || c === "selesai") && per(c, isi); },
	dengar(p: Pendengar) { L.add(p); p.alat(nama, boleh); p.status(akhir || (nama ? "" : "Tidak ada pemeriksaan berjalan")); return () => { L.delete(p); }; },
	aktif: () => ({ nama, boleh }),
};
