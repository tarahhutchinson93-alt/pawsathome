import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { strollTo } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { midpoint, noseReach } from '../../pets/social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* creep while the deer graze, freeze when a head comes up */
function* watchDeer(pet) {
  const O = OUTINGS.hike;
  const D = O.crit.filter((c) => c.k === 'deer').slice(0, 2);
  const c = D[0];
  if (!c) {
    return;
  }
  D.forEach((q) => {
    q.own = 0;
    q.flee = 0;
    q.o.position.set(q.x, 0, q.z);
  });
  walkTo(pet, -1.2, 1.1, false);
  yield untilStill(pet);
  setStatus(pet, 'meeting the deer');
  let go = false;
  let scare = 0;
  let hd = 0;
  let done = false;
  const need = -2.45;
  c.t = 99;
  session.gameButtons = [
    [
      'Creep',
      () => {
        go = !go;
        session.gameButtons[0][0] = go ? 'Freeze' : 'Creep';
        drawTray();
      },
    ],
  ];
  drawTray();
  say('Creep closer while the deer are eating. Freeze when a head comes up!');
  try {
    holdPose(pet, 'crouch', Math.PI, c.o.position);
    let sw = randomBetween(3, 2);
    while (!done) {
      sw -= clock.frameSeconds;
      if (sw < 0) {
        hd = !hd;
        sw = hd ? randomBetween(2.2, 1.3) : randomBetween(3.6, 1.8);
        if (hd) {
          emitParticles('q', c.o.position.clone().add(vec3(0, 1.3, 0.3)), 1, {
            z: 0.12,
          });
        }
      }
      D.forEach((q) => (q.up = hd ? 0.3 : 0));
      pet.activity = 'do';
      pet.pose = 'crouch';
      pet.look = c.o.position;
      pet.wantYaw = angleTo(pet, c.o.position);
      pet.forcedSpeed = go ? 0.5 : 0;
      if (go && hd) {
        scare += clock.frameSeconds;
        if (scare > 0.55) {
          scare = 0;
          go = false;
          D.forEach((q) => (q.flee = 3.2));
          pet.forcedSpeed = 0;
          say('Oh! They bounced away. Stay still and they’ll come back.');
          holdPose(pet, 'sit', Math.PI, c.o.position);
          session.gameButtons = null;
          drawTray();
          yield seconds(4.6);
          D.forEach((q) => {
            q.flee = 0;
          });
          for (let t = 0; t < 3; t += clock.frameSeconds) {
            for (const q of D) {
              strollTo(q, clock.frameSeconds, 1.4, q.x, q.z);
            }
            yield seconds(0);
          }
          const q = freeCell(pet.pos.x, Math.min(1.4, pet.pos.z + 1.1));
          walkTo(pet, q[0], q[1]);
          yield untilStill(pet);
          session.gameButtons = [
            [
              'Creep',
              () => {
                go = !go;
                session.gameButtons[0][0] = go ? 'Freeze' : 'Creep';
                drawTray();
              },
            ],
          ];
          drawTray();
          say('Here they come again. Creep… and freeze.');
        }
      } else {
        scare = Math.max(0, scare - clock.frameSeconds * 0.5);
      }
      if (pet.pos.z < need + 0.18) {
        done = true;
      }
      yield seconds(0);
    }
    pet.forcedSpeed = 0;
    session.gameButtons = null;
    drawTray();
    holdPose(pet, 'sit', Math.PI, D[1].o.position);
    say('Shh. Here comes the little one…');
    D[1].own = 1;
    for (let t = 0; t < 5; t += clock.frameSeconds) {
      if (
        strollTo(D[1], clock.frameSeconds, 0.55, pet.pos.x + 0.12, pet.pos.z - 0.62 - noseReach(pet) * 0.35)
      ) {
        break;
      }
      yield seconds(0);
    }
    holdPose(pet, 'snoop', angleTo(pet, D[1].o.position), D[1].o.position);
    yield seconds(1.2);
    emitParticles(
      'heart',
      midpoint(
        pet,
        {
          pos: D[1].o.position,
        },
        0.7,
      ),
      5,
    );
    pet.delight = 0.8;
    changeNeed(pet, 'joy', 18);
    earnCoins(REWARDS.watchDeer.coins, 'deer', REWARDS.watchDeer.cooldownSeconds);
    sound.yay();
    say('Nose to nose with a fawn. ' + pet.data.name + ' will remember this forever.');
    if (pet === session.selectedPet) {
      writeDiary(pet.data.name + ' made friends with a fawn on the mountain.');
    }
    yield seconds(3);
  } finally {
    pet.forcedSpeed = 0;
    session.gameButtons = null;
    drawTray();
    D.forEach((q) => {
      q.own = 0;
      q.up = 0;
      q.t = 2;
      q.tx = q.x;
      q.tz = q.z;
    });
  }
}
