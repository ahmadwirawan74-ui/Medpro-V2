/**
 * Tambahan Pemeriksaan fisik (6.x–8.x) dengan komponen asli 5.13:
 *   Samping pasien — satu langkah aktif yang besar + pengukur waktu (Spasi = selesai & lanjut, ↑/↓ = pindah)
 *   Konteks cepat  — alat, nilai normal, poin penguji, progres, catatan, organ & penyakit terkait dalam laci
 */
import type { HubView } from "../hub-view";
import { learnBest } from "../learn-kit";
import { anatForPf, openAnat } from "../med-anat";
import { DISEASES } from "../med-dis";
import type { PfMat } from "../med-pf-skdi";
import { acc, mlist } from "../med-ui";
import { med } from "../medis";
import { openDisease } from "../dz/keadaan";
import { pfDeep } from "../pf51/index";
import { play } from "../sound";
import { dsDrawer, dsIconBtn } from "../ui/ds";
import { btn } from "../util";
import { setIcon } from "obsidian";

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
export function samping(hub: HubView, b: HTMLElement, x: PfMat) {
	const m = med(hub.plugin), key = `pfm:${x.id}`, done = new Set((m.notes[key] ?? "").split(",").filter(Boolean)), dp = pfDeep(x.id), N = x.steps.length; let at = Math.max(0, x.steps.findIndex((_, i) => !done.has(String(i)))), t0 = 0, sum = 0;
	const bar = b.createDiv("mp-pfs-bar"), tr = bar.createDiv({ cls: "mp-mx-bar", attr: { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(N), "aria-label": "Langkah selesai" } }), fl = tr.createDiv("mp-mx-bar-f"), lb = bar.createSpan("mp-small mp-strong"), ck = bar.createSpan({ cls: "mp-pf-clock", text: "00:00" });
	const pb = dsIconBtn(bar, "play", "Mulai / jeda pengukur waktu", () => { if (t0) { sum += Date.now() - t0; t0 = 0; } else t0 = Date.now(); ikon(); }), ikon = () => { pb.empty(); setIcon(pb, t0 ? "pause" : "play"); }; const iv = window.setInterval(() => { if (!ck.isConnected) { window.clearInterval(iv); return; } ck.setText(clock(Math.floor((sum + (t0 ? Date.now() - t0 : 0)) / 1000))); }, 500);
	btn(bar, { text: "Ulang", icon: "rotate-ccw", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { done.clear(); m.notes[key] = ""; hub.plugin.requestSave(); at = 0; sum = 0; t0 = 0; ikon(); draw(); } });
	const o = b.createEl("ol", { cls: "mp-pfs", attr: { tabindex: "0", "aria-label": "Langkah pemeriksaan" } });
	const set = (i: number, v: boolean) => { if (v) done.add(String(i)); else done.delete(String(i)); m.notes[key] = [...done].join(","); if (x.steps.every((_, j) => done.has(String(j)))) { const d = (m.pfDone ??= {}); if (!d[x.id]) { d[x.id] = Date.now(); play("chime"); } } hub.plugin.requestSave(); };
	const next = () => { set(at, true); const n = x.steps.findIndex((_, i) => i > at && !done.has(String(i))); at = n >= 0 ? n : Math.min(N - 1, at + 1); draw(true); };
	const draw = (foc = false) => {
		const n = x.steps.filter((_, i) => done.has(String(i))).length; fl.style.width = `${(n / N) * 100}%`; tr.setAttr("aria-valuenow", String(n)); lb.setText(`${n}/${N}`); o.empty();
		x.steps.forEach(([t, how], i) => {
			const ok = done.has(String(i)), cur = i === at, li = o.createEl("li", { cls: (ok ? "is-done" : "") + (cur ? " is-now" : ""), attr: cur ? { "aria-current": "step" } : {} }), c = li.createEl("button", { cls: "mp-pfs-n", attr: { type: "button", "aria-label": ok ? `Batalkan langkah ${i + 1}` : `Tandai langkah ${i + 1} selesai`, "aria-pressed": String(ok) } }); if (ok) setIcon(c, "check"); else c.setText(String(i + 1)); c.onclick = () => { set(i, !ok); at = i; draw(); };
			const d = li.createDiv("mp-pfs-c"); d.createEl("button", { cls: "mp-pfs-t", text: t, attr: { type: "button" } }).onclick = () => { at = i; draw(); }; if (how) d.createDiv({ cls: "mp-pfs-h", text: how }); const why = dp?.why?.[i]; if (why && cur) { const w = d.createDiv("mp-pfs-w"); w.createEl("b", { text: "Mengapa: " }); w.appendText(why); }
			if (cur && !ok) btn(d.createDiv("mp-dz-links"), { text: "Selesai, lanjut", icon: "arrow-down", cls: "mp-btn-primary mp-btn-sm", onClick: () => next() }); if (cur && foc) window.requestAnimationFrame(() => li.scrollIntoView({ block: "nearest", behavior: "smooth" }));
		});
	};
	o.onkeydown = (e) => { if (e.target !== o && (e.target as HTMLElement).tagName === "BUTTON" && e.key === " ") return; if (e.key === " ") { e.preventDefault(); next(); } else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = Math.max(0, Math.min(N - 1, at + (e.key === "ArrowDown" ? 1 : -1))); draw(true); o.focus(); } }; draw();
	if (x.key.length) mlist(acc(b, "⭐", "Poin kritis yang dinilai penguji", false, "is-amber"), x.key);
}
export function konteksPf(hub: HubView, x: PfMat, nCek: number, go: (t: string) => void) {
	dsDrawer(hub.contentEl, x.name, (h, close) => {
		const m = med(hub.plugin), sec = (t: string) => { h.createDiv({ cls: "mp-dza-k", text: t }); return h.createDiv("mp-dzk"); }, kv = (g: HTMLElement, k: string, v: string) => { const r = g.createDiv("mp-dzk-kv"); r.createSpan({ text: k }); r.createSpan({ text: v }); }, chip = (g: HTMLElement, t: string, on: () => void) => { const b = g.createEl("button", { cls: "mp-md-rchip is-link", text: t, attr: { type: "button" } }); b.onclick = () => { close(); on(); }; };
		mlist(sec("Sebelum mulai"), [x.tools.length ? `Alat: ${x.tools.join(", ")}` : "Tanpa alat khusus", ...x.prep.slice(0, 3)]); mlist(sec("Normal"), x.normal.slice(0, 5)); if (x.key.length) mlist(sec("Poin penguji"), x.key.slice(0, 5));
		const p = sec("Progres"), rc = learnBest(hub, `pf:${x.id}`); kv(p, "Langkah dicentang", `${nCek} dari ${x.steps.length}`); kv(p, "OSCE terbaik", m.pfBest?.[x.id] !== undefined ? `${m.pfBest[x.id]}%` : "belum"); kv(p, "Latihan satu per satu", rc !== undefined ? `${rc}%` : "belum");
		const an = anatForPf(x.id); if (an.length) { const g = sec("Anatomi terkait").createDiv("mp-dz-links"); for (const { s, p: pt } of an.slice(0, 8)) chip(g, pt.name, () => openAnat(hub, s.id, pt.id)); }
		const dz = x.dz.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d); if (dz.length) { const g = sec("Penyakit terkait").createDiv("mp-dz-links"); for (const d of dz.slice(0, 10)) chip(g, d.name, () => openDisease(hub, d.id, "dx")); }
		const n = sec("Catatan pribadi"), st = createDiv({ cls: "mp-small mp-muted" }), k = `pfnote:${x.id}`, ta = n.createEl("textarea", { cls: "mp-md-note", attr: { rows: "4", placeholder: "Umpan balik penguji, trik sendiri, atau sumber lain", "aria-label": "Catatan pribadi" } }); n.appendChild(st); ta.value = m.notes[k] ?? ""; let t = 0; ta.oninput = () => { st.setText("Menyimpan…"); window.clearTimeout(t); t = window.setTimeout(() => { if (ta.value.trim()) m.notes[k] = ta.value; else delete m.notes[k]; hub.plugin.requestSave(); st.setText("Tersimpan"); }, 400); };
		btn(n, { text: "Buka dokumentasi", icon: "clipboard-list", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { close(); go("doc"); } });
	});
}
