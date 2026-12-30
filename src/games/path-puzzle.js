import { sound } from '../audio/sound-effects.js';
import { pick, vec3 } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { loseGame, setGameBody, setGameMessage, winGame } from './arcade.js';
import { clearForGame, createPads, hopToPad, moveOthersAside, restoreFog } from './brain-teasers.js';
import { freeCell } from '../house/pathfinding.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../scripting/script-runner.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';

export function pathPuzzle(l) {
  const c = l < 3 ? 3 : 4;
  const r = 4;
  const K = createPads(c, r, '#8f9a78');
  const len = Math.min(c * r - 1, 4 + l);
  const rev = l >= 5 && chance(0.6);
  const pet = session.selectedPet;
  let seq;
  for (;;) {
    seq = [(Math.random() * c * r) | 0];
    while (seq.length < len) {
      const x = seq[seq.length - 1] % c;
      const y = (seq[seq.length - 1] / c) | 0;
      const o = [];
      for (let a = -1; a < 2; a++) {
        for (let b = -1; b < 2; b++) {
          const X = x + a;
          const Y = y + b;
          const j = X + Y * c;
          if ((a || b) && X >= 0 && Y >= 0 && X < c && Y < r && !seq.includes(j)) {
            o.push(j);
          }
        }
      }
      if (!o.length) {
        break;
      }
      seq.push(pick(o));
    }
    if (seq.length === len) {
      break;
    }
  }
  const want = rev ? [...seq].reverse() : seq;
  let at = 0;
  let lives = 3;
  let show = true;
  let over = false;
  const Q = [];
  const col = (i, k) => {
    const m = K.m[i].material;
    m.color.set(k === 1 ? '#ffd873' : k === 2 ? '#7fc07a' : k === 3 ? '#d9695a' : '#a9b094');
    m.emissive.set(k === 1 ? '#d98a1c' : k === 2 ? '#2f6b35' : k === 3 ? '#7a2318' : '#000000');
  };
  const clear = () => K.m.forEach((_, i) => col(i, 0));
  clear();
  clearForGame();
  moveOthersAside(pet);
  for (const s of [...scripts]) {
    if (s.key === 'gm') {
      finishScript(s);
    }
  }
  const s = playScript(
    [pet],
    (function* () {
      const w = freeCell(0, -1.75);
      walkTo(pet, w[0], w[1], true);
      yield untilStill(pet);
      for (;;) {
        show = true;
        Q.length = 0;
        at = 0;
        clear();
        holdPose(pet, 'sit', 0, vec3(0, 0, 1));
        setGameMessage('Watch the trail…');
        yield seconds(0.8);
        for (let i = 0; i < len; i++) {
          col(seq[i], 1);
          sound.tone(330 * 2 ** (i / 12), 330 * 2 ** (i / 12), 0.2, 'triangle', 0.14);
          pet.look = vec3(K.at[seq[i]][0], 0, K.at[seq[i]][1]);
          yield Math.max(0.34, 0.7 - l * 0.03);
          col(seq[i], 0);
          yield seconds(0.1);
        }
        show = false;
        setGameMessage(
          rev
            ? 'Now lead the way back: walk the trail in reverse, last stone first!'
            : 'Now lead the way! ' + len + ' stones, in order.',
        );
        let ok = true;
        while (ok) {
          while (!Q.length) {
            yield seconds(0);
          }
          const i = Q.shift();
          yield* hopToPad(pet, K, i);
          if (i === want[at]) {
            col(i, 2);
            sound.tone(330 * 2 ** (at / 12), 330 * 2 ** (at / 12), 0.2, 'triangle', 0.16);
            at++;
            setGameMessage(at + ' of ' + len + ' stones.');
            if (at === len) {
              over = true;
              pet.delight = 1;
              emitParticles('star', pet.headPos(), 8);
              setTimeout(
                () => session.openGame === 'path' && winGame('path', 'The whole trail, nose first!'),
                800,
              );
              for (;;) {
                yield seconds(60);
              }
            }
          } else {
            col(i, 3);
            lives--;
            pet.headTiltTimer = 1.2;
            pet.headTiltAngle = 0.35;
            sound.tone(200, 140, 0.25, 'triangle', 0.14);
            yield seconds(0.7);
            ok = false;
            if (!lives) {
              over = true;
              setTimeout(
                () =>
                  session.openGame === 'path' &&
                  loseGame('path', 'The scent went cold. The next trail will be new.'),
                300,
              );
              for (;;) {
                yield seconds(60);
              }
            }
            setGameMessage('Not that one. ' + lives + (lives === 1 ? ' try' : ' tries') + ' left.');
            yield seconds(1.1);
            pet.free = false;
            pet.pos.y = 0;
            walkTo(pet, w[0], w[1], true);
            yield untilStill(pet);
          }
        }
      }
    })(),
    () => {
      pet.free = false;
      pet.pos.y = 0;
    },
  );
  s.key = 'gm';
  s.stage = true;
  setGameBody();
  puzzle.state = {
    cam: [2.9, 5.7, c * 0.56 + 0.25],
    K,
    want,
    ready: () => !show,
    tap: (v) => {
      const i = K.hit(v);
      if (i >= 0 && !show && !over && Q.length < 2) {
        Q.push(i);
        sound.pop();
      }
    },
    end() {
      over = true;
      restoreFog();
      K.end();
      if (scripts.includes(s)) {
        finishScript(s);
      }
    },
  };
}
