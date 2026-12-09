/**
 * MedPro 4.0 — Antrean poli untuk layar TV ruang tunggu: meja panggil (panggil berikutnya/ulang/lewati, suara
 * Bahasa Indonesia, bel), layar penuh dengan nomor besar beranimasi, daftar berikutnya, estimasi waktu tunggu dari
 * rata-rata layanan hari ini, jam, teks berjalan edukasi & mode privasi (nama disamarkan). Membaca antrean Poli Klinik.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { store } from "./kit";
import { play } from "./sound";
import { POLI_NAME, Visit, dur, logEv, poliToday, ptOf, sv } from "./klinik";

interface AQ { faskes: string; poli: string; priv: boolean; voice: boolean; ticker: string; theme: "dark" | "light"; recall: number }
const aq = (hub: HubView) => store<AQ>(hub, "antreanTv", () => ({ faskes: "Klinik / Puskesmas", poli: "semua", priv: true, voice: true, ticker: "Cuci tangan pakai sabun · Gunakan masker bila batuk/pilek · Siapkan kartu BPJS/KTP · Minum obat sesuai anjuran dokter · Imunisasi lengkap melindungi anak", theme: "dark", recall: 0 }));

const qn = (v: Visit) => (v.poli === "kia" ? "B" : v.poli === "anak" ? "C" : v.poli === "gigi" ? "D" : v.poli === "lansia" ? "E" : "A") + String(v.q ?? 0).padStart(3, "0");
const maskName = (n: string) => n.split(/\s+/).filter(Boolean).map((w, i) => (i === 0 ? w[0] + "•".repeat(Math.max(1, Math.min(4, w.length - 1))) : w[0] + ".")).join(" ");
function say(txt: string) {
	try { const u = new SpeechSynthesisUtterance(txt); u.lang = "id-ID"; u.rate = 0.9; const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("id")); if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* tanpa suara */ }
}
const spell = (code: string) => `${code[0]}, ${Number(code.slice(1))}`;

function lists(hub: HubView) {
	const A = aq(hub);
	const all = poliToday(hub).filter((v) => A.poli === "semua" || (v.poli ?? "umum") === A.poli).sort((a, b) => (a.q ?? 0) - (b.q ?? 0));
	const wait = all.filter((v) => v.status === "tunggu");
	const called = all.filter((v) => v.called).sort((a, b) => (b.called ?? 0) - (a.called ?? 0));
	const done = all.filter((v) => v.status === "selesai" && v.called && v.doneAt);
	const svc = done.length ? done.reduce((s, v) => s + ((v.doneAt ?? 0) - (v.called ?? 0)), 0) / done.length : 8 * 60000;
	return { all, wait, called, done, svc: Math.max(3 * 60000, Math.min(30 * 60000, svc)) };
}
function announce(hub: HubView, v: Visit) {
	const A = aq(hub); const pt = ptOf(hub, v.pid);
	play("chime");
	if (A.voice) window.setTimeout(() => say(`Nomor antrean, ${spell(qn(v))}. ${A.priv ? "" : (pt?.name ?? "") + ". "}Silakan menuju ${POLI_NAME[v.poli ?? "umum"]}.`), 600);
	A.recall = Date.now();
}
function callNext(hub: HubView) {
	const L = lists(hub); const v = L.wait[0];
	if (!v) { new Notice("Tidak ada pasien menunggu"); return; }
	v.status = "periksa"; v.called = Date.now(); logEv(v, `Dipanggil dari layar antrean (tunggu ${dur(v.called - v.t)})`);
	announce(hub, v); sv(hub);
}

export function renderAntrean(hub: HubView, el: HTMLElement) {
	const A = aq(hub); const L = lists(hub); const cur = L.called[0];
	el.addClass("mp-aq");
	const hero = el.createDiv("mp-aq-hero");
	const l = hero.createDiv(); l.createDiv({ cls: "mp-aq-k", text: "MEJA PANGGIL · " + (A.poli === "semua" ? "SEMUA POLI" : POLI_NAME[A.poli].toUpperCase()) });
	l.createDiv({ cls: "mp-aq-now", text: cur ? qn(cur) : "—" });
	l.createDiv({ cls: "mp-aq-nows", text: cur ? `${ptOf(hub, cur.pid)?.name ?? ""} · ${POLI_NAME[cur.poli ?? "umum"]} · dipanggil ${new Date(cur.called!).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : "Belum ada yang dipanggil" });
	const st = hero.createDiv("mp-aq-stats");
	const stat = (n: string | number, t: string) => { const d = st.createDiv("mp-aq-stat"); d.createDiv({ cls: "mp-aq-sn", text: String(n) }); d.createDiv({ cls: "mp-aq-st", text: t }); };
	stat(L.wait.length, "menunggu"); stat(L.done.length, "selesai"); stat(Math.round(L.svc / 60000) + "′", "rata-rata layanan");
	const act = el.createDiv("mp-aq-acts");
	const B = (cls: string, ic: string, t: string, on: () => void) => { const b = act.createEl("button", { cls: "mp-aq-btn " + cls }); setIcon(b.createSpan(), ic); b.createSpan({ text: t }); b.onclick = on; return b; };
	B("is-pri", "megaphone", L.wait[0] ? `Panggil ${qn(L.wait[0])}` : "Tidak ada antrean", () => { callNext(hub); hub.renderPage(); });
	B("", "repeat", "Panggil ulang", () => { if (cur) { announce(hub, cur); sv(hub); } });
	B("", "skip-forward", "Lewati", () => { const v = L.wait[0]; if (!v) return; v.q = (L.all[L.all.length - 1]?.q ?? 0) + 1; logEv(v, "Dilewati — dipindah ke akhir antrean"); sv(hub); hub.renderPage(); });
	B("is-tv", "monitor", "Buka layar TV", () => openTv(hub));
	// pengaturan
	const set = el.createDiv("mp-aq-set");
	const sel = set.createEl("select", { cls: "mp-aq-in" });
	for (const [k, v] of [["semua", "Semua poli"], ...Object.entries(POLI_NAME)]) { const o = sel.createEl("option", { text: v, value: k }); if (k === A.poli) o.selected = true; }
	sel.onchange = () => { A.poli = sel.value; sv(hub); hub.renderPage(); };
	const fk = set.createEl("input", { cls: "mp-aq-in", attr: { placeholder: "Nama faskes", value: A.faskes } }); fk.onchange = () => { A.faskes = fk.value; sv(hub); };
	const tg = (lab: string, on: boolean, f: (v: boolean) => void) => { const b = set.createEl("button", { cls: "mp-aq-tg" + (on ? " is-on" : ""), text: (on ? "✓ " : "") + lab }); b.onclick = () => { f(!on); sv(hub); hub.renderPage(); }; };
	tg("Suara", A.voice, (v) => (A.voice = v)); tg("Samarkan nama", A.priv, (v) => (A.priv = v)); tg("Tema terang", A.theme === "light", (v) => (A.theme = v ? "light" : "dark"));
	const tk = set.createEl("textarea", { cls: "mp-aq-in is-wide", attr: { rows: "2", placeholder: "Teks berjalan (pisahkan dengan ·)" } }); tk.value = A.ticker; tk.onchange = () => { A.ticker = tk.value; sv(hub); };
	// daftar
	const lst = el.createDiv("mp-aq-list"); lst.createDiv({ cls: "mp-aq-lh", text: `Menunggu (${L.wait.length})` });
	if (!L.wait.length) lst.createDiv({ cls: "mp-aq-empty", text: "Antrean kosong. Daftarkan pasien dari Poli Klinik › Antrean." });
	L.wait.forEach((v, i) => {
		const r = lst.createDiv("mp-aq-row"); r.createDiv({ cls: "mp-aq-rq", text: qn(v) });
		const c = r.createDiv("mp-aq-rc"); c.createDiv({ cls: "mp-aq-rn", text: ptOf(hub, v.pid)?.name ?? "?" }); c.createDiv({ cls: "mp-aq-rs", text: `${POLI_NAME[v.poli ?? "umum"]} · ${v.cc || "—"} · datang ${new Date(v.t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` });
		r.createDiv({ cls: "mp-aq-eta", text: `± ${Math.round(((i + 1) * L.svc) / 60000)} mnt` });
	});
	const go = el.createEl("button", { cls: "mp-aq-link", text: "➕ Daftarkan pasien di Poli Klinik" }); go.onclick = () => hub.navigate("mpoli");
}

// ------------------------------------------------------------------ layar TV
function openTv(hub: HubView) {
	document.body.querySelector(".mp-tv")?.remove();
	const A = aq(hub);
	const ov = document.body.createDiv("mp-tv" + (A.theme === "light" ? " is-light" : ""));
	const head = ov.createDiv("mp-tv-head"); head.createDiv({ cls: "mp-tv-fk", text: A.faskes }); const clk = head.createDiv("mp-tv-clock");
	const main = ov.createDiv("mp-tv-main");
	const big = main.createDiv("mp-tv-big"); const side = main.createDiv("mp-tv-side");
	const tick = ov.createDiv("mp-tv-tick"); const tin = tick.createDiv("mp-tv-tin"); tin.setText((A.ticker + " · ").repeat(3));
	const ctl = ov.createDiv("mp-tv-ctl");
	const cb = ctl.createEl("button", { text: "📣 Panggil berikutnya (Spasi)" }); const rb = ctl.createEl("button", { text: "🔁 Ulang (R)" }); const xb = ctl.createEl("button", { text: "✕ Tutup (Esc)" });
	let lastId = ""; let lastRecall = A.recall;
	const paint = () => {
		const L = lists(hub); const cur = L.called[0];
		clk.setText(new Date().toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
		const key = (cur?.id ?? "") + (cur?.called ?? "");
		if (key !== lastId || A.recall !== lastRecall) {
			lastId = key; lastRecall = A.recall; big.empty();
			big.createDiv({ cls: "mp-tv-lbl", text: "NOMOR ANTREAN" });
			big.createDiv({ cls: "mp-tv-num", text: cur ? qn(cur) : "—" });
			const nm = cur ? ptOf(hub, cur.pid)?.name ?? "" : "";
			big.createDiv({ cls: "mp-tv-name", text: cur ? (A.priv ? maskName(nm) : nm) : "Selamat datang" });
			big.createDiv({ cls: "mp-tv-poli", text: cur ? `➜ ${POLI_NAME[cur.poli ?? "umum"]}` : "Silakan ambil nomor di loket" });
			big.removeClass("is-pop"); void big.offsetWidth; big.addClass("is-pop");
		}
		side.empty();
		side.createDiv({ cls: "mp-tv-sh", text: "BERIKUTNYA" });
		for (const [i, v] of L.wait.slice(0, 5).entries()) { const r = side.createDiv("mp-tv-nx"); r.createSpan({ cls: "mp-tv-nq", text: qn(v) }); r.createSpan({ cls: "mp-tv-ne", text: `± ${Math.round(((i + 1) * L.svc) / 60000)} menit` }); }
		if (!L.wait.length) side.createDiv({ cls: "mp-tv-nx is-empty", text: "Tidak ada antrean" });
		side.createDiv({ cls: "mp-tv-sh", text: "BARU DIPANGGIL" });
		for (const v of L.called.slice(1, 4)) { const r = side.createDiv("mp-tv-nx is-past"); r.createSpan({ cls: "mp-tv-nq", text: qn(v) }); r.createSpan({ cls: "mp-tv-ne", text: POLI_NAME[v.poli ?? "umum"].replace("Poli ", "") }); }
		const tw = side.createDiv("mp-tv-wait"); tw.createDiv({ text: `${L.wait.length} menunggu` }); tw.createDiv({ text: `rata-rata ${Math.round(L.svc / 60000)} menit/pasien` });
	};
	const close = () => { window.clearInterval(iv); document.removeEventListener("keydown", key, true); if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); ov.remove(); hub.renderPage(); };
	const next = () => { callNext(hub); paint(); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === " ") { e.preventDefault(); next(); } else if (e.key.toLowerCase() === "r") { const c = lists(hub).called[0]; if (c) { announce(hub, c); paint(); } } };
	cb.onclick = next; rb.onclick = () => { const c = lists(hub).called[0]; if (c) { announce(hub, c); paint(); } }; xb.onclick = close;
	document.addEventListener("keydown", key, true);
	paint();
	const iv = window.setInterval(() => { if (!ov.isConnected) { window.clearInterval(iv); return; } paint(); }, 1000);
	try { void ov.requestFullscreen?.().catch(() => undefined); } catch { /* tanpa layar penuh */ }
}
