/** At the salon: bath, blow dry, brushing, nails, a haircut and a finishing spritz. */
import { BOWS, CARE_SCHEDULE, KNOTS_TO_FIND, SHAMPOOS, STAMP_CARD, WATER } from '../../config/care-needs.js';
import { GROOMER_CHAT, SALON, SPRITZES, TAPS } from '../../config/care-visits.js';
import { REWARDS } from '../../config/rewards.js';
import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { scene } from '../../engine/renderer.js';
import { brush, clippers, dryer } from '../../outings/care/salon-models.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { holdPose } from '../../scripting/script-runner.js';
import { fluff, TOOLS } from '../../outings/care/care-looks-models.js';
import { chartOf, markGroomed } from '../../pets/care/care-needs.js';
import { coatOf, coatTypeOf } from '../../pets/care/coat-type.js';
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
const CLUMPS_PER_STROKE = 3;
const CLUMP_SIZE = 1.9;
const PILE_SIDE = { near: 0.35, far: 0.85 };
const STROKES = { short: 3, double: 5, skin: 3 };
const RAKE_FROM_SIDE = 4;

function addFoam(pet, bubbles, color) {
  const bone = pet.bones[FOAM_BONE];
  for (let i = 0; i < FOAM_PER_SCRUB; i++) {
    const bubble = sphere(
      randomBetween(0.085, 0.045),
      matte(color, { emissive: color, emissiveIntensity: 0.15 }),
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
    const [shampoo, color] =
      SHAMPOOS[
        yield* pickOne(
          'Which shampoo?',
          SHAMPOOS.map(([name]) => name),
        )
      ];
    const water = yield* pickOne(
      'How warm should the water be?',
      WATER.map(([name]) => name),
    );
    say(WATER[water][1]);
    yield seconds(2.2);
    pet.undress(true);
    say(`${shampoo} it is. Warm water, coming up. Help scrub ${pet.data.name}!`);
    emitParticles('drop', onPet(pet, 0.5, 0, 2.5), 14, { z: 0.35, g: 4 });
    sound.splash();
    yield seconds(1.2);
    yield* tapAlong('Scrub!', TAPS.scrub, function* () {
      addFoam(pet, bubbles, color);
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
    yield* holding(TOOLS.towel(), function* (towel) {
      towel.position.copy(onPet(pet, 0.5, 0, 1.25));
      towel.scale.setScalar(pet.root.scale.x);
      say('Into a fluffy towel.');
      yield* tapAlong('Rub dry', 3, function* (i) {
        towel.position.copy(onPet(pet, 0.25 + i * 0.25, 0, 1.25));
        pet.delight = 0.8;
        emitParticles('star', towel.position, 3, { z: 0.15 });
        yield seconds(0.4);
      });
    });
    markGroomed(pet);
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

/** Find the knots and tease each one out before brushing. */
function* detangling(pet) {
  const knots = KNOTS_TO_FIND;
  try {
    pet.isBeingDetangled = knots;
    say('A few knots are hiding in there. Tease them out gently.');
    yield* tapAlong('Tease it out', knots, function* (i) {
      pet.isBeingDetangled = knots - 1 - i;
      sound.pop();
      emitParticles('star', onPet(pet, 0.5, 0.9, 1.5), 4, { z: 0.15 });
      pet.delight = 0.5;
      yield seconds(0.7);
    });
  } finally {
    markGroomed(pet);
    delete pet.isBeingDetangled;
  }
}

function* brushing(pet) {
  yield* detangling(pet);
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

/** Loose fur raked out, piling up beside them in their own color. */
function* deshedding(pet, strokes) {
  const clumps = [];
  const M = pet.model;
  const size = pet.root.scale.x;
  try {
    yield* holding(brush(), function* (tool) {
      tool.position.copy(onPet(pet, 0.5, 0.5, 1.6));
      say('The shedding rake gets the loose fur out before it ends up on the sofa.');
      yield* tapAlong('Rake', strokes, function* () {
        yield* stroke(pet, tool, 1.2, () => {});
        for (let i = 0; i < CLUMPS_PER_STROKE; i++) {
          const skin = M.surf([M.Rb * RAKE_FROM_SIDE, M.H + M.Rb * randomBetween(0.6), 0], [-1, 0, 0]);
          const clump = fluff(M, skin);
          clump.scale.setScalar(size * CLUMP_SIZE);
          // they land on the table top, either side of the paws
          const across = (chance(0.5) ? 1 : -1) * randomBetween(PILE_SIDE.far, PILE_SIDE.near);
          clump.position.set(pet.pos.x + across, pet.pos.y + 0.04, pet.pos.z + randomBetween(0.35, -0.15));
          clump.rotation.y = randomBetween(6);
          scene.add(clump);
          clumps.push(clump);
        }
        pet.delight = 0.6;
        sound.pop();
      });
      say(`Look at that pile. It is nearly a second ${pet.data.name}.`);
      yield seconds(2.4);
    });
  } finally {
    for (const clump of clumps) {
      clump.removeFromParent();
      clump.traverse((part) => {
        part.geometry?.dispose();
        part.material?.dispose();
      });
    }
  }
}

function setTrim(pet, trim) {
  if ((pet.data.trim ?? 1) === trim) return false;
  pet.data.trim = trim;
  pet.coat();
  return true;
}

function* cutting(pet, styles) {
  const labels = styles.map((style) => (pet.model.cat && style.catLabel) || style.label);
  const choice = yield* pickOne(`What shall we do with ${pet.data.name}’s coat?`, labels);
  const style = styles[choice];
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
    setTrim(pet, style.trim);
    writeDiary(`${pet.data.name} had a groom: ${labels[choice].toLowerCase()}.`);
  }
  emitParticles('star', onPet(pet, 0.5, 0, 1.4), 8, { z: 0.35 });
  say(style.says.replaceAll('{pet}', pet.data.name));
}

function* skinCare(pet) {
  yield* holding(TOOLS.cloth(), function* (tool) {
    say('No fur to cut here. Bare skin gets oily, so a gentle wipe and some lotion.');
    yield seconds(1.5);
    yield* tapAlong('Wipe', STROKES.skin, function* () {
      tool.position.copy(onPet(pet, 0.5, 0.9, 1.2));
      yield* stroke(pet, tool, 1.2, () => {});
      emitParticles('star', tool.position, 3, { z: 0.12 });
    });
    say(`${pet.data.name} is soft as a warm peach.`);
    yield seconds(1.5);
  });
}

/** The groomer does whatever suits the coat: only some of them are ever cut. */
function* coatCare(pet) {
  const type = coatTypeOf(pet.data);
  const { name, care, styles } = coatOf(pet.data);
  say(`${name}. ${care}`);
  yield seconds(3);
  if (type === 'hairless') {
    yield* skinCare(pet);
    return;
  }
  if (type === 'short' || type === 'double') {
    // coats that are not cut go back to their natural length
    if (type === 'short') setTrim(pet, 1);
    yield* deshedding(pet, type === 'double' ? STROKES.double : STROKES.short);
    writeDiary(`${pet.data.name} was deshedded at the salon.`);
  }
  if (styles) yield* cutting(pet, styles);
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
  yield seconds(2);
  const [, color] =
    BOWS[
      yield* pickOne(
        'A bow to go home in?',
        BOWS.map(([name]) => name),
      )
    ];
  const health = chartOf(pet);
  health.bow = color;
  health.bowFor = color ? CARE_SCHEDULE.bowStays : 0;
  if (color) sound.yay();
  yield seconds(1.5);
}

function* ears(pet) {
  yield* holding(TOOLS.cloth(), function* (tool) {
    say('Soft wipes, only where you can see.');
    yield* tapAlong('Wipe', 4, function* (i) {
      const side = i < 2 ? -1 : 1;
      yield* overTime(0.7, (progress) => {
        tool.position.copy(pet.headPos());
        tool.position.x += side * (0.22 + Math.sin(progress * Math.PI * 4) * 0.04) * pet.root.scale.x;
        tool.position.z += 0.2;
      });
      emitParticles('star', tool.position, 2, { z: 0.05 });
      if (i === 1) say('One clean ear. Now the other.');
    });
    pet.shake = 0.8;
    say(`Both ears done. ${pet.data.name} can hear a treat from here.`);
    yield seconds(1.5);
  });
}

function* pawCare(pet) {
  say('A dab of balm keeps pads soft.');
  yield seconds(1.2);
  yield* tapAlong('Dab', PAWS.length, function* (i) {
    emitParticles('heart', onPet(pet, i % 2 ? 0.1 : 0.9, i % 2 ? 1.2 : -1.2, -1), 2, { z: 0.08 });
    sound.tone(700, 950, 0.1, 'sine', 0.07);
    say(`The ${PAWS[i]} paw is soft and smooth.`);
    yield seconds(0.6);
  });
}

/** Coco stamps the card once a sitting, however many treatments are in it. */
function stampTheCard(pet) {
  if (pet.isOnPackage) return;
  const health = chartOf(pet);
  health.stamps = (health.stamps ?? 0) + 1;
  const filled = health.stamps % STAMP_CARD.size;
  if (filled) {
    say(`${pick(GROOMER_CHAT).replaceAll('{pet}', pet.data.name)} Stamp ${filled} of ${STAMP_CARD.size}.`);
    return;
  }
  earnCoins(STAMP_CARD.coins, 'salonCard');
  say(`The stamp card is full! ${STAMP_CARD.coins} bonus coins.`);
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
      stampTheCard(pet);
      yield* finish(pet, 'salonVisit', JOY_AFTER_A_VISIT);
    } finally {
      if (isUp) pet.free = false;
    }
  };

export const bubbleBath = visit(SALON.tub, 'in the bubble bath', washing);
export const blowDry = visit(SALON.table, 'getting a blow dry', drying);
export const brushOut = visit(SALON.table, 'being brushed', brushing);
export const nailTrim = visit(SALON.table, 'having a nail trim', nails);
export const getHaircut = visit(SALON.table, 'getting their coat done', coatCare);
export const finishingSpritz = visit(SALON.chair, 'admiring the mirror', spritz);
export const earTidy = visit(SALON.table, 'having ears cleaned', ears);
export const pawBalm = visit(SALON.table, 'getting paw care', pawCare);

/** Several treatments in a row, with one stamp at the end. */
function* asOnePackage(pet, treatments) {
  try {
    pet.isOnPackage = true;
    for (const treatment of treatments) yield* treatment(pet);
  } finally {
    delete pet.isOnPackage;
  }
  stampTheCard(pet);
  yield seconds(2);
}

/** The quick one: a wash and a brush. */
export function* washAndBrush(pet) {
  yield* asOnePackage(pet, [bubbleBath, brushOut]);
  say(`${pet.data.name} looks wonderful.`);
}

export function* spaDay(pet) {
  yield* asOnePackage(pet, [
    bubbleBath,
    blowDry,
    brushOut,
    nailTrim,
    pawBalm,
    earTidy,
    getHaircut,
    finishingSpritz,
  ]);
  writeDiary(`${pet.data.name} had a whole spa day.`);
  say(`A whole spa day! ${pet.data.name} is spotless and very pleased about it.`);
}
