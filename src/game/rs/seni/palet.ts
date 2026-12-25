/** Palet bersama Pixel Hospital. Semua ramp ditulis dari gelap ke terang; bayangan hangat keunguan, sorotan kekuningan. */
import { campur, ramp, type Ramp } from "./raster";

export const TINTA = "#241722";
/** Lima warna kulit yang lazim di Indonesia. */
export const KULIT: Record<string, Ramp> = {
	langsat: ["#8a4b3c", "#bd7557", "#dd9c76", "#f2bf97", "#ffdcb8"],
	sawo: ["#74392e", "#a35d42", "#c98460", "#e3a67e", "#f6c9a0"],
	sawomatang: ["#5c2e29", "#88492f", "#ae6b45", "#cb8c61", "#e4b084"],
	cokelat: ["#452325", "#693a2c", "#8d553a", "#ac7350", "#ca9670"],
	tua: ["#311a1f", "#4d2a27", "#6c4031", "#895a42", "#a97b5c"],
};
/** Warna dasar kulit pada karakter dunia 9.1 (SKIN_TONES), menurut nama yang dipakai data skenario. */
export const KULIT_DASAR: Record<string, string> = { terang: "#ffe3cc", langsat: "#f7cba6", sawo: "#e8ad84", sawomatang: "#c98d62", cokelat: "#a2673f", tua: "#74462b" };
export const RAMBUT: Record<string, Ramp> = {
	hitam: ["#15101c", "#221a2b", "#332a3f", "#4b4159", "#6e6480"],
	cokelat: ["#24140f", "#3a211a", "#543228", "#744a38", "#976650"],
	uban: ["#4e4b5b", "#75727f", "#9c9aa3", "#c4c2c6", "#e9e7e6"],
	kelabu: ["#2c2a37", "#45424f", "#66636f", "#8d8a94", "#b8b5ba"],
};
export const BIBIR: Ramp = ["#6e2734", "#94404a", "#b85d60", "#d5807a", "#eda698"];
const MERAH = new Map<Ramp, Ramp>(), PUCAT = new Map<Ramp, Ramp>(), KUNING = new Map<Ramp, Ramp>();
/** Kulit kemerahan: hidung sering diusap, pipi demam, ruam ringan. */
export const kemerahan = (r: Ramp): Ramp => { let v = MERAH.get(r); if (!v) MERAH.set(r, (v = r.map((c, i) => campur(c, i < 2 ? "#a3283a" : "#ef5a5e", 0.4)))); return v; };
export const pucat = (r: Ramp): Ramp => { let v = PUCAT.get(r); if (!v) PUCAT.set(r, (v = r.map((c) => campur(c, "#b9b4c2", 0.38)))); return v; };
export const ikterik = (r: Ramp): Ramp => { let v = KUNING.get(r); if (!v) KUNING.set(r, (v = r.map((c) => campur(c, "#d9b62e", 0.35)))); return v; };

export const KAIN: Record<string, Ramp> = {
	putih: ["#7c88a6", "#a9b6cc", "#d0dae7", "#ecf1f5", "#fffef8"],
	krem: ["#8b6f5c", "#b9987a", "#dcc09c", "#f0dfc0", "#fff6e2"],
	mint: ["#2d6a6b", "#46948c", "#71bcab", "#a5dcc6", "#d8f6e2"],
	periksa: ["#4a6f93", "#6c97b9", "#98c1d8", "#c3e0ea", "#e9f8f8"],
	biru: ["#22335f", "#334f8c", "#4b72b6", "#7199d3", "#a8c5ea"],
	navy: ["#141a33", "#1f2a4c", "#2f3f69", "#48608d", "#7189b2"],
	marun: ["#3f1428", "#642036", "#8d3246", "#b14f5a", "#d57f7c"],
	kunyit: ["#7a4316", "#aa661d", "#d68d2e", "#f0b44d", "#ffdb86"],
	hijau: ["#1f4234", "#2f6347", "#498a5c", "#74b27a", "#aed8a2"],
	toska: ["#134a55", "#1f6d73", "#31958f", "#5fbdab", "#a2e2c9"],
	ungu: ["#38255a", "#543a82", "#7556a6", "#9b7dc6", "#c7ade2"],
	merahmuda: ["#7c3350", "#ab4e6a", "#d57689", "#efa3a8", "#ffd2cb"],
	kelabu: ["#30323f", "#4a4d5c", "#6b6f7e", "#9296a1", "#c0c3c8"],
	jingga: ["#7c2f1c", "#ae4a24", "#db6c33", "#f29553", "#ffc48a"],
};
const BEBAS = new Map<string, Ramp>();
/** Ramp dari warna bebas "#rrggbb", diingat supaya tiap raut memakai larik yang sama. */
const bebas = (n: string): Ramp => { let r = BEBAS.get(n); if (!r) BEBAS.set(n, (r = ramp(n))); return r; };
export const kain = (n: string): Ramp => KAIN[n] ?? (n.startsWith("#") ? bebas(n) : KAIN.biru);
/** Rambut: nama warna alami, atau "#rrggbb" untuk warna pilihan pemain di Lemari Pakaian. */
export const warnaRambut = (n: string): Ramp => RAMBUT[n] ?? (n.startsWith("#") ? bebas(n) : RAMBUT.hitam);
export const LOGAM: Ramp = ["#3b4254", "#626c80", "#929cae", "#c3ccd8", "#f2f6fa"];
export const KARET: Ramp = ["#12131f", "#20222f", "#343848", "#545a6c", "#838a9b"];
export const EMAS: Ramp = ["#6d4318", "#a06a22", "#d29a3a", "#f1c765", "#fff0ae"];
export const KAYU: Ramp = ["#41241c", "#653a26", "#8d5733", "#b57b48", "#dca86c"];
export const KERTAS: Ramp = ["#a78a66", "#cbb089", "#e6d3ae", "#f6ead0", "#fffaeb"];
export const MUKOSA: Ramp = ["#6a1f2c", "#963643", "#c25a5f", "#de8480", "#f4afa1"];
export const MUKOSA_MERAH: Ramp = ["#6b0f1e", "#9b1c2a", "#c9373c", "#e25a52", "#f58a76"];
export const LIDAH: Ramp = ["#7c2f3d", "#a94c55", "#cf7272", "#e79a90", "#f8c4b2"];
export const GIGI: Ramp = ["#a79a8f", "#cdc3b2", "#e8e1d0", "#f8f5e8", "#fffef8"];
