/**
 * MedPro 8 — bilah atas ringkas: sidebar, kembali/maju, remah roti, pencarian, pasien aktif, fokus mini,
 * aksi cepat, notifikasi, profil. Berada di luar wadah gulir sehingga tidak dibuat ulang saat isi halaman berubah.
 */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { mmss, onPomo, pomo, remaining } from "../pomo";
import { ctxChip } from "../smart";
import { medIcon } from "../ui/icons";
import { dsMenuItem, dsPopover } from "../ui/ds";
import { avatarButton, bellButton } from "../ui/shell";
import { openPusat } from "../pusat";
import { actsFor, togglePomo, type Act } from "./actions";
import { catOfPage, modColor, modIcon, modName } from "./modul";
import { keyOf, keyText } from "./prefs";
import { readState, titleOf } from "./state";

const ib = (host: HTMLElement, icon: string, label: string, on: (e: MouseEvent) => void, cls = "") => { const b = host.createEl("button", { cls: ("mpu-ib " + cls).trim(), attr: { type: "button", "aria-label": label, title: label } }); setIcon(b, icon); b.onclick = on; return b; };

export function drawTopbar(hub: HubView, el: HTMLElement) {
	el.empty(); const narrow = hub.contentEl.hasClass("mp-narrow"), pg = hub.page, t = hub.tabs.cur;
	el.style.setProperty("--mp-mod", modColor(pg));
	const L = el.createDiv("mpu-top-l"), R = el.createDiv("mpu-top-r");
	const kb = (id: "kembali" | "maju") => keyText(keyOf(hub.plugin, id)).join(" ");
	if (!narrow && hub.sideOff) ib(L, "panel-left-open", "Tampilkan sidebar", () => hub.setSideOff(false), "mpu-top-side");
	if (narrow) {
		if (pg !== "med" && t.back.length) ib(L, "arrow-left", "Kembali", () => hub.back());
	} else {
		const b = ib(L, "arrow-left", `Kembali (${kb("kembali")})`, () => hub.back()); b.disabled = !t.back.length;
		const f = ib(L, "arrow-right", `Maju (${kb("maju")})`, () => hub.forward()); f.disabled = !t.fwd.length;
	}
	// remah roti: kategori › halaman › materi
	const nav = L.createEl("nav", { cls: "mpu-crumb", attr: { "aria-label": "Lokasi halaman" } });
	const cat = catOfPage(pg), sub = titleOf(hub, pg);
	if (!narrow && cat && pg !== "med") { const c = nav.createEl("button", { cls: "mpu-crumb-c", text: cat.t, attr: { type: "button", title: "Lihat semua alat di kategori ini" } }); c.onclick = () => openPusat(hub, cat.id); setIcon(nav.createSpan({ cls: "mpu-crumb-s", attr: { "aria-hidden": "true" } }), "chevron-right"); }
	const here = nav.createEl("button", { cls: "mpu-crumb-h" + (sub ? " has-sub" : ""), attr: { type: "button", "aria-current": "page" } }); medIcon(here, modIcon(pg), 17); here.createSpan({ text: narrow && sub ? sub : modName(pg) });
	here.onclick = () => { if (sub) hub.pageRoot(); else hub.mainEl.scrollTo({ top: 0, behavior: "smooth" }); };
	if (sub && !narrow) { setIcon(nav.createSpan({ cls: "mpu-crumb-s", attr: { "aria-hidden": "true" } }), "chevron-right"); nav.createSpan({ cls: "mpu-crumb-t", text: sub, attr: { title: sub } }); }
	if (!narrow && pg !== "med") { const on = hub.isFav(pg); const s = ib(L, "star", on ? "Hapus halaman dari favorit" : "Tambahkan halaman ke favorit", () => { hub.toggleFav(pg); hub.syncTop(); }, "mpu-top-star" + (on ? " is-on" : "")); s.setAttr("aria-pressed", String(on)); }
	// kanan
	if (!narrow) {
		const s = R.createEl("button", { cls: "mpu-top-q", attr: { type: "button", "aria-label": "Cari atau ketik perintah" } }); setIcon(s.createSpan(), "search"); s.createSpan({ cls: "mpu-top-qt", text: "Cari atau ketik perintah" });
		const k = s.createSpan("mpu-top-qk"); for (const x of keyText(keyOf(hub.plugin, "palet"))) k.createEl("kbd", { text: x }); s.onclick = () => hub.palette();
	} else if (!hub.bottomHas("@cari")) ib(R, "search", "Cari", () => hub.palette());
	ctxChip(hub, R, narrow);
	pomoMini(hub, R, narrow);
	if (!narrow) ib(R, "panel-right", `Panel cepat (${keyText(keyOf(hub.plugin, "panel")).join(" ")})`, () => hub.panel(), "mpu-top-panel");
	if (!narrow) { const q = ib(R, "plus", "Aksi cepat", () => quickMenu(hub, q), "mpu-top-add"); q.setAttr("aria-haspopup", "dialog"); }
	bellButton(hub, R); avatarButton(hub, R, narrow);
	
}
/** Timer fokus mini: tampil selama sesi berjalan; ketuk = jeda/lanjut, tahan/klik kanan = buka halaman Fokus. */
function pomoMini(hub: HubView, host: HTMLElement, narrow: boolean) {
	const b = host.createEl("button", { cls: "mpu-top-pm", attr: { type: "button" } });
	const draw = () => {
		const r = pomo(hub.plugin).run; b.toggleClass("is-off", !r); if (!r) { b.empty(); if (!narrow) { setIcon(b.createSpan(), "timer"); b.setAttr("aria-label", "Mulai sesi fokus"); b.title = "Mulai sesi fokus"; } return; }
		const paused = r.left !== undefined || !!r.waiting, left = r.waiting ? r.total : remaining(r); b.toggleClass("is-pause", paused); b.toggleClass("is-rest", r.phase !== "focus"); b.style.setProperty("--p", String(Math.max(0, Math.min(1, 1 - left / r.total))));
		const tx = b.querySelector(".mpu-top-pmt"); if (tx) { tx.textContent = r.waiting ? "Siap" : mmss(left); return; }
		b.empty(); b.createSpan("mpu-top-pmr"); b.createSpan({ cls: "mpu-top-pmt", text: r.waiting ? "Siap" : mmss(left) }); b.setAttr("aria-label", "Timer fokus — ketuk untuk jeda atau lanjut"); b.title = "Ketuk: jeda/lanjut · klik kanan: buka halaman Fokus";
	};
	draw(); const off = onPomo(() => { if (!b.isConnected) { off(); return; } draw(); });
	b.onclick = () => togglePomo(hub); b.oncontextmenu = (e) => { e.preventDefault(); hub.navigate("mpomodoro"); };
	if (narrow && !pomo(hub.plugin).run) b.addClass("is-hide");
}
export function quickMenu(hub: HubView, anchor: HTMLElement) {
	dsPopover(hub.contentEl, anchor, (pop, close) => {
		pop.createDiv({ cls: "mp-ds-pop-lab", text: "Aksi cepat" });
		const L: Act[] = actsFor(hub, 9);
		for (const a of L) { const it = dsMenuItem(pop, { label: a.t, sub: a.s, on: () => { close(); a.go(); } }); if (a.c) it.style.setProperty("--mp-mod", a.c); const ic = createSpan({ cls: "mp-ds-mi-ic" }); it.prepend(ic); medIcon(ic, a.ic, 18); }
	}, "mpu-quick");
}
