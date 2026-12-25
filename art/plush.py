import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

INK = np.array([74, 53, 89], float)
SUN = np.array([-0.46, -0.62, 0.64])
SUN = SUN / np.linalg.norm(SUN)


def flatten_palette(rgb, solid, spread):
    colours, index = np.unique(rgb[solid].reshape(-1, 3), axis=0, return_inverse=True)
    counts = np.bincount(index.ravel())
    keep = []
    home = np.zeros(len(colours), int)
    for i in np.argsort(-counts):
        near = [k for k, j in enumerate(keep) if np.linalg.norm(colours[i].astype(float) - colours[j]) < spread]
        if near:
            home[i] = near[0]
        else:
            home[i] = len(keep)
            keep.append(i)
    labels = np.full(solid.shape, -1)
    labels[solid] = home[index.ravel()]
    return labels, colours[keep].astype(float)


def double(labels):
    up = np.pad(labels, 1, mode='edge')
    here, above, below, left, right = up[1:-1, 1:-1], up[:-2, 1:-1], up[2:, 1:-1], up[1:-1, :-2], up[1:-1, 2:]
    out = np.repeat(np.repeat(labels, 2, 0), 2, 1)
    open_corner = (above != below) & (left != right)
    out[::2, ::2] = np.where(open_corner & (left == above), left, here)
    out[::2, 1::2] = np.where(open_corner & (above == right), right, here)
    out[1::2, ::2] = np.where(open_corner & (left == below), left, here)
    out[1::2, 1::2] = np.where(open_corner & (below == right), right, here)
    return out


def fill_holes(labels, colours):
    empty, count = nd.label(labels < 0)
    outside = set(np.unique(np.concatenate([empty[0], empty[-1], empty[:, 0], empty[:, -1]])))
    light_one = int(np.argmax(colours.sum(1)))
    if colours[light_one].sum() < 690:
        colours = np.vstack([colours, [255, 250, 250]])
        light_one = len(colours) - 1
    for i in range(1, count + 1):
        if i not in outside and (empty == i).sum() <= 6:
            labels[empty == i] = light_one
    return labels, colours


def smooth(image, scale, spread=26, soften=0.42):
    data = np.asarray(image.convert('RGBA')).astype(float)
    solid = data[..., 3] > 110
    labels, colours = flatten_palette(data[..., :3].astype(np.uint8), solid, spread)
    labels, colours = fill_holes(labels, colours)
    labels = double(double(np.pad(labels, 3, constant_values=-1)))
    scale = scale // 4
    best = None
    pick = None
    for label in range(-1, len(colours)):
        mask = np.kron((labels == label).astype(np.float32), np.ones((scale, scale), np.float32))
        mask = nd.gaussian_filter(mask, scale * 4 * soften)
        if best is None:
            best, pick = mask, np.full(mask.shape, label)
        else:
            over = mask > best
            best = np.where(over, mask, best)
            pick = np.where(over, label, pick)
    out = np.zeros(pick.shape + (3,))
    for label, colour in enumerate(colours):
        out[pick == label] = colour
    return out, pick >= 0, 12 * scale


def warm(rgb, deep=95):
    low = rgb.min(-1, keepdims=True)
    high = rgb.max(-1, keepdims=True)
    dark = np.clip((deep - rgb @ np.array([0.3, 0.59, 0.11])) / (deep * 0.63), 0, 1)[..., None]
    flat = np.clip(1 - (high - low) / 120, 0, 1)
    ink = dark * np.maximum(flat, 0.55)
    calm = rgb * 0.93 + rgb.mean(-1, keepdims=True) * 0.07 + 6
    return calm * (1 - ink) + INK * ink


def light(rgb, solid, unit, round_to=5.5, strength=1.0, deep=95):
    dark = (rgb @ np.array([0.3, 0.59, 0.11])) < deep * 0.86
    edge = nd.distance_transform_edt(solid)
    reach = unit * round_to
    body = np.sin(np.clip(edge / reach, 0, 1) * np.pi / 2) * reach * 0.75
    parts = nd.distance_transform_edt(solid & ~dark)
    puff = np.sin(np.clip(parts / (unit * 2.2), 0, 1) * np.pi / 2) * unit * 0.7
    height = nd.gaussian_filter(body, unit * 1.7) * 1.5 + nd.gaussian_filter(puff, unit * 0.8) * 0.55
    gy, gx = np.gradient(height)
    normal = np.dstack([-gx, -gy, np.ones_like(height)])
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    lambert = normal @ SUN
    t = np.clip((lambert - 0.12) / 0.62, 0, 1)
    t = (t * t * (3 - 2 * t))[..., None]
    shade = np.array([0.74, 0.70, 0.86])
    lit = np.array([1.045, 1.03, 1.02])
    factor = shade * (1 - t) + lit * t
    factor = 1 + (factor - 1) * strength
    keep = nd.gaussian_filter(dark.astype(float), unit * 0.12)[..., None]
    out = rgb * (factor * (1 - keep * 0.75) + keep * 0.75)
    half = SUN + np.array([0, 0, 1])
    half /= np.linalg.norm(half)
    gloss = np.clip((normal @ half - 0.965) / 0.03, 0, 1)
    gloss = nd.gaussian_filter(gloss * (~dark), unit * 0.35)[..., None]
    return np.clip(out + (255 - out) * gloss * 0.3 * strength, 0, 255)


def outline(rgb, solid, width, full=False):
    reach = nd.distance_transform_edt(~solid)
    dark = (rgb @ np.array([0.3, 0.59, 0.11])) < 90
    rim = solid & (nd.distance_transform_edt(solid) < width * 0.8)
    have = nd.uniform_filter((rim & dark).astype(float), int(width * 3) | 1)
    need = np.where(nd.maximum_filter(have, int(width * 2) | 1) > 0.16, 0.25, 1.0)
    grown = reach <= width * (1.0 if full else need)
    out = rgb.copy()
    out[~solid] = INK
    return out, grown | solid


def plush(image, scale=8, target=None, spread=26, soften=0.42, round_to=5.5, ink=0.75, pixels=True, deep=95, rim=False):
    if pixels:
        rgb, solid, pad = smooth(image, scale, spread, soften)
        unit = scale
    else:
        data = np.asarray(image.convert('RGBA')).astype(float)
        rgb, solid, pad, unit = data[..., :3], data[..., 3] > 127, 0, scale
    rgb = light(warm(rgb, deep), solid, unit, round_to, deep=deep)
    rgb, solid = outline(rgb, solid, unit * ink, rim)
    alpha = solid.astype(float) * 255
    full = np.dstack([rgb, alpha])
    if pad:
        full = full[pad - unit:-(pad - unit), pad - unit:-(pad - unit)]
    out = Image.fromarray(full.astype(np.uint8), 'RGBA')
    premult = np.asarray(out).astype(float)
    premult[..., :3] *= premult[..., 3:] / 255
    out = Image.fromarray(premult.astype(np.uint8), 'RGBA')
    if target:
        out = out.resize(target, Image.LANCZOS)
    data = np.asarray(out).astype(float)
    a = np.maximum(data[..., 3:], 1)
    data[..., :3] = np.clip(data[..., :3] * 255 / a, 0, 255)
    return Image.fromarray(data.astype(np.uint8), 'RGBA')


if __name__ == '__main__':
    source, out = sys.argv[1:3]
    plush(Image.open(source)).save(out)
