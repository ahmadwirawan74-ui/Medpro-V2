/**
 * MedPro 4.7 — Alat interaktif Bagian: Psikiatri, Indera, Respirasi, Kardiovaskular.
 * Rujukan: PPDGJ-III (Depkes 1993); PANSS-EC (Montoya 2011); Buku Ajar Ilmu Penyakit Mata & THT FKUI; WHO ICD-11 gangguan penglihatan;
 * GOLD 2025; ATS/ERS 2022 interpretasi spirometri; BTS CURB-65 (Lim 2003); Konsensus PERHI 2021 / ESH 2023; HEART (Backus 2013).
 */
import type { HubView } from "./hub-view";
import { RHYTHMS, ekgRate, ekgSamples } from "./med-ekg";
import {
	S, svg, txt, fmt, tv, keep, sec, chips, mchips, field, tiles, tileSum, optRows, optSum, ring, verdict, band, zoneOf, copyBtn, btn,
	dzLinks, srcLine, note, quizBox, shuffle, pick, loop, reduced, checks, cnt, pills, slider, numIn, rich, TItem, OItem, Tone,
} from "./bagian-ui";

type Tool = (hub: HubView, el: HTMLElement) => void;

// ============================================================ PSIKIATRI
const MSE: [string, string, string[], boolean?][] = [
	["pen", "Penampilan", ["Sesuai usia, rawat diri baik", "Kurang rawat diri", "Tampak lebih tua dari usianya", "Berpakaian/berdandan tidak wajar"]],
	["kes", "Kesadaran", ["Jernih (compos mentis)", "Berubah", "Menurun"]],
	["sik", "Sikap terhadap pemeriksa", ["Kooperatif", "Tidak kooperatif", "Curiga", "Bermusuhan", "Apatis"], true],
	["psi", "Psikomotor", ["Normoaktif", "Hipoaktif / retardasi", "Hiperaktif / gelisah", "Gejala katatonik"]],
	["bic", "Pembicaraan", ["Spontan, lancar, artikulasi jelas", "Lambat & sedikit", "Cepat & banyak (logore)", "Volume keras", "Mutisme"], true],
	["mood", "Mood", ["Eutimik", "Hipotimik (sedih)", "Hipertimik (elasi)", "Disforik / iritabel", "Cemas"]],
	["afek", "Afek", ["Luas", "Menyempit", "Tumpul", "Datar", "Labil"]],
	["ser", "Keserasian afek", ["Serasi", "Tidak serasi"]],
	["bentuk", "Bentuk pikir", ["Realistik", "Non-realistik (autistik)"]],
	["arus", "Arus pikir", ["Koheren", "Asosiasi longgar", "Flight of ideas", "Sirkumstansial", "Tangensial", "Blocking", "Inkoheren"], true],
	["isi", "Isi pikir", ["Tidak ada waham", "Waham kejar", "Waham kebesaran", "Waham rujukan", "Waham bersalah/dosa", "Waham somatik", "Thought insertion/withdrawal/broadcasting", "Preokupasi", "Ide bunuh diri"], true],
	["pers", "Persepsi", ["Tidak ada gangguan", "Halusinasi auditorik", "Halusinasi visual", "Halusinasi taktil/olfaktorik", "Ilusi", "Depersonalisasi/derealisasi"], true],
	["ori", "Orientasi", ["Baik (waktu, tempat, orang)", "Terganggu waktu", "Terganggu tempat", "Terganggu orang"], true],
	["mem", "Daya ingat", ["Baik", "Terganggu segera", "Terganggu jangka pendek", "Terganggu jangka panjang"], true],
	["kon", "Konsentrasi & perhatian", ["Baik", "Terganggu"]],
	["imp", "Pengendalian impuls", ["Baik", "Terganggu"]],
	["dn", "Daya nilai sosial", ["Baik", "Terganggu"]],
	["rta", "Uji daya nilai realita (RTA)", ["Baik", "Terganggu"]],
	["til", "Tilikan", ["Derajat 1 — menyangkal sakit", "Derajat 2 — ambivalen", "Derajat 3 — menyalahkan faktor luar", "Derajat 4 — sadar sakit, penyebab tak diketahui", "Derajat 5 — tilikan intelektual", "Derajat 6 — tilikan emosional sejati"]],
	["tdp", "Taraf dapat dipercaya", ["Dapat dipercaya", "Kurang dapat dipercaya"]],
];
const mse: Tool = (hub, el) => {
	const s = tv(hub, "mse", () => ({ v: {} as Record<string, string[]> }));
	const acts = el.createDiv("mp-bt-acts");
	const body = el.createDiv("mp-bt-mse");
	const out = el.createDiv();
	const draw = () => {
		body.empty();
		for (const [k, label, opts, multi] of MSE) {
			const f = body.createDiv("mp-bt-field"); f.createDiv({ cls: "mp-bt-fl", text: label + (multi ? " · boleh lebih dari satu" : "") });
			const r = f.createDiv("mp-bt-chips" + (multi ? " is-multi" : ""));
			for (const o of opts) {
				const on = (s.v[k] ?? []).includes(o);
				const b = r.createEl("button", { cls: "mp-bt-chip" + (on ? " is-on" : ""), text: o, attr: { "aria-pressed": String(on) } });
				b.onclick = () => {
					const cur = s.v[k] ?? [];
					if (multi) { const first = opts[0]; let nx = cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]; if (o === first) nx = nx.includes(first) ? [first] : nx; else nx = nx.filter((x) => x !== first); s.v[k] = nx; }
					else s.v[k] = cur[0] === o ? [] : [o];
					r.querySelectorAll(".mp-bt-chip").forEach((x) => { const t = x.textContent ?? ""; const v = (s.v[k] ?? []).includes(t); x.toggleClass("is-on", v); x.setAttr("aria-pressed", String(v)); });
					keep(hub); res();
				};
			}
		}
	};
	const text = () => ["STATUS MENTAL", ...MSE.filter(([k]) => (s.v[k] ?? []).length).map(([k, l]) => `• ${l}: ${(s.v[k] ?? []).join(", ")}`)].join("\n");
	const res = () => {
		out.empty();
		const has = (k: string, re: RegExp) => (s.v[k] ?? []).some((x) => re.test(x));
		const n = MSE.filter(([k]) => (s.v[k] ?? []).length).length;
		const flags: [Tone, string][] = [];
		if (has("isi", /^Waham|Thought/) || has("pers", /Halusinasi/)) flags.push(["violet", "Ada **gejala psikotik** (waham/halusinasi) — RTA biasanya terganggu; telusuri gangguan psikotik (Kriteria PPDGJ-III › Skizofrenia)."]);
		if (has("mood", /Hipotimik/) && has("afek", /Menyempit|Tumpul|Datar/)) flags.push(["amber", "Pola **depresif** — nilai kriteria episode depresif (PPDGJ-III) dan risiko bunuh diri."]);
		if (has("isi", /bunuh diri/)) flags.push(["red", "**Ide bunuh diri** — nilai risiko bunuh diri sekarang (Kesehatan jiwa), amankan lingkungan & benda berbahaya, jangan tinggalkan sendiri."]);
		if (has("mood", /Hipertimik/) && (has("bic", /logore/) || has("arus", /Flight/))) flags.push(["amber", "Pola **manik/hipomanik** — pertimbangkan gangguan afektif bipolar."]);
		if (has("kes", /Berubah|Menurun/) || has("ori", /Terganggu/)) flags.push(["red", "Gangguan kesadaran/orientasi — pikirkan **gangguan mental organik (delirium)**: cari penyebab medis (infeksi, metabolik, obat, zat)."]);
		const box = out.createDiv("mp-bt-mseo");
		const h = box.createDiv("mp-bt-mseh"); h.createSpan({ text: `Status psikiatrikus · ${n}/${MSE.length} domain` });
		const pre = box.createEl("pre", { cls: "mp-bt-pre", text: n ? text() : "Belum ada temuan dipilih — ketuk chip di atas, atau tekan “Isi normal semua”." });
		void pre;
		const a = box.createDiv("mp-bt-acts"); copyBtn(a, "Salin ke CPPT", text);
		if (flags.length) verdict(out, flags.some((f) => f[0] === "red") ? "red" : "amber", "Kesan awal", flags.map((f) => f[1]), "🧭");
		dzLinks(hub, out, ["skizofrenia", "depresi", "bipolar", "delirium", "percobaan-bunuh-diri"]);
	};
	btn(acts, "✨ Isi normal semua", () => { for (const [k, , opts] of MSE) s.v[k] = [opts[0]]; s.v.til = ["Derajat 6 — tilikan emosional sejati"]; keep(hub); draw(); res(); }, "is-pri");
	btn(acts, "↺ Kosongkan", () => { s.v = {}; keep(hub); draw(); res(); });
	draw(); res();
	srcLine(el, "Kaplan & Sadock's Synopsis of Psychiatry; Buku Ajar Psikiatri FKUI (tilikan 6 derajat).");
};

const DEP_U: [string, string, string?][] = [["u1", "Afek depresif", "sedih/murung hampir sepanjang hari"], ["u2", "Kehilangan minat & kegembiraan", "anhedonia"], ["u3", "Berkurangnya energi", "mudah lelah, aktivitas menurun"]];
const DEP_L: [string, string, string?][] = [["l1", "Konsentrasi & perhatian berkurang"], ["l2", "Harga diri & kepercayaan diri berkurang"], ["l3", "Gagasan rasa bersalah & tidak berguna"], ["l4", "Pandangan masa depan suram & pesimistis"], ["l5", "Gagasan/perbuatan membahayakan diri atau bunuh diri"], ["l6", "Tidur terganggu"], ["l7", "Nafsu makan berkurang"]];
const SKZ1: [string, string, string?][] = [["a", "Thought echo / insertion / withdrawal / broadcasting", "isi pikiran bergema, disisipkan, ditarik, atau tersiar"], ["b", "Waham dikendalikan, dipengaruhi, pasif, atau persepsi delusional", ""], ["c", "Halusinasi auditorik khas", "suara mengomentari terus-menerus, mendiskusikan pasien, atau dari bagian tubuh"], ["d", "Waham menetap lain yang tak wajar & mustahil", "menurut budaya setempat (kekuatan supranatural, identitas agama/politik)"]];
const SKZ2: [string, string, string?][] = [["e", "Halusinasi menetap dari panca-indera apa saja", "disertai waham mengambang/ide berlebihan, atau setiap hari berminggu-minggu"], ["f", "Arus pikir terputus atau mengalami sisipan", "inkoheren, tidak relevan, neologisme"], ["g", "Perilaku katatonik", "gaduh gelisah, posturing, fleksibilitas cerea, negativisme, mutisme, stupor"], ["h", "Gejala negatif", "apatis, bicara jarang, afek tumpul/tak wajar — bukan akibat depresi/neuroleptika"]];
const ppdgj: Tool = (hub, el) => {
	const s = tv(hub, "ppdgj", () => ({ tab: "dep", st: {} as Record<string, boolean> }));
	const host = el.createDiv();
	const draw = () => {
		host.empty();
		chips(host, [["dep", "😔 Episode depresif"], ["skz", "🌀 Skizofrenia"], ["gad", "😟 Cemas menyeluruh"], ["pan", "💥 Panik"]], s.tab, (v) => { s.tab = v; keep(hub); draw(); }, "is-tabs");
		const st = s.st; const box = host.createDiv(); const out = host.createDiv();
		const upd = () => { keep(hub); out.empty(); res(out); };
		let res: (o: HTMLElement) => void = () => undefined;
		if (s.tab === "dep") {
			checks(sec(box, "Gejala utama", "F32"), DEP_U, st, upd);
			checks(sec(box, "Gejala lainnya"), DEP_L, st, upd);
			checks(sec(box, "Syarat & penentu"), [["d2w", "Berlangsung ≥ 2 minggu", "boleh kurang bila gejala luar biasa berat & onset cepat"], ["dpsi", "Ada waham, halusinasi, atau stupor depresif"]], st, upd);
			res = (o) => {
				const u = cnt(["u1", "u2", "u3"], st), l = cnt(DEP_L.map((x) => x[0]), st);
				const lad = o.createDiv("mp-bt-ladder");
				pills(lad, "Gejala utama", u, 3, [[2, "R·S"], [3, "B"]]); pills(lad, "Gejala lainnya", l, 7, [[2, "R"], [3, "S"], [4, "B"]]);
				let t: [Tone, string, string];
				if (u === 3 && l >= 4) t = st.dpsi ? ["red", "F32.3 Episode depresif berat dengan gejala psikotik", "Rujuk/konsultasi psikiater; nilai risiko bunuh diri; antidepresan + antipsikotik."] : ["red", "F32.2 Episode depresif berat tanpa gejala psikotik", "Hampir tidak mampu meneruskan kegiatan sosial/pekerjaan. Nilai risiko bunuh diri; rujuk/konsultasi."];
				else if (u >= 2 && l >= 3) t = ["amber", "F32.1 Episode depresif sedang", "Kesulitan nyata dalam kegiatan sosial, pekerjaan & rumah tangga. Psikoterapi + antidepresan."];
				else if (u >= 2 && l >= 2) t = ["amber", "F32.0 Episode depresif ringan", "Sedikit kesulitan dalam pekerjaan/kegiatan sosial. Psikoedukasi, konseling/psikoterapi; pantau."];
				else t = ["slate", "Belum memenuhi kriteria episode depresif", `Perlu ≥ 2 gejala utama + ≥ 2 gejala lainnya (sekarang ${u} utama, ${l} lainnya).`];
				const ok = t[0] !== "slate";
				verdict(o, !st.d2w && ok ? "amber" : t[0], t[1], [t[2], ...(!st.d2w && ok ? ["**Durasi belum ≥ 2 minggu** — diagnosis hanya bila gejala luar biasa berat & onset cepat."] : []), ...(st.dpsi && !(u === 3 && l >= 4) ? ["Gejala psikotik hanya mengubah diagnosis pada episode **berat** (F32.3)."] : []), "Episode sebelumnya pernah ada → **F33** depresif berulang; pernah manik/hipomanik → **F31** bipolar."], "🧾");
				dzLinks(hub, o, ["depresi", "depresi-berat", "bipolar", "campuran-cemas-depresi"]);
			};
		} else if (s.tab === "skz") {
			checks(sec(box, "Kelompok a–d", "≥ 1 yang amat jelas"), SKZ1, st, upd);
			checks(sec(box, "Kelompok e–h", "≥ 2 yang jelas"), SKZ2, st, upd);
			checks(sec(box, "Perjalanan"), [["s1m", "Gejala khas berlangsung ≥ 1 bulan", "tidak termasuk fase prodromal non-psikotik"], ["sbeh", "Perubahan perilaku pribadi yang bermakna", "hilang minat, hidup tak bertujuan, menarik diri secara sosial"]], st, upd);
			res = (o) => {
				const g1 = cnt(["a", "b", "c", "d"], st), g2 = cnt(["e", "f", "g", "h"], st);
				const lad = o.createDiv("mp-bt-ladder"); pills(lad, "Kelompok a–d", g1, 4, [[1, "✓"]]); pills(lad, "Kelompok e–h", g2, 4, [[2, "✓"]]);
				const met = g1 >= 1 || g2 >= 2;
				if (met && st.s1m) verdict(o, "violet", "Memenuhi kriteria F20 Skizofrenia", ["Tentukan subtipe dari gejala dominan: **paranoid** (waham/halusinasi menonjol), **hebefrenik** (afek dangkal tak wajar, perilaku tak bertanggung jawab, onset 15–25 th), **katatonik** (gejala katatonik menonjol), residual, simpleks.", "Singkirkan gangguan afektif dominan, penyakit otak, intoksikasi/putus zat."], "🧾");
				else if (met) verdict(o, "amber", "Gejala skizofrenia < 1 bulan → F23.2", ["**Gangguan psikotik lir-skizofrenia akut**. Bila gejala menetap > 1 bulan, diagnosis diubah menjadi skizofrenia."], "⏳");
				else verdict(o, "slate", "Belum memenuhi kriteria", [`Perlu ≥ 1 gejala a–d yang amat jelas, atau ≥ 2 gejala e–h (sekarang ${g1} dan ${g2}).`]);
				dzLinks(hub, o, ["skizofrenia", "psikotik-akut", "skizofrenia-eps"]);
			};
		} else if (s.tab === "gad") {
			checks(sec(box, "Pola ansietas", "F41.1"), [["gp", "Ansietas sebagai gejala primer, hampir setiap hari", "berlangsung beberapa minggu sampai beberapa bulan"], ["gf", "Tidak terbatas pada situasi tertentu", "mengambang bebas (free floating)"]], st, upd);
			checks(sec(box, "Unsur gejala"), [["ga", "Kecemasan", "khawatir nasib buruk, merasa di ujung tanduk, sulit konsentrasi"], ["gb", "Ketegangan motorik", "gelisah, sakit kepala, gemetar, tidak dapat santai"], ["gc", "Overaktivitas otonomik", "kepala terasa ringan, berkeringat, berdebar, sesak, keluhan lambung, pusing, mulut kering"]], st, upd);
			res = (o) => {
				const e = cnt(["ga", "gb", "gc"], st); const base = st.gp && st.gf;
				pills(o.createDiv("mp-bt-ladder"), "Unsur gejala", e, 3, [[3, "✓"]]);
				if (base && e === 3) verdict(o, "amber", "Sesuai F41.1 Gangguan cemas menyeluruh", ["Psikoedukasi, teknik relaksasi, CBT; farmakoterapi sesuai PPK (SSRI; benzodiazepin hanya jangka pendek)."], "🧾");
				else if (base && e === 2) verdict(o, "amber", "Kemungkinan F41.1 (unsur belum lengkap)", ["Lengkapi anamnesis ketiga unsur gejala."]);
				else verdict(o, "slate", "Belum memenuhi kriteria", ["Perlu ansietas primer hampir setiap hari, tidak situasional, dengan unsur kecemasan, ketegangan motorik & overaktivitas otonomik."]);
				note(o, "Bila kriteria episode depresif juga terpenuhi → diagnosis depresi didahulukan; keduanya ringan & tidak dominan → **F41.2 campuran anxietas-depresi**. Singkirkan hipertiroid, kafein/obat, putus zat.");
				dzLinks(hub, o, ["gad", "campuran-cemas-depresi", "hipertiroid"]);
			};
		} else {
			checks(sec(box, "Serangan panik", "F41.0"), [["pa", "Beberapa kali serangan ansietas berat (otonomik) dalam ± 1 bulan", "berdebar, nyeri dada, tercekik, pusing, rasa akan mati/hilang kendali"], ["p1", "Terjadi saat secara objektif tidak ada bahaya"], ["p2", "Tidak terbatas pada situasi yang sudah diketahui/dapat diduga"], ["p3", "Relatif bebas gejala di antara serangan", "boleh ada cemas antisipatorik"]], st, upd);
			res = (o) => {
				const n = cnt(["pa", "p1", "p2", "p3"], st);
				pills(o.createDiv("mp-bt-ladder"), "Kriteria terpenuhi", n, 4, [[4, "✓"]]);
				if (n === 4) verdict(o, "amber", "Sesuai F41.0 Gangguan panik", ["Psikoedukasi (serangan tidak berbahaya), latihan napas, CBT; SSRI jangka panjang sesuai PPK."], "🧾");
				else if (st.pa && !st.p2) verdict(o, "amber", "Serangan hanya pada situasi tertentu", ["Pertimbangkan **agorafobia/fobia (F40)**."]);
				else verdict(o, "slate", "Belum memenuhi kriteria", [`${n}/4 kriteria terpenuhi.`]);
				note(o, "Serangan pertama: **singkirkan penyebab organik** — SKA/aritmia (EKG), hipertiroid, hipoglikemia, asma, intoksikasi/putus zat.", "⚠️");
				dzLinks(hub, o, ["panik", "gad"]);
			};
		}
		res(out);
	};
	draw();
	srcLine(el, "PPDGJ-III (Departemen Kesehatan RI, 1993) / ICD-10.");
};

const PAN: [string, string, string][] = [["p4", "Gaduh gelisah (excitement)", "hiperaktif, reaktif berlebihan, mood labil"], ["p7", "Permusuhan (hostility)", "marah, sarkastis, kata kasar, ancaman, kekerasan"], ["g4", "Ketegangan (tension)", "takut/cemas tampak dari postur, tremor, berkeringat"], ["g8", "Tidak kooperatif", "menolak instruksi, menolak diperiksa"], ["g14", "Pengendalian impuls buruk", "ledakan marah, perilaku tiba-tiba tak terkendali"]];
const PLV = ["", "Tidak ada", "Minimal", "Ringan", "Sedang", "Agak berat", "Berat", "Sangat berat"];
const panss: Tool = (hub, el) => {
	const s = tv(hub, "panss", () => ({ v: { p4: 1, p7: 1, g4: 1, g8: 1, g14: 1 } as Record<string, number>, hist: [] as { t: number; v: number }[] }));
	const top = el.createDiv("mp-bt-panss"); const out = el.createDiv();
	for (const [k, t, sub] of PAN) {
		const r = top.createDiv("mp-bt-prow");
		const h = r.createDiv("mp-bt-prh"); const tt = h.createDiv("mp-grow"); tt.createDiv({ cls: "mp-bt-prt", text: t }); tt.createDiv({ cls: "mp-bt-prs", text: sub });
		const lv = h.createSpan({ cls: "mp-bt-prv" });
		const sc = r.createDiv("mp-bt-psc");
		const paint = () => { lv.setText(`${s.v[k]} · ${PLV[s.v[k]]}`); lv.style.setProperty("--h", String(130 - (s.v[k] - 1) * 21)); sc.querySelectorAll("button").forEach((b, i) => b.toggleClass("is-on", i + 1 <= s.v[k])); };
		for (let i = 1; i <= 7; i++) { const b = sc.createEl("button", { cls: "mp-bt-pb", text: String(i), attr: { "aria-label": `${t}: ${i} ${PLV[i]}` } }); b.style.setProperty("--h", String(130 - (i - 1) * 21)); b.onclick = () => { s.v[k] = i; paint(); keep(hub); res(); }; }
		paint();
	}
	const res = () => {
		out.empty();
		const tot = PAN.reduce((a, [k]) => a + s.v[k], 0); const mx = Math.max(...PAN.map(([k]) => s.v[k]));
		const tone: Tone = tot >= 20 ? "red" : tot >= 14 && mx >= 4 ? "amber" : "green";
		const g = out.createDiv("mp-bt-resrow");
		ring(g, String(tot), (tot - 5) / 30, tone, "Total PANSS-EC", "rentang 5–35");
		const v = g.createDiv("mp-grow");
		verdict(v, tone, tot >= 20 ? "Agitasi berat" : tot >= 14 && mx >= 4 ? "Agitasi bermakna klinis" : "Tidak ada agitasi bermakna", tot >= 14 && mx >= 4 ? ["Keselamatan dahulu: lingkungan aman, petugas cukup, **de-eskalasi verbal**.", "Fiksasi fisik hanya sesuai SOP dengan pemantauan TTV & sirkulasi; dokumentasikan.", "Farmakoterapi sesuai PPK (antipsikotik ± benzodiazepin) — lihat database Obat.", "Cari penyebab organik: delirium, intoksikasi/putus zat, hipoglikemia, hipoksia."] : ["Pantau ulang bila perilaku berubah."]);
		const hb = out.createDiv("mp-bt-hist");
		const hh = hb.createDiv("mp-bt-histh"); hh.createSpan({ text: "Pantau respons (catat tiap 15–30 menit)" });
		btn(hh, "＋ Catat skor sekarang", () => { s.hist.push({ t: Date.now(), v: tot }); if (s.hist.length > 12) s.hist.shift(); keep(hub); res(); }, "is-pri is-sm");
		if (s.hist.length) btn(hh, "Hapus", () => { s.hist = []; keep(hub); res(); }, "is-sm");
		if (s.hist.length >= 1) {
			const W = 300, H = 90; const sv = svg(hb, W, H, "mp-bt-spark");
			for (const y of [14, 20]) { const yy = H - 10 - ((y - 5) / 30) * (H - 20); S("line", { x1: 0, x2: W, y1: yy, y2: yy, class: "mp-bt-sparkg" }, sv); txt(sv, 2, yy - 2, String(y), { class: "mp-bt-sparkl" }); }
			const pts = s.hist.map((p, i) => [s.hist.length === 1 ? W / 2 : 14 + (i * (W - 28)) / (s.hist.length - 1), H - 10 - ((p.v - 5) / 30) * (H - 20)]);
			S("polyline", { points: pts.map((p) => p.join(",")).join(" "), class: "mp-bt-sparkp" }, sv);
			pts.forEach(([x, y], i) => { S("circle", { cx: x, cy: y, r: 4, class: "mp-bt-sparkd" }, sv); txt(sv, x, y - 8, String(s.hist[i].v), { class: "mp-bt-sparkv", "text-anchor": "middle" }); });
			const a = s.hist[0].v, b = s.hist[s.hist.length - 1].v;
			hb.createDiv({ cls: "mp-bt-histt", text: s.hist.length > 1 ? `${new Date(s.hist[0].t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} → ${new Date(s.hist[s.hist.length - 1].t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}: ${a} → ${b} (${b <= a ? "turun" : "naik"} ${Math.abs(Math.round(((a - b) / a) * 100))}%)` : "Catat lagi setelah intervensi untuk melihat tren." });
		}
		dzLinks(hub, out, ["gaduh-gelisah-nonorganik", "gaduh-gelisah-organik", "delirium"]);
	};
	res();
	srcLine(el, "Montoya A et al. Validation of the Excited Component of the PANSS (PANSS-EC), 2011.");
};

// ============================================================ INDERA
interface MM { vis: string; inj: string; sek: string; ny: string; kor: string; pup: string; x: Record<string, boolean> }
const MM_DDX: { id: string; t: string; dz: string[]; w: (s: MM) => [number, number]; tip: string }[] = [
	{ id: "kb", t: "Konjungtivitis bakteri", dz: ["konjungtivitis"], tip: "Kompres, bersihkan sekret, antibiotik topikal (kloramfenikol/levofloksasin tetes) 5–7 hari.", w: (s) => [(s.vis === "n" ? 2 : 0) + (s.inj === "konj" ? 3 : 0) + (s.sek === "puru" ? 3 : 0) + (s.ny === "r" ? 1 : 0) + (s.kor === "j" ? 1 : 0) + (s.pup === "n" ? 1 : 0), 11] },
	{ id: "kv", t: "Konjungtivitis virus", dz: ["konjungtivitis"], tip: "Self-limiting 1–3 minggu; kompres dingin, air mata buatan; sangat menular — cuci tangan.", w: (s) => [(s.vis === "n" ? 2 : 0) + (s.inj === "konj" ? 3 : 0) + (s.sek === "serous" ? 3 : 0) + (s.x.demam ? 2 : 0) + (s.kor === "j" ? 1 : 0) + (s.pup === "n" ? 1 : 0) + (s.ny === "r" ? 1 : 0), 13] },
	{ id: "ka", t: "Konjungtivitis alergi", dz: ["konjungtivitis"], tip: "Hindari alergen, kompres dingin, antihistamin/stabilisator sel mast topikal.", w: (s) => [(s.vis === "n" ? 2 : 0) + (s.inj === "konj" ? 2 : 0) + (s.sek === "muko" ? 2 : 0) + (s.x.gatal ? 3 : 0) + (s.x.atopi ? 2 : 0) + (s.kor === "j" ? 1 : 0) + (s.ny === "r" ? 1 : 0), 13] },
	{ id: "ps", t: "Perdarahan subkonjungtiva", dz: ["perdarahan-subkonjungtiva"], tip: "Hilang sendiri 1–2 minggu; cek tekanan darah, riwayat trauma & antikoagulan.", w: (s) => [(s.inj === "bercak" ? 5 : 0) + (s.vis === "n" ? 2 : 0) + (s.sek === "none" ? 1 : 0) + (s.ny === "r" ? 1 : 0) + (s.kor === "j" ? 1 : 0), 10] },
	{ id: "ep", t: "Episkleritis", dz: ["episkleritis"], tip: "Umumnya ringan & sembuh sendiri; air mata buatan, OAINS topikal/oral.", w: (s) => [(s.inj === "sektor" ? 4 : 0) + (s.vis === "n" ? 2 : 0) + (s.ny === "r" ? 2 : 0) + (s.sek === "none" ? 1 : 0) + (s.kor === "j" ? 1 : 0), 10] },
	{ id: "sk", t: "Skleritis", dz: ["skleritis"], tip: "Nyeri hebat menembus, sering terkait penyakit autoimun — rujuk dokter mata.", w: (s) => [(s.inj === "sektor" ? 3 : 0) + (s.ny === "b" ? 4 : 0) + (s.sek === "none" ? 1 : 0) + (s.kor === "j" ? 1 : 0), 9] },
	{ id: "pt", t: "Pterigium", dz: ["pterigium"], tip: "Lindungi dari sinar UV/debu; air mata buatan; operasi bila mendekati aksis visual.", w: (s) => [(s.inj === "pteri" ? 6 : 0) + (s.vis === "n" ? 1 : 0) + (s.sek === "none" ? 1 : 0) + (s.ny === "r" ? 1 : 0), 9] },
	{ id: "ke", t: "Keratitis / ulkus kornea", dz: ["keratitis", "ulkus-kornea"], tip: "Darurat mata: jangan beri steroid; rujuk segera untuk kerokan & antibiotik/antijamur intensif.", w: (s) => [(s.vis === "t" ? 2 : 0) + (s.inj === "sil" ? 2 : 0) + (s.kor === "k" ? 4 : 0) + (s.x.foto ? 2 : 0) + (s.ny === "b" ? 1 : 0) + (s.sek === "puru" ? 1 : 0) + (s.x.lensa ? 1 : 0) + (s.x.trauma ? 1 : 0), 14] },
	{ id: "uv", t: "Uveitis anterior (iritis)", dz: ["uveitis-anterior"], tip: "Rujuk dokter mata: sikloplegik + steroid topikal (oleh SpM); cari penyakit sistemik.", w: (s) => [(s.vis === "t" ? 2 : 0) + (s.inj === "sil" ? 3 : 0) + (s.pup === "mio" ? 4 : 0) + (s.x.foto ? 2 : 0) + (s.ny === "b" ? 1 : 0) + (s.kor === "j" ? 1 : 0) + (s.sek === "none" ? 1 : 0), 14] },
	{ id: "gl", t: "Glaukoma akut sudut tertutup", dz: ["glaukoma-akut"], tip: "Gawat darurat: asetazolamid oral, timolol tetes, posisi terlentang, rujuk SEGERA ke dokter mata.", w: (s) => [(s.vis === "t" ? 2 : 0) + (s.inj === "sil" ? 2 : 0) + (s.kor === "k" ? 2 : 0) + (s.pup === "mid" ? 4 : 0) + (s.x.tio ? 4 : 0) + (s.x.mual ? 3 : 0) + (s.ny === "b" ? 2 : 0), 19] },
	{ id: "en", t: "Endoftalmitis", dz: ["endoftalmitis"], tip: "Rujuk segera (antibiotik intravitreal) — terutama pasca-operasi/trauma tembus.", w: (s) => [(s.x.hipopion ? 5 : 0) + (s.vis === "t" ? 2 : 0) + (s.ny === "b" ? 2 : 0) + (s.x.trauma ? 2 : 0), 11] },
	{ id: "tk", t: "Trauma kimia mata", dz: ["trauma-kimia-mata"], tip: "IRIGASI SEGERA dengan NaCl 0,9%/air bersih ≥ 15–30 menit hingga pH netral, lalu rujuk.", w: (s) => [(s.x.kimia ? 8 : 0) + (s.ny === "b" ? 1 : 0), 9] },
	{ id: "ba", t: "Benda asing kornea/konjungtiva", dz: ["benda-asing-kornea", "benda-asing-konjungtiva"], tip: "Eversi kelopak, angkat dengan kapas lidi/jarum (kornea), antibiotik topikal; rujuk bila sentral/dalam.", w: (s) => [(s.x.trauma ? 4 : 0) + (s.x.foto ? 1 : 0) + (s.kor === "k" ? 1 : 0) + (s.ny === "r" ? 1 : 0), 7] },
];
function eyeArt(host: HTMLElement, s: MM) {
	host.empty();
	const sv = svg(host, 320, 190, "mp-bt-eye");
	const defs = S("defs", {}, sv);
	const ig = S("radialGradient", { id: "bteIris", cx: "50%", cy: "45%", r: "60%" }, defs);
	S("stop", { offset: "0", "stop-color": "#7c4a1e" }, ig); S("stop", { offset: ".55", "stop-color": "#5b3412" }, ig); S("stop", { offset: "1", "stop-color": "#2f1a08" }, ig);
	const cl = S("clipPath", { id: "bteClip" }, defs); S("path", { d: "M 22 95 Q 160 -12 298 95 Q 160 202 22 95 Z" }, cl);
	const bl = S("filter", { id: "bteBlur", x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs); S("feGaussianBlur", { stdDeviation: "4" }, bl);
	S("path", { d: "M 6 95 Q 160 -40 314 95 Q 160 230 6 95 Z", class: "mp-bt-eyeskin" }, sv);
	const g = S("g", { "clip-path": "url(#bteClip)" }, sv);
	S("rect", { x: 0, y: 0, width: 320, height: 190, fill: "#fbf7f2" }, g);
	const tint = S("ellipse", { cx: 160, cy: 95, rx: 150, ry: 80, fill: "none", stroke: "#f87171", "stroke-width": 60, opacity: s.inj === "konj" ? 0.28 : 0, filter: "url(#bteBlur)", class: "mp-bt-fade" }, g);
	void tint;
	const vg = S("g", { opacity: s.inj === "konj" ? 1 : 0, class: "mp-bt-fade" }, g);
	for (const d of ["M 24 92 C 50 80 70 96 96 86", "M 30 110 C 55 104 78 118 104 106", "M 28 75 C 50 70 62 60 88 66", "M 296 92 C 270 80 250 96 224 88", "M 292 112 C 268 106 246 120 220 108", "M 290 74 C 268 70 256 60 232 66", "M 60 128 C 80 122 96 132 112 122", "M 262 130 C 244 124 226 134 210 124"]) S("path", { d, class: "mp-bt-vessel" }, vg);
	S("path", { d: "M 22 95 C 60 84 80 92 112 82", class: "mp-bt-vessel is-thin" }, vg);
	S("path", { d: "M 238 64 C 262 60 270 78 290 76 C 296 92 288 112 276 116 C 258 122 240 112 236 98 C 232 86 230 70 238 64 Z", fill: "#dc2626", opacity: s.inj === "bercak" ? 0.92 : 0, class: "mp-bt-fade" }, g);
	const sk = S("g", { opacity: s.inj === "sektor" ? 1 : 0, class: "mp-bt-fade" }, g);
	S("path", { d: "M 214 60 Q 250 52 270 74 L 244 102 Q 228 86 212 86 Z", fill: "#ef4444", opacity: 0.45, filter: "url(#bteBlur)" }, sk);
	S("circle", { cx: 238, cy: 78, r: 7, fill: "#e11d48", opacity: 0.8 }, sk);
	const pg = S("g", { opacity: s.inj === "pteri" ? 1 : 0, class: "mp-bt-fade" }, g);
	S("path", { d: "M 20 80 Q 70 88 122 92 Q 70 100 20 112 Z", fill: "#f4b2a6", stroke: "#e98a7c", "stroke-width": 1.5 }, pg);
	for (const d of ["M 26 88 L 116 92", "M 26 104 L 112 96", "M 30 96 L 118 94"]) S("path", { d, stroke: "#dc6b5c", "stroke-width": 1.2, fill: "none" }, pg);
	S("circle", { cx: 160, cy: 95, r: 56, fill: "none", stroke: "#be185d", "stroke-width": 14, opacity: s.inj === "sil" ? 0.55 : 0, filter: "url(#bteBlur)", class: "mp-bt-fade" }, g);
	S("circle", { cx: 160, cy: 95, r: 47, fill: "url(#bteIris)" }, g);
	for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; S("line", { x1: 160 + Math.cos(a) * 18, y1: 95 + Math.sin(a) * 18, x2: 160 + Math.cos(a) * 44, y2: 95 + Math.sin(a) * 44, stroke: "#9a6332", "stroke-width": 1.2, opacity: 0.45 }, g); }
	const pr = s.pup === "mio" ? 7 : s.pup === "mid" ? 23 : 14;
	if (s.pup === "mio") S("path", { d: `M ${160 - pr} 95 Q ${160 - pr} ${95 - pr - 2} ${160 + 2} ${95 - pr} Q ${160 + pr + 2} ${95 - pr + 3} ${160 + pr} 96 Q ${160 + pr - 1} ${95 + pr} 160 ${95 + pr + 1} Q ${160 - pr - 2} ${95 + pr} ${160 - pr} 95 Z`, fill: "#0b0b0b", class: "mp-bt-pupil" }, g);
	else S("circle", { cx: 160, cy: 95, r: pr, fill: "#0b0b0b", class: "mp-bt-pupil" }, g);
	const ic = S("clipPath", { id: "bteIrisClip" }, defs); S("circle", { cx: 160, cy: 95, r: 47 }, ic);
	S("rect", { x: 110, y: 124, width: 100, height: 30, fill: "#fff7e6", opacity: s.x.hipopion ? 0.95 : 0, "clip-path": "url(#bteIrisClip)", class: "mp-bt-fade" }, g);
	S("circle", { cx: 160, cy: 95, r: 50, fill: "#f1f5f9", opacity: s.kor === "k" ? 0.5 : 0, class: "mp-bt-fade" }, g);
	S("circle", { cx: 176, cy: 84, r: 9, fill: "#fffbeb", opacity: s.kor === "k" && (s.sek === "puru" || s.x.lensa) ? 0.95 : 0, class: "mp-bt-fade" }, g);
	S("ellipse", { cx: 146, cy: 80, rx: 9, ry: 6, fill: "#fff", opacity: 0.85 }, g);
	S("path", { d: "M 40 128 Q 160 196 280 128", stroke: "#bfdbfe", "stroke-width": 5, fill: "none", opacity: s.sek === "serous" ? 0.9 : 0, class: "mp-bt-fade" }, g);
	const pu = S("g", { opacity: s.sek === "puru" ? 1 : 0, class: "mp-bt-fade" }, g);
	for (const [x, y, r] of [[34, 98, 9], [60, 126, 7], [100, 146, 6], [212, 146, 5], [268, 124, 7]]) S("circle", { cx: x, cy: y, r, fill: "#eab308", opacity: 0.85 }, pu);
	const mu = S("g", { opacity: s.sek === "muko" ? 1 : 0, class: "mp-bt-fade" }, g);
	for (const d of ["M 40 112 Q 70 128 96 140", "M 220 140 Q 250 128 280 112"]) S("path", { d, stroke: "#f8fafc", "stroke-width": 4, fill: "none", opacity: 0.95 }, mu);
	S("path", { d: "M 22 95 Q 160 -12 298 95", class: "mp-bt-lid" }, sv);
	S("path", { d: "M 22 95 Q 160 202 298 95", class: "mp-bt-lid is-low" }, sv);
	for (let i = 0; i < 13; i++) { const t = 0.12 + i * 0.063; const x = (1 - t) * (1 - t) * 22 + 2 * (1 - t) * t * 160 + t * t * 298; const y = (1 - t) * (1 - t) * 95 + 2 * (1 - t) * t * -12 + t * t * 95; S("line", { x1: x, y1: y, x2: x + (x - 160) * 0.06, y2: y - 13, class: "mp-bt-lash" }, sv); }
}
const matamerah: Tool = (hub, el) => {
	const s = tv(hub, "matamerah", (): MM => ({ vis: "n", inj: "konj", sek: "puru", ny: "r", kor: "j", pup: "n", x: {} }));
	const stage = el.createDiv("mp-bt-eyestage"); const art = stage.createDiv("mp-bt-eyeart"); const lab = stage.createDiv("mp-bt-eyelab");
	const ctl = el.createDiv("mp-bt-ctl"); const out = el.createDiv();
	const upd = () => { keep(hub); eyeArt(art, s); lab.setText(`Visus ${s.vis === "n" ? "normal" : "turun"} · ${s.inj === "konj" ? "injeksi konjungtiva" : s.inj === "sil" ? "injeksi siliar" : s.inj === "bercak" ? "bercak perdarahan" : s.inj === "sektor" ? "merah sektoral" : "selaput segitiga"}`); res(); };
	field(ctl, "Visus", [["n", "Normal"], ["t", "Turun"]], s.vis, (v) => { s.vis = v; upd(); });
	field(ctl, "Pola kemerahan", [["konj", "Injeksi konjungtiva (perifer)"], ["sil", "Injeksi siliar (sekitar kornea)"], ["bercak", "Bercak merah terang"], ["sektor", "Merah sektoral/nodul"], ["pteri", "Selaput segitiga dari nasal"]], s.inj, (v) => { s.inj = v; upd(); });
	field(ctl, "Sekret", [["none", "Tidak ada"], ["serous", "Berair"], ["puru", "Mukopurulen"], ["muko", "Mukoid lengket"]], s.sek, (v) => { s.sek = v; upd(); });
	field(ctl, "Nyeri", [["r", "Tidak/ringan (mengganjal)"], ["b", "Sedang–hebat"]], s.ny, (v) => { s.ny = v; upd(); });
	field(ctl, "Kornea", [["j", "Jernih"], ["k", "Keruh / infiltrat"]], s.kor, (v) => { s.kor = v; upd(); });
	field(ctl, "Pupil", [["n", "Normal"], ["mio", "Miosis, iregular"], ["mid", "Mid-dilatasi, refleks lambat"]], s.pup, (v) => { s.pup = v; upd(); });
	const f = ctl.createDiv("mp-bt-field"); f.createDiv({ cls: "mp-bt-fl", text: "Temuan lain" });
	mchips(f, [["gatal", "Gatal"], ["foto", "Fotofobia"], ["mual", "Sakit kepala + mual/muntah"], ["tio", "TIO tinggi (palpasi keras)"], ["hipopion", "Hipopion"], ["demam", "Demam/ISPA"], ["atopi", "Riwayat atopi"], ["trauma", "Riwayat trauma/benda asing"], ["kimia", "Terpapar bahan kimia"], ["lensa", "Pemakai lensa kontak"]], s.x, upd);
	const res = () => {
		out.empty();
		const sc = MM_DDX.map((d) => { const [v, m] = d.w(s); return { d, p: v / m, v }; }).filter((x) => x.p >= 0.4).sort((a, b) => b.p - a.p || b.v - a.v).slice(0, 3);
		const red: string[] = [];
		if (s.x.kimia) red.push("Trauma kimia: **irigasi sekarang** ≥ 15–30 menit, baru rujuk.");
		if (s.vis === "t" && s.ny === "b") red.push("Mata merah + **visus turun** + nyeri hebat → rujuk segera ke dokter mata.");
		if (s.x.hipopion) red.push("Hipopion → rujuk segera.");
		if (red.length) verdict(out, "red", "Tanda bahaya", red, "🚨");
		const w = sec(out, "Diagnosis banding teratas", s.vis === "n" ? "kelompok mata merah visus normal" : "kelompok mata merah visus turun");
		if (!sc.length) w.createDiv({ cls: "mp-bt-empty", text: "Kombinasi temuan belum khas — lengkapi pilihan di atas." });
		sc.forEach(({ d, p }, i) => {
			const c = w.createDiv("mp-bt-ddx"); c.style.setProperty("--i", String(i));
			const h = c.createDiv("mp-bt-ddxh"); h.createSpan({ cls: "mp-bt-ddxn", text: `${i + 1}. ${d.t}` }); h.createSpan({ cls: "mp-bt-ddxp", text: `${Math.round(p * 100)}% cocok` });
			const bar = c.createDiv("mp-bt-ddxbar"); bar.createDiv().style.width = `${Math.round(p * 100)}%`;
			c.createDiv({ cls: "mp-bt-ddxt", text: d.tip });
			dzLinks(hub, c, d.dz, "Materi");
		});
		note(out, "Pegangan klasik: **visus normal** → konjungtivitis, perdarahan subkonjungtiva, episkleritis, pterigium. **Visus turun** → keratitis/ulkus, uveitis, glaukoma akut, endoftalmitis.");
	};
	upd();
	srcLine(el, "Ilmu Penyakit Mata (Ilyas, FKUI); AAO Preferred Practice Pattern Conjunctivitis 2023.");
};

const garputala: Tool = (hub, el) => {
	const s = tv(hub, "garputala", () => ({ rk: "+", rl: "+", w: "0", sk: "s", sl: "s" }));
	const stage = el.createDiv("mp-bt-tfstage"); const ctl = el.createDiv("mp-bt-ctl"); const out = el.createDiv();
	const g2 = ctl.createDiv("mp-bt-2col");
	const L = g2.createDiv(), Rr = g2.createDiv();
	const upd = () => { keep(hub); draw(); };
	field(L, "Rinne telinga kanan", [["+", "Positif (AC > BC)"], ["-", "Negatif (BC > AC)"]], s.rk, (v) => { s.rk = v; upd(); });
	field(Rr, "Rinne telinga kiri", [["+", "Positif (AC > BC)"], ["-", "Negatif (BC > AC)"]], s.rl, (v) => { s.rl = v; upd(); });
	field(ctl, "Weber (garpu tala di garis tengah)", [["0", "Tidak ada lateralisasi"], ["R", "Lateralisasi ke kanan"], ["L", "Lateralisasi ke kiri"]], s.w, (v) => { s.w = v; upd(); });
	const g3 = ctl.createDiv("mp-bt-2col"); const a = g3.createDiv(), b = g3.createDiv();
	field(a, "Schwabach kanan", [["s", "Sama dgn pemeriksa"], ["pendek", "Memendek"], ["panjang", "Memanjang"]], s.sk, (v) => { s.sk = v; upd(); });
	field(b, "Schwabach kiri", [["s", "Sama dgn pemeriksa"], ["pendek", "Memendek"], ["panjang", "Memanjang"]], s.sl, (v) => { s.sl = v; upd(); });
	const side = (k: string) => (k === "R" ? "kanan" : "kiri");
	const draw = () => {
		const neg = { R: s.rk === "-", L: s.rl === "-" }; const sch = { R: s.sk, L: s.sl };
		let tone: Tone = "green", title = "", lines: string[] = []; const st: Record<string, "ok" | "kond" | "sn" | "mix"> = { R: "ok", L: "ok" };
		if (!neg.R && !neg.L) {
			if (s.w === "0") { title = sch.R === "pendek" && sch.L === "pendek" ? "Curiga tuli sensorineural bilateral simetris" : "Pendengaran normal"; tone = sch.R === "pendek" && sch.L === "pendek" ? "amber" : "green"; if (tone === "amber") { st.R = "sn"; st.L = "sn"; } lines = tone === "green" ? ["Rinne positif kedua telinga, Weber tanpa lateralisasi."] : ["Rinne positif, Weber di tengah, Schwabach memendek bilateral → konfirmasi audiometri (presbiakusis, bising)."]; }
			else { const bad = s.w === "R" ? "L" : "R"; st[bad] = "sn"; tone = "red"; title = `Tuli sensorineural telinga ${side(bad)}`; lines = [`Rinne positif kedua sisi; Weber lateralisasi ke telinga yang **lebih baik** (${side(s.w)}).`, sch[bad] === "pendek" ? `Schwabach memendek di ${side(bad)} — **mendukung**.` : sch[bad] === "panjang" ? "Schwabach memanjang tidak sesuai — ulangi pemeriksaan." : "Schwabach dapat memperkuat (memendek pada sisi sakit).", "Tuli mendadak (< 72 jam) = **kegawatan THT** → rujuk segera."]; }
		} else if (neg.R && neg.L) { st.R = "kond"; st.L = "kond"; tone = "amber"; title = "Tuli konduktif bilateral" + (s.w !== "0" ? `, lebih berat di ${side(s.w)}` : ""); lines = ["Rinne negatif kedua telinga; Weber ke sisi yang lebih berat.", "Penyebab: serumen, OMA/OME/OMSK, perforasi MT, otosklerosis."]; }
		else {
			const bad = neg.R ? "R" : "L";
			if (s.w === bad) { const mix = sch[bad] === "pendek"; st[bad] = mix ? "mix" : "kond"; tone = "amber"; title = mix ? `Tuli campuran telinga ${side(bad)}` : `Tuli konduktif telinga ${side(bad)}`; lines = [`Rinne negatif di ${side(bad)}; Weber lateralisasi ke telinga yang **sakit**.`, mix ? "Schwabach memendek → komponen sensorineural juga ada." : sch[bad] === "panjang" ? "Schwabach memanjang — **mendukung** tuli konduktif." : "Schwabach memanjang akan mendukung.", "Cari serumen, sekret, perforasi, efusi (otoskopi)."]; }
			else if (s.w === "0") { st[bad] = "kond"; tone = "amber"; title = `Kemungkinan tuli konduktif ringan telinga ${side(bad)}`; lines = ["Weber belum lateralisasi — ulangi; konfirmasi audiometri."]; }
			else { st[bad] = "sn"; tone = "red"; title = `Curigai tuli sensorineural berat telinga ${side(bad)}`; lines = [`Rinne negatif **palsu**: bunyi konduksi tulang terdengar oleh telinga ${side(s.w)} (cross-hearing).`, "Weber lateralisasi ke telinga yang sehat. Konfirmasi audiometri dengan masking."]; }
		}
		// gambar kepala
		stage.empty();
		const sv = svg(stage, 320, 200, "mp-bt-head");
		S("ellipse", { cx: 160, cy: 100, rx: 60, ry: 74, class: "mp-bt-headf" }, sv);
		S("path", { d: "M 138 92 q 6 -5 12 0 M 170 92 q 6 -5 12 0 M 152 118 q 8 6 16 0", class: "mp-bt-face" }, sv);
		const ear = (x: number, k: string) => { const c = st[k]; const g = S("g", { class: "mp-bt-ear is-" + c }, sv); S("ellipse", { cx: x, cy: 100, rx: 11, ry: 22 }, g); S("path", { d: `M ${x} 88 q ${x < 160 ? -5 : 5} 12 0 24`, fill: "none", "stroke-width": 2 }, g); const lx = x < 160 ? 48 : 272; txt(sv, lx, 96, k === "R" ? "Kanan" : "Kiri", { "text-anchor": "middle", class: "mp-bt-earl" }); txt(sv, lx, 112, c === "ok" ? "normal" : c === "kond" ? "konduktif" : c === "sn" ? "sensorineural" : "campuran", { "text-anchor": "middle", class: "mp-bt-eart is-" + c }); };
		ear(99, "R"); ear(221, "L");
		const fk = S("g", { class: "mp-bt-fork" }, sv);
		S("path", { d: "M 152 0 L 152 14 Q 160 22 168 14 L 168 0", fill: "none", "stroke-width": 4 }, fk); S("line", { x1: 160, y1: 20, x2: 160, y2: 30, "stroke-width": 4 }, fk);
		const dir = s.w === "R" ? -1 : s.w === "L" ? 1 : 0;
		for (let i = 0; i < 3; i++) {
			if (dir === 0) { S("path", { d: `M ${144 - i * 10} ${50 + i * 7} Q 160 ${58 + i * 9} ${176 + i * 10} ${50 + i * 7}`, class: "mp-bt-wave", style: `--i:${i}` }, sv); }
			else { const x0 = 160 + dir * (14 + i * 16); S("path", { d: `M ${x0} 88 Q ${x0 + dir * 9} 100 ${x0} 112`, class: "mp-bt-wave", style: `--i:${i}` }, sv); }
		}
		txt(sv, 160, 194, s.w === "0" ? "Weber: di tengah" : `Weber → ${side(s.w)}`, { "text-anchor": "middle", class: "mp-bt-earl" });
		out.empty();
		verdict(out, tone, title, lines, "🎵");
		const bars = out.createDiv("mp-bt-acbc");
		for (const k of ["R", "L"] as const) { const r = bars.createDiv("mp-bt-acr"); r.createSpan({ cls: "mp-bt-acl", text: `Rinne ${side(k)}` }); const ac = r.createDiv("mp-bt-acb is-ac"); ac.style.width = neg[k] ? "38%" : "70%"; ac.setText("AC"); const bc = r.createDiv("mp-bt-acb is-bc"); bc.style.width = neg[k] ? "60%" : "36%"; bc.setText("BC"); }
		note(out, "Cara: garpu tala **512 Hz**. Rinne — tangkai di mastoid sampai tak terdengar, pindahkan ke depan liang telinga: masih terdengar = positif. Weber — tangkai di dahi/vertex. Schwabach — bandingkan konduksi tulang pasien dengan pemeriksa.");
		dzLinks(hub, out, ["serumen", "oma", "ome", "omsk", "otosklerosis", "presbiakusis", "tuli-mendadak", "nihl"]);
	};
	draw();
	srcLine(el, "Buku Ajar Ilmu Kesehatan THT-KL FKUI; Panduan Praktik Klinis PERHATI-KL.");
};

interface OT { id: string; t: string; f: string[]; tx: string[]; dz: string[] }
const OTO: OT[] = [
	{ id: "normal", t: "Membran timpani normal", f: ["Warna putih keabuan seperti mutiara, intak", "Refleks cahaya (+) arah jam 5 (kanan) / jam 7 (kiri)", "Umbo, manubrium & prosesus brevis maleus jelas"], tx: ["Tidak perlu terapi"], dz: [] },
	{ id: "oklusi", t: "OMA — stadium oklusi tuba", f: ["MT retraksi: manubrium tampak memendek, prosesus brevis menonjol", "Refleks cahaya berkurang/hilang, warna suram", "Belum ada tanda radang nyata"], tx: ["Dekongestan tetes hidung (HCl efedrin 0,5% anak, 1% dewasa) untuk membuka tuba", "Atasi ISPA penyebab; antibiotik bila curiga infeksi bakteri"], dz: ["oma"] },
	{ id: "hiperemis", t: "OMA — stadium hiperemis (presupurasi)", f: ["Pembuluh darah MT melebar, MT hiperemis & edema", "Refleks cahaya hilang", "Nyeri telinga, demam"], tx: ["Antibiotik (amoksisilin) 7–10 hari", "Dekongestan hidung, analgetik-antipiretik"], dz: ["oma"] },
	{ id: "supurasi", t: "OMA — stadium supurasi", f: ["MT menonjol (bulging) kekuningan, landmark hilang", "Nyeri hebat, demam tinggi, anak rewel", "Ancaman ruptur MT"], tx: ["Antibiotik + analgetik", "Rujuk untuk miringotomi bila bulging hebat (mencegah ruptur tak teratur)"], dz: ["oma"] },
	{ id: "perforasi", t: "OMA — stadium perforasi", f: ["MT ruptur, sekret mukopurulen keluar ke liang telinga (otore)", "Nyeri & demam berkurang setelah pecah", "Perforasi biasanya sentral"], tx: ["Cuci telinga H₂O₂ 3% selama 3–5 hari, keringkan", "Antibiotik oral adekuat ± tetes telinga ofloksasin", "Jangan kemasukan air"], dz: ["oma", "perforasi-mt"] },
	{ id: "resolusi", t: "OMA — stadium resolusi", f: ["MT perlahan kembali normal, sekret berkurang & mengering", "Perforasi kecil dapat menutup sendiri", "Bila sekret > 2 bulan → OMSK"], tx: ["Lanjutkan antibiotik sampai tuntas", "Kontrol pendengaran"], dz: ["oma"] },
	{ id: "ome", t: "Otitis media efusi (serosa)", f: ["MT suram kekuningan/amber, retraksi", "Air-fluid level atau gelembung udara di balik MT", "Tanpa tanda radang akut; tuli konduktif"], tx: ["Observasi 3 bulan (sering sembuh sendiri)", "Atasi rinitis/adenoid; rujuk THT bila menetap (pipa ventilasi)"], dz: ["ome"] },
	{ id: "omsk", t: "OMSK", f: ["Perforasi MT permanen dengan otore > 2 bulan (hilang timbul)", "Tipe aman: perforasi sentral, sekret mukoid", "Tipe bahaya: perforasi marginal/atik, kolesteatoma (keputihan seperti mutiara), sekret berbau"], tx: ["Aman: cuci telinga, tetes ofloksasin, keringkan (dry ear), rujuk timpanoplasti", "Bahaya: RUJUK THT (mastoidektomi) — risiko komplikasi intrakranial"], dz: ["omsk"] },
	{ id: "serumen", t: "Serumen obturans", f: ["Liang telinga tertutup massa kuning–cokelat", "MT tidak tampak", "Rasa penuh, tuli konduktif, kadang tinitus"], tx: ["Lunakkan (karbogliserin 10%/minyak) 3–5 hari", "Ekstraksi dengan kuret/pengait atau irigasi (bila MT diyakini intak)"], dz: ["serumen"] },
];
function tmArt(host: HTMLElement, id: string, left: boolean) {
	host.empty();
	const sv = svg(host, 240, 240, "mp-bt-tm");
	const defs = S("defs", {}, sv);
	const gr = (gid: string, a: string, b: string) => { const g = S("radialGradient", { id: gid, cx: "45%", cy: "40%", r: "65%" }, defs); S("stop", { offset: "0", "stop-color": a }, g); S("stop", { offset: "1", "stop-color": b }, g); };
	gr("btTmN", "#e5e9ef", "#aab4c0"); gr("btTmR", "#f6b2a6", "#d9534f"); gr("btTmY", "#fbe3a1", "#e0a43a"); gr("btTmA", "#f3d39a", "#c9934a"); gr("btTmD", "#d8dee6", "#9aa5b2");
	S("circle", { cx: 120, cy: 120, r: 114, class: "mp-bt-tmcanal" }, sv);
	const g = S("g", { transform: left ? "translate(240 0) scale(-1 1)" : "" }, sv);
	const fill = id === "hiperemis" ? "url(#btTmR)" : id === "supurasi" ? "url(#btTmY)" : id === "ome" ? "url(#btTmA)" : id === "oklusi" ? "url(#btTmD)" : id === "perforasi" || id === "omsk" ? "url(#btTmR)" : "url(#btTmN)";
	S("circle", { cx: 120, cy: 120, r: 92, fill, stroke: "#94a3b8", "stroke-width": 2 }, g);
	if (id === "perforasi" || id === "omsk") S("circle", { cx: 120, cy: 120, r: 92, fill: "#f8fafc", opacity: 0.35 }, g);
	if (id === "resolusi") S("circle", { cx: 120, cy: 120, r: 92, fill: "#fca5a5", opacity: 0.25 }, g);
	if (id === "hiperemis" || id === "supurasi") for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; S("path", { d: `M ${120 + Math.cos(a) * 90} ${120 + Math.sin(a) * 90} Q ${120 + Math.cos(a + 0.2) * 60} ${120 + Math.sin(a + 0.2) * 60} ${120 + Math.cos(a) * 40} ${120 + Math.sin(a) * 40}`, stroke: "#b91c1c", "stroke-width": 1.6, fill: "none", opacity: id === "supurasi" ? 0.5 : 0.85 }, g); }
	const show = !["supurasi", "serumen"].includes(id);
	if (show) {
		const lpX = id === "oklusi" ? 140 : 134, lpY = id === "oklusi" ? 52 : 46;
		S("line", { x1: lpX, y1: lpY + 6, x2: id === "oklusi" ? 126 : 120, y2: id === "oklusi" ? 112 : 122, stroke: "#f8fafc", "stroke-width": 6, "stroke-linecap": "round", opacity: id === "ome" ? 0.7 : 0.95 }, g);
		S("circle", { cx: lpX, cy: lpY + 4, r: id === "oklusi" ? 7.5 : 5, fill: "#ffffff", stroke: "#cbd5e1" }, g);
		S("path", { d: `M ${lpX - 26} 40 Q ${lpX} ${lpY + 8} ${lpX + 30} 44`, stroke: "#cbd5e1", "stroke-width": 1.4, fill: "none" }, g);
		if (["normal", "resolusi"].includes(id)) S("path", { d: "M 124 128 L 170 182 L 186 168 Z", fill: "#ffffff", opacity: id === "resolusi" ? 0.55 : 0.9, class: "mp-bt-tmlight" }, g);
		if (id === "oklusi") S("path", { d: "M 150 160 L 162 172 L 168 166 Z", fill: "#fff", opacity: 0.5 }, g);
	}
	if (id === "supurasi") { S("ellipse", { cx: 108, cy: 104, rx: 34, ry: 22, fill: "#fff", opacity: 0.45 }, g); for (const [x, y] of [[140, 140], [96, 150], [150, 100]]) S("circle", { cx: x, cy: y, r: 6, fill: "#fde68a", opacity: 0.9 }, g); }
	if (id === "perforasi") { S("ellipse", { cx: 112, cy: 150, rx: 22, ry: 17, fill: "#2b0f0f" }, g); S("path", { d: "M 100 166 Q 104 196 112 226 Q 120 196 124 166 Z", fill: "#facc15", opacity: 0.85 }, g); }
	if (id === "omsk") { S("path", { d: "M 82 128 Q 92 92 128 100 Q 160 110 150 148 Q 138 178 104 168 Q 76 156 82 128 Z", fill: "#3b1212" }, g); S("path", { d: "M 98 172 Q 104 200 110 226 Q 118 200 122 172 Z", fill: "#fef9c3", opacity: 0.85 }, g); S("circle", { cx: 84, cy: 48, r: 10, fill: "#fff", stroke: "#e2e8f0" }, g); txt(sv, 120, 236, "kiri atas: kolesteatoma atik (tipe bahaya)", { "text-anchor": "middle", class: "mp-bt-tmnote" }); }
	if (id === "ome") { S("path", { d: "M 34 132 Q 120 122 206 132 L 206 200 L 34 200 Z", fill: "#d4a14a", opacity: 0.45 }, g); S("path", { d: "M 34 132 Q 120 122 206 132", stroke: "#8a5a1a", "stroke-width": 2, fill: "none" }, g); for (const [x, y, r] of [[90, 160, 7], [130, 172, 5], [150, 150, 6], [104, 182, 4]]) S("circle", { cx: x, cy: y, r, fill: "none", stroke: "#fff7e6", "stroke-width": 1.6 }, g); }
	if (id === "serumen") { S("path", { d: "M 20 120 Q 40 30 140 26 Q 222 40 224 128 Q 214 210 120 216 Q 34 206 20 120 Z", fill: "#8b5a2b" }, g); S("path", { d: "M 60 90 Q 100 70 150 84", stroke: "#b07a44", "stroke-width": 8, fill: "none", opacity: 0.7 }, g); S("ellipse", { cx: 170, cy: 150, rx: 18, ry: 10, fill: "#c99a5b", opacity: 0.8 }, g); }
	txt(sv, 120, 16, left ? "Telinga kiri" : "Telinga kanan", { "text-anchor": "middle", class: "mp-bt-tmnote" });
}
const otoskopi: Tool = (hub, el) => {
	const s = tv(hub, "otoskopi", () => ({ id: "normal", left: false }));
	const head = el.createDiv("mp-bt-acts");
	chips(head, [["kanan", "Telinga kanan"], ["kiri", "Telinga kiri"]], s.left ? "kiri" : "kanan", (v) => { s.left = v === "kiri"; keep(hub); draw(); });
	const list = el.createDiv("mp-bt-tmlist");
	const wrap = el.createDiv("mp-bt-tmwrap"); const art = wrap.createDiv("mp-bt-tmart"); const info = wrap.createDiv("mp-bt-tminfo");
	OTO.forEach((o, i) => { const b = list.createEl("button", { cls: "mp-bt-tmb" + (s.id === o.id ? " is-on" : ""), text: o.t.replace("OMA — stadium ", "OMA · ") }); b.style.setProperty("--i", String(i)); b.onclick = () => { s.id = o.id; keep(hub); list.querySelectorAll(".mp-bt-tmb").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; });
	const draw = () => {
		const o = OTO.find((x) => x.id === s.id) ?? OTO[0];
		tmArt(art, o.id, s.left);
		info.empty(); info.createDiv({ cls: "mp-bt-tmt", text: o.t });
		const f = info.createDiv("mp-bt-tmsec"); f.createDiv({ cls: "mp-bt-tmh", text: "🔍 Temuan otoskopi" }); const u = f.createEl("ul"); o.f.forEach((x) => u.createEl("li", { text: x }));
		const t = info.createDiv("mp-bt-tmsec"); t.createDiv({ cls: "mp-bt-tmh", text: "💊 Tata laksana" }); const u2 = t.createEl("ul"); o.tx.forEach((x) => u2.createEl("li", { text: x }));
		if (o.dz.length) dzLinks(hub, info, o.dz, "Materi");
	};
	draw();
	srcLine(el, "Buku Ajar Ilmu Kesehatan THT-KL FKUI (stadium OMA); AAP Clinical Practice Guideline AOM 2013.");
};

const SNELL: [string, number][] = [["6/6", 1], ["6/7,5", 0.8], ["6/9", 0.67], ["6/12", 0.5], ["6/18", 0.33], ["6/24", 0.25], ["6/36", 0.17], ["6/60", 0.1], ["3/60", 0.05], ["1/60", 1 / 60], ["1/300", 1 / 300], ["1/∞", 0.0005], ["0", 0]];
const visus: Tool = (hub, el) => {
	const s = tv(hub, "visus", () => ({ v: "6/12", age: 48 }));
	const g = el.createDiv("mp-bt-vis"); const chart = g.createDiv("mp-bt-vchart"); const info = g.createDiv("mp-bt-vinfo");
	const sel = el.createDiv(); const out = el.createDiv();
	chips(sel, SNELL.map(([k]) => [k, k === "1/300" ? "1/300 goyangan tangan" : k === "1/∞" ? "1/∞ persepsi cahaya" : k === "0" ? "0 (tanpa persepsi cahaya)" : k] as [string, string]), s.v, (v) => { s.v = v; keep(hub); draw(); }, "is-wrap");
	const rows: [string, number][] = [["6/60", 64], ["6/36", 46], ["6/24", 36], ["6/18", 28], ["6/12", 21], ["6/9", 16], ["6/7,5", 13], ["6/6", 11]];
	const draw = () => {
		chart.empty();
		const dirs = ["0", "90", "180", "270"];
		rows.forEach(([k, sz], i) => { const r = chart.createDiv("mp-bt-vrow" + (k === s.v ? " is-on" : "")); r.createSpan({ cls: "mp-bt-vrl", text: k }); const L = r.createDiv("mp-bt-vrE"); const n = Math.min(6, i + 1); for (let j = 0; j < n; j++) { const e = L.createSpan({ cls: "mp-bt-E", text: "E" }); e.style.fontSize = sz + "px"; e.style.transform = `rotate(${dirs[(i * 3 + j * 7) % 4]}deg)`; } });
		const d = (SNELL.find((x) => x[0] === s.v) ?? SNELL[0])[1];
		info.empty();
		const parts = s.v.split("/"); const num6 = parseFloat(parts[0].replace(",", ".")), den = parseFloat((parts[1] ?? "").replace(",", "."));
		const f20 = Number.isFinite(den) && num6 > 0 ? `20/${Math.round((20 * den) / num6)}` : "—";
		const lm = d > 0.001 ? -Math.log10(d) : NaN;
		const cat: [Tone, string] = d >= 0.5 ? ["green", "Tidak ada gangguan penglihatan jauh (≥ 6/12)"] : d >= 0.33 ? ["amber", "Gangguan penglihatan ringan (< 6/12 – 6/18)"] : d >= 0.1 ? ["amber", "Gangguan penglihatan sedang (< 6/18 – 6/60)"] : d >= 0.05 ? ["red", "Gangguan penglihatan berat (< 6/60 – 3/60)"] : ["red", "Kebutaan (< 3/60)"];
		const kv = (k: string, v: string) => { const r = info.createDiv("mp-bt-kv"); r.createSpan({ text: k }); r.createSpan({ cls: "mp-bt-kvv", text: v }); };
		kv("Snellen", s.v); kv("Kaki (feet)", f20); kv("Desimal", d >= 0.01 ? fmt(d, 2) : s.v === "0" ? "0" : "< 0,01"); kv("logMAR", Number.isFinite(lm) && d >= 0.01 ? fmt(lm, 2) : "—");
		out.empty();
		verdict(out, cat[0], cat[1], [d < 1 ? "Visus < 6/6 → **uji pinhole**: membaik = kelainan refraksi; tidak membaik = kelainan organik (katarak, retina, saraf optik)." : "Visus normal."], "👁️");
		const pb = sec(out, "Kacamata baca (presbiopia)", "adisi sesuai usia");
		const pw = pb.createDiv("mp-bt-presb"); const glass = pw.createDiv("mp-bt-glass"); const ad = pw.createDiv("mp-grow");
		const addOf = (a: number) => (a < 40 ? "" : a < 45 ? "S +1,00" : a < 50 ? "S +1,50" : a < 55 ? "S +2,00" : a < 60 ? "S +2,50" : "S +3,00");
		const paintAdd = () => { glass.empty(); const sv = svg(glass, 200, 80, "mp-bt-glsvg"); for (const x of [52, 148]) { S("ellipse", { cx: x, cy: 40, rx: 40, ry: 28, class: "mp-bt-lens" }, sv); txt(sv, x, 46, addOf(s.age) || "—", { "text-anchor": "middle", class: "mp-bt-lenst" }); } S("path", { d: "M 92 34 Q 100 26 108 34", class: "mp-bt-bridge" }, sv); };
		slider(ad, { label: "Usia", v: s.age, min: 35, max: 75, unit: "tahun", on: (v) => { s.age = v; keep(hub); paintAdd(); txtAdd.setText(addOf(v) ? `Adisi ${addOf(v)} untuk jarak baca ± 33 cm` : "Umumnya belum memerlukan adisi (< 40 tahun)"); } });
		const txtAdd = ad.createDiv({ cls: "mp-bt-addt", text: addOf(s.age) ? `Adisi ${addOf(s.age)} untuk jarak baca ± 33 cm` : "Umumnya belum memerlukan adisi (< 40 tahun)" });
		paintAdd();
		note(pb, "Adisi ditambahkan pada koreksi jauh pasien (mis. miopia S −1,00 + adisi S +2,00 → kacamata baca S +1,00). Coba di jarak baca pasien.");
		dzLinks(hub, out, ["kelainan-refraksi", "presbiopia", "katarak-senilis", "glaukoma-kronik"]);
	};
	draw();
	srcLine(el, "WHO ICD-11 klasifikasi gangguan penglihatan; Ilmu Penyakit Mata (Ilyas) — adisi presbiopia.");
};

// ============================================================ RESPIRASI
interface PN { k: string; t: string; r: string; d: string; c: string[]; dz: string[]; y: (t: number) => number; win?: number }
const sm = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const breath = (ph: number, ins = 0.4) => (ph < ins ? sm(ph / ins) : 1 - sm((ph - ins) / (1 - ins)));
const BIOT: [number, number][] = [[4, 0], [0, 7], [3, 0], [0, 11], [5, 0], [0, 6], [2, 0], [0, 9]];
const PN_LIST: PN[] = [
	{ k: "eupnea", t: "Normal (eupnea)", r: "12–20 x/menit, teratur", d: "Irama & kedalaman teratur, ekspirasi sedikit lebih panjang dari inspirasi.", c: ["Orang sehat saat istirahat"], dz: [], y: (t) => breath((t * 0.25) % 1) },
	{ k: "takipnea", t: "Takipnea", r: "> 20 x/menit, dangkal", d: "Napas cepat dan dangkal.", c: ["Demam, nyeri pleuritik, cemas", "Pneumonia, edema paru, emboli paru", "Asidosis (awal), syok"], dz: ["pneumonia", "gagal-jantung"], y: (t) => 0.55 * breath((t * 0.55) % 1) },
	{ k: "bradipnea", t: "Bradipnea", r: "< 12 x/menit", d: "Napas lambat dengan kedalaman normal/bertambah.", c: ["Opioid, sedatif, alkohol", "Peningkatan tekanan intrakranial", "Hipotermia, hipotiroid berat"], dz: [], y: (t) => breath((t * 0.13) % 1) },
	{ k: "kussmaul", t: "Kussmaul", r: "Dalam & cepat, teratur", d: "Napas sangat dalam dan cepat ('lapar udara') — kompensasi asidosis metabolik.", c: ["Ketoasidosis diabetik", "Uremia (PGK/AKI berat)", "Sepsis berat, keracunan metanol/salisilat"], dz: ["kad", "ckd"], y: (t) => 1.75 * breath((t * 0.4) % 1, 0.45) },
	{ k: "cheyne", t: "Cheyne-Stokes", r: "Kresendo–dekresendo + apnea", d: "Napas makin dalam lalu makin dangkal, diikuti apnea 10–60 detik, berulang.", c: ["Gagal jantung berat", "Lesi serebral bilateral/diensefalon, stroke", "Uremia, overdosis, ketinggian"], dz: ["gagal-jantung", "stroke-iskemik"], win: 60, y: (t) => { const c = t % 40; if (c > 30) return 0; return Math.sin((Math.PI * c) / 30) * 1.5 * breath((t * 0.4) % 1); } },
	{ k: "biot", t: "Biot (ataksik)", r: "Tak teratur, berkelompok + apnea", d: "Beberapa napas sama dalam, lalu apnea dengan lama tak teratur.", c: ["Lesi pons/medula oblongata", "Meningitis, peningkatan TIK berat", "Pertanda buruk — kegawatan neurologis"], dz: [], win: 60, y: (t) => { const total = BIOT.reduce((a, [b, ap]) => a + b * 2.5 + ap, 0); let c = t % total; for (const [b, ap] of BIOT) { const dur = b * 2.5 + ap; if (c < dur) { if (b === 0) return 0; return breath((c / 2.5) % 1); } c -= dur; } return 0; } },
	{ k: "apneustik", t: "Apneustik", r: "Inspirasi tertahan lama", d: "Inspirasi dalam yang ditahan beberapa detik sebelum ekspirasi.", c: ["Lesi pons bagian atas/tengah", "Hipoksia/iskemia batang otak"], dz: [], y: (t) => { const c = t % 7; return c < 1.5 ? sm(c / 1.5) : c < 4.5 ? 1 : c < 6 ? 1 - sm((c - 4.5) / 1.5) : 0; } },
	{ k: "obstruktif", t: "Ekspirasi memanjang (obstruktif)", r: "Inspirasi singkat, ekspirasi panjang", d: "Udara terperangkap; ekspirasi memanjang ± mengi.", c: ["Asma", "PPOK", "Bronkiolitis"], dz: ["asma", "ppok"], y: (t) => { const c = (t * 0.22) % 1; return c < 0.2 ? sm(c / 0.2) : 1 - Math.pow((c - 0.2) / 0.8, 0.55); } },
];
function pnDraw(host: HTMLElement, p: PN, label = true, animate = true) {
	host.empty();
	const W = 600, H = 150, base = 118, A = 52, win = p.win ?? 30, px = W / win;
	const sv = svg(host, W, H, "mp-bt-pn");
	for (let x = 0; x <= win; x += 5) S("line", { x1: x * px, x2: x * px, y1: 8, y2: H - 8, class: "mp-bt-pngrid" }, sv);
	S("line", { x1: 0, x2: W, y1: base, y2: base, class: "mp-bt-pnbase" }, sv);
	const path = S("path", { class: "mp-bt-pnline" }, sv);
	const dot = S("circle", { r: 6, class: "mp-bt-pndot" }, sv);
	if (label) txt(sv, 8, 22, `${p.t} · ${p.r}`, { class: "mp-bt-pnlab" });
	const lung = host.createDiv("mp-bt-pnlung"); lung.setText("🫁");
	const frame = (t: number) => {
		const t1 = t; let d = "";
		for (let i = 0; i <= 240; i++) { const tt = t1 - win + (i / 240) * win; const y = base - A * (tt < 0 ? 0 : p.y(tt)); d += (i ? " L " : "M ") + ((i / 240) * W).toFixed(1) + " " + y.toFixed(1); }
		path.setAttribute("d", d);
		const yy = base - A * p.y(t1); dot.setAttribute("cx", String(W - 2)); dot.setAttribute("cy", yy.toFixed(1));
		lung.style.transform = `scale(${(0.85 + 0.25 * p.y(t1)).toFixed(3)})`;
	};
	if (!animate || reduced()) frame(win + 4); else loop(host, (t) => frame(t + win));
}
const polanapas: Tool = (hub, el) => {
	const s = tv(hub, "polanapas", () => ({ k: "kussmaul", mode: "lihat", best: 0 }));
	chips(el, [["lihat", "▶ Lihat pola"], ["tebak", "🎯 Tebak pola"]], s.mode, (v) => { s.mode = v; keep(hub); draw(); }, "is-tabs");
	const host = el.createDiv();
	const draw = () => {
		host.empty();
		if (s.mode === "tebak") {
			quizBox(host, { make: () => { const p = pick(PN_LIST); const opts = shuffle([p, ...shuffle(PN_LIST.filter((x) => x.k !== p.k)).slice(0, 3)]); return { draw: (h) => pnDraw(h.createDiv("mp-bt-pnwrap"), p, false), opts: opts.map((x) => x.t), ans: opts.indexOf(p), why: `${p.t}: ${p.d}` }; }, streakKey: { get: () => s.best, set: (n) => { s.best = n; keep(hub); } } });
			return;
		}
		const wrap = host.createDiv("mp-bt-pnwrap"); const p = PN_LIST.find((x) => x.k === s.k) ?? PN_LIST[0];
		pnDraw(wrap, p);
		chips(host, PN_LIST.map((x) => [x.k, x.t] as [string, string]), s.k, (v) => { s.k = v; keep(hub); draw(); }, "is-wrap");
		const info = host.createDiv("mp-bt-card");
		info.createDiv({ cls: "mp-bt-cardt", text: p.t }); info.createDiv({ cls: "mp-bt-cards", text: p.r });
		rich(info.createDiv({ cls: "mp-bt-cardd" }), p.d);
		const u = info.createEl("ul", { cls: "mp-bt-vu" }); p.c.forEach((x) => u.createEl("li", { text: x }));
		if (p.dz.length) dzLinks(hub, info, p.dz, "Materi");
	};
	draw();
	srcLine(el, "Bates' Guide to Physical Examination; Plum & Posner's Diagnosis of Stupor and Coma.");
};

const PRESET: Record<string, [number, number, number, number, number]> = { normal: [3.6, 4.4, 95, 96, 0], asma: [2.1, 3.6, 62, 88, 2.6], ppok: [1.4, 2.9, 45, 80, 1.5], restriktif: [1.9, 2.1, 58, 55, 0] };
const spiro: Tool = (hub, el) => {
	const s = tv(hub, "spiro", () => ({ fev1: 2.1, fvc: 3.6, pf1: 62, pfv: 88, post: 2.6 }));
	const pr = el.createDiv("mp-bt-acts"); pr.createSpan({ cls: "mp-bt-fl", text: "Contoh:" });
	for (const [k, l] of [["normal", "Normal"], ["asma", "Asma"], ["ppok", "PPOK"], ["restriktif", "Restriktif"]] as const) btn(pr, l, () => { const v = PRESET[k]; s.fev1 = v[0]; s.fvc = v[1]; s.pf1 = v[2]; s.pfv = v[3]; s.post = v[4]; keep(hub); build(); }, "is-sm");
	const box = el.createDiv(); const out = el.createDiv();
	const build = () => {
		box.empty();
		const g = box.createDiv("mp-bt-numgrid");
		numIn(g, "FEV1", s.fev1, (v) => { s.fev1 = v; keep(hub); res(); }, "L"); numIn(g, "FVC", s.fvc, (v) => { s.fvc = v; keep(hub); res(); }, "L");
		numIn(g, "FEV1 % prediksi", s.pf1, (v) => { s.pf1 = v; keep(hub); res(); }, "%"); numIn(g, "FVC % prediksi", s.pfv, (v) => { s.pfv = v; keep(hub); res(); }, "%");
		numIn(g, "FEV1 pasca-bronkodilator (opsional)", s.post || undefined, (v) => { s.post = Number.isFinite(v) ? v : 0; keep(hub); res(); }, "L");
		res();
	};
	const res = () => {
		out.empty();
		const r = s.fev1 / s.fvc; if (!Number.isFinite(r) || s.fvc <= 0) { out.createDiv({ cls: "mp-bt-empty", text: "Isi FEV1 & FVC." }); return; }
		const obs = r < 0.7, rest = s.pfv < 80;
		const kind = obs && rest ? "Campuran (obstruktif + kemungkinan restriktif)" : obs ? "Obstruktif" : rest ? "Kemungkinan restriktif" : "Normal";
		const tone: Tone = kind === "Normal" ? "green" : obs ? "amber" : "violet";
		const gold = s.pf1 >= 80 ? "GOLD 1 (ringan)" : s.pf1 >= 50 ? "GOLD 2 (sedang)" : s.pf1 >= 30 ? "GOLD 3 (berat)" : "GOLD 4 (sangat berat)";
		const dv = s.post > 0 ? s.post - s.fev1 : NaN; const rev = Number.isFinite(dv) && dv >= 0.2 && dv / s.fev1 >= 0.12;
		const top = out.createDiv("mp-bt-resrow");
		ring(top, fmt(r, 2), Math.min(1, r), tone, "FEV1/FVC", "ambang 0,70 (GOLD)");
		const v = top.createDiv("mp-grow");
		verdict(v, tone, kind, [obs ? `Derajat obstruksi (bila pasca-bronkodilator): **${gold}**.` : "", rest ? "FVC < 80% dengan rasio normal → konfirmasi dengan **TLC** (plethysmografi) sebelum menyebut restriktif." : "", Number.isFinite(dv) ? (rev ? `Reversibel: FEV1 naik ${fmt(dv * 1000, 0)} mL (${fmt((dv / s.fev1) * 100, 0)}%) — **mendukung asma**.` : `Tidak reversibel bermakna (naik ${fmt(dv * 1000, 0)} mL, ${fmt((dv / s.fev1) * 100, 0)}%) — lebih sesuai PPOK bila obstruktif.`) : "Isi FEV1 pasca-bronkodilator untuk uji reversibilitas (≥ 12% dan ≥ 200 mL)."].filter(Boolean));
		// kurva flow-volume
		const W = 340, H = 230, ox = 30, oy = 150, sx = 46, sy = 12;
		const sv = svg(out.createDiv("mp-bt-fvwrap"), W, H, "mp-bt-fv");
		S("line", { x1: ox, x2: W - 6, y1: oy, y2: oy, class: "mp-bt-axis" }, sv); S("line", { x1: ox, x2: ox, y1: 8, y2: H - 8, class: "mp-bt-axis" }, sv);
		txt(sv, W - 8, oy - 6, "Volume (L)", { "text-anchor": "end", class: "mp-bt-axl" }); txt(sv, ox + 4, 16, "Aliran (L/s)", { class: "mp-bt-axl" });
		for (let i = 1; i <= 6; i++) txt(sv, ox + i * sx, oy + 14, String(i), { "text-anchor": "middle", class: "mp-bt-axl" });
		const loopPath = (fvc: number, pef: number, k: number) => {
			let d = ""; const vp = 0.12 * fvc;
			for (let i = 0; i <= 60; i++) { const vv = (i / 60) * fvc; const f = vv < vp ? pef * Math.sin((vv / vp) * Math.PI / 2) : pef * Math.pow(Math.max(0, 1 - (vv - vp) / (fvc - vp)), k); d += (i ? " L " : "M ") + (ox + vv * sx).toFixed(1) + " " + (oy - f * sy).toFixed(1); }
			for (let i = 60; i >= 0; i--) { const vv = (i / 60) * fvc; const f = -0.75 * pef * Math.sin((vv / fvc) * Math.PI) * 0.75; d += " L " + (ox + vv * sx).toFixed(1) + " " + (oy - f * sy).toFixed(1); }
			return d + " Z";
		};
		const fvcPred = s.pfv > 0 ? s.fvc / (s.pfv / 100) : s.fvc; const pefPred = Math.min(10, 2.1 * fvcPred);
		S("path", { d: loopPath(Math.min(6, fvcPred), pefPred, 1), class: "mp-bt-fvpred" }, sv);
		const k = obs ? 1 + (0.7 - r) * 7 : 1; const pef = pefPred * Math.max(0.25, Math.min(1.1, s.pf1 / 100)) * (obs ? 0.9 : 1);
		S("path", { d: loopPath(Math.min(6, s.fvc), pef, k), class: "mp-bt-fvpt is-" + tone }, sv);
		const lg = out.createDiv("mp-bt-legend"); lg.createSpan({ cls: "is-pred", text: "Prediksi" }); lg.createSpan({ cls: "is-pt", text: "Pasien" });
		dzLinks(hub, out, ["asma", "ppok-stabil", "ppok", "bronkiektasis"]);
	};
	build();
	srcLine(el, "GOLD 2025 Report; Stanojevic S et al. ERS/ATS technical standard on interpretive strategies for routine lung function tests, 2022.");
};

const curb: Tool = (hub, el) => {
	const s = tv(hub, "curb", () => ({ st: {} as Record<string, boolean>, nolab: false }));
	const ITEMS: TItem[] = [{ k: "c", t: "Confusion", sub: "kebingungan/disorientasi baru", pts: 1 }, { k: "u", t: "Ureum > 42 mg/dL", sub: "BUN > 19 mg/dL · urea > 7 mmol/L", pts: 1 }, { k: "r", t: "Respiratory rate ≥ 30 x/menit", pts: 1 }, { k: "b", t: "Blood pressure", sub: "sistolik < 90 atau diastolik ≤ 60 mmHg", pts: 1 }, { k: "a", t: "Usia ≥ 65 tahun", pts: 1 }];
	const top = el.createDiv(); const box = el.createDiv(); const out = el.createDiv();
	const build = () => { box.empty(); tiles(box, s.nolab ? ITEMS.filter((x) => x.k !== "u") : ITEMS, s.st, () => { keep(hub); res(); }); res(); };
	chips(top, [["lab", "CURB-65 (dengan ureum)"], ["nolab", "CRB-65 (tanpa lab)"]], s.nolab ? "nolab" : "lab", (v) => { s.nolab = v === "nolab"; keep(hub); build(); }, "is-tabs");
	const res = () => {
		out.empty();
		const items = s.nolab ? ITEMS.filter((x) => x.k !== "u") : ITEMS; const n = tileSum(items, s.st); const mx = items.length;
		const [tone, t, d]: [Tone, string, string] = s.nolab ? (n === 0 ? ["green", "Risiko rendah", "Umumnya dapat rawat jalan."] : n <= 2 ? ["amber", "Risiko meningkat", "Pertimbangkan rujuk/rawat inap."] : ["red", "Risiko tinggi", "Rujuk segera/rawat inap."]) : n <= 1 ? ["green", "Risiko rendah", "Rawat jalan bila kondisi sosial memungkinkan."] : n === 2 ? ["amber", "Risiko sedang", "Rawat inap singkat atau pengawasan ketat."] : ["red", n >= 4 ? "Pneumonia berat" : "Risiko tinggi", n >= 4 ? "Rawat inap; nilai kebutuhan ICU." : "Rawat inap."];
		const r = out.createDiv("mp-bt-resrow"); ring(r, `${n}/${mx}`, n / mx, tone, s.nolab ? "CRB-65" : "CURB-65"); verdict(r.createDiv("mp-grow"), tone, t, [d, "Pertimbangkan juga: SpO₂ < 92%, komorbid berat, tak mampu minum obat oral, kondisi sosial."]);
		dzLinks(hub, out, ["pneumonia", "aspirasi"]);
	};
	build();
	srcLine(el, "Lim WS et al. Thorax 2003; BTS Guidelines for CAP; PDPI Pneumonia Komunitas 2022.");
};

// ============================================================ KARDIOVASKULAR
const BP: [string, string, Tone][] = [["opt", "Optimal", "green"], ["nor", "Normal", "green"], ["nt", "Normal tinggi", "amber"], ["d1", "Hipertensi derajat 1", "amber"], ["d2", "Hipertensi derajat 2", "red"], ["d3", "Hipertensi derajat 3", "red"]];
function bpCat(sy: number, di: number): number { const a = sy < 120 ? 0 : sy < 130 ? 1 : sy < 140 ? 2 : sy < 160 ? 3 : sy < 180 ? 4 : 5; const b = di < 80 ? 0 : di < 85 ? 1 : di < 90 ? 2 : di < 100 ? 3 : di < 110 ? 4 : 5; return Math.max(a, b); }
const tensi: Tool = (hub, el) => {
	const s = tv(hub, "tensi", () => ({ sy: 152, di: 94, org: {} as Record<string, boolean> }));
	const stage = el.createDiv("mp-bt-bpstage"); const g = stage.createDiv("mp-bt-gauge"); const big = stage.createDiv("mp-bt-bpbig");
	const ctl = el.createDiv("mp-bt-ctl"); const out = el.createDiv();
	const sv = svg(g, 300, 170, "mp-bt-gsvg");
	const col = ["#16a34a", "#4ade80", "#facc15", "#fb923c", "#f97316", "#dc2626"];
	for (let i = 0; i < 6; i++) { const a0 = Math.PI + (i / 6) * Math.PI, a1 = Math.PI + ((i + 1) / 6) * Math.PI; const r = 120, cx = 150, cy = 150; S("path", { d: `M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`, stroke: col[i], "stroke-width": 22, fill: "none", class: "mp-bt-gseg", "data-i": i }, sv); }
	const lab = ["Opt", "Nor", "NT", "D1", "D2", "D3"]; lab.forEach((t, i) => { const a = Math.PI + ((i + 0.5) / 6) * Math.PI; txt(sv, 150 + 92 * Math.cos(a), 150 + 92 * Math.sin(a) + 4, t, { "text-anchor": "middle", class: "mp-bt-glab" }); });
	const needle = S("g", { class: "mp-bt-needle" }, sv); S("path", { d: "M 146 150 L 150 44 L 154 150 Z" }, needle); S("circle", { cx: 150, cy: 150, r: 10 }, needle);
	const upd = () => { keep(hub); res(); };
	slider(ctl, { label: "Sistolik", v: s.sy, min: 70, max: 240, unit: "mmHg", on: (v) => { s.sy = v; upd(); } });
	slider(ctl, { label: "Diastolik", v: s.di, min: 40, max: 140, unit: "mmHg", on: (v) => { s.di = v; upd(); } });
	const res = () => {
		const i = bpCat(s.sy, s.di); const isi = s.sy >= 140 && s.di < 90;
		needle.setAttribute("style", `transform: rotate(${-90 + ((i + 0.5) / 6) * 180}deg)`);
		sv.querySelectorAll(".mp-bt-gseg").forEach((p) => p.toggleClass("is-on", Number(p.getAttribute("data-i")) === i));
		big.empty(); big.createDiv({ cls: "mp-bt-bpv", text: `${s.sy}/${s.di}` }); big.createDiv({ cls: "mp-bt-bpl", text: "mmHg" });
		big.createDiv({ cls: "mp-bt-bpc is-" + BP[i][2], text: BP[i][1] + (isi ? " · sistolik terisolasi" : "") });
		out.empty();
		const crisis = s.sy >= 180 || s.di >= 120;
		const plan: Record<number, string[]> = { 0: ["Pertahankan gaya hidup sehat; ukur ulang tiap tahun."], 1: ["Gaya hidup sehat; ukur ulang tiap 1–3 tahun (sesuai risiko)."], 2: ["Modifikasi gaya hidup; pertimbangkan obat bila risiko KV sangat tinggi."], 3: ["Konfirmasi dengan pengukuran ulang/HBPM/ABPM.", "Gaya hidup 3–6 bulan bila risiko rendah; obat bila risiko tinggi/kerusakan organ.", "Pilihan awal: kombinasi 2 obat dosis rendah (ACEi/ARB + CCB/diuretik) — lihat Hipertensi & gagal jantung."], 4: ["Mulai obat segera + gaya hidup; kombinasi 2 obat (pil tunggal bila ada).", "Cari kerusakan organ target (EKG, kreatinin, urinalisis, funduskopi)."], 5: ["Mulai kombinasi obat segera; nilai kerusakan organ akut (krisis hipertensi)."] };
		verdict(out, BP[i][2], BP[i][1], plan[i], "🩺");
		if (crisis) {
			const w = sec(out, "Penapisan krisis hipertensi", "TD ≥ 180/120 mmHg");
			checks(w, [["nd", "Nyeri dada (SKA, diseksi aorta)"], ["sesak", "Sesak napas / edema paru"], ["neuro", "Defisit neurologis, kejang, penurunan kesadaran"], ["mata", "Gangguan penglihatan / papiledema / perdarahan retina"], ["aki", "Oliguria / kreatinin naik akut"], ["hamil", "Hamil > 20 minggu (preeklamsia/eklamsia)"]], s.org, () => { keep(hub); res(); });
			const any = Object.values(s.org).some(Boolean);
			verdict(out, any ? "red" : "amber", any ? "Hipertensi emergensi" : "Hipertensi urgensi", any ? ["Rawat di RS/ICU, obat antihipertensi **intravena**.", "Target umum: MAP turun ≤ 25% dalam jam pertama, lalu bertahap (kecuali diseksi aorta, stroke, preeklamsia — target khusus)."] : ["Tanpa kerusakan organ akut: obat **oral**, turunkan bertahap dalam 24–48 jam.", "Hindari penurunan drastis (risiko iskemia serebral/koroner); kontrol 1–3 hari."], "🚨");
		}
		note(out, "Ukur benar: duduk tenang 5 menit, lengan setinggi jantung, manset sesuai lingkar lengan, ulang 2–3 kali dengan jeda 1 menit, ambil rerata.");
		dzLinks(hub, out, ["hipertensi", "krisis-ht", "hipertensi-penyulit", "hipertensi-sekunder"]);
	};
	res();
	srcLine(el, "Konsensus Penatalaksanaan Hipertensi PERHI 2021; ESH Guidelines 2023.");
};

const ritme: Tool = (hub, el) => {
	const s = tv(hub, "ritme", () => ({ mode: "tebak", sel: "af", best: 0 }));
	chips(el, [["tebak", "🎯 Tebak ritme"], ["belajar", "📖 Pelajari"]], s.mode, (v) => { s.mode = v; keep(hub); draw(); }, "is-tabs");
	const host = el.createDiv();
	const strip = (h: HTMLElement, id: string) => {
		const narrow = !!h.closest(".mp-narrow"); const xs = ekgSamples(id, narrow ? 4 : 6, 100); const W = xs.length, H = 150, mid = 92;
		const sv = svg(h.createDiv("mp-bt-ekgwrap"), W, H, "mp-bt-ekg");
		const defs = S("defs", {}, sv);
		const pat = S("pattern", { id: "btEkgG", width: 20, height: 20, patternUnits: "userSpaceOnUse" }, defs);
		S("path", { d: "M 20 0 L 0 0 0 20", class: "mp-bt-ekgbig" }, pat);
		for (let i = 4; i < 20; i += 4) { S("line", { x1: i, x2: i, y1: 0, y2: 20, class: "mp-bt-ekgsm" }, pat); S("line", { x1: 0, x2: 20, y1: i, y2: i, class: "mp-bt-ekgsm" }, pat); }
		S("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#btEkgG)" }, sv);
		const d = xs.map((v, i) => `${i ? "L" : "M"} ${i} ${Math.max(4, Math.min(H - 4, mid - v * 40)).toFixed(1)}`).join(" ");
		S("path", { d, class: "mp-bt-ekgline", pathLength: 1000 }, sv);
		const hr = ekgRate(id); h.createDiv({ cls: "mp-bt-ekgmeta", text: `II · 25 mm/s · 10 mm/mV${hr ? ` · ± ${hr} x/menit` : ""}` });
	};
	const info = (h: HTMLElement, id: string) => {
		const r = RHYTHMS.find((x) => x.id === id); if (!r) return;
		const c = h.createDiv("mp-bt-card"); c.createDiv({ cls: "mp-bt-cardt", text: r.name }); c.createDiv({ cls: "mp-bt-cards", text: `${r.group} · frekuensi ${r.rate}` });
		const add = (t: string, xs: string[]) => { if (!xs.length) return; c.createDiv({ cls: "mp-bt-cardh", text: t }); const u = c.createEl("ul", { cls: "mp-bt-vu" }); xs.forEach((x) => u.createEl("li", { text: x })); };
		add("Kriteria", r.crit); add("Penyebab", r.cause.slice(0, 4)); add("Tata laksana", r.tx.slice(0, 3));
	};
	const draw = () => {
		host.empty();
		if (s.mode === "tebak") {
			quizBox(host, { make: () => { const r = pick(RHYTHMS); const opts = shuffle([r, ...shuffle(RHYTHMS.filter((x) => x.id !== r.id)).slice(0, 3)]); return { draw: (h) => strip(h, r.id), opts: opts.map((x) => x.name), ans: opts.indexOf(r), why: `${r.name}: ${r.crit.slice(0, 2).join("; ")}.` }; }, streakKey: { get: () => s.best, set: (n) => { s.best = n; keep(hub); } } });
			return;
		}
		chips(host, RHYTHMS.map((r) => [r.id, r.name] as [string, string]), s.sel, (v) => { s.sel = v; keep(hub); draw(); }, "is-wrap");
		strip(host, s.sel); info(host, s.sel);
	};
	draw();
	srcLine(el, "Database EKG MedPro (sampel sintetis); AHA/ACC aritmia; ACLS 2025.");
};

const heart: Tool = (hub, el) => {
	const s = tv(hub, "heart", () => ({ v: {} as Record<string, number> }));
	const IT: OItem[] = [
		{ k: "h", big: "H", t: "History (anamnesis)", opts: [["Sedikit mencurigakan", 0], ["Cukup mencurigakan", 1], ["Sangat mencurigakan", 2]] },
		{ k: "e", big: "E", t: "EKG", opts: [["Normal", 0], ["Gangguan repolarisasi non-spesifik", 1], ["Deviasi ST bermakna", 2]] },
		{ k: "a", big: "A", t: "Age (usia)", opts: [["< 45 tahun", 0], ["45–64 tahun", 1], ["≥ 65 tahun", 2]] },
		{ k: "r", big: "R", t: "Risk factors", opts: [["Tidak ada", 0], ["1–2 faktor risiko", 1], ["≥ 3 atau riwayat aterosklerosis", 2]] },
		{ k: "t", big: "T", t: "Troponin", opts: [["≤ batas normal", 0], ["1–3× batas normal", 1], ["> 3× batas normal", 2]] },
	];
	optRows(el, IT, s.v, () => { keep(hub); res(); }, "is-heart");
	const out = el.createDiv();
	const res = () => {
		out.empty(); const n = optSum(IT, s.v);
		const [tone, t, d]: [Tone, string, string[]] = n <= 3 ? ["green", "Risiko rendah (MACE 6 minggu ± 1–2%)", ["Pertimbangkan pulang dengan rencana kontrol & edukasi tanda bahaya.", "Pastikan troponin serial sesuai protokol bila awitan < 3–6 jam."]] : n <= 6 ? ["amber", "Risiko sedang (MACE ± 12–17%)", ["Observasi, troponin & EKG serial, rawat inap/konsul kardiologi."]] : ["red", "Risiko tinggi (MACE ± 50–65%)", ["Tata laksana SKA, strategi invasif dini — rujuk segera ke fasilitas PCI."]];
		const r = out.createDiv("mp-bt-resrow"); ring(r, String(n), n / 10, tone, "HEART score", "0–10"); verdict(r.createDiv("mp-grow"), tone, t, d);
		note(out, "Hanya untuk nyeri dada **tanpa** STEMI. Elevasi ST = jalur STEMI (reperfusi segera), tidak perlu skor.", "⚠️");
		dzLinks(hub, out, ["ska", "angina"]);
	};
	res();
	srcLine(el, "Backus BE et al. Int J Cardiol 2013; Six AJ et al. Neth Heart J 2008.");
};

export const T1: Record<string, Tool> = { mse, ppdgj, panss, matamerah, garputala, otoskopi, visus, polanapas, spiro, curb, tensi, ritme, heart };
void band; void zoneOf; void txt;
