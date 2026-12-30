import { sound } from '../audio/sound-effects.js';
import { seconds } from '../core/units.js';
import { camera3d } from '../engine/renderer.js';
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
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

export function echoGame(l) {
  const pet = session.selectedPet;
  const M = pet.model.cat
    ? [
        ['Sit', 'sit'],
        ['Paw', 'five'],
        ['Tall', 'beg'],
        ['Spin', 'spin'],
      ]
    : [
        ['Sit', 'sit'],
        ['Bow', 'bow'],
        ['Beg', 'beg'],
        ['Spin', 'spin'],
      ];
  const K = ['#e0564c', '#5fa9d8', '#f0a83a', '#6fb35a'];
  const N = [392, 494, 587, 784];
  const len = Math.min(12, 3 + l);
  const seq = [...Array(len)].map(() => (Math.random() * 4) | 0);
  let i = 0;
  let busy = true;
  let lives = 2;
  let dead = false;
  const g = createElement('div');
  g.className = 'gfour';
  const act = (k) => {
    sound.tone(N[k], N[k], 0.3, 'triangle', 0.2);
    const b = g.children[k];
    b.classList.add('lit');
    setTimeout(() => b.classList.remove('lit'), 340);
    if (M[k][1] === 'spin') {
      holdPose(pet, 'stand', 0, camera3d.position);
      pet.spinT = 1;
    } else {
      holdPose(pet, M[k][1], 0, camera3d.position);
    }
  };
  const showSeq = () => {
    busy = true;
    setGameMessage('Watch ' + pet.data.name + '…');
    let n = 0;
    const nx = () => {
      if (dead || session.openGame !== 'echo') {
        return;
      }
      if (n >= len) {
        busy = false;
        holdPose(pet, 'sit', 0, camera3d.position);
        setGameMessage('Your turn! Repeat all ' + len + ' moves.');
        return;
      }
      act(seq[n++]);
      setTimeout(nx, Math.max(560, 900 - l * 25));
    };
    setTimeout(nx, 900);
  };
  M.forEach(([n], k) => {
    const b = createElement('button', n, () => {
      if (busy || session.openGame !== 'echo') {
        return;
      }
      act(k);
      if (k === seq[i]) {
        i++;
        if (i === len) {
          busy = true;
          setTimeout(
            () =>
              session.openGame === 'echo' &&
              winGame('echo', pet.data.name + ' and you are perfectly in sync!'),
            800,
          );
        } else {
          setGameMessage(i + ' of ' + len);
        }
      } else {
        i = 0;
        lives--;
        sound.tone(200, 140, 0.25, 'sawtooth', 0.05);
        pet.headTiltTimer = 1;
        pet.headTiltAngle = 0.35;
        if (!lives) {
          busy = true;
          setTimeout(
            () =>
              session.openGame === 'echo' &&
              loseGame('echo', 'Not quite. ' + pet.data.name + ' would love another go.'),
            700,
          );
        } else {
          setGameMessage('Oops! Watch once more.');
          showSeq();
        }
      }
    });
    b.style.background = K[k];
    g.append(b);
  });
  for (const s of [...scripts]) {
    if (s.key === 'gm') {
      finishScript(s);
    }
  }
  const s = playScript(
    [pet],
    (function* () {
      const q = freeCell(0, 1.05);
      walkTo(pet, q[0], q[1], true);
      yield untilStill(pet);
      holdPose(pet, 'sit', 0, camera3d.position);
      for (;;) {
        yield seconds(60);
      }
    })(),
  );
  s.key = 'gm';
  s.stage = true;
  puzzle.state = {
    end() {
      dead = true;
      if (scripts.includes(s)) {
        finishScript(s);
      }
    },
  };
  setGameBody(g);
  showSeq();
}
