/**
 * Penampil 3D bersama (WebGL 2). Satu konteks dipakai seluruh modul: setiap gambar kecil, studio, perbandingan, dan peta otot
 * digambar bergantian lalu disalin ke kanvas 2D tujuannya, sehingga batas jumlah konteks WebGL di ponsel tidak pernah tercapai.
 * Rumus kulit pergelangan, pencahayaan, warna otot, dan bentuk alat diturunkan dari perender rujukan Exercise Markup Language (MIT, © 2026 Agrim).
 */
import { BelumSiap } from "../../paket-dasar";
import { paketGerak, type Klip, type PaketGerak, type Peran, type V3 } from "./paket";
import { campur, kurang, pjg, qKali, qPutar, qSudut, silang, tambah, titik, type Q4, type Rangka } from "./hitung";

export interface Kamera { yaw: number; pitch: number; zoom: number; geser?: [number, number] }
export interface OpsiGambar {
	kam: Kamera;
	/** Peran otot; default dari fase klip. Kosong [[],[]] = tubuh polos. */
	otot?: Peran;
	/** Warna khusus per kelompok otot (peta otot, pemulihan). Mengalahkan `otot`. */
	warna?: Map<number, [number, number, number]>;
	sisi?: [number, number];
	/** Kelompok yang disorot terang (dipilih). */
	pilih?: number;
	lantai?: "kisi" | "bayangan" | "tanpa";
	alat?: boolean; gelap?: boolean; tembus?: number;
	kotak?: number[];
	/** Noda warna di permukaan tubuh (peta nyeri, cedera): titik pada pose istirahat, jari-jari meter, warna, kepekatan. */
	noda?: { p: V3; r: number; w: V3; a?: number }[];
}
export const WARNA_OTOT = { utama: [1, .36, .25] as V3, bantu: [1, .72, .31] as V3, regang: [.33, .62, 1] as V3 };

const UMUM = `uniform vec3 pusat,kanan,atas,mata;uniform vec4 bidang;
vec4 proyeksi(vec3 p){vec3 d=p-pusat;return vec4((dot(d,kanan)-bidang.z)/bidang.x,(dot(d,atas)-bidang.w)/bidang.y,-dot(d,mata)/9.,1.);}`;
const V_TUBUH = `#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 pos;layout(location=1) in vec2 kel;layout(location=2) in vec2 nor;layout(location=3) in vec2 tagE;layout(location=4) in vec4 sendi;layout(location=5) in vec4 bobot;layout(location=6) in vec2 ek;
uniform sampler2D tulang;uniform vec4 palet[32];uniform vec2 sisi;uniform vec4 pusatPg[2],putarPg[2];uniform vec2 napas;
out vec3 muka,n,dunia,ikat;out float cahaya;out vec2 serat;flat out float grup;
${UMUM}
mat4 tl(float i){int k=int(i+.5)*3;vec4 a=texelFetch(tulang,ivec2(k,0),0),b=texelFetch(tulang,ivec2(k+1,0),0),c=texelFetch(tulang,ivec2(k+2,0),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
void main(){
  vec3 P=pos*3.27670;vec3 N=vec3(nor,1.-abs(nor.x)-abs(nor.y));if(N.z<0.)N.xy=(1.-abs(N.yx))*vec2(N.x>=0.?1.:-1.,N.y>=0.?1.:-1.);N=normalize(N);ikat=P;
  float dp=smoothstep(-.02,.06,P.z)*step(abs(P.x),.2);P+=N*dp*(napas.x*exp(-dot(vec2(P.x/.11,(P.y-1.035)/.105),vec2(P.x/.11,(P.y-1.035)/.105)))+napas.y*exp(-dot(vec2(P.x/.16,(P.y-1.27)/.12),vec2(P.x/.16,(P.y-1.27)/.12))));
  mat4 m=tl(sendi.x)*bobot.x+tl(sendi.y)*bobot.y+tl(sendi.z)*bobot.z+tl(sendi.w)*bobot.w;
  int tag=int(tagE.x+.5);serat=tag==3?vec2((ek.x+ek.y*256.)/16384.,1.):vec2(0.);
  if(tag==1||tag==2){vec4 p=pusatPg[tag-1],q=putarPg[tag-1];float a=ek.x,b=ek.y,t=b/(a+b),w=mix(1.,q.w,t),nn=w*w+t*t*dot(q.xyz,q.xyz);
    mat3 k=mat3(0.,q.z,-q.y,-q.z,0.,q.x,q.y,-q.x,0.);mat3 d=mat3(tl(p.w))*(k*(2.*t*(w/nn-q.w))+k*k*(2.*t*(t/nn-1.)))*((a+b)/255.);m[0].xyz+=d[0];m[1].xyz+=d[1];m[2].xyz+=d[2];m[3].xyz-=d*p.xyz;}
  vec3 a=m[0].xyz,b=m[1].xyz,c=m[2].xyz;n=mat3(cross(b,c),cross(c,a),cross(a,b))*N*sign(dot(a,cross(b,c)));
  int g=int(kel.x+.5);grup=float(g);vec4 w=palet[g];muka=w.rgb;if(w.a<0.)muka=mix(vec3(.48,.55,.59),muka,mix(sisi.y,sisi.x,smoothstep(-.01,.01,P.x)));
  cahaya=kel.y<.5?1.:(kel.y-1.)/254.;dunia=(m*vec4(P,1.)).xyz;gl_Position=proyeksi(dunia);
}`;
const F_TUBUH = `#version 300 es
precision highp float;in vec3 muka,n,dunia,ikat;in float cahaya;in vec2 serat;flat in float grup;out vec4 keluar;uniform vec3 mata;uniform vec4 gaya;uniform vec4 noda[64],nodaW[64];uniform int nn;
void main(){
 if(gaya.w>1.5){keluar=vec4((ikat.x+.4)/.8,ikat.y/1.8,(ikat.z+.25)/.5,1.);return;}
 if(gaya.w>.5){keluar=vec4((grup+1.)/255.,step(0.,ikat.x),0.,1.);return;}
 vec3 dasar=muka;for(int i=0;i<nn;i++){float d=distance(ikat,noda[i].xyz),r=noda[i].w;dasar=mix(dasar,nodaW[i].rgb,nodaW[i].a*(1.-smoothstep(r*.72,r,d)));}
 vec3 N=normalize(n),L=normalize(vec3(-.48,.79,.56)),V=normalize(mata);
 float kunci=max(dot(N,L),0.),isi=.5+.5*dot(N,normalize(vec3(.7,.25,-.44)));
 float sekitar=(.40+.18*isi+.15*max(dot(N,V),0.))*mix(.48,1.,cahaya)*gaya.x;
 float kilap=pow(max(dot(N,normalize(L+V)),0.),25.);
 float f=serat.x*136.,r=1.-smoothstep(.15,.48,fwidth(f)),u=1.+serat.y*r*(.050*cos(f*6.283185)+.022*cos(f*12.56637));
 keluar=vec4(dasar*(sekitar+.53*kunci)*u+.06*kilap,1.)*gaya.y;
}`;
const V_ALAT = `#version 300 es
precision highp float;layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;uniform mat4 model;uniform vec3 warna;
out vec3 muka,n,dunia,ikat;out float cahaya;out vec2 serat;flat out float grup;
${UMUM}
void main(){ikat=vec3(-9.);dunia=(model*vec4(pos,1.)).xyz;n=mat3(transpose(inverse(model)))*normal;muka=warna;cahaya=1.;serat=vec2(0.);grup=254.;gl_Position=proyeksi(dunia);}`;
const F_LANTAI = `#version 300 es
precision highp float;in vec3 dunia;in vec3 muka;out vec4 keluar;uniform vec3 pusat;uniform vec4 kap[28];uniform int nk;uniform vec4 lt;
void main(){
 float gel=1.;for(int i=0;i<nk;i++){vec4 A=kap[i*2],B=kap[i*2+1];vec2 a=A.xz,b=B.xz,p=dunia.xz,ab=b-a;float t=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.),h=max(mix(A.y,B.y,t)-A.w,0.),d=length(p-a-ab*t);
  float r=A.w+.05+h*.42;gel*=1.-smoothstep(r,A.w*.35,d)*.62*exp(-h*2.1);}
 float garis=0.;if(lt.x>.5){vec2 g=abs(fract(dunia.xz*2.+.5)-.5)/max(fwidth(dunia.xz*2.),vec2(.0001));garis=(1.-min(min(g.x,g.y),1.))*lt.z;}
 float jauh=length(dunia.xz-pusat.xz),pudar=exp(-.24*jauh*jauh),bay=(1.-gel)*lt.y;float al=clamp(bay+garis*pudar,0.,1.);keluar=vec4(muka*al,al);
}`;

interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
interface Bagian { vao: WebGLVertexArrayObject; n: number }
function bentuk(nama: string): number[] {
	const d: number[] = [], T = (p: V3, n: V3) => d.push(...p, ...n);
	if (nama === "bidang") for (const p of [[-.5, 0, -.5], [.5, 0, .5], [.5, 0, -.5], [-.5, 0, -.5], [-.5, 0, .5], [.5, 0, .5]] as V3[]) T(p, [0, 1, 0]);
	else if (nama === "kotak") { for (let s = 0; s < 3; s++) for (const t of [-1, 1]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p: V3 = [0, 0, 0], n: V3 = [0, 0, 0]; p[s] = .5 * t; p[(s + 1) % 3] = .5 * u; p[(s + 2) % 3] = .5 * v; n[s] = t; T(p, n); } }
	else if (nama === "batang") { for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, b = (i + 1) * Math.PI / 14, n = (t: number): V3 => [0, Math.cos(t), Math.sin(t)];
		for (const [x, t] of [[-.5, a], [.5, b], [.5, a], [-.5, a], [-.5, b], [.5, b]]) T([x, .5 * Math.cos(t), .5 * Math.sin(t)], n(t));
		for (const s of [-1, 1]) { T([s / 2, 0, 0], [s, 0, 0]); for (const t of [a, b]) T([s / 2, .5 * Math.cos(t), .5 * Math.sin(t)], [s, 0, 0]); } } }
	else for (let y = 0; y < 14; y++) for (let x = 0; x < 24; x++) for (const [dx, dy] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const a = (x + dx) * Math.PI / 12, b = (y + dy) * Math.PI / 14 - Math.PI / 2, n: V3 = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; T([n[0] / 2, n[1] / 2, n[2] / 2], n); }
	return d;
}
/** Ruas tubuh untuk bayangan lantai: [sendi awal, sendi akhir, jari-jari]. */
const RUAS: [string, string, number][] = [["pelvis", "chest", .13], ["chest", "neck", .13], ["neck", "head", .09], ["leftUpperArm", "leftForearm", .045], ["leftForearm", "leftHand", .038], ["rightUpperArm", "rightForearm", .045], ["rightForearm", "rightHand", .038], ["leftThigh", "leftShin", .075], ["leftShin", "leftFoot", .055], ["leftFoot", "leftToe", .045], ["rightThigh", "rightShin", .075], ["rightShin", "rightFoot", .055], ["rightFoot", "rightToe", .045]];

export interface Pandang { kanan: V3; atas: V3; mata: V3; pusat: V3; rx: number; ry: number; gx: number; gy: number }
export function pandang(kotak: number[], kam: Kamera, w: number, h: number): Pandang {
	const r = Math.PI / 180, a = kam.yaw * r, b = kam.pitch * r, kanan: V3 = [Math.cos(a), 0, -Math.sin(a)], mata: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], atas = silang(mata, kanan);
	const pusat: V3 = [(kotak[0] + kotak[3]) / 2, (kotak[1] + kotak[4]) / 2, (kotak[2] + kotak[5]) / 2]; let sx = 0, sy = 0;
	for (const x of [kotak[0], kotak[3]]) for (const y of [kotak[1], kotak[4]]) for (const z of [kotak[2], kotak[5]]) { const d = kurang([x, y, z], pusat); sx = Math.max(sx, Math.abs(titik(d, kanan))); sy = Math.max(sy, Math.abs(titik(d, atas))); }
	const as = w / h, R = Math.max(.12, (sx + .03) / as, sy + .04) / kam.zoom; return { kanan, atas, mata, pusat, rx: R * as, ry: R, gx: (kam.geser?.[0] ?? 0) * R, gy: (kam.geser?.[1] ?? 0) * R };
}
/** Titik dunia → piksel kanvas (untuk garis bantu, label, dan sendi). */
export function kePiksel(v: Pandang, p: V3, w: number, h: number): [number, number] { const d = kurang(p, v.pusat); return [(1 + (titik(d, v.kanan) - v.gx) / v.rx) * w / 2, (1 - (titik(d, v.atas) - v.gy) / v.ry) * h / 2]; }

export class MesinGerak {
	readonly kanvas: HTMLCanvasElement; readonly P: PaketGerak; hilang = false;
	private gl: WebGL2RenderingContext; private tubuh!: Prog; private alat!: Prog; private lantai!: Prog; private vao!: WebGLVertexArrayObject; private bag!: Record<string, Bagian>; private tex!: WebGLTexture; private mat = new Float32Array(51 * 12);
	constructor() {
		this.kanvas = document.createElement("canvas"); this.kanvas.width = this.kanvas.height = 64; this.P = paketGerak();
		const gl = this.kanvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
		if (!gl) throw new Error("WebGL 2 tidak tersedia"); this.gl = gl; this.siapkan();
		this.kanvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.hilang = true; });
		this.kanvas.addEventListener("webglcontextrestored", () => { try { this.siapkan(); this.hilang = false; } catch { /* tetap hilang */ } });
	}
	private prog(v: string, f: string): Prog {
		const gl = this.gl, p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? "shader"); gl.attachShader(p, h); gl.deleteShader(h); }
		gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
		const u: Prog["u"] = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); } return { p, u };
	}
	private siapkan() {
		const gl = this.gl, P = this.P; this.tubuh = this.prog(V_TUBUH, F_TUBUH); this.alat = this.prog(V_ALAT, F_TUBUH); this.lantai = this.prog(V_ALAT, F_LANTAI);
		this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, P.verteks, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, P.indeks, gl.STATIC_DRAW);
		for (const [s, n, t, nz, o] of [[0, 3, gl.SHORT, true, 0], [1, 2, gl.UNSIGNED_BYTE, false, 6], [2, 2, gl.BYTE, true, 8], [3, 2, gl.UNSIGNED_BYTE, false, 10], [4, 4, gl.UNSIGNED_BYTE, false, 12], [5, 4, gl.UNSIGNED_BYTE, true, 16], [6, 2, gl.UNSIGNED_BYTE, false, 20]] as [number, number, number, boolean, number][]) { gl.enableVertexAttribArray(s); gl.vertexAttribPointer(s, n, t, nz, 24, o); }
		this.bag = {}; for (const n of ["kotak", "batang", "bola", "bidang"]) { const d = bentuk(n), vao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); for (const [s, o] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(s); gl.vertexAttribPointer(s, 3, gl.FLOAT, false, 24, o); } this.bag[n] = { vao, n: d.length / 6 }; }
		gl.bindVertexArray(null); this.tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	}
	private pakai(g: Prog, v: Pandang) { const gl = this.gl; gl.useProgram(g.p); gl.uniform3fv(g.u.pusat, v.pusat); gl.uniform3fv(g.u.kanan, v.kanan); gl.uniform3fv(g.u.atas, v.atas); gl.uniform3fv(g.u.mata, v.mata); gl.uniform4f(g.u.bidang, v.rx, v.ry, v.gx, v.gy); }
	private benda(jenis: string, p: V3, q: Q4, s: V3, w: V3) {
		const gl = this.gl, x = qPutar(q, [s[0], 0, 0]), y = qPutar(q, [0, s[1], 0]), z = qPutar(q, [0, 0, s[2]]), b = this.bag[jenis];
		gl.uniformMatrix4fv(this.alat.u.model, false, [...x, 0, ...y, 0, ...z, 0, ...p, 1]); gl.uniform3fv(this.alat.u.warna, w); gl.bindVertexArray(b.vao); gl.drawArrays(gl.TRIANGLES, 0, b.n);
	}
	private tali(a: V3, b: V3, r: number, w: V3) { const d = kurang(b, a), l = pjg(d); if (l < 1e-5) return; const s: V3 = [d[0] / l, d[1] / l, d[2] / l], n = Math.hypot(s[2], s[1], 1 + s[0]) || 1, q: Q4 = s[0] < -.999999 ? [0, 1, 0, 0] : [0, -s[2] / n, s[1] / n, (1 + s[0]) / n]; this.benda("batang", campur(a, b, .5), q, [l, r * 2, r * 2], w); }
	private gambarAlat(k: Klip, r: Rangka, gelap: boolean) {
		const baja: V3 = [.47, .55, .61], tua: V3 = [.23, .31, .36], busa: V3 = gelap ? [.32, .40, .44] : [.53, .63, .72];
		const bw = (b: string): V3 | undefined => b === "kain" ? [.86, .84, .80] : b === "warna" ? [.20, .60, .74] : undefined;
		k.alat.forEach((a, i) => {
			const j = this.P.alat[a.k], P0 = r.alat[i]; if (!j) return;
			for (const [b, x, y, z, px, py, pz, rx, ry, rz, bahan] of j.v) {
				const pos = tambah(P0.p, qPutar(P0.q, [px, py, pz])), q = qKali(P0.q, qSudut([rx, ry, rz])), di = (o: V3) => tambah(pos, qPutar(q, o)), T = (n: string, o: V3, s: V3, w: V3) => this.benda(n, di(o), q, s, w);
				if (b === "barbell" || b === "dumbbell") { const satu = b === "dumbbell"; T("batang", [0, 0, 0], [x, .029, .029], baja); for (const s of [-1, 1]) { const tb = satu ? x * .24 : Math.min(.12, x * .09); T("batang", [s * (x / 2 - (satu ? .004 : .055) - tb / 2), 0, 0], [tb, y, z], tua); } }
				else if (b === "kettlebell") { const R = z / 2, w = x / 2, cy = -(1.55 * R + .02); T("bola", [0, cy, 0], [2 * R, 2 * R, 2 * R], tua); this.tali(di([-w * .74, 0, 0]), di([w * .74, 0, 0]), .0165, baja); for (const s of [-1, 1]) { this.tali(di([s * w * .74, 0, 0]), di([s * w, -.04, 0]), .017, baja); this.tali(di([s * w, -.04, 0]), di([s * R * .55, cy + R * .65, 0]), .017, baja); } }
				else if (b === "rod") T("batang", [0, 0, 0], [x, y, z], bw(bahan) ?? (bahan === "pad" ? busa : baja)); else if (b === "ball") T("bola", [0, 0, 0], [x, y, z], bw(bahan) ?? tua); else T("kotak", [0, 0, 0], [x, y, z], bw(bahan) ?? (bahan === "steel" ? baja : busa));
			}
		});
		for (const l of k.sambung) { const u = (e: [number, ...V3]) => tambah(r.alat[e[0]].p, qPutar(r.alat[e[0]].q, [e[1], e[2], e[3]])); this.tali(u(l.a), u(l.b), l.jenis === "kain" ? .016 : l.jenis === "rope" ? .012 : .006, l.jenis === "kain" ? [.86, .84, .80] : l.jenis === "band" ? [.79, .58, .28] : [.55, .64, .65]); }
	}
	/** Gambar satu cuplikan ke kanvas bersama; hasilnya ada di sudut kiri atas seluas w×h. */
	gambar(k: Klip, r: Rangka, w: number, h: number, o: OpsiGambar, mode: 0 | 1 | 2 = 0): Pandang {
		const gl = this.gl, P = this.P; if (this.kanvas.width < w || this.kanvas.height < h) { this.kanvas.width = Math.max(this.kanvas.width, w); this.kanvas.height = Math.max(this.kanvas.height, h); }
		const v = pandang(o.kotak ?? k.kotak, o.kam, w, h), y0 = this.kanvas.height - h; gl.viewport(0, y0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		const M = this.mat; for (let i = 0; i < P.sendi.length; i++) { const q = r.q[i], s = P.sendi[i].p, a = qPutar(q, [1, 0, 0]), b = qPutar(q, [0, 1, 0]), c = qPutar(q, [0, 0, 1]), g = qPutar(q, s), t = kurang(r.p[i], g); for (let e = 0; e < 3; e++) { M[i * 12 + e * 4] = a[e]; M[i * 12 + e * 4 + 1] = b[e]; M[i * 12 + e * 4 + 2] = c[e]; M[i * 12 + e * 4 + 3] = t[e]; } }
		gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 153, 1, 0, gl.RGBA, gl.FLOAT, M);
		if (o.lantai !== "tanpa" && !mode) {
			this.pakai(this.lantai, v); const kp: number[] = []; for (const [a, b, rr] of RUAS) kp.push(...r.p[P.ix[a]], rr, ...r.p[P.ix[b]], rr); gl.uniform4fv(this.lantai.u.kap, kp); gl.uniform1i(this.lantai.u.nk, RUAS.length);
			gl.uniform4f(this.lantai.u.lt, o.lantai === "kisi" ? 1 : 0, o.gelap ? .75 : .55, o.gelap ? .34 : .22, 0); gl.uniform3fv(this.lantai.u.warna, o.gelap ? (o.lantai === "kisi" ? [.05, .07, .09] : [.02, .03, .05]) : [.20, .33, .45]);
			gl.uniformMatrix4fv(this.lantai.u.model, false, [12, 0, 0, 0, 0, 1, 0, 0, 0, 0, 12, 0, v.pusat[0], -.012, v.pusat[2], 1]); gl.bindVertexArray(this.bag.bidang.vao); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true);
		}
		const f = k.fase.length ? k.fase[faseU(k, r.u)] : undefined, peran = o.otot ?? f?.m ?? k.otot, khusus = o.otot ? [] : k.sisi?.[0] ?? [];
		let sisi: [number, number] = o.sisi ?? [1, 1]; if (!o.sisi && k.sisi) { const u = r.u % 1, s = k.sisi[1].find((x) => x[1] <= u && u < x[2]); sisi = s ? (s[0] === 0 ? [1, 0] : [0, 1]) : [1, 1]; }
		const pal: number[] = []; P.kelompok.forEach((g, i) => {
			let c: V3 = g === "bone" ? [.78, .76, .7] : g === "tendon" ? [.72, .71, .67] : g === "shell" ? [.63, .66, .68] : [.53, .60, .64], a = 1; const w = o.warna?.get(i);
			if (w) c = w; else if (!o.warna) { if (peran[0].includes(i)) { c = WARNA_OTOT.utama; if (khusus.includes(i)) a = -1; } else if (peran[1].includes(i)) { c = WARNA_OTOT.bantu; if (khusus.includes(i)) a = -1; } }
			if (o.pilih === i) c = campur(c, [1, 1, 1], .38); pal.push(...c, a);
		});
		this.pakai(this.tubuh, v); const g = this.tubuh; gl.uniform1i(g.u.tulang, 0); gl.uniform4fv(g.u.palet, pal); gl.uniform2fv(g.u.sisi, sisi); gl.uniform2fv(g.u.napas, k.napas ? k.napas(r.u * k.d) : [0, 0]); gl.uniform4f(g.u.gaya, o.gelap ? 1 : 1.32, o.tembus ?? 1, 0, mode); const nd = mode ? [] : (o.noda ?? []).slice(0, 64); gl.uniform1i(g.u.nn, nd.length); if (nd.length) { gl.uniform4fv(g.u.noda, nd.flatMap((x) => [...x.p, x.r])); gl.uniform4fv(g.u.nodaW, nd.flatMap((x) => [...x.w, x.a ?? .85])); }
		gl.uniform4fv(g.u.pusatPg, P.pergelangan.flatMap((i) => [...P.sendi[i].p, P.sendi[i].induk])); gl.uniform4fv(g.u.putarPg, P.pergelangan.flatMap((i) => { const q = r.lokal[i], s = q[3] < 0 ? -1 : 1; return [q[0] * s, q[1] * s, q[2] * s, q[3] * s]; }));
		gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, P.ni, gl.UNSIGNED_SHORT, 0);
		if (o.alat !== false) { this.pakai(this.alat, v); gl.uniform1i(this.alat.u.nn, 0); gl.uniform4f(this.alat.u.gaya, o.gelap ? 1 : 1.32, 1, 0, mode); this.gambarAlat(k, r, !!o.gelap); }
		gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST); return v;
	}
	private baca(x: number, y: number): Uint8Array { const b = new Uint8Array(4); this.gl.readPixels(Math.round(x), this.kanvas.height - 1 - Math.round(y), 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, b); return b; }
	/** Kelompok otot di bawah titik (px kanvas w×h), atau -1. */
	pilih(k: Klip, r: Rangka, w: number, h: number, o: OpsiGambar, x: number, y: number): number { this.gambar(k, r, w, h, { ...o, lantai: "tanpa" }, 1); const b = this.baca(x, y); return b[3] > 200 && b[0] && b[0] < 200 ? b[0] - 1 : -1; }
	/** Titik permukaan tubuh pada pose istirahat (ketelitian ±4 mm) di bawah penunjuk, atau null bila di luar tubuh. */
	titik(k: Klip, r: Rangka, w: number, h: number, o: OpsiGambar, x: number, y: number): V3 | null { this.gambar(k, r, w, h, { ...o, lantai: "tanpa", alat: false }, 2); const b = this.baca(x, y); return b[3] > 200 ? [(b[0] / 255) * .8 - .4, (b[1] / 255) * 1.8, (b[2] / 255) * .5 - .25] : null; }
	/** Salin hasil gambar terakhir ke kanvas 2D tujuan. */
	salin(g: CanvasRenderingContext2D, w: number, h: number, x = 0, y = 0, lw = w, lh = h) { g.drawImage(this.kanvas, 0, 0, w, h, x, y, lw, lh); }
}
const faseU = (k: Klip, u: number) => { const t = u * k.d; let i = 0; while (i + 1 < k.fase.length && k.fase[i + 1].t <= t + 1e-6) i++; return i; };

let MESIN: MesinGerak | null = null, gagal = false;
/** Mesin bersama; null bila perangkat tidak punya WebGL 2. */
export function mesinGerak(): MesinGerak | null { if (MESIN || gagal) return MESIN; try { MESIN = new MesinGerak(); } catch (e) { /* datanya belum terbaca: bukan kesalahan perangkat, jadi jangan dianggap gagal selamanya */ if (e instanceof BelumSiap) throw e; gagal = true; console.warn("MedPro: penampil 3D tidak tersedia", e); } return MESIN; }
