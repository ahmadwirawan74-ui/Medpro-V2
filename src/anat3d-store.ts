/**
 * Data atlas anatomi 3D (Z-Anatomy, turunan BodyParts3D — CC BY-SA 4.0).
 * Model ringan (`anat3d.bin`) dan model HD (`anat3d-hd.bin`) dibaca dari folder plugin (paket-dasar.ts dan packs.ts).
 * Aset biner didekode bertahap: header saat pertama dipakai,
 * geometri per sistem saat sistem itu ditampilkan, definisi (Wikipedia, CC BY-SA) saat kartu info dibuka.
 */
import { strFromU8, unzlib, unzlibSync } from "fflate";
import { aset } from "./paket-dasar";
import { NAME_ID } from "./anat3d-names";
import { aid } from "./aid/index";

export interface APal { m: string; s: string; c: [number, number, number]; alt: [number, number, number] }
export interface AObj {
	i: number;          // indeks global
	n: string;          // nama asli (Inggris, dengan sufiks .l/.r)
	base: string;       // tanpa sufiks sisi
	side: "" | "l" | "r";
	sys: string;        // id sistem
	g: number;          // indeks grup induk (-1 bila tidak ada)
	v0: number; vn: number; t0: number; tn: number; // rentang verteks & segitiga di dalam sistemnya
	c: [number, number, number]; // pusat (koordinat dunia, meter)
	r: number;          // jari-jari kasar (meter)
	curve: boolean;     // berasal dari kurva (pembuluh/saraf)
	defHidden: boolean; // disembunyikan bawaan (fasia, bursa, pleura…) agar struktur di bawahnya terlihat
}
export interface ASys { id: string; name: string; nv: number; nt: number; off: [number, number, number]; objs: AObj[]; i32?: boolean }
export interface AGroup { i: number; name: string; parent: number; children: number[]; objs: number[] }

interface Head {
	v: number; profile?: string; /** 5.7: 1 = model perempuan lengkap (kerangka, otot, saraf, pembuluh, organ) */ full?: number; /** 5.7: generasi paket (2 = model 5.7) */ gen?: number; bmin: [number, number, number]; scale: [number, number, number]; palette: APal[];
	systems: { id: string; name: string; nv: number; nt: number; off: [number, number, number]; objs: (string | number)[][]; i32?: number }[];
	groups: [string, number][]; latin: Record<string, string>; defs: [number, number];
}

/** null = model ringan bawaan */
let SRC: Uint8Array | null = null; const sumber = (): Uint8Array => SRC ?? aset("anat3d");
let H: Head | null = null;
let GEO0 = 0;
let SYS: ASys[] = [];
let OBJ: AObj[] = [];
let GRP: AGroup[] = [];
let DEFS: Record<string, string> | null = null;

function u32(b: Uint8Array, o: number) { return b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24) >>> 0; }

/** Validasi cepat file model (header "ZA3D" + JSON terbaca). */
export function checkSource(b: Uint8Array): { ok: boolean; profile?: string; err?: string; tris?: number; full?: boolean; gen?: number } {
	try {
		if (String.fromCharCode(b[0], b[1], b[2], b[3]) !== "ZA3D") return { ok: false, err: "Bukan file model MedPro (header salah)" };
		const n = u32(b, 4);
		const h = JSON.parse(strFromU8(unzlibSync(b.subarray(8, 8 + n)))) as Head;
		return { ok: true, profile: h.profile ?? "lite", tris: h.systems.reduce((a, s) => a + s.nt, 0), full: h.full === 1, gen: h.gen ?? 1 };
	} catch (e) { return { ok: false, err: (e as Error).message }; }
}
/** Ganti sumber model (mis. paket HD dari folder plugin). Semua cache direset. */
export function setSource(b: Uint8Array | null) {
	SRC = b; H = null; GEO0 = 0; SYS = []; OBJ = []; GRP = []; DEFS = null; GEO.clear();
}
export const sourceProfile = () => load().profile ?? "lite";
/** 5.6: model aktif — "lite" (bawaan), "hd" (paket HD laki-laki), "female" (paket organ perempuan HRA). */
export type ModelKind = "lite" | "hd" | "female";
export const modelKind = (): ModelKind => (SRC === null ? "lite" : sourceProfile() === "female" ? "female" : "hd");
export const isHD = () => modelKind() === "hd";
export const isFemale = () => modelKind() === "female";
/** 5.7: model perempuan lengkap (struktur & nama sama dengan model laki-laki + organ reproduksi perempuan). */
export const isFullFemale = () => isFemale() && load().full === 1;
/** 5.7: model perempuan lengkap versi HD (±7,2 juta segitiga). */
export const isFemaleHD = () => isFullFemale() && load().systems.reduce((a, s) => a + s.nt, 0) > 3e6;
/** 5.7: tubuh lengkap (kerangka, otot, saraf, pembuluh) — model laki-laki atau perempuan 5.7. */
export const isCompleteBody = () => !isFemale() || isFullFemale();
/** Batas koordinat model (meter) dari header. */
export function modelBounds(): { min: [number, number, number]; max: [number, number, number] } {
	const h = load();
	return { min: [...h.bmin] as [number, number, number], max: [0, 1, 2].map((k) => h.bmin[k] + h.scale[k] * 65535) as [number, number, number] };
}

function load(): Head {
	if (H) return H;
	const BIN = sumber();
	if (String.fromCharCode(BIN[0], BIN[1], BIN[2], BIN[3]) !== "ZA3D") throw new Error("Aset anatomi 3D rusak");
	const n = u32(BIN, 4);
	H = JSON.parse(strFromU8(unzlibSync(BIN.subarray(8, 8 + n)))) as Head;
	GEO0 = 8 + n;
	const h = H;
	GRP = h.groups.map(([name, parent], i) => ({ i, name, parent, children: [], objs: [] }));
	for (const g of GRP) if (g.parent >= 0) GRP[g.parent].children.push(g.i);
	SYS = h.systems.map((s) => {
		const objs = s.objs.map((r) => {
			const n = r[0] as string;
			const m = /\.([lr])$/.exec(n);
			const o: AObj = {
				i: OBJ.length, n, base: n.replace(/\.[lr]$/, ""), side: (m ? m[1] : "") as AObj["side"], sys: s.id, g: r[1] as number,
				v0: r[2] as number, vn: r[3] as number, t0: r[4] as number, tn: r[5] as number,
				c: [0, 1, 2].map((k) => h.bmin[k] + (r[6 + k] as number) * h.scale[k]) as [number, number, number],
				r: Math.max(0.004, (r[9] as number) / 1000), curve: r[10] === "C", defHidden: r[11] === 1,
			};
			OBJ.push(o);
			if (o.g >= 0) GRP[o.g].objs.push(o.i);
			return o;
		});
		return { id: s.id, name: s.name, nv: s.nv, nt: s.nt, off: s.off, objs, i32: !!s.i32 };
	});
	fixSides(OBJ);
	return h;
}
/**
 * 7.3: audit menemukan pasangan kiri–kanan yang namanya tertukar pada data sumber (mis. bulu mata, ligamen lateral
 * sendi temporomandibular, ligamen bundar rahim): objek ".l" berada di sisi kanan tubuh (x < 0) dan sebaliknya.
 * Kerangka tubuh: +x = kiri pasien. Hanya pasangan yang KEDUANYA terbalik yang ditukar (struktur yang memang
 * menyeberang garis tengah, mis. n. vagus kanan sampai lambung, tidak disentuh).
 */
function fixSides(all: AObj[]) {
	const by = new Map<string, { l?: AObj; r?: AObj }>();
	for (const o of all) { if (!o.side) continue; const k = o.sys + "|" + o.base; const e = by.get(k) ?? {}; e[o.side] = o; by.set(k, e); }
	for (const { l, r } of by.values()) {
		if (!l || !r || !(l.c[0] < -0.01 && r.c[0] > 0.01)) continue;
		l.side = "r"; l.n = l.base + ".r"; r.side = "l"; r.n = r.base + ".l";
	}
}

export const head = () => load();
/** 5.8: model bawaan (laki-laki ringan) — untuk perbandingan ♂/♀. */
export const embeddedBin = (): Uint8Array => aset("anat3d");
export const systems = () => (load(), SYS);
export const objects = () => (load(), OBJ);
export const groups = () => (load(), GRP);
export const palette = () => load().palette;

export interface SysGeo { pos: Float32Array; pal: Uint8Array; idx: Uint32Array; objOfVert: Uint16Array }
const GEO = new Map<string, SysGeo>();
/** 5.8: data sistem yang sudah diinflasi di worker (paralel), dipakai sekali oleh sysGeo. */
const RAW = new Map<string, Uint8Array>();
let RAWSRC: Uint8Array | null = null;
/**
 * 5.8 — muat lebih cepat: inflasi zlib beberapa sistem SEKALIGUS di worker (fflate async, tiap sistem satu worker)
 * sebelum geometri dibangun, sehingga utas utama tidak membeku dan inti CPU lain ikut bekerja. Bila worker tidak
 * tersedia/gagal/terlalu lama, sysGeo kembali ke dekode sinkron seperti biasa.
 */
export function prefetchGeo(ids: string[], timeoutMs = 20000): Promise<void> {
	try {
		load();
		const src = sumber(); if (RAWSRC !== src) { RAW.clear(); RAWSRC = src; }
		const todo = [...new Set(ids)].filter((id) => !GEO.has(id) && !RAW.has(id) && SYS.some((x) => x.id === id));
		if (!todo.length || typeof Worker === "undefined") return Promise.resolve();
		const jobs = todo.map((id) => new Promise<void>((res) => {
			const sy = SYS.find((x) => x.id === id)!; const [off, len, rawLen] = sy.off;
			try {
				unzlib(src.slice(GEO0 + off, GEO0 + off + len), { size: rawLen, consume: true }, (err, data) => {
					if (!err && data && data.length === rawLen && sumber() === src && !GEO.has(id)) RAW.set(id, data);
					res();
				});
			} catch { res(); }
		}));
		return Promise.race([Promise.all(jobs).then(() => undefined), new Promise<void>((res) => window.setTimeout(res, timeoutMs))]);
	} catch { return Promise.resolve(); }
}

function decodePos(raw: Uint8Array, s: ASys, h: Head): Float32Array {
	const nv = s.nv; const pos = new Float32Array(nv * 3);
	let p = 0;
	for (let c = 0; c < 3; c++) {
		const lo = raw.subarray(p, p + nv), hi = raw.subarray(p + nv, p + 2 * nv); p += 2 * nv;
		const b = h.bmin[c], sc = h.scale[c];
		for (const o of s.objs) {
			let q = 0;
			for (let k = o.v0; k < o.v0 + o.vn; k++) {
				const z = lo[k] | (hi[k] << 8);
				const d = (z >>> 1) ^ -(z & 1);
				q = (q + d) & 0xffff;
				pos[k * 3 + c] = b + q * sc;
			}
		}
	}
	return pos;
}
/** 5.8: posisi verteks satu sistem TANPA disimpan (untuk hitungan sekali jalan, mis. kedalaman diseksi) — hemat memori. */
export function sysPositions(id: string): Float32Array {
	const g = GEO.get(id); if (g) return g.pos;
	const h = load();
	const s = SYS.find((x) => x.id === id); if (!s) throw new Error("sistem tidak dikenal " + id);
	const [off, len, rawLen] = s.off;
	const SRC = sumber(), pre = RAWSRC === SRC ? RAW.get(id) : undefined; if (pre) RAW.delete(id);
	return decodePos(pre ?? unzlibSync(SRC.subarray(GEO0 + off, GEO0 + off + len), { out: new Uint8Array(rawLen) }), s, h);
}
/** Dekode geometri satu sistem (posisi float32 meter, palet per verteks, indeks global dalam sistem). */
export function sysGeo(id: string): SysGeo {
	const g = GEO.get(id); if (g) return g;
	const h = load();
	const s = SYS.find((x) => x.id === id); if (!s) throw new Error("sistem tidak dikenal " + id);
	const [off, len, rawLen] = s.off;
	const SRC = sumber(), pre = RAWSRC === SRC ? RAW.get(id) : undefined; if (pre) RAW.delete(id);
	const raw = pre ?? unzlibSync(SRC.subarray(GEO0 + off, GEO0 + off + len), { out: new Uint8Array(rawLen) });
	const nv = s.nv, nt = s.nt;
	const pos = decodePos(raw, s, h);
	let p = 6 * nv;
	const pal = raw.slice(p, p + nv); p += nv;
	const ni = nt * 3;
	const lo = raw.subarray(p, p + ni), hi = raw.subarray(p + ni, p + 2 * ni);
	const b2 = s.i32 ? raw.subarray(p + 2 * ni, p + 3 * ni) : null, b3 = s.i32 ? raw.subarray(p + 3 * ni, p + 4 * ni) : null;
	const idx = new Uint32Array(ni);
	const objOfVert = new Uint16Array(nv);
	s.objs.forEach((o, oi) => {
		let hw = 0;
		for (let k = o.t0 * 3; k < (o.t0 + o.tn) * 3; k++) {
			const code = b2 ? (lo[k] | (hi[k] << 8) | (b2[k] << 16) | (b3![k] << 24)) >>> 0 : lo[k] | (hi[k] << 8);
			const v = hw - code;
			if (code === 0) hw++;
			idx[k] = o.v0 + v;
		}
		objOfVert.fill(oi, o.v0, o.v0 + o.vn);
	});
	const out = { pos, pal, idx, objOfVert };
	GEO.set(id, out);
	return out;
}

/** Definisi singkat (Wikipedia, bahasa Inggris) untuk nama dasar struktur/grup. */
export function definition(base: string): string | undefined {
	const h = load();
	if (!DEFS) { const SRC = sumber(); DEFS = JSON.parse(strFromU8(unzlibSync(SRC.subarray(GEO0 + h.defs[0], GEO0 + h.defs[0] + h.defs[1])))) as Record<string, string>; }
	return DEFS[base] ?? DEFS[base.replace(/\s*\(.*?\)\s*/g, " ").trim()];
}

export const latinOf = (base: string) => load().latin[base] ?? "";
const SIDE_ID = { l: " kiri", r: " kanan", "": "" };
const ABBR: [RegExp, string][] = [
	[/^Musculus /, "M. "], [/^Musculi /, "Mm. "], [/^Arteria /, "A. "], [/^Arteriae /, "Aa. "], [/^Vena /, "V. "], [/^Venae /, "Vv. "],
	[/^Nervus /, "N. "], [/^Nervi /, "Nn. "], [/^Ligamentum /, "Lig. "], [/^Ligamenta /, "Ligg. "], [/^Ramus /, "R. "], [/^Rami /, "Rr. "],
	[/^Nodus /, "Nl. "], [/^Nodi /, "Nll. "], [/^Tendo /, "Tendo "], [/^Articulatio /, "Art. "], [/^Articulationes /, "Artt. "],
];
/** Nama Latin TA2 versi singkat (M./A./V./N./Lig.), seperti di buku anatomi Indonesia. */
export function latinShort(base: string): string {
	let l = latinOf(base).replace(/^\((.*)\)$/, "$1");
	for (const [re, r] of ABBR) if (re.test(l)) { l = l.replace(re, r); break; }
	return l;
}
export const cleanEn = (base: string) => base.replace(/^\((.*)\)$/, "$1").replace(/^\[(.*)\]$/, "$1").replace(/\*/g, "").replace(/\s+/g, " ").trim();
/** Nama tampilan: nama Indonesia (kamus) → Latin singkat → Inggris, plus sisi kiri/kanan. */
export function nameOf(o: AObj | string): string {
	const base = typeof o === "string" ? o : o.base;
	const side = typeof o === "string" ? "" : o.side;
	const id = aid(base)?.id ?? NAME_ID[base] ?? NAME_ID[cleanEn(base)];
	return (id ?? (latinShort(base) || cleanEn(base))) + SIDE_ID[side];
}
/** Nama pendek untuk label 3D (tanpa keterangan dalam kurung). */
export function shortName(o: AObj | string): string {
	const n = nameOf(o);
	const s = n.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
	return s.length >= 3 ? s : n;
}
export const hasIdName = (base: string) => base in NAME_ID || !!aid(base)?.id;
export const groupName = (g: AGroup) => {
	// 5.6: grup model perempuan memakai akhiran "(kiri)/(kanan)"
	const m = /^(.*) \((kiri|kanan)\)$/.exec(g.name);
	const b = m ? m[1] : g.name;
	const n = aid(b)?.id ?? NAME_ID[b] ?? (latinShort(b) || b);
	return m ? `${n} ${m[2]}` : n;
};
/** Nama Latin: dari kamus 3.0 bila ada, lalu TA2. */
export const latinFull = (base: string) => aid(base)?.la ?? latinOf(base);

/** Rantai grup dari akar ke grup terdekat. */
export function groupChain(gi: number): AGroup[] {
	const out: AGroup[] = []; const G = groups();
	let g = gi; let guard = 0;
	while (g >= 0 && guard++ < 40) { out.unshift(G[g]); g = G[g].parent; }
	return out;
}
/** Semua objek di bawah grup (rekursif). */
export function objsUnder(gi: number): number[] {
	const G = groups(); const out: number[] = []; const st = [gi];
	while (st.length) { const g = G[st.pop()!]; out.push(...g.objs); st.push(...g.children); }
	return out;
}
