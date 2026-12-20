// DESAIN A — MEDPRO CLASSIC+ : identitas MedPro 5.7–6.0 ("Ceria") yang dirapikan.
import { DATA, esc, dosis, sys } from "./util.js";
import { ICON } from "./icons.js";
import { ART } from "./art-lama.js";
const I = (n, s = 22) => ICON(n, s);
const H = DATA.hipertensi, PCT = DATA.obat.paracetamol;

function sidebar(aktif) {
	const grup = DATA.nav.map(([g, items], gi) => `<details class="a-grp" ${gi < 4 ? "open" : ""}><summary>${esc(g)}<span class="a-car"></span></summary>${items.map(([t, ic]) => `<a class="a-nav${t === aktif ? " on" : ""}" data-go="${{ Dashboard: "beranda", Penyakit: "penyakit", Obat: "obat", Resep: "resep" }[t] ?? ""}">${I(ic, 22)}<span>${esc(t)}</span>${t === "Penyakit" || t === "Resep" ? '<i class="a-star">★</i>' : ""}</a>`).join("")}</details>`).join("");
	return `<aside class="a-side">
	<div class="a-brand"><div class="a-logo">${I("jantung", 26)}</div><div><b>MedPro</b><small>Study smarter, be a better doctor</small></div></div>
	<label class="a-sfind">${I("cari", 16)}<input placeholder="Cari menu…"></label>
	<nav class="a-navs">${grup}</nav>
	<div class="a-prog"><svg viewBox="0 0 36 36" width="42" height="42"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="#facc15" stroke-width="4" stroke-dasharray="${DATA.belajar.progres * 94} 94" stroke-linecap="round" transform="rotate(-90 18 18)"/><text x="18" y="22" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${Math.round(DATA.belajar.progres * 100)}%</text></svg><div><b>Progres belajar</b><small>253 dari 815 penyakit</small></div></div>
	</aside>`;
}
function topbar(judul, ic) {
	return `<header class="a-top"><button class="a-menu" aria-label="Menu">☰</button><div class="a-ttl">${I(ic, 26)}<span>${esc(judul)}</span></div>
	<label class="a-gsearch">${I("cari", 18)}<input placeholder="Cari penyakit, obat, kalkulator…"><kbd>Ctrl K</kbd></label>
	<div class="a-mode"><button class="on">${I("buku", 18)}Belajar</button><button>${I("stetoskop", 18)}Klinis</button></div>
	<button class="a-pas">${I("pasien", 20)}<span>Pasien aktif</span></button><div class="a-av">dC</div></header>`;
}
function bottomnav(aktif) {
	const it = [["Beranda", "statistik", "beranda"], ["Pasien", "pasien", ""], ["", "cari", ""], ["Obat", "kapsul", "obat"], ["Menu", "pengaturan", ""]];
	return `<nav class="a-bnav">${it.map(([t, ic, go]) => t ? `<a class="${t === aktif ? "on" : ""}" data-go="${go}">${I(ic, 24)}<span>${t}</span></a>` : `<a class="a-fab" aria-label="Cari">${I("cari", 26)}</a>`).join("")}</nav>`;
}
const shell = (aktif, judul, ic, isi) => `<div class="a-app">${sidebar(aktif)}<div class="a-main">${topbar(judul, ic)}<main class="a-page">${isi}</main></div>${bottomnav(aktif === "Dashboard" ? "Beranda" : aktif)}</div>`;

// ---------- BERANDA ----------
function beranda() {
	const b = DATA.belajar, mx = Math.max(...b.minggu);
	const hari = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
	return shell("Dashboard", "Beranda", "statistik", `
	<section class="a-herorow">
		<div class="a-hero">
			<div class="a-hero-tx"><span class="a-date">${esc(DATA.tanggal)}</span><h1>${esc(DATA.pengguna.sapaan)}, ${esc(DATA.pengguna.nama)}</h1>
			<p>Hari ini: ${DATA.belajar.kartu} kartu jatuh tempo, 1 kasus baru, jaga IGD pukul 19.00.</p>
			<label class="a-hsearch">${I("cari", 20)}<input placeholder="Cari penyakit, obat, anatomi, lab…"></label>
			<div class="a-try">Coba: <a>demam anak</a><a>dosis amoksisilin</a><a>GCS</a><a>hipertensi</a></div></div>
			<div class="a-hero-art">${ART.doctor}</div>
		</div>
		<div class="a-pomo"><div class="a-pomo-h">${I("pomodoro", 22)}<b>Pomodoro</b><span class="a-pill">Mode fokus</span></div>
			<div class="a-pomo-t">25:00</div><small>Fokus belajar, ${b.sesiFokus} sesi hari ini</small>
			<div class="a-pomo-b"><button class="a-btn-w">▶ Mulai</button><span class="a-chip-w on">25/5</span><span class="a-chip-w">50/10</span></div>
			<div class="a-pomo-art">${ART.tomato}</div></div>
	</section>
	<section class="a-card"><div class="a-ch"><h2>Akses cepat</h2><a class="a-more">Atur</a></div>
		<div class="a-quick">${DATA.cepat.map(([t, ic]) => `<a class="a-q" data-go="${{ Penyakit: "penyakit", Obat: "obat", Resep: "resep" }[t] ?? ""}">${I(ic, 40)}<span>${esc(t)}</span></a>`).join("")}</div></section>
	<section class="a-grid">
		<div class="a-col">
			<div class="a-card"><div class="a-ch"><h2>${I("buku", 22)}Lanjutkan belajar</h2><a class="a-more">Semua</a></div>
				${[["Hipertensi esensial", "Kardiovaskular", 0.6, "jantung"], ["Demam tifoid", "Gastrointestinal", 0.25, "lambung"], ["Pneumonia komunitas", "Respirasi", 0.8, "paru"]].map(([t, s, p, ic]) => `<a class="a-cont" data-go="penyakit-baca">${I(ic, 36)}<div><b>${t}</b><small>${s} · ${Math.round(p * 100)}% dibaca</small><i class="a-bar"><i style="width:${p * 100}%"></i></i></div><span class="a-go">›</span></a>`).join("")}</div>
			<div class="a-two">
				<div class="a-card a-case"><div class="a-ch"><h2>${I("stetoskop", 22)}${esc(DATA.kasus.judul)}</h2></div><p>${esc(DATA.kasus.teks)}</p><div class="a-row"><button class="a-btn">Jawab kasus</button><a class="a-link" data-go="penyakit-baca">Baca: ${esc(DATA.kasus.topik)}</a></div></div>
				<div class="a-card"><div class="a-ch"><h2>${I("statistik", 22)}Aktivitas minggu ini</h2></div>
					<div class="a-bars">${b.minggu.map((v, i) => `<div><i style="height:${(v / mx) * 100}%" class="${i === 5 ? "hi" : ""}"></i><small>${hari[i]}</small></div>`).join("")}</div>
					<div class="a-kpi"><span><b>${b.xp}</b>/${b.target} XP</span><span><b>${b.beruntun}</b> hari beruntun</span></div></div>
			</div>
			<div class="a-card a-pearl">${ART.brain}<div><span class="a-tag">Clinical pearl</span><p>${esc(DATA.pearl.teks)}</p></div></div>
		</div>
		<div class="a-col">
			<div class="a-card"><div class="a-ch"><h2>${I("kalender", 22)}Agenda hari ini</h2><a class="a-more">Kalender</a></div>
				<div class="a-week">${["14", "15", "16", "17", "18", "19", "20"].map((d, i) => `<span class="${i === 6 ? "on" : ""}"><small>${hari[i]}</small>${d}</span>`).join("")}</div>
				<ol class="a-tl">${DATA.agenda.map((a) => `<li class="k-${a.k}"><time>${a.j}</time><span>${esc(a.t)}</span></li>`).join("")}</ol></div>
			<div class="a-card a-fc"><svg viewBox="0 0 36 36" width="74" height="74"><circle cx="18" cy="18" r="15" fill="none" stroke="#fef3c7" stroke-width="5"/><circle cx="18" cy="18" r="15" fill="none" stroke="#f59e0b" stroke-width="5" stroke-dasharray="60 94" stroke-linecap="round" transform="rotate(-90 18 18)"/><text x="18" y="22" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">${b.kartu}</text></svg><div><b>Flashcard jatuh tempo</b><small>${b.kartu} kartu · ±9 menit</small><button class="a-btn a-btn-y">Mulai ulang</button></div></div>
			<div class="a-card a-today">${I("kapsul", 40)}<div><span class="a-tag t">Obat hari ini</span><b>Amlodipin</b><small>CCB dihidropiridin · dewasa ${dosis(DATA.obat.amlodipin.regs[0]).utama} ${dosis(DATA.obat.amlodipin.regs[0]).kapan}</small></div></div>
			<div class="a-card"><div class="a-ch"><h2>${I("favorit", 22)}Favorit</h2></div><div class="a-favs">${DATA.favorit.map((f) => `<a>${I(f.ic, 28)}<span>${esc(f.t)}</span></a>`).join("")}</div></div>
		</div>
	</section>`);
}

// ---------- PENYAKIT (indeks) ----------
function penyakit() {
	return shell("Penyakit", "Penyakit", "buku", `
	<section class="a-banner blue"><div><span class="a-pill w">${I("buku", 16)} Database medis</span><h1>Penyakit</h1><p>${DATA.hitung.penyakit} penyakit · label kompetensi SKDI · diagnosis banding · algoritme</p>
		<label class="a-hsearch">${I("cari", 20)}<input placeholder="Cari penyakit, gejala, ICD…"></label></div><div class="a-banner-art">${ART.heart}</div></section>
	<div class="a-chips"><span class="on">Semua</span><span>SKDI 4</span><span>SKDI 3B</span><span>SKDI 3A</span><span>SKDI 2</span><span>SKDI 1</span><span class="a-sep"></span><span>${I("favorit", 16)} Favorit · 6</span><span>${I("kalender", 16)} Terakhir</span></div>
	<section class="a-card"><div class="a-ch"><h2>Sistem organ</h2><small>Pilih untuk menyaring</small></div>
		<div class="a-sys">${DATA.sistem.map((s) => `<a>${I(s.ic, 44)}<b>${esc(s.t)}</b><small>${s.n} penyakit</small></a>`).join("")}</div></section>
	<section class="a-two">
		<div class="a-card"><div class="a-ch"><h2>${I("kalender", 22)}Terakhir dipelajari</h2></div>${DATA.penyakit.slice(0, 3).map((p) => `<a class="a-cont" data-go="penyakit-baca">${I(sys(p.sys).ic, 32)}<div><b>${esc(p.name)}</b><small>${esc(p.icd)} · ${esc(sys(p.sys).t)}</small></div><span class="a-go">›</span></a>`).join("")}</div>
		<div class="a-card"><div class="a-ch"><h2>${I("favorit", 22)}Favorit</h2></div>${DATA.penyakit.slice(3, 6).map((p) => `<a class="a-cont">${I(sys(p.sys).ic, 32)}<div><b>${esc(p.name)}</b><small>${esc(p.icd)} · ${esc(sys(p.sys).t)}</small></div><span class="a-go">›</span></a>`).join("")}</div>
	</section>
	<section class="a-card"><div class="a-ch"><h2>Daftar penyakit</h2><small>${DATA.penyakit.length} dari ${DATA.hitung.penyakit} ditampilkan</small></div>
		<div class="a-list">${DATA.penyakit.map((p) => `<a class="a-li" data-go="penyakit-baca">${I(sys(p.sys).ic, 30)}<b>${esc(p.name)}</b><span class="a-icd">${esc(p.icd)}</span><span class="a-skdi l${String(p.lvl).replace(/\W/g, "")}">SKDI ${esc(p.lvl)}</span><i class="a-star2">☆</i></a>`).join("")}</div></section>`);
}

// ---------- BACA PENYAKIT ----------
function penyakitBaca() {
	const sub = ["Ringkasan", "Gambaran klinis", "Diagnosis", "Tatalaksana", "Diagnosis banding", "Algoritme", "Rujukan", "Referensi"];
	const sum = [["Klinis kunci", H.klinis[0], "kuning", "stetoskop"], ["Diagnosis", H.dx[0], "biru", "lab"], ["Terapi utama", H.farm[1], "hijau", "kapsul"], ["Rujuk bila", H.rujuk[0], "merah", "ambulans"]];
	return shell("Penyakit", "Penyakit", "buku", `
	<div class="a-crumb"><a data-go="penyakit">‹ Penyakit</a><span>/</span><span>Kardiovaskular</span><div class="a-acts"><button>${I("favorit", 18)}Favorit</button><button>${I("osce", 18)}Tandai dipelajari</button><button>${I("interaksi", 18)}Bandingkan</button><button class="pri" data-go="resep">${I("resep", 18)}Tulis resep</button></div></div>
	<article class="a-read">
		<header class="a-dzh">${I("jantung", 64)}<div><span class="a-kick">Sistem kardiovaskular · ICD-10 ${esc(H.icd)}</span><h1>${esc(H.name)}</h1><small>${esc(H.en)}</small>
		<div class="a-tags"><span class="a-skdi l4">SKDI ${H.lvl} · tuntas di layanan primer</span><span class="a-tagc">${H.rx.length} resep contoh</span><span class="a-tagc">${H.pf.length} langkah PF</span></div></div>
		<div class="a-ring"><svg viewBox="0 0 36 36" width="58" height="58"><circle cx="18" cy="18" r="15" fill="none" stroke="#e0e7ff" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="#4f46e5" stroke-width="4" stroke-dasharray="56 94" stroke-linecap="round" transform="rotate(-90 18 18)"/><text x="18" y="22" text-anchor="middle" font-size="9" font-weight="800" fill="#3730a3">60%</text></svg><small>dibaca</small></div></header>
		<nav class="a-jump">${sub.map((s, i) => `<a class="${i === 0 ? "on" : ""}">${s}</a>`).join("")}</nav>
		<div class="a-def"><span class="a-tag">Intinya</span><p>${esc(H.def)}</p></div>
		<div class="a-sum">${sum.map(([t, x, c, ic]) => `<div class="a-sc ${c}"><div class="a-sch">${I(ic, 26)}<b>${t}</b></div><p>${esc(x)}</p></div>`).join("")}</div>
		<div class="a-callout red">${I("igd", 30)}<div><b>Rujuk segera bila</b><p>${esc(H.rujuk[0])}</p></div></div>
		<h2>Gambaran klinis</h2><ul>${H.klinis.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
		<h2>Diagnosis</h2><ul>${H.dx.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
		<div class="a-callout blue">${I("lab", 30)}<div><b>Pemeriksaan penunjang</b><p>${esc(H.lab.join(" "))}</p></div></div>
		<h2>Tatalaksana</h2>
		<div class="a-tx"><div class="a-txc g">${I("favorit", 26)}<b>Non-farmakologi</b><ul>${H.non.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
		<div class="a-txc b">${I("kapsul", 26)}<b>Farmakologi</b><ol>${H.farm.slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div></div>
		<h2>Algoritme</h2>
		<div class="a-flow"><div class="n">TD klinik ≥ 140/90 pada ≥ 2 kunjungan<br><small>atau konfirmasi TD rumah/ABPM</small></div><i></i><div class="n">Nilai risiko kardiovaskular & kerusakan organ target</div><i></i>
		<div class="a-fork"><div class="n y">Derajat 1, risiko rendah<br><small>Modifikasi gaya hidup 3–6 bulan</small></div><div class="n r">Derajat 2, atau risiko tinggi / HMOD / DM / PGK<br><small>Mulai obat, umumnya kombinasi dua obat</small></div></div></div>
		<p class="a-note">Algoritme diringkas dari bagian farmakologi di database MedPro; bukan pengganti pedoman lengkap.</p>
		<h2>Diagnosis banding</h2><table class="a-tbl"><thead><tr><th>Diagnosis banding</th><th>Yang perlu dipastikan</th></tr></thead><tbody>${H.ddx.map((x, i) => `<tr><td><b>${esc(x)}</b></td><td>${["Konfirmasi dengan TD rumah atau ABPM", "Cari petunjuk ginjal, endokrin, OSA, obat", "Ukur ulang setelah keluhan reda", "Pakai manset sesuai lingkar lengan"][i] ?? ""}</td></tr>`).join("")}</tbody></table>
		<h2>Referensi</h2><ol class="a-ref">${H.src.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
	</article>`);
}

// ---------- OBAT ----------
const FORM = { tab: "tablet", syr: "sirup", drop: "tetes", inf: "infus", supp: "supositoria", cap: "kapsul", inj: "injeksi" };
function obat() {
	const dw = PCT.regs.filter((r) => r.who === "dewasa").map(dosis), an = PCT.regs.filter((r) => r.who === "anak").map(dosis);
	const blok = (t, L, c) => `<div class="a-dose ${c}"><div class="a-doseh">${I(c === "an" ? "bayi" : "pasien", 30)}<b>${t}</b></div>${L.map((d) => `<div class="a-dr"><small>${esc(d.label)} · ${esc(d.rute)}</small><div class="a-dbig">${esc(d.utama)}</div><span>${esc(d.kapan)}</span>${d.maks ? `<em>${esc(d.maks)}</em>` : ""}${d.catatan ? `<p>${esc(d.catatan)}</p>` : ""}</div>`).join("")}</div>`;
	return shell("Obat", "Obat & farmakologi", "kapsul", `
	<div class="a-crumb"><a>‹ Obat</a><span>/</span><span>Analgesik</span><div class="a-acts"><button>${I("favorit", 18)}Favorit</button><button>${I("interaksi", 18)}Cek interaksi</button><button>${I("kalkulator", 18)}Hitung dosis</button><button class="pri" data-go="resep">${I("resep", 18)}Tulis resep</button></div></div>
	<section class="a-banner teal"><div><span class="a-pill w">${esc(PCT.cls)}</span><h1>${esc(PCT.name)}</h1><p>Nama lain: ${esc((PCT.alias ?? []).slice(0, 4).join(", "))}</p>
		<div class="a-forms">${PCT.preps.map((p) => `<span>${I(FORM[p.form] ?? "tablet", 26)}${esc(p.label)}</span>`).join("")}</div></div><div class="a-banner-art">${ART.pill}</div></section>
	<div class="a-doses">${blok("Dosis dewasa", dw, "dw")}${blok("Dosis anak", an, "an")}</div>
	<div class="a-safe">
		<div class="a-sf r">${I("igd", 28)}<b>Kontraindikasi</b><ul>${PCT.ci.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
		<div class="a-sf p">${I("rahim", 28)}<b>Kehamilan</b><p>${esc(PCT.preg)}</p></div>
		<div class="a-sf o">${I("ginjal", 28)}<b>Gangguan ginjal</b><p>${esc(PCT.renal)}</p></div>
		<div class="a-sf b">${I("hati", 28)}<b>Gangguan hati</b><p>${esc(PCT.hepar)}</p></div>
	</div>
	<div class="a-callout red">${I("igd", 30)}<div><b>Peringatan</b><ul>${PCT.warn.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>
	<div class="a-two">
		<div class="a-card"><div class="a-ch"><h2>${I("osce", 22)}Indikasi & cara pakai</h2></div><div class="a-tagsw">${PCT.ind.map((x) => `<span>${esc(x)}</span>`).join("")}</div><p>${esc(PCT.how)}</p></div>
		<div class="a-card"><div class="a-ch"><h2>${I("mikroskop", 22)}Efek samping</h2></div><ul>${PCT.se.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
	</div>
	<div class="a-two">
		<div class="a-card a-anti">${I("antidot", 40)}<div><b>Antidot</b><p>${esc(PCT.antidote)}</p></div></div>
		<div class="a-card"><div class="a-ch"><h2>${I("pasien", 22)}Edukasi pasien</h2></div><ul>${(PCT.edu ?? []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
	</div>`);
}

// ---------- RESEP ----------
function resep() {
	const R = DATA.resep, P = DATA.pasien;
	return shell("Resep", "Resep", "resep", `
	<div class="a-rx">
		<section class="a-rxw">
			<div class="a-pt">${I("pasien", 40)}<div><b>${esc(P.nama)}</b><small>${esc(P.umur)} · ${esc(P.bb)} · <span class="a-ok">${esc(P.alergi)}</span></small></div><button class="a-ghost">Ganti pasien</button></div>
			<label class="a-fld"><span>Diagnosis</span><input value="${esc(R.dx)}"></label>
			<label class="a-osearch">${I("cari", 20)}<input placeholder="Tambah obat: ketik nama, golongan, atau indikasi…"><span class="a-sugg"><a>Amoksisilin</a><a>Omeprazol</a><a>Setirizin</a></span></label>
			<div class="a-rxt"><div class="a-rxh"><span>Obat</span><span>Dosis</span><span>Frekuensi</span><span>Durasi</span><span>Signa</span><span>Jml</span><span></span></div>
			${R.items.map((x, i) => `<div class="a-rxr${i === 0 ? " open" : ""}"><span class="a-rxo">${I(x.ic, 30)}<span><b>${esc(x.obat)}</b><small>${esc(x.sed)}</small></span></span>${[["Dosis", x.dosis, ""], ["Frekuensi", x.frek, ""], ["Durasi", x.durasi, ""], ["Signa", x.signa, "sig"], ["Jumlah", x.jml, "jml"]].map(([l, v, c]) => `<label class="a-cell ${c}"><small>${l}</small><input class="${c}" value="${esc(v)}"></label>`).join("")}<button class="a-dots" aria-label="Opsi">⋯</button></div>`).join("")}
			<div class="a-rxadd"><button class="a-ghost">+ Tambah obat</button><button class="a-ghost">Racikan / puyer…</button></div></div>
			<div class="a-check"><div class="a-ch"><h2>${I("antidot", 22)}Pemeriksaan keamanan</h2><span class="a-pill g">Aman dengan catatan</span></div>
				${R.cek.map((c) => `<div class="a-ck ${c.lvl}"><i></i>${esc(c.t)}</div>`).join("")}</div>
			<div class="a-rxbar"><button class="a-ghost">Simpan draf</button><button class="a-btn">Cetak / PDF</button><button class="a-btn a-btn-g">Kirim WhatsApp</button></div>
		</section>
		<aside class="a-paper"><div class="a-ph"><b>dr. Contoh</b><small>SIP: FIKTIF · Puskesmas Contoh</small></div><div class="a-pdate">20 Desember 2026</div>
			${R.items.map((x) => `<div class="a-pr"><span class="rx">R/</span><div><b>${esc(x.obat)} ${esc(x.sed)}</b> No. ${esc(x.jml)}<br><i>${esc(x.signa)}</i></div></div>`).join("")}
			<div class="a-pfoot">Pro: ${esc(P.nama)} (${esc(P.umur)})</div><small class="a-pnote">Pratinjau resep · data fiktif</small></aside>
	</div>`);
}

export function render(p) { return ({ beranda, penyakit, "penyakit-baca": penyakitBaca, obat, resep })[p]?.() ?? beranda(); }
