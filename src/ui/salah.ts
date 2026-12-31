/**
 * MedPro 11.0 — salah ketik pada kolom angka diberi tahu saat itu juga: huruf di kolom angka, titik ribuan yang akan dibaca sebagai koma, dan angka
 * yang tidak mungkin untuk berat, tinggi, usia, suhu, atau batas kolomnya sendiri. Satu pendengar untuk semua halaman.
 * Nilai yang diketik tidak pernah diubah. Batas di sini hanya mengingatkan salah ketik, bukan nilai normal klinis.
 */
import { namaKolom } from "../smart";

const ANGKA = 'input[type="number"], input[inputmode="decimal"], input[inputmode="numeric"]', WADAH = ".mp-k-field, .mp-bt-num, .mp-md-field", LEWAT = "input[type=search], [data-tanpa-cek], .mp-qs, .mp-pin";
const id = (x: number) => x.toLocaleString("id-ID", { maximumFractionDigits: 3 });
/** Batas menurut arti kolom, dipersempit oleh batas yang ditulis pada kolomnya. */
export function batasWajar(label: string, unit = "", lo = -Infinity, hi = Infinity): [number, number] {
	const l = label.toLowerCase(), u = unit.toLowerCase(); let r: [number, number] = [-Infinity, Infinity];
	if (/\b(berat( badan)?|bb)\b/.test(l) && /^kg/.test(u) && !/target|ideal|janin|beban/.test(l)) r = [0.3, 350]; else if (/\b(tinggi( badan)?|panjang( badan)?|tb|pb)\b/.test(l) && /^cm/.test(u) && !/fundus|luka|tumor|jantung/.test(l)) r = [20, 250]; else if (/\b(usia|umur)\b/.test(l) && /tahun|\bth\b/.test(u || l)) r = [0, 125]; else if (/\bsuhu\b/.test(l) && /°?c\b/.test(u)) r = [20, 45]; else if (/spo.?2|saturasi/.test(l) && /%/.test(u)) r = [0, 100]; else if (/^gcs\b/.test(l)) r = [3, 15];
	return [Math.max(r[0], lo), Math.min(r[1], hi)];
}
/** Pesan untuk satu isian; kosong bila tidak ada yang perlu diperiksa. */
export function pesanAngka(v: string, label = "", unit = "", lo = -Infinity, hi = Infinity): string {
	const t = v.trim().replace(/\s/g, ""); if (!t || /^[-+]$/.test(t) || /\d[/:x–-]\d/.test(t) || /^\d{8,}$/.test(t)) /* tekanan darah 120/80, jam, rentang, dan nomor panjang bukan salah ketik */ return ""; if (!/^[-+]?[\d.,]+$/.test(t) || !/\d/.test(t)) return "Tulis angka saja, misalnya 12,5"; if (/\d\.\d{3},\d/.test(t) || /\d\.\d{3}\.\d/.test(t)) return `Tulis tanpa titik ribuan: ${t.replace(/\./g, "")}`; if ((t.match(/[.,]/g) ?? []).length > 1) return "Tulis angka saja, misalnya 12,5";
	const n = parseFloat(t.replace(",", ".")); if (/^[1-9]\d{0,2}\.\d{3}$/.test(t)) return `Dibaca ${id(n)}. Untuk ${id(n * 1000)} tulis ${n * 1000}`; const [a, b] = batasWajar(label, unit, lo, hi); if (n >= a && n <= b) return ""; const s = unit ? ` ${unit}` : "";
	return `Periksa lagi, seharusnya ${a === -Infinity ? `paling besar ${id(b)}${s}` : b === Infinity ? `paling kecil ${id(a)}${s}` : `${id(a)} sampai ${id(b)}${s}`}`;
}
const batasKolom = (i: HTMLInputElement): [number, number] => { const n = (x: string | undefined) => (x === undefined || x === "" ? NaN : parseFloat(x)), a = n(i.min || i.dataset.min), b = n(i.max || i.dataset.max); return [Number.isFinite(a) ? a : -Infinity, Number.isFinite(b) ? b : Infinity]; };
function gelembung(root: HTMLElement, i: HTMLInputElement, t: string) {
	const lama = root.querySelector<HTMLElement>(":scope > .mp-salah-g"); if (!t || !i.isConnected) { lama?.remove(); return; } const e = lama ?? root.createDiv({ cls: "mp-salah-g", attr: { role: "alert" } }); if (e.textContent !== t) e.setText(t);
	const r = i.getBoundingClientRect(), b = root.getBoundingClientRect(), k = b.width / (root.offsetWidth || 1) || 1; e.style.left = `${Math.max(8, Math.min((r.left - b.left) / k, root.offsetWidth - e.offsetWidth - 8))}px`; e.style.top = `${(r.bottom - b.top) / k + 6}px`;
}
export function periksaKolom(root: HTMLElement, i: HTMLInputElement) {
	const n = namaKolom(i), t = i.type === "number" && i.validity.badInput ? "Tulis angka saja, misalnya 12,5" : i.inputMode === "numeric" && /[a-z]/i.test(i.value) ? "" : pesanAngka(i.value, n.t, n.u, ...batasKolom(i)), f = i.closest<HTMLElement>(WADAH); if (t) i.setAttr("aria-invalid", "true"); else i.removeAttribute("aria-invalid"); f?.toggleClass("is-salah", !!t);
	if (!f) { gelembung(root, i, t); return; } gelembung(root, i, ""); let e = f.querySelector<HTMLElement>(":scope > .mp-k-salah"); if (!t) { e?.remove(); return; } e ??= f.createDiv({ cls: "mp-k-salah", attr: { role: "alert" } }); if (e.textContent !== t) e.setText(t);
}
/** Dipasang sekali pada akar tampilan. Halaman yang menggambar ulang kolomnya setelah diketik tetap mendapat pesannya. */
export function pasangSalah(root: HTMLElement): () => void {
	let tm = 0; const jalan = (e: Event) => { const i = e.target; if (!(i instanceof HTMLInputElement) || !i.matches(ANGKA) || i.matches(LEWAT) || (e.type === "focusin" && !i.value)) return; const n = namaKolom(i).t, v = i.value; window.clearTimeout(tm); tm = window.setTimeout(() => { if (i.isConnected) { periksaKolom(root, i); return; } if (!n) return; const g = [...root.querySelectorAll<HTMLInputElement>(ANGKA)].find((x) => x.offsetParent && x.value === v && namaKolom(x).t === n); if (g) periksaKolom(root, g); }, e.type === "input" ? 160 : 0); }, lepas = () => root.querySelector(":scope > .mp-salah-g")?.remove();
	root.addEventListener("input", jalan); root.addEventListener("change", jalan); root.addEventListener("focusin", jalan); root.addEventListener("focusout", lepas); root.addEventListener("scroll", lepas, { capture: true, passive: true });
	return () => { window.clearTimeout(tm); root.removeEventListener("input", jalan); root.removeEventListener("change", jalan); root.removeEventListener("focusin", jalan); root.removeEventListener("focusout", lepas); root.removeEventListener("scroll", lepas, { capture: true }); };
}
