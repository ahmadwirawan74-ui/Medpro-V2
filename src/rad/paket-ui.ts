/** Radiologi — laci paket citra: ukuran, isi, pasang, impor, hapus, sumber dan lisensi. */
import { btn, dsConfirm, dsDrawer, dsToast, icon, tag, type HubView } from "../rl/dasar";
import { KASUS_R } from "./kasus";
import { hapusR, imporR, mbR, PAKET_R, pasangR, terpasang, type InfoPaket } from "./paket";
import { lepasStudi } from "./studi";
import { daftarSumber } from "./register-ui";
import { daftarImpor, imporCitra } from "./impor";

export function laciPaket(h: HubView, ubah: () => void, /** alasan laci ini dibuka, mis. dari halaman penyakit */ pesan = "") {
	dsDrawer(h.contentEl, "Paket citra", (b) => {
		b.addClass("mp-rdl-pk"); const isi = () => {
			b.empty(); if (pesan) { const d = b.createDiv("dn is-inf"); d.createSpan({ text: pesan }); icon(d, "info", 16); } b.createEl("p", { cls: "mp-9-ket", text: "Citra disimpan di perangkat ini dan bisa dipakai tanpa internet. Menghapus paket tidak menghapus progres, kartu, atau catatan." });
			baris(b, "Contoh awal", "Tertanam di plugin", KASUS_R.filter((k) => k.paket === "mula").length, null, true); for (const p of PAKET_R) baris(b, p.n, p.d, KASUS_R.filter((k) => k.paket === p.id).length, p, terpasang(p.id)); baris(b, "Dihitung di perangkat", "Foto, CT, dan MRI sintetis dari model anatomi", KASUS_R.filter((k) => k.paket === null && k.asal !== "impor").length, null, true);
			daftarImpor(h, b, () => { isi(); ubah(); }); const a = b.createDiv("ak"); btn(a, "Impor citra sendiri", "folder-input", () => imporCitra(h, () => { if (b.isConnected) isi(); ubah(); }), "", { sm: true }); btn(a, "Sumber dan lisensi", "scale", () => daftarSumber(h), "ghost", { sm: true });
		};
		const baris = (w: HTMLElement, n: string, d: string, k: number, p: InfoPaket | null, ada: boolean) => { const r = w.createDiv("r"), i = r.createDiv("i"); icon(i, ada ? "package-check" : "package", 20); const t = r.createDiv("t"); t.createEl("b", { text: n }); t.createSpan({ text: `${d}. ${k} kasus${p ? `, ${mbR(p.b)}` : ""}` }); const s = t.createDiv("st"), a = r.createDiv("a"); if (!p) { tag(a, "Siap", { tone: "green" }); return; } if (ada) { tag(a, "Terpasang", { tone: "green" }); btn(a, "Hapus", "trash-2", async () => { if (await dsConfirm(h.contentEl, { title: `Hapus ${p.n}?`, message: `Berkas ${mbR(p.b)} dihapus dari perangkat. Kasusnya bisa dipasang lagi kapan saja; progres tetap ada.`, confirm: "Hapus", danger: true })) { await hapusR(h, p); lepasStudi(); isi(); ubah(); } }, "ghost", { sm: true }); return; }
			btn(a, `Pasang ${mbR(p.b)}`, "download", async (e) => { const x = e.currentTarget as HTMLButtonElement; x.disabled = true; const ok = await pasangR(h, p, (m) => s.setText(m)); if (!x.isConnected) return; if (ok) { dsToast(h.contentEl, `${p.n} terpasang`, { kind: "success" }); isi(); ubah(); } else { x.disabled = false; x.querySelector("span")?.setText("Coba lagi"); } }, "primary", { sm: true }); btn(a, "Dari berkas", "folder-open", () => imporR(h, p, () => { isi(); ubah(); }), "ghost", { sm: true }); }; isi();
	});
}
