/**
 * MedPro 3.10 — Gambar penyakit dari Wikipedia/Wikimedia Commons.
 * Dimuat saat halaman penyakit dibuka (butuh internet), TIDAK dibundel ke plugin sehingga plugin tetap ringan.
 * Hanya berkas yang tersimpan di Wikimedia Commons dengan lisensi bebas (CC BY, CC BY-SA, CC0, domain publik) yang
 * ditampilkan, lengkap dengan atribusi pembuat, lisensi, dan tautan sumber sesuai syarat lisensinya.
 * Gambar non-bebas (fair use) di Wikipedia otomatis tidak dipakai.
 */
import { Notice, requestUrl, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import type { Disease } from "./med-dis";
import { store } from "./kit";

export interface WImg { f: string; thumb: string; full: string; w: number; h: number; lic: string; licUrl: string; artist: string; desc: string; page: string }
interface WEntry { t: string; lang: string; url: string; at: number; imgs: WImg[] }
interface IP { on: boolean; blurAll: boolean; ov: Record<string, string>; hide: Record<string, string[]> }
const ip = (hub: HubView) => store<IP>(hub, "dzimg", () => ({ on: true, blurAll: false, ov: {}, hide: {} }));
const UA = { "Api-User-Agent": "MedProAllInOne/3.10 (Obsidian plugin; edukasi medis)" };
const LS = "medpro-dzimg-v1:";
const MEM = new Map<string, WEntry>();
const FREE = /^(cc[ -]?by|cc[ -]?by[ -]?sa|cc0|public domain|pd|attribution|gfdl|no restrictions)/i;
const JUNK = /(icon|logo|symbol|commons-|wiki(media|pedia|data|books|quote|source|versity)|question_book|ambox|edit-clear|padlock|flag[ _]of|crystal[ _]clear|nuvola|portal|disambig|text[-_]document|folder|red_pog|blue_pencil|oojs|lock-|sound-|speaker|star[ _]of[ _]life|loudspeaker|increase|decrease|steady|arrow|map[ _]of|location[ _]map|people[ _]icon|medical[ _]icon|hss|audio|\.ogg|\.ogv|\.webm|\.mid)/i;
const SENS = /sifilis|gonore|herpes genital|kondiloma|uretritis|vagin|vulva|penis|skrotum|testis|anal|hemoroid|ims\b|seksual|kekerasan|forensik|luka|bakar|gangren|ulkus|nekro|trauma|mutilasi/i;

const clean = (s: string) => s.replace(/\s*\([^)]*\)/g, "").split(/\s+\/\s+|;|,/)[0].replace(/\s*&\s*/g, " and ").trim();
/** Teks polos dari HTML metadata Commons (DOMParser: tidak menjalankan skrip & tidak memuat gambar). */
const plain = (h: string) => (new DOMParser().parseFromString(h, "text/html").body.textContent ?? "").replace(/\s+/g, " ").trim();
const safe = (u: unknown) => (typeof u === "string" && /^https:\/\/[a-z0-9.-]*(wikipedia|wikimedia)\.org\//i.test(u) ? u : "");
const safeLic = (u: unknown) => (typeof u === "string" && /^https?:\/\//i.test(u) && !/^javascript:/i.test(u) ? u.replace(/^http:/, "https:") : "");
const cacheGet = (id: string): WEntry | null => { const m = MEM.get(id); if (m) return m; try { const r = window.localStorage.getItem(LS + id); if (r) { const v = JSON.parse(r) as WEntry; MEM.set(id, v); return v; } } catch { /* */ } return null; };
const cachePut = (id: string, v: WEntry) => { MEM.set(id, v); try { window.localStorage.setItem(LS + id, JSON.stringify(v)); } catch { /* penuh */ } };
export const clearImgCache = (id?: string) => { if (id) { MEM.delete(id); try { window.localStorage.removeItem(LS + id); } catch { /* */ } return; } MEM.clear(); try { for (const k of Object.keys(window.localStorage)) if (k.startsWith(LS)) window.localStorage.removeItem(k); } catch { /* */ } };

async function getJson(url: string): Promise<any> {
	const r = await requestUrl({ url, headers: UA, throw: false });
	if (r.status >= 400) throw new Error(`HTTP ${r.status}`);
	return r.json;
}
/** Cari artikel & daftar gambarnya di satu Wikipedia (en/id). */
async function article(lang: string, query: string, exact: boolean): Promise<{ t: string; url: string; files: string[] } | null> {
	const base = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&origin=*&prop=pageimages|images|info&piprop=name&imlimit=40&inprop=url`;
	const url = exact ? `${base}&titles=${encodeURIComponent(query)}` : `${base}&generator=search&gsrlimit=1&gsrnamespace=0&gsrsearch=${encodeURIComponent(query)}`;
	const j = await getJson(url);
	const pg = (j?.query?.pages ?? []).find((x: any) => !x.missing && !x.invalid);
	if (!pg) return null;
	const files: string[] = [];
	if (pg.pageimage) files.push("File:" + pg.pageimage);
	for (const im of pg.images ?? []) { const t = String(im.title); if (!/\.(jpe?g|png|svg|webp|tiff?|gif)$/i.test(t) || JUNK.test(t)) continue; const n = "File:" + t.replace(/^[^:]+:/, ""); if (!files.includes(n)) files.push(n); }
	return { t: pg.title, url: safe(pg.fullurl) || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(pg.title)}`, files: files.slice(0, 14) };
}
/** Ambil info lisensi dari Commons; berkas non-Commons (fair use lokal) otomatis tersaring. */
async function commons(files: string[]): Promise<WImg[]> {
	if (!files.length) return [];
	const j = await getJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=900&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription|UsageTerms&titles=${encodeURIComponent(files.join("|"))}`);
	const byTitle = new Map<string, any>();
	for (const p of j?.query?.pages ?? []) byTitle.set(p.title, p);
	for (const n of j?.query?.normalized ?? []) { const p = byTitle.get(n.to); if (p) byTitle.set(n.from, p); }
	const out: WImg[] = [];
	for (const f of files) {
		const p = byTitle.get(f); const ii = p?.imageinfo?.[0]; if (!ii || p.missing) continue;
		const em = ii.extmetadata ?? {}; const lic = plain(em.LicenseShortName?.value ?? em.UsageTerms?.value ?? "");
		if (!FREE.test(lic)) continue;
		if ((ii.width ?? 0) < 160 || (ii.height ?? 0) < 120) continue;
		if (!/^image\//.test(ii.mime ?? "image/")) continue;
		const thumb = safe(ii.thumburl ?? ii.url), full = safe(ii.url); if (!thumb || !full) continue;
		out.push({ f: p.title, thumb, full, w: ii.width, h: ii.height, lic, licUrl: safeLic(em.LicenseUrl?.value), artist: plain(em.Artist?.value ?? em.Credit?.value ?? "") || "Wikimedia Commons", desc: plain(em.ImageDescription?.value ?? "").slice(0, 280), page: safe(ii.descriptionurl) || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}` });
		if (out.length >= 8) break;
	}
	return out;
}
export async function fetchImages(hub: HubView, d: Disease, force = false): Promise<WEntry> {
	if (!force) { const c = cacheGet(d.id); if (c && Date.now() - c.at < 60 * 86400000) return c; }
	const ov = ip(hub).ov[d.id];
	const tries: [string, string, boolean][] = ov ? [[ov.startsWith("id:") ? "id" : "en", ov.replace(/^(id|en):/, ""), true]] : [["en", clean(d.en || d.name), true], ["en", clean(d.en || d.name), false], ["id", clean(d.name), false]];
	let best: WEntry | null = null;
	for (const [lang, q, exact] of tries) {
		if (!q) continue;
		const a = await article(lang, q, exact).catch(() => null);
		if (!a) continue;
		const imgs = await commons(a.files);
		const e: WEntry = { t: a.t, lang, url: a.url, at: Date.now(), imgs };
		if (!best || imgs.length > best.imgs.length) best = e;
		if (imgs.length >= 2) break;
	}
	const res = best ?? { t: "", lang: "en", url: "", at: Date.now(), imgs: [] };
	cachePut(d.id, res);
	return res;
}

// ------------------------------------------------------------------ tampilan
export function dzGallery(hub: HubView, el: HTMLElement, d: Disease) {
	const P = ip(hub);
	const box = el.createDiv("mp-dzi");
	const h = box.createDiv("mp-dzi-h");
	h.createSpan({ cls: "mp-dzi-t", text: "🖼️ Gambar" });
	const src = h.createSpan({ cls: "mp-dzi-src" });
	const more = h.createEl("button", { cls: "mp-dzi-more", attr: { "aria-label": "Pengaturan gambar" } }); setIcon(more, "more-horizontal");
	const strip = box.createDiv("mp-dzi-strip");
	const menu = box.createDiv("mp-dzi-menu");
	more.onclick = () => { menu.toggleClass("is-open", !menu.hasClass("is-open")); };
	const drawMenu = () => {
		menu.empty();
		const tg = (on: boolean, t: string, f: () => void) => { const b = menu.createEl("button", { cls: "mp-dzi-opt" + (on ? " is-on" : "") }); b.createSpan({ cls: "mp-dzi-opt-c", text: on ? "✓" : "" }); b.createSpan({ text: t }); b.onclick = () => { f(); hub.plugin.requestSave(); hub.renderPage(); }; };
		tg(P.on, "Tampilkan gambar penyakit (butuh internet)", () => { P.on = !P.on; });
		tg(P.blurAll, "Samarkan semua gambar klinis (ketuk untuk melihat)", () => { P.blurAll = !P.blurAll; });
		const r = menu.createDiv("mp-dzi-ov");
		const i = r.createEl("input", { type: "text", attr: { placeholder: "Judul artikel Wikipedia lain, mis. Sciatica atau id:Nyeri punggung" } }); i.value = P.ov[d.id] ?? "";
		const go = r.createEl("button", { text: "Pakai" });
		go.onclick = () => { const v = i.value.trim(); if (v) P.ov[d.id] = v; else delete P.ov[d.id]; P.hide[d.id] = []; clearImgCache(d.id); hub.plugin.requestSave(); hub.renderPage(); };
		const rf = menu.createEl("button", { cls: "mp-dzi-opt", text: "🔄 Muat ulang gambar penyakit ini" }); rf.onclick = () => { clearImgCache(d.id); P.hide[d.id] = []; hub.renderPage(); };
		if (P.hide[d.id]?.length) { const un = menu.createEl("button", { cls: "mp-dzi-opt", text: `👁️ Tampilkan lagi ${P.hide[d.id].length} gambar yang disembunyikan` }); un.onclick = () => { P.hide[d.id] = []; hub.plugin.requestSave(); hub.renderPage(); }; }
	};
	drawMenu();
	if (!P.on) { box.addClass("is-off"); src.setText("dimatikan"); return; }
	for (let i = 0; i < 3; i++) strip.createDiv("mp-dzi-sk");
	const sens = P.blurAll || SENS.test(`${d.name} ${d.id}`) || d.sys === "reproduksi" || d.sys === "forensik";
	void fetchImages(hub, d).then((e) => {
		if (!box.isConnected) return;
		strip.empty();
		const imgs = e.imgs.filter((x) => !(P.hide[d.id] ?? []).includes(x.f));
		if (e.url) { src.empty(); const a = src.createEl("a", { text: `Wikipedia: ${e.t}`, href: e.url }); a.setAttr("target", "_blank"); }
		if (!imgs.length) {
			box.addClass("is-empty");
			const n = strip.createDiv("mp-dzi-none");
			n.createDiv({ text: e.t ? "Belum ada gambar berlisensi bebas untuk artikel ini." : "Artikel Wikipedia tidak ditemukan." });
			n.createDiv({ cls: "mp-dzi-hint", text: "Ketuk ⋯ untuk mencoba judul artikel lain." });
			return;
		}
		imgs.forEach((im, idx) => {
			const c = strip.createEl("button", { cls: "mp-dzi-it" + (sens ? " is-sens" : "") });
			const img = c.createEl("img", { attr: { src: im.thumb, alt: im.desc || d.name, loading: "lazy", referrerpolicy: "no-referrer" } });
			img.onerror = () => c.remove();
			if (sens) c.createDiv({ cls: "mp-dzi-veil", text: "👁️ Gambar klinis — ketuk untuk melihat" });
			c.createDiv({ cls: "mp-dzi-cap", text: `${im.artist.slice(0, 40)} · ${im.lic}` });
			c.onclick = () => { if (c.hasClass("is-sens")) { c.removeClass("is-sens"); return; } lightbox(hub, d, imgs, idx); };
		});
	}).catch((err) => {
		if (!box.isConnected) return;
		strip.empty(); box.addClass("is-empty");
		const n = strip.createDiv("mp-dzi-none");
		n.createDiv({ text: "Gambar tidak dapat dimuat (offline atau Wikipedia tidak terjangkau)." });
		n.createDiv({ cls: "mp-dzi-hint", text: String((err as Error)?.message ?? "") });
	});
}
function lightbox(hub: HubView, d: Disease, imgs: WImg[], start: number) {
	let i = start;
	const ov = document.body.createDiv("mp-dzi-lb");
	const close = () => { ov.remove(); document.removeEventListener("keydown", key, true); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
	document.addEventListener("keydown", key, true);
	ov.onclick = (e) => { if (e.target === ov) close(); };
	const fig = ov.createDiv("mp-dzi-lb-fig");
	const img = fig.createEl("img", { attr: { referrerpolicy: "no-referrer" } });
	const cap = ov.createDiv("mp-dzi-lb-cap");
	const x = ov.createEl("button", { cls: "mp-dzi-lb-x", attr: { "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = close;
	const pv = ov.createEl("button", { cls: "mp-dzi-lb-nav is-prev", attr: { "aria-label": "Sebelumnya" } }); setIcon(pv, "chevron-left");
	const nx = ov.createEl("button", { cls: "mp-dzi-lb-nav is-next", attr: { "aria-label": "Berikutnya" } }); setIcon(nx, "chevron-right");
	const go = (s: number) => { i = (i + s + imgs.length) % imgs.length; draw(); };
	pv.onclick = (e) => { e.stopPropagation(); go(-1); }; nx.onclick = (e) => { e.stopPropagation(); go(1); };
	img.onclick = () => fig.toggleClass("is-zoom", !fig.hasClass("is-zoom"));
	let sx = 0; ov.ontouchstart = (e) => { sx = e.touches[0].clientX; }; ov.ontouchend = (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60 && !fig.hasClass("is-zoom")) go(dx < 0 ? 1 : -1); };
	const draw = () => {
		const im = imgs[i]; fig.removeClass("is-zoom");
		img.src = im.thumb; img.alt = im.desc || d.name;
		cap.empty();
		cap.createDiv({ cls: "mp-dzi-lb-n", text: `${d.name} · ${i + 1}/${imgs.length}` });
		if (im.desc) cap.createDiv({ cls: "mp-dzi-lb-d", text: im.desc });
		const at = cap.createDiv("mp-dzi-lb-a");
		at.createSpan({ text: `Oleh ${im.artist} · ` });
		const l = at.createEl("a", { text: im.lic, href: im.licUrl || im.page }); l.setAttr("target", "_blank");
		at.createSpan({ text: " · " });
		const s = at.createEl("a", { text: "Sumber: Wikimedia Commons", href: im.page }); s.setAttr("target", "_blank");
		const act = cap.createDiv("mp-dzi-lb-act");
		const full = act.createEl("a", { text: "Buka resolusi penuh", href: im.full }); full.setAttr("target", "_blank");
		const hide = act.createEl("button", { text: "Sembunyikan gambar ini (tidak relevan)" });
		hide.onclick = () => { const P = ip(hub); (P.hide[d.id] ??= []).push(im.f); hub.plugin.requestSave(); new Notice("Gambar disembunyikan untuk penyakit ini"); close(); hub.renderPage(); };
		pv.toggleClass("is-hidden", imgs.length < 2); nx.toggleClass("is-hidden", imgs.length < 2);
	};
	draw();
}
