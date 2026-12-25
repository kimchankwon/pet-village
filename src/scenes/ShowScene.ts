import Phaser from 'phaser';
import { layBackdrop, penguinDrawScale, prepareArt } from '../sprites';
import { State } from '../systems/GameState';
import { petAnimKey, petDrawScale, petTextureKey } from '../systems/pets';
import { addMiniGameHeader, cardButton, panelScale, uiPx } from '../systems/miniGameHeader';
import { sceneView } from '../systems/hudLayout';
import { playSound, setMood, showBeat, SHOW_BEAT_MS } from '../systems/audio';
import { BODY_FONT, HEAD_FONT, hue, TINT } from '../ui/theme';
import { residentById } from '../village/residents';
import { judgeWave, LEAD_IN_BEATS, scoreOf, SHOW_BEATS, showFor, showReward, verdict, type ShowPlan, type Wave } from '../village/show';

const PERFORMER_TALL = 118;
const CROWD_TALL = 78;
const CHEERS = { perfect: 'Sparkling!', good: 'Nice!', miss: 'Early!' } as const;
const LIGHTS = ['#f7a8b8', '#a9bbe2', '#ffd982', '#9fd8c0'];

interface Dancer {
  sprite: Phaser.GameObjects.Image;
  prefix: string;
  floor: number;
  scale: number;
  offset: number;
}

export class ShowScene extends Phaser.Scene {
  private plan!: ShowPlan;
  private dancers: Dancer[] = [];
  private crowd: Dancer[] = [];
  private sticks: Phaser.GameObjects.Image[] = [];
  private waves: (Wave | undefined)[] = [];
  private ring!: Phaser.GameObjects.Arc;
  private heart!: Phaser.GameObjects.Image;
  private heartScale = 1;
  private meter!: Phaser.GameObjects.Rectangle;
  private meterWide = 0;
  private words!: Phaser.GameObjects.Text;
  private startedAt = 0;
  private lastBeat = -1;
  private playing = false;
  private onTheBeat = false;
  private heard = 0;
  private k = 1;

  constructor() {
    super('Show');
  }

  create() {
    prepareArt(this);
    setMood('show');
    this.plan = showFor();
    this.dancers = [];
    this.crowd = [];
    this.sticks = [];
    this.waves = [];
    this.lastBeat = -1;
    this.playing = true;
    const view = sceneView(this);
    const { w, h, k } = view;
    this.k = k;
    const floor = Math.round(h * 0.6);
    layBackdrop(this, 'stage', { floor });

    const { cast, crowd, concert, title } = this.plan;
    const gap = Math.min((w * 0.78) / cast.length, 140);
    cast.forEach((id, index) => {
      const back = cast.length > 5 && index % 2 === 1;
      const sprite = this.dancer(id, w / 2 + (index - (cast.length - 1) / 2) * gap, floor + (back ? 8 : 40), PERFORMER_TALL * (back ? 0.9 : 1));
      this.dancers.push({ ...sprite, offset: index % 2 });
    });
    const spots = crowd.length + 2;
    const crowdGap = Math.min((w * 0.86) / spots, 124);
    const line = h - 26 * k;
    crowd.forEach((id, index) => {
      const slot = index < crowd.length / 2 ? index : index + 2;
      const one = this.dancer(id, w / 2 + (slot - (spots - 1) / 2) * crowdGap, line + (slot % 2) * 10, CROWD_TALL);
      this.crowd.push({ ...one, offset: index % 2 });
    });
    const middle = Math.floor((spots - 2) / 2);
    const me = this.add.sprite(w / 2 + (middle - (spots - 1) / 2) * crowdGap, line - 34, 'penguin-up', 0).setScale(penguinDrawScale(this) * 1.3).setDepth(60);
    const { petSpecies } = State.data;
    const pet = this.add.sprite(w / 2 + (middle + 1 - (spots - 1) / 2) * crowdGap, line - 24, petTextureKey(petSpecies, 'idle1')).setDepth(60);
    pet.setScale(petDrawScale(this, petSpecies) * 1.25).play(petAnimKey(petSpecies, 'bounce'));
    for (const holder of [me, ...this.crowd.map((one) => one.sprite)]) {
      this.sticks.push(this.add.image(holder.x + 27, line - 74, 'item-lightstick').setOrigin(0.5, 0.95).setScale(0.8).setDepth(61));
    }

    const header = addMiniGameHeader(this, { title, onBack: () => this.leave(), isBlocked: () => false });
    header.title.setDepth(200);
    const target = { x: w / 2, y: Math.max(header.bottom + (h > w ? 90 : 40) * k, h * 0.2) };
    this.add.circle(target.x, target.y, 34 * k, hue(TINT.paper), 0.9).setStrokeStyle(4 * k, hue(TINT.rose)).setDepth(150);
    this.heart = this.add.image(target.x, target.y, 'heart').setDepth(151);
    this.heartScale = (38 * k) / this.heart.height;
    this.heart.setScale(this.heartScale);
    this.ring = this.add.circle(target.x, target.y, 34 * k).setStrokeStyle(5 * k, hue(TINT.gold)).setDepth(152);
    this.words = this.add
      .text(target.x, target.y + 56 * k, header.touch ? 'Tap when the ring meets the heart' : 'Click or press Space when the ring meets the heart', {
        fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: uiPx(15, k), color: TINT.ink, backgroundColor: `${TINT.paper}ee`, padding: { x: 12 * k, y: 5 * k },
      })
      .setOrigin(0.5)
      .setDepth(151);
    this.meterWide = 150 * k;
    const upright = h > w;
    const barLeft = upright ? (w - this.meterWide) / 2 : header.right - this.meterWide;
    const barTop = upright ? header.bottom + 14 * k : header.back.y + header.back.height / 2;
    this.add.rectangle(barLeft - 4 * k, barTop, this.meterWide + 8 * k, 20 * k, hue(TINT.paper), 0.95).setOrigin(0, 0.5).setRounded(10 * k).setStrokeStyle(2 * k, hue(TINT.rose)).setDepth(150);
    this.meter = this.add.rectangle(barLeft, barTop, 12 * k, 12 * k, hue(TINT.gold)).setOrigin(0, 0.5).setRounded(6 * k).setDepth(151);

    this.startedAt = this.time.now + 300;
    this.onTheBeat = showBeat() !== null;
    this.heard = 0;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y > header.bottom || pointer.x > header.back.x + header.back.width + 12 * k) this.wave();
    });
    this.input.keyboard?.on('keydown-SPACE', () => this.wave());
    this.input.keyboard?.on('keydown-E', () => this.wave());
    if (concert) this.lanterns(w, floor);
  }

  private dancer(id: string, x: number, floor: number, tall: number) {
    const face = residentById(id)!.face;
    const sprite = this.add.image(x, floor, face).setOrigin(0.5, 1).setDepth(floor > this.cameras.main.height * 0.8 ? 58 : floor / 20);
    const scale = tall / sprite.height;
    sprite.setScale(scale);
    return { sprite, prefix: face.replace(/-idle$/, ''), floor, scale };
  }

  private lanterns(w: number, floor: number) {
    for (let i = 0; i < 9; i++) {
      const lantern = this.add.image(((i + 0.5) / 9) * w, floor * (0.3 + (i % 3) * 0.12), 'glow').setScale(1.5).setAlpha(0.8).setDepth(1);
      this.tweens.add({ targets: lantern, y: lantern.y - 16, alpha: 0.5, duration: 1800 + i * 140, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  private beatNow(): number {
    if (this.onTheBeat) this.heard = showBeat() ?? this.heard;
    return (this.onTheBeat ? this.heard : (this.time.now - this.startedAt) / SHOW_BEAT_MS) - LEAD_IN_BEATS;
  }

  private wave() {
    if (!this.playing) return;
    const now = this.beatNow();
    if (now < -0.5) return;
    const { beat, wave } = judgeWave(now);
    if (beat < 0 || beat >= SHOW_BEATS || this.waves[beat]) return;
    this.waves[beat] = wave;
    this.sticks.slice(0, wave === 'miss' ? 1 : undefined).forEach((stick, index) => {
      this.tweens.add({ targets: stick, angle: { from: -26, to: 26 }, duration: 150, yoyo: true, delay: index * 14, onComplete: () => stick.setAngle(0) });
    });
    this.words.setText(CHEERS[wave]).setColor(wave === 'miss' ? TINT.soft : TINT.deep);
    this.meter.width = Math.max(12 * this.k, this.meterWide * scoreOf(this.waves.filter((one): one is Wave => Boolean(one))));
    this.meter.setRounded(6 * this.k);
    if (wave === 'miss') return;
    playSound(wave === 'perfect' ? 'pick' : 'open');
    this.burst(this.heart.x, this.heart.y, wave === 'perfect' ? 12 : 6);
  }

  private burst(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random();
      const bit = this.add.image(x, y, i % 3 ? 'spark' : 'heart').setDepth(149).setTint(hue(LIGHTS[i % LIGHTS.length]!));
      const size = (i % 3 ? 1.1 : 12 / bit.height) * this.k;
      bit.setScale(size);
      const reach = (60 + Math.random() * 70) * this.k;
      this.tweens.add({ targets: bit, x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach, alpha: 0, scale: size * 0.4, duration: 620, ease: 'Quad.easeOut', onComplete: () => bit.destroy() });
    }
  }

  update() {
    if (!this.playing) return;
    const now = this.beatNow();
    const phase = now - Math.floor(now);
    const beat = Math.floor(now);
    this.ring.setRadius((34 + (1 - phase) * 62) * this.k).setAlpha(0.25 + phase * 0.75);
    this.heart.setScale(this.heartScale * (1 + Math.max(0, 0.22 - phase) * 0.9));
    const lift = Math.sin(Math.min(1, phase * 1.35) * Math.PI);
    for (const { sprite, floor, scale, offset } of [...this.dancers, ...this.crowd]) {
      const tall = this.dancers.some((one) => one.sprite === sprite) ? 24 : 9;
      const mine = (beat + offset) % 2 === 0;
      sprite.y = floor - (mine ? lift * tall : lift * tall * 0.25);
      sprite.setScale(scale * (1 + (mine ? 0.05 : 0) * (1 - lift)), scale * (1 - (mine ? 0.06 : 0) * (1 - lift)));
      sprite.setAngle(Math.sin((now + offset) * Math.PI * 0.5) * 5);
    }
    if (beat === this.lastBeat) return;
    this.lastBeat = beat;
    const bar = Math.floor(beat / 4);
    for (const { sprite, prefix, offset } of this.dancers) {
      sprite.setTexture(`${prefix}-${(beat + offset) % 4 === 3 ? 'jump' : bar % 2 ? 'happy' : 'idle'}`).setFlipX(Boolean((bar + offset) % 2));
    }
    if (beat >= SHOW_BEATS) this.finish();
  }

  private finish() {
    this.playing = false;
    this.ring.setVisible(false);
    this.words.setVisible(false);
    this.heart.setVisible(false);
    playSound('cheer');
    const score = scoreOf(this.waves.filter((one): one is Wave => Boolean(one)));
    const { coins, happiness } = showReward(score, this.plan.concert);
    const first = State.watchShow(coins, happiness);
    const { width: w, height: h } = this.cameras.main;
    const s = panelScale(this.k, 440, w);
    this.burst(w / 2, h / 2, 26);
    const line = (y: number, words: string, size: number, colour: string, head = false) =>
      this.add.text(w / 2, h / 2 + y * s, words, { fontFamily: head ? HEAD_FONT : BODY_FONT, fontStyle: head ? '' : 'bold', fontSize: uiPx(size, s), color: colour, align: 'center' }).setOrigin(0.5).setDepth(1601);
    this.add.rectangle(w / 2, h / 2, 430 * s, 230 * s, hue(TINT.paper)).setRounded(26 * s).setStrokeStyle(4 * s, hue(TINT.rose)).setDepth(1600);
    line(-76, verdict(score), 23, TINT.deep, true);
    line(-34, `Sparkle ${Math.round(score * 100)}%`, 17, TINT.ink);
    line(0, first ? `+${coins} coins · ${State.data.petName} is +${happiness} happier` : 'You already had today’s treat, but the crowd loved you.', 14, TINT.soft);
    const again = line(66, 'Encore!', 17, TINT.white).setX(w / 2 - 96 * s).setPadding(16 * s, 8 * s);
    cardButton(again, this.k, 'go').on('pointerdown', () => {
      setMood('none');
      this.scene.restart();
    });
    const leave = line(66, 'Back to town', 17, TINT.ink).setX(w / 2 + 90 * s).setPadding(16 * s, 8 * s);
    cardButton(leave, this.k, 'leave').on('pointerdown', () => this.leave());
  }

  private leave() {
    this.scene.start('Town', { spawn: 'shore' });
  }
}
