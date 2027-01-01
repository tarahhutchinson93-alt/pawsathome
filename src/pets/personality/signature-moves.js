/** The signature habits, acted out. */
import { remark } from '../behavior/remark.js';
import { setStatus } from '../behavior/furniture-use.js';
import { angleToCamera, spotInFront } from './persona-habits.js';
import { sound } from '../../audio/sound-effects.js';
import { sneeze } from '../../audio/voices.js';
import { SIGNATURE_MOVES } from '../../config/own-ways.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

const TILT = 0.42;
const HOP = 0.14;
const SIGH = { roll: 1.45, forSeconds: 3.5 };

const faceYou = (pet, pose) => holdPose(pet, pose, angleToCamera(pet), camera3d.position);

function tiltHead(pet, side) {
  pet.headTiltTimer = 1.4;
  pet.headTiltAngle = side * TILT;
}

const MOVES = {
  *tippy(pet) {
    faceYou(pet, 'stand');
    for (let i = 0; i < 6; i++) {
      pet.hop(HOP / 2);
      pet.delight = 1;
      yield seconds(0.32);
    }
  },
  *talker(pet) {
    faceYou(pet, 'sit');
    for (let i = 0; i < 3; i++) {
      pet.open(0.4);
      sound.voice(pet);
      tiltHead(pet, i % 2 ? 1 : -1);
      emitParticles('note', pet.headPos(), 1);
      yield seconds(1.1);
    }
  },
  *tilter(pet) {
    faceYou(pet, 'sit');
    for (const side of [1, -1, 1]) {
      tiltHead(pet, side);
      yield seconds(1.2);
    }
  },
  *twirler(pet) {
    faceYou(pet, 'stand');
    for (let i = 0; i < 2; i++) {
      pet.spinT = 1;
      pet.delight = 1;
      yield seconds(1.3);
    }
    faceYou(pet, 'bow');
    yield seconds(0.8);
  },
  *pawer(pet) {
    const [x, z] = spotInFront(pet);
    walkTo(pet, x, z);
    yield untilStill(pet);
    for (let i = 0; i < 3; i++) {
      faceYou(pet, 'shake');
      yield seconds(0.7);
      faceYou(pet, 'sit');
      yield seconds(0.4);
    }
  },
  *flopper(pet) {
    faceYou(pet, 'lie');
    yield seconds(0.6);
    pet.sideRollAngle = SIGH.roll;
    yield seconds(1);
    pet.open(0.6);
    sound.tone(420, 210, 0.7, 'sine', 0.05);
    yield seconds(SIGH.forSeconds);
    pet.sideRollAngle = 0;
    yield seconds(1);
  },
  *bower(pet) {
    for (const turn of [-0.9, 0, 0.9]) {
      holdPose(pet, 'bow', angleToCamera(pet) + turn);
      pet.delight = 0.7;
      yield seconds(1.2);
    }
  },
  *sneezer(pet) {
    for (let i = 0; i < 3; i++) {
      faceYou(pet, 'bow');
      sneeze(pet);
      pet.hop(HOP);
      yield seconds(0.7);
    }
    faceYou(pet, 'stand');
    sound.voice(pet);
    yield seconds(0.8);
  },
  *bumper(pet) {
    const [x, z] = spotInFront(pet);
    walkTo(pet, x, z);
    yield untilStill(pet);
    for (let i = 0; i < 2; i++) {
      faceYou(pet, 'boop');
      sound.trill();
      emitParticles('heart', pet.headPos(), 2);
      yield seconds(1.2);
    }
  },
  *sideways(pet) {
    for (let i = 0; i < 4; i++) {
      holdPose(pet, 'arch', angleToCamera(pet) + (i % 2 ? 1.4 : -1.4));
      pet.hop(HOP);
      yield seconds(0.6);
    }
  },
  *baker(pet) {
    faceYou(pet, 'knead');
    for (let i = 0; i < 3; i++) {
      sound.purr();
      pet.slowBlink();
      yield seconds(1.8);
    }
  },
};

export function* showSignature(pet, move) {
  setStatus(pet, SIGNATURE_MOVES[move].n.toLowerCase());
  remark(pet, `${pet.data.name} ${SIGNATURE_MOVES[move].d}.`);
  try {
    yield* MOVES[move](pet);
  } finally {
    pet.sideRollAngle = 0;
  }
}
