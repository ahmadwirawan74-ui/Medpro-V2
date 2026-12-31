/**
 * MedPro 4.2 — Mode bencana / KLB: dasbor insiden, logistik pengungsian (standar minimum Sphere), laporan situasi
 * (sitrep) harian siap kirim, dan daftar kasus KLB (line list) dengan kurva epidemi, attack rate & CFR.
 * Triase massal & papan korban memakai halaman Triase korban massal yang sudah ada.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { tabHub } from "./tab-hub";
import { lengkap, btn, card, copy, isoDay, note, num, pdfBuild, pdfSave, seg, store, text, uid } from "./kit";
import { shareWa } from "./klinik";

interface Sit { id: string; date: string; md: number; lb: number; lr: number; hil: number; peng: number; kunj: number; top: string; masalah: string; butuh: string; rencana: string }
interface Kasus { id: string; ini: string; age: string; sex: "L" | "P"; onset: string; gejala: string; status: "dirawat" | "rawat jalan" | "sembuh" | "meninggal"; lok: string }
interface BS {
	kind: "bencana" | "klb"; name: string; lok: string; start: string; pos: string;
	pop: number; days: number; risk: number; sit: Sit[]; d: Sit; kasus: Kasus[]; k: Kasus; popKlb: number;
}
const newSit = (): Sit => ({ id: "", date: isoDay(), md: 0, lb: 0, lr: 0, hil: 0, peng: 0, kunj: 0, top: "", masalah: "", butuh: "", rencana: "" });
const newK = (): Kasus => ({ id: "", ini: "", age: "", sex: "L", onset: isoDay(), gejala: "", status: "rawat jalan", lok: "" });
const bs = (hub: HubView) => store<BS>(hub, "bencana", () => ({ kind: "bencana", name: "", lok: "", start: isoDay(), pos: "", pop: 500, days: 7, risk: 10, sit: [], d: newSit(), kasus: [], k: newK(), popKlb: 1000 }));
const sv = (hub: HubView) => hub.plugin.requestSave();
const f0 = (n: number) => Math.round(n).toLocaleString("id-ID");

export function renderBencana(hub: HubView, el: HTMLElement) {
	tabHub(hub, el, {
		key: "bencana", title: "Mode bencana & KLB", sub: "Triase massal, logistik pengungsian, laporan situasi harian, daftar kasus & kurva epidemi", icon: "siren", color: "#b91c1c",
		tabs: [
			{ id: "dash", emoji: "🧭", label: "Insiden", desc: "Ringkasan & aksi", icon: "layout-dashboard", render: dash },
			{ id: "log", emoji: "📦", label: "Logistik", desc: "Standar Sphere", icon: "package", render: logistik },
			{ id: "sit", emoji: "📝", label: "Laporan situasi", desc: "Sitrep harian", icon: "file-text", render: sitrep },
			{ id: "klb", emoji: "🦠", label: "Daftar kasus KLB", desc: "Kurva epidemi", icon: "activity", render: klb },
		],
	});
}
const go = (hub: HubView, id: string) => { void import("./tab-hub").then((m) => { m.setHubTab(hub, "bencana", id); hub.scrollTopNext = true; hub.renderPage(); }); };

function dash(hub: HubView, el: HTMLElement) {
	const s = bs(hub);
	const c = card(el, { title: "Data insiden", icon: "map-pin", tone: "red" });
	seg(c, [["bencana", "🌋 Bencana / korban massal"], ["klb", "🦠 KLB / wabah"]], s.kind, (v) => { s.kind = v; sv(hub); hub.renderPage(); }, "Jenis");
	const g = c.createDiv("mp-in-g2");
	text(g, s.kind === "klb" ? "Penyakit / kejadian" : "Nama kejadian", s.name, (v) => { s.name = v; sv(hub); }, { ph: s.kind === "klb" ? "mis. Diare akut, campak, keracunan pangan" : "mis. Banjir bandang, gempa M 6,2" });
	text(g, "Lokasi", s.lok, (v) => { s.lok = v; sv(hub); });
	text(g, "Mulai", s.start, (v) => { s.start = v; sv(hub); }, { type: "date" });
	text(g, "Pos kesehatan / tim", s.pos, (v) => { s.pos = v; sv(hub); });
	const last = s.sit[0];
	const st = el.createDiv("mp-bc-stats");
	const S = (n: number | string, l: string, c2: string) => { const d = st.createDiv("mp-bc-st"); d.style.setProperty("--c", c2); d.createDiv({ cls: "mp-bc-sn", text: String(n) }); d.createDiv({ cls: "mp-bc-sl", text: l }); };
	const day = s.start ? Math.max(1, Math.floor((Date.now() - new Date(s.start + "T00:00").getTime()) / 864e5) + 1) : 1;
	S(`H+${day - 1}`, "hari kejadian", "#64748b");
	if (s.kind === "klb") { const K = s.kasus; S(K.length, "kasus", "#d97706"); S(K.filter((x) => x.status === "meninggal").length, "meninggal", "#111827"); S(s.popKlb ? `${((K.length / s.popKlb) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%` : "—", "attack rate", "#dc2626"); }
	else { S(last ? last.md : 0, "meninggal", "#111827"); S(last ? last.lb + last.lr : 0, "luka", "#dc2626"); S(last ? f0(last.peng) : 0, "pengungsi", "#2563eb"); }
	const qa = el.createDiv("mp-in-qa");
	const Q = (e: string, t: string, on: () => void) => { const b = qa.createEl("button"); b.createSpan({ cls: "mp-in-qae", text: e }); b.createSpan({ text: t }); b.onclick = on; };
	Q("🏷️", "Triase massal", () => hub.navigate("mtriase"));
	Q("📦", "Hitung logistik", () => go(hub, "log"));
	Q("📝", "Laporan situasi", () => go(hub, "sit"));
	Q("🦠", "Daftar kasus", () => go(hub, "klb"));
	Q("📈", "Epidemiologi & W1", () => hub.navigate("mepid"));
	const ck = card(el, { title: "Daftar tindakan awal tim kesehatan", icon: "list-checks" });
	const items = s.kind === "klb"
		? ["Konfirmasi diagnosis & definisi kasus (suspek/probable/konfirmasi)", "Lapor W1 ≤ 24 jam ke dinas kesehatan", "Mulai daftar kasus (line list) — waktu, tempat, orang", "Ambil spesimen sesuai pedoman & kirim ke lab rujukan", "Tatalaksana kasus & isolasi bila menular", "Cari kasus tambahan & sumber penularan", "Penyuluhan & intervensi pengendalian (air, makanan, vektor, imunisasi)", "Laporan perkembangan harian"]
		: ["Amankan diri & lokasi, koordinasi dengan komando lapangan", "Tetapkan pos kesehatan, alur korban & area triase (merah/kuning/hijau/hitam)", "Triase massal (START/JumpSTART) & labeli korban", "Stabilisasi & rujuk korban merah lebih dulu; catat tujuan rujukan", "Daftar korban: identitas, kondisi, lokasi/rujukan, keluarga dihubungi", "Hitung kebutuhan air, pangan, sanitasi & obat pengungsi", "Surveilans penyakit di pengungsian (diare, ISPA, campak, kulit)", "Kirim laporan situasi harian"];
	const ks = (hub.plugin.data as { bcChk?: Record<string, boolean> }); ks.bcChk ??= {};
	for (const it of items) { const k = `${s.kind}:${it}`; const b = ck.createEl("button", { cls: "mp-bc-ck" + (ks.bcChk[k] ? " is-on" : "") }); b.createSpan({ cls: "mp-bc-ckb", text: ks.bcChk[k] ? "✓" : "" }); b.createSpan({ text: it }); b.onclick = () => { ks.bcChk![k] = !ks.bcChk![k]; sv(hub); b.toggleClass("is-on", !!ks.bcChk![k]); b.querySelector(".mp-bc-ckb")!.textContent = ks.bcChk![k] ? "✓" : ""; }; }
}

// ------------------------------------------------------------------ logistik (Sphere 2018)
function logistik(hub: HubView, el: HTMLElement) {
	const s = bs(hub);
	note(el, "Standar minimum Sphere (2018): air ≥ 15 L/orang/hari, pangan 2.100 kkal/orang/hari, 1 jamban per 20 orang, ruang hunian tertutup ≥ 3,5 m²/orang. Sesuaikan dengan kebijakan BNPB/dinas setempat.", "", "info");
	const c = card(el, { title: "Pengungsi", icon: "users" });
	const g = c.createDiv("mp-in-g3");
	num(g, "Jumlah pengungsi", s.pop, (v) => { s.pop = v; sv(hub); draw(); }, { unit: "orang", step: 10, min: 0 });
	num(g, "Lama perencanaan", s.days, (v) => { s.days = v; sv(hub); draw(); }, { unit: "hari", step: 1, min: 1 });
	num(g, "Perkiraan sakit/hari", s.risk, (v) => { s.risk = v; sv(hub); draw(); }, { unit: "% pengungsi", step: 1, min: 0, max: 100 });
	const out = el.createDiv("mp-bc-log");
	const draw = () => {
		out.empty(); const P = s.pop, D = s.days; if (!lengkap(P, D, s.risk)) { note(out, "Isi jumlah pengungsi, lama perencanaan, dan perkiraan sakit per hari untuk menghitung kebutuhan.", "", "info"); return; }
		const R = (e: string, t: string, v: string, sub: string) => { const d = out.createDiv("mp-bc-lr"); d.createDiv({ cls: "mp-bc-le", text: e }); const x = d.createDiv("mp-bc-lt"); x.createDiv({ cls: "mp-bc-lk", text: t }); x.createDiv({ cls: "mp-bc-lv", text: v }); x.createDiv({ cls: "mp-bc-ls", text: sub }); };
		R("💧", "Air bersih", `${f0(P * 15)} L/hari`, `${f0(P * 15 * D)} L untuk ${D} hari · minum ±2,5–3 L/orang/hari = ${f0(P * 3)} L/hari`);
		R("🍚", "Pangan", `${f0(P * 2100)} kkal/hari`, `≈ beras ${f0(P * 0.4)} kg/hari (±400 g/orang) · ${f0(P * 0.4 * D)} kg untuk ${D} hari`);
		R("🚻", "Jamban", `${f0(Math.ceil(P / 20))} unit`, "1 jamban per 20 orang, terpisah laki-laki/perempuan, terang & aman");
		R("⛺", "Ruang hunian tertutup", `${f0(P * 3.5)} m²`, "≥ 3,5 m² per orang");
		R("🧼", "Sabun", `${f0(P * 0.25)} kg/bulan`, "±250 g sabun mandi per orang per bulan");
		const sick = (P * s.risk) / 100;
		R("🏥", "Kunjungan pos kesehatan", `${f0(sick)} pasien/hari`, `${f0(sick * D)} kunjungan dalam ${D} hari — siapkan oralit/zinc, parasetamol, amoksisilin, salep kulit, obat batuk, antiseptik & kasa`);
		R("🧒", "Balita (±10%)", `${f0(P * 0.1)} anak`, "Prioritas: campak/vitamin A, MP-ASI, pantau gizi (LiLA)");
		R("🤰", "Ibu hamil (±4%)", `${f0(P * 0.04)} orang`, "Kit persalinan bersih, rujukan kegawatdaruratan obstetri");
		R("👴", "Lansia (±10%)", `${f0(P * 0.1)} orang`, "Obat penyakit kronis (hipertensi, DM), kasur/alas tidur");
	};
	draw();
	btn(el, "Salin ringkasan kebutuhan", "copy", () => { const t = [...out.querySelectorAll(".mp-bc-lr")].map((r) => `- ${r.querySelector(".mp-bc-lk")?.textContent}: ${r.querySelector(".mp-bc-lv")?.textContent} (${r.querySelector(".mp-bc-ls")?.textContent})`).join("\n"); void copy(`KEBUTUHAN LOGISTIK — ${s.name || "kejadian"} ${s.lok}\nPengungsi ${f0(s.pop)} orang, ${s.days} hari\n${t}`, "Ringkasan logistik disalin"); }, "primary");
}

// ------------------------------------------------------------------ laporan situasi
function sitText(s: BS, x: Sit) {
	return [`*LAPORAN SITUASI KESEHATAN*`, `${s.name || "Kejadian"}${s.lok ? ` — ${s.lok}` : ""}`, `Tanggal: ${new Date(x.date + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${s.pos ? ` · ${s.pos}` : ""}`, "",
		`*Korban:* meninggal ${x.md} · luka berat ${x.lb} · luka ringan ${x.lr} · hilang ${x.hil}`, `*Pengungsi:* ${f0(x.peng)} orang`,
		`*Pelayanan kesehatan:* ${x.kunj} kunjungan${x.top ? ` · terbanyak: ${x.top}` : ""}`,
		x.masalah && `*Masalah:* ${x.masalah}`, x.butuh && `*Kebutuhan:* ${x.butuh}`, x.rencana && `*Rencana tindak lanjut:* ${x.rencana}`].filter(Boolean).join("\n");
}
function sitrep(hub: HubView, el: HTMLElement) {
	const s = bs(hub); const d = s.d;
	const c = card(el, { title: "Laporan situasi hari ini", icon: "file-text", tone: "red" });
	text(c, "Tanggal", d.date, (v) => { d.date = v; sv(hub); upd(); }, { type: "date" });
	const g = c.createDiv("mp-in-g3");
	const N = (l: string, k: "md" | "lb" | "lr" | "hil" | "peng" | "kunj") => num(g, l, d[k], (v) => { d[k] = isFinite(v) ? v : 0; sv(hub); upd(); }, { step: 1, min: 0 });
	N("Meninggal", "md"); N("Luka berat", "lb"); N("Luka ringan", "lr"); N("Hilang", "hil"); N("Pengungsi", "peng"); N("Kunjungan pos kes.", "kunj");
	text(c, "Penyakit terbanyak", d.top, (v) => { d.top = v; sv(hub); upd(); }, { ph: "mis. ISPA 34, diare 18, dermatitis 12" });
	text(c, "Masalah", d.masalah, (v) => { d.masalah = v; sv(hub); upd(); }, { area: true, rows: 2 });
	text(c, "Kebutuhan", d.butuh, (v) => { d.butuh = v; sv(hub); upd(); }, { area: true, rows: 2 });
	text(c, "Rencana tindak lanjut", d.rencana, (v) => { d.rencana = v; sv(hub); upd(); }, { area: true, rows: 2 });
	const pre = el.createEl("pre", { cls: "mp-in-msg" });
	const upd = () => pre.setText(sitText(s, d)); upd();
	const ar = el.createDiv("mp-in-arow");
	btn(ar, "Simpan laporan hari ini", "save", () => { const x = { ...d, id: uid() }; s.sit = [x, ...s.sit.filter((y) => y.date !== x.date)]; s.d = { ...newSit(), peng: d.peng }; sv(hub); new Notice("📝 Laporan situasi disimpan"); hub.renderPage(); }, "primary");
	btn(ar, "Salin", "copy", () => void copy(sitText(s, d), "Laporan disalin"), "soft");
	btn(ar, "WhatsApp", "send", () => void shareWa(sitText(s, d)), "soft");
	if (!s.sit.length) return;
	el.createDiv({ cls: "mp-pz-sec", text: "Riwayat laporan" });
	const L = el.createDiv("mp-in-list");
	for (const x of s.sit) {
		const r = L.createDiv("mp-in-case"); r.style.setProperty("--c", "#b91c1c");
		r.createDiv({ cls: "mp-in-cc", text: "📝" });
		const t = r.createDiv("mp-in-ct"); t.createDiv({ cls: "mp-in-cn", text: new Date(x.date + "T00:00").toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" }) }); t.createDiv({ cls: "mp-in-cs", text: `MD ${x.md} · LB ${x.lb} · LR ${x.lr} · pengungsi ${f0(x.peng)} · ${x.kunj} kunjungan` });
		const a = r.createDiv("mp-in-ca");
		const cp = a.createEl("button", { attr: { title: "Salin" } }); setIcon(cp, "copy"); cp.onclick = () => void copy(sitText(s, x), "Laporan disalin");
		const pd = a.createEl("button", { attr: { title: "PDF" } }); setIcon(pd, "file-text"); pd.onclick = () => void pdfSave(hub, pdfBuild({ title: "Laporan Situasi", kop: { title: "LAPORAN SITUASI KESEHATAN", lines: [`${s.name} ${s.lok}`.trim()] }, blocks: sitText(s, x).replace(/\*/g, "").split("\n").map((p) => ({ p })) }), "Bencana", `Sitrep ${x.date}`);
	}
}

// ------------------------------------------------------------------ daftar kasus KLB
function klb(hub: HubView, el: HTMLElement) {
	const s = bs(hub); const k = s.k; const K = s.kasus;
	const c = card(el, { title: "Tambah kasus", icon: "user-plus", tone: "amber" });
	const g = c.createDiv("mp-in-g3");
	text(g, "Inisial", k.ini, (v) => { k.ini = v; sv(hub); });
	text(g, "Usia", k.age, (v) => { k.age = v; sv(hub); });
	seg(g, [["L", "♂ L"], ["P", "♀ P"]], k.sex, (v) => { k.sex = v; sv(hub); }, "JK");
	text(g, "Tanggal mulai sakit", k.onset, (v) => { k.onset = v; sv(hub); }, { type: "date" });
	text(g, "Lokasi / RT", k.lok, (v) => { k.lok = v; sv(hub); });
	text(c, "Gejala", k.gejala, (v) => { k.gejala = v; sv(hub); }, { ph: "mis. diare cair 5×, muntah, demam" });
	seg(c, [["rawat jalan", "Rawat jalan"], ["dirawat", "Dirawat"], ["sembuh", "Sembuh"], ["meninggal", "Meninggal"]], k.status, (v) => { k.status = v; sv(hub); }, "Status");
	btn(c, "Tambah ke daftar", "plus", () => { if (!k.onset) return; K.push({ ...k, id: uid() }); s.k = { ...newK(), onset: k.onset, lok: k.lok }; sv(hub); hub.renderPage(); }, "primary");
	const st = card(el, { title: "Ringkasan epidemiologi", icon: "bar-chart-3" });
	num(st, "Populasi berisiko", s.popKlb, (v) => { s.popKlb = isFinite(v) ? v : 0; sv(hub); hub.renderPage(); }, { unit: "orang", step: 10, min: 0 });
	const md = K.filter((x) => x.status === "meninggal").length;
	const rr = st.createDiv("mp-bc-stats");
	const S = (n: string, l: string, c2: string) => { const d = rr.createDiv("mp-bc-st"); d.style.setProperty("--c", c2); d.createDiv({ cls: "mp-bc-sn", text: n }); d.createDiv({ cls: "mp-bc-sl", text: l }); };
	S(String(K.length), "kasus", "#d97706"); S(s.popKlb ? `${((K.length / s.popKlb) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%` : "—", "attack rate", "#dc2626"); S(K.length ? `${((md / K.length) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%` : "—", "CFR", "#111827");
	if (K.length) {
		const days = [...new Set(K.map((x) => x.onset))].sort(); const d0 = new Date(days[0] + "T00:00").getTime(); const d1 = new Date(days[days.length - 1] + "T00:00").getTime();
		const n = Math.min(60, Math.round((d1 - d0) / 864e5) + 1); const cnt = Array.from({ length: n }, (_, i) => K.filter((x) => Math.round((new Date(x.onset + "T00:00").getTime() - d0) / 864e5) === i).length);
		const mx = Math.max(1, ...cnt);
		const ch = st.createDiv("mp-bc-epi");
		cnt.forEach((v, i) => { const col = ch.createDiv("mp-bc-bar"); const b = col.createDiv("mp-bc-barv"); b.style.height = `${(v / mx) * 100}%`; if (v) b.setAttr("title", `${v} kasus`); if (v) b.createSpan({ text: String(v) }); col.createDiv({ cls: "mp-bc-barl", text: i % Math.ceil(n / 8) === 0 ? new Date(d0 + i * 864e5).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "" }); });
		st.createDiv({ cls: "mp-in-mut", text: "Kurva epidemi menurut tanggal mulai sakit — titik puncak tunggal cenderung sumber bersama (common source); bertingkat/bergelombang cenderung penularan antarorang." });
		const L = el.createDiv("mp-in-list");
		for (const x of [...K].reverse().slice(0, 100)) {
			const r = L.createDiv("mp-in-case"); r.style.setProperty("--c", x.status === "meninggal" ? "#111827" : x.status === "dirawat" ? "#dc2626" : "#d97706");
			r.createDiv({ cls: "mp-in-cc", text: x.sex });
			const t = r.createDiv("mp-in-ct"); t.createDiv({ cls: "mp-in-cn", text: `${x.ini || "—"} · ${x.age}` }); t.createDiv({ cls: "mp-in-cs", text: [x.onset, x.lok, x.gejala, x.status].filter(Boolean).join(" · ") });
			const a = r.createDiv("mp-in-ca"); const del = a.createEl("button", { attr: { title: "Hapus" } }); setIcon(del, "trash-2");
			del.onclick = () => { if (!del.hasClass("is-armed")) { del.addClass("is-armed"); window.setTimeout(() => del.removeClass("is-armed"), 2500); return; } s.kasus = s.kasus.filter((y) => y.id !== x.id); sv(hub); hub.renderPage(); };
		}
		btn(el, "Salin daftar kasus (CSV)", "copy", () => void copy(["inisial,usia,jk,onset,lokasi,gejala,status", ...K.map((x) => [x.ini, x.age, x.sex, x.onset, x.lok, x.gejala, x.status].map((v) => `"${String(v).replace(/"/g, "'")}"`).join(","))].join("\n"), "CSV disalin — tempel ke spreadsheet"), "soft");
	}
}
