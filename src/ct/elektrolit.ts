/**
 * MedPro 8 — Studio elektrolit & osmolaritas. Ubin ion menampilkan nilai lab terakhir pasien; satu kalkulator terbuka di tengah
 * dengan rumus, substitusi angka, batas, dan rujukan. Grafik proyeksi diberi label perkiraan dan tidak pernah menggantikan
 * pemeriksaan ulang. Mode pendidikan memakai contoh tetap dan tidak pernah menyentuh data pasien.
 */
import type { HubView } from "../hub-view";
import { flag, LABP, labsOf, type LabEntry } from "../f-labtren";
import { cppt } from "../med-cppt";
import { pageState } from "../shell/state";
import { dsToast } from "../ui/ds";
import { btn, empty, icon, search, seg, split, status, tag, type Tone } from "../ui/kit8";
import { angka, periksa, segar, type Isian, type Temuan } from "./angka";
import { garis, waktuPendek } from "./grafik";
import { DEF, defById, GRUP, type Def, type Grup } from "./inti-elektrolit";
import { ct, identitas, namaP, pasien, pasienAktif, pasienDirawat } from "./simpan";
import { PENYEDIA } from "./sumber";
import { ctBar, blokRumus, ctHead, dataPasien, hasil, isian, keluar, pilih, pilihPasien, type KMeta } from "./ui";

interface LS { fav: string[]; nilai: Record<string, Record<string, string>> }
const S = (hub: HubView) => ct<LS>(hub, "ctElektrolit", () => ({ fav: ["hipona", "nakor", "ag"], nilai: {} }));
const J = { id: "", q: "", pid: "", mode: "klinis" as "klinis" | "belajar", g: "" as Grup | "" };
pageState("melektrolit", { get: () => ({ id: J.id, mode: J.mode }), set: (s) => Object.assign(J, (s as object) ?? {}), title: () => defById(J.id)?.t });
/** Contoh tetap untuk mode pendidikan: satu kasus hiponatremia yang sama untuk semua kalkulator. */
const BELAJAR: Record<string, string> = { na: "118", bb: "70", usia: "55", tb: "170", target: "8", k: "2,8", mg: "1,4", ca: "7,2", alb: "2,4", ica: "4,1", glu: "320", bun: "28", cl: "92", hco3: "18", p: "1,6", ukur: "286", osmu: "520", osms: "280", ku: "35", nau: "48", clu: "70", jam: "24", ica2: "" };
/** Ubin ion: parameter lab yang ditampilkan dengan nilai terakhir pasien. */
const ION: [string, string, string, number][] = [["na", "Na", "mmol/L", 0], ["k", "K", "mmol/L", 1], ["cl", "Cl", "mmol/L", 0], ["hco3", "HCO₃", "mmol/L", 0], ["ca", "Ca", "mg/dL", 1], ["mg", "Mg", "mg/dL", 1], ["alb", "Alb", "g/dL", 1], ["gds", "Glukosa", "mg/dL", 0], ["ur", "Ureum", "mg/dL", 0], ["cr", "Kreatinin", "mg/dL", 2]];
const lab = (hub: HubView, pid: string): { e: LabEntry[]; akhir?: LabEntry } => { const e = labsOf(hub, pid); return { e, akhir: e[e.length - 1] }; };
/** Pemetaan isian kalkulator ← parameter lab & data pasien. */
const DARI: Record<string, string> = { na: "na", k: "k", cl: "cl", hco3: "hco3", ca: "ca", mg: "mg", alb: "alb", glu: "gds", p: "", bun: "ur" };
export function bukaElektrolit(hub: HubView, id: string, pid = "") { if (hub.page === "melektrolit") hub.pushHist(); J.id = id; if (pid) J.pid = pid; hub.scrollTopNext = true; if (hub.page === "melektrolit") hub.renderPage(); else hub.navigate("melektrolit"); }

export function renderElektrolit(hub: HubView, el: HTMLElement) {
	const s = S(hub), narrow = hub.contentEl.hasClass("mp-narrow"); if (!defById(J.id) && !narrow) J.id = s.fav[0] ?? "hipona"; if (J.mode === "klinis" && !pasien(hub, J.pid)) { const a = pasienAktif(hub); J.pid = (a && labsOf(hub, a.id).some((e) => ION.some(([k]) => e.v[k] !== undefined)) ? a.id : undefined) ?? pasienDirawat(hub).find((x) => labsOf(hub, x.id).some((e) => ION.some(([k]) => e.v[k] !== undefined)))?.id ?? a?.id ?? pasienDirawat(hub)[0]?.id ?? ""; }
	const sp = split(hub, el, { key: "elek", left: "Kalkulator elektrolit", right: "Nilai pasien", detail: !!defById(J.id), cls: "is-elek" }); daftar(hub, sp.left); const d = defById(J.id); const m = sp.main.createDiv("mct is-elek"); ctHead(hub, m, "melektrolit", { sub: d ? d.s : "20 kalkulator elektrolit, osmolalitas, dan celah", edu: J.mode === "belajar" });
	const bar = ctBar(m); seg(bar, [["klinis", "Mode klinis", "stetoskop"], ["belajar", "Mode pendidikan", "toga"]], J.mode, (v) => { J.mode = v as typeof J.mode; hub.renderPage(); }, "Mode"); if (J.mode === "klinis") { const L = pasienDirawat(hub); if (L.length) pilihPasien(hub, bar, J.pid, (v) => { J.pid = v; hub.renderPage(); }, { kosong: "Tanpa pasien" }); } else status(bar, "violet", "Contoh tetap, bukan data pasien");
	if (J.mode === "klinis" && J.pid) ubin(hub, m, J.pid); if (!d) { empty(m, "ion", "Pilih kalkulator", "Natrium dan air, kalium, mineral, atau osmolalitas dan celah."); return; } hitung(hub, m, d, sp.right);
}
function daftar(hub: HubView, h: HTMLElement) {
	const s = S(hub), hd = h.createDiv("mp-ls-h"); hd.createEl("h2", { text: "Kalkulator" }); hd.createSpan({ cls: "mp-k-hint", text: String(DEF.length) }); const f = h.createDiv("mp-ls-f"); search(f, "Cari, mis. hiponatremia, celah anion", J.q, (q) => { J.q = q; draw(); }); const fl = f.createDiv("mp-ak-filt"); seg(fl, [["", "Semua"], ...GRUP.map(([g, t]) => [g, t.split(" ")[0]] as [string, string])], J.g, (v) => { J.g = v as Grup | ""; draw(); }, "Kelompok"); const box = h.createDiv("mp-ls-l");
	const row = (d: Def) => { const r = box.createDiv("mp-ls-i" + (d.id === J.id ? " is-on" : "")), b = r.createEl("button", { cls: "o", attr: { type: "button" } }); icon(b.createSpan("ic"), GRUP.find((g) => g[0] === d.g)![2], 18); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: d.t }); t.createSpan({ cls: "s", text: d.s }); b.onclick = () => bukaElektrolit(hub, d.id); const on = s.fav.includes(d.id); const fb = r.createEl("button", { cls: "mp-ds-ibtn is-sm is-star", attr: { type: "button", "aria-label": on ? `Lepas ${d.t} dari favorit` : `Jadikan ${d.t} favorit`, "aria-pressed": String(on), title: "Favorit" } }); icon(fb, "star", 17); fb.onclick = (e) => { e.stopPropagation(); s.fav = on ? s.fav.filter((x) => x !== d.id) : [...s.fav, d.id]; hub.plugin.requestSave(); draw(); }; };
	const draw = () => { box.empty(); const q = J.q.trim().toLowerCase(), W = q.split(/\s+/).filter(Boolean), L = DEF.filter((d) => (!J.g || d.g === J.g) && W.every((w) => `${d.t} ${d.s} ${d.ind}`.toLowerCase().includes(w))); if (!L.length) { box.createDiv({ cls: "mp-k-hint mp-ls-no", text: "Tidak ditemukan." }); return; } if (!q && !J.g) { const fav = s.fav.map(defById).filter((x): x is Def => !!x); if (fav.length) { box.createDiv({ cls: "mp-ls-gt", text: "Favorit" }); fav.forEach(row); } for (const [g, t] of GRUP) { const X = L.filter((d) => d.g === g && !s.fav.includes(d.id)); if (X.length) { box.createDiv({ cls: "mp-ls-gt", text: t }); X.forEach(row); } } return; } L.forEach(row); }; draw();
}
/** Ubin ion: nilai terakhir, tanda H/L, umur data, dan tren singkat. */
function ubin(hub: HubView, m: HTMLElement, pid: string) {
	const { e, akhir } = lab(hub, pid), p = pasien(hub, pid)!, kini = Date.now(); if (!akhir) { const x = m.createDiv("mp-ak-kur"); status(x, "slate", "Belum ada hasil lab untuk pasien ini."); btn(x, "Masukkan hasil lab", "lab", () => hub.navigate("mlabtren"), "", { sm: true }); return; }
	const sg = segar(akhir.t, kini, 24), ada = ION.filter(([k]) => akhir.v[k] !== undefined); if (!ada.length) { const x = m.createDiv("mp-ak-kur"); status(x, "slate", `Hasil lab terakhir (${waktuPendek(akhir.t)}) tidak memuat elektrolit.`); btn(x, "Masukkan hasil lab", "lab", () => hub.navigate("mlabtren"), "", { sm: true }); return; } const w = m.createDiv("mp-ak-ion"); for (const [k, l, u, dec] of ION) { const v = akhir.v[k]; if (v === undefined) continue; const P = LABP.find((x) => x.k === k)!, fl = flag(P, v, p.sex), pr = [...e].reverse().slice(1).find((x) => x.v[k] !== undefined)?.v[k], c = w.createDiv("c" + (fl ? (fl === "H" ? " is-hi" : " is-lo") : "")); c.createDiv({ cls: "l", text: l }); const vv = c.createDiv("v"); vv.createSpan({ cls: "n", text: angka(v, dec) }); if (fl) vv.createSpan({ cls: "f", text: fl }); c.createDiv({ cls: "u", text: u }); if (pr !== undefined && pr !== v) c.createDiv({ cls: "d", text: `${v > pr ? "▲" : "▼"} ${angka(Math.abs(v - pr), dec)}` }); }
	const ft = m.createDiv("mp-ak-ionf"); status(ft, sg.lama ? "amber" : "blue", `Lab terakhir ${waktuPendek(akhir.t)}, ${sg.t}`); btn(ft, "Tren lab", "statistik", () => hub.navigate("mlabtren"), "ghost", { sm: true });
}

// ---------------------------------------------------------------- kalkulator
const KUNCI = (d: Def) => `${J.mode}|${d.id}`;
function hitung(hub: HubView, m: HTMLElement, d: Def, kanan: HTMLElement) {
	const s = S(hub), V = (s.nilai[KUNCI(d)] ??= {}), p = J.mode === "klinis" ? pasien(hub, J.pid) : undefined, { akhir } = p ? lab(hub, p.id) : { akhir: undefined }, pt = dataPasien(hub, p); for (const o of d.opt ?? []) V[o.k] ??= o.d;
	if (J.mode === "belajar") { for (const i of d.ins) V[i.k] ??= BELAJAR[i.k] ?? ""; for (const o of d.opt ?? []) V[o.k] ??= o.d; }
	const isiOtomatis: string[] = []; if (J.mode === "klinis") for (const i of d.ins) { if (V[i.k]) continue; const kl = DARI[i.k], v = kl && akhir ? akhir.v[kl] : undefined, pv = i.k === "bb" ? pt.bb : i.k === "usia" ? pt.usia : i.k === "tb" ? pt.tb : undefined; if (v !== undefined) { V[i.k] = String(i.k === "bun" ? Math.round((v / 2.1428) * 10) / 10 : v).replace(".", ","); isiOtomatis.push(`${i.l} dari lab`); } else if (pv !== undefined) { V[i.k] = String(Math.round(pv * 10) / 10).replace(".", ","); isiOtomatis.push(`${i.l} dari pasien`); } } if (p?.sex && d.opt?.some((o) => o.k === "sex")) V.sex ??= p.sex;
	const g = m.createDiv("mp-ak-g2"), f = g.createEl("form", { cls: "mp-ak-form" }), out = g.createDiv({ cls: "mp-ak-out", attr: { "aria-live": "polite" } }); f.onsubmit = (e) => e.preventDefault(); let teks = "";
	for (const i of d.ins) isian(f, i.l, V[i.k], (_v, r) => { V[i.k] = r; hub.plugin.requestSave(); lukis(); }, { u: i.u, lo: i.lo, hi: i.hi, opsional: i.w === false, nol: i.min !== undefined && i.min <= 0, hint: i.k === "bb" && pt.bbTaksir ? "BB perkiraan" : undefined });
	for (const o of d.opt ?? []) pilih(f, o.l, o.o, V[o.k], (v) => { V[o.k] = v; hub.plugin.requestSave(); hub.renderPage(); });
	if (isiOtomatis.length) { const n = f.createDiv("mp-ak-auto"); status(n, "blue", `Terisi otomatis: ${isiOtomatis.join(", ")}. Periksa sebelum dipakai.`); }
	const lukis = () => {
		out.empty(); teks = ""; const r = periksa(d.ins, V); if (!r.ok) { const e = out.createDiv("mp-ak-no"); e.createDiv({ cls: "d", text: "—" }); const gl = r.t.filter((x) => x.sev === "galat"); if (gl.length) for (const x of gl) status(e, "red", x.t); else { e.createDiv({ text: "Hasil muncul setelah isian lengkap" }); e.createDiv({ cls: "mp-k-hint", text: `Belum diisi: ${r.kurang.join(", ")}` }); } return; }
		const o = d.run(r.v, V), w = out.createDiv("mp-ak-strip"); hasil(w, { l: o.utama.l, v: o.utama.v, u: o.utama.u, tone: o.utama.t as Tone, s: o.utama.s, besar: true }); for (const b of (o.rows ?? []).filter((x) => x.v !== "–")) hasil(w, { l: b.l, v: b.v, u: b.u, tone: b.t as Tone, s: b.s });
		const pesan: Temuan[] = [...r.t.filter((x) => x.sev === "peringatan"), ...(o.pesan ?? [])]; if (pesan.length) { const z = out.createDiv("mp-ak-pesan"); for (const x of pesan) status(z, x.sev === "galat" ? "red" : x.sev === "peringatan" ? "amber" : "blue", x.t); }
		const c = out.createDiv("mp-ak-c"); c.createSpan({ text: "Substitusi angka" }); c.createEl("code", { text: o.hitung }); if (o.proy) proyeksi(out, o.proy, akhir, hub, p?.id);
		teks = `${d.t}: ${o.utama.l} ${o.utama.v}${o.utama.u ? ` ${o.utama.u}` : ""}${o.utama.s ? ` (${o.utama.s})` : ""}.${(o.rows ?? []).length ? ` ${(o.rows ?? []).filter((x) => x.v !== "–").map((x) => `${x.l} ${x.v}${x.u ? ` ${x.u}` : ""}`).join("; ")}.` : ""} Data: ${d.ins.filter((i) => V[i.k]).map((i) => `${i.l} ${V[i.k]}${i.u ? ` ${i.u}` : ""}`).join(", ")}. Perhitungan: ${o.hitung}.`;
	}; lukis();
	const a = out.createDiv("mp-acts"); btn(a, "Kosongkan", "eraser", () => { s.nilai[KUNCI(d)] = {}; hub.plugin.requestSave(); hub.renderPage(); }, "ghost", { sm: true });
	keluar(hub, m, { judul: d.t, alat: "melektrolit", pid: () => (J.mode === "klinis" ? p?.id : undefined), teks: () => (J.mode === "belajar" ? "" : teks), md: () => teks });
	if (J.mode === "belajar") m.createDiv({ cls: "mp-ls-say is-violet" }).createDiv({ text: "Mode pendidikan memakai contoh tetap. Isiannya tidak diambil dari pasien dan hasilnya tidak dapat disimpan ke CPPT." });
	blokRumus(hub, m, d.id, d.t, d.f, { pop: d.pop, ind: d.ind, bat: d.bat, ref: d.ref, ver: d.ver }); sisi(hub, kanan, d, V);
}
/** Grafik proyeksi: nilai lab sebelumnya, nilai sekarang, perkiraan ke depan (putus-putus), dan batas keamanan. */
function proyeksi(h: HTMLElement, p: NonNullable<ReturnType<Def["run"]>["proy"]>, akhir: LabEntry | undefined, hub: HubView, pid?: string) {
	const sc = h.createEl("section", { cls: "mp-ak-sec" }), hd = sc.createDiv("mp-ak-sec-h"); hd.createEl("h2", { text: "Proyeksi" }); tag(hd, "perkiraan", { tone: "amber" }); const kini = Date.now(), P: [number, number][] = []; for (let j = 0; j <= p.jam; j += Math.max(1, Math.round(p.jam / 12))) P.push([kini + j * 36e5, p.v0 + p.per * j]); if (P[P.length - 1][0] < kini + p.jam * 36e5) P.push([kini + p.jam * 36e5, p.v0 + p.per * p.jam]);
	const S: Parameters<typeof garis>[1] = [{ n: "Perkiraan", k: 1, p: P, putus: true, titik: false }]; const E = pid ? labsOf(hub, pid).filter((e) => e.v.na !== undefined && kini - e.t < 7 * 864e5).map((e) => [e.t, e.v.na] as [number, number]) : []; if (p.nama === "Natrium" && E.length) S.push({ n: "Hasil lab", k: 3, p: E });
	garis(sc, S, { label: `Perkiraan ${p.nama.toLowerCase()} ${p.jam} jam ke depan`, waktu: true, u: p.u, tinggi: 170, kini, acuan: [...(p.target !== undefined ? [{ v: p.target, t: `target ${angka(p.target, 1)}` }] : []), ...(p.batas ? [{ v: p.batas[0], t: `batas ${angka(p.batas[0], 1)}`, bahaya: true }, { v: p.batas[1], t: `batas ${angka(p.batas[1], 1)}`, bahaya: true }] : [])] });
	sc.createDiv({ cls: "mp-k-hint", text: `Garis putus-putus adalah perkiraan linear dari rumus, bukan hasil pengukuran. Kehilangan cairan yang sedang berjalan tidak diperhitungkan. Periksa ${p.nama.toLowerCase()} serum sesuai jadwal.${akhir ? ` Lab terakhir ${waktuPendek(akhir.t)}.` : ""}` });
}
/** Panel kanan: nilai pasien yang dapat dimasukkan ke isian dengan satu ketukan, selalu disertai waktu pengambilan. */
function sisi(hub: HubView, h: HTMLElement, d: Def, V: Record<string, string>) {
	const sc = h.createDiv("mp-ls-sec"); sc.createEl("h3", { cls: "mp-ak-h3", text: "Nilai pasien" }); if (J.mode === "belajar") { sc.createDiv({ cls: "mp-k-hint", text: "Mode pendidikan: data pasien tidak dipakai." }); return; } const p = pasien(hub, J.pid); if (!p) { sc.createDiv({ cls: "mp-k-hint", text: "Belum ada pasien dipilih." }); return; }
	const { akhir } = lab(hub, p.id); sc.createDiv({ cls: "mp-id mp-ak-say", text: `${namaP(hub, p)}, ${identitas(p)}` }); if (!akhir) { sc.createDiv({ cls: "mp-k-hint", text: "Belum ada hasil lab." }); return; } const kini = Date.now(), sg = segar(akhir.t, kini, 24), L = d.ins.filter((i) => DARI[i.k] && akhir.v[DARI[i.k]] !== undefined); if (!L.length) { sc.createDiv({ cls: "mp-k-hint", text: "Hasil lab terakhir tidak memuat parameter yang dipakai kalkulator ini." }); btn(sc, "Masukkan hasil lab", "lab", () => hub.navigate("mlabtren"), "", { sm: true }); return; }
	const b = sc.createDiv("mp-ak-amb"); for (const i of L) { const kl = DARI[i.k], v = akhir.v[kl]!, n = i.k === "bun" ? Math.round((v / 2.1428) * 10) / 10 : v, sama = V[i.k]?.replace(",", ".") === String(n), x = b.createEl("button", { cls: "r" + (sama ? " is-on" : ""), attr: { type: "button" } }); x.createSpan({ cls: "l", text: i.l }); x.createSpan({ cls: "v", text: `${angka(n, 2)} ${i.u ?? ""}` }); x.createSpan({ cls: "s", text: sama ? "sudah dipakai" : "ketuk untuk pakai" }); x.onclick = () => { V[i.k] = String(n).replace(".", ","); hub.plugin.requestSave(); hub.renderPage(); dsToast(hub.contentEl, `${i.l} diisi dari lab ${waktuPendek(akhir.t)}`, { kind: "success" }); }; }
	status(sc, sg.lama ? "amber" : "blue", `Diambil ${waktuPendek(akhir.t)}, ${sg.t}`); if (i_bun(d)) sc.createDiv({ cls: "mp-k-hint", text: "BUN dihitung dari ureum dibagi 2,14." });
}
const i_bun = (d: Def) => d.ins.some((i: Isian) => i.k === "bun");
export const ELEK_META: KMeta = { pop: "Dewasa", ind: "Perhitungan elektrolit, osmolalitas, dan celah", ver: "1.0", ref: ["adroguehipo", "adroguehiper", "spasovski", "payne", "figge"], bat: ["Tiap kalkulator memiliki batas sendiri yang ditampilkan di halamannya"] };
/** Ringkasan elektrolit untuk laporan klinis. */
PENYEDIA.set("lab-elek", (hub, pid) => { const { akhir } = lab(hub, pid); if (!akhir) return null; const p = cppt(hub).patients.find((x) => x.id === pid), T = ION.filter(([k]) => akhir.v[k] !== undefined && ["na", "k", "cl", "hco3", "ca", "mg"].includes(k)).map(([k, l, u, dec]) => { const P = LABP.find((x) => x.k === k)!, f = flag(P, akhir.v[k], p?.sex ?? ""); return `${l} ${angka(akhir.v[k], dec)} ${u}${f ? ` (${f})` : ""}`; }); return T.length ? { t: `Elektrolit: ${T.join(", ")}`, pada: akhir.t } : null; });
