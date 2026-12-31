/**
 * Penampil atlas 3D (three.js). Satu mesh gabungan per sistem agar ringan (sedikit draw call):
 * sembunyikan/isolasi = susun ulang indeks, pilih = GPU picking (ID per verteks).
 * 11.0: dengan paket v4, bayangan celah dan corak jaringan sudah ada di paketnya (anat3d-bahan.ts), jadi tidak dihitung di HP;
 * sorotan hanya mengubah satu bita per titik pada struktur yang bersangkutan. Paket lama tetap memakai jalur 7.3.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { bakeAO, fixWinding, type AOJob } from "./anat3d-ao";
import { classify, colorFor, EYE_RE, HAIR_RE, LIGHTS, ROUGH, type LightPreset, type LookCfg } from "./anat3d-look";
import { AObj, head, objects, palette, prefetchGeo, sysGeo, sysPositions, systems } from "./anat3d-store";
import { bahanCahaya, bahanDalam, bahanGaris, corakSistem, derau3D, pasangBahan, seragamBaru, SOROT, WARNA0, type Seragam } from "./anat3d-bahan";
import { lepasLUT } from "./gl-lepas";

/** 7.3: AO & perbaikan arah segitiga disimpan per array indeks sistem (bertahan antar-penampil selama model sama). */
const AO_CACHE = new WeakMap<Uint32Array, Float32Array>();
const TWO_CACHE = new WeakMap<Uint32Array, Float32Array>();

const SEL = new THREE.Color(0.08, 0.78, 0.95);
const MARK = new THREE.Color(1.0, 0.82, 0.18);
/** 5.8: data satu label gaya atlas (titik jangkar di layar + teks). */
export interface ALabel { x: number; y: number; text: string; color?: string; n?: number }

interface SysMesh {
	id: string; mesh: THREE.Mesh; pick: THREE.Mesh; geo: THREE.BufferGeometry; col: THREE.BufferAttribute;
	base: Float32Array; idxAll: Uint32Array; objs: AObj[]; hidden: Set<number>; opacity: number; mat: THREE.MeshStandardMaterial; ov: Uint16Array; pos: Float32Array;
	/** paket v4: sorotan per titik dan seragam milik sistem ini */ sel?: THREE.BufferAttribute; u?: Seragam;
}

/** Mutu gambar. "auto" menyesuaikan sendiri; "tinggi" dan "hemat" adalah nama lama. */
export type Mutu = "auto" | "hemat" | "rendah" | "seimbang" | "tinggi" | "ultra";
export interface ViewerOpts { mutu?: Mutu; onPick?: (o: AObj | null, ev: { x: number; y: number }) => void; onHover?: (o: AObj | null) => void; mobile?: boolean }

const PICK_VS = `
attribute float pid;
varying vec3 vPid;
varying vec3 vVP;
#ifdef MP_INNER
attribute float aInner;
varying float vInner;
#endif
#include <clipping_planes_pars_vertex>
void main() {
	float id = pid;
	vPid = vec3(mod(id, 256.0), mod(floor(id / 256.0), 256.0), floor(id / 65536.0)) / 255.0;
	#ifdef MP_INNER
	vInner = aInner;
	#endif
	#include <begin_vertex>
	#include <project_vertex>
	vVP = mvPosition.xyz;
	#include <clipping_planes_vertex>
}`;
const PICK_FS = `
varying vec3 vPid;
varying vec3 vVP;
#ifdef MP_INNER
varying float vInner;
#endif
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	gl_FragColor = vec4(vPid, 1.0);
}`;
/** 5.7: warna & tekstur penampang (cap) per jaringan — potongan tampak padat seperti irisan kadaver, bukan rongga. */
const CAP_KIND: Record<string, number> = { "9": 1, "4": 2, "1": 3, "7": 4, "8": 5, "6": 5, "10": 5, "11": 5, "5": 6, "3": 7 };
const CAP_GLSL = `
float mpHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float mpNoise(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(mpHash(i), mpHash(i + vec3(1, 0, 0)), f.x), mix(mpHash(i + vec3(0, 1, 0)), mpHash(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(mpHash(i + vec3(0, 0, 1)), mpHash(i + vec3(1, 0, 1)), f.x), mix(mpHash(i + vec3(0, 1, 1)), mpHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec3 mpLin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 mpCap(vec3 c, vec3 pw) {
	float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
	float n = mpNoise(pw * 900.0);
	#if MP_CAP == 1
		if (lum < 0.02) return c;
		float n2 = mpNoise(pw * 240.0);
		return mpLin(vec3(0.97, 0.86, 0.56)) * (0.9 + 0.1 * smoothstep(0.3, 0.7, n2)) * (0.96 + 0.04 * n);
	#elif MP_CAP == 2
		float f = 0.5 + 0.5 * sin(dot(pw, vec3(0.0, 1.0, 0.35)) * 2300.0 + n * 3.0);
		return c * 0.92 * (0.86 + 0.14 * f);
	#elif MP_CAP == 3
		return mix(c, mpLin(vec3(0.95, 0.91, 0.80)), 0.35) * (0.88 + 0.12 * smoothstep(0.35, 0.65, n));
	#elif MP_CAP == 4
		if (lum > 0.62) return mpLin(vec3(0.96, 0.94, 0.88)) * (0.97 + 0.03 * n);
		if (c.b > c.r * 0.9) return c;
		return mix(c, mpLin(vec3(0.70, 0.56, 0.54)), 0.55) * (0.95 + 0.05 * n);
	#elif MP_CAP == 6
		return c * 0.9;
	#else
		return c * 0.84 * (0.94 + 0.06 * n);
	#endif
}`;

/**
 * 5.8: kulit terdiri dari ±256 regio terpisah (verteks tepi digandakan) → normal di sambungan berbeda dan tampak
 * sebagai garis. Normal verteks luar yang berimpit (≤0,4 mm) dirata-rata agar sambungan tidak terlihat.
 */
function smoothSeamNormals(geo: THREE.BufferGeometry, pal: Uint8Array, inner: Set<number>) {
	const P = geo.getAttribute("position").array as Float32Array; const na = geo.getAttribute("normal") as THREE.BufferAttribute; const N = na.array as Float32Array;
	const n = P.length / 3; const q = 2500; const K = 16384;
	const head = new Map<number, number>(); const nxt = new Int32Array(n).fill(-1);
	for (let v = 0; v < n; v++) {
		if (inner.has(pal[v])) continue;
		const k = ((Math.round(P[v * 3] * q) + 8192) * K + (Math.round(P[v * 3 + 1] * q) + 8192)) * K + (Math.round(P[v * 3 + 2] * q) + 8192);
		const h = head.get(k); if (h !== undefined) nxt[v] = h; head.set(k, v);
	}
	for (const first of head.values()) {
		if (nxt[first] < 0) continue;
		let sx = 0, sy = 0, sz = 0;
		const fx = N[first * 3], fy = N[first * 3 + 1], fz = N[first * 3 + 2];
		for (let v = first; v >= 0; v = nxt[v]) { const x = N[v * 3], y = N[v * 3 + 1], z = N[v * 3 + 2]; if (x * fx + y * fy + z * fz > 0.2) { sx += x; sy += y; sz += z; } }
		const L = Math.hypot(sx, sy, sz); if (L < 1e-6) continue;
		sx /= L; sy /= L; sz /= L;
		for (let v = first; v >= 0; v = nxt[v]) { const x = N[v * 3], y = N[v * 3 + 1], z = N[v * 3 + 2]; if (x * fx + y * fy + z * fz > 0.2) { N[v * 3] = sx; N[v * 3 + 1] = sy; N[v * 3 + 2] = sz; } }
	}
	na.needsUpdate = true;
}

/** 7.3: pandangan oblik baku. ka/ki = sisi kanan/kiri pasien. */
export type ViewOblique = "al-ka" | "al-ki" | "pl-ka" | "pl-ki" | "iso-ka" | "iso-ki";
export const OBLIQUE_VIEWS: [ViewOblique, string][] = [["al-ka", "Anterolateral kanan"], ["al-ki", "Anterolateral kiri"], ["pl-ka", "Posterolateral kanan"], ["pl-ki", "Posterolateral kiri"], ["iso-ka", "Isometrik kanan"], ["iso-ki", "Isometrik kiri"]];

/** Penanda dari modul lama memakai emoji; pada label cukup teksnya. */
const tanpaEmoji = (t: string) => t.replace(/[\u{2715}-\u{2718}\u{274C}]/gu, "\u00d7").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2300}-\u{23FF}][\u{FE0F}\u{200D}\u{20E3}]*\s?/gu, "").trim();
export class Atlas3D {
	readonly canvas: HTMLCanvasElement;
	renderer: THREE.WebGLRenderer | null = null;
	scene = new THREE.Scene();
	pickScene = new THREE.Scene();
	camera: THREE.PerspectiveCamera;
	controls!: OrbitControls;
	sys = new Map<string, SysMesh>();
	visible = new Set<string>();
	selected: AObj | null = null;
	marked = new Set<number>();
	labels: HTMLElement | null = null;
	labelOn = true;
	/** Saat kuis: label disembunyikan agar tidak membocorkan jawaban. */
	quiz = false;
	/** Satu label untuk sekumpulan objek (topik/grup) agar label tidak bertumpuk. */
	groupLabel: { text: string; c: [number, number, number] } | null = null;
	altColors = false;
	/** Lapisan warna tambahan (mode klinis: luka bakar, dermatom, lesi). Dipanggil setelah warna dasar & sorot. */
	overlay: ((sysId: string, arr: Float32Array, objs: AObj[]) => void) | null = null;
	/** Penanda titik (mis. titik auskultasi) yang digambar di lapisan label. */
	pins: { c: [number, number, number]; text: string; color?: string; big?: boolean; id?: string; note?: boolean }[] = [];
	/** 3.0: garis ukur/lintasan di lapisan label. */
	lines: { a: [number, number, number]; b: [number, number, number]; color?: string; text?: string; dash?: boolean }[] = [];
	/** 3.0: ketuk pin. */
	onPin: ((id: string) => void) | null = null;
	/** 3.0: sorot tembus (selalu terlihat walau tertutup struktur lain). */
	private glow: THREE.Mesh[] = [];
	private props = new THREE.Group();
	private rigs: { obj: THREE.Mesh; hid: AObj[] }[] = [];
	style: "normal" | "xray" = "normal";
	/** 7.3: mode warna jaringan & preset cahaya. */
	look: LookCfg = { mode: "medis" };
	lightPreset: LightPreset = "studio";
	/** 7.3: oklusi ambien per verteks (dipanggang di GPU). */
	aoOn = true;
	/** 7.3: rambut kepala/alis/bulu mata/pubis (pahatan kasar) disembunyikan bawaan. */
	showHair = false;
	private lights: { hemi: THREE.HemisphereLight; key: THREE.DirectionalLight; fill: THREE.DirectionalLight; rim: THREE.DirectionalLight; rim2: THREE.DirectionalLight } | null = null;
	private seragam = seragamBaru();
	/** Garis tepi struktur terpilih. */ private garis: THREE.Mesh[] = []; garisOn = true;
	private envTex: THREE.Texture | null = null;
	private aoQueue: string[] = [];
	private aoJob: { id: string; job: AOJob } | null = null;
	private aoStrength = { value: 1 };
	private eyeProp: THREE.Mesh | null = null;
	/** 7.3: info status untuk UI (mis. "Menghitung bayangan halus… 2/4"). */
	onStatus: ((t: string) => void) | null = null;
	/** 3.0: kait animasi per bingkai (fisiologi, ROM, aliran). */
	onFrame: ((t: number) => void) | null = null;
	private xmats = new Map<string, THREE.Material>();
	private ray = new THREE.Raycaster();
	clip = { axis: "none" as "none" | "x" | "y" | "z", t: 0.5, flip: false };
	private plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
	private pickTarget = new THREE.WebGLRenderTarget(1, 1);
	private pickMat: THREE.ShaderMaterial;
	private pickMatInner: THREE.ShaderMaterial;
	/** 5.7: penampang padat (tutup potongan berwarna jaringan). */
	solidCaps = true;
	/** 5.7: cahaya tepi studio (tampilan lebih hidup). */
	rimLight = true;
	/** 5.7: struktur membran garis tengah yang otomatis disembunyikan saat memotong (falx menutupi otak di potongan sagital). */
	private clipAutoHidden: AObj[] = [];
	/** 5.7: dipanggil setiap selesai menggambar (gizmo orientasi, legenda). */
	onAfterDraw: (() => void) | null = null;
	/** 5.8: kait tambahan setelah tiap bingkai (penampil pembanding, mode mengajar). */
	afterDraw = new Set<() => void>();
	private dirty = true;
	private raf = 0;
	private ro: ResizeObserver | null = null;
	private anim: { from: THREE.Vector3; to: THREE.Vector3; cf: THREE.Vector3; ct: THREE.Vector3; uf: THREE.Vector3; ut: THREE.Vector3; t0: number; dur: number } | null = null;
	private bbox = new THREE.Box3(new THREE.Vector3(-0.35, 0, -0.15), new THREE.Vector3(0.35, 1.72, 0.15));
	/** 5.6: batas bidang potong mengikuti model aktif (mis. model perempuan lebih lebar). */
	setBounds(min: [number, number, number], max: [number, number, number]) { this.bbox.set(new THREE.Vector3(...min), new THREE.Vector3(...max)); }
	opts: ViewerOpts;
	ok = true;

	constructor(opts: ViewerOpts = {}) {
		this.opts = opts;
		this.canvas = document.createElement("canvas");
		this.canvas.className = "mp-a3-canvas";
		this.camera = new THREE.PerspectiveCamera(32, 1, 0.01, 30);
		try {
			this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: opts.mutu !== "hemat" && opts.mutu !== "rendah", alpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" });
		} catch (e) {
			console.warn("MedPro: WebGL tidak tersedia", e); this.ok = false;
		}
		this.pickMat = new THREE.ShaderMaterial({ vertexShader: PICK_VS, fragmentShader: PICK_FS, clipping: true, side: THREE.DoubleSide });
		this.pickMatInner = new THREE.ShaderMaterial({ vertexShader: PICK_VS, fragmentShader: PICK_FS, clipping: true, side: THREE.DoubleSide, defines: { MP_INNER: 1 } });
		if (!this.renderer) return;
		const r = this.renderer;
		if (opts.mutu) this.quality = opts.mutu;
		r.debug.checkShaderErrors = false; /* pemeriksaan bawaan menahan aplikasi sampai kartu grafis selesai; siapkanShader() memeriksanya sesudah itu */
		r.setPixelRatio(this.baseRatio());
		r.localClippingEnabled = true;
		r.outputColorSpace = THREE.SRGBColorSpace;
		// 7.3: pemetaan nada netral (Khronos PBR Neutral) — menjaga warna jaringan tetap seperti aslinya, sorotan tidak terbakar
		r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = LIGHTS.studio.exposure; this.seragam.uDerau.value = derau3D(); // peta lingkungan dibuat di siapkanShader(), setelah ukuran kanvas dipasang
		// 11.0: kartu grafis HP bisa mengambil kembali konteks WebGL saat aplikasi di latar; gambar dipulihkan sendiri begitu konteksnya kembali
		this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.hilang = true; this.onStatus?.("Memulihkan tampilan 3D"); });
		this.canvas.addEventListener("webglcontextrestored", () => { this.hilang = false; this.buatLingkungan(); for (const sm of this.sys.values()) sm.mat.needsUpdate = true; this.setLighting(this.lightPreset); this.onStatus?.(""); this.dirty = true; });
		// 7.3: tata cahaya studio ilustrasi medis, relatif terhadap kamera (bentuk tetap terbaca saat diputar)
		const hemi = new THREE.HemisphereLight(0xffffff, 0x6b625c, 0.2); this.scene.add(hemi);
		// arah relatif kamera (target 1 m di depan kamera): kunci ±45° dari kiri-atas memberi relief; pengisi lemah dari kanan; tepi dari belakang
		const mk = (col: number, k: number, p: [number, number, number]) => { const l = new THREE.DirectionalLight(col, k); l.position.set(...p); l.target.position.set(0, 0, -1); this.camera.add(l); this.camera.add(l.target); return l; };
		const S0 = LIGHTS.studio, key = mk(S0.keyCol, S0.key, [-1.4, 1.6, 0.9]), fill = mk(S0.fillCol, S0.fill, [1.6, 0.1, 0.8]), rim = mk(0xffffff, S0.rim, [0.9, 1.1, -2.6]), rim2 = mk(0xbcd4ff, S0.rim * 0.62, [-1.2, 0.3, -2.4]);
		this.lights = { hemi, key, fill, rim, rim2 };
		this.scene.add(this.camera);
		this.scene.add(this.props);
		this.controls = new OrbitControls(this.camera, this.canvas);
		this.controls.enableDamping = true; this.controls.dampingFactor = 0.12;
		this.controls.minDistance = 0.08; this.controls.maxDistance = 10;
		this.controls.zoomToCursor = true;
		this.controls.addEventListener("change", () => (this.dirty = true)); this.controls.addEventListener("start", () => { this.gerakKe++; });
		this.view("depan", false);
		this.bindPointer();
	}

	/** Kartu grafis sedang mengambil kembali konteks WebGL. */ hilang = false;
	private buatLingkungan() { const r = this.renderer; if (!r) return; try { this.envTex?.dispose(); const pm = new THREE.PMREMGenerator(r); this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); this.scene.environment = this.envTex; } catch (e) { console.warn("MedPro: lingkungan cahaya tidak tersedia", e); } }
	/** Pasang kanvas ke wadah (dipakai ulang antarhalaman agar konteks WebGL tidak dibuat ulang). */
	attach(host: HTMLElement, labels: HTMLElement) {
		host.prepend(this.canvas);
		this.labels = labels;
		this.ro?.disconnect();
		this.ro = new ResizeObserver(() => this.resize(host));
		this.ro.observe(host);
		this.resize(host);
		this.dirty = true;
		if (!this.raf) this.loop();
	}
	private resize(host: HTMLElement) {
		if (!this.renderer || !host.isConnected || !host.clientWidth || !host.clientHeight) return; // halaman ditutup atau tersembunyi: ukuran terakhir dipertahankan
		const w = Math.max(10, host.clientWidth), h = Math.max(10, host.clientHeight);
		/* menulis ulang ukuran yang sama tetap membuang dan membuat lagi penyangga gambar, dan aplikasi menunggu kartu grafis selama itu */
		if (w !== this.viewW || h !== this.viewH || this.canvas.style.width !== w + "px") { this.renderer.setSize(w, h, false); this.canvas.style.width = w + "px"; this.canvas.style.height = h + "px"; }
		const beda = w !== this.viewW || h !== this.viewH; this.lastHost = host; this.viewW = w; this.viewH = h;
		this.applyView(); if (beda) this.saatUkur?.();
	}
	/** Naik setiap kali kamera dipindah, oleh pengguna maupun oleh program. */ gerakKe = 0;
	/** Bingkai otomatis yang terakhir. Selama kameranya belum disentuh, bingkai ini disusun ulang saat ukuran panggung berubah, misalnya saat HP diputar. */
	bingkaiKini: { ke: number; w: number; h: number; /** piksel di bawah yang tertutup lembar */ t: number; os: AObj[] | null; arah: string } | null = null; saatUkur: (() => void) | null = null;
	private viewW = 10; private viewH = 10;
	/** Proyeksi kamera sesuai ukuran kanvas (dan mode terbelah) — tanpa mengubah ukuran renderer. */
	private applyView() {
		const w = this.viewW, h = this.viewH;
		if (this.split) { this.camera.aspect = (2 * w) / h; this.camera.setViewOffset(2 * w, h, 0.75 * w, this.geserY, w, h); }
		else { this.camera.aspect = w / h; if (this.geserX || this.geserY) this.camera.setViewOffset(w, h, this.geserX, this.geserY, w, h); else this.camera.clearViewOffset(); }
		this.camera.updateProjectionMatrix();
		this.dirty = true;
	}
	private geserX = 0; geserY = 0;
	/** Geser titik tengah gambar (piksel) supaya model tetap di tengah bagian kanvas yang tidak tertutup panel. */
	setGeser(x: number, y: number) { x = Math.round(x); y = Math.round(y); if (x === this.geserX && y === this.geserY) return; this.geserX = x; this.geserY = y; if (this.lastHost) this.applyView(); }
	/** Bagian kanvas yang benar-benar terlihat, dipakai untuk menghitung jarak kamera. */
	private get rasio() { const w = Math.max(60, (this.split ? .5 : 1) * this.viewW - 2 * Math.abs(this.geserX)), h = Math.max(60, this.viewH - 2 * Math.abs(this.geserY)); return { a: w / h, t: h / Math.max(1, this.viewH) }; }
	/** Mode dari atlas lama memakai jarak kamera tetap. Bila menyala, jaraknya disesuaikan dengan bagian panggung yang tidak tertutup lembar bawah. */
	otomatis = false;
	private kaliJarak(lebar: number) { if (!this.otomatis) return 1; const q = this.rasio; return 1 / (q.t * Math.min(1, q.a * lebar)); }
	/** 5.8: tampilan terbelah — model utama di separuh kiri (separuh kanan untuk penampil kedua). */
	split = false;
	private lastHost: HTMLElement | null = null;
	setSplit(on: boolean) { this.split = on; if (this.lastHost) this.resize(this.lastHost); }
	private loop = () => {
		if (!this.canvas.isConnected) { this.raf = 0; return; }
		this.raf = window.requestAnimationFrame(this.loop);
		// 7.3: tab Obsidian lain di depan / panel tersembunyi (display:none) → tidak menggambar apa pun; dirty tetap disimpan
		if (document.hidden || this.hilang || this.menunggu || this.canvas.getClientRects().length === 0) return;
		if (this.perluShader) { void this.siapkanShader(); return; }
		if (this.anim) {
			const k = Math.min(1, (performance.now() - this.anim.t0) / this.anim.dur), e = 1 - Math.pow(1 - k, 3);
			this.controls.target.lerpVectors(this.anim.from, this.anim.to, e);
			this.camera.position.lerpVectors(this.anim.cf, this.anim.ct, e);
			this.camera.up.lerpVectors(this.anim.uf, this.anim.ut, e).normalize();
			if (k >= 1) this.anim = null;
			this.dirty = true;
		}
		if (this.controls.update()) this.dirty = true;
		if (this.onFrame) { try { this.onFrame(performance.now()); } catch (e) { console.warn(e); this.onFrame = null; } this.dirty = true; }
		const gambar = this.dirty; if (gambar) { this.dirty = false; this.draw(); } this.barusan = gambar;
	};
	requestRender() { this.dirty = true; }
	/** Ada bahan baru yang program kartu grafisnya belum disusun. */ perluShader = false;
	private menunggu = 0; private ditolak = false; private lolos = new WeakSet<WebGLProgram>();
	/** Susun program kartu grafis di latar. Selama itu gambar terakhir tetap tampil dan aplikasi tidak membeku. */
	async siapkanShader(): Promise<void> {
		const r = this.renderer; if (!r || this.hilang) return; this.perluShader = false; this.menunggu++; if (!this.envTex) this.buatLingkungan();
		try { await Promise.race([r.compileAsync(this.scene, this.camera), new Promise((x) => window.setTimeout(x, 15000))]); } catch (e) { console.warn("MedPro: program kartu grafis", e); }
		this.menunggu--; this.dirty = true; if (this.hilang || r !== this.renderer) return;
		/* kartu grafis tertentu menolak shader yang rumit; rinciannya diturunkan supaya modelnya tetap tampil */
		const g = r.getContext(); for (const p of r.info.programs ?? []) { const q = (p as unknown as { program: WebGLProgram }).program; if (!q || this.lolos.has(q)) continue; this.lolos.add(q); if (g.getProgramParameter(q, g.LINK_STATUS) || g.isContextLost()) continue; console.error("MedPro: program kartu grafis ditolak", g.getProgramInfoLog(q)); if (!this.ditolak) { this.ditolak = true; this.pasangTingkat(); } }
	}
	private draw() {
		if (!this.renderer) return;
		this.adaptFrame(); this.selaraskanHantu(); if (this.selaraskanBuang()) { this.perluShader = this.dirty = true; return; }
		this.renderer.render(this.scene, this.camera);
		this.drawLabels();
		try { this.onAfterDraw?.(); } catch { /* */ }
		for (const f of this.afterDraw) { try { f(); } catch { /* */ } }
	}

	// ---------- sistem ----------
	ensureSys(id: string): SysMesh | null {
		if (!this.renderer) return null;
		const ex = this.sys.get(id); if (ex) return ex;
		const s = systems().find((x) => x.id === id); if (!s) return null;
		const g = sysGeo(id);
		const geo = new THREE.BufferGeometry();
		geo.setAttribute("position", new THREE.BufferAttribute(g.pos, 3));
		const base = new Float32Array(s.nv * 3);
		const pal = palette();
		const pid = new Float32Array(s.nv);
		for (const o of s.objs) pid.fill(o.i + 1, o.v0, o.v0 + o.vn);
		const v4 = !!g.nor;
		this.fillBase(base, s.objs, g);
		// 7.3: parameter material per verteks (kekasaran, kilap basah) menurut kelas jaringan
		const mat2 = new Float32Array(v4 ? 0 : s.nv * 2); const mc = new Map<number, [number, number]>();
		if (!v4) for (let v = 0; v < s.nv; v++) {
			const k = g.pal[v] * 65536 + g.objOfVert[v]; let m = mc.get(k);
			if (!m) { m = ROUGH[classify(pal[g.pal[v]] ?? pal[0], s.objs[g.objOfVert[v]]).t] ?? [0.6, 0.1]; mc.set(k, m); }
			mat2[v * 2] = m[0]; mat2[v * 2 + 1] = m[1];
		}
		const col = new THREE.BufferAttribute(base.slice(), 3);
		geo.setAttribute("color", col);
		geo.setAttribute("pid", new THREE.BufferAttribute(pid, 1));
		let sel: THREE.BufferAttribute | undefined;
		if (v4) {
			// bayangan celah (2), kadar tendo, dan kelas jaringan dalam empat bita; koordinat serat hanya untuk otot
			const lab = new Uint8Array(s.nv * 4), kl = new Map<number, number>(); for (let v = 0; v < s.nv; v++) { const k = g.pal[v] * 65536 + g.objOfVert[v]; let c = kl.get(k); if (c === undefined) { c = classify(pal[g.pal[v]] ?? pal[0], s.objs[g.objOfVert[v]]).t as number; kl.set(k, c); } const i = v * 4; lab[i] = g.ao![v]; lab[i + 1] = g.ao1![v]; lab[i + 2] = g.tendo ? g.tendo[v] : 0; lab[i + 3] = c; }
			geo.setAttribute("aLab", new THREE.BufferAttribute(lab, 4)); geo.setAttribute("normal", new THREE.BufferAttribute(g.nor!, 4, true)); sel = new THREE.BufferAttribute(new Uint8Array(s.nv), 1); sel.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("aSel", sel);
			if (g.serat) { const fb = new Float32Array(s.nv * 3), [U, V] = g.serat; s.objs.forEach((o, oi) => { const uk = s.uk![oi] ?? 40, k = uk / 1023 / Math.min(1.5, Math.max(0.42, uk / 55)); for (let v = o.v0; v < o.v0 + o.vn; v++) { const i = v * 3; fb[i] = U[v] * k; fb[i + 1] = V[v] * k; fb[i + 2] = (oi * 17.3) % 997 + g.pos[i + 1] * 26 + g.pos[i] * 9 + g.pos[i + 2] * 7; } }); geo.setAttribute("aFib", new THREE.BufferAttribute(fb, 3)); }
			for (const o of s.objs) for (let i = o.v0; i < o.v0 + o.vn; i++) lab[i * 4 + 2] = g.tendo ? Math.round(g.tendo[i] * 4.047) : 0;
		} else {
			geo.setAttribute("aMat", new THREE.BufferAttribute(mat2, 2));
			geo.setAttribute("aAO", new THREE.BufferAttribute(AO_CACHE.get(g.idx) ?? new Float32Array(s.nv).fill(1), 1));
		}
		geo.setIndex(new THREE.BufferAttribute(g.idx.slice(), 1));
		if (!v4) geo.computeVertexNormals();
		if (!v4 && id === "9") smoothSeamNormals(geo, g.pal, new Set(pal.map((p, k) => (p.m === "Skin-in" ? k : -1)).filter((k) => k >= 0)));
		geo.computeBoundingSphere();
		const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, clippingPlanes: [], envMapIntensity: LIGHTS[this.lightPreset].env });
		// 5.7: kulit — lapisan dalam (Skin-in) diperlakukan sebagai penampang agar badan tampak padat saat dipotong
		let inner: Float32Array | null = null;
		if (id === "9") {
			const pi = new Set(pal.map((p, k) => (p.m === "Skin-in" ? k : -1)).filter((k) => k >= 0));
			if (pi.size) { inner = new Float32Array(s.nv); for (let v = 0; v < s.nv; v++) if (pi.has(g.pal[v])) inner[v] = 1; geo.setAttribute("aInner", new THREE.BufferAttribute(inner, 1)); }
		}
		const u: Seragam | undefined = v4 ? { ...this.seragam, uSendiri: { value: 0 }, uSisi: { value: this.sisi.get(id) ?? 0 }, uLapis: { value: 0 } } : undefined;
		this.patchMaterial(mat, id, !!inner, u);
		const mesh = new THREE.Mesh(geo, mat);
		const pick = new THREE.Mesh(geo, inner ? this.pickMatInner : this.pickMat);
		mesh.renderOrder = id === "9" ? 10 : 0;
		const sm: SysMesh = { id, mesh, pick, geo, col, base, idxAll: g.idx, ov: g.objOfVert, pos: g.pos, objs: s.objs, hidden: new Set(s.objs.map((o, k) => (o.defHidden || (!this.showHair && HAIR_RE.test(o.base)) ? k : -1)).filter((k) => k >= 0)), opacity: 1, mat, sel, u };
		this.sys.set(id, sm); if (sel && (this.selected || this.marked.size || this.tandaS.size)) this.tulisSorot(sm);
		if (sm.hidden.size) this.rebuildIndex(sm);
		this.applyClipTo(sm);
		if (this.style === "xray") window.setTimeout(() => this.setStyle("xray"), 0);
		if (this.poseFn) this.applyPose(sm);
		if (id === "9" && this.pendingTone) { const t = this.pendingTone; window.setTimeout(() => this.setSkinTone(t), 0); }
		if (this.explodeK) this.applyExplode(sm);
		this.perluShader = true;
		return sm;
	}
	setVisible(id: string, on: boolean) {
		const sm = on ? this.ensureSys(id) : this.sys.get(id);
		if (!sm) return;
		if (on) { this.visible.add(id); this.scene.add(sm.mesh); this.pickScene.add(sm.pick); this.queueAO(id); }
		else { this.visible.delete(id); this.scene.remove(sm.mesh); this.pickScene.remove(sm.pick); }
		this.updateEyes();
		this.dirty = true;
	}
	setOpacity(id: string, a: number) {
		const sm = this.sys.get(id); if (!sm) return;
		sm.opacity = a;
		sm.mat.transparent = a < 0.999; sm.mat.opacity = a; sm.mat.depthWrite = a > 0.6;
		this.syncCapDefine(sm);
		sm.mat.needsUpdate = true;
		this.dirty = true;
	}
	setAltColors(on: boolean) { this.altColors = on; this.refreshBase(); }
	/** Warna tendo dan kulit bagian dalam mengikuti mode warna yang dipilih. */
	private warnaTendo() { const m = this.look.mode, T0: Record<string, [number, number, number]> = { medis: [0.885, 0.845, 0.745], atlas: [0.93, 0.89, 0.8], kontras: [1, 1, 0.92], mono: [0.88, 0.88, 0.87] }, t = T0[m]; if (t) this.seragam.uTendo.value.setRGB(t[0], t[1], t[2], THREE.SRGBColorSpace); else { const c = colorFor(this.look, { m: "Flexion", s: "4", c: [0.7, 0.3, 0.3], alt: [0.7, 0.3, 0.3] }, { base: "Tendo", sys: "4" } as AObj, false); this.seragam.uTendo.value.setRGB(Math.min(1, c[0] * 1.15 + 0.1), Math.min(1, c[1] * 1.15 + 0.1), Math.min(1, c[2] * 1.15 + 0.1), THREE.SRGBColorSpace); } this.seragam.uKuat.value = m === "mono" ? 0.55 : m === "sistem" || m === "kontras" ? 0.6 : 1; }
	/** 7.3: ganti mode warna jaringan (tanpa membangun ulang geometri). */
	setLook(cfg: LookCfg) { this.look = { ...cfg }; this.refreshBase(); }
	private refreshBase() {
		for (const sm of this.sys.values()) { const g = sysGeo(sm.id); this.fillBase(sm.base, sm.objs, g); }
		if (this.skinBase) { this.skinBase = null; const t = this.skinMul; this.skinMul = null; if (t) this.setSkinTone(t); }
		this.warnaTendo(); this.warnaKotor = true; this.recolor();
	}
	/** Warna dasar (linear) per verteks dari mode warna aktif; di-cache per (entri palet, objek). */
	private fillBase(base: Float32Array, objs: AObj[], g: { pal: Uint8Array; objOfVert: Uint16Array }) {
		const pal = palette(); const cache = new Map<number, [number, number, number]>(); const lin = new THREE.Color();
		const nv = g.pal.length;
		for (let v = 0; v < nv; v++) {
			const k = g.pal[v] * 65536 + g.objOfVert[v]; let c = cache.get(k);
			if (!c) { const p = pal[g.pal[v]] ?? pal[0]; const s0 = colorFor(this.look, p, objs[g.objOfVert[v]], this.altColors); lin.setRGB(s0[0], s0[1], s0[2], THREE.SRGBColorSpace); c = [lin.r, lin.g, lin.b]; cache.set(k, c); }
			base[v * 3] = c[0]; base[v * 3 + 1] = c[1]; base[v * 3 + 2] = c[2];
		}
	}
	/** 7.3: preset pencahayaan. */
	setLighting(p: LightPreset) {
		const c = LIGHTS[p]; if (!c || !this.lights) return;
		this.lightPreset = p; const L = this.lights;
		L.key.intensity = c.key; L.key.color.setHex(c.keyCol); L.fill.intensity = c.fill; L.fill.color.setHex(c.fillCol); L.rim.intensity = c.rim;
		L.hemi.intensity = c.hemi; L.hemi.color.setHex(c.sky); L.hemi.groundColor.setHex(c.ground);
		if (this.renderer) this.renderer.toneMappingExposure = c.exposure;
		this.scene.environment = c.env > 0 ? this.envTex : null;
		for (const sm of this.sys.values()) { sm.mat.envMapIntensity = c.env; sm.mat.needsUpdate = true; }
		L.rim2.intensity = c.rim * 0.62; this.seragam.uKilau.value = p === "ilustrasi" ? 0.35 : 1;
		this.aoStrength.value = this.aoOn ? c.ao : 0; this.seragam.uAO.value = this.aoOn ? Math.min(1, c.ao || 0) : 0;
		this.dirty = true;
	}
	/** 7.3: nyalakan/matikan oklusi ambien. */
	setAO(on: boolean) { this.aoOn = on; this.aoStrength.value = on ? LIGHTS[this.lightPreset].ao : 0; this.seragam.uAO.value = on ? Math.min(1, LIGHTS[this.lightPreset].ao) : 0; if (on) for (const id of this.visible) this.queueAO(id); this.dirty = true; }
	/** 7.3: tampilkan rambut pahatan model sumber. */
	setHair(on: boolean) {
		this.showHair = on;
		const os = objects().filter((o) => HAIR_RE.test(o.base) && this.sys.has(o.sys));
		if (on) this.show(os); else this.hide(os);
		this.dirty = true;
	}
	// ---------- 7.3: oklusi ambien bertahap ----------
	private queueAO(id: string) {
		if (!this.aoOn || !this.renderer || LIGHTS[this.lightPreset].ao <= 0) return;
		const sm = this.sys.get(id); if (!sm || sm.sel || AO_CACHE.has(sm.idxAll)) return;
		if (this.aoJob?.id === id || this.aoQueue.includes(id)) return;
		this.aoQueue.push(id); this.nextAO();
	}
	private nextAO() {
		if (this.aoJob || this.dead || !this.renderer) return;
		const id = this.aoQueue.shift(); if (!id) { this.onStatus?.(""); return; }
		const sm = this.sys.get(id); if (!sm || AO_CACHE.has(sm.idxAll)) { this.nextAO(); return; }
		this.onStatus?.(`Menghitung bayangan halus (${sm.objs.length} struktur)…`);
		// arah segitiga dulu: objek tertutup yang terbalik dibalik; permukaan terbuka ditandai dua sisi
		let two = TWO_CACHE.get(sm.idxAll);
		if (!two) {
			two = new Float32Array(sm.pos.length / 3);
			const n = fixWinding(sm.pos, sm.idxAll, sm.objs, two); TWO_CACHE.set(sm.idxAll, two);
			if (n) { this.rebuildIndex(sm); sm.geo.computeVertexNormals(); if (sm.id === "9") { const g = sysGeo("9"); smoothSeamNormals(sm.geo, g.pal, new Set(palette().map((p, k) => (p.m === "Skin-in" ? k : -1)).filter((k) => k >= 0))); } }
		}
		// penutup: semua objek kecuali yang tersembunyi bawaan (fasia, bursa, pleura) & rambut
		let nt = 0; sm.objs.forEach((o) => { if (!o.defHidden && !HAIR_RE.test(o.base)) nt += o.tn; });
		const occ = new Uint32Array(nt * 3); let p = 0;
		sm.objs.forEach((o) => { if (o.defHidden || HAIR_RE.test(o.base)) return; occ.set(sm.idxAll.subarray(o.t0 * 3, (o.t0 + o.tn) * 3), p); p += o.tn * 3; });
		const pos = this.exRest.get(id) ?? sm.pos;
		const nrm = (sm.geo.getAttribute("normal") as THREE.BufferAttribute).array as Float32Array;
		const mobile = !!this.opts.mobile;
		const job = bakeAO(this.renderer, pos, nrm, occ, two, { dirs: mobile ? 32 : 48, res: mobile ? 512 : 1024, budgetMs: mobile ? 6 : 10 });
		this.aoJob = { id, job };
		void job.done.then((ao) => {
			this.aoJob = null;
			if (this.dead) return;
			if (ao) {
				// AO terlalu pekat di celah sempit terasa kotor: lengkung lembut + batas bawah
				for (let v = 0; v < ao.length; v++) ao[v] = 0.22 + 0.78 * Math.pow(ao[v], 0.85);
				AO_CACHE.set(sm.idxAll, ao);
				const cur = this.sys.get(id);
				if (cur) { const a = cur.geo.getAttribute("aAO") as THREE.BufferAttribute; (a.array as Float32Array).set(ao); a.needsUpdate = true; this.dirty = true; }
			}
			this.nextAO();
		});
	}
	/** Bola mata pinjaman boleh tampil (dimatikan saat struktur diisolasi). */ mataOn = true;
	// ---------- 7.3: bola mata saat hanya kulit atau otot tampil ----------
	private updateEyes() {
		const want = (this.visible.has("9") || (this.visible.has("4") && !!this.sys.get("4")?.sel)) && !this.visible.has("7") && this.style === "normal" && this.mataOn;
		if (!want) { if (this.eyeProp) { this.props.remove(this.eyeProp); this.eyeProp.geometry.dispose(); (this.eyeProp.material as THREE.Material).dispose(); this.eyeProp = null; } return; }
		if (this.eyeProp) return;
		try {
			const os = objects().filter((o) => o.sys === "7" && EYE_RE.test(o.base));
			if (!os.length) return;
			const g = sysGeo("7"); const pal = palette();
			let nv = 0, ni = 0; for (const o of os) { nv += o.vn; ni += o.tn * 3; }
			const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni); const lin = new THREE.Color();
			let vp = 0, ip = 0;
			for (const o of os) {
				pos.set(g.pos.subarray(o.v0 * 3, (o.v0 + o.vn) * 3), vp * 3);
				for (let v = 0; v < o.vn; v++) { const c = o.base === "Retina" ? [0.03, 0.02, 0.02] : colorFor(this.look, pal[g.pal[o.v0 + v]] ?? pal[0], o, false); lin.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); col[(vp + v) * 3] = lin.r; col[(vp + v) * 3 + 1] = lin.g; col[(vp + v) * 3 + 2] = lin.b; }
				const src = g.idx.subarray(o.t0 * 3, (o.t0 + o.tn) * 3);
				for (let k = 0; k < src.length; k++) idx[ip + k] = src[k] - o.v0 + vp;
				vp += o.vn; ip += src.length;
			}
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
			const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0, envMapIntensity: 0.8, side: THREE.DoubleSide }));
			m.renderOrder = 9; this.eyeProp = m; this.props.add(m);
		} catch (e) { console.warn("MedPro: bola mata", e); }
	}

	// ---------- 11.0: separuh badan, memudarkan sekitar, saringan ----------
	private sisi = new Map<string, number>();
	/** Tampilkan satu sisi badan saja untuk sistem ini: 1 = kiri pasien, -1 = kanan pasien, 0 = utuh. */
	setSisi(id: string, k: -1 | 0 | 1) { this.sisi.set(id, k); const u = this.sys.get(id)?.u; if (u) u.uSisi.value = k; this.dirty = true; }
	sisiDari(id: string) { return this.sisi.get(id) ?? 0; }
	/** Pudarkan semua yang tidak disorot (0 = tidak, 0,9 = nyaris hilang). */
	setPudar(k: number) { this.seragam.uPudar.value = Math.max(0, Math.min(0.94, k)); this.dirty = true; }
	/**
	 * Struktur yang dipudarkan digambar sebagai kaca tipis: yang disorot digambar padat lebih dulu, lalu kedalaman yang pudar, lalu warnanya.
	 * Pada mutu hemat, dan pada perangkat yang terukur lambat, dipakai pola titik karena cukup satu kali gambar, bukan tiga.
	 */
	private hantu = new Map<string, { d: THREE.Mesh; c: THREE.Mesh; m: THREE.MeshStandardMaterial; dm: THREE.ShaderMaterial }>();
	private selaraskanHantu() {
		const k = this.seragam.uPudar.value, kaca = k > 0 && this.style === "normal" && this.tingkat() > 0 && !(this.quality === "auto" && this.lemah);
		for (const sm of this.sys.values()) {
			if (!sm.u) continue; const on = kaca && sm.mesh.visible && this.visible.has(sm.id) && sm.opacity > 0.98; sm.u.uLapis.value = on ? 1 : 0; let h = this.hantu.get(sm.id); if (!on) { if (h) h.d.visible = h.c.visible = false; continue; }
			if (!h) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true, clippingPlanes: [] }), dm = bahanDalam(sm.u.uSisi); this.patchMaterial(m, sm.id, !!sm.geo.getAttribute("aInner"), { ...sm.u, uLapis: { value: 2 } }); const q = m.customProgramCacheKey; m.customProgramCacheKey = () => q.call(m) + "-kaca"; m.defines!.MP_MUTU = 1; m.defines!.MP_BUANG = 1; delete m.defines!.MP_SOLID; delete m.defines!.MP_RIM; const d = new THREE.Mesh(sm.geo, dm), c = new THREE.Mesh(sm.geo, m); d.renderOrder = 20; c.renderOrder = 21; d.frustumCulled = c.frustumCulled = false; this.scene.add(d, c); h = { d, c, m, dm }; this.hantu.set(sm.id, h); }
			h.d.visible = h.c.visible = true; h.m.opacity = 1 - k; h.m.envMapIntensity = sm.mat.envMapIntensity; const cp = sm.mat.clippingPlanes ?? []; if (h.m.clippingPlanes?.length !== cp.length) { h.m.clippingPlanes = cp; h.dm.clippingPlanes = cp; h.m.needsUpdate = h.dm.needsUpdate = true; } else { h.m.clippingPlanes = cp; h.dm.clippingPlanes = cp; }
		}
	}
	/** Shader yang bisa membuang piksel membuat kartu grafis ponsel tetap menghitung bagian yang tertutup, jadi perintah itu hanya dipasang selama dipakai (pudar atau satu sisi). */
	private selaraskanBuang(): boolean { const p = this.seragam.uPudar.value > 0; let ubah = false; for (const sm of this.sys.values()) { if (!sm.u) continue; const on = p || sm.u.uSisi.value !== 0, d = (sm.mat.defines ??= {}); if (!!d.MP_BUANG === on) continue; if (on) d.MP_BUANG = 1; else delete d.MP_BUANG; sm.mat.needsUpdate = true; ubah = true; } return ubah; }
	get pudar() { return this.seragam.uPudar.value; }
	/** Tampilkan hanya struktur yang lolos saringan pada sistem yang sedang terlihat; `null` mengembalikan tampilan awal. */
	saring(f: ((o: AObj) => boolean) | null) { for (const sm of this.sys.values()) { const h = new Set<number>(); sm.objs.forEach((o, k) => { if (o.defHidden || (!this.showHair && HAIR_RE.test(o.base)) || (f && !f(o))) h.add(k); }); if (h.size === sm.hidden.size && [...h].every((k) => sm.hidden.has(k))) continue; sm.hidden = h; this.rebuildIndex(sm); } this.gambarGaris(); }
	// ---------- sembunyi / isolasi ----------
	/** Urutan struktur di dalam sistemnya; daftar struktur satu sistem berurutan, jadi tidak perlu dicari. */
	private ke(sm: SysMesh, o: AObj) { return o.i - sm.objs[0].i; }
	private rebuildIndex(sm: SysMesh) {
		// struktur yang berdiri sendiri memakai bayangannya sendiri, bukan bayangan tetangga yang sudah disembunyikan
		if (sm.u) { let n = 0; sm.objs.forEach((o, k) => { if (!o.defHidden && !sm.hidden.has(k)) n++; }); sm.u.uSendiri.value = n <= Math.max(3, sm.objs.length * 0.28) ? 1 : 0; }
		if (!sm.hidden.size) { sm.geo.setIndex(new THREE.BufferAttribute(sm.idxAll.slice(), 1)); this.dirty = true; return; }
		let n = 0;
		sm.objs.forEach((o, k) => { if (!sm.hidden.has(k)) n += o.tn * 3; });
		const out = new Uint32Array(n); let p = 0;
		sm.objs.forEach((o, k) => { if (!sm.hidden.has(k)) { out.set(sm.idxAll.subarray(o.t0 * 3, (o.t0 + o.tn) * 3), p); p += o.tn * 3; } });
		sm.geo.setIndex(new THREE.BufferAttribute(out, 1));
		this.dirty = true;
	}
	hide(objs: AObj[]) {
		const touched = new Set<SysMesh>();
		for (const o of objs) { const sm = this.sys.get(o.sys); if (!sm) continue; sm.hidden.add(this.ke(sm, o)); touched.add(sm); }
		touched.forEach((sm) => this.rebuildIndex(sm));
	}
	/** Tampilkan semua (kembali ke bawaan: fasia/bursa/pleura tetap tersembunyi kecuali `all`). */
	showAll(all = false) {
		for (const sm of this.sys.values()) {
			const want = all ? new Set<number>() : new Set(sm.objs.map((o, k) => (o.defHidden || (!this.showHair && HAIR_RE.test(o.base)) ? k : -1)).filter((k) => k >= 0));
			if (want.size === sm.hidden.size && [...want].every((k) => sm.hidden.has(k))) continue;
			sm.hidden = want; this.rebuildIndex(sm);
		}
	}
	show(objs: AObj[]) {
		const touched = new Set<SysMesh>();
		for (const o of objs) { const sm = this.sys.get(o.sys); if (!sm || (!this.showHair && objs.length > 4 && HAIR_RE.test(o.base))) continue; sm.hidden.delete(this.ke(sm, o)); touched.add(sm); }
		touched.forEach((sm) => this.rebuildIndex(sm));
	}
	isolate(objs: AObj[]) {
		const keep = new Set(objs.map((o) => o.i));
		const sysIds = new Set(objs.map((o) => o.sys));
		for (const id of sysIds) this.setVisible(id, true);
		for (const [id, sm] of this.sys) {
			if (!this.visible.has(id)) continue;
			sm.hidden = new Set(sm.objs.map((o, k) => (keep.has(o.i) && (this.showHair || objs.length < 5 || !HAIR_RE.test(o.base)) ? -1 : k)).filter((k) => k >= 0));
			this.rebuildIndex(sm);
		}
	}
	hiddenCount() { let n = 0; for (const sm of this.sys.values()) n += sm.hidden.size; return n; }
	isHidden(o: AObj) { const sm = this.sys.get(o.sys); return !!sm && sm.hidden.has(this.ke(sm, o)); }

	// ---------- sorot ----------
	select(o: AObj | null, mark: number[] = [], label?: string) {
		this.selected = o; this.marked = new Set(mark);
		this.groupLabel = null;
		if (label && mark.length) {
			const os = mark.map((i) => objects()[i]).filter(Boolean);
			const side = os.filter((x) => x.side === "r");
			const use = side.length ? side : os;
			const c: [number, number, number] = [0, 0, 0];
			for (const x of use) for (let k = 0; k < 3; k++) c[k] += x.c[k] / use.length;
			this.groupLabel = { text: label, c };
		}
		this.recolor();
	}
	/** Tanda bebas per struktur (indeks global ke kode SOROT): benar, salah, atau tingkat penguasaan. */
	private tandaS = new Map<number, number>();
	setTanda(m: Map<number, number> | null) { const pakai = m ?? new Map<number, number>(); if (!pakai.size && !this.tandaS.size) return; this.tandaS = pakai; this.sorotSemua(); }
	private tulisSorot(sm: SysMesh) {
		const a = sm.sel!.array as Uint8Array; a.fill(0); const isi = (o: AObj, k: number) => a.fill(k, o.v0, o.v0 + o.vn);
		if (this.tandaS.size) for (const o of sm.objs) { const k = this.tandaS.get(o.i); if (k) isi(o, k); } if (this.marked.size) for (const o of sm.objs) if (this.marked.has(o.i)) isi(o, SOROT.tanda); const p = this.selected; if (p && p.sys === sm.id) isi(p, this.tandaS.get(p.i) ?? SOROT.pilih); sm.sel!.needsUpdate = true;
	}
	private sorotSemua() { for (const sm of this.sys.values()) if (sm.sel) this.tulisSorot(sm); this.gambarGaris(); this.dirty = true; }
	/** Garis tepi mengikuti struktur terpilih atau yang ditandai (paling banyak 14 supaya tetap ringan). */
	private gambarGaris() {
		for (const g of this.garis) { this.props.remove(g); g.geometry.dispose(); (g.material as THREE.Material).dispose(); } this.garis = []; if (!this.garisOn || this.style !== "normal" || this.quality === "hemat") return;
		const O = objects(), L: [AObj[], number][] = []; const p = this.selected; if (p) L.push([[p], this.tandaS.get(p.i) ?? SOROT.pilih]); if (this.marked.size && this.marked.size <= 14) L.push([[...this.marked].map((i) => O[i]).filter((o) => o && o !== p), SOROT.tanda]);
		for (const [os, k] of L) { const os2 = os.filter((o) => this.visible.has(o.sys) && !this.isHidden(o)); if (!os2.length) continue; const m = this.meshOf(os2, bahanGaris(this.seragam.uWarna.value[k])); if (!m) continue; const mt = m.material as THREE.ShaderMaterial; mt.uniforms.uLayar.value.set(this.viewW, this.viewH); mt.clippingPlanes = this.clip.axis === "none" ? [] : [this.plane]; m.renderOrder = 2; m.userData.garis = true; this.garis.push(m); this.props.add(m); }
	}
	recolor() {
		if (this.overlay || this.warnaKotor) this.warnaPenuh(); else if ([...this.sys.values()].some((x) => !x.sel)) this.warnaPenuh();
		this.sorotSemua();
	}
	private warnaKotor = false;
	private warnaPenuh() {
		this.warnaKotor = !!this.overlay;
		for (const sm of this.sys.values()) {
			const arr = sm.col.array as Float32Array;
			arr.set(sm.base);
			if (!sm.sel) sm.objs.forEach((o) => {
				const isSel = this.selected?.i === o.i, isMark = this.marked.has(o.i);
				if (!isSel && !isMark) return;
				const c = isSel ? SEL : MARK, k = isSel ? 0.62 : 0.5;
				for (let v = o.v0; v < o.v0 + o.vn; v++) {
					arr[v * 3] = arr[v * 3] * (1 - k) + c.r * k; arr[v * 3 + 1] = arr[v * 3 + 1] * (1 - k) + c.g * k; arr[v * 3 + 2] = arr[v * 3 + 2] * (1 - k) + c.b * k;
				}
			});
			if (this.overlay) this.overlay(sm.id, arr, sm.objs);
			sm.col.needsUpdate = true;
		}
		this.dirty = true;
	}
	/** Raycast ke satu sistem (koordinat layar). Mengembalikan titik dunia & indeks verteks terdekat dari segitiga yang kena. */
	raycast(x: number, y: number, sysId: string): { p: [number, number, number]; v: number } | null {
		const sm = this.sys.get(sysId); if (!sm || !this.visible.has(sysId)) return null;
		const rect = this.canvas.getBoundingClientRect();
		this.ray.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
		const hit = this.ray.intersectObject(sm.mesh, false)[0];
		if (!hit || !hit.face) return null;
		const pos = sm.geo.getAttribute("position") as THREE.BufferAttribute;
		let best = hit.face.a, bd = Infinity;
		for (const vi of [hit.face.a, hit.face.b, hit.face.c]) { const d = hit.point.distanceToSquared(new THREE.Vector3(pos.getX(vi), pos.getY(vi), pos.getZ(vi))); if (d < bd) { bd = d; best = vi; } }
		return { p: [hit.point.x, hit.point.y, hit.point.z], v: best };
	}

	// ---------- kamera ----------
	/** Pandangan baku; `fit` (5.7) = pusat & jari-jari wilayah yang ingin dibingkai (mis. irisan aksial). */
	view(v: "depan" | "belakang" | "kiri" | "kanan" | "atas" | "bawah" | ViewOblique, animate = true, fit?: { c: [number, number, number]; r: number }) {
		const t = fit ? new THREE.Vector3(...fit.c) : new THREE.Vector3(0, 0.92, 0);
		const d = Math.min(this.otomatis ? 9.5 : 6, (fit ? Math.max(0.18, (fit.r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2))) * 1.12) : 3.9) * this.kaliJarak(fit ? 1.1 : 2.2));
		// +x = kiri pasien. Oblik 7.3: anterolateral/posterolateral 45°, isometrik = anterior-superior-lateral (≈35° ke atas)
		const dir = { depan: [0, 0.02, 1], belakang: [0, 0.02, -1], kiri: [1, 0.02, 0], kanan: [-1, 0.02, 0], atas: [0, 1, 0.001], bawah: [0, -1, 0.001],
			"al-ka": [-0.707, 0.05, 0.707], "al-ki": [0.707, 0.05, 0.707], "pl-ka": [-0.707, 0.05, -0.707], "pl-ki": [0.707, 0.05, -0.707], "iso-ka": [-0.577, 0.577, 0.577], "iso-ki": [0.577, 0.577, 0.577] }[v];
		const to = t.clone().add(new THREE.Vector3(dir[0], dir[1], dir[2]).normalize().multiplyScalar(d));
		this.flyTo(t, to, animate);
	}
	focus(objs: AObj[], animate = true) {
		if (!objs.length) return;
		const box = new THREE.Box3();
		const tmp = new THREE.Box3();
		for (const o of objs) box.union(new THREE.Sphere(new THREE.Vector3(...this.cOf(o)), o.r).getBoundingBox(tmp));
		const c = box.getCenter(new THREE.Vector3()); const r = Math.max(0.03, box.getSize(new THREE.Vector3()).length() / 2);
		const q = this.rasio, dist = ((r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2))) * 1.15) / (q.t * Math.min(1, q.a * 1.1));
		const dir = this.camera.position.clone().sub(this.controls.target).normalize();
		this.flyTo(c, c.clone().add(dir.multiplyScalar(Math.min(6, Math.max(0.12, dist)))), animate);
	}
	/** `up` (5.7) = arah "atas" layar, mis. anterior untuk pandangan laringoskopi; bawaan = superior (+y). */
	private flyTo(target: THREE.Vector3, pos: THREE.Vector3, animate: boolean, up: THREE.Vector3 = new THREE.Vector3(0, 1, 0)) {
		this.gerakKe++; if (!this.controls) { this.camera.up.copy(up); this.camera.position.copy(pos); this.camera.lookAt(target); return; }
		if (!animate || this.tenang) { this.anim = null; this.camera.up.copy(up); this.controls.target.copy(target); this.camera.position.copy(pos); this.controls.update(); this.dirty = true; return; }
		this.anim = { from: this.controls.target.clone(), to: target, cf: this.camera.position.clone(), ct: pos, uf: this.camera.up.clone(), ut: up.clone().normalize(), t0: performance.now(), dur: 520 };
	}
	zoom(f: number) {
		this.gerakKe++;
		const d = this.camera.position.clone().sub(this.controls.target);
		this.camera.position.copy(this.controls.target.clone().add(d.multiplyScalar(f))); this.dirty = true;
	}

	// ---------- potongan ----------
	setClip(axis: "none" | "x" | "y" | "z", t = this.clip.t, flip = this.clip.flip) {
		this.clip = { axis, t, flip };
		const b = this.bbox;
		if (axis !== "none") {
			const k = { x: 0, y: 1, z: 2 }[axis];
			const n = new THREE.Vector3(); n.setComponent(k, flip ? 1 : -1);
			const v = b.min.getComponent(k) + (b.max.getComponent(k) - b.min.getComponent(k)) * t;
			this.plane.set(n, flip ? -v : v);
		}
		for (const sm of this.sys.values()) this.applyClipTo(sm);
		for (const pm of [this.pickMat, this.pickMatInner]) { pm.clippingPlanes = axis === "none" ? [] : [this.plane]; pm.needsUpdate = true; }
		this.autoHideForClip(axis !== "none");
		for (const m of this.xmats.values()) { m.clippingPlanes = axis === "none" ? [] : [this.plane]; m.needsUpdate = true; }
		this.dirty = true;
	}
	private applyClipTo(sm: SysMesh) {
		sm.mat.clippingPlanes = this.clip.axis === "none" ? [] : [this.plane];
		sm.mat.needsUpdate = true;
	}

	// ---------- pilih ----------
	pickAt(x: number, y: number): AObj | null {
		const r = this.renderer; if (!r) return null;
		const rect = this.canvas.getBoundingClientRect();
		const pr = r.getPixelRatio();
		const W = rect.width * pr, H = rect.height * pr;
		const px = (x - rect.left) * pr, py = (y - rect.top) * pr;
		// lewati sistem transparan (mis. kulit tembus pandang) agar struktur di baliknya bisa diketuk
		const skipped: THREE.Object3D[] = [];
		for (const sm of this.sys.values()) if (this.visible.has(sm.id) && sm.opacity < 0.55) { this.pickScene.remove(sm.pick); skipped.push(sm.pick); }
		if (this.split) this.camera.setViewOffset(2 * W, H, 0.75 * W + px, py, 1, 1); else this.camera.setViewOffset(W, H, px, py, 1, 1);
		const prevAlpha = r.getClearAlpha(); const prevCol = r.getClearColor(new THREE.Color());
		r.setRenderTarget(this.pickTarget); r.setClearColor(0x000000, 1); r.clear();
		r.render(this.pickScene, this.camera);
		const buf = new Uint8Array(4); r.readRenderTargetPixels(this.pickTarget, 0, 0, 1, 1, buf);
		r.setRenderTarget(null); r.setClearColor(prevCol, prevAlpha);
		this.applyView();
		skipped.forEach((p) => this.pickScene.add(p));
		const id = buf[0] + buf[1] * 256 + buf[2] * 65536;
		this.dirty = true;
		return id > 0 ? objects()[id - 1] ?? null : null;
	}
	/**
	 * Struktur yang benar-benar terlihat dari kamera sekarang: seluruh layar digambar sekali dengan warna nomor struktur, lalu dihitung.
	 * Tiap struktur mendapat bagian luas layarnya dan satu titik layar yang pasti berada di atasnya.
	 */
	petaLihat(lebar = 150): Map<number, { n: number; x: number; y: number }> {
		const O = new Map<number, { n: number; x: number; y: number }>(), P = this.petaId(lebar); if (!P) return O; const { b, w, h } = P, W = this.viewW, H = this.viewH;
		const J = new Map<number, [number, number, number]>(); for (let i = 0; i < w * h; i++) { const id = b[i * 4] + b[i * 4 + 1] * 256 + b[i * 4 + 2] * 65536; if (!id) continue; const q = J.get(id) ?? [0, 0, 0]; q[0]++; q[1] += i % w; q[2] += (i / w) | 0; J.set(id, q); }
		const D = new Map<number, [number, number]>(); for (let i = 0; i < w * h; i++) { const id = b[i * 4] + b[i * 4 + 1] * 256 + b[i * 4 + 2] * 65536; if (!id) continue; const q = J.get(id)!, x = i % w, y = (i / w) | 0; /* titik di tepi struktur mudah meleset, jadi yang dikelilingi struktur yang sama didahulukan */ let tepi = 0; for (const [p, s] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = ((y + s) * w + x + p) * 4; if (x + p < 0 || x + p >= w || y + s < 0 || y + s >= h || b[k] + b[k + 1] * 256 + b[k + 2] * 65536 !== id) tepi++; } const d = (x - q[1] / q[0]) ** 2 + (y - q[2] / q[0]) ** 2 + tepi * 60, l = D.get(id); if (!l || d < l[0]) D.set(id, [d, i]); }
		for (const [id, q] of J) { const i = D.get(id)![1]; O.set(id - 1, { n: q[0] / (w * h), x: (((i % w) + 0.5) / w) * W, y: H - ((((i / w) | 0) + 0.5) / h) * H }); } return O;
	}
	/** Gambar nomor struktur di balik layar: tiap piksel berisi struktur terdepan yang bisa diketuk. */
	private petaId(lebar: number): { b: Uint8Array; w: number; h: number } | null {
		const r = this.renderer; if (!r || this.hilang) return null; const W = this.viewW, H = this.viewH, w = Math.max(24, Math.min(lebar, Math.round(W))), h = Math.max(24, Math.round((w * H) / Math.max(1, W))), t = new THREE.WebGLRenderTarget(w, h), a = r.getClearAlpha(), c = r.getClearColor(new THREE.Color()), lewat: THREE.Object3D[] = [];
		for (const sm of this.sys.values()) if (this.visible.has(sm.id) && sm.opacity < 0.55) { this.pickScene.remove(sm.pick); lewat.push(sm.pick); } this.camera.updateMatrixWorld(); r.setRenderTarget(t); r.setClearColor(0x000000, 1); r.clear(); r.render(this.pickScene, this.camera); const b = new Uint8Array(w * h * 4); r.readRenderTargetPixels(t, 0, 0, w, h, b); r.setRenderTarget(null); r.setClearColor(c, a); lewat.forEach((p) => this.pickScene.add(p)); t.dispose(); this.dirty = true; return { b, w, h };
	}
	/** Bagian permukaan struktur yang menghadap kamera dan tidak tertutup struktur lain, 0 sampai 1. */
	terlihat(o: AObj): number {
		const sm = this.sys.get(o.sys), P = sm && this.petaId(360); if (!sm || !P) return 1; const p = (sm.geo.getAttribute("position") as THREE.BufferAttribute).array, nr = sm.geo.getAttribute("normal") as THREE.BufferAttribute | undefined, L = Math.max(1, Math.floor(o.vn / 320)), c = this.camera.position, v = new THREE.Vector3(), id = o.i + 1; let n = 0, y = 0;
		for (let k = o.v0; k < o.v0 + o.vn; k += L) { v.set(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]); if (nr && (c.x - v.x) * nr.getX(k) + (c.y - v.y) * nr.getY(k) + (c.z - v.z) * nr.getZ(k) <= 0) continue; v.project(this.camera); if (v.z > 1 || Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue; n++; const X = Math.floor((v.x * 0.5 + 0.5) * P.w), Y = Math.floor((v.y * 0.5 + 0.5) * P.h); let kena = false; for (let j = -1; j < 2 && !kena; j++) for (let i = -1; i < 2 && !kena; i++) { const q = ((Y + j) * P.w + X + i) * 4; if (q >= 0 && q + 2 < P.b.length && P.b[q] + P.b[q + 1] * 256 + P.b[q + 2] * 65536 === id) kena = true; } if (kena) y++; }
		return n ? y / n : 1;
	}
	/** Titik pada permukaan struktur ini di letak layar tertentu (piksel relatif kanvas). */
	titikDi(o: AObj, x: number, y: number): [number, number, number] | null { const r = this.canvas.getBoundingClientRect(); return this.raycast(r.left + x, r.top + y, o.sys)?.p ?? null; }
	private bindPointer() {
		let down: { x: number; y: number; t: number; geser?: boolean } | null = null;
		let lpT = 0, lpFired = false;
		this.canvas.addEventListener("pointerdown", (e) => {
			down = { x: e.clientX, y: e.clientY, t: performance.now() }; lpFired = false; window.clearTimeout(lpT);
			// 5.8: tekan lama (HP) → nama struktur di bawah jari
			if (this.onLongPress && (e.pointerType === "touch" || e.pointerType === "pen")) {
				const x = e.clientX, y = e.clientY;
				/* di perangkat lambat gerakan jari bisa masih mengantre saat waktunya habis; satu putaran lagi ditunggu supaya geseran tidak dianggap tekan lama */
				lpT = window.setTimeout(() => window.requestAnimationFrame(() => { lpT = window.setTimeout(() => { if (!down || down.geser) return; lpFired = true; this.onLongPress?.(this.pickAt(x, y), { x, y }); }, 0); }), 470);
			}
		});
		this.canvas.addEventListener("pointermove", (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) { down.geser = true; window.clearTimeout(lpT); } });
		const end = () => { window.clearTimeout(lpT); if (lpFired) { lpFired = false; this.onLongPressEnd?.(); } };
		this.canvas.addEventListener("pointercancel", () => { down = null; end(); });
		this.canvas.addEventListener("pointerup", (e) => {
			if (!down) return;
			const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
			down = null;
			if (lpFired) { end(); return; }
			window.clearTimeout(lpT);
			if (moved < 7 && dt < 600) this.opts.onPick?.(this.pickAt(e.clientX, e.clientY), { x: e.clientX, y: e.clientY });
		});
		this.canvas.addEventListener("dblclick", (e) => { const o = this.pickAt(e.clientX, e.clientY); if (o) this.focus([o]); });
	}
	/** 5.8: tekan lama di layar sentuh (nama struktur) & saat jari diangkat. */
	onLongPress: ((o: AObj | null, ev: { x: number; y: number }) => void) | null = null;
	onLongPressEnd: (() => void) | null = null;

	// ---------- label ----------
	labelText: (o: AObj) => string = (o) => o.base;
	/** Lebar sisi kanan yang tertutup deretan tombol (ponsel); label tidak ditaruh di bawahnya. */ tepi = 0;
	private drawLabels() {
		const L = this.labels; if (!L) return;
		L.empty();
		const rect0 = this.canvas.getBoundingClientRect();
		const pv = new THREE.Vector3();
		const placed: [number, number, number, number][] = [];
		for (const pin of this.pins) {
			pv.set(...pin.c).project(this.camera);
			if (pv.z > 1 || pv.z < -1) continue;
			if (this.atlasLabels && pin.text && !pin.note && !this.quiz) continue;
			const d = L.createDiv({ cls: "mp-a3-pin" + (pin.big ? " is-big" : "") });
			d.style.left = (pv.x * 0.5 + 0.5) * rect0.width + "px"; d.style.top = (-pv.y * 0.5 + 0.5) * rect0.height + "px";
			if (pin.color) d.style.setProperty("--pc", pin.color);
			if (pin.note) d.addClass("is-note"); const teks = tanpaEmoji(pin.text), angka = !!pin.big && teks.length < 3 && !!teks; if (angka) d.addClass("is-angka");
			const dt = d.createSpan({ cls: "mp-a3-pin-dot" }); if (angka) dt.textContent = teks; const et = teks && !angka ? d.createSpan({ cls: "mp-a3-pin-t", text: teks }) : null;
			// 5.6: label yang bertumpuk disembunyikan (tinggal titik; teks muncul saat diarahkan/ditekan) — tanpa memicu layout
			if (teks && !angka) {
				// 5.7: titik pin tepat di koordinatnya (label di kanan titik) — kotak tabrakan mengikuti
				const x = (pv.x * 0.5 + 0.5) * rect0.width, y = (-pv.y * 0.5 + 0.5) * rect0.height, w = (pin.big ? 40 : 32) + teks.length * 6.4, h = 22, dx = pin.big ? 11 : 7;
				const W = rect0.width - this.tepi, kiri = x - dx + w > W - 4 && x > W * .45; if (kiri) d.addClass("is-kiri"); const muat = (kiri ? x : W - x) - 26; if (w - 34 > muat) { /* keterangan dalam kurung dibuang lebih dulu, baru teksnya dipotong */ if (et) et.textContent = teks.replace(/ \([^)]*\)/g, ""); d.style.setProperty("--lb", `${Math.max(48, Math.round(muat))}px`); }
				const r: [number, number, number, number] = kiri ? [x + dx - w, y - h / 2, x + dx, y + h / 2] : [x - dx, y - h / 2, x - dx + w, y + h / 2];
				if (placed.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) { d.addClass("is-dot"); d.setAttr("title", teks); }
				else placed.push(r);
			}
			// 5.6: aktif saat ditekan (elemen label dibuat ulang tiap bingkai saat kamera bergerak, sehingga "click" bisa hilang)
			if (pin.id && this.onPin) { const id = pin.id; d.addClass("is-click"); d.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); this.onPin?.(id); }; d.onclick = (e) => e.stopPropagation(); }
		}
		if (this.lines.length) {
			const NS = "http://www.w3.org/2000/svg";
			const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "mp-a3-lines"); svg.setAttribute("width", String(rect0.width)); svg.setAttribute("height", String(rect0.height));
			for (const l of this.lines) {
				const a = new THREE.Vector3(...l.a).project(this.camera), b = new THREE.Vector3(...l.b).project(this.camera);
				const ln = document.createElementNS(NS, "line");
				ln.setAttribute("x1", String((a.x * 0.5 + 0.5) * rect0.width)); ln.setAttribute("y1", String((-a.y * 0.5 + 0.5) * rect0.height));
				ln.setAttribute("x2", String((b.x * 0.5 + 0.5) * rect0.width)); ln.setAttribute("y2", String((-b.y * 0.5 + 0.5) * rect0.height));
				ln.setAttribute("stroke", l.color ?? "#fbbf24"); ln.setAttribute("stroke-width", "2.5"); if (l.dash) ln.setAttribute("stroke-dasharray", "6 5");
				svg.appendChild(ln);
				if (l.text) { const t = document.createElementNS(NS, "text"); t.setAttribute("x", String(((a.x + b.x) / 2 * 0.5 + 0.5) * rect0.width + 8)); t.setAttribute("y", String((-(a.y + b.y) / 2 * 0.5 + 0.5) * rect0.height)); t.setAttribute("class", "mp-a3-lt"); t.textContent = l.text; svg.appendChild(t); }
			}
			L.appendChild(svg);
		}
		if (!this.labelOn || this.quiz) return;
		const items: { o: AObj; sel: boolean }[] = [];
		const rect = this.canvas.getBoundingClientRect();
		const v = new THREE.Vector3();
		if (this.groupLabel) {
			v.set(...this.groupLabel.c).project(this.camera);
			if (v.z <= 1 && v.z >= -1) {
				const d = L.createDiv({ cls: "mp-a3-label is-group" });
				d.style.left = (v.x * 0.5 + 0.5) * rect.width + "px"; d.style.top = (-v.y * 0.5 + 0.5) * rect.height + "px";
				d.createSpan({ cls: "mp-a3-dot" }); d.createSpan({ cls: "mp-a3-ltext", text: this.groupLabel.text }); const gx = (v.x * 0.5 + 0.5) * rect.width, gy = (-v.y * 0.5 + 0.5) * rect.height; placed.push([gx - 8, gy - 12, gx + this.groupLabel.text.length * 7 + 34, gy + 12]);
			}
		}
		if (this.selected) items.push({ o: this.selected, sel: true });
		if (this.atlasLabels) { this.drawAtlas(L, rect, items); return; }
		if (!this.groupLabel && this.marked.size <= 6) {
			const seen = new Set<string>();
			[...this.marked].forEach((i) => { const o = objects()[i]; if (!o || o.i === this.selected?.i || seen.has(o.base)) return; seen.add(o.base); items.push({ o, sel: false }); });
		}
		for (const { o, sel } of items) {
			if (this.isHidden(o) || !this.visible.has(o.sys)) continue;
			v.set(...this.cOf(o)).project(this.camera);
			if (v.z > 1 || v.z < -1) continue;
			const x = (v.x * 0.5 + 0.5) * rect.width, y = (-v.y * 0.5 + 0.5) * rect.height;
			if (x < -20 || y < -20 || x > rect.width + 20 || y > rect.height + 20) continue;
			const d = L.createDiv({ cls: "mp-a3-label" + (sel ? " is-sel" : "") });
			d.style.left = x + "px"; d.style.top = y + "px";
			d.createSpan({ cls: "mp-a3-dot" });
			/* dekat tepi kanan, atau di bawah deretan tombol ponsel, labelnya pindah ke kiri titiknya; bila tetap tidak muat, keterangan dalam kurung dibuang */
			const teks = this.labelText(o), W = rect.width - this.tepi, w = teks.length * 7 + 34, kiri = x + w > W - 4 && x > W * .45, muat = (kiri ? x : W - x) - 30; if (kiri) d.addClass("is-kiri");
			const t = d.createSpan({ cls: "mp-a3-ltext", text: w - 34 > muat ? teks.replace(/ \([^)]*\)/g, "") : teks }); if (w - 34 > muat) t.style.maxWidth = `${Math.max(60, Math.round(muat))}px`;
			/* tulisan yang akan menutupi label lain digeser naik atau turun; titiknya tetap di strukturnya dan dihubungkan garis */
			const lw = Math.min(w, muat + 34), kt = (g: number): [number, number, number, number] => [kiri ? x - lw : x - 7, y + g - 12, kiri ? x + 7 : x + lw, y + g + 12]; let g = 0; for (const c of [0, 25, -25, 50, -50, 75, -75, 100, -100, 125, -125]) { const r = kt(c); if (c && (r[1] < 2 || r[3] > rect.height - 2)) continue; if (!placed.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) { g = c; break; } } placed.push(kt(g)); if (g) { d.addClass(g > 0 ? "is-turun" : "is-naik"); d.style.setProperty("--g", `${Math.abs(g)}px`); t.style.transform = `translateY(${g}px)`; }
		}
	}

	// ================================================================ 3.0
	/** Bangun mesh dari segitiga sekumpulan objek (posisi asli). */
	private meshOf(objs: AObj[], mat: THREE.Material): THREE.Mesh | null {
		const parts: { sm: SysMesh; o: AObj }[] = [];
		for (const o of objs) { const sm = this.ensureSys(o.sys); if (sm) parts.push({ sm, o }); }
		if (!parts.length) return null;
		let nv = 0, ni = 0; for (const { o } of parts) { nv += o.vn; ni += o.tn * 3; }
		const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni);
		let vp = 0, ip = 0;
		for (const { sm, o } of parts) {
			pos.set(sm.pos.subarray(o.v0 * 3, (o.v0 + o.vn) * 3), vp * 3);
			const src = sm.idxAll.subarray(o.t0 * 3, (o.t0 + o.tn) * 3);
			for (let k = 0; k < src.length; k++) idx[ip + k] = src[k] - o.v0 + vp;
			vp += o.vn; ip += src.length;
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
		return new THREE.Mesh(g, mat);
	}
	/** 5.6: bingkai semua struktur yang tampil (memperhitungkan urai). */
	frameVisible() { const list = [...this.sys.values()].filter((sm) => this.visible.has(sm.id)).flatMap((sm) => sm.objs.filter((_o, j) => !sm.hidden.has(j))); if (list.length) this.focus(list); }
	/** 5.6: putar otomatis (studio organ). */
	setAutoRotate(on: boolean, speed = 1.4) { if (this.controls) { this.controls.autoRotate = on; this.controls.autoRotateSpeed = speed; } this.dirty = true; }
	/** 5.6: titik pusat kamera saat ini (untuk menaruh hotspot menghadap kamera). */
	camPos(): [number, number, number] { const p = this.camera.position; return [p.x, p.y, p.z]; }
	// ================================================================ 5.6: urai (explode view)
	/** Faktor urai 0–1. Objek bergeser menjauhi pusat sejauh (pusat objek − pusat) × k × 1,6. */
	explodeK = 0;
	private exC: [number, number, number] = [0, 0, 0];
	private exSet: Set<number> | null = null;
	private exRest = new Map<string, Float32Array>();
	private glowArgs: [AObj[], number] | null = null;
	/** Pusat objek yang sedang tampil (sudah termasuk pergeseran urai). */
	cOf(o: AObj): [number, number, number] {
		if (!this.explodeK || (this.exSet && !this.exSet.has(o.i))) return o.c;
		const k = this.explodeK * 1.6, C = this.exC;
		return [o.c[0] + (o.c[0] - C[0]) * k, o.c[1] + (o.c[1] - C[1]) * k, o.c[2] + (o.c[2] - C[2]) * k];
	}
	/** Atur urai. `objs` = objek yang diurai (pusat = pusat kotak mereka); null = semua yang tampil; undefined = target tetap. */
	setExplode(k: number, objs?: AObj[] | null) {
		k = Math.max(0, Math.min(1, k));
		if (objs !== undefined) {
			const list = objs && objs.length ? objs : [...this.sys.values()].filter((sm) => this.visible.has(sm.id)).flatMap((sm) => sm.objs.filter((_o, j) => !sm.hidden.has(j)));
			this.exSet = objs && objs.length ? new Set(objs.map((o) => o.i)) : null;
			if (list.length) {
				const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
				for (const o of list) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], o.c[a]); mx[a] = Math.max(mx[a], o.c[a]); }
				this.exC = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
			}
		}
		if (k === this.explodeK && objs === undefined) return;
		this.explodeK = k;
		for (const sm of this.sys.values()) this.applyExplode(sm);
		if (this.glowArgs) this.setGlow(...this.glowArgs);
		this.dirty = true; this.requestRender();
	}
	private applyExplode(sm: SysMesh) {
		const attr = sm.geo.getAttribute("position") as THREE.BufferAttribute;
		const arr = attr.array as Float32Array;
		let rest = this.exRest.get(sm.id);
		if (!this.explodeK) {
			if (rest) { arr.set(rest); this.exRest.delete(sm.id); attr.clearUpdateRanges(); attr.needsUpdate = true; sm.geo.computeBoundingSphere(); }
			return;
		}
		if (!rest) { rest = arr.slice(); this.exRest.set(sm.id, rest); }
		const K = this.explodeK * 1.6, C = this.exC;
		for (const o of sm.objs) {
			const a = o.v0 * 3, b = (o.v0 + o.vn) * 3;
			if (this.exSet && !this.exSet.has(o.i)) { arr.set(rest.subarray(a, b), a); continue; }
			const dx = (o.c[0] - C[0]) * K, dy = (o.c[1] - C[1]) * K, dz = (o.c[2] - C[2]) * K;
			for (let q = a; q < b; q += 3) { arr[q] = rest[q] + dx; arr[q + 1] = rest[q + 1] + dy; arr[q + 2] = rest[q + 2] + dz; }
		}
		attr.needsUpdate = true; sm.geo.computeBoundingSphere();
	}
	/** Kembalikan semua posisi asli (dipanggil saat ganti mode/dispose). */
	/** Letakkan satu struktur pada jarak `d` dari tempat anatomisnya (puzel). Hanya titik miliknya yang dikirim ulang ke kartu grafis. */
	geserObj(o: AObj, d: [number, number, number]) {
		const sm = this.ensureSys(o.sys); if (!sm) return; const at = sm.geo.getAttribute("position") as THREE.BufferAttribute, p = at.array as Float32Array; let r = this.exRest.get(sm.id); if (!r) { r = p.slice(); this.exRest.set(sm.id, r); }
		for (let q = o.v0 * 3; q < (o.v0 + o.vn) * 3; q += 3) { p[q] = r[q] + d[0]; p[q + 1] = r[q + 1] + d[1]; p[q + 2] = r[q + 2] + d[2]; } at.addUpdateRange(o.v0 * 3, o.vn * 3); at.needsUpdate = true; sm.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 3); this.dirty = true;
	}
	restoreExplode() {
		if (!this.explodeK && !this.exRest.size) return;
		this.explodeK = 0; this.exSet = null;
		for (const sm of this.sys.values()) this.applyExplode(sm);
		this.exRest.clear(); this.dirty = true;
	}
	/** Sorot tembus: objek tetap terlihat (bercahaya) walau tertutup struktur lain. */
	setGlow(objs: AObj[], color = 0x22d3ee) {
		this.glowArgs = objs.length ? [objs, color] : null;
		for (const m of this.glow) { this.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.glow = [];
		if (objs.length) {
			const [d, w] = bahanCahaya(color), a = this.meshOf(objs, d);
			if (a) { const b = new THREE.Mesh(a.geometry, w); a.renderOrder = 998; b.renderOrder = 999; this.glow = [a, b]; this.scene.add(a, b); }
		}
		this.dirty = true;
	}
	/** Pisahkan objek menjadi mesh tersendiri yang bisa digerakkan (ROM, napas, denyut, pembesaran organ). */
	rig(objs: AObj[], color?: number): THREE.Mesh | null {
		const mat = new THREE.MeshStandardMaterial({ color: color ?? 0xd9c7b8, roughness: 0.6, side: THREE.DoubleSide });
		const m = this.meshOf(objs, mat); if (!m) return null;
		// warna asli rata-rata dari palet
		if (color === undefined) { const sm = this.sys.get(objs[0].sys); if (sm) { const v = objs[0].v0; mat.color.setRGB(sm.base[v * 3], sm.base[v * 3 + 1], sm.base[v * 3 + 2]); } }
		this.hide(objs); this.props.add(m); this.rigs.push({ obj: m, hid: objs }); this.dirty = true;
		return m;
	}
	unrigAll() { for (const r of this.rigs) { this.props.remove(r.obj); r.obj.geometry.dispose(); (r.obj.material as THREE.Material).dispose(); this.show(r.hid); } this.rigs = []; this.dirty = true; }
	/** Objek tambahan (prosedural: janin, batu, kantong hernia, panah). */
	addProp(o: THREE.Object3D) { this.props.add(o); this.dirty = true; return o; }
	/** 5.8: lepas satu objek tambahan. */
	removeProp(o: THREE.Object3D | null | undefined) { if (!o) return; this.props.remove(o); o.traverse((c) => { const m = c as THREE.Mesh; m.geometry?.dispose?.(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(mt)) mt.forEach((x) => x.dispose()); else mt?.dispose?.(); }); this.dirty = true; }
	clearProps() { this.unrigAll(); for (const c of [...this.props.children]) { this.props.remove(c); (c as THREE.Mesh).geometry?.dispose?.(); } this.dirty = true; }
	/** Putar mesh terhadap titik poros (dunia) pada sumbu tertentu. */
	static pivotRotate(m: THREE.Object3D, pivot: THREE.Vector3, axis: THREE.Vector3, angle: number) {
		m.position.set(0, 0, 0); m.quaternion.identity(); m.updateMatrix();
		const q = new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), angle);
		const p = pivot.clone(); const off = p.clone().sub(p.clone().applyQuaternion(q));
		m.quaternion.copy(q); m.position.copy(off);
	}
	/** Skala mesh terhadap titik pusat (dunia). */
	static pivotScale(m: THREE.Object3D, c: THREE.Vector3, s: number | THREE.Vector3) {
		const v = typeof s === "number" ? new THREE.Vector3(s, s, s) : s;
		m.quaternion.identity(); m.scale.copy(v); m.position.copy(c.clone().sub(c.clone().multiply(v)));
	}
	/** Semua titik tembus sepanjang sinar dari layar (urut dari depan), lintas sistem yang tampak. */
	raycastAll(x: number, y: number): { o: AObj; p: [number, number, number]; d: number }[] {
		const rect = this.canvas.getBoundingClientRect();
		this.ray.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
		const out: { o: AObj; p: [number, number, number]; d: number }[] = [];
		for (const [id, sm] of this.sys) {
			if (!this.visible.has(id)) continue;
			for (const h of this.ray.intersectObject(sm.mesh, false)) {
				if (!h.face) continue;
				const o = sm.objs[sm.ov[h.face.a]]; if (!o) continue;
				if (this.clip.axis !== "none" && this.plane.distanceToPoint(h.point) < 0) continue;
				out.push({ o, p: [h.point.x, h.point.y, h.point.z], d: h.distance });
			}
		}
		return out.sort((a, b) => a.d - b.d);
	}
	/** Titik permukaan pertama di bawah kursor (melewati lapisan transparan). */
	surfaceAt(x: number, y: number, skipTransparent = true): { o: AObj; p: [number, number, number] } | null {
		for (const h of this.raycastAll(x, y)) { const sm = this.sys.get(h.o.sys); if (skipTransparent && sm && sm.opacity < 0.55) continue; return h; }
		return null;
	}
	/** Arah pandang kamera (untuk lintasan trauma). */
	viewDir(): THREE.Vector3 { return this.controls.target.clone().sub(this.camera.position).normalize(); }
	getCam() { return { p: this.camera.position.toArray() as number[], t: this.controls.target.toArray() as number[] }; }
	/** 5.7: kembalikan "atas" kamera ke superior (setelah pandangan laringoskopi). */
	resetUp() { if (this.camera.up.y < 0.999) { this.camera.up.set(0, 1, 0); this.controls?.update(); this.dirty = true; } }
	setCam(c: { p: number[]; t: number[]; up?: number[] }, animate = true) { const t = new THREE.Vector3().fromArray(c.t); this.flyTo(t, new THREE.Vector3().fromArray(c.p).sub(t).multiplyScalar(this.kaliJarak(1.1)).add(t), animate, c.up ? new THREE.Vector3().fromArray(c.up) : undefined); }
	/** Gaya rontgen (pseudo-radiograf dari model 3D): tulang terang, jaringan lunak samar. */
	setStyle(st: "normal" | "xray") {
		this.style = st;
		const I: Record<string, number> = { "1": 0.42, "3": 0.10, "4": 0.035, "5": 0.07, "6": 0.04, "7": 0.05, "8": 0.06, "9": 0.06 };
		for (const [id, sm] of this.sys) {
			if (st === "xray") {
				let m = this.xmats.get(id) as THREE.ShaderMaterial | undefined;
				if (!m) {
					m = new THREE.ShaderMaterial({
						uniforms: { uI: { value: I[id] ?? 0.05 }, uB: { value: id === "1" ? 0.16 : 0.05 } },
						vertexShader: "#include <clipping_planes_pars_vertex>\nvarying vec3 vN; varying vec3 vV;\nvoid main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}",
						fragmentShader: "#include <clipping_planes_pars_fragment>\nuniform float uI; uniform float uB; varying vec3 vN; varying vec3 vV;\nvoid main(){\n#include <clipping_planes_fragment>\nfloat r = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = uI * (uB + (1.0 - uB) * pow(r, 2.2)); gl_FragColor = vec4(vec3(a * 0.92, a * 0.97, a), 1.0); }",
						blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, clipping: true,
					});
					this.xmats.set(id, m);
				}
				m.clippingPlanes = this.clip.axis === "none" ? [] : [this.plane];
				sm.mesh.material = m;
			} else sm.mesh.material = sm.mat;
		}
		this.dirty = true;
	}
	/** Gambar PNG dari tampilan sekarang (dengan label/pin/garis bila diminta). */
	snapshot(withLabels = true, bg = "#0b1220"): string {
		this.selaraskanHantu(); this.selaraskanBuang();
		if (!this.renderer) return "";
		this.renderer.render(this.scene, this.camera);
		const src = this.canvas; const W = src.width, H = src.height;
		const c = document.createElement("canvas"); c.width = W; c.height = H;
		const g = c.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.drawImage(src, 0, 0);
		if (withLabels && this.labels) {
			const r0 = this.canvas.getBoundingClientRect(); const k = W / Math.max(1, r0.width);
			g.font = `${Math.round(13 * k)}px sans-serif`; g.textBaseline = "middle";
			const pt = (v: [number, number, number]) => { const q = new THREE.Vector3(...v).project(this.camera); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H, q.z] as const; };
			for (const l of this.lines) { const a = pt(l.a), b = pt(l.b); g.strokeStyle = l.color ?? "#fbbf24"; g.lineWidth = 2.5 * k; g.setLineDash(l.dash ? [6 * k, 5 * k] : []); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); if (l.text) { g.fillStyle = "#fff"; g.fillText(l.text, (a[0] + b[0]) / 2 + 6 * k, (a[1] + b[1]) / 2); } }
			g.setLineDash([]);
			this.labels.querySelectorAll<HTMLElement>(".mp-a3-label, .mp-a3-pin").forEach((el) => {
				const x = parseFloat(el.style.left) * k, y = parseFloat(el.style.top) * k; const t = el.textContent ?? "";
				if (!isFinite(x) || !t) return;
				const tw = g.measureText(t).width; const lx = x + 34 * k, ly = y - 22 * k;
				g.strokeStyle = "#fbbf24"; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke();
				g.fillStyle = "#fbbf24"; g.beginPath(); g.arc(x, y, 3.5 * k, 0, Math.PI * 2); g.fill();
				g.fillStyle = "rgba(15,23,42,.88)"; g.fillRect(lx - 4 * k, ly - 11 * k, tw + 10 * k, 22 * k);
				g.fillStyle = "#f8fafc"; g.fillText(t, lx + 1 * k, ly);
			});
		}
		return c.toDataURL("image/png");
	}


	// ================================================================ 5.7: penampang padat, gaya render, sembunyi otomatis
	private patchMaterial(mat: THREE.MeshStandardMaterial, sysId: string, inner: boolean, u?: Seragam) {
		const kind = CAP_KIND[sysId] ?? 5;
		mat.defines = { ...(mat.defines ?? {}), MP_CAP: kind };
		if (inner) mat.defines.MP_INNER = 1;
		if (this.solidCaps) mat.defines.MP_SOLID = 1;
		if (this.rimLight) mat.defines.MP_RIM = 1;
		mat.customProgramCacheKey = () => `mp73-${kind}-${inner ? 1 : 0}-${this.solidCaps ? 1 : 0}-${this.rimLight ? 1 : 0}-${mat.opacity < 0.999 ? 1 : 0}-${mat.defines?.MP_GRAY ? 1 : 0}`;
		const uAO = this.aoStrength;
		if (u) {
			mat.defines.MP_CORAK = corakSistem(sysId); mat.defines.MP_MUTU = this.tingkat(); mat.customProgramCacheKey = () => `mp11-${kind}-${mat.defines?.MP_CORAK}-${mat.defines?.MP_MUTU}-${inner ? 1 : 0}-${mat.defines?.MP_SOLID ? 1 : 0}-${mat.defines?.MP_GRAY ? 1 : 0}-${mat.defines?.MP_BUANG ? 1 : 0}`;
			mat.onBeforeCompile = (sh) => { pasangBahan(sh, u, inner); this.penampang(sh, true); }; return;
		}
		mat.onBeforeCompile = (sh) => {
			// 7.3: material per jaringan (kekasaran, kilap basah), oklusi ambien per verteks, butir halus permukaan
			sh.uniforms.uAO = uAO;
			sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aMat;\nattribute float aAO;\nvarying vec2 vMat;\nvarying float vAO;\nvarying vec3 vMpW;").replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvMat = aMat; vAO = aAO; vMpW = transformed;");
			sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vMat;\nvarying float vAO;\nvarying vec3 vMpW;\nuniform float uAO;")
				.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n\troughnessFactor = vMat.x;")
				.replace("#include <aomap_fragment>", `#include <aomap_fragment>
	{ float mpAO = mix(1.0, vAO, uAO);
	  reflectedLight.indirectDiffuse *= mpAO; reflectedLight.indirectSpecular *= mpAO;
	  reflectedLight.directDiffuse *= mix(1.0, mpAO, 0.7); reflectedLight.directSpecular *= mpAO * (1.0 + vMat.y * 1.4); }`);
			if (inner) {
				sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aInner;\nvarying float vInner;").replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvInner = aInner;");
				sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vInner;");
			}
			this.penampang(sh, false);
		};
	}
	/** Penampang padat, mode abu-abu gaya CT, dan cahaya tepi. Pada paket v4 bagian belakang permukaan hanya dianggap penampang saat memang sedang dipotong. */
	private penampang(sh: { vertexShader: string; fragmentShader: string }, v4: boolean) {
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n#ifdef MP_GRAY\nattribute float aGray;\nvarying float vGray;\n#endif").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef MP_GRAY\n\tvGray = aGray;\n#endif");
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n#ifdef MP_GRAY\nvarying float vGray;\n#endif\n" + CAP_GLSL);
		if (!v4) sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n\tdiffuseColor.rgb *= 0.97 + 0.06 * mpNoise(vMpW * 320.0) * (0.4 + vMat.x * 0.6);");
		sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
	#ifdef MP_RIM
	if (gl_FrontFacing && ${v4 ? "false" : "true"}) { float rim = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); gl_FragColor.rgb += vec3(0.05, 0.075, 0.11) * pow(rim, 2.6); }
	#endif
	${v4 ? "#if NUM_CLIPPING_PLANES > 0\n\tbool mpIsCap = !gl_FrontFacing;\n\t#else\n\tbool mpIsCap = false;\n\t#endif" : "bool mpIsCap = !gl_FrontFacing;"}
	#if defined(MP_INNER) && NUM_CLIPPING_PLANES > 0
	mpIsCap = mpIsCap || vInner > 0.5;
	#endif
	if (mpIsCap) {
		vec3 pv = -vViewPosition; vec3 dir = normalize(pv); float tP = length(pv);
		#if NUM_CLIPPING_PLANES > 0
		vec4 pl = clippingPlanes[0]; float dn = dot(dir, pl.xyz);
		if (abs(dn) > 1e-5) { float t0 = -pl.w / dn; if (t0 > 0.0 && t0 < tP) tP = t0; }
		#endif
		mat3 vr = mat3(viewMatrix); vec3 pw = transpose(vr) * (dir * tP - viewMatrix[3].xyz);
		#if defined(MP_GRAY)
		gl_FragColor.rgb = mpLin(vec3(clamp(vGray + (mpNoise(pw * 1500.0) - 0.5) * 0.06, 0.0, 1.0)));
		#elif defined(MP_SOLID)
		gl_FragColor.rgb = mpCap(vColor.rgb, pw);
		#else
		gl_FragColor.rgb = vColor.rgb * 0.78 + vec3(0.10, 0.02, 0.03);
		#endif
	}
	#ifdef MP_GRAY
	else { float mpL = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor.rgb = vec3(mpL * 0.8); }
	#endif`);
	}
	private syncCapDefine(sm: SysMesh) {
		const want = this.solidCaps && sm.opacity >= 0.999;
		const d = sm.mat.defines ?? (sm.mat.defines = {});
		if (want) d.MP_SOLID = 1; else delete d.MP_SOLID;
		if (this.rimLight) d.MP_RIM = 1; else delete d.MP_RIM;
	}
	/** 5.7: nyalakan/matikan penampang padat & cahaya tepi. */
	setRender(o: { solid?: boolean; rim?: boolean }) {
		if (o.solid !== undefined) this.solidCaps = o.solid;
		if (o.rim !== undefined) this.rimLight = o.rim;
		for (const sm of this.sys.values()) { this.syncCapDefine(sm); sm.mat.needsUpdate = true; }
		this.dirty = true;
	}
	/** Falx & tentorium (membran garis tengah) menutupi otak pada potongan — disembunyikan selama memotong. */
	private autoHideForClip(on: boolean) {
		if (!on) { if (this.clipAutoHidden.length) { this.show(this.clipAutoHidden); this.clipAutoHidden = []; } return; }
		if (this.clipAutoHidden.length) return;
		const os = objects().filter((o) => /^(Falx cerebri|Falx cerebelli|Tentorium cerebelli|Diaphragma sellae)$/.test(o.base) && this.sys.has(o.sys) && !this.isHidden(o));
		if (os.length) { this.hide(os); this.clipAutoHidden = os; }
	}
	/** Kamera (posisi, sasaran, orientasi) untuk gizmo orientasi. */
	camQuat(): [number, number, number, number] { const q = this.camera.quaternion; return [q.x, q.y, q.z, q.w]; }
	/** 5.7: arah pandang terbaik untuk melihat permukaan potongan (kamera di sisi yang dibuang). */
	clipViewFor(axis: "x" | "y" | "z", flip: boolean): "depan" | "belakang" | "kiri" | "kanan" | "atas" | "bawah" {
		if (axis === "x") return flip ? "kanan" : "kiri";
		if (axis === "z") return flip ? "belakang" : "depan";
		return flip ? "bawah" : "atas";
	}
	// ================================================================ 5.7: label penampang
	/** Struktur yang terpotong bidang aktif: titik tengah garis potong & panjang keliling (untuk label berurutan). */
	sectionHits(max = 14): { o: AObj; c: [number, number, number]; len: number }[] {
		if (this.clip.axis === "none") return [];
		const n = this.plane.normal, w = this.plane.constant;
		const out: { o: AObj; c: [number, number, number]; len: number }[] = [];
		for (const [id, sm] of this.sys) {
			if (!this.visible.has(id) || sm.opacity < 0.55) continue;
			const P = (sm.geo.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
			sm.objs.forEach((o, k) => {
				if (sm.hidden.has(k) || o.defHidden) return;
				const cc = this.cOf(o); const dc = n.x * cc[0] + n.y * cc[1] + n.z * cc[2] + w;
				if (Math.abs(dc) > o.r * 1.05) return;
				let L = 0, sx = 0, sy = 0, sz = 0;
				const I = sm.idxAll;
				for (let t = o.t0 * 3; t < (o.t0 + o.tn) * 3; t += 3) {
					const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
					const da = n.x * P[a] + n.y * P[a + 1] + n.z * P[a + 2] + w, db = n.x * P[b] + n.y * P[b + 1] + n.z * P[b + 2] + w, dcc = n.x * P[c] + n.y * P[c + 1] + n.z * P[c + 2] + w;
					const pos = (da > 0 ? 1 : 0) + (db > 0 ? 1 : 0) + (dcc > 0 ? 1 : 0);
					if (pos === 0 || pos === 3) continue;
					const pts: number[] = [];
					const edge = (i: number, j: number, di: number, dj: number) => { if ((di > 0) === (dj > 0)) return; const tt = di / (di - dj); pts.push(P[i] + (P[j] - P[i]) * tt, P[i + 1] + (P[j + 1] - P[i + 1]) * tt, P[i + 2] + (P[j + 2] - P[i + 2]) * tt); };
					edge(a, b, da, db); edge(b, c, db, dcc); edge(c, a, dcc, da);
					if (pts.length < 6) continue;
					const l = Math.hypot(pts[3] - pts[0], pts[4] - pts[1], pts[5] - pts[2]);
					L += l; sx += (pts[0] + pts[3]) * 0.5 * l; sy += (pts[1] + pts[4]) * 0.5 * l; sz += (pts[2] + pts[5]) * 0.5 * l;
				}
				if (L > 0.004) out.push({ o, c: [sx / L, sy / L, sz / L], len: L });
			});
		}
		out.sort((a, b) => b.len - a.len);
		// satu label per nama dasar + sisi
		const seen = new Set<string>(); const res: typeof out = [];
		for (const h of out) { const k = h.o.base + h.o.side; if (seen.has(k)) continue; seen.add(k); res.push(h); if (res.length >= max) break; }
		return res;
	}
	// ================================================================ 5.7: diseksi lapis demi lapis (kedalaman dari kulit)
	private depthCache: Float32Array | null = null;
	/** Kedalaman tiap objek (meter) dari permukaan kulit — dihitung sekali (grid ruang 2 cm). */
	objectDepths(): Float32Array {
		if (this.depthCache) return this.depthCache;
		const job = this.depthPrep();
		for (const id of job.left) this.depthSys(job, id);
		this.depthCache = job.dep; return job.dep;
	}
	/** Siapkan grid titik kulit (2 cm) untuk pencarian jarak terdekat. */
	private depthPrep(): { dep: Float32Array; near: (x: number, y: number, z: number) => number; left: string[] } {
		const O = objects(); const dep = new Float32Array(O.length);
		const s9 = systems().find((x) => x.id === "9");
		if (!s9) return { dep, near: () => 0.1, left: [] };
		const g9 = sysGeo("9"); const pal = palette();
		const H = 0.02; const grid = new Map<number, number[]>();
		const key = (x: number, y: number, z: number) => ((Math.floor(x / H) + 512) * 1024 + (Math.floor(y / H) + 512)) * 1024 + (Math.floor(z / H) + 512);
		for (let v = 0; v < s9.nv; v += 2) {
			const m = pal[g9.pal[v]]?.m ?? ""; if (m === "Skin-in" || m === "Black" || m === "Nail") continue;
			const x = g9.pos[v * 3], y = g9.pos[v * 3 + 1], z = g9.pos[v * 3 + 2]; const k = key(x, y, z);
			let a = grid.get(k); if (!a) { a = []; grid.set(k, a); } a.push(x, y, z);
		}
		const near = (x: number, y: number, z: number) => {
			let best = Infinity;
			for (let r = 0; r <= 4 && (best === Infinity || best > (r - 1) * H); r++) {
				const cx = Math.floor(x / H), cy = Math.floor(y / H), cz = Math.floor(z / H);
				for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
					if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue;
					const a = grid.get(((cx + i + 512) * 1024 + (cy + j + 512)) * 1024 + (cz + k + 512)); if (!a) continue;
					for (let q = 0; q < a.length; q += 3) { const d = (a[q] - x) ** 2 + (a[q + 1] - y) ** 2 + (a[q + 2] - z) ** 2; if (d < best) best = d; }
				}
			}
			return best === Infinity ? 0.1 : Math.sqrt(best);
		};
		return { dep, near, left: systems().filter((x) => x.id !== "9").map((x) => x.id) };
	}
	/** Kedalaman objek satu sistem (persentil-30 jarak 16 titik sampel ke kulit). Sistem yang belum tampil tidak disimpan di memori. */
	private depthSys(job: { dep: Float32Array; near: (x: number, y: number, z: number) => number }, id: string) {
		const sy = systems().find((x) => x.id === id); if (!sy) return;
		let pos: Float32Array; try { pos = sysPositions(id); } catch { return; }
		for (const o of sy.objs) {
			const step = Math.max(1, Math.floor(o.vn / 16)); const ds: number[] = [];
			for (let v = o.v0; v < o.v0 + o.vn; v += step) ds.push(job.near(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]));
			ds.sort((a, b) => a - b); job.dep[o.i] = ds[Math.floor(ds.length * 0.3)] ?? 0;
		}
	}
	private peeled: AObj[] = [];
	/** Sembunyikan struktur lebih dangkal dari `d` meter (kulit ikut tersembunyi bila d > 0). Bisa dibatasi pada wilayah (kotak). */
	peelTo(d: number, box?: { min: [number, number, number]; max: [number, number, number] } | null) {
		if (this.peeled.length) { this.show(this.peeled); this.peeled = []; }
		if (d <= 0) { this.dirty = true; return; }
		const dep = this.objectDepths(); const O = objects(); const hide: AObj[] = [];
		const inBox = (o: AObj) => !box || (o.c[0] > box.min[0] && o.c[0] < box.max[0] && o.c[1] > box.min[1] && o.c[1] < box.max[1] && o.c[2] > box.min[2] && o.c[2] < box.max[2]);
		for (const o of O) {
			if (!this.visible.has(o.sys) || o.defHidden || this.isHidden(o) || !inBox(o)) continue;
			if (o.sys === "9" ? true : dep[o.i] < d) hide.push(o);
		}
		this.hide(hide); this.peeled = hide; this.dirty = true;
	}
	resetPeel() { if (this.peeled.length) { this.show(this.peeled); this.peeled = []; } }
	// ================================================================ 5.7: sorot saat kursor diam (desktop)
	private hoverT = 0;
	private hoverCb: ((o: AObj | null, x: number, y: number) => void) | null = null;
	private hoverBound = false;
	/** Panggil `cb` dengan struktur di bawah kursor setelah kursor diam ±260 ms (desktop; tidak saat menyeret).
	 *  Aman dipanggil berulang (pendengar dipasang sekali; callback diganti). `null` = matikan. */
	enableHover(cb: ((o: AObj | null, x: number, y: number) => void) | null) {
		this.hoverCb = cb; window.clearTimeout(this.hoverT);
		if (this.hoverBound) return; this.hoverBound = true;
		let lx = 0, ly = 0, dragging = false;
		const fire = (o: AObj | null, x: number, y: number) => { try { this.hoverCb?.(o, x, y); } catch { /* */ } };
		this.canvas.addEventListener("pointerdown", () => { dragging = true; window.clearTimeout(this.hoverT); fire(null, 0, 0); });
		this.canvas.addEventListener("pointerup", () => { dragging = false; });
		this.canvas.addEventListener("pointerleave", () => { window.clearTimeout(this.hoverT); fire(null, 0, 0); });
		this.canvas.addEventListener("wheel", () => { window.clearTimeout(this.hoverT); fire(null, 0, 0); }, { passive: true });
		this.canvas.addEventListener("pointermove", (e) => {
			if (!this.hoverCb || dragging || e.pointerType === "touch") return;
			lx = e.clientX; ly = e.clientY; window.clearTimeout(this.hoverT); fire(null, 0, 0);
			this.hoverT = window.setTimeout(() => { if (!dragging && this.canvas.isConnected && this.hoverCb) fire(this.pickAt(lx, ly), lx, ly); }, 260);
		});
	}
	/** 5.7: koordinat dunia (meter) bidang potong aktif pada sumbunya. */
	clipCoord(): number { const a = this.clip.axis; if (a === "none") return 0; const k = { x: 0, y: 1, z: 2 }[a]; return this.bbox.min.getComponent(k) + (this.bbox.max.getComponent(k) - this.bbox.min.getComponent(k)) * this.clip.t; }
	/** 5.7: nilai t (0–1) untuk koordinat dunia pada sumbu tertentu. */
	clipTFor(axis: "x" | "y" | "z", w: number): number { const k = { x: 0, y: 1, z: 2 }[axis]; const a = this.bbox.min.getComponent(k), b = this.bbox.max.getComponent(k); return Math.min(1, Math.max(0, (w - a) / (b - a || 1))); }


	// ================================================================ 5.8: fondasi fitur 5.8
	/** Label gaya atlas: teks di kolom kiri/kanan dengan garis penunjuk (opsional bernomor). */
	atlasLabels = false;
	atlasNumbered = false;
	/** Daftar label atlas terakhir (untuk legenda & ekspor pelat). */
	atlasLast: ALabel[] = [];
	/** Tata letak label atlas: kolom kiri & kanan, jarak minimal antar-label. */
	static atlasLayout(items: ALabel[], w: number, h: number, gap = 22, margin = 18, numbered = false): { l: ALabel; lx: number; ly: number; side: "l" | "r" }[] {
		const out: { l: ALabel; lx: number; ly: number; side: "l" | "r" }[] = [];
		const cx = w / 2;
		for (const side of ["l", "r"] as const) {
			const grp = items.filter((it) => (side === "l" ? it.x < cx : it.x >= cx)).sort((a, b) => a.y - b.y);
			const ys: number[] = []; let prev = margin - gap;
			for (const it of grp) { const y = Math.max(it.y, prev + gap); ys.push(y); prev = y; }
			// geser ke atas bila melewati bawah
			let over = (ys.length ? ys[ys.length - 1] : 0) - (h - margin);
			for (let i = ys.length - 1; i >= 0 && over > 0; i--) { const lim = i === 0 ? margin : ys[i - 1] + gap; const mv = Math.min(over, ys[i] - lim); ys[i] -= mv; over -= mv; if (i > 0 && ys[i] - ys[i - 1] < gap) { ys[i - 1] = ys[i] - gap; } }
			// lebar teks perkiraan (≈7,2 px/huruf, maks. 32% lebar) agar label tidak terpotong tepi panggung / bilah alat kiri
			const tw = Math.min(w * 0.32, Math.max(24, ...grp.map((g) => (numbered ? 2 : (g.text ?? "").length) * 7.2 + 10)));
			const colX = side === "l" ? Math.max(margin + 46 + tw, Math.min(w * 0.2, Math.min(...grp.map((g) => g.x)) - 46)) : Math.min(w - margin - tw, Math.max(w * 0.8, Math.max(...grp.map((g) => g.x)) + 46));
			grp.forEach((it, i) => out.push({ l: it, lx: colX, ly: Math.max(margin, Math.min(h - margin, ys[i])), side }));
		}
		return out;
	}
	private drawAtlas(L: HTMLElement, rect: DOMRect, items: { o: AObj; sel: boolean }[]) {
		const v = new THREE.Vector3(); const list: ALabel[] = [];
		for (const pin of this.pins) { if (!pin.text || pin.note) continue; v.set(...pin.c).project(this.camera); if (v.z > 1 || v.z < -1) continue; const text = tanpaEmoji(pin.text); if (text) list.push({ x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, text, color: pin.color }); }
		const seen = new Set<string>();
		const add = (o: AObj) => { if (seen.has(o.base + o.side) || this.isHidden(o) || !this.visible.has(o.sys)) return; seen.add(o.base + o.side); v.set(...this.cOf(o)).project(this.camera); if (v.z > 1 || v.z < -1) return; list.push({ x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, text: this.labelText(o) }); };
		for (const it of items) add(it.o);
		if (!this.groupLabel) [...this.marked].slice(0, 24).forEach((i) => { const o = objects()[i]; if (o) add(o); });
		list.forEach((l, i) => (l.n = i + 1));
		this.atlasLast = list;
		if (!list.length) return;
		const lay = Atlas3D.atlasLayout(list, rect.width, rect.height, 22, 18, this.atlasNumbered);
		const NS = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "mp-a3-alines"); svg.setAttribute("width", String(rect.width)); svg.setAttribute("height", String(rect.height));
		for (const a of lay) {
			const ln = document.createElementNS(NS, "polyline");
			const ex = a.side === "l" ? a.lx + 6 : a.lx - 6;
			ln.setAttribute("points", `${a.l.x},${a.l.y} ${(ex + a.l.x) / 2 + (a.side === "l" ? -8 : 8)},${a.ly} ${ex},${a.ly}`);
			ln.setAttribute("fill", "none"); ln.setAttribute("stroke", a.l.color ?? "var(--mp-alab-line, #e2e8f0)"); ln.setAttribute("stroke-width", "1.4");
			svg.appendChild(ln);
			const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", String(a.l.x)); c.setAttribute("cy", String(a.l.y)); c.setAttribute("r", "3"); c.setAttribute("fill", a.l.color ?? "#fbbf24"); svg.appendChild(c);
		}
		L.appendChild(svg);
		for (const a of lay) {
			const d = L.createDiv({ cls: "mp-a3-alab is-" + a.side });
			d.style.left = a.lx + "px"; d.style.top = a.ly + "px";
			if (this.atlasNumbered) d.createSpan({ cls: "mp-a3-anum", text: String(a.l.n) });
			else d.createSpan({ cls: "mp-a3-atext", text: a.l.text });
		}
	}
	/** Ekspor pelat bergaya atlas (latar terang/gelap, judul, label berpenunjuk atau bernomor + legenda). */
	plate(opts: { title?: string; light?: boolean; numbered?: boolean; scale?: number; boxes?: { x: number; y: number; w: number; h: number; t: string }[] } = {}): string {
		if (!this.renderer) return "";
		const r = this.renderer; const was = this.atlasLabels; this.atlasLabels = true; this.atlasNumbered = !!opts.numbered;
		const bgc = opts.light ? "#ffffff" : "#0b1220", fg = opts.light ? "#0f172a" : "#f1f5f9", line = opts.light ? "#334155" : "#cbd5e1";
		const prevCol = new THREE.Color(); r.getClearColor(prevCol); const prevA = r.getClearAlpha();
		this.selaraskanBuang(); r.setClearColor(new THREE.Color(bgc), 1); r.render(this.scene, this.camera);
		const cw = this.canvas.width, ch = this.canvas.height; const rect = this.canvas.getBoundingClientRect(); const k = cw / Math.max(1, rect.width);
		const legendW = opts.numbered ? Math.round(260 * k) : 0; const top = opts.title ? Math.round(46 * k) : 0;
		const c = document.createElement("canvas"); c.width = cw + legendW; c.height = ch + top;
		const g = c.getContext("2d")!; g.fillStyle = bgc; g.fillRect(0, 0, c.width, c.height);
		g.drawImage(this.canvas, 0, top);
		r.setClearColor(prevCol, prevA); this.dirty = true;
		// kumpulkan label
		this.drawLabels(); const list = this.atlasLast; this.atlasLabels = was;
		const lay = Atlas3D.atlasLayout(list, rect.width, rect.height, 22, 18, !!opts.numbered);
		g.font = `${Math.round(13 * k)}px Inter, system-ui, sans-serif`; g.textBaseline = "middle";
		for (const a of lay) {
			const x0 = a.l.x * k, y0 = a.l.y * k + top, lx = a.lx * k, ly = a.ly * k + top;
			g.strokeStyle = a.l.color ?? line; g.lineWidth = 1.3 * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(lx + (a.side === "l" ? 6 : -6) * k, ly); g.stroke();
			g.fillStyle = a.l.color ?? "#f59e0b"; g.beginPath(); g.arc(x0, y0, 3 * k, 0, Math.PI * 2); g.fill();
			const t = opts.numbered ? String(a.l.n) : a.l.text; g.fillStyle = fg;
			g.textAlign = a.side === "l" ? "right" : "left"; g.fillText(t, lx, ly);
			// 5.13: kotak label (pecahan ukuran gambar) untuk image occlusion otomatis
			if (opts.boxes && a.l.text) { const tw = g.measureText(t).width; const pad = 4 * k; const x0b = (a.side === "l" ? lx - tw : lx) - pad; opts.boxes.push({ x: x0b / c.width, y: (ly - 10 * k) / c.height, w: (tw + pad * 2) / c.width, h: (20 * k) / c.height, t: a.l.text }); }
		}
		g.textAlign = "left";
		if (opts.title) { g.fillStyle = fg; g.font = `600 ${Math.round(20 * k)}px Inter, system-ui, sans-serif`; g.fillText(opts.title, 18 * k, top / 2); }
		if (opts.numbered && list.length) {
			const x = cw + 14 * k; let y = top + 24 * k; g.font = `600 ${Math.round(13 * k)}px Inter, system-ui, sans-serif`; g.fillStyle = fg; g.fillText("Keterangan", x, y); y += 22 * k;
			g.font = `${Math.round(12 * k)}px Inter, system-ui, sans-serif`;
			for (const l of list) { if (y > c.height - 12 * k) break; g.fillStyle = l.color ?? "#f59e0b"; g.fillText(String(l.n), x, y); g.fillStyle = fg; const t = l.text.length > 34 ? l.text.slice(0, 33) + "…" : l.text; g.fillText(t, x + 24 * k, y); y += 19 * k; }
		}
		g.fillStyle = opts.light ? "#64748b" : "#94a3b8"; g.font = `${Math.round(10 * k)}px Inter, system-ui, sans-serif`;
		g.fillText("MedPro · model: Z-Anatomy/BodyParts3D (CC BY-SA 4.0)", 14 * k, c.height - 10 * k);
		return c.toDataURL("image/png");
	}

	/** Titik dunia → koordinat layar (piksel relatif kanvas) + apakah di depan kamera. */
	toScreen(p: [number, number, number]): { x: number; y: number; ok: boolean } {
		const rect = this.canvas.getBoundingClientRect(); const v = new THREE.Vector3(...p).project(this.camera);
		return { x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, ok: v.z <= 1 && v.z >= -1 };
	}

	// ---------- kualitas adaptif ----------
	/** "auto" = turunkan resolusi saat gerak tersendat, kembali tajam saat diam. */
	quality: Mutu = "auto";
	private lastDraw = 0; private slowN = 0; private lowRes = false; private idleT = 0;
	private baseRatio(): number { const dpr = window.devicePixelRatio || 1, m = !!this.opts.mobile; return Math.min(dpr, { hemat: 1, rendah: 1.1, seimbang: m ? 1.5 : 1.6, auto: (m ? 1.5 : 2) * this.batas, tinggi: 2, ultra: 3 }[this.quality]); }
	/** Rincian corak: 0 tanpa corak, 1 warna saja, 2 dengan relief halus. */
	private tingkat(): number { return this.ditolak ? 0 : { hemat: 0, rendah: 1, seimbang: 2, auto: this.lemah ? 1 : 2, tinggi: 2, ultra: 2 }[this.quality]; }
	setQuality(q: Mutu) {
		this.quality = q; this.lowRes = false; this.slowN = 0; this.renderer?.setPixelRatio(this.baseRatio()); this.pasangTingkat(); this.gambarGaris(); this.dirty = true;
	}
	private pasangTingkat() { const t = this.tingkat(); for (const sm of this.sys.values()) if (sm.u && sm.mat.defines?.MP_MUTU !== t) { sm.mat.defines!.MP_MUTU = t; sm.mat.needsUpdate = true; this.perluShader = true; } }
	/** Mode otomatis menurunkan rincian corak untuk seterusnya bila perangkat berulang kali tersendat. */
	private lemah = false; private kaliLambat = 0;
	/** Kecepatan gambar terakhir (bingkai per detik saat bergerak); 0 bila belum bergerak. */
	fps = 0;
	/** Bingkai sebelumnya juga digambar, jadi selisih waktunya benar-benar lama satu bingkai. */
	private barusan = false;
	/** Pengali resolusi untuk perangkat yang satu bingkai diamnya saja lama (mis. tanpa kartu grafis). Hanya turun. */
	private batas = 1; private ukur = false;
	private adaptFrame() {
		const r = this.renderer; if (!r) return;
		const now = performance.now(), dt = now - this.lastDraw, sambung = this.barusan && dt < 4000; this.lastDraw = now;
		if (sambung) this.fps = this.fps ? this.fps * 0.9 + (1000 / Math.max(1, dt)) * 0.1 : 1000 / Math.max(1, dt);
		if (this.quality !== "auto") return;
		if (sambung) { if (dt > 42) this.slowN += dt > 200 ? 3 : 1; else if (this.slowN > 0) this.slowN--; } else if (!this.lowRes) this.ukurDiam();
		if (!this.lowRes && this.slowN >= 6) { this.lowRes = true; r.setPixelRatio(Math.max(0.6, this.baseRatio() * 0.55)); if (!this.lemah && ++this.kaliLambat >= 3) { this.lemah = true; this.pasangTingkat(); } }
		if (this.lowRes) {
			window.clearTimeout(this.idleT);
			this.idleT = window.setTimeout(() => { this.lowRes = false; this.slowN = 0; r.setPixelRatio(this.baseRatio()); this.dirty = true; }, 380);
		}
	}
	/** Ukur lama kartu grafis menyelesaikan satu bingkai diam tanpa menahan aplikasi. Lebih dari 0,7 detik: resolusi dasar diturunkan. */
	private ukurDiam() {
		const g = this.renderer?.getContext() as WebGL2RenderingContext | undefined; if (!g?.fenceSync || this.ukur || this.batas <= .5) return; this.ukur = true;
		window.setTimeout(() => { if (this.hilang || g.isContextLost()) { this.ukur = false; return; } const t0 = performance.now(), q = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); const lihat = () => { if (!q || g.isContextLost()) { this.ukur = false; return; } const st = g.clientWaitSync(q, 0, 0), t = performance.now() - t0; if (st === g.TIMEOUT_EXPIRED && t < 8000) { window.setTimeout(lihat, 40); return; } g.deleteSync(q); this.ukur = false; if (t > 700 && this.quality === "auto") { this.batas = Math.max(.5, this.batas * (t > 1800 ? .55 : .72)); this.lemah = true; this.pasangTingkat(); if (!this.lowRes) this.renderer?.setPixelRatio(this.baseRatio()); this.dirty = true; } }; lihat(); });
	}

	// ---------- pose (deformasi lentur: lesi saraf, proporsi anak) ----------
	private poseFn: ((sysId: string, out: Float32Array, nout: Float32Array, rest: Float32Array, nrest: Float32Array, ov: Uint16Array, objs: AObj[]) => void) | null = null;
	private poseRest = new Map<string, { p: Float32Array; n: Float32Array }>();
	get posed() { return !!this.poseFn; }
	/** Ubah bentuk verteks semua sistem (posisi & normal) dari posisi diam; `null` = kembalikan. */
	setPose(fn: Atlas3D["poseFn"]) {
		for (const [id, rest] of this.poseRest) {
			const sm = this.sys.get(id); if (!sm) continue;
			const pa = sm.geo.getAttribute("position") as THREE.BufferAttribute, na = sm.geo.getAttribute("normal") as THREE.BufferAttribute;
			(pa.array as Float32Array).set(rest.p); (na.array as Float32Array).set(rest.n); pa.needsUpdate = true; na.needsUpdate = true; sm.geo.computeBoundingSphere();
		}
		this.poseRest.clear(); this.poseFn = fn;
		if (fn) { if (this.explodeK) this.restoreExplode(); for (const sm of this.sys.values()) this.applyPose(sm); }
		this.dirty = true;
	}
	/** Terapkan ulang pose (animasi) tanpa menyalin ulang posisi diam. */
	refreshPose(fn?: Atlas3D["poseFn"]) {
		if (fn) this.poseFn = fn;
		if (!this.poseFn) return;
		for (const [id, rest] of this.poseRest) {
			const sm = this.sys.get(id); if (!sm) continue;
			const pa = sm.geo.getAttribute("position") as THREE.BufferAttribute, na = sm.geo.getAttribute("normal") as THREE.BufferAttribute;
			try { this.poseFn(id, pa.array as Float32Array, na.array as Float32Array, rest.p, rest.n, sm.ov, sm.objs); } catch (e) { console.warn("pose", e); }
			pa.needsUpdate = true; na.needsUpdate = true;
		}
		this.dirty = true;
	}
	private normalF(sm: SysMesh) { const na = sm.geo.getAttribute("normal") as THREE.BufferAttribute; if (!(na.array instanceof Int8Array)) return; const a = na.array, n = sm.pos.length / 3, f = new Float32Array(n * 3); for (let v = 0; v < n; v++) { f[v * 3] = a[v * 4] / 127; f[v * 3 + 1] = a[v * 4 + 1] / 127; f[v * 3 + 2] = a[v * 4 + 2] / 127; } sm.geo.setAttribute("normal", new THREE.BufferAttribute(f, 3)); }
	private applyPose(sm: SysMesh) {
		if (!this.poseFn) return; this.normalF(sm);
		const pa = sm.geo.getAttribute("position") as THREE.BufferAttribute, na = sm.geo.getAttribute("normal") as THREE.BufferAttribute;
		const P = pa.array as Float32Array, N = na.array as Float32Array;
		const rest = { p: P.slice(), n: N.slice() }; this.poseRest.set(sm.id, rest);
		try { this.poseFn(sm.id, P, N, rest.p, rest.n, sm.ov, sm.objs); } catch (e) { console.warn("pose", e); P.set(rest.p); N.set(rest.n); }
		pa.needsUpdate = true; na.needsUpdate = true; sm.geo.computeBoundingSphere();
	}

	// ---------- penampang gaya CT/MRI (abu-abu per jaringan) ----------
	grayOn = false;
	/** Nyalakan penampang abu-abu: `fn(o)` → kecerahan 0–1 per objek; `null` = warna anatomi. */
	setGray(fn: ((o: AObj) => number) | null) {
		this.grayOn = !!fn;
		for (const sm of this.sys.values()) {
			const d = sm.mat.defines ?? (sm.mat.defines = {});
			if (fn) {
				const a = new Float32Array(sm.objs.length ? sm.pos.length / 3 : 0);
				sm.objs.forEach((o) => { const gv = fn(o); a.fill(gv, o.v0, o.v0 + o.vn); });
				sm.geo.setAttribute("aGray", new THREE.BufferAttribute(a, 1)); d.MP_GRAY = 1;
			} else { delete d.MP_GRAY; }
			sm.mat.needsUpdate = true;
		}
		this.dirty = true;
	}

	// ---------- riwayat tampilan (urungkan/ulangi) ----------
	/** Keadaan sembunyi + lapisan terlihat (indeks global). */
	visState(): { hid: number[]; vis: string[] } {
		const hid: number[] = []; for (const sm of this.sys.values()) for (const k of sm.hidden) hid.push(sm.objs[k].i);
		return { hid, vis: [...this.visible] };
	}
	setVisState(st: { hid: number[]; vis: string[] }) {
		const H = new Set(st.hid);
		for (const [id, sm] of this.sys) {
			const want = new Set<number>(); sm.objs.forEach((o, k) => { if (H.has(o.i)) want.add(k); });
			if (want.size !== sm.hidden.size || [...want].some((k) => !sm.hidden.has(k))) { sm.hidden = want; this.rebuildIndex(sm); }
			this.setVisible(id, st.vis.includes(id));
		}
		for (const id of st.vis) if (!this.sys.has(id)) this.setVisible(id, true);
		this.dirty = true;
	}

	// ---------- warna kulit & sorot ramah buta warna ----------
	private skinBase: Float32Array | null = null;
	/** Pengali warna kulit (linear) — `null` = warna asli model. */
	private skinMul: [number, number, number] | null = null;
	setSkinTone(mul: [number, number, number] | null) {
		this.skinMul = mul;
		const sm = this.sys.get("9"); if (!sm) { this.pendingTone = mul; return; }
		this.pendingTone = null;
		if (!this.skinBase) this.skinBase = sm.base.slice();
		sm.base.set(this.skinBase);
		if (mul) {
			const g = sysGeo("9"), pal = palette();
			for (let v = 0; v < sm.base.length / 3; v++) { const m = pal[g.pal[v]]?.m ?? ""; if (/Black|Nail|Hair|Eye|Lip/i.test(m)) continue; for (let k = 0; k < 3; k++) sm.base[v * 3 + k] = Math.min(1, sm.base[v * 3 + k] * mul[k]); }
		}
		this.recolor();
	}
	private pendingTone: [number, number, number] | null = null;
	/** Warna sorot (pilihan) & tanda. */
	/** Palet Okabe dan Ito: benar dan salah tidak lagi dibedakan oleh hijau dan merah. */
	setRamahWarna(on: boolean) { const L = on ? [0x000000, 0x56b4e9, 0xe69f00, 0xd55e00, 0x0072b2, 0x9aa3af, 0xd55e00, 0xe69f00, 0xf0e442, 0x56b4e9, 0x0072b2, 0x8d96a3] : WARNA0; if (this.seragam.uWarna.value[4].getHex() === L[4]) return; this.seragam.uWarna.value.forEach((c, i) => c.setHex(L[i])); this.gambarGaris(); this.dirty = true; }
	/** Struktur terpilih memakai warna aslinya dengan tepi terang (0,1), atau warna sorot penuh saat latihan (0,8). */
	setRona(x: number) { if (this.seragam.uRona.value === x) return; this.seragam.uRona.value = x; this.dirty = true; }
	/** Kamera langsung berpindah tanpa melayang. */
	tenang = false;
	setHighlight(sel: number, mark: number) { SEL.setHex(sel); MARK.setHex(mark); this.recolor(); }

	// ---------- cache kedalaman (diseksi tanpa jeda) ----------
	static depthKey(): string { try { const h = head(); return `mp58-depth-${h.profile ?? "lite"}-${h.gen ?? 1}-${h.systems.reduce((a, s) => a + s.nt, 0)}-${objects().length}`; } catch { return ""; } }
	/** Hitung kedalaman di waktu luang (dipanggil setelah model tampil). */
	warmDepths() {
		if (this.depthCache || this.warming) return;
		const key = Atlas3D.depthKey();
		try { const raw = key ? window.localStorage.getItem(key) : null; if (raw) { const b = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)); const f = new Float32Array(b.buffer); if (f.length === objects().length) { this.depthCache = f; return; } } } catch { /* */ }
		const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
		const later = (f: () => void) => (ric ? ric(f, { timeout: 3000 }) : window.setTimeout(f, 120));
		this.warming = true;
		const src0 = head();
		let job: ReturnType<Atlas3D["depthPrep"]> | null = null; let ids: string[] = [];
		const finish = () => {
			this.warming = false; if (!job || this.depthCache || this.dead || head() !== src0) return;
			this.depthCache = job.dep;
			try { if (key) { const b = new Uint8Array(job.dep.buffer.slice(0)); let s2 = ""; for (let i = 0; i < b.length; i += 8192) s2 += String.fromCharCode(...b.subarray(i, i + 8192)); window.localStorage.setItem(key, btoa(s2)); } } catch { /* kuota penuh: cukup di memori */ }
		};
		// satu sistem per waktu luang; inflasi zlib-nya di worker → utas utama tidak tersendat
		const step = () => {
			if (this.dead || this.depthCache || head() !== src0) { this.warming = false; return; }
			try { if (!job) { job = this.depthPrep(); ids = [...job.left]; } } catch { this.warming = false; return; }
			const id = ids.shift(); if (!id) { finish(); return; }
			void prefetchGeo([id]).then(() => { if (this.dead || this.depthCache || head() !== src0) { this.warming = false; return; } try { this.depthSys(job!, id); } catch { /* */ } later(step); });
		};
		later(step);
	}
	private warming = false;
	private dead = false;

	dispose() {
		this.dead = true;
		this.aoJob?.job.cancel(); this.aoJob = null; this.aoQueue = [];
		this.envTex?.dispose(); this.envTex = null;
		this.restoreExplode();
		window.cancelAnimationFrame(this.raf); this.raf = 0;
		this.ro?.disconnect();
		if (this.renderer) lepasLUT(this.renderer, this.scene);
		for (const sm of this.sys.values()) { sm.geo.dispose(); sm.mat.dispose(); } for (const h of this.hantu.values()) { h.m.dispose(); h.dm.dispose(); } this.hantu.clear();
		this.sys.clear();
		this.pickMat.dispose(); this.pickMatInner.dispose(); this.pickTarget.dispose();
		this.controls?.dispose();
		this.renderer?.dispose();
		this.renderer?.forceContextLoss?.();
		this.canvas.remove();
	}
}
