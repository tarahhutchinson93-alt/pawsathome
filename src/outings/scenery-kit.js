/** Pieces of scenery shared by the newer places. */
import * as THREE from 'three';
import { randomBetween } from '../core/helpers.js';
import { TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { canvasTexture } from '../engine/renderer.js';

const PAVER = { width: 64, height: 32, size: 256 };

/** Brick-laid paving. */
export function pavingTexture(colors, repeatX, repeatY) {
  return canvasTexture(
    PAVER.size,
    PAVER.size,
    (context) => {
      context.fillStyle = '#b8a48c';
      context.fillRect(0, 0, PAVER.size, PAVER.size);
      for (let row = 0; row < PAVER.size / PAVER.height; row++) {
        for (let column = -1; column < PAVER.size / PAVER.width; column++) {
          context.fillStyle = colors[(row * 3 + column * 5 + 10) % colors.length];
          const shift = row % 2 ? PAVER.width / 2 : 0;
          context.fillRect(
            column * PAVER.width + shift + 1.5,
            row * PAVER.height + 1.5,
            PAVER.width - 3,
            PAVER.height - 3,
          );
        }
      }
    },
    repeatX,
    repeatY,
  );
}

/** A flat colored patch on the ground: sand, snow, soil. `order` decides which patch is on top. */
export function groundPatch(material, x, z, width, depth, order = 1) {
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), material);
  patch.rotation.x = -Math.PI / 2;
  patch.scale.set(width, depth, 1);
  patch.position.set(x, 0.006 + order * 0.003, z);
  patch.renderOrder = order;
  patch.receiveShadow = true;
  return patch;
}

/** Still water with a soft shine. */
export function waterPatch(x, z, width, depth, color = '#5fb4cf') {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.12, envMapIntensity: 0.8 });
  return groundPatch(material, x, z, width, depth, 3);
}

/** A flat board with writing on it, facing the viewer. */
export function signBoard(text, width, height, { background = '#fff6e0', ink = '#4a2f1c' } = {}) {
  const pixelsPerMeter = 256;
  const pixelWidth = Math.round(width * pixelsPerMeter);
  const pixelHeight = Math.round(height * pixelsPerMeter);
  const texture = canvasTexture(pixelWidth, pixelHeight, (context) => {
    context.fillStyle = background;
    context.fillRect(0, 0, pixelWidth, pixelHeight);
    context.fillStyle = ink;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    let size = pixelHeight * 0.62;
    do {
      context.font = `800 ${size}px Inter, sans-serif`;
      size *= 0.94;
    } while (context.measureText(text).width > pixelWidth * 0.88);
    context.fillText(text, pixelWidth / 2, pixelHeight * 0.53);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), matte('#fff', { map: texture }));
}

const PENNANT_COLORS = ['#e98f6a', '#f6c86a', '#8ec9cf', '#c9b6e8'];

/** A string of pennants between two points, sagging in the middle. */
export function pennants(from, to, count, sag = 0.3) {
  const string = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.13, 0);
  shape.lineTo(0.13, 0);
  shape.lineTo(0, -0.27);
  const geometry = new THREE.ShapeGeometry(shape);
  for (let i = 0; i < count; i++) {
    const along = i / (count - 1);
    const pennant = new THREE.Mesh(geometry, matte(PENNANT_COLORS[i % PENNANT_COLORS.length], { side: 2 }));
    pennant.position.lerpVectors(from, to, along);
    pennant.position.y -= Math.sin(along * Math.PI) * sag;
    pennant.rotation.z = randomBetween(0.08, -0.08);
    string.add(pennant);
  }
  return string;
}

/** Points on an oval, for ringing ponds with stones. */
export const ovalPoints = (count, x, z, radiusX, radiusZ) =>
  Array.from({ length: count }, (_, i) => {
    const turn = (i / count) * TAU;
    return [x + Math.cos(turn) * radiusX, z + Math.sin(turn) * radiusZ, turn];
  });
