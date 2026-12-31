/**
 * Gambar dan model bawaan yang disimpan di luar main.js. main.js harus tetap kecil: BRAT di HP melewatkan seluruh isinya sebagai satu teks,
 * dan berkas puluhan MB membuat Obsidian tertutup paksa.
 *   medpro-dasar.bin  atlas 2D, gerak latihan 3D, batas kabupaten, ruang kerja Beranda, dan potret organ (4,8 MB), dibuat oleh scripts/pak-dasar.mjs
 *   anatomi.bin       model anatomi ringan, penanda tulang, dan perlekatan otot (5,2 MB), dibuat oleh tools/anat-lab
 * Keduanya dibaca dari folder plugin. Pada pemasangan lewat BRAT, gambar dasar diunduh satu kali dari rilis MedPro karena Beranda memakainya.
 * Model anatomi tidak pernah diunduh sendiri: ukurannya ditampilkan dulu dan pengguna yang memutuskan. Ia juga baru dibaca saat bagian yang memakainya dibuka.
 */
import { Notice, setIcon } from "obsidian";
import { strFromU8, unzlibSync } from "fflate";
import type MedProPlugin from "./main";
import { downloadPack, importPack, packExists, readPack } from "./packs";

export const ANATOMI_FILE = "anatomi.bin", DASAR_FILE = "medpro-dasar.bin";
export type NamaAset = "anat3d" | "atlas2d" | "gerak3d" | "kabupaten" | "ruang" | "organ";
type Berkas = typeof ANATOMI_FILE | typeof DASAR_FILE;
export const UKURAN: Record<Berkas, string> = { "anatomi.bin": "5,2 MB", "medpro-dasar.bin": "4,8 MB" };
const LABEL: Record<Berkas, string> = { "anatomi.bin": `model anatomi (${UKURAN["anatomi.bin"]})`, "medpro-dasar.bin": `gambar MedPro (${UKURAN["medpro-dasar.bin"]})` }, DASAR: NamaAset[] = ["atlas2d", "gerak3d", "kabupaten", "ruang", "organ"];
const ISI = new Map<NamaAset, Uint8Array>(), diminta = new Set<Berkas>(), kerja = new Map<string, Promise<boolean>>(), pesan = new Map<Berkas, string>(), pendengar = new Set<() => void>();
const berkas = (k: NamaAset): Berkas => (k === "anat3d" ? ANATOMI_FILE : DASAR_FILE), u32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0, tanda = (b: Uint8Array) => String.fromCharCode(b[0], b[1], b[2], b[3]);

/** Dilempar saat gambar atau modelnya belum terbaca. Halaman dan widget menangkapnya, menunggu, lalu menggambar ulang sendiri. */
export class BelumSiap extends Error { constructor(readonly aset: NamaAset) { super("Gambar MedPro untuk bagian ini belum siap. Coba lagi sebentar."); this.name = "BelumSiap"; } }
/** Isi satu aset. Skrip uji dan halaman pratinjau memberikannya lewat `globalThis.__MEDPRO_ASET`. */
export function aset(k: NamaAset): Uint8Array {
	const b = ISI.get(k) ?? (globalThis as { __MEDPRO_ASET?: (k: NamaAset) => Uint8Array | undefined }).__MEDPRO_ASET?.(k); if (b) return b;
	diminta.add(berkas(k)); throw new BelumSiap(k);
}
export const adaAset = (k: NamaAset) => ISI.has(k) || !!(globalThis as { __MEDPRO_ASET?: (k: NamaAset) => Uint8Array | undefined }).__MEDPRO_ASET?.(k);

/** Periksa isi berkas sebelum dipakai atau disimpan; hasilnya alasan penolakan, atau null bila baik. */
function periksa(f: Berkas, b: Uint8Array): string | null {
	try {
		if (f === ANATOMI_FILE) { if (tanda(b) !== "ZA3D") return "bukan model anatomi MedPro"; const n = u32(b, 4), h = JSON.parse(strFromU8(unzlibSync(b.subarray(8, 8 + n)))) as { profile?: string; defs: [number, number] }; if (h.profile === "female" || h.profile === "hd") return "bukan model ringan"; return 8 + n + h.defs[0] + h.defs[1] <= b.length ? null : "berkasnya terpotong"; }
		if (tanda(b) !== "MPD1") return "bukan paket gambar MedPro"; const D = daftar(b); for (const k of DASAR) { const q = D.isi[k]; if (!q) return "paketnya versi lama"; if (D.awal + q[0] + q[1] > b.length) return "berkasnya terpotong"; } return null;
	} catch { return "berkasnya rusak"; }
}
const daftar = (b: Uint8Array) => { const n = u32(b, 4); return { awal: 8 + n, isi: JSON.parse(strFromU8(b.subarray(8, 8 + n))) as Record<string, [number, number]> }; };
function pasang(f: Berkas, b: Uint8Array) { if (f === ANATOMI_FILE) ISI.set("anat3d", b); else { const D = daftar(b); for (const k of DASAR) ISI.set(k, b.subarray(D.awal + D.isi[k][0], D.awal + D.isi[k][0] + D.isi[k][1])); } pesan.delete(f); }
const terpasang = (f: Berkas) => ISI.has(f === ANATOMI_FILE ? "anat3d" : DASAR[0]), kabari = () => { for (const g of [...pendengar]) g(); };

/** Baca dari folder plugin; bila belum ada dan `unduh`, ambil dari rilis MedPro lalu simpan. */
export function siapkan(p: MedProPlugin, f: Berkas, unduh = true): Promise<boolean> {
	if (terpasang(f)) return Promise.resolve(true); const kunci = f + (unduh ? "+" : ""), jalan = kerja.get(f + "+") ?? kerja.get(kunci); if (jalan) return jalan;
	const j = (async () => {
		/* pembacaan dari folder yang sedang berjalan dipakai bersama, supaya berkasnya tidak dibaca dua kali */ if (unduh && kerja.has(f) && (await kerja.get(f))) return true;
		let b = await readPack(p, f); if (b && periksa(f, b)) b = null; if (terpasang(f)) return true;
		if (!b && unduh) { b = await downloadPack(p, f, LABEL[f], (x) => periksa(f, x), (t) => { pesan.set(f, t); kabari(); }); if (!b) return false; }
		if (!b) return false; pasang(f, b); kabari(); return true;
	})();
	kerja.set(kunci, j); void j.finally(() => { kerja.delete(kunci); kabari(); }); return j;
}
/** Baca aset; gambar dasar diunduh bila belum ada, model anatomi hanya dibaca dari folder plugin karena unduhannya perlu persetujuan. */
export const siapkanAset = (p: MedProPlugin, k: NamaAset) => siapkan(p, berkas(k), berkas(k) !== ANATOMI_FILE);
/** Pasang isi model dasar yang baru saja diunduh atau dipilih, menggantikan yang sedang dipakai. */
export function pakaiAnatomi(b: Uint8Array) { pasang(ANATOMI_FILE, b); kabari(); }
let PLUGIN: MedProPlugin | null = null;
/** Baca model anatomi dari folder plugin tanpa mengunduh apa pun. Dipakai pencarian, yang boleh berjalan tanpa hasil struktur. */
export const bacaAnatomi = (): Promise<boolean> => (PLUGIN ? siapkan(PLUGIN, ANATOMI_FILE, false) : Promise.resolve(false));
/** Pastikan model anatomi ada: dibaca bila sudah terpasang, dan bila belum pengguna ditanya dulu dengan ukurannya. */
export async function mintaAnatomi(p: MedProPlugin, akar: HTMLElement, untuk = "Bagian ini"): Promise<boolean> {
	if (await siapkan(p, ANATOMI_FILE, false)) return true; /* dimuat saat diperlukan supaya Obsidian yang baru dibuka tidak ikut memuat antarmukanya */ const { dsConfirm } = await import("./ui/ds"); if (!(await dsConfirm(akar, { title: "Unduh model anatomi?", message: `${untuk} memerlukan model tubuh berukuran ${UKURAN[ANATOMI_FILE]}. Diunduh satu kali dari rilis MedPro, lalu dipakai tanpa internet.`, confirm: `Unduh ${UKURAN[ANATOMI_FILE]}`, icon: "download" }))) return false;
	const n = new Notice(`Mengunduh ${LABEL[ANATOMI_FILE]}`, 0), ok = await siapkan(p, ANATOMI_FILE); n.hide(); if (!ok) new Notice(`${pesan.get(ANATOMI_FILE) ?? "Unduhan gagal."} Bagian lain MedPro tetap bisa dipakai.`, 8000); return ok;
}

/**
 * Dipanggil sekali saat plugin dimuat. Hanya memeriksa apakah gambar dasarnya ada; isinya baru dibaca saat MedPro dibuka, supaya Obsidian yang dibuka tanpa MedPro tidak ikut menanggungnya.
 */
const AWAL = { jalan: false };
export async function siapkanDasar(p: MedProPlugin, boleh: () => boolean) {
	PLUGIN = p; const f: Berkas = DASAR_FILE; if (terpasang(f) || (await packExists(p, f))) return; await new Promise((r) => window.setTimeout(r, 4000)); if (!boleh() || navigator.onLine === false) return;
	/* mode hemat data di HP: jangan mengunduh sendiri, tunggu sampai bagian yang memerlukannya dibuka */ if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
	if (AWAL.jalan || terpasang(f)) return; AWAL.jalan = true;
	new Notice(`MedPro mengunduh ${LABEL[f]} satu kali. Setelah itu bisa dipakai tanpa internet.`, 8000); const ok = await siapkan(p, f); AWAL.jalan = false; if (ok && diminta.has(f)) p.refreshViews(true); new Notice(ok ? "Gambar MedPro sudah terpasang." : "Gambar MedPro belum terunduh. Bukalah halamannya untuk mencoba lagi.", 6000);
}

/** Dipanggil saat tampilan MedPro dibuka, jadi juga tepat sesudah masuk ke akun: hanya gambar dasar, karena Beranda memakainya. Bila berkasnya belum ada, diunduh sekarang tanpa menunggu Obsidian dibuka ulang. */
export async function bacaSaatBuka(p: MedProPlugin) { if (!(await siapkan(p, DASAR_FILE, false))) await siapkanDasar(p, () => p.lic.ok); }

/** Panggil f sekali begitu aset ini terbaca, dari mana pun datangnya: unduhan, tombol coba lagi di kartu lain, atau berkas yang dipilih. Mengembalikan pembatalnya. */
export function saatSiap(k: NamaAset, f: () => void): () => void { const g = () => { if (!ISI.has(k)) return; pendengar.delete(g); f(); }; pendengar.add(g); return () => { pendengar.delete(g); }; }

/**
 * Jaring pengaman. Bagian yang meminta gambar di luar penggambaran halaman (setelah tombol ditekan, di dalam dialog, atau di pekerjaan latar) tidak boleh gagal diam-diam:
 * berkasnya dibaca atau diunduh, lalu `siap` dipanggil supaya halamannya digambar ulang. Mengembalikan pelepasnya.
 */
export function jagaAset(p: MedProPlugin, siap: () => void): () => void {
	const urus = (e: unknown, tahan: () => void) => {
		if (!(e instanceof BelumSiap)) return; tahan(); const f = berkas(e.aset); if (f === ANATOMI_FILE) { const akar = document.querySelector<HTMLElement>(".workspace-leaf.mod-active .mp") ?? document.querySelector<HTMLElement>(".mp") ?? document.body; void mintaAnatomi(p, akar).then((ok) => { if (ok) siap(); }); return; } const n = new Notice(`Menyiapkan ${LABEL[f]}`, 0);
		void siapkan(p, f).then((ok) => { n.hide(); if (ok) siap(); else new Notice(`${pesan.get(f) ?? "Unduhan gagal."} Bagian lain MedPro tetap bisa dipakai.`, 8000); });
	}, a = (e: ErrorEvent) => urus(e.error, () => e.preventDefault()), b = (e: PromiseRejectionEvent) => urus(e.reason, () => e.preventDefault());
	window.addEventListener("error", a); window.addEventListener("unhandledrejection", b); return () => { window.removeEventListener("error", a); window.removeEventListener("unhandledrejection", b); };
}

/** Kartu di halaman yang gambarnya belum siap. Halaman digambar ulang sendiri begitu berkasnya terbaca. Model anatomi tidak diunduh sebelum tombolnya ditekan. */
export function kartuTunggu(el: HTMLElement, p: MedProPlugin, k: NamaAset, ulang: () => void) {
	const f = berkas(k), an = f === ANATOMI_FILE, c = el.createDiv("mp-err mp-tunggu"), ik = c.createDiv("mp-tunggu-i"), t = c.createDiv({ cls: "mp-err-t" }), s = c.createDiv("mp-err-s"), r = c.createDiv("mp-tunggu-b"); let lepas: (() => void) | null = null;
	const gambar = (k2: "jalan" | "tanya" | "gagal") => {
		if (!c.isConnected) { lepas?.(); return; } r.empty(); ik.empty(); c.toggleClass("is-tanya", k2 === "tanya"); if (k2 === "tanya") void import("./ui/gbr").then((m) => { if (!ik.childElementCount) m.gbr(ik, "anatomi", 56); }); else setIcon(ik, k2 === "gagal" ? "wifi-off" : "download"); t.setText(k2 === "gagal" ? (an ? "Model anatomi belum terunduh" : "Gambar bagian ini belum terpasang") : k2 === "tanya" ? "Model anatomi belum terpasang" : `Menyiapkan ${LABEL[f]}`);
		s.setText(k2 === "gagal" ? `${pesan.get(f) ?? "Unduhan gagal."} Bagian lain MedPro tetap bisa dipakai.` : k2 === "tanya" ? `Halaman ini memerlukan model tubuh berukuran ${UKURAN[f]}. Diunduh satu kali dari rilis MedPro, lalu dipakai tanpa internet. Versi HD bisa ditambahkan nanti dari dalam Anatomy Lab.` : pesan.get(f) ?? "Sekali saja. Setelah itu bisa dipakai tanpa internet."); if (k2 === "jalan") return;
		const a = r.createEl("button", { cls: "mp-ds-btn is-primary", text: k2 === "tanya" ? `Unduh ${UKURAN[f]}` : "Coba unduh lagi", attr: { type: "button" } }), b = r.createEl("button", { cls: "mp-ds-btn", text: `Pilih berkas ${f}`, attr: { type: "button" } });
		a.onclick = () => mulai(true); b.onclick = () => importPack(p, f, (x) => periksa(f, x), (x) => { pasang(f, x); kabari(); selesai(); });
	}, selesai = () => { lepas?.(); lepas = null; if (c.isConnected) ulang(); }, mulai = (unduh: boolean) => { gambar("jalan"); void siapkan(p, f, unduh).then((ok) => (ok ? selesai() : gambar(unduh ? "gagal" : "tanya"))); };
	/* membaca dari folder plugin hanya sekejap; keterangannya baru tampil bila menunggu lebih lama */ c.style.visibility = "hidden"; window.setTimeout(() => { c.style.visibility = ""; }, 350);
	const g = () => { if (!c.isConnected) { lepas?.(); return; } if (terpasang(f)) selesai(); else if (pesan.has(f) && !kerja.has(f + "+")) return; else if (kerja.has(f + "+")) s.setText(pesan.get(f) ?? s.getText()); }; pendengar.add(g); lepas = () => pendengar.delete(g); mulai(!an);
}
