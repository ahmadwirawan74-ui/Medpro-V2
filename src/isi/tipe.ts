/** Isi tambahan dari buku: ditulis ulang, dan setiap butir menyebut buku serta halamannya. */
/** dz = materi dasar penyakit, dalam = pendalaman, plus = tambahan penyakit, obat = database obat, pf = modul pemeriksaan fisik, pfm = panduan pemeriksaan fisik per keterampilan, pfd = pendalaman panduan itu */
export type JObj = "dz" | "dalam" | "plus" | "obat" | "pf" | "pfm" | "pfd";
/** [id buku, halaman berkas] */
export type Letak = [b: string, h: number];
export type Op = { op: "tambah"; v: unknown[] } | { op: "ganti"; cari: unknown; v: unknown } | { op: "isi"; v: unknown };
/** [jenis, id materi, bidang, perubahan, sumber] */
export type Isian = [o: JObj, oid: string, f: string, u: Op, s: Letak[]];
/** Halaman yang mendukung satu butir pendalaman. */
export type Hl = number | number[];
export interface Dalaman {
	id: string; b: string; bab: string; h: [number, number]; dz: string[]; obat?: string[];
	ringkas: [string, string[], Hl][]; poin: [string, Hl][]; mutiara: [string, Hl][]; kartu: [string, string, Hl][];
	/** soal, pilihan, nomor jawaban, pembahasan */ pg: [string, string[], number, string, Hl][];
	/** kasus, pertanyaan, pilihan, nomor jawaban, pembahasan */ vignet: [string, string, string[], number, string, Hl][];
	konsulen: [string, string, Hl][]; salah: [string, string, Hl][]; /** judul, kepala kolom, baris */ banding?: [string, string[], string[][], Hl];
	/** petunjuk, jawaban, pengecoh, alasan */ ddx?: [string, string, string[], string, Hl][]; /** hasil, pertanyaan, jawaban */ lab?: [string, string, string, Hl][];
	osce?: string[]; oh?: Hl; /** judul, langkah [isi, percabangan] */ alur?: [string, [string, string?][], Hl];
}
