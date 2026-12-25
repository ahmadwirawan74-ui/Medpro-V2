/** Pembuat skenario Skills Lab: satu stasiun dengan pasien model sehat, atau bunyi tertentu untuk ditebak. */
import { KSS } from "../../../f9/data/bunyi";
import { NAMA_ST } from "../temuan";
import type { IdStasiun, Skenario } from "../tipe";
import { NASOFARINGITIS } from "./nasofaringitis";

const acak = <T>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export function latihan(st: IdStasiun, bunyi?: string): Skenario {
	const k = bunyi ? KSS.find((x) => x.id === bunyi) : undefined, sejenis = k ? KSS.filter((x) => x.g === k.g && x.id !== k.id && x.id !== "normal").map((x) => x.t) : [], lk = st === "paru" || st === "jantung" || st === "perut";
	return { ...NASOFARINGITIS, id: `rs.latihan.${st}${bunyi ? "." + bunyi : ""}`, judul: NAMA_ST[st], ringkas: "Latihan keterampilan", cuplikan: true, gejala: [], kejutan: [], tanya: [], butir: [], stasiun: [st], px: {}, tampak: { hidung: { mukosa: "normal", konka: 0.4, sekret: "tidak" }, mulut: { faring: "normal", tonsil: [1, 1], eksudat: false }, mata: { konjungtiva: "normal", sklera: "putih" }, telinga: { membran: "normal" }, leher: { kgb: [] }, bunyi: bunyi ?? "normal", perut: { nyeri: [], bising: "normal" } }, ttv: { ...NASOFARINGITIS.ttv, suhu: 36.7, nadi: k?.hr ?? 76, rr: k?.rr ?? 16 },
		pasien: { ...NASOFARINGITIS.pasien, nama: "Pasien model", sapa: "Pasien model", panggil: "Mas", umur: 30, sex: "L", kerja: "Model latihan", nomor: "LAB", sifat: "tenang", rupa: { sex: "L", umur: 30, kulit: "sawo", gaya: "cepak", rambut: "hitam", baju: "kaus", warna: "mint", warna2: "putih" }, emosi: {} },
		latihan: { kembali: "lab", ...(k && lk ? { kuis: { t: st === "paru" ? "Kelainan apa ini?" : "Bunyi jantung apa ini?", pil: acak([k.t, ...acak(sejenis).slice(0, 3)]), jawab: k.t, bahas: k.c } } : {}) } };
}
/** Bunyi yang bisa dilatih, dari Studio Stetoskop MedPro. */
export const BUNYI_LATIHAN = (g: "Paru" | "Jantung") => KSS.filter((k) => k.g === g && k.id !== "normal").map((k) => k.id);
