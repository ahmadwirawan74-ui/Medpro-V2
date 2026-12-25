/**
 * Panggung pemeriksaan: satu kanvas piksel yang menampung stasiun (mata, paru, lengan, …).
 * Skala selalu bilangan bulat dalam piksel layar supaya gambar tetap tajam di desktop dan ponsel.
 * Semua sasaran juga tersedia sebagai tombol biasa, jadi gerakan presisi tidak wajib.
 */
import type { Encounter } from "./encounter";
import { gambarAlat, type IdAlat } from "./seni/alat";
import type { Suara } from "./suara";
import type { IdStasiun, NamaMimik, StatusCatat } from "./tipe";

export interface Sasaran { id: string; n: string; x: number; y: number; /** sudah diperiksa */ ok?: boolean; /** perlu menahan (detik), mis. mendengar satu napas penuh */ tahan?: number }
export interface Lingkup {
	e: Encounter; p: Panggung; s: Suara; belajar: () => boolean; /** kurangi gerak sesuai setelan perangkat */ tenang: () => boolean;
	/** pindah ke stasiun lain, dan status tiap stasiun */ buka: (id: IdStasiun) => void; status: (id: IdStasiun) => StatusCatat | null;
	/** catat tindakan; d.nyeri bila menyakiti */ aksi: (id: string, d?: Record<string, unknown>) => boolean; /** ucapan singkat pasien di panggung */ kata: (t: string, m?: NamaMimik) => void; /** petunjuk untuk pemain */ info: (t: string, jenis?: "baik" | "awas") => void; ukur: (id: string, v: number[], sah?: boolean, teknik?: string[]) => void; /** bangun ulang kendali dan formulir */ segar: () => void; getar: (ms: number) => void; /** 1 = waktu nyata, 2 = dipercepat */ laju: () => number; /** tampilkan ucapan pasien yang harus ditanggapi */ kejutan: (id: string) => void;
}
export interface Stasiun {
	w: number; h: number; alat: IdAlat[]; awal?: IdAlat | null; latar?: string; gambar(g: CanvasRenderingContext2D, dt: number, t: number): void;
	sasaran?(): Sasaran[]; turun?(x: number, y: number): void; gerak?(x: number, y: number): void; naik?(x: number, y: number): void; ganti?(a: IdAlat | null): void; kendali?(el: HTMLElement): void; tutup?(): void; /** stasiun menggambar alatnya sendiri di titik penunjuk */ alatSendiri?: boolean; petunjuk?: string;
}
/** Letak ujung kerja tiap alat pada gambar 48×48. */
const UJUNG: Partial<Record<IdAlat, [number, number]>> = { penlight: [50, -2], spatel: [11, 37], termometer: [38, 11], otoskop: [44, 20], oftalmoskop: [26, 17], palu: [17, 13], kapas: [38, 10], garputala: [15, 42], stetoskop: [36, 38], tangan: [20, 8], monofilamen: [40, 12], oksimeter: [42, 30], tensi: [16, 30], tensidigital: [16, 30], meteran: [30, 32], stopwatch: [24, 24] };

export class Panggung {
	readonly c: HTMLCanvasElement; private g: CanvasRenderingContext2D; st: Stasiun | null = null; alat: IdAlat | null = null; /** posisi penunjuk dalam piksel logis */ x = -99; y = -99; ditekan = false; sentuh = false; dalam = false; z = 1; ox = 0; oy = 0; private k = 1; private raf = 0; private ro: ResizeObserver; private T = 0; private akhir = 0; private jari = new Map<number, [number, number]>(); private cubit = 0; private tengah: [number, number] = [0, 0]; private geser: [number, number] | null = null; lensa = true; jeda = false; fps = 30; private lepas: (() => void)[] = [];
	constructor(readonly wadah: HTMLElement) {
		this.c = document.createElement("canvas"); this.c.className = "rs-panggung"; this.c.tabIndex = 0; this.c.setAttribute("role", "application"); wadah.appendChild(this.c); this.g = this.c.getContext("2d")!; this.ro = new ResizeObserver(() => this.ukurUlang()); this.ro.observe(wadah);
		const d = <K extends keyof HTMLElementEventMap>(n: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => { this.c.addEventListener(n, f as EventListener, o); this.lepas.push(() => this.c.removeEventListener(n, f as EventListener, o)); };
		d("pointerdown", (e) => { e.preventDefault(); this.c.focus({ preventScroll: true }); try { this.c.setPointerCapture(e.pointerId); } catch { /* penunjuk buatan */ } this.jari.set(e.pointerId, [e.clientX, e.clientY]); this.sentuh = e.pointerType === "touch"; if (this.jari.size === 2) { if (this.ditekan) { this.ditekan = false; this.st?.naik?.(this.x, this.y); } this.cubit = this.rentang(); this.tengah = this.pusat(); return; } if (e.button === 1 || e.button === 2) { this.geser = [e.clientX, e.clientY]; return; } this.letak(e.clientX, e.clientY); this.dalam = true; this.ditekan = true; this.st?.turun?.(this.x, this.y); });
		d("pointermove", (e) => { if (this.jari.has(e.pointerId)) this.jari.set(e.pointerId, [e.clientX, e.clientY]); if (this.jari.size === 2 && this.cubit) { const r = this.rentang(), q = this.pusat(), b = this.c.getBoundingClientRect(), s = this.st; if (s && b.width) { const X = this.ox + ((q[0] - b.left) / b.width) * (s.w / this.z), Y = this.oy + ((q[1] - b.top) / b.height) * (s.h / this.z); this.perbesar(this.z * (r / this.cubit), X, Y); this.ox -= ((q[0] - this.tengah[0]) / b.width) * (s.w / this.z); this.oy -= ((q[1] - this.tengah[1]) / b.height) * (s.h / this.z); this.batas(); } this.cubit = r; this.tengah = q; return; } if (this.geser) { const q = this.k * this.z / (window.devicePixelRatio || 1); this.ox -= (e.clientX - this.geser[0]) / q; this.oy -= (e.clientY - this.geser[1]) / q; this.geser = [e.clientX, e.clientY]; this.batas(); return; } this.letak(e.clientX, e.clientY); this.dalam = true; this.st?.gerak?.(this.x, this.y); });
		const lepas = (e: PointerEvent) => { this.jari.delete(e.pointerId); this.cubit = 0; if (this.geser) { this.geser = null; return; } if (this.ditekan) { this.ditekan = false; this.st?.naik?.(this.x, this.y); } if (e.pointerType === "touch" && !this.st?.alatSendiri) this.dalam = false; }; d("pointerup", lepas); d("pointercancel", lepas); d("pointerleave", (e) => { if (!this.ditekan && e.pointerType !== "touch") this.dalam = false; }); d("contextmenu", (e) => e.preventDefault());
		d("wheel", (e) => { e.preventDefault(); this.letak(e.clientX, e.clientY); this.perbesar(this.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), this.x, this.y); }, { passive: false });
		d("keydown", (e) => { const s = e.shiftKey ? 12 : 4, m = ({ ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] } as Record<string, number[]>)[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); if (!this.dalam) { this.x = (this.st?.w ?? 320) / 2; this.y = (this.st?.h ?? 240) / 2; } this.dalam = true; this.x += m[0]; this.y += m[1]; this.st?.gerak?.(this.x, this.y); } else if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); e.stopPropagation(); this.dalam = true; this.ditekan = true; this.st?.turun?.(this.x, this.y); } });
		d("keyup", (e) => { if ((e.key === " " || e.key === "Enter") && this.ditekan) { this.ditekan = false; this.st?.naik?.(this.x, this.y); } }); this.jalan();
	}
	/** Titik tengah dua jari (piksel layar): pusat perbesaran, dan geserannya menggeser gambar. */
	private pusat(): [number, number] { const [a, b] = [...this.jari.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
	private rentang() { const [a, b] = [...this.jari.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
	private letak(cx: number, cy: number) { const r = this.c.getBoundingClientRect(), s = this.st; if (!s || !r.width) return; this.x = this.ox + ((cx - r.left) / r.width) * (s.w / this.z); this.y = this.oy + ((cy - r.top) / r.height) * (s.h / this.z); }
	/** Letakkan penunjuk dari luar kanvas (menyeret alat dari baki). */
	dariLayar(cx: number, cy: number): boolean { const r = this.c.getBoundingClientRect(); if (cx < r.left || cy < r.top || cx > r.right || cy > r.bottom) { this.dalam = false; return false; } this.letak(cx, cy); this.dalam = true; return true; }
	perbesar(z: number, x = this.ox + (this.st?.w ?? 0) / this.z / 2, y = this.oy + (this.st?.h ?? 0) / this.z / 2) { const s = this.st; if (!s) return; const b = Math.max(1, Math.min(3, z)), fx = (x - this.ox) * this.z, fy = (y - this.oy) * this.z; this.z = b; this.ox = x - fx / b; this.oy = y - fy / b; this.batas(); }
	private batas() { const s = this.st; if (!s) return; this.ox = Math.max(0, Math.min(s.w - s.w / this.z, this.ox)); this.oy = Math.max(0, Math.min(s.h - s.h / this.z, this.oy)); }
	ukurUlang() {
		const s = this.st, dpr = window.devicePixelRatio || 1; if (!s) return; const w = this.wadah.clientWidth, h = this.wadah.clientHeight; if (w < 8 || h < 8) return; const pas = Math.min((w * dpr) / s.w, (h * dpr) / s.h);
		// skala bulat bila memungkinkan; di layar kecil berkerapatan rendah, gambar 2× diperkecil halus agar tidak terlalu mungil
		let k = Math.max(1, Math.floor(pas + 0.001)), f = 1; if (pas < 1) f = pas; else if (k < 4 && pas / k > 1.1) { k += 1; f = pas / k; } this.k = k; this.c.width = s.w * k; this.c.height = s.h * k; this.c.classList.toggle("halus", f !== 1); this.c.style.width = `${(s.w * k * f) / dpr}px`; this.c.style.height = `${(s.h * k * f) / dpr}px`;
	}
	pakai(s: Stasiun, alat?: IdAlat | null) { this.st?.tutup?.(); this.st = s; this.z = 1; this.ox = this.oy = 0; this.ditekan = false; this.dalam = false; this.alat = alat !== undefined ? alat : s.awal ?? null; s.ganti?.(this.alat); this.c.setAttribute("aria-label", s.petunjuk ?? "Panggung pemeriksaan"); this.ukurUlang(); }
	pilih(a: IdAlat | null) { this.alat = a; this.st?.ganti?.(a); }
	/** Jalankan satu sentuhan pada sasaran, untuk tombol bantu dan pengujian. */
	arahkan(q: Sasaran) { this.x = q.x; this.y = q.y; this.dalam = true; this.sentuh = false; if (this.z > 1) { this.ox = q.x - this.st!.w / this.z / 2; this.oy = q.y - this.st!.h / this.z / 2; this.batas(); } this.ditekan = true; this.st?.turun?.(q.x, q.y); window.setTimeout(() => { if (!this.ditekan) return; this.ditekan = false; this.st?.naik?.(q.x, q.y); }, Math.max(120, (q.tahan ?? 0) * 1000)); }
	private jalan = () => { this.raf = window.requestAnimationFrame(this.jalan); const n = performance.now(); if (n - this.akhir < 1000 / this.fps - 4) return; const dt = Math.min(0.1, (n - this.akhir) / 1000 || 0.033); this.akhir = n; if (!this.st || this.jeda || !this.c.isConnected || document.hidden) return; this.T += dt; this.lukis(dt); };
	lukis(dt = 0) {
		const s = this.st; if (!s) return; const g = this.g, K = this.k * this.z; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; if (s.latar) { g.fillStyle = s.latar; g.fillRect(0, 0, this.c.width, this.c.height); } g.setTransform(K, 0, 0, K, -Math.round(this.ox * K), -Math.round(this.oy * K)); s.gambar(g, dt, this.T);
		if (this.alat && this.dalam && !s.alatSendiri) { const im = gambarAlat(this.alat), u = UJUNG[this.alat] ?? [24, 24]; g.drawImage(im, Math.round(this.x - u[0]), Math.round(this.y - u[1] + (this.ditekan ? 1 : 0))); }
		if (this.sentuh && this.ditekan && this.lensa && this.dalam) this.kacaPembesar();
	}
	/** Kaca pembesar di atas jari, karena jari menutupi titik yang disentuh. */
	private kacaPembesar() { const g = this.g, K = this.k * this.z, r = 26 * this.k, cx = (this.x - this.ox) * K, cy = (this.y - this.oy) * K, kiri = cx < this.c.width / 2, X = kiri ? this.c.width - r - 6 * this.k : r + 6 * this.k, Y = r + 6 * this.k; g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.clip(); const q = r / 1.7; g.drawImage(this.c, cx - q, cy - q, q * 2, q * 2, X - r, Y - r, r * 2, r * 2); g.restore(); g.lineWidth = 2 * this.k; g.strokeStyle = "#2a1a16"; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); g.lineWidth = this.k; g.strokeStyle = "#f4cf6a"; g.beginPath(); g.arc(X, Y, r - 1.5 * this.k, 0, 7); g.stroke(); }
	hancurkan() { window.cancelAnimationFrame(this.raf); this.ro.disconnect(); for (const f of this.lepas) f(); this.st?.tutup?.(); this.st = null; this.c.width = this.c.height = 1; this.c.remove(); }
}
