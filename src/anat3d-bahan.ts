/**
 * MedPro 11.0 — bahan jaringan Anatomy Lab.
 *
 * Paket model v4 membawa normal, bayangan celah, kadar tendo, dan arah serat yang dihitung dari mesh penuh. Berkas ini memakainya:
 *  - otot bergurat mengikuti serat dari origo ke insersio, dan berubah menjadi tendo secara bertahap;
 *  - tulang, organ, kulit, dan pembuluh punya corak permukaan masing-masing;
 *  - struktur terpilih diberi warna tanpa menghapus coraknya, dan struktur lain bisa dipudarkan;
 *  - satu sisi tubuh bisa dibuka supaya kulit dan otot terlihat berdampingan.
 * Corak dan warna adalah ilustrasi edukatif, bukan pengukuran.
 */
import * as THREE from "three";
import { ROUGH, T } from "./anat3d-look";

/** Kode pada atribut aSel. 0 = biasa. 5 sampai 10 dipakai peta penguasaan. */
export const SOROT = { biasa: 0, pilih: 1, tanda: 2, salah: 3, benar: 4, baru: 5, lemah: 6, belajar: 7, ulang: 8, kuasa: 9, mahir: 10, redup: 11 } as const;
export const WARNA0 = [0x000000, 0x18a8ff, 0xffb21a, 0xf0384a, 0x1fbf6b, 0x9aa3af, 0xe5484d, 0xf28c28, 0xe9c22e, 0x2fa968, 0x8b5cf6, 0x8d96a3];
export interface Seragam {
	uAO: { value: number }; uSendiri: { value: number }; uPudar: { value: number }; uSisi: { value: number }; uDerau: { value: THREE.Data3DTexture | null };
	/** 0 = struktur pudar digambar berpola, 1 = yang pudar dilewati, 2 = hanya yang pudar, sebagai kaca tipis */ uLapis: { value: number };
	uWarna: { value: THREE.Color[] }; uTendo: { value: THREE.Color }; uKulit: { value: THREE.Color }; uKuat: { value: number }; uKilau: { value: number }; /** seberapa pekat warna sorot menutupi warna asli struktur terpilih */ uRona: { value: number };
}
export const seragamBaru = (): Omit<Seragam, "uSisi" | "uLapis"> => ({ uRona: { value: 0.1 }, uAO: { value: 1 }, uSendiri: { value: 0 }, uPudar: { value: 0 }, uDerau: { value: null }, uWarna: { value: WARNA0.map((h) => new THREE.Color(h)) }, uTendo: { value: new THREE.Color().setRGB(0.885, 0.845, 0.745, THREE.SRGBColorSpace) }, uKulit: { value: new THREE.Color().setRGB(0.815, 0.615, 0.49, THREE.SRGBColorSpace) }, uKuat: { value: 1 }, uKilau: { value: 1 } });

/** Derau 3D kecil yang diulang. Tingkat halusnya dipilih kartu grafis, jadi corak tidak berkelip saat model dijauhkan. */
export function derau3D(n = 32): THREE.Data3DTexture {
	const d = new Uint8Array(n * n * n); let s = 2463534242; for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = s >>> 24; }
	const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const KASAR = Array.from({ length: Object.keys(ROUGH).length }, (_, i) => ROUGH[i] ?? [0.6, 0.1]);
/** Corak menurut sistem: 1 dan 3 tulang dan sendi, 4 otot, 9 kulit, sisanya organ. */
const CORAK: Record<string, number> = { "1": 1, "3": 1, "4": 4, "9": 9 };

const DEPAN = `
varying vec4 vLab; varying vec3 vFib; varying vec3 vMpW; varying float vSel;
uniform float uAO; uniform float uSendiri; uniform float uPudar; uniform float uSisi; uniform float uLapis; uniform float uRona; uniform float uKuat; uniform float uKilau; uniform highp sampler3D uDerau; uniform vec3 uWarna[12]; uniform vec3 uTendo; uniform vec3 uKulit;
float mpR; float mpW; float mpH;
float dr(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return texture(uDerau, (i + f + 0.5) / 32.0).r; }
float mpBayer(vec2 p) { ivec2 q = ivec2(mod(p, 4.0)); const float M[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0); return (M[q.x + q.y * 4] + 0.5) / 16.0; }
const vec2 MPK[${KASAR.length}] = vec2[${KASAR.length}](${KASAR.map((r) => `vec2(${r[0].toFixed(2)}, ${r[1].toFixed(2)})`).join(", ")});
`;
/** Corak permukaan; mengisi mpR (kekasaran), mpW (kilap basah), mpH (relief halus). */
const CORAK_GLSL = `
	int mpK = int(vLab.w + 0.5); mpR = MPK[mpK].x; mpW = MPK[mpK].y; mpH = 0.0;
#if MP_MUTU > 0
	{
	#if MP_CORAK == 4
		vec3 q = vFib; float a1 = dr(vec3(q.xy * 0.16, q.z * 0.5)), a2 = dr(vec3(q.xy * 0.62 + 7.0, q.z));
		float f = (a1 - 0.5) * 0.42 + (a2 - 0.5) * 0.95;
		#if MP_MUTU > 1
		f += (dr(vec3(q.xy * 1.9 + 19.0, q.z * 1.6)) - 0.5) * 0.62;
		#endif
		f *= uKuat; float g = clamp(0.5 + f, 0.0, 1.0);
		if (mpK == ${T.Muscle}) {
			vec3 dg = diffuseColor.rgb; dg = mix(dg * 0.62, dg * 1.35 + vec3(0.030, 0.012, 0.010) * uKuat, g); float t = smoothstep(0.34, 0.66, vLab.z / 255.0 + f * 0.34);
			diffuseColor.rgb = mix(dg, uTendo * (0.86 + 0.30 * g), t); mpR = mix(0.50, 0.40, t); mpH = f * 0.00026;
		} else { diffuseColor.rgb *= 0.88 + 0.24 * g; mpH = f * 0.00010; }
	#elif MP_CORAK == 1
		vec3 q = vMpW * 1000.0; float b1 = dr(q * 0.045), b2 = dr(q * 0.35 + 3.0), b3 = dr(q * 1.7 + 11.0);
		diffuseColor.rgb *= 1.0 + uKuat * ((b1 - 0.5) * 0.16 + (b2 - 0.5) * 0.10 + (b3 - 0.5) * 0.10);
		if (mpK == ${T.Bone}) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.03, 0.96, 0.82), smoothstep(0.45, 0.8, b1) * 0.55 * uKuat);
		mpH = ((b2 - 0.5) * 0.7 + (b3 - 0.5) * 0.5) * 0.00012 * uKuat;
	#else
		vec3 q = vMpW * 1000.0; float b1 = dr(q * 0.11), b2 = dr(q * 0.42 + 5.0), b3 = dr(q * 1.5 + 9.0);
		#if MP_CORAK == 9
		float k = 0.45;
		#else
		float k = mpK == ${T.Brain} || mpK == ${T.Nerve} || mpK == ${T.Sclera} || mpK == ${T.Iris} ? 0.6 : mpK == ${T.Artery} || mpK == ${T.Vein} ? 0.5 : 1.0;
		#endif
		k *= uKuat; diffuseColor.rgb *= 1.0 + k * ((b1 - 0.5) * 0.20 + (b2 - 0.5) * 0.16 + (b3 - 0.5) * 0.12); mpH = ((b2 - 0.5) * 0.8 + (b3 - 0.5) * 0.6) * 0.00010 * k;
	#endif
	}
#endif
	mpR = mix(mpR, 0.75, 1.0 - uKilau);
	int mpS = int(vSel + 0.5);
	if (mpS > 0) { float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); vec3 w = uWarna[mpS]; diffuseColor.rgb = mix(diffuseColor.rgb, w * (0.72 + 0.66 * sqrt(l)), mpS == 11 ? 0.55 : mpS == 1 ? uRona : 0.80); }
`;
const NORMAL_GLSL = `
#if MP_MUTU > 1
	{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; vec3 gr = sign(dt) * (dFdx(mpH) * r1 + dFdy(mpH) * r2); normal = normalize(abs(dt) * normal - gr); }
#endif`;
const AO_GLSL = `
	{ float ao = mix(vLab.x, vLab.y, uSendiri) / 63.0; ao = mix(1.0, pow(clamp(ao * 1.12 + 0.04, 0.0, 1.0), 1.15), uAO); vec3 al = diffuseColor.rgb, aw = max(vec3(ao), ((ao * (2.04 * al - 0.332) + (-4.795 * al + 0.6417)) * ao + (2.755 * al + 0.6903)) * ao);
	  reflectedLight.indirectDiffuse *= aw; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(vec3(1.0), aw, 0.75); reflectedLight.directSpecular *= ao * (1.0 + mpW * uKilau); }`;
const SOROT_GLSL = `
	if (mpS > 0 && mpS < 5) { float tepi = 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0); outgoingLight += uWarna[mpS] * (0.05 + 0.75 * pow(tepi, 2.4)); }
	if (uLapis > 1.5) { float tepi = 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0); diffuseColor.a = opacity * (0.45 + 2.1 * tepi * tepi); outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722))) * 1.05, 0.32); }`;

/** Pasang bahan jaringan pada satu material sistem. Penampang padat dan mode abu-abu tetap diurus penampil lewat `akhir`. */
export function pasangBahan(sh: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }, u: Seragam, inner: boolean) {
	Object.assign(sh.uniforms, u);
	sh.vertexShader = sh.vertexShader
		.replace("#include <common>", `#include <common>\nattribute vec4 aLab; attribute float aSel; varying vec4 vLab; varying vec3 vFib; varying vec3 vMpW; varying float vSel;\n#if MP_CORAK == 4\nattribute vec3 aFib;\n#endif${inner ? "\nattribute float aInner; varying float vInner;" : ""}`)
		.replace("#include <begin_vertex>", `#include <begin_vertex>\n\tvLab = aLab; vSel = aSel; vMpW = position;\n#if MP_CORAK == 4\n\tvFib = aFib;\n#else\n\tvFib = vec3(0.0);\n#endif${inner ? "\n\tvInner = aInner;" : ""}`);
	sh.fragmentShader = sh.fragmentShader
		.replace("#include <common>", `#include <common>\n${DEPAN}${inner ? "varying float vInner;\n" : ""}`)
		.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n#ifdef MP_BUANG\n\tif (uSisi != 0.0 && vMpW.x * uSisi < 0.0) discard;\n\tif (uLapis > 1.5) { if (vSel > 0.5) discard; } else if (uPudar > 0.0 && vSel < 0.5 && (uLapis > 0.5 || mpBayer(gl_FragCoord.xy) < uPudar)) discard;\n#endif`)
		.replace("#include <color_fragment>", `#include <color_fragment>${inner ? "\n#if NUM_CLIPPING_PLANES == 0\n\tif (vInner > 0.5) diffuseColor.rgb = uKulit;\n#endif" : ""}\n${CORAK_GLSL}`)
		.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n\troughnessFactor = mpR;")
		.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${NORMAL_GLSL}`)
		.replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${AO_GLSL}`)
		.replace("#include <opaque_fragment>", `${SOROT_GLSL}\n#include <opaque_fragment>`);
}
/** Mengisi kedalaman struktur pudar tanpa warna, supaya hanya permukaan terdepannya yang tampak seperti kaca. */
export const bahanDalam = (uSisi: { value: number }): THREE.ShaderMaterial => new THREE.ShaderMaterial({ side: THREE.DoubleSide, clipping: true, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, uniforms: { uSisi }, vertexShader: `#include <common>
#include <clipping_planes_pars_vertex>
attribute float aSel; varying float vS; varying float vX;
void main() {
	#include <begin_vertex>
	vS = aSel; vX = position.x;
	#include <project_vertex>
	#include <clipping_planes_vertex>
}`, fragmentShader: `#include <common>
#include <clipping_planes_pars_fragment>
uniform float uSisi; varying float vS; varying float vX;
void main() {
	#include <clipping_planes_fragment>
	if (vS > 0.5 || (uSisi != 0.0 && vX * uSisi < 0.0)) discard;
	gl_FragColor = vec4(1.0);
}` });
export const corakSistem = (id: string) => CORAK[id] ?? 8;

// ---------------------------------------------------------------- garis tepi struktur terpilih
const GARIS_VS = `
#include <common>
#include <clipping_planes_pars_vertex>
uniform float uTebal; uniform vec2 uLayar;
void main() {
	#include <begin_vertex>
	#include <project_vertex>
	vec3 n = normalize(normalMatrix * normal); vec2 a = normalize(n.xy + 1e-6); gl_Position.xy += a * uTebal * 2.0 / uLayar * gl_Position.w;
	#include <clipping_planes_vertex>
}`;
const GARIS_FS = `
#include <common>
#include <clipping_planes_pars_fragment>
uniform vec3 uW; uniform float uA;
void main() {
	#include <clipping_planes_fragment>
	gl_FragColor = vec4(uW, uA);
	#include <colorspace_fragment>
}`;
/** Cangkang tipis di belakang struktur, setebal beberapa piksel berapa pun jaraknya. */
export function bahanGaris(warna: THREE.ColorRepresentation, tebal = 2.2): THREE.ShaderMaterial { return new THREE.ShaderMaterial({ vertexShader: GARIS_VS, fragmentShader: GARIS_FS, side: THREE.BackSide, clipping: true, uniforms: { uTebal: { value: tebal }, uLayar: { value: new THREE.Vector2(800, 600) }, uW: { value: new THREE.Color(warna) }, uA: { value: 1 } } }); }

// ---------------------------------------------------------------- sorot tembus
const CAHAYA_VS = `
varying vec3 vN; varying vec3 vP;
void main() {
	vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vP = mv.xyz; gl_Position = projectionMatrix * mv;
	gl_Position.z = (gl_Position.z / gl_Position.w * 0.004 - 0.995) * gl_Position.w;
}`;
const CAHAYA_FS = `
uniform vec3 uW; varying vec3 vN; varying vec3 vP;
void main() {
	vec3 V = normalize(-vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
	float t = pow(1.0 - max(dot(N, V), 0.0), 2.2), l = 0.5 + 0.5 * dot(N, normalize(vec3(-0.45, 0.62, 0.64))), k = pow(max(dot(N, normalize(vec3(-0.3, 0.45, 0.84))), 0.0), 26.0);
	gl_FragColor = vec4(uW * (0.3 + 0.82 * l) + vec3(t * 0.16 + k * 0.2), mix(0.66, 0.97, t));
	#include <colorspace_fragment>
}`;
/** Struktur yang harus tampak walau tertutup bagian lain. Kedalamannya dipadatkan ke depan, jadi ia tidak tertutup tulang atau kulit tetapi bentuknya sendiri tetap terbaca. Bahan pertama hanya mengisi kedalaman. */
export function bahanCahaya(warna: THREE.ColorRepresentation): [THREE.ShaderMaterial, THREE.ShaderMaterial] { const u = { uW: { value: new THREE.Color(warna) } }, m = (o: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ vertexShader: CAHAYA_VS, fragmentShader: CAHAYA_FS, side: THREE.DoubleSide, transparent: true, uniforms: u, ...o }); return [m({ colorWrite: false }), m({ depthWrite: false })]; }
