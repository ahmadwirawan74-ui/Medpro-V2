/**
 * MedPro 3.0 — gambar medis ASLI (rontgen, CT, MRI, funduskopi, otoskopi, USG) dari Wikimedia Commons.
 * Hanya gambar berlisensi bebas (domain publik, CC0, CC BY, CC BY-SA, GFDL) yang ditampilkan — dicek saat diunduh lewat
 * API Commons (extmetadata). Gambar disimpan di folder plugin agar bisa dilihat offline. Setiap gambar mencantumkan
 * pembuat, lisensi, tautan sumber, dan tombol "Buka di Radiopaedia" untuk kasus serupa.
 */
import { Modal, normalizePath, requestUrl } from "obsidian";
import type MedProPlugin from "../main";
import { openUrl, radiopaedia } from "./ctx";

export interface ImgInfo { title: string; thumb: string; local?: string; page: string; lic: string; artist: string; w?: number; h?: number }
interface CatItem { cap: string; file?: string; q?: string; rp: string }
/** Katalog gambar (berkas Commons + kata kunci cadangan bila berkas berganti nama). */
export const CAT: Record<string, CatItem> = {
	"cxr": { cap: "Foto toraks PA normal", file: "Normal posteroanterior (PA) chest radiograph (X-ray).jpg", rp: "normal chest x-ray" },
	"cxr-lat": { cap: "Foto toraks lateral normal", file: "Normal lateral chest radiograph (X-ray).jpg", rp: "normal lateral chest x-ray" },
	"cxr-med": { cap: "Struktur mediastinum pada foto toraks (beranotasi)", file: "Mediastinal structures on chest X-ray, annotated.jpg", rp: "mediastinal contours chest x-ray" },
	"cardiomegali": { cap: "Kardiomegali pada foto toraks", file: "Cardiomegally.PNG", q: "cardiomegaly chest radiograph", rp: "cardiomegaly" },
	"colles": { cap: "Fraktur Colles (radius distal) + fraktur stiloid ulna", file: "Collesfracture.jpg", q: "Colles fracture x-ray", rp: "Colles fracture" },
	"suprakondiler": { cap: "Fraktur suprakondiler humerus pada anak (panah)", file: "Supracondylar09.JPG", q: "supracondylar fracture x-ray child", rp: "supracondylar humeral fracture" },
	"kolum-femur": { cap: "Fraktur kolum femur", file: "Neck of Femur fracture Right side in a 80 years old female patient.png", q: "femoral neck fracture x-ray", rp: "neck of femur fracture" },
	"klavikula": { cap: "Fraktur klavikula", q: "clavicle fracture x-ray", rp: "clavicle fracture" },
	"pelvis": { cap: "Foto panggul AP", file: "X-ray of a normal hip.jpg", rp: "pelvis radiograph" },
	"apendisitis-ct": { cap: "CT apendisitis akut (apendiks membesar)", file: "CT scan of the abdomen showing acute appendicitis.jpg", q: "appendicitis CT", rp: "acute appendicitis" },
	"apendisitis-ct2": { cap: "CT apendisitis (James Heilman)", file: "Appendicitis.png", rp: "acute appendicitis" },
	"batu-ginjal": { cap: "Batu ginjal/ureter pada CT", q: "kidney stone CT scan", rp: "urolithiasis" },
	"hernia": { cap: "Hernia inguinalis", q: "inguinal hernia CT", rp: "inguinal hernia" },
	"splenomegali": { cap: "Splenomegali", q: "splenomegaly CT", rp: "splenomegaly" },
	"hepatomegali": { cap: "Hepatomegali", q: "hepatomegaly CT", rp: "hepatomegaly" },
	"pneumotoraks": { cap: "Pneumotoraks pada foto toraks", q: "pneumothorax chest X-ray", rp: "pneumothorax" },
	"fundus": { cap: "Funduskopi normal (diskus optikus, makula, pembuluh retina)", file: "Fundus photograph of normal left eye.jpg", rp: "normal fundus" },
	"papiledema": { cap: "Papiledema (diskus optikus membengkak, batas kabur)", file: "Papilledema.jpg", rp: "papilloedema" },
	"retinopati-dm": { cap: "Retinopati diabetik (eksudat keras, mikroaneurisma, perdarahan)", file: "Fundus - diabetic retinopathy.png", rp: "diabetic retinopathy" },
	"retinopati-pro": { cap: "Retinopati diabetik proliferatif", file: "Fundus Proliferative retinopathy EDA01.JPG", rp: "proliferative diabetic retinopathy" },
	"tm-normal": { cap: "Membran timpani kanan normal (refleks cahaya di anteroinferior)", file: "TM RIGHT NORMAL.jpg", rp: "tympanic membrane" },
	"tm-normal2": { cap: "Membran timpani normal", file: "Tympan-normal.jpg", rp: "tympanic membrane" },
	"oma": { cap: "Otitis media akut: membran timpani bulging, eksudat", file: "Acute Otitis Media Stage of Resolution.jpg", rp: "acute otitis media" },
	"ome": { cap: "Otitis media efusi (cairan kuning di belakang membran)", file: "Adult Serous Otitis Media.jpg", rp: "otitis media with effusion" },
	"perforasi": { cap: "Perforasi membran timpani + kolesteatoma", file: "Cholesteatoma and large perforation left ear.jpg", rp: "cholesteatoma" },
	"mri-otak": { cap: "MRI otak aksial T2 normal (setinggi ventrikel lateral)", file: "Normal axial T2-weighted MR image of the brain.jpg", rp: "normal brain MRI" },
	"ct-otak": { cap: "CT kepala normal (sagital, koronal, aksial)", file: "CT of a normal brain (thumbnail).png", rp: "normal CT brain" },
	"ct-abd": { cap: "CT abdomen-pelvis normal (sagital, koronal, aksial)", file: "CT of a normal abdomen and pelvis, thumbnail.png", rp: "normal CT abdomen" },
	"ct-toraks": { cap: "CT toraks resolusi tinggi normal", file: "High-resolution computed tomographs of a normal thorax (thumbnail).jpg", rp: "normal CT chest" },
	"ct-3d-toraks": { cap: "Rekonstruksi 3D CT toraks (sirkulasi paru, mediastinum)", file: "3D CT of thorax, annotated.jpg", rp: "CT chest anatomy" },
	"usg-janin": { cap: "USG janin", q: "fetal ultrasound second trimester", rp: "fetal biometry" },
	"leopold": { cap: "Pemeriksaan Leopold", q: "Leopold maneuvers", rp: "fetal lie" },
	"mri-lutut": { cap: "MRI lutut sagital", q: "knee MRI sagittal normal", rp: "knee MRI anatomy" },
	"mri-lumbal": { cap: "MRI lumbal sagital (herniasi diskus)", q: "lumbar disc herniation MRI sagittal", rp: "lumbar disc herniation" },
	"tangan": { cap: "Foto tangan normal", q: "normal hand x-ray", rp: "hand radiograph" },
	"lutut-x": { cap: "Foto lutut normal", q: "normal knee x-ray AP", rp: "knee radiograph" },
};
/** Seri CT aksial normal (domain publik, M. Häggström) untuk sinkron dengan potongan aksial 3D. */
export const SERIES: { id: string; name: string; prefix: string; yTop: number; yBot: number }[] = [
	{ id: "otak", name: "CT kepala", prefix: "CT_of_a_normal_brain,_axial_", yTop: 1.715, yBot: 1.5 },
	{ id: "toraks", name: "CT toraks", prefix: "High-resolution_computed_tomograph_of_a_normal_thorax,_axial_plane_(", yTop: 1.46, yBot: 1.13 },
	{ id: "abdomen", name: "CT abdomen–pelvis", prefix: "CT_of_a_normal_abdomen_and_pelvis,_axial_plane_", yTop: 1.2, yBot: 0.78 },
];

const API = "https://commons.wikimedia.org/w/api.php";
const OK_LIC = /(public domain|pd|cc0|cc[- ]by(?![- ]?n)|cc[- ]by[- ]sa|gfdl|attribution)/i;
const BAD_LIC = /(\bnc\b|non[- ]?commercial|\bnd\b|noderiv|fair use)/i;
let PLUGIN: MedProPlugin | null = null;
export function setImgPlugin(p: MedProPlugin) { PLUGIN = p; }
interface ImgStore { anatImg?: Record<string, ImgInfo | null> }
const store = () => (PLUGIN?.data as unknown as ImgStore) ?? {};
const MEM = new Map<string, Promise<ImgInfo | null>>();
const strip = (h: string) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

async function api(params: Record<string, string>): Promise<any> { // eslint-disable-line @typescript-eslint/no-explicit-any
	const q = new URLSearchParams({ format: "json", origin: "*", ...params }).toString();
	const r = await requestUrl({ url: `${API}?${q}`, method: "GET", throw: false });
	if (r.status !== 200) throw new Error("HTTP " + r.status);
	return r.json;
}
function pickInfo(page: any): ImgInfo | null { // eslint-disable-line @typescript-eslint/no-explicit-any
	const ii = page?.imageinfo?.[0]; if (!ii) return null;
	const md = ii.extmetadata ?? {};
	const lic = strip(md.LicenseShortName?.value ?? md.UsageTerms?.value ?? "");
	if (!lic || !OK_LIC.test(lic) || BAD_LIC.test(lic) || /radiopaedia/i.test(page.title)) return null;
	return { title: page.title.replace(/^File:/, ""), thumb: ii.thumburl ?? ii.url, page: ii.descriptionurl, lic, artist: strip(md.Artist?.value ?? "tidak diketahui").slice(0, 120), w: ii.thumbwidth, h: ii.thumbheight };
}
async function byTitle(file: string, width = 900): Promise<ImgInfo | null> {
	const j = await api({ action: "query", titles: "File:" + file, prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: String(width) });
	const pages = Object.values(j?.query?.pages ?? {}) as any[]; // eslint-disable-line @typescript-eslint/no-explicit-any
	return pickInfo(pages[0]);
}
async function bySearch(q: string, width = 900): Promise<ImgInfo | null> {
	const j = await api({ action: "query", generator: "search", gsrsearch: `${q} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "12", prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: String(width) });
	const pages = (Object.values(j?.query?.pages ?? {}) as any[]).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)); // eslint-disable-line @typescript-eslint/no-explicit-any
	for (const p of pages) { const i = pickInfo(p); if (i) return i; }
	return null;
}
/** Simpan gambar ke folder plugin (offline). */
async function cacheLocal(info: ImgInfo): Promise<ImgInfo> {
	const p = PLUGIN; if (!p) return info;
	try {
		const dir = normalizePath(`${p.app.vault.configDir}/plugins/${p.manifest.id}/img`);
		if (!(await p.app.vault.adapter.exists(dir))) await p.app.vault.adapter.mkdir(dir);
		const ext = (/\.(png|jpe?g|gif|webp)(\?|$)/i.exec(info.thumb)?.[1] ?? "jpg").toLowerCase();
		const name = info.title.replace(/[^a-z0-9]+/gi, "_").slice(0, 80) + "." + ext;
		const path = normalizePath(`${dir}/${name}`);
		if (!(await p.app.vault.adapter.exists(path))) {
			const r = await requestUrl({ url: info.thumb, method: "GET", throw: false });
			if (r.status === 200 && r.arrayBuffer.byteLength > 500) await p.app.vault.adapter.writeBinary(path, r.arrayBuffer);
			else return info;
		}
		return { ...info, local: path };
	} catch { return info; }
}
export function srcOf(i: ImgInfo): string { return i.local && PLUGIN ? PLUGIN.app.vault.adapter.getResourcePath(i.local) : i.thumb; }

/** Info gambar katalog (cache memori + data plugin + berkas lokal). */
export function resolveImg(id: string): Promise<ImgInfo | null> {
	const m = MEM.get(id); if (m) return m;
	const st = store();
	const saved = st.anatImg?.[id];
	const pr = (async () => {
		if (saved) return saved;
		const c = CAT[id]; if (!c) return null;
		let info: ImgInfo | null = null;
		try { if (c.file) info = await byTitle(c.file); } catch { /* offline */ }
		try { if (!info && c.q) info = await bySearch(c.q); } catch { /* offline */ }
		if (info) { info = await cacheLocal(info); (st.anatImg ??= {})[id] = info; PLUGIN?.requestSave(); }
		return info;
	})();
	MEM.set(id, pr);
	pr.then((x) => { if (!x) MEM.delete(id); }).catch(() => MEM.delete(id));
	return pr;
}

/** Deretan gambar mini; ketuk untuk memperbesar. */
export function imgThumbs(el: HTMLElement, ids: string[]) {
	const row = el.createDiv("mp-x3-imgs");
	for (const id of ids) {
		const c = CAT[id]; if (!c) continue;
		const fig = row.createDiv("mp-x3-img is-loading");
		fig.createDiv({ cls: "mp-x3-imgph", text: "🩻 Memuat gambar…" });
		fig.createDiv({ cls: "mp-x3-imgcap", text: c.cap });
		void resolveImg(id).then((info) => {
			fig.removeClass("is-loading"); fig.querySelector(".mp-x3-imgph")?.remove();
			if (!info) { fig.addClass("is-off"); fig.createDiv({ cls: "mp-x3-imgph", text: "Gambar belum bisa dimuat (perlu internet sekali)." }); const b = fig.createEl("button", { cls: "mp-x3-srcb", text: "🩻 Cari di Radiopaedia" }); b.onclick = () => openUrl(radiopaedia(c.rp)); return; }
			const img = fig.createEl("img", { attr: { src: srcOf(info), alt: c.cap, loading: "lazy" } });
			fig.prepend(img);
			fig.onclick = () => new ImgModal(info, c.cap, c.rp).open();
		});
	}
}

export class ImgModal extends Modal {
	constructor(private info: ImgInfo, private cap: string, private rp: string) { super(PLUGIN!.app); }
	onOpen() {
		const el = this.contentEl; el.addClass("mp-x3-lightbox");
		el.createEl("img", { attr: { src: srcOf(this.info), alt: this.cap } });
		el.createDiv({ cls: "mp-strong", text: this.cap });
		el.createDiv({ cls: "mp-small mp-muted", text: `Sumber: Wikimedia Commons — ${this.info.artist} · Lisensi: ${this.info.lic}` });
		const r = el.createDiv("mp-x3-row");
		const a = r.createEl("button", { cls: "mp-x3-srcb", text: "🔗 Halaman sumber (Commons)" }); a.onclick = () => openUrl(this.info.page);
		const b = r.createEl("button", { cls: "mp-x3-srcb", text: "🩻 Kasus serupa di Radiopaedia" }); b.onclick = () => openUrl(radiopaedia(this.rp));
	}
	onClose() { this.contentEl.empty(); }
}

// ---------------------------------------------------------------- seri CT aksial
const SER = new Map<string, Promise<string[]>>();
/** Daftar berkas seri (diurutkan menurut nomor). */
export function seriesFiles(id: string): Promise<string[]> {
	const s = SERIES.find((x) => x.id === id); if (!s) return Promise.resolve([]);
	const ex = SER.get(id); if (ex) return ex;
	const st = store() as ImgStore & { anatSeries?: Record<string, string[]> };
	const pr = (async () => {
		if (st.anatSeries?.[id]?.length) return st.anatSeries[id];
		const out: string[] = []; let cont: string | undefined;
		for (let k = 0; k < 6; k++) {
			const j = await api({ action: "query", list: "allimages", aiprefix: s.prefix, ailimit: "500", ...(cont ? { aicontinue: cont } : {}) });
			for (const im of j?.query?.allimages ?? []) out.push(String(im.name));
			cont = j?.continue?.aicontinue; if (!cont) break;
		}
		const num = (n: string) => Number(/(\d+)\)?\.(png|jpe?g)$/i.exec(n)?.[1] ?? NaN);
		const list = out.filter((n) => isFinite(num(n))).sort((a, b) => num(a) - num(b));
		if (list.length) { (st.anatSeries ??= {})[id] = list; PLUGIN?.requestSave(); }
		return list;
	})();
	SER.set(id, pr); pr.catch(() => SER.delete(id));
	return pr;
}
/** Gambar satu irisan seri (diunduh & disimpan lokal). */
export async function sliceImg(id: string, file: string): Promise<ImgInfo | null> {
	const key = `ser:${id}:${file}`; const st = store();
	if (st.anatImg?.[key]) return st.anatImg[key];
	let info: ImgInfo | null = null;
	try { info = await byTitle(file.replace(/_/g, " "), 700); } catch { return null; }
	if (info) { info = await cacheLocal(info); (st.anatImg ??= {})[key] = info; PLUGIN?.requestSave(); }
	return info;
}
