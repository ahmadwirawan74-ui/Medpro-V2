/**
 * MedPro 8 — model paru satu kompartemen untuk simulator ventilator (fungsi murni, tanpa DOM).
 * Persamaan gerak sistem napas: P = volume ÷ komplians + resistensi × aliran + PEEP (+ tekanan otot napas).
 * Model ini penyederhanaan untuk pendidikan: satu komplians, satu resistensi, tanpa heterogenitas paru.
 */
export type Mode = "vcv" | "pcv" | "simv" | "psv" | "cpap";
export const MODE: [Mode, string, string][] = [["vcv", "VCV", "volume terkontrol, aliran tetap"], ["pcv", "PCV", "tekanan terkontrol"], ["simv", "SIMV + PS", "napas wajib ditambah bantuan tekanan"], ["psv", "PSV", "bantuan tekanan, pasien memicu"], ["cpap", "CPAP", "tekanan tetap, napas spontan"]];
export interface Set { mode: Mode; vt: number; pinsp: number; rr: number; peep: number; ti: number; fio2: number; ps: number; /** laju napas spontan pasien */ rrSpon: number; /** kekuatan otot napas (cmH₂O) */ pmus: number; rise: number }
export interface Paru { c: number; r: number; /** tahanan ekspirasi tambahan (mis. PPOK) */ re: number }
export const BAKU: Set = { mode: "vcv", vt: 450, pinsp: 15, rr: 14, peep: 5, ti: 1, fio2: 40, ps: 10, rrSpon: 0, pmus: 0, rise: .15 };
export const SKENARIO: { id: string; t: string; paru: Paru; set: Partial<Set>; n: string }[] = [
	{ id: "normal", t: "Paru normal", paru: { c: 60, r: 8, re: 0 }, set: { vt: 450, rr: 14, peep: 5, ti: 1 }, n: "Komplians 60 mL/cmH₂O, resistensi 8 cmH₂O/L/detik." },
	{ id: "ards", t: "ARDS sedang", paru: { c: 25, r: 10, re: 0 }, set: { vt: 350, rr: 24, peep: 12, ti: .9 }, n: "Paru kaku: komplians rendah, tekanan plateau naik pada volume tidal yang sama." },
	{ id: "ppok", t: "PPOK eksaserbasi", paru: { c: 70, r: 18, re: 14 }, set: { vt: 450, rr: 12, peep: 5, ti: .9 }, n: "Resistensi tinggi dan ekspirasi lambat: waspadai PEEP intrinsik." },
	{ id: "asma", t: "Asma berat", paru: { c: 55, r: 26, re: 22 }, set: { vt: 420, rr: 10, peep: 5, ti: .9 }, n: "Obstruksi berat; perpanjang waktu ekspirasi." },
	{ id: "obes", t: "Dinding dada kaku", paru: { c: 32, r: 9, re: 0 }, set: { vt: 420, rr: 16, peep: 10, ti: 1 }, n: "Komplians sistem napas rendah karena dinding dada, bukan paru." },
];
export interface Titik { t: number; p: number; f: number; v: number; insp: boolean }
export interface Hasil { P: Titik[]; len: number; ppeak: number; pplat: number; pmean: number; driving: number; peepTot: number; autoPeep: number; vtKeluar: number; mv: number; te: number; cDyn: number; pesan: string[] }
const E = 1e-9;
/** Satu siklus napas lengkap, langkah dt detik. vAwal = volume sisa di atas FRC pada awal inspirasi. */
export function siklus(s: Set, L: Paru, vAwal = 0, dt = .005): { P: Titik[]; vAkhir: number } {
	const len = 60 / Math.max(1, s.rr), ti = Math.min(Math.max(.2, s.ti), len - .2), P: Titik[] = []; let v = vAwal, t = 0;
	const rIn = Math.max(.5, L.r), rEx = Math.max(.5, L.r + L.re), c = Math.max(1, L.c);
	const spon = s.mode === "psv" || s.mode === "cpap"; const dukung = s.mode === "cpap" ? 0 : s.mode === "psv" || s.mode === "simv" ? s.ps : 0;
	while (t < len - E) {
		const insp = t < ti; let f = 0, p = s.peep;
		if (insp) {
			if (s.mode === "vcv") { f = s.vt / 1000 / ti; v += f * dt; p = s.peep + v / c * 1000 + rIn * f; }
			else { const target = spon || s.mode === "simv" ? dukung : s.pinsp, nai = Math.min(1, t / Math.max(.05, s.rise)), pDrive = target * nai + (spon ? s.pmus * Math.sin(Math.PI * Math.min(1, t / ti)) : 0); f = Math.max(0, (pDrive - (v / c) * 1000) / rIn); v += f * dt; p = s.peep + pDrive; }
		} else { f = -((v / c) * 1000) / rEx; v = Math.max(0, v + f * dt); p = s.peep + (v / c) * 1000 * 0; }
		P.push({ t, p, f: f * 60, v: v * 1000, insp }); t += dt;
	}
	return { P, vAkhir: v };
}
/** Jalankan beberapa siklus sampai volume akhir stabil, lalu kembalikan siklus terakhir beserta turunannya. */
export function jalankan(s: Set, L: Paru, n = 8): Hasil {
	let v = 0, out: { P: Titik[]; vAkhir: number } = { P: [], vAkhir: 0 }; for (let i = 0; i < n; i++) { out = siklus(s, L, v); v = out.vAkhir; }
	const P = out.P, c = Math.max(1, L.c), rIn = Math.max(.5, L.r), len = P.length ? P[P.length - 1].t + .005 : 60 / s.rr, ti = P.filter((x) => x.insp).length * .005;
	const autoPeep = (out.vAkhir / c) * 1000, peepTot = s.peep + autoPeep, vtMax = Math.max(...P.map((x) => x.v), 0), vtKeluar = vtMax - out.vAkhir * 1000;
	const pplat = s.peep + (vtMax / c) + autoPeep, ppeak = s.mode === "vcv" ? pplat + rIn * (s.vt / 1000 / Math.max(.2, ti)) : Math.max(...P.map((x) => x.p), 0) + autoPeep, pmean = P.reduce((a, x) => a + x.p, 0) / Math.max(1, P.length) + autoPeep;
	const pesan: string[] = []; if (autoPeep > 1.5) pesan.push(`PEEP intrinsik ${autoPeep.toFixed(1)} cmH₂O: waktu ekspirasi tidak cukup. Perpanjang ekspirasi (turunkan laju napas atau waktu inspirasi) atau turunkan volume tidal.`); if (pplat > 30) pesan.push(`Tekanan plateau ${pplat.toFixed(0)} cmH₂O di atas 30. Pada paru kaku, turunkan volume tidal.`); if (pplat - peepTot > 15) pesan.push(`Driving pressure ${(pplat - peepTot).toFixed(0)} cmH₂O di atas 15.`); if (s.mode === "vcv" && ppeak - pplat > 15) pesan.push(`Selisih tekanan puncak dan plateau ${(ppeak - pplat).toFixed(0)} cmH₂O: resistensi jalan napas tinggi (bronkospasme, sekret, atau tabung tersumbat).`);
	return { P, len, ppeak, pplat, pmean, driving: pplat - peepTot, peepTot, autoPeep, vtKeluar, mv: (vtKeluar / 1000) * s.rr, te: len - ti, cDyn: vtKeluar / Math.max(1, ppeak - peepTot), pesan };
}
/** Titik untuk loop tekanan-volume dan aliran-volume. */
export const loopPV = (P: Titik[]) => P.map((x) => [x.p, x.v] as [number, number]), loopFV = (P: Titik[]) => P.map((x) => [x.v, x.f] as [number, number]);
export interface Soal { t: string; o: [string, boolean][]; j: string }
/** Kuis: skenario disiapkan, pengguna menebak akibat perubahan setelan. */
export const SOAL: Soal[] = [
	{ t: "Pada VCV dengan volume tidal tetap, tekanan puncak naik tetapi tekanan plateau tidak berubah. Apa yang paling mungkin terjadi?", o: [["Resistensi jalan napas meningkat", true], ["Komplians paru menurun", false], ["PEEP intrinsik bertambah", false], ["Volume tidal bertambah", false]], j: "Selisih puncak dan plateau mencerminkan resistensi. Bila plateau tetap, kompliansnya tidak berubah." },
	{ t: "Tekanan plateau naik sementara tekanan puncak dan plateau naik bersamaan dengan selisih tetap. Apa artinya?", o: [["Komplians menurun (paru atau dinding dada lebih kaku)", true], ["Resistensi meningkat", false], ["Kebocoran sirkuit", false], ["Volume tidal berkurang", false]], j: "Kenaikan keduanya dengan selisih tetap menandakan masalah komplians, bukan resistensi." },
	{ t: "Pasien PPOK dengan laju napas 20 dan waktu inspirasi 1,2 detik menunjukkan aliran ekspirasi belum nol saat napas berikutnya mulai. Langkah pertama yang paling tepat?", o: [["Perpanjang waktu ekspirasi (turunkan laju napas atau waktu inspirasi)", true], ["Naikkan PEEP sampai 15", false], ["Naikkan volume tidal", false], ["Naikkan FiO₂", false]], j: "Aliran ekspirasi yang belum nol adalah tanda PEEP intrinsik: beri waktu ekspirasi lebih panjang." },
	{ t: "Pada PCV, menaikkan tekanan inspirasi 5 cmH₂O pada paru yang kaku akan…", o: [["menambah volume tidal kira-kira sebesar komplians × 5", true], ["tidak mengubah volume tidal", false], ["menurunkan tekanan plateau", false], ["selalu menyebabkan PEEP intrinsik", false]], j: "Pada PCV volume tidal mengikuti komplians: ΔV ≈ komplians × Δtekanan, bila waktu inspirasi cukup." },
];
