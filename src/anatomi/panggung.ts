/**
 * Anatomy Lab — panggung 3D: kanvas, alat, dan pengaturan struktur yang tampil.
 * Panggung tidak tahu apa pun tentang materi atau latihan; bagian lain meminta tampilan lewat metode di sini.
 */
import { Platform } from "obsidian";
import type { HubView } from "../hub-view";
import { OBLIQUE_VIEWS, type Atlas3D, type Mutu } from "../anat3d-viewer";
import { COLOR_MODES, LIGHTS, type ColorMode, type LightPreset } from "../anat3d-look";
import { cleanEn, isFemale, latinOf, modelBounds, nameOf, objects, systems, type AObj } from "../anat3d-store";
import type { Ctx } from "../anat3/ctx";
import { boundsOf } from "../anat3/spec";
import { modelLama } from "./aset";
import { batasNyata } from "./batas";
import { addPinAt, clearRuler, exportImage, rulerCm, rulerTap, syncPins, T as TP } from "../anat3/tools";
import { seg } from "../ui/kit8";
import { dsMenuItem, dsPopover } from "../ui/ds";
import { saatLepas } from "../ui/lepas";
import { penampil } from "./mesin";
import { INTI_AWAL, REGIO, SISTEM, diBatang, diRegio, infoS, lapisanDari, sistemDari, type Sis } from "./sistem";
import { gbrS, namaK, namaS, namaU, polos, tekan, tik, warnaS } from "./tampil";
import { simpan, toko } from "./inti";

export type Alat = "" | "potong" | "kupas" | "urai" | "pudar" | "ukur" | "pin" | "hapus";
export interface Tampil { sis: Sis[]; reg: string; /** hanya dada, perut, dan panggul */ batang: boolean; sisi: "" | "l" | "r"; buang: Set<number>; paksa: Set<number>; pil: number[]; tembus: boolean; pudar: number; clip: "none" | "x" | "y" | "z"; ct: number; cb: boolean; lirisan: boolean; urai: number; kupas: number; sekitar: boolean; separuh: boolean; alat: Alat; label: boolean; kunci: boolean; penuh: boolean; bersih: boolean; banyak: boolean }
const awal = (): Tampil => ({ sis: [...INTI_AWAL], reg: "", batang: false, sisi: "", buang: new Set(), paksa: new Set(), pil: [], tembus: false, pudar: 0, clip: "none", ct: .5, cb: false, lirisan: true, urai: 0, kupas: 0, sekitar: false, separuh: false, alat: "", label: true, kunci: false, penuh: false, bersih: false, banyak: false });
/** Keadaan panggung bertahan selama Obsidian terbuka, jadi kembali ke halaman ini tidak mengulang dari awal. */
export let ST: Tampil = awal();
export const LATAR: [string, string, string][] = [["", "Ikut tema", ""], ["navy", "Biru tua", "radial-gradient(120% 90% at 50% 35%, #18243a 0%, #0c1320 70%)"], ["arang", "Arang", "radial-gradient(120% 90% at 50% 35%, #2a2d33 0%, #17191d 75%)"], ["abu", "Abu lembut", "radial-gradient(120% 90% at 50% 35%, #f1f2f4 0%, #dfe2e7 80%)"], ["putih", "Putih klinis", "#fbfcfd"]];
export const MUTU: [Mutu, string, string][] = [["auto", "Otomatis", "Menyesuaikan dengan kemampuan perangkat"], ["hemat", "Hemat daya", "Tanpa corak jaringan, resolusi 1x"], ["rendah", "Rendah", "Corak warna saja"], ["seimbang", "Seimbang", "Corak penuh, resolusi sedang"], ["tinggi", "Tinggi", "Corak penuh, resolusi 2x"], ["ultra", "Ultra", "Resolusi 3x, untuk PC dengan kartu grafis"]];
const ARAH: Record<string, Parameters<Atlas3D["view"]>[0]> = { kp: "al-ka", tk: "al-ka", wj: "depan", ok: "al-ki", lh: "al-ka", td: "depan", ab: "depan", pv: "depan", pg: "belakang", sp: "belakang", la: "depan", tg: "depan", tb: "depan", kk: "al-ka" };
const RUAS = /^(?:Atlas \(C1\)|Axis \(C2\)|Vertebra [CTL]\d+|Sacrum|Coccyx)$/;
interface Jepret { sis: Sis[]; reg: string; batang: boolean; sisi: Tampil["sisi"]; buang: number[]; paksa: number[]; tembus: boolean; pudar: number; separuh: boolean }

export class Panggung {
	readonly v = penampil(); readonly el: HTMLElement; readonly lb: HTMLElement; private bawah: HTMLElement; private bilah: HTMLElement; private aksiEl: HTMLElement; private alatEl: HTMLElement; private tipEl: HTMLElement; private toastEl: HTMLElement; private hintEl: HTMLElement; private catEl: HTMLElement; private muatEl: HTMLElement; private giz: HTMLElement;
	private tb: Record<string, HTMLButtonElement> = {}; private undo: Jepret[] = []; private redo: Jepret[] = []; private toastT = 0; private irisT = 0; private dalamSiap = false; private mati = false;
	/** Pengganti pemilihan biasa, dipakai latihan dan mode dari atlas lama. */ ketuk: ((o: AObj | null, ev: { x: number; y: number }) => void) | null = null;
	private rhs = false;
	/** Latihan sedang berjalan: nama tidak boleh muncul di mana pun, dan struktur yang ditanyakan disorot penuh. */
	get rahasia() { return this.rhs; } set rahasia(x: boolean) { this.rhs = x; this.v.setRona(x ? .8 : .1); }
	/** Aksi tambahan pada bilah struktur terpilih, diisi oleh halaman. */ aksiTambahan: ((h: HTMLElement, o: AObj) => void) | null = null;
	pinKetuk: ((id: string) => void) | null = null;
	/** Pembersih tampilan sementara seperti daerah perlekatan dan penanda. */ sementara: (() => void) | null = null;
	bersihSementara() { const f = this.sementara; this.sementara = null; f?.(); }
	constructor(readonly hub: HubView, h: HTMLElement, readonly o: { hp: boolean; pilih: (o: AObj | null) => void; ubah: () => void; penuh?: (on: boolean) => void; bukaLapisan?: () => void; /** konteks WebGL tidak kembali sendiri */ macet?: () => void }) {
		/* deretan tombol ponsel berada di sisi kanan */ penampil().tepi = o.hp ? 58 : 0; /* penampilnya dipakai bersama; geseran karena lembar bawah halaman sebelumnya tidak ikut terbawa */ penampil().setGeser(0, 0); const el = (this.el = h.createDiv({ cls: "mp-al-pg" })); el.tabIndex = -1; this.lb = el.createDiv("mp-a3-labels"); this.giz = el.createDiv("mp-al-giz"); this.catEl = el.createDiv({ cls: "mp-al-cat is-off" }); this.hintEl = el.createDiv({ cls: "mp-al-hint is-off" }); this.tipEl = el.createDiv({ cls: "mp-al-tip" }); this.toastEl = el.createDiv({ cls: "mp-al-toast", attr: { role: "status" } });
		this.bawah = el.createDiv("mp-al-bwh"); this.aksiEl = this.bawah.createDiv("mp-al-aksi is-off"); this.bilah = this.bawah.createDiv("mp-al-bil is-off"); this.alatEl = el.createDiv({ cls: "mp-al-alat", attr: { role: "toolbar", "aria-label": "Alat tampilan" } }); this.muatEl = el.createDiv({ cls: "mp-al-muat" }); this.muatEl.createDiv("mp-al-putar"); this.muatEl.createDiv({ cls: "tx", text: "Menyiapkan model" });
		this.gambarAlat(); this.gambarGiz(); this.latar(); this.sambung();
	}
	// ---------------------------------------------------------------- mulai
	/** Kanvas sudah terpasang dan sistem yang diminta sudah dimuat. */ siap = false;
	get st(): Tampil { return ST; }
	/** Pasang kanvas, muat sistem yang diminta satu per satu supaya layar tetap bergerak, lalu tampilkan. */
	async mulai(): Promise<void> {
		const v = this.v; if (!v.ok) { this.muatEl.addClass("is-off"); return; } if (isFemale()) { const b = modelBounds(); v.setBounds(b.min, b.max); } this.gaya(); v.attach(this.el, this.lb); v.labelText = (o) => (this.rahasia ? "" : this.namaL(o)); v.controls.enabled = !ST.kunci; v.labelOn = ST.label;
		const perlu = [...lapisanDari(ST.sis)]; for (const id of perlu) { if (this.mati || !this.el.isConnected) return; if (v.sys.has(id)) continue; const s = systems().find((x) => x.id === id); this.muatEl.querySelector(".tx")!.setText(`Menyiapkan ${s ? (SISTEM.find((q) => q.lap[0] === id)?.n ?? s.name).toLowerCase() : "model"}`); await new Promise((r) => window.setTimeout(r, 16)); v.ensureSys(id); }
		if (this.mati) return; v.onStatus = (t) => this.pulih3D(t); if (v.hilang) this.pulih3D("Memulihkan tampilan 3D"); this.terap(false); if (v.perluShader) { this.muatEl.querySelector(".tx")?.setText("Menyiapkan tampilan"); await v.siapkanShader(); if (this.mati || !this.el.isConnected) return; } this.pasangSorot(); if (ST.clip !== "none") v.setClip(ST.clip, ST.ct, ST.cb); this.muatEl.addClass("is-off"); this.siap = true; this.gambarBilah(); this.gambarAksi(); v.requestRender();
	}
	private macetT = 0;
	/** Kartu grafis bisa mengambil kembali kanvas. Biasanya kembali sendiri; bila tidak dalam lima detik, halaman membuat mesin baru. */
	private pulih3D(t: string) { window.clearTimeout(this.macetT); if (this.mati || !this.el.isConnected) return; const on = this.v.hilang; this.muatEl.toggleClass("is-off", !on); if (!on) return; this.muatEl.querySelector(".tx")!.setText(t); this.macetT = window.setTimeout(() => { if (!this.mati && this.el.isConnected && this.v.hilang) this.o.macet?.(); }, 5000); }
	/** Pesan yang menggantikan gambar bila tampilan 3D benar-benar tidak bisa kembali. */
	gagal(t: string, ulang: () => void, tanpa: () => void) { this.muatEl.empty(); this.muatEl.removeClass("is-off"); this.muatEl.addClass("is-gagal"); this.muatEl.createDiv({ cls: "tx", text: t }); const a = this.muatEl.createDiv("ak"); for (const [n, f] of [["Muat ulang tampilan 3D", ulang], ["Buka tanpa 3D", tanpa]] as [string, () => void][]) a.createEl("button", { cls: "mp-x-btn", text: n, attr: { type: "button" } }).onclick = f; }
	gaya() {
		const v = this.v, s = this.hub.plugin.data.settings, m = (s.anatLook as ColorMode) || "medis"; if (v.look.mode !== m) v.setLook({ mode: m, custom: v.look.custom }); const l = (s.anatLight as LightPreset) || "studio"; if (v.lightPreset !== l) v.setLighting(l); const ao = s.anatAO !== false; if (v.aoOn !== ao) v.setAO(ao); if (v.showHair !== !!s.anatHair) v.setHair(!!s.anatHair); const q = toko(this.hub).atur.mutu as Mutu; if (v.quality !== q) v.setQuality(q);
	}
	latar() { const s = this.hub.plugin.data.settings, b = LATAR.find((x) => x[0] === (s.anatBg ?? "")), c = b?.[2] || LIGHTS[(s.anatLight as LightPreset) || "studio"]?.bg || ""; if (c) this.el.style.setProperty("--al-latar", c); else this.el.style.removeProperty("--al-latar"); const g = /navy|arang/.test(s.anatBg ?? "") || (!s.anatBg && /gelap|kontras/.test(s.anatLight ?? "")); this.el.toggleClass("is-gelap", g); this.el.toggleClass("is-terang", !!c && !g); }
	private namaL(o: AObj) { const b = toko(this.hub).atur.bhs; return b === "la" ? latinOf(o.base) || cleanEn(o.base) : b === "en" ? cleanEn(o.base) : b === "id" ? nameOf(o.base) : namaS(o); }
	lepas() { this.mati = true; window.clearTimeout(this.macetT); window.clearTimeout(this.lihatT); const v = this.v; v.onStatus = null; v.opts.onPick = undefined; v.onPin = null; v.onAfterDraw = null; v.enableHover(null); v.onLongPress = null; }

	// ---------------------------------------------------------------- apa yang tampil
	private lolos = (o: AObj): boolean => !ST.buang.has(o.i) && ST.sis.includes(sistemDari(o)) && (!ST.batang || diBatang(o)) && (!ST.reg || diRegio(o, ST.reg)) && (!ST.sisi || !o.side || o.side === ST.sisi);
	/** Terapkan sistem, regio, sisi, dan struktur yang disembunyikan ke penampil. */
	terap(kabar = true) {
		const v = this.v, L = lapisanDari(ST.sis); for (const s of systems()) v.setVisible(s.id, L.includes(s.id)); v.saring(this.lolos); if (ST.paksa.size) { const O = objects(), P = [...ST.paksa].map((i) => O[i]).filter(Boolean); for (const o of P) if (!v.visible.has(o.sys)) v.setVisible(o.sys, true); v.saring((o) => this.lolos(o) || ST.paksa.has(o.i)); v.show(P); }
		this.legap(); v.setSisi("9", ST.separuh ? 1 : 0); if (ST.kupas > 0 && this.dalamSiap) this.kupas(); this.irisan(); this.catatan(); if (kabar) this.o.ubah();
	}
	private legap() { const v = this.v, /* model sebelum 11.0 tidak punya bahan yang bisa dipudarkan per struktur, jadi sistem lain yang dibuat tembus pandang */ sy = ST.pudar > 0 && modelLama() ? this.terpilih()[0]?.sys : undefined; for (const s of systems()) if (v.sys.has(s.id)) v.setOpacity(s.id, ST.tembus && s.id === "9" ? .14 : ST.tembus && s.id === "4" ? .13 : sy && s.id !== sy ? Math.max(.07, 1 - ST.pudar) : 1); v.setPudar(ST.pudar); }
	private jepret(): Jepret { return { sis: [...ST.sis], reg: ST.reg, batang: ST.batang, sisi: ST.sisi, buang: [...ST.buang], paksa: [...ST.paksa], tembus: ST.tembus, pudar: ST.pudar, separuh: ST.separuh }; }
	private pulih(j: Jepret) { Object.assign(ST, { sis: [...j.sis], reg: j.reg, batang: j.batang, sisi: j.sisi, buang: new Set(j.buang), paksa: new Set(j.paksa), tembus: j.tembus, pudar: j.pudar, separuh: j.separuh }); this.terap(); this.gambarBilah(); this.segarAlat(); }
	/** Ubah tampilan dan simpan keadaan sebelumnya supaya bisa diurungkan. */
	ubah(f: () => void, fokus = false) { this.undo.push(this.jepret()); if (this.undo.length > 60) this.undo.shift(); this.redo = []; f(); this.terap(); this.segarAlat(); if (fokus) this.pas(); }
	urung() { const j = this.undo.pop(); if (!j) { this.toast("Belum ada yang bisa diurungkan"); return; } this.redo.push(this.jepret()); this.pulih(j); }
	ulang() { const j = this.redo.pop(); if (!j) { this.toast("Tidak ada yang bisa diulangi"); return; } this.undo.push(this.jepret()); this.pulih(j); }
	aturSis(s: Sis[], fokus = false) { this.bersihSementara(); this.ubah(() => { ST.sis = [...new Set(s)]; ST.batang = false; ST.separuh = false; ST.paksa.clear(); }, fokus); }
	alihSis(id: Sis) { this.bersihSementara(); this.ubah(() => { ST.sis = ST.sis.includes(id) ? ST.sis.filter((x) => x !== id) : [...ST.sis, id]; ST.paksa.clear(); }); }
	aturReg(id: string, sisi?: Tampil["sisi"]) { this.bersihSementara(); this.ubah(() => { ST.reg = id; ST.batang = false; ST.paksa.clear(); ST.sisi = sisi ?? (/^(?:la|tg|tb|kk)$/.test(id) ? "r" : ""); }); this.arahReg(); }
	/** Bingkai regio dari arah yang paling jelas memperlihatkannya. */
	arahReg(gerak = true) { const os = this.tampak(); if (!os.length) { this.v.view("depan", gerak); return; } if (!ST.reg) { if (ST.batang || os.length < 60) this.bingkai(os, "depan", gerak); else this.bingkaiTubuh(gerak); return; } this.bingkai(os, ARAH[ST.reg] ?? "depan", gerak); }
	/** Seluruh tubuh dari depan. Ukurannya tetap, tidak ikut melebar karena struktur panjang. */
	bingkaiTubuh(gerak = true) { const H = Math.max(40, this.el.clientHeight), W = Math.max(40, this.el.clientWidth), h = Math.max(40, H - this.tertutup - (this.o.hp || this.rahasia ? 20 : 66)); const r = Math.max(.77 * (H / h), .37 * (H / W)); /* di PC bilah alat menutup 64 piksel terbawah, jadi tubuhnya digeser naik separuhnya */ this.v.view("depan", gerak, { c: [0, .872 - (this.o.hp || this.rahasia ? 0 : (27 * 2.31 * r) / H), 0], r }); this.v.bingkaiKini = { ke: this.v.gerakKe, w: this.el.clientWidth, h: this.el.clientHeight, t: this.tertutup, os: null, arah: "depan" }; }
	/** Panggung atau lembar bawahnya berubah ukuran sejak bingkai otomatis terakhir dan kameranya belum digeser siapa pun: susun lagi bingkainya, supaya tubuh tidak terpotong. */
	pasUkuran(gerak = false) { const b = this.v.bingkaiKini, w = this.el.clientWidth, h = this.el.clientHeight; if (!b || b.ke !== this.v.gerakKe || !w || !h || (Math.abs(w / b.w - 1) < .02 && Math.abs(h / b.h - 1) < .02 && Math.abs(this.tertutup - b.t) < 12)) return; if (b.os) this.bingkai(b.os, b.arah as Parameters<Atlas3D["view"]>[0], gerak); else this.bingkaiTubuh(gerak); }
	private ttp = 0; private tta = 0;
	/** Tinggi bagian bawah panggung yang tertutup lembar, dalam piksel. */
	get tertutup() { return this.ttp + this.tta; }
	/** Batas bagian panggung yang benar-benar kosong, dalam piksel. */ get ruang() { return { atas: this.tta, bawah: this.ttp }; }
	tutup(b: number, a = 0) { if (b === this.ttp && a === this.tta) return; this.ttp = b; this.tta = a; this.v.setGeser(0, (b - a) / 2); this.el.style.setProperty("--al-ttp", `${b}px`); this.pasUkuran(true); }
	bingkai(os: AObj[], arah: Parameters<Atlas3D["view"]>[0], gerak = true) { const b = batasNyata(os), c = b.min.map((x, i) => (x + b.max[i]) / 2) as [number, number, number], u = b.max.map((x, i) => x - b.min[i]), w = Math.max(40, this.el.clientWidth), H = Math.max(40, this.el.clientHeight), h = Math.max(40, H - this.tertutup - (this.o.hp || this.rahasia ? 24 : 70)); this.v.view(arah, gerak, { c, r: Math.max((u[1] / 2) * (H / h), (Math.max(u[0], u[2] * .8) / 2) * (H / w), .03) }); this.v.bingkaiKini = { ke: this.v.gerakKe, w: this.el.clientWidth, h: this.el.clientHeight, t: this.tertutup, os, arah }; }
	tampak(): AObj[] { const v = this.v; return objects().filter((o) => v.visible.has(o.sys) && v.sys.has(o.sys) && !v.isHidden(o)); }
	semua() { this.bersihSementara(); this.ubah(() => { ST.buang.clear(); ST.paksa.clear(); ST.reg = ""; ST.sisi = ""; ST.batang = false; ST.pudar = 0; ST.tembus = false; }); this.v.resetPeel(); }
	reset() { this.bersihSementara(); this.pilih(null); this.ubah(() => { const a = awal(); ST.sis = a.sis; ST.reg = ""; ST.batang = false; ST.sisi = ""; ST.buang.clear(); ST.paksa.clear(); ST.pudar = 0; ST.tembus = false; ST.separuh = false; ST.kupas = 0; ST.urai = 0; ST.clip = "none"; ST.alat = ""; }); this.v.setClip("none"); this.v.restoreExplode(); this.v.resetPeel(); this.gambarBilah(); this.v.view("depan"); }
	pas() { const p = this.terpilih(); if (p.length) this.v.focus(p); else if (ST.reg) this.arahReg(); else this.v.frameVisible(); }

	// ---------------------------------------------------------------- pilihan
	terpilih(): AObj[] { const O = objects(); return ST.pil.map((i) => O[i]).filter(Boolean); }
	/** Pilih satu struktur, atau tambahkan ke pilihan. Struktur yang sedang tersembunyi dimunculkan. */
	/** Bagian lain sedang dipudarkan oleh sistem, bukan oleh pengguna. */ private oto = false; private lihatT = 0;
	/** Struktur yang dituju ternyata tertutup: bagian lain dipudarkan, dan kembali seperti semula begitu pilihan berpindah. */
	private singkap(o: AObj) { if (this.mati || ST.pil[ST.pil.length - 1] !== o.i || ST.pudar > 0 || this.ketuk || this.rahasia || !this.el.isConnected || this.v.terlihat(o) >= .4) return; this.oto = true; ST.pudar = .84; this.legap(); this.segarAlat(); this.toast("Bagian lain dipudarkan supaya strukturnya terlihat"); }
	pilih(o: AObj | null, p: { tambah?: boolean; fokus?: boolean; diam?: boolean } = {}) {
		if (this.oto && !p.tambah) { this.oto = false; ST.pudar = 0; this.legap(); this.segarAlat(); } window.clearTimeout(this.lihatT); if (o && p.fokus) this.lihatT = window.setTimeout(() => this.singkap(o), this.v.tenang ? 60 : 580);
		if (!o) { ST.pil = []; this.pasangSorot(); if (!p.diam) this.o.pilih(null); return; } if (p.tambah) ST.pil = ST.pil.includes(o.i) ? ST.pil.filter((x) => x !== o.i) : [...ST.pil, o.i]; else ST.pil = [o.i];
		if (!this.v.visible.has(o.sys) || !this.v.sys.has(o.sys) || this.v.isHidden(o)) { const s = sistemDari(o); if (!ST.sis.includes(s) && !o.defHidden && !ST.reg) ST.sis = [...ST.sis, s]; ST.buang.delete(o.i); ST.paksa.add(o.i); this.terap(); } this.pasangSorot(); if (p.fokus) this.v.focus(this.terpilih()); if (!p.diam) this.o.pilih(o);
	}
	pasangSorot() { const p = this.terpilih(), a = p[p.length - 1] ?? null; this.v.select(a, p.slice(0, -1).map((o) => o.i)); this.gambarAksi(); }
	isolasi(os = this.terpilih()) { if (!os.length) { this.toast("Pilih strukturnya dulu"); return; } this.ubah(() => { const s = new Set(os.map((o) => o.i)); ST.buang = new Set(this.tampak().filter((o) => !s.has(o.i)).map((o) => o.i)); for (const o of os) ST.paksa.add(o.i); }); this.v.focus(os); }
	sembunyi(os = this.terpilih()) { if (!os.length) { this.toast("Pilih strukturnya dulu"); return; } this.ubah(() => { for (const o of os) { ST.buang.add(o.i); ST.paksa.delete(o.i); } }); this.pilih(null); }
	/** Tampilkan hanya struktur ini beserta sistemnya apa adanya, dipakai pelajaran dan latihan. */
	hanya(os: AObj[], fokus = true) { this.ubah(() => { ST.sis = [...new Set(os.map(sistemDari))]; ST.batang = false; ST.reg = ""; ST.sisi = ""; const s = new Set(os.map((o) => o.i)); ST.buang = new Set(objects().filter((o) => !s.has(o.i)).map((o) => o.i)); ST.paksa = new Set(s); }); if (fokus) this.v.focus(os); }

	// ---------------------------------------------------------------- alat
	private gambarAlat() {
		const a = this.alatEl; a.empty(); this.tb = {}; const B = (k: string, ic: string, t: string, on: (b: HTMLButtonElement) => void, st?: boolean) => { const b = tik(a, ic, t, () => on(b), { on: st }); b.dataset.k = k; this.tb[k] = b; return b; }, G = () => a.createDiv("sp"), hp = this.o.hp;
		if (hp && this.o.bukaLapisan) B("lapis", "layers", "Sistem dan regio", () => this.o.bukaLapisan!()); B("pandang", "rotate-3d", "Arah pandang", (b) => this.menuPandang(b)); if (!hp) { B("urung", "undo-2", "Urungkan (Ctrl+Z)", () => this.urung()); B("ulang", "redo-2", "Ulangi (Ctrl+Y)", () => this.ulang()); G(); }
		B("kupas", "layers-2", "Kupas menurut kedalaman (D)", () => this.pakaiAlat("kupas"), false); B("potong", "scissors", "Potongan aksial, koronal, sagital (C)", () => this.pakaiAlat("potong"), false); if (!hp) { B("urai", "ungroup", "Uraikan, struktur saling menjauh (E)", () => this.pakaiAlat("urai"), false); B("pudar", "blend", "Pudarkan sekitar (G)", () => this.pakaiAlat("pudar"), false); B("tembus", "scan-eye", "Tembus kulit dan otot (X)", () => this.tembus(), false); G(); B("ukur", "ruler", "Ukur jarak", () => this.pakaiAlat("ukur"), false); B("pin", "map-pin", "Pasang pin catatan", () => this.pakaiAlat("pin"), false); B("hapus", "eraser", "Ketuk untuk menyembunyikan", () => this.pakaiAlat("hapus"), false); G(); B("label", "tag", "Label (L)", () => { ST.label = this.v.labelOn = !ST.label; this.v.requestRender(); this.segarAlat(); }, true); }
		B("rupa", "palette", "Tampilan dan mutu gambar", (b) => this.menuRupa(b)); B("penuh", "maximize", "Layar penuh", () => { ST.penuh = !ST.penuh; this.o.penuh?.(ST.penuh); this.segarAlat(); }, false); B("lain", "ellipsis", "Alat lain", (b) => this.menuLain(b)); this.segarAlat();
	}
	private segarAlat() { const t = this.tb; for (const k of ["kupas", "potong", "urai", "pudar", "ukur", "pin", "hapus"]) tekan(t[k], ST.alat === k || (k === "potong" && ST.clip !== "none") || (k === "kupas" && ST.kupas > 0) || (k === "urai" && ST.urai > 0) || (k === "pudar" && ST.pudar > 0)); tekan(t.tembus, ST.tembus); tekan(t.label, ST.label); tekan(t.penuh, ST.penuh); if (t.urung) t.urung.disabled = !this.undo.length; if (t.ulang) t.ulang.disabled = !this.redo.length; this.el.toggleClass("is-bidik", ["ukur", "pin", "hapus"].includes(ST.alat)); }
	tembus() { this.ubah(() => { ST.tembus = !ST.tembus; }); }
	pakaiAlat(k: Alat) {
		const lama = ST.alat; ST.alat = lama === k ? "" : k; if (lama === "ukur" && ST.alat !== "ukur") clearRuler(this.ctx()); if (k === "potong") { if (ST.alat && ST.clip === "none") { ST.clip = "z"; ST.ct = .5; ST.cb = false; this.terapPotong(true); } else if (!ST.alat) { ST.clip = "none"; this.terapPotong(false); } }
		if (k === "kupas") { if (ST.alat && !ST.kupas) ST.kupas = 1.2; else if (!ST.alat) { ST.kupas = 0; } this.kupas(); } if (k === "urai") { if (ST.alat && !ST.urai) this.uraikan(.35, true); else if (!ST.alat) this.uraikan(0, true); } if (k === "pudar") { ST.pudar = ST.alat ? ST.pudar || .82 : 0; this.legap(); if (ST.alat && !ST.pil.length) this.toast("Pilih satu struktur, yang lain menjadi pudar"); }
		if (ST.alat === "ukur") this.toast("Ketuk dua titik di permukaan model"); if (ST.alat === "pin") this.toast("Ketuk tempat pin di permukaan model"); if (ST.alat === "hapus") this.toast("Ketuk struktur yang ingin disembunyikan"); this.gambarBilah(); this.segarAlat();
	}
	/** Bilah geser untuk alat yang sedang dipakai. */
	gambarBilah() {
		const b = this.bilah; b.empty(); const k = ST.alat; b.toggleClass("is-off", !["potong", "kupas", "urai", "pudar", "ukur"].includes(k) || this.rahasia); if (b.hasClass("is-off")) return;
		const atas = b.createDiv("a"), geser = (min: number, max: number, st: number, val: number, lbl: string, on: (n: number) => void) => { const r = b.createEl("input", { type: "range", attr: { min, max, step: st, "aria-label": lbl } }); r.value = String(val); let f = 0; r.oninput = () => { if (f) return; f = window.requestAnimationFrame(() => { f = 0; on(Number(r.value)); }); }; return r; }, tutup = () => tik(atas, "x", "Tutup alat ini", () => this.pakaiAlat(k), { u: 16 });
		if (k === "potong") {
			seg(atas, [["y", "Aksial"], ["z", "Koronal"], ["x", "Sagital"]], ST.clip === "none" ? "z" : ST.clip, (x) => { ST.clip = x; ST.ct = x === "y" ? .75 : x === "x" ? this.v.clipTFor("x", 0) : .5; ST.cb = x === "y"; this.terapPotong(true); this.gambarBilah(); }, "Bidang potong"); const t = atas.createDiv("tx"); tik(atas, "flip-horizontal-2", "Balik sisi yang dibuang", () => { ST.cb = !ST.cb; this.terapPotong(true); t.setText(this.teksPotong()); }, { u: 16 }); tik(atas, "tags", "Label struktur yang terpotong", () => { ST.lirisan = !ST.lirisan; this.irisan(); this.gambarBilah(); }, { u: 16, on: ST.lirisan }); tutup();
			t.setText(this.teksPotong()); geser(0, 1, .002, ST.ct, "Letak potongan", (n) => { ST.ct = n; this.terapPotong(false); t.setText(this.teksPotong()); });
		} else if (k === "kupas") {
			const t = atas.createDiv("tx is-k"), tulis = () => t.setText(ST.kupas > 0 ? `Terkupas ${ST.kupas.toLocaleString("id-ID", { maximumFractionDigits: 1 })} cm dari kulit` : "Belum dikupas"); const r = geser(0, 8, .1, ST.kupas, "Kedalaman dalam sentimeter", (n) => { ST.kupas = n; tulis(); this.kupas(); }); const P = atas.createDiv("pr"); for (const [n, d] of [["Superfisial", 1.2], ["Dalam", 2.6], ["Organ", 4.5]] as [string, number][]) P.createEl("button", { text: n, attr: { type: "button" } }).onclick = () => { ST.kupas = d; r.value = String(d); tulis(); this.kupas(); }; atas.appendChild(t); tik(atas, "target", "Hanya di sekitar struktur terpilih", () => { ST.sekitar = !ST.sekitar; this.kupas(); this.gambarBilah(); }, { u: 16, on: ST.sekitar }); tutup(); tulis();
		} else if (k === "urai") { const t = atas.createDiv("tx is-k"), n = this.terpilih().length, tulis = () => t.setText(ST.urai > 0 ? `Terurai ${Math.round(ST.urai * 100)}%, letaknya bukan letak anatomis` : "Rapat, letak anatomis"); if (n > 1) atas.createDiv({ cls: "tx", text: `${n} struktur terpilih` }); tutup(); tulis(); geser(0, 1, .01, ST.urai, "Jarak urai", (x) => { this.uraikan(x); tulis(); }); }
		else if (k === "pudar") { atas.createDiv({ cls: "tx is-k", text: "Kepekatan sekitar" }); tutup(); geser(0, .94, .02, ST.pudar, "Seberapa pudar struktur lain", (x) => { ST.pudar = x; this.legap(); }); }
		else { const c = rulerCm(this.ctx()); atas.createDiv({ cls: "tx is-k", text: c === null ? (TP.ruler.length ? "Ketuk titik kedua" : "Ketuk titik pertama") : `Jarak lurus ${c.toLocaleString("id-ID", { maximumFractionDigits: 1 })} cm untuk tinggi badan ${(this.hub.plugin.data.med as unknown as { anatRulerH?: number })?.anatRulerH ?? 170} cm` }); if (c !== null) atas.createEl("button", { cls: "lk", text: "Ukur lagi", attr: { type: "button" } }).onclick = () => { clearRuler(this.ctx()); this.gambarBilah(); }; tutup(); }
	}
	terapPotong(kam: boolean) { this.v.setClip(ST.clip, ST.ct, ST.cb); this.irisan(); if (kam && ST.clip !== "none") this.v.view(this.v.clipViewFor(ST.clip, ST.cb), true, ST.reg || ST.pil.length ? this.lingkup() : undefined); this.segarAlat(); }
	private lingkup() { const os = this.terpilih().length ? this.terpilih() : this.tampak(), b = batasNyata(os, .012), c = b.min.map((x, i) => (x + b.max[i]) / 2) as [number, number, number]; return { c, r: Math.max(.05, Math.hypot(...b.max.map((x, i) => x - b.min[i])) / 2) }; }
	private teksPotong(): string {
		if (ST.clip === "none") return ""; const w = this.v.clipCoord(), cm = Math.round(Math.abs(w) * 100); if (ST.clip === "x") return Math.abs(w) < .006 ? "Tepat garis tengah" : `${cm} cm ke ${w > 0 ? "kiri" : "kanan"} pasien`; if (ST.clip === "z") return Math.abs(w) < .006 ? "Bidang tengah" : `${cm} cm ke ${w > 0 ? "anterior" : "posterior"}`;
		let d = Infinity, n = ""; for (const o of objects()) if (RUAS.test(o.base)) { const q = Math.abs(o.c[1] - w); if (q < d) { d = q; n = o.base; } } const r = d < .03 ? /(C\d+|T\d+|L\d+)/.exec(n)?.[1] ?? (n === "Sacrum" ? "sakrum" : "koksigis") : ""; return `${cm} cm dari telapak kaki${r ? `, setinggi ${r}` : ""}${ST.cb ? ", dilihat dari kaki seperti CT" : ""}`;
	}
	/** Nama struktur yang terpotong bidang, ditulis di tempat potongannya. */
	private irisan() { window.clearTimeout(this.irisT); const v = this.v, buang = () => v.pins.filter((p) => !p.id?.startsWith("sec:")); if (!ST.lirisan || ST.clip === "none" || this.rahasia || this.ketuk) { if (v.pins.some((p) => p.id?.startsWith("sec:"))) { v.pins = buang(); v.requestRender(); } return; } this.irisT = window.setTimeout(() => { if (ST.clip === "none" || this.rahasia) return; v.pins = [...buang(), ...v.sectionHits(this.o.hp ? 7 : 12).map((q) => ({ c: q.c, text: namaU(q.o.base), color: warnaS(q.o), id: "sec:" + q.o.i }))]; v.requestRender(); }, 240); }
	private kupas() { if (ST.kupas <= 0) { this.v.resetPeel(); this.catatan(); return; } const jalan = () => { const p = this.terpilih(); this.v.peelTo(ST.kupas / 100, ST.sekitar && p.length ? boundsOf(p, .07) : null); this.dalamSiap = true; this.catatan(); }; if (this.dalamSiap) jalan(); else { this.toast("Menghitung kedalaman struktur, sebentar"); window.setTimeout(jalan, 40); } }
	uraikan(k: number, halus = false) { const p = this.terpilih(), os = p.length > 1 ? p : null, d = ST.urai; ST.urai = k; if (!halus || Platform.isMobile) { this.v.setExplode(k, os); this.segarAlat(); return; } const t0 = performance.now(), f = (t: number) => { if (this.mati) return; const u = Math.min(1, (t - t0) / 380); this.v.setExplode(d + (k - d) * (1 - Math.pow(1 - u, 3)), os); if (u < 1) window.requestAnimationFrame(f); }; window.requestAnimationFrame(f); this.segarAlat(); }

	// ---------------------------------------------------------------- menu
	private akar() { return this.hub.contentEl; }
	private menuPandang(b: HTMLElement) {
		dsPopover(this.akar(), b, (p, tutup) => {
			p.addClass("mp-al-pop"); p.createDiv({ cls: "jd", text: "Arah pandang" }); const g = p.createDiv("g3"); for (const [k, n] of [["depan", "Anterior"], ["belakang", "Posterior"], ["kanan", "Lateral kanan"], ["kiri", "Lateral kiri"], ["atas", "Superior"], ["bawah", "Inferior"]] as [Parameters<Atlas3D["view"]>[0], string][]) g.createEl("button", { text: n, attr: { type: "button" } }).onclick = () => { this.pandang(k); tutup(); };
			p.createDiv({ cls: "jd", text: "Menyerong" }); const g2 = p.createDiv("g2"); for (const [k, n] of OBLIQUE_VIEWS) g2.createEl("button", { text: n, attr: { type: "button" } }).onclick = () => { this.pandang(k); tutup(); };
			const s = this.hub.plugin.data.settings, C = ((s.anatCams ??= {})[isFemale() ? "f" : "m"] ??= []); p.createDiv({ cls: "jd", text: "Pandangan tersimpan" }); if (!C.length) p.createDiv({ cls: "kt", text: "Atur sudutnya, lalu simpan untuk dipakai lagi." }); for (const [i, c] of C.entries()) { const r = p.createDiv("br"); r.createEl("button", { cls: "n", text: c.n, attr: { type: "button" } }).onclick = () => { this.v.setCam(c); tutup(); }; tik(r, "trash-2", `Hapus ${c.n}`, () => { C.splice(i, 1); this.hub.plugin.requestSave(); r.remove(); }, { u: 15 }); }
			if (C.length < 8) p.createEl("button", { cls: "lk", text: "Simpan pandangan ini", attr: { type: "button" } }).onclick = () => { const c = this.v.getCam(), o = this.terpilih()[0]; C.push({ n: `${o ? namaU(o.base) : ST.reg ? REGIO.find((x) => x.id === ST.reg)?.n ?? "Pandangan" : "Pandangan"} ${C.length + 1}`, p: c.p.map((x) => +x.toFixed(4)), t: c.t.map((x) => +x.toFixed(4)) }); this.hub.plugin.requestSave(); this.toast("Pandangan disimpan"); tutup(); }; dsMenuItem(p, { icon: "scan", label: "Paskan ke layar", right: "F", on: () => { this.pas(); tutup(); } });
		});
	}
	pandang(k: Parameters<Atlas3D["view"]>[0]) { const p = this.terpilih(); this.v.view(k, true, p.length || ST.reg || ST.buang.size ? this.lingkup() : undefined); }
	private menuRupa(b: HTMLElement) {
		dsPopover(this.akar(), b, (p) => {
			p.addClass("mp-al-pop"); const s = this.hub.plugin.data.settings, A = toko(this.hub).atur, pilihan = (j: string, L: [string, string, string][], kini: string, on: (x: string) => void) => { p.createDiv({ cls: "jd", text: j }); const g = p.createDiv("g2"); for (const [k, n, d] of L) { const q = g.createEl("button", { text: n, cls: k === kini ? "is-on" : "", attr: { type: "button", title: d } }); q.onclick = () => { g.querySelectorAll("button").forEach((x) => x.removeClass("is-on")); q.addClass("is-on"); on(k); }; } };
			pilihan("Mutu gambar", MUTU, A.mutu, (x) => { A.mutu = x; simpan(this.hub); this.v.setQuality(x as Mutu); }); pilihan("Warna", COLOR_MODES.filter((c) => c.id !== "kustom").map((c) => [c.id, c.t, c.d]), s.anatLook || "medis", (x) => { s.anatLook = x; this.hub.plugin.requestSave(); this.v.setLook({ mode: x as ColorMode }); }); pilihan("Cahaya", (Object.keys(LIGHTS) as LightPreset[]).map((k) => [k, LIGHTS[k].t, LIGHTS[k].d]), s.anatLight || "studio", (x) => { s.anatLight = x; this.hub.plugin.requestSave(); this.v.setLighting(x as LightPreset); this.latar(); }); pilihan("Latar", LATAR.map(([k, n]) => [k, n, ""]), s.anatBg ?? "", (x) => { s.anatBg = x; this.hub.plugin.requestSave(); this.latar(); });
			pilihan("Bahasa label", [["semua", "Indonesia", ""], ["la", "Latin", ""], ["en", "Inggris", ""]], A.bhs, (x) => { A.bhs = x as typeof A.bhs; simpan(this.hub); this.v.requestRender(); }); const tg = (n: string, on: boolean, f: (v: boolean) => void) => { const l = p.createEl("label", { cls: "tg" }), c = l.createEl("input", { type: "checkbox" }); c.checked = on; l.createSpan({ text: n }); c.onchange = () => f(c.checked); };
			tg("Label berjajar di tepi seperti atlas", this.v.atlasLabels, (x) => { this.v.atlasLabels = x; this.v.requestRender(); }); tg("Bayangan halus di celah", s.anatAO !== false, (x) => { s.anatAO = x; this.hub.plugin.requestSave(); this.v.setAO(x); }); tg("Rambut", !!s.anatHair, (x) => { s.anatHair = x; this.hub.plugin.requestSave(); this.v.setHair(x); this.terap(false); });
		});
	}
	get tombolLain(): HTMLElement | undefined { return this.tb.lain; }
	menuTambahan: ((p: HTMLElement, tutup: () => void) => void) | null = null;
	private menuLain(b: HTMLElement) {
		dsPopover(this.akar(), b, (p, tutup) => {
			const M = (ic: string, n: string, on: () => void, r = "", akt = false) => dsMenuItem(p, { icon: ic, label: n, right: r, active: akt, on: () => { tutup(); on(); } }); if (this.o.hp) { M("undo-2", "Urungkan", () => this.urung()); M("redo-2", "Ulangi", () => this.ulang()); M("ungroup", "Uraikan", () => this.pakaiAlat("urai"), "", ST.alat === "urai"); M("blend", "Pudarkan sekitar", () => this.pakaiAlat("pudar"), "", ST.alat === "pudar"); M("scan-eye", "Tembus kulit dan otot", () => this.tembus(), "", ST.tembus); M("ruler", "Ukur jarak", () => this.pakaiAlat("ukur")); M("map-pin", "Pasang pin catatan", () => this.pakaiAlat("pin")); M("eraser", "Ketuk untuk menyembunyikan", () => this.pakaiAlat("hapus")); M("tag", "Label", () => { ST.label = this.v.labelOn = !ST.label; this.v.requestRender(); }, "", ST.label); }
			M("list-plus", "Pilih beberapa struktur", () => { ST.banyak = !ST.banyak; this.toast(ST.banyak ? "Ketuk beberapa struktur untuk memilihnya bersama" : "Kembali memilih satu struktur"); }, this.o.hp ? "" : "Shift", ST.banyak); M("eye", "Tampilkan semua yang disembunyikan", () => this.semua(), "A"); M("rotate-ccw", "Kembali ke tampilan awal", () => this.reset(), "R"); M("lock", "Kunci kamera", () => { ST.kunci = !ST.kunci; this.v.controls.enabled = !ST.kunci; this.toast(ST.kunci ? "Kamera dikunci" : "Kamera bisa digerakkan lagi"); }, "", ST.kunci); M("image-down", "Simpan gambar ke catatan", () => void exportImage(this.ctx(), this.terpilih()[0] ? namaU(this.terpilih()[0].base) : "Anatomy Lab", true)); this.menuTambahan?.(p, tutup);
		});
	}

	// ---------------------------------------------------------------- bilah struktur terpilih
	gambarAksi() {
		const a = this.aksiEl, p = this.terpilih(), o = p[p.length - 1]; a.empty(); a.toggleClass("is-off", !o || this.rahasia || !!this.ketuk); if (a.hasClass("is-off")) return; a.style.setProperty("--w", warnaS(o)); const n = a.createDiv("n"); gbrS(n, sistemDari(o), 26); const t = n.createDiv("t"); t.createEl("b", { text: p.length > 1 ? `${p.length} struktur dipilih` : namaS(o) }); const k = p.length > 1 ? p.map((x) => namaU(x.base)).join(", ") : namaK(o.base); if (k) t.createSpan({ text: k });
		const g = a.createDiv("g"); tik(g, "focus", "Fokus", () => this.v.focus(p)); tik(g, "scan", "Tampilkan ini saja (I)", () => this.isolasi()); tik(g, "eye-off", "Sembunyikan (H)", () => this.sembunyi()); tik(g, "blend", "Pudarkan yang lain (G)", () => { ST.pudar = ST.pudar ? 0 : .82; this.legap(); this.segarAlat(); }, { on: ST.pudar > 0 }); if (p.length === 1) this.aksiTambahan?.(g, o); tik(g, "x", "Lepas pilihan", () => this.pilih(null));
	}
	private catatan() {
		const c = this.catEl, n = ST.buang.size && !this.ketuk && !this.rahasia ? objects().filter((o) => ST.buang.has(o.i) && !o.defHidden && ST.sis.includes(sistemDari(o))).length : 0, h = ST.sis.includes("repro") && isFemale() && this.v.visible.has("11"); c.empty(); c.toggleClass("is-off", !n && !h); if (n) { c.createSpan({ text: this.o.hp ? `${n.toLocaleString("id-ID")} disembunyikan` : `${n.toLocaleString("id-ID")} struktur disembunyikan` }); c.createEl("button", { text: this.o.hp ? "Tampilkan" : "Tampilkan semua", attr: { type: "button" } }).onclick = () => this.semua(); } else if (h) c.createSpan({ text: "Plasenta dan janin berasal dari model kehamilan aterm yang terpisah dan tidak diskalakan ke tubuh ini." });
	}
	toast(t: string) { const x = polos(t); if (!x) return; this.toastEl.setText(x); this.toastEl.addClass("is-on"); window.clearTimeout(this.toastT); this.toastT = window.setTimeout(() => this.toastEl.removeClass("is-on"), 2600); }
	hint(t: string | null) { const x = t ? polos(t) : ""; this.hintEl.toggleClass("is-off", !x); this.hintEl.setText(x); }

	// ---------------------------------------------------------------- kompas arah
	private gambarGiz() {
		const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 84 84"); s.setAttribute("aria-hidden", "true"); this.giz.appendChild(s); const D: [string, [number, number, number], Parameters<Atlas3D["view"]>[0], string, string][] = [["A", [0, 0, 1], "depan", "Anterior", "#3b82f6"], ["P", [0, 0, -1], "belakang", "Posterior", "#3b82f6"], ["S", [0, 1, 0], "atas", "Superior", "#22a06b"], ["I", [0, -1, 0], "bawah", "Inferior", "#22a06b"], ["Ka", [-1, 0, 0], "kanan", "Lateral kanan", "#e5484d"], ["Ki", [1, 0, 0], "kiri", "Lateral kiri", "#e5484d"]];
		const N = D.map(([h, a, v, t, w]) => { const g = document.createElementNS(NS, "g"), l = document.createElementNS(NS, "line"), c = document.createElementNS(NS, "circle"), x = document.createElementNS(NS, "text"); l.setAttribute("stroke", w); l.setAttribute("stroke-width", "2"); c.setAttribute("r", "9"); c.setAttribute("fill", w); x.textContent = h; g.append(l, c, x); g.setAttribute("class", "ax"); const T = document.createElementNS(NS, "title"); T.textContent = t; g.appendChild(T); g.onclick = () => this.pandang(v); s.appendChild(g); return { g, l, c, x, a }; });
		let lama = ""; this.v.onAfterDraw = () => { const [x, y, z, w] = this.v.camQuat(), k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`; if (k === lama) return; lama = k; const U = N.map((n) => { const [a, b, c] = n.a, ix = w * a - y * c + z * b, iy = w * b - z * a + x * c, iz = w * c - x * b + y * a, iw = x * a + y * b + z * c; /* putar balik oleh kebalikan putaran kamera */ return { n, X: ix * w + iw * x + iy * z - iz * y, Y: iy * w + iw * y + iz * x - ix * z, Z: iz * w + iw * z + ix * y - iy * x }; }).sort((p, q) => p.Z - q.Z); for (const { n, X, Y, Z } of U) { const cx = 42 + X * 29, cy = 42 - Y * 29; n.l.setAttribute("x1", "42"); n.l.setAttribute("y1", "42"); n.l.setAttribute("x2", cx.toFixed(1)); n.l.setAttribute("y2", cy.toFixed(1)); n.c.setAttribute("cx", cx.toFixed(1)); n.c.setAttribute("cy", cy.toFixed(1)); n.x.setAttribute("x", cx.toFixed(1)); n.x.setAttribute("y", (cy + 3.2).toFixed(1)); n.g.setAttribute("opacity", (.38 + .62 * (Z + 1) / 2).toFixed(2)); s.appendChild(n.g); } };
	}

	// ---------------------------------------------------------------- masukan
	private sambung() {
		const v = this.v; v.opts.onPick = (o, ev) => {
			this.tipEl.removeClass("is-on"); if (this.ketuk) { this.ketuk(o, ev); return; } if (ST.alat === "pin") { const h = v.surfaceAt(ev.x, ev.y, true); if (h) { addPinAt(this.ctx(), h.p, namaU(h.o.base), h.o.base); this.pakaiAlat("pin"); this.pinKetuk?.(TP.editPin); } return; } if (ST.alat === "ukur") { rulerTap(this.ctx(), ev); this.gambarBilah(); return; } if (ST.alat === "hapus") { if (o) { this.ubah(() => { ST.buang.add(o.i); }); this.toast(`${namaU(o.base)} disembunyikan`); } return; }
			this.pilih(o, { tambah: ST.banyak || this.shift });
		};
		v.onPin = (id) => { if (id.startsWith("sec:")) { const o = objects()[Number(id.slice(4))]; if (o) this.pilih(o); return; } this.pinKetuk?.(id.startsWith("pin:") ? id.slice(4) : id); }; v.onLongPress = (o) => { if (!o || this.ketuk || this.rahasia) return; this.pilih(o, { diam: true }); this.isolasi([o]); this.o.pilih(o); this.toast(`${namaU(o.base)} ditampilkan sendiri`); };
		v.enableHover(Platform.isMobile ? null : (o, x, y) => { const t = this.tipEl; if (!o || this.rahasia || ["ukur", "pin"].includes(ST.alat)) { t.removeClass("is-on"); return; } const r = this.el.getBoundingClientRect(); t.empty(); t.style.setProperty("--w", warnaS(o)); t.createEl("b", { text: namaS(o) }); const k = namaK(o.base); if (k) t.createSpan({ text: k }); t.addClass("is-on"); const w = t.offsetWidth, h = t.offsetHeight; let L = x - r.left + 14, A = y - r.top + 16; if (L + w > r.width - 8) L = x - r.left - w - 12; if (A + h > r.height - 60) A = y - r.top - h - 12; t.style.left = `${Math.max(6, L)}px`; t.style.top = `${Math.max(6, A)}px`; });
		const el = this.el; el.addEventListener("pointerleave", () => this.tipEl.removeClass("is-on")); el.addEventListener("pointerdown", (e) => { this.shift = e.shiftKey || e.ctrlKey || e.metaKey; if (!(e.target as HTMLElement).closest("button, input, textarea, select")) el.focus({ preventScroll: true }); }, true); el.addEventListener("keydown", (e) => this.papan(e)); saatLepas(el, () => { window.clearTimeout(this.toastT); window.clearTimeout(this.irisT); this.lepas(); });
	}
	private shift = false;
	private papan(e: KeyboardEvent) {
		if ((e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable='true']")) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey; let ya = true; if (e.altKey) return; if (c) { if (k === "z") e.shiftKey ? this.ulang() : this.urung(); else if (k === "y") this.ulang(); else return; e.preventDefault(); e.stopPropagation(); return; }
		const V: Record<string, Parameters<Atlas3D["view"]>[0]> = { "1": "depan", "2": "belakang", "3": "kanan", "4": "kiri", "5": "atas", "6": "bawah" }; if (V[k]) this.pandang(V[k]); else if (k === "+" || k === "=") this.v.zoom(.8); else if (k === "-") this.v.zoom(1.25); else if (this.rahasia || this.ketuk) ya = false; else switch (k) { case "f": this.pas(); break; case "r": this.reset(); break; case "i": this.isolasi(); break; case "h": case "delete": this.sembunyi(); break; case "a": this.semua(); break; case "x": this.tembus(); break; case "c": this.pakaiAlat("potong"); break; case "d": this.pakaiAlat("kupas"); break; case "e": this.pakaiAlat("urai"); break; case "g": this.pakaiAlat("pudar"); break; case "l": this.tb.label?.click(); break; case "escape": if (ST.alat) this.pakaiAlat(ST.alat); else if (ST.pil.length) this.pilih(null); else ya = false; break; default: ya = false; } if (ya) { e.preventDefault(); e.stopPropagation(); }
	}

	// ---------------------------------------------------------------- jembatan untuk mode atlas yang sudah ada
	panelGambar: (() => void) | null = null;
	ctx(): Ctx { return { hub: this.hub, v: this.v, stage: this.el, layers: () => [...this.v.visible], setLayers: (ls) => { this.v.saring(null); for (const s of systems()) this.v.setVisible(s.id, ls.includes(s.id)); this.v.requestRender(); }, xray: (on) => { ST.tembus = on; this.legap(); this.segarAlat(); }, redraw: () => { this.panelGambar?.(); }, select: (o, f) => { if (this.ketuk) { this.v.select(o); if (o && f) this.v.focus([o]); this.panelGambar?.(); } else this.pilih(o, { fokus: f }); }, refreshHidden: () => this.catatan(), toast: (t) => this.toast(t), hint: (t) => this.hint(t) }; }
	/** Bersihkan sisa mode atau latihan sebelumnya dan kembali ke tampilan bebas. */
	bebas() { this.bersihSementara(); const v = this.v; v.otomatis = false; this.ketuk = null; this.rahasia = false; this.panelGambar = null; v.onFrame = null; v.clearProps(); v.overlay = null; v.lines = []; v.pins = []; v.setGlow([]); v.setTanda(null); v.quiz = false; v.resetUp(); if (v.style !== "normal") v.setStyle("normal"); this.el.removeClass("is-xray", "is-edu", "is-ar"); this.hint(null); v.restoreExplode(); ST.urai = 0; ST.kupas = 0; if (ST.clip !== "none") { ST.clip = "none"; v.setClip("none"); } ST.alat = ""; v.resetPeel(); v.recolor(); this.terap(false); syncPins(this.ctx()); this.gambarBilah(); this.gambarAksi(); this.segarAlat(); }
	/** Sembunyikan alat bebas selama latihan atau mode khusus berjalan. */
	modeKhusus(on: boolean, polos_ = false) { this.v.tepi = this.o.hp && !polos_ ? 58 : 0; this.el.toggleClass("is-khusus", on); this.el.toggleClass("is-polos", polos_); this.gambarAksi(); }
	namaSistem(o: AObj) { return infoS(sistemDari(o)).n; }
}
