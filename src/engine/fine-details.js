/**
 * A closer look: leathery noses, soft paw pads, dust in the sunlight
 */
import * as THREE from 'three';
import { extendMethod } from '../core/extensible.js';
import { randomBetween } from '../core/helpers.js';
import { matte } from './materials.js';
import { particleMaterials } from './particles.js';
import { IS_NIGHT, PREFERS_REDUCED_MOTION, canvasTexture, scene } from './renderer.js';
import { sphere } from './shapes.js';
import { currentHome } from '../house/room-builder.js';
import { windowSpots } from '../house/room-customizer.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { Pet } from '../pets/pet.js';
import { clock } from '../state/clock.js';
import { graphics } from '../state/graphics.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';

export let noseTexture = null;

export const getNoseTexture = () =>
  noseTexture ||
  (noseTexture = canvasTexture(
    128,
    128,
    (x) => {
      x.fillStyle = '#888';
      x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 520; i++) {
        const a = randomBetween(128);
        const b = randomBetween(128);
        const r = randomBetween(5, 2.4);
        x.fillStyle = '#b8b8b8';
        x.beginPath();
        x.arc(a, b, r, 0, 7);
        x.fill();
        x.strokeStyle = '#444';
        x.lineWidth = 1;
        x.stroke();
      }
    },
    3,
    2,
  ));

export let dustMotes = null;

export function updateDust(dt) {
  const on =
    session.place === 'room' &&
    session.mode === 'play' &&
    !IS_NIGHT &&
    graphics.qualityReduction === 0 &&
    !PREFERS_REDUCED_MOTION &&
    !(currentHome().wn === 'none');
  if (!dustMotes) {
    if (!on) {
      return;
    }
    const n = 70;
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = randomBetween(1.7, -1.7);
      p[i * 3 + 1] = randomBetween(2.6, 0.1);
      p[i * 3 + 2] = randomBetween(1.6, -1.4);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    dustMotes = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: '#fff2cf',
        size: 0.022,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        map: particleMaterials.snow.map || null,
        blending: THREE.AdditiveBlending,
      }),
    );
    dustMotes.frustumCulled = false;
    scene.add(dustMotes);
  }
  dustMotes.visible = on;
  if (!on) {
    return;
  }
  dustMotes.position.set((windowSpots(currentHome())[0] || 0) + 0.8, 0, roomState.backZ + 2);
  const P = dustMotes.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let y = P.getY(i) + Math.sin(clock.now * 0.3 + i) * 0.0006 - 0.0004 * (i % 3);
    if (y < 0.05) {
      y = 2.6;
    }
    P.setY(i, y);
    P.setX(i, P.getX(i) + Math.sin(clock.now * 0.21 + i * 1.7) * 0.0007);
  }
  P.needsUpdate = true;
  dustMotes.material.opacity = 0.34 + 0.1 * Math.sin(clock.now * 0.7);
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendFace(base) {
  return function () {
    base.call(this);
    const M = this.model;
    const head = this.bones.head;
    let best = null;
    head.children.forEach((o) => {
      if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.material.isMeshStandardMaterial && !best) {
        best = o;
      }
    });
    if (best && !M.cat) {
      best.material.bumpMap = getNoseTexture();
      best.material.bumpScale = 2.2;
      best.material.roughness = 0.38;
      for (const s of [-1, 1]) {
        const n = sphere(
          M.hs * 0.034,
          matte('#0d0807'),
          s * M.hs * 0.075,
          -M.hs * 0.03,
          M.hs * 0.085,
          0.9,
          0.62,
          0.6,
          10,
        );
        n.position.add(best.position);
        head.add(n);
      }
    }
    /* paw pads: pink on pale paws, dark on dark ones */
    const P = M.g.attributes.position;
    const K = M.g.attributes.color;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let i = 0; i < P.count; i += 5) {
      if (P.getY(i) < 0.05 && P.getY(i) > 0.015 && P.getZ(i) > 0) {
        r += K.getX(i);
        g += K.getY(i);
        b += K.getZ(i);
        n++;
      }
    }
    const l = n ? (r * 0.3 + g * 0.59 + b * 0.11) / n : 0.3;
    const m = matte(l > 0.42 ? '#e79c97' : l > 0.16 ? '#8a5a50' : '#3a2a28');
    const pw = M.pw;
    for (const q of ['fLp', 'fRp', 'rLt', 'rRt']) {
      const o = new THREE.Group();
      const B = M.B[q];
      const z = q[0] === 'f' ? 0.028 : 0.028;
      o.add(sphere(1, m, 0, 0.003, -0.004, pw * 0.44, 0.009, pw * 0.36, 12));
      for (const [x, d] of [
        [-0.55, 0.42],
        [-0.2, 0.6],
        [0.2, 0.6],
        [0.55, 0.42],
      ]) {
        o.add(sphere(1, m, x * pw, 0.004, d * pw, pw * 0.16, 0.006, pw * 0.19, 9));
      }
      o.position.set(0, -B[1] + 0.0015, z);
      this.bones[q].add(o);
    }
  };
}

export function setup() {
  extendMethod(Pet.prototype, 'face', extendFace);
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        updateDust(dt);
      },
  );
}
