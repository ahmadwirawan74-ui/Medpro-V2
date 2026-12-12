/**
 * MedPro 3.5 — Komponen belajar bersama: hero beranda modul (cincin progres + statistik), ubin kategori,
 * dan "pemutar langkah" ingat-ungkap (active recall) untuk keterampilan klinis & prosedur.
 */
import { organ } from "./ui/art";
import type { HubView } from "./hub-view";
import { store, save } from "./kit";

// ------------------------------------------------------------------ hero
export interface HeroStat { ic: string; v: string; l: string; on?: () => void; pr?: number }
export function moduleHero(el: HTMLElement, o: { eye: string; title: string; sub: string; pct: number; ring: string; stats: HeroStat[]; color?: string }) {
	const hero = el.createDiv("mp-dzh-hero");
	if (o.color) hero.style.setProperty("--dzh-a", o.color);
	const top = hero.createDiv("mp-dzh-top");
	const tt = top.createDiv("mp-grow");
	tt.createDiv({ cls: "mp-dzh-eye", text: o.eye });
	tt.createEl("h2", { cls: "mp-dzh-h", text: o.title });
	tt.createDiv({ cls: "mp-dzh-sub", text: o.sub });
	const ring = top.createDiv({ cls: "mp-dzh-ring" });
	ring.style.setProperty("--p", String(Math.max(o.pct, o.pct > 0 ? 2 : 0)));
	ring.createDiv({ cls: "mp-dzh-ringv", text: `${Math.round(o.pct)}%` });
	ring.createDiv({ cls: "mp-dzh-ringl", text: o.ring });
	const slot = hero.createDiv();
	const stats = hero.createDiv("mp-dzh-stats");
	for (const s of o.stats) {
		const b = stats.createEl(s.on ? "button" : "div", { cls: "mp-dzh-stat" + (s.on ? " is-btn" : "") });
		b.createSpan({ cls: "mp-dzh-stic", text: s.ic });
		const t = b.createDiv(); t.createDiv({ cls: "mp-dzh-stv", text: s.v }); t.createDiv({ cls: "mp-dzh-stl", text: s.l });
		if (s.pr !== undefined) { const bar = b.createDiv("mp-dzh-stbar"); bar.createDiv().style.width = `${Math.min(100, s.pr)}%`; }
		if (s.on) (b as HTMLButtonElement).onclick = s.on;
	}
	return { hero, slot };
}
export function quickRow(el: HTMLElement) {
	const q = el.createDiv("mp-dzh-quick");
	return (ic: string, l: string, on: () => void, cls = "") => { const b = q.createEl("button", { cls: "mp-dzh-qa " + cls }); b.createSpan({ cls: "mp-dzh-qai", text: ic }); b.createSpan({ text: l }); b.onclick = on; return b; };
}
export function tileRow(el: HTMLElement, title: string, items: { id: string; icon: string; name: string; sub: string; pct: number; color: string; on: boolean }[], onPick: (id: string) => void, onClear?: () => void) {
	const sh = el.createDiv("mp-dzh-sec"); sh.createSpan({ text: title });
	if (onClear) { const x = sh.createEl("button", { cls: "mp-dzh-link", text: "Semua ✕" }); x.onclick = onClear; }
	const g = el.createDiv("mp-dzh-sys");
	for (const it of items) {
		const b = g.createEl("button", { cls: "mp-dzh-tile" + (it.on ? " is-on" : "") });
		b.style.setProperty("--c", it.color);
		const ti = b.createDiv({ cls: "mp-dzh-ti", text: it.icon });
		const og = organ(it.id); if (og) { ti.empty(); ti.appendChild(og); ti.addClass("has-organ"); }
		b.createDiv({ cls: "mp-dzh-tn", text: it.name });
		b.createDiv({ cls: "mp-dzh-tc", text: it.sub });
		const bar = b.createDiv("mp-dzh-tbar"); bar.createDiv().style.width = `${it.pct}%`;
		b.onclick = () => onPick(it.id);
		if (it.on) window.setTimeout(() => b.scrollIntoView({ inline: "center", block: "nearest" }), 0);
	}
}

// ------------------------------------------------------------------ pemutar langkah (ingat-ungkap)
export interface PStep { t: string; d?: string; warn?: string }
interface LS { runs: Record<string, { best: number; last: number; at: string; miss: number[] }> }
const ls = (hub: HubView) => store<LS>(hub, "learnRuns", () => ({ runs: {} }));
export const learnBest = (hub: HubView, key: string) => ls(hub).runs[key]?.best;

/**
 * Latihan langkah satu per satu: pengguna mencoba mengingat isi langkah, lalu membuka jawabannya dan menilai diri
 * ("Ingat" / "Lupa"). Di akhir: skor, langkah yang perlu diulang, dan opsi ulangi hanya langkah yang terlupa.
 */
export function stepPlayer(hub: HubView, el: HTMLElement, o: { key: string; title: string; steps: PStep[]; color?: string; onFinish?: (pct: number) => void }) {
	const st = ls(hub);
	const wrap = el.createDiv("mp-sp");
	if (o.color) wrap.style.setProperty("--c", o.color);
	let order = o.steps.map((_, i) => i);
	let i = 0, shown = false;
	const res: Record<number, boolean> = {};
	const draw = () => {
		wrap.empty();
		if (i >= order.length) return summary();
		const ix = order[i]; const s = o.steps[ix];
		const head = wrap.createDiv("mp-sp-head");
		head.createSpan({ cls: "mp-sp-k", text: `Langkah ${ix + 1} dari ${o.steps.length}` });
		head.createSpan({ cls: "mp-sp-k", text: `${i + 1}/${order.length}` });
		const bar = wrap.createDiv("mp-sp-bar"); bar.createDiv().style.width = `${(i / order.length) * 100}%`;
		const card = wrap.createDiv("mp-sp-card" + (shown ? " is-shown" : ""));
		const recallTitle = !s.d; // tanpa rincian → tebak langkahnya; dengan rincian → ingat cara & yang dinilai
		if (i > 0 && recallTitle && !shown) card.createDiv({ cls: "mp-sp-prev", text: `Sebelumnya: ${o.steps[order[i - 1]].t}` });
		card.createDiv({ cls: "mp-sp-t", text: recallTitle && !shown ? "Apa langkah berikutnya?" : s.t });
		if (!shown) card.createDiv({ cls: "mp-sp-think", text: recallTitle ? "Sebutkan langkahnya, lalu buka jawaban." : "Bagaimana caranya & apa yang dinilai/diperhatikan? Ucapkan dulu, lalu buka jawaban." });
		if (shown) {
			if (s.d) card.createDiv({ cls: "mp-sp-d", text: s.d });
			if (s.warn) card.createDiv({ cls: "mp-sp-warn", text: `⚠️ ${s.warn}` });
		}
		const act = wrap.createDiv("mp-sp-act");
		if (!shown) {
			const b = act.createEl("button", { cls: "mp-sp-btn is-main", text: "Buka jawaban" }); b.onclick = () => { shown = true; draw(); };
		} else {
			const no = act.createEl("button", { cls: "mp-sp-btn is-bad", text: "✗ Lupa/salah" });
			const ok = act.createEl("button", { cls: "mp-sp-btn is-good", text: "✓ Ingat" });
			no.onclick = () => { res[ix] = false; i++; shown = false; draw(); };
			ok.onclick = () => { res[ix] = true; i++; shown = false; draw(); };
		}
		if (i > 0) { const bk = act.createEl("button", { cls: "mp-sp-btn is-ghost", text: "← Kembali" }); bk.onclick = () => { i--; shown = false; draw(); }; act.prepend(bk); }
	};
	const summary = () => {
		const tot = o.steps.length;
		const okN = o.steps.filter((_, k) => res[k]).length;
		const pct = Math.round((okN / tot) * 100);
		const miss = o.steps.map((_, k) => k).filter((k) => res[k] === false);
		const prev = st.runs[o.key];
		st.runs[o.key] = { best: Math.max(prev?.best ?? 0, pct), last: pct, at: new Date().toISOString().slice(0, 10), miss };
		save(hub);
		o.onFinish?.(pct);
		const card = wrap.createDiv("mp-sp-sum is-" + (pct >= 85 ? "good" : pct >= 60 ? "mid" : "bad"));
		card.createDiv({ cls: "mp-sp-score", text: `${pct}%` });
		card.createDiv({ cls: "mp-sp-st", text: pct >= 85 ? "Sangat baik — siap OSCE" : pct >= 60 ? "Cukup — ulangi langkah yang terlupa" : "Perlu latihan lagi" });
		card.createDiv({ cls: "mp-small mp-muted", text: `${okN} dari ${tot} langkah diingat${prev ? ` · terbaik ${Math.max(prev.best, pct)}%` : ""}` });
		if (miss.length) {
			const ul = wrap.createDiv("mp-sp-miss"); ul.createDiv({ cls: "mp-strong", text: "Langkah yang perlu diulang:" });
			const l = ul.createEl("ol"); for (const k of miss) { const li = l.createEl("li", { text: o.steps[k].t }); li.value = k + 1; }
		}
		const act = wrap.createDiv("mp-sp-act");
		if (miss.length) { const b = act.createEl("button", { cls: "mp-sp-btn is-main", text: `Ulangi ${miss.length} yang terlupa` }); b.onclick = () => { order = miss; i = 0; shown = false; for (const k of miss) delete res[k]; draw(); }; }
		const r = act.createEl("button", { cls: "mp-sp-btn is-ghost", text: "↺ Mulai dari awal" }); r.onclick = () => { order = o.steps.map((_, k) => k); i = 0; shown = false; for (const k in res) delete res[k]; draw(); };
		const sh = act.createEl("button", { cls: "mp-sp-btn is-ghost", text: "🔀 Urutan acak" }); sh.onclick = () => { order = o.steps.map((_, k) => k).sort(() => Math.random() - 0.5); i = 0; shown = false; for (const k in res) delete res[k]; draw(); };
	};
	const intro = () => {
		wrap.empty();
		const prev = st.runs[o.key];
		const c = wrap.createDiv("mp-sp-intro");
		c.createDiv({ cls: "mp-sp-it", text: `🧠 Latihan ingat-ungkap: ${o.title}` });
		c.createDiv({ cls: "mp-small mp-muted", text: `${o.steps.length} langkah. Setiap kartu: coba ingat isi langkah dulu, buka jawaban, lalu nilai diri sendiri dengan jujur. Cara ini (active recall) jauh lebih melekat daripada membaca ulang.` });
		if (prev) c.createDiv({ cls: "mp-sp-last", text: `Terakhir ${prev.at}: ${prev.last}% · terbaik ${prev.best}%${prev.miss.length ? ` · ${prev.miss.length} langkah perlu diulang` : ""}` });
		const act = c.createDiv("mp-sp-act");
		const b = act.createEl("button", { cls: "mp-sp-btn is-main", text: "Mulai latihan" }); b.onclick = () => draw();
		if (prev?.miss.length) { const m = act.createEl("button", { cls: "mp-sp-btn is-ghost", text: `Ulangi ${prev.miss.length} yang terlupa` }); m.onclick = () => { order = prev.miss.filter((k) => k < o.steps.length); if (!order.length) order = o.steps.map((_, k) => k); draw(); }; }
	};
	intro();
	return wrap;
}
