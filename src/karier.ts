/**
 * MedPro 4.3 — Karier & PPDS: CV dokter otomatis (dari profil, internsip, logbook, SKP/sertifikat), target PPDS &
 * checklist berkas dengan hitung mundur, pelacak skor TOEFL/TPA, latihan wawancara (kartu acak + timer), dan
 * surat lamaran kerja. Persyaratan PPDS berbeda tiap universitas/prodi — selalu cek pengumuman resmi.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { tabHub } from "./tab-hub";
import { btn, copy, isoDay, note, pdfBuild, pdfSave, store, uid } from "./kit";
import { med } from "./medis";
import { logbook, LogEntry } from "./f-logbook";
import { ints, CODES, Code } from "./internsip";
import { play } from "./sound";

interface Row { id: string; a: string; b: string; c: string }
interface Target { id: string; prodi: string; univ: string; dl: string; st: number }
interface Score { id: string; kind: string; date: string; v: number }
interface KS {
	cv: { nama: string; gelar: string; ttl: string; alamat: string; hp: string; email: string; ringkas: string; skill: string; bahasa: string; pend: Row[]; kerja: Row[]; latih: Row[]; org: Row[]; publ: Row[] };
	tg: Target[]; berkas: Record<string, boolean>; extra: string[]; sc: Score[]; goal: Record<string, number>;
	iv: { cat: string; cur: number; flip: boolean; ans: Record<number, string>; done: Record<number, boolean>; t: number; run: number };
	lm: { pos: string; inst: string; addr: string; src: string; kota: string; lamp: Record<string, boolean> };
}
const ks = (hub: HubView) => store<KS>(hub, "karier", () => ({
	cv: { nama: "", gelar: "", ttl: "", alamat: "", hp: "", email: "", ringkas: "", skill: "", bahasa: "Indonesia (aktif), Inggris", pend: [], kerja: [], latih: [], org: [], publ: [] },
	tg: [], berkas: {}, extra: [], sc: [], goal: { TOEFL: 500, TPA: 500 },
	iv: { cat: "", cur: 0, flip: false, ans: {}, done: {}, t: 120, run: 0 },
	lm: { pos: "Dokter Umum", inst: "", addr: "", src: "", kota: "", lamp: {} },
}));
const sv = (hub: HubView) => hub.plugin.requestSave();
const daysTo = (iso: string) => Math.ceil((+new Date(iso + "T00:00:00") - Date.now()) / 864e5);

export function renderKarier(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const near = s.tg.filter((t) => t.dl && daysTo(t.dl) >= 0).sort((a, b) => a.dl.localeCompare(b.dl))[0];
	tabHub(hub, el, {
		key: "karier", title: "Karier & PPDS", icon: "briefcase", color: "#7c3aed",
		sub: "CV dokter otomatis, target PPDS & berkas, latihan wawancara, surat lamaran kerja",
		tabs: [
			{ id: "cv", emoji: "📄", label: "CV dokter", desc: `${cvPct(hub)}% lengkap`, icon: "file-user", render: cvTab },
			{ id: "ppds", emoji: "🎯", label: "Target & berkas", desc: near ? `${daysTo(near.dl)} hari lagi` : "PPDS / beasiswa", icon: "target", badge: near && daysTo(near.dl) <= 30 ? `${daysTo(near.dl)}h` : undefined, render: ppdsTab },
			{ id: "iv", emoji: "🎤", label: "Latihan wawancara", desc: `${Object.values(s.iv.done).filter(Boolean).length}/${QS.length} dilatih`, icon: "mic", render: ivTab },
			{ id: "lamar", emoji: "✉️", label: "Surat lamaran", desc: "Kerja dokter umum", icon: "mail", render: lamarTab },
		],
	});
}

// ================================================================== CV
const CVF: [keyof KS["cv"], string, string][] = [["nama", "Nama lengkap", "dr. Andi Pratama"], ["gelar", "Gelar / profesi", "Dokter umum"], ["ttl", "Tempat, tanggal lahir", "Makassar, 1 Januari 1999"], ["alamat", "Domisili", "Kota …"], ["hp", "Telepon / WA", "08…"], ["email", "Email", "nama@email.com"]];
const SECS: [("pend" | "kerja" | "latih" | "org" | "publ"), string, string, [string, string, string]][] = [
	["pend", "🎓", "Pendidikan", ["Tahun", "Institusi", "Keterangan (IPK, predikat)"]],
	["kerja", "🏥", "Pengalaman kerja & internsip", ["Periode", "Posisi & instansi", "Uraian singkat"]],
	["latih", "📜", "Pelatihan & sertifikat", ["Tahun", "Nama pelatihan", "Penyelenggara / masa berlaku"]],
	["org", "🤝", "Organisasi & kegiatan", ["Periode", "Organisasi / kegiatan", "Peran"]],
	["publ", "📚", "Publikasi, penelitian & prestasi", ["Tahun", "Judul / prestasi", "Jurnal / penyelenggara"]],
];
function cvPct(hub: HubView): number {
	const c = ks(hub).cv; const parts = [...CVF.map(([k]) => !!String(c[k]).trim()), !!c.ringkas.trim(), c.pend.length > 0, c.kerja.length > 0, c.latih.length > 0, !!c.skill.trim()];
	return Math.round((parts.filter(Boolean).length / parts.length) * 100);
}
function stats(hub: HubView): { kasus: number; tind: number; per: Record<string, number> } {
	const E = logbook(hub).entries as (LogEntry & { code?: Code })[];
	const per: Record<string, number> = {};
	for (const e of E) if (e.kind === "kasus" && e.code) per[e.code] = (per[e.code] ?? 0) + 1;
	return { kasus: E.filter((e) => e.kind === "kasus").length, tind: E.filter((e) => e.kind === "tindakan").length, per };
}
function autoFill(hub: HubView) {
	const s = ks(hub); const c = s.cv; const d = med(hub.plugin).doc; const I = ints(hub);
	let n = 0;
	if (!c.nama && (I.name || d?.name)) { c.nama = I.name || (d!.name.toLowerCase().startsWith("dr") ? d!.name : `dr. ${d!.name}`); n++; }
	if (!c.gelar) { c.gelar = "Dokter umum"; n++; }
	if (!c.hp && d?.phone) { c.hp = d.phone; n++; }
	if (!c.alamat && d?.city) { c.alamat = d.city; n++; }
	if (I.start && (I.rs || I.pkm) && !c.kerja.some((r) => /internsip/i.test(r.b))) {
		const a = new Date(I.start); const b = new Date(a); b.setMonth(b.getMonth() + (I.months || 12));
		const f = (x: Date) => x.toLocaleDateString("id-ID", { month: "short", year: "numeric" });
		const st = stats(hub);
		const det = st.kasus ? `Menangani ${st.kasus} kasus (${CODES.filter(([k]) => st.per[k]).map(([k, l]) => `${l.toLowerCase()} ${st.per[k]}`).join(", ")})${st.tind ? ` dan ${st.tind} tindakan` : ""}; kegiatan UKM puskesmas & mini project` : "Pelayanan UKP rumah sakit & UKM puskesmas, mini project";
		c.kerja.unshift({ id: uid(), a: `${f(a)} – ${f(b)}`, b: `Dokter internsip — ${[I.rs, I.pkm].filter(Boolean).join(" & ")}`, c: det }); n++;
	}
	const docs = (med(hub.plugin) as unknown as { skpTrack?: { docs: { jenis: string; no: string; tempat: string; until: string }[] } }).skpTrack?.docs ?? [];
	for (const x of docs) { if (/^(SIP|STR)$/.test(x.jenis)) continue; if (c.latih.some((r) => r.b === x.jenis)) continue; c.latih.push({ id: uid(), a: "", b: x.jenis, c: x.until ? `berlaku s.d. ${new Date(x.until).toLocaleDateString("id-ID", { month: "long", year: "numeric" })}` : x.tempat }); n++; }
	if (!c.ringkas) { c.ringkas = "Dokter umum yang terbiasa bekerja di IGD, rawat inap, dan puskesmas; terampil dalam kegawatdaruratan dasar, komunikasi efektif dengan pasien dan tim, serta berorientasi pada keselamatan pasien."; n++; }
	sv(hub); new Notice(n ? `✨ ${n} bagian CV terisi dari data MedPro` : "Tidak ada data baru untuk diisi");
}
function cvTab(hub: HubView, el: HTMLElement) {
	const s = ks(hub); const c = s.cv; const p = cvPct(hub);
	const top = el.createDiv("mp-kr-top");
	const ring = top.createDiv("mp-kr-ring"); ring.style.setProperty("--p", String(p / 100)); ring.createSpan({ text: `${p}%` });
	const tt = top.createDiv("mp-kr-tt"); tt.createDiv({ cls: "mp-kr-t1", text: p >= 90 ? "CV siap dikirim 🎉" : "Lengkapi CV Anda" }); tt.createDiv({ cls: "mp-kr-t2", text: "Isian tersimpan otomatis. Ambil data dari profil dokter, internsip, logbook, dan sertifikat SKP." });
	const r0 = tt.createDiv("mp-in-arow");
	btn(r0, "Isi otomatis dari MedPro", "sparkles", () => { autoFill(hub); hub.renderPage(); }, "primary");
	btn(r0, "Unduh PDF", "file-down", () => void cvPdf(hub), "soft");
	const st = stats(hub);
	if (st.kasus || st.tind) { const b = el.createDiv("mp-kr-stat"); b.setText(`📊 Dari logbook: ${st.kasus} kasus · ${st.tind} tindakan${Object.keys(st.per).length ? " · " + CODES.filter(([k]) => st.per[k]).map(([k, , e]) => `${e} ${st.per[k]}`).join("  ") : ""}`); }
	const g = el.createDiv("mp-in-g2");
	for (const [k, l, ph] of CVF) { const f = g.createDiv("mp-k-field"); f.createEl("label", { cls: "mp-k-label", text: l }); const i = f.createEl("input", { cls: "mp-k-in", type: "text", attr: { placeholder: ph } }); i.value = String(c[k]); i.oninput = () => { (c[k] as string) = i.value; sv(hub); }; }
	const ta = (l: string, k: "ringkas" | "skill" | "bahasa", ph: string, rows = 3) => { const f = el.createDiv("mp-k-field"); f.createEl("label", { cls: "mp-k-label", text: l }); const t = f.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: String(rows), placeholder: ph } }); t.value = c[k]; t.oninput = () => { c[k] = t.value; sv(hub); }; };
	ta("Ringkasan profil (2–3 kalimat)", "ringkas", "Siapa Anda, kekuatan utama, tujuan karier");
	for (const [k, e, l, hd] of SECS) {
		const sec = el.createDiv("mp-kr-sec");
		const h = sec.createDiv("mp-kr-sh"); h.createSpan({ text: `${e} ${l}` }); h.createSpan({ cls: "mp-kr-n", text: String(c[k].length) });
		for (const r of c[k]) {
			const row = sec.createDiv("mp-kr-row");
			const mk = (v: string, ph: string, on: (x: string) => void, cls: string) => { const i = row.createEl("input", { cls: "mp-kr-in " + cls, type: "text", attr: { placeholder: ph } }); i.value = v; i.oninput = () => { on(i.value); sv(hub); }; };
			mk(r.a, hd[0], (x) => (r.a = x), "is-a"); mk(r.b, hd[1], (x) => (r.b = x), "is-b"); mk(r.c, hd[2], (x) => (r.c = x), "is-c");
			const x = row.createEl("button", { cls: "mp-in-x", attr: { "aria-label": "Hapus" } }); setIcon(x, "x"); x.onclick = () => { c[k] = c[k].filter((y) => y.id !== r.id); sv(hub); hub.renderPage(); };
		}
		const ad = sec.createEl("button", { cls: "mp-kr-add", text: `＋ Tambah ${l.toLowerCase().split(" ")[0]}` }); ad.onclick = () => { c[k].push({ id: uid(), a: "", b: "", c: "" }); sv(hub); hub.renderPage(); };
	}
	ta("Keterampilan klinis & lainnya", "skill", "mis. ACLS/ATLS, USG POCUS dasar, hecting, pemasangan WSD, Ms Office, analisis data (SPSS)");
	ta("Bahasa", "bahasa", "Indonesia (aktif), Inggris (TOEFL …)", 2);
}
async function cvPdf(hub: HubView) {
	const c = ks(hub).cv;
	if (!c.nama.trim()) { new Notice("Isi nama dulu (atau ketuk Isi otomatis)."); return; }
	const blocks: Parameters<typeof pdfBuild>[0]["blocks"] = [
		{ p: [c.gelar, c.ttl].filter(Boolean).join(" · "), style: "bold" },
		{ p: [c.alamat, c.hp, c.email].filter(Boolean).join(" · ") },
	];
	if (c.ringkas.trim()) blocks.push({ h: "Profil" }, { p: c.ringkas.trim() });
	for (const [k, , l] of SECS) { const rows = c[k].filter((r) => r.a || r.b || r.c); if (!rows.length) continue; blocks.push({ h: l }); for (const r of rows) { blocks.push({ h2: [r.a, r.b].filter(Boolean).join("  —  ") }); if (r.c) blocks.push({ p: r.c }); } }
	if (c.skill.trim()) blocks.push({ h: "Keterampilan" }, { list: c.skill.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean) });
	if (c.bahasa.trim()) blocks.push({ h: "Bahasa" }, { p: c.bahasa.trim() });
	const doc = pdfBuild({ title: c.nama.trim(), blocks, footer: `CV ${c.nama.trim()}` });
	await pdfSave(hub, doc, "Karier", `CV ${c.nama.replace(/[^\w\s.-]/g, "").trim()}`);
}

// ================================================================== PPDS
const STAGES = ["Persiapan", "Mendaftar", "Tes tulis", "Wawancara", "Pengumuman"];
const BERKAS: [string, string][] = [
	["ijazah", "Ijazah & transkrip dokter (legalisir)"], ["str", "STR aktif"], ["intern", "Sertifikat selesai internsip"], ["rekom", "Surat rekomendasi (2–3 orang)"],
	["sehat", "Surat sehat jasmani & rohani"], ["napza", "Surat bebas narkoba"], ["toefl", "Sertifikat TOEFL / IELTS (skor minimal sesuai prodi)"], ["tpa", "Sertifikat TPA / tes potensi akademik"],
	["acls", "Sertifikat ACLS / ATLS / BTCLS"], ["cv", "CV & pas foto"], ["esai", "Esai motivasi / rencana studi"], ["izin", "Izin atasan / instansi (bila terikat)"],
	["ktp", "KTP, KK & akta kelahiran"], ["kerja", "Bukti pengalaman kerja (bila disyaratkan)"], ["dana", "Surat jaminan biaya / beasiswa"],
];
function ppdsTab(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	el.createDiv({ cls: "mp-pz-sec", text: "Target pendaftaran" });
	const tl = el.createDiv("mp-kr-tg");
	for (const t of s.tg) {
		const d = t.dl ? daysTo(t.dl) : NaN;
		const c = tl.createDiv("mp-kr-tc" + (isFinite(d) && d <= 14 && d >= 0 ? " is-hot" : "") + (t.st >= 4 ? " is-done" : ""));
		const h = c.createDiv("mp-kr-tch");
		const cd = h.createDiv("mp-kr-cd"); cd.createDiv({ cls: "mp-kr-cdn", text: isFinite(d) ? (d < 0 ? "lewat" : String(d)) : "–" }); cd.createDiv({ cls: "mp-kr-cdl", text: isFinite(d) && d >= 0 ? "hari lagi" : "deadline" });
		const f = h.createDiv("mp-kr-tf");
		const inp = (v: string, ph: string, on: (x: string) => void, type = "text") => { const i = f.createEl("input", { cls: "mp-kr-in", type, attr: { placeholder: ph } }); i.value = v; i.onchange = () => { on(i.value); sv(hub); if (type === "date") hub.renderPage(); }; };
		inp(t.prodi, "Prodi (mis. Ilmu Penyakit Dalam)", (x) => (t.prodi = x)); inp(t.univ, "Universitas", (x) => (t.univ = x)); inp(t.dl, "", (x) => (t.dl = x), "date");
		const x = h.createEl("button", { cls: "mp-in-x", attr: { "aria-label": "Hapus target" } }); setIcon(x, "trash-2"); x.onclick = () => { s.tg = s.tg.filter((y) => y.id !== t.id); sv(hub); hub.renderPage(); };
		const stp = c.createDiv("mp-kr-stp");
		STAGES.forEach((l, i) => { const b = stp.createEl("button", { cls: "mp-kr-sp" + (i <= t.st ? " is-on" : "") + (i === t.st ? " is-cur" : ""), text: l }); b.onclick = () => { t.st = i; play("click"); sv(hub); hub.renderPage(); }; });
	}
	const ad = el.createEl("button", { cls: "mp-kr-add", text: "＋ Tambah target (prodi / beasiswa / lowongan)" }); ad.onclick = () => { s.tg.push({ id: uid(), prodi: "", univ: "", dl: "", st: 0 }); sv(hub); hub.renderPage(); };
	// berkas
	const all: [string, string][] = [...BERKAS, ...s.extra.map((x, i) => [`x${i}`, x] as [string, string])];
	const n = all.filter(([k]) => s.berkas[k]).length;
	const bh = el.createDiv("mp-kr-bh"); bh.createSpan({ cls: "mp-pz-sec", text: "Checklist berkas" }); bh.createSpan({ cls: "mp-kr-n", text: `${n}/${all.length}` });
	const bar = el.createDiv("mp-in-bar"); bar.createDiv().style.width = `${(n / all.length) * 100}%`;
	const bl = el.createDiv("mp-kr-bl");
	for (const [k, l] of all) { const b = bl.createEl("button", { cls: "mp-bc-ck" + (s.berkas[k] ? " is-on" : "") }); b.createSpan({ cls: "mp-bc-ckb", text: s.berkas[k] ? "✓" : "" }); b.createSpan({ text: l }); b.onclick = () => { s.berkas[k] = !s.berkas[k]; play(s.berkas[k] ? "coin" : "click"); sv(hub); hub.renderPage(); }; }
	const ar = el.createDiv("mp-kr-row");
	const ai = ar.createEl("input", { cls: "mp-kr-in is-b", type: "text", attr: { placeholder: "Berkas lain yang disyaratkan… (Enter)" } });
	ai.onkeydown = (e) => { if (e.key === "Enter" && ai.value.trim()) { s.extra.push(ai.value.trim()); sv(hub); hub.renderPage(); } };
	note(el, "Persyaratan berbeda tiap universitas, prodi, dan jalur (mandiri, beasiswa LPDP/Kemenkes, dll.) — cocokkan dengan pengumuman resmi.", "amber", "alert-triangle");
	// skor
	el.createDiv({ cls: "mp-pz-sec", text: "Skor tes" });
	const sg = el.createDiv("mp-kr-sg");
	for (const kind of ["TOEFL", "TPA"]) {
		const xs = s.sc.filter((x) => x.kind === kind).sort((a, b) => a.date.localeCompare(b.date));
		const last = xs[xs.length - 1]; const best = xs.reduce((m, x) => Math.max(m, x.v), 0); const goal = s.goal[kind] ?? 500;
		const c = sg.createDiv("mp-kr-sc");
		const h = c.createDiv("mp-kr-sch"); h.createSpan({ cls: "mp-kr-scn", text: kind });
		const gi = h.createEl("input", { cls: "mp-kr-goal", type: "number", attr: { "aria-label": "Target" } }); gi.value = String(goal); gi.onchange = () => { s.goal[kind] = parseFloat(gi.value) || goal; sv(hub); hub.renderPage(); };
		h.createSpan({ cls: "mp-kr-scg", text: "target" });
		c.createDiv({ cls: "mp-kr-scv" + (best >= goal ? " is-ok" : ""), text: last ? String(last.v) : "–" });
		c.createDiv({ cls: "mp-kr-scs", text: last ? `terakhir ${new Date(last.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} · terbaik ${best}${best >= goal ? " ✓ tercapai" : ` · kurang ${goal - best}`}` : "belum ada skor" });
		if (xs.length > 1) { const ch = c.createDiv("mp-kr-ch"); const mx = Math.max(goal, ...xs.map((x) => x.v)); for (const x of xs.slice(-12)) { const b = ch.createDiv("mp-kr-cb" + (x.v >= goal ? " is-ok" : "")); b.style.height = `${(x.v / mx) * 100}%`; b.title = `${x.date}: ${x.v}`; } }
		const r = c.createDiv("mp-kr-add2");
		const vi = r.createEl("input", { cls: "mp-kr-in", type: "number", attr: { placeholder: "Skor latihan/tes" } });
		const ok = r.createEl("button", { text: "＋" }); ok.onclick = () => { const v = parseFloat(vi.value); if (!isFinite(v)) return; s.sc.push({ id: uid(), kind, date: isoDay(), v }); play("coin"); sv(hub); hub.renderPage(); };
	}
}

// ================================================================== WAWANCARA
const QCAT: [string, string][] = [["diri", "🙋 Tentang diri"], ["mot", "🔥 Motivasi & prodi"], ["klin", "🩺 Klinis & etik"], ["tim", "🤝 Tim & tekanan"], ["masa", "🚀 Rencana ke depan"]];
const QS: [string, string, string][] = [
	["diri", "Ceritakan tentang diri Anda.", "Struktur 60–90 detik: latar pendidikan → pengalaman klinis paling relevan → kekuatan utama → mengapa ini membawa Anda ke sini. Hindari mengulang CV kata per kata."],
	["diri", "Apa kelebihan dan kekurangan Anda?", "Kelebihan + bukti konkret. Kekurangan yang nyata tapi bukan fatal, beserta langkah yang sudah Anda lakukan untuk memperbaikinya."],
	["diri", "Apa pencapaian yang paling Anda banggakan?", "Gunakan STAR: Situasi, Tugas, Aksi Anda, Hasil terukur. Pilih yang menunjukkan kualitas yang dicari prodi."],
	["diri", "Bagaimana Anda mengelola stres dan kelelahan saat jaga?", "Tunjukkan kesadaran diri, strategi konkret (tidur, olahraga, dukungan sejawat), dan kapan Anda meminta bantuan."],
	["diri", "Ceritakan kegagalan atau kesalahan yang pernah Anda alami.", "Akui dengan jujur, fokus pada pembelajaran & perubahan sistem/kebiasaan, bukan menyalahkan orang lain."],
	["mot", "Mengapa Anda memilih spesialisasi ini?", "Pengalaman pribadi/klinis yang memicu minat + pemahaman realistis tentang beban kerja bidang ini + kecocokan dengan kekuatan Anda."],
	["mot", "Mengapa memilih universitas/RS pendidikan ini?", "Sebut hal spesifik: unggulan prodi, kasus, riset, staf pengajar, kebutuhan daerah asal. Riset dulu sebelum wawancara."],
	["mot", "Apa yang Anda ketahui tentang tantangan prodi ini?", "Beban jaga, lama studi, kompetensi yang harus dicapai, isu terkini di bidang tersebut — tunjukkan Anda siap."],
	["mot", "Mengapa kami harus memilih Anda dibanding kandidat lain?", "Ringkas 3 nilai tambah yang terbukti (pengalaman, keterampilan, komitmen) — percaya diri tanpa merendahkan orang lain."],
	["mot", "Bila tidak diterima tahun ini, apa rencana Anda?", "Tunjukkan ketekunan: memperbaiki kekurangan, menambah pengalaman relevan, mencoba lagi."],
	["klin", "Ceritakan kasus paling berkesan selama internsip.", "Pilih kasus yang menunjukkan penalaran klinis & refleksi. Jelaskan apa yang Anda lakukan, hasilnya, dan apa yang Anda pelajari."],
	["klin", "Apa yang Anda lakukan bila senior memberi instruksi yang menurut Anda keliru?", "Keselamatan pasien utama: klarifikasi dengan sopan & data, eskalasi berjenjang bila perlu, dokumentasi. Hindari konfrontasi terbuka."],
	["klin", "Pasien menolak tindakan yang menyelamatkan nyawa. Bagaimana sikap Anda?", "Hormati otonomi bila kompeten; pastikan informasi lengkap & dipahami, cari alasan penolakan, libatkan keluarga, dokumentasikan & surat penolakan."],
	["klin", "Bagaimana Anda menyampaikan kabar buruk kepada keluarga pasien?", "Gunakan kerangka SPIKES: persiapan, persepsi, undangan, pengetahuan, empati, strategi & ringkasan."],
	["klin", "Apa yang Anda lakukan bila melihat sejawat melakukan kesalahan medis?", "Prioritaskan keselamatan pasien, bicarakan langsung secara privat, laporkan sesuai sistem pelaporan insiden (budaya tanpa menyalahkan)."],
	["klin", "Bagaimana sikap Anda terhadap gratifikasi dari perusahaan farmasi?", "Rujuk kode etik (KODEKI) & aturan gratifikasi; utamakan kepentingan pasien dan transparansi."],
	["tim", "Ceritakan pengalaman konflik dalam tim dan cara Anda menyelesaikannya.", "STAR; tekankan komunikasi, mendengar, mencari solusi bersama, dan hasil bagi pasien/tim."],
	["tim", "Bagaimana Anda bekerja dengan perawat dan tenaga kesehatan lain?", "Hormat, komunikasi efektif (SBAR, read-back), menghargai keahlian masing-masing, contoh kolaborasi nyata."],
	["tim", "Bagaimana Anda memprioritaskan bila banyak pasien gawat bersamaan?", "Triase berdasarkan kegawatan (ABCDE), minta bantuan lebih awal, delegasi jelas, komunikasi dengan tim."],
	["tim", "Bagaimana Anda menyeimbangkan pendidikan, pekerjaan, dan keluarga?", "Realistis; sistem dukungan, manajemen waktu, komitmen pada program."],
	["masa", "Di mana Anda melihat diri Anda 10 tahun lagi?", "Visi yang selaras dengan prodi: klinisi, pendidik, peneliti, atau mengabdi di daerah — tunjukkan rencana yang masuk akal."],
	["masa", "Apa kontribusi yang ingin Anda berikan untuk daerah asal / sistem kesehatan?", "Kaitkan dengan kebutuhan nyata (kekurangan spesialis, penyakit dominan daerah) dan rencana konkret."],
	["masa", "Apakah Anda tertarik pada penelitian? Ceritakan pengalaman Anda.", "Sebut penelitian/karya tulis yang pernah dibuat, peran Anda, dan minat riset ke depan yang relevan."],
	["masa", "Bagaimana Anda mengikuti perkembangan ilmu kedokteran terbaru?", "Jurnal, pedoman (PNPK, guideline internasional), seminar/SKP, diskusi kasus — beri contoh terbaru yang Anda baca."],
	["masa", "Apakah ada pertanyaan untuk kami?", "Siapkan 1–2 pertanyaan cerdas tentang program (rotasi, riset, mentoring) — jangan menjawab “tidak ada”."],
];
function ivTab(hub: HubView, el: HTMLElement) {
	const s = ks(hub); const I = s.iv;
	const idxs = QS.map((_, i) => i).filter((i) => !I.cat || QS[i][0] === I.cat);
	if (!idxs.includes(I.cur)) I.cur = idxs[0] ?? 0;
	const cats = el.createDiv("mp-bh-cats");
	for (const [k, l] of [["", "Semua"], ...QCAT] as [string, string][]) { const n = QS.filter((q, i) => (!k || q[0] === k) && I.done[i]).length; const tot = QS.filter((q) => !k || q[0] === k).length; const b = cats.createEl("button", { cls: "mp-bh-cat" + (I.cat === k ? " is-on" : ""), text: `${l} ${n}/${tot}` }); b.onclick = () => { I.cat = k; I.flip = false; sv(hub); hub.renderPage(); }; }
	const q = QS[I.cur];
	const stage = el.createDiv("mp-kr-stage");
	const cardEl = stage.createDiv("mp-kr-card" + (I.flip ? " is-flip" : ""));
	const fr = cardEl.createDiv("mp-kr-face is-front");
	fr.createDiv({ cls: "mp-kr-qc", text: QCAT.find((x) => x[0] === q[0])?.[1] ?? "" });
	fr.createDiv({ cls: "mp-kr-q", text: q[1] });
	fr.createDiv({ cls: "mp-kr-hint", text: "Ketuk kartu untuk melihat tips menjawab" });
	if (I.done[I.cur]) fr.createDiv({ cls: "mp-kr-dn", text: "✓ sudah dilatih" });
	const bk = cardEl.createDiv("mp-kr-face is-back");
	bk.createDiv({ cls: "mp-kr-qc", text: "💡 Tips menjawab" }); bk.createDiv({ cls: "mp-kr-tip", text: q[2] });
	cardEl.onclick = () => { I.flip = !I.flip; cardEl.toggleClass("is-flip", I.flip); play("click"); sv(hub); };
	// timer
	const tm = el.createDiv("mp-kr-tm");
	const tr = tm.createDiv("mp-kr-tr"); const tv = tr.createSpan();
	const draw = () => { const left = I.run ? Math.max(0, I.t - (Date.now() - I.run) / 1000) : I.t; tv.setText(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`); tr.style.setProperty("--p", String(left / 120)); tr.toggleClass("is-low", left <= 20); return left; };
	draw();
	const tb = tm.createDiv("mp-kr-tb");
	const start = tb.createEl("button", { cls: "mp-kr-tbtn is-pri", text: I.run ? "⏸ Jeda" : "▶ Mulai 2 menit" });
	start.onclick = () => { if (I.run) { I.t = Math.max(0, I.t - (Date.now() - I.run) / 1000); I.run = 0; } else { if (I.t <= 0) I.t = 120; I.run = Date.now(); } sv(hub); hub.renderPage(); };
	const rs = tb.createEl("button", { cls: "mp-kr-tbtn", text: "↺" }); rs.onclick = () => { I.t = 120; I.run = 0; sv(hub); hub.renderPage(); };
	if (I.run) { const iv = window.setInterval(() => { if (!tr.isConnected) { window.clearInterval(iv); return; } const l = draw(); if (l <= 0) { window.clearInterval(iv); I.run = 0; I.t = 0; play("chime"); new Notice("⏰ Waktu habis — ringkas jawaban Anda"); sv(hub); } }, 250); }
	// jawaban
	const f = el.createDiv("mp-k-field");
	f.createEl("label", { cls: "mp-k-label", text: "Poin jawaban saya (STAR: Situasi · Tugas · Aksi · Hasil)" });
	const ta = f.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: "4", placeholder: "Tulis poin-poin, bukan naskah — supaya terdengar alami." } });
	ta.value = I.ans[I.cur] ?? ""; ta.oninput = () => { I.ans[I.cur] = ta.value; sv(hub); };
	const r = el.createDiv("mp-kr-nav");
	const pos = idxs.indexOf(I.cur);
	const nb = (t: string, on: () => void, cls = "") => { const b = r.createEl("button", { cls: "mp-kr-nb " + cls, text: t }); b.onclick = on; return b; };
	nb("‹", () => { I.cur = idxs[(pos - 1 + idxs.length) % idxs.length]; I.flip = false; I.t = 120; I.run = 0; sv(hub); hub.renderPage(); });
	nb("🎲 Acak", () => { const pool = idxs.filter((i) => !I.done[i] && i !== I.cur); const arr = pool.length ? pool : idxs; I.cur = arr[Math.floor(Math.random() * arr.length)]; I.flip = false; I.t = 120; I.run = 0; play("click"); sv(hub); hub.renderPage(); });
	nb(I.done[I.cur] ? "✓ Dilatih" : "Tandai dilatih", () => { I.done[I.cur] = !I.done[I.cur]; play(I.done[I.cur] ? "coin" : "click"); sv(hub); hub.renderPage(); }, I.done[I.cur] ? "is-ok" : "is-pri");
	nb("›", () => { I.cur = idxs[(pos + 1) % idxs.length]; I.flip = false; I.t = 120; I.run = 0; sv(hub); hub.renderPage(); });
	el.createDiv({ cls: "mp-kr-pos", text: `Pertanyaan ${pos + 1} dari ${idxs.length}` });
}

// ================================================================== SURAT LAMARAN
const LAMP: [string, string][] = [["cv", "Daftar riwayat hidup (CV)"], ["ijazah", "Fotokopi ijazah & transkrip (legalisir)"], ["str", "Fotokopi STR"], ["intern", "Sertifikat internsip"], ["ktp", "Fotokopi KTP"], ["foto", "Pas foto"], ["sehat", "Surat keterangan sehat"], ["acls", "Sertifikat ACLS/ATLS/BTCLS"], ["skck", "SKCK"]];
function lamarTab(hub: HubView, el: HTMLElement) {
	const s = ks(hub); const L = s.lm; const c = s.cv;
	if (!Object.keys(L.lamp).length) for (const [k] of LAMP.slice(0, 7)) L.lamp[k] = true;
	const g = el.createDiv("mp-in-g2");
	const f = (l: string, k: keyof Omit<KS["lm"], "lamp">, ph: string) => { const x = g.createDiv("mp-k-field"); x.createEl("label", { cls: "mp-k-label", text: l }); const i = x.createEl("input", { cls: "mp-k-in", type: "text", attr: { placeholder: ph } }); i.value = L[k]; i.oninput = () => { L[k] = i.value; sv(hub); pre.setText(letter()); }; };
	f("Posisi yang dilamar", "pos", "Dokter Umum IGD"); f("Instansi tujuan", "inst", "RS … / Klinik …"); f("Alamat instansi", "addr", "Jl. …"); f("Sumber info lowongan", "src", "situs resmi, media sosial, rekan sejawat"); f("Kota (tempat menulis)", "kota", "Makassar");
	const lb = el.createDiv("mp-bh-cats");
	for (const [k, l] of LAMP) { const b = lb.createEl("button", { cls: "mp-bh-cat" + (L.lamp[k] ? " is-on" : ""), text: (L.lamp[k] ? "✓ " : "") + l }); b.onclick = () => { L.lamp[k] = !L.lamp[k]; sv(hub); hub.renderPage(); }; }
	if (!c.nama) note(el, "Lengkapi nama & kontak di tab CV dokter agar surat terisi otomatis.", "amber", "info");
	const letter = () => {
		const nama = c.nama || "dr. …"; const lamp = LAMP.filter(([k]) => L.lamp[k]).map(([, l]) => l);
		const tgl = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
		return [`${L.kota || "…"}, ${tgl}`, "", "Perihal: Lamaran Pekerjaan sebagai " + (L.pos || "Dokter Umum"), "", "Kepada Yth.", `Pimpinan / Direktur ${L.inst || "…"}`, L.addr || "di tempat", "", "Dengan hormat,", "",
			`Berdasarkan informasi lowongan ${L.src ? "dari " + L.src : "yang saya peroleh"}, dengan ini saya bermaksud mengajukan lamaran untuk posisi ${L.pos || "Dokter Umum"} di ${L.inst || "instansi yang Bapak/Ibu pimpin"}. Adapun data diri saya:`, "",
			`Nama          : ${nama}`, `TTL           : ${c.ttl || "…"}`, `Profesi       : ${c.gelar || "Dokter umum"}`, `Alamat        : ${c.alamat || "…"}`, `Telepon/Email : ${[c.hp, c.email].filter(Boolean).join(" / ") || "…"}`, "",
			c.ringkas ? c.ringkas : "Saya telah menyelesaikan program internsip dan memiliki STR aktif, terbiasa bekerja di IGD, rawat inap, maupun puskesmas.",
			"", `Sebagai bahan pertimbangan, bersama ini saya lampirkan:`, ...lamp.map((l, i) => `${i + 1}. ${l}`), "",
			"Besar harapan saya untuk dapat bergabung dan berkontribusi. Saya bersedia mengikuti seluruh tahapan seleksi. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.", "", "Hormat saya,", "", "", nama].join("\n");
	};
	const pre = el.createEl("pre", { cls: "mp-in-msg mp-kr-letter", text: letter() });
	const r = el.createDiv("mp-in-arow");
	btn(r, "Salin surat", "copy", () => void copy(letter()), "primary");
	btn(r, "PDF", "file-text", () => void (async () => { const ls = letter().split("\n"); const doc = pdfBuild({ title: "", blocks: ls.map((l) => (l.trim() ? { p: l, size: 10.5 } : { space: 3 })), footer: "Surat lamaran" }); await pdfSave(hub, doc, "Karier", `Surat lamaran ${(L.inst || "kerja").replace(/[^\w\s.-]/g, "")}`); })(), "soft");
	btn(r, "Email pengantar", "mail", () => void copy(`Yth. Tim Rekrutmen ${L.inst || ""},\n\nBersama email ini saya, ${c.nama || "dr. …"}, mengajukan lamaran untuk posisi ${L.pos || "Dokter Umum"}. Surat lamaran, CV, dan berkas pendukung saya lampirkan dalam satu file PDF.\n\nSaya dapat dihubungi di ${c.hp || "…"}. Terima kasih atas perhatian Bapak/Ibu.\n\nHormat saya,\n${c.nama || "dr. …"}`, "Email pengantar disalin"), "ghost");
}
