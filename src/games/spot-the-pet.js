import { sound } from '../audio/sound-effects.js';
import { clamp, randomBetween, vec3 } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { loseGame, setGameBody, setGameMessage, winGame } from './arcade.js';
import { blocked, freeCell, walkableBounds } from '../house/pathfinding.js';
import { angleTo, dropToy, mouthAt, toyMesh } from '../pets/behavior/furniture-use.js';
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

export function spotThePet(l) {
  const pet = session.selectedPet;
  const b = walkableBounds();
  let tries = Math.max(5, 9 - ((l / 2) | 0));
  let busy = false;
  let dead = false;
  let q;
  for (let i = 0; i < 60; i++) {
    q = [randomBetween(b.x1 - 0.4, b.x0 + 0.4), randomBetween(b.z1 - 0.2, b.z0 + 0.4)];
    if (!blocked(...q) && Math.hypot(q[0] - pet.pos.x, q[1] - pet.pos.z) > 1.3) {
      break;
    }
  }
  for (const s of [...scripts]) {
    if (s.key === 'gm') {
      finishScript(s);
    }
  }
  props.bowls.visible = false;
  let goal = null;
  setGameBody();
  setGameMessage(
    'Something is hidden here. Tap the floor to send ' + pet.data.name + '. ' + tries + ' tries.',
  );
  const s = playScript(
    [pet],
    (function* () {
      for (;;) {
        while (!goal) {
          yield seconds(0);
        }
        const g = goal;
        walkTo(pet, g[0], g[1], true);
        yield untilStill(pet);
        holdPose(pet, 'sniff');
        yield seconds(0.9);
        const d = Math.hypot(pet.pos.x - q[0], pet.pos.z - q[1]);
        const h = pet.headPos();
        tries--;
        if (d < 0.62) {
          holdPose(
            pet,
            'dig',
            angleTo(pet, {
              x: q[0],
              z: q[1],
            }),
          );
          for (let i = 0; i < 7; i++) {
            emitParticles('star', vec3(q[0], 0.15, q[1]), 1);
            sound.tone(randomBetween(200, 150), 90, 0.05, 'triangle', 0.06);
            yield seconds(0.2);
          }
          pet.toy = toyMesh('bone');
          const o = pet.toy;
          holdPose(pet, 'sit', 0, camera3d.position);
          dead = true;
          setTimeout(
            () =>
              session.openGame === 'seek' &&
              winGame('seek', 'Found it with ' + tries + (tries === 1 ? ' try' : ' tries') + ' to spare!'),
            1300,
          );
          for (let t = 0; t < 1.2; t += clock.frameSeconds) {
            o.position.copy(mouthAt(pet));
            yield seconds(0);
          }
          for (;;) {
            yield seconds(60);
          }
        }
        const w =
          d < 1.1
            ? ['Boiling hot!', 'yay']
            : d < 1.9
              ? ['Getting hot!', 'yay']
              : d < 3
                ? ['Warm.', '']
                : d < 4.4
                  ? ['Cold.', '']
                  : ['Freezing!', 'oops'];
        if (d < 1.1) {
          pet.delight = 1;
          pet.wag = 1;
          pet.hop(0.2);
          pet.open();
          sound.voice(pet);
          emitParticles('heart', h, 3);
        } else if (d < 1.9) {
          pet.wag = 1;
          pet.delight = 0.6;
          holdPose(pet, 'bow');
        } else if (d < 3) {
          holdPose(pet, 'snoop');
          pet.headTiltTimer = 0.8;
          pet.headTiltAngle = 0.25;
        } else {
          holdPose(pet, 'sit', null, camera3d.position);
          pet.shake2 = 0.5;
          emitParticles('q', h, 1);
        }
        setGameMessage(w[0] + ' ' + tries + (tries === 1 ? ' try' : ' tries') + ' left.');
        if (tries < 1) {
          dead = true;
          setTimeout(
            () =>
              session.openGame === 'seek' &&
              loseGame(
                'seek',
                'Out of tries. It was hidden ' + (q[0] < pet.pos.x ? 'to the left' : 'to the right') + '.',
              ),
            900,
          );
          for (;;) {
            yield seconds(60);
          }
        }
        yield seconds(0.5);
        goal = null;
        busy = false;
      }
    })(),
    () => dropToy(pet),
  );
  s.key = 'gm';
  s.stage = true;
  puzzle.state = {
    tap: (v) => {
      if (busy || dead) {
        return;
      }
      const c = freeCell(clamp(v.x, b.x0, b.x1), clamp(v.z, b.z0, b.z1));
      busy = true;
      goal = c;
      sound.pop();
      emitParticles('star', vec3(c[0], 0.1, c[1]), 2);
    },
    end() {
      dead = true;
      if (scripts.includes(s)) {
        finishScript(s);
      }
    },
  };
}
