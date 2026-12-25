import * as THREE from 'three';

const SUN = new THREE.Vector3(-0.46, 0.74, 0.5).normalize();

const body = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: SUN }, uEye: { value: new THREE.Vector3(0, 0, 1) } },
  vertexShader: `
attribute vec3 tint; attribute vec2 trait;
varying vec3 vTint; varying vec2 vTrait; varying vec3 vN; varying vec3 vP;
void main() { vTint = tint; vTrait = trait; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
uniform vec3 uSun; uniform vec3 uEye;
varying vec3 vTint; varying vec2 vTrait; varying vec3 vN; varying vec3 vP;
void main() {
  vec3 n = normalize(vN);
  float lambert = dot(n, uSun);
  float band = smoothstep(-0.22, 0.18, lambert) * 0.6 + smoothstep(0.3, 0.62, lambert) * 0.4;
  vec3 shade = mix(vec3(0.70, 0.64, 0.80), vec3(0.80, 0.78, 0.93), n.y * 0.5 + 0.5);
  vec3 color = vTint * mix(shade, vec3(1.03, 1.02, 1.0), band);
  vec3 halfway = normalize(uSun + uEye);
  color += vec3(1.0, 0.98, 0.96) * smoothstep(0.93, 0.985, dot(n, halfway)) * 0.2;
  float edge = 1.0 - max(dot(n, uEye), 0.0);
  color += vTint * smoothstep(0.6, 0.95, edge) * smoothstep(-0.1, 0.5, lambert) * 0.22;
  color = mix(color, vTint * 1.06, vTrait.x);
  gl_FragColor = vec4(min(color, vec3(1.0)), 1.0);
}`,
});

const ink = new THREE.ShaderMaterial({
  uniforms: { uReach: { value: new THREE.Vector2(0.01, 0.01) } },
  side: THREE.BackSide,
  vertexShader: `
attribute vec3 hull; uniform vec2 uReach;
void main() {
  vec4 clip = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  vec2 outward = (mat3(viewMatrix) * mat3(modelMatrix) * hull).xy;
  float size = length(outward);
  if (size > 0.0001) clip.xy += outward / size * uReach;
  clip.z += 0.002;
  gl_Position = clip;
}`,
  fragmentShader: 'void main() { gl_FragColor = vec4(0.29, 0.21, 0.35, 1.0); }',
});

const ground = new THREE.ShaderMaterial({
  uniforms: { uSpan: { value: new THREE.Vector4() } },
  transparent: true,
  depthWrite: false,
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vAt; void main() { float r = length(vAt); gl_FragColor = vec4(0.24, 0.18, 0.42, 0.3 * smoothstep(1.0, 0.55, r)); }',
});

export interface Shot {
  width: number;
  height: number;
  density: number;
  pitch?: number;
  yaw?: number;
  shadow?: number;
  ink?: number;
  frame?: { centreX: number; bottom: number; span: number };
  fill?: number;
  behind?: THREE.BufferGeometry;
}

const OVER = 3;
let renderer: THREE.WebGLRenderer | null = null;

function rendererOf(width: number, height: number) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
  }
  renderer.setSize(width, height, false);
  return renderer;
}

export function shoot(geometry: THREE.BufferGeometry, shot: Shot) {
  const wide = Math.round(shot.width * shot.density);
  const tall = Math.round(shot.height * shot.density);
  const pitch = shot.pitch ?? 0.42;
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.rotation.y = shot.yaw ?? 0;
  const solid = new THREE.Mesh(geometry, body);
  const line = new THREE.Mesh(geometry, ink);
  root.add(line, solid);
  if (shot.behind) {
    const mask = new THREE.Mesh(shot.behind, new THREE.MeshBasicMaterial({ colorWrite: false }));
    mask.renderOrder = -2;
    root.add(mask);
  }
  scene.add(root);
  root.updateMatrixWorld(true);
  const eye = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
  const view = new THREE.Matrix4().lookAt(eye, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).invert();
  const bounds = new THREE.Box3();
  const base = new THREE.Box3();
  const point = new THREE.Vector3();
  const position = geometry.attributes.position!;
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position as THREE.BufferAttribute, i).applyMatrix4(root.matrixWorld);
    if (point.y < 0.55) base.expandByPoint(point);
    bounds.expandByPoint(point.applyMatrix4(view));
  }
  if (shot.shadow && !base.isEmpty()) {
    const centre = base.getCenter(new THREE.Vector3());
    const size = base.getSize(new THREE.Vector3());
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ground);
    disc.rotation.x = -Math.PI / 2;
    disc.scale.set(size.x * 0.56 * shot.shadow + 0.04, size.z * 0.56 * shot.shadow + 0.04, 1);
    disc.position.set(centre.x + 0.04, 0.001, centre.z);
    disc.renderOrder = -1;
    scene.add(disc);
    disc.updateMatrixWorld(true);
    for (const x of [-1, 1]) for (const y of [-1, 1]) bounds.expandByPoint(point.set(x, y, 0).multiplyScalar(0.86).applyMatrix4(disc.matrixWorld).applyMatrix4(view));
  }
  const weight = (shot.ink ?? 1.25) * shot.density;
  const pad = weight + 1;
  let span: number;
  let centreX: number;
  let centreY: number;
  if (shot.frame) {
    span = shot.frame.span;
    centreX = shot.frame.centreX;
    centreY = shot.frame.bottom + span / 2;
  } else {
    const w = bounds.max.x - bounds.min.x;
    const h = bounds.max.y - bounds.min.y;
    const room = shot.fill ?? 1;
    const unit = Math.max(w / ((wide - pad * 2) * room), h / ((tall - pad * 2) * room));
    span = unit * tall;
    centreX = (bounds.max.x + bounds.min.x) / 2;
    centreY = bounds.min.y - pad * unit + span / 2;
  }
  const half = span / 2;
  const across = half * (wide / tall);
  const camera = new THREE.OrthographicCamera(-across, across, half, -half, -200, 200);
  camera.position.copy(eye);
  camera.lookAt(0, 0, 0);
  camera.position.addScaledVector(new THREE.Vector3(1, 0, 0), centreX);
  camera.position.addScaledVector(new THREE.Vector3(0, Math.cos(pitch), -Math.sin(pitch)), centreY);
  camera.updateMatrixWorld(true);
  body.uniforms.uEye!.value.copy(eye).normalize();
  ink.uniforms.uReach!.value.set((weight * 2) / wide, (weight * 2) / tall);
  const gl = rendererOf(wide * OVER, tall * OVER);
  gl.clear();
  gl.render(scene, camera);
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = tall;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(gl.domElement, 0, 0, wide, tall);
  return canvas;
}
