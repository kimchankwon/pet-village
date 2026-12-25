import Phaser from 'phaser';

const PIXEL_BUDGET = 2_600_000;
const MAX_TEXT_SHARPNESS = 3;
let sharpness = 1;

export function crispFactor(displayWidth: number, designWidth: number, designHeight: number, pixelRatio: number): number {
  const wanted = (displayWidth * pixelRatio) / designWidth;
  const affordable = Math.sqrt(PIXEL_BUDGET / (designWidth * designHeight));
  return Math.max(1, Math.min(wanted, affordable));
}

const lengthOf = (name: 'width' | 'height') => Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, name)!;

export function installCrispCanvas(game: Phaser.Game): (factor: number) => void {
  const { canvas, renderer } = game;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return () => undefined;
  const gl = renderer.gl;
  const logical = { width: canvas.width, height: canvas.height };
  const backing = { width: lengthOf('width'), height: lengthOf('height') };
  const stretch = () => {
    backing.width.set!.call(canvas, Math.round(logical.width * sharpness));
    backing.height.set!.call(canvas, Math.round(logical.height * sharpness));
  };
  for (const name of ['width', 'height'] as const) {
    Object.defineProperty(canvas, name, {
      configurable: true,
      get: () => logical[name],
      set: (value: number) => {
        logical[name] = value;
        stretch();
      },
    });
  }
  Object.defineProperty(gl, 'drawingBufferWidth', { configurable: true, get: () => logical.width });
  Object.defineProperty(gl, 'drawingBufferHeight', { configurable: true, get: () => logical.height });

  let onScreen = true;
  const { bindFramebuffer, viewport, scissor } = gl;
  gl.bindFramebuffer = (target, framebuffer) => {
    onScreen = framebuffer === null;
    bindFramebuffer.call(gl, target, framebuffer);
  };
  const scaled = (call: typeof viewport): typeof viewport => (x, y, width, height) => {
    const by = onScreen ? sharpness : 1;
    call.call(gl, Math.round(x * by), Math.round(y * by), Math.round(width * by), Math.round(height * by));
  };
  gl.viewport = scaled(viewport);
  gl.scissor = scaled(scissor);

  return (factor) => {
    if (Math.abs(factor - sharpness) < 0.01) return;
    sharpness = factor;
    stretch();
    renderer.resize(logical.width, logical.height);
  };
}

type TextStyle = Phaser.Types.GameObjects.Text.TextStyle;

export function installCrispText(): void {
  const factory = Phaser.GameObjects.GameObjectFactory.prototype;
  const plain = factory.text;
  factory.text = function (x: number, y: number, words: string | string[], style?: TextStyle) {
    const text = plain.call(this, x, y, words, { resolution: Math.min(MAX_TEXT_SHARPNESS, sharpness * 1.25), ...style });
    roundBackground(text);
    if (style?.backgroundColor) text.updateText();
    return text;
  };
}

function roundBackground(text: Phaser.GameObjects.Text) {
  const { context } = text;
  context.fillRect = () => {
    const { a: zoom } = context.getTransform();
    const { width, height } = text.canvas;
    context.beginPath();
    context.roundRect(0, 0, width / zoom, height / zoom, Math.min(height / zoom / 2, 14 * Math.max(1, text.style.resolution / zoom)));
    context.fill();
  };
  text.once(Phaser.GameObjects.Events.DESTROY, () => {
    delete (context as Partial<CanvasRenderingContext2D>).fillRect;
  });
}
