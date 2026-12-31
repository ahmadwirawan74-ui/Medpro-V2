/** MedPro 11.0 — pemberitahuan selama semua isian pada satu alat masih angka bawaan. Hilang begitu satu isian diubah. */
import { note } from "../kit";

export function tandaContoh(el: HTMLElement, masih: () => boolean, teks = "Angka di bawah masih contoh. Ganti dengan data pasien sebelum hasilnya dipakai."): void {
	const w = createDiv("mp-pd-cth"); note(w, teks, "amber", "flask-conical-off"); el.prepend(w);
	const cek = () => { w.style.display = masih() ? "" : "none"; }; cek(); for (const t of ["input", "change", "click"]) el.addEventListener(t, () => window.setTimeout(() => { if (w.isConnected) cek(); }, 0));
}
/** Isi objek dibandingkan dengan nilai awalnya. Bidang yang kosong pada awalnya, seperti pasien dan tanggal, tidak ikut dihitung. */
export const samaAwal = (kini: object, awal: object, abaikan: string[] = []): boolean => Object.entries(awal).every(([k, v]) => abaikan.includes(k) || JSON.stringify((kini as Record<string, unknown>)[k]) === JSON.stringify(v));
