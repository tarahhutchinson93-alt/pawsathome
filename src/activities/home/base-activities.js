/**
 * Things to explore
 */
import * as THREE from 'three';
import { bubbles } from './bubbles.js';
import { climbCushionTower } from './climb-cushion-tower.js';
import { cuddleOnSofa } from './cuddle-on-sofa.js';
import { digForFinds } from './dig-for-finds.js';
import { napInBed } from './nap-in-bed.js';
import { drawArt } from './paw-painting.js';
import { playInBox } from './play-in-box.js';
import { playTreatCups } from './play-treat-cups.js';
import { rollAround } from './roll-around.js';
import { runJumpCourse } from './run-jump-course.js';
import { visitPlayhouse } from './visit-playhouse.js';
import { sound } from '../../audio/sound-effects.js';
import { extensible } from '../../core/extensible.js';
import { HALF_PI } from '../../core/units.js';
import { butterflyModel } from '../../creatures/small-wildlife.js';
import { matte } from '../../engine/materials.js';
import { scene } from '../../engine/renderer.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../../engine/shapes.js';
import { pets, say } from '../../game/session.js';
import { ballModels } from '../../game/spawning.js';
import { careOf } from '../../pets/care/special-needs.js';
import { CALM_ACTIVITIES } from '../../pets/movement/onlookers.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { finishScript, playScript, scripts } from '../../scripting/script-runner.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export const activityProps = {};
export const hurdles = [];
export const cups = [];

export const DIG_FINDS = [
  [
    'a chewed bone',
    () => {
      const m = matte('#fff4e0');
      const g = group(cylinder(0.028, 0.028, 0.16, m));
      g.children[0].rotation.z = HALF_PI;
      for (const x of [-0.08, 0.08]) {
        for (const y of [-0.025, 0.025]) {
          g.add(sphere(0.036, m, x, y, 0, 1, 1, 1, 10));
        }
      }
      return g;
    },
  ],
  [
    'a sea shell',
    () => {
      const g = new THREE.Group();
      for (let i = -2; i < 3; i++) {
        const s = sphere(0.05, matte(i % 2 ? '#f7b8a8' : '#fbd9c8'), 0, 0.05, 0, 0.4, 1.5, 0.5, 10);
        const h = group(s);
        h.rotation.z = i * 0.38;
        g.add(h);
      }
      g.position.y = -0.05;
      return group(g);
    },
  ],
  [
    'an old key',
    () => {
      const m = matte('#d9a93a');
      const g = group(
        torus(0.04, 0.012, m, 0, 0.06, 0),
        cylinder(0.011, 0.011, 0.13, m, 0, -0.04, 0),
        roundedBox(0.05, 0.018, 0.015, 0.004, m, 0.025, -0.09, 0),
        roundedBox(0.035, 0.018, 0.015, 0.004, m, 0.018, -0.06, 0),
      );
      return g;
    },
  ],
  [
    'a red button',
    () => {
      const g = group(cylinder(0.07, 0.07, 0.025, matte('#e0564c')));
      for (const [x, z] of [
        [-0.02, -0.02],
        [0.02, -0.02],
        [-0.02, 0.02],
        [0.02, 0.02],
      ]) {
        g.add(cylinder(0.009, 0.009, 0.03, matte('#7c2620'), x, 0, z, 8));
      }
      g.rotation.x = 1.3;
      return group(g);
    },
  ],
  ['a gold star', () => extrude(starShape(0.085), 0.02, matte('#f6b93b'))],
  [
    'an acorn',
    () =>
      group(
        sphere(0.055, matte('#c98a4a'), 0, -0.015, 0, 1, 1.25, 1),
        sphere(0.06, matte('#8a5a34'), 0, 0.035, 0, 1, 0.6, 1),
        cylinder(0.008, 0.008, 0.04, matte('#8a5a34'), 0, 0.08, 0, 6),
      ),
  ],
  [
    'a blue gem',
    () =>
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085),
        new THREE.MeshStandardMaterial({
          color: '#4fa8e8',
          roughness: 0.15,
          flatShading: true,
        }),
      ),
  ],
  [
    'a marble',
    () =>
      group(
        sphere(
          0.07,
          new THREE.MeshStandardMaterial({
            color: '#8e6fc9',
            roughness: 0.1,
          }),
        ),
        sphere(
          0.022,
          new THREE.MeshBasicMaterial({
            color: '#fff',
          }),
          -0.03,
          0.035,
          0.05,
        ),
      ),
  ],
];

export function createActivityProps() {
  const cb = matte('#d3a068', {
    side: 2,
  });
  const cb2 = matte('#e2b680', {
    side: 2,
  });
  activityProps.box = group(
    roundedBox(1.15, 0.03, 0.82, 0.01, cb, 0, 0.02, 0),
    roundedBox(1.15, 0.4, 0.03, 0.01, cb, 0, 0.2, 0.4),
    roundedBox(1.15, 0.4, 0.03, 0.01, cb, 0, 0.2, -0.4),
    roundedBox(0.03, 0.4, 0.82, 0.01, cb, -0.57, 0.2, 0),
    roundedBox(0.03, 0.4, 0.82, 0.01, cb, 0.57, 0.2, 0),
  );
  for (const [w, d, x, z, rx, rz] of [
    [1.1, 0.24, 0, 0.5, 0.6, 0],
    [1.1, 0.24, 0, -0.5, -0.6, 0],
    [0.24, 0.78, 0.67, 0, 0, -0.6],
    [0.24, 0.78, -0.67, 0, 0, 0.6],
  ]) {
    const f = roundedBox(w, 0.02, d, 0.008, cb2, x, 0.35, z);
    f.rotation.set(rx, 0, rz);
    activityProps.box.add(f);
  }
  const hs = extrude(heartShape(0.09), 0.004, matte('#a8683b'));
  hs.position.set(0, 0.2, 0.417);
  activityProps.box.add(hs);
  activityProps.box.position.set(1.15, 0, 0.2);
  activityProps.box.rotation.y = 0.25;
  activityProps.box.visible = false;
  scene.add(activityProps.box);
  const wh = matte('#fffaf0');
  [-1.6, 0, 1.6].forEach((x, i) => {
    const c = matte(['#e8725a', '#4a9fb8', '#f6b93b'][i]);
    const bar = cylinder(0.03, 0.03, 0.95, c);
    bar.rotation.x = HALF_PI;
    const b = group(bar);
    b.position.y = 0.24;
    const g = group(b);
    for (const z of [-0.5, 0.5]) {
      g.add(roundedBox(0.07, 0.5, 0.07, 0.02, wh, 0, 0.25, z), sphere(0.055, c, 0, 0.53, z));
    }
    g.position.set(x, 0, 0.75);
    g.userData.b = b;
    g.traverse((m) => {
      m.castShadow = true;
    });
    g.visible = false;
    scene.add(g);
    hurdles.push(g);
  });
  for (let i = 0; i < 3; i++) {
    const c = group(
      cylinder(0.13, 0.18, 0.3, matte(['#e8725a', '#4a9fb8', '#f6b93b'][i]), 0, 0.15, 0),
      cylinder(0.183, 0.183, 0.05, wh, 0, 0.03, 0),
    );
    c.traverse((m) => {
      m.castShadow = true;
    });
    c.visible = false;
    scene.add(c);
    cups.push(c);
  }
  props.treat = sphere(0.06, matte('#d99a4e'), 0, 0.06, 0, 1.3, 0.7, 1);
  props.treat.visible = false;
  scene.add(props.treat);
  props.digMound = sphere(0.3, matte('#a5744a'), 0, 0, 0, 1.2, 0.35, 0.9);
  props.digMound.visible = false;
  scene.add(props.digMound);
  ballModels.snow = sphere(
    0.12,
    matte('#ffffff', {
      emissive: '#cfe2f5',
      emissiveIntensity: 0.3,
    }),
  );
  ballModels.snow.castShadow = true;
  ballModels.snow.visible = false;
  scene.add(ballModels.snow);
  const bf = butterflyModel(0);
  bf.scale.setScalar(1.25);
  bf.visible = false;
  activityProps.fly = bf;
  scene.add(bf);
}

export const showBuriedFinds = () =>
  props.buriedFinds.forEach((o, i) => (o.visible = savedGame.finds.includes(i)));
export const coinText = (n) => (n === 1 ? '1 coin' : n + ' coins');

export const ACTIVITIES = {
  tower: climbCushionTower,
  sofa: cuddleOnSofa,
  bed: napInBed,
  box: playInBox,
  house: visitPlayhouse,
  roll: rollAround,
  dig: digForFinds,
  course: runJumpCourse,
  cups: playTreatCups,
};

export const cleanUpActivity = extensible(function (k) {
  if (!CALM_ACTIVITIES.includes(k) && session.mode === 'play') {
    props.bowls.visible = true;
  }
  if (k === 'box') {
    activityProps.box.visible = false;
  }
  if (k === 'dig') {
    props.digMound.visible = false;
    if (activityProps.found) {
      scene.remove(activityProps.found);
      activityProps.found = null;
    }
  }
  if (k === 'course') {
    hurdles.forEach((h) => (h.visible = false));
  }
  if (k === 'cups') {
    cups.forEach((c) => {
      c.visible = false;
      c.rotation.x = 0;
    });
    props.treat.visible = false;
    activityProps.pick = null;
  }
  if (k === 'paint') {
    props.easel.visible = false;
    if (savedGame.art.length) {
      drawArt(savedGame.art);
    }
  }
  if (k === 'pile') {
    props.leafPile.visible = false;
  }
  if (activityProps[k] && ['piano', 'tunnel', 'sled'].includes(k)) {
    activityProps[k].visible = false;
  }
  if (k === 'splash') {
    props.tub.visible = false;
  }
  if (k === 'course' || k === 'cups') {
    session.gameButtons = null;
    drawTray();
  }
});

export function startActivity(k, pet = session.selectedPet, auto) {
  if (!pet || pet.activity === 'bath') {
    return;
  }
  if (!auto) {
    sound.pop();
    for (const s of [...scripts]) {
      if (s.key === k || (!CALM_ACTIVITIES.includes(k) && !CALM_ACTIVITIES.includes(s.key))) {
        finishScript(s);
      }
    }
    pets.forEach((q) => (q.seat = null));
  }
  if (!CALM_ACTIVITIES.includes(k)) {
    props.bowls.visible = false;
  }
  const q = null;
  const ps = q ? [pet, q] : [pet];
  const s = playScript(ps, ACTIVITIES[k](pet, q), () => {
    ps.forEach((x) => {
      x.hid = false;
      x.ride = 0;
    });
    cleanUpActivity(k);
    saveGame();
  });
  s.key = k;
  s.stage = !CALM_ACTIVITIES.includes(k);
  if (!auto && k !== 'cups' && k !== 'course') {
    say(pet.data.name + ' is off to explore');
  }
}
/* bubbles */

export const toyFor = (p) => {
  if (careOf(p.data).blind && session.tool !== 'mouse') {
    return null;
  }
  if (session.tool === 'dot') {
    return {
      p: props.laserDot.position,
    };
  }
  if (session.tool === 'mouse') {
    return {
      p: props.wand.position,
      mouse: 1,
    };
  }
  if ((session.tool === 'wand' && props.wand.visible) || session.tool === 'fly') {
    return {
      p: props.wand.position,
    };
  }
  if (session.tool === 'bub' && bubbles.length) {
    let m = null;
    let d = 9;
    for (const b of bubbles) {
      const k = Math.hypot(b.s.position.x - p.pos.x, b.s.position.z - p.pos.z);
      if (k < d) {
        d = k;
        m = b;
      }
    }
    return {
      p: m.s.position,
      b: m,
    };
  }
  return null;
};
