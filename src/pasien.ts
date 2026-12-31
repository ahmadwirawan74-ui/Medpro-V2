/**
 * MedPro 4.0 — Rekam pasien terpadu.
 * Satu profil per pasien yang menyatukan CPPT (SOAP & TTV), kunjungan IGD/Poli, resep, lab, foto klinis, tugas jaga,
 * dan surat — lengkap dengan garis waktu, daftar masalah, obat aktif, dan skor klinis yang terhitung otomatis dari
 * data yang sudah tercatat (NEWS2, qSOFA, SIRS, CURB-65, indeks syok, MAP, eGFR CKD-EPI 2021, CrCl Cockcroft-Gault, IMT).
 */
import type { HubView } from "./hub-view";
import { CpptNote, CpptPatient, cppt, cpptOpenPatient, noAllergy } from "./med-cppt";
import { patientAge } from "./f-common";
import { ks, news2, pews } from "./klinik";
import { igdOpen } from "./igd";
import { rxs } from "./rx-pro";
import { LABP, flag, labsOf, labTrenFor } from "./f-labtren";
import { photosOf } from "./f-foto";
import { jaga } from "./med-jaga";
import { ckdEpi, crcl } from "./med-engine";
import { store } from "./kit";
import { alur, NAMA_DOK } from "./alur/inti";
import { bukaSusul } from "./alur/ui";
import { alatIP } from "./instruments/core/daftar";
import { riwayat as hasilAlat } from "./instruments/core/simpan";
import { bukaHasilAlat } from "./padu/buka";
import { renderDaftar } from "./padu/daftar";
import { faktaP } from "./padu/pasien";
import { keRuang, renderRuang } from "./padu/ruang";
import { angkaP, setVital } from "./padu/vital";
import { penunjukPasien } from "./shell/state";

export interface PS { pid: string; q: string; tab: string; tf: string; filt: string }
export const ps = (hub: HubView) => store<PS>(hub, "pasien", () => ({ pid: "", q: "", tab: "ring", tf: "semua", filt: "aktif" }));
const num = (x?: string) => { const n = parseFloat(String(x ?? "").replace(",", ".")); return isFinite(n) ? n : NaN; };
const fmt = (n: number, d = 1) => (isFinite(n) ? n.toLocaleString("id-ID", { maximumFractionDigits: d }) : "–");
const dt = (t: number) => new Date(t).toLocaleString("id-ID", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Buka ruang satu pasien, atau daftar pasien bila `pid` kosong. */
export function openPasien(hub: HubView, pid = "") { if (pid) { keRuang(hub, pid); return; } ps(hub).pid = ""; if (hub.page === "mpasien") hub.renderPage(); else hub.navigate("mpasien"); }
/** Pasien aktif berganti dari halaman lain: ruang yang terbuka ikut pindah, tidak pernah tertinggal di pasien lama. */
penunjukPasien("pasien", (h, pid) => { const s = ps(h); if (s.pid && s.pid !== pid) s.pid = pid; });

// ------------------------------------------------------------------ data terkumpul
export interface Ev { t: number; k: "cppt" | "igd" | "poli" | "rx" | "lab" | "foto" | "tugas" | "hasil" | "dok" | "alat" | "tindakan" | "ubah" | "vital"; title: string; sub: string; on?: () => void }
const notesOf = (hub: HubView, pid: string) => cppt(hub).notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
export function events(hub: HubView, pt: CpptPatient): Ev[] {
	const out: Ev[] = [];
	for (const n of notesOf(hub, pt.id)) out.push({ t: n.t, k: "cppt", title: n.dx.map((d) => d.name).join("; ") || n.a.split("\n")[0] || "Catatan SOAP", sub: [n.s && `S: ${n.s}`, vitLine(n)].filter(Boolean).join(" · ").slice(0, 180), on: () => cpptOpenPatient(hub, pt.id) });
	for (const v of ks(hub).visits.filter((x) => x.pid === pt.id)) out.push({ t: v.t, k: v.unit === "igd" ? "igd" : "poli", title: `${v.unit === "igd" ? "IGD" : "Poli"}: ${v.cc || "kunjungan"}`, sub: [v.dx.map((d) => d.name).join("; "), v.dispo ? `Disposisi: ${v.dispo.k}` : v.status].filter(Boolean).join(" · "), on: () => (v.unit === "igd" ? igdOpen(hub, { tab: "pasien" }) : hub.navigate("mpoli")) });
	for (const h of rxs(hub).hist.filter((x) => x.pid === pt.id)) out.push({ t: h.t, k: "rx", title: `Resep${h.dx ? ": " + h.dx : ""}`, sub: h.lines.map((l) => (l as { name?: string }).name ?? "").filter(Boolean).join(", ").slice(0, 160) || h.txt.split("\n").slice(0, 2).join(" ").slice(0, 160) });
	for (const e of labsOf(hub, pt.id)) { const ab = Object.entries(e.v).map(([k, v]) => { const p = LABP.find((x) => x.k === k); if (!p) return ""; const f = flag(p, v, pt.sex); return `${p.l} ${fmt(v, p.d ?? 1)}${f ? " " + f : ""}`; }).filter(Boolean); out.push({ t: e.t, k: "lab", title: `Lab (${ab.length} pemeriksaan)`, sub: ab.join(" · ").slice(0, 180), on: () => labTrenFor(hub, pt.id) }); }
	for (const f of photosOf(hub, pt.id)) out.push({ t: f.t, k: "foto", title: `Foto: ${f.label || f.kind}`, sub: f.kind });
	for (const t of jaga(hub.plugin).tasks.filter((x) => x.pid === pt.id)) out.push({ t: t.doneAt ?? t.t, k: "tugas", title: `${t.done ? "✓ " : ""}${t.text}`, sub: t.done ? "selesai" : "belum selesai" });
	// 10.1: hasil lain, dokumen, alat pemeriksaan, tindakan, dan koreksi data ikut di linimasa yang sama
	for (const s of alur(hub).susul) if (s.pid === pt.id) for (const r of s.hasil) out.push({ t: r.ada, k: "hasil", title: `${s.t}${r.j === "koreksi" ? " (dikoreksi)" : r.j === "parsial" ? " (sementara)" : ""}`, sub: r.v.slice(0, 180), on: () => bukaSusul(hub, s.id, () => hub.renderPage()) });
	for (const d of alur(hub).dok) if (d.pid === pt.id && d.fin) out.push({ t: d.fin.t, k: "dok", title: `${NAMA_DOK[d.j]} disahkan`, sub: `oleh ${d.fin.oleh}`, on: () => keRuang(hub, pt.id, "dok", d.id) });
	for (const r of hasilAlat(hub, { pid: pt.id })) { const n = r.N.find((x) => x.utama && x.v !== null) ?? r.N.find((x) => x.v !== null); out.push({ t: r.t, k: "alat", title: alatIP(r.alat)?.t ?? r.alat, sub: n ? `${n.l} ${typeof n.v === "number" ? fmt(n.v, n.d ?? 1) : n.v}${n.u ? ` ${n.u}` : ""}` : "", on: () => bukaHasilAlat(hub, r.alat, r.id) }); }
	for (const f of faktaP(hub, pt.id)) { if (f.k === "tindakan") out.push({ t: f.at, k: "tindakan", title: f.v, sub: f.oleh }); else if (f.ganti && f.src.t === "Koreksi") out.push({ t: f.ada, k: "ubah", title: `${f.n} dikoreksi menjadi ${f.v}${f.u ? ` ${f.u}` : ""}`, sub: f.alasan ?? "" }); }
	const G = new Map<number, string[]>(); for (const f of alur(hub).fakta) if (f.pid === pt.id && f.src.j === "manual" && !f.ganti && f.k !== "tindakan") { const m = Math.floor(f.at / 6e5) * 6e5; G.set(m, [...(G.get(m) ?? []), `${f.n} ${f.v}${f.u ? (f.u.startsWith("/") ? f.u : ` ${f.u}`) : ""}`]); } for (const [t, L] of G) out.push({ t, k: "vital", title: "Pengukuran", sub: L.join(", ") });
	for (const v of ks(hub).visits) if (v.pid === pt.id) for (const x of v.procs) out.push({ t: x.t, k: "tindakan", title: x.name, sub: x.icd9 ? `ICD-9 ${x.icd9}` : "" });
	return out.sort((a, b) => b.t - a.t);
}
function vitLine(n: CpptNote) { const v = n.vit ?? {}; return [v.td && `TD ${v.td}`, v.n && `N ${v.n}`, v.rr && `RR ${v.rr}`, v.t && `S ${v.t}`, v.spo2 && `SpO₂ ${v.spo2}`].filter(Boolean).join(" "); }

// ------------------------------------------------------------------ skor otomatis
export interface Score { k: string; name: string; val: string; cat: string; tone: "green" | "amber" | "red" | "slate"; miss: string[]; why: string[]; /** waktu data yang dipakai */ t?: number }
/**
 * Skor dari angka yang sudah tercatat. 10.1: tanda vital diambil dari satu pemeriksaan yang sama (CPPT, IGD, atau poli), berat dan lab mengikuti nilai yang berlaku
 * termasuk koreksinya, dan pasien di bawah 16 tahun memakai PEWS karena NEWS2, qSOFA, SIRS dewasa, dan CURB-65 tidak berlaku untuk anak.
 */
export function autoScores(hub: HubView, pt: CpptPatient): Score[] {
	const vs = setVital(hub, pt.id)[0], v = vs?.k; const sbp = num(v?.td?.split("/")[0]), dbp = num(v?.td?.split("/")[1]), hr = v?.n ?? NaN, rr = v?.rr ?? NaN, tmp = v?.s ?? NaN, spo2 = v?.spo2 ?? NaN, gcs = v?.gcs ?? NaN;
	const a = patientAge(pt); const age = a ? a.y : NaN, anak = isFinite(age) && age < 16, sex = pt.sex === "P" ? "P" : pt.sex === "L" ? "L" : "";
	const w = angkaP(hub, pt.id, "bb")?.v ?? NaN; const cr = angkaP(hub, pt.id, "lab:cr"), ur = angkaP(hub, pt.id, "lab:ur"), leu = angkaP(hub, pt.id, "lab:leu"), lak = angkaP(hub, pt.id, "lab:lak");
	const out: Score[] = [], t = vs?.t;
	const has = (...x: number[]) => x.every((y) => isFinite(y));
	if (v && (has(rr) || has(hr) || has(sbp))) {
		if (anak) { const e = pews(v, age); out.push({ k: "pews", name: "PEWS", val: String(e.score), cat: e.label, tone: e.tone, miss: [!has(rr) && "RR", !has(hr) && "nadi", !has(gcs) && !v.avpu && "kesadaran"].filter(Boolean) as string[], why: [`Dari tanda vital ${dt(vs!.t)}, ${vs!.src}`], t }); }
		else { const e = news2(v); out.push({ k: "news2", name: "NEWS2", val: String(e.score), cat: e.score >= 7 ? "Risiko tinggi, respons darurat" : e.score >= 5 || e.any3 ? "Risiko sedang, nilai segera" : "Risiko rendah", tone: e.score >= 7 ? "red" : e.score >= 5 || e.any3 ? "amber" : "green", miss: [!has(spo2) && "SpO₂", !has(tmp) && "suhu", !has(gcs) && !v.avpu && "kesadaran"].filter(Boolean) as string[], why: [`Dari tanda vital ${dt(vs!.t)}, ${vs!.src}`], t }); }
	}
	if (!anak) {
		{ const m: string[] = []; let s = 0; const why: string[] = [];
			if (has(rr)) { if (rr >= 22) { s++; why.push(`RR ${rr} ≥ 22`); } } else m.push("RR");
			if (has(sbp)) { if (sbp <= 100) { s++; why.push(`TD sistolik ${sbp} ≤ 100`); } } else m.push("TD");
			if (has(gcs)) { if (gcs < 15) { s++; why.push(`GCS ${gcs} < 15`); } } else m.push("GCS");
			if (m.length < 3) out.push({ k: "qsofa", name: "qSOFA", val: `${s}/3`, cat: s >= 2 ? "Risiko luaran buruk pada infeksi, nilai SOFA dan laktat" : "Tidak memenuhi (≥ 2)", tone: s >= 2 ? "red" : s === 1 ? "amber" : "green", miss: m, why, t }); }
		{ const m: string[] = []; let s = 0; const why: string[] = [];
			if (has(tmp)) { if (tmp > 38 || tmp < 36) { s++; why.push(`Suhu ${fmt(tmp)}`); } } else m.push("suhu");
			if (has(hr)) { if (hr > 90) { s++; why.push(`Nadi ${hr} > 90`); } } else m.push("nadi");
			if (has(rr)) { if (rr > 20) { s++; why.push(`RR ${rr} > 20`); } } else m.push("RR");
			if (leu) { if (leu.v > 12 || leu.v < 4) { s++; why.push(`Leukosit ${fmt(leu.v)}`); } } else m.push("leukosit");
			if (m.length < 4) out.push({ k: "sirs", name: "SIRS", val: `${s}/4`, cat: s >= 2 ? "Memenuhi kriteria SIRS" : "Tidak memenuhi", tone: s >= 2 ? "amber" : "green", miss: m, why, t }); }
		if (isFinite(age) && (has(rr) || has(sbp))) { const m: string[] = []; let s = 0; const why: string[] = [];
			if (has(gcs)) { if (gcs < 15) { s++; why.push("Konfusi (GCS < 15)"); } } else m.push("kesadaran");
			if (ur) { const bun = ur.v / 2.14; if (bun > 19) { s++; why.push(`BUN ${fmt(bun)} mg/dL (> 19; dari ureum ${fmt(ur.v, 0)})`); } } else m.push("ureum");
			if (has(rr)) { if (rr >= 30) { s++; why.push(`RR ${rr} ≥ 30`); } } else m.push("RR");
			if (has(sbp)) { if (sbp < 90 || (has(dbp) && dbp <= 60)) { s++; why.push(`TD ${v!.td}`); } } else m.push("TD");
			if (age >= 65) { s++; why.push(`Usia ${age} ≥ 65`); }
			out.push({ k: "curb", name: "CURB-65 (pneumonia)", val: `${s}/5`, cat: s >= 3 ? "Berat, rawat inap dan pertimbangkan ICU" : s === 2 ? "Sedang, rawat inap singkat atau pengawasan ketat" : "Ringan, dapat rawat jalan", tone: s >= 3 ? "red" : s === 2 ? "amber" : "green", miss: m, why, t }); }
		if (has(hr, sbp)) { const si = hr / sbp; out.push({ k: "si", name: "Indeks syok", val: fmt(si, 2), cat: si >= 1 ? "Tinggi, curigai syok atau perdarahan" : si >= 0.7 ? "Batas atas" : "Normal", tone: si >= 1 ? "red" : si >= 0.7 ? "amber" : "green", miss: [], why: [`Nadi ${hr} ÷ TD sistolik ${sbp}`], t }); }
	}
	if (has(sbp, dbp)) { const map = (sbp + 2 * dbp) / 3; out.push({ k: "map", name: "MAP", val: `${fmt(map, 0)} mmHg`, cat: anak ? "Bandingkan dengan batas menurut umur" : map < 65 ? "Rendah (< 65), perfusi organ terancam" : "Adekuat", tone: anak ? "slate" : map < 65 ? "red" : "green", miss: [], why: [`(TD sistolik + 2 × diastolik) ÷ 3`], t }); }
	if (lak) out.push({ k: "lak", name: "Laktat", val: `${fmt(lak.v)} mmol/L`, cat: lak.v >= 4 ? "Sangat tinggi, resusitasi agresif" : lak.v >= 2 ? "Meningkat, hipoperfusi?" : "Normal", tone: lak.v >= 4 ? "red" : lak.v >= 2 ? "amber" : "green", miss: [], why: [dt(lak.t)], t: lak.t });
	if (cr && isFinite(age) && age >= 18) {
		if (!sex) out.push({ k: "egfr", name: "eGFR CKD-EPI 2021", val: "–", cat: "Jenis kelamin belum diisi", tone: "slate", miss: ["jenis kelamin"], why: [], t: cr.t });
		else {
			const e = ckdEpi(cr.v, age, sex);
			out.push({ k: "egfr", name: "eGFR CKD-EPI 2021", val: `${fmt(e, 0)}`, cat: e < 15 ? "G5, gagal ginjal" : e < 30 ? "G4, berat" : e < 45 ? "G3b" : e < 60 ? "G3a" : e < 90 ? "G2" : "G1, normal", tone: e < 30 ? "red" : e < 60 ? "amber" : "green", miss: [], why: [`Kreatinin ${fmt(cr.v, 2)} mg/dL (${dt(cr.t)})`], t: cr.t });
			if (isFinite(w)) { const c = crcl(age, w, cr.v, sex); out.push({ k: "crcl", name: "CrCl Cockcroft-Gault", val: `${fmt(c, 0)} mL/mnt`, cat: c < 30 ? "Sesuaikan dosis banyak obat" : c < 60 ? "Periksa penyesuaian dosis" : "Normal", tone: c < 30 ? "red" : c < 60 ? "amber" : "green", miss: [], why: [`BB ${fmt(w)} kg, usia ${age}`], t: cr.t }); }
		}
	}
	if (isFinite(w) && isFinite(age) && age >= 18) { const h = angkaP(hub, pt.id, "tb")?.v ?? NaN; if (isFinite(h) && h > 50) { const b = w / Math.pow(h / 100, 2); out.push({ k: "bmi", name: "IMT", val: fmt(b), cat: b < 18.5 ? "Berat badan kurang" : b < 23 ? "Normal (Asia)" : b < 25 ? "Berisiko" : b < 30 ? "Obesitas I" : "Obesitas II", tone: b < 18.5 || b >= 25 ? "amber" : "green", miss: [], why: [`BB ${fmt(w)} kg, TB ${fmt(h, 0)} cm`] }); } }
	return out;
}

// ================================================================== HALAMAN
/** 10.1: tanpa pasien terpilih daftar pasien; dengan pasien, ruang kerja enam tab di src/padu/ruang.ts. */
export function renderPasien(hub: HubView, el: HTMLElement) { const s = ps(hub), pt = s.pid ? cppt(hub).patients.find((x) => x.id === s.pid) : undefined; if (pt) renderRuang(hub, el, pt); else { s.pid = ""; renderDaftar(hub, el); } }

export function summaryText(hub: HubView, pt: CpptPatient): string {
	const ns = notesOf(hub, pt.id); const ln = ns[0];
	const a = patientAge(pt);
	const sc = autoScores(hub, pt).map((x) => `${x.name} ${x.val}`).join(", ");
	return [
		`*${pt.name}* (${[pt.sex, a ? `${a.y} th` : pt.age].filter(Boolean).join("/")}${pt.rm ? `, RM ${pt.rm}` : ""})`,
		!pt.allergy?.trim() ? "Alergi: belum ditanyakan" : noAllergy(pt.allergy) ? "Alergi: tidak ada" : `Alergi: ${pt.allergy}`,
		ln ? `Dx: ${ln.dx.map((d) => d.name).join("; ") || ln.a}` : "",
		ln ? `TTV ${dt(ln.t)}: ${vitLine(ln)}` : "",
		sc ? `Skor: ${sc}` : "",
		...((): string[] => { const E = labsOf(hub, pt.id); const L = E[E.length - 1]; if (!L) return []; return [`Lab ${dt(L.t)}: ` + Object.entries(L.v).map(([k, v]) => { const p = LABP.find((x) => x.k === k); return p ? `${p.l} ${fmt(v, p.d ?? 1)}` : ""; }).filter(Boolean).join(", ")]; })(),
	].filter(Boolean).join("\n");
}
