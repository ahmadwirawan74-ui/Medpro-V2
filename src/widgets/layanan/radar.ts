/** Radar hujan RainViewer: bingkai dua jam terakhir. Syarat layanannya: pemakaian pribadi dan edukasi, dengan sumber dicantumkan. */
import type { HubView } from "../../hub-view";
import { ambil, type Hasil } from "./jaring";
export interface Radar { host: string; b: { t: number; p: string }[] }
export const SUMBER_RADAR = { n: "RainViewer (pemakaian pribadi dan edukasi)", url: "https://www.rainviewer.com/" };
export const radar = (h: HubView, paksa = false): Promise<Hasil<Radar>> => ambil(h, "radar", "id", "https://api.rainviewer.com/public/weather-maps.json", (r) => { const j = r.json() as { host: string; radar?: { past?: { time: number; path: string }[] } }; if (!/^https:\/\/[\w.-]+\.rainviewer\.com$/.test(j.host) || !j.radar?.past) throw new TypeError("bentuk"); return { host: j.host, b: j.radar.past.map((x) => ({ t: x.time * 1e3, p: x.path })) }; }, { umur: 10, usang: 60, paksa });
export const ubin = (R: Radar, i: number) => `${R.host}${R.b[i].p}/256/{z}/{x}/{y}/2/1_1.png`;
export const ubinXY = (lat: number, lon: number, z: number) => { const n = 2 ** z, s = Math.sin((lat * Math.PI) / 180); return { x: ((lon + 180) / 360) * n, y: (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }; };
