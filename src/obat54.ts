/**
 * MedPro 5.4 — halaman obat yang lebih lengkap, interaktif & saling terhubung.
 *  • Alur kerja obat (indikasi → dosis → keamanan → interaksi → resep → edukasi) dengan pemeriksaan otomatis
 *    terhadap pasien aktif (hamil, menyusui, usia, ginjal, daftar cek interaksi) — semuanya dari data ber-referensi.
 *  • Tab Farmakologi: mekanisme obat + profil golongan (med-ref & med-ref54), obat segolongan, pemantauan, antidot.
 *  • Tab Pemakaian klinis: semua penyakit yang memakai obat ini lengkap dengan baris resep & kutipan tata laksana
 *    dari materi penyakit; satu ketukan memuat resep penyakit tersebut.
 *  • Pertanyaan yang sering muncul (dari data obat) & cek interaksi cepat dengan obat lain.
 * Tidak ada dosis atau interaksi baru yang dikarang — semua teks diambil dari database yang sudah ada.
 */
import { moaDiagram } from "./obat/mekanisme";
import { tile } from "./ui/tiles";
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import type { Drug, Reg } from "./med-data";
import { SEV_INFO } from "./med-data";
import { DISEASES, type Disease } from "./med-dis";
import { ageMonths, ageText, ckdEpi, ixOf } from "./med-engine";
import { classOfDrug, membersOf, openClass, openToxQuery } from "./medis2";
import { allDrugs, calcDrug, catOf, drugPicker, list, med, openDrug, section, setObatMode } from "./medis";
import { openDisease } from "./medis3";
import { PCAT, pregCat } from "./f-preg";
import { addCompare, lactCat } from "./obat-x";
import { FOOD, RENAL } from "./rx-data";
import { PT, ctxPop, ptShort } from "./smart";
import { sysColor } from "./med-ui";
import { SYS_NAME } from "./dz51/sys";

type Tone = "ok" | "warn" | "bad" | "info";
const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/[ ,;:(]+\S*$/, "") + "…" : t; };
const TONE_RANK: Record<Tone, number> = { ok: 0, info: 1, warn: 2, bad: 3 };
const worst = (ts: Tone[]): Tone => ts.reduce<Tone>((a, b) => (TONE_RANK[b] > TONE_RANK[a] ? b : a), "ok");

// ------------------------------------------------------------------ pemakaian di penyakit
const coreName = (d: Drug) => d.name.replace(/\s*\(.*?\)\s*/g, " ").trim();
function mentions(text: string, d: Drug): boolean {
	const t = text.toLowerCase();
	const names = [coreName(d), ...(d.alias ?? [])].map((x) => x.toLowerCase().trim()).filter((x) => x.length >= 4);
	return names.some((n) => t.includes(n));
}
export interface DzUse { x: Disease; rx: { label: string; who: string; i: number; lines: string[] }[]; farm: string[] }
const USE_CACHE = new Map<string, DzUse[]>();
/** Semua penyakit yang memakai obat ini: baris resep (R/ … S …) & kalimat tata laksana yang menyebut obat. */
export function usesOf(d: Drug): DzUse[] {
	const hit = USE_CACHE.get(d.id); if (hit) return hit;
	const out: DzUse[] = [];
	for (const x of DISEASES) {
		const rx = x.rx.map((r, i) => ({ label: r.label, who: r.who, i, lines: r.items.filter((it) => it.d === d.id).map((it) => `${it.r}${it.s ? ` — ${it.s}` : ""}`) })).filter((o) => o.lines.length);
		const farm = (x.farm ?? []).filter((f) => mentions(f, d)).slice(0, 3);
		if (rx.length || farm.length || x.drugs.includes(d.id)) out.push({ x, rx, farm });
	}
	USE_CACHE.set(d.id, out);
	return out;
}

// ------------------------------------------------------------------ pemeriksaan pasien aktif
interface Flag { tone: Tone; t: string }
function egfrOf(hub: HubView): number | null {
	const p = PT(hub);
	if (!p.setAt || !p.scr || p.type !== "dewasa" || !p.ageY) return null;
	const g = ckdEpi(p.scr, p.ageY, p.sex);
	return isFinite(g) && g > 0 ? Math.round(g) : null;
}
/** Peringatan untuk pasien aktif — hanya dari data obat (kategori hamil/menyusui, usia regimen, aturan ginjal). */
export function patientFlags(hub: HubView, d: Drug): Flag[] {
	const p = PT(hub); const out: Flag[] = [];
	if (!p.setAt) return out;
	if (p.preg) {
		const c = pregCat(d); const l = PCAT[c]?.l ?? c;
		out.push({ tone: c === "kontra" || c === "hindari" ? "bad" : c === "pilih" || c === "aman" ? "ok" : "warn", t: `Hamil: ${l}` });
	}
	if (p.lact) { const c = lactCat(d); out.push({ tone: c === "aman" ? "ok" : c === "hati" ? "warn" : "bad", t: `Menyusui: ${c === "aman" ? "umumnya aman" : c === "hati" ? "hati-hati" : "hindari"}` }); }
	const mine = d.regs.filter((r) => r.who === p.type);
	if (!mine.length && d.regs.length) out.push({ tone: "warn", t: `Tidak ada regimen ${p.type} di database` });
	else if (p.type === "anak") {
		const m = ageMonths(p);
		const ok = mine.filter((r: Reg) => !r.minAge || m >= r.minAge);
		if (mine.length && !ok.length) out.push({ tone: "bad", t: `Usia ${ageText(m)} di bawah usia minimal semua regimen anak` });
	}
	const g = egfrOf(hub);
	if (g !== null) {
		const rr = RENAL[d.id];
		const r = rr ? [...rr].sort((a, b) => a.lt - b.lt).find((x) => g < x.lt) : undefined;
		if (r) out.push({ tone: r.avoid ? "bad" : "warn", t: `Ginjal (eGFR ±${g}): ${r.avoid ? "hindari" : "sesuaikan dosis"}` });
		else if (rr) out.push({ tone: "ok", t: `Ginjal (eGFR ±${g}): dosis lazim` });
		else if (d.renal && g < 60) out.push({ tone: "info", t: `Ginjal (eGFR ±${g}): baca catatan ginjal` });
	}
	// obat lain yang sedang dicek/diresepkan
	const m = med(hub.plugin);
	const others = allDrugs(hub.plugin).filter((x) => x.id !== d.id && m.inter.includes(x.id));
	if (others.length) {
		const ix = ixOf(d, others).filter((x) => x.rule.sev === "kontra" || x.rule.sev === "mayor");
		if (ix.length) out.push({ tone: ix.some((x) => x.rule.sev === "kontra") ? "bad" : "warn", t: `Interaksi dengan daftar cek: ${ix.slice(0, 2).map((x) => x.other.name).join(", ")}${ix.length > 2 ? "…" : ""}` });
	}
	return out;
}

// ------------------------------------------------------------------ alur kerja (stepper)
export function drugFlow(hub: HubView, el: HTMLElement, d: Drug, go: (tab: string) => void) {
	const p = PT(hub); const set = !!p.setAt;
	const wrap = el.createDiv({ cls: "mp-ob-flow", attr: { role: "navigation", "aria-label": "Alur kerja obat" } });
	const head = wrap.createDiv("mp-ob-flow-h");
	const ht = head.createDiv("mp-ob-flow-ht");
	ht.createDiv({ cls: "mp-ob-flow-t", text: "Alur kerja obat" });
	ht.createDiv({ cls: "mp-ob-flow-s", text: set ? `Pasien aktif: ${p.name || (p.type === "anak" ? "pasien anak" : "pasien dewasa")} · ${ptShort(p)}${p.preg ? " · hamil" : ""}${p.lact ? " · menyusui" : ""}` : "Atur pasien aktif agar dosis & keamanan diperiksa otomatis" });
	const pb = head.createEl("button", { cls: "mp-ob-pbtn", text: set ? "Ubah pasien" : "Atur pasien" }); pb.onclick = (e) => { e.stopPropagation(); ctxPop(hub); };
	const row = wrap.createDiv("mp-ob-steps");
	const step = (n: number, icon: string, title: string, sub: string, tone: Tone | "", on: () => void, label?: string) => {
		const b = row.createEl("button", { cls: "mp-ob-step" + (tone ? " is-" + tone : ""), attr: { type: "button", "aria-label": label ?? `${title}: ${sub}` } });
		const top = b.createDiv("mp-ob-step-top");
		top.createSpan({ cls: "mp-ob-step-n", text: String(n) });
		const ic = top.createSpan({ cls: "mp-ob-step-ic" }); if (!tile(ic, icon, 28)) ic.setText(icon);
		b.createDiv({ cls: "mp-ob-step-t", text: title });
		b.createDiv({ cls: "mp-ob-step-s", text: sub });
		b.onclick = on;
	};
	const uses = usesOf(d);
	step(1, "buku", "Indikasi", `${d.ind.length} indikasi · ${uses.length} penyakit`, "", () => go("klinis"));
	const mine = set ? d.regs.filter((r) => r.who === p.type && r.kind !== "text") : [];
	step(2, "tablet", "Dosis", set ? (mine.length ? `Hitung untuk ${ptShort(p)}` : "Lihat regimen di database") : `${d.regs.length} regimen ber-referensi`, "", () => { if (mine.length) calcDrug(hub, d.id, d.regs.indexOf(mine[0])); else go("dosis"); });
	const flags = patientFlags(hub, d).filter((f) => !f.t.startsWith("Interaksi"));
	const st = flags.length ? worst(flags.map((f) => f.tone)) : "";
	step(3, "antidot", "Keamanan", set ? (flags.length ? flags.map((f) => f.t).slice(0, 2).join(" · ") : "Tidak ada peringatan untuk pasien aktif") : `${d.ci.length} kontraindikasi · ${d.warn.length} peringatan`, set ? (st || "ok") : "", () => go("aman"));
	const ixAll = ixOf(d, allDrugs(hub.plugin));
	const nBig = ixAll.filter((x) => x.rule.sev === "kontra" || x.rule.sev === "mayor").length;
	const ixFlag = patientFlags(hub, d).find((f) => f.t.startsWith("Interaksi"));
	step(4, "interaksi", "Interaksi", ixFlag ? ixFlag.t : nBig ? `${nBig} interaksi mayor/kontra` : ixAll.length ? `${ixAll.length} interaksi tercatat` : "Tidak ada yang tercatat", ixFlag ? ixFlag.tone : nBig ? "warn" : "", () => go("ix"));
	step(5, "resep", "Resep", "Tambahkan ke resep yang sedang ditulis", "", () => { void import("./rx-pro").then((x) => x.addDrugToRx(hub, d.id)); });
	step(6, "pasien", "Edukasi", "Waktu minum & pesan untuk pasien", "", () => go("edu"));
	if (set && flags.some((f) => f.tone === "bad")) {
		const w = wrap.createDiv("mp-ob-alert");
		setIcon(w.createSpan({ cls: "mp-ob-alert-ic", attr: { "aria-hidden": "true" } }), "triangle-alert");
		w.createSpan({ text: `Perhatian untuk pasien aktif — ${flags.filter((f) => f.tone === "bad").map((f) => f.t).join(" · ")}. Periksa tab Keamanan sebelum meresepkan.` });
	}
}

// ------------------------------------------------------------------ tab Farmakologi
export function tabFarmakologi(hub: HubView, el: HTMLElement, d: Drug) {
	const c = classOfDrug(d);
	if (c) try { moaDiagram(el, c); } catch (e) { console.error(e); }
	const g = el.createDiv("mp-md-two");
	const s1 = section(g, "⚙️", "Mekanisme kerja", "is-teal");
	s1.createDiv({ cls: "mp-md-p", text: d.mech ?? c?.mech ?? "Belum ada uraian mekanisme di database." });
	if (d.mech && c && c.mech !== d.mech) {
		const x = s1.createDiv("mp-ob-sub");
		x.createDiv({ cls: "mp-ob-k", text: `Mekanisme golongan ${c.name}` });
		x.createDiv({ cls: "mp-md-p", text: c.mech });
	}
	const idc = section(g, "🪪", "Identitas obat");
	const kv = idc.createDiv("mp-ob-kv");
	const row = (k: string, v: string) => { if (!v) return; const r = kv.createDiv("mp-ob-kvr"); r.createDiv({ cls: "mp-ob-k", text: k }); r.createDiv({ cls: "mp-ob-v", text: v }); };
	row("Kelas terapi", d.cls);
	row("Golongan", c ? `${c.icon} ${c.name}` : "");
	row("Prototipe golongan", c?.proto ?? "");
	row("Kelompok", catOf(d.cat).name);
	row("Sediaan", d.preps.map((x) => x.label).join(" · "));
	row("Rute", [...new Set(d.regs.map((r) => r.route).filter(Boolean))].join(" · "));
	row("Nama lain", (d.alias ?? []).slice(0, 8).join(", "));

	if (c) {
		const card = el.createDiv("mp-ob-cls");
		card.style.setProperty("--c", c.color);
		const h = card.createDiv("mp-ob-cls-h");
		h.createSpan({ cls: "mp-ob-cls-ic", text: c.icon });
		const t = h.createDiv("mp-ob-cls-ht");
		t.createDiv({ cls: "mp-ob-cls-k", text: `Profil golongan · ${c.group}` });
		t.createDiv({ cls: "mp-ob-cls-t", text: c.name });
		const ob = h.createEl("button", { cls: "mp-ob-pbtn", text: "Buka golongan →" }); ob.onclick = () => openClass(hub, c.id);
		const grid = card.createDiv("mp-ob-cls-g");
		const box = (icon: string, title: string, items: string[], tone = "") => { if (!items.length) return; const b = grid.createDiv("mp-ob-cls-b " + tone); b.createDiv({ cls: "mp-ob-k", text: `${icon} ${title}` }); list(b, items); };
		box("🎯", "Penggunaan klinis golongan", c.use);
		box("🤒", "Efek samping khas golongan", c.ae, "is-amber");
		box("⚠️", "Perhatian & interaksi golongan", c.caution, "is-red");
		const pe = card.createDiv("mp-ob-pearl"); pe.createSpan({ cls: "mp-ob-pearl-ic", text: "💡" }); pe.createSpan({ text: c.pearl });
		card.createDiv({ cls: "mp-ob-note", text: "Profil golongan berlaku umum untuk anggotanya; dosis & keamanan spesifik obat ini ada di tab Dosis dan Keamanan." });
		const mem = membersOf(c, allDrugs(hub.plugin)).filter((x) => x.id !== d.id);
		if (mem.length) {
			const s = el.createDiv("mp-ob-mem");
			const mh = s.createDiv("mp-ob-mem-h");
			mh.createSpan({ cls: "mp-ob-k", text: `💊 Obat segolongan di database (${mem.length})` });
			const cb = mh.createEl("button", { cls: "mp-ob-pbtn", text: `⚖️ Bandingkan dengan ${clip(coreName(mem[0]), 28)}` });
			cb.onclick = () => { addCompare(hub, d.id); addCompare(hub, mem[0].id); setObatMode(hub, "banding"); };
			const w = s.createDiv("mp-dz-links");
			for (const x of mem.slice(0, 24)) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: x.name }); b.onclick = () => openDrug(hub, x.id); }
		}
	}
	if (d.monitor || d.antidote) {
		const g2 = el.createDiv("mp-md-two mp-mt");
		if (d.monitor) section(g2, "📈", "Pemantauan").createDiv({ cls: "mp-md-p", text: d.monitor });
		if (d.antidote) {
			const s = section(g2, "🧯", "Toksisitas & antidot", "is-teal");
			s.createDiv({ cls: "mp-md-p", text: d.antidote });
			const b = s.createEl("button", { cls: "mp-ob-pbtn", text: "Buka panduan antidot →" }); b.onclick = () => openToxQuery(hub, coreName(d));
		}
	}
	el.createDiv({ cls: "mp-ob-src", text: "Profil golongan disusun dengan bahasa sendiri dari buku ajar farmakologi standar & BNF; dosis tidak dicantumkan di sini — gunakan regimen ber-referensi di tab Dosis." });
}

// ------------------------------------------------------------------ tab Pemakaian klinis
export function tabKlinis(hub: HubView, el: HTMLElement, d: Drug) {
	const uses = usesOf(d);
	if (!uses.length) { el.createDiv({ cls: "mp-md-empty", text: "Belum ada penyakit di database yang memakai obat ini. Indikasi umum tetap tercantum di tab Ringkasan." }); return; }
	const nRx = uses.reduce((s, u) => s + u.rx.length, 0);
	const sys = [...new Set(uses.map((u) => u.x.sys))];
	const top = el.createDiv("mp-ob-kl-top");
	const stat = (v: string, l: string) => { const s = top.createDiv("mp-ob-stat"); s.createDiv({ cls: "mp-ob-stat-v", text: v }); s.createDiv({ cls: "mp-ob-stat-l", text: l }); };
	stat(String(uses.length), "penyakit"); stat(String(nRx), "regimen resep"); stat(String(sys.length), "sistem organ");
	const box = el.createDiv("mp-md-search mp-ob-kl-q");
	setIcon(box.createSpan("mp-md-search-ic"), "search");
	const q = box.createEl("input", { type: "search", cls: "mp-md-search-in", attr: { placeholder: `Cari penyakit yang memakai ${coreName(d)}…`, "aria-label": "Cari penyakit" } });
	const chips = el.createDiv("mp-ob-kl-sys");
	let fsys = "";
	const host = el.createDiv("mp-ob-kl");
	let all = false;
	const draw = () => {
		host.empty();
		const s = q.value.trim().toLowerCase();
		const hits = uses.filter((u) => (!fsys || u.x.sys === fsys) && (!s || `${u.x.name} ${u.x.en ?? ""} ${SYS_NAME(u.x.sys)}`.toLowerCase().includes(s)));
		hits.sort((a, b) => b.rx.length - a.rx.length || a.x.name.localeCompare(b.x.name));
		if (!hits.length) { host.createDiv({ cls: "mp-md-empty", text: "Tidak ada penyakit yang cocok." }); return; }
		const shown = all ? hits : hits.slice(0, 20);
		for (const u of shown) {
			const card = host.createDiv("mp-ob-kl-row");
			card.style.setProperty("--c", sysColor(u.x.sys));
			const h = card.createDiv("mp-ob-kl-h");
			const nb = h.createEl("button", { cls: "mp-ob-kl-name", text: u.x.name }); nb.onclick = () => openDisease(hub, u.x.id, "tx");
			h.createSpan({ cls: "mp-ob-kl-sys1", text: SYS_NAME(u.x.sys) });
			for (const r of u.rx) {
				const rr = card.createDiv("mp-ob-kl-rx");
				const rl = rr.createDiv("mp-ob-kl-rxl");
				rl.createSpan({ cls: "mp-ob-kl-who", text: r.who === "anak" ? "🧒 Anak" : "🧑 Dewasa" });
				rl.createSpan({ cls: "mp-ob-kl-lab", text: r.label });
				for (const ln of r.lines) rr.createDiv({ cls: "mp-ob-kl-ln", text: `R/ ${ln}` });
				const use = rr.createEl("button", { cls: "mp-ob-mini", text: "📝 Pakai resep ini" });
				use.onclick = () => { void import("./rx-pro").then((x) => x.loadTemplate(hub, u.x, r.i)); };
			}
			for (const f of u.farm) card.createDiv({ cls: "mp-ob-kl-farm", text: `💬 ${clip(f, 260)}` });
			if (!u.rx.length && !u.farm.length) card.createDiv({ cls: "mp-ob-kl-farm is-mut", text: "Disebut dalam daftar obat tata laksana penyakit ini." });
		}
		if (!all && hits.length > shown.length) { const m = host.createEl("button", { cls: "mp-ob-more", text: `Tampilkan semua (${hits.length})` }); m.onclick = () => { all = true; draw(); }; }
	};
	const mk = (id: string, label: string, n: number) => {
		const b = chips.createEl("button", { cls: "mp-ob-chip" + (fsys === id ? " is-on" : "") });
		if (id) b.style.setProperty("--c", sysColor(id));
		b.createSpan({ text: label }); b.createSpan({ cls: "mp-ob-chip-n", text: String(n) });
		b.onclick = () => { fsys = id; chips.querySelectorAll(".mp-ob-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); all = false; draw(); };
	};
	mk("", "Semua", uses.length);
	for (const s of sys.sort((a, b) => uses.filter((u) => u.x.sys === b).length - uses.filter((u) => u.x.sys === a).length)) mk(s, SYS_NAME(s), uses.filter((u) => u.x.sys === s).length);
	q.oninput = () => { all = false; draw(); };
	draw();
	el.createDiv({ cls: "mp-ob-src", text: "Baris resep & kutipan tata laksana diambil dari materi penyakit masing-masing (lengkap dengan sumbernya di halaman penyakit). Sesuaikan dengan kondisi pasien." });
}

// ------------------------------------------------------------------ Ringkasan: penyakit ringkas + FAQ
export function dzPreview(hub: HubView, el: HTMLElement, d: Drug, go: (tab: string) => void) {
	const uses = usesOf(d); if (!uses.length) return;
	const s = section(el, "🩺", `Dipakai pada ${uses.length} penyakit`);
	const w = s.createDiv("mp-dz-links");
	for (const u of [...uses].sort((a, b) => b.rx.length - a.rx.length).slice(0, 8)) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: u.x.name }); b.onclick = () => openDisease(hub, u.x.id, "tx"); }
	const m = s.createEl("button", { cls: "mp-ob-pbtn", text: uses.length > 8 ? `Lihat semua ${uses.length} penyakit & baris resepnya →` : "Lihat baris resep tiap penyakit →" });
	m.onclick = () => go("klinis");
}
export function drugFaq(hub: HubView, el: HTMLElement, d: Drug) {
	const s = section(el, "❓", "Pertanyaan yang sering muncul", "mp-mt mp-ob-faqs");
	const qa = (q: string, a: string | string[]) => {
		const det = s.createEl("details", { cls: "mp-ob-faq" });
		det.createEl("summary", { text: q });
		const b = det.createDiv("mp-ob-faq-a");
		if (Array.isArray(a)) list(b, a.filter(Boolean)); else b.createDiv({ cls: "mp-md-p", text: a });
	};
	qa(`Untuk apa ${coreName(d)} dipakai?`, d.ind);
	qa("Bagaimana cara memakainya?", [d.how, FOOD[d.id] ? `Makanan & minuman: ${FOOD[d.id]}` : ""].filter(Boolean).join(" "));
	const pc = pregCat(d);
	qa("Bolehkah untuk ibu hamil?", `${PCAT[pc]?.l ?? ""} — ${d.preg}`);
	qa("Bolehkah saat menyusui?", d.lact);
	qa("Perlu penyesuaian pada gangguan ginjal atau hati?", [d.renal ? `Ginjal: ${d.renal}` : "Ginjal: tidak ada penyesuaian khusus di database.", d.hepar ? `Hati: ${d.hepar}` : "Hati: tidak ada penyesuaian khusus di database."]);
	qa("Efek samping apa yang perlu diwaspadai?", [...d.se.slice(0, 8), ...d.warn.slice(0, 4)]);
	qa("Kapan tidak boleh dipakai?", d.ci);
	if (d.antidote) qa("Bagaimana bila terjadi keracunan atau overdosis?", d.antidote);
	const ix = ixOf(d, allDrugs(hub.plugin)).filter((x) => x.rule.sev === "kontra" || x.rule.sev === "mayor");
	if (ix.length) qa("Obat apa yang berbahaya bila dipakai bersamaan?", ix.slice(0, 8).map((x) => `${x.other.name} — ${x.rule.eff}`));
}

// ------------------------------------------------------------------ Interaksi: cek cepat + makanan
export function ixQuick(hub: HubView, el: HTMLElement, d: Drug) {
	const s = el.createDiv("mp-ob-ixq");
	s.createDiv({ cls: "mp-ob-k", text: `⚡ Cek cepat: ${coreName(d)} + obat lain` });
	const out = s.createDiv("mp-ob-ixq-out");
	drugPicker(s, hub.plugin, (o) => {
		out.empty();
		const r = out.createDiv("mp-ob-ixq-r");
		if (o.id === d.id) { r.setText("Pilih obat yang berbeda."); return; }
		const hit = ixOf(d, [o]);
		if (!hit.length) {
			r.addClass("is-none");
			r.createDiv({ cls: "mp-strong", text: `${coreName(d)} + ${o.name}` });
			r.createDiv({ cls: "mp-small", text: "Tidak ada interaksi yang tercatat di database MedPro. Ini bukan jaminan aman — periksa sumber lain bila ragu (mis. kombinasi baru, dosis tinggi, lansia)." });
		}
		for (const { rule } of hit) {
			const c = out.createDiv("mp-md-ixrow");
			c.style.setProperty("--c", SEV_INFO[rule.sev].color);
			const h = c.createDiv("mp-md-ixrow-h");
			h.createSpan({ cls: "mp-md-sevb", text: `${SEV_INFO[rule.sev].icon} ${SEV_INFO[rule.sev].label}` });
			const a = h.createEl("button", { cls: "mp-md-link", text: o.name }); a.onclick = () => openDrug(hub, o.id);
			if (rule.src) h.createSpan({ cls: "mp-md-src", text: rule.src });
			c.createDiv({ cls: "mp-md-p", text: rule.eff });
			c.createDiv({ cls: "mp-small mp-md-act", text: `➜ ${rule.act}` });
		}
		const add = out.createEl("button", { cls: "mp-ob-mini", text: "＋ Masukkan keduanya ke cek interaksi lengkap" });
		add.onclick = () => { const m = med(hub.plugin); for (const id of [d.id, o.id]) if (!m.inter.includes(id)) m.inter.push(id); hub.plugin.requestSave(); hub.navigate("medinter"); };
	}, "Ketik nama obat kedua… (mis. warfarin, simvastatin)");
	if (FOOD[d.id]) { const f = el.createDiv("mp-ob-food"); f.createDiv({ cls: "mp-ob-k", text: "🍽️ Makanan & minuman" }); f.createDiv({ cls: "mp-md-p", text: FOOD[d.id] }); }
}
