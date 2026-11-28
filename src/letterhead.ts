/**
 * MedPro 2.3 — Kop surat & tanda tangan.
 * Identitas faskes (logo kiri/kanan, nama, alamat, kontak, kode/izin faskes), tanda tangan dokter (digambar di layar
 * atau foto — latar putih dihapus otomatis), stempel, dan format nomor surat. Dipakai otomatis oleh `kop()` dan blok
 * `sign` di semua PDF (surat medis, resep, CPPT, SBAR, visum, sertifikat kematian, dll).
 * Gambar disimpan sebagai data URL kecil (≤ 600 px) di pengaturan plugin — bukan data pasien.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { med } from "./medis";
import { setLetterhead } from "./med-pdf";
import { btn, card, note, pageHead, select, seg, text, toggle } from "./kit";
import type FlashcardPlugin from "./main";

export interface Letterhead {
	on: boolean; name: string; sub: string; addr: string; phone: string; email: string; code: string;
	logoL: string; logoR: string; ttd: string; stamp: string; useTtd: boolean; useStamp: boolean;
	color: string; line: "double" | "single" | "none"; align: "center" | "left";
	fmt: string; reset: "tahun" | "bulan" | "tidak"; counters: Record<string, number>; period: Record<string, string>;
	docTitle: string; nip: string; str: string;
}
export const DEF_LH: Letterhead = { on: false, name: "", sub: "", addr: "", phone: "", email: "", code: "", logoL: "", logoR: "", ttd: "", stamp: "", useTtd: true, useStamp: false, color: "#0f172a", line: "double", align: "center", fmt: "{no3}/{kode}/{faskes}/{blnr}/{thn}", reset: "tahun", counters: {}, period: {}, docTitle: "", nip: "", str: "" };

export function lh(p: FlashcardPlugin): Letterhead {
	const m = med(p) as ReturnType<typeof med> & { lh?: Letterhead };
	m.lh = { ...DEF_LH, ...(m.lh ?? {}) };
	m.lh.counters ??= {}; m.lh.period ??= {};
	return m.lh;
}
/** Panggil saat plugin dimuat & setiap pengaturan berubah. */
export function syncLetterhead(p: FlashcardPlugin) {
	const L = lh(p); const d = med(p).doc;
	setLetterhead(L.on ? { ...L, docName: d?.name ? (d.name.toLowerCase().startsWith("dr") ? d.name : `dr. ${d.name}`) : "", sip: d?.sip ?? "" } : null);
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const abbr = (s: string) => s.split(/\s+/).filter((w) => w && !/^(dan|&|di|ke)$/i.test(w)).map((w) => w[0]).join("").toUpperCase().slice(0, 6);
/** Isi template nomor surat. Token: {no} {no3} {no4} {kode} {faskes} {bln} {blnr} {thn} {thn2} {tgl}. */
export function fillNumber(fmt: string, n: number, kode: string, L: Pick<Letterhead, "code" | "name">, d = new Date()): string {
	const z = (x: number, k = 2) => String(x).padStart(k, "0");
	return (fmt || DEF_LH.fmt)
		.replace(/\{no4\}/g, z(n, 4)).replace(/\{no3\}/g, z(n, 3)).replace(/\{no\}/g, String(n))
		.replace(/\{kode\}/g, kode).replace(/\{faskes\}/g, L.code || abbr(L.name) || "MP")
		.replace(/\{blnr\}/g, ROMAN[d.getMonth()]).replace(/\{bln\}/g, z(d.getMonth() + 1))
		.replace(/\{thn2\}/g, String(d.getFullYear()).slice(2)).replace(/\{thn\}/g, String(d.getFullYear()))
		.replace(/\{tgl\}/g, z(d.getDate()))
		.replace(/\/{2,}/g, "/").replace(/^\/|\/$/g, "");
}
/** Ambil nomor berikutnya untuk jenis surat (penghitung direset per tahun/bulan sesuai pengaturan). */
export function nextNumber(p: FlashcardPlugin, kind: string, kode: string, peek = false): string {
	const L = lh(p); const d = new Date();
	const per = L.reset === "tahun" ? String(d.getFullYear()) : L.reset === "bulan" ? `${d.getFullYear()}-${d.getMonth() + 1}` : "all";
	const cur = L.period[kind] === per ? (L.counters[kind] ?? 0) : 0;
	const n = cur + 1;
	if (!peek) { L.counters[kind] = n; L.period[kind] = per; p.requestSave(); }
	return fillNumber(L.fmt, n, kode, L, d);
}

// ------------------------------------------------------------------ gambar
function loadImg(src: string): Promise<HTMLImageElement> { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function fileToData(f: File): Promise<string> { return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); }); }
/** Perkecil (≤ max px) & opsional hapus latar terang → PNG transparan; tinta digelapkan agar tegas saat dicetak. */
export async function processImage(src: string, max = 600, removeBg = false): Promise<string> {
	const img = await loadImg(src);
	const k = Math.min(1, max / Math.max(img.width, img.height));
	const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
	const g = cv.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0, cv.width, cv.height);
	if (removeBg) {
		const d = g.getImageData(0, 0, cv.width, cv.height); const a = d.data;
		let minX = cv.width, minY = cv.height, maxX = 0, maxY = 0;
		for (let i = 0; i < a.length; i += 4) {
			const l = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
			if (l > 200) a[i + 3] = 0; else { const t = Math.min(1, (200 - l) / 90); a[i + 3] = Math.round(255 * t); a[i] = Math.round(a[i] * 0.55); a[i + 1] = Math.round(a[i + 1] * 0.55); a[i + 2] = Math.round(a[i + 2] * 0.6);
				const px = (i / 4) % cv.width, py = Math.floor(i / 4 / cv.width); if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py; }
		}
		g.putImageData(d, 0, 0);
		if (maxX > minX && maxY > minY) { const pad = 6; const x = Math.max(0, minX - pad), y = Math.max(0, minY - pad), w = Math.min(cv.width - x, maxX - minX + 2 * pad), h = Math.min(cv.height - y, maxY - minY + 2 * pad); const c2 = document.createElement("canvas"); c2.width = w; c2.height = h; c2.getContext("2d")!.drawImage(cv, x, y, w, h, 0, 0, w, h); return c2.toDataURL("image/png"); }
	}
	return cv.toDataURL("image/png");
}

// ------------------------------------------------------------------ UI
const ui = { padOpen: false };
export function renderKop(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const p = hub.plugin; const L = lh(p); const d = med(p).doc;
	const commit = () => { p.requestSave(); syncLetterhead(p); };
	pageHead(el, { icon: "stamp", title: "Kop surat & tanda tangan", sub: "Logo, identitas klinik/RS, tanda tangan & stempel, serta format nomor surat — dipakai otomatis di semua PDF MedPro", color: "#4338ca" });
	const on = card(el, { title: "Status", icon: "toggle-right" });
	toggle(on, "Gunakan kop surat & tanda tangan ini di semua PDF", L.on, (v) => { L.on = v; commit(); hub.renderPage(); }, "Mati = kop sederhana seperti sebelumnya");
	if (!d?.name) note(on, "Nama & SIP dokter diambil dari Pengaturan MedPro → Identitas dokter.", "amber");

	const id = card(el, { title: "Identitas fasilitas kesehatan", icon: "building-2" });
	const T = (parent: HTMLElement, k: keyof Letterhead, label: string, o: { ph?: string; w?: string; area?: boolean; rows?: number } = {}) => text(parent, label, String(L[k] ?? ""), (v) => { (L as unknown as Record<string, unknown>)[k] = v; commit(); }, o);
	T(id, "name", "Nama klinik / RS / praktik", { ph: "mis. Klinik Pratama Sehat Sentosa" });
	const r1 = id.createDiv("mp-k-row"); T(r1, "sub", "Baris kedua (opsional)", { ph: "mis. Praktik Dokter Umum · Melayani BPJS" }); T(r1, "code", "Kode/izin faskes", { w: "180px", ph: "mis. KPS atau 0123B456" });
	T(id, "addr", "Alamat", { ph: "Jl. … No. …, Kel. …, Kec. …, Kota …" });
	const r2 = id.createDiv("mp-k-row"); T(r2, "phone", "Telepon/WA"); T(r2, "email", "Email / situs web");
	const r3 = id.createDiv("mp-k-row"); T(r3, "nip", "NIP dokter (opsional)", { w: "220px" }); T(r3, "str", "No. STR (opsional)", { w: "220px" }); T(r3, "docTitle", "Jabatan di bawah nama (opsional)", { ph: "mis. Dokter Penanggung Jawab" });

	const lg = card(el, { title: "Logo", icon: "image", sub: "PNG/JPG; logo kiri utama (klinik/RS), logo kanan opsional (pemda/organisasi)" });
	const lr = lg.createDiv("mp-kop-imgs");
	imgSlot(lr, "Logo kiri", L.logoL, async (f) => { L.logoL = f ? await processImage(f, 500) : ""; commit(); hub.renderPage(); });
	imgSlot(lr, "Logo kanan", L.logoR, async (f) => { L.logoR = f ? await processImage(f, 500) : ""; commit(); hub.renderPage(); });
	const st = lg.createDiv("mp-k-row");
	seg(st, [["center", "Tengah"], ["left", "Rata kiri"]], L.align, (v) => { L.align = v; commit(); hub.renderPage(); }, "Posisi teks");
	seg(st, [["double", "Garis ganda"], ["single", "Garis tunggal"], ["none", "Tanpa garis"]], L.line, (v) => { L.line = v; commit(); hub.renderPage(); }, "Garis bawah kop");
	const cr = lg.createDiv("mp-k-row"); const ci = cr.createEl("input", { type: "color", cls: "mp-kop-color" }); ci.value = L.color || "#0f172a"; ci.onchange = () => { L.color = ci.value; commit(); hub.renderPage(); }; cr.createSpan({ cls: "mp-k-muted", text: "Warna nama faskes" });

	const sg = card(el, { title: "Tanda tangan & stempel", icon: "pen-tool", sub: "Gambar langsung di layar, atau foto tanda tangan di kertas putih (latar dihapus otomatis)" });
	const sr = sg.createDiv("mp-kop-imgs");
	imgSlot(sr, "Tanda tangan", L.ttd, async (f) => { L.ttd = f ? await processImage(f, 600, true) : ""; commit(); hub.renderPage(); }, true);
	imgSlot(sr, "Stempel / cap", L.stamp, async (f) => { L.stamp = f ? await processImage(f, 500, true) : ""; commit(); hub.renderPage(); }, true);
	const sb = sg.createDiv("mp-k-row");
	btn(sb, ui.padOpen ? "Tutup kanvas" : "Gambar tanda tangan di layar", "pen-line", () => { ui.padOpen = !ui.padOpen; hub.renderPage(); }, "soft");
	if (ui.padOpen) pad(sg, async (url) => { L.ttd = await processImage(url, 600, true); ui.padOpen = false; commit(); new Notice("Tanda tangan disimpan"); hub.renderPage(); });
	const tg = sg.createDiv("mp-k-row");
	toggle(tg, "Bubuhkan tanda tangan otomatis di PDF", L.useTtd, (v) => { L.useTtd = v; commit(); });
	toggle(tg, "Bubuhkan stempel", L.useStamp, (v) => { L.useStamp = v; commit(); });
	note(sg, "Tanda tangan gambar bukan tanda tangan elektronik tersertifikasi (TTE). Untuk dokumen yang mensyaratkan TTE/BSrE, ikuti ketentuan fasilitas Anda.", "slate");

	const nm = card(el, { title: "Nomor surat", icon: "hash", sub: "Token: {no} {no3} {no4} {kode} {faskes} {bln} {blnr} {thn} {thn2} {tgl}" });
	const nr = nm.createDiv("mp-k-row");
	T(nr, "fmt", "Format", { ph: DEF_LH.fmt });
	select(nr, "Nomor urut direset", [["tahun", "Setiap tahun"], ["bulan", "Setiap bulan"], ["tidak", "Tidak pernah"]], L.reset, (v) => { L.reset = v; commit(); hub.renderPage(); }, { w: "190px" });
	const ex = [["SKS", "Surat keterangan sakit"], ["RUJ", "Surat rujukan"], ["SKB", "Keterangan sehat"]] as const;
	nm.createDiv({ cls: "mp-kop-ex", text: ex.map(([k, t]) => `${t}: ${fillNumber(L.fmt, 7, k, L)}`).join("\n") });
	const pr = nm.createDiv("mp-k-row");
	btn(pr, "Atur ulang semua penghitung", "rotate-ccw", () => { if (window.confirm("Mulai lagi nomor urut semua jenis surat dari 1?")) { L.counters = {}; L.period = {}; commit(); hub.renderPage(); } }, "ghost");

	// pratinjau
	const pv = card(el, { title: "Pratinjau kop", icon: "eye" });
	preview(pv, L, d?.name ?? "", d?.sip ?? "");
}

function imgSlot(parent: HTMLElement, label: string, val: string, on: (dataUrl: string | null) => Promise<void>, sig = false) {
	const box = parent.createDiv("mp-kop-slot" + (sig ? " is-sig" : ""));
	box.createDiv({ cls: "mp-kop-slot-l", text: label });
	const pv = box.createDiv("mp-kop-slot-pv");
	if (val) pv.createEl("img", { attr: { src: val, alt: label } }); else pv.createSpan({ cls: "mp-k-muted", text: "Belum ada" });
	const fi = box.createEl("input", { type: "file", attr: { accept: "image/*" }, cls: "mp-hidden" });
	fi.onchange = async () => { const f = fi.files?.[0]; fi.value = ""; if (!f) return; try { await on(await fileToData(f)); } catch (e) { new Notice("Gambar tidak bisa dibaca: " + (e as Error).message); } };
	const r = box.createDiv("mp-k-row");
	btn(r, val ? "Ganti" : "Unggah", "upload", () => fi.click(), "soft");
	if (val) btn(r, "Hapus", "trash", () => void on(null), "ghost");
}

function pad(parent: HTMLElement, done: (url: string) => void) {
	const w = parent.createDiv("mp-kop-pad");
	const cv = w.createEl("canvas"); cv.width = 900; cv.height = 320;
	const g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
	g.strokeStyle = "#0b1f6b"; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round";
	let drawing = false, lx = 0, ly = 0, any = false;
	const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)]; };
	cv.onpointerdown = (e) => { drawing = true; any = true; [lx, ly] = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); };
	cv.onpointermove = (e) => { if (!drawing) return; const [x, y] = pos(e); g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx, ly, (lx + x) / 2, (ly + y) / 2); g.lineTo(x, y); g.stroke(); lx = x; ly = y; e.preventDefault(); };
	cv.onpointerup = cv.onpointercancel = () => { drawing = false; };
	w.createDiv({ cls: "mp-k-muted", text: "Tanda tangani di kotak putih dengan jari / stylus / mouse" });
	const r = w.createDiv("mp-k-row");
	btn(r, "Simpan", "check", () => { if (!any) { new Notice("Kanvas masih kosong"); return; } done(cv.toDataURL("image/png")); }, "primary");
	btn(r, "Bersihkan", "eraser", () => { g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); any = false; }, "ghost");
}

function preview(el: HTMLElement, L: Letterhead, dn: string, sip: string) {
	const box = el.createDiv("mp-kop-pvw");
	const top = box.createDiv("mp-kop-pvw-top" + (L.align === "left" ? " is-left" : ""));
	if (L.logoL) top.createEl("img", { cls: "mp-kop-pvw-logo", attr: { src: L.logoL } });
	const t = top.createDiv("mp-kop-pvw-t");
	t.createDiv({ cls: "mp-kop-pvw-n", text: L.name || "Nama klinik / RS" }).style.color = L.color;
	if (L.sub) t.createDiv({ text: L.sub });
	t.createDiv({ cls: "mp-kop-pvw-s", text: [L.addr, L.phone && `Telp. ${L.phone}`, L.email].filter(Boolean).join(" · ") || "Alamat · telepon · email" });
	if (L.logoR) top.createEl("img", { cls: "mp-kop-pvw-logo", attr: { src: L.logoR } });
	if (L.line !== "none") box.createDiv("mp-kop-pvw-line" + (L.line === "double" ? " is-double" : ""));
	const sg = box.createDiv("mp-kop-pvw-sign");
	sg.createDiv({ text: "Kota, tanggal" });
	const im = sg.createDiv("mp-kop-pvw-ink");
	if (L.useStamp && L.stamp) im.createEl("img", { cls: "is-stamp", attr: { src: L.stamp } });
	if (L.useTtd && L.ttd) im.createEl("img", { cls: "is-ttd", attr: { src: L.ttd } });
	sg.createDiv({ cls: "mp-kop-pvw-dn", text: dn ? (dn.toLowerCase().startsWith("dr") ? dn : `dr. ${dn}`) : "dr. ……" });
	sg.createDiv({ text: [L.docTitle, sip && `SIP ${sip}`, L.nip && `NIP ${L.nip}`].filter(Boolean).join(" · ") });
}
