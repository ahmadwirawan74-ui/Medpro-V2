/**
 * MedPro 2.2 — Gawat darurat & rawat inap: gigitan ular & hewan, interpretasi cairan tubuh, kalkulator skor,
 * antikoagulan perioperatif, konversi opioid & paliatif.
 * Rujukan: WHO Guidelines for Management of Snakebites (SEARO 2016); Pedoman Penatalaksanaan Gigitan Ular (Kemenkes 2023);
 * Light RW (NEJM 2002); WHO Laboratory Manual for Human Semen 6th ed. (2021); ESC NSTE-ACS (2020/2023); Child/MELD-Na (UNOS 2016);
 * Blatchford Lancet 2000; Aujesky (PESI) AJRCCM 2005; NIH Stroke Scale; ACCP Perioperative Management of Antithrombotic Therapy
 * (CHEST 2022); ASRA 2018; CDC Clinical Practice Guideline for Prescribing Opioids (2022); WHO cancer pain (2018).
 */
import type { HubView } from "./hub-view";
import { lengkap, belumHasil, alertBox, card, fmtN, result, seg, store } from "./kit";
import { md, numIn, refPage, scoreCalc, Score } from "./f-ref";

// ================================================================== GIGITAN ULAR & HEWAN
const ULAR = `## Ular berbisa penting di Indonesia
| Ular | Wilayah | Bisa | Gejala khas |
| Ular tanah (Calloselasma rhodostoma) | Jawa, Sumatra, Bali | Hemotoksik | Bengkak lokal hebat, lepuh, perdarahan, darah tidak membeku |
| Ular hijau (Trimeresurus spp.) | Seluruh Indonesia | Hemotoksik ringan–sedang | Bengkak & nyeri lokal, koagulopati ringan |
| Ular bandotan puspo (Daboia siamensis) | Jawa Timur, NTT, Komodo | Hemotoksik + nefrotoksik | Koagulopati berat, gagal ginjal akut |
| Kobra (Naja sputatrix/sumatrana) | Jawa, Sumatra, Kalimantan | Neurotoksik + sitotoksik | Ptosis, sulit menelan, nekrosis lokal; semburan ke mata |
| Weling/welang (Bungarus spp.) | Seluruh Indonesia | Neurotoksik murni | Lokal minimal! Nyeri perut, ptosis, paralisis napas beberapa jam kemudian |
| Ular laut (Hydrophiinae) | Pesisir | Miotoksik + neurotoksik | Nyeri otot, urin cokelat (mioglobin), paralisis |
| Death adder (Acanthophis) | Papua, Maluku | Neurotoksik | Ptosis, paralisis |
## Pertolongan pertama (WHO/Kemenkes)
1. Tenangkan & jauhkan dari ular :: Jangan mencoba menangkap/membunuh; foto bila aman.
2. Imobilisasi seluruh anggota gerak dengan bidai :: Seperti patah tulang; pasien tidak berjalan. Lepas cincin/gelang.
3. Bawa segera ke fasilitas yang punya SABU :: Posisi miring bila muntah/penurunan kesadaran.
!! JANGAN :: Torniket/ikat ketat · insisi/sayat · isap luka · kompres es · jamu/batu hitam · listrik
## Penilaian di fasilitas
1. ABC, akses IV di anggota gerak yang tidak tergigit
2. Uji 20WBCT (whole blood clotting test 20 menit) :: 2 mL darah di tabung kaca bersih kering, diam 20 menit, miringkan: darah masih cair = koagulopati → indikasi SABU. Ulang tiap 6 jam.
3. Periksa tanda neurotoksik :: Ptosis (minta pasien melihat ke atas), oftalmoplegia, sulit menelan/bicara, lemah leher ("broken neck"), napas paradoksal; ukur kapasitas vital/single-breath count.
4. Lab :: Darah rutin, PT/APTT/fibrinogen bila ada, kreatinin, CK, urinalisis (hematuria/mioglobinuria), EKG.
5. Pantau minimal 24 jam :: Gigitan Bungarus bisa tanpa gejala lokal lalu paralisis 6–12 jam kemudian.
## Indikasi SABU (serum anti bisa ular polivalen)
- Koagulopati: 20WBCT tidak membeku, perdarahan sistemik spontan
- Neurotoksik: ptosis/paralisis apa pun
- Syok/hipotensi, AKI, mioglobinuria
- Bengkak lokal > ½ anggota gerak dalam 48 jam, atau cepat meluas, atau gigitan jari dengan bengkak
## Dosis SABU (Bio Farma — neutralisasi Calloselasma, Bungarus, Naja)
- Dosis awal 2 vial (10 mL) dalam 100–200 mL NaCl 0,9% infus 30–60 menit; **dosis anak sama dengan dewasa**
- Kasus berat: dosis awal lebih besar sesuai protokol; ulang 2 vial tiap 6 jam bila 20WBCT masih tidak membeku, atau tiap 1–2 jam bila neurotoksik memburuk
- Siapkan epinefrin 0,5 mg IM (anak 0,01 mg/kg) sebelum mulai — reaksi anafilaktoid 10–40%; tidak perlu skin test
- Neurotoksik: neostigmin 0,5–2,5 mg IV + atropin 0,6 mg (uji neostigmin, terutama kobra/death adder); intubasi & ventilasi bila gagal napas
> SABU Bio Farma tidak mencakup semua spesies (mis. Daboia, ular laut, Acanthophis) — konsultasikan pusat informasi racun (Sentra Informasi Keracunan Nasional BPOM 1500533).
## Semburan kobra ke mata
1. Irigasi segera air/NaCl berlimpah ≥ 15 menit
2. Tetes anestetik lokal, salep antibiotik, periksa defek kornea dengan fluoresein; rujuk spesialis mata`;
const HEWAN = `## Gigitan anjing, kucing, kera (risiko rabies)
- Cuci luka dengan sabun & air mengalir 15 menit, beri povidon iodin/alkohol 70%
- Jangan jahit primer bila tidak perlu (kecuali wajah/perdarahan, setelah SAR)
- Nilai profilaksis rabies (VAR ± SAR) di menu Penyakit tropis → Rabies
- Antibiotik profilaksis luka gigitan kucing/tangan/luka dalam: amoksisilin-klavulanat 3–5 hari
- Profilaksis tetanus sesuai status imunisasi
## Sengatan lebah / tawon / semut
- Lepaskan sengat dengan dikerok (jangan dijepit), kompres dingin, antihistamin oral
!! Anafilaksis :: Epinefrin 0,5 mg IM (anak 0,01 mg/kg) — lihat Gawat darurat
- Sengatan tawon masal (> 50): pantau rabdomiolisis, hemolisis, AKI selama 24–48 jam
## Kalajengking & lipan
- Nyeri hebat lokal: kompres dingin, infiltrasi lidokain 1–2%, analgesik
- Anak kecil: pantau tanda autonom (hipersalivasi, takikardia/hipertensi, edema paru)
## Ulat bulu
- Tempelkan selotip untuk mencabut bulu, cuci sabun, krim kortikosteroid & antihistamin
## Lintah
- Jangan ditarik paksa: teteskan garam/alkohol/cuka, lalu tekan luka (perdarahan bisa lama)`;

// ================================================================== CAIRAN TUBUH
function pleura(hub: HubView, el: HTMLElement) {
	const s = store<{ pp: number; sp: number; pl: number; sl: number; uln: number; alb: number; asc: number }>(hub, "cairan", () => ({ pp: 4, sp: 7, pl: 300, sl: 250, uln: 225, alb: 3.5, asc: 1.2 }));
	const c = card(el, { title: "Kriteria Light — eksudat bila ≥ 1 terpenuhi", icon: "droplets" });
	const r = c.createDiv("mp-ref-row"); const out = c.createDiv();
	const upd = () => { out.empty(); /* satu kriteria positif sudah cukup untuk eksudat; "transudat" baru boleh disebut bila ketiganya bisa dinilai */ const a = s.pp / s.sp, b = s.pl / s.sl, d = s.pl > (2 / 3) * s.uln; const ex = (Number.isFinite(a) && a > 0.5) || (Number.isFinite(b) && b > 0.6) || (lengkap(s.pl, s.uln) && d); if (!ex && !lengkap(s.pp, s.sp, s.pl, s.sl, s.uln)) { belumHasil(out, "Kriteria Light", "Belum bisa disimpulkan. Isi protein dan LDH cairan serta serum, dan batas atas LDH", true); return; } result(out, { label: ex ? "EKSUDAT" : "TRANSUDAT", value: ex ? "Eksudat" : "Transudat", sub: `Protein cairan/serum ${fmtN(a, 2)} (> 0,5) · LDH cairan/serum ${fmtN(b, 2)} (> 0,6) · LDH cairan ${lengkap(s.pl, s.uln) ? (d ? ">" : "≤") : "–"} ⅔ batas atas normal serum`, tone: ex ? "amber" : "blue", big: true }); alertBox(out, "slate", ex ? "Penyebab eksudat" : "Penyebab transudat", ex ? ["Pneumonia/empiema (pH < 7,2 atau glukosa < 60 → drainase)", "TB (limfosit > 50%, ADA > 40 U/L)", "Keganasan (sitologi)", "Emboli paru, pankreatitis, autoimun"] : ["Gagal jantung (tersering)", "Sirosis (hidrotoraks hepatik)", "Sindrom nefrotik, hipoalbuminemia, dialisis peritoneal"]); };
	numIn(r, "Protein cairan", s.pp, (v) => { s.pp = v; upd(); }, "g/dL"); numIn(r, "Protein serum", s.sp, (v) => { s.sp = v; upd(); }, "g/dL");
	numIn(r, "LDH cairan", s.pl, (v) => { s.pl = v; upd(); }, "U/L"); numIn(r, "LDH serum", s.sl, (v) => { s.sl = v; upd(); }, "U/L"); numIn(r, "Batas atas LDH lab", s.uln, (v) => { s.uln = v; upd(); }, "U/L");
	upd();
	const c2 = card(el, { title: "Asites — SAAG", icon: "droplet" }); const r2 = c2.createDiv("mp-ref-row"); const o2 = c2.createDiv();
	const u2 = () => { o2.empty(); const g = s.alb - s.asc; if (!lengkap(s.alb, s.asc)) { belumHasil(o2, "Serum-ascites albumin gradient", "Isi albumin serum dan albumin asites dari hari yang sama"); return; } result(o2, { label: "Serum-ascites albumin gradient", value: fmtN(g, 1), unit: "g/dL", sub: g >= 1.1 ? "≥ 1,1 → hipertensi portal (sirosis, gagal jantung, Budd-Chiari)" : "< 1,1 → bukan portal (TB peritoneum, keganasan, nefrotik, pankreatitis)", tone: g >= 1.1 ? "blue" : "amber" }); };
	numIn(r2, "Albumin serum", s.alb, (v) => { s.alb = v; u2(); }, "g/dL"); numIn(r2, "Albumin asites", s.asc, (v) => { s.asc = v; u2(); }, "g/dL"); u2();
	md(el, `> Peritonitis bakterial spontan: PMN asites ≥ 250/mm³ → sefotaksim/seftriakson + albumin 1,5 g/kg hari 1 dan 1 g/kg hari 3.`);
}
const LCS = `## Analisis likuor serebrospinal (LCS)
| Parameter | Normal | Bakterial | Viral | TB / jamur |
| Tekanan pembukaan | 10–20 cmH₂O | ↑↑ | Normal/↑ | ↑ |
| Tampilan | Jernih | Keruh | Jernih | Jernih/xantokrom, bisa ada pelikel |
| Sel /mm³ | < 5 limfosit | 1.000–5.000, PMN | 10–500, limfosit | 50–500, limfosit |
| Protein mg/dL | 15–45 | ↑↑ (> 100) | Normal/↑ ringan | ↑↑ (100–500) |
| Glukosa LCS/serum | > 0,6 | < 0,4 | Normal | < 0,5 |
| Pemeriksaan khusus | — | Gram, kultur, antigen | PCR HSV/enterovirus | BTA, GeneXpert, ADA; tinta India/antigen kriptokokus |
!! Defisit fokal, papiledema, GCS turun, kejang baru, imunokompromais :: CT kepala sebelum pungsi lumbal — jangan tunda antibiotik empiris (seftriakson 2 g tiap 12 jam + deksametason 0,15 mg/kg tiap 6 jam sebelum/bersama antibiotik pertama)
> Pungsi traumatik: koreksi ± 1 leukosit per 500–1.000 eritrosit; xantokromia mengarah perdarahan subaraknoid.`;
const URIN = `## Urinalisis
| Parameter | Normal | Makna bila abnormal |
| Berat jenis | 1,005–1,030 | Tinggi: dehidrasi; tetap 1,010: gangguan konsentrasi ginjal |
| pH | 4,5–8 | Alkali + nitrit: infeksi Proteus (batu struvit) |
| Protein | Negatif | ≥ +2/≥ 300 mg/hari: nefrotik/glomerular; hamil > 20 mgg: preeklamsia |
| Glukosa | Negatif | DM, ambang ginjal rendah (hamil), SGLT2-inhibitor |
| Keton | Negatif | Puasa, muntah, KAD |
| Nitrit | Negatif | Bakteri Gram negatif (spesifik, kurang sensitif) |
| Leukosit esterase | Negatif | Piuria (ISK) |
| Darah (dipstik) | Negatif | Hematuria, hemoglobinuria, mioglobinuria (dipstik + tanpa eritrosit di mikroskop) |
| Sedimen eritrosit | 0–2/LPB | Dismorfik/silinder eritrosit: glomerulonefritis |
| Sedimen leukosit | 0–5/LPB | ISK, nefritis interstisial; silinder leukosit: pielonefritis |
| Silinder | Hialin sedikit | Granular kasar ("muddy brown"): nekrosis tubular akut |
| Kristal | — | Oksalat, urat, sistin (heksagonal), struvit (coffin lid) |
## Analisis sperma (WHO 2021 — batas persentil 5)
| Parameter | Batas bawah |
| Volume | 1,4 mL |
| Konsentrasi | 16 juta/mL |
| Jumlah total | 39 juta/ejakulat |
| Motilitas total (PR + NP) | 42% |
| Motilitas progresif | 30% |
| Morfologi normal (Kruger) | 4% |
| Vitalitas | 54% hidup |
- Abstinensia 2–7 hari; ulang minimal sekali (≥ 7 hari–3 bulan) sebelum menyimpulkan
- Oligozoospermia (konsentrasi rendah), astenozoospermia (motilitas), teratozoospermia (morfologi), azoospermia (tidak ada sperma → sentrifugasi, FSH, rujuk)`;

// ================================================================== SKOR
export const SCORES_G: Score[] = [
	{ id: "grace", t: "GRACE (mortalitas intrarumah sakit SKA)", items: [["Usia", [["< 30", 0], ["30–39", 8], ["40–49", 25], ["50–59", 41], ["60–69", 58], ["70–79", 75], ["80–89", 91], ["≥ 90", 100]]], ["Nadi (x/mnt)", [["< 50", 0], ["50–69", 3], ["70–89", 9], ["90–109", 15], ["110–149", 24], ["150–199", 38], ["≥ 200", 46]]], ["TD sistolik", [["< 80", 58], ["80–99", 53], ["100–119", 43], ["120–139", 34], ["140–159", 24], ["160–199", 10], ["≥ 200", 0]]], ["Kreatinin (mg/dL)", [["0–0,39", 1], ["0,4–0,79", 4], ["0,8–1,19", 7], ["1,2–1,59", 10], ["1,6–1,99", 13], ["2–3,99", 21], ["≥ 4", 28]]], ["Killip", [["I", 0], ["II", 20], ["III", 39], ["IV", 59]]], ["Henti jantung saat datang", 39], ["Deviasi segmen ST", 28], ["Enzim jantung meningkat", 14]], bands: [[0, "Risiko rendah (mortalitas < 1%)", "green", "NSTE-ACS: strategi invasif selektif"], [109, "Risiko sedang (1–3%)", "amber", "Invasif dalam 24–72 jam"], [141, "Risiko tinggi (> 3%)", "red", "Invasif dini < 24 jam; rujuk RS dengan kateterisasi"]], src: "Granger, Arch Intern Med 2003; ESC 2020" },
	{ id: "timi", t: "TIMI UA/NSTEMI", items: [["Usia ≥ 65 tahun", 1], ["≥ 3 faktor risiko PJK (HT, DM, dislipidemia, merokok, riwayat keluarga)", 1], ["Stenosis koroner ≥ 50% diketahui", 1], ["Aspirin dalam 7 hari terakhir", 1], ["≥ 2 episode angina dalam 24 jam", 1], ["Deviasi ST ≥ 0,5 mm", 1], ["Marka jantung positif", 1]], bands: [[0, "Risiko rendah (kejadian 14 hari 5–8%)", "green"], [3, "Risiko sedang (13–20%)", "amber"], [5, "Risiko tinggi (26–41%)", "red", "Strategi invasif dini"]] },
	{ id: "hasbled", t: "HAS-BLED (risiko perdarahan antikoagulan)", items: [["Hipertensi tidak terkontrol (sistolik > 160)", 1], ["Fungsi ginjal abnormal (dialisis, transplantasi, kreatinin ≥ 2,26)", 1], ["Fungsi hati abnormal (sirosis, bilirubin > 2× / transaminase > 3×)", 1], ["Riwayat stroke", 1], ["Riwayat/predisposisi perdarahan", 1], ["INR labil", 1], ["Usia > 65 tahun", 1], ["Obat (antiplatelet, OAINS)", 1], ["Alkohol ≥ 8 unit/minggu", 1]], bands: [[0, "Risiko rendah", "green"], [3, "Risiko tinggi perdarahan", "amber", "Bukan alasan menolak antikoagulan: perbaiki faktor yang bisa diubah, pantau lebih ketat"]] },
	{ id: "chads", t: "CHA₂DS₂-VASc (stroke pada fibrilasi atrium)", items: [["Gagal jantung / disfungsi LV", 1], ["Hipertensi", 1], ["Usia", [["< 65", 0], ["65–74", 1], ["≥ 75", 2]]], ["Diabetes", 1], ["Riwayat stroke/TIA/tromboemboli", 2], ["Penyakit vaskular (IMA, PAD, plak aorta)", 1], ["Perempuan", 1]], bands: [[0, "Risiko rendah", "green", "Tanpa antikoagulan (laki-laki 0, perempuan 1)"], [1, "Pertimbangkan antikoagulan (laki-laki 1 / perempuan 2)", "amber"], [2, "Antikoagulan dianjurkan (laki-laki ≥ 2, perempuan ≥ 3)", "red", "DOAC lebih dipilih daripada warfarin kecuali stenosis mitral sedang–berat/katup mekanik"]] },
	{ id: "qsofa", t: "qSOFA (skrining cepat sepsis di luar ICU)", items: [["Laju napas ≥ 22 x/menit", 1], ["Perubahan status mental (GCS < 15)", 1], ["Tekanan darah sistolik ≤ 100 mmHg", 1]], bands: [[0, "Risiko rendah — tetap nilai klinis", "green"], [2, "qSOFA ≥ 2: risiko luaran buruk", "red", "Bukan alat diagnosis tunggal: hitung SOFA/NEWS2, ambil laktat & kultur, antibiotik ≤ 1 jam bila curiga syok sepsis (SSC 2021 tidak menganjurkan qSOFA sebagai skrining tunggal)"]] },
	{ id: "timistemi", t: "TIMI STEMI (mortalitas 30 hari)", items: [["Usia", [["< 65", 0], ["65–74", 2], ["≥ 75", 3]]], ["DM, hipertensi, atau angina", 1], ["Tekanan sistolik < 100 mmHg", 3], ["Nadi > 100 x/menit", 2], ["Killip II–IV", 2], ["Berat badan < 67 kg", 1], ["STEMI anterior atau LBBB", 1], ["Waktu ke terapi > 4 jam", 1]], bands: [[0, "Mortalitas 30 hari 0,8–1,6% (skor 0–1)", "green"], [2, "2,2–4,4% (skor 2–3)", "amber"], [4, "7,3–16% (skor 4–6)", "red"], [7, "> 20–36% (skor ≥ 7)", "red", "Reperfusi segera; pertimbangkan rujuk ke fasilitas PCI"]] },
	{ id: "sofa", t: "SOFA (disfungsi organ)", items: [["PaO₂/FiO₂", [["≥ 400", 0], ["< 400", 1], ["< 300", 2], ["< 200 dengan ventilasi", 3], ["< 100 dengan ventilasi", 4]]], ["Trombosit ×10³/µL", [["≥ 150", 0], ["< 150", 1], ["< 100", 2], ["< 50", 3], ["< 20", 4]]], ["Bilirubin mg/dL", [["< 1,2", 0], ["1,2–1,9", 1], ["2–5,9", 2], ["6–11,9", 3], ["≥ 12", 4]]], ["Kardiovaskular", [["MAP ≥ 70", 0], ["MAP < 70", 1], ["Dopamin ≤ 5 / dobutamin", 2], ["Dopamin > 5 / NE ≤ 0,1", 3], ["Dopamin > 15 / NE > 0,1", 4]]], ["GCS", [["15", 0], ["13–14", 1], ["10–12", 2], ["6–9", 3], ["< 6", 4]]], ["Kreatinin mg/dL / urin", [["< 1,2", 0], ["1,2–1,9", 1], ["2–3,4", 2], ["3,5–4,9 / < 500 mL/hari", 3], ["≥ 5 / < 200 mL/hari", 4]]]], bands: [[0, "Disfungsi organ minimal", "green"], [2, "Kenaikan ≥ 2 poin dengan infeksi = SEPSIS (mortalitas ± 10%)", "amber", "Bundle sepsis jam pertama"], [11, "Disfungsi multiorgan berat (mortalitas > 50%)", "red"]], src: "Sepsis-3, JAMA 2016" },
	{ id: "gbs", t: "Glasgow-Blatchford (perdarahan SCBA)", items: [["Ureum darah mg/dL", [["< 39", 0], ["39–47", 2], ["48–59", 3], ["60–149", 4], ["≥ 150", 6]]], ["Hb laki-laki g/dL", [["≥ 13 / perempuan", 0], ["12–12,9", 1], ["10–11,9", 3], ["< 10", 6]]], ["Hb perempuan g/dL", [["≥ 12 / laki-laki", 0], ["10–11,9", 1], ["< 10", 6]]], ["TD sistolik", [["≥ 110", 0], ["100–109", 1], ["90–99", 2], ["< 90", 3]]], ["Nadi ≥ 100", 1], ["Melena", 1], ["Sinkop", 2], ["Penyakit hati", 2], ["Gagal jantung", 2]], bands: [[0, "Skor 0–1: risiko sangat rendah", "green", "Dapat rawat jalan dengan endoskopi elektif"], [2, "Perlu rawat inap & endoskopi", "amber", "PPI IV, resusitasi, endoskopi dalam 24 jam"], [7, "Risiko tinggi intervensi", "red", "Endoskopi segera setelah stabil; transfusi bila Hb < 7 (< 8 penyakit jantung)"]], note: "Ureum = BUN × 2,14." },
	{ id: "pesi", t: "sPESI (emboli paru, versi sederhana)", items: [["Usia > 80 tahun", 1], ["Kanker", 1], ["Gagal jantung/penyakit paru kronik", 1], ["Nadi ≥ 110", 1], ["TD sistolik < 100", 1], ["SpO₂ < 90%", 1]], bands: [[0, "Risiko rendah (mortalitas 30 hari ± 1%)", "green", "Pertimbangkan rawat jalan/pulang dini dengan antikoagulan"], [1, "Risiko tidak rendah (± 10%)", "amber", "Rawat inap; nilai RV (ekokardiografi/CT) & troponin"]], src: "Jiménez, Arch Intern Med 2010; ESC 2019" },
	{ id: "nihss", t: "NIHSS (keparahan stroke)", items: [["1a Kesadaran", [["Sadar", 0], ["Mengantuk", 1], ["Stupor", 2], ["Koma", 3]]], ["1b Pertanyaan (bulan, usia)", [["Keduanya benar", 0], ["Satu", 1], ["Tidak ada", 2]]], ["1c Perintah (buka-tutup mata, genggam)", [["Keduanya", 0], ["Satu", 1], ["Tidak ada", 2]]], ["2 Gerak bola mata", [["Normal", 0], ["Paresis parsial", 1], ["Deviasi paksa", 2]]], ["3 Lapang pandang", [["Normal", 0], ["Hemianopia parsial", 1], ["Hemianopia total", 2], ["Bilateral", 3]]], ["4 Paresis wajah", [["Normal", 0], ["Minor", 1], ["Parsial", 2], ["Komplet", 3]]], ["5a Motorik lengan kiri", [["Tidak jatuh 10 dtk", 0], ["Turun", 1], ["Melawan gravitasi sedikit", 2], ["Tidak melawan gravitasi", 3], ["Tidak bergerak", 4]]], ["5b Motorik lengan kanan", [["Tidak jatuh", 0], ["Turun", 1], ["Sedikit", 2], ["Tidak melawan", 3], ["Tidak bergerak", 4]]], ["6a Motorik tungkai kiri", [["Tidak jatuh 5 dtk", 0], ["Turun", 1], ["Sedikit", 2], ["Tidak melawan", 3], ["Tidak bergerak", 4]]], ["6b Motorik tungkai kanan", [["Tidak jatuh", 0], ["Turun", 1], ["Sedikit", 2], ["Tidak melawan", 3], ["Tidak bergerak", 4]]], ["7 Ataksia anggota gerak", [["Tidak ada", 0], ["Satu anggota", 1], ["Dua anggota", 2]]], ["8 Sensorik", [["Normal", 0], ["Ringan–sedang", 1], ["Berat", 2]]], ["9 Bahasa", [["Normal", 0], ["Afasia ringan", 1], ["Berat", 2], ["Mutisme/global", 3]]], ["10 Disartria", [["Normal", 0], ["Ringan", 1], ["Berat", 2]]], ["11 Neglect", [["Tidak ada", 0], ["Satu modalitas", 1], ["Berat", 2]]]], bands: [[0, "Tanpa defisit", "green"], [1, "Stroke ringan (1–4)", "green", "Trombolisis bila defisit mengganggu (mis. afasia, hemianopia)"], [5, "Stroke sedang (5–15)", "amber", "Kandidat trombolisis ≤ 4,5 jam; NIHSS ≥ 6 dengan oklusi pembuluh besar → pertimbangkan trombektomi"], [16, "Stroke sedang-berat (16–20)", "red"], [21, "Stroke berat (21–42)", "red"]] },
];
function skor(hub: HubView, el: HTMLElement) {
	const st = store<{ id: string; meld: { b: number; i: number; c: number; na: number; hd: boolean } }>(hub, "skorsel", () => ({ id: "grace", meld: { b: 2, i: 1.5, c: 1.2, na: 133, hd: false } }));
	const ids: [string, string][] = [...SCORES_G.map((s) => [s.id, s.t.split(" (")[0]] as [string, string]), ["meld", "MELD-Na"]];
	seg(el, ids, st.id, (v) => { st.id = v; hub.plugin.requestSave(); hub.renderPage(); });
	if (st.id !== "meld") return scoreCalc(hub, el, SCORES_G.find((s) => s.id === st.id)!);
	const m = st.meld; const c = card(el, { title: "MELD-Na (prognosis sirosis)", icon: "calculator" }); const r = c.createDiv("mp-ref-row"); const out = c.createDiv();
	const upd = () => { out.empty(); const cl = (x: number) => Math.max(1, x); const cr = m.hd ? 4 : Math.min(4, cl(m.c)); let meld = 3.78 * Math.log(cl(m.b)) + 11.2 * Math.log(cl(m.i)) + 9.57 * Math.log(cr) + 6.43; meld = Math.round(meld); const na = Math.min(137, Math.max(125, m.na)); const mn = meld > 11 ? Math.round(meld + 1.32 * (137 - na) - 0.033 * meld * (137 - na)) : meld; result(out, { label: "MELD-Na", value: String(mn), sub: `MELD ${meld} · mortalitas 90 hari ≈ ${mn < 10 ? "2%" : mn < 20 ? "6%" : mn < 30 ? "20%" : mn < 40 ? "53%" : "71%"}`, tone: mn >= 20 ? "red" : mn >= 15 ? "amber" : "green", big: true }); out.createDiv({ cls: "mp-k-muted", text: "MELD ≥ 15: rujuk evaluasi transplantasi. Rumus UNOS 2016." }); };
	numIn(r, "Bilirubin", m.b, (v) => { m.b = v; upd(); }, "mg/dL"); numIn(r, "INR", m.i, (v) => { m.i = v; upd(); }); numIn(r, "Kreatinin", m.c, (v) => { m.c = v; upd(); }, "mg/dL"); numIn(r, "Natrium", m.na, (v) => { m.na = v; upd(); }, "mEq/L");
	const t = c.createEl("label", { cls: "mp-k-toggle" }); const cb = t.createEl("input", { type: "checkbox" }); cb.checked = m.hd; t.createSpan({ text: " Dialisis ≥ 2× dalam seminggu" }); cb.onchange = () => { m.hd = cb.checked; upd(); };
	upd();
}

// ================================================================== ANTIKOAGULAN PERIOPERATIF
interface AK { drug: string; crcl: number; risk: "rendah" | "tinggi" }
const DOAC: Record<string, { t: string; stop: (cr: number, hi: boolean) => number | string }> = {
	dabigatran: { t: "Dabigatran", stop: (cr, hi) => (cr >= 50 ? (hi ? 2 : 1) : cr >= 30 ? (hi ? 4 : 2) : "hindari (CrCl < 30)") },
	rivaroksaban: { t: "Rivaroksaban", stop: (cr, hi) => (cr >= 15 ? (hi ? 2 : 1) : "hindari") },
	apiksaban: { t: "Apiksaban", stop: (cr, hi) => (cr >= 15 ? (hi ? 2 : 1) : "hindari") },
	edoksaban: { t: "Edoksaban", stop: (cr, hi) => (cr >= 15 ? (hi ? 2 : 1) : "hindari") },
};
function antikoag(hub: HubView, el: HTMLElement) {
	const s = store<AK>(hub, "antikoag", () => ({ drug: "rivaroksaban", crcl: 70, risk: "tinggi" }));
	const c = card(el, { title: "Kapan menghentikan DOAC sebelum operasi (ACCP 2022 / PAUSE)", icon: "calendar-x" });
	const r = c.createDiv("mp-ref-row");
	seg(r, Object.entries(DOAC).map(([k, v]) => [k, v.t] as [string, string]), s.drug, (v) => { s.drug = v; hub.plugin.requestSave(); upd(); }, "Obat");
	seg(r, [["rendah", "Risiko perdarahan rendah–sedang"], ["tinggi", "Risiko perdarahan tinggi / neuraksial"]], s.risk, (v) => { s.risk = v; hub.plugin.requestSave(); upd(); }, "Prosedur");
	numIn(r, "CrCl", s.crcl, (v) => { s.crcl = v; upd(); }, "mL/mnt");
	const out = c.createDiv();
	const upd = () => { out.empty(); const d = DOAC[s.drug].stop(s.crcl, s.risk === "tinggi"); result(out, { label: `${DOAC[s.drug].t} — dosis terakhir`, value: typeof d === "number" ? `${d} hari` : d, unit: typeof d === "number" ? "sebelum operasi (hari bebas obat)" : "", sub: `Mulai kembali: ${s.risk === "tinggi" ? "48–72 jam" : "24 jam"} pascaoperasi bila hemostasis baik. Tanpa bridging heparin.`, tone: typeof d === "number" ? "blue" : "red", big: true }); };
	upd();
	md(el, `## Warfarin
1. Hentikan 5 hari sebelum operasi :: Periksa INR H-1; bila > 1,5 beri vitamin K 1–2 mg oral.
2. Bridging LMWH hanya untuk risiko trombosis tinggi :: Katup mitral mekanik, katup aorta mekanik + faktor risiko, stroke/TIA < 3 bulan, VTE < 3 bulan, trombofilia berat. Enoksaparin 1 mg/kg tiap 12 jam mulai H-3, dosis terakhir 24 jam sebelum operasi (setengah dosis harian).
3. Mulai kembali 12–24 jam pascaoperasi :: Dosis biasa; LMWH terapeutik dilanjutkan 48–72 jam pascaoperasi pada risiko perdarahan tinggi hingga INR ≥ 2.
> Prosedur risiko perdarahan minimal (cabut gigi sederhana, katarak, dermatologi minor, endoskopi diagnostik): umumnya lanjutkan warfarin/antiplatelet.
## Antiplatelet
| Obat | Hentikan sebelum operasi | Catatan |
| Aspirin (pencegahan primer) | 7 hari | |
| Aspirin (pencegahan sekunder) | Lanjutkan | Kecuali bedah saraf/intraokular/prostat transuretral |
| Klopidogrel | 5 hari | |
| Tikagrelor | 3–5 hari | |
| Prasugrel | 7 hari | |
!! Stent koroner :: Tunda operasi elektif ≥ 6 bulan setelah DES (≥ 1 bulan setelah BMS/SKA 12 bulan); jangan hentikan DAPT tanpa konsultasi kardiolog.
## Anestesi neuraksial (ASRA)
| Obat | Jeda sebelum spinal/epidural | Setelah pencabutan kateter |
| Heparin SK profilaksis 5.000 U | 4–6 jam | 1 jam |
| Enoksaparin profilaksis | 12 jam | 4 jam |
| Enoksaparin terapeutik | 24 jam | 4 jam (dosis berikut ≥ 24 jam pascaoperasi) |
| Rivaroksaban / apiksaban | 72 jam | 6 jam |
| Dabigatran | 72–120 jam (sesuai CrCl) | 6 jam |
## Pembalikan antikoagulan darurat
| Obat | Antidot | Alternatif |
| Warfarin | Vitamin K 5–10 mg IV + PCC 25–50 U/kg | FFP 15 mL/kg bila PCC tidak ada |
| Heparin UFH | Protamin 1 mg per 100 U heparin 2–3 jam terakhir (maks 50 mg) | |
| Enoksaparin | Protamin 1 mg per 1 mg enoksaparin (8 jam terakhir) — netralisasi parsial | |
| Dabigatran | Idarucizumab 5 g IV | Hemodialisis |
| Rivaroksaban/apiksaban | Andeksanet alfa | PCC 50 U/kg |`);
}

// ================================================================== OPIOID & PALIATIF
const MME: [string, string, number, string][] = [
	["morfin-po", "Morfin oral", 1, "mg"], ["morfin-iv", "Morfin IV/SK", 3, "mg"], ["kodein", "Kodein oral", 0.15, "mg"], ["tramadol", "Tramadol oral", 0.2, "mg"],
	["oksikodon", "Oksikodon oral", 1.5, "mg"], ["hidromorfon", "Hidromorfon oral", 5, "mg"], ["fentanil-td", "Fentanil transdermal", 2.4, "mcg/jam"], ["fentanil-iv", "Fentanil IV", 0.3, "mcg"], ["tapentadol", "Tapentadol oral", 0.4, "mg"],
];
function opioid(hub: HubView, el: HTMLElement) {
	const s = store<{ from: string; dose: number; to: string; red: number }>(hub, "opioid", () => ({ from: "morfin-po", dose: 60, to: "fentanil-td", red: 25 }));
	const c = card(el, { title: "Konversi & rotasi opioid", icon: "repeat", sub: "Faktor ekuivalen morfin oral (MME) — CDC 2022" });
	const r = c.createDiv("mp-ref-row");
	const sel = (label: string, v: string, on: (x: string) => void) => { const f = r.createDiv("mp-k-field"); f.createEl("label", { cls: "mp-k-label", text: label }); const se = f.createDiv("mp-k-inbox").createEl("select", { cls: "mp-k-in mp-k-sel" }); for (const m of MME) { const o = se.createEl("option", { text: m[1], value: m[0] }); if (m[0] === v) o.selected = true; } se.onchange = () => on(se.value); };
	sel("Dari", s.from, (v) => { s.from = v; upd(); }); numIn(r, "Dosis total per 24 jam (fentanil TD: per jam)", s.dose, (v) => { s.dose = v; upd(); }, "", "200px"); sel("Ke", s.to, (v) => { s.to = v; upd(); });
	const out = c.createDiv(); seg(c, [["25", "Kurangi 25%"], ["50", "Kurangi 50%"], ["0", "Tanpa pengurangan"]], String(s.red) as "25" | "50" | "0", (v) => { s.red = +v; upd(); }, "Toleransi silang tidak lengkap");
	const upd = () => { out.empty(); hub.plugin.requestSave(); const f = MME.find((x) => x[0] === s.from)!, t = MME.find((x) => x[0] === s.to)!; const mme = s.dose * f[2]; const target = (mme / t[2]) * (1 - s.red / 100); result(out, { label: "Ekuivalen morfin oral", value: fmtN(mme, 0), unit: "MME/hari", sub: mme >= 90 ? "≥ 90 MME/hari: risiko overdosis tinggi — evaluasi ulang, sediakan nalokson" : mme >= 50 ? "≥ 50 MME/hari: hati-hati" : "", tone: mme >= 90 ? "red" : mme >= 50 ? "amber" : "blue" }); result(out, { label: `Dosis ${t[1]}`, value: fmtN(target, t[3] === "mcg/jam" ? 0 : 1), unit: t[3] === "mcg/jam" ? "mcg/jam (pilih plester terdekat ke bawah)" : `${t[3]}/24 jam — bagi sesuai interval`, tone: "green", big: true }); out.createDiv({ cls: "mp-k-muted", text: `Dosis penyelamat (breakthrough): 10–15% dosis harian opioid kerja singkat bila perlu. Tramadol maks 400 mg/hari. Metadon & buprenorfin tidak dihitung dengan faktor tetap — konsultasi.` }); };
	upd();
	md(el, `## Prinsip analgesia kanker (WHO 2018)
1. Oral, terjadwal (by the clock), sesuai individu :: Dosis rutin + dosis penyelamat; naikkan 25–50% bila butuh ≥ 3 dosis penyelamat/hari.
2. Mulai morfin oral :: Opioid-naïve: morfin kerja cepat 2,5–5 mg tiap 4 jam (lansia/ginjal: 2,5 mg tiap 6–8 jam).
3. Selalu resepkan laksatif :: Senna + laktulosa sejak awal opioid (konstipasi tidak toleran).
4. Antiemetik bila mual awal :: Haloperidol 0,5–1,5 mg malam atau metoklopramid 10 mg tiap 8 jam selama 5–7 hari.
5. Adjuvan :: Nyeri neuropatik: amitriptilin 10–25 mg malam / gabapentin; nyeri tulang: OAINS, radioterapi; kompresi saraf/TIK: deksametason.
!! Gangguan ginjal (eGFR < 30) :: Hindari morfin & kodein (metabolit menumpuk) — pilih fentanil atau dosis morfin dikurangi & interval diperpanjang dengan pemantauan.
## Gejala akhir hayat
| Gejala | Tata laksana |
| Nyeri | Lanjutkan opioid; ubah ke SK/infus kontinu bila tidak bisa menelan (oral : SK = 2 : 1) |
| Sesak | Morfin 2,5–5 mg SK tiap 4 jam bila perlu, kipas angin ke wajah, posisi duduk; O₂ hanya bila hipoksemia |
| Sekret napas ("death rattle") | Reposisi, hiosin butilbromida 20 mg SK tiap 4–6 jam; suction minimal |
| Gelisah terminal | Cari penyebab (retensi urin, nyeri); midazolam 2,5–5 mg SK; haloperidol 0,5–2 mg bila delirium |
| Mual/muntah | Haloperidol 0,5–1,5 mg SK, metoklopramid (bukan pada obstruksi total) |
| Mulut kering | Perawatan mulut tiap 1–2 jam, lip balm |
## Komunikasi paliatif
- Gunakan protokol SPIKES untuk kabar buruk: Setting, Perception, Invitation, Knowledge, Emotions, Strategy
- Diskusikan tujuan perawatan, preferensi tempat meninggal, dan perintah jangan resusitasi (DNR) sejak dini bersama keluarga
- Dukungan spiritual & budaya; rujuk tim paliatif rumah sakit bila tersedia`);
}

export function renderBisa(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "bisa", icon: "bug", title: "Gigitan ular & hewan", sub: "Identifikasi ular berbisa Indonesia, pertolongan pertama, 20WBCT, indikasi & dosis SABU, gigitan & sengatan hewan lain", color: "#65a30d", tabs: [["ular", "Gigitan ular", "bug", ULAR], ["hewan", "Hewan lain", "paw-print", HEWAN]], foot: "Pedoman WHO SEARO 2016 & Kemenkes. Pusat informasi keracunan BPOM: 1500533." }); }
export function renderCairan(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "cairan", icon: "test-tube", title: "Interpretasi cairan tubuh", sub: "Cairan pleura (kriteria Light), asites (SAAG), likuor serebrospinal, urinalisis, dan analisis sperma WHO 2021", color: "#0891b2", tabs: [["pleura", "Pleura & asites", "droplets", pleura], ["lcs", "LCS", "brain", LCS], ["urin", "Urin & sperma", "flask-conical", URIN]] }); }
export function renderSkor(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "skor", icon: "list-ordered", title: "Kalkulator skor klinis", sub: "GRACE, TIMI, HAS-BLED, CHA₂DS₂-VASc, SOFA, MELD-Na, Glasgow-Blatchford, sPESI, NIHSS — dengan interpretasi & tindak lanjut", color: "#4f46e5", tabs: [["skor", "Skor", "calculator", skor]], foot: "Skor membantu stratifikasi risiko, bukan pengganti penilaian klinis." }); }
export function renderAntikoag(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "antikoag", icon: "droplet", title: "Antikoagulan perioperatif", sub: "Kapan menghentikan & memulai warfarin, DOAC, antiplatelet; bridging; anestesi neuraksial; pembalikan darurat", color: "#b91c1c", tabs: [["ak", "Perioperatif", "calendar-x", antikoag]] }); }
export function renderPaliatif(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "paliatif", icon: "heart-handshake", title: "Opioid & paliatif", sub: "Kalkulator morfin ekuivalen & rotasi opioid, analgesia kanker WHO, gejala akhir hayat, komunikasi paliatif", color: "#7c3aed", tabs: [["op", "Opioid & paliatif", "repeat", opioid]] }); }
export const _g1 = { SCORES: SCORES_G, MME, DOAC };

/** MELD & MELD-Na (UNOS 2016). Dialisis ≥ 2× seminggu: kreatinin dianggap 4 mg/dL. */
export function meldNa(bil: number, inr: number, cre: number, natrium: number, hd: boolean): { meld: number; na: number } {
	const cl = (x: number) => Math.max(1, x); const cr = hd ? 4 : Math.min(4, cl(cre)); let meld = 3.78 * Math.log(cl(bil)) + 11.2 * Math.log(cl(inr)) + 9.57 * Math.log(cr) + 6.43; meld = Math.round(meld); const na = Math.min(137, Math.max(125, natrium));
	return { meld, na: meld > 11 ? Math.round(meld + 1.32 * (137 - na) - 0.033 * meld * (137 - na)) : meld };
}
