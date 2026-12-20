/**
 * MedPro 7.3 — oklusi ambien per verteks (vertex AO), dipanggang di GPU satu kali per sistem.
 *
 * Mengapa: model lama hanya diterangi cahaya hemisfer + satu cahaya arah, tanpa bayangan maupun oklusi, sehingga celah
 * antarotot, sulkus otak, sela iga, dan lipatan usus tampak rata seperti plastik. Oklusi yang dipanggang memberi
 * kedalaman tanpa biaya per bingkai (bekerja juga di HP) dan tanpa masalah transparansi seperti SSAO layar.
 *
 * Cara: untuk N arah yang tersebar merata di bola, render peta kedalaman ortografis sistem dari arah itu, lalu gambar
 * SETIAP verteks sebagai satu titik ke tekstur akumulasi (piksel ke-i = verteks ke-i). Fragment menguji apakah
 * verteks terlihat dari arah tersebut dan menambahkan (terlihat × cos, cos). AO = Σ(terlihat·cos) / Σcos.
 * Dikerjakan bertahap beberapa arah per jeda (tidak membekukan UI). Butuh WebGL2 + render target float.
 */
import * as THREE from "three";

const DEPTH_VS = `
out float vD;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const DEPTH_FS = `
in float vD;
out vec4 oC;
void main() { oC = vec4(vD, 0.0, 0.0, 1.0); }`;
const GATHER_VS = `
uniform sampler2D uDepth; uniform mat4 uView; uniform mat4 uProj; uniform vec3 uDir; uniform float uW; uniform float uH; uniform float uBias; uniform float uTexel;
in float aTwo;
out vec2 vAcc;
void main() {
	float id = float(gl_VertexID);
	float x = mod(id, uW), y = floor(id / uW);
	gl_Position = vec4((x + 0.5) / uW * 2.0 - 1.0, (y + 0.5) / uH * 2.0 - 1.0, 0.0, 1.0);
	gl_PointSize = 1.0;
	vec3 n = normalize(normal);
	float c = dot(n, uDir);
	if (aTwo > 0.5) c = abs(c);
	if (c <= 0.0) { vAcc = vec2(0.0); return; }
	// geser sedikit searah normal agar permukaan sendiri tidak menutupi dirinya (acne)
	vec3 p = position + n * (uTexel * 1.5) * sign(dot(n, uDir) + 1e-4);
	vec4 v = uView * vec4(p, 1.0);
	vec4 q = uProj * v;
	vec2 uv = q.xy * 0.5 + 0.5;
	float d = texture(uDepth, uv).r;
	// d == 0: tidak ada penutup di texel ini (dibersihkan ke 0); di luar peta juga dianggap terbuka
	bool out_ = any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)));
	float vis = (out_ || d <= 0.0 || -v.z <= d + uBias) ? 1.0 : 0.0;
	vAcc = vec2(vis * c, c);
}`;
const GATHER_FS = `
in vec2 vAcc;
out vec4 oC;
void main() { oC = vec4(vAcc, 0.0, 1.0); }`;

/** Arah Fibonacci di seluruh bola (cos-weight memilih belahan yang relevan per verteks). */
function dirs(n: number): THREE.Vector3[] {
	const out: THREE.Vector3[] = []; const g = Math.PI * (3 - Math.sqrt(5));
	for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) * (2 / n); const r = Math.sqrt(1 - y * y); const t = g * i; out.push(new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r)); }
	return out;
}

export interface AOJob { cancel(): void; done: Promise<Float32Array | null> }

/**
 * Panggang AO untuk satu geometri. `index` = segitiga penutup (mis. tanpa fasia tersembunyi);
 * `twoSided` = 1 untuk verteks permukaan terbuka (lembar fasia, kulit regio) agar kedua sisinya dihitung.
 */
export function bakeAO(r: THREE.WebGLRenderer, pos: Float32Array, nrm: Float32Array, index: Uint32Array, twoSided: Float32Array | null, opt: { dirs?: number; res?: number; budgetMs?: number } = {}): AOJob {
	let cancelled = false;
	const job: AOJob = { cancel: () => { cancelled = true; }, done: Promise.resolve(null) };
	const gl = r.getContext();
	const isGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
	if (!isGL2 || !r.extensions.has("EXT_color_buffer_float")) return job;
	const nv = pos.length / 3; if (!nv || !index.length) return job;
	const N = opt.dirs ?? 48, RES = opt.res ?? 768, budget = opt.budgetMs ?? 10;
	const W = Math.min(r.capabilities.maxTextureSize, 2048), H = Math.ceil(nv / W);
	if (H > r.capabilities.maxTextureSize) return job;

	// geometri penutup & titik
	const occ = new THREE.BufferGeometry();
	occ.setAttribute("position", new THREE.BufferAttribute(pos, 3)); occ.setIndex(new THREE.BufferAttribute(index, 1));
	occ.computeBoundingSphere();
	const sph = occ.boundingSphere!; const R = Math.max(0.01, sph.radius);
	const pts = new THREE.BufferGeometry();
	pts.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pts.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
	pts.setAttribute("aTwo", new THREE.BufferAttribute(twoSided ?? new Float32Array(nv), 1));
	pts.setDrawRange(0, nv);

	const depthRT = new THREE.WebGLRenderTarget(RES, RES, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
	// Penjumlahan aditif ke float32 butuh EXT_float_blend; tanpanya (banyak GPU HP) pakai half-float yang selalu bisa di-blend.
	const f32 = !!gl.getExtension("EXT_float_blend");
	const accRT = new THREE.WebGLRenderTarget(W, H, { type: f32 ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
	const dMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DEPTH_VS, fragmentShader: DEPTH_FS, side: THREE.DoubleSide });
	const texel = (2 * R) / RES;
	const gMat = new THREE.ShaderMaterial({
		glslVersion: THREE.GLSL3, vertexShader: GATHER_VS, fragmentShader: GATHER_FS, depthTest: false, depthWrite: false,
		blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
		uniforms: { uDepth: { value: depthRT.texture }, uView: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uDir: { value: new THREE.Vector3() }, uW: { value: W }, uH: { value: H }, uBias: { value: texel * 2.5 }, uTexel: { value: texel } },
	});
	const sOcc = new THREE.Scene(); const mOcc = new THREE.Mesh(occ, dMat); mOcc.frustumCulled = false; sOcc.add(mOcc);
	const sPts = new THREE.Scene(); const mPts = new THREE.Points(pts, gMat); mPts.frustumCulled = false; sPts.add(mPts);
	const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.001, 4 * R + 0.01);
	const fullCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	const D = dirs(N);
	const cleanup = () => { depthRT.dispose(); accRT.dispose(); dMat.dispose(); gMat.dispose(); occ.dispose(); pts.dispose(); };

	job.done = new Promise((resolve) => {
		let i = 0, started = false;
		const prev = { rt: null as THREE.WebGLRenderTarget | null, clear: new THREE.Color(), alpha: 1, auto: true };
		const step = () => {
			if (cancelled) { cleanup(); resolve(null); return; }
			try {
				prev.rt = r.getRenderTarget(); r.getClearColor(prev.clear); prev.alpha = r.getClearAlpha(); prev.auto = r.autoClear;
				const clipOn = r.localClippingEnabled; r.localClippingEnabled = false;
				if (!started) { r.setRenderTarget(accRT); r.setClearColor(0x000000, 0); r.clear(true, false, false); started = true; }
				const t0 = performance.now();
				while (i < N && performance.now() - t0 < budget) {
					const d = D[i++];
					cam.position.copy(sph.center).addScaledVector(d, 2 * R); cam.up.set(Math.abs(d.y) > 0.95 ? 1 : 0, Math.abs(d.y) > 0.95 ? 0 : 1, 0);
					cam.lookAt(sph.center); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
					r.setRenderTarget(depthRT); r.setClearColor(0x000000, 0); r.autoClear = false; r.clear(true, true, false);
					r.render(sOcc, cam);
					gMat.uniforms.uView.value.copy(cam.matrixWorldInverse); gMat.uniforms.uProj.value.copy(cam.projectionMatrix); gMat.uniforms.uDir.value.copy(d);
					r.setRenderTarget(accRT); r.render(sPts, fullCam);
				}
				r.localClippingEnabled = clipOn;
				r.setRenderTarget(prev.rt); r.setClearColor(prev.clear, prev.alpha); r.autoClear = prev.auto;
				if (i < N) { window.setTimeout(step, 16); return; }
				const ao = new Float32Array(nv);
				if (f32) {
					const buf = new Float32Array(W * H * 4); r.readRenderTargetPixels(accRT, 0, 0, W, H, buf);
					for (let v = 0; v < nv; v++) { const w = buf[v * 4 + 1]; ao[v] = w > 1e-4 ? Math.min(1, buf[v * 4] / w) : 1; }
				} else {
					const buf = new Uint16Array(W * H * 4); r.readRenderTargetPixels(accRT, 0, 0, W, H, buf);
					const h = THREE.DataUtils.fromHalfFloat;
					for (let v = 0; v < nv; v++) { const w = h(buf[v * 4 + 1]); ao[v] = w > 1e-3 ? Math.min(1, h(buf[v * 4]) / w) : 1; }
				}
				cleanup(); resolve(ao);
			} catch (e) {
				console.warn("MedPro: AO gagal", e); try { r.setRenderTarget(prev.rt); r.autoClear = prev.auto; } catch { /* */ }
				cleanup(); resolve(null);
			}
		};
		window.setTimeout(step, 30);
	});
	return job;
}

/**
 * Perbaikan arah segitiga: objek tertutup dengan volume bertanda negatif (normal menghadap ke dalam) dibalik urutan
 * indeksnya, dan objek terbuka ditandai `twoSided`. Audit 7.3 menemukan 79 objek terbalik pada model laki-laki
 * (mis. ventrikel kanan & kiri, sklera, trakea) — sisi luar mereka sebelumnya dirender sebagai "penampang".
 * Mengembalikan jumlah objek yang dibalik.
 */
export function fixWinding(pos: Float32Array, idx: Uint32Array, objs: { v0: number; vn: number; t0: number; tn: number }[], twoSided: Float32Array): number {
	let flipped = 0;
	const edge = new Map<number, number>();
	for (const o of objs) {
		const a0 = o.t0 * 3, a1 = (o.t0 + o.tn) * 3; if (a1 <= a0) continue;
		// pusat objek
		let cx = 0, cy = 0, cz = 0;
		for (let v = o.v0; v < o.v0 + o.vn; v++) { cx += pos[v * 3]; cy += pos[v * 3 + 1]; cz += pos[v * 3 + 2]; }
		cx /= Math.max(1, o.vn); cy /= Math.max(1, o.vn); cz /= Math.max(1, o.vn);
		// keterbukaan: proporsi sisi tepi (dipakai satu segitiga saja)
		edge.clear();
		const key = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a);
		let vol = 0, area = 0;
		for (let t = a0; t < a1; t += 3) {
			const a = idx[t], b = idx[t + 1], c = idx[t + 2];
			for (const k of [key(a, b), key(b, c), key(c, a)]) edge.set(k, (edge.get(k) ?? 0) + 1);
			const ax = pos[a * 3] - cx, ay = pos[a * 3 + 1] - cy, az = pos[a * 3 + 2] - cz;
			const bx = pos[b * 3] - cx, by = pos[b * 3 + 1] - cy, bz = pos[b * 3 + 2] - cz;
			const qx = pos[c * 3] - cx, qy = pos[c * 3 + 1] - cy, qz = pos[c * 3 + 2] - cz;
			vol += ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx);
			const ux = bx - ax, uy = by - ay, uz = bz - az, wx = qx - ax, wy = qy - ay, wz = qz - az;
			area += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx);
		}
		let open = 0; for (const n of edge.values()) if (n === 1) open++;
		const isOpen = open > edge.size * 0.02;
		if (isOpen) { twoSided.fill(1, o.v0, o.v0 + o.vn); continue; }
		if (vol < 0 && area > 0) {
			for (let t = a0; t < a1; t += 3) { const tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp; }
			flipped++;
		}
	}
	return flipped;
}
