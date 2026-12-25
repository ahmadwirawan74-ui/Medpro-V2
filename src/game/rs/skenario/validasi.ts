/** Pemeriksa skenario. Kasus yang salah susun ditolak sebelum bisa dimainkan. */
import { Encounter } from "../encounter";
import { NAMA_PN, penuhi } from "../nilai";
import { obatById } from "../obat";
import { KAMUS, NAMA_AKSI, NAMA_ST, TEMUAN } from "../temuan";
import { dxById } from "../dx";
import type { Skenario, Syarat } from "../tipe";

export function periksaSkenario(s: Skenario): string[] {
	const o: string[] = [], id = new Set<string>(), unik = (x: string, di: string) => { if (id.has(x)) o.push(`${di}: id ganda ${x}`); id.add(x); };
	const fakta = new Set<string>(), Q = new Set(s.tanya.map((t) => t.id));
	for (const t of s.tanya) { unik(t.id, "tanya"); if (!t.d.trim() || !(Array.isArray(t.j) ? t.j : [t.j]).every((x) => x.trim())) o.push(`tanya ${t.id}: kalimat kosong`); if (t.buka && !Q.has(t.buka)) o.push(`tanya ${t.id}: induk ${t.buka} tidak ada`); if (!t.k.trim()) o.push(`tanya ${t.id}: kata kunci kosong`); for (const f of t.f ?? []) { if (fakta.has(f.id)) o.push(`fakta ganda ${f.id}`); fakta.add(f.id); } }
	for (const k of s.sikap) { unik(k.id, "sikap"); for (const f of k.f ?? []) fakta.add(f.id); } for (const g of ["salam", "identitas", "izin"]) if (!s.cuplikan && !s.sikap.some((x) => x.g === g)) o.push(`sikap ${g} belum ada`);
	for (const x of s.kejutan) { unik(x.id, "kejutan"); if (!x.pil.length) o.push(`kejutan ${x.id}: tanpa pilihan`); if (x.sebelum && !NAMA_AKSI[x.sebelum]) o.push(`kejutan ${x.id}: aksi ${x.sebelum} tidak dikenal`); if (!s.cuplikan && !x.pil.some((p) => p.hasil === "tepat")) o.push(`kejutan ${x.id}: tidak ada tanggapan yang tepat`); }
	for (const st of s.stasiun) if (!NAMA_ST[st]) o.push(`stasiun ${st} tidak dikenal`); for (const [k, v] of Object.entries(s.px)) { const d = TEMUAN.get(k); if (!d) o.push(`temuan ${k} tidak dikenal`); else if (!d.p[v]) o.push(`temuan ${k}: nilai ${v} tidak dikenal`); else if (!s.stasiun.includes(d.st)) o.push(`temuan ${k}: stasiun ${d.st} tidak dibuka`); }
	for (const d of KAMUS) for (const p of d.perlu) for (const a of p.split("|")) if (!NAMA_AKSI[a]) o.push(`kamus ${d.id}: aksi ${a} tidak dikenal`);
	const t = s.ttv; if (!(t.sis > t.dia && t.nadi > 0 && t.rr > 0 && t.spo2 <= 100 && t.suhu > 30 && t.suhu < 43)) o.push("tanda vital tidak masuk akal");
	for (const d of [...s.dx.tepat, ...s.dx.sebagian, ...s.logika.map((l) => l.dx)]) if (!dxById(d)) o.push(`diagnosis ${d} tidak ada di basis data MedPro`); if (!s.dx.tepat.length) o.push("diagnosis tepat belum diisi");
	const bukti = (b: string) => { const [a, v] = b.split("="); if (a.startsWith("f.")) return fakta.has(a); if (a.startsWith("px.")) return !!TEMUAN.get(a) && (!v || !!TEMUAN.get(a)!.p[v]); return a.startsWith("ttv.") || a.startsWith("pn."); };
	for (const l of s.logika) for (const b of [...l.dukung, ...l.lemah]) if (!bukti(b)) o.push(`logika ${l.dx}: bukti ${b} tidak ada`);
	for (const p of s.penunjang) { unik(p.id, "penunjang"); if (!NAMA_PN[p.id]) o.push(`penunjang ${p.id} tidak dikenal`); if (!p.hasil.length) o.push(`penunjang ${p.id}: hasil kosong (jangan mengarang saat bermain)`); }
	for (const a of s.obat) if (!a.id.startsWith("kat:") && !obatById(a.id)) o.push(`obat ${a.id} tidak ada di basis data MedPro`); for (const g of [s.sedang, s.alergi]) if (g) { if (!fakta.has(g.f)) o.push(`fakta ${g.f} tidak ada`); for (const a of g.obat) if (!obatById(a)) o.push(`obat ${a} tidak ada di basis data MedPro`); }
	for (const e of s.edukasi) unik(e.id, "edukasi"); for (const b of s.teach) if (!s.edukasi.some((e) => e.id === b.ed)) o.push(`teach ${b.id}: topik ${b.ed} tidak ada`); if (!s.cuplikan && !s.dispo.some((d) => d.ok)) o.push("tidak ada pemulangan yang tepat");
	const e = new Encounter(s), jalan = (x: Syarat): void => { if (typeof x === "string") { try { penuhi(x, e); } catch (q) { o.push(String((q as Error).message)); } const [j, a] = [x.slice(0, x.indexOf(":")), x.slice(x.indexOf(":") + 1)]; for (const y of a.split("|").filter(Boolean)) { const z = y.split("=")[0]; if (j === "tanya" && !Q.has(z)) o.push(`butir: pertanyaan ${z} tidak ada`); if (["catat", "benar", "takdapat"].includes(j) && !TEMUAN.has(z)) o.push(`butir: temuan ${z} tidak ada`); if (j === "edu" && !s.edukasi.some((q) => q.id === z)) o.push(`butir: edukasi ${z} tidak ada`); if (j === "tx" && !s.tindakan.some((q) => q.id === z)) o.push(`butir: tindakan ${z} tidak ada`); if (j === "kejutan" && !s.kejutan.some((q) => q.id === z)) o.push(`butir: kejutan ${z} tidak ada`); if (j === "teach" && !s.teach.some((q) => q.id === z)) o.push(`butir: teach ${z} tidak ada`); if (j === "sikap" && !s.sikap.some((q) => q.id === z)) o.push(`butir: sikap ${z} tidak ada`); } } else if ("semua" in x) x.semua.forEach(jalan); else if ("satu" in x) x.satu.forEach(jalan); else if ("bukan" in x) jalan(x.bukan); else x.bagian.forEach(jalan); };
	for (const b of s.butir) { unik(b.id, "butir"); jalan(b.s); for (const r of b.ref ?? []) if (!s.sumber.some((q) => q.n === r)) o.push(`butir ${b.id}: sumber ${r} tidak ada`); }
	if (s.status === "ditinjau" && (!s.peninjau || !s.tanggalTinjau)) o.push("status ditinjau tanpa nama peninjau dan tanggal"); if (!s.cuplikan && !s.sumber.length) o.push("sumber belum ditulis"); return o;
}
