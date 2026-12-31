/**
 * Radiologi — logika tugas tanpa tampilan: menyusun soal dari bukti yang tersedia, menilai, dan menyusun pembahasan.
 * Setiap jenis tugas hanya ditawarkan bila kasusnya punya kunci yang sah untuk tugas itu.
 */
import { kecil } from "../rl/dasar";
import { acakBenih, idUpaya, type Yakin } from "../rl/inti";
import type { Pandang, TandaR } from "./penampil";
import { KASUS_R, TEKNIS, kasusR, kasusSiap, type KasusR } from "./kasus";
import { irisTerbesar, isiPoligon, letakToraks, nilaiBatas, nilaiIris, nilaiTitik, selaras, type NilaiBatas, type NilaiTitik } from "./nilai";
import type { Studi } from "./studi";
import { NORMAL, TEMUAN, temuan, type Temuan } from "./temuan";
import { VIGNET } from "./vignet";

export type JTugas = "tafsir" | "ada" | "lokasi" | "iris" | "batas" | "struktur" | "ubah" | "tampilan" | "mutu" | "lapor" | "koreksi" | "konsulen" | "bertahap" | "ajar";
export const NAMA_J: Record<JTugas, [string, string]> = { tafsir: ["Interpretasi", "scan-eye"], ada: ["Ada temuan?", "circle-help"], lokasi: ["Lokasi", "map-pin"], iris: ["Berburu irisan", "layers"], batas: ["Batas lesi", "pencil"], struktur: ["Anatomi citra", "scan-search"], ubah: ["Perubahan", "git-compare"], tampilan: ["Pilih tampilan", "contrast"], mutu: ["Mutu citra", "shield-question-mark"], lapor: ["Laporan", "file-text"], koreksi: ["Koreksi laporan", "file-pen"], konsulen: ["Konsulen bertanya", "messages-square"], bertahap: ["Rekonstruksi kasus", "list-tree"], ajar: ["Ajarkan kembali", "presentation"] };
export interface Opsi { id: string; t: string; s?: string }
export interface ButirR {
	k: string; j: JTugas; b: number; /** pemain pada mode dua orang */ pm?: 1 | 2; /** target untuk struktur atau pertanyaan temuan tertentu */ tg?: string; /** pilihan dibatasi (duel dua pola) */ op?: string[]; /** vignet fiktif */ vg?: string;
	pd?: Pandang; td?: TandaR; pilih?: string; ciri?: string; y?: Yakin; teks?: Record<string, string>; cek?: string[]; h?: number; tahap?: number; revisi?: [number, string, string][]; jejak?: { q: string; p: string; b: boolean }[];
	kunci?: boolean; up?: string; w?: number; hasil?: Hasil; /** jawaban lama yang diputar ulang */ lama?: { pd?: Pandang; td?: TandaR; pilih?: string; ciri?: string; y?: Yakin };
}
export interface Skor { j: "interpretasi" | "deskripsi" | "lokasi" | "komunikasi" | "mutu" | "anatomi"; b: number; n: number }
export interface Hasil { benar?: boolean; skor: Skor[]; titik?: NilaiTitik; batas?: NilaiBatas; iris?: ReturnType<typeof nilaiIris>; catatan?: string }

/** Tugas yang sah untuk satu kasus menurut buktinya. */
export function tugasSah(k: KasusR): JTugas[] {
	if (k.bukti === "teknis") return ["mutu", "ada"]; if (k.bukti === "diskusi") return ["ajar"]; const L: JTugas[] = ["tafsir", "ada"], spasial = (k.bukti === "kotak" || k.bukti === "mask") && !NORMAL.has(k.tem[0]);
	if (k.waktu) return ["ubah"]; if (spasial && !(k.bukti === "kotak" && k.tem[0] === "kardio")) L.push("lokasi"); if (k.bukti === "mask" && k.mod !== "XR") L.push("iris", "batas"); if (k.bukti === "mask" && k.mod === "XR" && k.asal === "sintetis") L.push("batas"); if (/^s(08|09|10|11|12|13|14)$/.test(k.id)) L.push("struktur"); if (TAMPIL[k.tem[0]] && (k.asal === "impor" ? k.mod === "CT" && k.bukti !== "gambar" : k.mod === "CT" || k.tem[0] === "ms")) L.push("tampilan");
	L.push("lapor", "konsulen", "ajar"); if (k.resep || k.bukti === "kotak") L.push("koreksi"); if (VIGNET.some((v) => v.k === k.id)) L.push("bertahap"); return L;
}
/** Tampilan yang paling membantu menurut materi temuan: [kunci, alasan]. */
export const TAMPIL: Record<string, [string, string]> = { sdh: ["subdural", "Jendela otak yang sempit membuat darah tipis menyatu dengan tulang. Jendela subdural lebih lebar sehingga keduanya terpisah."], edh: ["subdural", "Jendela lebih lebar memisahkan darah dari tulang; lanjutkan dengan jendela tulang untuk mencari fraktur."], infark: ["stroke", "Perbedaan otak sehat dan infark hanya beberapa HU. Jendela sempit membuatnya lebih mudah terlihat."], lesih: ["hati", "Jendela hati yang sempit menonjolkan beda kecil antara lesi dan jaringan hati."], abses: ["hati", "Jendela sempit memperjelas dinding dan isi rongga."], meta: ["hati", "Jendela sempit memperjelas bercak kecil."], kavit: ["paru", "Dinding kavitas dan nodul kecil hanya jelas pada jendela paru."], ms: ["FLAIR", "FLAIR menekan sinyal cairan, sehingga lesi di tepi ventrikel tidak tertutup cairan yang terang seperti pada T2."], ich: ["otak", "Jendela otak sudah cukup karena darah jauh lebih padat daripada otak di sekelilingnya."] };

// ---------------------------------------------------------------- menyusun pilihan
/** Empat pilihan temuan: satu kunci dan tiga pengecoh yang tidak termasuk label sumber. */
export function opsiTemuan(k: KasusR, benih: number, n = 4): Opsi[] { const A = acakBenih(`o${benih}${k.id}`), t = temuan(k.tem[0]), lain = [...t.ddx, ...TEMUAN.filter((x) => x.reg === t.reg && [...x.mod, ...(x.juga ?? [])].includes(k.mod)).map((x) => x.id)].filter((x, i, L) => L.indexOf(x) === i && !k.tem.includes(x) && x !== t.id && !(NORMAL.has(x) && NORMAL.has(t.id)) && [...temuan(x).mod, ...(temuan(x).juga ?? [])].includes(k.mod)); return A.kocok([t.id, ...lain.slice(0, n - 1)]).map((id) => ({ id, t: temuan(id).t })); }
export function opsiCiri(k: KasusR, benih: number, op?: string[]): Opsi[] { const A = acakBenih(`c${benih}${k.id}`); return A.kocok(opsiB(k, benih, op).map((o) => ({ id: o.id, t: temuan(o.id).ciri }))); }
/** Pilihan temuan untuk satu butir: dibatasi pada duel, selain itu empat pilihan biasa. */
export const opsiB = (k: KasusR, benih: number, op?: string[]): Opsi[] => (op?.length ? acakBenih(`d${benih}`).kocok(op).map((id) => ({ id, t: temuan(id).t })) : opsiTemuan(k, benih));
export const opsiUbah: Opsi[] = [{ id: "ubah", t: "Ada lesi baru atau yang membesar" }, { id: "stabil", t: "Tidak ada perubahan berarti" }, { id: "tidak", t: "Tidak dapat dibandingkan" }];
export const opsiAda = (tg?: string): Opsi[] => [{ id: "ada", t: tg ? `Ada ${kecil(temuan(tg).t)}` : "Ada temuan" }, { id: "tidak", t: tg ? `Tidak tampak ${kecil(temuan(tg).t)}` : "Tidak tampak temuan target" }, { id: "nilai", t: "Tidak dapat dinilai" }];
export const opsiMutu = (benih: number): Opsi[] => acakBenih("m" + benih).kocok(Object.entries(TEKNIS)).map(([id, [t]]) => ({ id, t }));

// ---------------------------------------------------------------- laporan latihan dengan satu kekeliruan
export interface Koreksi { baris: { id: string; t: string }[]; salah: string; betul: string; bukti: string }
export function susunKoreksi(k: KasusR, st: Studi, benih: number): Koreksi {
	const A = acakBenih(`l${benih}${k.id}`), B: { id: string; t: string; x?: string; b?: string }[] = [], sisi = (s: number) => (s < 0 ? "kanan" : "kiri");
	if (k.resep && st.sim) {
		const q = st.sim, j = k.resep.j, n = j === "normal"; B.push({ id: "tek", t: "CT kepala tanpa kontras, irisan aksial.", x: "CT kepala dengan kontras, irisan koronal.", b: "Bidang irisannya aksial dan tidak ada penyangatan pembuluh." });
		if (n) B.push({ id: "tem", t: "Tidak tampak perdarahan pada irisan yang tersedia.", x: "Tampak perdarahan di sisterna basal.", b: "Sisterna basal berwarna gelap, sesuai cairan." }, { id: "kal", t: "Kalsifikasi pleksus koroid dan falks tampak fisiologis.", x: "Titik putih di pleksus koroid adalah perdarahan intraventrikel.", b: "Letaknya khas dan sangat padat, sesuai kalsifikasi." }, { id: "mid", t: "Garis tengah lurus.", x: "Garis tengah bergeser 8 mm ke kiri.", b: "Falks dan ventrikel berada di tengah." });
		else { const BT: Record<string, [string, string]> = { edh: ["cembung ganda seperti lensa", "sabit memanjang"], sdh: ["sabit mengikuti permukaan otak", "cembung ganda seperti lensa"], "sdh-kronik": ["sabit yang lebih gelap daripada otak", "sabit yang lebih putih daripada otak"], ich: ["gumpalan putih di dalam jaringan otak", "gumpalan putih yang menempel tulang"], sah: ["darah yang mengisi ruang cairan", "gumpalan darah di dalam jaringan otak"], ivh: ["darah di dalam ventrikel", "darah di sulkus konveksitas"], infark: ["daerah gelap yang mengikuti wilayah pembuluh", "daerah putih yang mengikuti wilayah pembuluh"] }, [a, c] = BT[j]; B.push({ id: "ben", t: `Tampak ${a}.`, x: `Tampak ${c}.`, b: `Yang terlihat ${a}.` }); if (q.sisi) B.push({ id: "sis", t: `Kelainan berada di sisi ${sisi(q.sisi)} pasien.`, x: `Kelainan berada di sisi ${sisi(-q.sisi)} pasien.`, b: `Kiri gambar adalah kanan pasien, jadi letaknya di sisi ${sisi(q.sisi)}.` }); if (q.geser >= 3 && q.sisi) B.push({ id: "mid", t: `Garis tengah bergeser ke ${sisi(-q.sisi)} sekitar ${Math.round(q.geser)} mm.`, x: "Garis tengah tidak bergeser.", b: `Struktur garis tengah terdorong menjauhi kelainan sekitar ${Math.round(q.geser)} mm.` }); if (j !== "ivh") B.push({ id: "ven", t: "Tidak tampak darah di ventrikel.", x: "Tampak darah mengisi kedua ventrikel lateral.", b: "Cairan ventrikel tetap gelap." }); }
		B.push({ id: "bat", t: "Citra ini tidak menentukan penyebab atau waktu kejadian dengan pasti.", x: "Citra ini memastikan waktu kejadian kurang dari satu jam.", b: "Umur perdarahan dan waktu awitan tidak bisa dipastikan dari satu CT." });
	} else {
		const a = st.acuan[0], q = a?.kotak?.[0], w = st.seri[0].w / 1024, l = q ? letakToraks((q[0] + q[2] / 2) / w, (q[1] + q[3] / 2) / w) : "", lb = l.split(" "), bl = lb[0] === "kanan" ? "kiri" : "kanan", t = temuan(a?.id ?? k.tem[0]); B.push({ id: "tek", t: `Foto toraks proyeksi ${k.view}.`, x: `Foto toraks proyeksi ${k.view === "PA" ? "lateral" : "PA"}.`, b: `Proyeksi yang tercatat adalah ${k.view}.` }, { id: "tem", t: `Tampak ${kecil(t.t)}.`, x: `Tampak ${kecil(temuan(t.ddx.find((d) => !k.tem.includes(d) && !NORMAL.has(d)) ?? t.ddx[0]).t)}.`, b: `Sumber menandai ${kecil(t.t)}.` }); if (l && t.id !== "kardio") B.push({ id: "let", t: `Letaknya di hemitoraks ${lb[0]}, bagian ${lb[1]}.`, x: `Letaknya di hemitoraks ${bl}, bagian ${lb[1]}.`, b: `Kotak sumber berada di sisi ${lb[0]} pasien.` }); B.push({ id: "bat", t: "Satu proyeksi tidak cukup untuk memastikan penyebabnya.", x: "Foto ini sudah memastikan penyebabnya.", b: "Foto polos menunjukkan pola, bukan penyebab." }, { id: "lam", t: "Perbandingan dengan foto sebelumnya disarankan.", x: "Foto lama tidak perlu dibandingkan.", b: "Foto lama membantu membedakan kelainan baru dan lama." });
	}
	const bisa = B.filter((x) => x.x && x.id !== "tek"), s = A.ambil(bisa); return { baris: B.map((x) => ({ id: x.id, t: x === s ? x.x! : x.t })), salah: s.id, betul: s.t, bukti: s.b! };
}

// ---------------------------------------------------------------- konsulen bercabang
export interface Tanya { id: string; q: string; o: [string, boolean][]; a: string }
/** Pertanyaan berikutnya tergantung jawaban sebelumnya: salah menyebut temuan → diminta membuktikan dulu; benar → langsung ke pembeda. */
export function tanyaKonsulen(k: KasusR, jejak: { q: string; p: string; b: boolean }[], benih: number): Tanya | null {
	const t = temuan(k.tem[0]), A = acakBenih(`q${benih}${k.id}${jejak.length}`), n = jejak.length, akhir = jejak[n - 1], ada = (q: string) => jejak.some((x) => x.q === q); if (n >= 5) return null;
	const buat = (id: string, q: string, b: string, s: string[], a: string): Tanya => ({ id, q, o: A.kocok([[b, true], ...s.filter((x) => x && x !== b).slice(0, 2).map((x) => [x, false])] as [string, boolean][]), a }), dd = t.ddx.filter((d) => !k.tem.includes(d)).map(temuan);
	if (!n) return buat("temuan", "Sebutkan temuan utamanya.", t.t, dd.map((d) => d.t), t.beda); if (akhir.q === "temuan" && !akhir.b) return buat("bukti", "Tunjukkan buktinya. Apa yang sebenarnya terlihat?", t.ciri, dd.map((d) => d.ciri), `Yang terlihat: ${kecil(t.ciri)}. ${t.beda}`); if (!ada("pembeda") && dd[0]) return buat("pembeda", `Mengapa bukan ${kecil((dd.find((d) => d.t === akhir.p) ?? dd[0]).t)}?`, t.beda, dd.map((d) => d.beda), t.beda);
	const L = t.tanya ?? []; for (let i = 0; i < L.length; i++) if (!ada("m" + i)) return buat("m" + i, L[i][0], L[i][1][0], L[i][1].slice(1), L[i][2]); if (!ada("batas")) return buat("batas", "Apa yang belum bisa Anda simpulkan dari citra ini?", t.batas, ["Tidak ada, citra ini sudah memastikan semuanya", "Hanya nama pasiennya"], t.batas); return null;
}
/** Rubrik laporan: butir yang dicentang sendiri sesudah membandingkan. `kata` hanya membantu menandai yang mungkin sudah ditulis. */
export function rubrikLapor(k: KasusR, st: Studi): { id: string; t: string; kata: RegExp }[] { const t = temuan(k.tem[0]), q = st.sim, L: { id: string; t: string; kata: RegExp }[] = [{ id: "tek", t: k.mod === "XR" ? `Menyebut foto toraks dan proyeksi${k.view ? ` ${k.view}` : ""}` : `Menyebut ${k.mod}${st.seri.length > 1 ? " dan sekuens atau fasenya" : ""}`, kata: /\b(ct|mri|foto|toraks|thorax|usg|ap|pa|aksial|kontras|flair)\b/i }, { id: "tem", t: `Menyebut ${kecil(t.t)} dengan ciri yang terlihat`, kata: new RegExp(t.t.split(" ")[0].slice(0, 6) + "|" + t.en.split(" ")[0].slice(0, 6), "i") }]; if (q?.sisi || k.bukti === "kotak") L.push({ id: "sis", t: `Menyebut sisi dan letaknya${q?.sisi ? ` (${q.sisi < 0 ? "kanan" : "kiri"}, ${q.lokasi})` : ""}`, kata: /kanan|kiri|temporal|frontal|parietal|basal|apeks|atas|bawah/i }); if (q && q.geser >= 3) L.push({ id: "mid", t: "Menilai garis tengah", kata: /garis tengah|midline|geser/i }); L.push({ id: "neg", t: "Menyebut hal penting yang tidak tampak", kata: /tidak (tampak|ada|terlihat)|tanpa/i }, { id: "kes", t: "Kesan singkat yang menjawab pertanyaan klinis", kata: /kesan|sesuai|kemungkinan|curiga/i }, { id: "bat", t: "Menyebut keterbatasan", kata: /batas|korelasi|tidak (bisa|dapat)|disarankan|perlu/i }); return L; }

// ---------------------------------------------------------------- menilai
/** Nilai satu butir. Dipanggil sekali saat jawaban dikunci. */
export function nilaiButir(b: ButirR, k: KasusR, st: Studi): Hasil {
	const t = temuan(k.tem[0]), I = (x: boolean): Skor => ({ j: "interpretasi", b: x ? 1 : 0, n: 1 });
	if (b.j === "tafsir" || b.j === "bertahap") { const ok = b.pilih !== undefined && k.tem.includes(b.pilih); return { benar: ok, skor: [I(ok), ...(b.ciri !== undefined ? [{ j: "deskripsi" as const, b: k.tem.includes(b.ciri) ? 1 : 0, n: 1 }] : [])] }; }
	if (b.j === "ada") { const kc = k.bukti === "teknis" ? "nilai" : b.tg ? (k.tem.includes(b.tg) ? "ada" : "tidak") : NORMAL.has(k.tem[0]) ? "tidak" : "ada", ok = b.pilih === kc; return { benar: ok, skor: [kc === "nilai" ? { j: "mutu", b: ok ? 1 : 0, n: 1 } : I(ok)], catatan: kc }; }
	if (b.j === "mutu") { const ok = b.pilih === (k.tek ?? "cukup"); return { benar: ok, skor: [{ j: "mutu", b: ok ? 1 : 0, n: 1 }] }; }
	if (b.j === "lokasi") { const q = b.td?.titik?.[0], A = st.acuan.filter((a) => a.id === "l" || a.id === (b.tg ?? k.tem[0])); if (!q || !A.length || A.some((a) => !selaras(st, a))) return { skor: [], catatan: "Tidak dinilai: tidak ada kunci lokasi yang selaras dengan citra ini." }; const n = nilaiTitik(st.seri[q.s], q.i, q.x, q.y, A); return { benar: n.benar, titik: n, skor: [{ j: "lokasi", b: n.benar ? 1 : 0, n: 1 }] }; }
	if (b.j === "struktur") { const q = b.td?.titik?.[0], s = st.struktur?.find((x) => x.id === b.tg); if (!q || !s) return { skor: [] }; const n = nilaiTitik(st.seri[q.s], q.i, q.x, q.y, [{ id: s.id, t: s.t, mask: s.mask, pos: s.pos, sumber: "" }]); return { benar: n.benar, titik: n, skor: [{ j: "anatomi", b: n.benar ? 1 : 0, n: 1 }] }; }
	if (b.j === "iris") { const n = nilaiIris(b.td?.iris ?? [], st.acuan[0]?.pos ?? []); return { benar: n.benar, iris: n, skor: [{ j: "lokasi", b: n.benar ? 1 : 0, n: 1 }] }; }
	if (b.j === "batas") { const a = st.acuan[0], i = irisBatas(b, st), s = st.seri[0], g = (b.td?.garis ?? []).filter((x) => x.i === i).map((x) => x.p); if (!a || !selaras(st, a)) return { skor: [], catatan: "Mask acuan tidak selaras dengan citra, jadi tidak dinilai." }; const n = nilaiBatas(isiPoligon(g, s.w, s.h), a.mask?.(i) ?? null); return n.dinilai ? { benar: n.dice >= .7, batas: n, skor: [{ j: "lokasi", b: Math.round(n.dice * 100) / 100, n: 1 }] } : { batas: n, skor: [], catatan: n.mengapa }; }
	if (b.j === "ubah") { const ok = b.pilih === "ubah", q = b.td?.titik?.[0], n = q ? nilaiTitik(st.seri[q.s], q.i, q.x, q.y, st.acuan) : undefined; return { benar: ok, titik: n, skor: [I(ok), ...(n ? [{ j: "lokasi" as const, b: n.benar ? 1 : 0, n: 1 }] : [])] }; }
	if (b.j === "tampilan") { const ok = b.pilih === TAMPIL[k.tem[0]]?.[0]; return { benar: ok, skor: [I(ok)] }; } if (b.j === "koreksi") { const q = susunKoreksi(k, st, b.b), ok = b.pilih === q.salah; return { benar: ok, skor: [I(ok)] }; }
	if (b.j === "konsulen") { const L = b.jejak ?? [], n = L.filter((x) => x.b).length; return { benar: L.length ? n * 2 >= L.length && L[0].b : undefined, skor: [{ j: "komunikasi", b: n, n: L.length }] }; }
	if (b.j === "lapor") { const R = rubrikLapor(k, st), c = (b.cek ?? []).length; return { skor: [{ j: "komunikasi", b: c, n: R.length }], catatan: "Dinilai sendiri memakai rubrik; tidak masuk skor otomatis." }; } void t; return { skor: [], catatan: "Tidak ada skor otomatis untuk tugas ini." };
}
/** Irisan yang diarsir: yang dipilih dari area acuan terbesar, supaya semua orang menilai irisan yang sama. */
export const irisBatas = (_b: ButirR, st: Studi): number => (st.seri[0].n > 1 && st.acuan[0] ? irisTerbesar(st.acuan[0]) : 0);

// ---------------------------------------------------------------- petunjuk bertingkat
export function petunjuk(b: ButirR, k: KasusR, st: Studi): string[] {
	const t = temuan(k.tem[0]), L: string[] = []; if (k.mod === "XR") L.push("Ikuti tepi: sudut kostofrenikus, diafragma, tepi jantung, lalu bandingkan paru kanan dan kiri."); else if (k.reg === "kpl") L.push(st.seri[0].hu ? "Gulir seluruh irisan. Periksa tepi tulang dengan jendela subdural, sisterna basal, lalu ventrikel." : "Bandingkan sekuens yang tersedia pada irisan yang sama, terutama di sekitar ventrikel."); else if (k.mod === "US") L.push("Cari garis pleura dulu, lalu lihat apa yang muncul di bawahnya."); else L.push("Periksa hati, ginjal, aorta, lalu ruang di antara organ.");
	const a = st.acuan[0]; if (a && !NORMAL.has(k.tem[0])) { if (a.kotak) { const [x, y, w, h] = a.kotak[0], f = st.seri[0].w / 1024; L.push(`Perhatikan bagian ${letakToraks((x + w / 2) / f, (y + h / 2) / f)} dada.`); } else if (a.pos?.length && st.seri[0].n > 1) L.push(`Temuannya ada di antara irisan ${a.pos[0] + 1} dan ${a.pos[a.pos.length - 1] + 1}.`); } else L.push("Pastikan dulu apakah kedua sisi benar-benar berbeda."); L.push(`Ciri kunci: ${kecil(t.ciri)}.`); return b.j === "lokasi" || b.j === "iris" ? L.slice(0, 2) : L;
}

// ---------------------------------------------------------------- menyusun sesi
export interface SesiR { id: string; m: string; judul: string; /** ujian buta: tidak ada petunjuk topik dan tautan ditunda */ buta: boolean; /** id penyakit asal sesi bertopik */ dz?: string; B: ButirR[]; i: number; t0: number; usai?: number; /** detik per butir, 0 = santai */ waktu?: number; asal?: { p: string; t: string; dz?: string; tab?: string }; pm?: [string, string]; /** ringkasan dibuka */ akhir?: boolean; kartu?: string[] }
export const sesiBaru = (m: string, judul: string, B: ButirR[], o: Partial<SesiR> = {}): SesiR => ({ id: idUpaya(), m, judul, buta: false, B, i: 0, t0: Date.now(), ...o });
export interface Saring { reg?: string; mod?: string; tem?: string[]; asal?: ("asli" | "semi" | "sintetis")[]; dz?: string }
export const saring = (S: Saring, L = kasusSiap()): KasusR[] => L.filter((k) => (!S.reg || k.reg === S.reg) && (!S.mod || k.mod === S.mod) && (!S.tem || S.tem.includes(k.tem[0])) && (!S.asal || S.asal.includes(k.asal as "asli")) && (!S.dz || temuan(k.tem[0]).dz.some(([d]) => d === S.dz)));
/** Pilih kasus: yang belum pernah dikerjakan didahulukan, temuan diselang-seling, dan studi yang sama tidak muncul dua kali. */
export function pilihKasus(L: KasusR[], n: number, sudah: Map<string, number>, benih: number): KasusR[] { const A = acakBenih("p" + benih), O = A.kocok(L).sort((a, b) => (sudah.get(a.id) ?? 0) - (sudah.get(b.id) ?? 0)), H: KasusR[] = [], hit = new Map<string, number>(); while (H.length < n && O.length) { let j = 0, q = Infinity; for (let i = 0; i < O.length; i++) { const s = (hit.get(O[i].tem[0]) ?? 0) * 10 + (sudah.get(O[i].id) ?? 0) * 6 + i * .02; if (s < q) { q = s; j = i; } } const [k] = O.splice(j, 1); H.push(k); hit.set(k.tem[0], (hit.get(k.tem[0]) ?? 0) + 1); } return A.kocok(H); }
export const temuanSering = (L: Temuan[]) => L.map((t) => t.id);
export const semuaKasus = () => KASUS_R; export { kasusR };
