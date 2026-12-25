/**
 * Encounter klinis: satu pasien = satu encounter aktif.
 *
 * Semua yang dilakukan pemain dicatat sebagai kejadian berurutan. Buku catatan, SOAP, linimasa, dan penilaian selalu
 * diturunkan dari catatan kejadian itu, jadi tidak ada hasil yang muncul tanpa tindakan, dan permainan bisa ditutup
 * lalu dilanjutkan kapan saja (kejadian diputar ulang dari awal).
 */
import { KAMUS, NAMA_ST, TEMUAN, temuanSt } from "./temuan";
import type { Emosi, Fakta, GrupHx, IdStasiun, Kejutan, NamaMimik, Posisi, Sikap, Skenario, StatusCatat, Tanggapan, Tanya, Ubah } from "./tipe";
import { GRUP_HX, STATUS_CATAT } from "./tipe";

export const VERSI_ENC = 1;
export type Jenis = "mulai" | "sikap" | "tanya" | "bebas" | "tangan" | "tirai" | "posisi" | "stasiun" | "aksi" | "catat" | "ukur" | "kejutan" | "tandai" | "nota" | "hubung" | "dxb" | "bukti" | "dxkerja" | "pesan" | "hasil" | "tafsir" | "tindakan" | "resep" | "resephapus" | "edukasi" | "teach" | "soap" | "dispo" | "kontrol" | "selesai";
export interface Kejadian { n: number; /** detik waktu simulasi */ t: number; j: Jenis; id: string; d?: unknown }
export interface ItemResep { id: string; /** id obat MedPro */ obat: string; nama: string; sediaan: string; /** dosis sekali minum */ dosis: number; satuan: string; jumlahSekali: string; frek: number; prn: boolean; lama: number; total: string; rute: string; aturan: string; signa: string }
export interface Ukuran { v: number[]; sah: boolean; teknik: string[]; n: number }
export interface Baris { n: number; siapa: "dokter" | "pasien" | "info"; t: string; m?: NamaMimik; tunjuk?: "bungkusobat" }
export interface Hipotesis { id: string; n: string; icd: string; dukung: string[]; lemah: string[]; /** harus disingkirkan dulu */ bahaya: boolean }
export interface Keadaan {
	sikap: Map<string, number>; tanya: Map<string, number>; ulang: number; bebas: { t: string; id: string | null }[]; fakta: Map<string, Fakta & { n: number }>;
	tangan: { n: number; cara: string }[]; tirai: boolean; posisi: Posisi; stasiun: IdStasiun[]; aksi: Map<string, number>; catat: Map<string, { v: string; n: number }>; ukur: Map<string, Ukuran>;
	kejutan: Map<string, { p: string; n: number }>; tanda: Map<string, "bintang" | "sorot" | "perlu">; nota: string[]; hubung: [string, string][];
	hip: Hipotesis[]; dx: { id: string; n: string; icd: string } | null; pesan: Map<string, { alasan: string; n: number }>; hasil: Set<string>; /** gambar yang sudah dibuka laporannya */ tafsir: Map<string, { pil: Record<string, number>; n: number }>; tindakan: Set<string>; resep: ItemResep[];
	edukasi: Map<string, { cara: "awam" | "medis"; n: number }>; teach: Map<string, { ok: boolean; n: number }>; soap: Record<"S" | "O" | "A" | "P", string>; dispo: string; kontrol: string; selesai: boolean;
	emosi: Record<Emosi, number>;
}
/** Lama simulasi tiap jenis kejadian (detik). */
const LAMA: Partial<Record<Jenis, number>> = { sikap: 12, tanya: 22, bebas: 4, tangan: 25, tirai: 5, posisi: 15, aksi: 12, ukur: 40, kejutan: 20, pesan: 20, hasil: 900, tafsir: 60, tindakan: 20, resep: 45, edukasi: 30, teach: 25, soap: 60, dispo: 15 };
const jepit = (x: number) => Math.max(0, Math.min(100, Math.round(x)));
const DASAR_EMO: Record<Emosi, number> = { percaya: 50, nyaman: 58, cemas: 35, paham: 25, nyeri: 5, koop: 70, puas: 50 };
const SIFAT_EMO: Record<string, Ubah> = { tenang: {}, cemas: { cemas: 22, nyaman: -8 }, pemalu: { percaya: -8, nyaman: -10 }, banyakbicara: { percaya: 6 }, kesal: { nyaman: -15, percaya: -10, koop: -12 }, tegar: { nyeri: -4 } };
/** Tindakan yang menyentuh pasien (butuh izin dan tangan bersih). Mengamati saja tidak termasuk. */
export const MENYENTUH = (aksi: string) => !/^(umum\.|napas\.|suhu\.siap|mata\.gerak|mata\.visus|saraf\.(senyum|lidah|lengan|gcs)|leher\.telan|perut\.lihat|antropo\.(bb|tb)|mulut\.(buka|sinar|aaa))/.test(aksi);

export class Encounter {
	readonly log: Kejadian[] = []; k: Keadaan; private dengar = new Set<(e: Kejadian) => void>(); private T = new Map<string, Tanya>(); private S = new Map<string, Sikap>(); private X = new Map<string, Kejutan>();
	/** nyata = waktu main sesungguhnya (detik), tidak dipakai menilai */ nyata = 0;
	constructor(readonly sk: Skenario, public mode: "belajar" | "mandiri" = "belajar") {
		for (const t of sk.tanya) this.T.set(t.id, t); for (const s of sk.sikap) this.S.set(s.id, s); for (const x of sk.kejutan) this.X.set(x.id, x); this.k = this.kosong();
	}
	private kosong(): Keadaan {
		const e = { ...DASAR_EMO }, tambah = (u?: Ubah) => { for (const [a, b] of Object.entries(u ?? {})) e[a as Emosi] = jepit(e[a as Emosi] + (b ?? 0)); }; tambah(SIFAT_EMO[this.sk.pasien.sifat]); for (const [a, b] of Object.entries(this.sk.pasien.emosi ?? {})) e[a as Emosi] = b!;
		return { sikap: new Map(), tanya: new Map(), ulang: 0, bebas: [], fakta: new Map(), tangan: [], tirai: false, posisi: "kursi", stasiun: [], aksi: new Map(), catat: new Map(), ukur: new Map(), kejutan: new Map(), tanda: new Map(), nota: [], hubung: [], hip: [], dx: null, pesan: new Map(), hasil: new Set(), tafsir: new Map(), tindakan: new Set(), resep: [], edukasi: new Map(), teach: new Map(), soap: { S: "", O: "", A: "", P: "" }, dispo: "", kontrol: "", selesai: false, emosi: e };
	}

	// ------------------------------------------------------------ kejadian
	pada(f: (e: Kejadian) => void): () => void { this.dengar.add(f); return () => this.dengar.delete(f); }
	kirim(j: Jenis, id: string, d?: unknown): Kejadian {
		if (this.k.selesai && !["tandai", "nota", "hubung"].includes(j)) return this.log[this.log.length - 1];
		const t = (this.log[this.log.length - 1]?.t ?? 0) + (LAMA[j] ?? 0), e: Kejadian = { n: this.log.length, t, j, id, ...(d === undefined ? {} : { d }) }; this.log.push(e); this.terap(e); for (const f of [...this.dengar]) f(e); return e;
	}
	/** Hasil angka langsung terbaca; gambar baru masuk catatan setelah pemain membukanya. */
	terbaca(id: string) { const p = this.sk.penunjang.find((x) => x.id === id); return this.k.hasil.has(id) && (!p?.gambar || p.gambar === "strip" || this.k.tafsir.has(id)); }
	get waktu() { return this.log[this.log.length - 1]?.t ?? 0; }
	punya(j: Jenis, id: string) { return this.log.some((e) => e.j === j && e.id === id); }
	private emo(u?: Ubah) { for (const [a, b] of Object.entries(u ?? {})) { let q = b ?? 0; if (this.sk.pasien.sifat === "cemas" && a === "cemas" && q > 0) q *= 1.4; if (this.sk.pasien.sifat === "kesal" && a === "nyaman" && q < 0) q *= 1.4; this.k.emosi[a as Emosi] = jepit(this.k.emosi[a as Emosi] + q); } }
	private fakta(f: Fakta[] | undefined, n: number) { for (const x of f ?? []) if (!this.k.fakta.has(x.id)) this.k.fakta.set(x.id, { ...x, n }); }
	private terap(e: Kejadian) {
		const k = this.k, d = (e.d ?? {}) as Record<string, any>;
		switch (e.j) {
			case "sikap": { const s = this.S.get(e.id); if (!s) break; const baru = !k.sikap.has(e.id); k.sikap.set(e.id, (k.sikap.get(e.id) ?? 0) + 1); if (baru) { this.emo(s.emo); this.fakta(s.f, e.n); } break; }
			case "tanya": { const t = this.T.get(e.id); if (!t) break; const x = k.tanya.get(e.id) ?? 0; k.tanya.set(e.id, x + 1); if (!x) { this.emo({ percaya: 1, ...(t.emo ?? {}) }); this.fakta(t.f, e.n); } else { k.ulang++; this.emo({ percaya: -2, koop: -1 }); } break; }
			case "bebas": k.bebas.push({ t: String(d.t ?? ""), id: d.id ?? null }); break;
			case "tangan": k.tangan.push({ n: e.n, cara: e.id }); if (k.tangan.length === 1) this.emo({ percaya: 4 }); break;
			case "tirai": k.tirai = e.id === "tutup"; if (k.tirai) this.emo({ nyaman: 4 }); break;
			case "posisi": k.posisi = e.id as Posisi; break;
			case "stasiun": if (!k.stasiun.includes(e.id as IdStasiun)) k.stasiun.push(e.id as IdStasiun); break;
			case "aksi": {
				const baru = !k.aksi.has(e.id); k.aksi.set(e.id, (k.aksi.get(e.id) ?? 0) + 1);
				if (MENYENTUH(e.id) && baru) { if (!this.adaIzin()) this.emo({ nyaman: -4, percaya: -2 }); if (!k.tangan.length) this.emo({ percaya: -1 }); }
				this.emo(d.emo as Ubah | undefined); if (d.nyeri && !baru) this.emo({ nyaman: -6, percaya: -4, koop: -4 }); break;
			}
			case "catat": k.catat.set(e.id, { v: String(d.v), n: e.n }); break;
			case "ukur": k.ukur.set(e.id, { v: (d.v as number[]).slice(), sah: d.sah !== false, teknik: (d.teknik as string[]) ?? [], n: e.n }); break;
			case "kejutan": { const p = this.X.get(e.id)?.pil.find((q) => q.id === d.p); k.kejutan.set(e.id, { p: String(d.p), n: e.n }); this.emo(p?.emo); break; }
			case "tandai": if (d.v) k.tanda.set(e.id, d.v); else k.tanda.delete(e.id); break;
			case "nota": if (d.hapus !== undefined) k.nota.splice(Number(d.hapus), 1); else k.nota.push(String(d.t).slice(0, 400)); break;
			case "hubung": { const a = String(d.a), b = String(d.b), i = k.hubung.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)); if (i >= 0) k.hubung.splice(i, 1); else if (a !== b) k.hubung.push([a, b]); break; }
			case "dxb": { const i = k.hip.findIndex((h) => h.id === e.id); if (d.hapus) { if (i >= 0) k.hip.splice(i, 1); if (k.dx?.id === e.id) k.dx = null; } else if (i < 0) k.hip.push({ id: e.id, n: String(d.n), icd: String(d.icd), dukung: [], lemah: [], bahaya: false }); else if (d.bahaya !== undefined) k.hip[i].bahaya = !!d.bahaya; else if (d.naik) { const j = Math.max(0, i - 1); [k.hip[i], k.hip[j]] = [k.hip[j], k.hip[i]]; } break; }
			case "bukti": { const h = k.hip.find((x) => x.id === e.id); if (!h) break; const b = String(d.b); h.dukung = h.dukung.filter((x) => x !== b); h.lemah = h.lemah.filter((x) => x !== b); if (d.a === "dukung") h.dukung.push(b); else if (d.a === "lemah") h.lemah.push(b); break; }
			case "dxkerja": k.dx = e.id ? { id: e.id, n: String(d.n), icd: String(d.icd) } : null; if (e.id && !k.hip.some((h) => h.id === e.id)) k.hip.push({ id: e.id, n: String(d.n), icd: String(d.icd), dukung: [], lemah: [], bahaya: false }); break;
			case "pesan": if (d.batal) k.pesan.delete(e.id); else k.pesan.set(e.id, { alasan: String(d.alasan ?? ""), n: e.n }); break;
			case "hasil": k.hasil.add(e.id); break; case "tafsir": k.tafsir.set(e.id, { pil: (d.pil as Record<string, number>) ?? {}, n: e.n }); break;
			case "tindakan": if (d.batal) k.tindakan.delete(e.id); else k.tindakan.add(e.id); break;
			case "resep": { const r = d as unknown as ItemResep, i = k.resep.findIndex((x) => x.id === r.id); if (i >= 0) k.resep[i] = r; else k.resep.push(r); break; }
			case "resephapus": k.resep = k.resep.filter((r) => r.id !== e.id); break;
			case "edukasi": { const baru = !k.edukasi.has(e.id); if (baru || d.cara === "awam") k.edukasi.set(e.id, { cara: d.cara, n: e.n }); this.emo(d.cara === "awam" ? { paham: baru ? 9 : 6, cemas: -2, puas: 2 } : { paham: baru ? 2 : 0, cemas: 2 }); break; }
			case "teach": k.teach.set(e.id, { ok: !!d.ok, n: e.n }); if (d.ok) this.emo({ paham: 6, percaya: 2 }); break;
			case "soap": k.soap[e.id as "S"] = String(d.t ?? ""); break;
			case "dispo": k.dispo = e.id; break; case "kontrol": k.kontrol = String(d.t ?? ""); break;
			case "selesai": k.selesai = true; break; default:
		}
	}

	// ------------------------------------------------------------ simpan dan lanjutkan
	simpan() { return { v: VERSI_ENC, sk: this.sk.id, skv: this.sk.versi, mode: this.mode, nyata: Math.round(this.nyata), log: this.log.map((e) => [e.t, e.j, e.id, ...(e.d === undefined ? [] : [e.d])]) }; }
	/** Buka simpanan. Data rusak atau versi lain tidak pernah menimpa simpanan lama: kembalikan null dan mulai baru. */
	static buka(sk: Skenario, s: any): Encounter | null {
		try {
			if (!s || s.v !== VERSI_ENC || s.sk !== sk.id || !Array.isArray(s.log)) return null; const e = new Encounter(sk, s.mode === "mandiri" ? "mandiri" : "belajar"); e.nyata = Number(s.nyata) || 0;
			for (const [t, j, id, d] of s.log as [number, Jenis, string, unknown?][]) { if (typeof id !== "string") continue; const k: Kejadian = { n: e.log.length, t: Number(t) || 0, j, id, ...(d === undefined ? {} : { d }) }; e.log.push(k); e.terap(k); }
			return e;
		} catch { return null; }
	}

	// ------------------------------------------------------------ anamnesis
	q(id: string) { return this.T.get(id); } sikap(id: string) { return this.S.get(id); } kejutan(id: string) { return this.X.get(id); }
	/** Pertanyaan yang sudah boleh ditanyakan (lanjutan terbuka setelah induknya terjawab). */
	tersedia(g?: GrupHx): Tanya[] { return this.sk.tanya.filter((t) => (!g || t.g === g) && (!t.buka || this.k.tanya.has(t.buka))); }
	adaIzin() { return [...this.k.sikap.keys()].some((s) => this.S.get(s)?.g === "izin"); }
	sudahSalam() { return [...this.k.sikap.keys()].some((s) => this.S.get(s)?.g === "salam"); }
	/** Kejutan yang harus ditanggapi sebelum aksi ini, bila belum. */
	perluTanggap(aksi: string): Kejutan | null { return this.sk.kejutan.find((x) => x.sebelum === aksi && !this.k.kejutan.has(x.id)) ?? null; }
	tanggapan(id: string): Tanggapan | null { const p = this.k.kejutan.get(id); return p ? this.X.get(id)?.pil.find((q) => q.id === p.p) ?? null : null; }
	transkrip(): Baris[] {
		const o: Baris[] = [], lihat = new Map<string, number>();
		for (const e of this.log) {
			const d = (e.d ?? {}) as Record<string, any>;
			if (e.j === "sikap") { const s = this.S.get(e.id); if (s) { o.push({ n: e.n, siapa: "dokter", t: d.t ?? s.d }); if (s.j) o.push({ n: e.n, siapa: "pasien", t: d.jawab ?? s.j, m: s.m }); } }
			else if (e.j === "tanya") { const t = this.T.get(e.id); if (!t) continue; const x = lihat.get(e.id) ?? 0; lihat.set(e.id, x + 1); o.push({ n: e.n, siapa: "dokter", t: d.t ?? t.d }); if (x && t.ulang) o.push({ n: e.n, siapa: "pasien", t: t.ulang, m: t.m }); else for (const j of Array.isArray(t.j) ? t.j : [t.j]) o.push({ n: e.n, siapa: "pasien", t: x ? `Seperti yang tadi, Dok. ${j}` : j, m: t.m, ...(t.tunjuk ? { tunjuk: t.tunjuk } : {}) }); }
			else if (e.j === "bebas" && !d.id) { o.push({ n: e.n, siapa: "dokter", t: String(d.t) }, { n: e.n, siapa: "pasien", t: "Maaf, Dok, maksudnya bagaimana, ya?", m: "bingung" }); }
			else if (e.j === "kejutan") { const x = this.X.get(e.id), p = x?.pil.find((q) => q.id === d.p); if (x && p) o.push({ n: e.n, siapa: "pasien", t: x.p, m: x.m }, { n: e.n, siapa: "dokter", t: p.t }, { n: e.n, siapa: "pasien", t: p.j, m: p.m }); }
			else if (e.j === "edukasi") { const q = this.sk.edukasi.find((x) => x.id === e.id); if (q) o.push({ n: e.n, siapa: "dokter", t: d.cara === "awam" ? q.awam : q.medis }, { n: e.n, siapa: "pasien", t: d.cara === "awam" ? "Oh begitu. Baik, Dok." : "Emm… iya, Dok.", m: d.cara === "awam" ? "lega" : "bingung" }); }
		}
		return o;
	}

	// ------------------------------------------------------------ pemeriksaan
	/** Nilai temuan menurut skenario; yang tidak ditulis berarti normal. */
	sebenarnya(px: string): string { return this.sk.px[px] ?? TEMUAN.get(px)?.normal ?? ""; }
	siapCatat(px: string): boolean { const d = TEMUAN.get(px); return !!d && d.perlu.every((p) => p.split("|").some((a) => this.k.aksi.has(a))); }
	/** Aksi yang masih kurang untuk menilai satu temuan. */
	kurang(px: string): string[] { return (TEMUAN.get(px)?.perlu ?? []).filter((p) => !p.split("|").some((a) => this.k.aksi.has(a))); }
	statusSt(st: IdStasiun): StatusCatat { const t = temuanSt(st), uk = { suhu: ["suhu"], nadi: ["nadi"], napas: ["rr"], tensi: ["td"], saturasi: ["spo2"], antropo: ["bb", "tb", "lila"] }[st as string] ?? []; if (t.some((x) => this.k.catat.has(x.id)) || uk.some((u) => this.k.ukur.has(u))) return t.some((x) => { const c = this.k.catat.get(x.id); return c && c.v !== x.normal && c.v !== "takdapat"; }) ? "ada" : "tidak"; return [...this.k.aksi.keys()].some((a) => a.startsWith(st + ".")) ? "belumcatat" : "belumperiksa"; }

	// ------------------------------------------------------------ buku catatan
	/** Semua hal yang benar-benar diperoleh, siap dipakai sebagai bukti, isi SOAP, atau tautan. */
	catatan(): { id: string; g: Fakta["g"]; t: string; s: StatusCatat; n: number }[] {
		const o: { id: string; g: Fakta["g"]; t: string; s: StatusCatat; n: number }[] = []; for (const f of this.k.fakta.values()) o.push({ id: f.id, g: f.g, t: f.t, s: f.s, n: f.n });
		for (const [id, u] of this.k.ukur) o.push({ id: "ttv." + id, g: "temuan", t: teksUkur(id, u.v) + (u.sah ? "" : " (teknik keliru, ulangi)"), s: u.sah ? (diLuarNormal(id, u.v, this.sk) ? "ada" : "tidak") : "takdapat", n: u.n });
		for (const d of KAMUS) { const c = this.k.catat.get(d.id); if (c) o.push({ id: d.id, g: "temuan", t: `${d.n}: ${c.v === "takdapat" ? "tidak dapat dinilai" : d.p[c.v] ?? c.v}`, s: c.v === "takdapat" ? "takdapat" : c.v === d.normal ? "tidak" : "ada", n: c.n }); }
		for (const p of this.sk.penunjang) if (this.terbaca(p.id)) for (const h of p.hasil) o.push({ id: `pn.${p.id}.${h.n}`, g: "penunjang", t: `${h.n}: ${h.v}${h.u ? " " + h.u : ""}${h.r ? ` (rujukan ${h.r})` : ""}`, s: h.k && h.k !== "normal" ? "ada" : "tidak", n: 0 });
		return o;
	}
	/** Daftar baku yang belum disentuh; sama untuk semua pasien sehingga tidak membocorkan jawaban. */
	belum(): { t: string; s: StatusCatat }[] {
		const o: { t: string; s: StatusCatat }[] = []; for (const [g, n] of Object.entries(GRUP_HX) as [GrupHx, string][]) if (!this.sk.tanya.some((t) => t.g === g && this.k.tanya.has(t.id))) o.push({ t: n, s: "belumtanya" });
		if (![...this.k.fakta.values()].some((f) => f.g === "alergi")) o.push({ t: "Alergi", s: "belumtanya" }); for (const st of this.sk.stasiun) { const s = this.statusSt(st); if (s === "belumperiksa" || s === "belumcatat") o.push({ t: NAMA_ST[st], s }); } return o;
	}
	teksStatus(s: StatusCatat) { return STATUS_CATAT[s]; }
}

// ---------------------------------------------------------------- tanda vital
export const NAMA_UKUR: Record<string, [string, string]> = { td: ["Tekanan darah", "mmHg"], nadi: ["Nadi", "x/menit"], rr: ["Napas", "x/menit"], suhu: ["Suhu", "°C"], spo2: ["SpO₂", "%"], bb: ["Berat badan", "kg"], tb: ["Tinggi badan", "cm"], lila: ["Lingkar lengan atas", "cm"] };
export const angka = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");
export const teksUkur = (id: string, v: number[]) => `${NAMA_UKUR[id]?.[0] ?? id} ${id === "td" ? `${v[0]}/${v[1]}` : angka(v[0])} ${NAMA_UKUR[id]?.[1] ?? ""}`.trim();
/** Nilai sebenarnya menurut skenario. */
export function nilaiTtv(id: string, sk: Skenario): number[] { const t = sk.ttv; return ({ td: [t.sis, t.dia], nadi: [t.nadi], rr: [t.rr], suhu: [t.suhu], spo2: [t.spo2], bb: [t.bb], tb: [t.tb], lila: [t.lila] } as Record<string, number[]>)[id] ?? []; }
/** Selisih yang masih wajar untuk pengukuran manual. */
export const TOLERANSI: Record<string, number> = { td: 6, nadi: 6, rr: 2, suhu: 0.2, spo2: 1, bb: 0.5, tb: 1, lila: 0.6 };
export const tepatUkur = (id: string, v: number[], sk: Skenario) => { const b = nilaiTtv(id, sk); return b.length > 0 && b.every((x, i) => Math.abs((v[i] ?? NaN) - x) <= TOLERANSI[id]); };
/** Penanda di luar kisaran umum dewasa. Hanya dipakai memberi warna catatan; anak memakai kisaran lain sehingga tidak ditandai. */
export function diLuarNormal(id: string, v: number[], sk: Skenario): boolean { if (sk.pasien.umur < 18) return false; const x = v[0]; return id === "td" ? x >= 140 || x < 90 || v[1] >= 90 || v[1] < 60 : id === "nadi" ? x > 100 || x < 60 : id === "rr" ? x > 20 || x < 12 : id === "suhu" ? x >= 37.5 || x < 35.5 : id === "spo2" ? x < 95 : false; }
