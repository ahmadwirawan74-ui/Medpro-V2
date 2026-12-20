/**
 * MedPro 8 — bahasa ikon yang seragam: emoji di label antarmuka diganti ikon SVG (dua nada atau garis) saat tampil.
 * Teks sumbernya tidak diubah, jadi pesan WhatsApp, PDF, dan catatan yang disalin tetap seperti semula.
 * Emoji yang membawa makna isi (bendera, makanan pada menu gizi, ekspresi wajah skala nyeri) sengaja dibiarkan.
 */
import { medIcon } from "./icons";

/** emoji → "ikon" atau "ikon|nada" (nada = nama token warna). Ikon dua nada didahulukan untuk istilah medis. */
const MAP: Record<string, string> = {};
const add = (s: string) => { for (const row of s.trim().split("\n")) { const [ic, ...es] = row.trim().split(/\s+/); for (const e of es) MAP[e] = ic; } };
add(`
triangle-alert|warn ⚠ 🚧
circle-check|ok ✅ ✔ ☑ 🆗
x|crit ❌ ✖ ❎
ban|crit ⛔ 🚫 🔞
circle-alert|crit ❗ ❕ ‼
circle-help ❓ ❔ 🤔
stetoskop 🩺 👩‍⚕️ 👨‍⚕️ 🧑‍⚕️ 👩‍⚕ 👨‍⚕ 🧑‍⚕ ⚕
otak|violet 🧠
obat|emerald 💊
notebook-pen 📝 ✍ 🗒 📒
zap|warn-b ⚡ 💥
suntik|info 💉
target|crit 🎯
jantung|rose 🫀 ❤ 💓 💗 ♥ 💔 ❤‍🔥 💞 💙 💚 🧡 💜
clipboard-list 📋 🧾
compass 🧭
lab|warn 🧪 ⚗ 🧫
rahim|pink 🤰 🫄
fokus ⏱ ⏲ ⏰ 🕘 🕑 🕐 🕒 🕓 🕔 🕕 🕙 ⌛ ⏳ ⌚ 🍅
darah|crit 🩸
scale ⚖
infus|info 💧 💦
flame|orange 🔥
bintang|warn ⭐ 🌟 ★
ambulans|crit 🚑
paru|info 🫁 🌬 🫧 💨
rs|info 🏥 🏨 🏛
mata|info 👁 👀 👓
play ▶ ⏯
tabung-salep 🧴 🫙
kalender|orange 📅 🗓 📆
trending-up 📈
trending-down 📉
lightbulb|warn 💡
sirene|crit 🚨 🆘
party-popper|warn 🎉 🎊 🎈
buku|violet 📖 📚 📘 📗 📙 📕
bayi|sky 👶 🍼
user 👤 🧑 👨 👩 🧍 🙋 👴 👵 🧓 🙍
baby-face|sky 🧒 👦 👧
image 🖼 🎨
kartu|violet 🗂 🃏 🎴 📇 📁 📂 🗃
repeat 🔁 🔄 🔃
ginjal|warn 🫘
tulang 🦴
puzzle|violet 🧩
bed|info 🛏 🛌
message-circle 💬 🗣 💭 🗯
bandage|rose 🩹
peta|ok 🗺 🌏 🌍 🌐
search 🔎 🔍 🕵
package 📦 🧰
arrow-left-right ↔
arrow-up-right ↗
arrow-down-right ↘
corner-down-left ↩
arrow-right ➡ 🔜
arrow-left ⬅
save 💾
virus|crit 🦠
moon|violet 🌙 🌛 😴 💤
rehab|turq 🏋 💪 🤸
candy 🍬 🍭 🍩
radiologi|slateblue 🩻
settings ⚙ 🛠 🔧 🔨
tag 🏷
map-pin|crit 📍 📌
telinga|warn 👂
kalkulator|info 🧮 🔢
sparkles|violet ✨ 🆕 💎 🪄
imun|ok 🛡
footprints 🚶 👣
mikroskop|violet 🔬
hand ✋ 🖐 🖐️ 👋 👆 ☝ 👇 🤲 ✌ 🤏 ✊
utensils 🍽 🥄 🍳 🍲 🥣
link 🔗 ⛓ 🧷
rumah|info 🏠 🏡 🏘 🚪 🏢
flask-round 🧂
thermometer|crit 🌡 🤒
lambung|orange 🫃 🤢 🤮
volume-2 🔊 🔉 🔈 📢 📣
volume-x 🔇
info|info ℹ
circle-dot|crit 🔴
circle-dot|warn 🟡 🟠 🟤
circle-dot|ok 🟢
circle-dot|info 🔵 🟣 ⚪ ⚫
pencil ✏ 🖊 🖍 ✒
plus ➕ ✚
statistik|info 📊
leaf|ok 🌿 🌱 🍃 🌳 🌾 🪴
ruler 📏 📐
heart-handshake|rose 🙏 🤝 🤗 🕯
gim|violet 🎮 🕹
toga|violet 🎓
pause ⏸
square ⏹
camera 📷 📸
copyright ©
lock 🔒 🔐 🔏 🔑
lock-open 🔓
dices|violet 🎲
dokumen 📄 📃 📜 📑 📰
sun|warn 🌅 ☀ 🌤 🌇 🌞
baby-bottle|pink 🤱 👩‍🍼
activity|ok 🏃 🚴 🏊 🚵 🏃‍♂ 🚶‍♂ 🏋‍♂ ⚽ 🏸
dna|violet 🧬
bug|warn 🦟 🐛 🪲 🐝 🪳
shuffle 🔀 🎰
skip-back ◀ ⏮
skip-forward ⏭
printer 🖨
rotate-cw 🌀
bakteri|ok 🪱
smartphone 📱 📲 📟
gigi|cyan 🦷
flag|crit 🚩 🏁 🎌
hidung|warn 👃
trophy|warn 🏆 🥇 🏅 🎖 👑 🎗
komunitas|info 👥 👨‍👩‍👧 👪 👨‍👩‍👧‍👦
cloud|info ☁ 🌫 🌧
flashlight 🔦
otak|crit 🤕 😵 🥴
eye-off 🙈
pin 📎
upload 📤
download 📥 ⬇
wind 🧘 😮‍💨
phone 📞 ☎
headphones 🎧 🎵 🎶 🎼
satellite-dish 📡
bedah 🔪 ✂ 🪡 🧵 🗡
trash-2 🗑
tiroid|warn 🦋
chevrons-down 🔻 🔽
racun|crit ☠ 💀 🐍
mars|info ♂ 🚹
venus|pink ♀
check|ok 👍
bell|warn 🔔
droplets|info 🧼 🚽 🚿 🛁 🧻 🚰
bot 🤖
syringe 💅
school 🏫
id-card 🪪
rocket|violet 🚀
keyboard ⌨
shopping-cart 🛒
send 📨 ✉ 📧
monitor 🖥 💻 📺
waves|info 🌊 🏖
siren|crit 🌋 ⛺
inbox 📭 🗄
scissors ✁
circle-x|crit ⭕
timer ⏲️
mic 🎤
film 🎬
layers 📓 🎫
globe 🌎
alarm-smoke ☢
`);
const ALIAS: Record<string, string> = { "tabung-salep": "lab", "baby-face": "bayi", hidung: "wind", "baby-bottle": "bayi" };
const TONE: Record<string, string> = { warn: "var(--mp-warn-ink)", "warn-b": "var(--mp-warn-b)", ok: "var(--mp-ok-ink)", crit: "var(--mp-crit-ink)", info: "var(--mp-info-ink)", violet: "var(--mp-violet-ink)", rose: "var(--mp-rose-ink)", pink: "var(--mp-rose-ink)", orange: "var(--mp-orange-ink)", turq: "var(--mp-teal-ink)", emerald: "var(--mp-ok-ink)", sky: "var(--mp-info-ink)", cyan: "var(--mp-teal-ink)", slateblue: "var(--mp-info-ink)" };
const clean = (e: string) => e.replace(/\uFE0F/g, "");
for (const k of Object.keys(MAP)) { const c = clean(k); if (c !== k) { MAP[c] = MAP[k]; delete MAP[k]; } }
/** Satu emoji lengkap (termasuk gabungan ZWJ & pemilih variasi). */
const EMO = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?|\p{Emoji_Modifier})*)|[★♂♀]/gu;
const HAS = /\p{Extended_Pictographic}|[★♂♀]/u;
const SKIP = "textarea, input, script, style, pre, code, svg, [contenteditable='true'], [data-emoji], .mp-gz-menu, .mpu-raw";

function glyph(e: string): HTMLElement | null {
	const m = MAP[clean(e).replace(/\p{Emoji_Modifier}/gu, "")]; if (!m) return null;
	const [ic, tone] = m.split("|"); const h = document.createElement("span"); h.className = "mpu-g"; h.setAttribute("aria-hidden", "true");
	if (tone && TONE[tone]) h.style.setProperty("--gc", TONE[tone]);
	const x = medIcon(h, ALIAS[ic] ?? ic); if (!x.querySelector("svg")) return null;
	// ikon garis butuh kelas Lucide langsung; ikon dua nada memakai warna nada
	x.removeAttribute("style"); if (tone && TONE[tone]) x.style.color = "var(--gc)"; else x.style.color = "inherit"; x.style.width = x.style.height = "100%";
	return h;
}
/** Ganti emoji pada semua simpul teks di dalam `root`. Aman dipanggil berulang. */
export function iconize(root: Node) {
	const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (HAS.test(n.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
	const L: Text[] = []; let n: Node | null; while ((n = tw.nextNode())) L.push(n as Text);
	for (const t of L) {
		const p = t.parentElement; if (!p || p.closest(SKIP)) continue;
		const s = t.nodeValue ?? "";
		if (p.tagName === "OPTION") { const c = s.replace(EMO, (e) => (MAP[clean(e)] ? "" : e)).replace(/^\s+/, ""); if (c && c !== s) t.nodeValue = c; continue; }
		const f = document.createDocumentFragment(); let i = 0, hit = false;
		for (const m of s.matchAll(EMO)) {
			const g = glyph(m[0]); if (!g) continue; const at = m.index ?? 0; hit = true;
			const before = s.slice(i, at); if (before) f.appendChild(document.createTextNode(before)); f.appendChild(g); i = at + m[0].length;
			while (s[i] === " ") i++;
		}
		if (!hit) continue;
		const rest = s.slice(i); if (rest) f.appendChild(document.createTextNode(rest));
		t.replaceWith(f);
	}
}
/** Pantau elemen yang menyusul digambar (tab, hasil, laci) — satu kali jalan per kelompok perubahan, sebelum dilukis. */
export function watchGlyphs(root: HTMLElement): () => void {
	const mo = new MutationObserver((ms) => {
		const S = new Set<Node>();
		for (const m of ms) { if (!m.addedNodes.length) continue; const t = m.target as HTMLElement; const el = t.nodeType === 1 ? t : t.parentElement; if (!el || !el.isConnected) continue; S.add(el.closest(".mp-page") ?? (el === root ? root : [...root.children].find((c) => c.contains(el)) ?? el)); }
		for (const x of S) if (HAS.test(x.textContent ?? "")) iconize(x);
	});
	mo.observe(root, { childList: true, subtree: true }); return () => mo.disconnect();
}
