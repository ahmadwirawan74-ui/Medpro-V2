/**
 * MedPro 8 — rumus klinis (fungsi murni). Satu tempat untuk setiap rumus; halaman, kalkulator, dan laporan memanggil dari sini.
 * Rumus yang sudah ada di med-engine.ts / f-g1.ts tidak disalin, hanya dipakai. Satuan tertulis di nama/komentar parameter.
 * Metadata (populasi, batas, rujukan, status) ada di ct/meta.ts. Uji: scripts/test-klinis.mjs.
 */
import { bsa, ckdEpi } from "../med-engine";

const ln = Math.log, cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export type Sex = "L" | "P";

// ================================================================ cairan tubuh & elektrolit
/** Air tubuh total (L) memakai fraksi BB: anak & pria 0,6; wanita & pria lansia 0,5; wanita lansia 0,45 (Adrogué–Madias). */
export const fraksiAir = (sex: Sex, usia: number) => (usia < 18 ? .6 : usia >= 65 ? (sex === "L" ? .5 : .45) : sex === "L" ? .6 : .5);
export const airTubuh = (bb: number, sex: Sex, usia: number) => bb * fraksiAir(sex, usia);
/** Watson 1980, dewasa (L). */
export const airWatson = (bb: number, tb: number, sex: Sex, usia: number) => (sex === "L" ? 2.447 - .09516 * usia + .1074 * tb + .3362 * bb : -2.097 + .1069 * tb + .2466 * bb);
export const naKoreksi = (na: number, glu: number, f = 1.6) => na + f * ((glu - 100) / 100);
/** Osmolalitas hitung (mOsm/kg); glukosa & BUN mg/dL, etanol mg/dL (÷ 4,6). */
export const osmHitung = (na: number, glu: number, bun: number, etanol = 0) => 2 * na + glu / 18 + bun / 2.8 + etanol / 4.6;
export const osmEfektif = (na: number, glu: number) => 2 * na + glu / 18;
export const celahOsm = (ukur: number, hitung: number) => ukur - hitung;
/** Defisit air bebas (L) menuju Na target. */
export const defisitAir = (tbw: number, na: number, target = 140) => tbw * (na / target - 1);
/** Defisit natrium (mmol) menuju Na target. */
export const defisitNa = (tbw: number, na: number, target: number) => tbw * (target - na);
/** Adrogué–Madias: perubahan Na serum (mmol/L) per 1 L cairan infus. */
export const deltaNaPerLiter = (naInf: number, kInf: number, na: number, tbw: number) => (naInf + kInf - na) / (tbw + 1);
/** Volume (mL) cairan untuk menaikkan/menurunkan Na sebesar d menurut Adrogué–Madias (pendekatan linear). */
export const volumeUntukDelta = (d: number, naInf: number, kInf: number, na: number, tbw: number) => { const p = deltaNaPerLiter(naInf, kInf, na, tbw); return p === 0 ? NaN : (d / p) * 1000; };
/** Neraca kation–air (Edelman disederhanakan): Na serum setelah masukan & keluaran diketahui. Volume L, kation mmol. */
export const naNeraca = (na: number, tbw: number, masukL: number, kationMasuk: number, keluarL: number, kationKeluar: number) => (na * tbw + kationMasuk - kationKeluar) / (tbw + masukL - keluarL);
export const caKoreksi = (ca: number, alb: number) => ca + .8 * (4 - alb);
export const celahAnion = (na: number, cl2: number, hco3: number) => na - (cl2 + hco3);
export const celahAnionAlb = (ag: number, alb: number) => ag + 2.5 * (4 - alb);
/** Delta gap & delta ratio terhadap AG normal 12 dan HCO₃ normal 24. */
export const deltaGap = (ag: number, hco3: number) => ag - 12 - (24 - hco3);
export const deltaRatio = (ag: number, hco3: number) => (hco3 === 24 ? NaN : (ag - 12) / (24 - hco3));
/** TTKG: gradien kalium transtubular. */
export const ttkg = (kU: number, kS: number, osmU: number, osmS: number) => (kU / kS) / (osmU / osmS);
export const naBersihBebas = (volUrin: number, naU: number, kU: number, naS: number) => volUrin * (1 - (naU + kU) / naS);

// ================================================================ balans cairan
export const balans = (masuk: number, keluar: number) => masuk - keluar;
/** Produksi urine mL/kg/jam. */
export const urineKgJam = (mL: number, bb: number, jam: number) => mL / bb / jam;
/** Akumulasi cairan (%) = balans kumulatif (L) ÷ BB awal (kg) × 100 (Goldstein 2001). */
export const akumulasi = (balansmL: number, bbAwal: number) => (balansmL / 1000 / bbAwal) * 100;
/** Perkiraan insensible water loss (mL) selama `jam`. Dewasa 10–15 mL/kg/hari (dipakai 12,5); demam + 12% per °C > 37. */
export const iwlDewasa = (bb: number, jam: number, suhu = 37) => (12.5 * bb * (1 + .12 * Math.max(0, suhu - 37)) * jam) / 24;
/** Anak: 400 mL/m²/hari. */
export const iwlAnak = (lpt: number, jam: number, suhu = 37) => (400 * lpt * (1 + .12 * Math.max(0, suhu - 37)) * jam) / 24;

// ================================================================ hemodinamik
export const map = (sbp: number, dbp: number) => (sbp + 2 * dbp) / 3;
export const syokIndeks = (hr: number, sbp: number) => hr / sbp;
export const syokIndeksMod = (hr: number, m: number) => hr / m;
export const syokIndeksUsia = (usia: number, hr: number, sbp: number) => (usia * hr) / sbp;
export const tekananNadi = (sbp: number, dbp: number) => sbp - dbp;
export const indeksTekananNadi = (sbp: number, dbp: number) => (sbp - dbp) / sbp;
export const curahJantung = (hr: number, sv: number) => (hr * sv) / 1000;
export const isiSekuncup = (co: number, hr: number) => (co * 1000) / hr;
export const indeks = (x: number, lpt: number) => x / lpt;
/** SVR/SVRI/PVR dalam dyn·s·cm⁻⁵ (×80). Gunakan CO untuk SVR, CI untuk SVRI. */
export const tahanan = (hulu: number, hilir: number, co: number) => (80 * (hulu - hilir)) / co;
/** Kandungan O₂ (mL/dL); saturasi sebagai pecahan 0–1. */
export const kandunganO2 = (hb: number, sat: number, po2 = 0) => 1.34 * hb * sat + .003 * po2;
export const hantaranO2 = (co: number, ca: number) => co * ca * 10;
export const konsumsiO2 = (co: number, ca: number, cv: number) => co * (ca - cv) * 10;
export const ekstraksiO2 = (ca: number, cv: number) => (ca - cv) / ca;
export const bersihanLaktat = (awal: number, kini: number) => ((awal - kini) / awal) * 100;
export const rpp = (hr: number, sbp: number) => hr * sbp;
/** Tekanan perfusi organ = MAP − tekanan hilir (CVP, ICP, atau tekanan intraabdomen). */
export const tekananPerfusi = (m: number, hilir: number) => m - hilir;

// ================================================================ transfusi
/** Volume darah (mL) menurut faktor mL/kg. */
export const FAKTOR_VD: [string, string, number, number, number][] = [["prem", "Neonatus prematur", 90, 100, 95], ["aterm", "Neonatus aterm", 80, 90, 85], ["bayi", "Bayi 1–12 bulan", 75, 80, 80], ["anak", "Anak > 1 tahun", 70, 75, 75], ["pria", "Pria dewasa", 70, 75, 75], ["wanita", "Wanita dewasa", 65, 70, 65]];
export const volumeDarah = (bb: number, f: number) => bb * f;
/** Nadler 1962, dewasa (mL). Tinggi cm. */
export const volumeNadler = (bb: number, tb: number, sex: Sex) => { const h = (tb / 100) ** 3; return (sex === "L" ? .3669 * h + .03219 * bb + .6041 : .3561 * h + .03308 * bb + .1833) * 1000; };
/** Gross 1983: kehilangan darah (mL) yang diperkenankan/diperkirakan dari perubahan Ht (atau Hb). */
export const kehilanganGross = (vd: number, awal: number, akhir: number) => (vd * (awal - akhir)) / ((awal + akhir) / 2);
/** Gravimetri: 1 g selisih berat kasa = 1 mL darah. */
export const kehilanganGravimetri = (kasaBasah: number, kasaKering: number, suction: number, irigasi: number) => kasaBasah - kasaKering + suction - irigasi;
/** Volume PRC (mL) = BB × kenaikan Hb (g/dL) × faktor. Faktor 4 lazim; 3–5 tergantung Ht produk. */
export const volumePRC = (bb: number, dHb: number, f = 4) => bb * dHb * f;
/** Kenaikan Hb (g/dL) dari Hb total (g) dalam kantong dan volume darah pasien (mL), tanpa perdarahan/hemodilusi. */
export const kenaikanHb = (gHb: number, vd: number) => gHb / (vd / 100);
export const kebutuhanKantong = (vol: number, volKantong: number) => vol / volKantong;
/** Ht (%) ≈ 3 × Hb (g/dL) pada eritrosit normositik. */
export const htDariHb = (hb: number) => hb * 3;
export const BOLEH_PRC: Record<string, string[]> = { O: ["O"], A: ["A", "O"], B: ["B", "O"], AB: ["AB", "A", "B", "O"] };
export const BOLEH_PLASMA: Record<string, string[]> = { O: ["O", "A", "B", "AB"], A: ["A", "AB"], B: ["B", "AB"], AB: ["AB"] };
export type Cocok = "identik" | "boleh" | "pertimbangan" | "tidak";
/** Kecocokan ABO/Rh per komponen. Trombosit: ABO identik diutamakan; plasma tak cocok hanya dengan pertimbangan bank darah. */
export function cocokAbo(komp: "merah" | "plasma" | "trombosit" | "wb" | "kriopresipitat", pasien: string, donor: string, rhP = "+", rhD = "+"): { c: Cocok; t: string } {
	if (komp === "wb") return pasien === donor ? (rhP === "-" && rhD === "+" ? { c: "tidak", t: "ABO identik, tetapi Rh(D) positif untuk pasien Rh(D) negatif" } : { c: "identik", t: "Darah lengkap harus ABO identik" }) : { c: "tidak", t: "Darah lengkap harus ABO identik (sel & plasma)" };
	if (komp === "merah") { if (!BOLEH_PRC[pasien].includes(donor)) return { c: "tidak", t: `Pasien ${pasien} memiliki antibodi terhadap sel ${donor}` }; if (rhP === "-" && rhD === "+") return { c: "tidak", t: "Pasien Rh(D) negatif: risiko sensitisasi anti-D; hanya darurat jiwa atas keputusan DPJP & bank darah" }; return pasien === donor ? { c: "identik", t: "ABO identik" } : { c: "boleh", t: "Kompatibel mayor (sel donor tidak dikenali antibodi pasien)" }; }
	if (komp === "plasma") return BOLEH_PLASMA[pasien].includes(donor) ? { c: pasien === donor ? "identik" : "boleh", t: pasien === donor ? "ABO identik" : "Plasma donor tidak mengandung antibodi terhadap sel pasien; Rh tidak menentukan" } : { c: "tidak", t: `Plasma ${donor} mengandung antibodi terhadap sel ${pasien}` };
	if (komp === "kriopresipitat") return pasien === donor ? { c: "identik", t: "ABO identik" } : BOLEH_PLASMA[pasien].includes(donor) ? { c: "boleh", t: "Plasma kompatibel" } : { c: "pertimbangan", t: "Volume kecil; banyak bank darah memperbolehkan pada dewasa, hindari volume besar & neonatus" };
	const rh = rhP === "-" && rhD === "+" ? ". Rh(D) positif untuk pasien negatif: pertimbangkan anti-D pada wanita usia subur" : ""; if (pasien === donor) return { c: rh ? "pertimbangan" : "identik", t: "ABO identik" + rh }; return BOLEH_PLASMA[pasien].includes(donor) ? { c: rh ? "pertimbangan" : "boleh", t: "Plasma kompatibel; kenaikan trombosit dapat sedikit lebih rendah" + rh } : { c: "pertimbangan", t: "Plasma tidak kompatibel: risiko hemolisis, terutama anak/volume besar; putuskan bersama bank darah" + rh };
}

// ================================================================ ventilator & oksigenasi
/** BB prediksi ARDSNet (kg). */
export const bbPrediksi = (tb: number, sex: Sex) => (sex === "L" ? 50 : 45.5) + .91 * (tb - 152.4);
export const ventilasiMenit = (rr: number, vtL: number) => rr * vtL;
export const ventilasiAlveolar = (rr: number, vtL: number, vdL: number) => rr * (vtL - vdL);
export const driving = (plat: number, peep: number) => plat - peep;
export const kompliansStatik = (vt: number, plat: number, peep: number) => vt / (plat - peep);
export const kompliansDinamik = (vt: number, pip: number, peep: number) => vt / (pip - peep);
/** Resistensi (cmH₂O/L/detik); aliran inspirasi konstan L/menit. */
export const resistensi = (pip: number, plat: number, flowLmenit: number) => (pip - plat) / (flowLmenit / 60);
export const pf = (pao2: number, fio2: number) => pao2 / fio2;
/** Oxygenation index = MAP jalan napas × FiO₂ (pecahan) × 100 ÷ PaO₂. */
export const oi = (mapJalanNapas: number, fio2: number, pao2: number) => (mapJalanNapas * fio2 * 100) / pao2;
export const rsbi = (rr: number, vtL: number) => rr / vtL;
export const aaGradien = (fio2: number, paco2: number, pao2: number, patm = 760, rq = .8) => fio2 * (patm - 47) - paco2 / rq - pao2;
export const aaNormal = (usia: number) => usia / 4 + 4;

// ================================================================ EKG (ms, mV)
export const hrDariRR = (rr: number) => 60000 / rr;
export const qtcBazett = (qt: number, rr: number) => qt / Math.sqrt(rr / 1000);
export const qtcFridericia = (qt: number, rr: number) => qt / Math.cbrt(rr / 1000);
export const qtcFramingham = (qt: number, rr: number) => qt + 154 * (1 - rr / 1000);
export const qtcHodges = (qt: number, rr: number) => qt + 1.75 * (60000 / rr - 60);
/** Sumbu QRS (°) dari defleksi neto I & aVF (mV), aVF dikoreksi faktor sadapan augmented. */
export const sumbuQrs = (i: number, avf: number) => (i === 0 && avf === 0 ? NaN : (Math.atan2((2 / Math.sqrt(3)) * avf, i) * 180) / Math.PI);
export const kelasSumbu = (d: number) => (d >= -30 && d <= 90 ? "normal" : d < -30 && d >= -90 ? "deviasi kiri" : d > 90 && d <= 180 ? "deviasi kanan" : "ekstrem");
export const sokolow = (sv1: number, rv5: number, rv6: number) => sv1 + Math.max(rv5, rv6);
export const cornell = (ravl: number, sv3: number) => ravl + sv3;

// ================================================================ hematologi
export const mcv = (ht: number, rbc: number) => (ht * 10) / rbc;
export const mch = (hb: number, rbc: number) => (hb * 10) / rbc;
export const mchc = (hb: number, ht: number) => (hb * 100) / ht;
export const mentzer = (mcvFl: number, rbc: number) => mcvFl / rbc;
export const retikKoreksi = (ret: number, ht: number, normal = 45) => (ret * ht) / normal;
export const faktorMatur = (ht: number) => (ht >= 40 ? 1 : ht >= 30 ? 1.5 : ht >= 20 ? 2 : 2.5);
export const rpi = (ret: number, ht: number) => retikKoreksi(ret, ht) / faktorMatur(ht);
/** Hitung absolut (sel/µL) dari leukosit ×10³/µL dan persen. */
export const absolut = (wbcK: number, pct: number) => wbcK * 1000 * (pct / 100);
export const rasio = (a: number, b: number) => a / b;

// ================================================================ ginjal & urin
export const bunDariUreum = (ur: number) => ur / 2.1428;
export const fena = (naU: number, crP: number, naP: number, crU: number) => ((naU * crP) / (naP * crU)) * 100;
export const feurea = (urU: number, crP: number, urP: number, crU: number) => ((urU * crP) / (urP * crU)) * 100;
/** Rasio protein/albumin–kreatinin urin (mg/g) dari mg/dL. */
export const rasioUrin = (prot: number, crU: number) => (prot / crU) * 1000;
/** eGFR terindeks (mL/menit/1,73 m²) → absolut (mL/menit). */
export const gfrAbsolut = (e: number, lpt: number) => (e * lpt) / 1.73;
export const kategoriG = (e: number) => (e >= 90 ? "G1" : e >= 60 ? "G2" : e >= 45 ? "G3a" : e >= 30 ? "G3b" : e >= 15 ? "G4" : "G5");
export const kategoriA = (acr: number) => (acr < 30 ? "A1" : acr <= 300 ? "A2" : "A3");
export interface Serial { t: number; v: number }
/** KDIGO 2012 AKI dari kreatinin serial (mg/dL): naik ≥ 0,3 dalam 48 jam, atau ≥ 1,5× nilai terendah dalam 7 hari. */
export function akiKdigo(S: Serial[]): { st: 0 | 1 | 2 | 3; dasar?: Serial; kini?: Serial; rasio?: number; d48?: number; sebab: string } {
	const L = [...S].filter((x) => x.v > 0).sort((a, b) => a.t - b.t), kini = L[L.length - 1]; if (L.length < 2) return { st: 0, kini, sebab: "Perlu paling sedikit dua hasil kreatinin" };
	const d7 = L.slice(0, -1).filter((x) => kini.t - x.t <= 7 * 864e5), d2 = d7.filter((x) => kini.t - x.t <= 2 * 864e5); if (!d7.length) return { st: 0, kini, sebab: "Tidak ada kreatinin pembanding dalam 7 hari terakhir" };
	const dasar = d7.reduce((a, b) => (b.v < a.v ? b : a)), r = kini.v / dasar.v, d48 = d2.length ? kini.v - Math.min(...d2.map((x) => x.v)) : undefined, E = 1e-9, naik48 = d48 !== undefined && d48 >= .3 - E; if (r < 1.5 - E && !naik48) return { st: 0, dasar, kini, rasio: r, d48, sebab: "Belum memenuhi kriteria kreatinin" };
	return { st: r >= 3 - E || kini.v >= 4 - E ? 3 : r >= 2 - E ? 2 : 1, dasar, kini, rasio: r, d48, sebab: r >= 1.5 - E ? `${(Math.round(r * 100) / 100).toLocaleString("id-ID")}× nilai terendah dalam 7 hari` : `naik ${(Math.round(d48! * 100) / 100).toLocaleString("id-ID")} mg/dL dalam 48 jam` };
}
export { ckdEpi, bsa };

// ================================================================ hati
export const rRatio = (alt: number, altN: number, alp: number, alpN: number) => alt / altN / (alp / alpN);
export const polaHati = (r: number) => (r >= 5 ? "hepatoseluler" : r <= 2 ? "kolestatik" : "campuran");
export const apri = (ast: number, astN: number, pltK: number) => ((ast / astN) * 100) / pltK;
export const fib4 = (usia: number, ast: number, pltK: number, alt: number) => (usia * ast) / (pltK * Math.sqrt(alt));
/** Child-Pugh. asites & ensefalopati: 1–3. */
export const childPugh = (bil: number, alb: number, inr: number, asites: number, ens: number) => { const n = (bil < 2 ? 1 : bil <= 3 ? 2 : 3) + (alb > 3.5 ? 1 : alb >= 2.8 ? 2 : 3) + (inr < 1.7 ? 1 : inr <= 2.3 ? 2 : 3) + asites + ens; return { n, kelas: n <= 6 ? "A" : n <= 9 ? "B" : "C" }; };
/** MELD 3.0 (Kim 2021). Kreatinin dibatasi 1–3, Na 125–137, albumin 1,5–3,5; hasil 6–40. */
export function meld3(sex: Sex, bil: number, inr: number, cr: number, na: number, alb: number, dialisis = false): number { const b = Math.max(1, bil), i = Math.max(1, inr), c = dialisis ? 3 : cl(cr, 1, 3), n = cl(na, 125, 137), a = cl(alb, 1.5, 3.5); return cl(Math.round(1.33 * (sex === "P" ? 1 : 0) + 4.56 * ln(b) + .82 * (137 - n) - .24 * (137 - n) * ln(b) + 9.09 * ln(i) + 11.14 * ln(c) + 1.85 * (3.5 - a) - 1.83 * (3.5 - a) * ln(c) + 6), 6, 40); }

// ================================================================ asam basa
export const winter = (hco3: number) => 1.5 * hco3 + 8;
/** Kompensasi yang diharapkan, konstanta sama dengan interpretAbg (med-lab.ts). [bawah, atas] atau nilai tunggal. */
export const kompensasi = { asidosisMetabolik: (h: number): [number, number] => [winter(h) - 2, winter(h) + 2], alkalosisMetabolik: (h: number): [number, number] => [.7 * h + 21 - 2, .7 * h + 21 + 2], asidosisRespAkut: (c: number) => 24 + (c - 40) / 10, asidosisRespKronik: (c: number) => 24 + (3.5 * (c - 40)) / 10, alkalosisRespAkut: (c: number) => 24 - (2 * (40 - c)) / 10, alkalosisRespKronik: (c: number) => 24 - (5 * (40 - c)) / 10 };
/** Henderson–Hasselbalch untuk memeriksa konsistensi hasil AGD: pH yang seharusnya. */
export const phHitung = (hco3: number, paco2: number) => 6.1 + Math.log10(hco3 / (.0307 * paco2));

// ================================================================ endokrin & koagulasi
export const eag = (a1c: number) => 28.7 * a1c - 46.7;
export const homaIr = (insulin: number, glu: number) => (insulin * glu) / 405;
export const quicki = (insulin: number, glu: number) => 1 / (Math.log10(insulin) + Math.log10(glu));
/** ISTH 2001 DIC nyata. pt = pemanjangan PT (detik) di atas batas atas; fdp 0 | 2 | 3; plt ×10³/µL; fib mg/dL. */
export const dicIsth = (plt: number, fdp: 0 | 2 | 3, pt: number, fib: number) => (plt < 50 ? 2 : plt < 100 ? 1 : 0) + fdp + (pt >= 6 ? 2 : pt >= 3 ? 1 : 0) + (fib < 100 ? 1 : 0);

// ================================================================ cairan tubuh
/** Kriteria Light: eksudat bila ≥ 1 terpenuhi. */
export const light = (protP: number, protS: number, ldhP: number, ldhS: number, ldhN: number) => { const k = [protP / protS > .5, ldhP / ldhS > .6, ldhP > (2 / 3) * ldhN]; return { k, eksudat: k.some(Boolean) }; };
export const saag = (albS: number, albA: number) => albS - albA;

// ================================================================ gawat darurat anak
/** Batas bawah sistolik (persentil 5 perkiraan) menurut PALS. usia dalam bulan. */
export const sbpMin = (bln: number) => (bln < 1 ? 60 : bln < 12 ? 70 : bln < 120 ? 70 + 2 * (bln / 12) : 90);
/** ETT (mm ID). Rumus usia hanya dipakai pada 2–10 tahun; di luar itu memakai tabel. */
export function ett(bln: number, bb: number): { cuff: number | null; tanpa: number | null; cara: string } {
	if (bln < 1) { const t = bb < 1 ? 2.5 : bb < 2 ? 3 : 3.5; return { cuff: bb >= 3 ? 3 : null, tanpa: t, cara: "neonatus menurut BB (NRP)" }; } if (bln < 12) return { cuff: 3, tanpa: 3.5, cara: "bayi 1–11 bulan (PALS)" }; if (bln < 24) return { cuff: 3.5, tanpa: 4, cara: "1–2 tahun (PALS)" };
	const y = bln / 12; if (y <= 10) { const r = (x: number) => Math.round(x * 2) / 2; return { cuff: r(y / 4 + 3.5), tanpa: r(y / 4 + 4), cara: "rumus usia (2–10 tahun)" }; } return { cuff: null, tanpa: null, cara: "di atas 10 tahun: pilih menurut ukuran dewasa kecil (6–7 ber-cuff) dan penilaian klinis" };
}
/** Kedalaman ETT oral (cm di bibir). */
export const ettDalam = (bln: number, bb: number, id?: number): { v: number; cara: string } | null => (bln < 1 ? { v: bb + 6, cara: "BB + 6 (neonatus)" } : bln >= 24 && bln <= 144 ? { v: bln / 24 + 12, cara: "usia ÷ 2 + 12" } : id ? { v: 3 * id, cara: "3 × diameter ETT" } : null);
export const LMA: [number, number, string, number][] = [[0, 5, "1", 4], [5, 10, "1,5", 7], [10, 20, "2", 10], [20, 30, "2,5", 14], [30, 50, "3", 20], [50, 70, "4", 30], [70, 100, "5", 40]];
export const lma = (bb: number) => LMA.find(([a, b]) => bb >= a && bb < b) ?? null;
/** Energi (J) dibatasi dosis dewasa. */
export const joule = (bb: number, jkg: number, maks: number) => Math.min(bb * jkg, maks);

// ================================================================ pengenceran obat IV
/** Laju (mL/jam) dari dosis per menit/jam dan konsentrasi (satuan obat sama). */
export const lajuDariDosis = (dosisPerJam: number, kons: number) => dosisPerJam / kons;
export const dosisDariLaju = (mlJam: number, kons: number) => mlJam * kons;
export interface Encer { obat: number; volAmbil: number; wadah: number; volPelarut: number; volAkhir: number; kons: number; konsStok: number; sisa: number }
/**
 * Rekonstitusi & pengenceran. dosis & isi wadah dalam satuan obat yang sama; volStok = mL larutan per wadah setelah
 * rekonstitusi; volAkhir = volume akhir yang diinginkan. mode "ganti": pelarut setara volume obat dibuang dulu
 * (volume akhir tetap); "tambah": obat ditambahkan ke kantong (volume akhir = kantong + volume obat).
 */
export function encerkan(dosis: number, isiWadah: number, volStok: number, volAkhir: number, mode: "ganti" | "tambah" = "ganti"): Encer { const ks = isiWadah / volStok, ambil = dosis / ks, wadah = Math.ceil(dosis / isiWadah - 1e-9), va = mode === "tambah" ? volAkhir + ambil : volAkhir; return { obat: dosis, volAmbil: ambil, wadah, volPelarut: va - ambil, volAkhir: va, kons: dosis / va, konsStok: ks, sisa: wadah * volStok - ambil }; }
/** Spuit terkecil yang memuat volume, dengan skala terkecilnya (mL). */
export const SPUIT: [number, number][] = [[1, .01], [3, .1], [5, .2], [10, .2], [20, 1], [50, 1]];
export function spuit(v: number): { uk: number; skala: number; n: number; baca: number } { const s = SPUIT.find(([u]) => v <= u + 1e-9) ?? SPUIT[SPUIT.length - 1]; return { uk: s[0], skala: s[1], n: Math.max(1, Math.ceil(v / s[0] - 1e-9)), baca: Math.round(v / s[1]) * s[1] }; }
