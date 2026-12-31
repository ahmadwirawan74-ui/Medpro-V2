/**
 * Anatomy Lab — menyimpan, membagikan, mengekspor, dan mengajar dengan tampilan model.
 * Bentuk tautan obsidian://medpro-anat, blok kode medpro-anat, sesi berpin, dan slide dari versi sebelumnya tetap terbaca.
 */
import { normalizePath, Notice, Platform } from "obsidian";
import { ilmu, isFemale, objects, type AObj } from "../anat3d-store";
import { pins, syncPins, type ASess } from "../anat3/tools";
import { blockFor, export3D, jalurBebas, qrSvgByte, SKIN, stateLink, takePendingState, ux, type AState, type UXHost } from "../anat3/ux58";
import { store } from "../anat3/ui58";
import { isoDay } from "../kit";
import { med } from "../medis";
import { dsConfirm, dsDrawer, dsMenuItem, dsPopover, dsPrompt } from "../ui/ds";
import { btn } from "../ui/kit8";
import { saatLepas } from "../ui/lepas";
import { SIAP, type KonLab } from "./halaman";
import { simpan, toko } from "./inti";
import { modeAktif } from "./mode-lama";
import { ST } from "./panggung";
import { butirDari } from "./soal";
import { SISTEM, type Sis } from "./sistem";
import { namaU, polos, tik } from "./tampil";

/** Tambahan pada keadaan tersemat: pilihan sistem dan regio Anatomy Lab. Versi lama mengabaikannya dan tetap memakai `l`. */
export interface KeadaanLab extends AState { a?: { s: string; r?: string; d?: "l" | "r"; b?: 1; h?: 1; t?: 1; p?: number; x?: string[]; ct?: number } }
const lapisKeSistem = (L: string[]): Sis[] => { const S = new Set<Sis>(); for (const s of SISTEM) if (s.lap.some((x) => L.includes(x)) && !(s.id === "ikat" || (s.id === "indra" && !L.includes("7")))) S.add(s.id); return [...S]; };

/** Rekam tampilan sekarang: mode, sistem, regio, kamera, potongan, dan struktur terpilih. */
export function rekam(k: KonLab, judul?: string): KeadaanLab {
	const v = k.P.v, c = v.getCam(), r4 = (x: number) => Math.round(x * 1e4) / 1e4, O = objects(), x = [...ST.buang].map((i) => O[i]?.n).filter(Boolean).slice(0, 40), m = modeAktif(), o = k.P.terpilih()[0];
	return { v: 1, m: m || "jelajah", s: isFemale() ? "f" : "m", c: [...c.p, ...c.t, ...v.camera.up.toArray()].map(r4), l: [...v.visible], sel: o?.n, cl: ST.clip !== "none" ? [ST.clip, r4(ST.ct), ST.cb] : undefined, t: judul, a: m ? undefined : { s: ST.sis.join("."), r: ST.reg || undefined, d: ST.sisi || undefined, b: ST.batang ? 1 : undefined, h: ST.separuh ? 1 : undefined, t: ST.tembus ? 1 : undefined, p: ST.pudar || undefined, x: x.length ? x : undefined } };
}
/** Kembalikan tampilan yang pernah direkam, juga yang dibuat versi sebelum 11.0. */
export async function terapkan(k: KonLab, st: KeadaanLab): Promise<void> {
	const P = k.P, v = P.v, tunggu = (t: number) => new Promise((r) => window.setTimeout(r, t));
	if (st.m && st.m !== "jelajah") { k.modeLama(st.m); await tunggu(500); if (!k.akar.isConnected) return; }
	else {
		if (k.bagian !== "jelajah") k.buka("jelajah"); const a = st.a, N = new Map(objects().map((o) => [o.n, o.i])), S = a ? (a.s.split(".").filter((x) => SISTEM.some((s) => s.id === x)) as Sis[]) : lapisKeSistem(st.l ?? []);
		P.ubah(() => { if (S.length) ST.sis = S; ST.reg = a?.r ?? ""; ST.sisi = a?.d ?? ""; ST.batang = !!a?.b; ST.separuh = !!a?.h; ST.tembus = !!a?.t; ST.pudar = a?.p ?? 0; ST.paksa.clear(); ST.buang = new Set((a?.x ?? []).map((n) => N.get(n)).filter((i): i is number => i !== undefined)); ST.clip = st.cl ? (st.cl[0] as "x") : "none"; if (st.cl) { ST.ct = st.cl[1]; ST.cb = st.cl[2]; } }); if (st.cl) P.terapPotong(false); else v.setClip("none"); P.gambarBilah();
	}
	if (st.sel) { const o = objects().find((x) => x.n === st.sel); if (o) P.pilih(o, { fokus: !st.c }); }
	if (st.c && st.c.length >= 6) { const q = v.otomatis; v.otomatis = false; v.setCam({ p: st.c.slice(0, 3), t: st.c.slice(3, 6), up: st.c.length >= 9 ? st.c.slice(6, 9) : undefined }, false); v.otomatis = q; } v.requestRender();
}
/** Tautan atau blok kode dibuka sebelum halaman siap: keadaannya diterapkan setelah model dimuat. */
export function terapkanTertunda(k: KonLab) { const st = takePendingState(); if (st) void terapkan(k, st); }

const judulKini = (k: KonLab) => { const o = k.P.terpilih()[0]; return o ? namaU(o.base) : "Anatomy Lab"; };
const bersih = (t: string) => t.replace(/[\\/:*?"<>|#^[\]]/g, "").trim().slice(0, 60);
async function folder(k: KonLab, sub: string): Promise<string> { const V = k.hub.plugin.app.vault, d = normalizePath(`${k.hub.plugin.data.settings.noteFolder || "MedPro"}/${sub}`); try { if (!(await V.adapter.exists(d))) await V.createFolder(d); } catch { /* sudah ada */ } return d; }
const biner = (u: string): ArrayBuffer => { const b = atob(u.split(",")[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
const salin = async (t: string, kabar: string) => { try { await navigator.clipboard.writeText(t); new Notice(kabar); } catch { new Notice("Papan klip tidak bisa diakses di perangkat ini"); } };
async function catatanBaru(k: KonLab) {
	const V = k.hub.plugin.app.vault, j = judulKini(k), st = rekam(k, j), d = await folder(k, "Atlas 3D"), cap = isoDay(); let img = ""; try { const u = k.P.v.snapshot(true); if (u) { const g = jalurBebas(V, `${d}/${bersih(j)} ${cap}`, "png"); await V.createBinary(g, biner(u)); img = g.slice(g.lastIndexOf("/") + 1); } } catch { img = ""; }
	const p = jalurBebas(V, `${d}/${bersih(j)} ${cap}`, "md"); await V.create(p, [`# ${j}`, "", img ? `![[${img}]]` : "", "", blockFor(st), "", `[Buka di Anatomy Lab](${stateLink(st)})`, ""].join("\n")); new Notice(`Catatan dibuat: ${p}`); try { await k.hub.app.workspace.openLinkText(p, "", true); } catch { /* catatan tetap tersimpan */ }
}
async function pelat(k: KonLab, terang: boolean) { const j = judulKini(k), u = k.P.v.plate({ title: j, light: terang, numbered: k.P.v.atlasNumbered }); if (!u) { new Notice("Pelat tidak bisa dibuat"); return; } const p = jalurBebas(k.hub.plugin.app.vault, `${await folder(k, "Atlas 3D")}/Pelat ${bersih(j)}${terang ? "" : " gelap"}`, "png"); await k.hub.plugin.app.vault.createBinary(p, biner(u)); new Notice(`Pelat disimpan: ${p}`); }
/** Pelat menjadi kartu tutup gambar; tiap label tertutup dan jawabannya nama strukturnya. */
function keOklusi(k: KonLab) {
	const j = judulKini(k), B: { x: number; y: number; w: number; h: number; t: string }[] = [], u = k.P.v.plate({ title: j, light: true, numbered: false, boxes: B }); if (!u) { new Notice("Gambar tidak bisa dibuat"); return; } if (!B.length) { new Notice("Belum ada label di layar. Pilih struktur atau nyalakan label dulu."); return; }
	const i = new Image(); i.onload = () => { const R = B.map((b, n) => ({ x: +Math.max(0, b.x).toFixed(4), y: +Math.max(0, b.y).toFixed(4), w: +Math.min(1, b.w).toFixed(4), h: +Math.min(1, b.h).toFixed(4), id: `a${n}${Date.now().toString(36).slice(-3)}`, l: b.t })); void import("../rn/io").then(({ openIoEditor }) => openIoEditor(k.hub, undefined, undefined, { img: u, t: `Anatomi: ${j}`, rects: R, w: i.naturalWidth, h: i.naturalHeight })); }; i.src = u;
}
const inang = (k: KonLab): UXHost => ({ hub: k.hub, v: k.P.v } as unknown as UXHost);
function kodeQR(k: KonLab, st: AState, j: string) { dsDrawer(k.hub.contentEl, j, (b) => { b.addClass("mp-al-qr"); const q = b.createDiv("q"); try { q.innerHTML = qrSvgByte(stateLink(st), 280); } catch (e) { console.error("Kode QR", e); q.setText("Tampilan ini terlalu panjang untuk kode QR. Pakai tautan atau blok kode."); } b.createDiv({ cls: "kt", text: "Pindai dengan HP yang memasang Obsidian dan MedPro. Anatomy Lab terbuka pada tampilan yang sama." }); btn(b, "Salin tautannya", "link", () => void salin(stateLink(st), "Tautan disalin"), "", { sm: true }); }); }
/** Laci bagikan dan ekspor. */
export function bukaBagikan(k: KonLab) {
	const j = judulKini(k), st = rekam(k, j), p = k.P.terpilih(), tampak = () => objects().filter((o) => k.P.v.visible.has(o.sys) && !k.P.v.isHidden(o));
	dsDrawer(k.hub.contentEl, "Bagikan dan ekspor", (b, tutup) => {
		b.addClass("mp-al-bg"); const M = (ic: string, n: string, s: string, on: () => void) => dsMenuItem(b, { icon: ic, label: n, sub: s, on: () => { tutup(); on(); } }), H = (t: string) => b.createDiv({ cls: "mp-al-j", text: t });
		H("Tampilan ini"); M("link", "Salin tautan", "Tempel di catatan mana pun; membukanya mengembalikan tampilan ini", () => void salin(`[${j}](${stateLink(st)})`, "Tautan disalin")); M("square-code", "Salin blok kode", "Kartu interaktif di dalam catatan Obsidian", () => void salin(blockFor(st), "Blok kode disalin")); M("file-plus", "Buat catatan baru", "Berisi gambar, blok kode, dan tautannya", () => void catatanBaru(k)); M("qr-code", "Kode QR", "Buka tampilan yang sama di HP", () => kodeQR(k, st, j)); M("bookmark-plus", "Simpan sebagai tampilan tersimpan", "Beserta pin dan catatannya", () => void simpanTampilan(k));
		H("Gambar"); M("image", "Pelat berlabel, latar terang", "Cocok untuk dicetak", () => void pelat(k, true)); M("image", "Pelat berlabel, latar gelap", "Cocok untuk slide", () => void pelat(k, false)); M("square-dashed", "Jadikan kartu tutup gambar", "Setiap label tertutup dan menjadi satu soal flashcard", () => keOklusi(k));
		H("Berkas 3D"); const eks = async (os: AObj[], f: "glb" | "stl", n: string) => { if (os.length > 600 && !(await dsConfirm(k.hub.contentEl, { title: `Ekspor ${os.length.toLocaleString("id-ID")} struktur?`, message: "Berkasnya bisa puluhan megabita dan perlu beberapa saat.", confirm: "Ekspor" }))) return; await export3D(inang(k), os, f, n); }; if (p.length) { M("box", `Ekspor ${p.length > 1 ? `${p.length} struktur` : namaU(p[0].base)} (STL)`, "Untuk cetak 3D", () => void eks(p, "stl", bersih(j))); M("box", `Ekspor ${p.length > 1 ? `${p.length} struktur` : namaU(p[0].base)} (GLB)`, "Untuk PowerPoint dan penampil 3D", () => void eks(p, "glb", bersih(j))); } M("boxes", "Ekspor semua yang tampak (GLB)", "Beserta berkas atribusi lisensinya", () => void eks(tampak(), "glb", `Anatomy Lab ${isoDay()}`)); b.createDiv({ cls: "kt", text: "Model berlisensi CC BY-SA 4.0 dan sebagian isinya hanya untuk penggunaan nonkomersial. Berkas ekspor selalu disertai atribusinya." });
	});
}

// ---------------------------------------------------------------- tampilan tersimpan (sesi berpin)
interface Simpanan { anatSess?: (ASess & { lab?: KeadaanLab })[]; anatPins?: ReturnType<typeof pins> }
const gudang = (k: KonLab) => med(k.hub.plugin) as unknown as Simpanan;
export const tersimpan = (k: KonLab) => gudang(k).anatSess ?? [];
export async function simpanTampilan(k: KonLab) {
	const s = await dsPrompt(k.hub.contentEl, { title: "Simpan tampilan", label: "Nama", value: judulKini(k), confirm: "Simpan" }); if (!s?.trim()) return; const st = rekam(k, s.trim()), c = k.P.v.getCam(), O = objects(); (gudang(k).anatSess ??= []).unshift({ id: Math.random().toString(36).slice(2, 9), name: s.trim(), ts: Date.now(), layers: st.l ?? [], cam: { p: [...c.p], t: [...c.t] }, hidden: [...ST.buang].map((i) => O[i]?.n).filter(Boolean), clip: ST.clip, clipT: ST.ct, pins: JSON.parse(JSON.stringify(pins(k.hub))), sel: st.sel, lab: st }); k.hub.plugin.requestSave(); k.P.toast("Tampilan tersimpan"); if (k.bagian === "jelajah") k.gambarKiri();
}
export async function bukaTampilan(k: KonLab, x: ASess & { lab?: KeadaanLab }) {
	const s = gudang(k); if ((s.anatPins?.length ?? 0) && JSON.stringify(s.anatPins) !== JSON.stringify(x.pins) && !(await dsConfirm(k.hub.contentEl, { title: `Buka ${x.name}?`, message: `Tampilan ini punya ${x.pins.length} pin sendiri. Pin yang sekarang (${s.anatPins!.length}) diganti; simpan dulu sebagai tampilan bila masih diperlukan.`, confirm: "Buka" }))) return;
	s.anatPins = JSON.parse(JSON.stringify(x.pins)); k.hub.plugin.requestSave(); await terapkan(k, x.lab ?? { v: 1, l: x.layers, c: [...x.cam.p, ...x.cam.t], sel: x.sel, cl: x.clip && x.clip !== "none" ? [x.clip, x.clipT, false] : undefined, a: undefined }); if (!x.lab && x.hidden?.length) { const N = new Map(objects().map((o) => [o.n, o.i])); k.P.ubah(() => { for (const n of x.hidden) { const i = N.get(n); if (i !== undefined) ST.buang.add(i); } }); } syncPins(k.P.ctx()); k.gambarKiri();
}
/** Daftar tampilan tersimpan pada panel kiri Jelajah. */
export function daftarTersimpan(k: KonLab, h: HTMLElement) {
	const g = () => { h.empty(); for (const x of tersimpan(k)) { const r = h.createDiv("mp-al-sv"), b = r.createEl("button", { cls: "n", attr: { type: "button" } }); b.createEl("b", { text: x.name }); b.createSpan({ text: `${new Date(x.ts).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}${x.pins.length ? `, ${x.pins.length} pin` : ""}` }); b.onclick = () => void bukaTampilan(k, x); tik(r, "trash-2", `Hapus ${x.name}`, () => void dsConfirm(k.hub.contentEl, { title: `Hapus ${x.name}?`, message: "Pin dan catatan di dalam tampilan ini ikut terhapus.", confirm: "Hapus", danger: true }).then((y) => { if (!y) return; const s = gudang(k); s.anatSess = (s.anatSess ?? []).filter((z) => z.id !== x.id); k.hub.plugin.requestSave(); g(); }), { u: 15 }); } btn(h, "Simpan tampilan ini", "bookmark-plus", () => void simpanTampilan(k), "ghost", { sm: true }); }; g();
}

// ---------------------------------------------------------------- aksesibilitas
export interface Akses { besar?: boolean; ramah?: boolean; tajam?: boolean; kulit?: number; nomor?: boolean }
/** Pengaturan lama tersimpan per perangkat; sekali disalin, selanjutnya ikut sinkron bersama data MedPro. */
export function akses(k: KonLab): Akses { const A = toko(k.hub).atur as { akses?: Akses }; if (!A.akses) { const u = ux(); A.akses = { besar: u.big, ramah: u.cb, tajam: u.hc, kulit: u.skin, nomor: u.num }; } return A.akses; }
export function pasangAkses(k: KonLab) { const a = akses(k), v = k.P.v; v.setRamahWarna(!!a.ramah); v.setSkinTone(SKIN[a.kulit ?? 0]?.m ?? null); v.atlasNumbered = !!a.nomor; k.akar.toggleClass("is-besar", !!a.besar); k.akar.toggleClass("is-tajam", !!a.tajam); }
export function menuAkses(k: KonLab, b: HTMLElement) {
	dsPopover(k.hub.contentEl, b, (p) => {
		p.addClass("mp-al-pop"); p.createDiv({ cls: "jd", text: "Aksesibilitas" }); const a = akses(k), ubah = () => { simpan(k.hub); pasangAkses(k); k.P.v.requestRender(); if (k.bagian === "kemajuan") { k.gambarKiri(); k.gambarKanan(); } }, tg = (n: string, d: string, on: boolean, f: (v: boolean) => void) => { const l = p.createEl("label", { cls: "tg" }), c = l.createEl("input", { type: "checkbox" }); c.checked = on; const t = l.createDiv(); t.createSpan({ text: n }); t.createEl("small", { text: d }); c.onchange = () => { f(c.checked); ubah(); }; };
		tg("Label dan nama lebih besar", "Mudah dibaca dari jauh", !!a.besar, (v) => { a.besar = v; }); tg("Warna ramah buta warna", "Biru, jingga, dan ungu menggantikan hijau dan merah", !!a.ramah, (v) => { a.ramah = v; }); tg("Kontras tinggi", "Garis tepi dan teks lebih tegas", !!a.tajam, (v) => { a.tajam = v; }); tg("Label bernomor", "Nama diganti nomor, untuk pelat latihan", !!a.nomor, (v) => { a.nomor = v; }); tg("Tanpa gerak berlebihan", "Kamera berpindah langsung, tidak melayang", toko(k.hub).atur.tenang, (v) => { toko(k.hub).atur.tenang = v; k.P.v.tenang = v; });
		p.createDiv({ cls: "jd", text: "Warna kulit model" }); const g = p.createDiv("g2"); for (const [i, s] of SKIN.entries()) { const q = g.createEl("button", { text: s.n, cls: (a.kulit ?? 0) === i ? "is-on" : "", attr: { type: "button" } }); q.onclick = () => { a.kulit = i; ubah(); g.querySelectorAll("button").forEach((x, n) => x.toggleClass("is-on", n === i)); }; }
	});
}

// ---------------------------------------------------------------- mode mengajar
interface Slide { st: AState; title: string; ink?: string }
let AJAR: (() => void) | null = null; export const sedangMengajar = () => !!AJAR;
/** Layar bersih dengan penunjuk laser, coretan, dan slide. Slide dari versi sebelumnya tetap terbaca. */
export function mengajar(k: KonLab) {
	AJAR?.(); const P = k.P, el = P.el, penuh = ST.penuh; let S = store.get<Slide[]>("slides", []), i = -1, alat: "putar" | "laser" | "coret" = "laser", warna = "#ef4444", rf = 0; ST.penuh = true; P.o.penuh?.(true); P.modeKhusus(true, true); k.akar.addClass("is-ajar"); window.setTimeout(() => { if (AJAR) P.tutup(k.hp ? 60 : 0); }, 60);
	const cv = el.createEl("canvas", { cls: "mp-al-coret" }), g = cv.getContext("2d")!, jejak: [number, number, number][] = [], W = () => el.clientWidth, H = () => el.clientHeight, pas = () => { const d = Math.min(2, devicePixelRatio || 1), lama = cv.width ? cv.toDataURL() : ""; cv.width = W() * d; cv.height = H() * d; g.setTransform(d, 0, 0, d, 0, 0); if (lama && alat !== "laser") { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, W(), H()); im.src = lama; } }, kosong = () => g.clearRect(0, 0, W(), H()); pas(); const ro = new ResizeObserver(pas); ro.observe(el);
	const titik = (e: PointerEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, laser = () => { const t = performance.now(); while (jejak.length && t - jejak[0][2] > 420) jejak.shift(); kosong(); g.lineCap = "round"; for (let n = 1; n < jejak.length; n++) { const a = jejak[n - 1], b = jejak[n], u = 1 - (t - b[2]) / 420; g.strokeStyle = `rgba(239,68,68,${(u * .8).toFixed(2)})`; g.lineWidth = 7 * u + 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } const b = jejak[jejak.length - 1]; if (b) { g.fillStyle = "#ef4444"; g.beginPath(); g.arc(b[0], b[1], 6, 0, 7); g.fill(); } rf = jejak.length && alat === "laser" ? window.requestAnimationFrame(laser) : 0; }; let akhir: [number, number] | null = null;
	cv.onpointerdown = (e) => { if (alat === "coret") { akhir = titik(e); try { cv.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah lepas */ } } }; cv.onpointermove = (e) => { const p = titik(e); if (alat === "laser") { jejak.push([...p, performance.now()]); if (!rf) rf = window.requestAnimationFrame(laser); } else if (akhir) { g.strokeStyle = warna; g.lineWidth = 3.5; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(...akhir); g.lineTo(...p); g.stroke(); akhir = p; } }; cv.onpointerup = cv.onpointercancel = () => { akhir = null; };
	const t = el.createDiv({ cls: "mp-al-ajar", attr: { role: "toolbar", "aria-label": "Alat mengajar" } }), B = new Map<string, HTMLElement>(), pakai = (a: typeof alat) => { alat = a; cv.toggleClass("is-lewat", a === "putar"); if (a !== "coret") kosong(); for (const [n, x] of B) { x.toggleClass("is-on", n === a); x.setAttr("aria-pressed", String(n === a)); } };
	B.set("putar", tik(t, "hand", "Putar model", () => pakai("putar"))); B.set("laser", tik(t, "mouse-pointer-2", "Penunjuk laser", () => pakai("laser"))); B.set("coret", tik(t, "pen-line", "Mencoret", () => pakai("coret"))); for (const w of ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#ffffff"]) { const b = t.createEl("button", { cls: "wr", attr: { type: "button", "aria-label": "Warna coretan" } }); b.style.background = w; b.onclick = () => { warna = w; pakai("coret"); }; } tik(t, "eraser", "Hapus coretan", kosong); t.createSpan("sp"); const no = createSpan("no"), tulis = () => no.setText(S.length ? `${i + 1}/${S.length}` : "0 slide"), ke = (n: number) => { if (!S.length) return; i = Math.max(0, Math.min(S.length - 1, n)); kosong(); const s = S[i]; void terapkan(k, s.st).then(() => { P.modeKhusus(true, true); if (s.ink) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, W(), H()); im.src = s.ink; pakai("coret"); } }); P.toast(s.title); tulis(); };
	tik(t, "chevron-left", "Slide sebelumnya (panah kiri)", () => ke(i - 1)); t.appendChild(no); tik(t, "chevron-right", "Slide berikutnya (panah kanan)", () => ke(i + 1)); tik(t, "plus", "Simpan tampilan dan coretan sebagai slide", () => void dsPrompt(k.hub.contentEl, { title: "Slide baru", label: "Judul", value: P.terpilih()[0] ? judulKini(k) : `Slide ${S.length + 1}`, confirm: "Simpan" }).then((n) => { if (n === null) return; S.push({ st: rekam(k, n), title: n || `Slide ${S.length + 1}`, ink: alat === "coret" ? cv.toDataURL("image/png") : undefined }); i = S.length - 1; store.set("slides", S); tulis(); P.toast("Slide tersimpan"); }));
	tik(t, "ellipsis", "Slide lain", (e) => dsPopover(k.hub.contentEl, e.currentTarget as HTMLElement, (p, tutup) => { const M = (ic: string, n: string, on: () => void) => dsMenuItem(p, { icon: ic, label: n, on: () => { tutup(); on(); } }); M("file-text", "Simpan semua slide sebagai catatan", () => void slideKeCatatan(k, S)); M("qr-code", "Bagikan slide ini lewat kode QR", () => { const s = S[i]; kodeQR(k, s ? s.st : rekam(k), s ? s.title : judulKini(k)); }); if (S.length) M("trash-2", "Hapus semua slide", () => void dsConfirm(k.hub.contentEl, { title: `Hapus ${S.length} slide?`, message: "Catatan yang sudah dibuat dari slide tidak ikut terhapus.", confirm: "Hapus", danger: true }).then((y) => { if (y) { S = []; i = -1; store.set("slides", S); tulis(); } })); })); t.createSpan("sp"); tik(t, "x", "Keluar dari mode mengajar (Esc)", () => AJAR?.());
	const tombol = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest?.("input, textarea")) return; const f = e.key === "ArrowRight" || e.key === "PageDown" ? () => ke(i + 1) : e.key === "ArrowLeft" || e.key === "PageUp" ? () => ke(i - 1) : e.key === "Escape" ? () => AJAR?.() : null; if (f) { e.preventDefault(); e.stopPropagation(); f(); } }; document.addEventListener("keydown", tombol, true);
	AJAR = () => { AJAR = null; document.removeEventListener("keydown", tombol, true); ro.disconnect(); window.cancelAnimationFrame(rf); cv.remove(); t.remove(); k.akar.removeClass("is-ajar"); if (!el.isConnected) return; P.tutup(0); ST.penuh = penuh; P.o.penuh?.(penuh); if (!modeAktif()) P.modeKhusus(false); else P.modeKhusus(true); P.gambarAksi(); }; tulis(); pakai(Platform.isMobile ? "putar" : "laser");
}
async function slideKeCatatan(k: KonLab, S: Slide[]) { if (!S.length) { new Notice("Belum ada slide"); return; } const p = jalurBebas(k.hub.plugin.app.vault, `${await folder(k, "Atlas 3D")}/Presentasi anatomi ${isoDay()}`, "md"); await k.hub.plugin.app.vault.create(p, ["# Presentasi anatomi", "", ...S.flatMap((s, i) => [`## ${i + 1}. ${polos(s.title)}`, "", blockFor(s.st), ""])].join("\n")); new Notice(`Slide disimpan sebagai catatan: ${p}`); }

// ---------------------------------------------------------------- sambungan ke halaman
/** Tambahan menu "Alat lain" dan bilah struktur terpilih. */
/** Struktur yang dipilih beserta tetangga terdekatnya, supaya latihannya membedakan hal yang mudah tertukar. */
function latihSekitar(k: KonLab, o: AObj) { const L = [o.base, ...(ilmu(o.base)?.tetangga ?? []).sort((a, b) => b.porsi - a.porsi).map((t) => t.base)].filter((b, i, A) => A.indexOf(b) === i && butirDari(b)).slice(0, 10); if (L.length < 2) { k.P.toast("Struktur ini belum punya tetangga yang bisa dilatihkan"); return; } k.latih(L, `${namaU(o.base)} dan tetangganya`); }
export function pasangBagikan(k: KonLab) {
	const P = k.P; pasangAkses(k); P.v.tenang = toko(k.hub).atur.tenang; P.menuTambahan = (p, tutup) => { p.createDiv("mp-al-gm"); const M = (ic: string, n: string, on: () => void) => dsMenuItem(p, { icon: ic, label: n, on: () => { tutup(); on(); } }); M("share-2", "Bagikan dan ekspor", () => bukaBagikan(k)); M("bookmark-plus", "Simpan tampilan ini", () => void simpanTampilan(k)); M("presentation", "Mode mengajar", () => mengajar(k)); M("accessibility", "Aksesibilitas", () => menuAkses(k, P.tombolLain ?? P.el)); }; P.aksiTambahan = (g, o) => { tik(g, "target", "Latih struktur ini dan tetangganya", () => latihSekitar(k, o)); };
}
SIAP.push((k) => { pasangBagikan(k); k.simpanan = { n: () => tersimpan(k).length, isi: (h) => daftarTersimpan(k, h) }; terapkanTertunda(k); saatLepas(k.akar, () => AJAR?.()); });
