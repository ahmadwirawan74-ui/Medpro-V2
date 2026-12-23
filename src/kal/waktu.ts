/**
 * Mesin tanggal & jam kalender. Murni, tanpa impor. Tanggal selalu teks "YYYY-MM-DD" dan dihitung sebagai nomor hari,
 * jadi agenda sepanjang hari tidak pernah bergeser karena UTC. Jam = menit sejak 00.00 di zona yang disebut.
 */
export type Tgl = string;
export const p2 = (n: number) => String(n).padStart(2, "0");
/** nomor hari sejak 1970-01-01 (kalender, tanpa zona) */
export const noHari = (d: Tgl) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
export const dariNo = (n: number): Tgl => { const x = new Date(n * 864e5); return `${x.getUTCFullYear()}-${p2(x.getUTCMonth() + 1)}-${p2(x.getUTCDate())}`; };
export const tambah = (d: Tgl, n: number) => dariNo(noHari(d) + n);
export const selisih = (a: Tgl, b: Tgl) => noHari(b) - noHari(a);
/** 0 = Minggu … 6 = Sabtu */
export const hariKe = (d: Tgl) => (((noHari(d) + 4) % 7) + 7) % 7;
export const hariDlmBulan = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const bln = (d: Tgl) => d.slice(0, 7);
export const awalBulan = (d: Tgl) => d.slice(0, 7) + "-01";
export const akhirBulan = (d: Tgl) => `${d.slice(0, 7)}-${p2(hariDlmBulan(+d.slice(0, 4), +d.slice(5, 7)))}`;
/** geser n bulan; tanggal yang tidak ada menjadi hari terakhir bulan itu */
export const tambahBulan = (d: Tgl, n: number, tgl = +d.slice(8, 10)): Tgl => { const t = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n, y = Math.floor(t / 12), m = (t % 12) + 1; return `${String(y).padStart(4, "0")}-${p2(m)}-${p2(Math.min(tgl, hariDlmBulan(y, m)))}`; };
export const awalMinggu = (d: Tgl, mulai = 1) => tambah(d, -((hariKe(d) - mulai + 7) % 7));
export const sah = (d: unknown): d is Tgl => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && dariNo(noHari(d)) === d;
export const mnt = (s?: string) => { if (!s) return NaN; const m = /^(\d{1,2})[:.](\d{2})$/.exec(s); if (!m) return NaN; const v = +m[1] * 60 + +m[2]; return v >= 0 && v <= 1440 ? v : NaN; };
export const jamS = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${p2(Math.floor(x / 60))}:${p2(x % 60)}`; };
/** tampilan Indonesia memakai titik */
export const jamT = (m: number) => jamS(m).replace(":", ".");
/** lama dari jam mulai ke jam selesai; selesai ≤ mulai berarti melewati tengah malam */
export const lama = (a: number, b: number) => { const d = b - a; return d > 0 ? d : d + 1440; };
export const durT = (m: number) => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h && r ? `${h} jam ${r} mnt` : h ? `${h} jam` : `${r} mnt`; };

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], HR = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const tglP = (d: Tgl, o: { hari?: boolean; pendek?: boolean; th?: boolean } = {}) => `${o.hari === false ? "" : (o.pendek ? HR : HARI)[hariKe(d)] + ", "}${+d.slice(8, 10)} ${(o.pendek ? BL : BULAN)[+d.slice(5, 7) - 1]}${o.th ? " " + d.slice(0, 4) : ""}`;
export const blnP = (d: Tgl) => `${BULAN[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

// ---------------------------------------------------------------- zona waktu
export const ZONA_ID: [string, string, number][] = [["Asia/Jakarta", "WIB", 420], ["Asia/Makassar", "WITA", 480], ["Asia/Jayapura", "WIT", 540]];
const TETAP = new Map<string, number>([...ZONA_ID.map(([z, , o]) => [z, o] as [string, number]), ["Asia/Pontianak", 420], ["UTC", 0]]);
const F = new Map<string, Intl.DateTimeFormat | null>();
const fmt = (z: string) => { let f = F.get(z); if (f === undefined) { try { f = new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }); } catch { f = null; } F.set(z, f); } return f; };
export const zonaSah = (z: string) => TETAP.has(z) || !!fmt(z);
export const zonaAlat = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Makassar"; } catch { return "Asia/Makassar"; } };
export const namaZona = (z: string) => ZONA_ID.find((x) => x[0] === z)?.[1] ?? (z === "Asia/Pontianak" ? "WIB" : z.split("/").pop()!.replace(/_/g, " "));
/** selisih zona dari UTC pada saat itu, dalam menit */
export function geser(z: string, ep: number): number {
	const t = TETAP.get(z); if (t !== undefined) return t; const f = fmt(z); if (!f) return -new Date(ep).getTimezoneOffset();
	const o: Record<string, number> = {}; for (const p of f.formatToParts(new Date(ep))) o[p.type] = +p.value;
	return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute, o.second) - Math.floor(ep / 1000) * 1000) / 6e4);
}
/** saat (epoch) dari tanggal + menit di sebuah zona */
export function keEp(d: Tgl, m: number, z: string): number { const w = noHari(d) * 864e5 + m * 6e4, t = TETAP.get(z); if (t !== undefined) return w - t * 6e4; let e = w - geser(z, w) * 6e4; const g = geser(z, e); e = w - g * 6e4; return e; }
export function dariEp(ep: number, z: string): { d: Tgl; m: number } { const w = ep + geser(z, ep) * 6e4, n = Math.floor(w / 864e5); return { d: dariNo(n), m: Math.floor((w - n * 864e5) / 6e4) }; }

// ---------------------------------------------------------------- Hijriah (tabular)
export const BULAN_H = ["Muharam", "Safar", "Rabiulawal", "Rabiulakhir", "Jumadilawal", "Jumadilakhir", "Rajab", "Syakban", "Ramadan", "Syawal", "Zulkaidah", "Zulhijah"];
/** Kalender Hijriah hisab tabular (siklus 30 tahun, awal 16 Juli 622). Bisa beda 1–2 hari dari penetapan resmi. `kor` = koreksi hari. */
export function hijriah(d: Tgl, kor = 0): { h: number; b: number; t: number } {
	const jd = noHari(d) + 2440588 + kor, l0 = jd - 1948440 + 10632, n = Math.floor((l0 - 1) / 10631), l1 = l0 - 10631 * n + 354;
	const j = Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) + Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238), l = l1 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29, b = Math.floor((24 * l) / 709);
	return { h: l - Math.floor((709 * b) / 24), b, t: 30 * n + j - 30 };
}
