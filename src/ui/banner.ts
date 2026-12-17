import { illustrations } from "./v6/illustrations";
/**
 * MedPro 5.2 — banner modul gaya "Ceria": kepala halaman modul utama diubah menjadi banner gradien biru
 * dengan pil keterangan dan maskot/ilustrasi di kanan (seperti referensi desain). Hanya tema Klinis (pro);
 * isi kepala halaman (judul, tombol, kolom cari) tetap milik halaman masing-masing — fungsinya tidak berubah.
 * 5.3: kartu kutipan/tips harian bermaskot di bawah kepala modul utama (berganti setiap hari).
 */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { art, PAGE_ART } from "./art";
import { PF_TIPS, PHARMA_TIPS, QUOTES, quoteCard, type QuoteOpts } from "./quotes";

/** 5.3: kartu kutipan/tips harian — [pemilih elemen yang menjadi jangkar (kartu disisipkan sesudahnya), opsi kartu]. */
const QUOTE_AT: Record<string, [string, QuoteOpts]> = {
	medpenyakit: [":scope > .mp-dzh > .mp-dzh-quick", { list: QUOTES, slot: 1, mascot: "doctor", tone: "blue", label: "Kutipan hari ini" }],
	medpf: [":scope > .mp-dzh > .mp-dzh-quick", { list: PF_TIPS, slot: 0, mascot: "doctor", tone: "violet", label: "Tips pemeriksaan hari ini", icon: "stethoscope" }],
	medobat: [":scope > .mp-dzh > .mp-dzh-quick", { list: PHARMA_TIPS, slot: 1, mascot: "pill", tone: "teal", label: "Tips farmakoterapi hari ini", icon: "pill" }],
	medresep: [":scope > .mp-rxp-tabs", { list: PHARMA_TIPS, slot: 0, mascot: "doctor", tone: "blue", label: "Tips farmakoterapi hari ini", icon: "lightbulb" }],
	mlatihan: [":scope > .mp-ban", { list: QUOTES, slot: 2, mascot: "brain", tone: "violet", label: "Semangat hari ini" }],
};
function placeQuote(page: HTMLElement, pid: string) {
	const q = QUOTE_AT[pid]; if (!q || page.querySelector(":scope .mp-qc")) return;
	const anchor = page.querySelector<HTMLElement>(q[0]); if (!anchor?.parentElement) return;
	const tmp = document.createElement("div");
	const card = quoteCard(tmp, q[1]);
	anchor.insertAdjacentElement("afterend", card);
}

/** Pemilih kepala halaman per modul (hanya tampilan daftar/beranda modul, bukan halaman detail). */
const HEAD: Record<string, string> = {
	medpenyakit: ":scope > .mp-dzh > .mp-dzh-hero", medobat: ":scope > .mp-dzh > .mp-dzh-hero", medpf: ":scope > .mp-dzh > .mp-dzh-hero",
	mgadar: ":scope > .mp-gd > .mp-gd-hero", medtox: ":scope > .mp-md-hero", mrak: ":scope > .mp-rak-hero > .mp-k-head",
	mdosis: ":scope > .mp-th-head", medinter: ":scope > .mp-th-head",
};
const KICK: Record<string, [string, string]> = {
	medpenyakit: ["badge-check", "Database medis lengkap · 815 penyakit"], medobat: ["badge-check", "Farmakologi & dosis"], medresep: ["badge-check", "Resep & terapi"],
	medpf: ["badge-check", "Keterampilan klinis · 105 pemeriksaan"], mdosis: ["badge-check", "Dosis aman per berat badan"], medtools: ["badge-check", "Alat hitung klinis"],
	medinter: ["shield-check", "Keamanan obat"], mgadar: ["siren", "Gawat darurat"], medtox: ["shield-check", "Toksikologi klinis"], mlatihan: ["sparkles", "Belajar sambil bermain"],
	mrak: ["badge-check", "Materi & catatan saya"], mfavorit: ["heart", "Koleksi pribadi"],
};

export function applyBanner(hub: HubView, page: HTMLElement) {
	const pid = hub.page as string;
	const meta = PAGE_ART[pid]; if (!meta?.art || pid === "med") return;
	if (pid === "mpomodoro") {
		// halaman Fokus tidak punya kepala halaman → maskot tomat sebagai hiasan kartu timer
		const st = page.querySelector<HTMLElement>(":scope > .mp-pm-stage");
		if (st && !st.querySelector(".mp-pm-mascot")) st.createDiv({ cls: "mp-pm-mascot", attr: { "aria-hidden": "true" } }).appendChild(art("tomato"));
		return;
	}
	const sel = HEAD[pid] ?? ":scope > .mp-k-head";
	let h: HTMLElement | null = null;
	try { h = page.querySelector<HTMLElement>(sel); } catch { h = null; }
	if (!h || h.hasClass("mp-ban")) return;
	h.classList.add("mp-ban", "is-" + meta.tone, "has-art");
	const k = KICK[pid];
	if (k && !h.querySelector(".mp-mx-kicker, .mp-md-kicker, .mp-dzh-kick")) {
		const kk = document.createElement("span"); kk.className = "mp-ban-kick";
		setIcon(kk.createSpan({ attr: { "aria-hidden": "true" } }), k[0]); kk.createSpan({ text: k[1] });
		h.prepend(kk);
	}
	const a = h.createDiv({ cls: "mp-ban-art", attr: { "aria-hidden": "true" } });
	const image: Record<string,number> = { medpenyakit:0, medobat:3, medresep:3, medinter:3, mdosis:3, mlatihan:2, mflash:2, medpf:1 };
	if (pid in image) a.createEl("img",{cls:"m6-banner-img",attr:{src:illustrations[image[pid]],alt:""}});
	else a.appendChild(art(meta.art));
	if (meta.tone !== "red") h.appendChild(art("ecg", "mp-ban-ecg"));
	try { placeQuote(page, pid); } catch (e) { console.error(e); }
}
