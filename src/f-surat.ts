/**
 * MedPro 1.2 — Surat medis siap cetak: keterangan sakit, rujukan (format BPJS), keterangan sehat, persetujuan tindakan (informed consent),
 * dan resume medis. Isi otomatis dari CPPT & identitas dokter, lalu ekspor PDF.
 */
import type { HubView } from "./hub-view";
import { pakaiPasien, pidAktif } from "./padu/pasien";
import { isianPasien, penunjukPasien } from "./shell/state";
import { cppt, CpptNote } from "./med-cppt";
import { PROCS } from "./f-proc-data";
import { labSummary } from "./f-labtren";
import { docName, patientAge, patientById, patientSelect } from "./f-common";
import { nextNumber } from "./letterhead";
import { letterheadOn } from "./med-pdf";
import { backBar, btn, card, grid, isoDay, note, num, pageHead, pdfBuild, PdfBlock, pdfSave, save, seg, select, store, text, tile, toggle } from "./kit";
import { med } from "./medis";
import { ambilTab } from "./f9/galeri";
import { studioSurat } from "./f9/surat";

export type Kind = "sakit" | "rujukan" | "sehat" | "consent" | "resume";
const KINDS: [Kind, string, string, string, string][] = [
	["sakit", "Surat keterangan sakit", "bed", "#0ea5e9", "Istirahat N hari, diagnosis boleh dirahasiakan"],
	["rujukan", "Surat rujukan", "send", "#7c3aed", "Format rujukan BPJS: anamnesis, PF, diagnosis ICD-10, terapi, alasan rujuk"],
	["sehat", "Surat keterangan sehat", "badge-check", "#16a34a", "Hasil pemeriksaan fisik untuk keperluan sekolah/kerja"],
	["consent", "Persetujuan tindakan medis", "file-signature", "#ea580c", "Informed consent: indikasi, tata cara, risiko, alternatif, prognosis"],
	["resume", "Resume medis", "file-check", "#0d9488", "Ringkasan pulang: diagnosis, tindakan, terapi, kondisi & instruksi pulang"],
];
interface F { [k: string]: string }
interface SS { counter: Record<string, number>; last: Record<string, F> }
const ss = (hub: HubView) => store<SS>(hub, "surat", () => ({ counter: {}, last: {} }));
const ui = { studio: false, kind: "" as Kind | "", pid: "", f: {} as F };
/** Surat yang sedang diisi milik satu pasien; ikut tersimpan dan terpasang lagi saat pasien berganti. */
isianPasien("surat", { get: () => (ui.kind ? { kind: ui.kind, f: ui.f } : undefined), set: (v) => { const x = v as { kind: Kind; f: F } | undefined; ui.kind = x?.kind ?? ""; ui.f = x?.f ?? {}; } });
penunjukPasien("surat", (_h, pid) => { ui.pid = pid; });
/** Dari surat terakhir hanya yang bukan identitas atau isi klinis yang dipakai lagi. Dulu nama dan diagnosis pasien sebelumnya ikut terisi. */
const UMUM_S = ["tujuan", "keperluan"];
const today = () => new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

/** `isi`: kolom yang sudah disusun di dokumen pasien; yang kosong tidak menimpa isian otomatis. */
export function openSurat(hub: HubView, kind: Kind, pid = "", isi: Record<string, string> = {}) { if (pid) pakaiPasien(hub, pid, { diam: true }); ui.studio = false; ui.kind = kind; ui.pid = pid; ui.f = {}; if (pid) prefill(hub, kind, pid); for (const k in isi) if (isi[k]?.trim()) ui.f[k] = isi[k]; hub.navigate("msurat"); }

function lastNote(hub: HubView, pid: string): CpptNote | undefined { return cppt(hub).notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t)[0]; }
function prefill(hub: HubView, kind: Kind, pid: string) {
	const p = patientById(hub, pid); if (!p) return;
	const n = lastNote(hub, pid); const first = cppt(hub).notes.filter((x) => x.pid === pid).sort((a, b) => a.t - b.t)[0];
	const age = patientAge(p);
	const v = n?.vit ?? {};
	Object.assign(ui.f, {
		nama: p.name, umur: p.age || (age ? `${Math.floor(age.y)} tahun` : ""), jk: p.sex === "L" ? "Laki-laki" : p.sex === "P" ? "Perempuan" : "", alamat: p.addr, rm: p.rm,
		dx: (n?.dx ?? []).map((d) => d.name + (d.icd ? ` (${d.icd})` : "")).join("; ") || n?.a || "",
		anam: n?.s ?? "", pf: [n?.o, v.td && `TD ${v.td} mmHg`, v.n && `N ${v.n}x/mnt`, v.rr && `RR ${v.rr}x/mnt`, v.t && `S ${v.t} °C`, v.spo2 && `SpO₂ ${v.spo2}%`].filter(Boolean).join(", "),
		terapi: n?.p ?? "", td: v.td ?? "", nadi: v.n ?? "", bb: v.bb ?? "",
		masuk: first ? isoDay(new Date(first.t)) : "", keluar: isoDay(),
		penunjang: labSummary(hub, pid, 10).join("; "),
	});
	if (kind === "resume") ui.f.perjalanan = cppt(hub).notes.filter((x) => x.pid === pid).sort((a, b) => a.t - b.t).map((x) => `${new Date(x.t).toLocaleDateString("id-ID")}: ${x.a || x.s}`.slice(0, 160)).join("\n");
}

export function renderSurat(hub: HubView, el: HTMLElement) {
	if (ambilTab(hub, "msurat") === "studio") { ui.studio = true; ui.kind = ""; }
	if (ui.studio && !ui.kind) { backBar(el, "Semua surat", () => { ui.studio = false; hub.renderPage(); }); pageHead(el, { icon: "file-pen", title: "Studio surat", sub: "Isi, lihat lembarnya langsung, lalu periksa sebelum dicetak", color: "#7c3aed" }); studioSurat(hub, el.createDiv()); return; }
	if (!ui.kind) {
		pageHead(el, { icon: "mail", title: "Surat medis", sub: "Surat keterangan sakit, rujukan BPJS, keterangan sehat, informed consent, dan resume medis — terisi otomatis dari CPPT & identitas dokter, ekspor PDF", color: "#7c3aed" });
		const g = grid(el, 260);
		tile(g, { icon: "file-pen", title: "Studio surat", sub: "Delapan jenis surat dengan pratinjau lembar langsung, templat pribadi, dan label DRAF", color: "#7c3aed", on: () => { ui.studio = true; hub.renderPage(); } });
		for (const [k, t, ic, c, sub] of KINDS) tile(g, { icon: ic, title: t, sub, color: c, on: () => { const l = ss(hub).last[k] ?? {}; ui.kind = k; ui.f = Object.fromEntries(UMUM_S.filter((q) => l[q]).map((q) => [q, l[q]])); ui.pid = pidAktif(hub); if (ui.pid) prefill(hub, k, ui.pid); hub.renderPage(); } });
		const d = med(hub.plugin).doc;
		if (!d?.name) note(el, "Lengkapi identitas dokter (nama, SIP, alamat praktik) di Pengaturan MedPro agar kop dan tanda tangan surat terisi.", "amber");
		const kc = card(el, { title: "Kop surat, logo & tanda tangan", icon: "stamp", sub: "Atur logo klinik/RS, tanda tangan, stempel, dan format nomor surat" });
		btn(kc, "Atur kop & TTD", "settings", () => hub.navigate("mkop" as never), "soft");
		return;
	}
	const k = KINDS.find((x) => x[0] === ui.kind)!;
	backBar(el, "Semua surat", () => { ui.kind = ""; hub.renderPage(); });
	const act = pageHead(el, { icon: k[2], title: k[1], sub: k[4], color: k[3] });
	btn(act, "Ekspor PDF", "file-down", () => void exportPdf(hub, ui.kind as Kind), "primary");
	btn(act, "Kop & TTD", "stamp", () => hub.navigate("mkop" as never), "soft");
	const f = ui.f;
	const nc = card(el, { title: "Nomor surat", icon: "hash", sub: "Kosongkan untuk nomor otomatis (format diatur di Kop & TTD)" });
	text(nc, "", f.nosurat, (v) => (f.nosurat = v), { ph: "Otomatis: " + nextNumber(hub.plugin, "surat-" + ui.kind, { sakit: "SKS", rujukan: "RUJ", sehat: "SKB", consent: "IC", resume: "RM" }[ui.kind as Kind], true) });
	const pc = card(el, { title: "Pasien", icon: "user" });
	patientSelect(pc, hub, ui.pid, (v) => { ui.pid = v; if (v) prefill(hub, ui.kind as Kind, v); hub.renderPage(); }, "Isi otomatis dari pasien CPPT");
	const T = (parent: HTMLElement, key: string, label: string, o: { area?: boolean; ph?: string; type?: string; w?: string; rows?: number } = {}) => text(parent, label, f[key], (v) => (f[key] = v), o);
	const r = pc.createDiv("mp-k-row");
	T(r, "nama", "Nama"); T(r, "umur", "Umur", { w: "110px" }); T(r, "jk", "Jenis kelamin", { w: "130px" });
	const r2 = pc.createDiv("mp-k-row");
	T(r2, "alamat", "Alamat"); if (ui.kind !== "sehat") T(r2, "rm", "No. RM", { w: "130px" });
	if (ui.kind === "rujukan" || ui.kind === "resume") { const r3 = pc.createDiv("mp-k-row"); T(r3, "bpjs", "No. kartu BPJS / NIK"); T(r3, "pekerjaan", "Pekerjaan"); }
	if (ui.kind === "sehat") T(pc, "pekerjaan", "Pekerjaan");
	const b = card(el, { title: "Isi surat", icon: "file-text" });
	if (ui.kind === "sakit") {
		const rr = b.createDiv("mp-k-row");
		num(rr, "Lama istirahat", f.hari ?? "2", (v, raw) => (f.hari = raw), { unit: "hari", w: "120px" });
		T(rr, "mulai", "Mulai tanggal", { type: "date", w: "160px" });
		T(b, "dx", "Diagnosis (opsional)");
		toggle(b, "Rahasiakan diagnosis di surat", f.rahasia === "1", (v) => (f.rahasia = v ? "1" : ""), "Sesuai hak privasi pasien");
	} else if (ui.kind === "rujukan") {
		const rr = b.createDiv("mp-k-row");
		T(rr, "tujuan", "Kepada (dokter/poli/RS)", { ph: "Yth. dr. Sp.PD, Poli Penyakit Dalam RSUD …" });
		seg(rr, [["Elektif", "Elektif"], ["Gawat darurat", "Gawat darurat"]], (f.sifat || "Elektif") as "Elektif" | "Gawat darurat", (v) => (f.sifat = v), "Sifat");
		T(b, "anam", "Anamnesis", { area: true });
		T(b, "pf", "Pemeriksaan fisik & tanda vital", { area: true });
		T(b, "penunjang", "Pemeriksaan penunjang", { area: true, rows: 2 });
		T(b, "dx", "Diagnosis kerja (ICD-10)");
		T(b, "terapi", "Terapi/tindakan yang sudah diberikan", { area: true, rows: 2 });
		const al = b.createDiv("mp-k-row");
		select(al, "Alasan rujuk (TACC)", [["", "— Pilih —"], ["Time — perjalanan penyakit lama/kronis memerlukan penanganan spesialis", "Time"], ["Age — usia pasien berisiko", "Age"], ["Complication — terdapat komplikasi", "Complication"], ["Comorbidity — penyakit penyerta memperberat", "Comorbidity"], ["Memerlukan pemeriksaan/tindakan yang tidak tersedia di FKTP", "Sarana tidak tersedia"], ["Di luar kompetensi dokter umum (SKDI tingkat 1–3A)", "Di luar kompetensi"]], f.alasan ?? "", (v) => { f.alasan = v; });
		T(b, "alasan2", "Alasan tambahan / pertanyaan untuk konsulen", { area: true, rows: 2 });
	} else if (ui.kind === "sehat") {
		const rr = b.createDiv("mp-k-row");
		T(rr, "tb", "Tinggi badan (cm)", { w: "120px" }); T(rr, "bb", "Berat badan (kg)", { w: "120px" }); T(rr, "td", "Tekanan darah", { w: "120px" }); T(rr, "nadi", "Nadi", { w: "100px" });
		const r3 = b.createDiv("mp-k-row");
		select(r3, "Tes buta warna", [["Tidak buta warna", "Tidak buta warna"], ["Buta warna parsial", "Parsial"], ["Buta warna total", "Total"], ["Tidak diperiksa", "Tidak diperiksa"]], f.butawarna || "Tidak buta warna", (v) => (f.butawarna = v));
		T(r3, "golda", "Golongan darah", { w: "120px" });
		T(b, "keperluan", "Keperluan", { ph: "Melamar pekerjaan / sekolah / SIM …" });
		select(b, "Kesimpulan", [["SEHAT", "Sehat"], ["SEHAT dengan catatan", "Sehat dengan catatan"], ["TIDAK SEHAT", "Tidak sehat"]], f.kes || "SEHAT", (v) => (f.kes = v));
		T(b, "catatan", "Catatan", { area: true, rows: 2 });
	} else if (ui.kind === "consent") {
		select(b, "Isi dari atlas prosedur", [["", "— Pilih tindakan —"], ...PROCS.map((p) => [p.id, p.name] as [string, string])], "", (v) => { const p = PROCS.find((x) => x.id === v); if (!p) return; f.tindakan = p.name; f.indikasi = p.ind.join("; "); f.tatacara = p.steps.map((s) => s.t).join("; "); f.risiko = p.comp.join("; "); f.tujuan = "Diagnostik/terapeutik sesuai indikasi"; hub.renderPage(); });
		T(b, "tindakan", "Tindakan kedokteran");
		T(b, "dx", "Diagnosis (WD & DD)");
		T(b, "indikasi", "Dasar diagnosis / indikasi tindakan", { area: true, rows: 2 });
		T(b, "tatacara", "Tata cara", { area: true, rows: 2 });
		T(b, "tujuan", "Tujuan");
		T(b, "risiko", "Risiko & komplikasi", { area: true, rows: 2 });
		T(b, "prognosis", "Prognosis", { ph: "Ad vitam / ad functionam / ad sanationam" });
		T(b, "alternatif", "Alternatif & risikonya", { area: true, rows: 2 });
		const rr = b.createDiv("mp-k-row");
		T(rr, "wali", "Yang menyatakan (pasien/wali)"); T(rr, "hub", "Hubungan dengan pasien", { w: "160px" });
		T(b, "saksi", "Saksi (keluarga & perawat)");
		seg(b, [["SETUJU", "Menyetujui"], ["MENOLAK", "Menolak"]], (f.setuju || "SETUJU") as "SETUJU" | "MENOLAK", (v) => (f.setuju = v), "Pernyataan");
	} else {
		const rr = b.createDiv("mp-k-row");
		T(rr, "masuk", "Tanggal masuk", { type: "date", w: "160px" }); T(rr, "keluar", "Tanggal keluar", { type: "date", w: "160px" }); T(rr, "ruang", "Ruang", { w: "140px" });
		T(b, "anam", "Keluhan utama & anamnesis singkat", { area: true, rows: 2 });
		T(b, "pf", "Pemeriksaan fisik penting", { area: true, rows: 2 });
		T(b, "penunjang", "Hasil penunjang penting", { area: true, rows: 2 });
		T(b, "dx", "Diagnosis utama (ICD-10)"); T(b, "dx2", "Diagnosis sekunder / komorbid (ICD-10)");
		T(b, "tindakan", "Tindakan/prosedur (ICD-9-CM)");
		T(b, "perjalanan", "Perjalanan penyakit & terapi selama dirawat", { area: true, rows: 4 });
		select(b, "Kondisi saat pulang", [["Perbaikan", "Perbaikan"], ["Sembuh", "Sembuh"], ["Belum sembuh", "Belum sembuh"], ["Pulang atas permintaan sendiri", "APS"], ["Dirujuk", "Dirujuk"], ["Meninggal", "Meninggal"]], f.kondisi || "Perbaikan", (v) => (f.kondisi = v));
		T(b, "terapi", "Obat pulang", { area: true, rows: 2 });
		T(b, "instruksi", "Instruksi & jadwal kontrol", { area: true, rows: 2 });
	}
	note(el, "Periksa kembali isi surat sebelum dicetak. Surat ditandatangani basah/elektronik sesuai ketentuan fasilitas.", "blue");
}

function nomor(hub: HubView, kind: Kind) {
	const code = { sakit: "SKS", rujukan: "RUJ", sehat: "SKB", consent: "IC", resume: "RM" }[kind];
	if (ui.f.nosurat?.trim()) return ui.f.nosurat.trim();
	return nextNumber(hub.plugin, "surat-" + kind, code);
}
async function exportPdf(hub: HubView, kind: Kind) {
	const f = ui.f; const s = ss(hub); s.last[kind] = { ...f }; save(hub);
	const d = med(hub.plugin).doc ?? { name: "", sip: "", addr: "", city: "", phone: "" };
	const h = cppt(hub).header;
	const kop = { title: letterheadOn() ? "" : h.faskes || d.addr || "Praktik " + docName(hub), lines: [h.faskes ? h.addr : "", d.phone ? "Telp. " + d.phone : "", h.unit].filter(Boolean), right: "No. " + nomor(hub, kind) };
	const sign: PdfBlock = { sign: { city: d.city, name: docName(hub), sub: d.sip ? "SIP " + d.sip : "" } };
	const id: [string, string][] = [["Nama", f.nama ?? ""], ["Umur / jenis kelamin", [f.umur, f.jk].filter(Boolean).join(" / ")], ["Alamat", f.alamat ?? ""]];
	if (f.rm) id.push(["No. RM", f.rm]);
	if (f.bpjs) id.push(["No. BPJS / NIK", f.bpjs]);
	if (f.pekerjaan) id.push(["Pekerjaan", f.pekerjaan]);
	let title = "", blocks: PdfBlock[] = [];
	if (kind === "sakit") {
		title = "SURAT KETERANGAN SAKIT";
		const hari = f.hari || "2"; const mulai = f.mulai ? new Date(f.mulai) : new Date();
		const sampai = new Date(mulai.getTime() + (parseInt(hari) - 1) * 864e5);
		blocks = [{ p: "Yang bertanda tangan di bawah ini menerangkan bahwa:" }, { kv: id }, { p: `Berdasarkan hasil pemeriksaan, yang bersangkutan dalam keadaan sakit${f.dx && f.rahasia !== "1" ? ` (${f.dx})` : ""} dan memerlukan istirahat selama ${hari} (${terbilang(+hari)}) hari, terhitung mulai tanggal ${mulai.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} sampai dengan ${sampai.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}.` }, { p: "Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya." }, sign];
	} else if (kind === "rujukan") {
		title = "SURAT RUJUKAN";
		blocks = [{ p: `${f.tujuan || "Kepada Yth. Teman Sejawat"}\ndi tempat` }, { p: "Dengan hormat, mohon pemeriksaan dan penanganan lebih lanjut terhadap pasien:" }, { kv: id }, { kv: [["Sifat rujukan", f.sifat || "Elektif"], ["Anamnesis", f.anam ?? ""], ["Pemeriksaan fisik", f.pf ?? ""], ["Pemeriksaan penunjang", f.penunjang ?? ""], ["Diagnosis kerja", f.dx ?? ""], ["Terapi yang telah diberikan", f.terapi ?? ""], ["Alasan rujuk", [f.alasan, f.alasan2].filter(Boolean).join(". ")]] }, { p: "Atas bantuan dan kerja samanya, kami ucapkan terima kasih." }, sign];
	} else if (kind === "sehat") {
		title = "SURAT KETERANGAN SEHAT";
		blocks = [{ p: "Yang bertanda tangan di bawah ini menerangkan bahwa telah melakukan pemeriksaan kesehatan terhadap:" }, { kv: id }, { kv: [["Tinggi / berat badan", `${f.tb || "…"} cm / ${f.bb || "…"} kg`], ["Tekanan darah / nadi", `${f.td || "…"} mmHg / ${f.nadi || "…"} x/menit`], ["Buta warna", f.butawarna || "Tidak buta warna"], ["Golongan darah", f.golda || "-"]] }, { p: `Berdasarkan hasil pemeriksaan tersebut, yang bersangkutan dinyatakan ${f.kes || "SEHAT"}${f.catatan ? ` (${f.catatan})` : ""}.${f.keperluan ? ` Surat ini dipergunakan untuk keperluan: ${f.keperluan}.` : ""}` }, sign];
	} else if (kind === "consent") {
		title = f.setuju === "MENOLAK" ? "PENOLAKAN TINDAKAN KEDOKTERAN" : "PERSETUJUAN TINDAKAN KEDOKTERAN";
		blocks = [{ h: "Pemberian informasi" }, { table: { head: ["Jenis informasi", "Isi informasi"], rows: [["Diagnosis (WD & DD)", f.dx ?? ""], ["Dasar diagnosis / indikasi", f.indikasi ?? ""], ["Tindakan kedokteran", f.tindakan ?? ""], ["Tata cara", f.tatacara ?? ""], ["Tujuan", f.tujuan ?? ""], ["Risiko & komplikasi", f.risiko ?? ""], ["Prognosis", f.prognosis ?? ""], ["Alternatif & risiko", f.alternatif ?? ""]], widths: [50, 132] } }, { p: `Dengan ini menyatakan bahwa saya ${docName(hub)} telah menerangkan hal-hal di atas secara benar dan jelas serta memberikan kesempatan untuk bertanya dan/atau berdiskusi.`, size: 9 }, { h: "Pernyataan pasien/wali" }, { p: `Saya yang bertanda tangan di bawah ini, ${f.wali || "................................"} (${f.hub || "pasien/wali"}), menyatakan telah menerima dan memahami informasi tersebut, dan dengan ini ${f.setuju === "MENOLAK" ? "MENOLAK" : "MENYETUJUI"} dilakukannya tindakan ${f.tindakan || "................"} terhadap:` }, { kv: id }, { kv: [["Saksi", f.saksi ?? ""]] }, { space: 4 }, { table: { head: ["Dokter yang memberi informasi", "Yang menyatakan", "Saksi"], rows: [["\n\n\n" + docName(hub), "\n\n\n" + (f.wali || "(.....................)"), "\n\n\n(.....................)"]], widths: [61, 61, 60] } }];
	} else {
		title = "RESUME MEDIS";
		blocks = [{ kv: [...id, ["Tanggal masuk / keluar", `${f.masuk || "-"} / ${f.keluar || "-"}`], ["Ruang", f.ruang ?? ""]] }, { kv: [["Anamnesis", f.anam ?? ""], ["Pemeriksaan fisik", f.pf ?? ""], ["Penunjang", f.penunjang ?? ""], ["Diagnosis utama", f.dx ?? ""], ["Diagnosis sekunder", f.dx2 ?? ""], ["Tindakan/prosedur", f.tindakan ?? ""]] }, { h: "Perjalanan penyakit & terapi" }, { p: f.perjalanan || "-" }, { kv: [["Kondisi saat pulang", f.kondisi || "Perbaikan"], ["Obat pulang", f.terapi ?? ""], ["Instruksi & kontrol", f.instruksi ?? ""]] }, sign];
	}
	const c = pdfBuild({ title, kop, blocks, footer: `${title} · ${f.nama ?? ""} · ${today()}` });
	await pdfSave(hub, c, "Surat", `${title} ${f.nama ?? ""}`);
}
function terbilang(n: number): string { const s = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"]; if (n < 12) return s[n] ?? String(n); if (n < 20) return s[n - 10] + " belas"; if (n < 100) return s[Math.floor(n / 10)] + " puluh" + (n % 10 ? " " + s[n % 10] : ""); return String(n); }
