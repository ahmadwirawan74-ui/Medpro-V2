/**
 * MedPro 7.0 — logo resmi MedPro.
 * Tanda: kotak membulat bergradasi biru → nila → ungu berisi huruf "M" yang sekaligus garis denyut jantung
 * (gelombang EKG) dan tanda tambah medis kecil. Versi satu warna dipakai untuk ikon ribbon Obsidian.
 */
let seq = 0;
const NS = "http://www.w3.org/2000/svg";

/** Garis "M" sekaligus denyut EKG (koordinat kotak 64×64). */
export const LOGO_PULSE = "M10.5 37.5h6.2l5.3-16.5 10 21 10-21 5.3 16.5h6.2";
export const LOGO_COLORS = ["#3b82f6", "#4f46e5", "#7c3aed"] as const;

/** Markup SVG lengkap (dipakai juga untuk berkas docs/logo dan pratinjau). */
export function logoMarkup(size = 64, id = "mpl"): string {
	return `<svg xmlns="${NS}" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Logo MedPro">` +
		`<defs><linearGradient id="${id}g" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">` +
		`<stop offset="0" stop-color="${LOGO_COLORS[0]}"/><stop offset=".55" stop-color="${LOGO_COLORS[1]}"/><stop offset="1" stop-color="${LOGO_COLORS[2]}"/></linearGradient>` +
		`<radialGradient id="${id}h" cx="18" cy="8" r="44" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
		`<rect x="3" y="3" width="58" height="58" rx="17" fill="url(#${id}g)"/>` +
		`<rect x="3" y="3" width="58" height="58" rx="17" fill="url(#${id}h)"/>` +
		`<rect x="3.6" y="3.6" width="56.8" height="56.8" rx="16.4" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>` +
		`<path d="${LOGO_PULSE}" fill="none" stroke="#0b1b5c" stroke-opacity=".28" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 1.6)"/>` +
		`<path d="${LOGO_PULSE}" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>` +
		`<path d="M50 10.2v8.6M45.7 14.5h8.6" stroke="#fff" stroke-width="3.3" stroke-linecap="round"/>` +
		`</svg>`;
}

/** Tanda logo sebagai elemen SVG (id gradien unik per salinan). */
export function logoSvg(size = 40): SVGSVGElement {
	const tpl = document.createElement("template");
	tpl.innerHTML = logoMarkup(size, "mpl" + ++seq + "-");
	const svg = tpl.content.firstElementChild as SVGSVGElement;
	svg.classList.add("mp-logo");
	return svg;
}

/** Tempel tanda logo ke elemen (mengosongkan isinya). */
export function logoMark(host: HTMLElement, size = 40): SVGSVGElement {
	host.empty();
	host.addClass("mp-logo-host");
	const s = logoSvg(size);
	host.appendChild(s);
	return s;
}

/** Logo + tulisan "MedPro" (opsional versi). */
export function logoLockup(host: HTMLElement, o: { size?: number; version?: string; sub?: string } = {}): HTMLElement {
	const w = host.createDiv("mp-logo-lockup");
	w.appendChild(logoSvg(o.size ?? 34));
	const t = w.createDiv("mp-logo-t");
	const wm = t.createDiv("mp-logo-wm");
	wm.createSpan({ text: "Med" });
	wm.createSpan({ cls: "mp-logo-pro", text: "Pro" });
	if (o.version) wm.createSpan({ cls: "mp-logo-ver", text: o.version });
	if (o.sub) t.createDiv({ cls: "mp-logo-sub", text: o.sub });
	return w;
}

/** Ikon ribbon/tab Obsidian (viewBox 0 0 100 100, satu warna). */
export const LOGO_RIBBON =
	`<rect x="8" y="8" width="84" height="84" rx="25" fill="none" stroke="currentColor" stroke-width="8"/>` +
	`<path d="M21.5 58h7l7.5-24 14 30 14-30 7.5 24h7" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
