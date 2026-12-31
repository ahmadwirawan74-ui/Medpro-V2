/** MedPro 9 — Asisten klinis (fitur 01–05): satu kasus, lima ruang kerja. Papan diagnosis banding ada di berkas ini. */
import { LEVELS, DISEASES, type Disease } from "../med-dis";
import { SYMS, ddxRank, detectSyms, nextQuestions, nrmK, symL, type Rank } from "../f-ddx";
import { identitas, keCppt, namaP, pasienAktif } from "../ct/simpan";
import { sysColor } from "../med-ui";
import { openDisease } from "../medis3";
import { ageYears } from "../klinik";
import { btn, butirMenu, chip, copy, dsPopover, dsToast, empty, gudang, ib, icon, isian, judul, kepala, pane, search, simpan, tabs, tanyaYa, teks, type HubView } from "./dasar";
import { selaraskanKasus } from "../padu/bahan";
import { setTab, tabOf } from "./galeri";
import { LAJUR, gejalaDz, kalimat, kasus, labelTemu, mulaiBaru, polaTemu, setTemu, soap, temuan, usiaAngka, type Kasus, type St } from "./kasus";
import { renderAnam, ringkasAnam } from "./anam";
import { renderBahaya } from "./bahaya";
import { renderGejala } from "./gejala";
import { renderLangkah } from "./langkah";

const TAB: { id: string; label: string; icon: string }[] = [{ id: "papan", label: "Diagnosis banding", icon: "columns-3" }, { id: "gejala", label: "Peta gejala", icon: "person-standing" }, { id: "anamnesis", label: "Anamnesis", icon: "messages-square" }, { id: "bahaya", label: "Tanda bahaya", icon: "siren" }, { id: "langkah", label: "Langkah berikutnya", icon: "waypoints" }];
export function renderNalar(hub: HubView, el: HTMLElement) {
	const t0 = tabOf(hub, "mnalar", "papan"), t = TAB.some((x) => x.id === t0) ? t0 : "papan", k = kasus(hub); selaraskanKasus(hub, k); if (k.usia && k.ttv.usia === undefined) k.ttv.usia = usiaAngka[k.usia];
	kepala(hub, el, "mnalar", { tab: t, sub: "Membantu menyusun penalaran. Keputusan tetap pada pemeriksaan Anda." }); konteks(hub, el, k);
	tabs(el, TAB, t, (x) => { setTab(hub, "mnalar", x); hub.renderPage(); }); const b = el.createDiv("mp-9-nal");
	({ papan, gejala: renderGejala, anamnesis: renderAnam, bahaya: renderBahaya, langkah: renderLangkah } as Record<string, (h: HubView, e: HTMLElement, k: Kasus) => void>)[t](hub, b, k);
}

// ---------------------------------------------------------------- pita konteks kasus
const USIA: [Kasus["usia"], string][] = [["bayi", "Bayi"], ["anak", "Anak"], ["dewasa", "Dewasa"], ["lansia", "Lansia"]];
function konteks(hub: HubView, el: HTMLElement, k: Kasus) {
	const w = el.createDiv("mp-9-kt"), a = w.createDiv("a"), isi = a.createEl("input", { cls: "cc", type: "text", value: k.cc, attr: { placeholder: "Keluhan utama, mis. demam 5 hari dan bintik merah", "aria-label": "Keluhan utama" } });
	isi.onchange = () => { k.cc = isi.value.trim(); let n = 0; for (const x of detectSyms(k.cc)) if (!k.temu[x]) { k.temu[x] = "ada"; n++; } simpan(hub); if (n) { dsToast(hub.contentEl, `${n} temuan dibaca dari keluhan. Periksa lagi di papan.`, { kind: "info" }); } hub.renderPage(); };
	const r = a.createDiv("r"); ib(r, "sliders-horizontal", "Data kasus", (e) => dsPopover(hub.contentEl, e.currentTarget as HTMLElement, (p) => detail(hub, p, k))); ib(r, "ellipsis", "Pilihan kasus", (e) => dsPopover(hub.contentEl, e.currentTarget as HTMLElement, (p, tutup) => menu(hub, p, k, tutup)));
	const c = w.createDiv("c"); const us = c.createDiv("mp-9-chips is-gulir"); for (const [v, t] of USIA) chip(us, t, k.usia === v, () => { k.usia = v; k.ttv.usia = usiaAngka[v]; simpan(hub); hub.renderPage(); });
	for (const [v, t] of [["L", "Laki-laki"], ["P", "Perempuan"]] as const) chip(us, t, k.jk === v, () => { k.jk = k.jk === v ? "" : v; if (k.jk !== "P") k.hamil = false; simpan(hub); hub.renderPage(); }); if (k.jk === "P") chip(us, "Hamil", k.hamil, () => { k.hamil = !k.hamil; simpan(hub); hub.renderPage(); }, { ikon: "baby" });
	const v = k.ttv, L = [v.td && `TD ${v.td}`, v.n && `N ${v.n}`, v.rr && `RR ${v.rr}`, v.s && `S ${String(v.s).replace(".", ",")}`, v.spo2 && `SpO₂ ${v.spo2}%`, v.gcs && `GCS ${v.gcs}`].filter(Boolean); if (L.length) c.createDiv({ cls: "v mp-9-angka", text: L.join(" · ") });
}
function detail(hub: HubView, p: HTMLElement, k: Kasus) {
	p.addClass("mp-9-ktd"); const s = () => simpan(hub), g = p.createDiv("g"); const n = (l: string, key: "n" | "rr" | "s" | "spo2" | "gcs", u: string) => isian(g, l, k.ttv[key] as number, (v) => { k.ttv[key] = Number.isFinite(v) ? v : undefined; s(); }, { u, opsional: true });
	teks(g, "Tekanan darah", k.ttv.td ?? "", (v) => { k.ttv.td = v; s(); }, { ph: "120/80" }); n("Nadi", "n", "/menit"); n("Napas", "rr", "/menit"); n("Suhu", "s", "°C"); n("SpO₂", "spo2", "%"); n("GCS", "gcs", ""); isian(g, "Usia pasti", k.ttv.usia, (v) => { k.ttv.usia = Number.isFinite(v) ? v : undefined; s(); }, { u: "tahun", opsional: true });
	const h = p.createDiv("h"); teks(h, "Onset", k.onset, (v) => { k.onset = v; s(); }, { ph: "mendadak, perlahan" }); teks(h, "Durasi", k.durasi, (v) => { k.durasi = v; s(); }, { ph: "3 hari" }); teks(h, "Faktor risiko", k.faktor, (v) => { k.faktor = v; s(); }); teks(h, "Riwayat penyakit", k.rpd, (v) => { k.rpd = v; s(); }); teks(h, "Pemeriksaan fisik", k.pf, (v) => { k.pf = v; s(); }, { rows: 2 }); teks(h, "Pemeriksaan penunjang", k.pj, (v) => { k.pj = v; s(); }, { rows: 2 }); btn(p, "Selesai", "check", () => { document.body.click(); hub.renderPage(); }, "primary", { sm: true });
}
interface Simpanan { id: string; t: number; cc: string; usia: string; jk: string; temu: Record<string, St>; khusus: { id: string; l: string }[]; kerja: string; cmp: string[] }
export const kasusBelajar = (hub: HubView) => gudang<{ L: Simpanan[] }>(hub, "belajar", "kasusddx", () => ({ L: [] }));
function menu(hub: HubView, p: HTMLElement, k: Kasus, tutup: () => void) {
	const a = pasienAktif(hub), T = () => { const x = soap(k, ringkasAnam(k)); return [x.s && `S:\n${x.s}`, x.o && `O:\n${x.o}`, x.a && `A:\n${x.a}`].filter(Boolean).join("\n\n"); };
	if (a) butirMenu(p, "user", `Ambil usia dan jenis kelamin ${namaP(hub, a)}`, () => { tutup(); const y = ageYears(a); k.usia = y < 1 ? "bayi" : y < 18 ? "anak" : y >= 60 ? "lansia" : "dewasa"; k.ttv.usia = y; k.jk = (a.sex as Kasus["jk"]) || ""; k.pid = a.id; simpan(hub); hub.renderPage(); }, { sub: identitas(a) });
	butirMenu(p, "clipboard-plus", "Kirim ringkasan ke CPPT", () => { tutup(); const x = T(); if (!x) { dsToast(hub.contentEl, "Belum ada isi untuk dikirim", { kind: "info" }); return; } void keCppt(hub, x, { pid: k.pid }); }); butirMenu(p, "copy", "Salin sebagai SOAP", () => { tutup(); copy(T(), "Ringkasan disalin"); });
	butirMenu(p, "bookmark-plus", "Simpan sebagai kasus belajar", () => { tutup(); kasusBelajar(hub).L.unshift({ id: k.id + Date.now().toString(36), t: Date.now(), cc: k.cc || "Kasus tanpa judul", usia: k.usia, jk: k.jk, temu: { ...k.temu }, khusus: [...k.khusus], kerja: k.kerja, cmp: [...k.cmp] }); simpan(hub); dsToast(hub.contentEl, "Tersimpan tanpa identitas pasien", { kind: "success" }); hub.renderPage(); }, { sub: "Tanpa nama dan nomor rekam medis" });
	const L = kasusBelajar(hub).L; if (L.length) { p.createDiv({ cls: "mp-9-mj", text: "Kasus belajar" }); for (const x of L.slice(0, 6)) butirMenu(p, "folder-open", x.cc.length > 34 ? x.cc.slice(0, 33) + "…" : x.cc, () => { tutup(); mulaiBaru(hub); Object.assign(kasus(hub), { cc: x.cc, usia: x.usia, jk: x.jk, temu: { ...x.temu }, khusus: [...x.khusus], kerja: x.kerja, cmp: [...x.cmp] }); simpan(hub); hub.renderPage(); }, { sub: `${Object.keys(x.temu).length} temuan` }); }
	butirMenu(p, "rotate-ccw", "Kosongkan kasus", async () => { tutup(); if (await tanyaYa(hub, "Kosongkan kasus ini?", "Temuan, jawaban anamnesis, peta gejala, dan tanda bahaya pada kasus kerja ini dihapus. Kasus belajar yang tersimpan tidak ikut terhapus.", "Kosongkan", true)) { mulaiBaru(hub); hub.renderPage(); } }, { danger: true });
}

/** Urutan penyakit yang materinya memuat temuan kasus ini. Dipakai papan diagnosis dan ruang pasien. */
export const peringkatKasus = (k: Kasus): Rank[] => { const ada = temuan(k, "ada"), free = [k.faktor, k.rpd, k.pf, k.pj, ...k.khusus.filter((x) => k.temu[x.id] === "ada").map((x) => x.l)].join(" "); if (!ada.length && !free.trim()) return []; return ddxRank(ada.filter((x) => !x.startsWith("x") || SYMS.some((y) => y.id === x)), { free, age: k.usia, sex: k.jk, preg: k.hamil, neg: temuan(k, "tidak") }).filter((r) => !k.buang.includes(r.d.id)); };

// ================================================================ FITUR 01 — papan diagnosis banding
function papan(hub: HubView, el: HTMLElement, k: Kasus) {
	const dua = el.createDiv("mp-9-pp"), kiri = dua.createDiv("kiri"), kanan = dua.createDiv("kanan"), bawah = el.createDiv(); const u = { q: "", buka: "" };
	const semua = () => { board(); hasilnya(); matriks(); };
	// ---- masukan
	const cr = kiri.createDiv("cr"), S = search(cr, "Tambah temuan, mis. batuk darah", "", (q) => { u.q = q; saran(); }), sg = cr.createDiv("sg");
	const tambah = (id: string, s: St = "ada") => { setTemu(hub, k, id, s); u.q = ""; S.value = ""; saran(); semua(); };
	const khusus = (t: string) => { const l = t.trim(); if (!l) return; const id = "x" + Date.now().toString(36); k.khusus.push({ id, l: l[0].toUpperCase() + l.slice(1) }); tambah(id); };
	S.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; const b = sg.querySelector<HTMLElement>("button.o"); if (b) b.click(); else khusus(S.value); });
	const saran = () => {
		sg.empty(); const q = nrmK(u.q.trim()); if (!q) return; const L = SYMS.filter((x) => !k.temu[x.id] && x.g !== "Kelompok" && q.split(/\s+/).every((w) => nrmK(`${x.l} ${x.g}`).includes(w))).slice(0, 7);
		for (const x of L) { const b = sg.createEl("button", { cls: "o", attr: { type: "button" } }); b.createSpan({ cls: "n", text: x.l }); b.createSpan({ cls: "g", text: x.g }); b.onclick = () => tambah(x.id); }
		const c = sg.createEl("button", { cls: "x", attr: { type: "button" } }); icon(c, "plus", 15); c.createSpan({ text: `Tambah "${u.q.trim()}" sebagai temuan sendiri` }); c.onclick = () => khusus(u.q);
	};
	// ---- empat lajur
	const bd = kiri.createDiv("bd"), tq = kiri.createDiv(); const board = () => {
		bd.empty(); for (const [s, l, ic, c] of LAJUR) {
			const z = bd.createDiv({ cls: "lj", attr: { "data-lj": s, role: "list", "aria-label": l } }); z.style.setProperty("--c", c); const h = z.createDiv("h"); icon(h, ic, 15); h.createSpan({ text: l }); const L = temuan(k, s); h.createSpan({ cls: "n", text: String(L.length) }); const isi = z.createDiv("isi");
			for (const id of L) kartu(isi, id, s); if (!L.length) isi.createDiv({ cls: "ks", text: s === "ada" ? "Cari temuan di atas, atau seret ke sini" : "Seret ke sini" });
		}
	};
	const kartu = (h: HTMLElement, id: string, s: St) => {
		const b = h.createDiv({ cls: "kt", attr: { role: "listitem" } }), g = b.createSpan({ cls: "g", attr: { "aria-hidden": "true" } }); icon(g, "grip-vertical", 15); const t = b.createEl("button", { cls: "t", text: labelTemu(k, id), attr: { type: "button", "aria-label": `${labelTemu(k, id)}, ubah status` } });
		t.onclick = () => dsPopover(hub.contentEl, t, (p, tutup) => { for (const [v, l, ic] of LAJUR) if (v !== s) butirMenu(p, ic, l, () => { tutup(); setTemu(hub, k, id, v); semua(); }); butirMenu(p, "trash-2", "Hapus temuan", () => { tutup(); setTemu(hub, k, id, null); semua(); }, { danger: true }); });
		seret(b, g, (st) => { if (st && st !== s) { setTemu(hub, k, id, st as St); semua(); } });
	};
	// ---- hasil
	const peringkat = () => peringkatKasus(k);
	const hasilnya = () => {
		kanan.empty(); tq.empty(); const R = peringkat(), ada = temuan(k, "ada").length; if (!R.length) { empty(kanan, "columns-3", "Papan masih kosong", ada ? "Tidak ada materi penyakit yang memuat temuan ini. Coba istilah lain." : "Tambahkan minimal satu temuan yang ada. Penyakit terkait dan alasannya muncul di sini."); return; }
		const tanya = nextQuestions(R, new Set(Object.keys(k.temu)), 4); if (tanya.length) { const q = tq.createDiv("tq"); q.createDiv({ cls: "h", text: "Tanyakan atau periksa berikutnya" }); for (const id of tanya) { const r = q.createDiv("r"); r.createSpan({ text: symL(id) }); for (const [s, , ic, c] of LAJUR.slice(0, 3)) { const b = ib(r, ic, `${symL(id)}: ${LAJUR.find((x) => x[0] === s)![1].toLowerCase()}`, () => { setTemu(hub, k, id, s); semua(); }); b.style.setProperty("--c", c); } } }
		const gw = R.filter((r) => r.urgent && r.hit.length && r.d.lvl === "3B").slice(0, 4), ln = R.filter((r) => !gw.includes(r)).slice(0, 10);
		if (gw.length) blok("Penting untuk dipertimbangkan", "Kegawatan pada SKDI (3B) yang memuat temuan Anda", gw, "siren"); blok("Penyakit terkait", "Urutan menurut banyaknya dan kekhasan temuan yang cocok, bukan peluang", ln, "list");
		kanan.createEl("p", { cls: "mp-9-ket", text: "Papan ini mencocokkan temuan dengan materi MedPro. Penyakit yang tidak muncul tetap mungkin." });
	};
	const blok = (t: string, s: string, L: Rank[], ic: string) => { if (!L.length) return; const b = kanan.createDiv("bl" + (ic === "siren" ? " is-gawat" : "")); judul(b, t, s); for (const r of L) baris(b, r); };
	const baris = (h: HTMLElement, r: Rank) => {
		const d = r.d, on = u.buka === d.id, x = h.createDiv("dz" + (on ? " is-buka" : "") + (k.kerja === d.name ? " is-kerja" : "")); x.style.setProperty("--c", sysColor(d.sys)); const a = x.createEl("button", { cls: "a", attr: { type: "button", "aria-expanded": String(on) } }), tot = r.hit.length + r.miss.length;
		const pt = a.createSpan({ cls: "pt", attr: { "aria-label": `${r.hit.length} dari ${tot} temuan cocok` } }); for (let i = 0; i < Math.min(tot, 10); i++) pt.createEl("i", { cls: i < r.hit.length ? "is-on" : "" }); const m = a.createSpan("m"); m.createSpan({ cls: "n", text: d.name }); m.createSpan({ cls: "s", text: `${r.hit.length} dari ${tot} temuan cocok${r.neg.length ? `, ${r.neg.length} melemahkan` : ""}` }); icon(a, "chevron-down", 17); a.onclick = () => { u.buka = on ? "" : d.id; hasilnya(); };
		const c = ib(x, "columns-3", k.cmp.includes(d.id) ? "Keluarkan dari matriks" : "Masukkan ke matriks", () => { if (k.cmp.includes(d.id)) k.cmp = k.cmp.filter((y) => y !== d.id); else if (k.cmp.length >= 4) { dsToast(hub.contentEl, "Matriks memuat paling banyak empat penyakit", { kind: "info" }); return; } else k.cmp.push(d.id); simpan(hub); hasilnya(); matriks(); }, { on: k.cmp.includes(d.id) }); c.addClass("cm"); if (!on) return;
		const b = x.createDiv("b"); const al = (ttl: string, ids: string[], cls: string, ic: string, teksnya: (id: string) => string) => { if (!ids.length) return; const g = b.createDiv("al " + cls); const hh = g.createDiv("h"); icon(hh, ic, 14); hh.createSpan({ text: ttl }); for (const id of ids) { const l = g.createDiv("l"); l.createEl("b", { text: labelTemu(k, id) }); l.createSpan({ text: teksnya(id) }); } };
		const sb = (id: string) => { const q = kalimat(d, polaTemu(k, id)); return q ? `"${q.t}" (${q.dari})` : "Disebut pada materi."; };
		al("Mendukung", r.hit, "is-ya", "check", sb); al("Melemahkan", r.neg, "is-tdk", "x", (id) => `Tidak ditemukan pada kasus, padahal materi menyebut: ${sb(id)}`); al("Tidak disebut pada materi", r.miss, "is-net", "minus", () => "Temuan ada pada kasus, tetapi tidak tercantum di materi penyakit ini.");
		const bl = [...gejalaDz(d.id)].filter((id) => (!k.temu[id] || k.temu[id] === "belum" || k.temu[id] === "tahu") && SYMS.find((y) => y.id === id)?.g !== "Kelompok").slice(0, 8); if (bl.length) { const g = b.createDiv("al is-blm"), hh = g.createDiv("h"); icon(hh, "clock-3", 14); hh.createSpan({ text: "Belum diperiksa" }); const cs = g.createDiv("mp-9-chips"); for (const id of bl) chip(cs, symL(id), false, () => { setTemu(hub, k, id, "belum"); semua(); }, { title: "Tambahkan ke lajur Belum diperiksa" }); }
		const pj = [...(d.lab ?? []), ...d.dx].slice(0, 4); if (pj.length) { const g = b.createDiv("al"), hh = g.createDiv("h"); icon(hh, "flask-conical", 14); hh.createSpan({ text: "Pemeriksaan pembeda" }); for (const t of pj) g.createDiv({ cls: "l", text: t }); }
		const f = b.createDiv("f"); btn(f, "Buka materi", "book-open", () => openDisease(hub, d.id), "soft", { sm: true }); btn(f, k.kerja === d.name ? "Batalkan diagnosis kerja" : "Jadikan diagnosis kerja", "target", () => { k.kerja = k.kerja === d.name ? "" : d.name; simpan(hub); hasilnya(); }, "ghost", { sm: true }); btn(f, "Singkirkan", "x", () => { k.buang.push(d.id); k.cmp = k.cmp.filter((y) => y !== d.id); simpan(hub); semua(); }, "ghost", { sm: true });
	};
	// ---- matriks
	const matriks = () => {
		bawah.empty(); if (k.buang.length) { const s = bawah.createDiv("mp-9-sk"); s.createSpan({ text: "Disingkirkan:" }); for (const id of k.buang) { const d = DISEASES.find((x) => x.id === id); if (d) chip(s, d.name, false, () => { k.buang = k.buang.filter((x) => x !== id); simpan(hub); semua(); }, { ikon: "rotate-ccw", title: "Kembalikan ke daftar" }); } }
		const D = k.cmp.map((id) => DISEASES.find((x) => x.id === id)).filter(Boolean) as Disease[]; if (!D.length) return; const p = pane(bawah, { title: "Matriks perbandingan", icon: "columns-3", sub: "Ketuk sel untuk membaca kalimat sumbernya", right: (h) => { btn(h, "Kosongkan", "x", () => { k.cmp = []; simpan(hub); hasilnya(); matriks(); }, "ghost", { sm: true }); } });
		const pilih = [...temuan(k, "ada"), ...temuan(k, "tidak"), ...temuan(k, "tahu"), ...temuan(k, "belum")], beda = SYMS.filter((x) => x.g !== "Kelompok" && !k.temu[x.id]).map((x) => x.id).filter((id) => { const n = D.filter((d) => gejalaDz(d.id).has(id)).length; return D.length > 1 && n > 0 && n < D.length; }).slice(0, 8);
		const w = p.createDiv("mp-9-mx"), g = w.createDiv("g"); g.style.setProperty("--n", String(D.length)); g.createDiv("c is-h"); for (const d of D) { const h = g.createDiv("c is-h"); h.style.setProperty("--c", sysColor(d.sys)); const b = h.createEl("button", { text: d.name, attr: { type: "button" } }); b.onclick = () => openDisease(hub, d.id); h.createSpan({ text: LEVELS[d.lvl] ? `SKDI ${d.lvl}` : "" }); }
		const brs = (id: string, st: St | null) => { const l = g.createDiv("c is-l"); if (st) { const x = LAJUR.find((y) => y[0] === st)!; const s = l.createSpan("s"); s.style.setProperty("--c", x[3]); icon(s, x[2], 13); } l.createSpan({ text: labelTemu(k, id) }); for (const d of D) { const q = kalimat(d, polaTemu(k, id)), c = g.createEl("button", { cls: "c is-s" + (q ? " is-ya" : ""), attr: { type: "button", "aria-label": `${d.name}, ${labelTemu(k, id)}: ${q ? "disebut" : "tidak disebut"} pada materi` } }); icon(c, q ? "check" : "minus", 16); c.onclick = () => dsPopover(hub.contentEl, c, (h) => { h.addClass("mp-9-sel"); h.createEl("b", { text: `${labelTemu(k, id)} pada ${d.name}` }); h.createEl("p", { text: q ? q.t : "Materi MedPro untuk penyakit ini tidak menyebut temuan tersebut. Tidak disebut bukan berarti tidak mungkin." }); if (q) h.createSpan({ text: q.dari }); }); } };
		for (const id of pilih) brs(id, k.temu[id]); if (beda.length) { const s = g.createDiv("c is-pisah"); s.setText("Pembeda yang belum dinilai"); for (const id of beda) brs(id, null); }
		const br = (t: string, f: (d: Disease) => string[]) => { g.createDiv({ cls: "c is-l", text: t }); for (const d of D) { const c = g.createDiv("c is-t"); for (const x of f(d).slice(0, 3)) c.createDiv({ text: x }); } }; br("Pemeriksaan penunjang", (d) => [...(d.lab ?? []), ...d.dx]); br("Rujuk bila", (d) => d.rujuk ?? []);
	};
	semua();
}
/** Seret kartu ke lajur lain (tetikus dan sentuh). Pegangan di kiri kartu supaya halaman tetap bisa digulir. */
export function seret(el: HTMLElement, pegang: HTMLElement, lepas: (lajur: string | null) => void, sel = "[data-lj]", attr = "data-lj") {
	pegang.style.touchAction = "none"; pegang.addEventListener("pointerdown", (e) => {
		if (e.button) return; e.preventDefault(); const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; let g: HTMLElement | null = null, tj: HTMLElement | null = null; const wadah = el.closest<HTMLElement>(".mp") ?? document.body;
		const gerak = (m: PointerEvent) => { if (!g) { if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 5) return; g = el.cloneNode(true) as HTMLElement; g.addClass("mp-9-hantu"); g.style.width = r.width + "px"; wadah.appendChild(g); el.addClass("is-asal"); } const w = wadah.getBoundingClientRect(); g.style.left = m.clientX - dx - w.left + "px"; g.style.top = m.clientY - dy - w.top + "px"; const n = (document.elementFromPoint(m.clientX, m.clientY) as HTMLElement | null)?.closest<HTMLElement>(sel) ?? null; if (n !== tj) { tj?.removeClass("is-tuju"); n?.addClass("is-tuju"); tj = n; } };
		const selesai = (m: PointerEvent) => { window.removeEventListener("pointermove", gerak); window.removeEventListener("pointerup", selesai); window.removeEventListener("pointercancel", selesai); el.removeClass("is-asal"); tj?.removeClass("is-tuju"); if (g) { g.remove(); lepas(m.type === "pointerup" ? tj?.getAttribute(attr) ?? null : null); } };
		window.addEventListener("pointermove", gerak); window.addEventListener("pointerup", selesai); window.addEventListener("pointercancel", selesai);
	});
}
