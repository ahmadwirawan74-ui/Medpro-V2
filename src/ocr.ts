/**
 * MedPro 3.1 — OCR luring (tanpa internet) untuk foto hasil laboratorium.
 * Mesin Tesseract (WASM, model LSTM bahasa Inggris "best_int") dibundel di main.js sebagai gzip+base64,
 * dibuka hanya saat pertama kali dipakai lalu dijalankan di Web Worker dari Blob URL (tanpa CDN).
 */
import { gunzipSync, strFromU8 } from "fflate";
import { createWorker, Worker } from "tesseract.js";
import type MedProPlugin from "./main";
import { downloadPack, OCR_FILE, readPack } from "./packs";
import { LABP } from "./f-labtren";

let PL: MedProPlugin | null = null;
export function setOcrPlugin(p: MedProPlugin) { PL = p; }
/** Paket OCR "MPOC": inti WASM, worker, model eng (semuanya gzip). */
export function ocrCheck(b: Uint8Array): string | null { return b.length > 1e6 && String.fromCharCode(b[0], b[1], b[2], b[3]) === "MPOC" ? null : "bukan paket OCR MedPro"; }
function unpack(b: Uint8Array): [Uint8Array, Uint8Array, Uint8Array] { const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let o = 4; const out: Uint8Array[] = []; for (let i = 0; i < 3; i++) { const n = v.getUint32(o, true); o += 4; out.push(b.subarray(o, o + n)); o += n; } return out as [Uint8Array, Uint8Array, Uint8Array]; }
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
let W: Promise<Worker> | null = null;
const urls: string[] = [];

function worker(onProg?: (p: number, s: string) => void): Promise<Worker> {
	if (W) return W;
	W = (async () => {
		onProg?.(0.02, "Menyiapkan mesin OCR…");
		if (!PL) throw new Error("plugin belum siap");
		let pack = await readPack(PL, OCR_FILE);
		if (!pack || ocrCheck(pack)) pack = await downloadPack(PL, OCR_FILE, "mesin OCR (±4 MB)", ocrCheck, (t) => onProg?.(0.03, t));
		if (!pack) throw new Error("Mesin OCR belum terunduh — sambungkan internet sekali, atau pakai “Tempel teks”.");
		const [CORE, WORKER, ENG] = unpack(pack);
		const ENG64 = b64(ENG);
		// inti WASM + skrip worker digabung dalam SATU blob: TesseractCore sudah terdefinisi sebelum worker berjalan,
		// jadi tidak ada importScripts/fetch (aman di Obsidian desktop & mobile, tanpa CDN).
		const shim = `self.__MP_ENG=${JSON.stringify(ENG64)};(function(){var of=self.fetch;self.fetch=function(u,o){if(String(u).indexOf("eng.traineddata")>=0){var s=atob(self.__MP_ENG),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return Promise.resolve(new Response(a));}return of.apply(this,arguments);};})();`;
		const code = shim + "\n" + strFromU8(gunzipSync(CORE)) + "\n;\n" + strFromU8(gunzipSync(WORKER));
		const wk = URL.createObjectURL(new Blob([code], { type: "application/javascript" }));
		urls.push(wk);
		const w = await createWorker("eng", 1, {
			workerPath: wk, corePath: "bundled-core.wasm.js", langPath: "https://medpro.local/tessdata", workerBlobURL: false, cacheMethod: "none", gzip: true,
			logger: (m: { status: string; progress: number }) => onProg?.(m.status === "recognizing text" ? 0.4 + m.progress * 0.6 : 0.05 + m.progress * 0.3, ocrStatus(m.status)),
		});
		return w;
	})();
	W.catch(() => { W = null; });
	return W;
}
const ocrStatus = (s: string) => ({ "loading tesseract core": "Memuat mesin OCR…", "initializing tesseract": "Menyiapkan…", "loading language traineddata": "Memuat model bahasa…", "initializing api": "Menyiapkan…", "recognizing text": "Membaca teks…" } as Record<string, string>)[s] ?? s;

/** Perbesar & ubah ke abu-abu kontras tinggi agar foto HP lebih mudah dibaca. */
async function prep(src: Blob | string): Promise<HTMLCanvasElement> {
	const url = typeof src === "string" ? src : URL.createObjectURL(src);
	const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Gambar tidak bisa dibuka")); i.src = url; });
	const sc = Math.min(2.2, Math.max(1, 2000 / Math.max(img.width, img.height)));
	const cv = document.createElement("canvas"); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
	const g = cv.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, cv.width, cv.height);
	const d = g.getImageData(0, 0, cv.width, cv.height); const a = d.data;
	let sum = 0; for (let i = 0; i < a.length; i += 4) { const y = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; a[i] = y; sum += y; }
	const mean = sum / (a.length / 4);
	for (let i = 0; i < a.length; i += 4) { let y = (a[i] - mean) * 1.6 + 150; y = y < 0 ? 0 : y > 255 ? 255 : y; a[i] = a[i + 1] = a[i + 2] = y; }
	g.putImageData(d, 0, 0);
	if (typeof src !== "string") URL.revokeObjectURL(url);
	return cv;
}

export async function ocrImage(src: Blob | string, onProg?: (p: number, s: string) => void): Promise<string> {
	const w = await worker(onProg);
	const cv = await prep(src);
	const r = await w.recognize(cv);
	onProg?.(1, "Selesai");
	return r.data.text ?? "";
}
export async function disposeOcr() { if (W) { try { (await W).terminate(); } catch { /* */ } W = null; } for (const u of urls.splice(0)) URL.revokeObjectURL(u); }

// ---------------------------------------------------------------- pembaca teks hasil lab
/** Sinonim nama pemeriksaan di laporan lab Indonesia/Inggris → kunci LABP. */
const SYN: [string, RegExp][] = [
	["hb", /\b(h(a)?emoglobin|hgb|hb)\b/i],
	["ht", /\b(h(a)?ematokrit|hematocrit|hct|ht|pcv)\b/i],
	["leu", /\b(leu[ck]o[sc]it[e]?|leukosit|leucocyte|wbc|white blood)\b/i],
	["plt", /\b(trombosit|thrombocyte|platelet|plt|trombo)\b/i],
	["gds", /\b(gula darah sewaktu|gds|glukosa sewaktu|random (blood )?glucose|rbs|gdS)\b/i],
	["gdp", /\b(gula darah puasa|gdp|glukosa puasa|fasting (blood )?glucose|fbs)\b/i],
	["hba1c", /\bhb\s*a1c\b/i],
	["ur", /\b(ureum|urea|bun)\b/i],
	["cr", /\b(kreatinin|creatinine|creat|cr)\b/i],
	["na", /\b(natrium|sodium|na)\b/i],
	["k", /\b(kalium|potassium|k)\b/i],
	["cl", /\b(klorida|chloride|cl)\b/i],
	["ca", /\b(kalsium|calcium|ca)\b/i],
	["mg", /\b(magnesium|mg)\b(?!\s*\/)/i],
	["alb", /\b(albumin|alb)\b/i],
	["sgot", /\b(sgot|ast)\b/i],
	["sgpt", /\b(sgpt|alt)\b/i],
	["bil", /\b(bilirubin total|total bilirubin|bil(irubin)? ?t(otal)?)\b/i],
	["inr", /\binr\b/i],
	["aptt", /\b(a ?ptt)\b/i],
	["crp", /\b(crp|c-reactive)\b/i],
	["pct", /\b(prokalsitonin|procalcitonin|pct)\b/i],
	["lak", /\b(laktat|lactate)\b/i],
	["trop", /\b(troponin|trop|hs-?ctn[it]?)\b/i],
	["ph", /\bph\b/i],
	["pco2", /\bp(a)?co2\b/i],
	["hco3", /\bhco3\b/i],
];
export interface LabRead { k: string; v: number; raw: string; unit: string; conf: "ok" | "cek" }
/** Ambil angka pertama setelah nama pemeriksaan; koreksi satuan umum (trombosit/leukosit per µL → ×10³). */
export function parseLabText(text: string): LabRead[] {
	const out = new Map<string, LabRead>();
	const lines = text.replace(/\r/g, "").split("\n").map((l) => l.replace(/[|]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
	for (const line of lines) {
		for (const [k, re] of SYN) {
			if (out.has(k)) continue;
			const m = re.exec(line); if (!m) continue;
			// hindari "ph" dari kata lain dan K/Na/Ca pendek yang salah tangkap
			const rest = line.slice(m.index + m[0].length);
			const nm = /(-?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?|-?\d+(?:[.,]\d+)?)/.exec(rest.replace(/[Oo](?=\d)|(?<=\d)[Oo]/g, "0"));
			if (!nm) continue;
			let raw = nm[1]; let v: number;
			if (/^\d{1,3}([.,]\d{3})+$/.test(raw) && ["plt", "leu"].includes(k)) v = Number(raw.replace(/[.,]/g, ""));
			else v = Number(raw.replace(",", "."));
			if (!isFinite(v)) continue;
			const unit = (/\s*([a-zA-Zµ%\/^0-9.³]+(?:\/[a-zA-Zµ]+)?)/.exec(rest.slice(nm.index + raw.length))?.[1] ?? "").slice(0, 12);
			let conf: LabRead["conf"] = "ok";
			if ((k === "plt" || k === "leu") && v >= 1000) { v = v / 1000; conf = "cek"; }
			if (k === "hb" && v > 25 && v < 250) { v = v / 10; conf = "cek"; }
			const p = LABP.find((x) => x.k === k)!;
			// koma desimal hilang saat OCR ("5,8" terbaca 58) — HANYA untuk analit dengan batas fisiologis keras;
			// analit berentang lebar (CRP, prokalsitonin, enzim, trombosit…) tidak pernah digeser.
			const MAXP: Record<string, number> = { k: 10, na: 200, cl: 150, hb: 25, cr: 25, ca: 18, mg: 8, alb: 7, inr: 15, ph: 8, hba1c: 20, lak: 30 };
			const mx = MAXP[k];
			if (mx !== undefined && v > mx && !/[.,]/.test(raw)) { for (const f of [10, 100]) { const w = v / f; if (w <= mx && w >= (p.lo ?? 0) * 0.3) { v = w; conf = "cek"; break; } } }
			if (p.hi !== undefined && (v > p.hi * 20 || v < 0)) conf = "cek";
			if (["k", "na", "ca", "cl", "mg", "ph", "cr", "alb", "inr"].includes(k) && line.length > 80) conf = "cek";
			out.set(k, { k, v: Math.round(v * 1000) / 1000, raw: line.slice(0, 80), unit, conf });
			raw = "";
		}
	}
	return [...out.values()];
}
