/**
 * MedPro 11.0 — animasi angka yang baru berubah. Angkanya langsung benar sejak awal; yang bergerak hanya tampilannya, jadi hitungan dan dosis
 * tidak pernah melewati angka lain yang bisa terbaca keliru. Masuk dari bawah bila naik, dari atas bila turun.
 */
export function angkaBaru(el: HTMLElement, naik = true) {
	if (typeof el.animate !== "function" || el.closest(".mp-no-motion") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
	el.animate([{ opacity: .2, transform: `translateY(${naik ? "" : "-"}.32em)` }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
}
