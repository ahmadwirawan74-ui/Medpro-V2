/** Anamnesis: pilihan pertanyaan, pencarian, dan pertanyaan bebas yang dicocokkan secara lokal. */
import type { Baris } from "../encounter";
import { cocokkan, maksud } from "../cari";
import { GRUP_HX, type GrupHx, type Sikap, type Tanya } from "../tipe";
import { h, kosongkan, tombol } from "./dom";
import type { Konsultasi } from "./konsultasi";

export function tabBicara(K: Konsultasi, el: HTMLElement): () => void {
	const e = K.e, dialog = h("div", "rs-dialog"), pilihan = h("div", "rs-pilihan"), lama = new Set(e.transkrip().map((_, i) => i)); let mati = false, ketik = 0, antre: Baris[] = [], sibuk = false;
	const isian = h("input", "rs-tulis"); isian.type = "text"; isian.placeholder = K.belajar() ? "Cari atau tulis pertanyaan" : "Tulis pertanyaan Anda"; isian.setAttribute("aria-label", "Tulis pertanyaan"); isian.maxLength = 140; const daftar = h("div", "rs-daftar"), grup = h("div", "rs-grup");
	// ------------------------------------------------------------ percakapan
	const gelembung = (b: Baris) => h("div", `rs-baris1 ${b.siapa}`, h("b", "", b.siapa === "dokter" ? "Anda" : K.o.sk.pasien.sapa), h("p", "", b.t), b.tunjuk ? bungkus() : null);
	const bungkus = () => h("div", "rs-bungkus", h("b", "", "OBAT FLU"), h("span", "", "Tiap tablet: paracetamol 500 mg, pseudoefedrin HCl 30 mg, klorfeniramin maleat 2 mg"), h("small", "", "Ilustrasi kemasan, bukan merek asli"));
	const riwayat = () => { kosongkan(dialog); const T = e.transkrip(), semua = K.ui.riwayat, tampil = semua ? T : T.slice(-3); if (!T.length) dialog.append(h("div", "rs-baris1 info", h("p", "", `${K.o.sk.pasien.sapa} sudah duduk di depan Anda. Keluhan di pendaftaran: ${K.o.sk.keluhan.toLowerCase()}.`))); for (const b of tampil) dialog.append(gelembung(b)); dialog.scrollTop = dialog.scrollHeight; };
	/** Tulis huruf demi huruf; klik untuk langsung menampilkan semuanya. */
	const lanjut = () => {
		if (mati) return; const b = antre.shift(); if (!b) { sibuk = false; dialog.dataset.sibuk = "0"; lukisPilihan(); return; } sibuk = true; dialog.dataset.sibuk = "1"; if (!K.ui.riwayat) while (dialog.children.length > 2) dialog.firstElementChild!.remove(); const g = gelembung({ ...b, t: "" }), p = g.querySelector("p")!; dialog.append(g); const pas = b.siapa === "pasien"; if (pas) { K.raut(b.m, 1.4 + b.t.length * 0.04); K.o.dunia?.({ j: "bicara", id: "pasien" }); } else K.o.dunia?.({ j: "bicara", id: "dokter" });
		let n = 0; const f = K.o.sk.pasien.sex === "P" ? 235 : 135, cepat = K.set.tenang ? 999 : pas ? 2 : 4; const maju = () => { if (mati) return; n = Math.min(b.t.length, n + cepat); p.textContent = b.t.slice(0, n); if (pas) { K.hidup.bicara(0.22); if (n % 6 < cepat && /[a-z]/i.test(b.t[n - 1] ?? "")) K.s.bicara(f); } dialog.scrollTop = dialog.scrollHeight; if (n >= b.t.length) { window.clearInterval(ketik); ketik = window.setTimeout(lanjut, pas ? 260 : 200) as unknown as number; } }; window.clearInterval(ketik); ketik = window.setInterval(maju, 42); maju();
	};
	dialog.addEventListener("click", () => { if (!sibuk) return; window.clearInterval(ketik); window.clearTimeout(ketik); antre = []; riwayat(); sibuk = false; dialog.dataset.sibuk = "0"; lukisPilihan(); });
	const ucap = (kerja: () => void, aksi?: Tanya["aksi"]) => { const n = e.transkrip().length; kerja(); const T = e.transkrip(); antre.push(...T.slice(n)); for (let i = n; i < T.length; i++) lama.add(i); if (aksi) window.setTimeout(() => K.hidup.picu(aksi), 900 + Math.random() * 500); if (!sibuk) lanjut(); };
	const tanya = (t: Tanya) => ucap(() => e.kirim("tanya", t.id), t.aksi); const sikap = (s: Sikap) => ucap(() => { if (s.g === "ringkas") { const a = [...e.k.fakta.values()].filter((f) => ["keluhan", "riwayat", "positif"].includes(f.g) && f.s === "ada").slice(0, 7).map((f) => f.t.charAt(0).toLowerCase() + f.t.slice(1)); e.kirim("sikap", s.id, { t: a.length ? `Saya rangkum dulu, ya: ${a.join("; ")}. Betul begitu?` : s.d }); } else e.kirim("sikap", s.id); if (K.belajar() && s.kurang) K.info(s.kurang, "awas"); });
	// ------------------------------------------------------------ pilihan
	const tombolTanya = (t: Tanya) => tombol(t.d, () => tanya(t), { kelas: `rs-ucap${e.k.tanya.has(t.id) ? " sudah" : ""}${K.belajar() && t.p === 2 && !e.k.tanya.has(t.id) ? " penting" : ""}` }), tombolSikap = (s: Sikap) => tombol(s.d, () => sikap(s), { kelas: `rs-ucap${e.k.sikap.has(s.id) ? " sudah" : ""}`, ket: s.n });
	const boleh = (s: Sikap) => (s.g === "salam" ? !e.sudahSalam() : s.g === "ringkas" ? e.k.tanya.size >= 4 : true);
	function lukisPilihan() {
		if (mati) return; kosongkan(grup); kosongkan(daftar); const mandiri = !K.belajar(), G: [string, string][] = [["sikap", "Sapaan dan empati"], ...(Object.entries(GRUP_HX) as [string, string][])];
		if (!mandiri) { for (const [g, n] of G) { const T = g === "sikap" ? e.sk.sikap.filter((s) => boleh(s) || e.k.sikap.has(s.id)) : e.tersedia(g as GrupHx), sisa = g === "sikap" ? T.filter((s) => !e.k.sikap.has(s.id)).length : T.filter((t) => !e.k.tanya.has(t.id)).length; grup.append(tombol(n, () => { K.ui.grup = g; isian.value = ""; lukisPilihan(); }, { aktif: K.ui.grup === g, kelas: "rs-chip", ket: sisa ? String(sisa) : "✓" })); } if (K.ui.grup === "sikap") { for (const s of e.sk.sikap.filter(boleh)) daftar.append(tombolSikap(s)); } else for (const t of [...e.tersedia(K.ui.grup as GrupHx)].sort((a, b) => Number(e.k.tanya.has(a.id)) - Number(e.k.tanya.has(b.id)))) daftar.append(tombolTanya(t)); }
		else { for (const s of e.sk.sikap.filter((x) => boleh(x) && !e.k.sikap.has(x.id))) daftar.append(tombolSikap(s)); if (!daftar.children.length) daftar.append(h("p", "rs-ket", "Tulis pertanyaan dengan kata-kata Anda sendiri.")); }
	}
	const cari = () => { const q = isian.value.trim(); if (!q) { lukisPilihan(); return; } if (!K.belajar()) return; kosongkan(daftar); const c = cocokkan(q, e.tersedia()).slice(0, 6); for (const x of c) daftar.append(tombolTanya(x.t)); if (!c.length) daftar.append(h("p", "rs-ket", "Belum ada pertanyaan yang cocok. Coba kata lain.")); };
	const kirimBebas = () => { const q = isian.value.trim(); if (!q || sibuk) return; const m = maksud(q, e.tersedia()); isian.value = ""; if (m.yakin) { e.kirim("bebas", "b", { t: q, id: m.yakin.id }); tanya(m.yakin); return; } if (m.pilihan.length) { kosongkan(daftar); daftar.append(h("p", "rs-ket", "Maksud Anda yang mana?"), ...m.pilihan.slice(0, 4).map(tombolTanya)); return; } ucap(() => e.kirim("bebas", "b", { t: q, id: null })); K.info("Pertanyaan itu belum ada di kasus ini. Coba tanyakan dengan kata lain."); };
	isian.addEventListener("input", cari); isian.addEventListener("keydown", (ev) => { ev.stopPropagation(); if (ev.key === "Enter") { ev.preventDefault(); kirimBebas(); } else if (ev.key === "Escape") isian.blur(); });
	const bawah = h("div", "rs-tulisbaris", isian, tombol("Tanya", kirimBebas, { kelas: "utama" }), tombol("", () => { K.ui.riwayat = !K.ui.riwayat; riwayat(); el.classList.toggle("riwayat", K.ui.riwayat); }, { ikon: "buku", label: "Riwayat percakapan", kelas: "rs-hanyaa" }));
	pilihan.append(grup, daftar); el.append(h("section", "rs-bicara", dialog, pilihan, bawah)); el.classList.toggle("riwayat", K.ui.riwayat); riwayat(); lukisPilihan();
	return () => { mati = true; window.clearInterval(ketik); window.clearTimeout(ketik); };
}
