/**
 * MedPro 9 — peta tubuh interaktif. Gambar dan batas zonanya diambil dari model 3D MedPro (regio permukaan Terminologia Anatomica),
 * jadi setiap ketukan jatuh pada regio yang benar. Dipakai peta gejala, studio nyeri, peta trauma, rakit lesi, dan luka.
 */
import { butir, gambar } from "./aset";
import { lensa, saatLepas, svg, titik, tombolLensa } from "./dasar";

export type Pandang = "depan" | "belakang" | "kanan" | "kiri" | "kepala-depan" | "kepala-kanan" | "kepala-kiri" | "kepala-belakang" | "tangan-telapak" | "tangan-punggung" | "kaki-punggung" | "kaki-telapak";
export const PANDANG: [Pandang, string][] = [["depan", "Depan"], ["belakang", "Belakang"], ["kanan", "Sisi kanan"], ["kiri", "Sisi kiri"], ["kepala-depan", "Wajah"], ["kepala-kanan", "Kepala kanan"], ["kepala-kiri", "Kepala kiri"], ["kepala-belakang", "Kepala belakang"], ["tangan-telapak", "Telapak tangan"], ["tangan-punggung", "Punggung tangan"], ["kaki-punggung", "Punggung kaki"], ["kaki-telapak", "Telapak kaki"]];
export type Lapis = "kulit" | "organ" | "rangka";
/** Nama zona Indonesia dan kelompoknya. */
export const ZONA: Record<string, [string, string]> = {
	dahi: ["Dahi", "kepala"], pelipis: ["Pelipis", "kepala"], ubun: ["Puncak kepala (parietal)", "kepala"], oksiput: ["Belakang kepala (oksiput)", "kepala"], mata: ["Mata & orbita", "kepala"], hidung: ["Hidung", "kepala"], mulut: ["Mulut & bibir", "kepala"], dagu: ["Dagu", "kepala"], pipi: ["Pipi & tulang pipi", "kepala"], rahang: ["Rahang & parotis", "kepala"], telinga: ["Telinga", "kepala"], mastoid: ["Mastoid", "kepala"],
	leherdepan: ["Leher depan", "leher"], lehersamping: ["Leher samping", "leher"], tengkuk: ["Tengkuk", "leher"],
	sternum: ["Sternum", "dada"], dadaatas: ["Dada atas (infraklavikula)", "dada"], dada: ["Dada (mamaria)", "dada"], dadabawah: ["Dada bawah", "dada"], dadasamping: ["Dada samping", "dada"],
	skapula: ["Skapula", "punggung"], interskapula: ["Antara skapula", "punggung"], infraskapula: ["Bawah skapula", "punggung"], vertebra: ["Tulang belakang", "punggung"], pinggang: ["Pinggang", "punggung"], sakrum: ["Sakrum", "punggung"],
	hipokondrium: ["Hipokondrium", "perut"], epigastrium: ["Epigastrium", "perut"], umbilikus: ["Umbilikus", "perut"], lumbal: ["Lumbal perut (flank)", "perut"], suprapubik: ["Suprapubik", "perut"], iliaka: ["Iliaka", "perut"],
	genital: ["Genital", "panggul"], anus: ["Perianal", "panggul"], bokong: ["Bokong", "panggul"], panggul: ["Panggul samping", "panggul"],
	bahu: ["Bahu", "lengan"], lenganatas: ["Lengan atas depan", "lengan"], lenganatasblk: ["Lengan atas belakang", "lengan"], siku: ["Lipat siku", "lengan"], sikublk: ["Siku", "lengan"], lenganbawah: ["Lengan bawah depan", "lengan"], lenganbawahblk: ["Lengan bawah belakang", "lengan"], pergelangan: ["Pergelangan tangan", "lengan"], telapak: ["Telapak tangan", "lengan"], punggungtangan: ["Punggung tangan", "lengan"], jari: ["Jari tangan", "lengan"],
	paha: ["Paha depan", "tungkai"], pahablk: ["Paha belakang", "tungkai"], lutut: ["Lutut", "tungkai"], lipatlutut: ["Lipat lutut", "tungkai"], kering: ["Tulang kering", "tungkai"], betis: ["Betis", "tungkai"], pergkaki: ["Pergelangan kaki", "tungkai"], punggungkaki: ["Punggung kaki", "tungkai"], telapakkaki: ["Telapak kaki", "tungkai"], tumit: ["Tumit", "tungkai"], jarikaki: ["Jari kaki", "tungkai"],
};
/** Zona di garis tengah: sisi kiri/kanannya tidak dibedakan pada nama. */
const TENGAH = new Set(["sternum", "epigastrium", "umbilikus", "suprapubik", "vertebra", "sakrum", "genital", "anus", "hidung", "mulut", "dagu", "leherdepan", "tengkuk", "dahi", "oksiput"]);
export const dasarZona = (z: string) => z.split(".")[0];
export const sisiZona = (z: string): "" | "kanan" | "kiri" => (z.endsWith(".r") ? "kanan" : z.endsWith(".l") ? "kiri" : "");
export const namaZona = (z: string) => { const b = dasarZona(z), n = ZONA[b]?.[0] ?? b, s = sisiZona(z); return s && !TENGAH.has(b) ? `${n} ${s}` : n; };
export const tengah = (z: string) => TENGAH.has(dasarZona(z));

const aset = (jk: "l" | "p", p: Pandang): [string, boolean] => { if (p === "depan" || p === "belakang") return [`${jk}-${p}`, false]; if (p === "kanan") return [`${jk}-samping`, false]; if (p === "kiri") return [`${jk}-samping`, true]; if (p === "kepala-kanan") return ["kepala-samping", false]; if (p === "kepala-kiri") return ["kepala-samping", true]; return [p, false]; };
/** Model tangan & kaki adalah sisi kanan; sisi kiri dicerminkan. */
const tukar = (z: string) => (z.endsWith(".r") ? z.slice(0, -1) + "l" : z.endsWith(".l") ? z.slice(0, -1) + "r" : z);
const pusatJalur = (d: string) => { const n = d.split("M")[1].replace("z", "").split(" ").map(Number); let x = 0, y = 0, k = 0; for (let i = 0; i + 1 < n.length; i += 2) { x += n[i]; y += n[i + 1]; k++; } return { x: x / k, y: y / k }; };

export interface PetaO {
	jk: "l" | "p"; pandang: Pandang; lapis?: Lapis; /** cerminkan (tangan/kaki kiri) */ cermin?: boolean;
	/** warna isi zona; undefined = transparan */ warna?: (z: string) => string | undefined; aktif?: (z: string) => boolean;
	ketuk?: (z: string, p: { x: number; y: number }, e: PointerEvent) => void; /** ketukan di luar tubuh */ luar?: () => void;
	/** gambar tambahan di atas zona (koordinat viewBox) */ atas?: (g: SVGGElement, vb: { w: number; h: number }) => void;
	/** true: pointer ditangani pemanggil (mis. mode menggambar) */ tahan?: (e: PointerEvent) => boolean; zum?: boolean; label?: boolean; tinggi?: string;
}
export interface Peta { el: HTMLElement; svg: SVGSVGElement; g: SVGGElement; vb: { w: number; h: number }; segar: () => void; /** titik layar → viewBox */ ke: (e: { clientX: number; clientY: number }) => { x: number; y: number }; pusat: (z: string) => { x: number; y: number } | null; zona: string[] }
export function petaTubuh(host: HTMLElement, o: PetaO): Peta {
	const [id, balik] = aset(o.jk, o.pandang), b = butir(id), cermin = balik !== !!o.cermin, W = 400, H = b.h, el = host.createDiv("mp-9-peta"); if (o.tinggi) el.style.setProperty("--th", o.tinggi);
	const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "mp-9-peta-s", role: "group", "aria-label": `Peta tubuh, pandangan ${PANDANG.find((p) => p[0] === o.pandang)?.[1].toLowerCase()}` }) as SVGSVGElement; el.appendChild(s); el.style.setProperty("--rasio", `${W} / ${H}`);
	const g = svg("g", {}, s) as SVGGElement, dalam = svg("g", cermin ? { transform: `translate(${W} 0) scale(-1 1)` } : {}, g) as SVGGElement;
	svg("image", { href: gambar(id), x: 0, y: 0, width: W, height: H, class: "k" + (o.lapis && o.lapis !== "kulit" ? " is-tipis" : "") }, dalam); if (o.lapis && o.lapis !== "kulit" && (o.pandang === "depan" || o.pandang === "belakang")) svg("image", { href: gambar(`${o.jk}-${o.lapis}-${o.pandang}`), x: 0, y: 0, width: W, height: H, class: "o" }, dalam);
	const Z = svg("g", { class: "z" }, dalam) as SVGGElement, P = new Map<string, SVGElement>(), tip = o.label === false ? null : el.createDiv({ cls: "mp-9-peta-t", attr: { "aria-hidden": "true" } });
	// Zona di garis tengah disatukan supaya satu ketukan memilih seluruh regio, bukan separuhnya.
	const D = new Map<string, string>(); for (const [z0, d] of Object.entries(b.z ?? {})) { const z = tengah(z0) ? dasarZona(z0) : cermin ? tukar(z0) : z0; D.set(z, (D.get(z) ?? "") + d); }
	for (const [z, d] of D) { const p = svg("path", { d, "data-z": z, tabindex: "0", role: "button", "aria-label": namaZona(z) }, Z); P.set(z, p); if (o.ketuk) p.addEventListener("keydown", (e) => { const k = e as KeyboardEvent; if (k.key === "Enter" || k.key === " ") { k.preventDefault(); const c = pusat(z)!; o.ketuk!(z, c, k as unknown as PointerEvent); } }); }
	const at = svg("g", { class: "a" }, g) as SVGGElement; const pusat = (z: string) => { const d = D.get(z); if (!d) return null; const S = d.split("M").filter(Boolean).map((q) => pusatJalur("M" + q)), n = tengah(z) ? S.length : 1; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += S[i].x / n; y += S[i].y / n; } return { x: cermin ? W - x : x, y }; };
	const segar = () => { for (const [z, p] of P) { const w = o.warna?.(z), a = !!o.aktif?.(z); if (w) p.setAttribute("style", `fill:${w}`); else p.removeAttribute("style"); p.classList.toggle("is-on", a); p.setAttribute("aria-pressed", String(a)); } while (at.firstChild) at.firstChild.remove(); o.atas?.(at, { w: W, h: H }); };
	const ke = (e: { clientX: number; clientY: number }) => { const m = g.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; };
	const diZona = (e: PointerEvent | MouseEvent) => (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest?.("[data-z]")?.getAttribute("data-z") ?? null;
	const L = lensa(s, { min: 1, max: 6, tahan: o.tahan, ubah: (l) => { const r = s.getBoundingClientRect(), k = W / (r.width || W) * 1; l.x = Math.min(0, Math.max(r.width * (1 - l.k), l.x)); l.y = Math.min(0, Math.max(r.height * (1 - l.k), l.y)); g.setAttribute("transform", `translate(${(l.x * k).toFixed(2)} ${(l.y * k).toFixed(2)}) scale(${l.k.toFixed(3)})`); s.classList.toggle("is-zum", l.k > 1.01); }, ketuk: (e) => { const z = diZona(e); if (z) o.ketuk?.(z, ke(e), e); else o.luar?.(); } });
	// Satu jari menggulir halaman selama peta belum diperbesar; dua jari selalu untuk zoom.
	s.style.touchAction = "pan-y pinch-zoom"; const obs = new MutationObserver(() => { s.style.touchAction = s.classList.contains("is-zum") ? "none" : "pan-y"; }); obs.observe(s, { attributes: true, attributeFilter: ["class"] }); s.style.touchAction = "pan-y"; saatLepas(el, () => obs.disconnect());
	if (tip) { s.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const z = (e.target as Element).getAttribute?.("data-z"); if (!z) { tip.removeClass("is-on"); return; } const p = titik(el, e); tip.setText(namaZona(z)); tip.addClass("is-on"); tip.style.transform = `translate(${Math.min(p.x + 12, p.w - 150)}px, ${p.y + 14}px)`; }); s.addEventListener("pointerleave", () => tip.removeClass("is-on")); }
	if (o.zum !== false) tombolLensa(el, L); segar(); return { el, svg: s, g, vb: { w: W, h: H }, segar, ke, pusat, zona: [...P.keys()] };
}
/** Garis penjalaran melengkung dengan kepala panah (dipakai peta gejala & studio nyeri). */
export function garisJalar(g: SVGGElement, a: { x: number; y: number }, b: { x: number; y: number }, warna = "#e11d48", n = 0) {
	const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, k = Math.min(60, l * .28) * (n % 2 ? -1 : 1), cx = mx - (dy / l) * k, cy = my + (dx / l) * k, t = Math.atan2(b.y - cy, b.x - cx), q = 11;
	svg("path", { d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`, class: "jl-l" }, g); svg("path", { d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`, class: "jl", stroke: warna }, g);
	svg("path", { d: `M${b.x} ${b.y}L${b.x - q * Math.cos(t - .5)} ${b.y - q * Math.sin(t - .5)}L${b.x - q * Math.cos(t + .5)} ${b.y - q * Math.sin(t + .5)}z`, fill: warna, class: "jp" }, g); svg("circle", { cx: a.x, cy: a.y, r: 6, fill: warna, class: "ja" }, g);
}
