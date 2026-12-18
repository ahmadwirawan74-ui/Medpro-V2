/** MedPro 6. Shared controls use the existing navigation, clinical badges and study stores. */
import { setIcon } from "obsidian";
import { PAGES, type HubView, type Page } from "../../hub-view";
import { arenaDays, arenaStreak, arenaToday } from "../../arena";
import { DISEASES } from "../../med-dis";
import { med } from "../../medis";
import { openDisease } from "../../medis3";
import { dzQuiz, isLearned } from "../../dz-learn";
import { fcInit, fcSet } from "../../fc/store";
import { summary } from "../../fc/stats";
import { studyDue } from "../../fc/studio";
import { openPusat, pusatOf, siblingsOf } from "../../pusat";
import { dsDrawer } from "../ds";
import { isDarkNow } from "../../theme";
import { illustrations } from "./illustrations";

type Action = () => void;
type Mode = "learn" | "clinic";
type Tool = [Page, string, string];
const organs: { label: string; sys: string; topics: [string, string][]; tools: Tool[] }[] = [
	{
		label: "Jantung",
		sys: "kardio",
		topics: [
			["hipertensi", "Hipertensi"],
			["gagal-jantung", "Gagal jantung"],
			["fibrilasi-atrium", "Fibrilasi atrium"],
		],
		tools: [
			["medekg", "Baca EKG", "activity"],
			["mkardio", "Kardiologi", "heart-pulse"],
			["mauskultasi", "Auskultasi", "stethoscope"],
		],
	},
	{
		label: "Paru-paru",
		sys: "respirasi",
		topics: [
			["asma", "Asma"],
			["pneumonia", "Pneumonia"],
			["tbparu", "TB paru"],
		],
		tools: [
			["mo2", "Oksigen", "wind"],
			["mparu", "Pulmonologi", "stethoscope"],
			["mradio", "Radiologi", "scan-line"],
		],
	},
	{
		label: "Otak",
		sys: "saraf",
		topics: [
			["migren", "Migren"],
			["stroke-iskemik", "Stroke iskemik"],
			["epilepsi", "Epilepsi"],
		],
		tools: [
			["mneuro", "Neurologi", "brain"],
			["mneurodx", "Lokalisasi", "crosshair"],
			["medpf", "Pemeriksaan", "stethoscope"],
		],
	},
];
const selected = new WeakMap<HubView, number>();
const topicFor = (p: Page) =>
	/^mgeo/.test(p)
		? "kesmas"
		: p === "mpomodoro"
			? "belajar"
			: (pusatOf(p)?.id ??
				(["mflash", "mremnote", "mgame", "mrak", "mbinder", "mlatihan", "mpomodoro"].includes(p)
					? "belajar"
					: "saya"));
function icon(e: HTMLElement, name: string) {
	setIcon(e.createSpan({ cls: "m6-icon", attr: { "aria-hidden": "true" } }), name);
}
function action(parent: HTMLElement, css: string, label: string, on: Action, glyph = "", visible = true) {
	const b = parent.createEl("button", {
		cls: "m6-btn " + css,
		attr: { type: "button", "aria-label": label, title: label },
	});
	if (glyph) icon(b, glyph);
	if (visible) b.createSpan({ text: label });
	b.onclick = on;
	return b;
}
function picture(el: HTMLElement, i: number, css: string) {
	return el.createEl("img", { cls: css, attr: { src: illustrations[i], alt: "", draggable: "false" } });
}
function to(h: HubView, pg: Page) {
	return () => h.navigate(pg);
}
function mode(h: HubView): Mode {
	try {
		return h.app.loadLocalStorage("medpro-6-space") === "clinic" ? "clinic" : "learn";
	} catch {
		return "learn";
	}
}
export function workspaceHeader(h: HubView, el: HTMLElement) {
	const b = action(el, "m6-theme", "Tema", () => {
		const dark = isDarkNow(h.plugin.data.settings.theme);
		h.plugin.applyTheme(dark ? "pro-light" : "pro-dark");
		h.refreshNav();
		// Keep all entered form values and the current scroll position.
		draw();
	});
	function draw() {
		const dark = isDarkNow(h.plugin.data.settings.theme);
		b.empty();
		icon(b, dark ? "sun" : "moon");
		b.title = dark ? "Mode terang" : "Mode gelap";
		b.setAttr("aria-label", b.title);
	}
	draw();
}
const links: Partial<Record<Page, Page[]>> = {
	medpenyakit: ["mddx", "medpf", "medobat", "medresep", "mflash"],
	medresep: ["medobat", "mdosis", "medinter", "mcekresep", "mracik"],
	medobat: ["mdosis", "medinter", "medresep", "mcekresep", "medclass"],
	medanat: ["medpf", "medpenyakit", "mflash", "mprosedur"],
	medpf: ["medanat", "mauskultasi", "medpenyakit", "mprosedur"],
	mflash: ["mremnote", "mpomodoro", "mlatihan", "medpenyakit", "mrak"],
	medcppt: ["mpasien", "mronde", "medjaga", "medresep", "mlabtren"],
	migd: ["mtriase", "mgadar", "mresus", "medcppt", "mdosis"],
	mpoli: ["mantrean", "mpasien", "medcppt", "medresep", "msurat"],
};
/** One switcher per view. It does not replace module controls or interfere with drafts. */
export function moduleTools(h: HubView, host: HTMLElement) {
	const pg = h.page;
	h.contentEl.dataset.m6Group = topicFor(pg);
	h.contentEl.toggleClass("m6-home", pg === "med");
	if (pg === "med") return;
	const trig = action(
		host,
		"m6-switcher",
		"Akses cepat",
		() => {
			dsDrawer(h.contentEl, "Akses cepat", (body, close) => {
				body.addClass("m6-jump");
				const group = (name: string, items: Page[]) => {
					const ids = [...new Set(items)].filter((id) => pg !== id && !!PAGES[id]).slice(0, 6);
					if (!ids.length) return;
					body.createEl("h3", { text: name });
					ids.forEach((id) => {
						const info = PAGES[id]!;
						const b = action(
							body,
							"m6-link",
							info.label,
							() => {
								close();
								h.navigate(id);
							},
							info.icon,
						);
						b.title = info.desc;
						icon(b, "arrow-up-right");
					});
				};
				const near = siblingsOf(pg);
				group(
					"Terkait",
					links[pg] ??
						(near.length
							? near
							: mode(h) === "clinic"
								? ["mpasien", "medcppt", "medobat", "medtools", "mgadar"]
								: ["medpenyakit", "mflash", "mremnote", "mlatihan", "mpomodoro"]),
				);
				group("Favorit", h.navData.favPages);
				group("Terakhir dibuka", h.navData.recentPages);
				action(
					body,
					"m6-solid",
					"Semua fitur",
					() => {
						close();
						openPusat(h);
					},
					"layout-grid",
				);
				body.querySelector("button")?.focus();
			});
		},
		"layout-grid",
		false,
	);
	trig.setAttr("aria-haspopup", "dialog");
}
function topic(h: HubView, id: string) {
	const d = DISEASES.find((x) => x.id === id);
	if (!d) return h.navigate("medpenyakit");
	dsDrawer(h.contentEl, d.name, (container, close) => {
		container.addClass("m6-topic");
		container.createDiv({
			cls: "m6-note",
			text: [d.icd, "SKDI " + d.lvl, isLearned(h, id) ? "Sudah dipelajari" : ""].filter(Boolean).join("  ·  "),
		});
		container.createEl("p", { text: d.def });
		const quiz = container.createDiv("m6-quiz");
		const row = container.createDiv("m6-row");
		const read = action(
			row,
			"m6-solid",
			"Baca materi",
			() => {
				close();
				openDisease(h, id);
			},
			"book-open",
		);
		const test = action(
			row,
			"m6-lite",
			"Kuis topik",
			() => {
				test.remove();
				dzQuiz(h, quiz, d);
				read.focus();
			},
			"list-checks",
		);
		read.focus();
	});
}
export function atlas(h: HubView, root: HTMLElement, clinic: boolean) {
	const shell = root.createEl("section", { cls: "m6-atlas", attr: { "aria-label": "Jelajah organ" } });
	const title = shell.createDiv("m6-row m6-atitle");
	const lab = title.createDiv();
	lab.createSpan({ text: clinic ? "ALAT PER SISTEM" : "JELAJAH ORGAN", cls: "m6-over" });
	const name = lab.createEl("h2", { attr: { "aria-live": "polite" } });
	action(title, "m6-open", "Atlas 3D", to(h, "medanat"), "box");
	const zone = shell.createDiv("m6-scene");
	for (let j = 0; j < 3; j++) zone.createDiv("m6-orbit o" + j);
	const img = picture(zone, 0, "m6-art");
	const pins = zone.createDiv("m6-pins");
	const nav = shell.createDiv({ cls: "m6-selector", attr: { role: "group", "aria-label": "Pilih organ" } });
	const buttons = organs.map((o, i) => {
		const b = action(nav, "m6-thumb", o.label, () => draw(i));
		b.prepend(picture(b, i, "m6-mini"));
		return b;
	});
	function draw(i: number) {
		selected.set(h, i);
		const o = organs[i];
		name.setText(o.label);
		shell.dataset.organ = o.sys;
		img.src = illustrations[i];
		pins.empty();
		buttons.forEach((b, k) => b.setAttr("aria-pressed", String(k === i)));
		if (clinic)
			o.tools.forEach(([pg, label, glyph], k) => action(pins, "m6-pin pin" + k, label, to(h, pg), glyph));
		else o.topics.forEach(([id, label], k) => action(pins, "m6-pin pin" + k, label, () => topic(h, id), "plus"));
	}
	draw(selected.get(h) ?? 0);
	let origin: number | undefined;
	zone.addEventListener(
		"touchstart",
		(e) => {
			origin = e.touches.length === 1 ? e.touches[0].clientX : undefined;
		},
		{ passive: true },
	);
	zone.addEventListener(
		"touchend",
		(e) => {
			if (origin === undefined || !e.changedTouches.length) return;
			const delta = e.changedTouches[0].clientX - origin;
			origin = undefined;
			if (Math.abs(delta) > 56) draw(((selected.get(h) ?? 0) + (delta < 0 ? 1 : 2)) % 3);
		},
		{ passive: true },
	);
}
export function progress(h: HubView, root: HTMLElement) {
	const xp = arenaToday(h),
		streak = arenaStreak(h);
	const b = root.createEl("section", { cls: "m6-xp" });
	const head = b.createDiv("m6-row");
	head.createSpan({ text: "Aktivitas belajar", cls: "m6-title" });
	action(head, "m6-round", "Buka latihan", to(h, "mlatihan"), "arrow-up-right", false);
	const val = b.createDiv("m6-value");
	val.createSpan({ text: xp.xp.toLocaleString("id-ID") });
	val.createSpan({ text: " / " + xp.goal + " XP hari ini", cls: "m6-unit" });
	const meta = b.createDiv("m6-streak");
	icon(meta, "flame");
	meta.createSpan({ text: streak ? streak + " hari beruntun" : "Mulai rentetan hari" });
	const chart = b.createDiv({ cls: "m6-chart", attr: { "aria-label": "XP latihan 7 hari terakhir" } });
	const pts = arenaDays(h, 7),
		max = Math.max(xp.goal, 1, ...pts.map((p) => p.xp));
	pts.forEach((p, i) => {
		const day = new Date(p.d + "T12:00:00");
		const t = day.toLocaleDateString("id-ID", { weekday: "long" }) + " · " + p.xp + " XP";
		const c = action(
			chart,
			"m6-bar",
			t,
			() => {
				val.empty();
				val.createSpan({ text: String(p.xp) });
				val.createSpan({
					text: " XP · " + (i === 6 ? "hari ini" : day.toLocaleDateString("id-ID", { weekday: "long" })),
					cls: "m6-unit",
				});
				chart.querySelectorAll("button").forEach((btn) => btn.setAttr("aria-pressed", String(btn === c)));
			},
			"",
			false,
		);
		c.setAttr("aria-pressed", String(i === 6));
		c.createSpan("m6-col").createSpan().style.height = (p.xp / max) * 100 + "%";
		c.createSpan({ text: day.toLocaleDateString("id-ID", { weekday: "short" }).slice(0, 3) });
	});
}
export function review(h: HubView, root: HTMLElement, clinic: boolean) {
	const box = root.createDiv("m6-review");
	picture(box, clinic ? 3 : 2, "m6-brain");
	box.createDiv({ cls: "m6-kicker", text: clinic ? "FARMASI" : "ULANGAN HARI INI" });
	box.createDiv({ cls: "m6-review-title", text: clinic ? "Obat & resep" : "Flashcard" });
	const msg = box.createDiv({ cls: "m6-status", text: clinic ? "Periksa interaksi obat" : "Studio Flashcard" });
	const go = action(box, "m6-black", clinic ? "Cek obat" : "Buka studio", to(h, clinic ? "medinter" : "mflash"));
	icon(go, "arrow-right");
	if (!clinic)
		void fcInit(h.plugin)
			.then(() => {
				if (!box.isConnected) return;
				const s = summary(fcSet().leech),
					due = s.due + s.dueNow;
				msg.setText(
					due ? due + " kartu jatuh tempo" : s.total ? "Ulangan sudah tuntas" : "Susun dek pertama",
				);
				if (due) {
					go.firstElementChild?.setText("Ulangi");
					go.setAttr("aria-label", "Ulangi kartu");
					go.title = "Ulangi kartu";
					go.onclick = () => void studyDue(h);
				}
			})
			.catch(() => msg.setText("Buka studio untuk memuat"));
}
export function clinicTools(h: HubView, el: HTMLElement) {
	const panel = el.createDiv("m6-rounds");
	const head = panel.createDiv("m6-row");
	head.createSpan({ cls: "m6-title", text: "Ringkasan klinis" });
	action(head, "m6-round", "Dasbor klinis", to(h, "mdasbor"), "arrow-up-right", false);
	const grid = panel.createDiv("m6-metrics");
	const list: Tool[] = [
		["medcppt", "Pasien aktif", "users"],
		["mpoli", "Tunggu poli", "clock"],
		["migd", "Di IGD", "siren"],
		["medjaga", "Tugas jaga", "clipboard-check"],
	];
	list.forEach(([pg, label, glyph]) => {
		const b = action(grid, "m6-metric", label, to(h, pg), glyph, false);
		b.createSpan({ cls: "m6-count", text: h.badge(pg) || "0" });
		b.createSpan({ text: label });
	});
	const routes = el.createDiv("m6-paths");
	routes.createDiv({ cls: "m6-title", text: "Alur pelayanan" });
	const tools: Tool[] = [
		["mantrean", "Antrean pasien", "list-ordered"],
		["medcppt", "Catatan CPPT", "clipboard-plus"],
		["mronde", "Visite pasien", "bed"],
		["medjaga", "Serah terima SBAR", "arrow-right-left"],
	];
	tools.forEach(([pg, label, glyph]) => icon(action(routes, "m6-link", label, to(h, pg), glyph), "chevron-right"));
	const em = el.createDiv("m6-emergency");
	const heading = em.createDiv("m6-row");
	heading.createSpan({ text: "Gawat darurat", cls: "m6-title" });
	icon(heading, "siren");
	const shortcuts: Tool[] = [
		["mgadar", "Kartu darurat", "heart-pulse"],
		["mtriase", "Triase", "list-filter"],
		["malgo", "Algoritme", "workflow"],
	];
	shortcuts.forEach(([pg, t, g]) => icon(action(em, "m6-urgent", t, to(h, pg), g), "arrow-up-right"));
}
export function workspace(
	h: HubView,
	page: HTMLElement,
	plan: (host: HTMLElement) => void,
	timer: (host: HTMLElement) => void,
) {
	const current = mode(h),
		clinic = current === "clinic";
	page.toggleClass("m6-clinical", clinic);
	const intro = page.createDiv("m6-welcome"),
		info = intro.createDiv("m6-intro");
	const raw = med(h.plugin)
		.doc?.name?.trim()
		.replace(/^dr\.?\s+/i, "")
		.split(/\s+/)[0];
	info.createEl("h1", { text: "Halo, " + (raw ? "dr. " + raw : "Dokter") + "!" });
	const dat = info.createDiv("m6-date");
	icon(dat, "calendar-days");
	dat.createSpan({
		text: new Date().toLocaleDateString("id-ID", {
			weekday: "long",
			day: "numeric",
			month: "long",
			year: "numeric",
		}),
	});
	const modes = intro.createDiv({ cls: "m6-modes", attr: { role: "group", "aria-label": "Ruang kerja" } });
	for (const [m, label, glyph] of [
		["learn", "Belajar", "graduation-cap"],
		["clinic", "Klinis", "stethoscope"],
	] as const) {
		const b = action(
			modes,
			"m6-mode",
			label,
			() => {
				if (current === m) return;
				h.app.saveLocalStorage("medpro-6-space", m);
				h.renderPage();
				h.bodyEl
					.querySelector<HTMLButtonElement>(".m6-mode[aria-pressed=true]")
					?.focus({ preventScroll: true });
			},
			glyph,
		);
		b.setAttr("aria-pressed", String(m === current));
	}
	const row = page.createDiv("m6-work");
	atlas(h, row, clinic);
	if (!clinic) {
		progress(h, row);
		plan(row);
		timer(row);
	} else clinicTools(h, row);
	review(h, row, clinic);
	const links = page.createDiv("m6-line");
	links.createEl("h2", { text: clinic ? "Alat klinis" : "Akses cepat" });
	action(links, "m6-all", "Semua fitur", () => openPusat(h), "layout-grid");
}

/** Device-local, separately configurable shortcuts. Discard edits when closed without saving. */
export function quickOrder(h: HubView, page: HTMLElement, defaults: Tool[]): Tool[] {
	const pref = "medpro-6-links-" + (page.hasClass("m6-clinical") ? "clinic" : "learn");
	const standard = defaults.map((t) => t[0]);
	const known = (id: unknown): id is Page =>
		typeof id === "string" && id !== "med" && Object.prototype.hasOwnProperty.call(PAGES, id);
	let fromDisk: unknown;
	try {
		fromDisk = h.app.loadLocalStorage(pref);
	} catch {
		fromDisk = null;
	}
	const saved = Array.isArray(fromDisk) ? [...new Set(fromDisk.filter(known))].slice(0, 10) : [];
	const use = saved.length ? saved : standard;
	const tools = page.querySelector<HTMLElement>(".m6-line");
	if (tools) {
		const edit = action(
			tools,
			"m6-all m6-edit",
			"Atur",
			() => {
				dsDrawer(h.contentEl, "Atur pintasan", (body, close) => {
					let draft = [...use];
					body.addClass("m6-arrange");
					const header = body.createDiv("m6-editbar");
					const head = header.createDiv("m6-row");
					const label = head.createSpan({ attr: { "aria-live": "polite" } });
					action(
						head,
						"m6-all",
						"Atur ulang",
						() => {
							draft = [...standard];
							refresh();
						},
						"rotate-ccw",
					);
					const deck = body.createDiv("m6-chosen");
					const find = body.createEl("input", {
						cls: "m6-filter",
						type: "search",
						attr: {
							placeholder: "Cari fitur untuk ditambahkan…",
							"aria-label": "Cari fitur untuk ditambahkan",
						},
					});
					const matches = body.createDiv("m6-matches");
					const save = action(
						header,
						"m6-solid",
						"Simpan pintasan",
						() => {
							h.app.saveLocalStorage(pref, draft);
							close();
							h.renderPage();
							h.bodyEl.querySelector<HTMLButtonElement>(".m6-edit")?.focus({ preventScroll: true });
						},
						"check",
					);
					function filter() {
						const q = find.value.trim().toLowerCase();
						const hits = (Object.keys(PAGES) as Page[])
							.filter(
								(id) =>
									known(id) &&
									!draft.includes(id) &&
									(PAGES[id]!.label + " " + PAGES[id]!.desc).toLowerCase().includes(q),
							)
							.sort((a, b) => PAGES[a]!.label.localeCompare(PAGES[b]!.label, "id"));
						matches.empty();
						if (draft.length === 10) {
							matches.createDiv({ text: "Hapus satu pintasan untuk menambah fitur lain." });
							return;
						}
						if (!hits.length) matches.createDiv({ text: "Fitur tidak ditemukan." });
						hits.forEach((id) =>
							action(
								matches,
								"m6-link",
								PAGES[id]!.label,
								() => {
									draft.push(id);
									find.value = "";
									refresh();
									find.focus();
								},
								"plus",
							),
						);
					}
					function refresh() {
						label.setText(draft.length + " / 10 pintasan");
						save.disabled = !draft.length;
						deck.empty();
						draft.forEach((id, index) => {
							const text = PAGES[id]!.label;
							const row = deck.createDiv("m6-row");
							row.createSpan({ text });
							const up = action(
								row,
								"m6-order",
								"Naikkan " + text,
								() => {
									[draft[index - 1], draft[index]] = [id, draft[index - 1]];
									refresh();
									deck.querySelectorAll<HTMLButtonElement>(".m6-remove")[index - 1]?.focus();
								},
								"arrow-up",
								false,
							);
							up.disabled = index === 0;
							action(
								row,
								"m6-order m6-remove",
								"Hapus " + text,
								() => {
									draft.splice(index, 1);
									refresh();
									(deck.querySelectorAll<HTMLButtonElement>(".m6-remove")[index] ?? find).focus();
								},
								"x",
								false,
							);
						});
						filter();
					}
					find.oninput = filter;
					refresh();
					save.focus();
				});
			},
			"sliders-horizontal",
		);
		tools.insertBefore(edit, tools.querySelector(".m6-all:not(.m6-edit)"));
	}
	return use.map((id) => defaults.find((t) => t[0] === id) ?? [id, PAGES[id]!.label, ""]);
}
