/**
 * MedPro 1.3 — Pasien virtual: kasus bercabang dengan monitor hidup (EKG, pleth, angka). Setiap tindakan memakan waktu
 * simulasi dan mengubah fisiologi; tanpa tindakan yang tepat pasien memburuk. Diakhiri debriefing & skor.
 */
import type { HubView } from "./hub-view";
import { rnOsceBox } from "./rn/ui";
import { alertBox, btn, bullets, card, empty, fmtN, note, pageHead, store } from "./kit";
import { play } from "./sound";
import { tabs } from "./f9/dasar";
import { setTab, tabOf } from "./f9/galeri";
import { renderVirtual } from "./f9/virtual";

type K = "hr" | "sbp" | "dbp" | "rr" | "spo2" | "gcs" | "temp" | "gds";
type Vit = Record<K, number>;
type Rhythm = "sinus" | "vf" | "asys" | "af";
interface Act { id: string; l: string; cat: string; fx?: Partial<Vit>; slow?: Partial<Vit>; key?: boolean; by?: number; bad?: string; res?: string; need?: string[]; min?: number; rhythm?: Rhythm; once?: boolean }
interface Case { id: string; t: string; icon: string; sub: string; story: string; init: Vit; drift: Partial<Vit>; rhythm?: Rhythm; acts: Act[]; win: (v: Vit, done: Set<string>, st: Sim) => boolean; lose: (v: Vit) => string | ""; points: string[] }
interface Sim { cid: string; t: number; v: Vit; done: Set<string>; times: Record<string, number>; last: Record<string, number>; log: { t: number; s: string; tone?: string }[]; drift: Partial<Vit>; tx: Partial<Vit>; rhythm: Rhythm; end: "" | "win" | "lose"; why: string; shocks: number; bad: string[]; ok: number; gdsSeen?: number }

const V = (hr: number, sbp: number, dbp: number, rr: number, spo2: number, gcs: number, temp: number, gds: number): Vit => ({ hr, sbp, dbp, rr, spo2, gcs, temp, gds });
const mapOf = (v: Vit) => (v.sbp + 2 * v.dbp) / 3;
export const CASES: Case[] = [
	{ id: "anafilaksis", t: "Syok anafilaktik", icon: "🐝", sub: "IGD Puskesmas · 10 menit setelah suntikan antibiotik", story: "Perempuan 32 th, 60 kg. Gatal seluruh tubuh, bibir bengkak, sesak, pusing hampir pingsan 10 menit setelah injeksi seftriakson.", init: V(132, 72, 40, 28, 89, 14, 36.8, 110), drift: { sbp: -3, dbp: -2, spo2: -1, hr: 2 },
		acts: [
			{ id: "stop", l: "Hentikan obat pemicu", cat: "Awal", key: true, by: 2, once: true },
			{ id: "help", l: "Panggil bantuan", cat: "Awal", once: true },
			{ id: "epi", l: "Epinefrin 0,5 mg IM paha anterolateral", cat: "Obat", fx: { sbp: 28, dbp: 16, spo2: 4, hr: -8 }, slow: { sbp: 2.2, dbp: 1.4, spo2: 0.8 }, key: true, by: 3 },
			{ id: "epiiv", l: "Epinefrin 1 mg IV bolus", cat: "Obat", fx: { hr: 45, sbp: 70 }, bad: "Bolus IV 1 mg pada pasien bernadi berbahaya (aritmia, krisis hipertensi) — gunakan IM atau titrasi IV encer oleh ahli." },
			{ id: "o2", l: "Oksigen masker NRM 15 L/mnt", cat: "Jalan napas", fx: { spo2: 4 }, slow: { spo2: 0.5 }, key: true, once: true },
			{ id: "baring", l: "Baringkan, tungkai diangkat", cat: "Awal", fx: { sbp: 6, dbp: 3 }, once: true },
			{ id: "duduk", l: "Dudukkan pasien", cat: "Awal", fx: { sbp: -12, dbp: -8 }, bad: "Posisi duduk/berdiri pada anafilaksis dengan hipotensi bisa memicu henti jantung (empty ventricle)." },
			{ id: "iv", l: "Pasang infus + NaCl 0,9% 1 L cepat", cat: "Sirkulasi", fx: { sbp: 10, dbp: 6, hr: -6 }, slow: { sbp: 0.8 }, key: true, min: 2, once: true },
			{ id: "ah", l: "Difenhidramin 25 mg IV", cat: "Obat", res: "Gatal berkurang — antihistamin tidak mengatasi syok/obstruksi jalan napas.", once: true },
			{ id: "ster", l: "Deksametason/metilprednisolon IV", cat: "Obat", res: "Efek baru beberapa jam; bukan terapi utama.", once: true },
			{ id: "salb", l: "Nebulisasi salbutamol", cat: "Jalan napas", fx: { spo2: 2, rr: -2 }, once: true },
		],
		win: (v, d) => d.has("epi") && d.has("iv") && v.sbp >= 95 && v.spo2 >= 94, lose: (v) => (v.sbp < 50 ? "Henti jantung akibat syok berkepanjangan." : v.spo2 < 72 ? "Hipoksia berat — edema jalan napas." : ""),
		points: ["Epinefrin IM 0,01 mg/kg (maks 0,5 mg) adalah obat utama — berikan segera, ulangi tiap 5 menit bila perlu.", "Baringkan dengan tungkai diangkat; jangan didudukkan bila hipotensi.", "Cairan kristaloid 20 mL/kg bila syok.", "Antihistamin & steroid hanya tambahan.", "Observasi ≥ 6–12 jam (reaksi bifasik)."] },
	{ id: "tension", t: "Tension pneumotoraks", icon: "🫁", sub: "Korban kecelakaan motor · IGD", story: "Laki-laki 25 th jatuh dari motor. Sesak berat, dada kanan tertinggal, trakea bergeser ke kiri, vena leher distensi, perkusi hipersonor kanan, suara napas kanan hilang.", init: V(138, 78, 50, 36, 82, 13, 36.5, 120), drift: { sbp: -4, dbp: -3, spo2: -1.5, hr: 3, gcs: -0.15 },
		acts: [
			{ id: "o2", l: "Oksigen NRM 15 L/mnt", cat: "Jalan napas", fx: { spo2: 3 }, key: true, once: true },
			{ id: "needle", l: "Dekompresi jarum ICS 4–5 aksila anterior kanan", cat: "Tindakan", fx: { sbp: 38, dbp: 22, spo2: 10, hr: -25, rr: -10 }, slow: { sbp: 4, dbp: 3, spo2: 1.5, hr: -3, gcs: 0.2 }, key: true, by: 4, once: true },
			{ id: "wsd", l: "Pasang WSD (selang dada)", cat: "Tindakan", need: ["needle"], fx: { spo2: 3 }, key: true, min: 4, once: true, res: "WSD terpasang, undulasi (+), gelembung udara (+)." },
			{ id: "rontgen", l: "Tunggu foto toraks dulu", cat: "Diagnostik", min: 5, bad: "Tension pneumotoraks adalah diagnosis KLINIS — jangan tunda dekompresi untuk menunggu rontgen." },
			{ id: "intub", l: "Intubasi & ventilasi tekanan positif", cat: "Jalan napas", fx: { sbp: -20, dbp: -12, spo2: -4 }, bad: "Ventilasi tekanan positif sebelum dekompresi memperburuk tension pneumotoraks." },
			{ id: "iv", l: "2 jalur IV besar + kristaloid", cat: "Sirkulasi", fx: { sbp: 6 }, min: 2, once: true },
			{ id: "efast", l: "eFAST", cat: "Diagnostik", res: "Lung sliding kanan (−), lung point (+). FAST abdomen negatif.", once: true },
		],
		win: (v, d) => d.has("needle") && d.has("wsd") && v.sbp >= 95 && v.spo2 >= 93, lose: (v) => (v.sbp < 45 ? "Henti jantung PEA akibat obstruksi aliran balik vena." : v.spo2 < 65 ? "Hipoksia berat." : ""),
		points: ["Diagnosis klinis: distres, hipotensi, deviasi trakea, distensi vena leher, hipersonor & suara napas hilang unilateral.", "Dekompresi segera: ICS 4–5 linea aksila anterior/midaksila (dewasa) atau ICS 2 midklavikula; jarum ≥ 5 cm.", "Lanjutkan dengan WSD.", "Jangan tunda untuk rontgen; hindari ventilasi tekanan positif sebelum dekompresi."] },
	{ id: "hipogli", t: "Penurunan kesadaran pada diabetes", icon: "🍬", sub: "Kunjungan rumah · pulau tanpa RS", story: "Laki-laki 62 th, pengguna glibenklamid & insulin, ditemukan keluarga sulit dibangunkan, berkeringat dingin, belum makan sejak pagi.", init: V(112, 138, 84, 18, 97, 8, 36.4, 34), drift: { gcs: -0.2, gds: -0.6 },
		acts: [
			{ id: "gds", l: "Periksa gula darah kapiler", cat: "Diagnostik", key: true, by: 3, res: "GDS 34 mg/dL.", once: true },
			{ id: "d40", l: "Dekstrosa 40% 2 flakon (50 mL) IV", cat: "Obat", need: ["iv"], fx: { gds: 110, gcs: 6, hr: -10 }, slow: { gds: -1.2 }, key: true, once: false },
			{ id: "d10", l: "Dekstrosa 10% rumatan", cat: "Obat", need: ["iv"], slow: { gds: 1.5 }, key: true, once: true },
			{ id: "iv", l: "Pasang akses IV", cat: "Sirkulasi", min: 2, once: true },
			{ id: "oral", l: "Gula/teh manis lewat mulut", cat: "Obat", fx: { spo2: -10 }, bad: "Jangan beri makanan/minuman oral pada pasien tidak sadar — risiko aspirasi. Beri dekstrosa IV (atau glukagon IM bila tidak ada akses)." },
			{ id: "glukagon", l: "Glukagon 1 mg IM", cat: "Obat", fx: { gds: 60, gcs: 4 }, res: "Kurang efektif pada hipoglikemia akibat sulfonilurea & cadangan glikogen rendah.", once: true },
			{ id: "insulin", l: "Insulin kerja cepat", cat: "Obat", fx: { gds: -25, gcs: -2 }, bad: "Insulin pada hipoglikemia memperberat kondisi." },
			{ id: "cek", l: "Cek ulang GDS 15 menit", cat: "Diagnostik", need: ["d40"], key: true, res: "", once: false },
		],
		win: (v, d) => d.has("d40") && d.has("d10") && d.has("cek") && v.gcs >= 14 && v.gds >= 90, lose: (v) => (v.gcs < 4 ? "Kejang & cedera otak akibat neuroglikopenia berkepanjangan." : ""),
		points: ["Selalu cek gula darah pada penurunan kesadaran.", "Dewasa: dekstrosa 40% 50 mL IV (atau D10% 150–250 mL), lalu rumatan D10%.", "Hipoglikemia karena sulfonilurea sering berulang — observasi ≥ 24 jam, rumatan dekstrosa, rujuk.", "Jangan beri asupan oral pada pasien tidak sadar."] },
	{ id: "hpp", t: "Perdarahan pascapersalinan", icon: "🩸", sub: "Polindes · 20 menit setelah bayi lahir", story: "P2A0, bayi lahir spontan 20 menit lalu, plasenta lahir lengkap. Perdarahan banyak terus, uterus teraba lembek setinggi pusat. Perkiraan darah 1000 mL.", init: V(126, 84, 52, 24, 97, 15, 36.6, 100), drift: { sbp: -2.6, dbp: -1.6, hr: 2.5, gcs: -0.08 },
		acts: [
			{ id: "help", l: "Panggil bantuan & siapkan rujukan", cat: "Awal", key: true, once: true },
			{ id: "masase", l: "Masase fundus uteri", cat: "Tindakan", slow: { sbp: 0.8, hr: -0.6 }, key: true, by: 3, once: true },
			{ id: "oksi", l: "Oksitosin 10 IU IM / 20–40 IU dalam 1 L kristaloid", cat: "Obat", slow: { sbp: 1.6, dbp: 1, hr: -1.2 }, key: true, by: 4, once: true },
			{ id: "iv", l: "2 jalur IV + RL/NaCl cepat", cat: "Sirkulasi", fx: { sbp: 12, dbp: 6, hr: -8 }, key: true, min: 2, once: true },
			{ id: "txa", l: "Asam traneksamat 1 g IV (10 menit)", cat: "Obat", slow: { sbp: 0.6 }, key: true, by: 15, once: true },
			{ id: "kateter", l: "Kosongkan kandung kemih (kateter)", cat: "Tindakan", slow: { sbp: 0.3 }, once: true },
			{ id: "kbi", l: "Kompresi bimanual interna", cat: "Tindakan", need: ["oksi"], slow: { sbp: 1.2, hr: -1 }, once: true },
			{ id: "miso", l: "Misoprostol 800 µg sublingual", cat: "Obat", slow: { sbp: 0.5 }, once: true },
			{ id: "ergo", l: "Metilergometrin 0,2 mg IM", cat: "Obat", slow: { sbp: 0.8 }, res: "Hati-hati: kontraindikasi pada hipertensi/preeklampsia.", once: true },
			{ id: "tunggu", l: "Tunggu, observasi 15 menit", cat: "Lainnya", min: 5, bad: "HPP adalah gawat darurat — setiap menit menunggu menambah kehilangan darah." },
		],
		win: (v, d) => ["masase", "oksi", "iv", "txa"].every((x) => d.has(x)) && v.sbp >= 95 && v.hr <= 105, lose: (v) => (v.sbp < 55 ? "Syok hemoragik berat — henti jantung." : ""),
		points: ["Ingat 4T: Tonus (paling sering), Trauma, Tissue (sisa plasenta), Thrombin.", "Atonia: masase uterus + uterotonika (oksitosin pilihan pertama), kosongkan kandung kemih, KBI/KBE.", "Asam traneksamat 1 g IV sesegera mungkin (≤ 3 jam sejak lahir), ulangi bila masih berdarah setelah 30 menit.", "Resusitasi cairan & rujuk dini dengan pendampingan."] },
	{ id: "vf", t: "Henti jantung VF", icon: "⚡", sub: "Ruang tunggu · pasien kolaps", story: "Laki-laki 58 th tiba-tiba kolaps di ruang tunggu, tidak berespons, tidak bernapas normal, nadi karotis tidak teraba. AED/defibrilator tersedia.", init: V(0, 0, 0, 0, 60, 3, 36.6, 140), drift: { spo2: -2, gcs: 0 }, rhythm: "vf",
		acts: [
			{ id: "rjp", l: "Mulai RJP 30:2 (100–120/mnt, dalam 5–6 cm)", cat: "RJP", slow: { spo2: 1.6 }, key: true, by: 1, once: true },
			{ id: "pad", l: "Pasang pad defibrilator, analisis irama", cat: "RJP", res: "Irama: fibrilasi ventrikel.", key: true, once: true },
			{ id: "shock", l: "Kejut 200 J bifasik → lanjut RJP 2 menit", cat: "RJP", need: ["pad"], key: true, min: 2 },
			{ id: "epi", l: "Epinefrin 1 mg IV/IO (setelah kejut ke-2)", cat: "Obat", key: true, need: ["shock"] },
			{ id: "amio", l: "Amiodaron 300 mg IV (setelah kejut ke-3)", cat: "Obat", key: true, need: ["shock"], once: true },
			{ id: "nadi", l: "Hentikan RJP untuk cek nadi 30 detik", cat: "RJP", fx: { spo2: -8 }, bad: "Jeda kompresi > 10 detik menurunkan perfusi koroner & otak. Cek irama/nadi singkat saat jeda 2 menit." },
			{ id: "intub", l: "Intubasi segera sebelum kejut", cat: "Jalan napas", min: 3, bad: "Defibrilasi dini & RJP berkualitas lebih penting daripada intubasi pada VF." },
		],
		win: (_v, d, st) => st.rhythm === "sinus" && d.has("rjp"), lose: (v) => (v.spo2 < 20 ? "Tidak tercapai ROSC — waktu tanpa perfusi terlalu lama." : ""),
		points: ["Kenali henti jantung → panggil bantuan → RJP berkualitas segera.", "VF/VT tanpa nadi: kejut sesegera mungkin, lanjut RJP 2 menit tiap siklus.", "Epinefrin 1 mg setelah kejut ke-2, ulangi tiap 3–5 menit; amiodaron 300 mg setelah kejut ke-3 (150 mg setelah ke-5).", "Minimalkan jeda kompresi; cari & tangani 5H 5T."] },
	{ id: "dbd", t: "Sindrom syok dengue", icon: "🦟", sub: "Puskesmas rawat inap · demam hari ke-5", story: "Anak 9 th, 25 kg, demam hari ke-5, kini suhu turun, muntah, nyeri perut, gelisah, akral dingin, CRT 3 detik. Ht 48% (sebelumnya 38%), trombosit 45.000.", init: V(138, 90, 76, 28, 97, 15, 36.2, 95), drift: { sbp: -1.4, dbp: -0.4, hr: 1.5, gcs: -0.04 },
		acts: [
			{ id: "o2", l: "Oksigen 2–4 L/mnt", cat: "Jalan napas", once: true },
			{ id: "kr10", l: "Kristaloid 10 mL/kg/jam (250 mL/jam)", cat: "Sirkulasi", fx: { sbp: 6, hr: -6 }, slow: { sbp: 1.6, dbp: 0.4, hr: -1.6 }, key: true, by: 5, once: true },
			{ id: "bolus20", l: "Bolus kristaloid 20 mL/kg dalam 15 menit", cat: "Sirkulasi", fx: { sbp: 10, hr: -10 }, res: "Untuk syok berat (TD tak terukur/nadi tak teraba). Pada syok terkompensasi mulai 10–20 mL/kg/jam.", once: true },
			{ id: "ht", l: "Periksa ulang hematokrit", cat: "Diagnostik", key: true, need: ["kr10"], res: "Ht turun ke 41% setelah cairan — tanda perbaikan.", once: true },
			{ id: "turun", l: "Turunkan bertahap 7 → 5 → 3 mL/kg/jam sesuai klinis", cat: "Sirkulasi", need: ["ht"], slow: { sbp: 0.4 }, key: true, once: true },
			{ id: "trombo", l: "Transfusi trombosit profilaksis", cat: "Obat", bad: "Transfusi trombosit profilaksis tidak dianjurkan pada DBD tanpa perdarahan masif." },
			{ id: "cairanbanyak", l: "Pertahankan 10 mL/kg/jam selama 24 jam", cat: "Sirkulasi", fx: { rr: 8, spo2: -5 }, bad: "Cairan berlebihan setelah stabil → kebocoran ke pleura/abdomen (sesak, asites). Turunkan bertahap." },
			{ id: "urin", l: "Pantau urin (kateter/ukur) ≥ 1 mL/kg/jam", cat: "Diagnostik", key: true, once: true },
		],
		win: (v, d) => ["kr10", "ht", "turun", "urin"].every((x) => d.has(x)) && v.hr <= 115 && v.sbp >= 95, lose: (v) => (v.sbp < 70 ? "Syok dekompensasi berkepanjangan." : v.spo2 < 85 ? "Kelebihan cairan dengan efusi pleura & gagal napas." : ""),
		points: ["Fase kritis saat demam turun (hari 3–7).", "Syok terkompensasi: kristaloid 10–20 mL/kg/jam, nilai ulang klinis & Ht, turunkan bertahap.", "Pantau urin, TTV, Ht berkala — waspadai kelebihan cairan.", "Transfusi trombosit hanya untuk perdarahan bermakna."] },
];

const sst = (hub: HubView) => store<{ best: Record<string, number>; runs: number }>(hub, "vpasien", () => ({ best: {}, runs: 0 }));
let SIM: Sim | null = null;
const caseOf = (id: string) => CASES.find((c) => c.id === id)!;
const newSim = (c: Case): Sim => ({ cid: c.id, t: 0, v: { ...c.init }, done: new Set(), times: {}, last: {}, log: [], drift: { ...c.drift }, tx: {}, rhythm: c.rhythm ?? "sinus", end: "", why: "", shocks: 0, bad: [], ok: 0 });
const LIM: Record<K, [number, number]> = { hr: [0, 220], sbp: [0, 240], dbp: [0, 150], rr: [0, 60], spo2: [0, 100], gcs: [3, 15], temp: [30, 42], gds: [10, 700] };

/** 2.1: rentang normal (target terapi), batas laju efek terapi per menit, dan kopling sistolik–diastolik. */
const NORM: Record<K, [number, number]> = { hr: [60, 100], sbp: [100, 135], dbp: [60, 85], rr: [12, 20], spo2: [94, 99], gcs: [15, 15], temp: [36.5, 37.5], gds: [80, 180] };
const TXMAX: Record<K, number> = { hr: 6, sbp: 5, dbp: 3, rr: 2, spo2: 1.5, gcs: 0.6, temp: 0.2, gds: 40 };
function couple(v: Vit) { if (v.sbp > 30) v.dbp = Math.max(v.sbp * 0.4, Math.min(v.dbp, v.sbp - 15)); for (const k of Object.keys(LIM) as K[]) v[k] = Math.max(LIM[k][0], Math.min(LIM[k][1], v[k])); }
function apply(v: Vit, d: Partial<Vit>, k = 1) { for (const key of Object.keys(d) as K[]) v[key] = Math.max(LIM[key][0], Math.min(LIM[key][1], v[key] + (d[key] ?? 0) * k)); couple(v); }
/** Efek obat langsung: penuh bila tanda vital abnormal, diredam (30%) bila sudah dalam rentang normal → tidak melambung tanpa batas. */
function applyFx(v: Vit, d: Partial<Vit>) { for (const key of Object.keys(d) as K[]) { const x = d[key] ?? 0; const [lo, hi] = NORM[key]; const inN = v[key] >= lo && v[key] <= hi; const toward = (x > 0 && v[key] < lo) || (x < 0 && v[key] > hi); v[key] += x * (toward || !inN ? 1 : 0.3); } couple(v); }
/** Efek terapi lambat bergerak MENUJU rentang normal dan berhenti di batasnya; perburukan kasus (drift) tetap berjalan. */
function stepVit(v: Vit, base: Partial<Vit>, tx: Partial<Vit>) {
	for (const k of Object.keys(NORM) as K[]) {
		const b = base[k] ?? 0, t = Math.max(-TXMAX[k], Math.min(TXMAX[k], tx[k] ?? 0)); const [lo, hi] = NORM[k];
		const nb = v[k] + b; let nv = nb + t;
		if (t > 0) nv = Math.min(nv, Math.max(hi, nb)); else if (t < 0) nv = Math.max(nv, Math.min(lo, nb));
		v[k] = nv;
	}
	couple(v);
}
const stable = (v: Vit) => v.hr >= 50 && v.hr <= 120 && v.sbp >= 90 && v.sbp <= 165 && v.spo2 >= 92 && v.rr >= 10 && v.rr <= 28;
function tick(st: Sim, minutes: number) {
	const c = caseOf(st.cid);
	for (let i = 0; i < minutes && !st.end; i++) {
		st.t++;
		if (st.rhythm === "sinus" || st.rhythm === "af") stepVit(st.v, st.drift, st.tx);
		else apply(st.v, { spo2: st.drift.spo2 ?? -2 });
		const lose = c.lose(st.v) || (st.v.hr >= 200 && (st.rhythm === "sinus" || st.rhythm === "af") ? "Takiaritmia berat (nadi ≥ 200) — kemungkinan akibat obat/dosis berlebihan." : st.v.sbp >= 220 ? "Krisis hipertensi iatrogenik (sistolik ≥ 220)." : ""); if (lose) { st.end = "lose"; st.why = lose; play("wrong"); }
		else if (c.win(st.v, st.done, st) && stable(st.v)) { st.ok++; if (st.ok >= 2) { st.end = "win"; play("chime"); } }
		else st.ok = 0;
	}
}
function act(hub: HubView, a: Act) {
	const st = SIM!; const c = caseOf(st.cid);
	if (a.need && !a.need.every((n) => st.done.has(n))) { st.log.push({ t: st.t, s: `Belum bisa: ${a.l} (perlu ${a.need.map((n) => c.acts.find((x) => x.id === n)?.l).join(", ")})`, tone: "amber" }); hub.renderPage(); return; }
	if (a.once && st.done.has(a.id)) return;
	// 2.1: pengulangan obat terlalu cepat (< 5 menit) tidak menambah efek dan dicatat sebagai kesalahan dosis
	const again = st.last[a.id] !== undefined && st.t - st.last[a.id] < 5 && (a.fx || a.slow) && a.cat === "Obat";
	st.done.add(a.id); st.times[a.id] ??= st.t; st.last[a.id] = st.t;
	if (again) { const why = `${a.l} diulang terlalu cepat (T+${st.t}, sebelumnya T+${st.times[a.id]}) — risiko overdosis, tidak menambah efek.`; st.bad.push(why); st.log.push({ t: st.t, s: `✗ ${why}`, tone: "red" }); play("wrong"); tick(st, 1); hub.renderPage(); return; }
	if (a.fx) applyFx(st.v, a.fx);
	if (a.slow) for (const k of Object.keys(a.slow) as K[]) st.tx[k] = (st.tx[k] ?? 0) + (a.slow[k] ?? 0);
	let msg = a.l; let res = a.res;
	if (st.cid === "vf") {
		if (a.id === "shock") { st.shocks++; msg += ` (kejut ke-${st.shocks})`; if (st.shocks >= 2 && st.done.has("rjp") && (st.done.has("epi") || st.shocks >= 3)) { st.rhythm = "sinus"; st.v = V(96, 102, 64, 14, 93, 7, 36.6, 150); st.drift = { spo2: 0.4 }; msg += " → ROSC! Irama sinus, nadi teraba."; } }
		if (a.id === "epi" && st.shocks < 2) msg += " (terlalu dini — idealnya setelah kejut ke-2)";
		if (a.id === "amio" && st.shocks < 3) msg += " (idealnya setelah kejut ke-3)";
	}
	if (a.id === "cek" && st.cid === "hipogli") { res = `GDS ${Math.round(st.v.gds)} mg/dL.`; st.gdsSeen = st.t; }
	if (a.bad) { st.bad.push(a.bad); st.log.push({ t: st.t, s: `✗ ${msg} — ${a.bad}`, tone: "red" }); play("wrong"); }
	else st.log.push({ t: st.t, s: `${msg}${res ? " — " + res : ""}`, tone: a.key ? "green" : "" });
	tick(st, a.min ?? 1);
	hub.renderPage();
}

export function renderVPasien(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	pageHead(el, { icon: "monitor-dot", title: "Pasien virtual", sub: "Kasus bercabang dengan monitor hidup — tindakan tepat memperbaiki tanda vital, kesalahan atau menunggu memperburuk pasien", color: "#be123c" });
	if (!SIM) { const t9 = tabOf(hub, "mvpasien", "gawat"); tabs(el, [{ id: "bebas", label: "Tanpa batas", icon: "pasien" }, { id: "gawat", label: "Kasus gawat", icon: "monitor" }], t9, (v) => { setTab(hub, "mvpasien", v); hub.renderPage(); }); if (t9 === "bebas") return renderVirtual(hub, el); return picker(hub, el); }
	const st = SIM; const c = caseOf(st.cid);
	const top = el.createDiv("mp-k-row");
	btn(top, "Keluar", "arrow-left", () => { SIM = null; hub.renderPage(); }, "ghost");
	top.createDiv({ cls: "mp-grow mp-strong", text: st.end ? `${c.icon} ${c.t}` : `🩺 Kasus ${CASES.indexOf(c) + 1} · ${c.sub}` });
	top.createDiv({ cls: "mp-vp-clock", text: `T+${st.t} mnt` });
	monitor(el, st);
	if (st.end) return debrief(hub, el, st, c);
	el.createDiv({ cls: "mp-vp-story", text: c.story });
	const cats = [...new Set(c.acts.map((a) => a.cat))];
	const g = el.createDiv("mp-vp-acts");
	for (const cat of cats) {
		const col = g.createDiv("mp-vp-cat"); col.createDiv({ cls: "mp-k-h4", text: cat });
		for (const a of c.acts.filter((x) => x.cat === cat)) { const b = col.createEl("button", { cls: "mp-vp-act" + (st.done.has(a.id) ? " is-done" : ""), text: a.l }); b.disabled = !!a.once && st.done.has(a.id); b.onclick = () => act(hub, a); }
	}
	const w = el.createDiv("mp-k-row");
	btn(w, "Tunggu 1 menit", "clock", () => { tick(st, 1); hub.renderPage(); }, "ghost");
	const lg = card(el, { title: "Catatan tindakan", icon: "list" });
	for (const x of st.log.slice().reverse().slice(0, 12)) lg.createDiv({ cls: "mp-vp-log" + (x.tone ? " is-" + x.tone : ""), text: `T+${x.t}  ${x.s}` });
}
function picker(hub: HubView, el: HTMLElement) {
	const s = sst(hub);
	const g = el.createDiv("mp-vp-cases");
	for (const [i, c] of CASES.entries()) {
		const b = g.createEl("button", { cls: "mp-vp-case" });
		const seen = s.best[c.id] !== undefined;
		b.createDiv({ cls: "mp-vp-case-ic", text: seen ? c.icon : "🩺" }); b.createDiv({ cls: "mp-strong", text: seen ? c.t : `Kasus ${i + 1}` }); b.createDiv({ cls: "mp-k-muted", text: c.sub });
		b.createDiv({ cls: "mp-k-muted", text: c.story.split(". ").slice(0, 2).join(". ").slice(0, 140) + "…" });
		if (s.best[c.id] !== undefined) b.createDiv({ cls: "mp-vp-best", text: `Skor terbaik ${s.best[c.id]}` });
		b.onclick = () => { SIM = newSim(c); s.runs++; hub.plugin.requestSave(); hub.renderPage(); };
	}
	note(el, "Simulasi edukasi dengan fisiologi disederhanakan — bukan pedoman dosis. Waktu simulasi berjalan per tindakan (sebagian tindakan memakan beberapa menit).", "slate");
	if (!CASES.length) empty(el, "monitor", "Belum ada kasus", "");
}
function monitor(el: HTMLElement, st: Sim) {
	const m = el.createDiv("mp-vp-mon");
	const cv = m.createEl("canvas", { cls: "mp-vp-cv" }); cv.width = 760; cv.height = 200;
	const nums = m.createDiv("mp-vp-nums");
	const v = st.v; const alive = st.rhythm === "sinus" || st.rhythm === "af";
	const cell = (k: string, val: string, cls: string, bad: boolean, unit = "") => { const d = nums.createDiv("mp-vp-n " + cls + (bad ? " is-alarm" : "")); d.createDiv({ cls: "mp-vp-nk", text: k }); d.createDiv({ cls: "mp-vp-nv", text: val }); if (unit) d.createDiv({ cls: "mp-vp-nu", text: unit }); };
	cell("HR", alive ? fmtN(v.hr, 0) : st.rhythm === "vf" ? "VF" : "---", "is-hr", !alive || v.hr > 130 || v.hr < 50, "x/mnt");
	cell("SpO₂", fmtN(v.spo2, 0), "is-sp", v.spo2 < 92, "%");
	cell("TD", alive ? `${fmtN(v.sbp, 0)}/${fmtN(v.dbp, 0)}` : "--/--", "is-bp", !alive || v.sbp < 90, `MAP ${alive ? fmtN(mapOf(v), 0) : "--"}`);
	cell("RR", alive ? fmtN(v.rr, 0) : "0", "is-rr", v.rr > 28 || v.rr < 10, "x/mnt");
	cell("GCS", fmtN(Math.round(v.gcs), 0), "is-gc", v.gcs < 13);
	if (st.cid === "hipogli" || st.cid === "dbd") cell(st.cid === "dbd" ? "Suhu" : "GDS", st.cid === "dbd" ? fmtN(v.temp, 1) : st.done.has("gds") || st.done.has("cek") ? fmtN(v.gds, 0) : "?", "is-gd", st.cid === "hipogli" && v.gds < 70);
	const g = cv.getContext("2d")!; let x = 0; let t0 = performance.now(); let lastY = 60, lastP = 160;
	const ecg = (t: number) => {
		if (st.rhythm === "vf") return Math.sin(t * 31) * 18 + Math.sin(t * 17 + 1) * 12 + Math.sin(t * 7) * 6;
		if (st.rhythm === "asys") return Math.sin(t * 3) * 1.5;
		const per = 60 / Math.max(30, v.hr); const ph = (t % per) / per;
		const gs = (c: number, w: number, a: number) => a * Math.exp(-Math.pow((ph - c) / w, 2));
		return gs(0.12, 0.025, 6) - gs(0.2, 0.008, 6) + gs(0.22, 0.01, 48) - gs(0.245, 0.01, 12) + gs(0.45, 0.05, 11);
	};
	const pleth = (t: number) => { if (!alive) return 0; const per = 60 / Math.max(30, v.hr); const ph = (t % per) / per; return 26 * Math.exp(-Math.pow((ph - 0.3) / 0.12, 2)) + 10 * Math.exp(-Math.pow((ph - 0.55) / 0.08, 2)); };
	g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height);
	const draw = () => {
		if (!cv.isConnected) return;
		const now = performance.now(); const dt = (now - t0) / 1000; t0 = now;
		const px = Math.max(1, Math.round(dt * 150));
		for (let i = 0; i < px; i++) {
			const t = now / 1000 + i / 150;
			g.fillStyle = "#000"; g.fillRect(x, 0, 10, cv.height);
			const y = 70 - ecg(t); const p = 170 - pleth(t);
			g.strokeStyle = "#22c55e"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 1, lastY); g.lineTo(x, y); g.stroke();
			g.strokeStyle = "#22d3ee"; g.beginPath(); g.moveTo(x - 1, lastP); g.lineTo(x, p); g.stroke();
			lastY = y; lastP = p; x = (x + 1) % cv.width; if (x === 0) { lastY = y; lastP = p; }
		}
		window.requestAnimationFrame(draw);
	};
	window.requestAnimationFrame(draw);
}
function debrief(hub: HubView, el: HTMLElement, st: Sim, c: Case) {
	const keys = c.acts.filter((a) => a.key);
	const got = keys.filter((a) => st.done.has(a.id));
	const late = got.filter((a) => a.by !== undefined && st.times[a.id] > a.by!);
	const score = Math.max(0, Math.round((got.length / keys.length) * 70 + (st.end === "win" ? 30 : 0) - late.length * 5 - st.bad.length * 10));
	const s = sst(hub); s.best[c.id] = Math.max(s.best[c.id] ?? 0, score); hub.plugin.requestSave();
	alertBox(el, st.end === "win" ? "green" : "red", st.end === "win" ? `Pasien stabil dalam ${st.t} menit simulasi — skor ${score}` : `Pasien memburuk: ${st.why} — skor ${score}`, [`Tindakan kunci: ${got.length}/${keys.length}`, late.length ? `Terlambat: ${late.map((a) => `${a.l} (T+${st.times[a.id]}, target ≤ ${a.by})`).join("; ")}` : "", st.bad.length ? `Tindakan berbahaya: ${st.bad.length}` : ""].filter(Boolean));
	const k = card(el, { title: "Daftar tindakan kunci", icon: "list-checks" });
	for (const a of keys) k.createDiv({ cls: "mp-vp-key" + (st.done.has(a.id) ? " is-ok" : ""), text: `${st.done.has(a.id) ? "✓" : "✗"} ${a.l}${st.done.has(a.id) ? ` — T+${st.times[a.id]}` : ""}` });
	if (st.bad.length) alertBox(el, "amber", "Pelajaran dari kesalahan", st.bad);
	const p = card(el, { title: "Poin pembelajaran", icon: "graduation-cap" }); bullets(p, c.points);
	rnOsceBox(hub, el, [c.t, ...c.t.split(/\s+/).filter((w) => w.length >= 6)], "Catatan OSCE/kegawatanmu terkait kasus ini");
	const r = el.createDiv("mp-k-row");
	btn(r, "Ulangi kasus", "rotate-ccw", () => { SIM = newSim(c); hub.renderPage(); }, "primary");
	btn(r, "Kasus lain", "layout-grid", () => { SIM = null; hub.renderPage(); }, "soft");
}
/** 2.1: mulai kasus pasien virtual tertentu (dipakai stasiun OSCE gawat darurat). */
export function startVPasien(hub: HubView, id: string) { const c = CASES.find((x) => x.id === id); if (!c) return; SIM = newSim(c); hub.navigate("mvpasien"); }
