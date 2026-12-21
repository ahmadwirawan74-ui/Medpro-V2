/**
 * MedPro 8 — Pusat tampilan: semua pilihan antarmuka di satu halaman. Perubahan langsung terlihat.
 * Preset per peran bisa dipratinjau (arahkan / fokuskan) sebelum diterapkan, dan semuanya bisa dikembalikan ke bawaan.
 */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { dsConfirm, dsToast } from "../ui/ds";
import { medIcon } from "../ui/icons";
import { btn, head, ib, pane, seg, tag } from "../ui/kit8";
import { normTheme, type MedProTheme } from "../theme";
import { applyHomePreset } from "../home/engine";
import { bnavName, drawBottomNav } from "./bottomnav";
import { setHomeMode } from "./mode";
import { modColor, modIcon, modName, NAV_TREE } from "./modul";
import { ACCENTS, defPrefs, DEF_KEYS, KEY_LABEL, keyFrom, keyOf, keyText, ui, UI_PRESETS, type BnavId, type KeyId, type UiPrefs, type UiPreset } from "./prefs";

const D = { compact: ".86", balanced: "1", comfy: "1.16" }, R = { tegas: ".45", normal: "1", lembut: "1.4" };
export function renderTampilan(hub: HubView, el: HTMLElement) {
	const P = hub.plugin, u = ui(P), narrow = hub.contentEl.hasClass("mp-narrow");
	const save = () => { P.requestSave(); P.applyTheme(); }; const redraw = () => { save(); hub.renderPage(); };
	const act = head(el, { icon: "tampilan", title: "Pusat tampilan", sub: "Perubahan langsung berlaku dan ikut tersimpan bersama data MedPro. Isi medis tidak berubah." });
	btn(act, "Kembalikan ke bawaan", "rotate-ccw", async () => {
		if (!(await dsConfirm(hub.contentEl, { title: "Kembalikan tampilan ke bawaan?", message: "Tema, huruf, kepadatan, navigasi bawah, dan pintasan kembali ke setelan awal. Data medis, favorit, dan susunan beranda tidak berubah.", confirm: "Kembalikan" }))) return;
		const prev = JSON.stringify(u); (P.data.settings as { ui?: UiPrefs }).ui = defPrefs(); P.data.settings.theme = "pro"; hub.refreshNav(); redraw();
		dsToast(hub.contentEl, "Tampilan kembali ke bawaan", { kind: "success", action: { label: "Urungkan", on: () => { (P.data.settings as { ui?: UiPrefs }).ui = JSON.parse(prev) as UiPrefs; hub.refreshNav(); redraw(); } }, ms: 6000 });
	}, "ghost", { sm: true });
	const w = el.createDiv("mpu-tp"), L = w.createDiv("mpu-tp-l"), pvw = w.createDiv("mpu-tp-r");
	const line = (h: HTMLElement, t: string, s: string, build: (c: HTMLElement) => void) => { const r = h.createDiv("mpu-opt"); const x = r.createDiv("mpu-opt-t"); x.createDiv({ text: t }); if (s) x.createDiv({ cls: "mpu-opt-s", text: s }); build(r.createDiv("mpu-opt-c")); return r; };
	const sw = (h: HTMLElement, label: string, val: boolean, on: (v: boolean) => void) => { const b = h.createEl("button", { cls: "mpu-sw" + (val ? " is-on" : ""), attr: { type: "button", role: "switch", "aria-checked": String(val), "aria-label": label } }); b.onclick = () => { const v = !b.hasClass("is-on"); b.toggleClass("is-on", v); b.setAttr("aria-checked", String(v)); on(v); }; return b; };
	const range = (h: HTMLElement, label: string, v: number, min: number, max: number, step: number, fmt: (n: number) => string, on: (n: number) => void) => { const i = h.createEl("input", { type: "range", attr: { min: String(min), max: String(max), step: String(step), "aria-label": label } }); i.value = String(v); const o = h.createSpan({ cls: "mpu-opt-v", text: fmt(v) }); i.oninput = () => { o.setText(fmt(+i.value)); on(+i.value); preview(); }; };

	// ------------------------------------------------------------ preset per peran
	const pr = pane(L, { title: "Preset per peran", icon: "toga", sub: "Mengatur beranda, mode kerja, kepadatan, navigasi bawah, dan favorit sekaligus" }).createDiv("mpu-presets");
	for (const x of UI_PRESETS) {
		const b = pr.createEl("button", { cls: "mpu-preset" + (u.preset === x.id ? " is-on" : ""), attr: { type: "button" } }); medIcon(b, x.icon, 22); const t = b.createSpan(); t.createSpan({ cls: "mpu-preset-t", text: x.t }); t.createSpan({ cls: "mpu-preset-d", text: x.d });
		b.onmouseenter = () => preview(x); b.onfocus = () => preview(x); b.onmouseleave = () => preview(); b.onclick = () => apply(x);
	}
	const apply = (x: UiPreset) => {
		const prev = JSON.stringify({ u, f: hub.navData.favPages }); Object.assign(u, { dens: "compact", fz: 1, anim: "penuh", toolbar: "lengkap", tabs: "otomatis", rad: "normal" }, x.set, { preset: x.id });
		if (x.fav.length) { const f = hub.navData.favPages; f.splice(0, f.length, ...x.fav.filter((p) => PAGES[p])); }
		setHomeMode(hub, x.mode); applyHomePreset(hub, x.home); hub.refreshNav(); redraw();
		dsToast(hub.contentEl, `Preset “${x.t}” diterapkan`, { kind: "success", ms: 6000, action: { label: "Urungkan", on: () => { const o = JSON.parse(prev) as { u: UiPrefs; f: Page[] }; (P.data.settings as { ui?: UiPrefs }).ui = o.u; hub.navData.favPages.splice(0, 99, ...o.f); hub.refreshNav(); redraw(); } } });
	};
	// ------------------------------------------------------------ warna
	const c = pane(L, { title: "Tema & warna", icon: "tampilan" });
	const th = normTheme(P.data.settings.theme), tg = c.createDiv({ cls: "mpu-themes", attr: { role: "radiogroup", "aria-label": "Tema" } });
	for (const [id, l, cls] of [["pro", "Ikut Obsidian", "is-auto"], ["pro-light", "Terang", "is-light"], ["pro-dark", "Gelap", "is-dark2"], ["pro-amoled", "AMOLED", "is-amoled"]] as [MedProTheme, string, string][]) { const b = tg.createEl("button", { cls: "mpu-theme " + cls + (th === id ? " is-on" : ""), attr: { type: "button", role: "radio", "aria-checked": String(th === id) } }); const m = b.createDiv("mpu-theme-m"); m.createDiv("a"); const z = m.createDiv("b"); z.createDiv(); z.createDiv(); z.createDiv(); b.createSpan({ text: l }); b.onclick = () => { P.applyTheme(id); hub.renderPage(); }; }
	line(c, "Warna aksen", "Tombol utama, fokus, dan pilihan. Warna modul dan warna status klinis tetap.", (h) => { const r = h.createDiv({ cls: "mpu-accs", attr: { role: "radiogroup", "aria-label": "Warna aksen" } }); for (const [v, n] of ACCENTS) { const b = r.createEl("button", { cls: "mpu-acc" + (u.accent === v ? " is-on" : ""), attr: { type: "button", role: "radio", "aria-checked": String(u.accent === v), "aria-label": n, title: n } }); b.style.background = v; b.onclick = () => { u.accent = v; redraw(); }; } });
	line(c, "Pratinjau desain 8.0", "Classic Reborn: A Original Classic · B Classic Reborn · C Classic Reborn Plus. Tata letak beranda dan data tidak diubah.", (h) => void seg(h, [["", "Mati"], ["a", "A"], ["b", "B"], ["c", "C"]] as const, u.cr ?? "", (v) => { u.cr = v; save(); hub.refreshNav(); hub.renderPage(); }, "Pratinjau desain 8.0"));
	line(c, "Kontras tinggi", "Teks dan garis lebih tegas untuk layar redup atau luar ruangan", (h) => void sw(h, "Kontras tinggi", u.hc, (v) => { u.hc = v; save(); }));
	// ------------------------------------------------------------ teks & ruang
	const f = pane(L, { title: "Teks & kepadatan", icon: "dokumen", sub: narrow ? "Setelan untuk HP" : "Setelan untuk layar lebar; HP diatur dari HP" });
	const zk = narrow ? "fzHp" : "fz", dk = narrow ? "densHp" : "dens";
	line(f, "Ukuran teks", "Tidak mengubah kepadatan", (h) => range(h, "Ukuran teks", u[zk], .88, 1.35, .02, (n) => Math.round(n * 100) + "%", (n) => { u[zk] = n; save(); }));
	line(f, "Jenis huruf", "", (h) => void seg(h, [["inter", "Inter"], ["sistem", "Huruf sistem"], ["obsidian", "Ikut Obsidian"]] as const, u.font, (v) => { u.font = v; save(); preview(); }, "Jenis huruf"));
	line(f, "Kepadatan", "Tinggi baris, jarak, dan tombol", (h) => void seg(h, [["compact", "Padat"], ["balanced", "Seimbang"], ["comfy", "Lega"]] as const, u[dk], (v) => { u[dk] = v; save(); preview(); }, "Kepadatan"));
	line(f, "Sudut", "", (h) => void seg(h, [["tegas", "Tegas"], ["normal", "Normal"], ["lembut", "Lembut"]] as const, u.rad, (v) => { u.rad = v; save(); preview(); }, "Sudut"));
	line(f, "Gerak", "Setelan “kurangi gerak” di perangkat selalu dihormati", (h) => void seg(h, [["penuh", "Penuh"], ["halus", "Halus"], ["mati", "Mati"]] as const, u.anim, (v) => { u.anim = v; save(); }, "Gerak"));
	// ------------------------------------------------------------ kerangka
	const k = pane(L, { title: "Navigasi", icon: "peta" });
	if (!narrow) { line(k, "Lebar sidebar", "Bisa juga ditarik langsung dari tepinya", (h) => range(h, "Lebar sidebar", u.navW, 200, 340, 4, (n) => n + " px", (n) => { u.navW = n; save(); })); line(k, "Tab internal", "Otomatis: bilah tab muncul saat ada dua tab atau lebih", (h) => void seg(h, [["otomatis", "Otomatis"], ["selalu", "Selalu"], ["mati", "Mati"]] as const, u.tabs, (v) => { u.tabs = v; save(); hub.syncTop(); }, "Tab internal")); }
	line(k, "Bilah atas ringkas", "Sembunyikan teks di kolom cari, profil, dan pasien aktif", (h) => void sw(h, "Bilah atas ringkas", u.toolbar === "ringkas", (v) => { u.toolbar = v ? "ringkas" : "lengkap"; save(); }));
	// navigasi bawah HP: lima slot
	const bn = k.createDiv("mpu-opt is-col"); const bt = bn.createDiv("mpu-opt-t"); bt.createDiv({ text: "Navigasi bawah HP" }); bt.createDiv({ cls: "mpu-opt-s", text: "Maksimal lima. Ketuk slot untuk menggantinya." });
	const slots = bn.createDiv("mpu-slots"); const choices: BnavId[] = ["med", "@cari", "@aksi", "@menu", ...NAV_TREE.flatMap((x) => x.subs.flatMap((y) => y[1])), "magenda", "mpomodoro", "mfavorit"];
	const drawSlots = () => { slots.empty(); for (let i = 0; i < 5; i++) { const id = u.bottom[i]; const s = slots.createEl("label", { cls: "mpu-slot" }); if (id) { if (id.startsWith("@")) medIcon(s, id === "@cari" ? "search" : id === "@aksi" ? "plus" : "layout-grid", 20); else { s.style.setProperty("--mp-mod", modColor(id as Page)); medIcon(s, modIcon(id as Page), 20); } } else medIcon(s, "plus", 18); s.createSpan({ text: id ? bnavName(id) : "Kosong" }); const sel = s.createEl("select", { attr: { "aria-label": `Slot ${i + 1}` } }); sel.createEl("option", { text: "— kosong —", value: "" }); for (const c2 of choices) { const o = sel.createEl("option", { text: bnavName(c2), value: c2 }); if (c2 === id) o.selected = true; } sel.onchange = () => { const v = sel.value as BnavId; const b = [...u.bottom]; if (v) { const j = b.indexOf(v); if (j >= 0 && j !== i) b[j] = b[i]; b[i] = v; } else b.splice(i, 1); u.bottom = b.filter(Boolean).slice(0, 5); if (!u.bottom.includes("@menu")) { if (u.bottom.length >= 5) u.bottom[4] = "@menu"; else u.bottom.push("@menu"); } save(); drawSlots(); hub.refreshNav(); }; } }; drawSlots();
	// favorit
	const fv = k.createDiv("mpu-opt is-col"); const ft = fv.createDiv("mpu-opt-t"); ft.createDiv({ text: "Modul favorit" }); ft.createDiv({ cls: "mpu-opt-s", text: "Muncul di sidebar, lembar menu, dan palet. Urutannya bisa diseret di sidebar." }); const fl = fv.createDiv("mpu-favs");
	const drawFav = () => { fl.empty(); for (const p of hub.navData.favPages) { const b = fl.createSpan("mpu-fav"); b.style.setProperty("--mp-mod", modColor(p)); medIcon(b, modIcon(p), 16); b.createSpan({ text: modName(p) }); ib(b, "x", `Hapus ${modName(p)}`, () => { hub.toggleFav(p); drawFav(); }); } const s = fl.createEl("select", { cls: "mpu-fav-add", attr: { "aria-label": "Tambah favorit" } }); s.createEl("option", { text: "Tambah modul…", value: "" }); for (const c2 of NAV_TREE) { const g = s.createEl("optgroup", { attr: { label: c2.t } }); for (const p of c2.subs.flatMap((y) => y[1])) if (!hub.isFav(p)) g.createEl("option", { text: modName(p), value: p }); } s.onchange = () => { if (s.value) { hub.toggleFav(s.value as Page); drawFav(); } }; }; drawFav();
	// ------------------------------------------------------------ privasi & perangkat
	const q = pane(L, { title: "Privasi & perangkat", icon: "imun" });
	line(q, "Mode privasi", `Nama dan No. RM disamarkan sampai disentuh. Pintasan ${keyText(keyOf(P, "privasi")).join(" ")}`, (h) => void sw(h, "Mode privasi", u.privacy, (v) => { u.privacy = v; save(); }));
	line(q, "Mode hemat", "Untuk perangkat terbatas: lebih sedikit tab disimpan di memori, tanpa efek, model 3D ringan", (h) => void sw(h, "Mode hemat", u.hemat, (v) => { u.hemat = v; if (v) { u.anim = "mati"; P.data.settings.anatHD = false; } redraw(); }));
	// ------------------------------------------------------------ pintasan
	if (!narrow) {
		const ks = pane(L, { title: "Pintasan keyboard", icon: "kuis", sub: "Klik lalu tekan kombinasi baru. Berlaku saat fokus di MedPro, jadi tidak mengganggu pintasan Obsidian.", right: (h) => btn(h, "Bawaan", "rotate-ccw", () => { u.keys = {}; redraw(); }, "ghost", { sm: true }) }).createDiv("mpu-keys");
		const clash = (id: KeyId, v: string) => (Object.keys(DEF_KEYS) as KeyId[]).find((x) => x !== id && keyOf(P, x) === v);
		for (const id of Object.keys(DEF_KEYS) as KeyId[]) {
			const r = ks.createDiv("mpu-key"); r.createSpan({ text: KEY_LABEL[id] }); const b = r.createEl("button", { attr: { type: "button", "aria-label": `Ubah pintasan ${KEY_LABEL[id]}` } }); const show = () => { b.empty(); b.removeClass("is-rec"); for (const t of keyText(keyOf(P, id))) b.createEl("kbd", { text: t }); }; show();
			b.onclick = () => { b.empty(); b.addClass("is-rec"); b.setText("Tekan kombinasi…"); b.onkeydown = (e) => { e.preventDefault(); e.stopPropagation(); if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return; b.onkeydown = null; if (e.key === "Escape") { show(); return; } const v = keyFrom(e), c2 = clash(id, v); if (c2) { show(); dsToast(hub.contentEl, `${keyText(v).join(" ")} sudah dipakai untuk “${KEY_LABEL[c2]}”`, { kind: "warning" }); return; } u.keys[id] = v; save(); show(); }; b.onblur = () => { b.onkeydown = null; show(); }; };
		}
	}
	// ------------------------------------------------------------ pratinjau
	const box = pvw.createDiv("mpu-tp-pv");
	const preview = (x?: UiPreset) => {
		box.empty(); const z = { ...u, ...(x?.set ?? {}) } as UiPrefs, s = box.createDiv("mpu-pvbox"); s.style.setProperty("--mp-fz", String(narrow ? z.fzHp : z.fz)); s.style.setProperty("--mp-d", D[narrow ? z.densHp : z.dens]); s.style.setProperty("--mp-rz", R[z.rad]); s.style.setProperty("--mp-acc", z.accent); s.style.setProperty("--mp-mod", modColor("medpenyakit"));
		s.createDiv({ cls: "mpu-pvbox-c", text: x ? `Pratinjau preset ${x.t}` : "Pratinjau" }); const p = s.createDiv("mpu-pane"); const h = p.createDiv("mpu-pane-h"); medIcon(h.createSpan("mpu-pane-ic"), "paru", 18); h.createDiv({ cls: "mpu-pane-t", text: "Contoh panel" }); const b = p.createDiv("mpu-pane-b");
		for (const [a, c2] of [["Baris pertama", "J18.9"], ["Baris kedua", "J45"], ["Baris ketiga", "A15.0"]]) { const r = b.createDiv("mpu-row"); r.createSpan({ text: a }); tag(r, c2, { code: true }); }
		const g = b.createDiv("mpu-pvbox-b"); btn(g, "Aksi utama", "check", () => undefined, "primary"); btn(g, "Sekunder", "", () => undefined); const ic = s.createDiv("mpu-pvbox-n"); for (const id of z.bottom) { const n = ic.createSpan(); if (id.startsWith("@")) medIcon(n, id === "@cari" ? "search" : id === "@aksi" ? "plus" : "layout-grid", 18); else { n.style.setProperty("--mp-mod", modColor(id as Page)); medIcon(n, modIcon(id as Page), 18); } n.createSpan({ text: bnavName(id).split(" ")[0] }); }
	}; preview(); void drawBottomNav;
}
