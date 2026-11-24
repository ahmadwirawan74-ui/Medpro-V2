/**
 * MedPro — klien lisensi.
 * Alur: admin membuat akun (Money Maker / spreadsheet) → pengguna login SEKALI per perangkat (username + kata sandi +
 * token paket bila langganan belum aktif) → server mengirim lisensi bertanda tangan RSA → MedPro memverifikasinya
 * offline dengan kunci publik. Lisensi wajib diperbarui online setiap beberapa hari (diatur admin, default 7 hari)
 * di latar belakang; ban/suspend/cabut perangkat berlaku pada cek berikutnya. Token darurat (3 hari, sekali pakai)
 * bisa dipakai tanpa internet saat bencana dan dilaporkan otomatis ketika online lagi.
 * ID perangkat & lisensi disimpan di penyimpanan lokal perangkat (BUKAN data.json), sehingga tidak ikut tersinkron
 * ke perangkat lain.
 */
import { Platform, requestUrl } from "obsidian";
import type MedProPlugin from "./main";
import { LICENSE_ENDPOINT, LICENSE_PUBLIC_KEY } from "./license-config";

export interface LicPayload { v: number; u: string; n: string; pr: string; d: string; plan: string; exp: string; chk: number; iat: number }
export interface LicInfo { nama: string; paket: string; berlaku: string; perangkat: number; maks: number; darurat: number; kontak: string }
interface Local { dev: string; lic?: string; u?: string; last?: number; seen?: number; emUntil?: number; emUsed?: string[]; emPending?: { id: string; at: number }[]; block?: { code: string; msg: string; at: number }; ep?: string; info?: LicInfo }
export interface LicStatus { ok: boolean; code: string; msg: string; emergency?: boolean }
const HARD = ["BAN", "SUSPEND", "PERANGKAT_DICABUT", "PERANGKAT_TIDAK_TERDAFTAR", "AKUN_TIDAK_ADA", "BELUM_VERIFIKASI"];
const KEY = "medpro-license-v1";
const b64uToBytes = (s: string) => { s = s.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, ""); while (s.length % 4) s += "="; const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
const utf8 = (u: Uint8Array) => new TextDecoder().decode(u);
let pubKey: CryptoKey | null = null;
async function key(): Promise<CryptoKey> {
	if (pubKey) return pubKey;
	const der = b64uToBytes(LICENSE_PUBLIC_KEY.replace(/-----[A-Z ]+-----|\s+/g, ""));
	pubKey = await crypto.subtle.importKey("spki", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
	return pubKey;
}
/** Verifikasi "payload.signature" → objek payload, atau null bila palsu/rusak. */
export async function verifySigned<T>(token: string): Promise<T | null> {
	try {
		const [p, s] = token.trim().replace(/^MPD\./, "").split(".");
		if (!p || !s) return null;
		const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", await key(), b64uToBytes(s), new TextEncoder().encode(p));
		return ok ? (JSON.parse(utf8(b64uToBytes(p))) as T) : null;
	} catch { return null; }
}
const uuid = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return "DV-" + Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase(); };

export class LicenseManager {
	private L!: Local;
	payload: LicPayload | null = null;
	private timer = 0;
	private listeners: (() => void)[] = [];
	constructor(private plugin: MedProPlugin) {}

	// ---------------------------------------------------------------- penyimpanan lokal perangkat
	private load(): Local {
		const app = this.plugin.app as unknown as { loadLocalStorage?: (k: string) => unknown };
		let raw: unknown = null;
		try { raw = app.loadLocalStorage ? app.loadLocalStorage(KEY) : JSON.parse(window.localStorage.getItem(KEY) || "null"); } catch { raw = null; }
		const o = (raw && typeof raw === "object" ? raw : {}) as Local;
		if (!o.dev) o.dev = uuid();
		return o;
	}
	private save() {
		const app = this.plugin.app as unknown as { saveLocalStorage?: (k: string, v: unknown) => void };
		try { if (app.saveLocalStorage) app.saveLocalStorage(KEY, this.L); else window.localStorage.setItem(KEY, JSON.stringify(this.L)); } catch { /* abaikan */ }
	}
	get deviceId() { return this.L.dev; }
	get info() { return this.L.info; }
	get user() { return this.payload?.u ?? this.L.u ?? ""; }
	get lastCheck() { return this.L.last ?? 0; }
	get emergencyUntil() { return this.L.emUntil ?? 0; }
	/** alamat server tertanam di build; isian manual hanya dipakai bila build tidak berisi alamat */
	get endpoint() { return (LICENSE_ENDPOINT || this.L.ep || "").trim(); }
	setEndpoint(u: string) { this.L.ep = u.trim(); this.save(); }
	onChange(fn: () => void) { this.listeners.push(fn); }
	private changed() { for (const f of this.listeners) f(); }

	async init() {
		this.L = this.load(); this.save();
		this.payload = this.L.lic ? await verifySigned<LicPayload>(this.L.lic) : null;
		if (this.payload && this.payload.d !== this.L.dev) this.payload = null;
		void this.sync();
		this.timer = window.setInterval(() => void this.sync(), 3 * 3600_000);
		this.plugin.register(() => window.clearInterval(this.timer));
	}

	/** Status sinkron (tanpa jaringan). */
	status(): LicStatus {
		const now = Date.now();
		const b = this.L.block;
		if (b && HARD.includes(b.code)) return { ok: false, code: b.code, msg: b.msg };
		if (!this.payload) return { ok: false, code: "LOGIN", msg: "Masuk dengan akun MedPro Anda." };
		if (this.L.seen && now < this.L.seen - 2 * 3600_000) return { ok: false, code: "JAM", msg: "Jam perangkat mundur. Sambungkan internet agar lisensi bisa dicek ulang." };
		if ((this.L.emUntil ?? 0) > now) return { ok: true, code: "DARURAT", msg: "Mode darurat aktif", emergency: true };
		if (b && b.code === "KEDALUWARSA") return { ok: false, code: b.code, msg: b.msg };
		if (this.payload.exp !== "LIFETIME" && now > new Date(this.payload.exp).getTime()) return { ok: false, code: "KEDALUWARSA", msg: "Masa langganan habis. Masukkan token paket baru dari admin." };
		if (now > this.payload.chk) return { ok: false, code: "PERLU_ONLINE", msg: "Lisensi perlu dicek online. Sambungkan internet sebentar, atau gunakan token darurat bila sedang tidak ada jaringan." };
		return { ok: true, code: "OK", msg: "" };
	}
	get ok() { const s = this.status(); if (s.ok) { this.L.seen = Math.max(this.L.seen ?? 0, Date.now()); } return s.ok; }

	// ---------------------------------------------------------------- jaringan
	private async call(q: Record<string, unknown>): Promise<{ ok: boolean; code?: string; msg?: string; lic?: string; info?: LicInfo; offline?: boolean }> {
		const ep = this.endpoint;
		if (!ep) return { ok: false, code: "TANPA_SERVER", msg: "Alamat server lisensi belum diatur. Minta alamatnya ke admin, lalu tempel di “Pengaturan server”.", offline: true };
		const body = JSON.stringify({ ...q, d: this.L.dev, dn: devName(), pf: Platform.isMobile ? "mobile" : "desktop", v: this.plugin.manifest.version });
		try {
			const r = await requestUrl({ url: ep, method: "POST", contentType: "text/plain;charset=utf-8", body, throw: false });
			let j: unknown = null; try { j = r.json; } catch { j = null; }
			if (!j || typeof j !== "object") {
				const g = await requestUrl({ url: ep + (ep.includes("?") ? "&" : "?") + "p=" + btoa(unescape(encodeURIComponent(body))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), method: "GET", throw: false });
				try { j = g.json; } catch { j = null; }
			}
			if (!j || typeof j !== "object") return { ok: false, code: "JARINGAN", msg: "Server tidak merespons dengan benar. Coba lagi nanti.", offline: true };
			return j as { ok: boolean; code?: string; msg?: string; lic?: string; info?: LicInfo };
		} catch { return { ok: false, code: "JARINGAN", msg: "Tidak ada koneksi internet / server tidak terjangkau.", offline: true }; }
	}
	private async accept(r: { lic?: string; info?: LicInfo }, u: string) {
		const p = r.lic ? await verifySigned<LicPayload>(r.lic) : null;
		if (!p || p.d !== this.L.dev || p.u.toLowerCase() !== u.toLowerCase()) return false;
		this.payload = p; this.L.lic = r.lic; this.L.u = p.u; this.L.info = r.info; this.L.last = Date.now(); this.L.seen = Date.now(); delete this.L.block;
		this.save(); return true;
	}
	/** Login sekali per perangkat. Token opsional jika langganan masih aktif. */
	async login(u: string, p: string, t: string): Promise<LicStatus> {
		const r = await this.call({ a: "login", u: u.trim(), p, t: t.trim() || undefined });
		if (!r.ok) return { ok: false, code: r.code ?? "GAGAL", msg: r.msg ?? "Gagal masuk." };
		if (!(await this.accept(r, u.trim()))) return { ok: false, code: "LISENSI_PALSU", msg: "Lisensi dari server tidak valid (kunci tidak cocok). Hubungi admin." };
		this.changed(); return this.status();
	}
	async redeem(t: string): Promise<LicStatus> {
		const r = await this.call({ a: "redeem", u: this.user, t: t.trim() });
		if (!r.ok) return { ok: false, code: r.code ?? "GAGAL", msg: r.msg ?? "Gagal." };
		await this.accept(r, this.user); this.changed(); return this.status();
	}
	/** Cek latar belakang: perbarui lisensi, terapkan ban/suspend, laporkan token darurat. */
	async sync(force = false): Promise<LicStatus | null> {
		if (!this.L.u) return null;
		for (const e of [...(this.L.emPending ?? [])]) {
			const r = await this.call({ a: "emergency", u: this.L.u, id: e.id, at: e.at });
			if (r.offline) break;
			this.L.emPending = (this.L.emPending ?? []).filter((x) => x.id !== e.id); this.save();
		}
		const due = force || !this.L.last || Date.now() - this.L.last > 6 * 3600_000 || !this.status().ok;
		if (!due) return null;
		const before = this.status().ok;
		const r = await this.call({ a: "check", u: this.L.u });
		if (r.offline) return null;
		if (r.ok) await this.accept(r, this.L.u);
		else if (r.code) { this.L.block = { code: r.code, msg: r.msg ?? "", at: Date.now() }; this.L.last = Date.now(); if (HARD.includes(r.code)) { delete this.L.lic; this.payload = this.payload && r.code !== "PERANGKAT_TIDAK_TERDAFTAR" ? this.payload : null; this.L.emUntil = 0; } this.save(); }
		if (before !== this.status().ok || force) this.changed();
		return this.status();
	}
	/** Token darurat: diverifikasi offline, sekali pakai, 3 hari. */
	async useEmergency(code: string): Promise<LicStatus> {
		const st = this.status();
		if (st.code !== "PERLU_ONLINE" && st.code !== "KEDALUWARSA" && st.code !== "JAM" && st.ok) return { ok: true, code: "OK", msg: "Lisensi masih aktif — token darurat tidak perlu dipakai sekarang." };
		if (this.L.block && HARD.includes(this.L.block.code)) return { ok: false, code: this.L.block.code, msg: "Token darurat tidak bisa dipakai: " + this.L.block.msg };
		if (!this.L.u) return { ok: false, code: "LOGIN", msg: "Token darurat hanya untuk perangkat yang pernah login dengan akun MedPro." };
		const e = await verifySigned<{ t: string; u: string; id: string; days: number }>(code);
		if (!e || e.t !== "E") return { ok: false, code: "TOKEN_SALAH", msg: "Kode token darurat tidak valid. Salin seluruh kode (diawali MPD.) tanpa terpotong." };
		if (e.u.toLowerCase() !== this.L.u.toLowerCase()) return { ok: false, code: "TOKEN_BUKAN_MILIK", msg: "Token darurat ini bukan untuk akun Anda." };
		const used = this.L.emUsed ?? []; const synced = ((this.plugin.data as { emUsed?: string[] }).emUsed ??= []);
		if (used.includes(e.id) || synced.includes(e.id)) return { ok: false, code: "TOKEN_TERPAKAI", msg: "Token darurat ini sudah pernah dipakai. Minta token darurat baru ke admin." };
		const at = Date.now();
		this.L.emUntil = at + (e.days || 3) * 86400_000; this.L.emUsed = [...used, e.id]; this.L.emPending = [...(this.L.emPending ?? []), { id: e.id, at }];
		synced.push(e.id); this.plugin.requestSave(); this.save();
		void this.sync(); this.changed();
		return this.status();
	}
	/** Keluar dari perangkat ini (melepas slot perangkat di server bila online). */
	async logout(release: boolean) {
		if (release && this.L.u) await this.call({ a: "release", u: this.L.u });
		const dev = this.L.dev; const used = this.L.emUsed;
		this.L = { dev: release ? uuid() : dev, emUsed: used, ep: this.L.ep };
		this.payload = null; this.save(); this.changed();
	}
}
function devName(): string {
	const ua = navigator.userAgent;
	const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iOS" : /Mac OS/i.test(ua) ? "macOS" : /Windows/i.test(ua) ? "Windows" : /Linux/i.test(ua) ? "Linux" : "Perangkat";
	const m = /Android [\d.]+; ([^;)]+)/.exec(ua);
	return `${os}${m ? " · " + m[1].trim() : ""}`;
}
