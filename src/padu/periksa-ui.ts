/** MedPro 11.0 — tampilan pemeriksaan mandiri di halaman Sinkron & perangkat: mulai, kemajuan, hentikan, dan laporan. */
import { Notice, Platform } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { copy } from "../kit";
import { dsToast } from "../ui/ds";
import { btn, status } from "../ui/kit8";
import { periksaSemua, tulisPutaran, type Putaran } from "./periksa";

let TERAKHIR: Putaran | null = null;
export function bagianPeriksa(h: HubView, host: HTMLElement) {
	/* hanya terisi oleh skrip uji */ const U = (globalThis as { __MEDPRO_UJI?: Record<string, unknown> }).__MEDPRO_UJI; if (U) U.periksa = (o: object) => periksaSemua(h, o);
	const w = host.createDiv("mp-pd-prs"), a = w.createDiv("a"), hs = w.createDiv("hs"); let tiga = !Platform.isMobile;
	const jalan = async () => {
		let henti = false; const o = h.contentEl.createDiv({ cls: "mp-pd-prk", attr: { role: "status", "aria-live": "polite" } }), k = o.createDiv("k"); k.createEl("b", { text: "Memeriksa MedPro" }); const n = k.createDiv("n"), b = k.createDiv("b").createEl("i"); k.createEl("p", { text: "Halaman dibuka satu per satu. Data Anda tidak ditulis selama pemeriksaan, jadi jangan mengetik dulu." }); btn(k, "Hentikan", "square", () => { henti = true; }, "soft");
		try { TERAKHIR = await periksaSemua(h, { tanpa3D: !tiga, henti: () => henti, maju: (i, N, nm) => { n.setText(`${i + 1} dari ${N}, ${nm}`); b.style.width = `${((i + 1) / N) * 100}%`; } }); } catch (e) { dsToast(h.contentEl, `Pemeriksaan berhenti: ${(e as Error).message}`, { kind: "error" }); } finally { o.remove(); } h.renderPage();
	};
	btn(a, TERAKHIR ? "Periksa lagi" : "Periksa semua halaman", "stethoscope", () => void jalan(), "primary"); const l = a.createEl("label", { cls: "s" }), i = l.createEl("input", { type: "checkbox" }); i.checked = tiga; i.onchange = () => { tiga = i.checked; }; l.createSpan({ text: "Sertakan halaman 3D dan peta" });
	const R = TERAKHIR; if (!R) return; const g = R.temuan.filter((x) => x.berat), r = R.temuan.filter((x) => !x.berat), hd = hs.createDiv("hd"); status(hd, g.length ? "amber" : "green", g.length ? `${g.length} masalah` : "Tidak ada masalah"); hd.createSpan({ text: `${R.halaman} halaman, ${R.tab} tab, ${Math.round(R.ms / 1000)} detik${r.length ? `, ${r.length} catatan ringan` : ""}` });
	const M = new Map<string, { j: string; k: string; H: Set<string>; p: string }>(); for (const x of [...g, ...r]) { const q = x.j + x.ket, m = M.get(q) ?? { j: x.j, k: x.ket, H: new Set<string>(), p: x.hal }; m.H.add(PAGES[x.hal as Page]?.label ?? x.hal); M.set(q, m); }
	const L = hs.createDiv("ls"); for (const m of [...M.values()].slice(0, 40)) { const e = L.createEl("button", { cls: "r", attr: { type: "button" } }); e.createEl("b", { text: m.j }); e.createSpan({ cls: "k", text: m.k }); e.createSpan({ cls: "h", text: [...m.H].slice(0, 4).join(", ") + (m.H.size > 4 ? `, dan ${m.H.size - 4} lainnya` : "") }); e.onclick = () => h.navigate(m.p as Page); }
	const f = hs.createDiv("a"); btn(f, "Salin laporan", "copy", () => void copy(tulisPutaran(R)), "soft"); btn(f, "Simpan ke vault", "file-plus-2", () => void (async () => { const v = h.app.vault, dir = h.plugin.data.settings.noteFolder || "MedPro", t = new Date(R.t), dua = (x: number) => String(x).padStart(2, "0"), path = `${dir}/Pemeriksaan MedPro ${t.getFullYear()}-${dua(t.getMonth() + 1)}-${dua(t.getDate())} ${dua(t.getHours())}.${dua(t.getMinutes())}.md`; try { if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir); if (v.getAbstractFileByPath(path)) { new Notice("Laporan ini sudah disimpan."); return; } await v.create(path, tulisPutaran(R)); dsToast(h.contentEl, `Disimpan di ${path}`, { kind: "success" }); } catch (e) { dsToast(h.contentEl, `Gagal menyimpan: ${(e as Error).message}`, { kind: "error" }); } })(), "soft");
}
