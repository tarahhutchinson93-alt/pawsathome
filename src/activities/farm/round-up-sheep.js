import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, ease, lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { animalSpeak, strollTo } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* the farm */
function* roundUpSheep(pet) {
  const O = OUTINGS.farm;
  const F = O.fl;
  const D = drive(pet.data);
  const B = D.herd > 0.6;
  let cx = 2.2;
  let cz = 0.2;
  let ok = 0;
  F.forEach((c, i) => {
    c.own = 1;
    c.tx = null;
    c.gx = ((i % 3) - 1) * 0.42;
    c.gz = ((i / 3) | 0) * 0.4 - 0.2;
    c.o.position.set(cx + c.gx + randomBetween(0.3, -0.3), 0, cz + c.gz);
  });
  animalSpeak('sheep', F[0], 2);
  if (pet.model.cat) {
    try {
      walkTo(pet, 0.2, 1.6);
      yield untilStill(pet);
      holdPose(
        pet,
        'sit',
        angleTo(pet, {
          x: cx,
          z: cz,
        }),
        vec3(cx, 0.4, cz),
      );
      say(pet.data.name + ' has decided to supervise.');
      yield seconds(2.4);
    } finally {
    }
  }
  const place1 = (dt, sp) => {
    F.forEach((c, i) => strollTo(c, dt, sp, cx + c.gx + Math.sin(clock.now * 0.9 + i) * 0.08, cz + c.gz));
  };
  const P0 = [
    [2.2, 0.2],
    [0.4, -0.2],
    [-1.6, -0.7],
    [-3.1, -1.6],
    [-3.9, -2.3],
  ];
  setStatus(pet, 'herding sheep');
  try {
    for (let r = 0; r < 4; r++) {
      const [ax, az] = P0[r];
      const [bx, bz] = P0[r + 1];
      const side = chance(0.5) ? -1 : 1;
      /* the flock strays up or down the field */
      const sx = ax - 0.3;
      const sz = clamp(az + side * 0.85, -1.9, 1.5);
      for (let t = 0; t < 1.5; t += clock.frameSeconds) {
        cx = lerp(cx, sx, ease(2, clock.frameSeconds));
        cz = lerp(cz, sz, ease(2, clock.frameSeconds));
        place1(clock.frameSeconds, 1.3);
        pet.activity = 'do';
        pet.pose = 'crouch';
        pet.look = vec3(cx, 0.3, cz);
        pet.wantYaw = angleTo(pet, {
          x: cx,
          z: cz,
        });
        const tx = clamp(cx + 1.5, -5, 5.2);
        pet.forcedSpeed = clamp((Math.hypot(tx - pet.pos.x, az - pet.pos.z) - 0.3) * 1.5, 0, 2.4);
        if (pet.forcedSpeed > 0.2) {
          pet.pose = 'stand';
          pet.wantYaw = Math.atan2(tx - pet.pos.x, az - pet.pos.z);
        }
        yield seconds(0);
      }
      pet.forcedSpeed = 0;
      holdPose(
        pet,
        'crouch',
        angleTo(pet, {
          x: cx,
          z: cz,
        }),
        vec3(cx, 0.3, cz),
      );
      const ch = yield* pickOne(
        side < 0
          ? 'They’re drifting toward the fence! Which side should ' + pet.data.name + ' run to?'
          : 'They’re wandering toward you! Which side should ' + pet.data.name + ' run to?',
        ['Fence side', 'Near side'],
      );
      const right = (ch === 0) === side < 0;
      const gz = clamp(cz + (ch === 0 ? -1.05 : 1.05), -2.4, 2.2);
      const gx = cx + 0.35;
      walkTo(pet, gx, gz, true);
      yield untilStill(pet);
      holdPose(
        pet,
        'bow',
        angleTo(pet, {
          x: cx,
          z: cz,
        }),
      );
      pet.wiggleTimer = 0.8;
      pet.open(0.2);
      if (!pet.model.cat) {
        sound.voice(pet);
      }
      yield seconds(0.3);
      if (right) {
        ok++;
        emitParticles('star', pet.headPos(), 3);
        sound.coin();
        say(
          pick([
            'That’ll do! Back in line.',
            'Lovely work. Straight ahead.',
            'Perfect. They turned like one big cloud.',
          ]),
        );
      } else {
        animalSpeak('sheep', F[1], 2);
        say('Oops, that pushed them further. ' + pet.data.name + ' runs around again.');
        walkTo(pet, cx + 0.8, cz, true);
        yield untilStill(pet);
      }
      for (let t = 0; t < (right ? 1.7 : 2.5); t += clock.frameSeconds) {
        cx = lerp(cx, bx, ease(1.7, clock.frameSeconds));
        cz = lerp(cz, bz, ease(1.7, clock.frameSeconds));
        place1(clock.frameSeconds, 1.7);
        const tx = cx + 1.25;
        const tz = cz + (ch === 0 ? -0.2 : 0.2);
        pet.activity = 'do';
        pet.pose = 'stand';
        pet.look = vec3(cx, 0.3, cz);
        pet.wantYaw = Math.atan2(tx - pet.pos.x, tz - pet.pos.z);
        pet.forcedSpeed = clamp((Math.hypot(tx - pet.pos.x, tz - pet.pos.z) - 0.2) * 2, 0, 2.5);
        yield seconds(0);
      }
      pet.forcedSpeed = 0;
    }
    for (const [i, c] of F.entries()) {
      c.hx = -5.6 + i * 0.75;
      c.hz = -4.5 + (i % 2) * 0.55;
    }
    holdPose(
      pet,
      'sit',
      angleTo(pet, {
        x: -3.9,
        z: -3.6,
      }),
      vec3(-3.9, 0.4, -3.8),
    );
    for (let t = 0; t < 4.5; t += clock.frameSeconds) {
      F.forEach((c, i) => {
        const g = t > i * 0.45;
        if (g && c.o.position.z > -3.15) {
          strollTo(c, clock.frameSeconds, 1.5, -3.9, -3.3);
        } else if (g) {
          strollTo(c, clock.frameSeconds, 1, c.hx, c.hz);
        } else {
          place1(clock.frameSeconds * 0.2, 0.5);
        }
      });
      yield seconds(0);
    }
    earnCoins(3 + ok * 2, 'fherd', REWARDS.roundUpSheep.cooldownSeconds);
    changeNeed(pet, 'joy', B ? 20 : 12);
    changeNeed(pet, 'energy', -8);
    pet.wag = 1;
    pet.delight = 1;
    sound.yay();
    say(
      ok === 4
        ? B
          ? 'Four perfect calls. This is what ' + pet.data.name + ' was born for.'
          : 'All in, first try. Who knew ' + pet.data.name + ' could herd?'
        : 'All the sheep are home. ' + ok + ' of 4 good calls.',
    );
    yield seconds(2);
  } finally {
    pet.forcedSpeed = 0;
    session.gameButtons = null;
    drawTray();
    F.forEach((c, i) => {
      c.own = 0;
      c.tx = null;
      c.hx = -5.6 + i * 0.75;
      c.hz = -4.5 + (i % 2) * 0.55;
      if (c.o.position.z > -3.1) {
        c.o.position.set(c.hx, 0, c.hz);
      }
    });
  }
}
