/**
 * MedPro 5.1 — Materi pemeriksaan fisik lengkap (lapisan pendalaman di atas `PfMat`).
 * Ditulis ulang dengan bahasa sendiri merujuk Macleod's Clinical Examination 15th ed., Bates' Guide 13th ed.,
 * buku panduan keterampilan klinis FK di Indonesia, dan rubrik OSCE nasional. Bukan salinan teks buku.
 */
export interface PfKasus { s: string; q: string; a: string }
export interface PfDeep {
	/** Dasar anatomi-fisiologi & prinsip pemeriksaan — tiap butir satu paragraf. */
	dasar: string[];
	/** Indikasi pemeriksaan. */
	ind: string[];
	/** Perhatian / kontraindikasi / kapan jangan dilakukan. */
	ci?: string[];
	/** Persiapan pasien, posisi & alat (melengkapi materi dasar). */
	prep?: string[];
	/** Contoh kalimat komunikasi kepada pasien. */
	ucap?: string[];
	/** "Mengapa" tiap langkah — urutan sama dengan `steps` materi dasar (string kosong = tidak ada). */
	why?: string[];
	/** Interpretasi & penalaran klinis temuan. */
	inter?: string[];
	/** Kesalahan yang sering terjadi. */
	salah?: string[];
	/** Tips agar lulus OSCE. */
	osce?: string[];
	/** Variasi pada anak, lansia, ibu hamil, atau kondisi khusus. */
	khusus?: string[];
	/** Kasus latihan. */
	kasus?: PfKasus[];
}
