/** Surgical Skills Lab — lapisan petunjuk 2D di atas adegan 3D: sasaran, arah gerak, ukuran, dan potongan melintang. Semuanya dihitung dari keadaan simulasi. */
import { D2R, jepit, type V2, type V3 } from "../inti/angka";
import type { Dunia } from "../inti/dunia";
import { TEBAL1, TEBAL2 } from "../inti/jaringan";
import type { Arahan } from "../inti/pelatih";
import type { Tanda } from "../inti/nilai";
import type { Adegan3 } from "../tampil/adegan";

const PUTIH = "rgba(255,255,255,.95)", TEAL = "#5ff0dc", KUNING = "#ffd166", MERAH = "#ff7a6b", GELAP = "rgba(6,18,22,.72)", FONT = "600 12px/1 var(--font-interface, system-ui), sans-serif";
type G = CanvasRenderingContext2D;
export class Hud {
	readonly g: G; private w = 1; private h = 1; t = 0;
	constructor(readonly cv: HTMLCanvasElement) { this.g = cv.getContext("2d")!; }
	ukuran(w: number, h: number) { const d = Math.min(2, window.devicePixelRatio || 1); this.w = w; this.h = h; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.g.setTransform(d, 0, 0, d, 0, 0); }
	/** Ruang gelap dengan satu lingkar cahaya di titik kerja. */
	redup(x: number, y: number, r: number) { const g = this.g, q = g.createRadialGradient(x, y, r * .45, x, y, r * 1.35); q.addColorStop(0, "rgba(3,9,11,0)"); q.addColorStop(1, "rgba(3,9,11,.93)"); g.fillStyle = q; g.fillRect(0, 0, this.w, this.h); }
	bersih() { this.g.clearRect(0, 0, this.w, this.h); }
	private jalan(A: Adegan3, P: V3[]) { const g = this.g; g.beginPath(); P.forEach((p, i) => { const q = A.keLayar(p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); }
	private lingkar(A: Adegan3, c: V3, r: number, a0 = 0, a1 = Math.PI * 2, n = 40): V3[] { return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]] as V3; }); }
	private garis(warna: string, w: number, bayang = true) { const g = this.g; g.lineCap = "round"; g.lineJoin = "round"; if (bayang) { g.strokeStyle = "rgba(4,14,18,.55)"; g.lineWidth = w + 2.4; g.stroke(); } g.strokeStyle = warna; g.lineWidth = w; g.stroke(); }
	private panah(a: V2, b: V2, warna: string, w = 3) { const g = this.g, s = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 8) return; const f = (this.t * 1.1) % 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] - Math.cos(s) * 7, b[1] - Math.sin(s) * 7); this.garis(warna, w); g.beginPath(); for (const e of [-1, 1]) { g.moveTo(b[0], b[1]); g.lineTo(b[0] - Math.cos(s + e * .5) * 11, b[1] - Math.sin(s + e * .5) * 11); } this.garis(warna, w); const c: V2 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; g.beginPath(); g.arc(c[0], c[1], w * .95, 0, 7); g.fillStyle = "#fff"; g.fill(); }
	label(t: string, x: number, y: number, o: { warna?: string; kiri?: boolean; besar?: boolean } = {}) { const g = this.g; g.font = o.besar ? FONT.replace("12px", "14px") : FONT; const w = g.measureText(t).width + 14, h = o.besar ? 25 : 21, X = jepit(o.kiri ? x - w : x, 4, this.w - w - 4), Y = jepit(y - h / 2, 4, this.h - h - 4); g.beginPath(); g.roundRect(X, Y, w, h, 7); g.fillStyle = GELAP; g.fill(); g.fillStyle = o.warna ?? "#fff"; g.textBaseline = "middle"; g.fillText(t, X + 7, Y + h / 2 + .5); }
	/** Penanda arahan pelatih. */
	arahan(A: Adegan3, a: Arahan) {
		const g = this.g, dn = .5 + .5 * Math.sin(this.t * 4.6);
		if (a.lintas) { this.jalan(A, a.lintas); g.setLineDash([5, 6]); g.lineDashOffset = -this.t * 16; this.garis(TEAL, 2); g.setLineDash([]); }
		if (a.masuk) { const p: V3 = [a.masuk[0], a.masuk[1], a.masuk[2] + .15]; this.jalan(A, this.lingkar(A, p, 1.5 + dn * .5)); this.garis(KUNING, 2.4); this.jalan(A, this.lingkar(A, p, .45, 0, 7, 14)); g.fillStyle = KUNING; g.fill(); }
		if (a.keluar) { const p: V3 = [a.keluar[0], a.keluar[1], a.keluar[2] + .15]; this.jalan(A, this.lingkar(A, p, 1.35)); this.garis(TEAL, 2.4); }
		if (a.ketuk) { const q = A.keLayar(a.ketuk); for (const k of [0, .5]) { const f = (this.t * .9 + k) % 1; g.beginPath(); g.arc(q[0], q[1], 7 + f * 18, 0, 7); g.strokeStyle = `rgba(255,209,102,${(1 - f) * .95})`; g.lineWidth = 2.6; g.stroke(); } g.beginPath(); g.arc(q[0], q[1], 6, 0, 7); this.garis(KUNING, 2.4); }
		for (const p of a.panah ?? []) this.panah(A.keLayar(p.a), A.keLayar(p.b), a.awas ? MERAH : KUNING);
		if (a.putar) { const p = a.putar, c: V3 = [p.c[0], p.c[1], p.z], P = this.lingkar(A, c, p.r); this.jalan(A, P); g.setLineDash([3, 8]); this.garis("rgba(255,255,255,.6)", 2, false); g.setLineDash([]); const s0 = this.t * 1.7 * p.a, R = this.lingkar(A, c, p.r, s0, s0 + p.a * 1.25, 18); this.jalan(A, R); this.garis(a.awas ? MERAH : KUNING, 3); const u = A.keLayar(R[17]), v = A.keLayar(R[18]), an = Math.atan2(v[1] - u[1], v[0] - u[0]); g.beginPath(); for (const e of [-1, 1]) { g.moveTo(v[0], v[1]); g.lineTo(v[0] - Math.cos(an + e * .55) * 12, v[1] - Math.sin(an + e * .55) * 12); } this.garis(a.awas ? MERAH : KUNING, 3); }
		if (a.potong) { const q = A.keLayar(a.potong); g.beginPath(); g.arc(q[0], q[1], 9 + dn * 3, 0, 7); this.garis(KUNING, 2.4); }
	}
	/** Ukuran di dekat ujung jarum atau alat. */
	ukur(A: Adegan3, d: Dunia, o: { sentuh: boolean }) {
		if (d.fase === "siap" || (d.fase === "tusuk" && !d.sal)) { const p = d.jr.titik(0), q = d.T.cari(p[0], p[1]); if (!q) return; const r = d.terhadapLuka(q); if (r.jarak > 16) return; const s = A.keLayar([p[0], p[1], 0]); this.label(`${r.jarak.toFixed(1).replace(".", ",")} mm`, s[0] + (o.sentuh ? 16 : 18), s[1] - 24); }
		if (d.fase === "tarik" && d.aktif.length === 1 && !d.pangkal && d.pjgEkor < 75) { const s = A.keLayar(d.ujungEkor); this.label(`ekor ${(d.pjgEkor / 10).toFixed(1).replace(".", ",")} cm`, s[0] + 12, s[1] + 18, { warna: d.pjgEkor < 12 ? MERAH : d.pjgEkor <= 34 ? TEAL : "#fff" }); }
	}
	/** Pengukur tegangan di dekat simpul: longgar, pas, kencang. */
	tegangan(A: Adegan3, d: Dunia, teg: number) { if (d.fase !== "kencang" || !d.simpul) return; const s = A.keLayar(d.K), g = this.g, w = 108, x = jepit(s[0] - w / 2, 8, this.w - w - 8), y = jepit(s[1] + 34, 20, this.h - 30), mk = 1.9 * (d.o.kaliTeg ?? 1), f = (v: number) => x + jepit(v / mk, 0, 1) * w; g.beginPath(); g.roundRect(x - 6, y - 7, w + 12, 20, 8); g.fillStyle = GELAP; g.fill(); const Z: [number, number, string][] = [[0, teg * .72, "#6b8794"], [teg * .72, d.batasT, "#35c9a5"], [d.batasT, mk, "#e5644f"]]; for (const [a, b, c] of Z) { g.fillStyle = c; g.fillRect(f(a) + .5, y, f(b) - f(a) - 1, 6); } g.beginPath(); g.moveTo(f(d.tarik), y - 3); g.lineTo(f(d.tarik) - 4.5, y - 9); g.lineTo(f(d.tarik) + 4.5, y - 9); g.closePath(); g.fillStyle = "#fff"; g.fill(); }
	/** Jari, titik kerja, dan hitungan tahan untuk layar sentuh. */
	jari(j: V2, u: V2, tahan: number) { const g = this.g; g.beginPath(); g.moveTo(j[0], j[1] - 20); g.lineTo(u[0], u[1] + 6); g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 1.5; g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]); if (tahan > 0 && tahan < 1) { g.beginPath(); g.arc(u[0], u[1], 15, -Math.PI / 2, -Math.PI / 2 + tahan * Math.PI * 2); this.garis(PUTIH, 3); } }
	/** Penanda bernomor untuk kesalahan. */
	tanda(A: Adegan3, L: (Tanda & { no: number; pilih?: boolean })[]) { const g = this.g; for (const x of L) { const q = A.keLayar([x.p[0], x.p[1], x.p[2] + .5]), y = q[1] - 26; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], y + 10); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(q[0], y, 11, 0, 7); g.fillStyle = x.pilih ? "#e5644f" : "#1c2f36"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#fff"; g.font = FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(x.no), q[0], y + .5); g.textAlign = "start"; if (x.pilih) this.label(x.k, q[0] + 16, y); } }
	/** Jejak gerak ujung jarum yang diharapkan dan yang dilakukan. */
	jejak(A: Adegan3, P: V3[], warna: string) { if (P.length < 2) return; this.jalan(A, P); this.garis(warna, 2, false); }
}

/** Potongan melintang searah gerak jarum: permukaan, celah, lapisan, jarum, dan benang diambil dari simulasi. */
export function potongan(cv: HTMLCanvasElement, d: Dunia, dpr = Math.min(2, window.devicePixelRatio || 1)) {
	const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } const g = cv.getContext("2d")!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
	const c = d.sal ?? d.aktif[d.aktif.length - 1] ?? d.jahitan[d.jahitan.length - 1]?.sal[0], T = d.T; let C: V2, u: V2; if (c) { const a = d.posLubang(c, false), b = c.keluar ? d.posLubang(c, true) : ([a[0] + Math.cos(d.az) * 10, a[1] + Math.sin(d.az) * 10, 0] as V3), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; C = c.keluar ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [a[0] + u[0] * 6.5, a[1] + u[1] * 6.5]; } else { const p = d.jr.titik(0); u = [Math.cos(d.az), Math.sin(d.az)]; C = [p[0] + u[0] * 6.5, p[1] + u[1] * 6.5]; }
	const L = 15, k = w / (L * 2), y0 = h * .36, X = (l: number) => w / 2 + l * k, Y = (z: number) => y0 - z * k, n = 120, A: (number | null)[] = []; for (let i = 0; i <= n; i++) { const l = -L + (2 * L * i) / n, q = T.cari(C[0] + u[0] * l, C[1] + u[1] * l); A.push(q ? T.zPermukaan(q) : null); }
	g.fillStyle = "#17313a"; g.fillRect(0, 0, w, h); const ruas: [number, number][] = []; let s = -1; for (let i = 0; i <= n + 1; i++) { const ada = i <= n && A[i] !== null; if (ada && s < 0) s = i; if (!ada && s >= 0) { ruas.push([s, i - 1]); s = -1; } } const lx = (i: number) => X(-L + (2 * L * i) / n); g.fillStyle = "#8d3a36"; g.fillRect(0, Y(-TEBAL2 + .9), w, h);
	for (const [a, b] of ruas) for (const [z1, z2, w1] of [[0, .45, "#c98f72"], [.45, TEBAL1, "#eeb9a4"], [TEBAL1, 8.1, "#f3cf7e"], [8.1, 12, "#9d4540"]] as [number, number, string][]) { g.beginPath(); for (let i = a; i <= b; i++) { const z = (A[i] ?? 0) * (z1 > 3 ? .5 : 1) - z1; if (i === a) g.moveTo(lx(i), Y(z)); else g.lineTo(lx(i), Y(z)); } for (let i = b; i >= a; i--) g.lineTo(lx(i), Y((A[i] ?? 0) * (z2 > 3 ? .5 : 1) - z2)); g.closePath(); g.fillStyle = w1; g.fill(); }
	const pr = (p: V3): [number, number, number] => { const x = p[0] - C[0], y = p[1] - C[1]; return [x * u[0] + y * u[1], p[2], Math.abs(-x * u[1] + y * u[0])]; }, gb = (P: V3[], warna: string, t: number) => { g.beginPath(); let on = false; for (const p of P) { const q = pr(p); if (q[2] > 5) { on = false; continue; } if (on) g.lineTo(X(q[0]), Y(q[1])); else g.moveTo(X(q[0]), Y(q[1])); on = true; } g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = warna; g.lineWidth = t; g.stroke(); };
	const J = [...d.jahitan.flatMap((j) => j.sal), ...d.aktif]; for (const q of J) gb(q.P.map((p) => T.posisi(p, [0, 0, 0])), "#26479e", 2.4); if (d.jarumDi !== "baki") { const P: V3[] = []; for (let i = 0; i <= 26; i++) P.push(d.jr.titik((d.jr.L * i) / 26)); gb(P, "#20323a", 4.4); gb(P, "#e8eef2", 2.6); }
	if (c) for (const [kl, lb] of [[false, c.masuk], [true, c.keluar]] as const) { if (!lb || lb.j !== "kulit") continue; const q = pr(d.posLubang(c, kl)); g.font = FONT.replace("12px", "11px"); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(`${lb.jarak.toFixed(1).replace(".", ",")} mm`, jepit(X(q[0]), 24, w - 24), Math.max(12, Y(q[1]) - 12)); g.textAlign = "start"; }
	void D2R;
}
