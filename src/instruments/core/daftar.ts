/** Alat Pemeriksaan — registri. Satu-satunya daftar alat; jumlah, kategori, pencarian, paket, dan widget dibaca dari sini. */
import { amsler, dekat, dengar, pilihPid, pupil } from "../../f-alat";
import { bukaTesRehab } from "../../rehab/ui";
import { BACA } from "../vision/baca";
import { KONTRAS } from "../vision/kontras";
import { LAPANG } from "../vision/lapang";
import { NPC } from "../vision/npc";
import { VISUS } from "../vision/visus";
import { WARNA } from "../vision/warna";
import { BAGI } from "../neuro/bagi";
import { CORET } from "../neuro/coret";
import { JAM } from "../neuro/jam";
import { JEJAK } from "../neuro/jejak";
import { KETUK } from "../neuro/ketuk";
import { REAKSI } from "../neuro/reaksi";
import { SPIRAL } from "../neuro/spiral";
import { COBB } from "../sudut/cobb";
import { CTR } from "../sudut/ctr";
import { EKG } from "../sudut/ekg";
import { GONIO } from "../sudut/gonio";
import { LUKA } from "../sudut/luka";
import { SKOLIO } from "../sudut/skolio";
import { HIS } from "../hitung/his";
import { IMBANG } from "../hitung/imbang";
import { INFUS } from "../hitung/infus";
import { NAPAS } from "../hitung/napas";
import { DDK } from "../suara/ddk";
import { FONASI } from "../suara/fonasi";
import type { Alat } from "./tipe";
import "./rujuk";
const L = (o: Pick<Alat, "id" | "t" | "d" | "kat" | "kw" | "butuh"> & Partial<Alat>): Alat => ({ st: "bantu", ver: "1.3", tujuan: o.d, siap: [], ins: [], param: [], batas: [], ref: [], awal: {}, ...o });
/** Alat lama yang tetap ada, dan tes fungsional di modul Rehabilitasi. */
const LAMA: Alat[] = [
	L({ id: "amsler", t: "Amsler grid", d: "Tandai garis bengkok, kabur, atau hilang", kat: "mata", kw: "amsler makula amd metamorfopsia degenerasi makula mata", butuh: ["layar", "sentuh"], st: "kalibrasi", lama: (h, hub) => { pilihPid(hub, h.createDiv("mp-k-row")); amsler(hub, h); } }),
	L({ id: "pupil", t: "Penggaris pupil dan luka", d: "Lingkaran 1–9 mm dan penggaris 10 cm di layar", kat: "mata", juga: ["saraf", "luka"], kw: "pupil isokor anisokor penggaris mm mata lesi ukuran", butuh: ["layar"], st: "kalibrasi", lama: (h, hub) => pupil(hub, h) }),
	L({ id: "dekat", t: "Kartu baca dekat", d: "Baris N24 sampai N5 sekaligus pada 40 cm", kat: "mata", kw: "baca dekat presbiopia n5 n6 jaeger kacamata plus mata", butuh: ["layar"], st: "kalibrasi", lama: (h, hub) => dekat(hub, h) }),
	L({ id: "nada", t: "Nada pendengaran", d: "Skrining nada relatif kanan dan kiri", kat: "tht", kw: "telinga pendengaran audiometri nada tuli rinne weber suara tht", butuh: ["suara"], st: "eksperimen", lama: (h, hub) => { pilihPid(hub, h.createDiv("mp-k-row")); dengar(hub, h); } }),
	L({ id: "tug", t: "Timed Up and Go", d: "Bangun, jalan 3 meter, kembali duduk", kat: "rehab", juga: ["monitor"], kw: "tug timed up and go jatuh lansia geriatri jalan mobilitas", butuh: ["layar"], buka: "mrehab", bukaTab: "tug" }),
	L({ id: "sts", t: "Duduk ke berdiri", d: "30 detik atau lima kali berdiri dari kursi", kat: "rehab", kw: "sit to stand chair stand sts sarkopenia tungkai lansia geriatri", butuh: ["layar"], buka: "mrehab", bukaTab: "30cst" }),
	L({ id: "jalan6", t: "Jalan 6 menit", d: "Jarak tempuh dan perbandingan prediksi", kat: "rehab", juga: ["napas", "jantung"], kw: "6mwt six minute walk jalan enam menit ppok gagal jantung kapasitas", butuh: ["layar"], buka: "mrehab", bukaTab: "6mwt" }),
];
/** Dua puluh lima alat pada spesifikasi, berurutan sesuai nomornya. */
export const INTI: Alat[] = [KONTRAS, WARNA, LAPANG, VISUS, BACA, KETUK, SPIRAL, REAKSI, BAGI, CORET, GONIO, LUKA, EKG, NAPAS, HIS, SKOLIO, COBB, CTR, INFUS, IMBANG, FONASI, DDK, JAM, JEJAK, NPC];
export const ALATS: Alat[] = [...INTI, ...LAMA];
export const alatIP = (id: string) => ALATS.find((a) => a.id === id);
/** Kata umum yang tidak tertulis pada nama alat: organ, gejala, dan istilah awam. */
const SIN: Record<string, string> = { pusing: "keseimbangan konvergensi", gemetar: "tremor spiral", serak: "fonasi", pelo: "bicara disartria", sesak: "napas", hamil: "kontraksi", melahirkan: "kontraksi persalinan", bungkuk: "skoliosis", bengkok: "skoliosis amsler", pikun: "demensia jam", lupa: "demensia jam kognitif", sendi: "goniometer", cairan: "infus", rabun: "visus", kacamata: "visus baca", tuli: "pendengaran", kamera: "kamera", mikrofon: "mikrofon", sensor: "sensor" };
const rp = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/** Pencarian: semua kata harus ada pada nama, uraian, kata kunci, kategori, tujuan, atau jenis sensor. Nama lebih berat daripada uraian. */
export function cariAlat(q: string, nk: (k: string) => string): Alat[] { const K = rp(q).split(/\s+/).filter(Boolean); if (!K.length) return ALATS; return ALATS.map((a) => { const t = rp(a.t), w = rp(`${a.kw} ${a.butuh.join(" ")} ${[a.kat, ...(a.juga ?? [])].map(nk).join(" ")}`), d = rp(`${a.d} ${a.tujuan}`); let s = 0; for (const k of K) { const A = [k, ...rp(SIN[k] ?? "").split(" ").filter(Boolean)]; const n = Math.max(...A.map((x, i) => (t.startsWith(x) ? 9 : t.includes(x) ? 7 : new RegExp(`(^|\\s)${x.replace(/[^a-z0-9]/g, "")}`).test(w) ? 5 : w.includes(x) ? 3 : d.includes(x) ? 2 : 0) - (i ? 1 : 0))); if (n <= 0) return { a, s: 0 }; s += n; } return { a, s }; }).filter((x) => x.s > 0).sort((x, y) => y.s - x.s).map((x) => x.a); }
export const bukaLuar = (hub: import("../../hub-view").HubView, a: Alat) => { if (a.buka === "mrehab" && a.bukaTab) { bukaTesRehab(hub, a.bukaTab); return; } if (a.buka) hub.navigate(a.buka); };
