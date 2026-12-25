/** Halaman kecil untuk memotret model organ Living Anatomy. Dipakai oleh buat.mjs, bukan bagian plugin. */
import { labelO, muatOrgan, ORGAN } from "../../src/widgets/utama/anatomi"; import { cocokO, Organ3D } from "../../src/widgets/rupa/organ3d";
/** Sisi bujur acuan (lebar atau tinggi kartu, mana yang lebih kecil) dan ruang lebih di sekelilingnya. */
const S = 640, LX = 2, LY = 1.25, SS = 2;
(window as unknown as { potret: () => unknown }).potret = () => ORGAN.filter((D) => !D.perempuan && cocokO(D.spek).length > 1).map((D) => {
	const cv = document.createElement("canvas"), V = new Organ3D(cv); muatOrgan(V, D); V.ukuran(S * LX, S * LY, SS); V.zoom = 1 / LY; V.jangkar(V.struktur.filter((o) => D.label.test(o.n))); V.gambar(); const kecil = document.createElement("canvas"); kecil.width = S * LX; kecil.height = S * LY; const g = kecil.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, kecil.width, kecil.height);
	const l = V.struktur.filter((o) => D.label.test(o.n)).slice(0, 7).map((o) => { const c = V.titik(o), p = c && V.ke(c); return p ? [o.n, ...labelO(o), +((p[0] - (S * LX) / 2) / S).toFixed(4), +((p[1] - (S * LY) / 2) / S).toFixed(4)] : null; }).filter(Boolean); const u = kecil.toDataURL("image/webp", .9); V.buang(); return { id: D.id, l, u };
});
