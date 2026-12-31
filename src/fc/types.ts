/**
 * MedPro 5.13 — Studio Flashcard: jenis data bersama (kartu dari semua sumber, pilihan materi, dek).
 */
export type FcSrc = "rn" | "dz" | "obat" | "pf" | "md" | "io" | "ist" | "rl";

/** Satu kartu yang bisa diulang, dari sumber mana pun. */
export interface FcItem {
	/** id jadwal FSRS (stabil antar-impor / antar-perangkat) */
	id: string;
	src: FcSrc;
	/** kelompok (nama penyakit, obat, berkas, judul catatan) */
	grp: string;
	/** urutan materi untuk mode "berurutan" */
	ord: number;
	/** label jenis kartu (Tanya-jawab, Cloze, Image occlusion, Daftar…) */
	kind: string;
	/** jejak konteks singkat (mis. "Kardiologi › Gagal jantung") */
	ctx?: string;
	/** penyakit terkait (untuk penanda "sering lupa", penguasaan, dll.) */
	dz?: string[];
	/** jawaban singkat untuk mode "ketik jawaban" */
	ans?: string;
	/** gambar kartu (mode IO) */
	img?: boolean;
	/** gambar wajah kartu; reveal = sisi jawaban */
	face: (host: HTMLElement, reveal: boolean) => void;
	/** teks untuk dibacakan: [pertanyaan, jawaban] */
	say?: () => [string, string];
	/** buka materi sumber */
	open?: () => void;
}

/** Pilihan materi dalam dek (bisa dicampur bebas). */
export type Sel =
	| { k: "dz"; id: string }
	| { k: "bag"; id: string }
	| { k: "obat"; id: string }
	| { k: "obatcat"; id: string }
	| { k: "pf"; id: string }
	| { k: "pfg"; id: string }
	| { k: "rn"; r: string; t?: string }
	| { k: "md"; path: string }
	| { k: "mdall" }
	| { k: "io"; id: string }
	| { k: "ioall" }
	| { k: "ist"; id: string }
	| { k: "rl"; id: "rad" | "alat" | "" }
	| { k: "rnall" }
	| { k: "leech" }
	| { k: "star" };

export type Order = "urut" | "acak" | "due";
export type Scope = "jadwal" | "semua" | "baru" | "lupa";

/** Dek tersimpan (berkas `Kartu/dek-<id>.md`, ikut sinkron). */
export interface Deck {
	id: string;
	name: string;
	icon: string;
	color: string;
	sel: Sel[];
	order: Order;
	scope: Scope;
	/** batas per sesi (0 = ikut pengaturan umum) */
	newMax?: number;
	revMax?: number;
	/** IO: tutup semua (default) atau hanya sasaran */
	ioOne?: boolean;
	upd: number;
	made: number;
	/** terhapus (tombstone agar sinkron tidak menghidupkannya lagi) */
	del?: number;
}

export interface QOpt {
	order: Order;
	scope: Scope;
	newMax: number;
	revMax: number;
	/** latihan saja: jadwal tidak diubah */
	practice?: boolean;
}
