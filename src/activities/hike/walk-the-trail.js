import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, ease, lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, placeAt, scene, treePalette } from '../../engine/renderer.js';
import { cylinder, group } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { ROCK_COLORS } from '../../outings/countryside.js';
import { OUTINGS, leafTree, pineTree } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorAmount, stageOf } from '../../pets/growth/life-stages.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { outing } from '../../state/outing.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* the long trail: the world goes by, and you call the jumps */
function* walkTheTrail(pet) {
  const O = OUTINGS.hike;
  const lv = (savedGame.hk = savedGame.hk || 0);
  const D = drive(pet.data);
  const fit = (D.run + D.herd * 0.6 + D.pull * 0.7 + 1) * (1 - 0.5 * seniorAmount(pet.data));
  const N = 6 + Math.min(10, lv);
  const sp =
    lerp(2, 3, clamp(lv / 9, 0, 1)) * (pet.model.cat ? 0.85 : 1) * (stageOf(pet.data) === 0 ? 0.8 : 1);
  const w = (outing.trailObstacles = new THREE.Group());
  scene.add(w);
  let off = 0;
  const near = O.near;
  let ok = 0;
  let hop = false;
  const deco = [];
  const obs = [];
  for (let i = 0; i < 26; i++) {
    const b = i % 3;
    const o =
      b === 0
        ? pineTree(randomBetween(1.6, 1), '#4f8468')
        : b === 1
          ? ROCK_COLORS(randomBetween(0.5, 0.2))
          : leafTree(randomBetween(1.1, 0.8), treePalette());
    placeAt(
      w,
      o,
      9 + i * 2.2,
      b === 1 ? 0.05 : 0,
      b === 1 ? randomBetween(-2.3, -3.4) : randomBetween(-3.2, -6),
      i,
    );
    deco.push(o);
  }
  const mkO = (k) => {
    if (k === 0) {
      const l = group(cylinder(0.15, 0.16, 1.5, wood('#8a6242'), 0, 0.15, 0, 16));
      l.children[0].rotation.x = HALF_PI;
      return l;
    }
    if (k === 1) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.55, 2.1),
        new THREE.MeshStandardMaterial({
          color: '#3f8fae',
          roughness: 0.12,
        }),
      );
      m.rotation.x = -HALF_PI;
      m.position.y = 0.02;
      return group(m);
    }
    return group(
      ROCK_COLORS(0.24),
      (() => {
        const r = ROCK_COLORS(0.18);
        r.position.set(0.1, 0, 0.45);
        return r;
      })(),
    );
  };
  let gx = 8;
  for (let i = 0; i < N; i++) {
    const o = mkO(i % 3);
    placeAt(w, o, gx, 0, 0.85);
    obs.push({
      o,
      x: gx,
      hit: 0,
    });
    gx += randomBetween(5.2, 3.6) * lerp(1, 0.8, clamp(lv / 9, 0, 1));
  }
  const end = gx + 1;
  walkTo(pet, -1.4, 0.85, true);
  yield untilStill(pet);
  holdPose(pet, 'stand', Math.PI / 2, null);
  setStatus(pet, 'hiking the long trail');
  session.gameButtons = [
    [
      'Hop!',
      () => {
        hop = true;
      },
    ],
  ];
  drawTray();
  say('Trail ' + (lv + 1) + '. Tap Hop! just before each log, stream and rock.');
  const mp = O.land.material.map;
  const pm = O.path.material.map;
  pet.free = true;
  pet.mill = 1;
  try {
    yield seconds(0.7);
    let v = 0;
    while (off < end) {
      v = lerp(v, off > end - 2.5 ? 1 : sp, ease(2, clock.frameSeconds));
      off += v * clock.frameSeconds;
      pet.activity = 'do';
      pet.pose = 'stand';
      pet.v = v;
      pet.fast = true;
      pet.wantYaw = Math.PI / 2;
      pet.look = null;
      pet.pos.x = -1.4;
      pet.pos.z = 0.85;
      w.position.x = -off;
      near.position.x = -off;
      O.far1.position.x = -off * 0.03;
      mp.offset.x = (off / 68) * 11;
      pm.offset.x = (off / 40) * pm.repeat.x;
      if (O.hillG) {
        O.hillG.position.x = -off * 0.3;
      }
      for (const c of O.crit) {
        if (c.k === 'deer' || c.k === 'rab') {
          c.o.position.x -= v * clock.frameSeconds;
        }
      }
      const nx = obs.find((q) => !q.hit);
      if (nx) {
        const d = nx.x - off + 1.4;
        if (hop) {
          hop = false;
          if (d < 1.55 && d > 0.25) {
            nx.hit = 2;
            ok++;
            pet.hop(0.42);
            sound.pop();
            setTimeout(() => {
              if (outing.trailObstacles === w) {
                sound.coin();
              }
            }, 260);
          } else if (pet.jumpTime > 1) {
            pet.hop(0.2);
          }
        }
        if (!nx.hit && d < 0.16) {
          nx.hit = 1;
          pet.jumpTime = 0;
          pet.jumpHeight = 0.12;
          sound.tone(180, 110, 0.12, 'triangle', 0.16);
          emitParticles(
            nx.o.children[0].geometry.type === 'PlaneGeometry' ? 'drop' : 'dirt',
            vec3(pet.pos.x + 0.3, 0.15, 0.85),
            5,
            {
              z: 0.09,
              g: 3,
            },
          );
          v *= 0.35;
          say(pick(['Oops, a bit of a stumble.', 'Splat. Keep going!', 'Paws up next time!']));
        }
      }
      yield seconds(0);
    }
    session.gameButtons = null;
    drawTray();
    pet.v = 0;
    pet.mill = 0;
    pet.free = false;
    const km = (end * 0.06 * (1 + fit * 0.12)).toFixed(1);
    const need = Math.ceil(N * 0.7);
    earnCoins(Math.max(2, ok), 'trek', REWARDS.walkTheTrail.cooldownSeconds);
    changeNeed(pet, 'joy', 10 + fit * 3);
    changeNeed(pet, 'energy', -9 / Math.max(0.7, fit * 0.6));
    if (ok >= need) {
      savedGame.hk = lv + 1;
      sound.yay();
      emitParticles('star', pet.headPos(), 8);
    }
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.wag = 1;
    say(
      ok +
        ' of ' +
        N +
        ' clean jumps over ' +
        km +
        ' miles. ' +
        (ok >= need
          ? 'Next time: trail ' + (lv + 2) + ', a little longer.'
          : 'Get ' + need + ' to unlock the next trail.') +
        (D.run + D.pull + D.herd > 1.4
          ? ' ' + pet.data.name + ' could do that all day.'
          : D.lap > 0.6
            ? ' ' + pet.data.name + ' would now like to be carried.'
            : ''),
    );
    yield seconds(1.4);
  } finally {
    session.gameButtons = null;
    drawTray();
    pet.mill = 0;
    pet.v = 0;
    pet.free = false;
    scene.remove(w);
    w.traverse((o) => o.geometry && o.geometry.dispose());
    if (outing.trailObstacles === w) {
      outing.trailObstacles = null;
    }
    near.position.x = 0;
    if (O.hillG) {
      O.hillG.position.x = 0;
    }
    O.far1.position.x = 0;
    for (const c of O.crit) {
      if (c.k === 'deer' || c.k === 'rab') {
        c.o.position.x = c.x;
        c.tx = null;
      }
    }
  }
  yield seconds(2);
}
