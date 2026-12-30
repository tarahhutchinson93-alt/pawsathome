import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { angleTo, dropToy, mouthAt, setStatus, toyMesh } from '../../pets/behavior/furniture-use.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { changeBond, gatherCrew, releaseCrew } from '../../pets/social/park-regulars.js';
import { bondKey, midpoint } from '../../pets/social/together.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* digging race */
function* playInDigPit(pet) {
  const C = gatherCrew(pet, 1);
  const b = C[0] && C[0].q;
  const A = 8.2;
  const Bx = 9.55;
  const Z = -1.75;
  const mk = (x) => {
    const h = sphere(0.24, matte('#e6ca95'), x, 0, -2.12, 1.3, 0.1, 0.8, 16);
    h.visible = false;
    scene.add(h);
    return h;
  };
  const H = [mk(A), mk(Bx)];
  let me = 0;
  let him = 0;
  let tap = 0;
  try {
    walkTo(pet, A, Z, true);
    if (b) {
      walkTo(b, Bx, Z, true);
    }
    yield untilStill(...(b ? [pet, b] : [pet]));
    for (const q of b ? [pet, b] : [pet]) {
      holdPose(q, 'sniff', Math.PI, null);
    }
    yield seconds(0.9);
    say(
      b
        ? pet.data.name + ' and ' + b.data.name + ' smell the same thing. Tap Dig! as fast as you can!'
        : 'Something’s down there. Tap Dig!',
    );
    session.gameButtons = [
      [
        'Dig!',
        () => {
          tap++;
          sound.tone(randomBetween(180, 120), 70, 0.05, 'square', 0.05);
        },
      ],
    ];
    drawTray();
    H.forEach((h, i) => {
      h.visible = i === 0 || !!b;
    });
    if (b) {
      setStatus(b, 'digging fast');
    }
    setStatus(pet, 'digging fast');
    let k1 = 0;
    const w = (6.4 + drive(pet.data).dig * 0) * (1 - 0.12 * (drive(pet.data).dig || 0));
    const hv = randomBetween(1.05, 0.8);
    for (let t = 0; t < 13 && me < 1 && him < 1; t += clock.frameSeconds) {
      holdPose(pet, 'dig', Math.PI, null);
      me += clock.frameSeconds * 0.035;
      if (tap) {
        me += tap / (w * 4.6);
        k1 = 0.3;
        emitParticles('dirt', vec3(A, 0.12, -1.95), 2 * Math.min(tap, 3), {
          z: 0.09,
          g: 4,
          vy: 1.4,
        });
        tap = 0;
      }
      k1 -= clock.frameSeconds;
      if (k1 < 0 && chancePerFrame(0.04)) {
        emitParticles('dirt', vec3(A, 0.1, -1.95), 1, {
          z: 0.07,
          g: 4,
          vy: 1,
        });
      }
      if (b) {
        holdPose(b, 'dig', Math.PI, null);
        him += (clock.frameSeconds / w) * 0.72 * hv;
        if (chancePerFrame(0.12)) {
          emitParticles('dirt', vec3(Bx, 0.12, -1.95), 2, {
            z: 0.09,
            g: 4,
            vy: 1.4,
          });
          if (chancePerFrame(0.1)) {
            emitParticles('dirt', pet.headPos(), 3, {
              z: 0.1,
              g: 3,
            });
          }
        }
      }
      H.forEach((h, i) => h.scale.set(1.3, 0.1 + 0.5 * (i ? him : me), 0.8));
      yield seconds(0);
    }
    session.gameButtons = null;
    drawTray();
    const won = !b || me >= him;
    const other = won ? pet : b;
    const l = won ? b : pet;
    const o = (other.toy = toyMesh(pick(['bone', 'stick', 'plush', 'ball'])));
    other.delight = 1;
    holdPose(other, 'stand', 0, camera3d.position);
    emitParticles('star', other.headPos(), 6);
    if (won) {
      sound.yay();
    } else {
      sound.tone(300, 220, 0.2, 'triangle', 0.1);
    }
    if (l) {
      holdPose(l, 'sit', angleTo(l, other.pos), other.headPos());
      l.headTiltTimer = 1.4;
      l.headTiltAngle = 0.35;
    }
    say(
      won
        ? pet.data.name + ' got there first and is showing everybody.'
        : b.data.name + ' found it first. ' + pet.data.name + ' has notes.',
    );
    for (let t = 0; t < 2.2; t += clock.frameSeconds) {
      o.position.copy(mouthAt(other));
      o.rotation.set(0, other.yaw, 0);
      yield seconds(0);
    }
    if (l) {
      other.toy = null;
      l.toy = o;
      holdPose(l, 'snoop', angleTo(l, other.pos), null);
      for (let t = 0; t < 1.6; t += clock.frameSeconds) {
        o.position.copy(mouthAt(l));
        o.rotation.set(0, l.yaw, 0);
        yield seconds(0);
      }
      emitParticles('heart', midpoint(pet, b), 3);
      savedGame.bond[bondKey(pet, b)] = changeBond(pet, b) + 0.6;
      say(
        (won ? pet : b).data.name +
          ' let ' +
          (won ? b : pet).data.name +
          ' have a turn with it. Best kind of digging.',
      );
    }
    earnCoins(won ? 4 : 2, 'pit', REWARDS.playInDigPit.cooldownSeconds);
    changeNeed(pet, 'joy', 8);
    changeNeed(pet, 'clean', -6);
    yield seconds(1.6);
  } finally {
    session.gameButtons = null;
    drawTray();
    H.forEach((h) => {
      scene.remove(h);
      h.geometry.dispose();
    });
    dropToy(pet);
    if (b) {
      dropToy(b);
    }
    releaseCrew(C);
  }
}
