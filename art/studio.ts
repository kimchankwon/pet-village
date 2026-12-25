import { critter, POSES, STANCES, type Critter } from './kit/critter';
import { EMOTES, FACINGS, penguin, walkPose, type Pose } from './kit/penguin';
import { shoot, type Shot } from './kit/stage';
import { Sculpt } from './kit/sculpt';
import * as models from './models';

const url = (canvas: HTMLCanvasElement, quality = 0.86) => canvas.toDataURL('image/webp', quality);
const PENGUIN_CELL = { width: 82, height: 80, density: 1.95 };
const FRAME = { pitch: 0.24, frame: { centreX: 0, bottom: -0.24, span: 2.25 } };
type Layer = NonNullable<Parameters<typeof penguin>[1]>;
export const LAYERS: Layer[] = ['body', 'red-scarf', 'blue-toque', 'miner-helmet', 'ninja-mask', 'pizza-apron'];

const cells: Pose[] = [
  ...(Object.keys(FACINGS) as (keyof typeof FACINGS)[]).flatMap((facing) => Array.from({ length: 9 }, (_, i) => walkPose(facing, i))),
  ...Object.values(EMOTES).flatMap(({ frames, pose }) => Array.from({ length: frames }, (_, i) => pose(i / frames))),
];

const penguinShot = (pose: Pose, layer: Layer) => {
  const body = penguin(pose);
  return layer === 'body'
    ? shoot(body, { ...PENGUIN_CELL, ...FRAME })
    : shoot(penguin(pose, layer), { ...PENGUIN_CELL, ...FRAME, behind: body });
};

const props: Record<string, (s: Sculpt) => void> = models.PROPS;
const critters: Record<string, Critter> = models.CRITTERS;

const propShot = (key: string, width: number, height: number, density: number, more: Partial<Shot> = {}) => {
  const sculpt = new Sculpt();
  props[key]!(sculpt);
  return shoot(sculpt.build(), { width, height, density, pitch: 0.42, shadow: 1, ...more });
};

const studio = {
  columns: 12,
  propKeys: () => Object.keys(props),
  critterKeys: () => Object.keys(critters),
  prop: (key: string, width: number, height: number, density: number, more?: Partial<Shot>, quality?: number) => url(propShot(key, width, height, density, more), quality),
  critter: (id: string, pose: (typeof POSES)[number], size: number, density: number) => url(shoot(critter(critters[id]!, STANCES[pose]), { width: size, height: size, density, pitch: 0.16, frame: { centreX: 0, bottom: -0.16, span: 2.85 } }), 0.9),
  penguinSheet(layer: Layer) {
    const first = penguinShot(cells[0]!, 'body');
    const sheet = document.createElement('canvas');
    sheet.width = first.width * studio.columns;
    sheet.height = first.height * Math.ceil(cells.length / studio.columns);
    const context = sheet.getContext('2d')!;
    cells.forEach((pose, i) => context.drawImage(penguinShot(pose, layer), (i % studio.columns) * first.width, Math.floor(i / studio.columns) * first.height));
    return url(sheet, 0.88);
  },
  hero: (facing: keyof typeof FACINGS, size: number) => url(shoot(penguin(walkPose(facing, 0)), { width: size, height: size, density: 1, pitch: 0.2, ink: 9 }), 1),
  layers: LAYERS,
  garment: (layer: Layer, size: number) => url(shoot(penguin(walkPose('down', 0), layer), { width: size, height: size, density: 1, pitch: 0.2, ink: 2.4 }), 0.92),
  board(kind: string, wanted: string[]) {
    if (kind === 'penguin') return (Object.keys(FACINGS) as (keyof typeof FACINGS)[]).map((facing) => ({ id: facing, cells: Array.from({ length: 9 }, (_, i) => url(penguinShot(walkPose(facing, i), 'body'))), labels: undefined }));
    if (kind === 'emotes') return Object.entries(EMOTES).map(([id, { frames, pose }]) => ({ id, cells: Array.from({ length: Math.min(9, frames) }, (_, i) => url(penguinShot(pose((i * Math.max(1, Math.floor(frames / 9))) / frames), 'body'))), labels: undefined }));
    if (kind === 'clothes') return LAYERS.slice(1).map((layer) => ({ id: layer, cells: (Object.keys(FACINGS) as (keyof typeof FACINGS)[]).map((facing) => {
      const canvas = penguinShot(walkPose(facing, 0), 'body');
      canvas.getContext('2d')!.drawImage(penguinShot(walkPose(facing, 0), layer), 0, 0);
      return url(canvas);
    }), labels: undefined }));
    if (kind === 'critters') return (wanted.length ? wanted : studio.critterKeys()).map((id) => ({ id, cells: POSES.map((pose) => studio.critter(id, pose, 60, 3)), labels: undefined }));
    const keys = wanted.length ? wanted : studio.propKeys();
    const rows = [];
    for (let i = 0; i < keys.length; i += 8) {
      const labels = keys.slice(i, i + 8);
      rows.push({ id: labels[0]!, labels, cells: labels.map((key) => studio.prop(key, 100, 100, 2)) });
    }
    return rows;
  },
};
(window as unknown as { studio: typeof studio }).studio = studio;
