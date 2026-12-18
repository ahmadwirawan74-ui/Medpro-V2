/**
 * MedPro — layar masuk (login sekali per perangkat), layar terkunci (ban/suspend/kedaluwarsa/perlu online),
 * token darurat, dan bagian "Akun & langganan" di pengaturan.
 */
import { logoMark } from "./ui/logo";
import { illustrations } from "./ui/v6/illustrations";
import { LICENSE_ENDPOINT } from "./license-config";
import { Notice, Setting } from "obsidian";
import type MedProPlugin from "./main";
import type { LicStatus } from "./license";

const TITLES: Record<string, [string, string]> = {
	LOGIN: ["Masuk ke MedPro", "Akun dibuat oleh admin. Login cukup sekali di perangkat ini."],
	KEDALUWARSA: ["Masa langganan habis", "Masukkan token paket baru dari admin untuk melanjutkan."],
	PERLU_ONLINE: ["Perlu cek online", "Lisensi diperbarui otomatis saat ada internet."],
	JAM: ["Jam perangkat berubah", "Sambungkan internet agar lisensi dicek ulang."],
	BAN: ["Akun diblokir", "Akses MedPro dihentikan oleh admin."],
	SUSPEND: ["Akun ditangguhkan", "Akses MedPro dihentikan sementara oleh admin."],
	PERANGKAT_DICABUT: ["Perangkat dicabut", "Perangkat ini sudah dilepas dari akun Anda."],
	PERANGKAT_TIDAK_TERDAFTAR: ["Perangkat tidak terdaftar", "Silakan login ulang di perangkat ini."],
	AKUN_TIDAK_ADA: ["Akun tidak ditemukan", "Akun mungkin sudah dihapus admin."],
	BELUM_VERIFIKASI: ["Menunggu verifikasi", "Bukti dokter/mahasiswa kedokteran Anda belum diverifikasi admin."],
};
const fmtDate = (s: string) => s === "LIFETIME" ? "Seumur hidup" : new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export function renderLogin(plugin: MedProPlugin, root: HTMLElement) {
	const L = plugin.lic;
	const st = L.status();
	const wrap = root.createDiv("mp-lic");
	const entry = wrap.createDiv("m6-entry");
	const artwork = entry.createDiv({ cls: "m6-entry-art", attr: { "aria-hidden": "true" } });
	artwork.createSpan({ cls: "m6-over", text: "MEDPRO  " + plugin.manifest.version });
	artwork.createEl("strong", { text: "Ruang belajar dan praktik klinis." });
	artwork.createEl("img", { attr: { alt: "", src: illustrations[0] } });
	const card = entry.createDiv("mp-lic-card");
	const brand = card.createDiv("mp-lic-brand");
	logoMark(brand.createDiv("mp-brand-mark"), 44);
	const bt = brand.createDiv(); bt.createDiv({ cls: "mp-lic-name", text: "MedPro" }); bt.createDiv({ cls: "mp-lic-sub", text: "All In One · untuk dokter & mahasiswa kedokteran" });
	const [title, sub] = TITLES[st.code] ?? ["MedPro terkunci", ""];
	card.createEl("h2", { cls: "mp-lic-title", text: title });
	card.createDiv({ cls: "mp-lic-lead", text: sub });
	if (st.code !== "LOGIN" && st.msg) card.createDiv({ cls: "mp-lic-msg is-" + (["BAN", "SUSPEND", "PERANGKAT_DICABUT"].includes(st.code) ? "red" : "amber"), text: st.msg });
	const msg = card.createDiv("mp-lic-msg is-hidden");
	const show = (s: LicStatus | string, tone = "red") => { msg.removeClass("is-hidden", "is-red", "is-amber", "is-green"); msg.addClass("is-" + tone); msg.setText(typeof s === "string" ? s : s.msg); };
	const busy = (b: HTMLButtonElement, on: boolean, txt: string) => { b.disabled = on; b.setText(on ? "Memproses…" : txt); };
	const field = (host: HTMLElement, label: string, type: string, ph: string, ac = "off") => {
		const f = host.createDiv("mp-lic-field"); f.createEl("label", { text: label });
		return f.createEl("input", { type, cls: "mp-lic-in", attr: { placeholder: ph, autocomplete: ac, autocapitalize: "off", spellcheck: "false" } });
	};
	const hard = ["BAN", "SUSPEND", "PERANGKAT_DICABUT", "AKUN_TIDAK_ADA", "BELUM_VERIFIKASI"].includes(st.code);
	const known = L.user;

	if (st.code === "LOGIN" || st.code === "PERANGKAT_TIDAK_TERDAFTAR") {
		const form = card.createEl("form", { cls: "mp-lic-form" });
		const u = field(form, "Username", "text", "username dari admin", "username"); u.value = known;
		const p = field(form, "Kata sandi", "password", "kata sandi dari admin", "current-password");
		const t = field(form, "Token paket — kosongkan bila langganan masih aktif", "text", "MP-XXXX-XXXX-XXXX-XXXX");
		t.addClass("mp-lic-mono");
		const b = form.createEl("button", { cls: "mp-lic-btn", text: "Masuk", attr: { type: "submit" } });
		form.onsubmit = async (e) => {
			e.preventDefault();
			if (!u.value.trim() || !p.value) { show("Isi username dan kata sandi."); return; }
			busy(b, true, "Masuk");
			const r = await L.login(u.value, p.value, t.value);
			busy(b, false, "Masuk");
			if (!r.ok) show(r);
		};
		card.createDiv({ cls: "mp-lic-note", text: "Satu token hanya bisa dipakai satu kali. Akun bisa dipakai di maksimal 2 perangkat (sesuai ketentuan admin)." });
	} else if (!hard) {
		card.createDiv({ cls: "mp-lic-user", text: `Akun: ${known}` });
		const row = card.createDiv("mp-lic-row");
		const c = row.createEl("button", { cls: "mp-lic-btn", text: "Cek online sekarang" });
		c.onclick = async () => { busy(c, true, "Cek online sekarang"); const r = await L.sync(true); busy(c, false, "Cek online sekarang"); if (!r) show("Belum terhubung ke server. Periksa internet atau alamat server."); else if (!r.ok) show(r, "amber"); };
		if (st.code === "KEDALUWARSA") {
			const f = card.createDiv("mp-lic-form");
			const t = field(f, "Token paket baru", "text", "MP-XXXX-XXXX-XXXX-XXXX"); t.addClass("mp-lic-mono");
			const b = f.createEl("button", { cls: "mp-lic-btn", text: "Perpanjang" });
			b.onclick = async () => { if (!t.value.trim()) { show("Tempel token paket dari admin."); return; } busy(b, true, "Perpanjang"); const r = await L.redeem(t.value); busy(b, false, "Perpanjang"); if (!r.ok) show(r); };
		}
	}
	// token darurat
	if (!hard && known) {
		const em = card.createEl("details", { cls: "mp-lic-more" });
		em.createEl("summary", { text: "🆘 Punya token darurat? (tanpa internet, 3 hari, sekali pakai)" });
		em.createDiv({ cls: "mp-lic-note", text: "Untuk keadaan darurat/bencana ketika tidak bisa online. Tempel seluruh kode yang diawali “MPD.”. Pemakaian dilaporkan otomatis ke admin saat perangkat online kembali." });
		const ta = em.createEl("textarea", { cls: "mp-lic-in mp-lic-mono mp-lic-ta", attr: { placeholder: "MPD.eyJ2Ij…", rows: "3", spellcheck: "false" } });
		const b = em.createEl("button", { cls: "mp-lic-btn is-soft", text: "Aktifkan mode darurat 3 hari" });
		b.onclick = async () => { const r = await L.useEmergency(ta.value); if (!r.ok) show(r); else new Notice("🆘 Mode darurat aktif 3 hari"); };
	}
	// server (hanya bila build tidak berisi alamat server)
	if (!LICENSE_ENDPOINT) {
	const sv = card.createEl("details", { cls: "mp-lic-more" });
	sv.createEl("summary", { text: "Pengaturan server" });
	sv.createDiv({ cls: "mp-lic-note", text: "Biasanya sudah terisi. Ubah hanya bila diminta admin." });
	const ep = sv.createEl("input", { type: "url", cls: "mp-lic-in mp-lic-mono", attr: { placeholder: "https://script.google.com/macros/s/…/exec" } }); ep.value = L.endpoint;
	ep.onchange = () => { L.setEndpoint(ep.value); new Notice("Alamat server disimpan"); };
	}
	// bawah
	const foot = card.createDiv("mp-lic-foot");
	const kontak = L.info?.kontak;
	foot.createDiv({ cls: "mp-lic-note", text: kontak ? `Belum punya akun / perlu bantuan? Hubungi admin: ${kontak}` : "Belum punya akun? Akun hanya dibuat oleh admin MedPro setelah verifikasi STR/KTM — hubungi admin." });
	const fr = foot.createDiv("mp-lic-row");
	const bk = fr.createEl("button", { cls: "mp-lic-link", text: "Ekspor cadangan data saya" });
	bk.onclick = async () => { const path = await plugin.backup(); if (path) new Notice(`Cadangan disimpan: ${path}`); };
	if (known && st.code !== "LOGIN") { const sw = fr.createEl("button", { cls: "mp-lic-link", text: "Ganti akun" }); sw.onclick = () => void L.logout(false); }
	foot.createDiv({ cls: "mp-lic-dev", text: `ID perangkat: ${L.deviceId.slice(0, 11)}…` });
}

/** Bagian "Akun & langganan" di tab pengaturan. */
export function licenseSettings(plugin: MedProPlugin, el: HTMLElement, redraw: () => void) {
	const L = plugin.lic; const st = L.status(); const i = L.info;
	new Setting(el).setHeading().setName("Akun & langganan");
	const s = new Setting(el).setName(L.user ? `${i?.nama || L.user} (${L.user})` : "Belum masuk");
	s.setDesc(L.user ? [
		i?.paket ? `Paket: ${i.paket}` : "", L.payload ? `Berlaku sampai: ${fmtDate(L.payload.exp)}` : "",
		i ? `Perangkat: ${i.perangkat}/${i.maks}` : "", i ? `Token darurat tersedia: ${i.darurat}` : "",
		st.emergency ? `MODE DARURAT sampai ${new Date(L.emergencyUntil).toLocaleString("id-ID")}` : "",
		`Cek terakhir: ${L.lastCheck ? new Date(L.lastCheck).toLocaleString("id-ID") : "-"}`,
	].filter(Boolean).join(" · ") : "Buka MedPro untuk masuk.");
	if (!L.user) return;
	s.addButton((b) => b.setButtonText("Cek sekarang").onClick(async () => { const r = await L.sync(true); new Notice(r ? (r.ok ? "✅ Lisensi aktif" : r.msg) : "Belum terhubung ke server"); redraw(); }));
	let tok = "";
	new Setting(el).setName("Perpanjang dengan token").setDesc("Token paket dari admin (sekali pakai). Masa aktif ditambahkan ke sisa langganan.")
		.addText((t) => t.setPlaceholder("MP-XXXX-XXXX-XXXX-XXXX").onChange((v) => (tok = v)))
		.addButton((b) => b.setButtonText("Perpanjang").setCta().onClick(async () => { if (!tok.trim()) return; const r = await L.redeem(tok); new Notice(r.ok ? "✅ Langganan diperpanjang" : r.msg); redraw(); }));
	new Setting(el).setName("Keluar dari perangkat ini").setDesc("Melepas slot perangkat ini dari akun Anda (perlu internet). Untuk masuk lagi diperlukan username & kata sandi.")
		.addButton((b) => b.setButtonText("Keluar").setWarning().onClick(async () => { if (!confirm("Keluar dari MedPro di perangkat ini?")) return; await L.logout(true); new Notice("Anda sudah keluar"); redraw(); }));
}
