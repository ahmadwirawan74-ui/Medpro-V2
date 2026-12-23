/**
 * Bahasa ikon yang seragam: emoji di label antarmuka diganti ikon SVG saat tampil — benda & istilah medis memakai ikon
 * berwarna keluarga 5.13 (src/ui/art.ts, art2.ts), simbol & status memakai ikon garis bernada warna.
 * Teks sumbernya tidak diubah, jadi pesan WhatsApp, PDF, dan catatan yang disalin tetap seperti semula.
 * Emoji yang membawa makna isi (bendera, makanan pada menu gizi, ekspresi wajah skala nyeri) sengaja dibiarkan.
 */
import { setIcon } from "obsidian";
import { ikon } from "./art2";

/** emoji → "*ikon" (berwarna) atau "ikon-garis|nada". */
const MAP: Record<string, string> = {};
const add = (s: string) => { for (const row of s.trim().split("\n")) { const [ic, ...es] = row.trim().split(/\s+/); for (const e of es) MAP[e] = ic; } };
add(`
*stethoscope 🩺 ⚕
*fisik 👩‍⚕️ 👨‍⚕️ 🧑‍⚕️ 👩‍⚕ 👨‍⚕ 🧑‍⚕
*saraf 🧠 🤕 😵 🥴
*farmasi 💊
*tulis 📝 ✍
*catatan 🗒 📒 📓
*petir ⚡ 💥
*syringe 💉
*target 🎯
*kardio 🫀
*heart ❤ ♥ 💞 💚 💙 🧡 💜 💔 ❤‍🔥
*jantungalat 💓 💗
*clipboard 📋
*kompas 🧭
*flask 🧪 ⚗
*sel 🧫
*bumil 🤰 🫄
*stopwatch ⏱ ⏲
*jamklinis ⏰
*jam 🕘 🕑 🕐 🕒 🕓 🕔 🕕 🕙 ⌛ ⏳ ⌚
*pomodoro 🍅
*hemato 🩸
*timbangan ⚖
*air 💧 💦
*api 🔥 🌋
*star ⭐ 🌟 ★
*ambulans 🚑
*respirasi 🫁
*anginn 🌬 🫧 💨
*rs 🏥 🏨 🏛
*indra 👁 👀 👓
*salepjar 🧴 🫙 🧱
*calendar 📅 🗓 📆
*statistik 📈 📊
*ide 💡
*igd 🚨 🆘
*trofi 🎉 🎊 🎈 🏆 🥇
*medali 🏅 🎖
*mahkota 👑
*kanker 🎗 🎀
*book 📖
*bukubiru 📘 📗 📙 📕
*rak 📚
*bayi 👶 🍼 🤱 👩‍🍼
*anak 🧒 👦 👧
*user 👤 🧑 👨 👩 🙋 🙍
*lansia 👴 👵 🧓 🦯
*anatomi 🧍
*gambar 🖼
*tampilan 🎨
*flashcard 🗂 🃏 🎴 📇
*folder 📁 📂 🗃
*interaction 🔁 🔄 🔃
*ginjal 🫘
*muskulo 🦴
*kaki 🦵
*telapak 🦶
*puzzle 🧩
*bed 🛏 🛌
*pesan 💬 🗣 💭 🗯
*plester 🩹
*geo 🌏 🌍 🌐 🌎
*peta 🗺
*cari 🔎 🔍 🕵
*kotak 📦
*kotakalat 🧰
*virus 🦠
*bulan 🌙 🌛
*tidur 😴 💤
*rehab 🏋
*otot 💪
*olahraga 🏃 🚴 🏊 🚵 🏃‍♂ 🏋‍♂ ⚽ 🏸 🤸 🧘
*pankreas 🍬 🍭 🍩
*radiologi 🩻
*pengaturan ⚙ 🛠 🔧 🔨
*label 🏷
*telinga 👂
*hidung 👃 🤧
*masker 😷
*calculator 🧮 🔢
*shield 🛡
*mikroskop 🔬
*tangan ✋ 🖐 🖐️ 👋 🤲 ✊ 🧤 💅 🤏
*gizi 🥗 🥬 🍎
*tautan 🔗 ⛓ 🧷
*rumah 🏠 🏡 🏘 🚪 🏢
*termometer 🌡 🤒
*gi 🫃 🤢 🤮
*daun 🌿 🌱 🍃 🌾 🪴
*pohon 🌳 🌴
*kaliper 📏 📐
*pixel 🎮 🕹
*toga 🎓
*kamera 📷 📸
*dadu 🎲
*dokumen 📄 📃 📜 📑 📰 🧾
*matahari 🌅 ☀ 🌤 🌇 🌞
*dna 🧬
*nyamuk 🦟 🐛 🪲 🐝 🪳
*printer 🖨
*bakteri 🪱
*ponsel 📱 📲 📟
*gigi 🦷
*komunitas 👥
*keluarga 👨‍👩‍👧 👪 👨‍👩‍👧‍👦
*telepon 📞 ☎
*bedah 🔪 🪡 🧵 🗡
*tiroid 🦋
*racun ☠ 💀
*jamur 🍄
*usus 💩
*ginekologi 🌸
*lemak 🧈
*toilet 🚻 🚽
*tikus 🐀
*uburubur 🪼
*ikan 🐟
*bulubabi 🦔
*kerang 🐚
*karang 🪸
turtle|ok 🐢
rabbit|warn 🐇
coffee|warn ☕
milk|info 🥛
citrus|warn 🍊
grape|violet 🫐
wine|violet 🍶
smile|warn 🙂
mouse 🖱
zoom-in 🛞
chef-hat|warn 🧑‍🍳 👩‍🍳 👨‍🍳
sofa 🛋
pickaxe|warn ⛏
wheat|warn 🍚
drumstick|crit 🍗
droplet|ok 🥑 🫒
droplet|warn 🟨
grid-3x3|ok 🟩
*hewan 🐍
*lonceng 🔔
*sekolah 🏫
*kartuid 🪪
*roket 🚀
*surat 📨 ✉ 📧
*komputer 🖥 💻 📺
*ombak 🌊 🏖
*uang 💰
*merokok 🚭
triangle-alert|warn ⚠ 🚧
circle-check|ok ✅ ✔ ☑ 🆗
x|crit ❌ ✖ ❎
ban|crit ⛔ 🚫 🔞
circle-alert|crit ❗ ❕ ‼
circle-help|info ❓ ❔ 🤔
play ▶ ⏯
trending-down 📉
moon|violet 🌑
sparkles|violet ✨ 🆕 💎 🪄
footprints|ok 🚶 👣 🚶‍♂
pointer|info 👆 ☝ 👇 ✌
utensils 🍽 🍳 🍲 🥣
*sirup 🥄
*supositoria 🔻
*inhaler 🌫
*infus 🫗
flask-round 🧂
arrow-left-right ↔
arrow-up-right ↗
arrow-down-right ↘
corner-down-left ↩
arrow-right ➡ 🔜 ➜
arrow-left ⬅
save 💾
map-pin|crit 📍 📌
bookmark|info 🔖
square|info ⬜
volume-2 🔊 🔉 🔈 📢 📣
volume-x 🔇
info|info ℹ
circle-dot|crit 🔴
circle-dot|warn 🟡 🟠 🟤
circle-dot|ok 🟢
circle-dot|info 🔵 🟣 ⚪ ⚫
pencil ✏ 🖊 🖍 ✒
plus ➕ ✚
heart-handshake|rose 🙏 🤝 🤗 🕯
pause ⏸
square ⏹
copyright ©
lock 🔒 🔐 🔏 🔑
lock-open 🔓
shuffle 🔀 🎰
skip-back ◀ ⏮
skip-forward ⏭
rotate-cw 🌀
flag|crit 🚩 🏁 🎌
cloud|info ☁ 🌧
snowflake|info ❄ 🧊
flashlight 🔦
eye-off 🙈
pin 📎
upload 📤
download 📥 ⬇
wind 😮‍💨
headphones 🎧 🎵 🎶 🎼
satellite-dish 📡
scissors ✂ ✁
trash-2 🗑
chevrons-down 🔽
mars|info ♂ 🚹
venus|pink ♀
check|ok 👍
droplets|info 🧼 🚿 🛁 🧻 🚰
bot 🤖
keyboard ⌨
shopping-cart 🛒
tent ⛺
inbox 📭 🗄
circle-x|crit ⭕
mic 🎤
film 🎬
layers 🎫
fire-extinguisher|crit 🧯
magnet 🧲
feather 🪶
radiation|warn ☢
`);
const TONE: Record<string, string> = { warn: "var(--ds-warning)", ok: "var(--ds-success)", crit: "var(--ds-danger)", info: "var(--ds-primary)", violet: "#7c3aed", rose: "#e11d48", pink: "#db2777" };
const clean = (e: string) => e.replace(/\uFE0F/g, "");
for (const k of Object.keys(MAP)) { const c = clean(k); if (c !== k) { MAP[c] = MAP[k]; delete MAP[k]; } }
/** Satu emoji lengkap (termasuk gabungan ZWJ & pemilih variasi). */
const EMO = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?|\p{Emoji_Modifier})*)|[★♂♀➜]/gu;
const HAS = /\p{Extended_Pictographic}|[★♂♀➜]/u;
const SKIP = "textarea, input, script, style, pre, code, svg, [contenteditable='true'], [data-emoji], .mp-gz-menu, .mp-raw";

/** Emoji yang artinya bergantung pada halaman: di alat bagian, zaitun dipakai sebagai lambang hati (Child-Pugh). */
const KHUSUS: [string, Record<string, string>][] = [["[class*='mp-bgn'], [class*='mp-bt-']", { "🫒": "*hati" }], [".mp-cx-be, .mp-cx-bt2", { "🩸": "*darahwb", "🔴": "*darahprc", "🫧": "*darahwe", "🟡": "*darahtc", "🟨": "*darahffp", "❄": "*darahcryo" }]];
/** Ikon untuk satu emoji; null bila tidak dipetakan. */
export function glyph(e: string, at?: Element): HTMLElement | null {
	const k = clean(e).replace(/\p{Emoji_Modifier}/gu, ""), m = (at && KHUSUS.find(([sel, x]) => x[k] && at.closest(sel))?.[1][k]) || MAP[k]; if (!m) return null;
	if (m[0] === "*") { const x = ikon(m.slice(1)); if (!x) return null; x.addClass("mp-g"); return x; }
	const [ic, tone] = m.split("|"), h = document.createElement("span"); h.className = "mp-g is-ln"; h.setAttribute("aria-hidden", "true"); setIcon(h, ic); if (!h.querySelector("svg")) return null; if (tone && TONE[tone]) h.style.color = TONE[tone]; return h;
}
/** Ganti emoji pada semua simpul teks di dalam `root`. Aman dipanggil berulang.
 *  Ikon + teksnya dibungkus satu elemen <mp-gw> supaya di wadah flex tetap satu butir seperti teks aslinya. */
export function iconize(root: Node) {
	const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (HAS.test(n.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
	const L: Text[] = []; let n: Node | null; while ((n = tw.nextNode())) L.push(n as Text);
	for (const t of L) {
		const p = t.parentElement; if (!p || p.closest(SKIP)) continue;
		const s = t.nodeValue ?? "";
		if (p.tagName === "OPTION") { const c = s.replace(EMO, (e) => (MAP[clean(e)] ? "" : e)).replace(/^\s+/, ""); if (c && c !== s) t.nodeValue = c; continue; }
		const f = document.createDocumentFragment(); let i = 0, hit = 0;
		for (const m of s.matchAll(EMO)) {
			const g = glyph(m[0], p); if (!g) continue; const at = m.index ?? 0; hit++;
			const before = s.slice(i, at); if (before) f.appendChild(document.createTextNode(before)); f.appendChild(g); i = at + m[0].length;
			// spasi setelah ikon dibuat tak terputus supaya ikon tidak tertinggal di akhir baris
			if (s[i] === " " && s[i + 1] !== undefined) { while (s[i] === " ") i++; f.appendChild(document.createTextNode("\u00a0")); }
		}
		if (!hit) continue;
		const rest = s.slice(i); if (rest) f.appendChild(document.createTextNode(rest));
		if (hit === 1 && f.childNodes.length === 1) { t.replaceWith(f); continue; }
		const w = document.createElement("mp-gw"); w.appendChild(f); t.replaceWith(w);
	}
}
/** Pantau elemen yang menyusul digambar (tab, hasil, laci): hanya simpul baru yang diperiksa, sebelum dilukis. */
export function watchGlyphs(root: HTMLElement): () => void {
	const mo = new MutationObserver((ms) => {
		const S = new Set<Node>(); for (const m of ms) for (const n of Array.from(m.addedNodes)) { const x = n.nodeType === 3 ? n.parentNode : n; if (x && x.isConnected && x.nodeType === 1) S.add(x); }
		for (const x of S) if (HAS.test(x.textContent ?? "")) iconize(x);
	});
	mo.observe(root, { childList: true, subtree: true }); return () => mo.disconnect();
}
