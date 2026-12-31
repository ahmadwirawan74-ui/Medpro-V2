/**
 * Bagian tambahan halaman Penyakit (6.x–8.x) dengan komponen asli 5.13 (accordion, tabel, chip, tombol):
 *   Ruang klinis · Alur klinis · Peta pengetahuan · Poin & kasus — tab opsional SETELAH 12 tab asli (tidak menambah hitungan progres)
 *   Konteks cepat — laci berisi fakta, banding, obat, alat, catatan, materi terkait; bisa dibuka dari tab mana pun
 *   Penjelajah obat di tab Tata laksana.
 * Seluruh isi berasal dari database penyakit; tidak ada temuan, diagnosis, atau terapi yang diisi otomatis.
 */
import { Notice } from "obsidian";
import { practiceStrip } from "../arena";
import { bookDone, bookJump } from "../dz-book";
import { PLUS, redFlagBox, redFlags, table, txLead } from "../dz-extra";
import { quizBest } from "../dz-learn";
import { deepOf, findDisease } from "../dz51/index";
import { openGeoTopic } from "../geo/epi-card";
import { topicsForDisease } from "../geo/kemenkes";
import type { HubView } from "../hub-view";
import { anatForDisease, openAnat } from "../med-anat";
import { cpptPrefill, dariMateri } from "../med-cppt";
import { LEVELS, rowsOf, type Disease } from "../med-dis";
import { PF } from "../med-pf";
import { openPf } from "../med-pfui";
import { SKDI_ROWS } from "../med-skdi";
import { acc, mlist } from "../med-ui";
import { drugById, med, openDrug } from "../medis";
import { bentukDari, gambarBentuk } from "../resep/bentuk";
import { kilat } from "../resep/kilat";
import { addCompare } from "../obat-x";
import { racikForDz, racikLoad } from "../racik";
import { progForDisease } from "../rehab/data";
import { openRehabFromLink } from "../rehab/link";
import { addDrugToRx, rxForDisease } from "../rx-pro";
import { pvDisease, pvDrug } from "../shell/preview";
import { SK26_LONG, sk26Of } from "../skd26";
import { dsConfirm, dsDrawer } from "../ui/ds";
import { hoverCard } from "../ui/hover";
import { btn } from "../util";
import { allRows, openDisease } from "./keadaan";
import { clinicalWs, knowledgeGraph } from "./klinis";

export const EXTRA_TABS: [string, string, string][] = [["ws", "Ruang klinis", "🩺"], ["alur", "Alur klinis", "🧭"], ["graf", "Peta pengetahuan", "🔗"], ["poin", "Poin & kasus", "💡"]];
export interface Nav { goTab: (t: string) => void; cmp: () => void; memo: () => void; isMemo: boolean }

const links = (h: HTMLElement) => h.createDiv("mp-dz-links");
const chip = (h: HTMLElement, t: string, on?: () => void) => { const b = h.createEl(on ? "button" : "span", { cls: "mp-md-rchip" + (on ? " is-link" : ""), text: t }); if (on) (b as HTMLButtonElement).onclick = on; return b; };
/** Daftar yang panjang diringkas; sisanya dibuka di tempat. */
const singkat = (h: HTMLElement, L: string[] | undefined, n = 6) => { if (!L?.length) return; mlist(h, L.slice(0, n)); if (L.length > n) { const b = btn(h, { text: `${L.length - n} butir lagi`, icon: "chevron-down", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { mlist(h, L.slice(n)); b.remove(); } }); } };
export const obatDz = (hub: HubView, d: Disease) => [...new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter((v): v is string => !!v))])].map((id) => drugById(hub.plugin, id)).filter((x): x is NonNullable<typeof x> => !!x);
/** Tabel banding: nama bisa dibuka, pratinjau saat diarahkan. */
function banding(hub: HubView, h: HTMLElement, d: Disease) {
	const L = deepOf(d).x.bd; if (!L.length) return; const w = table(h, { t: "", h: ["Diagnosis banding", "Ciri yang mengarah ke sana"], r: L.map(([n, x]) => [n, x || "–"]) });
	w.querySelectorAll("tbody th").forEach((th, i) => { const x = findDisease(L[i][0], d.id); if (!x) return; th.empty(); const b = th.createEl("button", { cls: "mp-dz-lk", text: L[i][0], attr: { type: "button" } }); b.onclick = () => openDisease(hub, x.id); hoverCard(b, (c) => pvDisease(c, x)); });
}

export function extraView(hub: HubView, b: HTMLElement, d: Disease, tab: string, o: Nav) {
	if (tab === "ws") clinicalWs(hub, b, d, o.goTab, (id) => openDisease(hub, id));
	else if (tab === "graf") knowledgeGraph(hub, b, d, (id) => openDisease(hub, id));
	else if (tab === "alur") alur(hub, b, d, o);
	else poin(hub, b, d, o);
}

/** Alur kerja di depan pasien: Kenali → Periksa → Singkirkan → Tangani → Pantau → Rujuk. */
function alur(hub: HubView, b: HTMLElement, d: Disease, o: Nav) {
	const x = deepOf(d).x, pl = PLUS[d.id]; redFlagBox(b, d);
	const W = b.createEl("ol", { cls: "mp-dza" }); let n = 0;
	const st = (t: string, s: string, tone: string, f: (h: HTMLElement) => void) => { const l = W.createEl("li", { cls: tone ? "is-" + tone : "" }); l.createSpan({ cls: "mp-dza-n", text: String(++n) }); const c = l.createDiv("mp-dza-c"), h = c.createDiv("mp-dza-h"); h.createDiv({ cls: "mp-dza-t", text: t }); h.createDiv({ cls: "mp-small mp-muted", text: s }); f(c); };
	const sub = (h: HTMLElement, t: string) => h.createDiv({ cls: "mp-dza-k", text: t });
	st("Kenali", "keluhan & tanda", "", (c) => { singkat(c, d.klinis, 5); if (x.anam.length) btn(links(c), { text: "Anamnesis terarah", icon: "message-circle", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { bookJump("klinis"); o.goTab("buku"); } }); });
	st("Periksa & pastikan", "pemeriksaan fisik, kriteria, penunjang", "", (c) => { sub(c, "Kriteria & langkah"); singkat(c, d.dx, 5); if (d.pf.length) { sub(c, "Pemeriksaan fisik"); singkat(c, d.pf, 4); } if (x.pj.length) table(c, { t: "", h: ["Penunjang", "Hasil khas & maknanya"], r: x.pj.slice(0, 6).map(([p, q]) => [p, q]) }); btn(links(c), { text: "Skor, kode, dan PF lengkap", icon: "target", cls: "mp-btn-ghost mp-btn-sm", onClick: () => o.goTab("dx") }); });
	if (x.bd.length) st("Singkirkan", "diagnosis banding", "", (c) => banding(hub, c, d));
	st("Tangani", d.lvl[0] === "4" ? "tuntas di layanan primer" : "terapi awal, lalu rujuk", "go", (c) => { const s = c.createEl("ol", { cls: "mp-dza-s" }); for (const t of x.tl.length ? x.tl : d.farm) s.createEl("li", { text: t }); const a = links(c); if (d.rx.length) btn(a, { text: `Resep panduan (${d.rx.length})`, icon: "file-text", cls: "mp-btn-primary mp-btn-sm", onClick: () => o.goTab("rx") }); btn(a, { text: "Tata laksana lengkap", icon: "pill", cls: "mp-btn-sm", onClick: () => o.goTab("tx") }); btn(a, { text: "Pakai di CPPT", icon: "clipboard-plus", cls: "mp-btn-ghost mp-btn-sm", onClick: () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }], p: dariMateri([...d.farm.slice(0, 3), ...d.edu.slice(0, 2)]) }) }); });
	const ed = [...(pl?.ktrl ?? []), ...d.edu]; if (ed.length) st("Pantau & edukasi", "kontrol, target, pesan untuk pasien", "", (c) => { singkat(c, ed, 6); btn(links(c), { text: "Leaflet & kalimat edukasi", icon: "share-2", cls: "mp-btn-ghost mp-btn-sm", onClick: () => o.goTab("pasien") }); });
	if (d.rujuk?.length || pl?.ke) st("Rujuk", pl?.ke ? `ke ${pl.ke}` : "bila ada salah satu", "red", (c) => singkat(c, d.rujuk, 8));
	txLead(hub, b, d);
}

/** Poin ujian, kasus klinis, dan pembeda yang sering diuji. */
function poin(hub: HubView, b: HTMLElement, d: Disease, o: Nav) {
	const v = deepOf(d), pl = PLUS[d.id], P = [...new Set([...v.x.pearl, ...(pl?.hy ?? [])])];
	if (P.length || pl?.mn) { const s = acc(b, "💡", "Mutiara klinis & poin ujian", true, "is-amber"); singkat(s, P, 12); if (pl?.mn) { const n = s.createDiv("mp-dzp-mn"); n.createSpan({ cls: "mp-dza-k", text: "Mnemonik" }); n.createDiv({ text: pl.mn }); } }
	const K = v.x.kasus, c = acc(b, "🧑‍⚕️", "Kasus klinis", true, "is-accent"); c.createEl("p", { cls: "mp-md-p", text: K.s }); c.createDiv({ cls: "mp-strong", text: K.q ?? "Apa diagnosis yang paling mungkin, dan apa langkah awal Anda?" });
	const bt = btn(links(c), { text: "Buka pembahasan", icon: "lightbulb", cls: "mp-btn-sm", onClick: () => { bt.remove(); const a = c.createDiv("mp-dzp-a"); a.createDiv({ cls: "mp-dza-k", text: "Pembahasan" }); a.createEl("p", { text: K.a }); } });
	if (v.x.bd.length) banding(hub, acc(b, "⚖️", "Pembeda yang sering diuji", true), d);
	if (d.dx.length) singkat(acc(b, "🎯", "Kriteria diagnosis", false), d.dx, 8);
	const a = links(b); btn(a, { text: "Kuis 10 soal", icon: "brain", cls: "mp-btn-primary", onClick: () => o.goTab("quiz") }); btn(a, { text: o.isMemo ? "Matikan mode hafalan" : "Mode hafalan", icon: "eye-off", onClick: o.memo }); btn(a, { text: "Bandingkan penyakit", icon: "scale", cls: "mp-btn-ghost", onClick: o.cmp });
	try { practiceStrip(hub, b, "penyakit", d.id); } catch (e) { console.error(e); }
}

/** Obat yang disebut materi ini + aksi cepat. Tidak membuat resep otomatis. */
export function txExplorer(hub: HubView, b: HTMLElement, d: Disease) {
	const ds = d.drugs.map((id) => drugById(hub.plugin, id)).filter((x): x is NonNullable<typeof x> => !!x); if (!ds.length) return;
	const w = acc(b, "💊", `Obat dalam materi ini (${ds.length})`, false); w.createDiv({ cls: "mp-small mp-muted", text: "Pilihan terapi di materi bersifat umum dan tidak otomatis berlaku untuk setiap pasien. Tambahkan ke resep hanya setelah menilai pasien." });
	for (const x of ds.slice(0, 18)) {
		const c = w.createDiv("mp-dzo"), t = c.createEl("button", { cls: "mp-dzo-t", attr: { type: "button" } }); t.createDiv({ cls: "mp-strong", text: x.name }); t.createDiv({ cls: "mp-small mp-muted", text: x.cls }); gambarBentuk(t, bentukDari(x.preps[0], x.name), 34); t.onclick = () => kilat(hub, x); hoverCard(t, (k) => pvDrug(k, x));
		btn(c, { text: "Bandingkan", icon: "scale", cls: "mp-btn-ghost mp-btn-sm", onClick: () => addCompare(hub, x.id) }); btn(c, { text: "Cek interaksi", icon: "zap", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { const m = med(hub.plugin); if (!m.inter.includes(x.id)) m.inter.push(x.id); hub.plugin.requestSave(); new Notice(`${x.name} masuk daftar cek interaksi (${m.inter.length} obat)`); } });
		btn(c, { text: "Kandidat resep", icon: "plus", cls: "mp-btn-ghost mp-btn-sm", onClick: async () => { if (await dsConfirm(hub.contentEl, { title: `Tambahkan ${x.name} ke draf resep?`, message: "Dosis diisi dari regimen database dan wajib Anda periksa sesuai kondisi pasien (umur, berat badan, ginjal, alergi, kehamilan).", confirm: "Tambahkan" })) addDrugToRx(hub, x.id); } });
	}
}

/** Laci "Konteks cepat": semua yang terkait penyakit ini tanpa meninggalkan bagian yang sedang dibaca. */
export function konteks(hub: HubView, d: Disease, goTab: (t: string) => void) {
	dsDrawer(hub.contentEl, d.name, (h, close) => {
		const p = hub.plugin, m = med(p), pergi = (f: () => void) => () => { close(); f(); };
		const sec = (t: string) => { h.createDiv({ cls: "mp-dza-k", text: t }); return h.createDiv("mp-dzk"); };
		const f = sec("Fakta cepat"), kv = (k: string, v: string) => { if (!v) return; const r = f.createDiv("mp-dzk-kv"); r.createSpan({ text: k }); r.createSpan({ text: v }); }, L = LEVELS[d.lvl], s26 = sk26Of(d.id), q = quizBest(hub, d.id);
		kv("ICD-10", d.icd ?? ""); kv("Kompetensi SKDI", `${d.lvl}${L ? ` · ${L.short}` : ""}`); kv("SKD 2026", s26 ? SK26_LONG[s26] : "tidak tercantum"); kv("Bab dipahami", `${bookDone(hub, d.id)} dari 14`); kv("Kuis terbaik", q ? `${Math.round(q.best)}%` : ""); kv("Rujuk ke", PLUS[d.id]?.ke ?? "");
		const R = redFlags(d); if (R.length) { const r = sec("Tanda bahaya"); r.addClass("is-red"); mlist(r, R); }
		const bd = deepOf(d).x.bd; if (bd.length) { const g = sec("Diagnosis banding"); for (const [n, w] of bd.slice(0, 7)) { const x = findDisease(n, d.id), r = g.createEl(x ? "button" : "div", { cls: "mp-dzk-r" }); r.createDiv({ cls: "mp-strong", text: n }); if (w) r.createDiv({ cls: "mp-small mp-muted", text: w }); if (x) (r as HTMLButtonElement).onclick = pergi(() => openDisease(hub, x.id)); } }
		const O = obatDz(hub, d); if (O.length) { const g = links(sec("Obat terkait")); for (const x of O.slice(0, 14)) chip(g, x.name, pergi(() => openDrug(hub, x.id))); }
		const A = links(sec("Alat terkait")); if (d.rx.length) chip(A, "Tulis resep", pergi(() => rxForDisease(hub, d))); chip(A, "Skor & kalkulator", pergi(() => goTab("dx"))); chip(A, "Ruang klinis", pergi(() => goTab("ws")));
		for (const id of d.pfMod.slice(0, 3)) { const x = PF.find((y) => y.id === id); if (x) chip(A, `PF: ${x.name}`, pergi(() => openPf(hub, x.id))); }
		for (const { s: sy, p: pt } of anatForDisease(d.id).slice(0, 3)) chip(A, `3D: ${pt.name}`, pergi(() => openAnat(hub, sy.id, pt.id)));
		for (const x of progForDisease(d.id).slice(0, 2)) chip(A, `Rehab: ${x.t}`, pergi(() => openRehabFromLink(hub, x.id)));
		for (const x of racikForDz(d.id).slice(0, 2)) chip(A, `Racik: ${x.name}`, pergi(() => racikLoad(hub, x.id)));
		let geo: string[] = []; try { geo = topicsForDisease(d.id); } catch { /* */ } if (geo.length) chip(A, `Peta: ${geo[0]}`, pergi(() => openGeoTopic(hub, geo[0])));
		const nk = `dz:${d.id}`, n = sec("Catatan pribadi"), st = createDiv({ cls: "mp-small mp-muted" }), ta = n.createEl("textarea", { cls: "mp-md-note", attr: { rows: "4", placeholder: "Kasus, tips konsulen, atau sumber lain", "aria-label": "Catatan pribadi" } }); n.appendChild(st);
		ta.value = m.notes[nk] ?? rowsOf(d.id).map((i) => m.notes[`skdi:${SKDI_ROWS[i]?.[3]}`]).find(Boolean) ?? ""; let t = 0; ta.oninput = () => { st.setText("Menyimpan…"); window.clearTimeout(t); t = window.setTimeout(() => { m.notes[nk] = ta.value; p.requestSave(); st.setText("Tersimpan"); }, 400); };
		const me = allRows().find((r) => r.d?.id === d.id), rel = me ? allRows().filter((r) => r.d && r.d.id !== d.id && r.sys.id === me.sys.id && r.cat === me.cat).slice(0, 6) : []; if (rel.length) { const g = links(sec("Materi sekelompok")); for (const r of rel) chip(g, r.d!.name, pergi(() => openDisease(hub, r.d!.id))); }
		if (d.src.length) { const r = sec("Referensi"), ol = r.createEl("ol", { cls: "mp-dza-s" }); for (const x of d.src.slice(0, 5)) ol.createEl("li", { text: x }); btn(r, { text: "Semua sumber & pembaruan", icon: "library", cls: "mp-btn-ghost mp-btn-sm", onClick: pergi(() => goTab("src")) }); }
	});
}
