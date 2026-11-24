/**
 * MedPro 1.3 — Skrining kesehatan jiwa di layanan primer: SRQ-20 (WHO; dipakai Kemenkes), PHQ-9, GAD-7 (domain publik),
 * penilaian risiko bunuh diri, dan panduan psikofarmaka dasar (mengacu mhGAP Intervention Guide WHO & PPK Kemenkes).
 * Terjemahan butir ditulis sendiri.
 */
import type { HubView } from "./hub-view";
import { addCpptNote, patientSelect } from "./f-common";
import { alertBox, btn, bullets, card, fmtN, meter, note, pageHead, result, seg, store, table, tabs, Tone } from "./kit";

export const SRQ = ["Sering sakit kepala?", "Nafsu makan berkurang?", "Sulit tidur?", "Mudah merasa takut?", "Tangan gemetar?", "Merasa cemas, tegang, atau khawatir?", "Pencernaan terganggu?", "Sulit berpikir jernih?", "Merasa tidak bahagia?", "Lebih sering menangis?", "Sulit menikmati kegiatan sehari-hari?", "Sulit mengambil keputusan?", "Pekerjaan sehari-hari terganggu?", "Merasa tidak mampu berperan dalam hidup?", "Kehilangan minat pada banyak hal?", "Merasa tidak berharga?", "Pernah terpikir mengakhiri hidup?", "Merasa lelah sepanjang waktu?", "Rasa tidak enak di perut?", "Mudah lelah?"];
export const PHQ = ["Kurang berminat atau senang melakukan apa pun", "Merasa sedih, murung, atau putus asa", "Sulit tidur, sering terbangun, atau tidur berlebihan", "Merasa lelah atau kurang bertenaga", "Nafsu makan berkurang atau makan berlebihan", "Merasa buruk tentang diri sendiri, gagal, atau mengecewakan keluarga", "Sulit berkonsentrasi (membaca, menonton TV)", "Bergerak/bicara sangat lambat, atau sebaliknya gelisah sampai sulit diam", "Berpikir lebih baik mati atau ingin menyakiti diri sendiri"];
export const GAD = ["Merasa gugup, cemas, atau tegang", "Tidak mampu menghentikan atau mengendalikan rasa khawatir", "Terlalu mengkhawatirkan berbagai hal", "Sulit untuk rileks", "Sangat gelisah sampai sulit duduk diam", "Mudah kesal atau tersinggung", "Merasa takut seolah sesuatu yang buruk akan terjadi"];
const FREQ: [string, string][] = [["0", "Tidak pernah"], ["1", "Beberapa hari"], ["2", "> separuh hari"], ["3", "Hampir setiap hari"]];
interface JS { srq: Record<number, boolean>; phq: Record<number, number>; gad: Record<number, number>; risk: Record<string, boolean>; pid: string }
const js = (hub: HubView) => store<JS>(hub, "jiwa", () => ({ srq: {}, phq: {}, gad: {}, risk: {}, pid: "" }));
const ui = { tab: "srq" };

export const phqCat = (n: number): [string, Tone] => n >= 20 ? ["Depresi berat", "red"] : n >= 15 ? ["Depresi sedang-berat", "red"] : n >= 10 ? ["Depresi sedang", "amber"] : n >= 5 ? ["Depresi ringan", "amber"] : ["Minimal / tidak ada", "green"];
export const gadCat = (n: number): [string, Tone] => n >= 15 ? ["Ansietas berat", "red"] : n >= 10 ? ["Ansietas sedang", "amber"] : n >= 5 ? ["Ansietas ringan", "amber"] : ["Minimal", "green"];
const RISK: [string, string, number][] = [["idea", "Pikiran ingin mati / bunuh diri saat ini", 1], ["plan", "Punya rencana cara bunuh diri", 2], ["means", "Punya akses ke cara (pestisida, obat, senjata, tali)", 2], ["intent", "Niat kuat / persiapan (menulis pesan, membagikan barang)", 3], ["prev", "Pernah mencoba bunuh diri", 2], ["recent", "Percobaan/melukai diri dalam 1 bulan terakhir", 3], ["psy", "Psikosis, depresi berat, atau gangguan penggunaan zat", 1], ["alone", "Tinggal sendiri / tidak ada dukungan", 1], ["agit", "Sangat gelisah, putus asa, atau impulsif", 1]];

export function renderJiwa(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = js(hub);
	pageHead(el, { icon: "brain-circuit", title: "Skrining kesehatan jiwa", sub: "SRQ-20, PHQ-9 (depresi), GAD-7 (ansietas), penilaian risiko bunuh diri, dan psikofarmaka dasar untuk layanan primer", color: "#7c3aed" });
	const pr = el.createDiv("mp-k-row"); patientSelect(pr, hub, s.pid, (v) => { s.pid = v; hub.plugin.requestSave(); });
	tabs(el, [{ id: "srq", label: "SRQ-20", icon: "list-checks" }, { id: "phq", label: "PHQ-9", icon: "cloud-rain" }, { id: "gad", label: "GAD-7", icon: "activity" }, { id: "risk", label: "Risiko bunuh diri", icon: "shield-alert" }, { id: "obat", label: "Psikofarmaka", icon: "pill" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	const sv = () => hub.plugin.requestSave();
	if (ui.tab === "srq") {
		const n = Object.values(s.srq).filter(Boolean).length;
		const out = el.createDiv();
		const draw = () => { out.empty(); const k = Object.values(s.srq).filter(Boolean).length; const pos = k >= 6; result(out, { label: "Skor SRQ-20 (30 hari terakhir)", value: `${k}/20`, sub: pos ? "≥ 6: kemungkinan gangguan mental emosional — lanjutkan penilaian klinis (PHQ-9/GAD-7, wawancara)" : "< 6: kemungkinan kecil gangguan mental emosional", tone: pos ? "amber" : "green", big: true }); if (s.srq[16]) alertBox(out, "red", "Butir 17 positif (pikiran mengakhiri hidup)", ["Lakukan penilaian risiko bunuh diri SEKARANG (tab Risiko bunuh diri)."]); };
		const c = card(el, { title: "Dalam 30 hari terakhir, apakah Anda…", icon: "list-checks" });
		SRQ.forEach((q, i) => { const b = c.createEl("button", { cls: "mp-yn" + (s.srq[i] ? " is-on" : "") }); b.createSpan({ cls: "mp-yn-n", text: String(i + 1) }); b.createSpan({ cls: "mp-grow", text: q }); b.createSpan({ cls: "mp-yn-v", text: s.srq[i] ? "Ya" : "Tidak" }); b.onclick = () => { s.srq[i] = !s.srq[i]; b.toggleClass("is-on", s.srq[i]); b.querySelector(".mp-yn-v")!.textContent = s.srq[i] ? "Ya" : "Tidak"; sv(); draw(); }; });
		el.appendChild(out); draw(); void n;
		save(hub, el, s, () => `SRQ-20: ${Object.values(s.srq).filter(Boolean).length}/20${s.srq[16] ? " (butir 17 positif)" : ""}`);
	} else if (ui.tab === "phq" || ui.tab === "gad") {
		const isP = ui.tab === "phq"; const items = isP ? PHQ : GAD; const st = isP ? s.phq : s.gad;
		const c = card(el, { title: "Selama 2 minggu terakhir, seberapa sering terganggu oleh…", icon: isP ? "cloud-rain" : "activity" });
		const out = el.createDiv();
		const draw = () => { out.empty(); const n = items.reduce((a, _, i) => a + (st[i] ?? 0), 0); const [cat, tone] = (isP ? phqCat : gadCat)(n); result(out, { label: isP ? "PHQ-9" : "GAD-7", value: `${n}/${items.length * 3}`, sub: cat, tone, big: true }); meter(out, n / (items.length * 3), isP ? [[0.18, "green"], [0.37, "amber"], [0.55, "amber"], [1, "red"]] : [[0.23, "green"], [0.47, "amber"], [1, "red"]]); if (isP && (st[8] ?? 0) > 0) alertBox(out, "red", "Butir 9 positif", ["Nilai risiko bunuh diri sekarang, apa pun skor totalnya."]); advice(out, isP, n); };
		items.forEach((q, i) => { const r = c.createDiv("mp-phq-row"); r.createDiv({ cls: "mp-phq-q", text: `${i + 1}. ${q}` }); seg(r, FREQ, String(st[i] ?? 0) as "0", (v) => { st[i] = +v; sv(); draw(); }, ""); });
		el.appendChild(out); draw();
		save(hub, el, s, () => { const n = items.reduce((a, _, i) => a + (st[i] ?? 0), 0); return `${isP ? "PHQ-9" : "GAD-7"}: ${n} (${(isP ? phqCat : gadCat)(n)[0]})`; });
	} else if (ui.tab === "risk") {
		const c = card(el, { title: "Tanyakan langsung & dengan empati", icon: "shield-alert", sub: "Bertanya tentang bunuh diri tidak meningkatkan risiko" });
		const out = el.createDiv();
		const draw = () => { out.empty(); const sc = RISK.reduce((a, r) => a + (s.risk[r[0]] ? r[2] : 0), 0); const hi = s.risk.intent || s.risk.recent || (s.risk.plan && s.risk.means) || sc >= 6; const mid = !hi && (s.risk.idea || sc >= 3);
			if (hi) alertBox(out, "red", "RISIKO TINGGI / segera", ["Jangan tinggalkan pasien sendiri; jauhkan sarana (pestisida, obat, benda tajam).", "Tangani cedera/keracunan; rujuk segera ke layanan jiwa/IGD RS dengan pendamping.", "Libatkan keluarga; buat catatan & tindak lanjut ketat.", "Layanan darurat: 119."]);
			else if (mid) alertBox(out, "amber", "Risiko sedang", ["Rencana keselamatan bersama pasien: tanda peringatan, cara menenangkan diri, kontak orang terdekat & tenaga kesehatan, menjauhkan sarana.", "Tangani gangguan yang mendasari (depresi, zat); kontrol ulang dalam beberapa hari; pertimbangkan rujuk.", "Edukasi keluarga untuk mengawasi & menyimpan obat/pestisida."]);
			else alertBox(out, "green", "Risiko rendah saat ini", ["Tetap tawarkan dukungan & jadwalkan kontrol; tanyakan ulang pada kunjungan berikut."]); };
		for (const [k, l] of RISK) { const b = c.createEl("button", { cls: "mp-yn" + (s.risk[k] ? " is-on" : "") }); b.createSpan({ cls: "mp-grow", text: l }); b.createSpan({ cls: "mp-yn-v", text: s.risk[k] ? "Ya" : "Tidak" }); b.onclick = () => { s.risk[k] = !s.risk[k]; b.toggleClass("is-on", s.risk[k]); b.querySelector(".mp-yn-v")!.textContent = s.risk[k] ? "Ya" : "Tidak"; sv(); draw(); }; }
		el.appendChild(out); draw();
		save(hub, el, s, () => `Asesmen risiko bunuh diri: ${RISK.filter((r) => s.risk[r[0]]).map((r) => r[1]).join("; ") || "tidak ada faktor"}`);
	} else obat(el);
}
function advice(el: HTMLElement, isP: boolean, n: number) {
	if (isP) bullets(el, n >= 15 ? ["Depresi sedang-berat: psikoedukasi + antidepresan (fluoksetin) dan/atau psikoterapi; kontrol 1–2 minggu; rujuk bila psikotik, risiko bunuh diri, atau tidak membaik 4–6 minggu."] : n >= 10 ? ["Depresi sedang: psikoedukasi, aktivasi perilaku, pemecahan masalah, dukungan sosial; pertimbangkan antidepresan; ulang PHQ-9 tiap 2–4 minggu."] : n >= 5 ? ["Gejala ringan: psikoedukasi, aktivitas fisik, tidur teratur, dukungan; nilai ulang 2–4 minggu."] : ["Tidak perlu terapi khusus; edukasi & pantau."]);
	else bullets(el, n >= 10 ? ["Ansietas bermakna: psikoedukasi, teknik relaksasi/napas, CBT bila ada; SSRI (fluoksetin/sertralin) bila berat atau menetap; hindari benzodiazepin jangka panjang.", "Singkirkan penyebab medis: hipertiroid, obat/kafein, aritmia."] : ["Edukasi manajemen stres, olahraga, tidur; nilai ulang bila menetap."]);
}
function obat(el: HTMLElement) {
	note(el, "Ringkasan untuk layanan primer (mhGAP & PPK Kemenkes). Mulai dosis rendah, naikkan perlahan, evaluasi efek samping & risiko bunuh diri di awal terapi antidepresan.", "blue");
	const rows: string[][] = [
		["Depresi / ansietas", "Fluoksetin", "10–20 mg pagi, naikkan bertahap s.d. 40 mg (maks 60 mg)", "Mual, gelisah awal, disfungsi seksual; lanjutkan 9–12 bulan setelah remisi"],
		["Depresi (alternatif)", "Amitriptilin", "25 mg malam, naik 25 mg/minggu s.d. 100–150 mg", "Antikolinergik, hipotensi ortostatik; FATAL bila overdosis — beri jumlah terbatas"],
		["Psikosis akut/kronik", "Haloperidol", "1,5–3 mg/hari, maks 20 mg; agitasi: 2–5 mg IM", "Gejala ekstrapiramidal → triheksifenidil 2 mg 2–3×"],
		["Psikosis", "Risperidon", "1 mg, naik bertahap s.d. 2–6 mg/hari", "Kenaikan BB, hiperprolaktinemia"],
		["Psikosis", "Klorpromazin", "25–50 mg, s.d. 300 mg/hari", "Sedasi, hipotensi, antikolinergik"],
		["Gangguan bipolar (mania)", "Litium / valproat", "Litium 300 mg 2×, target kadar 0,6–1,0 mEq/L; valproat 500 mg/hari naik bertahap", "Litium: kadar & fungsi ginjal/tiroid; valproat dihindari pada perempuan usia subur"],
		["Ansietas akut/agitasi", "Diazepam", "2,5–5 mg, maks 2–4 minggu", "Ketergantungan; hindari pada lansia & PPOK"],
		["Insomnia sementara", "Higiene tidur dulu", "Bila perlu obat: jangka pendek < 2 minggu", "Hindari benzodiazepin rutin"],
	];
	table(card(el, { title: "Psikofarmaka dasar", icon: "pill" }), ["Kondisi", "Obat", "Dosis dewasa", "Perhatian"], rows);
	alertBox(el, "amber", "Rujuk ke psikiater bila", ["Risiko bunuh diri tinggi, psikosis dengan bahaya, bipolar baru, ibu hamil/menyusui dengan gangguan berat, anak/remaja, tidak membaik setelah terapi adekuat, komorbid berat."]);
	void fmtN;
}
function save(hub: HubView, el: HTMLElement, s: JS, txt: () => string) { const r = el.createDiv("mp-k-row"); btn(r, "Simpan ke CPPT", "clipboard-plus", () => addCpptNote(hub, s.pid, { o: txt() }), "primary"); }
