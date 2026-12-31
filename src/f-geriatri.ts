/**
 * MedPro 1.3 — Geriatri: indeks Barthel (ADL), Abbreviated Mental Test (AMT), skrining risiko jatuh (3 pertanyaan kunci
 * + Timed Up and Go dengan pengukur waktu), dan daftar obat yang sebaiknya dihindari/dipakai hati-hati pada lansia
 * (disusun sendiri dari prinsip peresepan lansia; bukan salinan daftar berlisensi).
 */
import { catatSkor, jawab2, terjawab } from "./ui/jawab";
import type { HubView } from "./hub-view";
import { patientSelect } from "./f-common";
import { alertBox, btn, bullets, card, fmtN, note, pageHead, result, seg, store, table, tabs, ticker, Tone } from "./kit";

export const BARTHEL: [string, [number, string][]][] = [
	["Makan", [[0, "Tidak mampu"], [5, "Perlu bantuan (memotong, mengoles)"], [10, "Mandiri"]]],
	["Mandi", [[0, "Tergantung"], [5, "Mandiri"]]],
	["Berdandan (wajah, rambut, gigi, cukur)", [[0, "Perlu bantuan"], [5, "Mandiri"]]],
	["Berpakaian", [[0, "Tergantung"], [5, "Perlu bantuan sebagian"], [10, "Mandiri (kancing, resleting, tali)"]]],
	["BAB", [[0, "Inkontinen/perlu enema"], [5, "Kadang inkontinen (≤ 1×/minggu)"], [10, "Kontinen"]]],
	["BAK", [[0, "Inkontinen/kateter tanpa mampu merawat"], [5, "Kadang inkontinen (≤ 1×/24 jam)"], [10, "Kontinen"]]],
	["Penggunaan toilet", [[0, "Tergantung"], [5, "Perlu bantuan sebagian"], [10, "Mandiri"]]],
	["Berpindah (tempat tidur ↔ kursi)", [[0, "Tidak mampu, tidak bisa duduk seimbang"], [5, "Bantuan besar (1–2 orang), bisa duduk"], [10, "Bantuan kecil (verbal/fisik)"], [15, "Mandiri"]]],
	["Mobilitas (berjalan di permukaan datar)", [[0, "Tidak mampu / < 50 m"], [5, "Mandiri dengan kursi roda > 50 m"], [10, "Berjalan dengan bantuan 1 orang > 50 m"], [15, "Mandiri (boleh dengan alat bantu) > 50 m"]]],
	["Naik-turun tangga", [[0, "Tidak mampu"], [5, "Perlu bantuan"], [10, "Mandiri"]]],
];
export const barthelCat = (n: number): [string, Tone] => n <= 20 ? ["Ketergantungan total", "red"] : n <= 60 ? ["Ketergantungan berat", "red"] : n <= 90 ? ["Ketergantungan sedang", "amber"] : n < 100 ? ["Ketergantungan ringan", "amber"] : ["Mandiri", "green"];
export const AMT = ["Berapa umur Anda?", "Jam berapa sekarang (perkiraan terdekat)?", "Ingat alamat ini, akan saya tanyakan di akhir: 'Jalan Merdeka 42' (diulang di akhir)", "Tahun berapa sekarang?", "Di mana kita sekarang (nama tempat)?", "Kenali 2 orang (mis. dokter, perawat)", "Tanggal lahir Anda?", "Tahun kemerdekaan Indonesia?", "Siapa nama presiden saat ini?", "Hitung mundur dari 20 ke 1"];
interface GS { b: Record<number, number>; amt: Record<number, boolean>; fall: Record<string, boolean>; tug: number; pid: string }
const gs = (hub: HubView) => store<GS>(hub, "geriatri", () => ({ b: {}, amt: {}, fall: {}, tug: NaN, pid: "" }));
const ui = { tab: "adl", t0: 0 };

export function renderGeriatri(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = gs(hub); const sv = () => hub.plugin.requestSave();
	pageHead(el, { icon: "accessibility", title: "Geriatri", sub: "Indeks Barthel (ADL), Abbreviated Mental Test, skrining risiko jatuh + Timed Up and Go, dan obat yang perlu dihindari pada lansia", color: "#a16207" });
	const pr = el.createDiv("mp-k-row"); patientSelect(pr, hub, s.pid, (v) => { s.pid = v; sv(); });
	tabs(el, [{ id: "adl", label: "Barthel (ADL)", icon: "accessibility" }, { id: "amt", label: "Tes mental singkat", icon: "brain" }, { id: "jatuh", label: "Risiko jatuh", icon: "footprints" }, { id: "obat", label: "Obat pada lansia", icon: "pill" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "adl") {
		const out = el.createDiv();
		const tot = () => BARTHEL.reduce((a, _, i) => a + (s.b[i] ?? 0), 0), K = BARTHEL.map((_, i) => i), jwb = () => terjawab(s.b, K);
		const draw = () => { out.empty(); const n = tot(), j = jwb(), utuh = j === BARTHEL.length, [c, t] = barthelCat(n); result(out, { label: "Indeks Barthel", value: utuh ? `${n}/100` : "-", sub: utuh ? c : `${j} dari ${BARTHEL.length} kegiatan dinilai`, tone: utuh ? t : undefined, big: true }); };
		BARTHEL.forEach(([k, opts], i) => { const c = card(el, { title: k }); seg(c, opts.map(([v, l]) => [String(v), `${l} (${v})`] as [string, string]), s.b[i] === undefined ? "" : String(s.b[i]), (v) => { s.b[i] = +v; sv(); draw(); }, ""); });
		el.appendChild(out); draw();
		catatSkor(hub, el, { pid: () => s.pid, n: jwb, dari: BARTHEL.length, teks: () => { const n = tot(), ada = BARTHEL.map(([k], i) => (s.b[i] === undefined ? "" : `${k}: ${s.b[i]}`)).filter(Boolean).join(", "); return jwb() === BARTHEL.length ? `Indeks Barthel ${n}/100 (${barthelCat(n)[0]}). ${ada}.` : `Indeks Barthel. ${ada}.`; } });
	} else if (ui.tab === "amt") {
		const out = el.createDiv();
		const K = AMT.map((_, i) => i), bnr = () => K.filter((i) => s.amt[i] === true).length, jwb = () => terjawab(s.amt, K);
		const draw = () => { out.empty(); const n = bnr(), utuh = jwb() === AMT.length; result(out, { label: "AMT (benar)", value: jwb() ? `${n}/10` : "-", sub: !utuh ? `${jwb()} dari 10 pertanyaan dinilai` : n < 8 ? "< 8: curiga gangguan kognitif (delirium/demensia) — nilai lebih lanjut" : "≥ 8: normal", tone: !utuh ? undefined : n < 7 ? "red" : n < 8 ? "amber" : "green", big: true }); if (utuh && n < 8) bullets(out, ["Bedakan DELIRIUM (onset akut, fluktuatif, gangguan atensi — cari infeksi, obat, dehidrasi, retensi urin, hipoglikemia) dari demensia (progresif bulan–tahun).", "Periksa penglihatan/pendengaran & tingkat pendidikan sebelum menyimpulkan."]); };
		const c = card(el, { title: "Tandai jawaban pasien", icon: "brain" });
		AMT.forEach((q, i) => jawab2(c, { no: i + 1, q, v: s.amt[i], ya: "Benar", tidak: "Salah", on: (v) => { if (v === undefined) delete s.amt[i]; else s.amt[i] = v; sv(); draw(); } }));
		el.appendChild(out); draw();
		catatSkor(hub, el, { pid: () => s.pid, n: jwb, dari: AMT.length, teks: () => `Abbreviated Mental Test: benar ${bnr()} dari ${jwb()} pertanyaan yang dinilai.` });
	} else if (ui.tab === "jatuh") {
		const Q: [string, string][] = [["fell", "Pernah jatuh dalam 1 tahun terakhir?"], ["unsteady", "Merasa tidak stabil saat berdiri atau berjalan?"], ["worry", "Khawatir akan jatuh?"]];
		const c = card(el, { title: "3 pertanyaan kunci", icon: "footprints" });
		for (const [k, q] of Q) jawab2(c, { q, v: s.fall[k], on: (v) => { if (v === undefined) delete s.fall[k]; else s.fall[k] = v; sv(); hub.renderPage(); } });
		const t = card(el, { title: "Timed Up and Go (TUG)", icon: "timer", sub: "Berdiri dari kursi, jalan 3 m, berbalik, kembali, duduk" });
		const disp = t.createDiv({ cls: "mp-laut-timer", text: isFinite(s.tug) ? `${fmtN(s.tug, 1)} detik` : "0,0" });
		ticker(disp, 100, () => { if (ui.t0) disp.setText(`${fmtN((Date.now() - ui.t0) / 1000, 1)}`); });
		const r = t.createDiv("mp-k-row");
		btn(r, ui.t0 ? "Selesai" : "Mulai", ui.t0 ? "square" : "play", () => { if (ui.t0) { s.tug = (Date.now() - ui.t0) / 1000; ui.t0 = 0; sv(); } else ui.t0 = Date.now(); hub.renderPage(); }, "primary");
		const any = Q.some(([k]) => s.fall[k]); const slow = isFinite(s.tug) && s.tug >= 12, jwb = () => terjawab(s.fall, Q.map(([k]) => k));
		if (!any && !slow && (jwb() < Q.length || !isFinite(s.tug))) note(el, `Belum bisa disimpulkan: ${jwb()} dari ${Q.length} pertanyaan dijawab${isFinite(s.tug) ? "" : ", TUG belum diukur"}.`, "amber"); else alertBox(el, any || slow ? (s.fall.fell && slow ? "red" : "amber") : "green", any || slow ? "Risiko jatuh meningkat" : "Risiko jatuh rendah", any || slow ? [slow ? `TUG ${fmtN(s.tug, 1)} detik (≥ 12 detik = risiko jatuh)` : "", "Tinjau obat (sedatif, antihipertensi, hipoglikemik), cek hipotensi ortostatik, visus, kaki & alas kaki.", "Latihan kekuatan & keseimbangan; vitamin D bila defisiensi; modifikasi rumah (pencahayaan, pegangan, lantai tidak licin).", s.fall.fell ? "Riwayat jatuh: tanyakan cedera, pingsan (sinkop), frekuensi; pertimbangkan osteoporosis." : ""].filter(Boolean) : ["Edukasi pencegahan, ulang skrining tiap tahun."]);
		catatSkor(hub, el, { pid: () => s.pid, n: () => jwb() + (isFinite(s.tug) ? 1 : 0), dari: Q.length + 1, gaya: "soft", teks: () => `Skrining jatuh: ${Q.map(([k, q]) => `${q} ${s.fall[k] === undefined ? "belum ditanyakan" : s.fall[k] ? "ya" : "tidak"}`).join("; ")}. TUG ${isFinite(s.tug) ? fmtN(s.tug, 1) + " detik" : "belum diukur"}.` });
	} else {
		note(el, "Prinsip: mulai dosis rendah, naikkan perlahan; hitung ulang CrCl; kurangi jumlah obat (deprescribing); perhatikan efek antikolinergik & sedatif kumulatif.", "blue");
		table(card(el, { title: "Hindari atau pakai sangat hati-hati", icon: "triangle-alert" }), ["Obat/golongan", "Masalah pada lansia", "Alternatif"], [
			["Antihistamin generasi 1 (CTM, difenhidramin, prometazin)", "Antikolinergik: bingung, retensi urin, konstipasi, jatuh", "Setirizin/loratadin"],
			["Benzodiazepin (diazepam, alprazolam), obat tidur Z", "Sedasi, delirium, jatuh & fraktur", "Higiene tidur; terapi penyebab"],
			["Amitriptilin & antidepresan trisiklik", "Antikolinergik, hipotensi ortostatik, aritmia", "SSRI (sertralin) dosis rendah"],
			["Glibenklamid", "Hipoglikemia berkepanjangan", "Metformin (sesuaikan ginjal), gliklazid, DPP-4i"],
			["OAINS jangka panjang (ibuprofen, natrium diklofenak, piroksikam)", "Perdarahan saluran cerna, gangguan ginjal, gagal jantung, hipertensi", "Parasetamol; topikal; durasi sesingkat mungkin + PPI"],
			["Metoklopramid", "Efek ekstrapiramidal, parkinsonisme", "Domperidon (hati-hati QT) atau cari penyebab"],
			["Nifedipin kerja cepat", "Hipotensi mendadak, iskemia", "Amlodipin"],
			["Digoksin > 0,125 mg/hari", "Toksisitas (ginjal menurun)", "Dosis rendah + kadar; kendali laju dengan beta-bloker"],
			["Antipsikotik untuk gangguan perilaku demensia", "Stroke, kematian, jatuh", "Pendekatan non-obat dulu; dosis terendah & singkat"],
			["PPI > 8 minggu tanpa indikasi", "Fraktur, C. difficile, defisiensi B12/Mg", "Hentikan bertahap bila tidak ada indikasi"],
			["Tramadol/opioid", "Delirium, konstipasi, hiponatremia, jatuh", "Dosis rendah, laksatif profilaksis"],
		]);
		alertBox(el, "amber", "Kaskade peresepan", ["Efek samping obat diobati dengan obat baru (mis. edema karena amlodipin → furosemid). Selalu tanyakan: apakah keluhan baru ini efek obat?"]);
	}
}
