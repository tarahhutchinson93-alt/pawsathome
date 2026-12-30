import { sound } from '../audio/sound-effects.js';
import { REWARDS } from '../config/rewards.js';
import { vec3 } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { earnCoins } from '../game/coins.js';
import { changeNeed, say } from '../game/session.js';
import { angleToPoint, isStillUsing, pointBehindItem, worldPoint } from './smart-furniture.js';
import { setStatus } from '../pets/behavior/furniture-use.js';
import { writeDiary } from '../pets/personality/nature.js';
import { angleToCamera } from '../pets/personality/persona-habits.js';
import { holdPose } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { drawTray } from '../ui/toolbar.js';

export function* pressTalkButtons(pet, it) {
  let yw = 0;
  const B = it.o.userData.bt;
  const d = pet.data;
  const n = (d.tlk = (d.tlk || 0) + 1);
  const need = [
    [100 - d.joy + 14 * (d.per.social || 0.5), 0],
    [100 - d.food, 1],
    [(100 - d.potty) * (pet.model.cat ? 0.5 : 1.05), 2],
    [(d.energy - 35) * (0.4 + d.per.play), 3],
  ].sort((a, b) => b[0] - a[0])[0][1];
  const k = chance(Math.min(0.93, 0.25 + n * 0.12)) ? need : (Math.random() * 4) | 0;
  const b = B[k];
  yield pointBehindItem(pet, it, b.position.x, it.F.d / 2 + 0.36);
  yw = angleToPoint(pet, it);
  setStatus(pet, 'thinking about what to say');
  holdPose(pet, 'snoop', yw, worldPoint(it, 0.1));
  yield seconds(1);
  pet.headTiltTimer = 0.8;
  pet.headTiltAngle = 0.3;
  yield seconds(0.8);
  holdPose(pet, 'five', yw);
  yield seconds(0.45);
  b.children[1].position.y = 0.03;
  sound.tone(500, 500, 0.09, 'square', 0.05);
  [
    [660, 880],
    [587, 784],
    [523, 659, 784],
    [784, 659, 784, 1047],
  ][k].forEach((f, i) => sound.tone(f, f, 0.16, 'triangle', 0.18, 0.1 + i * 0.13));
  emitParticles(
    ['heart', 'star', 'leaf', 'note'][k],
    vec3(pet.pos.x, 0.9 * pet.root.scale.x + 0.3, pet.pos.z),
    3,
  );
  yield seconds(0.3);
  b.children[1].position.y = 0.045;
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  setStatus(pet, 'asked for something');
  if (isStillUsing(pet)) {
    say(
      [
        '“Love you!” ' + d.name + ' would like a cuddle.',
        '“Treat!” ' + d.name + ' would like something to eat.',
        '“Outside!” ' + d.name + ' would like to go out.',
        '“Play!” ' + d.name + ' would like a game.',
      ][k],
    );
  }
  if (
    isStillUsing(pet) &&
    !session.gameButtons &&
    session.menu !== 'play' &&
    !taps.openSpot &&
    !taps.openItem
  ) {
    pet.ask = [k, clock.now + 20];
    drawTray();
  }
  yield seconds(5);
  if (n === 6) {
    writeDiary(d.name + ' learned to use the talking buttons.');
    earnCoins(REWARDS.learnedSigns.coins, 'talk');
  }
  changeNeed(pet, 'joy', 5);
}
