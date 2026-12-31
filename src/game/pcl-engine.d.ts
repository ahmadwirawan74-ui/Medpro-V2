/** Deklarasi tipe untuk modul virtual "pcl-engine" (lihat pclEnginePlugin di esbuild.config.mjs). */
declare module "pcl-engine" {
	export interface PclSaveData { slots61?: unknown[]; save?: unknown; settings?: Record<string, unknown> }
	export interface PclGameOpts {
		data?: PclSaveData;
		app?: unknown;
        onRestore?: (d:PclSaveData)=>void;
		photoDir?: string;
		/** Dipanggil saat game menyimpan; `now` = penyimpanan penting (manual / akhir hari). */
		onSave?: (d: PclSaveData, now?: boolean) => unknown;
	}
	export class PixelClinicGame {
		constructor(host: HTMLElement, opts: PclGameOpts);
		destroy(): void;
		requestSave(now?: boolean): void;
		/** Antrekan & panggil pasien untuk kasus tertentu (id kasus, mis. "faringitis" atau "mp:hnp"). */
		practiceCase(id: string): boolean;
		/** Dari MedPro: pasien di dunia game bila fasilitas memadai, selain itu Latihan langsung. */
		practiceFromMedPro(id: string): boolean;
		/** Buka rekam medis kasus sebagai Latihan langsung (tanpa pasien di dunia game). */
		drillCase(id: string): boolean;
		closePanel(silent?: boolean): void;
		/** Terapkan tema jendela, ukuran teks, filter mata & gerak dikurangi. */
		applyUiSettings(): void;
		/** 5.12: layar penuh (menutupi bilah Obsidian; Fullscreen API bila diizinkan). */
		toggleFull(on?: boolean): void;
		/** 5.12: HUD ringkas. */
		toggleHudMin(on?: boolean): void;
		/** Buka menu Pixel Hospital (pratinjau). */
		menuRs?(halaman?: "menu" | "lab"): void;
		/** 5.13: koin dari belajar flashcard MedPro. */
		studyReward(n: number): void;
		/** 12.0: koin misi Ruang praktik, jumlahnya sudah dihitung sekali per misi */
		koinMisi12?(n: number): void;
		title: unknown;
	}
	/** Data mentah progres (lihat pclSummary di engine/99_exports.js). */
	export interface PclRawSummary {
		level: number; day: number; coins: number; rep: number; tier: string;
		cases: number; gradeA: number; dxOk: number; curated: number; curatedMp: string[];
		seen: { id: string; mp: string; score: number }[];
		recent: { id: string; mp: string; g: string; s: number; d: number }[];
	}
	export function pclInstall(bridge: unknown): void;
	export function pclCuratedMp(): string[];
	export function pclSummary(save: unknown): PclRawSummary;
	export function pclCaseIdFor(mp: string): string | null;
	export const PCL_VERSION: string;
}
