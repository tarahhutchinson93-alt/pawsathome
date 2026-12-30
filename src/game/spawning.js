import * as THREE from 'three';
import { showBuriedFinds } from '../activities/home/base-activities.js';
import { pick, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI, TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { canvasTexture, scene } from '../engine/renderer.js';
import { cylinder, group, sphere, torus } from '../engine/shapes.js';
import { pets } from './session.js';
import { isOutdoors } from '../house/travel.js';
import { guests } from '../outings/destinations.js';
import { showBowls } from '../pets/behavior/decisions.js';
import { ensureNature } from '../pets/personality/nature.js';
import { Pet } from '../pets/pet.js';
import { savedGame } from '../save/game-save.js';
import { scripts } from '../scripting/script-runner.js';
import { props } from '../state/props.js';
import { session } from '../state/session.js';

export const ballModels = {
  ball: null,
  yarn: null,
};

export function createProps() {
  const bt = canvasTexture(256, 128, (c) => {
    ['#e85d4a', '#fff4e2', '#4a9fb8', '#fff4e2', '#f6b93b', '#fff4e2'].forEach((k, i) => {
      c.fillStyle = k;
      c.fillRect(i * 42.7, 0, 43, 128);
    });
  });
  ballModels.ball = sphere(
    0.12,
    matte('#fff', {
      map: bt,
    }),
  );
  const yt = canvasTexture(128, 128, (c) => {
    c.fillStyle = '#ef7f9f';
    c.fillRect(0, 0, 128, 128);
    c.lineWidth = 3;
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = i % 2 ? '#d9607f' : '#ff9fb8';
      c.beginPath();
      c.moveTo(randomBetween(128), 0);
      c.quadraticCurveTo(randomBetween(128), 64, randomBetween(128), 128);
      c.stroke();
    }
  });
  ballModels.yarn = sphere(
    0.12,
    matte('#fff', {
      map: yt,
    }),
  );
  for (const k in ballModels) {
    ballModels[k].castShadow = true;
    ballModels[k].visible = false;
    scene.add(ballModels[k]);
  }
  props.ball = {
    o: ballModels.ball,
    v: vec3(0, 0, 0),
    on: false,
    by: null,
  };
  props.wand = new THREE.Group();
  const st = cylinder(0.018, 0.018, 1.5, matte('#a8683b'), 0.62, 0.75, 0.62);
  st.quaternion.setFromUnitVectors(vec3(0, 1, 0), vec3(0.6, 0.6, 0.6).normalize());
  props.wand.add(st);
  for (let i = 0; i < 4; i++) {
    const f = sphere(
      0.07,
      matte(['#f07ba0', '#4fb3c9', '#ffd34d', '#8e6fc9'][i]),
      0,
      -0.11,
      0,
      0.45,
      2,
      0.18,
      12,
    );
    const h = new THREE.Group();
    h.add(f);
    h.rotation.set(0.35 * Math.cos(i * HALF_PI), 0, 0.35 * Math.sin(i * HALF_PI));
    props.wand.add(h);
  }
  props.wand.add(sphere(0.045, matte('#fff')));
  props.wand.visible = false;
  scene.add(props.wand);
  props.bowls = new THREE.Group();
  const mk = (c, x) => {
    const g = group(
      cylinder(0.22, 0.27, 0.13, matte(c), 0, 0.065, 0, 32),
      torus(0.215, 0.028, matte(c), 0, 0.13, 0),
    );
    g.children[1].rotation.x = HALF_PI;
    const f = cylinder(0.195, 0.195, 0.05, matte('#a8683b'), 0, 0.115, 0, 28);
    g.add(f);
    g.position.x = x;
    g.userData.f = f;
    g.traverse((m) => {
      m.castShadow = m.receiveShadow = true;
    });
    props.bowls.add(g);
    return g;
  };
  props.bowls.F = mk('#e8725a', 0);
  props.bowls.W = mk('#4a9fb8', -0.68);
  props.bowls.K = [];
  for (let i = 0; i < 14; i++) {
    const k = sphere(
      0.042,
      matte('#b3713c'),
      randomBetween(0.13, -0.13),
      0.145 + randomBetween(0.03),
      randomBetween(0.13, -0.13),
      1,
      0.7,
      1,
      8,
    );
    props.bowls.F.add(k);
    props.bowls.K.push(k);
  }
  props.bowls.position.set(-1.75, 0, 1.15);
  scene.add(props.bowls);
  props.tub = new THREE.Group();
  const t1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.74, 0.34, 40, 1, true),
    matte('#7cc3d4', {
      side: 2,
    }),
  );
  const t2 = torus(0.86, 0.05, matte('#fffaf0'), 0, 0.34, 0);
  t2.rotation.x = HALF_PI;
  t1.position.y = 0.17;
  const w = new THREE.Mesh(
    new THREE.CircleGeometry(0.83, 40),
    new THREE.MeshLambertMaterial({
      color: '#bfeaf5',
      transparent: true,
      opacity: 0.8,
    }),
  );
  w.rotation.x = -HALF_PI;
  w.position.y = 0.2;
  props.tub.add(t1, t2, w);
  for (let i = 0; i < 22; i++) {
    const a = randomBetween(TAU);
    props.tub.add(
      sphere(
        randomBetween(0.1, 0.04),
        matte('#fff'),
        Math.cos(a) * randomBetween(0.76, 0.62),
        0.21,
        Math.sin(a) * randomBetween(0.76, 0.62),
        1,
        0.8,
        1,
        10,
      ),
    );
  }
  props.tub.traverse((m) => {
    m.castShadow = true;
  });
  props.tub.position.set(0, 0, 0.9);
  props.tub.visible = false;
  scene.add(props.tub);
  fillBowl('food', 0);
  fillBowl('water', 0.7);
}

export function fillBowl(k, a, c) {
  if (k === 'food') {
    const f = props.bowls.F.userData.f;
    f.visible = a > 0.02;
    props.bowls.K.forEach((m, i) => {
      m.visible = i < a * 14;
      if (c) {
        m.material.color.set(c);
      }
    });
  } else {
    const f = props.bowls.W.userData.f;
    f.material.color.set('#8fd6f0');
    f.visible = a > 0.05;
    f.position.y = 0.075 + 0.045 * a;
  }
}

export function respawn() {
  guests.length = 0;
  scripts.length = 0;
  showBuriedFinds();
  pets.forEach((p) => p.remove());
  pets.length = 0;
  savedGame.pets.forEach(spawn);
  session.selectedPet = pets[savedGame.sel] || null;
  showBowls();
}

export function spawn(d, i) {
  ensureNature(d);
  const pet = new Pet(d);
  pet.pos.set(-1.5 + (i % 3) * 1.5, 0, i < 3 ? 1.1 : -0.4);
  pet.root.position.copy(pet.pos);
  pet.loc = isOutdoors(d.loc) || savedGame.homes[d.loc] ? d.loc : 'living';
  pet.lab = '';
  scene.add(pet.root);
  pet.set('idle', {
    t: randomBetween(3, 1),
    pose: pick(['sit', 'stand']),
  });
  pets.push(pet);
  return pet;
}
