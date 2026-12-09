/**
 * MedPro 4.0 — Simulasi megacode: kasus resusitasi yang berubah sesuai tindakan, dengan monitor hidup (EKG berjalan,
 * HR, TD, SpO₂, ETCO₂), palet tindakan, umpan balik langsung, skor & debriefing. Mengikuti algoritma AHA 2025 (ACLS)
 * dan alur resusitasi neonatus IDAI 2022. Untuk latihan — bukan pengganti pelatihan bersertifikat.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { store } from "./kit";
import { play } from "./sound";

type Rh = "vf" | "vt" | "sinus" | "stach" | "brady" | "svt" | "asys" | "neo";
interface Act { id: string; e: string; l: string }
interface Res { pts: number; fb: string; next?: string; win?: boolean }
interface MS { id: string; rh: Rh; pulse: boolean; hr: number; bp: string; spo2: string; et?: string; msg: string; a: Record<string, Res> }
interface Sc { id: string; t: string; sub: string; e: string; c: string; kind: "adult" | "neo"; s: MS[]; target: number }

const ADULT_ACTS: Act[] = [
	{ id: "cpr", e: "🫀", l: "RJP" }, { id: "shock", e: "⚡", l: "Defibrilasi" }, { id: "pulse", e: "✋", l: "Cek nadi" }, { id: "epi", e: "💉", l: "Epinefrin 1 mg" },
	{ id: "amio", e: "💊", l: "Amiodaron 300 mg" }, { id: "lido", e: "💊", l: "Lidokain" }, { id: "atro", e: "💉", l: "Atropin 1 mg" }, { id: "pace", e: "🔌", l: "Pacu transkutan" },
	{ id: "dopa", e: "🧪", l: "Infus dopamin/epinefrin" }, { id: "vagal", e: "😤", l: "Manuver vagal" }, { id: "adeno", e: "💉", l: "Adenosin" }, { id: "cardio", e: "⚡", l: "Kardioversi" },
	{ id: "airway", e: "🫁", l: "Jalan napas lanjut" }, { id: "iv", e: "🩸", l: "Akses IV/IO" }, { id: "fluid", e: "💧", l: "Cairan/darah cepat" }, { id: "ht", e: "🔎", l: "Cari H & T" },
	{ id: "ekg", e: "📈", l: "EKG 12 sadapan" }, { id: "rosc", e: "💚", l: "Nyatakan ROSC" }, { id: "consult", e: "📞", l: "Konsul ahli" },
];
const NEO_ACTS: Act[] = [
	{ id: "init", e: "🧣", l: "Langkah awal" }, { id: "vtp", e: "🎈", l: "VTP" }, { id: "sribta", e: "🔧", l: "Koreksi SRIBTA" }, { id: "intub", e: "🫁", l: "Intubasi/LMA" },
	{ id: "comp", e: "🫀", l: "Kompresi 3:1" }, { id: "epin", e: "💉", l: "Adrenalin IV" }, { id: "vol", e: "💧", l: "NaCl 10 mL/kg" }, { id: "o2", e: "🫧", l: "O₂ aliran bebas" },
	{ id: "spo2", e: "📟", l: "Pasang SpO₂" }, { id: "post", e: "💚", l: "Hentikan & pasca-resusitasi" },
];
const W = (pts: number, fb: string): Res => ({ pts: -Math.abs(pts), fb });

export const SCEN: Sc[] = [
	{ id: "vf", t: "VF di ruang tunggu", sub: "Henti jantung irama dapat dikejut", e: "⚡", c: "#dc2626", kind: "adult", target: 420, s: [
		{ id: "s0", rh: "vf", pulse: false, hr: 0, bp: "—", spo2: "—", msg: "Pria 58 tahun kolaps di ruang tunggu IGD. Tidak responsif, napas megap-megap. Pad monitor terpasang: VF.", a: { cpr: { pts: 10, fb: "Tepat — RJP segera sambil defibrilator diisi.", next: "s1" }, shock: { pts: 12, fb: "Kejut cepat pada VF yang terlihat — bagus. Langsung lanjut RJP.", next: "s2" }, pulse: W(5, "Jangan buang waktu cek nadi pada VF dengan pasien tidak responsif."), epi: W(10, "Pada VF, epinefrin diberikan setelah kejut ke-2 gagal (AHA 2025).") } },
		{ id: "s1", rh: "vf", pulse: false, hr: 0, bp: "—", spo2: "—", et: "12", msg: "RJP berjalan. Defibrilator siap, irama tetap VF.", a: { shock: { pts: 15, fb: "Kejut 1 (bifasik 120–200 J). Lanjut RJP 2 menit tanpa cek nadi.", next: "s2" }, epi: W(10, "Terlalu dini — kejut dulu."), amio: W(10, "Antiaritmia baru setelah kejut ke-3."), iv: { pts: 3, fb: "Akses IV boleh oleh anggota tim lain — tapi jangan tunda kejut." } } },
		{ id: "s2", rh: "vf", pulse: false, hr: 0, bp: "—", spo2: "—", et: "14", msg: "2 menit RJP selesai. Cek irama: masih VF. Akses IV sudah terpasang.", a: { shock: { pts: 15, fb: "Kejut 2 — tepat. Lanjut RJP segera.", next: "s3" }, epi: W(5, "Kejut dulu; epinefrin diberikan setelah kejut ke-2."), airway: { pts: 4, fb: "Jalan napas lanjut boleh, tanpa menghentikan kompresi lama." }, pulse: W(5, "Irama VF — tidak perlu cek nadi.") } },
		{ id: "s3", rh: "vf", pulse: false, hr: 0, bp: "—", spo2: "—", et: "15", msg: "RJP berlanjut setelah kejut ke-2.", a: { epi: { pts: 15, fb: "Epinefrin 1 mg IV — tepat setelah kejut ke-2; ulangi tiap 3–5 menit.", next: "s4" }, amio: W(5, "Antiaritmia setelah kejut ke-3."), airway: { pts: 4, fb: "Pertimbangkan jalan napas lanjut + kapnografi (ETCO₂ < 10 → perbaiki kualitas RJP)." }, shock: W(10, "Kejut berikutnya setelah 2 menit RJP & cek irama.") } },
		{ id: "s4", rh: "vf", pulse: false, hr: 0, bp: "—", spo2: "—", et: "16", msg: "Cek irama: masih VF.", a: { shock: { pts: 15, fb: "Kejut 3 — lanjut RJP.", next: "s5" }, amio: W(5, "Kejut dulu, antiaritmia diberikan saat RJP setelahnya."), ht: { pts: 4, fb: "Bagus mencari H & T — tetapi kejut tidak boleh ditunda." } } },
		{ id: "s5", rh: "vf", pulse: false, hr: 0, bp: "—", spo2: "—", et: "18", msg: "RJP setelah kejut ke-3.", a: { amio: { pts: 15, fb: "Amiodaron 300 mg bolus — tepat (dosis ke-2: 150 mg).", next: "s6" }, lido: { pts: 12, fb: "Lidokain 1–1,5 mg/kg — alternatif yang setara.", next: "s6" }, epi: W(4, "Epinefrin baru diberikan ± 2 menit lalu — tunggu 3–5 menit."), ht: { pts: 4, fb: "Pikirkan H & T: hiperkalemia, IMA, tension, tamponade…" } } },
		{ id: "s6", rh: "sinus", pulse: true, hr: 96, bp: "92/58", spo2: "93", et: "42", msg: "Cek irama 2 menit kemudian: irama teratur, nadi karotis teraba, ETCO₂ naik mendadak ke 42.", a: { rosc: { pts: 15, fb: "ROSC dikenali! Lanjut perawatan pasca-henti jantung: SpO₂ 92–98%, MAP ≥ 65, EKG 12 sadapan, kontrol suhu.", win: true }, shock: W(25, "Jangan kejut irama dengan nadi!"), cpr: W(8, "Nadi teraba — hentikan kompresi."), epi: W(10, "ROSC — epinefrin bolus tidak diberikan lagi.") } },
	] },
	{ id: "pea", t: "PEA pascapersalinan", sub: "Henti jantung tidak dapat dikejut + H & T", e: "🩸", c: "#be123c", kind: "adult", target: 300, s: [
		{ id: "s0", rh: "stach", pulse: false, hr: 128, bp: "—", spo2: "—", msg: "Perempuan 31 tahun, 1 jam pascapersalinan, perdarahan banyak. Tidak responsif, nadi tidak teraba. Monitor: sinus takikardia 128.", a: { cpr: { pts: 12, fb: "PEA — RJP segera. Geser uterus ke kiri bila masih hamil.", next: "s1" }, shock: W(25, "PEA tidak dikejut."), pulse: W(3, "Cek nadi maks 10 detik — sudah tidak teraba, mulai RJP."), epi: { pts: 8, fb: "Epinefrin sesegera mungkin pada irama tidak dapat dikejut — pastikan RJP berjalan.", next: "s1" } } },
		{ id: "s1", rh: "stach", pulse: false, hr: 124, bp: "—", spo2: "—", et: "11", msg: "RJP berjalan. Akses IV 2 jalur terpasang.", a: { epi: { pts: 15, fb: "Epinefrin 1 mg IV — sesegera mungkin pada PEA. Ulangi tiap 3–5 menit.", next: "s2" }, atro: W(10, "Atropin tidak lagi dianjurkan untuk PEA/asistol."), shock: W(25, "Tidak dapat dikejut.") } },
		{ id: "s2", rh: "stach", pulse: false, hr: 130, bp: "—", spo2: "—", et: "12", msg: "Siklus RJP berikutnya. Uterus lembek, perdarahan masih mengalir.", a: { fluid: { pts: 20, fb: "Hipovolemia: kristaloid & darah cepat, uterotonika, kompresi bimanual, asam traneksamat 1 g.", next: "s3" }, ht: { pts: 8, fb: "Tepat mencari H & T — penyebab paling mungkin: hipovolemia (HPP)." }, amio: W(10, "Antiaritmia tidak berperan pada PEA.") } },
		{ id: "s3", rh: "stach", pulse: true, hr: 118, bp: "78/46", spo2: "94", et: "38", msg: "Setelah resusitasi cairan & RJP: nadi teraba lemah, TD 78/46, ETCO₂ 38.", a: { rosc: { pts: 15, fb: "ROSC — lanjut transfusi masif, kontrol sumber perdarahan, rujuk/ICU.", win: true }, cpr: W(8, "Nadi teraba — hentikan kompresi."), epi: W(8, "Bukan bolus henti jantung lagi; pertimbangkan vasopresor infus bila perlu.") } },
	] },
	{ id: "brady", t: "Bradikardia simptomatik", sub: "Bradikardia dengan nadi, tidak stabil", e: "🐢", c: "#0ea5e9", kind: "adult", target: 240, s: [
		{ id: "s0", rh: "brady", pulse: true, hr: 36, bp: "72/40", spo2: "95", msg: "Laki-laki 70 tahun, pusing & hampir pingsan. HR 36, TD 72/40, akral dingin, bingung.", a: { atro: { pts: 15, fb: "Atropin 1 mg IV, ulangi tiap 3–5 menit (maks 3 mg).", next: "s1" }, pace: { pts: 12, fb: "Pacu transkutan langsung juga tepat bila sangat tidak stabil.", next: "s2" }, ekg: { pts: 4, fb: "EKG 12 sadapan berguna (cari blok AV / IMA inferior) — jangan menunda terapi." }, cpr: W(25, "Nadi ada — bukan henti jantung."), shock: W(25, "Bukan irama yang dikejut."), adeno: W(15, "Adenosin untuk takikardia, bukan bradikardia.") } },
		{ id: "s1", rh: "brady", pulse: true, hr: 38, bp: "74/42", spo2: "95", msg: "Atropin total 3 mg sudah diberikan: HR 38, TD 74/42. Tidak ada perbaikan (curiga blok AV total).", a: { pace: { pts: 15, fb: "Pacu transkutan — tepat.", next: "s2" }, dopa: { pts: 15, fb: "Infus dopamin 5–20 mcg/kg/menit atau epinefrin 2–10 mcg/menit — tepat.", next: "s2" }, atro: W(10, "Atropin sudah dosis maksimal 3 mg.") } },
		{ id: "s2", rh: "sinus", pulse: true, hr: 70, bp: "104/66", spo2: "97", msg: "Dengan pacu/infus: HR 70, TD 104/66, kesadaran membaik.", a: { consult: { pts: 12, fb: "Konsul kardiologi untuk pacu transvena; cari penyebab (obat, hiperkalemia, IMA).", win: true }, ekg: { pts: 6, fb: "EKG 12 sadapan — baik. Lanjut konsultasi ahli." } } },
	] },
	{ id: "svt", t: "SVT stabil", sub: "Takikardia QRS sempit teratur", e: "🐇", c: "#8b5cf6", kind: "adult", target: 240, s: [
		{ id: "s0", rh: "svt", pulse: true, hr: 192, bp: "118/76", spo2: "98", msg: "Perempuan 26 tahun berdebar mendadak. Sadar, TD 118/76, monitor: takikardia QRS sempit teratur 192.", a: { vagal: { pts: 15, fb: "Manuver vagal (Valsalva modifikasi) — langkah pertama yang tepat.", next: "s1" }, adeno: { pts: 10, fb: "Adenosin 6 mg boleh, tetapi manuver vagal dulu bila stabil.", next: "s2" }, cardio: W(10, "Pasien stabil — kardioversi bukan pilihan pertama."), shock: W(25, "Jangan defibrilasi pasien dengan nadi.") } },
		{ id: "s1", rh: "svt", pulse: true, hr: 188, bp: "116/74", spo2: "98", msg: "Setelah manuver vagal: masih SVT 188.", a: { adeno: { pts: 15, fb: "Adenosin 6 mg IV cepat + bilas 20 mL — tepat.", next: "s2" }, cardio: W(8, "Masih stabil — coba adenosin dulu.") } },
		{ id: "s2", rh: "svt", pulse: true, hr: 190, bp: "118/76", spo2: "98", msg: "Asistol sesaat 3 detik lalu kembali SVT 190.", a: { adeno: { pts: 15, fb: "Adenosin 12 mg — tepat.", next: "s3" }, cardio: W(5, "Masih stabil; dosis kedua adenosin dulu.") } },
		{ id: "s3", rh: "sinus", pulse: true, hr: 88, bp: "120/78", spo2: "99", msg: "Irama sinus 88. Pasien lega.", a: { ekg: { pts: 12, fb: "EKG 12 sadapan setelah konversi (cari pre-eksitasi/WPW) & edukasi manuver vagal.", win: true }, consult: { pts: 8, fb: "Rujuk kardiologi bila berulang (ablasi).", win: true } } },
	] },
	{ id: "neo", t: "Bayi baru lahir apnea", sub: "Resusitasi neonatus IDAI 2022", e: "👶", c: "#ec4899", kind: "neo", target: 360, s: [
		{ id: "s0", rh: "neo", pulse: true, hr: 80, bp: "—", spo2: "—", msg: "Bayi aterm lahir dengan ketuban keruh, apnea, tonus lemah. Pencatat waktu berjalan.", a: { init: { pts: 15, fb: "Langkah awal: hangatkan, posisikan, bersihkan jalan napas bila perlu, keringkan & stimulasi.", next: "s1" }, vtp: W(4, "Lakukan langkah awal dulu (≤ 30 detik)."), comp: W(20, "Belum indikasi kompresi.") } },
		{ id: "s1", rh: "neo", pulse: true, hr: 80, bp: "—", spo2: "—", msg: "Setelah langkah awal: masih apnea, LDJ 80 x/menit.", a: { vtp: { pts: 15, fb: "VTP 40–60 x/menit, PIP 20–30, PEEP 5, O₂ 21% (aterm).", next: "s2" }, spo2: { pts: 5, fb: "Pasang SpO₂ preduktal — tepat, tapi jangan menunda VTP." }, o2: W(8, "Apnea/LDJ < 100 → VTP, bukan O₂ aliran bebas."), comp: W(15, "LDJ ≥ 60 — belum kompresi.") } },
		{ id: "s2", rh: "neo", pulse: true, hr: 70, bp: "—", spo2: "62", msg: "30 detik VTP: dada TIDAK mengembang, LDJ 70.", a: { sribta: { pts: 15, fb: "Koreksi SRIBTA: sungkup, reposisi, isap, buka mulut, tekanan, alternatif jalan napas.", next: "s3" }, intub: { pts: 12, fb: "Alternatif jalan napas (intubasi/LMA) — bagian SRIBTA.", next: "s3" }, comp: W(12, "Pastikan ventilasi efektif dulu sebelum kompresi.") } },
		{ id: "s3", rh: "neo", pulse: true, hr: 50, bp: "—", spo2: "60", msg: "Dada mengembang, 30 detik VTP efektif: LDJ 50 x/menit.", a: { comp: { pts: 15, fb: "Kompresi 3:1 dengan O₂ 100%, sebaiknya terintubasi; pasang akses vena umbilikal.", next: "s4" }, epin: W(10, "Adrenalin setelah 60 detik kompresi + VTP efektif."), vtp: W(5, "LDJ < 60 meski VTP efektif → mulai kompresi.") } },
		{ id: "s4", rh: "neo", pulse: true, hr: 50, bp: "—", spo2: "58", msg: "60 detik kompresi + VTP: LDJ tetap 50. Kateter vena umbilikal terpasang.", a: { epin: { pts: 15, fb: "Adrenalin IV 0,01–0,03 mg/kg (0,1–0,3 mL/kg larutan 0,1 mg/mL) + bilas NaCl.", next: "s5" }, vol: { pts: 4, fb: "NaCl 10 mL/kg bila ada tanda hipovolemia — tetapi adrenalin dulu." } } },
		{ id: "s5", rh: "neo", pulse: true, hr: 120, bp: "—", spo2: "84", msg: "LDJ naik 120 x/menit, mulai bernapas spontan, SpO₂ 84% pada menit ke-6.", a: { post: { pts: 15, fb: "Hentikan kompresi, lanjut dukungan napas sesuai kebutuhan, rawat NICU: suhu, gula darah, pantau ketat.", win: true }, comp: W(10, "LDJ ≥ 60 — hentikan kompresi.") } },
	] },
];

// ------------------------------------------------------------------ state
interface Run { sc: string; st: string; t0: number; score: number; max: number; log: { t: number; a: string; pts: number; fb: string }[]; done: boolean; won?: boolean; last?: { ok: boolean; fb: string } }
interface MG { best: Record<string, number>; pick: string }
const mg = (hub: HubView) => store<MG>(hub, "megacode", () => ({ best: {}, pick: "vf" }));
let R: Run | null = null;
let TK = 0;
const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

// ------------------------------------------------------------------ EKG
function ecgPath(rh: Rh, hr: number, w = 1200, h = 90): string {
	const mid = h / 2; const pts: string[] = [`M0 ${mid}`];
	if (rh === "asys") { for (let x = 0; x <= w; x += 20) pts.push(`L${x} ${mid + Math.sin(x / 7) * 1.5}`); return pts.join(" "); }
	if (rh === "vf") { let x = 0; while (x <= w) { const a = 18 + 12 * Math.sin(x / 90); pts.push(`L${x.toFixed(1)} ${(mid + Math.sin(x / 9) * a * Math.sin(x / 23 + 1)).toFixed(1)}`); x += 3; } return pts.join(" "); }
	if (rh === "vt") { let x = 0; while (x <= w) { pts.push(`L${x.toFixed(1)} ${(mid - Math.sin(x / 11) * 34).toFixed(1)}`); x += 3; } return pts.join(" "); }
	const per = Math.max(28, Math.min(240, (60 / Math.max(20, hr)) * 200));
	const narrow = true;
	for (let x0 = 0; x0 < w; x0 += per) {
		const P = rh === "svt" ? [] : [[x0 + per * 0.18, mid], [x0 + per * 0.22, mid - 6], [x0 + per * 0.26, mid]];
		const q = x0 + per * 0.38;
		const seq: number[][] = [...P, [q, mid], [q + 3, mid + 6], [q + (narrow ? 7 : 14), mid - 40], [q + (narrow ? 11 : 22), mid + 12], [q + (narrow ? 15 : 28), mid], [x0 + per * 0.62, mid], [x0 + per * 0.68, mid - 10], [x0 + per * 0.76, mid], [x0 + per, mid]];
		for (const [x, y] of seq) pts.push(`L${x.toFixed(1)} ${y.toFixed(1)}`);
	}
	return pts.join(" ");
}

export function renderMegacode(hub: HubView, el: HTMLElement) {
	const G = mg(hub); el.addClass("mp-mc");
	window.clearInterval(TK);
	if (!R) return picker(hub, el, G);
	const sc = SCEN.find((x) => x.id === R!.sc)!; const st = sc.s.find((x) => x.id === R!.st)!;
	if (R.done) return debrief(hub, el, sc);
	// ---- monitor
	const mon = el.createDiv("mp-mc-mon" + (st.pulse ? "" : " is-arrest"));
	const top = mon.createDiv("mp-mc-mtop");
	top.createDiv({ cls: "mp-mc-scn", text: `${sc.e} ${sc.t}` });
	const tm = top.createDiv({ cls: "mp-mc-time", text: mmss(Date.now() - R.t0) });
	const strip = mon.createDiv("mp-mc-strip");
	strip.innerHTML = `<svg viewBox="0 0 1200 90" preserveAspectRatio="none"><path d="${ecgPath(st.rh, st.hr)}" fill="none" stroke="#22c55e" stroke-width="2.2"/></svg><svg viewBox="0 0 1200 90" preserveAspectRatio="none"><path d="${ecgPath(st.rh, st.hr)}" fill="none" stroke="#22c55e" stroke-width="2.2"/></svg>`;
	const v = mon.createDiv("mp-mc-vit");
	const vi = (l: string, x: string, c: string) => { const d = v.createDiv("mp-mc-vi"); d.style.setProperty("--vc", c); d.createDiv({ cls: "mp-mc-vl", text: l }); d.createDiv({ cls: "mp-mc-vv", text: x }); };
	vi(sc.kind === "neo" ? "LDJ" : "HR", st.rh === "vf" || st.rh === "asys" ? "---" : String(st.hr), "#22c55e");
	if (sc.kind === "adult") vi("TD", st.bp, "#f87171");
	vi("SpO₂", st.spo2, "#38bdf8");
	if (st.et) vi("ETCO₂", st.et, "#facc15");
	vi("Nadi", st.pulse ? "teraba" : "TIDAK", st.pulse ? "#22c55e" : "#ef4444");
	const sc2 = mon.createDiv("mp-mc-score"); sc2.createSpan({ text: `Skor ${R.score}` });
	// ---- narasi
	const nar = el.createDiv("mp-mc-msg"); nar.createDiv({ cls: "mp-mc-msgk", text: "SITUASI" }); nar.createDiv({ text: st.msg });
	if (R.last) { const fb = el.createDiv("mp-mc-fb " + (R.last.ok ? "is-ok" : "is-bad")); fb.setText((R.last.ok ? "✓ " : "✗ ") + R.last.fb); }
	// ---- palet tindakan
	const acts = sc.kind === "neo" ? NEO_ACTS : ADULT_ACTS;
	const pal = el.createDiv("mp-mc-pal");
	for (const a of acts) {
		const b = pal.createEl("button", { cls: "mp-mc-act" }); b.createSpan({ cls: "mp-mc-ae", text: a.e }); b.createSpan({ text: a.l });
		b.onclick = () => act(hub, sc, st, a);
	}
	const foot = el.createDiv("mp-mc-foot");
	const q = foot.createEl("button", { cls: "mp-mc-quit" }); setIcon(q.createSpan(), "x"); q.createSpan({ text: "Akhiri simulasi" });
	q.onclick = () => { R!.done = true; hub.renderPage(); };
	TK = window.setInterval(() => { if (!el.isConnected || !R || R.done) { window.clearInterval(TK); return; } tm.setText(mmss(Date.now() - R.t0)); }, 500);
}
function act(hub: HubView, sc: Sc, st: MS, a: Act) {
	if (!R) return;
	const r = st.a[a.id];
	const t = Date.now() - R.t0;
	if (!r) { R.score -= 5; R.log.push({ t, a: a.l, pts: -5, fb: "Tidak tepat pada situasi ini." }); R.last = { ok: false, fb: `${a.l}: tidak tepat pada situasi ini.` }; play("wrong"); hub.renderPage(); return; }
	R.score += r.pts; R.log.push({ t, a: a.l, pts: r.pts, fb: r.fb }); R.last = { ok: r.pts > 0, fb: r.fb };
	play(r.pts > 0 ? "coin" : "wrong");
	if (r.win) { R.done = true; R.won = true; play("victory"); }
	else if (r.next) R.st = r.next;
	hub.renderPage();
}
function picker(hub: HubView, el: HTMLElement, G: MG) {
	const hero = el.createDiv("mp-mc-hero");
	hero.createDiv({ cls: "mp-mc-hk", text: "SIMULASI MEGACODE" });
	hero.createDiv({ cls: "mp-mc-hh", text: "Latih keputusan resusitasi dengan kasus yang berubah" });
	hero.createDiv({ cls: "mp-mc-hs", text: "Monitor hidup, palet tindakan, umpan balik langsung, skor & debriefing. Pilih kasus:" });
	const g = el.createDiv("mp-mc-grid");
	for (const sc of SCEN) {
		const c = g.createEl("button", { cls: "mp-mc-card" }); c.style.setProperty("--cc", sc.c);
		c.createDiv({ cls: "mp-mc-ce", text: sc.e });
		c.createDiv({ cls: "mp-mc-ct", text: sc.t });
		c.createDiv({ cls: "mp-mc-cs", text: sc.sub });
		const best = G.best[sc.id];
		c.createDiv({ cls: "mp-mc-cb", text: best !== undefined ? `Terbaik: ${best}%` : "Belum dicoba" });
		c.onclick = () => {
			const max = sc.s.reduce((a, s) => a + Math.max(0, ...Object.values(s.a).filter((r) => r.next || r.win).map((r) => r.pts)), 0);
			R = { sc: sc.id, st: sc.s[0].id, t0: Date.now(), score: 0, max, log: [], done: false };
			play("click"); hub.renderPage();
		};
	}
}
function debrief(hub: HubView, el: HTMLElement, sc: Sc) {
	const G = mg(hub); const r = R!;
	const dur = (r.log[r.log.length - 1]?.t ?? 0) / 1000;
	const won = !!r.won;
	const tb = won && dur < sc.target ? 10 : 0;
	const pct = Math.max(0, Math.min(100, Math.round((r.score / Math.max(1, r.max)) * 100)));
	if (won) G.best[sc.id] = Math.max(G.best[sc.id] ?? 0, pct);
	hub.plugin.requestSave();
	const h = el.createDiv("mp-mc-deb" + (won ? " is-win" : ""));
	h.createDiv({ cls: "mp-mc-dk", text: won ? "🎉 PASIEN TERSELAMATKAN" : "SIMULASI BERAKHIR" });
	h.createDiv({ cls: "mp-mc-dp", text: `${pct}%` });
	h.createDiv({ cls: "mp-mc-ds", text: `Skor ${r.score} dari ${r.max}${tb ? " · ⚡ di bawah target waktu" : ""} · waktu ${mmss(dur * 1000)} (target ${mmss(sc.target * 1000)}) · ${r.log.filter((x) => x.pts < 0).length} keputusan keliru` });
	h.createDiv({ cls: "mp-mc-grade", text: pct >= 90 ? "Sangat baik — siap memimpin tim resusitasi" : pct >= 70 ? "Baik — perhatikan urutan & waktu obat" : pct >= 50 ? "Cukup — ulangi algoritma lalu coba lagi" : "Perlu latihan — pelajari algoritma bergambar" });
	const L = el.createDiv("mp-mc-log");
	L.createDiv({ cls: "mp-mc-lh", text: "📝 Debriefing — urutan keputusan" });
	for (const x of r.log) { const row = L.createDiv("mp-mc-li " + (x.pts > 0 ? "is-ok" : "is-bad")); row.createSpan({ cls: "mp-mc-lt", text: mmss(x.t) }); const c = row.createDiv(); c.createDiv({ cls: "mp-mc-la", text: `${x.pts > 0 ? "✓" : "✗"} ${x.a} (${x.pts > 0 ? "+" : ""}${x.pts})` }); c.createDiv({ cls: "mp-mc-lf", text: x.fb }); }
	const a = el.createDiv("mp-mc-dacts");
	const again = a.createEl("button", { cls: "mp-mc-btn is-pri", text: "↻ Ulangi kasus ini" });
	again.onclick = () => { R = { sc: sc.id, st: sc.s[0].id, t0: Date.now(), score: 0, max: r.max, log: [], done: false }; hub.renderPage(); };
	const other = a.createEl("button", { cls: "mp-mc-btn", text: "Pilih kasus lain" }); other.onclick = () => { R = null; hub.renderPage(); };
}
