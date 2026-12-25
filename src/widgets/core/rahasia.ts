/**
 * Privasi Beranda. Kartu di Beranda memakai kode ("Pasien A") yang tetap selama sesi. Kotak rincian dan lembar kerja yang sengaja dibuka
 * memakai nama asli, supaya dokter tidak salah pasien. Mode presentasi dan mode privasi MedPro menyamarkan semuanya.
 */
import type { HubView } from "../../hub-view";
import { ui } from "../../shell/prefs";
import { cppt } from "../../med-cppt";
import { toko } from "./toko";
interface Orang { id: string; name: string; room?: string }
const KODE = new Map<string, string>(); let nomor = 0;
/** Pasien yang namanya memang ditulis seperti kode ("Pasien A") sudah anonim: namanya dipakai apa adanya dan tidak diberikan kepada pasien lain. Kalau tidak, dua nama bisa saling menukar tanpa henti. */
const MIRIP = /^pasien\s+[a-z]{1,2}$/i, ASLI = new Set<string>(), baku = (n: string) => n.trim().replace(/\s+/g, " ").toLowerCase();
/** "Pasien A", "Pasien B", … sesuai urutan kemunculan; tidak memuat inisial atau nomor rekam medis. */
export const kodePasien = (id: string): string => { let k = KODE.get(id); while (!k) { let n = nomor++, s = ""; do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); if (ASLI.has("pasien " + s.toLowerCase())) continue; k = "Pasien " + s; KODE.set(id, k); } return k; };
const kenaliAsli = (P: Orang[]) => { ASLI.clear(); for (const p of P) if (MIRIP.test(p.name.trim())) { ASLI.add(baku(p.name)); KODE.set(p.id, p.name.trim()); } for (const [id, k] of [...KODE]) if (ASLI.has(baku(k)) && !P.some((p) => p.id === id && baku(p.name) === baku(k))) KODE.delete(id); };
export const privat = (h: HubView) => toko(h).privat || toko(h).hadir || ui(h.plugin).privacy;
export const hadir = (h: HubView) => toko(h).hadir;
export const namaAman = (h: HubView, p: { id: string; name: string } | undefined | null): string => (!p ? "Pasien" : privat(h) ? kodePasien(p.id) : p.name);
/** Nama disamarkan juga di kotak rincian dan lembar kerja. */
export const samar = (h: HubView) => toko(h).hadir || ui(h.plugin).privacy;
/** Nama pasien di kotak rincian dan lembar kerja. */
export const namaKerja = (h: HubView, p: { id: string; name: string } | undefined | null): string => (!p ? "Pasien" : samar(h) ? kodePasien(p.id) : p.name);

/* ---------- mengenali nama di dalam teks ---------- */
// Tanpa lookbehind, karena Obsidian di iOS lama menolaknya; huruf sebelum nama ditangkap lalu dikembalikan.
const HRF = "\\p{L}\\p{N}", DEPAN = `(^|[^${HRF}])`, BLK = `(?![${HRF}])`, SEBUT = "(?:tn|ny|nn|an|by|sdr|sdri|bpk|bapak|pak|ibu|bu)\\.?\\s+", GELAR = `(?:${SEBUT})?`;
/** Nama bangsal yang juga lazim jadi nama orang: "Melati 2" adalah ruang, "Bu Melati" adalah orang. */
const BANGSAL = /^(?:melati|mawar|anggrek|dahlia|kenanga|cempaka|flamboyan|teratai|seruni|kamboja|bougenville|asoka|tulip|sakura|edelweis)$/i;
const amanRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
/** Nama tanpa sebutan di depan dan tanpa gelar di belakang koma. */
export const intiNama = (n: string) => n.trim().replace(/^(?:(?:tn|ny|nn|an|by|sdr|sdri|bpk|bapak|ibu)\.?\s+)+/i, "").replace(/,.*$/, "").trim();
interface Pola { s: string; L: { id: string; tunggal: boolean; inti: string; utuh: RegExp; persis: RegExp }[]; ada: RegExp | null }
let POLA: Pola = { s: "", L: [], ada: null }, PJ: { P: Orang[] | null; n: number; t: number } = { P: null, n: 0, t: 0 };
function pola(P: Orang[]): Pola {
	/* satu sapuan memanggil ini ribuan kali; daftar yang sama tidak perlu dibandingkan lagi dalam 50 ms */ const kini = performance.now(); if (PJ.P === P && PJ.n === P.length && kini - PJ.t < 50) return POLA; PJ = { P, n: P.length, t: kini };
	const s = P.map((p) => p.id + "\t" + p.name).join("\n"); if (s === POLA.s) return POLA; kenaliAsli(P);
	const X = P.map((p) => ({ id: p.id, n: intiNama(p.name) })).filter((x) => x.n.length >= 3 && !MIRIP.test(x.n) && !/^pasien$/i.test(x.n)).sort((a, b) => b.n.length - a.n.length);
	return (POLA = { s, ada: X.length ? new RegExp(X.map((x) => amanRe(x.n)).join("|"), "iu") : null, L: X.map(({ id, n }) => { const tunggal = !/[\s-]/.test(n), q = amanRe(n); return { id, tunggal, inti: n, utuh: new RegExp(`${DEPAN}${tunggal ? SEBUT : GELAR}${q}${BLK}`, "giu"), persis: new RegExp(`${DEPAN}${q}${BLK}`, "gu") }; }) });
}
/** Nama lengkap siapa pun. Nama satu kata hanya dikenali bila didahului sebutan, atau (pada teks bebas) bila ditulis persis sama. */
export function sandi(t: string, P: Orang[], bebas: boolean): string { const o = pola(P); if (!o.ada?.test(t)) return t; let s = t; for (const x of o.L) { const k = kodePasien(x.id); if (!bebas && x.tunggal && s.trim().toLowerCase() === x.inti.toLowerCase()) return s.replace(s.trim(), k); s = s.replace(x.utuh, (_, a: string) => a + k); if (bebas && x.tunggal) s = s.replace(x.persis, (_, a: string) => a + k); } return s; }
/** Sebagian nama pasien yang tertaut ("Cek GDS Bu Siti"): tiap kata namanya dikenali. Kata yang juga nama ruang atau bangsal hanya dikenali bila didahului sebutan. */
function sandiTaut(t: string, p: Orang): string {
	const rg = new Set((p.room ?? "").toLowerCase().split(/[^\p{L}]+/u)), K = [...new Set(intiNama(p.name).split(/[\s.'’-]+/))].filter((k) => k.length >= 3 && !/^(?:bin|binti|van|der)$/i.test(k)).sort((a, b) => b.length - a.length); if (!K.length) return t;
	const atau = (L: string[]) => `(?:${L.map(amanRe).join("|")})`, B = K.filter((k) => !rg.has(k.toLowerCase()) && !BANGSAL.test(k)), awal = [B.length ? GELAR + atau(B) : "", SEBUT + atau(K)].filter(Boolean).join("|"); return t.replace(new RegExp(`${DEPAN}(?:${awal})(?:[\\s.'’-]+(?:bin|binti|${atau(K)}))*${BLK}`, "giu"), (_, a: string) => a + kodePasien(p.id));
}
/** Buang nama pasien dari teks bebas (judul tugas atau agenda) saat privasi aktif. `pid`: pasien yang tertaut, supaya nama depannya saja pun dikenali. */
export function teksAman(h: HubView, t: string, P: Orang[], pid?: string): string { if (!t || !privat(h)) return t; const p = pid ? P.find((x) => x.id === pid) : undefined, s = sandi(t, P, true); return p ? sandiTaut(s, p) : s; }
/** Teks bebas yang aman ditampilkan di Beranda. */
export const aman = (h: HubView, t: string, pid?: string) => teksAman(h, t, cppt(h).patients, pid);
/** Teks bebas di kotak rincian dan lembar kerja. */
export const amanKerja = (h: HubView, t: string, pid?: string) => (samar(h) ? aman(h, t, pid) : t);

/* ---------- jaring pengaman ---------- */
const ATR = ["title", "aria-label", "placeholder", "alt"], ISIAN = "textarea,input,[contenteditable],script,style", BUKAAN = ".mp-ds-pop,.mp-ds-drawer,.mp-w10-lb,[role=dialog]";
/** Selama Beranda tampil dalam mode privasi, nama pasien pada tulisan dan keterangan apa pun di bawah `akar` (kartu, ubin lama, pesan singkat) diganti kodenya sebelum layar dilukis. Isian pengguna tidak disentuh, dan halaman lain tidak ikut disamarkan begitu Beranda ditinggalkan (`hidup`). */
export function jagaNama(h: HubView, akar: HTMLElement, hidup: () => boolean): { sapu: () => void; lepas: () => void } {
	const lewati = (e: Element) => !samar(h) && !!e.closest(BUKAAN), /** hasil terakhir tiap tulisan: yang sudah disamarkan tidak diolah lagi, jadi pengamat ini tidak pernah memicu dirinya sendiri berulang */ jadi = new WeakMap<Node, string>();
	const simpul = (n: Text) => { if (jadi.get(n) === n.data) return; const b = n.data.length > 2 ? sandi(n.data, cppt(h).patients, false) : n.data; if (b === n.data) return; const e = n.parentElement; if (!e || lewati(e) || e.closest(ISIAN) || (e.tagName === "OPTION" && !e.hasAttribute("value"))) return; jadi.set(n, b); n.data = b; };
	const unsur = (e: Element) => { for (const a of ATR) { const v = e.getAttribute(a); if (!v) continue; const b = sandi(v, cppt(h).patients, false); if (b !== v && !lewati(e)) e.setAttribute(a, b); } };
	const cabang = (n: Node) => { if (n.nodeType === 3) return simpul(n as Text); if (n.nodeType !== 1) return; unsur(n as Element); const w = document.createTreeWalker(n, 5); for (let x = w.nextNode(); x; x = w.nextNode()) if (x.nodeType === 3) simpul(x as Text); else unsur(x as Element); };
	const aktif = () => hidup() && privat(h), sapu = () => { if (aktif()) cabang(akar); }, M = new MutationObserver((R) => { if (!aktif()) return; for (const r of R) if (r.type === "childList") r.addedNodes.forEach(cabang); else if (r.type === "characterData") simpul(r.target as Text); else unsur(r.target as Element); });
	sapu(); M.observe(akar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR }); return { sapu, lepas: () => M.disconnect() };
}
