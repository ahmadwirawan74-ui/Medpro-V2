/**
 * MedPro 2.1 — Kategori keamanan obat pada kehamilan & menyusui.
 * Menggantikan tebakan kata kunci (versi 1.x salah menampilkan peringatan sebagai hijau, mis. metilergometrin
 * "hanya pascapersalinan"). Kategori ditetapkan eksplisit untuk obat yang teksnya tidak tegas; sisanya diklasifikasi
 * dengan aturan konservatif: teks kosong = "belum ada data" (bukan aman), ragu = hati-hati.
 * Rujukan: BNF 2024 (Pregnancy/Breast feeding), LactMed (NIH), Briggs Drugs in Pregnancy & Lactation 12th ed., WHO.
 */
import type { Drug } from "./med-data";
import type { Tone } from "./kit";

export type PCat = "pilih" | "aman" | "hati" | "hindari" | "kontra" | "khusus" | "na" | "nodata";
export const PCAT: Record<PCat, { l: string; tone: Tone; d: string }> = {
	pilih: { l: "Pilihan", tone: "green", d: "Obat pilihan / dianjurkan pada kondisi ini" },
	aman: { l: "Dapat dipakai", tone: "green", d: "Data keamanan memadai bila ada indikasi" },
	hati: { l: "Hati-hati", tone: "amber", d: "Pakai bila manfaat jelas; perhatikan usia kehamilan, dosis, atau pemantauan" },
	hindari: { l: "Hindari", tone: "red", d: "Cari alternatif; pakai hanya bila tidak ada pilihan lain" },
	kontra: { l: "Kontraindikasi", tone: "red", d: "Jangan dipakai" },
	khusus: { l: "Indikasi khusus", tone: "blue", d: "Hanya untuk indikasi obstetri/kegawatan tertentu — lihat keterangan" },
	na: { l: "Tidak relevan", tone: "slate", d: "Obat tidak dipakai pada kelompok ini" },
	nodata: { l: "Belum ada data", tone: "slate", d: "Tidak ada data di MedPro — jangan dianggap aman" },
};

/** Penetapan eksplisit (kehamilan). */
const PREG: Record<string, PCat> = {
	paracetamol: "pilih", budesonid: "pilih", enoksaparin: "pilih", heparin: "pilih", insulin: "pilih", mgso4: "pilih", metildopa: "pilih",
	labetalol: "pilih", nifedipin: "pilih", hidralazin: "pilih", sulfasferosus: "pilih", asamfolat: "pilih", benzatin: "pilih", permetrin: "pilih",
	salep24: "pilih", klotrimazol: "pilih", spiramisin: "pilih", psilium: "pilih", tld: "pilih", tenofovir: "pilih", vaksintd: "pilih", kalsium: "pilih", artesunat: "pilih",
	sertralin: "aman", metformin: "aman", levotiroksin: "aman", isoniazid: "aman", rifampisin: "aman", pirazinamid: "aman", deksametason: "aman", prednison: "aman",
	metilprednisolon: "aman", traneksamat: "aman", piridoksin: "aman", vitd: "aman", vitc: "aman", tca: "aman", rabiesvaksin: "aman", rabiesig: "aman", prokainpenisilin: "aman",
	hidroksiklorokuin: "aman", sulfasalazin: "aman", dapson: "aman", klofazimin: "aman", flutikason: "aman", praziquantel: "aman",
	morfin: "hati", fentanil: "hati", ondansetron: "hati", dhp: "hati", artemeter: "hati", ptu: "hati", kina: "hati", bisoprolol: "hati", isdn: "hati", ismn: "hati", gtn: "hati",
	klopidogrel: "hati", haloperidol: "hati", meropenem: "hati", vankomisin: "hati", flumazenil: "hati", manitol: "hati", glibenklamid: "hati", glimepirid: "hati",
	gliklazid: "hati", nevirapin: "hati", bisakodil: "hati", dekstrometorfan: "hati", dimenhidrinat: "hati", oksimetazolin: "hati", hemoroidsupp: "hati",
	kloramfenikoltm: "hati", gentamisintm: "hati", tetrasiklinsm: "hati", prednisolontm: "hati", terbutalin: "khusus", progesteron: "khusus",
	dec: "hindari", kok: "kontra", metilergometrin: "kontra", karboprost: "kontra", indometasin: "hindari", misoprostol: "kontra",
	oksitosin: "khusus", atosiban: "khusus", epinefrin: "khusus", nalokson: "khusus", norepinefrin: "khusus", dobutamin: "khusus", dopamin: "khusus", pralidoksim: "khusus",
	ads: "khusus", sabu: "khusus", nac: "khusus",
	tamsulosin: "na", sildenafil: "na", donepezil: "na", levonorgestrel: "na",
};
/** Penetapan eksplisit (menyusui) — hanya yang teksnya tidak tegas. */
const LACT: Record<string, PCat> = {
	misoprostol: "hati", kok: "hindari", atosiban: "na", tamsulosin: "na", sildenafil: "na", donepezil: "na",
};

function guess(t: string): PCat {
	if (!t || !t.trim()) return "nodata";
	if (/tidak relevan/i.test(t)) return "na";
	if (/^kontraindikasi|\bkontraindikasi\b(?! kecuali)/i.test(t) && !/tidak (ada )?kontraindikasi/i.test(t)) return "kontra";
	if (/hindari|jangan|teratogen|fetotoksik|tunda|hentikan|tidak (dianjurkan|disarankan|boleh)/i.test(t)) return "hindari";
	if (/hati-hati|pertimbang|bila manfaat|risiko|terbatas|bila (jelas )?perlu|jangka pendek|trimester|aterm|neonat|pantau|sebaiknya|kurangi|dosis (rendah|terendah)|hanya/i.test(t)) return "hati";
	if (/pilihan|dianjurkan|terapi pilihan|obat pilihan/i.test(t)) return "pilih";
	if (/dapat dipakai|aman|boleh|data keamanan baik|kompatibel/i.test(t)) return "aman";
	return "hati";
}
export const pregCat = (d: Drug): PCat => (d.custom ? (d.preg ? guess(d.preg) : "nodata") : PREG[d.id] ?? guess(d.preg));
export const lactCat = (d: Drug): PCat => (d.custom ? (d.lact ? guess(d.lact) : "nodata") : LACT[d.id] ?? guess(d.lact));
/** Tiga tingkat untuk warna lencana; "tidak ada data" tidak pernah dianggap aman. */
export const tingkatK = (c: PCat): "aman" | "hati" | "hindari" => (c === "pilih" || c === "aman" ? "aman" : c === "hindari" || c === "kontra" ? "hindari" : "hati");
export const _preg = { guess, PREG, LACT };
