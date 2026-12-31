/**
 * MedPro 2.2 — Spesialistik: ortopedi & fraktur, neonatologi, endokrin praktis, nefrologi, HIV & IMS, gigi & mulut, radiologi.
 * Rujukan: Ottawa ankle/knee rules (Stiell, JAMA 1993/1996); AO/OTA; Salter-Harris; AAP Hyperbilirubinemia 2022 (Kemper et al., Pediatrics 2022);
 * Buku Ajar Neonatologi IDAI; ADA Standards of Care 2024; IDF-DAR Diabetes & Ramadan (2021); Endocrine Society adrenal insufficiency (2016);
 * Burch-Wartofsky (1993); KDIGO AKI (2012); Schwartz bedside (2009); PNPK HIV (Kemenkes 2019), Pedoman Nasional IMS (Kemenkes 2016),
 * WHO STI guidelines (2021); SDM-IDI/PPK gigi FKTP; ACR Appropriateness; Radiopaedia (prinsip pembacaan).
 */
import { samaAwal, tandaContoh } from "./ui/contoh";
import type { HubView } from "./hub-view";
import { lengkap, belumHasil, alertBox, card, fmtN, note, result, seg, store } from "./kit";
import { md, numIn, refPage, scoreCalc } from "./f-ref";
import { play } from "./sound";

// ================================================================== ORTOPEDI
function ottawa(hub: HubView, el: HTMLElement) {
	const s = store<Record<string, boolean>>(hub, "ottawa", () => ({}));
	const rule = (title: string, items: [string, string][], yes: string, no: string) => {
		const c = card(el, { title, icon: "bone" }); const out = c.createDiv();
		const draw = () => { out.empty(); const any = items.some(([k]) => s[k]); alertBox(out, any ? "amber" : "green", any ? "Rontgen diperlukan" : "Rontgen tidak diperlukan", any ? yes : no); };
		for (const [k, l] of items) { const t = c.createEl("label", { cls: "mp-k-toggle" + (s[k] ? " is-on" : "") }); const cb = t.createEl("input", { type: "checkbox" }); cb.checked = !!s[k]; t.createSpan({ text: " " + l }); cb.onchange = () => { s[k] = cb.checked; t.toggleClass("is-on", cb.checked); hub.plugin.requestSave(); draw(); }; }
		c.appendChild(out); draw();
	};
	rule("Ottawa ankle rules — pergelangan kaki", [["a1", "Nyeri tekan tepi posterior/ujung maleolus lateral (6 cm distal)"], ["a2", "Nyeri tekan tepi posterior/ujung maleolus medial (6 cm distal)"], ["a3", "Tidak mampu menumpu berat 4 langkah (segera & di IGD)"]], "Foto pergelangan kaki AP, lateral, mortise", "Sensitivitas ± 98% — tata laksana cedera jaringan lunak (RICE)");
	rule("Ottawa foot rules — kaki", [["f1", "Nyeri tekan basis metatarsal V"], ["f2", "Nyeri tekan os navikular"], ["f3", "Tidak mampu menumpu berat 4 langkah"]], "Foto kaki AP, oblik, lateral", "Rontgen tidak diperlukan");
	rule("Ottawa knee rules — lutut", [["k1", "Usia ≥ 55 tahun"], ["k2", "Nyeri tekan kepala fibula"], ["k3", "Nyeri tekan terisolasi patela"], ["k4", "Tidak bisa fleksi lutut 90°"], ["k5", "Tidak mampu menumpu berat 4 langkah"]], "Foto lutut AP & lateral", "Rontgen tidak diperlukan");
}
const FRAKTUR = `## Deskripsi fraktur (urutan melaporkan)
1. Nama tulang & sisi :: mis. "radius distal kiri".
2. Lokasi :: Diafisis (proksimal/tengah/distal ⅓), metafisis, epifisis, intraartikular.
3. Pola garis :: Transversal, oblik, spiral, kominutif (> 2 fragmen), segmental, impaksi, avulsi, greenstick/buckle (anak).
4. Pergeseran :: Displacement (%), angulasi (derajat & arah apeks), rotasi, pemendekan.
5. Terbuka/tertutup & neurovaskular :: Gustilo-Anderson untuk fraktur terbuka.
## Klasifikasi Gustilo-Anderson (fraktur terbuka)
| Tipe | Luka | Antibiotik (≤ 1 jam) |
| I | < 1 cm, bersih | Sefazolin 2 g IV |
| II | 1–10 cm, kerusakan jaringan sedang | Sefazolin |
| IIIA | > 10 cm / energi tinggi, tulang masih tertutup jaringan lunak | Sefazolin + gentamisin |
| IIIB | Periosteum terkelupas, perlu flap | Sefazolin + gentamisin |
| IIIC | Cedera arteri perlu repair | + konsul vaskular |
> Semua fraktur terbuka: profilaksis tetanus, irigasi, balut steril, bidai, debridemen di kamar operasi (target < 24 jam).
## Salter-Harris (fraktur lempeng pertumbuhan anak)
| Tipe | Garis fraktur | Prognosis |
| I | Melalui fisis (Slipped) | Baik |
| II | Fisis + metafisis (Above) — tersering | Baik |
| III | Fisis + epifisis (Lower) — intraartikular | Perlu reduksi anatomis |
| IV | Metafisis + fisis + epifisis (Through) | Risiko gangguan tumbuh |
| V | Kompresi fisis (cRush) | Buruk, sering terlambat dikenali |
## Fraktur sering di IGD
| Fraktur | Mekanisme | Kunci |
| Colles (radius distal, fragmen ke dorsal) | Jatuh dengan tangan ekstensi | Reduksi tertutup + gips/bidai below-elbow |
| Skafoid | Jatuh bertumpu tangan | Nyeri tabatière anatomis; foto awal bisa normal → bidai thumb spica, ulang 10–14 hari |
| Suprakondiler humerus (anak) | Jatuh tangan ekstensi | Cek a. brakialis & n. medianus/AIN; rujuk |
| Kolum femur (lansia) | Jatuh ringan | Tungkai memendek & rotasi eksterna; operasi < 48 jam |
| Klavikula | Jatuh ke bahu | Arm sling 2–6 minggu; rujuk bila kulit tegang/terbuka |`;
const BIDAI = `## Prinsip pembidaian
1. Periksa neurovaskular distal sebelum & sesudah :: Nadi, CRT, sensorik, motorik.
2. Bidai melewati 2 sendi (proksimal & distal fraktur) :: Bantalan di tonjolan tulang.
3. Posisi fungsional / sesuai temuan :: Jangan reduksi paksa kecuali iskemia distal (traksi lurus lembut).
4. Elevasi & kompres dingin, analgesik :: Edukasi tanda bahaya gips.
## Bidai/gips berdasarkan cedera
| Cedera | Jenis | Posisi |
| Radius distal / Colles | Sugar-tong atau dorsal slab below-elbow | Pergelangan sedikit fleksi & deviasi ulna |
| Skafoid | Thumb spica | Ibu jari seperti memegang gelas |
| Metakarpal IV–V (boxer) | Ulnar gutter | MCP fleksi 70–90°, IP lurus |
| Lengan bawah / siku | Long-arm posterior slab | Siku 90°, netral |
| Pergelangan kaki | Posterior slab + stirrup | Kaki 90° |
| Tibia / lutut | Long-leg posterior slab | Lutut fleksi 10–20° |
!! Sindrom kompartemen :: Nyeri hebat tidak sebanding cedera, nyeri saat peregangan pasif otot, parestesia, kompartemen tegang (nadi hilang & pucat = tanda TERLAMBAT). Tindakan: buka semua balutan/gips sampai kulit, posisi setinggi jantung (jangan elevasi tinggi), konsul bedah untuk fasiotomi segera (tekanan > 30 mmHg atau delta < 30 mmHg).
## Edukasi pasien gips
- Kembali segera bila jari dingin/biru/kebas, nyeri makin hebat, gips sangat sempit, bau/basah
- Jaga gips tetap kering, jangan memasukkan benda untuk menggaruk
- Gerakkan jari-jari & sendi bebas, elevasi 48 jam pertama`;

// ================================================================== NEONATOLOGI
/** AAP 2022 (Kemper et al., Pediatrics 2022;150(3):e2022058859): ambang fototerapi TSB (mg/dL) pada 24/48/72/96 jam.
 *  36 minggu = interpolasi 35–37 minggu. < 24 jam: ekstrapolasi kemiringan 24–48 jam (perkiraan); > 96 jam: ditahan datar (lebih aman). */
const BILI_NO: Record<number, number[]> = { 35: [10.6, 14.2, 16.8, 18.6], 36: [11.15, 14.8, 17.45, 19.3], 37: [11.7, 15.4, 18.1, 20.0], 38: [12.3, 16.0, 18.8, 20.7], 39: [12.8, 16.6, 19.5, 21.5], 40: [13.3, 17.0, 19.8, 21.8] };
const BILI_RF: Record<number, number[]> = { 35: [8.9, 12.2, 14.6, 16.1], 36: [9.45, 12.85, 15.35, 17.0], 37: [10.0, 13.5, 16.1, 17.9], 38: [10.5, 14.0, 16.6, 18.2] };
/** Perkiraan ambang transfusi tukar (dibaca dari kurva AAP 2022; verifikasi dengan BiliTool/PediTools). */
const EXCH: Record<"no" | "rf", number[]> = { no: [21.5, 24.0, 26.0, 27.0], rf: [19.0, 21.0, 23.0, 24.0] };
export function biliThreshold(ga: number, h: number, risk: boolean, tab: "photo" | "exch" = "photo"): number {
	if (!isFinite(ga) || !isFinite(h) || h < 0) return NaN;   // isian kosong/tidak valid saat mengetik
	const g = Math.max(35, Math.min(risk ? 38 : 40, Math.floor(ga)));
	const v = tab === "exch" ? EXCH[risk ? "rf" : "no"] : (risk ? BILI_RF : BILI_NO)[g];
	const H = [24, 48, 72, 96];
	if (h <= 24) return Math.max(tab === "exch" ? 14 : 5, v[0] - ((v[1] - v[0]) / 24) * (24 - h));
	if (h >= 96) return v[3];
	const i = H.findIndex((x) => h <= x); const [h0, h1] = [H[i - 1], H[i]];
	return v[i - 1] + ((h - h0) / (h1 - h0)) * (v[i] - v[i - 1]);
}
const BILI0 = { h: 48, tsb: 14, rf: false, w: 3, day: 2, ga: 39 }, NEO0 = { w: 2.2, day: 2, ga: 34 };
function bili(hub: HubView, el: HTMLElement) {
	const s = store<{ h: number; tsb: number; rf: boolean; w: number; day: number; ga: number }>(hub, "neobili22", () => ({ ...BILI0 }));
	const c = card(el, { title: "Ambang fototerapi AAP 2022 (usia gestasi ≥ 35 minggu)", icon: "sun" }); tandaContoh(c.parentElement === el ? c : el, () => samaAwal(s, BILI0));
	const r = c.createDiv("mp-ref-row"); const out = c.createDiv();
	numIn(r, "Usia gestasi", s.ga, (v) => { s.ga = v; upd(); }, "minggu"); numIn(r, "Usia bayi", s.h, (v) => { s.h = v; upd(); }, "jam"); numIn(r, "Bilirubin total serum (TSB)", s.tsb, (v) => { s.tsb = v; upd(); }, "mg/dL", "190px");
	seg(r, [["0", "Tanpa faktor risiko neurotoksisitas"], ["1", "Ada ≥ 1 faktor risiko"]], s.rf ? "1" : "0", (v) => { s.rf = v === "1"; hub.plugin.requestSave(); upd(); }, "Faktor risiko (selain usia gestasi)");
	const upd = () => {
		out.empty(); hub.plugin.requestSave();
		if (s.ga < 35) { alertBox(out, "red", "Usia gestasi < 35 minggu", "Pedoman AAP 2022 tidak berlaku — gunakan ambang prematur NICU setempat (mis. berdasarkan berat lahir)."); return; }
		const t = biliThreshold(s.ga, s.h, s.rf), ex = biliThreshold(s.ga, s.h, s.rf, "exch");
		if (!isFinite(t) || !isFinite(s.tsb)) { note(out, "Isi usia gestasi, usia bayi (jam), dan TSB untuk melihat ambang.", "slate"); return; }
		const tone = s.tsb >= ex - 2 ? "red" : s.tsb >= t ? "amber" : s.tsb >= t - 2 ? "amber" : "green";
		result(out, { label: `Ambang fototerapi pada ${fmtN(s.h, 0)} jam (${Math.min(s.rf ? 38 : 40, Math.floor(s.ga))}${Math.floor(s.ga) >= (s.rf ? 38 : 40) ? "+" : ""} mgg${s.rf ? ", dengan faktor risiko" : ""})`, value: fmtN(t, 1), unit: "mg/dL", tone, big: true,
			sub: s.tsb >= ex - 2 ? "TSB dalam 2 mg/dL dari ambang transfusi tukar → ESKALASI: fototerapi intensif, rujuk/ICU neonatus, cek albumin, siapkan transfusi tukar" : s.tsb >= t ? "TSB ≥ ambang → mulai fototerapi" : s.tsb >= t - 2 ? "TSB < 2 mg/dL di bawah ambang → ulang TSB 4–24 jam sesuai selisih & usia" : "Di bawah ambang — pantau sesuai faktor risiko" });
		result(out, { label: "Perkiraan ambang transfusi tukar", value: fmtN(ex, 1), unit: "mg/dL", sub: "Eskalasi perawatan bila TSB ≥ (ambang − 2)", tone: "red" });
		if (s.h < 24) note(out, "< 24 jam: nilai ambang adalah perkiraan; ikterus pada < 24 jam selalu patologis — cari hemolisis (golongan darah ibu-bayi, DAT, G6PD).", "amber");
	};
	upd();
	md(el, `! Faktor risiko neurotoksisitas (AAP 2022) :: Penyakit hemolitik isoimun, defisiensi G6PD/hemolisis lain, sepsis, instabilitas klinis bermakna 24 jam terakhir (asidosis, asfiksia, letargi, suhu tidak stabil), albumin < 3,0 g/dL. Usia gestasi < 38 minggu sudah diperhitungkan dalam kurva. Hentikan fototerapi bila TSB ≥ 2 mg/dL di bawah ambang saat mulai. Verifikasi dengan BiliTool/PediTools bila tersedia.
## Penilaian klinis Kramer (perkiraan)
| Zona | Batas ikterus | Perkiraan bilirubin |
| 1 | Kepala & leher | ± 5 mg/dL |
| 2 | Sampai umbilikus | ± 9 mg/dL |
| 3 | Sampai lutut | ± 12 mg/dL |
| 4 | Lengan & tungkai bawah | ± 15 mg/dL |
| 5 | Telapak tangan & kaki | > 15 mg/dL |
!! Ikterus patologis :: Muncul < 24 jam, naik > 5 mg/dL/hari, > ambang fototerapi, direk > 1 mg/dL (atau > 20% total), menetap > 14 hari (aterm), feses dempul/urin gelap → evaluasi & rujuk (atresia bilier!).`);
}
function neoCairan(hub: HubView, el: HTMLElement) {
	const s = store<{ w: number; day: number; ga: number }>(hub, "neocair", () => ({ ...NEO0 }));
	const c = card(el, { title: "Kebutuhan cairan neonatus", icon: "droplets" }); tandaContoh(c.parentElement === el ? c : el, () => samaAwal(s, NEO0)); const r = c.createDiv("mp-ref-row"); const out = c.createDiv();
	numIn(r, "Berat lahir", s.w, (v) => { s.w = v; upd(); }, "kg"); numIn(r, "Hari ke-", s.day, (v) => { s.day = v; upd(); }); numIn(r, "Usia gestasi", s.ga, (v) => { s.ga = v; upd(); }, "minggu");
	const upd = () => { out.empty(); hub.plugin.requestSave(); if (!lengkap(s.w, s.day)) { belumHasil(out, "Kebutuhan cairan", "Isi berat lahir dan hari ke berapa", true); return; } const start = s.w < 1.5 ? 80 : s.w < 2.5 ? 70 : 60; const max = s.w < 1.5 ? 160 : 150; const mlkg = Math.min(max, start + (Math.max(1, s.day) - 1) * 20); const tot = mlkg * s.w; result(out, { label: `Hari ke-${fmtN(s.day, 0)}`, value: fmtN(mlkg, 0), unit: "mL/kg/hari", sub: `${fmtN(tot, 0)} mL/hari = ${fmtN(tot / 24, 1)} mL/jam${s.ga < 32 ? " · prematur < 32 mgg: mulai D10% (glukosa 4–6 mg/kg/mnt)" : ""}`, tone: "blue", big: true }); out.createDiv({ cls: "mp-k-muted", text: `Naikkan 10–20 mL/kg/hari hingga 150–160 (180 bila fototerapi/kehilangan insensibel tinggi). Elektrolit Na/K mulai hari ke-2–3 setelah diuresis. Kebutuhan glukosa 4–8 mg/kg/menit: GIR = (konsentrasi % × mL/kg/hari) ÷ 144 = ${fmtN((10 * mlkg) / 144, 1)} mg/kg/mnt dengan D10%.` }); };
	upd();
	md(el, `## Bayi berat lahir rendah (BBLR < 2.500 g)
1. Jaga kehangatan :: Suhu 36,5–37,5 °C; perawatan metode kanguru (PMK) kontak kulit 24 jam bila stabil — terbukti menurunkan mortalitas.
2. Nutrisi :: ASI sedini mungkin; < 1.500 g: mulai 10–20 mL/kg/hari via sonde, naik bertahap; fortifikasi ASI bila tersedia.
3. Cegah infeksi :: Cuci tangan, tali pusat kering bersih, batasi kunjungan.
4. Pantau :: Gula darah (> 45 mg/dL), apnea, ikterus, berat badan harian.
5. Vitamin K 1 mg IM (0,5 mg bila < 1.500 g), salep mata, imunisasi HB0 (tunda hingga ≥ 2 kg / usia 1 bulan bila < 2 kg).
!! Tanda bahaya — rujuk :: Tidak mau menyusu, kejang, letargi, napas cepat > 60 atau tarikan dinding dada, merintih, demam > 37,5 atau hipotermia < 36,5, ikterus berat, pusar kemerahan meluas`);
}
function neoResus(hub: HubView, el: HTMLElement) {
	const c = card(el, { title: "Timer resusitasi neonatus (NRP/IDAI)", icon: "timer" });
	const disp = c.createDiv({ cls: "mp-neo-time", text: "00:00" }); const msg = c.createDiv({ cls: "mp-neo-msg", text: "Tekan Mulai saat bayi lahir." });
	const r = c.createDiv("mp-k-row mp-k-wrap"); let t0 = 0, iv = 0;
	const P: [number, string][] = [[0, "Lahir: cukup bulan? bernapas/menangis? tonus baik? → hangatkan, keringkan, posisikan, bersihkan jalan napas bila perlu, rangsang"], [30, "30 detik: apnea/megap-megap atau nadi < 100 → VTP 40–60 x/menit, pasang oksimeter preduktal (tangan kanan)"], [60, "1 menit (golden minute): VTP efektif? Dada naik? Bila tidak: MR SOPA (Mask, Reposition, Suction, Open mouth, Pressure ↑, Alternative airway)"], [90, "Setelah 30 detik VTP efektif: nadi < 60 → intubasi + kompresi dada 3:1 (90 kompresi : 30 napas/menit), O₂ 100%"], [150, "Nadi tetap < 60 setelah 60 detik kompresi + VTP: epinefrin 0,01–0,03 mg/kg IV (0,1–0,3 mL/kg 1:10.000) tiap 3–5 menit"], [300, "5 menit: target SpO₂ 80–85%. Pertimbangkan hipovolemia (NaCl 10 mL/kg), pneumotoraks"], [600, "10 menit: target SpO₂ 85–95%. Tanpa denyut jantung setelah 20 menit resusitasi adekuat → diskusikan penghentian"]];
	const tick = () => { if (!disp.isConnected) { window.clearInterval(iv); return; } const sec = Math.floor((Date.now() - t0) / 1000); disp.setText(`${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`); const cur = [...P].reverse().find((p) => sec >= p[0])!; if (msg.dataset.k !== String(cur[0])) { msg.dataset.k = String(cur[0]); msg.setText(cur[1]); if (cur[0]) play("chime"); } };
	const mk = (t: string, fn: () => void) => { const b = r.createEl("button", { cls: "mp-ts-key", text: t }); b.onclick = fn; };
	mk("MULAI", () => { t0 = Date.now(); window.clearInterval(iv); iv = window.setInterval(tick, 250); tick(); }); mk("ULANG", () => { window.clearInterval(iv); disp.setText("00:00"); msg.setText("Tekan Mulai saat bayi lahir."); delete msg.dataset.k; });
	md(el, `## Target SpO₂ preduktal
| Menit | SpO₂ |
| 1 | 60–65% |
| 2 | 65–70% |
| 3 | 70–75% |
| 4 | 75–80% |
| 5 | 80–85% |
| 10 | 85–95% |
> Mulai VTP dengan udara ruang (≥ 35 minggu) atau O₂ 21–30% (< 35 minggu). Skor APGAR menilai, bukan menentukan kapan resusitasi dimulai.`);
}

// ================================================================== ENDOKRIN
function insulin(hub: HubView, el: HTMLElement) {
	const s = store<{ w: number; tdd: number; fpg: number; basal: number }>(hub, "insulin", () => ({ w: 70, tdd: 0, fpg: 180, basal: 14 }));
	const c = card(el, { title: "Mulai & titrasi insulin basal (DM tipe 2)", icon: "syringe" }); const r = c.createDiv("mp-ref-row"); const out = c.createDiv();
	numIn(r, "Berat badan", s.w, (v) => { s.w = v; upd(); }, "kg"); numIn(r, "Dosis basal saat ini", s.basal, (v) => { s.basal = v; upd(); }, "unit"); numIn(r, "Rata-rata GDP 3 hari", s.fpg, (v) => { s.fpg = v; upd(); }, "mg/dL");
	const upd = () => { out.empty(); hub.plugin.requestSave(); const start = Math.round(Math.max(10, 0.1 * s.w)), start2 = Math.round(0.2 * s.w); const ch = s.fpg < 70 ? -Math.max(4, Math.round(s.basal * 0.1)) : s.fpg > 180 ? 4 : s.fpg > 130 ? 2 : 0; if (!lengkap(s.w) || s.w <= 0) belumHasil(out, "Dosis awal basal (glargin/detemir/NPH malam)", "Isi berat badan"); else result(out, { label: "Dosis awal basal (glargin/detemir/NPH malam)", value: `${start}–${start2}`, unit: "unit/hari", sub: "10 unit atau 0,1–0,2 unit/kg; HbA1c > 8% boleh 0,2 unit/kg" }); if (!lengkap(s.basal, s.fpg)) belumHasil(out, "Penyesuaian tiap 3 hari", "Isi dosis basal saat ini dan rata-rata GDP 3 hari", true); else result(out, { label: "Penyesuaian tiap 3 hari", value: `${ch > 0 ? "+" : ""}${ch} unit`, unit: `→ ${s.basal + ch} unit`, sub: s.fpg < 70 ? "Hipoglikemia: turunkan 10–20%, cari penyebab" : s.fpg > 130 ? "Target GDP 80–130 mg/dL belum tercapai" : "Target tercapai — pertahankan", tone: s.fpg < 70 ? "red" : ch ? "amber" : "green", big: true }); out.createDiv({ cls: "mp-k-muted", text: `Bila basal > 0,5 unit/kg atau GDP tercapai tapi HbA1c tinggi (overbasalization) → tambah insulin prandial 4 unit (atau 10% basal) sebelum makan terbesar. Basal-bolus rawat inap: total 0,3–0,5 unit/kg/hari (${fmtN(0.4 * s.w, 0)} unit), ½ basal, ½ dibagi 3 prandial; koreksi faktor sensitivitas = 1.800 ÷ total dosis harian.` }); };
	upd();
}
const RAMADAN = `## Stratifikasi risiko puasa (IDF-DAR 2021)
| Kategori | Contoh | Saran |
| Risiko sangat tinggi | Hipoglikemia berat/KAD 3 bulan terakhir, DM tipe 1 tidak stabil, hamil dengan insulin, PGK 4–5, hipoglikemia tak disadari | Tidak dianjurkan berpuasa |
| Risiko sedang–tinggi | DM tipe 2 HbA1c > 9%, insulin basal-bolus, sulfonilurea dengan hipoglikemia, PGK 3, lansia lemah | Boleh berpuasa dengan edukasi & pemantauan ketat |
| Risiko rendah | DM terkontrol dengan diet, metformin, DPP-4i, SGLT2i (cukup minum), GLP-1 RA | Aman berpuasa |
## Penyesuaian obat selama Ramadan
| Obat | Penyesuaian |
| Metformin | Total dosis sama: ⅔ saat berbuka, ⅓ saat sahur; XR 1× saat berbuka |
| Sulfonilurea | Pindah ke berbuka; gliklazid/glimepirid lebih aman; dosis sahur dikurangi 50% (dosis 2×) |
| DPP-4 inhibitor | Tidak perlu diubah |
| SGLT2 inhibitor | Minum saat berbuka; cukup cairan; hindari pada lansia/dehidrasi |
| Insulin basal | Turunkan 15–30%, suntik saat berbuka |
| Insulin prandial | Dosis berbuka sama, makan siang dihilangkan, sahur dikurangi 25–50% |
!! Batalkan puasa bila :: Gula darah < 70 mg/dL, > 300 mg/dL, atau gejala hipoglikemia/dehidrasi/sakit akut. Periksa gula darah sebelum sahur, siang, sore, sebelum & 2 jam setelah berbuka — tusuk jari tidak membatalkan puasa.`;
const STEROID = `## Stress-dose kortikosteroid (pasien insufisiensi adrenal / pemakai steroid kronik)
| Situasi | Hidrokortison |
| Sakit ringan dengan demam ("sick day rule 1") | Gandakan dosis oral harian selama sakit (2–3 hari) |
| Muntah / tidak bisa minum | Hidrokortison 100 mg IM/IV, segera ke IGD |
| Prosedur minor / anestesi lokal | Dosis biasa; ± tambahan 25 mg |
| Operasi sedang (kolesistektomi, histerektomi) | 50 mg IV saat induksi, lalu 25 mg tiap 8 jam selama 24 jam |
| Operasi besar / trauma / persalinan | 100 mg IV saat induksi, lalu 50 mg tiap 6–8 jam (atau 200 mg/24 jam infus), turunkan bertahap 2–3 hari |
| Krisis adrenal | 100 mg IV bolus → 200 mg/24 jam; NaCl 0,9% 1 L dalam 1 jam; dekstrosa bila hipoglikemia |
> Siapa berisiko supresi HPA: prednison ≥ 20 mg/hari ≥ 3 minggu, atau gambaran Cushing. ≤ 5 mg/hari < 3 minggu: risiko rendah.
## Krisis tiroid — tata laksana
1. Propiltiourasil 500–1.000 mg dosis awal lalu 250 mg tiap 4 jam (atau metimazol 20 mg tiap 4–6 jam) :: PTU juga menghambat konversi T4 → T3.
2. Larutan Lugol/iodium 1 jam SETELAH tionamid :: 5–10 tetes tiap 8 jam.
3. Propranolol 60–80 mg tiap 4 jam (atau esmolol IV) :: Hati-hati gagal jantung.
4. Hidrokortison 300 mg IV lalu 100 mg tiap 8 jam ::
5. Atasi pencetus & suportif :: Pendinginan, cairan, parasetamol (hindari aspirin), rawat ICU.`;

// ================================================================== NEFROLOGI
function aki(hub: HubView, el: HTMLElement) {
	const s = store<{ cr0: number; cr: number; un: number; pna: number; ucr: number; pcr: number; uur: number; pur: number; h: number; scrA: number }>(hub, "aki", () => ({ cr0: 0.9, cr: 2.1, un: 15, pna: 138, ucr: 80, pcr: 2.1, uur: 300, pur: 60, h: 110, scrA: 0.5 }));
	const c = card(el, { title: "Stadium AKI (KDIGO)", icon: "activity" }); const r = c.createDiv("mp-ref-row"); const o = c.createDiv();
	numIn(r, "Kreatinin dasar", s.cr0, (v) => { s.cr0 = v; u(); }, "mg/dL"); numIn(r, "Kreatinin sekarang", s.cr, (v) => { s.cr = v; u(); }, "mg/dL");
	const u = () => { o.empty(); hub.plugin.requestSave(); if (!lengkap(s.cr0, s.cr) || s.cr0 <= 0) { belumHasil(o, "Stadium", "Isi kreatinin dasar dan kreatinin sekarang", true); return; } const k = s.cr / s.cr0; const st = s.cr >= 4 || k >= 3 ? 3 : k >= 2 ? 2 : k >= 1.5 || s.cr - s.cr0 >= 0.3 ? 1 : 0; result(o, { label: "Stadium", value: st ? String(st) : "Bukan AKI", sub: `Rasio ${fmtN(k, 1)}× dasar · Stadium 1: ≥ 1,5× / +0,3 dalam 48 jam / urin < 0,5 mL/kg/jam 6–12 jam · 2: ≥ 2× / urin < 0,5 ≥ 12 jam · 3: ≥ 3× / ≥ 4 mg/dL / dialisis / urin < 0,3 ≥ 24 jam atau anuria ≥ 12 jam`, tone: st === 3 ? "red" : st ? "amber" : "green", big: true }); };
	u();
	const c2 = card(el, { title: "Prerenal vs renal: FENa & FEUrea", icon: "percent" }); const r2 = c2.createDiv("mp-ref-row"); const o2 = c2.createDiv();
	numIn(r2, "Na urin", s.un, (v) => { s.un = v; u2(); }, "mEq/L"); numIn(r2, "Na plasma", s.pna, (v) => { s.pna = v; u2(); }, "mEq/L"); numIn(r2, "Kreatinin urin", s.ucr, (v) => { s.ucr = v; u2(); }, "mg/dL"); numIn(r2, "Kreatinin plasma", s.pcr, (v) => { s.pcr = v; u2(); }, "mg/dL"); numIn(r2, "Ureum urin", s.uur, (v) => { s.uur = v; u2(); }, "mg/dL"); numIn(r2, "Ureum plasma", s.pur, (v) => { s.pur = v; u2(); }, "mg/dL");
	const u2 = () => { o2.empty(); const fe = (s.un * s.pcr) / (s.pna * s.ucr) * 100, fu = (s.uur * s.pcr) / (s.pur * s.ucr) * 100; result(o2, { label: "FENa", value: fmtN(fe, 2), unit: "%", sub: fe < 1 ? "< 1%: prerenal (atau GN akut, kontras, sepsis dini)" : fe > 2 ? "> 2%: renal intrinsik (nekrosis tubular akut)" : "1–2%: tidak tegas", tone: fe < 1 ? "blue" : fe > 2 ? "amber" : "" }); result(o2, { label: "FEUrea (bila memakai diuretik)", value: fmtN(fu, 1), unit: "%", sub: fu < 35 ? "< 35%: prerenal" : fu > 50 ? "> 50%: renal intrinsik" : "35–50%: tidak tegas" }); };
	u2();
	const c3 = card(el, { title: "eGFR anak — Schwartz bedside", icon: "baby" }); const r3 = c3.createDiv("mp-ref-row"); const o3 = c3.createDiv();
	numIn(r3, "Tinggi badan", s.h, (v) => { s.h = v; u3(); }, "cm"); numIn(r3, "Kreatinin serum", s.scrA, (v) => { s.scrA = v; u3(); }, "mg/dL");
	const u3 = () => { o3.empty(); const g = (0.413 * s.h) / s.scrA; result(o3, { label: "eGFR", value: fmtN(g, 0), unit: "mL/menit/1,73 m²", sub: "Usia 1–18 tahun; kreatinin metode enzimatik. Normal anak > 2 th ≈ 90–130.", tone: g < 60 ? "amber" : "green" }); };
	u3();
	md(el, `## Pendekatan AKI
| Kelompok | Penyebab | Petunjuk |
| Prerenal | Dehidrasi, perdarahan, syok, gagal jantung, sirosis, OAINS/ACEi | BUN/kreatinin > 20, FENa < 1%, urin pekat, sedimen bersih; membaik dengan cairan |
| Renal intrinsik | Nekrosis tubular akut (iskemia, sepsis, nefrotoksin), GN, nefritis interstisial, rabdomiolisis | Silinder granular kasar, eritrosit dismorfik, eosinofiluria, CK ↑ |
| Postrenal | BPH, batu bilateral, keganasan pelvis, kateter tersumbat | Kandung kemih penuh, hidronefrosis di USG → pasang kateter |
## Indikasi dialisis darurat (AEIOU)
- **A**sidosis metabolik berat (pH < 7,1) refrakter
- **E**lektrolit: hiperkalemia > 6,5 mEq/L atau dengan perubahan EKG yang refrakter
- **I**ntoksikasi zat terdialisis (metanol, etilen glikol, litium, salisilat)
- **O**verload cairan / edema paru refrakter diuretik
- **U**remia bergejala: ensefalopati, perikarditis, perdarahan uremik
> Tata laksana awal: hentikan nefrotoksin, sesuaikan dosis obat dengan CrCl, euvolemia, pantau urin & elektrolit harian.`);
}

// ================================================================== HIV & IMS
const HIV = `## Profilaksis pascapajanan (PEP)
1. Mulai secepatnya, ideal < 2 jam, maksimal 72 jam :: Pajanan berisiko: tertusuk jarum bekas pasien, cipratan ke mukosa, hubungan seks tanpa kondom dengan status HIV positif/tidak diketahui, kekerasan seksual.
2. Tes HIV awal (rapid) pada terpapar :: Bila positif → bukan PEP, rujuk terapi.
3. Regimen 28 hari :: TLD (tenofovir 300 mg + lamivudin 300 mg + dolutegravir 50 mg) 1× sehari; alternatif TDF + 3TC/FTC + lopinavir/r atau efavirenz.
4. Tes ulang HIV 6 minggu & 3 bulan :: Juga HBsAg/anti-HBs (beri vaksin/HBIG), HCV, sifilis; kontrasepsi darurat pada kekerasan seksual.
## Profilaksis prapajanan (PrEP)
- Untuk populasi kunci HIV-negatif risiko tinggi (pasangan serodiskordan, LSL, pekerja seks, penasun)
- TDF/FTC 1 tablet sehari (atau event-driven 2-1-1 untuk LSL); tes HIV, kreatinin, HBsAg sebelum mulai; tes HIV tiap 3 bulan
## Ibu hamil dengan HIV
- Semua ibu hamil skrining HIV, sifilis, hepatitis B (triple eliminasi)
- Mulai ARV seumur hidup segera tanpa melihat CD4: TLD (dolutegravir aman) atau TDF + 3TC + EFV
- Persalinan: per vaginam bila viral load tersupresi (< 1.000 kopi/mL); SC bila tidak tersupresi
- Bayi: profilaksis zidovudin (± nevirapin bila risiko tinggi) 6 minggu; PCR HIV usia 6 minggu; ASI eksklusif bila ibu patuh ARV
## Infeksi oportunistik — profilaksis
| Kondisi | Profilaksis |
| CD4 < 200 atau stadium 3–4 | Kotrimoksazol 960 mg 1× sehari |
| Setelah TB disingkirkan | Terapi pencegahan TB (3HP/6H) |
| CD4 < 100 | Skrining antigen kriptokokus |`;
const IMS = `## Tata laksana IMS dengan pendekatan sindrom (Kemenkes 2016 / WHO 2021)
| Sindrom | Penyebab | Terapi |
| Duh tubuh uretra (laki-laki) | Gonore, klamidia | Sefiksim 400 mg dosis tunggal (atau seftriakson 250 mg IM) + azitromisin 1 g dosis tunggal / doksisiklin 2 × 100 mg 7 hari |
| Duh tubuh vagina — servisitis (risiko IMS +) | Gonore, klamidia | Sefiksim 400 mg + azitromisin 1 g |
| Duh tubuh vagina — vaginitis | Vaginosis bakterial, trikomonas, kandida | Metronidazol 2 × 500 mg 7 hari (atau 2 g dosis tunggal) ± flukonazol 150 mg dosis tunggal |
| Ulkus genital tidak nyeri | Sifilis | Benzatin penisilin G 2,4 juta IU IM dosis tunggal |
| Ulkus genital nyeri / vesikel | Herpes genital, chancroid | Asiklovir 3 × 400 mg 7–10 hari ± azitromisin 1 g |
| Bubo inguinal | LGV, chancroid | Doksisiklin 2 × 100 mg 21 hari |
| Nyeri perut bawah (PID) | Gonore, klamidia, anaerob | Seftriakson 250 mg IM + doksisiklin 2 × 100 mg + metronidazol 2 × 500 mg 14 hari |
> Selalu: tes HIV & sifilis, konseling, kondom, pengobatan pasangan, kontrol ulang. Hamil: ganti doksisiklin dengan azitromisin.
## Interpretasi serologi sifilis
| Non-treponemal (VDRL/RPR) | Treponemal (TPHA/TP rapid) | Interpretasi |
| Reaktif | Reaktif | Sifilis aktif (atau baru diobati) — obati; titer untuk pemantauan |
| Non-reaktif | Reaktif | Sifilis lama yang sudah diobati, sifilis laten lanjut, atau sangat dini |
| Reaktif | Non-reaktif | Positif palsu biologis (kehamilan, autoimun, infeksi lain) — ulang |
| Non-reaktif | Non-reaktif | Tidak sifilis (atau periode jendela < 3 minggu) |
## Terapi sifilis
| Stadium | Terapi | Alergi penisilin |
| Primer, sekunder, laten dini (< 1 tahun) | Benzatin penisilin G 2,4 juta IU IM dosis tunggal | Doksisiklin 2 × 100 mg 14 hari (bukan pada hamil) |
| Laten lanjut / tidak diketahui | Benzatin penisilin G 2,4 juta IU IM 1×/minggu × 3 | Doksisiklin 28 hari |
| Neurosifilis | Penisilin G kristal 18–24 juta IU/hari IV 10–14 hari | Seftriakson 2 g 10–14 hari |
| Ibu hamil | Benzatin penisilin sesuai stadium — satu-satunya terapi yang mencegah sifilis kongenital | Desensitisasi |
> Pemantauan: VDRL/RPR 6, 12, 24 bulan; keberhasilan = titer turun ≥ 4× (2 pengenceran).`;

// ================================================================== GIGI & MULUT
const GIGI = `## Nyeri gigi — pendekatan dokter umum
| Kondisi | Ciri | Tata laksana di FKTP |
| Pulpitis reversibel | Ngilu singkat terhadap dingin/manis, hilang < 10 detik | Analgesik, rujuk dokter gigi untuk tambal |
| Pulpitis ireversibel | Nyeri spontan, berdenyut, memanjang, memburuk malam/berbaring | Analgesik adekuat; antibiotik TIDAK membantu; rujuk perawatan saluran akar/ekstraksi |
| Nekrosis pulpa / abses periapikal | Gigi berubah warna, nyeri ketuk, bengkak gusi | Insisi drainase bila fluktuasi, antibiotik bila ada tanda sistemik/menyebar, rujuk |
| Perikoronitis | Gusi bengkak di atas gigi bungsu yang erupsi sebagian, trismus | Irigasi klorheksidin, analgesik, metronidazol bila sistemik |
| Dry socket (alveolar osteitis) | Nyeri hebat hari ke-2–4 pasca cabut, soket kosong | Irigasi lembut, pasta pembalut alveolar, analgesik; bukan antibiotik |
## Dosis analgesik & antibiotik gigi (dewasa)
| Obat | Dosis |
| Ibuprofen | 400–600 mg tiap 6–8 jam (paling efektif untuk nyeri gigi; ± parasetamol) |
| Parasetamol | 1 g tiap 6 jam (maks 4 g/hari) |
| Amoksisilin | 500 mg tiap 8 jam 5 hari |
| Metronidazol | 500 mg tiap 8 jam 5 hari (+ amoksisilin pada infeksi berat) |
| Klindamisin (alergi penisilin) | 300 mg tiap 6–8 jam 5 hari |
> Anak: amoksisilin 25 mg/kg 2×/hari; ibuprofen 10 mg/kg tiap 6–8 jam.
!! Rujuk segera ke IGD/bedah mulut :: Bengkak dasar mulut/leher (angina Ludwig), trismus berat, sulit menelan/bernapas, bengkak periorbita, demam tinggi — risiko obstruksi jalan napas & mediastinitis.
## Kondisi mulut lain
| Kondisi | Tata laksana |
| Stomatitis aftosa | Obat kumur klorheksidin, triamsinolon oral paste; ulkus > 2 minggu → biopsi (keganasan) |
| Kandidiasis oral | Nistatin suspensi 4 × 1–2 mL (tahan di mulut) 7–14 hari; cari imunokompromais/HIV |
| Gingivitis | Edukasi sikat gigi 2× sehari & benang gigi, skaling |
| Gigi avulsi (copot karena trauma) | Pegang mahkota, bilas tanpa menggosok akar, tanam kembali segera atau simpan di susu/saliva; ke dokter gigi < 60 menit |
## Pencabutan gigi pada pasien dengan penyakit sistemik
- Antikoagulan: umumnya tidak perlu dihentikan untuk pencabutan sederhana (INR < 3,5), tekan + asam traneksamat kumur
- Hipertensi: tunda bila TD ≥ 180/110
- DM: kontrol gula darah; risiko infeksi
- Profilaksis endokarditis (amoksisilin 2 g 30–60 menit sebelumnya) hanya untuk katup prostetik, riwayat endokarditis, PJB sianotik tertentu`;

// ================================================================== RADIOLOGI
const NS = "http://www.w3.org/2000/svg";
function sv(p: Element, tag: string, a: Record<string, string | number>): SVGElement { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); p.appendChild(e); return e as SVGElement; }
function ctHead(host: HTMLElement, kind: string) {
	const s = sv(host, "svg", { viewBox: "0 0 220 240", class: "mp-rad-svg" });
	sv(s, "rect", { x: 0, y: 0, width: 220, height: 240, fill: "#000" });
	sv(s, "ellipse", { cx: 110, cy: 120, rx: 86, ry: 104, fill: "#e5e5e5" });
	sv(s, "ellipse", { cx: 110, cy: 120, rx: 78, ry: 96, fill: "#6b6b6b" });
	sv(s, "path", { d: "M110 30 L110 210", stroke: "#4a4a4a", "stroke-width": 2 });
	for (const sx of [-1, 1]) { sv(s, "path", { d: `M${110 + sx * 6} 95 q${sx * 16} 6 ${sx * 14} 30 q${-sx * 6} 8 ${-sx * 12} 2 Z`, fill: "#1a1a1a" }); sv(s, "ellipse", { cx: 110 + sx * 38, cy: 125, rx: 22, ry: 34, fill: "#777" }); }
	if (kind === "infark") sv(s, "path", { d: "M135 70 Q186 90 184 150 Q170 170 140 160 Q150 120 135 70 Z", fill: "#4d4d4d" });
	if (kind === "ich") sv(s, "ellipse", { cx: 148, cy: 118, rx: 16, ry: 20, fill: "#f5f5f5" });
	if (kind === "edh") sv(s, "path", { d: "M175 70 Q198 120 175 170 Q160 120 175 70 Z", fill: "#f0f0f0" });
	if (kind === "sdh") sv(s, "path", { d: "M160 40 Q205 120 160 205 Q182 120 160 40 Z", fill: "#dcdcdc" });
	if (kind === "sah") { sv(s, "path", { d: "M90 150 Q110 140 130 150 Q120 165 110 170 Q100 165 90 150 Z", fill: "#f0f0f0" }); sv(s, "path", { d: "M72 120 q-6 20 6 36 M148 120 q6 20 -6 36", stroke: "#f0f0f0", "stroke-width": 4, fill: "none" }); }
	if (kind === "normal" || kind === "sah" || kind === "infark") return s;
	if (kind !== "edh" && kind !== "ich" && kind !== "sdh") return s;
	sv(s, "path", { d: "M110 30 Q102 120 104 210", stroke: "#cfcfcf", "stroke-width": 1.5, fill: "none", "stroke-dasharray": "3 3" });
	return s;
}
function bno(host: HTMLElement, kind: string) {
	const s = sv(host, "svg", { viewBox: "0 0 220 240", class: "mp-rad-svg" });
	sv(s, "rect", { x: 0, y: 0, width: 220, height: 240, fill: "#0b0b0b" });
	sv(s, "path", { d: "M40 20 Q110 0 180 20 L190 230 L30 230 Z", fill: "#6e6e6e" });
	sv(s, "rect", { x: 104, y: 20, width: 12, height: 190, fill: "#d8d8d8" });
	for (let i = 0; i < 5; i++) sv(s, "rect", { x: 100, y: 110 + i * 22, width: 20, height: 16, rx: 3, fill: "#cfcfcf" });
	sv(s, "path", { d: "M40 220 Q110 180 180 220", stroke: "#d0d0d0", "stroke-width": 8, fill: "none" });
	if (kind === "normal") { sv(s, "path", { d: "M55 70 Q60 40 110 45 Q165 40 168 70 L170 150", stroke: "#222", "stroke-width": 10, fill: "none", opacity: 0.7 }); sv(s, "circle", { cx: 70, cy: 150, r: 8, fill: "#222", opacity: 0.6 }); }
	if (kind === "ileus") { for (let k = 0; k < 4; k++) { const y = 70 + k * 30, x = 60 + (k % 2) * 40; sv(s, "path", { d: `M${x} ${y} h70 v22 h-70 Z`, fill: "#202020" }); sv(s, "line", { x1: x, x2: x + 70, y1: y + 12, y2: y + 12, stroke: "#9a9a9a", "stroke-width": 2 }); for (let j = 0; j < 6; j++) sv(s, "line", { x1: x + 8 + j * 11, x2: x + 8 + j * 11, y1: y, y2: y + 12, stroke: "#5a5a5a", "stroke-width": 1.5 }); } }
	if (kind === "pneumo") { sv(s, "path", { d: "M45 25 Q80 10 100 22 Q80 36 45 34 Z", fill: "#111" }); sv(s, "path", { d: "M125 22 Q150 8 178 25 Q150 34 125 30 Z", fill: "#111" }); sv(s, "path", { d: "M40 34 Q80 40 100 26 M120 30 Q150 38 182 30", stroke: "#e0e0e0", "stroke-width": 3, fill: "none" }); }
	return s;
}
const RCASES: { img: "ct" | "bno"; k: string; t: string; dx: string; opts: string[]; why: string }[] = [
	{ img: "ct", k: "normal", t: "Laki-laki 30 th, nyeri kepala tegang 2 minggu, neurologis normal", dx: "CT kepala normal", opts: ["CT kepala normal", "Infark MCA", "Perdarahan intraserebral", "Hematoma epidural"], why: "Garis tengah lurus, ventrikel simetris, diferensiasi substansia grisea–alba baik." },
	{ img: "ct", k: "infark", t: "Perempuan 68 th, hemiparesis kiri 10 jam", dx: "Infark MCA kanan", opts: ["Infark MCA kanan", "Hematoma subdural", "Abses", "Perdarahan subaraknoid"], why: "Area hipodens berbentuk baji di teritori MCA kanan; pada < 6 jam CT sering masih normal (tanda dini: hiperdens MCA, hilang insular ribbon)." },
	{ img: "ct", k: "ich", t: "Laki-laki 60 th hipertensi, mendadak hemiparesis kiri & muntah", dx: "Perdarahan intraserebral", opts: ["Perdarahan intraserebral", "Infark lakunar", "Tumor otak", "Hematoma epidural"], why: "Hiperdens bulat di ganglia basalis/talamus — lokasi khas perdarahan hipertensif. Kontraindikasi trombolisis." },
	{ img: "ct", k: "edh", t: "Remaja 17 th, jatuh dari motor, sempat sadar lalu menurun (lucid interval)", dx: "Hematoma epidural", opts: ["Hematoma epidural", "Hematoma subdural", "Kontusio", "Perdarahan subaraknoid"], why: "Hiperdens bikonveks (lensa), tidak melewati sutura — biasanya robekan a. meningea media dengan fraktur temporal. Kraniotomi segera." },
	{ img: "ct", k: "sdh", t: "Laki-laki 78 th, pemakai antikoagulan, bingung 2 minggu setelah jatuh ringan", dx: "Hematoma subdural", opts: ["Hematoma subdural", "Hematoma epidural", "Atrofi serebri", "Infark MCA"], why: "Bulan sabit melewati sutura mengikuti kontur hemisfer (vena penghubung). Kronik: isodens/hipodens." },
	{ img: "ct", k: "sah", t: "Perempuan 45 th, nyeri kepala terberat seumur hidup mendadak saat mengejan", dx: "Perdarahan subaraknoid", opts: ["Perdarahan subaraknoid", "Migren", "Meningitis", "Perdarahan intraserebral"], why: "Hiperdens di sisterna basal & fisura Sylvii — curiga aneurisma pecah. CT negatif dalam 6 jam pertama hampir menyingkirkan; > 6 jam pertimbangkan pungsi lumbal (xantokromia)." },
	{ img: "bno", k: "normal", t: "Pemeriksaan pra-operasi, tanpa keluhan perut", dx: "BNO normal", opts: ["BNO normal", "Ileus obstruktif", "Pneumoperitoneum", "Batu ginjal"], why: "Udara usus besar di tepi abdomen, tidak ada dilatasi usus halus." },
	{ img: "bno", k: "ileus", t: "Laki-laki 50 th riwayat operasi perut, muntah, distensi, tidak flatus 2 hari (foto tegak)", dx: "Ileus obstruktif usus halus", opts: ["Ileus obstruktif usus halus", "Ileus paralitik", "Volvulus sigmoid", "BNO normal"], why: "Dilatasi usus halus di tengah (> 3 cm) dengan valvula konniventes melintang, air-fluid level bertingkat (step ladder). Penyebab tersering: adhesi." },
	{ img: "bno", k: "pneumo", t: "Perempuan 40 th riwayat konsumsi OAINS, nyeri perut mendadak seluruh lapangan, defans (foto toraks tegak)", dx: "Pneumoperitoneum (perforasi organ berongga)", opts: ["Pneumoperitoneum (perforasi organ berongga)", "Ileus paralitik", "Pneumonia lobus bawah", "Kolelitiasis"], why: "Udara bebas di bawah diafragma (bulan sabit hitam). Curiga perforasi ulkus peptik → puasa, NGT, antibiotik, konsul bedah segera." },
];
function radio(hub: HubView, el: HTMLElement) {
	const s = store<{ i: number; score: number; n: number }>(hub, "radio", () => ({ i: 0, score: 0, n: 0 }));
	const C = RCASES[s.i % RCASES.length];
	const c = card(el, { title: `Kasus ${s.i % RCASES.length + 1}/${RCASES.length} — ${C.img === "ct" ? "CT kepala non-kontras" : "Foto polos abdomen / toraks tegak"}`, icon: "scan", sub: `Skor ${s.score}/${s.n}` });
	c.createDiv({ cls: "mp-ref-p", text: C.t });
	const img = c.createDiv("mp-rad-img"); if (C.img === "ct") ctHead(img, C.k); else bno(img, C.k);
	const ch = c.createDiv("mp-ref-opts"); const fb = c.createDiv();
	for (const o of [...C.opts].sort()) { const b = ch.createEl("button", { cls: "mp-ref-opt", text: o }); b.onclick = () => { const ok = o === C.dx; s.n++; if (ok) s.score++; hub.plugin.requestSave(); play(ok ? "correct" : "wrong"); fb.empty(); alertBox(fb, ok ? "green" : "red", ok ? "Tepat" : `Jawaban: ${C.dx}`, C.why); ch.querySelectorAll("button").forEach((x) => ((x as HTMLButtonElement).disabled = true)); const nx = fb.createEl("button", { cls: "mp-ts-key is-orange", text: "KASUS BERIKUTNYA" }); nx.onclick = () => { s.i++; hub.plugin.requestSave(); hub.renderPage(); }; }; }
	md(el, `> Gambar adalah ilustrasi skematis untuk melatih pola, bukan citra pasien. Selalu baca citra asli dengan jendela yang sesuai (otak, tulang, subdural).
## Sistematika baca CT kepala — "Blood Can Be Very Bad"
1. Blood (darah) :: Hiperdens akut: epidural (bikonveks), subdural (bulan sabit), subaraknoid (sisterna/sulkus), intraserebral, intraventrikular.
2. Cisterns (sisterna) :: Sisterna basal & perimesensefalik terbuka? Hilang = herniasi/edema.
3. Brain (parenkim) :: Simetri, diferensiasi grisea–alba, hipodens (infark/edema), massa, pergeseran garis tengah (> 5 mm bermakna).
4. Ventricles (ventrikel) :: Ukuran (hidrosefalus), kompresi, darah.
5. Bone (tulang) :: Jendela tulang: fraktur, pneumosefalus, sinus berisi cairan (fraktur basis kranii).
## ASPECTS — stroke iskemik hiperakut (sirkulasi a. serebri media)
- Mulai dari 10, kurangi 1 untuk setiap regio dengan perubahan iskemik dini (hipodensitas, hilang diferensiasi grisea–alba, efek massa)
- Setinggi ganglia basalis: C (kaudatus), L (lentiformis), IC (kapsula interna), I (insula), M1, M2, M3 (korteks ACM anterior, lateral, posterior)
- Setinggi supraganglionik: M4, M5, M6
| ASPECTS | Makna |
| 10 | Normal |
| 8–10 | Infark kecil — kandidat trombolisis/trombektomi bila memenuhi syarat waktu |
| 6–7 | Infark sedang — trombektomi masih dipertimbangkan |
| ≤ 5 | Infark luas — prognosis buruk, risiko perdarahan meningkat pascareperfusi |
> CT non-kontras pada < 6 jam sering normal; tujuan utama CT awal adalah menyingkirkan perdarahan sebelum trombolisis (door-to-CT < 25 menit).
## Sistematika foto polos abdomen
1. Pola gas usus :: Usus halus normal < 3 cm, kolon < 6 cm, sekum < 9 cm (aturan 3-6-9).
2. Udara bebas :: Di bawah diafragma (foto toraks tegak), Rigler sign (kedua sisi dinding usus terlihat).
3. Kalsifikasi :: Batu ginjal/ureter (sepanjang prosesus transversus), batu empedu (10–15% radioopak), fekalit.
4. Jaringan lunak & tulang :: Bayangan psoas, hepar, lien; vertebra, pelvis.`);
}

export function renderOrtho(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "ortho", icon: "bone", title: "Ortopedi & fraktur", sub: "Ottawa ankle/foot/knee rules, deskripsi & klasifikasi fraktur (Gustilo, Salter-Harris), bidai & gips, sindrom kompartemen", color: "#0369a1", tabs: [["ottawa", "Ottawa rules", "check-square", ottawa], ["fraktur", "Fraktur", "bone", FRAKTUR], ["bidai", "Bidai & gips", "bandage", BIDAI]] }); }
export function renderNeonat(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "neonat", icon: "baby", title: "Neonatologi", sub: "Ambang fototerapi bilirubin, Kramer, cairan & GIR neonatus, BBLR & metode kanguru, timer resusitasi neonatus", color: "#db2777", tabs: [["bili", "Bilirubin", "sun", bili], ["cairan", "Cairan & BBLR", "droplets", neoCairan], ["resus", "Resusitasi", "timer", neoResus]] }); }
export function renderEndo(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "endo", icon: "droplet", title: "Endokrin praktis", sub: "Mulai & titrasi insulin, DM saat puasa Ramadan, stress-dose steroid, krisis tiroid (skor Burch-Wartofsky)", color: "#0ea5e9", tabs: [["insulin", "Insulin", "syringe", insulin], ["ramadan", "Puasa Ramadan", "moon", RAMADAN], ["steroid", "Steroid & tiroid", "zap", (h, e) => { md(e, STEROID); scoreCalc(h, e, { id: "bwps", t: "Skor Burch-Wartofsky (krisis tiroid)", items: [["Suhu °C", [["< 37,2", 0], ["37,2–37,7", 5], ["37,8–38,3", 10], ["38,4–38,8", 15], ["38,9–39,4", 20], ["≥ 39,4", 30]]], ["SSP", [["Tidak ada", 0], ["Agitasi ringan", 10], ["Delirium/psikosis/letargi", 20], ["Kejang/koma", 30]]], ["Gastrointestinal-hepatik", [["Tidak ada", 0], ["Diare, mual, muntah, nyeri perut", 10], ["Ikterus tanpa penyebab lain", 20]]], ["Nadi x/mnt", [["< 100", 0], ["100–109", 5], ["110–119", 10], ["120–129", 15], ["130–139", 20], ["≥ 140", 25]]], ["Gagal jantung", [["Tidak ada", 0], ["Edema tungkai", 5], ["Ronki basal", 10], ["Edema paru", 15]]], ["Fibrilasi atrium", 10], ["Ada pencetus (infeksi, operasi, iodium)", 10]], bands: [[0, "Krisis tiroid tidak mungkin (< 25)", "green"], [25, "Krisis mengancam (25–44)", "amber", "Pertimbangkan terapi seperti krisis tiroid"], [45, "Krisis tiroid (≥ 45)", "red", "Terapi agresif, rawat ICU"]] }); }]] }); }
export function renderNefro(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "nefro", icon: "filter", title: "Nefrologi", sub: "Stadium AKI KDIGO, FENa/FEUrea, eGFR anak Schwartz, pendekatan prerenal/renal/postrenal, indikasi dialisis darurat", color: "#0f766e", tabs: [["aki", "AKI & eGFR", "activity", aki]] }); }
export function renderHiv(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "hiv", icon: "shield-plus", title: "HIV & IMS", sub: "PEP & PrEP, ARV ibu hamil, profilaksis IO, tata laksana IMS pendekatan sindrom, interpretasi & terapi sifilis", color: "#dc2626", tabs: [["hiv", "HIV", "shield-plus", HIV], ["ims", "IMS & sifilis", "venus-and-mars", IMS]], foot: "Jaga kerahasiaan status HIV/IMS pasien. Ikuti PNPK HIV & Pedoman IMS terbaru." }); }
export function renderGigi(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "gigi", icon: "smile", title: "Gigi & mulut", sub: "Pulpitis, abses, perikoronitis, dry socket, dosis analgesik & antibiotik gigi, tanda bahaya, pencabutan pada penyakit sistemik", color: "#0891b2", tabs: [["gigi", "Gigi & mulut", "smile", GIGI]] }); }
export function renderRadio(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "radio", icon: "scan", title: "Radiologi interaktif", sub: "Sistematika baca CT kepala & foto polos abdomen dengan 9 kasus latihan (stroke, perdarahan, ileus, pneumoperitoneum)", color: "#334155", tabs: [["radio", "Kasus & sistematika", "scan", radio]] }); }
