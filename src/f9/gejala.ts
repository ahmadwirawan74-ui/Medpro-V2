/** Fitur 02 — peta gejala: lokasi keluhan, penjalaran, kedalaman, dan OPQRST pada peta tubuh anatomis; keluarannya dari database penyakit MedPro. */
import { isianObjek } from "../shell/state";
import { DISEASES, type Disease } from "../med-dis";
import { ddxRank, nrmK, symL } from "../f-ddx";
import { sysColor } from "../med-ui";
import { openDisease } from "../medis3";
import { btn, chip, dsToast, empty, ib, icon, pane, pngDariSvg, seg, simpan, status, svg, tag, tanyaYa, type HubView } from "./dasar";
import { REGIO, butir } from "./data/regio";
import { semuaBahaya } from "./data/bahaya";
import { setTemu, temuan, type Kasus } from "./kasus";
import { PANDANG, dasarZona, garisJalar, namaZona, petaTubuh, sisiZona, type Lapis, type Pandang, type Peta } from "./tubuh";
const U: { pv: Pandang; lp: Lapis; jalar: boolean; pilih: string } = { pv: "depan", lp: "kulit", jalar: false, pilih: "" };
isianObjek("gejala", U, "pilih");
/** Butir OPQRST yang dipakai bersama Studio nyeri. */
export const OPQRST: [string, string, string[], boolean][] = [
	["o", "Onset", ["Mendadak", "Perlahan", "Setelah cedera", "Setelah aktivitas", "Bangun tidur"], false], ["p", "Pemicu", ["Gerakan", "Bernapas dalam", "Makan", "Ditekan", "Aktivitas berat", "Berbaring", "Tidak ada"], true], ["pr", "Pereda", ["Istirahat", "Obat", "Kompres", "Ganti posisi", "Makan", "Tidak ada"], true],
	["q", "Kualitas", ["Tertekan", "Tajam", "Terbakar", "Berdenyut", "Kolik", "Pegal", "Tersetrum", "Robek"], true], ["s", "Intensitas", [], false], ["t", "Waktu", ["Terus-menerus", "Hilang timbul", "Malam hari", "Pagi hari", "Makin berat"], true],
];
export function opqrst(hub: HubView, h: HTMLElement, N: Record<string, string>, ubah: () => void, tanpa: string[] = []) {
	for (const [k, t, L, ganda] of OPQRST) { if (tanpa.includes(k)) continue; const r = h.createDiv("mp-9-op"); r.createDiv({ cls: "l", text: t }); const c = r.createDiv("mp-9-chips"); if (k === "s") { for (let i = 0; i <= 10; i++) chip(c, String(i), N.s === String(i), () => { N.s = N.s === String(i) ? "" : String(i); simpan(hub); ubah(); }, { c: i < 4 ? "#16a34a" : i < 7 ? "#d97706" : "#dc2626" }); continue; } const S = (N[k] ?? "").split("; ").filter(Boolean); for (const x of L) chip(c, x, S.includes(x), () => { N[k] = (S.includes(x) ? S.filter((y) => y !== x) : ganda ? [...S, x] : [x]).join("; "); simpan(hub); ubah(); }); }
}
export const teksNyeri = (N: Record<string, string>) => OPQRST.filter(([k]) => N[k]).map(([k, t]) => `${t}: ${k === "s" ? `${N[k]}/10` : N[k].toLowerCase()}`);

export function renderGejala(hub: HubView, el: HTMLElement, k: Kasus) {
	const jk = k.jk === "P" ? "p" : "l", w = el.createDiv("mp-9-dua is-kiri mp-9-gj"), kiri = w.createDiv("mp-9-tumpuk"), kanan = w.createDiv("mp-9-tumpuk"); let P: Peta | null = null;
	const pv = kiri.createDiv("mp-9-chips is-gulir"), alat = kiri.createDiv("mp-9-baris is-ujung"), wadah = kiri.createDiv(), ket = kiri.createDiv("mp-9-gj-k");
	const gambar = () => {
		pv.empty(); for (const [id, t] of PANDANG) chip(pv, t, U.pv === id, () => { U.pv = id; gambar(); }); alat.empty(); if (U.pv === "depan" || U.pv === "belakang") seg(alat, [["kulit", "Kulit"], ["organ", "Organ"], ["rangka", "Rangka"]] as [Lapis, string][], U.lp, (v) => { U.lp = v; gambar(); }, "Lapisan"); else alat.createSpan();
		const r = alat.createDiv("mp-9-alat"); ib(r, "spline", "Gambar penjalaran", () => { U.jalar = !U.jalar; gambar(); }, { on: U.jalar }); ib(r, "undo-2", "Hapus penjalaran terakhir", () => { k.jalar.pop(); simpan(hub); segar(); }).disabled = !k.jalar.length; ib(r, "image-down", "Simpan diagram sebagai PNG", () => { if (P) void pngDariSvg(hub, "Diagram", `Peta gejala ${PANDANG.find((x) => x[0] === U.pv)![1]}`, P.svg, 600, Math.round((600 * P.vb.h) / P.vb.w), { vb: `0 0 ${P.vb.w} ${P.vb.h}` }); }); ib(r, "rotate-ccw", "Hapus semua lokasi", async () => { if ((k.lok.length || k.jalar.length) && await tanyaYa(hub, "Hapus semua lokasi?", "Lokasi dan garis penjalaran pada peta ini dihapus.", "Hapus", true)) { k.lok = []; k.jalar = []; U.pilih = ""; simpan(hub); segar(); } });
		wadah.empty(); P = petaTubuh(wadah, { jk, pandang: U.pv, lapis: U.lp, aktif: (z) => k.lok.includes(z), tahan: (e) => { if (!U.jalar) return false; tarik(e); return true; },
			ketuk: (z) => { if (k.lok.includes(z)) { k.lok = k.lok.filter((x) => x !== z); if (U.pilih === z) U.pilih = k.lok[k.lok.length - 1] ?? ""; } else { k.lok.push(z); U.pilih = z; } simpan(hub); segar(); },
			atas: (g) => { k.jalar.filter((j) => j.pv === U.pv).forEach((j, i) => garisJalar(g, j.pa, j.pb, "#e11d48", i)); } });
		ket.setText(U.jalar ? "Tarik garis dari lokasi awal ke arah penjalaran." : "Ketuk regio untuk menandai. Cubit atau Ctrl + roda untuk memperbesar.");
	};
	const tarik = (e: PointerEvent) => {
		if (!P) return; e.preventDefault(); const p = P, zona = (x: number, y: number) => (document.elementFromPoint(x, y) as Element | null)?.closest?.("[data-z]")?.getAttribute("data-z") ?? "", a = p.ke(e), za = zona(e.clientX, e.clientY); if (!za) return; const g = svg("g", { class: "a" }, p.g) as SVGGElement; p.svg.style.touchAction = "none";
		const mv = (m: PointerEvent) => { while (g.firstChild) g.firstChild.remove(); garisJalar(g, a, p.ke(m)); }; const up = (m: PointerEvent) => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); g.remove(); const b = p.ke(m), zb = zona(m.clientX, m.clientY); if (m.type === "pointerup" && Math.hypot(b.x - a.x, b.y - a.y) > 14) { k.jalar.push({ a: za, b: zb, pa: a, pb: b, pv: U.pv }); if (!k.lok.includes(za)) k.lok.push(za); U.pilih = za; simpan(hub); segar(); } }; window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
	};
	const segar = () => { P?.segar(); panel(); };
	const panel = () => {
		kanan.empty(); if (!k.lok.length) { empty(kanan, "person-standing", "Belum ada lokasi", "Ketuk bagian tubuh yang dikeluhkan. Struktur di bawahnya, pertanyaan, dan penyakit terkait muncul di sini."); return; }
		if (!k.lok.includes(U.pilih)) U.pilih = k.lok[k.lok.length - 1]; const cs = kanan.createDiv("mp-9-chips"); for (const z of k.lok) chip(cs, namaZona(z), U.pilih === z, () => { U.pilih = z; panel(); }, { c: "#e11d48" });
		const z = U.pilih, r = REGIO[dasarZona(z)], ss = sisiZona(z), j = k.jalar.filter((x) => x.a === z && x.b); if (!r) return;
		const p1 = pane(kanan, { title: namaZona(z), icon: "scan-search", sub: j.length ? `Menjalar ke ${[...new Set(j.map((x) => namaZona(x.b).toLowerCase()))].join(", ")}` : undefined }); const o = [...butir(r.o), ...butir(ss === "kanan" ? r.ka : ss === "kiri" ? r.ki : [r.ka, r.ki].filter(Boolean).join(";"))]; const st = p1.createDiv("mp-9-str"); for (const x of o) { const b = st.createEl("button", { text: x, attr: { type: "button", title: "Cari di Atlas anatomi 3D" } }); b.onclick = () => { hub.navigate("medanat"); dsToast(hub.contentEl, `Cari "${x}" di kolom pencarian atlas`, { kind: "info" }); }; }
		const kd = p1.createDiv("mp-9-op"); kd.createDiv({ cls: "l", text: "Kedalaman" }); const kc = kd.createDiv("mp-9-chips"); for (const x of ["Kulit", "Otot & tulang", "Organ dalam", "Tidak jelas"]) chip(kc, x, k.dalam === x, () => { k.dalam = k.dalam === x ? "" : x; simpan(hub); panel(); }); if (r.alih) { const n = p1.createDiv("mp-9-alih"); icon(n, "route", 16); n.createSpan({ text: r.alih }); }
		const p2 = pane(kanan, { title: "Pengkajian nyeri", icon: "activity", sub: "OPQRST" }); opqrst(hub, p2, k.nyeri, panel);
		const p3 = pane(kanan, { title: "Penyakit pada lokasi ini", icon: "list", sub: "Dari materi MedPro yang menyebut lokasi atau gejalanya" }); const L = terkait(k, z); if (!L.length) p3.createDiv({ cls: "mp-9-kos", text: "Tidak ada materi yang menyebut lokasi ini." }); for (const x of L) { const b = p3.createEl("button", { cls: "mp-9-tk", attr: { type: "button" } }); b.style.setProperty("--c", sysColor(x.d.sys)); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: x.d.name }); if (x.q) t.createSpan({ cls: "s", text: x.q }); if (x.d.lvl === "3B") tag(b, "gawat", { tone: "red" }); icon(b, "chevron-right", 16); b.onclick = () => openDisease(hub, x.d.id); }
		const dua = kanan.createDiv("mp-9-dua"), a = pane(dua, { title: "Tanyakan", icon: "messages-square" }), b = pane(dua, { title: "Periksa", icon: "stethoscope" }); for (const t of butir(r.t)) a.createDiv({ cls: "mp-9-bl", text: t }); for (const t of butir(r.pf)) b.createDiv({ cls: "mp-9-bl", text: t }); btn(b.createDiv("mp-acts"), "Buka pemeriksaan fisik", "book-open", () => hub.navigate("medpf"), "ghost", { sm: true });
		const bh = semuaBahaya().filter((x) => x.sym && r.s?.includes(x.sym)); if (bh.length) { const p = pane(kanan, { title: "Tanda bahaya terkait", icon: "siren", tone: "red" }); for (const x of bh.slice(0, 5)) { const d = p.createDiv("mp-9-bl"); d.setText(x.t); if (k.bh[x.id] === "ya") status(d, "red", "Terdeteksi"); } }
		const f = kanan.createDiv("mp-acts"), baru = (r.s ?? []).filter((x) => !k.temu[x]); if (baru.length) btn(f, "Tambahkan ke papan diagnosis", "plus", () => { for (const x of baru) setTemu(hub, k, x, "belum"); dsToast(hub.contentEl, `${baru.map(symL).join(", ")} masuk lajur Belum diperiksa`, { kind: "success" }); panel(); }, "primary", { sm: true, title: "Gejala pada regio ini masuk lajur Belum diperiksa; statusnya Anda tentukan" }); 
	};
	gambar(); panel(); 
}
/** Penyakit yang materinya menyebut regio ini. Diurutkan: gejala cocok dengan kasus dulu, lalu kegawatan dan kompetensi. */
function terkait(k: Kasus, z: string): { d: Disease; q?: string }[] {
	const r = REGIO[dasarZona(z)], out = new Map<string, { d: Disease; q?: string; n: number }>(); if (!r) return []; const re = r.re, bobot = (d: Disease) => (d.lvl.startsWith("4") ? 1.2 : d.lvl === "3B" ? 1.1 : d.lvl === "3A" ? .6 : 0);
	if (re) for (const d of DISEASES) { const Q = [...d.klinis, ...d.pf].filter((t) => re.test(nrmK(t)) && /nyeri|sakit|bengkak|tekan|benjol|merah|gatal|lemah|kaku/.test(nrmK(t))); if (Q.length) out.set(d.id, { d, q: potong(Q[0]), n: Math.min(3, Q.length) + (re.test(nrmK(d.name)) ? 2 : 0) + bobot(d) }); }
	const ada = [...new Set([...(r.s ?? []), ...temuan(k, "ada")])]; for (const x of ddxRank(ada, { age: k.usia, sex: k.jk, preg: k.hamil, neg: temuan(k, "tidak") }).slice(0, 14)) { const a = out.get(x.d.id); if (a) a.n += 1 + x.hit.length; else if (x.hit.some((h) => r.s?.includes(h))) out.set(x.d.id, { d: x.d, q: x.hit.map(symL).join(", "), n: 1 + x.hit.length * .8 + bobot(x.d) }); }
	return [...out.values()].filter((x) => !(k.jk === "L" && x.d.sys === "reproduksi" && /hamil|uter|ovari|vagin|serviks|haid/.test(nrmK(x.d.name + x.d.def)))).sort((a, b) => b.n - a.n).slice(0, 9);
}
const potong = (t: string) => (t.length > 130 ? t.slice(0, 127) + "…" : t);
