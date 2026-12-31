"""Kecilkan gambar dari mini.mjs menjadi webp tembus latar. Pemakaian: kecilkan.py <folder png> <folder webp> [ukuran]"""
import sys, os, glob
from PIL import Image
A, B = sys.argv[1:3]; U = int(sys.argv[3]) if len(sys.argv) > 3 else 144; os.makedirs(B, exist_ok=True); n = 0
for f in sorted(glob.glob(os.path.join(A, "*.png"))):
    im = Image.open(f).convert("RGBA").resize((U, U), Image.LANCZOS); o = os.path.join(B, os.path.basename(f)[:-4] + ".webp"); im.save(o, quality=80, method=6, alpha_quality=80); n += os.path.getsize(o)
print("webp", len(os.listdir(B)), n, "bita")
