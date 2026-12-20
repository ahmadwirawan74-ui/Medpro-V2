/** 7.5 · Ekspor tabel perbandingan (penyakit/obat) ke PDF A4 lanskap, memakai mesin PDF MedPro yang sama dengan resep. */
import type FlashcardPlugin from "../main";
import { footerPages, measure, newPdf, para, pdfSafe, savePdf, tglIndoLong } from "../med-pdf";

export async function comparePdf(p: FlashcardPlugin, o: { title: string; heads: string[]; rows: string[][]; note: string; folder?: string }) {
	const c = newPdf("a4", "l"), { doc } = c, M = c.M, W = c.W - 2 * M, first = Math.min(46, W * 0.2), cw = (W - first) / Math.max(1, o.heads.length), fs = o.heads.length > 3 ? 8.2 : 8.8;
	const head = () => {
		doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); const L = o.heads.map((h) => (doc.splitTextToSize(pdfSafe(h), cw - 3) as string[]).slice(0, 3)), hh = 4 + Math.max(...L.map((l) => l.length)) * 4.2;
		let x = M + first; doc.setFillColor(238, 242, 255); doc.rect(M, c.y, W, hh, "F"); doc.setTextColor(55, 48, 163);
		for (const l of L) { l.forEach((t, i) => doc.text(t, x + 1.5, c.y + 5.5 + i * 4.2)); x += cw; }
		doc.setTextColor(0); c.y += hh + 1;
	};
	c.y += para(c, o.title, M, W, 14, "bold", 1.2) + 1;
	doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(100); doc.text(pdfSafe(`Dibuat ${tglIndoLong()} dari database MedPro`), M, c.y + 3); doc.setTextColor(0); c.y += 7;
	head();
	o.rows.forEach((r, ri) => {
		const h = Math.max(measure(c, r[0], first - 3, fs, "bold"), ...r.slice(1).map((t) => measure(c, t || "—", cw - 3, fs))) + 3;
		if (c.y + h > c.H - 14) { doc.addPage(); c.y = M; head(); }
		if (ri % 2) { doc.setFillColor(248, 250, 252); doc.rect(M, c.y - 1, W, h, "F"); }
		para(c, r[0], M + 1.5, first - 3, fs, "bold"); r.slice(1).forEach((t, i) => { const y0 = c.y; para(c, t || "—", M + first + i * cw + 1.5, cw - 3, fs); c.y = y0; });
		doc.setDrawColor(226, 232, 240); doc.line(M, c.y + h - 1, M + W, c.y + h - 1); c.y += h;
	});
	c.y += 3; if (c.y > c.H - 20) { doc.addPage(); c.y = M; } doc.setTextColor(110); para(c, o.note, M, W, 8, "italic"); doc.setTextColor(0);
	footerPages(c, "MedPro · tabel perbandingan untuk belajar, bukan pengganti penilaian klinis");
	return savePdf(p, c, o.folder ?? "MedPro/Perbandingan", o.title);
}
