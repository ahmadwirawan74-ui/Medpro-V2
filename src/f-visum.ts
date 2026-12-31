/**
 * MedPro 1.3 — Visum et repertum (korban hidup): formulir permintaan & identitas, deskripsi luka terstruktur
 * (ditandai langsung di kulit model 3D), kalimat deskripsi otomatis, kesimpulan (jenis kekerasan & kualifikasi luka), PDF.
 * Format mengikuti kaidah penulisan VeR yang lazim di Indonesia (Pro Justitia, pendahuluan, hasil pemeriksaan, kesimpulan, penutup).
 */
import { Notice } from "obsidian";
import { dsBuang } from "./ui/ds";
import type { HubView } from "./hub-view";
import type { Atlas3D } from "./anat3d-viewer";
import { objects, sysGeo } from "./anat3d-store";
import { pasienKini, umurP } from "./padu/pasien";
import { penunjukPasien } from "./shell/state";
import { SEGS, skinMap } from "./f-skinmap";
import { docName } from "./f-common";
import { alertBox, btn, card, docInfo, empty, fmtN, iconBtn, isoDay, note, num, pageHead, pdfBuild, pdfSave, seg, select, store, tabs, text, tgl, uid } from "./kit";

export const WTYPES: [string, string, "tumpul" | "tajam" | "api" | "suhu" | "gigitan"][] = [
	["lecet-geser", "Luka lecet geser", "tumpul"], ["lecet-tekan", "Luka lecet tekan", "tumpul"], ["memar", "Memar", "tumpul"], ["robek", "Luka robek", "tumpul"],
	["tusuk", "Luka tusuk", "tajam"], ["iris", "Luka iris/sayat", "tajam"], ["bacok", "Luka bacok", "tajam"],
	["tembak-masuk", "Luka tembak masuk", "api"], ["tembak-keluar", "Luka tembak keluar", "api"], ["bakar", "Luka bakar", "suhu"], ["gigit", "Luka gigitan", "gigitan"], ["patah", "Patah tulang (klinis/rontgen)", "tumpul"],
];
const KEK: Record<string, string> = { tumpul: "kekerasan tumpul", tajam: "kekerasan tajam", api: "senjata api", suhu: "persentuhan dengan benda bersuhu tinggi", gigitan: "gigitan" };
export interface Wound { id: string; type: string; region: string; coord: string; shape: string; p: number; l: number; d: number; edge: string; angle: string; base: string; around: string; color: string; bridge: boolean; extra: string; pos?: [number, number, number] }
interface VCase { id: string; no: string; date: string; time: string; req: { inst: string; no: string; date: string; officer: string }; vic: { name: string; age: string; sex: "L" | "P" | ""; job: string; addr: string }; hist: string; ku: string; ttv: string; wounds: Wound[]; other: string; tx: string; qual: "ringan" | "sedang" | "berat" | ""; created: number; /** 11.0: pasien yang sedang dikerjakan saat kasus dibuat */ pid?: string }
interface VS { cases: VCase[]; cur: string }
export const vs = (hub: HubView) => store<VS>(hub, "visum", () => ({ cases: [], cur: "" }));
export const VUI = { tab: "form", sel: "", type: "memar" };

/** Pasien berganti: yang terbuka adalah kasus milik pasien itu. Kasus pasien sebelumnya tetap tersimpan di daftar. */
penunjukPasien("visum", (h, pid) => { const s = vs(h), c = s.cases.find((x) => x.id === s.cur); if ((c?.pid ?? "") === pid) return; s.cur = pid ? s.cases.find((x) => x.pid === pid)?.id ?? "" : s.cases.find((x) => !x.pid)?.id ?? ""; VUI.sel = ""; });
/** Belum ada yang ditulis selain identitas yang terisi sendiri. */
const hampa = (c: VCase) => !c.no && !c.hist && !c.wounds.length && !c.other && !c.tx && !c.ttv && !c.req.inst && !c.req.no && !c.req.officer && !c.vic.job && !c.qual;
export function curCase(hub: HubView): VCase {
	const s = vs(hub);
	let c = s.cases.find((x) => x.id === s.cur);
	if (!c) { const p = pasienKini(hub); s.cases = s.cases.filter((x) => !hampa(x)); c = { id: uid(), no: "", date: isoDay(), time: new Date().toTimeString().slice(0, 5), req: { inst: "", no: "", date: "", officer: "" }, vic: { name: p?.name ?? "", age: p ? umurP(p).replace("umur belum diisi", "") : "", sex: p?.sex ?? "", job: "", addr: p?.addr ?? "" }, ...(p ? { pid: p.id } : {}), hist: "", ku: "Kesadaran kompos mentis, tampak sakit ringan.", ttv: "", wounds: [], other: "", tx: "", qual: "", created: Date.now() }; s.cases.unshift(c); s.cur = c.id; hub.plugin.requestSave(); }
	return c;
}
const wname = (t: string) => WTYPES.find((x) => x[0] === t)?.[1] ?? t;
/** Kalimat deskripsi luka bergaya VeR. */
export function woundSentence(w: Wound): string {
	const parts: string[] = [];
	const ukuran = [w.p ? `panjang ${fmtN(w.p, 1)} cm` : "", w.l ? `lebar ${fmtN(w.l, 1)} cm` : "", w.d ? `dalam ${fmtN(w.d, 1)} cm` : ""].filter(Boolean).join(", ");
	parts.push(`Pada ${w.region || "(regio)"}${w.coord ? `, ${w.coord}` : ""}, terdapat ${wname(w.type).toLowerCase()}`);
	if (w.shape) parts.push(`berbentuk ${w.shape}`);
	if (w.type === "memar" && w.color) parts.push(`berwarna ${w.color}`);
	if (w.edge) parts.push(`tepi ${w.edge}`);
	if (w.angle) parts.push(`sudut ${w.angle}`);
	if (w.base) parts.push(`dasar ${w.base}`);
	if (w.bridge) parts.push("terdapat jembatan jaringan");
	if (ukuran) parts.push(`ukuran ${ukuran}`);
	let s = parts.join(", ");
	if (w.around) s += `; di sekitar luka ${w.around}`;
	if (w.extra) s += `. ${w.extra.replace(/\.$/, "")}`;
	return s + ".";
}
export function conclusion(c: VCase): string {
	const kinds = [...new Set(c.wounds.map((w) => WTYPES.find((x) => x[0] === w.type)?.[2]).filter(Boolean) as string[])];
	const list = [...new Set(c.wounds.map((w) => wname(w.type).toLowerCase()))];
	const sex = c.vic.sex === "P" ? "perempuan" : c.vic.sex === "L" ? "laki-laki" : "";
	const q = c.qual === "berat" ? "Luka tersebut telah mengakibatkan luka berat (sesuai kriteria luka berat dalam KUHP), yaitu ……" : c.qual === "sedang" ? "Luka tersebut telah menimbulkan penyakit atau halangan dalam menjalankan pekerjaan jabatan atau pencaharian untuk sementara waktu." : c.qual === "ringan" ? "Luka tersebut tidak menimbulkan penyakit atau halangan dalam menjalankan pekerjaan jabatan atau pencaharian." : "(Kualifikasi luka belum dipilih.)";
	return `Pada pemeriksaan korban ${sex}${c.vic.age ? `, umur ${c.vic.age} tahun` : ""}, ditemukan ${list.join(", ") || "(belum ada temuan)"}${kinds.length ? ` akibat ${kinds.map((k) => KEK[k]).join(" dan ")}` : ""}. ${q}`;
}
const MEMAR = ["merah kebiruan (baru, < 1 hari)", "biru keunguan (1–3 hari)", "kehijauan (4–7 hari)", "kekuningan (7–14 hari)", "kecoklatan (> 14 hari)"];

export function renderVisum(hub: HubView, el: HTMLElement, open3d: () => void) {
	el.addClass("mp-k");
	const s = vs(hub); const c = curCase(hub);
	pageHead(el, { icon: "scale", title: "Visum et repertum", sub: "Korban hidup: identitas & permintaan penyidik, peta luka di model 3D, deskripsi luka otomatis, kesimpulan & kualifikasi luka, PDF Pro Justitia", color: "#334155" });
	const bar = el.createDiv("mp-k-row");
	select(bar, "Kasus", s.cases.map((x) => [x.id, `${x.vic.name || "Tanpa nama"} · ${tgl(new Date(x.date))}`] as [string, string]), c.id, (v) => { s.cur = v; hub.plugin.requestSave(); hub.renderPage(); }, { w: "260px" });
	btn(bar, "Kasus baru", "plus", () => { s.cur = ""; curCase(hub); hub.renderPage(); }, "soft");
	btn(bar, "Tandai luka di tubuh 3D", "person-standing", open3d, "primary");
	tabs(el, [{ id: "form", label: "Identitas & permintaan", icon: "file-signature" }, { id: "luka", label: "Luka", icon: "bandage", n: c.wounds.length }, { id: "hasil", label: "Kesimpulan & PDF", icon: "file-check" }], VUI.tab, (id) => { VUI.tab = id; hub.renderPage(); });
	const sv = () => hub.plugin.requestSave();
	if (VUI.tab === "form") {
		const r = card(el, { title: "Surat permintaan visum", icon: "mail" });
		const a = r.createDiv("mp-k-row");
		text(a, "Instansi peminta", c.req.inst, (v) => { c.req.inst = v; sv(); }, { ph: "Kepolisian Sektor …" });
		text(a, "Nomor surat", c.req.no, (v) => { c.req.no = v; sv(); });
		text(a, "Tanggal surat", c.req.date, (v) => { c.req.date = v; sv(); }, { type: "date", w: "150px" });
		text(a, "Penyidik", c.req.officer, (v) => { c.req.officer = v; sv(); });
		text(r, "Nomor VeR", c.no, (v) => { c.no = v; sv(); }, { ph: "mis. 012/VeR/PKM/XI/2026" });
		const k = card(el, { title: "Identitas korban", icon: "user" });
		const b = k.createDiv("mp-k-row");
		text(b, "Nama", c.vic.name, (v) => { c.vic.name = v; sv(); });
		text(b, "Umur (tahun)", c.vic.age, (v) => { c.vic.age = v; sv(); }, { w: "110px" });
		seg(b, [["L", "Laki-laki"], ["P", "Perempuan"]], (c.vic.sex || "L") as "L" | "P", (v) => { c.vic.sex = v; sv(); }, "Jenis kelamin");
		const b2 = k.createDiv("mp-k-row");
		text(b2, "Pekerjaan", c.vic.job, (v) => { c.vic.job = v; sv(); });
		text(b2, "Alamat", c.vic.addr, (v) => { c.vic.addr = v; sv(); });
		const p = card(el, { title: "Pemeriksaan", icon: "stethoscope" });
		const b3 = p.createDiv("mp-k-row");
		text(b3, "Tanggal periksa", c.date, (v) => { c.date = v; sv(); }, { type: "date", w: "150px" });
		text(b3, "Jam", c.time, (v) => { c.time = v; sv(); }, { type: "time", w: "110px" });
		text(p, "Keterangan korban/pengantar (singkat, tanpa menyimpulkan)", c.hist, (v) => { c.hist = v; sv(); }, { area: true, rows: 2, ph: "Menurut pengakuan korban, ia dipukul dengan tangan kosong pada …" });
		text(p, "Keadaan umum", c.ku, (v) => { c.ku = v; sv(); }, { area: true, rows: 2 });
		text(p, "Tanda vital", c.ttv, (v) => { c.ttv = v; sv(); }, { ph: "TD 120/80 mmHg, nadi 88 x/mnt, napas 18 x/mnt, suhu 36,7 °C" });
		note(el, "VeR hanya dibuat atas permintaan tertulis penyidik. Tulis apa yang dilihat & diukur (objektif), bukan dugaan pelaku/alat.", "amber");
	} else if (VUI.tab === "luka") {
		woundsUI(hub, el, c, () => hub.renderPage());
	} else {
		const q = card(el, { title: "Kualifikasi luka", icon: "scale" });
		seg(q, [["ringan", "Ringan"], ["sedang", "Sedang"], ["berat", "Berat"]], (c.qual || "ringan") as "ringan" | "sedang" | "berat", (v) => { c.qual = v; sv(); hub.renderPage(); }, "");
		note(q, "Ringan: tidak menimbulkan penyakit/halangan pekerjaan. Sedang: menimbulkan penyakit/halangan untuk sementara waktu. Berat: memenuhi kriteria luka berat KUHP (mis. tidak ada harapan sembuh sempurna, kehilangan panca indra, cacat berat, lumpuh, keguguran, bahaya maut).", "slate");
		text(card(el, { title: "Pemeriksaan penunjang & tindakan", icon: "flask-conical" }), "Penunjang / tindakan / pengobatan", c.tx, (v) => { c.tx = v; sv(); }, { area: true, rows: 3, ph: "Rontgen …; luka dijahit 3 jahitan; diberi …" });
		const pv = card(el, { title: "Pratinjau kesimpulan", icon: "file-check" });
		pv.createDiv({ cls: "mp-ver-concl", text: conclusion(c) });
		if (!c.wounds.length) alertBox(el, "amber", "Belum ada luka", ["Tambahkan luka di tab Luka atau ketuk tubuh di model 3D."]);
		btn(el, "Buat PDF visum et repertum", "file-down", () => void verPdf(hub, c), "primary");
	}
}

export function woundsUI(hub: HubView, el: HTMLElement, c: VCase, redraw: () => void, compact = false) {
	const sv = () => hub.plugin.requestSave();
	const add = el.createDiv("mp-k-row");
	select(add, "Jenis luka baru", WTYPES.map((t) => [t[0], t[1]] as [string, string]), VUI.type, (v) => (VUI.type = v));
	btn(add, "Tambah manual", "plus", () => { const w = blank(VUI.type); c.wounds.push(w); VUI.sel = w.id; sv(); redraw(); }, "soft");
	if (!c.wounds.length) { empty(el, "bandage", "Belum ada luka", compact ? "Ketuk kulit model untuk menandai luka." : "Ketuk 'Tandai luka di tubuh 3D' lalu ketuk kulit, atau tambah manual."); return; }
	c.wounds.forEach((w, i) => {
		const open = VUI.sel === w.id;
		const b = el.createDiv("mp-ver-w" + (open ? " is-open" : ""));
		const h = b.createEl("button", { cls: "mp-ver-wh" });
		h.createSpan({ cls: "mp-ver-wn", text: String(i + 1) });
		const t = h.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: `${wname(w.type)} · ${w.region || "regio?"}` }); if (!open) t.createDiv({ cls: "mp-k-muted", text: woundSentence(w) });
		h.onclick = () => { VUI.sel = open ? "" : w.id; redraw(); };
		if (!open) return;
		const r1 = b.createDiv("mp-k-row");
		select(r1, "Jenis", WTYPES.map((x) => [x[0], x[1]] as [string, string]), w.type, (v) => { w.type = v; sv(); redraw(); });
		text(r1, "Regio", w.region, (v) => { w.region = v; sv(); });
		text(b, "Letak (koordinat)", w.coord, (v) => { w.coord = v; sv(); }, { ph: "mis. 4 cm kanan garis pertengahan depan, 6 cm di bawah tulang selangka" });
		const r2 = b.createDiv("mp-k-row");
		num(r2, "Panjang", w.p || "", (v) => { w.p = v; sv(); }, { unit: "cm", w: "100px" });
		num(r2, "Lebar", w.l || "", (v) => { w.l = v; sv(); }, { unit: "cm", w: "100px" });
		num(r2, "Dalam", w.d || "", (v) => { w.d = v; sv(); }, { unit: "cm", w: "100px" });
		text(r2, "Bentuk", w.shape, (v) => { w.shape = v; sv(); }, { ph: "garis/bulat/tidak teratur", w: "160px" });
		if (w.type === "memar") select(b, "Warna memar", [["", "—"], ...MEMAR.map((m) => [m.split(" (")[0], m] as [string, string])], w.color, (v) => { w.color = v; sv(); });
		if (["robek", "tusuk", "iris", "bacok", "tembak-masuk", "tembak-keluar", "gigit"].includes(w.type)) {
			const r3 = b.createDiv("mp-k-row");
			select(r3, "Tepi", [["", "—"], ["rata", "rata"], ["tidak rata", "tidak rata"]], w.edge, (v) => { w.edge = v; sv(); });
			select(r3, "Sudut", [["", "—"], ["lancip", "lancip/tajam"], ["tumpul", "tumpul"], ["satu lancip satu tumpul", "satu lancip, satu tumpul"]], w.angle, (v) => { w.angle = v; sv(); });
			text(r3, "Dasar", w.base, (v) => { w.base = v; sv(); }, { ph: "jaringan bawah kulit/otot/tulang", w: "200px" });
			const bb = b.createEl("button", { cls: "mp-k-chip" + (w.bridge ? " is-on" : ""), text: "Jembatan jaringan" }); bb.onclick = () => { w.bridge = !w.bridge; bb.toggleClass("is-on", w.bridge); sv(); };
		}
		text(b, "Di sekitar luka", w.around, (v) => { w.around = v; sv(); }, { ph: "memar kemerahan, bengkak, kelim lecet…" });
		text(b, "Keterangan lain", w.extra, (v) => { w.extra = v; sv(); });
		b.createDiv({ cls: "mp-ver-sent", text: woundSentence(w) });
		iconBtn(b, "trash-2", "Hapus luka", () => dsBuang(hub.contentEl, () => c.wounds, (L) => { c.wounds = L; sv(); }, w, "Luka", redraw));
	});
	void docName;
}
const blank = (type: string): Wound => ({ id: uid(), type, region: "", coord: "", shape: "", p: 0, l: 0, d: 0, edge: "", angle: "", base: "", around: "", color: "", bridge: false, extra: "" });

async function verPdf(hub: HubView, c: VCase) {
	const d = docInfo(hub); const dn = docName(hub);
	const pemeriksa = `Yang bertanda tangan di bawah ini, ${dn}${d.sip ? ` (SIP ${d.sip})` : ""}, dokter pada ${d.addr || "……"}, atas permintaan tertulis dari ${c.req.inst || "……"} nomor ${c.req.no || "……"} tanggal ${c.req.date ? tgl(new Date(c.req.date)) : "……"}${c.req.officer ? ` (penyidik: ${c.req.officer})` : ""}, telah melakukan pemeriksaan pada tanggal ${tgl(new Date(c.date))} pukul ${c.time} WIB/WITA/WIT terhadap korban dengan identitas:`;
	const blocks = [
		{ p: "PRO JUSTITIA", style: "bold" as const, size: 11 },
		{ p: `Nomor: ${c.no || "……"}`, size: 9.5 },
		{ h: "Pendahuluan" }, { p: pemeriksa },
		{ kv: [["Nama", c.vic.name || "-"], ["Umur", c.vic.age ? `${c.vic.age} tahun` : "-"], ["Jenis kelamin", c.vic.sex === "P" ? "Perempuan" : "Laki-laki"], ["Pekerjaan", c.vic.job || "-"], ["Alamat", c.vic.addr || "-"]] as [string, string][] },
		{ h: "Hasil pemeriksaan" },
		...(c.hist ? [{ p: `Keterangan: ${c.hist}` }] : []),
		{ list: [c.ku, c.ttv ? `Tanda vital: ${c.ttv}.` : "", ...c.wounds.map((w, i) => `Luka ${i + 1}: ${woundSentence(w)}`), c.other].filter(Boolean) },
		...(c.tx ? [{ h2: "Pemeriksaan penunjang & tindakan" }, { p: c.tx }] : []),
		{ h: "Kesimpulan" }, { p: conclusion(c) },
		{ h: "Penutup" }, { p: "Demikian visum et repertum ini dibuat dengan sesungguhnya berdasarkan keilmuan saya dan dengan mengingat sumpah sesuai dengan Lembaran Negara Tahun 1937 Nomor 350." },
		{ sign: { city: d.city, name: dn, sub: d.sip ? `SIP ${d.sip}` : "" } },
	];
	await pdfSave(hub, pdfBuild({ title: "VISUM ET REPERTUM", blocks, footer: "Visum et repertum · rahasia" }), "Visum", `VeR ${c.vic.name || "korban"} ${c.date}`);
	new Notice("PDF VeR dibuat — periksa ulang sebelum ditandatangani.");
}

// ------------------------------------------------------------------ mode 3D
function regionOf(vi: number, p: [number, number, number]): { region: string; coord: string } {
	const sm = skinMap(); const sgi = sm?.seg[vi] ?? 0; let reg = SEGS[sgi] || "kulit";
	const xi = objects().find((o) => o.base === "Xiphoid process")?.c ?? [0, 1.15, 0.1];
	const cl = objects().find((o) => o.base === "Clavicle" && o.side === "r")?.c ?? [-0.08, 1.43, 0.05];
	const side = p[0] < 0 ? "kanan" : "kiri"; const mid = Math.abs(p[0]) * 100;
	let coord = "";
	if (reg === "Badan depan") {
		const umb = xi[1] - 0.18;
		if (p[1] > xi[1]) { reg = `dada ${side}`; coord = `${fmtN(mid, 0)} cm ${side} garis pertengahan depan, ${fmtN((cl[1] - p[1]) * 100, 0)} cm di bawah tulang selangka`; }
		else { reg = p[1] > umb ? `perut ${side} atas` : `perut ${side} bawah`; coord = `${fmtN(mid, 0)} cm ${side} garis pertengahan depan, ${fmtN(Math.abs(p[1] - umb) * 100, 0)} cm di ${p[1] > umb ? "atas" : "bawah"} pusat`; }
	} else if (reg === "Badan belakang") { reg = p[1] > xi[1] ? `punggung ${side} atas` : `pinggang ${side}`; coord = `${fmtN(mid, 0)} cm ${side} garis pertengahan belakang`; }
	else if (/^Kepala/.test(reg)) { reg = reg === "Kepala depan" ? (p[1] > 1.62 ? `dahi ${side}` : `wajah ${side}`) : `kepala belakang ${side}`; coord = `${fmtN(mid, 0)} cm ${side} garis pertengahan`; }
	else reg = reg.toLowerCase().replace(/ depan$/, " sisi depan").replace(/ belakang$/, " sisi belakang");
	return { region: reg, coord };
}
export function visumPick(hub: HubView, v: Atlas3D, ev: { x: number; y: number }, redraw: () => void) {
	const h = v.raycast(ev.x, ev.y, "9"); if (!h) return;
	const c = curCase(hub); const g = sysGeo("9").pos; void g;
	const { region, coord } = regionOf(h.v, h.p as [number, number, number]);
	const w = blank(VUI.type); w.region = region; w.coord = coord; w.pos = [h.p[0], h.p[1], h.p[2]];
	c.wounds.push(w); VUI.sel = w.id; hub.plugin.requestSave();
	v.pins = visumPins(hub); v.requestRender(); redraw();
}
export function visumPins(hub: HubView): Atlas3D["pins"] { return curCase(hub).wounds.map((w, i) => w.pos ? { c: w.pos, text: `${i + 1}`, color: WTYPES.find((x) => x[0] === w.type)?.[2] === "tajam" ? "#dc2626" : "#7c3aed", big: true } : null).filter(Boolean) as Atlas3D["pins"]; }
export function visumPanel(hub: HubView, el: HTMLElement, v: Atlas3D, redraw: () => void) {
	el.createDiv({ cls: "mp-clin-h", text: "⚖️ Peta luka (visum)" });
	el.createDiv({ cls: "mp-k-muted", text: "Pilih jenis luka, lalu ketuk kulit model. Regio & letak terisi otomatis — sesuaikan ukurannya." });
	const c = curCase(hub);
	woundsUI(hub, el, c, () => { v.pins = visumPins(hub); v.requestRender(); redraw(); }, true);
	btn(el, "Buka formulir VeR & PDF", "file-signature", () => { VUI.tab = "hasil"; hub.navigate("mvisum" as never); }, "primary");
}
