/** Alat Pemeriksaan — penyimpanan. Laci sendiri di dalam data MedPro; catatan CPPT, luka, partograf, dan data lama tidak pernah diubah dari sini. */
import { docName } from "../../f-common";
import { gudang, simpan, type HubView } from "../../f9/dasar";
import { uid } from "../../kit";
import type { Opsi, Rekaman } from "./tipe";
export interface Profil { ppm?: number; t?: number; cara?: string; w: number; h: number; dpr: number; sensor?: { roll: number; pitch: number; t: number }; derau?: { db: number; t: number; lat?: string }; jarak?: number }
export interface Paket { id: string; t: string; L: string[]; bawaan?: boolean }
export interface Sesi { id: string; t: number; paket: string; nama: string; pid?: string; L: { id: string; st: "belum" | "selesai" | "lewat"; r?: string }[] }
export interface Simpanan { H: Rekaman[]; fav: string[]; akhir: string[]; prof: Record<string, Profil>; opsi: Record<string, Opsi>; tampil: "kisi" | "daftar"; paket: Paket[]; sesi: Sesi | null; draf: Rekaman | null; his: Record<string, { L: { a: number; z?: number; kuat?: string }[]; pid?: string }>; widget?: string[]; terakhirPid?: string }
export const S = (hub: Pick<HubView, "plugin">) => gudang<Simpanan>(hub, "klinis", "alatperiksa", () => ({ H: [], fav: [], akhir: [], prof: {}, opsi: {}, tampil: "kisi", paket: [], sesi: null, draf: null, his: {} }));
export const simpanS = (hub: Pick<HubView, "plugin">) => simpan(hub);
/** Kunci perangkat sama dengan alat lama, sehingga kalibrasi kartu yang sudah tersimpan tetap dipakai. */
export const kunciDev = () => `${window.screen.width}x${window.screen.height}@${window.devicePixelRatio}`;
export const labelDev = () => `${/Android/i.test(navigator.userAgent) ? "Android" : /iPhone|iPad/i.test(navigator.userAgent) ? "iOS" : /Mac/i.test(navigator.userAgent) ? "macOS" : /Win/i.test(navigator.userAgent) ? "Windows" : "Linux"} ${window.screen.width}×${window.screen.height}, skala ${Math.round(window.devicePixelRatio * 100) / 100}`;
export const catatPakai = (hub: HubView, id: string) => { const s = S(hub); s.akhir = [id, ...s.akhir.filter((x) => x !== id)].slice(0, 12); simpan(hub); };
export const favorit = (hub: HubView, id: string) => { const s = S(hub), on = !s.fav.includes(id); s.fav = on ? [...s.fav, id] : s.fav.filter((x) => x !== id); simpan(hub); return on; };
export const opsiDari = (hub: HubView, id: string, awal: Opsi): Opsi => ({ ...awal, ...(S(hub).opsi[id] ?? {}) });
export const oleh = (hub: HubView) => docName(hub);
export function tambah(hub: HubView, r: Omit<Rekaman, "id">): Rekaman { const x: Rekaman = { id: uid(), ...r }, s = S(hub); s.H.unshift(x); s.draf = null; simpan(hub); return x; }
export const riwayat = (hub: HubView, f: { alat?: string; pid?: string } = {}) => S(hub).H.filter((x) => (!f.alat || x.alat === f.alat) && (f.pid === undefined || (x.pid ?? "") === f.pid));
export const hapus = (hub: HubView, id: string) => { const s = S(hub); s.H = s.H.filter((x) => x.id !== id); simpan(hub); };
/** Jejak goresan bisa besar; pengguna dapat melepasnya tanpa membuang angka hasil. */
export const buangJejak = (hub: HubView) => { let n = 0; for (const x of S(hub).H) if (x.J) { delete x.J; n++; } simpan(hub); return n; };
export const ukuranData = (hub: HubView) => JSON.stringify(S(hub).H).length;
