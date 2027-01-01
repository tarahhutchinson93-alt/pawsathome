/** Pets meeting the other creatures around them, each in their own way. */
import { remark } from '../behavior/remark.js';
import { angleTo, setStatus } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { sound } from '../../audio/sound-effects.js';
import { ANIMAL_NAMES, FLIGHTY } from '../../config/own-ways.js';
import { vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { ANIMAL_VOICES, animalSpeak } from '../../creatures/animal-behavior.js';
import { visitor } from '../../creatures/visitors.js';
import { emitParticles } from '../../engine/particles.js';
import { OUTINGS } from '../../outings/destinations.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

/** How far short of the animal each kind of pet stops. */
const STAND_OFF = { friend: 0.8, watcher: 1.6, chaser: 1.9, shy: 2.8 };

/** Everything alive and in sight that is not one of the pets. */
export function animalsAround() {
  if (session.place !== 'yard') return [];
  const here = (OUTINGS[session.outingKey]?.crit ?? []).filter((c) => c.o.visible && ANIMAL_NAMES[c.k]);
  if (visitor.on && visitor.o?.visible) here.push({ k: visitor.k, o: visitor.o, isVisiting: true });
  return here;
}

const whereIs = (animal) => animal.o.getWorldPosition(vec3(0, 0, 0));

/** Walks to a spot facing the animal, stopping the given distance short. */
function* goToward(pet, animal, distance, isRushing) {
  const at = whereIs(animal);
  const away = Math.atan2(pet.pos.x - at.x, pet.pos.z - at.z);
  const [x, z] = freeSpot(pet, at.x + Math.sin(away) * distance, at.z + Math.cos(away) * distance);
  walkTo(pet, x, z, isRushing);
  yield untilStill(pet);
}

const lookAtIt = (pet, animal, pose) => holdPose(pet, pose, angleTo(pet, whereIs(animal)), whereIs(animal));

function callBack(animal) {
  if (ANIMAL_VOICES[animal.k]) animalSpeak(animal.k, animal);
}

const MANNERS = {
  *friend(pet, animal, name) {
    yield* goToward(pet, animal, STAND_OFF.friend);
    for (let i = 0; i < 3; i++) {
      lookAtIt(pet, animal, 'snoop');
      pet.wag = 0.6;
      yield seconds(0.9);
    }
    callBack(animal);
    emitParticles('heart', pet.headPos(), 3);
    lookAtIt(pet, animal, pet.model.cat ? 'boop' : 'bow');
    remark(pet, `${pet.data.name} is saying hello to the ${name}.`);
    yield seconds(2.2);
  },
  *watcher(pet, animal, name) {
    yield* goToward(pet, animal, STAND_OFF.watcher);
    remark(pet, `${pet.data.name} could watch that ${name} all day.`);
    for (let i = 0; i < 6; i++) {
      lookAtIt(pet, animal, i < 3 ? 'sit' : 'lie');
      pet.headTiltTimer = 0.8;
      pet.headTiltAngle = i % 2 ? 0.25 : -0.25;
      yield seconds(1.3);
    }
  },
  *chaser(pet, animal, name) {
    yield* goToward(pet, animal, STAND_OFF.chaser);
    lookAtIt(pet, animal, 'crouch');
    pet.wiggleTimer = 1.2;
    yield seconds(1.5);
    const isFlighty = FLIGHTY.includes(animal.k);
    yield* goToward(pet, animal, isFlighty ? 0.2 : STAND_OFF.friend, true);
    if (isFlighty && animal.isVisiting) visitor.flee = 1;
    lookAtIt(pet, animal, 'stand');
    pet.hop(0.22);
    sound.voice(pet);
    callBack(animal);
    remark(
      pet,
      isFlighty
        ? `${pet.data.name} charged, and the ${name} got clean away.`
        : `${pet.data.name} rushed up to the ${name}, who was not impressed.`,
    );
    yield seconds(1.8);
  },
  *shy(pet, animal, name) {
    yield* goToward(pet, animal, STAND_OFF.shy);
    remark(pet, `${pet.data.name} is peeking at the ${name} from a safe distance.`);
    for (let i = 0; i < 3; i++) {
      lookAtIt(pet, animal, 'crouch');
      yield seconds(1.4);
      holdPose(pet, 'sit', angleTo(pet, whereIs(animal)) + 2.2);
      yield seconds(1);
    }
    if (chance(0.5)) {
      lookAtIt(pet, animal, 'sniff');
      callBack(animal);
      yield seconds(1.5);
    }
  },
};

export function* meetAnimal(pet, animal, manners) {
  const name = ANIMAL_NAMES[animal.k];
  setStatus(pet, manners === 'chaser' ? `after the ${name}` : `watching the ${name}`);
  if (animal.isVisiting) visitor.by = pet;
  yield* MANNERS[manners](pet, animal, name);
}
