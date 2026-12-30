import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { strollTo } from '../../creatures/animal-behavior.js';
import { ducklingModel } from '../../creatures/small-wildlife.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { noseReach } from '../../pets/social/together.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* ducklings: find all five, then lead the parade to the pond */
function* walkDucklings(pet) {
  const O = OUTINGS.farm;
  const P0 = [
    [-9.6, 1.9],
    [-5.9, -1.6],
    [-1.2, 2.2],
    [3.4, 2.1],
    [6.1, 0.2],
  ];
  const D = P0.map(([x, z], i) => {
    const o = ducklingModel();
    o.position.set(x, 0, z);
    o.rotation.y = randomBetween(6);
    scene.add(o);
    const c = {
      k: 'dl',
      o,
      x,
      z,
      own: 1,
      t: 0,
    };
    O.crit.push(c);
    return c;
  });
  const tr = [];
  const F = [];
  setStatus(pet, 'rounding up ducklings');
  const step = function* (until) {
    while (!until()) {
      tr.unshift([pet.pos.x, pet.pos.z]);
      if (tr.length > 1 && Math.hypot(tr[0][0] - tr[1][0], tr[0][1] - tr[1][1]) < 0.03) {
        tr.shift();
      }
      if (tr.length > 220) {
        tr.pop();
      }
      F.forEach((c, i) => {
        const q = tr[Math.min(tr.length - 1, Math.round((i + 1) * 7 + 6))];
        if (q) {
          strollTo(c, clock.frameSeconds, 2.4, q[0], q[1]);
        }
        c.o.position.y = Math.abs(Math.sin(clock.now * 11 + i)) * 0.025;
      });
      for (const c of D) {
        if (!F.includes(c)) {
          c.o.rotation.y += Math.sin(clock.now * 2 + c.x) * clock.frameSeconds * 0.8;
        }
      }
      yield seconds(0);
    }
  };
  try {
    say('Five ducklings wandered off. Let’s fetch them, one at a time.');
    const go = [...D].sort((a, b) => Math.abs(a.x - pet.pos.x) - Math.abs(b.x - pet.pos.x));
    go.sort((a, b) => a.x - b.x);
    if (pet.pos.x > 1) {
      go.reverse();
    }
    for (const [i, c] of go.entries()) {
      let ch = false;
      session.gameButtons = [
        [
          i ? 'Fetch the next one' : 'Fetch the first one',
          () => {
            ch = true;
          },
        ],
      ];
      drawTray();
      const t0 = clock.now;
      yield* step(() => ch || clock.now - t0 > 25);
      session.gameButtons = null;
      drawTray();
      const s = Math.sign(pet.pos.x - c.x) || 1;
      const q = freeCell(c.x + s * (0.34 + noseReach(pet) * 0.4), c.z);
      walkTo(pet, q[0], q[1], !F.length);
      yield* step(() => pet.activity !== 'walk');
      holdPose(pet, 'sniff', angleTo(pet, c.o.position), c.o.position);
      let t = 0;
      yield* step(() => (t += clock.frameSeconds) > 0.7);
      emitParticles('heart', c.o.position.clone().add(vec3(0, 0.35, 0)), 2, {
        z: 0.12,
      });
      sound.tone(1500 + i * 120, 1900 + i * 120, 0.07, 'sine', 0.06);
      F.push(c);
      say(
        [
          'One little duckling falls in line.',
          'Two! They think ' + pet.data.name + ' is their mother.',
          'Three in a row.',
          'Four. Just one more somewhere.',
          'All five! What a parade.',
        ][i],
      );
    }
    walkTo(pet, 7.75, 1.25, false);
    setStatus(pet, 'leading a duckling parade');
    yield* step(() => pet.activity !== 'walk');
    holdPose(
      pet,
      'sit',
      angleTo(pet, {
        x: 9.2,
        z: 0.35,
      }),
      vec3(9.2, 0.2, 0.35),
    );
    let t = 0;
    yield* step(() => (t += clock.frameSeconds) > 1);
    for (let u = 0; u < 4.2; u += clock.frameSeconds) {
      D.forEach((c, i) => {
        const k = F.indexOf(c);
        if (u > k * 0.45) {
          strollTo(c, clock.frameSeconds, 1.1, 8.7 + (k % 3) * 0.42, 0.2 + (k % 2) * 0.3);
          const w = Math.hypot((c.o.position.x - 9.2) / 1.1, (c.o.position.z - 0.35) / 0.6) < 1;
          if (w && !c.sp) {
            c.sp = 1;
            sound.splash();
            emitParticles('drop', c.o.position.clone().add(vec3(0, 0.1, 0)), 4, {
              z: 0.06,
              g: 3,
            });
          }
          c.o.position.y = w ? -0.03 : 0;
        }
      });
      yield seconds(0);
    }
    earnCoins(REWARDS.walkDucklings.coins, 'dlings', REWARDS.walkDucklings.cooldownSeconds);
    changeNeed(pet, 'joy', 18);
    pet.wag = 1;
    pet.delight = 0.8;
    holdPose(
      pet,
      'sit',
      angleTo(pet, {
        x: 9.2,
        z: 0.35,
      }),
      camera3d.position,
    );
    say('Everyone’s home. The mother duck nods at ' + pet.data.name + ', very seriously.');
    yield seconds(2.6);
  } finally {
    session.gameButtons = null;
    drawTray();
    for (const c of D) {
      scene.remove(c.o);
      const i = O.crit.indexOf(c);
      if (i >= 0) {
        O.crit.splice(i, 1);
      }
    }
  }
}
