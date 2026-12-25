/**
 * MedPro Pixel Hospital — tipe data encounter dan skenario.
 *
 * Skenario adalah DATA murni (boleh disimpan sebagai JSON). Tidak ada fungsi di dalamnya, sehingga berkas kasus dari
 * luar tidak bisa menjalankan kode. Semua id bersifat tetap: `q.` pertanyaan, `sk.` sikap, `f.` fakta, `px.` temuan,
 * `ttv.` tanda vital, `pn.` penunjang, `tx.` tindakan, `ed.` edukasi.
 */
import type { Rupa } from "./seni/wajah";
import type { IdAlat } from "./seni/alat";

// ---------------------------------------------------------------- catatan klinis
export type GrupCatat = "identitas" | "keluhan" | "riwayat" | "positif" | "negatif" | "risiko" | "obat" | "alergi" | "temuan" | "penunjang" | "ddx" | "rencana";
export const GRUP_CATAT: Record<GrupCatat, string> = { identitas: "Identitas", keluhan: "Keluhan utama", riwayat: "Riwayat penyakit", positif: "Gejala yang ada", negatif: "Gejala yang disangkal", risiko: "Faktor risiko", obat: "Riwayat obat", alergi: "Alergi", temuan: "Temuan pemeriksaan", penunjang: "Hasil penunjang", ddx: "Diagnosis banding", rencana: "Rencana" };
export type StatusCatat = "ada" | "tidak" | "belumtanya" | "belumperiksa" | "takdapat" | "belumcatat";
export const STATUS_CATAT: Record<StatusCatat, string> = { ada: "Ditemukan", tidak: "Tidak ditemukan setelah diperiksa", belumtanya: "Belum ditanyakan", belumperiksa: "Belum diperiksa", takdapat: "Tidak dapat dinilai", belumcatat: "Sudah diamati, belum dicatat" };
/** t ditulis sebagai kalimat utuh, termasuk yang negatif (“Tidak sesak”), supaya jelas di SOAP dan papan penalaran. */
export interface Fakta { id: string; g: GrupCatat; t: string; s: "ada" | "tidak" }

// ---------------------------------------------------------------- pasien
export type Emosi = "percaya" | "nyaman" | "cemas" | "paham" | "nyeri" | "koop" | "puas";
export const NAMA_EMOSI: Record<Emosi, string> = { percaya: "Kepercayaan", nyaman: "Kenyamanan", cemas: "Kecemasan", paham: "Pemahaman", nyeri: "Nyeri", koop: "Kooperasi", puas: "Kepuasan" };
export type Ubah = Partial<Record<Emosi, number>>;
export type Sifat = "tenang" | "cemas" | "pemalu" | "banyakbicara" | "kesal" | "tegar";
export const NAMA_SIFAT: Record<Sifat, string> = { tenang: "Tenang", cemas: "Mudah cemas", pemalu: "Pemalu", banyakbicara: "Banyak bercerita", kesal: "Mudah kesal", tegar: "Menahan keluhan" };
/** Gejala yang digerakkan pada tubuh pasien; hanya yang tertulis di skenario. */
export type Gejala = "batuk" | "bersin" | "ingus" | "lemas" | "menggigil" | "sesak" | "nyeriperut" | "nyeridada" | "pusing" | "gatal" | "pincang" | "tremor";
export type NamaMimik = "biasa" | "senyum" | "lemas" | "cemas" | "nyeri" | "batuk" | "bersin" | "lega" | "bingung" | "malu" | "sesak" | "kesal";

// ---------------------------------------------------------------- anamnesis
export type GrupHx = "keluhan" | "rinci" | "penyerta" | "dahulu" | "obat" | "kontak" | "sosial" | "harapan";
export const GRUP_HX: Record<GrupHx, string> = { keluhan: "Keluhan utama", rinci: "Rincian keluhan", penyerta: "Gejala lain", dahulu: "Riwayat kesehatan", obat: "Obat dan alergi", kontak: "Keluarga dan kontak", sosial: "Pekerjaan dan kebiasaan", harapan: "Kekhawatiran dan harapan" };
export interface Tanya {
	id: string; g: GrupHx; /** kalimat dokter */ d: string; /** jawaban pasien, boleh beberapa gelembung */ j: string | string[];
	/** kata kunci untuk pencocokan pertanyaan bebas, dipisah koma */ k: string; f?: Fakta[]; /** baru muncul setelah pertanyaan ini terjawab */ buka?: string;
	m?: NamaMimik; aksi?: Gejala; emo?: Ubah; /** 2 = penting, 1 = dianjurkan */ p?: 1 | 2; /** jawaban singkat bila ditanya ulang */ ulang?: string; /** gambar yang ditunjukkan pasien */ tunjuk?: "bungkusobat";
}
/** Ucapan dokter di luar pertanyaan: salam, identitas, empati, izin. */
export interface Sikap { id: string; g: "salam" | "identitas" | "empati" | "ringkas" | "izin" | "tutup"; n: string; d: string; j: string; m?: NamaMimik; emo?: Ubah; f?: Fakta[]; /** tidak dianjurkan: alasan untuk umpan balik */ kurang?: string }
/** Pasien yang memulai: pertanyaan atau penolakan yang harus ditanggapi. */
export interface Tanggapan { id: string; t: string; j: string; m?: NamaMimik; emo?: Ubah; hasil: "tepat" | "cukup" | "kurang"; alasan: string; /** akibat pada stasiun: boleh lanjut, lanjut tanpa alat, berhenti */ lanjut?: "ya" | "alternatif" | "tidak" }
export interface Kejutan { id: string; /** muncul sebelum aksi ini, atau setelah syarat terpenuhi */ sebelum?: string; setelah?: string; p: string; m?: NamaMimik; pil: Tanggapan[] }

// ---------------------------------------------------------------- pemeriksaan
export type IdStasiun = "umum" | "suhu" | "nadi" | "napas" | "tensi" | "saturasi" | "antropo" | "mata" | "telinga" | "hidung" | "mulut" | "leher" | "paru" | "jantung" | "perut" | "saraf" | "monitor";
export type Posisi = "kursi" | "duduk" | "telentang";
export interface Ttv { sis: number; dia: number; nadi: number; irama: "teratur" | "tidakteratur"; isi: "cukup" | "lemah" | "kuat"; rr: number; usaha: "biasa" | "meningkat"; suhu: number; spo2: number; bb: number; tb: number; lila: number; gcs: [number, number, number] }
/** Parameter gambar dan bunyi tiap stasiun, sesuai temuan skenario. */
export interface Tampak {
	hidung?: { mukosa: "normal" | "merah" | "pucat"; konka: number; sekret: "tidak" | "bening" | "keruh" | "hijau" };
	mulut?: { faring: "normal" | "merah" | "merahberat"; tonsil: [number, number]; eksudat: boolean; uvula?: number; lendir?: boolean; petekie?: boolean };
	mata?: { konjungtiva: "normal" | "pucat" | "merah"; sklera: "putih" | "ikterik"; pupil?: [number, number]; refleks?: [boolean, boolean] };
	telinga?: { membran: "normal" | "merah" | "cairan" | "perforasi"; serumen?: boolean };
	leher?: { kgb: { rantai: string; ukuran: number; nyeri: boolean }[]; tiroid?: "normal" | "membesar"; kaku?: boolean };
	/** id kasus bunyi di src/f9/data/bunyi.ts */ bunyi?: string;
	perkusi?: { sisi: "d" | "b"; x: number; y: number; r: number; hasil: "sonor" | "redup" | "pekak" | "timpani" | "hipersonor" }[];
	perut?: { nyeri: { regio: string; ringan: boolean; dalam: boolean; lepas?: boolean; kuat: number }[]; kembung?: number; defans?: boolean; massa?: string; bising?: "normal" | "meningkat" | "menurun" | "tidak" };
	ruam?: { sisi: "d" | "b"; x: number; y: number; r: number }[];
}
export interface DefTemuan { id: string; st: IdStasiun; n: string; /** nilai → kalimat */ p: Record<string, string>; /** nilai yang dianggap normal */ normal: string; /** semua aksi ini harus dilakukan dulu; "a|b" = salah satu */ perlu: string[]; /** petunjuk mode belajar */ bantu?: string }

// ---------------------------------------------------------------- penalaran, penunjang, terapi
export interface RefDx { id: string; n: string; icd: string; /** nama lain, dipisah koma */ s?: string; /** id penyakit di MedPro */ mp?: string }
export interface Logika { dx: string; dukung: string[]; lemah: string[]; catatan?: string; /** diagnosis berbahaya yang harus dipikirkan */ bahaya?: boolean }
export interface Penunjang { id: string; perlu: "ya" | "situasional" | "tidak"; alasan: string; /** hasil yang ditulis penyusun kasus */ hasil: { n: string; v: string; u?: string; r?: string; k?: "rendah" | "tinggi" | "normal" | /** tidak normal tetapi bukan angka */ "beda" }[]; baca?: string; gambar?: "torak" | "torakbendung" | "strip" | "ekg"; /** pertanyaan baca gambar: pilihan dan indeks jawaban */ tafsir?: { n: string; pil: string[]; ok: number }[]; /** daerah yang dimaksud laporan, dalam piksel gambar */ lokasi?: { n: string; x: number; y: number; r: number }[] }
export interface Tindakan { id: string; n: string; g: "umum" | "cairan" | "tindakan" | "rujuk" | "surat"; nilai: "tepat" | "boleh" | "tidak"; alasan: string; resp?: string; /** nilai yang dituju setelah tindakan, ditulis penyusun kasus */ efek?: { spo2?: number } }
export interface AturanObat { /** id obat MedPro */ id: string; nilai: "tepat" | "boleh" | "tidak" | "bahaya"; alasan: string; /** lama maksimum pemakaian (hari) */ maksHari?: number }
export interface Edukasi { id: string; n: string; /** bahasa sehari-hari */ awam: string; /** istilah medis yang sulit dipahami */ medis: string; p: 1 | 2; f?: string }
export interface TanyaBalik { id: string; /** topik edukasi yang diuji */ ed: string; benar: string; /** ucapan pasien bila topik belum atau kurang dijelaskan */ salah: string; pil: { t: string; ok: boolean; j: string }[] }

// ---------------------------------------------------------------- penilaian
export type Kategori = "komunikasi" | "anamnesis" | "fisik" | "penunjang" | "nalar" | "diagnosis" | "tatalaksana" | "keselamatan" | "edukasi" | "dokumentasi";
export const KATEGORI: Record<Kategori, string> = { komunikasi: "Komunikasi", anamnesis: "Anamnesis", fisik: "Pemeriksaan fisik", penunjang: "Pemilihan penunjang", nalar: "Penalaran klinis", diagnosis: "Diagnosis", tatalaksana: "Tatalaksana", keselamatan: "Keselamatan pasien", edukasi: "Edukasi", dokumentasi: "Dokumentasi" };
/** Syarat berbentuk data: "tanya:q.x", "catat:px.x", "benar:px.x", "tepat:suhu", "obat:x", "dx:tepat" … atau gabungannya. */
export type Syarat = string | { semua: Syarat[] } | { satu: Syarat[] } | { bukan: Syarat } | { bagian: Syarat[]; /** cukup sejumlah ini untuk nilai penuh */ cukup?: number };
export interface Butir { id: string; k: Kategori; t: string; w: number; s: Syarat; /** pelanggaran keselamatan bila tidak terpenuhi */ kritis?: boolean; /** umpan balik bila terlewat */ u: string; /** nomor sumber */ ref?: number[] }

export interface Sumber { n: number; t: string; th: string; url: string; /** apa yang dipakai dari sumber ini */ pakai: string }
export type StatusTinjau = "draf" | "ditinjau";
export interface Skenario {
	id: string; versi: number; judul: string; ringkas: string; populasi: string; konteks: string; sulit: 1 | 2 | 3; tujuan: string[];
	tahun: string; versiPedoman: string; tanggalTinjau: string | null; peninjau: string | null; status: StatusTinjau; /** hanya cuplikan untuk pratinjau, belum bisa dituntaskan */ cuplikan?: boolean; /** latihan keterampilan di Skills Lab: satu stasiun tanpa alur kasus */ latihan?: { kembali: string; kuis?: { t: string; pil: string[]; jawab: string; bahas: string[] } }; sumber: Sumber[];
	pasien: { nama: string; sapa: string; panggil: string; umur: number; sex: "L" | "P"; kerja: string; rupa: Rupa; sifat: Sifat; nomor: string; emosi?: Partial<Record<Emosi, number>> };
	keluhan: string; gejala: { g: Gejala; /** rata-rata jeda (detik) */ tiap: number }[]; ttv: Ttv;
	sikap: Sikap[]; tanya: Tanya[]; kejutan: Kejutan[];
	stasiun: IdStasiun[]; tampak: Tampak; /** temuan yang tidak ditulis dianggap normal menurut kamus temuan */ px: Record<string, string>;
	dx: { tepat: string[]; sebagian: string[]; alasan: string }; logika: Logika[];
	penunjang: Penunjang[]; tindakan: Tindakan[]; obat: AturanObat[]; /** id obat yang sedang dipakai pasien → untuk cek ganda */ sedang?: { f: string; obat: string[] }; alergi?: { f: string; obat: string[]; t: string };
	edukasi: Edukasi[]; teach: TanyaBalik[]; dispo: { id: string; n: string; ok: boolean; alasan: string }[]; kontrol?: { t: string; ok: boolean }[];
	butir: Butir[]; /** isi kunjungan ulang sesuai rencana */ lanjutan?: { baik: string; kurang: string };
}
export type { IdAlat };
