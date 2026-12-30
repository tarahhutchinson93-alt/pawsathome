import { activityProps, coinText, cups } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { lerp, smoothstep, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { noseReach } from '../../pets/social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export function* playTreatCups(pet) {
  walkTo(pet, 0, 0.1, true);
  yield untilStill(pet);
  holdPose(pet, 'sit', 0, null);
  const xs = [-0.72, 0, 0.72];
  const Z = 1.05;
  const ord = [0, 1, 2];
  cups.forEach((c, i) => {
    c.visible = true;
    c.position.set(xs[i], 0, Z);
  });
  const w = (Math.random() * 3) | 0;
  const tc = cups[w];
  props.treat.visible = true;
  props.treat.position.set(tc.position.x, 0.06, Z);
  say('Watch the treat closely…');
  pet.look = props.treat.position;
  for (let t = 0; t < 1.3; t += clock.frameSeconds) {
    tc.position.y = Math.sin(Math.min(1, t / 1.3) * Math.PI) * 0.45;
    yield seconds(0);
  }
  tc.position.y = 0;
  props.treat.visible = false;
  for (let n = 0; n < 6; n++) {
    const a = (Math.random() * 3) | 0;
    const b = (a + 1 + ((Math.random() * 2) | 0)) % 3;
    const A = cups[ord[a]];
    const B = cups[ord[b]];
    sound.tone(300, 420, 0.06, 'triangle', 0.1);
    for (let t = 0; t <= 1; t += clock.frameSeconds * 2.3077) {
      const k = smoothstep(0, 1, t);
      const s = Math.sin(t * Math.PI) * 0.26;
      A.position.set(lerp(xs[a], xs[b], k), 0, Z + s);
      B.position.set(lerp(xs[b], xs[a], k), 0, Z - s);
      yield seconds(0);
    }
    A.position.set(xs[b], 0, Z);
    B.position.set(xs[a], 0, Z);
    [ord[a], ord[b]] = [ord[b], ord[a]];
    yield seconds(0.06);
  }
  let ch = null;
  activityProps.pick = (c) => {
    ch = ord.indexOf(c);
  };
  session.gameButtons = ['Left', 'Middle', 'Right'].map((n, i) => [
    n,
    () => {
      ch = i;
    },
  ]);
  drawTray();
  say('Which cup is the treat under?');
  pet.look = camera3d.position;
  while (ch == null) {
    yield seconds(0);
  }
  activityProps.pick = null;
  session.gameButtons = null;
  drawTray();
  const c = cups[ord[ch]];
  walkTo(pet, xs[ch], Z - noseReach(pet) - 0.22);
  yield untilStill(pet);
  holdPose(pet, pet.model.cat ? 'five' : 'sniff', 0, null);
  yield seconds(0.8);
  const ok = c === tc;
  if (ok) {
    props.treat.position.set(c.position.x, 0.06, Z);
    props.treat.visible = true;
  }
  sound.pop();
  for (let t = 0; t <= 1; t += clock.frameSeconds * 2.5) {
    c.position.y = smoothstep(0, 1, t) * 0.4;
    c.rotation.x = t * 0.5;
    yield seconds(0);
  }
  if (ok) {
    sound.yay();
    emitParticles('star', vec3(c.position.x, 0.4, Z), 7, {
      sp: 2,
    });
    earnCoins(REWARDS.treatCup.coins, 'cup');
    say('You found it! ' + pet.data.name + ' gets the treat, you get ' + coinText(3) + '.');
    holdPose(pet, 'eat');
    yield seconds(0.7);
    sound.crunch();
    props.treat.visible = false;
    changeNeed(pet, 'food', 5);
    changeNeed(pet, 'joy', 7);
    holdPose(pet, 'sit');
    pet.delight = 1;
    emitParticles('heart', pet.headPos(), 3);
    yield seconds(2);
  } else {
    pet.headTiltTimer = 2;
    pet.headTiltAngle = 0.35;
    holdPose(pet, 'sit', 0, camera3d.position);
    props.treat.position.set(tc.position.x, 0.06, Z);
    props.treat.visible = true;
    for (let t = 0; t <= 1; t += clock.frameSeconds * 2.5) {
      tc.position.y = t * 0.4;
      yield seconds(0);
    }
    say('Nothing there! ' + pet.data.name + ' spotted it under another cup and ate it anyway.');
    yield seconds(2.4);
  }
}
