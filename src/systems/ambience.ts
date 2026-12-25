import Phaser from 'phaser';
import { setMood, type Mood } from './audio';
import { dayPart, weatherAt, type DayPart, type Weather } from '../village/calendar';

const SKY: Record<DayPart, { tint: number; alpha: number } | null> = {
  morning: { tint: 0xffe9d6, alpha: 0.5 },
  day: null,
  evening: { tint: 0xffc9a8, alpha: 0.62 },
  night: { tint: 0x8088cc, alpha: 0.72 },
};
const CLOUDY = { tint: 0xdfe5f2, alpha: 0.6 };
const SKY_DEPTH = 1100;
const FLAKES = 46;
const PETALS = 26;
const LAMP_LIGHT = 0.5;

interface Drifter {
  image: Phaser.GameObjects.Image;
  fall: number;
  sway: number;
  phase: number;
}

const overrides = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const isWeather = (word: string | null): word is Weather => word === 'clear' || word === 'cloudy' || word === 'snow' || word === 'petals';

export const currentPart = (): DayPart => {
  const asked = overrides.get('hour');
  return dayPart(asked === null ? new Date().getHours() : Number(asked));
};
export const currentWeather = (): Weather => {
  const asked = overrides.get('weather');
  return isWeather(asked) ? asked : weatherAt();
};

export function attachAmbience(scene: Phaser.Scene, mood: Mood, lamps: readonly { x: number; y: number }[] = []) {
  const part = currentPart();
  const weather = currentWeather();
  const dark = part === 'night' || part === 'evening';
  setMood(mood, part === 'night');
  const view = scene.cameras.main;

  const sky = SKY[part] ?? (weather === 'cloudy' ? CLOUDY : null);
  if (sky) {
    const bounds = scene.physics.world.bounds;
    scene.add
      .rectangle(bounds.centerX, bounds.centerY, bounds.width + 1600, bounds.height + 1600, sky.tint, sky.alpha)
      .setBlendMode(Phaser.BlendModes.MULTIPLY)
      .setDepth(SKY_DEPTH);
  }
  if (dark) {
    for (const { x, y } of lamps) {
      const light = scene.add.image(x, y, 'glow').setScale(4.2).setBlendMode(Phaser.BlendModes.ADD).setDepth(SKY_DEPTH + 1).setAlpha(LAMP_LIGHT);
      scene.tweens.add({ targets: light, alpha: LAMP_LIGHT * 0.82, duration: 1500 + Math.random() * 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
  if (weather !== 'snow' && weather !== 'petals') return;

  const area = () => view.worldView;
  const count = weather === 'snow' ? FLAKES : PETALS;
  const drifters = Array.from({ length: count }, (): Drifter => {
    const size = 0.5 + Math.random() * 0.8;
    const image = scene.add
      .image(0, 0, weather === 'snow' ? 'flake' : 'petal')
      .setScale(size)
      .setAlpha(0.55 + Math.random() * 0.4)
      .setDepth(SKY_DEPTH + 2);
    return { image, fall: (weather === 'snow' ? 46 : 30) * (0.6 + size), sway: 14 + Math.random() * 22, phase: Math.random() * 6.3 };
  });
  let placed = false;
  const drift = (time: number, delta: number) => {
    const { x, y, width, height } = area();
    if (width === 0) return;
    if (!placed) {
      drifters.forEach(({ image }) => image.setPosition(x + Math.random() * width, y + Math.random() * height));
      placed = true;
    }
    const seconds = Math.min(delta, 50) / 1000;
    for (const { image, fall, sway, phase } of drifters) {
      image.y += fall * seconds;
      image.x += (Math.sin(time / 900 + phase) * sway - (weather === 'petals' ? 18 : 6)) * seconds;
      if (weather === 'petals') image.angle += 40 * seconds;
      if (image.y > y + height + 12) image.setPosition(x + Math.random() * width, y - 10);
      else if (image.y < y - 60) image.y = y + height;
      if (image.x < x - 14) image.x = x + width + 10;
      else if (image.x > x + width + 14) image.x = x - 10;
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, drift);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, drift));
}
