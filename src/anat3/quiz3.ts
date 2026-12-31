/**
 * Dua kuis dari atlas sebelumnya yang tetap dipakai: menunjuk struktur dari kasus singkat, dan kuis origo, insersio,
 * inervasi, aksi. Kuis tunjuk, nama, dan spot test digantikan dua belas mode di src/anatomi.
 */
import { AObj, nameOf, objects, sysGeo } from "../anat3d-store";
import { record } from "./mastery58";
import { aid } from "../aid/index";
import { med } from "../medis";
import { play } from "../sound";
import { confetti } from "../util";
import { Ctx, findAll, Mode, regMode } from "./ctx";

interface QStore { anatBest?: Record<string, number> }
const best = (c: Ctx) => ((med(c.hub.plugin) as ReturnType<typeof med> & QStore).anatBest ??= {});
const shuffle = <T>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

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

export function registerQuiz3() { for (const m of [KLINIS, OIIA]) regMode(m); }
