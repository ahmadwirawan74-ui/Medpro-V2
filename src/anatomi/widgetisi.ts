/** Isi lima widget Anatomy Lab di Beranda. Hanya membaca nama, keterangan, dan catatan latihan; model 3D tidak ikut dibaca. */
import type { Konteks } from "../widgets/core/tipe";
import { kosong, tb } from "../widgets/rupa/bagian";
import { aid } from "../aid/index";
import { NAME_ID } from "../anat3d-names";
import { isoDay } from "../kit";
import { icon, ring } from "../ui/kit8";
import { gbr } from "../ui/gbr";
import { openAnat, openAnatLatih, openAnatMode } from "../med-anat";
import { HARIAN, JUMLAH } from "./harian-data";
import { beruntun, HARI, lemah, ringkas, TINGKAT, toko, type Toko } from "./inti";
import { acakTetap } from "./acak";

const bersih = (b: string) => b.replace(/[()[\]*]/g, "").trim(), nama = (id: string) => (id.startsWith("#") ? bersih(id.slice(1)) : aid(id)?.id ?? NAME_ID[id] ?? bersih(id)), n0 = (x: number) => x.toLocaleString("id-ID"), pct = (x: number) => `${Math.round(x * 100)}%`;
const berhenti = (f: () => void) => (e: MouseEvent) => { e.stopPropagation(); f(); };
const baris = (h: HTMLElement, t: string, s: string, on: () => void) => { const b = h.createEl("button", { attr: { type: "button" } }); b.createSpan({ cls: "n", text: t }); if (s) b.createSpan({ cls: "s", text: s }); b.onclick = berhenti(on); };
const id0 = (T: Toko) => Object.keys(T.k);
const B: Record<string, (k: Konteks, T: Toko) => void> = {
	alhari: (k) => { const b = HARIAN[Math.floor(acakTetap("lab" + isoDay())() * HARIAN.length)], a = aid(b) ?? {}, w = k.el.createDiv("hr"); w.createEl("b", { text: nama(b) }); w.createSpan({ cls: "la", text: [a.la, a.aw && `awam: ${a.aw}`].filter(Boolean).join(", ") }); const d = a.d ?? (a.a ? `Aksi: ${a.a}` : ""); if (d) w.createEl("p", { text: d }); if (k.h > 2 && a.k) { const q = w.createDiv("kaitan"); gbr(q, "polalab", 17); q.createEl("p", { text: a.k }); } const t = k.el.createDiv("tm"); tb(t, "Lihat di model", () => openAnat(k.hub, "", "obj:" + b), { cls: "is-utama" }); },
	alkuasa: (k, T) => {
		const r = ringkas(T, id0(T)), ks = r.per.kuasa + r.per.mahir; if (!r.diuji) { kosong(k.el, "Belum ada latihan", "Penguasaan dihitung dari jawaban Anda.", ["Mulai berlatih", () => openAnatMode(k.hub, "q:nama")], "target"); return; } const a = k.el.createDiv("jl"); ring(a, ks / JUMLAH.obj, { size: k.h > 2 ? 92 : 78, w: 8, big: n0(ks), label: `${ks} struktur dikuasai dari ${JUMLAH.obj}`, tone: "green" }); if (k.w < 4) { k.el.createEl("small", { text: "struktur dikuasai" }); return; }
		const x = a.createDiv("x"); x.createEl("b", { text: `${n0(ks)} dikuasai` }); x.createSpan({ text: `${n0(r.diuji)} pernah dilatih, akurasi ${pct(r.akurasi)}` }); const g = x.createDiv({ cls: "tk", attr: { role: "img", "aria-label": TINGKAT.filter((t) => t.id !== "baru").map((t) => `${t.n} ${r.per[t.id]}`).join(", ") } }); for (const t of TINGKAT) if (t.id !== "baru" && r.per[t.id]) { const q = g.createDiv(); q.style.flex = String(r.per[t.id]); q.style.background = t.c; q.title = `${t.n}: ${r.per[t.id]}`; } if (k.h > 2) { const l = k.el.createDiv("ls is-t"); for (const t of TINGKAT) if (t.id !== "baru") { const q = l.createDiv(), i = icon(q, t.ic, 14); i.style.color = t.c; q.createSpan({ cls: "n", text: t.n }); q.createSpan({ cls: "s", text: n0(r.per[t.id]) }); } }
	},
	allanjut: (k, T) => { const L = T.buka.slice(0, k.h > 2 ? 4 : 2), s = T.ses[0]; if (!L.length && !s) { kosong(k.el, "Belum ada yang dibuka", "Struktur yang terakhir Anda lihat akan tampil di sini.", ["Buka Anatomy Lab", () => k.hub.navigate("medanat")], "anatomi"); return; } const l = k.el.createDiv("ls"); for (const x of L) baris(l, nama(x.b), aid(x.b)?.la ?? "", () => openAnat(k.hub, "", "obj:" + x.b)); if (s) k.el.createEl("small", { cls: "sb", text: `Latihan terakhir ${new Date(s.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}${s.n ? `, ${s.b} dari ${s.n} benar` : ""}` }); },
	allemah: (k, T) => { const L = lemah(T, id0(T)); if (!L.length) { kosong(k.el, T.ses.length ? "Tidak ada yang lemah" : "Belum ada latihan", T.ses.length ? "Tidak ada struktur yang perlu diulang sekarang." : "Struktur yang sering salah akan dikumpulkan di sini.", ["Berlatih", () => openAnatMode(k.hub, "q:nama")], "target"); return; } const l = k.el.createDiv("ls"); for (const x of L.slice(0, k.h > 2 ? 4 : 2)) { const q = T.k[x.id]; baris(l, nama(x.id), `${pct(q.b / Math.max(1, q.n))} dari ${q.n} jawaban`, () => (x.id.startsWith("#") ? openAnatLatih(k.hub, { ids: [x.id], judul: nama(x.id) }) : openAnat(k.hub, "", "obj:" + x.id))); } tb(k.el.createDiv("tm"), `Latih ${Math.min(20, L.length)} yang terlemah`, () => openAnatLatih(k.hub, "lemah"), { cls: "is-utama" }); },
	altantang: (k, T) => { const d = isoDay(), sd = T.harian?.d === d ? T.harian : null, r = beruntun(T), a = k.el.createDiv("jl"); gbr(a, sd ? "trofi" : "matahari", 40); const x = a.createDiv("x"); x.createEl("b", { text: sd ? `${sd.b} dari ${sd.n} benar` : "Belum dikerjakan" }); x.createSpan({ text: r.kini ? `${r.kini} hari beruntun` : "Sepuluh soal, sekitar tiga menit" }); if (k.w >= 4) { const g = k.el.createDiv({ cls: "mg", attr: { role: "img", "aria-label": "Empat belas hari terakhir" } }); for (let i = 13; i >= 0; i--) { const n = T.riwH?.[isoDay(new Date(Date.now() - i * HARI))]; g.createDiv(n === undefined ? "" : n >= 7 ? "is-3" : n >= 4 ? "is-2" : "is-1"); } } tb(k.el.createDiv("tm"), sd ? "Kerjakan lagi" : "Mulai", () => openAnatLatih(k.hub, "harian"), { cls: sd ? "" : "is-utama" }); },
};
export function isi(k: Konteks, id: string) { B[id]?.(k, toko(k.hub)); }
