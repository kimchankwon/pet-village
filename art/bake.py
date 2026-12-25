import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from plush import plush

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / 'public' / 'assets' / 'art'
WORK = Path(sys.argv[1])
VECTORS = WORK / 'vector'
SIDE = 2048
POSES = ['neutral1', 'neutral2', 'walk1', 'walk2', 'sad', 'happy', 'sleep', 'jump']
PETS = ['cinnamoroll', 'flowetchi', 'gozarutchi', 'kirby', 'kuchipatchi', 'mamekitty', 'mametchi', 'memetchi', 'mimitchi']
KEEPERS = ['gustave', 'maelle', 'renoir']
KEEPER_POSES = ['idle', 'windup', 'strike', 'special', 'hurt', 'enraged', 'down']
CLOTHES = sorted(path.stem for path in (ROOT / 'source' / 'accessories').glob('*.png'))


def shrink(image, size):
    data = np.asarray(image.convert('RGBA')).astype(float)
    data[..., :3] *= data[..., 3:] / 255
    small = Image.fromarray(data.round().astype(np.uint8), 'RGBA').resize(size, Image.LANCZOS)
    data = np.asarray(small).astype(float)
    data[..., :3] = np.clip(data[..., :3] * 255 / np.maximum(data[..., 3:], 1), 0, 255)
    return Image.fromarray(data.round().astype(np.uint8), 'RGBA')


def sampled(image, unit, offset, cells):
    data = np.asarray(image.convert('RGBA'))
    at = np.clip((offset + unit * (np.arange(cells) + 0.5)).astype(int), 0, data.shape[0] - 1)
    return data[np.ix_(at, at)].copy()


def without_rim(data):
    dark = (data[..., 3] > 110) & (data[..., :3].max(-1) < 40)
    clear = data[..., 3] <= 110
    padded = np.pad(clear, 1, constant_values=True)
    groups, _ = nd.label(padded)
    outside = groups == groups[0, 0]
    reached = nd.binary_dilation(outside, np.ones((3, 3)))[1:-1, 1:-1]
    rim = nd.binary_propagation(reached & dark, mask=dark)
    data[rim] = 0
    return data


def rosy(data):
    r, g, b = (data[..., i].astype(int) for i in range(3))
    solid = data[..., 3] > 110
    ring = solid & (r > 140) & (r < 200) & (g > 20)
    soft = solid & (r >= 200) & (g > 60)
    data[ring] = [240, 128, 176, 255]
    data[soft & (g > 125)] = [250, 166, 212, 255]
    data[soft & (g <= 125)] = [244, 142, 190, 255]
    deep = solid & (r > 60) & (r < 130) & (g < 40)
    data[deep] = [150, 22, 60, 255]
    face = np.zeros_like(deep)
    face[:round(len(data) * 0.52)] = True
    eye = nd.binary_dilation(solid & (np.asarray([r, g, b]).max(0) < 40) & face)
    data[deep & face & eye] = [40, 20, 50, 255]
    data[deep & face & ~eye] = [240, 128, 176, 255]
    return Image.fromarray(data, 'RGBA')


def lifted(image, power=0.66):
    data = np.asarray(image.convert('RGBA')).astype(float)
    data[..., :3] = 255 * (data[..., :3] / 255) ** power
    return Image.fromarray(data.round().astype(np.uint8), 'RGBA')


def pet(species, pose):
    image = Image.open(ROOT / 'source' / 'pet' / species / f'{pose}.png')
    if species == 'kirby':
        return shrink(plush(rosy(without_rim(sampled(image, 6.74, -4.7, 21))), scale=12, spread=14, ink=0.5, rim=True), (112, 112))
    return shrink(plush(image, scale=8), (112, 112))


def resident(name, cell=168, body=0.86):
    sheet = Image.open(VECTORS / f'{name}.png').convert('RGBA')
    poses = [sheet.crop((x * 512, y * 512, x * 512 + 512, y * 512 + 512)) for y in range(2) for x in range(3)]
    left, top, right, bottom = poses[0].getchannel('A').point(lambda a: 255 * (a > 40)).getbbox()
    span = (bottom - top) / body
    middle = (left + right) / 2
    out = []
    for image in poses:
        lit = plush(image, scale=14, pixels=False, round_to=5, ink=0.12)
        box = lit.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox()
        floor = bottom + span * 0.03
        frame = tuple(round(v) for v in (middle - span / 2, floor - span, middle + span / 2, floor))
        if box[0] < frame[0] or box[2] > frame[2]:
            centre = (box[0] + box[2]) / 2
            frame = (round(centre - span / 2), frame[1], round(centre + span / 2), frame[3])
        out.append(shrink(lit.crop(frame), (cell, cell)))
    return out


MASCOT_PET = {'idle1': 'idle', 'idle2': 'idle', 'walk1': 'walk1', 'walk2': 'walk2', 'happy': 'happy', 'sad': 'sad', 'sleep': 'happy', 'jump': 'jump'}


def body(image):
    box = image.getchannel('A').point(lambda a: 255 * (a > 90)).getbbox()
    return round((box[3] - box[1]) / image.height, 3)


def villagers():
    for species in PETS:
        poses = POSES + ([f'walk{i}' for i in range(3, 11)] if species == 'kirby' else [])
        size = 155 if species == 'kirby' else 34
        for pose in poses:
            yield f"{species}-{pose.replace('neutral', 'idle')}", pet(species, pose), (size, size)
    for folder in sorted((WORK / 'critters').iterdir()):
        for pose in POSES:
            yield f"{folder.name}-{pose.replace('neutral', 'idle')}", Image.open(folder / f'{pose}.webp').convert('RGBA'), (34, 34)
    for name in CLOTHES:
        yield f'acc-{name}', shrink(plush(Image.open(ROOT / 'source' / 'accessories' / f'{name}.png'), scale=8, round_to=3), (96, 96)), (34, 34)
    for path in sorted((WORK / 'garments').glob('*.webp')):
        yield f'acc-{path.stem}', Image.open(path).convert('RGBA'), (34, 34)
    for path in sorted(VECTORS.glob('*.png')):
        prefix = 'bong' if path.stem == 'bongbongee' else f'mt-{path.stem}'
        for pose, cell in zip(['idle', 'walk1', 'walk2', 'jump', 'happy', 'sad'], resident(path.stem)):
            yield f'{prefix}-{pose}', cell, (60, 60)
    host = [Image.open(ROOT / 'source' / 'host' / f'{pose}.png').convert('RGBA') for pose in ['idle', 'walk1', 'walk2', 'jump', 'happy', 'sad']]
    side = max(max(image.size) for image in host) + 1
    for pose, image in zip(['idle', 'walk1', 'walk2', 'jump', 'happy', 'sad'], host):
        square = Image.new('RGBA', (side, side))
        square.paste(image, ((side - image.width) // 2, side - image.height))
        yield f'cinna-{pose}', shrink(plush(square, scale=8), (144, 144)), (60, 60)
    keeper = Image.open(ROOT / 'source' / 'bunny.png')
    yield 'bunny', shrink(plush(keeper, scale=12), (keeper.width * 7, keeper.height * 7)), (keeper.width * 3, keeper.height * 3)
    for name in KEEPERS:
        for pose in KEEPER_POSES:
            image = lifted(Image.open(ROOT / 'source' / 'expedition' / name / f'{pose}.png'))
            yield f'exp-{name}-{pose}', shrink(plush(image, scale=4, spread=12, round_to=7, ink=0.5, deep=30), (147, 210)), (58, 82)


def props():
    table = json.loads((ROOT / 'props.json').read_text())
    for key, spec in table.items():
        yield key, Image.open(WORK / 'props' / f'{key}.webp').convert('RGBA'), tuple(round(side * spec['unit'], 2) for side in spec['draw'])


def pack(name, pieces, manifest, quality):
    pieces = sorted(pieces, key=lambda piece: (-piece[1].height, piece[0]))
    sheets = []
    for key, image, size in pieces:
        wide, tall = image.width + 4, image.height + 4
        spot = None
        for index, sheet in enumerate(sheets):
            for shelf in sheet['shelves']:
                if shelf['x'] + wide <= SIDE and tall <= shelf['tall'] and (spot is None or shelf['tall'] < spot[1]['tall']):
                    spot = (index, shelf)
            if spot is None and sheet['y'] + tall <= SIDE:
                shelf = {'x': 0, 'y': sheet['y'], 'tall': tall}
                sheet['shelves'].append(shelf)
                sheet['y'] += tall
                spot = (index, shelf)
            if spot:
                break
        if spot is None:
            shelf = {'x': 0, 'y': 0, 'tall': tall}
            sheets.append({'image': Image.new('RGBA', (SIDE, SIDE)), 'shelves': [shelf], 'y': tall})
            spot = (len(sheets) - 1, shelf)
        index, shelf = spot
        sheets[index]['image'].paste(image, (shelf['x'] + 2, shelf['y'] + 2))
        entry = [f'{name}{index}', shelf['x'] + 2, shelf['y'] + 2, image.width, image.height, *size]
        if key.endswith('-idle1') or key.endswith('-idle'):
            entry.append(body(image))
        manifest[key] = entry
        shelf['x'] += wide
    total = 0
    for index, sheet in enumerate(sheets):
        path = OUT / f'{name}{index}.webp'
        sheet['image'].save(path, quality=quality, method=6, alpha_quality=85)
        total += path.stat().st_size
        print(path.name, path.stat().st_size // 1024, 'KB', 'filled to', sheet['y'])
    return total


if __name__ == '__main__':
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    manifest = {}
    total = pack('cast', list(villagers()), manifest, 84) + pack('props', list(props()), manifest, 84)
    for pose, source in MASCOT_PET.items():
        entry = list(manifest[f'bong-{source}'])
        entry[5:7] = [34, 34]
        manifest[f'bongbongee-{pose}'] = entry
    for path in sorted((WORK / 'penguin').glob('*.webp')):
        shutil.copy(path, OUT / f'penguin-{path.stem}.webp')
        total += path.stat().st_size
    target = ROOT.parent / 'src' / 'sprites' / 'atlas.json'
    target.write_text('{\n' + ',\n'.join(f'{json.dumps(key)}:{json.dumps(value, separators=(",", ":"))}' for key, value in sorted(manifest.items())) + '\n}\n')
    print(len(manifest), 'sprites', (total + target.stat().st_size) // 1024, 'KB')
