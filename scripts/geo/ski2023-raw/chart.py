"""Ekstraksi grafik batang vektor dari PDF SKI 2023 (pdfplumber):
batang (rect) + label nilai (teks diputar) + label provinsi (teks miring/datar)."""
import pdfplumber, math, sys, json, re

def groups_rotated(chars, tol=1.2):
    """Kelompokkan karakter menjadi string berdasarkan garis dasar (mendukung teks diputar)."""
    items = []
    for c in chars:
        a, b, cc, d, e, f = c['matrix']
        n = math.hypot(a, b) or 1
        ux, uy = a / n, b / n          # arah garis dasar (koordinat PDF, y ke atas)
        off = -uy * e + ux * f          # jarak tegak lurus garis dasar
        t = ux * e + uy * f             # posisi sepanjang garis dasar
        ang = round(math.degrees(math.atan2(uy, ux)))
        items.append((ang, off, t, c))
    items.sort(key=lambda x: (x[0], x[1], x[2]))
    out = []
    for ang, off, t, c in items:
        if out and out[-1]['ang'] == ang and abs(out[-1]['off'] - off) < tol and t - out[-1]['tend'] < c['size'] * 1.6:
            g = out[-1]
            gap = t - g['tend']
            if gap > c['size'] * 0.45 and not g['text'].endswith(' '):
                g['text'] += ' '
            g['text'] += c['text']
            g['tend'] = t + (c.get('adv') or c['width'] if abs(ang) < 1 else c['size'] * 0.55)
            g['chars'].append(c)
        else:
            out.append({'ang': ang, 'off': off, 'tstart': t, 'tend': t + (c['width'] if abs(ang) < 1 else c['size'] * 0.55), 'text': c['text'], 'chars': [c]})
    for g in out:
        xs = [ch['x0'] for ch in g['chars']] + [ch['x1'] for ch in g['chars']]
        ys = [ch['top'] for ch in g['chars']] + [ch['bottom'] for ch in g['chars']]
        g['x0'], g['x1'], g['top'], g['bottom'] = min(xs), max(xs), min(ys), max(ys)
        g['text'] = g['text'].strip()
    return out

def bars(page, area):
    x0, top, x1, bottom = area
    out = []
    for r in page.rects:
        if r['x0'] < x0 or r['x1'] > x1 or r['top'] < top or r['bottom'] > bottom:
            continue
        w = r['x1'] - r['x0']
        hh = r['bottom'] - r['top']
        if w < 1.5 or hh < 0.3:
            continue
        col = r.get('non_stroking_color')
        out.append({'x0': r['x0'], 'x1': r['x1'], 'top': r['top'], 'bottom': r['bottom'], 'cx': (r['x0'] + r['x1']) / 2, 'h': hh, 'w': w, 'col': tuple(round(v, 3) for v in col) if isinstance(col, (list, tuple)) else col})
    return out
