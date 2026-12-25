import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
WORK = Path(sys.argv[1])
ART = ROOT / 'public/assets/art'
APP = ROOT / 'mobile/assets/images'
ATLAS = json.loads((ROOT / 'src/sprites/atlas.json').read_text())
SHEETS = {}


def sprite(key, tall):
    sheet, x, y, w, h = ATLAS[key][:5]
    if sheet not in SHEETS:
        SHEETS[sheet] = Image.open(ART / f'{sheet}.webp').convert('RGBA')
    cut = SHEETS[sheet].crop((x, y, x + w, y + h))
    cut = cut.crop(cut.getbbox())
    return cut.resize((round(cut.width * tall / cut.height), tall), Image.LANCZOS)


def hero(tall):
    cut = Image.open(WORK / 'hero.webp').convert('RGBA')
    cut = cut.crop(cut.getbbox())
    return cut.resize((round(cut.width * tall / cut.height), tall), Image.LANCZOS)


def stand(board, art, x, feet):
    shade = Image.new('RGBA', board.size)
    half = art.width * 0.36
    ImageDraw.Draw(shade).ellipse((x - half, feet - half * 0.2, x + half, feet + half * 0.2), fill=(110, 90, 150, 70))
    board.alpha_composite(shade.filter(ImageFilter.GaussianBlur(3)))
    board.alpha_composite(art, (round(x - art.width / 2), round(feet - art.height)))


def crew():
    board = Image.new('RGBA', (1000, 420))
    for key, tall, x, feet in (
        ('pine', 230, 96, 330), ('house', 270, 262, 336), ('cafe', 262, 742, 336), ('pine', 236, 910, 332),
        ('mt-choitcherry-idle', 118, 92, 376), ('mt-ocl-idle', 122, 180, 384), ('mt-foxdungee-idle', 118, 268, 390),
        ('mt-tamtam-idle', 122, 742, 390), ('mt-doa-idle', 120, 830, 384), ('bong-idle', 118, 920, 378),
        ('mametchi-happy', 112, 372, 402), ('cinna-idle', 108, 640, 402),
    ):
        stand(board, sprite(key, tall), x, feet)
    stand(board, hero(230), 506, 410)
    board.save(ART / 'crew.webp', quality=84, method=6)


def sky(size):
    board = Image.new('RGBA', (size, size))
    draw = ImageDraw.Draw(board)
    top, low = (150, 176, 232), (253, 226, 232)
    for y in range(size):
        t = y / size
        draw.line((0, y, size, y), fill=tuple(round(a + (b - a) * t) for a, b in zip(top, low)) + (255,))
    big = size / 1024
    for x, y, r in ((170, 210, 9), (830, 160, 11), (900, 420, 8), (120, 520, 10), (260, 90, 7), (690, 80, 7)):
        draw.ellipse(((x - r) * big, (y - r) * big, (x + r) * big, (y + r) * big), fill=(255, 255, 255, 235))
    draw.ellipse((-260 * big, 760 * big, 1284 * big, 1700 * big), fill=(255, 255, 255, 255))
    return board


def icons():
    icon = sky(1024)
    art = hero(820)
    stand(icon, art, 512, 930)
    icon.convert('RGB').save(APP / 'icon.png', optimize=True)
    icon.convert('RGB').resize((48, 48), Image.LANCZOS).save(APP / 'favicon.png', optimize=True)
    icon.convert('RGB').resize((96, 96), Image.LANCZOS).save(ART / 'favicon.png', optimize=True)
    front = Image.new('RGBA', (1024, 1024))
    small = hero(600)
    front.alpha_composite(small, ((1024 - small.width) // 2, 212))
    front.save(APP / 'android-icon-foreground.png', optimize=True)
    mono = Image.new('RGBA', front.size)
    mono.paste((255, 255, 255, 255), mask=front.getchannel('A'))
    mono.save(APP / 'android-icon-monochrome.png', optimize=True)
    splash = hero(480)
    board = Image.new('RGBA', (512, 512))
    board.alpha_composite(splash, ((512 - splash.width) // 2, 16))
    board.save(APP / 'splash-icon.png', optimize=True)


crew()
icons()
