/** Widget "Lanjutkan": draf, hasil, tugas, dan sesi yang belum selesai dari semua modul. Daftarnya dibaca setelah Beranda tampil, supaya pembukaan tidak menunggu modul klinis. */
import { dengar } from "../../padu/peristiwa";
import type { Widget10 } from "../core/tipe";
import { ik, kosong, tertutup } from "../rupa/bagian";
const HAL = 20 * 6e4;
export const lanjut: Widget10 = {
	id: "lanjut", t: "Lanjutkan pekerjaan", jd: "Lanjutkan", ket: "Draf, hasil yang ditunggu, tugas, dan sesi yang terhenti. Ketuk untuk kembali tepat ke tempatnya.", ik: "linimasa", ig: "history", kat: "produktif", warna: "#2563eb", uk: ["4x2", "4x3", "4x4", "6x2", "6x3"], awal: "4x3", peka: true, penting: () => .5,
	render: (k) => {
		const h = k.hub; k.el.addClass("mp-w10-lj"); let t0 = 0;
		const gambar = async () => {
			if (tertutup(k)) return; const m = await import("../../padu/lanjut"), p = await import("../../padu/pasien"); if (!k.hidup()) return; t0 = Date.now(); const L = m.pekerjaan(h); k.el.empty(); if (tertutup(k)) return;
			if (!L.length) { kosong(k.el, "Tidak ada yang tertunda", "Draf, hasil yang ditunggu, dan tugas akan muncul di sini.", undefined, "linimasa"); return; }
			/* baris terakhir disisakan untuk bacaan atau sesi terbaru, supaya tidak selalu tertutup tugas klinis */ const n = k.h >= 4 ? 6 : k.h >= 3 ? 4 : 2, T = L.slice(0, n), ss = L.filter((x) => x.j === "sesi").sort((a, b) => b.at - a.at)[0]; if (ss && L.length > n && !T.some((x) => x.j === "sesi")) T[n - 1] = ss; const w = k.el.createDiv("ls"); for (const x of T) { const b = w.createEl("button", { cls: x.tone ? "is-" + x.tone : "", attr: { type: "button", title: x.aksi } }); ik(b, x.ic); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: x.t }); t.createSpan({ cls: "s", text: [x.st, x.j === "draf" ? `diubah ${p.lamaTeks(x.at)}` : x.s].filter(Boolean).join(", ") }); ik(b, x.j === "tugas" ? "check" : "chevron-right", "go"); b.onclick = () => { x.go(); if (x.j === "tugas") void gambar(); }; }
			if (L.length > n) { const b = k.el.createEl("button", { cls: "sm", text: `Lihat semua (${L.length})`, attr: { type: "button" } }); b.onclick = () => void import("../../padu/kerja").then((q) => q.bukaKerja(h)); }
		};
		void gambar(); for (const e of ["document:saved", "prescription:updated", "task:completed", "laboratory:updated", "observation:corrected"] as const) k.lepas(dengar(e, () => window.setTimeout(() => { if (k.hidup()) void gambar(); }, 60)));
		k.menit(() => { if (Date.now() - t0 > HAL) void gambar(); }); return { segarkan: () => void gambar(), tampak: (v) => { if (v && Date.now() - t0 > 6e4) void gambar(); } };
	},
};
