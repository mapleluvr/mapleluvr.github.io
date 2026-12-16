"""A static linework study: change one arc-length coordinate to remount the ornament."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

PAPER, INK, FINE, RED = '#fffefa', '#3f314c', '#746080', '#bc4e41'
SS = 5


def cubic(a, b, c, d):
    t = np.linspace(0, 1, 121)[:, None]
    return (1-t)**3*a + 3*t*(1-t)**2*b + 3*t**2*(1-t)*c + t**3*d


def arc(path):
    s = np.r_[0, np.linalg.norm(np.diff(path, axis=0), axis=1).cumsum()]
    return s / s[-1]


def frame_at(path):
    t = np.gradient(path, axis=0)
    t = t / np.linalg.norm(t, axis=1, keepdims=True)
    return np.stack((t, t[:, ::-1] * [-1, 1]), axis=1)


def locate(path, u):
    s = arc(path)
    point = np.array([np.interp(u, s, axis) for axis in path.T])
    return point, frame_at(path)[np.argmin(abs(s - u))]


RAIL = cubic((0, 74), (155, 290), (180, 66), (360, 82))


def render(u, weighted, occlude):
    canvas = Image.new('RGB', (360*SS, 352*SS), PAPER)
    draw = ImageDraw.Draw(canvas)

    def fill(path, color):
        draw.polygon((path*SS).round().astype(int).ravel().tolist(), fill=color)

    def pen(path, widths, color=INK):
        # Width keys are equally spaced along normalized arc length, not Bezier t.
        w = np.interp(arc(path), np.linspace(0, 1, len(widths)), widths) if weighted else np.full(len(path), 2.)
        delta = frame_at(path)[:, 1] * w[:, None] * .5
        fill(np.vstack([path + delta, (path - delta)[::-1]]), color)

    def solid(path, widths, color=INK):
        if occlude:
            fill(path, PAPER)
        pen(path, widths, color)

    normal = frame_at(RAIL)[:, 1]
    pen(RAIL, [3.2, 5, 3.6, 3])
    for gap, width in [(13, 1.8), (18, 1)]:
        pen(RAIL - gap*normal, [width], FINE)
    for fold in [((4, 0), (47, 102), (143, 119), (195, 98)),
                 ((43, 0), (68, 77), (118, 99), (151, 100)),
                 ((105, 0), (161, 99), (272, 35), (324, 0)),
                 ((360, 22), (318, 29), (257, 54), (225, 89))]:
        pen(cubic(*fold), [2.4, 2.9, 1.4, .08], FINE)

    # The drop stays vertical in canvas space. Its suspension starts behind the clasp.
    p, frame = locate(RAIL, u)
    for sign in [-1, 1]:
        pen(p + cubic((sign*9, 0), (sign*7, 28), (sign*14, 51), (0, 77)), [2, 1.3, 2.2])
    half = cubic((0, 73), (5, 91), (40, 119), (0, 133))
    solid(p + np.vstack([half, half[-2::-1]*[-1, 1]]), [1.6, 3, 3.5, 3, 1.6], RED)
    seed = cubic((0, 92), (1, 100), (20, 116), (0, 124))
    fill(p + np.vstack([seed, seed[::-1]*[-1, 1]]), RED)
    pen(p + cubic((-4, 106), (-6, 110), (-6, 114), (-3, 116)), [.15, 2.5, .15], PAPER)

    # Leaves and flower use the cuff's tangent and normal as their local axes.
    leaf = np.vstack([cubic((0, 0), (16, -42), (42, 16), (66, 17)),
                      cubic((66, 17), (53, 40), (32, 48), (0, 0))[1:]])
    vein = cubic((16, 0), (28, 2), (37, 23), (53, 22))
    for side in [-1, 1]:
        axes = np.diag([side, 1]) @ frame
        solid(p + leaf @ axes, [2.5, 3.2, .8, 4.1, 2.5])
        pen(p + vein @ axes, [1.6, 2.4, .05], FINE)
    for angle in np.arange(5)*2*np.pi/5:
        c, s = np.cos(angle), np.sin(angle)
        axes = np.array([[c, s], [-s, c]]) @ frame
        petal = np.vstack([cubic((0, 0), (-36, -29), (-10, -49), (0, -40)),
                           cubic((0, -40), (11, -49), (36, -29), (0, 0))[1:]])
        solid(p + petal @ axes, [1.5, 3.6, 2, 3.6, 1.5])
        pen(p + cubic((0, 0), (2, -9), (-3, -15), (0, -28)) @ axes, [2.3, 1.9, .05], FINE)
    theta = np.linspace(0, 2*np.pi, 96)
    unit = np.column_stack((np.cos(theta), np.sin(theta)))
    solid(p + [0, 74] + 5*unit, [2.3], RED)
    solid(p + 11*unit, [2.5], RED)
    fill(p + 5*unit, RED)
    return canvas.resize((360, 352), Image.Resampling.LANCZOS)


def cards():
    start, end = .28, .71
    return [render(start, False, False), render(start, True, False),
            render(start, True, True), render(end, True, True)]


if __name__ == '__main__':
    sheet = Image.new('RGB', (4*360 + 3*6, 352), '#e4dedb')
    for index, card in enumerate(cards()):
        sheet.paste(card, (index*366, 0))
    sheet.save(Path(__file__).with_suffix('.png'))
