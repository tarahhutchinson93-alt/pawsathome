/**
 * More toys
 */
import * as THREE from 'three';
import { activityProps } from '../activities/home/base-activities.js';
import { clamp, vec3 } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { beadEye, loftBody } from '../creatures/small-wildlife.js';
import { matte } from '../engine/materials.js';
import { scene } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../engine/shapes.js';
import { pets } from '../game/session.js';
import { ballModels } from '../game/spawning.js';
import { clock } from '../state/clock.js';
import { props } from '../state/props.js';
import { glossy } from '../wardrobe/party-items.js';

export function createPlayProps() {
  const d = new THREE.Group();
  d.add(
    cylinder(0.19, 0.2, 0.03, matte('#f0803c'), 0, 0, 0, 32),
    cylinder(0.12, 0.12, 0.034, matte('#ffd06b'), 0, 0.002, 0, 28),
  );
  const rm = torus(0.19, 0.02, matte('#f0803c'));
  rm.rotation.x = HALF_PI;
  d.add(rm);
  const dk = new THREE.Group();
  const yl = matte('#f8cf3d');
  dk.add(
    sphere(0.115, yl, 0, -0.02, 0, 1, 0.85, 1.15),
    sphere(0.078, yl, 0, 0.1, 0.06),
    sphere(0.035, matte('#f0803c'), 0, 0.09, 0.14, 1.3, 0.5, 1, 10),
    sphere(0.012, matte('#2b2320'), 0.035, 0.125, 0.12, 1, 1, 1, 8),
    sphere(0.012, matte('#2b2320'), -0.035, 0.125, 0.12, 1, 1, 1, 8),
  );
  const jb = group(
    torus(0.1, 0.012, matte('#5fa9d8')),
    torus(0.1, 0.012, matte('#f27a9b')),
    torus(0.1, 0.012, matte('#7fbf5a')),
    sphere(0.05, glossy('#f6c544', 0.3)),
  );
  jb.children[1].rotation.y = 1.05;
  jb.children[2].rotation.y = 2.1;
  for (const [k, o] of [
    ['disc', d],
    ['duck', dk],
    ['jingle', jb],
  ]) {
    o.traverse((m) => {
      m.castShadow = true;
    });
    o.visible = false;
    scene.add(o);
    ballModels[k] = o;
  }
  props.toyMouse = group(
    loftBody(
      [
        [0, 0.05, -0.13, 0.006, 0.006],
        [0, 0.062, -0.1, 0.05, 0.045],
        [0, 0.07, -0.03, 0.074, 0.066],
        [0, 0.066, 0.05, 0.056, 0.052],
        [0, 0.056, 0.1, 0.03, 0.03],
        [0, 0.05, 0.135, 0.007, 0.007],
      ],
      (u, s) => (s < -0.45 ? '#e6e4e2' : '#a4a7b3'),
      16,
      26,
    ),
    sphere(0.032, matte('#b9bcc7'), 0.046, 0.12, 0.045, 1, 1, 0.35, 12),
    sphere(0.022, matte('#f3b3bd'), 0.047, 0.12, 0.055, 1, 1, 0.3, 10),
    sphere(0.032, matte('#b9bcc7'), -0.046, 0.12, 0.045, 1, 1, 0.35, 12),
    sphere(0.022, matte('#f3b3bd'), -0.047, 0.12, 0.055, 1, 1, 0.3, 10),
    ...beadEye(0.0095, 0.03, 0.078, 0.09),
    ...beadEye(0.0095, -0.03, 0.078, 0.09),
    sphere(0.009, matte('#f08fa0'), 0, 0.052, 0.137, 1, 1, 1, 8),
  );
  const tl = torus(0.1, 0.008, matte('#f3b3bd'), 0, 0.05, -0.19, 2.2);
  tl.rotation.set(HALF_PI, 0, 0.5);
  const kw = torus(0.028, 0.009, matte('#d9a93a'), 0, 0.17, -0.03);
  kw.userData.key = 1;
  props.toyMouse.add(tl, kw);
  props.toyMouse.traverse((m) => {
    m.castShadow = true;
  });
  props.toyMouse.visible = false;
  props.toyMouse.v = vec3(1, 0, 0.4);
  scene.add(props.toyMouse); // piano mat, tunnel, sled
  const ks = new THREE.Group();
  ks.add(roundedBox(2.72, 0.03, 1, 0.01, matte('#c9374f'), 0, 0.012, 0));
  activityProps.keys = [];
  for (let i = 0; i < 10; i++) {
    const k = roundedBox(0.245, 0.05, 0.86, 0.012, matte('#fffaf0'), -1.17 + i * 0.26, 0.04, 0);
    ks.add(k);
    activityProps.keys.push(k);
  }
  for (const i of [0, 1, 3, 4, 5, 7, 8]) {
    ks.add(roundedBox(0.13, 0.06, 0.46, 0.012, matte('#33303f'), -1.04 + i * 0.26, 0.07, -0.2));
  }
  ks.position.set(0, 0.01, 0.8);
  ks.visible = false;
  scene.add(ks);
  activityProps.piano = ks;
  const tu = new THREE.Group();
  const tc = ['#e8725a', '#f6c544', '#5fa9d8', '#7fbf5a'];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.26, 28, 1, true),
      matte(tc[i % 4], {
        side: 2,
      }),
    );
    m.rotation.z = HALF_PI;
    m.position.x = -0.91 + i * 0.26;
    tu.add(m);
    const r = torus(0.565, 0.02, matte('#fffaf0'), -1.04 + i * 0.26, 0, 0);
    r.rotation.y = HALF_PI;
    tu.add(r);
  }
  const r9 = torus(0.565, 0.03, matte('#fffaf0'), 1.04, 0, 0);
  r9.rotation.y = HALF_PI;
  tu.add(r9);
  tu.traverse((m) => {
    m.castShadow = true;
  });
  tu.position.set(0, 0.5, 0.7);
  tu.visible = false;
  scene.add(tu);
  activityProps.tunnel = tu;
  const sl = new THREE.Group();
  const wd = matte('#d9a05f');
  const rd = matte('#d9433a');
  for (let i = 0; i < 4; i++) {
    sl.add(roundedBox(0.13, 0.035, 1.15, 0.012, wd, -0.22 + i * 0.147, 0.17, 0));
  }
  for (const x of [-0.24, 0.24]) {
    sl.add(roundedBox(0.04, 0.04, 1.2, 0.012, rd, x, 0.03, 0));
    for (const z of [-0.38, 0.38]) {
      sl.add(roundedBox(0.035, 0.14, 0.035, 0.01, rd, x, 0.1, z));
    }
    const c = torus(0.13, 0.02, rd, x, 0.16, 0.6, 1.6);
    c.rotation.set(0, HALF_PI, 0);
    c.rotation.z = 0;
    sl.add(c);
  }
  sl.traverse((m) => {
    m.castShadow = true;
  });
  sl.visible = false;
  scene.add(sl);
  activityProps.sled = sl;
}

export function mouseStep(dt) {
  if (!props.toyMouse.visible) {
    return;
  }
  if (props.toyMouse.nap > 0) {
    props.toyMouse.nap -= dt;
    props.toyMouse.rotation.z = Math.sin(clock.now * 30) * 0.2;
    return;
  }
  props.toyMouse.rotation.z = 0;
  let n = null;
  let d = 9;
  for (const pet of pets) {
    const k = Math.hypot(pet.pos.x - props.toyMouse.position.x, pet.pos.z - props.toyMouse.position.z);
    if (pet.root.visible && k < d) {
      d = k;
      n = pet;
    }
  }
  const v = props.toyMouse.v;
  if (n && d < 1.2) {
    v.x += ((props.toyMouse.position.x - n.pos.x) / d) * dt * 5;
    v.z += ((props.toyMouse.position.z - n.pos.z) / d) * dt * 5;
  }
  v.x += Math.sin(clock.now * 1.3) * dt * 1.4 - props.toyMouse.position.x * dt * 0.7;
  v.z += Math.cos(clock.now * 1.7) * dt * 1.4 - (props.toyMouse.position.z - 0.7) * dt * 1.1;
  const s = clamp(v.length(), 0.5, 1.5);
  v.setLength(s);
  props.toyMouse.position.addScaledVector(v, dt);
  props.toyMouse.position.x = clamp(props.toyMouse.position.x, -2.5, 2.5);
  props.toyMouse.position.z = clamp(props.toyMouse.position.z, -0.8, 1.9);
  props.toyMouse.position.y = 0.02 + Math.abs(Math.sin(clock.now * 18)) * 0.012;
  props.toyMouse.rotation.y = Math.atan2(v.x, v.z);
  for (const o of props.toyMouse.children) {
    if (o.userData.key) {
      o.rotation.y = clock.now * 7;
    }
  }
  props.wand.position.set(props.toyMouse.position.x, 0.12, props.toyMouse.position.z);
}
