"""Baca nilai batang grafik SKI 2023 yang tidak berlabel angka (Gambar 6.1, 7.1, 8.2) → bars-grafik.json.
Pakai:  python3 extract_bars.py /path/Laporan_SKI_TEMATIK_2023.pdf   (perlu pdfplumber & numpy)
Hasilnya dikalibrasi dengan garis kisi sumbu / angka di teks laporan; ski2023_build.py membulatkan ke 1 desimal."""
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pdfplumber, numpy as np
from collections import Counter
from chart import groups_rotated, bars
from provs import canon
pdf = pdfplumber.open(sys.argv[1] if len(sys.argv) > 1 else 'ski2023.pdf')

def extract(pn, region, ticks=True, calib=None, label_max_top=700):
    pg = pdf.pages[pn - 1]
    B = [b for b in bars(pg, region) if b['w'] < 12]
    main = Counter(b['col'] for b in B).most_common(1)[0][0]
    # batang utama + batang INDONESIA (warna berbeda, mis. merah)
    B = [b for b in B if b['h'] > 0.5]
    G = groups_rotated([c for c in pg.chars if region[1] - 20 < c['top'] < label_max_top])
    names = []
    for g in G:
        if g['ang'] in (90, -90, 270):
            n = canon(g['text'])
            if n:
                names.append((n, (g['x0'] + g['x1']) / 2))
    base = Counter(round(b['bottom'], 1) for b in B).most_common(1)[0][0]
    B = [b for b in B if abs(b['bottom'] - base) < 1.0]
    if ticks:
        pts = []
        for g in G:
            if g['ang'] != 0:
                continue
            t = g['text'].replace(' ', '').replace(',', '.')
            try:
                v = float(t)
            except ValueError:
                continue
            if g['x1'] > min(b['x0'] for b in B):
                continue
            pts.append((v, (g['top'] + g['bottom']) / 2))
        A = np.array(sorted(pts))
        k, c0 = np.polyfit(A[:, 0], A[:, 1], 1)
        scale = -k
        y0 = c0
    rows = []
    used = set()
    for b in sorted(B, key=lambda b: b['cx']):
        nm = min(names, key=lambda n: abs(n[1] - b['cx']))
        rows.append({'name': nm[0], 'dx': round(abs(nm[1] - b['cx']), 1), 'top': b['top'], 'h': base - b['top']})
        used.add(nm[0])
    if ticks:
        for r in rows:
            r['v'] = (y0 - r['top']) / scale
    else:
        ks = [kv / next(r['h'] for r in rows if r['name'] == kn) for kn, kv in calib.items()]
        sc = float(np.mean(ks))
        for r in rows:
            r['v'] = r['h'] * sc
        print('  kalibrasi', [round(k, 5) for k in ks])
    return rows, len(names), len(used)

if __name__ == '__main__':
    out = {}
    for key, pn, region, ticks, calib in [
        ('depresi', 105, (130, 440, 600, 552), True, None),
        ('gigi', 118, (80, 420, 600, 560), False, {'Bali': 46.5, 'Sulawesi Barat': 68.4}),
        ('antimikroba', 131, (110, 280, 530, 409), True, None),
    ]:
        rows, nl, nu = extract(pn, region, ticks, calib)
        print(key, 'bars', len(rows), 'labels', nl, 'unik', nu, 'dx maks', max(r['dx'] for r in rows))
        for r in rows:
            print('   %-28s %6.3f -> %4.1f' % (r['name'], r['v'], round(r['v'] + 1e-9, 1)))
        out[key] = {r['name']: round(r['v'], 3) for r in rows}
    json.dump(out, open('bars_raw.json', 'w'), indent=1, ensure_ascii=False)
