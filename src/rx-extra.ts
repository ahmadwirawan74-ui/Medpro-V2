/**
 * MedPro 4.4 — Resep panduan tambahan untuk penyakit SKDI tingkat 4 yang sebelumnya belum memiliki resep.
 * Dosis lazim dewasa dengan fungsi ginjal & hati normal — rujukan: PNPK/PPK Kemenkes; ACOG Practice Bulletin (PMS/PMDD 2023);
 * ADA Standards of Care 2024 (prediabetes); WHO Medical Eligibility Criteria for Contraceptive Use 2015 & APN/JNPK-KR (kala III);
 * NICE CKS (neck pain, plantar fasciitis). Selalu sesuaikan kondisi pasien.
 */
import type { Rx } from "./med-dis";

export const RX_EXTRA: Record<string, Rx[]> = {
	"nyeri-leher": [{ label: "Analgesik nyeri leher mekanik", who: "dewasa", note: "Edukasi postur & ergonomi, peregangan serta latihan isometrik leher, kompres hangat. NSAID singkat (≤ 7 hari); hindari bila riwayat ulkus, PGK, atau gagal jantung. Rujuk bila defisit neurologis/red flag.", items: [
		{ d: "paracetamol", r: "Paracetamol tab 500 mg No. XV", s: "S 3 dd tab I p.c. (bila nyeri)" },
		{ d: "ibuprofen", r: "Ibuprofen tab 400 mg No. XV", s: "S 3 dd tab I p.c." },
		{ d: "diklofenakgel", r: "Diklofenak gel 1% tube No. I", s: "S 3 dd u.e. (oles tipis pada leher)" },
	] }],
	piriformis: [{ label: "Analgesik sindrom piriformis", who: "dewasa", note: "Peregangan otot piriformis 3×/hari, hindari duduk lama di permukaan keras; rujuk fisioterapi bila tidak membaik 4–6 minggu.", items: [
		{ d: "ibuprofen", r: "Ibuprofen tab 400 mg No. XV", s: "S 3 dd tab I p.c." },
		{ d: "paracetamol", r: "Paracetamol tab 500 mg No. X", s: "S 3 dd tab I p.c. (bila nyeri)" },
	] }],
	"fasiitis-plantaris": [{ label: "NSAID singkat + latihan", who: "dewasa", note: "Peregangan fasia plantaris & tendon Achilles tiap pagi, alas kaki bantalan/heel cup, kompres es 15 menit, kurangi berdiri lama. Mayoritas membaik dalam 6–12 bulan.", items: [
		{ d: "naproksen", r: "Naproksen tab 500 mg No. XIV", s: "S 2 dd tab I p.c." },
		{ d: "diklofenakgel", r: "Diklofenak gel 1% tube No. I", s: "S 3 dd u.e. (oles pada tumit)" },
	] }],
	"nyeri-miofasial": [{ label: "Analgesik + topikal", who: "dewasa", note: "Peregangan titik picu, kompres hangat, koreksi postur & stres. Hindari pemakaian NSAID jangka panjang.", items: [
		{ d: "paracetamol", r: "Paracetamol tab 500 mg No. XV", s: "S 3 dd tab I p.c. (bila nyeri)" },
		{ d: "ibuprofen", r: "Ibuprofen tab 400 mg No. X", s: "S 3 dd tab I p.c." },
		{ d: "diklofenakgel", r: "Diklofenak gel 1% tube No. I", s: "S 3 dd u.e. (oles pada area nyeri)" },
	] }],
	pms: [
		{ label: "PMS dengan nyeri / dismenore", who: "dewasa", note: "Mulai 1–2 hari sebelum haid, lanjutkan 3–5 hari. Olahraga aerobik teratur, kurangi kafein, garam & alkohol, catat gejala 2 siklus.", items: [
			{ d: "mefenamat", r: "Asam mefenamat tab 500 mg No. XV", s: "S 3 dd tab I p.c." },
		] },
		{ label: "PMDD (gejala suasana hati berat)", who: "dewasa", note: "SSRI dapat diberikan terus-menerus atau hanya fase luteal (14 hari sebelum haid). Evaluasi 2–3 siklus; skrining risiko bunuh diri; rujuk psikiater bila berat.", items: [
			{ d: "fluoksetin", r: "Fluoksetin caps 20 mg No. XXX", s: "S 1 dd caps I pagi" },
		] },
	],
	prediabetes: [{ label: "Metformin untuk risiko tinggi", who: "dewasa", note: "Utama: perubahan gaya hidup (turun BB 7%, aktivitas 150 menit/minggu). Metformin dipertimbangkan bila IMT ≥ 35, usia < 60 tahun, atau riwayat DM gestasional. Mulai 1×500 mg malam selama 1 minggu. Hindari bila eGFR < 30. Cek GDP/HbA1c tiap tahun.", items: [
		{ d: "metformin", r: "Metformin tab 500 mg No. LX", s: "S 2 dd tab I d.c." },
	] }],
	"persalinan-normal": [{ label: "Manajemen aktif kala III", who: "dewasa", note: "Oksitosin 10 IU IM di 1/3 atas paha luar dalam 1 menit setelah bayi lahir (setelah memastikan tidak ada janin kedua), dilanjutkan peregangan tali pusat terkendali & masase fundus (APN).", items: [
		{ d: "oksitosin", r: "Oksitosin inj 10 IU/mL amp No. I", s: "S imm (10 IU IM paha luar segera setelah bayi lahir)" },
	] }],
	"kb-nifas": [{ label: "Suntik progestin (DMPA) pascapersalinan", who: "dewasa", note: "Aman untuk ibu menyusui; mulai ≥ 6 minggu pascapersalinan (WHO MEC). Ulangi tiap 12 minggu (toleransi ± 2 minggu). Pilihan lain: AKDR pascaplasenta/≥ 4 minggu, implan, pil progestin, MAL bila memenuhi syarat.", items: [
		{ d: "dmpa", r: "DMPA (medroksiprogesteron asetat) inj 150 mg/mL vial No. I", s: "S imm (150 mg IM dalam, ulangi tiap 12 minggu)" },
	] }],
};
