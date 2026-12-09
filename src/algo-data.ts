/**
 * MedPro 4.0 — Algoritme kegawatan bergambar (gaya sama dengan resusitasi): bradikardia & takikardia dewasa
 * (AHA 2025 ALS), anafilaksis (WAO 2020 / Resuscitation Council UK 2021), status epileptikus (AES 2016 / ESETT),
 * krisis hiperglikemia KAD (ADA/EASD/JBDS 2024 consensus), syok pada anak (AHA/AAP PALS 2025).
 * Diagram digambar ulang MedPro; mode langkah demi langkah dibentuk otomatis dari diagram.
 */
import type { DEdge, Diagram, DNode, RNode } from "./resus-data";

// tata letak sederhana: kolom utama x 230–770, cabang kanan x 800–980 / kiri x 20–200
const M = (id: string, y: number, h: number, k: DNode["k"], t: string, s?: string): DNode => ({ id, x: 230, y, w: 540, h, k, t, s });
const Rt = (id: string, y: number, h: number, k: DNode["k"], t: string, s?: string): DNode => ({ id, x: 800, y, w: 180, h, k, t, s });
const Lt = (id: string, y: number, h: number, k: DNode["k"], t: string, s?: string): DNode => ({ id, x: 20, y, w: 190, h, k, t, s });

export const DG_BRADY: Diagram = {
	id: "brady", title: "Bradikardia dewasa dengan nadi", sub: "AHA 2025 Adult ALS", W: 1000, H: 900, src: "Digambar ulang MedPro dari algoritma bradikardia dewasa AHA 2025.",
	nodes: [
		M("b0", 20, 64, "start", "Bradikardia (HR umumnya < 50 x/menit) yang menimbulkan gejala"),
		M("b1", 110, 92, "box", "Nilai & tangani penyebab", "Jaga jalan napas, O₂ bila hipoksemia · monitor EKG, TD, SpO₂ · akses IV · EKG 12 sadapan bila tidak menunda"),
		M("b2", 228, 100, "ask", "Bradiaritmia menyebabkan tanda tidak stabil?", "Hipotensi · perubahan kesadaran · tanda syok · nyeri dada iskemik · gagal jantung akut"),
		Rt("b3", 236, 84, "ok", "Pantau & observasi", "Konsultasi ahli"),
		M("b4", 360, 84, "red", "Atropin 1 mg IV", "Ulangi tiap 3–5 menit, maksimal 3 mg"),
		M("b5", 470, 70, "ask", "Atropin tidak efektif?"),
		M("b6", 568, 110, "red", "Pacu jantung transkutan dan/atau infus", "Dopamin 5–20 mcg/kg/menit atau epinefrin 2–10 mcg/menit (titrasi sesuai respons)"),
		M("b7", 706, 96, "blue", "Pertimbangkan", "Konsultasi ahli · pacu transvena · cari penyebab: obat (β-blocker, CCB, digoksin), hiperkalemia, IMA inferior, hipotiroid"),
	],
	edges: [
		{ a: "b0", b: "b1" }, { a: "b1", b: "b2" },
		{ a: "b2", b: "b3", from: "r", to: "l", l: "Tidak" }, { a: "b2", b: "b4", l: "Ya" },
		{ a: "b4", b: "b5" }, { a: "b5", b: "b6", l: "Ya" }, { a: "b6", b: "b7" },
	],
	texts: [{ x: 20, y: 830, w: 960, h: 60, title: "Catatan", k: "note", lines: ["Atropin dapat tidak efektif pada blok AV derajat tinggi / transplantasi jantung — langsung pacu/infus. Hiperkalemia: kalsium glukonat 10% 30 mL IV."] }],
};

export const DG_TACHY: Diagram = {
	id: "tachy", title: "Takikardia dewasa dengan nadi", sub: "AHA 2025 Adult ALS", W: 1000, H: 960, src: "Digambar ulang MedPro dari algoritma takikardia dewasa AHA 2025.",
	nodes: [
		M("t0", 20, 64, "start", "Takikardia (HR umumnya ≥ 150 x/menit) dengan nadi"),
		M("t1", 110, 92, "box", "Nilai & tangani penyebab", "Jalan napas, O₂ bila hipoksemia · monitor · akses IV · EKG 12 sadapan bila tersedia"),
		M("t2", 228, 100, "ask", "Takiaritmia menyebabkan tanda tidak stabil?", "Hipotensi · perubahan kesadaran · syok · nyeri dada iskemik · gagal jantung akut"),
		Rt("t3", 210, 150, "shock", "⚡ Kardioversi tersinkron", "Sedasi bila sadar. Sempit teratur 50–100 J · sempit tak teratur 120–200 J · lebar teratur 100 J · lebar tak teratur: defibrilasi"),
		M("t4", 360, 70, "ask", "QRS lebar (≥ 0,12 detik)?"),
		Lt("t5", 460, 230, "red", "QRS lebar", "Adenosin hanya bila teratur & monomorfik · antiaritmia: amiodaron 150 mg dalam 10 menit (ulang bila perlu) atau prokainamid · konsultasi ahli"),
		M("t6", 460, 120, "blue", "QRS sempit", "Manuver vagal (Valsalva modifikasi) → adenosin 6 mg IV cepat + bilas 20 mL, bila perlu 12 mg"),
		M("t7", 610, 70, "ask", "Belum terkonversi / AF-flutter?"),
		M("t8", 710, 110, "blue", "Kendali laju", "β-blocker (metoprolol 2,5–5 mg IV) atau CCB nondihidropiridin (diltiazem 0,25 mg/kg IV) · konsultasi ahli · antikoagulasi sesuai CHA₂DS₂-VASc"),
		Rt("t9", 600, 90, "ok", "Konversi", "Pantau, cari pemicu (tiroid, elektrolit, obat)"),
	],
	edges: [
		{ a: "t0", b: "t1" }, { a: "t1", b: "t2" },
		{ a: "t2", b: "t3", from: "r", to: "l", l: "Ya" }, { a: "t2", b: "t4", l: "Tidak" },
		{ a: "t4", b: "t5", from: "l", to: "t", l: "Ya" }, { a: "t4", b: "t6", l: "Tidak" },
		{ a: "t6", b: "t7" }, { a: "t7", b: "t8", l: "Ya" }, { a: "t7", b: "t9", from: "r", to: "l", l: "Tidak" },
	],
	texts: [{ x: 20, y: 850, w: 960, h: 90, title: "Catatan", k: "note", lines: ["Adenosin: hati-hati pada asma berat; dosis lebih kecil (3 mg) bila lewat vena sentral, transplantasi jantung, atau bersama dipiridamol/karbamazepin.", "Jangan beri adenosin/CCB/β-blocker pada takikardia QRS lebar tak teratur (curiga AF + WPW)."] }],
};

export const DG_ANAF: Diagram = {
	id: "anaf", title: "Anafilaksis", sub: "WAO 2020 · Resuscitation Council UK 2021", W: 1000, H: 940, src: "Digambar ulang MedPro dari pedoman anafilaksis WAO 2020 & RCUK 2021.",
	nodes: [
		M("f0", 20, 100, "start", "Curiga anafilaksis", "Onset akut kulit/mukosa + gangguan napas, sirkulasi, atau GI berat — ATAU hipotensi/bronkospasme/obstruksi jalan napas setelah paparan alergen"),
		M("f1", 140, 92, "box", "Hentikan pemicu · panggil bantuan", "Berbaring, tungkai diangkat (sesak: setengah duduk; hamil: miring kiri) · jangan tiba-tiba berdiri/duduk"),
		M("f2", 254, 130, "red", "ADRENALIN IM paha anterolateral (1 mg/mL)", "0,01 mg/kg (maks 0,5 mg) · dewasa & > 12 th 0,5 mg · 6–12 th 0,3 mg · < 6 th 0,15 mg · ulangi tiap 5 menit bila belum membaik"),
		M("f3", 406, 100, "blue", "Dukungan ABC", "O₂ aliran tinggi · akses IV · syok: kristaloid 500–1.000 mL (anak 10 mL/kg) · monitor TD, SpO₂, EKG"),
		M("f4", 528, 80, "ask", "Belum membaik setelah 2 dosis adrenalin IM?"),
		Rt("f5", 520, 190, "red", "Anafilaksis refrakter", "Infus adrenalin IV (mulai 0,05–0,1 mcg/kg/menit, titrasi) oleh tenaga terlatih · cairan · glukagon bila pakai β-blocker · konsultasi ICU"),
		M("f6", 630, 110, "ok", "Setelah membaik", "Observasi ≥ 6–12 jam (reaksi bifasik) · antihistamin/kortikosteroid hanya tambahan · resep adrenalin auto-injector & rencana tindakan · rujuk alergi"),
	],
	edges: [{ a: "f0", b: "f1" }, { a: "f1", b: "f2" }, { a: "f2", b: "f3" }, { a: "f3", b: "f4" }, { a: "f4", b: "f5", from: "r", to: "l", l: "Ya" }, { a: "f4", b: "f6", l: "Tidak" }, { a: "f5", b: "f6", from: "b", to: "r", via: [[890, 685]] }],
	texts: [{ x: 20, y: 770, w: 960, h: 150, title: "Ingat", k: "warn", lines: ["Adrenalin IM adalah terapi lini pertama — jangan ditunda menunggu antihistamin/kortikosteroid.", "Bronkospasme menetap: salbutamol nebul. Stridor: adrenalin nebul 5 mL (1 mg/mL) sambil menyiapkan jalan napas definitif.", "Henti jantung: algoritma RJP; adrenalin IV 1 mg tiap 3–5 menit."] }],
};

export const DG_SE: Diagram = {
	id: "se", title: "Status epileptikus konvulsif", sub: "AES 2016 · ESETT 2019 (dewasa & anak)", W: 1000, H: 1000, src: "Digambar ulang MedPro dari pedoman American Epilepsy Society 2016 & uji ESETT.",
	nodes: [
		M("e0", 20, 64, "start", "Kejang ≥ 5 menit atau berulang tanpa pulih kesadaran"),
		M("e1", 110, 100, "box", "Fase stabilisasi (0–5 menit)", "Jalan napas, O₂, posisi miring · monitor · cek GDS (hipoglikemia: dekstrosa; dewasa + tiamin 100 mg) · akses IV · catat waktu"),
		M("e2", 236, 150, "red", "Fase 1 (5–20 menit): benzodiazepin", "Lorazepam IV 0,1 mg/kg (maks 4 mg) ATAU diazepam IV 0,15–0,2 mg/kg (maks 10 mg) ATAU midazolam IM 10 mg (> 40 kg) / 5 mg (13–40 kg). Tanpa IV: diazepam rektal 0,5 mg/kg atau midazolam bukal/intranasal. Boleh diulang 1×"),
		M("e3", 410, 70, "ask", "Masih kejang?"),
		Rt("e3b", 410, 70, "ok", "Berhenti", "Cari penyebab, observasi"),
		M("e4", 506, 150, "red", "Fase 2 (20–40 menit): antiepilepsi IV", "Levetirasetam 60 mg/kg (maks 4.500 mg) ATAU fenitoin 20 mg/kg (≤ 50 mg/menit, maks 1.500 mg) ATAU valproat 40 mg/kg (maks 3.000 mg). Fenobarbital 15–20 mg/kg bila lainnya tidak ada"),
		M("e5", 680, 70, "ask", "Masih kejang?"),
		M("e6", 776, 110, "red", "Fase 3 (> 40 menit): refrakter", "Intubasi & ventilasi · anestesi infus (midazolam, propofol, tiopental) · rawat ICU · EEG kontinu"),
	],
	edges: [{ a: "e0", b: "e1" }, { a: "e1", b: "e2" }, { a: "e2", b: "e3" }, { a: "e3", b: "e3b", from: "r", to: "l", l: "Tidak" }, { a: "e3", b: "e4", l: "Ya" }, { a: "e4", b: "e5" }, { a: "e5", b: "e3b", from: "r", to: "b", via: [[890, 715]], l: "Tidak", lx: 860, ly: 640 }, { a: "e5", b: "e6", l: "Ya" }],
	texts: [{ x: 20, y: 905, w: 960, h: 80, title: "Cari penyebab", k: "warn", lines: ["Hipoglikemia · hiponatremia/hipokalsemia · infeksi SSP · stroke/trauma · eklampsia (MgSO₄ 4 g IV) · putus obat/alkohol · keracunan (isoniazid → piridoksin)"] }],
};

export const DG_KAD: Diagram = {
	id: "kad", title: "Ketoasidosis diabetik (KAD) dewasa", sub: "Konsensus ADA/EASD/JBDS 2024", W: 1000, H: 1060, src: "Digambar ulang MedPro dari konsensus krisis hiperglikemia ADA/EASD/JBDS/AACE/DTS 2024.",
	nodes: [
		M("k0", 20, 110, "start", "Diagnosis KAD", "Glukosa ≥ 200 mg/dL (atau riwayat DM) + keton (β-hidroksibutirat ≥ 3 mmol/L atau keton urin ≥ 2+) + asidosis (pH < 7,3 dan/atau HCO₃ < 18 mEq/L)"),
		M("k1", 156, 100, "blue", "Cairan", "Kristaloid isotonik 1–1,5 L dalam jam pertama, lalu 250–500 mL/jam sesuai hidrasi; hati-hati gagal jantung/ginjal"),
		M("k2", 282, 70, "ask", "Kalium serum?"),
		Lt("k3", 380, 150, "red", "K < 3,5", "TUNDA insulin. KCl 10–20 mmol/jam IV hingga K ≥ 3,5"),
		M("k4", 380, 90, "box", "K 3,5–5,0", "Tambahkan KCl 20–30 mmol per liter cairan; target K 4–5"),
		Rt("k5", 380, 150, "ok", "K > 5,0", "Belum perlu K; cek ulang tiap 2 jam"),
		M("k6", 500, 100, "red", "Insulin regular IV", "0,1 U/kg/jam (atau bolus 0,1 U/kg lalu 0,1 U/kg/jam); target glukosa turun 50–75 mg/dL/jam"),
		M("k7", 626, 100, "box", "Glukosa < 250 mg/dL", "Tambahkan dekstrosa 5–10%; turunkan insulin 0,05 U/kg/jam; target glukosa 150–200 hingga KAD teratasi"),
		M("k8", 752, 80, "note", "Bikarbonat hanya bila pH < 7,0", "Pantau glukosa tiap jam; elektrolit, pH vena tiap 2–4 jam"),
		M("k9", 858, 120, "ok", "KAD teratasi", "pH ≥ 7,3, HCO₃ ≥ 18 mEq/L, β-hidroksibutirat < 0,6 mmol/L → insulin SC basal-bolus, tumpang tindih 1–2 jam dengan infus; edukasi & cari pemicu"),
	],
	edges: [{ a: "k0", b: "k1" }, { a: "k1", b: "k2" }, { a: "k2", b: "k3", from: "l", to: "t", l: "< 3,5" }, { a: "k2", b: "k4", l: "3,5–5,0" }, { a: "k2", b: "k5", from: "r", to: "t", l: "> 5,0" }, { a: "k4", b: "k6" }, { a: "k3", b: "k6", from: "b", to: "l", via: [[115, 550]] }, { a: "k5", b: "k6", from: "b", to: "r", via: [[890, 550]] }, { a: "k6", b: "k7" }, { a: "k7", b: "k8" }, { a: "k8", b: "k9" }],
	texts: [{ x: 20, y: 995, w: 960, h: 55, title: "Anak", k: "warn", lines: ["KAD anak memakai protokol ISPAD 2022 (cairan lebih hati-hati, insulin 0,05–0,1 U/kg/jam tanpa bolus, waspada edema serebri)."] }],
};

export const DG_SYOK: Diagram = {
	id: "syok", title: "Syok pada anak", sub: "AHA/AAP PALS 2025 · Surviving Sepsis Campaign Pediatric 2020", W: 1000, H: 980, src: "Digambar ulang MedPro dari PALS 2025 & SSC Pediatric 2020.",
	nodes: [
		M("s0", 20, 110, "start", "Kenali syok", "Takikardia · CRT > 2 detik · akral dingin/nadi perifer lemah atau 'warm shock' · perubahan kesadaran · urin ↓ · hipotensi = dekompensasi"),
		M("s1", 156, 92, "box", "O₂ · monitor · akses IV/IO", "IO bila IV gagal ± 90 detik · cek GDS, laktat, kultur darah (jangan menunda antibiotik)"),
		M("s2", 274, 110, "red", "Bolus kristaloid 10–20 mL/kg (5–20 menit)", "Nilai ulang setelah TIAP bolus: perfusi, HR, TD, kesadaran · hentikan bila ronki, hepatomegali, irama gallop"),
		Rt("s2b", 270, 120, "warn", "Hati-hati", "Gizi buruk, anemia berat, gagal jantung: bolus 10 mL/kg lebih pelan · DBD: protokol cairan dengue"),
		M("s3", 410, 80, "ask", "Masih syok setelah 40–60 mL/kg?"),
		Rt("s3b", 400, 100, "ok", "Membaik", "Cairan rumatan, pantau ketat, tangani penyebab"),
		M("s4", 516, 130, "red", "Syok refrakter cairan → vasoaktif", "Epinefrin 0,05–0,3 mcg/kg/menit ATAU norepinefrin 0,05–0,3 mcg/kg/menit (boleh vena perifer/IO sementara) · antibiotik ≤ 1 jam pada sepsis"),
		M("s5", 672, 92, "blue", "Refrakter katekolamin", "Pertimbangkan hidrokortison 2 mg/kg (maks 100 mg) · intubasi bila perlu · rujuk PICU"),
		M("s6", 790, 110, "note", "Cari & tangani jenis syok", "Hipovolemik (diare, perdarahan) · distributif (sepsis, anafilaksis) · kardiogenik (batasi cairan, inotropik) · obstruktif (tension pneumotoraks, tamponade)"),
	],
	edges: [{ a: "s0", b: "s1" }, { a: "s1", b: "s2" }, { a: "s2", b: "s2b", from: "r", to: "l" }, { a: "s2", b: "s3" }, { a: "s3", b: "s3b", from: "r", to: "l", l: "Tidak" }, { a: "s3", b: "s4", l: "Ya" }, { a: "s4", b: "s5" }, { a: "s5", b: "s6" }],
	texts: [{ x: 20, y: 920, w: 960, h: 50, title: "Target", k: "ok", lines: ["CRT ≤ 2 detik, nadi kuat, kesadaran membaik, urin ≥ 1 mL/kg/jam, laktat turun, TD sesuai usia."] }],
};

export const ALGOS: Diagram[] = [DG_BRADY, DG_TACHY, DG_ANAF, DG_SE, DG_KAD, DG_SYOK];

/** Bentuk mode langkah demi langkah otomatis dari diagram. */
export function runFromDiagram(dg: Diagram): { run: Record<string, RNode>; first: string } {
	const out: Record<string, RNode> = {};
	const outE = (id: string): DEdge[] => dg.edges.filter((e) => e.a === id);
	for (const n of dg.nodes) {
		const es = outE(n.id);
		const d = (n.s ?? "").split(/ · |\. (?=[A-Z])/).map((x) => x.trim()).filter(Boolean);
		const node: RNode = { id: n.id, t: n.t, d };
		if (es.length > 1 || (es.length === 1 && n.k === "ask")) node.ask = es.map((e, i) => [e.l ?? "Lanjut", e.b, (/tidak|stabil|berhenti|membaik|> 5/i.test(e.l ?? "") ? "ok" : /ya|< 3/i.test(e.l ?? "") ? "bad" : i ? "mid" : "mid") as "ok" | "bad" | "mid"]);
		else if (es.length === 1) node.next = es[0].b;
		else node.end = true;
		out[n.id] = node;
	}
	return { run: out, first: dg.nodes[0].id };
}
