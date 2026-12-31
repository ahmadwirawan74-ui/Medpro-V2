/**
 * MedPro All In One — plugin Obsidian untuk dokter & mahasiswa kedokteran:
 * penyakit SKDI, atlas anatomi 3D, pemeriksaan fisik, obat, CPPT, jaga & SBAR, resep, lab/AGD, EKG, antidot.
 * Semua data pasien disimpan lokal di data plugin (data.json) dan tidak pernah diunggah.
 */
import { unloadGeo } from "./geo/lib";
import { decState, packManager, renderAnatBlock, setPendingState, type AState } from "./anat3/ux58";
import { skpReminder } from "./f-pribadi";
import { syncLetterhead } from "./letterhead";
import { App, Notice, Plugin, PluginSettingTab, Setting, TFile, addIcon, normalizePath } from "obsidian";
import { LOGO_RIBBON } from "./ui/logo";
import { disposeAnat3D } from "./med-anat";
import { MedHubView, Page, PAGES, VIEW_TYPE_MEDPRO } from "./hub-view";
import { med, MedState } from "./medis";
import { configureSound, stopMusic } from "./sound";
import { fcInit, migrateLegacy, perluPindah } from "./fc/store";
import { fcReminderTick, fcStartup, fcStatusBar } from "./fc/remind";
import { rnDetect } from "./rn/store";
import { legacyRnProgress, rnPerlu, RN_DIR } from "./rn/kenali";
import { RN_GAP } from "./rn/convert";
import type { HubView } from "./hub-view";
import { mmss, onPomo, PHASE, pomo, pomoTick, remaining, setPhaseEndHandler } from "./pomo";
import { onPomoPhaseEnd } from "./f-pomo";
import { disposeOcr, setOcrPlugin } from "./ocr";
import { teamReady, teamSync } from "./f-sync";
import { vaultSync, vsCfg, watchVault } from "./vaultsync";
import { cekTimer, pasangMesinTimer } from "./ct/timer";
import { LicenseManager } from "./license";
import { licenseSettings } from "./license-ui";
import { ClinicGameView, VIEW_TYPE_PCL, openPixelClinic, remountGames } from "./game/view";

import { DEFAULT_THEME, normTheme, THEME_OPTIONS, type MedProTheme } from "./theme";
import { applyPrefs, clearPrefs, type UiPrefs } from "./shell/prefs";
import { ingatTick } from "./kal/ingat";
import { jagaAset, siapkanDasar } from "./paket-dasar";
import { periksaDraf } from "./alur/draf";
import { kenali, lupakan, naikkanVersi, pulihkanJurnal } from "./alur/perangkat";
import { dariLuar, Simpanan } from "./alur/luar";
import { catatNaik } from "./alur/salinan";
import { naikkanSkema, siapSimpan } from "./alur/naik";
import { diamkanSemua } from "./padu/peristiwa";
export type { MedProTheme };
export interface MedProSettings { sound: boolean; confetti: boolean; noteFolder: string; anatHD?: boolean; /** 5.6: model anatomi 3D — "m" laki-laki, "f" perempuan */ anatModel?: "m" | "f"; /** 7.3: tampilan atlas 3D */ anatLook?: string; anatLight?: string; anatAO?: boolean; anatHair?: boolean; anatBg?: string; anatLefty?: boolean; anatPanelOff?: boolean; /** 7.3: penanda kamera cepat per model */ anatCams?: Record<string, { n: string; p: number[]; t: number[] }[]>; theme?: MedProTheme; gameRibbon?: boolean; /** 8.0: preferensi Pusat tampilan */ ui?: UiPrefs }
/** 5.0: `game` = progres Pixel Clinic (terpisah dari data klinis); `pclImportChecked` = impor plugin lama sudah dicek. */
export interface MedProData { med?: MedState & Record<string, unknown>; settings: MedProSettings; lastPage?: string; xp: number; importAsked?: boolean; version?: string; game?: unknown; /** salinan progres game sebelum Pixel Hospital pertama kali dipakai */ gameSebelumRs?: { versi: string; kapan: number; game: unknown }; pclImportChecked?: boolean }
const DEFAULTS: MedProData = { settings: { sound: true, confetti: true, noteFolder: "MedPro", anatHD: true }, xp: 0 };
export const FLASHCARD_ID = "flashcard-hafalan";

export default class MedProPlugin extends Plugin {
	data!: MedProData;
	lic!: LicenseManager;
	/** 5.0: penyakit yang menunggu dilatih saat tab Pixel Clinic siap. */
	pclPending: string | null = null;
	/** 5.12: buka game langsung dalam mode layar penuh. */
	pclFullPending = false;
	/** buka menu Pixel Hospital setelah game terpasang */
	pclRsPending = false;
	private saveTimer: number | null = null;
	/** 10.0: isi data.json yang terakhir dibaca atau ditulis perangkat ini. */
	private dasar: string | null = null;
	/** 12.0: sidik simpanan terakhir. Obsidian kadang mengira simpanan MedPro sendiri sebagai perubahan dari luar; sidik ini mengenalinya. */
	private simpanan = new Simpanan();
	/** 10.0: yang ditemukan saat data dimuat, dikabarkan sesudah tampilan siap. */
	private kabar = { pulih: 0, bentrok: 0 };

	async onload() {
		const raw = (await this.loadData()) as Partial<MedProData> | null;
		this.data = { ...DEFAULTS, ...(raw ?? {}), settings: { ...DEFAULTS.settings, ...(raw?.settings ?? {}) } };
		med(this);
		// 10.0: catatan perangkat ini yang belum sampai ke berkas dikembalikan; dua versi yang bertabrakan disimpan keduanya
		this.dasar = raw ? JSON.stringify(raw) : null; kenali(this); { const a = pulihkanJurnal(this), b = periksaDraf(this); this.kabar = { pulih: a.pulih + b.pulih, bentrok: a.bentrok + b.bentrok }; kenali(this); }
		catatNaik(this, raw); naikkanSkema(this, raw as { version?: string; med?: Record<string, unknown> } | null, this.dasar);
		syncLetterhead(this);
		this.data.version = this.manifest.version;
		setOcrPlugin(this);
		this.lic = new LicenseManager(this);
		await this.lic.init();
		this.lic.onChange(() => this.rebuildViews());
		// gambar dan model bawaan dibaca dari folder plugin; pemasangan lewat BRAT mengunduhnya satu kali
		this.register(jagaAset(this, () => this.refreshViews())); void siapkanDasar(this, () => this.lic.ok);
		this.register(() => clearPrefs());
		// 5.2: design system Klinis jadi tampilan bawaan (sekali)
		if (!(this.data as { ui52?: boolean }).ui52) { (this.data as { ui52?: boolean }).ui52 = true; const t = this.data.settings.theme as string | undefined; if (!t || t === "glass") this.data.settings.theme = DEFAULT_THEME; }
		// 5.4: tema lama dihapus → pilihan lama yang tersimpan dipetakan ke tema Klinis terdekat (gelap tetap gelap)
		this.data.settings.theme = normTheme(this.data.settings.theme);
		configureSound({ enabled: this.data.settings.sound, sfxVol: 0.6, musicVol: 0.4 });
		this.registerView(VIEW_TYPE_MEDPRO, (leaf) => new MedHubView(leaf, this));
		// 7.0: logo MedPro sebagai ikon ribbon & tab
		addIcon("medpro-logo", LOGO_RIBBON);
		this.addRibbonIcon("medpro-logo", "Buka MedPro", () => void this.open());
		this.addCommand({ id: "open", name: "Buka MedPro", callback: () => void this.open() });
		// 8.0: tema "ikut Obsidian" langsung menyesuaikan saat Obsidian berganti terang/gelap
		this.registerEvent(this.app.workspace.on("css-change", () => this.applyTheme()));
		this.addCommand({ id: "panel-cepat", name: "Panel cepat (alat di samping halaman)", callback: async () => { const v = await this.open(); v.panel(); } });
		this.addCommand({ id: "palette", name: "Cari di MedPro / palet perintah", callback: async () => { const v = await this.open(); v.palette(); } });
		// 5.0: Pixel Clinic — game simulasi klinik di tab tersendiri
		this.registerView(VIEW_TYPE_PCL, (leaf) => new ClinicGameView(leaf, this));
		if (this.data.settings.gameRibbon !== false) this.addRibbonIcon("gamepad-2", "Pixel Clinic — simulasi klinik MedPro", () => void this.openGame());
		this.addCommand({ id: "open-pixel-clinic", name: "Buka Pixel Clinic (game simulasi klinik)", callback: () => void this.openGame() });
		for (const [pg, meta] of Object.entries(PAGES)) {
			if (pg === "med" || !meta) continue;
			this.addCommand({ id: `open-${pg}`, name: `Buka ${meta.label}`, callback: () => void this.open(pg as Page) });
		}
		for (const [id, name] of [["jadwal", "Kalender: tambah jadwal"], ["hari", "Kalender: jadwal hari ini"], ["jaga", "Kalender: jaga berikutnya"], ["kosong", "Kalender: cari waktu kosong"], ["tugas", "Kalender: tambah tugas"]]) this.addCommand({ id: `kalender-${id}`, name, callback: async () => { const v = await this.open(); (await import("./kal/ui/aksi")).aksi(v, id); } });
		this.addCommand({ id: "import-flashcard", name: "Impor data Medis dari Flashcard Hafalan", callback: () => void this.importFromFlashcard(true) });
		this.addSettingTab(new MedProSettingTab(this.app, this));
		// 5.8: tautan obsidian://medpro-anat?s=… & blok kode ```medpro-anat``` membuka atlas 3D pada tampilan tersimpan
		const openAnatState = async (st: AState) => {
			if (st.s && st.s !== (this.data.settings.anatModel ?? "m")) { this.data.settings.anatModel = st.s; this.requestSave(); }
			setPendingState(st); const v = await this.open("medanat" as Page); if (v.page === "medanat") v.renderPage();
		};
		this.registerObsidianProtocolHandler("medpro-anat", (params) => { const st = params.s ? decState(params.s) : null; if (st) void openAnatState(st); else void this.open("medanat" as Page); });
		this.registerMarkdownCodeBlockProcessor("medpro-anat", (src, el) => renderAnatBlock(src, el, (st) => void openAnatState(st)));
		this.registerInterval(window.setInterval(() => { if (this.lic.ok) { cekTimer(); ingatTick(this); fcReminderTick(this); } }, 30000));
		// 5.13: Studio Flashcard — jadwal FSRS bersama (MedPro/Kartu/*.md, ikut sinkron), pengingat & status bar
		fcStatusBar(this);
		this.addCommand({ id: "flashcard-due", name: "Studio Flashcard: ulang kartu jatuh tempo", callback: async () => { const v = await this.open("mflash" as Page); const { studyDue } = await import("./fc/studio"); void studyDue(v as unknown as HubView); } });
		// CPPT tim: sinkron otomatis tiap ±60 detik (hanya bila sudah dihubungkan)
		this.registerInterval(window.setInterval(() => { if (this.lic.ok && teamReady(this)) void teamSync(this); if (this.lic.ok && vsCfg(this).on) void vaultSync(this); }, 60000));
		watchVault(this);
		// Pomodoro: detak tiap detik (ringan bila tidak berjalan) + status bar desktop
		setPhaseEndHandler((p, ended, s) => onPomoPhaseEnd(null, ended, s, p));
		const sb = this.addStatusBarItem(); sb.addClass("mp-status-pomo"); sb.onclick = () => void this.open("mpomodoro" as Page);
		const drawSb = () => { const s = pomo(this); const r = s.run; if (!r) { sb.setText(""); sb.style.display = "none"; return; } sb.style.display = ""; sb.setText(`${PHASE[r.phase].icon} ${r.waiting ? "siap" : mmss(remaining(r))}${r.left !== undefined ? " ⏸" : ""}`); sb.setAttr("aria-label", "Pomodoro MedPro"); };
		this.register(onPomo(drawSb)); drawSb();
		this.registerInterval(window.setInterval(() => { if (pomo(this).run) pomoTick(this); }, 1000));
		/* HP menutup aplikasi latar tanpa pemberitahuan: tulisan yang masih menunggu jeda simpan langsung ditulis begitu layar ditinggalkan. */
		this.registerDomEvent(document, "visibilitychange", () => { if (document.visibilityState === "hidden" && this.saveTimer) void this.saveNow(); });
		this.app.workspace.onLayoutReady(() => { pasangMesinTimer(this); if (this.kabar.pulih) this.requestSave(); if (this.kabar.bentrok) this.kabariBentrok(this.kabar.bentrok); if (this.lic.ok) { skpReminder(this); ingatTick(this); if (teamReady(this)) void teamSync(this); if (vsCfg(this).on) window.setTimeout(() => void vaultSync(this), 3000); } void this.flashcardStartup(); });
	}
	/** 5.13: muat jadwal flashcard, pindahkan jadwal lama (kotak) ke FSRS sekali, kenali catatan RemNote dari perangkat lain. */
	private async flashcardStartup() {
		try {
			await fcInit(this);
			const fake = { plugin: this } as unknown as HubView;
			const m = med(this) as unknown as { srs?: Record<string, { b: number; due: number }> };
			// 10.0.1: pengolah RemNote besar, jadi hanya dimuat bila jadwal lama belum dipindah atau paketnya memang ada di vault
			if (perluPindah()) await migrateLegacy(this, { rnProg: await legacyRnProgress(this), dzSrs: m.srs, gapsRn: RN_GAP, gapsDz: [1, 1, 3, 7, 14, 30, 60] });
			const kenali = () => void rnPerlu(this).then((y) => { if (y) void rnDetect(fake); }); window.setTimeout(kenali, 4000);
			this.registerEvent(this.app.vault.on("create", (f) => { if (f.path === `${RN_DIR}/catatan-remnote.md`) window.setTimeout(kenali, 1500); }));
			await fcStartup(this);
		} catch (e) { console.error("MedPro flashcard: gagal memulai", e); }
	}
	onunload() { void import("./fc/store").then(({ fcFlush }) => fcFlush()); unloadGeo(); diamkanSemua();
		disposeAnat3D(); stopMusic(); void disposeOcr();
		if (this.saveTimer) { window.clearTimeout(this.saveTimer); naikkanVersi(this); void this.saveData(this.data); }
	}

	/** 10.1: naik setiap ada yang disimpan atau diganti dari luar. Ingatan singkat (fakta pasien, indeks pencarian) memakainya untuk tahu kapan menyusun ulang. */
	rev = 0;
	private saveReqL = new Set<() => void>();
	private savedL = new Set<() => void>();
	onSaveRequest(f: () => void) { this.saveReqL.add(f); return () => { this.saveReqL.delete(f); }; }
	onSaved(f: () => void) { this.savedL.add(f); return () => { this.savedL.delete(f); }; }
	/** Lebih dari nol selama pemeriksaan mandiri berjalan: halaman yang dibuka otomatis tidak boleh menulis data. */
	tahanSimpan = 0; perluSimpan = false;
	private async persist() { if (this.tahanSimpan > 0) { this.perluSimpan = true; return; } /* 11.0: data versi lama disalin dulu sebelum penyimpanan pertama */ const t = siapSimpan(); if (t) await t; naikkanVersi(this); const s = JSON.stringify(this.data), n = this.simpanan.mulai(s); await this.saveData(this.data); if (this.simpanan.usai(n)) this.dasar = s; for (const f of [...this.savedL]) { try { f(); } catch { /* */ } } }
	requestSave() {
		this.rev++; if (this.saveTimer) window.clearTimeout(this.saveTimer);
		this.saveTimer = window.setTimeout(() => { this.saveTimer = null; void this.persist(); }, 400);
		for (const f of [...this.saveReqL]) { try { f(); } catch { /* */ } }
	}
	/** 10.0: Obsidian memanggil ini saat data.json diganti layanan sinkronisasi selagi MedPro terbuka. */
	async onExternalSettingsChange() {
		const h = await dariLuar(this, this.simpanan, { baca: () => this.loadData() as Promise<Record<string, unknown> | null>, dasar: () => this.dasar, pasang: (s) => { this.dasar = s; }, game: () => this.app.workspace.getLeavesOfType(VIEW_TYPE_PCL).length > 0 }); if (!h) return; this.rev++;
		if (h.simpan) this.requestSave(); if (h.bentrok + h.draf) this.kabariBentrok(h.bentrok + h.draf); if (h.ambil + h.umum + h.bentrok + h.draf) { this.applyTheme(); this.refreshViews(true); }
	}
	/** 10.0: beri tahu tanpa menyebut nama pasien. */
	kabariBentrok(n: number) { new Notice(`${n} catatan berbeda antara dua perangkat. Kedua versi disimpan. Tinjau di halaman Sinkron PC & HP.`, 10000); }
	async saveNow() { if (this.saveTimer) { window.clearTimeout(this.saveTimer); this.saveTimer = null; } await this.persist(); }

	async open(page?: Page): Promise<MedHubView> {
		const ws = this.app.workspace;
		let leaf = ws.getLeavesOfType(VIEW_TYPE_MEDPRO)[0];
		if (!leaf) { leaf = ws.getLeaf("tab"); await leaf.setViewState({ type: VIEW_TYPE_MEDPRO, active: true }); }
		ws.revealLeaf(leaf);
		const v = leaf.view as MedHubView;
		if (page && v.navigate) v.navigate(page);
		return v;
	}
	openSettings() {
		const s = (this.app as unknown as { setting?: { open: () => void; openTabById: (id: string) => void } }).setting;
		if (s) { s.open(); s.openTabById(this.manifest.id); }
	}
	/** Akar semua tab MedPro yang terbuka. */
	roots(): HTMLElement[] { return this.app.workspace.getLeavesOfType(VIEW_TYPE_MEDPRO).map((l) => (l.view as MedHubView).contentEl).filter(Boolean); }
	/** Pasang tema & preferensi tampilan seketika di semua tab MedPro tanpa memuat ulang (isian & halaman terbuka tetap). */
	applyTheme(t?: MedProTheme) {
		if (t) { this.data.settings.theme = normTheme(t); this.requestSave(); }
		applyPrefs(this, this.roots());
	}
	rebuildViews() { for (const l of this.app.workspace.getLeavesOfType(VIEW_TYPE_MEDPRO)) void (l.view as MedHubView).onOpen(); remountGames(this); }
	/** 5.0: buka tab Pixel Clinic; `mp` = id penyakit yang ingin langsung dilatih. */
	async openGame(mp?: string) { await openPixelClinic(this, mp); }
	/** Gambar ulang halaman MedPro yang terbuka. `soft` = dipicu proses latar (sinkron, pengingat): ditunda sampai
	 *  pengguna tidak sedang mengetik/menggulir dan digabung bila beruntun (5.9.1). */
	refreshViews(soft = false) { for (const l of this.app.workspace.getLeavesOfType(VIEW_TYPE_MEDPRO)) { const v = l.view as MedHubView; if (soft) v.softRefresh(); else v.renderPage(); } }

	/** Jumlah tugas jaga yang belum selesai (untuk lencana navigasi). */
	openTasks(): number {
		const j = (this.data.med as Record<string, unknown> | undefined)?.jaga as { tasks?: { done?: boolean }[] } | undefined;
		return (j?.tasks ?? []).filter((t) => !t.done).length;
	}
	addCoins(n: number) { this.data.xp = (this.data.xp ?? 0) + n; this.requestSave(); }

	async openAt(path: string, line: number) {
		const f = this.app.vault.getAbstractFileByPath(path);
		if (!(f instanceof TFile)) return;
		const leaf = this.app.workspace.getLeaf("split", "vertical");
		await leaf.openFile(f, { eState: { line }, active: true });
	}
	/** Tambahkan markdown ke akhir catatan (dibuat bila belum ada). */
	async appendToNote(path: string, markdown: string): Promise<TFile | null> {
		const p = normalizePath(path.replace(/\.md$/, "") + ".md");
		const v = this.app.vault;
		let f = v.getAbstractFileByPath(p);
		if (!(f instanceof TFile)) {
			const folder = p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
			if (folder && !v.getAbstractFileByPath(folder)) await v.createFolder(folder);
			f = await v.create(p, `# ${p.split("/").pop()!.replace(/\.md$/, "")}\n`);
		}
		const file = f as TFile;
		await v.process(file, (d) => d.replace(/\s+$/, "") + "\n\n" + markdown.trim() + "\n");
		return file;
	}

	// ---------------------------------------------------------------- impor dari Flashcard Hafalan
	flashcardDataPath() { return normalizePath(`${this.app.vault.configDir}/plugins/${FLASHCARD_ID}/data.json`); }
	async flashcardHasMed(): Promise<boolean> {
		try { const a = this.app.vault.adapter; if (!(await a.exists(this.flashcardDataPath()))) return false; const j = JSON.parse(await a.read(this.flashcardDataPath())); return !!j?.med; } catch { return false; }
	}
	/** Gabungkan data Medis lama (CPPT, favorit, catatan, obat sendiri, identitas dokter) dari Flashcard Hafalan. */
	async importFromFlashcard(verbose = false): Promise<boolean> {
		let src: Record<string, unknown> | undefined;
		try {
			const a = this.app.vault.adapter;
			if (!(await a.exists(this.flashcardDataPath()))) { if (verbose) new Notice("Data Flashcard Hafalan tidak ditemukan di vault ini."); return false; }
			src = JSON.parse(await a.read(this.flashcardDataPath()))?.med;
		} catch (e) { new Notice("Gagal membaca data Flashcard Hafalan: " + (e as Error).message); return false; }
		if (!src) { if (verbose) new Notice("Flashcard Hafalan tidak memiliki data Medis."); return false; }
		const m = med(this) as Record<string, any>;
		const s = src as Record<string, any>;
		const uniq = <T>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];
		const byId = <T extends { id: string }>(a: T[] = [], b: T[] = []) => { const ids = new Set(a.map((x) => x.id)); return [...a, ...b.filter((x) => !ids.has(x.id))]; };
		let nPt = 0, nNote = 0;
		m.fav = uniq(m.fav, s.fav); m.recent = uniq(m.recent, s.recent).slice(0, 20); m.disFav = uniq(m.disFav, s.disFav); m.disRecent = uniq(m.disRecent, s.disRecent).slice(0, 12);
		m.inter = uniq(m.inter, s.inter);
		m.custom = byId(m.custom, s.custom);
		m.notes = { ...(s.notes ?? {}), ...(m.notes ?? {}) };
		m.pfDone = { ...(s.pfDone ?? {}), ...(m.pfDone ?? {}) };
		m.pfBest = { ...(s.pfBest ?? {}), ...(m.pfBest ?? {}) };
		if (s.doc && !m.doc?.name) m.doc = { ...m.doc, ...s.doc };
		if (s.quiz && !(m.quiz?.played > 0)) m.quiz = s.quiz;
		if (s.cppt) {
			m.cppt ??= { patients: [], notes: [], header: { faskes: "", unit: "", addr: "" } };
			const before = [m.cppt.patients.length, m.cppt.notes.length];
			m.cppt.patients = byId(m.cppt.patients, s.cppt.patients);
			m.cppt.notes = byId(m.cppt.notes, s.cppt.notes);
			if (s.cppt.header && !m.cppt.header?.faskes) m.cppt.header = s.cppt.header;
			nPt = m.cppt.patients.length - before[0]; nNote = m.cppt.notes.length - before[1];
		}
		this.data.importAsked = true;
		await this.saveNow();
		new Notice(`✅ Data Medis diimpor dari Flashcard Hafalan: ${nPt} pasien, ${nNote} catatan CPPT, favorit & catatan pribadi.`);
		this.refreshViews();
		return true;
	}

	/** Cadangan JSON ke vault (berisi data pasien — simpan dengan aman). */
	async backup(): Promise<string | null> {
		const v = this.app.vault;
		const dir = normalizePath(this.data.settings.noteFolder || "MedPro");
		if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir);
		const d = new Date(); const z = (n: number) => String(n).padStart(2, "0");
		const path = normalizePath(`${dir}/cadangan-medpro-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.json`);
		await v.create(path, JSON.stringify(this.data, null, 1));
		new Notice(`💾 Cadangan disimpan: ${path}`);
		return path;
	}
}

class MedProSettingTab extends PluginSettingTab {
	constructor(app: App, private p: MedProPlugin) { super(app, p); }
	display() {
		const el = this.containerEl;
		el.empty();
		el.addClass("mp-settings");
		const p = this.p;
		const m = med(p);
		const d = m.doc!;
		el.createEl("h2", { text: "MedPro All In One" });
		el.createDiv({ cls: "setting-item-description", text: `Versi ${p.manifest.version}. Alat bantu referensi klinis — bukan pengganti penilaian dokter.` });
		licenseSettings(p, el, () => this.display());
		new Setting(el).setHeading().setName("Identitas dokter (resep, CPPT, SBAR)");
		const txt = (name: string, val: string, on: (v: string) => void, ph = "") => new Setting(el).setName(name).addText((t) => t.setPlaceholder(ph).setValue(val).onChange((v) => { on(v); p.requestSave(); syncLetterhead(p); }));
		txt("Nama dokter", d.name, (v) => (d.name = v), "dr. Nama");
		txt("No. SIP", d.sip, (v) => (d.sip = v));
		txt("Alamat praktik", d.addr, (v) => (d.addr = v));
		txt("Kota", d.city, (v) => (d.city = v));
		txt("Telepon", d.phone, (v) => (d.phone = v));
		new Setting(el).setName("Kop surat, logo & tanda tangan").setDesc("Logo klinik/RS, tanda tangan, stempel, dan format nomor surat untuk semua PDF.").addButton((b) => b.setButtonText("Atur").onClick(() => { void p.open("mkop" as Page); }));
		new Setting(el).setHeading().setName("Tampilan & suara");
		new Setting(el).setName("Tema").setDesc("Otomatis = ikut terang/gelap Obsidian. Ukuran huruf, kepadatan, navigasi, dan pintasan ada di Pusat tampilan.")
			.addDropdown((dd) => { for (const [id, label] of THEME_OPTIONS) if (id !== "pro-amoled" || normTheme(p.data.settings.theme) === id) dd.addOption(id, label); /* latar hitam pekat = sakelar di Pusat tampilan */ dd.setValue(normTheme(p.data.settings.theme)).onChange((v) => p.applyTheme(normTheme(v))); })
			.addButton((b) => b.setButtonText("Pusat tampilan").onClick(() => { void p.open("mtampilan" as Page); }));
		new Setting(el).setName("Efek suara").addToggle((t) => t.setValue(p.data.settings.sound).onChange((v) => { p.data.settings.sound = v; configureSound({ enabled: v, sfxVol: 0.6, musicVol: 0.4 }); p.requestSave(); }));
		new Setting(el).setName("Konfeti saat skor sempurna").addToggle((t) => t.setValue(p.data.settings.confetti).onChange((v) => { p.data.settings.confetti = v; p.requestSave(); }));
		new Setting(el).setName("Folder catatan MedPro").setDesc("Untuk catatan penyakit/resep yang disimpan dan file cadangan.").addText((t) => t.setValue(p.data.settings.noteFolder).onChange((v) => { p.data.settings.noteFolder = v.trim() || "MedPro"; p.requestSave(); }));
		new Setting(el).setName("Anatomy Lab: utamakan model HD").setDesc("Berlaku bila paket HD sudah dipasang (laki-laki 12,9 MB, perempuan 13,9 MB) dari tombol Model dan mutu di Anatomy Lab. Matikan untuk memakai model ringan, yang lebih hemat memori di HP.").addToggle((t) => t.setValue(p.data.settings.anatHD !== false).onChange((v) => { p.data.settings.anatHD = v; p.requestSave(); new Notice("Berlaku saat Anatomy Lab dibuka lagi."); }));
		{ const box = el.createDiv(); void packManager(box, p); } 
		new Setting(el).setHeading().setName("Pixel Clinic (game simulasi klinik)");
		new Setting(el).setName("Ikon Pixel Clinic di ribbon").setDesc("Game berjalan di tab tersendiri dan memakai database penyakit, obat, pemeriksaan fisik & prosedur MedPro. Tetap bisa dibuka dari bagian 🎮 Pixel Clinic di menu samping, kartu paling akhir di Beranda, tombol Latih di halaman penyakit, atau perintah \"Buka Pixel Clinic\". Perubahan ikon berlaku setelah Obsidian dimuat ulang.")
			.addToggle((t) => t.setValue(p.data.settings.gameRibbon !== false).onChange((v) => { p.data.settings.gameRibbon = v; p.requestSave(); }))
			.addButton((b) => b.setButtonText("Buka game").onClick(() => { void p.openGame(); }));
		new Setting(el).setName("Hapus progres Pixel Clinic").setDesc("Menghapus progres game saja (level, rumah, fasilitas, buku kasus). Data klinis MedPro tidak tersentuh.").addButton((b) => b.setButtonText("Hapus progres game").setWarning().onClick(async () => {
			if (!window.confirm("Hapus seluruh progres Pixel Clinic? Tidak bisa dibatalkan.")) return;
			for (const l of p.app.workspace.getLeavesOfType(VIEW_TYPE_PCL)) l.detach();
			delete p.data.game; await p.saveNow(); new Notice("Progres Pixel Clinic dihapus.");
		}));
		new Setting(el).setHeading().setName("Data");
		{
			const v = vsCfg(p);
			new Setting(el).setName("☁️ Sinkron SEMUA data PC ↔ HP (Obsidian Sync)").setDesc(`Pasien, CPPT, resep, puyer, racikan, catatan, progres belajar & kalender disimpan per butir di folder “${(p.data.settings.noteFolder || "MedPro")}/Sinkron” sehingga ikut Obsidian Sync (aman untuk paket Standard 5 MB). Aktifkan di semua perangkat.${v.last ? ` Terakhir: ${new Date(v.last).toLocaleString("id-ID")}.` : ""}`)
				.addToggle((t) => t.setValue(!!(v.on && v.all)).onChange(async (b) => { v.all = b; if (b) v.on = true; p.requestSave(); if (b) { const n = await vaultSync(p); new Notice(n >= 0 ? "☁️ Sinkron semua data aktif" : "Sinkron gagal: " + (v.err ?? "")); } }))
				.addButton((b) => b.setButtonText("Panduan & status").onClick(() => { void p.open("msinkron" as Page); }));
		}
		new Setting(el).setName("Impor dari Flashcard Hafalan").setDesc("Gabungkan data Medis lama (pasien CPPT, favorit, catatan pribadi, obat sendiri, progres pemeriksaan fisik). Aman diulang — tidak menimpa data yang sudah ada.").addButton((b) => b.setButtonText("Impor sekarang").setCta().onClick(() => void p.importFromFlashcard(true)));
		new Setting(el).setName("Cadangkan data").setDesc("Simpan seluruh data MedPro sebagai file JSON di vault. File ini berisi data pasien — jaga kerahasiaannya.").addButton((b) => b.setButtonText("Buat cadangan").onClick(() => void p.backup()));
		let armed = 0;
		new Setting(el).setName("Hapus semua data pasien").setDesc("Menghapus semua pasien CPPT, catatan, dan tugas jaga dari perangkat ini. Tidak bisa dibatalkan.").addButton((b) => b.setButtonText("Hapus data pasien").setWarning().onClick(async () => {
			if (Date.now() - armed > 4000) { armed = Date.now(); new Notice("Ketuk sekali lagi dalam 4 detik untuk menghapus semua data pasien."); return; }
			const mm = med(p) as Record<string, any>;
			if (mm.cppt) { mm.cppt.patients = []; mm.cppt.notes = []; }
			if (mm.jaga) mm.jaga.tasks = [];
			if (mm.x?.alur10) delete mm.x.alur10; lupakan(p);
			await p.saveNow(); p.refreshViews(); new Notice("Data pasien dihapus.");
		}));
		el.createDiv({ cls: "setting-item-description", text: "🔒 Data pasien tersimpan di data plugin (.obsidian/plugins/medpro-all-in-one/data.json) pada perangkat ini. Jangan unggah file tersebut ke GitHub atau tempat umum." });
	}
}
