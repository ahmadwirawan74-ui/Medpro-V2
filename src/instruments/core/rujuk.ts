/**
 * Alat Pemeriksaan — rujukan. Aturan status sama dengan alat klinis: "isi" = isi dibuka dan dicocokkan, "bib" = identitas dan abstrak dikonfirmasi,
 * "belum" = belum dicocokkan daring. Tidak satu pun rujukan ini memvalidasi alat MedPro; semuanya menjelaskan metode asalnya.
 */
import { RUJUK, type Ref } from "../../ct/rujukan";
export const TINJAU_IP = "2026-12-24";
const b = (c: string, y: number, doi?: string, n?: string, url?: string): Ref => ({ c, y, doi, url: url ?? (doi ? `https://doi.org/${doi}` : undefined), st: "bib", n, tj: TINJAU_IP }), x = (c: string, y: number, n?: string, url?: string): Ref => ({ c, y, st: "belum", n, url });
export const RIP: Record<string, Ref> = {
	ipLevitt: x("Levitt H. Transformed up-down methods in psychoacoustics. J Acoust Soc Am 1971;49:467–77", 1971, "Dasar tangga 1 naik 2 turun (70,7% benar)", "https://doi.org/10.1121/1.1912375"),
	ipPelli: { ...b("Pelli DG, Bex P. Measuring contrast sensitivity. Vision Res 2013", 2013, undefined, "Kontras Weber untuk huruf, Michelson untuk kisi", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3744596") },
	ipPR: b("Pelli DG, Robson JG, Wilkins AJ. The design of a new letter chart for measuring contrast sensitivity. Clin Vision Sci 1988;2:187–99", 1988, undefined, "Langkah 0,15 log per tiga huruf; dibaca lewat petunjuk resmi kartu", "https://precision-vision.com/wp-content/uploads/2021/10/b2f0f8ad-pelli-robson-instructions.pdf"),
	ipVKS: b("Vingrys AJ, King-Smith PE. A quantitative scoring technique for panel tests of color vision. Invest Ophthalmol Vis Sci 1988;29:50–63", 1988, undefined, "Sudut kebingungan, indeks C, dan indeks S", "https://core.ac.uk/download/357311913.pdf"),
	ipPeri: x("Johnson CA, Wall M, Thompson HS. A history of perimetry and visual field testing. Optom Vis Sci 2011;88:E8–15", 2011),
	ipATS: b("Holmes JM, dkk. The Amblyopia Treatment Study visual acuity testing protocol. Arch Ophthalmol 2001;119:1345–53", 2001, "10.1001/archopht.119.9.1345", "HOTV tunggal dengan palang pengapit, usia 3–7 tahun"),
	ipIrest: b("Trauzettel-Klosinski S, Dietz K, IReST Study Group. Standardized assessment of reading performance: the new International Reading Speed Texts IReST. Invest Ophthalmol Vis Sci 2012;53:5452–61", 2012, "10.1167/iovs.11-8284", "Paragraf lebih andal daripada kalimat tunggal untuk pengukuran berulang"),
	ipTap: b("Shimoyama I, Ninchoji T, Uemura K. The finger-tapping test: a quantitative analysis. Arch Neurol 1990;47:681–4", 1990, "10.1001/archneur.1990.00530060095025"),
	ipSpi: b("Pullman SL. Spiral analysis: a new technique for measuring tremor with a digitizing tablet. Mov Disord 1998;13(Suppl 3):85–9", 1998, "10.1002/mds.870131315", "Metode asal memakai tablet pena; perhitungan MedPro lebih sederhana dan tidak sama"),
	ipRT: b("Woods DL, dkk. Factors influencing the latency of simple reaction time. Front Hum Neurosci 2015;9:131", 2015, "10.3389/fnhum.2015.00131", "Keterlambatan perangkat keras memengaruhi hasil"),
	ipBis: b("Schenkenberg T, Bradford DC, Ajax ET. Line bisection and unilateral visual neglect in patients with neurologic impairment. Neurology 1980;30:509–17", 1980, "10.1212/wnl.30.5.509"),
	ipCoC: b("Rorden C, Karnath HO. A simple measure of neglect severity. Neuropsychologia 2010;48:2758–63", 2010, "10.1016/j.neuropsychologia.2010.04.018", "Rumus pusat pencoretan (Center of Cancellation)"),
	ipGonio: b("Keogh JWL, dkk. Reliability and validity of clinically accessible smartphone applications to measure joint range of motion: a systematic review. PLoS One 2019;14:e0215806", 2019, "10.1371/journal.pone.0215806"),
	ipLuka: b("Jørgensen LB, dkk. Methods to assess area and volume of wounds: a systematic review. Int Wound J 2016;13:540–53", 2016, "10.1111/iwj.12472", "Planimetri digital termasuk cara yang paling akurat untuk luas"),
	ipRR: b("Karlen W, dkk. Improving the accuracy and efficiency of respiratory rate measurements in children using mobile devices. PLoS One 2014;9:e99266", 2014, "10.1371/journal.pone.0099266", "Median jarak antarketukan; anjuran baku tetap menghitung 60 detik"),
	ipATR: b("US Preventive Services Task Force. Screening for adolescent idiopathic scoliosis: recommendation statement", 2018, undefined, "Rotasi batang 5–7° sering dipakai sebagai ambang radiografi; Cobb ≥10° mendefinisikan skoliosis", "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/adolescent-idiopathic-scoliosis-screening"),
	ipCTR: b("Truszkiewicz K, Poręba R, Gać P. Radiological cardiothoracic ratio in evidence-based medicine. J Clin Med 2021;10:2016", 2021, "10.3390/jcm10092016", "CTR didefinisikan pada proyeksi PA; AP memperbesar bayangan jantung"),
	ipSway: b("Moe-Nilssen R, Helbostad JL. Trunk accelerometry as a measure of balance control during quiet standing. Gait Posture 2002;16:60–8", 2002, "10.1016/S0966-6362(01)00200-4"),
	ipMPT: b("Speyer R, dkk. Maximum phonation time: variability and reliability. J Voice 2010;24:281–4", 2010, "10.1016/j.jvoice.2008.10.004"),
	ipSZ: b("Eckel FC, Boone DR. The s/z ratio as an indicator of laryngeal pathology. J Speech Hear Disord 1981;46:147–9", 1981, "10.1044/jshd.4602.147", "Kelompok tanpa kelainan laring mendekati 1,0"),
	ipDDK: b("Kent RD, Kim Y, dkk. Oral and laryngeal diadochokinesis across the life span: a scoping review. J Speech Lang Hear Res 2022", 2022, "10.1044/2021_JSLHR-21-00396", "Laju berbeda menurut usia, bahasa, dan cara hitung"),
	ipJam: b("Davis R, Libon DJ, Au R, Pitman D, Penney DL. THink: inferring cognitive status from subtle behaviors. Proc AAAI 2014", 2014, undefined, "Rekaman goresan dan jeda pada gambar jam", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4825804"),
	ipTMT: b("Fellows RP, dkk. Multicomponent analysis of a digital Trail Making Test. Clin Neuropsychol 2017;31:154–67", 2017, undefined, "Waktu, jeda, dan angkat pena; versi digital tidak memakai norma kertas", "https://pmc.ncbi.nlm.nih.gov/articles/PMC5286906"),
	ipNPC: b("Scheiman M, dkk. Nearpoint of convergence: test procedure, target selection, and normative data. Optom Vis Sci 2003;80:214–25", 2003, undefined, "Pada dewasa: titik pecah 5 cm dan pulih 7 cm disarankan sebagai batas klinis", "https://researchdiscovery.drexel.edu/esploro/outputs/journalArticle/Nearpoint-of-convergence-test-procedure-target/991021900187404721"),
	ipISO: x("ISO/IEC 7810. Identification cards: physical characteristics (ID-1: 85,60 × 53,98 mm)", 2019),
	ipLCG: x("World Health Organization. WHO Labour Care Guide: user's manual", 2020, "Kontraksi dicatat sebagai jumlah per 10 menit dan lama dalam detik", "https://www.who.int/publications/i/item/9789240017566"),
};
Object.assign(RUJUK, RIP);
