/**
 * MedPro 5.1 — "Materi lengkap" penyakit: satu bab utuh bergaya buku ajar yang interaktif.
 * • Peta materi (14 bab) dengan progres "sudah paham", perkiraan waktu baca, dan dua mode: Baca utuh / Belajar bab per bab.
 * • Bab: pengertian & uraian naratif → epidemiologi & etiologi → patofisiologi (alur langkah demi langkah + "mengapa gejala muncul")
 *   → anamnesis terarah (kartu tanya-jawab) → pemeriksaan fisik (tertaut ke materi PF) → diagnosis & interpretasi penunjang
 *   → klasifikasi → diagnosis banding + pembeda → tata laksana bertahap (+ alur keputusan) → edukasi, pencegahan & kontrol
 *   → komplikasi & prognosis → tanda bahaya & rujukan → mutiara klinis → kasus klinis.
 * • Setiap bab diakhiri "Uji cepat" (1 soal tentang penyakitnya) dan tombol "Saya paham".
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { alatBab, babBerjalan, daftarIsi, tepatKe, tujuBab } from "./ui/bab";
import { catatBaca, selesaiBaca } from "./padu/bacaan";
import { Disease, LEVELS } from "./med-dis";
import { PLUS } from "./dz-plus-all";
import { patoMap } from "./dz-pato";
import { PF } from "./med-pf";
import { PFM } from "./med-pf-skdi";
import { deepOf, findDisease, frameOf, keyPoints, qa, redFlagsOf, splitTop } from "./dz51/index";
import { KIND_IC, QKind, chapterQ } from "./dz-quiz51";
import { klasTables, tandaT, txLead } from "./dz-extra";
import { drugById, openDrug } from "./medis";
import { openPf, openPfMat } from "./med-pfui";
import { anatForDisease, openAnat } from "./med-anat";
import { mlist } from "./med-ui";
import { store, save } from "./kit";
import { play } from "./sound";
import { rnChapterBox } from "./rn/ui";
import { pasangCariMateri } from "./ui/cari-materi";
import { BARU_T } from "./dz-plus-t";

interface BookState { done: Record<string, string[]>; mode: "utuh" | "bab"; at: Record<string, number>; q: Record<string, number>; /** penanda per bab */ mk?: Record<string, string[]> }
const bs = (hub: HubView) => { const s = store<BookState>(hub, "dzBook", () => ({ done: {}, mode: "utuh", at: {}, q: {} })); s.done ??= {}; s.at ??= {}; s.q ??= {}; s.mode ??= "utuh"; return s; };
export const bookDone = (hub: HubView, id: string) => bs(hub).done[id]?.length ?? 0;
/** Semua penanda bab: [id penyakit, id bab]. */
export const bookMarks = (hub: HubView): [string, string][] => Object.entries(bs(hub).mk ?? {}).flatMap(([d, c]) => c.map((x) => [d, x] as [string, string]));

interface Ch { id: string; ic: string; t: string; kinds: QKind[]; size: number; draw: (el: HTMLElement) => void }
export interface BookNav { openD: (id: string, tab?: string) => void; goTab: (tab: string) => void; onAllDone?: () => void }

const trimDot = (s: string) => s.replace(/\s+/g, " ").trim().replace(/[.;:,]+$/, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const isT = (d: Disease) => d.lvl === "4" || d.lvl === "4A";

// ------------------------------------------------------------------ komponen kecil
function para(el: HTMLElement, t: string, cls = "") { return el.createEl("p", { cls: "mp-md-p mp-ml-p " + cls, text: t }); }
function sub(el: HTMLElement, ic: string, t: string, note?: string) { const h = el.createDiv("mp-ml-sub"); h.createSpan({ cls: "mp-ml-subi", text: ic }); h.createSpan({ text: t }); if (note) h.createSpan({ cls: "mp-ml-subn", text: note }); return h; }
function autoNote(el: HTMLElement, t = "Disusun otomatis dari materi dasar — akan diperdalam bertahap.") { el.createDiv({ cls: "mp-ml-auto", text: `🤖 ${t}` }); }
function chips(el: HTMLElement, items: { t: string; on?: () => void; cls?: string }[]) { const w = el.createDiv("mp-dz-links mp-ml-chips"); for (const it of items) { const b = w.createEl(it.on ? "button" : "span", { cls: "mp-md-rchip " + (it.on ? "is-link " : "") + (it.cls ?? ""), text: it.t }); if (it.on) (b as HTMLButtonElement).onclick = it.on; } return w; }

/** Kartu tanya-jawab yang bisa diungkap satu per satu. */
function revealCards(el: HTMLElement, rows: [string, string][], label = "Ketuk kartu untuk melihat jawaban/temuan khas") {
	const top = el.createDiv("mp-ml-rvh");
	top.createSpan({ cls: "mp-small mp-muted", text: label });
	const all = top.createEl("button", { cls: "mp-ml-mini", text: "Buka semua" });
	const g = el.createDiv("mp-ml-rv");
	const cards: HTMLElement[] = [];
	rows.forEach(([q, a], i) => {
		const c = g.createEl("button", { cls: "mp-ml-rvc" + (a ? "" : " is-plain") });
		c.style.setProperty("--i", String(i));
		const h = c.createDiv("mp-ml-rvq"); h.createSpan({ cls: "mp-ml-rvn", text: String(i + 1) }); h.createSpan({ text: q });
		if (a) { c.createDiv({ cls: "mp-ml-rva", text: a }); c.onclick = () => c.toggleClass("is-open", !c.hasClass("is-open")); cards.push(c); }
	});
	if (!cards.length) all.remove();
	all.onclick = () => { const any = cards.some((c) => !c.hasClass("is-open")); cards.forEach((c) => c.toggleClass("is-open", any)); all.setText(any ? "Tutup semua" : "Buka semua"); };
}

/** Alur patofisiologi: tampil semua, atau "ikuti alur" langkah demi langkah. */
function chain(el: HTMLElement, steps: string[], color: string) {
	const w = el.createDiv("mp-ml-chain");
	w.style.setProperty("--c", color);
	const items = steps.map((s, i) => { const it = w.createDiv("mp-ml-cs"); it.createSpan({ cls: "mp-ml-csn", text: String(i + 1) }); it.createDiv({ cls: "mp-ml-cst", text: cap(trimDot(s)) }); return it; });
	if (steps.length < 3) return;
	const bar = el.createDiv("mp-ml-chainbar");
	const play1 = bar.createEl("button", { cls: "mp-ml-mini is-main", text: "▶ Ikuti alur langkah demi langkah" });
	let n = steps.length;
	const paint = () => items.forEach((it, i) => { it.toggleClass("is-hid", i >= n); it.toggleClass("is-new", i === n - 1 && n < steps.length + 1); });
	play1.onclick = () => {
		if (n >= steps.length) { n = 1; play1.setText("Langkah berikutnya ↓"); }
		else { n++; if (n >= steps.length) play1.setText("↺ Ulangi alur"); }
		paint(); items[n - 1]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
	};
}

/** Kartu balik "tanda → mengapa muncul". */
function whyCards(el: HTMLElement, pairs: [string, string][]) {
	el.createDiv({ cls: "mp-small mp-muted", text: "Tebak dulu mekanismenya, lalu ketuk kartu untuk membalik." });
	const g = el.createDiv("mp-pf-flips mp-ml-why");
	for (const [a, b] of pairs) {
		const c = g.createEl("button", { cls: "mp-pf-flip" });
		const inner = c.createDiv("mp-pf-flip-in");
		const f = inner.createDiv("mp-pf-flip-f"); f.createDiv({ cls: "mp-pf-flip-k", text: "Tanda/gejala" }); f.createDiv({ text: cap(a) });
		const bk = inner.createDiv("mp-pf-flip-b"); bk.createDiv({ cls: "mp-pf-flip-k", text: "Mengapa muncul" }); bk.createDiv({ text: cap(b) });
		c.onclick = () => c.toggleClass("is-flipped", !c.hasClass("is-flipped"));
	}
}

/** Langkah berurutan yang bisa dicentang. */
function stepper(el: HTMLElement, steps: string[], color: string) {
	const ol = el.createEl("ol", { cls: "mp-ml-steps" });
	ol.style.setProperty("--c", color);
	steps.forEach((s, i) => {
		const li = ol.createEl("li", { cls: "mp-ml-st" });
		li.createSpan({ cls: "mp-ml-stn", text: String(i + 1) });
		li.createDiv({ cls: "mp-ml-stt", text: cap(trimDot(s)) });
		const ok = li.createSpan({ cls: "mp-ml-stok" }); setIcon(ok, "check");
		li.onclick = () => li.toggleClass("is-done", !li.hasClass("is-done"));
	});
}

/** Tabel dua kolom ringan. */
function kvTable(el: HTMLElement, head: [string, string], rows: [string, string, (() => void)?][]) {
	const w = el.createDiv("mp-dzx-tw"); const sc = w.createDiv("mp-dzx-ts");
	const t = sc.createEl("table", { cls: "mp-dzx-t mp-ml-t" });
	const hr = t.createEl("thead").createEl("tr"); hr.createEl("th", { text: head[0] }); hr.createEl("th", { text: head[1] });
	const tb = t.createEl("tbody");
	for (const [a, b, go] of rows) {
		const tr = tb.createEl("tr");
		const th = tr.createEl("th");
		if (go) { const bb = th.createEl("button", { cls: "mp-ml-tlink", text: `${a} ↗` }); bb.onclick = go; } else th.setText(a);
		tr.createEl("td", { text: b || "—" });
	}
	return w;
}

// ------------------------------------------------------------------ uji cepat per bab
function quickQuiz(hub: HubView, host: HTMLElement, d: Disease, kinds: QKind[], onRight: () => void) {
	let seed = (Date.now() % 100000) + kinds.length * 13;
	const draw = () => {
		host.empty();
		const q = chapterQ(d, kinds, seed);
		if (!q) { host.createDiv({ cls: "mp-small mp-muted", text: "Belum ada soal untuk bab ini — coba kuis lengkap di tab Kuis & kartu." }); return; }
		const card = host.createDiv("mp-ml-qq");
		const k = card.createDiv("mp-ml-qk"); k.createSpan({ text: `${KIND_IC[q.kind]} ${q.kind}` }); k.createSpan({ cls: "mp-ml-qkx", text: "Uji cepat" });
		card.createDiv({ cls: "mp-ml-qt", text: q.q });
		if (q.sub) card.createDiv({ cls: "mp-ml-qs", text: q.sub });
		const ol = card.createDiv("mp-ml-qo");
		const btns = q.opts.map((o, i) => { const b = ol.createEl("button", { cls: "mp-ml-qb" }); b.createSpan({ cls: "mp-ml-qbl", text: "ABCD"[i] }); b.createSpan({ text: o }); return b; });
		btns.forEach((b, i) => b.onclick = () => {
			btns.forEach((x, j) => { x.disabled = true; if (j === q.ans) x.addClass("is-right"); });
			const ok = i === q.ans;
			if (!ok) b.addClass("is-wrong");
			play(ok ? "correct" : "wrong");
			const why = card.createDiv({ cls: "mp-ml-qw " + (ok ? "is-good" : "is-bad") });
			why.createSpan({ cls: "mp-strong", text: ok ? "✅ Tepat! " : "❌ Belum tepat. " });
			why.createSpan({ text: q.why });
			if (ok) { const s = bs(hub); s.q[d.id] = (s.q[d.id] ?? 0) + 1; save(hub); onRight(); }
			const nx = card.createDiv("mp-ml-qn");
			const a = nx.createEl("button", { cls: "mp-ml-mini is-main", text: "🔁 Soal lain" }); a.onclick = () => { seed += 101; draw(); };
		});
	};
	draw();
}

// ------------------------------------------------------------------ susun bab
function chapters(hub: HubView, d: Disease, nav: BookNav, color: string): Ch[] {
	const v = deepOf(d); const x = v.x; const p = PLUS[d.id]; const pm = patoMap(d); const fr = frameOf(d);
	const L = LEVELS[d.lvl];
	const size = (...xs: (string | string[] | undefined)[]) => xs.flat().filter(Boolean).join(" ").length;
	const out: Ch[] = [];
	const add = (c: Ch) => { if (c.size > 0) out.push(c); };

	add({ id: "inti", ic: "📖", t: "Pengertian & gambaran umum", kinds: ["Definisi", "Diagnosis"], size: size(d.def, x.nar) + 200, draw: (el) => {
		const df = el.createDiv("mp-ml-def"); df.createDiv({ cls: "mp-ml-defk", text: "Definisi" }); df.createDiv({ cls: "mp-ml-deft", text: d.def });
		if (d.en) df.createDiv({ cls: "mp-ml-defe", text: `🌐 ${d.en}` });
		for (const t of x.nar) para(el, t);
		if (!v.man.nar) autoNote(el, "Uraian ini dirangkai otomatis dari butir materi dasar.");
		const kp = el.createDiv("mp-ml-key"); kp.createDiv({ cls: "mp-ml-keyh", text: "🎯 Intinya" }); mlist(kp, keyPoints(d));
		if (L) { const r = el.createDiv("mp-ml-role"); r.style.setProperty("--c", L.color); r.createDiv({ cls: "mp-ml-roleh", text: `🩺 Kompetensi dokter umum — ${L.label}: ${L.short}` }); r.createDiv({ cls: "mp-small", text: L.desc }); }
	} });

	add({ id: "epi", ic: "🌏", t: "Epidemiologi, etiologi & faktor risiko", kinds: ["Etiologi"], size: size(d.epi, d.etio), draw: (el) => {
		if (d.epi.length) { sub(el, "🌏", "Epidemiologi"); mlist(el, d.epi); }
		if (d.etio.length) { sub(el, "🦠", "Etiologi & faktor risiko"); mlist(el, d.etio); }
		if (pm.a.length > d.etio.length) { sub(el, "⚡", "Pemicu & faktor risiko (peta patofisiologi)"); mlist(el, pm.a.filter((a) => !d.etio.some((e) => e.includes(a.slice(0, 18))))); }
	} });

	const steps = v.man.pato ? x.pato : pm.m.length ? pm.m : d.pato;
	const why = pm.g.filter(([, b]) => b && b.length > 4);
	add({ id: "pato", ic: "🧠", t: "Patofisiologi", kinds: ["Patofisiologi"], size: size(steps, why.map(([a, b]) => a + b), d.patol), draw: (el) => {
		if (d.pato.length && v.man.pato) { para(el, d.pato.join(" ")); }
		if (steps.length) { sub(el, "🔗", "Alur mekanisme", pm.rinci || v.man.pato ? undefined : "disusun dari materi"); chain(el, steps, color); }
		if (why.length) { sub(el, "❓", `Mengapa gejala muncul (${why.length})`); whyCards(el, why); }
		if (d.patol?.length) { sub(el, "🔬", "Patologi"); mlist(el, d.patol); }
		if (pm.k.length) { sub(el, "⛓️", "Bila berlanjut"); mlist(el, pm.k); }
		const b = el.createDiv("mp-ml-act"); const mm = b.createEl("button", { cls: "mp-ml-mini", text: "🧠 Buka mindmap patofisiologi" }); mm.onclick = () => nav.goTab("pato");
	} });

	const anam = x.anam.map(qa).sort((a, b) => +!a[1] - +!b[1]); // yang ada jawabannya lebih dulu
	add({ id: "klinis", ic: "🤒", t: "Manifestasi klinis & anamnesis terarah", kinds: ["Klinis", "Anamnesis", "Diagnosis"], size: size(d.klinis, x.klinis, x.anam, d.sub), draw: (el) => {
		sub(el, "🤒", "Gejala & tanda");
		mlist(el, [...d.klinis, ...x.klinis]);
		if (d.sub?.length) { sub(el, "🔀", "Variasi & subtipe"); mlist(el, d.sub); }
		sub(el, "🗣️", "Anamnesis terarah", v.man.anam ? "pertanyaan → jawaban khas" : undefined);
		if (v.man.anam) revealCards(el, anam);
		else { mlist(el, x.anam); autoNote(el, "Butir yang perlu digali disusun dari gambaran klinis; lengkapi dengan kerangka sistem di bawah."); }
		if (fr) {
			const k = el.createEl("details", { cls: "mp-ml-frame" });
			k.createEl("summary", { text: `🧭 Kerangka anamnesis sistem — ${fr.t}` });
			mlist(k, fr.anam);
		}
	} });

	const pfMats = PFM.filter((m) => m.dz.includes(d.id));
	const pfMods = d.pfMod.map((id) => PF.find((m) => m.id === id)).filter((m): m is NonNullable<typeof m> => !!m);
	add({ id: "pf", ic: "🩺", t: "Pemeriksaan fisik", kinds: ["Klinis"], size: size(d.pf) + (pfMats.length + pfMods.length) * 40, draw: (el) => {
		sub(el, "🩺", "Temuan pemeriksaan fisik khas");
		mlist(el, d.pf);
		const go = [...pfMats.map((m) => ({ t: `🧭 ${m.name}`, on: () => openPfMat(hub, m.id) })), ...pfMods.map((m) => ({ t: `${m.icon} Alur: ${m.name}`, on: () => openPf(hub, m.id) }))];
		if (go.length) { sub(el, "🔗", "Cara memeriksa (materi PF)"); chips(el, go); }
		if (fr?.pf.length) {
			const k = el.createEl("details", { cls: "mp-ml-frame" });
			k.createEl("summary", { text: `🧭 Pemeriksaan fisik kunci sistem — ${fr.t}` });
			chips(k, fr.pf.filter(([, id]) => PFM.some((m) => m.id === id)).map(([t, id]) => ({ t, on: () => openPfMat(hub, id) })));
		}
		const an = anatForDisease(d.id);
		if (an.length) { sub(el, "🫀", "Anatomi terkait (atlas 3D)"); chips(el, an.slice(0, 10).map(({ s: sy, p: pt }) => ({ t: `${sy.icon} ${pt.name}`, on: () => openAnat(hub, sy.id, pt.id) }))); }
	} });

	add({ id: "dx", ic: "🎯", t: "Diagnosis & pemeriksaan penunjang", kinds: ["Penunjang"], size: size(d.dx, d.lab, x.pj.map(([a, b]) => a + b), p?.lab?.flat()), draw: (el) => {
		sub(el, "🎯", "Kriteria / langkah diagnosis"); mlist(el, d.dx);
		if (x.pj.length) { sub(el, "🧪", "Interpretasi penunjang", "pemeriksaan → hasil khas"); kvTable(el, ["Pemeriksaan", "Hasil khas & maknanya"], x.pj.map(([a, b]) => [a, b])); }
		else if (d.lab?.length) { sub(el, "🧪", "Pemeriksaan penunjang"); mlist(el, d.lab); }
		if (p?.lab) {
			const g = el.createDiv("mp-dzx-lab");
			const c1 = g.createDiv("mp-dzx-labc is-fktp"); c1.createDiv({ cls: "mp-dzx-labh", text: "🏥 Tersedia di Puskesmas/klinik" }); mlist(c1, p.lab[0].length ? p.lab[0] : ["— (diagnosis klinis)"]);
			const c2 = g.createDiv("mp-dzx-labc is-rs"); c2.createDiv({ cls: "mp-dzx-labh", text: "🏨 Perlu rujukan/laboratorium RS" }); mlist(c2, p.lab[1].length ? p.lab[1] : ["—"]);
		}
		if (fr?.pj.length) { const k = el.createEl("details", { cls: "mp-ml-frame" }); k.createEl("summary", { text: `🧭 Penunjang dasar sistem — ${fr.t}` }); mlist(k, fr.pj); }
		const b = el.createDiv("mp-ml-act"); const t = b.createEl("button", { cls: "mp-ml-mini", text: "🧮 Skor & kode diagnosis di tab Diagnosis & PF" }); t.onclick = () => nav.goTab("dx");
	} });

	if (d.klas.length) add({ id: "klas", ic: "🗂️", t: "Klasifikasi & derajat", kinds: ["Klinis"], size: size(d.klas), draw: (el) => klasTables(el, d) });

	const bd = x.bd;
	add({ id: "ddx", ic: "⚖️", t: "Diagnosis banding", kinds: ["Pembeda", "Diagnosis"], size: size(bd.map(([a, b]) => a + b)), draw: (el) => {
		para(el, `Pikirkan penyakit-penyakit berikut sebelum memastikan ${d.name}. Kolom kanan menunjukkan ciri yang mengarah ke penyakit pembanding — bila ciri itu ada, pertimbangkan ulang diagnosis Anda.`, "mp-small");
		kvTable(el, ["Diagnosis banding", "Pembeda / ciri yang mengarah ke sana"], bd.map(([n, w]) => { const hit = findDisease(n, d.id); return [n, w, hit ? () => nav.openD(hit.id, "ringkas") : undefined] as [string, string, (() => void)?]; }));
		if (!v.man.bd) autoNote(el, "Pembeda diambil dari catatan materi & gambaran klinis penyakit pembanding.");
		const b = el.createDiv("mp-ml-act"); const c = b.createEl("button", { cls: "mp-ml-mini is-main", text: "⚖️ Bandingkan berdampingan" }); c.onclick = () => nav.goTab("__compare");
	} });

	const drugs = [...new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter((s): s is string => !!s))])].map((id) => drugById(hub.plugin, id)).filter((x2): x2 is NonNullable<typeof x2> => !!x2);
	add({ id: "tx", ic: "💊", t: "Tata laksana", kinds: ["Terapi", "Langkah"], size: size(x.tl, d.farm, d.non, p?.pre), draw: (el) => {
		sub(el, "🪜", isT(d) ? "Langkah tata laksana" : "Langkah di layanan primer", v.man.tl ? "ketuk langkah yang sudah dikuasai" : "disusun dari materi");
		stepper(el, x.tl, color);
		try { txLead(hub, el, d); } catch (e) { console.error(e); }
		if (d.farm.length) { sub(el, "💊", "Farmakologi"); mlist(el, d.farm); }
		if (d.non.length) { sub(el, "🥗", "Nonfarmakologi"); mlist(el, d.non); }
		if (drugs.length) { sub(el, "💉", "Monografi obat terkait"); chips(el, drugs.slice(0, 14).map((dr) => ({ t: `💊 ${dr.name}`, on: () => openDrug(hub, dr.id) }))); }
		const b = el.createDiv("mp-ml-act");
		if (d.rx.length) { const r = b.createEl("button", { cls: "mp-ml-mini is-main", text: `📝 Resep panduan (${d.rx.length})` }); r.onclick = () => nav.goTab("rx"); }
		const pp = b.createEl("button", { cls: "mp-ml-mini", text: "👪 Anak, hamil, menyusui, lansia" }); pp.onclick = () => nav.goTab("pop");
	} });

	add({ id: "edu", ic: "💬", t: "Edukasi, pencegahan & pemantauan", kinds: ["Edukasi", "Pencegahan"], size: size(d.edu, p?.cegah, p?.ktrl), draw: (el) => {
		if (d.edu.length) { sub(el, "💬", "Edukasi pasien & keluarga"); mlist(el, d.edu); }
		const cg = (p?.cegah ?? []).filter((c) => c !== "—");
		if (cg.length) { sub(el, "🛡️", "Pencegahan"); mlist(el, cg); }
		if (p?.ktrl?.length) { sub(el, "📅", isT(d) ? "Kontrol, pemantauan & target" : "Tindak lanjut & rujuk balik"); mlist(el, p.ktrl); }
		tandaT(el, d.id, BARU_T.has(`${d.id}:ktrl`) ? "ktrl" : "cegah");
		const b = el.createDiv("mp-ml-act"); const s = b.createEl("button", { cls: "mp-ml-mini", text: "💬 Leaflet & kalimat edukasi siap bagikan" }); s.onclick = () => nav.goTab("pasien");
	} });

	const pk = ([["a", "🧒", "Anak"], ["h", "🤰", "Kehamilan"], ["m", "🤱", "Menyusui"], ["l", "👵", "Lansia"]] as const).filter((r) => p?.pop?.[r[0]]);
	if (pk.length) add({ id: "pop", ic: "👪", t: "Anak, hamil, menyusui & lansia", kinds: ["Terapi"], size: size(pk.map((r) => p?.pop?.[r[0]] ?? "")), draw: (el) => {
		for (const [k, ic, t] of pk) { sub(el, ic, t); para(el, p?.pop?.[k] ?? ""); }
		tandaT(el, d.id, "pop");
		const b = el.createDiv("mp-ml-act"); const s = b.createEl("button", { cls: "mp-ml-mini", text: "💊 Status obat per kelompok" }); s.onclick = () => nav.goTab("pop");
	} });

	const komp = [...(d.komp ?? []), ...x.komp];
	add({ id: "komp", ic: "⚠️", t: "Komplikasi & prognosis", kinds: ["Komplikasi"], size: size(komp, p?.prog), draw: (el) => {
		if (komp.length) { sub(el, "⚠️", "Komplikasi"); mlist(el, komp.flatMap((k) => (k.length > 140 ? splitTop(k) : [k]))); }
		if (p?.prog) { sub(el, "📈", "Prognosis"); para(el, p.prog); }
	} });

	const rf = redFlagsOf(d);
	add({ id: "rujuk", ic: "🚑", t: "Tanda bahaya & kriteria rujukan", kinds: ["Tanda bahaya"], size: size(rf, d.rujuk, p?.ke), draw: (el) => {
		if (rf.length) { const b = el.createDiv("mp-dzx-rf"); const h = b.createDiv("mp-dzx-rfh"); h.createSpan({ text: "🚨 Tanda bahaya" }); h.createSpan({ cls: "mp-dzx-rfs", text: "tangani/rujuk segera" }); const ul = b.createEl("ul"); for (const t of rf) ul.createEl("li", { text: t }); }
		if (d.rujuk?.length) { sub(el, "🚑", "Kriteria rujukan"); mlist(el, d.rujuk); }
		if (p?.ke) el.createDiv({ cls: "mp-dzx-ke", text: `🏥 Rujuk ke: ${p.ke}` });
		if (fr?.red.length) { const k = el.createEl("details", { cls: "mp-ml-frame" }); k.createEl("summary", { text: `🧭 Tanda bahaya umum sistem — ${fr.t}` }); mlist(k, fr.red); }
	} });

	const pearls = [...x.pearl, ...(v.man.pearl ? p?.hy ?? [] : [])];
	add({ id: "pearl", ic: "⭐", t: "Mutiara klinis & poin ujian", kinds: ["Klinis", "Pembeda", "Terapi"], size: size(pearls, p?.mn), draw: (el) => {
		if (pearls.length) { const k = el.createDiv("mp-ml-pearls"); for (const t of [...new Set(pearls)]) { const r = k.createDiv("mp-ml-pearl"); r.createSpan({ cls: "mp-ml-pearli", text: "⭐" }); r.createDiv({ text: t }); } }
		if (p?.mn) el.createDiv({ cls: "mp-dzx-mn", text: `🧠 Mnemonik: ${p.mn}` });
	} });

	add({ id: "kasus", ic: "🩺", t: "Kasus klinis", kinds: ["Kasus"], size: size(x.kasus.s, x.kasus.a), draw: (el) => {
		const c = el.createDiv("mp-ml-case");
		c.createDiv({ cls: "mp-ml-casek", text: v.man.kasus ? "📋 Skenario" : "📋 Skenario (disusun dari materi)" });
		c.createDiv({ cls: "mp-ml-cases", text: x.kasus.s });
		c.createDiv({ cls: "mp-ml-caseq", text: `❓ ${x.kasus.q ?? "Apa diagnosis yang paling mungkin, dan apa langkah awal Anda?"}` });
		const think = c.createDiv({ cls: "mp-ml-think", text: "🤔 Pikirkan jawaban Anda dulu (diagnosis, dasar diagnosis, langkah awal), lalu buka pembahasan." });
		const ans = c.createDiv("mp-ml-casea"); ans.createDiv({ cls: "mp-strong", text: "💡 Pembahasan" }); ans.createDiv({ text: x.kasus.a });
		const b = c.createEl("button", { cls: "mp-ml-mini is-main", text: "Buka pembahasan" });
		b.onclick = () => { c.addClass("is-open"); think.remove(); b.remove(); };
		const act = el.createDiv("mp-ml-act");
		const qz = act.createEl("button", { cls: "mp-ml-mini is-main", text: "🧠 Kerjakan kuis 10 soal penyakit ini" }); qz.onclick = () => nav.goTab("quiz");
	} });
	return out;
}

// ------------------------------------------------------------------ halaman
export function dzBookTab(hub: HubView, body: HTMLElement, d: Disease, nav: BookNav, color: string) {
	const s = bs(hub);
	const chs = chapters(hub, d, nav, color);
	const done = new Set((s.done[d.id] ?? []).filter((id) => chs.some((c) => c.id === id)));
	const v = deepOf(d);
	const mins = Math.max(3, Math.round(chs.reduce((a, c) => a + c.size, 0) / 1000));
	const wrap = body.createDiv("mp-ml");
	wrap.style.setProperty("--c", color);

	// ---- peta materi
	const map = wrap.createDiv("mp-ml-map");
	const mh = map.createDiv("mp-ml-maph");
	const mt = mh.createDiv("mp-grow");
	mt.createDiv({ cls: "mp-ml-mapt", text: "📘 Materi lengkap" });
	mt.createDiv({ cls: "mp-ml-maps", text: `${chs.length} bab · ± ${mins} menit baca${v.written ? " · ✍️ materi pendalaman 5.1" : ""}` });
	const ring = mh.createDiv("mp-ml-ring");
	const seg = map.createDiv("mp-ml-seg");
	const mU = seg.createEl("button", { cls: "mp-ml-segb" + (s.mode === "utuh" ? " is-on" : ""), text: "📜 Baca utuh" });
	const mB = seg.createEl("button", { cls: "mp-ml-segb" + (s.mode === "bab" ? " is-on" : ""), text: "🎯 Belajar bab per bab" });
	const toc = map.createDiv("mp-ml-toc");
	const tocBtns: Record<string, HTMLButtonElement> = {};
	chs.forEach((c, i) => {
		const b = toc.createEl("button", { cls: "mp-ml-tc" });
		b.style.setProperty("--i", String(i));
		b.createSpan({ cls: "mp-ml-tcn", text: String(i + 1) });
		b.createSpan({ cls: "mp-ml-tci", text: c.ic });
		b.createSpan({ cls: "mp-ml-tct", text: c.t });
		b.createSpan({ cls: "mp-ml-tcok", text: "✓" });
		b.onclick = () => goCh(i, true);
		b.toggleClass("is-mark", !!s.mk?.[d.id]?.includes(c.id)); tocBtns[c.id] = b;
	});
	const paint = () => {
		const n = chs.filter((c) => done.has(c.id)).length;
		ring.empty();
		ring.style.setProperty("--p", String(Math.round((n * 100) / chs.length)));
		ring.createDiv({ cls: "mp-ml-ringv", text: `${n}/${chs.length}` });
		ring.createDiv({ cls: "mp-ml-ringl", text: "dipahami" });
		for (const c of chs) tocBtns[c.id].toggleClass("is-done", done.has(c.id));
		const cur = s.at[d.id] ?? 0;
		chs.forEach((c, i) => tocBtns[c.id].toggleClass("is-cur", s.mode === "bab" && i === cur));
		isi?.paint(s.mode === "bab" ? cur : -1);
	};
	const isi = daftarIsi(hub, wrap, () => chs.map((c) => ({ t: c.t, ic: c.ic, done: done.has(c.id), mark: !!s.mk?.[d.id]?.includes(c.id) })), (i) => goCh(i, true));
	const mark = (c: Ch, on: boolean) => {
		const before = done.size;
		if (on) done.add(c.id); else done.delete(c.id);
		s.done[d.id] = [...done]; save(hub); paint();
		if (on && done.size === chs.length && before < chs.length) { selesaiBaca(hub, "dz", d.id); play("victory"); nav.onAllDone?.(); celebrate(); }
	};

	const baca = (i: number) => { const c = chs[i]; if (c && done.size < chs.length) { if (i > 0) s.at[d.id] = i; catatBaca(hub, { j: "dz", id: d.id, n: d.name, bab: c.id, bt: c.t, i, dari: chs.length }); } };
	const area = wrap.createDiv("mp-ml-area"); babBerjalan(area, () => (s.mode === "utuh" ? chEls : []), (i) => { chs.forEach((c, j) => tocBtns[c.id].toggleClass("is-cur", i === j)); isi.paint(i); baca(i); });
	const chEls: HTMLElement[] = [];
	const renderCh = (host: HTMLElement, c: Ch, i: number) => {
		const sec = host.createDiv("mp-ml-ch" + (done.has(c.id) ? " is-done" : ""));
		sec.setAttr("data-ch", c.id);
		const h = sec.createDiv("mp-ml-chh");
		h.createSpan({ cls: "mp-ml-chn", text: String(i + 1) });
		h.createSpan({ cls: "mp-ml-chi", text: c.ic });
		h.createEl("h3", { cls: "mp-ml-cht", text: c.t });
		const ok = h.createSpan({ cls: "mp-ml-chok" }); setIcon(ok, "check-circle-2");
		const b = sec.createDiv("mp-ml-chb");
		alatBab(hub, h, sec, b, { judul: `${d.name} — ${c.t}`, bab: c.t, lipat: s.mode === "utuh", tanda: () => !!s.mk?.[d.id]?.includes(c.id), setTanda: (on) => { s.mk ??= {}; const L = (s.mk[d.id] ?? []).filter((x) => x !== c.id); if (on) L.push(c.id); if (L.length) s.mk[d.id] = L; else delete s.mk[d.id]; save(hub); tocBtns[c.id].toggleClass("is-mark", on); } });
		try { c.draw(b); } catch (e) { console.error(e); b.createDiv({ cls: "mp-small mp-muted", text: "Bab ini gagal ditampilkan." }); }
		try { rnChapterBox(hub, b, d.id, c.id); } catch (e) { console.error(e); }
		const f = sec.createDiv("mp-ml-chf");
		const qb = f.createEl("button", { cls: "mp-ml-mini", text: "🧠 Uji cepat" });
		const pk = f.createEl("button", { cls: "mp-ml-mini mp-ml-pk" + (done.has(c.id) ? " is-on" : ""), text: done.has(c.id) ? "✓ Sudah paham" : "Saya paham bab ini" });
		const qh = sec.createDiv("mp-ml-qhost");
		qb.onclick = () => { qb.remove(); quickQuiz(hub, qh, d, c.kinds, () => { if (!done.has(c.id)) { mark(c, true); sec.addClass("is-done"); pk.addClass("is-on"); pk.setText("✓ Sudah paham"); } }); };
		pk.onclick = () => {
			const on = !done.has(c.id); mark(c, on); sec.toggleClass("is-done", on); pk.toggleClass("is-on", on); pk.setText(on ? "✓ Sudah paham" : "Saya paham bab ini");
			if (on && s.mode === "bab" && i < chs.length - 1) window.setTimeout(() => goCh(i + 1, true), 280);
		};
		return sec;
	};
	const celebrate = () => {
		const c = wrap.createDiv("mp-ml-yay");
		c.createDiv({ cls: "mp-ml-yayt", text: "🎉 Semua bab sudah dipahami!" });
		c.createDiv({ cls: "mp-small", text: "Kunci pemahaman dengan kuis 10 soal dan kartu hafalan berjeda." });
		const r = c.createDiv("mp-ml-act");
		const a = r.createEl("button", { cls: "mp-ml-mini is-main", text: "🧠 Kuis penyakit ini" }); a.onclick = () => nav.goTab("quiz");
		const x = r.createEl("button", { cls: "mp-ml-mini", text: "Tutup" }); x.onclick = () => c.remove();
		c.scrollIntoView({ behavior: "smooth", block: "nearest" });
	};
	const goCh = (i: number, scroll: boolean) => {
		if (s.mode === "utuh") { chEls[i]?.scrollIntoView({ behavior: scroll ? "smooth" : "auto", block: "start" }); chEls[i]?.addClass("is-flash"); window.setTimeout(() => chEls[i]?.removeClass("is-flash"), 900); return; }
		s.at[d.id] = Math.max(0, Math.min(chs.length - 1, i)); baca(s.at[d.id]); save(hub); drawArea(); paint();
		if (scroll) area.scrollIntoView({ behavior: "smooth", block: "start" });
	};
	const drawArea = () => {
		area.empty(); chEls.length = 0;
		if (s.mode === "utuh") { chs.forEach((c, i) => chEls.push(renderCh(area, c, i))); }
		else {
			const i = Math.min(s.at[d.id] ?? 0, chs.length - 1);
			const dots = area.createDiv("mp-ml-dots");
			chs.forEach((c, j) => { const dt = dots.createEl("button", { cls: "mp-ml-dot" + (j === i ? " is-cur" : "") + (done.has(c.id) ? " is-done" : ""), attr: { "aria-label": c.t, title: c.t } }); dt.onclick = () => goCh(j, false); });
			renderCh(area, chs[i], i);
			const nv = area.createDiv("mp-mx-secnav mp-ml-nav");
			for (const [j, lbl, cls] of [[i - 1, "← Bab sebelumnya", "is-prev"], [i + 1, "Bab berikutnya →", "is-next"]] as const) {
				const c = chs[j]; if (!c) { nv.createDiv(); continue; }
				const b = nv.createEl("button", { cls: "mp-mx-pn " + cls }); b.createDiv({ cls: "mp-small mp-muted", text: lbl }); b.createDiv({ cls: "mp-strong", text: `${c.ic} ${c.t}` }); b.onclick = () => goCh(j, true);
			}
		}
	};
	const cari = pasangCariMateri(hub, seg, area, { satuBab: () => s.mode === "bab", semuaBab: () => mU.click() });
	mU.onclick = () => { s.mode = "utuh"; save(hub); mU.addClass("is-on"); mB.removeClass("is-on"); drawArea(); paint(); cari.segarkan(); };
	mB.onclick = () => { s.mode = "bab"; save(hub); mB.addClass("is-on"); mU.removeClass("is-on"); drawArea(); paint(); cari.segarkan(); };
	/* tujuan dari luar: sesudah gulir ke bagian "Materi lengkap" (90 md) supaya keduanya tidak berebut */ const keBab = (ch: string, tunda: number) => { const j = chs.findIndex((c) => c.id === ch); if (j < 0) return; tujuBab(wrap); if (s.mode === "bab") { s.at[d.id] = j; drawArea(); paint(); } window.setTimeout(() => { const e = s.mode === "bab" ? area : chEls[j]; if (!e?.isConnected) return; tepatKe(e); e.addClass("is-flash"); window.setTimeout(() => e.removeClass("is-flash"), 900); }, tunda); };
	KINI = { id: d.id, el: wrap, go: keBab }; const ke = Date.now() - JT < 1e4 ? JUMP : ""; JUMP = ""; drawArea(); paint(); if (ke) keBab(ke, 160);
	body.createDiv({ cls: "mp-small mp-muted mp-ml-foot", text: `Materi ditulis ulang dengan bahasa sendiri merujuk PPK FKTP, PNPK, pedoman organisasi profesi, WHO, CMDT 2026 & Macleod 15th ed. — rincian sumber di tab Sumber. Selalu verifikasi dengan pedoman terbaru.` });
}

let JUMP = "", JT = 0, KINI: { id: string; el: HTMLElement; go: (ch: string, tunda: number) => void } | null = null;
/** Minta halaman materi lengkap membuka bab tertentu. Bila materi yang sama sudah tergambar, langsung digulir. Permintaan yang tidak terpakai hangus dalam 10 detik, jadi tidak pernah terbawa ke penyakit lain. */
export function bookJump(ch: string, id = "") { JUMP = ch; JT = Date.now(); const k = KINI?.el; if (k?.isConnected && (!id || KINI?.id === id)) tujuBab(k); window.setTimeout(() => { if (JUMP === ch && k?.isConnected && KINI?.el === k && (!id || KINI.id === id)) { JUMP = ""; KINI.go(ch, 60); } }, 140); }
