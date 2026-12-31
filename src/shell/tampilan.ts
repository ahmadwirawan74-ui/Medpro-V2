/**
 * Pusat tampilan — setelan antarmuka 5.13: terang/gelap, huruf, kepadatan, gerak, navigasi, privasi, pintasan.
 * Identitas visual (warna, bentuk kartu, ikon, susunan) tidak bisa diganti di sini; perubahan langsung berlaku.
 */
import { setIcon } from "obsidian";
import { applyHomePreset } from "../home/ruang";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { card, note, pageHead, seg } from "../kit";
import { KEL } from "../padu/peta";
import { pagesOf, PUSAT } from "../pusat";
import { normTheme, type MedProTheme } from "../theme";
import { ikonHalaman } from "../ui/art2";
import { dsBtn, dsConfirm, dsIconBtn, dsToast } from "../ui/ds";
import { tile } from "../ui/ikon";
import { setHomeMode } from "./mode";
import { modName } from "./modul";
import { defPrefs, DEF_KEYS, KEY_LABEL, keyFrom, keyOf, keyText, ui, UI_PRESETS, type BnavId, type KeyId, type UiPrefs, type UiPreset } from "./prefs";

const BN: Partial<Record<BnavId, string>> = { "@cari": "Cari", "@aksi": "Aksi cepat", "@menu": "Lainnya", med: "Beranda", "@klinis": "Klinis", "@referensi": "Referensi", "@alat": "Alat Medis", "@belajar": "Belajar", "@sehat": "Kesehatan", "@kerja": "Workspace" };
const bnavName = (id: BnavId) => BN[id] ?? modName(id as Page);

export function renderTampilan(hub: HubView, el: HTMLElement) {
	const P = hub.plugin, u = ui(P), narrow = hub.contentEl.hasClass("mp-narrow"), S = P.data.settings as { ui?: UiPrefs };
	const save = () => { P.requestSave(); P.applyTheme(); }, redraw = () => { save(); hub.renderPage(); };
	const act = pageHead(el, { icon: "sliders-horizontal", title: "Pusat tampilan", sub: "Terang atau gelap, ukuran huruf, navigasi, privasi, dan pintasan. Perubahan langsung berlaku dan ikut tersimpan bersama data MedPro.", color: "#2563eb" });
	dsBtn(act, "Kembalikan ke bawaan", { icon: "rotate-ccw", variant: "ghost", size: "sm", on: async () => {
		if (!(await dsConfirm(hub.contentEl, { title: "Kembalikan tampilan ke bawaan 5.13?", message: "Tema, huruf, kepadatan, navigasi bawah, dan pintasan kembali ke setelan awal. Data medis, favorit, dan susunan beranda tidak berubah.", confirm: "Kembalikan" }))) return;
		const prev = JSON.stringify(u); S.ui = { ...defPrefs(), lama: u.lama }; P.data.settings.theme = "pro"; hub.refreshNav(); redraw();
		dsToast(hub.contentEl, "Tampilan kembali ke bawaan", { kind: "success", ms: 6000, action: { label: "Urungkan", on: () => { S.ui = JSON.parse(prev) as UiPrefs; hub.refreshNav(); redraw(); } } });
	} });
	const w = el.createDiv("mp-atl");
	const baris = (h: HTMLElement, t: string, s: string, build: (c: HTMLElement) => void) => { const r = h.createDiv("mp-atl-r"), x = r.createDiv("mp-atl-t"); x.createDiv({ cls: "n", text: t }); if (s) x.createDiv({ cls: "s", text: s }); build(r.createDiv("mp-atl-c")); return r; };
	const saklar = (h: HTMLElement, label: string, val: boolean, on: (v: boolean) => void) => { const l = h.createEl("label", { cls: "mp-k-toggle is-saja" + (val ? " is-on" : "") }), i = l.createEl("input", { type: "checkbox", attr: { "aria-label": label } }); i.checked = val; l.createSpan("mp-k-toggle-sw"); i.onchange = () => { l.toggleClass("is-on", i.checked); on(i.checked); }; };
	const geser = (h: HTMLElement, label: string, v: number, min: number, max: number, step: number, fmt: (n: number) => string, on: (n: number) => void) => { const i = h.createEl("input", { type: "range", attr: { min: String(min), max: String(max), step: String(step), "aria-label": label } }); i.value = String(v); const o = h.createSpan({ cls: "mp-atl-v", text: fmt(v) }); i.oninput = () => { o.setText(fmt(+i.value)); on(+i.value); }; };

	// ------------------------------------------------------------ tema
	const c = card(w, { title: "Tema", icon: "sun-moon" }), th = normTheme(P.data.settings.theme), gelap = th === "pro-dark" || th === "pro-amoled";
	const tg = c.createDiv({ cls: "mp-atl-th", attr: { role: "radiogroup", "aria-label": "Tema" } });
	for (const [id, l, cls] of [["pro", "Ikut Obsidian", "is-auto"], ["pro-light", "Terang", "is-light"], ["pro-dark", "Gelap", "is-dark2"]] as [MedProTheme, string, string][]) {
		const on = id === "pro-dark" ? gelap : th === id, b = tg.createEl("button", { cls: "mp-atl-thb " + cls + (on ? " is-on" : ""), attr: { type: "button", role: "radio", "aria-checked": String(on) } }), m = b.createDiv("mp-atl-m"); m.createDiv("a"); const z = m.createDiv("b"); z.createDiv(); z.createDiv(); z.createDiv(); b.createSpan({ text: l }); b.onclick = () => { P.applyTheme(id); hub.renderPage(); };
	}
	if (gelap) baris(c, "Latar hitam pekat", "Untuk layar AMOLED: warna sama, latar hitam agar hemat baterai", (h) => saklar(h, "Latar hitam pekat", th === "pro-amoled", (v) => { P.applyTheme(v ? "pro-amoled" : "pro-dark"); hub.renderPage(); }));
	baris(c, "Kontras tinggi", "Teks dan garis lebih tegas untuk layar redup atau luar ruangan", (h) => saklar(h, "Kontras tinggi", u.hc, (v) => { u.hc = v; save(); }));
	// ------------------------------------------------------------ teks & ruang
	const f = card(w, { title: "Teks & kepadatan", icon: "type", sub: narrow ? "Setelan untuk HP" : "Setelan untuk layar lebar; HP diatur dari HP" }), zk = narrow ? "fzHp" : "fz", dk = narrow ? "densHp" : "dens";
	baris(f, "Ukuran teks", "Tidak mengubah kepadatan", (h) => geser(h, "Ukuran teks", u[zk], .88, 1.35, .02, (n) => Math.round(n * 100) + "%", (n) => { u[zk] = n; save(); }));
	baris(f, "Jenis huruf", "", (h) => void seg(h, [["inter", "Asli MedPro"], ["sistem", "Huruf sistem"], ["obsidian", "Ikut Obsidian"]], u.font, (v) => { u.font = v; save(); }));
	baris(f, "Kepadatan", "Jarak antarbagian", (h) => void seg(h, [["compact", "Padat"], ["balanced", "Seimbang"], ["comfy", "Lega"]], u[dk], (v) => { u[dk] = v; save(); }));
	baris(f, "Gerak", "Setelan “kurangi gerak” di perangkat selalu dihormati", (h) => void seg(h, [["penuh", "Penuh"], ["halus", "Halus"], ["mati", "Mati"]], u.anim, (v) => { u.anim = v; save(); }));
	// ------------------------------------------------------------ navigasi
	const k = card(w, { title: "Navigasi", icon: "navigation" });
	if (!narrow) { baris(k, "Lebar sidebar", "Bisa juga ditarik langsung dari tepinya", (h) => geser(h, "Lebar sidebar", u.navW, 200, 340, 4, (n) => n + " px", (n) => { u.navW = n; save(); })); baris(k, "Tab internal", "Otomatis: bilah tab muncul saat ada dua tab atau lebih", (h) => void seg(h, [["otomatis", "Otomatis"], ["selalu", "Selalu"], ["mati", "Mati"]], u.tabs, (v) => { u.tabs = v; save(); hub.syncTop(); })); }
	baris(k, "Bilah atas ringkas", "Sembunyikan teks di kolom cari, profil, dan pasien aktif", (h) => saklar(h, "Bilah atas ringkas", u.toolbar === "ringkas", (v) => { u.toolbar = v ? "ringkas" : "lengkap"; save(); }));
	baris(k, "Mode satu tangan di HP", "Kembali, pasien, panel cepat, dan tombol menurunkan halaman berada di dekat ibu jari", (h) => void seg(h, [["", "Mati"], ["kanan", "Kanan"], ["kiri", "Kiri"]], u.raih, (v) => { u.raih = v; save(); hub.refreshNav(); }));
	const semua = PUSAT.flatMap((x) => pagesOf(x)).filter((x, i, a) => PAGES[x] && a.indexOf(x) === i), bn = k.createDiv("mp-atl-r is-kol"), bt = bn.createDiv("mp-atl-t"); bt.createDiv({ cls: "n", text: "Navigasi bawah HP" }); bt.createDiv({ cls: "s", text: u.bottom.length ? "Lima slot pilihan Anda. Ketuk slot untuk menggantinya." : "Memakai susunan bawaan: Beranda, Klinis, Cari, Referensi, Lainnya." });
	const slots = bn.createDiv("mp-atl-sl"), pilih: BnavId[] = ["med", "@klinis", "@cari", "@referensi", "@alat", "@belajar", "@sehat", "@kerja", "@aksi", "@menu", ...semua];
	const drawSlots = () => {
		slots.empty(); if (!u.bottom.length) { dsBtn(slots, "Pilih sendiri", { icon: "pencil", size: "sm", on: () => { u.bottom = ["med", "@klinis", "@cari", "@referensi", "@menu"]; hub.refreshNav(); redraw(); } }); return; }
		for (let i = 0; i < 5; i++) { const id = u.bottom[i], s = slots.createEl("label", { cls: "mp-atl-s" }); if (!id || id[0] === "@") setIcon(s.createSpan("ic"), !id ? "plus" : id === "@cari" ? "search" : id === "@aksi" ? "plus" : KEL.get(id.slice(1))?.ic ?? "layout-grid"); else s.appendChild(ikonHalaman(id)); s.createSpan({ text: id ? bnavName(id) : "Kosong" }); const x = s.createEl("select", { attr: { "aria-label": `Slot ${i + 1}` } }); x.createEl("option", { text: "— kosong —", value: "" }); for (const q of pilih) { const o = x.createEl("option", { text: bnavName(q), value: q }); if (q === id) o.selected = true; } x.onchange = () => { const v = x.value as BnavId, b = [...u.bottom]; if (v) { const j = b.indexOf(v); if (j >= 0 && j !== i) b[j] = b[i]; b[i] = v; } else b.splice(i, 1); u.bottom = b.filter(Boolean).slice(0, 5); hub.refreshNav(); save(); drawSlots(); }; }
		dsBtn(slots, "Susunan bawaan", { icon: "rotate-ccw", variant: "ghost", size: "sm", on: () => { u.bottom = []; hub.refreshNav(); redraw(); } });
	}; drawSlots();
	const fv = k.createDiv("mp-atl-r is-kol"), ft = fv.createDiv("mp-atl-t"); ft.createDiv({ cls: "n", text: "Modul favorit" }); ft.createDiv({ cls: "s", text: "Muncul di sidebar, lembar menu, dan pencarian. Urutannya bisa diseret di sidebar." }); const fl = fv.createDiv("mp-atl-fv");
	const drawFav = () => { fl.empty(); for (const p of hub.navData.favPages) { const b = fl.createSpan("mp-atl-f"); b.appendChild(ikonHalaman(p)); b.createSpan({ text: modName(p) }); dsIconBtn(b, "x", `Hapus ${modName(p)}`, () => { hub.toggleFav(p); drawFav(); }, { size: "sm" }); } const s = fl.createEl("select", { cls: "mp-ds-input", attr: { "aria-label": "Tambah favorit" } }); s.createEl("option", { text: "Tambah modul…", value: "" }); for (const q of PUSAT) { const g = s.createEl("optgroup", { attr: { label: q.t } }); for (const p of pagesOf(q)) if (PAGES[p] && !hub.isFav(p)) g.createEl("option", { text: modName(p), value: p }); } s.onchange = () => { if (s.value) { hub.toggleFav(s.value as Page); drawFav(); } }; }; drawFav();
	// ------------------------------------------------------------ peran
	const pr = card(w, { title: "Atur sesuai peran", icon: "user-round-cog", sub: "Menata favorit, navigasi bawah, mode kerja, dan widget “Ruang kerja saya”. Susunan beranda asli tidak berubah." }).createDiv("mp-atl-p");
	const pakai = (x: UiPreset) => {
		const prev = JSON.stringify({ u, f: hub.navData.favPages }); Object.assign(u, { fz: 1, anim: "penuh", toolbar: "lengkap", tabs: "otomatis" }, x.set, { preset: x.id }); if (x.fav.length) { const g = hub.navData.favPages; g.splice(0, g.length, ...x.fav.filter((p) => PAGES[p])); }
		setHomeMode(hub, x.mode); applyHomePreset(hub, x.home); hub.refreshNav(); redraw();
		dsToast(hub.contentEl, `“${x.t}” diterapkan`, { kind: "success", ms: 6000, action: { label: "Urungkan", on: () => { const o = JSON.parse(prev) as { u: UiPrefs; f: Page[] }; S.ui = o.u; hub.navData.favPages.splice(0, 99, ...o.f); hub.refreshNav(); redraw(); } } });
	};
	for (const x of UI_PRESETS) { const b = pr.createEl("button", { cls: "mp-atl-pb" + (u.preset === x.id ? " is-on" : ""), attr: { type: "button" } }); tile(b, x.icon, 36); const t = b.createSpan(); t.createSpan({ cls: "n", text: x.t }); t.createSpan({ cls: "s", text: x.d }); b.onclick = () => pakai(x); }
	// ------------------------------------------------------------ privasi & perangkat
	const q = card(w, { title: "Privasi & perangkat", icon: "shield-check" });
	baris(q, "Mode privasi", `Nama dan No. RM disamarkan sampai disentuh. Pintasan ${keyText(keyOf(P, "privasi")).join(" ")}`, (h) => saklar(h, "Mode privasi", u.privacy, (v) => { u.privacy = v; save(); }));
	baris(q, "Mode hemat", "Untuk perangkat terbatas: lebih sedikit tab disimpan di memori, tanpa efek, model 3D ringan", (h) => saklar(h, "Mode hemat", u.hemat, (v) => { u.hemat = v; if (v) { u.anim = "mati"; P.data.settings.anatHD = false; } redraw(); }));
	// ------------------------------------------------------------ pintasan
	if (!narrow) {
		const ks = card(w, { title: "Pintasan papan ketik", icon: "keyboard", sub: "Klik lalu tekan kombinasi baru. Berlaku saat fokus di MedPro, jadi tidak mengganggu pintasan Obsidian.", right: (h) => void dsBtn(h, "Bawaan", { icon: "rotate-ccw", variant: "ghost", size: "sm", on: () => { u.keys = {}; redraw(); } }) }).createDiv("mp-atl-k");
		const clash = (id: KeyId, v: string) => (Object.keys(DEF_KEYS) as KeyId[]).find((x) => x !== id && keyOf(P, x) === v);
		for (const id of Object.keys(DEF_KEYS) as KeyId[]) {
			const r = ks.createDiv("mp-atl-kr"); r.createSpan({ text: KEY_LABEL[id] }); const b = r.createEl("button", { attr: { type: "button", "aria-label": `Ubah pintasan ${KEY_LABEL[id]}` } }), show = () => { b.empty(); b.removeClass("is-rec"); for (const t of keyText(keyOf(P, id))) b.createEl("kbd", { text: t }); }; show();
			b.onclick = () => { b.empty(); b.addClass("is-rec"); b.setText("Tekan kombinasi…"); b.onkeydown = (e) => { e.preventDefault(); e.stopPropagation(); if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return; b.onkeydown = null; if (e.key === "Escape") { show(); return; } const v = keyFrom(e), c2 = clash(id, v); if (c2) { show(); dsToast(hub.contentEl, `${keyText(v).join(" ")} sudah dipakai untuk “${KEY_LABEL[c2]}”`, { kind: "warning" }); return; } u.keys[id] = v; save(); show(); }; b.onblur = () => { b.onkeydown = null; show(); }; };
		}
	}
	note(w, "Warna, bentuk kartu, ikon, dan susunan halaman mengikuti MedPro 5.13. Isi medis tidak berubah oleh setelan di halaman ini.", "blue");
}
