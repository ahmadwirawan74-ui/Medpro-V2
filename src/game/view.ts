/**
 * MedPro 5.0 — Pixel Clinic sebagai BAGIAN TERSENDIRI di MedPro.
 * - Tab/tampilan sendiri ("medpro-pixel-clinic"), tidak mengubah tab MedPro yang sedang dibuka.
 * - Data game disimpan terpisah di data MedPro pada kunci `game` (tidak menyentuh data klinis/pasien).
 * - Penyimpanan dibatasi (maks. sekali per 30 detik, kecuali simpan penting) agar tidak membebani
 *   penyimpanan & sinkronisasi MedPro.
 * - Mesin game hanya berjalan saat tab game terbuka & terlihat; ditutup = berhenti total.
 */
import { ItemView, Notice, WorkspaceLeaf, normalizePath } from "obsidian";
import type MedProPlugin from "../main";
import { PixelClinicGame, pclInstall, pclCaseIdFor, type PclSaveData } from "pcl-engine";
import { buildBridge } from "./bridge";
import { takeStudyCoins } from "../fc/review";
import { koinMisi } from "../il/data/ruang";
import type { HubView } from "../hub-view";
import { renderLogin } from "../license-ui";
import { themeAttr } from "../theme";

export const VIEW_TYPE_PCL = "medpro-pixel-clinic";
const SAVE_EVERY_MS = 30000;

export class ClinicGameView extends ItemView {
	game: PixelClinicGame | null = null;
	private persistTO: number | null = null;
	private lastPersist = 0;
	constructor(leaf: WorkspaceLeaf, private plugin: MedProPlugin) { super(leaf); }
	getViewType() { return VIEW_TYPE_PCL; }
	getDisplayText() { return "Pixel Clinic — simulasi klinik"; }
	getIcon() { return "gamepad-2"; }

	private cssHooked = false;
    private rewardTimer: number | null = null;
	async onOpen() {
		// tema jendela "Ikuti Obsidian": perbarui saat tema Obsidian diganti
		if (!this.cssHooked) { this.cssHooked = true; this.registerEvent(this.app.workspace.on("css-change", () => this.game?.applyUiSettings())); }
		await this.mount();
	}
	async onClose() { this.unmount(); }

	/** (Ulang) pasang game; dipanggil juga saat status lisensi berubah. */
	async mount() {
		this.unmount();
		const el = this.contentEl;
		el.empty();
		el.removeClass("mp", "pcl-view-content");
		if (!this.plugin.lic.ok) {
			el.addClass("mp");
			el.setAttr("data-mp-theme", themeAttr(this.plugin.data.settings.theme).attr);
			renderLogin(this.plugin, el);
			return;
		}
		el.addClass("pcl-view-content");
		await importStandaloneSave(this.plugin);
		this.cadangkan();
		try {
			pclInstall(buildBridge(this.plugin));
		} catch (e) {
			console.error("[Pixel Clinic] gagal memasang data MedPro", e);
			new Notice("Pixel Clinic: sebagian data MedPro gagal dimuat — game tetap berjalan dengan kasus bawaan.");
		}
		const host = el.createDiv("pcl-host");
		this.game = new PixelClinicGame(host, {
			data: (this.plugin.data.game as PclSaveData | undefined) ?? {},
			app: this.app,
			photoDir: (this.plugin.data.settings.noteFolder || "MedPro").replace(/\/+$/, "") + "/Pixel Clinic",
			onSave: (d, now) => this.onGameSave(d, !!now),
            onRestore: (d) => {
                this.unmount();
                this.plugin.data.game=d;
                this.plugin.requestSave();
                void this.mount();
            },
		});
		// 5.13: koin dari ulangan flashcard di MedPro (dicek berkala selama game terbuka)
		this.rewardTimer = window.setInterval(() => { if (this.game) { const n = takeStudyCoins(); if(n) this.game.studyReward(n); /* misi Ruang praktik yang selesai: koin sekali per misi */ const m = koinMisi({ plugin: this.plugin } as unknown as HubView); if (m) this.game.koinMisi12?.(m); } }, 4000);
		const pend = this.plugin.pclPending;
		if (pend) { this.plugin.pclPending = null; window.setTimeout(() => this.practice(pend), 400); }
		if (this.plugin.pclRsPending) { this.plugin.pclRsPending = false; const g = this.game; window.setTimeout(() => g?.menuRs?.(), 500); }
		if (this.plugin.pclFullPending) { this.plugin.pclFullPending = false; const g = this.game; window.setTimeout(() => g?.toggleFull?.(true), 250); }
	}

	unmount() {
        if (this.rewardTimer !== null) {window.clearInterval(this.rewardTimer); this.rewardTimer=null;}
		if (this.game) {
			const g = this.game;
			this.game = null;
			try { g.destroy(); } catch (e) { console.error("[Pixel Clinic]", e); }
		}
		this.flush();
	}

	/** Simpan satu salinan progres lama sebelum format baru (tambahan `rs`) ditulis. Salinan ini tidak pernah ditimpa. */
	private cadangkan() { const D = this.plugin.data, g = D.game as PclSaveData | undefined; if (D.gameSebelumRs || !g?.save) return; try { D.gameSebelumRs = { versi: this.plugin.manifest.version, kapan: Date.now(), game: JSON.parse(JSON.stringify(g)) as unknown }; this.plugin.requestSave(); } catch (e) { console.error("[Pixel Hospital] cadangan progres gagal dibuat", e); } }

	/** Latih kasus untuk penyakit MedPro tertentu (dipanggil dari halaman MedPro). */
	practice(mp: string) {
		const g = this.game;
		if (!g) { this.plugin.pclPending = mp; return; }
		const id = pclCaseIdFor(mp);
		if (!id) { new Notice("Penyakit ini belum punya kasus di Pixel Clinic (hanya SKDI 4A, 3A, dan 3B)."); return; }
		g.practiceFromMedPro(id);
	}

	private onGameSave(d: PclSaveData, now: boolean) {
		this.plugin.data.game = d;
		const wait = now ? 0 : Math.max(0, SAVE_EVERY_MS - (Date.now() - this.lastPersist));
		if (this.persistTO !== null) { if (!now) return; window.clearTimeout(this.persistTO); }
		this.persistTO = window.setTimeout(() => { this.persistTO = null; this.persist(); }, wait);
	}
	private persist() { this.lastPersist = Date.now(); this.plugin.requestSave(); }
	private flush() {
		if (this.persistTO !== null) { window.clearTimeout(this.persistTO); this.persistTO = null; this.persist(); }
	}
}

/** Pindahkan progres dari plugin lama "pixel-clinic-life" (sekali, bila data game MedPro masih kosong). */
async function importStandaloneSave(plugin: MedProPlugin) {
	if (plugin.data.game || plugin.data.pclImportChecked) return;
	plugin.data.pclImportChecked = true;
	try {
		const a = plugin.app.vault.adapter;
		const p = normalizePath(`${plugin.app.vault.configDir}/plugins/pixel-clinic-life/data.json`);
		if (!(await a.exists(p))) return;
		const j = JSON.parse(await a.read(p)) as PclSaveData | null;
		if (j && j.save) {
			plugin.data.game = { save: j.save, settings: j.settings ?? {} };
			plugin.requestSave();
			new Notice("Pixel Clinic: progres dari plugin lama \"Pixel Clinic & Cozy Home\" sudah dipindahkan ke MedPro. Plugin lama boleh dinonaktifkan.", 9000);
		}
	} catch (e) {
		console.error("[Pixel Clinic] gagal membaca progres plugin lama", e);
	}
}

/** Buka (atau tampilkan) tab game; opsional langsung memanggil pasien kasus penyakit `mp`. */
export async function openPixelClinic(plugin: MedProPlugin, mp?: string, opts?: { full?: boolean; /** buka menu Pixel Hospital */ rs?: boolean }) {
	const ws = plugin.app.workspace;
	let leaf = ws.getLeavesOfType(VIEW_TYPE_PCL)[0];
	// 5.12: "Main layar penuh" — game menutupi seluruh layar (bilah tab & navigasi HP tidak menutupi)
	if (opts?.full) {
		const v0 = leaf?.view;
		if (v0 instanceof ClinicGameView && v0.game) window.setTimeout(() => v0.game?.toggleFull?.(true), 60);
		else plugin.pclFullPending = true;
	}
	if (opts?.rs) { const v0 = leaf?.view; if (v0 instanceof ClinicGameView && v0.game) window.setTimeout(() => v0.game?.menuRs?.(), 60); else plugin.pclRsPending = true; }
	if (!leaf) {
		leaf = ws.getLeaf("tab");
		await leaf.setViewState({ type: VIEW_TYPE_PCL, active: true });
	}
	ws.revealLeaf(leaf);
	if (mp) {
		const v = leaf.view;
		if (v instanceof ClinicGameView) v.practice(mp);
		else plugin.pclPending = mp;
	}
}

/** Pasang ulang semua tab game (mis. setelah login/logout lisensi). */
export function remountGames(plugin: MedProPlugin) {
	for (const l of plugin.app.workspace.getLeavesOfType(VIEW_TYPE_PCL)) { const v = l.view; if (v instanceof ClinicGameView) void v.mount(); }
}
