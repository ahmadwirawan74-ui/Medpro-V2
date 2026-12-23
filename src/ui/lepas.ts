/** Pembersih halaman.
 *  Pengamat (IntersectionObserver/ResizeObserver) dan pendengar di window/document menahan elemen halaman lama di memori selama
 *  mereka tidak pernah "terpanggil lagi" setelah halamannya ditutup. `saatLepas` menjalankan pembersihnya begitu elemen itu
 *  tidak lagi berada di dokumen; diperiksa setiap kali halaman digambar ulang (hub-view) dan sebentar setelah pendaftaran. */
type Catatan = { el: HTMLElement; f: () => void; hidup: boolean; t: number };
const L = new Set<Catatan>();
let jam = 0;

export function saatLepas(el: HTMLElement, f: () => void): void {
	L.add({ el, f, hidup: el.isConnected, t: Date.now() });
	if (!jam) jam = window.setTimeout(() => { jam = 0; sapuLepas(); }, 1200);
}

/** Jalankan pembersih untuk elemen yang sudah dilepas. Elemen yang belum sempat dipasang diberi waktu 15 detik. */
export function sapuLepas(): void {
	const now = Date.now();
	for (const x of [...L]) {
		if (x.el.isConnected) { x.hidup = true; continue; }
		if (!x.hidup && now - x.t < 15000) continue;
		L.delete(x); try { x.f(); } catch (e) { console.error(e); }
	}
}
