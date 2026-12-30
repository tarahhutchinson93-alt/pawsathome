import { MANNERS_CUES } from './park-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { pick } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, toyMesh } from '../../pets/behavior/furniture-use.js';
import { directionTo } from '../../pets/social/meetings.js';
import {
  changeBond,
  cuddleUp,
  distanceBetween,
  gatherCrew,
  playBowTo,
  releaseCrew,
} from '../../pets/social/park-regulars.js';
import { bondKey, midpoint, noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* read the dog in front of you */
function* meetTheRegulars(pet) {
  const C = gatherCrew(pet, 4);
  if (!C.length) {
    say('Nobody here to meet right now.');
    yield seconds(1);
    return;
  }
  const Q = [...MANNERS_CUES].sort(() => Math.random() - 0.5).slice(0, 4);
  const OP = ['Play!', 'Go slow', 'Walk on'];
  if (new Set(Q.map((q) => q[1])).size < 2) {
    Q[0] = MANNERS_CUES.find((c) => c[1] !== Q[0][1]);
  }
  let ok = 0;
  let stk = null;
  const drop = () => {
    if (stk) {
      scene.remove(stk);
      stk = null;
    }
  };
  try {
    C.forEach((c, i) => {
      const q = freeCell([-3.4, -0.6, 2.4, 5][i], [-0.9, -1.3, -0.9, 0.2][i]);
      walkTo(c.q, q[0], q[1]);
    });
    say('Read the other dog first, then choose what ' + pet.data.name + ' should do.');
    yield untilStill(...C.map((c) => c.q));
    for (const [r, cu] of Q.entries()) {
      const g = C[r % C.length].q;
      const k = pet.pos.x < g.pos.x ? -1 : 1;
      const s = freeCell(g.pos.x + k * 1.75, g.pos.z + 0.45);
      C.forEach((c) => {
        if (c.q !== g) {
          holdPose(c.q, pick(['sit', 'lie', 'stand']));
        }
      });
      walkTo(pet, s[0], s[1], true);
      yield untilStill(pet);
      holdPose(pet, 'stand', angleTo(pet, g.pos), g.headPos());
      const m = cu[0];
      const ty = angleTo(g, pet.pos);
      g.wag = 0.2;
      if (m === 'guard') {
        stk = toyMesh('stick');
        scene.add(stk);
        holdPose(g, 'chin', ty, pet.headPos());
        stk.position.set(
          g.pos.x + Math.sin(ty) * noseReach(g) * 0.8,
          0.04,
          g.pos.z + Math.cos(ty) * noseReach(g) * 0.8,
        );
      }
      const pose = () => {
        if (m === 'bow') {
          holdPose(g, 'bow', ty, pet.headPos());
          g.wiggleTimer = 0.8;
          g.wag = 1;
        } else if (m === 'spin') {
          holdPose(g, 'stand', ty, pet.headPos());
          if (!(g.spinT > 0)) {
            g.spinT = 1;
          }
          g.hop(0.12);
          g.wag = 1;
        } else if (m === 'tuck') {
          holdPose(g, 'crouch', ty + 1.3, null);
          g.fear = 0.8;
          g.wag = 0;
        } else if (m === 'side') {
          holdPose(g, 'sit', ty + 0.9, null);
          g.yawn();
          g.wag = 0.1;
        } else if (m === 'stiff') {
          holdPose(g, 'stand', ty, pet.headPos());
          g.wag = 0;
          g.tw = 0.05;
        }
      };
      pose();
      const tk = m === 'bow' || m === 'spin' || m === 'side' ? 1 : 0;
      let ch = null;
      session.gameButtons = OP.map((n, i) => [
        n,
        () => {
          ch = i;
        },
      ]);
      drawTray();
      say(cu[2].replace('{n}', g.data.name) + ' What now?');
      for (let t = 0, a = 0; ch == null && t < 30; t += clock.frameSeconds) {
        if (tk && (a += clock.frameSeconds) > 1.9) {
          a = 0;
          pose();
        }
        yield seconds(0);
      }
      session.gameButtons = null;
      drawTray();
      if (ch == null) {
        ch = 2;
      }
      const good = ch === cu[1];
      if (good) {
        ok++;
        sound.coin();
      }
      g.fear = good ? 0.1 : g.fear;
      if (good && ch === 0) {
        playBowTo(pet, g);
        yield seconds(0.7);
        playBowTo(g, pet);
        yield seconds(0.4);
        cuddleUp(pet, g, 0.1, 0.5);
        yield seconds(0.5);
        for (const q of [pet, g]) {
          holdPose(q, 'reach');
          q.open(0.4);
        }
        yield seconds(0.7);
        holdPose(pet, 'bow');
        holdPose(g, 'bow');
        yield seconds(0.5);
      } else if (good && ch === 1) {
        const e = freeCell(g.pos.x + k * (noseReach(pet) + noseReach(g) + 0.3), g.pos.z + 0.6);
        walkTo(pet, e[0], e[1], false, 'sniff');
        yield untilStill(pet);
        holdPose(pet, 'sit', angleTo(pet, g.pos) + 1.2, null);
        yield seconds(0.9);
        holdPose(g, 'stand', angleTo(g, pet.pos), pet.headPos());
        yield seconds(0.5);
        const z1 = directionTo(g, pet);
        const d = distanceBetween(pet, g) - noseReach(g) - 0.12;
        g.nudge(g.pos.x + z1[0] * d * 0.6, g.pos.z + z1[1] * d * 0.6, 0.7);
        holdPose(g, 'sniff');
        g.wag = 0.6;
        emitParticles('heart', g.headPos(), 3);
        yield seconds(1.2);
      } else if (good) {
        holdPose(pet, 'stand', angleTo(pet, g.pos) + 2, null);
        yield seconds(0.5);
        const e = freeCell(pet.pos.x + k * 0.9, pet.pos.z + 0.5);
        walkTo(pet, e[0], e[1], false, 'sniff');
        yield untilStill(pet);
        holdPose(pet, 'sniff');
        yield seconds(0.6);
        g.wag = 0.5;
        holdPose(g, m === 'guard' ? 'gnaw' : 'sit', null, null);
        yield seconds(0.5);
      } else {
        if (ch === 0) {
          playBowTo(pet, g);
          yield seconds(0.7);
          holdPose(
            g,
            m === 'tuck' || m === 'side' ? 'crouch' : 'stand',
            angleTo(g, pet.pos) + (m === 'tuck' ? 2.4 : 0),
            m === 'tuck' ? null : pet.headPos(),
          );
          g.open(0.3);
          if (m === 'stiff' || m === 'guard') {
            sound.tone(130, 95, 0.5, 'sawtooth', 0.06);
          }
        } else if (ch === 1) {
          holdPose(pet, 'sit', angleTo(pet, g.pos), g.headPos());
        } else {
          holdPose(pet, 'stand', angleTo(pet, g.pos) + 2.4, null);
        }
        yield seconds(0.9);
        pet.headTiltTimer = 1.1;
        pet.headTiltAngle = 0.35;
        emitParticles('q', midpoint(pet, g), 2);
        holdPose(pet, 'sit', angleTo(pet, g.pos));
        yield seconds(0.5);
      }
      say((good ? 'Good read! ' : 'Not quite. ') + cu[3]);
      savedGame.bond[bondKey(pet, g)] = changeBond(pet, g) + (good ? 0.8 : 0.1);
      yield seconds(3.1);
      g.fear = 0;
      drop();
    }
    earnCoins(1 + ok, 'manners', REWARDS.meetTheRegulars.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 0.7;
    changeNeed(pet, 'joy', 6 + ok * 2);
    pet.data.tru = Math.min(100, pet.data.tru + ok * 0.5);
    if (ok === 4) {
      sound.yay();
    }
    say(
      ok === 4
        ? 'Four out of four. You speak fluent dog.'
        : ok + ' of 4 read right. The regulars like ' + pet.data.name + ' already.',
    );
    saveGame();
    yield seconds(2.4);
  } finally {
    session.gameButtons = null;
    drawTray();
    drop();
    C.forEach((c) => {
      c.q.fear = 0;
    });
    releaseCrew(C);
  }
}
