/**
 * MedPro 3.9 — Bagian beranda baru: denyut klinik hari ini (IGD, antrean poli, pasien CPPT, kontrol, timer kritis),
 * chip "terakhir dibuka", dan peluncur ruang kerja (7 grup besar dengan sub-grup yang bisa dibuka di tempat).
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { PAGES } from "./hub-view";
import { SPACES } from "./nav-spaces";
import { isHidden } from "./nav-profile";
import { cppt } from "./med-cppt";
import { isoDay } from "./kit";
import { setHubTab } from "./tab-hub";

let OPEN = "";
interface V { unit: string; status: string; t: number; dispo?: unknown; tri?: number; timers?: { done?: number; start: number; min: number }[] }

export function clinicPulse(hub: HubView, el: HTMLElement) {
	const m = hub.plugin.data.med as Record<string, any> | undefined;
	const vs: V[] = m?.x?.klinik?.visits ?? [];
	const igd = vs.filter((v) => v.unit === "igd" && !v.dispo);
	const crit = igd.filter((v) => (v.tri ?? 5) <= 2).length;
	const late = igd.reduce((n, v) => n + (v.timers ?? []).filter((t) => !t.done && t.start + t.min * 6e4 < Date.now()).length, 0);
	const wait = vs.filter((v) => v.unit === "poli" && v.status === "tunggu" && Date.now() - v.t < 86400000).length;
	const doneP = vs.filter((v) => v.unit === "poli" && v.status === "selesai" && isoDay(new Date(v.t)) === isoDay()).length;
	const c = cppt(hub);
	const act = c.patients.filter((p) => !p.done).length;
	const today = isoDay();
	const ctrl = c.patients.filter((p) => !p.done && p.ctrl && p.ctrl <= today && p.ctrl >= isoDay(new Date(Date.now() - 30 * 86400000))).length;
	const tasks = hub.plugin.openTasks?.() ?? 0;
	const w = el.createDiv("mp-pulse");
	const hd = w.createDiv("mp-pulse-h");
	hd.createSpan({ cls: "mp-pulse-dot" });
	hd.createSpan({ cls: "mp-pulse-t", text: "Status klinik hari ini" });
	hd.createSpan({ cls: "mp-pulse-time", text: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) });
	const g = w.createDiv("mp-pulse-g");
	const card = (e: string, v: number, l: string, sub: string, c2: string, go: () => void, alert = false) => {
		const b = g.createEl("button", { cls: "mp-pulse-c" + (alert ? " is-alert" : "") + (v ? "" : " is-zero") });
		b.style.setProperty("--c", c2);
		b.createSpan({ cls: "mp-pulse-e", text: e });
		b.createSpan({ cls: "mp-pulse-v", text: String(v) });
		b.createSpan({ cls: "mp-pulse-l", text: l });
		b.createSpan({ cls: "mp-pulse-s", text: sub });
		b.onclick = go;
	};
	card("🚨", igd.length, "Pasien IGD", crit ? `${crit} prioritas T1–T2` : "papan IGD", "#dc2626", () => { setHubTab(hub, "igd", "papan"); hub.navigate("migd"); }, crit > 0);
	card("⏰", late, "Timer terlambat", late ? "segera cek" : "semua tepat waktu", "#f97316", () => { setHubTab(hub, "igd", "timer"); hub.navigate("migd"); }, late > 0);
	card("🎫", wait, "Antrean poli", `${doneP} selesai hari ini`, "#16a34a", () => { setHubTab(hub, "poli", "antrean"); hub.navigate("mpoli"); });
	card("📅", ctrl, "Jadwal kontrol", "hari ini & terlambat", "#0ea5e9", () => { setHubTab(hub, "poli", "kontrol"); hub.navigate("mpoli"); });
	card("📋", act, "Pasien CPPT", "aktif dirawat/dipantau", "#7c3aed", () => hub.navigate("medcppt"));
	card("✅", tasks, "Tugas jaga", "belum selesai", "#0d9488", () => { setHubTab(hub, "rawat", "tugas"); hub.navigate("medcppt"); });
}

export function recentChips(hub: HubView, el: HTMLElement) {
	const r = (hub.navData.recentPages as Page[]).filter((p) => PAGES[p] && p !== "med").slice(0, 8);
	if (!r.length) return;
	const w = el.createDiv("mp-recent");
	w.createSpan({ cls: "mp-recent-l", text: "🕘 Terakhir:" });
	for (const pg of r) {
		const mt = PAGES[pg]!;
		const b = w.createEl("button", { cls: "mp-recent-c" });
		b.style.setProperty("--c", mt.color);
		setIcon(b.createSpan("mp-recent-ic"), mt.icon);
		b.createSpan({ text: mt.label });
		b.onclick = () => hub.navigate(pg);
	}
}

export function spaceLauncher(hub: HubView, el: HTMLElement) {
	const h = el.createDiv("mp-h2-sech");
	h.createEl("h3", { text: "🧭 Ruang kerja" });
	h.createSpan({ cls: "mp-small mp-muted", text: "Semua fitur dalam 7 ruang · ketuk untuk membuka" });
	const grid = el.createDiv("mp-space-grid");
	const panel = el.createDiv("mp-space-panel");
	const show = (id: string) => {
		OPEN = OPEN === id ? "" : id;
		grid.querySelectorAll<HTMLElement>(".mp-space-card").forEach((x) => x.toggleClass("is-on", x.dataset.id === OPEN));
		panel.empty(); panel.toggleClass("is-open", !!OPEN);
		const sp = SPACES.find((x) => x.id === OPEN); if (!sp) return;
		panel.style.setProperty("--c", sp.c);
		const ph = panel.createDiv("mp-space-ph");
		ph.createSpan({ cls: "mp-space-ph-e", text: sp.e });
		const t = ph.createDiv(); t.createDiv({ cls: "mp-space-ph-t", text: sp.t }); t.createDiv({ cls: "mp-small mp-muted", text: sp.d });
		const x = ph.createEl("button", { cls: "mp-space-x", attr: { "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = () => show(sp.id);
		const cols = panel.createDiv("mp-space-subs");
		for (const [e, st, ps0] of sp.subs) {
			const ps = ps0.filter((p) => PAGES[p] && !isHidden(hub, p)); if (!ps.length) continue;
			const sb = cols.createDiv("mp-space-sub");
			sb.createDiv({ cls: "mp-space-sub-h", text: `${e} ${st}` });
			for (const pg of ps) {
				const mt = PAGES[pg]!;
				const b = sb.createEl("button", { cls: "mp-space-it" });
				b.style.setProperty("--ic", mt.color);
				setIcon(b.createSpan("mp-space-it-ic"), mt.icon);
				const tx = b.createDiv("mp-space-it-t");
				tx.createDiv({ cls: "mp-space-it-n", text: mt.label });
				tx.createDiv({ cls: "mp-space-it-d", text: mt.desc });
				const fav = hub.isFav(pg);
				const s = b.createSpan({ cls: "mp-space-it-star" + (fav ? " is-on" : ""), text: fav ? "★" : "☆", attr: { role: "button", "aria-label": "Favorit" } });
				s.onclick = (ev) => { ev.stopPropagation(); hub.toggleFav(pg); const on = hub.isFav(pg); s.setText(on ? "★" : "☆"); s.toggleClass("is-on", on); };
				b.onclick = () => hub.navigate(pg);
			}
		}
		window.requestAnimationFrame(() => panel.scrollIntoView({ behavior: "smooth", block: "nearest" }));
	};
	for (const sp of SPACES) {
		const n = sp.subs.reduce((a, [, , ps]) => a + ps.filter((p) => PAGES[p] && !isHidden(hub, p)).length, 0);
		const c = grid.createEl("button", { cls: "mp-space-card" + (OPEN === sp.id ? " is-on" : ""), attr: { "data-id": sp.id } });
		c.style.setProperty("--c", sp.c);
		const top = c.createDiv("mp-space-top");
		top.createSpan({ cls: "mp-space-e", text: sp.e });
		top.createSpan({ cls: "mp-space-n", text: `${n} fitur` });
		c.createDiv({ cls: "mp-space-t", text: sp.t });
		c.createDiv({ cls: "mp-space-d", text: sp.d });
		const chips = c.createDiv("mp-space-chips");
		for (const [e, st] of sp.subs.slice(0, 4)) chips.createSpan({ cls: "mp-space-chip", text: `${e} ${st}` });
		c.onclick = () => show(sp.id);
	}
	if (OPEN) { const id = OPEN; OPEN = ""; show(id); }
}
