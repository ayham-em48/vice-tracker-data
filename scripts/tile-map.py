"""Cut a big map image into tiles for the in-app map, plus a 2048px preview.

    pip install pillow
    python3 scripts/tile-map.py my-map.png map/my-map

Then in admin.html > Map set:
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
    im = Image.open(src).convert('RGB')
    # Square, power-of-two canvas so every zoom level splits evenly. Extra space is filled with the corner colour.
    size = max(TILE, 2 ** math.ceil(math.log2(max(im.size))))
    canvas = Image.new('RGB', (size, size), im.getpixel((0, 0)))
    canvas.paste(im, (0, 0))
    zmax = int(math.log2(size // TILE))
    for z in range(zmax + 1):
        level = canvas.resize((TILE * 2 ** z,) * 2, Image.LANCZOS) if z < zmax else canvas
        for x in range(2 ** z):
            os.makedirs(f'{out}/{z}/{x}', exist_ok=True)
            for y in range(2 ** z):
                level.crop((x * TILE, y * TILE, (x + 1) * TILE, (y + 1) * TILE)).save(f'{out}/{z}/{x}/{y}.webp', quality=80)
    canvas.resize((2048, 2048), Image.LANCZOS).save(f'{out}/preview.webp', quality=80)
    print(f'Done: {out}. Width {size}, Height {size}, tileSize {TILE}, zoom levels 0-{zmax}.')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
