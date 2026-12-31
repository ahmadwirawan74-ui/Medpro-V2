/**
 * MedPro 10.1 — satu alur resep dari memilih pasien sampai menyimpan, dan penjaga agar angka pasien di resep tidak tertinggal dari rekamnya.
 * Urutannya hanya penunjuk: dokter bebas melompat. Tidak ada langkah yang mengisi obat, dosis, atau pengesahan dengan sendirinya.
 */
import type { HubView } from "../hub-view";
import { cppt, noAllergy } from "../med-cppt";
import { patientAge } from "../f-common";
import { nrm } from "../med-ui";
import { lamaTeks, nilaiP, teksNilai } from "../padu/pasien";
import { rxs, sv, toNum, type Draft } from "../rx-pro";
import { btn, icon } from "../ui/kit8";
import { jumlahW, type Periksa } from "./aman";
import { ditinjau, type Hasil, type Lapak } from "./keadaan";
import { gbr } from "../ui/gbr";
type DrafA = Draft & { /** perbedaan yang sudah dilihat dan sengaja dipertahankan */ tetap?: Record<string, string> };
export interface BedaR { k: "bb" | "cr" | "alergi" | "umur"; n: string; resep: string; rekam: string; ket: string; penting: boolean; pakai: () => void }
const umurTeks = (h: HubView, pid: string) => { const p = cppt(h).patients.find((x) => x.id === pid), a = p ? patientAge(p) : null; return a ? (a.m < 24 ? `${a.m} bulan` : `${a.y} tahun`) : ""; };
/** Data pasien di draf yang tidak lagi sama dengan rekamnya. Perbedaan yang sudah diputuskan tidak ditanyakan lagi sampai rekamnya berubah lagi. */
export function bedaResep(h: HubView, dr0: Draft): BedaR[] {
	const dr = dr0 as DrafA, p = dr.pid ? cppt(h).patients.find((x) => x.id === dr.pid) : undefined, q = dr.pt, L: BedaR[] = []; if (!p) return L; const add = (x: BedaR) => { if (dr.tetap?.[x.k] !== x.rekam) L.push(x); };
	const w = nilaiP(h, p.id, "bb"); if (w?.f.a) { const a = toNum(q.w); if (!(a > 0) || Math.abs(a - w.f.a) > .049) add({ k: "bb", n: "Berat badan", resep: a > 0 ? `${q.w} kg` : "belum diisi", rekam: teksNilai(w.f), ket: `${w.f.src.t}, ${lamaTeks(w.f.at)}${w.lama ? `. ${w.lama}` : ""}`, penting: a > 0, pakai: () => { q.w = String(w.f.a).replace(".", ","); } }); }
	const c = nilaiP(h, p.id, "lab:cr"); if (c?.f.a) { const a = toNum(q.scr); if (!(a > 0) || Math.abs(a - c.f.a) > .009) add({ k: "cr", n: "Kreatinin", resep: a > 0 ? `${q.scr} mg/dL` : "belum diisi", rekam: teksNilai(c.f), ket: `${c.f.src.t}, ${lamaTeks(c.f.at)}`, penting: a > 0, pakai: () => { q.scr = String(c.f.a); q.egfr = ""; } }); }
	const al = p.allergy?.trim() ?? ""; if (al && nrm(al) !== nrm(q.allergy ?? "") && !(noAllergy(al) && noAllergy(q.allergy ?? ""))) add({ k: "alergi", n: "Alergi", resep: q.allergy?.trim() || "belum ditanyakan", rekam: al, ket: "identitas pasien", penting: !noAllergy(al), pakai: () => { q.allergy = noAllergy(al) ? "tidak ada" : al; } });
	const u = umurTeks(h, p.id); if (u && q.age && q.age !== u) add({ k: "umur", n: "Umur", resep: q.age, rekam: u, ket: "tanggal lahir pasien", penting: false, pakai: () => { q.age = u; } }); return L;
}
/** Draf yang belum berisi obat selalu memakai data pasien yang paling baru. Draf yang sudah berisi obat tidak pernah diubah tanpa diminta. */
export function segarkanDraf(h: HubView, dr: Draft): boolean { if (dr.lines.length) return false; const L = bedaResep(h, dr); for (const x of L) x.pakai(); return L.length > 0; }
/** Pita di atas resep selama ada data yang berbeda. */
export function pitaBeda(h: HubView, el: HTMLElement, dr0: Draft, usai: () => void) {
	const dr = dr0 as DrafA, L = bedaResep(h, dr); if (!L.length) return; const w = el.createDiv({ cls: "mp-pd-pt mp-rs-bd" + (L.some((x) => x.penting) ? "" : " is-info"), attr: { role: "status" } }); icon(w, "git-compare-arrows", 19); const t = w.createDiv("t"); t.createEl("b", { text: "Data pasien di resep ini berbeda dari rekamnya" }); for (const x of L) t.createSpan({ text: `${x.n}: di resep ${x.resep}, di rekam ${x.rekam} (${x.ket})` });
	const a = w.createDiv("a"); btn(a, "Pakai data rekam", "refresh-cw", () => { for (const x of L) x.pakai(); sv(h); usai(); }, "primary", { sm: true, title: "Dosis otomatis dihitung ulang. Dosis yang ditulis sendiri tetap." }); btn(a, "Pertahankan", "", () => { dr.tetap = { ...(dr.tetap ?? {}), ...Object.fromEntries(L.map((x) => [x.k, x.rekam])) }; sv(h); usai(); }, "ghost", { sm: true });
}
type St = "ok" | "isi" | "awas" | "bahaya" | "nanti"; export interface LangkahR { id: string; t: string; s: string; st: St }
/** Keadaan tiap langkah, dibaca dari isi resep yang sebenarnya. */
export function langkah(h: HubView, L: Lapak, H: Hasil, P: Periksa[]): LangkahR[] {
	const dr = L.dr, q = dr.pt, n = dr.lines.length, j = jumlahW(P), kur = [!q.age && "umur", H.c.type === "anak" && !(toNum(q.w) > 0) && "berat", !q.allergy.trim() && "alergi"].filter(Boolean) as string[], ada = !!(q.name || q.kode || q.age), kosong = H.los.filter((o) => !o.l.name?.trim() || (o.units === null && o.ml === null && !(o.dose > 0))).length, sah = ditinjau(h, H), txt = JSON.stringify(H.los.map((o) => [o.l.d ?? o.l.name, o.l.auto ? o.dose : o.l.dose, o.l.auto ? o.unit : o.l.unit, o.l.auto ? o.freq : o.l.freq, o.l.days])), hs = n ? rxs(h).hist.find((x) => x.pid === dr.pid && x.t > Date.now() - 864e5 && x.lines.length === n && JSON.stringify(x.lines.map((l) => [l.d ?? l.name, l.dose, l.unit, l.freq, l.days])) === txt) : undefined;
	return [
		{ id: "pasien", t: "Pasien", s: !ada ? "pilih atau isi" : kur.length ? `belum: ${kur.join(", ")}` : "lengkap", st: !ada ? "nanti" : kur.length ? "isi" : "ok" }, { id: "dx", t: "Diagnosis", s: dr.dx ? dr.dx.replace(/\s*[(,].*$/, "") : "belum dipilih", st: dr.dx ? "ok" : "nanti" },
		{ id: "obat", t: "Obat dan dosis", s: !n ? "cari obat" : kosong ? `${kosong} belum lengkap` : `${n} obat`, st: !n ? "nanti" : kosong ? "isi" : "ok" }, { id: "aman", t: "Pemeriksaan", s: !n ? "sesudah ada obat" : j.merah ? `${j.merah} peringatan penting` : j.amber ? `${j.amber} perlu ditinjau` : j.abu ? `${j.abu} data kurang` : "tidak ada temuan", st: !n ? "nanti" : j.merah ? "bahaya" : j.amber ? "awas" : j.abu ? "isi" : "ok" },
		{ id: "lembar", t: "Pratinjau", s: n ? "lihat lembar" : "kosong", st: n ? "isi" : "nanti" }, { id: "sah", t: "Tinjauan", s: sah ? "sudah Anda tinjau" : "belum ditinjau", st: sah ? "ok" : "nanti" }, { id: "simpan", t: "Simpan", s: hs ? `tersimpan ${lamaTeks(hs.t)}` : "atau ekspor", st: hs ? "ok" : "nanti" }];
}
const IK: Record<St, string> = { ok: "check", isi: "", awas: "triangle-alert", bahaya: "octagon-alert", nanti: "" };
const GB: Record<string, string> = { pasien: "user", dx: "target", obat: "farmasi", aman: "shield", lembar: "dokumen", sah: "checklist", simpan: "folder" };
/** Bilah langkah di atas lembar kerja. */
export function bilahLangkah(w: HTMLElement, L: LangkahR[], ke: (id: string) => void) { w.empty(); w.addClass("mp-rs-lk"); w.setAttrs({ role: "navigation", "aria-label": "Langkah menulis resep" }); L.forEach((x, i) => { const b = w.createEl("button", { cls: `is-${x.st}`, attr: { type: "button", "data-l": x.id, "aria-label": `Langkah ${i + 1}, ${x.t}: ${x.s}` } }), n = b.createSpan("n"); gbr(n, GB[x.id] ?? "dokumen", 30); const q = n.createSpan("q"); if (IK[x.st]) icon(q, IK[x.st], 11); else q.setText(String(i + 1)); const t = b.createSpan("t"); t.createSpan({ text: x.t }); t.createEl("small", { text: x.s }); b.onclick = () => ke(x.id); }); }
