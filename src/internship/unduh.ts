/** MedPro 11 — simpan laporan internsip sebagai Word, PDF, PowerPoint, Excel, CSV, Markdown, atau JSON, dengan pemeriksaan identitas pasien sebelum disimpan. */
import type { HubView } from "../hub-view";
import { simpanBiner, simpanTeks } from "../f9/dasar";
import { pdfBuild, pdfSave } from "../kit";
import { tulisCsv, xlsx, type Lembar } from "../kal/lembar";
import { blokPdf, docx, markdown, pptx, type DokX, type Salindia } from "../ui/berkas";
import { dsDrawer, dsToast } from "../ui/ds";
import { btn, icon } from "../ui/kit8";
import { kabarK } from "./hal";
import { cekIdentitas } from "./sumber";
export interface Bungkus { nama: string; folder?: string; dok?: DokX; salindia?: Salindia[]; lembar?: Lembar[]; csv?: (string | number)[][]; json?: unknown; /** teks tambahan yang ikut diperiksa */ teks?: string; /** data agregat atau pribadi yang memang tidak memuat pasien */ tanpaPasien?: boolean; ket?: string }
const teksDari = (b: Bungkus): string => [b.teks ?? "", b.dok ? markdown(b.dok) : "", ...(b.salindia ?? []).flatMap((s) => [s.t, s.s ?? "", ...(s.L ?? []), s.catat ?? ""]), ...(b.lembar ?? []).flatMap((l) => l.R.flat().map((c) => String(typeof c === "object" ? c.v : c)))].join(" . ");
export function unduh(h: HubView, b: Bungkus) {
	const F: [string, string, string, () => Promise<unknown>][] = [], dir = `Internsip/${b.folder ?? "Laporan"}`, buf = (u: Uint8Array) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer;
	if (b.dok) { const d = b.dok; F.push(["file-text", "Word (.docx)", "Bisa disunting", () => simpanBiner(h, dir, b.nama, "docx", buf(docx(d)))], ["file-down", "PDF", "Siap cetak", () => pdfSave(h, pdfBuild({ title: d.judul, blocks: blokPdf(d), footer: d.kaki, orient: d.mendatar ? "l" : "p" }), dir, b.nama)], ["file-code", "Markdown", "Catatan di vault", () => simpanTeks(h, dir, b.nama, "md", markdown(d))]); } if (b.salindia) { const s = b.salindia; F.push(["presentation", "PowerPoint (.pptx)", "Bisa disunting", () => simpanBiner(h, dir, b.nama, "pptx", buf(pptx(s, { kaki: b.dok?.kaki })))]); } if (b.lembar) { const l = b.lembar; F.push(["sheet", "Excel (.xlsx)", "Tabel", () => simpanBiner(h, dir, b.nama, "xlsx", buf(xlsx(l)))]); } if (b.csv) { const c = b.csv; F.push(["table", "CSV", "Untuk aplikasi lain", () => simpanTeks(h, dir, b.nama, "csv", tulisCsv(c), false)]); } if (b.json !== undefined) F.push(["braces", "JSON", "Cadangan", () => simpanTeks(h, dir, b.nama, "json", JSON.stringify(b.json, null, "\t"), false)]);
	dsDrawer(h.contentEl, "Simpan sebagai", (w, tutup) => {
		w.addClass("mp-ns-un"); const T = b.tanpaPasien ? [] : cekIdentitas(h, teksDari(b)); let yakin = !T.length; if (b.ket) w.createEl("p", { cls: "kt", text: b.ket });
		if (T.length) { const k = w.createDiv("id"); kabarK(k, "Mungkin ada identitas pasien di dokumen ini. Periksa sebelum disimpan untuk pembelajaran atau laporan.", "red", "shield-alert"); const u = k.createEl("ul"); for (const x of T.slice(0, 8)) u.createEl("li", { text: `${x.j}: ${x.t}` }); const l = k.createEl("label"), c = l.createEl("input", { type: "checkbox" }); l.createSpan({ text: "Sudah saya periksa, dan boleh disimpan" }); c.onchange = () => { yakin = c.checked; gambar(); }; } else if (!b.tanpaPasien) kabarK(w, "Tidak ditemukan nama, nomor rekam medis, NIK, telepon, atau alamat pasien. Tetap periksa sekali lagi.", "green", "shield-check");
		const g = w.createDiv("ls"), gambar = () => { g.empty(); for (const [ic, t, s, f] of F) { const q = g.createEl("button", { attr: { type: "button" } }); icon(q, ic, 20); const x = q.createSpan("t"); x.createEl("b", { text: t }); x.createSpan({ text: s }); q.disabled = !yakin; q.onclick = () => { tutup(); void f().catch((e) => { console.error(e); dsToast(h.contentEl, "Berkas tidak bisa dibuat. Coba format lain.", { kind: "error" }); }); }; } }; gambar(); btn(w.createDiv("ak"), "Batal", "", () => tutup());
	});
}
