import { DIG_FINDS } from '../activities/home/base-activities.js';
import { sound } from '../audio/sound-effects.js';
import { clamp, lerp, perFrameBlend, randomBetween } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, scene } from '../engine/renderer.js';
import { group, roundedBox, sphere } from '../engine/shapes.js';
import { loseGame, setGameBody, setGameMessage, winGame } from './arcade.js';
import { freeCell } from '../house/pathfinding.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { props } from '../state/props.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';

export function treatCatch(l) {
  const pet = session.selectedPet;
  const need = 8 + Math.min(l, 12);
  const D = [];
  let got = 0;
  let miss = 3;
  let sp = 0.6;
  let dead = false;
  let tx = 0;
  for (const s of [...scripts]) {
    if (s.key === 'gm') {
      finishScript(s);
    }
  }
  props.bowls.visible = false;
  setGameMessage('Catch ' + need + ' treats. Soap costs a heart. 3 hearts.');
  setGameBody();
  const say2 = () =>
    setGameMessage(got + ' of ' + need + ' treats · ' + miss + (miss === 1 ? ' heart' : ' hearts') + ' left');
  const s = playScript(
    [pet],
    (function* () {
      const q = freeCell(0, 0.9);
      walkTo(pet, q[0], q[1], true);
      yield untilStill(pet);
      while (!dead) {
        if ((sp -= clock.frameSeconds) < 0) {
          sp = Math.max(0.5, 1.15 - l * 0.05) * randomBetween(1.2, 0.8);
          const bad = chance(Math.min(0.34, 0.16 + l * 0.02));
          const o = bad
            ? group(
                roundedBox(0.17, 0.1, 0.12, 0.03, matte('#8fd3f2')),
                sphere(0.04, matte('#ffffff'), 0.05, 0.07, 0.02),
                sphere(0.03, matte('#ffffff'), -0.05, 0.07, -0.01),
              )
            : DIG_FINDS[0][1]();
          if (!bad) {
            o.scale.setScalar(1.15);
          }
          o.position.set(randomBetween(2.1, -2.1), 3, 0.9);
          o.traverse((m) => {
            m.castShadow = true;
          });
          scene.add(o);
          D.push([o, bad, 0]);
        }
        const dx = clamp(tx, -2.3, 2.3) - pet.pos.x;
        pet.activity = 'do';
        pet.look = null;
        if (Math.abs(dx) > 0.12) {
          pet.pose = 'stand';
          pet.fast = true;
          pet.wantYaw = dx > 0 ? 1.35 : -1.35;
          pet.forcedSpeed = clamp(Math.abs(dx) * 3.4, 0.4, 3.3);
        } else {
          pet.forcedSpeed = 0;
          pet.pose = 'stand';
          pet.wantYaw = 0;
        }
        pet.pos.z = lerp(pet.pos.z, 0.9, perFrameBlend(0.12));
        let lo = null;
        for (let i = D.length; i--;) {
          const d = D[i];
          const o = d[0];
          d[2] += clock.frameSeconds * (1.5 + l * 0.09);
          o.position.y -= d[2] * clock.frameSeconds + clock.frameSeconds * 0.75;
          o.rotation.y += clock.frameSeconds * 2;
          o.rotation.z += clock.frameSeconds * 1.4;
          if (!lo || o.position.y < lo.position.y) {
            lo = o;
          }
          const h = pet.headPos();
          if (
            Math.hypot(o.position.x - h.x, (o.position.z - h.z) * 0.4) < 0.36 &&
            o.position.y < h.y + 0.22 &&
            o.position.y > h.y - 0.35
          ) {
            scene.remove(o);
            D.splice(i, 1);
            if (d[1]) {
              miss--;
              sound.splash();
              emitParticles('drop', h, 9, {
                z: 0.09,
                g: 3,
              });
              pet.shake2 = 0.5;
              say2();
              if (miss < 1) {
                dead = true;
                setTimeout(
                  () =>
                    session.openGame === 'catch' &&
                    loseGame('catch', 'Too much soap! ' + got + ' treats caught.'),
                  500,
                );
              }
            } else {
              got++;
              sound.coin();
              pet.open(0.3);
              emitParticles('star', h, 3);
              say2();
              if (got >= need) {
                dead = true;
                setTimeout(
                  () =>
                    session.openGame === 'catch' &&
                    winGame('catch', got + ' treats! ' + pet.data.name + ' is delighted.'),
                  600,
                );
              }
            }
          } else if (o.position.y < 0.05) {
            if (!d[1]) {
              sound.tone(200, 140, 0.05, 'triangle', 0.06);
            }
            scene.remove(o);
            D.splice(i, 1);
          }
        }
        if (lo) {
          pet.look = lo.position;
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
    x: (v) => {
      tx = v;
    },
    key: (d) => {
      tx = clamp(pet.pos.x + d * 1.3, -2.3, 2.3);
    },
    end() {
      dead = true;
      for (const d of D) {
        scene.remove(d[0]);
      }
      D.length = 0;
      if (scripts.includes(s)) {
        finishScript(s);
      }
    },
  };
}
