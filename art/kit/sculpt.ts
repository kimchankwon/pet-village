import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Triple = [number, number, number];

export interface Part {
  color?: number;
  top?: number;
  at?: Triple;
  scale?: number | Triple;
  turn?: Triple;
  glow?: number;
  bare?: boolean;
}

export interface Pivot {
  at?: Triple;
  turn?: Triple;
  scale?: number | Triple;
}

const holder = new THREE.Object3D();
const rgb = (hex: number): Triple => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

function matrixOf(part: Pivot) {
  holder.position.set(...(part.at ?? [0, 0, 0]));
  holder.rotation.set(...(part.turn ?? [0, 0, 0]));
  if (Array.isArray(part.scale)) holder.scale.set(...part.scale);
  else holder.scale.setScalar(part.scale ?? 1);
  holder.updateMatrix();
  return holder.matrix.clone();
}

export class Sculpt {
  private parts: THREE.BufferGeometry[] = [];
  private frames: THREE.Matrix4[] = [new THREE.Matrix4()];

  group(pivot: Pivot, draw: (sculpt: Sculpt) => void) {
    this.frames.push(this.frames[this.frames.length - 1]!.clone().multiply(matrixOf(pivot)));
    draw(this);
    this.frames.pop();
    return this;
  }

  add(source: THREE.BufferGeometry, part: Part) {
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    for (const name of Object.keys(geometry.attributes)) if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const low = rgb(part.color ?? 0xffffff);
    const high = rgb(part.top ?? part.color ?? 0xffffff);
    const position = geometry.attributes.position!;
    const tint = new Float32Array(position.count * 3);
    const trait = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      const rise = (position.getY(i) - box.min.y) / Math.max(0.001, box.max.y - box.min.y);
      for (let c = 0; c < 3; c++) tint[i * 3 + c] = low[c]! + (high[c]! - low[c]!) * rise;
      trait[i * 2] = part.glow ?? 0;
      trait[i * 2 + 1] = part.bare ? 1 : 0;
    }
    geometry.applyMatrix4(this.frames[this.frames.length - 1]!.clone().multiply(matrixOf(part)));
    const normal = geometry.attributes.normal!;
    const placed = geometry.attributes.position!;
    const hull = new Float32Array(position.count * 3);
    const sums = new Map<string, Triple>();
    const key = (i: number) => `${Math.round(placed.getX(i) * 400)},${Math.round(placed.getY(i) * 400)},${Math.round(placed.getZ(i) * 400)}`;
    for (let i = 0; i < placed.count; i++) {
      const sum = sums.get(key(i)) ?? [0, 0, 0];
      sums.set(key(i), [sum[0] + normal.getX(i), sum[1] + normal.getY(i), sum[2] + normal.getZ(i)]);
    }
    if (!part.bare) for (let i = 0; i < placed.count; i++) hull.set(sums.get(key(i))!, i * 3);
    geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
    geometry.setAttribute('trait', new THREE.BufferAttribute(trait, 2));
    geometry.setAttribute('hull', new THREE.BufferAttribute(hull, 3));
    this.parts.push(geometry);
    return this;
  }

  build() {
    const merged = mergeGeometries(this.parts)!;
    this.parts.forEach((part) => part.dispose());
    merged.computeBoundingBox();
    return merged;
  }
}

export const forms = {
  ball: new THREE.SphereGeometry(1, 28, 20),
  blob: new THREE.IcosahedronGeometry(1, 3),
  pebble: new THREE.IcosahedronGeometry(1, 1),
  box: new RoundedBoxGeometry(1, 1, 1, 3, 0.09),
  pillow: new RoundedBoxGeometry(1, 1, 1, 5, 0.28),
  slab: new THREE.BoxGeometry(1, 1, 1),
  tube: new THREE.CylinderGeometry(1, 1, 1, 28),
  stick: new THREE.CylinderGeometry(1, 1, 1, 10),
  taper: new THREE.CylinderGeometry(0.62, 1, 1, 24),
  cone: new THREE.ConeGeometry(1, 1, 24),
  spike: new THREE.ConeGeometry(1, 1, 4),
  gem: new THREE.OctahedronGeometry(1, 0),
  crystal: (() => {
    const geometry = new THREE.LatheGeometry([new THREE.Vector2(0, -1), new THREE.Vector2(0.62, 0.28), new THREE.Vector2(0.4, 0.66), new THREE.Vector2(0, 0.7)], 8).toNonIndexed();
    geometry.computeVertexNormals();
    return geometry;
  })(),
  ring: new THREE.TorusGeometry(1, 0.16, 10, 36),
  hoop: new THREE.TorusGeometry(1, 0.05, 8, 40),
  arc: new THREE.TorusGeometry(1, 0.17, 8, 20, Math.PI),
  dome: new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  drop: new THREE.LatheGeometry(
    Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      return new THREE.Vector2(Math.sin(t * Math.PI) * (1 - t * 0.55) * 1.05, -1 + t * 2.2);
    }),
    24,
  ),
  heart: (() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.95);
    shape.bezierCurveTo(-1.5, 0.1, -0.85, 1.1, 0, 0.45);
    shape.bezierCurveTo(0.85, 1.1, 1.5, 0.1, 0, -0.95);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 4, curveSegments: 14 });
    geometry.translate(0, 0, -0.15);
    return geometry;
  })(),
  star: (() => {
    const points = Array.from({ length: 10 }, (_, i) => {
      const reach = i % 2 ? 0.48 : 1;
      const angle = Math.PI / 2 + (i * Math.PI) / 5;
      return new THREE.Vector2(Math.cos(angle) * reach, Math.sin(angle) * reach);
    });
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.24, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 3 });
    geometry.translate(0, 0, -0.12);
    return geometry;
  })(),
  roof: (() => {
    const shape = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.06, 1), new THREE.Vector2(-0.06, 1)]);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
    geometry.translate(0, 0, -0.5);
    return geometry;
  })(),
};
