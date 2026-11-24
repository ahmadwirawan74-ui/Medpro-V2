"""Buat src/f-ped-data.ts dari tabel LMS resmi WHO (xlsx, Child Growth Standards 2006 & Growth Reference 2007)
dan CDC 2000 (2–20 tahun, domain publik; disalin dari tabel LMS CDC dalam format JSON).
Pakai: python3 tools/ped_growth.py"""
import openpyxl, json, os
H = os.path.dirname(os.path.abspath(__file__)); D = H + "/data/growth"; W = D + "/who-xlsx"
def xl(path, xcol=0):
    ws = openpyxl.load_workbook(path, read_only=True).active
    rows = list(ws.iter_rows(values_only=True)); hd = [str(h).strip() for h in rows[0]]
    li, mi, si = hd.index("L"), hd.index("M"), hd.index("S")
    return [[float(r[xcol]), round(float(r[li]), 4), round(float(r[mi]), 4), round(float(r[si]), 5)] for r in rows[1:] if r[0] is not None]
def merge(*parts):
    out = {}
    for p in parts:
        for r in p: out[r[0]] = r
    return [out[k] for k in sorted(out)]
T = {}
for sx, s in (("m", "boys"), ("f", "girls")):
    T.setdefault("wfa", {})[sx] = xl(f"{W}/weightForAge/tab_wfa_{s}_p_0_5.xlsx")                         # bulan 0–60
    T.setdefault("lhfa", {})[sx] = merge(xl(f"{W}/heightForAge/tab_lhfa_{s}_p_0_2.xlsx"), xl(f"{W}/heightForAge/tab_lhfa_{s}_p_2_5.xlsx"))
    T.setdefault("wfl", {})[sx] = xl(f"{W}/weightForHeight/tab_wfl_{s}_p_0_2.xlsx")                       # cm 45–110
    T.setdefault("wfh", {})[sx] = xl(f"{W}/weightForHeight/tab_wfh_{s}_p_2_5.xlsx")                       # cm 65–120
    T.setdefault("bfa", {})[sx] = merge(xl(f"{W}/bmiForAge/tab_bmi_{s}_p_0_2.xlsx"), xl(f"{W}/bmiForAge/tab_bmi_{s}_p_2_5.xlsx"))
    T.setdefault("hfa7", {})[sx] = xl(f"{W}/heightForAge/hfa-{s}-perc-who2007-exp.xlsx")                    # bulan 61–228
    T.setdefault("bfa7", {})[sx] = xl(f"{W}/bmiForAge/bmi-{s}-perc-who2007-exp.xlsx")
# WHO 2007 BB/U 5–10 tahun (tidak ada di xlsx paket) dari JSON rcpch (angka asli WHO)
w7 = json.load(open(f"{D}/who_2007_children.json"))["measurement"]["weight"]
c = json.load(open(f"{D}/cdc2-20.json"))["measurement"]
def js(lst, mul=12): return [[round(r["decimal_age"] * mul, 2), round(r["L"], 4), round(r["M"], 4), round(r["S"], 5)] for r in lst if r.get("L") is not None]
for sx, s in (("m", "male"), ("f", "female")):
    T.setdefault("wfa7", {})[sx] = [r for r in js(w7[s]) if 61 <= r[0] <= 120.5]
    T.setdefault("cdc_wfa", {})[sx] = js(c["weight"][s]); T.setdefault("cdc_hfa", {})[sx] = js(c["height"][s]); T.setdefault("cdc_bfa", {})[sx] = js(c["bmi"][s])
# Lingkar kepala WHO 0–5 th & CDC bayi 0–36 bln (rcpchgrowth: angka asli WHO MGRS 2006 & CDC 2000)
wi = json.load(open(f"{D}/who_infants.json"))["measurement"]; wc = json.load(open(f"{D}/who_children.json"))["measurement"]
ci = json.load(open(f"{D}/cdc_infants.json"))["measurement"]
def thin(lst):
    out = []; last = -9
    for r in lst:
        mo = r["decimal_age"] * 12
        step = 0.23 if mo < 3.05 else 0.99
        if mo - last >= step or r is lst[-1]: out.append([round(mo, 3), round(r["L"], 4), round(r["M"], 4), round(r["S"], 5)]); last = mo
    return out
for sx, s in (("m", "male"), ("f", "female")):
    T.setdefault("hcfa", {})[sx] = merge(thin(wi["ofc"][s]), thin(wc["ofc"][s]))
    T.setdefault("cdc_hc", {})[sx] = js(ci["ofc"][s]); T.setdefault("cdc_iwfa", {})[sx] = js(ci["weight"][s]); T.setdefault("cdc_ilfa", {})[sx] = js(ci["height"][s])
src = "/* Dibuat otomatis oleh tools/ped_growth.py — jangan diedit manual.\n * WHO Child Growth Standards (2006) & WHO Growth Reference 2007 (© WHO, tabel LMS resmi);\n * CDC 2000 Growth Charts 0–36 bulan & 2–20 tahun (domain publik, NCHS/CDC). Format baris: [x, L, M, S]; x = bulan atau cm. */\n"
src += "export type LMS = [number, number, number, number];\nexport const GROWTH: Record<string, { m: LMS[]; f: LMS[] }> = " + json.dumps(T, separators=(",", ":")) + ";\n"
open(os.path.dirname(H) + "/src/f-ped-data.ts", "w").write(src)
print({k: (len(v["m"]), v["m"][0][0], v["m"][-1][0]) for k, v in T.items()}, len(src))
