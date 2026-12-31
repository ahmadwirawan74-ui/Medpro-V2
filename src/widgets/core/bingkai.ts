/** Bingkai widget: kepala, badan, kaki sumber data, keadaan memuat dan galat, serta daur hidup. Semua widget lahir dan dibuang lewat sini. */
import { pasangWarna } from "../rupa/warna";
import { ikon10 } from "../../ui/ikon10";
import { dsPopover } from "../../ui/ds";
import { ikon } from "../../ui/art2";
import { ikon12 } from "../../ui/ikon12";
import { chubby } from "../../ui/art";
import { pasangIkon } from "../../ui/ikon-aman";
import type { HubView } from "../../hub-view";
import type { Setelan } from "./kinerja";
import { bingkaiBaru, bangun, tiapDetik, tiapMenit } from "./putaran";
import { reg } from "./daftar";
import { BelumSiap, saatSiap, siapkanAset, type NamaAset } from "../../paket-dasar";
import { UK, ukNyata, KOLOM, type Bentuk, type Butir, type Konteks, type Opsi, type Pegangan, type Sumber, type Widget10 } from "./tipe";

/** Yang disediakan halaman (atau galeri) untuk setiap widget. */
export interface Hal { hub: HubView; bentuk: Bentuk; akar: HTMLElement; gulir: HTMLElement; pratinjau: boolean; privat: () => boolean; hadir: () => boolean; set: () => Setelan; simpan: () => void; edit: () => boolean; menu: (p: Petak, dari: HTMLElement) => void }
/** Warna aksen dari palet MedPro. */
export const PALET: [string, string][] = [["#2f6fed", "Biru"], ["#0891b2", "Sian"], ["#0d9488", "Toska"], ["#16a34a", "Hijau"], ["#d97706", "Kuning tua"], ["#ea580c", "Jingga"], ["#e11d48", "Merah mawar"], ["#7c3aed", "Ungu"], ["#4f46e5", "Nila"], ["#64748b", "Abu"]];
export const lambang = (h: HTMLElement, w: Pick<Widget10, "ik" | "ig">, px = 22) => { const e = ikon10(w.ik) ?? ikon(w.ik) ?? ikon12(w.ik) ?? chubby(w.ik), s = h.createSpan({ cls: "mp-w10-ik", attr: { "aria-hidden": "true" } }); s.style.setProperty("--iz", px + "px"); if (e) s.appendChild(e); else pasangIkon(s, w.ig); return s; };
export const tombol = (h: HTMLElement, ic: string, t: string, on: (e: MouseEvent) => void, cls = "") => { const b = h.createEl("button", { cls: `mp-w10-ib ${cls}`.trim(), attr: { type: "button", title: t } }); pasangIkon(b, ic); b.createSpan({ cls: "mp-w10-sr", text: t }); b.onclick = (e) => { e.stopPropagation(); on(e); }; return b; };
const jamT = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`; };
const umur = (t: number) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "baru saja" : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.floor(m / 60)} jam lalu` : `${Math.floor(m / 1440)} hari lalu`; };
const KST: Record<Sumber["k"], string> = { daring: "Daring", luring: "Luring, memakai data tersimpan", tersimpan: "Data tersimpan", lama: "Data sudah lama", galat: "Gagal diperbarui", lokal: "Dihitung di perangkat ini" }, KJN: Record<NonNullable<Sumber["j"]>, string> = { aktual: "Data aktual", prakiraan: "Prakiraan", model: "Hasil model", historis: "Data historis", hitungan: "Hitungan" };

let antre: (() => void)[] = [], jalan = 0;
/** Gambar widget bertahap: beberapa per bingkai, sisanya menunggu supaya halaman langsung bisa dipakai. */
function giliran(f: () => void, serentak: number) { antre.push(f); if (jalan) return; const kerja = () => { const t0 = performance.now(); let n = 0; while (antre.length && n < serentak && performance.now() - t0 < 24) { const g = antre.shift()!; n++; try { g(); } catch (e) { console.error("MedPro widget", e); } } jalan = antre.length ? window.setTimeout(kerja, 16) : 0; }; jalan = window.setTimeout(kerja, 0); }

/** Judul untuk kartu yang sangat sempit: [dua kolom, empat kolom]. Judul buatan pengguna tidak disentuh. */
const PENDEK: Record<string, [string, string?]> = { sif: ["Shift"], instrumen: ["Alat", "Instruments"], kebun: ["Garden", "Garden"], uv: ["UV"], salat: ["Salat"], siaga: ["Siaga", "Siaga"], panas: ["Terasa"], sifnext: ["Jaga"], minum: ["Minum"], cincin: ["Cincin"], hati: ["Mood"], regang: ["Regang"], kartu: ["Kartu"], catatan: ["Catatan"] };
export class Petak {
	readonly el: HTMLElement; readonly isi: HTMLElement; private kp!: HTMLElement; private bd!: HTMLElement; private ft!: HTMLElement; private P: Pegangan | void = undefined; private L: (() => void)[] = []; private io: IntersectionObserver; private st: Sumber | null = null; private kunci = 0;
	tampak = false; mati = false; sudah = false; private pakaiT = 0; private sorot = false; private sampai = 0;
	constructor(readonly H: Hal, public b: Butir, induk: HTMLElement) {
		const el = (this.el = induk.createEl("section", { cls: "mp-w10-p", attr: { "data-i": b.i, "data-w": b.w } })); this.isi = el.createDiv("mp-w10-isi"); this.rangka(); const pakai = () => { this.pakaiT = Date.now(); this.sampai = this.pakaiT + 6000; bangun(); }; el.addEventListener("pointerenter", (e) => { if (e.pointerType === "touch") return; this.sorot = true; bangun(); }, { passive: true }); el.addEventListener("pointerleave", () => { this.sorot = false; }, { passive: true }); el.addEventListener("pointerdown", pakai, { passive: true, capture: true }); el.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") this.sampai = Date.now() + 6000; }, { passive: true, capture: true }); el.addEventListener("input", pakai, { passive: true, capture: true }); this.io = new IntersectionObserver((E) => { const v = E[E.length - 1].isIntersecting; if (v === this.tampak) return; this.tampak = v; if (v && !this.sudah) giliran(() => this.gambar(), this.H.set().serentak); else { try { (this.P as Pegangan | undefined)?.tampak?.(v); } catch { /* widget lama */ } if (v) bangun(); } }, { root: null, rootMargin: "160px 0px" }); this.io.observe(el);
	}
	/** Boleh bergerak: sedang disorot, atau baru saja disentuh atau berubah. Selain itu gambarnya diam supaya Beranda yang dibiarkan terbuka tidak membebani perangkat. */
	private aktif = () => this.sorot || Date.now() < this.sampai;
	/** Widget yang sedang tampil; pada tumpukan bergantung kartu aktif. */
	get w(): Widget10 | undefined { return reg().get(this.b.w === "tumpuk" ? this.b.k![this.b.a ?? 0].w : this.b.w); }
	get o(): Opsi { if (this.b.w === "tumpuk") return (this.b.k![this.b.a ?? 0].o ??= {}); return (this.b.o ??= {}); }
	private rangka() {
		const w = this.w, b = this.b, [kw, kh] = ukNyata(b.u, KOLOM[this.H.bentuk]); this.isi.empty(); this.el.className = `mp-w10-p is-${kw}x${kh} is-k${kw} is-b${kh}${w?.polos ? " is-polos" : ""}${b.w === "tumpuk" ? " is-tumpuk" : ""}${b.kunci ? " is-kunci" : ""}${b.semat ? " is-semat" : ""}${w?.lama ? " is-lama" : ""}${w?.peka ? " is-peka" : ""}${kh === 1 || kw === 1 ? " is-kecil" : ""}`; if (w) this.el.dataset.isi = w.id; else delete this.el.dataset.isi; /* dibaca gaya; tanpa ini gaya memakai :has() yang membuat seluruh halaman dihitung ulang setiap ada unsur baru */ pasangWarna(this.el, String(this.o._warna || w?.warna || "#2f6fed")); this.el.setAttribute("aria-label", w?.t ?? "Widget");
		this.kp = this.isi.createEl("header", { cls: "mp-w10-kp" }); if (w) { lambang(this.kp, w); const j = this.kp.createEl("h3", { cls: "jh", text: String(this.o._judul || w.jd || w.t) }), p = this.o._judul ? undefined : PENDEK[w.id]; if (p) { j.dataset.p = p[0]; if (p[1]) j.dataset.l = p[1]; } } this.kp.createDiv("mp-w10-ak"); if (!this.H.pratinjau) { const m = tombol(this.kp, "ellipsis", "Menu widget", () => this.H.menu(this, m), "is-menu"); }
		this.bd = this.isi.createDiv("mp-w10-bd"); this.ft = this.isi.createEl("footer", { cls: "mp-w10-ft" }); if (b.w === "tumpuk") this.titik(); this.muat();
	}
	private muat() { const s = this.bd.createDiv({ cls: "mp-w10-muat", attr: { "aria-hidden": "true" } }); for (let i = 0; i < 3; i++) s.createDiv(); }
	private titik() { const D = this.isi.createDiv({ cls: "mp-w10-ttk", attr: { role: "tablist" } }); this.b.k!.forEach((k, n) => { const x = D.createEl("button", { cls: n === (this.b.a ?? 0) ? "is-on" : "", attr: { type: "button", role: "tab", title: reg().get(k.w)?.t ?? k.w, "aria-selected": String(n === (this.b.a ?? 0)) } }); x.onclick = (e) => { e.stopPropagation(); this.ke(n); }; }); }
	/** Hal genting di kartu yang sedang tertutup ditandai pada titiknya, supaya tumpukan tidak menyembunyikan yang perlu ditinjau. */
	private bobot = (n: number) => { try { return reg().get(this.b.k![n].w)?.penting?.(this.H.hub) ?? .1; } catch { return 0; } };
	private tandai() { this.isi.querySelectorAll<HTMLElement>(".mp-w10-ttk button").forEach((x, n) => { const g = n !== (this.b.a ?? 0) && this.bobot(n) >= .9; x.toggleClass("is-gt", g); if (g) x.title = `${reg().get(this.b.k![n].w)?.t ?? ""}: perlu dilihat`; }); }
	/** Tampilkan kartu yang paling perlu dilihat sekarang, bila selisihnya berarti. */
	relevan(selisih = 0): number { const k = this.b.k; if (!k) return 0; let m = this.b.a ?? 0; const kini = this.bobot(m); let bs = kini; k.forEach((_x, n) => { const v = this.bobot(n); if (v > bs + (bs === kini ? selisih : 0)) { bs = v; m = n; } }); if (m !== (this.b.a ?? 0)) this.ke(m, false); return m; }
	/** Pindah kartu di dalam tumpukan. */
	ke(n: number, simpan = true) { const k = this.b.k; if (!k) return; const a = this.b.a ?? 0, m = (n + k.length) % k.length; if (m === a) return; this.b.a = m; this.lepasIsi(); this.sudah = false; this.rangka(); this.isi.addClass(m > a ? "is-dari-kanan" : "is-dari-kiri"); this.gambar(); if (simpan) this.H.simpan(); }
	/** Buat isi widget. Galat satu widget tidak menjatuhkan yang lain. */
	gambar() {
		if (this.mati || this.sudah) return; this.sudah = true; const w = this.w; this.bd.empty(); if (!w) { this.galat("Widget ini tidak lagi tersedia."); return; } const nomor = ++this.kunci, K = this.konteks(w, nomor);
		try { this.P = w.render(K); if (!this.bd.childElementCount && !w.lama) this.kosong(); } catch (e) { this.lepasIsi(); if (e instanceof BelumSiap) { this.tunggu(e.aset); return; } console.error("MedPro widget", w.id, e); this.galat(String((e as Error)?.message ?? e).slice(0, 140)); return; }
		const menit = Number(this.o._segar ?? w.segar ?? 0) * this.H.set().segar; if (menit > 0 && !this.H.pratinjau) { let akhir = Date.now(); this.L.push(tiapMenit((t) => { if (t - akhir >= menit * 6e4 - 500 || new Date(t).getHours() !== new Date(akhir).getHours()) { akhir = t; (this.P as Pegangan | undefined)?.segarkan?.(); } }, () => this.tampak && !this.mati)); }
		if (this.b.w === "tumpuk") this.pasangGeser();
	}
	private galat(t: string) { this.bd.empty(); const g = this.bd.createDiv("mp-w10-gl"); pasangIkon(g.createSpan(), "triangle-alert"); g.createEl("b", { text: "Widget ini gagal dimuat" }); g.createEl("small", { text: t }); const x = g.createEl("button", { text: "Muat lagi", attr: { type: "button" } }); x.onclick = () => this.ulang(); }
	/** Gambar widget ini belum ada di perangkat (baru dipasang lewat BRAT). Digambar ulang sendiri begitu berkasnya terbaca. */
	private tunggu(k: NamaAset) {
		const n = this.kunci, masih = () => !this.mati && this.kunci === n; let s: HTMLElement | null = null, j: HTMLElement | null = null, d: HTMLElement | null = null; this.bd.empty(); this.muat();
		/* membaca dari folder plugin hanya sekejap; keterangannya baru tampil bila menunggu lebih lama */ const tulis = () => { if (d || !masih()) return; this.bd.empty(); d = this.bd.createDiv("mp-w10-gl is-tunggu"); pasangIkon(d.createSpan(), "download"); j = d.createEl("b", { text: "Menyiapkan gambar" }); s = d.createEl("small", { text: "Sekali saja. Setelah itu bisa dipakai tanpa internet." }); }, jam = window.setTimeout(tulis, 450); this.L.push(() => window.clearTimeout(jam), saatSiap(k, () => { if (masih()) this.ulang(); }));
		void siapkanAset(this.H.hub.plugin, k).then((ok) => { window.clearTimeout(jam); if (!masih()) return; if (ok) { this.ulang(); return; } tulis(); j?.setText("Gambar belum terunduh"); s?.setText("Periksa internet, lalu coba lagi."); const x = d?.createEl("button", { text: "Coba lagi", attr: { type: "button" } }); if (x) x.onclick = () => this.ulang(); });
	}
	private kosong() { this.bd.createDiv({ cls: "mp-w10-ks", text: "Belum ada isi" }); }
	private konteks(w: Widget10, nomor: number): Konteks {
		const H = this.H, [kw, kh] = ukNyata(this.b.u, KOLOM[H.bentuk]), hidup = () => !this.mati && this.kunci === nomor && this.el.isConnected, tampak = () => hidup() && this.tampak && !(H.edit() && !H.pratinjau && document.body.hasClass("mp-w10-seret")), L = this.L;
		const gerak = (): 0 | 1 | 2 => { const g = this.o._gerak; const s = H.set().gerak; return g === "mati" ? 0 : g === "halus" ? (Math.min(1, s) as 0 | 1) : s; };
		return { hub: H.hub, id: this.b.i, el: this.bd, aksi: this.kp.querySelector(".mp-w10-ak")!, judul: (t) => { if (!this.o._judul) this.kp.querySelector("h3")?.setText(t); }, w: kw, h: kh, uk: this.b.u, bentuk: H.bentuk, pratinjau: H.pratinjau, gelap: () => H.hub.contentEl.hasClass("is-dark") || H.akar.closest(".is-dark") !== null, o: this.o,
			atur: (p, ulang = false) => { Object.assign(this.o, p); if (!H.pratinjau) H.simpan(); if (ulang) this.ulang(); }, privat: H.privat, hadir: H.hadir, gerak, fps: () => (gerak() === 0 ? 1 : gerak() === 1 ? Math.min(12, H.set().fps) : H.set().fps), dpr: () => Math.min(H.set().dpr, window.devicePixelRatio || 1), partikel: () => (gerak() ? H.set().partikel : 0),
			ukur: (f) => { let a = -1, b = -1; const ro = new ResizeObserver(() => { const W = this.bd.clientWidth, T = this.bd.clientHeight; if (!hidup() || !W || !T || (W === a && T === b)) return; a = W; b = T; f(W, T); }); ro.observe(this.bd); L.push(() => ro.disconnect()); },
			detik: (f) => { L.push(tiapDetik(f, tampak)); }, menit: (f) => { L.push(tiapMenit(f, tampak)); }, putar: (f, fps) => { let terus: boolean | (() => boolean) = false; const mau = () => (typeof terus === "function" ? terus() : terus), lahir = Date.now(), b = bingkaiBaru(f, Math.min(fps ?? 60, gerak() === 1 ? Math.min(12, H.set().fps) : H.set().fps), () => tampak() && gerak() > 0 && (mau() || !!H.set().terus || this.aktif()), () => tampak() && gerak() > 0); L.push(() => b.buang()); return { ...b, jalan: (t: boolean | (() => boolean) = false) => { terus = t; /* dijalankan karena isinya berubah, bukan karena baru digambar: beri waktu menyelesaikan geraknya */ if (Date.now() - lahir > 800) this.sampai = Math.max(this.sampai, Date.now() + 1500); b.jalan(); } }; },
			sumber: (s) => { this.st = s; this.gambarKaki(); }, dengar: (t, e, f, o) => { t.addEventListener(e as string, f as EventListener, o); L.push(() => t.removeEventListener(e as string, f as EventListener, o)); }, lepas: (f) => { L.push(f); }, ulang: () => { if (hidup()) this.ulang(); }, hidup };
	}
	private gambarKaki() { const s = this.st, f = this.ft; f.empty(); this.el.toggleClass("ada-kaki", !!s); if (!s) return; const b = f.createEl("button", { cls: `is-${s.k}`, attr: { type: "button", title: `${KST[s.k]}. ${s.t ? `Diperbarui ${jamT(s.t)} (${umur(s.t)})` : ""}` } }); b.createEl("i"); b.createSpan({ text: s.n }); if (s.t) b.createEl("time", { text: jamT(s.t) }); if (s.k !== "daring" && s.k !== "lokal") b.createEl("em", { text: s.k === "luring" ? "luring" : s.k === "galat" ? "gagal" : s.k === "lama" ? "lama" : "tersimpan" }); b.onclick = (e) => { e.stopPropagation(); this.rincianSumber(b); }; }
	private rincianSumber(dari: HTMLElement) { const s = this.st; if (!s || this.H.pratinjau) return; dsPopover(this.H.hub.contentEl, dari, (p) => { p.addClass("mp-w10-src"); p.createEl("b", { text: s.n }); const d = p.createEl("dl"); for (const [k, v] of [["Keadaan", KST[s.k]], ["Jenis", s.j ? KJN[s.j] : ""], ["Diperbarui", s.t ? `${new Date(s.t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} (${umur(s.t)})` : ""], ["Catatan", s.pesan ?? ""]] as const) if (v) { d.createEl("dt", { text: k }); d.createEl("dd", { text: v }); } if (s.url) { const a = p.createEl("a", { text: "Buka sumber", href: s.url }); a.target = "_blank"; a.rel = "noopener"; } }, "mp-w10-pop"); }
	private pasangGeser() { let x0 = 0, y0 = 0, id = -1; const t = this.isi, mulai = (e: PointerEvent) => { if (e.pointerType === "mouse" || this.H.edit() || (e.target as HTMLElement).closest("[data-geser], input, select, textarea, canvas")) return; x0 = e.clientX; y0 = e.clientY; id = e.pointerId; }, akhir = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; const dx = e.clientX - x0; if (Math.abs(dx) > 48 && Math.abs(e.clientY - y0) < 40) this.ke((this.b.a ?? 0) + (dx < 0 ? 1 : -1)); }; t.addEventListener("pointerdown", mulai, { passive: true }); t.addEventListener("pointerup", akhir, { passive: true }); this.L.push(() => { t.removeEventListener("pointerdown", mulai); t.removeEventListener("pointerup", akhir); }); this.tandai(); this.L.push(tiapMenit(() => { this.tandai(); if (this.b.putar === -1 && !this.b.paku && !this.H.edit() && !this.el.matches(":hover, :focus-within")) this.relevan(.15); }, () => this.tampak && !this.mati)); const sek = this.b.paku ? 0 : this.b.putar ?? 0; if (sek > 0 && this.b.k!.length > 1) { let n = 0; this.L.push(tiapDetik(() => { if (this.H.edit() || this.el.matches(":hover, :focus-within")) { n = 0; return; } if (++n >= sek) { n = 0; this.ke((this.b.a ?? 0) + 1, false); } }, () => this.tampak && !this.mati)); } }
	/** Buang isi: penjadwal, pengamat, WebGL, dan pendengar ikut dilepas. */
	lepasIsi() { this.kunci++; try { (this.P as Pegangan | undefined)?.lepas?.(); } catch (e) { console.error("MedPro widget", e); } this.P = undefined; for (const f of this.L.splice(0)) { try { f(); } catch (e) { console.error("MedPro widget", e); } } this.st = null; }
	ulang() { if (this.mati) return; this.lepasIsi(); this.sudah = false; this.rangka(); this.gambar(); }
	/** Sedang dipakai: diketik, atau disentuh dalam lima menit terakhir. */
	get dipakai() { return this.el.matches(":focus-within") || Date.now() - this.pakaiT < 3e5; }
	/** Buat ulang karena hari atau temanya berganti; yang di luar layar menunggu sampai terlihat. */
	baru() { if (this.mati || !this.sudah) return; if (this.tampak) { this.ulang(); return; } this.lepasIsi(); this.sudah = false; this.rangka(); }
	segarkan() { const f = (this.P as Pegangan | undefined)?.segarkan; if (f) f(true); else this.ulang(); }
	get bisaSegar() { return !!(this.P as Pegangan | undefined)?.segarkan; }
	/** Terapkan ukuran baru; widget dibuat ulang karena isinya mengikuti ukuran. */
	ukuran(b: Butir) { const sama = b.u === this.b.u; this.b = b; if (!sama) { this.lepasIsi(); this.sudah = false; this.rangka(); if (this.tampak || this.H.pratinjau) giliran(() => this.gambar(), this.H.set().serentak); } else { this.el.toggleClass("is-kunci", !!b.kunci); this.el.toggleClass("is-semat", !!b.semat); } }
	buang() { if (this.mati) return; this.lepasIsi(); this.mati = true; this.io.disconnect(); this.el.remove(); }
}
export const namaUk = (b: Butir) => `${b.u.replace("x", "×")} ${UK[b.u][2]}`;
