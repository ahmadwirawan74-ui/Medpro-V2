/**
 * MedPro 3.2 — Paket data besar di luar main.js (agar instal lewat BRAT/Android tetap ringan):
 * - anatomi-hd.bin    : model anatomi laki-laki HD (12,9 MB; sebelum 11.0: anat3d-hd.bin, 22,5 MB)
 * - anatomi-perempuan.bin / anatomi-perempuan-hd.bin : model perempuan lengkap (5,8 MB / 13,9 MB)
 * - medpro-ocr.bin    : mesin OCR luring (±4,4 MB)
 * - anatomi.bin, medpro-dasar.bin : model anatomi ringan dan gambar bawaan (paket-dasar.ts)
 * Diunduh SEKALI dari GitHub Release versi yang sama, disimpan di folder plugin, lalu dipakai offline. Model anatomi hanya diunduh setelah pengguna menyetujui ukurannya.
 */
import { Notice, normalizePath, requestUrl } from "obsidian";
import type MedProPlugin from "./main";

export const HD_FILE = "anatomi-hd.bin";
/** Model perempuan lengkap: ringan 1,2 juta dan HD 3,3 juta segitiga. */
export const FEMALE_FILE = "anatomi-perempuan.bin";
export const FEMALE_HD_FILE = "anatomi-perempuan-hd.bin";
/** Nama paket sebelum 11.0. Tetap dibaca bila paket barunya belum ada, dan dihapus hanya setelah penggantinya terpasang dan lolos pemeriksaan. */
export const PAKET_LAMA: Record<string, string> = { "anatomi.bin": "anat3d.bin", "anatomi-hd.bin": "anat3d-hd.bin", "anatomi-perempuan.bin": "anat3d-female2.bin", "anatomi-perempuan-hd.bin": "anat3d-female2-hd.bin" };
/** 5.6: model organ perempuan lama (HRA saja) — dihapus otomatis setelah model 5.7 terpasang. */
export const OLD_FEMALE_FILE = "anat3d-female.bin";
export const OCR_FILE = "medpro-ocr.bin";
const REPOS = ["ahmadwirawan74-ui/Medpro-V2", "ahmadwirawan74-ui/medpro-all-in-one"];
export const packPath = (p: MedProPlugin, f: string) => normalizePath(`${p.manifest.dir ?? `${p.app.vault.configDir}/plugins/${p.manifest.id}`}/${f}`);
export async function packExists(p: MedProPlugin, f: string) { try { return await p.app.vault.adapter.exists(packPath(p, f)); } catch { return false; } }
export async function readPack(p: MedProPlugin, f: string): Promise<Uint8Array | null> {
	try { const g = (await packExists(p, f)) ? f : PAKET_LAMA[f] && (await packExists(p, PAKET_LAMA[f])) ? PAKET_LAMA[f] : ""; if (!g) return null; return new Uint8Array(await p.app.vault.adapter.readBinary(packPath(p, g))); } catch { return null; }
}
/** Ukuran berkas terpasang dalam bita; 0 bila belum ada. */
export async function ukuranPaket(p: MedProPlugin, f: string): Promise<number> { try { return (await p.app.vault.adapter.stat(packPath(p, f)))?.size ?? 0; } catch { return 0; } }
const busy = new Map<string, Promise<Uint8Array | null>>();
/** Unduh paket dari GitHub Release (versi ini → terbaru). `check` memvalidasi isi sebelum disimpan; alamatnya ikut diberikan supaya rilis versi yang sama bisa dicocokkan sidik jarinya. */
export function downloadPack(p: MedProPlugin, f: string, label: string, check: (b: Uint8Array, url: string) => string | null | Promise<string | null>, onStatus?: (t: string) => void): Promise<Uint8Array | null> {
	const cur = busy.get(f); if (cur) return cur;
	const job = (async () => {
		const urls: string[] = [];
		for (const r of REPOS) urls.push(`https://github.com/${r}/releases/download/${p.manifest.version}/${f}`, `https://github.com/${r}/releases/latest/download/${f}`);
		/* rilis yang lupa menyertakan paketnya: berkas yang sama ada di folder assets repo */ urls.push(`https://raw.githubusercontent.com/${REPOS[0]}/${p.manifest.version}/assets/${f}`, `https://raw.githubusercontent.com/${REPOS[0]}/main/assets/${f}`);
		let lastErr = "";
		for (const url of urls) {
			try {
				onStatus?.(`Mengunduh ${label}… (sekali saja)`);
				const r = await requestUrl({ url, method: "GET", throw: false });
				if (r.status < 200 || r.status >= 300) { lastErr = `HTTP ${r.status}`; continue; }
				const b = new Uint8Array(r.arrayBuffer);
				const bad = await check(b, url); if (bad) { lastErr = bad; continue; }
				await p.app.vault.adapter.writeBinary(packPath(p, f), r.arrayBuffer); const lama = PAKET_LAMA[f]; if (lama && (await packExists(p, lama))) try { await p.app.vault.adapter.remove(packPath(p, lama)); } catch { /* berkas lama dibiarkan */ }
				onStatus?.(`${label} terpasang`);
				return b;
			} catch (e) { lastErr = (e as Error).message; }
		}
		onStatus?.(`Gagal mengunduh ${label} (${lastErr}). Periksa internet lalu coba lagi.`);
		return null;
	})();
	busy.set(f, job); void job.finally(() => busy.delete(f));
	return job;
}
export async function removePack(p: MedProPlugin, f: string) { try { if (await packExists(p, f)) await p.app.vault.adapter.remove(packPath(p, f)); } catch { /* */ } new Notice("Paket dihapus"); }
/** Impor manual (cadangan bila tanpa internet). */
export function importPack(p: MedProPlugin, f: string, check: (b: Uint8Array) => string | null, done: (b: Uint8Array) => void) {
	const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".bin,application/octet-stream";
	inp.onchange = async () => { const x = inp.files?.[0]; if (!x) return; const buf = await x.arrayBuffer(); const b = new Uint8Array(buf); const bad = check(b); if (bad) { new Notice("File tidak valid: " + bad); return; } await p.app.vault.adapter.writeBinary(packPath(p, f), buf); done(b); };
	inp.click();
}
