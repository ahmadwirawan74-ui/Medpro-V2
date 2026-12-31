/**
 * MedPro Anatomy Lab — halaman utama.
 * Satu panggung 3D di tengah dengan enam bagian: Jelajah, Belajar, Latihan, Klinis, Tantangan, dan Kemajuan.
 * Di PC: panel kiri, panggung, panel kanan. Di HP: panggung penuh dengan lembar bawah.
 */
import { Platform } from "obsidian";
import type { HubView } from "../hub-view";
import { med } from "../medis";
import { head, objects, systems, type AObj } from "../anat3d-store";
import { NAV } from "../anat3/ctx";
import { setImgPlugin } from "../anat3/img3";
import { syncPins } from "../anat3/tools";
import { adaAset, kartuTunggu } from "../paket-dasar";
import { btn, icon } from "../ui/kit8";
import { gbr } from "../ui/gbr";
import { dsPopover } from "../ui/ds";
import { saatLepas } from "../ui/lepas";
import { gantiModel, hapusPaket, imporPaket, jt, mb, modelAktif, modelLama, PAKET, pasangPaket, pastikanModel, saatPaket, statusPaket, type KP } from "./aset";
import { toko, type Toko } from "./inti";
import { cariLab, kananJelajah, kiriJelajah, namaGrup, pilihGrup } from "./jelajah";
import { disposeAnat3D, penampil } from "./mesin";
import { butir } from "./soal";
import { Panggung, ST } from "./panggung";
import { tik } from "./tampil";

export type Bagian = "jelajah" | "belajar" | "latihan" | "klinis" | "tantangan" | "kemajuan";
export const BAGIAN: { id: Bagian; n: string; g: string; p: string }[] = [
	{ id: "jelajah", n: "Jelajah", g: "kompas", p: "Lihat, kupas, dan potong tubuh" }, { id: "belajar", n: "Belajar", g: "bukubiru", p: "Pelajaran, animasi, dan citra" }, { id: "latihan", n: "Latihan", g: "target", p: "Dua belas mode latihan" },
	{ id: "klinis", n: "Klinis", g: "fisik", p: "Kasus, tindakan, dan pemeriksaan" }, { id: "tantangan", n: "Tantangan", g: "trofi", p: "Tantangan harian dan pencapaian" }, { id: "kemajuan", n: "Kemajuan", g: "statistik", p: "Peta penguasaan dan laporan" },
];
export interface KonLab {
	hub: HubView; P: Panggung; T: Toko; hp: boolean; bagian: Bagian; akar: HTMLElement;
	gambarKiri: () => void; gambarKanan: () => void; /** lepaskan isi khusus panel kanan sehingga isi bagiannya kembali */ segar: () => void; /** isi panel kanan dengan sesuatu selain kartu struktur */ isiKanan: (f: (h: HTMLElement) => void) => void; buka: (b: Bagian) => void; latih: (ids: string[], judul: string) => void; modeLama: (id: string) => void; namaGrup: (i: number) => string; pilihGrup: (i: number) => void; lembar: (t: Lembar) => void;
	/** Tampilan tersimpan, diisi bagikan.ts setelah model siap. */ simpanan?: { n: () => number; isi: (h: HTMLElement) => void };
	/** Panel lebar tanpa panggung, untuk laporan kemajuan. */ luas: (on: boolean) => HTMLElement;
}
export type Lembar = "kecil" | "separuh" | "penuh";
/** Keadaan halaman yang bertahan antarkunjungan. */
export const HL = { bagian: "jelajah" as Bagian, kiri: true, kanan: true, lembar: "kecil" as Lembar, mode: "", latih: null as { ids: string[]; judul: string } | null, /** latihan yang terputus karena halamannya digambar ulang */ lanjut: null as unknown, tunda: null as ((k: KonLab) => void) | null };
export interface IsiBagian { kiri: (k: KonLab, h: HTMLElement) => void; kanan: (k: KonLab, h: HTMLElement) => void; masuk?: (k: KonLab) => void; keluar?: (k: KonLab) => void; pilih?: (k: KonLab, o: AObj | null) => void }
/** Dijalankan setiap kali model selesai dimuat, sebelum isi bagian digambar. */
export const SIAP: ((k: KonLab) => void)[] = [];
/** Isi tiap bagian didaftarkan dari berkasnya sendiri. */
export const ISI = new Map<Bagian, IsiBagian>([["jelajah", { kiri: kiriJelajah, kanan: kananJelajah }]]);

/** Halaman yang sedang tampil. Halaman lama ditutup lebih dulu, supaya sisa pembersihannya tidak menghentikan mode milik halaman baru. */
let KINI: KonLab | null = null;
/** Cara mengambil dan melanjutkan latihan yang sedang berjalan. Diisi oleh latihan.ts. */
export const LANJUT: { ambil: (() => unknown) | null; pulih: ((k: KonLab, x: unknown) => void) | null } = { ambil: null, pulih: null };
/** Halaman yang baru saja dilepas. Bila yang sama langsung digambar ulang (ponsel diputar, tema diganti, 3D dipulihkan), mode dan latihannya diteruskan. */
let SISA: { p: string; b: Bagian; m: string; lj: unknown; mdl: string; t: number } | null = null;
const tutupHalaman = (k: KonLab) => { if (KINI !== k) return; KINI = null; SISA = { p: k.hub.page, b: k.bagian, m: MODE_KINI(), lj: LANJUT.ambil?.() ?? null, mdl: modelAktif(), t: Date.now() }; ISI.get(k.bagian)?.keluar?.(k); };

export function renderLab(hub: HubView, el: HTMLElement) {
	/* halaman yang sama digambar ulang: mode yang sedang berjalan diteruskan */ if (KINI) tutupHalaman(KINI); const sisa = SISA; SISA = null; HL.lanjut = null; const nyambung = !!sisa && sisa.p === hub.page && HL.bagian === sisa.b && Date.now() - sisa.t < 4000; if (nyambung && sisa!.m && (!HL.mode || HL.mode === sisa!.m)) HL.mode = sisa!.m; else if (nyambung && !HL.tunda && !HL.latih) HL.lanjut = sisa!.lj;
	setImgPlugin(hub.plugin); el.addClass("mp-al-hal"); if (!adaAset("anat3d")) { kartuTunggu(el, hub.plugin, "anat3d", () => hub.renderPage()); /* model belum ada di perangkat: materinya tetap bisa dibaca */ window.setTimeout(() => { if (el.querySelector(".mp-tunggu") && !adaAset("anat3d")) void import("./dua-d").then((m) => m.daftarBaca(hub, el.createDiv("mp-al-2d"))); }, 700); return; } objects();
	const hp = Platform.isMobile || !!hub.bodyEl?.closest?.(".mp-narrow") || !!el.closest(".mp-narrow"), T = toko(hub), v = penampil(); (med(hub.plugin) as { anatSeen?: Record<string, string[]> }).anatSeen ??= {};
	const akar = el.createDiv({ cls: "mp-al" + (hp ? " is-hp" : "") }), kp = akar.createDiv("mp-al-kp"), bd = akar.createDiv("mp-al-bd"), kiri = createDiv("mp-al-ki"), kanan = createDiv("mp-al-ka"), pgw = bd.createDiv("mp-al-pw"), ls = createDiv("mp-al-lb");
	if (hp) { bd.appendChild(ls); } else { bd.prepend(kiri); bd.appendChild(kanan); }
	// ------------------------------------------------ tanpa WebGL
	if (!v.ok) { akar.addClass("is-tanpa3d"); if (MACET && MACET < 4) { MACET++; pgw.createDiv({ cls: "mp-al-muat", text: "Menyiapkan ulang tampilan 3D" }); window.setTimeout(() => { if (akar.isConnected) ulang3D(hub); }, 2500); return; } void import("./dua-d").then((m) => m.tanpa3D(hub, pgw, () => { MACET = 1; ulang3D(hub); })); return; }
	// ------------------------------------------------ kepala
	if (!hp) { const j = kp.createDiv("jd"); gbr(j, "anatomi", 28); const t = j.createDiv(); t.createEl("b", { text: "Anatomy Lab" }); }
	const nav = kp.createDiv({ cls: "nv", attr: { role: "tablist", "aria-label": "Bagian Anatomy Lab" } }), NB = new Map<Bagian, HTMLButtonElement>(); for (const b of BAGIAN) { const q = nav.createEl("button", { attr: { type: "button", role: "tab", "aria-label": `${b.n}. ${b.p}` } }); gbr(q, b.g, hp ? 20 : 22); q.createSpan({ text: b.n }); q.onclick = () => K.buka(b.id); NB.set(b.id, q); }
	const ck = kp.createDiv("cr"), ci = ck.createEl("input", { type: "search", attr: { placeholder: "Cari struktur", "aria-label": "Cari struktur", spellcheck: "false", autocomplete: "off", "data-nosave": "1" } }); icon(ck, "search", 16).addClass("ic"); const cr = ck.createDiv("hs"); const ap = hp ? createDiv("mp-al-ap") : kp; const md = tik(ap, "person-standing", "Model dan mutu", () => menuModel(hub, md), { cls: "md", teks: hp ? undefined : modelAktif().endsWith("hd") ? "HD" : "Ringan" }); if (hp) tik(ap, "search", "Cari struktur", () => { akar.toggleClass("is-cari", !akar.hasClass("is-cari")); if (akar.hasClass("is-cari")) ci.focus(); }, { cls: "cb" }); else { tik(kp, "panel-left", "Panel kiri", () => { HL.kiri = !HL.kiri; tata(); }, { on: HL.kiri }); tik(kp, "panel-right", "Panel kanan", () => { HL.kanan = !HL.kanan; tata(); }, { on: HL.kanan }); }
	const P = new Panggung(hub, pgw, { hp, pilih: (o) => { const I = ISI.get(K.bagian)!; if (I.pilih) I.pilih(K, o); else { KHUSUS = null; K.gambarKanan(); if (hp && o && HL.lembar === "kecil") return; } }, ubah: () => { if (K.bagian === "jelajah") K.gambarKiri(); }, penuh: () => tata(), macet: () => { if (MACET++ < 2) { ulang3D(hub); return; } const lagi = () => { MACET = 1; ulang3D(hub); }; P.gagal("Kartu grafis perangkat ini menghentikan tampilan 3D. Tutup aplikasi berat lain, lalu muat ulang.", lagi, () => { P.lepas(); pgw.empty(); akar.addClass("is-tanpa3d"); void import("./dua-d").then((m) => m.tanpa3D(hub, pgw, lagi)); }); }, bukaLapisan: () => { akar.removeClass("is-kn"); K.gambarKiri(); K.lembar(HL.lembar === "kecil" ? "separuh" : HL.lembar); } });
	if (hp) { P.el.appendChild(ap); const t = el.parentElement ? getComputedStyle(el).paddingLeft : "0px"; akar.style.setProperty("--mp-al-tepi", t); }
	let KHUSUS: ((h: HTMLElement) => void) | null = null, luasEl: HTMLElement | null = null;
	const jaga = (h: HTMLElement, f: () => void) => { const y = h.scrollTop; h.empty(); try { f(); } catch (e) { console.error("Anatomy Lab", e); h.createDiv({ cls: "mp-al-gl", text: `Bagian ini gagal digambar: ${(e as Error).message}` }); } h.scrollTop = y; };
	const K: KonLab = {
		hub, P, T, hp, akar, bagian: HL.bagian, segar: () => { KHUSUS = null; }, namaGrup: (i) => namaGrup(i), pilihGrup: (i) => pilihGrup(K, i), gambarKiri: () => jaga(kiri, () => ISI.get(K.bagian)!.kiri(K, kiri)), gambarKanan: () => { jaga(kanan, () => (KHUSUS ? KHUSUS(kanan) : ISI.get(K.bagian)!.kanan(K, kanan))); if (hp) { const ada = !!KHUSUS || P.terpilih().length > 0; akar.toggleClass("is-kn", ada || !kiri.childElementCount); } },
		isiKanan: (f) => { KHUSUS = f; kanan.scrollTop = 0; K.gambarKanan(); if (hp) { akar.addClass("is-kn"); if (HL.lembar === "kecil") K.lembar("separuh"); } else if (!HL.kanan) { HL.kanan = true; tata(); } }, lembar: (t) => { HL.lembar = t; tata(); }, latih: (ids, judul) => { HL.latih = { ids, judul }; K.buka("latihan"); }, modeLama: (id) => { HL.mode = id; const b = BAGIAN_MODE(id); if (K.bagian !== b) K.buka(b); else { ISI.get(b)?.keluar?.(K); masuk(); } },
		luas: (on) => { if (!luasEl) luasEl = bd.createDiv("mp-al-lu"); akar.toggleClass("is-luas", on); if (!on) luasEl.empty(); return luasEl; },
		buka: (b) => { ISI.get(K.bagian)?.keluar?.(K); K.luas(false); K.bagian = HL.bagian = b; KHUSUS = null; P.bebas(); P.modeKhusus(false); if (b !== "jelajah") P.pilih(null, { diam: true }); if (hp) K.lembar(b === "jelajah" ? "kecil" : "separuh"); masuk(); },
	};
	function masuk() { for (const [i, b] of NB) { b.toggleClass("is-on", i === K.bagian); b.setAttr("aria-selected", String(i === K.bagian)); } akar.dataset.bagian = K.bagian; NB.get(K.bagian)?.scrollIntoView({ block: "nearest", inline: "center" }); akar.removeClass("is-kn"); ISI.get(K.bagian)?.masuk?.(K); K.gambarKiri(); K.gambarKanan(); if (hp && K.bagian !== "jelajah") akar.toggleClass("is-kn", !!KHUSUS || !kiri.childElementCount); }
	// ------------------------------------------------ ukuran
	const tinggi = () => { if (!akar.isConnected) return; /* letak menurut tata letak, bukan letak di layar: animasi masuk halaman dan guliran tidak ikut dihitung, jadi panggungnya langsung berukuran akhir */ let atas = 0; for (let e: HTMLElement | null = akar; e; e = e.offsetParent as HTMLElement | null) atas += e.offsetTop + (e === akar ? 0 : e.clientTop); let b = window.innerHeight; if (hp) for (const n of [hub.contentEl.querySelector(".mp-bnav"), document.querySelector(".mobile-navbar")] as (HTMLElement | null)[]) { const t = n?.getBoundingClientRect(); if (t && t.height > 10 && t.top > window.innerHeight * .6) b = Math.min(b, t.top); } akar.style.setProperty("--al-t", `${Math.max(hp ? 420 : 480, Math.round(b - atas - (hp ? 0 : 10)))}px`); tutupi(); };
	/** Titik tengah gambar mengikuti bagian panggung yang tidak tertutup lembar bawah. */
	const tutupi = () => { if (akar.hasClass("is-main") || akar.hasClass("is-ajar")) return; /* latihan mengatur ruangnya sendiri */ if (!hp) { P.tutup(0); return; } P.tutup(HL.lembar === "separuh" ? Math.round(bd.clientHeight * .46) : HL.lembar === "kecil" ? 74 : 0); };
	function tata() { akar.toggleClass("is-tk", !HL.kiri); akar.toggleClass("is-tn", !HL.kanan); akar.toggleClass("is-penuh", ST.penuh); akar.dataset.lembar = HL.lembar; kp.querySelectorAll<HTMLElement>(".mp-al-t").forEach((b) => { if (b.ariaLabel === "Panel kiri") b.toggleClass("is-on", HL.kiri); if (b.ariaLabel === "Panel kanan") b.toggleClass("is-on", HL.kanan); }); tutupi(); window.setTimeout(tinggi, 30); }
	if (hp) {
		const g = ls.createEl("button", { cls: "gp", attr: { type: "button", "aria-label": "Naikkan atau turunkan lembar" } }); g.createSpan(); ls.append(kiri, kanan); let y0 = 0, h0 = 0, ge = false, st = false; g.onpointerdown = (e) => { y0 = e.clientY; h0 = ls.offsetHeight; ge = false; st = true; g.setPointerCapture(e.pointerId); ls.addClass("is-tarik"); };
		g.onpointermove = (e) => { if (!st) return; const d = y0 - e.clientY; if (Math.abs(d) > 6) ge = true; if (ge) ls.style.height = `${Math.max(60, Math.min(bd.clientHeight, h0 + d))}px`; }; g.onpointerup = g.onpointercancel = () => { if (!st) return; st = false; const h = ls.offsetHeight, H = bd.clientHeight; ls.removeClass("is-tarik"); ls.style.height = ""; if (ge) K.lembar(h < H * .26 ? "kecil" : h < H * .72 ? "separuh" : "penuh"); }; g.onclick = () => { if (ge) { ge = false; return; } K.lembar(HL.lembar === "kecil" ? "separuh" : "kecil"); };
	}
	window.addEventListener("resize", tinggi); window.visualViewport?.addEventListener("resize", tinggi); saatLepas(akar, () => { window.removeEventListener("resize", tinggi); window.visualViewport?.removeEventListener("resize", tinggi); lepasPaket(); tutupHalaman(K); });
	const lepasPaket = saatPaket(() => { if (akar.isConnected) void segarkan(); }); const segarkan = async () => { const a = modelAktif(); if ((await pastikanModel(hub)) !== a) hub.renderPage(); };
	KINI = K; /* hanya terisi oleh skrip uji */ const U = (globalThis as { __MEDPRO_UJI?: Record<string, unknown> }).__MEDPRO_UJI; if (U) { U.lab = K; U.butir = butir; }
	NAV.mode = (id) => K.modeLama(id); cariLab(K, ci, cr); ci.addEventListener("blur", () => window.setTimeout(() => { if (!ck.contains(document.activeElement)) { cr.removeClass("is-on"); if (hp) akar.removeClass("is-cari"); } }, 180)); akar.addEventListener("keydown", (e) => { if (!(e.target as HTMLElement).closest("input, textarea, select") && TOMBOL.f?.(e)) { e.preventDefault(); e.stopPropagation(); return; } if (e.key === "/" && !(e.target as HTMLElement).closest("input, textarea")) { e.preventDefault(); ci.focus(); } }, true);
	tata(); window.requestAnimationFrame(tinggi); if (!ISI.has(K.bagian)) K.bagian = HL.bagian = "jelajah"; masuk(); syncPins(P.ctx());
	void (async () => { const a = modelAktif(), b = await pastikanModel(hub); if (!akar.isConnected) return; if (a !== b) { hub.renderPage(); return; } tinggi(); await P.mulai(); if (!akar.isConnected) return; if (MACET) window.setTimeout(() => { if (akar.isConnected && !v.hilang) MACET = 0; }, 30000); for (const f of SIAP) try { f(K); } catch (e) { console.error("Anatomy Lab", e); } if (!BINGKAI) { BINGKAI = true; P.arahReg(false); } else P.pasUkuran(); v.saatUkur = () => { if (akar.isConnected) P.pasUkuran(); }; if (modelLama()) paketLama(K, bd); K.gambarKiri(); K.gambarKanan(); ISI.get(K.bagian)?.masuk?.(K); const f = HL.tunda; HL.tunda = null; f?.(K); const lj = HL.lanjut; HL.lanjut = null; if (lj && sisa?.mdl === modelAktif()) LANJUT.pulih?.(K, lj); })();
}
/** Model yang terpasang berasal dari versi sebelum 11.0: tetap bisa dilihat, tetapi tanpa penanda, perlekatan, dan data tetangga. */
function paketLama(k: KonLab, h: HTMLElement) {
	const id = modelAktif(), p = PAKET.find((x) => x.id === id)!, b = h.createDiv({ cls: "mp-al-bn", attr: { role: "status" } }); icon(b, "package-open", 18); b.createSpan({ cls: "tk", text: `Model yang terpasang masih versi lama. Penanda tulang, daerah perlekatan, dan sebagian latihan memerlukan model baru (${mb(p.b)}).` }); btn(b, "Pasang model baru", "download", () => void pasangPaket(k.hub, id).then((ok) => { if (ok) { b.remove(); ulang3D(k.hub); } }), "primary", { sm: true }); tik(b, "x", "Nanti saja", () => b.remove(), { u: 15 });
}
let BINGKAI = false, /** berapa kali mesin 3D dibuat ulang karena kartu grafis menghentikannya */ MACET = 0;
const ulang3D = (hub: HubView) => { disposeAnat3D(); hub.renderPage(); };
/** Tombol papan ketik yang ditangani latihan yang sedang berjalan. */
export const TOMBOL: { f: ((e: KeyboardEvent) => boolean) | null } = { f: null };
/** Bagian tempat sebuah mode dari atlas sebelumnya ditampilkan. Diisi oleh mode-lama.ts. */
let BAGIAN_MODE: (id: string) => Bagian = () => "belajar", MODE_KINI: () => string = () => "";
export const aturBagianMode = (f: (id: string) => Bagian, kini: () => string) => { BAGIAN_MODE = f; MODE_KINI = kini; };
export const bagianMode = (id: string): Bagian => BAGIAN_MODE(id);

/** Pengelola model: jenis tubuh, mutu, ukuran paket, pasang, perbarui, dan hapus. */
function menuModel(hub: HubView, b: HTMLElement) {
	dsPopover(hub.contentEl, b, (p, tutup) => {
		p.addClass("mp-al-pop", "is-model"); p.createDiv({ cls: "jd", text: "Model yang dipakai" }); const l = p.createDiv("pk"), g = async () => {
			const st = await statusPaket(hub), a = modelAktif(); if (!p.isConnected) return; l.empty(); for (const x of PAKET) {
				const s = st[x.id], on = a === x.id, r = l.createDiv({ cls: "pr" + (on ? " is-on" : "") }), t = r.createDiv("t"); t.createEl("b", { text: x.n }); t.createSpan({ text: `${mb(s.ada ? s.ukur : x.b)}, ${jt(x.t)}` }); if (s.sibuk) t.createSpan({ cls: "st", text: s.pesan }); else if (s.lama && !s.ada) t.createSpan({ cls: "st", text: `Paket lama ${mb(s.lama)} masih ada, bisa diganti yang baru` }); const k = r.createDiv("k");
				if (on) { k.createSpan({ cls: "ak", text: "Dipakai" }); if (s.lama && !s.ada && !s.sibuk) btn(k, `Perbarui ${mb(x.b)}`, "download", () => void pasangPaket(hub, x.id).then((ok) => { if (ok) { tutup(); ulang3D(hub); } }), "primary", { sm: true }); } else if (s.ada || x.id === "m") btn(k, "Pakai", "", () => { tutup(); void gantiModel(hub, { jenis: x.id.startsWith("f") ? "f" : "m", hd: x.id.endsWith("hd") }).then((r2) => { if (r2) hub.renderPage(); }); }, "", { sm: true }); else if (!s.sibuk) btn(k, `Unduh ${mb(x.b)}`, "download", () => void pasangPaket(hub, x.id).then((ok) => { if (ok) { tutup(); void gantiModel(hub, { jenis: x.id.startsWith("f") ? "f" : "m", hd: x.id.endsWith("hd") }).then(() => hub.renderPage()); } }), "primary", { sm: true });
				if (s.ada && x.id !== "m") tik(k, "trash-2", `Hapus ${x.n}`, () => void hapusPaket(hub, x.id).then((ok) => { if (ok) { if (on) hub.renderPage(); else void g(); } }), { u: 15 }); else if (!s.ada && x.id !== "m" && !s.sibuk) tik(k, "file-up", `Pasang ${x.n} dari berkas`, () => imporPaket(hub, x.id as KP, () => void g()), { u: 15 });
			}
		}; void g(); const lp = saatPaket(() => { if (p.isConnected) void g(); else lp(); }); p.createDiv({ cls: "kt", text: `Model ringan sudah cukup untuk semua latihan. HD hanya menambah kehalusan permukaan. Paket yang dipakai sekarang memuat ${objects().length.toLocaleString("id-ID")} bentuk, ${jt(systems().reduce((q, s) => q + s.nt, 0))}${(head().gen ?? 1) < 4 ? ", format lama" : ""}.` });
	});
}

