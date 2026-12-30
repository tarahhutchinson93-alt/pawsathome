/**
 * Things they do because of who they are
 */
import { sound } from '../../audio/sound-effects.js';
import { extensible } from '../../core/extensible.js';
import { clamp, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { visitor } from '../../creatures/visitors.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { bowlPosition } from '../../house/bowls.js';
import { currentPlaceKey, leavePlace } from '../../house/travel.js';
import { clearYaw, stageNow } from '../behavior/decisions.js';
import { SOLO_HABITS, angleTo, playSolo, setStatus, useItem } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { chasewAlone } from './chasew-alone.js';
import { cuddleAlone } from './cuddle-alone.js';
import { digSomewhere } from './dig-somewhere.js';
import { guardAlone } from './guard-alone.js';
import { inspectAlone } from './inspect-alone.js';
import { hasPersonality } from './personas.js';
import { playHideAndSeekAlone } from './play-hide-and-seek-alone.js';
import { presentAlone } from './present-alone.js';
import { stealSock } from './steal-sock.js';
import { stickAlone } from './stick-alone.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { roomState } from '../../state/room-state.js';
import { season } from '../../state/season.js';
import { session } from '../../state/session.js';

export const spotInFront = (p) => freeSpot(p, randomBetween(0.5, -0.5), randomBetween(1.95, 1.6));
export const angleToCamera = (p) =>
  clamp(Math.atan2(camera3d.position.x - p.pos.x, camera3d.position.z - p.pos.z), -1.2, 1.2);
export const isPetHere = (p) => p.loc === currentPlaceKey();

export /* extra weight for whatever suits them, added to every decision */
const naturalChoices = extensible(function (pet, add) {
  const c = pet.model.cat;
  const me = pet === session.selectedPet;
  const y = session.place === 'yard';
  const P = pet.data.per;
  const go = (k) => () => playSolo(pet, k);
  const T = pet.data.tru / 100;
  if (pet.data.energy < 26) {
    return;
  }
  const busy = !!stageNow();
  if (hasPersonality(pet, 'loving')) {
    add(me ? 1.7 : 1.1, 'cuddle', go('cuddle'));
    add(0.7, 'present', go('present'));
  }
  if (hasPersonality(pet, 'gentle')) {
    add(0.45, 'present', go('present'));
  }
  if (hasPersonality(pet, 'fearful')) {
    add(1.1 * (1 - T), 'hide', go('hide'));
    add(0.9 * T, 'cuddle', go('cuddle'));
  }
  if (hasPersonality(pet, 'mischief') && !busy) {
    if (!y) {
      add(1.5, 'steal', go('steal'));
    }
    const v = roomState.items.find((i) => i.k === 'table' && !(i.vb > clock.now) && !i.busy);
    if (!y && v) {
      add(1.1, 'table', () => useItem(pet, v, true));
    }
  }
  if (hasPersonality(pet, 'brave')) {
    add(1.1, 'guard', go('guard'));
  }
  if (hasPersonality(pet, 'curious')) {
    add(2, 'inspect', go('inspect'));
  } else {
    add(0.3, 'inspect', go('inspect'));
  }
  if (hasPersonality(pet, 'foodie') && !y && pet.data.food < 80) {
    add(1.6, 'begf', go('begf'));
  }
  if (hasPersonality(pet, 'chatty')) {
    add(1.6, 'talk', go('talk'));
  }
  if (pet.data.joy < 45 && !hasPersonality(pet, 'proud')) {
    add(1.2, 'cuddle', go('cuddle'));
  }
  if (y) {
    if (visitor.on && !visitor.by) {
      add(1.6 * (0.5 + P.play), 'chasew', () => {
        visitor.by = pet;
        playSolo(pet, 'chasew');
      });
    }
    if (session.outingKey !== 'beach') {
      add(0.35, 'munch', go('munch'));
    }
    add(0.5 * (0.4 + P.play), 'rollo', go('rollo'));
    if (!c) {
      add(1.25 * (0.4 + P.play) * (hasPersonality(pet, 'mischief') ? 1.7 : 1), 'digs', go('digs'));
      add(0.8 * (0.4 + P.play), 'stick', go('stick'));
    }
  }
  // when they have to go, they have to go
  if (pet.data.potty < 62 && y && !c) {
    add((70 - pet.data.potty) * 0.5, 'potty', go('potty'));
  }
  if (pet.data.potty < 38 && !y && !c) {
    add((46 - pet.data.potty) * 0.45, 'askout', go('askout'));
  }
  if (c && pet.data.potty < 50) {
    const l = roomState.items.find((i) => i.k === 'litter' && !i.busy);
    if (l && !y) {
      add((62 - pet.data.potty) * 0.5, 'litter', () => useItem(pet, l, true));
    } else if (!pet.isVisitor && pet !== session.selectedPet && pet.data.potty < 34) {
      add(8, 'away', () => leavePlace(pet, 'living'));
    }
  }
});

/** Runs once at start-up, in the order listed in app/features.js. */
const moreSoloHabits = {
  hide: playHideAndSeekAlone,
  cuddle: cuddleAlone,
  steal: stealSock,
  guard: guardAlone,
  inspect: inspectAlone,
  *begf(pet) {
    const w = freeSpot(pet, bowlPosition('food').x + 0.75, bowlPosition('food').z + 0.35);
    walkTo(pet, w[0], w[1]);
    yield untilStill(pet);
    setStatus(pet, 'hoping for a snack');
    for (let i = 0; i < 3; i++) {
      holdPose(pet, 'sniff', angleTo(pet, bowlPosition('food')));
      yield seconds(0.9);
      holdPose(pet, pet.model.cat ? 'sit' : 'beg', angleToCamera(pet), camera3d.position);
      pet.open(0.3);
      sound.voice(pet);
      emitParticles('q', pet.headPos(), 1);
      yield seconds(1.7);
    }
    holdPose(pet, 'lie', angleToCamera(pet));
    yield seconds(2.5);
  },
  *talk(pet) {
    pet.pat = 0;
    const q = spotInFront(pet);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    setStatus(pet, 'telling you something');
    for (let i = 0; i < 4; i++) {
      holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
      pet.open(0.35);
      sound.voice(pet);
      emitParticles('note', pet.headPos().add(vec3(0, 0.2, 0)), 1);
      pet.headTiltTimer = 0.5;
      pet.headTiltAngle = i % 2 ? 0.3 : -0.3;
      yield seconds(1.2);
      if (pet.pat > 0.3) {
        pet.pat = 0;
        pet.delight = 0.9;
        changeNeed(pet, 'joy', 7);
        say('You and ' + pet.data.name + ' are having a proper chat.');
      }
    }
    yield seconds(1);
  },
  present: presentAlone,
  /* outdoors, on their own */ digs: digSomewhere,
  chasew: chasewAlone,
  stick: stickAlone,
  *rollo(pet) {
    const q = freeSpot(pet, randomBetween(3, -3), randomBetween(1.6, -1));
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    setStatus(pet, 'rolling about');
    holdPose(pet, 'sniff');
    yield seconds(0.6);
    holdPose(pet, 'lie');
    yield seconds(0.5);
    pet.sideRollAngle = pet.model.cat ? 1.6 : 2.8;
    for (let i = 0; i < 7; i++) {
      pet.wiggleTimer = 0.4;
      emitParticles(season.isWinter ? 'snow' : 'leaf', vec3(pet.pos.x, 0.2, pet.pos.z), 1, {
        z: 0.08,
        g: 2.5,
      });
      yield seconds(0.45);
    }
    pet.sideRollAngle = 0;
    yield seconds(0.8);
    holdPose(pet, 'stand');
    pet.shake2 = 0.7;
    changeNeed(pet, 'joy', 7);
    yield seconds(0.9);
  },
  *munch(p) {
    setStatus(p, 'nibbling the grass');
    holdPose(p, 'eat', clearYaw(p, p.yaw), null);
    for (let i = 0; i < 5; i++) {
      sound.crunch();
      yield seconds(0.5);
    }
    holdPose(p, 'snoop');
    yield seconds(1);
  },
};

export function setup() {
  Object.assign(SOLO_HABITS, moreSoloHabits);
}
