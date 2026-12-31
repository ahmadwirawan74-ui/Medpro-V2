/** Tab 01 Ringkasan: yang perlu ditindak, tanda vital, hasil, obat, masalah, dan tren. Semuanya dibaca dari sumbernya masing-masing. */
import { alur, berlaku, kunjungan, masalahBaru, nilai, perluTinjau, terbuka, type Fakta } from "../alur/inti";
import { bukaSusul, jejakAngka } from "../alur/ui";
import { lineChart } from "../kit";
import { ks } from "../klinik";
import { flag, LABP, labsOf } from "../f-labtren";
import { cppt, cpptOpenPatient } from "../med-cppt";
import { openDisease } from "../medis3";
import { autoScores } from "../pasien";
import { dsDrawer, dsPrompt, dsToast } from "../ui/ds";
import { btn } from "../ui/kit8";
import { dxKerja } from "./bahan";
import { pekerjaan, type Kerja } from "./lanjut";
import { bulanP, catatNilai, faktaP, lamaTeks, NAMA_K, PENDEK_K } from "./pasien";
import { obatAktif, periksaObat, tulisResep } from "./terapi";
import { deret, PITA, setVital, TTV } from "./vital";
import { baris, kosongT, sek, wktR, type Kon } from "./ruang";
import { ik } from "./ubin";
const dewasa = (K: Kon) => { const m = bulanP(K.p); return m !== null && m >= 192; };
/** Daftar pekerjaan dengan satu tombol tiap baris. */
export function daftarKerja(h: HTMLElement, L: Kerja[]) { for (const x of L) { const r = baris(h, { ic: x.ic, t: x.t, s: `${x.s.replace(/\.$/, "")}${x.s ? ". " : ""}${x.j === "draf" ? `Diubah ${lamaTeks(x.at)}` : ""}`.trim(), tone: x.tone, st: x.st, aksi: [x.aksi, x.go] }); r.dataset.id = x.id; } }

/* ------------------------------------------------------------------ tanda vital */
/** Isian cepat tanda vital: satu waktu, tanpa keluar halaman. Yang kosong tidak disimpan. */
export function catatVital(K: Kon, usai: () => void) {
	dsDrawer(K.h.contentEl, "Catat tanda vital", (b, tutup) => {
		b.addClass("mp-pd-fv"); const V: Record<string, string> = {}, g = b.createDiv("g"), RG: Record<string, [number, number]> = { n: [20, 260], rr: [4, 90], s: [30, 43], spo2: [40, 100], gcs: [3, 15], nyeri: [0, 10], bb: [.4, 350], tb: [30, 230], gds: [10, 1000] };
		const cek = (k: string, v: string): string => { const x = v.trim(); if (!x) return ""; if (k === "td") { const m = /^(\d{2,3})\s*\/\s*(\d{2,3})$/.exec(x); return !m ? "Tulis seperti 120/80" : +m[1] <= +m[2] ? "Sistolik harus lebih besar" : ""; } const n = parseFloat(x.replace(",", ".")); if (!/^\d+([.,]\d+)?$/.test(x)) return "Isi dengan angka"; const r = RG[k]; return r && (n < r[0] || n > r[1]) ? `Di luar rentang yang mungkin (${r[0]} sampai ${r[1]})` : ""; };
		const w0 = b.createDiv("wk"), wk = w0.createEl("input", { type: "datetime-local", attr: { "aria-label": "Waktu diukur" } }); w0.prepend(createSpan({ text: "Diukur" })); wk.value = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16); b.prepend(w0);
		for (const k of [...TTV, "nyeri", "gds", "bb", "tb"]) { const l = g.createEl("label"), d = NAMA_K[k]; l.createSpan({ text: d[0] }); const i = l.createDiv("i"), x = i.createEl("input", { type: "text", attr: { inputmode: k === "td" ? "text" : "decimal", placeholder: k === "td" ? "120/80" : "", autocomplete: "off" } }); if (d[1]) i.createSpan({ text: d[1] }); const e = l.createEl("small"); x.oninput = () => { V[k] = x.value; const m = cek(k, x.value); e.setText(m); l.toggleClass("is-salah", !!m); }; x.onkeydown = (q) => { if (q.key === "Enter") simpan(); }; }
		const simpan = () => { const L = Object.entries(V).filter(([, v]) => v.trim()); if (!L.length) { dsToast(K.h.contentEl, "Isi minimal satu angka.", { kind: "warning" }); return; } if (L.some(([k, v]) => cek(k, v))) { b.querySelector<HTMLElement>(".is-salah input")?.focus(); return; } const at = Math.min(Date.now(), new Date(wk.value).getTime() || Date.now()); for (const [k, v] of L) catatNilai(K.h, K.pid, k, v.trim(), { at }); tutup(); dsToast(K.h.contentEl, `${L.length} nilai dicatat`, { kind: "success" }); usai(); };
		btn(b.createDiv("ak"), "Simpan", "check", simpan, "primary"); window.setTimeout(() => g.querySelector("input")?.focus(), 60);
	});
}
export function vitalKartu(K: Kon, w: HTMLElement) {
	const { h, pid } = K, [s, s0] = setVital(h, pid, 2), dw = dewasa(K); if (!s) { kosongT(w, "Belum ada tanda vital.", ["Catat sekarang", "plus", () => catatVital(K, K.ulang)]); return; }
	const g = w.createDiv("mp-pd-vg"); for (const k of [...TTV, "nyeri", "gds"]) { const f = s.F[k]; if (!f) continue; const b = g.createEl("button", { attr: { type: "button", title: `Telusuri ${f.n}` } }), r = PITA[k], a = f.a ?? NaN, bd = dw && r && (a < r[0] || a > r[1]); if (bd) b.addClass("is-di-luar"); b.createSpan({ cls: "l", text: PENDEK_K[k] ?? f.n }); const v = b.createSpan("v"); v.createEl("b", { text: f.v }); if (f.u) v.createEl("small", { text: f.u }); const l = s0?.F[k]; if (l && l.a !== undefined && f.a !== undefined && l.a !== f.a) b.createSpan({ cls: "d", text: `${f.a > l.a ? "naik" : "turun"} dari ${l.v}` }); b.onclick = () => jejakAngka(h, b, f, K.ulang); }
	w.createEl("p", { cls: "mp-pd-ku", text: `${wktR(s.t)}, ${s.src}${dw ? "" : ". Batas normal anak tidak ditandai otomatis"}.` });
}
/* ------------------------------------------------------------------ grafik tren */
let PILIH = "";
export function grafikTren(K: Kon, w: HTMLElement, tinggi = 200) {
	const { h, pid } = K, dw = dewasa(K), L: [string, string][] = []; for (const k of ["td", "n", "rr", "s", "spo2", "bb", "gds", "nyeri"]) if (deret(h, pid, k).length > 1) L.push([k, PENDEK_K[k] ?? k]); for (const q of LABP) if (deret(h, pid, "lab:" + q.k).length > 1) L.push(["lab:" + q.k, q.l]);
	if (!L.length) { kosongT(w, "Grafik muncul setelah ada dua pengukuran untuk hal yang sama."); return; } let k = L.some((x) => x[0] === PILIH) ? PILIH : L[0][0]; const ch = w.createDiv("mp-pd-ch"), g = w.createDiv(); const gambar = () => {
		ch.empty(); for (const [id, t] of L) { const b = ch.createEl("button", { cls: "mp-pd-cp" + (id === k ? " is-on" : ""), text: t, attr: { type: "button", "aria-pressed": String(id === k) } }); b.onclick = () => { k = PILIH = id; gambar(); }; }
		g.empty(); const D = deret(h, pid, k), lab = LABP.find((x) => "lab:" + x.k === k), pita = !dw ? undefined : lab ? (lab.lo !== undefined && lab.hi !== undefined ? ([K.p.sex === "P" ? lab.loF ?? lab.lo : lab.lo, K.p.sex === "P" ? lab.hiF ?? lab.hi : lab.hi] as [number, number]) : undefined) : PITA[k], u = D[0].f.u, S = [{ name: k === "td" ? "Sistolik" : D[0].f.n, color: "#2563eb", pts: D.map((x) => [x.t, x.v] as [number, number]) }]; if (k === "td") S.push({ name: "Diastolik", color: "#0d9488", pts: deret(h, pid, "td2").map((x) => [x.t, x.v] as [number, number]) });
		const sm = D[0].t > D[D.length - 1].t - 36 * 36e5; lineChart(g, S, { h: tinggi, band: pita, xFmt: (x) => new Date(x).toLocaleString("id-ID", sm ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" }) }); const a = D[0], z = D[D.length - 1]; g.createEl("p", { cls: "mp-pd-ku", text: `${D.length} pengukuran, dari ${nilai(a.f)} (${wktR(a.t)}) menjadi ${nilai(z.f)} (${wktR(z.t)})${pita ? `. Pita hijau: rujukan dewasa ${String(pita[0]).replace(".", ",")} sampai ${String(pita[1]).replace(".", ",")} ${u}` : ""}.` });
	}; gambar();
}
/* ------------------------------------------------------------------ tab */
export function tabRingkas(K: Kon) {
	const { h, p, pid, el } = K, g = el.createDiv("mp-pd-dua"), a = g.createDiv(), b = g.createDiv(), W = pekerjaan(h, pid);
	sek(K, a, "tindak", "Perlu ditindak", { ic: "list-checks", tetap: true, n: W.length ? String(W.length) : "", tone: W.some((x) => x.tone === "red") ? "red" : "slate" }, (w) => { if (!W.length) { kosongT(w, "Tidak ada tugas, hasil, atau draf yang tertunda."); return; } daftarKerja(w, W.slice(0, 6)); if (W.length > 6) { const r = w.createDiv("mp-pd-lb"); btn(r, `Tampilkan ${W.length - 6} lagi`, "chevron-down", () => { r.remove(); daftarKerja(w, W.slice(6)); }, "ghost", { sm: true }); } });
	sek(K, a, "vital", "Tanda vital", { ic: "heart-pulse", tetap: true, kanan: (r) => btn(r, "Catat", "plus", () => catatVital(K, K.ulang), "", { sm: true }) }, (w) => vitalKartu(K, w));
	sek(K, a, "tren", "Grafik tren", { ic: "chart-line", tetap: true }, (w) => grafikTren(K, w));
	const dx = dxKerja(h, pid), M = alur(h).msl.filter((m) => m.pid === pid && m.st === "aktif");
	sek(K, b, "masalah", "Diagnosis dan masalah", { ic: "stethoscope", tetap: true, kanan: (r) => btn(r, "Masalah", "plus", () => void dsPrompt(h.contentEl, { title: "Masalah klinis baru", label: "Misalnya sesak yang bertambah", confirm: "Tambah" }).then((v) => { if (v?.trim()) { masalahBaru(h, pid, v); K.ulang(); } }), "", { sm: true }) }, (w) => {
		if (!dx.length) kosongT(w, "Belum ada diagnosis kerja.", ["Isi di Asesmen", "arrow-right", () => K.ke("ases", "dx")]); for (const d of dx) baris(w, { ic: "target", t: d.name, s: d.icd ? `ICD-10 ${d.icd}` : "", on: d.id ? () => openDisease(h, d.id!) : undefined }); for (const m of M) { const q = m.putus[m.putus.length - 1]; baris(w, { ic: "scale", t: m.t, s: q ? `Rencana: ${q.rencana}` : "Belum ada keputusan", on: () => void import("../alur/ui").then((x) => x.bukaKasusPasien(h, pid, "putus")) }); }
		const nm = new Set(dx.map((d) => d.name)), L = new Map<string, number>(); for (const n of cppt(h).notes) if (n.pid === pid) for (const d of n.dx ?? []) if (!nm.has(d.name)) L.set(d.name, Math.max(L.get(d.name) ?? 0, n.t)); for (const v of ks(h).visits) if (v.pid === pid) for (const d of v.dx) if (!nm.has(d.name)) L.set(d.name, Math.max(L.get(d.name) ?? 0, v.t)); if (L.size) { const r = w.createEl("p", { cls: "mp-pd-ku" }); r.setText(`Pernah dicatat: ${[...L.keys()].slice(0, 6).join(", ")}.`); }
	});
	const O = obatAktif(h, pid);
	sek(K, b, "obat", "Obat aktif", { ic: "pill", tetap: true, n: O.length ? String(O.length) : "", kanan: (r) => btn(r, "Resep", "plus", () => tulisResep(h, pid), "", { sm: true }) }, (w) => { if (!O.length) { kosongT(w, "Belum ada obat aktif dari resep yang tersimpan."); return; } const q = periksaObat(h, pid, O), n = q.ix.length + q.alergi.length + q.ganda.length; if (n) { const e = w.createEl("button", { cls: "mp-pd-aw" + (q.alergi.length || q.ix.some((x) => x.rule.sev === "mayor") ? " is-red" : ""), attr: { type: "button" } }); ik(e, "triangle-alert"); e.createSpan({ text: [q.alergi.length ? `${q.alergi.length} berpotensi alergi` : "", q.ix.length ? `${q.ix.length} interaksi` : "", q.ganda.length ? `${q.ganda.length} golongan ganda` : ""].filter(Boolean).join(", ") + " perlu ditinjau" }); e.onclick = () => K.ke("terapi", "obat"); } for (const o of O.slice(0, 6)) baris(w, { ic: "pill", t: o.n, s: o.aturan }); if (O.length > 6) btn(w.createDiv("mp-pd-lb"), `Lihat ${O.length} obat`, "arrow-right", () => K.ke("terapi", "obat"), "ghost", { sm: true }); });
	hasilTerbaru(K, b);
	const S = autoScores(h, p); sek(K, b, "skor", "Skor otomatis", { ic: "gauge", tetap: true, kanan: (r) => { if (S.length) btn(r, "Rincian", "arrow-right", () => K.ke("ases", "skor"), "ghost", { sm: true }); } }, (w) => { if (!S.length) { kosongT(w, "Skor muncul setelah tanda vital atau lab dicatat."); return; } const q = w.createDiv("mp-pd-sq"); for (const x of S.slice(0, 6)) { const c = q.createDiv("is-" + x.tone); c.createSpan({ text: x.name }); c.createEl("b", { text: x.val }); c.createEl("small", { text: x.miss.length ? `belum ada ${x.miss.join(", ")}` : x.cat }); } });
	const V = kunjungan(h, pid); sek(K, b, "kunjung", "Riwayat kunjungan", { ic: "calendar-clock", n: String(V.length), buka: false }, (w) => { for (const v of V) { const q = v.id.startsWith("v:") ? ks(h).visits.find((x) => "v:" + x.id === v.id) : undefined; baris(w, { ic: v.j === "igd" ? "siren" : v.j === "poli" ? "stethoscope" : "bed-double", t: `${v.n}${q?.cc ? `: ${q.cc}` : ""}`, s: `${wktR(v.t)}${v.z ? ` sampai ${wktR(v.z)}` : ", masih berjalan"}`, on: () => (v.j === "igd" ? h.navigate("migd") : v.j === "poli" ? h.navigate("mpoli") : cpptOpenPatient(h, pid)) }); } });
}
/** Hasil terbaru: yang di luar rujukan lebih dulu, lalu yang masih ditunggu. */
export function hasilTerbaru(K: Kon, el: HTMLElement) {
	const { h, pid, p } = K, F = faktaP(h, pid), E = labsOf(h, pid), z = E[E.length - 1], S = alur(h).susul.filter((s) => s.pid === pid), T = S.filter((s) => terbuka(s) && !perluTinjau(s)), dw = dewasa(K);
	sek(K, el, "hasil", "Hasil terbaru", { ic: "flask-conical", tetap: true, kanan: (r) => btn(r, "Catat", "plus", () => K.ke("nunjang", "catat"), "", { sm: true }) }, (w) => {
		if (!z && !S.length) { kosongT(w, "Belum ada hasil laboratorium, radiologi, atau EKG."); return; }
		if (z) { const B = berlaku(F), L = LABP.filter((q) => z.v[q.k] !== undefined).map((q) => { const f0 = F.find((f) => f.id === `lab:${z.id}:${q.k}`), f = (f0 && B.find((x) => x.k === f0.k && x.at === f0.at)) ?? f0, v = f?.a ?? z.v[q.k]; return { q, f, v, fl: dw ? flag(q, v, p.sex) : "" }; }).sort((a, b) => Number(!!b.fl) - Number(!!a.fl)), g = w.createDiv("mp-pd-lg0"); for (const x of L.slice(0, 8)) { const b = g.createEl("button", { cls: x.fl ? "is-di-luar" : "", attr: { type: "button" } }); b.createSpan({ text: x.q.l }); b.createEl("b", { text: `${x.v.toFixed(x.q.d ?? 1).replace(".", ",")} ${x.q.u}`.trim() }); if (x.fl) b.createSpan({ cls: "f", text: x.fl === "H" ? "tinggi" : "rendah" }); b.onclick = () => (x.f ? jejakAngka(h, b, x.f as Fakta, K.ulang) : K.ke("nunjang", "lab")); } w.createEl("p", { cls: "mp-pd-ku", text: `Laboratorium ${wktR(z.t)}${L.length > 8 ? `, ${L.length - 8} pemeriksaan lain` : ""}.${dw ? "" : " Rujukan anak berbeda, jadi tidak ditandai otomatis."}` }); }
		for (const s of S.filter((x) => x.hasil.length && !perluTinjau(x)).sort((a, b) => b.hasil[b.hasil.length - 1].ada - a.hasil[a.hasil.length - 1].ada).slice(0, 3)) { const r = s.hasil[s.hasil.length - 1]; baris(w, { ic: s.j === "radiologi" ? "scan" : "file-clock", t: s.t, s: `${r.v.slice(0, 110)}${r.v.length > 110 ? "…" : ""} (${wktR(r.at)})`, on: () => bukaSusul(h, s.id, K.ulang) }); }
		if (T.length) w.createEl("p", { cls: "mp-pd-ku", text: `Masih ditunggu: ${T.map((s) => s.t).join(", ")}.` });
	});
}
