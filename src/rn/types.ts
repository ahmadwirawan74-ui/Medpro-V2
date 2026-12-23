/**
 * MedPro 5.12 — Catatan RemNote: format paket hasil impor (disimpan di vault, bukan di data.json).
 * Paket hanya berisi ISI catatan (teks, gambar, kartu & jadwal ulangan) — tidak ada email, id akun, atau nama perangkat.
 */

/** Potongan teks kaya. */
export type Seg =
	| string
	/** teks berformat: f = 1 tebal · 2 miring · 4 garis bawah · 8 kode · 16 sorot; c = id cloze (isian rumpang) */
	| { t: string; f?: number; c?: string }
	/** rujukan ke node lain (indeks) — ditampilkan sebagai teks node itu */
	| { r: number }
	/** gambar: m = indeks di `img`; w/h = ukuran asli; o = kotak image occlusion */
	| { m: number; w?: number; h?: number; o?: Occ[] }
	/** rumus LaTeX (ditampilkan sebagai teks) */
	| { x: string }
	/** pemisah kartu di dalam teks */
	| { s: 1 };

/** Kotak image occlusion — koordinat pecahan (0–1) terhadap ukuran gambar. */
export interface Occ { x: number; y: number; w: number; h: number; id: string; l?: string; /** 1 = oval */ e?: 1; /** grup: kotak bergrup sama = satu kartu */ g?: string; /** MedPro 9: titik poligon atau garis bebas, pecahan 0–1 di dalam kotak x,y,w,h */ p?: [number, number][] }

export interface RnNode {
	/** isi utama (kiri "::") */
	k: Seg[];
	/** jawaban/nilai (kanan "::") */
	v?: Seg[];
	/** anak (indeks node) */
	c?: number[];
	/** induk (−1 = akar) */
	p: number;
	/** 1 = portal (daftar rujukan) */
	pt?: 1;
}

export type CardKind = "f" | "b" | "c" | "o";
export interface RnCard {
	/** id stabil: "<id rem>.<jenis>" — sama di setiap impor ulang, jadi progres tidak hilang */
	id: string;
	/** node pemilik kartu */
	n: number;
	/** f = maju (tanya → jawab) · b = balik · c = cloze · o = image occlusion */
	k: CardKind;
	/** id cloze / kotak occlusion */
	z?: string;
	/** jadwal dari RemNote: hari jatuh tempo (YYYY-MM-DD) & kotak 0–5 */
	due?: string;
	b?: number;
	/** 5.13: riwayat ulangan RemNote [waktu ms, nilai 1–4] — diputar ulang dengan FSRS */
	h?: [number, number][];
}

/** Topik catatan yang tertaut ke penyakit MedPro. */
export interface RnTopic { n: number; dz: string[] }

export interface RnPack {
	v: 1;
	/** nama sumber, mis. "RemNote" */
	name: string;
	/** waktu impor (ms) & tanggal ekspor RemNote (YYYY-MM-DD) */
	made: number;
	exp?: string;
	/** versi pencocok penyakit — topik dihitung ulang bila berubah */
	mv: number;
	roots: number[];
	nodes: RnNode[];
	img: string[];
	cards: RnCard[];
	topics: RnTopic[];
	/** node → id bagian klinis MedPro (spesialisasi) */
	bag: [number, string][];
	/** 5.13: id rem asli per node (stabil antar-impor) — untuk tautan manual & perbandingan impor ulang */
	rid?: string[];
	/** 5.13: sidik isi per node (untuk "yang berubah sejak impor terakhir") */
	hx?: number[];
}

/** Ringkasan kecil di data.json (agar halaman penyakit tahu ada catatan tanpa membaca paket). */
export interface RnIndex {
	file: string;
	made: number;
	exp?: string;
	nodes: number;
	cards: number;
	occ: number;
	img: number;
	/** id penyakit → jumlah topik tertaut */
	dz: Record<string, number>;
	/** id bagian → judul node spesialisasi */
	bag: Record<string, string>;
	/** nama akar/spesialisasi untuk tampilan cepat */
	tops: string[];
}
