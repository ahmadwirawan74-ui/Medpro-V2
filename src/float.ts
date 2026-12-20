/**
 * MedPro 3.1 — Lapisan melayang di setiap tab MedPro:
 * - Mini-timer Pomodoro (pojok kanan bawah, bisa diciutkan; tidak menutupi konten penting).
 * - Bilah simpan: muncul saat ada isian yang diubah — tombol "Simpan" + status "Tersimpan ✓" (Ctrl/Cmd+S juga bisa).
 */
import { Notice, setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { isRunning, mmss, onPomo, pause, PHASE, pomo, remaining, resume } from "./pomo";
import { pasangPil } from "./ct/timer";
import { play } from "./sound";

/** Halaman pencatatan (data tersimpan): bilah simpan tampil saat mengetik. */
const RECORD: Set<Page> = new Set(["medcppt", "medjaga", "mkop", "mposyandu", "mkontak", "mlogbook", "mkronis", "mvisum", "mkematian", "mrme", "mjadwalwa", "mpuasa", "mlabtren", "mskp", "mkartu", "mkeluarga", "msurat", "mleaflet", "magenda", "mqr", "mtidur", "mmonitor", "mresep", "medresep", "mtriase", "mobs", "mped", "msekolah", "mkesling", "mmenuku"] as Page[]);
const isFormEl = (t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement => {
	if (!(t instanceof HTMLElement)) return false;
	if (!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return false;
	const i = t as HTMLInputElement;
	if (i.type === "search" || i.dataset.nosave || /search|mp-x3-sin|mp-nav-q|mp-mh-q/.test(i.className) || i.closest(".mp-nav, .mp-x3-search, .mp-md-search, .modal")) return false;
	return true;
};

export function mountFloat(view: HubView): () => void {
	const root = view.contentEl;
	const layer = root.createDiv("mp-float");
	const save = layer.createDiv("mp-savebar");
	const mini = layer.createDiv("mp-mini");
	const offPil = pasangPil(view, root);
	const p = view.plugin;

	// ---------------------------------------------------------------- mini-timer
	let collapsed = false;
	const drawMini = () => {
		const s = pomo(p); const r = s.run;
		const show = !!r && s.mini && view.page !== ("mpomodoro" as Page);
		mini.toggleClass("is-on", show || (!!s.pendingQuiz && s.mini && view.page !== ("mpomodoro" as Page)));
		if (!show && !s.pendingQuiz) { mini.empty(); return; }
		mini.empty(); mini.toggleClass("is-col", collapsed);
		if (!r) { const q = mini.createEl("button", { cls: "mp-mini-q", text: "🧠 Kuis kilat siap" }); q.onclick = () => view.navigate("mpomodoro" as Page); return; }
		mini.style.setProperty("--pc", PHASE[r.phase].color);
		const left = r.waiting ? r.total : remaining(r);
		const frac = Math.max(0, Math.min(1, 1 - left / r.total));
		const ring = mini.createEl("button", { cls: "mp-mini-ring", attr: { "aria-label": "Buka Pomodoro", title: "Buka halaman Pomodoro" } });
		ring.style.setProperty("--f", String(frac));
		ring.createSpan({ cls: "mp-mini-ic", text: PHASE[r.phase].icon });
		ring.onclick = () => view.navigate("mpomodoro" as Page);
		if (collapsed) { ring.oncontextmenu = (e) => { e.preventDefault(); collapsed = false; drawMini(); }; const ex = mini.createEl("button", { cls: "mp-mini-x", attr: { "aria-label": "Lebarkan" } }); setIcon(ex, "chevron-left"); ex.onclick = () => { collapsed = false; drawMini(); }; return; }
		const t = mini.createDiv("mp-mini-t");
		t.createDiv({ cls: "mp-mini-time", text: r.waiting ? "Siap" : mmss(left) });
		t.createDiv({ cls: "mp-mini-l", text: r.waiting ? `Mulai ${PHASE[r.phase].label.toLowerCase()}` : r.topic?.label ?? PHASE[r.phase].label });
		const pb = mini.createEl("button", { cls: "mp-mini-b", attr: { "aria-label": r.left !== undefined || r.waiting ? "Lanjut" : "Jeda" } });
		setIcon(pb, r.left !== undefined || r.waiting ? "play" : "pause");
		pb.onclick = () => { if (r.left !== undefined || r.waiting) resume(p); else pause(p); };
		if (s.pendingQuiz) { const q = mini.createEl("button", { cls: "mp-mini-b is-q", attr: { "aria-label": "Kuis kilat", title: "Kuis kilat siap" } }); q.setText("🧠"); q.onclick = () => view.navigate("mpomodoro" as Page); }
		const c = mini.createEl("button", { cls: "mp-mini-x", attr: { "aria-label": "Ciutkan" } }); setIcon(c, "chevron-right"); c.onclick = () => { collapsed = true; drawMini(); };
	};
	let sig = "";
	const off = onPomo(() => {
		const s = pomo(p); const r = s.run;
		const g = `${!!r}|${r?.phase}|${r?.left === undefined}|${r?.waiting}|${!!s.pendingQuiz}|${s.mini}|${collapsed}|${view.page}`;
		if (g !== sig) { sig = g; drawMini(); return; }
		if (!r || r.waiting) return;
		const left = remaining(r);
		const tm = mini.querySelector(".mp-mini-time"); if (tm) tm.textContent = mmss(left);
		const ring = mini.querySelector<HTMLElement>(".mp-mini-ring"); ring?.style.setProperty("--f", String(Math.max(0, Math.min(1, 1 - left / r.total))));
		void isRunning;
	});
	drawMini();

	// ---------------------------------------------------------------- bilah simpan
	let state: "idle" | "edit" | "saving" | "saved" = "idle"; let hideT = 0; let lastInput = 0; let pend = 0;
	const drawSave = () => {
		save.empty(); save.className = "mp-savebar is-" + state;
		if (state === "idle") return;
		const ic = save.createSpan("mp-savebar-ic"); setIcon(ic, state === "saved" ? "check-circle-2" : state === "saving" ? "loader" : "pencil");
		save.createSpan({ cls: "mp-savebar-t", text: state === "saved" ? `Tersimpan ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : state === "saving" ? "Menyimpan…" : "Ada perubahan" });
		if (state === "edit") { const b = save.createEl("button", { cls: "mp-savebar-b", text: "Simpan" }); b.onmousedown = (e) => e.preventDefault(); b.onclick = () => void doSave(); }
	};
	const doSave = async () => {
		if (view.pageSave) { const f = view.pageSave; state = "idle"; drawSave(); f(); return; }
		const a = root.ownerDocument.activeElement as HTMLElement | null;
		if (a && root.contains(a) && isFormEl(a)) { a.dispatchEvent(new Event("change", { bubbles: true })); a.blur(); }
		state = "saving"; drawSave();
		await p.saveNow();
		state = "saved"; drawSave(); play("click");
		window.clearTimeout(hideT); hideT = window.setTimeout(() => { state = "idle"; drawSave(); }, 2600);
	};
	const onEdit = (e: Event) => {
		if (!isFormEl(e.target)) return;
		if ((e.target as HTMLElement).closest?.("[data-no-save]")) return; // 4.6: isian bantu (tambah cepat, cari) bukan data yang perlu disimpan
		lastInput = Date.now();
		if (RECORD.has(view.page)) { state = "edit"; window.clearTimeout(hideT); drawSave(); return; }
		// halaman lain: tampil hanya bila isian benar-benar disimpan
		pend = Date.now();
	};
	root.addEventListener("input", onEdit, true);
	root.addEventListener("change", onEdit, true);
	const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && root.contains(root.ownerDocument.activeElement)) { e.preventDefault(); e.stopPropagation(); void doSave().then(() => new Notice("💾 Tersimpan")); } };
	root.addEventListener("keydown", onKey, true);
	let pending = false;
	const showSaved = () => { state = "saved"; drawSave(); window.clearTimeout(hideT); hideT = window.setTimeout(() => { state = "idle"; drawSave(); }, 2200); };
	const offSave = p.onSaveRequest(() => { if (Date.now() - lastInput < 4000 || Date.now() - pend < 4000 || state === "edit") pending = true; });
	const offSaved = p.onSaved(() => { if (!pending) return; pending = false; if (state === "edit" && Date.now() - lastInput < 1200) { const chk = () => { if (state !== "edit") return; if (Date.now() - lastInput >= 1200) showSaved(); else window.setTimeout(chk, 600); }; window.setTimeout(chk, 1300); return; } showSaved(); });
	/** Halaman digambar ulang (mis. setelah tombol Simpan di form): hapus status "Ada perubahan" yang basi. */
	const offRender = view.onRender(() => { const a = root.ownerDocument.activeElement; if (state === "edit" && !(a && root.contains(a) && isFormEl(a))) { state = pending ? "saving" : "idle"; drawSave(); } });
	/** Saat berganti halaman: sembunyikan bilah. */
	const offNav = view.onNav(() => { state = "idle"; drawSave(); sig = ""; drawMini(); });
	return () => { off(); offPil(); offSave(); offSaved(); offNav(); offRender(); root.removeEventListener("input", onEdit, true); root.removeEventListener("change", onEdit, true); root.removeEventListener("keydown", onKey, true); layer.remove(); };
}
