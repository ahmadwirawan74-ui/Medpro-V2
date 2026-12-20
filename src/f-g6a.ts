/**
 * MedPro 2.2 — Simulasi prosedur klinis interaktif (NGT, kateter urin, infus/kanulasi IV, jahit luka) dan
 * PPI & APD (urutan memakai/melepas APD beranimasi, jenis isolasi, bundel pencegahan infeksi).
 * Rujukan: NHS/NPSA "Placement of nasogastric tubes" (2016) & NICE CG32; EAUN Catheterisation guideline (2012);
 * RCN Standards for Infusion Therapy (2016); Lammers & Aldy "Principles of Wound Management" (Roberts & Hedges);
 * CDC Sequence for Putting On/Removing PPE; CDC/HICPAC Isolation Precautions 2007 (upd. 2023);
 * Permenkes 27/2017 Pedoman PPI; WHO 5 Moments for Hand Hygiene; IHI bundles (VAP, CLABSI, CAUTI, SSI).
 */
import type { HubView } from "./hub-view";
import { alertBox, btn, card, fmtN, note, seg, store } from "./kit";
import { md, refPage } from "./f-ref";
import { play } from "./sound";

// ------------------------------------------------------------------ permainan urutan langkah (dipakai prosedur & APD)
interface OS { order: number[]; got: number; err: number; t0: number; done: boolean; best?: number }
const OG: Record<string, OS> = {};
function shuffleIdx(n: number) { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function orderGame(hub: HubView, el: HTMLElement, key: string, steps: string[], crit: number[] = []) {
	const best = store<Record<string, number>>(hub, "ordbest", () => ({}));
	let S = OG[key]; if (!S) S = OG[key] = { order: shuffleIdx(steps.length), got: 0, err: 0, t0: Date.now(), done: false };
	const wrap = el.createDiv("mp-og");
	const draw = () => {
		wrap.empty();
		const head = wrap.createDiv("mp-og-head");
		head.createDiv({ cls: "mp-strong", text: `Susun urutan yang benar — ketuk langkah ke-${Math.min(S.got + 1, steps.length)}` });
		head.createDiv({ cls: "mp-small mp-muted", text: `Benar ${S.got}/${steps.length} · salah ${S.err}${best[key] !== undefined ? ` · terbaik ${best[key]}%` : ""}` });
		const done = wrap.createEl("ol", { cls: "mp-og-done" });
		for (let i = 0; i < S.got; i++) done.createEl("li", { cls: crit.includes(i) ? "is-crit" : "", text: steps[i] });
		if (S.done) {
			const pct = Math.max(0, Math.round(((steps.length - S.err) * 100) / steps.length));
			const sec = Math.round((Date.now() - S.t0) / 1000);
			alertBox(wrap, pct >= 80 ? "green" : pct >= 60 ? "amber" : "red", `Skor ${pct}% · ${S.err} kesalahan · ${sec} detik`, pct >= 80 ? "Bagus! Urutan prosedur sudah dikuasai." : "Ulangi sampai tanpa kesalahan — perhatikan langkah kritis (ditandai merah).");
			const r = wrap.createDiv("mp-k-row"); r.style.setProperty("--c", "#2563eb");
			btn(r, "Ulangi dengan acakan baru", "rotate-ccw", () => { OG[key] = { order: shuffleIdx(steps.length), got: 0, err: 0, t0: Date.now(), done: false }; S = OG[key]; draw(); }, "primary");
			return;
		}
		const pool = wrap.createDiv("mp-og-pool");
		for (const i of S.order) {
			if (i < S.got) continue;
			const b = pool.createEl("button", { cls: "mp-og-it", text: steps[i] });
			b.onclick = () => {
				if (i === S.got) { S.got++; play("correct"); if (S.got === steps.length) { S.done = true; const pct = Math.max(0, Math.round(((steps.length - S.err) * 100) / steps.length)); best[key] = Math.max(best[key] ?? 0, pct); hub.plugin.requestSave(); play(pct >= 80 ? "victory" : "click"); } draw(); }
				else { S.err++; play("wrong"); b.addClass("is-wrong"); window.setTimeout(() => b.removeClass("is-wrong"), 500); wrap.querySelector(".mp-og-head .mp-small")?.setText(`Benar ${S.got}/${steps.length} · salah ${S.err}`); }
			};
		}
	};
	draw();
}

// ------------------------------------------------------------------ prosedur
interface Proc { id: string; t: string; ic: string; tools: string[]; steps: [string, string][]; crit: number[]; svg: string; extra: string }
const svgWrap = (inner: string, w = 360, h = 200) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica,Arial,sans-serif" font-size="11">${inner}</svg>`;
const SVG_NGT = svgWrap(`<rect width="360" height="200" rx="14" fill="#f0f9ff"/>
<path d="M120 40 q-30 0 -36 30 l-10 20 l12 4 q-4 14 6 20 q10 8 30 6 l0 70" fill="#fde68a" stroke="#92400e" stroke-width="2"/>
<circle cx="150" cy="62" r="34" fill="#fde68a" stroke="#92400e" stroke-width="2"/><ellipse cx="166" cy="64" rx="7" ry="11" fill="#fbbf24" stroke="#92400e"/>
<path d="M74 88 L166 64 L170 186" stroke="#dc2626" stroke-width="3" fill="none" stroke-dasharray="6 4"/>
<circle cx="74" cy="88" r="5" fill="#dc2626"/><circle cx="166" cy="64" r="5" fill="#dc2626"/><circle cx="170" cy="186" r="5" fill="#dc2626"/>
<text x="40" y="82" fill="#991b1b" font-weight="700">N (hidung)</text><text x="180" y="58" fill="#991b1b" font-weight="700">E (daun telinga)</text><text x="180" y="190" fill="#991b1b" font-weight="700">X (prosesus xifoideus)</text>
<text x="200" y="110" fill="#0f172a" font-size="12" font-weight="700">Panjang NGT = N→E→X</text><text x="200" y="126" fill="#334155">± 50–60 cm dewasa; tandai di selang</text>`);
const SVG_FOLEY = svgWrap(`<rect width="360" height="200" rx="14" fill="#f0fdf4"/>
<line x1="40" y1="160" x2="320" y2="160" stroke="#64748b" stroke-width="2"/><text x="250" y="178" fill="#475569">bidang tubuh</text>
<path d="M120 160 L190 60" stroke="#f59e0b" stroke-width="16" stroke-linecap="round"/><path d="M120 160 L190 60" stroke="#fef3c7" stroke-width="4" stroke-dasharray="4 4"/>
<path d="M150 160 A30 30 0 0 0 138 135" fill="none" stroke="#16a34a" stroke-width="2"/><text x="160" y="140" fill="#166534" font-weight="700">60–90°</text>
<path d="M190 60 L240 25" stroke="#2563eb" stroke-width="4"/><circle cx="246" cy="22" r="8" fill="#93c5fd" stroke="#2563eb"/>
<text x="200" y="98" fill="#0f172a" font-weight="700">Laki-laki: tegakkan penis</text><text x="200" y="114" fill="#334155">masukkan sampai urin keluar,</text><text x="200" y="128" fill="#334155">dorong lagi ± 5 cm, baru isi balon</text>`);
const SVG_IV = svgWrap(`<rect width="360" height="200" rx="14" fill="#fff1f2"/>
<rect x="20" y="70" width="320" height="18" fill="#fecaca"/><text x="24" y="66" fill="#9f1239">kulit</text>
<rect x="20" y="118" width="320" height="22" rx="11" fill="#7f1d1d" opacity=".8"/><text x="24" y="156" fill="#7f1d1d">vena</text>
<path d="M60 40 L190 124" stroke="#334155" stroke-width="5" stroke-linecap="round"/><path d="M60 40 L120 79" stroke="#16a34a" stroke-width="9" stroke-linecap="round" opacity=".7"/>
<path d="M120 79 A50 50 0 0 1 150 79" fill="none" stroke="#2563eb" stroke-width="2"/><text x="152" y="72" fill="#1e3a8a" font-weight="700">15–30°</text>
<text x="200" y="40" fill="#0f172a" font-weight="700">Bevel menghadap ATAS</text><text x="200" y="56" fill="#334155">flashback → turunkan sudut,</text><text x="200" y="70" fill="#334155">maju 2–3 mm, dorong kateter</text>`);
const SVG_SUT = svgWrap(`<rect width="360" height="200" rx="14" fill="#f5f3ff"/>
<rect x="20" y="70" width="140" height="70" fill="#fecaca"/><rect x="200" y="70" width="140" height="70" fill="#fecaca"/>
<path d="M90 70 q0 60 0 70 M270 70 q0 60 0 70" stroke="#fff" stroke-width="3"/>
<path d="M70 68 C70 150, 110 150, 110 68" fill="none" stroke="#1d4ed8" stroke-width="3"/><text x="40" y="60" fill="#1e3a8a" font-weight="700">Simple interrupted</text>
<path d="M240 68 C240 160, 300 160, 300 68 M255 68 C255 110, 285 110, 285 68" fill="none" stroke="#7c3aed" stroke-width="3"/><text x="215" y="60" fill="#5b21b6" font-weight="700">Matras vertikal</text>
<text x="30" y="170" fill="#334155">Tusuk tegak lurus 3–5 mm dari tepi, kedalaman sama kiri-kanan</text><text x="30" y="186" fill="#334155">→ tepi luka sedikit eversi; simpul tidak terlalu kencang</text>`);
const PROCS: Proc[] = [
	{ id: "ngt", t: "Pemasangan NGT (dewasa)", ic: "👃", svg: SVG_NGT, crit: [3, 7, 9],
		tools: ["Selang NGT 14–18 Fr", "Pelumas larut air", "Spuit 50 mL ujung kateter", "Kertas/strip pH", "Stetoskop", "Plester fiksasi", "Segelas air + sedotan (bila boleh menelan)", "Sarung tangan, handuk, bengkok", "Senter"],
		steps: [["Identifikasi, informed consent, kebersihan tangan, APD", "Jelaskan rasa tidak nyaman & sinyal berhenti (angkat tangan)."], ["Posisikan duduk tegak/semi-Fowler 45–90°", "Kepala netral, nanti sedikit menunduk saat menelan."], ["Periksa patensi lubang hidung", "Pilih lubang yang lebih lapang; riwayat fraktur/operasi hidung?"], ["Ukur panjang NEX & tandai", "Ujung hidung → daun telinga → prosesus xifoideus."], ["Lumasi 10–15 cm ujung selang", "Pelumas larut air (bukan petrolatum)."], ["Masukkan menyusuri dasar hidung ke belakang", "Sejajar palatum, bukan ke atas; putar pelan bila tertahan."], ["Saat di orofaring: minta menunduk & menelan", "Dorong selang setiap kali menelan (teguk air bila diizinkan)."], ["Hentikan & tarik bila batuk hebat, sesak, sianosis, tak bisa bersuara", "Tanda masuk trakea."], ["Dorong sampai tanda NEX", "Periksa mulut — selang tidak melingkar di orofaring."], ["Konfirmasi posisi: aspirat lambung pH ≤ 5,5", "Bila pH > 5,5 / tidak ada aspirat → foto toraks sebelum dipakai. Uji 'whoosh' auskultasi TIDAK boleh jadi satu-satunya konfirmasi."], ["Fiksasi tanpa menekan ala nasi, catat panjang eksternal", "Tandai selang di lubang hidung."], ["Dokumentasi", "Ukuran, lubang hidung, panjang, metode & hasil konfirmasi (pH/rontgen), toleransi pasien."]],
		extra: `!! Kontraindikasi :: Dugaan fraktur basis kranii/trauma wajah berat (pakai orogastrik), obstruksi/striktur esofagus, pascaoperasi esofagus/lambung baru (tanpa izin bedah). Hati-hati: varises esofagus, koagulopati berat, penurunan kesadaran tanpa proteksi jalan napas.\n> Cek ulang posisi sebelum setiap pemberian makan/obat dan bila pasien muntah/batuk hebat atau tanda selang bergeser.` },
	{ id: "foley", t: "Pemasangan kateter urin (Foley)", ic: "💧", svg: SVG_FOLEY, crit: [4, 7, 9, 11],
		tools: ["Kateter Foley 14–16 Fr (dewasa)", "Kantong urin steril (sistem tertutup)", "Spuit 10 mL berisi aqua steril (volume sesuai label balon)", "Gel lidokain steril 2% (laki-laki ± 10 mL)", "Set steril: kom, kasa, pinset, duk lubang", "Cairan pembersih (NaCl 0,9%/klorheksidin encer)", "Sarung tangan steril", "Plester / alat fiksasi"],
		steps: [["Identifikasi, informed consent, privasi, kebersihan tangan", "Pastikan indikasi kateter menetap tepat."], ["Posisi: laki-laki terlentang; perempuan dorsal recumbent (frog-leg)", "Pencahayaan baik."], ["Buka set steril, pakai sarung tangan steril, pasang duk lubang", "Tangan non-dominan menjadi 'kotor' setelah memegang genital."], ["Siapkan kateter & sambungkan ke kantong urin", "Sistem tertutup sejak awal."], ["Bersihkan meatus", "Laki-laki: retraksi preputium, bersihkan memutar dari meatus ke luar. Perempuan: buka labia, bersihkan dari depan ke belakang."], ["Laki-laki: masukkan gel lidokain ke uretra, tunggu 3–5 menit", "Perempuan: lumasi ujung kateter."], ["Laki-laki: tegakkan penis 60–90° dari tubuh", "Meluruskan lengkung uretra."], ["Masukkan kateter perlahan sampai urin keluar", "Jangan dipaksa bila tertahan — curiga striktur/BPH (rujuk/kateter Coudé oleh terlatih)."], ["Dorong lagi ± 5 cm (laki-laki sampai pangkal percabangan)", "Memastikan balon berada di kandung kemih, bukan uretra."], ["Isi balon dengan aqua steril sesuai label", "HENTIKAN bila pasien nyeri — balon mungkin di uretra."], ["Tarik pelan sampai tertahan", "Balon menempel di leher kandung kemih."], ["Laki-laki: kembalikan preputium ke posisi semula", "Mencegah parafimosis."], ["Fiksasi & gantung kantong di bawah kandung kemih", "Perempuan: paha dalam; laki-laki: abdomen bawah/paha. Kantong tidak menyentuh lantai."], ["Dokumentasi", "Indikasi, ukuran, volume balon, volume & warna urin awal, tanggal rencana evaluasi lepas."]],
		extra: `!! Jangan pasang kateter uretra :: Trauma pelvis dengan darah di meatus, hematoma perineum/skrotum, prostat tinggi ('high-riding') → curiga ruptur uretra: uretrografi/konsul urologi (kateter suprapubik).\n> Pencegahan CAUTI: lepas sesegera mungkin (evaluasi harian), sistem tertutup, kantong di bawah kandung kemih, kebersihan perineum harian.` },
	{ id: "infus", t: "Pemasangan infus (kanulasi vena perifer)", ic: "💉", svg: SVG_IV, crit: [6, 10, 12],
		tools: ["Kateter IV 20–22 G (dewasa); 18 G resusitasi/transfusi; 24 G anak", "Torniket", "Antiseptik klorheksidin 2% dalam alkohol 70% (atau alkohol 70%)", "Set infus yang sudah dialiri (tanpa udara) + cairan sesuai order", "Spuit NaCl 0,9% untuk flush", "Dressing transparan steril + label", "Kasa, sarung tangan bersih", "Wadah benda tajam"],
		steps: [["Identifikasi, informed consent, cek order cairan", "Cek alergi (plester, antiseptik)."], ["Kebersihan tangan, siapkan set infus — alirkan sampai bebas udara", "Klem tertutup."], ["Pilih vena distal di lengan non-dominan", "Hindari sendi, vena keras/sklerotik, lengan dengan fistula AV, pasca-mastektomi/diseksi aksila, infeksi, atau edema."], ["Pasang torniket 10–15 cm proksimal lokasi", "Nadi distal tetap teraba."], ["Palpasi vena: lurus, kenyal, memantul", "Kepalkan tangan/ketuk ringan/kompres hangat bila sulit."], ["Antisepsis memutar dari dalam ke luar, biarkan kering ± 30 detik", "Jangan meraba ulang lokasi yang sudah diantisepsis."], ["Pakai sarung tangan, tegangkan kulit di distal vena", "Mencegah vena bergulir."], ["Tusuk dengan bevel menghadap ke atas, sudut 15–30°", "Lebih landai untuk vena superfisial."], ["Lihat flashback darah, turunkan sudut, maju 2–3 mm lagi", "Memastikan ujung kateter plastik ikut masuk lumen."], ["Dorong kateter maju sambil menahan jarum tetap di tempat", "Jangan memasukkan kembali jarum ke kateter (risiko memotong kateter)."], ["Lepas torniket", "Sebelum menarik jarum."], ["Tekan vena di atas ujung kateter, tarik jarum", "Mengurangi darah keluar."], ["Langsung buang jarum ke wadah benda tajam", "Jangan menutup ulang jarum (recapping)."], ["Sambungkan set/flush NaCl — lancar, tidak bengkak, tidak nyeri", "Bengkak/nyeri = ekstravasasi → lepas."], ["Fiksasi dressing transparan, beri label tanggal & ukuran", "Atur tetesan sesuai order."], ["Dokumentasi", "Lokasi, ukuran, jumlah percobaan, tanggal, cairan & kecepatan."]],
		extra: `! Maksimal 2 kali percobaan per petugas :: Setelah itu minta petugas lebih berpengalaman / USG / akses intraoseus bila gawat darurat.\n> Pantau tiap shift dengan skala flebitis (VIP); ganti bila ada tanda flebitis/infiltrasi, bukan rutin berdasarkan waktu saja.` },
	{ id: "jahit", t: "Penjahitan luka (simple interrupted)", ic: "🪡", svg: SVG_SUT, crit: [2, 4, 5, 8],
		tools: ["Set heacting steril: needle holder, pinset sirurgis, gunting benang", "Benang: wajah 5-0/6-0, badan & ekstremitas 3-0/4-0, kulit kepala 3-0 (non-absorbable monofilamen)", "Lidokain 1% (maks 4,5 mg/kg; 7 mg/kg bila dengan epinefrin)", "Spuit 3–5 mL + jarum kecil", "NaCl 0,9% untuk irigasi (spuit 20–60 mL)", "Antiseptik, kasa, duk lubang", "Sarung tangan steril, APD"],
		steps: [["Identifikasi, informed consent, nilai luka & status tetanus", "Lokasi, ukuran, kedalaman, kontaminasi, waktu kejadian, fungsi neurovaskular & tendon distal."], ["Kebersihan tangan, APD, sarung tangan steril", "Posisi pasien nyaman, pencahayaan baik."], ["Anestesi lokal infiltrasi dari tepi luka (aspirasi dulu)", "Hitung dosis maksimal sebelum menyuntik; tunggu 3–5 menit."], ["Antisepsis kulit sekitar, pasang duk", "Antiseptik tidak dimasukkan ke dalam luka."], ["Irigasi luka dengan NaCl volume banyak, eksplorasi & debridement jaringan nonviabel", "Cari benda asing; luka kotor/gigitan/> 12–24 jam pertimbangkan tidak dijahit primer."], ["Pegang jarum di 1/3–1/2 dari pangkal dengan needle holder", "Jarum tegak lurus terhadap needle holder."], ["Tusuk tegak lurus kulit 3–5 mm dari tepi, ikuti lengkung jarum", "Wajah 2–3 mm."], ["Keluar simetris di sisi seberang dengan kedalaman sama", "Kedua tepi luka setinggi — eversi ringan."], ["Simpul instrumen: 2 lilitan, lalu 1 + 1 berlawanan arah", "Letakkan simpul di satu sisi luka; jangan terlalu kencang (edema pascatindakan)."], ["Potong benang sisakan 3–5 mm; jarak antar jahitan ≈ jarak dari tepi", "Mulai dari tengah luka untuk luka panjang."], ["Bersihkan, tutup kasa/salep", "Profilaksis tetanus sesuai status imunisasi & jenis luka."], ["Edukasi & jadwal angkat jahitan", "Wajah 3–5 hari; kulit kepala 7–10; badan & lengan 7–10; tungkai/di atas sendi 10–14."]],
		extra: `## Pilihan teknik jahitan
| Teknik | Kapan dipakai |
| Simple interrupted | Paling umum; satu jahitan lepas tidak membuka seluruh luka |
| Matras vertikal | Tepi cenderung inversi, kulit longgar/kendur — eversi lebih baik |
| Matras horizontal | Luka bertegangan tinggi, membantu hemostasis |
| Subkutikuler (intradermal) | Hasil kosmetik (wajah, insisi bedah bersih), benang absorbable/monofilamen |
| Jelujur (continuous) | Cepat untuk luka panjang & bersih; satu titik putus → terbuka seluruhnya |
!! Rujuk/konsul :: Cedera tendon, saraf, arteri, sendi terbuka; luka kelopak mata dengan tepi bebas, bibir melewati vermilion border, kartilago telinga/hidung; luka gigitan tangan; luka sangat terkontaminasi.` },
];
const PS = { id: "ngt", mode: "learn" as "learn" | "quiz" };
function procTab(hub: HubView, el: HTMLElement) {
	const r = el.createDiv("mp-k-chips");
	for (const p of PROCS) { const b = r.createEl("button", { cls: "mp-k-chip" + (PS.id === p.id ? " is-on" : ""), text: `${p.ic} ${p.t}` }); b.onclick = () => { PS.id = p.id; hub.renderPage(); }; }
	const P = PROCS.find((x) => x.id === PS.id)!;
	seg(el, [["learn", "📘 Belajar langkah"], ["quiz", "🎯 Uji urutan (skor otomatis)"]], PS.mode, (v) => { PS.mode = v; hub.renderPage(); }, "Mode");
	if (PS.mode === "quiz") { orderGame(hub, el, "proc-" + P.id, P.steps.map((s) => s[0]), P.crit); return; }
	const g = el.createDiv("mp-ps-grid");
	const vis = g.createDiv("mp-ps-vis"); vis.innerHTML = P.svg;
	const tl = card(g, { title: "Persiapan alat", icon: "package" }); const ul = tl.createEl("ul", { cls: "mp-pff-ul" }); for (const t of P.tools) ul.createEl("li", { text: t });
	const c = card(el, { title: `Langkah ${P.t}`, icon: "list-ordered", sub: "Langkah bertanda ⚠️ adalah langkah kritis (gagal = tidak lulus OSCE)" });
	const ol = c.createDiv("mp-ps-steps");
	P.steps.forEach(([t, d], i) => { const row = ol.createDiv("mp-ps-step" + (P.crit.includes(i) ? " is-crit" : "")); row.createDiv({ cls: "mp-ps-n", text: String(i + 1) }); const tx = row.createDiv(); tx.createDiv({ cls: "mp-strong", text: (P.crit.includes(i) ? "⚠️ " : "") + t }); tx.createDiv({ cls: "mp-pff-how", text: d }); });
	md(el, P.extra);
}

// ------------------------------------------------------------------ PPI & APD
const DON: [string, string, string][] = [["Kebersihan tangan", "Handrub 20–30 detik atau cuci tangan 40–60 detik (6 langkah WHO)", "hand"], ["Gaun", "Menutup badan dari leher sampai lutut, lengan sampai pergelangan; ikat di leher & pinggang belakang", "gown"], ["Masker bedah / respirator N95", "Kencangkan tali, jepit klip hidung; respirator: lakukan seal check", "mask"], ["Pelindung mata / face shield", "Di atas wajah, sesuaikan agar pas", "eye"], ["Sarung tangan", "Tarik sampai menutupi manset gaun", "glove"]];
const DOFF: [string, string, string][] = [["Lepas sarung tangan", "Bagian luar terkontaminasi: jepit sarung tangan di telapak, lepas; masukkan jari ke dalam sarung tangan kedua lalu kupas — lakukan kebersihan tangan bila tangan terkontaminasi", "glove"], ["Lepas pelindung mata / face shield", "Pegang dari tali/gagang belakang (bagian depan terkontaminasi)", "eye"], ["Lepas gaun", "Buka ikatan, tarik menjauh dari leher & bahu menyentuh bagian dalam saja, gulung bagian luar ke dalam", "gown"], ["Lepas masker / respirator", "Pegang tali bawah lalu atas, jangan menyentuh bagian depan (respirator dilepas di luar ruangan isolasi)", "mask"], ["Kebersihan tangan", "Segera setelah semua APD dilepas; ulangi bila tangan terkontaminasi di sela langkah", "hand"]];
function apdSvg(on: Set<string>, step: string) {
	// 7.5: figur tenaga kesehatan yang lebih hidup; lapisan APD & sorotan langkah tetap sama urutannya
	const hi = (k: string) => (step === k ? ' stroke="#f59e0b" stroke-width="4"' : "");
	const glow = (k: string, x: number, y: number, r: number) => (step === k ? `<circle cx="${x}" cy="${y}" r="${r}" fill="#fde68a" opacity=".55"><animate attributeName="r" values="${r};${r + 6};${r}" dur="1.6s" repeatCount="indefinite"/></circle>` : "");
	const LBL: Record<string, string> = { hand: "Kebersihan tangan", gown: "Gaun", mask: "Masker / respirator", eye: "Pelindung mata", glove: "Sarung tangan" };
	return svgWrap(`<defs><linearGradient id="apbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#ede9fe"/></linearGradient>
<linearGradient id="apsc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#0d9488"/></linearGradient>
<linearGradient id="apgw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#facc15"/></linearGradient></defs>
<rect width="220" height="260" rx="18" fill="url(#apbg)"/><circle cx="34" cy="40" r="22" fill="#fff" opacity=".5"/><circle cx="190" cy="214" r="30" fill="#fff" opacity=".45"/>
<ellipse cx="110" cy="250" rx="58" ry="6" fill="#0f172a" opacity=".12"/>
${glow("hand", 58, 170, 22)}${glow("hand", 162, 170, 22)}${glow("glove", 58, 170, 20)}${glow("glove", 162, 170, 20)}${glow("mask", 110, 66, 26)}${glow("eye", 110, 48, 30)}${glow("gown", 110, 130, 50)}
<rect x="80" y="182" width="24" height="60" rx="10" fill="#115e59"/><rect x="116" y="182" width="24" height="60" rx="10" fill="#115e59"/>
<rect x="74" y="236" width="34" height="12" rx="6" fill="#334155"/><rect x="112" y="236" width="34" height="12" rx="6" fill="#334155"/>
<rect x="48" y="92" width="24" height="70" rx="12" fill="url(#apsc)"/><rect x="148" y="92" width="24" height="70" rx="12" fill="url(#apsc)"/>
<circle cx="60" cy="168" r="11" fill="#f4c7a1"/><circle cx="160" cy="168" r="11" fill="#f4c7a1"/>
<path d="M72 88 Q72 80 82 80 H138 Q148 80 148 88 V186 H72 Z" fill="url(#apsc)"/><path d="M98 80 L110 100 L122 80" fill="#f4c7a1"/><path d="M98 80 L110 100 L122 80" fill="none" stroke="#0f766e" stroke-width="2"/>
<rect x="124" y="110" width="14" height="12" rx="3" fill="#ccfbf1"/><path d="M84 116 q6 18 14 0" fill="none" stroke="#e2e8f0" stroke-width="2.5"/><circle cx="91" cy="132" r="5" fill="#cbd5e1"/>
<rect x="102" y="70" width="16" height="14" rx="6" fill="#e9b48c"/>
<circle cx="110" cy="50" r="25" fill="#f4c7a1"/><circle cx="85" cy="52" r="5" fill="#e9b48c"/><circle cx="135" cy="52" r="5" fill="#e9b48c"/>
<path d="M85 46 Q86 22 110 22 Q134 22 135 46 Q128 34 112 34 Q96 34 85 46 Z" fill="#3f2a1d"/>
<circle cx="101" cy="51" r="3" fill="#1e293b"/><circle cx="119" cy="51" r="3" fill="#1e293b"/><circle cx="96" cy="59" r="3.5" fill="#fca5a5" opacity=".6"/><circle cx="124" cy="59" r="3.5" fill="#fca5a5" opacity=".6"/>
${on.has("mask") ? "" : `<path d="M103 61 Q110 67 117 61" fill="none" stroke="#9a3412" stroke-width="2" stroke-linecap="round"/>`}
${on.has("gown") ? `<path d="M66 84 Q70 78 82 78 H138 Q150 78 154 84 L176 96 V160 H150 V210 H70 V160 H44 V96 Z" fill="url(#apgw)" opacity=".95"${hi("gown")}/><path d="M110 82 V206" stroke="#eab308" stroke-width="1.5" opacity=".6"/><path d="M72 150 q-10 6 -14 16 M148 150 q10 6 14 16" stroke="#ca8a04" stroke-width="2" fill="none"/>` : ""}
${on.has("mask") ? `<path d="M90 56 Q110 50 130 56 L128 72 Q110 80 92 72 Z" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"${hi("mask")}/><path d="M94 62 H126 M94 67 H126" stroke="#7dd3fc" stroke-width="1.2"/><path d="M90 58 L84 52 M130 58 L136 52" stroke="#0284c7" stroke-width="1.5"/>` : ""}
${on.has("eye") ? `<path d="M80 28 H140 Q146 28 146 34 V66 Q146 76 136 76 H84 Q74 76 74 66 V34 Q74 28 80 28 Z" fill="#bae6fd" opacity=".45" stroke="#0369a1" stroke-width="1.5"${hi("eye")}/><rect x="80" y="24" width="60" height="7" rx="3.5" fill="#0369a1"/><path d="M84 36 L92 30" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>` : ""}
${on.has("glove") ? `<rect x="46" y="154" width="28" height="28" rx="12" fill="#a78bfa"${hi("glove")}/><rect x="146" y="154" width="28" height="28" rx="12" fill="#a78bfa"${hi("glove")}/><rect x="46" y="152" width="28" height="7" rx="3.5" fill="#8b5cf6"/><rect x="146" y="152" width="28" height="7" rx="3.5" fill="#8b5cf6"/>` : ""}
${step === "hand" ? `<circle cx="60" cy="168" r="20" fill="none" stroke="#16a34a" stroke-width="3.5" stroke-dasharray="5 4"/><circle cx="160" cy="168" r="20" fill="none" stroke="#16a34a" stroke-width="3.5" stroke-dasharray="5 4"/><circle cx="40" cy="150" r="5" fill="#bbf7d0" stroke="#16a34a"/><circle cx="182" cy="152" r="4" fill="#bbf7d0" stroke="#16a34a"/><circle cx="36" cy="182" r="3.5" fill="#bbf7d0" stroke="#16a34a"/><circle cx="184" cy="186" r="5" fill="#bbf7d0" stroke="#16a34a"/>` : ""}
${LBL[step] ? `<rect x="${110 - LBL[step].length * 3.4 - 12}" y="6" width="${LBL[step].length * 6.8 + 24}" height="20" rx="10" fill="#fff" opacity=".92"/><text x="110" y="20" text-anchor="middle" fill="#0f766e" font-weight="700">${LBL[step]}</text>` : ""}`, 220, 260);
}
const AP = { mode: "don" as "don" | "doff" | "quiz", i: 0, play: false };
let apTimer = 0;
function apdTab(hub: HubView, el: HTMLElement) {
	seg(el, [["don", "Memakai (donning)"], ["doff", "Melepas (doffing)"], ["quiz", "🎯 Uji urutan"]], AP.mode, (v) => { AP.mode = v; AP.i = 0; AP.play = false; window.clearInterval(apTimer); hub.renderPage(); }, "Mode");
	if (AP.mode === "quiz") {
		const which = el.createDiv("mp-k-h4"); which.setText("Urutan MEMAKAI APD"); orderGame(hub, el, "apd-don", DON.map((d) => d[0]), [0]);
		el.createDiv({ cls: "mp-k-h4", text: "Urutan MELEPAS APD" }); orderGame(hub, el, "apd-doff", DOFF.map((d) => d[0]), [0, 4]);
		return;
	}
	const L = AP.mode === "don" ? DON : DOFF;
	const g = el.createDiv("mp-ps-grid");
	const vis = g.createDiv("mp-ps-vis mp-apd-vis");
	const info = g.createDiv();
	const draw = () => {
		const on = new Set<string>();
		if (AP.mode === "don") L.slice(0, AP.i + 1).forEach(([, , k]) => k !== "hand" && on.add(k));
		else { ["gown", "mask", "eye", "glove"].forEach((k) => on.add(k)); L.slice(0, AP.i + 1).forEach(([, , k]) => k !== "hand" && on.delete(k)); if (L[AP.i][2] !== "hand") on.add(L[AP.i][2]); }
		vis.innerHTML = apdSvg(on, L[AP.i][2]);
		info.empty();
		info.createDiv({ cls: "mp-k-h4", text: `Langkah ${AP.i + 1}/${L.length}` });
		info.createDiv({ cls: "mp-apd-t", text: L[AP.i][0] });
		info.createDiv({ cls: "mp-pff-how", text: L[AP.i][1] });
		const r = info.createDiv("mp-k-row"); r.style.setProperty("--c", "#0284c7");
		btn(r, "Sebelumnya", "chevron-left", () => { AP.i = Math.max(0, AP.i - 1); draw(); }, "ghost");
		btn(r, "Berikutnya", "chevron-right", () => { AP.i = Math.min(L.length - 1, AP.i + 1); draw(); }, "soft");
		btn(r, AP.play ? "Jeda" : "Putar animasi", AP.play ? "pause" : "play", () => { AP.play = !AP.play; window.clearInterval(apTimer); if (AP.play) apTimer = window.setInterval(() => { if (!vis.isConnected) { window.clearInterval(apTimer); return; } AP.i = (AP.i + 1) % L.length; draw(); }, 2200); draw(); }, "primary");
		const ol = info.createEl("ol", { cls: "mp-apd-list" }); L.forEach(([t], i) => { const li = ol.createEl("li", { text: t, cls: i === AP.i ? "is-on" : i < AP.i ? "is-done" : "" }); li.onclick = () => { AP.i = i; draw(); }; });
	};
	draw();
	md(el, AP.mode === "don" ? `> Pilih APD sesuai risiko paparan (penilaian risiko): kontak cairan tubuh → sarung tangan ± gaun; percikan → + masker bedah & pelindung mata; prosedur penghasil aerosol / penyakit airborne → respirator N95 + pelindung mata.` : `!! Prinsip melepas APD :: Anggap bagian depan & luar APD terkontaminasi; sentuh hanya bagian dalam/tali. Lepas di area yang ditentukan (anteroom), respirator dilepas setelah keluar ruangan isolasi. Kebersihan tangan segera bila tangan terkontaminasi di tengah urutan.`);
}
const ISO = `## Jenis isolasi berdasarkan transmisi (di atas kewaspadaan standar)
| Jenis | Contoh penyakit | APD | Kamar & transportasi |
| Kontak | MRSA/MDRO, C. difficile, diare infeksius pada inkontinen, skabies, infeksi kulit luas, RSV (+droplet) | Sarung tangan + gaun saat masuk kamar | Kamar tunggal/kohort; alat (stetoskop, tensimeter) khusus pasien |
| Droplet | Influenza, pertusis, difteri faring, meningitis meningokokus, rubela, mumps, mikoplasma | Masker bedah (+ pelindung mata bila percikan) dalam jarak ≤ 1–2 m | Kamar tunggal/kohort, jarak ≥ 1 m; pasien memakai masker saat transport |
| Airborne | TB paru/laring, campak, varisela & zoster diseminata (+kontak), COVID-19 saat prosedur aerosol | Respirator N95 (fit-tested) | Ruang tekanan negatif ≥ 12 ACH, pintu tertutup; batasi transport, pasien memakai masker bedah |
> Kewaspadaan standar untuk SEMUA pasien: kebersihan tangan, APD sesuai risiko, etika batuk, penanganan benda tajam & linen, dekontaminasi alat & lingkungan, penyuntikan aman.
## 5 momen kebersihan tangan (WHO)
1. Sebelum kontak dengan pasien
2. Sebelum tindakan aseptik
3. Setelah terpapar cairan tubuh pasien
4. Setelah kontak dengan pasien
5. Setelah kontak dengan lingkungan sekitar pasien
- Handrub berbasis alkohol 20–30 detik; cuci tangan sabun & air 40–60 detik bila tangan tampak kotor, setelah kontak C. difficile/norovirus, sebelum makan & setelah toilet`;
const BUNDLE = `## Bundel VAP (pneumonia terkait ventilator)
- Elevasi kepala 30–45°
- Penilaian harian sedasi (sedation vacation) & kesiapan lepas ventilator (SBT)
- Kebersihan mulut rutin (sikat gigi/oral care)
- Tekanan cuff ETT 20–30 cmH₂O; suction subglotis bila tersedia
- Profilaksis ulkus stres & trombosis vena dalam sesuai indikasi
## Bundel IADP / CLABSI (infeksi aliran darah kateter sentral)
- Insersi: kebersihan tangan, barier maksimal (topi, masker, gaun & sarung tangan steril, duk besar), klorheksidin > 0,5% dalam alkohol, hindari vena femoralis pada dewasa, panduan USG
- Perawatan: evaluasi harian kebutuhan kateter, 'scrub the hub' 15 detik sebelum akses, ganti dressing transparan tiap 7 hari (kasa tiap 2 hari) atau bila kotor/lepas
## Bundel ISK / CAUTI (infeksi saluran kemih terkait kateter)
- Pasang hanya bila indikasi tepat; pertimbangkan alternatif (kateter intermiten, kondom kateter)
- Teknik aseptik saat pemasangan, sistem drainase tertutup
- Kantong urin di bawah kandung kemih, tidak menyentuh lantai, kosongkan sebelum penuh
- Evaluasi harian & lepas sesegera mungkin
## Bundel IDO / SSI (infeksi daerah operasi)
- Mandi dengan sabun/antiseptik sebelum operasi
- Jangan mencukur dengan pisau cukur; bila perlu gunakan clipper sesaat sebelum operasi
- Antibiotik profilaksis ≤ 60 menit sebelum insisi (vankomisin/fluorokuinolon ≤ 120 menit), ulang bila operasi lama
- Normotermia, kontrol glukosa (< 200 mg/dL), antiseptik kulit klorheksidin-alkohol`;

export function renderProsim(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "prosim", icon: "hand", title: "Simulasi prosedur klinis", sub: "NGT, kateter urin, infus, dan jahit luka: alat, visualisasi anatomis, langkah kritis, dan uji urutan dengan skor otomatis", color: "#0d9488",
		tabs: [["proc", "Prosedur", "list-ordered", procTab]], foot: "Simulasi untuk belajar; praktik pada pasien harus di bawah supervisi sesuai kompetensi & SOP fasilitas." });
}
export function renderPpi(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "ppi", icon: "shield-check", title: "PPI & APD", sub: "Urutan memakai & melepas APD beranimasi, jenis isolasi berdasarkan transmisi, kebersihan tangan, dan bundel pencegahan infeksi", color: "#0284c7",
		tabs: [["apd", "APD", "shirt", apdTab], ["iso", "Isolasi & tangan", "hand", ISO], ["bundle", "Bundel infeksi", "list-checks", BUNDLE]], foot: "Rujukan: CDC (urutan APD), HICPAC 2007, Permenkes 27/2017 Pedoman PPI, WHO hand hygiene." });
}
void fmtN; void note;
