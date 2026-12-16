"""Recheck both screenshots offline. Requires Python, Pillow, numpy, opencv-python."""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent


def section(ink):
    """Width of a rectangle of equal area and peak darkness."""
    return ink.sum() / ink.max()


def sample(ink, center, x, y, degrees, scale):
    # Map A's local pixel centers into B. Clockwise positive in image space.
    angle = np.deg2rad(degrees)
    c, s = scale * np.cos(angle), scale * np.sin(angle)
    u = center[0] + c * x - s * y
    v = center[1] + s * x + c * y
    return cv2.remap(ink, u.astype('f'), v.astype('f'), cv2.INTER_LINEAR)


def similarity(a, b):
    return (a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum())


def overlay(a, b, mask):
    # Coral = only A, blue = only B, dark = both. Fade pixels outside score mask.
    u, v = np.clip(a / 190, 0, 1), np.clip(b / 190, 0, 1)
    strength = np.stack([0.10*u+0.82*v, 0.72*u+0.55*v, 0.67*u+0.10*v], -1)
    rgb = 255 - np.minimum(strength, 0.91) * np.where(mask, 255, 66)[..., None]
    return Image.fromarray(rgb.astype('uint8'))


def measure(im, p, q, radius, offset, axes, tilt, translation, registered, angle, scale):
    # Transforms fixed after exploratory registration; no fitting on rerun.
    ink = 255. - np.asarray(im, dtype=np.float32)[:, :, 1]
    grid = np.arange(-radius, radius)
    dx, dy = np.meshgrid(grid, grid)
    x, y = dx + offset[0], dy + offset[1]
    t = np.deg2rad(tilt)
    u = (np.cos(t) * dx + np.sin(t) * dy) / axes[0]
    v = (-np.sin(t) * dx + np.cos(t) * dy) / axes[1]
    mask = u**2 + v**2 <= 1
    a = sample(ink, p, x, y, 0, 1)
    b0 = sample(ink, translation, x, y, 0, 1)
    b1 = sample(ink, registered, x, y, angle, scale)
    scores = [similarity(a[mask], b[mask]) for b in (b0, b1)]
    print(f'{p} -> {q}   translation {scores[0]:.4f}   similarity transform {scores[1]:.4f}')

    def crop(center):
        cx, cy = np.add(center, offset)
        return im.crop((cx-radius, cy-radius, cx+radius, cy+radius))

    return [crop(p), crop(q), overlay(a, b0, mask), overlay(a, b1, mask)], scores


def main():
    one, two = (Image.open(HERE.parent / f'example{i}.png').convert('RGB') for i in (1, 2))
    if one.size != (1330, 1308) or two.size != (1512, 1296):
        raise ValueError('Use the original, unscaled example1.png and example2.png')
    d = 255. - np.asarray(one, dtype=np.float32)[:, :, 1]
    for name, values in [('crown', d[30:51, 600]), ('hair', d[180, 575:596]), ('eye crease', d[541:562, 558])]:
        print(f'{name}: area {values.sum():.0f} / peak {values.max():.0f} = {section(values):.2f} px')

    rows = [
        measure(one, (322, 896), (1063, 914), 77, (0, 20), (60, 63), 0,
                (1064.30, 914.45), (1062.34, 913.79), -4.18, .999),
        measure(two, (726, 444), (689, 531), 103, (10, -5), (87, 38), -26,
                (687.26, 526.64), (688.37, 531.70), 6.97, .974),
    ]
    board = Image.new('RGB', (1420, 948), '#f6f5f2')
    draw = ImageDraw.Draw(board)

    def label(x, y, msg, size=21, fill='#362e40'):
        try:
            font = ImageFont.truetype('arial.ttf', size)
        except OSError:
            font = ImageFont.truetype('DejaVuSans.ttf', size)
        draw.text((x, y), msg, font=font, fill=fill)

    label(40, 22, 'KNOT STUDIES   /   TWO PAIRS, TWO ALIGNMENTS', 28)
    label(40, 65, 'A only', fill='#b53e44')
    label(131, 65, 'B only', fill='#2665a6')
    label(224, 65, 'Overlap = dark     /     Faded area excluded from ink cosine     /     Original crops at left', fill='#585765')
    for i, (images, scores) in enumerate(rows):
        y = 125 + i * 410
        info = [('01     Left', 'Right', '4.18 deg CCW,  x0.999'), ('02     Upper', 'Lower', '6.97 deg CW,  x0.974')][i]
        titles = [info[0], info[1], 'Translation', info[2]]
        for j, (patch, title) in enumerate(zip(images, titles, strict=True)):
            x = 40 + 340 * j
            label(x, y, title)
            board.paste(patch.resize((320, 320), Image.Resampling.LANCZOS), (x, y+36))
            if j >= 2:
                label(x+252, y, f'{scores[j-2]:.3f}', fill='#18645a')
    board.save(HERE / 'knots.png')


if __name__ == '__main__':
    main()
