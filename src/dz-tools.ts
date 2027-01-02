/**
 * MedPro 4.4 — Alat interaktif halaman Penyakit:
 *  • Kartu jaga 60 detik — 5 panel geser (Kenali · Pastikan · Tangani · Waspadai · Rujuk & edukasi), teks besar untuk
 *    dibaca cepat saat jaga; mode "Uji diri" menyamarkan butir sampai diketuk; tombol tulis resep untuk pasien aktif.
 *  • Bandingkan penyakit — 2–3 penyakit berdampingan (definisi, klinis, PF khas, diagnosis, penunjang, terapi, rujuk,
 *    SKDI); butir yang khas tiap penyakit ditandai agar beda diagnosis banding mudah terlihat.
 * Isi diambil dari materi penyakit MedPro (PNPK/PPK Kemenkes, pedoman organisasi profesi) — bukan pengganti penilaian klinis.
 */
import { PLUS } from "./dz-plus-all";
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { acuanLvl, DISEASES, Disease, LEVELS } from "./med-dis";
import { redFlags } from "./dz-extra";
import { play } from "./sound";
import { store } from "./kit";
import { comparePdf } from "./ui/cmp-pdf";
const savedCmp = (hub: HubView) => store<{ list: string[] }>(hub, "dzCmpSaved", () => ({ list: [] }));

const rootOf = (hub: HubView): HTMLElement => (hub.contentEl.closest(".mp") as HTMLElement | null) ?? hub.contentEl;
const nrm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const clean = (x: string) => x.replace(/\s+/g, " ").trim();

// ================================================================== kartu jaga 60 detik
interface Panel { k: string; ic: string; t: string; c: string; groups: [string, string[]][] }
function panelsOf(d: Disease): Panel[] {
	const rx = d.rx[0];
	return [
		{ k: "kenali", ic: "🤒", t: "Kenali", c: "#0ea5e9", groups: [["Gejala & tanda", d.klinis.slice(0, 5)], ["Temuan PF khas", d.pf.slice(0, 4)]] },
		{ k: "pastikan", ic: "🎯", t: "Pastikan", c: "#7c3aed", groups: [["Diagnosis", d.dx.slice(0, 4)], ["Penunjang", (d.lab ?? []).slice(0, 4)], ["Diagnosis banding", d.ddx.slice(0, 4)]] },
		{ k: "tangani", ic: "💊", t: "Tangani", c: "#16a34a", groups: [["Farmakologis", d.farm.slice(0, 5)], ["Non-farmakologis", d.non.slice(0, 3)], ...(rx ? [[`Resep panduan · ${rx.label}`, rx.items.map((i) => `R/ ${i.r} — ${i.s}`)] as [string, string[]]] : [])] },
		{ k: "waspadai", ic: "🚨", t: "Waspadai", c: "#dc2626", groups: [["Tanda bahaya", redFlags(d)], ["Komplikasi", (d.komp ?? []).slice(0, 4)]] },
		{ k: "rujuk", ic: "🚑", t: "Rujuk & edukasi", c: "#d97706", groups: [["Rujuk bila", (d.rujuk ?? []).slice(0, 4)], ["Edukasi pasien", d.edu.slice(0, 4)]] },
	].map((p) => ({ ...p, groups: p.groups.filter((g) => g[1].length) })).filter((p) => p.groups.length) as Panel[];
}

export function openQuickCard(hub: HubView, d: Disease, onRx?: () => void, onFull?: () => void) {
	const host = rootOf(hub);
	host.querySelector(".mp-kj")?.remove();
	const P = panelsOf(d);
	let cur = 0, quiz = false;
	const ov = host.createDiv("mp-kj");
	ov.setAttr("role", "dialog"); ov.setAttr("aria-label", `Kartu jaga ${d.name}`);
	const lv = LEVELS[d.lvl];
	const hd = ov.createDiv("mp-kj-hd");
	const ht = hd.createDiv("mp-kj-ht");
	ht.createDiv({ cls: "mp-kj-k", text: `KARTU JAGA 60 DETIK${d.icd ? ` · ${d.icd}` : ""}` });
	ht.createDiv({ cls: "mp-kj-t", text: d.name });
	if (lv) ht.createDiv({ cls: "mp-kj-lv", text: `${acuanLvl(d)} ${d.lvl} · ${lv.short}` });
	const qz = hd.createEl("button", { cls: "mp-kj-qz", text: "🧠 Uji diri" });
	const x = hd.createEl("button", { cls: "mp-kj-x", attr: { "aria-label": "Tutup" } }); setIcon(x, "x");
	const tabs = ov.createDiv("mp-kj-tabs");
	const stage = ov.createDiv("mp-kj-stage");
	const tb: HTMLButtonElement[] = [];
	P.forEach((p, i) => {
		const b = tabs.createEl("button", { cls: "mp-kj-tab", text: `${p.ic} ${p.t}` }); b.style.setProperty("--c", p.c); b.onclick = () => go(i); tb.push(b);
		const pan = stage.createDiv("mp-kj-pan"); pan.style.setProperty("--c", p.c);
		const ph = pan.createDiv("mp-kj-ph"); ph.createSpan({ cls: "mp-kj-phi", text: p.ic }); ph.createSpan({ text: p.t }); ph.createSpan({ cls: "mp-kj-phn", text: `${i + 1}/${P.length}` });
		for (const [gt, items] of p.groups) {
			const g = pan.createDiv("mp-kj-g");
			g.createDiv({ cls: "mp-kj-gt", text: gt });
			const ul = g.createEl("ul");
			for (const it of items) { const li = ul.createEl("li", { text: clean(it) }); li.onclick = () => { if (quiz) li.toggleClass("is-shown", !li.hasClass("is-shown")); }; }
		}
	});
	const ft = ov.createDiv("mp-kj-ft");
	const pv = ft.createEl("button", { cls: "mp-kj-nav", attr: { "aria-label": "Sebelumnya" } }); setIcon(pv, "chevron-left");
	const dots = ft.createDiv("mp-kj-dots");
	const dd = P.map((_, i) => { const s = dots.createEl("button", { cls: "mp-kj-dot", attr: { "aria-label": `Panel ${i + 1}` } }); s.onclick = () => go(i); return s; });
	const nx = ft.createEl("button", { cls: "mp-kj-nav", attr: { "aria-label": "Berikutnya" } }); setIcon(nx, "chevron-right");
	const acts = ov.createDiv("mp-kj-acts");
	if (d.rx.length && onRx) { const b = acts.createEl("button", { cls: "mp-kj-act is-pri", text: "📝 Tulis resep untuk pasien aktif" }); b.onclick = () => { close(); onRx(); }; }
	if (onFull) { const b = acts.createEl("button", { cls: "mp-kj-act", text: "📖 Materi lengkap" }); b.onclick = () => { close(); onFull(); }; }
	const go = (i: number, smooth = true) => {
		cur = Math.max(0, Math.min(P.length - 1, i));
		const w = stage.clientWidth; stage.scrollTo({ left: w * cur, behavior: smooth ? "smooth" : "auto" });
		tb.forEach((b, j) => b.toggleClass("is-on", j === cur)); dd.forEach((b, j) => b.toggleClass("is-on", j === cur));
		tb[cur]?.scrollIntoView({ block: "nearest", inline: "center", behavior: smooth ? "smooth" : "auto" });
		ov.style.setProperty("--c", P[cur]?.c ?? "#0ea5e9");
		pv.disabled = cur === 0; nx.disabled = cur === P.length - 1;
	};
	let st = 0;
	stage.onscroll = () => { window.clearTimeout(st); st = window.setTimeout(() => { const i = Math.round(stage.scrollLeft / Math.max(1, stage.clientWidth)); if (i !== cur) { cur = i; go(i, false); } }, 90); };
	pv.onclick = () => go(cur - 1); nx.onclick = () => go(cur + 1);
	qz.onclick = () => { quiz = !quiz; ov.toggleClass("is-quiz", quiz); qz.toggleClass("is-on", quiz); ov.querySelectorAll("li.is-shown").forEach((e) => e.removeClass("is-shown")); play("click"); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(cur + 1); else if (e.key === "ArrowLeft") go(cur - 1); };
	const close = () => { document.removeEventListener("keydown", key, true); ov.remove(); };
	x.onclick = close;
	document.addEventListener("keydown", key, true);
	window.setTimeout(() => go(0, false), 20);
	play("click");
}

// ================================================================== bandingkan penyakit
function ddxCandidates(d: Disease): Disease[] {
	const out: Disease[] = [];
	for (const t of d.ddx) {
		const q = nrm(t.split(/[(:—–-]/)[0]);
		if (q.length < 4) continue;
		const hit = DISEASES.find((x) => x.id !== d.id && (nrm(x.name) === q || nrm(x.name).startsWith(q) || q.startsWith(nrm(x.name))));
		if (hit && !out.includes(hit)) out.push(hit);
		if (out.length >= 6) break;
	}
	if (out.length < 3) for (const x of DISEASES) { if (x.sys === d.sys && x.id !== d.id && !out.includes(x)) out.push(x); if (out.length >= 6) break; }
	return out;
}
/** Dimuat saat dipakai: f9/dasar menarik modul yang juga memakai halaman penyakit, jadi impor biasa membuat urutan muat melingkar. */
const kartu = async (hub: HubView, L: { q: string; a: string }[], dek: string) => (await import("./f9/dasar")).keFlashcard(hub, L, dek);
const pl = (d: Disease) => PLUS[d.id];
const ROWS: [string, string, (d: Disease) => string[]][] = [
	["📖", "Definisi", (d) => [d.def]],
	["👥", "Siapa yang kena", (d) => d.epi.slice(0, 4)],
	["🧬", "Penyebab", (d) => d.etio.slice(0, 5)],
	["🧠", "Patofisiologi", (d) => d.pato.slice(0, 3)],
	["🤒", "Gejala & tanda", (d) => d.klinis.slice(0, 6)],
	["🩺", "PF khas", (d) => d.pf.slice(0, 5)],
	["🎯", "Diagnosis", (d) => d.dx.slice(0, 5)],
	["🧪", "Penunjang", (d) => (d.lab?.length ? d.lab : pl(d)?.lab?.flat() ?? []).slice(0, 6)],
	["🚨", "Tanda bahaya", (d) => (pl(d)?.rf ?? []).slice(0, 5)],
	["💊", "Terapi", (d) => [...d.farm.slice(0, 4), ...d.non.slice(0, 2)]],
	["⚠️", "Komplikasi", (d) => (d.komp ?? []).slice(0, 5)],
	["📈", "Prognosis", (d) => (pl(d)?.prog ? [pl(d)!.prog!] : [])],
	["🛡️", "Pencegahan", (d) => (pl(d)?.cegah ?? []).filter((x) => x !== "—").slice(0, 4)],
	["🚑", "Rujuk bila", (d) => (d.rujuk ?? []).slice(0, 4)],
];
/** Pasangan yang sering tertukar. */
export const PASANGAN: [string, string[]][] = [["Perdarahan otak", ["hematoma-epidural", "hematoma-subdural", "sah", "perdarahan-intraserebral"]], ["Asma dan PPOK", ["asma", "ppok-stabil"]], ["Dengue dan malaria", ["dengue", "malaria"]], ["Hipertiroid dan hipotiroid", ["hipertiroid", "hipotiroid"]], ["Migren dan nyeri kepala tegang", ["migren", "tth"]], ["KAD dan HHS", ["kad", "hhs"]], ["Angina dan SKA", ["angina", "ska"]], ["ISK bawah dan pielonefritis", ["isk", "pielonefritis"]]];
/** Kata kunci (≥ 5 huruf) — untuk menandai butir yang khas satu penyakit. */
const words = (s: string) => new Set(nrm(s).split(" ").filter((w) => w.length >= 5));

export function openCompare(hub: HubView, d: Disease, open: (id: string) => void, awal?: string[]) {
	const host = rootOf(hub);
	host.querySelector(".mp-dzc")?.remove();
	let sel: Disease[] = [d], mode: "" | "beda" | "sama" = ""; const isiAwal = (ids: string[]) => ids.map((id) => DISEASES.find((x) => x.id === id)).filter((x): x is Disease => !!x);
	const cand = ddxCandidates(d);
	if (awal) sel = isiAwal(awal); else if (cand[0]) sel.push(cand[0]);
	const ov = host.createDiv("mp-dzc");
	ov.setAttr("role", "dialog"); ov.setAttr("aria-label", "Bandingkan penyakit");
	const hd = ov.createDiv("mp-dzc-hd");
	const ht = hd.createDiv("mp-dzc-ht"); ht.createDiv({ cls: "mp-kj-k", text: "BANDINGKAN PENYAKIT" }); ht.createDiv({ cls: "mp-dzc-t", text: "Apa bedanya?" });
	const x = hd.createEl("button", { cls: "mp-kj-x", attr: { "aria-label": "Tutup" } }); setIcon(x, "x");
	const pick = ov.createDiv("mp-dzc-pick");
	const body = ov.createDiv("mp-dzc-body");
	const draw = () => {
		pick.empty(); body.empty();
		{ const r = pick.createDiv("mp-dzc-saved is-pas"); r.createSpan({ cls: "l", text: "Sering tertukar:" }); for (const [t, ids] of PASANGAN) { const on = ids.join() === sel.map((s) => s.id).join(); r.createEl("button", { cls: "mp-dzc-tool" + (on ? " is-on" : ""), text: t, attr: { type: "button" } }).onclick = () => { sel = isiAwal(ids); draw(); }; } }
		const cw = pick.createDiv("mp-dzc-chips");
		for (const s of sel) { const c = cw.createDiv("mp-dzc-sel"); c.createSpan({ text: s.name }); if (sel.length > 1) { const b = c.createEl("button", { text: "✕", attr: { "aria-label": `Hapus ${s.name}` } }); b.onclick = () => { sel.splice(sel.indexOf(s), 1); draw(); }; } }
		if (sel.length < 4) {
			const sug = pick.createDiv("mp-dzc-sug");
			sug.createSpan({ cls: "mp-dzc-sl", text: "Tambah:" });
			for (const c of (sel[0] === d ? cand : ddxCandidates(sel[0])).filter((y) => !sel.includes(y)).slice(0, 5)) { const b = sug.createEl("button", { cls: "mp-dzc-add", text: `＋ ${c.name}` }); b.onclick = () => { sel.push(c); play("click"); draw(); }; }
			const inp = pick.createEl("input", { cls: "mp-dzc-in", type: "text", attr: { placeholder: "Cari penyakit lain untuk dibandingkan…", "data-no-frasa": "1" } });
			const res = pick.createDiv("mp-dzc-res");
			inp.oninput = () => {
				res.empty(); const q = nrm(inp.value); if (q.length < 2) return;
				for (const y of DISEASES.filter((z) => !sel.includes(z) && nrm(`${z.name} ${z.en ?? ""} ${z.icd ?? ""}`).includes(q)).slice(0, 6)) { const b = res.createEl("button", { cls: "mp-dzc-add", text: `＋ ${y.name}` }); b.onclick = () => { sel.push(y); draw(); }; }
			};
		}
		// 7.4: alat — hanya perbedaan, urutkan kolom, salin Markdown
		const tools = body.createDiv("mp-dzc-tools"), md: string[] = [`| | ${sel.map((s) => s.name).join(" | ")} |`, `|---|${sel.map(() => "---").join("|")}|`], tbl: string[][] = [];
		for (const [k, l] of [["beda", "Hanya perbedaan"], ["sama", "Hanya persamaan"]] as const) tools.createEl("button", { cls: "mp-dzc-tool" + (mode === k ? " is-on" : ""), text: l, attr: { type: "button", "aria-pressed": String(mode === k) } }).onclick = () => { mode = mode === k ? "" : k; draw(); };
		const t2 = tools.createEl("button", { cls: "mp-dzc-tool", text: "Salin Markdown", attr: { type: "button" } }); t2.onclick = () => { void navigator.clipboard?.writeText(md.join("\n")).then(() => new Notice("Tabel perbandingan disalin (Markdown)")); };
		tools.createEl("button", { cls: "mp-dzc-tool", text: "Ekspor PDF", attr: { type: "button" } }).onclick = () => void comparePdf(hub.plugin, { title: `Perbandingan ${sel.map((s) => s.name).join(" vs ")}`, heads: sel.map((s) => s.name), rows: tbl, note: "Isi dari materi penyakit MedPro (PNPK/PPK Kemenkes dan pedoman organisasi profesi). Kolom kosong berarti data belum tersedia di MedPro." + (mode === "beda" ? " Hanya baris yang berbeda yang ditampilkan." : "") });
		if (sel.length > 1) tools.createEl("button", { cls: "mp-dzc-tool", text: "Simpan perbandingan", attr: { type: "button" } }).onclick = () => { const sv2 = savedCmp(hub), ids = sel.map((s) => s.id), k = ids.join("|"); if (!sv2.list.includes(k)) { sv2.list.unshift(k); sv2.list.splice(12); hub.plugin.requestSave(); } new Notice("Perbandingan disimpan"); draw(); };
		{ const L = savedCmp(hub).list.filter((k) => k !== sel.map((s) => s.id).join("|")); if (L.length) { const r = body.createDiv("mp-dzc-saved"); r.createSpan({ cls: "l", text: "Tersimpan:" }); for (const k of L.slice(0, 6)) { const ds = k.split("|").map((id) => DISEASES.find((x) => x.id === id)).filter((x): x is Disease => !!x); if (ds.length < 2) continue; const b = r.createEl("button", { cls: "mp-dzc-tool", text: ds.map((x) => x.name.split(/[ (]/)[0]).join(" vs "), attr: { type: "button", title: ds.map((x) => x.name).join(" vs ") } }); b.onclick = () => { sel.length = 0; sel.push(...ds); draw(); }; const x = r.createEl("button", { cls: "mp-dzc-x", text: "×", attr: { type: "button", "aria-label": "Hapus perbandingan tersimpan" } }); x.onclick = () => { const sv2 = savedCmp(hub); sv2.list = sv2.list.filter((y) => y !== k); hub.plugin.requestSave(); draw(); }; } } }
		tools.createEl("button", { cls: "mp-dzc-tool", text: "Jadikan flashcard", attr: { type: "button" } }).onclick = () => { const nm = sel.map((s) => s.name).join(" dan "); void kartu(hub, tbl.filter((r) => r.slice(1).filter((x) => x).length > 1).map((r) => ({ q: `Bandingkan ${nm}: ${r[0].toLowerCase()}`, a: sel.map((s, i) => `${s.name}: ${r[i + 1] || "belum tersedia"}`).join("\n") })), "Perbandingan penyakit"); };
		tools.createSpan({ cls: "mp-dzc-tn", text: `${sel.length}/4 penyakit` });
		// tabel berdampingan
		const grid = body.createDiv("mp-dzc-grid");
		grid.style.setProperty("--n", String(sel.length));
		grid.createDiv("mp-dzc-corner");
		sel.forEach((s, si) => { const hw = grid.createDiv("mp-dzc-colw"), h = hw.createEl("button", { cls: "mp-dzc-colh" }); h.createDiv({ cls: "mp-dzc-cn", text: s.name }); h.createDiv({ cls: "mp-dzc-cs", text: `${s.icd ?? ""} · SKDI ${s.lvl}` }); h.onclick = () => { close(); open(s.id); }; if (sel.length > 1) { const mv = hw.createDiv("mp-dzc-mv"); if (si > 0) mv.createEl("button", { text: "←", attr: { type: "button", "aria-label": `Geser ${s.name} ke kiri` } }).onclick = () => { sel.splice(si, 1); sel.splice(si - 1, 0, s); draw(); }; if (si < sel.length - 1) mv.createEl("button", { text: "→", attr: { type: "button", "aria-label": `Geser ${s.name} ke kanan` } }).onclick = () => { sel.splice(si, 1); sel.splice(si + 1, 0, s); draw(); }; } });
		for (const [ic, label, get] of ROWS) {
			const cols = sel.map((s) => get(s));
			if (cols.every((c) => !c.length)) continue;
			const bags = cols.map((c) => words(c.join(" "))), umum = (it: string, ci: number) => { const w = [...words(it)]; return w.length > 0 && w.filter((x) => bags.some((b, bi) => bi !== ci && b.has(x))).length / w.length >= 0.5; };
			if (mode === "sama" && sel.length > 1) { cols.forEach((c, i) => (cols[i] = c.filter((it) => umum(it, i)))); if (cols.filter((c) => c.length).length < 2) continue; }
			const keys = cols.map((c) => c.map(clean).join("; ")); if (mode === "beda" && sel.length > 1 && keys.every((k) => k === keys[0])) continue;
			md.push(`| ${label} | ${keys.map((k) => (k || "—").replace(/\|/g, "/")).join(" | ")} |`);
			tbl.push([label, ...keys]);
			grid.createDiv({ cls: "mp-dzc-rowh", text: `${ic} ${label}` });
			cols.forEach((items, ci) => {
				const cell = grid.createDiv("mp-dzc-cell"); cell.createEl("button", { cls: "mp-dzc-siapa", text: sel[ci].name, attr: { type: "button", "aria-label": `Buka materi ${sel[ci].name}` } }).onclick = () => { close(); open(sel[ci].id); };
				if (!items.length) { cell.createDiv({ cls: "mp-dzc-none", text: "—" }); return; }
				const ul = cell.createEl("ul");
				for (const it of items) {
					const w = [...words(it)];
					const uniq = label !== "Definisi" && w.length > 0 && w.filter((x) => bags.some((b, bi) => bi !== ci && b.has(x))).length / w.length < 0.34;
					ul.createEl("li", { cls: uniq ? "is-uniq" : "", text: clean(it) });
				}
			});
		}
		body.createDiv({ cls: "mp-dzc-leg", text: "✦ disorot = butir yang khas untuk penyakit itu (jarang muncul di kolom lain). Ketuk judul kolom untuk membuka materinya." });
	};
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
	const close = () => { document.removeEventListener("keydown", key, true); ov.remove(); };
	x.onclick = close;
	document.addEventListener("keydown", key, true);
	draw();
	play("click");
}
