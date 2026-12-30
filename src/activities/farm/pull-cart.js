import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { lerp, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { climbOff, setStatus } from '../../pets/behavior/furniture-use.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* pullCart(pet) {
  const O = OUTINGS.farm;
  const c = O.cart;
  const D = drive(pet.data);
  const x0 = -1.6;
  const z0 = 1.55;
  const small = pet.root.scale.x * pet.model.H < 0.4;
  const B = D.pull > 0.6;
  try {
    if (pet.model.cat || small) {
      walkTo(pet, -1.6, 0.75);
      yield untilStill(pet);
      pet.off0 = [-1.6, 0.75];
      holdPose(pet, 'crouch', Math.PI * 0, vec3(-1.6, 0.5, 1.55));
      yield seconds(0.5);
      pet.free = true;
      pet.leap(-1.7, 0.58, 1.55);
      yield () => !pet.leapArc;
      holdPose(pet, 'sit', Math.PI / 2, null);
      setStatus(pet, 'riding with the pumpkins');
      say(
        pet.model.cat
          ? pet.data.name + ' doesn’t pull carts. ' + pet.data.name + ' rides them.'
          : pet.data.name + ' is a bit small to pull, but a very good lookout.',
      );
      for (let t = 0; t < 9; t += clock.frameSeconds) {
        const a = Math.sin((t / 9) * Math.PI) * 3.2;
        c.position.x = x0 + a;
        pet.pos.set(c.position.x - 0.1, 0.58, z0);
        for (const w of O.wh2) {
          w.rotation.z = -a / 0.2;
        }
        pet.sway = Math.sin(t * 7) * 0.02;
        for (const q in pet.F) {
          pet.F[q].new = 1;
        }
        yield seconds(0);
      }
      pet.sway = 0;
      changeNeed(pet, 'joy', 10);
      earnCoins(REWARDS.pullCart.coins, 'cart', REWARDS.pullCart.cooldownSeconds);
      yield* climbOff(pet);
      return;
    }
    walkTo(pet, -0.35, 1.55, true);
    yield untilStill(pet);
    holdPose(pet, 'stand', Math.PI / 2, null);
    yield seconds(0.9);
    setStatus(pet, 'pulling the cart');
    say(
      B
        ? pet.data.name + ' leans in, and off it rolls. Bred for exactly this.'
        : pet.data.name + ' digs in and pulls…',
    );
    const sp = B ? 1.05 : 0.62;
    pet.free = true;
    let x = -0.35;
    for (let t = 0; t < 14 && x < 4.4; t += clock.frameSeconds) {
      const k = B ? 1 : 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.6));
      pet.activity = 'do';
      pet.pose = 'stand';
      pet.wantYaw = Math.PI / 2;
      pet.look = null;
      x += sp * k * clock.frameSeconds;
      pet.pos.set(x, 0, 1.55);
      pet.v = sp * k;
      const cx = x - 1.25;
      for (const w of O.wh2) {
        w.rotation.z = -(cx - x0) / 0.2;
      }
      c.position.set(cx, 0, 1.55);
      if (chance(clock.frameSeconds * 3)) {
        emitParticles('dirt', vec3(cx - 0.1, 0.05, 1.8), 1, {
          z: 0.05,
        });
      }
      if (chance(clock.frameSeconds * 0.7)) {
        sound.tone(randomBetween(260, 200), randomBetween(230, 180), 0.12, 'triangle', 0.05);
      }
      yield seconds(0);
    }
    pet.v = 0;
    pet.free = false;
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 1;
    pet.wag = 1;
    emitParticles('star', pet.headPos(), 5);
    earnCoins(B ? 5 : 3, 'cart', REWARDS.pullCartConsolation.cooldownSeconds);
    changeNeed(pet, 'joy', B ? 18 : 11);
    changeNeed(pet, 'energy', B ? -6 : -12);
    say(
      B
        ? 'Delivered! Eighty pounds of pumpkins and ' + pet.data.name + ' isn’t even puffed.'
        : 'Delivered! ' + pet.data.name + ' has earned a very long nap.',
    );
    yield seconds(2.4);
    for (let t = 0; t < 1; t += clock.frameSeconds * 0.7) {
      c.position.x = lerp(4.4 - 1.25, x0, smoothstep(0, 1, t));
      for (const w of O.wh2) {
        w.rotation.z = -(c.position.x - x0) / 0.2;
      }
      yield seconds(0);
    }
  } finally {
    c.position.set(x0, 0, z0);
    pet.v = 0;
    pet.free = false;
    pet.sway = 0;
  }
}
