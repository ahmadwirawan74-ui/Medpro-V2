/**
 * MedPro 3.6 — Racik salep/krim/pasta/bedak/losio interaktif.
 * Pilih contoh racikan atau susun sendiri → gram tiap bahan & basis (ad) dihitung otomatis → cek kadar, keamanan
 * & inkompatibilitas otomatis → kebutuhan gram dari satuan ujung jari (FTU) → aturan pakai & etiket otomatis →
 * resep R/ siap salin atau kirim ke CPPT. Racikan bisa disimpan sebagai favorit.
 */
import { Notice } from "obsidian";
import { etiketCard, jarArt, salepJar } from "./dosevis";
import type { HubView } from "./hub-view";
import { btn, fmtN, num, pageHead, select, store, save, text, uid } from "./kit";
import { cpptPrefill } from "./med-cppt";
import { DRUGS } from "./med-data";
import { copyText, openDrug } from "./medis";
import { AGES, AGE_F, AREAS, BASES, FORMS, INGS, SIZES, TPLS, type Age, type Form, type Ing, type Kls } from "./racik-data";

interface Item { id: string; v: number }
interface Cur { form: Form; base: string; total: number; items: Item[]; age: Age; area: string; freq: number; days: number; pro: string; tpl?: string; note?: string }
interface Saved extends Cur { sid: string; t: number; name: string }
interface RkState { cur: Cur; saved: Saved[]; q: string }

const def = (): Cur => ({ form: "salep", base: "vaselin", total: 30, items: [], age: "dewasa", area: "lesi", freq: 0, days: 0, pro: "" });
const st = (hub: HubView) => store<RkState>(hub, "racik", () => ({ cur: def(), saved: [], q: "" }));
const ING = new Map(INGS.map((i) => [i.id, i]));
const f2 = (n: number) => fmtN(n, n < 1 ? 2 : n < 10 ? 2 : 1);
const LATIN: Record<Form, string> = { salep: "m.f. ungt.", krim: "m.f. cream", pasta: "m.f. pasta", bedak: "m.f. pulv. adsp.", losio: "m.f. lotio" };

/** Tambahkan bahan (dari halaman obat) lalu buka halaman racik. */
export function racikWith(hub: HubView, drugId: string) {
	const s = st(hub);
	const b = BASES.find((x) => x.drug === drugId);
	const i = INGS.find((x) => x.drug === drugId && !x.jadi) ?? INGS.find((x) => x.drug === drugId);
	if (i) {
		if (!i.forms.includes(s.cur.form)) { s.cur.form = i.forms[0]; s.cur.base = FORMS.find((f) => f.id === s.cur.form)!.base; }
		if (!s.cur.items.some((x) => x.id === i.id)) s.cur.items.push({ id: i.id, v: i.jadi ? Math.min(5, s.cur.total) : i.def });
	} else if (b) { s.cur.form = b.forms[0]; s.cur.base = b.id; }
	save(hub); hub.navigate("mracik");
}
/** Muat contoh racikan untuk satu penyakit (dipakai dari halaman penyakit). */
const DZ_X: Record<string, string[]> = { varisela: ["miliaria", "gatal"], urtikaria: ["gatal"], iktiosis: ["xerosis"], "pitiriasis-alba": ["xerosis"], "akne-sedang-berat": ["akne"], "skabies-krustosa": ["salep24"], tinea: ["salep24", "tinea-radang"], "dermatitis-numularis": ["likenifikasi"] };
export function racikForDz(dzId: string) { const x = DZ_X[dzId] ?? []; return TPLS.filter((t) => t.dzId === dzId || x.includes(t.id)); }
export function racikLoad(hub: HubView, tplId: string) { const t = TPLS.find((x) => x.id === tplId); if (t) { st(hub).cur = fromTpl(t, st(hub).cur.pro); save(hub); } hub.navigate("mracik"); }
export const RACIK_DRUGS = new Set([...INGS.map((i) => i.drug), ...BASES.map((b) => b.drug)].filter(Boolean) as string[]);

function fromTpl(t: (typeof TPLS)[number], pro = ""): Cur {
	return { form: t.form, base: t.base, total: t.total, items: t.items.map(([id, v]) => ({ id, v })), age: t.age ?? "dewasa", area: t.area ?? "lesi", freq: 0, days: 0, pro, tpl: t.id };
}

// ------------------------------------------------------------------ perhitungan
interface Row { it: Item; ing: Ing; g: number; eff: number; unit: string; status: "rendah" | "ok" | "tinggi" | "lebih" }
function rows(c: Cur): Row[] {
	const out: Row[] = [];
	for (const it of c.items) {
		const ing = ING.get(it.id); if (!ing) continue;
		const g = ing.jadi ? it.v : (it.v / 100) * c.total;
		const eff = ing.jadi ? (ing.jadi.pct * it.v) / Math.max(c.total, 0.0001) : it.v;
		const status = eff > ing.max + 1e-9 ? "lebih" : eff > ing.range[1] + 1e-9 ? "tinggi" : eff < ing.range[0] - 1e-9 ? "rendah" : "ok";
		out.push({ it, ing, g, eff, unit: ing.jadi?.unit ?? "%", status });
	}
	return out;
}
const has = (r: Row[], k: Kls) => r.some((x) => x.ing.kls === k && x.g > 0);
const maxPot = (r: Row[]) => Math.max(0, ...r.filter((x) => x.ing.kls === "steroid" && x.g > 0).map((x) => x.ing.pot ?? 1));

interface Use { freq: number; days: number; night: boolean; lat: string; how: string[]; lead: string }
function autoUse(c: Cur, r: Row[]): Use {
	const pot = maxPot(r);
	const scab = r.some((x) => x.ing.id === "sulfur" && x.eff >= 4) && c.area === "seluruh";
	const popok = (c.form === "pasta" || c.base === "zno") && c.area === "lipatan";
	const how: string[] = [];
	let u: Omit<Use, "how" | "lat">;
	if (scab) {
		u = { freq: 1, days: 3, night: true, lead: "skabies" };
		how.push(`Oleskan tipis & merata ke seluruh tubuh dari leher sampai ujung kaki, termasuk sela jari, lipatan, kuku & genital${c.age === "bayi" ? " (bayi: termasuk kepala & wajah, hindari mata dan mulut)" : ""}, malam hari 3 malam berturut-turut.`, "Mandi 24 jam setelah olesan terakhir. Oleskan ulang bila tangan dicuci.", "Obati semua anggota serumah bersamaan; cuci sprei, handuk & pakaian dengan air panas, jemur di bawah matahari.");
	} else if (popok) {
		u = { freq: 4, days: 7, night: false, lead: "popok" };
		how.push("Bersihkan & keringkan area dengan lembut, lalu oleskan cukup tebal setiap ganti popok.", "Tidak perlu dihapus tuntas setiap kali; bersihkan sisa dengan minyak/kapas basah.", "Ganti popok sesering mungkin; beri waktu tanpa popok.");
	} else if (pot >= 3) {
		u = { freq: pot >= 4 || r.some((x) => x.ing.id === "mometason-jadi") ? 1 : 2, days: 14, night: false, lead: "steroid" };
		how.push("Oleskan tipis hanya pada lesi (takaran satuan ujung jari), ratakan tanpa digosok kuat.", `Maksimal ${pot >= 4 ? "2 minggu" : "2 minggu"}; setelah membaik kurangi bertahap (selang sehari) lalu hentikan.`, "Jangan dioleskan di wajah, lipatan, atau genital kecuali atas instruksi dokter.");
	} else if (has(r, "depigmentasi")) {
		u = { freq: 1, days: 56, night: true, lead: "depigmentasi" };
		how.push("Oleskan tipis pada bercak malam hari setelah cuci muka.", "Pagi hari wajib tabir surya SPF ≥ 30 dan ulangi tiap 2–3 jam bila di luar.", "Evaluasi 8 minggu; jangan lebih dari 3 bulan terus-menerus.");
	} else if (has(r, "antijamur")) {
		u = { freq: 2, days: pot ? 14 : 28, night: false, lead: "antijamur" };
		how.push("Cuci & keringkan area, oleskan tipis pada lesi dan 2 cm kulit sehat di sekitarnya, pagi & sore.", pot ? "Kombinasi dengan kortikosteroid hanya 1–2 minggu; lanjutkan dengan antijamur saja hingga 1–2 minggu setelah lesi hilang." : "Lanjutkan 1–2 minggu setelah lesi hilang agar tidak kambuh.", "Jaga area tetap kering; jangan berbagi handuk.");
	} else if (has(r, "antibiotik")) {
		u = { freq: 3, days: 7, night: false, lead: "antibiotik" };
		how.push("Bersihkan krusta/lesi dengan air hangat & sabun, keringkan, lalu oleskan tipis.", "Maksimal 7–10 hari untuk mencegah resistansi.");
	} else if (has(r, "ter")) {
		u = { freq: 1, days: 28, night: true, lead: "ter" };
		how.push("Oleskan tipis pada plak malam hari; kenakan pakaian lama (dapat menodai).", "Hindari sinar matahari langsung pada area yang diolesi.", "Evaluasi setelah 2–4 minggu.");
	} else if (has(r, "keratolitik") || has(r, "skabisida")) {
		u = { freq: 2, days: 28, night: false, lead: "keratolitik" };
		how.push(c.area === "tangankaki" ? "Rendam kaki/tangan dalam air hangat 10 menit, keringkan, lalu oleskan pada bagian yang menebal (malam dapat ditutup kaus kaki)." : "Oleskan tipis pada lesi 1–2x sehari, hindari kulit sehat & mukosa.", "Hentikan bila kulit menjadi merah, perih, atau lecet.");
	} else if (has(r, "anestesi")) {
		u = { freq: 3, days: 5, night: false, lead: "anestesi" };
		how.push("Oleskan tipis pada area nyeri yang kulitnya utuh, maksimal 3–4x sehari.", "Jangan dioleskan pada area luas atau luka terbuka.");
	} else if (has(r, "antigatal")) {
		u = { freq: 3, days: 7, night: false, lead: "antigatal" };
		how.push(c.form === "bedak" ? "Taburkan tipis pada kulit yang kering setelah mandi, bila gatal." : c.form === "losio" ? "Kocok dahulu, oleskan pada area gatal bila perlu." : "Oleskan pada area gatal bila perlu.", "Maksimal 3–4x sehari; jangan digaruk.");
	} else {
		u = { freq: 2, days: 30, night: false, lead: "emolien" };
		how.push("Oleskan merata setelah mandi selagi kulit masih sedikit lembap, 2–3x sehari.", "Gunakan rutin walaupun kulit sudah membaik.");
	}
	if (c.freq > 0) u.freq = c.freq;
	if (c.days > 0) u.days = c.days;
	if (c.form === "losio") how.push("Kocok dahulu sebelum dipakai.");
	if (c.form === "bedak" && c.age === "bayi") how.push("Taburkan di tangan dahulu lalu usapkan — jangan ditabur dekat wajah bayi.");
	how.push("Obat luar — jangan ditelan; jauhkan dari mata & mulut. Cuci tangan setelah mengoleskan.");
	const wet = c.form === "krim" || c.form === "losio" || r.some((x) => x.ing.jadi);
	how.push(`Simpan di suhu ruang, tertutup rapat, terlindung cahaya. Gunakan dalam ${wet ? "30 hari" : "3 bulan"} sejak diracik.`);
	const lat = scab ? "S. u.e. malam hari, 3 malam berturut-turut" : u.lead === "popok" ? "S. u.e. tiap ganti popok" : u.lead === "antigatal" ? `S. p.r.n. maks ${u.freq} d.d. u.e.` : `S. ${u.freq} d.d. u.e.${u.night ? " (malam)" : ""}`;
	return { ...u, how, lat };
}

interface Warn { tone: "red" | "amber" | "blue"; text: string }
function checks(c: Cur, r: Row[], use: Use, need: number): Warn[] {
	const w: Warn[] = [];
	const add = (tone: Warn["tone"], t: string) => w.push({ tone, text: t });
	const actG = r.reduce((a, x) => a + x.g, 0);
	const baseG = c.total - actG;
	const big = ["seluruh", "badan", "tungkai"].includes(c.area);
	const thin = ["wajah", "lipatan"].includes(c.area);
	if (!r.length) add("blue", "Belum ada bahan aktif — pilih contoh racikan atau tambahkan bahan di bawah.");
	if (baseG < 0) add("red", `Jumlah bahan (${f2(actG)} g) melebihi berat total ${c.total} g — naikkan berat total atau kurangi bahan.`);
	else if (r.length && baseG / c.total < 0.4 && c.form !== "pasta") add("amber", `Basis hanya ${fmtN((baseG / c.total) * 100, 0)}% — konsistensi bisa terlalu keras/encer; pertimbangkan berat total lebih besar.`);
	for (const x of r) {
		const lim = `${f2(x.ing.range[0])}–${f2(x.ing.range[1])} ${x.unit}`;
		if (x.status === "lebih") add("red", `${x.ing.name}: kadar ${f2(x.eff)} ${x.unit} melebihi batas lazim maksimal ${f2(x.ing.max)} ${x.unit}.`);
		else if (x.status === "tinggi") add("amber", `${x.ing.name}: ${f2(x.eff)} ${x.unit} di atas rentang lazim ${lim} — pastikan area kecil & disengaja.`);
		else if (x.status === "rendah" && x.g > 0) add("amber", `${x.ing.name}: ${f2(x.eff)} ${x.unit} di bawah rentang efektif ${lim}${x.ing.jadi ? " (pengenceran terlalu besar)" : ""}.`);
		if (!x.ing.forms.includes(c.form)) add("amber", `${x.ing.name} kurang lazim dalam bentuk ${c.form}.`);
		if (x.ing.jadi && c.form === "salep" && x.ing.name.includes("krim")) add("amber", `${x.ing.name} adalah krim — dicampur basis salep dapat memisah; pilih bentuk krim atau gunakan versi salep jadi.`);
	}
	const sal = r.find((x) => x.ing.id === "salisilat");
	if (sal) {
		if (c.age === "bayi") add("red", "Asam salisilat pada bayi: risiko salisilisme (absorpsi tinggi) — hindari.");
		else if (c.age === "anak" && big && sal.eff >= 3) add("amber", "Asam salisilat ≥ 3% pada area luas anak — risiko salisilisme; batasi area.");
		if (c.area === "seluruh" && sal.eff >= 5) add("red", "Asam salisilat ≥ 5% di seluruh tubuh — risiko salisilisme (tinnitus, mual, napas cepat).");
		if (thin && sal.eff > 3) add("amber", "Asam salisilat > 3% di wajah/lipatan — iritatif.");
		if ((c.base === "zno" || r.some((x) => x.ing.id === "zno")) && sal.eff > 3) add("amber", "Asam salisilat + ZnO dapat bereaksi membentuk seng salisilat — lazim hanya pada kadar rendah (Pasta Lassar 2%); konsultasikan apoteker.");
	}
	const ster = r.filter((x) => x.ing.kls === "steroid" && x.g > 0);
	const pot = maxPot(r);
	if (ster.length > 1) add("red", "Dua kortikosteroid dalam satu racikan — pilih satu saja.");
	if (pot >= 3 && thin) add("red", "Kortikosteroid potensi kuat di wajah/lipatan/genital — risiko atrofi, rosasea steroid; gunakan hidrokortison 1% atau takrolimus.");
	if (pot >= 3 && c.age === "bayi") add("red", "Kortikosteroid potensi kuat pada bayi — risiko supresi adrenal; gunakan hidrokortison 1% singkat.");
	else if (pot >= 3 && c.age === "anak") add("amber", "Kortikosteroid kuat pada anak — area kecil & maksimal 5–7 hari.");
	if (pot >= 3 && use.days > 14) add("amber", `Kortikosteroid kuat ${use.days} hari — batasi maksimal 2 minggu lalu tapering.`);
	if (pot >= 4 && need > 50 / 7 * Math.min(use.days, 7) && use.days >= 7) add("red", "Klobetasol: maksimal 50 g/minggu.");
	if (pot >= 3 && big) add("amber", "Kortikosteroid kuat di area luas — risiko efek sistemik.");
	if (pot && has(r, "skabisida") && c.area === "seluruh") add("amber", "Kortikosteroid tidak dianjurkan pada racikan skabies (gatal pascaskabies dapat diberi antihistamin oral).");
	if (r.filter((x) => x.ing.kls === "antibiotik" && x.g > 0).length > 1) add("amber", "Dua antibiotik topikal sekaligus — tidak perlu, tingkatkan risiko resistansi/alergi.");
	if (has(r, "antibiotik") && use.days > 10) add("amber", "Antibiotik topikal > 10 hari meningkatkan resistansi.");
	if (has(r, "depigmentasi") && c.age === "hamil") add("red", "Hidrokuinon tidak dianjurkan saat hamil/menyusui — pilih asam azelaik 20%.");
	if (has(r, "depigmentasi") && use.days > 90) add("amber", "Hidrokuinon > 3 bulan — risiko okronosis eksogen.");
	if (has(r, "anestesi") && big) add("red", "Lidokain di area luas — risiko toksisitas sistemik (kejang, aritmia).");
	if (has(r, "anestesi") && c.age === "bayi") add("amber", "Lidokain pada bayi: hitung dosis maksimal per berat; prilokain berisiko methemoglobinemia.");
	if (r.some((x) => (x.ing.id === "mentol" || x.ing.id === "kamfer") && x.g > 0) && c.age === "bayi") add("red", "Mentol/kamfer tidak untuk bayi < 2 tahun (spasme laring, kejang bila tertelan).");
	if (has(r, "ter") && thin) add("amber", "LCD/ter di wajah atau lipatan — iritatif & folikulitis.");
	if (has(r, "ter") && c.age === "hamil") add("amber", "Ter pada kehamilan: hindari trimester 1, area terbatas.");
	if (r.some((x) => x.ing.id === "urea" && x.eff >= 20) && thin) add("amber", "Urea ≥ 20% di wajah/lipatan — perih; gunakan 5–10%.");
	if (r.some((x) => x.ing.id === "benzoat") && !sal) add("blue", "Asam benzoat biasanya dipasangkan dengan asam salisilat 3% (Whitfield).");
	if (has(r, "skabisida") && c.area === "seluruh" && c.age !== "bayi" && c.age !== "hamil") add("blue", "Untuk skabies dewasa/anak > 2 bulan, permetrin 5% adalah pilihan utama; sulfur dipakai bila permetrin tidak tersedia/kontraindikasi.");
	if (r.length && need > 0 && c.total + 0.01 < need) add("amber", `Kebutuhan perkiraan ${fmtN(need, 0)} g (FTU) — racikan ${c.total} g hanya cukup ± ${fmtN((c.total / need) * use.days, 0)} hari.`);
	if (pot >= 3 && need > 0 && c.total > need * 2.5) add("amber", `Jumlah ${c.total} g jauh melebihi kebutuhan (${fmtN(need, 0)} g) — kurangi untuk mencegah pemakaian berlebih steroid.`);
	if (!w.some((x) => x.tone !== "blue") && r.length) add("blue", "✓ Tidak ada masalah kadar maupun keamanan yang terdeteksi untuk pasien & area ini.");
	return w;
}
function needG(c: Cur, use: Use) {
	const a = AREAS.find((x) => x.id === c.area) ?? AREAS[0];
	const perApp = a.ftu * 0.5 * AGE_F[c.age];
	const apps = use.lead === "skabies" ? 3 : use.freq * use.days;
	return { perApp, apps, need: perApp * apps, a };
}
function rxText(c: Cur, r: Row[], use: Use): string {
	const base = BASES.find((b) => b.id === c.base);
	const L: string[] = [];
	const pad = (s: string, n = 30) => (s.length >= n ? s + " " : s + " ".repeat(n - s.length));
	r.forEach((x, i) => L.push(`${i ? "    " : "R/  "}${pad(x.ing.name.replace(" (jadi)", ""))}${f2(x.g)} g${x.ing.jadi ? "" : `  (${f2(x.eff)}%)`}`));
	L.push(`${r.length ? "    " : "R/  "}${pad((base?.name ?? "Basis") + "  ad")}${c.total} g`);
	L.push(`    ${LATIN[c.form]}`);
	L.push(`    ${use.lat}`);
	L.push(`    (${use.how[0]})`);
	if (c.pro.trim()) L.push(`Pro: ${c.pro.trim()}`);
	return L.join("\n");
}

// ------------------------------------------------------------------ halaman
export function renderRacik(hub: HubView, el: HTMLElement, embed = false) {
	const s = st(hub); const c = s.cur;
	const re = () => { save(hub); hub.renderPage(); };
	el.addClass("mp-rk");
	const rxBack = (((hub.plugin.data as unknown as { med?: { x?: { rxpro?: { rkBack?: boolean } } } }).med?.x?.rxpro?.rkBack) ?? false);
	if (rxBack && !embed) { const bn = el.createDiv("mp-rx4-pgban mp-rk-back"); bn.createSpan({ text: "🧾 Anda datang dari Resep — susun racikan lalu ketuk “Masukkan ke resep”." }); const b = bn.createEl("button", { text: "← Kembali ke resep" }); b.onclick = () => hub.navigate("medresep"); }
	if (!embed) pageHead(el, { icon: "flask-conical", title: "Racik salep & krim", sub: "Pilih contoh atau susun sendiri — gram bahan, basis ad, cek kadar & keamanan, kebutuhan gram (FTU), aturan pakai, etiket, dan resep dibuat otomatis.", color: "#db2777", badge: "Baru" });

	// ---- contoh racikan
	const sec = (title: string, sub = "") => { const h = el.createDiv("mp-rk-sec"); h.createSpan({ cls: "mp-rk-sec-t", text: title }); if (sub) h.createSpan({ cls: "mp-rk-sec-s", text: sub }); return h; };
	const s0 = sec("⚡ Mulai cepat", "ketuk contoh racikan — semua angka bisa diubah");
	if (c.items.length) { const nb = s0.createEl("button", { cls: "mp-rk-new", text: "＋ Racikan baru" }); nb.onclick = () => { s.cur = { ...def(), pro: c.pro }; re(); }; }
	const tq = el.createDiv("mp-rk-tq");
	const qi = tq.createEl("input", { cls: "mp-rk-q", attr: { type: "search", placeholder: "Cari diagnosis / bahan… (skabies, tinea, kalus, popok)" } });
	qi.value = s.q;
	const tg = el.createDiv("mp-rk-tpls");
	const drawT = () => {
		tg.empty();
		const q = s.q.trim().toLowerCase();
		const list = TPLS.filter((t) => !q || `${t.name} ${t.dz} ${t.items.map(([id]) => ING.get(id)?.name ?? "").join(" ")}`.toLowerCase().includes(q));
		for (const t of list) {
			const b = tg.createEl("button", { cls: "mp-rk-tpl" + (c.tpl === t.id ? " is-on" : "") });
			b.createDiv({ cls: "mp-rk-tpl-ic", text: t.icon });
			const tx = b.createDiv("mp-rk-tpl-t");
			tx.createDiv({ cls: "mp-rk-tpl-n", text: t.name });
			tx.createDiv({ cls: "mp-rk-tpl-d", text: t.dz });
			const ch = tx.createDiv("mp-rk-tpl-ch");
			ch.createSpan({ text: `${FORMS.find((f) => f.id === t.form)?.icon} ${t.total} g` });
			if (t.age) ch.createSpan({ text: AGES.find((a) => a.id === t.age)!.name });
			b.onclick = () => { s.cur = fromTpl(t, c.pro); re(); };
		}
		if (!list.length) tg.createDiv({ cls: "mp-rk-empty", text: "Tidak ada contoh yang cocok — susun sendiri di bawah." });
	};
	qi.oninput = () => { s.q = qi.value; drawT(); };
	drawT();

	// ---- pasien & area
	sec("👤 Pasien & area", "menentukan peringatan, kebutuhan gram & aturan pakai");
	const pa = el.createDiv("mp-rk-card");
	const ag = pa.createDiv("mp-rk-chips");
	for (const a of AGES) { const b = ag.createEl("button", { cls: "mp-rk-chip" + (c.age === a.id ? " is-on" : ""), text: a.name }); b.onclick = () => { c.age = a.id; re(); }; }
	const ar = pa.createDiv("mp-rk-areas");
	for (const a of AREAS) { const b = ar.createEl("button", { cls: "mp-rk-area" + (c.area === a.id ? " is-on" : "") }); b.createSpan({ cls: "mp-rk-area-n", text: a.name }); b.createSpan({ cls: "mp-rk-area-f", text: `${a.ftu} FTU` }); b.onclick = () => { c.area = a.id; re(); }; }
	const pr = pa.createDiv("mp-rk-row2");
	text(pr, "Nama pasien / umur (opsional)", c.pro, (v) => { c.pro = v; save(hub); upd(); }, { ph: "mis. An. Rafi, 4 bln" });

	// ---- bentuk & basis
	sec("🫙 Bentuk sediaan & basis");
	const fm = el.createDiv("mp-rk-forms");
	for (const f of FORMS) {
		const b = fm.createEl("button", { cls: "mp-rk-form" + (c.form === f.id ? " is-on" : "") });
		b.createDiv({ cls: "mp-rk-form-ic", text: f.icon }); b.createDiv({ cls: "mp-rk-form-n", text: f.name }); b.createDiv({ cls: "mp-rk-form-s", text: f.note });
		b.onclick = () => { if (c.form === f.id) return; c.form = f.id; c.base = f.base; re(); };
	}
	const bb = el.createDiv("mp-rk-card mp-rk-baserow");
	const bases = BASES.filter((b) => b.forms.includes(c.form));
	if (!bases.some((b) => b.id === c.base)) c.base = bases[0]?.id ?? c.base;
	select(bb, "Basis (ad)", bases.map((b) => [b.id, b.name] as [string, string]), c.base, (v) => { c.base = v; re(); });
	const bn = bb.createDiv({ cls: "mp-rk-hint", text: BASES.find((b) => b.id === c.base)?.note ?? "" });
	const bd = BASES.find((b) => b.id === c.base)?.drug;
	if (bd && DRUGS.some((d) => d.id === bd)) { const l = bn.createEl("button", { cls: "mp-rk-link", text: " Lihat obat →" }); l.onclick = () => openDrug(hub, bd); }
	const tw = bb.createDiv("mp-rk-tot");
	tw.createDiv({ cls: "mp-k-label", text: "Berat total" });
	const sz = tw.createDiv("mp-rk-chips");
	for (const g of SIZES) { const b = sz.createEl("button", { cls: "mp-rk-chip" + (c.total === g ? " is-on" : ""), text: `${g} g` }); b.onclick = () => { c.total = g; re(); }; }
	const ti = num(tw, "", SIZES.includes(c.total) ? "" : c.total, (v) => { if (v > 0 && v <= 500) { c.total = v; save(hub); upd(); } }, { unit: "g", ph: "lain", w: "110px" });
	ti.onchange = () => re();

	// ---- bahan
	sec("🧪 Bahan aktif", "geser untuk mengubah kadar — gram & basis dihitung otomatis");
	const lst = el.createDiv("mp-rk-items");
	const refs = new Map<string, { g: HTMLElement; eff: HTMLElement; st: HTMLElement; row: HTMLElement; rng: HTMLInputElement; inp: HTMLInputElement }>();
	for (const it of c.items) {
		const ing = ING.get(it.id); if (!ing) continue;
		const row = lst.createDiv("mp-rk-item");
		row.style.setProperty("--ic", ing.color);
		const hd = row.createDiv("mp-rk-item-h");
		hd.createSpan({ cls: "mp-rk-dot" });
		const nm = hd.createDiv("mp-rk-item-n");
		nm.createSpan({ text: ing.name });
		if (ing.pot) nm.createSpan({ cls: "mp-rk-pot", text: ["", "lemah", "sedang", "kuat", "sangat kuat"][ing.pot] });
		const stt = hd.createSpan({ cls: "mp-rk-st" });
		const x = hd.createEl("button", { cls: "mp-rk-x", text: "✕", attr: { "aria-label": "Hapus bahan" } });
		x.onclick = () => { c.items = c.items.filter((y) => y !== it); c.tpl = undefined; re(); };
		const ctl = row.createDiv("mp-rk-ctl");
		const mx = ing.jadi ? c.total : Math.max(ing.max * 1.25, ing.range[1] * 1.5);
		const step = ing.jadi ? (c.total >= 30 ? 1 : 0.5) : mx <= 2 ? 0.05 : mx <= 8 ? 0.25 : 0.5;
		const rng = ctl.createEl("input", { cls: "mp-rk-range", attr: { type: "range", min: "0", max: String(mx), step: String(step) } });
		rng.value = String(it.v);
		// zona rentang lazim pada slider
		if (!ing.jadi) { rng.style.setProperty("--lo", `${(ing.range[0] / mx) * 100}%`); rng.style.setProperty("--hi", `${(ing.range[1] / mx) * 100}%`); rng.style.setProperty("--mx", `${Math.min(100, (ing.max / mx) * 100)}%`); }
		const ib = ctl.createDiv("mp-rk-inb");
		const inp = ib.createEl("input", { cls: "mp-rk-in", attr: { inputmode: "decimal" } });
		inp.value = String(it.v).replace(".", ",");
		ib.createSpan({ cls: "mp-rk-u", text: ing.jadi ? "g" : "%" });
		const out = row.createDiv("mp-rk-out");
		const g = out.createSpan({ cls: "mp-rk-g" });
		const eff = out.createSpan({ cls: "mp-rk-eff" });
		const tip = row.createDiv({ cls: "mp-rk-note", text: ing.note });
		if (ing.drug && DRUGS.some((d) => d.id === ing.drug)) { const l = tip.createEl("button", { cls: "mp-rk-link", text: " Info obat →" }); l.onclick = () => openDrug(hub, ing.drug!); }
		rng.oninput = () => { it.v = parseFloat(rng.value); inp.value = String(it.v).replace(".", ","); c.tpl = undefined; upd(); };
		rng.onchange = () => save(hub);
		inp.oninput = () => { const v = parseFloat(inp.value.replace(",", ".")); if (isFinite(v) && v >= 0) { it.v = v; rng.value = String(v); c.tpl = undefined; save(hub); upd(); } };
		refs.set(it.id, { g, eff, st: stt, row, rng, inp });
	}
	// tambah bahan
	const addW = el.createDiv("mp-rk-add");
	addW.createDiv({ cls: "mp-rk-add-t", text: c.items.length ? "+ Tambah bahan" : "+ Pilih bahan aktif" });
	const groups: [string, (i: Ing) => boolean][] = [["Bahan racik", (i) => !i.jadi], ["Sediaan jadi (diencerkan)", (i) => !!i.jadi]];
	for (const [gn, fn] of groups) {
		const opts = INGS.filter((i) => fn(i) && !c.items.some((y) => y.id === i.id));
		if (!opts.length) continue;
		addW.createDiv({ cls: "mp-rk-add-g", text: gn });
		const ch = addW.createDiv("mp-rk-chips");
		for (const i of opts) {
			const b = ch.createEl("button", { cls: "mp-rk-chip mp-rk-addc" + (i.forms.includes(c.form) ? "" : " is-dim") });
			b.style.setProperty("--ic", i.color);
			b.createSpan({ cls: "mp-rk-dot" }); b.createSpan({ text: i.name.replace(" (jadi)", "") });
			b.onclick = () => { c.items.push({ id: i.id, v: i.jadi ? Math.min(Math.round(c.total / 3), 15) || 1 : i.def }); c.tpl = undefined; re(); };
		}
	}

	// ---- hasil langsung
	const live = el.createDiv("mp-rk-live");
	const bar = live.createDiv("mp-rk-bar");
	const leg = live.createDiv("mp-rk-leg");
	sec("🛡️ Cek otomatis", "kadar, usia, area, interaksi bahan");
	const wl = el.createDiv("mp-rk-warns");
	sec("📏 Berapa gram yang dibutuhkan?", "satuan ujung jari (1 FTU ≈ 0,5 g dewasa)");
	const ftu = el.createDiv("mp-rk-card mp-rk-ftu");
	const fctl = ftu.createDiv("mp-rk-row2");
	const fout = ftu.createDiv("mp-rk-ftu-out");
	sec("📋 Aturan pakai otomatis");
	const use = el.createDiv("mp-rk-card mp-rk-use");
	sec("🏷️ Etiket & resep");
	const lab = el.createDiv("mp-rk-etiket");
	const rxw = el.createDiv("mp-rk-card mp-rk-rx");
	const rxv = rxw.createDiv("mp-rk-rxv");
	let rxTxt = "";
	const ra = rxw.createDiv("mp-rk-acts");

	let U: Use = autoUse(c, rows(c));
	function upd() {
		const r = rows(c);
		U = autoUse(c, r);
		const N = needG(c, U);
		// per bahan
		for (const x of r) {
			const f = refs.get(x.it.id); if (!f) continue;
			f.g.setText(`${f2(x.g)} g`);
			f.eff.setText(x.ing.jadi ? `≈ ${f2(x.eff)} ${x.unit} zat aktif` : `dari ${c.total} g`);
			f.st.setText({ rendah: "di bawah lazim", ok: "✓ lazim", tinggi: "tinggi", lebih: "melebihi batas" }[x.status]);
			f.row.dataset.st = x.status;
		}
		// bar komposisi
		bar.empty(); leg.empty();
		const actG = r.reduce((a, x) => a + x.g, 0);
		// 4.6: pot salep berlapis sesuai komposisi + timbangan
		live.querySelector(".mp-dv-jarw")?.remove();
		try { if (r.length) { salepJar(live, r.map((x) => ({ color: x.ing.color, g: x.g, name: x.ing.name })), c.total, c.form); const jw = live.querySelector(".mp-dv-jarw"); if (jw) live.prepend(jw); } } catch (e) { console.error(e); }
		for (const x of r) { const sg = bar.createDiv("mp-rk-seg"); sg.style.width = `${Math.max(0, Math.min(100, (x.g / c.total) * 100))}%`; sg.style.setProperty("--ic", x.ing.color); sg.title = x.ing.name; }
		const bs = bar.createDiv("mp-rk-seg is-base"); bs.style.flex = "1";
		const baseG = c.total - actG;
		const li = (col: string, t: string) => { const s2 = leg.createSpan("mp-rk-li"); s2.style.setProperty("--ic", col); s2.createSpan({ cls: "mp-rk-dot" }); s2.createSpan({ text: t }); };
		for (const x of r) li(x.ing.color, `${x.ing.name.split(" (")[0]} ${f2(x.g)} g`);
		li("var(--background-modifier-border)", `${BASES.find((b) => b.id === c.base)?.name.split(" (")[0] ?? "Basis"} ad ${baseG >= 0 ? f2(baseG) : "–"} g`);
		live.toggleClass("is-bad", baseG < 0);
		live.toggleClass("is-empty", !r.length);
		// peringatan
		wl.empty();
		const W = checks(c, r, U, N.need);
		const order = { red: 0, amber: 1, blue: 2 } as const;
		for (const w of W.sort((a, b) => order[a.tone] - order[b.tone])) { const d = wl.createDiv("mp-rk-w is-" + w.tone); d.createSpan({ cls: "mp-rk-wi", text: w.tone === "red" ? "⛔" : w.tone === "amber" ? "⚠️" : "ℹ️" }); d.createSpan({ text: w.text }); }
		// FTU
		fout.empty();
		const big = fout.createDiv("mp-rk-need");
		big.createDiv({ cls: "mp-rk-need-v", text: `${fmtN(N.need, 0)} g` });
		big.createDiv({ cls: "mp-rk-need-l", text: U.lead === "skabies" ? `${fmtN(N.perApp, 1)} g × 3 malam` : `${fmtN(N.perApp, 1)} g/oles × ${U.freq}x × ${U.days} hari` });
		const sug = SIZES.find((g) => g >= N.need) ?? Math.ceil(N.need / 10) * 10;
		const fx = fout.createDiv("mp-rk-need-x");
		fx.createDiv({ text: `${N.a.name}: ${N.a.ftu} FTU${c.age !== "dewasa" && c.age !== "hamil" ? ` × ${AGE_F[c.age]} (${AGES.find((a) => a.id === c.age)!.name})` : ""} per olesan.` });
		fx.createDiv({ text: c.total >= N.need ? `Racikan ${c.total} g cukup ± ${fmtN((c.total / Math.max(N.need, 0.01)) * U.days, 0)} hari.` : `Racikan ${c.total} g kurang — saran ${sug} g.` });
		if (sug !== c.total) btn(fx, `Pakai ${sug} g`, "check", () => { c.total = sug; re(); }, "soft");
		// aturan pakai
		use.empty();
		const ul = use.createDiv("mp-rk-use-h");
		ul.createSpan({ cls: "mp-rk-sig", text: U.lat });
		ul.createSpan({ cls: "mp-rk-dur", text: U.lead === "skabies" ? "3 malam" : `${U.freq}x/hari · ${U.days} hari` });
		const ol = use.createEl("ol", { cls: "mp-rk-how" });
		for (const h of U.how) ol.createEl("li", { text: h });
		// etiket
		lab.empty();
		// 4.6: etiket biru (obat luar) bergambar & interaktif
		{
			const sk = U.lead === "skabies";
			const firstCol = r.find((x) => x.g > 0)?.ing.color ?? "#fde68a";
			etiketCard(lab, { kind: "luar", title: `${FORMS.find((f) => f.id === c.form)!.name} ${c.total} g${(c.tpl && TPLS.find((t) => t.id === c.tpl)?.name) ? " · " + TPLS.find((t) => t.id === c.tpl)!.name : ""}`, art: jarArt(firstCol), dose: sk ? "oles seluruh tubuh (malam)" : "oles tipis", freq: sk ? 1 : Math.max(1, U.freq || 2), when: sk ? "malam sebelum tidur, 3 malam" : "pada kulit yang sakit", days: sk ? undefined : U.days || undefined, patient: c.pro, notes: [U.how[0], c.form === "losio" ? "KOCOK DAHULU sebelum dipakai." : "", "Hanya untuk pemakaian luar — JANGAN DITELAN."].filter(Boolean) as string[], schedule: sk ? ["Malam 1", "Malam 2", "Malam 3"] : undefined });
		}
		const e = lab.createDiv("mp-rk-lab mp-rk-lab-mini");
		e.createDiv({ cls: "mp-rk-lab-f", text: `${FORMS.find((f) => f.id === c.form)!.name} ${c.total} g · ${U.lead === "skabies" ? "malam, 3 malam" : `${U.freq}x sehari`}${c.form === "losio" ? " · KOCOK DAHULU" : ""} · Jangan ditelan` });
		const bud = new Date(Date.now() + (c.form === "krim" || c.form === "losio" || r.some((x) => x.ing.jadi) ? 30 : 90) * 864e5);
		e.createDiv({ cls: "mp-rk-lab-d", text: `Diracik ${new Date().toLocaleDateString("id-ID")} · Gunakan sebelum ${bud.toLocaleDateString("id-ID")}` });
		rxTxt = rxText(c, r, U);
		rxv.empty();
		const base = BASES.find((b) => b.id === c.base);
		const line = (a: string, nm: string, g: string, sub = "") => { const l = rxv.createDiv("mp-rk-rxl"); l.createSpan({ cls: "mp-rk-rxa", text: a }); const n = l.createSpan({ cls: "mp-rk-rxn", text: nm }); if (sub) n.createSpan({ cls: "mp-rk-rxs", text: " " + sub }); l.createSpan({ cls: "mp-rk-rxg", text: g }); };
		r.forEach((x, i) => line(i ? "" : "R/", x.ing.name.replace(" (jadi)", ""), `${f2(x.g)} g`, x.ing.jadi ? "" : `(${f2(x.eff)}%)`));
		line(r.length ? "" : "R/", `${base?.name ?? "Basis"}`, `ad ${c.total} g`);
		const m = rxv.createDiv("mp-rk-rxm"); m.createDiv({ text: LATIN[c.form] }); m.createDiv({ cls: "mp-rk-rxsig", text: U.lat });
		if (c.pro.trim()) rxv.createDiv({ cls: "mp-rk-rxp", text: `Pro: ${c.pro.trim()}` });
	}
	// FTU kontrol (frekuensi & durasi manual)
	const freqSel = select(fctl, "Frekuensi", [["0", "Otomatis"], ["1", "1x sehari"], ["2", "2x sehari"], ["3", "3x sehari"], ["4", "4x sehari"]], String(c.freq), (v) => { c.freq = +v; save(hub); upd(); });
	freqSel.parentElement?.parentElement?.addClass("mp-rk-f");
	num(fctl, "Lama (hari, 0 = otomatis)", c.days || "", (v) => { c.days = isFinite(v) && v > 0 ? Math.min(v, 180) : 0; save(hub); upd(); }, { unit: "hari", ph: "otomatis", w: "150px" });

	btn(ra, "Salin resep", "copy", () => copyText(rxTxt, "Resep racikan disalin"), "soft");
	btn(ra, "Salin aturan pakai", "list-checks", () => copyText(`${U.lat}\n${U.how.map((h, i) => `${i + 1}. ${h}`).join("\n")}`, "Aturan pakai disalin"));
	btn(ra, "Masukkan ke resep", "file-plus-2", () => {
		const rr = rows(c); const uu = autoUse(c, rr); const base = BASES.find((b) => b.id === c.base);
		const lines = [...rr.map((x) => `${x.ing.name.replace(" (jadi)", "")} ${f2(x.g)} g`), `${base?.name ?? "Basis"} ad ${c.total} g`, LATIN[c.form]];
		const sk = c.form === "krim" ? "krim" : c.form === "losio" ? "losio" : c.form === "bedak" ? "bedak" : c.form === "pasta" ? "pasta" : "salep";
		void import("./rx-pro").then((m) => m.addRacikToRx(hub, { name: `Racikan ${FORMS.find((f) => f.id === c.form)?.name.toLowerCase() ?? "salep"}`, r: lines.join("\n"), s: uu.lat, freq: uu.freq, days: uu.days, sk }));
	}, "primary");
	btn(ra, "Kirim ke CPPT", "clipboard-plus", () => cpptPrefill(hub, { p: `${rxTxt}\n\nEdukasi:\n${U.how.map((h) => `- ${h}`).join("\n")}` }));
	btn(ra, "Simpan racikan", "star", () => {
		const nm = (c.tpl && TPLS.find((t) => t.id === c.tpl)?.name) || rows(c).map((x) => `${x.ing.name.split(" (")[0]} ${f2(x.eff)}${x.unit === "%" ? "%" : ""}`).join(" + ") || "Racikan";
		s.saved.unshift({ ...JSON.parse(JSON.stringify(c)) as Cur, sid: uid(), t: Date.now(), name: `${nm} (${FORMS.find((f) => f.id === c.form)!.name.toLowerCase()} ${c.total} g)` });
		s.saved = s.saved.slice(0, 40); new Notice("⭐ Racikan disimpan"); re();
	});

	// ---- tersimpan
	if (s.saved.length) {
		sec("⭐ Racikan tersimpan", `${s.saved.length}`);
		const sv = el.createDiv("mp-rk-saved");
		for (const r of s.saved) {
			const b = sv.createDiv("mp-rk-sv");
			const t = b.createDiv("mp-rk-sv-t");
			t.createDiv({ cls: "mp-rk-sv-n", text: r.name });
			t.createDiv({ cls: "mp-rk-sv-d", text: `${new Date(r.t).toLocaleDateString("id-ID")}${r.pro ? " · " + r.pro : ""}` });
			t.onclick = () => { const { sid: _s, t: _t, name: _n, ...cur } = r; s.cur = JSON.parse(JSON.stringify(cur)) as Cur; re(); };
			const x = b.createEl("button", { cls: "mp-rk-x", text: "✕", attr: { "aria-label": "Hapus" } });
			x.onclick = () => { s.saved = s.saved.filter((y) => y !== r); re(); };
		}
	}
	const dis = el.createDiv("mp-rk-disc");
	dis.setText("Rentang kadar & aturan pakai dirangkum dari Farmakope Indonesia VI, Fornas, PPK PERDOSKI 2021 dan BNF (FTU). Alat bantu — tetap sesuaikan dengan kondisi pasien dan konfirmasi dengan apoteker.");
	upd();
}
