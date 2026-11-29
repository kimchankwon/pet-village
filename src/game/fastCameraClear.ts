import Phaser from 'phaser';

/** Stand-in background the stock path sees, so it skips its own fill. */
const NO_BACKGROUND = new Phaser.Display.Color(0, 0, 0, 0);

/**
 * Paint opaque camera backgrounds with a scissored `gl.clear` instead of a
 * full-viewport quad.
 *
 * Phaser draws a camera's background colour as a textured, blended quad over
 * the whole viewport. For an opaque colour that is pixel-for-pixel what a
 * clear inside the camera's scissor gives, but the quad runs the fragment
 * shader on every pixel: under a software rasteriser it cost about as much as
 * the rest of a minigame's frame, and on tile-based phone GPUs a clear is
 * close to free while a quad is a full layer of overdraw.
 *
 * Cameras with a translucent background, a mask or post pipelines keep the
 * stock path, since a clear would ignore the stencil / framebuffer they rely on.
 */
export function installFastCameraClear(game: Phaser.Game): void {
  const renderer = game.renderer;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  const preRenderCamera = renderer.preRenderCamera;
  renderer.preRenderCamera = function (camera: Phaser.Cameras.Scene2D.Camera) {
    const color = camera.backgroundColor;
    if (color.alphaGL < 1 || camera.mask || camera.hasPostPipeline) {
      preRenderCamera.call(this, camera);
      return;
    }
    camera.backgroundColor = NO_BACKGROUND;
    try {
      // Still emits PRE_RENDER and pushes the camera's scissor.
      preRenderCamera.call(this, camera);
    } finally {
      camera.backgroundColor = color;
    }
    // Anything already batched must land before the clear, as it would have
    // before the quad.
    this.flush();
    const gl = this.gl;
    gl.scissor(camera.x, this.drawingBufferHeight - camera.y - camera.height, camera.width, camera.height);
    gl.clearColor(color.redGL, color.greenGL, color.blueGL, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };
}
