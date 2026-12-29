#!/usr/bin/env python3
"""public/assets içindeki png/jpg görsellerini WebP'ye çevirir ve eskisini siler.
Önce projenin yedeğini al. Gerekli: pip install pillow   Çalıştır: python tools/webp.py"""
from pathlib import Path
from PIL import Image

before = after = 0
for f in sorted(Path(__file__).resolve().parent.parent.joinpath('public/assets').rglob('*')):
    if f.suffix.lower() not in ('.png', '.jpg', '.jpeg'):
        continue
    out = f.with_suffix('.webp')
    if out.exists():
        print('atlandı (aynı adlı webp var):', f.name)
        continue
    with Image.open(f) as im:
        im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB').save(out, 'WEBP', quality=88, method=6)
    before += f.stat().st_size
    after += out.stat().st_size
    f.unlink()
print(f'{before / 1e6:.1f} MB -> {after / 1e6:.1f} MB')
