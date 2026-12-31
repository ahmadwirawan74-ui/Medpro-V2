/**
 * Pintu masuk anatomi untuk seluruh MedPro.
 * Halamannya sendiri ada di src/anatomi (Anatomy Lab); berkas ini mendaftarkan mode dari atlas sebelumnya dan menyediakan
 * tautan yang dipakai halaman lain: buka struktur, kelompok, topik, atau mode tertentu, serta pencarian dan kaitan penyakit.
 */
import { cariSemua as cariStruktur } from "./anatomi/cari-bantu";
import type { HubView } from "./hub-view";
import { groups, nameOf, objects } from "./anat3d-store";
import { type AnatTopic, TOPICS } from "./anat3d-content";
import { CLIN_MODES, type ClinCtx, type ClinMode, clinEnter, clinExit, clinPanel, clinPick } from "./f-clin3d";
import { nrm } from "./med-ui";
import { adaAset, bacaAnatomi } from "./paket-dasar";
import { type Ctx, modeById, regMode } from "./anat3/ctx";
import { LAYERS, tmeta } from "./anat3/topics";
import { search3 } from "./anat3/search";
import { registerClin3 } from "./anat3/clin3";
import { registerQuiz3 } from "./anat3/quiz3";
import { registerAnim3 } from "./anat3/anim3";
import { registerCitra3 } from "./anat3/citra3";
import { registerBelajar3 } from "./anat3/belajar3";
import { registerOrgan3 } from "./anat3/organ3";
import { registerKlinis56 } from "./anat3/klinis56";
import { registerSaraf57 } from "./anat3/saraf57";
import { registerKlinis58 } from "./anat3/klinis58";
import { registerKlinis58b } from "./anat3/klinis58b";
import { registerFisik58 } from "./anat3/fisik58";
import { registerFisik58b } from "./anat3/fisik58b";
import { registerCitra58 } from "./anat3/citra58";
import { registerBelajar58 } from "./anat3/belajar58";
import { registerBelajar58b } from "./anat3/belajar58b";
import { registerCompare58 } from "./anat3/compare58";
import { bagianMode, HL, renderLab, type KonLab } from "./anatomi/halaman";
import { bukaTopik } from "./anatomi/jelajah";
import { ST } from "./anatomi/panggung";
import { objekDari } from "./anatomi/soal";
import { latihLemah } from "./anatomi/latihan";
import "./anatomi/belajar";
import { mulaiHarian } from "./anatomi/tantangan";
import "./anatomi/kemajuan";
import "./anatomi/bagikan";
export { disposeAnat3D } from "./anatomi/mesin";

// ---------------------------------------------------------------- mode dari atlas sebelumnya
const KET: Partial<Record<ClinMode, string>> = { lead: "Posisi elektroda EKG 12 sadapan, monitor, pad defibrilator, dan titik prosedur darurat.", bakar: "Hitung luas luka bakar langsung di tubuh 3D beserta resusitasi cairan.", dermatom: "Peta dermatom dan nyeri alih pada kulit.", neuro: "Letak lesi neurologis dari gejala.", ausk: "Titik auskultasi jantung dan paru.", pocus: "Posisi probe USG: eFAST, BLUE, dan RUSH.", visum: "Pencatatan luka pada tubuh 3D." };
let REG = false;
function daftarkanMode() {
	if (REG) return; REG = true; registerQuiz3(); const k = (c: Ctx): ClinCtx => ({ setLayers: (ls) => c.setLayers(ls), xray: (on) => c.xray(on), redraw: () => c.redraw() });
	for (const [id, ic, lbl] of CLIN_MODES) { const m = id as ClinMode; regMode({ id, cat: "klinis", icon: ic, label: lbl, desc: KET[m] ?? "", enter: (c) => clinEnter(m, c.v, k(c)), exit: (c) => clinExit(c.v), panel: (c, el) => clinPanel(m, c.hub, el, c.v, k(c)), pick: (c, o, ev) => clinPick(m, c.hub, c.v, o, ev, () => c.redraw()) }); }
	registerClin3(); registerCitra3(); registerAnim3(); registerBelajar3(); registerOrgan3(); registerKlinis56(); registerSaraf57(); registerKlinis58(); registerKlinis58b(); registerFisik58(); registerFisik58b(); registerCitra58(); registerBelajar58(); registerBelajar58b(); registerCompare58(); const r = modeById("i:rontgen"); if (r) r.models = ["m", "f"];
}
export function renderAnatomy(hub: HubView, el: HTMLElement) { daftarkanMode(); renderLab(hub, el); }

// ---------------------------------------------------------------- tautan dari halaman lain
const buka = (hub: HubView) => { if (hub.page === "medanat") hub.renderPage(); else hub.navigate("medanat"); };
/** Tentukan mode yang dibuka saat halaman berikutnya digambar, tanpa berpindah halaman. */
export function setAnatMode(mode: string) { if (mode === "jelajah") { HL.mode = ""; HL.bagian = "jelajah"; } else { HL.mode = mode; HL.bagian = bagianMode(mode); } }
export function openAnatMode(hub: HubView, mode: ClinMode | string) { setAnatMode(mode); buka(hub); }
/** Kembali ke tubuh utuh supaya struktur yang dituju tidak tertinggal oleh regio atau potongan dari kunjungan sebelumnya. */
const segar = (k: KonLab) => { k.P.ubah(() => { Object.assign(ST, { reg: "", sisi: "", batang: false, separuh: false, tembus: false, pudar: 0, clip: "none" }); ST.buang.clear(); ST.paksa.clear(); }); k.P.v.setClip("none"); };
/** Buka Anatomy Lab pada struktur (`obj:<nama>`), kelompok (`grp:<nama>`), atau topik materi (id topik). Namanya nama asli Z-Anatomy, jadi tautan tetap berlaku walau modelnya diganti. */
export function openAnat(hub: HubView, _sys: string, part = "") {
	setAnatMode("jelajah"); const n = part.slice(4); if (part) HL.tunda = (k) => {
		if (part.startsWith("obj:")) { const b = n.replace(/\.[lr]$/, ""), o = objects().find((x) => x.n === n) ?? objekDari(b).find((x) => x.side !== "l") ?? objekDari(b)[0]; if (!o) { k.P.toast("Struktur ini tidak ada pada model yang dipakai"); return; } segar(k); k.P.pilih(o, { fokus: true }); }
		else if (part.startsWith("grp:")) { const i = groups().findIndex((g) => g.name === n); if (i >= 0) { segar(k); k.pilihGrup(i); } else k.P.toast("Kelompok ini tidak ada pada model yang dipakai"); }
		else { segar(k); bukaTopik(k, part); }
	}; buka(hub);
}

/** Mulai latihan dari halaman lain: kelemahan, tantangan harian, atau struktur tertentu. */
export function openAnatLatih(hub: HubView, apa: "lemah" | "harian" | { ids: string[]; judul: string }) { HL.mode = ""; HL.bagian = apa === "harian" ? "tantangan" : "latihan"; HL.tunda = (k) => { if (apa === "lemah") latihLemah(k); else if (apa === "harian") mulaiHarian(k); else k.latih(apa.ids, apa.judul); }; buka(hub); }

// ---------------------------------------------------------------- kaitan dan pencarian
type Ref = { s: { id: string; name: string; icon: string; color: string }; p: { id: string; name: string } };
const ref = (t: AnatTopic): Ref => ({ s: { id: t.topic, ...tmeta(t) }, p: { id: t.id, name: t.name } });
const peta = (f: (t: AnatTopic) => string[]) => { let M: Map<string, Ref[]> | null = null; return (id: string): Ref[] => { if (!M) { M = new Map(); for (const t of TOPICS) for (const d of f(t)) (M.get(d) ?? M.set(d, []).get(d)!).push(ref(t)); } return M.get(id) ?? []; }; };
export const anatForDisease = peta((t) => t.dz);
export const anatForPf = peta((t) => t.pf);
export const anatTopics = () => TOPICS;
/** Cari topik materi dan struktur 3D dengan nama Indonesia, Latin, Inggris, istilah awam, atau salah ketik. */
export function anatSearch(q: string): Ref[] {
	const ws = nrm(q).split(" ").filter(Boolean); if (!ws.length) return []; const out: Ref[] = TOPICS.filter((t) => { const k = nrm(`${t.name} ${t.latin}`); return ws.every((w) => k.includes(w)); }).map(ref), lay = new Map(LAYERS.map((l) => [l.id, l]));
	/* strukturnya baru ikut setelah model terbaca dari folder plugin; pencarian berikutnya sudah memuatnya */ if (!adaAset("anat3d")) { void bacaAnatomi(); return out; }
	for (const h of search3(q, 40)) { if (out.length >= 40) break; if (h.group !== undefined) { out.push({ s: { id: "grp", name: "Kelompok struktur", icon: "🌳", color: "#64748b" }, p: { id: "grp:" + h.base.slice(2), name: h.name } }); continue; } const l = lay.get(h.o.sys)!; out.push({ s: { id: h.o.sys, name: `Struktur 3D, ${l.label.toLowerCase()}`, icon: l.icon, color: l.color }, p: { id: "obj:" + h.o.n, name: nameOf(h.o.base) } }); } return out;
}

/** Buka struktur dari nama yang ditulis modul lain (Indonesia atau Latin). Bila modelnya tidak punya struktur itu, pengguna diberi tahu dan tubuh utuh tetap terbuka. */
export function openAnatCari(hub: HubView, nama: string) { setAnatMode("jelajah"); HL.tunda = (k) => { const r = cariStruktur(nama, 12), o = r.pas[0]?.o ?? r.lain[0]?.o; if (!o) { k.P.toast(`${nama} tidak ada pada model yang dipakai`); return; } segar(k); k.P.pilih(o, { fokus: true }); }; buka(hub); }
