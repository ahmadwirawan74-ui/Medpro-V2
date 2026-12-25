/** Satu penjadwal bersama untuk semua widget: detak detik, detak menit, dan bingkai animasi. Tidak ada widget yang memasang interval sendiri. */
type F = (t: number) => void; interface Bingkai { f: (dt: number, t: number) => void; jeda: number; t: number; on: boolean; tampak: () => boolean; /** belum digambar sekali pun sejak dijalankan: digambar begitu terlihat walau kartunya sedang diam */ utang: boolean; lihat: () => boolean }
const giliran = (b: Bingkai) => b.on && (b.utang ? b.lihat() : b.tampak());
const DET = new Set<{ f: F; tampak: () => boolean }>(), MEN = new Set<{ f: F; tampak: () => boolean; /** menit terakhir yang sudah dijalankan */ m: number }>(), BKS = new Set<Bingkai>(); let iv = 0, raf = 0, beku = 0;
const sembunyi = () => typeof document !== "undefined" && document.hidden;
const aman = (f: () => void) => { try { f(); } catch (e) { console.error("MedPro widget", e); } };
function detak() { const t = Date.now(), m = Math.floor(t / 6e4); if (!sembunyi()) for (const d of [...DET]) if (d.tampak()) aman(() => d.f(t)); /* menit yang terlewat selagi kartunya di luar layar, aplikasi di latar belakang, atau perangkat tidur dikejar begitu kartunya terlihat */ if (!sembunyi()) for (const d of [...MEN]) if (d.m !== m && d.tampak()) { d.m = m; aman(() => d.f(t)); } nyala(); }
function nyala() { pantau(); const perlu = DET.size + MEN.size > 0; if (perlu && !iv) iv = window.setInterval(detak, 1000); else if (!perlu && iv) { window.clearInterval(iv); iv = 0; } }
/** Sesudah satu menit tanpa sentuhan, ketikan, atau gulir, animasi berhenti di tempat supaya Beranda yang ditinggal terbuka tidak menghabiskan baterai. */
export const REHAT = 6e4; let pakai = Date.now(), tm = 0, kabel = false; const JN = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"], sentuh = () => { const t = Date.now(), l = t - pakai > REHAT; pakai = t; if (l) bangun(); }, kawat = (on: boolean) => { if (on === kabel || typeof document === "undefined") return; kabel = on; for (const j of JN) if (on) document.addEventListener(j, sentuh, { passive: true, capture: true }); else document.removeEventListener(j, sentuh, { capture: true }); };
function bingkai(t: number) { raf = 0; let nanti = Infinity; if (sembunyi() || Date.now() - pakai > REHAT) return; for (const b of [...BKS]) { if (!giliran(b)) continue; if (t >= beku && t - b.t + 1.5 >= b.jeda) { const dt = Math.min(.1, b.t ? (t - b.t) / 1000 : 0); b.t = t; b.utang = false; aman(() => b.f(dt, t / 1000)); if (!giliran(b)) continue; } nanti = Math.min(nanti, b.t + b.jeda - t); } if (nanti < Infinity) antre(nanti); }
/** Tunggu sampai bingkai berikutnya memang diperlukan; laju 20 per detik tidak membangunkan layar 60 kali. */
function antre(ms: number) { if (raf || tm) return; if (ms > 22) tm = window.setTimeout(() => { tm = 0; raf = requestAnimationFrame(bingkai); }, ms - 12); else raf = requestAnimationFrame(bingkai); }
/** Bangunkan bingkai, misalnya saat widget kembali terlihat. */
export const bangun = () => { if (!raf && !tm && [...BKS].some(giliran)) raf = requestAnimationFrame(bingkai); };
/** Anggap pengguna baru saja memakai layar, dipakai saat Beranda dibuka. */
export const segarkanPakai = () => { pakai = Date.now(); bangun(); };
/** Tahan animasi sejenak, dipakai saat widget diseret. */
export const tahan = (ms: number) => { beku = performance.now() + ms; bangun(); };
export const tiapDetik = (f: F, tampak: () => boolean): (() => void) => { const d = { f, tampak }; DET.add(d); nyala(); return () => { DET.delete(d); nyala(); }; };
export const tiapMenit = (f: F, tampak: () => boolean): (() => void) => { const d = { f, tampak, m: Math.floor(Date.now() / 6e4) }; MEN.add(d); nyala(); return () => { MEN.delete(d); nyala(); }; };
export function bingkaiBaru(f: Bingkai["f"], fps: number, tampak: () => boolean, lihat = tampak): { jalan(): void; henti(): void; buang(): void; fps(n: number): void } { const b: Bingkai = { f, jeda: 1000 / Math.max(1, fps), t: 0, on: false, tampak, lihat, utang: true }; BKS.add(b); kawat(true); pantau(); return { jalan: () => { b.on = true; b.t = 0; b.utang = true; bangun(); }, henti: () => { b.on = false; }, buang: () => { b.on = false; BKS.delete(b); if (!BKS.size) kawat(false); pantau(); }, fps: (n) => { b.jeda = 1000 / Math.max(1, n); } }; }
/** Pendengar dokumen hanya terpasang selama ada widget. Bila dibiarkan, MedPro versi lama ikut tertahan di memori setiap kali diperbarui atau dimatikan lalu dinyalakan. */
const kembali = () => { if (!document.hidden) { if (iv) detak(); bangun(); } }; let terpantau = false;
function pantau() { const on = DET.size + MEN.size + BKS.size > 0; if (on === terpantau || typeof document === "undefined") return; terpantau = on; if (on) document.addEventListener("visibilitychange", kembali); else document.removeEventListener("visibilitychange", kembali); }
/** Untuk uji kebocoran. */
export const hitungJadwal = () => ({ detik: DET.size, menit: MEN.size, bingkai: BKS.size, aktif: [...BKS].filter((b) => b.on).length, interval: iv ? 1 : 0 });
