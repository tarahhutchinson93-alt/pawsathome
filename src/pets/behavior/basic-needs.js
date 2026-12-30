/**
 * Brains
 */
import { toyFor } from '../../activities/home/base-activities.js';
import { popBubble } from '../../activities/home/bubbles.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, clamp, randomBetween } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed } from '../../game/session.js';
import { ballModels } from '../../game/spawning.js';
import { decideNext, faceClear, inMiddle, stageNow } from './decisions.js';
import { grabBall } from '../movement/ball-play.js';
import { roamTo } from '../movement/personal-space.js';
import { TOY_NAMES, discoverFavorite } from '../personality/nature.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';

export function updateBasicNeeds(pet) {
  if (
    pet === session.closetPet ||
    pet.script ||
    pet.leapArc ||
    pet.activity === 'trick' ||
    pet.activity === 'bath' ||
    pet.activity === 'eat'
  ) {
    return;
  }
  if (pet.leaving) {
    pet.forcedSpeed = 1;
    return;
  }
  if (pet.activity === 'walk' || pet.petted > clock.now) {
    return;
  }
  // toys first
  if (props.ball.on && session.mode === 'play' && pet.join) {
    if (props.ball.by === pet) {
      return;
    }
    if (props.ball.by) {
      pet.look = props.ball.by.headPos();
      if (pet.t <= 0 || pet.v > 0.3) {
        pet.set('idle', {
          pose: 'sit',
          t: 3,
        });
      }
      return;
    }
    if (!props.ball.by) {
      pet.look = props.ball.o.position;
      pet.pose = 'stand';
      const b = props.ball.o.position;
      const d = Math.hypot(b.x - pet.pos.x, b.z - pet.pos.z);
      if (pet.model.cat && !pet.stalked && d < 1.9 && b.y < 0.4) {
        pet.stalked = true;
        pet.stalkT = clock.now + 1;
      }
      if (pet.stalkT > clock.now) {
        pet.activity = 'idle';
        pet.pose = 'crouch';
        pet.wiggleTimer = pet.stalkT - clock.now < 0.65 ? 0.1 : 0;
        pet.wantYaw = Math.atan2(b.x - pet.pos.x, b.z - pet.pos.z);
        return;
      }
      if (d > 0.5) {
        pet.chase = true;
        pet.activity = 'idle';
        pet.wantYaw = Math.atan2(b.x - pet.pos.x, b.z - pet.pos.z);
        const a = Math.abs(Math.atan2(Math.sin(pet.wantYaw - pet.yaw), Math.cos(pet.wantYaw - pet.yaw)));
        pet.forcedSpeed = 2.9 * clamp(1.2 - a * 0.7, 0.1, 1) * Math.min(1, 0.4 + d);
        pet.fast = true;
        return;
      }
      if (b.y < (props.ball.o === ballModels.disc ? 0.95 : 0.5)) {
        if (props.ball.o === ballModels.disc && b.y > 0.25) {
          pet.hop(b.y * 0.5);
        }
        if (props.ball.o === ballModels.duck) {
          sound.tone(1000, 1700, 0.13, 'square', 0.07);
        }
        if (props.ball.o === ballModels.jingle) {
          for (const i of [0, 0.06, 0.13]) {
            sound.tone(randomBetween(2700, 2200), 2200, 0.1, 'triangle', 0.05, i);
          }
        }
        grabBall(pet);
      }
      return;
    }
  }
  const ty = session.mode === 'play' && pet.join ? toyFor(pet) : null;
  if (ty) {
    const w = ty.p;
    const d = Math.hypot(w.x - pet.pos.x, w.z - pet.pos.z);
    pet.look = w;
    if (d > 0.75) {
      pet.pose = 'stand';
      pet.wantYaw = Math.atan2(w.x - pet.pos.x, w.z - pet.pos.z);
      pet.forcedSpeed = clamp((d - 0.55) * 2.4, 0.5, 2.4);
      pet.fast = true;
    } else {
      pet.wantYaw = Math.atan2(w.x - pet.pos.x, w.z - pet.pos.z);
      if (pet.model.cat && pet.jumpTime > 1.35 && !(pet.stalkT > clock.now) && !pet.ready) {
        pet.ready = true;
        pet.stalkT = clock.now + randomBetween(1.1, 0.7);
      }
      if (pet.model.cat && pet.stalkT > clock.now) {
        pet.pose = 'crouch';
        pet.wiggleTimer = 0.1;
        return;
      }
      if (pet.jumpTime > 1.35 && (pet.ready || chancePerFrame(0.035))) {
        pet.ready = false;
        if (!pet.model.cat && chance(0.4)) {
          sound.voice(pet);
        }
        pet.hop(clamp(w.y - 0.3, 0.2, 0.75));
        pet.pose = 'reach';
        changeNeed(pet, 'joy', 2.5);
        pet.delight = 0.4;
        if (ty.b) {
          popBubble(ty.b);
        } else {
          emitParticles('star', w, 2);
        }
        if (ty.mouse) {
          props.toyMouse.nap = 1.3;
          sound.tone(1400, 1900, 0.09, 'square', 0.05);
        }
        sound.pop();
        if (pet.data.fav.toy === session.tool && (pet.fvN = (pet.fvN || 0) + 1) > 1) {
          discoverFavorite(pet, 'toy', TOY_NAMES[session.tool]);
        }
        changeNeed(pet, 'energy', -1);
        if (pet === session.selectedPet) {
          earnCoins(REWARDS.drink.coins, 'w' + pet.data.id, REWARDS.drink.cooldownSeconds);
        }
      } else if (pet.jumpTime > 1.05) {
        pet.pose = w.y > 0.85 && pet.model.cat ? 'beg' : w.y > 0.7 ? 'reach' : 'bow';
      }
    }
    return;
  }
  if (stageNow() && inMiddle(pet.pos.x, pet.pos.z) && !pet.busy2) {
    roamTo(pet, pet.pos.x * 1.9, pet.pos.z < 0.8 ? -0.9 : 1.9, false);
    return;
  }
  pet.look = pet.lookAt;
  if (pet.v < 0.1 && (pet.fcT = (pet.fcT || 0) - clock.frameSeconds) < 0) {
    pet.fcT = 0.5;
    faceClear(pet);
  }
  if (pet.t <= 0) {
    decideNext(pet);
  }
}
