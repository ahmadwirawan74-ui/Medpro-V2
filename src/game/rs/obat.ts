/**
 * Jembatan resep simulasi ke basis data obat MedPro (tidak ada basis data obat kedua).
 * Bila data yang dibutuhkan belum ada, hasil pemeriksaan selalu "belum dapat diverifikasi", bukan "aman".
 */
import { DRUGS, type Drug, type Prep, type Reg } from "../../med-data";
import { amount, calc, checkIx, num, patientAlerts, searchDrugs, type Patient } from "../../med-engine";
import type { Encounter, ItemResep } from "./encounter";
import type { AturanObat, Skenario } from "./tipe";

export type { Drug, Prep, Reg };
export const TANDA_RESEP = "RESEP SIMULASI";
export const obatById = (id: string) => DRUGS.find((d) => d.id === id);
export const cariObat = (q: string, n = 14): Drug[] => (q.trim().length < 2 ? [] : searchDrugs(q, DRUGS).slice(0, n));
/** Data pasien untuk menghitung dosis. Berat hanya dipakai bila sudah ditimbang. */
export function pasienObat(e: Encounter): Patient { const p = e.sk.pasien, bb = e.k.ukur.get("bb"), tb = e.k.ukur.get("tb"); return { type: p.umur < 18 ? "anak" : "dewasa", w: bb?.sah ? bb.v[0] : 0, ageY: p.umur, ageM: 0, h: tb?.sah ? tb.v[0] : 0, sex: p.sex, scr: 0, preg: false, lact: false }; }
export const regimen = (d: Drug, pt: Patient): Reg[] => d.regs.filter((r) => r.who === pt.type);
/** Jumlah sekali pakai dalam bentuk sediaan, mis. "1 tablet". */
export const sekali = (p: Prep | undefined, dosis: number, satuan: string) => (p && dosis ? amount(p, dosis, satuan)?.main ?? `${num(dosis)} ${satuan}` : dosis ? `${num(dosis)} ${satuan}` : "");
export const satuanOf = (r: Reg | undefined) => (r?.unit ?? "mg").replace(/\/.*$/, "");
/** Jumlah yang ditulis di resep untuk tablet dan kapsul; sediaan lain ditulis per kemasan. */
export function jumlahObat(p: Prep | undefined, dosis: number, satuan: string, frek: number, lama: number): string { const a = p && dosis ? amount(p, dosis, satuan) : null; if (a?.tabs) return `${Math.ceil(a.tabs * frek * lama)} ${p!.form === "kap" ? "kapsul" : p!.form === "supp" ? "supositoria" : "tablet"}`; return "1 kemasan"; }
export function tulisSigna(r: Omit<ItemResep, "signa">): string { return `S ${r.prn ? "p.r.n. " : ""}${r.frek} dd ${r.jumlahSekali || "pakai sesuai petunjuk"}${r.aturan ? `, ${r.aturan}` : ""}${r.lama ? `, ${r.lama} hari` : ""}`; }

export type Tingkat = "bahaya" | "awas" | "cocok" | "belum";
export interface Cek { k: "alergi" | "ganda" | "interaksi" | "dosis" | "lama" | "kehamilan" | "indikasi" | "ginjal"; l: Tingkat; t: string; obat?: string }
export const NAMA_CEK: Record<Cek["k"], string> = { alergi: "Alergi", ganda: "Obat ganda", interaksi: "Interaksi", dosis: "Dosis", lama: "Lama pemakaian", kehamilan: "Kehamilan", indikasi: "Indikasi", ginjal: "Fungsi ginjal" };
const PENISILIN = /penisilin|amoksisilin|ampisilin|penicillin/i, SEFALO = /sefalosporin|cephalosporin/i;
/** Periksa seluruh resep terhadap apa yang SUDAH diketahui pemain dari anamnesis dan pemeriksaan. */
export function periksaResep(e: Encounter): Cek[] {
	const o: Cek[] = [], sk = e.sk, f = e.k.fakta, item = e.k.resep.map((r) => ({ r, d: obatById(r.obat) })).filter((x): x is { r: ItemResep; d: Drug } => !!x.d), tanyaAlergi = [...f.values()].some((x) => x.g === "alergi"), tahuObat = sk.sedang ? f.has(sk.sedang.f) : true, tanyaObat = [...f.values()].some((x) => x.g === "obat");
	const sedang = sk.sedang && tahuObat ? sk.sedang.obat.map(obatById).filter((x): x is Drug => !!x) : [];
	if (!item.length) return o;
	if (!tanyaAlergi) o.push({ k: "alergi", l: "belum", t: "Riwayat alergi belum ditanyakan. Keamanan belum dapat diverifikasi." });
	else for (const { d } of item) { const al = sk.alergi && f.has(sk.alergi.f) ? sk.alergi : null; if (al && (al.obat.includes(d.id) || al.obat.some((a) => PENISILIN.test(obatById(a)?.cls + " " + a)) && PENISILIN.test(`${d.cls} ${d.name}`))) o.push({ k: "alergi", l: "bahaya", t: `${d.name}: pasien punya riwayat ${al.t}.`, obat: d.id }); else if (al && al.obat.some((a) => PENISILIN.test(a)) && SEFALO.test(d.cls)) o.push({ k: "alergi", l: "awas", t: `${d.name}: riwayat alergi penisilin, nilai risiko reaksi silang.`, obat: d.id }); }
	if (tanyaAlergi && !o.some((c) => c.k === "alergi")) o.push({ k: "alergi", l: "cocok", t: "Tidak bertentangan dengan alergi yang disebutkan pasien." });
	if (!tanyaObat) o.push({ k: "ganda", l: "belum", t: "Obat yang sedang dipakai belum ditanyakan. Obat ganda dan interaksi belum dapat diverifikasi." });
	else if (sk.sedang && !tahuObat) o.push({ k: "ganda", l: "belum", t: "Isi obat yang sedang diminum pasien belum diketahui. Periksa bungkusnya." });
	const semua = [...item.map((x) => x.d), ...sedang], unik = [...new Map(semua.map((d) => [d.id, d])).values()];
	for (const { d } of item) if (sedang.some((s) => s.id === d.id)) o.push({ k: "ganda", l: "awas", t: `${d.name} juga ada di obat yang sedang diminum pasien. Minta hentikan salah satu agar tidak dobel.`, obat: d.id });
	const ix = checkIx(unik); for (const g of ix.dupes) if (g.drugs.some((d) => item.some((x) => x.d.id === d.id))) o.push({ k: "ganda", l: "awas", t: `Golongan sama (${g.label}): ${g.drugs.map((d) => d.name).join(" dan ")}.` });
	for (const h of ix.hits) if (item.some((x) => x.d.id === h.a.id || x.d.id === h.b.id)) o.push({ k: "interaksi", l: h.rule.sev === "kontra" || h.rule.sev === "mayor" ? "bahaya" : "awas", t: `${h.a.name} dengan ${h.b.name}: ${h.rule.eff}` });
	if (tanyaObat && tahuObat && !o.some((c) => c.k === "ganda")) o.push({ k: "ganda", l: "cocok", t: "Tidak ada obat ganda dengan obat yang diketahui." }); if (tanyaObat && tahuObat && !ix.hits.length) o.push({ k: "interaksi", l: "cocok", t: "Tidak ada interaksi yang tercatat di basis data untuk kombinasi ini." });
	const pt = pasienObat(e); for (const { r, d } of item) { o.push(...cekDosis(d, r, pt)); const a = aturanObat(sk, d.id); if (a?.maksHari && r.lama > a.maksHari) o.push({ k: "lama", l: "awas", t: `${d.name}: ${r.lama} hari melebihi batas ${a.maksHari} hari.`, obat: d.id }); for (const w of patientAlerts(d, pt)) if (w.lvl !== "blue") o.push({ k: "indikasi", l: w.lvl === "red" ? "bahaya" : "awas", t: `${d.name}: ${w.t}`, obat: d.id }); }
	if (sk.pasien.sex === "P" && sk.pasien.umur >= 12 && sk.pasien.umur <= 50) { const ada = [...f.keys()].some((x) => x.startsWith("f.hamil")); o.push(ada ? { k: "kehamilan", l: "cocok", t: "Kemungkinan hamil sudah ditanyakan." } : { k: "kehamilan", l: "belum", t: "Kemungkinan hamil belum ditanyakan. Belum dapat diverifikasi." }); }
	return o;
}
function cekDosis(d: Drug, r: ItemResep, pt: Patient): Cek[] {
	const R = regimen(d, pt), h = R.filter((x) => x.kind !== "text" && x.route.toLowerCase().startsWith(r.rute.toLowerCase().slice(0, 4))).map((x) => ({ x, c: calc(x, pt) })).filter((x) => x.c.ok && x.c.lo && x.c.hi); if (!h.length) return [{ k: "dosis", l: "belum", t: `${d.name}: dosis angka tidak tersedia di basis data, ikuti petunjuk pemakaian.`, obat: d.id }];
	const lo = Math.min(...h.map((x) => x.c.lo!.per)), hi = Math.max(...h.map((x) => x.c.hi!.per)), hari = r.dosis * r.frek, maks = Math.max(...h.map((x) => x.x.maxDay ?? 0)), u = r.satuan;
	if (maks && hari > maks) return [{ k: "dosis", l: "bahaya", t: `${d.name}: ${num(hari)} ${u}/hari melewati batas ${num(maks)} ${u}/hari.`, obat: d.id }]; if (r.dosis > hi * 1.05) return [{ k: "dosis", l: "bahaya", t: `${d.name}: ${num(r.dosis)} ${u} sekali minum di atas kisaran ${num(lo)}–${num(hi)} ${u}.`, obat: d.id }];
	if (r.dosis < lo * 0.95) return [{ k: "dosis", l: "awas", t: `${d.name}: ${num(r.dosis)} ${u} sekali minum di bawah kisaran ${num(lo)}–${num(hi)} ${u}.`, obat: d.id }]; const f = Math.max(...h.map((x) => x.x.freq ?? 0)); if (f && r.frek > f + 2) return [{ k: "dosis", l: "awas", t: `${d.name}: ${r.frek} kali sehari lebih sering dari anjuran ${f} kali.`, obat: d.id }];
	return [{ k: "dosis", l: "cocok", t: `${d.name}: ${num(r.dosis)} ${u} × ${r.frek} sesuai kisaran basis data MedPro.`, obat: d.id }];
}
/** Aturan skenario untuk satu obat; bila tidak disebut satu per satu, dipakai aturan golongannya ("kat:antibiotik"). */
export function aturanObat(sk: Skenario, id: string): AturanObat | undefined { const a = sk.obat.find((x) => x.id === id); if (a) return a; const d = obatById(id); if (!d) return undefined; return sk.obat.find((x) => x.id === "kat:" + d.cat || (x.id === "kat:steroid" && /kortikosteroid|glukokortikoid/i.test(d.cls))); }
