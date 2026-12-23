/** MedPro 8 — kartu pratinjau saat diarahkan/difokuskan (mis. penyakit banding, obat terkait). Tidak dipakai di layar sentuh. */
const noHover = () => window.matchMedia?.("(hover: none)").matches;
let OPEN: HTMLElement | null = null;
const hide = () => { OPEN?.remove(); OPEN = null; };
export function hoverCard(el: HTMLElement, fill: (host: HTMLElement) => void) {
	if (noHover()) return; let t = 0; el.setAttr("aria-describedby", "mp-hovc");
	const show = () => {
		hide(); const root = el.closest<HTMLElement>(".mp"); if (!root || !el.isConnected) return; const c = root.createDiv({ cls: "mp-hovc", attr: { id: "mp-hovc", role: "tooltip" } }); try { fill(c); } catch (e) { console.error(e); c.remove(); return; } OPEN = c;
		const R = root.getBoundingClientRect(), r = el.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight; let x = r.left - R.left, y = r.bottom - R.top + 8; if (x + w > R.width - 10) x = Math.max(10, r.right - R.left - w); if (y + h > R.height - 10) y = Math.max(10, r.top - R.top - h - 8); c.style.left = x + "px"; c.style.top = y + "px"; c.onmouseleave = hide;
		const v = window.setInterval(() => { if (OPEN !== c) window.clearInterval(v); else if (!el.isConnected || !el.offsetParent) { window.clearInterval(v); hide(); } }, 250); // pemicunya hilang (halaman atau tab berganti)
	};
	el.addEventListener("mouseenter", () => { window.clearTimeout(t); t = window.setTimeout(show, 340); }); el.addEventListener("focus", () => { if (el.matches(":focus-visible")) { window.clearTimeout(t); t = window.setTimeout(show, 600); } });
	const off = () => { window.clearTimeout(t); window.setTimeout(() => { if (OPEN && !OPEN.matches(":hover")) hide(); }, 90); }; el.addEventListener("mouseleave", off); el.addEventListener("blur", off); el.addEventListener("click", () => { window.clearTimeout(t); hide(); });
}
export const hideHover = hide;
