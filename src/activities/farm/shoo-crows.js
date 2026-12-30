import { crowModel } from './chores.js';
import { sound } from '../../audio/sound-effects.js';
import { speak } from '../../audio/voices.js';
import { REWARDS } from '../../config/rewards.js';
import { lerp, pick, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { PI, seconds } from '../../core/units.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorAmount } from '../../pets/growth/life-stages.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* crows: get to the row in time */
function* shooCrows(pet) {
  const X = [-10.2, -9.1, -8];
  const z = -2.15;
  const N = 8;
  const c = crowModel();
  scene.add(c);
  c.position.set(-12, 4, -6);
  let ok = 0;
  let go = null;
  setStatus(pet, 'guarding the vegetables');
  const fly = (k) => {
    for (const w of c.userData.wg) {
      w.rotation.z = (w.position.x > 0 ? 1 : -1) * (k ? Math.sin(clock.now * 26) * 0.7 : -0.9);
    }
  };
  try {
    walkTo(pet, X[1], z, true);
    yield untilStill(pet);
    holdPose(pet, pet.model.cat ? 'crouch' : 'stand', Math.PI * 0.98, vec3(X[1], 1, -4));
    session.gameButtons = ['Left', 'Middle', 'Right'].map((n, i) => [
      n,
      () => {
        go = i;
      },
    ]);
    drawTray();
    say('Crows! Send ' + pet.data.name + ' to the row where one lands.');
    yield seconds(1.3);
    for (let r = 0; r < N; r++) {
      const i = (Math.random() * 3) | 0;
      const win = lerp(1.9, 1.0, r / (N - 1)) * (1 + 0.3 * seniorAmount(pet.data));
      const a = c.position.clone();
      const b = vec3(X[i], 0.1, -3.0);
      go = null;
      for (let t = 0; t < 0.55; t += clock.frameSeconds) {
        const u = smoothstep(0, 1, t / 0.55);
        c.position.lerpVectors(a, b, u);
        c.position.y += Math.sin(u * PI) * 0.5;
        c.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        fly(1);
        if (go != null) {
          walkTo(pet, X[go], z, true);
          go = null;
        }
        yield seconds(0);
      }
      c.rotation.y = 0.2;
      let hit = false;
      for (let t = 0; t < win; t += clock.frameSeconds) {
        fly(0);
        c.rotation.x = Math.max(0, Math.sin(t * 9)) * 0.5;
        if (go != null) {
          walkTo(pet, X[go], z, true);
          go = null;
        }
        if (pet.activity !== 'walk' && Math.abs(pet.pos.x - X[i]) < 0.3) {
          hit = true;
          break;
        }
        yield seconds(0);
      }
      c.rotation.x = 0;
      holdPose(
        pet,
        pet.model.cat ? 'crouch' : 'bow',
        angleTo(pet, {
          x: X[i],
          z: -3,
        }),
        vec3(X[i], 0.4, -3),
      );
      if (hit) {
        ok++;
        pet.open(0.25);
        speak(pet, pet.model.cat ? 'hunting' : 'alert');
        yield seconds(0.15);
        sound.coin();
        if (r % 3 === 0) {
          say(pick(['Off you go! Not today.', 'The cabbages are safe.', 'Flap flap. Good job.']));
        }
      } else {
        pet.headTiltTimer = 0.8;
        pet.headTiltAngle = 0.3;
        say('Munch! One carrot down.');
      }
      const s = c.position.clone();
      const e = vec3(X[i] + randomBetween(3, -3), 3.6, -7);
      for (let t = 0; t < 0.7; t += clock.frameSeconds) {
        c.position.lerpVectors(s, e, smoothstep(0, 1, t / 0.7));
        c.rotation.y = Math.atan2(e.x - s.x, e.z - s.z);
        fly(1);
        yield seconds(0);
      }
      yield seconds(0.15);
    }
    session.gameButtons = null;
    drawTray();
    earnCoins(Math.max(1, ok), 'crows', REWARDS.shooCrows.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    changeNeed(pet, 'joy', 8 + ok);
    pet.delight = 0.8;
    say(
      ok === N
        ? 'Not a single carrot lost. The scarecrow is a little jealous.'
        : ok + ' of ' + N + ' crows sent packing.',
    );
    yield seconds(2);
  } finally {
    session.gameButtons = null;
    drawTray();
    scene.remove(c);
  }
}
