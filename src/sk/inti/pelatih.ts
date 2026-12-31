/**
 * Surgical Skills Lab — pelatih berbasis aturan: mencocokkan keadaan dunia dengan rencana teknik, lalu menentukan sasaran, petunjuk, dan perintah berikutnya.
 * Tidak memakai model AI. Semua kalimat berasal dari rencana dan ukuran yang benar-benar ada di simulasi.
 */
import { satuan2, type V2, type V3 } from "./angka";
import type { Dunia } from "./dunia";
import { Pemandu } from "./pemandu";
import { padaGaris } from "./luka";
import type { Gigit, LangkahR, Rencana } from "./teknik";

export type AksiUi = "ikat" | "potong" | "potongEkor" | "gigit" | "lepas" | "nilai" | "benang";
export interface Arahan {
	/** kalimat utama dan penjelasannya */ t: string; s: string; /** perintah yang disarankan sekarang */ aksi?: AksiUi; /** peringatan */ awas?: boolean;
	/** penanda di adegan */ masuk?: V3; keluar?: V3; lintas?: V3[]; ketuk?: V3; panah?: { a: V3; b: V3 }[]; putar?: { c: V2; r: number; a: 1 | -1; n: number; kini: number; z: number }; potong?: V3;
	/** bagian langkah: 0 masuk, 1 keluar, 2 tarik, 3 ikat, 4 potong */ b: number;
}
export const BAGIAN = ["Masuk", "Keluar", "Tarik", "Ikat", "Potong"];

export class Pelatih {
	/** lilitan yang jumlahnya sudah cukup; petunjuknya tidak berkedip saat needle holder bergeser menjemput ekor */ private sedia = "";
	/** langkah rencana yang sedang dikerjakan */ i = 0; private ik = 0; /** lilitan sejak mulai mengikat */ private nl = 0; private siapKirim = -1;
	constructor(public d: Dunia, readonly R: Rencana) { this.hitung(); }
	/** Hitung ulang dari seluruh kejadian; dipakai sesudah lompat, urungkan, atau berganti dunia. */
	hitung(d = this.d) { this.d = d; this.i = this.ik = this.nl = 0; this.siapKirim = -1; this.segar(); }
	get kini(): LangkahR | null { return this.R.langkah[this.i] ?? null; }
	get selesai() { return this.i >= this.R.langkah.length; }
	get jahitanKe() { return Math.min(this.R.n, (this.kini?.j ?? this.R.n - 1) + 1); }
	/** Cocokkan kejadian baru dengan rencana. */
	segar() {
		const K = this.d.kejadian, L = this.R.langkah; for (; this.ik < K.length; this.ik++) { const e = K[this.ik], l = L[this.i]; if (!l) { this.ik = K.length; break; }
			if (e.j === "tembus" && l.a === "gigit") this.i++; else if (e.j === "tembus" && l.a !== "gigit") { /* gigitan tambahan di luar rencana: tidak menggeser rencana */ } else if (e.j === "lilitan") { this.nl++; if (l.a === "ikat" && this.nl >= l.lilit.length) this.i++; } else if (e.j === "potong") { this.nl = 0; let k = this.i; while (k < L.length && L[k].a !== "potong") k++; if (k < L.length) this.i = k + 1; } }
	}
	/** Perintah gaya jarum yang perlu dikirim ke dunia sebelum gigitan rencana, atau null bila sudah sesuai. */
	siapkan(): string | null { const l = this.kini; if (!l || l.a !== "gigit" || this.d.fase !== "siap" || this.d.sal || this.siapKirim === this.i) return null; this.siapKirim = this.i; return Pemandu.aksiGaya(this.d, l.g); }
	perluGaya() { this.siapKirim = -1; }
	private sasaranGigit(G: Gigit): Pick<Arahan, "masuk" | "keluar" | "lintas"> {
		const d = this.d, a = Pemandu.mulai(d, G), O: V3[] = []; let b: V3; if (G.g === "tegak") { const q = padaGaris(d.luka[G.w], G.s2); b = G.v2 ? d.titikJarak(G.w, G.s2, G.v2) : [q.p[0], q.p[1], -.4]; } else if (G.g === "datar") { const q = padaGaris(d.luka[G.w], G.s2), s = G.sisi ?? 1; b = [q.p[0] - q.t[1] * s * .35, q.p[1] + q.t[0] * s * .35, -1]; } else if (G.g === "luar") b = d.titikJarak(G.w, G.s2, G.v2); else { const u = Pemandu.arah(d, G); b = [a[0] + u[0] * 2.6, a[1] + u[1] * 2.6, -1]; }
		for (let i = 0; i <= 12; i++) { const t = i / 12, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, q = d.T.cari(x, y); O.push([x, y, q ? d.T.zPermukaan(q) + .1 : Math.min(a[2], b[2])]); } return { masuk: a, keluar: b, lintas: O };
	}
	/** Petunjuk untuk keadaan sekarang. */
	arahan(): Arahan {
		const d = this.d, l = this.kini, sentuh = this.sentuh; if (!l) return { b: 4, t: "Semua jahitan rencana selesai", s: "Periksa hasilnya dari dekat, lalu nilai.", aksi: "nilai" };
		if (d.fase === "potong") { const u = satuan2(d.arahUjung), n = l.a === "potong" ? l.l : 6, P: V3 = [d.K[0] + u[0] * n, d.K[1] + u[1] * n, d.K[2] + 2]; return { b: 4, t: "Potong ujung benang", s: `Letakkan gunting sekitar ${n} mm dari simpul, lalu ${sentuh ? "ketuk" : "klik"}.${d.potongDi > 0 ? ` Sekarang ${d.potongDi.toFixed(1).replace(".", ",")} mm.` : ""}`, potong: P }; }
		if (d.fase === "lilit" || d.fase === "ambil" || d.fase === "kencang") return this.arahanIkat(l);
		if (d.fase === "tarik") {
			const c = d.aktif[d.aktif.length - 1], jel = !!d.pangkal, e = d.pjgEkor; if (!c) return { b: 2, t: "Benang terlepas", s: "Mulai lagi dari gigitan pertama.", awas: true, aksi: "gigit" };
			const G = this.terakhir(), H = d.posLubang(c, true), ar = G ? Pemandu.tarikan(d, G) : ([.6, .8] as V2), pn = [{ a: H, b: [H[0] + ar[0] * 26, H[1] + ar[1] * 26, H[2] + 10] as V3 }], lanjut = l.a === "gigit";
			if (!jel && d.aktif.length < 2 && e > d.o.remEkor + 9) return { b: 2, t: "Tarik benang sampai sisa ekornya pendek", s: `Sisakan 2–3 cm. Sekarang ${(e / 10).toFixed(1).replace(".", ",")} cm.`, panah: pn }; if (!jel && e < 12) return { b: 2, t: "Ekor terlalu pendek", s: "Benang bisa terlepas dari jaringan saat diikat. Urungkan, lalu tarik lebih sedikit.", awas: true, aksi: lanjut ? "gigit" : "ikat" };
			if (jel && G?.kait && c.kait !== true) return { b: 2, t: "Tarik menyilang lingkar sebelumnya", s: "Benang harus lewat di bawah lingkar supaya terkunci.", panah: pn, aksi: lanjut ? "gigit" : "ikat" };
			return lanjut ? { b: 2, t: "Lanjut ke gigitan berikutnya", s: l.g.k, aksi: "gigit", panah: jel ? pn : undefined } : { b: 2, t: jel ? "Ikat pada lingkar yang disisakan" : "Siap diikat", s: jel ? "Lingkar sebelum gigitan terakhir dipakai sebagai ekor." : `Ekor ${(e / 10).toFixed(1).replace(".", ",")} cm. Tekan Ikat untuk membuat lilitan.`, aksi: "ikat" };
		}
		const G = l.a === "gigit" ? l.g : this.terakhir(); if (!G) return { b: 0, t: "Mulai gigitan", s: "" }; const c = d.sal, S = this.sasaranGigit(G);
		if (d.jarumDi === "baki" && !d.beralih) return { b: 0, t: "Ambil jarum", s: `${sentuh ? "Sentuh" : "Klik"} jarum di sekitar dua pertiga panjangnya dari ujung.`, ketuk: d.jr.titik(d.jr.L * .68) };
		if (d.fase === "siap" || (d.fase === "tusuk" && !c)) { const tk = d.lekuk > .15; return { b: 0, t: tk ? "Tahan, kulit sedang tertekan" : G.t, s: tk ? "Jangan digeser dulu. Jarum masuk tegak lurus sampai kulit tembus." : `${G.k} ${sentuh ? "Tahan jari" : "Tekan dan tahan"} di penanda, lalu ${d.o.bantu || G.g !== "tegak" ? "geser mengikuti garis" : sentuh ? "putar roda di tepi layar" : "gulir roda tetikus"}.`, ...S }; }
		if (d.fase === "tusuk") { if (d.buntu) return { b: 1, t: "Rahang sudah menyentuh kulit", s: "Lepas jarumnya, lalu pegang lagi lebih ke belakang supaya putarannya bisa diselesaikan.", awas: true, aksi: "lepas" }; if (d.bisaAmbil && (G.henti || c?.keluar)) return { b: 1, t: "Ujung jarum sudah keluar", s: `Lepas, lalu ${sentuh ? "sentuh" : "tekan"} ujung jarum untuk mengambilnya.`, ketuk: d.jr.titik(Math.min(2, d.tampak * .5)) }; return { b: 1, t: d.o.bantu ? "Putar mengikuti lengkung jarum" : "Putar pergelangan", s: !d.o.bantu && G.g === "tegak" ? `${sentuh ? "Geser roda di tepi layar" : "Gulir roda tetikus sambil menekan, atau tahan D"}. Tangan yang bergeser tanpa memutar akan menyeret kulit.` : G.henti ? "Berhenti saat ujung tampak di celah luka." : G.g === "datar" ? "Jaga jarum tetap mendatar di dermis." : "Geser lurus ke penanda seberang. Jangan didorong ke samping.", ...S, masuk: undefined }; }
		if (d.fase === "lepas" && !d.bisaAmbil) return { b: 1, t: "Pegang jarum lebih ke belakang", s: `${sentuh ? "Sentuh" : "Klik"} badan jarum di sisi masuk, dekat pangkalnya.`, ketuk: d.jr.titik(d.jr.L * .82) }; if (d.fase === "lepas") return { b: 1, t: "Ambil ujung jarum", s: `${sentuh ? "Sentuh dan tahan" : "Tekan dan tahan"} ujung yang tampak.`, ketuk: d.jr.titik(Math.min(2, d.tampak * .5)) };
		if (d.fase === "cabut") { const u = Pemandu.arah(d, G), p = d.nh.p; return { b: 1, t: "Tarik jarum mengikuti lengkungnya", s: "Geser terus sampai seluruh jarum keluar.", panah: [{ a: p, b: [p[0] + u[0] * 18, p[1] + u[1] * 18, p[2] + 4] }] }; }
		return { b: 0, t: G.t, s: G.k, ...S };
	}
	/** dipakai untuk memilih kata "sentuh" atau "klik" */ sentuh = false;
	private terakhir(): Gigit | null { for (let k = this.i - 1; k >= 0; k--) { const l = this.R.langkah[k]; if (l.a === "gigit") return l.g; } return null; }
	private arahanIkat(l: LangkahR): Arahan {
		const d = this.d, k = d.fase === "kencang" && d.simpul && d.terbentukL ? d.simpul.L.length - 1 : (d.simpul?.L.length ?? 0), LL = l.a === "ikat" ? l.lilit : [2, 1, 1, 1], n = LL[Math.min(k, LL.length - 1)], pr = d.simpul?.L[k - 1], a = (pr ? -pr.a : 1) as 1 | -1, c = d.pusatLilit;
		if (d.fase === "lilit") { const W = Math.abs(d.W), kc = `${d.jahitan.length}|${k}`, cukup = W >= n - (this.sedia === kc ? .47 : .3), salah = W > .3 && pr && Math.sign(d.W) === pr.a; this.sedia = cukup ? kc : ""; if (k >= LL.length || l.a === "potong") return { b: 3, t: "Simpul cukup", s: "Rapikan bila perlu, lalu potong ujungnya.", aksi: l.a === "potong" && l.ekor ? "potongEkor" : "potong" }; if (cukup && !salah) return { b: 3, t: "Ambil ekor benang", s: `${this.sentuh ? "Sentuh" : "Tekan"} ujung ekor dengan needle holder.`, ketuk: d.ujungEkor }; return { b: 3, t: salah ? "Arah lilitan sama dengan sebelumnya" : `Lilitan ke-${k + 1}: ${n === 2 ? "dua kali" : "satu kali"}, ${a > 0 ? "berlawanan" : "searah"} jarum jam`, s: salah ? "Balik arah supaya simpulnya persegi dan tidak mudah lepas." : `Putar benang mengelilingi needle holder. Sekarang ${W.toFixed(1).replace(".", ",")} dari ${n}.`, awas: !!salah, putar: { c, r: 18, a, n, kini: W, z: 12 } }; }
		if (d.fase === "ambil") return { b: 3, t: "Ekor dijepit", s: "" };
		const sg = k % 2 ? 1 : -1, v = d.arahSimpul, u: V2 = [v[0] * sg, v[1] * sg], P: V3 = [c[0], c[1], 5], tg = d.tarik, T = this.R.teg; return { b: 3, t: d.terbentukL ? (tg > d.batasT ? "Terlalu kencang" : tg >= T * .72 ? "Pas. Lepas untuk mengunci lilitan" : "Kencangkan perlahan") : "Tarik ekor ke sisi yang ditunjuk", s: tg > d.batasT ? "Jaringan mulai memucat. Kendurkan sedikit." : k ? "Tarik sampai lilitan rata di atas simpul sebelumnya." : "Berhenti saat tepi luka saling bertemu.", awas: tg > d.batasT, panah: [{ a: [P[0] + u[0] * 5, P[1] + u[1] * 5, 5], b: [P[0] + u[0] * 24, P[1] + u[1] * 24, 10] }, { a: [P[0] - u[0] * 5, P[1] - u[1] * 5, 5], b: [P[0] - u[0] * 24, P[1] - u[1] * 24, 10] }] };
	}
}
