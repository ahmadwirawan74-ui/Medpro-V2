/**
 * MedPro 2.2 — Kedokteran keluarga (pembuat genogram interaktif bersimbol standar, Family APGAR, panduan kunjungan
 * rumah, laporan pembinaan keluarga → Markdown/PNG) dan Etika & medikolegal (generator persetujuan/penolakan tindakan,
 * rahasia kedokteran, format visum et repertum, ringkasan UU 17/2023 untuk praktik sehari-hari).
 * Rujukan: McGoldrick & Gerson, Genograms (simbol standar); Smilkstein 1978 (Family APGAR); Duvall (siklus hidup keluarga);
 * Permenkes 290/2008 (persetujuan tindakan kedokteran); Permenkes 36/2012 (rahasia kedokteran); Permenkes 24/2022
 * (rekam medis); UU 17/2023 tentang Kesehatan & PP 28/2024; KODEKI 2012.
 */
import { Notice, TFile, normalizePath } from "obsidian";
import type { HubView } from "./hub-view";
import { isoDay, btn, card, iconBtn, note, select, store, svgToPng, text } from "./kit";
import { md, refPage } from "./f-ref";
import { barisLain } from "./padu/isianlain";
import { bulanP, pasienKini } from "./padu/pasien";
import { copyText } from "./medis";
import { tanya, dsToast } from "./ui/ds";

// ------------------------------------------------------------------ genogram
export interface Person { /** tahun lahir dan letak gambar, dipakai kunjungan rumah */ th?: number; x?: number; y?: number; id: string; name: string; sex: "L" | "P" | "?"; age: string; dead: boolean; cond: string[]; father?: string; mother?: string; spouse?: string; div?: boolean; index?: boolean; gen: number }
export interface Fam { kk: string; addr: string; people: Person[]; apgar: number[]; visit: Record<string, boolean>; holistik: string[]; plan: string; bentuk: string; siklus: string; tgl: string }
/** Umur orang pertama pada genogram mengikuti pasien yang sedang dikerjakan. Tanpa pasien dibiarkan kosong, bukan angka contoh. */
const umurAwal = (hub: HubView): string => { const p = pasienKini(hub), m = p ? bulanP(p) : null; return m === null ? "" : m >= 24 ? String(Math.floor(m / 12)) : `${m} bln`; };
const famHampa = (F: Fam) => F.people.length <= 1 && !F.kk && !F.addr && !F.plan && !F.siklus && !(F.people[0]?.cond.length) && F.apgar.every((x) => x < 0) && !Object.values(F.visit).some(Boolean) && F.holistik.every((x) => !x);
export const fam = (hub: HubView) => store<Fam>(hub, "keluarga", () => ({ kk: "", addr: "", people: [{ id: "p1", name: "Pasien", sex: pasienKini(hub)?.sex || "?", age: umurAwal(hub), dead: false, cond: [], index: true, gen: 0 }], apgar: [-1, -1, -1, -1, -1], visit: {}, holistik: ["", "", "", "", ""], plan: "", bentuk: "Keluarga inti (nuclear family)", siklus: "", tgl: isoDay() }));
export const COND: [string, string][] = [["DM", "#f59e0b"], ["Hipertensi", "#dc2626"], ["Penyakit jantung", "#be123c"], ["Stroke", "#7c3aed"], ["Kanker", "#111827"], ["TB", "#0ea5e9"], ["Gangguan jiwa", "#16a34a"], ["Asma/alergi", "#06b6d4"], ["Penyakit ginjal", "#a16207"], ["Lainnya", "#64748b"]];
const uid = () => "p" + Math.random().toString(36).slice(2, 8);
const condColor = (c: string) => COND.find((x) => x[0] === c)?.[1] ?? "#64748b";

/** Tata letak sederhana per generasi: pasangan berdampingan, anak dikelompokkan di bawah orang tuanya. */
export function genogramSvg(P: Person[]): { svg: string; w: number; h: number } {
	const byId = new Map(P.map((p) => [p.id, p]));
	const gens = [...new Set(P.map((p) => p.gen))].sort((a, b) => a - b);
	const X = new Map<string, number>(); const SP = 96, S = 34;
	for (const g of gens) {
		const row = P.filter((p) => p.gen === g);
		const key = (p: Person) => { const ps = [p.father, p.mother].map((id) => (id ? X.get(id) : undefined)).filter((v): v is number => v !== undefined); if (ps.length) return ps.reduce((a, b) => a + b, 0) / ps.length; const sp = p.spouse ? byId.get(p.spouse) : undefined; if (sp && sp.gen === g) { const ps2 = [sp.father, sp.mother].map((id) => (id ? X.get(id) : undefined)).filter((v): v is number => v !== undefined); if (ps2.length) return ps2.reduce((a, b) => a + b, 0) / ps2.length + 0.5; } return 1e6 + P.indexOf(p); };
		const ordered = [...row].sort((a, b) => key(a) - key(b));
		const out: Person[] = [];
		for (const p of ordered) { if (out.includes(p)) continue; out.push(p); const sp = p.spouse ? byId.get(p.spouse) : undefined; if (sp && sp.gen === g && !out.includes(sp)) out.push(sp); }
		let x = 60; let prevKey = -1;
		out.forEach((p) => { const k = key(p); const want = k < 1e5 ? k - 20 : 0; x = Math.max(x, want, prevKey < 0 ? 60 : x); X.set(p.id, x); prevKey = k; x += SP; });
	}
	const minX = Math.min(...[...X.values()]); const shift = 60 - minX; for (const [k, v] of X) X.set(k, v + shift);
	const Y = (g: number) => 70 + (g - gens[0]) * 130;
	const W = Math.max(420, Math.max(...[...X.values()]) + 120), H = Y(gens[gens.length - 1]) + 130;
	const s: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Helvetica,Arial,sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>`];
	const drawn = new Set<string>();
	for (const p of P) {
		const sp = p.spouse ? byId.get(p.spouse) : undefined;
		if (sp && !drawn.has(sp.id + p.id)) {
			drawn.add(p.id + sp.id); const x1 = X.get(p.id)!, x2 = X.get(sp.id)!, y = Y(p.gen);
			s.push(`<line x1="${Math.min(x1, x2) + S / 2}" y1="${y}" x2="${Math.max(x1, x2) - S / 2}" y2="${y}" stroke="#111" stroke-width="2"/>`);
			if (p.div || sp.div) { const mx = (x1 + x2) / 2; s.push(`<line x1="${mx - 8}" y1="${y + 10}" x2="${mx - 2}" y2="${y - 10}" stroke="#111" stroke-width="2"/><line x1="${mx + 2}" y1="${y + 10}" x2="${mx + 8}" y2="${y - 10}" stroke="#111" stroke-width="2"/>`); }
		}
	}
	// garis anak
	const fams = new Map<string, Person[]>();
	for (const c of P) { if (!c.father && !c.mother) continue; const k = [c.father ?? "", c.mother ?? ""].join("|"); if (!fams.has(k)) fams.set(k, []); fams.get(k)!.push(c); }
	for (const [k, kids] of fams) {
		const [f, m] = k.split("|"); const ps = [f, m].filter((id) => id && X.has(id)); if (!ps.length) continue;
		const pg = byId.get(ps[0])!.gen; const py = Y(pg);
		const mx = ps.reduce((a, id) => a + X.get(id)!, 0) / ps.length; const sy = Y(kids[0].gen) - 46;
		s.push(`<line x1="${mx}" y1="${ps.length > 1 ? py : py + S / 2}" x2="${mx}" y2="${sy}" stroke="#111" stroke-width="2"/>`);
		const xs = kids.map((c) => X.get(c.id)!); s.push(`<line x1="${Math.min(mx, ...xs)}" y1="${sy}" x2="${Math.max(mx, ...xs)}" y2="${sy}" stroke="#111" stroke-width="2"/>`);
		for (const c of kids) s.push(`<line x1="${X.get(c.id)}" y1="${sy}" x2="${X.get(c.id)}" y2="${Y(c.gen) - S / 2}" stroke="#111" stroke-width="2"/>`);
	}
	for (const p of P) {
		const x = X.get(p.id)!, y = Y(p.gen), r = S / 2;
		const clip = `c${p.id}`;
		const shape = p.sex === "L" ? `<rect x="${x - r}" y="${y - r}" width="${S}" height="${S}"` : p.sex === "P" ? `<circle cx="${x}" cy="${y}" r="${r}"` : `<path d="M${x} ${y - r - 3} L${x + r + 3} ${y} L${x} ${y + r + 3} L${x - r - 3} ${y} Z"`;
		s.push(`<clipPath id="${clip}">${shape}/></clipPath>`);
		s.push(`${shape} fill="#fff"/>`);
		const cs = p.cond.slice(0, 4);
		const q = [[x - r, y - r], [x, y - r], [x - r, y], [x, y]];
		cs.forEach((c, i) => { const [qx, qy] = cs.length === 1 ? [x - r, y - r] : q[i]; const ww = cs.length === 1 ? S : r, hh = cs.length <= 2 ? S : r; s.push(`<rect x="${cs.length === 2 ? (i ? x : x - r) : qx}" y="${cs.length <= 2 ? y - r : qy}" width="${cs.length === 2 ? r : ww}" height="${hh}" fill="${condColor(c)}" clip-path="url(#${clip})"/>`); });
		s.push(`${shape} fill="none" stroke="#111" stroke-width="${p.index ? 3.5 : 2}"/>`);
		if (p.dead) s.push(`<line x1="${x - r - 4}" y1="${y - r - 4}" x2="${x + r + 4}" y2="${y + r + 4}" stroke="#111" stroke-width="2"/><line x1="${x + r + 4}" y1="${y - r - 4}" x2="${x - r - 4}" y2="${y + r + 4}" stroke="#111" stroke-width="2"/>`);
		if (p.index) s.push(`<path d="M${x - r - 26} ${y + r + 18} L${x - r - 4} ${y + r - 2}" stroke="#dc2626" stroke-width="3"/><path d="M${x - r - 4} ${y + r - 2} l-10 2 l6 6 z" fill="#dc2626"/>`);
		if (p.age) s.push(`<text x="${x}" y="${y + 5}" font-size="12" text-anchor="middle" font-weight="700" fill="${p.cond.length ? "#fff" : "#111"}" stroke="${p.cond.length ? "#111" : "none"}" stroke-width=".4">${p.age}</text>`);
		s.push(`<text x="${x}" y="${y + r + 16}" font-size="11.5" text-anchor="middle" fill="#111">${escX(p.name.slice(0, 18))}</text>`);
		if (p.cond.length) s.push(`<text x="${x}" y="${y + r + 30}" font-size="9.5" text-anchor="middle" fill="#475569">${escX(p.cond.join(", ").slice(0, 26))}</text>`);
	}
	const used = [...new Set(P.flatMap((p) => p.cond))];
	let lx = 14; const ly = H - 16;
	for (const c of used) { s.push(`<rect x="${lx}" y="${ly - 10}" width="12" height="12" fill="${condColor(c)}"/><text x="${lx + 16}" y="${ly}" font-size="11" fill="#111">${escX(c)}</text>`); lx += 26 + c.length * 6.2; }
	s.push(`<text x="12" y="18" font-size="10" fill="#64748b">□ laki-laki · ○ perempuan · ◇ tidak diketahui · ✕ meninggal · ↗ pasien indeks · // cerai</text></svg>`);
	return { svg: s.join(""), w: W, h: H };
}
const escX = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function genoTab(hub: HubView, el: HTMLElement) {
	const F = fam(hub); const sv = () => hub.plugin.requestSave();
	barisLain(hub, el, "x.keluarga", { apa: "Keluarga", ada: (d) => !famHampa(d as Fam), isi: (d) => { const f = d as Fam; return `${f.kk ? `${f.kk}, ` : ""}${f.people.length} orang`; }, kosong: () => famHampa(F) });
	const top = card(el, { title: "Identitas keluarga", icon: "home" });
	const r = top.createDiv("mp-k-row");
	text(r, "Nama kepala keluarga", F.kk, (v) => { F.kk = v; sv(); }, { w: "220px" });
	text(r, "Alamat", F.addr, (v) => { F.addr = v; sv(); }, { w: "300px" });
	const pv = el.createDiv("mp-geno-prev");
	const list = el.createDiv();
	const redraw = () => { const g = genogramSvg(F.people); pv.innerHTML = g.svg; drawList(); };
	const add = (rel: string, base: Person) => {
		const p: Person = { id: uid(), name: rel, sex: "?", age: "", dead: false, cond: [], gen: base.gen };
		if (rel === "Ayah" || rel === "Ibu") {
			p.gen = base.gen - 1; p.sex = rel === "Ayah" ? "L" : "P"; p.name = `${rel} ${base.name}`;
			if (rel === "Ayah") { base.father = p.id; if (base.mother) { p.spouse = base.mother; const m = F.people.find((x) => x.id === base.mother); if (m) m.spouse = p.id; } }
			else { base.mother = p.id; if (base.father) { p.spouse = base.father; const f = F.people.find((x) => x.id === base.father); if (f) f.spouse = p.id; } }
		} else if (rel === "Pasangan") { p.sex = base.sex === "L" ? "P" : base.sex === "P" ? "L" : "?"; p.name = `Pasangan ${base.name}`; p.spouse = base.id; base.spouse = p.id; }
		else if (rel === "Anak") { p.gen = base.gen + 1; p.name = `Anak ${base.name}`; if (base.sex === "P") { p.mother = base.id; p.father = base.spouse; } else { p.father = base.id; p.mother = base.spouse; } }
		else if (rel === "Saudara") { p.name = `Saudara ${base.name}`; p.father = base.father; p.mother = base.mother; if (!base.father && !base.mother) { const f: Person = { id: uid(), name: `Ayah ${base.name}`, sex: "L", age: "", dead: false, cond: [], gen: base.gen - 1 }; const m: Person = { id: uid(), name: `Ibu ${base.name}`, sex: "P", age: "", dead: false, cond: [], gen: base.gen - 1, spouse: f.id }; f.spouse = m.id; F.people.push(f, m); base.father = p.father = f.id; base.mother = p.mother = m.id; } }
		F.people.push(p); sv(); redraw();
	};
	const drawList = () => {
		list.empty();
		for (const p of [...F.people].sort((a, b) => a.gen - b.gen)) {
			const c = list.createDiv("mp-geno-row");
			const r1 = c.createDiv("mp-k-row");
			text(r1, "Nama", p.name, (v) => { p.name = v; sv(); redraw(); }, { w: "180px" });
			select(r1, "Jenis kelamin", [["L", "Laki-laki"], ["P", "Perempuan"], ["?", "Tidak diketahui"]], p.sex, (v) => { p.sex = v as Person["sex"]; sv(); redraw(); });
			text(r1, "Umur", p.age, (v) => { p.age = v; sv(); redraw(); }, { w: "80px" });
			select(r1, "Status", [["0", "Hidup"], ["1", "Meninggal"]], p.dead ? "1" : "0", (v) => { p.dead = v === "1"; sv(); redraw(); });
			if (p.spouse) select(r1, "Pernikahan", [["0", "Menikah"], ["1", "Cerai/pisah"]], p.div ? "1" : "0", (v) => { p.div = v === "1"; const sp = F.people.find((x) => x.id === p.spouse); if (sp) sp.div = p.div; sv(); redraw(); });
			const chips = c.createDiv("mp-k-chips");
			for (const [k, col] of COND) { const b = chips.createEl("button", { cls: "mp-k-chip" + (p.cond.includes(k) ? " is-on" : ""), text: k }); b.style.setProperty("--c", col); b.onclick = () => { p.cond = p.cond.includes(k) ? p.cond.filter((x) => x !== k) : [...p.cond, k]; sv(); redraw(); }; }
			const r2 = c.createDiv("mp-k-row mp-geno-add");
			for (const rel of ["Ayah", "Ibu", "Pasangan", "Anak", "Saudara"]) { if ((rel === "Ayah" && p.father) || (rel === "Ibu" && p.mother) || (rel === "Pasangan" && p.spouse)) continue; btn(r2, `+ ${rel}`, "user-plus", () => add(rel, p), "ghost"); }
			if (!p.index) { iconBtn(r2, "target", "Jadikan pasien indeks", () => { F.people.forEach((x) => (x.index = x.id === p.id)); sv(); redraw(); }); iconBtn(r2, "trash-2", "Hapus", () => { const lama = JSON.stringify(F.people); F.people = F.people.filter((x) => x.id !== p.id); F.people.forEach((x) => { if (x.father === p.id) delete x.father; if (x.mother === p.id) delete x.mother; if (x.spouse === p.id) { delete x.spouse; delete x.div; } }); sv(); redraw(); dsToast(hub.contentEl, `${p.name || "Anggota"} dihapus dari genogram`, { ms: 9000, action: { label: "Urungkan", on: () => { F.people = JSON.parse(lama) as typeof F.people; sv(); redraw(); } } }); }); }
			else c.createDiv({ cls: "mp-small mp-muted", text: "↗ Pasien indeks" });
		}
	};
	const act = el.createDiv("mp-k-row"); act.style.setProperty("--c", "#16a34a");
	btn(act, "Simpan genogram PNG ke vault", "image", () => void savePng(hub, F), "primary");
	btn(act, "Salin uraian genogram", "copy", () => copyText(genoText(F)), "soft");
	btn(act, "Mulai baru", "rotate-ccw", async () => { if (!await tanya("Hapus genogram ini dan mulai baru?")) return; F.people = [{ id: "p1", name: "Pasien", sex: "L", age: "", dead: false, cond: [], index: true, gen: 0 }]; sv(); redraw(); }, "ghost");
	el.insertBefore(act, pv);
	redraw();
}
function genoText(F: Fam): string {
	const byId = new Map(F.people.map((p) => [p.id, p]));
	return F.people.map((p) => `- ${p.index ? "**[Indeks]** " : ""}${p.name} (${p.sex === "L" ? "laki-laki" : p.sex === "P" ? "perempuan" : "?"}${p.age ? `, ${p.age} th` : ""}${p.dead ? ", meninggal" : ""})${p.father || p.mother ? ` — anak dari ${[p.father, p.mother].map((x) => (x ? byId.get(x)?.name : "")).filter(Boolean).join(" & ")}` : ""}${p.spouse ? ` — ${p.div ? "bercerai dengan" : "pasangan"} ${byId.get(p.spouse)?.name ?? ""}` : ""}${p.cond.length ? ` — riwayat: ${p.cond.join(", ")}` : ""}`).join("\n");
}
async function ensureDir(hub: HubView, dir: string) { if (!hub.app.vault.getAbstractFileByPath(dir)) { try { await hub.app.vault.createFolder(dir); } catch { /* sudah ada */ } } }
async function savePng(hub: HubView, F: Fam): Promise<string | null> {
	const g = genogramSvg(F.people);
	try {
		const url = await svgToPng(g.svg, g.w, g.h, 2);
		const bin = atob(url.split(",")[1]); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
		const dir = normalizePath(`${hub.plugin.data.settings.noteFolder || "MedPro"}/Kedokteran keluarga`); await ensureDir(hub, dir);
		const path = normalizePath(`${dir}/Genogram ${(F.kk || "keluarga").replace(/[\\/:*?"<>|#^[\]]/g, "")} ${isoDay()}.png`);
		const ex = hub.app.vault.getAbstractFileByPath(path);
		if (ex instanceof TFile) await hub.app.vault.modifyBinary(ex, buf.buffer); else await hub.app.vault.createBinary(path, buf.buffer);
		new Notice(`🧬 Genogram disimpan: ${path}`); return path;
	} catch (e) { new Notice("Gagal menyimpan gambar: " + String((e as Error)?.message ?? e)); return null; }
}

// ------------------------------------------------------------------ APGAR, kunjungan rumah, laporan
export const APGAR: [string, string][] = [["Adaptation", "Saya puas dapat meminta bantuan keluarga saat menghadapi masalah"], ["Partnership", "Saya puas dengan cara keluarga membicarakan & berbagi masalah dengan saya"], ["Growth", "Saya puas keluarga menerima & mendukung keinginan saya untuk melakukan kegiatan/arah hidup baru"], ["Affection", "Saya puas dengan cara keluarga mengungkapkan kasih sayang & menanggapi emosi saya (marah, sedih, cinta)"], ["Resolve", "Saya puas dengan cara keluarga dan saya meluangkan waktu bersama"]];
export const apgarCat = (n: number) => n >= 7 ? ["Fungsi keluarga baik (7–10)", "green"] : n >= 4 ? ["Disfungsi keluarga sedang (4–6)", "amber"] : ["Disfungsi keluarga berat (0–3)", "red"];
function apgarTab(hub: HubView, el: HTMLElement) {
	const F = fam(hub);
	const c = card(el, { title: "Family APGAR (Smilkstein)", icon: "heart-handshake", sub: "Ditanyakan ke anggota keluarga (biasanya pasien indeks). 0 = hampir tidak pernah, 1 = kadang-kadang, 2 = hampir selalu" });
	const out = el.createDiv();
	const upd = () => { out.empty(); const done = F.apgar.every((x) => x >= 0); const n = F.apgar.reduce((a, b) => a + Math.max(0, b), 0); const [t, tone] = apgarCat(n); md(out, done ? `${tone === "green" ? "+" : tone === "amber" ? "!" : "!!"} Skor ${n}/10 — ${t} :: ${tone === "green" ? "Pertahankan dukungan keluarga." : "Gali sumber konflik, libatkan keluarga dalam rencana terapi, pertimbangkan konseling keluarga."}` : `> Jawab kelima pertanyaan (${F.apgar.filter((x) => x >= 0).length}/5).`); };
	APGAR.forEach(([k, q], i) => {
		const row = c.createDiv("mp-ap-row"); row.createDiv({ cls: "mp-strong", text: `${k}` }); row.createDiv({ cls: "mp-pff-how", text: q });
		const s = row.createDiv("mp-k-seg");
		[["0", "Hampir tidak pernah"], ["1", "Kadang-kadang"], ["2", "Hampir selalu"]].forEach(([v, l]) => { const b = s.createEl("button", { cls: "mp-k-seg-b" + (F.apgar[i] === +v ? " is-on" : ""), text: l }); b.onclick = () => { F.apgar[i] = +v; hub.plugin.requestSave(); s.querySelectorAll("button").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); upd(); }; });
	});
	upd();
}
const VISIT: [string, string[]][] = [
	["Persiapan", ["Tujuan kunjungan jelas (pembinaan, evaluasi kepatuhan, perawatan di rumah)", "Janji waktu dengan keluarga, informed consent", "Bawa alat: tensimeter, stetoskop, glukometer, timbangan, leaflet, formulir"]],
	["Penilaian pasien & keluarga", ["Keluhan & kepatuhan obat (hitung sisa obat)", "Tanda vital & pemeriksaan terarah", "Struktur keluarga & genogram", "Fungsi keluarga: Family APGAR, SCREEM (sosial, budaya, agama, ekonomi, edukasi, medis)", "Siklus hidup keluarga (Duvall)", "Perilaku PHBS & pola makan, aktivitas fisik, merokok"]],
	["Lingkungan rumah", ["Ventilasi & pencahayaan cukup (jendela ≥ 10% luas lantai)", "Kepadatan hunian (≥ 8 m²/orang)", "Air bersih & jamban sehat", "Pembuangan sampah & air limbah", "Lingkungan aman bagi lansia/anak (risiko jatuh, listrik)", "Jentik nyamuk (3M plus)"]],
	["Tindak lanjut", ["Diagnosis holistik (aspek 1–5)", "Rencana intervensi bersama keluarga", "Edukasi & leaflet", "Jadwal kunjungan berikutnya / rujukan"]],
];
const SIKLUS = ["1. Keluarga baru menikah", "2. Keluarga dengan bayi (anak tertua < 30 bulan)", "3. Keluarga dengan anak prasekolah", "4. Keluarga dengan anak sekolah", "5. Keluarga dengan anak remaja", "6. Keluarga melepas anak dewasa (launching)", "7. Orang tua usia pertengahan (empty nest)", "8. Keluarga lansia"];
const HOL = ["Aspek 1 — Personal: keluhan, kekhawatiran & harapan pasien", "Aspek 2 — Klinis: diagnosis kerja & diagnosis banding", "Aspek 3 — Risiko internal: faktor dari diri pasien (gaya hidup, genetik, perilaku)", "Aspek 4 — Risiko eksternal: keluarga, lingkungan, sosial-ekonomi", "Aspek 5 — Fungsional: skala 1 (mandiri penuh) – 5 (tergantung total)"];
function visitTab(hub: HubView, el: HTMLElement) {
	const F = fam(hub); const sv = () => hub.plugin.requestSave();
	for (const [t, items] of VISIT) {
		const c = card(el, { title: t, icon: "check-square" });
		for (const it of items) { const l = c.createEl("label", { cls: "mp-pff-step" }); const cb = l.createEl("input", { type: "checkbox" }); cb.checked = !!F.visit[it]; l.createSpan({ text: it }); cb.onchange = () => { F.visit[it] = cb.checked; sv(); }; }
	}
}
function reportTab(hub: HubView, el: HTMLElement) {
	const F = fam(hub); const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Laporan pembinaan keluarga", icon: "file-text" });
	const r = c.createDiv("mp-k-row");
	text(r, "Tanggal kunjungan", F.tgl, (v) => { F.tgl = v; sv(); }, { type: "date", w: "170px" });
	select(r, "Bentuk keluarga", ["Keluarga inti (nuclear family)", "Keluarga besar (extended family)", "Keluarga orang tua tunggal", "Keluarga campuran (blended)", "Lansia tinggal sendiri", "Lainnya"].map((x) => [x, x] as [string, string]), F.bentuk, (v) => { F.bentuk = v; sv(); });
	select(r, "Siklus hidup keluarga (Duvall)", [["", "—"], ...SIKLUS.map((x) => [x, x] as [string, string])], F.siklus, (v) => { F.siklus = v; sv(); });
	HOL.forEach((h, i) => text(c, h, F.holistik[i] ?? "", (v) => { F.holistik[i] = v; sv(); }, { area: true, rows: 2 }));
	text(c, "Rencana intervensi (pasien, keluarga, lingkungan)", F.plan, (v) => { F.plan = v; sv(); }, { area: true, rows: 4 });
	const a = el.createDiv("mp-k-row"); a.style.setProperty("--c", "#16a34a");
	btn(a, "Simpan laporan ke vault (Markdown + genogram)", "save", () => void saveReport(hub, F), "primary");
	btn(a, "Salin laporan", "copy", () => copyText(reportMd(F, "")), "soft");
}
function reportMd(F: Fam, img: string): string {
	const idx = F.people.find((p) => p.index);
	const n = F.apgar.reduce((a, b) => a + Math.max(0, b), 0);
	const vis = VISIT.map(([t, items]) => `**${t}**\n${items.map((i) => `- [${F.visit[i] ? "x" : " "}] ${i}`).join("\n")}`).join("\n\n");
	return [`# Laporan pembinaan keluarga — ${F.kk || "Keluarga"}`, "", `- Tanggal kunjungan: ${F.tgl}`, `- Alamat: ${F.addr || "-"}`, `- Pasien indeks: ${idx ? `${idx.name}${idx.age ? `, ${idx.age} th` : ""}` : "-"}`, `- Bentuk keluarga: ${F.bentuk}`, `- Siklus hidup keluarga: ${F.siklus || "-"}`, "",
		"## Genogram", img ? `![[${img}]]` : "", "", genoText(F), "",
		"## Fungsi keluarga", `- Family APGAR: ${F.apgar.every((x) => x >= 0) ? `${n}/10 — ${apgarCat(n)[0]}` : "belum dinilai"}`, "",
		"## Diagnosis holistik", ...HOL.map((h, i) => `- **${h.split(":")[0]}**: ${F.holistik[i] || "-"}`), "",
		"## Rencana intervensi", F.plan || "-", "", "## Daftar tilik kunjungan rumah", vis].join("\n");
}
async function saveReport(hub: HubView, F: Fam) {
	const img = await savePng(hub, F);
	const dir = normalizePath(`${hub.plugin.data.settings.noteFolder || "MedPro"}/Kedokteran keluarga`); await ensureDir(hub, dir);
	const path = normalizePath(`${dir}/Laporan keluarga ${(F.kk || "keluarga").replace(/[\\/:*?"<>|#^[\]]/g, "")} ${F.tgl}.md`);
	const body = reportMd(F, img ? img.split("/").pop()! : "");
	const ex = hub.app.vault.getAbstractFileByPath(path);
	if (ex instanceof TFile) await hub.app.vault.modify(ex, body); else await hub.app.vault.create(path, body);
	new Notice(`📝 Laporan disimpan: ${path}`);
}

// ------------------------------------------------------------------ etika & medikolegal
interface IC { pasien: string; umur: string; wali: string; hub: string; tindakan: string; dx: string; tujuan: string; cara: string; risiko: string; alt: string; prognosis: string; dokter: string; tolak: boolean; alasan: string }
function consentTab(hub: HubView, el: HTMLElement) {
	const s = store<IC>(hub, "consent", () => ({ pasien: "", umur: "", wali: "", hub: "", tindakan: "", dx: "", tujuan: "", cara: "", risiko: "", alt: "", prognosis: "", dokter: "", tolak: false, alasan: "" }));
	const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Generator persetujuan / penolakan tindakan kedokteran", icon: "file-signature", sub: "Isi penjelasan yang wajib disampaikan dokter sebelum tindakan (diagnosis, tata cara, tujuan, alternatif, risiko & komplikasi, prognosis)" });
	const r = c.createDiv("mp-k-row");
	select(r, "Jenis", [["0", "Persetujuan tindakan"], ["1", "Penolakan tindakan"]], s.tolak ? "1" : "0", (v) => { s.tolak = v === "1"; sv(); upd(); });
	text(r, "Nama pasien", s.pasien, (v) => { s.pasien = v; sv(); upd(); }, { w: "200px" }); text(r, "Umur", s.umur, (v) => { s.umur = v; sv(); upd(); }, { w: "80px" });
	text(r, "Yang memberi persetujuan (bila wali)", s.wali, (v) => { s.wali = v; sv(); upd(); }, { w: "220px" }); text(r, "Hubungan dengan pasien", s.hub, (v) => { s.hub = v; sv(); upd(); }, { w: "160px" });
	const F: [keyof IC, string][] = [["tindakan", "Tindakan yang akan dilakukan"], ["dx", "Diagnosis (kerja & banding)"], ["tujuan", "Tujuan tindakan"], ["cara", "Tata cara tindakan"], ["risiko", "Risiko & komplikasi yang mungkin terjadi"], ["alt", "Alternatif tindakan & risikonya"], ["prognosis", "Prognosis (dengan & tanpa tindakan)"], ["dokter", "Dokter yang menjelaskan"]];
	for (const [k, l] of F) text(c, l, s[k] as string, (v) => { (s[k] as string) = v; sv(); upd(); }, { area: k !== "dokter", rows: 2 });
	text(c, "Alasan penolakan (bila menolak)", s.alasan, (v) => { s.alasan = v; sv(); upd(); }, { area: true, rows: 2 });
	const pv = el.createEl("pre", { cls: "mp-pff-doc" });
	const doc = () => [`${s.tolak ? "PENOLAKAN" : "PERSETUJUAN"} TINDAKAN KEDOKTERAN`, "", "PEMBERIAN INFORMASI", `Dokter pelaksana / pemberi informasi : ${s.dokter || "...................."}`, `Penerima informasi                  : ${s.wali || s.pasien || "...................."}${s.hub ? ` (${s.hub})` : ""}`, "",
		`1. Diagnosis                 : ${s.dx || "-"}`, `2. Tindakan                  : ${s.tindakan || "-"}`, `3. Tujuan                    : ${s.tujuan || "-"}`, `4. Tata cara                 : ${s.cara || "-"}`, `5. Risiko & komplikasi       : ${s.risiko || "-"}`, `6. Alternatif & risikonya    : ${s.alt || "-"}`, `7. Prognosis                 : ${s.prognosis || "-"}`, "",
		"Dengan ini menyatakan bahwa saya telah menerangkan hal-hal di atas secara benar dan jelas serta memberikan kesempatan untuk bertanya.", "Tanda tangan dokter: ....................", "",
		`Yang bertanda tangan di bawah ini, ${s.wali || s.pasien || "...................."}${s.hub ? `, ${s.hub}` : ""}${s.umur ? `, pasien berumur ${s.umur} tahun` : ""}, menyatakan telah menerima dan memahami informasi tersebut dan dengan ini ${s.tolak ? "MENOLAK" : "MENYETUJUI"} dilakukannya tindakan ${s.tindakan || "...................."} terhadap ${s.wali ? `pasien ${s.pasien || "...................."}` : "diri saya"}.`,
		s.tolak ? `Alasan penolakan: ${s.alasan || "-"}. Saya memahami akibat yang mungkin timbul dari penolakan ini dan tidak akan menuntut pihak dokter/fasilitas atas akibat tersebut.` : "", "",
		`${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}, pukul ........`, "", "Yang menyatakan          Saksi 1 (keluarga)          Saksi 2 (tenaga kesehatan)", "", "(..................)     (..................)        (..................)"].filter((x) => x !== undefined).join("\n");
	const upd = () => pv.setText(doc());
	upd();
	const a = el.createDiv("mp-k-row"); a.style.setProperty("--c", "#4f46e5"); btn(a, "Salin dokumen", "copy", () => copyText(doc()), "primary"); btn(a, "Surat medis (PDF)", "file-text", () => hub.navigate("msurat"), "ghost");
	note(el, "Persetujuan dapat lisan atau tertulis; tindakan berisiko tinggi wajib persetujuan tertulis. Pada kegawatdaruratan untuk menyelamatkan nyawa/mencegah kecacatan, tindakan boleh dilakukan tanpa persetujuan lebih dulu — jelaskan kepada pasien/keluarga sesudahnya dan catat di rekam medis.", "blue");
}
const RAHASIA = `## Rahasia kedokteran
- Semua yang diketahui dokter tentang pasien (identitas, diagnosis, hasil pemeriksaan, pengobatan) wajib dirahasiakan — bahkan setelah pasien meninggal
- Rekam medis milik fasilitas, isinya milik pasien; pasien berhak mendapat ringkasan/salinan isi rekam medis
## Rahasia boleh dibuka (terbatas & seperlunya) bila
1. Untuk kepentingan kesehatan pasien :: Komunikasi antartenaga kesehatan yang merawat, rujukan, konsultasi.
2. Atas permintaan/persetujuan tertulis pasien sendiri :: Termasuk untuk asuransi/klaim (dengan persetujuan).
3. Memenuhi permintaan aparat penegak hukum dalam rangka penegakan hukum :: Permintaan tertulis resmi; berikan sebatas yang diminta (mis. visum, keterangan ahli).
4. Berdasarkan ketentuan peraturan perundang-undangan :: Pelaporan wajib penyakit menular/wabah, kejadian luar biasa, KDRT/kekerasan anak sesuai aturan, audit medis.
!! Hindari :: Membicarakan kasus dengan identitas di media sosial/grup WhatsApp, foto pasien tanpa persetujuan, memberi informasi kepada keluarga/atasan/wartawan tanpa izin pasien.`;
const VER = `## Visum et repertum (VeR) — struktur baku
1. Pro Justitia :: Ditulis di kiri atas; pengganti meterai.
2. Pendahuluan :: Identitas dokter, instansi peminta (nomor & tanggal surat permintaan penyidik), identitas korban, waktu & tempat pemeriksaan.
3. Pemberitaan (hasil pemeriksaan) :: Uraian objektif temuan apa adanya: lokasi luka dengan patokan anatomis & koordinat, jenis, ukuran, bentuk, tepi, dasar, sekitar; tanpa istilah diagnosis (mis. "luka terbuka tepi rata", bukan "luka bacok").
4. Kesimpulan :: Jenis luka & kekerasan penyebab (tumpul/tajam/senjata api/suhu/kimia), derajat luka (ringan / menimbulkan penyakit atau halangan pekerjaan sementara / luka berat), sebab kematian bila jenazah.
5. Penutup :: Pernyataan dibuat dengan sebenarnya berdasarkan keilmuan & sumpah jabatan, tanda tangan dokter.
> VeR hidup vs VeR jenazah: jenazah memerlukan pemeriksaan luar ± dalam (autopsi) atas permintaan penyidik; perkirakan saat kematian dari lebam, kaku, penurunan suhu, pembusukan.`;
const UU = `## UU 17/2023 tentang Kesehatan — poin praktis untuk dokter
- Menggantikan antara lain UU Praktik Kedokteran (29/2004), UU Kesehatan (36/2009), UU Rumah Sakit, dan UU Tenaga Kesehatan; aturan pelaksananya antara lain PP 28/2024
- STR berlaku seumur hidup; SIP tetap wajib untuk setiap tempat praktik dan diperpanjang sesuai ketentuan
- Persetujuan tindakan wajib setelah penjelasan yang cukup; kegawatdaruratan boleh tanpa persetujuan lebih dulu
- Rahasia kesehatan pasien wajib dijaga; pembukaan hanya dalam keadaan yang diatur undang-undang
- Rekam medis wajib dibuat segera & lengkap; fasilitas kesehatan wajib menyelenggarakan rekam medis elektronik (Permenkes 24/2022)
- Dugaan pelanggaran disiplin diperiksa oleh majelis disiplin profesi; untuk dugaan tindak pidana terkait pelayanan, penyidik terlebih dahulu meminta rekomendasi majelis
- Perselisihan pasien–tenaga medis diutamakan diselesaikan di luar pengadilan (keadilan restoratif) sebelum jalur hukum
- Dokter berhak atas perlindungan hukum selama bekerja sesuai standar profesi, standar pelayanan, SOP, dan etika profesi
! Ringkasan edukatif :: Bukan nasihat hukum. Rujuk teks resmi UU 17/2023, PP 28/2024, dan peraturan turunannya; konsultasikan dengan bagian hukum fasilitas/organisasi profesi bila menghadapi kasus.
## Kaidah dasar bioetik
| Kaidah | Inti | Contoh |
| Beneficence | Berbuat baik demi kepentingan pasien | Memilih terapi dengan manfaat terbesar |
| Non-maleficence | Tidak merugikan (primum non nocere) | Menghindari tindakan di luar kompetensi |
| Autonomy | Menghormati hak pasien memutuskan | Informed consent, hak menolak tindakan |
| Justice | Adil, tidak diskriminatif | Prioritas berdasarkan kebutuhan medis (triase) |`;

export function renderKeluarga(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "keluarga", icon: "users", title: "Kedokteran keluarga", sub: "Pembuat genogram interaktif bersimbol standar, Family APGAR, daftar tilik kunjungan rumah, dan laporan pembinaan keluarga ke vault", color: "#16a34a",
		tabs: [["geno", "Genogram", "git-fork", genoTab], ["apgar", "Family APGAR", "heart-handshake", apgarTab], ["visit", "Kunjungan rumah", "home", visitTab], ["report", "Laporan", "file-text", reportTab]], foot: "Data keluarga tersimpan lokal di perangkat ini (data plugin)." });
}
export function renderEtik(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "etik", icon: "scale", title: "Etika & medikolegal", sub: "Generator persetujuan/penolakan tindakan, rahasia kedokteran & pengecualiannya, format visum et repertum, ringkasan UU 17/2023", color: "#4f46e5",
		tabs: [["ic", "Persetujuan tindakan", "file-signature", consentTab], ["rahasia", "Rahasia kedokteran", "lock", RAHASIA], ["ver", "Visum et repertum", "file-search", (h, e) => { md(e, VER); const r = e.createDiv("mp-k-row"); r.style.setProperty("--c", "#4f46e5"); btn(r, "Buka pembuat VeR & peta luka 3D", "arrow-right", () => h.navigate("mvisum"), "primary"); }], ["uu", "UU 17/2023 & bioetik", "landmark", UU]] });
}
