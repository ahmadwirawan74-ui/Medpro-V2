/**
 * MedPro 1.3 — tata laksana gizi buruk (malnutrisi akut berat) pada balita, mengikuti pedoman WHO (10 langkah)
 * dan Pedoman Pencegahan & Tata Laksana Gizi Buruk pada Balita (Kemenkes 2019/2020). Ditulis ulang dengan bahasa sendiri.
 */
import { samaAwal, tandaContoh } from "./ui/contoh";
import type { HubView } from "./hub-view";
import { addCpptNote, addTask, patientSelect } from "./f-common";
import { alertBox, btn, bullets, card, checklist, fmtN, grid, kv, note, num, pdfBuild, pdfSave, result, seg, steps, store, table, tabs, text, toggle, Tone } from "./kit";

interface GS { w: number; ageM: number; edema: "0" | "1" | "2" | "3"; muac: number; wfhZ: number; comp: Record<string, boolean>; appetite: "" | "lulus" | "gagal"; start: string; pid: string; shock: boolean; dehid: boolean }
const ui = { tab: "nilai" };
const GIZI0: Pick<GS, "w" | "ageM" | "edema" | "muac" | "wfhZ" | "appetite"> = { w: 6.5, ageM: 18, edema: "0", muac: 11, wfhZ: -3.4, appetite: "" };
const gs = (hub: HubView) => store<GS>(hub, "gizi", () => ({ ...GIZI0, comp: {}, start: "08:00", pid: "", shock: false, dehid: false }));

const COMP = ["Anoreksia / tidak mau makan", "Muntah terus-menerus", "Demam tinggi (≥ 39 °C) atau hipotermia (< 35,5 °C)", "Dehidrasi berat", "Pneumonia berat / sesak", "Anemia berat (pucat sekali, Hb < 4 g/dL)", "Letargi / tidak sadar / kejang", "Hipoglikemia", "Lesi kulit luas / mata (bercak Bitot, ulkus kornea)", "Diare persisten berat / disentri"];

export function renderGizi(hub: HubView, el: HTMLElement) {
	const s = gs(hub);
	el.addClass("mp-k");
	tabs(el, [{ id: "nilai", label: "Penilaian", icon: "clipboard-check" }, { id: "langkah", label: "10 langkah", icon: "list-ordered" }, { id: "makan", label: "F75 / F100 / RUTF", icon: "milk" }, { id: "cairan", label: "ReSoMal & syok", icon: "droplets" }, { id: "jadwal", label: "Jadwal makan", icon: "clock" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); }, "is-sub");
	({ nilai, langkah, makan, cairan, jadwal } as Record<string, (h: HubView, e: HTMLElement, s: GS) => void>)[ui.tab](hub, el, s);
	note(el, "Ringkasan dari pedoman WHO & Kemenkes. Gizi buruk dengan komplikasi = gawat darurat anak: rawat inap di fasilitas yang mampu (TFC/rumah sakit).", "slate");
}

function classify(s: GS): { sam: boolean; inpatient: boolean; why: string[]; tone: Tone } {
	const why: string[] = [];
	if (s.wfhZ < -3) why.push(`BB/PB-TB ${fmtN(s.wfhZ, 1)} SD (< −3 SD)`);
	if (s.ageM >= 6 && s.muac > 0 && s.muac < 11.5) why.push(`LiLA ${fmtN(s.muac, 1)} cm (< 11,5 cm)`);
	if (s.edema !== "0") why.push(`Edema bilateral derajat ${"+".repeat(+s.edema)}`);
	const sam = why.length > 0;
	const comp = Object.values(s.comp).some(Boolean);
	const inpatient = sam && (comp || s.edema === "3" || s.appetite === "gagal" || s.ageM < 6);
	return { sam, inpatient, why, tone: !sam ? "green" : inpatient ? "red" : "amber" };
}

function nilai(hub: HubView, el: HTMLElement, s: GS) {
	tandaContoh(el, () => samaAwal(s, GIZI0) && !Object.values(s.comp).some(Boolean));
	const b = card(el, { title: "Data anak", icon: "baby" });
	const r = b.createDiv("mp-k-row");
	num(r, "Berat badan", s.w, (v) => { s.w = v; hub.plugin.requestSave(); upd(); }, { unit: "kg", w: "110px" });
	num(r, "Umur", s.ageM, (v) => { s.ageM = v; hub.plugin.requestSave(); upd(); }, { unit: "bulan", w: "110px" });
	num(r, "z-score BB/PB-TB", s.wfhZ, (v) => { s.wfhZ = v; hub.plugin.requestSave(); upd(); }, { unit: "SD", w: "130px", hint: "dari tab Pertumbuhan" });
	num(r, "LiLA", s.muac, (v) => { s.muac = v; hub.plugin.requestSave(); upd(); }, { unit: "cm", w: "100px" });
	seg(b, [["0", "Tidak ada"], ["1", "+ (kaki)"], ["2", "++ (kaki & tangan/bawah lutut)"], ["3", "+++ (seluruh tubuh/wajah)"]], s.edema, (v) => { s.edema = v; hub.plugin.requestSave(); upd(); }, "Edema bilateral (tekan punggung kaki 3 detik)");
	const c = card(el, { title: "Komplikasi medis", icon: "triangle-alert", sub: "Satu saja → rawat inap fase stabilisasi" });
	checklist(c, COMP, s.comp, () => { hub.plugin.requestSave(); upd(); });
	seg(c, [["", "Belum diuji"], ["lulus", "Lulus (habis ≥ 1/3 sachet)"], ["gagal", "Gagal / menolak"]], s.appetite, (v) => { s.appetite = v; hub.plugin.requestSave(); upd(); }, "Uji nafsu makan RUTF (anak ≥ 6 bulan)");
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const k = classify(s);
		if (!k.sam) { alertBox(out, "green", "Bukan gizi buruk menurut kriteria", ["Tidak ada BB/PB-TB < −3 SD, LiLA < 11,5 cm, atau edema bilateral.", s.wfhZ < -2 ? "Gizi kurang (−3 s.d. < −2 SD): konseling makan, PMT pemulihan, cari penyakit penyerta, kontrol 2 minggu." : "Lanjutkan pemantauan pertumbuhan rutin."]); return; }
		alertBox(out, k.tone, k.inpatient ? "GIZI BURUK DENGAN KOMPLIKASI → rawat inap" : "GIZI BURUK TANPA KOMPLIKASI → rawat jalan (RUTF)", [
			...k.why.map((x) => "Kriteria: " + x),
			k.inpatient ? "Mulai fase stabilisasi: F75, atasi hipoglikemia, hipotermia, dehidrasi (ReSoMal), infeksi (antibiotik IV). Rujuk ke TFC/RS bila fasilitas tidak memadai." : "Rawat jalan: RUTF ±200 kkal/kg/hari, amoksisilin oral 5 hari, edukasi, kontrol tiap minggu (CTC/Puskesmas).",
			s.ageM < 6 ? "Bayi < 6 bulan: selalu rawat inap; utamakan relaktasi/ASI + F75/F100 encer (SST)." : "",
		].filter(Boolean));
		const g = grid(out, 170);
		const f75 = s.edema === "3" ? 100 : 130;
		result(g, { label: "F75 per hari", value: fmtN(f75 * s.w, 0), unit: "mL", sub: `${f75} mL/kg/hari`, tone: "blue", icon: "milk" });
		result(g, { label: "Per minum (tiap 2 jam)", value: fmtN((f75 * s.w) / 12, 0), unit: "mL", sub: "hari 1–2 · 12×/hari", tone: "teal" });
		result(g, { label: "RUTF rawat jalan", value: fmtN((200 * s.w) / 500, 1), unit: "sachet/hari", sub: "200 kkal/kg/hari · 1 sachet ±500 kkal", tone: "amber", icon: "package" });
		const act = out.createDiv("mp-k-row");
		patientSelect(act, hub, s.pid, (v) => { s.pid = v; hub.plugin.requestSave(); });
		btn(act, "Simpan ke CPPT", "clipboard-plus", () => addCpptNote(hub, s.pid, { o: `BB ${fmtN(s.w, 1)} kg, BB/PB-TB ${fmtN(s.wfhZ, 1)} SD, LiLA ${fmtN(s.muac, 1)} cm, edema ${s.edema === "0" ? "(-)" : "+".repeat(+s.edema)}. Komplikasi: ${COMP.filter((x) => s.comp[x]).join(", ") || "tidak ada"}. Uji nafsu makan: ${s.appetite || "belum"}.`, a: `Gizi buruk ${k.inpatient ? "dengan" : "tanpa"} komplikasi`, p: k.inpatient ? `Fase stabilisasi: F75 ${fmtN(f75 * s.w, 0)} mL/hari dibagi 12× (${fmtN((f75 * s.w) / 12, 0)} mL/2 jam), cegah hipoglikemia & hipotermia, antibiotik sesuai pedoman, pantau BB harian.` : `RUTF ${fmtN((200 * s.w) / 500, 1)} sachet/hari, amoksisilin oral 5 hari, kontrol mingguan.` }), "primary");
	};
	upd();
}

function langkah(hub: HubView, el: HTMLElement, s: GS) {
	const P = ["Stabilisasi (hari 1–2)", "Stabilisasi (hari 3–7)", "Transisi & rehabilitasi (minggu 2–6)", "Tindak lanjut (minggu 7–26)"];
	const R: [string, string[]][] = [
		["1. Cegah/atasi hipoglikemia", ["GD < 54 mg/dL (3 mmol/L) atau tanda: beri 50 mL glukosa/sukrosa 10% oral/NGT, atau dekstrosa 10% 5 mL/kg IV bila tidak sadar", "Segera mulai F75 tiap 2 jam siang-malam", "Periksa ulang GD 30 menit kemudian"]],
		["2. Cegah/atasi hipotermia", ["Suhu aksila < 35,5 °C: metode kanguru/dekap, selimut & tutup kepala, ruangan hangat 25–30 °C", "Makan tiap 2 jam; ukur suhu tiap 2 jam", "Jangan pakai botol air panas langsung ke kulit"]],
		["3. Cegah/atasi dehidrasi", ["Jangan infus kecuali syok", "ReSoMal oral/NGT (lihat tab ReSoMal & syok)", "Nilai ulang tiap 30–60 menit: nadi, napas, BAK, air mata; hentikan bila tanda kelebihan cairan"]],
		["4. Koreksi elektrolit", ["Kalium & magnesium tambahan sudah ada di F75/ReSoMal (mineral mix)", "Jangan beri diuretik untuk edema", "Batasi natrium"]],
		["5. Obati/cegah infeksi", ["Tanpa komplikasi: amoksisilin 25 mg/kg 2×/hari oral 5 hari", "Dengan komplikasi: ampisilin 50 mg/kg IV/IM tiap 6 jam 2 hari → amoksisilin oral 25 mg/kg tiap 8 jam 5 hari + gentamisin 7,5 mg/kg IV/IM 1×/hari 7 hari", "Bila tidak membaik 48 jam: seftriakson 50–75 mg/kg/hari", "Vaksin campak bila ≥ 6 bulan & belum"]],
		["6. Koreksi mikronutrien", ["Asam folat 5 mg hari 1, lanjut 1 mg/hari", "Vitamin A dosis tinggi hanya bila ada tanda mata, campak, atau bila susu tidak difortifikasi (< 6 bl 50.000 IU; 6–12 bl 100.000 IU; > 12 bl 200.000 IU)", "Zinc & tembaga dari mineral mix; ZAT BESI JANGAN di fase stabilisasi — mulai fase rehabilitasi 3 mg/kg/hari"]],
		["7. Mulai pemberian makan hati-hati", ["F75: 130 mL/kg/hari (100 mL/kg bila edema +++)", "Hari 1–2 tiap 2 jam, hari 3–5 tiap 3 jam, hari 6–7 tiap 4 jam", "Lanjutkan ASI; bila sisa banyak pakai NGT"]],
		["8. Tumbuh kejar (rehabilitasi)", ["Transisi: ganti F75 → F100/RUTF dengan volume sama 2 hari, lalu naik 10 mL per minum sampai ada sisa", "Target 150–220 mL/kg/hari F100 (150–220 kkal/kg/hari)", "Target kenaikan BB > 10 g/kg/hari"]],
		["9. Stimulasi sensorik & dukungan emosional", ["Lingkungan ceria, bermain terstruktur 15–30 menit/hari", "Libatkan ibu dalam perawatan & makan", "Kasih sayang & perhatian penuh"]],
		["10. Persiapan tindak lanjut", ["Pulang bila BB/TB ≥ −2 SD atau LiLA ≥ 12,5 cm dan tanpa edema 2 minggu (rawat jalan), nafsu makan baik, komplikasi teratasi", "Edukasi makanan bergizi seimbang, imunisasi, kontrol berkala", "Pantau di Posyandu/Puskesmas"]],
	];
	const tl = el.createDiv("mp-gz-phase");
	P.forEach((p, i) => tl.createDiv({ cls: "mp-gz-ph is-" + i, text: p }));
	for (const [t, items] of R) { const c = card(el, { title: t, icon: "check-circle-2" }); bullets(c, items); }
	
}

function makan(hub: HubView, el: HTMLElement, s: GS) {
	const b = card(el, { title: "Kalkulator formula", icon: "milk" });
	const r = b.createDiv("mp-k-row");
	num(r, "Berat badan", s.w, (v) => { s.w = v; hub.plugin.requestSave(); upd(); }, { unit: "kg", w: "120px" });
	seg(r, [["0", "Tanpa edema berat"], ["3", "Edema +++"]], s.edema === "3" ? "3" : "0", (v) => { s.edema = v as GS["edema"]; hub.plugin.requestSave(); upd(); }, "Edema");
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const per = s.edema === "3" ? 100 : 130; const day = per * s.w;
		const t = card(out, { title: `F75 fase stabilisasi — ${fmtN(day, 0)} mL/hari`, icon: "milk", tone: "blue" });
		table(t, ["Hari", "Frekuensi", "Volume per minum", "Total/hari"], [["1–2", "tiap 2 jam (12×)", `${fmtN(day / 12, 0)} mL`, `${fmtN(day, 0)} mL`], ["3–5", "tiap 3 jam (8×)", `${fmtN(day / 8, 0)} mL`, `${fmtN(day, 0)} mL`], ["6–7+", "tiap 4 jam (6×)", `${fmtN(day / 6, 0)} mL`, `${fmtN(day, 0)} mL`]]);
		note(t, "F75 = 75 kkal & 0,9 g protein per 100 mL. Bila tidak tersedia F75 pabrik, buat dari susu skim bubuk 25 g + gula 100 g + minyak 30 g + mineral mix 20 mL + air sampai 1000 mL.", "blue");
		const tr = card(out, { title: "Transisi → rehabilitasi (F100 / RUTF)", icon: "trending-up", tone: "green" });
		kv(tr, [["Hari 1–2 transisi", `F100 volume sama dengan F75: ${fmtN(day / 6, 0)} mL tiap 4 jam`], ["Selanjutnya", "Naikkan 10 mL per minum sampai ada sisa (±200 mL/kg/hari)"], ["Target rehabilitasi", `${fmtN(150 * s.w, 0)}–${fmtN(220 * s.w, 0)} mL F100/hari`], ["RUTF (bila dipakai)", `${fmtN((200 * s.w) / 500, 1)} sachet/hari (±200 kkal/kg)`], ["Target kenaikan BB", `> ${fmtN(10 * s.w, 0)} g/hari (> 10 g/kg/hari)`]]);
		note(tr, "Tanda siap transisi: nafsu makan kembali, edema berkurang, tidak ada komplikasi. Pantau nadi & napas tiap 4 jam di 2 hari pertama transisi (naik > 25 x/mnt nadi atau > 5 x/mnt napas → kurangi volume).", "amber");
	};
	upd();
}

function cairan(hub: HubView, el: HTMLElement, s: GS) {
	const b = card(el, { title: "Dehidrasi & syok pada gizi buruk", icon: "droplets" });
	const r = b.createDiv("mp-k-row");
	num(r, "Berat badan", s.w, (v) => { s.w = v; hub.plugin.requestSave(); upd(); }, { unit: "kg", w: "120px" });
	toggle(b, "Syok (letargi/tidak sadar + akral dingin, CRT > 3 detik, nadi lemah/cepat)", s.shock, (v) => { s.shock = v; hub.plugin.requestSave(); upd(); });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		if (s.shock) {
			alertBox(out, "red", "SYOK — cairan IV hati-hati", [`Oksigen, cek & koreksi gula darah, hangatkan.`, `Ringer laktat + dekstrosa 5% (atau NaCl 0,45% + D5): ${fmtN(15 * s.w, 0)} mL IV dalam 1 jam (15 mL/kg).`, "Nilai nadi & napas tiap 5–10 menit. Bila membaik: ulangi 15 mL/kg dalam 1 jam, lalu ganti ReSoMal oral/NGT 10 mL/kg/jam hingga 10 jam.", `Bila TIDAK membaik setelah 1 jam pertama: anggap syok septik — cairan rumatan 4 mL/kg/jam (${fmtN(4 * s.w, 0)} mL/jam) sambil menunggu darah, transfusi PRC/darah segar 10 mL/kg (${fmtN(10 * s.w, 0)} mL) perlahan dalam 3 jam, antibiotik lini kedua.`, "Hentikan infus bila nadi/napas naik (tanda kelebihan cairan/gagal jantung)."]);
		}
		const t = card(out, { title: "ReSoMal (oral/NGT) — tanpa syok", icon: "cup-soda", tone: "blue" });
		steps(t, [{ t: `${fmtN(5 * s.w, 0)} mL (5 mL/kg) tiap 30 menit selama 2 jam pertama`, d: `Total 2 jam: ${fmtN(20 * s.w, 0)} mL` }, { t: `Lalu ${fmtN(5 * s.w, 0)}–${fmtN(10 * s.w, 0)} mL/jam (5–10 mL/kg/jam) hingga 10 jam`, d: "Selang-seling dengan F75 pada jam genap (beri F75 sebagai pengganti ReSoMal di jam ke-4, 6, 8, 10)" }, { t: "Nilai ulang tiap jam: nadi, napas, BAK, tinja/muntah, air mata, mata cekung", d: "Hentikan bila sudah terhidrasi (3 dari: anak sadar, berhenti haus, BAK, nadi/napas turun)" }, { t: "Tanda kelebihan cairan → STOP", d: "Nadi naik ≥ 15 x/mnt atau napas naik ≥ 5 x/mnt, edema kelopak/ronki, hepar membesar", tone: "red" }]);
		note(t, "ReSoMal ≠ oralit biasa: natrium lebih rendah, kalium lebih tinggi. Bila hanya ada oralit WHO: 1 sachet dalam 2 L air + gula 50 g + mineral mix 40 mL.", "amber");
	};
	upd();
}

function jadwal(hub: HubView, el: HTMLElement, s: GS) {
	const b = card(el, { title: "Jadwal pemberian F75 (7 hari)", icon: "clock" });
	const r = b.createDiv("mp-k-row");
	num(r, "Berat badan", s.w, (v) => { s.w = v; hub.plugin.requestSave(); upd(); }, { unit: "kg", w: "120px" });
	text(r, "Mulai jam", s.start, (v) => { s.start = v; hub.plugin.requestSave(); upd(); }, { type: "time", w: "120px" });
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const per = s.edema === "3" ? 100 : 130; const day = per * s.w;
		const [hh, mm] = s.start.split(":").map((x) => +x || 0);
		const rows: string[][] = [];
		const plan: [string, number][] = [["Hari 1–2", 2], ["Hari 3–5", 3], ["Hari 6–7", 4]];
		for (const [d, gap] of plan) { const n = 24 / gap; const times: string[] = []; for (let i = 0; i < n; i++) { const t = (hh * 60 + mm + i * gap * 60) % 1440; times.push(`${String(Math.floor(t / 60)).padStart(2, "0")}.${String(t % 60).padStart(2, "0")}`); } rows.push([d, `${n}× · ${fmtN(day / n, 0)} mL`, times.join("  ")]); }
		table(out, ["Periode", "Frekuensi & volume", "Jam minum"], rows);
		const act = out.createDiv("mp-k-row");
		btn(act, "PDF jadwal (untuk perawat/ibu)", "file-down", () => void pdfSave(hub, pdfBuild({ title: "Jadwal Pemberian F75 — Fase Stabilisasi", blocks: [{ kv: [["Berat badan", `${fmtN(s.w, 1)} kg`], ["Kebutuhan", `${per} mL/kg/hari = ${fmtN(day, 0)} mL/hari`]] }, { table: { head: ["Periode", "Frekuensi & volume", "Jam minum"], rows, widths: [30, 45, 105] } }, { h2: "Catatan" }, { list: ["Catat volume yang dihabiskan & sisa setiap kali minum.", "Bila muntah/sisa > 20%: pakai NGT. Timbang BB tiap pagi.", "Lanjutkan ASI bila masih menyusu; berikan F75 setelah menyusu.", "Laporkan segera: tidak mau minum, muntah terus, kejang, sesak, dingin, tidak sadar."] }] }), "Pediatri", "Jadwal F75"), "primary");
		btn(act, "Pengingat ke Tugas jaga (24 jam)", "bell-plus", () => { const now = new Date(); for (let i = 0; i < 12; i++) { const t = new Date(now); t.setHours(hh, mm + i * 120, 0, 0); if (t.getTime() < Date.now()) t.setDate(t.getDate() + 1); addTask(hub, `F75 ${fmtN(day / 12, 0)} mL (gizi buruk)`, { pid: s.pid || undefined, due: t.getTime(), pri: "tinggi" }); } }, "soft");
	};
	upd();
}
