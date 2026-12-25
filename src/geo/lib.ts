/**
 * MedPro 5.5 — pemuat MapLibre GL JS 5.24.0 (berkas dist resmi, BSD-3-Clause; lihat THIRD_PARTY_NOTICES.md).
 *
 * Pustaka dibundel terkompresi (gzip+base64) dan baru dijalankan saat peta pertama kali dibuka, sehingga tidak
 * menambah waktu muat plugin. Berkas dist dijalankan apa adanya (cabang CommonJS dari pembungkus UMD) — tidak
 * diubah oleh esbuild — karena MapLibre membangun kode web worker-nya dari teks fungsinya sendiri.
 */
import { gunzipSync, strFromU8 } from "fflate";
import ML_JS from "../../vendor/maplibre-gl-5.24.0/maplibre-gl.js?gzb64";
import ML_CSS from "../../vendor/maplibre-gl-5.24.0/maplibre-gl.css?gzb64";
import type { MLib, MLMap } from "./types";

export const MAPLIBRE_VERSION = "5.24.0";

export function b64ToU8(b64: string): Uint8Array {
	const bin = atob(b64); const u = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
	return u;
}
export const gunzipText = (b64: string) => strFromU8(gunzipSync(b64ToU8(b64)));

/** Teks bawaan peta dalam bahasa Indonesia. */
export const LOCALE: Record<string, string> = {
	"CooperativeGesturesHandler.WindowsHelpText": "Tekan Ctrl sambil menggulir untuk memperbesar peta",
	"CooperativeGesturesHandler.MacHelpText": "Tekan ⌘ sambil menggulir untuk memperbesar peta",
	"CooperativeGesturesHandler.MobileHelpText": "Gunakan dua jari untuk menggeser peta",
	"NavigationControl.ZoomIn": "Perbesar", "NavigationControl.ZoomOut": "Perkecil", "NavigationControl.ResetBearing": "Arah utara",
	"Popup.Close": "Tutup", "AttributionControl.ToggleAttribution": "Atribusi peta", "AttributionControl.MapFeedback": "Masukan peta",
	"ScaleControl.Kilometers": "km", "ScaleControl.Meters": "m",
};

let LIB: Promise<MLib> | null = null;
/** Muat MapLibre sekali (dicache). Menolak (reject) bila gagal — pemanggil menampilkan keadaan galat. */
export function loadMapLibre(): Promise<MLib> {
	if (LIB) return LIB;
	LIB = new Promise<MLib>((res, rej) => {
		// beri kesempatan UI menggambar keadaan "memuat" lebih dulu
		window.setTimeout(() => {
			try {
				injectCss();
				const code = gunzipText(ML_JS);
				const mod: { exports: unknown } = { exports: {} };
				// eslint-disable-next-line @typescript-eslint/no-implied-eval
				new Function("module", "exports", code)(mod, mod.exports);
				const ml = mod.exports as MLib;
				if (!ml || typeof ml.Map !== "function") throw new Error("MapLibre tidak termuat");
				res(ml);
			} catch (e) { LIB = null; rej(e instanceof Error ? e : new Error(String(e))); }
		}, 16);
	});
	return LIB;
}

function injectCss() {
	if (document.getElementById("mp-maplibre-css")) return;
	const s = document.createElement("style");
	s.id = "mp-maplibre-css";
	s.textContent = gunzipText(ML_CSS);
	document.head.appendChild(s);
}

/** WebGL tersedia? (MapLibre membutuhkan WebGL; bila tidak ada, MedPro memakai peta SVG sederhana.) */
let GL: boolean | null = null;
export function webglOk(): boolean {
	if (GL !== null) return GL;
	try { const c = document.createElement("canvas"); GL = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { GL = false; }
	return GL;
}

// ------------------------------------------------------------------ daftar peta aktif (agar konteks WebGL selalu dilepas)
const LIVE = new Set<{ map: MLMap; el: HTMLElement; off?: () => void }>();
export function trackMap(map: MLMap, el: HTMLElement, off?: () => void) { const r = { map, el, off }; LIVE.add(r); return () => { if (LIVE.delete(r)) { try { r.off?.(); } catch { /* */ } try { map.remove(); } catch { /* */ } } }; }
/** Lepas peta yang wadahnya sudah tidak ada di halaman (dipanggil tiap kali halaman MedPro digambar ulang). */
export function sweepMaps(all = false) {
	// peta layar penuh yang halaman asalnya sudah hilang (mis. halaman digambar ulang) ikut ditutup
	document.querySelectorAll<HTMLElement>(".mp-geo-overlay").forEach((o) => { const h = (o as unknown as { __home?: HTMLElement }).__home; if (all || !h?.isConnected) o.remove(); });
	for (const r of [...LIVE]) if (all || !r.el.isConnected) { LIVE.delete(r); try { r.off?.(); } catch { /* */ } try { r.map.remove(); } catch { /* */ } }
}
export const liveMapCount = () => LIVE.size;
/** Dipanggil saat plugin dinonaktifkan. */
export function unloadGeo() { sweepMaps(true); document.getElementById("mp-maplibre-css")?.remove(); }

/** Hormati "kurangi gerak" (sistem atau pengaturan MedPro). */
export function reducedMotion(root?: HTMLElement | null): boolean {
	try { if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true; } catch { /* */ }
	return !!root?.closest(".mp")?.hasClass("mp-no-motion");
}
