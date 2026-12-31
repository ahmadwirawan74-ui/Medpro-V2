/**
 * MedPro 3.0 — peta klinis di atlas 3D: injeksi & prosedur, blok saraf (+ kalkulator dosis anestesi lokal),
 * palpasi & pemeriksaan fisik, nadi & titik tekan perdarahan, nyeri alih, drainase limfe, trauma tembus,
 * pemasangan alat, fraktur, ROM sendi, serta jalur saraf/pembuluh.
 * Titik dihitung dari landmark model (regio kulit, tulang, otot) lalu diproyeksikan ke permukaan kulit.
 */
import * as THREE from "three";
import { Atlas3D } from "../anat3d-viewer";
import { AObj, isFemale, nameOf, objects, sysGeo } from "../anat3d-store";
import { aid } from "../aid/index";
import { REFERRED } from "../f-skinmap";
import { clinEnter, clinExit, dermRef } from "../f-clin3d";
import { romMuscles, romPose, innerv } from "./rom58";
import type { HubView } from "../hub-view";
import { nilaiP, pidAktif } from "../padu/pasien";
import { Ctx, findAll, findObj, Mode, regMode } from "./ctx";
import { imgThumbs } from "./img3";

type V3 = [number, number, number];
const FRONT: V3 = [0, 0, 1], BACK: V3 = [0, 0, -1], RSIDE: V3 = [-1, 0, 0];
const O = (base: string, side?: "l" | "r") => findObj(objects(), base, side);
const C = (base: string, side?: "l" | "r", fb: V3 = [0, 1, 0]): V3 => O(base, side)?.c ?? fb;
/** Titik kulit di arah tertentu dari titik dalam (sinar terdekat). */
export function skinAt(p: V3, dir: V3, push = 0.006): V3 {
	try {
		const g = sysGeo("9").pos; const d = new THREE.Vector3(...dir).normalize();
		let best = -1, bs = Infinity;
		for (let i = 0; i < g.length; i += 3) {
			const vx = g[i] - p[0], vy = g[i + 1] - p[1], vz = g[i + 2] - p[2];
			const t = vx * d.x + vy * d.y + vz * d.z; if (t <= 0 || t > 0.4) continue;
			const px = vx - d.x * t, py = vy - d.y * t, pz = vz - d.z * t; const perp = px * px + py * py + pz * pz;
			const sc = perp + t * t * 0.002; if (sc < bs) { bs = sc; best = i; }
		}
		if (best < 0) return p;
		return [g[best] + d.x * push, g[best + 1] + d.y * push, g[best + 2] + d.z * push];
	} catch { return p; }
}
/** Titik ekstrem verteks objek pada sumbu (0=x,1=y,2=z). */
export function ext(o: AObj | undefined, axis: 0 | 1 | 2, max: boolean): V3 | null {
	if (!o) return null;
	try {
		const g = sysGeo(o.sys).pos; let bi = -1, bv = max ? -Infinity : Infinity;
		for (let k = o.v0; k < o.v0 + o.vn; k++) { const v = g[k * 3 + axis]; if (max ? v > bv : v < bv) { bv = v; bi = k; } }
		return bi < 0 ? null : [g[bi * 3], g[bi * 3 + 1], g[bi * 3 + 2]];
	} catch { return null; }
}
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ================================================================ peta berbasis titik
export interface Site {
	id: string; label: string; pin: string; color: string; at: () => V3; view?: "depan" | "belakang" | "kanan" | "kiri" | "atas";
	glow?: string[]; side?: "l" | "r"; land: string; steps?: string[]; alat?: string; bahaya?: string; tips?: string; img?: string; red?: boolean;
	/** 5.7: hanya untuk model laki-laki ("m") atau perempuan ("f"). */ sex?: "m" | "f";
}
/** 5.7: titik yang sesuai jenis kelamin model aktif. */
const fitSex = (x: { sex?: "m" | "f" }) => !x.sex || x.sex === (isFemale() ? "f" : "m");
interface SiteMapDef { id: string; icon: string; label: string; desc: string; layers: string[]; skinOpacity?: number; groups: { name: string; sites: Site[] }[]; extra?: (c: Ctx, el: HTMLElement) => void }
const SM: Record<string, { sel: string; grp: number }> = {};

function siteMode(def: SiteMapDef): Mode {
	SM[def.id] ??= { sel: "", grp: 0 };
	const st = SM[def.id];
	const all = () => def.groups.flatMap((g) => g.sites.filter(fitSex));
	const setPins = (c: Ctx) => {
		const g = def.groups[st.grp] ?? def.groups[0];
		c.v.pins = g.sites.filter(fitSex).map((s) => { let p: V3; try { p = s.at(); } catch { p = [0, 1, 0]; } return { c: p, text: s.pin, color: s.red ? "#dc2626" : s.color, big: true, id: "site:" + s.id }; });
		c.v.requestRender();
	};
	const choose = (c: Ctx, s: Site) => {
		st.sel = s.id;
		if (s.view) c.v.view(s.view);
		const gl = s.glow ? findAll(objects(), s.glow, s.side) : [];
		if (gl.length) { const ls = new Set(c.layers()); gl.forEach((o) => ls.add(o.sys)); c.setLayers([...ls]); c.v.show(gl); }
		c.v.setGlow(gl);
		c.redraw();
	};
	return {
		id: def.id, cat: "klinis", icon: def.icon, label: def.label, desc: def.desc, layers: def.layers,
		enter(c) { c.setLayers(def.layers); c.v.setOpacity("9", def.skinOpacity ?? 0.55); c.v.view(def.groups[st.grp]?.sites.filter(fitSex)[0]?.view ?? "depan"); setPins(c); },
		exit(c) { c.v.pins = []; c.v.setGlow([]); c.v.setOpacity("9", 1); },
		pin(c, id) { const s = all().find((x) => "site:" + x.id === id); if (s) choose(c, s); },
		panel(c, el) {
			el.createDiv({ cls: "mp-x3-ph", text: `${def.icon} ${def.label}` });
			el.createDiv({ cls: "mp-small mp-muted", text: def.desc });
			if (def.groups.length > 1) {
				const tabs = el.createDiv("mp-x3-tabs");
				def.groups.forEach((g, i) => { const b = tabs.createEl("button", { cls: "mp-x3-tab" + (i === st.grp ? " is-on" : ""), text: g.name }); b.onclick = () => { st.grp = i; st.sel = ""; setPins(c); c.v.setGlow([]); const f = g.sites.filter(fitSex)[0]; if (f?.view) c.v.view(f.view); c.redraw(); }; });
			}
			const g = def.groups[st.grp] ?? def.groups[0];
			const list = el.createDiv("mp-x3-sites");
			for (const s of g.sites.filter(fitSex)) {
				const b = list.createEl("button", { cls: "mp-x3-site" + (st.sel === s.id ? " is-on" : "") + (s.red ? " is-red" : "") });
				b.style.setProperty("--pc", s.red ? "#dc2626" : s.color);
				b.createSpan({ cls: "mp-x3-site-pin", text: s.pin }); b.createSpan({ text: s.label });
				b.onclick = () => choose(c, s);
			}
			const s = g.sites.find((x) => x.id === st.sel);
			if (s) siteInfo(el, s);
			else el.createDiv({ cls: "mp-x3-empty", text: "Ketuk titik bernomor di model atau pilih dari daftar." });
			def.extra?.(c, el);
		},
	};
}
function siteInfo(el: HTMLElement, s: Site) {
	const card = el.createDiv("mp-x3-card" + (s.red ? " is-red" : ""));
	card.style.setProperty("--pc", s.red ? "#dc2626" : s.color);
	card.createEl("h3", { cls: "mp-x3-name", text: `${s.pin} · ${s.label}` });
	const f = card.createDiv("mp-x3-fields");
	const row = (k: string, v?: string) => { if (!v) return; const r = f.createDiv("mp-x3-field"); r.createDiv({ cls: "mp-x3-fk", text: k }); r.createDiv({ cls: "mp-x3-fv", text: v }); };
	row("📍 Patokan", s.land); row("🧰 Alat / dosis", s.alat); row("💡 Tips", s.tips);
	if (s.steps?.length) { const ol = card.createEl("ol", { cls: "mp-x3-steps" }); s.steps.forEach((x) => ol.createEl("li", { text: x })); }
	if (s.bahaya) { const k = card.createDiv("mp-x3-klinis is-red"); k.createDiv({ cls: "mp-x3-kh", text: "⚠️ Hindari / bahaya" }); k.createDiv({ text: s.bahaya }); }
	if (s.img) imgThumbs(card, [s.img]);
}

// ---------------------------------------------------------------- landmark umum
const R = "r" as const;
const sternum = () => C("Body of sternum", undefined, [0, 1.3, 0.09]);
const icsY = (n: number) => { const st = sternum(); return st[1] + 0.105 - n * 0.034; }; // perkiraan tinggi sela iga di garis sternum
const mclX = () => Math.abs(C("Clavicle", "l", [0.083, 1.407, 0])[0]) * 1.02;

// ================================================================ 1. INJEKSI & PROSEDUR
const INJ: SiteMapDef = {
	id: "c:injeksi", icon: "💉", label: "Injeksi & prosedur", desc: "Lokasi suntik IM/SC/IC, akses vena-arteri, CVC, dan prosedur darurat beserta patokan, langkah, dan bahayanya. Kulit dibuat tembus pandang agar struktur yang harus dihindari terlihat.",
	layers: ["9", "1", "4", "5", "7"], skinOpacity: 0.45,
	groups: [
		{ name: "Intramuskular", sites: [
			{ id: "im-delt", label: "Deltoid", pin: "1", color: "#2563eb", view: "kanan", side: R, glow: ["Acromial part of deltoid muscle", "Axillary nerve", "Radial nerve"], at: () => { const a = ext(O("Scapula", R), 0, false) ?? [-0.2, 1.4, -0.03]; return skinAt([a[0] + 0.02, a[1] - 0.055, -0.02], RSIDE); },
				land: "2–3 jari (2,5–5 cm) di bawah tepi lateral akromion, di bagian tengah-tebal otot deltoid (setinggi lipat ketiak).", alat: "Jarum 23–25G, 2,5 cm (dewasa); volume umumnya ≤1 mL (maks 2 mL pada dewasa berotot); sudut 90°.", steps: ["Buka seluruh bahu, minta lengan rileks di samping badan", "Raba akromion, tentukan segitiga terbalik deltoid", "Regangkan kulit, tusuk tegak lurus dengan cepat", "Suntikkan perlahan, cabut, tekan dengan kapas (jangan dipijat untuk vaksin)"], bahaya: "Terlalu tinggi → bursa subakromial/n. aksilaris (SIRVA); terlalu rendah/posterior → n. radialis dan a. brakialis profunda.", tips: "Pilihan utama vaksin dewasa dan anak >1 tahun." },
			{ id: "im-vg", label: "Ventrogluteal (paling aman)", pin: "2", color: "#16a34a", view: "kanan", side: R, glow: ["Gluteus medius muscle", "Gluteus minimus muscle"], at: () => { const h = C("Hip region", R, [-0.165, 0.849, -0.015]); return skinAt([h[0] + 0.02, h[1] + 0.06, h[2] + 0.01], RSIDE); },
				land: "Tumit telapak tangan di trokanter mayor, telunjuk ke SIAS, jari tengah merentang ke krista iliaka; suntik di tengah huruf V.", alat: "Jarum 21–23G, 3,8 cm (dewasa); volume hingga 3 mL; sudut 90°.", steps: ["Pasien miring atau telentang dengan lutut sedikit fleksi", "Pakai tangan kiri untuk pinggul kanan (dan sebaliknya)", "Tentukan V antara telunjuk dan jari tengah", "Tusuk tegak lurus ke m. gluteus medius"], tips: "Tidak ada saraf atau pembuluh besar; lapisan lemak relatif tipis — dianjurkan untuk dewasa dan anak." },
			{ id: "im-vl", label: "Vastus lateralis (bayi)", pin: "3", color: "#7c3aed", view: "kanan", side: R, glow: ["Vastus lateralis muscle", "Rectus femoris muscle"], at: () => { const t = C("Vastus lateralis muscle", R, [-0.127, 0.642, 0]); return skinAt([t[0], t[1], t[2] + 0.02], [-0.8, 0, 0.6]); },
				land: "Sepertiga tengah sisi anterolateral paha, antara trokanter mayor dan kondilus lateral femur.", alat: "Bayi: jarum 25G 1,6 cm; anak/dewasa 2,5 cm; volume bayi ≤0,5–1 mL, dewasa hingga 3 mL.", steps: ["Bagi paha menjadi tiga; ambil sepertiga tengah", "Pegang otot (bunching) pada bayi", "Tusuk 90°"], tips: "Lokasi pilihan untuk vaksin bayi <1 tahun.", bahaya: "Terlalu medial/anterior → a. dan n. femoralis." },
			{ id: "im-rf", label: "Rektus femoris", pin: "4", color: "#0891b2", view: "depan", side: R, glow: ["Rectus femoris muscle"], at: () => { const t = C("Rectus femoris muscle", R, [-0.108, 0.643, 0.026]); return skinAt(t, FRONT); },
				land: "Sepertiga tengah paha depan.", alat: "Jarum 2,5 cm; ≤3 mL.", tips: "Mudah dijangkau untuk suntikan mandiri; cenderung lebih nyeri." },
			{ id: "im-dg", label: "Dorsogluteal (hindari)", pin: "✗", color: "#dc2626", red: true, view: "belakang", side: R, glow: ["Sciatic nerve", "Superior gluteal artery", "Gluteus maximus muscle"], at: () => { const g = C("Gluteal region", R, [-0.085, 0.892, -0.084]); return skinAt([g[0] - 0.035, g[1] + 0.035, g[2]], BACK); },
				land: "Kuadran atas-luar bokong (cara lama).", bahaya: "Risiko mencederai n. iskiadikus (kelumpuhan, foot drop) dan a. glutea superior; lapisan lemak tebal sehingga sering masuk subkutan. Gunakan ventrogluteal atau vastus lateralis." },
		] },
		{ name: "SC & intrakutan", sites: [
			{ id: "sc-abd", label: "Subkutan perut", pin: "S1", color: "#ea580c", view: "depan", at: () => { const u = C("Umbilicus", R, [-0.008, 1.017, 0.114]); return skinAt([u[0] - 0.06, u[1] - 0.005, u[2] - 0.01], FRONT); },
				land: "≥5 cm (2 inci) dari umbilikus, di area perut yang berlemak.", alat: "Jarum insulin 4–8 mm; enoksaparin prefilled; sudut 90° (atau 45° pada pasien kurus).", steps: ["Cubit kulit (skin fold) bila jarum >6 mm", "Tusuk, suntik, tahan 10 detik", "Rotasi lokasi tiap suntikan"], bahaya: "Hindari bekas luka, memar, dan lipodistrofi; jangan aspirasi/pijat pada heparin (hematoma)." },
			{ id: "sc-arm", label: "Subkutan lengan atas belakang", pin: "S2", color: "#ea580c", view: "belakang", side: R, at: () => { const a = C("Posterior region of arm", R, [-0.21, 1.243, -0.073]); return skinAt(a, [-0.5, 0, -0.8]); },
				land: "Sisi posterolateral lengan atas, sepertiga tengah.", alat: "Jarum 25–27G; volume ≤1 mL; sudut 45°.", tips: "Lokasi vaksin campak/MMR SC dan insulin alternatif." },
			{ id: "ic-mantoux", label: "Intrakutan (Mantoux)", pin: "IC", color: "#db2777", view: "depan", side: R, at: () => { const f = C("Anterior region of forearm", R, [-0.238, 0.971, 0.006]); return skinAt([f[0], f[1] + 0.02, f[2]], FRONT); },
				land: "Permukaan volar lengan bawah, sepertiga atas, jauh dari vena.", alat: "Spuit tuberkulin 26–27G; PPD 0,1 mL; bevel menghadap ke atas, sudut 5–15°.", steps: ["Regangkan kulit", "Masukkan jarum dangkal hingga bevel tertutup", "Suntikkan → terbentuk bleb pucat 6–10 mm", "Baca indurasi (bukan kemerahan) 48–72 jam"], tips: "BCG di Indonesia disuntikkan intrakutan di lengan kanan atas (insersio deltoid)." },
		] },
		{ name: "Akses vena & arteri", sites: [
			{ id: "iv-mc", label: "V. mediana kubiti (flebotomi)", pin: "V1", color: "#2563eb", view: "depan", side: R, glow: ["Median cubital vein", "Brachial artery", "Median nerve"], at: () => skinAt(C("Cubital fossa", R, [-0.219, 1.125, -0.006]), FRONT),
				land: "Fossa kubiti, vena penghubung v. sefalika dan basilika.", alat: "Jarum vakutainer 21G; kanula 18–20G.", steps: ["Pasang torniket 7–10 cm di atas", "Desinfeksi, regangkan kulit di bawah", "Tusuk 15–30° searah vena"], bahaya: "Menusuk terlalu dalam di sisi medial → a. brakialis dan n. medianus (di bawah aponeurosis bisipitalis)." },
			{ id: "iv-hand", label: "Vena punggung tangan", pin: "V2", color: "#2563eb", view: "belakang", side: R, glow: ["Dorsal venous network of hand", "Cephalic vein", "Basilic vein"], at: () => skinAt(C("Dorsum of hand", R, [-0.274, 0.801, 0.031]), BACK),
				land: "Jaringan vena dorsal tangan, mulai dari distal.", alat: "Kanula 20–22G (dewasa), 22–24G (anak).", tips: "Mulai dari vena paling distal agar vena proksimal tetap bisa dipakai; hindari daerah persendian." },
			{ id: "iv-saph", label: "V. safena magna (maleolus)", pin: "V3", color: "#2563eb", view: "depan", side: R, glow: ["Great saphenous vein", "Saphenous nerve"], at: () => { const m = C("Medial malleolus", R, [-0.047, 0.077, -0.042]); return skinAt([m[0], m[1] + 0.005, m[2] + 0.03], [0.4, 0, 0.9]); },
				land: "±1–2 cm di depan dan atas maleolus medialis.", tips: "Akses darurat (venesection/cutdown) pada anak dan syok; n. safenus berjalan bersamanya." },
			{ id: "agd", label: "Arteri radialis (AGD)", pin: "A1", color: "#dc2626", view: "depan", side: R, glow: ["Radial artery", "Median nerve"], at: () => { const w = C("Anterior region of wrist", R, [-0.27, 0.846, 0.036]); return skinAt([w[0] - 0.013, w[1] + 0.015, w[2]], FRONT); },
				land: "1–2 cm proksimal lipat pergelangan, lateral tendon FCR, di tempat denyut paling kuat.", alat: "Spuit AGD heparin 23–25G; sudut 30–45° (arah melawan aliran).", steps: ["Lakukan uji Allen (aliran a. ulnaris)", "Ekstensikan pergelangan 30° dengan ganjal", "Raba denyut, tusuk perlahan sampai darah memompa sendiri", "Tekan 5 menit (lebih lama bila antikoagulan)"], bahaya: "Hindari bila uji Allen abnormal, fistula AV, atau infeksi lokal." },
			{ id: "io", label: "Intraoseus tibia proksimal", pin: "IO", color: "#ca8a04", view: "depan", side: R, glow: ["Tibia"], at: () => { const k = C("Patella", R, [-0.084, 0.444, 0.007]); return skinAt([k[0] + 0.012, k[1] - 0.08, k[2]], [0.3, 0, 1]); },
				land: "Permukaan medial tibia yang datar, 1–2 cm (satu jari) di bawah dan medial tuberositas tibia.", alat: "Jarum IO 15G (bor atau manual).", steps: ["Tusuk tegak lurus, sedikit menjauhi lempeng epifisis", "Rasa 'loss of resistance' saat masuk korteks", "Flush 5–10 mL NaCl, semua obat resusitasi bisa diberikan"], bahaya: "Jangan di tulang yang fraktur atau tempat tusukan IO sebelumnya (ekstravasasi, sindrom kompartemen)." },
		] },
		{ name: "Kateter vena sentral", sites: [
			{ id: "cvc-ij", label: "V. jugularis interna", pin: "C1", color: "#7c3aed", view: "depan", side: R, glow: ["Internal jugular vein", "Right common carotid artery", "Sternocleidomastoid muscle"], at: () => skinAt(C("Lesser supraclavicular fossa", R, [-0.05, 1.429, 0.036]), [0, 0.3, 1]),
				land: "Puncak segitiga yang dibentuk kedua kaput SKM dan klavikula; lateral dari denyut karotis.", alat: "Jarum pencari 18G, kateter 7 Fr, panduan USG.", steps: ["Trendelenburg 10–15°, kepala menoleh sedikit ke kiri", "Tusuk di puncak segitiga, 30–45°, arahkan ke puting ipsilateral", "Teknik Seldinger; ujung kateter di pertemuan VKS–atrium kanan (±15 cm kanan)", "Foto toraks setelah pemasangan"], bahaya: "A. karotis (di medial), pneumotoraks, emboli udara (tutup hub, posisi Trendelenburg)." },
			{ id: "cvc-sc", label: "V. subklavia", pin: "C2", color: "#7c3aed", view: "depan", side: R, glow: ["Right subclavian vein", "Right subclavian artery", "Clavicle"], at: () => { const cl = C("Clavicle", R, [-0.083, 1.407, 0]); return skinAt([cl[0] * 0.75, cl[1] - 0.012, cl[2] + 0.03], FRONT); },
				land: "1 cm di bawah pertemuan sepertiga tengah dan medial klavikula.", alat: "Jarum 18G, arahkan ke takik suprasternal sejajar dasar.", bahaya: "Pneumotoraks (lebih sering daripada IJ), arteri subklavia sulit ditekan bila tertusuk.", tips: "Infeksi kateter paling rendah dan nyaman untuk pasien sadar." },
			{ id: "cvc-fem", label: "V. femoralis", pin: "C3", color: "#7c3aed", view: "depan", side: R, glow: ["Femoral vein", "Femoral artery", "Femoral nerve", "Inguinal ligament"], at: () => { const t = C("Femoral triangle", R, [-0.065, 0.84, 0.065]); return skinAt([t[0] + 0.012, t[1] + 0.02, t[2]], FRONT); },
				land: "1–2 cm di bawah lig. inguinale, ±1 cm medial dari denyut a. femoralis (urutan lateral→medial: Nervus–Arteri–Vena).", tips: "Akses tercepat saat RJP karena jauh dari dada.", bahaya: "Menusuk di atas lig. inguinale → perdarahan retroperitoneal; risiko infeksi dan trombosis lebih tinggi." },
		] },
		{ name: "Prosedur darurat", sites: [
			{ id: "dek", label: "Dekompresi jarum", pin: "P1", color: "#dc2626", view: "kanan", side: R, glow: ["Fifth rib", "Fourth rib"], at: () => skinAt([-0.15, icsY(5), 0.02], RSIDE),
				land: "Dewasa: sela iga 4–5 linea aksilaris anterior–tengah (ATLS 10). Anak: sela iga 2 linea midklavikula.", alat: "Kateter IV 14G panjang 8 cm (dewasa).", steps: ["Tusuk di tepi ATAS iga di bawahnya", "Desis udara → tension pneumotoraks berkurang", "Lanjutkan dengan WSD"], bahaya: "Berkas VAN interkostal berjalan di tepi bawah iga." },
			{ id: "wsd", label: "WSD — segitiga aman", pin: "P2", color: "#7c3aed", view: "kanan", side: R, glow: ["Latissimus dorsi muscle", "Clavicular head of pectoralis major muscle"], at: () => skinAt([-0.155, icsY(5) + 0.005, -0.01], RSIDE),
				land: "Segitiga: tepi lateral m. pectoralis major, tepi anterior m. latissimus dorsi, garis horizontal setinggi puting (ICS 5), puncak di bawah aksila.", alat: "Selang dada 28–32 Fr (hemotoraks) atau 14–24 Fr (pneumotoraks); diseksi tumpul.", steps: ["Anestesi lokal hingga pleura", "Insisi 2–3 cm sejajar iga, diseksi tumpul di atas iga", "Masukkan jari untuk memastikan rongga pleura", "Arahkan selang ke apeks (udara) atau posterior-basal (cairan)"], bahaya: "Terlalu rendah → hati/limpa; trokar tajam tidak dianjurkan." },
			{ id: "thc", label: "Torakosentesis", pin: "P3", color: "#0891b2", view: "belakang", side: R, glow: ["Eighth rib", "Ninth rib"], at: () => skinAt([-0.085, icsY(8.2), -0.08], BACK),
				land: "Punggung, 1–2 sela iga di bawah batas atas efusi pada linea skapularis/aksilaris posterior (biasanya ICS 7–8), tidak lebih rendah dari ICS 9.", alat: "Jarum/kateter 18–20G, panduan USG.", steps: ["Pasien duduk condong ke depan bertumpu pada meja", "Tusuk di tepi atas iga", "Ambil cairan untuk analisis (Light), jangan >1–1,5 L sekali (edema re-ekspansi)"], bahaya: "VAN di tepi bawah iga; terlalu rendah → hati/limpa." },
			{ id: "per", label: "Perikardiosentesis subksifoid", pin: "P4", color: "#be123c", view: "depan", glow: ["Xiphoid process", "Right ventricle", "Liver"], at: () => { const x = C("Xiphoid process", undefined, [0, 1.232, 0.104]); return skinAt([x[0] + 0.012, x[1] - 0.018, x[2]], FRONT); },
				land: "Sudut antara prosesus xifoideus dan arkus kosta kiri.", alat: "Jarum spinal 18G panjang 8–10 cm; panduan USG/EKG.", steps: ["Tusuk 1 cm di bawah-kiri xifoid, 30–45° terhadap kulit", "Arahkan ke bahu kiri sambil aspirasi", "Aspirasi 20–50 mL darah tak membeku dapat memperbaiki tamponade"], bahaya: "Ventrikel kanan, a. koronaria, hati; aritmia bila jarum menyentuh miokardium." },
			{ id: "cric", label: "Krikotirotomi", pin: "P5", color: "#0f766e", view: "depan", glow: ["Median cricothyroid ligament", "Thyroid cartilage", "Cricoid cartilage"], at: () => skinAt(C("Median cricothyroid ligament", undefined, [0, 1.468, 0.023]), FRONT),
				land: "Cekungan antara kartilago tiroid (jakun) dan kartilago krikoid di garis tengah.", alat: "Skalpel 10, bougie, ETT bercuff 6.0 (scalpel-bougie-tube).", steps: ["Stabilkan laring dengan tangan non-dominan (laryngeal handshake)", "Insisi vertikal kulit 4–6 cm bila sulit diraba", "Insisi horizontal membran krikotiroid, putar skalpel 90°", "Masukkan bougie lalu ETT"], bahaya: "Hindari pada anak <10–12 tahun (gunakan needle cricothyroidotomy); v. tiroid dan isthmus tiroid di bawahnya." },
			{ id: "lp", label: "Pungsi lumbal", pin: "P6", color: "#2563eb", view: "belakang", glow: ["Vertebra L4", "Vertebra L3", "Cauda equina", "Ligamenta flava"], at: () => { const l = C("Vertebra L4", undefined, [0, 1.015, -0.024]); return skinAt([0, l[1] + 0.02, l[2] - 0.05], BACK); },
				land: "Sela L3–L4 atau L4–L5; garis yang menghubungkan kedua krista iliaka (Tuffier) melintasi prosesus spinosus L4.", alat: "Jarum spinal 22G (atraumatik lebih baik).", steps: ["Posisi lateral dekubitus fleksi maksimal (fetal) atau duduk membungkuk", "Tusuk di garis tengah, arah sedikit ke kepala (ke umbilikus)", "Lapisan: kulit → subkutis → lig. supraspinosum → interspinosum → flavum → epidural → dura-araknoid", "Cabut stilet, ukur tekanan pembukaan, tampung LCS"], bahaya: "Kontraindikasi: tanda herniasi/TIK tinggi (CT dulu bila defisit fokal, papiledema, penurunan kesadaran), koagulopati, infeksi lokal." },
			{ id: "para", label: "Parasentesis", pin: "P7", color: "#ca8a04", view: "depan", side: "l", glow: ["Inferior epigastric artery", "Rectus abdominis muscle"], at: () => { const g = C("Inguinal region", "l", [0.075, 0.899, 0.078]); return skinAt([g[0] + 0.01, g[1] + 0.05, g[2]], FRONT); },
				land: "Kuadran kiri bawah, 2 jari (3–4 cm) medial dan superior SIAS kiri, LATERAL dari m. rektus.", alat: "Kateter 16–20G; teknik Z-track.", steps: ["Kosongkan kandung kemih", "Konfirmasi kantong asites dengan USG", "Z-track agar tidak bocor", "Albumin 6–8 g per liter bila >5 L dikeluarkan"], bahaya: "A. epigastrika inferior (di belakang tepi lateral m. rektus); usus yang melekat; bekas luka operasi." },
			{ id: "knee", label: "Artrosentesis lutut", pin: "P8", color: "#16a34a", view: "depan", side: R, glow: ["Patella", "Suprapatellar bursa"], at: () => { const p = C("Patella", R, [-0.084, 0.444, 0.007]); return skinAt([p[0] - 0.025, p[1] + 0.025, p[2]], [-0.6, 0, 0.8]); },
				land: "1 cm lateral dan 1 cm superior dari sudut superolateral patela, lutut ekstensi.", alat: "Jarum 18–20G.", tips: "Analisis: hitung sel, Gram/kultur, kristal (gout: jarum negatif birefringen)." },
			{ id: "spa", label: "Pungsi suprapubik", pin: "P9", color: "#b45309", view: "depan", glow: ["Urinary bladder", "Pubic symphysis"], at: () => { const s = C("Pubic symphysis", undefined, [0, 0.845, 0.043]); return skinAt([0, s[1] + 0.025, s[2] + 0.02], FRONT); },
				land: "Garis tengah, 1–2 cm di atas simfisis pubis, kandung kemih penuh (konfirmasi USG).", alat: "Jarum 22G (bayi) atau trokar sistostomi (dewasa).", tips: "Untuk sampel urin steril pada bayi atau retensi saat kateter uretra gagal." },
		] },
	],
};

// ================================================================ 2. BLOK SARAF
const LA = { bb: 0, pid: "-", obat: "lido", epi: false, konsen: 1 };
/** Berat dan tinggi hanya diisi dari pasien aktif; tanpa pasien kotaknya kosong. */
const angkaP = (h: HubView, k: "bb" | "tb"): number => { const id = pidAktif(h), f = id ? nilaiP(h, id, k)?.f : undefined, n = f ? Number(String(f.v).replace(",", ".")) : 0; return Number.isFinite(n) && n > 0 ? n : 0; };
const BLOK: SiteMapDef = {
	id: "c:blok", icon: "🧊", label: "Blok saraf & anestesi lokal", desc: "Titik blok saraf perifer yang sering dipakai di IGD/puskesmas: zona aman, zona bahaya, volume, dan kalkulator dosis maksimal anestesi lokal berdasarkan berat badan.",
	layers: ["9", "1", "7", "5"], skinOpacity: 0.45,
	groups: [
		{ name: "Tangan & lengan", sites: [
			{ id: "dig", label: "Blok digital (cincin)", pin: "B1", color: "#2563eb", view: "depan", side: R, glow: ["Proper palmar digital branches of median nerve", "Proximal phalanx of third finger of hand"], at: () => { const p = C("Proximal phalanx of third finger of hand", R, [-0.29, 0.73, 0.03]); return skinAt(p, FRONT); },
				land: "Pangkal jari, sisi kanan dan kiri (saraf digital palmar dan dorsal berjalan di sisi jari).", alat: "Lidokain 1–2%: 1–2 mL tiap sisi, total ≤4–5 mL per jari.", steps: ["Tusuk dari dorsal di pangkal jari sisi kiri", "Suntik 0,5 mL dorsal lalu maju ke palmar 1 mL", "Ulangi di sisi kanan", "Tunggu 5–10 menit"], bahaya: "Hindari volume besar (penekanan pembuluh); epinefrin encer (1:200.000) kini dianggap aman pada jari sehat, hindari pada penyakit vaskular perifer." },
			{ id: "med", label: "N. medianus (pergelangan)", pin: "B2", color: "#7c3aed", view: "depan", side: R, glow: ["Median nerve", "Palmaris longus muscle", "Flexor carpi radialis"], at: () => { const w = C("Anterior region of wrist", R, [-0.27, 0.846, 0.036]); return skinAt([w[0], w[1] + 0.025, w[2]], FRONT); },
				land: "Di antara tendon palmaris longus dan FCR, 2–3 cm proksimal lipat pergelangan; kedalaman ±1 cm (di bawah fasia).", alat: "3–5 mL lidokain 1%.", bahaya: "Bila timbul parestesia tajam, tarik jarum sedikit — jangan menyuntik ke dalam saraf." },
			{ id: "uln", label: "N. ulnaris (pergelangan)", pin: "B3", color: "#7c3aed", view: "depan", side: R, glow: ["Ulnar nerve", "Ulnar artery", "Humeral head of flexor carpi ulnaris"], at: () => { const w = C("Anterior region of wrist", R, [-0.27, 0.846, 0.036]); return skinAt([w[0] + 0.02, w[1] + 0.025, w[2] - 0.01], [0.5, 0, 0.8]); },
				land: "Pendekatan lateral: di bawah tendon FCU, sisi ulnar pergelangan, 2–3 cm proksimal lipatan.", alat: "3–5 mL lidokain 1%.", bahaya: "A. ulnaris berada di sisi radial saraf — aspirasi sebelum menyuntik." },
			{ id: "rad", label: "N. radialis superfisial", pin: "B4", color: "#7c3aed", view: "depan", side: R, glow: ["Superficial branch of radial nerve", "Radius"], at: () => skinAt(C("Radial foveola", R, [-0.298, 0.845, 0.017]), [-0.8, 0, 0.5]),
				land: "Infiltrasi subkutan berbentuk pita di sisi radial-dorsal pergelangan dari stiloid radius ke snuffbox.", alat: "5 mL lidokain 1%.", tips: "Bersama blok medianus dan ulnaris = blok pergelangan lengkap untuk tindakan tangan." },
			{ id: "hem", label: "Hematoma block (fraktur radius distal)", pin: "B5", color: "#ea580c", view: "belakang", side: R, glow: ["Radius"], at: () => { const r = ext(O("Radius", R), 1, false) ?? [-0.27, 0.86, 0]; return skinAt([r[0], r[1] + 0.02, r[2]], BACK); },
				land: "Dari sisi dorsal tepat di garis fraktur radius distal (raba celah/step).", alat: "5–10 mL lidokain 1–2% setelah aspirasi darah hematoma.", tips: "Analgesia memadai untuk reposisi Colles; tunggu 10 menit." },
		] },
		{ name: "Tungkai", sites: [
			{ id: "fem", label: "N. femoralis / fascia iliaka", pin: "T1", color: "#16a34a", view: "depan", side: R, glow: ["Femoral nerve", "Femoral artery", "Inguinal ligament"], at: () => { const t = C("Femoral triangle", R, [-0.065, 0.84, 0.065]); return skinAt([t[0] - 0.01, t[1] + 0.025, t[2]], FRONT); },
				land: "Femoral: 1–2 cm lateral denyut a. femoralis, tepat di bawah lig. inguinale. Fascia iliaka: sepertiga lateral garis SIAS–tuberkulum pubikum, 1 cm di bawah ligamen (dua 'pop').", alat: "20–30 mL anestesi lokal encer (mis. lidokain 0,5–1% atau bupivakain 0,25%) — hitung dosis maksimal!", tips: "Analgesia fraktur kolum/batang femur di IGD (mengurangi kebutuhan opioid pada lansia).", bahaya: "Aspirasi berkala (a. femoralis); panduan USG bila tersedia." },
			{ id: "ank-t", label: "Ankle block: n. tibialis", pin: "T2", color: "#16a34a", view: "kanan", side: R, glow: ["Tibial nerve", "Posterior tibial artery"], at: () => skinAt(C("Medial retromalleolar region", R, [-0.058, 0.083, -0.068]), [0.5, 0, -0.6]),
				land: "Di belakang maleolus medial, posterior dari denyut a. tibialis posterior.", alat: "3–5 mL.", tips: "Menganestesi telapak kaki (ambil benda asing, luka telapak)." },
			{ id: "ank-s", label: "Ankle block: n. suralis", pin: "T3", color: "#16a34a", view: "belakang", side: R, glow: ["Sural nerve", "Small saphenous vein"], at: () => { const m = C("Lateral malleolus", R, [-0.106, 0.074, -0.057]); return skinAt([m[0] + 0.01, m[1] + 0.02, m[2] - 0.02], [-0.5, 0, -0.8]); },
				land: "Infiltrasi subkutan antara maleolus lateral dan tendon Achilles.", alat: "3–5 mL." },
			{ id: "ank-p", label: "Ankle block: n. peroneus profundus", pin: "T4", color: "#16a34a", view: "depan", side: R, glow: ["Deep fibular nerve", "Dorsalis pedis artery", "Extensor hallucis longus"], at: () => skinAt(C("Dorsalis pedis artery", R, [-0.077, 0.068, 0.017]), [0, 0.5, 1]),
				land: "Lateral tendon EHL/denyut a. dorsalis pedis setinggi maleolus, sampai menyentuh tulang lalu tarik 1 mm.", alat: "3–5 mL; tambahkan cincin subkutan anterior untuk n. peroneus superfisialis dan n. safenus." },
		] },
		{ name: "Wajah & lainnya", sites: [
			{ id: "io-nerve", label: "N. infraorbitalis", pin: "W1", color: "#db2777", view: "depan", side: R, glow: ["Maxillary nerve", "Maxilla"], at: () => skinAt(C("Infra-orbital region", R, [-0.03, 1.57, 0.08]), FRONT),
				land: "Foramen infraorbitale ±1 cm di bawah tepi infraorbita sejajar pupil; pendekatan intraoral melalui forniks gigi kaninus atas.", alat: "1–2 mL lidokain 2%.", tips: "Untuk menjahit bibir atas tanpa merusak garis batas bibir (vermilion) akibat pembengkakan infiltrasi." },
			{ id: "ment", label: "N. mentalis", pin: "W2", color: "#db2777", view: "depan", side: R, glow: ["Mental nerve", "Mandible"], at: () => skinAt(C("Mental region", R, [-0.012, 1.502, 0.08]), FRONT),
				land: "Foramen mentale di bawah premolar 2 bawah, pendekatan intraoral di forniks.", alat: "1–2 mL.", tips: "Bibir bawah dan dagu." },
			{ id: "ian", label: "N. alveolaris inferior", pin: "W3", color: "#db2777", view: "depan", side: R, glow: ["Inferior alveolar nerve", "Lingual nerve", "Mandible"], at: () => { const m = C("Mandible", undefined, [0, 1.537, 0.043]); return skinAt([-0.035, m[1] + 0.005, m[2] - 0.02], [-0.6, 0, 0.8]); },
				land: "Mukosa di medial ramus mandibula, di lateral raphe pterigomandibularis, setinggi bidang oklusal; jarum dari arah premolar sisi seberang.", alat: "1,5–1,8 mL (1 karpul) lidokain 2% + epinefrin.", bahaya: "Aspirasi (a./v. alveolaris inferior); terlalu posterior → parotis (paresis n. VII sementara).", tips: "Biasanya ikut menganestesi n. lingualis (setengah lidah)." },
			{ id: "dpnb", sex: "m", label: "N. dorsalis penis", pin: "W4", color: "#0891b2", view: "depan", glow: ["Dorsal artery of penis", "Corpus cavernosum of penis"], at: () => { const u = C("Urogenital region", R, [-0.016, 0.781, 0.047]); return skinAt([0, u[1] + 0.02, u[2] + 0.02], FRONT); },
				land: "Pangkal penis pada posisi jam 10 dan jam 2, di bawah fasia Buck (atau blok cincin di pangkal).", alat: "1–2 mL tiap sisi lidokain 1% TANPA epinefrin.", bahaya: "Jangan memakai epinefrin; aspirasi (a. dan v. dorsalis)." },
			{ id: "ic", label: "Blok interkostal", pin: "W5", color: "#ca8a04", view: "belakang", side: R, glow: ["Intercostal nerves", "Posterior intercostal arteries"], at: () => skinAt([-0.07, icsY(6), -0.1], BACK),
				land: "Tepi bawah iga di angulus kosta (±7 cm dari garis tengah punggung); jarum menyentuh iga lalu digeser ke bawah 3 mm.", alat: "3–5 mL per sela iga.", bahaya: "Pneumotoraks; absorpsi sistemik paling tinggi di antara blok perifer — hitung dosis total bila banyak sela." },
		] },
	],
	extra: (c, el) => {
		const box = el.createDiv("mp-x3-card"); box.createEl("h3", { cls: "mp-x3-name", text: "🧮 Dosis maksimal anestesi lokal" });
		const row = box.createDiv("mp-x3-row"); row.createSpan({ text: "BB (kg)" });
		const bb = row.createEl("input", { type: "number", cls: "mp-x3-num" }); bb.min = "1"; bb.max = "250"; bb.placeholder = "Isi"; const pk = pidAktif(c.hub); if (pk !== LA.pid) { LA.pid = pk; LA.bb = angkaP(c.hub, "bb"); } if (LA.bb) bb.value = String(LA.bb);
		const sel = row.createEl("select", { cls: "dropdown" });
		for (const [v, t] of [["lido", "Lidokain"], ["bupi", "Bupivakain"]]) sel.createEl("option", { value: v, text: t });
		sel.value = LA.obat;
		const r2 = box.createDiv("mp-x3-row");
		const ep = r2.createEl("label", { cls: "mp-x3-check" }); const cb = ep.createEl("input", { type: "checkbox" }); cb.checked = LA.epi; ep.appendText(" dengan epinefrin");
		const kc = r2.createEl("select", { cls: "dropdown" }); for (const k of [0.25, 0.5, 1, 2]) kc.createEl("option", { value: String(k), text: `${k}%` }); kc.value = String(LA.konsen);
		const out = box.createDiv("mp-x3-big");
		const draw = () => {
			LA.bb = Math.max(0, Math.min(250, Number(bb.value) || 0)); LA.obat = sel.value; LA.epi = cb.checked; LA.konsen = Number(kc.value);
			const mgkg = LA.obat === "lido" ? (LA.epi ? 7 : 4.5) : (LA.epi ? 3 : 2.5); const cap = LA.obat === "lido" ? (LA.epi ? 500 : 300) : (LA.epi ? 225 : 175);
			if (!LA.bb) { out.setText("Isi berat badan untuk menghitung dosisnya"); return; } const mg = Math.min(mgkg * LA.bb, cap); const ml = mg / (LA.konsen * 10);
			out.setText(`Maks ${Math.round(mg)} mg ≈ ${ml.toLocaleString("id-ID", { maximumFractionDigits: 1 })} mL ${LA.obat === "lido" ? "lidokain" : "bupivakain"} ${LA.konsen}%`);
		};
		[bb, sel, cb, kc].forEach((x) => (x.onchange = draw)); bb.oninput = draw; draw();
		box.createDiv({ cls: "mp-small mp-muted", text: "Lidokain 4,5 mg/kg (maks 300 mg) tanpa epinefrin; 7 mg/kg (maks 500 mg) dengan epinefrin. Bupivakain 2,5 mg/kg (maks 175 mg); dengan epinefrin maks 225 mg. 1% = 10 mg/mL. Kurangi dosis pada lansia, gagal hati/jantung, dan area vaskular." });
		const k = box.createDiv("mp-x3-klinis is-red"); k.createDiv({ cls: "mp-x3-kh", text: "⚠️ Toksisitas sistemik (LAST)" });
		k.createDiv({ text: "Gejala awal: kesemutan sekitar mulut, rasa logam, telinga berdenging, bingung → kejang → aritmia/henti jantung. Hentikan injeksi, amankan jalan napas, atasi kejang (benzodiazepin), emulsi lipid 20% 1,5 mL/kg bolus lalu 0,25 mL/kg/menit." });
		
	},
};

// ================================================================ 3. PALPASI & PEMERIKSAAN FISIK
const PALP: SiteMapDef = {
	id: "c:palpasi", icon: "🖐️", label: "Palpasi & pemeriksaan fisik", desc: "Titik dan batas pemeriksaan fisik langsung di permukaan tubuh: iktus kordis, titik Murphy dan McBurney, batas hati dan paru, ruang Traube, sudut kostovertebral, JVP, dan lainnya.",
	layers: ["9", "8", "5", "1"], skinOpacity: 0.35,
	groups: [
		{ name: "Dada & jantung", sites: [
			{ id: "louis", label: "Angulus sterni (Louis)", pin: "1", color: "#0891b2", view: "depan", glow: ["Manubrium of sternum", "Second rib", "Costal cartilage of second rib"], at: () => { const m = C("Manubrium of sternum", undefined, [0, 1.377, 0.058]); return skinAt([0, m[1] - 0.03, m[2]], FRONT); },
				land: "Tonjolan horizontal pada sambungan manubrium–korpus sterni; kartilago kosta II bersendi di sini.", tips: "Patokan menghitung sela iga, setinggi diskus T4–T5, karina, dan arkus aorta; JVP diukur vertikal dari titik ini." },
			{ id: "apex", label: "Iktus kordis", pin: "2", color: "#dc2626", view: "depan", side: "l", glow: ["Left ventricle"], at: () => skinAt([mclX() * 0.92, icsY(5), 0.08], FRONT),
				land: "Sela iga 5 linea midklavikula kiri; normal teraba ≤2–3 cm (satu jari).", tips: "Bergeser ke lateral-bawah pada kardiomegali/dilatasi LV; kuat-angkat (heaving) pada hipertrofi LV; tidak teraba pada obesitas, efusi perikard, PPOK." },
			{ id: "erb", label: "Titik Erb", pin: "3", color: "#7c3aed", view: "depan", side: "l", glow: ["Third rib"], at: () => skinAt([0.03, icsY(3), 0.1], FRONT),
				land: "Sela iga 3 tepi sternum kiri.", tips: "Bising regurgitasi aorta dan murmur tertentu paling jelas di sini; titik auskultasi lengkap ada di mode Auskultasi." },
			{ id: "jvp", label: "JVP (v. jugularis interna)", pin: "4", color: "#2563eb", view: "kanan", side: R, glow: ["Internal jugular vein", "Sternocleidomastoid muscle"], at: () => skinAt(C("Lesser supraclavicular fossa", R, [-0.05, 1.429, 0.036]), [-0.4, 0.2, 0.9]),
				land: "Denyut v. jugularis interna di antara kedua kaput SKM / di belakang SKM; pasien berbaring 45°, kepala menoleh sedikit ke kiri.", tips: "Ukur tinggi vertikal dari angulus sterni: normal ≤3–4 cm (CVP ≈ JVP + 5 cm). Meningkat pada gagal jantung kanan, tamponade, PE masif; uji refluks hepatojugular." },
			{ id: "lungb", label: "Batas bawah paru", pin: "5", color: "#0ea5e9", view: "kanan", side: R, glow: ["Inferior lobe of right lung", "Diaphragm"], at: () => skinAt([-0.14, icsY(8), 0.0], RSIDE),
				land: "Depan: ICS 6 linea midklavikula; samping: ICS 8 linea aksilaris media; belakang: setinggi T10 (ICS 10) linea skapularis.", tips: "Ekskursi diafragma normal 3–5 cm (perkusi saat inspirasi dan ekspirasi dalam); batas naik pada efusi pleura, paralisis diafragma, hepatomegali." },
			{ id: "apexl", label: "Apeks paru", pin: "6", color: "#0ea5e9", view: "depan", side: R, glow: ["Superior lobe of right lung"], at: () => skinAt(C("Greater supraclavicular fossa", R, [-0.078, 1.45, 0.006]), [0, 0.3, 1]),
				land: "2–3 cm di atas sepertiga medial klavikula.", tips: "Perkusi Krönig; lokasi tumor Pancoast dan TB reaktivasi; pneumotoraks pada pemasangan CVC." },
		] },
		{ name: "Perut", sites: [
			{ id: "murphy", label: "Titik Murphy (kandung empedu)", pin: "A", color: "#16a34a", view: "depan", side: R, glow: ["Gallbladder", "Liver"], at: () => { const g = C("Gallbladder", undefined, [-0.046, 1.137, 0.056]); return skinAt([g[0] - 0.01, g[1] - 0.01, g[2]], FRONT); },
				land: "Perpotongan arkus kosta kanan dengan linea midklavikula (ujung kartilago kosta IX).", steps: ["Tekan titik Murphy dengan ujung jari", "Minta pasien menarik napas dalam", "Napas tertahan karena nyeri = tanda Murphy positif (kolesistitis)"], tips: "Sonographic Murphy: nyeri maksimal saat probe USG menekan kandung empedu." },
			{ id: "mcb", label: "Titik McBurney (apendiks)", pin: "B", color: "#dc2626", view: "depan", side: R, glow: ["Vermiform appendix", "Ascending colon"], at: () => { const u = C("Umbilicus", R, [-0.008, 1.017, 0.114]); const asis = ext(O("Hip bone", R), 0, false) ?? [-0.14, 0.95, 0.06]; const p = lerp([asis[0] + 0.01, 0.955, 0.08], u, 1 / 3); return skinAt(p, FRONT); },
				land: "Sepertiga lateral garis yang menghubungkan SIAS kanan dengan umbilikus.", steps: ["Nyeri tekan dan nyeri lepas di titik McBurney", "Rovsing: tekan kiri bawah → nyeri di kanan bawah", "Psoas: ekstensi pinggul kanan nyeri (apendiks retrosekal)", "Obturator: rotasi interna pinggul fleksi nyeri (apendiks pelvis)"], tips: "Skor Alvarado/AIR membantu keputusan; letak apendiks bervariasi (paling sering retrosekal)." },
			{ id: "liver", label: "Tepi & rentang hati", pin: "C", color: "#b45309", view: "depan", side: R, glow: ["Liver"], at: () => skinAt([-mclX(), 1.2, 0.09], FRONT),
				land: "Perkusi linea midklavikula kanan: batas atas (redup) di ICS 5, tepi bawah di arkus kosta; rentang normal 6–12 cm.", steps: ["Palpasi dari fossa iliaka kanan naik ke atas", "Minta pasien bernapas dalam; tepi hati menyentuh ujung jari saat inspirasi"], tips: "Hepatomegali: hepatitis, gagal jantung kanan (pulsatil pada regurgitasi trikuspid), keganasan; scratch test bila perut tegang." },
			{ id: "traube", label: "Ruang Traube (limpa)", pin: "D", color: "#16a34a", view: "depan", side: "l", glow: ["Spleen", "Stomach"], at: () => skinAt([0.075, 1.19, 0.08], FRONT),
				land: "Segitiga timpani di kiri bawah dada: batas atas iga 6, lateral linea aksilaris anterior kiri, bawah arkus kosta.", steps: ["Perkusi saat napas normal: timpani normal", "Redup → curiga splenomegali (atau efusi pleura kiri, lambung penuh)", "Palpasi limpa dari kuadran kanan bawah menuju kiri atas"], tips: "Limpa harus membesar ±2–3× sebelum teraba; klasifikasi Schuffner untuk splenomegali (malaria, talasemia)." },
			{ id: "cva", label: "Sudut kostovertebral (ginjal)", pin: "E", color: "#b45309", view: "belakang", side: R, glow: ["Kidney", "Twelfth rib"], at: () => { const k = C("Kidney", R, [-0.059, 1.094, -0.01]); return skinAt([k[0] - 0.005, k[1], k[2]], BACK); },
				land: "Sudut antara iga 12 dan tepi lateral otot erektor spina.", steps: ["Letakkan telapak tangan di sudut CVA", "Ketuk punggung tangan dengan kepalan lain", "Nyeri = pielonefritis atau batu ginjal/ureter"], tips: "Bandingkan kanan dan kiri." },
			{ id: "bladder", label: "Kandung kemih (suprapubik)", pin: "F", color: "#b45309", view: "depan", glow: ["Urinary bladder"], at: () => skinAt(C("Hypogastric region", R, [-0.035, 0.896, 0.088]), FRONT),
				land: "Di atas simfisis pubis; teraba dan redup bila retensi urin (>150–200 mL pada perkusi).", tips: "Bladder scan sebelum memasang kateter bila tersedia." },
			{ id: "hernia", label: "Anulus inguinalis superfisialis", pin: "G", color: "#7c3aed", view: "depan", side: R, glow: ["Inguinal ligament", "External abdominal oblique muscle"], at: () => { const s = C("Pubic symphysis", undefined, [0, 0.845, 0.043]); return skinAt([s[0] - 0.03, s[1] + 0.015, s[2] + 0.02], FRONT); },
				land: "Di atas dan lateral tuberkulum pubikum.", steps: ["Pria: invaginasi kulit skrotum dengan jari kelingking ke anulus", "Minta batuk/mengedan", "Impuls di ujung jari = indirek; di sisi jari = direk"], tips: "Hernia femoralis menonjol di bawah ligamen inguinale, medial v. femoralis (lebih sering pada wanita, rawan strangulasi)." },
		] },
		{ name: "Leher & kepala", sites: [
			{ id: "thy", label: "Kelenjar tiroid", pin: "T", color: "#7c3aed", view: "depan", glow: ["Thyroid gland", "Cricoid cartilage"], at: () => { const c = C("Cricoid cartilage", undefined, [0, 1.466, 0.011]); return skinAt([0, c[1] - 0.025, c[2] + 0.02], FRONT); },
				land: "Isthmus di depan cincin trakea 2–4, di bawah kartilago krikoid; lobus di kedua sisi trakea.", steps: ["Periksa dari belakang dengan kedua tangan", "Minta pasien menelan — tiroid ikut naik", "Nilai ukuran, konsistensi, nodul, nyeri"], tips: "Massa leher garis tengah yang ikut naik saat menjulurkan lidah = kista duktus tiroglosus." },
			{ id: "virchow", label: "KGB supraklavikula (Virchow)", pin: "V", color: "#16a34a", view: "depan", side: "l", glow: ["Supraclavicular nodes"], at: () => skinAt(C("Greater supraclavicular fossa", "l", [0.078, 1.45, 0.006]), [0, 0.3, 1]),
				land: "Fossa supraklavikula kiri di belakang kaput klavikular SKM.", tips: "Pembesaran (tanda Troisier) mengarah ke keganasan abdomen (lambung); periksa juga KGB leher lain secara sistematis (level I–VI)." },
		] },
	],
};

// ================================================================ 4. NADI & PERDARAHAN
const NADI: SiteMapDef = {
	id: "c:nadi", icon: "❤️", label: "Nadi & titik tekan perdarahan", desc: "Lokasi meraba denyut nadi perifer, titik penekanan arteri untuk menghentikan perdarahan, dan posisi torniket.",
	layers: ["9", "5", "1"], skinOpacity: 0.4,
	groups: [
		{ name: "Nadi perifer", sites: [
			{ id: "temp", label: "A. temporalis superfisialis", pin: "1", color: "#dc2626", view: "kanan", side: R, glow: ["Superficial temporal artery"], at: () => { const t = C("Tympanic membrane", R, [-0.048, 1.578, -0.004]); return skinAt([t[0], t[1] + 0.005, t[2] + 0.025], RSIDE); }, land: "Di depan tragus, di atas arkus zigomatikus.", tips: "Nyeri tekan dan menebal pada arteritis temporal." },
			{ id: "car", label: "A. karotis", pin: "2", color: "#dc2626", view: "depan", side: R, glow: ["Right common carotid artery"], at: () => skinAt(C("Carotid triangle", R, [-0.032, 1.493, 0.033]), [-0.4, 0, 0.9]), land: "Tepi medial SKM setinggi kartilago tiroid.", tips: "Nadi pertama yang diperiksa saat henti jantung (≤10 detik). Jangan raba kedua sisi bersamaan; hindari menekan sinus karotis pada lansia." },
			{ id: "fac", label: "A. fasialis", pin: "3", color: "#dc2626", view: "depan", side: R, glow: ["Facial artery"], at: () => { const m = C("Mandible", undefined, [0, 1.537, 0.043]); return skinAt([-0.045, m[1] - 0.025, m[2] - 0.005], [-0.6, -0.2, 0.7]); }, land: "Tepi bawah mandibula, tepat di depan m. masseter." },
			{ id: "bra", label: "A. brakialis", pin: "4", color: "#dc2626", view: "depan", side: R, glow: ["Brachial artery"], at: () => { const c = C("Cubital fossa", R, [-0.219, 1.125, -0.006]); return skinAt([c[0] + 0.012, c[1] + 0.01, c[2]], FRONT); }, land: "Fossa kubiti, medial tendon biseps; atau sulkus bisipital medial lengan atas.", tips: "Nadi yang diperiksa pada bayi saat RJP; titik stetoskop saat mengukur tekanan darah." },
			{ id: "radp", label: "A. radialis", pin: "5", color: "#dc2626", view: "depan", side: R, glow: ["Radial artery"], at: () => { const w = C("Anterior region of wrist", R, [-0.27, 0.846, 0.036]); return skinAt([w[0] - 0.013, w[1] + 0.01, w[2]], FRONT); }, land: "Sisi radial pergelangan, lateral tendon FCR.", tips: "Hitung 30–60 detik, nilai irama; nadi radial teraba menandakan TD sistolik kira-kira ≥80 mmHg (perkiraan kasar ATLS lama, tidak akurat)." },
			{ id: "fem-p", label: "A. femoralis", pin: "6", color: "#dc2626", view: "depan", side: R, glow: ["Femoral artery"], at: () => { const t = C("Femoral triangle", R, [-0.065, 0.84, 0.065]); return skinAt([t[0], t[1] + 0.025, t[2]], FRONT); }, land: "Titik midinguinal: pertengahan antara SIAS dan simfisis pubis, tepat di bawah lig. inguinale.", tips: "Nadi sentral alternatif saat RJP; lokasi AGD dan akses arteri." },
			{ id: "pop", label: "A. poplitea", pin: "7", color: "#dc2626", view: "belakang", side: R, glow: ["Popliteal artery"], at: () => skinAt(C("Popliteal fossa", R, [-0.081, 0.485, -0.068]), BACK), land: "Dalam di tengah fossa poplitea; lutut fleksi 15–30°, raba dengan kedua tangan.", tips: "Sulit diraba; denyut sangat kuat dan lebar → curigai aneurisma poplitea." },
			{ id: "tp", label: "A. tibialis posterior", pin: "8", color: "#dc2626", view: "kanan", side: R, glow: ["Posterior tibial artery"], at: () => skinAt(C("Medial retromalleolar region", R, [-0.058, 0.083, -0.068]), [0.5, 0, -0.6]), land: "Pertengahan antara maleolus medial dan tendon Achilles.", tips: "Bersama a. dorsalis pedis untuk ABI (normal 0,9–1,3)." },
			{ id: "dp", label: "A. dorsalis pedis", pin: "9", color: "#dc2626", view: "depan", side: R, glow: ["Dorsalis pedis artery", "Extensor hallucis longus"], at: () => skinAt(C("Dorsalis pedis artery", R, [-0.077, 0.068, 0.017]), [0, 0.6, 0.8]), land: "Punggung kaki, lateral tendon ekstensor hallucis longus.", tips: "Tidak teraba pada 5–10% orang normal; bandingkan kedua kaki dan nilai CRT." },
		] },
		{ name: "Titik tekan & torniket", sites: [
			{ id: "tk-sub", label: "Tekan a. subklavia", pin: "T1", color: "#be123c", view: "depan", side: R, glow: ["Right subclavian artery", "First rib"], at: () => skinAt(C("Greater supraclavicular fossa", R, [-0.078, 1.45, 0.006]), [0, 0.5, 0.9]), land: "Tekan dengan ibu jari ke bawah-belakang di fossa supraklavikula ke arah iga I.", tips: "Untuk perdarahan aksila/bahu yang tidak bisa ditorniket (junctional)." },
			{ id: "tk-bra", label: "Tekan a. brakialis", pin: "T2", color: "#be123c", view: "depan", side: R, glow: ["Brachial artery", "Humerus"], at: () => { const a = C("Anterior region of arm", R, [-0.209, 1.22, -0.01]); return skinAt([a[0] + 0.03, a[1], a[2]], [0.6, 0, 0.7]); }, land: "Sisi medial lengan atas, tekan arteri ke humerus.", tips: "Sementara menyiapkan torniket untuk perdarahan lengan bawah/tangan." },
			{ id: "tk-fem", label: "Tekan a. femoralis", pin: "T3", color: "#be123c", view: "depan", side: R, glow: ["Femoral artery", "Hip bone"], at: () => { const t = C("Femoral triangle", R, [-0.065, 0.84, 0.065]); return skinAt([t[0], t[1] + 0.03, t[2]], FRONT); }, land: "Titik midinguinal, tekan kuat dengan tumit tangan atau lutut ke ramus pubis.", tips: "Perdarahan inguinal (junctional) sering tidak bisa ditorniket — tekan langsung dan bebat padat (wound packing)." },
			{ id: "tq-arm", label: "Torniket lengan", pin: "Q1", color: "#111827", view: "depan", side: R, glow: ["Humerus"], at: () => { const a = C("Anterior region of arm", R, [-0.209, 1.22, -0.01]); return skinAt([a[0], a[1] + 0.03, a[2]], [-0.5, 0, 0.8]); }, land: "\"High and tight\": 5–8 cm proksimal dari luka, tidak di atas sendi; bila lokasi tidak jelas pasang setinggi mungkin di lengan atas.", steps: ["Kencangkan sampai perdarahan BERHENTI dan nadi distal hilang", "Catat jam pemasangan di dahi/torniket", "Jangan dilonggarkan sebelum di fasilitas definitif", "Dapat dipertahankan ±2 jam dengan aman"], bahaya: "Torniket yang kurang kencang (hanya menyumbat vena) justru memperberat perdarahan." },
			{ id: "tq-leg", label: "Torniket paha", pin: "Q2", color: "#111827", view: "depan", side: R, glow: ["Femur"], at: () => { const t = C("Anterior region of thigh", R, [-0.093, 0.758, 0.017]); return skinAt([t[0], t[1] + 0.05, t[2]], FRONT); }, land: "Paha, 5–8 cm di atas luka; pada amputasi traumatik pasang setinggi mungkin.", tips: "Paha besar mungkin butuh dua torniket berdampingan." },
		] },
	],
};

// ================================================================ 5. PEMASANGAN ALAT
const ALAT_ST = { H: 165, pid: "-" };
function nexLength(): number {
	const nose = skinAt(C("Nasal septal cartilage", undefined, [0, 1.585, 0.09]), FRONT);
	const ear = C("Lobule of auricle", R, [-0.07, 1.565, 0]);
	const xi = skinAt(C("Xiphoid process", undefined, [0, 1.232, 0.104]), FRONT);
	const d = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
	return (d(nose, ear) + d(ear, xi)) * 100 * (ALAT_ST.H / 172);
}
const ALAT: SiteMapDef = {
	id: "c:alat", icon: "🧷", label: "Pemasangan alat", desc: "Panduan visual memasang NGT (ukur NEX), kateter urin pria dan wanita, pilihan vena untuk infus, serta kedalaman ETT dan ujung CVC.",
	layers: ["9", "8", "1", "5"], skinOpacity: 0.35,
	groups: [
		{ name: "NGT", sites: [
			{ id: "nex-n", label: "N — ujung hidung", pin: "N", color: "#0891b2", view: "kanan", glow: ["Oesophagus", "Stomach", "Nasopharynx"], at: () => skinAt(C("Nasal septal cartilage", undefined, [0, 1.585, 0.09]), FRONT), land: "Mulai dari ujung hidung.", steps: ["Ukur ujung hidung → cuping telinga → prosesus xifoideus (NEX), tandai selang", "Posisi duduk tegak, leher sedikit fleksi saat selang mencapai nasofaring", "Minta pasien menelan (seteguk air) sambil selang didorong", "Konfirmasi: pH aspirat ≤5,5 atau foto toraks (ujung di bawah diafragma kiri)"], bahaya: "Kontraindikasi: fraktur basis kranii (pakai OGT), varises esofagus berat, obstruksi nasofaring. Jangan andalkan uji auskultasi udara saja.", alat: "Dewasa 14–18 Fr; anak sesuai usia." },
			{ id: "nex-e", label: "E — cuping telinga", pin: "E", color: "#0891b2", view: "kanan", side: R, at: () => C("Lobule of auricle", R, [-0.07, 1.565, 0]), land: "Cuping telinga sisi yang sama." },
			{ id: "nex-x", label: "X — prosesus xifoideus", pin: "X", color: "#0891b2", view: "kanan", glow: ["Xiphoid process"], at: () => skinAt(C("Xiphoid process", undefined, [0, 1.232, 0.104]), FRONT), land: "Ujung bawah sternum. Panjang NEX dewasa umumnya 50–60 cm." },
		] },
		{ name: "Kateter urin", sites: [
			{ id: "foley-m", sex: "m", label: "Kateter pria", pin: "♂", color: "#2563eb", view: "kanan", glow: ["Urethra", "Prostate", "Urinary bladder", "Corpus spongiosum of penis"], at: () => skinAt(C("Glans penis", undefined, [0, 0.76, 0.09]), FRONT), land: "Uretra pria ±20 cm dengan dua lengkung; bagian prostatika dan membranosa paling sempit.", alat: "Foley 14–16 Fr (dewasa); gel lidokain 2% 10 mL ke uretra, tunggu 3–5 menit.", steps: ["Teknik aseptik; tarik preputium", "Angkat penis 60–90° untuk meluruskan lengkung uretra", "Masukkan hingga percabangan (Y-port) — urin harus keluar sebelum balon dikembangkan", "Kembangkan balon dengan 10 mL aquades, tarik perlahan", "Kembalikan preputium (cegah parafimosis)"], bahaya: "Jangan memasang bila ada darah di meatus/hematoma perineum pascatrauma panggul (curiga ruptur uretra) — lakukan uretrogram atau pungsi suprapubik. Tahanan di prostat: coba Coudé, jangan dipaksa." },
			{ id: "foley-f", sex: "f", label: "Kateter wanita", pin: "♀", color: "#db2777", view: "depan", glow: ["Urethra", "Urinary bladder"], at: () => skinAt(C("Urogenital region", R, [-0.016, 0.781, 0.047]), FRONT), land: "Meatus uretra wanita di antara klitoris dan introitus vagina; uretra pendek ±4 cm.", alat: "Foley 12–14 Fr.", steps: ["Posisi dorsal rekumben, lutut fleksi-abduksi", "Buka labia dengan tangan non-dominan (tangan itu tidak steril lagi)", "Masukkan 5–7 cm hingga urin keluar, lalu tambah 2–3 cm", "Kembangkan balon"], tips: "Bila kateter masuk ke vagina, biarkan sebagai penanda lalu pakai kateter baru." },
		] },
		{ name: "Infus perifer", sites: [
			{ id: "iv-h2", label: "Punggung tangan", pin: "1", color: "#2563eb", view: "belakang", side: R, glow: ["Dorsal venous network of hand"], at: () => skinAt(C("Dorsum of hand", R, [-0.274, 0.801, 0.031]), BACK), land: "Mulai dari vena paling distal.", alat: "Dewasa 18G (transfusi/resusitasi), 20G (umum), 22G (vena kecil/lansia); anak 22–24G." },
			{ id: "iv-ceph", label: "V. sefalika pergelangan", pin: "2", color: "#2563eb", view: "depan", side: R, glow: ["Cephalic vein"], at: () => { const r = C("Radial foveola", R, [-0.298, 0.845, 0.017]); return skinAt([r[0], r[1] + 0.04, r[2]], [-0.8, 0, 0.5]); }, land: "Sisi radial lengan bawah distal ('intern's vein').", tips: "Lurus dan besar, nyaman untuk pasien. Hindari tepat di pergelangan (n. radialis superfisialis)." },
			{ id: "iv-ac", label: "Fossa kubiti", pin: "3", color: "#2563eb", view: "depan", side: R, glow: ["Median cubital vein", "Basilic vein", "Cephalic vein"], at: () => skinAt(C("Cubital fossa", R, [-0.219, 1.125, -0.006]), FRONT), land: "V. mediana kubiti/basilika/sefalika di lipat siku.", tips: "Untuk resusitasi cepat dan CT kontras (18G); kanula tertekuk saat siku ditekuk." },
			{ id: "iv-gs", label: "V. safena magna", pin: "4", color: "#2563eb", view: "depan", side: R, glow: ["Great saphenous vein"], at: () => { const m = C("Medial malleolus", R, [-0.047, 0.077, -0.042]); return skinAt([m[0], m[1] + 0.005, m[2] + 0.03], [0.4, 0, 0.9]); }, land: "Di depan maleolus medial.", tips: "Pilihan pada bayi dan anak kecil; hindari pada dewasa bila ada pilihan di lengan (risiko flebitis/DVT)." },
		] },
		{ name: "ETT & CVC", sites: [
			{ id: "ett", label: "Kedalaman ETT", pin: "ETT", color: "#0f766e", view: "kanan", glow: ["Trachea", "Right main bronchus", "Left main bronchus", "Thyroid cartilage"], at: () => skinAt(C("Trachea", undefined, [0, 1.408, -0.002]), FRONT), land: "Ujung ETT ideal 2–4 cm di atas karina (setinggi klavikula/T2–T4 pada foto toraks).", alat: "Dewasa: pria 7,5–8,0, wanita 7,0–7,5; kedalaman di gigi ±23 cm (pria) / 21 cm (wanita). Anak: ukuran = usia/4 + 4 (tanpa cuff) atau +3,5 (cuff); kedalaman = 3 × ukuran ETT.", steps: ["Konfirmasi dengan kapnografi gelombang (EtCO2)", "Auskultasi kedua aksila dan epigastrium", "Foto toraks"], bahaya: "Terlalu dalam → bronkus utama KANAN (paru kiri tidak berventilasi)." },
			{ id: "cvc-tip", label: "Ujung CVC", pin: "CVC", color: "#7c3aed", view: "depan", glow: ["Superior vena cava", "Right atrium"], at: () => skinAt(C("Superior vena cava", undefined, [-0.02, 1.34, 0.02]), FRONT), land: "Ujung kateter di VKS bawah / pertemuan VKS–atrium kanan (setinggi karina atau sedikit di bawahnya pada foto toraks).", tips: "Panjang dari kanan IJ ±15 cm, subklavia kanan ±16–18 cm, kiri +3–5 cm." },
		] },
	],
	extra: (c, el) => {
		const g = SM["c:alat"]; if (g.grp !== 0) return;
		const box = el.createDiv("mp-x3-card"); box.createEl("h3", { cls: "mp-x3-name", text: "📏 Panjang NEX dari model" });
		const r = box.createDiv("mp-x3-row"); r.createSpan({ text: "Tinggi badan (cm)" });
		const h = r.createEl("input", { type: "number", cls: "mp-x3-num" }); h.min = "45"; h.max = "210"; h.placeholder = "165"; const pk = pidAktif(c.hub); if (pk !== ALAT_ST.pid) { ALAT_ST.pid = pk; ALAT_ST.H = angkaP(c.hub, "tb") || 165; if (angkaP(c.hub, "tb")) h.value = String(ALAT_ST.H); } else if (ALAT_ST.H !== 165) h.value = String(ALAT_ST.H);
		const out = box.createDiv("mp-x3-big");
		const draw = () => { ALAT_ST.H = Math.max(45, Math.min(210, Number(h.value) || 165)); const L = nexLength(); out.setText(`≈ ${Math.round(L)} cm${h.value ? " (masukkan sampai tanda ini)" : " untuk contoh tinggi 165 cm"}`); c.v.lines = [{ a: skinAt(C("Nasal septal cartilage", undefined, [0, 1.585, 0.09]), FRONT), b: C("Lobule of auricle", R, [-0.07, 1.565, 0]), color: "#0891b2", dash: true }, { a: C("Lobule of auricle", R, [-0.07, 1.565, 0]), b: skinAt(C("Xiphoid process", undefined, [0, 1.232, 0.104]), FRONT), color: "#0891b2", dash: true }]; c.v.requestRender(); };
		h.oninput = draw; draw();
		box.createDiv({ cls: "mp-small mp-muted", text: "Perkiraan dari proporsi model dewasa; selalu ukur langsung pada pasien. Anak: NEX atau rumus berbasis tinggi badan." });
	},
};

// ================================================================ 6. NYERI ALIH
const NY = { sel: "jantung" };
const NYERI: Mode = {
	id: "c:nyeri", cat: "klinis", icon: "⚡", label: "Peta nyeri alih", desc: "Pilih organ: organnya bercahaya di dalam tubuh dan area kulit tempat nyerinya dirasakan diwarnai.",
	layers: ["9"],
	enter(c) { clinEnter("dermatom", c.v, { setLayers: (ls) => c.setLayers(ls), xray: (on) => c.xray(on), redraw: () => c.redraw() }); dermRef(c.v, NY.sel); glowOrgan(c); },
	exit(c) { clinExit(c.v); c.v.setGlow([]); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "⚡ Peta nyeri alih" });
		el.createDiv({ cls: "mp-small mp-muted", text: "Nyeri organ dalam (viseral) dirasakan di kulit dengan segmen saraf yang sama. Ketuk organ di bawah." });
		const ch = el.createDiv("mp-x3-chips");
		for (const r of REFERRED) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (NY.sel === r.id ? " is-on" : ""), text: r.organ.split(" (")[0] }); b.onclick = () => { NY.sel = r.id; dermRef(c.v, r.id); glowOrgan(c); c.v.view(r.view === "p" ? "belakang" : "depan"); c.redraw(); }; }
		const r = REFERRED.find((x) => x.id === NY.sel);
		if (r) { const card = el.createDiv("mp-x3-card"); card.createEl("h3", { cls: "mp-x3-name", text: r.organ }); card.createDiv({ cls: "mp-x3-desc", text: r.note }); card.createDiv({ cls: "mp-small mp-muted", text: `Dermatom: ${r.derm.join(", ")}` }); }
	},
};
function glowOrgan(c: Ctx) {
	const r = REFERRED.find((x) => x.id === NY.sel); const re = r?.organObj;
	const os = re ? objects().filter((o) => re.test(o.base)) : [];
	c.v.setGlow(os, 0xef4444);
}

// ================================================================ 7. DRAINASE LIMFE
interface LRegion { id: string; name: string; nodes: string[]; path: string[]; note: string; view?: "depan" | "belakang" | "kanan" }
const LYMPH: LRegion[] = [
	{ id: "kepala-b", name: "Kulit kepala belakang", nodes: ["Occipital nodes", "Mastoid nodes"], path: ["Superficial lateral cervical nodes", "Inferior deep lateral cervical nodes"], note: "Kutu rambut, tinea kapitis, dan rubella membesarkan KGB oksipital/retroaurikular.", view: "belakang" },
	{ id: "wajah", name: "Wajah & bibir", nodes: ["Submandibular nodes", "Pre-auricular nodes", "Nasolabial node", "Bucinator node", "Mandibular node"], path: ["Jugulodigastric node", "Inferior deep lateral cervical nodes"], note: "Konjungtivitis virus → KGB preaurikular; infeksi gigi dan bibir → submandibular." },
	{ id: "lidah", name: "Ujung lidah & dasar mulut", nodes: ["Submental nodes"], path: ["Submandibular nodes", "Jugulodigastric node"], note: "Karsinoma ujung lidah dapat bermetastasis bilateral." },
	{ id: "tonsil", name: "Tonsil & faring", nodes: ["Jugulodigastric node", "Retropharyngeal nodes"], path: ["Inferior deep lateral cervical nodes"], note: "KGB tonsil (jugulodigastrik) membesar pada tonsilitis; benjolan leher dewasa tanpa nyeri → curigai karsinoma nasofaring/orofaring." },
	{ id: "tiroid", name: "Tiroid & laring", nodes: ["Pretracheal nodes", "Paratracheal cervical nodes", "Thyroid nodes"], path: ["Inferior deep lateral cervical nodes", "Supraclavicular nodes"], note: "Metastasis karsinoma tiroid papiler ke kompartemen sentral (level VI)." },
	{ id: "mammae-l", name: "Payudara (lateral)", nodes: ["Anterior axillary nodes"], path: ["Central axillary nodes", "Apical axillary nodes", "Supraclavicular nodes"], note: "±75% aliran limfe payudara ke aksila; KGB sentinel biasanya di kelompok pektoral." },
	{ id: "mammae-m", name: "Payudara (medial)", nodes: ["Parasternal nodes"], path: ["Brachiocephalic nodes"], note: "Kuadran medial juga mengalir ke KGB parasternal (mamaria interna)." },
	{ id: "lengan", name: "Lengan & tangan", nodes: ["Cubital nodes", "Supratrochlear nodes", "Lateral axillary nodes"], path: ["Central axillary nodes", "Apical axillary nodes"], note: "Infeksi jari manis/kelingking → KGB supratroklear; infeksi tangan lain langsung ke aksila lateral." },
	{ id: "tungkai", name: "Tungkai & kaki", nodes: ["Inferior superficial inguinal nodes", "Superficial popliteal nodes"], path: ["(Proximal deep inguinal node)", "Intermediate external iliac nodes", "Medial common iliac nodes"], note: "Selulitis kaki, filariasis, ulkus kaki diabetik → KGB inguinal; melanoma tungkai." },
	{ id: "genital", name: "Genitalia eksterna & anus bawah", nodes: ["Superomedial superficial inguinal nodes"], path: ["(Proximal deep inguinal node)", "Medial external iliac nodes"], note: "IMS (bubo), kanker vulva/penis/anus. TESTIS tidak ke sini." },
	{ id: "testis", name: "Testis / ovarium", nodes: ["Lateral aortic nodes", "Pre-aortic nodes", "Precaval nodes"], path: ["Intermediate lumbar nodes"], note: "Mengikuti pembuluh gonad ke KGB para-aorta setinggi ginjal (asal embriologi retroperitoneal)." },
	{ id: "lambung", name: "Lambung", nodes: ["Right gastric nodes", "Right gastro-omental nodes", "Splenic nodes", "Superior pancreatic nodes"], path: ["Coeliac nodes", "Supraclavicular nodes"], note: "Metastasis lanjut ke KGB Virchow (supraklavikula kiri)." },
	{ id: "usus", name: "Usus halus & kolon kanan", nodes: ["Juxta-intestinal mesenteric nodes", "Ileocolic nodes", "Right colic nodes"], path: ["Central superior mesenteric nodes", "Pre-aortic nodes"], note: "Limfadenitis mesenterika pada anak menyerupai apendisitis." },
	{ id: "paru", name: "Paru", nodes: ["Intrapulmonary nodes", "Inferior tracheobronchial nodes"], path: ["Superior tracheobronchial nodes", "Paratracheal thoracic nodes", "Supraclavicular nodes"], note: "Limfadenopati hilus: TB primer, sarkoidosis, kanker paru (stadium N)." },
	{ id: "panggul", name: "Organ panggul (kandung kemih, rahim, prostat)", nodes: ["Obturator nodes", "Medial external iliac nodes", "Lateral sacral nodes"], path: ["Medial common iliac nodes", "Lateral aortic nodes"], note: "KGB obturator sering menjadi sentinel kanker serviks dan prostat." },
];
const LY = { sel: "tungkai" };
const LIMFE: Mode = {
	id: "c:limfe", cat: "klinis", icon: "🟢", label: "Peta drainase limfe", desc: "Pilih daerah tubuh untuk melihat KGB regional (hijau terang) dan jalur aliran berikutnya hingga duktus torasikus.",
	layers: ["6", "1"],
	enter(c) { c.setLayers(["6", "1", "9"]); c.v.setOpacity("9", 0.18); showLy(c); },
	exit(c) { c.v.setGlow([]); c.v.select(null); c.v.setOpacity("9", 1); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🟢 Peta drainase limfe" });
		el.createDiv({ cls: "mp-small mp-muted", text: "Ketuk daerah asal infeksi/tumor. Ketuk KGB di model untuk melihat daerah yang dialirkannya." });
		const ch = el.createDiv("mp-x3-chips");
		for (const r of LYMPH) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (LY.sel === r.id ? " is-on" : ""), text: r.name }); b.onclick = () => { LY.sel = r.id; showLy(c); c.redraw(); }; }
		const r = LYMPH.find((x) => x.id === LY.sel);
		if (r) {
			const card = el.createDiv("mp-x3-card"); card.createEl("h3", { cls: "mp-x3-name", text: r.name });
			const ol = card.createEl("ol", { cls: "mp-x3-steps" });
			ol.createEl("li", { text: "KGB regional: " + r.nodes.map((n) => aid(n)?.id ?? n).join(", ") });
			r.path.forEach((p) => ol.createEl("li", { text: aid(p)?.id ?? p }));
			ol.createEl("li", { text: "Duktus torasikus (kiri) / duktus limfatikus kanan → sudut vena (v. jugularis interna + subklavia)" });
			card.createDiv({ cls: "mp-x3-klinis" }).setText("🩺 " + r.note);
		}
	},
	pick(c, o) { if (o && o.sys === "6") c.select(o, false); },
};
function showLy(c: Ctx) {
	const r = LYMPH.find((x) => x.id === LY.sel); if (!r) return;
	const nodes = findAll(objects(), r.nodes); const path = findAll(objects(), r.path);
	c.v.show([...nodes, ...path]); c.v.select(null, path.map((o) => o.i)); c.v.setGlow(nodes, 0x22c55e);
	if (nodes.length) c.v.focus([...nodes, ...path]);
}

// ================================================================ 8. TRAUMA TEMBUS
const TR = { hits: [] as { o: AObj; d: number }[], zones: true };
const VITAL = /(aorta|vena cava|carotid|jugular|subclavian|heart|ventricle|atrium|pulmonary trunk|femoral artery|femoral vein|iliac artery|liver|spleen|kidney|trachea|oesophagus|spinal|brachial artery|popliteal artery|axillary artery|coeliac|mesenteric)/i;
function zoneOverlay(sysId: string, arr: Float32Array) {
	if (sysId !== "9" || !TR.zones) return;
	const g = sysGeo("9").pos;
	const cric = C("Cricoid cartilage", undefined, [0, 1.466, 0.011])[1], cl = C("Clavicle", "r", [-0.083, 1.407, 0])[1] + 0.01, mand = 1.515, base = 1.56;
	const mcl = mclX(), cm = 1.2;
	for (let v = 0, n = g.length / 3; v < n; v++) {
		const x = g[v * 3], y = g[v * 3 + 1], z = g[v * 3 + 2];
		let col: [number, number, number] | null = null;
		if (Math.abs(x) < 0.075 && z > -0.06 && y > cl - 0.01 && y < base) col = y < cric ? [0.95, 0.3, 0.3] : y < mand ? [0.98, 0.65, 0.2] : [0.95, 0.85, 0.25];
		else if (z > 0.02 && Math.abs(x) < mcl && y > cm && y < cl - 0.01) col = [0.85, 0.2, 0.45];
		else if (y > 1.13 && y <= cm && Math.abs(x) < 0.17) col = [0.55, 0.35, 0.85];
		if (col) { arr[v * 3] = arr[v * 3] * 0.45 + col[0] * 0.55; arr[v * 3 + 1] = arr[v * 3 + 1] * 0.45 + col[1] * 0.55; arr[v * 3 + 2] = arr[v * 3 + 2] * 0.45 + col[2] * 0.55; }
	}
}
const TRAUMA: Mode = {
	id: "c:trauma", cat: "klinis", icon: "🗡️", label: "Trauma tembus", desc: "Ketuk lokasi luka tusuk/tembak: semua struktur yang dilalui sepanjang arah pandang ditampilkan berurutan dari kulit ke dalam. Zona leher I–III, cardiac box, dan zona torakoabdominal diwarnai.",
	layers: ["9", "1", "5", "8", "7", "4"],
	enter(c) { c.setLayers(["9", "1", "5", "8", "7", "4"]); c.v.overlay = zoneOverlay; c.v.recolor(); c.v.view("depan"); c.hint("Ketuk lokasi luka. Putar model agar arah tusukan sesuai arah pandang."); },
	exit(c) { c.v.overlay = null; c.v.recolor(); c.v.lines = []; c.v.pins = []; c.v.setGlow([]); TR.hits = []; c.hint(null); },
	pick(c, _o, ev) {
		const hs = c.v.raycastAll(ev.x, ev.y); if (!hs.length) return;
		const seen = new Set<string>(); TR.hits = [];
		for (const h of hs) { if (seen.has(h.o.base)) continue; seen.add(h.o.base); TR.hits.push({ o: h.o, d: (h.d - hs[0].d) * 100 * (170 / 172) }); }
		const a = hs[0].p, b = hs[hs.length - 1].p;
		c.v.lines = [{ a, b, color: "#ef4444", text: `${((hs[hs.length - 1].d - hs[0].d) * 100).toFixed(0)} cm` }];
		c.v.pins = [{ c: a, text: "Masuk", color: "#ef4444", big: true }, { c: b, text: "Tembus", color: "#7f1d1d" }];
		c.v.setGlow(TR.hits.filter((h) => h.o.sys !== "9").map((h) => h.o).slice(0, 25), 0xef4444);
		c.redraw();
	},
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🗡️ Trauma tembus" });
		const tg = el.createDiv("mp-x3-row"); const lb = tg.createEl("label", { cls: "mp-x3-check" }); const cb = lb.createEl("input", { type: "checkbox" }); cb.checked = TR.zones; lb.appendText(" Tampilkan zona trauma");
		cb.onchange = () => { TR.zones = cb.checked; c.v.recolor(); };
		const lg = el.createDiv("mp-x3-legend");
		for (const [col, t] of [["#f24d4d", "Leher zona I (klavikula–krikoid)"], ["#faa633", "Leher zona II (krikoid–angulus mandibula)"], ["#f2d940", "Leher zona III (angulus mandibula–basis kranii)"], ["#d93373", "Cardiac box"], ["#8c59d9", "Zona torakoabdominal"]]) { const r = lg.createDiv("mp-x3-lg"); r.createSpan({ cls: "mp-x3-sw" }).style.background = col; r.createSpan({ text: t }); }
		if (!TR.hits.length) { el.createDiv({ cls: "mp-x3-empty", text: "Ketuk kulit di lokasi luka." }); }
		else {
			const card = el.createDiv("mp-x3-card"); card.createEl("h3", { cls: "mp-x3-name", text: `Struktur yang mungkin terkena (${TR.hits.length})` });
			const ol = card.createEl("ol", { cls: "mp-x3-hits" });
			for (const h of TR.hits.slice(0, 40)) { const li = ol.createEl("li", { cls: VITAL.test(h.o.base) ? "is-vital" : "" }); li.createSpan({ text: nameOf(h.o) }); li.createSpan({ cls: "mp-x3-depth", text: `${h.d.toFixed(1)} cm` }); li.onclick = () => c.select(h.o, true); }
			card.createDiv({ cls: "mp-small mp-muted", text: "Merah = struktur vital. Kedalaman dihitung dari titik masuk sepanjang garis lurus — lintasan nyata dapat berbelok." });
		}
		const k = el.createDiv("mp-x3-klinis"); k.createDiv({ cls: "mp-x3-kh", text: "🩺 Prinsip" });
		k.createDiv({ text: "Luka leher yang menembus platysma → evaluasi (CTA bila stabil; hard signs: perdarahan aktif, hematoma meluas, bruit/thrill, syok, udara dari luka → operasi). Luka di cardiac box → curigai tamponade (eFAST). Zona torakoabdominal → dapat mengenai rongga dada dan perut sekaligus (diafragma). Jangan mencabut benda yang masih tertancap." });
	},
};

// ================================================================ 9. FRAKTUR
interface Frak { id: string; name: string; bone: string; side?: "l" | "r"; lvl: number; mek: string; klas: string; tanda: string; terapi: string; komp: string; img?: string; layers?: string[] }
const FRAKS: Frak[] = [
	{ id: "colles", name: "Colles (radius distal)", bone: "Radius", side: "r", lvl: 0.05, mek: "Jatuh bertumpu tangan terulur, pergelangan ekstensi; tersering pada wanita lansia osteoporosis.", klas: "Fragmen distal bergeser dan miring ke DORSAL (deformitas dinner fork), sering dengan fraktur stiloid ulna. Frykman/AO.", tanda: "Nyeri, bengkak, deformitas garpu makan, gerak terbatas.", terapi: "Reduksi tertutup (hematoma block) + gips/backslab sirkular di bawah siku 4–6 minggu; operasi bila tidak stabil/intraartikular.", komp: "Malunion, CTS akut, ruptur tendon EPL, CRPS.", img: "colles" },
	{ id: "smith", name: "Smith (radius distal terbalik)", bone: "Radius", side: "r", lvl: 0.05, mek: "Jatuh dengan pergelangan fleksi atau pukulan ke punggung tangan.", klas: "Fragmen distal bergeser ke VOLAR (garden spade).", tanda: "Deformitas sekop.", terapi: "Sering tidak stabil → plat volar.", komp: "Malunion, cedera n. medianus." },
	{ id: "supra", name: "Suprakondiler humerus (anak)", bone: "Humerus", side: "r", lvl: 0.08, mek: "Jatuh bertumpu tangan terulur pada anak 5–7 tahun (tipe ekstensi, 95%).", klas: "Gartland I (tidak bergeser), II (bergeser, korteks posterior utuh), III (bergeser total).", tanda: "Siku bengkak berbentuk S; periksa nadi radial, n. medianus (tanda OK), radialis, ulnaris.", terapi: "I: gips di atas siku 90°; II–III: reduksi + pinning K-wire. Nadi tidak teraba dan tangan pucat → reduksi segera.", komp: "Cedera a. brakialis, sindrom kompartemen (kontraktur Volkmann), cubitus varus.", img: "suprakondiler" },
	{ id: "klavikula", name: "Klavikula", bone: "Clavicle", side: "r", lvl: 0.5, mek: "Jatuh menimpa bahu atau tangan; neonatus saat distosia bahu.", klas: "Allman: sepertiga tengah (80%), lateral, medial.", tanda: "Benjolan/step di klavikula, bahu turun ke depan, nyeri saat mengangkat lengan.", terapi: "Arm sling 2–4 minggu (figure-of-eight tidak lebih baik); operasi bila sangat bergeser/terbuka/ancaman kulit.", komp: "Non-union, cedera pembuluh subklavia/pleksus brakialis (jarang).", img: "klavikula" },
	{ id: "skafoid", name: "Skafoid", bone: "Scaphoid bone", side: "r", lvl: 0.5, mek: "Jatuh bertumpu tangan terulur pada dewasa muda.", klas: "Pinggang (tersering), kutub proksimal, kutub distal.", tanda: "Nyeri tekan snuffbox anatomis dan tuberkel skafoid; foto awal sering normal.", terapi: "Curiga klinis → thumb spica 10–14 hari lalu foto ulang/MRI; fraktur tidak bergeser 6–12 minggu gips.", komp: "Non-union dan nekrosis avaskular fragmen proksimal (suplai darah retrograd)." },
	{ id: "boxer", name: "Boxer (kolum metakarpal V)", bone: "Fifth metacarpal bone", side: "r", lvl: 0.75, mek: "Meninju benda keras.", klas: "Angulasi kolum ke volar.", tanda: "Buku jari kelingking hilang/turun; periksa malrotasi dan luka gigitan (fight bite).", terapi: "Buddy taping/ulnar gutter splint; angulasi besar atau malrotasi → reduksi/operasi.", komp: "Malrotasi jari, infeksi sendi bila luka gigitan." },
	{ id: "kolhum", name: "Kolum bedah humerus", bone: "Humerus", side: "r", lvl: 0.86, mek: "Jatuh pada lansia osteoporosis.", klas: "Neer (jumlah fragmen bergeser).", tanda: "Memar luas lengan atas; periksa sensasi badge area (n. aksilaris).", terapi: "Sebagian besar konservatif dengan sling dan mobilisasi dini; operasi bila bergeser berat.", komp: "Cedera n. aksilaris, kaku bahu, nekrosis avaskular kaput." },
	{ id: "kolfem", name: "Kolum femur", bone: "Femur", side: "r", lvl: 0.9, mek: "Jatuh ringan pada lansia osteoporosis.", klas: "Intrakapsular (Garden I–IV) vs ekstrakapsular (intertrokanter).", tanda: "Tungkai MEMENDEK dan ROTASI EKSTERNA, tidak bisa berjalan.", terapi: "Operasi dalam 24–48 jam (fiksasi atau artroplasti); analgesia blok n. femoralis/fascia iliaka di IGD.", komp: "Nekrosis avaskular kaput (a. sirkumfleksa femoris medialis), non-union, emboli, delirium, mortalitas tinggi pada lansia.", img: "kolum-femur" },
	{ id: "tibia", name: "Batang tibia", bone: "Tibia", side: "r", lvl: 0.45, mek: "Trauma berenergi tinggi (kecelakaan lalu lintas) atau terpuntir.", klas: "Tertutup/terbuka (Gustilo-Anderson I–IIIC).", tanda: "Deformitas, sering terbuka karena tulang dekat kulit.", terapi: "Bidai panjang; terbuka → antibiotik ≤1 jam, debridemen; fiksasi intramedula.", komp: "SINDROM KOMPARTEMEN (nyeri saat peregangan pasif), infeksi, non-union." },
	{ id: "weber", name: "Maleolus lateral (Weber)", bone: "Fibula", side: "r", lvl: 0.04, mek: "Keseleo rotasi/inversi pergelangan kaki.", klas: "Weber A (di bawah sindesmosis, stabil), B (setinggi), C (di atas — sindesmosis robek, tidak stabil).", tanda: "Aturan Ottawa: nyeri tekan tepi posterior/ujung maleolus atau tidak bisa menapak 4 langkah → foto.", terapi: "A: boot/gips singkat; B: tergantung stabilitas mortis; C: operasi.", komp: "Artritis pascatrauma, instabilitas." },
	{ id: "mt5", name: "Basis metatarsal V", bone: "Fifth metatarsal bone", side: "r", lvl: 0.1, mek: "Inversi kaki (tarikan m. peroneus brevis) atau stres berulang.", klas: "Zona 1 avulsi; zona 2 Jones (metafisis-diafisis); zona 3 stres.", tanda: "Nyeri tekan basis metatarsal V (aturan Ottawa kaki).", terapi: "Avulsi: sepatu keras/boot; Jones: non-weight-bearing gips 6–8 minggu atau operasi pada atlet.", komp: "Non-union (terutama Jones)." },
	{ id: "vert", name: "Kompresi vertebra torakolumbal", bone: "Vertebra L1", lvl: 0.5, mek: "Osteoporosis (batuk/membungkuk) atau jatuh terduduk/dari ketinggian.", klas: "Kompresi (kolom anterior), burst (anterior + tengah), fraktur-dislokasi (TLICS).", tanda: "Nyeri punggung lokal; periksa neurologis (konus medularis/kauda ekuina).", terapi: "Osteoporotik stabil: analgesia, mobilisasi, terapi osteoporosis; burst tidak stabil/defisit → operasi.", komp: "Kifosis, nyeri kronik, cedera medula/kauda ekuina.", layers: ["1", "3"] },
];
const FR = { sel: "colles" };
function fracOverlay(f: Frak) {
	const o = O(f.bone, f.side); if (!o) return null;
	const lo = ext(o, 1, false), hi = ext(o, 1, true); if (!lo || !hi) return null;
	const y = lo[1] + (hi[1] - lo[1]) * f.lvl; const w = Math.max(0.004, (hi[1] - lo[1]) * 0.035);
	return (sysId: string, arr: Float32Array, objs: AObj[]) => {
		if (sysId !== o.sys) return; const g = sysGeo(sysId).pos;
		const ob = objs.find((x) => x.i === o.i); if (!ob) return;
		for (let v = ob.v0; v < ob.v0 + ob.vn; v++) { const d = Math.abs(g[v * 3 + 1] - y); if (d < w) { const k = 1 - d / w; arr[v * 3] = arr[v * 3] * (1 - k) + 0.95 * k; arr[v * 3 + 1] = arr[v * 3 + 1] * (1 - k) + 0.08 * k; arr[v * 3 + 2] = arr[v * 3 + 2] * (1 - k) + 0.1 * k; } }
	};
}
const FRAKTUR: Mode = {
	id: "c:fraktur", cat: "klinis", icon: "🦴", label: "Fraktur", desc: "Fraktur yang sering ditemui: lokasi garis patah pada tulang 3D, mekanisme, klasifikasi, tanda klinis, bidai/gips, komplikasi, dan contoh foto rontgen asli.",
	layers: ["1"],
	enter(c) { showFrak(c); },
	exit(c) { c.v.overlay = null; c.v.recolor(); c.v.setGlow([]); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🦴 Fraktur" });
		const ch = el.createDiv("mp-x3-chips");
		for (const f of FRAKS) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (FR.sel === f.id ? " is-on" : ""), text: f.name }); b.onclick = () => { FR.sel = f.id; showFrak(c); c.redraw(); }; }
		const f = FRAKS.find((x) => x.id === FR.sel); if (!f) return;
		const card = el.createDiv("mp-x3-card"); card.createEl("h3", { cls: "mp-x3-name", text: f.name });
		const fl = card.createDiv("mp-x3-fields");
		for (const [k, v] of [["⚙️ Mekanisme", f.mek], ["🏷️ Klasifikasi", f.klas], ["🔎 Tanda klinis", f.tanda], ["🩹 Penanganan", f.terapi], ["⚠️ Komplikasi", f.komp]]) { const r = fl.createDiv("mp-x3-field"); r.createDiv({ cls: "mp-x3-fk", text: k }); r.createDiv({ cls: "mp-x3-fv", text: v }); }
		if (f.img) imgThumbs(card, [f.img]);
	},
};
function showFrak(c: Ctx) {
	const f = FRAKS.find((x) => x.id === FR.sel); if (!f) return;
	c.setLayers(f.layers ?? ["1"]);
	const o = O(f.bone, f.side); c.v.overlay = fracOverlay(f); c.v.recolor();
	if (o) { c.v.select(null); c.v.setGlow([]); c.v.focus([o]); }
}

// ================================================================ 10. ROM SENDI
interface Motion { id: string; name: string; axis: V3; min: number; max: number; norm: string }
interface Joint { id: string; name: string; pivot: () => V3; distal: (o: AObj) => boolean; motions: Motion[] }
const HAND = /^(Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum) bone$|metacarpal bone$|phalanx of .* finger of hand$/;
const FOOT = /^(Talus|Calcaneus|Navicular bone|Cuboid bone|.* cuneiform bone|Sesamoid bones of foot)$|metatarsal bone$|phalanx of .* finger of foot$/;
const side = (o: AObj) => o.side === "r";
const JOINTS: Joint[] = [
	{ id: "bahu", name: "Bahu (glenohumeral)", pivot: () => C("Articular capsule of glenohumeral joint", R, [-0.17, 1.37, -0.03]), distal: (o) => side(o) && (o.base === "Humerus" || o.base === "Radius" || o.base === "Ulna" || HAND.test(o.base)),
		motions: [{ id: "fl", name: "Fleksi (ke depan)", axis: [-1, 0, 0], min: -50, max: 180, norm: "Fleksi 0–180°, ekstensi 0–50°" }, { id: "ab", name: "Abduksi (ke samping)", axis: [0, 0, -1], min: -30, max: 180, norm: "Abduksi 0–180° (>90° butuh rotasi skapula), adduksi 0–30°" }] },
	{ id: "siku", name: "Siku", pivot: () => C("Articular capsule of elbow joint", R, [-0.21, 1.1, -0.02]), distal: (o) => side(o) && (o.base === "Radius" || o.base === "Ulna" || HAND.test(o.base)),
		motions: [{ id: "fl", name: "Fleksi", axis: [-1, 0, 0], min: 0, max: 150, norm: "Fleksi 0–150°, ekstensi 0° (hiperekstensi ≤10° normal pada sebagian orang)" }] },
	{ id: "wrist", name: "Pergelangan tangan", pivot: () => C("Articular capsule of radiocarpal joint", R, [-0.27, 0.84, 0.01]), distal: (o) => side(o) && HAND.test(o.base),
		motions: [{ id: "fl", name: "Fleksi palmar / ekstensi", axis: [-1, 0, 0], min: -70, max: 80, norm: "Fleksi 0–80°, ekstensi 0–70°" }, { id: "dev", name: "Deviasi radial / ulnar", axis: [0, 0, -1], min: -30, max: 20, norm: "Radial 0–20°, ulnar 0–30°" }] },
	{ id: "panggul", name: "Panggul", pivot: () => C("Articular capsule of hip joint", R, [-0.09, 0.88, 0]), distal: (o) => side(o) && (["Femur", "Patella", "Tibia", "Fibula"].includes(o.base) || FOOT.test(o.base)),
		motions: [{ id: "fl", name: "Fleksi / ekstensi", axis: [-1, 0, 0], min: -30, max: 120, norm: "Fleksi 0–120° (lutut fleksi), ekstensi 0–30°" }, { id: "ab", name: "Abduksi / adduksi", axis: [0, 0, -1], min: -30, max: 45, norm: "Abduksi 0–45°, adduksi 0–30°" }] },
	{ id: "lutut", name: "Lutut", pivot: () => C("Articular capsule of knee joint", R, [-0.08, 0.46, -0.02]), distal: (o) => side(o) && (["Tibia", "Fibula"].includes(o.base) || FOOT.test(o.base)),
		motions: [{ id: "fl", name: "Fleksi", axis: [1, 0, 0], min: 0, max: 135, norm: "Fleksi 0–135°, ekstensi 0° (hiperekstensi ≤10°)" }] },
	{ id: "ankle", name: "Pergelangan kaki", pivot: () => C("Talus", R, [-0.075, 0.07, -0.03]), distal: (o) => side(o) && FOOT.test(o.base),
		motions: [{ id: "df", name: "Dorsofleksi / plantar fleksi", axis: [-1, 0, 0], min: -50, max: 20, norm: "Dorsofleksi 0–20°, plantar fleksi 0–50°" }] },
];
const RM = { j: "siku", m: "fl", a: 0, anim: false, otot: false, sgn: 0 };
let RIG: THREE.Mesh | null = null;
function rigJoint(c: Ctx) {
	c.v.unrigAll(); RIG = null; c.v.setPose(null);
	const j = JOINTS.find((x) => x.id === RM.j); if (!j) return;
	if (RM.otot) { c.setLayers(["1", "4"]); RM.sgn = 0; applyRom(c); return; }
	const os = objects().filter((o) => o.sys === "1" && j.distal(o));
	RIG = c.v.rig(os);
	applyRom(c);
}
/** 5.8: warnai agonis (hijau) & antagonis (merah) sesuai arah gerak. */
function romColor(c: Ctx) {
	const sg = RM.a >= 0 ? 1 : -1; if (sg === RM.sgn) return; RM.sgn = sg;
	const mm = romMuscles(RM.j, RM.m, RM.a || 1);
	if (!mm) { c.v.overlay = null; c.v.recolor(); return; }
	const ag = new Set(mm.ag.map((o) => o.i)), an = new Set(mm.an.map((o) => o.i));
	c.v.overlay = (id, arr, objs) => { if (id !== "4") return; for (const o of objs) { const g = ag.has(o.i), b = an.has(o.i); if (!g && !b) continue; for (let v = o.v0; v < o.v0 + o.vn; v++) { if (g) { arr[v * 3] = 0.05; arr[v * 3 + 1] = 0.55; arr[v * 3 + 2] = 0.12; } else { arr[v * 3] = 0.75; arr[v * 3 + 1] = 0.06; arr[v * 3 + 2] = 0.06; } } } };
	c.v.recolor();
	const ul = document.querySelector<HTMLElement>(".mp-58-romm"); if (ul) fillRomList(ul);
}
function fillRomList(el: HTMLElement) {
	el.empty(); const mm = romMuscles(RM.j, RM.m, RM.a || 1); if (!mm) { el.createDiv({ cls: "mp-small mp-muted", text: "Data otot penggerak belum tersedia untuk gerak ini." }); return; }
	const one = (title: string, os: AObj[], cls: string) => { el.createDiv({ cls: "mp-58-sec", text: title }); const seen = new Set<string>(); const l = el.createDiv("mp-58-olist"); for (const o of os) { const n = nameOf(o.base); if (seen.has(n)) continue; seen.add(n); const b = l.createEl("button", { cls: "mp-58-oi " + cls, text: n }); const v = innerv(o); if (v) b.createSpan({ cls: "mp-58-inv", text: " · " + v }); } };
	one(`Agonis — ${mm.agT} (hijau)`, mm.ag, "is-green"); one(`Antagonis — ${mm.anT} (merah)`, mm.an, "is-red");
}
function applyRom(c: Ctx) {
	const j = JOINTS.find((x) => x.id === RM.j); const m = j?.motions.find((x) => x.id === RM.m) ?? j?.motions[0];
	if (!j || !m) return;
	if (RM.otot) {
		const f = romPose(RM.j, m.id, RM.a);
		if (f) { if (c.v.posed) c.v.refreshPose(f); else c.v.setPose(f); }
		romColor(c); c.v.requestRender(); return;
	}
	if (!RIG) return;
	Atlas3D.pivotRotate(RIG, new THREE.Vector3(...j.pivot()), new THREE.Vector3(...m.axis), THREE.MathUtils.degToRad(RM.a));
	c.v.requestRender();
}
const ROM: Mode = {
	id: "c:rom", cat: "klinis", icon: "🦵", label: "ROM sendi (goniometri)", desc: "Gerakkan sendi dengan penggeser dan bandingkan sudutnya dengan rentang gerak normal untuk pemeriksaan muskuloskeletal dan rehabilitasi.",
	layers: ["1"],
	enter(c) { c.setLayers(["1"]); rigJoint(c); c.v.view("kanan"); },
	exit(c) { c.v.unrigAll(); RIG = null; c.v.onFrame = null; RM.anim = false; c.v.setPose(null); if (RM.otot) { c.v.overlay = null; c.v.recolor(); } RM.sgn = 0; },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🦵 ROM sendi" });
		const ch = el.createDiv("mp-x3-chips");
		for (const j of JOINTS) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (RM.j === j.id ? " is-on" : ""), text: j.name }); b.onclick = () => { RM.j = j.id; RM.m = j.motions[0].id; RM.a = 0; rigJoint(c); const pv = j.pivot(); c.v.setCam({ t: pv, p: [pv[0] - 0.9, pv[1] + 0.1, pv[2] + 0.3] }); c.redraw(); }; }
		const j = JOINTS.find((x) => x.id === RM.j)!; const m = j.motions.find((x) => x.id === RM.m) ?? j.motions[0];
		if (j.motions.length > 1) { const t = el.createDiv("mp-x3-tabs"); for (const mm of j.motions) { const b = t.createEl("button", { cls: "mp-x3-tab" + (mm.id === m.id ? " is-on" : ""), text: mm.name }); b.onclick = () => { RM.m = mm.id; RM.a = 0; applyRom(c); c.redraw(); }; } }
		const big = el.createDiv("mp-x3-big"); const setBig = () => big.setText(`${Math.round(RM.a)}°  ·  ${m.name}`); setBig();
		const r = el.createEl("input", { type: "range", cls: "mp-x3-range", attr: { min: String(m.min), max: String(m.max), step: "1" } }); r.value = String(RM.a);
		r.oninput = () => { RM.a = Number(r.value); applyRom(c); setBig(); };
		const bar = el.createDiv("mp-x3-rombar"); const span = m.max - m.min;
		const z = bar.createDiv("mp-x3-romzero"); z.style.left = `${((0 - m.min) / span) * 100}%`;
		el.createDiv({ cls: "mp-small", text: `Normal: ${m.norm}` });
		const row = el.createDiv("mp-x3-row");
		const pl = row.createEl("button", { cls: "mp-btn mp-btn-sm", text: RM.anim ? "⏸ Berhenti" : "▶ Animasikan" });
		pl.onclick = () => {
			RM.anim = !RM.anim;
			if (RM.anim) { const t0 = performance.now(); c.v.onFrame = (t) => { const k = (Math.sin((t - t0) / 900) + 1) / 2; RM.a = m.min + (m.max - m.min) * k; applyRom(c); setBig(); r.value = String(RM.a); }; }
			else c.v.onFrame = null;
			pl.setText(RM.anim ? "⏸ Berhenti" : "▶ Animasikan");
		};
		const rs = row.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Posisi netral" }); rs.onclick = () => { RM.a = 0; r.value = "0"; applyRom(c); setBig(); };
		const ot = el.createEl("button", { cls: "mp-btn mp-btn-sm " + (RM.otot ? "mp-btn-primary" : "mp-btn-ghost"), text: RM.otot ? "💪 Otot penggerak: AKTIF (otot & kulit ikut bergerak)" : "💪 Tampilkan otot penggerak (agonis/antagonis)" });
		ot.onclick = () => { RM.otot = !RM.otot; if (!RM.otot) { c.v.overlay = null; c.v.recolor(); c.setLayers(["1"]); } rigJoint(c); c.redraw(); };
		if (RM.otot) fillRomList(el.createDiv("mp-58-romm"));
		el.createDiv({ cls: "mp-small mp-muted", text: "Pengukuran klinis memakai goniometer: poros di pusat sendi, lengan tetap sejajar segmen proksimal, lengan bergerak sejajar segmen distal. Catat ROM aktif dan pasif; bandingkan dengan sisi sehat." });
	},
};

// ================================================================ 11. JALUR SARAF & PEMBULUH
const NERVE_SET: Record<string, string[]> = {
	"Sciatic nerve": ["Sciatic nerve", "Tibial nerve", "Common fibular nerve", "Deep fibular nerve", "Superficial fibular nerve", "Medial plantar nerve", "Lateral plantar nerve", "Sural nerve", "Medial sural cutaneous nerve"],
	"Femoral nerve": ["Femoral nerve", "Saphenous nerve", "Anterior cutaneous branches of femoral nerve", "Infrapatellar branch of saphenous nerve", "Medial crural cutaneous branches of saphenous nerve"],
	"Tibial nerve": ["Tibial nerve", "Medial plantar nerve", "Lateral plantar nerve", "Medial sural cutaneous nerve"],
	"Radial nerve": ["Posterior interosseous nerve of forearm", "Inferior lateral brachial cutaneous nerve", "Posterior antebrachial cutaneous nerve"],
	"Median nerve": ["Anterior interosseous nerve of forearm"],
	"Axillary nerve": ["Superior lateral brachial cutaneous nerve"],
	"Musculocutaneous nerve": ["Lateral antebrachial cutaneous nerve"],
};
const nerveKey = (base: string) => { const m = /(\w+(?:-\w+)?) nerve\b/i.exec(base.replace(/^(Deep|Superficial|Dorsal|Palmar|Common|Proper|Muscular|Anterior|Posterior) (branch(es)? of )?/i, "")); return m ? m[1].toLowerCase() + " nerve" : base.toLowerCase(); };
/** Objek jalur saraf (batang utama + cabang) sisi yang sama. */
export function nervePathObjs(o: AObj): AObj[] {
	const key = nerveKey(o.base);
	const main = Object.keys(NERVE_SET).find((k) => k.toLowerCase() === key || NERVE_SET[k].includes(o.base));
	const extra = new Set((main ? [main, ...NERVE_SET[main]] : []).map((x) => x.toLowerCase()));
	return objects().filter((x) => x.sys === "7" && (!o.side || !x.side || x.side === o.side) && (x.base.toLowerCase().includes(key) || extra.has(x.base.toLowerCase())));
}
/** Otot yang dipersarafi (dari kolom inervasi kamus). */
export function nerveTargets(o: AObj): AObj[] {
	const id = aid(o.base)?.id ?? ""; const m = /\bn(?:n)?\.\s*([a-zA-Z]+)/i.exec(id) ?? /^([A-Za-z]+)/.exec(id);
	let k = (m?.[1] ?? "").toLowerCase(); if (!k || k.length < 4) return [];
	const keys = [k]; if (k === "fibularis") keys.push("peroneus"); if (k === "peroneus") keys.push("fibularis");
	if (/ischiadicus/.test(id.toLowerCase())) keys.push("tibialis", "peroneus");
	return objects().filter((x) => x.sys === "4" && (!o.side || !x.side || x.side === o.side) && keys.some((kk) => (aid(x.base)?.v ?? "").toLowerCase().includes(kk)));
}
const JN = { sel: "Median nerve", kind: "saraf" as "saraf" | "arteri" };
const ART_ROOTS = ["Ascending aorta", "Aortic arch", "Abdominal aorta", "Right common carotid artery", "Internal carotid artery", "Right subclavian artery", "Axillary artery", "Brachial artery", "Femoral artery", "Popliteal artery", "Coeliac trunk", "Superior mesenteric artery", "Internal iliac artery", "Left coronary artery", "Right coronary artery", "Vertebral artery"];
function downstream(root: AObj): AObj[] {
	const out = new Map<string, AObj>(); const q: string[] = [(aid(root.base)?.id ?? root.base).replace(/\s*\(.*?\)/g, "")];
	out.set(root.base, root);
	let depth = 0;
	while (q.length && depth++ < 60) {
		const key = q.shift()!.toLowerCase(); if (key.length < 4) continue;
		for (const x of objects()) { if (x.sys !== "5" || out.has(x.base)) continue; const f = (aid(x.base)?.f ?? "").toLowerCase(); if (f && f.split(/[,;(]/)[0].includes(key.replace(/^a\.\s*/, "a. "))) { if (!root.side || !x.side || x.side === root.side) { out.set(x.base, x); q.push((aid(x.base)?.id ?? x.base).replace(/\s*\(.*?\)/g, "")); } } }
	}
	return objects().filter((x) => out.has(x.base) && (!root.side || !x.side || x.side === root.side));
}
const JALUR: Mode = {
	id: "c:jalur", cat: "klinis", icon: "🧵", label: "Jalur saraf & pembuluh", desc: "Telusuri saraf dari pleksus hingga cabang terakhir beserta otot yang dipersarafinya dan tanda lesinya, atau arteri beserta seluruh cabang hilirnya.",
	layers: ["7", "1"],
	enter(c) { showJalur(c); },
	exit(c) { c.v.setGlow([]); c.v.select(null); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🧵 Jalur saraf & pembuluh" });
		const t = el.createDiv("mp-x3-tabs");
		for (const [k, l] of [["saraf", "⚡ Saraf"], ["arteri", "🩸 Arteri"]] as const) { const b = t.createEl("button", { cls: "mp-x3-tab" + (JN.kind === k ? " is-on" : ""), text: l }); b.onclick = () => { JN.kind = k; JN.sel = k === "saraf" ? "Median nerve" : "Brachial artery"; showJalur(c); c.redraw(); }; }
		const list = JN.kind === "saraf" ? ["Median nerve", "Ulnar nerve", "Radial nerve", "Axillary nerve", "Musculocutaneous nerve", "Long thoracic nerve", "Femoral nerve", "Obturator nerve", "Sciatic nerve", "Common fibular nerve", "Tibial nerve", "Pudendal nerve", "Facial nerve (VII)", "Trigeminal nerve (V)", "Vagus nerve (X)", "Accessory nerve (XI)", "Hypoglossal nerve (XII)", "Oculomotor nerve (III)"] : ART_ROOTS;
		const ch = el.createDiv("mp-x3-chips");
		for (const b0 of list) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (JN.sel === b0 ? " is-on" : ""), text: aid(b0)?.id ?? b0 }); b.onclick = () => { JN.sel = b0; showJalur(c); c.redraw(); }; }
		const o = O(JN.sel, "r") ?? O(JN.sel); if (!o) return;
		const a = aid(o.base) ?? {};
		const card = el.createDiv("mp-x3-card"); card.createEl("h3", { cls: "mp-x3-name", text: a.id ?? o.base });
		if (a.d) card.createDiv({ cls: "mp-x3-desc", text: a.d });
		const fl = card.createDiv("mp-x3-fields");
		for (const [k, v] of [["🌱 Asal", a.r ?? a.f], ["💪 Motorik", a.m], ["✋ Sensorik", a.s], ["🌿 Cabang", a.b], ["🗺️ Daerah", a.t]] as [string, string | undefined][]) if (v) { const r = fl.createDiv("mp-x3-field"); r.createDiv({ cls: "mp-x3-fk", text: k }); r.createDiv({ cls: "mp-x3-fv", text: v }); }
		if (a.l) { const k = card.createDiv("mp-x3-klinis is-red"); k.createDiv({ cls: "mp-x3-kh", text: "⚠️ Tanda lesi" }); k.createDiv({ text: a.l }); }
		if (JN.kind === "saraf") { const mus = nerveTargets(o); if (mus.length) { const w = card.createDiv("mp-x3-chips"); w.createSpan({ cls: "mp-small mp-muted", text: `Otot (${new Set(mus.map((x) => x.base)).size}): ` }); const seen = new Set<string>(); for (const m of mus) { if (seen.has(m.base)) continue; seen.add(m.base); const b = w.createEl("button", { cls: "mp-x3-chip", text: nameOf(m.base) }); b.onclick = () => c.select(m, true); } } }
		if (a.k) card.createDiv({ cls: "mp-x3-klinis", text: "🩺 " + a.k });
	},
	pick(c, o) { if (o) c.select(o, false); },
};
function showJalur(c: Ctx) {
	const o = O(JN.sel, "r") ?? O(JN.sel); if (!o) return;
	if (JN.kind === "saraf") {
		const path = nervePathObjs(o); const mus = nerveTargets(o);
		c.setLayers(mus.length ? ["7", "1", "4"] : ["7", "1"]);
		if (mus.length) c.v.setOpacity("4", 0.35);
		c.v.show([...path, ...mus]); c.v.select(null, mus.map((x) => x.i)); c.v.setGlow(path, 0xfacc15); c.v.focus(path.length ? path : [o]);
	} else {
		const tree = downstream(o);
		c.setLayers(["5", "1"]); c.v.setOpacity("4", 1);
		c.v.show(tree); c.v.select(null); c.v.setGlow(tree, 0xef4444); c.v.focus(tree);
	}
}

/** Daftarkan semua mode klinis 3.0. */
export function registerClin3() {
	for (const d of [INJ, BLOK, PALP, NADI, ALAT]) regMode(siteMode(d));
	for (const m of [NYERI, LIMFE, TRAUMA, FRAKTUR, ROM, JALUR]) regMode(m);
}
