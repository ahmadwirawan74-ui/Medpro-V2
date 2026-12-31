/**
 * MedPro 10.1 — pekerjaan yang belum selesai, dari semua modul, dalam satu daftar.
 * Dipakai ruang pasien, Beranda, pencarian, dan lembar "Lanjutkan". Setiap butir membawa pasien, kunjungan, dokumen, waktu perubahan, dan statusnya;
 * isinya selalu dibaca dari tempat aslinya, tidak ada salinan. Membuka draf milik pasien lain selalu memindahkan pasien aktifnya dulu, tidak pernah memindahkan isinya.
 */
import type { HubView, Page } from "../hub-view";
import { alur, NAMA_DOK, NAMA_ST, perluTinjau, tanyaan, terbuka, terlambat } from "../alur/inti";
import { drafPasien, semuaDraf, type DrafC } from "../alur/draf";
import { konflik } from "../alur/konflik";
import { bukaSusul } from "../alur/ui";
import { inisial } from "../ct/simpan";
import { cppt, cpptOpenDraft, type CpptPatient } from "../med-cppt";
import { jaga } from "../med-jaga";
import type { Draf } from "../rehab/studio/inti";
import { completeness, isEmptyDraft, parked, resume } from "../rx/drafts";
import { sudahDisimpan } from "../rx/sidik";
import { rxs } from "../rx-pro";
import { ui } from "../shell/prefs";
import { diseaseById } from "../med-dis";
import { bukaRuang } from "./aksi";
import { lanjutBaca, type Baca } from "./bacaan";
import { bukaDampak, periksaDampak } from "./dampak";
import { bersihLaci, laciAsesmen } from "./laci";
import { NAMA_BAG } from "./sisip";
import { kunjunganKini, lamaTeks, pakaiPasien, pidAktif } from "./pasien";
import { lanjutSk } from "../sk/pintu";
export type JKerja = "draf" | "hasil" | "tugas" | "tinjau" | "tanya" | "sesi" | "kontrol";
export interface Kerja { id: string; j: JKerja; t: string; s: string; ic: string; tone: "" | "red" | "amber" | "blue"; pid?: string; vid?: string; dok?: string; at: number; st: string; aksi: string; hal?: Page; go: () => void; buang?: () => void }
const nm = (h: HubView, p?: CpptPatient) => (!p ? "" : ui(h.plugin).privacy ? inisial(p.name) : p.name || "Tanpa nama"), hr = 864e5;
const wkt = (t: number) => { const d = new Date(t), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
const potong = (s: string, n = 70) => { const x = s.trim().replace(/\s+/g, " "); return x.length > n ? x.slice(0, n - 1) + "…" : x; };
const isiDraf = (d: DrafC) => potong([d.note.s, d.note.o, d.note.a, d.note.p, d.note.instr].find((x) => x?.trim())?.split("\n")[0] ?? (d.note.dx?.length ? d.note.dx.map((x) => x.name).join(", ") : "Tanda vital terisi"));
/** Draf yang belum disimpan: CPPT, resep, dokumen, dan asesmen. `pid` membatasi ke satu pasien. */
export function drafTerbuka(h: HubView, pid = ""): Kerja[] {
	const out: Kerja[] = [], P = new Map(cppt(h).patients.map((p) => [p.id, p])), vid = (id: string) => (P.has(id) ? kunjunganKini(h, id)?.id : undefined);
	for (const d of pid ? drafPasien(h, pid) : semuaDraf(h)) { const p = P.get(d.pid); if (!p || Date.now() - d.t > 30 * hr) continue; out.push({ id: `cppt:${d.pid}|${d.nid}`, j: "draf", t: `${d.nid ? "Suntingan CPPT" : "Draf CPPT"}${pid ? "" : `, ${nm(h, p)}`}`, s: `${isiDraf(d)}${d.kur?.b ? `. Kursor di ${NAMA_BAG.find((x) => x[0] === d.kur!.b)?.[1] ?? "catatan"}` : ""}`, ic: "file-pen-line", tone: "blue", pid: d.pid, vid: vid(d.pid), dok: d.nid || undefined, at: d.t, st: "Draf", aksi: "Lanjutkan menulis", hal: "medcppt", go: () => cpptOpenDraft(h, d.pid, d.nid) }); }
	const s = rxs(h) as ReturnType<typeof rxs> & { draftAt?: number }, rx = (id: string, d: typeof s.draft, at: number, go: () => void) => { if (isEmptyDraft(d) || sudahDisimpan(d) || (pid && d.pid !== pid) || (!d.lines.length && !d.dx)) return; const p = P.get(d.pid), k = completeness(d), n = p ? nm(h, p) : d.pt.name ? inisial(d.pt.name) : "tanpa pasien"; out.push({ id, j: "draf", t: `Draf resep${pid ? "" : `, ${n}`}`, s: [d.lines.length ? `${d.lines.length} obat: ${d.lines.slice(0, 3).map((l) => l.name).join(", ")}` : d.dx, k.ok ? "" : `belum ada ${k.miss.join(", ")}`].filter(Boolean).join(". "), ic: "pill", tone: "blue", pid: d.pid || undefined, vid: d.pid ? vid(d.pid) : undefined, at, st: k.ok ? "Draf, lengkap" : "Draf, belum lengkap", aksi: "Lanjutkan resep", hal: "medresep", go }); };
	rx("rx:kini", s.draft, s.draftAt ?? Date.now(), () => { s.tab = "tulis"; h.navigate("medresep"); });
	for (const q of parked(h)) rx("rx:" + q.id, q.d, q.at, () => { if (q.d.pid && P.has(q.d.pid) && pidAktif(h) !== q.d.pid) pakaiPasien(h, q.d.pid); if (parked(h).some((x) => x.id === q.id)) resume(h, q.id); s.tab = "tulis"; h.plugin.requestSave(); h.navigate("medresep"); });
	for (const d of alur(h).dok) { const p = P.get(d.pid); if (d.st !== "draf" || !p || (pid && d.pid !== pid)) continue; out.push({ id: "dok:" + d.id, j: "draf", t: `Draf ${NAMA_DOK[d.j]}${pid ? "" : `, ${nm(h, p)}`}`, s: d.dari ? "Adendum dari dokumen yang sudah disahkan" : "Belum disahkan", ic: "files", tone: "blue", pid: d.pid, vid: d.vid, dok: d.id, at: d.ub, st: "Draf", aksi: "Buka dokumen", go: () => bukaRuang(h, d.pid, "dok", d.id) }); }
	for (const a of laciAsesmen(h)) { const p = P.get(a.pid); if (!p || (pid && a.pid !== pid) || Date.now() - a.t > 14 * hr) continue; out.push({ id: "ases:" + a.pid, j: "draf", t: `Asesmen${pid ? "" : ` ${nm(h, p)}`} belum jadi catatan`, s: a.cc ? potong(a.cc) : `${a.n} temuan tercatat`, ic: "clipboard-list", tone: "", pid: a.pid, vid: vid(a.pid), at: a.t, st: "Tersimpan otomatis", aksi: "Buka asesmen", go: () => bukaRuang(h, a.pid, "ases") }); }
	return out.sort((a, b) => b.at - a.at);
}
/** Hal yang menunggu keputusan dokter pada pasien yang masih aktif. */
export function perluPerhatian(h: HubView, pid = ""): Kerja[] {
	const out: Kerja[] = [], P = cppt(h).patients.filter((p) => (pid ? p.id === pid : !p.done)), A = alur(h), nama = (p: CpptPatient) => (pid ? "" : `, ${nm(h, p)}`), kini = Date.now();
	for (const s of A.susul) { const p = cppt(h).patients.find((x) => x.id === s.pid); if (!p || !terbuka(s) || (pid && s.pid !== pid)) continue; const tj = perluTinjau(s), tl = terlambat(s); if (!tj && !tl && !pid) continue; const r = s.hasil[s.hasil.length - 1]; out.push({ id: "susul:" + s.id, j: "hasil", t: `${s.t}${nama(p)}`, s: tj ? `Hasil masuk ${lamaTeks(r?.ada ?? s.minta)}: ${potong(r?.v ?? "", 60)}` : tl ? `Seharusnya selesai ${wkt(s.kira!)}` : `${NAMA_ST[s.st]}${s.kira ? `, perkiraan ${wkt(s.kira)}` : ""}`, ic: "test-tube", tone: tj ? "red" : tl ? "amber" : "", pid: s.pid, vid: s.vid, at: r?.ada ?? s.minta, st: tj ? "Belum ditinjau" : tl ? "Terlambat" : "Ditunggu", aksi: tj ? "Tinjau hasil" : "Buka", go: () => bukaSusul(h, s.id, () => h.renderPage()) }); }
	for (const p of P) {
		const D = periksaDampak(h, p.id); if (D.length) out.push({ id: "dampak:" + p.id, j: "tinjau", t: `Data berubah${nama(p)}`, s: `${D[0].n} berubah, ${D.reduce((a, u) => a + u.kena.length, 0)} hal masih memakai angka lama`, ic: "git-compare-arrows", tone: "amber", pid: p.id, at: Math.max(...D.map((x) => x.baru.ada)), st: "Perlu ditinjau", aksi: "Lihat dampak", go: () => { pakaiPasien(h, p.id); bukaDampak(h, p.id, () => h.renderPage()); } });
		if (pid || p.id === pidAktif(h)) { const C = konflik(h, p.id); if (C.length) out.push({ id: "konflik:" + p.id, j: "tinjau", t: `${C.length} catatan saling berbeda${nama(p)}`, s: C[0].t, ic: "git-compare", tone: "amber", pid: p.id, at: kini, st: "Perlu diputuskan", aksi: "Periksa", go: () => void import("../alur/ui").then((m) => m.bukaKasusPasien(h, p.id, "konflik")) }); }
		if (pid) for (const q of tanyaan(h, p.id)) out.push({ id: "tanya:" + q.id, j: "tanya", t: q.s, s: `Pertanyaan ditulis ${lamaTeks(q.t)}`, ic: "circle-help", tone: "", pid: p.id, at: q.t, st: "Belum terjawab", aksi: "Buka", go: () => void import("../alur/ui").then((m) => m.bukaKasusPasien(h, p.id, "lanjut")) });
		if (p.ctrl) { const t = Date.parse(p.ctrl + "T00:00:00"), lw = kini - t; if (Number.isFinite(t) && lw > -hr && lw < 14 * hr && !cppt(h).notes.some((n) => n.pid === p.id && n.t >= t)) out.push({ id: "kontrol:" + p.id, j: "kontrol", t: `Kontrol${nama(p)}`, s: lw > hr ? `Lewat ${Math.floor(lw / hr)} hari dari jadwal` : "Dijadwalkan hari ini", ic: "calendar-clock", tone: lw > hr ? "amber" : "", pid: p.id, at: t, st: lw > hr ? "Lewat jadwal" : "Hari ini", aksi: "Buka pasien", go: () => bukaRuang(h, p.id) }); }
	}
	for (const t of jaga(h.plugin).tasks) { if (t.done || t.arc || t.st === "batal" || (pid ? t.pid !== pid : t.due === undefined || t.due > kini + 2 * 36e5)) continue; const p = cppt(h).patients.find((x) => x.id === t.pid), lw = t.due !== undefined && t.due < kini && !t.hari; out.push({ id: "tugas:" + t.id, j: "tugas", t: t.text, s: [p && !pid ? nm(h, p) : "", t.due ? `${lw ? "seharusnya" : "sebelum"} ${wkt(t.due)}` : "tanpa tenggat"].filter(Boolean).join(", "), ic: "list-checks", tone: lw ? "red" : t.pri === "tinggi" ? "amber" : "", pid: t.pid, at: t.due ?? t.t, st: lw ? "Terlambat" : "Belum selesai", aksi: "Selesai", go: () => { t.done = true; t.doneAt = Date.now(); t.ut = Date.now(); h.plugin.requestSave(); void import("./peristiwa").then((m) => m.siar("task:completed", { pid: t.pid ?? "", id: t.id })); h.renderPage(); } }); }
	const U = { red: 0, amber: 1, blue: 2, "": 3 }; return out.sort((a, b) => U[a.tone] - U[b.tone] || a.at - b.at);
}
interface SesiL { judul: string; B: unknown[]; i: number; t0: number; akhir?: boolean }
/** Belajar, latihan, dan sesi alat yang terhenti di tengah. Tidak pernah memuat data pasien. */
export function sesiTerhenti(h: HubView): Kerja[] {
	const x = (h.plugin.data.med as unknown as { x?: Record<string, unknown> }).x ?? {}, out: Kerja[] = [], add = (id: string, t: string, s: string, ic: string, at: number, aksi: string, hal: Page, go: () => void, st = "Terhenti") => { if (Date.now() - at < 14 * hr) out.push({ id, j: "sesi", t, s, ic, tone: "", at, st, aksi, hal, go }); };
	const bc = (x.baca110 as { L?: Baca[] } | undefined)?.L?.[0]; if (bc) add("baca", bc.n, `Bab ${bc.i + 1} dari ${bc.dari}, ${bc.bt}`, "book-open", bc.t, "Lanjutkan membaca", bc.j === "dz" ? "medpenyakit" : "medpf", () => lanjutBaca(h, bc), "Bacaan");
	const d = (x.rehab9 as { p?: { draf?: Draf | null } } | undefined)?.p?.draf; if (d) add("latihan", d.o.title || "Latihan", `${d.lat.filter((l) => l.set.length).length} dari ${d.lat.length} latihan sudah dicatat`, "dumbbell", d.t, "Lanjutkan latihan", "mrehab", () => void Promise.all([import("../rehab/studio/inti"), import("../rehab/studio/langsung")]).then(([m, l]) => { m.S9(h).mode = "p"; m.pergi9(h, { b: "ringkas", s: "", a: "" }); window.setTimeout(() => l.langsung(h, d.o, d), 260); }));
	const rd = x.ronde as { day?: string; order?: string[]; d?: Record<string, { done?: number }> } | undefined, hari = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); if (rd?.day === hari && rd.order?.length) { const s = rd.order.filter((id) => rd.d?.[id]?.done).length; if (s && s < rd.order.length) out.push({ id: "ronde", j: "sesi", t: `Visite, ${s} dari ${rd.order.length} pasien`, s: "Ronde hari ini belum selesai", ic: "route", tone: "blue", at: Date.now(), st: "Berjalan", aksi: "Lanjutkan visite", hal: "mronde", go: () => h.navigate("mronde") }); }
	const sk = (x.f9_belajar as { sk?: { jeda?: { t: number; judul: string; ke: number; dari: number } } } | undefined)?.sk?.jeda; if (sk) add("jahit", sk.judul, `Jahitan ${sk.ke} dari ${sk.dari}, keadaannya tersimpan`, "scissors", sk.t, "Teruskan menjahit", "mbedahlab", () => lanjutSk(h));
	const rl = (x.f9_belajar as { rl?: unknown } | undefined)?.rl as { S?: { rad?: SesiL; alat?: SesiL }; milik?: { osce?: { id: string; st: string; mulai: number; layar: string }; alur?: { dz: string; t: number; L: string[]; s: Record<string, unknown> } } } | undefined;
	if (rl) {
		const r = rl.S?.rad, a = rl.S?.alat, o = rl.milik?.osce, l = rl.milik?.alur, sisa = l ? l.L.filter((k) => !l.s[k]) : [];
		/* nama sesi tidak memuat diagnosis; sesi bertopik menyebut penyakit karena topiknya memang sudah diketahui */ if (r?.B?.length && !r.akhir) add("rad", r.judul, `Citra ${r.i + 1} dari ${r.B.length}, posisi dan jawaban tersimpan`, "scan", r.t0, "Lanjutkan membaca citra", "mradio", () => void import("../rad/halaman").then((m) => m.lanjutSesi(h)));
		if (a?.B?.length && !a.akhir) add("alat", a.judul, `Soal ${a.i + 1} dari ${a.B.length}`, "briefcase-medical", a.t0, "Lanjutkan latihan alat", "malatmedis", () => void import("../il/halaman").then((m) => m.lanjutSesiA(h)));
		if (o && o.layar !== "hasil") add("osce12", "Stasiun OSCE", "Alat, pemeriksaan, citra, dan komunikasi", "clipboard-check", o.mulai, "Lanjutkan stasiun", "malatmedis", () => void import("../rl/osce").then((m) => m.bukaOsce(h)));
		const z = l && sisa.length && sisa.length < l.L.length ? diseaseById(l.dz) : undefined; if (l && z && !(r?.B?.length && !r.akhir) && !(a?.B?.length && !a.akhir)) add("alur12", `Alur ${z.name.replace(/\s*\(.*\)\s*$/, "").toLowerCase()}`, `${l.L.length - sisa.length} dari ${l.L.length} langkah selesai`, "route", l.t, "Langkah berikutnya", "medpenyakit", () => void import("../rl/alur").then((m) => m.jalanA(h)));
	}
	const rk = x.racik as { cur?: { items?: unknown[]; form?: string } } | undefined, n = rk?.cur?.items?.length ?? 0; if (n) out.push({ id: "racik", j: "sesi", t: `Racikan ${n} bahan`, s: rk?.cur?.form ?? "", ic: "flask-round", tone: "", at: Date.now() - 1, st: "Draf", aksi: "Buka racikan", hal: "mracik", go: () => h.navigate("mracik") });
	const pu = x.puyer26 as { items?: { name?: string }[] } | undefined, m = pu?.items?.length ?? 0; if (m) out.push({ id: "puyer", j: "sesi", t: `Puyer ${m} obat`, s: (pu?.items ?? []).slice(0, 2).map((i) => i.name ?? "").join(", "), ic: "flask-conical", tone: "", at: Date.now() - 2, st: "Draf", aksi: "Buka puyer", hal: "mdosis", go: () => h.navigate("mdosis") });
	return out;
}
/** Semua yang bisa dilanjutkan, yang terbaru di atas. */
export const pekerjaan = (h: HubView, pid = ""): Kerja[] => { bersihLaci(h); return [...perluPerhatian(h, pid), ...drafTerbuka(h, pid), ...(pid ? [] : sesiTerhenti(h))]; };
