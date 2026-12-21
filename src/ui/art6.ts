/**
 * MedPro 7.4 — ilustrasi bergaya "3D lembut" untuk banner halaman (gaya pilihan pengguna, mirip 6.0.0).
 * SELURUHNYA digambar orisinal untuk MedPro (SVG vektor, gradien + bayangan); tidak memakai berkas ilustrasi 6.x
 * yang asal-usulnya tidak tercatat. Bebas dipakai di MedPro.
 * Halaman tanpa ilustrasi khusus memakai ikon ubin besar MedPro + hiasan.
 */
import type { Page } from "../hub-view";
import { art, chubby, PAGE_ART as ART5 } from "./art";
import { catOfPage, modColor } from "../shell/modul";
import { PAGE_TILE, tileSvg } from "./tiles";

let N = 0;
type Draw = (u: string) => string;
// gradien bersama: u-k (kulit), u-w (jas putih), dst. — id unik per gambar agar tidak bentrok
const lg = (id: string, a: string, b: string, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const rg = (id: string, a: string, b: string, cx = 0.35, cy = 0.3) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="0.75"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const shadow = (u: string) => `<filter id="${u}-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b1a4a" flood-opacity=".28"/></filter>`;
const face = (cx: number, cy: number, s = 1) => `<ellipse cx="${cx - 13 * s}" cy="${cy}" rx="${4.2 * s}" ry="${5.4 * s}" fill="#1e293b"/><ellipse cx="${cx + 13 * s}" cy="${cy}" rx="${4.2 * s}" ry="${5.4 * s}" fill="#1e293b"/><circle cx="${cx - 11.6 * s}" cy="${cy - 2 * s}" r="${1.5 * s}" fill="#fff"/><circle cx="${cx + 14.4 * s}" cy="${cy - 2 * s}" r="${1.5 * s}" fill="#fff"/><path d="M${cx - 8 * s} ${cy + 9 * s}q${8 * s} ${8 * s} ${16 * s} 0" stroke="#1e293b" stroke-width="${3 * s}" stroke-linecap="round" fill="none"/><ellipse cx="${cx - 22 * s}" cy="${cy + 8 * s}" rx="${5.5 * s}" ry="${3.2 * s}" fill="#fb7185" opacity=".55"/><ellipse cx="${cx + 22 * s}" cy="${cy + 8 * s}" rx="${5.5 * s}" ry="${3.2 * s}" fill="#fb7185" opacity=".55"/>`;

const ART: Record<string, [string, Draw]> = {
	// dokter maskot: kepala besar, rambut gelap, jas putih, stetoskop, melambai
	dokter: ["0 0 200 230", (u) => `<defs>${rg(u + "k", "#ffe9d9", "#f6bf98")}${lg(u + "w", "#ffffff", "#dbe4f3")}${lg(u + "h", "#3b2a25", "#1f1513")}${lg(u + "b", "#60a5fa", "#2563eb")}${shadow(u)}</defs>
		<g filter="url(#${u}-sh)">
		<path d="M48 228c0-52 22-86 52-86s52 34 52 86z" fill="url(#${u}w)"/>
		<path d="M86 146l14 30 14-30" fill="url(#${u}b)"/><path d="M80 148l20 44-30-16zM120 148l-20 44 30-16z" fill="#f1f5f9"/>
		<path d="M150 168q22-18 26-46" stroke="url(#${u}w)" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="177" cy="114" r="13" fill="url(#${u}k)"/>
		<path d="M76 160q-14 26 4 44" stroke="#334155" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M124 160q14 26-4 44" stroke="#334155" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="80" cy="206" r="8" fill="#94a3b8" stroke="#475569" stroke-width="3"/>
		<rect x="128" y="186" width="14" height="10" rx="2" fill="#38bdf8"/>
		<circle cx="100" cy="86" r="58" fill="url(#${u}k)"/>
		<path d="M44 82c0-40 26-58 56-58s58 18 58 58c-10-18-28-26-50-28-6 10-24 18-46 16-8 2-14 6-18 12z" fill="url(#${u}h)"/>
		<ellipse cx="44" cy="92" rx="8" ry="11" fill="url(#${u}k)"/><ellipse cx="156" cy="92" rx="8" ry="11" fill="url(#${u}k)"/>
		${face(100, 94, 1)}
		<ellipse cx="80" cy="56" rx="14" ry="6" fill="#fff" opacity=".18"/>
		</g>`],
	// tomat pomodoro dengan wajah
	tomat: ["0 0 200 200", (u) => `<defs>${rg(u + "r", "#ff8a7a", "#dc2626")}${lg(u + "g", "#4ade80", "#15803d")}${shadow(u)}</defs>
		<g filter="url(#${u}-sh)"><ellipse cx="100" cy="112" rx="78" ry="70" fill="url(#${u}r)"/>
		<path d="M100 48l-12-14 4 18-24-8 16 16-26 4 26 6-12 14 22-10 6 20 6-20 22 10-12-14 26-6-26-4 16-16-24 8 4-18z" fill="url(#${u}g)"/><rect x="96" y="22" width="8" height="22" rx="4" fill="#15803d"/>
		${face(100, 116, 1.25)}
		<ellipse cx="66" cy="78" rx="18" ry="9" fill="#fff" opacity=".35" transform="rotate(-25 66 78)"/></g>`],
	// kapsul berwajah dengan tangan
	kapsul: ["0 0 200 220", (u) => `<defs>${lg(u + "a", "#93c5fd", "#2563eb", 1, 0)}${lg(u + "b", "#ffffff", "#dbe4f3", 1, 0)}${shadow(u)}</defs>
		<g filter="url(#${u}-sh)" transform="rotate(-18 100 110)"><path d="M62 110V70a38 38 0 0 1 76 0v40z" fill="url(#${u}a)"/><path d="M62 110v40a38 38 0 0 0 76 0v-40z" fill="url(#${u}b)"/>
		${face(100, 104, 0.9)}<rect x="70" y="52" width="12" height="34" rx="6" fill="#fff" opacity=".45"/>
		<path d="M62 120q-20 4-26 22" stroke="#cbd5e1" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M138 120q20-6 28-26" stroke="#cbd5e1" stroke-width="9" stroke-linecap="round" fill="none"/>
		<path d="M86 186v20M114 186v20" stroke="#cbd5e1" stroke-width="9" stroke-linecap="round"/></g>
		<path d="M168 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fde68a"/>`],
	// paru-paru
	paru: ["0 0 200 200", (u) => `<defs>${rg(u + "p", "#fecdd3", "#e11d48")}${lg(u + "t", "#fda4af", "#be123c")}${shadow(u)}</defs>
		<g filter="url(#${u}-sh)"><rect x="92" y="18" width="16" height="70" rx="8" fill="url(#${u}t)"/><path d="M100 84q-10 10-26 12M100 84q10 10 26 12" stroke="#be123c" stroke-width="10" stroke-linecap="round" fill="none"/>
		<path d="M84 72c-30-6-58 30-60 76-1 22 12 32 30 28 18-4 32-10 38-28 6-18 4-52-8-76z" fill="url(#${u}p)"/>
		<path d="M116 72c30-6 58 30 60 76 1 22-12 32-30 28-18-4-32-10-38-28-6-18-4-52 8-76z" fill="url(#${u}p)"/>
		<ellipse cx="54" cy="110" rx="10" ry="22" fill="#fff" opacity=".35" transform="rotate(20 54 110)"/><ellipse cx="146" cy="110" rx="10" ry="22" fill="#fff" opacity=".25" transform="rotate(-20 146 110)"/></g>`],
	// jantung dengan garis EKG
	jantung: ["0 0 200 190", (u) => `<defs>${rg(u + "j", "#fda4af", "#be123c")}${shadow(u)}</defs>
		<g filter="url(#${u}-sh)"><path d="M100 174C40 132 16 100 16 66c0-28 20-48 46-48 18 0 30 10 38 24 8-14 20-24 38-24 26 0 46 20 46 48 0 34-24 66-84 108z" fill="url(#${u}j)"/>
		<path d="M30 92h38l10-22 16 46 12-30h64" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
		<ellipse cx="56" cy="50" rx="18" ry="9" fill="#fff" opacity=".4" transform="rotate(-30 56 50)"/></g>`],
	// papan resep Rx + botol obat
	papanrx: ["0 0 210 210", (u) => `<defs>${lg(u + "c", "#60a5fa", "#1d4ed8")}${lg(u + "k", "#ffffff", "#e2e8f0")}${lg(u + "o", "#fdba74", "#ea580c")}${shadow(u)}</defs>
		<g filter="url(#${u}-sh)"><rect x="34" y="24" width="122" height="164" rx="18" fill="url(#${u}c)"/><rect x="48" y="44" width="94" height="132" rx="10" fill="url(#${u}k)"/>
		<rect x="70" y="14" width="50" height="22" rx="8" fill="#94a3b8"/><rect x="80" y="10" width="30" height="10" rx="5" fill="#64748b"/>
		<text x="60" y="84" font-family="Georgia,serif" font-weight="700" font-size="30" fill="#1d4ed8">Rx</text>
		<path d="M60 104h66M60 120h56M60 136h66M60 152h44" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
		<path d="M112 70l8 8 14-16" stroke="#16a34a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
		<rect x="140" y="118" width="46" height="66" rx="12" fill="url(#${u}o)"/><rect x="136" y="104" width="54" height="18" rx="6" fill="#fff"/><rect x="148" y="140" width="30" height="24" rx="5" fill="#fff" opacity=".85"/><path d="M156 152h14M163 145v14" stroke="#ea580c" stroke-width="4" stroke-linecap="round"/></g>`],
};

/** Ilustrasi khusus per halaman; selain ini memakai ubin besar. */
const PAGE_ART: Partial<Record<Page, string>> = { med: "dokter", mpomodoro: "tomat", medpenyakit: "paru", medobat: "kapsul", medresep: "papanrx", mkardio: "jantung", medekg: "jantung" };
const CAT_TILE: Record<string, string> = { penyakit: "buku", obat: "kapsul", penunjang: "kalkulator", pasien: "pasien", darurat: "igd", belajar: "kuis", ibuanak: "bayi", spesial: "otak", kesmas: "geo", dokumen: "catatan", karier: "statistik", atur: "pengaturan" };

function parse(svg: string): SVGElement | null { const d = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement; return d && d.nodeName.toLowerCase() === "svg" ? (document.importNode(d, true) as unknown as SVGElement) : null; }
/** Gambar ilustrasi bernama ke host. */
export function art6(host: HTMLElement, name: string, size = 150): HTMLElement | null {
	const a = ART[name]; if (!a) return null; const u = `mpa-${name}-${++N}`;
	const el = parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a[0]}" width="${size}" height="${size}" aria-hidden="true">${a[1](u)}</svg>`); if (!el) return null;
	const w = host.createDiv({ cls: "mp-art6 is-" + name, attr: { "aria-hidden": "true" } }); w.appendChild(el); return w;
}
/** Seni banner untuk halaman: ilustrasi khusus, atau ubin besar dengan hiasan plus & lingkaran. */
export function heroArt(host: HTMLElement, pid: Page | undefined, size = 150): HTMLElement {
	const w = host.createDiv({ cls: "mp-hero-art", attr: { "aria-hidden": "true" } });
	for (const c of ["d1", "d2", "d3"]) w.createSpan("mp-hero-dot " + c);
	w.createSpan({ cls: "mp-hero-plus p1", text: "+" }); w.createSpan({ cls: "mp-hero-plus p2", text: "+" });
	// 8.0 Classic Reborn A: maskot & ilustrasi asli 5.x (art.ts, digambar sendiri) seperti MedPro 5.13
	const root = host.closest(".mp");
	if (root?.classList.contains("mp-cr-a") && pid) { const a5 = ART5[pid]; if (a5?.art) { w.addClass("is-5"); w.appendChild(art(a5.art, "mp-cr-mascot")); return w; } if (a5) { const c = chubby(a5.icon, "mp-cr-chubby"); if (c) { w.addClass("is-5"); w.appendChild(c); return w; } } }
	const name = pid ? PAGE_ART[pid] : undefined; if (name && art6(w, name, size)) return w;
	const t = (pid && PAGE_TILE[pid]) || CAT_TILE[pid ? catOfPage(pid)?.id ?? "" : ""] || "buku"; const svg = tileSvg(t, Math.round(size * 0.78));
	const el = svg ? parse(svg) : null; if (el) { const b = w.createDiv("mp-art6 is-tile"); b.appendChild(el); }
	return w;
}

/**
 * Ubah kepala halaman pertama (.mp-k-head / kepala Resep) menjadi banner bergradien warna modul + ilustrasi.
 * Dipanggil setelah halaman digambar; hanya di tampilan MedPro 7.4 (kelas mp-b). Isi kepala (judul, tombol) tetap sama.
 */
const HEADS = ".mp-k-head:not(.is-sub), .mprx-h, .mp-mx-pagehead, .mp-ag-head, .mp-x3-head, .mp-dzh-top, .mct-h, .mp-geo-ph";
export function heroify(page: HTMLElement, pid: Page, label?: string, desc?: string) {
	if (page.querySelector(".is-hero")) return;
	const top0 = page.getBoundingClientRect().top;
	let h = Array.from(page.querySelectorAll<HTMLElement>(HEADS)).find((x) => !x.closest(".mp-ds-drawer, .modal, .mpu-sp-l, .mpu-sp-r") && x.getBoundingClientRect().top - top0 < 260) ?? null;
	if (!h) {
		// halaman tanpa kepala sama sekali: beri banner berjudul dari daftar halaman (tanpa menggandakan judul yang sudah ada)
		const t0 = page.querySelector<HTMLElement>("h1, h2"); if (!label || (t0 && t0.getBoundingClientRect().top - top0 < 200) || page.querySelector(".mpu-split")) return;
		if (page.closest(".mp-cr") && page.querySelector(".mp-mx-hero")) return; // 8.0: materi klasik punya kepala sendiri di bawah bilah alat
		h = createDiv("mp-k-head"); const t = h.createDiv("mp-k-head-t"); t.createEl("h1", { cls: "mp-k-head-title", text: label }); if (desc) t.createDiv({ cls: "mp-k-head-sub", text: desc }); page.prepend(h);
	}
	h.addClass("is-hero"); h.style.setProperty("--c", modColor(pid)); heroArt(h, pid, h.closest(".mp-narrow") ? 96 : 150);
}
