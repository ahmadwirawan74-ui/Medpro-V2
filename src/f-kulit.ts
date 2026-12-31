/**
 * MedPro 1.3 — Atlas kulit: efloresensi (lesi primer & sekunder) dengan ilustrasi penampang kulit buatan sendiri,
 * dan diagnosis banding berdasarkan bentuk lesi, susunan, warna, lokasi, dan gejala.
 */
import { isianObjek } from "./shell/state";
import type { HubView } from "./hub-view";
import { diseaseById } from "./med-dis";
import { openDisease } from "./medis3";
import { ambilTab } from "./f9/galeri";
import { renderRakitLesi } from "./f9/rakitlesi";
import { btn, card, empty, esc, note, pageHead, tabs } from "./kit";

export interface Eflo { id: string; n: string; kind: "primer" | "sekunder" | "khusus"; d: string; ex: string }
export const EFLO: Eflo[] = [
	{ id: "makula", n: "Makula", kind: "primer", d: "Perubahan warna kulit, datar, tidak teraba, < 1 cm (> 1 cm = patch).", ex: "Vitiligo, pitiriasis versikolor, freckles, eksantem morbiliformis" },
	{ id: "papul", n: "Papul", kind: "primer", d: "Penonjolan padat, < 1 cm, di atas permukaan kulit.", ex: "Akne, veruka, liken planus, gigitan serangga" },
	{ id: "plak", n: "Plak", kind: "primer", d: "Peninggian datar > 1 cm, sering gabungan papul.", ex: "Psoriasis, dermatitis numularis, tinea korporis" },
	{ id: "nodul", n: "Nodul", kind: "primer", d: "Massa padat > 1 cm, lebih dalam (dermis/subkutis).", ex: "Eritema nodosum, lipoma, kusta (nodul), skrofuloderma" },
	{ id: "vesikel", n: "Vesikel", kind: "primer", d: "Gelembung berisi cairan jernih, < 0,5 cm.", ex: "Varisela, herpes simpleks/zoster, dermatitis kontak akut" },
	{ id: "bula", n: "Bula", kind: "primer", d: "Gelembung berisi cairan > 0,5 cm.", ex: "Impetigo bulosa, pemfigus, luka bakar derajat II, SJS/NET" },
	{ id: "pustul", n: "Pustul", kind: "primer", d: "Gelembung berisi pus (nanah).", ex: "Akne, folikulitis, impetigo, psoriasis pustulosa" },
	{ id: "urtika", n: "Urtika (biduran)", kind: "primer", d: "Edema dermis setempat, meninggi, pucat di tengah, cepat hilang (< 24 jam).", ex: "Urtikaria, reaksi obat, gigitan serangga" },
	{ id: "kista", n: "Kista", kind: "primer", d: "Rongga berdinding berisi cairan/material semisolid.", ex: "Kista epidermoid, akne kistik" },
	{ id: "petekie", n: "Petekie / purpura", kind: "khusus", d: "Perdarahan di kulit, tidak hilang ditekan (petekie < 3 mm, purpura lebih besar, ekimosis luas).", ex: "DBD, ITP, meningokoksemia, vaskulitis, trauma" },
	{ id: "telangi", n: "Telangiektasis", kind: "khusus", d: "Pelebaran pembuluh darah kecil yang menetap.", ex: "Rosasea, spider nevi (sirosis), skleroderma" },
	{ id: "komedo", n: "Komedo", kind: "khusus", d: "Sumbatan keratin & sebum di folikel (terbuka/hitam, tertutup/putih).", ex: "Akne vulgaris" },
	{ id: "kanalikuli", n: "Kanalikuli (terowongan)", kind: "khusus", d: "Garis berkelok keabuan dengan papul/vesikel di ujung — jalur tungau.", ex: "Skabies" },
	{ id: "skuama", n: "Skuama (sisik)", kind: "sekunder", d: "Lapisan stratum korneum yang terlepas.", ex: "Psoriasis (sisik tebal putih perak), tinea, dermatitis seboroik" },
	{ id: "krusta", n: "Krusta", kind: "sekunder", d: "Cairan tubuh (serum, darah, pus) yang mengering.", ex: "Impetigo (krusta kuning madu), eksim basah" },
	{ id: "erosi", n: "Erosi", kind: "sekunder", d: "Hilangnya epidermis sebagian, sembuh tanpa jaringan parut.", ex: "Pecahnya vesikel/bula, pemfigus" },
	{ id: "ekskoriasi", n: "Ekskoriasi", kind: "sekunder", d: "Lecet linear akibat garukan.", ex: "Skabies, dermatitis atopik, pruritus" },
	{ id: "ulkus", n: "Ulkus", kind: "sekunder", d: "Hilangnya epidermis sampai dermis atau lebih dalam; sembuh dengan parut.", ex: "Ulkus diabetik, ektima, sifilis (chancre), ulkus tropikum" },
	{ id: "fisura", n: "Fisura", kind: "sekunder", d: "Retakan linear pada kulit.", ex: "Dermatitis kronis tangan/kaki, keilitis angularis" },
	{ id: "likenifikasi", n: "Likenifikasi", kind: "sekunder", d: "Penebalan kulit dengan garis kulit makin jelas akibat garukan kronis.", ex: "Liken simpleks kronikus, dermatitis atopik kronis" },
	{ id: "atrofi", n: "Atrofi", kind: "sekunder", d: "Penipisan kulit, tampak berkerut & mengkilap.", ex: "Penggunaan steroid topikal lama, striae" },
	{ id: "sikatriks", n: "Sikatriks / keloid", kind: "sekunder", d: "Jaringan parut; keloid melampaui batas luka.", ex: "Pascaluka, akne, keloid" },
];

/** Ilustrasi penampang kulit (SVG) untuk tiap efloresensi. */
export function efloSvg(id: string): string {
	const W = 260, H = 150;
	const S: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">`, `<rect width="${W}" height="${H}" fill="#fff7ed"/>`];
	const epi = (d = "M0 50 H260") => S.push(`<path d="${d} V66 H0 Z" fill="#f5c9a8" stroke="#c2410c" stroke-width="1"/>`);
	S.push(`<rect y="66" width="${W}" height="54" fill="#fbd5c0"/><rect y="120" width="${W}" height="30" fill="#fde68a" opacity=".7"/>`);
	for (let x = 10; x < W; x += 22) S.push(`<circle cx="${x}" cy="${133 + (x % 3) * 3}" r="7" fill="#fef3c7" stroke="#facc15" stroke-width=".8"/>`);
	const L = (x: number, y: number, t: string) => S.push(`<text x="${x}" y="${y}" font-size="9" fill="#7c2d12" font-family="sans-serif">${esc(t)}</text>`);
	const c = 130;
	switch (id) {
		case "makula": epi(); S.push(`<rect x="${c - 30}" y="50" width="60" height="5" fill="#92400e" opacity=".7"/>`); break;
		case "papul": epi(`M0 50 H${c - 18} Q${c} 22 ${c + 18} 50 H260`); S.push(`<path d="M${c - 16} 50 Q${c} 26 ${c + 16} 50 V66 H${c - 16} Z" fill="#e11d48" opacity=".35"/>`); break;
		case "plak": epi(`M0 50 H${c - 55} Q${c - 50} 38 ${c - 40} 38 H${c + 40} Q${c + 50} 38 ${c + 55} 50 H260`); S.push(`<rect x="${c - 50}" y="38" width="100" height="10" fill="#e11d48" opacity=".3"/>`); break;
		case "nodul": epi(`M0 50 H${c - 30} Q${c} 30 ${c + 30} 50 H260`); S.push(`<ellipse cx="${c}" cy="88" rx="30" ry="22" fill="#be123c" opacity=".45"/>`); break;
		case "vesikel": epi(`M0 50 H${c - 14} Q${c} 26 ${c + 14} 50 H260`); S.push(`<path d="M${c - 12} 50 Q${c} 30 ${c + 12} 50 Z" fill="#bae6fd" stroke="#0284c7"/>`); break;
		case "bula": epi(`M0 50 H${c - 36} Q${c} 8 ${c + 36} 50 H260`); S.push(`<path d="M${c - 33} 50 Q${c} 14 ${c + 33} 50 Z" fill="#bae6fd" stroke="#0284c7"/>`); break;
		case "pustul": epi(`M0 50 H${c - 14} Q${c} 26 ${c + 14} 50 H260`); S.push(`<path d="M${c - 12} 50 Q${c} 30 ${c + 12} 50 Z" fill="#fde047" stroke="#ca8a04"/>`); break;
		case "urtika": epi(`M0 50 H${c - 50} Q${c} 30 ${c + 50} 50 H260`); S.push(`<path d="M${c - 48} 66 Q${c} 34 ${c + 48} 66 Z" fill="#fecdd3" opacity=".9"/><ellipse cx="${c}" cy="44" rx="16" ry="3" fill="#fff" opacity=".8"/>`); break;
		case "kista": epi(`M0 50 H${c - 30} Q${c} 34 ${c + 30} 50 H260`); S.push(`<ellipse cx="${c}" cy="86" rx="28" ry="20" fill="#fef9c3" stroke="#a16207" stroke-width="3"/>`); break;
		case "petekie": epi(); for (const [x, y] of [[c - 30, 60], [c - 10, 72], [c + 12, 62], [c + 30, 76], [c, 84]]) S.push(`<circle cx="${x}" cy="${y}" r="3.5" fill="#b91c1c"/>`); break;
		case "telangi": epi(); S.push(`<path d="M${c - 60} 72 q15 -8 30 0 t30 0 t30 0 t30 0" fill="none" stroke="#dc2626" stroke-width="2.5"/>`); break;
		case "komedo": epi(); S.push(`<path d="M${c - 6} 50 V100 H${c + 6} V50 Z" fill="#fde68a" stroke="#a16207"/><circle cx="${c}" cy="51" r="5" fill="#1c1917"/>`); break;
		case "kanalikuli": epi(); S.push(`<path d="M${c - 70} 58 q20 -6 35 2 t35 -2 t30 4" fill="none" stroke="#57534e" stroke-width="3" stroke-dasharray="2 2"/><circle cx="${c + 30}" cy="60" r="4" fill="#78716c"/>`); L(c + 36, 58, "tungau"); break;
		case "skuama": epi(); for (let i = 0; i < 6; i++) S.push(`<path d="M${c - 60 + i * 20} 49 l18 -6 l2 5 z" fill="#f8fafc" stroke="#94a3b8"/>`); break;
		case "krusta": epi(); S.push(`<path d="M${c - 40} 50 Q${c} 34 ${c + 40} 50 Z" fill="#d97706" stroke="#92400e"/>`); break;
		case "erosi": epi(`M0 50 H${c - 30} V58 H${c + 30} V50 H260`); S.push(`<rect x="${c - 30}" y="58" width="60" height="8" fill="#fb7185" opacity=".7"/>`); break;
		case "ekskoriasi": epi(); for (const dx of [-30, -10, 10]) S.push(`<path d="M${c + dx} 48 l20 22" stroke="#dc2626" stroke-width="3"/>`); break;
		case "ulkus": epi(`M0 50 H${c - 36} L${c - 22} 96 H${c + 22} L${c + 36} 50 H260`); S.push(`<path d="M${c - 36} 50 L${c - 22} 96 H${c + 22} L${c + 36} 50 Z" fill="#fca5a5"/><path d="M${c - 22} 96 H${c + 22}" stroke="#f59e0b" stroke-width="4"/>`); break;
		case "fisura": epi(); S.push(`<path d="M${c} 50 L${c - 4} 64 L${c + 2} 80 L${c - 2} 90" stroke="#7f1d1d" stroke-width="3" fill="none"/>`); break;
		case "likenifikasi": epi("M0 42 H260"); for (let x = 20; x < 250; x += 16) S.push(`<path d="M${x} 42 l8 -6 l8 6" stroke="#9a3412" fill="none"/>`); break;
		case "atrofi": epi("M0 58 H260"); S.push(`<path d="M0 58 H260" stroke="#fff" stroke-width="1" opacity=".8"/>`); break;
		case "sikatriks": epi(`M0 50 H${c - 50} Q${c} 26 ${c + 50} 50 H260`); S.push(`<path d="M${c - 48} 50 Q${c} 28 ${c + 48} 50 V90 H${c - 48} Z" fill="#fecaca" opacity=".9"/>`); for (let x = c - 44; x < c + 44; x += 10) S.push(`<path d="M${x} 60 h8" stroke="#f87171"/>`); break;
		default: epi();
	}
	L(6, 47, "epidermis"); L(6, 80, "dermis"); L(6, 145, "subkutis");
	S.push("</svg>");
	return S.join("");
}

export interface SkinDx { n: string; lesi: string[]; conf?: string[]; warna?: string[]; lok: string[]; gejala?: string[]; key?: string }
export const SKIN_DX: SkinDx[] = [
	{ n: "Pitiriasis versikolor", lesi: ["makula", "skuama"], warna: ["hipopigmentasi", "hiperpigmentasi"], lok: ["badan", "leher", "lengan atas"], gejala: ["gatal saat berkeringat"], key: "tinea" },
	{ n: "Tinea korporis/kruris", lesi: ["plak", "papul", "vesikel", "skuama"], conf: ["anular", "polisiklik"], warna: ["eritema"], lok: ["badan", "lipatan", "selangkangan", "bokong"], gejala: ["gatal", "tepi aktif, tengah menyembuh"], key: "tinea" },
	{ n: "Kandidiasis kutis intertriginosa", lesi: ["plak", "erosi", "pustul"], conf: ["satelit"], warna: ["eritema"], lok: ["lipatan", "popok", "selangkangan"], gejala: ["gatal", "lesi satelit"], key: "kandidosis-kutis" },
	{ n: "Skabies", lesi: ["papul", "vesikel", "kanalikuli", "ekskoriasi", "pustul"], lok: ["sela jari", "pergelangan tangan", "siku", "aksila", "genitalia", "bokong", "pusar"], gejala: ["gatal malam hari", "keluarga/asrama ikut gatal"], key: "skabies" },
	{ n: "Impetigo", lesi: ["vesikel", "bula", "krusta", "erosi"], warna: ["kuning madu"], lok: ["wajah", "sekitar hidung-mulut", "tungkai"], gejala: ["anak", "menular"], key: "impetigo" },
	{ n: "Varisela", lesi: ["makula", "papul", "vesikel", "krusta"], lok: ["badan", "wajah", "kulit kepala", "menyeluruh"], gejala: ["demam", "gatal", "lesi berbagai tahap bersamaan"], key: "varisela" },
	{ n: "Herpes zoster", lesi: ["vesikel", "erosi", "krusta"], conf: ["berkelompok", "dermatomal"], warna: ["eritema"], lok: ["dermatom satu sisi", "dada", "wajah"], gejala: ["nyeri/terbakar mendahului"], key: "herpes-zoster" },
	{ n: "Herpes simpleks", lesi: ["vesikel", "erosi", "krusta"], conf: ["berkelompok"], lok: ["bibir", "genitalia"], gejala: ["kambuh", "rasa terbakar"], key: "herpes-simpleks" },
	{ n: "Morbili (campak)", lesi: ["makula", "papul"], conf: ["konfluens"], warna: ["eritema"], lok: ["belakang telinga", "wajah", "badan", "menyeluruh"], gejala: ["demam tinggi", "batuk, pilek, mata merah", "bercak Koplik"], key: "campak" },
	{ n: "Demam berdarah dengue (petekie)", lesi: ["petekie"], lok: ["tungkai", "lengan", "menyeluruh"], gejala: ["demam", "trombosit turun", "uji tourniquet positif"], key: "dengue" },
	{ n: "Urtikaria", lesi: ["urtika"], conf: ["polisiklik"], warna: ["eritema", "pucat"], lok: ["menyeluruh"], gejala: ["gatal", "hilang < 24 jam", "riwayat obat/makanan"], key: "urtikaria" },
	{ n: "Dermatitis kontak", lesi: ["vesikel", "papul", "plak", "skuama", "likenifikasi"], conf: ["batas tegas sesuai pajanan"], warna: ["eritema"], lok: ["tangan", "wajah", "bawah jam/perhiasan"], gejala: ["gatal", "pajanan bahan"], key: "dermatitis-kontak" },
	{ n: "Dermatitis atopik", lesi: ["papul", "plak", "ekskoriasi", "likenifikasi", "skuama"], lok: ["lipatan siku-lutut", "wajah (bayi)", "leher"], gejala: ["gatal", "riwayat atopi", "kambuh-kambuhan"], key: "dermatitis-atopik" },
	{ n: "Dermatitis seboroik", lesi: ["plak", "skuama"], warna: ["eritema", "kuning berminyak"], lok: ["kulit kepala", "alis", "lipatan hidung", "dada"], gejala: ["ketombe"], key: "dermatitis-seboroik" },
	{ n: "Psoriasis vulgaris", lesi: ["plak", "skuama"], warna: ["eritema", "putih perak"], lok: ["siku", "lutut", "kulit kepala", "punggung bawah", "kuku"], gejala: ["fenomena tetesan lilin & Auspitz", "Koebner"], key: "psoriasis" },
	{ n: "Akne vulgaris", lesi: ["komedo", "papul", "pustul", "nodul", "kista", "sikatriks"], lok: ["wajah", "dada", "punggung"], gejala: ["remaja"], key: "akne" },
	{ n: "Kusta (morbus Hansen)", lesi: ["makula", "plak", "nodul"], warna: ["hipopigmentasi", "eritema"], lok: ["wajah", "anggota gerak", "badan"], gejala: ["mati rasa pada lesi", "saraf tepi menebal", "tidak gatal"], key: "kusta" },
	{ n: "Vitiligo", lesi: ["makula"], warna: ["depigmentasi putih susu"], lok: ["wajah", "tangan", "sekitar mulut-mata", "genitalia"], gejala: ["tidak gatal, rasa raba normal"], key: "vitiligo" },
	{ n: "Pedikulosis kapitis", lesi: ["papul", "ekskoriasi", "krusta"], lok: ["kulit kepala"], gejala: ["gatal", "telur (nits) di rambut"], key: "pedikulosis" },
	{ n: "Selulitis / erisipelas", lesi: ["plak"], warna: ["eritema"], lok: ["tungkai bawah", "wajah"], gejala: ["nyeri, hangat, bengkak", "demam"], key: "selulitis" },
	{ n: "Furunkel / karbunkel", lesi: ["nodul", "pustul"], warna: ["eritema"], lok: ["leher", "bokong", "aksila", "paha"], gejala: ["nyeri", "mata bisul"], key: "furunkel" },
	{ n: "Miliaria", lesi: ["papul", "vesikel"], lok: ["leher", "dada", "punggung", "lipatan"], gejala: ["panas & berkeringat", "bayi"], key: "miliaria" },
	{ n: "Pitiriasis rosea", lesi: ["makula", "plak", "skuama"], conf: ["herald patch", "pola pohon cemara"], warna: ["eritema salem"], lok: ["badan"], gejala: ["herald patch mendahului"], key: "pitiriasis-rosea" },
	{ n: "Reaksi obat / SJS-NET", lesi: ["makula", "bula", "erosi", "target"], conf: ["target atipikal"], warna: ["eritema keunguan"], lok: ["badan", "wajah", "mukosa mulut-mata-genital"], gejala: ["obat baru 4–28 hari", "demam", "nyeri kulit"], key: "sjs-ten" },
	{ n: "Ulkus diabetik", lesi: ["ulkus"], lok: ["telapak kaki", "jari kaki"], gejala: ["diabetes", "neuropati, tidak nyeri"], key: "kaki-diabetik" },
	{ n: "Sifilis primer", lesi: ["ulkus"], lok: ["genitalia"], gejala: ["tidak nyeri", "dasar bersih, tepi keras", "KGB inguinal"], key: "sifilis" },
	{ n: "Veruka vulgaris", lesi: ["papul"], conf: ["permukaan kasar"], lok: ["tangan", "jari", "kaki"], gejala: ["tidak nyeri"], key: "veruka" },
	{ n: "Moluskum kontagiosum", lesi: ["papul"], conf: ["delle (cekungan tengah)"], warna: ["seperti mutiara"], lok: ["wajah", "badan", "genitalia"], gejala: ["anak"], key: "moluskum" },
];
const DIM: { k: keyof SkinDx; l: string }[] = [{ k: "lesi", l: "Bentuk lesi" }, { k: "conf", l: "Susunan" }, { k: "warna", l: "Warna" }, { k: "lok", l: "Lokasi" }, { k: "gejala", l: "Gejala & riwayat" }];
const ui = { tab: "eflo", kind: "primer" as Eflo["kind"], sel: {} as Record<string, string[]> }; isianObjek("kulit", ui, "sel");
export function skinRank(sel: Record<string, string[]>) {
	const tot = Object.values(sel).reduce((a, b) => a + b.length, 0);
	return SKIN_DX.map((d) => { let s = 0; const hit: string[] = []; for (const { k } of DIM) for (const v of sel[k as string] ?? []) if (((d[k] as string[] | undefined) ?? []).includes(v)) { s += k === "lesi" ? 2 : k === "gejala" ? 1.5 : 1; hit.push(v); } return { d, s, hit, pct: tot ? s / (tot * 1.6) : 0 }; }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
}

export function renderKulit(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k"); const dari = ambilTab(hub, "mkulit"); if (dari) ui.tab = dari;
	pageHead(el, { icon: "hand", title: "Atlas kulit", sub: "Efloresensi primer & sekunder dengan ilustrasi penampang kulit, dan diagnosis banding dari bentuk, susunan, warna, lokasi, dan gejala", color: "#c2410c" });
	tabs(el, [{ id: "eflo", label: "Efloresensi", icon: "layers" }, { id: "ddx", label: "Diagnosis banding lesi", icon: "list-tree" }, { id: "rakit", label: "Rakit lesi", icon: "pencil-ruler" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "rakit") { renderRakitLesi(hub, el.createDiv()); return; }
	if (ui.tab === "eflo") {
		tabs(el, [{ id: "primer", label: "Primer" }, { id: "sekunder", label: "Sekunder" }, { id: "khusus", label: "Khusus" }], ui.kind, (id) => { ui.kind = id as Eflo["kind"]; hub.renderPage(); }, "is-sub");
		const g = el.createDiv("mp-kl-grid");
		for (const e of EFLO.filter((x) => x.kind === ui.kind)) { const c = g.createDiv("mp-kl-card"); const im = c.createDiv("mp-kl-img"); im.innerHTML = efloSvg(e.id); c.createDiv({ cls: "mp-strong", text: e.n }); c.createDiv({ cls: "mp-k-muted", text: e.d }); c.createDiv({ cls: "mp-kl-ex", text: "Contoh: " + e.ex }); }
		note(el, "Deskripsi lesi lengkap: lokasi · distribusi · susunan · bentuk efloresensi · ukuran · warna · batas · permukaan (mis. 'Pada regio kruris dekstra tampak plak eritematosa berbatas tegas, tepi aktif berpapul-vesikel, skuama halus, bentuk anular, 4 × 5 cm').", "blue");
	} else {
		const opts = (k: keyof SkinDx) => [...new Set(SKIN_DX.flatMap((d) => (d[k] as string[] | undefined) ?? []))].sort();
		for (const { k, l } of DIM) {
			const c = card(el, { title: l });
			const ch = c.createDiv("mp-k-chips");
			for (const o of opts(k)) { const cur = (ui.sel[k as string] ??= []); const b = ch.createEl("button", { cls: "mp-k-chip" + (cur.includes(o) ? " is-on" : ""), text: o }); b.onclick = () => { const i = cur.indexOf(o); if (i >= 0) cur.splice(i, 1); else cur.push(o); hub.renderPage(); }; }
		}
		const res = skinRank(ui.sel);
		const out = card(el, { title: "Kemungkinan diagnosis", icon: "list-ordered" });
		if (!res.length) { empty(out, "search", "Pilih ciri lesi", "Mulai dari bentuk lesi dan lokasi."); }
		for (const r of res.slice(0, 8)) {
			const row = out.createDiv("mp-kl-dx");
			const t = row.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: r.d.n }); t.createDiv({ cls: "mp-k-muted", text: "Cocok: " + r.hit.join(", ") });
			const bar = row.createDiv("mp-kl-bar"); bar.createDiv().style.width = `${Math.min(100, r.pct * 100)}%`;
			const dz = r.d.key ? diseaseById(r.d.key) : undefined;
			if (dz) btn(row, "Materi", "book-open", () => openDisease(hub, dz.id), "ghost");
		}
		btn(el, "Reset", "rotate-ccw", () => { ui.sel = {}; hub.renderPage(); }, "ghost");
	}
}
