/**
 * MedPro 2.3 — Alat obat tambahan:
 *  • mmerek    Nama dagang → generik (± 660 merek; juga menambah alias pencarian obat)
 *  • mharga    Perkiraan harga resep (generik; tabel harga bisa disunting sendiri)
 *  • mgerus    Obat yang tidak boleh digerus/dibuka + alternatif untuk NGT & puyer
 *  • mpuasa    Jadwal obat saat puasa Ramadan (sahur/berbuka/malam) + pesan WA
 *  • mjadwalwa Jadwal minum obat & tanda bahaya → WhatsApp pasien
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { DRUGS, type Drug } from "./med-data";
import { allDrugs, drugPicker, openDrug } from "./medis";
import { timingOf } from "./drug-edu";
import { MEREK } from "./obat-merek";
import { cppt } from "./med-cppt";
import { docName } from "./f-common";
import { alertBox, btn, card, copy, empty, note, num, pageHead, seg, select, store, table, tabs, text } from "./kit";

// ------------------------------------------------------------------ alias merek → pencarian obat global
for (const d of DRUGS) { const m = MEREK[d.id]; if (m) d.alias = [...new Set([...(d.alias ?? []), ...m.map((x) => x.replace(/\s*\(kombinasi\)$/, ""))])]; }
const BRAND_INDEX: { b: string; id: string; combo: boolean }[] = Object.entries(MEREK).flatMap(([id, l]) => l.map((b) => ({ b: b.replace(/\s*\(kombinasi\)$/, ""), id, combo: /\(kombinasi\)/.test(b) })));
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const dById = (hub: HubView, id: string) => allDrugs(hub.plugin).find((d) => d.id === id);

// ================================================================== 1. MEREK → GENERIK
const um = { q: "" };
export function renderMerek(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	pageHead(el, { icon: "tags", title: "Nama dagang → generik", sub: `Ketik merek obat Indonesia → zat aktif, sediaan & dosis. ${BRAND_INDEX.length} nama dagang untuk ${Object.keys(MEREK).length} obat generik`, color: "#9333ea" });
	const c = card(el, { title: "Cari merek", icon: "search" });
	const inp = text(c, "", um.q, (v) => { um.q = v; draw(); }, { ph: "mis. Norvask, Sanmol, Cataflam, Glucophage…" });
	window.setTimeout(() => inp.focus(), 50);
	const out = el.createDiv();
	const draw = () => {
		out.empty(); const q = norm(um.q);
		if (q.length < 2) { const k = card(out, { title: "Contoh", icon: "lightbulb" }); for (const b of ["Norvask", "Ponstan", "Cataflam", "Glucophage", "Concor", "Lasix", "Ryzen", "Amoxsan", "Lipitor", "Plavix"]) btn(k, b, null, () => { um.q = b; hub.renderPage(); }, "ghost"); return; }
		const hits = BRAND_INDEX.filter((x) => norm(x.b).includes(q)).sort((a, b) => Number(!norm(a.b).startsWith(q)) - Number(!norm(b.b).startsWith(q)) || a.b.length - b.b.length).slice(0, 30);
		const gen = allDrugs(hub.plugin).filter((d) => norm(d.name).includes(q)).slice(0, 5);
		if (!hits.length && !gen.length) { empty(out, "search-x", "Tidak ditemukan", "Coba ejaan lain, atau cari langsung nama zat aktif di halaman Obat. Daftar merek tidak lengkap."); return; }
		const seen = new Set<string>();
		for (const h of hits) {
			const d = dById(hub, h.id); if (!d) continue; const key = h.b + h.id; if (seen.has(key)) continue; seen.add(key);
			const k = card(out, { title: `${h.b} → ${d.name}`, icon: "pill", sub: `${d.cls}${h.combo ? " · produk kombinasi — komponen utama" : ""}` });
			k.createDiv({ cls: "mp-k-muted", text: `Sediaan: ${d.preps.map((p) => p.label).slice(0, 5).join(" · ")}` });
			const r0 = d.regs[0]; if (r0) k.createDiv({ text: `Dosis lazim: ${r0.text ?? r0.label ?? ""}`.slice(0, 220) });
			const others = (MEREK[d.id] ?? []).filter((x) => x !== h.b).slice(0, 10); if (others.length) k.createDiv({ cls: "mp-k-muted", text: `Merek lain: ${others.join(", ")}` });
			btn(k, "Buka halaman obat", "arrow-right", () => openDrug(hub, d.id), "soft");
		}
		for (const d of gen) if (!hits.some((h) => h.id === d.id)) { const k = card(out, { title: d.name, icon: "pill", sub: "Nama generik" }); k.createDiv({ cls: "mp-k-muted", text: `Merek: ${(MEREK[d.id] ?? ["—"]).join(", ")}` }); btn(k, "Buka halaman obat", "arrow-right", () => openDrug(hub, d.id), "soft"); }
	};
	draw();
	note(el, "Nama dagang dapat berubah atau ditarik dari peredaran; produk kombinasi berisi lebih dari satu zat aktif. Selalu cocokkan dengan kemasan, brosur, dan cekbpom.pom.go.id.", "slate");
}

// ================================================================== 2. PERKIRAAN HARGA RESEP
export type PriceRow = [id: string, unit: string, lo: number, hi: number];
/** Perkiraan kasar harga obat GENERIK eceran apotek (Rp/unit). Dapat disunting di tab “Tabel harga”. */
export const PRICE0: PriceRow[] = [
	["paracetamol", "tab 500 mg", 200, 500], ["ibuprofen", "tab 400 mg", 300, 700], ["mefenamat", "tab 500 mg", 300, 800], ["amoksisilin", "kap 500 mg", 500, 1200], ["amoksiklav", "tab 625 mg", 3000, 8000],
	["sefadroksil", "kap 500 mg", 1500, 3500], ["sefiksim", "kap 100 mg", 2000, 5000], ["azitromisin", "tab 500 mg", 3000, 8000], ["siprofloksasin", "tab 500 mg", 700, 2000], ["kotrimoksazol", "tab 480 mg", 300, 800],
	["metronidazol", "tab 500 mg", 300, 800], ["deksametason", "tab 0,5 mg", 100, 300], ["metilprednisolon", "tab 4 mg", 400, 1200], ["setirizin", "tab 10 mg", 300, 1000], ["loratadin", "tab 10 mg", 500, 1500],
	["ctm", "tab 4 mg", 50, 200], ["ambroksol", "tab 30 mg", 300, 800], ["salbutamol", "tab 2 mg", 100, 400], ["omeprazol", "kap 20 mg", 500, 1500], ["lansoprazol", "kap 30 mg", 1000, 3000],
	["famotidin", "tab 20 mg", 500, 1500], ["antasida", "tab kunyah", 200, 600], ["domperidon", "tab 10 mg", 400, 1200], ["ondansetron", "tab 4 mg", 1000, 3000], ["loperamid", "tab 2 mg", 300, 1000],
	["oralit", "sachet", 1000, 2500], ["zinc", "tab 20 mg", 800, 2500], ["amlodipin", "tab 5 mg", 300, 1000], ["amlodipin", "tab 10 mg", 500, 1500], ["kaptopril", "tab 25 mg", 150, 500],
	["bisoprolol", "tab 5 mg", 600, 2000], ["kandesartan", "tab 8 mg", 1500, 4000], ["losartan", "tab 50 mg", 1000, 3000], ["furosemid", "tab 40 mg", 200, 600], ["spironolakton", "tab 25 mg", 700, 2000],
	["metformin", "tab 500 mg", 200, 600], ["glimepirid", "tab 2 mg", 500, 2000], ["glibenklamid", "tab 5 mg", 150, 500], ["simvastatin", "tab 20 mg", 300, 1000], ["atorvastatin", "tab 20 mg", 1000, 3500],
	["aspirin", "tab 80 mg", 300, 1000], ["klopidogrel", "tab 75 mg", 1500, 5000], ["allopurinol", "tab 100 mg", 200, 600], ["asamfolat", "tab 1 mg", 100, 300], ["sulfasferosus", "tab", 150, 500],
	["asiklovir", "tab 400 mg", 600, 1500], ["flukonazol", "kap 150 mg", 2000, 6000], ["albendazol", "tab 400 mg", 1000, 3000], ["vitc", "tab 50 mg", 100, 300], ["bkompleks", "tab", 100, 300],
];
interface HState { lines: { k: number; qty: number }[]; prices: PriceRow[] | null; tab: string; racik: number; nRacik: number }
export const hs = (hub: HubView) => store<HState>(hub, "hargaresep", () => ({ lines: [], prices: null, tab: "hitung", racik: 0, nRacik: 0 }));
const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
export function renderHarga(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = hs(hub); const P = s.prices ?? PRICE0;
	pageHead(el, { icon: "receipt", title: "Perkiraan harga resep", sub: "Estimasi biaya obat generik agar bisa memilih yang terjangkau bagi pasien — tabel harga bisa disesuaikan dengan apotek/e-katalog Anda", color: "#16a34a" });
	tabs(el, [{ id: "hitung", label: "Hitung resep", icon: "calculator" }, { id: "tabel", label: "Tabel harga", icon: "table" }], s.tab, (v) => { s.tab = v; hub.renderPage(); });
	if (s.tab === "tabel") {
		const k = card(el, { title: "Tabel harga generik (Rp/unit)", icon: "table", sub: s.prices ? "Sudah disesuaikan" : "Perkiraan bawaan — sunting sesuai apotek/e-katalog setempat" });
		const tb = k.createEl("table", { cls: "mp-k-table mp-harga-tb" }); const hr = tb.createEl("tr"); for (const h of ["Obat", "Unit", "Min", "Maks"]) hr.createEl("th", { text: h });
		P.forEach((row, i) => { const tr = tb.createEl("tr"); tr.createEl("td", { text: dById(hub, row[0])?.name ?? row[0] }); tr.createEl("td", { text: row[1] }); for (const j of [2, 3] as const) { const td = tr.createEl("td"); const inp = td.createEl("input", { type: "number", cls: "mp-k-in", attr: { min: "0", step: "50" } }); inp.value = String(row[j]); inp.onchange = () => { const cp = (s.prices ??= PRICE0.map((x) => [...x] as PriceRow)); cp[i][j] = Math.max(0, +inp.value || 0); hub.plugin.requestSave(); }; } });
		btn(k, "Kembalikan ke perkiraan bawaan", "rotate-ccw", () => { s.prices = null; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
		return;
	}
	const k = card(el, { title: "Obat dalam resep", icon: "list-plus" });
	const opts: [string, string][] = P.map((r, i) => [String(i), `${dById(hub, r[0])?.name ?? r[0]} — ${r[1]}`]).sort((a, b) => a[1].localeCompare(b[1])) as [string, string][];
	const add = k.createDiv("mp-k-row");
	let pick = opts[0][0];
	select(add, "Pilih obat", opts, pick, (v) => (pick = v), { w: "320px" });
	btn(add, "Tambah", "plus", () => { s.lines.push({ k: +pick, qty: 10 }); hub.plugin.requestSave(); hub.renderPage(); }, "primary");
	let lo = 0, hi = 0;
	if (s.lines.length) {
		s.lines.forEach((l, i) => {
			const r = P[l.k]; if (!r) return; const a = r[2] * l.qty, b = r[3] * l.qty; lo += a; hi += b;
			const row = k.createDiv("mp-k-row mp-harga-line");
			row.createDiv({ cls: "mp-harga-n", text: `${dById(hub, r[0])?.name ?? r[0]} ${r[1]}` });
			num(row, "Jumlah", l.qty, (v) => { l.qty = Math.max(0, v); hub.plugin.requestSave(); }, { w: "110px", min: 0, step: 1 });
			row.createDiv({ cls: "mp-harga-v", text: `${rp(a)} – ${rp(b)}` });
			btn(row, "", "x", () => { s.lines.splice(i, 1); hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
		});
		const rr = k.createDiv("mp-k-row"); num(rr, "Jumlah racikan/puyer", s.nRacik, (v) => { s.nRacik = Math.max(0, v); hub.plugin.requestSave(); }, { w: "170px", min: 0 }); num(rr, "Biaya racik per bungkus (Rp)", s.racik, (v) => { s.racik = Math.max(0, v); hub.plugin.requestSave(); }, { w: "210px", min: 0, step: 100 });
		lo += s.racik * s.nRacik; hi += s.racik * s.nRacik;
		const t = card(el, { title: "Perkiraan total (obat generik)", icon: "wallet", tone: "green" });
		t.createDiv({ cls: "mp-harga-total", text: `${rp(lo)} – ${rp(hi)}` });
		t.createDiv({ cls: "mp-k-muted", text: `Bila memakai obat bermerek/paten, biasanya 3–10× lebih mahal (± ${rp(lo * 3)} – ${rp(hi * 10)}). Pasien BPJS di faskes: obat Fornas umumnya ditanggung.` });
		const b = t.createDiv("mp-k-row");
		btn(b, "Salin rincian", "copy", () => void copy(s.lines.map((l) => { const r = P[l.k]; return `${dById(hub, r[0])?.name ?? r[0]} ${r[1]} × ${l.qty}: ${rp(r[2] * l.qty)}–${rp(r[3] * l.qty)}`; }).join("\n") + `\nTotal perkiraan: ${rp(lo)}–${rp(hi)}`), "soft");
		btn(b, "Kosongkan", "trash", () => { s.lines = []; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	} else k.createDiv({ cls: "mp-k-muted", text: "Belum ada obat. Pilih obat lalu tekan Tambah." });
	note(el, "Angka bawaan adalah PERKIRAAN KASAR harga eceran generik dan dapat berbeda jauh antar daerah, apotek, dan waktu. Untuk faskes pemerintah, gunakan harga e-katalog LKPP; sunting tabel harga agar sesuai.", "amber");
}

// ================================================================== 3. TIDAK BOLEH DIGERUS
export type Crush = [obat: string, alasan: string, alternatif: string, tag: "LL" | "SE" | "KAP" | "BAHAYA" | "LAIN"];
export const CRUSH: Crush[] = [
	["Nifedipin OROS / lepas lambat (Adalat Oros)", "Sistem lepas lambat osmotik — digerus melepas seluruh dosis sekaligus → hipotensi berat", "Amlodipin tablet (boleh digerus)", "LL"],
	["Metformin XR/SR", "Lepas lambat — dosis terlepas sekaligus, efek GI meningkat", "Metformin tablet biasa (IR) dibagi 2–3 kali sehari", "LL"],
	["Gliklazid MR (Diamicron MR)", "Lepas termodifikasi — risiko hipoglikemia", "Gliklazid 80 mg tablet biasa, atau insulin", "LL"],
	["Kalium klorida lepas lambat (KSR)", "Iritasi/ulkus esofagus-lambung bila dilepas sekaligus", "KCl sirup/serbuk dilarutkan, atau KCl IV di RS", "LL"],
	["Diltiazem SR, verapamil SR", "Lepas lambat — bradikardia/hipotensi", "Tablet biasa (IR) dosis terbagi", "LL"],
	["ISMN SR / ISDN retard", "Lepas lambat — sakit kepala & hipotensi", "ISDN tablet biasa dosis terbagi", "LL"],
	["Karbamazepin CR (Tegretol CR)", "Lepas terkendali — kadar puncak tinggi (toksisitas)", "Karbamazepin tablet biasa/sirup, dosis terbagi", "LL"],
	["Valproat CR/ER (Depakote ER)", "Lepas lambat & salut enterik", "Asam valproat sirup", "LL"],
	["Morfin SR (MST Continus)", "Lepas lambat — dosis seharian terlepas sekaligus → depresi napas fatal", "Morfin tablet/larutan IR tiap 4 jam", "BAHAYA"],
	["Tramadol SR", "Lepas lambat — risiko overdosis", "Tramadol kapsul/tetes biasa", "LL"],
	["Teofilin/aminofilin retard", "Lepas lambat — indeks terapi sempit", "Aminofilin tablet biasa atau sediaan cair", "LL"],
	["Ambroksol SR (kapsul retard)", "Lepas lambat", "Ambroksol sirup/tablet biasa", "LL"],
	["Tamsulosin kapsul MR (Harnal)", "Butiran lepas termodifikasi — hipotensi ortostatik", "Tidak ada sediaan cair; pertimbangkan alfa-bloker lain / kateter", "KAP"],
	["Omeprazol/esomeprazol kapsul", "Butiran salut enterik rusak oleh asam lambung bila digerus", "Buka kapsul, campur butiran utuh dengan jus asam/air (jangan digerus); atau sachet/IV", "SE"],
	["Lansoprazol, pantoprazol, rabeprazol tablet", "Salut enterik — obat rusak oleh asam lambung", "Lansoprazol ODT dilarutkan, omeprazol butiran, atau IV", "SE"],
	["Aspirin salut enterik (Ascardia, Thrombo Aspilets)", "Salut enterik melindungi lambung", "Aspirin 80 mg tablet kunyah/biasa (boleh digerus)", "SE"],
	["Diklofenak salut enterik/SR (Voltaren)", "Salut enterik/lepas lambat — iritasi lambung", "Parasetamol, ibuprofen sirup, atau NSAID lain sediaan cair", "SE"],
	["Bisakodil tablet", "Salut enterik — kram & iritasi lambung", "Bisakodil supositoria, laktulosa sirup", "SE"],
	["Mesalazin, sulfasalazin EN", "Salut enterik/lepas di usus besar", "Mesalazin supositoria/enema (sesuai indikasi)", "SE"],
	["Eritromisin salut enterik", "Rusak oleh asam lambung", "Eritromisin sirup (etilsuksinat)", "SE"],
	["Alendronat (Fosamax)", "Iritasi/ulkus esofagus berat", "Bila tidak bisa menelan & tegak 30 menit: zoledronat IV (spesialis)", "LAIN"],
	["Doksisiklin kapsul", "Boleh dibuka, tetapi sangat iritatif bagi esofagus", "Larutkan dalam banyak air, berikan dalam posisi tegak/lewat NGT lalu bilas", "LAIN"],
	["Nifedipin kapsul lunak", "Jangan ditusuk untuk sublingual — hipotensi mendadak & iskemia", "Amlodipin; kegawatan HT pakai protokol IV", "BAHAYA"],
	["Metotreksat, tamoksifen, siklofosfamid", "Sitotoksik — debu berbahaya bagi petugas", "Sediaan cair/injeksi; bila terpaksa dilarutkan, gunakan sarung tangan & ruang tertutup", "BAHAYA"],
	["Finasterid, dutasterid", "Teratogenik — jangan ditangani/digerus oleh wanita hamil", "Tidak untuk digerus; kapsul dutasterid jangan dibuka", "BAHAYA"],
	["Isotretinoin, kapsul lunak vitamin A/D/E", "Isi cair/teratogenik", "Sediaan tetes (vitamin) — isotretinoin jangan dibuka", "KAP"],
	["Tablet sublingual/bukal (ISDN SL, nitrogliserin)", "Dirancang larut di mulut — bila ditelan efek lewat hati hilang", "Gunakan di bawah lidah sesuai cara pakai", "LAIN"],
	["Tablet effervescent / ODT", "Bukan untuk digerus — larutkan/lumerkan sesuai petunjuk", "Larutkan dalam air sesuai kemasan", "LAIN"],
	["Tablet salut gula/film dengan rasa sangat pahit (mis. kina, metronidazol)", "Boleh digerus tetapi sangat pahit — kepatuhan anak turun", "Sirup/suspensi bila tersedia (metronidazol suspensi)", "LAIN"],
	["Levodopa CR, kuetiapin XR, levetirasetam XR", "Lepas lambat", "Tablet biasa/sirup (levetirasetam), dosis terbagi", "LL"],
	["Venlafaksin XR, bupropion SR, paliperidon", "Lepas lambat/osmotik", "Ganti ke antidepresan/antipsikotik sediaan biasa (konsultasi)", "LL"],
	["Oksikodon CR, fentanil patch", "Lepas lambat/sistem transdermal — jangan dipotong/digerus", "Opioid IR atau parenteral sesuai titrasi", "BAHAYA"],
];
const TAGN: Record<Crush[3], string> = { LL: "Lepas lambat", SE: "Salut enterik", KAP: "Kapsul khusus", BAHAYA: "Berbahaya", LAIN: "Lainnya" };
const ug = { q: "", tag: "all" as "all" | Crush[3] };
export function renderGerus(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	pageHead(el, { icon: "ban", title: "Obat yang tidak boleh digerus", sub: "Tablet lepas lambat, salut enterik, kapsul khusus & obat berbahaya — dengan alternatif untuk pasien NGT, sulit menelan, dan puyer anak", color: "#dc2626" });
	const c = card(el, { title: "Saring", icon: "filter" });
	text(c, "", ug.q, (v) => { ug.q = v; draw(); }, { ph: "Cari obat… (mis. nifedipin, omeprazol, KSR)" });
	seg(c, [["all", "Semua"], ["LL", "Lepas lambat"], ["SE", "Salut enterik"], ["KAP", "Kapsul"], ["BAHAYA", "Berbahaya"], ["LAIN", "Lainnya"]], ug.tag, (v) => { ug.tag = v; draw(); });
	const out = el.createDiv();
	const draw = () => {
		out.empty(); const q = norm(ug.q);
		const L = CRUSH.filter((r) => (ug.tag === "all" || r[3] === ug.tag) && (!q || norm(r.join(" ")).includes(q)));
		if (!L.length) { empty(out, "search-x", "Tidak ada yang cocok", "Bila obat tidak ada di daftar, cek kemasan: kode SR, XR, ER, CR, MR, LA, OROS, EC, retard, atau Continus berarti jangan digerus."); return; }
		table(out, ["Obat / sediaan", "Mengapa jangan digerus", "Alternatif", "Jenis"], L.map((r) => [r[0], r[1], r[2], TAGN[r[3]]]));
	};
	draw();
	alertBox(el, "amber", "Kode pada kemasan yang berarti JANGAN digerus", ["SR · XR · ER · CR · MR · LA · OROS · retard · Continus · Uno (lepas lambat)", "EC · salut enterik · DR (pelepasan tertunda)", "SL/bukal (dipakai di mulut), effervescent, ODT (dilarutkan)", "Bila ragu: tanyakan apoteker sebelum menggerus atau membuka kapsul"]);
	note(el, "Saat memberi lewat NGT: berikan obat satu per satu, bilas 15–30 mL air sebelum, di antara, dan sesudah tiap obat; hentikan makanan enteral sesuai interaksi (mis. fenitoin, levotiroksin).", "blue");
}

// ================================================================== 4 & 5. JADWAL (puasa & WA)
type Freq = "1" | "2" | "3" | "4" | "prn";
interface MedLine { id: string; name: string; dose: string; freq: Freq; days: number; note: string }
interface JState { meds: MedLine[]; pid: string; pname: string; phone: string; start: string; mode: "bangun" | "interval"; ctrl: string; sahur: string; buka: string; extra: string }
const js = (hub: HubView) => store<JState>(hub, "jadwalobat", () => ({ meds: [], pid: "", pname: "", phone: "", start: "07:00", mode: "bangun", ctrl: "", sahur: "04:20", buka: "18:05", extra: "" }));
const hm = (s: string) => { const m = /(\d{1,2})[:.](\d{2})/.exec(s); return m ? ((+m[1]) * 60 + +m[2]) % 1440 : 420; };
const fmt = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}.${String(x % 60).padStart(2, "0")}`; };
const MEALS: Record<string, string> = { sebelum: "30 menit sebelum makan", sesudah: "sesudah makan", bersama: "bersama makan", kosong: "perut kosong (1 jam sebelum/2 jam sesudah makan)", bebas: "boleh sebelum/sesudah makan", "-": "" };
function mealOf(hub: HubView, m: MedLine): string { const d = m.id ? dById(hub, m.id) : undefined; if (!d) return ""; try { return MEALS[timingOf(d).meal] ?? ""; } catch { return ""; } }
function times(m: MedLine, start: number, mode: JState["mode"]): number[] {
	if (m.freq === "prn") return [];
	const n = +m.freq;
	if (mode === "interval") return Array.from({ length: n }, (_, i) => start + i * Math.round(1440 / n));
	const span = { 1: [0], 2: [0, 720], 3: [0, 360, 720], 4: [0, 300, 600, 900] }[n as 1 | 2 | 3 | 4];
	return span.map((x) => start + x);
}
function medEditor(hub: HubView, el: HTMLElement, s: JState) {
	const k = card(el, { title: "Obat", icon: "pill", sub: "Pilih dari database (waktu minum terisi otomatis) atau ketik manual" });
	drugPicker(k, hub.plugin, (d: Drug) => { s.meds.push({ id: d.id, name: d.name, dose: d.preps[0]?.label ?? "", freq: "2", days: 5, note: "" }); hub.plugin.requestSave(); hub.renderPage(); }, "Tambah obat dari database…");
	btn(k, "Tambah obat manual", "plus", () => { s.meds.push({ id: "", name: "", dose: "", freq: "1", days: 5, note: "" }); hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	s.meds.forEach((m, i) => {
		const box = k.createDiv("mp-jw-med");
		const r = box.createDiv("mp-k-row");
		text(r, "Nama obat", m.name, (v) => { m.name = v; hub.plugin.requestSave(); });
		text(r, "Dosis / sediaan", m.dose, (v) => { m.dose = v; hub.plugin.requestSave(); }, { w: "170px" });
		select(r, "Frekuensi", [["1", "1× sehari"], ["2", "2× sehari"], ["3", "3× sehari"], ["4", "4× sehari"], ["prn", "Bila perlu"]], m.freq, (v) => { m.freq = v; hub.plugin.requestSave(); hub.renderPage(); }, { w: "140px" });
		num(r, "Lama (hari)", m.days, (v) => { m.days = Math.max(0, v); hub.plugin.requestSave(); }, { w: "110px", min: 0 });
		const r2 = box.createDiv("mp-k-row");
		text(r2, "Catatan", m.note, (v) => { m.note = v; hub.plugin.requestSave(); }, { ph: mealOf(hub, m) || "mis. dihabiskan, bila demam > 38 °C" });
		btn(r2, "", "trash", () => { s.meds.splice(i, 1); hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	});
}
function patientBox(hub: HubView, el: HTMLElement, s: JState) {
	const k = card(el, { title: "Pasien", icon: "user" });
	const pts = cppt(hub).patients;
	if (pts.length) select(k, "Ambil dari CPPT (opsional)", [["", "—"], ...pts.map((p) => [p.id, p.name] as [string, string])], s.pid, (v) => { s.pid = v; const p = pts.find((x) => x.id === v); if (p) { s.pname = p.name; const rme = (hub.plugin.data as unknown as { med?: { rme?: { ids?: Record<string, { phone?: string }> } } }); const ph = rme.med?.rme?.ids?.[p.id]?.phone; if (ph) s.phone = ph; } hub.plugin.requestSave(); hub.renderPage(); });
	const r = k.createDiv("mp-k-row");
	text(r, "Nama pasien", s.pname, (v) => { s.pname = v; hub.plugin.requestSave(); });
	text(r, "No. WhatsApp", s.phone, (v) => { s.phone = v; hub.plugin.requestSave(); }, { ph: "08…", w: "200px" });
}
export const waNum = (s: string) => { let d = s.replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); return d; };
export const DANGER = ["Sesak napas, bengkak di wajah/bibir/kelopak mata, atau gatal-gatal di seluruh tubuh setelah minum obat", "Ruam kulit melepuh/mengelupas, sariawan luas, atau mata merah", "Muntah terus-menerus sehingga obat tidak bisa masuk", "BAB hitam, muntah darah, atau perdarahan yang tidak berhenti", "Demam tinggi tidak turun setelah 3 hari, kejang, atau penurunan kesadaran", "Kuning pada mata/kulit, atau air kencing seperti teh pekat"];
export function faskes(hub: HubView) { const m = hub.plugin.data as unknown as { med?: { lh?: { on?: boolean; name?: string; phone?: string }; cppt?: { header?: { faskes?: string } } } }; const lh = m.med?.lh; return { name: (lh?.on && lh.name) || m.med?.cppt?.header?.faskes || "", phone: (lh?.on && lh.phone) || "" }; }
function sendBox(hub: HubView, el: HTMLElement, s: JState, msg: string) {
	const k = card(el, { title: "Pesan WhatsApp", icon: "message-circle", sub: `${msg.length} karakter` });
	k.createDiv({ cls: "mp-jw-msg", text: msg });
	const r = k.createDiv("mp-k-row");
	r.createEl("a", { cls: "mp-k-btn is-primary", text: s.phone ? `Kirim ke ${s.phone}` : "Buka WhatsApp", attr: { href: `https://wa.me/${s.phone ? waNum(s.phone) : ""}?text=${encodeURIComponent(msg)}` } });
	btn(r, "Salin pesan", "copy", () => void copy(msg), "soft");
	r.createEl("a", { cls: "mp-k-btn", text: "Kirim SMS", attr: { href: `sms:${s.phone ? waNum(s.phone) : ""}?body=${encodeURIComponent(msg)}` } });
}

export function renderJadwalWa(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = js(hub);
	pageHead(el, { icon: "alarm-clock", title: "Jadwal minum obat → WhatsApp", sub: "Susun jam minum obat, aturan makan, dan tanda bahaya menjadi pesan siap kirim ke WhatsApp pasien/keluarga", color: "#16a34a" });
	patientBox(hub, el, s);
	medEditor(hub, el, s);
	const t = card(el, { title: "Pengaturan jam", icon: "clock" });
	const r = t.createDiv("mp-k-row");
	text(r, "Dosis pertama", s.start, (v) => { s.start = v; hub.plugin.requestSave(); }, { type: "time", w: "150px" });
	seg(r, [["bangun", "Selama jam bangun"], ["interval", "Interval tepat (tiap 12/8/6 jam)"]], s.mode, (v) => { s.mode = v; hub.plugin.requestSave(); hub.renderPage(); }, "Pembagian jam");
	const r2 = t.createDiv("mp-k-row");
	text(r2, "Kontrol kembali", s.ctrl, (v) => { s.ctrl = v; hub.plugin.requestSave(); }, { ph: "mis. Senin, 1 Des 2026 / bila keluhan tidak membaik" });
	text(r2, "Pesan tambahan", s.extra, (v) => { s.extra = v; hub.plugin.requestSave(); }, { ph: "mis. banyak minum air putih, istirahat" });
	if (!s.meds.length) { note(el, "Tambahkan minimal satu obat.", "slate"); return; }
	const st = hm(s.start); const fk = faskes(hub);
	const rows: string[][] = [];
	const lines = s.meds.filter((m) => m.name.trim()).map((m) => {
		const tm = times(m, st, s.mode); const meal = m.note || mealOf(hub, m);
		rows.push([`${m.name} ${m.dose}`.trim(), m.freq === "prn" ? "Bila perlu" : tm.map(fmt).join(" · "), meal, m.days ? `${m.days} hari` : "—"]);
		return `💊 *${m.name}*${m.dose ? ` ${m.dose}` : ""}\n   ${m.freq === "prn" ? "Diminum bila perlu" : `${m.freq}× sehari: jam ${tm.map(fmt).join(", ")}`}${meal ? `\n   ${meal}` : ""}${m.days ? `\n   Selama ${m.days} hari` : ""}`;
	});
	const k = card(el, { title: "Jadwal", icon: "calendar-clock" });
	table(k, ["Obat", "Jam", "Aturan", "Lama"], rows);
	const msg = [`Halo ${s.pname || "Bapak/Ibu"} 👋`, `Berikut jadwal minum obat dari ${docName(hub)}${fk.name ? ` (${fk.name})` : ""}:`, "", ...lines, "", s.extra ? `📝 ${s.extra}\n` : "", "⚠️ *Segera ke IGD/hubungi kami bila:*", ...DANGER.map((d) => `• ${d}`), "", s.ctrl ? `📅 Kontrol: ${s.ctrl}` : "", fk.phone ? `📞 ${fk.phone}` : "", "Semoga lekas sembuh 🙏"].filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n").trim();
	sendBox(hub, el, s, msg);
}

// ---------- puasa
type PuasaWhen = "buka" | "sahur" | "malam";
const P1: Record<string, [PuasaWhen, string]> = {};
const setP = (ids: string, w: PuasaWhen, t: string) => ids.split(" ").forEach((id) => (P1[id] = [w, t]));
setP("amlodipin nifedipin kandesartan losartan valsartan ramipril lisinopril bisoprolol karvedilol", "buka", "Antihipertensi 1× sehari: saat berbuka (atau sahur bila TD siang sering tinggi). Pantau TD & hipotensi saat puasa.");
setP("furosemid hct spironolakton", "buka", "Diuretik: saat berbuka agar tidak dehidrasi siang hari; pertimbangkan dosis dikurangi.");
setP("atorvastatin simvastatin rosuvastatin", "malam", "Statin: malam sebelum tidur (setelah tarawih).");
setP("levotiroksin", "malam", "Levotiroksin: malam sebelum tidur ≥ 3 jam setelah makan, ATAU 30–60 menit sebelum sahur — pilih satu & konsisten.");
setP("omeprazol lansoprazol pantoprazol", "sahur", "PPI: 30 menit sebelum makan sahur.");
setP("glimepirid gliklazid", "buka", "Sulfonilurea 1×: pindah ke saat berbuka; dosis sering perlu diturunkan (risiko hipoglikemia siang).");
setP("glibenklamid", "buka", "Glibenklamid berisiko hipoglikemia tinggi saat puasa — sebaiknya diganti (gliklazid/DPP-4). Bila tetap, saat berbuka dengan dosis diturunkan.");
setP("aspirin klopidogrel warfarin", "buka", "Antitrombotik: saat berbuka (sesudah makan), jam yang sama setiap hari. Warfarin: konsisten & pantau INR.");
setP("allopurinol", "buka", "Saat berbuka; perbanyak minum malam hari.");
setP("alendronat", "sahur", "Alendronat: saat bangun sahur dengan segelas penuh air, tetap tegak & tunda makan ≥ 30 menit — kurang ideal; diskusikan penundaan selama Ramadan.");
setP("prednison metilprednisolon deksametason", "sahur", "Kortikosteroid dosis pagi: pindah ke saat sahur (meniru ritme pagi).");
setP("setirizin loratadin", "malam", "Antihistamin: malam hari.");
const NOTE_FREQ: Record<Freq, string> = { "1": "", "2": "2×: saat berbuka & sahur.", "3": "3×: berbuka, sebelum tidur (± 22.00), dan sahur — jarak tidak sama; pertimbangkan sediaan 2× sehari/lepas lambat.", "4": "4× sehari sulit saat puasa — ganti ke obat 1–2× sehari atau pertimbangkan tidak berpuasa selama pengobatan.", prn: "Bila perlu: di luar jam puasa." };
const DM: Record<string, string> = { metformin: "Metformin: 2/3 dosis harian saat berbuka, 1/3 saat sahur (bersama makan). Sediaan XR: 1× saat berbuka.", insulin: "Insulin: dosis basal biasanya diturunkan 15–30% dan diberikan saat berbuka; insulin prandial siang dihentikan, dosis sahur dikurangi. Cek gula darah bila gejala hipoglikemia — membatalkan puasa bila GD < 70 mg/dL.", glargin: "Insulin basal: turunkan 15–30%, suntik saat berbuka; cek gula darah rutin." };
export function renderPuasa(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = js(hub);
	pageHead(el, { icon: "moon-star", title: "Jadwal obat saat puasa Ramadan", sub: "Atur ulang obat rutin (antihipertensi, antidiabetik, antiepilepsi, antibiotik, dll.) ke jam sahur, berbuka, dan malam — lengkap dengan pesan WA", color: "#0f766e" });
	const t = card(el, { title: "Jam puasa setempat", icon: "clock" });
	const r = t.createDiv("mp-k-row");
	text(r, "Sahur (sebelum imsak)", s.sahur, (v) => { s.sahur = v; hub.plugin.requestSave(); }, { type: "time", w: "170px" });
	text(r, "Berbuka (magrib)", s.buka, (v) => { s.buka = v; hub.plugin.requestSave(); }, { type: "time", w: "170px" });
	t.createDiv({ cls: "mp-k-muted", text: "Sesuaikan dengan jadwal imsakiyah daerah pasien." });
	patientBox(hub, el, s);
	medEditor(hub, el, s);
	if (!s.meds.length) { alertBox(el, "slate", "Siapa yang sebaiknya tidak berpuasa (konsultasi dokter)", ["DM tipe 1, DM dengan hipoglikemia berat/berulang atau KAD 3 bulan terakhir, hamil dengan DM", "Penyakit ginjal kronik stadium 4–5/dialisis, gagal jantung tidak stabil", "Epilepsi tidak terkontrol, infeksi akut yang butuh antibiotik ketat", "Kategori risiko mengacu pada panduan IDF-DAR (diabetes & Ramadan)"]); return; }
	const sh = hm(s.sahur), bk = hm(s.buka), ml = Math.min(hm("22:00"), bk + 240);
	const at = (w: PuasaWhen) => (w === "buka" ? bk : w === "sahur" ? sh : ml);
	const rows: string[][] = []; const lines: string[] = []; const notes: string[] = [];
	for (const m of s.meds.filter((x) => x.name.trim())) {
		let slots: PuasaWhen[] = [];
		const p = P1[m.id];
		if (m.freq === "1") slots = [p?.[0] ?? "buka"];
		else if (m.freq === "2") slots = ["buka", "sahur"];
		else if (m.freq === "3") slots = ["buka", "malam", "sahur"];
		else if (m.freq === "4") slots = ["buka", "malam", "sahur"];
		const label = (w: PuasaWhen) => ({ buka: "berbuka", sahur: "sahur", malam: "malam" })[w];
		const tm = slots.map((w) => `${label(w)} ${fmt(at(w))}`);
		const why = DM[m.id] ?? (m.freq === "1" ? p?.[1] ?? "1× sehari: saat berbuka (sesudah makan) — konsisten setiap hari." : NOTE_FREQ[m.freq]);
		rows.push([`${m.name} ${m.dose}`.trim(), m.freq === "prn" ? "Bila perlu (malam)" : tm.join(" · "), why]);
		if (m.freq === "4" || (m.freq === "3" && /amoks|sef|eritro|klinda|kotri|metron|sipro/.test(m.id))) notes.push(`${m.name}: ${m.freq}× sehari sulit dipertahankan saat puasa — pertimbangkan alternatif 1–2× sehari.`);
		lines.push(`💊 *${m.name}*${m.dose ? ` ${m.dose}` : ""}\n   ${m.freq === "prn" ? "Bila perlu, di luar jam puasa" : tm.map((x) => x.replace(/^(\w)/, (c) => c.toUpperCase())).join(", ")}`);
	}
	const k = card(el, { title: "Jadwal selama Ramadan", icon: "calendar-clock" });
	table(k, ["Obat", "Jam", "Keterangan"], rows);
	if (notes.length) alertBox(el, "amber", "Perlu penyesuaian", notes);
	note(el, "Menurut banyak fatwa ulama, suntikan non-nutrisi, tetes mata/telinga, dan inhaler umumnya tidak membatalkan puasa, tetapi pendapat dapat berbeda — hormati keyakinan pasien. Hentikan puasa bila GD < 70 atau > 300 mg/dL, pingsan, atau dehidrasi.", "blue");
	const msg = [`Halo ${s.pname || "Bapak/Ibu"} 👋`, `Jadwal minum obat selama puasa Ramadan dari ${docName(hub)}:`, `(sahur ${fmt(sh)} · berbuka ${fmt(bk)})`, "", ...lines, "", "⚠️ *Batalkan puasa & segera periksa bila:*", "• Gemetar, keringat dingin, lemas berat, berdebar (tanda gula turun)", "• Pusing berat/pingsan, sangat haus, kencing sangat sedikit", "• Nyeri dada atau sesak napas", "", "Semoga ibadahnya lancar & sehat selalu 🙏"].join("\n");
	sendBox(hub, el, s, msg);
	void Notice;
}
