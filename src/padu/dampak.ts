/**
 * MedPro 10.1 — mesin dampak: saat satu angka pasien berubah, cari semua yang masih memakai angka lama.
 * Memperluas dampak koreksi di alur kasus (dokumen, hitungan, papan keputusan) ke draf dan resep, riwayat kalkulator, isian kalkulator, dan draf CPPT.
 * Tidak ada yang diubah sendiri. Resep dan dokumen final hanya ditandai. Setiap tindakan pengguna dicatat di jejak revisi.
 */
import type { HubView, Page } from "../hub-view";
import { alur, catat, dampak as dampakAlur, hitungUlang, nilai, saya, terkini, type Fakta } from "../alur/inti";
import { adendum, perbaruiAngka } from "../alur/dok";
import { drafPasien, simpanDraf } from "../alur/draf";
import { umum } from "../ct/simpan";
import { store } from "../kit";
import { med } from "../medis";
import { parked } from "../rx/drafts";
import { ctxOf, layLine, lineOut, rxs, toNum, type Draft, type Hist, type PLine } from "../rx-pro";
import { dsDrawer, dsPrompt, dsToast } from "../ui/ds";
import { btn, empty } from "../ui/kit8";
import { bukaRuang } from "./aksi";
import { faktaP, lamaTeks, NAMA_K, nilaiP, pidAktif } from "./pasien";
import { ik } from "./ubin";
export type JKena = "resep" | "resepfinal" | "hitungan" | "kalkulator" | "isian" | "draf" | "final" | "cppt" | "keputusan";
export interface Banding { n: string; a: string; b: string; ubah: boolean; ket?: string }
export interface AksiK { t: string; ic: string; utama?: boolean; go: () => string | void }
export interface Kena { id: string; j: JKena; t: string; ket: string; /** dokumen atau resep yang sudah final: hanya ditandai */ final?: boolean; aksi: AksiK[]; banding?: () => Banding[]; tetap?: (alasan: string) => void }
export interface Ubah { id: string; k: string; n: string; lama: Fakta; baru: Fakta; /** true bila nilai lamanya dikoreksi; false bila hanya ada pengukuran yang lebih baru */ koreksi: boolean; kena: Kena[] }
export interface Jejak { t: number; oleh: string; pid: string; apa: string; dari: string; ke: string; alasan?: string }
interface RD { tinjau: Record<string, { t: number; oleh: string; alasan?: string }>; jejak: Jejak[] }
export const dataDampak = (h: HubView): RD => store<RD>(h, "dampak101", () => ({ tinjau: {}, jejak: [] }));
export function catatJejak(h: HubView, j: Omit<Jejak, "t" | "oleh">) { const D = dataDampak(h); D.jejak.unshift({ t: Date.now(), oleh: saya(h), ...j }); D.jejak.length = Math.min(D.jejak.length, 400); h.plugin.requestSave(); }

const JENIS: Record<JKena, [string, string]> = { resep: ["Draf resep", "pill"], resepfinal: ["Resep tersimpan", "scroll-text"], hitungan: ["Perhitungan", "calculator"], kalkulator: ["Hasil kalkulator", "calculator"], isian: ["Isian kalkulator", "sliders-horizontal"], draf: ["Draf dokumen", "file-pen-line"], final: ["Dokumen final", "file-lock-2"], cppt: ["Draf CPPT", "clipboard-list"], keputusan: ["Papan keputusan", "scale"] };
/** Isian kalkulator yang menyimpan berat atau tinggi: jalur di data, bidangnya, nama, dan halamannya. */
const ISIAN: [string, string, "bb" | "tb", string, Page][] = [["dosis", "w", "bb", "Kalkulator dosis", "mdosis"], ["cairan26", "w", "bb", "Terapi cairan", "mcairan37"], ["giziklinis", "w", "bb", "Gizi klinis", "mgiziklinis"], ["giziklinis", "h", "tb", "Gizi klinis", "mgiziklinis"], ["gizi", "w", "bb", "Gizi buruk anak", "mpediatri"], ["anestesi", "w", "bb", "Dosis anestesi", "manestesi"], ["obsdose", "w", "bb", "Dosis obstetri", "mobstetri"], ["enteral", "w", "bb", "Nutrisi enteral", "mgiziklinis"], ["insulin", "w", "bb", "Insulin", "mendo"], ["neocair", "w", "bb", "Cairan neonatus", "mneonat"], ["neobili22", "w", "bb", "Bilirubin neonatus", "mneonat"], ["tdm", "w", "bb", "Kadar obat", "mdosis"]];
const sama = (a: number | undefined, b: number | undefined) => a !== undefined && b !== undefined && Math.abs(a - b) < 1e-6, txt = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
/** Bandingkan setiap baris obat bila beratnya diganti. Dosis yang ditulis sendiri oleh dokter tidak ikut berubah dan ditandai begitu. */
export function bandingResep(h: HubView, d: Draft, wBaru: string): Banding[] { const a = ctxOf(h, d), b = ctxOf(h, { ...d, pt: { ...d.pt, w: wBaru } }); return d.lines.map((l) => { const x = layLine(lineOut(h, l, a)), y = layLine(lineOut(h, l, b)); return { n: l.name, a: x, b: y, ubah: x !== y, ket: l.auto ? undefined : perKg(l, a, wBaru) }; }); }
/** Dosis yang ditulis sendiri tidak dihitung ulang, tetapi artinya per kilogram berubah; angkanya ditunjukkan untuk pasien di bawah 50 kg. */
function perKg(l: PLine, a: ReturnType<typeof ctxOf>, wBaru: string): string { const w0 = a.w, w1 = parseFloat(wBaru.replace(",", ".")), f = (x: number) => (x < 10 ? x.toFixed(1) : String(Math.round(x))).replace(".", ","); return `Dosis ditulis sendiri, tidak ikut dihitung ulang${["mg", "g", "mcg"].includes(l.unit) && l.dose > 0 && w0 > 0 && w1 > 0 && Math.min(w0, w1) < 50 ? `. ${l.dose.toLocaleString("id-ID")} ${l.unit} per pemberian setara ${f(l.dose / w0)} ${l.unit}/kg dengan berat lama dan ${f(l.dose / w1)} ${l.unit}/kg dengan berat baru` : ""}`; }
/** Semua yang masih memakai angka lama, dikelompokkan per perubahan. */
export function periksaDampak(h: HubView, pid: string): Ubah[] {
	const F = faktaP(h, pid), M = new Map(F.map((f) => [f.id, f])), T = dataDampak(h).tinjau, G = new Map<string, Ubah>(), out: Ubah[] = [];
	const tambah = (lama: Fakta, baru: Fakta, kena: Kena) => { if (lama.id === baru.id || lama.v === baru.v || T[`${kena.id}|${baru.id}`]) return; const k = `${lama.id}>${baru.id}`; let u = G.get(k); if (!u) { u = { id: k, k: baru.k, n: baru.n, lama, baru, koreksi: terkini(F, lama.id)?.id !== lama.id, kena: [] }; G.set(k, u); out.push(u); } if (!u.kena.some((x) => x.id === kena.id)) u.kena.push(kena); };
	for (const x of dampakAlur(h, pid, F)) {
		if (x.j === "hitungan") tambah(x.pakai, x.kini, { id: "h:" + x.id, j: "hitungan", t: x.t, ket: x.ket, aksi: [{ t: "Hitung ulang", ic: "refresh-cw", utama: true, go: () => { const q = hitungUlang(h, x.id); if (typeof q === "string") return q; catatJejak(h, { pid, apa: x.t, dari: x.ket.replace("Hasil lama ", ""), ke: q.hasil }); } }], tetap: (a) => { const q = alur(h).kalk.find((z) => z.id === x.id); if (q) { q.tetap = { t: Date.now(), oleh: saya(h), alasan: a }; catat(h); } } });
		else if (x.j === "draf") tambah(x.pakai, x.kini, { id: "d:" + x.id, j: "draf", t: x.t, ket: x.ket, aksi: [{ t: "Ganti angka di draf", ic: "refresh-cw", utama: true, go: () => { const q = perbaruiAngka(h, x.id, x.pakai, x.kini); if (q) return q; catatJejak(h, { pid, apa: `Draf ${x.t}`, dari: nilai(x.pakai), ke: nilai(x.kini) }); } }, { t: "Buka", ic: "arrow-right", go: () => bukaRuang(h, pid, "dok", x.id) }] });
		else if (x.j === "final") tambah(x.pakai, x.kini, { id: "f:" + x.id, j: "final", final: true, t: x.t, ket: "Sudah disahkan, isinya tidak diubah", aksi: [{ t: "Buat adendum", ic: "file-plus-2", go: () => { const q = adendum(h, x.id); if (typeof q === "string") return q; catatJejak(h, { pid, apa: `Adendum ${x.t}`, dari: nilai(x.pakai), ke: nilai(x.kini) }); bukaRuang(h, pid, "dok", q.id); } }] });
		else tambah(x.pakai, x.kini, { id: "m:" + x.id, j: "keputusan", t: x.t, ket: "Dipakai sebagai bukti pada papan keputusan", aksi: [{ t: "Buka papan", ic: "arrow-right", go: () => void import("../alur/ui").then((m) => m.bukaKasusPasien(h, pid, "putus")) }] });
	}
	/** Fakta lama yang angkanya dipakai sebuah isian. Angka yang diketik sendiri dan tidak pernah tercatat bukan dampak perubahan data. */
	const asal = (k: string, a: number, kini: Fakta) => F.filter((f) => f.k === k && f.id !== kini.id && sama(f.a, a)).sort((x, y) => y.at - x.at)[0], pakaiAngka = (k: "bb" | "tb", a: number | undefined, buat: (lama: Fakta, baru: Fakta) => Kena) => { const v = nilaiP(h, pid, k); if (!v || a === undefined || !(a > 0) || sama(v.f.a, a)) return; const l = asal(k, a, v.f); if (l) tambah(l, v.f, buat(l, v.f)); };
	const s = rxs(h), D: { id: string; d: Draft }[] = [...(s.draft.pid === pid ? [{ id: "kini", d: s.draft }] : []), ...parked(h).filter((q) => q.d.pid === pid).map((q) => ({ id: q.id, d: q.d }))];
	for (const { id, d } of D) if (d.lines.length) pakaiAngka("bb", toNum(d.pt.w), (l, b) => ({ id: "rx:" + id, j: "resep", t: `${d.lines.length} obat: ${d.lines.slice(0, 3).map((x) => x.name).join(", ")}`, ket: `Dosis dihitung dari ${nilai(l)}`, banding: () => bandingResep(h, d, b.v), aksi: [{ t: "Hitung ulang draf", ic: "refresh-cw", utama: true, go: () => { const R = bandingResep(h, d, b.v); d.pt.w = b.v; delete d.sah; h.plugin.requestSave(); catatJejak(h, { pid, apa: "Draf resep", dari: `${nilai(l)}: ${R.map((r) => `${r.n} ${r.a}`).join("; ")}`, ke: `${nilai(b)}: ${R.map((r) => `${r.n} ${r.b}`).join("; ")}` }); } }] }));
	for (const r of s.hist.filter((x) => x.pid === pid && Date.now() - x.t < 60 * 864e5).slice(0, 6)) pakaiAngka("bb", toNum(r.pt.w), (l) => ({ id: "rf:" + r.id, j: "resepfinal", final: true, t: r.dx || r.lines.slice(0, 2).map((x) => x.name).join(", "), ket: `Disimpan ${lamaTeks(r.t)} dengan ${nilai(l)}, tidak diubah`, banding: () => bandingResep(h, dariHist(r), nilaiP(h, pid, "bb")!.f.v), aksi: [{ t: "Tulis resep baru", ic: "pen-line", go: () => void import("./terapi").then((m) => m.salinResep(h, pid, r)) }] }));
	for (const r of umum(h).riw) { if (r.pid !== pid || !r.f) continue; for (const id of Object.values(r.f)) { const f = M.get(id), k = f && terkini(F, id); if (f && k && k.id !== f.id) tambah(f, k, { id: "k:" + r.id, j: "kalkulator", t: r.judul, ket: `Dihitung ${lamaTeks(r.t)}: ${r.teks.replace(/\s+/g, " ").slice(0, 90)}`, aksi: [{ t: "Buka kalkulatornya", ic: "arrow-right", go: () => { if (r.kalk) void import("../kalk/ruang").then((m) => m.openKalk(h, r.kalk)); else h.navigate(r.alat); } }] }); } }
	if (pidAktif(h) === pid) { const x = (med(h.plugin) as unknown as { x?: Record<string, Record<string, unknown> | undefined> }).x ?? {}; for (const [k, b, j, n, hal] of ISIAN) { const o = x[k], v = o?.[b]; if (typeof v === "number") pakaiAngka(j, v, (_l, f) => ({ id: `i:${pid}:${k}.${b}`, j: "isian", t: n, ket: `${NAMA_K[j][0]} pada isian masih ${txt(v)} ${NAMA_K[j][1]}`, aksi: [{ t: "Perbarui isian", ic: "refresh-cw", utama: true, go: () => { o![b] = f.a; h.plugin.requestSave(); catatJejak(h, { pid, apa: `Isian ${n}`, dari: `${txt(v)} ${NAMA_K[j][1]}`, ke: nilai(f) }); } }, { t: "Buka", ic: "arrow-right", go: () => h.navigate(hal) }] })); } }
	for (const d of drafPasien(h, pid)) pakaiAngka("bb", toNum(d.note.vit?.bb ?? ""), (l, b) => ({ id: `c:${pid}|${d.nid}`, j: "cppt", t: d.nid ? "Suntingan catatan" : "Catatan yang sedang ditulis", ket: `Tertulis ${nilai(l)}`, aksi: [{ t: "Ganti di draf", ic: "refresh-cw", utama: true, go: () => { simpanDraf(h, pid, d.nid, { ...d.note, vit: { ...d.note.vit, bb: b.v } }); h.plugin.requestSave(); catatJejak(h, { pid, apa: "Draf CPPT", dari: nilai(l), ke: nilai(b) }); } }] }));
	return out;
}
export const dariHist = (r: Hist): Draft => ({ pid: r.pid, pt: { ...r.pt }, dx: r.dx, dxId: r.dxId, icd: "", lines: r.lines.map((l) => ({ ...l })), note: "", ctrl: "", iter: 0, renalAuto: true });
export const jumlahDampak = (h: HubView, pid: string): number => periksaDampak(h, pid).reduce((a, u) => a + u.kena.length, 0);
export function tandaiTinjau(h: HubView, u: Ubah, k: Kena, alasan = "") { dataDampak(h).tinjau[`${k.id}|${u.baru.id}`] = { t: Date.now(), oleh: saya(h), ...(alasan ? { alasan } : {}) }; if (alasan) { k.tetap?.(alasan); catatJejak(h, { pid: u.baru.pid, apa: `${JENIS[k.j][0]} ${k.t}`.slice(0, 90), dari: nilai(u.lama), ke: `tetap ${nilai(u.lama)}`, alasan }); } h.plugin.requestSave(); }
/** Hapus tanda milik pasien yang sudah tidak ada. */
export const hapusDampak = (h: HubView, pid: string) => { const D = dataDampak(h); D.jejak = D.jejak.filter((j) => j.pid !== pid); };
export const gabungDampak = (h: HubView, dari: string, ke: string) => { for (const j of dataDampak(h).jejak) if (j.pid === dari) j.pid = ke; };

const wkt = (t: number) => new Date(t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
/** Panel "Data berubah". */
export function bukaDampak(h: HubView, pid: string, usai?: () => void) { dsDrawer(h.contentEl, "Data berubah", (b) => isiDampak(h, b, pid, usai)); }
export function isiDampak(h: HubView, b: HTMLElement, pid: string, usai?: () => void) {
	b.addClass("mp-pd-dp"); const buka = new Set<string>(); const gambar = () => {
		const y = b.scrollTop; b.empty(); const L = periksaDampak(h, pid), J = dataDampak(h).jejak.filter((j) => j.pid === pid); if (!L.length) empty(b, "circle-check", "Tidak ada yang perlu ditinjau", "Semua hitungan, isian, dan draf pasien ini sudah memakai angka yang berlaku sekarang.");
		else b.createEl("p", { cls: "kt", text: "Pilih satu per satu. Resep dan dokumen final tidak pernah diubah, dan angka lama tetap ada di riwayat." });
		for (const u of L) {
			const s = b.createEl("section"), hd = s.createDiv("hd"); hd.createEl("h3", { text: u.n }); const g = hd.createDiv("ab"); g.createEl("s", { text: nilai(u.lama) }); ik(g, "arrow-right"); g.createEl("b", { text: nilai(u.baru) }); hd.createEl("p", { text: `${u.koreksi ? "Dikoreksi" : "Pengukuran baru"} ${wkt(u.koreksi ? u.baru.ada : u.baru.at)}${u.baru.oleh ? ` oleh ${u.baru.oleh}` : ""}${u.baru.alasan ? `. Alasan: ${u.baru.alasan}` : ""}. Nilai sebelumnya ${wkt(u.lama.at)}, ${u.lama.src.t}.` });
			for (const k of u.kena) {
				const id = u.id + k.id, r = s.createDiv("kn" + (k.final ? " is-final" : "")); ik(r, JENIS[k.j][1], "ic"); const t = r.createDiv("t"); t.createSpan({ cls: "j", text: JENIS[k.j][0] }); t.createEl("b", { text: k.t }); t.createEl("small", { text: k.ket });
				if (k.banding && buka.has(id)) { const w = r.createDiv("bd"), R = k.banding(); const kp = w.createDiv("r is-h"); kp.createSpan({ text: "Obat" }); kp.createSpan({ text: nilai(u.lama) }); kp.createSpan({ text: nilai(u.baru) }); for (const x of R) { const q = w.createDiv("r" + (x.ubah ? " is-ubah" : "")); q.createSpan({ text: x.n }); q.createSpan({ text: x.a }); q.createSpan({ text: x.ubah ? x.b : "tetap" }); if (x.ket) q.createEl("small", { text: x.ket }); } if (!R.some((x) => x.ubah)) w.createEl("p", { text: "Tidak ada aturan pakai yang berubah karena angka ini." }); }
				const a = r.createDiv("ak"); if (k.banding) btn(a, buka.has(id) ? "Tutup perbandingan" : "Bandingkan", "columns-2", () => { if (buka.has(id)) buka.delete(id); else buka.add(id); gambar(); }, "", { sm: true });
				for (const x of k.aksi) btn(a, x.t, x.ic, () => { const g2 = x.go(); if (g2) dsToast(h.contentEl, g2, { kind: "error" }); else if (x.utama) dsToast(h.contentEl, "Diperbarui. Versi sebelumnya tercatat di jejak revisi.", { kind: "success" }); if (x.utama) { gambar(); usai?.(); } }, x.utama ? "soft" : "", { sm: true });
				if (!k.final) btn(a, "Pertahankan", "pin", () => void dsPrompt(h.contentEl, { title: `Tetap memakai ${nilai(u.lama)}`, label: "Tulis alasannya. Alasan ikut tersimpan di jejak revisi.", confirm: "Simpan alasan" }).then((v) => { if (v === null) return; if (!v.trim()) { dsToast(h.contentEl, "Alasan wajib diisi.", { kind: "warning" }); return; } tandaiTinjau(h, u, k, v.trim()); gambar(); usai?.(); }), "", { sm: true });
				btn(a, "Sudah ditinjau", "check", () => { tandaiTinjau(h, u, k); gambar(); usai?.(); }, "ghost", { sm: true });
			}
		}
		if (J.length) { const d = b.createEl("details", { cls: "jj" }); d.createEl("summary", { text: `Jejak revisi (${J.length})` }); for (const j of J.slice(0, 40)) { const r = d.createDiv("r"); r.createEl("b", { text: j.apa }); r.createEl("small", { text: `${wkt(j.t)}, ${j.oleh}` }); r.createEl("p", { text: `${j.dari} menjadi ${j.ke}${j.alasan ? `. Alasan: ${j.alasan}` : ""}` }); } }
		b.scrollTop = y;
	}; gambar();
}
/** Pita ringkas di ruang pasien dan bilah konteks. Mengembalikan jumlahnya. */
export function pitaDampak(h: HubView, el: HTMLElement, pid: string, usai: () => void): number { const L = periksaDampak(h, pid), n = L.reduce((a, u) => a + u.kena.length, 0); if (!n) return 0; const w = el.createDiv({ cls: "mp-pd-pt", attr: { role: "status" } }); ik(w, "git-compare-arrows", "ic"); const t = w.createDiv("t"); t.createEl("b", { text: "Data berubah" }); t.createSpan({ text: `${L.slice(0, 2).map((u) => `${u.n} ${nilai(u.lama)} menjadi ${nilai(u.baru)}`).join("; ")}. ${n} hal masih memakai angka lama.` }); btn(w, "Lihat dampak", "arrow-right", () => bukaDampak(h, pid, usai), "soft", { sm: true }); return n; }

