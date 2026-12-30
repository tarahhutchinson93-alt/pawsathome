import { sound } from '../audio/sound-effects.js';
import { REWARDS } from '../config/rewards.js';
import { lerp, vec3 } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { earnCoins } from '../game/coins.js';
import { changeNeed, say } from '../game/session.js';
import { angleToPoint, isStillUsing, pointBehindItem } from './smart-furniture.js';
import { setStatus } from '../pets/behavior/furniture-use.js';
import { angleToCamera } from '../pets/personality/persona-habits.js';
import { holdPose } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

export function* solvePuzzleFeeder(pet, it) {
  let yw = 0;
  const L = it.o.userData.lids;
  const lv = (pet.data.pzl = (pet.data.pzl || 0) + 1);
  yield pointBehindItem(pet, it, 0, it.F.d / 2 + 0.32);
  yw = angleToPoint(pet, it);
  setStatus(pet, 'solving a treat puzzle');
  const w = (Math.random() * 5) | 0;
  let got = 0;
  for (let i = 0; i < 5; i++) {
    const l = L[(w + i) % 5];
    const p0 = l.position.clone();
    holdPose(pet, 'sniff', yw, l.getWorldPosition(vec3(0, 0, 0)));
    yield Math.max(0.4, 1.2 - lv * 0.08);
    holdPose(pet, i % 2 && !pet.model.cat ? 'boop' : 'five', yw);
    yield seconds(0.4);
    const a = Math.atan2(p0.z, p0.x);
    for (let t = 0; t < 1; t += clock.frameSeconds * 4) {
      l.position.set(lerp(p0.x, Math.cos(a) * 0.36, t), p0.y, lerp(p0.z, Math.sin(a) * 0.36, t));
      yield seconds(0);
    }
    sound.tone(300, 220, 0.06, 'triangle', 0.12);
    if (i % 2 === 0 || lv > 4) {
      got++;
      holdPose(pet, 'sniff', yw);
      sound.crunch();
      changeNeed(pet, 'food', 4);
      yield seconds(0.5);
    } else {
      pet.headTiltTimer = 0.7;
      pet.headTiltAngle = 0.3;
      yield seconds(0.7);
    }
  }
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  pet.delight = 1;
  changeNeed(pet, 'joy', 10);
  emitParticles('star', pet.headPos(), 4);
  if (isStillUsing(pet)) {
    say(
      lv < 4
        ? pet.data.name + ' got ' + got + ' treats out. Working on the rest.'
        : 'Five out of five. ' + pet.data.name + ' makes it look easy.',
    );
    if (got === 5) {
      earnCoins(REWARDS.portrait.coins, 'pz', REWARDS.portrait.cooldownSeconds);
    }
  }
  yield seconds(1);
  for (let t = 0; t < 1; t += clock.frameSeconds * 2) {
    L.forEach((l, i) => {
      const a = i * 1.2566;
      const r = lerp(Math.hypot(l.position.x, l.position.z), 0.2, 0.12);
      l.position.x = Math.cos(a) * r;
      l.position.z = Math.sin(a) * r;
    });
    yield seconds(0);
  }
}
