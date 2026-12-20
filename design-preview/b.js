// DESAIN B v2 — MEDPRO COLORFUL CLINICAL
// Warna kategori organ, bento asimetris, sidebar tiga mode (lebar · ringkas · sembunyi), interaksi nyata.
import { DATA, esc, dosis, sys } from "./util.js";
import { ICON } from "./icons.js";
const I = (n, s = 24, g) => ICON(n, s, g);
const H = DATA.hipertensi, PCT = DATA.obat.paracetamol;
const OC = { kardio: "#e11d48", respirasi: "#db2777", saraf: "#c026d3", gi: "#ea580c", muskulo: "#78716c", endokrin: "#7c3aed", hemato: "#dc2626", kulit: "#d97706", ginjal: "#ea580c", reproduksi: "#db2777", psikiatri: "#7c3aed", indra: "#0284c7", forensik: "#475569" };
const GO = { Dashboard: "beranda", Penyakit: "penyakit", Obat: "obat", Resep: "resep" };
const st = (k, v) => { try { if (v === undefined) return localStorage.getItem("mpb-" + k); localStorage.setItem("mpb-" + k, v); } catch { return null; } };
const UI = { side: st("side") || "lebar", filt: { sys: "", lvl: "", q: "" }, rx: null };

// ---------- SIDEBAR ----------
function sidebar(aktif) {
	const fav = [["Penyakit", "buku"], ["Obat", "kapsul"], ["Resep", "resep"], ["Kalkulator", "kalkulator"]];
	const item = (t, ic, badge = "") => `<a class="b-si${t === aktif ? " on" : ""}" data-go="${GO[t] ?? ""}" title="${esc(t)}"><span class="b-sic">${I(ic, 30)}</span><span class="b-sl">${esc(t)}</span>${badge}</a>`;
	return `<aside class="b-side" aria-label="Navigasi utama">
	<div class="b-sh"><a class="b-brand" data-go="beranda"><span class="b-bl">${I("jantung", 36)}</span><span class="b-bt"><b>MedPro</b><small>Study smarter</small></span></a>
		<button class="b-sbtn" data-side="ringkas" title="Ciutkan sidebar ( [ )" aria-label="Ciutkan sidebar"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
	<label class="b-sfind">${I("cari", 20, "datar")}<input placeholder="Cari menu…" data-menu-cari></label>
	<div class="b-sgroup fav"><span class="b-sgt">Favorit</span>${fav.map(([t, ic]) => item(t, ic)).join("")}</div>
	${DATA.nav.map(([g, items], gi) => `<details class="b-sgroup" ${gi < 3 ? "open" : ""}><summary class="b-sgt">${esc(g)}<i></i></summary>${items.map(([t, ic]) => item(t, ic, t === "Pasien" ? '<em class="b-bd r">3</em>' : t === "Flashcard" ? '<em class="b-bd y">18</em>' : "")).join("")}</details>`).join("")}
	<div class="b-sfoot"><div class="b-prog">${ring(DATA.belajar.progres, "#10b981", "", 40, 8)}<span><b>${Math.round(DATA.belajar.progres * 100)}% materi</b><small>253 dari 815 penyakit</small></span></div>
		<button class="b-sbtn wide" data-side="sembunyi" title="Sembunyikan sidebar">${I("mata", 20, "datar")}<span>Sembunyikan sidebar</span></button></div>
	</aside><button class="b-sopen" data-side="lebar" title="Tampilkan sidebar ( [ )" aria-label="Tampilkan sidebar"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button><div class="b-scrim" data-side="tutup"></div>`;
}
function head(judul, c, sub = "") {
	return `<header class="b-head"><button class="b-menu" data-side="laci" aria-label="Buka menu"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 7h16M4 12h16M4 17h11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
	<div class="b-ht"><h1 style="--c:${c}">${judul}</h1>${sub ? `<small>${sub}</small>` : ""}</div>
	<label class="b-search">${I("cari", 22, "datar")}<input placeholder="Cari penyakit, obat, kalkulator, anatomi…"><kbd>Ctrl K</kbd></label>
	<div class="b-mode" role="tablist"><button class="on">${I("buku", 18, "datar")}Belajar</button><button>${I("stetoskop", 18, "datar")}Klinis</button></div><div class="b-av" title="dr. Contoh">dC</div></header>`;
}
function tabbar(aktif) { return `<nav class="b-tab">${[["Beranda", "rumah", "beranda"], ["Penyakit", "buku", "penyakit"], ["Obat", "kapsul", "obat"], ["Resep", "resep", "resep"], ["Menu", "pengaturan", "#laci"]].map(([t, ic, go]) => `<a class="${t === aktif || (aktif === "Dashboard" && t === "Beranda") ? "on" : ""}" ${go === "#laci" ? 'data-side="laci"' : `data-go="${go}"`}>${I(ic, 28)}<span>${t}</span></a>`).join("")}</nav>`; }
const shell = (aktif, isi) => `<div class="b-app" data-side="${UI.side}">${sidebar(aktif)}<div class="b-main">${isi}</div>${tabbar(aktif)}</div>`;
function ring(p, c, t, s = 64, w = 7, cls = "") { const r = 16 - w / 4, L = 2 * Math.PI * r; return `<svg class="b-ring ${cls}" viewBox="0 0 32 32" width="${s}" height="${s}"><circle cx="16" cy="16" r="${r}" fill="none" stroke="${c}" stroke-opacity=".16" stroke-width="${w / 2}"/><circle class="b-rv" cx="16" cy="16" r="${r}" fill="none" stroke="${c}" stroke-width="${w / 2}" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - p)}" data-l="${L}" transform="rotate(-90 16 16)"/>${t ? `<text x="16" y="19.2" text-anchor="middle" font-size="8.5" font-weight="800" fill="#1f2937">${t}</text>` : ""}</svg>`; }

// ---------- BERANDA ----------
function bodyMap() {
	const spots = [["saraf", 100, 32], ["indra", 115, 44], ["respirasi", 85, 116], ["kardio", 109, 122], ["gi", 112, 158], ["ginjal", 86, 174], ["reproduksi", 100, 212], ["muskulo", 68, 268], ["kulit", 140, 236]];
	return `<svg class="b-body" viewBox="0 0 200 360" role="img" aria-label="Peta tubuh, ketuk titik organ">
	<defs><linearGradient id="bsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7d6"/><stop offset="1" stop-color="#f8c9a8"/></linearGradient></defs>
	<circle cx="100" cy="40" r="26" fill="url(#bsk)"/><rect x="90" y="62" width="20" height="14" rx="6" fill="url(#bsk)"/>
	<path d="M58 84q42-14 84 0l14 70q2 10-8 12l-8-50-2 70q12 56 10 120 0 8-10 8h-14l-8-110h-6l-8 110h-14q-10 0-10-8-2-64 10-120l-2-70-8 50q-10-2-8-12Z" fill="url(#bsk)"/>
	${spots.map(([s, x, y]) => `<g class="b-spot" data-sys="${s}" tabindex="0" style="--c:${OC[s]}"><circle class="halo" cx="${x}" cy="${y}" r="14"/><circle cx="${x}" cy="${y}" r="7.5" fill="${OC[s]}" stroke="#fff" stroke-width="2.6"/><title>${esc(sys(s).t)}</title></g>`).join("")}</svg>`;
}
function organCard(id) {
	const s = sys(id), list = DATA.penyakit.filter((p) => p.sys === id);
	return `<div class="b-oc" style="--c:${OC[id]}">${I(s.ic, 46)}<div><b>${esc(s.t)}</b><small>${s.n} penyakit di MedPro</small>${list.length ? `<ul>${list.slice(0, 3).map((p) => `<li data-go="penyakit-baca">${esc(p.name)}</li>`).join("")}</ul>` : ""}</div><button class="b-btn sm" data-filter="${id}" style="--c:${OC[id]}">Lihat semua</button></div>`;
}
function beranda() {
	const b = DATA.belajar, mx = Math.max(...b.minggu);
	const spark = b.minggu.map((v, i) => `${i * 30},${54 - (v / mx) * 46}`).join(" ");
	return shell("Dashboard", `${head(`${esc(DATA.pengguna.sapaan)}, ${esc(DATA.pengguna.nama)}`, "#4f46e5", `${esc(DATA.tanggal)} · ${b.kartu} kartu jatuh tempo · jaga IGD 19.00`)}
	<div class="b-bento">
		<section class="b-tile b-map"><div class="b-th"><span class="b-k" style="--c:#e11d48">Jelajah tubuh</span><b>Ketuk organ untuk mulai belajar</b></div>
			${bodyMap()}<div class="b-ocw">${organCard("kardio")}</div></section>
		<section class="b-tile b-quick"><div class="b-th"><span class="b-k" style="--c:#4f46e5">Akses cepat</span><a class="b-lnk">Atur</a></div>
			<div class="b-qg">${DATA.cepat.map(([t, ic], i) => `<a class="b-qi" data-go="${GO[t] ?? ""}" style="--d:${i}">${I(ic, 52)}<span>${esc(t)}</span></a>`).join("")}</div></section>
		<section class="b-tile b-pomo" data-pomo><div class="b-pr">${ring(1, "#f43f5e", "", 132, 9, "b-pring")}<div class="b-pt">${I("pomodoro", 34)}<b data-pomo-t>25:00</b><small data-pomo-s>Fokus</small></div></div>
			<div><span class="b-k" style="--c:#f43f5e">Pomodoro</span><p><span data-pomo-n>0</span>/8 sesi hari ini</p><div class="b-seg" data-pomo-m><span class="on" data-m="25">25/5</span><span data-m="50">50/10</span><span data-m="90">90/20</span></div><div class="b-pb"><button class="b-btn" style="--c:#f43f5e" data-pomo-go>▶ Mulai</button><button class="b-btn ghost" data-pomo-r>Ulang</button></div></div></section>
		<section class="b-tile b-rings"><div class="b-th"><span class="b-k" style="--c:#059669">Progres hari ini</span></div>
			<div class="b-rr">${[[b.xp / b.target, "#4f46e5", `${b.xp}`, "XP", `dari ${b.target}`], [0.6, "#d97706", `${b.kartu}`, "Kartu", "jatuh tempo"], [b.progres, "#059669", `${Math.round(b.progres * 100)}%`, "Materi", "253/815"]].map(([p, c, t, l, s]) => `<div>${ring(p, c, t, 76)}<b>${l}</b><small>${s}</small></div>`).join("")}</div>
			<div class="b-spark"><svg viewBox="0 0 180 56" preserveAspectRatio="none"><polygon points="0,56 ${spark} 180,56" fill="#4f46e5" fill-opacity=".12"/><polyline points="${spark}" fill="none" stroke="#4f46e5" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg><small>Aktivitas 7 hari · ${b.beruntun} hari beruntun</small></div></section>
		<section class="b-tile b-agenda"><div class="b-th"><span class="b-k" style="--c:#ea580c">Agenda</span><b>Desember 2026</b></div>
			<div class="b-cal">${["S", "S", "R", "K", "J", "S", "M"].map((d) => `<i>${d}</i>`).join("")}${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<button class="${d === 20 ? "on" : ""}${[16, 19, 22, 28].includes(d) ? " dot" : ""}" data-day="${d}">${d}</button>`).join("")}</div>
			<ol class="b-tl" data-agenda>${DATA.agenda.map((a) => `<li class="k-${a.k}"><time>${a.j}</time><span>${esc(a.t)}</span></li>`).join("")}</ol></section>
		<section class="b-tile b-case"><span class="b-k" style="--c:#0284c7">${esc(DATA.kasus.judul)}</span><p>${esc(DATA.kasus.teks)}</p>
			<div class="b-opts" data-case>${[["Konfirmasi dengan TD rumah atau ABPM", 1], ["Langsung mulai obat", 0], ["Rujuk ke spesialis", 0]].map(([t, ok]) => `<button data-ok="${ok}">${t}</button>`).join("")}</div><div class="b-fb" data-case-fb></div></section>
		<section class="b-tile b-pearl">${I("mikroskop", 48)}<div><span class="b-k" style="--c:#7c3aed">Clinical pearl</span><p>${esc(DATA.pearl.teks)}</p></div></section>
		<section class="b-tile b-cont"><div class="b-th"><span class="b-k" style="--c:#0d9488">Lanjutkan</span></div>
			${[["Hipertensi esensial", "kardio", 0.6], ["Demam tifoid", "gi", 0.25], ["Pneumonia komunitas", "respirasi", 0.8]].map(([t, s, p]) => `<a class="b-ci" data-go="penyakit-baca" style="--c:${OC[s]}">${I(sys(s).ic, 40)}<span><b>${t}</b><i><i style="width:${p * 100}%"></i></i></span><small>${Math.round(p * 100)}%</small></a>`).join("")}</section>
		<section class="b-tile b-drug">${I("kapsul", 60)}<div><span class="b-k" style="--c:#2563eb">Obat hari ini</span><b>Amlodipin</b><small>${esc(DATA.obat.amlodipin.cls)} · dewasa ${dosis(DATA.obat.amlodipin.regs[0]).utama} ${dosis(DATA.obat.amlodipin.regs[0]).kapan}</small></div></section>
	</div>`);
}

// ---------- PENYAKIT ----------
function daftar() {
	const f = UI.filt, q = f.q.toLowerCase();
	const L = DATA.penyakit.filter((p) => (!f.sys || p.sys === f.sys) && (!f.lvl || String(p.lvl) === f.lvl) && (!q || p.name.toLowerCase().includes(q) || String(p.icd).toLowerCase().includes(q)));
	return L.length ? L.map((p) => `<a data-go="penyakit-baca" style="--c:${OC[p.sys]}"><span class="b-dot">${I(sys(p.sys).ic, 38)}</span><b>${esc(p.name)}</b><small>${esc(p.icd)}</small><em class="l${String(p.lvl).replace(/\W/g, "")}">${esc(p.lvl)}</em></a>`).join("") : `<div class="b-empty">${I("cari", 44)}<b>Tidak ada yang cocok</b><small>Coba hapus filter atau kata kunci.</small></div>`;
}
function penyakit() {
	const big = DATA.sistem.slice(0, 4), rest = DATA.sistem.slice(4), f = UI.filt;
	return shell("Penyakit", `${head("Penyakit", "#e11d48", `${DATA.hitung.penyakit} penyakit · atlas kedokteran digital`)}
	<div class="b-filter"><label class="b-search big">${I("cari", 24, "datar")}<input data-q value="${esc(f.q)}" placeholder="Cari penyakit, gejala, atau kode ICD…"></label>
		<div class="b-seg lg" data-lvl>${[["", "Semua"], ["4", "SKDI 4"], ["3B", "3B"], ["3A", "3A"], ["2", "2"], ["1", "1"]].map(([v, t]) => `<span data-v="${v}" class="${f.lvl === v ? "on" : ""}">${t}</span>`).join("")}</div></div>
	<div class="b-organs">${big.map((s, i) => `<button class="b-org big${i === 0 ? " xl" : ""}${f.sys === s.id ? " on" : ""}" data-sys="${s.id}" style="--c:${OC[s.id]}">${I(s.ic, i === 0 ? 110 : 66)}<b>${esc(s.t)}</b><small>${s.n} penyakit</small></button>`).join("")}${rest.map((s) => `<button class="b-org${f.sys === s.id ? " on" : ""}" data-sys="${s.id}" style="--c:${OC[s.id]}">${I(s.ic, 44)}<b>${esc(s.t)}</b><small>${s.n}</small></button>`).join("")}</div>
	<div class="b-row2">
		<section class="b-tile"><div class="b-th"><span class="b-k" style="--c:#0d9488">Terakhir dipelajari</span></div><div class="b-hcards">${DATA.penyakit.slice(0, 4).map((p) => `<a data-go="penyakit-baca" style="--c:${OC[p.sys]}">${I(sys(p.sys).ic, 44)}<b>${esc(p.name)}</b><small>${esc(p.icd)}</small></a>`).join("")}</div></section>
		<section class="b-tile"><div class="b-th"><span class="b-k" style="--c:#d97706">Favorit</span></div><div class="b-favl">${DATA.penyakit.slice(4, 8).map((p) => `<a style="--c:${OC[p.sys]}">${I(sys(p.sys).ic, 28, "datar")}${esc(p.name)}<small>${esc(p.icd)}</small></a>`).join("")}</div></section>
	</div>
	<section class="b-tile"><div class="b-th"><span class="b-k" style="--c:#e11d48">Daftar penyakit</span><small data-count></small><button class="b-lnk" data-reset>Hapus filter</button></div><div class="b-dl" data-list>${daftar()}</div></section>`);
}

// ---------- BACA ----------
function penyakitBaca() {
	const bab = [["intinya", "Intinya"], ["klinis", "Gambaran klinis"], ["dx", "Diagnosis"], ["tx", "Tatalaksana"], ["alur", "Alur keputusan"], ["ddx", "Diagnosis banding"], ["rujuk", "Rujukan"], ["ref", "Referensi"]];
	const c = OC.kardio;
	return shell("Penyakit", `<div class="b-book" style="--c:${c}">
	<aside class="b-chap"><a data-go="penyakit" class="b-back">‹ Penyakit</a><span class="b-k">Bab</span>${bab.map(([id, t], i) => `<a href="#${id}" data-bab="${id}" class="${i === 0 ? "on" : ""}"><i>${i + 1}</i>${t}</a>`).join("")}
		<div class="b-chapf"><button data-fav>☆ Favorit</button><button>Bandingkan</button><button class="pri" data-go="resep">Tulis resep</button></div></aside>
	<article class="b-art">
		<header class="b-ah"><div class="b-ablob">${I("jantung", 104)}</div><div><span class="b-k">Kardiovaskular · ICD-10 ${esc(H.icd)}</span><h1>${esc(H.name)}</h1><small>${esc(H.en)}</small>
			<div class="b-pills"><span class="g">SKDI ${H.lvl} · tuntas</span><span>${H.rx.length} resep contoh</span><span>${H.drugs.length} obat terkait</span></div></div></header>
		<section id="intinya" data-sec>
		<div class="b-stats">${[["#e11d48", "≥ 140/90", "mmHg · ambang diagnosis (pedoman Indonesia/ESH)"], ["#d97706", "≥ 2", "kunjungan untuk konfirmasi"], ["#059669", "< 5 g", "garam per hari"], ["#4f46e5", "±30–34%", "prevalensi dewasa Indonesia"]].map(([cc, v, t]) => `<div style="--c:${cc}"><b>${v}</b><small>${t}</small></div>`).join("")}</div>
		<p class="b-lead"><mark>${esc(H.def)}</mark></p></section>
		<section id="klinis" data-sec><h2><i>2</i>Gambaran klinis</h2><ul class="b-ul">${H.klinis.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
		<section id="dx" data-sec><h2><i>3</i>Diagnosis</h2><ul class="b-ul">${H.dx.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
		<div class="b-call info">${I("lab", 40)}<div><b>Pemeriksaan penunjang</b><p>${esc(H.lab.join(" "))}</p></div></div></section>
		<section id="tx" data-sec><h2><i>4</i>Tatalaksana</h2>
		<div class="b-steps">${H.farm.slice(0, 4).map((x, i) => `<div style="--c:${["#059669", "#0284c7", "#4f46e5", "#d97706"][i]}"><i>${i + 1}</i><p>${esc(x)}</p></div>`).join("")}</div>
		<div class="b-call ok">${I("favorit", 40)}<div><b>Gaya hidup untuk semua pasien</b><ul>${H.non.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div></section>
		<section id="alur" data-sec><h2><i>5</i>Alur keputusan <small>ketuk kotak untuk membuka</small></h2>
		<div class="b-flow">${[["s", "TD ≥ 140/90", H.dx[0]], ["s", "Nilai risiko KV & HMOD", H.dx[1]], ["y", "Derajat 1 · risiko rendah", H.farm[0]], ["r", "Derajat 2 · risiko tinggi / DM / PGK", H.farm[1]]].map(([k, t, d], i) => `${i === 2 ? '<div class="b-fk">' : ""}<button class="n ${k}" data-flow><b>${t}</b><span>${esc(d)}</span></button>${i < 2 ? '<div class="ar">→</div>' : ""}${i === 3 ? "</div>" : ""}`).join("")}</div>
		<p class="b-note">Isi kotak diambil apa adanya dari bagian diagnosis & farmakologi database MedPro.</p></section>
		<section id="ddx" data-sec><h2><i>6</i>Diagnosis banding</h2>
		<table class="b-tbl"><tbody>${H.ddx.map((x, i) => `<tr><td><span style="--c:${["#d97706", "#e11d48", "#7c3aed", "#0284c7"][i]}">${esc(x)}</span></td><td>${["Konfirmasi dengan TD rumah atau ABPM", "Cari petunjuk ginjal, endokrin, OSA, obat", "Ukur ulang setelah keluhan reda", "Pakai manset sesuai lingkar lengan"][i]}</td></tr>`).join("")}</tbody></table></section>
		<section id="rujuk" data-sec><div class="b-call danger">${I("ambulans", 40)}<div><b>Rujuk bila</b><p>${esc(H.rujuk[0])}</p></div></div></section>
		<section id="ref" data-sec><h2><i>8</i>Referensi</h2><ol class="b-ref">${H.src.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></section>
	</article></div>`);
}

// ---------- OBAT ----------
const FORM = { tab: "tablet", syr: "sirup", drop: "tetes", inf: "infus", supp: "supositoria" };
function obat() {
	const an = PCT.regs.find((r) => r.who === "anak"), dw = PCT.regs.find((r) => r.who === "dewasa");
	return shell("Obat", `${head("Obat", "#2563eb", `${DATA.hitung.obat} obat · ensiklopedia farmakologi`)}
	<section class="b-dhero"><div><span class="b-k" style="--c:#2563eb">${esc(PCT.cls)}</span><h2>${esc(PCT.name)}</h2><small>${esc((PCT.alias ?? []).slice(0, 4).join(" · "))}</small>
		<div class="b-pills"><span class="g">Kehamilan: pilihan utama</span><span class="y">Ginjal: atur interval</span><span class="o">Hati: kurangi dosis</span></div>
		<div class="b-acts"><button class="b-btn" style="--c:#0d9488" data-go="resep">${I("resep", 20, "datar")}Tulis resep</button><button class="b-btn ghost">Cek interaksi</button><button class="b-btn ghost">☆ Favorit</button></div></div>
		<div class="b-shelf">${PCT.preps.map((p, i) => `<button class="${i === 0 ? "on" : ""}" data-prep="${i}">${I(FORM[p.form] ?? "tablet", 56)}<small>${esc(p.label)}</small></button>`).join("")}</div></section>
	<div class="b-doses">
		<section class="b-tile b-dc" style="--c:#2563eb"><span class="b-k">Dewasa · ${esc(dw.label)}</span><div class="b-big">${dosis(dw).utama}</div><p>${esc(dw.route)} · ${esc(dw.every)}</p><em>Maksimal ${String(dw.maxDay).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} mg/hari</em><p class="b-n">${esc(dw.note)}</p></section>
		<section class="b-tile b-dc" style="--c:#ea580c"><span class="b-k">Anak · ${esc(an.label)}</span><div class="b-big">${dosis(an).utama}</div><p>${esc(an.route)} · ${esc(an.every)}</p><em>${esc(dosis(an).maks)}</em>
			<div class="b-calc">${I("bayi", 40)}<label>Berat badan<input type="number" min="1" max="80" step="0.5" value="12" data-bb inputmode="decimal"> kg</label><div class="b-cr" data-calc></div></div>
			<p class="b-n">Contoh perhitungan dari angka database (10–15 mg/kg/dosis, maks 1.000 mg/dosis, 60 mg/kg/hari, 4.000 mg/hari). Periksa ulang sebelum dipakai.</p></section>
	</div>
	<div class="b-light">
		<div class="r">${I("igd", 40)}<b>Kontraindikasi</b><p>${esc(PCT.ci.join(" · "))}</p></div>
		<div class="g">${I("rahim", 40)}<b>Kehamilan</b><p>${esc(PCT.preg)}</p></div>
		<div class="y">${I("ginjal", 40)}<b>Ginjal</b><p>${esc(PCT.renal)}</p></div>
		<div class="o">${I("hati", 40)}<b>Hati</b><p>${esc(PCT.hepar)}</p></div>
	</div>
	<div class="b-row2">
		<section class="b-tile"><span class="b-k" style="--c:#e11d48">Peringatan</span><ul class="b-ul">${PCT.warn.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
		<section class="b-tile"><span class="b-k" style="--c:#059669">Antidot & edukasi</span><p><b>Antidot:</b> ${esc(PCT.antidote)}</p><ul class="b-ul">${(PCT.edu ?? []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
	</div>`);
}

// ---------- RESEP ----------
const SUG = [["Amoksisilin", "amoksisilin"], ["Omeprazol", "omeprazol"], ["Setirizin", "setirizin"], ["Salbutamol", "salbutamol"]];
function rxRows() {
	return UI.rx.map((x, i) => `<div class="b-it" style="--c:${["#4f46e5", "#0284c7", "#ea580c", "#0d9488", "#db2777", "#65a30d"][i % 6]}" data-i="${i}"><span class="b-itn">${i + 1}</span>${I(x.ic, 44)}<div class="b-itm"><b>${esc(x.obat)} <small>${esc(x.sed)}</small></b><div class="b-chips">${[["dosis", "Dosis"], ["frek", "Frekuensi"], ["durasi", "Durasi"], ["jml", "Jumlah"]].map(([k, l]) => `<label><small>${l}</small><input data-k="${k}" value="${esc(x[k])}" placeholder="isi"></label>`).join("")}</div><input class="b-sig" data-k="signa" value="${esc(x.signa)}" placeholder="Signa, mis. S 3 dd tab I"></div><button class="b-x" data-del="${i}" title="Hapus obat" aria-label="Hapus ${esc(x.obat)}">✕</button></div>`).join("");
}
function rxPaper() { const P = DATA.pasien; return `<b>dr. Contoh</b><small>SIP FIKTIF · Puskesmas Contoh</small><hr>${UI.rx.map((x) => `<p><i>R/</i> ${esc(x.obat)} ${esc(x.sed)} No. ${esc(x.jml || "…")}<br><em>${esc(x.signa || "Signa belum diisi")}</em></p>`).join("")}<hr><small>Pro: ${esc(P.nama)} · ${esc(P.umur)}</small>`; }
function rxStatus() { const kosong = UI.rx.filter((x) => !x.dosis || !x.signa).length; return kosong ? `<div class="b-status warn">${I("igd", 30)}<b>${kosong} obat belum lengkap</b><span>Isi dosis dan signa sebelum mencetak.</span></div>` : `<div class="b-status ok">${I("antidot", 30)}<b>Aman dengan 1 catatan</b><span>${esc(DATA.resep.cek[0].t)}</span></div>`; }
function resep() {
	const R = DATA.resep, P = DATA.pasien; UI.rx ??= R.items.map((x) => ({ ...x }));
	return shell("Resep", `${head("Resep", "#0d9488", "Meja kerja dokter")}
	<div class="b-desk">
		<section class="b-work">
			<div class="b-ptc">${I("pasien", 52)}<div><b>${esc(P.nama)}</b><small>${esc(P.umur)} · ${esc(P.bb)}</small><span class="b-al">${esc(P.alergi)}</span></div><div class="b-dx"><small>Diagnosis</small><b>${esc(R.dx)}</b></div></div>
			<div data-status>${rxStatus()}</div>
			<div class="b-addw"><label class="b-search big">${I("cari", 24, "datar")}<input placeholder="Tambah obat: ketik nama…" data-rx-q></label><div class="b-sug">${SUG.map(([t, k]) => `<button data-add="${k}">+ ${t}</button>`).join("")}</div></div>
			<div class="b-items" data-items>${rxRows()}</div>
			<div class="b-add"><button class="b-btn ghost">Racikan / puyer…</button><button class="b-btn ghost">Salin resep sebelumnya</button></div>
		</section>
		<aside class="b-paperw"><div class="b-clip"></div><div class="b-paper" data-paper>${rxPaper()}</div>
			<div class="b-pa"><button class="b-btn" style="--c:#4f46e5">Cetak / PDF</button><button class="b-btn" style="--c:#16a34a">WhatsApp</button></div></aside>
	</div>`);
}

export function render(p) { return ({ beranda, penyakit, "penyakit-baca": penyakitBaca, obat, resep })[p]?.() ?? beranda(); }

// ---------- INTERAKSI ----------
let pomo = null;
export function after(root, p) {
	const app = root.querySelector(".b-app"); if (!app) return;
	// sidebar: lebar ↔ ringkas ↔ sembunyi (tersimpan), laci di HP, pintasan [
	const setSide = (m) => { if (m === "laci") { app.classList.toggle("laci"); return; } if (m === "tutup") { app.classList.remove("laci"); return; } UI.side = m; app.dataset.side = m; st("side", m); };
	app.onclick = (e) => { const b = e.target.closest("[data-side]"); if (!b || b === app) return; /* .b-app sendiri membawa data-side (status), bukan tombol */ let m = b.dataset.side; if (m === "ringkas" && UI.side === "ringkas") m = "lebar"; setSide(m); };
	window.onkeydown = (e) => { if (e.key === "[" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? "")) setSide(UI.side === "lebar" ? "ringkas" : UI.side === "ringkas" ? "sembunyi" : "lebar"); };
	const mc = root.querySelector("[data-menu-cari]"); mc?.addEventListener("input", () => { const q = mc.value.toLowerCase(); root.querySelectorAll(".b-si").forEach((a) => { a.style.display = !q || a.textContent.toLowerCase().includes(q) ? "" : "none"; }); root.querySelectorAll("details.b-sgroup").forEach((d) => { if (q) d.open = true; }); });
	root.querySelectorAll(".b-mode button").forEach((b) => (b.onclick = () => { root.querySelectorAll(".b-mode button").forEach((x) => x.classList.toggle("on", x === b)); }));
	({ beranda: berandaJS, penyakit: penyakitJS, "penyakit-baca": bacaJS, obat: obatJS, resep: resepJS })[p]?.(root);
}
function berandaJS(root) {
	const ocw = root.querySelector(".b-ocw");
	const pick = (s) => { root.querySelectorAll(".b-spot").forEach((g) => g.classList.toggle("on", g.dataset.sys === s)); ocw.innerHTML = organCard(s); };
	root.querySelectorAll(".b-spot").forEach((g) => { g.onclick = () => pick(g.dataset.sys); g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") pick(g.dataset.sys); }; g.onmouseenter = () => pick(g.dataset.sys); });
	pick("kardio");
	ocw.addEventListener("click", (e) => { const b = e.target.closest("[data-filter]"); if (b) { UI.filt = { sys: b.dataset.filter, lvl: "", q: "" }; location.hash = "#b-penyakit"; } });
	// Pomodoro berjalan sungguhan
	const P = root.querySelector("[data-pomo]"); const T = P.querySelector("[data-pomo-t]"), rv = P.querySelector(".b-pring .b-rv"), L = +rv.dataset.l, go = P.querySelector("[data-pomo-go]");
	pomo ??= { menit: 25, sisa: 25 * 60, jalan: false, n: 0, id: 0 };
	const draw = () => { const m = Math.floor(pomo.sisa / 60), s = pomo.sisa % 60; T.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`; rv.style.strokeDashoffset = String(L * (1 - pomo.sisa / (pomo.menit * 60))); go.textContent = pomo.jalan ? "❚❚ Jeda" : "▶ Mulai"; P.classList.toggle("jalan", pomo.jalan); P.querySelector("[data-pomo-n]").textContent = pomo.n; };
	const tick = () => { if (!pomo.jalan) return; pomo.sisa = Math.max(0, pomo.sisa - 1); if (pomo.sisa === 0) { pomo.jalan = false; pomo.n++; pomo.sisa = pomo.menit * 60; } if (T.isConnected) draw(); };
	clearInterval(pomo.id); pomo.id = setInterval(tick, 1000);
	go.onclick = () => { pomo.jalan = !pomo.jalan; draw(); };
	P.querySelector("[data-pomo-r]").onclick = () => { pomo.jalan = false; pomo.sisa = pomo.menit * 60; draw(); };
	P.querySelectorAll("[data-pomo-m] span").forEach((s) => (s.onclick = () => { P.querySelectorAll("[data-pomo-m] span").forEach((x) => x.classList.toggle("on", x === s)); pomo.menit = +s.dataset.m; pomo.sisa = pomo.menit * 60; pomo.jalan = false; draw(); }));
	draw();
	const ag = root.querySelector("[data-agenda]"), isi = ag.innerHTML;
	root.querySelectorAll("[data-day]").forEach((b) => (b.onclick = () => { root.querySelectorAll("[data-day]").forEach((x) => x.classList.toggle("on", x === b)); ag.innerHTML = b.dataset.day === "20" ? isi : `<li class="kosong"><span>Tidak ada agenda pada ${b.dataset.day} Desember.</span></li>`; }));
	const fb = root.querySelector("[data-case-fb]");
	root.querySelectorAll("[data-case] button").forEach((b) => (b.onclick = () => { root.querySelectorAll("[data-case] button").forEach((x) => x.classList.remove("benar", "salah")); b.classList.add(b.dataset.ok === "1" ? "benar" : "salah"); fb.innerHTML = b.dataset.ok === "1" ? `<b>Tepat.</b> ${esc(DATA.hipertensi.dx[0])}` : `<b>Belum tepat.</b> Diagnosis perlu dikonfirmasi dulu: ${esc(DATA.hipertensi.dx[0])}`; }));
}
function penyakitJS(root) {
	const list = root.querySelector("[data-list]"), cnt = root.querySelector("[data-count]");
	const upd = () => { list.innerHTML = daftar(); cnt.textContent = `${list.querySelectorAll("a").length} ditampilkan`; root.querySelectorAll(".b-org").forEach((o) => o.classList.toggle("on", o.dataset.sys === UI.filt.sys)); root.querySelectorAll("[data-lvl] span").forEach((s) => s.classList.toggle("on", s.dataset.v === UI.filt.lvl)); };
	root.querySelector("[data-q]").oninput = (e) => { UI.filt.q = e.target.value; upd(); };
	root.querySelectorAll(".b-org").forEach((o) => (o.onclick = () => { UI.filt.sys = UI.filt.sys === o.dataset.sys ? "" : o.dataset.sys; upd(); }));
	root.querySelectorAll("[data-lvl] span").forEach((s) => (s.onclick = () => { UI.filt.lvl = s.dataset.v; upd(); }));
	root.querySelector("[data-reset]").onclick = () => { UI.filt = { sys: "", lvl: "", q: "" }; root.querySelector("[data-q]").value = ""; upd(); };
	upd();
}
function bacaJS(root) {
	const links = [...root.querySelectorAll("[data-bab]")];
	links.forEach((a) => (a.onclick = (e) => { e.preventDefault(); root.querySelector("#" + a.dataset.bab)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }));
	const io = new IntersectionObserver((es) => { for (const en of es) if (en.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.dataset.bab === en.target.id)); }, { rootMargin: "-20% 0px -70% 0px" });
	root.querySelectorAll("[data-sec]").forEach((s) => io.observe(s));
	root.querySelectorAll("[data-flow]").forEach((b) => (b.onclick = () => b.classList.toggle("buka")));
	const fav = root.querySelector("[data-fav]"); fav.onclick = () => { fav.classList.toggle("on"); fav.textContent = fav.classList.contains("on") ? "★ Difavoritkan" : "☆ Favorit"; };
}
function obatJS(root) {
	const bb = root.querySelector("[data-bb]"), out = root.querySelector("[data-calc]");
	const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString("id-ID");
	const calc = () => {
		const w = parseFloat(String(bb.value).replace(",", "."));
		if (!(w > 0) || w > 150) { out.innerHTML = `<small>Isi berat badan yang valid.</small>`; return; }
		const lo = Math.min(w * 10, 1000), hi = Math.min(w * 15, 1000), day = Math.min(w * 60, 4000);
		const syr = (mg) => fmt(mg / 24); // sirup 120 mg/5 mL = 24 mg/mL (database)
		out.innerHTML = `<div><b>${fmt(lo)}–${fmt(hi)} mg</b><small>per dosis${hi >= 1000 ? " · dibatasi maks 1.000 mg" : ""}</small></div><div><b>${syr(lo)}–${syr(hi)} mL</b><small>sirup 120 mg/5 mL</small></div><div><b>≤ ${fmt(day)} mg</b><small>per hari</small></div>`;
	};
	bb.oninput = calc; calc();
	root.querySelectorAll("[data-prep]").forEach((b) => (b.onclick = () => root.querySelectorAll("[data-prep]").forEach((x) => x.classList.toggle("on", x === b))));
}
function resepJS(root) {
	const items = root.querySelector("[data-items]"), paper = root.querySelector("[data-paper]"), status = root.querySelector("[data-status]");
	const sync = (rows = true) => { if (rows) items.innerHTML = rxRows(); paper.innerHTML = rxPaper(); status.innerHTML = rxStatus(); };
	items.addEventListener("input", (e) => { const i = e.target.closest("[data-i]")?.dataset.i, k = e.target.dataset.k; if (i == null || !k) return; UI.rx[+i][k] = e.target.value; sync(false); });
	items.addEventListener("click", (e) => { const d = e.target.closest("[data-del]"); if (!d) return; UI.rx.splice(+d.dataset.del, 1); sync(); });
	const add = (key) => { const o = DATA.obat[key]; if (!o) return; const p = o.preps?.[0]; UI.rx.push({ obat: o.name, sed: p?.label?.toLowerCase() ?? "", dosis: "", frek: "", durasi: "", signa: "", jml: "", ic: /syr/.test(p?.form ?? "") ? "sirup" : /kap|cap/.test((p?.form ?? "") + (p?.label ?? "").toLowerCase()) ? "kapsul" : "tablet" }); sync(); items.lastElementChild?.querySelector("input")?.focus(); };
	root.querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => add(b.dataset.add)));
	const q = root.querySelector("[data-rx-q]"); q.onkeydown = (e) => { if (e.key !== "Enter") return; const v = q.value.trim().toLowerCase(); const k = Object.keys(DATA.obat).find((x) => x.startsWith(v) || DATA.obat[x].name.toLowerCase().startsWith(v)); if (k) { add(k); q.value = ""; } };
}
