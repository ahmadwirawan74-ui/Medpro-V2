/**
 * Anatomy Lab — kartu struktur: nama, data, status pemeriksaan, tetangga, kaitan klinis, kemajuan, dan catatan pengguna.
 * Kolom yang tidak ada datanya tidak ditampilkan, dan keterangan pemeriksaan ditulis apa adanya.
 */
import { DISEASES } from "../med-dis";
import { materiStruktur } from "./kaitan";
import { alatAnat, citraAnat } from "../rl/sisip";
import { bukaTek } from "../sk/pintu"; import { ANAT_SK, TEK_NAMA } from "../sk/kait";
import { bukaTemuanId } from "../rad/pintu";
import { bukaAlatId } from "../il/pintu";
import { gbrAlat } from "../il/gambar";
import { pasangBalik } from "../rl/buka";
import { PFM } from "../med-pf-skdi";
import { openDisease } from "../medis3";
import { openPfMat } from "../med-pfui";
import { copyText } from "../medis";
import { aid } from "../aid/index";
import { cleanEn, definition, groupChain, ilmu, latinFull, objects, penanda, type AObj, type Penanda } from "../anat3d-store";
import { findMotion, mainkanGerak, ukuranStruktur } from "../anat3/info58";
import { nervePathObjs, nerveTargets } from "../anat3/clin3";
import { mnemFor } from "../anat3/belajar58";
import { cardsFor, topicsFor } from "../anat3/topics";
import { openUrl, radiopaedia, wikiId } from "../anat3/ctx";
import { pronounce } from "../anat3/ux58";
import { btn, icon, status, tag } from "../ui/kit8";
import { gbr } from "../ui/gbr";
import type { KonLab } from "./halaman";
import { infoT, simpan, tingkat } from "./inti";
import { lekatOtot, lekatTulang, tampilLekat, tampilLekatTulang, WARNA_I, WARNA_O } from "./lekatan";
import { butirDari, objekDari } from "./soal";
import { REGIO, infoS, regioO, sistemDari } from "./sistem";
import { gbrS, namaK, namaS, namaU, pct, tik } from "./tampil";

const SUMBER: Record<string, string> = { U: "UBERON", W: "Wikipedia", Z: "atlas Z-Anatomy" };
const BARIS: [keyof NonNullable<ReturnType<typeof aid>>, string, string?][] = [["o", "Origo", "o"], ["i", "Insersio", "i"], ["v", "Persarafan", "v"], ["a", "Aksi"], ["p", "Perdarahan"], ["r", "Asal dan radiks"], ["m", "Motorik"], ["s", "Sensorik"], ["l", "Tanda lesi"], ["f", "Asal atau muara"], ["b", "Cabang"], ["t", "Daerah aliran"], ["dr", "Menerima aliran dari"], ["to", "Mengalir ke"], ["j", "Persendian"]];
const ARAH: Record<string, string> = { m: "Medial", l: "Lateral", s: "Superior", i: "Inferior", a: "Anterior", p: "Posterior", "": "Bersebelahan" };
/** Bagian yang bisa dilipat, tanpa kartu di dalam kartu. */
export function lipat(h: HTMLElement, judul: string, isi: (b: HTMLElement) => void, buka = false, n = ""): HTMLElement { const d = h.createEl("details", { cls: "mp-al-lp" }); if (buka) d.open = true; const s = d.createEl("summary"); s.createSpan({ text: judul }); if (n) s.createSpan({ cls: "n", text: n }); const b = d.createDiv("b"); let sudah = false; const gambar = () => { if (sudah || !d.open) return; sudah = true; isi(b); }; d.ontoggle = gambar; gambar(); return d; }

/** Saraf pertama yang disebut pada keterangan persarafan, bila ada di model. */
function sarafDari(t: string): AObj | null { const q = t.replace(/\(.*?\)/g, "").split(/[,;]|\bdan\b/)[0].replace(/^(?:N|Nn|R)\.\s*/i, "").trim().toLowerCase(); if (q.length < 4) return null; const L = objects().filter((x) => x.sys === "7" && !x.defHidden), nm = (x: AObj) => `${aid(x.base)?.id ?? ""} ${latinFull(x.base)}`.toLowerCase(), c = L.filter((x) => nm(x).includes(q)); return c.find((x) => x.side !== "l") ?? c[0] ?? null; }

export function kartu(k: KonLab, h: HTMLElement, o: AObj) {
	const P = k.P, T = k.T, a = aid(o.base) ?? {}, il = ilmu(o.base), s = sistemDari(o), c = h.createDiv("mp-al-kt"); c.style.setProperty("--w", infoS(s).c); T.buka = [{ b: o.base, t: Date.now() }, ...T.buka.filter((x) => x.b !== o.base)].slice(0, 24); simpan(k.hub);
	const kp = c.createDiv("kp"); gbrS(kp, s, 52); const j = kp.createDiv("j"); j.createEl("h3", { text: namaS(o) }); const la = latinFull(o.base), nk = namaK(o.base); if (nk) j.createDiv({ cls: "la", text: nk }); const ch = c.createDiv("ch"), ak = createDiv("r"); if (la) tik(ak, "volume-2", "Dengarkan lafal Latinnya", () => pronounce(o), { u: 16 }); const fav = tik(ak, "bookmark", "Simpan penanda", () => { const i = T.fav.indexOf(o.base); if (i >= 0) T.fav.splice(i, 1); else T.fav.unshift(o.base); fav.toggleClass("is-on", i < 0); simpan(k.hub); P.toast(i < 0 ? "Ditandai" : "Tanda dilepas"); }, { u: 16, on: T.fav.includes(o.base) });
	tag(ch, infoS(s).n); for (const r of regioO(o).slice(0, 2)) { const q = REGIO.find((x) => x.id === r); if (q) tag(ch, q.n, { line: true }); } ch.appendChild(ak); if (a.aw) c.createDiv({ cls: "aw", text: `Nama awam: ${a.aw}` });
	const rt = groupChain(o.g).slice(-3); if (rt.length > 1) { const g = c.createDiv("rt"); rt.forEach((x, i) => { if (i) icon(g, "chevron-right", 12); g.createEl("button", { text: k.namaGrup(x.i), attr: { type: "button" } }).onclick = () => k.pilihGrup(x.i); }); }
	// ------------------------------------------------ yang bisa dilakukan pada struktur ini
	const A = c.createDiv("ak"), aksi = (ic: string, t: string, on: () => void, utama = false) => btn(A, t, ic, on, utama ? "primary" : "", { sm: true }); if (butirDari(o.base)) aksi("target", "Latih struktur ini", () => k.latih([o.base, ...(il?.tetangga ?? []).map((x) => x.base).filter((b) => butirDari(b)).slice(0, 5)], `Sekitar ${namaU(o.base)}`), true);
	if (lekatOtot(o.base).length) aksi("crosshair", "Origo dan insersio", () => { P.bersihSementara(); P.sementara = tampilLekat(P, o); const x = c.querySelector<HTMLElement>(".mp-al-leg") ?? A.insertAdjacentElement("afterend", createDiv({ cls: "mp-al-leg" })) as HTMLElement; x.empty(); for (const [w, t] of [[WARNA_O, "Origo"], [WARNA_I, "Insersio"]]) { const q = x.createSpan(); q.createEl("i").style.background = w; q.createSpan({ text: t }); } btn(x, "Kembali", "x", () => { P.semua(); P.pilih(o, { fokus: true, diam: true }); x.remove(); }, "ghost", { sm: true }); });
	const mv = o.sys === "4" ? findMotion(o) : null; if (mv) aksi("play", `Gerakkan: ${mv.label}`, () => { P.toast(`Menyiapkan gerak ${mv.label}`); mainkanGerak(P.ctx(), o, () => undefined); });
	if (sistemDari(o) === "tepi") { const m = nerveTargets(o), p = nervePathObjs(o); if (p.length > 1 || m.length) aksi("route", m.length ? `Telusuri dan ${new Set(m.map((x) => x.base)).size} ototnya` : "Telusuri jalurnya", () => { P.ubah(() => { const L = new Set([...p, ...m].map((x) => x.i)); if (!P.st.sis.includes("tepi")) P.st.sis = [...P.st.sis, "tepi"]; for (const i of L) { P.st.paksa.add(i); P.st.buang.delete(i); } }); P.v.select(o, [...p, ...m].map((x) => x.i)); P.v.setGlow(p); P.v.setPudar(.8); P.v.focus([...p, ...m.slice(0, 30)]); }); }
	if (lekatTulang(o.base).length) aksi("crosshair", `Perlekatan ${new Set(lekatTulang(o.base).map((x) => x.otot)).size} otot`, () => { P.bersihSementara(); P.sementara = tampilLekatTulang(P, o)?.lepas ?? null; });
	const tanda = penanda().filter((x) => x.induk.replace(/\.[lr]$/, "") === o.base); if (tanda.length) aksi("map-pin", `${tanda.length} penanda`, () => pasangPenanda(k, o, tanda));
	// ------------------------------------------------ isi
	if (a.d) c.createDiv({ cls: "ds", text: a.d }); const L = BARIS.filter(([q]) => a[q]); if (L.length) { const g = c.createDiv("dt"); for (const [q, t, ck] of L) { const r = g.createDiv("b"); r.createDiv({ cls: "l", text: t }); const v = r.createDiv("v"); v.createSpan({ text: String(a[q]) }); if (q === "v" && s === "otot") { const n = sarafDari(String(a[q])); if (n) v.createEl("button", { cls: "lk", text: "Lihat sarafnya", attr: { type: "button" } }).onclick = () => P.pilih(n, { fokus: true }); } const u = ck ? il?.cek[ck] : undefined; if (u) { const z = v.createSpan({ cls: "ck", attr: { "aria-label": `Cocok dengan ${[...u].map((x) => SUMBER[x] ?? x).join(" dan ")}` } }); icon(z, "badge-check", 13); z.createSpan({ text: [...u].map((x) => SUMBER[x] ?? x).join(", ") }); } } }
	if (a.k) { const q = c.createDiv("kl"); const t = q.createDiv("t"); gbr(t, "polalab", 20); t.createSpan({ text: "Kaitan klinis" }); q.createDiv({ text: a.k }); }
	const uk = ukuranStruktur(o); if (uk) { const g = c.createDiv("uk"); g.createDiv({ text: `Ukuran pada model: ${uk.model}` }); if (uk.normal) g.createDiv({ cls: "nr", text: `Normal dewasa: ${uk.normal}` }); btn(g, "Tampilkan ukurannya", "ruler", () => { P.v.lines = [{ a: uk.ujung[0], b: uk.ujung[1], color: "#f59e0b", text: `${uk.cm.toLocaleString("id-ID", { maximumFractionDigits: 1 })} cm` }]; P.v.requestRender(); }, "ghost", { sm: true }); }
	if (il?.tetangga.length) lipat(c, "Struktur di sekitarnya", (b) => { const G = new Map<string, typeof il.tetangga>(); for (const x of il.tetangga) (G.get(x.arah) ?? G.set(x.arah, []).get(x.arah)!).push(x); for (const [d, X] of [...G].sort((p, q) => Number(!p[0]) - Number(!q[0]))) { const r = b.createDiv("tg"); r.createDiv({ cls: "l", text: ARAH[d] }); const v = r.createDiv("v"); for (const x of X) v.createEl("button", { text: namaU(x.base), attr: { type: "button" } }).onclick = () => { const q = objekDari(x.base).find((y) => !o.side || !y.side || y.side === o.side); if (q) P.pilih(q, { fokus: true }); }; } b.createDiv({ cls: "kt", text: "Dihitung dari jarak permukaan pada model, tanpa arah bila letaknya tidak konsisten." }); }, false, String(il.tetangga.length));
	const tp = topicsFor(o), dz = [...new Set(tp.flatMap((t) => t.dz))].map((i) => DISEASES.find((d) => d.id === i)).filter((x): x is (typeof DISEASES)[number] => !!x), pf = [...new Set(tp.flatMap((t) => t.pf))].map((i) => PFM.find((d) => d.id === i)).filter((x): x is (typeof PFM)[number] => !!x);
	for (const t of tp.slice(0, 2)) lipat(c, `Materi: ${t.name}`, (b) => { b.createEl("p", { text: t.fn }); if (t.det) b.createEl("p", { cls: "mp-k-muted", text: t.det }); if (t.k.length) { const u = b.createEl("ul"); for (const x of t.k) u.createEl("li", { text: x }); } });
	/* yang dirawat di topik lebih dulu, lalu materi lain yang memang menuliskan nama struktur ini */
	const lain = materiStruktur(o.base), dz2 = lain.dz.filter((i) => !dz.some((d) => d.id === i)).map((i) => DISEASES.find((d) => d.id === i)).filter((x): x is (typeof DISEASES)[number] => !!x), pf2 = lain.pf.filter((i) => !pf.some((d) => d.id === i)).map((i) => PFM.find((d) => d.id === i)).filter((x): x is (typeof PFM)[number] => !!x);
	const deret = <X extends { id: string; name: string }>(judul: string, A: X[], B: X[], ket: string, buka: (id: string) => void) => { if (A.length + B.length) lipat(c, judul, (b) => { const isi = (L: X[]) => { const g = b.createDiv("cp"); for (const d of L) g.createEl("button", { text: d.name, attr: { type: "button" } }).onclick = () => buka(d.id); }; if (A.length) isi(A); if (B.length) { b.createDiv({ cls: "kt", text: ket }); isi(B); } }, false, String(A.length + B.length)); };
	deret("Penyakit terkait", dz, dz2, dz.length ? "Materi lain yang menyebut struktur ini" : "Materi penyakit yang menyebut struktur ini", (i) => openDisease(k.hub, i)); deret("Cara memeriksanya", pf, pf2, "Materi pemeriksaan yang menyebut struktur ini", (i) => openPfMat(k.hub, i));
	{ const tn = tp.map((t) => t.name), A = alatAnat(namaS(o), tn), C = citraAnat(namaS(o), tn), pl = (ke: () => void) => { k.hub.pushHist(); ke(); pasangBalik(k.hub, "Kembali ke anatomi", "medanat", () => k.hub.back()); }; if (A.length + C.length) lipat(c, "Alat medis dan citra", (b) => { if (A.length) { const g = b.createDiv("cp is-alat"); for (const x of A.slice(0, 8)) { const q = g.createEl("button", { attr: { type: "button" } }); gbrAlat(q, x.id, "kp"); q.createSpan({ text: x.n.replace(/ \(.*\)/, "") }); q.onclick = () => pl(() => bukaAlatId(k.hub, x.id)); } } if (C.length) { b.createDiv({ cls: "kt", text: "Temuan pada citra. Model 3D ini ilustrasi rujukan, bukan hasil registrasi dengan citra pasien." }); const g = b.createDiv("cp"); for (const t of C.slice(0, 8)) g.createEl("button", { text: t.t, attr: { type: "button" } }).onclick = () => pl(() => bukaTemuanId(k.hub, t.id)); } }, false, String(A.length + C.length)); }
	{ const T = [namaS(o), ...tp.map((t) => t.name)].join(" | "), J = ANAT_SK.filter(([r]) => r.test(T)).flatMap(([, L]) => L); if (J.length) lipat(c, "Latihan menjahit", (b) => { const g = b.createDiv("cp"); for (const id of new Set(J)) g.createEl("button", { text: TEK_NAMA[id], attr: { type: "button" } }).onclick = () => { k.hub.pushHist(); bukaTek(k.hub, id); window.setTimeout(() => pasangBalik(k.hub, "Kembali ke anatomi", "medanat", () => k.hub.back()), 60); }; }, false, String(new Set(J).size)); }
	const mn = mnemFor(o); if (mn.length) lipat(c, "Jembatan keledai", (b) => { for (const m of mn.slice(0, 3)) { const q = b.createDiv("mn"); q.createEl("b", { text: m.t }); q.createDiv({ text: m.m }); } }); const df = definition(o.base); if (df) lipat(c, "Definisi asli (Inggris)", (b) => { b.createEl("p", { text: df, attr: { lang: "en" } }); b.createDiv({ cls: "kt", text: "Wikipedia, lewat Z-Anatomy, CC BY-SA." }); });
	// ------------------------------------------------ kemajuan dan catatan
	const q = T.k[o.base], tk = tingkat(q), it = infoT(tk), m = c.createDiv("mj"); m.style.setProperty("--t", it.c); icon(m, it.ic, 16); const mt = m.createDiv(); mt.createEl("b", { text: it.n }); mt.createDiv({ text: q?.n ? `${q.b} dari ${q.n} benar (${pct(q.b / q.n)}) pada ${q.s.length} hari berbeda` : "Belum pernah ditanyakan dalam latihan" });
	const n = c.createEl("textarea", { cls: "ct", attr: { rows: "2", placeholder: "Catatan Anda tentang struktur ini", "aria-label": "Catatan pribadi" } }); n.value = T.cat[o.base] ?? ""; let t0 = 0; n.oninput = () => { window.clearTimeout(t0); t0 = window.setTimeout(() => { if (n.value.trim()) T.cat[o.base] = n.value; else delete T.cat[o.base]; simpan(k.hub); }, 350); };
	const B = c.createDiv("ak"); btn(B, "Buat flashcard", "layers", () => void cardsFor(k.hub, [o]), "ghost", { sm: true }); btn(B, "Salin", "copy", () => copyText(`${namaS(o)} (${la || cleanEn(o.base)})${a.d ? `: ${a.d}` : ""}`), "ghost", { sm: true }); btn(B, "Radiopaedia", "scan", () => openUrl(radiopaedia(cleanEn(o.base))), "ghost", { sm: true }); btn(B, "Wikipedia", "book-open", () => openUrl(wikiId(la || cleanEn(o.base))), "ghost", { sm: true });
	// ------------------------------------------------ rujukan
	const rf = c.createDiv("rf"), ada = !!il && Object.keys(il.cek).length > 0; if (ada) status(rf, "green", "Sebagian isinya sudah dicocokkan dengan sumber lain"); else status(rf, "slate", a.d || L.length ? "Isi kartu belum dicocokkan dengan sumber kedua" : "Hanya nama dan bentuk yang tersedia"); const no = [il?.ta2 ? `TA2 ${il.ta2}` : "", il?.uberon ? `UBERON:${String(il.uberon).padStart(7, "0")}` : "", il?.fma ? `FMA${il.fma}` : ""].filter(Boolean); rf.createDiv({ cls: "kt", text: `${no.length ? `Nomor istilah: ${no.join(", ")}. ` : ""}Bentuk: ${o.sys === "10" || o.sys === "11" ? "HuBMAP HRA (CC BY 4.0)" : "Z-Anatomy, dari BodyParts3D (CC BY-SA)"}.` });
}
/** Tampilkan penanda bernama milik satu tulang atau organ. */
export function pasangPenanda(k: KonLab, o: AObj, T: Penanda[]) {
	const P = k.P; P.bersihSementara(); P.pilih(o, { diam: true }); P.v.setPudar(.86); P.st.pudar = .86; P.v.pins = [...P.v.pins.filter((x) => !x.id?.startsWith("tn:")), ...T.map((t) => ({ c: letak(o, t), text: t.la || t.n, color: "#0ea5e9", id: "tn:" + t.n }))]; P.v.select(null); P.v.focus([o]); P.v.requestRender(); P.sementara = () => { P.v.pins = P.v.pins.filter((x) => !x.id?.startsWith("tn:")); P.v.setPudar(0); P.st.pudar = 0; P.v.requestRender(); };
}
/** Letak penanda pada sisi yang sedang dipilih. */
const letak = (o: AObj, t: Penanda): [number, number, number] => (o.side === "l" && t.induk.endsWith(".r") ? [-t.p[0], t.p[1], t.p[2]] : t.p);
/** Sorot satu penanda dan arahkan kamera dari sisi luarnya. */
export function arahPenanda(k: KonLab, o: AObj, t: Penanda) {
	const P = k.P, q = letak(o, t), d = Math.max(.12, o.r * 1.7), n = [q[0] - o.c[0], 0, q[2] - o.c[2]], j = Math.hypot(n[0], n[2]) || 1; P.v.pins = P.v.pins.map((x) => (x.id?.startsWith("tn:") ? { ...x, big: x.id === "tn:" + t.n, color: x.id === "tn:" + t.n ? "#f59e0b" : "#0ea5e9" } : x)); P.v.setCam({ t: q, p: [q[0] + (n[0] / j) * d, q[1] + d * .12, q[2] + (n[2] / j) * d + .001] });
}
/** Perbandingan dua struktur atau lebih, baris demi baris. */
export function banding(k: KonLab, h: HTMLElement, O: AObj[]) {
	const c = h.createDiv("mp-al-kt mp-al-bd"); c.createEl("h3", { text: `Bandingkan ${O.length} struktur` }); const X = [...new Map(O.map((o) => [o.base, o])).values()].slice(0, 3), t = c.createEl("table"), hd = t.createEl("tr"); hd.createEl("th"); for (const o of X) { const q = hd.createEl("th"); gbrS(q, sistemDari(o), 24); q.createDiv({ text: namaU(o.base) }); } const baris = (n: string, f: (o: AObj) => string) => { const V = X.map(f); if (V.every((v) => !v)) return; const r = t.createEl("tr", { cls: new Set(V).size > 1 ? "is-beda" : "" }); r.createEl("th", { text: n }); for (const v of V) r.createEl("td", { text: v || "tidak ada data" }); };
	baris("Latin", (o) => latinFull(o.base)); baris("Sistem", (o) => infoS(sistemDari(o)).n); baris("Regio", (o) => regioO(o).map((r) => REGIO.find((x) => x.id === r)?.n ?? "").filter(Boolean).join(", ")); for (const [q, n] of BARIS) baris(n, (o) => String(aid(o.base)?.[q] ?? "")); baris("Keterangan", (o) => aid(o.base)?.d ?? ""); baris("Kaitan klinis", (o) => aid(o.base)?.k ?? ""); baris("Ukuran", (o) => ukuranStruktur(o)?.model ?? "");
	const B = c.createDiv("ak"); if (X.every((o) => butirDari(o.base)) && X.length > 1) btn(B, "Latih yang ini", "target", () => k.latih(X.map((o) => o.base), "Struktur yang dibandingkan"), "primary", { sm: true }); btn(B, "Tampilkan ini saja", "scan", () => k.P.isolasi(O), "", { sm: true }); btn(B, "Lepas pilihan", "x", () => k.P.pilih(null), "ghost", { sm: true });
}
/** Dipakai pencocokan data uji: semua objek dari satu nama. */
export const sepasang = (o: AObj) => objects().filter((x) => x.base === o.base);
