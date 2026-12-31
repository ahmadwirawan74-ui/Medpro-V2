/**
 * MedPro 11.0 — catatan yang sekarang melekat pada pasiennya (genogram keluarga, perjalanan kehamilan, rencana menu) tetap mudah ditemukan:
 * yang ditulis tanpa pasien, atau milik pasien lain, ditampilkan sebagai pilihan di halamannya. Tidak ada yang disalin tanpa diketuk.
 */
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { pasienK } from "../alur/inti";
import { inisial } from "../ct/simpan";
import { dsConfirm } from "../ui/ds";
import { ui } from "../shell/prefs";
import { ambilLain, isianLain } from "./laci";
import { pakaiPasien, pasienKini } from "./pasien";

export interface LainO { /** kata bendanya, mis. "Keluarga" */ apa: string; /** benar bila isinya layak ditawarkan */ ada: (d: unknown) => boolean; /** penjelasan singkat isi, mis. "4 orang" */ isi: (d: unknown) => string; /** isian yang sedang terbuka masih kosong, jadi aman diisi */ kosong: () => boolean }
export function barisLain(hub: HubView, el: HTMLElement, jalur: string, o: LainO): void {
	const kini = pasienKini(hub)?.id ?? "", L = isianLain(hub, jalur, kini).filter((x) => { try { return o.ada(x.d); } catch { return false; } }).slice(0, 12); if (!L.length) return;
	const r = el.createDiv("mp-pd-lain"); r.createSpan({ cls: "l", text: `${o.apa} lain yang tersimpan` });
	for (const x of L) {
		const p = pasienK(hub, x.kunci), n = p ? (ui(hub.plugin).privacy ? inisial(p.name) : p.name) : x.kunci === "-" ? "Ditulis tanpa pasien" : "Dari catatan yang digabung", b = r.createEl("button", { attr: { type: "button", title: p ? "Buka pasien ini" : "Pakai di sini" } });
		b.createEl("b", { text: n }); b.createSpan({ text: o.isi(x.d) });
		b.onclick = () => {
			if (p) { pakaiPasien(hub, p.id); hub.renderPage(); return; }
			void (async () => {
				if (!o.kosong() && !(await dsConfirm(hub.contentEl, { title: `Ganti ${o.apa.toLowerCase()} yang sedang terbuka?`, message: "Yang sedang terbuka tidak dibuang. Tempatnya ditukar dengan yang Anda pilih.", confirm: "Tukar" }))) return;
				ambilLain(hub, jalur, x.kunci); hub.plugin.requestSave(); new Notice(`${o.apa} dipasang${kini ? " untuk pasien ini" : ""}.`); hub.renderPage();
			})();
		};
	}
}
