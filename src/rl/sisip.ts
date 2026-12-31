/**
 * MedPro 12 — potongan kecil Alat Medis dan Radiologi untuk halaman lain: pemeriksaan fisik, tindakan, anatomi, obat, dan laboratorium.
 * Relasinya hanya dari katalog alat dan kamus temuan; tidak ada pencocokan judul saat halaman dibuka.
 */
import { alat, alatPf, alatTindakan, KATALOG, namaAlat, TIGA } from "../il/katalog";
import { alatObat } from "../il/kait";
import { gbrAlat } from "../il/gambar";
import { bukaAlatId, bukaSetBaki, latihAlat } from "../il/pintu";
import { SETA } from "../il/data/set";
import { bukaMenuR, bukaTemuanId, potretTemuan, temuanAnat, temuanPf } from "../rad/pintu";
import { TEMUAN, type Temuan } from "../rad/temuan";
import { kecil, btn, gbr, type HubView, type Page } from "./dasar";
import { pasangBalik } from "./buka";
import { nanti } from "../shell/nanti";
/** Buka tujuan lain dengan jalan pulang ke halaman sekarang, termasuk posisi gulirnya. */
const pulang = (h: HubView, teks: string, ke: () => void) => { const p = h.page as Page; h.pushHist(); ke(); pasangBalik(h, teks, p, () => h.back()); };
const deret = (el: HTMLElement, judul: string) => { const r = el.createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": judul } }); r.createSpan({ cls: "l", text: judul }); return r; };
const kepAlat = (h: HubView, r: HTMLElement, id: string, balik: string) => { const b = r.createEl("button", { cls: "mp-pd-kp is-alat", attr: { type: "button" } }); gbrAlat(b, id, "kp"); b.createSpan({ text: namaAlat(id).replace(/ \(.*\)/, "") }); b.onclick = () => pulang(h, balik, () => bukaAlatId(h, id)); };
const kepTem = (h: HubView, r: HTMLElement, t: Temuan, balik: string) => { const b = r.createEl("button", { cls: "mp-pd-kp", attr: { type: "button" } }); gbr(b, "radiologi", 20); b.createSpan({ text: t.t }); b.onclick = () => pulang(h, balik, () => bukaTemuanId(h, t.id)); };

/** Pemeriksaan fisik: alat yang dipakai dan temuan citra yang berhubungan. */
export function sisipPf(h: HubView, el: HTMLElement, pf: string, nama: string) { const w = el.createDiv("mp-jz-tk mp-pd"); nanti(() => { if (!w.isConnected) return; const A = alatPf(pf), T = temuanPf(pf), bl = "Kembali ke pemeriksaan"; if (!A.length && !T.length) { w.remove(); return; } if (A.length) { const r = deret(w, "Alat yang dipakai"); for (const x of A.slice(0, 5)) kepAlat(h, r, x.id, bl); if (A.some((x) => x.tiga)) btn(r, "Latih alatnya", "play", () => pulang(h, bl, () => latihAlat(h, A.slice(0, 4).map((x) => x.id), `Alat pada ${kecil(nama)}`, { p: "medpf", t: bl })), "ghost", { sm: true }); } if (T.length) { const r = deret(w, "Citra yang berhubungan"); for (const t of T.slice(0, 5)) kepTem(h, r, t, bl); } }, 160); }
/** Tindakan: potret alat, lalu baki dan latihan dari daftar yang sama. */
export function sisipProc(h: HubView, el: HTMLElement, proc: string, nama: string) { const A = alatTindakan(proc), S = SETA.find((s) => s.proc === proc); if (!A.length && !S) return; const w = el.createDiv("mp-rl-rd"), hd = w.createDiv("hd"); gbr(hd, "kotakalat", 24); hd.createEl("h3", { text: "Kenali alatnya dalam 3D" }); const g = w.createDiv("b"), f = g.createDiv("al"), bl = "Kembali ke tindakan", L = S ? [...new Set([...S.it.map(([id]) => id), ...A.map((x) => x.id)])] : A.map((x) => x.id); for (const id of L.filter((x) => alat(x)).slice(0, 10)) { const b = f.createEl("button", { attr: { type: "button" } }); gbrAlat(b, id, "kc"); b.createSpan({ text: namaAlat(id) }); b.onclick = () => pulang(h, bl, () => bukaAlatId(h, id)); } const r = g.createDiv("r"); r.createSpan({ cls: "t", text: "Model ilustratif. Isi set di tempat kerja Anda bisa berbeda." }); if (S) btn(r, "Susun bakinya", "layout-grid", () => pulang(h, bl, () => bukaSetBaki(h, S.id)), "", { sm: true }); btn(r, "Latih alat", "play", () => pulang(h, bl, () => latihAlat(h, L.filter((x) => alat(x)?.tiga).slice(0, 5), `Alat ${kecil(nama)}`, { p: "mprosedur", t: bl })), "primary", { sm: true }); }
const nrm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim()} `;
/** Alat yang dikaitkan dengan satu struktur anatomi, dari nama struktur dan nama topiknya. */
export function alatAnat(nama: string, topik: string[] = []) { const Q = [nrm(nama), ...topik.map(nrm)]; return TIGA.filter((x) => x.anat && Q.some((q) => q.includes(nrm(x.anat!)))); }
/** Temuan citra untuk struktur atau topik yang sama. */
export function citraAnat(nama: string, topik: string[] = []) { const Q = [nrm(nama), ...topik.map(nrm)], L = [...temuanAnat(nama)]; for (const t of topik.flatMap((x) => temuanAnat(x))) if (!L.includes(t)) L.push(t); return L.filter((t) => t.anat!.some((a) => Q.some((q) => q.includes(nrm(a))))); }
/** Obat: alat pemberiannya. Hanya tautan materi, tidak menghitung dosis atau laju. */
export function sisipObat(h: HubView, el: HTMLElement, obat: string) { const L = alatObat(obat).filter((id) => alat(id)); if (!L.length) return; const r = deret(el, "Alat pemberian"); for (const id of L.slice(0, 4)) kepAlat(h, r, id, "Kembali ke obat"); }
/** Laboratorium: alat yang menghasilkan atau menampung sampelnya. */
export function sisipLab(h: HubView, el: HTMLElement) { const L = ["gluko", "sentrifus", "mikroskop", "oksimeter", "urinebag"].filter((id) => alat(id)); if (!L.length) return; const w = el.createDiv("mp-jz-tk mp-pd"), r = deret(w, "Alat di balik angkanya"); for (const id of L) kepAlat(h, r, id, "Kembali ke laboratorium"); }
export const jumlahAlat = () => KATALOG.length;
/** Deret contoh foto toraks pada halaman EKG dan radiologi: citra dari paket yang terpasang, langsung ke Atlas dan latihan. */
export function deretFoto(h: HubView, el: HTMLElement, tem: string[]) {
	const w = el.createDiv("mp-rl-rd"), hd = w.createDiv("hd"); gbr(hd, "radiologi", 24); hd.createEl("h3", { text: "Foto toraks" }); const g = w.createDiv("b"), f = g.createDiv("f"), bl = "Kembali ke EKG dan radiologi"; const K = new Map<string, HTMLCanvasElement>();
	for (const id of tem) { const t = TEMUAN.find((x) => x.id === id); if (!t) continue; const b = f.createEl("button", { attr: { type: "button" } }), c = b.createEl("canvas", { attr: { role: "img", "aria-label": `Contoh ${kecil(t.t)}` } }); c.width = c.height = 200; K.set(id, c); b.createEl("b", { text: t.t }); b.createEl("small", { text: t.ciri }); b.onclick = () => pulang(h, bl, () => bukaTemuanId(h, id)); }
	const r = g.createDiv("r"); r.createSpan({ cls: "t", text: "Citra dari dataset publik berlisensi dan simulasi berlabel. Untuk belajar, bukan untuk pasien." }); btn(r, "Cara membaca ABCDE", "list-checks", () => pulang(h, bl, () => void import("../rad/halaman").then((m) => m.bukaSistematika(h, "dada"))), "", { sm: true }); btn(r, "Latihan foto toraks", "play", () => pulang(h, bl, () => bukaMenuR(h, "latihan", { mod: "XR" })), "primary", { sm: true });
	nanti(() => { if (w.isConnected) for (const [id, c] of K) void potretTemuan(h, c, id, "XR", 200).then((ok) => c.toggleClass("is-kosong", !ok)); }, 80);
}
/** Halaman MedPro → alat yang memang dibahas di sana, dan satu temuan pembuka bila ada citranya. Tujuan yang tidak ada dilewati. */
const HAL_ALAT: Record<string, [alat: string, temuan?: string]> = {
	mauskultasi: ["stetoskop,laenec"], mmonitor: ["monitor,oksimeter"], mventsim: ["ventilator,ett"], mventilator: ["ventilator,cpap,nrm"], mpompa: ["infuspump,syringepump,infus"], mmikroskop: ["mikroskop,sentrifus"], mskopi: ["otoskop,oftalmoskop"], mpocus: ["usg", "bline"], mfraktur: ["bidai,gipsbalut,kruk,collar"], mortho: ["goniometer,kruk,walker,orthosis"], mobstetri: ["laenec,doppler,ctg,partusset"], mgine: ["cusco,sims,tenak,iud"], mrehab: ["goniometer,dinamometer,walker,kruk"], mresus: ["bvm,aed,defib,laring"], mdarurat: ["defib,aed,bvm,suction"], mgadar: ["bvm,ett,collar,monitor"], mo2: ["tabung,regulator,nrm,nasalkanul"], mposyandu: ["pitalila,tensidig,termometer"], mtrauma: ["collar,bidai,torniket", "edh"], mneurodx: ["palu,penlight,garpu", "infark"], mkardio: ["stetoskop,tensi,ekg", "kardio"], mparu: ["stetoskop,spirometer,peakflow,oksimeter", "kavit"], mvertigo: ["garpu,audiometer"], muro: ["foley,urinebag", "batug"], mluka: ["mayo,pisau10,anat"], mprosim: ["needle,chir,abocath"], manestesi: ["laring,ett,lma,jarumlp"], mpedgawat: ["bvm,nebulizer,oksimeter"], mendo: ["gluko,monofil"], mnefro: ["foley,urinebag"], mtransfusi: ["infus,abocath,threeway"],
};
/** Deret alat (dan satu citra) di kaki halaman lain. Mengembalikan `false` bila halaman ini tidak punya kaitan. */
export function deretHalaman(h: HubView, el: HTMLElement): boolean { const x = HAL_ALAT[h.page]; if (!x) return false; const A = x[0].split(",").filter((id) => alat(id)), t = x[1] ? TEMUAN.find((q) => q.id === x[1]) : undefined; if (!A.length && !t) return false; const bl = "Kembali ke halaman tadi", r = deret(el.createDiv("mp-jz-tk mp-pd mp-rl-kaki"), t && A.length ? "Alat dan citra di halaman ini" : t ? "Citra di halaman ini" : "Alat di halaman ini"); for (const id of A.slice(0, 4)) kepAlat(h, r, id, bl); if (t) kepTem(h, r, t, bl); return true; }
/** Dipakai pemeriksaan otomatis: halaman atau alat pada peta di atas yang tidak ada. */
export const periksaHalAlat = (hal: (p: string) => boolean): string[] => Object.entries(HAL_ALAT).flatMap(([p, [a, t]]) => [...(hal(p) ? [] : [`halaman ${p}`]), ...a.split(",").filter((id) => !alat(id)).map((id) => `${p}: alat ${id}`), ...(t && !TEMUAN.some((q) => q.id === t) ? [`${p}: temuan ${t}`] : [])]);
