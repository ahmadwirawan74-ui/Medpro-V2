// DESAIN C — MEDPRO PROFESSIONAL COMPACT : produktivitas desktop, tabel ringkas, navigasi cepat, ikon medis berwarna.
import { DATA, esc, dosis, sys } from "./util.js";
import { ICON } from "./icons.js";
const I = (n, s = 20) => ICON(n, s);
const H = DATA.hipertensi, PCT = DATA.obat.paracetamol;
const GO = { Dashboard: "beranda", Penyakit: "penyakit", Obat: "obat", Resep: "resep" };

function sidebar(aktif) {
	return `<aside class="c-side">
	<div class="c-fav"><span>Favorit</span>${["Penyakit", "Obat", "Resep", "Kalkulator"].map((t) => `<a class="${t === aktif ? "on" : ""}" data-go="${GO[t] ?? ""}">${I({ Penyakit: "buku", Obat: "kapsul", Resep: "resep", Kalkulator: "kalkulator" }[t], 20)}${t}</a>`).join("")}</div>
	${DATA.nav.map(([g, items], gi) => `<details ${gi < 3 ? "open" : ""}><summary>${esc(g)}<i></i></summary>${items.map(([t, ic]) => `<a class="${t === aktif ? "on" : ""}" data-go="${GO[t] ?? ""}">${I(ic, 20)}<span>${esc(t)}</span>${t === "Pasien" ? '<em>3</em>' : t === "Flashcard" ? '<em class="y">18</em>' : ""}</a>`).join("")}</details>`).join("")}
	<div class="c-hist"><span>Riwayat</span>${DATA.terakhir.map((r) => `<a>${I(r.ic, 18)}${esc(r.t)}</a>`).join("")}</div></aside>`;
}
function topbar(crumb) {
	return `<header class="c-top"><div class="c-brand">${I("jantung", 24)}<b>MedPro</b></div><div class="c-crumb">${crumb}</div>
	<label class="c-gs">${I("cari", 16)}<input placeholder="Cari penyakit, obat, kalkulator, pasien…"><kbd>Ctrl K</kbd></label>
	<div class="c-seg"><button class="on">Belajar</button><button>Klinis</button></div>
	<button class="c-pomo">${I("pomodoro", 18)}25:00</button><div class="c-av">dC</div></header>`;
}
function tabs(aktif) { return `<nav class="c-tabs">${[["Beranda", "statistik", "beranda"], ["Penyakit", "buku", "penyakit"], ["Obat", "kapsul", "obat"], ["Resep", "resep", "resep"], ["Menu", "pengaturan", ""]].map(([t, ic, go]) => `<a class="${t === aktif || (aktif === "Dashboard" && t === "Beranda") ? "on" : ""}" data-go="${go}">${I(ic, 22)}<span>${t}</span></a>`).join("")}</nav>`; }
const shell = (aktif, crumb, isi) => `${topbar(crumb)}<div class="c-app">${sidebar(aktif)}<main class="c-page">${isi}</main></div>${tabs(aktif)}`;
const sec = (t, ic, body, extra = "", cls = "") => `<section class="c-sec ${cls}"><h3>${ic ? I(ic, 18) : ""}${t}${extra ? `<span>${extra}</span>` : ""}</h3>${body}</section>`;

// ---------- BERANDA ----------
function beranda() {
	const b = DATA.belajar, mx = Math.max(...b.minggu);
	const spark = b.minggu.map((v, i) => `${i * 20},${26 - (v / mx) * 24}`).join(" ");
	return shell("Dashboard", "Beranda", `
	<div class="c-hello"><div><h1>${esc(DATA.pengguna.sapaan)}, ${esc(DATA.pengguna.nama)}</h1><small>${esc(DATA.tanggal)}</small></div>
		<div class="c-kpis">${[["XP hari ini", `${b.xp}/${b.target}`, "statistik"], ["Beruntun", `${b.beruntun} hari`, "favorit"], ["Kartu jatuh tempo", b.kartu, "flashcard"], ["Materi dibaca", `${Math.round(b.progres * 100)}%`, "buku"]].map(([l, v, ic]) => `<div>${I(ic, 22)}<span><b>${v}</b><small>${l}</small></span></div>`).join("")}<div class="c-spk"><svg viewBox="0 0 120 28" width="120" height="28"><polyline points="${spark}" fill="none" stroke="#2563eb" stroke-width="2"/></svg><small>7 hari</small></div></div></div>
	${sec("Akses cepat", "", `<div class="c-quick">${DATA.cepat.map(([t, ic]) => `<a data-go="${GO[t] ?? ""}">${I(ic, 26)}<span>${esc(t)}</span></a>`).join("")}</div>`, "Atur")}
	<div class="c-cols">
		<div>
			${sec("Lanjutkan belajar", "buku", `<table class="c-t c-hide2"><thead><tr><th>Materi</th><th>Sistem</th><th>Progres</th><th></th></tr></thead><tbody>${[["Hipertensi esensial", "kardio", 0.6], ["Demam tifoid", "gi", 0.25], ["Pneumonia komunitas", "respirasi", 0.8], ["Diabetes melitus tipe 2", "endokrin", 0.4]].map(([t, s, p]) => `<tr data-go="penyakit-baca"><td>${I(sys(s).ic, 20)}<b>${t}</b></td><td>${esc(sys(s).t)}</td><td><span class="c-pb"><i style="width:${p * 100}%"></i></span>${Math.round(p * 100)}%</td><td class="c-ar">›</td></tr>`).join("")}</tbody></table>`, "Semua")}
			${sec("Kasus klinis hari ini", "stetoskop", `<p class="c-p">${esc(DATA.kasus.teks)}</p><div class="c-bt"><button class="c-b pri">Jawab</button><button class="c-b" data-go="penyakit-baca">Baca ${esc(DATA.kasus.topik)}</button></div>`)}
			${sec("Clinical pearl", "mikroskop", `<p class="c-p">${esc(DATA.pearl.teks)}</p>`)}
		</div>
		<div>
			${sec("Agenda", "kalender", `<table class="c-t c-ag"><tbody>${DATA.agenda.map((a) => `<tr><td class="c-tm">${a.j}</td><td><i class="c-dot k-${a.k}"></i>${esc(a.t)}</td></tr>`).join("")}</tbody></table>`, "Minggu, 20 Des")}
			${sec("Flashcard", "flashcard", `<div class="c-fc"><b>${b.kartu}</b><span>kartu jatuh tempo<br><small>±9 menit · 4 dek</small></span><button class="c-b pri">Mulai</button></div>`)}
			${sec("Obat hari ini", "kapsul", `<dl class="c-dl"><dt>Amlodipin</dt><dd>${esc(DATA.obat.amlodipin.cls)}</dd><dt>Dewasa</dt><dd>${dosis(DATA.obat.amlodipin.regs[0]).utama} ${dosis(DATA.obat.amlodipin.regs[0]).kapan}</dd></dl>`)}
			${sec("Favorit", "favorit", `<div class="c-favs">${DATA.favorit.map((f) => `<a>${I(f.ic, 20)}${esc(f.t)}</a>`).join("")}</div>`)}
		</div>
	</div>`);
}

// ---------- PENYAKIT ----------
function penyakit() {
	return shell("Penyakit", "Referensi medis › Penyakit", `
	<div class="c-ph"><h1>${I("buku", 26)}Penyakit <small>${DATA.hitung.penyakit}</small></h1><div class="c-bt"><button class="c-b">Bandingkan</button><button class="c-b">Ekspor</button></div></div>
	<div class="c-filt"><label class="c-gs">${I("cari", 16)}<input placeholder="Cari nama, gejala, ICD-10…"></label>
		<select><option>Semua sistem</option></select><div class="c-chk">${["4", "3B", "3A", "2", "1"].map((l, i) => `<label><input type="checkbox" ${i < 1 ? "checked" : ""}>SKDI ${l}</label>`).join("")}</div><label class="c-tg"><input type="checkbox">Hanya favorit</label></div>
	<div class="c-sysbar">${DATA.sistem.map((s, i) => `<a class="${i === 0 ? "on" : ""}">${I(s.ic, 22)}<span>${esc(s.t)}</span><em>${s.n}</em></a>`).join("")}</div>
	<table class="c-t c-big"><thead><tr><th style="width:34%">Penyakit</th><th>ICD-10</th><th>Sistem</th><th>SKDI</th><th>Ringkasan</th><th></th></tr></thead><tbody>
	${DATA.penyakit.map((p, i) => `<tr data-go="penyakit-baca"${i === 0 ? ' class="sel"' : ""}><td>${I(sys(p.sys).ic, 22)}<b>${esc(p.name)}</b></td><td class="c-mono">${esc(p.icd)}</td><td>${esc(sys(p.sys).t)}</td><td><span class="c-sk l${String(p.lvl).replace(/\W/g, "")}">${esc(p.lvl)}</span></td><td class="c-sum">${esc(p.def)}…</td><td class="c-fv">${i < 3 ? "★" : "☆"}</td></tr>`).join("")}
	</tbody></table><div class="c-pg"><span>Menampilkan 1–${DATA.penyakit.length} dari ${DATA.hitung.penyakit}</span><span>‹ 1 2 3 … 55 ›</span></div>`);
}

// ---------- BACA ----------
function penyakitBaca() {
	const toc = ["Ringkasan", "Klinis", "Diagnosis", "Penunjang", "Tatalaksana", "Algoritme", "Diagnosis banding", "Rujukan", "Referensi"];
	return shell("Penyakit", `Penyakit › Kardiovaskular › <b>${esc(H.name)}</b>`, `
	<div class="c-rh"><div class="c-rt">${I("jantung", 40)}<div><h1>${esc(H.name)}</h1><small>${esc(H.en)}</small></div></div>
		<div class="c-bt"><button class="c-b">☆ Favorit</button><button class="c-b">Tandai dipelajari</button><button class="c-b">Bandingkan</button><button class="c-b pri" data-go="resep">Tulis resep</button></div></div>
	<table class="c-facts"><tbody><tr><th>ICD-10</th><td class="c-mono">${esc(H.icd)}</td><th>Kompetensi</th><td><span class="c-sk l4">SKDI ${H.lvl}</span> tuntas di layanan primer</td><th>Sistem</th><td>Kardiovaskular</td><th>Dibaca</th><td><span class="c-pb"><i style="width:60%"></i></span>60%</td></tr></tbody></table>
	<nav class="c-toc">${toc.map((t, i) => `<a class="${i === 0 ? "on" : ""}">${t}</a>`).join("")}</nav>
	<article class="c-art">
		<p class="c-lead"><b>Definisi.</b> ${esc(H.def)}</p>
		<div class="c-alert">${I("ambulans", 22)}<div><b>Rujuk bila:</b> ${esc(H.rujuk[0])}</div></div>
		<h2>Gambaran klinis</h2><ul>${H.klinis.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
		<h2>Diagnosis</h2><ul>${H.dx.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
		<h2>Pemeriksaan penunjang</h2><p>${esc(H.lab.join(" "))}</p>
		<h2>Tatalaksana</h2>
		<table class="c-t c-steps"><thead><tr><th style="width:110px">Langkah</th><th>Tindakan</th></tr></thead><tbody>
		<tr><td><span class="c-tag g">Semua pasien</span></td><td>${esc(H.non.join(" "))}</td></tr>
		${H.farm.slice(0, 4).map((x, i) => `<tr><td><span class="c-tag b">Farmako ${i + 1}</span></td><td>${esc(x)}</td></tr>`).join("")}</tbody></table>
		<h2>Algoritme</h2>
		<div class="c-flow"><span>TD ≥ 140/90 pada ≥ 2 kunjungan / TD rumah / ABPM</span><i>→</i><span>Nilai risiko KV & HMOD</span><i>→</i><span class="y">Derajat 1, risiko rendah: gaya hidup 3–6 bulan</span><span class="r">Derajat 2 atau risiko tinggi: mulai obat (umumnya kombinasi)</span></div>
		<h2>Diagnosis banding</h2>
		<table class="c-t"><thead><tr><th>Diagnosis</th><th>Yang perlu dipastikan</th></tr></thead><tbody>${H.ddx.map((x, i) => `<tr><td><b>${esc(x)}</b></td><td>${["Konfirmasi dengan TD rumah atau ABPM", "Cari petunjuk ginjal, endokrin, OSA, obat", "Ukur ulang setelah keluhan reda", "Pakai manset sesuai lingkar lengan"][i]}</td></tr>`).join("")}</tbody></table>
		<h2>Referensi</h2><ol class="c-ref">${H.src.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
	</article>`);
}

// ---------- OBAT ----------
const FORM = { tab: "tablet", syr: "sirup", drop: "tetes", inf: "infus", supp: "supositoria" };
function obat() {
	return shell("Obat", `Obat › Analgesik › <b>${esc(PCT.name)}</b>`, `
	<div class="c-rh"><div class="c-rt">${I("tablet", 40)}<div><h1>${esc(PCT.name)}</h1><small>${esc(PCT.cls)} · ${esc((PCT.alias ?? []).slice(0, 3).join(", "))}</small></div></div>
		<div class="c-bt"><button class="c-b">☆ Favorit</button><button class="c-b">Cek interaksi</button><button class="c-b">Hitung dosis</button><button class="c-b pri" data-go="resep">Tulis resep</button></div></div>
	<div class="c-forms">${PCT.preps.map((p) => `<span>${I(FORM[p.form] ?? "tablet", 22)}${esc(p.label)}</span>`).join("")}</div>
	<div class="c-cols w">
		<div>
			${sec("Dosis", "kalkulator", `<table class="c-t c-dose"><thead><tr><th>Populasi</th><th>Indikasi / rute</th><th>Dosis</th><th>Interval</th><th>Batas</th></tr></thead><tbody>${PCT.regs.map((r) => { const d = dosis(r); return `<tr class="${r.who}"><td><span class="c-tag ${r.who === "anak" ? "o" : "b"}">${r.who === "anak" ? "Anak" : "Dewasa"}</span></td><td>${esc(d.label)}<small>${esc(d.rute)}</small></td><td><b>${esc(d.utama)}</b></td><td>${esc(d.kapan)}</td><td class="c-max">${esc(d.maks)}</td></tr>${d.catatan ? `<tr class="c-noter"><td></td><td colspan="4">${esc(d.catatan)}</td></tr>` : ""}`; }).join("")}</tbody></table>`)}
			${sec("Peringatan", "igd", `<ul class="c-ul">${PCT.warn.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`, "", "warn")}
			${sec("Indikasi & cara pakai", "osce", `<p class="c-p"><b>${esc(PCT.ind.join(" · "))}.</b> ${esc(PCT.how)}</p>`)}
		</div>
		<div>
			${sec("Keamanan", "antidot", `<table class="c-t c-safe"><tbody>
				<tr><td><i class="c-st r"></i>Kontraindikasi</td><td>${esc(PCT.ci.join("; "))}</td></tr>
				<tr><td><i class="c-st g"></i>Kehamilan</td><td>${esc(PCT.preg)}</td></tr>
				<tr><td><i class="c-st y"></i>Ginjal</td><td>${esc(PCT.renal)}</td></tr>
				<tr><td><i class="c-st o"></i>Hati</td><td>${esc(PCT.hepar)}</td></tr>
				<tr><td><i class="c-st b"></i>Antidot</td><td>${esc(PCT.antidote)}</td></tr></tbody></table>`)}
			${sec("Efek samping", "mikroskop", `<ul class="c-ul">${PCT.se.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`)}
			${sec("Edukasi pasien", "pasien", `<ul class="c-ul">${(PCT.edu ?? []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`)}
		</div>
	</div>`);
}

// ---------- RESEP ----------
function resep() {
	const R = DATA.resep, P = DATA.pasien;
	return shell("Resep", "Klinis › Resep › <b>Draf baru</b>", `
	<div class="c-rxh"><div class="c-ptl">${I("pasien", 30)}<div><b>${esc(P.nama)}</b> · ${esc(P.umur)} · ${esc(P.bb)}<small>${esc(P.alergi)}</small></div></div>
		<label class="c-dxf"><span>Diagnosis</span><input value="${esc(R.dx)}"></label>
		<div class="c-bt"><button class="c-b">Pratinjau (P)</button><button class="c-b">Simpan draf</button><button class="c-b pri">Cetak / PDF</button></div></div>
	<div class="c-safebar">${I("antidot", 20)}<b>Pemeriksaan keamanan:</b><span class="c-ok">2 aman</span><span class="c-warn">1 catatan: ${esc(R.cek[0].t)}</span></div>
	<table class="c-t c-rx"><thead><tr><th style="width:28px">#</th><th style="width:22%">Obat</th><th>Dosis</th><th>Frekuensi</th><th>Durasi</th><th style="width:22%">Signa</th><th>Jumlah</th><th></th></tr></thead><tbody>
	${R.items.map((x, i) => `<tr><td class="c-n">${i + 1}</td><td>${I(x.ic, 20)}<b>${esc(x.obat)}</b> <small>${esc(x.sed)}</small></td>${[x.dosis, x.frek, x.durasi].map((v) => `<td><input value="${esc(v)}"></td>`).join("")}<td><input class="sig" value="${esc(x.signa)}"></td><td><input value="${esc(x.jml)}" class="c-num"></td><td class="c-ar">⋯</td></tr>`).join("")}
	<tr class="c-new"><td class="c-n">4</td><td colspan="7"><label class="c-gs in">${I("cari", 16)}<input placeholder="Ketik nama obat lalu Enter… (Tab untuk pindah kolom)"></label></td></tr></tbody></table>
	<div class="c-rxf"><a>+ Racikan / puyer</a><a>Salin dari resep sebelumnya</a><a>Templat: Hipertensi derajat 2</a><span class="c-keys"><kbd>Enter</kbd> tambah <kbd>Tab</kbd> kolom berikut <kbd>P</kbd> pratinjau</span></div>`);
}
export function render(p) { return ({ beranda, penyakit, "penyakit-baca": penyakitBaca, obat, resep })[p]?.() ?? beranda(); }
