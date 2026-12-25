export type Sound = 'open' | 'close' | 'pick' | 'coin' | 'star' | 'error' | 'splash' | 'door' | 'cheer';
export type Mood = 'town' | 'green' | 'shore' | 'indoors' | 'show' | 'none';

const MUTE_KEY = 'pet-village-muted';
const LOOK_AHEAD = 0.5;
const STEPS = 16;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

interface Tune {
  root: number;
  pace: number;
  chords: number[][];
  chance: number;
  bells: boolean;
}

const TUNES: Record<Exclude<Mood, 'none' | 'show'>, Tune> = {
  town: { root: 0, pace: 0.29, chords: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], chance: 0.5, bells: true },
  green: { root: 5, pace: 0.25, chords: [[0, 4, 7, 9], [-3, 0, 4, 7], [5, 9, 12, 14], [7, 11, 14, 16]], chance: 0.58, bells: false },
  shore: { root: -3, pace: 0.38, chords: [[0, 4, 7, 14], [-4, 0, 3, 7], [-7, -3, 0, 7], [-5, -1, 2, 9]], chance: 0.4, bells: false },
  indoors: { root: 2, pace: 0.36, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], chance: 0.34, bells: true },
};
const SHOW: Tune = { root: 2, pace: 0.145, chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], chance: 0.55, bells: false };
export const SHOW_BEAT_MS = SHOW.pace * 4 * 1000;

const pitch = (semitones: number) => 220 * 2 ** (semitones / 12);

let context: AudioContext | null = null;
let music: GainNode | null = null;
let effects: GainNode | null = null;
let mood: Mood = 'none';
let night = false;
let muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
let nextAt = 0;
let step = 0;
let origin = 0;
let melody = 4;

function tone(at: number, frequency: number, length: number, volume: number, type: OscillatorType, out: AudioNode, slide = 1) {
  if (!context) return;
  const voice = context.createOscillator();
  const gain = context.createGain();
  voice.type = type;
  voice.frequency.setValueAtTime(frequency, at);
  if (slide !== 1) voice.frequency.exponentialRampToValueAtTime(frequency * slide, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  voice.connect(gain).connect(out);
  voice.start(at);
  voice.stop(at + length + 0.05);
}

function hiss(at: number, length: number, volume: number, frequency: number, out: AudioNode) {
  if (!context) return;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
}

function wander(spread: readonly number[]) {
  melody = Math.max(0, Math.min(SCALE.length - 1, melody + spread[Math.floor(Math.random() * spread.length)]!));
  return SCALE[melody]!;
}

function stroll(out: GainNode, tune: Tune) {
  const pace = tune.pace * (night ? 1.35 : 1);
  const beat = step % 8;
  const chord = tune.chords[Math.floor(step / 8) % tune.chords.length]!;
  const { root } = tune;
  if (beat === 0) {
    tone(nextAt, pitch(chord[0]! + root - 12), pace * 6, 0.3, 'triangle', out);
    if (night) chord.forEach((semitones) => tone(nextAt, pitch(semitones + root), pace * 7, 0.06, 'sine', out));
  }
  if (!night && beat % 2 === 0) tone(nextAt, pitch(chord[(beat / 2) % 4]! + root), pace * 1.7, 0.11, 'triangle', out);
  if (Math.random() < (night ? tune.chance * 0.55 : tune.chance)) {
    const semitones = wander([-2, -1, -1, 1, 1, 2]) + root + 12;
    tone(nextAt, pitch(semitones), pace * 2.6, 0.14, 'sine', out);
    if (tune.bells) tone(nextAt, pitch(semitones + 12), pace, 0.04, 'sine', out);
  }
  nextAt += pace;
}

function groove(out: GainNode) {
  const { pace, chords, root } = SHOW;
  const beat = step % STEPS;
  const chord = chords[Math.floor(step / STEPS) % chords.length]!;
  if (beat % 4 === 0) tone(nextAt, 128, 0.2, 0.6, 'sine', out, 0.36);
  if (beat % 8 === 4) hiss(nextAt, 0.14, 0.28, 1700, out);
  if (beat % 2) hiss(nextAt, 0.04, 0.09, 7000, out);
  if (beat % 4 !== 0) tone(nextAt, pitch(chord[0]! + root - 12 + (beat % 8 > 5 ? 12 : 0)), pace * 0.9, 0.24, 'triangle', out);
  if ([0, 3, 6, 10, 12].includes(beat)) chord.forEach((semitones) => tone(nextAt, pitch(semitones + root + 12), pace * 1.4, 0.04, 'square', out));
  if (beat % 2 === 0 || Math.random() < SHOW.chance * 0.5) tone(nextAt, pitch(wander([-2, -1, 1, 1, 2]) + root + 24), pace * 1.7, 0.09, 'triangle', out);
  nextAt += pace;
}

function schedule() {
  if (!context || !music) return;
  if (context.state !== 'running' || muted || mood === 'none') {
    nextAt = Math.max(nextAt, context.currentTime + 0.1);
    return;
  }
  if (nextAt < context.currentTime) {
    const late = context.currentTime + 0.05 - nextAt;
    nextAt += late;
    origin += late;
  }
  while (nextAt < context.currentTime + LOOK_AHEAD) {
    if (mood === 'show') groove(music);
    else stroll(music, TUNES[mood]);
    step++;
  }
}

function level() {
  if (!context || !music || !effects) return;
  music.gain.setTargetAtTime(muted || mood === 'none' ? 0 : mood === 'show' ? 0.3 : 0.17, context.currentTime, 0.3);
  effects.gain.setTargetAtTime(muted ? 0 : 0.42, context.currentTime, 0.05);
}

function wake() {
  if (muted) return;
  if (!context) {
    context = new AudioContext();
    const squeeze = context.createDynamicsCompressor();
    squeeze.connect(context.destination);
    music = context.createGain();
    effects = context.createGain();
    music.gain.value = 0;
    const echo = context.createDelay(1);
    echo.delayTime.value = 0.34;
    const tail = context.createGain();
    tail.gain.value = 0.24;
    music.connect(squeeze);
    music.connect(echo).connect(tail).connect(echo);
    tail.connect(squeeze);
    effects.connect(squeeze);
    nextAt = context.currentTime + 0.2;
    window.setInterval(schedule, 120);
    level();
  }
  if (context.state !== 'running' && !document.hidden) void context.resume();
}

export function startAudio() {
  for (const gesture of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(gesture, wake, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden) void context.suspend();
    else wake();
  });
}

export function setMood(next: Mood, atNight = false) {
  if (next === mood && atNight === night) return;
  mood = next;
  night = atNight;
  step = 0;
  if (context) nextAt = Math.max(nextAt, context.currentTime + 0.1);
  origin = nextAt;
  level();
}

export const showBeat = (): number | null =>
  context?.state === 'running' && !muted && mood === 'show' ? (context.currentTime - origin) / (SHOW.pace * 4) : null;

export const isMuted = () => muted;

export function setMuted(off: boolean) {
  muted = off;
  localStorage.setItem(MUTE_KEY, off ? '1' : '0');
  if (!off) wake();
  level();
}

export function playSound(sound: Sound) {
  if (!context || !effects || context.state !== 'running' || muted) return;
  const out = effects;
  const now = context.currentTime;
  const run = (semitones: number[], gap: number, length: number, volume: number, type: OscillatorType = 'sine') =>
    semitones.forEach((one, index) => tone(now + index * gap, pitch(one), length, volume, type, out));
  if (sound === 'open') run([7, 12], 0.04, 0.12, 0.13);
  else if (sound === 'close') run([12, 7], 0.04, 0.12, 0.11);
  else if (sound === 'pick') run([12, 19], 0.06, 0.16, 0.24);
  else if (sound === 'coin') run([24, 28, 31], 0.05, 0.2, 0.16);
  else if (sound === 'star') run([12, 16, 19, 24, 28], 0.08, 0.4, 0.18);
  else if (sound === 'error') run([-2, -3], 0.07, 0.12, 0.2, 'triangle');
  else if (sound === 'door') run([5, 12], 0.09, 0.22, 0.16, 'triangle');
  else if (sound === 'cheer') {
    hiss(now, 0.7, 0.3, 1500, out);
    run([24, 28, 31, 36], 0.06, 0.3, 0.1);
  } else {
    hiss(now, 0.32, 0.36, 1300, out);
    tone(now, 420, 0.16, 0.14, 'sine', out, 0.4);
  }
}
