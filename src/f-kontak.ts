/**
 * MedPro 1.2 — Buku kontak rujukan & jadwal jaga: RS rujukan, poli, IGD, konsulen beserta jadwal jaganya (siapa jaga sekarang),
 * dan kalender jaga pribadi dengan rekap jam kerja serta pengingat sebelum shift (tersambung ke Tugas jaga).
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { addTask } from "./f-common";
import { badge, btn, card, empty, fmtN, grid, iconBtn, isoDay, note, num, pageHead, result, save, searchBox, select, store, table, tabs, text, uid } from "./kit";
import { tanya, dsBuang } from "./ui/ds";

interface Contact { id: string; name: string; kind: string; spes: string; place: string; phone: string; wa: string; note: string; days: number[]; from: string; to: string; fav?: boolean }
interface Shift { id: string; date: string; start: string; end: string; place: string; type: string; note: string }
interface KS { contacts: Contact[]; shifts: Shift[]; remind: number; month: string }
const KINDS = ["Konsulen", "IGD", "RS rujukan", "Poli", "Laboratorium", "Radiologi", "Bank darah / UTD", "Apotek", "Ambulans", "Puskesmas", "Lain"];
const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const TPL: [string, string, string][] = [["Pagi", "07:00", "14:00"], ["Siang", "14:00", "21:00"], ["Malam", "21:00", "07:00"], ["Jaga 24 jam", "08:00", "08:00"], ["Poli", "08:00", "12:00"]];
const ks = (hub: HubView) => store<KS>(hub, "kontak", () => ({ contacts: [], shifts: [], remind: 60, month: isoDay().slice(0, 7) }));
const ui = { tab: "kontak", q: "", kind: "", edit: "" };

const onDuty = (c: Contact, d = new Date()) => {
	if (!c.days.length || !c.from || !c.to) return false;
	const m = d.getHours() * 60 + d.getMinutes(); const [fh, fm] = c.from.split(":").map(Number), [th, tm] = c.to.split(":").map(Number);
	const f = fh * 60 + fm, t = th * 60 + tm; const day = d.getDay();
	if (f <= t) return c.days.includes(day) && m >= f && m < t;
	return (c.days.includes(day) && m >= f) || (c.days.includes((day + 6) % 7) && m < t);
};
const durH = (s: Shift) => { const [a, b] = s.start.split(":").map(Number), [c, d] = s.end.split(":").map(Number); let m = c * 60 + d - (a * 60 + b); if (m <= 0) m += 1440; return m / 60; };
const waLink = (n: string) => "https://wa.me/" + n.replace(/\D/g, "").replace(/^0/, "62");

export function renderKontak(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	pageHead(el, { icon: "contact", title: "Kontak & jadwal jaga", sub: "Daftar RS rujukan, poli, IGD, dan konsulen beserta jadwal jaganya; kalender jaga pribadi dengan rekap jam kerja dan pengingat sebelum shift", color: "#0284c7" });
	tabs(el, [{ id: "kontak", label: "Kontak rujukan", icon: "contact", n: s.contacts.length }, { id: "sekarang", label: "Siapa jaga sekarang", icon: "user-check" }, { id: "jadwal", label: "Kalender jaga saya", icon: "calendar-days" }], ui.tab, (id) => { ui.tab = id; ui.edit = ""; hub.renderPage(); });
	if (ui.tab === "kontak") contacts(hub, el, s);
	else if (ui.tab === "sekarang") now(hub, el, s);
	else cal(hub, el, s);
}
function contactRow(hub: HubView, el: HTMLElement, s: KS, c: Contact) {
	const r = el.createDiv("mp-ct-row" + (onDuty(c) ? " is-duty" : ""));
	const ic = r.createDiv("mp-ct-ic"); setIcon(ic, c.kind === "Konsulen" ? "user-round" : c.kind === "IGD" ? "siren" : c.kind === "Ambulans" ? "ambulance" : "building-2");
	const t = r.createDiv("mp-ct-t");
	const h = t.createDiv("mp-ct-h"); h.createSpan({ cls: "mp-strong", text: c.name }); if (c.spes) badge(h, c.spes, "teal"); if (onDuty(c)) badge(h, "Jaga sekarang", "green");
	t.createDiv({ cls: "mp-k-muted", text: [c.kind, c.place, c.days.length ? `${c.days.map((d) => DAYS[d]).join(", ")} ${c.from}–${c.to}` : ""].filter(Boolean).join(" · ") });
	if (c.note) t.createDiv({ cls: "mp-k-muted", text: c.note });
	const a = r.createDiv("mp-ct-a");
	if (c.phone) { const x = a.createEl("a", { cls: "mp-k-btn is-soft", href: "tel:" + c.phone.replace(/\s/g, ""), attr: { "aria-label": "Telepon" } }); setIcon(x, "phone"); }
	if (c.wa || c.phone) { const x = a.createEl("a", { cls: "mp-k-btn is-soft mp-ct-wa", href: waLink(c.wa || c.phone), attr: { "aria-label": "WhatsApp" } }); setIcon(x, "message-circle"); }
	iconBtn(a, c.fav ? "star" : "star-off", "Favorit", () => { c.fav = !c.fav; save(hub); hub.renderPage(); });
	iconBtn(a, "pencil", "Ubah", () => { ui.edit = c.id; hub.renderPage(); });
}
function contacts(hub: HubView, el: HTMLElement, s: KS) {
	const ed = s.contacts.find((x) => x.id === ui.edit);
	if (ed || ui.edit === "new") {
		const c: Contact = ed ?? { id: uid(), name: "", kind: "Konsulen", spes: "", place: "", phone: "", wa: "", note: "", days: [], from: "", to: "" };
		const b = card(el, { title: ed ? "Ubah kontak" : "Kontak baru", icon: "contact" });
		const r = b.createDiv("mp-k-row");
		text(r, "Nama", c.name, (v) => (c.name = v), { ph: "dr. …, Sp.PD / IGD RSUD …" });
		select(r, "Jenis", KINDS.map((k) => [k, k] as [string, string]), c.kind, (v) => (c.kind = v), { w: "170px" });
		const r2 = b.createDiv("mp-k-row");
		text(r2, "Spesialisasi / unit", c.spes, (v) => (c.spes = v), { ph: "Penyakit dalam, Obgyn…" });
		text(r2, "Tempat / RS", c.place, (v) => (c.place = v));
		const r3 = b.createDiv("mp-k-row");
		text(r3, "Telepon", c.phone, (v) => (c.phone = v), { type: "tel" });
		text(r3, "WhatsApp (bila beda)", c.wa, (v) => (c.wa = v), { type: "tel" });
		b.createEl("label", { cls: "mp-k-label", text: "Jadwal jaga/praktik" });
		const dd = b.createDiv("mp-k-chips");
		DAYS.forEach((d, i) => { const x = dd.createEl("button", { cls: "mp-k-chip" + (c.days.includes(i) ? " is-on" : ""), text: d }); x.onclick = () => { c.days = c.days.includes(i) ? c.days.filter((y) => y !== i) : [...c.days, i].sort(); x.toggleClass("is-on", c.days.includes(i)); }; });
		const r4 = b.createDiv("mp-k-row");
		text(r4, "Dari jam", c.from, (v) => (c.from = v), { type: "time", w: "130px" });
		text(r4, "Sampai jam", c.to, (v) => (c.to = v), { type: "time", w: "130px" });
		text(b, "Catatan", c.note, (v) => (c.note = v), { ph: "mis. telepon dulu sebelum kirim pasien; ekstensi 123" });
		const a = b.createDiv("mp-k-row");
		btn(a, "Simpan", "save", () => { if (!c.name.trim()) { new Notice("Isi nama kontak."); return; } if (!ed) s.contacts.push(c); ui.edit = ""; save(hub); hub.renderPage(); }, "primary");
		btn(a, "Batal", null, () => { ui.edit = ""; hub.renderPage(); }, "ghost");
		if (ed) btn(a, "Hapus", "trash-2", async () => { if (await tanya("Hapus kontak ini?")) { s.contacts = s.contacts.filter((x) => x.id !== c.id); ui.edit = ""; save(hub); hub.renderPage(); } }, "ghost");
		return;
	}
	const top = el.createDiv("mp-k-row");
	btn(top, "Kontak baru", "plus", () => { ui.edit = "new"; hub.renderPage(); }, "primary");
	if (!s.contacts.length) { empty(el, "contact", "Belum ada kontak", "Simpan nomor IGD, RS rujukan, poli, dan konsulen beserta jadwal jaganya."); return; }
	searchBox(el, "Cari nama, spesialisasi, RS…", ui.q, (q) => { ui.q = q; draw(); });
	const chips = el.createDiv("mp-k-chips");
	for (const k of ["", ...new Set(s.contacts.map((c) => c.kind))]) { const b = chips.createEl("button", { cls: "mp-k-chip" + (ui.kind === k ? " is-on" : ""), text: k || "Semua" }); b.onclick = () => { ui.kind = k; chips.querySelectorAll(".mp-k-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; }
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		const q = ui.q.toLowerCase();
		const xs = s.contacts.filter((c) => (!ui.kind || c.kind === ui.kind) && (!q || (c.name + c.spes + c.place + c.note).toLowerCase().includes(q))).sort((a, b) => Number(!!b.fav) - Number(!!a.fav) || Number(onDuty(b)) - Number(onDuty(a)) || a.name.localeCompare(b.name));
		for (const c of xs) contactRow(hub, body, s, c);
	};
	draw();
}
function now(hub: HubView, el: HTMLElement, s: KS) {
	const d = new Date();
	note(el, `${DAYS[d.getDay()]}, ${d.toLocaleDateString("id-ID", { day: "numeric", month: "long" })} pukul ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`, "blue", "clock");
	const duty = s.contacts.filter((c) => onDuty(c));
	if (!duty.length) { empty(el, "user-check", "Tidak ada konsulen terjadwal saat ini", "Isi jadwal pada kontak untuk melihat siapa yang jaga."); return; }
	const by = new Map<string, Contact[]>();
	for (const c of duty) { const k = c.spes || c.kind; by.set(k, [...(by.get(k) ?? []), c]); }
	for (const [k, cs] of by) { const b = card(el, { title: k, icon: "stethoscope" }); for (const c of cs) contactRow(hub, b, s, c); }
}
function cal(hub: HubView, el: HTMLElement, s: KS) {
	const [y, m] = s.month.split("-").map(Number);
	const head = el.createDiv("mp-cal-head");
	iconBtn(head, "chevron-left", "Bulan sebelumnya", () => { const d = new Date(y, m - 2, 1); s.month = isoDay(d).slice(0, 7); save(hub); hub.renderPage(); });
	head.createDiv({ cls: "mp-cal-title", text: new Date(y, m - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" }) });
	iconBtn(head, "chevron-right", "Bulan berikutnya", () => { const d = new Date(y, m, 1); s.month = isoDay(d).slice(0, 7); save(hub); hub.renderPage(); });
	btn(head, "Bulan ini", null, () => { s.month = isoDay().slice(0, 7); save(hub); hub.renderPage(); }, "ghost");
	const mine = s.shifts.filter((x) => x.date.startsWith(s.month));
	const g = grid(el, 140);
	result(g, { label: "Jumlah shift", value: String(mine.length), icon: "calendar-days" });
	result(g, { label: "Total jam", value: fmtN(mine.reduce((a, x) => a + durH(x), 0), 1), unit: "jam", icon: "clock", tone: "blue" });
	result(g, { label: "Jaga malam/24 jam", value: String(mine.filter((x) => /malam|24/i.test(x.type)).length), icon: "moon", tone: "violet" });
	const calEl = el.createDiv("mp-cal");
	for (const d of ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]) calEl.createDiv({ cls: "mp-cal-dh", text: d });
	const first = new Date(y, m - 1, 1); const off = (first.getDay() + 6) % 7; const nd = new Date(y, m, 0).getDate();
	for (let i = 0; i < off; i++) calEl.createDiv("mp-cal-d is-empty");
	let pick = isoDay();
	const form = el.createDiv();
	for (let d = 1; d <= nd; d++) {
		const ds = `${s.month}-${String(d).padStart(2, "0")}`;
		const cell = calEl.createEl("button", { cls: "mp-cal-d" + (ds === isoDay() ? " is-today" : "") });
		cell.createDiv({ cls: "mp-cal-n", text: String(d) });
		for (const sh of s.shifts.filter((x) => x.date === ds)) { const t = cell.createDiv({ cls: "mp-cal-sh is-" + sh.type.split(" ")[0].toLowerCase(), text: `${sh.start} ${sh.type}` }); t.title = sh.place; }
		cell.onclick = () => { pick = ds; drawForm(); };
	}
	const drawForm = () => {
		form.empty();
		const b = card(form, { title: `Shift ${new Date(pick).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}`, icon: "plus" });
		const ex = s.shifts.filter((x) => x.date === pick);
		for (const sh of ex) { const r = b.createDiv("mp-k-row"); r.createDiv({ cls: "mp-strong", text: `${sh.type} ${sh.start}–${sh.end}` }); r.createDiv({ cls: "mp-k-muted", text: sh.place }); iconBtn(r, "trash-2", "Hapus", () => dsBuang(hub.contentEl, () => s.shifts, (L) => { s.shifts = L; save(hub); }, sh, `Jaga ${sh.type}`, () => hub.renderPage())); }
		const sh: Shift = { id: uid(), date: pick, start: "07:00", end: "14:00", place: s.shifts[s.shifts.length - 1]?.place ?? "", type: "Pagi", note: "" };
		const tp = b.createDiv("mp-k-chips");
		for (const [t, a, z] of TPL) { const x = tp.createEl("button", { cls: "mp-k-chip", text: `${t} ${a}–${z}` }); x.onclick = () => { sh.type = t; sh.start = a; sh.end = z; st.value = a; en.value = z; tp.querySelectorAll(".mp-k-chip").forEach((y) => y.removeClass("is-on")); x.addClass("is-on"); }; }
		const r = b.createDiv("mp-k-row");
		const st = text(r, "Mulai", sh.start, (v) => (sh.start = v), { type: "time", w: "120px" }) as HTMLInputElement;
		const en = text(r, "Selesai", sh.end, (v) => (sh.end = v), { type: "time", w: "120px" }) as HTMLInputElement;
		text(r, "Tempat", sh.place, (v) => (sh.place = v), { ph: "IGD RSUD …" });
		const r2 = b.createDiv("mp-k-row");
		let rep = 1;
		num(r2, "Ulangi tiap hari selama", 1, (v) => (rep = Math.max(1, Math.min(31, v || 1))), { unit: "hari", w: "160px" });
		btn(b, "Simpan shift", "save", () => {
			for (let i = 0; i < rep; i++) {
				const d = new Date(pick); d.setDate(d.getDate() + i);
				const x = { ...sh, id: uid(), date: isoDay(d) };
				s.shifts.push(x);
				if (s.remind > 0) { const due = new Date(`${x.date}T${x.start}`).getTime() - s.remind * 60000; if (due > Date.now()) addTask(hub, `Shift ${x.type} ${x.start} di ${x.place || "tempat jaga"}`, { due }); }
			}
			save(hub); new Notice(`Shift disimpan${s.remind > 0 ? ` — pengingat ${s.remind} menit sebelumnya ditambahkan ke Tugas jaga` : ""}`); hub.renderPage();
		}, "primary");
		num(b, "Pengingat sebelum shift", s.remind, (v) => { s.remind = isFinite(v) ? v : 0; save(hub); }, { unit: "menit", w: "160px", hint: "0 = tanpa pengingat" });
	};
	drawForm();
	if (mine.length) table(card(el, { title: "Rekap bulan ini", icon: "table" }), ["Tanggal", "Shift", "Jam", "Durasi", "Tempat"], mine.sort((a, b) => a.date.localeCompare(b.date)).map((x) => [new Date(x.date).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" }), x.type, `${x.start}–${x.end}`, fmtN(durH(x), 1) + " jam", x.place]));
}
