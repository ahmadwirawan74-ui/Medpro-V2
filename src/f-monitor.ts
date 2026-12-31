/**
 * MedPro V2 — Monitor LCD 3D di meja jaga. Layar menampilkan aplikasi: EKG (irama berjalan seperti monitor sungguhan),
 * monitor tanda vital pasien (dari CPPT), hasil lab terakhir + tren, foto toraks, dan daftar pasien.
 * Tombol fisik di bezel mengganti aplikasi & item; monitor sedikit berputar mengikuti kursor (parallax 3D).
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { cppt, cpptOpenPatient } from "./med-cppt";
import { RHYTHMS, cxrCases, ekgRate, ekgSamples } from "./med-ekg";
import { LABP, flag, labsOf } from "./f-labtren";
import { fmtN, store, tgl } from "./kit";
import { play } from "./sound";
import { potretTemuan } from "./rad/pintu";

export type App = "ekg" | "vs" | "lab" | "ro" | "px";
const APPS: [App, string, string][] = [["ekg", "EKG", "activity"], ["vs", "VITAL", "heart-pulse"], ["lab", "LAB", "flask-conical"], ["ro", "RO", "scan"], ["px", "PASIEN", "users"]];
const ms = (hub: HubView) => store<{ app: App; rh: number; pt: number; ro: number }>(hub, "monitor", () => ({ app: "ekg", rh: 0, pt: 0, ro: 0 }));
const fnum = (v?: string) => { const n = parseFloat((v ?? "").replace(",", ".")); return isFinite(n) ? n : NaN; };

export function lcdMonitor(hub: HubView, host: HTMLElement, o: { big?: boolean; onExpand?: () => void } = {}) {
	const S = ms(hub);
	const scene = host.createDiv("mp-mon-scene" + (o.big ? " is-big" : ""));
	const mon = scene.createDiv("mp-mon");
	const body = mon.createDiv("mp-mon-body");
	body.createDiv("mp-mon-side is-r"); body.createDiv("mp-mon-side is-t");
	const bezel = body.createDiv("mp-mon-bezel");
	const cam = bezel.createDiv("mp-mon-cam");
	void cam;
	const screen = bezel.createDiv("mp-mon-screen");
	const glare = bezel.createDiv("mp-mon-glare"); void glare;
	const chin = bezel.createDiv("mp-mon-chin");
	chin.createDiv({ cls: "mp-mon-brand", text: "MEDPRO  MX-27" });
	const keys = chin.createDiv("mp-mon-keys");
	const led = chin.createDiv("mp-mon-led");
	mon.createDiv("mp-mon-neck"); mon.createDiv("mp-mon-foot");
	scene.createDiv("mp-mon-shadow");
	// tombol fisik
	const key = (label: string, icon: string | null, fn: () => void, cls = "") => { const b = keys.createEl("button", { cls: "mp-mon-key " + cls, attr: { "aria-label": label, title: label } }); if (icon) setIcon(b, icon); else b.setText(label); b.onclick = (e) => { e.stopPropagation(); play("click"); fn(); }; return b; };
	key("Sebelumnya", "chevron-left", () => step(-1));
	for (const [id, l] of APPS) key(l, null, () => { S.app = id; hub.plugin.requestSave(); draw(); }, "is-app" + (S.app === id ? " is-on" : "")).setAttr("data-app", id);
	key("Berikutnya", "chevron-right", () => step(1));
	if (o.onExpand) key("Layar penuh", "maximize-2", o.onExpand, "is-x");
	// parallax
	if (!o.big) {
		scene.onpointermove = (e) => { const r = scene.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; mon.style.setProperty("--ry", `${(-14 + x * 10).toFixed(1)}deg`); mon.style.setProperty("--rx", `${(4 - y * 6).toFixed(1)}deg`); };
		scene.onpointerleave = () => { mon.style.removeProperty("--ry"); mon.style.removeProperty("--rx"); };
	}
	const pts = () => cppt(hub).patients.filter((p) => !p.done);
	const step = (d: number) => {
		if (S.app === "ekg") S.rh = (S.rh + d + RHYTHMS.length) % RHYTHMS.length;
		else if (S.app === "ro") { const n = cxrCases().length; S.ro = (S.ro + d + n) % n; }
		else { const n = Math.max(1, pts().length); S.pt = (S.pt + d + n) % n; }
		hub.plugin.requestSave(); draw();
	};
	const draw = () => {
		keys.querySelectorAll(".mp-mon-key.is-app").forEach((k) => k.toggleClass("is-on", k.getAttribute("data-app") === S.app));
		screen.empty(); screen.setAttr("data-app", S.app);
		led.toggleClass("is-alarm", false);
		const bar = screen.createDiv("mp-scr-bar");
		bar.createSpan({ cls: "mp-scr-app", text: APPS.find((a) => a[0] === S.app)![1] });
		const clock = bar.createSpan({ cls: "mp-scr-clock" });
		const tick = () => clock.setText(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }));
		tick();
		if (S.app === "ekg") appEkg(screen, S.rh);
		else if (S.app === "vs") appVs(hub, screen, pts()[S.pt % Math.max(1, pts().length)], led);
		else if (S.app === "lab") appLab(hub, screen, pts()[S.pt % Math.max(1, pts().length)]);
		else if (S.app === "ro") appRo(hub, screen, S.ro);
		else appPx(hub, screen, pts());
		screen.createDiv("mp-scr-scan");
	};
	draw();
	return scene;
}

// ------------------------------------------------------------------ penggambar jejak gelombang (sweep)
function sweep(host: HTMLElement, layers: { color: string; data: number[]; fs: number; gain: number; band: [number, number] }[], grid = true) {
	const cv = host.createEl("canvas", { cls: "mp-scr-cv" });
	const g = cv.getContext("2d")!;
	const bgc = document.createElement("canvas"); const bg = bgc.getContext("2d")!;
	let W = 0, H = 0, x = 0, t0 = performance.now();
	const idx = layers.map(() => 0); const last: number[] = layers.map(() => NaN);
	const resize = () => {
		const r = cv.getBoundingClientRect(); const d = window.devicePixelRatio || 1;
		const w = Math.max(10, Math.round(r.width * d)), h = Math.max(10, Math.round(r.height * d));
		if (w === W && h === H) return;
		W = cv.width = bgc.width = w; H = cv.height = bgc.height = h; x = 0; last.fill(NaN);
		bg.fillStyle = "#020805"; bg.fillRect(0, 0, W, H);
		if (grid) { const s = H / 8; bg.strokeStyle = "rgba(60,255,140,.07)"; bg.lineWidth = 1; for (let i = 0.5; i < W; i += s) { bg.beginPath(); bg.moveTo(i, 0); bg.lineTo(i, H); bg.stroke(); } for (let j = 0.5; j < H; j += s) { bg.beginPath(); bg.moveTo(0, j); bg.lineTo(W, j); bg.stroke(); } }
		g.drawImage(bgc, 0, 0);
	};
	const speed = 0.16; // lebar layar per detik
	const loop = (now: number) => {
		if (!cv.isConnected) return;
		resize();
		const dt = Math.min(0.1, (now - t0) / 1000); t0 = now;
		const px = Math.max(1, Math.round(dt * speed * W));
		const d = window.devicePixelRatio || 1; const gap = Math.ceil(16 * d);
		for (let k = 0; k < px; k++) {
			const cw = Math.min(gap, W - x); g.drawImage(bgc, x, 0, cw, H, x, 0, cw, H);
			layers.forEach((L, li) => {
				const step = L.fs / (speed * W); idx[li] = (idx[li] + step) % L.data.length;
				const v = L.data[Math.floor(idx[li])];
				const [a, b] = L.band; const mid = H * (a + b) / 2; const y = mid - v * L.gain * H * (b - a) / 2;
				if (!isNaN(last[li])) { g.strokeStyle = L.color; g.lineWidth = 1.7 * d; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 1, last[li]); g.lineTo(x, y); g.stroke(); }
				last[li] = y;
			});
			x++; if (x >= W) { x = 0; last.fill(NaN); }
		}
		window.requestAnimationFrame(loop);
	};
	window.requestAnimationFrame(loop);
	return cv;
}
function scaleRate(data: number[], k: number): number[] { if (Math.abs(k - 1) < 0.02) return data; const n = Math.round(data.length / k); return Array.from({ length: n }, (_, i) => data[Math.min(data.length - 1, Math.floor(i * k))]); }
const pleth = (hr: number, fs = 200, dur = 8) => Array.from({ length: fs * dur }, (_, i) => { const per = 60 / Math.max(30, hr); const ph = ((i / fs) % per) / per; return 0.9 * Math.exp(-((ph - 0.25) ** 2) / 0.008) + 0.35 * Math.exp(-((ph - 0.5) ** 2) / 0.004) - 0.4; });

function appEkg(el: HTMLElement, i: number) {
	const r = RHYTHMS[i % RHYTHMS.length];
	const top = el.createDiv("mp-scr-row");
	const t = top.createDiv("mp-grow"); t.createDiv({ cls: "mp-scr-title", text: r.name }); t.createDiv({ cls: "mp-scr-sub", text: `Sadapan II · 25 mm/s · ${r.group}` });
	const hr = ekgRate(r.id);
	const n = top.createDiv("mp-scr-num is-g"); n.createDiv({ cls: "mp-scr-k", text: "HR" }); n.createDiv({ cls: "mp-scr-v", text: hr ? String(hr) : r.id === "vf" ? "VF" : "---" });
	const wave = el.createDiv("mp-scr-wave");
	sweep(wave, [{ color: "#39ff88", data: ekgSamples(r.id, 12, 200), fs: 200, gain: 0.75, band: [0.08, 0.92] }]);
	el.createDiv({ cls: "mp-scr-foot", text: `${r.crit[0] ?? ""}` });
}
function appVs(hub: HubView, el: HTMLElement, pt: ReturnType<typeof cppt>["patients"][number] | undefined, led: HTMLElement) {
	if (!pt) { el.createDiv({ cls: "mp-scr-empty", text: "Belum ada pasien aktif di CPPT" }); return; }
	const n = cppt(hub).notes.filter((x) => x.pid === pt.id && Object.keys(x.vit ?? {}).length).sort((a, b) => b.t - a.t)[0];
	const v = n?.vit ?? {};
	const hr = fnum(v.n) || 80, sp = fnum(v.spo2), rr = fnum(v.rr), tmp = fnum(v.t);
	const [sys, dia] = (v.td ?? "").split("/").map(fnum);
	const top = el.createDiv("mp-scr-row");
	const t = top.createDiv("mp-grow"); t.createDiv({ cls: "mp-scr-title", text: pt.name }); t.createDiv({ cls: "mp-scr-sub", text: [pt.rm && `RM ${pt.rm}`, pt.room, n ? `TTV ${tgl(n.t, true)}` : "belum ada TTV"].filter(Boolean).join(" · ") });
	const grid = el.createDiv("mp-scr-vs");
	const waves = grid.createDiv("mp-scr-wave is-vs");
	sweep(waves, [{ color: "#39ff88", data: scaleRate(ekgSamples("nsr", 12, 200), hr / 75), fs: 200, gain: 0.55, band: [0.04, 0.5] }, { color: "#22d3ee", data: pleth(hr), fs: 200, gain: 0.7, band: [0.56, 0.96] }]);
	const nums = grid.createDiv("mp-scr-nums");
	const cell = (k: string, val: string, cls: string, bad: boolean, u = "") => { const c = nums.createDiv("mp-scr-num " + cls + (bad ? " is-alarm" : "")); c.createDiv({ cls: "mp-scr-k", text: k }); c.createDiv({ cls: "mp-scr-v", text: val }); if (u) c.createDiv({ cls: "mp-scr-u", text: u }); if (bad) led.addClass("is-alarm"); };
	cell("HR", fmtN(hr, 0), "is-g", hr > 120 || hr < 50, "x/mnt");
	cell("SpO₂", isFinite(sp) ? fmtN(sp, 0) : "--", "is-c", isFinite(sp) && sp < 92, "%");
	cell("NIBP", isFinite(sys) ? `${fmtN(sys, 0)}/${isFinite(dia) ? fmtN(dia, 0) : "--"}` : "--/--", "is-r", isFinite(sys) && (sys < 90 || sys >= 180), "mmHg");
	cell("RESP", isFinite(rr) ? fmtN(rr, 0) : "--", "is-y", isFinite(rr) && (rr > 28 || rr < 10), "x/mnt");
	cell("TEMP", isFinite(tmp) ? fmtN(tmp, 1) : "--", "is-w", isFinite(tmp) && (tmp >= 38.5 || tmp < 35.5), "°C");
	const go = el.createEl("button", { cls: "mp-scr-link", text: "Buka CPPT ›" }); go.onclick = () => cpptOpenPatient(hub, pt.id);
}
function appLab(hub: HubView, el: HTMLElement, pt: ReturnType<typeof cppt>["patients"][number] | undefined) {
	if (!pt) { el.createDiv({ cls: "mp-scr-empty", text: "Belum ada pasien aktif di CPPT" }); return; }
	const ls = labsOf(hub, pt.id);
	const top = el.createDiv("mp-scr-row");
	const t = top.createDiv("mp-grow"); t.createDiv({ cls: "mp-scr-title", text: `Lab · ${pt.name}` }); t.createDiv({ cls: "mp-scr-sub", text: ls.length ? `${ls.length} pemeriksaan · terakhir ${tgl(ls[ls.length - 1].t, true)}` : "belum ada hasil lab" });
	if (!ls.length) { const b = el.createEl("button", { cls: "mp-scr-link", text: "Isi di Tren lab ›" }); b.onclick = () => hub.navigate("mlabtren"); return; }
	const last = ls[ls.length - 1];
	const tb = el.createDiv("mp-scr-lab");
	for (const p of LABP) {
		const v = last.v[p.k]; if (v === undefined) continue;
		const series = ls.map((x) => x.v[p.k]).filter((x): x is number => typeof x === "number");
		const f = flag(p, v, pt.sex);
		const r = tb.createDiv("mp-scr-labr" + (f ? " is-" + f : ""));
		r.createSpan({ cls: "mp-scr-labk", text: p.l });
		r.createSpan({ cls: "mp-scr-labv", text: `${fmtN(v, p.d ?? 1)}${f ? " " + f : ""}` });
		r.createSpan({ cls: "mp-scr-labu", text: p.u });
		const sp = r.createSpan("mp-scr-spark");
		if (series.length > 1) { const mn = Math.min(...series), mx = Math.max(...series), w = 64, h = 16; const pts = series.map((s, i) => `${(i / (series.length - 1)) * w},${h - ((s - mn) / (mx - mn || 1)) * h}`).join(" "); sp.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`; }
	}
	const b = el.createEl("button", { cls: "mp-scr-link", text: "Grafik lengkap ›" }); b.onclick = () => hub.navigate("mlabtren");
}
function appRo(hub: HubView, el: HTMLElement, i: number) {
	const cs = cxrCases(); const c = cs[i % cs.length];
	const top = el.createDiv("mp-scr-row");
	const t = top.createDiv("mp-grow"); t.createDiv({ cls: "mp-scr-title", text: `Foto toraks PA · ${c.name}` }); t.createDiv({ cls: "mp-scr-sub", text: "Contoh dari Atlas Radiologi · ◀ ▶ untuk kasus lain" });
	const box = el.createDiv("mp-scr-ro");
	const pic = box.createDiv("mp-scr-ro-pic"); const cv = pic.createEl("canvas", { attr: { role: "img", "aria-label": `Contoh foto toraks, ${c.name}` } }); cv.width = cv.height = 220; void potretTemuan(hub, cv, c.tem, "XR", 220).then((ok) => { if (!ok) pic.empty(); });
	const f = box.createDiv("mp-scr-ro-f"); for (const x of c.find.slice(0, 4)) f.createDiv({ text: "› " + x });
}
function appPx(hub: HubView, el: HTMLElement, pts: ReturnType<typeof cppt>["patients"]) {
	const top = el.createDiv("mp-scr-row"); top.createDiv({ cls: "mp-scr-title mp-grow", text: `Pasien aktif (${pts.length})` });
	if (!pts.length) { el.createDiv({ cls: "mp-scr-empty", text: "Belum ada pasien aktif" }); return; }
	const c = cppt(hub);
	const list = el.createDiv("mp-scr-px");
	for (const p of pts.slice(0, 8)) {
		const n = c.notes.filter((x) => x.pid === p.id).sort((a, b) => b.t - a.t)[0];
		const r = list.createEl("button", { cls: "mp-scr-pxr" });
		r.createSpan({ cls: "mp-scr-pxn", text: p.name });
		r.createSpan({ cls: "mp-scr-pxd", text: n?.dx.map((d) => d.name).join("; ") || n?.a || "—" });
		r.createSpan({ cls: "mp-scr-pxv", text: n?.vit?.td ? `TD ${n.vit.td}` : "" });
		r.onclick = () => cpptOpenPatient(hub, p.id);
	}
}
