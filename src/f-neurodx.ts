/**
 * MedPro 2.1 — Diagnosis neurologis tiga pilar: Klinis (gejala & tanda objektif) → Topis (lokalisasi lesi: korteks,
 * subkorteks/kapsula interna, batang otak, serebelum, medula spinalis, radiks/pleksus/saraf tepi, NMJ, otot) →
 * Etiologis (vaskular, infeksi, trauma, neoplasma, degeneratif, autoimun/demielinasi, metabolik/toksik, kongenital)
 * dengan alur pemeriksaan penunjang. Memakai data 67 sindrom lesi MedPro (f-neuro-data) untuk pilar topis.
 * Rujukan: Adams & Victor's Principles of Neurology 12th ed.; Blumenfeld, Neuroanatomy through Clinical Cases 3rd ed.;
 * Duus' Topical Diagnosis in Neurology 6th ed.; PERDOSSI Panduan Praktik Klinis Neurologi (2016).
 */
import type { HubView } from "./hub-view";
import { alertBox, btn, card, note, pageHead, seg, steps, store, table } from "./kit";
import { DEFICITS, LOCS, Loc } from "./f-neuro-data";
import { copyText } from "./medis";

type Onset = "" | "mendadak" | "akut" | "subakut" | "kronik" | "episodik" | "relaps";
interface NS { sel: string[]; side: "l" | "r"; onset: Onset; flags: string[]; pnsSel: string[] }
const nst = (hub: HubView) => store<NS>(hub, "neurodx", () => ({ sel: [], side: "r", onset: "", flags: [], pnsSel: [] }));

/** Pola perifer yang tidak ada di peta lesi sentral (radiks, pleksus, saraf tepi, NMJ, otot). */
const PNS: { id: string; t: string; signs: string[]; level: string; dx: string; tests: string }[] = [
	{ id: "radiks", t: "Radikulopati", signs: ["Nyeri menjalar sesuai dermatom (mis. L5: punggung kaki, ibu jari)", "Kelemahan miotom, refleks segmen menurun", "Laseque/Spurling positif"], level: "Radiks saraf spinal", dx: "HNP, spondilosis, tumor, infeksi (spondilitis TB)", tests: "MRI vertebra segmen terkait; EMG/KHS" },
	{ id: "pleksus", t: "Pleksopati", signs: ["Kelemahan & baal beberapa saraf dalam satu anggota gerak", "Nyeri bahu/panggul hebat mendahului (neuralgia amiotrofik)"], level: "Pleksus brakialis/lumbosakral", dx: "Trauma (tarikan), neuralgia amiotrofik, infiltrasi tumor, radiasi, diabetes (amiotrofi)", tests: "EMG/KHS, MRI pleksus" },
	{ id: "mono", t: "Mononeuropati", signs: ["Defisit sesuai satu saraf (median: 3½ jari radial; ulnar: kelingking; peroneus: drop foot)", "Tinel/Phalen positif"], level: "Satu saraf tepi", dx: "Jebakan (CTS), tekanan, trauma, kusta, DM", tests: "KHS; USG saraf; periksa kusta (penebalan saraf)" },
	{ id: "poli", t: "Polineuropati", signs: ["Baal/kesemutan simetris distal pola kaus kaki–sarung tangan", "Refleks Achilles menurun/hilang", "Kelemahan distal > proksimal"], level: "Saraf tepi difus", dx: "Diabetes, alkohol, defisiensi B12/B1, uremia, obat (INH, kemoterapi), GBS (akut, ascending)", tests: "GDS/HbA1c, B12, fungsi ginjal/tiroid; KHS; LP bila curiga GBS (disosiasi sitoalbumin)" },
	{ id: "nmj", t: "Gangguan taut saraf-otot", signs: ["Kelemahan fluktuatif, memburuk saat aktivitas/sore hari", "Ptosis, diplopia, disfagia; refleks & sensorik normal", "Ice pack test positif (ptosis membaik)"], level: "Neuromuscular junction", dx: "Miastenia gravis, sindrom Lambert-Eaton, botulisme, keracunan organofosfat", tests: "Antibodi anti-AChR, repetitive nerve stimulation, CT toraks (timoma)" },
	{ id: "otot", t: "Miopati", signs: ["Kelemahan proksimal simetris (sulit bangun dari jongkok, menyisir rambut)", "Sensorik & refleks relatif normal; nyeri otot (miositis)"], level: "Otot", dx: "Polimiositis/dermatomiositis, hipokalemia periodik, tiroid, steroid/statin, distrofi", tests: "CK, elektrolit (K), TSH, EMG, biopsi otot" },
];

const FLAGS: [string, string][] = [["demam", "Demam"], ["trauma", "Trauma kepala/spinal"], ["vaskular", "Faktor risiko vaskular (HT, DM, AF, merokok)"], ["nyerikepala", "Nyeri kepala hebat / thunderclap"], ["kesadaran", "Penurunan kesadaran"], ["kanker", "Riwayat kanker / BB turun"], ["imuno", "Imunokompromais (HIV, steroid)"], ["pascainfeksi", "Pasca-infeksi / vaksinasi"], ["muda", "Usia < 45 tahun"], ["obat", "Obat/toksin/alkohol"], ["kejang", "Kejang"], ["keluarga", "Riwayat keluarga serupa"]];

function score(l: Loc, sel: Set<string>): number {
	if (!sel.size) return 0;
	let s = 0;
	for (const r of l.req) s += sel.has(r) ? 3 : -2.5;
	for (const o of l.opt) if (sel.has(o)) s += 1.5;
	for (const e of l.ex) if (sel.has(e)) s -= 3;
	if (l.any && !l.any.some((x) => sel.has(x))) s -= 3;
	for (const x of sel) if (!l.req.includes(x) && !l.opt.includes(x) && !l.ex.includes(x)) s -= 0.5;
	return s;
}
const BODY = ["hemi_fa", "hemi_leg", "hemi_eq", "hemisens", "propr_ipsi"];
function lesionSide(l: Loc, side: "l" | "r", sel: Set<string>): string {
	if (l.lat === "mid") return "garis tengah / bilateral";
	const other = side === "r" ? "kiri" : "kanan", same = side === "r" ? "kanan" : "kiri";
	if (l.lat === "contra") return other;
	if (l.lat === "cn") return BODY.some((b) => sel.has(b)) ? other : same;
	return same;
}

interface Etio { k: string; t: string; w: number; why: string[]; tests: string }
function etiology(s: NS, top?: Loc): Etio[] {
	const F = new Set(s.flags); const o = s.onset;
	const E: Etio[] = [
		{ k: "V", t: "Vaskular (stroke iskemik/perdarahan, TIA)", w: 0, why: [], tests: "CT kepala non-kontras segera (perdarahan?), GDS, EKG (AF), profil lipid; CT/MR angiografi; ekokardiografi bila kardioemboli" },
		{ k: "I", t: "Infeksi (meningitis, ensefalitis, abses, TB, toksoplasma)", w: 0, why: [], tests: "Darah lengkap, kultur darah, CT/MRI kontras sebelum pungsi lumbal (bila defisit fokal), analisis LCS; HIV" },
		{ k: "T", t: "Trauma (kontusio, hematoma epidural/subdural, cedera medula)", w: 0, why: [], tests: "CT kepala (kriteria Canadian CT Head Rule); CT/MRI vertebra; imobilisasi" },
		{ k: "N", t: "Neoplasma (primer / metastasis)", w: 0, why: [], tests: "MRI kontras; cari tumor primer (foto toraks/CT toraks-abdomen, mamografi)" },
		{ k: "D", t: "Degeneratif (Parkinson, demensia, ALS, spondilosis)", w: 0, why: [], tests: "Diagnosis klinis + MRI untuk menyingkirkan penyebab lain; EMG (ALS)" },
		{ k: "A", t: "Autoimun / inflamasi / demielinasi (MS, NMOSD, GBS, ADEM, miastenia)", w: 0, why: [], tests: "MRI otak & medula spinalis kontras, LCS (oligoklonal band), anti-AQP4; KHS (GBS); anti-AChR" },
		{ k: "M", t: "Metabolik / toksik (hipo/hiperglikemia, elektrolit, uremia, hepatik, defisiensi vitamin, obat)", w: 0, why: [], tests: "GDS, elektrolit (Na, K, Ca, Mg), ureum-kreatinin, fungsi hati, amonia, B12, tiamin, skrining toksikologi" },
		{ k: "C", t: "Kongenital / herediter", w: 0, why: [], tests: "Riwayat keluarga, MRI, pemeriksaan genetik bila tersedia" },
		{ k: "P", t: "Paroksismal fungsional (epilepsi, migren dengan aura)", w: 0, why: [], tests: "EEG, MRI epilepsi protokol; diagnosis klinis migren" },
	];
	const add = (k: string, w: number, why: string) => { const e = E.find((x) => x.k === k)!; e.w += w; e.why.push(why); };
	if (o === "mendadak") { add("V", 5, "onset mendadak (detik–menit)"); add("T", 1, "onset mendadak"); add("P", 1, "onset mendadak bisa kejang/aura"); }
	if (o === "akut") { add("I", 3, "onset akut jam–hari"); add("A", 2, "onset akut (GBS/ADEM)"); add("M", 3, "onset akut"); add("V", 1, "onset akut"); }
	if (o === "subakut") { add("N", 3, "progresif hari–minggu"); add("I", 2, "subakut (TB, abses, jamur)"); add("A", 2, "subakut"); add("M", 1, "subakut (defisiensi)"); }
	if (o === "kronik") { add("D", 4, "progresif bulan–tahun"); add("N", 3, "progresif bulan–tahun"); add("C", 1, "kronik"); }
	if (o === "episodik") { add("P", 4, "serangan berulang dengan pemulihan penuh"); add("V", 2, "TIA berulang"); add("M", 1, "hipoglikemia berulang"); }
	if (o === "relaps") { add("A", 5, "relaps–remisi (MS/NMOSD)"); }
	if (F.has("demam")) { add("I", 4, "demam"); add("A", 1, "demam (ADEM)"); }
	if (F.has("trauma")) add("T", 6, "riwayat trauma");
	if (F.has("vaskular")) add("V", 3, "faktor risiko vaskular");
	if (F.has("nyerikepala")) { add("V", 2, "nyeri kepala hebat (perdarahan)"); add("I", 1, "nyeri kepala"); add("N", 1, "nyeri kepala progresif (TIK)"); }
	if (F.has("kesadaran")) { add("V", 1, "penurunan kesadaran"); add("M", 2, "penurunan kesadaran difus"); add("I", 1, "ensefalitis"); }
	if (F.has("kanker")) add("N", 5, "riwayat kanker/BB turun (metastasis)");
	if (F.has("imuno")) { add("I", 4, "imunokompromais (toksoplasma, kriptokokus, TB)"); add("N", 1, "limfoma SSP"); }
	if (F.has("pascainfeksi")) add("A", 4, "pasca-infeksi/vaksinasi (GBS, ADEM)");
	if (F.has("muda")) { add("A", 1, "usia muda (MS)"); add("V", -1, "usia muda — cari penyebab stroke tidak lazim (diseksi, kardioemboli)"); }
	if (F.has("obat")) add("M", 4, "obat/toksin/alkohol");
	if (F.has("kejang")) { add("P", 2, "kejang"); add("N", 1, "kejang onset dewasa (lesi struktural)"); add("I", 1, "kejang + demam"); }
	if (F.has("keluarga")) { add("C", 4, "riwayat keluarga"); add("D", 1, "riwayat keluarga"); }
	if (top && /vaskular|arteri|a\. /i.test(top.vessel) && o === "mendadak") add("V", 1, `pola sesuai teritori ${top.vessel}`);
	return E.filter((e) => e.w > 0).sort((a, b) => b.w - a.w);
}

export function renderNeuroDx(hub: HubView, el: HTMLElement) {
	const s = nst(hub); el.addClass("mp-k");
	const sv = () => hub.plugin.requestSave();
	pageHead(el, { icon: "brain", title: "Diagnosis neurologi 3 pilar", sub: "Klinis → Topis → Etiologis: pilih temuan objektif, MedPro melokalisasi lesi dari 67 sindrom dan mengurutkan kemungkinan etiologi beserta pemeriksaan penunjang", color: "#7c3aed" });
	// ---- 1. Klinis
	const c1 = card(el, { title: "1. Diagnosis klinis — gejala & tanda objektif", icon: "stethoscope" });
	const r = c1.createDiv("mp-k-row mp-k-wrap");
	seg(r, [["r", "Defisit tubuh di KANAN"], ["l", "Defisit tubuh di KIRI"]], s.side, (v) => { s.side = v; sv(); hub.renderPage(); }, "Sisi defisit");
	const groups = [...new Set(DEFICITS.map((d) => d.grp))];
	for (const g of groups) {
		c1.createDiv({ cls: "mp-k-h4", text: g });
		const ch = c1.createDiv("mp-k-chips");
		for (const d of DEFICITS.filter((x) => x.grp === g)) { const on = s.sel.includes(d.id); const b = ch.createEl("button", { cls: "mp-k-chip" + (on ? " is-on" : ""), text: d.label }); b.onclick = () => { s.sel = on ? s.sel.filter((x) => x !== d.id) : [...s.sel, d.id]; sv(); hub.renderPage(); }; }
	}
	c1.createDiv({ cls: "mp-k-h4", text: "Pola saraf tepi / taut saraf-otot / otot" });
	const ch2 = c1.createDiv("mp-k-chips");
	for (const p of PNS) { const on = s.pnsSel.includes(p.id); const b = ch2.createEl("button", { cls: "mp-k-chip" + (on ? " is-on" : ""), text: p.t }); b.title = p.signs.join(" · "); b.onclick = () => { s.pnsSel = on ? s.pnsSel.filter((x) => x !== p.id) : [...s.pnsSel, p.id]; sv(); hub.renderPage(); }; }
	c1.createDiv({ cls: "mp-k-h4", text: "Perjalanan penyakit (onset)" });
	seg(c1, [["mendadak", "Mendadak"], ["akut", "Akut (jam–hari)"], ["subakut", "Subakut (hari–minggu)"], ["kronik", "Kronik progresif"], ["episodik", "Episodik"], ["relaps", "Relaps–remisi"]], s.onset || ("" as Onset), (v) => { s.onset = v; sv(); hub.renderPage(); });
	c1.createDiv({ cls: "mp-k-h4", text: "Konteks" });
	const ch3 = c1.createDiv("mp-k-chips");
	for (const [k, l] of FLAGS) { const on = s.flags.includes(k); const b = ch3.createEl("button", { cls: "mp-k-chip" + (on ? " is-on" : ""), text: l }); b.onclick = () => { s.flags = on ? s.flags.filter((x) => x !== k) : [...s.flags, k]; sv(); hub.renderPage(); }; }
	const rr = c1.createDiv("mp-k-row"); btn(rr, "Reset", "rotate-ccw", () => { s.sel = []; s.pnsSel = []; s.flags = []; s.onset = ""; sv(); hub.renderPage(); }, "ghost");
	const sel = new Set(s.sel);
	const klinis = [...s.sel.map((id) => DEFICITS.find((d) => d.id === id)?.label ?? id), ...s.pnsSel.map((id) => PNS.find((p) => p.id === id)!.t)];
	// ---- 2. Topis
	const c2 = card(el, { title: "2. Diagnosis topis — lokalisasi lesi", icon: "map-pin" });
	const ranked = LOCS.map((l) => ({ l, s: score(l, sel) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4);
	if (!sel.size && !s.pnsSel.length) c2.createDiv({ cls: "mp-k-muted", text: "Pilih temuan pada langkah 1." });
	if (ranked.length) table(c2, ["Peringkat", "Lokasi lesi", "Tingkat", "Sisi lesi", "Sindrom / pembuluh"], ranked.map((x, i) => [i + 1, x.l.name, x.l.level, lesionSide(x.l, s.side, sel), `${x.l.syndrome} · ${x.l.vessel}`]));
	else if (sel.size) c2.createDiv({ cls: "mp-k-muted", text: "Kombinasi temuan belum cocok dengan sindrom sentral di database — pertimbangkan lesi multifokal/difus atau pola perifer." });
	for (const id of s.pnsSel) { const p = PNS.find((x) => x.id === id)!; const k = c2.createDiv("mp-nd-pns"); k.createDiv({ cls: "mp-strong", text: `${p.t} — ${p.level}` }); k.createDiv({ cls: "mp-k-muted", text: p.signs.join(" · ") }); }
	if (ranked[0]) { const t = c2.createDiv("mp-nd-top"); t.createDiv({ cls: "mp-strong", text: `Paling sesuai: ${ranked[0].l.name}` }); t.createDiv({ text: ranked[0].l.note }); if (ranked[0].l.dz.length) t.createDiv({ cls: "mp-k-muted", text: `Penyakit tersering: ${ranked[0].l.dz.join(", ")}` }); }
	steps(c2, [{ t: "Prinsip lokalisasi", d: "Tanda UMN (spastik, hiperrefleks, Babinski) → SSP. Tanda LMN (flaksid, atrofi, fasikulasi, hiporefleks) → kornu anterior/radiks/saraf. Defisit saraf kranial ipsilateral + defisit tubuh kontralateral (sindrom silang) → batang otak. Batas sensorik + gangguan sfingter → medula spinalis. Afasia, neglect, hemianopia → korteks." }]);
	// ---- 3. Etiologis
	const c3 = card(el, { title: "3. Diagnosis etiologis", icon: "search" });
	const et = etiology(s, ranked[0]?.l);
	const pnsDx = s.pnsSel.map((id) => PNS.find((x) => x.id === id)!);
	if (!et.length && !pnsDx.length) c3.createDiv({ cls: "mp-k-muted", text: "Isi onset dan konteks pada langkah 1 untuk mengurutkan etiologi (mnemonik VITAMIN-C-D)." });
	if (et.length) table(c3, ["Kemungkinan", "Alasan", "Pemeriksaan penunjang"], et.slice(0, 4).map((e) => [e.t, e.why.join("; "), e.tests]));
	for (const p of pnsDx) alertBox(c3, "blue", `${p.t}: penyebab tersering`, [p.dx, `Pemeriksaan: ${p.tests}`]);
	// ---- Kesimpulan
	const topis = [...(ranked[0] ? [`${ranked[0].l.name} sisi ${lesionSide(ranked[0].l, s.side, sel)}`] : []), ...pnsDx.map((p) => p.level)].join("; ") || "—";
	const etio = et[0] ? `Suspek ${et[0].t.split(" (")[0].toLowerCase()}${et[1] ? ` DD ${et[1].t.split(" (")[0].toLowerCase()}` : ""}` : pnsDx[0] ? `DD: ${pnsDx[0].dx}` : "—";
	const sum = `Diagnosis klinis: ${klinis.join(", ") || "—"}${s.onset ? ` (onset ${s.onset})` : ""}\nDiagnosis topis: ${topis}\nDiagnosis etiologis: ${etio}`;
	const c4 = card(el, { title: "Kesimpulan untuk CPPT (A)", icon: "clipboard" });
	c4.createEl("pre", { cls: "mp-rx-pre", text: sum });
	btn(c4, "Salin", "copy", () => copyText(sum), "primary");
	note(el, "Alat bantu penalaran, bukan pengganti pemeriksaan neurologis lengkap & pencitraan. Defisit mendadak = kemungkinan stroke: aktifkan jalur stroke tanpa menunggu analisis ini.", "amber");
}
