from lib2d import *
import re, sys
O = objs(); BY = lambda s, rx: [o for o in O if o["sys"] == s and re.search(rx, o["base"])]
def voks(kotak, d, aturan):
    x0, y0, z0, x1, y1, z1 = kotak; N = [int(round((x1 - x0) / d)), int(round((y1 - y0) / d)), int(round((z1 - z0) / d))]; L = []
    for lab, S in aturan:
        for o, mode in S: L.append(f"{D}/{o['src']}/{o['sys']}.pos {D}/{o['src']}/{o['sys']}.idx {o['t0']} {o['tn']} {lab} {mode}")
    open("/tmp/v.cmd", "w").write(f"{N[0]} {N[1]} {N[2]} {x0} {y0} {z0} {d} {len(L)}\n" + "\n".join(L) + "\n"); r = subprocess.run([f"{D}/voksel", "/tmp/v.cmd", "/tmp/v.out"], check=True, capture_output=True, text=True).stdout.split("\n")
    H = {}; 
    for l in r:
        if l: a, b = map(int, l.split()); H[a] = H.get(a, 0) + b
    return np.fromfile("/tmp/v.out", np.uint8).reshape(N[2], N[1], N[0]).copy(), H
F = lambda L, m=0: [(o, m) for o in L]
