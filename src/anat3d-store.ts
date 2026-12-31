/**
 * Data atlas anatomi 3D (Z-Anatomy, turunan BodyParts3D — CC BY-SA 4.0).
 * Model ringan (`anatomi.bin`) dan model HD (`anatomi-hd.bin`) dibaca dari folder plugin (paket-dasar.ts dan packs.ts).
 * 11.0: format v4 (tools/anat-lab) menyimpan normal, bayangan celah, kadar tendo, dan arah serat otot dari mesh penuh, serta lembar pengetahuan.
 * Paket lama (v2, `anat3d*.bin`) tetap terbaca, jadi pemasangan lama tidak pernah kehilangan modelnya.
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
export interface ASys { id: string; name: string; nv: number; nt: number; off: [number, number, number]; objs: AObj[]; i32?: boolean; /** v4: jumlah kode indeks tambahan */ ex?: number; /** v4: lebar potongan tengah tiap otot (mm), untuk ukuran guratan serat */ uk?: number[] }
export interface AGroup { i: number; name: string; parent: number; children: number[]; objs: number[] }

interface Head {
	v: number; profile?: string; /** 5.7: 1 = model perempuan lengkap (kerangka, otot, saraf, pembuluh, organ) */ full?: number; /** 5.7: generasi paket (2 = model 5.7) */ gen?: number; /** batas tubuh yang sebenarnya (tools/anat-lab/batas.mjs) */ bb?: number[]; bmin: [number, number, number]; scale: [number, number, number]; palette: APal[];
	systems: { id: string; name: string; nv: number; nt: number; off: [number, number, number]; objs: (string | number)[][]; i32?: number; ex?: number; uk?: number[] }[];
	/** v4: letak lembar tambahan (perlekatan otot, penanda bernama, pengetahuan). */ lab?: Record<"mesh" | "lekat" | "tanda" | "ilmu", [number, number]> & { gambar?: [number, number]; ixg?: Record<string, [number, number]> };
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
	SRC = b; H = null; GEO0 = 0; SYS = []; OBJ = []; GRP = []; DEFS = null; GEO.clear(); LAB = null;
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
/** Batas koordinat model (meter) dari header. */
export function modelBounds(): { min: [number, number, number]; max: [number, number, number] } {
	const h = load();
	if (h.bb) return { min: h.bb.slice(0, 3) as [number, number, number], max: h.bb.slice(3) as [number, number, number] };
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
		return { id: s.id, name: s.name, nv: s.nv, nt: s.nt, off: s.off, objs, i32: !!s.i32, ex: s.ex, uk: s.uk };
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

export interface SysGeo { pos: Float32Array; pal: Uint8Array; idx: Uint32Array; objOfVert: Uint16Array;
	/** v4: normal (int8 x 4), bayangan celah 0..63 bersama sistemnya dan sendirian, kadar tendo 0..63, koordinat melintang serat 0..1023. */
	nor?: Int8Array; ao?: Uint8Array; ao1?: Uint8Array; tendo?: Uint8Array; serat?: [Uint16Array, Uint16Array] }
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

interface Bagian4 { id: string; nv: number; nt: number; ex: number; objs: { v0: number; vn: number; t0: number; tn: number }[]; serat: boolean }
/**
 * Pembaca sandi mesh v4 (penulisnya tools/anat-lab/sandi.py). Tiap segitiga adalah lanjutan dari salah satu 16 sisi terakhir;
 * letak dan sifat titik baru ditebak dari segitiga sebelumnya, yang tersimpan hanya selisihnya. `hanyaLetak` melewati sifat lain.
 */
function uraiV4(R: Uint8Array, s: Bagian4, bm: number[], sc: number[], hanyaLetak = false) {
	const { nv, nt, ex: nx } = s, O = s.objs, idx = new Uint32Array(nt * 3), ref = new Int32Array(nv * 3).fill(-1), Q = new Int32Array(48); let p = nt; const xl = p, xh = p + nx; p += 2 * nx; let e = 0;
	for (const o of O) {
		const v0 = o.v0; let hw = 0, kp = 0; const put = (a: number, b: number, c: number) => { const j = (kp++ & 15) * 3; Q[j] = a; Q[j + 1] = b; Q[j + 2] = c; };
		for (let t = o.t0; t < o.t0 + o.tn; t++) {
			const c = R[t]; let x: number, y: number, z: number;
			if (c < 32) {
				const j = ((kp - 1 - (c & 15)) & 15) * 3, u = Q[j], v = Q[j + 1], w = Q[j + 2];
				if (c < 16) { z = hw++; const r = (v0 + z) * 3; ref[r] = v0 + u; ref[r + 1] = v0 + v; ref[r + 2] = v0 + w; } else { z = hw - 1 - (R[xl + e] | (R[xh + e] << 8)); e++; }
				x = v; y = u; put(z, x, y); put(y, z, x);
			} else {
				let d = R[xl + e] | (R[xh + e] << 8); e++; x = d === 65535 ? hw++ : hw - 1 - d; d = R[xl + e] | (R[xh + e] << 8); e++; y = d === 65535 ? hw++ : hw - 1 - d; d = R[xl + e] | (R[xh + e] << 8); e++; z = d === 65535 ? hw++ : hw - 1 - d;
				put(z, x, y); put(y, z, x); put(x, y, z);
			}
			const k = t * 3; idx[k] = v0 + x; idx[k + 1] = v0 + y; idx[k + 2] = v0 + z;
		}
	}
	const q16 = new Int32Array(nv), b16 = () => { for (const o of O) { const a = o.v0, b = a + o.vn; for (let v = a; v < b; v++) { const z = R[p + v] | (R[p + nv + v] << 8), d = (z >> 1) ^ -(z & 1), u = ref[v * 3]; q16[v] = ((u >= 0 ? q16[u] + q16[ref[v * 3 + 1]] - q16[ref[v * 3 + 2]] : v > a ? q16[v - 1] : 0) + d) & 65535; } } p += 2 * nv; return q16; };
	const b8 = () => { const q = new Uint8Array(nv); for (const o of O) { const a = o.v0, b = a + o.vn; for (let v = a; v < b; v++) { const z = R[p + v], d = (z >> 1) ^ -(z & 1), u = ref[v * 3]; q[v] = (u >= 0 ? (q[u] + q[ref[v * 3 + 1]] + 1) >> 1 : v > a ? q[v - 1] : 0) + d; } } p += nv; return q; };
	const pos = new Float32Array(nv * 3); for (let c = 0; c < 3; c++) { const q = b16(), b = bm[c], k = sc[c]; for (let v = 0, i = c; v < nv; v++, i += 3) pos[i] = b + q[v] * k; } if (hanyaLetak) return { pos, idx };
	const pal = new Uint8Array(nv); for (const o of O) { let a = 0; for (let v = o.v0; v < o.v0 + o.vn; v++) { const z = R[p + v]; a += (z >> 1) ^ -(z & 1); pal[v] = a; } } p += nv;
	const X = b8(), Y = b8(), nor = new Int8Array(nv * 4); for (let v = 0; v < nv; v++) { let x = X[v] / 127.5 - 1, y = Y[v] / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const ax = x; x = (1 - Math.abs(y)) * (ax >= 0 ? 1 : -1); y = (1 - Math.abs(ax)) * (y >= 0 ? 1 : -1); } const l = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); nor[v * 4] = Math.round(x * l); nor[v * 4 + 1] = Math.round(y * l); nor[v * 4 + 2] = Math.round(z * l); }
	const ao = b8(), ao1 = b8(); let tendo: Uint8Array | undefined, serat: [Uint16Array, Uint16Array] | undefined; if (s.serat) { tendo = b8(); serat = [Uint16Array.from(b16()), Uint16Array.from(b16())]; }
	return { pos, pal, idx, nor, ao, ao1, tendo, serat };
}
const bagian4 = (s: ASys): Bagian4 => ({ id: s.id, nv: s.nv, nt: s.nt, ex: s.ex ?? 0, objs: s.objs, serat: !!s.uk });

type Asal = Pick<Head, "v" | "bmin" | "scale">;
function decodePos(raw: Uint8Array, s: Pick<ASys, "nv"> & { objs: { v0: number; vn: number }[] }, h: Asal): Float32Array {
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
/** Paket lama (sebelum 11.0): palet dan indeks setelah posisi. */
function uraiV2(raw: Uint8Array, s: { nv: number; nt: number; i32?: boolean; objs: { v0: number; vn: number; t0: number; tn: number }[] }, h: Asal): { pos: Float32Array; pal: Uint8Array; idx: Uint32Array } {
	const pos = decodePos(raw, s, h), nv = s.nv; let p = 6 * nv; const pal = raw.slice(p, p + nv); p += nv; const ni = s.nt * 3, lo = raw.subarray(p, p + ni), hi = raw.subarray(p + ni, p + 2 * ni), b2 = s.i32 ? raw.subarray(p + 2 * ni, p + 3 * ni) : null, b3 = s.i32 ? raw.subarray(p + 3 * ni, p + 4 * ni) : null, idx = new Uint32Array(ni);
	for (const o of s.objs) { let hw = 0; for (let k = o.t0 * 3; k < (o.t0 + o.tn) * 3; k++) { const code = b2 ? (lo[k] | (hi[k] << 8) | (b2[k] << 16) | (b3![k] << 24)) >>> 0 : lo[k] | (hi[k] << 8), v = hw - code; if (code === 0) hw++; idx[k] = o.v0 + v; } }
	return { pos, pal, idx };
}
export interface BagianLain { objs: { base: string; side: string; v0: number; vn: number; t0: number; tn: number; sembunyi: boolean }[]; pos: Float32Array; pal: Uint8Array; idx: Uint32Array; nor?: Int8Array; ao?: Uint8Array }
/** Baca paket lain tanpa mengganti model yang sedang dipakai, sistem demi sistem. Dipakai perbandingan berdampingan. */
export function paketLain(b: Uint8Array): { palette: APal[]; sistem: string[]; baca: (id: string) => BagianLain | null } {
	const n = u32(b, 4), h = JSON.parse(strFromU8(unzlibSync(b.subarray(8, 8 + n)))) as Head, g0 = 8 + n; return { palette: h.palette, sistem: h.systems.map((x) => x.id), baca: (id) => {
		const s = h.systems.find((x) => x.id === id); if (!s) return null; const objs = s.objs.map((r) => ({ base: String(r[0]).replace(/\.[lr]$/, ""), side: /\.([lr])$/.exec(String(r[0]))?.[1] ?? "", v0: r[2] as number, vn: r[3] as number, t0: r[4] as number, tn: r[5] as number, sembunyi: r[11] === 1 })), raw = unzlibSync(b.subarray(g0 + s.off[0], g0 + s.off[0] + s.off[1]), { out: new Uint8Array(s.off[2]) });
		if (h.v < 4) return { objs, ...uraiV2(raw, { nv: s.nv, nt: s.nt, i32: !!s.i32, objs }, h) }; const g = uraiV4(raw, { id, nv: s.nv, nt: s.nt, ex: s.ex ?? 0, objs, serat: !!s.uk }, h.bmin, h.scale) as Omit<BagianLain, "objs">; return { objs, pos: g.pos, pal: g.pal, idx: g.idx, nor: g.nor, ao: g.ao };
	} };
}
/** 5.8: posisi verteks satu sistem TANPA disimpan (untuk hitungan sekali jalan, mis. kedalaman diseksi) — hemat memori. */
export function sysPositions(id: string): Float32Array {
	const g = GEO.get(id); if (g) return g.pos;
	const h = load();
	const s = SYS.find((x) => x.id === id); if (!s) throw new Error("sistem tidak dikenal " + id);
	const [off, len, rawLen] = s.off;
	const SRC = sumber(), pre = RAWSRC === SRC ? RAW.get(id) : undefined; if (pre) RAW.delete(id);
	const raw = pre ?? unzlibSync(SRC.subarray(GEO0 + off, GEO0 + off + len), { out: new Uint8Array(rawLen) }); return h.v >= 4 ? uraiV4(raw, bagian4(s), h.bmin, h.scale, true).pos : decodePos(raw, s, h);
}
/** Dekode geometri satu sistem (posisi float32 meter, palet per verteks, indeks global dalam sistem). */
export function sysGeo(id: string): SysGeo {
	const g = GEO.get(id); if (g) return g;
	const h = load();
	const s = SYS.find((x) => x.id === id); if (!s) throw new Error("sistem tidak dikenal " + id);
	const [off, len, rawLen] = s.off;
	const SRC = sumber(), pre = RAWSRC === SRC ? RAW.get(id) : undefined; if (pre) RAW.delete(id);
	const raw = pre ?? unzlibSync(SRC.subarray(GEO0 + off, GEO0 + off + len), { out: new Uint8Array(rawLen) });
	const nv = s.nv;
	if (h.v >= 4) { const g4 = uraiV4(raw, bagian4(s), h.bmin, h.scale) as Omit<SysGeo, "objOfVert">, ov = new Uint16Array(nv); s.objs.forEach((o, oi) => ov.fill(oi, o.v0, o.v0 + o.vn)); const g = { ...g4, objOfVert: ov }; GEO.set(id, g); return g; }
	const objOfVert = new Uint16Array(nv); s.objs.forEach((o, oi) => objOfVert.fill(oi, o.v0, o.v0 + o.vn));
	const out = { ...uraiV2(raw, s, h), objOfVert };
	GEO.set(id, out);
	return out;
}

// ---------------------------------------------------------------- 11.0: lembar tambahan paket v4
/** Daerah perlekatan satu otot pada tulang (sisi kanan; sisi kiri adalah cerminnya). */
export interface Lekat { otot: string; k: "o" | "e"; tulang: string[]; gerak: string; v0: number; vn: number; t0: number; tn: number }
/** Titik bernama pada tulang atau organ: foramen, prosesus, fossa, permukaan. */
export interface Penanda { n: string; la: string; induk: string; p: [number, number, number]; ta2: number; ub: number }
/** Yang diketahui tentang satu nama dasar: nomor istilah baku, regio, hasil periksa silang, dan tetangga yang dihitung dari model. */
export interface Ilmu { ta2: number; uberon: number; fma: number; regio: string[]; cek: Record<string, string>; tetangga: { base: string; arah: string; porsi: number }[] }
interface LabD { basis: string[]; ix: Map<string, number>; lekat: Lekat[]; mesh: { nv: number; nt: number; ex: number; len: number }; tanda: Penanda[]; ilmu: { t: number[]; u: number[]; f: number[]; r: string[]; c: string[]; k: number[][] } }
let LAB: LabD | null = null;
const lembar = (k: "mesh" | "lekat" | "tanda" | "ilmu", ukuran?: number): Uint8Array => { const h = load(), q = h.lab![k]; return unzlibSync(sumber().subarray(GEO0 + q[0], GEO0 + q[0] + q[1]), ukuran ? { out: new Uint8Array(ukuran) } : undefined); };
/** Benar bila paket yang terpasang memuat lembar tambahan (paket 11.0 ke atas). */
export const adaLab = () => !!load().lab;
function lab(): LabD | null {
	if (LAB) return LAB; const h = load(); if (!h.lab) return null; const j = (k: "lekat" | "tanda" | "ilmu") => JSON.parse(strFromU8(lembar(k))), basis = [...new Set(OBJ.map((o) => o.base))], L = j("lekat") as LabD["mesh"] & { b: [string, "o" | "e", number[], string, number, number, number, number][] }, T = j("tanda") as [string, string, string, [number, number, number], number, number][];
	return (LAB = { basis, ix: new Map(basis.map((b, i) => [b, i])), mesh: { nv: L.nv, nt: L.nt, ex: L.ex, len: L.len }, lekat: L.b.map(([otot, k, t, gerak, v0, vn, t0, tn]) => ({ otot, k, tulang: t.map((i) => basis[i]), gerak, v0, vn, t0, tn })), tanda: T.map(([n, la, induk, p, ta2, ub]) => ({ n, la, induk, p: [0, 1, 2].map((c) => h.bmin[c] + p[c] * h.scale[c]) as [number, number, number], ta2, ub })), ilmu: j("ilmu") });
}
export const perlekatan = (): Lekat[] => lab()?.lekat ?? [];
export const penanda = (): Penanda[] => lab()?.tanda ?? [];
const GBR = new Map<string, string>(); let GBR0: Uint8Array | null = null;
/** Gambar kecil sistem ("s:otot"), regio ("r:lh"), atau tampilan ("t:organ") yang ikut di dalam paket; kosong bila paketnya tidak memuat. */
export function gambarMini(id: string): string { const h = load(), q = h.lab?.gambar, ix = h.lab?.ixg?.[id]; if (!q || !ix) return ""; const S = sumber(); if (GBR0 !== S) { for (const u of GBR.values()) URL.revokeObjectURL(u); GBR.clear(); GBR0 = S; } let u = GBR.get(id); if (!u) { const a = GEO0 + q[0] + ix[0]; u = URL.createObjectURL(new Blob([S.slice(a, a + ix[1]) as BlobPart], { type: "image/webp" })); GBR.set(id, u); } return u; }
/** Mesh semua daerah perlekatan (posisi, normal, indeks), dibaca saat pertama dipakai. */
export function meshLekat(): { pos: Float32Array; nor: Int8Array; idx: Uint32Array } | null { const L = lab(); if (!L) return null; const h = load(), g = uraiV4(lembar("mesh", L.mesh.len), { id: "2", nv: L.mesh.nv, nt: L.mesh.nt, ex: L.mesh.ex, objs: L.lekat, serat: false }, h.bmin, h.scale) as { pos: Float32Array; nor: Int8Array; idx: Uint32Array }; return { pos: g.pos, nor: g.nor, idx: g.idx }; }
const ARAH_K = ["", "m", "l", "s", "i", "a", "p"];
export function ilmu(base: string): Ilmu | null {
	const L = lab(), i = L?.ix.get(base); if (!L || i === undefined) return null; const D = L.ilmu, cek: Record<string, string> = {}, r = D.r[i] ?? "", regio: string[] = []; for (const x of (D.c[i] ?? "").split(" ")) if (x) cek[x[0]] = x.slice(1); for (let q = 0; q < r.length; q += 2) regio.push(r.slice(q, q + 2));
	const k = D.k[i] ?? [], tetangga: Ilmu["tetangga"] = []; for (let q = 0; q < k.length; q += 3) tetangga.push({ base: L.basis[k[q]], arah: ARAH_K[k[q + 1]], porsi: k[q + 2] }); return { ta2: D.t[i] ?? 0, uberon: D.u[i] ?? 0, fma: D.f[i] ?? 0, regio, cek, tetangga };
}
/** Regio tiap nama dasar tanpa membentuk objek lain; dipakai untuk menyaring ribuan struktur sekaligus. */
export const regioDari = (base: string): string => { const L = lab(), i = L?.ix.get(base); return i === undefined ? "" : L!.ilmu.r[i] ?? ""; };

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
	if (base.startsWith("?")) return "Tanpa nama di model sumber" + SIDE_ID[side]; // dua pembuluh di Z-Anatomy memang belum diberi nama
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
