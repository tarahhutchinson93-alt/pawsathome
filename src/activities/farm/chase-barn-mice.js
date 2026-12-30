import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export function* chaseBarnMice(pet) {
  const D = drive(pet.data);
  const m = props.toyMouse.clone();
  const H0 = [
    [3.2, -1.55],
    [4.15, -1.65],
    [5, -1.5],
  ];
  m.visible = true;
  m.scale.setScalar(0.9);
  scene.add(m);
  let ok = 0;
  setStatus(pet, 'on mouse patrol');
  let pz = false;
  try {
    for (let r = 0; r < 5; r++) {
      walkTo(pet, 4.1, -0.1, false);
      yield untilStill(pet);
      holdPose(pet, 'crouch', Math.PI, vec3(4.1, 0.1, -1.7));
      const a = (Math.random() * 3) | 0;
      const [hx, hz] = H0[a];
      const win = lerp(1.15, 0.62, r / 4) * (D.hunt > 0.6 || D.dig > 0.6 ? 1.25 : 1);
      pz = false;
      session.gameButtons = [
        [
          'Pounce!',
          () => {
            pz = true;
          },
        ],
      ];
      drawTray();
      if (!r) {
        say('Watch the hay. When the mouse peeks out, tap Pounce!');
      }
      m.position.set(hx, 0.0, hz - 0.5);
      const w = randomBetween(3, 1.1);
      for (let t = 0; t < w; t += clock.frameSeconds) {
        pet.wiggleTimer = 0.15;
        if (pz) {
          pz = false;
          say('Too soon! It’s still hiding.');
          pet.wiggleTimer = 0.6;
          yield seconds(0.8);
          t += 0.8;
        }
        yield seconds(0);
      }
      m.rotation.y = 0;
      sound.tone(2300, 2700, 0.07, 'sine', 0.1);
      let hit = false;
      for (let t = 0; t < win; t += clock.frameSeconds) {
        m.position.z = lerp(hz - 0.5, hz + 0.05, Math.min(1, t * 7));
        pet.look = m.position;
        pet.wantYaw = angleTo(pet, m.position);
        if (pz) {
          hit = true;
          break;
        }
        yield seconds(0);
      }
      session.gameButtons = null;
      drawTray();
      if (hit) {
        pet.free = true;
        pet.leap(hx, 0, hz + 0.35);
        yield () => !pet.leapArc;
        pet.free = false;
        ok++;
        emitParticles('star', vec3(hx, 0.3, hz), 4);
        sound.coin();
        holdPose(pet, 'boop', Math.PI);
        yield seconds(0.3);
        for (let t = 0; t < 0.6; t += clock.frameSeconds) {
          m.position.x += clock.frameSeconds * 4;
          m.position.z += Math.sin(t * 20) * 0.02;
          yield seconds(0);
        }
        say(pick(['Tagged! Off it goes to live in the hedge.', 'Got it, gently. One less in the barn.']));
      } else {
        m.position.z = hz - 0.5;
        pet.headTiltTimer = 1;
        pet.headTiltAngle = 0.35;
        say('Too slow. It’s laughing in there.');
      }
      yield seconds(0.9);
    }
    earnCoins(Math.max(1, ok * 2), 'mice', REWARDS.chaseBarnMice.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    changeNeed(pet, 'joy', 8 + ok * 2);
    pet.delight = 0.7;
    say(
      ok > 3
        ? 'The barn is officially secure. ' + ok + ' of 5.'
        : ok + ' of 5. The mice will tell stories about today.',
    );
    yield seconds(2);
  } finally {
    session.gameButtons = null;
    drawTray();
    scene.remove(m);
  }
}
