"""Cut a map image into tiles for the in-app map, plus a preview. Keeps the image's real size and shape.

Use this for images too big for the browser upload in admin.html (over about 100 megapixels).

    pip install pillow
    python3 scripts/tile-map.py my-map.png map/my-map

Upload the map/my-map folder to this repo, then in admin.html > Map set:
    Image link  https://ayham-em48.github.io/vice-tracker-data/map/my-map/preview.webp
    Tiles link  https://ayham-em48.github.io/vice-tracker-data/map/my-map/{z}/{x}/{y}.webp
    Width / Height: the numbers this script prints.
Only use an image you made or have the rights to use in the app.
"""
import math
import os
import sys

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
TILE = 1024


def main(src, out):
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    # Zoom z shows the image at 1/2^(zmax-z) of full size. Edge tiles are padded with transparency.
    zmax = max(0, math.ceil(math.log2(max(w, h) / TILE)))
    level = im
    count = 0
    for z in range(zmax, -1, -1):
        if z < zmax:  # halve the previous level: sharp and memory-friendly
            f = 2 ** (zmax - z)
            level = level.resize((max(1, round(w / f)), max(1, round(h / f))), Image.LANCZOS)
        for x in range(math.ceil(level.width / TILE)):
            os.makedirs(f'{out}/{z}/{x}', exist_ok=True)
            for y in range(math.ceil(level.height / TILE)):
                tile = Image.new('RGBA', (TILE, TILE), (0, 0, 0, 0))
                tile.paste(level.crop((x * TILE, y * TILE, min((x + 1) * TILE, level.width), min((y + 1) * TILE, level.height))), (0, 0))
                tile.save(f'{out}/{z}/{x}/{y}.webp', quality=80)
                count += 1
    s = min(1, 2048 / max(w, h))
    im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS).save(f'{out}/preview.webp', quality=80)
    print(f'Done: {out}. Width {w}, Height {h}, tileSize {TILE}, {count} tiles, zoom levels 0-{zmax}.')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
