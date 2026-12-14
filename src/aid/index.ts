/**
 * MedPro 3.0 — kamus anatomi Indonesia untuk setiap struktur atlas 3D (kunci = nama Inggris Z-Anatomy tanpa sufiks sisi).
 * Isi ditulis dalam format ringkas (lihat a-*.ts) lalu diurai saat pertama dipakai. Struktur berpola (vertebra, kosta,
 * falang, diskus, segmen…) dibuat oleh generator agar konsisten.
 */
import { A_TULANG } from "./a-tulang";
import { A_SENDI } from "./a-sendi";
import { A_OTOT } from "./a-otot";
import { A_OTOT2 } from "./a-otot2";
import { A_PEMBULUH, GEN_PEMBULUH } from "./a-pembuluh";
import { A_PEMBULUH2 } from "./a-pembuluh2";
import { A_SARAF, GEN_SARAF } from "./a-saraf";
import { A_SARAF2 } from "./a-saraf2";
import { A_ORGAN, GEN_ORGAN } from "./a-organ";
import { A_LIMFE } from "./a-limfe";
import { A_KULIT, GEN_KULIT } from "./a-kulit";
import { A_FEMALE, GEN_FEMALE, ALIAS_FEMALE } from "./a-female";

export interface AInfo {
	la?: string; id?: string; aw?: string; d?: string; k?: string; j?: string;
	/** otot */ o?: string; i?: string; v?: string; a?: string; p?: string;
	/** saraf */ r?: string; m?: string; s?: string; l?: string;
	/** pembuluh */ f?: string; b?: string; t?: string;
	/** limfe */ dr?: string; to?: string;
	gen?: boolean;
}
export const AINFO_LABEL: [keyof AInfo, string, string][] = [
	["o", "Origo", "📍"], ["i", "Insersio", "🎯"], ["v", "Inervasi", "⚡"], ["a", "Aksi", "💪"], ["p", "Perdarahan", "🩸"],
	["r", "Asal / radiks", "🌱"], ["m", "Motorik", "💪"], ["s", "Sensorik", "✋"], ["l", "Tanda lesi", "⚠️"],
	["f", "Asal / bermuara ke", "↗️"], ["b", "Cabang / anak sungai", "🌿"], ["t", "Daerah perdarahan / aliran", "🗺️"],
	["dr", "Menerima aliran dari", "🗺️"], ["to", "Mengalir ke", "➡️"], ["j", "Persendian", "🦴"],
];

let MAP: Map<string, AInfo> | null = null;
function parse(): Map<string, AInfo> {
	if (MAP) return MAP;
	MAP = new Map();
	for (const raw of [A_TULANG, A_SENDI, A_OTOT, A_OTOT2, A_PEMBULUH, A_PEMBULUH2, A_SARAF, A_SARAF2, A_ORGAN, A_LIMFE, A_KULIT, A_FEMALE]) {
		for (const blk of raw.split(/\n@/)) {
			const lines = blk.replace(/^@/, "").split("\n").filter((x) => x.trim());
			if (lines.length < 2) continue;
			const key = lines[0].trim(); const e: AInfo = {};
			for (const ln of lines.slice(1)) {
				const m = /^([a-z]{1,2}) (.+)$/.exec(ln.trim()); if (!m) continue;
				(e as Record<string, string>)[m[1]] = m[2].trim();
			}
			for (const k of key.split(" || ")) MAP.set(k, { ...(MAP.get(k) ?? {}), ...e });
		}
	}
	return MAP;
}

// ------------------------------------------------------------- generator berpola
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const ORD: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12 };
const ORD_ID = ["", "pertama", "kedua", "ketiga", "keempat", "kelima", "keenam", "ketujuh", "kedelapan", "kesembilan", "kesepuluh", "kesebelas", "kedua belas"];
const JARI_T = ["", "ibu jari (pollex)", "jari telunjuk (index)", "jari tengah (medius)", "jari manis (anularis)", "jari kelingking (minimus)"];
const JARI_K = ["", "ibu jari kaki (hallux)", "jari kaki kedua", "jari kaki ketiga", "jari kaki keempat", "jari kaki kelima (kelingking kaki)"];
const VREG: Record<string, [string, string, string]> = { C: ["cervicalis", "servikal", "leher"], T: ["thoracica", "torakal", "punggung"], L: ["lumbalis", "lumbal", "pinggang"], S: ["sacralis", "sakral", "kelangkang"] };

function vert(seg: string, n: number): AInfo {
	const [la, idn, aw] = VREG[seg];
	const base: AInfo = { gen: true, la: `Vertebra ${la} ${ROMAN[n]}`, id: `Vertebra ${seg}${n} (${idn})`, aw: `tulang ${aw} ${n}, ruas tulang belakang ${seg}${n}` };
	if (seg === "C") return { ...base,
		d: `Vertebra servikal ke-${n}: korpus kecil, foramen transversarium (dilewati a. vertebralis${n === 7 ? " — biasanya hanya vena pada C7" : ""}), dan prosesus spinosus ${n === 7 ? "panjang tidak bercabang (vertebra prominens, mudah diraba di pangkal leher)" : "pendek bercabang dua (bifida)"}. Radiks saraf C${n + 1 > 8 ? 8 : n + 1} keluar di bawahnya.`,
		k: n === 6 ? "Setinggi C6: kartilago krikoid, awal esofagus dan trakea, tuberkulum karotikum (Chassaignac). Spondilosis C5–C6 adalah lokasi tersering." : n === 7 ? "Prosesus spinosus C7 menjadi patokan menghitung vertebra torakal. Foto servikal harus memperlihatkan C7–T1." : "Cedera servikal: imobilisasi leher pada trauma kepala; herniasi diskus servikal menekan radiks di bawah ruas ini.",
		j: "Sendi unkovertebral (Luschka), faset (zigapofisial), diskus intervertebralis" };
	if (seg === "T") return { ...base,
		d: `Vertebra torakal ke-${n}: memiliki fovea kostalis untuk bersendi dengan kepala dan tuberkulum kosta ${n <= 10 ? ROMAN[n] : ROMAN[n] + " (hanya fovea tunggal)"}; prosesus spinosus panjang dan miring ke bawah. Kanalis spinalis relatif sempit.`,
		k: n === 4 ? "Setinggi T4–T5: angulus sterni, bifurkasio trakea, awal dan akhir arkus aorta." : n === 12 ? "Peralihan torakolumbal (T12–L1) paling sering mengalami fraktur kompresi/burst pada trauma dan osteoporosis." : n === 10 ? "Setinggi T10: hiatus esofagus diafragma; dermatom T10 di umbilikus." : n === 8 ? "Setinggi T8: foramen vena kava diafragma." : "Fraktur kompresi osteoporosis sering di torakal tengah–bawah; metastasis tulang dan spondilitis TB (Pott) sering di torakal.",
		j: "Sendi kostovertebral, kostotransversal, faset, diskus intervertebralis" };
	if (seg === "L") return { ...base,
		d: `Vertebra lumbal ke-${n}: korpus besar berbentuk ginjal untuk menumpu berat badan, prosesus spinosus lebar berbentuk kapak, tanpa foramen transversarium atau fovea kosta. ${n === 1 ? "Konus medularis berakhir sekitar L1–L2 pada dewasa." : ""}${n === 4 ? "Krista iliaka setinggi prosesus spinosus L4 (garis Tuffier)." : ""}${n === 5 ? "Bersendi dengan sakrum di sendi lumbosakral." : ""}`,
		k: n >= 3 ? "Pungsi lumbal/anestesi spinal di sela L3–L4 atau L4–L5 (di bawah konus medularis). Herniasi diskus L4–L5 dan L5–S1 paling sering (iskialgia)." : n === 1 ? "Fraktur burst L1 dapat mencederai konus medularis (gangguan BAK/BAB)." : "Fraktur kompresi lumbal pada osteoporosis dan trauma jatuh terduduk.",
		j: "Sendi faset, diskus intervertebralis" };
	return base;
}
function vertDisc(a: string, b: string, nucleus: boolean): AInfo {
	const lv = `${a}–${b}`;
	const reg = a.startsWith("C") ? "servikal" : a.startsWith("T") ? "torakal" : "lumbal";
	const root = ((): string => {
		if (a.startsWith("C")) { const n = Number(b.replace(/\D/g, "")) || 8; return b === "T1" ? "C8" : `C${n}`; }
		if (a.startsWith("L") || a === "T12") { const map: Record<string, string> = { "L4": "L5", "S1": "S1", "L5": "L5", "L3": "L4", "L2": "L3", "L1": "L2" }; return lv === "L5–S1" ? "S1" : map[b] ?? ""; }
		return "";
	})();
	if (nucleus) return { gen: true, la: `Nucleus pulposus ${lv}`, id: `Nukleus pulposus ${lv}`, aw: `bantalan tulang belakang ${lv}, inti diskus`,
		d: `Inti gelatin diskus intervertebralis ${lv} yang kaya air dan proteoglikan; meredam beban tekan dan membagi tekanan ke anulus fibrosus.`,
		k: `Bila anulus robek, nukleus menonjol (HNP/herniasi diskus) ke posterolateral${root ? ` dan biasanya menekan radiks ${root}` : ""}. Kadar air menurun seiring usia (degenerasi diskus).` };
	return { gen: true, la: `Discus intervertebralis ${lv}`, id: `Diskus intervertebralis ${lv}`, aw: `bantalan ruas tulang belakang ${lv}, piringan sendi tulang belakang`,
		d: `Bantalan fibrokartilago di antara korpus vertebra ${lv} (segmen ${reg}), terdiri atas anulus fibrosus di luar dan nukleus pulposus di dalam; memungkinkan gerak dan meredam beban.`,
		k: reg === "lumbal" || lv === "T12–L1" ? `Herniasi diskus ${lv}${root ? ` umumnya menekan radiks ${root}` : ""}: nyeri pinggang menjalar ke tungkai, uji Lasègue positif. Waspada sindrom kauda ekuina (retensi urin, anestesi sadel).` : reg === "servikal" ? `Herniasi diskus ${lv}${root ? ` menekan radiks ${root}` : ""}: nyeri leher menjalar ke lengan dan kesemutan sesuai dermatom.` : "Herniasi diskus torakal jarang; dapat menekan medula spinalis.",
		j: "Simfisis (sendi kartilaginosa sekunder)" };
}
function rib(n: number): AInfo {
	const kind = n <= 7 ? "kosta sejati (verae) — kartilagonya langsung bersendi dengan sternum" : n <= 10 ? "kosta palsu (spuriae) — kartilagonya bergabung dengan kartilago kosta di atasnya membentuk arkus kosta" : "kosta melayang (fluctuantes) — ujung anteriornya bebas di dinding perut";
	return { gen: true, la: `Costa ${ROMAN[n]}`, id: `Kosta ${ROMAN[n]} (iga ke-${n})`, aw: `tulang rusuk ${n}, iga ${n}, rusuk ke ${n}`,
		d: `Iga ${ORD_ID[n]}, ${kind}. Kepalanya bersendi dengan vertebra T${n}${n > 1 && n < 11 ? ` dan T${n - 1}` : ""}; di tepi bawahnya terdapat sulkus kosta tempat berjalannya v., a., dan n. interkostalis (VAN).${n === 1 ? " Kosta I pendek, lebar, dan datar; dilintasi a./v. subklavia dan pleksus brakialis." : ""}`,
		k: n === 1 ? "Fraktur kosta I menandakan trauma berenergi besar (curigai cedera pembuluh subklavia); kosta servikal/kosta I dapat menyebabkan thoracic outlet syndrome." : n >= 11 ? "Fraktur kosta XI–XII dapat disertai cedera ginjal, limpa (kiri), atau hati (kanan)." : n >= 9 ? "Fraktur iga bawah: curigai cedera hati (kanan) atau limpa (kiri)." : "Fraktur iga: nyeri saat napas, risiko pneumotoraks/hemotoraks; flail chest bila ≥3 iga patah di dua tempat. Torakosentesis dilakukan di tepi atas iga agar tidak mengenai berkas VAN.",
		j: "Sendi kostovertebral dan kostotransversal" };
}
function costalCart(n: number): AInfo {
	return { gen: true, la: `Cartilago costalis ${ROMAN[n]}`, id: `Kartilago kosta ${ROMAN[n]}`, aw: `tulang rawan iga ${n}, tulang rawan rusuk ${n}`,
		d: `Tulang rawan hialin yang menyambung ujung depan kosta ${ROMAN[n]} ${n <= 7 ? "langsung ke sternum (sendi sternokostal)" : n <= 10 ? "ke kartilago kosta di atasnya, membentuk arkus kosta" : ""}; memberi kelenturan dinding dada saat bernapas.`,
		k: n <= 7 ? `Kostokondritis (sindrom Tietze bila bengkak) menyebabkan nyeri dada yang bertambah saat ditekan — bedakan dengan nyeri jantung.${n === 2 ? " Kartilago kosta II bersendi di angulus sterni (patokan ICS 2)." : ""}` : "Arkus kosta menjadi patokan palpasi hati dan limpa serta tanda Murphy di linea midklavikula kanan." };
}
function metac(n: number, foot: boolean): AInfo {
	const jari = foot ? JARI_K[n] : JARI_T[n];
	return { gen: true, la: `Os metacarpi ${ROMAN[n]}`.replace("metacarpi", foot ? "metatarsi" : "metacarpi"), id: `Os ${foot ? "metatarsal" : "metakarpal"} ${ROMAN[n]}`, aw: foot ? `tulang telapak kaki ${n}` : `tulang telapak tangan ${n}, tulang punggung tangan ${n}`,
		d: `Tulang panjang ${foot ? "telapak kaki" : "telapak tangan"} untuk ${jari}, terdiri atas basis (bersendi dengan ${foot ? "tarsal" : "karpal"}), korpus, dan kaput (bersendi dengan falang proksimal).`,
		k: foot ? (n === 5 ? "Fraktur basis metatarsal V: avulsi (tarikan m. peroneus brevis) atau fraktur Jones (zona metafisis-diafisis, rawan non-union)." : n === 2 || n === 3 ? "Fraktur stres (march fracture) sering pada metatarsal II–III tentara dan pelari." : n === 1 ? "Kaput metatarsal I adalah lokasi tersering gout akut (podagra) dan hallux valgus." : "Fraktur metatarsal akibat benda berat jatuh ke kaki.")
			: (n === 5 ? "Boxer's fracture: fraktur kolum metakarpal V akibat meninju." : n === 1 ? "Fraktur Bennett/Rolando di basis metakarpal I (intraartikular) sering perlu fiksasi." : "Fraktur metakarpal: periksa rotasi jari (malrotasi terlihat saat mengepal)."),
		j: foot ? "Sendi tarsometatarsal (Lisfranc), metatarsofalangeal" : "Sendi karpometakarpal, metakarpofalangeal" };
}
function phal(pos: string, n: number, foot: boolean): AInfo {
	const P: Record<string, [string, string]> = { Proximal: ["proximalis", "proksimal"], Middle: ["media", "tengah"], Distal: ["distalis", "distal"] };
	const [la, idn] = P[pos];
	const jari = foot ? JARI_K[n] : JARI_T[n];
	const k = pos === "Distal" ? (foot ? "Cedera kuku dan hematoma subungual; paronikia." : "Fraktur tuft (ujung jari terjepit) dan mallet finger (avulsi tendon ekstensor di basis falang distal); paronikia dan felon di ujung jari.")
		: pos === "Middle" ? "Fraktur dan dislokasi sendi PIP; boutonnière akibat ruptur slip sentral tendon ekstensor." : (foot ? "Fraktur jari kaki akibat tersandung — umumnya cukup buddy taping." : "Fraktur falang proksimal dapat menyebabkan malrotasi jari; blok digital di pangkal jari untuk tindakan.");
	return { gen: true, la: `Phalanx ${la} ${foot ? "digiti pedis" : "digiti manus"} ${ROMAN[n]}`, id: `Falang ${idn} ${jari}`, aw: `ruas jari ${foot ? "kaki" : "tangan"} ${idn} ${n}, tulang jari`,
		d: `Ruas ${idn} ${jari}. ${n === 1 ? (foot ? "Ibu jari kaki hanya memiliki falang proksimal dan distal." : "Ibu jari hanya memiliki dua falang (proksimal dan distal), sehingga lebih leluasa beroposisi.") : "Jari ini memiliki tiga falang: proksimal, tengah, dan distal."}`,
		k, j: pos === "Proximal" ? `Sendi ${foot ? "metatarsofalangeal" : "metakarpofalangeal"} dan interfalang` : "Sendi interfalang (sinovial engsel)" };
}
const TOOTH: Record<string, [string, string, string]> = {
	"medial incisor": ["Dens incisivus medialis", "gigi seri tengah", "Memotong makanan; erupsi gigi tetap usia ±6–8 tahun."],
	"lateral incisor": ["Dens incisivus lateralis", "gigi seri samping", "Memotong makanan; erupsi gigi tetap usia ±7–9 tahun."],
	"canine": ["Dens caninus", "gigi taring", "Gigi dengan akar terpanjang untuk merobek; erupsi gigi tetap usia ±9–12 tahun."],
	"first premolar": ["Dens premolaris primus", "gigi geraham kecil pertama", "Menghancurkan makanan; erupsi gigi tetap usia ±10–12 tahun."],
	"second premolar": ["Dens premolaris secundus", "gigi geraham kecil kedua", "Menghancurkan makanan; erupsi gigi tetap usia ±10–12 tahun."],
	"first molar tooth": ["Dens molaris primus", "gigi geraham besar pertama", "Mengunyah dan menggiling; gigi tetap pertama yang erupsi (±6 tahun)."],
	"second molar tooth": ["Dens molaris secundus", "gigi geraham besar kedua", "Mengunyah dan menggiling; erupsi usia ±12 tahun."],
};
function tooth(jaw: string, kind: string): AInfo | undefined {
	const t = TOOTH[kind]; if (!t) return;
	const up = jaw === "Upper";
	return { gen: true, la: `${t[0]} ${up ? "maxillaris" : "mandibularis"}`, id: `${t[1][0].toUpperCase() + t[1].slice(1)} ${up ? "atas" : "bawah"}`, aw: `${t[1]} ${up ? "atas" : "bawah"}, gigi`,
		d: `${t[1][0].toUpperCase() + t[1].slice(1)} rahang ${up ? "atas (maksila), dipersarafi n. alveolaris superior (cabang n. V2)" : "bawah (mandibula), dipersarafi n. alveolaris inferior (cabang n. V3)"}. ${t[2]}`,
		k: kind.includes("molar") ? (up ? "Akar molar atas dekat dasar sinus maksila: infeksi gigi dapat menyebabkan sinusitis odontogenik." : "Abses molar bawah dapat menyebar ke ruang submandibula (angina Ludwig — ancaman jalan napas).") : kind === "canine" && up ? "Infeksi taring atas dapat menyebar ke vena angularis → sinus kavernosus (segitiga bahaya wajah)." : "Karies dan abses periapikal; avulsi gigi tetap harus direplantasi secepatnya (simpan dalam susu/saliva)." };
}

function generate(base: string): AInfo | undefined {
	let m: RegExpExecArray | null;
	if ((m = /^Vertebra ([CTL])(\d+)$/.exec(base))) return vert(m[1], Number(m[2]));
	if ((m = /^Intervertebral disc ([CTLS]\d+)-([CTLS]\d+)$/.exec(base))) return vertDisc(m[1], m[2], false);
	if ((m = /^Nucleus pulposus ([CTLS]\d+)-([CTLS]\d+)$/.exec(base))) return vertDisc(m[1], m[2], true);
	if ((m = /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib$/.exec(base))) return rib(ORD[m[1].toLowerCase()]);
	if ((m = /^Costal cartilage of (\w+) rib$/.exec(base))) return costalCart(ORD[m[1]]);
	if ((m = /^(\w+) (metacarpal|metatarsal) bone$/.exec(base))) return metac(ORD[m[1].toLowerCase()], m[2] === "metatarsal");
	if ((m = /^(Proximal|Middle|Distal) phalanx of (\w+) finger of (hand|foot)$/.exec(base))) return phal(m[1], ORD[m[2]], m[3] === "foot");
	if ((m = /^(Upper|Lower) (.+)$/.exec(base))) { const t = tooth(m[1], m[2]); if (t) return t; }
	return GEN_MORE(base);
}
/** Generator tambahan (didefinisikan di berkas sistem lain). */
let GEN_MORE: (base: string) => AInfo | undefined = (b) => GEN_PEMBULUH(b) ?? GEN_ORGAN(b) ?? GEN_KULIT(b) ?? GEN_SARAF(b) ?? GEN_FEMALE(b);
export function registerGen(fn: (base: string) => AInfo | undefined) { const prev = GEN_MORE; GEN_MORE = (b) => fn(b) ?? prev(b); }

const CACHE = new Map<string, AInfo | null>();
/** Info Indonesia untuk struktur (nama dasar Inggris). */
export function aid(base: string): AInfo | undefined {
	if (CACHE.has(base)) return CACHE.get(base) ?? undefined;
	CACHE.set(base, null);   // cegah rekursi alias
	const m = parse();
	let e = m.get(base) ?? m.get(base.replace(/\.$/, ""));
	// 5.6: sinonim nama model perempuan (HRA) → entri model laki-laki
	if (!e && ALIAS_FEMALE[base]) { const t = aid(ALIAS_FEMALE[base]); if (t) e = { ...t }; }
	const g = e && !e.id ? generate(base) : e ? undefined : generate(base);
	if (g) {
		const al = (g as AInfo & { alias?: string }).alias;
		if (al) { const t = aid(al); if (t) e = { ...t, ...(e ?? {}) }; }
		else e = { ...g, ...(e ?? {}) };
	}
	// 5.6: bagian bernomor ("Renal pyramid 3", "Descending aorta 1") → entri dasar + nomor
	if (!e?.id) {
		const n = /^(.*\D) (\d{1,2})$/.exec(base);
		if (n) {
			const t = aid(n[1]);
			if (t?.id) e = { ...t, ...(e ?? {}), id: /calyx|pyramid|papilla|hilus|gyrus|condyle|vertebra/i.test(n[1]) ? `${t.id} ${n[2]}` : `${t.id} (bagian ${n[2]})` };
		}
	}
	CACHE.set(base, e ?? null);
	return e;
}
/** Semua kunci yang punya entri tulisan tangan (untuk uji cakupan). */
export const aidKeys = () => [...parse().keys()];
