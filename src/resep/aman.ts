/**
 * Pusat keamanan resep. Setiap pemeriksaan punya status sendiri: temuan, terpenuhi, atau BELUM DAPAT DINILAI beserta data yang kurang.
 * Tidak ada skor atau persentase aman. Aturan berasal dari database MedPro yang sama (safety, checkIx, renal/hepar); di sini hanya
 * ditambah pemeriksaan terhadap obat rutin pasien, kontraindikasi tercatat, letak koma, frekuensi, rute, dan durasi.
 */
import type { HubView } from "../hub-view";
import type { Drug, Reg } from "../med-data";
import { calc, checkIx, num as nf, regText } from "../med-engine";
import { autoReg } from "../med-rx";
import { cpOf, hepRule, type CP } from "../renal-dose";
import { toNum, type LO, type W } from "../rx-pro";
import { dsPopover } from "../ui/ds";
import { btn, icon } from "../ui/kit8";
import { salahKoma } from "./hitung";
import { SUMBER_OBAT, BATAS_OBAT } from "./kilat";
import type { Hasil, Lapak } from "./keadaan";

export type Warna = "merah" | "amber" | "biru" | "hijau" | "abu";
export interface Temuan { w: Warna; t: string; k?: string; alasan?: string; src?: string; act?: [string, () => void][] }
export interface Periksa { id: string; nama: string; ikon: string; w: Warna; ringkas: string; L: Temuan[]; dasar: string; kurang?: string; isi?: string }
const LV: Record<W["lvl"], Warna> = { red: "merah", amber: "amber", blue: "biru" }, URUT: Record<Warna, number> = { merah: 0, amber: 1, abu: 2, biru: 3, hijau: 4 };
/** Lima tingkat yang dipakai di seluruh resep. Yang abu-abu dipecah lagi menurut sebabnya (lihat `sebabAbu`). */
export const NAMA_W: Record<Warna, string> = { merah: "Peringatan penting", amber: "Perlu ditinjau", biru: "Informasi", hijau: "Tidak ada temuan", abu: "Data tidak memadai" };
/** Pemeriksaan yang tidak bisa dilakukan: karena data pasien belum ada, atau karena rujukannya memang tidak tersedia di database. */
export const sebabAbu = (x: Periksa): string => (x.kurang && /database|rujukan|rentang|tidak tercatat/i.test(x.kurang) && !x.isi ? "Referensi tidak tersedia" : "Data tidak memadai");
export const IKON_W: Record<Warna, string> = { merah: "octagon-alert", amber: "triangle-alert", biru: "info", hijau: "circle-check", abu: "circle-help" };
const ORAL = /oral|po\b|per ?os/i, SUNTIK = /\biv\b|\bim\b|\bsc\b|intravena|intramuskular|subkutan|infus|injeksi|intraoseus/i;
export const kelasHati = (hub: HubView, h: Hasil): CP => { const x = h.c.dr.pt.hepar; return x === "A" || x === "B" || x === "C" ? x : cpOf(hub, h.c.dr.pid); };
export const regimen = (o: LO, h: Hasil): Reg | undefined => { const d = o.d; if (!d) return undefined; if (o.l.rf !== undefined) return d.regs[o.l.rf]; return d.regs[o.l.reg ?? -1] ?? autoReg(d, h.c.pt)?.reg; };
/** Rentang rujukan per pemberian untuk pasien ini; null bila regimennya hanya berupa teks atau data pasien kurang. */
export function rentang(o: LO, h: Hasil): { lo: number; hi: number; u: string; hari?: number; r: Reg } | null { const r = regimen(o, h); if (!r || r.kind === "text" || o.unit === "x") return null; const c = calc(r, h.c.pt); if (!c.ok || !c.lo || !c.hi) return null; return { lo: Math.min(c.lo.per, c.hi.per), hi: Math.max(c.lo.per, c.hi.per), u: c.unit, hari: r.maxDay, r }; }

export function periksaResep(L: Lapak, h: Hasil): Periksa[] {
	const { hub, dr } = L, p = dr.pt, W0 = h.W, los = h.los, ds = [...new Map(los.filter((o) => o.d).map((o) => [o.d!.id, o.d!])).values()], manual = los.filter((o) => !o.d && !o.l.rk), R: Periksa[] = [];
	const ambil = (f: (w: W) => boolean): Temuan[] => W0.filter(f).map((w) => ({ w: LV[w.lvl], t: w.t, k: w.k ?? los.find((o) => o.d && w.t.startsWith(o.d.name))?.l.k, act: w.act }));
	const cat = (...cs: string[]) => (w: W) => cs.some((c) => w.cat === c || w.cat.startsWith(c + " ·"));
	const tulis = (id: string, nama: string, ikon: string, T: Temuan[], dasar: string, o: { kurang?: string; isi?: string; beres?: string } = {}) => {
		const t = T.slice().sort((a, b) => URUT[a.w] - URUT[b.w]), w: Warna = t.length && t[0].w !== "biru" ? t[0].w : o.kurang ? "abu" : t.length ? "biru" : "hijau";
		R.push({ id, nama, ikon, w, L: t, dasar, kurang: o.kurang, isi: o.isi, ringkas: t.length ? `${t.length} ${w === "biru" ? "catatan" : "temuan"}${o.kurang ? `, ${o.kurang}` : ""}` : o.kurang ?? o.beres ?? "tidak ada temuan pada data tersedia" });
	};
	const mTxt = manual.length ? `${manual.map((o) => o.l.name || "obat tanpa nama").join(", ")} ditulis manual, tidak ada di database` : undefined;
	tulis("alergi", "Alergi", "shield-alert", ambil(cat("Alergi")), p.allergy.trim() ? `Alergi tercatat: ${p.allergy}` : "Riwayat alergi pasien", p.allergy.trim() ? { kurang: mTxt && !/^tidak ada$/i.test(p.allergy.trim()) ? mTxt : undefined, beres: /^tidak ada$/i.test(p.allergy.trim()) ? "pasien menyatakan tidak ada alergi" : undefined } : { kurang: "status alergi belum ditanyakan", isi: "alergi" });
	tulis("zat", "Zat aktif ganda", "copy", ambil((w) => w.cat === "Duplikasi" && /ditulis \d/.test(w.t)), "Zat aktif tiap baris resep", { kurang: mTxt });
	const rt = (p.rutin ?? []).map((id) => h.c.D.find((d) => d.id === id)).filter((d): d is Drug => !!d), IX = rt.length ? checkIx([...ds, ...rt.filter((r) => !ds.some((d) => d.id === r.id))]) : null;
	const ganda: Temuan[] = ambil((w) => w.cat === "Duplikasi" && !/ditulis \d/.test(w.t)); for (const r of rt) if (ds.some((d) => d.id === r.id)) ganda.push({ w: "amber", t: `${r.name} sudah diminum rutin oleh pasien dan ditulis lagi di resep ini.`, k: los.find((o) => o.d?.id === r.id)?.l.k }); if (IX) for (const x of IX.dupes) if (x.drugs.some((d) => rt.includes(d)) && x.drugs.some((d) => ds.includes(d))) ganda.push({ w: "amber", t: `${x.label}: ${x.drugs.map((d) => d.name).join(" + ")} (termasuk obat rutin pasien).` });
	tulis("terapi", "Terapi ganda", "layers", ganda, `Golongan ${ds.length} obat${rt.length ? ` dan ${rt.length} obat rutin` : ""}`, { kurang: mTxt });
	const ix: Temuan[] = ambil(cat("Interaksi", "QT memanjang")); if (IX) for (const x of IX.hits) if (rt.includes(x.a) !== rt.includes(x.b)) ix.push({ w: x.rule.sev === "kontra" || x.rule.sev === "mayor" ? "merah" : x.rule.sev === "moderat" ? "amber" : "biru", t: `${x.a.name} + ${x.b.name} (obat rutin pasien): ${x.rule.eff}`, alasan: x.rule.act, src: x.rule.src, k: los.find((o) => o.d === x.a || o.d === x.b)?.l.k });
	tulis("interaksi", "Interaksi obat", "zap", ix, `${(ds.length * (ds.length - 1)) / 2} pasangan obat${rt.length ? ` + ${rt.length} obat rutin` : ""}`, { kurang: mTxt ?? (ds.length < 1 ? "belum ada obat dari database" : p.rutin === undefined ? "obat rutin pasien belum ditanyakan" : undefined), isi: p.rutin === undefined ? "rutin" : undefined });
	tulis("makan", "Makanan dan herbal", "salad", ambil(cat("Herbal & makanan", "Makanan")), "Daftar interaksi makanan dan herbal MedPro");
	// dosis
	const dz: Temuan[] = ambil(cat("Dosis")), koma: Temuan[] = [], tanpa: string[] = [], fr: Temuan[] = [], ru: Temuan[] = ambil(cat("Sediaan", "Puyer")), du: Temuan[] = [], tDur: string[] = [];
	for (const o of los) {
		if (!o.d || o.l.rk) continue; const r = rentang(o, h), rg = regimen(o, h), nm = o.d.name, k = o.l.k; const angka = o.units !== null || o.ml !== null;
		if (!angka) continue; if (!r) { tanpa.push(nm); } else {
			const x = o.dose; if (o.unit !== r.u) koma.push({ w: "amber", t: `${nm}: satuan di resep (${o.unit}) berbeda dari satuan rujukan (${r.u}).`, k }); else { const s = salahKoma(x, r.lo, r.hi); if (s) koma.push({ w: "merah", t: `${nm} ${nf(x)} ${o.unit}: ${s}`, k, alasan: `Rujukan pasien ini ${nf(r.lo)}–${nf(r.hi)} ${r.u} per pemberian.` }); else if (x > r.hi * 1.1 && !dz.some((y) => y.k === k)) dz.push({ w: "merah", t: `${nm} ${nf(x)} ${o.unit} per pemberian di atas rentang rujukan ${nf(r.lo)}–${nf(r.hi)} ${r.u}.`, k }); else if (x < r.lo * .8) dz.push({ w: "amber", t: `${nm} ${nf(x)} ${o.unit} per pemberian di bawah rentang rujukan ${nf(r.lo)}–${nf(r.hi)} ${r.u}.`, k }); }
			if (r.hari && o.freq > 0 && o.dose * o.freq > r.hari * 1.0001 && !dz.some((y) => y.k === k && /hari/.test(y.t))) dz.push({ w: "merah", t: `${nm}: total ${nf(o.dose * o.freq)} ${o.unit} per hari melebihi maksimum rujukan ${nf(r.hari)} per hari.`, k }); if (r.hari && o.freq <= 0 && o.l.mk && o.dose * o.l.mk > r.hari * 1.0001) dz.push({ w: "merah", t: `${nm}: batas ${o.l.mk}× dalam 24 jam bisa mencapai ${nf(o.dose * o.l.mk)} ${o.unit}, melebihi maksimum rujukan ${nf(r.hari)}.`, k }); if (o.freq <= 0 && !o.l.mk) fr.push({ w: "amber", t: `${nm} bila perlu belum punya batas pemakaian dalam 24 jam.`, k }); }
		if (rg) { if (rg.freq && o.freq > rg.freq + .01) fr.push({ w: "amber", t: `${nm} ${nf(o.freq)}× sehari, rujukan ${regText(rg)}.`, k }); const inj = ["inj", "inf"].includes(o.form); if (inj && ORAL.test(rg.route) && !SUNTIK.test(rg.route)) ru.push({ w: "merah", t: `${nm}: sediaan suntik dipilih, tetapi regimen rujukannya oral.`, k }); if (!inj && SUNTIK.test(rg.route) && !ORAL.test(rg.route)) ru.push({ w: "merah", t: `${nm}: regimen rujukan ${rg.route}, sediaan yang dipilih bukan suntik.`, k }); if (rg.dur) du.push({ w: "biru", t: `${nm}: ditulis ${o.l.days} hari. Rujukan durasi: ${rg.dur}.`, k }); else tDur.push(nm); }
	}
	tulis("dosis", "Dosis dan maksimum", "gauge", dz, `Regimen database untuk ${h.c.type === "anak" ? `anak ${nf(h.c.w)} kg` : "dewasa"}`, { kurang: tanpa.length ? `${tanpa.join(", ")}: rujukan hanya berupa teks` : mTxt });
	tulis("satuan", "Satuan dan letak koma", "ruler", koma, "Dosis dibanding rentang rujukan dan satuannya", { kurang: tanpa.length ? "sebagian obat tanpa rentang angka" : undefined });
	tulis("sediaan", "Sediaan dan rute", "pill", ru, "Bentuk sediaan, rute regimen, daftar jangan digerus"); tulis("frek", "Frekuensi", "repeat", fr, "Frekuensi regimen database"); tulis("durasi", "Durasi", "calendar-days", du, "Durasi yang tercatat di regimen", { kurang: tDur.length ? `${tDur.join(", ")}: rujukan durasi tidak tercatat` : undefined });
	// pasien
	const wanita = p.sex === "P" && (h.c.ageM === null || (h.c.ageM >= 144 && h.c.ageM <= 660)), bb = toNum(p.w) > 0;
	tulis("usia", "Usia", "cake", ambil(cat("Usia", "Lansia (Beers)", "Pasien")), p.age ? `Umur ${p.age}` : "Umur pasien", p.age ? {} : { kurang: "umur belum diisi", isi: "umur" });
	tulis("bb", "Berat badan", "weight", h.c.type === "anak" && !bb && h.c.w > 0 ? [{ w: "amber", t: `Dosis anak memakai berat perkiraan ${nf(h.c.w)} kg dari umur. Timbang dan isi berat sebenarnya.` }] : ambil(cat("BB")), bb ? `Berat ${p.w} kg` : "Berat badan pasien", bb || h.c.type === "anak" ? {} : { kurang: "berat badan belum diisi", isi: "bb" });
	if (p.sex === "P" || p.preg || p.lact) { tulis("hamil", "Kehamilan", "baby", ambil(cat("Kehamilan")), p.preg ? "Pasien hamil" : "Status kehamilan", !p.preg && wanita && !p.tanyaHamil ? { kurang: "status kehamilan belum dikonfirmasi", isi: "hamil" } : { beres: p.preg ? undefined : "pasien tidak hamil" }); tulis("susu", "Menyusui", "milk", ambil(cat("Menyusui")), p.lact ? "Pasien menyusui" : "Status menyusui", !p.lact && wanita && !p.tanyaHamil ? { kurang: "status menyusui belum dikonfirmasi", isi: "hamil" } : { beres: p.lact ? undefined : "pasien tidak menyusui" }); }
	tulis("ginjal", "Fungsi ginjal", "droplets", ambil(cat("Ginjal")), h.c.cr > 0 ? `${h.c.crLbl} ${nf(h.c.cr)} mL/menit` : "Kreatinin atau eGFR", h.c.cr > 0 ? {} : { kurang: "fungsi ginjal belum diisi", isi: "ginjal" });
	const cp = kelasHati(hub, h), ht = ambil(cat("Hati")); if (cp && p.hepar) for (const o of los) { const r = hepRule(o.d?.id, cp); if (r && !ht.some((x) => x.k === o.l.k)) ht.push({ w: r.avoid ? "merah" : "amber", t: `${o.d!.name}, Child-Pugh ${cp}: ${r.t}.`, k: o.l.k }); }
	tulis("hati", "Fungsi hati", "heart-pulse", ht, cp ? `Child-Pugh ${cp}` : p.hepar === "normal" ? "Dinyatakan normal" : "Kelas Child-Pugh", cp || p.hepar === "normal" ? {} : { kurang: "fungsi hati belum diisi", isi: "hati" });
	const hx = (p.hx ?? "").toLowerCase().split(/[,;\n]+/).map((x) => x.trim()).filter((x) => x.length >= 3), ci: Temuan[] = []; for (const o of los) if (o.d) for (const x of hx) { const kata = x.split(/\s+/).filter((y) => y.length >= 4); for (const [T, w] of [[o.d.ci, "merah"], [o.d.warn, "amber"]] as [string[], Warna][]) { const c = T.find((y) => (kata.length ? kata : [x]).every((z) => y.toLowerCase().includes(z))); if (c) { ci.push({ w, t: `${o.d.name}: riwayat "${x}" cocok dengan ${w === "merah" ? "kontraindikasi" : "peringatan"} "${c}".`, k: o.l.k }); break; } } }
	tulis("kontra", "Kontraindikasi", "octagon-x", ci, hx.length ? `Pencocokan kata riwayat: ${hx.join(", ")}` : "Riwayat penyakit pasien", hx.length ? { beres: "tidak ada kata yang cocok; baca juga kontraindikasi di monografi" } : { kurang: "riwayat penyakit belum diisi", isi: "riwayat" });
	tulis("aturan", "Aturan resep", "scroll-text", ambil(cat("Narkotika", "Psikotropika", "Obat-obat tertentu", "Iter", "LASA", "High-alert", "Antibiotik", "Fornas", "Stok")), "Narkotika, LASA, high-alert, antibiotik, stok");
	const dipakai = new Set(R.flatMap((x) => x.L.map((t) => t.t))); const sisa = W0.filter((w) => !dipakai.has(w.t)); if (sisa.length) { const A = R.find((x) => x.id === "aturan")!; for (const w of sisa) A.L.push({ w: LV[w.lvl], t: `${w.cat}: ${w.t}`, k: w.k, act: w.act }); A.L.sort((a, b) => URUT[a.w] - URUT[b.w]); A.w = A.L[0].w; A.ringkas = `${A.L.length} temuan`; }
	return R;
}
export const statusBaris = (P: Periksa[], k: string): Warna => { const T = P.flatMap((x) => x.L).filter((t) => t.k === k); return T.some((t) => t.w === "merah") ? "merah" : T.some((t) => t.w === "amber") ? "amber" : "hijau"; };
export const jumlahW = (P: Periksa[]) => { const T = P.flatMap((x) => x.L); return { merah: T.filter((t) => t.w === "merah").length, amber: T.filter((t) => t.w === "amber").length, abu: P.filter((x) => x.kurang).length, bisa: P.filter((x) => !x.kurang).length, n: P.length }; };

/** Panel pemeriksaan. `keIsi` membuka isian pasien yang kurang; `keBaris` kembali ke item resep. */
export function panelAman(h: HTMLElement, L: Lapak, P: Periksa[], o: { keIsi: (x: string) => void; keBaris: (k: string) => void }) {
	h.empty(); h.addClass("mp-rs-aman"); const j = jumlahW(P), R = h.createDiv("rk"); for (const [w, n, t] of [["merah", j.merah, "peringatan penting"], ["amber", j.amber, "perlu ditinjau"], ["abu", j.abu, "data atau rujukan kurang"]] as [Warna, number, string][]) { const x = R.createDiv("is-" + w + (n ? "" : " is-nol")); x.createDiv({ cls: "n", text: String(n) }); x.createDiv({ cls: "t", text: t }); }
	h.createDiv({ cls: "cv", text: `${j.bisa} dari ${j.n} pemeriksaan dapat dilakukan dengan data yang ada. Tidak ada temuan bukan berarti resep pasti aman.` });
	const buka = new Set(P.filter((x) => x.w === "merah" || x.w === "amber").map((x) => x.id));
	for (const [w, nama] of [["merah", NAMA_W.merah], ["amber", NAMA_W.amber], ["abu", "Data tidak memadai"], ["abu", "Referensi tidak tersedia"], ["biru", NAMA_W.biru], ["hijau", NAMA_W.hijau]] as [Warna, string][]) { const G = P.filter((x) => x.w === w && (w !== "abu" || sebabAbu(x) === nama)); if (!G.length) continue; const s = h.createDiv("gr is-" + w); const hd = s.createDiv("gh"); icon(hd, nama === "Referensi tidak tersedia" ? "book-x" : IKON_W[w], 15); hd.createSpan({ text: nama });
		for (const x of G) {
			const r = s.createDiv("pk"), b = r.createEl("button", { cls: "pb", attr: { type: "button", "aria-expanded": String(buka.has(x.id)) } }); icon(b, x.ikon, 17); const t = b.createDiv("t"); t.createDiv({ cls: "n", text: x.nama }); t.createDiv({ cls: "s", text: x.ringkas }); icon(b, "chevron-down", 16).addClass("cv2"); const isi = r.createDiv("pi"); isi.toggle(buka.has(x.id)); b.onclick = () => { const on = !isi.isShown(); isi.toggle(on); b.setAttr("aria-expanded", String(on)); };
			for (const y of x.L) { const z = isi.createDiv("tm is-" + y.w); z.createEl("p", { text: y.t }); if (y.alasan) z.createDiv({ cls: "al", text: y.alasan }); if (y.src) z.createDiv({ cls: "sr", text: `Sumber: ${y.src}` }); const a = z.createDiv("ak"); if (y.k && L.dr.lines.some((l) => l.k === y.k)) btn(a, "Buka obatnya", "corner-up-left", () => o.keBaris(y.k!), "ghost", { sm: true }); for (const [t2, f] of y.act ?? []) btn(a, t2, "replace", f, "soft", { sm: true }); }
			if (x.kurang) { const z = isi.createDiv("tm is-abu"); z.createEl("p", { text: `${sebabAbu(x)}: ${x.kurang}.` }); if (x.isi) btn(z.createDiv("ak"), "Lengkapi data", "pencil-line", () => o.keIsi(x.isi!), "soft", { sm: true }); }
			isi.createDiv({ cls: "ds", text: `Dasar: ${x.dasar}.` });
		} }
	const f = h.createDiv("kt"), b = btn(f, "Sumber dan keterbatasan", "book-marked", () => dsPopover(L.hub.contentEl, b, (p) => { p.addClass("mp-9-bantu"); const s = p.createDiv("s"); s.createEl("h4", { text: "Sumber aturan" }); s.createEl("p", { text: SUMBER_OBAT }); const s2 = p.createDiv("s"); s2.createEl("h4", { text: "Keterbatasan" }); s2.createEl("p", { text: `${BATAS_OBAT} Pencocokan kontraindikasi hanya berdasarkan kata. Obat manual, jamu, dan suplemen yang tidak tercatat tidak ikut diperiksa.` }); }), "ghost", { sm: true });
}
