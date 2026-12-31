/** The stops for listening, tasting, planting and making something pretty. */
import { sound } from '../../audio/sound-effects.js';
import {
  BOUQUET,
  CAMP,
  DRUM_TUNE,
  GARDENING,
  HOOTS,
  ICE_CREAM,
  OPEN_MIC,
  PARROT,
  PRINTS,
} from '../../config/outing-stops.js';
import { color, pick, vec3 } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { group } from '../../engine/shapes.js';
import { changeNeed, say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import {
  BEDS,
  BLOOMS,
  CONE_SPOT,
  CROP_NAMES,
  DRUMS,
  FLAVORS,
  FOOTPRINTS,
  bloomModel,
  cropModel,
  drawPrint,
  iceCreamCone,
  scoop,
  sproutModel,
} from '../../outings/stops/stop-models.js';
import { STOPS } from '../../outings/stops/index.js';
import { angleTo, mouthAt } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import {
  leapDown,
  leapOnto,
  overTime,
  playNotes,
  shuffled,
  tapInTime,
  walkAllTheWay,
} from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { finishStop, pointAt, setDown, visitStop } from './stop-kit.js';

const putAway = (model) => {
  model.removeFromParent();
  model.traverse((part) => part.geometry?.dispose());
};

export function* playDrums(pet) {
  const { drums } = yield* visitStop(pet, 'drums', 'playing the drums', [0, 1.2], [0.6, 4.2, 5.2]);
  const tune = [];
  let next = -1;
  const press = (i) => {
    const drum = drums[i];
    sound.tone(DRUMS[i].note, DRUMS[i].note, 0.32, 'triangle', 0.15);
    sound.tone(DRUMS[i].note / 2, DRUMS[i].note / 2, 0.2, 'sine', 0.1);
    emitParticles('note', drum.getWorldPosition(vec3(0, 0, 0)).add(vec3(0, 0.35, 0)), 1);
    drum.scale.y = 0.6;
  };
  const rise = () => drums.forEach((drum) => (drum.scale.y += (1 - drum.scale.y) * DRUM_TUNE.rise));
  try {
    say('Five mushrooms, five notes. Make up a tune!');
    showGameButtons(DRUMS.map(({ name }, i) => [name, () => (next = i)]));
    for (
      let idle = 0;
      tune.length < DRUM_TUNE.notes && idle < DRUM_TUNE.patience;
      idle += clock.frameSeconds
    ) {
      rise();
      if (next >= 0) {
        const { x, z, height } = DRUMS[next];
        const top = pointAt('drums', x, height + 0.12, z);
        const drum = next;
        next = -1;
        idle = 0;
        yield* leapOnto(pet, top.x, top.y, top.z);
        press(drum);
        tune.push(drum);
        pet.wantYaw = angleTowardCamera(pet);
      }
      yield seconds(0);
    }
    hideGameButtons();
    const down = pointAt('drums', 0, 0, 1.3);
    yield* leapDown(pet, down.x, down.z);
    holdPose(pet, 'sit', Math.PI, null);
    if (tune.length) {
      say('Listen… the woods are playing it back!');
      yield seconds(0.8);
      for (const drum of tune) {
        press(drum);
        pet.headTiltTimer = 0.4;
        yield* overTime(0.32, rise);
      }
    }
    yield* finishStop(pet, 'drums', Math.floor(tune.length / DRUM_TUNE.notesPerCoin));
  } finally {
    drums.forEach((drum) => (drum.scale.y = 1));
    hideGameButtons();
  }
}

export function* countHoots(pet) {
  const { owl, wings } = yield* visitStop(pet, 'owl', 'listening to the owl', [-0.95, 1.5], [1.15, 4.1, 5]);
  let right = 0;
  try {
    for (let round = 0; round < HOOTS.rounds; round++) {
      holdPose(pet, 'sit', angleTo(pet, pointAt('owl', 0, 0, 0)), owl.getWorldPosition(vec3(0, 0, 0)));
      const hoots = HOOTS.fewest + round + ((Math.random() * HOOTS.extra) | 0);
      say(round ? 'Again. Listen…' : 'Shh. The owl is about to say something.');
      yield seconds(1.2);
      for (let i = 0; i < hoots; i++) {
        sound.tone(390, 330, 0.3, 'sine', 0.2);
        emitParticles('note', owl.getWorldPosition(vec3(0, 0, 0)).add(vec3(0.1, 0.35, 0.2)), 1);
        const gap = HOOTS.gap + Math.random() * HOOTS.gapVaries;
        yield* overTime(gap, (t) => {
          const lift = Math.sin(t * Math.PI);
          owl.scale.setScalar(1 + lift * 0.08);
          wings.forEach((wing, side) => (wing.rotation.z = (side ? 1 : -1) * lift * 0.5));
        });
      }
      const answers = [hoots - 1, hoots, hoots + 1];
      const answer = yield* pickOne('How many hoots was that?', answers.map(String));
      if (answers[answer] === hoots) {
        right++;
        sound.coin();
        pet.delight = 1;
        emitParticles('star', pet.headPos(), 3);
        say('The owl nods. Wise answer.');
      } else say(`The owl blinks slowly. It was ${hoots}.`);
      yield seconds(1.3);
    }
    yield* finishStop(pet, 'owl', right * 2);
  } finally {
    owl.scale.setScalar(1);
    wings.forEach((wing) => (wing.rotation.z = 0));
  }
}

const CAMP_STORIES = [
  'Once there was a marmot who saved every shiny pebble for the moon.',
  'They say the deer dance here when nobody is looking.',
  'One small dog barked at the mountain, and the mountain said hello back.',
  'A cat once climbed so high that she sat down on a cloud for a nap.',
];

export function* campOut(pet) {
  const { tent } = yield* visitStop(pet, 'camp', 'camping', [0.7, 0.9], [0.65, 4.4, 5.4]);
  if (tent.scale.y < 1) {
    say('First the tent. Pull the rope together!');
    for (let pull = 1; pull <= CAMP.pulls; pull++) {
      holdPose(pet, 'gnaw', angleTo(pet, pointAt('camp', -0.3, 0, -0.5)), null);
      yield* tapInTime('Pull!', 5);
      const from = tent.scale.y;
      sound.tone(150, 260, 0.2, 'triangle', 0.12);
      yield* overTime(0.45, (t) => (tent.scale.y = from + (0.22 + pull * 0.26 - from) * t));
    }
    tent.scale.y = 1;
    sound.coin();
    pet.delight = 1;
  }
  const door = pointAt('camp', -0.3, 0, 0.75);
  yield* walkAllTheWay(pet, door.x, door.z);
  pet.free = true;
  const inside = pointAt('camp', -0.3, 0.05, -0.25);
  const outside = pet.pos.clone();
  yield* overTime(0.9, (t) => pet.pos.lerpVectors(outside, inside, t));
  holdPose(pet, 'lie', 0.35, null);
  const answer = yield* pickOne('Snug as can be. What now?', [
    'Tell a story',
    'Listen to the fire',
    'Take a nap',
  ]);
  if (answer === 0) say(pick(CAMP_STORIES));
  else
    say(
      answer === 1
        ? 'Crackle, pop. Warm paws.'
        : `${pet.data.name} is asleep before you finish the sentence.`,
    );
  if (answer === 2) holdPose(pet, 'sleep');
  for (let i = 0; i < CAMP.sparks; i++) {
    emitParticles(
      answer === 2 ? 'z' : 'star',
      pointAt('camp', Math.random() * 2 - 1, 0.6 + Math.random(), 0.4),
      1,
      { z: 0.09 },
    );
    sound.tone(90 + Math.random() * 60, 60, 0.04, 'square', 0.02);
    changeNeed(pet, 'energy', 3);
    yield seconds(0.9);
  }
  holdPose(pet, 'stretch');
  yield seconds(1);
  setDown(pet);
  yield* walkAllTheWay(pet, door.x + 0.6, door.z);
  yield* finishStop(pet, 'camp', 2);
}

const TOPPINGS = [
  { name: 'Biscuit crumbs', color: '#a9744a' },
  { name: 'Berry sauce', color: '#d9435f' },
  { name: 'Coconut flakes', color: '#ffffff' },
];

export function* buildIceCream(pet) {
  yield* visitStop(pet, 'icecream', 'choosing ice cream', [-0.5, 1.25], [0.85, 3.9, 4.8]);
  const cone = iceCreamCone();
  cone.position.copy(pointAt('icecream', ...CONE_SPOT));
  const chosen = [];
  try {
    scene.add(cone);
    holdPose(pet, 'sit', Math.PI - 0.5, null);
    say('Everything here is made for pets.');
    for (let i = 0; i < ICE_CREAM.scoops; i++) {
      const answer = yield* pickOne(
        `Scoop number ${i + 1}?`,
        FLAVORS.map(({ name }) => name),
      );
      const flavor = FLAVORS[answer];
      chosen.push(flavor.name.toLowerCase());
      const ball = scoop(flavor.color, i);
      const { y } = ball.position;
      cone.add(ball);
      yield* overTime(0.3, (t) => (ball.position.y = y + (1 - t) * 0.4));
      sound.pop();
      pet.wag = 1;
      pet.lickTimer = 0.4;
    }
    const topping =
      TOPPINGS[
        yield* pickOne(
          'And on top?',
          TOPPINGS.map(({ name }) => name),
        )
      ];
    for (let i = 0; i < ICE_CREAM.crumbs; i++) {
      const crumb = scoop(topping.color, 0);
      crumb.scale.setScalar(0.14);
      crumb.position.set(
        Math.cos(i * 2.4) * 0.055,
        0.405 + Math.sin(i * 1.7) * 0.012,
        Math.sin(i * 2.4) * 0.055,
      );
      cone.add(crumb);
    }
    yield* walkAllTheWay(pet, STOPS.icecream.at[0] + 0.3, STOPS.icecream.at[1] + 1.35);
    const from = cone.position.clone();
    holdPose(pet, 'lick', 0.5, null);
    const inFront = () => mouthAt(pet).add(vec3(Math.sin(pet.yaw) * 0.06, -0.32, Math.cos(pet.yaw) * 0.06));
    yield* overTime(0.6, (t) => cone.position.lerpVectors(from, inFront(), t));
    for (let lick = 0; lick < ICE_CREAM.licks; lick++) {
      yield* overTime(0.42, (t) => {
        cone.position.copy(inFront());
        cone.scale.setScalar(1 - (lick + t) * 0.09);
      });
      sound.crunch();
      if (lick === ICE_CREAM.brainFreezeAt) {
        pet.shake2 = 0.6;
        emitParticles('q', pet.headPos(), 1);
        say('Brain freeze! Worth it.');
      }
    }
    changeNeed(pet, 'food', 8);
    say(
      `${chosen.join(', ')}. ${pet.data.name} would order that again.`.replace(/^./, (first) =>
        first.toUpperCase(),
      ),
    );
    yield* finishStop(pet, 'icecream', 2);
  } finally {
    putAway(cone);
  }
}

export function* growGarden(pet) {
  const { plants, can } = yield* visitStop(pet, 'garden', 'gardening', [0, 0.65], [0.55, 4.2, 5.2]);
  const canHome = can.position.clone();
  let watered = 0;
  try {
    const crop = CROP_NAMES[yield* pickOne('What shall we grow?', CROP_NAMES)];
    for (const plant of plants) [...plant.children].forEach(putAway);
    for (const [i, plant] of plants.entries()) {
      const spot = pointAt('garden', BEDS[i], 0, 0.15);
      yield* walkAllTheWay(pet, spot.x, spot.z);
      holdPose(pet, 'dig', Math.PI, null);
      for (let scratch = 0; scratch < GARDENING.scratches; scratch++) {
        emitParticles('smoke', pointAt('garden', BEDS[i], 0.25, -0.6), 2, { z: 0.08 });
        sound.tone(160, 110, 0.07, 'triangle', 0.07);
        yield seconds(0.25);
      }
      const sprout = sproutModel();
      plant.add(sprout);
      yield* overTime(0.35, (t) => sprout.scale.setScalar(t));
    }
    say('Now water. Tap while the can is over a sprout.');
    for (const [i, plant] of plants.entries()) {
      can.position.set(BEDS[i] - 0.32, 0.55, -0.7);
      holdPose(pet, 'sit', Math.PI, null);
      const isWatered = yield* tapInTime('Pour!', GARDENING.waterWithin);
      if (!isWatered) continue;
      watered++;
      sound.splash();
      yield* overTime(0.6, (t) => {
        can.rotation.z = -Math.sin(t * Math.PI) * 0.7;
        if (Math.random() < 0.4)
          emitParticles('drop', pointAt('garden', BEDS[i], 0.6, -0.65), 1, { z: 0.05, g: 3 });
      });
      const grown = cropModel(crop);
      [...plant.children].forEach(putAway);
      plant.add(grown);
      yield* overTime(0.7, (t) => grown.scale.setScalar(0.15 + 0.85 * Math.sin(t * HALF_PI)));
      sound.tone(440 + i * 70, 620 + i * 70, 0.14, 'triangle', 0.1);
      emitParticles('star', plant.getWorldPosition(vec3(0, 0, 0)).add(vec3(0, 0.5, 0.1)), 2);
    }
    say(
      watered === BEDS.length
        ? `A whole bed of ${crop.toLowerCase()}! Green paws, both of you.`
        : `${crop} for some, sprouts for the rest. They are growing at their own speed.`,
    );
    yield* finishStop(pet, 'garden', watered);
  } finally {
    can.position.copy(canHome);
    can.rotation.z = 0;
  }
}

const PHRASES = [
  { ask: 'Say “hello”', reply: 'Hello! Hello! Pretty hello!', notes: [660, 880] },
  { ask: 'Sing la la la', reply: 'La la la LAAA!', notes: [523, 659, 784, 1047] },
  { ask: 'Ask for a treat', reply: 'Treat! Treat! Not for you. For me.', notes: [784, 784, 587] },
  { ask: 'Tell a joke', reply: 'Who’s there? Who’s there? Who’s there?', notes: [587, 698, 587, 698] },
];

export function* talkWithParrot(pet) {
  const { parrot, wings } = yield* visitStop(
    pet,
    'parrot',
    'chatting with the parrot',
    [0.85, 1.15],
    [1.1, 3.7, 4.6],
  );
  const face = () => angleTo(pet, pointAt('parrot', 0, 0, 0));
  const flap = (t) =>
    wings.forEach(
      (wing, side) =>
        (wing.rotation.z = (side ? 1 : -1) * Math.abs(Math.sin(t * PARROT.flapRate)) * PARROT.flapReach),
    );
  try {
    holdPose(pet, 'sit', face(), parrot.getWorldPosition(vec3(0, 0, 0)));
    for (const phrase of shuffled(PHRASES).slice(0, 2)) {
      const others = PHRASES.filter((other) => other !== phrase).slice(0, 2);
      const options = [phrase, ...others];
      const chosen =
        options[
          yield* pickOne(
            'What do you say to the parrot?',
            options.map(({ ask }) => ask),
          )
        ];
      yield seconds(0.5);
      playNotes(chosen.notes, 0.15, 0.08);
      say(`“${chosen.reply}”`);
      yield* overTime(1, flap);
      yield seconds(0.8);
    }
    const isCat = pet.model.cat;
    yield* tapInTime(isCat ? 'Meow at it!' : 'Bark at it!', 4);
    pet.open(0.3);
    sound.voice(pet);
    yield seconds(0.9);
    sound.tone(isCat ? 720 : 420, isCat ? 520 : 300, 0.2, 'sawtooth', 0.05);
    say(isCat ? '“Meow!” says the parrot, perfectly.' : '“Woof!” says the parrot, perfectly.');
    pet.headTiltTimer = 1.6;
    pet.headTiltAngle = 0.45;
    yield* overTime(1.2, flap);
    yield* finishStop(pet, 'parrot', 2);
  } finally {
    wings.forEach((wing) => (wing.rotation.z = 0));
  }
}

export function* guessFootprints(pet) {
  const { prints } = yield* visitStop(pet, 'prints', 'reading footprints', [-1.35, 0.55], [0.5, 3.9, 4.8]);
  const { at } = STOPS.prints;
  const clear = () => [...prints.children].forEach(putAway);
  let right = 0;
  try {
    frameActivity(pet, () => [at[0] - 0.3, 0.35, at[1] + 0.1, 3.6, 4.5, 0.62, 0]);
    for (const animal of shuffled(FOOTPRINTS).slice(0, PRINTS.rounds)) {
      clear();
      const size = animal.name === 'Elephant' ? PRINTS.big : PRINTS.small;
      for (let i = 0; i < PRINTS.steps; i++) {
        const print = group(drawPrint(animal));
        print.scale.setScalar(size);
        print.position.set(-0.55 + i * 0.36, 0, i % 2 ? 0.24 : -0.2);
        print.rotation.y = PRINTS.heading - HALF_PI;
        prints.add(print);
        sound.tone(150, 110, 0.06, 'triangle', 0.08);
        yield seconds(0.22);
      }
      holdPose(pet, 'sniff', HALF_PI, null);
      const answer = yield* pickOne(
        'Who walked here?',
        FOOTPRINTS.map(({ name }) => name),
      );
      if (FOOTPRINTS[answer] === animal) {
        right++;
        sound.coin();
        pet.delight = 1;
        emitParticles('star', pet.headPos(), 3);
        say(`Yes, ${animal.name.toLowerCase()}! Good nose.`);
      } else say(`A tricky one. That was the ${animal.name.toLowerCase()}.`);
      yield seconds(1.6);
    }
    yield* finishStop(pet, 'prints', right * 2);
  } finally {
    clear();
  }
}

const SONG = [392, 440, 494, 523, 494, 440, 523, 587];

export function* singAtOpenMic(pet) {
  yield* visitStop(pet, 'stage', 'singing on stage', [0, 0.9], [0.95, 4.2, 5.2]);
  const stand = pointAt('stage', -0.08, 0.17, -0.3);
  let sung = 0;
  try {
    yield* leapOnto(pet, stand.x, stand.y, stand.z);
    holdPose(pet, 'sit', 0.35, null);
    say('Tap on the beat. The lights go up…');
    yield seconds(1.2);
    for (const note of SONG) {
      sound.tone(130, 100, 0.09, 'triangle', 0.1);
      const isOnBeat = yield* tapInTime('Sing!', 0.95);
      if (isOnBeat) {
        sung++;
        pet.open(0.35);
        sound.tone(
          note,
          note * 1.02,
          0.34,
          pet.model.cat ? 'triangle' : 'sawtooth',
          pet.model.cat ? 0.14 : 0.05,
        );
        emitParticles('note', pet.headPos(), 2);
        pet.sway = Math.sin(sung) * OPEN_MIC.sway;
      }
      yield seconds(0.18);
    }
    pet.sway = 0;
    sound.yay();
    for (const other of petsHere())
      if (other !== pet && other.pos.distanceTo(pet.pos) < OPEN_MIC.heardWithin) {
        other.look = other.lookAt = pet.headPos();
        other.glanceTimer = 2;
        other.hop(0.12);
        emitParticles('heart', other.headPos(), 1);
      }
    say(
      sung >= OPEN_MIC.loudFrom
        ? 'The whole café is on its feet! Even Toffee.'
        : 'A quiet, tender song. Somebody wiped away a tear.',
    );
    yield seconds(1.4);
    const down = pointAt('stage', 0, 0, 1.1);
    yield* leapDown(pet, down.x, down.z);
    yield* finishStop(pet, 'stage', Math.floor(sung / 2));
  } finally {
    pet.sway = 0;
    setDown(pet);
  }
}

export function* pickBouquet(pet) {
  yield* visitStop(pet, 'flowers', 'picking flowers', [-0.4, 1.2], [0.8, 3.8, 4.7]);
  const bouquet = group();
  const names = [];
  try {
    scene.add(bouquet);
    holdPose(pet, 'sit', Math.PI - 0.5, null);
    for (let i = 0; i < BOUQUET.kinds; i++) {
      const bloom =
        BLOOMS[
          yield* pickOne(
            i ? 'And next to that?' : 'Which flower first?',
            BLOOMS.map(({ name }) => name),
          )
        ];
      names.push(bloom.name.toLowerCase());
      for (const side of [-1, 1]) {
        const flower = bloomModel(bloom.color, BOUQUET.bloomSize);
        flower.position.set(side * 0.05 + (i - 1) * 0.055, 0.02 * i, side * 0.02);
        flower.rotation.z = -(side + i - 1) * BOUQUET.fan;
        bouquet.add(flower);
      }
      bouquet.position.copy(pointAt('flowers', -0.1, 1.35, 0.62));
      sound.pop();
      emitParticles('star', bouquet.position.clone(), 1, { c: color(bloom.color) });
    }
    const from = bouquet.position.clone();
    holdPose(pet, 'sit', 0.3, null);
    yield* overTime(0.6, (t) => bouquet.position.lerpVectors(from, mouthAt(pet), t));
    const friend = petsHere()
      .filter((other) => other !== pet && other.root.visible)
      .sort((a, b) => a.pos.distanceTo(pet.pos) - b.pos.distanceTo(pet.pos))[0];
    const answers = friend ? [`Give it to ${friend.data.name}`, 'Keep it for you'] : ['Keep it for you'];
    bouquet.position.copy(mouthAt(pet));
    const isGift = (yield* pickOne('Who is the bouquet for?', answers)) === 0 && friend;
    holdPose(
      pet,
      'sit',
      isGift ? angleTo(pet, friend.pos) : angleTowardCamera(pet),
      isGift ? null : camera3d.position,
    );
    yield* overTime(1, () => bouquet.position.copy(mouthAt(pet)));
    if (isGift) {
      emitParticles('heart', friend.headPos(), 5);
      friend.delight = 1;
      changeNeed(friend, 'joy', 12);
      say(`${friend.data.name} has never been given ${names[0]} before. Best day!`);
    } else {
      emitParticles('heart', pet.headPos(), 4);
      say(`For you: ${[...new Set(names)].join(', ')}, slightly chewed, with love.`);
    }
    yield* overTime(1.6, () => bouquet.position.copy(mouthAt(pet)));
    yield* finishStop(pet, 'flowers', 2);
  } finally {
    putAway(bouquet);
  }
}
