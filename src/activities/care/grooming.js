/** At the salon: bath, blow dry, brushing, nails, a haircut and a finishing spritz. */
import { GROOMER_CHAT, SALON, SPRITZES, TAPS, TRIMS } from '../../config/care-visits.js';
import { REWARDS } from '../../config/rewards.js';
import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { brush, clippers, dryer } from '../../outings/care/salon-models.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { holdPose } from '../../scripting/script-runner.js';
import { careRooms } from '../../state/care-rooms.js';
import { overTime } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import {
  cheer,
  finish,
  holding,
  hopDown,
  hopUp,
  onPet,
  stroke,
  tapAlong,
  TO_THE_FRONT,
} from './care-visit-kit.js';

const FOAM_PER_SCRUB = 14;
const SPRITZ_PUFFS = 3;
const WAVE_AMOUNT = 0.3;
const JOY_AFTER_A_VISIT = 12;
const FOAM_BONE = 'chest';

function addFoam(pet, bubbles) {
  const bone = pet.bones[FOAM_BONE];
  for (let i = 0; i < FOAM_PER_SCRUB; i++) {
    const bubble = sphere(
      randomBetween(0.085, 0.045),
      matte('#fff', { emissive: '#cfe8f2', emissiveIntensity: 0.25 }),
    );
    const at = onPet(pet, randomBetween(1), randomBetween(1, -1), randomBetween(1.25, 0.4));
    bubble.position.copy(bone.worldToLocal(at));
    bone.add(bubble);
    bubbles.push(bubble);
  }
}

function popFoam(bubbles, count) {
  for (const bubble of bubbles.splice(0, count)) {
    bubble.removeFromParent();
    bubble.geometry.dispose();
  }
}

function* washing(pet) {
  const bubbles = [];
  try {
    pet.undress(true);
    say(`Warm water, coming up. Help scrub ${pet.data.name}!`);
    emitParticles('drop', onPet(pet, 0.5, 0, 2.5), 14, { z: 0.35, g: 4 });
    sound.splash();
    yield seconds(1.2);
    yield* tapAlong('Scrub!', TAPS.scrub, function* () {
      addFoam(pet, bubbles);
      sound.splash();
      emitParticles('bub', onPet(pet, 0.5, 0, 1.6), 5, { z: 0.3 });
      holdPose(pet, 'stand', TO_THE_FRONT, null);
      yield seconds(0.4);
    });
    const perRinse = Math.ceil(bubbles.length / TAPS.rinse);
    yield* tapAlong('Rinse', TAPS.rinse, function* () {
      emitParticles('drop', onPet(pet, randomBetween(1), 0, 2.4), 16, { z: 0.3, g: 4 });
      sound.splash();
      popFoam(bubbles, perRinse);
      yield seconds(0.5);
    });
    pet.shake = 1.4;
    say(`Shake, shake, shake! Coco saw that coming. You did not.`);
    emitParticles('drop', pet.headPos(), 18, { z: 0.6, g: 3 });
    yield seconds(1.5);
    pet.data.clean = 100;
    earnCoins(REWARDS.bath.coins, 'bath');
  } finally {
    popFoam(bubbles, bubbles.length);
    pet.undress(false);
  }
}

/** The dryer is held off to one side and waved up and down, puffing warm air at the pet. */
function* puffing(pet, tool, duration) {
  const size = pet.root.scale.x;
  const reach = (pet.model.L / 2 + pet.model.Rb) * size + WAVE_AMOUNT;
  const height = (pet.model.H + pet.model.Rb) * size;
  yield* overTime(duration, (progress) => {
    tool.position.set(pet.pos.x + reach, height + Math.sin(progress * Math.PI * 4) * 0.18, pet.pos.z + 0.2);
    if (chance(0.25))
      emitParticles('smoke', tool.position.clone().setX(tool.position.x - 0.35), 1, { z: 0.08 });
  });
}

function* drying(pet) {
  yield* holding(dryer(), function* (tool) {
    say('Warm, not hot. Give it a few puffs.');
    yield* puffing(pet, tool, 0.5);
    yield* tapAlong('Dry', TAPS.dry, function* (i) {
      sound.tone(240, 300, 0.7, 'sawtooth', 0.025);
      yield* puffing(pet, tool, 1.6);
      pet.shake = i === 1 ? 0.8 : pet.shake;
      pet.delight = 0.6;
    });
    say(`${pet.data.name} is as fluffy as a cloud.`);
    emitParticles('star', onPet(pet, 0.5, 0, 1.5), 8, { z: 0.3 });
  });
}

function* brushing(pet) {
  yield* holding(brush(), function* (tool) {
    tool.position.copy(onPet(pet, 0.5, 0.5, 1.6));
    say('Long, gentle strokes.');
    yield* tapAlong('Brush', TAPS.brush, function* () {
      yield* stroke(pet, tool, 1.2, (at) => {
        if (chance(0.06)) emitParticles('smoke', at, 1, { z: 0.05 });
      });
      pet.delight = 0.7;
      changeNeed(pet, 'joy', 2);
      emitParticles('star', tool.position, 2, { z: 0.1 });
    });
    changeNeed(pet, 'clean', 15);
    say(
      pet.model.cat ? `${pet.data.name} is purring. Enough to hear over the brush.` : 'Not one tangle left.',
    );
  });
}

const PAWS = ['front left', 'front right', 'back left', 'back right'];

function* nails(pet) {
  yield* holding(clippers(), function* (tool) {
    tool.position.copy(onPet(pet, 0.9, 1.4, -0.6));
    say('Just the very tips. Wait for a calm moment, then snip.');
    yield seconds(1.5);
    yield* tapAlong('Snip', PAWS.length, function* (i) {
      sound.tone(1300, 900, 0.07, 'square', 0.08);
      emitParticles('star', tool.position, 2, { z: 0.05 });
      say(`The ${PAWS[i]} paw is done.`);
      tool.position.copy(onPet(pet, i % 2 ? 0.1 : 0.9, i % 2 ? 1.4 : -1.4, -0.6));
      yield seconds(0.7);
    });
    say(`Four neat paws, and not one complaint from ${pet.data.name}. Well, one.`);
  });
}

function* haircut(pet) {
  const choice = yield* pickOne(
    `What shall we do with ${pet.data.name}’s coat?`,
    TRIMS.map(({ label }) => label),
  );
  const style = TRIMS[choice];
  if ((pet.data.trim ?? 1) !== style.trim) {
    yield* holding(clippers(), function* (tool) {
      let snip = 0;
      yield* stroke(pet, tool, 3.2, (at) => {
        tool.rotation.z = Math.sin(snip) * 0.4;
        if (snip++ % 9 === 0) {
          sound.tone(1500, 1100, 0.04, 'square', 0.05);
          emitParticles('smoke', at.clone().setY(at.y - 0.15), 1, { z: 0.1 });
        }
      });
    });
    pet.data.trim = style.trim;
    pet.coat();
    writeDiary(`${pet.data.name} had a haircut: ${style.label.toLowerCase()}.`);
  }
  emitParticles('star', onPet(pet, 0.5, 0, 1.4), 8, { z: 0.35 });
  say(style.says.replaceAll('{pet}', pet.data.name));
}

function* spritz(pet) {
  const choice = yield* pickOne(
    'Which finishing spritz?',
    SPRITZES.map(([name]) => name),
  );
  for (let i = 0; i < SPRITZ_PUFFS; i++) {
    sound.tone(2200, 1600, 0.15, 'triangle', 0.04);
    emitParticles('bub', onPet(pet, i / (SPRITZ_PUFFS - 1), 0.6, 1.6), 6, { z: 0.25 });
    yield seconds(0.45);
  }
  holdPose(pet, 'sit', TO_THE_FRONT, null);
  pet.delight = 1;
  say(`${pet.data.name} smells ${SPRITZES[choice][1]}.`);
  yield seconds(1.5);
}

/** One visit to one station: up, the job, a pat from Coco, and down again. */
const visit = (station, status, job) =>
  function* (pet) {
    let isUp = false;
    try {
      yield* hopUp(pet, station, status);
      isUp = true;
      yield* job(pet);
      cheer(careRooms.groomer);
      yield seconds(1.4);
      yield* hopDown(pet, station);
      isUp = false;
      say(pick(GROOMER_CHAT).replaceAll('{pet}', pet.data.name));
      yield* finish(pet, 'salonVisit', JOY_AFTER_A_VISIT);
    } finally {
      if (isUp) pet.free = false;
    }
  };

export const bubbleBath = visit(SALON.tub, 'in the bubble bath', washing);
export const blowDry = visit(SALON.table, 'getting a blow dry', drying);
export const brushOut = visit(SALON.table, 'being brushed', brushing);
export const nailTrim = visit(SALON.table, 'having a nail trim', nails);
export const getHaircut = visit(SALON.table, 'getting a haircut', haircut);
export const finishingSpritz = visit(SALON.chair, 'admiring the mirror', spritz);

export function* spaDay(pet) {
  yield* bubbleBath(pet);
  yield* blowDry(pet);
  yield* brushOut(pet);
  yield* nailTrim(pet);
  yield* getHaircut(pet);
  yield* finishingSpritz(pet);
  writeDiary(`${pet.data.name} had a whole spa day.`);
  say(`A whole spa day! ${pet.data.name} is spotless and very pleased about it.`);
}
