/**
 * MedPro 4.4 — Sediaan tambahan yang lazim di Indonesia & obat baru untuk penulisan resep.
 * Sumber: label produk generik/e-katalog LKPP, Formularium Nasional, BNF for Children (dosis rektal setara oral per kg),
 * AAO Preferred Practice Pattern Conjunctivitis 2023. Selalu cek kemasan yang tersedia di apotek setempat.
 */
import type { Drug, Prep } from "./med-data";

/** Sediaan baru untuk obat yang sudah ada (ditambahkan di akhir daftar sediaan obat). */
export const PREP_EXTRA: Record<string, Prep[]> = {
	paracetamol: [{ label: "Supositoria 125 mg", form: "supp", mg: 125 }, { label: "Supositoria 250 mg", form: "supp", mg: 250 }],
	ibuprofen: [{ label: "Supositoria 125 mg", form: "supp", mg: 125 }],
	domperidon: [{ label: "Drops 5 mg/mL", form: "drop", mgMl: 5 }],
	ambroksol: [{ label: "Drops 7,5 mg/mL", form: "drop", mgMl: 7.5 }],
	nasalsalin: [{ label: "Tetes hidung NaCl 0,9% 15 mL (bayi)", form: "lain" }],
	setirizin: [],
	vitc: [{ label: "Tablet 100 mg", form: "tab", mg: 100 }],
	eritromisin: [{ label: "Kapsul 250 mg", form: "tab", mg: 250 }],
};

export const DRUGS6: Drug[] = [
	{
		id: "tobramisintm", name: "Tobramisin tetes mata 0,3%", alias: ["tobramycin", "tobramisin", "tobrex"], cls: "Aminoglikosida topikal mata", cat: "topikal", tags: ["mata", "antibiotik"],
		preps: [{ label: "Tetes mata 0,3% 5 mL", form: "lain" }, { label: "Salep mata 0,3% 3,5 g", form: "lain" }],
		ind: ["Konjungtivitis bakteri", "Blefaritis bakteri (salep, malam hari)"],
		regs: [
			{ who: "dewasa", label: "Konjungtivitis bakteri", route: "tetes mata", kind: "text", text: "1–2 tetes tiap 4 jam (infeksi berat: tiap 1 jam pada hari pertama) selama 5–7 hari" },
			{ who: "anak", label: "Konjungtivitis bakteri (≥ 2 bulan)", route: "tetes mata", kind: "text", text: "1–2 tetes tiap 4 jam selama 5–7 hari" },
		],
		how: "Cuci tangan, tarik kelopak bawah, teteskan tanpa ujung botol menyentuh mata, lalu tekan sudut dalam mata 1 menit. Salep: ± 1 cm ke kantung konjungtiva bawah, malam hari.",
		ci: ["Hipersensitivitas aminoglikosida"],
		warn: ["Penggunaan lama → superinfeksi jamur/bakteri resisten", "Lepas lensa kontak selama infeksi"],
		se: ["Rasa perih sementara", "Hiperemia atau gatal kelopak mata"],
		preg: "Absorpsi sistemik minimal — boleh dipakai bila diperlukan.", lact: "Aman (absorpsi sistemik minimal).",
		tips: ["Tidak membaik dalam 48–72 jam, nyeri hebat, fotofobia, atau penurunan visus → evaluasi ulang/rujuk (keratitis, uveitis, glaukoma akut)."],
		edu: ["Jangan berbagi obat tetes mata", "Buang 4 minggu setelah botol dibuka", "Cuci tangan sebelum & sesudah meneteskan"],
	},
];
