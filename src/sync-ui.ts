/**
 * MedPro 3.7 — Halaman "Sinkron PC & HP": status, sakelar, sinkron sekarang, dan panduan Obsidian Sync (Standard/Plus).
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import type MedProPlugin from "./main";
import { folderOf, vaultSync, vsCfg } from "./vaultsync";
import { bagianPerangkat } from "./alur/perangkat-ui";

const ago = (t?: number) => { if (!t) return "belum pernah"; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? "baru saja" : s < 3600 ? `${Math.round(s / 60)} menit lalu` : new Date(t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
export const syncOn = (p: MedProPlugin) => { const v = vsCfg(p); return !!(v.on && v.all); };

export async function syncNow(p: MedProPlugin, quiet = false) {
	const v = vsCfg(p); if (!v.on) { v.on = true; p.requestSave(); }
	const n = await vaultSync(p);
	if (!quiet) new Notice(n >= 0 ? `☁️ Tersinkron${n ? ` · ${n} perubahan dari perangkat lain` : " · sudah sama"}` : "Sinkron gagal: " + (v.err ?? ""));
	return n;
}

export function renderSync(hub: HubView, el: HTMLElement) {
	const p = hub.plugin; const v = vsCfg(p);
	el.addClass("mp-sy");
	const all = !!(v.on && v.all);
	// ---- status
	const hero = el.createDiv("mp-sy-hero" + (all ? " is-on" : v.on ? " is-part" : ""));
	const ic = hero.createDiv("mp-sy-ic"); setIcon(ic, all ? "cloud-check" : v.on ? "cloud" : "cloud-off");
	const tx = hero.createDiv("mp-sy-tx");
	tx.createDiv({ cls: "mp-sy-t", text: all ? "Semua data tersinkron PC ↔ HP" : v.on ? "Hanya kalender & to-do yang tersinkron" : "Sinkron belum aktif" });
	tx.createDiv({ cls: "mp-sy-s", text: v.err ? `⚠️ ${v.err}` : `Terakhir: ${ago(v.last)}${v.n ? ` · ${v.n} berkas di “${folderOf(p)}”` : ""}` });
	const go = hero.createEl("button", { cls: "mp-sy-go", text: "Sinkronkan sekarang" });
	go.onclick = async () => { go.addClass("is-busy"); go.setText("Menyinkronkan…"); await syncNow(p); hub.renderPage(); };

	// ---- sakelar
	const sw = (title: string, sub: string, on: boolean, set: (b: boolean) => void, icon: string) => {
		const r = el.createDiv("mp-sy-sw" + (on ? " is-on" : ""));
		const i = r.createDiv("mp-sy-swi"); setIcon(i, icon);
		const t = r.createDiv("mp-sy-swt"); t.createDiv({ cls: "mp-sy-swn", text: title }); t.createDiv({ cls: "mp-sy-sws", text: sub });
		const tg = r.createDiv("mp-sy-tg"); tg.createDiv("mp-sy-knob");
		r.onclick = () => { set(!on); p.requestSave(); hub.renderPage(); };
	};
	sw("Sinkron SEMUA data MedPro", "Pasien & CPPT, resep, puyer, racikan, catatan, favorit, progres belajar, pengaturan tiap fitur, kalender & to-do", all, (b) => {
		v.on = b || v.on; v.all = b;
		if (b) void syncNow(p, true).then((n) => { new Notice(n >= 0 ? "☁️ Semua data disiapkan untuk disinkron. Aktifkan juga di perangkat lain." : "Sinkron gagal: " + (v.err ?? "")); hub.renderPage(); });
	}, "database");
	sw("Sinkron kalender & to-do saja", "Acara, kebiasaan, to-do pribadi, shift jaga, log fokus (tanpa data pasien)", !!v.on && !v.all, (b) => { v.on = b; if (b) v.all = false; }, "calendar");

	// ---- 10.0: beda versi, pindah perangkat, dan uji pembaruan
	bagianPerangkat(hub, el);

	// ---- cara kerja
	const how = el.createDiv("mp-sy-card");
	how.createDiv({ cls: "mp-sy-h", text: "🔄 Cara kerjanya" });
	const ul = how.createEl("ul", { cls: "mp-sy-ul" });
	for (const t of [
		`Setiap data disimpan sebagai berkas catatan kecil di folder “${folderOf(p)}”. Obsidian Sync mengirimnya ke semua perangkat (terenkripsi end-to-end).`,
		"Data dipecah per butir (per pasien, per catatan CPPT, per resep…), jadi PC dan HP boleh mengubah hal berbeda bersamaan tanpa saling menimpa. Bila catatan klinis yang SAMA diubah di dua perangkat, kedua versi disimpan sampai Anda memilih. Untuk data lain, perubahan terbaru yang dipakai.",
		"Saat pertama diaktifkan di perangkat kedua, data yang sudah ada di vault (dari perangkat pertama) didahulukan.",
		"Berjalan otomatis: ±4 detik setelah Anda mengubah sesuatu, dan setiap 1 menit. Jangan ubah atau hapus berkas di folder Sinkron secara manual.",
		`Folder catatan MedPro (Pengaturan → “Folder catatan MedPro”) harus SAMA di semua perangkat — saat ini “${p.data.settings.noteFolder || "MedPro"}”.`,
	]) ul.createEl("li", { text: t });

	// ---- panduan Obsidian Sync
	const g = el.createDiv("mp-sy-card");
	g.createDiv({ cls: "mp-sy-h", text: "📱 Panduan Obsidian Sync (paket Standard)" });
	const steps: [string, string][] = [
		["PC: hubungkan vault", "Pengaturan Obsidian → Sync → masuk akun → buat/hubungkan remote vault (vault yang berisi MedPro)."],
		["PC: atur yang disinkron", "Sync → Vault configuration sync: MATIKAN “Installed community plugin list”. main.js MedPro (10 MB) dan paket modelnya melebihi batas 5 MB paket Standard sehingga akan terkirim sepotong-sepotong. Plugin dipasang lewat BRAT di tiap perangkat."],
		["PC: aktifkan di MedPro", "Halaman ini → nyalakan “Sinkron SEMUA data”. Tunggu “Terakhir: baru saja”."],
		["HP: hubungkan vault yang sama", "Pasang Obsidian → Pengaturan → Sync → masuk → hubungkan ke remote vault yang sama. Tunggu sampai catatan selesai turun."],
		["HP: pasang MedPro lewat BRAT", "Community plugins → pasang BRAT → Add beta plugin → ahmadwirawan74-ui/Medpro-V2 → aktifkan MedPro → login lisensi (1 kali per perangkat)."],
		["HP: aktifkan sinkron", "Buka MedPro → Sinkron PC & HP → nyalakan “Sinkron SEMUA data”. Data PC langsung muncul."],
		["Pembaruan plugin", "Perbarui MedPro lewat BRAT di MASING-MASING perangkat (BRAT → Check for updates). Paket model anatomi dan pembaca foto dipasang di tiap perangkat."],
	];
	const ol = g.createDiv("mp-sy-steps");
	steps.forEach(([t, d], i) => { const s = ol.createDiv("mp-sy-step"); s.createDiv({ cls: "mp-sy-n", text: String(i + 1) }); const b = s.createDiv(); b.createDiv({ cls: "mp-sy-stt", text: t }); b.createDiv({ cls: "mp-sy-std", text: d }); });
	g.createDiv({ cls: "mp-sy-note", text: "Paket Plus (file maks 200 MB) boleh menyalakan “Installed community plugin list”, tetapi tetap perbarui lewat BRAT agar versi di semua perangkat sama." });
	const pr = el.createDiv("mp-sy-card is-warn");
	pr.createDiv({ cls: "mp-sy-h", text: "🔒 Privasi data pasien" });
	pr.createDiv({ cls: "mp-sy-std", text: "Dengan “Sinkron SEMUA data”, data pasien ikut tersimpan sebagai catatan di vault Anda. Obsidian Sync mengenkripsinya end-to-end, tetapi siapa pun yang membuka vault di perangkat Anda bisa membacanya. Lindungi HP/PC dengan kunci layar, dan jangan bagikan vault ini ke orang lain." });
}
