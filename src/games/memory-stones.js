import { sound } from '../audio/sound-effects.js';
import { vec3 } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { GRID_DIRECTIONS, setGameBody, setGameMessage, shuffle, winGame } from './arcade.js';
import {
  buttonBar,
  clearForGame,
  createPads,
  hintButton,
  hopToPad,
  moveOthersAside,
  restoreFog,
} from './brain-teasers.js';
import { finishScript, playScript, scripts } from '../scripting/script-runner.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';

export function memoryStones(l) {
  const c = l < 2 ? 3 : 4;
  const r = l < 2 ? 3 : l < 6 ? 3 : 4;
  const N = c * r;
  const on = Array(N).fill(1);
  const nb = (i) => {
    const x = i % c;
    const y = (i / c) | 0;
    const o = [i];
    for (const [a, b] of GRID_DIRECTIONS) {
      const X = x + a;
      const Y = y + b;
      if (X >= 0 && Y >= 0 && X < c && Y < r) {
        o.push(X + Y * c);
      }
    }
    return o;
  };
  const flip = (i) => {
    for (const j of nb(i)) {
      on[j] ^= 1;
    }
  };
  const K = createPads(c, r, '#9a8f80');
  const k = Math.min(N - 2, 3 + l);
  const best = () => {
    let b = null;
    for (let m = 0; m < 1 << c; m++) {
      const s = [...on];
      const q = [];
      const pr = (i) => {
        q.push(i);
        for (const j of nb(i)) {
          s[j] ^= 1;
        }
      };
      for (let x = 0; x < c; x++) {
        if ((m >> x) & 1) {
          pr(x);
        }
      }
      for (let i = c; i < N; i++) {
        if (!s[i - c]) {
          pr(i);
        }
      }
      if (s.every((v) => v) && (!b || q.length < b.length)) {
        b = q;
      }
    }
    return b;
  };
  for (let t = 0; t < 40; t++) {
    on.fill(1);
    for (const i of shuffle([...Array(N).keys()]).slice(0, k)) {
      flip(i);
    }
    const b = best();
    if (b && b.length >= Math.min(k, l < 2 ? 4 : 6) - 1) {
      break;
    }
  }
  if (on.every((v) => v)) {
    flip(N >> 1);
  }
  const par = best().length;
  let mv = 0;
  let over = false;
  let hi = -1;
  const pet = session.selectedPet;
  const Q = [];
  const draw = () =>
    K.m.forEach((m, i) => {
      m.material.color.set(on[i] ? '#ffd873' : '#8b98a5');
      m.material.emissive.set(on[i] ? '#d98a1c' : hi === i ? '#c9581c' : '#000000');
    });
  draw();
  clearForGame();
  moveOthersAside(pet);
  const msg = () =>
    setGameMessage(
      on.filter((v) => v).length +
        ' of ' +
        N +
        ' glowing · ' +
        mv +
        (mv === 1 ? ' hop' : ' hops') +
        '. It can be done in ' +
        par +
        '.',
    );
  setGameMessage(
    'Tap a stone and ' +
      pet.data.name +
      ' hops on. It flips that stone and the ones beside it. Make all ' +
      N +
      ' glow. It can be done in ' +
      par +
      '.',
  );
  for (const s of [...scripts]) {
    if (s.key === 'gm') {
      finishScript(s);
    }
  }
  const s = playScript(
    [pet],
    (function* () {
      for (;;) {
        while (!Q.length) {
          yield seconds(0);
        }
        const i = Q.shift();
        yield* hopToPad(pet, K, i);
        if (hi === i) {
          hi = -1;
        }
        flip(i);
        mv++;
        sound.tone(on[i] ? 520 : 340, on[i] ? 700 : 300, 0.14, 'triangle', 0.16);
        draw();
        msg();
        if (on.every((v) => v)) {
          over = true;
          pet.delight = 1;
          for (let j = 0; j < N; j++) {
            emitParticles('star', vec3(K.at[j][0], 0.2, K.at[j][1]), 1);
          }
          setTimeout(
            () =>
              session.openGame === 'stones' &&
              winGame(
                'stones',
                mv <= par
                  ? 'Every stone glowing, in the fewest hops possible!'
                  : 'Every stone is glowing, in ' + mv + ' hops.',
                mv <= par ? 10 : 0,
              ),
            900,
          );
          for (;;) {
            yield seconds(60);
          }
        }
        yield seconds(0.1);
      }
    })(),
    () => {
      pet.free = false;
      pet.pos.y = 0;
    },
  );
  s.key = 'gm';
  s.stage = true;
  setGameBody(
    buttonBar(
      hintButton(() => {
        if (over || Q.length) {
          return false;
        }
        const b = best();
        if (!b.length) {
          return false;
        }
        hi = b[0];
        draw();
        setGameMessage('Try the stone with the orange glow.');
      }),
    ),
  );
  puzzle.state = {
    cam: [2.9, 5.7, c * 0.56 + 0.25],
    K,
    best,
    tap: (v) => {
      const i = K.hit(v);
      if (i >= 0 && !over && Q.length < 3) {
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
