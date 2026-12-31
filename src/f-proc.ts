/**
 * MedPro 1.2 — Atlas prosedur klinis: indikasi, kontraindikasi, alat (centang), langkah, komplikasi, mode tindakan.
 */
import { setIcon } from "obsidian";
import { arenaPanel, practiceStrip } from "./arena";
import type { HubView } from "./hub-view";
import { PROCS, PROC_GROUPS, procById, Proc } from "./f-proc-data";
import { addLogEntry } from "./f-logbook";
import { alertBox, backBar, badge, btn, bullets, card, checklist, copy, note, pageHead, pdfBuild, pdfSave, save, steps, store, table, tabs } from "./kit";
import { nrm } from "./med-ui";
import { learnBest, moduleHero, quickRow, stepPlayer, tileRow } from "./learn-kit";
import { sisipProc } from "./rl/sisip";
import { sisipProcSk } from "./sk/pintu";
const GIC: Record<string, string> = { "Kegawatdaruratan": "🚨", "Akses & cairan": "💧", "Injeksi & sampel": "💉", "Jalan napas & toraks": "🫁", "Luka & anestesi": "🩹", "Saluran cerna & kemih": "🧪", "Telinga, hidung & mata": "👂", "Neurologi": "🧠" };

interface PS { open: string; tab: string; q: string; chk: Record<string, boolean>; done: Record<string, number> }
const ui = { open: "", tab: "ringkas", q: "", grp: "" };
const ps = (hub: HubView) => store<PS>(hub, "proc", () => ({ open: "", tab: "ringkas", q: "", chk: {}, done: {} }));

export function openProc(hub: HubView, id: string) { ui.open = id; ui.tab = "ringkas"; hub.navigate("mprosedur"); }

export function renderProc(hub: HubView, el: HTMLElement) {
	const s = ps(hub);
	const p = procById(ui.open);
	if (p) return renderDetail(hub, el, p, s);
	const nDone = PROCS.filter((x) => s.done[x.id]).length;
	const runs = PROCS.map((x) => learnBest(hub, `proc:${x.id}`)).filter((v): v is number => v !== undefined);
	const root = el.createDiv("mp-dzh");
	const hero = moduleHero(root, {
		eye: "Keterampilan klinis · SKDI 4A", title: "Prosedur klinis", color: "#0d9488",
		sub: `${PROCS.length} tindakan langkah demi langkah · alat, indikasi, komplikasi, latihan ingat-ungkap & checklist OSCE`,
		pct: runs.length ? runs.reduce((a, b) => a + b, 0) / PROCS.length : 0, ring: `${runs.length}/${PROCS.length} dilatih`,
		stats: [
			{ ic: "🧠", v: `${runs.length}`, l: "sudah dilatih", pr: (runs.length / PROCS.length) * 100 },
			{ ic: "📒", v: `${Object.values(s.done).reduce((a, b) => a + b, 0)}`, l: `tindakan di logbook (${nDone} jenis)` },
			{ ic: "🎲", v: "Acak", l: "latihan 1 prosedur", on: () => { const x = PROCS[Math.floor(Math.random() * PROCS.length)]; ui.open = x.id; ui.tab = "latih"; hub.renderPage(); } },
		],
	});
	const sb = hero.slot.createDiv("mp-md-search mp-mx-search mp-dzh-search");
	sb.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = sb.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari tindakan (infus, kateter, jahit, RJP, sirkumsisi…)", enterkeyhint: "search" } });
	inp.value = ui.q;
	const qa = quickRow(root);
	for (const [ic, id, l] of [["❤️", "rjp", "RJP & AED"], ["👶", "resus-neo", "Resusitasi neonatus"], ["💧", "infus", "Infus"], ["🪡", "jahit", "Jahit luka"]] as const) qa(ic, l, () => { ui.open = id; ui.tab = "ringkas"; hub.renderPage(); });
	try { arenaPanel(hub, root, "prosedur"); } catch (e) { console.error(e); }
	tileRow(root, "Kelompok tindakan", PROC_GROUPS.filter((g) => PROCS.some((x) => x.group === g)).map((g) => { const xs = PROCS.filter((x) => x.group === g); const n = xs.filter((x) => learnBest(hub, `proc:${x.id}`) !== undefined).length; return { id: g, icon: GIC[g] ?? "🩺", name: g, sub: `${xs.length} tindakan · ${n} dilatih`, pct: (n / xs.length) * 100, color: xs[0].color, on: ui.grp === g }; }), (id) => { ui.grp = ui.grp === id ? "" : id; hub.renderPage(); }, ui.grp ? () => { ui.grp = ""; hub.renderPage(); } : undefined);
	const lh = root.createDiv("mp-dzh-listhead"); const lt = lh.createDiv("mp-grow"); lt.createDiv({ cls: "mp-dzh-lt", text: ui.grp || "Semua tindakan" }); const cnt = lt.createDiv({ cls: "mp-dzh-lc" });
	const body = root.createDiv("mp-prc-list");
	const draw = () => {
		body.empty();
		const q = nrm(ui.q);
		const list = PROCS.filter((x) => (!ui.grp || x.group === ui.grp) && (!q || nrm(x.name + " " + x.sub + " " + x.ind.join(" ")).includes(q)));
		cnt.setText(`${list.length} tindakan`);
		for (const x of list) {
			const c = body.createEl("button", { cls: "mp-prc-card" }); c.style.setProperty("--c", x.color);
			setIcon(c.createDiv("mp-prc-ic"), x.icon);
			const t = c.createDiv("mp-grow"); t.createDiv({ cls: "mp-prc-t", text: x.name }); t.createDiv({ cls: "mp-prc-s", text: x.sub });
			const m = t.createDiv("mp-prc-m"); m.createSpan({ text: `SKDI ${x.skdi}` }); m.createSpan({ text: `⏱ ${x.time}` }); m.createSpan({ text: `${x.steps.length} langkah` });
			const lb = learnBest(hub, `proc:${x.id}`); if (lb !== undefined) m.createSpan({ cls: "is-ok", text: `🧠 ${lb}%` });
			if (s.done[x.id]) m.createSpan({ cls: "is-ok", text: `📒 ${s.done[x.id]}×` });
			c.onclick = () => { ui.open = x.id; ui.tab = "ringkas"; hub.renderPage(); };
		}
		if (!list.length) body.createDiv({ cls: "mp-k-muted", text: "Tidak ada tindakan yang cocok." });
	};
	inp.oninput = () => { ui.q = inp.value; draw(); };
	draw();
	el = root;
	note(el, "Panduan ringkas untuk belajar & persiapan tindakan. Lakukan tindakan sesuai kompetensi, dengan supervisi bila diperlukan, dan ikuti SOP fasilitas.", "blue");
}

function renderDetail(hub: HubView, el: HTMLElement, p: Proc, s: PS) {
	el.addClass("mp-k"); el.style.setProperty("--c", p.color);
	backBar(el, "Semua prosedur", () => { ui.open = ""; hub.renderPage(); });
	const act = pageHead(el, { icon: p.icon, title: p.name, sub: p.sub, color: p.color, badge: "SKDI " + p.skdi });
	btn(act, "Catat ke logbook", "notebook-pen", () => { addLogEntry(hub, { kind: "tindakan", title: p.name, proc: p.id, icd: p.icd9 }); s.done[p.id] = (s.done[p.id] ?? 0) + 1; save(hub); hub.renderPage(); }, "primary");
	btn(act, "PDF", "file-down", () => void pdf(hub, p));
	const meta = el.createDiv("mp-k-chips");
	badge(meta, "⏱ " + p.time); badge(meta, "ICD-9-CM " + p.icd9, "teal"); badge(meta, p.group);
	if (s.done[p.id]) badge(meta, `Dilakukan ${s.done[p.id]}×`, "green");
	try { practiceStrip(hub, el, "prosedur", p.id); } catch (e) { console.error(e); }
	tabs(el, [{ id: "ringkas", label: "Ringkasan", icon: "file-text" }, { id: "alat", label: "Alat", icon: "package", n: p.tools.length }, { id: "langkah", label: "Langkah", icon: "list-ordered", n: p.steps.length }, { id: "latih", label: "Latihan", icon: "brain" }, { id: "mode", label: "Mode tindakan", icon: "circle-check" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	const key = (k: string) => p.id + ":" + k;
	if (ui.tab === "ringkas") {
		const sp = el.createDiv("mp-k-split");
		bullets(card(sp, { title: "Indikasi", icon: "circle-check", tone: "green" }), p.ind);
		bullets(card(sp, { title: "Kontraindikasi", icon: "ban", tone: "red" }), p.ci);
		bullets(card(el, { title: "Persiapan", icon: "clipboard-list" }), p.prep);
		const sp2 = el.createDiv("mp-k-split");
		bullets(card(sp2, { title: "Komplikasi", icon: "triangle-alert", tone: "amber" }), p.comp);
		bullets(card(sp2, { title: "Pasca tindakan", icon: "clipboard-check", tone: "blue" }), p.after);
		if (p.tips?.length) bullets(card(el, { title: "Tips", icon: "lightbulb", tone: "violet" }), p.tips);
		if (p.table) { const b = card(el, { title: p.table.title, icon: "table" }); table(b, p.table.head, p.table.rows); }
	} else if (ui.tab === "alat") {
		const b = card(el, { title: "Siapkan alat", icon: "package", sub: "Centang saat alat sudah siap", right: (h) => btn(h, "Reset", "rotate-ccw", () => { p.tools.forEach((_, i) => delete s.chk[key("t") + ":" + i]); save(hub); hub.renderPage(); }, "ghost") });
		checklist(b, p.tools, s.chk, () => save(hub), { key: key("t"), title: "Alat & bahan" }); try { sisipProc(hub, el, p.id, p.name.replace(/\s*\(.*\)\s*$/, "")); } catch (e) { console.error(e); }
		if (p.table) { const t = card(el, { title: p.table.title, icon: "table" }); table(t, p.table.head, p.table.rows); }
	} else if (ui.tab === "langkah") {
		const b = card(el, { title: "Langkah tindakan", icon: "list-ordered" });
		steps(b, p.steps);
		const c = el.createDiv("mp-k-row");
		btn(c, "Salin langkah", "copy", () => void copy(`${p.name}\n` + p.steps.map((x, i) => `${i + 1}. ${x.t}${x.d ? " — " + x.d.replace(/\n/g, " ") : ""}`).join("\n")));
	} else if (ui.tab === "latih") {
		try { sisipProcSk(hub, el, p.id); } catch (e) { console.error(e); }
		stepPlayer(hub, el, { key: `proc:${p.id}`, title: p.name, color: p.color, steps: p.steps });
		if (p.tips?.length) bullets(card(el, { title: "Tips", icon: "lightbulb", tone: "violet" }), p.tips);
		bullets(card(el, { title: "Komplikasi yang harus diwaspadai", icon: "triangle-alert", tone: "amber" }), p.comp);
	} else {
		// mode tindakan: semua centang dalam satu alur
		alertBox(el, "blue", "Mode tindakan", "Ikuti dari atas ke bawah: persiapan → alat → langkah → pasca tindakan. Centang setiap butir. Status tersimpan otomatis.", "circle-check");
		const all = [["Persiapan", p.prep, "p"], ["Alat siap", p.tools, "t"], ["Langkah", p.steps.map((x) => x.t + (x.warn ? "  ⚠ " + x.warn : "")), "s"], ["Pasca tindakan", p.after, "a"]] as [string, string[], string][];
		for (const [t, items, k] of all) checklist(el, items, s.chk, () => save(hub), { key: key(k), title: t });
		const r = el.createDiv("mp-k-row");
		btn(r, "Selesai — catat ke logbook", "notebook-pen", () => { addLogEntry(hub, { kind: "tindakan", title: p.name, proc: p.id, icd: p.icd9 }); s.done[p.id] = (s.done[p.id] ?? 0) + 1; for (const k of Object.keys(s.chk)) if (k.startsWith(p.id + ":")) delete s.chk[k]; save(hub); hub.renderPage(); }, "primary");
		btn(r, "Reset centang", "rotate-ccw", () => { for (const k of Object.keys(s.chk)) if (k.startsWith(p.id + ":")) delete s.chk[k]; save(hub); hub.renderPage(); }, "ghost");
	}
}

async function pdf(hub: HubView, p: Proc) {
	const c = pdfBuild({
		title: p.name,
		blocks: [
			{ kv: [["Kompetensi SKDI", p.skdi], ["Kode ICD-9-CM", p.icd9], ["Perkiraan waktu", p.time]] },
			{ h: "Indikasi" }, { list: p.ind }, { h: "Kontraindikasi" }, { list: p.ci },
			{ h: "Alat & bahan" }, { check: p.tools.map((t) => [t, false]) },
			{ h: "Persiapan" }, { list: p.prep },
			{ h: "Langkah" }, { list: p.steps.map((x, i) => `${i + 1}. ${x.t}${x.d ? " — " + x.d.replace(/\n/g, " ") : ""}${x.warn ? " (Perhatian: " + x.warn + ")" : ""}`) },
			{ h: "Komplikasi" }, { list: p.comp }, { h: "Pasca tindakan" }, { list: p.after },
			...(p.table ? [{ h: p.table.title }, { table: { head: p.table.head, rows: p.table.rows } }] : []),
		],
	});
	await pdfSave(hub, c, "Prosedur", p.name);
}
export const _ic = setIcon;
