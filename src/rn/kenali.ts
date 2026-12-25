/** Letak berkas catatan RemNote di vault. Modul kecil ini dibaca setiap Obsidian dibuka; pengolah paketnya (store.ts) baru dimuat bila berkasnya memang ada. */
import { normalizePath } from "obsidian";
import type MedProPlugin from "../main";
export const RN_DIR = "MedPro/RemNote", PACK_MD = `${RN_DIR}/catatan-remnote.md`, PACK_OLD = `${RN_DIR}/catatan.json`, PROG_OLD = `${RN_DIR}/progres.json`;
/** Ada paket di vault, atau pernah ada dan perlu dicatat hilang. */
export async function rnPerlu(p: MedProPlugin): Promise<boolean> {
	const a = p.app.vault.adapter; try { for (const f of [PACK_MD, PACK_OLD]) if (await a.exists(normalizePath(f))) return true; } catch { return false; }
	return !!(p.data.med as unknown as { x?: { rn?: { idx?: unknown } } } | undefined)?.x?.rn?.idx;
}
/** 5.13: progres kartu sebelum dipindah ke penyimpanan flashcard bersama. */
export async function legacyRnProgress(p: MedProPlugin): Promise<Record<string, [number, string]> | undefined> {
	try { const a = p.app.vault.adapter; if (await a.exists(normalizePath(PROG_OLD))) return (JSON.parse(await a.read(normalizePath(PROG_OLD))) as { s?: Record<string, [number, string]> }).s; } catch { /* */ }
	return undefined;
}
