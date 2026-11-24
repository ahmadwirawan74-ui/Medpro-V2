/**
 * MedPro 2.1 — Demam tifoid (Salmonella enterica serovar Typhi/Paratyphi).
 * Rujukan: KMK RI No. 364/MENKES/SK/V/2006 Pedoman Pengendalian Demam Tifoid; PPK IDI di FKTP (Permenkes 5/2014);
 * IDAI Rekomendasi Tata Laksana Demam Tifoid pada Anak (2023 update); WHO Typhoid fever: background document (2018) &
 * WHO Model List/AWaRe antibiotic book (2022); Parry CM et al. Lancet 2019 (azitromisin & resistansi kuinolon).
 */
import type { HubView } from "./hub-view";
import { alertBox, bullets, card, fmtN, grid, note, result, steps, table } from "./kit";

interface TS { w: number; ageY: number }
const cap = (x: number, m: number) => Math.min(x, m);

export function tifoid(hub: HubView, el: HTMLElement, s: TS) {
	const anak = s.ageY < 18; const w = s.w;
	const g = grid(el, 280);
	const e = card(g, { title: "Etiologi & patofisiologi", icon: "microscope" });
	bullets(e, ["Salmonella Typhi (dan Paratyphi A/B/C) — basil Gram negatif, menular fekal–oral lewat makanan/air tercemar; inkubasi 7–14 hari (3–60)", "Menembus mukosa usus halus → plak Peyer & kelenjar mesenterika → bakteremia primer → berkembang di hati, limpa, sumsum tulang → bakteremia sekunder (gejala klinis)", "Peradangan & nekrosis plak Peyer di ileum terminal → risiko perdarahan & perforasi usus pada minggu ke-3", "Pembawa kronik: kuman menetap di kandung empedu > 1 tahun (sumber penularan)"]);
	const m = card(g, { title: "Gejala per minggu", icon: "calendar" });
	table(m, ["Minggu", "Gambaran klinis"], [["1", "Demam naik bertahap (step ladder), lebih tinggi sore–malam; nyeri kepala, malaise, mialgia, mual, nyeri perut, konstipasi (dewasa) atau diare (anak); bradikardia relatif"], ["2", "Demam tinggi menetap; lidah kotor (tepi & ujung hiperemis, tremor), hepatosplenomegali, meteorisme, roseola (jarang di kulit gelap), gangguan kesadaran ringan (apatis)"], ["3", "Bila tidak diobati: komplikasi — perdarahan saluran cerna, perforasi usus (nyeri perut hebat mendadak, defans), ensefalopati tifoid, syok, miokarditis"], ["4", "Masa penyembuhan; relaps 5–10%"]]);
	const p = card(el, { title: "Pemeriksaan penunjang", icon: "flask-conical" });
	table(p, ["Pemeriksaan", "Kapan", "Interpretasi"], [["Kultur darah", "Minggu 1 (sensitivitas 40–80%, turun setelah antibiotik)", "Baku emas; ambil 10–15 mL (dewasa), 2–4 mL (anak) sebelum antibiotik"], ["Kultur sumsum tulang", "Kapan saja", "Paling sensitif (80–95%) — jarang dikerjakan"], ["Kultur feses/urin", "Minggu 2–3", "Mendukung; deteksi pembawa"], ["Tubex TF (IgM anti-O9)", "Hari ke-4–5 demam", "Skor ≥ 4 positif, 3 meragukan (ulang), ≤ 2 negatif; lebih spesifik dari Widal"], ["IgM Typhidot / ELISA", "Hari ke-4 dst.", "Mendukung diagnosis akut"], ["Widal", "Setelah minggu 1", "Tidak dianjurkan sebagai dasar tunggal: titer tunggal sulit ditafsirkan di daerah endemis; bermakna bila kenaikan titer O ≥ 4× dalam 1–2 minggu"], ["Darah rutin", "—", "Leukopenia/normal, limfositosis relatif, aneosinofilia, trombositopenia ringan; SGOT/SGPT dapat naik"]]);
	note(el, "Diagnosis klinis (FKTP): demam ≥ 7 hari dengan gejala saluran cerna dan/atau gangguan kesadaran, ditunjang Tubex/IgM. Kasus konfirmasi: kultur positif.", "slate");
	const t = card(el, { title: anak ? `Antibiotik anak — BB ${fmtN(w)} kg` : "Antibiotik dewasa", icon: "pill", tone: "green", sub: anak ? "IDAI 2023 · dosis dihitung dari BB, dibatasi dosis dewasa" : "KMK 364/2006 · PPK IDI · WHO 2018" });
	if (anak) {
		const r = grid(t, 210);
		result(r, { label: "Kloramfenikol (lini 1)", value: `${fmtN(cap(25 * w, 500), 0)} mg`, unit: "4x sehari", sub: `50–100 mg/kg/hari dibagi 4 (maks 2 g/hari) · 10–14 hari (atau 5–7 hari bebas demam)`, tone: "green" });
		result(r, { label: "Amoksisilin", value: `${fmtN(cap(33 * w, 1000), 0)} mg`, unit: "3x sehari", sub: "100 mg/kg/hari dibagi 3 (maks 3 g/hari) · 10 hari" });
		result(r, { label: "Kotrimoksazol", value: `${fmtN(cap(4 * w, 160), 0)} mg TMP`, unit: "2x sehari", sub: "8 mg TMP/kg/hari dibagi 2 · 10 hari" });
		result(r, { label: "Seftriakson (berat/rawat inap)", value: `${fmtN(cap(80 * w, 2000), 0)} mg`, unit: "IV 1x sehari", sub: "50–80 mg/kg/hari (maks 2 g) · 5–7 hari (10–14 hari bila komplikasi)", tone: "blue" });
		result(r, { label: "Sefiksim (oral)", value: `${fmtN(cap(7.5 * w, 200), 0)} mg`, unit: "2x sehari", sub: "15–20 mg/kg/hari dibagi 2 (maks 400 mg/hari) · 7–14 hari" });
		result(r, { label: "Azitromisin (MDR/resisten kuinolon)", value: `${fmtN(cap(20 * w, 1000), 0)} mg`, unit: "1x sehari", sub: "10–20 mg/kg/hari (maks 1 g) · 7 hari" });
	} else {
		table(t, ["Obat", "Dosis", "Lama", "Catatan"], [["Kloramfenikol", "500 mg 4x sehari", "14 hari (atau 7 hari bebas demam)", "Lini 1 di Indonesia; pantau leukosit (depresi sumsum tulang)"], ["Tiamfenikol", "500 mg 4x sehari", "14 hari", "Lebih jarang depresi sumsum tulang"], ["Siprofloksasin", "500 mg 2x sehari", "7–10 hari", "Resistansi kuinolon makin sering di Asia — pilih bila pola lokal masih sensitif; hindari pada hamil"], ["Levofloksasin", "500 mg 1x sehari", "7 hari", "Sama dengan siprofloksasin"], ["Sefiksim", "200 mg 2x sehari", "10–14 hari", "Alternatif oral"], ["Azitromisin", "1 g hari 1 lalu 500 mg 1x sehari (atau 500 mg 1x)", "7 hari", "Pilihan untuk MDR & resisten kuinolon"], ["Seftriakson", "2 g IV 1x sehari (dapat 2x1 g)", "7–14 hari", "Kasus berat/komplikasi/rawat inap"]]);
		alertBox(el, "amber", "Kehamilan", ["Pilihan: seftriakson atau azitromisin; amoksisilin bila sensitif", "Hindari kloramfenikol (aterm: gray baby syndrome) & kuinolon"]);
	}
	const k = card(el, { title: "Tifoid berat & komplikasi", icon: "alert-triangle", tone: "red" });
	steps(k, [{ t: "Tanda bahaya → rujuk/rawat inap", d: "Penurunan kesadaran, syok, perdarahan saluran cerna (melena/hematokezia), nyeri perut hebat & defans (perforasi), muntah terus-menerus, demam > 7 hari tanpa respons 3–5 hari antibiotik.", tone: "red" }, { t: "Ensefalopati / syok tifoid", d: `Deksametason 3 mg/kg IV dalam 30 menit (${fmtN(3 * w, 0)} mg), lalu 1 mg/kg tiap 6 jam × 8 dosis (${fmtN(w, 0)} mg) + seftriakson.`, tone: "amber" }, { t: "Perforasi usus", d: "Puasa, NGT, cairan IV, antibiotik spektrum luas + metronidazol, konsultasi bedah segera (laparotomi)." }]);
	const s2 = card(el, { title: "Tata laksana umum & pencegahan", icon: "home" });
	bullets(s2, ["Tirah baring sampai bebas demam; mobilisasi bertahap", "Diet lunak rendah serat (bubur/nasi tim), cukup cairan; tidak perlu puasa", "Antipiretik: parasetamol (hindari OAINS — risiko perdarahan)", "Cuci tangan pakai sabun, air minum dimasak, makanan matang; jamban sehat", "Vaksin tifoid konjugat (TCV) dosis tunggal mulai usia 6 bulan; polisakarida Vi ≥ 2 tahun, ulang tiap 3 tahun", "Kontrol pembawa (pengolah makanan): kultur feses 3 kali setelah terapi"]);
}
