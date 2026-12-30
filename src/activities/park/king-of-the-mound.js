import { sound } from '../../audio/sound-effects.js';
import { clamp, lerp, randomBetween, smoothstep } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { PARK_MARKINGS } from '../../outings/park.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import {
  changeBond,
  climbMound,
  gatherCrew,
  leaveMound,
  releaseCrew,
} from '../../pets/social/park-regulars.js';
import { bondKey, midpoint } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* king of the hill */
function* kingOfTheMound(pet) {
  const C = gatherCrew(pet, 3);
  const lv = (savedGame.kh = savedGame.kh | 0);
  const SD = [
    [-1.55, 0.15, 'Left'],
    [0, -1.42, 'Back'],
    [1.55, 0.15, 'Right'],
  ];
  const home1 = SD.map((s) =>
    freeCell(PARK_MARKINGS.x + s[0] * 1.55, clamp(PARK_MARKINGS.z + s[1] * 1.0 + 0.05, -0.75, 2.4)),
  );
  let ok = 0;
  let ch = null;
  if (!C.length) {
    say('Nobody around to play king of the hill with.');
    yield seconds(1);
    return;
  }
  try {
    yield* climbMound(pet);
    holdPose(pet, 'stand', 0, null);
    setStatus(pet, 'king of the hill');
    C.forEach((c, i) => {
      walkTo(c.q, ...home1[i], true);
      setStatus(c.q, 'plotting something');
    });
    yield untilStill(...C.map((c) => c.q));
    C.forEach((c) => holdPose(c.q, 'crouch', angleTo(c.q, PARK_MARKINGS), PARK_MARKINGS));
    say(pet.data.name + ' has the hill. Turn to face whoever makes a move!');
    yield seconds(1.8);
    session.gameButtons = SD.slice(0, C.length).map((s, i) => [
      s[2],
      () => {
        ch = i;
      },
    ]);
    drawTray();
    const N = 7;
    for (let r = 0; r < N; r++) {
      const i = (Math.random() * C.length) | 0;
      const other = C[i].q;
      ch = null;
      for (const c of C) {
        holdPose(c.q, 'crouch', angleTo(c.q, PARK_MARKINGS), PARK_MARKINGS);
      }
      holdPose(pet, 'stand', null, null);
      yield randomBetween(1, 0.45);
      /* sometimes one feints */
      if (C.length > 1 && lv > 1 && chance(0.35)) {
        const f = C[(i + 1) % C.length].q;
        f.hop(0.12);
        f.wiggleTimer = 0.8;
        yield seconds(0.3);
      }
      other.wiggleTimer = 1;
      holdPose(other, 'bow', angleTo(other, PARK_MARKINGS), PARK_MARKINGS);
      other.open(0.3);
      sound.voice(other);
      const T = Math.max(0.75, 1.7 - lv * 0.09 - r * 0.05);
      const h = home1[i];
      let good = 0;
      for (let t = 0; t < T; t += clock.frameSeconds) {
        const k = smoothstep(0.25, 1, t / T);
        if (t / T > 0.25) {
          other.activity = 'do';
          other.pose = 'stand';
          other.wantYaw = angleTo(other, PARK_MARKINGS);
          const e = k * 0.33;
          other.pos.x = lerp(h[0], PARK_MARKINGS.x, e);
          other.pos.z = lerp(h[1], PARK_MARKINGS.z, e);
          other.v = 0.9;
        }
        if (ch != null) {
          good = ch === i;
          pet.wantYaw = angleTo(pet, {
            x: home1[ch][0],
            z: home1[ch][1],
          });
          break;
        }
        yield seconds(0);
      }
      other.v = 0;
      yield seconds(0.25);
      if (good) {
        ok++;
        holdPose(pet, 'bow', angleTo(pet, other.pos), other.headPos());
        pet.open(0.35);
        sound.voice(pet);
        pet.wiggleTimer = 0.7;
        yield seconds(0.35);
        other.hop(0.14);
        emitParticles('star', midpoint(pet, other, 0.6), 3);
        sound.coin();
        holdPose(other, 'lie', null, pet.headPos());
        yield seconds(0.4);
        other.sideRollAngle = 1.45;
        yield seconds(0.8);
        other.sideRollAngle = 0;
        walkTo(other, ...h);
        if (r === 2) {
          say('Not today, ' + other.data.name + '!');
        }
      } else {
        holdPose(pet, 'stand', null, other.headPos());
        holdPose(other, 'snoop', angleTo(other, pet.pos), pet.headPos());
        pet.hop(0.12);
        pet.headTiltTimer = 1;
        pet.headTiltAngle = 0.4;
        sound.tone(240, 160, 0.16, 'triangle', 0.12);
        emitParticles('q', pet.headPos(), 1, {
          z: 0.2,
        });
        say(other.data.name + ' got a paw on the hill. ' + (ch == null ? 'Too slow!' : 'Wrong way!'));
        yield seconds(0.9);
        walkTo(other, ...h);
      }
      yield () => other.activity !== 'walk' && !(other.sideRollAngle > 0);
    }
    session.gameButtons = null;
    drawTray();
    earnCoins(Math.max(1, Math.ceil(ok * 0.7)), 'king');
    if (ok > 5) {
      savedGame.kh = Math.min(10, lv + 1);
      sound.yay();
    }
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 0.9;
    C.forEach((c) => {
      holdPose(c.q, 'sit', angleTo(c.q, PARK_MARKINGS), pet.headPos());
      savedGame.bond[bondKey(pet, c.q)] = changeBond(pet, c.q) + 0.35;
    });
    changeNeed(pet, 'joy', 7 + ok);
    say(
      ok > 5
        ? 'Long live ' + pet.data.name + '! Held off ' + ok + ' of ' + N + '.'
        : 'Held off ' + ok + ' of ' + N + '. The hill is a democracy now.',
    );
    saveGame();
    yield seconds(2);
    yield* leaveMound(pet);
  } finally {
    session.gameButtons = null;
    drawTray();
    releaseCrew(C);
  }
}
