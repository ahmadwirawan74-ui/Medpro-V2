/** Tab 02 Asesmen: anamnesis, pemeriksaan fisik, pemeriksaan khusus, tanda bahaya, diagnosis, dan skor. Mesinnya sama dengan Asisten klinis dan Alat pemeriksaan. */
import { alatIP } from "../instruments/core/daftar";
import { riwayat as hasilAlat } from "../instruments/core/simpan";
import { renderAnam, semuaTanya } from "../f9/anam";
import { rekapBahaya, relevan, renderBahaya } from "../f9/bahaya";
import { BAHAYA } from "../f9/data/bahaya";
import { KELUHAN, kelompokKeluhan } from "../f9/data/anamnesis";
import { setTab } from "../f9/galeri";
import { kasus, mulaiBaru, type Kasus } from "../f9/kasus";
import { peringkatKasus } from "../f9/nalar";
import { openDisease } from "../medis3";
import { autoScores } from "../pasien";
import { dsConfirm, dsToast } from "../ui/ds";
import { gbr } from "../ui/gbr";
import { btn, ib } from "../ui/kit8";
import { adaAsesmen, bahan, dxKerja, kurangB, selaraskanKasus, setDx } from "./bahan";
import { bukaHasilAlat } from "./buka";
import { mulaiDokumen } from "./dokumen";
import { isianFisik, semuaSistem } from "./fisik";
import { kaitanDx, deretKaitan } from "./kaitan";
import { keluhanKunj } from "./pasien";
import { kolomDx } from "./pilihdx";
import { baris, kosongT, sek, wktR, type Kon } from "./ruang";
export function tabAsesmen(K: Kon) {
	const { h, p, pid, el } = K, k: Kasus = kasus(h); selaraskanKasus(h, k); const kemas = el.createDiv("mp-pd-km"), isi = el.createDiv();
	const kemajuan = () => { kemas.empty(); const B = bahan(h, pid), kr = kurangB(B), T = B.filter((b) => b.wajib).length, t = kemas.createDiv("t"); t.createEl("b", { text: kr.length ? `${T - kr.length} dari ${T} isian pokok lengkap` : "Isian pokok sudah lengkap" }); t.createSpan({ text: kr.length ? `Belum ada: ${kr.slice(0, 5).map((b) => b.n.toLowerCase().replace("spo₂", "SpO₂").replace("gcs", "GCS")).join(", ")}${kr.length > 5 ? `, dan ${kr.length - 5} lagi` : ""}.` : "Tetap periksa kembali sebelum dijadikan dokumen." }); const g = kemas.createDiv("p"); g.createDiv().style.width = `${Math.round(((T - kr.length) / Math.max(1, T)) * 100)}%`; const a = kemas.createDiv("a"); btn(a, "Jadikan CPPT", "clipboard-plus", () => mulaiDokumen(h, pid, "cppt"), "primary", { sm: true }); btn(a, "Dokumen lain", "files", () => K.ke("dok"), "", { sm: true }); if (adaAsesmen(k)) ib(a, "eraser", "Mulai asesmen baru", () => void dsConfirm(h.contentEl, { title: "Mulai asesmen baru?", message: "Anamnesis, pemeriksaan fisik, tanda bahaya, dan diagnosis kerja yang sedang diisi dikosongkan. Catatan CPPT, dokumen, dan hasil yang sudah tersimpan tidak berubah.", confirm: "Kosongkan", danger: true }).then((y) => { if (y) { mulaiBaru(h); K.ulang(); } })); };
	kemajuan();
	const kel = KELUHAN.find((x) => x.id === k.kel), J = kel ? k.j[kel.id] ?? {} : {}; let sA: HTMLElement | undefined; const jdA = () => (kel ? `${kel.t}, ${semuaTanya(kel).filter((q) => (k.j[kel.id] ?? J)[q.id]).length} pertanyaan dijawab` : "Pilih keluhan utama, pertanyaannya menyesuaikan");
	sA = sek(K, isi, "anam", "Anamnesis", { ic: "messages-square", buka: true, s: jdA() }, (w) => { const cc = kel ? "" : k.cc || keluhanKunj(h, pid), u = cc ? kelompokKeluhan(cc) : undefined; if (u) { const q = w.createDiv("mp-pd-kc"); gbr(q, u.i, 30); const t = q.createDiv("t"); t.createEl("b", { text: `Keluhan yang sudah tercatat: ${cc.length > 90 ? cc.slice(0, 89) + "…" : cc}` }); t.createSpan({ text: "Bukan jawaban. Pertanyaannya tetap Anda tanyakan sendiri." }); btn(q, `Mulai dari ${u.t.toLowerCase()}`, "arrow-right", () => { k.kel = u.id; if (!k.cc) k.cc = cc; h.plugin.requestSave(); h.renderPage(); }, "primary", { sm: true }); } renderAnam(h, w.createDiv("mp-9-nal mp-pd-an"), k, () => { kemajuan(); sA?.querySelector<HTMLElement>(":scope > .hd .s")?.setText(jdA()); }); });
	const F = semuaSistem(k), nf = F.filter((r) => r.isi).length; sek(K, isi, "fisik", "Pemeriksaan fisik", { ic: "stethoscope", buka: true, s: nf ? `${nf} dari ${F.length} sistem diperiksa` : "Belum ada sistem yang diperiksa" }, (w) => { isianFisik(h, w, kemajuan); });
	// ---- pemeriksaan khusus: alat yang relevan dengan diagnosis, dan hasilnya untuk pasien ini
	const dx = dxKerja(h, pid), H = hasilAlat(h, { pid }), Q = dx.flatMap((d) => kaitanDx(d)).filter((x) => x.j === "pf" || x.j === "alat"); sek(K, isi, "khusus", "Pemeriksaan khusus", { ic: "scan-search", n: H.length ? String(H.length) : "", s: "Tajam penglihatan, keseimbangan, sudut sendi, EKG, luka, dan lainnya", buka: H.length > 0 }, (w) => {
		if (Q.length) deretKaitan(h, w, Q, { judul: `Terkait ${dx[0].name}` }); for (const r of H.slice(0, 8)) { const a = alatIP(r.alat), n = r.N.filter((x) => x.utama && x.v !== null)[0] ?? r.N.find((x) => x.v !== null); baris(w, { ic: "scan-search", t: a?.t ?? r.alat, s: `${n ? `${n.l} ${typeof n.v === "number" ? n.v.toFixed(n.d ?? 1).replace(".", ",") : n.v}${n.u ? ` ${n.u}` : ""}. ` : ""}${wktR(r.t)}, mutu ${r.mutu.m}`, on: () => bukaHasilAlat(h, r.alat, r.id) }); } if (!H.length) kosongT(w, "Belum ada hasil alat pemeriksaan untuk pasien ini."); btn(w.createDiv("mp-pd-lb"), "Buka Alat pemeriksaan", "arrow-right", () => h.navigate("malat"), "soft", { sm: true });
	});
	const rb = rekapBahaya(k, BAHAYA.filter((g) => relevan(k).includes(g.id))); sek(K, isi, "bahaya", "Tanda bahaya", { ic: "siren", s: `${rb.n} dari ${rb.tot} butir yang relevan sudah dinilai`, n: rb.ya ? String(rb.ya) : "", tone: rb.ya ? "red" : undefined, buka: rb.ya > 0 }, (w) => { renderBahaya(h, w.createDiv("mp-9-nal"), k); });
	// ---- diagnosis
	sek(K, isi, "dx", "Diagnosis", { ic: "target", buka: true, s: dx.length ? dx.map((d) => d.name).join(", ") : "Belum ada diagnosis kerja" }, (w) => {
		const a = w.createDiv(), gambar = () => {
			a.empty(); const D = dxKerja(h, pid), n = a.createDiv("mp-pd-dk"); n.createEl("h4", { text: "Diagnosis kerja" }); if (!D.length) kosongT(n, "Belum dipilih. Cari di bawah atau ambil dari diagnosis banding."); D.forEach((d, i) => { const r = baris(n, { ic: i ? "circle-dot" : "target", t: d.name, s: [i ? "Diagnosis lain" : "Diagnosis utama", d.icd && `ICD-10 ${d.icd}`].filter(Boolean).join(", "), on: d.id ? () => openDisease(h, d.id!) : undefined }); if (i) ib(r, "arrow-up", "Jadikan diagnosis utama", () => { setDx(h, pid, [d, ...D.filter((x) => x !== d)]); gambar(); kemajuan(); }); ib(r, "x", `Hapus ${d.name}`, () => { setDx(h, pid, D.filter((x) => x !== d)); gambar(); kemajuan(); }); }); kolomDx(h, n, (d) => { if (D.some((x) => x.name === d.name)) { dsToast(h.contentEl, "Diagnosis ini sudah ada.", { kind: "info" }); return; } setDx(h, pid, [...D, d]); gambar(); kemajuan(); }, "Tambah diagnosis, nama atau kode ICD-10");
			const R = peringkatKasus(k).slice(0, 6), b = a.createDiv("mp-pd-dk"); b.createEl("h4", { text: "Diagnosis banding" }); if (!R.length) kosongT(b, "Muncul setelah ada temuan pada anamnesis. Urutannya dari kecocokan dengan materi, bukan peluang."); for (const x of R) { const r = baris(b, { ic: x.urgent ? "triangle-alert" : "list", tone: x.urgent ? "amber" : "", t: x.d.name, s: `${x.hit.length} dari ${x.hit.length + x.miss.length} temuan disebut di materinya${x.neg.length ? `, ${x.neg.length} melemahkan` : ""}${x.urgent ? ". Kegawatan yang perlu disingkirkan" : ""}`, on: () => openDisease(h, x.d.id) }); if (!D.some((d) => d.name === x.d.name)) btn(r, "Jadikan kerja", "", () => { setDx(h, pid, [...D, { name: x.d.name, icd: x.d.icd ?? "", id: x.d.id }]); gambar(); kemajuan(); }, "", { sm: true }); } btn(b.createDiv("mp-pd-lb"), "Buka papan diagnosis", "columns-3", () => { setTab(h, "mnalar", "papan"); h.navigate("mnalar"); }, "ghost", { sm: true });
		}; gambar();
	});
	const S = autoScores(h, p); sek(K, isi, "skor", "Skor klinis", { ic: "gauge", n: S.length ? String(S.length) : "", s: "Dihitung dari tanda vital dan lab terakhir", buka: S.length > 0 }, (w) => { if (!S.length) kosongT(w, "Catat tanda vital atau lab dulu."); const g = w.createDiv("mp-pd-sk2"); for (const x of S) { const c = g.createDiv("is-" + x.tone); c.createSpan({ cls: "n", text: x.name }); c.createEl("b", { text: x.val }); c.createSpan({ cls: "c", text: x.cat }); if (x.why.length) c.createEl("small", { text: x.why.join("; ") }); if (x.miss.length) c.createEl("small", { cls: "m", text: `Belum ada: ${x.miss.join(", ")}` }); } const Z = dx.flatMap((d) => kaitanDx(d)).filter((x) => x.j === "kalk"); if (Z.length) deretKaitan(h, w, Z, { judul: `Skor lain untuk ${dx[0].name}` }); btn(w.createDiv("mp-pd-lb"), "Semua kalkulator", "calculator", () => h.navigate("medtools"), "ghost", { sm: true }); });
}
