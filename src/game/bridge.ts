/**
 * MedPro 6.5.0 — jembatan Pixel Clinic ↔ MedPro.
 * Mengisi game dengan data MedPro (obat, kategori obat, kasus SKDI otomatis, metadata penyakit) dan
 * menyediakan navigasi "Pelajari di MedPro" (penyakit, obat, pemeriksaan fisik, prosedur, halaman).
 * Game berjalan di tab sendiri; navigasi membuka/menampilkan tab MedPro tanpa menutup game.
 */
import { DISEASES } from "../med-dis";
import { catatJawab } from "../f9/dasar";
import { PROCS } from "../f-proc-data";
import { checkIx } from "../med-engine";
import { encMd, decMd, ensureDir } from "../fc/store";
import { normalizePath } from "obsidian";
import { CAT, setImgPlugin, resolveImg, srcOf, seriesFiles, sliceImg } from "../anat3/img3";
import { newCard, schedule, FS_DEFAULT, type FsCard, type Rating } from "../fc/fsrs";
import type MedProPlugin from "../main";
import type { MedHubView, Page } from "../hub-view";
import { DRUGS, CATS, type Reg } from "../med-data";
import { PFM } from "../med-pf-skdi";
import { diseaseById } from "../med-dis";
import { openDisease } from "../medis3";
import { openDrug } from "../medis";
import { openPf, openPfMat } from "../med-pfui";
import { openProc } from "../f-proc";
import { generateCases, levelOf, skdOf } from "./casegen";
import { pclCaseIdFor, pclCuratedMp } from "pcl-engine";
import { Notice } from "obsidian";
import { arenaAddXp } from "../arena";
import { rnHasDz } from "../rn/store";
import { todayCounts as pixelCards } from "../fc/store";
import { studySel } from "../fc/studio";
import type { HubView } from "../hub-view";
import { pomo as pixelPomo, todayCount as pixelFocus } from "../pomo";
import { isLearned, toggleLearned } from "../dz-learn";
import { DAILY_BONUS, dailyCase, markDailyDone } from "./daily";
import { enrichCase, KLINIS_BANK } from "./klinis/enrich";
import { jembatanRs } from "./rs/jembatan";
import { alat12 } from "./alat12";

export interface CaseDoneInfo { mp: string; caseId: string; score: number; grade: string; unit: string; settings?: { mpXp?: boolean }; repeat?: boolean; improved?: boolean; drill?: boolean }

const fmtN = (n: number) => String(n).replace(".", ",");
const span = (d?: [number, number]) => (!d ? "" : d[0] === d[1] ? fmtN(d[0]) : `${fmtN(d[0])}–${fmtN(d[1])}`);
const clip = (s: string, n = 120) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
/** Aturan pakai standar dari regimen MedPro (untuk kertas resep di game). */
function sigText(r: Reg): string {
	const u = r.unit ?? "mg";
	const how = r.every || (r.freq ? `${r.freq}× sehari` : "");
	let s: string;
	switch (r.kind) {
		case "fixed": s = [`${span(r.dose)} ${u}`, r.route, how].filter(Boolean).join(" · "); break;
		case "kg": s = [`${span(r.dose)} ${u}/kg per kali`, r.route, how].filter(Boolean).join(" · "); break;
		case "kgday": s = [`${span(r.dose)} ${u}/kg/hari`, r.route, r.freq ? `dibagi ${r.freq} dosis` : r.every ?? ""].filter(Boolean).join(" · "); break;
		case "text": s = r.text ?? r.label; break;
		default: s = `${r.route} — dosis menurut ${r.kind === "band" ? "berat badan" : r.kind === "age" ? "usia" : "tahapan"} (lihat MedPro)`;
	}
	return clip(r.label ? `${s} (${r.label})` : s);
}

/** Ringkas label sediaan: "Tablet 500 mg / Sirup 125 mg/5 mL". */
function prepLabel(labels: string[]): string {
	const xs = labels.slice(0, 2).map((l) => l.replace(/^Tablet\b/i, "tab").replace(/^Kapsul\b/i, "kaps").replace(/^Injeksi\b/i, "inj").replace(/^Sirup\b/i, "sirup").replace(/^Suspensi\b/i, "susp"));
	return xs.join(" / ") || "—";
}

/** XP belajar Arena MedPro per kasus selesai (sebanding dengan ±1 kasus misteri Arena per menit bermain). */
const XP_BY_GRADE: Record<string, number> = { S: 30, A: 24, B: 16, C: 8, D: 4 };

export function buildBridge(plugin: MedProPlugin) {
	/** Penyimpanan MedPro (store/med) hanya butuh hub.plugin. */
	const H = { plugin } as unknown as HubView;
	const withHub = (fn: (hub: MedHubView) => void) => {
		void plugin.open().then((hub) => { try { fn(hub); } catch (e) { console.error("[Pixel Clinic] navigasi MedPro gagal", e); } });
	};
	const drugs: Record<string, [string, string, string, string, string, string]> = {};
	for (const d of DRUGS) {
		const ad = d.regs.find((r) => r.who === "dewasa");
		const ch = d.regs.find((r) => r.who === "anak");
		drugs[d.id] = [d.name, prepLabel(d.preps.map((p) => p.label)), d.cat, [d.id, ...(d.alias ?? []), d.cls].join(" ").toLowerCase(), ad ? sigText(ad) : "", ch ? sigText(ch) : ""];
	}
	const cats: Record<string, string> = {};
	for (const c of CATS) cats[c.id] = c.name;
	return {
		source: "MedPro " + plugin.manifest.version,
		/** Pixel Hospital (pratinjau): karakter, kasus berskenario, dan tampilan konsultasi. */
		/** 12.0: benda di ruangan → Alat Medis dan Radiologi */
		alat12: alat12(plugin, withHub as (f: (h: HubView) => void) => void),
		rs: jembatanRs((jenis, id) => { if (jenis === "penyakit") { if (diseaseById(id)) withHub((h) => openDisease(h, id)); } else if (jenis === "obat") withHub((h) => openDrug(h, id)); else withHub((h) => openPf(h, id)); }),
        procedures61: PROCS,
        vault61: async (slot: number, value?: unknown) => {
            if (![1,2,3].includes(slot)) throw Error("Slot tidak valid");
            const dir = normalizePath((plugin.data.settings.noteFolder || "MedPro") + "/Pixel Clinic");
            const path = dir + "/Progres-"+slot+".md", adapter = plugin.app.vault.adapter;
            const existing = await adapter.exists(path) ? await adapter.read(path) : "";
            if(existing && !existing.startsWith("<!-- MedPro · Pixel Clinic 6.1")) throw Error("Nama berkas sudah digunakan");
            if(value) {
                await ensureDir(plugin,dir);
                await adapter.write(path, encMd("Pixel Clinic 6.1", value, "# Pixel Clinic · Slot "+slot));
                return path;
            }
            if(existing.length>8000000) throw Error("Berkas terlalu besar");
            return decMd(existing);
        },
        rx61:(id:string)=>DRUGS.find(d=>d.id===id)?.preps.map(p=>p.label)??[],

        fsrs61: (card: FsCard | null, rating: Rating, id: string) => schedule(FS_DEFAULT, card || newCard(), rating, Date.now(), id).card,
        img61: async (id: string, pos: number) => {
            setImgPlugin(plugin);
            const series = id.startsWith("series-") ? id.substring(7) : "";
            const files = series ? await seriesFiles(series) : [];
            const i = series ? (files[pos] ? await sliceImg(series, files[pos]) : null) : await resolveImg(id);
            return i ? { src: srcOf(i), label: CAT[id]?.cap || i.title, credit: [i.artist, i.lic].filter(Boolean).join(" · "), link: i.page, n: files.length || 1 } : null;
        },
        ix61: (ids: string[]) => {
            const list = DRUGS.filter(d => ids.includes(d.id));
            const {hits, dupes, triple} = checkIx(list);
            return [...hits.map(h => h.a.name+" × "+h.b.name+" · "+h.rule.sev+" · "+h.rule.eff), ...dupes.map(d => d.label+" · "+d.drugs.map(x => x.name).join(", ")), ...(triple ? ["Kombinasi rangkap · "+triple.map(x=>x.name).join(", ")] : []), ...ids.filter(id=>!list.some(d=>d.id===id)).map(id=>"Belum diperiksa · "+id)];
        },
		cats,
		drugs,
		cases: generateCases(pclCuratedMp()),
		/** 5.9: anamnesis terstruktur & pemeriksaan fisik per item, dibuat per pasien saat rekam medis dibuka. */
		klinis: {
			bank: KLINIS_BANK,
			enrich: (c: Parameters<typeof enrichCase>[0], p: Parameters<typeof enrichCase>[1]) => enrichCase(c, p),
		},
		diseaseMeta: (id: string) => {
			const d = diseaseById(id);
			return d ? { name: d.name, sys: d.sys, lv: levelOf(d), skd: skdOf(id) } : null;
		},
		nav: {
			disease: (id: string) => withHub((hub) => openDisease(hub, id)),
			drug: (id: string) => withHub((hub) => openDrug(hub, id)),
			pf: (id: string) => withHub((hub) => openPf(hub, id)),
			pfGroup: (g: string) => { const m = PFM.find((x) => x.g === g); if (m) withHub((hub) => openPfMat(hub, m.id)); },
			proc: (id: string) => withHub((hub) => openProc(hub, id)),
			page: (pg: string) => withHub((hub) => hub.navigate(pg as Page)),
			/** 5.13: catatan RemNote-mu untuk penyakit ini */
			rn: (id: string) => withHub((hub) => openDisease(hub, id, "rn")),
			/** 5.13: flashcard penyakit ini (FSRS) */
			cards: (id: string) => withHub((hub) => { const d = diseaseById(id); void studySel(hub, [{ k: "dz", id }], d?.name ?? "Flashcard", { icon: "🎮" }); }),
		},
		rnHas: (mp: string): boolean => rnHasDz(H, mp),
		/** Progres belajar MedPro: penyakit ditandai "sudah dipelajari" (tampil di halaman penyakit & progres per sistem). */
		study62: () => { const p = pixelPomo(plugin), d = new Date(); const key = [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); return { key, focus: pixelFocus(p), reviews: pixelCards().rev + (p.reviews[key] || 0) }; },
		learned: (mp: string): boolean => isLearned(H, mp),
		setLearned: (mp: string, on: boolean) => toggleLearned(H, mp, on),
		/** Pasien harian (sama dengan yang tampil di beranda MedPro). */
		daily: () => { const D = dailyCase(H); return { ...D, caseId: pclCaseIdFor(D.mp) }; },
		onCaseDone: (info: CaseDoneInfo): number => {
			// pasien harian: dicatat walau XP dimatikan
			const D = dailyCase(H);
			const firstDaily = info.mp === D.mp && markDailyDone(H, info.score);
			{ const d9 = DISEASES.find((x) => x.id === info.mp); catatJawab(H, { modul: "Pixel Clinic", topik: d9?.name ?? info.mp, sys: d9?.sys, dz: d9?.id, benar: info.score >= 70, soal: `Kasus Pixel Clinic: ${d9?.name ?? info.mp}`, jawab: `Nilai ${Math.round(info.score)} (${info.grade})`, kunci: "Nilai 70 atau lebih", xp: 0 }); }
			if (info.settings?.mpXp === false) return 0;
			let xp = XP_BY_GRADE[info.grade] ?? 0;
			// kasus yang diulang: XP penuh hanya bila nilainya naik (mendorong memperbaiki, bukan mengulang yang sudah dikuasai)
			if (info.repeat && !info.improved) xp = Math.round(xp / 2);
			if (firstDaily) { xp += DAILY_BONUS; new Notice(`🎯 Pasien harian Pixel Clinic selesai! Bonus +${DAILY_BONUS} XP belajar.`, 5000); }
			if (xp) arenaAddXp(H, xp);
			return xp;
		},
	};
}
