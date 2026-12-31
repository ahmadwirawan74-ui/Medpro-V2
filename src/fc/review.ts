/**
 * MedPro 5.13 — layar ulang kartu Studio Flashcard (semua sumber, satu antrean FSRS):
 * kartu membalik 3D, 4 tombol FSRS (Lagi · Sulit · Bisa · Mudah) dengan selang berikutnya, geser kiri/kanan di HP,
 * ketik jawaban, bacakan kartu, bintang, tangguhkan, urungkan, ringkasan sesi + XP.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { arenaAddXp } from "../arena";
import { speakable } from "../f-tts";
import { play } from "../sound";
import { confetti } from "../util";
import { fold } from "../rn/match";
import { ivlLabel, newCard, preview, schedule, type FsCard, type Rating } from "./fsrs";
import { buildQueue, countOf, LEARN_AHEAD, stateOf } from "./queue";
import { cardOrNew, fcFlush, fcInit, fcSet, getCard, isStar, putCard, resetCards, restoreCard, setFlag, streak, todayCounts } from "./store";
import type { FcItem, QOpt } from "./types";
import { tanya } from "../ui/ds";

export interface ReviewOpt {
	title: string; sub?: string; color?: string; icon?: string;
	items: FcItem[]; q: QOpt;
	/** antrean siap pakai (mis. sesi 1 penyakit) */
	queue?: FcItem[];
	onDone?: (r: SessionResult) => void;
	/** label tombol kembali di layar akhir */
	backLabel?: string;
}
export interface SessionResult { n: number; g: [number, number, number, number]; secs: number; fresh: number; againIds: string[]; ids: string[] }
const SRC_IC: Record<FcItem["src"], [string, string]> = { rn: ["📒", "RemNote"], dz: ["🩺", "Penyakit"], obat: ["💊", "Obat"], pf: ["🩻", "Pemfis"], md: ["📝", "Obsidian"], io: ["🖼️", "Image occlusion"], ist: ["🏛️", "Istana memori"], rl: ["🩻", "Kartu visual"] };
const G_L: Record<Rating, [string, string]> = { 1: ["Lagi", "↺"], 2: ["Sulit", "😬"], 3: ["Bisa", "✓"], 4: ["Mudah", "⚡"] };
const SESSION_COINS = { n: 0 };
/** Koin Pixel Clinic dari ulangan kartu (diambil game saat dibuka). */
export const takeStudyCoins = () => { const n = SESSION_COINS.n; SESSION_COINS.n = 0; return n; };

let voice: SpeechSynthesisVoice | null | undefined;
function say(t: string) {
	try {
		if (!("speechSynthesis" in window) || !t.trim()) return;
		window.speechSynthesis.cancel();
		if (voice === undefined) { const vs = window.speechSynthesis.getVoices(); voice = vs.find((v) => /^id(-|_|$)/i.test(v.lang)) ?? vs.find((v) => /indonesia/i.test(v.name)) ?? null; }
		const u = new SpeechSynthesisUtterance(speakable(t)); u.lang = voice?.lang ?? "id-ID"; if (voice) u.voice = voice; u.rate = 1; window.speechSynthesis.speak(u);
	} catch { /* tanpa suara */ }
}
const hush = () => { try { window.speechSynthesis?.cancel(); } catch { /* */ } };

export async function openReview(hub: HubView, o: ReviewOpt): Promise<void> {
	await fcInit(hub.plugin);
	const P = fcSet().p;
	const queue: FcItem[] = o.queue ? [...o.queue] : buildQueue(o.items, o.q);
	const total0 = queue.length;
	const root = (hub.mainEl?.closest(".mp") as HTMLElement | null) ?? hub.containerEl;
	root.querySelector(".mp-fc-ov")?.remove();
	const ov = root.createDiv("mp-fc-ov"); ov.style.setProperty("--c", o.color ?? "#7c3aed");
	ov.setAttr("role", "dialog"); ov.setAttr("aria-label", o.title);
	const shell = ov.createDiv("mp-fc-shell");
	// kepala
	const top = shell.createDiv("mp-fc-top");
	const xb = top.createEl("button", { cls: "mp-fc-x", attr: { type: "button", "aria-label": "Tutup" } }); setIcon(xb, "x");
	const tt = top.createDiv("mp-fc-tt"); tt.createDiv({ cls: "mp-fc-ttl", text: `${o.icon ?? "🗂️"} ${o.title}` }); const ttSub = tt.createDiv({ cls: "mp-fc-tts", text: o.sub ?? (o.q.practice ? "Mode latihan — jadwal tidak berubah" : "FSRS · jadwal ulang otomatis") });
	const cnt = top.createDiv("mp-fc-cnt");
	const cN = cnt.createSpan({ cls: "is-new", attr: { title: "Kartu baru" } }); const cL = cnt.createSpan({ cls: "is-learn", attr: { title: "Sedang dipelajari (menit/jam)" } }); const cR = cnt.createSpan({ cls: "is-rev", attr: { title: "Ulangan jatuh tempo" } });
	const mb = top.createEl("button", { cls: "mp-fc-x", attr: { type: "button", "aria-label": "Menu kartu" } }); setIcon(mb, "more-horizontal");
	const prog = shell.createDiv("mp-fc-prog"); const progI = prog.createDiv();
	const stage = shell.createDiv("mp-fc-stage");
	const act = shell.createDiv("mp-fc-act");
	const foot = shell.createDiv("mp-fc-foot");
	// keadaan sesi
	const pending: { it: FcItem; due: number }[] = [];
	const undo: { it: FcItem; prev: FsCard | undefined; g: Rating; wasNew: boolean; pend: number }[] = [];
	const res: SessionResult = { n: 0, g: [0, 0, 0, 0], secs: 0, fresh: 0, againIds: [], ids: [] };
	const seen = new Set<string>();
	let cur: FcItem | null = null; let revealed = false; let t0 = Date.now(); let typed = false; let busy = false;
	const opt = { tts: fcSet().tts, type: false };
	const done = () => res.n;
	const close = () => { document.removeEventListener("keydown", kd, true); hush(); ov.addClass("is-out"); window.setTimeout(() => ov.remove(), 200); void fcFlush(); if (res.n) o.onDone?.(res); };
	xb.onclick = close;

	const counts = () => {
		const now = Date.now(); let n = 0, l = pending.length, r = 0;
		for (const it of queue) { const s = stateOf(getCard(it.id), now); if (s === "new") n++; else if (s === "learn") l++; else r++; }
		cN.setText(String(n)); cL.setText(String(l)); cR.setText(String(r));
		const left = queue.length + pending.length + (cur && !revealed ? 1 : 0);
		progI.style.width = `${Math.min(100, (done() / Math.max(1, done() + left)) * 100)}%`;
	};
	const nextItem = (): FcItem | null => {
		const now = Date.now(); pending.sort((a, b) => a.due - b.due);
		if (pending.length && pending[0].due <= now) return pending.shift()!.it;
		if (queue.length) return queue.shift()!;
		if (pending.length) return pending.shift()!.it;
		return null;
	};
	// ------------------------------------------------------------ menu
	mb.onclick = (e) => {
		e.stopPropagation(); shell.querySelector(".mp-fc-menu")?.remove();
		const m = shell.createDiv("mp-fc-menu");
		const item = (ic: string, t: string, f: () => void, on?: boolean) => { const b = m.createEl("button", { cls: "mp-fc-mi" + (on ? " is-on" : ""), attr: { type: "button" } }); b.createSpan({ text: ic }); b.createSpan({ text: t }); if (on !== undefined) b.createSpan({ cls: "mp-fc-mi-t", text: on ? "aktif" : "" }); b.onclick = () => { m.remove(); f(); }; };
		item("🔊", "Bacakan kartu otomatis", () => { opt.tts = !opt.tts; if (opt.tts && cur) say(cur.say?.()[revealed ? 1 : 0] ?? ""); else hush(); }, opt.tts);
		item("⌨️", "Ketik jawaban (bila tersedia)", () => { opt.type = !opt.type; if (cur && !revealed) show(cur); }, opt.type);
		if (cur) {
			item(isStar(cur.id) ? "⭐" : "☆", isStar(cur.id) ? "Hapus bintang" : "Bintangi kartu ini", () => { setFlag(cur!.id, !isStar(cur!.id)); drawMeta(); });
			if (cur.open) item("📖", "Buka materi sumber", () => { const f = cur!.open!; close(); f(); });
			item("⏸️", "Tangguhkan kartu ini", () => { setFlag(cur!.id, undefined, true); new Notice("Kartu ditangguhkan — aktifkan lagi di Studio Flashcard › Pengaturan."); advance(); });
			item("🔁", "Atur ulang jadwal kartu ini", async () => { if (!await tanya("Mulai ulang jadwal kartu ini dari nol?")) return; resetCards([cur!.id]); show(cur!); });
		}
		item("↶", "Urungkan nilai terakhir", () => doUndo());
		const off = (ev: PointerEvent) => { if (!m.contains(ev.target as Node)) { m.remove(); document.removeEventListener("pointerdown", off, true); } };
		window.setTimeout(() => document.addEventListener("pointerdown", off, true), 0);
	};
	// ------------------------------------------------------------ kartu
	let cardEl: HTMLElement | null = null; let flip: HTMLElement | null = null; let back: HTMLElement | null = null; let metaEl: HTMLElement | null = null; let stamp: HTMLElement | null = null;
	const drawMeta = () => {
		if (!metaEl || !cur) return; metaEl.empty();
		const [ic, nm] = SRC_IC[cur.src];
		metaEl.createSpan({ cls: `mp-fc-src is-${cur.src}`, text: `${ic} ${nm}` });
		metaEl.createSpan({ cls: "mp-fc-grp", text: cur.ctx ?? cur.grp });
		const c = getCard(cur.id); const s = stateOf(c);
		const late = c && c.st === 2 ? Math.floor((Date.now() - c.due) / 864e5) : 0;
		metaEl.createSpan({ cls: `mp-fc-st is-${s}`, text: s === "new" ? "Baru" : s === "learn" ? "Belajar" : c && c.st === 3 ? "Ulang lagi" : late > 0 ? `Terlambat ${late} hr` : s === "later" ? "Lebih awal" : "Ulangan" });
		if ((c?.lapses ?? 0) >= (fcSet().leech || 4)) metaEl.createSpan({ cls: "mp-fc-st is-leech", text: "🩹 sering lupa" });
		const sb = metaEl.createEl("button", { cls: "mp-fc-star" + (isStar(cur.id) ? " is-on" : ""), text: isStar(cur.id) ? "★" : "☆", attr: { type: "button", "aria-label": "Bintang" } });
		sb.onclick = (e) => { e.stopPropagation(); setFlag(cur!.id, !isStar(cur!.id)); drawMeta(); };
	};
	const show = (it: FcItem) => {
		cur = it; revealed = false; typed = false; t0 = Date.now(); busy = false;
		stage.empty(); act.empty(); foot.empty();
		cardEl = stage.createDiv("mp-fc-card is-in" + (it.img ? " is-img" : ""));
		metaEl = cardEl.createDiv("mp-fc-meta"); drawMeta();
		flip = cardEl.createDiv("mp-fc-flip");
		const front = flip.createDiv("mp-fc-face is-front"); it.face(front, false);
		back = flip.createDiv("mp-fc-face is-back");
		stamp = cardEl.createDiv("mp-fc-stamp");
		cardEl.onclick = (e) => { if ((e.target as HTMLElement).closest("button, a, input, .mp-rn-mask, .mp-rn-term, .mp-rn-ref, .mp-rn-cz")) return; if (!revealed) reveal(); };
		swipe(cardEl);
		// tindakan
		if (opt.type && it.ans) {
			const box = act.createDiv("mp-fc-typew");
			const inp = box.createEl("input", { cls: "mp-fc-type", attr: { type: "text", placeholder: "Ketik jawabanmu lalu Enter…", "aria-label": "Ketik jawaban", autocomplete: "off", autocapitalize: "off", spellcheck: "false" } });
			inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); typed = true; reveal(inp.value); } };
			window.setTimeout(() => inp.focus(), 60);
		}
		const sb = act.createEl("button", { cls: "mp-fc-show", attr: { type: "button" } }); sb.createSpan({ text: "Tampilkan jawaban" }); sb.createSpan({ cls: "mp-fc-kbd", text: "Spasi" });
		sb.onclick = () => reveal();
		foot.createSpan({ text: window.matchMedia?.("(pointer: coarse)").matches ? (fcSet().swipe ? "Ketuk kartu untuk membalik · setelah itu geser ← Lagi / Bisa →" : "Ketuk kartu untuk membalik") : "Spasi = balik · 1–4 = nilai · U = urungkan · S = bintang · Esc = keluar" });
		const ub = foot.createEl("button", { cls: "mp-fc-undo", text: "↶ Urungkan", attr: { type: "button" } }); ub.disabled = !undo.length; ub.onclick = () => doUndo();
		counts();
		if (opt.tts) say(it.say?.()[0] ?? "");
	};
	const reveal = (answer?: string) => {
		if (!cur || revealed || !flip || !back) return;
		revealed = true;
		cur.face(back, true);
		if (answer !== undefined && cur.ans) {
			const ok = fold(answer) && (fold(answer) === fold(cur.ans) || fold(cur.ans).split(" ").filter((w) => w.length > 2).every((w) => fold(answer).includes(w)));
			const r = back.createDiv("mp-fc-typed " + (ok ? "is-ok" : "is-bad"));
			r.createSpan({ text: ok ? "✓ Jawabanmu benar" : `✗ Jawabanmu: ${answer || "(kosong)"}` });
			if (!ok) r.createSpan({ cls: "mp-fc-typed-a", text: `Benar: ${cur.ans}` });
			play(ok ? "correct" : "wrong");
		} else play("flip");
		cardEl?.addClass("is-rev"); flip.addClass("is-flipped");
		act.empty();
		const c = cardOrNew(cur.id); const now = Date.now();
		const pv = o.q.practice ? null : preview(P, c, now, cur.id);
		const row = act.createDiv("mp-fc-grades");
		([1, 2, 3, 4] as Rating[]).forEach((g) => {
			const b = row.createEl("button", { cls: `mp-fc-g is-${g}`, attr: { type: "button", "aria-label": `${G_L[g][0]} (${g})` } });
			b.createSpan({ cls: "mp-fc-gl", text: G_L[g][0] });
			b.createSpan({ cls: "mp-fc-gi", text: pv ? ivlLabel(pv[g].ivl) : g === 1 ? "ulang" : "lanjut" });
			b.createSpan({ cls: "mp-fc-kbd", text: String(g) });
			b.onclick = () => grade(g);
		});
		if (typed && answer !== undefined) { const ok = back.querySelector(".mp-fc-typed.is-ok"); (row.children[ok ? 2 : 0] as HTMLElement).addClass("is-sug"); }
		if (opt.tts) say(cur.say?.()[1] ?? "");
		counts();
	};
	const grade = (g: Rating) => {
		if (!cur || !revealed || busy) return; busy = true;
		const it = cur; const now = Date.now(); const secs = Math.min(90, (now - t0) / 1000);
		const prev = getCard(it.id); const wasNew = !prev || prev.st === 0;
		let pend = 0;
		if (!o.q.practice) {
			const r = schedule(P, prev ?? newCard(), g, now, it.id);
			putCard(it.id, r.card, g, secs, wasNew);
			if ((r.card.st === 1 || r.card.st === 3) && r.card.due - now <= LEARN_AHEAD) { pending.push({ it, due: r.card.due }); pend = 1; }
		} else if (g === 1) { pending.push({ it, due: now + 60e3 }); pend = 1; }
		undo.push({ it, prev, g, wasNew, pend });
		res.n++; res.g[g - 1]++; res.secs += secs; if (wasNew && !o.q.practice) res.fresh++;
		if (g === 1 && !res.againIds.includes(it.id)) res.againIds.push(it.id);
		if (!seen.has(it.id)) { seen.add(it.id); res.ids.push(it.id); }
		if (g >= 3) SESSION_COINS.n++;
		play(g === 1 ? "click" : g === 4 ? "coin" : "click");
		// animasi keluar
		cardEl?.addClass(g === 1 ? "is-out-l" : "is-out-r");
		window.setTimeout(advance, window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 170);
	};
	const advance = () => { const n = nextItem(); if (n) show(n); else end(); };
	const doUndo = () => {
		const u = undo.pop(); if (!u) { new Notice("Belum ada yang bisa diurungkan."); return; }
		if (!o.q.practice) restoreCard(u.it.id, u.prev, u.g, u.wasNew);
		if (u.pend) { const i = pending.findIndex((x) => x.it.id === u.it.id); if (i >= 0) pending.splice(i, 1); }
		res.n = Math.max(0, res.n - 1); res.g[u.g - 1] = Math.max(0, res.g[u.g - 1] - 1);
		if (u.wasNew && !o.q.practice) res.fresh = Math.max(0, res.fresh - 1);
		if (cur && cur !== u.it) queue.unshift(cur);
		show(u.it); play("click");
	};
	// ------------------------------------------------------------ geser (HP)
	function swipe(el: HTMLElement) {
		if (!fcSet().swipe) return;
		let x0 = 0, y0 = 0, dx = 0, on = false, id = -1;
		el.addEventListener("pointerdown", (e) => { if (!revealed || e.pointerType === "mouse" || (e.target as HTMLElement).closest("button, input, .mp-rn-mask")) return; on = true; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; });
		el.addEventListener("pointermove", (e) => {
			if (!on || e.pointerId !== id) return; dx = e.clientX - x0; const dy = e.clientY - y0;
			if (Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dx) < 24) return;
			el.style.transform = `translateX(${dx}px) rotate(${dx / 24}deg)`; el.addClass("is-drag");
			if (stamp) { const k = Math.min(1, Math.abs(dx) / 90); stamp.style.opacity = String(k); stamp.setText(dx < 0 ? "↺ LAGI" : "BISA ✓"); stamp.toggleClass("is-l", dx < 0); stamp.toggleClass("is-r", dx > 0); }
		});
		const up = () => { if (!on) return; on = false; el.removeClass("is-drag"); if (Math.abs(dx) > 90) { grade(dx < 0 ? 1 : 3); } else { el.style.transform = ""; if (stamp) stamp.style.opacity = "0"; } };
		el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
	}
	// ------------------------------------------------------------ akhir sesi
	const end = () => {
		cur = null; hush(); stage.empty(); act.empty(); foot.empty(); counts(); progI.style.width = "100%";
		void fcFlush();
		const n = res.n; const acc = n ? Math.round(((n - res.g[0]) / n) * 100) : 0;
		const box = stage.createDiv("mp-fc-end");
		if (!n) {
			box.createDiv({ cls: "mp-fc-end-ic", text: "🎉" });
			box.createDiv({ cls: "mp-fc-end-t", text: total0 ? "Sesi selesai" : "Tidak ada kartu untuk diulang sekarang" });
			box.createDiv({ cls: "mp-fc-end-s", text: total0 ? "" : "Semua kartu di pilihan ini sudah terjadwal ke depan. Pilih \"Semua kartu\" untuk latihan berurutan, atau tambah kartu baru." });
			if (!total0 && o.items.length) { const a = box.createDiv("mp-fc-end-act"); const b = a.createEl("button", { cls: "mp-fc-btn is-primary", text: `▶ Latihan semua kartu berurutan (${o.items.length})` }); b.onclick = () => { close(); void openReview(hub, { ...o, queue: undefined, q: { ...o.q, scope: "semua", order: "urut", practice: true } }); }; }
			const a2 = box.createDiv("mp-fc-end-act"); const cb = a2.createEl("button", { cls: "mp-fc-btn", text: o.backLabel ?? "Tutup" }); cb.onclick = close;
			return;
		}
		const ring = box.createDiv("mp-fc-ring"); ring.style.setProperty("--p", String(acc));
		ring.createDiv({ cls: "mp-fc-ring-v", text: `${acc}%` }); ring.createDiv({ cls: "mp-fc-ring-l", text: "ingat" });
		box.createDiv({ cls: "mp-fc-end-t", text: acc >= 90 ? "Luar biasa! 🔥" : acc >= 75 ? "Mantap, terus jaga ritmenya 💪" : acc >= 50 ? "Bagus — kartu yang lupa akan muncul lagi sebentar" : "Tidak apa-apa, inilah gunanya mengulang 🌱" });
		const grid = box.createDiv("mp-fc-end-grid");
		const st = (v: string, l: string, cls = "") => { const d = grid.createDiv("mp-fc-end-st " + cls); d.createDiv({ cls: "mp-fc-end-v", text: v }); d.createDiv({ cls: "mp-fc-end-l", text: l }); };
		st(String(n), "kartu dinilai"); st(`${Math.round(res.secs / 60) || "<1"} mnt`, "waktu belajar"); st(String(res.fresh), "kartu baru"); st(`${streak()} hr`, "beruntun", "is-fire");
		const bars = box.createDiv("mp-fc-end-bars");
		([1, 2, 3, 4] as Rating[]).forEach((g) => { const r = bars.createDiv(`mp-fc-end-bar is-${g}`); r.createSpan({ text: G_L[g][0] }); const t = r.createDiv("mp-fc-end-track"); t.createDiv().style.width = `${(res.g[g - 1] / n) * 100}%`; r.createSpan({ cls: "mp-fc-end-n", text: String(res.g[g - 1]) }); });
		const tc = todayCounts(); box.createDiv({ cls: "mp-fc-end-s", text: `Hari ini: ${tc.rev} ulangan · ${tc.fresh} kartu baru di semua perangkat.` });
		const gain = res.g[0] * 2 + res.g[1] * 3 + (res.g[2] + res.g[3]) * 4 + (n >= 10 ? 10 : 0);
		if (gain) { arenaAddXp(hub, gain); box.createDiv({ cls: "mp-fc-xp", text: `+${gain} XP` }); }
		const a = box.createDiv("mp-fc-end-act");
		if (res.againIds.length) { const b = a.createEl("button", { cls: "mp-fc-btn", text: `↺ Latih lagi yang lupa (${res.againIds.length})` }); b.onclick = () => { const ids = new Set(res.againIds); const xs = [...o.items, ...(o.queue ?? [])].filter((x) => ids.has(x.id)); close(); void openReview(hub, { ...o, title: `${o.title} · yang lupa`, items: xs, queue: xs, q: { ...o.q, practice: true } }); }; }
		const more = buildQueue(o.items, { ...o.q, scope: o.q.scope === "semua" ? "jadwal" : o.q.scope }).length;
		if (more && o.q.scope !== "semua") { const b = a.createEl("button", { cls: "mp-fc-btn is-primary", text: `▶ Lanjut (${more} kartu lagi)` }); b.onclick = () => { close(); void openReview(hub, { ...o, queue: undefined }); }; }
		const cb = a.createEl("button", { cls: "mp-fc-btn" + (more ? "" : " is-primary"), text: o.backLabel ?? "Selesai" }); cb.onclick = close;
		play("victory"); if (n >= 10 && acc >= 80) confetti(ov);
	};
	// ------------------------------------------------------------ keyboard
	const kd = (e: KeyboardEvent) => {
		if (!ov.isConnected) { document.removeEventListener("keydown", kd, true); return; }
		const inInput = (e.target as HTMLElement)?.tagName === "INPUT";
		if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); const m = shell.querySelector(".mp-fc-menu"); if (m) m.remove(); else close(); return; }
		if (inInput) return;
		if (!cur) return;
		if ((e.key === " " || e.key === "Enter") && !revealed) { e.preventDefault(); reveal(); return; }
		if (revealed && ["1", "2", "3", "4"].includes(e.key)) { e.preventDefault(); grade(Number(e.key) as Rating); return; }
		if (revealed && (e.key === " " || e.key === "Enter")) { e.preventDefault(); const sug = act.querySelector(".mp-fc-g.is-sug") as HTMLElement | null; grade(sug ? (Number(sug.className.match(/is-(\d)/)?.[1]) as Rating) : 3); return; }
		if (e.key === "u" || e.key === "U") { e.preventDefault(); doUndo(); return; }
		if (e.key === "s" || e.key === "S") { e.preventDefault(); setFlag(cur.id, !isStar(cur.id)); drawMeta(); return; }
		if (e.key === "t" || e.key === "T") { e.preventDefault(); say(cur.say?.()[revealed ? 1 : 0] ?? ""); }
	};
	document.addEventListener("keydown", kd, true);
	void ttSub; void countOf;
	const first = nextItem();
	if (first) show(first); else end();
}
