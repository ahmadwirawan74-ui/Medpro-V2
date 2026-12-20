/** MedPro 8 — katalog 14 alat klinis: identitas, kelompok, sistem organ, dan kata kunci. Dipakai pusat alat, menu, palet, dan widget. */
import type { Page } from "../hub-view";
export type AlatG = "obat" | "icu" | "dx" | "rawat";
export interface Alat { id: Page; t: string; s: string; g: AlatG; sys: string[]; kw: string; /** simulasi pendidikan, bukan alat klinis */ edu?: boolean }
export const AG: [AlatG, string, string][] = [["obat", "Obat & cairan", "infus"], ["icu", "Gawat darurat & ICU", "sirene"], ["dx", "Diagnostik", "ekg"], ["rawat", "Perawatan & dokumentasi", "dokumen"]];
export const ALAT: Alat[] = [
	{ id: "mencer", t: "Pengenceran obat IV", s: "volume ambil, konsentrasi, laju pompa, kompatibilitas", g: "obat", sys: ["umum"], kw: "dilution rekonstitusi vial ampul spuit syringe pump infusion pump kompatibilitas y-site admixture pelarut high alert label" },
	{ id: "mbalans", t: "Monitoring cairan", s: "intake-output, balans kumulatif, urine mL/kg/jam", g: "obat", sys: ["ginjal", "jantung"], kw: "fluid balance balans cairan intake output urine diuresis drain ngt iwl akumulasi" },
	{ id: "melektrolit", t: "Elektrolit & osmolaritas", s: "natrium, kalium, kalsium, magnesium, fosfat, osmolalitas", g: "obat", sys: ["ginjal", "endokrin"], kw: "electrolyte hiponatremia hipernatremia hipokalemia hiperkalemia hipokalsemia magnesium fosfat adrogue free water deficit osmolar gap" },
	{ id: "mtransfusi", t: "Transfusi darah", s: "kebutuhan komponen, ABO/Rh, checklist, pemantauan", g: "obat", sys: ["darah"], kw: "transfusion prc ffp trombosit kriopresipitat golongan darah abo rhesus crossmatch kehilangan darah ebv" },
	{ id: "mventsim", t: "Simulator ventilator", s: "gelombang, loop, mekanika paru, kuis", g: "icu", sys: ["paru"], kw: "ventilator vcv pcv simv psv cpap peep driving pressure waveform loop asinkroni auto-peep ards", edu: true },
	{ id: "mhemo", t: "Hemodinamik & syok", s: "MAP, SI, curah jantung, SVR, hantaran O₂, laktat", g: "icu", sys: ["jantung"], kw: "hemodynamic shock index cardiac output svr do2 vo2 lactate clearance perfusi" },
	{ id: "mpedgawat", t: "Gawat darurat anak", s: "obat, alat, energi, tanda vital menurut usia & BB", g: "icu", sys: ["anak"], kw: "pediatric emergency pals ett lma defibrilasi epinefrin kartu resusitasi pews" },
	{ id: "mtimer", t: "Timer klinis", s: "banyak pasien, jatuh tempo, berulang", g: "icu", sys: ["umum"], kw: "clinical timer pengingat alarm observasi gds ulang evaluasi stopwatch" },
	{ id: "mkaliper", t: "Kaliper EKG", s: "kalibrasi, interval, QTc, sumbu, anotasi", g: "dx", sys: ["jantung"], kw: "ecg caliper qtc pr qrs rr gain kecepatan kertas anotasi impor foto ekg" },
	{ id: "mpfneuro", t: "Pemeriksaan neurologis", s: "motorik, sensorik, refleks, saraf kranial, narasi", g: "dx", sys: ["saraf"], kw: "neurological examination mrc dermatom miotom refleks babinski nervus kranialis romberg gait status neurologis" },
	{ id: "mauskultasi", t: "Laboratorium auskultasi", s: "stetoskop virtual, fonokardiogram, kuis", g: "dx", sys: ["jantung", "paru"], kw: "auscultation murmur bising jantung ronki wheezing s3 s4 fonokardiogram", edu: true },
	{ id: "mpolalab", t: "Pola laboratorium", s: "anemia, ginjal, hati, AGD, koagulasi, cairan tubuh", g: "dx", sys: ["darah", "ginjal", "hati"], kw: "laboratory pattern mentzer fena aki child-pugh meld fib-4 light saag dic heatmap" },
	{ id: "mluka", t: "Peta & pemantauan luka", s: "body map, ukuran, foto, grafik penyembuhan", g: "rawat", sys: ["kulit"], kw: "wound mapping healing tracker ulkus diabetikum pressure injury dressing luas luka" },
	{ id: "mlapor", t: "Laporan klinis", s: "DPJP, SBAR, I-PASS, visite, rujukan, pascaoperasi", g: "rawat", sys: ["umum"], kw: "handover laporan whatsapp konsulen sbar ipass soap resume operan presentasi kasus" },
];
export const alatById = (id: string) => ALAT.find((a) => a.id === id);
