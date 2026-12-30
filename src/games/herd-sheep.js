import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { clamp, lerp, perFrameBlend, pick, randomBetween, vec3 } from '../core/helpers.js';
import { TAU, chance, seconds } from '../core/units.js';
import { ducklingModel } from '../creatures/small-wildlife.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, placeAt, scene } from '../engine/renderer.js';
import { sphere } from '../engine/shapes.js';
import { loseGame, setGameBody, setGameMessage, winGame } from './arcade.js';
import { clearForGame, moveOthersAside, restoreFog } from './brain-teasers.js';
import { freeCell } from '../house/pathfinding.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../scripting/script-runner.js';
import { disposeModel } from '../seasons/seasons.js';
import { clock } from '../state/clock.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';

export function herdSheep(l) {
  const pet = session.selectedPet;
  const n = Math.min(9, 3 + ((l / 2) | 0));
  const sd = chance(0.5) ? 1 : -1;
  const P = [sd * 1.45, -0.75];
  const r = Math.max(0.62, 0.82 - l * 0.012);
  const D = [];
  const G = new THREE.Group();
  const wt = new THREE.Mesh(
    new THREE.CircleGeometry(r, 36),
    new THREE.MeshStandardMaterial({
      color: '#5fb0cf',
      roughness: 0.15,
    }),
  );
  wt.rotation.x = -Math.PI / 2;
  wt.position.set(P[0], 0.02, P[1]);
  G.add(wt);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    placeAt(
      G,
      sphere(
        randomBetween(0.09, 0.06),
        matte(pick(['#b9b2a6', '#a49c90', '#cbc4b8'])),
        0,
        0,
        0,
        1.2,
        0.6,
        1,
        10,
      ),
      P[0] + Math.cos(a) * (r + 0.05),
      0.02,
      P[1] + Math.sin(a) * (r + 0.05),
    );
  }
  scene.add(G);
  let goal = null;
  let tm = Math.max(24, 52 - l * 2.2) + n * 2.5;
  let dead = false;
  let sec = -1;
  for (let i = 0; i < n; i++) {
    const o = ducklingModel();
    o.scale.setScalar(1.1);
    o.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true;
      }
    });
    o.position.set(randomBetween(1.9, -1.9) * 0.6 - sd * 1, 0, randomBetween(1.7, 0.1));
    G.add(o);
    D.push({
      o,
      vx: 0,
      vz: 0,
      a: randomBetween(6),
      in: 0,
      q: randomBetween(3, 1),
    });
  }
  for (const s of [...scripts]) {
    if (s.key === 'gm') {
      finishScript(s);
    }
  }
  clearForGame();
  moveOthersAside(pet);
  setGameBody();
  setGameMessage(
    'Tap where ' + pet.data.name + ' should run. Ducklings hurry away from paws, so get behind them.',
  );
  const s = playScript(
    [pet],
    (function* () {
      const w0 = freeCell(-sd * 2.2, 1.6);
      walkTo(pet, w0[0], w0[1], true);
      yield untilStill(pet);
      goal = null;
      while (!dead) {
        tm -= clock.frameSeconds;
        pet.activity = 'do';
        pet.pose = pet.model.cat ? 'stand' : 'stand';
        if (goal) {
          const dx = goal[0] - pet.pos.x;
          const dz = goal[1] - pet.pos.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.12) {
            pet.wantYaw = Math.atan2(dx, dz);
            pet.fast = true;
            pet.forcedSpeed = clamp(d * 3, 0.5, 2.7);
          } else {
            pet.forcedSpeed = 0;
            pet.pose = pet.model.cat ? 'crouch' : 'bow';
          }
        } else {
          pet.forcedSpeed = 0;
        }
        let mx = 0;
        let mz = 0;
        let k = 0;
        let near = null;
        let nd = 9;
        for (const d of D) {
          if (!d.in) {
            mx += d.o.position.x;
            mz += d.o.position.z;
            k++;
          }
        }
        if (k) {
          mx /= k;
          mz /= k;
        }
        for (const d of D) {
          const o = d.o.position;
          const ax = o.x - pet.pos.x;
          const az = o.z - pet.pos.z;
          const f = Math.hypot(ax, az) || 0.01;
          const tx = P[0] - o.x;
          const tz = P[1] - o.z;
          const t = Math.hypot(tx, tz) || 0.01;
          if (d.in) {
            d.a += clock.frameSeconds * 0.8;
            o.x = lerp(o.x, P[0] + Math.cos(d.a) * r * 0.55, perFrameBlend(0.06));
            o.z = lerp(o.z, P[1] + Math.sin(d.a) * r * 0.5, perFrameBlend(0.06));
            d.o.rotation.y = -d.a;
            o.y = Math.sin(clock.now * 2 + d.a) * 0.01;
            continue;
          }
          let fx = 0;
          let fz = 0;
          d.q -= clock.frameSeconds;
          if (d.q < 0) {
            d.q = randomBetween(2.4, 0.8);
            d.wx = randomBetween(1, -1);
            d.wz = randomBetween(1, -1);
          }
          fx += (d.wx || 0) * 0.5 + (mx - o.x) * 0.35;
          fz += (d.wz || 0) * 0.5 + (mz - o.z) * 0.35;
          if (f < 1.25) {
            const g = (1.25 - f) * (8 + l * 0.25);
            fx += (ax / f) * g + (tx / t) * 0.9;
            fz += (az / f) * g + (tz / t) * 0.9;
          }
          for (const e of D) {
            if (e !== d && !e.in) {
              const a = o.x - e.o.position.x;
              const b = o.z - e.o.position.z;
              const h = Math.hypot(a, b) || 0.01;
              if (h < 0.28) {
                fx += (a / h) * 3;
                fz += (b / h) * 3;
              }
            }
          }
          if (o.x < -2.2) {
            fx += (-2.2 - o.x) * 14;
          }
          if (o.x > 2.2) {
            fx += (2.2 - o.x) * 14;
          }
          if (o.z < -1.35) {
            fz += (-1.35 - o.z) * 14;
          }
          if (o.z > 1.9) {
            fz += (1.9 - o.z) * 14;
          }
          d.vx += (fx - d.vx * 3) * clock.frameSeconds;
          d.vz += (fz - d.vz * 3) * clock.frameSeconds;
          const v = Math.hypot(d.vx, d.vz);
          const vm = (f < 1.25 ? 1.25 : 0.35) + l * 0.03;
          if (v > vm) {
            d.vx *= vm / v;
            d.vz *= vm / v;
          }
          o.x = clamp(o.x + d.vx * clock.frameSeconds, -2.5, 2.5);
          o.z = clamp(o.z + d.vz * clock.frameSeconds, -1.6, 2.1);
          if (v > 0.05) {
            const w = Math.atan2(d.vx, d.vz);
            const c = d.o.rotation.y;
            d.o.rotation.y = c + Math.atan2(Math.sin(w - c), Math.cos(w - c)) * perFrameBlend(0.2);
          }
          o.y = Math.abs(Math.sin(clock.now * (8 + v * 8) + d.a)) * 0.02 * Math.min(1, v * 2);
          if (f < nd) {
            nd = f;
            near = d.o;
          }
          if (t < r * 0.8) {
            d.in = 1;
            d.a = Math.atan2(o.z - P[1], o.x - P[0]);
            sound.splash();
            sound.tone(randomBetween(900, 700), 1000, 0.09, 'square', 0.04);
            emitParticles('drop', vec3(o.x, 0.1, o.z), 5, {
              z: 0.07,
              g: 3,
            });
            pet.delight = 0.6;
            sec = -1;
          }
        }
        if (near) {
          pet.look = near.position;
        }
        const w = D.filter((d) => d.in).length;
        const ss1 = Math.ceil(tm);
        if (ss1 !== sec) {
          sec = ss1;
          setGameMessage(w + ' of ' + n + ' ducklings home · ' + Math.max(0, ss1) + ' seconds left');
        }
        if (w === n) {
          dead = true;
          setTimeout(
            () =>
              session.openGame === 'herd' &&
              winGame(
                'herd',
                'All ' + n + ' ducklings home with ' + Math.max(0, Math.ceil(tm)) + ' seconds to spare!',
              ),
            700,
          );
        } else if (tm <= 0) {
          dead = true;
          setTimeout(
            () =>
              session.openGame === 'herd' &&
              loseGame('herd', w + ' of ' + n + ' made it. The rest are still exploring.'),
            500,
          );
        }
        yield seconds(0);
      }
      pet.forcedSpeed = 0;
      holdPose(pet, 'sit', 0, camera3d.position);
      for (;;) {
        yield seconds(60);
      }
    })(),
    () => {
      pet.forcedSpeed = 0;
    },
  );
  s.key = 'gm';
  s.stage = true;
  puzzle.state = {
    D,
    P,
    cam: [2.7, 5.7, 2.75],
    tap: (v) => {
      goal = [clamp(v.x, -2.7, 2.7), clamp(v.z, -1.75, 2.25)];
      emitParticles('star', vec3(goal[0], 0.08, goal[1]), 1);
    },
    end() {
      dead = true;
      restoreFog();
      scene.remove(G);
      disposeModel(G);
      if (scripts.includes(s)) {
        finishScript(s);
      }
    },
  };
}
