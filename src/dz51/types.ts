/**
 * MedPro 5.1 — Materi penyakit lengkap (lapisan pendalaman di atas materi dasar `Disease` & `PLUS`).
 * Semua isi ditulis ulang dengan bahasa sendiri merujuk PPK FKTP (KMK 1186/2022), PNPK terkait, pedoman IDAI/POGI/PERKI/PAPDI,
 * WHO, CMDT 2026, dan Macleod's Clinical Examination 15th ed. Bukan salinan teks buku. Selalu verifikasi dengan pedoman terbaru.
 */
export interface DzKasus {
	/** Skenario klinis (tanpa menyebut nama penyakit). */
	s: string;
	/** Pertanyaan latihan (bawaan: diagnosis & langkah awal). */
	q?: string;
	/** Jawaban + pembahasan singkat. */
	a: string;
}

export interface DzDeep {
	/** Uraian naratif bergaya buku ajar — tiap butir satu paragraf (konsep inti → mengapa terjadi → bagaimana tampil → arah tata laksana). */
	nar: string[];
	/** Anamnesis terarah. Format "Pertanyaan → jawaban/temuan khas & maknanya". */
	anam?: string[];
	/** Rantai patofisiologi bertahap (sebab → akibat), melengkapi materi dasar. */
	pato?: string[];
	/** Gejala & tanda tambahan. */
	klinis?: string[];
	/** Interpretasi penunjang: [pemeriksaan, hasil khas & maknanya]. */
	pj?: [string, string][];
	/** Diagnosis banding + pembeda utamanya dari penyakit ini. */
	bd?: [string, string][];
	/** Langkah tata laksana berurutan (prioritas pertama di atas). */
	tl?: string[];
	/** Komplikasi tambahan. */
	komp?: string[];
	/** Mutiara klinis, jebakan, & poin ujian. */
	pearl?: string[];
	/** Kasus klinis latihan. */
	kasus?: DzKasus;
}
