/**
 * 7.5 · "Vivify" — memberi warna & ikon ubin pada komponen umum di SEMUA halaman (tema berwarna).
 * Hanya mengubah tampilan: tidak menyentuh data, teks, urutan, atau perilaku tombol. Aman dipanggil berulang.
 */
import { TAB_LOOK, labelOf } from "./studio513";
import { HUE, TILE_META, hasTile, tile } from "./tiles";

/** kata kunci (bahasa Indonesia/Inggris) → ikon ubin. Urutan penting: yang lebih spesifik di atas. */
const KW: [RegExp, string][] = [
	[/resep|signa|etiket|r\//i, "resep"], [/interaksi/i, "interaksi"], [/antidot|racun|keracunan|toks/i, "antidot"],
	[/ekg|ecg|irama|aritmia/i, "ekg"], [/jantung|kardi|nadi|tekanan darah|\btd\b|hipertensi|syok kardio/i, "jantung"],
	[/paru|napas|nafas|respir|sesak|asma|oksigen|spo2|ventil|ppok/i, "paru"], [/otak|saraf|neuro|gcs|kesadaran|kejang|stroke|nyeri kepala/i, "otak"],
	[/ginjal|renal|crcl|egfr|urin|dialisis/i, "ginjal"], [/\bhati\b|hepar|liver|child.pugh/i, "hati"], [/lambung|gastro|diare|cerna|abdomen|perut|muntah/i, "lambung"],
	[/tulang|fraktur|muskulo|sendi|ortop|bidai/i, "tulang"], [/\bmata\b|oftal|visus/i, "mata"], [/telinga|tht|hidung|tenggorok/i, "telinga"],
	[/kulit|derma|luka|bakar|ulkus|jahit/i, "kulit"], [/hamil|obstetri|rahim|\bkb\b|ginek|persalinan|antenatal|anc\b|nifas/i, "rahim"],
	[/anak|bayi|pediatri|neonat|imunisasi|tumbuh|kmb|kpsp/i, "bayi"], [/diabetes|\bdm\b|tiroid|gula|insulin|endokrin|hormon/i, "endokrin"],
	[/infus|cairan|tetesan|rumatan|dehidrasi|resusitasi|transfusi cair/i, "infus"], [/darurat|igd|gawat|emergen|syok|henti|rjp|cpr|acls|bls|triase/i, "igd"],
	[/ambulans|rujuk|rujukan|transport/i, "ambulans"], [/darah|transfusi|hemato|anemia|koagul|hb\b/i, "darah"],
	[/lab|elektrolit|analisa|kimia|urinalisis|agd|penunjang/i, "lab"], [/mikro|histo|patologi anatomi|kultur|gram/i, "mikroskop"],
	[/radiolog|rontgen|foto|ct\b|mri|usg|citra|gambar/i, "radiologi"], [/dna|genetik|patofisiolog|mekanisme|sel\b/i, "dna"],
	[/infeksi|antibiotik|bundel|kuman|bakteri|virus|tb\b|hiv|malaria|dengue|dbd|isolasi|ppi\b|steril|sepsis/i, "infeksi"],
	[/apd|prosedur|tindakan|teknik|pasang|kateter|intubasi|ngt|kanul/i, "prosedur"], [/pemeriksaan fisik|\bpf\b|inspeksi|palpasi|auskult/i, "pf"],
	[/anatomi|atlas|organ|struktur/i, "anatomi"], [/pasien|identitas|cppt|rawat|soap|anamnes/i, "pasien"], [/jiwa|psiki|mental|depresi|cemas/i, "psikiatri"],
	[/osce|stase|ujian praktik|skenario|kasus/i, "osce"], [/kuis|ujian|soal|latihan|uji\b|tes\b|tryout|ukmppd/i, "kuis"], [/kartu|flashcard|fsrs|ulang/i, "flashcard"],
	[/pomodoro|fokus|timer|waktu|menit|jam\b/i, "pomodoro"], [/jadwal|kalender|agenda|tanggal|hari ini/i, "kalender"],
	[/kalkulator|hitung|skor|imt|bsa|dosis|rumus|konversi|klirens/i, "kalkulator"], [/statistik|grafik|tren|progres|laporan|rekap|riwayat|xp|level/i, "statistik"],
	[/peta|geo|wilayah|provinsi|epidemiolog/i, "geo"], [/favorit|bintang|pearl|mutiara|penting/i, "favorit"], [/cari|pencarian|temukan/i, "cari"],
	[/atur|pengaturan|setelan|preferensi|tampilan|tema/i, "pengaturan"], [/catatan|ringkas|ringkasan|materi|teori|definisi|ikhtisar|edukasi/i, "catatan"],
	[/buku|panduan|sumber|referensi|pedoman|pustaka|bacaan/i, "buku"], [/obat|tablet|farmako|sediaan|fornas/i, "tablet"], [/kapsul/i, "kapsul"],
	[/sirup|suspensi/i, "sirup"], [/tetes|drops/i, "tetes"], [/salep|krim|topikal/i, "salep"], [/injeksi|suntik|\biv\b|\bim\b/i, "injeksi"],
	[/stetoskop|klinis|diagnos/i, "stetoskop"], [/game|pixel|main/i, "pixel"], [/rumah|beranda|home/i, "rumah"],
];
const PAL = ["#4f46e5", "#0d9488", "#db2777", "#ea580c", "#2563eb", "#7c3aed", "#059669", "#d97706", "#0891b2", "#e11d48", "#c026d3", "#65a30d"];
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
export function tileFor(label: string): string | null { const t = label.trim(); if (!t) return null; for (const [re, n] of KW) if (re.test(t)) return n; return null; }
export function colorOf(name: string | null, label: string): string { const h = name ? TILE_META[name]?.hue : ""; return h && HUE[h] && !/slate|abu|gray|netral/.test(h) ? HUE[h][1] : PAL[hash(label) % PAL.length]; }

const TAB_SEL = ".mp-k-tabs > .mp-k-tab, .mp-ds-tabs > .mp-ds-tab, .mp-x3-cats > .mp-x3-cat, .mp-x3-ptabs > .mp-x3-ptab, .mp-rh-tabs > .mp-rh-tab, .mpu-tabs > .mpu-tab, [role=tablist] > [role=tab]";
const SKIP = ".mpu-nav, .mpz-bar, .mprx-rt, .mp-game, .mpcl, [data-mp5-skip]";
/** Tab di semua halaman → pil berwarna dengan ikon ubin (atau ikon aslinya di lingkaran berwarna). */
function tabs(root: HTMLElement) {
	root.querySelectorAll<HTMLElement>(TAB_SEL).forEach((b) => {
		if (b.hasClass("mp5-tab") || b.hasClass("mp5-gt") || b.closest(SKIP)) return;
		const lab = labelOf(b); if (!lab) return; const L = TAB_LOOK[lab], name = L?.[0] ?? tileFor(lab), c = L?.[1] ?? colorOf(name, lab);
		b.addClass("mp5-tab", "mp5-gt"); b.style.setProperty("--c", c);
		const svg = b.querySelector("svg"), w0 = svg ? (svg.closest(".mp-k-tab-ic, .mpu-mi, [class$='-ic']") as HTMLElement | null) ?? (svg.parentElement !== b ? svg.parentElement : null) : null;
		const w = createSpan("mp5-tab-ic");
		if (name && hasTile(name)) { (w0 ?? svg)?.remove(); tile(w, name, 20); b.prepend(w); }
		else if (w0 || svg) { const x = (w0 ?? svg) as Element; x.replaceWith(w); w.appendChild(x); w.addClass("is-glyph"); }
		else { w.addClass("is-dot"); b.prepend(w); }
	});
}
/** Ikon di baris daftar → kotak ikon berwarna. */
const ROW_IC: [string, string][] = [[".mpk-i", ".ic"], [".mp-fav-row", ".mp-fav-ic"], [".mp-geo-stat", ".mp-geo-stat-ic"], [".mpu-li-row, .mpu-row", ".mpu-row-ic, .ic"]];
function rows(root: HTMLElement) {
	for (const [rs, is] of ROW_IC) root.querySelectorAll<HTMLElement>(rs).forEach((r) => {
		if (r.hasClass("mp5-row") || r.closest(SKIP)) return; const ic = r.querySelector<HTMLElement>(is); if (!ic) return;
		const lab = (r.textContent ?? "").trim().slice(0, 80), name = tileFor(lab), c = colorOf(name, lab); r.addClass("mp5-row"); r.style.setProperty("--c", c);
		if (name && hasTile(name) && !ic.querySelector(".mp-tilew, .mph-tile")) { ic.empty(); tile(ic, name, 30); ic.addClass("is-tile"); } else ic.addClass("is-tint");
	});
}
/** Judul kelompok & bagian → aksen berwarna. */
function heads(root: HTMLElement) {
	root.querySelectorAll<HTMLElement>(".mpk-gt, .mpu-nav-s, .mpu-gt, .mp-k-sec-h, .mp-k-h3, .mpu-sec-t").forEach((h) => {
		if (h.hasClass("mp5-hd") || h.closest(".mpu-nav")) return; const lab = (h.textContent ?? "").trim(); const name = tileFor(lab); h.addClass("mp5-hd"); h.style.setProperty("--c", colorOf(name, lab));
	});
}
/** Kartu, hasil kalkulator, catatan → warna per kartu (dari judulnya) + ikon ubin di kepala kartu. */
function cards(root: HTMLElement) {
	root.querySelectorAll<HTMLElement>(".mp-k-card").forEach((k) => {
		if (k.hasClass("mp5-card") || k.closest(SKIP)) return; const t = (k.querySelector(".mp-k-card-t")?.textContent ?? "").trim(), name = tileFor(t), c = colorOf(name, t);
		k.addClass("mp5-card"); k.style.setProperty("--c", c); const ic = k.querySelector<HTMLElement>(":scope > .mp-k-card-h .mp-k-card-ic, .mp-k-card-ic");
		if (ic && name && hasTile(name)) { ic.empty(); tile(ic, name, 30); ic.addClass("is-tile"); } else if (ic) ic.addClass("is-tint");
	});
	root.querySelectorAll<HTMLElement>(".mp-k-res").forEach((r, i) => { if (r.hasClass("mp5-res")) return; const l = (r.querySelector(".mp-k-res-l")?.textContent ?? "").trim(); r.addClass("mp5-res"); r.style.setProperty("--c", colorOf(tileFor(l), l + i)); });
	root.querySelectorAll<HTMLElement>(".mp-mx-chips > .mp-mx-chip").forEach((x) => { if (x.hasClass("mp5-chip")) return; const l = (x.textContent ?? "").trim(); x.addClass("mp5-chip"); x.style.setProperty("--c", colorOf(tileFor(l), l)); });
	root.querySelectorAll<HTMLElement>(".mp-k-step").forEach((r, i) => { if (r.hasClass("mp5-step")) return; r.addClass("mp5-step"); r.style.setProperty("--c", PAL[(i * 5) % PAL.length]); });
}
export function vivify(root: HTMLElement) {
	if (!(root.hasClass("mp-b") || root.closest(".mp-b"))) return;
	try { tabs(root); rows(root); heads(root); cards(root); } catch (e) { console.error("vivify", e); }
}
/** Pantau perubahan DOM halaman (tab internal, render ulang sebagian) — dijadwalkan per frame, hanya untuk elemen baru. */
export function watchVivify(host: HTMLElement): () => void {
	let q = false; const run = () => { q = false; vivify(host); };
	const mo = new MutationObserver((ms) => { if (q) return; for (const m of ms) for (const n of Array.from(m.addedNodes)) if (n.nodeType === 1) { q = true; window.requestAnimationFrame(run); return; } });
	mo.observe(host, { childList: true, subtree: true }); return () => mo.disconnect();
}
