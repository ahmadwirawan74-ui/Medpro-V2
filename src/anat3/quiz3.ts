/**
 * MedPro 3.0 — kuis atlas 3D: tunjuk (dengan pembersih penghalang otomatis), sebut nama (sorot tembus),
 * spot test ala OSCE anatomi (pin bernomor + timer + jawaban ketik), kuis klinis berbasis kasus, dan kuis OIIA otot.
 */
import { AObj, latinFull, nameOf, objects, sysGeo } from "../anat3d-store";
import { record } from "./mastery58";
import { aid } from "../aid/index";
import { med } from "../medis";
import { play } from "../sound";
import { confetti } from "../util";
import { Ctx, findAll, Mode, regMode } from "./ctx";
import { canon, search3 } from "./search";

interface QStore { anatBest?: Record<string, number> }
const best = (c: Ctx) => ((med(c.hub.plugin) as ReturnType<typeof med> & QStore).anatBest ??= {});
const shuffle = <T>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Kumpulan soal: struktur bernama yang cukup besar di lapisan yang tampil. */
function pool(c: Ctx, minR = 0.012): AObj[] {
	const lay = new Set(c.layers()); const seen = new Set<string>();
	return objects().filter((o) => {
		if (!lay.has(o.sys) || o.defHidden || o.r < minR || seen.has(o.base)) return false;
		const id = aid(o.base)?.id; if (!id || seen.has("#" + id)) return false;
		seen.add("#" + id);
		if (o.sys === "9" && !/region|fossa|triangle/i.test(o.base)) return false;
		seen.add(o.base); return true;
	});
}
/** Titik permukaan target yang menghadap kamera (pusat kotak struktur melengkung seperti iga/arteri sering berada di luar mesh). */
function anchor(q: AObj, toCam: number[]): [number, number, number] {
	try {
		const P = sysGeo(q.sys).pos; const want = [q.c[0] + toCam[0] * q.r, q.c[1] + toCam[1] * q.r, q.c[2] + toCam[2] * q.r];
		let best = -1, bd = Infinity; const step = Math.max(1, Math.floor(q.vn / 4000));
		for (let k = q.v0; k < q.v0 + q.vn; k += step) { const dx = P[k * 3] - want[0], dy = P[k * 3 + 1] - want[1], dz = P[k * 3 + 2] - want[2]; const d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = k; } }
		if (best >= 0) return [P[best * 3], P[best * 3 + 1], P[best * 3 + 2]];
	} catch { /* pakai pusat */ }
	return [q.c[0], q.c[1], q.c[2]];
}
/** Arahkan kamera ke sisi yang menghadap target lalu sembunyikan struktur yang menghalanginya (tanpa menyorot target). */
function reveal(c: Ctx, q: AObj, hidden: AObj[]) {
	const v = c.v;
	c.v.show(hidden); hidden.length = 0;
	const side = q.c[2] < -0.035 ? "belakang" : Math.abs(q.c[0]) > 0.16 ? (q.c[0] < 0 ? "kanan" : "kiri") : "depan";
	v.view(side as "depan", false);
	// geser target ke tengah layar dengan jarak sedang (tidak terlalu dekat agar tetap menantang)
	const cam = v.getCam(); const dir = [cam.p[0] - cam.t[0], cam.p[1] - cam.t[1], cam.p[2] - cam.t[2]]; const L = Math.hypot(dir[0], dir[1], dir[2]) || 1;
	const dist = Math.max(0.45, Math.min(1.6, q.r * 9));
	const a = anchor(q, [dir[0] / L, dir[1] / L, dir[2] / L]);
	v.setCam({ t: a, p: [a[0] + (dir[0] / L) * dist, a[1] + (dir[1] / L) * dist, a[2] + (dir[2] / L) * dist] }, false);
	window.setTimeout(() => {
		const rect = v.canvas.getBoundingClientRect();
		const px = rect.left + rect.width / 2, py = rect.top + rect.height / 2;
		const hits = v.raycastAll(px, py);
		const k = hits.findIndex((h) => h.o.base === q.base);
		const occ = (k >= 0 ? hits.slice(0, k) : hits.slice(0, 6)).map((h) => h.o).filter((o) => o.base !== q.base);
		const uniq = [...new Map(occ.map((o) => [o.i, o])).values()];
		if (uniq.length) { v.hide(uniq); hidden.push(...uniq); }
		v.requestRender();
	}, 60);
}
/** Ketukan dianggap benar bila target ada di 3 lapis teratas sepanjang sinar ketukan. */
function tapHits(c: Ctx, ev: { x: number; y: number }, bases: Set<string>): { ok: boolean; first: AObj | null } {
	const hs = c.v.raycastAll(ev.x, ev.y).filter((h) => { const sm = c.v.sys.get(h.o.sys); return !sm || sm.opacity > 0.3; });
	const uniq: AObj[] = []; for (const h of hs) if (!uniq.some((u) => u.base === h.o.base)) uniq.push(h.o);
	return { ok: uniq.slice(0, 3).some((o) => bases.has(o.base)), first: uniq[0] ?? null };
}
function header(el: HTMLElement, title: string, i: number, n: number, score: number) {
	el.createDiv({ cls: "mp-x3-ph", text: title });
	el.createDiv({ cls: "mp-x3-qmeta", text: `Soal ${Math.min(i + 1, n)} dari ${n} · skor ${score}` });
	const bar = el.createDiv("mp-x3-qbar"); bar.createDiv().style.width = `${(i / n) * 100}%`;
}
function result(c: Ctx, el: HTMLElement, key: string, score: number, n: number, again: () => void, extra?: (el: HTMLElement) => void) {
	const pct = Math.round((score / Math.max(1, n)) * 100); const B = best(c); B[key] = Math.max(B[key] ?? 0, pct);
	c.hub.plugin.addCoins(score * 2); c.hub.plugin.requestSave();
	const card = el.createDiv("mp-x3-card"); card.createEl("h3", { cls: "mp-x3-name", text: `${score}/${n} benar (${pct}%)` });
	card.createDiv({ cls: "mp-small mp-muted", text: `Skor terbaik: ${B[key]}% · +${score * 2} koin` });
	if (pct >= 80) { play("chime"); if (c.hub.plugin.data.settings.confetti !== false) confetti(card); }
	extra?.(card);
	const r = card.createDiv("mp-x3-row"); const b = r.createEl("button", { cls: "mp-btn mp-btn-primary", text: "Ulangi" }); b.onclick = again;
}

// ================================================================ 1. KUIS TUNJUK
const TJ = { qs: [] as AObj[], i: 0, score: 0, lock: false, hidden: [] as AObj[], fb: "" };
const TUNJUK: Mode = {
	id: "q:tunjuk", cat: "kuis", icon: "👆", label: "Kuis tunjuk", desc: "Nama struktur ditampilkan — ketuk letaknya di model. Kamera diarahkan dan struktur penghalang disingkirkan otomatis agar target bisa dijangkau.",
	enter(c) { c.v.quiz = true; start(c); },
	exit(c) { c.v.quiz = false; c.v.show(TJ.hidden); TJ.hidden = []; c.v.select(null); c.v.setGlow([]); },
	pick(c, _o, ev) {
		if (TJ.lock || TJ.i >= TJ.qs.length) return;
		const q = TJ.qs[TJ.i]; const r = tapHits(c, ev, new Set([q.base]));
		TJ.lock = true;
		record(q.base, r.ok);
		if (r.ok) { TJ.score++; play("correct"); c.v.select(q); c.v.setGlow([q], 0x22c55e); TJ.fb = "✓ Tepat!"; }
		else { play("wrong"); c.v.select(q, r.first ? [r.first.i] : []); c.v.setGlow([q]); TJ.fb = r.first ? `✗ Itu ${nameOf(r.first)}. Yang benar bercahaya biru.` : "✗ Belum tepat."; }
		c.redraw();
		window.setTimeout(() => { TJ.i++; TJ.fb = ""; TJ.lock = false; next(c); }, r.ok ? 1100 : 2300);
	},
	panel(c, el) {
		if (TJ.i >= TJ.qs.length) { result(c, el, "3d-tunjuk", TJ.score, TJ.qs.length, () => { start(c); c.redraw(); }); return; }
		header(el, "👆 Kuis tunjuk", TJ.i, TJ.qs.length, TJ.score);
		const q = TJ.qs[TJ.i];
		const card = el.createDiv("mp-x3-qcard"); card.createDiv({ cls: "mp-x3-qlabel", text: "Ketuk struktur ini pada model:" });
		card.createDiv({ cls: "mp-x3-qname", text: nameOf(q) }); const la = latinFull(q.base); if (la && la !== nameOf(q.base)) card.createDiv({ cls: "mp-small mp-muted", text: la });
		if (TJ.fb) card.createDiv({ cls: "mp-x3-fb " + (TJ.fb.startsWith("✓") ? "is-ok" : "is-bad"), text: TJ.fb });
		const r = el.createDiv("mp-x3-row");
		const h = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "💡 Petunjuk lokasi" }); h.onclick = () => { c.v.focus([q]); c.toast(aid(q.base)?.d?.split(".")[0] ?? "Lihat bagian tengah layar"); };
		const s = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "🙈 Tunjukkan" }); s.onclick = () => { if (TJ.lock) return; TJ.lock = true; c.v.select(q); c.v.setGlow([q]); c.v.focus([q]); TJ.fb = "Ini dia — ingat letaknya."; c.redraw(); window.setTimeout(() => { TJ.i++; TJ.fb = ""; TJ.lock = false; next(c); }, 1800); };
	},
};
function start(c: Ctx) { const p = pool(c); TJ.qs = shuffle(p).slice(0, Math.min(10, p.length)); TJ.i = 0; TJ.score = 0; TJ.fb = ""; TJ.lock = false; if (!TJ.qs.length) c.toast("Aktifkan lapisan lain agar soal cukup"); next(c); }
function next(c: Ctx) { c.v.select(null); c.v.setGlow([]); const q = TJ.qs[TJ.i]; if (q) reveal(c, q, TJ.hidden); else { c.v.show(TJ.hidden); TJ.hidden = []; } c.redraw(); }

// ================================================================ 2. KUIS NAMA
const NM = { qs: [] as AObj[], i: 0, score: 0, lock: false, opts: [] as AObj[], pick: "" };
const NAMA: Mode = {
	id: "q:nama", cat: "kuis", icon: "🏷️", label: "Kuis nama", desc: "Struktur bercahaya tembus (selalu terlihat walau tertutup). Pilih nama yang benar.",
	enter(c) { c.v.quiz = true; nmStart(c); },
	exit(c) { c.v.quiz = false; c.v.setGlow([]); c.v.select(null); },
	panel(c, el) {
		if (NM.i >= NM.qs.length) { result(c, el, "3d-nama", NM.score, NM.qs.length, () => { nmStart(c); c.redraw(); }); return; }
		header(el, "🏷️ Kuis nama", NM.i, NM.qs.length, NM.score);
		const q = NM.qs[NM.i];
		el.createDiv({ cls: "mp-x3-qlabel", text: "Struktur yang bercahaya biru adalah…" });
		const box = el.createDiv("mp-x3-opts");
		for (const o of NM.opts) {
			const b = box.createEl("button", { cls: "mp-x3-opt", text: nameOf(o.base) });
			if (NM.pick) { if (o.base === q.base) b.addClass("is-ok"); else if (o.base === NM.pick) b.addClass("is-bad"); b.disabled = true; }
			b.onclick = () => { if (NM.lock) return; NM.lock = true; NM.pick = o.base; record(q.base, o.base === q.base); if (o.base === q.base) { NM.score++; play("correct"); } else play("wrong"); c.redraw(); window.setTimeout(() => { NM.i++; NM.pick = ""; NM.lock = false; nmNext(c); }, 1300); };
		}
	},
};
function nmStart(c: Ctx) { const p = pool(c); NM.qs = shuffle(p).slice(0, Math.min(10, p.length)); NM.i = 0; NM.score = 0; nmNext(c); }
function nmNext(c: Ctx) {
	const q = NM.qs[NM.i]; if (!q) { c.v.setGlow([]); c.redraw(); return; }
	const p = pool(c).filter((x) => x.base !== q.base);
	const near = p.filter((x) => x.sys === q.sys).sort((a, b) => Math.hypot(a.c[0] - q.c[0], a.c[1] - q.c[1], a.c[2] - q.c[2]) - Math.hypot(b.c[0] - q.c[0], b.c[1] - q.c[1], b.c[2] - q.c[2]));
	NM.opts = shuffle([q, ...shuffle(near.slice(0, 8)).slice(0, 3)]);
	c.v.select(q); c.v.setGlow([q]); c.v.focus([q]); c.redraw();
}

// ================================================================ 3. SPOT TEST OSCE
const SP = { qs: [] as AObj[], i: 0, ans: [] as string[], ok: [] as boolean[], t: 45, left: 45, timer: 0, running: false };
function judge(q: AObj, ans: string): boolean {
	const a = canon(ans); if (a.length < 3) return false;
	const names = [nameOf(q.base), latinFull(q.base), q.base, aid(q.base)?.aw ?? ""].map((x) => canon(x));
	if (names.some((n) => n.includes(a) && a.length >= Math.min(6, n.length * 0.5))) return true;
	return search3(ans, 3).some((h) => h.base === q.base || h.name === nameOf(q.base));
}
function spStop() { window.clearInterval(SP.timer); SP.timer = 0; }
function spShow(c: Ctx) {
	const q = SP.qs[SP.i]; c.v.pins = c.v.pins.filter((p) => !p.id?.startsWith("osce"));
	if (!q) { spStop(); c.v.setGlow([]); c.redraw(); return; }
	c.v.select(null); c.v.setGlow([q], 0xf59e0b); c.v.focus([q]);
	c.v.pins.push({ c: q.c, text: String(SP.i + 1), color: "#f59e0b", big: true, id: "osce" });
	SP.left = SP.t; spStop(); SP.running = true;
	SP.timer = window.setInterval(() => { SP.left--; const tEl = c.stage.ownerDocument.querySelector(".mp-x3-timer"); if (tEl) tEl.textContent = `⏱ ${SP.left}s`; if (SP.left <= 0) spAnswer(c, ""); }, 1000);
	c.redraw();
}
function spAnswer(c: Ctx, a: string) {
	const q = SP.qs[SP.i]; if (!q) return; spStop();
	SP.ans[SP.i] = a; SP.ok[SP.i] = judge(q, a); play(SP.ok[SP.i] ? "correct" : "wrong");
	SP.i++; spShow(c);
}
const SPOT: Mode = {
	id: "q:spot", cat: "kuis", icon: "⏱️", label: "Spot test (OSCE anatomi)", desc: "Seperti ujian praktikum: pin bernomor menunjuk struktur, tulis namanya (Latin/Indonesia/awam diterima) sebelum waktu habis.",
	enter(c) { c.v.quiz = true; SP.running = false; SP.qs = []; c.redraw(); },
	exit(c) { spStop(); c.v.quiz = false; c.v.setGlow([]); c.v.pins = c.v.pins.filter((p) => !p.id?.startsWith("osce")); },
	panel(c, el) {
		if (!SP.running && !SP.qs.length) {
			el.createDiv({ cls: "mp-x3-ph", text: "⏱️ Spot test (OSCE anatomi)" });
			el.createDiv({ cls: "mp-small mp-muted", text: "Pilih lapisan yang ingin diujikan (mis. Tulang atau Otot) di panel lapisan, lalu mulai. Struktur ditandai pin oranye; ketik namanya." });
			const r = el.createDiv("mp-x3-row"); r.createSpan({ text: "Waktu per stase" });
			const sel = r.createEl("select", { cls: "dropdown" }); for (const s of [20, 30, 45, 60, 90]) sel.createEl("option", { value: String(s), text: `${s} detik` }); sel.value = String(SP.t);
			sel.onchange = () => (SP.t = Number(sel.value));
			const r2 = el.createDiv("mp-x3-row"); r2.createSpan({ text: "Jumlah stase" });
			const ns = r2.createEl("select", { cls: "dropdown" }); for (const n of [5, 10, 15, 20]) ns.createEl("option", { value: String(n), text: String(n) }); ns.value = "10";
			const b = el.createEl("button", { cls: "mp-btn mp-btn-primary", text: "▶ Mulai spot test" });
			b.onclick = () => { const p = pool(c, 0.015); SP.qs = shuffle(p).slice(0, Math.min(Number(ns.value), p.length)); SP.i = 0; SP.ans = []; SP.ok = []; if (!SP.qs.length) { c.toast("Soal belum cukup"); return; } spShow(c); };
			return;
		}
		if (SP.i >= SP.qs.length) {
			SP.running = false;
			result(c, el, "3d-osce", SP.ok.filter(Boolean).length, SP.qs.length, () => { SP.qs = []; c.redraw(); }, (card) => {
				const t = card.createEl("table", { cls: "mp-x3-table" }); const h = t.createEl("tr"); for (const x of ["#", "Jawaban Anda", "Kunci"]) h.createEl("th", { text: x });
				SP.qs.forEach((q, i) => { const tr = t.createEl("tr", { cls: SP.ok[i] ? "is-ok" : "is-bad" }); tr.createEl("td", { text: String(i + 1) }); tr.createEl("td", { text: SP.ans[i] || "—" }); tr.createEl("td", { text: nameOf(q) }); tr.onclick = () => { c.v.setGlow([q]); c.v.focus([q]); }; });
			});
			return;
		}
		header(el, "⏱️ Spot test", SP.i, SP.qs.length, SP.ok.filter(Boolean).length);
		el.createDiv({ cls: "mp-x3-timer", text: `⏱ ${SP.left}s` });
		el.createDiv({ cls: "mp-x3-qlabel", text: `Stase ${SP.i + 1}: sebutkan struktur yang ditunjuk pin oranye.` });
		const inp = el.createEl("input", { type: "text", cls: "mp-x3-in mp-x3-ans", attr: { placeholder: "Ketik nama (Latin/Indonesia)…", autocomplete: "off", spellcheck: "false" } });
		inp.onkeydown = (e) => { if (e.key === "Enter") spAnswer(c, inp.value); };
		window.setTimeout(() => inp.focus(), 50);
		const r = el.createDiv("mp-x3-row");
		const ok = r.createEl("button", { cls: "mp-btn mp-btn-primary", text: "Jawab" }); ok.onclick = () => spAnswer(c, inp.value);
		const sk = r.createEl("button", { cls: "mp-btn mp-btn-ghost", text: "Lewati" }); sk.onclick = () => spAnswer(c, "");
	},
};

// ================================================================ 4. KUIS KLINIS
interface Vig { q: string; ans: string[]; layers: string[]; side?: "l" | "r"; why: string }
const VIGS: Vig[] = [
	{ q: "Pasien tidak bisa mengekstensikan pergelangan tangan (wrist drop) setelah fraktur batang humerus. Tunjuk saraf yang cedera.", ans: ["Radial nerve", "Deep branch of radial nerve"], layers: ["7", "1"], side: "r", why: "N. radialis berjalan di sulkus spiralis humerus sehingga rentan cedera pada fraktur batang humerus." },
	{ q: "Setelah dislokasi bahu anterior, abduksi lengan lemah dan kulit di atas deltoid mati rasa. Tunjuk saraf yang cedera.", ans: ["Axillary nerve"], layers: ["7", "1"], side: "r", why: "N. aksilaris melingkari kolum bedah humerus dan mempersarafi deltoid serta kulit badge area." },
	{ q: "Setelah mastektomi dengan diseksi aksila, tepi medial skapula menonjol saat pasien mendorong dinding. Tunjuk sarafnya.", ans: ["Long thoracic nerve"], layers: ["7", "1"], side: "r", why: "N. torakikus longus mempersarafi m. serratus anterior; lesinya menyebabkan winged scapula." },
	{ q: "Jari manis dan kelingking membentuk cakar (claw hand) disertai atrofi otot interoseus. Tunjuk saraf yang terlibat.", ans: ["Ulnar nerve", "Deep branch of ulnar nerve"], layers: ["7", "1"], side: "r", why: "N. ulnaris mempersarafi lumbrikal III–IV dan semua interoseus." },
	{ q: "Wanita hamil mengeluh kesemutan ibu jari hingga jari manis terutama malam hari; uji Phalen positif. Tunjuk struktur yang menekan sarafnya.", ans: ["Flexor retinaculum of wrist", "Median nerve"], layers: ["4", "7", "1"], side: "r", why: "Sindrom terowongan karpal: n. medianus tertekan di bawah retinakulum fleksor." },
	{ q: "Setelah gips tungkai bawah, pasien tidak bisa mengangkat ujung kaki (foot drop). Tunjuk saraf yang tertekan di kolum fibula.", ans: ["Common fibular nerve"], layers: ["7", "1"], side: "r", why: "N. peroneus komunis berjalan superfisial melingkari kolum fibula." },
	{ q: "Nyeri awal di sekitar pusar lalu berpindah ke kanan bawah disertai demam. Tunjuk organ penyebabnya.", ans: ["Vermiform appendix"], layers: ["8"], why: "Apendisitis: nyeri viseral T10 lalu nyeri somatik di titik McBurney." },
	{ q: "Nyeri perut kanan atas setelah makan berlemak, napas tertahan saat ditekan di bawah iga kanan. Tunjuk organnya.", ans: ["Gallbladder"], layers: ["8"], why: "Tanda Murphy positif pada kolesistitis akut." },
	{ q: "Remaja terbentur pelipis, sempat sadar lalu kesadarannya menurun cepat. Tunjuk arteri yang kemungkinan robek.", ans: ["Middle meningeal artery"], layers: ["5", "1"], side: "r", why: "Robekan a. meningea media di bawah pterion → hematoma epidural (lucid interval)." },
	{ q: "Pasien ulkus duodenum posterior muntah darah masif. Tunjuk arteri yang tererosi.", ans: ["Gastroduodenal artery"], layers: ["5", "8"], why: "A. gastroduodenalis berjalan di belakang bulbus duodenum." },
	{ q: "EKG: ST elevasi di II, III, aVF disertai bradikardia. Tunjuk arteri koroner yang tersumbat.", ans: ["Right coronary artery"], layers: ["5"], why: "Infark inferior umumnya akibat oklusi RCA (sistem dominan kanan), RCA juga memperdarahi nodus AV." },
	{ q: "EKG: ST elevasi V1–V4 dengan syok kardiogenik. Tunjuk arteri yang tersumbat.", ans: ["Anterior interventricular artery"], layers: ["5"], why: "Oklusi LAD proksimal menyebabkan infark anterior luas." },
	{ q: "Lidah menyimpang ke KANAN saat dijulurkan disertai atrofi lidah kanan. Tunjuk saraf yang lesi.", ans: ["Hypoglossal nerve (XII)"], layers: ["7", "1"], side: "r", why: "Lesi LMN n. hipoglosus: lidah menyimpang ke sisi lesi." },
	{ q: "Kelopak mata kanan turun total, bola mata ke bawah-luar, pupil melebar. Tunjuk saraf yang tertekan.", ans: ["Oculomotor nerve (III)"], layers: ["7", "1"], side: "r", why: "Paresis n. III kompresif (aneurisma PComm/herniasi unkus) — pupil ikut terkena." },
	{ q: "Pria dengan kanker lambung datang dengan benjolan keras di atas tulang selangka kiri. Tunjuk kelompok KGB tersebut.", ans: ["Supraclavicular nodes"], layers: ["6", "1"], side: "l", why: "KGB Virchow (supraklavikula kiri) menerima limfe dari abdomen melalui duktus torasikus." },
	{ q: "Luka tusuk di segitiga femoral; pasien tidak bisa meluruskan lutut dan paha depan mati rasa. Tunjuk saraf yang cedera.", ans: ["Femoral nerve"], layers: ["7", "1"], side: "r", why: "N. femoralis mempersarafi m. quadriceps dan kulit paha anterior." },
	{ q: "Saat berdiri dengan kaki kanan, panggul kiri turun (Trendelenburg positif). Tunjuk otot yang lemah.", ans: ["Gluteus medius muscle", "Gluteus minimus muscle"], layers: ["4", "1"], side: "r", why: "M. gluteus medius-minimus (n. gluteus superior) menstabilkan panggul saat berdiri satu kaki." },
	{ q: "Setelah jatuh bertumpu tangan, nyeri tekan di snuffbox anatomis walau foto awal normal. Tunjuk tulangnya.", ans: ["Scaphoid bone"], layers: ["1"], side: "r", why: "Fraktur skafoid sering tersembunyi; risiko nekrosis avaskular kutub proksimal." },
	{ q: "Balita menangis dan tidak mau menggerakkan lengan setelah ditarik tangannya. Tunjuk ligamen yang terlepas dari kaput radius.", ans: ["Annular ligament of radius"], layers: ["3", "1"], side: "r", why: "Pulled elbow: kaput radius tergelincir dari lig. anulare." },
	{ q: "Atlet mendengar bunyi 'pop' di belakang tumit; uji Thompson positif. Tunjuk strukturnya.", ans: ["Calcaneal tendon"], layers: ["4", "1"], side: "r", why: "Ruptur tendon Achilles." },
	{ q: "Korban kecelakaan motor dengan memar perut kiri atas mengeluh nyeri bahu kiri. Tunjuk organ yang kemungkinan ruptur.", ans: ["Spleen"], layers: ["6", "8"], why: "Tanda Kehr: darah di bawah diafragma kiri mengiritasi n. frenikus (C4)." },
	{ q: "Pasien dengan adenoma hipofisis kehilangan penglihatan tepi kedua sisi (hemianopia bitemporal). Tunjuk struktur yang tertekan.", ans: ["Optic chiasm"], layers: ["7"], why: "Serabut nasal yang menyilang di kiasma tertekan dari bawah." },
	{ q: "Keseleo inversi pergelangan kaki saat bermain bola; nyeri di depan maleolus lateral. Tunjuk ligamen yang paling sering robek.", ans: ["Anterior talofibular ligament"], layers: ["3", "1"], side: "r", why: "ATFL adalah ligamen lateral terlemah." },
	{ q: "Nyeri pinggang menjalar ke betis belakang dan telapak kaki, refleks Achilles menurun. Tunjuk diskus yang paling mungkin mengalami herniasi.", ans: ["Intervertebral disc L5-S1", "Nucleus pulposus L5-S1"], layers: ["3", "1"], why: "HNP L5–S1 menekan radiks S1." },
	{ q: "Intubasi dan ventilasi gagal (CICO). Tunjuk lokasi krikotirotomi.", ans: ["Median cricothyroid ligament"], layers: ["3", "1"], why: "Membran krikotiroid di antara kartilago tiroid dan krikoid." },
	{ q: "Anak dengan tonsilitis berulang memiliki KGB teraba di bawah sudut rahang. Tunjuk KGB tersebut.", ans: ["Jugulodigastric node"], layers: ["6", "1"], side: "r", why: "Nodus jugulodigastrik = KGB tonsil." },
	{ q: "Pasien ikterus dengan tinja dempul akibat batu empedu tersangkut. Tunjuk salurannya.", ans: ["Bile duct"], layers: ["8"], why: "Batu di duktus koledokus menyebabkan ikterus obstruktif." },
	{ q: "Pasien tidak bisa berjinjit dan refleks Achilles hilang setelah luka di fossa poplitea. Tunjuk sarafnya.", ans: ["Tibial nerve"], layers: ["7", "1"], side: "r", why: "N. tibialis mempersarafi otot betis (plantar fleksor)." },
];
const KL = { qs: [] as Vig[], i: 0, score: 0, lock: false, fb: "", hidden: [] as AObj[] };
const KLINIS: Mode = {
	id: "q:klinis", cat: "kuis", icon: "🩺", label: "Kuis klinis", desc: "Kasus singkat → tunjuk struktur anatomi yang bertanggung jawab. Menghubungkan anatomi dengan keluhan pasien.",
	enter(c) { c.v.quiz = true; KL.qs = shuffle(VIGS).slice(0, 10); KL.i = 0; KL.score = 0; klShow(c); },
	exit(c) { c.v.quiz = false; c.v.show(KL.hidden); KL.hidden = []; c.v.setGlow([]); c.v.select(null); },
	pick(c, _o, ev) {
		const q = KL.qs[KL.i]; if (!q || KL.lock) return;
		const ans = findAll(objects(), q.ans, q.side); const r = tapHits(c, ev, new Set(ans.map((o) => o.base)));
		KL.lock = true;
		if (r.ok) { KL.score++; play("correct"); KL.fb = "✓ Benar! " + q.why; c.v.setGlow(ans, 0x22c55e); }
		else { play("wrong"); KL.fb = `✗ ${r.first ? "Itu " + nameOf(r.first) + ". " : ""}Jawaban: ${ans[0] ? nameOf(ans[0]) : q.ans[0]}. ${q.why}`; c.v.setGlow(ans); c.v.focus(ans); }
		c.redraw();
	},
	panel(c, el) {
		if (KL.i >= KL.qs.length) { result(c, el, "3d-klinis", KL.score, KL.qs.length, () => { KL.qs = shuffle(VIGS).slice(0, 10); KL.i = 0; KL.score = 0; klShow(c); }); return; }
		header(el, "🩺 Kuis klinis", KL.i, KL.qs.length, KL.score);
		const q = KL.qs[KL.i];
		el.createDiv({ cls: "mp-x3-vig", text: q.q });
		if (KL.fb) el.createDiv({ cls: "mp-x3-fb " + (KL.fb.startsWith("✓") ? "is-ok" : "is-bad"), text: KL.fb });
		const r = el.createDiv("mp-x3-row");
		if (KL.lock) { const n = r.createEl("button", { cls: "mp-btn mp-btn-primary", text: "Soal berikutnya →" }); n.onclick = () => { KL.i++; KL.fb = ""; KL.lock = false; klShow(c); }; }
		else { const s = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "🙈 Tunjukkan jawaban" }); s.onclick = () => { const ans = findAll(objects(), q.ans, q.side); KL.lock = true; KL.fb = `Jawaban: ${ans[0] ? nameOf(ans[0]) : q.ans[0]}. ${q.why}`; c.v.setGlow(ans); c.v.focus(ans); c.redraw(); }; }
	},
};
function klShow(c: Ctx) {
	const q = KL.qs[KL.i]; c.v.setGlow([]); c.v.select(null); c.v.show(KL.hidden); KL.hidden = [];
	if (!q) { c.redraw(); return; }
	c.setLayers(q.layers); c.v.showAll();
	const ans = findAll(objects(), q.ans, q.side); if (ans[0]) reveal(c, ans[0], KL.hidden);
	c.redraw();
}

// ================================================================ 5. KUIS OIIA
const OI = { qs: [] as AObj[], i: 0, score: 0, kind: "v" as "v" | "a" | "o", opts: [] as string[], pick: "", right: "" };
const OIIA: Mode = {
	id: "q:oiia", cat: "kuis", icon: "💪", label: "Kuis OIIA otot", desc: "Origo, insersio, inervasi, dan aksi otot. Otot yang ditanyakan bercahaya di model.",
	layers: ["4", "1"],
	enter(c) { c.setLayers(["4", "1"]); c.v.quiz = true; oiStart(); oiShow(c); },
	exit(c) { c.v.quiz = false; c.v.setGlow([]); },
	panel(c, el) {
		if (OI.i >= OI.qs.length) { result(c, el, "3d-oiia", OI.score, OI.qs.length, () => { oiStart(); oiShow(c); }); return; }
		header(el, "💪 Kuis OIIA otot", OI.i, OI.qs.length, OI.score);
		const q = OI.qs[OI.i]; const a = aid(q.base)!;
		const label = { v: "Saraf yang mempersarafi", a: "Aksi utama", o: "Origo" }[OI.kind];
		el.createDiv({ cls: "mp-x3-qlabel", text: `${label} ${nameOf(q.base)}?` });
		const box = el.createDiv("mp-x3-opts");
		for (const t of OI.opts) {
			const b = box.createEl("button", { cls: "mp-x3-opt", text: t });
			if (OI.pick) { b.disabled = true; if (t === OI.right) b.addClass("is-ok"); else if (t === OI.pick) b.addClass("is-bad"); }
			b.onclick = () => { if (OI.pick) return; OI.pick = t; record(q.base, t === OI.right); if (t === OI.right) { OI.score++; play("correct"); } else play("wrong"); c.redraw(); window.setTimeout(() => { OI.i++; OI.pick = ""; oiShow(c); }, 1600); };
		}
		if (OI.pick) { const f = el.createDiv("mp-x3-fields"); for (const [k, v] of [["Origo", a.o], ["Insersio", a.i], ["Inervasi", a.v], ["Aksi", a.a]]) if (v) { const r = f.createDiv("mp-x3-field"); r.createDiv({ cls: "mp-x3-fk", text: k }); r.createDiv({ cls: "mp-x3-fv", text: v }); } }
	},
};
function musclePool(): AObj[] { const seen = new Set<string>(); return objects().filter((o) => { if (o.sys !== "4" || seen.has(o.base)) return false; const a = aid(o.base); if (!a?.v || !a.a || !a.o) return false; seen.add(o.base); return o.side !== "l"; }); }
function oiStart() { OI.qs = shuffle(musclePool()).slice(0, 10); OI.i = 0; OI.score = 0; }
function oiShow(c: Ctx) {
	const q = OI.qs[OI.i]; if (!q) { c.v.setGlow([]); c.redraw(); return; }
	OI.kind = (["v", "a", "o"] as const)[Math.floor(Math.random() * 3)];
	const val = (o: AObj) => String(aid(o.base)?.[OI.kind] ?? "");
	OI.right = val(q);
	const others = [...new Set(musclePool().map(val).filter((x) => x && x !== OI.right))];
	OI.opts = shuffle([OI.right, ...shuffle(others).slice(0, 3)]);
	const same = objects().filter((o) => o.base === q.base);
	c.v.show(same); c.v.setGlow(same, 0xef4444); c.v.focus(same); c.redraw();
}

export function registerQuiz3() { for (const m of [TUNJUK, NAMA, SPOT, KLINIS, OIIA]) regMode(m); }
