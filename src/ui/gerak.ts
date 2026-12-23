/**
 * MedPro 5.13 Enhanced — gerak & umpan balik kecil yang berlaku di semua halaman tanpa mengubah susunannya:
 * penanda tab yang bergeser, tombol salin yang mengonfirmasi, letupan bintang/penanda, tombol hapus di kolom cari,
 * dan menu tekan-lama / klik kanan (buka di tab baru, buka di samping, sematkan, salin).
 * Sekali jalan, hanya transform/opacity/lebar satu elemen, dan mati saat "kurangi gerak" aktif di perangkat atau di Pusat tampilan.
 */
import { Menu, Platform, setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";

const EASE = "cubic-bezier(.2,.8,.2,1)";
/** Pengguna atau perangkat meminta gerak dikurangi. */
const diam = (el: Element) => !!el.closest(".mp-no-motion") || !!el.ownerDocument.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------- penanda tab & segmen yang bergeser
interface Pos { id: number; mulai: number; dari: number }
const POS = new Map<string, Pos>(), LAMA = 190;
/** Panggil setelah deret tab/segmen dibuat. Bila pilihan aktif berpindah, bidang aktifnya meluncur dari posisi lama ke posisi baru.
 *  Halaman sering digambar ulang setelah klik: deret baru melanjutkan gerak yang sedang berjalan. `segmen` hanya bergerak lewat klik (`pilih`),
 *  sebab satu halaman bisa memuat banyak segmen berlabel sama. */
export function luncur(row: HTMLElement, o: { segmen?: boolean; pilih?: boolean } = {}) {
	const jalan = () => {
		if (!row.isConnected) return; const B = Array.from(row.children).filter((x): x is HTMLElement => x instanceof HTMLElement && /tab|radio/.test(x.getAttribute("role") ?? "")), id = B.findIndex((b) => b.hasClass("is-on")); if (id < 0 || B.length < 2) return;
		const key = `${row.className.split(" ")[0]}|${row.getAttribute("aria-label") ?? ""}|${B.map((b) => (b.textContent ?? "").replace(/\d+/g, "").trim()).join("|")}`, p = POS.get(key), now = Date.now(); let dari = -1, lewat = 0;
		if (POS.size > 200) POS.clear();
		if (p && p.id !== id && (o.segmen ? !!o.pilih : now - klik < 1500)) { dari = p.id; POS.set(key, { id, mulai: now, dari }); }
		else if (p && p.id === id && now - p.mulai < LAMA) { dari = p.dari; lewat = now - p.mulai; }
		else if (!p || !o.segmen || o.pilih) POS.set(key, { id, mulai: 0, dari: -1 });
		const on = B[id], from = B[dari]; if (!from || !on.offsetWidth || typeof on.animate !== "function" || diam(row) || Math.abs(from.offsetTop - on.offsetTop) > 4) return;
		if (getComputedStyle(row).position === "static") row.style.position = "relative";
		row.querySelector(":scope > .mp-luncur")?.remove(); const cs = getComputedStyle(on), g = document.createElement("span"); g.className = "mp-luncur"; g.setAttribute("aria-hidden", "true");
		g.style.cssText = `left:0;top:${on.offsetTop}px;height:${on.offsetHeight}px;border-radius:${cs.borderRadius};background:${cs.backgroundImage !== "none" ? cs.backgroundImage : cs.backgroundColor};box-shadow:${cs.boxShadow}`;
		row.appendChild(g); row.addClass("is-luncur");
		const a = g.animate([{ transform: `translateX(${from.offsetLeft}px)`, width: from.offsetWidth + "px" }, { transform: `translateX(${on.offsetLeft}px)`, width: on.offsetWidth + "px" }], { duration: LAMA, easing: EASE, fill: "both" }); a.currentTime = lewat;
		const end = () => { g.remove(); if (!row.querySelector(":scope > .mp-luncur")) row.removeClass("is-luncur"); }; a.onfinish = end; a.oncancel = end; window.setTimeout(end, 420);
	};
	if (o.pilih) jalan(); else window.requestAnimationFrame(jalan);
}

// ---------------------------------------------------------------- tombol terakhir yang ditekan
let klik = 0, tombol: HTMLElement | null = null;
/** Tombol yang baru ditekan berubah menjadi tanda centang sebentar (dipanggil setelah teks berhasil disalin). */
export function tandaiSalin() {
	const b = tombol; if (!b?.isConnected || Date.now() - klik > 4000 || b.hasClass("is-tersalin")) return;
	const s = b.querySelector<SVGElement>("svg"), h = s?.parentElement; b.addClass("is-tersalin");
	let cek: HTMLElement | null = null; if (s && h) { cek = document.createElement("span"); cek.className = "mp-cek"; cek.setAttribute("aria-hidden", "true"); setIcon(cek, "check"); const r = s.getBoundingClientRect(); cek.style.width = r.width + "px"; cek.style.height = r.height + "px"; s.replaceWith(cek); }
	window.setTimeout(() => { b.removeClass("is-tersalin"); if (cek && s && cek.isConnected) cek.replaceWith(s); }, 1300);
}
const LETUP = /favorit|bintang|simpan ke koleksi|penanda|tandai|sematkan|hafal|dipelajari|bookmark/i;
/** Bintang/penanda "meletup" sekali. Halaman sering digambar ulang setelah klik, jadi tombolnya dicari lagi di titik yang sama. */
function letup(root: HTMLElement, x: number, y: number) {
	window.setTimeout(() => {
		const b = root.ownerDocument.elementFromPoint(x, y)?.closest<HTMLElement>("button, [role=button]"); if (!b || !root.contains(b)) return; const s = b.querySelector<SVGElement>("svg") ?? b; if (typeof s.animate !== "function" || diam(b)) return;
		s.animate([{ transform: "scale(1)" }, { transform: "scale(1.38) rotate(-8deg)", offset: .38 }, { transform: "scale(.92)", offset: .7 }, { transform: "scale(1)" }], { duration: 340, easing: "ease-out" });
	}, 60);
}

// ---------------------------------------------------------------- tombol hapus pada kolom cari
const CARI = ".mp-md-search, .mp-k-search, .mp-ds-search, .mp-bgn-search, .mp-kk-search, .mp-geo-search, .mp-nav-search, .mp-ak-cari label";
function hapusCari(i: HTMLInputElement) {
	const box = i.closest<HTMLElement>(CARI); if (!box) return; let x = box.querySelector<HTMLButtonElement>(".mp-hapus");
	if (!i.value) { x?.remove(); return; }
	if (x || box.querySelector("[aria-label*='apus'], [aria-label*='ersihkan'], .mp-search-x")) return;
	x = document.createElement("button"); x.type = "button"; x.className = "mp-hapus"; x.setAttribute("aria-label", "Hapus kata kunci"); setIcon(x, "x");
	x.onpointerdown = (e) => e.preventDefault(); x.onclick = (e) => { e.stopPropagation(); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.focus(); x!.remove(); };
	i.after(x);
}

// ---------------------------------------------------------------- menu tekan-lama / klik kanan
type Butir = [string, string, () => void] | null;
/** Menu untuk kartu/baris di luar halaman (penyakit, obat): isi didaftarkan modul masing-masing. */
const ISI = new Map<string, (hub: HubView, id: string) => Butir[]>();
export const daftarMenu = (jenis: string, f: (hub: HubView, id: string) => Butir[]) => { ISI.set(jenis, f); };
function butirHalaman(hub: HubView, pg: Page): Butir[] {
	const fav = hub.isFav(pg);
	return [["Buka", "arrow-right", () => hub.navigate(pg)], ["Buka di tab baru", "plus", () => hub.newTab(pg)], ...(Platform.isMobile ? [] : [["Buka di samping", "columns-2", () => void hub.bukaSamping(pg)] as Butir]), null, [fav ? "Lepas dari favorit" : "Tambah ke favorit", fav ? "star-off" : "star", () => { hub.toggleFav(pg); }]];
}
function menu(hub: HubView, t: HTMLElement, x: number, y: number): boolean {
	if (t.closest("input, textarea, select, canvas, a[href], .mp-wtab, [data-nomenu]")) return false;
	const it = t.closest<HTMLElement>("[data-menu]"), pg = t.closest<HTMLElement>("[data-page]"); let L: Butir[] = [];
	if (it) { const [j, ...r] = (it.dataset.menu ?? "").split(":"); L = ISI.get(j)?.(hub, r.join(":")) ?? []; }
	else if (pg && pg !== hub.contentEl) L = butirHalaman(hub, pg.dataset.page as Page);
	if (!L.length) return false;
	const m = new Menu(); for (const b of L) { if (!b) { m.addSeparator(); continue; } m.addItem((i) => i.setTitle(b[0]).setIcon(b[1]).onClick(b[2])); } m.showAtPosition({ x, y }); return true;
}

/** Dipasang sekali pada akar tampilan. */
export function pasangGerak(hub: HubView, root: HTMLElement) {
	root.addEventListener("pointerdown", (e) => { const b = (e.target as HTMLElement).closest?.<HTMLElement>("button, [role=button], [role=tab], [role=radio]"); klik = Date.now(); if (b) tombol = b; }, { capture: true, passive: true });
	root.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { klik = Date.now(); const b = (e.target as HTMLElement).closest?.<HTMLElement>("button, [role=button]"); if (b) tombol = b; } }, { capture: true, passive: true });
	root.addEventListener("click", (e) => {
		const b = (e.target as HTMLElement).closest?.<HTMLElement>("button, [role=button]"); if (!b) return; const s = `${b.getAttribute("aria-label") ?? ""} ${b.title} ${b.className} ${(b.textContent ?? "").slice(0, 40)}`;
		if (LETUP.test(s)) { const r = b.getBoundingClientRect(); letup(root, r.left + Math.min(r.width / 2, 18), r.top + r.height / 2); }
	}, { capture: true, passive: true });
	root.addEventListener("input", (e) => { const i = e.target as HTMLInputElement; if (i.tagName === "INPUT") hapusCari(i); }, { capture: true, passive: true });
	// klik kanan (laptop) & tekan lama (Android mengirim contextmenu; iPad/iPhone memakai pewaktu di bawah)
	let baru = 0;
	root.addEventListener("contextmenu", (e) => { if (e.defaultPrevented || Date.now() - baru < 700) { if (Date.now() - baru < 700) e.preventDefault(); return; } if (menu(hub, e.target as HTMLElement, e.clientX, e.clientY)) { e.preventDefault(); baru = Date.now(); } });
	let tm = 0, x0 = 0, y0 = 0; const batal = () => { if (tm) { window.clearTimeout(tm); tm = 0; } };
	root.addEventListener("touchstart", (e) => { batal(); if (e.touches.length !== 1) return; const t = e.touches[0], el = e.target as HTMLElement; x0 = t.clientX; y0 = t.clientY; if (!el.closest?.("[data-menu], [data-page]")) return; tm = window.setTimeout(() => { tm = 0; if (Date.now() - baru < 700) return; if (menu(hub, el, x0, y0)) { baru = Date.now(); try { navigator.vibrate?.(12); } catch { /* */ } } }, 560); }, { passive: true });
	root.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (Math.abs(t.clientX - x0) > 9 || Math.abs(t.clientY - y0) > 9) batal(); }, { passive: true });
	for (const ev of ["touchend", "touchcancel"]) root.addEventListener(ev, batal, { passive: true });
	// setelah menu tekan-lama terbuka, lepasan jari tidak boleh ikut mengeklik kartunya
	root.addEventListener("click", (e) => { if (Date.now() - baru < 650 && (e.target as HTMLElement).closest?.("[data-menu], [data-page]")) { e.preventDefault(); e.stopPropagation(); } }, { capture: true });
}
