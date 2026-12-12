/* ==========================================================================
   MedPro 5.2 — Design System "Klinis" · Lapisan 4: Dashboard, Favorit, Kuis & latihan
   ========================================================================== */

/* ---------- Dashboard Ceria: baris atas (banner + Pomodoro) ---------- */
.mp[data-mp-theme] .mp-dash { display: flex; flex-direction: column; gap: 18px; }
.mp[data-mp-theme] .mp-dash > * { margin: 0 !important; }
.mp[data-mp-theme] .mp-dash-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 380px); gap: 18px; align-items: stretch; }
.mp[data-mp-theme] .mp-hero2 {
	position: relative; overflow: hidden; isolation: isolate; min-height: 250px; padding: 30px 34px 26px; padding-right: min(44%, 420px); border-radius: var(--ds-r-xl);
	background: var(--ds-grad-hero); color: #fff; box-shadow: 0 24px 48px -26px rgba(31, 69, 201, .75);
}
.mp[data-mp-theme] .mp-hero2::before { content: ""; position: absolute; right: -60px; bottom: -110px; width: 360px; height: 360px; border-radius: 50%; background: rgba(255, 255, 255, .08); z-index: -1; }
.mp[data-mp-theme] .mp-hero2-t { position: relative; z-index: 2; display: flex; flex-direction: column; gap: 8px; }
.mp[data-mp-theme] .mp-hero2-date { font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, .78); text-transform: capitalize; }
.mp[data-mp-theme] .mp-hero2-hi { margin: 0; font-family: var(--ds-display); font-style: italic; font-weight: 700; font-size: clamp(26px, 2.2vw + 12px, 38px); line-height: 1.12; letter-spacing: -0.01em; color: #fff; text-shadow: 0 3px 14px rgba(10, 30, 110, .3); }
.mp[data-mp-theme] .mp-hero2-q { margin: 0; font-family: var(--ds-display); font-style: italic; font-weight: 500; font-size: 15px; line-height: 1.5; color: rgba(255, 255, 255, .92); max-width: 520px; }
.mp[data-mp-theme] .mp-hero2-act { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 4px; }
.mp[data-mp-theme] .mp-hero2-go { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 10px; height: 46px; padding: 0 22px; border-radius: 99px; cursor: pointer; background: #fff; color: #1b3f9e; font-family: var(--ds-display); font-weight: 700; font-size: 14.5px; box-shadow: 0 12px 24px -12px rgba(10, 30, 110, .7); transition: transform var(--ds-t2), box-shadow var(--ds-t2); max-width: 100%; }
.mp[data-mp-theme] .mp-hero2-go > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mp[data-mp-theme] .mp-hero2-go:hover { transform: translateY(-2px); box-shadow: 0 16px 28px -12px rgba(10, 30, 110, .8); }
.mp[data-mp-theme] .mp-hero2-go:focus-visible { box-shadow: 0 0 0 4px rgba(255, 255, 255, .5); }
.mp[data-mp-theme] .mp-hero2-go svg { width: 18px; height: 18px; }
.mp[data-mp-theme] .mp-hero2-search { margin-top: 6px; max-width: 560px; }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-mh-search { min-height: 46px; background: rgba(255, 255, 255, .96); border: 0; box-shadow: 0 12px 26px -16px rgba(10, 30, 110, .7); }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-mh-search input { font-size: 14.5px; color: var(--ds-text); }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-h2-try { display: flex; flex-wrap: nowrap; gap: 6px; margin-top: 10px; overflow-x: auto; scrollbar-width: none; align-items: center; }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-h2-try::-webkit-scrollbar { display: none; }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-h2-try.is-hidden { display: none; }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-h2-try > .mp-small { color: rgba(255, 255, 255, .8) !important; flex: none; }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-h2-chip { flex: none; min-height: 30px; font-size: 12.5px; background: rgba(255, 255, 255, .16); color: #fff; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .25); }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-h2-chip:hover { background: rgba(255, 255, 255, .26); color: #fff; }
.mp[data-mp-theme^="pro"] .mp-hero2-search .mp-mh-res.is-open { position: absolute; left: 0; right: 0; z-index: 30; margin-top: 8px; color: var(--ds-text); }
.mp[data-mp-theme] .mp-hero2-art { position: absolute; right: 8px; bottom: 0; top: 0; width: min(46%, 440px); z-index: 1; pointer-events: none; }
.mp[data-mp-theme] .mp-hero2-art .mp-art svg { width: 100%; height: 100%; display: block; }
.mp[data-mp-theme] .mp-hero2-hosp { position: absolute; right: 0; bottom: 0; width: 62%; opacity: .95; }
.mp[data-mp-theme] .mp-hero2-doc { position: absolute; left: 8%; bottom: -6px; width: 52%; filter: drop-shadow(0 16px 22px rgba(10, 30, 110, .4)); }
.mp[data-mp-theme] .mp-hero2-ecg { position: absolute; left: 0; bottom: 18px; width: 58%; opacity: .55; }
@container mp (max-width: 1100px) { .mp[data-mp-theme] .mp-dash-top { grid-template-columns: minmax(0, 1fr); } }
@container mp (max-width: 760px) {
	.mp[data-mp-theme] .mp-hero2 { padding: 22px 20px 18px; padding-right: 20px; min-height: 0; border-radius: 26px; }
	.mp[data-mp-theme] .mp-hero2-t { padding-right: 112px; }
	.mp[data-mp-theme] .mp-hero2-search { margin-right: -112px; }
	.mp[data-mp-theme] .mp-hero2-art { width: 132px; height: 160px; top: 8px; bottom: auto; right: 4px; }
	.mp[data-mp-theme] .mp-hero2-hosp, .mp[data-mp-theme] .mp-hero2-ecg { display: none !important; }
	.mp[data-mp-theme] .mp-hero2-doc { left: 0; width: 100%; bottom: 0; }
	.mp[data-mp-theme] .mp-hero2-q { font-size: 13.5px; }
}

/* Pomodoro bertomat */
.mp[data-mp-theme] .mp-pomo2 {
	position: relative; overflow: hidden; isolation: isolate; display: flex; flex-direction: column; gap: 6px; padding: 22px 24px 18px; border-radius: var(--ds-r-xl);
	background: var(--ds-grad-violet); color: #fff; box-shadow: 0 24px 48px -26px rgba(79, 70, 229, .8); min-height: 250px; box-sizing: border-box;
}
.mp[data-mp-theme] .mp-pomo2::before { content: ""; position: absolute; right: -50px; top: -70px; width: 220px; height: 220px; border-radius: 50%; background: rgba(255, 255, 255, .08); z-index: -1; }
.mp[data-mp-theme] .mp-pomo2-h { display: flex; align-items: center; gap: 8px; position: relative; z-index: 2; }
.mp[data-mp-theme] .mp-pomo2-ic { width: 30px; height: 30px; }
.mp[data-mp-theme] .mp-pomo2-n { font-family: var(--ds-display); font-weight: 700; font-size: 17px; }
.mp[data-mp-theme] .mp-pomo2-fm { all: unset; cursor: pointer; padding: 4px 10px; border-radius: 99px; background: #22c55e; color: #fff; font-size: 11.5px; font-weight: 700; box-shadow: 0 6px 14px -6px rgba(34, 197, 94, .9); }
.mp[data-mp-theme] .mp-pomo2-fm:hover { filter: brightness(1.08); }
.mp[data-mp-theme] .mp-pomo2-fm:focus-visible { box-shadow: 0 0 0 3px rgba(255, 255, 255, .5); }
.mp[data-mp-theme] .mp-pomo2-time { position: relative; z-index: 2; margin-top: 6px; font-family: var(--ds-display); font-weight: 700; font-size: 58px; line-height: 1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; text-shadow: 0 4px 18px rgba(20, 20, 90, .35); }
.mp[data-mp-theme] .mp-pomo2-s { position: relative; z-index: 2; font-size: 14px; font-weight: 600; color: rgba(255, 255, 255, .9); max-width: 60%; }
.mp[data-mp-theme] .mp-pomo2-ctl { position: relative; z-index: 2; display: flex; align-items: center; gap: 10px; margin-top: 10px; }
.mp[data-mp-theme] .mp-pomo2-main { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 8px; height: 46px; padding: 0 24px; border-radius: 99px; cursor: pointer; background: #fff; color: #3b3fb6; font-family: var(--ds-display); font-weight: 700; font-size: 15px; box-shadow: 0 12px 24px -12px rgba(20, 20, 90, .7); }
.mp[data-mp-theme] .mp-pomo2-main:hover { transform: translateY(-1px); }
.mp[data-mp-theme] .mp-pomo2-main:focus-visible { box-shadow: 0 0 0 4px rgba(255, 255, 255, .5); }
.mp[data-mp-theme] .mp-pomo2-main svg { width: 18px; height: 18px; fill: currentColor; }
.mp[data-mp-theme] .mp-pomo2-round { all: unset; box-sizing: border-box; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; cursor: pointer; background: rgba(255, 255, 255, .16); color: #fff; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .25); }
.mp[data-mp-theme] .mp-pomo2-round:hover:not(:disabled) { background: rgba(255, 255, 255, .26); }
.mp[data-mp-theme] .mp-pomo2-round:disabled { opacity: .45; cursor: default; }
.mp[data-mp-theme] .mp-pomo2-round:focus-visible { box-shadow: 0 0 0 3px rgba(255, 255, 255, .5); }
.mp[data-mp-theme] .mp-pomo2-round svg { width: 19px; height: 19px; }
.mp[data-mp-theme] .mp-pomo2-meta { position: relative; z-index: 2; font-size: 12px; color: rgba(255, 255, 255, .78); margin-top: 4px; max-width: 62%; }
.mp[data-mp-theme] .mp-pomo2-pre { position: relative; z-index: 2; display: flex; gap: 6px; margin-top: 4px; }
.mp[data-mp-theme] .mp-pomo2-pre button { all: unset; cursor: pointer; padding: 3px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 700; color: rgba(255, 255, 255, .85); background: rgba(255, 255, 255, .12); }
.mp[data-mp-theme] .mp-pomo2-pre button.is-on { background: #fff; color: #3b3fb6; }
.mp[data-mp-theme] .mp-pomo2-pre button:focus-visible { box-shadow: 0 0 0 3px rgba(255, 255, 255, .5); }
.mp[data-mp-theme] .mp-pomo2-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: rgba(255, 255, 255, .14); z-index: 2; }
.mp[data-mp-theme] .mp-pomo2-bar > div { height: 100%; background: #fff; border-radius: 0 3px 3px 0; transition: width 1s linear; }
.mp[data-mp-theme] .mp-pomo2-art { position: absolute; right: -6px; bottom: 6px; width: 46%; max-width: 172px; z-index: 1; filter: drop-shadow(0 14px 20px rgba(20, 20, 90, .35)); pointer-events: none; }
.mp[data-mp-theme] .mp-pomo2-art svg { width: 100%; height: auto; display: block; }
@container mp (max-width: 420px) { .mp[data-mp-theme] .mp-pomo2-time { font-size: 48px; } .mp[data-mp-theme] .mp-pomo2-art { width: 40%; } }

/* pemberitahuan */
.mp[data-mp-theme] .mp-dash-notices { display: flex; flex-direction: column; gap: 12px; }
.mp[data-mp-theme] .mp-dash-notices > * { margin: 0 !important; }

/* ---------- Akses cepat (ikon 3D lembut) ---------- */
.mp[data-mp-theme] .mp-qtiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); gap: 12px; }
.mp[data-mp-theme] .mp-qtile {
	all: unset; box-sizing: border-box; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 8px; min-width: 0; padding: 16px 8px 14px; cursor: pointer; text-align: center;
	border-radius: 22px; background: var(--ds-surface); box-shadow: var(--ds-shadow-sm); transition: transform var(--ds-t2) var(--ds-ease), box-shadow var(--ds-t2);
}
.mp[data-mp-theme] .mp-qtile:hover { transform: translateY(-3px); box-shadow: var(--ds-shadow-md); }
.mp[data-mp-theme] .mp-qtile:active { transform: translateY(-1px) scale(.98); }
.mp[data-mp-theme] .mp-qtile:focus-visible { box-shadow: var(--ds-focus), var(--ds-shadow-sm); }
.mp[data-mp-theme] .mp-qtile-ic { width: 54px; height: 54px; transition: transform var(--ds-t2) var(--ds-ease); }
.mp[data-mp-theme] .mp-qtile:hover .mp-qtile-ic { transform: scale(1.06) rotate(-3deg); }
.mp[data-mp-theme] .mp-qtile-t { font-family: var(--ds-display); font-weight: 500; font-size: 13px; line-height: 1.25; color: var(--ds-text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.mp[data-mp-theme] .mp-qtile-n { position: absolute; top: 8px; right: 10px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: #ff4d5e; color: #fff; font-size: 11px; font-weight: 700; display: grid; place-items: center; }
@container mp (max-width: 760px) { .mp[data-mp-theme] .mp-qtiles { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; } .mp[data-mp-theme] .mp-qtile { padding: 12px 4px 10px; border-radius: 18px; } .mp[data-mp-theme] .mp-qtile-ic { width: 42px; height: 42px; } .mp[data-mp-theme] .mp-qtile-t { font-size: 11.5px; } }
@container mp (max-width: 360px) { .mp[data-mp-theme] .mp-qtiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

/* ---------- Kartu dashboard ---------- */
.mp[data-mp-theme] .mp-dash-row3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
@container mp (max-width: 1180px) { .mp[data-mp-theme] .mp-dash-row3 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container mp (max-width: 760px) { .mp[data-mp-theme] .mp-dash-row3 { grid-template-columns: minmax(0, 1fr); gap: 14px; } }
.mp[data-mp-theme] .mp-dcard { position: relative; overflow: hidden; display: flex; flex-direction: column; min-width: 0; padding: 20px 22px; border-radius: var(--ds-r-lg); background: var(--ds-surface); box-shadow: var(--ds-shadow-sm); }
.mp[data-mp-theme] .mp-dcard-h { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; min-width: 0; position: relative; z-index: 2; }
.mp[data-mp-theme] .mp-dcard-ic { width: 30px; height: 30px; flex: none; }
.mp[data-mp-theme] .mp-dcard-ic.is-lucide { display: grid; place-items: center; color: var(--ds-primary); }
.mp[data-mp-theme] .mp-dcard-t { flex: 1; min-width: 0; margin: 0; font-family: var(--ds-display); font-weight: 700; font-size: 16.5px; color: var(--ds-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.01em; }
.mp[data-mp-theme] .mp-dcard-r { flex: none; }
.mp[data-mp-theme] .mp-dcard-more { all: unset; flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 4px 6px; border-radius: 8px; cursor: pointer; color: var(--ds-primary-text); font-size: 12.5px; font-weight: 700; }
.mp[data-mp-theme] .mp-dcard-more:hover { background: var(--ds-primary-soft); }
.mp[data-mp-theme] .mp-dcard-more:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-dcard-more svg { width: 14px; height: 14px; }
.mp[data-mp-theme] .mp-dcard-b { position: relative; flex: 1; display: flex; flex-direction: column; min-width: 0; }
.mp[data-mp-theme] .mp-dash-muted { font-size: 13px; color: var(--ds-text-3); line-height: 1.55; }

/* daftar penyakit */
.mp[data-mp-theme] .mp-dlist { position: relative; z-index: 2; display: flex; flex-direction: column; gap: 2px; max-width: 72%; }
.mp[data-mp-theme] .mp-drow { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 12px; width: 100%; padding: 7px 8px; border-radius: 14px; cursor: pointer; color: var(--ds-text); transition: background-color var(--ds-t1); }
.mp[data-mp-theme] .mp-drow:hover { background: var(--ds-surface-2); }
.mp[data-mp-theme] .mp-drow:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-drow-ic { width: 38px; height: 38px; flex: none; padding: 6px; box-sizing: border-box; border-radius: 12px; background: var(--ds-sunken); display: grid; place-items: center; }
.mp[data-mp-theme] .mp-drow-t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.mp[data-mp-theme] .mp-drow-n { font-family: var(--ds-display); font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp[data-mp-theme] .mp-drow-s { font-size: 12px; color: var(--ds-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp[data-mp-theme] .mp-drow-go { color: var(--ds-text-4); display: grid; place-items: center; }
.mp[data-mp-theme] .mp-drow-go svg { width: 16px; height: 16px; }
.mp[data-mp-theme] .mp-drow-av { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border-radius: 50%; background: var(--ds-primary-soft); color: var(--ds-primary-text); font-weight: 700; }
.mp[data-mp-theme] .mp-dz-card .mp-dlist { max-width: 74%; }
.mp[data-mp-theme] .mp-dz-deco { display: block; position: absolute; right: -26px; bottom: -20px; width: 46%; max-width: 230px; z-index: 1; pointer-events: none; }
.mp[data-mp-theme] .mp-dz-deco .mp-art svg { width: 100%; height: auto; display: block; }
.mp[data-mp-theme] .mp-dz-deco .mp-art { display: block; padding: 18px; border-radius: 50%; background: radial-gradient(closest-side, var(--ds-sky-strong, #d3e6ff), transparent); }
.mp[data-mp-theme] .mp-dz-tag { position: absolute; left: 10%; bottom: 26px; padding: 5px 12px; border-radius: 10px; background: #fff; color: #1f4fd1; font-family: var(--ds-display); font-style: italic; font-weight: 700; font-size: 12.5px; transform: rotate(-6deg); box-shadow: var(--ds-shadow-sm); }
@container mp (max-width: 520px) { .mp[data-mp-theme] .mp-dz-card .mp-dlist { max-width: 100%; } .mp[data-mp-theme] .mp-dz-deco { display: none; } }

/* insight belajar */
.mp[data-mp-theme] .mp-ins-seg { display: flex; gap: 2px; padding: 3px; border-radius: 99px; background: var(--ds-sunken); }
.mp[data-mp-theme] .mp-ins-seg button { all: unset; cursor: pointer; padding: 4px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 700; color: var(--ds-text-3); }
.mp[data-mp-theme] .mp-ins-seg button.is-on { background: var(--ds-surface); color: var(--ds-primary-text); box-shadow: var(--ds-shadow-xs); }
.mp[data-mp-theme] .mp-ins-seg button:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-ins-top { display: flex; align-items: center; gap: 16px; }
.mp[data-mp-theme] .mp-ins-ring { display: flex; flex-direction: column; align-items: center; gap: 6px; flex: none; }
.mp[data-mp-theme] .mp-ins-ring .mp-ds-ring { --ring: #22c3a6; background: conic-gradient(#3b82f6 0, #22c3a6 calc(var(--p) * 1turn), var(--ds-sunken-2) 0); }
.mp[data-mp-theme] .mp-ins-ring .mp-ds-ring-v { font-family: var(--ds-display); font-size: 24px; font-weight: 700; }
.mp[data-mp-theme] .mp-ins-rl { font-size: 12.5px; font-weight: 600; color: var(--ds-text-2); }
.mp[data-mp-theme] .mp-ins-stats { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.mp[data-mp-theme] .mp-ins-stat { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 14px; background: var(--ds-surface-2); box-shadow: inset 0 0 0 1px var(--ds-border); min-width: 0; }
.mp[data-mp-theme] .mp-ins-sic { width: 28px; height: 28px; flex: none; }
.mp[data-mp-theme] .mp-ins-v { font-family: var(--ds-display); font-weight: 700; font-size: 17px; line-height: 1.15; color: var(--ds-text); font-variant-numeric: tabular-nums; }
.mp[data-mp-theme] .mp-ins-l { font-size: 11.5px; color: var(--ds-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp[data-mp-theme] .mp-ins-chart { position: relative; margin-top: 14px; height: 70px; }
.mp[data-mp-theme] .mp-ins-chart svg { width: 100%; height: 100%; display: block; overflow: visible; }
.mp[data-mp-theme] .mp-ins-line { fill: none; stroke: var(--ds-primary); stroke-width: 2.6; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.mp[data-mp-theme] .mp-ins-area { fill: color-mix(in srgb, var(--ds-primary) 12%, transparent); stroke: none; }
.mp[data-mp-theme] .mp-ins-dot { fill: var(--ds-surface); stroke: var(--ds-primary); stroke-width: 2.2; vector-effect: non-scaling-stroke; }
.mp[data-mp-theme] .mp-ins-trend { position: absolute; right: 0; top: -6px; padding: 2px 9px; border-radius: 99px; background: var(--ds-success-soft); color: var(--ds-success-text); font-size: 11.5px; font-weight: 700; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ds-success) 45%, transparent); }
.mp[data-mp-theme] .mp-ins-trend.is-down { background: var(--ds-danger-soft); color: var(--ds-danger-text); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ds-danger) 40%, transparent); }

/* daftar belajar hari ini */
.mp[data-mp-theme] .mp-plan-n { padding: 3px 10px; border-radius: 99px; background: var(--ds-primary-soft); color: var(--ds-primary-text); font-size: 12px; font-weight: 700; }
.mp[data-mp-theme] .mp-plan { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.mp[data-mp-theme] .mp-plan-it { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 12px; width: 100%; padding: 9px 8px; border-radius: 14px; cursor: pointer; border-bottom: 1px solid var(--ds-border); }
.mp[data-mp-theme] .mp-plan-it:last-child { border-bottom: 0; }
.mp[data-mp-theme] .mp-plan-it:hover { background: var(--ds-surface-2); }
.mp[data-mp-theme] .mp-plan-it:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-plan-ck { display: grid; place-items: center; width: 24px; height: 24px; flex: none; border-radius: 8px; box-shadow: inset 0 0 0 2px var(--ds-border-strong); color: #fff; }
.mp[data-mp-theme] .mp-plan-it.is-done .mp-plan-ck { background: var(--ds-grad); box-shadow: 0 4px 10px -4px rgba(47, 102, 240, .8); }
.mp[data-mp-theme] .mp-plan-ck svg { width: 15px; height: 15px; stroke-width: 3; }
.mp[data-mp-theme] .mp-plan-t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.mp[data-mp-theme] .mp-plan-tt { font-family: var(--ds-display); font-weight: 500; font-size: 14px; color: var(--ds-text); }
.mp[data-mp-theme] .mp-plan-it.is-done .mp-plan-tt { color: var(--ds-text-3); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--ds-text-3) 60%, transparent); }
.mp[data-mp-theme] .mp-plan-ts { font-size: 12px; color: var(--ds-text-3); }
.mp[data-mp-theme] .mp-plan-go { all: unset; box-sizing: border-box; display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 48px; margin-top: 14px; border-radius: 99px; cursor: pointer; background: var(--ds-grad); color: #fff; font-family: var(--ds-display); font-weight: 700; font-size: 15px; box-shadow: 0 14px 26px -14px rgba(47, 102, 240, .9); transition: transform var(--ds-t2); }
.mp[data-mp-theme] .mp-plan-go:hover { transform: translateY(-2px); }
.mp[data-mp-theme] .mp-plan-go:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-plan-go svg { width: 18px; height: 18px; }

/* obat */
.mp[data-mp-theme] .mp-dtiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
.mp[data-mp-theme] .mp-dtile { all: unset; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; padding: 10px 4px 9px; border-radius: 16px; cursor: pointer; text-align: center; background: var(--ds-surface-2); box-shadow: inset 0 0 0 1px var(--ds-border); transition: transform var(--ds-t2), box-shadow var(--ds-t2); }
.mp[data-mp-theme] .mp-dtile:hover { transform: translateY(-2px); box-shadow: inset 0 0 0 1px var(--ds-border-strong), var(--ds-shadow-sm); background: var(--ds-surface); }
.mp[data-mp-theme] .mp-dtile:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-dtile-ic { width: 40px; height: 40px; }
.mp[data-mp-theme] .mp-dtile-n { font-family: var(--ds-display); font-weight: 600; font-size: 12px; color: var(--ds-text); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mp[data-mp-theme] .mp-dtile-s { font-size: 11px; color: var(--ds-text-3); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@container mp (max-width: 420px) { .mp[data-mp-theme] .mp-dtiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

/* kalkulator cepat */
.mp[data-mp-theme] .mp-ctiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.mp[data-mp-theme] .mp-ctile { all: unset; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 84px; padding: 10px 6px; border-radius: 16px; cursor: pointer; text-align: center; background: var(--ds-surface-2); box-shadow: inset 0 0 0 1px var(--ds-border); transition: transform var(--ds-t2), box-shadow var(--ds-t2); }
.mp[data-mp-theme] .mp-ctile:hover { transform: translateY(-2px); background: var(--ds-surface); box-shadow: inset 0 0 0 1px var(--ds-border-strong), var(--ds-shadow-sm); }
.mp[data-mp-theme] .mp-ctile:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-ctile-ic { width: 34px; height: 34px; }
.mp[data-mp-theme] .mp-ctile-t { font-family: var(--ds-display); font-weight: 600; font-size: 12px; color: var(--ds-text); line-height: 1.25; }

/* tips harian */
.mp[data-mp-theme] .mp-tip-card { background: linear-gradient(135deg, var(--ds-surface) 55%, color-mix(in srgb, #f472b6 9%, var(--ds-surface))); }
.mp[data-mp-theme] .mp-tip-t { position: relative; z-index: 2; max-width: 64%; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.mp[data-mp-theme] .mp-tip-d { font-size: 11.5px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--ds-primary-text); }
.mp[data-mp-theme] .mp-tip-p { margin: 0; font-family: var(--ds-display); font-weight: 600; font-size: 14px; line-height: 1.5; color: var(--ds-text); display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
.mp[data-mp-theme] .mp-tip-go { all: unset; align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; margin-top: 6px; padding: 7px 14px; border-radius: 99px; cursor: pointer; background: linear-gradient(135deg, #8b7bff, #6d5cf5); color: #fff; font-family: var(--ds-display); font-weight: 600; font-size: 12.5px; box-shadow: 0 10px 18px -10px rgba(109, 92, 245, .9); }
.mp[data-mp-theme] .mp-tip-go:hover { filter: brightness(1.06); }
.mp[data-mp-theme] .mp-tip-go:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-tip-go svg { width: 14px; height: 14px; }
.mp[data-mp-theme] .mp-tip-art { position: absolute; right: -10px; bottom: -8px; width: 40%; max-width: 170px; z-index: 1; pointer-events: none; }
.mp[data-mp-theme] .mp-tip-art svg { width: 100%; height: auto; display: block; }

/* hari ini: agenda, pasien */
.mp[data-mp-theme] .mp-dash-today { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; align-items: start; }
.mp[data-mp-theme] .mp-dash-today > * { margin: 0 !important; min-width: 0; }
.mp[data-mp-theme] .mp-pts-card .mp-drow { padding: 8px 4px; }

/* ---------- Favorit ---------- */
.mp[data-mp-theme] .mp-fav-search { margin: 0 0 12px; }
.mp[data-mp-theme] .mp-fav-list { display: flex; flex-direction: column; gap: 8px; }
.mp[data-mp-theme] .mp-fav-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.mp[data-mp-theme] .mp-fav-open {
	all: unset; box-sizing: border-box; flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 11px 14px; cursor: pointer;
	border-radius: 12px; border: 1px solid var(--ds-border); background: var(--ds-surface); box-shadow: var(--ds-shadow-xs); transition: border-color var(--ds-t1), background-color var(--ds-t1);
}
.mp[data-mp-theme] .mp-fav-open:hover { border-color: var(--ds-border-strong); background: var(--ds-surface-2); }
.mp[data-mp-theme] .mp-fav-open:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme] .mp-fav-ic { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border-radius: 10px; font-size: 17px; background: color-mix(in srgb, var(--c, var(--ds-primary)) 11%, var(--ds-surface)); color: color-mix(in srgb, var(--c, var(--ds-primary)) 82%, var(--ds-text)); }
.mp[data-mp-theme] .mp-fav-ic svg { width: 18px; height: 18px; }
.mp[data-mp-theme] .mp-fav-t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.mp[data-mp-theme] .mp-fav-tt { font-size: 14.5px; font-weight: 600; color: var(--ds-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp[data-mp-theme] .mp-fav-ts { font-size: 12.5px; color: var(--ds-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp[data-mp-theme] .mp-fav-body > .mp-ds-sec:first-child { margin-top: 6px; }

/* ---------- Kuis & latihan ---------- */
.mp[data-mp-theme] .mp-lt-stats { display: grid; grid-template-columns: 1.15fr 1.6fr .75fr .75fr; gap: 12px; }
.mp[data-mp-theme] .mp-lt-stat { padding: 14px 16px; }
.mp[data-mp-theme] .mp-lt-stat > .mp-ds-card-b { display: flex; align-items: center; gap: 14px; height: 100%; }
.mp[data-mp-theme] .mp-lt-stat.is-mini > .mp-ds-card-b { flex-direction: column; align-items: flex-start; justify-content: center; gap: 2px; }
.mp[data-mp-theme] .mp-lt-st { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.mp[data-mp-theme] .mp-lt-st.is-wide { flex: 1; }
.mp[data-mp-theme] .mp-lt-sv { font-size: 15px; font-weight: 650; color: var(--ds-text); }
.mp[data-mp-theme] .mp-lt-ss { font-size: 12.5px; color: var(--ds-text-3); }
.mp[data-mp-theme] .mp-lt-big { font-size: 28px; font-weight: 700; color: var(--ds-text); font-variant-numeric: tabular-nums; letter-spacing: -0.02em; line-height: 1.1; }
.mp[data-mp-theme] .mp-lt-stat.is-due .mp-lt-big { color: var(--ds-primary-text); }
.mp[data-mp-theme] .mp-lt-sys .mp-ds-chip { min-height: 34px; }
.mp[data-mp-theme] .mp-lt-n { font-size: 11px; font-weight: 700; color: var(--ds-text-3); }
.mp[data-mp-theme] .mp-lt-sys .mp-ds-chip.is-on .mp-lt-n { color: inherit; }
.mp[data-mp-theme] .mp-lt-pool { margin-top: 12px; }
.mp[data-mp-theme] .mp-lt-modes { display: flex; flex-wrap: wrap; gap: 8px; }
.mp[data-mp-theme] .mp-lt-more { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
@container mp (max-width: 900px) { .mp[data-mp-theme] .mp-lt-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container mp (max-width: 420px) { .mp[data-mp-theme] .mp-lt-stat > .mp-ds-card-b { flex-direction: column; align-items: flex-start; } }

/* ---------- Panel Arena (dipakai di penyakit, obat, PF, prosedur, Kuis & latihan) ---------- */
.mp[data-mp-theme^="pro"] .mp-ar-panel { padding: 18px 20px; border-radius: var(--ds-r-lg) !important; border: 1px solid var(--ds-border) !important; background: var(--ds-surface) !important; background-image: none !important; box-shadow: var(--ds-shadow-xs) !important; color: var(--ds-text); }
.mp[data-mp-theme^="pro"] .mp-ar-pk { font-size: 11.5px; font-weight: 700; letter-spacing: .07em; color: var(--ds-accent-text) !important; }
.mp[data-mp-theme^="pro"] .mp-ar-pt { font-size: 17px; font-weight: 700; color: var(--ds-text); letter-spacing: -0.01em; }
.mp[data-mp-theme^="pro"] .mp-ar-ring { background: conic-gradient(var(--ds-primary) calc(var(--p, 0) * 1%), var(--ds-sunken-2) 0) !important; box-shadow: none !important; }
.mp[data-mp-theme^="pro"] .mp-ar-ring::before { background: var(--ds-surface) !important; }
.mp[data-mp-theme^="pro"] :is(.mp-ar-plv, .mp-ar-pst) { border-radius: 12px !important; border: 1px solid var(--ds-border) !important; background: var(--ds-surface-2) !important; background-image: none !important; box-shadow: none !important; }
.mp[data-mp-theme^="pro"] .mp-ar-lvbar { background: var(--ds-sunken-2) !important; border-radius: 99px; }
.mp[data-mp-theme^="pro"] .mp-ar-lvbar > div { background: var(--ds-primary) !important; background-image: none !important; border-radius: 99px; }
.mp[data-mp-theme^="pro"] .mp-ar-mode { border-radius: 14px !important; border: 1px solid var(--ds-border) !important; background: var(--ds-surface) !important; background-image: none !important; box-shadow: var(--ds-shadow-xs) !important; color: var(--ds-text) !important; transition: border-color var(--ds-t1), box-shadow var(--ds-t2), transform var(--ds-t2); }
.mp[data-mp-theme^="pro"] .mp-ar-mode:hover { border-color: var(--ds-primary-soft-2) !important; box-shadow: var(--ds-shadow-md) !important; transform: translateY(-1px); }
.mp[data-mp-theme^="pro"] .mp-ar-mic { background: var(--ds-sunken) !important; background-image: none !important; box-shadow: none !important; border-radius: 10px !important; }
.mp[data-mp-theme^="pro"] .mp-ar-mt { color: var(--ds-text); font-weight: 650; }
.mp[data-mp-theme^="pro"] .mp-ar-md { color: var(--ds-text-3); }
.mp[data-mp-theme^="pro"] .mp-ar-mb { background: var(--ds-sunken) !important; color: var(--ds-text-2) !important; border-radius: 99px; }
.mp[data-mp-theme^="pro"] .mp-ar-mb.is-due { background: var(--ds-primary-soft) !important; color: var(--ds-primary-text) !important; }
.mp[data-mp-theme^="pro"] .mp-ar-gb { border-radius: 99px !important; border: 1px solid var(--ds-border) !important; background: var(--ds-surface) !important; background-image: none !important; color: var(--ds-text-2) !important; box-shadow: none !important; }
.mp[data-mp-theme^="pro"] .mp-ar-gb.is-on { background: var(--ds-primary) !important; border-color: var(--ds-primary) !important; color: #fff !important; }
@container mp (max-width: 560px) { .mp[data-mp-theme^="pro"] .mp-v3-nrow { justify-content: stretch; } .mp[data-mp-theme^="pro"] .mp-v3-nrow > * { flex: 1 1 auto !important; } }


/* ---------- Kartu "Apa yang baru" (gaya Ceria) ---------- */
.mp[data-mp-theme^="pro"] .mp-v3-new { padding: 20px 22px !important; border: 0 !important; background: var(--ds-surface) !important; background-image: none !important; }
.mp[data-mp-theme^="pro"] .mp-v3-nh { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.mp[data-mp-theme^="pro"] .mp-v3-nb { padding: 4px 11px; border-radius: 99px; background: var(--ds-grad) !important; color: #fff !important; font-size: 11px; font-weight: 700; letter-spacing: .06em; box-shadow: 0 6px 14px -6px rgba(47, 102, 240, .8) !important; }
.mp[data-mp-theme^="pro"] .mp-v3-nt { font-family: var(--ds-display); font-size: 17px; font-weight: 700; color: var(--ds-text); }
.mp[data-mp-theme^="pro"] .mp-v3-ng { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
.mp[data-mp-theme^="pro"] .mp-v3-ni { display: flex; gap: 10px; align-items: flex-start; padding: 12px !important; border-radius: 16px !important; background: var(--ds-surface-2) !important; background-image: none !important; border: 0 !important; box-shadow: inset 0 0 0 1px var(--ds-border) !important; }
.mp[data-mp-theme^="pro"] .mp-v3-nic { display: grid; place-items: center; width: 34px; height: 34px; flex: none; border-radius: 11px; background: var(--ds-primary-soft) !important; background-image: none !important; color: var(--ds-primary-text); box-shadow: none !important; }
.mp[data-mp-theme^="pro"] .mp-v3-nic svg { width: 18px; height: 18px; }
.mp[data-mp-theme^="pro"] .mp-v3-nit { font-family: var(--ds-display); font-size: 14px; font-weight: 600; color: var(--ds-text); }
.mp[data-mp-theme^="pro"] .mp-v3-nid { font-size: 12.5px; color: var(--ds-text-2); line-height: 1.5; margin-top: 2px; }
.mp[data-mp-theme^="pro"] .mp-v3-nrow { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.mp[data-mp-theme^="pro"] :is(.mp-v3-ngo, .mp-v3-nok) { flex: none !important; min-height: 40px; padding: 0 18px; border-radius: 99px !important; font-family: var(--ds-display); font-size: 13.5px; font-weight: 600; cursor: pointer; background-image: none !important; }
.mp[data-mp-theme^="pro"] .mp-v3-ngo { background: var(--ds-grad) !important; color: #fff !important; border: 0 !important; box-shadow: 0 10px 20px -10px rgba(47, 102, 240, .8) !important; }
.mp[data-mp-theme^="pro"] .mp-v3-nok { background: var(--ds-surface) !important; color: var(--ds-text) !important; border: 0 !important; box-shadow: inset 0 0 0 1px var(--ds-border), var(--ds-shadow-xs) !important; }
.mp[data-mp-theme^="pro"] .mp-v3-nok:hover { background: var(--ds-surface-2) !important; }
.mp[data-mp-theme^="pro"] .mp-v3-new.is-out { opacity: 0; transform: translateY(-4px); transition: all var(--ds-t2); }
/* perlu perhatian & draf */
.mp[data-mp-theme^="pro"] .mp-att { border: 0 !important; box-shadow: inset 4px 0 0 var(--ds-warning), var(--ds-shadow-sm) !important; background: var(--ds-surface) !important; }
.mp[data-mp-theme^="pro"] :is(.mp-v3-rdb) { border-radius: 14px; border: 0 !important; background: var(--ds-surface-2) !important; background-image: none !important; box-shadow: inset 0 0 0 1px var(--ds-border) !important; color: var(--ds-text); }
/* pemilih profil kerja */
.mp[data-mp-theme^="pro"] .mp-np-pick { padding: 20px 22px; border-radius: var(--ds-r-lg); border: 0 !important; background: var(--ds-surface) !important; background-image: none !important; box-shadow: inset 4px 0 0 var(--ds-primary), var(--ds-shadow-sm) !important; }
.mp[data-mp-theme^="pro"] .mp-np-pick-t { font-family: var(--ds-display); font-weight: 700; font-size: 16px; color: var(--ds-text); }
.mp[data-mp-theme^="pro"] .mp-np-pick-s { color: var(--ds-text-2); font-size: 13.5px; }
.mp[data-mp-theme^="pro"] .mp-np-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-top: 12px; }
.mp[data-mp-theme^="pro"] .mp-np-opt { all: unset; box-sizing: border-box; display: flex; flex-direction: column; gap: 4px; padding: 14px; border-radius: 18px; cursor: pointer; background: var(--ds-surface-2); box-shadow: inset 0 0 0 1px var(--ds-border); transition: transform var(--ds-t2), box-shadow var(--ds-t2); }
.mp[data-mp-theme^="pro"] .mp-np-opt:hover { transform: translateY(-2px); box-shadow: inset 0 0 0 1.5px var(--ds-primary), var(--ds-shadow-sm); background: var(--ds-surface); }
.mp[data-mp-theme^="pro"] .mp-np-opt:focus-visible { box-shadow: var(--ds-focus); }
.mp[data-mp-theme^="pro"] .mp-np-emo { font-size: 24px; }
.mp[data-mp-theme^="pro"] .mp-np-lab { font-family: var(--ds-display); font-weight: 600; font-size: 14px; color: var(--ds-text); }
.mp[data-mp-theme^="pro"] .mp-np-desc { font-size: 12.5px; color: var(--ds-text-3); line-height: 1.45; }
