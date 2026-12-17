/**
 * MedPro 5.13 — dek Studio Flashcard: satu catatan per dek (`MedPro/Kartu/dek-<id>.md`) agar ikut sinkron antarperangkat.
 */
import type { TAbstractFile } from "obsidian";
import type MedProPlugin from "../main";
import { decMd, encMd, ensureDir, fcDir } from "./store";
import type { Deck } from "./types";

let DECKS: Map<string, Deck> | null = null;
let watching = false;
const ls = new Set<() => void>();
export const onDecks = (f: () => void) => { ls.add(f); return () => ls.delete(f); };
const emit = () => { for (const f of [...ls]) { try { f(); } catch { /* */ } } };
const path = (p: MedProPlugin, id: string) => `${fcDir(p)}/dek-${id}.md`;
export const deckUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const DECK_COLORS = ["#7c3aed", "#2563eb", "#0891b2", "#059669", "#d97706", "#dc2626", "#db2777", "#475569"];
export const DECK_ICONS = ["🗂️", "🫀", "🧠", "🫁", "💊", "🩺", "🦠", "👶", "🤰", "🦴", "👁️", "🧪", "⚡", "🔥", "⭐", "📒"];

export async function decksLoad(p: MedProPlugin, force = false): Promise<Deck[]> {
	if (DECKS && !force) return [...DECKS.values()].filter((d) => !d.del).sort((a, b) => b.upd - a.upd);
	const m = new Map<string, Deck>(); const a = p.app.vault.adapter;
	try {
		await ensureDir(p, fcDir(p));
		for (const f of (await a.list(fcDir(p))).files.filter((x) => /\/dek-[a-z0-9]+\.md$/i.test(x))) { const d = decMd<Deck>(await a.read(f)); if (d?.id) m.set(d.id, d); }
	} catch (e) { console.error("MedPro dek: gagal memuat", e); }
	DECKS = m;
	if (!watching) {
		watching = true; let t = 0;
		const kick = (f: TAbstractFile) => { if (!/\/dek-[a-z0-9]+\.md$/i.test(f.path) || !f.path.startsWith(fcDir(p))) return; window.clearTimeout(t); t = window.setTimeout(() => { DECKS = null; emit(); }, 800); };
		p.registerEvent(p.app.vault.on("modify", kick)); p.registerEvent(p.app.vault.on("create", kick)); p.registerEvent(p.app.vault.on("delete", kick));
	}
	return [...m.values()].filter((d) => !d.del).sort((a, b) => b.upd - a.upd);
}
export async function deckSave(p: MedProPlugin, d: Deck) {
	d.upd = Date.now(); (DECKS ??= new Map()).set(d.id, d);
	await ensureDir(p, fcDir(p));
	const sum = `**Dek flashcard: ${d.icon} ${d.name}** · ${d.sel.length} materi · urutan ${d.order === "urut" ? "berurutan" : d.order === "acak" ? "acak" : "jatuh tempo dulu"}`;
	await p.app.vault.adapter.write(path(p, d.id), encMd("dek flashcard", d, sum)); emit();
}
export async function deckDelete(p: MedProPlugin, id: string) {
	DECKS?.delete(id);
	try { const f = path(p, id); if (await p.app.vault.adapter.exists(f)) await p.app.vault.adapter.remove(f); } catch { /* */ }
	emit();
}
