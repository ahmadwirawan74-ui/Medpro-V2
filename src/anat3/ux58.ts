/**
 * Bentuk keadaan atlas yang tersimpan di luar plugin (tautan obsidian://medpro-anat dan blok kode medpro-anat), ekspor 3D,
 * kode QR, dan daftar paket model pada pengaturan. Tampilannya sendiri ada di src/anatomi/bagikan.ts.
 */
import * as THREE from "three";
import { normalizePath, Notice, type Vault } from "obsidian";
import qrcode from "qrcode-generator";
import type { Atlas3D } from "../anat3d-viewer";
import { latinFull, nameOf, sysGeo, type AObj } from "../anat3d-store";
import type { HubView } from "../hub-view";
import { FEMALE_FILE, FEMALE_HD_FILE, HD_FILE, OLD_FEMALE_FILE, packExists, packPath, PAKET_LAMA } from "../packs";
import { sayLatin, store } from "./ui58";
import { tanya } from "../ui/ds";

// ================================================================ pengaturan lama per perangkat, dibaca sekali oleh Anatomy Lab
export interface UXSet { lang: "id" | "la" | "en"; big: boolean; cb: boolean; hc: boolean; skin: number; atlas: boolean; num: boolean }
const DEF: UXSet = { lang: "id", big: false, cb: false, hc: false, skin: 0, atlas: false, num: false };
export const ux = (): UXSet => ({ ...DEF, ...store.get<Partial<UXSet>>("ux", {}) });
export const SKIN: { n: string; m: [number, number, number] | null }[] = [{ n: "Asli model", m: null }, { n: "Terang", m: [1.06, 1.0, 0.96] }, { n: "Sawo matang", m: [0.86, 0.74, 0.62] }, { n: "Cokelat", m: [0.64, 0.5, 0.4] }, { n: "Gelap", m: [0.44, 0.33, 0.27] }];

// ================================================================ keadaan atlas yang bisa disematkan
export interface AState { v: 1; m?: string; s?: "m" | "f"; c?: number[]; l?: string[]; sel?: string; cl?: [string, number, boolean]; t?: string }
export function encState(st: AState): string { const j = JSON.stringify(st); return btoa(unescape(encodeURIComponent(j))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export function decState(s: string): AState | null { try { const b = s.replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4))))) as AState; } catch { return null; } }
export const stateLink = (st: AState) => `obsidian://medpro-anat?s=${encState(st)}`;
let PENDING: AState | null = null;
/** Dipanggil oleh penangan protokol/blok kode: keadaan diterapkan saat atlas dirender berikutnya. */
export function setPendingState(st: AState | null) { PENDING = st; }
export function takePendingState(): AState | null { const p = PENDING; PENDING = null; return p; }

/** Yang diperlukan ekspor 3D dari halaman pemanggil. */
export interface UXHost { hub: HubView; v: Atlas3D }

export function blockFor(st: AState): string { return "```medpro-anat\n" + JSON.stringify(st) + "\n```"; }
export function qrSvgByte(text: string, px = 260): string {
	const q = qrcode(0, "M"); q.addData(text, "Byte"); q.make(); const n = q.getModuleCount(); const m = 3; const s = px / (n + 2 * m); let d = "";
	for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${((c + m) * s).toFixed(2)} ${((r + m) * s).toFixed(2)}h${s.toFixed(2)}v${s.toFixed(2)}h-${s.toFixed(2)}z`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}"><rect width="${px}" height="${px}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
/** Penyaji blok kode medpro-anat di catatan. */
export function renderAnatBlock(src: string, el: HTMLElement, open: (st: AState) => void) {
	let st: AState | null = null; try { st = JSON.parse(src) as AState; } catch { st = decState(src.trim()); }
	const card = el.createDiv("mp-58-block"); if (!st) { card.setText("Blok medpro-anat ini tidak valid."); return; }
	card.createDiv({ cls: "mp-58-blt", text: st.t ?? "Tampilan Anatomy Lab" }); const sel = st.sel ? st.sel.replace(/\.[lr]$/, "") : "";
	card.createDiv({ cls: "mp-58-bld", text: [st.s === "f" ? "Model perempuan" : "Model laki-laki", sel ? `struktur ${sel}` : "", st.cl ? { x: "potongan sagital", y: "potongan aksial", z: "potongan koronal" }[st.cl[0]] ?? "" : ""].filter(Boolean).join(", ") });
	card.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Buka di Anatomy Lab" }).onclick = () => open(st!);
}

const LICENSE_TXT = "Model anatomi 3D: Z-Anatomy (BodyParts3D © The Database Center for Life Science, CC BY-SA 2.1 JP; Z-Anatomy CC BY-SA 4.0). Model perempuan: komposit MedPro dari Z-Anatomy + Human Reference Atlas (HRA, CC BY 4.0), dirilis CC BY-SA 4.0. Bila dibagikan/diubah, sertakan atribusi ini dan gunakan lisensi yang sama (share-alike). Bagian telinga dalam (University of Dundee, CC BY-NC-SA 4.0) dan ginjal (Lissie Cowley, CC BY-NC 4.0) hanya untuk penggunaan nonkomersial.";
/** Jalur yang belum terpakai: berkas kedua dengan nama sama mendapat angka, bukan menimpa atau gagal diam-diam. */
export function jalurBebas(V: Vault, dasar: string, ext: string): string { let p = normalizePath(`${dasar}.${ext}`); for (let n = 2; V.getAbstractFileByPath(p); n++) p = normalizePath(`${dasar} ${n}.${ext}`); return p; }
export async function export3D(h: UXHost, objs: AObj[], fmt: "glb" | "stl", name: string) {
	if (!objs.length) { new Notice("Tidak ada struktur untuk diekspor"); return; }
	const scene = new THREE.Scene(); let tris = 0;
	for (const o of objs) {
		const g = sysGeo(o.sys); const pos = new Float32Array(o.vn * 3); pos.set(g.pos.subarray(o.v0 * 3, (o.v0 + o.vn) * 3)); const idx = new Uint32Array(o.tn * 3); for (let k = 0; k < o.tn * 3; k++) idx[k] = g.idx[o.t0 * 3 + k] - o.v0; tris += o.tn;
		const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
		const sm = (h.v.sys as Map<string, { base: Float32Array }>).get(o.sys); const c = sm ? new THREE.Color(sm.base[o.v0 * 3], sm.base[o.v0 * 3 + 1], sm.base[o.v0 * 3 + 2]) : new THREE.Color(0.8, 0.7, 0.6);
		const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); mesh.name = `${nameOf(o)} (${o.n})`; scene.add(mesh);
	}
	let data: ArrayBuffer;
	if (fmt === "glb") { const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js"); data = await new Promise<ArrayBuffer>((res, rej) => new GLTFExporter().parse(scene, (r) => res(r as ArrayBuffer), (e) => rej(e), { binary: true })); }
	else { const { STLExporter } = await import("three/examples/jsm/exporters/STLExporter.js"); const dv = new STLExporter().parse(scene, { binary: true }) as unknown as DataView; data = dv.buffer.slice(dv.byteOffset, dv.byteOffset + dv.byteLength) as ArrayBuffer; }
	const vlt = h.hub.plugin.app.vault; const dir = normalizePath(`${h.hub.plugin.data.settings.noteFolder || "MedPro"}/Ekspor 3D`);
	try { if (!vlt.getAbstractFileByPath(dir)) await vlt.createFolder(dir); } catch { /* */ }
	const p = jalurBebas(vlt, `${dir}/${name.replace(/[\\/:*?"<>|#^[\]]/g, "").slice(0, 60)}`, fmt), base = p.slice(0, -fmt.length - 1);
	await vlt.createBinary(p, data); await vlt.adapter.write(`${base} - LISENSI.txt`, LICENSE_TXT + `\n\nBerkas: ${name}.${fmt} · ${objs.length} struktur · ${tris.toLocaleString("id-ID")} segitiga · diekspor ${new Date().toLocaleString("id-ID")}\n`);
	new Notice(`Diekspor: ${p}, beserta berkas lisensinya`);
}

// ================================================================ daftar paket model pada pengaturan
export async function packManager(el: HTMLElement, plugin: HubView["plugin"], after?: () => void) {
	const box = el.createDiv("mp-58-packs"); box.createDiv({ cls: "mp-58-sec", text: "Paket model Anatomy Lab di perangkat ini" });
	const list: [string, string][] = [[HD_FILE, "Laki-laki HD"], [FEMALE_FILE, "Perempuan, ringan"], [FEMALE_HD_FILE, "Perempuan HD"], [PAKET_LAMA[HD_FILE], "Laki-laki HD versi lama (sebelum 11.0)"], [PAKET_LAMA[FEMALE_FILE], "Perempuan versi lama (sebelum 11.0)"], [PAKET_LAMA[FEMALE_HD_FILE], "Perempuan HD versi lama (sebelum 11.0)"], [OLD_FEMALE_FILE, "Perempuan versi 5.6"]]; let total = 0;
	for (const [i, [f, lbl]] of list.entries()) {
		const ex = await packExists(plugin, f); if (!ex && i > 2) continue; let size = 0; try { size = (await plugin.app.vault.adapter.stat(packPath(plugin, f)))?.size ?? 0; } catch { /* berkasnya sedang dipakai */ } total += size;
		const r = box.createDiv("mp-58-pack"); r.createSpan({ cls: "mp-58-pkn", text: lbl }); r.createSpan({ cls: "mp-58-pks", text: ex ? `${(size / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB` : "belum dipasang" });
		if (ex) r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Hapus" }).onclick = async () => { if (!(await tanya(`Hapus ${lbl}? ${i > 2 ? "Paket ini tidak dipakai lagi sejak 11.0." : "Paketnya bisa dipasang lagi kapan saja."}`))) return; try { await plugin.app.vault.adapter.remove(packPath(plugin, f)); new Notice(`${lbl} dihapus`); } catch (e) { new Notice("Belum bisa dihapus: " + (e as Error).message); } box.remove(); void packManager(el, plugin, after); after?.(); };
	}
	box.createDiv({ cls: "mp-small mp-muted", text: `Total ${(total / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB. Paket HD dan perempuan dipasang dari tombol Model dan mutu di Anatomy Lab, dan tidak pernah diunduh tanpa persetujuan.` });
}
export const pronounce = (o: AObj) => { const la = latinFull(o.base); if (!la || !sayLatin(la)) new Notice("Lafal suara tidak tersedia di perangkat ini"); };
