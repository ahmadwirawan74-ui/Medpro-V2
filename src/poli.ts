/**
 * MedPro 3.8 — Segmen Poli Klinik: antrean hari ini (panggil berikutnya + suara), layar periksa dengan riwayat ringkas
 * pasien lama, SOAP cepat per keluhan (chip anamnesis +/−, PF terarah, diagnosis banding), satu klik selesai
 * kunjungan (CPPT, resep, surat sakit, edukasi WA), pengingat kontrol, Prolanis, poli khusus (KIA/ANC, anak, lansia,
 * KB), skrining otomatis menurut usia & risiko, dan rekap.
 */
import { alergiTeks } from "./padu/bilah";
import { barthelCat } from "./f-geriatri";
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { penunjukPasien, isianObjek } from "./shell/state";
import { ikutPasien, pakaiPasien } from "./padu/pasien";
import { tabHub, setHubTab } from "./tab-hub";
import { btn, copy, isoDay, lineChart, ticker } from "./kit";
import { play } from "./sound";
import { cppt } from "./med-cppt";
import { openSurat } from "./f-surat";
import { renderKronis } from "./f-kronis";
import { diseaseById } from "./med-dis";
import { rxFromVisit, rxs, rxTodayFor } from "./rx-pro";
import { eduFor } from "./igd-data";
import { ddxFromVisit } from "./f-ddx";
import { DDX_KODE, keluhanDari, KELUHAN, KONTROL, kontrolFor, SKRINING, FLAGS, ANC_K, ANC_DANGER, IMUN, KPSP_AGES, BARTHEL, KB_COND, KB_M } from "./poli-data";
import { KVit, POLI_NAME, Visit, ageText, ageYears, dur, ewsOf, hm, isToday, ks, logEv, newPatient, newVisit, poliToday, ptOf, shareWa, sv, toCppt, visitSummary, vitLine, weightOf } from "./klinik";
import { NewPt, chips, dxPicker, ewsChip, flash, inp, patientField, renderRekap, ring, sect, vitForm } from "./klinik-ui";

const U = { adding: false, f: { name: "", sex: "" as "L" | "P" | "", age: "", allergy: "", pid: "" } as NewPt, poli: "umum", kel: "", filt: "", voice: true, done: "", ctrlQ: "", barthel: {} as Record<string, number>, mc: [-1, -1] as number[], tug: "", kpsAge: "", kbc: [] as string[], imunAge: "" }; isianObjek("poli", U, "kel barthel mc tug kpsAge kbc imunAge");

penunjukPasien("poli", (hub, pid) => { const s = ks(hub), v = s.visits.find((x) => x.id === s.selPoli); if (v?.pid === pid) return; s.selPoli = s.visits.find((x) => x.pid === pid && x.unit === "poli" && x.status === "periksa")?.id ?? ""; });
export function renderPoli(hub: HubView, el: HTMLElement) {
	const list = poliToday(hub);
	const wait = list.filter((v) => v.status === "tunggu").length;
	const due = kontrolList(hub).filter((x) => x.days <= 0).length;
	tabHub(hub, el, {
		key: "poli", title: "Poli Klinik", icon: "stethoscope", color: "#16a34a",
		sub: "Antrean, periksa + riwayat ringkas, SOAP per keluhan, satu klik selesai, kontrol, Prolanis, poli khusus, skrining & rekap",
		tabs: [
			{ id: "antrean", emoji: "🎫", label: "Antrean", desc: "Pasien hari ini", icon: "list-ordered", badge: wait ? String(wait) : undefined, render: antrean },
			{ id: "periksa", emoji: "🩺", label: "Periksa", desc: "SOAP & selesai", icon: "stethoscope", render: periksa },
			{ id: "kontrol", emoji: "📅", label: "Kontrol", desc: "Jadwal kunjungan ulang", icon: "calendar-check", badge: due ? String(due) : undefined, render: kontrol },
			{ id: "kronis", emoji: "❤️", label: "Prolanis", desc: "DM, HT, PGK", icon: "heart-handshake", render: (h, e) => renderKronis(h, e) },
			{ id: "khusus", emoji: "👶", label: "Poli khusus", desc: "KIA, anak, lansia, KB", icon: "baby", render: khusus },
			{ id: "skrining", emoji: "🔎", label: "Skrining", desc: "Menurut usia & risiko", icon: "search-check", render: skrining },
			{ id: "rekap", emoji: "📊", label: "Rekap", desc: "Harian & bulanan", icon: "bar-chart-3", render: (h, e) => renderRekap(h, e) },
		],
	});
}
const go = (hub: HubView, tab: string) => { setHubTab(hub, "poli", tab); sv(hub); hub.scrollTopNext = true; hub.renderPage(); };

// ================================================================== ANTREAN
function say(txt: string) {
	try { const u = new SpeechSynthesisUtterance(txt); u.lang = "id-ID"; u.rate = 0.95; const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("id")); if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* perangkat tanpa suara */ }
}
function call(hub: HubView, v: Visit) {
	const s = ks(hub);
	v.status = "periksa"; v.called = Date.now(); logEv(v, `Dipanggil (tunggu ${dur(v.called - v.t)})`);
	s.selPoli = v.id; play("chime");
	const pt = ptOf(hub, v.pid);
	if (U.voice) say(`Nomor antrean ${v.q}, ${pt?.name ?? ""}, silakan masuk ke ${POLI_NAME[v.poli ?? "umum"]}`);
	go(hub, "periksa");
}
function antrean(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const all = poliToday(hub);
	const list = U.filt ? all.filter((v) => (v.poli ?? "umum") === U.filt) : all;
	const W = list.filter((v) => v.status === "tunggu").sort((a, b) => a.t - b.t);
	const P = list.filter((v) => v.status === "periksa");
	const D = list.filter((v) => v.status === "selesai");
	const top = el.createDiv("mp-poli-top");
	const big = top.createDiv("mp-poli-now");
	big.createDiv({ cls: "mp-kl-muted", text: new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) });
	const n3 = big.createDiv("mp-poli-n3");
	for (const [n, l, c] of [[W.length, "menunggu", "#f59e0b"], [P.length, "diperiksa", "#0ea5e9"], [D.length, "selesai", "#16a34a"]] as const) { const x = n3.createDiv("mp-poli-n"); x.style.setProperty("--nc", c); x.createDiv({ cls: "mp-poli-n-v", text: String(n) }); x.createDiv({ cls: "mp-poli-n-l", text: l }); }
	const callB = top.createEl("button", { cls: "mp-poli-call" + (W.length ? "" : " is-off") });
	callB.createDiv({ cls: "mp-poli-call-t", text: "📣 Panggil berikutnya" });
	callB.createDiv({ cls: "mp-poli-call-s", text: W[0] ? `No. ${W[0].q} · ${ptOf(hub, W[0].pid)?.name ?? ""}` : "Antrean kosong" });
	callB.onclick = () => { if (W[0]) call(hub, W[0]); };
	const opt = el.createDiv("mp-poli-opt");
	const vb = opt.createEl("button", { cls: "mp-kl-pill" + (U.voice ? " is-on" : ""), text: U.voice ? "🔊 Suara panggilan" : "🔇 Suara mati" });
	vb.onclick = () => { U.voice = !U.voice; hub.renderPage(); };
	const fp = opt.createDiv("mp-kl-chips");
	for (const [k, l] of [["", "Semua poli"], ...Object.entries(POLI_NAME).map(([k2, v]) => [k2, v.replace("Poli ", "")])]) { const b = fp.createEl("button", { cls: "mp-kl-chip" + (U.filt === k ? " is-on" : ""), text: l }); b.onclick = () => { U.filt = k; hub.renderPage(); }; }
	const addB = el.createEl("button", { cls: "mp-igd-add is-green" + (U.adding ? " is-open" : ""), text: U.adding ? "✕ Tutup" : "＋ Daftarkan pasien" });
	addB.onclick = () => { U.adding = !U.adding; hub.renderPage(); };
	if (U.adding) {
		const f = el.createDiv("mp-igd-form");
		patientField(hub, f, U.f, () => { /* U */ });
		f.createDiv({ cls: "mp-igd-form-t", text: "Poli tujuan" });
		const pc = f.createDiv("mp-kl-chips");
		for (const [k, l] of Object.entries(POLI_NAME)) { const b = pc.createEl("button", { cls: "mp-kl-chip" + (U.poli === k ? " is-on" : ""), text: l }); b.onclick = () => { U.poli = k; pc.querySelectorAll(".mp-kl-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); }; }
		let cc = "";
		inp(f, "Keluhan utama", "", "mis. batuk 3 hari / kontrol HT", (x) => { cc = x; }, "mp-kl-grow");
		const b = f.createEl("button", { cls: "mp-kl-cta is-wide is-green", text: "Ambil nomor antrean" });
		b.onclick = () => {
			if (!U.f.name.trim() && !U.f.pid) { new Notice("Isi nama pasien"); return; }
			const pid = U.f.pid || newPatient(hub, { name: U.f.name, sex: U.f.sex, age: U.f.age, allergy: U.f.allergy, room: POLI_NAME[U.poli] }).id;
			const v = newVisit(hub, pid, "poli", { cc, poli: U.poli });
			play("coin"); new Notice(`🎫 Nomor antrean ${v.q} — ${ptOf(hub, pid)?.name}`);
			U.adding = false; U.f = { name: "", sex: "", age: "", allergy: "", pid: "" }; sv(hub); hub.renderPage();
		};
	}
	const dueN = kontrolList(hub).filter((x) => x.days === 0);
	if (dueN.length) { const n = el.createDiv("mp-poli-hint"); n.setText(`📅 ${dueN.length} pasien dijadwalkan kontrol hari ini`); n.onclick = () => go(hub, "kontrol"); }
	const live: [HTMLElement, Visit][] = [];
	if (P.length) { const c = sect(el, "🩺", "Sedang diperiksa"); for (const v of P) live.push([qcard(hub, c, v), v]); }
	const c2 = sect(el, "⏳", "Menunggu", W.length ? `${W.length} pasien · urut kedatangan` : "Tidak ada antrean");
	for (const v of W) live.push([qcard(hub, c2, v), v]);
	if (D.length) { const c3 = sect(el, "✅", "Selesai hari ini", `${D.length} pasien`); for (const v of D) qcard(hub, c3, v); }
	ticker(el, 30000, () => { for (const [c, v] of live) c.querySelector(".mp-poli-q-w")?.setText(dur(Date.now() - v.t)); });
	void s;
}
function qcard(hub: HubView, el: HTMLElement, v: Visit): HTMLElement {
	const pt = ptOf(hub, v.pid);
	const c = el.createDiv("mp-poli-q is-" + v.status);
	c.createDiv({ cls: "mp-poli-q-no", text: String(v.q ?? "–") });
	const tx = c.createDiv("mp-poli-q-tx");
	tx.createDiv({ cls: "mp-strong", text: pt?.name ?? "?" });
	tx.createDiv({ cls: "mp-kl-muted", text: [[pt?.sex, ageText(pt)].filter(Boolean).join(" "), POLI_NAME[v.poli ?? "umum"], v.cc].filter(Boolean).join(" · ") });
	if (pt?.allergy) tx.createDiv({ cls: "mp-igd-allergy is-sm", text: `⚠ ${pt.allergy}` });
	const r = c.createDiv("mp-poli-q-r");
	if (v.status === "tunggu") { r.createDiv({ cls: "mp-poli-q-w", text: dur(Date.now() - v.t) }); const b = r.createEl("button", { cls: "mp-kl-pill is-on", text: "Panggil" }); b.onclick = (e) => { e.stopPropagation(); call(hub, v); }; }
	else if (v.status === "periksa") { const b = r.createEl("button", { cls: "mp-kl-pill is-on", text: "Buka →" }); b.onclick = () => { ks(hub).selPoli = v.id; go(hub, "periksa"); }; }
	else { r.createDiv({ cls: "mp-kl-muted", text: v.dx[0]?.name ?? "selesai" }); }
	c.onclick = () => { if (v.status !== "tunggu") { ks(hub).selPoli = v.id; go(hub, "periksa"); } };
	return c;
}

// ================================================================== PERIKSA
function periksa(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const v = s.visits.find((x) => x.id === s.selPoli && x.unit === "poli"); if (v && v.status !== "selesai") ikutPasien(hub, v.pid, "v:" + v.id);
	if (!v) {
		const all = poliToday(hub).filter((x) => x.status !== "selesai");
		if (!all.length) { const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "🩺" }); e.createDiv({ text: "Belum ada pasien di antrean." }); btn(e, "Daftarkan pasien", "plus", () => { U.adding = true; go(hub, "antrean"); }, "primary"); return; }
		el.createDiv({ cls: "mp-kl-h", text: "Pilih pasien" });
		for (const x of all) qcard(hub, el, x);
		return;
	}
	if (U.done === v.id && v.status === "selesai") return doneSheet(hub, el, v);
	const pt = ptOf(hub, v.pid);
	const hero = el.createDiv("mp-poli-hero");
	hero.createDiv({ cls: "mp-poli-hero-no", text: String(v.q ?? "–") });
	const ht = hero.createDiv("mp-poli-hero-tx");
	ht.createDiv({ cls: "mp-igd-hero-n", text: pt?.name ?? "?" });
	ht.createDiv({ cls: "mp-igd-hero-m", text: `${[pt?.sex, ageText(pt)].filter(Boolean).map((x) => x + " · ").join("")}RM ${pt?.rm ?? "-"} · ${POLI_NAME[v.poli ?? "umum"]}` });
	if (pt?.allergy) ht.createDiv({ cls: "mp-igd-allergy", text: `⚠ Alergi: ${pt.allergy}` });
	if (v.status === "selesai") hero.createDiv({ cls: "mp-poli-badge", text: "✓ selesai" });
	history(hub, el, v);
	// keluhan template
	const kc = sect(el, "🗣️", "Keluhan utama", "Pilih template — ketuk chip sekali (+ ada), dua kali (− disangkal)");
	const cci = inp(kc, "", v.cc, "Keluhan utama & lama keluhan, mis. batuk 5 hari", (x) => { v.cc = x; sv(hub); }, "mp-kl-grow");
	void cci;
	const kg = kc.createDiv("mp-poli-kel");
	if (!v.kel) { const sug = keluhanDari(v.cc); if (sug) v.kel = sug.k; }
	for (const k of KELUHAN) { const b = kg.createEl("button", { cls: "mp-poli-kel-b" + (v.kel === k.k ? " is-on" : "") }); b.createSpan({ text: k.e }); b.createSpan({ text: k.t }); b.onclick = () => { v.kel = v.kel === k.k ? "" : k.k; sv(hub); hub.renderPage(); }; }
	const K = KELUHAN.find((k) => k.k === v.kel);
	v.sChips ??= []; v.oChips ??= [];
	if (K) {
		const sc = sect(el, "💬", `S — anamnesis terarah: ${K.t}`);
		tri(sc, K.s, v.sChips, () => { sv(hub); upd(); });
		const oc = sect(el, "🔍", "O — pemeriksaan fisik terarah");
		tri(oc, K.o, v.oChips, () => { sv(hub); upd(); });
		const dd = sect(el, "🧭", "Diagnosis banding", "Ketuk untuk jadikan diagnosis (ICD-10 otomatis)");
		const dg = dd.createDiv("mp-poli-ddx");
		for (const [n, h] of K.ddx) {
			const [idz, kd] = (DDX_KODE[n] ?? "").split("|"), dz = idz ? diseaseById(idz) : undefined, icd = kd ?? dz?.icd ?? "";
			const b = dg.createEl("button", { cls: "mp-poli-dd" + (v.dx.some((x) => x.name === n) ? " is-on" : "") });
			b.createDiv({ cls: "mp-strong", text: n }); b.createDiv({ cls: "mp-kl-muted", text: h + (icd ? ` · ${icd}` : "") });
			b.onclick = () => { if (!v.dx.some((x) => x.name === n)) v.dx.push({ name: n, icd, id: dz?.id }); else v.dx = v.dx.filter((x) => x.name !== n); sv(hub); hub.renderPage(); };
		}
		const rf = dd.createDiv("mp-poli-red"); rf.createSpan({ cls: "mp-strong", text: "🚩 Tanda bahaya: " }); rf.createSpan({ text: K.red.join(" · ") });
	}
	// TTV
	const tc = sect(el, "📈", "Tanda vital", v.vit.length ? `terakhir ${hm(v.vit[v.vit.length - 1].t)}: ${vitLine(v.vit[v.vit.length - 1])}` : "");
	if (v.vit.length) ewsChip(tc.querySelector(".mp-kl-sec-h") as HTMLElement, ewsOf(hub, v));
	vitForm(tc, ageYears(pt), (x: KVit) => { v.vit.push(x); logEv(v, `TTV: ${vitLine(x)}`); sv(hub); hub.renderPage(); }, { compact: true });
	// teks S/O tersusun
	const so = sect(el, "📝", "Catatan SOAP", "S & O tersusun otomatis dari chip; tambahkan bebas di bawahnya");
	const pv = so.createDiv("mp-poli-soap");
	const upd = () => { pv.empty(); const [S, O] = composeSO(v); const a = pv.createDiv(); a.createSpan({ cls: "mp-igd-sbar-k", text: "S" }); a.createSpan({ text: S || "—" }); const b = pv.createDiv(); b.createSpan({ cls: "mp-igd-sbar-k", text: "O" }); b.createSpan({ text: O || "—" }); };
	upd();
	const ta = (par: HTMLElement, label: string, key: "s" | "o" | "p", ph: string) => { const b = par.createDiv("mp-kl-in"); b.createEl("label", { text: label }); const x = b.createEl("textarea", { attr: { rows: "2", placeholder: ph } }); x.value = v[key] ?? ""; x.oninput = () => { v[key] = x.value; sv(hub); if (key !== "p") upd(); }; };
	ta(so, "Tambahan S", "s", "Riwayat penyakit dahulu, obat, keluarga, sosial …");
	ta(so, "Tambahan O", "o", "Pemeriksaan lain / hasil lab …");
	const ac = sect(el, "🏷️", "A — diagnosis (ICD-10)");
	dxPicker(ac, v.dx, () => { sv(hub); });
	btn(ac.createDiv("mp-kl-actions is-tight"), "🧭 Penalaran diagnosis banding (pakai chip S/O di atas)", "list-tree", () => ddxFromVisit(hub, v), "soft");
	const pc = sect(el, "💊", "P — terapi & resep");
	ta(pc, "Terapi / tindakan", "p", "Obat, tindakan, rujukan …");
	const rxT = rxTodayFor(hub, v.pid);
	if (rxT) { pc.createDiv({ cls: "mp-kl-sub", text: "Resep hari ini (dari Tulis Resep)" }); pc.createEl("pre", { cls: "mp-poli-rx", text: rxT }); }
	const pr = pc.createDiv("mp-kl-actions");
	btn(pr, rxT ? "Ubah resep" : "Tulis resep", "pill", () => rxFromVisit(hub, { pid: v.pid, name: pt?.name ?? "", age: ageText(pt), sex: (pt?.sex || "L") as "L" | "P", w: weightOf(hub, v) ? String(weightOf(hub, v)) : "", allergy: pt?.allergy ?? "", dx: v.dx }), "primary");
	btn(pr, "Jadikan pasien aktif", "user-check", () => { pakaiPasien(hub, v.pid, { vid: "v:" + v.id, diam: true }); new Notice(`👤 Pasien aktif: ${pt?.name ?? ""}`); hub.renderPage(); }, "soft");
	// edukasi & kontrol
	const ec = sect(el, "📣", "Edukasi & kontrol");
	const ed = ec.createEl("textarea", { cls: "mp-igd-edu", attr: { rows: "4", placeholder: "Edukasi pasien" } });
	ed.value = v.edu ?? ""; ed.oninput = () => { v.edu = ed.value; sv(hub); };
	const eb = ec.createDiv("mp-kl-actions is-tight");
	btn(eb, "Isi edukasi otomatis", "sparkles", () => { v.edu = eduFor(v.cc, v.dx.map((d) => d.name).join(" ")); ed.value = v.edu; sv(hub); }, "soft");
	const kr = ec.createDiv("mp-kl-ptf-r");
	const d = kr.createDiv("mp-kl-in"); d.createEl("label", { text: "Tanggal kontrol" });
	const di = d.createEl("input", { type: "date" }); di.value = v.ctrl ?? ""; di.onchange = () => { v.ctrl = di.value; sv(hub); };
	const sug = kontrolFor(v.dx.map((x) => x.name).join(" ") + " " + v.cc);
	const setC = (n: number, why: string) => { const x = new Date(Date.now() + n * 86400000); v.ctrl = isoDay(x); v.ctrlWhy = why; di.value = v.ctrl; sv(hub); };
	const kch = kr.createDiv("mp-kl-chips");
	if (sug) { const b = kch.createEl("button", { cls: "mp-kl-chip is-sug", text: `✨ ${sug[0]} hari` }); b.setAttr("title", sug[1]); b.onclick = () => setC(sug[0], sug[1]); }
	for (const [n, l] of [[3, "3 hari"], [7, "1 minggu"], [14, "2 minggu"], [30, "1 bulan"]] as const) { const b = kch.createEl("button", { cls: "mp-kl-chip", text: l }); b.onclick = () => setC(n, ""); }
	const x = kch.createEl("button", { cls: "mp-kl-chip", text: "Tanpa kontrol" }); x.onclick = () => { v.ctrl = ""; di.value = ""; sv(hub); };
	if (sug) ec.createDiv({ cls: "mp-kl-muted", text: `Saran: ${sug[1]}` });
	// selesai
	const fin = el.createEl("button", { cls: "mp-poli-fin", text: v.status === "selesai" ? "💾 Simpan ulang ke CPPT" : "✅ Selesai kunjungan" });
	fin.createDiv({ cls: "mp-poli-fin-s", text: "SOAP → CPPT · kontrol → pengingat · rekap ICD-10 terisi" });
	fin.onclick = () => {
		if (!v.dx.length) { new Notice("Isi minimal satu diagnosis dulu."); return; }
		const [S, O] = composeSO(v);
		const keepS = v.s, keepO = v.o;
		v.s = S; v.o = O;
		if (rxT && !(v.p ?? "").includes("R/")) v.p = [v.p, `Resep:\n${rxT}`].filter(Boolean).join("\n");
		v.status = "selesai"; v.doneAt = Date.now();
		toCppt(hub, v);
		v.s = keepS; v.o = keepO;
		logEv(v, `Selesai — ${v.dx.map((d) => d.name).join(", ")}`);
		U.done = v.id; play("achievement"); sv(hub); hub.renderPage();
	};
}
function composeSO(v: Visit): [string, string] {
	const pos = (a: string[] = []) => a.filter((x) => x.startsWith("+")).map((x) => x.slice(1));
	const neg = (a: string[] = []) => a.filter((x) => x.startsWith("-")).map((x) => x.slice(1).toLowerCase());
	const S = [v.cc && `Keluhan utama: ${v.cc}.`, pos(v.sChips).length && `Keluhan penyerta: ${pos(v.sChips).join(", ").toLowerCase()}.`, neg(v.sChips).length && `Disangkal: ${neg(v.sChips).join(", ")}.`, v.s].filter(Boolean).join(" ");
	const last = v.vit[v.vit.length - 1];
	const O = [last && `TTV: ${vitLine(last)}.`, pos(v.oChips).length && `Ditemukan: ${pos(v.oChips).join(", ")}.`, neg(v.oChips).length && `Tidak ditemukan: ${neg(v.oChips).join(", ")}.`, v.o].filter(Boolean).join(" ");
	return [S, O];
}
/** Chip tiga keadaan: kosong → (+) → (−) → kosong. */
function tri(el: HTMLElement, items: string[], st: string[], on: () => void) {
	const w = el.createDiv("mp-kl-chips");
	for (const t of items) {
		const b = w.createEl("button", { cls: "mp-kl-chip mp-poli-tri" });
		const paint = () => { const p = st.includes("+" + t), n = st.includes("-" + t); b.toggleClass("is-pos", p); b.toggleClass("is-neg", n); b.setText((p ? "＋ " : n ? "− " : "") + t); };
		paint();
		b.onclick = () => { const p = st.indexOf("+" + t), n = st.indexOf("-" + t); if (p >= 0) { st.splice(p, 1, "-" + t); } else if (n >= 0) st.splice(n, 1); else st.push("+" + t); paint(); on(); };
	}
}
/** Riwayat ringkas pasien lama (CPPT, kunjungan, resep). */
function history(hub: HubView, el: HTMLElement, v: Visit) {
	const pt = ptOf(hub, v.pid);
	const notes = cppt(hub).notes.filter((n) => n.pid === v.pid && n.id !== v.cpptId).sort((a, b) => b.t - a.t);
	const visits = ks(hub).visits.filter((x) => x.pid === v.pid && x.id !== v.id);
	if (!notes.length && !visits.length) { const n = el.createDiv("mp-poli-new"); n.setText("🆕 Pasien baru — belum ada riwayat"); return; }
	const c = sect(el, "📚", "Riwayat ringkas", `${notes.length} catatan · terakhir ${notes[0] ? new Date(notes[0].t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-"}`, "mp-poli-hist");
	const g = c.createDiv("mp-poli-hg");
	const dxc = new Map<string, number>();
	for (const n of notes) for (const d of n.dx ?? []) dxc.set(d.name, (dxc.get(d.name) ?? 0) + 1);
	const tile = (e: string, l: string, val: string, warn = false) => { const t = g.createDiv("mp-poli-ht" + (warn ? " is-warn" : "")); t.createDiv({ cls: "mp-poli-ht-l", text: `${e} ${l}` }); t.createDiv({ cls: "mp-poli-ht-v", text: val }); };
	tile("⚠", "Alergi", pt ? alergiTeks(pt).t.replace(/^Alergi:? ?/, "").replace(/^./, (c) => c.toUpperCase()) : "Belum ditanyakan", !!pt?.allergy);
	tile("🏷️", "Diagnosis tersering", [...dxc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, k]) => `${n}${k > 1 ? ` ×${k}` : ""}`).join(", ") || "-");
	const hist = rxs(hub).hist.filter((h) => h.pid === v.pid).slice(0, 4);
	const drugs = new Map<string, number>(); for (const h of hist) for (const l of h.lines) drugs.set(l.name, (drugs.get(l.name) ?? 0) + 1);
	tile("💊", "Obat (resep terakhir)", [...drugs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n]) => n).join(", ") || "-");
	if (notes[0]) tile("🕘", "Kunjungan terakhir", `${new Date(notes[0].t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} — ${(notes[0].a || notes[0].s).slice(0, 80)}`);
	const pts = (f: (n: typeof notes[number]) => number) => notes.map((n) => [n.t, f(n)] as [number, number]).filter((p) => isFinite(p[1]));
	const sys = pts((n) => n.vit?.td ? parseInt(n.vit.td, 10) : NaN);
	const gds = pts((n) => n.vit?.gds ? parseFloat(n.vit.gds.replace(",", ".")) : NaN);
	const bb = pts((n) => n.vit?.bb ? parseFloat(n.vit.bb.replace(",", ".")) : NaN);
	const ser = [sys.length > 1 && { name: "TD sistolik", color: "#7c3aed", pts: sys }, gds.length > 1 && { name: "GDS", color: "#e11d48", pts: gds }, bb.length > 1 && { name: "BB", color: "#0ea5e9", pts: bb }].filter(Boolean) as { name: string; color: string; pts: [number, number][] }[];
	if (ser.length) lineChart(c, ser, { h: 150, xFmt: (x) => new Date(x).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) });
	if (pt?.ctrl && pt.ctrl <= isoDay()) c.createDiv({ cls: "mp-poli-hint is-sm", text: `📅 Kunjungan ini sesuai jadwal kontrol (${new Date(pt.ctrl).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})` });
}
function doneSheet(hub: HubView, el: HTMLElement, v: Visit) {
	const pt = ptOf(hub, v.pid);
	const c = el.createDiv("mp-poli-done");
	c.createDiv({ cls: "mp-poli-done-e", text: "🎉" });
	c.createDiv({ cls: "mp-poli-done-t", text: `Kunjungan ${pt?.name ?? ""} selesai` });
	c.createDiv({ cls: "mp-kl-muted", text: `Masuk CPPT · ${v.dx.map((d) => d.name).join(", ")}${v.ctrl ? ` · kontrol ${new Date(v.ctrl).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}` : ""} · lama ${dur((v.doneAt ?? Date.now()) - (v.called ?? v.t))}` });
	const g = c.createDiv("mp-igd-docs");
	const doc = (e: string, t: string, on: () => void) => { const b = g.createEl("button", { cls: "mp-igd-doc" }); b.createSpan({ text: e }); b.createSpan({ text: t }); b.onclick = () => { on(); flash(b); }; };
	doc("🤒", "Surat sakit", () => openSurat(hub, "sakit", v.pid));
	doc("📨", "Surat rujukan", () => openSurat(hub, "rujukan", v.pid));
	doc("💬", "Edukasi WA", () => void shareWa(`Halo ${pt?.name ?? ""}, berikut ringkasan kunjungan ${POLI_NAME[v.poli ?? "umum"]} hari ini:\n\nDiagnosis: ${v.dx.map((d) => d.name).join(", ")}\n${rxTodayFor(hub, v.pid) ? "\nObat:\n" + rxTodayFor(hub, v.pid) + "\n" : ""}${v.edu ? "\n" + v.edu + "\n" : ""}${v.ctrl ? `\nKontrol: ${new Date(v.ctrl).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}` : ""}\n\nSemoga lekas sembuh 🙏`));
	doc("📋", "Salin ringkasan", () => void copy(visitSummary(hub, v)));
	doc("✏️", "Ubah catatan", () => { U.done = ""; hub.renderPage(); });
	const next = poliToday(hub).filter((x) => x.status === "tunggu").sort((a, b) => a.t - b.t)[0];
	const nb = c.createEl("button", { cls: "mp-poli-call", attr: { style: "margin-top:14px" } });
	nb.createDiv({ cls: "mp-poli-call-t", text: next ? "📣 Panggil berikutnya" : "Kembali ke antrean" });
	nb.createDiv({ cls: "mp-poli-call-s", text: next ? `No. ${next.q} · ${ptOf(hub, next.pid)?.name ?? ""}` : "Antrean kosong" });
	nb.onclick = () => { U.done = ""; if (next) call(hub, next); else go(hub, "antrean"); };
}

// ================================================================== KONTROL
interface KItem { pid: string; name: string; date: string; days: number; why: string }
function kontrolList(hub: HubView): KItem[] {
	const today = new Date(isoDay()).getTime();
	const out: KItem[] = [];
	for (const p of cppt(hub).patients) {
		if (!p.ctrl || p.done) continue;
		const t = new Date(p.ctrl).getTime(); if (!isFinite(t)) continue;
		const days = Math.round((t - today) / 86400000);
		if (days < -30 || days > 60) continue;
		const came = ks(hub).visits.some((v) => v.pid === p.id && v.t >= t - 3 * 86400000 && v.unit === "poli");
		if (came && days <= 0) continue;
		const last = ks(hub).visits.find((v) => v.pid === p.id && v.ctrl === p.ctrl);
		out.push({ pid: p.id, name: p.name, date: p.ctrl, days, why: last ? (last.ctrlWhy || last.dx.map((d) => d.name).join(", ")) : "" });
	}
	return out.sort((a, b) => a.days - b.days);
}
function kontrol(hub: HubView, el: HTMLElement) {
	const L = kontrolList(hub);
	const groups: [string, string, KItem[]][] = [["⚠️", "Terlambat kontrol", L.filter((x) => x.days < 0)], ["📍", "Hari ini", L.filter((x) => x.days === 0)], ["🗓️", "Mendatang (≤ 60 hari)", L.filter((x) => x.days > 0)]];
	const kp = el.createDiv("mp-kl-kpis");
	for (const [e, l, a] of groups) { const k = kp.createDiv("mp-kl-kpi"); k.style.setProperty("--kc", e === "⚠️" ? "#dc2626" : e === "📍" ? "#16a34a" : "#0ea5e9"); k.createDiv({ cls: "mp-kl-kpi-e", text: e }); k.createDiv({ cls: "mp-kl-kpi-v", text: String(a.length) }); k.createDiv({ cls: "mp-kl-kpi-l", text: l }); }
	if (!L.length) { const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "📅" }); e.createDiv({ text: "Belum ada jadwal kontrol." }); e.createDiv({ cls: "mp-kl-muted", text: "Tanggal kontrol diisi saat menyelesaikan kunjungan Poli/IGD (ada saran otomatis dari diagnosis)." }); }
	for (const [e, l, a] of groups) {
		if (!a.length) continue;
		const c = sect(el, e, l, `${a.length} pasien`);
		for (const x of a) {
			const r = c.createDiv("mp-poli-k" + (x.days < 0 ? " is-late" : x.days === 0 ? " is-today" : ""));
			const d = r.createDiv("mp-poli-k-d"); const dt = new Date(x.date); d.createDiv({ cls: "mp-poli-k-dd", text: String(dt.getDate()) }); d.createDiv({ cls: "mp-poli-k-mm", text: dt.toLocaleDateString("id-ID", { month: "short" }) });
			const tx = r.createDiv("mp-poli-q-tx"); tx.createDiv({ cls: "mp-strong", text: x.name }); tx.createDiv({ cls: "mp-kl-muted", text: (x.days < 0 ? `terlambat ${-x.days} hari` : x.days === 0 ? "hari ini" : `${x.days} hari lagi`) + (x.why ? ` · ${x.why}` : "") });
			const a2 = r.createDiv("mp-kl-actions is-tight");
			btn(a2, "Datang", "log-in", () => { newVisit(hub, x.pid, "poli", { cc: `Kontrol${x.why ? " " + x.why : ""}`, poli: "umum" }); play("coin"); new Notice(`🎫 ${x.name} masuk antrean`); sv(hub); go(hub, "antrean"); }, "primary");
			btn(a2, "WA", "message-circle", () => void shareWa(`Halo ${x.name}, ini pengingat dari klinik 🙏\nJadwal kontrol Anda: ${dt.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}${x.why ? ` (${x.why})` : ""}.\nMohon membawa obat yang sedang diminum & buku kontrol. Terima kasih.`), "soft");
			btn(a2, "+7 hari", "calendar-plus", () => { const p = ptOf(hub, x.pid); if (p) { p.ctrl = isoDay(new Date(new Date(x.date).getTime() + 7 * 86400000)); sv(hub); hub.renderPage(); } }, "ghost");
		}
	}
	const ref = sect(el, "📖", "Acuan interval kontrol");
	for (const [, d, w] of KONTROL) ref.createDiv({ cls: "mp-poli-ref", text: `${d} hari — ${w}` });
}

// ================================================================== POLI KHUSUS
function khusus(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const nav = el.createDiv("mp-igd-subnav");
	for (const [k, e, l] of [["anc", "🤰", "KIA / ANC"], ["anak", "👶", "Anak"], ["lansia", "🧓", "Lansia"], ["kb", "💞", "KB"]] as const) { const b = nav.createEl("button", { cls: "mp-igd-sub" + (s.khusus === k ? " is-on" : "") }); b.createSpan({ text: e }); b.createSpan({ text: l }); b.onclick = () => { s.khusus = k; sv(hub); hub.renderPage(); }; }
	({ anc, anak, lansia, kb } as Record<string, (h: HubView, e: HTMLElement) => void>)[s.khusus]?.(hub, el);
}
function anc(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const c = sect(el, "📆", "Usia kehamilan & HPL", "Rumus Naegele (HPHT + 280 hari)");
	const r = c.createDiv("mp-kl-ptf-r");
	const d = r.createDiv("mp-kl-in"); d.createEl("label", { text: "HPHT" });
	const di = d.createEl("input", { type: "date" }); di.value = s.anc.hpht; di.onchange = () => { s.anc.hpht = di.value; sv(hub); hub.renderPage(); };
	if (!s.anc.hpht) { c.createDiv({ cls: "mp-kl-muted", text: "Masukkan hari pertama haid terakhir." }); return; }
	const h = new Date(s.anc.hpht).getTime(); const days = Math.floor((Date.now() - h) / 86400000);
	const w = Math.floor(days / 7), dd = days % 7; const hpl = new Date(h + 280 * 86400000);
	const tm = w < 14 ? 1 : w < 28 ? 2 : 3;
	const g = c.createDiv("mp-poli-anc");
	ring(g, Math.min(1, days / 280), "#db2777", `${w}+${dd}`, "minggu", 96);
	const tx = g.createDiv();
	tx.createDiv({ cls: "mp-poli-big", text: `HPL ${hpl.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` });
	tx.createDiv({ text: `Trimester ${tm} · ${w >= 37 ? "aterm" : `${Math.max(0, Math.ceil((280 - days) / 7))} minggu lagi`}` });
	if (w >= 20 && w <= 36) tx.createDiv({ cls: "mp-kl-muted", text: `TFU harapan ≈ ${w} cm (± 2 cm) — McDonald` });
	else if (w >= 12 && w < 20) tx.createDiv({ cls: "mp-kl-muted", text: w < 16 ? "TFU: 3 jari di atas simfisis" : "TFU: pertengahan simfisis–pusat" });
	const k = sect(el, "🗓️", "Jadwal ANC minimal 6× (2 dengan dokter)");
	for (const x of ANC_K) {
		const st = w > x.w[1] ? "past" : w >= x.w[0] ? "now" : "next";
		const rr = k.createDiv("mp-poli-ancr is-" + st);
		rr.createSpan({ cls: "mp-poli-anck", text: x.k }); const t = rr.createDiv(); t.createDiv({ cls: "mp-strong", text: `UK ${x.w[0]}–${x.w[1]} mgg${st === "now" ? " · SEKARANG" : ""}` }); t.createDiv({ cls: "mp-kl-muted", text: x.t });
	}
	const b = sect(el, "🚩", "Tanda bahaya kehamilan (edukasi buku KIA)");
	chips(b, ANC_DANGER, [], () => { /* informatif */ });
	btn(b.createDiv("mp-kl-actions"), "Kirim tanda bahaya via WA", "send", () => void shareWa(`Tanda bahaya kehamilan — segera ke faskes bila:\n${ANC_DANGER.map((x) => "• " + x).join("\n")}\n\nHPL: ${hpl.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · Minum tablet tambah darah setiap hari.`), "soft");
}
function anak(hub: HubView, el: HTMLElement) {
	const c = sect(el, "👶", "Usia anak", "Imunisasi, KPSP, vitamin A, obat cacing yang jatuh tempo");
	const r = c.createDiv("mp-kl-ptf-r");
	inp(r, "Usia (bulan)", U.imunAge, "mis. 9", (x) => { U.imunAge = x; }, "mp-kl-w110", "num");
	const b = r.createEl("button", { cls: "mp-kl-cta", text: "Cek" }); b.onclick = () => hub.renderPage();
	const m = parseFloat(U.imunAge.replace(",", "."));
	if (!(m >= 0)) { c.createDiv({ cls: "mp-kl-muted", text: "Isi usia dalam bulan." }); }
	else {
		const im = sect(el, "💉", "Imunisasi (Kemenkes 2024)");
		for (const [age, t] of IMUN) { const st = age < m - 0.5 ? "past" : Math.abs(age - m) <= 0.5 ? "now" : "next"; if (age > m + 12) continue; const x = im.createDiv("mp-poli-ancr is-" + st); x.createSpan({ cls: "mp-poli-anck", text: age < 12 ? `${age} bln` : `${Math.round(age / 12 * 10) / 10} th` }); x.createDiv({ text: t + (st === "now" ? " — JADWAL SEKARANG" : st === "past" ? " (pastikan sudah)" : "") }); }
		const kp = KPSP_AGES.filter((a) => a <= m).pop();
		const o = sect(el, "🧩", "Tumbuh kembang & suplemen");
		o.createDiv({ text: kp ? `KPSP: gunakan formulir usia ${kp} bulan${m - kp > 2 ? " (lakukan tiap 3–6 bulan)" : ""}` : "KPSP mulai usia 3 bulan" });
		o.createDiv({ text: m >= 6 && m < 12 ? "Vitamin A biru 100.000 IU (Februari/Agustus)" : m >= 12 && m < 60 ? "Vitamin A merah 200.000 IU tiap Februari & Agustus" : "Vitamin A: belum/tidak dijadwalkan" });
		o.createDiv({ text: m >= 12 ? "Obat cacing: albendazol " + (m < 24 ? "200 mg" : "400 mg") + " tiap 6 bulan" : "Obat cacing mulai usia 1 tahun" });
		o.createDiv({ text: m < 6 ? "ASI eksklusif" : m < 24 ? "ASI + MPASI sesuai usia (cek tab gizi)" : "Gizi seimbang, pantau BB/TB tiap bulan di posyandu" });
		const a = o.createDiv("mp-kl-actions");
		btn(a, "Grafik pertumbuhan WHO", "chart-line", () => hub.navigate("mpediatri"), "soft");
		btn(a, "MTBS/MTBM", "baby", () => hub.navigate("mmtbs"), "soft");
	}
}
function lansia(hub: HubView, el: HTMLElement) {
	const mc = sect(el, "🧠", "Mini-Cog (skrining kognitif)", "Ingat 3 kata + gambar jam");
	const r1 = mc.createDiv("mp-kl-ptf-r");
	r1.createSpan({ text: "Kata diingat:" });
	const s1 = r1.createDiv("mp-kl-seg"); for (const n of [0, 1, 2, 3]) { const b = s1.createEl("button", { cls: "mp-kl-seg-b" + (U.mc[0] === n ? " is-on" : ""), text: String(n) }); b.onclick = () => { U.mc[0] = n; hub.renderPage(); }; }
	r1.createSpan({ text: "Jam:" });
	const s2 = r1.createDiv("mp-kl-seg"); for (const [n, l] of [[0, "Salah"], [2, "Benar"]] as const) { const b = s2.createEl("button", { cls: "mp-kl-seg-b" + (U.mc[1] === n ? " is-on" : ""), text: l }); b.onclick = () => { U.mc[1] = n; hub.renderPage(); }; }
	const mt = U.mc[0] + U.mc[1]; if (U.mc.some((x) => x < 0)) mc.createDiv({ cls: "mp-poli-res", text: "Pilih jumlah kata dan hasil gambar jam dulu." }); else
	mc.createDiv({ cls: "mp-poli-res is-" + (mt < 3 ? "red" : "green"), text: `Skor ${mt}/5 — ${mt < 3 ? "kemungkinan gangguan kognitif → evaluasi lanjut (MMSE/MoCA), rujuk" : "kemungkinan normal"}` });
	const tg = sect(el, "🚶", "Timed Up & Go (risiko jatuh)", "Bangun dari kursi, jalan 3 m, kembali duduk");
	const r2 = tg.createDiv("mp-kl-ptf-r");
	inp(r2, "Waktu (detik)", U.tug, "mis. 10", (x) => { U.tug = x; }, "mp-kl-w110", "num");
	const bb = r2.createEl("button", { cls: "mp-kl-cta", text: "Nilai" }); bb.onclick = () => hub.renderPage();
	const t = parseFloat(U.tug.replace(",", "."));
	if (t > 0) tg.createDiv({ cls: "mp-poli-res is-" + (t >= 12 ? "red" : "green"), text: t >= 12 ? `${t} detik — RISIKO JATUH tinggi: latihan keseimbangan, cek obat sedatif/antihipertensi, rumah aman` : `${t} detik — mobilitas baik` });
	const ba = sect(el, "🛁", "Indeks Barthel (kemandirian ADL)");
	let tot = 0;
	for (const [l, opts] of BARTHEL) {
		const row = ba.createDiv("mp-poli-bar"); row.createDiv({ cls: "mp-strong", text: l });
		const sg = row.createDiv("mp-kl-chips");
		for (const [n, t2] of opts) { const b = sg.createEl("button", { cls: "mp-kl-chip" + (U.barthel[l] === n ? " is-on" : ""), text: `${t2} (${n})` }); b.onclick = () => { U.barthel[l] = n; hub.renderPage(); }; }
		tot += U.barthel[l] ?? 0;
	}
	const nAns = Object.keys(U.barthel).length;
	const [kt, tn] = barthelCat(tot); if (nAns < BARTHEL.length) ba.createDiv({ cls: "mp-poli-res", text: nAns ? `${nAns} dari ${BARTHEL.length} kegiatan dinilai, skor sementara ${tot}.` : "Nilai sepuluh kegiatan untuk mendapatkan skor." }); else ba.createDiv({ cls: "mp-poli-res is-" + tn, text: `Total ${tot}/100 — ${kt.toLowerCase()}` });
	btn(ba.createDiv("mp-kl-actions"), "Buka geriatri lengkap", "arrow-right", () => hub.navigate("mgeriatri"), "soft");
}
function kb(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const c = sect(el, "💞", "Pilih metode KB", "Centang kondisi klien — kelayakan mengikuti WHO MEC (disederhanakan)");
	chips(c, KB_COND, U.kbc, (t) => { U.kbc = U.kbc.includes(t) ? U.kbc.filter((x) => x !== t) : [...U.kbc, t]; hub.renderPage(); });
	const g = el.createDiv("mp-poli-kbg");
	const pref = (k: string) => (U.kbc.includes("Tidak ingin anak lagi") && ["mow", "iud", "implan"].includes(k)) || (U.kbc.includes("Ingin hamil < 1 tahun lagi") && ["pil", "kondom", "s1", "pp"].includes(k)) || ((U.kbc.includes("Menyusui < 6 minggu") || U.kbc.includes("Menyusui 6 mgg–6 bln")) && ["pp", "implan", "iud", "s3"].includes(k));
	const rank = KB_M.map((m) => { const bad = m.bad.filter((x) => U.kbc.includes(x)); const warn = m.warn.filter((x) => U.kbc.includes(x)); return { m, bad, warn, sc: (bad.length ? 0 : warn.length ? 1 : 2) + (pref(m.k) ? 0.5 : 0) }; }).sort((a, b) => b.sc - a.sc);
	for (const x of rank) {
		const k = g.createDiv("mp-poli-kb is-" + (x.bad.length ? "red" : x.warn.length ? "amber" : "green") + (pref(x.m.k) && !x.bad.length ? " is-pref" : ""));
		k.createDiv({ cls: "mp-poli-kb-e", text: x.m.e });
		k.createDiv({ cls: "mp-strong", text: x.m.t });
		k.createDiv({ cls: "mp-poli-kb-s", text: x.bad.length ? "Tidak dianjurkan" : x.warn.length ? "Hati-hati" : pref(x.m.k) ? "⭐ Sangat cocok" : "Boleh" });
		k.createDiv({ cls: "mp-kl-muted", text: `Efektivitas ${x.m.eff} · ${x.m.note}` });
		if (x.bad.length || x.warn.length) k.createDiv({ cls: "mp-poli-kb-w", text: [...x.bad, ...x.warn].join(", ") });
	}
	const j = sect(el, "📅", "Jadwal suntik ulang");
	const r = j.createDiv("mp-kl-ptf-r");
	const d = r.createDiv("mp-kl-in"); d.createEl("label", { text: "Suntik terakhir" });
	const di = d.createEl("input", { type: "date" }); di.value = s.kb.last; di.onchange = () => { s.kb.last = di.value; sv(hub); hub.renderPage(); };
	const sg = r.createDiv("mp-kl-seg"); for (const [k2, l] of [["1", "1 bulan"], ["3", "3 bulan"]] as const) { const b = sg.createEl("button", { cls: "mp-kl-seg-b" + (s.kb.kind === k2 ? " is-on" : ""), text: l }); b.onclick = () => { s.kb.kind = k2; sv(hub); hub.renderPage(); }; }
	if (s.kb.last) {
		const t0 = new Date(s.kb.last).getTime();
		const [due, late] = s.kb.kind === "1" ? [28, 35] : [84, 112];
		const fmt = (n: number) => new Date(t0 + n * 86400000).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "long" });
		j.createDiv({ cls: "mp-poli-big", text: `Suntik ulang: ${fmt(due)}` });
		j.createDiv({ cls: "mp-kl-muted", text: s.kb.kind === "1" ? `Batas toleransi ±7 hari: ${fmt(21)} – ${fmt(late)}` : `Boleh 2 minggu lebih awal; terlambat hingga ${fmt(late)} (4 minggu) masih boleh tanpa tes kehamilan` });
	}
}

// ================================================================== SKRINING
function skrining(hub: HubView, el: HTMLElement) {
	const s = ks(hub); const k = s.skr;
	const c = sect(el, "👤", "Profil klien", "Hasil langsung berubah saat diubah");
	const r = c.createDiv("mp-kl-ptf-r");
	const ai = inp(r, "Usia (tahun)", String(k.age), "45", (x) => { const n = parseFloat(x); if (n >= 0) { k.age = n; sv(hub); draw(); } }, "mp-kl-w110", "num"); void ai;
	const sx = r.createDiv("mp-kl-sex");
	for (const [v, l] of [["L", "♂ Laki-laki"], ["P", "♀ Perempuan"]] as const) { const b = sx.createEl("button", { cls: "mp-kl-pill" + (k.sex === v ? " is-on" : ""), text: l }); b.onclick = () => { k.sex = v; sv(hub); sx.querySelectorAll(".mp-kl-pill").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; }
	c.createDiv({ cls: "mp-kl-sub", text: "Faktor risiko" });
	chips(c, FLAGS, k.flags, (t) => { k.flags = k.flags.includes(t) ? k.flags.filter((x) => x !== t) : [...k.flags, t]; sv(hub); draw(); });
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		const list = SKRINING.filter((x) => x.ok(k.age, k.sex, k.flags));
		const h = sect(out, "✅", `${list.length} skrining dianjurkan`, `${k.sex === "L" ? "Laki-laki" : "Perempuan"} ${k.age} th${k.flags.length ? " · " + k.flags.length + " faktor risiko" : ""}`);
		for (const x of list) {
			const rr = h.createDiv("mp-poli-skr" + (x.tone ? " is-" + x.tone : ""));
			rr.createDiv({ cls: "mp-poli-skr-e", text: x.e });
			const t = rr.createDiv(); t.createDiv({ cls: "mp-strong", text: x.t }); t.createDiv({ cls: "mp-kl-muted", text: `${x.when} · ${x.how}` });
		}
		btn(h.createDiv("mp-kl-actions"), "Salin daftar skrining", "copy", () => void copy(`Skrining dianjurkan (${k.sex} ${k.age} th):\n` + list.map((x) => `• ${x.t} — ${x.when}`).join("\n")), "soft");
		if (k.age >= 12) {
			const p = sect(out, "🧠", "PHQ-2 (depresi) — 2 minggu terakhir");
			const Q = ["Kurang minat atau senang melakukan sesuatu", "Merasa sedih, murung, atau putus asa"];
			const lv = ["Tidak sama sekali", "Beberapa hari", "> separuh hari", "Hampir setiap hari"];
			Q.forEach((q, i) => { const row = p.createDiv("mp-poli-bar"); row.createDiv({ cls: "mp-strong", text: q }); chips(row, lv, (t) => lv.indexOf(t) === k.phq[i], (t) => { k.phq[i] = lv.indexOf(t); sv(hub); draw(); }); });
			const sc = k.phq[0] + k.phq[1];
			p.createDiv({ cls: "mp-poli-res is-" + (sc >= 3 ? "red" : "green"), text: `Skor ${sc}/6 — ${sc >= 3 ? "positif: lanjut PHQ-9, tanyakan ide bunuh diri, pertimbangkan konseling/rujuk" : "negatif"}` });
		}
	};
	draw();
	void isToday;
}
