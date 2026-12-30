import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, ease, lerp, randomBetween, vec3 } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { touchCue } from './cues.js';
import { roamTo } from '../movement/personal-space.js';
import { hasPersonality, personalityOf } from '../personality/personas.js';
import { DOG_TRICKS } from '../training/tricks.js';
import { saveGame } from '../../save/game-save.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { selectPet } from '../../ui/hud.js';
import { drawTray } from '../../ui/toolbar.js';

export function stroke(pet, h, dt, sp) {
  if (pet.activity === 'eat' || pet.activity === 'bath' || pet.activity === 'trick') {
    return;
  }
  if (pet !== session.selectedPet) {
    selectPet(pet);
  }
  touchCue(pet);
  if (!pet.script && !pet.leapArc) {
    pet.petted = clock.now + 1.6;
    pet.activity = 'idle';
    pet.t = 2.5;
    if (['stand', 'eat', 'sniff', 'bow', 'crouch', 'stretch', 'scratch'].includes(pet.pose)) {
      pet.pose = 'sit';
    }
    pet.wantYaw = clamp(Math.atan2(camera3d.position.x - pet.pos.x, camera3d.position.z - pet.pos.z), -1, 1);
  }
  pet.look = h.p;
  const m = Math.min(sp, 2);
  if (pet.script) {
    pet.pat = (pet.pat || 0) + m * dt;
  }
  if (pet.model.cat && !pet.script && m > 0.12) {
    pet.ovr = (pet.ovr || 0) + dt;
    if (pet.sideRollAngle && h.b !== 'head' && chance(dt * 0.35)) {
      pet.wiggleTimer = 0.8;
      pet.delight = 0;
      pet.open(0.2);
      sound.pop();
      say('The belly was a trap! ' + pet.data.name + ' grabbed your hand.');
    }
    if (pet.ovr > 17) {
      pet.ovr = -6;
      pet.petted = 0;
      pet.delight = 0;
      pet.wiggleTimer = 0.3;
      say(pet.data.name + ' has had enough for now. That’s cats for you.');
      roamTo(pet, randomBetween(2.2, -2.2), randomBetween(0.2, -0.6), false, (q) =>
        q.set('idle', {
          pose: 'groom',
          t: 5,
        }),
      );
      return;
    }
  }
  pet.stk = (pet.stk || 0) + m * dt;
  if (hasPersonality(pet, 'fearful') && pet.data.tru < 92 && sp > 1.9) {
    pet.fear = Math.min(1, (pet.fear || 0) + dt * 1.6);
    if (!(pet.slw > clock.now)) {
      pet.slw = clock.now + 5;
      say('Gently. ' + pet.data.name + ' likes slow strokes.');
    }
  }
  if (m > 0.12) {
    changeNeed(pet, 'joy', dt * 7 * personalityOf(pet).pet);
    pet.delight = clamp(pet.delight + dt * 1.6, 0, 1);
    pet.tilt = lerp(pet.tilt || 0, clamp((h.p.x - pet.pos.x) * -1.4, -0.32, 0.32), ease(5, dt));
  }
  if (pet.stk > 0.55) {
    pet.stk = 0;
    emitParticles('heart', pet.headPos().add(vec3(0, 0.2, 0)), 1);
    if (pet.model.cat) {
      sound.purr();
      if (chance(0.2)) {
        pet.slowBlink();
      }
      if (pet.data.joy > 75 && chance(0.2) && !pet.sideRollAngle && !pet.script) {
        pet.pose = 'knead';
      }
    } else {
      if (chance(0.3)) {
        sound.pop();
      }
      if (pet.data.joy > 75 && chance(0.18) && pet.pose !== 'lie' && !pet.script) {
        pet.pose = 'lie';
        pet.sideRollAngle = 2.7;
        say('Belly rubs! ' + pet.data.name + ' flopped right over.');
      }
    }
    if (pet.praise) {
      const k = pet.praise;
      pet.praise = null;
      pet.data.tr[k] = clamp((pet.data.tr[k] || 0) + 0.5, 0, 5);
      emitParticles('note', pet.headPos(), 3);
      say('Good ' + (pet.model.cat ? 'kitty' : 'pup') + '! ' + pet.data.name + ' will remember that.');
      saveGame();
      drawTray();
    } else if (pet.data.joy > 99) {
      say(pet.data.name + ' is blissfully happy.');
    }
    earnCoins(REWARDS.petting.coins, 'pt' + pet.data.id, REWARDS.petting.cooldownSeconds);
  }
}

export const CAT_TRICKS = [
  ['come', 'Come'],
  ['sit', 'Sit'],
  ['five', 'High five'],
  ['boop', 'Nose boop'],
  ['tall', 'Stand tall'],
  ['blink', 'Slow blink'],
  ['knead', 'Make biscuits'],
  ['flop', 'Flop over'],
  ['pounce', 'Pounce'],
  ['meow', 'Meow'],
];
export const tricksFor = (p) => (p && p.model.cat ? CAT_TRICKS : DOG_TRICKS);
