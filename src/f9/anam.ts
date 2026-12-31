/** Fitur 03 — asisten anamnesis: pertanyaan bercabang per keluhan, sebagai wawancara terpandu atau daftar periksa. Jawaban tidak pernah diisi otomatis. */
import { keCppt } from "../ct/simpan";
import { btn, chip, copy, empty, ib, icon, judul, pane, ring, seg, simpan, ubin, type HubView } from "./dasar";
import { KELUHAN, UMUM, type Keluhan, type Tanya } from "./data/anamnesis";
import { setTab } from "./galeri";
import { setTemu, type Kasus } from "./kasus";
const YA = ["Ya", "Tidak", "Tidak tahu"], S: { fokus: string; saring: string; edit: string } = { fokus: "", saring: "semua", edit: "" };
export const semuaTanya = (K: Keluhan): Tanya[] => [...K.L, ...UMUM];
const tampil = (q: Tanya, J: Record<string, string>) => { if (!q.jika) return true; const v = J[q.jika[0]] ?? ""; return q.jika[2] ? v.toLowerCase().includes(q.jika[1].toLowerCase()) : v.split("; ").includes(q.jika[1]); };
const gawat = (q: Tanya, v: string) => !!v && (q.tp === "y" ? q.bahaya && v === (q.balik ? "Tidak" : "Ya") : v.split("; ").some((x) => q.buruk.includes(x)));
const pernyataan = (q: string) => { const t = q.replace(/\?.*$/, "").trim(); return t[0].toLowerCase() + t.slice(1); };
/** Ringkasan apa adanya dari jawaban pengguna, dikelompokkan per bab. */
export function ringkasAnam(k: Kasus): string[] {
	const K = KELUHAN.find((x) => x.id === k.kel), J = K && k.j[K.id]; if (!K || !J) return []; if (J._teks) return J._teks.split("\n").filter(Boolean); const B = new Map<string, { ya: string[]; tdk: string[]; lain: string[] }>();
	for (const q of semuaTanya(K)) { const v = J[q.id]; if (!v || !tampil(q, J)) continue; const b = B.get(q.bab) ?? { ya: [], tdk: [], lain: [] }; B.set(q.bab, b); if (q.tp === "y") (v === "Ya" ? b.ya : v === "Tidak" ? b.tdk : b.lain).push(v === "Tidak tahu" ? `${pernyataan(q.q)}: tidak tahu` : pernyataan(q.q)); else b.lain.push(`${pernyataan(q.q)}: ${q.tp === "t" || q.tp === "n" ? v : v.toLowerCase()}`); }
	return [...B].map(([bab, b]) => `${bab}: ${[b.lain.join("; "), b.ya.length && `ya: ${b.ya.join("; ")}`, b.tdk.length && `tidak: ${b.tdk.join("; ")}`].filter(Boolean).join(". ")}.`);
}
export function renderAnam(hub: HubView, el: HTMLElement, k: Kasus, ubah?: () => void) {
	const K = KELUHAN.find((x) => x.id === k.kel); if (!K) { judul(el, "Pilih keluhan utama", "Pertanyaan lanjutannya menyesuaikan jawaban"); const g = el.createDiv("mp-9-kisi"); g.style.setProperty("--min", "170px"); for (const x of KELUHAN) ubin(g, { ikon: x.i, t: x.t, on: () => { k.kel = x.id; S.fokus = ""; if (!k.cc) k.cc = x.t; simpan(hub); hub.renderPage(); }, s: `${x.L.length} pertanyaan` }); return; }
	const J = (k.j[K.id] ??= {}), lewat = (k.lewat[K.id] ??= []), Q = () => semuaTanya(K).filter((q) => tampil(q, J)), w = el.createDiv("mp-9-dua is-kanan mp-9-an"), kiri = w.createDiv(), kanan = w.createDiv("mp-9-tumpuk");
	const jawab = (q: Tanya, v: string) => { if (v) J[q.id] = v; else delete J[q.id]; const i = lewat.indexOf(q.id); if (i >= 0) lewat.splice(i, 1); if (q.sym) { if (q.tp === "y") { if (!v) setTemu(hub, k, q.sym, null); else setTemu(hub, k, q.sym, v === "Ya" ? "ada" : v === "Tidak" ? "tidak" : "tahu"); } else if (gawat(q, v)) setTemu(hub, k, q.sym, "ada"); } simpan(hub); ubah?.(); };
	const h = kiri.createDiv("mp-9-an-h"), hi = h.createDiv("t"); hi.createEl("h3", { text: K.t }); const prog = h.createDiv("p"); const ha = h.createDiv("r"); seg(ha, [["p", "Terpandu", "messages-square"], ["d", "Daftar periksa", "list-checks"]] as ["p" | "d", string, string][], k.mode, (m) => { k.mode = m; simpan(hub); badan(); }, "Cara pengisian"); ib(ha, "repeat", "Ganti keluhan", () => { k.kel = ""; simpan(hub); hub.renderPage(); });
	const isi = kiri.createDiv();
	const kemajuan = () => { prog.empty(); const L = Q(), W = L.filter((q) => q.wajib), a = W.filter((q) => J[q.id]).length, b = L.filter((q) => J[q.id]).length; ring(prog, W.length ? a / W.length : 0, { size: 46, w: 6, big: `${a}/${W.length}`, tone: a === W.length ? "green" : "blue", label: "Pertanyaan wajib" }); const t = prog.createDiv("k"); t.createSpan({ text: `${W.length - a} wajib tersisa` }); t.createSpan({ text: `${b} dari ${L.length} dijawab` }); };
	const badan = () => { isi.empty(); kemajuan(); if (k.mode === "p") pandu(); else daftar(); sisi(); };
	// ---- masukan satu pertanyaan
	const masukan = (h2: HTMLElement, q: Tanya, selesai: () => void) => {
		const v = J[q.id] ?? ""; if (q.tp === "y" || q.tp === "o") { const c = h2.createDiv("mp-9-jw" + (q.tp === "y" ? " is-y" : "")); for (const x of q.tp === "y" ? YA : q.o) { const b = c.createEl("button", { text: x, cls: v === x ? "is-on" : "", attr: { type: "button", "aria-pressed": String(v === x) } }); b.onclick = () => { jawab(q, v === x ? "" : x); selesai(); }; } }
		else if (q.tp === "m") { const P = v.split("; ").filter(Boolean), c = h2.createDiv("mp-9-chips"); for (const x of q.o) chip(c, x, P.includes(x), () => { const kos = /^tidak (ada|menjalar)/i.test(x), n = P.includes(x) ? P.filter((y) => y !== x) : kos ? [x] : [...P.filter((y) => !/^tidak (ada|menjalar)/i.test(y)), x]; jawab(q, n.join("; ")); selesai(); }); }
		else { const f = h2.createDiv("mp-9-tx"), i = q.tp === "t" ? f.createEl("textarea", { attr: { rows: "2", placeholder: "Tulis jawaban pasien" } }) : f.createEl("input", { type: "text", attr: { inputmode: "decimal", placeholder: "Angka" } }); i.value = v; i.setAttr("aria-label", q.q); i.onchange = () => { jawab(q, i.value.trim()); kemajuan(); sisi(); }; return i; } return null;
	};
	// ---- mode wawancara
	const pandu = () => {
		const L = Q(), sudah = L.filter((q) => J[q.id]), kini = (S.edit && L.find((q) => q.id === S.edit)) || L.find((q) => !J[q.id] && !lewat.includes(q.id)), a = isi.createDiv("mp-9-cp"); let bab = "";
		for (const q of L) { if (q === kini) continue; if (!J[q.id] && !lewat.includes(q.id)) continue; if (q.bab !== bab) { bab = q.bab; a.createDiv({ cls: "bab", text: bab }); } const r = a.createDiv("r"); r.createDiv({ cls: "q", text: q.q }); const b = r.createEl("button", { cls: "a" + (J[q.id] ? gawat(q, J[q.id]) ? " is-bh" : "" : " is-lw"), attr: { type: "button", title: "Ubah jawaban" } }); if (gawat(q, J[q.id] ?? "")) icon(b, "triangle-alert", 14); b.createSpan({ text: J[q.id] || "Dilewati" }); b.onclick = () => { S.edit = q.id; badan(); }; }
		if (!kini) { const d = a.createDiv("selesai"); icon(d, "check", 20); d.createDiv({ text: lewat.length ? `Selesai. ${lewat.length} pertanyaan dilewati; ketuk untuk menjawabnya.` : "Semua pertanyaan sudah dijawab. Periksa ringkasannya sebelum dipakai." }); return; }
		if (kini.bab !== bab && !S.edit) a.createDiv({ cls: "bab", text: kini.bab }); const c = isi.createDiv("mp-9-ck" + (kini.bahaya ? " is-bh" : "")); const t = c.createDiv("t"); if (kini.bahaya) { const x = t.createSpan("bh"); icon(x, "siren", 13); x.createSpan({ text: "Tanda bahaya" }); } else t.createSpan({ cls: "w", text: kini.wajib ? "Wajib ditanyakan" : "Bila perlu" }); c.createDiv({ cls: "q", text: kini.q }); if (kini.why) c.createDiv({ cls: "y", text: kini.why });
		const lanjut = () => { S.edit = ""; badan(); window.setTimeout(() => isi.querySelector(".mp-9-ck, .selesai")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 30); }, i = masukan(c, kini, () => { if (kini.tp !== "m") lanjut(); else badan(); }), f = c.createDiv("f"); if (kini.tp === "t" || kini.tp === "n" || kini.tp === "m") btn(f, "Lanjut", "arrow-right", () => { if (i) jawab(kini, i.value.trim()); if (!J[kini.id] && !lewat.includes(kini.id)) lewat.push(kini.id); lanjut(); }, "primary", { sm: true });
		btn(f, "Lewati", "skip-forward", () => { if (!lewat.includes(kini.id)) lewat.push(kini.id); lanjut(); }, "ghost", { sm: true }); const p = L.indexOf(kini); if (p > 0) btn(f, "Kembali", "arrow-left", () => { S.edit = L[p - 1].id; badan(); }, "ghost", { sm: true }); if (sudah.length && i && kini.tp === "n") i.focus({ preventScroll: true });
	};
	// ---- mode daftar periksa
	const daftar = () => {
		const c = isi.createDiv("mp-9-chips is-gulir"), L = Q(), F: [string, string, (q: Tanya) => boolean][] = [["semua", "Semua", () => true], ["wajib", "Wajib", (q) => q.wajib], ["kosong", "Belum dijawab", (q) => !J[q.id]], ["bahaya", "Tanda bahaya", (q) => q.bahaya || q.buruk.length > 0]]; for (const [id, t, f] of F) chip(c, `${t} ${L.filter(f).length}`, S.saring === id, () => { S.saring = id; badan(); });
		const f = F.find((x) => x[0] === S.saring)![2]; let bab = "", g: HTMLElement | null = null; const X = L.filter(f); if (!X.length) empty(isi, "check", "Tidak ada yang tersisa", "Semua pertanyaan pada saringan ini sudah dijawab.");
		for (const q of X) { if (q.bab !== bab) { bab = q.bab; g = isi.createDiv("mp-9-dp"); g.createEl("h4", { text: bab }); } const r = g!.createDiv("r" + (J[q.id] ? gawat(q, J[q.id]) ? " is-bh" : " is-ok" : "") + (q.jika ? " is-anak" : "")); const t = r.createDiv("q"); t.createSpan({ text: q.q }); if (q.wajib && !J[q.id]) t.createSpan({ cls: "w", text: "wajib" }); masukan(r, q, badan); }
	};
	// ---- ringkasan
	const sisi = () => {
		kanan.empty(); const bh = Q().filter((q) => gawat(q, J[q.id] ?? "")); if (bh.length) { const p = pane(kanan, { title: `${bh.length} tanda bahaya`, icon: "siren", tone: "red" }); for (const q of bh) p.createDiv({ cls: "mp-9-bl", text: `${q.q.replace(/\?.*$/, "")}: ${J[q.id].toLowerCase()}` }); btn(p.createDiv("mp-acts"), "Lanjut menilai tanda bahaya", "arrow-right", () => { k.bhk = bh.length && K.bh[0] === "ABC" ? "A" : K.bh[0]; pindah(hub, "bahaya"); }, "soft", { sm: true }); }
		const R = ringkasAnam(k), p = pane(kanan, { title: "Ringkasan anamnesis", icon: "file-text", sub: J._teks ? "Sudah Anda sunting" : "Disusun dari jawaban; bisa disunting" }); if (!R.length) { p.createDiv({ cls: "mp-9-kos", text: "Belum ada jawaban." }); return; }
		const t = p.createEl("textarea", { cls: "mp-9-rk", attr: { rows: String(Math.min(18, 3 + R.join("\n").length / 38 | 0)), "aria-label": "Ringkasan anamnesis" } }); t.value = (J._teks ? "" : k.cc ? `Keluhan utama: ${k.cc}.\n` : "") + R.join("\n"); t.onchange = () => { J._teks = t.value.trim(); simpan(hub); sisi(); }; const f = p.createDiv("mp-acts");
		btn(f, "Jadikan S di CPPT", "clipboard-plus", () => void keCppt(hub, t.value, { pid: k.pid, judul: "Anamnesis" }), "primary", { sm: true }); btn(f, "Salin", "copy", () => copy(t.value, "Ringkasan disalin"), "", { sm: true }); if (J._teks) btn(f, "Susun ulang dari jawaban", "refresh-cw", () => { delete J._teks; simpan(hub); sisi(); }, "ghost", { sm: true });
		if (Object.keys(k.temu).length) btn(f, "Lihat di papan diagnosis", "columns-3", () => pindah(hub, "papan"), "ghost", { sm: true });
	};
	badan();
}
export const pindah = (hub: HubView, tab: string) => { setTab(hub, "mnalar", tab); hub.renderPage(); };
