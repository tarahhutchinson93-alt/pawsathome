import { coinText } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, pick, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { changeBond, releaseCrew } from '../../pets/social/park-regulars.js';
import { bondKey } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* anywhere at all: copy me */
function* copyTheLeader(pet) {
  const C = gatherFamily(pet, 5);
  const all = [pet, ...C.map((c) => c.q)];
  const B = walkableBounds();
  const lv = savedGame.ld | 0;
  if (!C.length) {
    say('You need at least one other pet for this. ' + pet.data.name + ' would be leading nobody.');
    yield seconds(1.6);
    return;
  }
  const MV = [
    ['Sit', 'sit'],
    ['Down', 'lie'],
    ['Spin', 'spin'],
    ['Hop', 'hop'],
    ['Bow', 'bow'],
  ];
  const act = (other, k) => {
    if (k === 'spin') {
      holdPose(other, 'stand');
      other.spinT = 1;
    } else if (k === 'hop') {
      holdPose(other, 'stand');
      other.hop(0.22);
    } else {
      holdPose(other, k === 'bow' && other.model.cat ? 'stretch' : k);
    }
  };
  let ok = 0;
  let ch = null;
  const cz = clamp(1, B.z0 + 0.6, B.z1 - 0.3);
  try {
    frameActivity(pet, () => [
      pet.pos.x,
      0.4,
      cz - 0.3,
      Math.max(3.2, (C.length - 1) * 1.05 + 1.9),
      4.4,
      0.45,
      0,
    ]);
    const c0 = clamp(pet.pos.x, B.x0 + 2.6, B.x1 - 2.6);
    {
      const s = freeCell(c0, cz + 0.6);
      walkTo(pet, s[0], s[1]);
    }
    C.forEach((c, i) => {
      const s = freeCell(c0 + (i - (C.length - 1) / 2) * 1.05, cz - 1);
      walkTo(c.q, s[0], s[1], true);
      setStatus(c.q, 'copying ' + pet.data.name);
    });
    setStatus(pet, 'leading the class');
    yield untilStill(...all);
    C.forEach((c) => holdPose(c.q, 'sit', 0, pet.headPos()));
    const seq = [];
    for (let r = 0; r < 4 + Math.min(3, lv); r++) {
      seq.push(pick(MV));
      say(
        r
          ? 'Watch again. Now ' + seq.length + ' moves!'
          : 'Watch ' + C[0].q.data.name + ', then call the same moves in order.',
      );
      yield seconds(1);
      const sh = C[0].q;
      holdPose(sh, 'stand', 0, camera3d.position);
      yield seconds(0.3);
      for (const m of seq) {
        act(sh, m[1]);
        sound.tone(420 + MV.indexOf(m) * 90, 420 + MV.indexOf(m) * 90, 0.12, 'triangle', 0.12);
        emitParticles('note', sh.headPos().add(vec3(0, 0.2, 0)), 1, {
          z: 0.14,
        });
        yield seconds(1.05);
        holdPose(sh, 'stand', 0, camera3d.position);
        yield seconds(0.3);
      }
      let bad = 0;
      let mvN = 0;
      for (const m of seq) {
        ch = null;
        showGameButtons(
          MV.map((x) => [
            x[0],
            () => {
              ch = x;
            },
          ]),
        );
        say(
          seq.length > 1
            ? 'Your turn! Move ' + ++mvN + ' of ' + seq.length + '.'
            : 'Your turn! What did you see?',
        );
        for (let t = 0; ch == null && t < 15; t += clock.frameSeconds) {
          yield seconds(0);
        }
        if (!ch) {
          bad = 1;
          break;
        }
        const k = ch;
        act(pet, k[1]);
        C.forEach((c, i) => {
          setTimeout(
            () => {
              if (c.q.script === c.s) {
                act(c.q, chance(0.12) ? pick(MV)[1] : k[1]);
              }
            },
            180 + i * 130,
          );
        });
        yield seconds(0.95);
        holdPose(pet, 'stand', 0, camera3d.position);
        if (k !== m) {
          bad = 1;
          break;
        }
        sound.coin();
      }
      hideGameButtons();
      if (bad) {
        sound.tone(260, 150, 0.2, 'triangle', 0.14);
        pet.headTiltTimer = 1.1;
        pet.headTiltAngle = 0.35;
        say('Oops, not that one! ' + C[C.length - 1].q.data.name + ' did something else entirely.');
        yield seconds(1.4);
        break;
      }
      ok++;
      emitParticles('star', pet.headPos(), 4);
      yield seconds(0.4);
    }
    hideGameButtons();
    const pay = 1 + ok * 2;
    earnCoins(pay, 'leader', REWARDS.copyTheLeader.cooldownSeconds);
    if (ok > 3) {
      savedGame.ld = Math.min(9, lv + 1);
      sound.yay();
    }
    all.forEach((other) => {
      holdPose(other, 'sit', 0, camera3d.position);
      other.delight = 0.7;
      changeNeed(other, 'joy', 7);
    });
    for (const c of C) {
      savedGame.bond[bondKey(pet, c.q)] = changeBond(pet, c.q) + 0.5;
    }
    say(
      ok +
        (ok === 1 ? ' round' : ' rounds') +
        ' copied perfectly. ' +
        coinText(pay) +
        ' for the whole class.',
    );
    saveGame();
    yield seconds(2.4);
  } finally {
    hideGameButtons();
    releaseCrew(C);
  }
}
