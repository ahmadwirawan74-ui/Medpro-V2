/** Tempat yang dipakai widget cuaca, matahari, dan salat. Bawaan Makassar; tidak pernah menebak lokasi perangkat tanpa izin. */
import type { HubView } from "../../hub-view";
import { simpan, toko } from "../core/toko";
import { ambil, Galat10 } from "./jaring";
export interface Tempat { n: string; r?: string; lat: number; lon: number; tz: string; src: "bawaan" | "cari" | "gps" }
export const MAKASSAR: Tempat = { n: "Makassar", r: "Sulawesi Selatan", lat: -5.15, lon: 119.43, tz: "Asia/Makassar", src: "bawaan" };
interface TL { tempat?: Tempat[]; lok?: number }
const T = (h: HubView) => toko(h) as unknown as TL;
export const tempat = (h: HubView): Tempat => { const t = T(h); return t.tempat?.[t.lok ?? 0] ?? MAKASSAR; };
export const semuaTempat = (h: HubView): Tempat[] => (T(h).tempat?.length ? T(h).tempat! : [MAKASSAR]);
export const kunciL = (l: Tempat) => `${l.lat.toFixed(2)},${l.lon.toFixed(2)}`;
const dengar = new Set<() => void>(); export const saatTempat = (f: () => void) => { dengar.add(f); return () => void dengar.delete(f); };
const kabar = () => { for (const f of [...dengar]) f(); };
export function pakaiTempat(h: HubView, i: number) { T(h).lok = i; simpan(h); kabar(); }
export function tambahTempat(h: HubView, l: Tempat) { const t = T(h), L = (t.tempat ??= [MAKASSAR]), b = { ...l, lat: +l.lat.toFixed(2), lon: +l.lon.toFixed(2) }, i = L.findIndex((x) => kunciL(x) === kunciL(b)); if (i >= 0) t.lok = i; else { L.push(b); t.lok = L.length - 1; } simpan(h); kabar(); }
export function hapusTempat(h: HubView, i: number) { const t = T(h), L = t.tempat ?? []; if (L.length < 2) return; L.splice(i, 1); t.lok = Math.min(t.lok ?? 0, L.length - 1); if ((t.lok ?? 0) === i) t.lok = 0; simpan(h); kabar(); }
interface GeoJ { results?: { name: string; latitude: number; longitude: number; timezone?: string; admin1?: string; country?: string }[] }
export async function cariTempat(h: HubView, q: string): Promise<Tempat[]> { const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=id&format=json`, r = await ambil<Tempat[]>(h, "tempat", q.toLowerCase(), u, (x) => ((x.json() as GeoJ).results ?? []).map((g) => ({ n: g.name, r: [g.admin1, g.country].filter(Boolean).join(", "), lat: g.latitude, lon: g.longitude, tz: g.timezone ?? "Asia/Makassar", src: "cari" as const })), { umur: 1440 }); if (!r.d) throw new Galat10(r.galat || "Tidak dapat mencari tempat", "luring"); return r.d; }
/** GPS hanya diminta sesudah tombolnya ditekan. Koordinat dibulatkan sekitar 1 km sebelum disimpan maupun dikirim. */
export const gps = (h: HubView) => new Promise<Tempat>((ya, tidak) => { if (!navigator.geolocation) { tidak(new Error("Perangkat ini tidak menyediakan GPS")); return; } navigator.geolocation.getCurrentPosition((p) => { const l: Tempat = { n: "Lokasi saya", r: `${Math.abs(p.coords.latitude).toFixed(2)}° ${p.coords.latitude < 0 ? "LS" : "LU"}, ${Math.abs(p.coords.longitude).toFixed(2)}° ${p.coords.longitude < 0 ? "BB" : "BT"}`, lat: p.coords.latitude, lon: p.coords.longitude, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, src: "gps" }; tambahTempat(h, l); ya(l); }, (e) => tidak(new Error(e.code === 1 ? "Izin lokasi ditolak. Pilih kota secara manual." : e.code === 3 ? "GPS terlalu lama menjawab. Coba di tempat terbuka." : "Lokasi tidak tersedia di perangkat ini.")), { maximumAge: 6e5, timeout: 15e3, enableHighAccuracy: false }); });
