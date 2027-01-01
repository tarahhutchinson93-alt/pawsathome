/** At the clinic: checking in, weighing, checkups, boosters, teeth, X-rays and helping out. */
import {
  CASES,
  DOCTOR_CHAT,
  HEARTBEATS,
  TAPS,
  VET,
  XRAY_PARTS,
  XRAY_QUESTIONS,
} from '../../config/care-visits.js';
import { AILMENTS, HEALTH_QUIZ } from '../../config/care-needs.js';
import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera } from '../../outings/beach.js';
import { lightUp, sticker, toothbrush } from '../../outings/care/vet-models.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { TOOLS } from '../../outings/care/care-looks-models.js';
import { ailmentOf, chartOf, cure, setTroublesOff, today } from '../../pets/care/care-needs.js';
import { careOf } from '../../pets/care/special-needs.js';
import { adultScale, petScale, seniorAmount, weightOf } from '../../pets/growth/life-stages.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { saveGame } from '../../save/game-save.js';
import { careRooms } from '../../state/care-rooms.js';
import { celebrate, overTime, shuffled, tapInTime, walkAllTheWay } from '../activity-kit.js';
import { borrowGuest, freeGuests } from '../cafe/cafe-kit.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { pickOne } from '../outings/countryside-activities.js';
import { cheer, finish, holding, hopDown, hopUp, onPet, tapAlong, TO_THE_FRONT } from './care-visit-kit.js';

const POUNDS_PER_KILO = 2.2046;
const WEIGHTS_KEPT = 8;
const LOW_NEED = 45;
const SENIOR = 0.25;
const JOY = { visit: 10, checkIn: 8, xrayEach: 2 };
/** A change smaller than this many pounds is no change. */
const SAME_WEIGHT = 0.5;
const CUDDLE_SECONDS = 4;
const TREAT_FOOD = 4;
const CHARTED_ENTRIES = 3;

/** Young pets weigh much less than they will: weight grows with the cube of their size. */
export const poundsOf = (data) =>
  weightOf(data.breed) * Math.min(1, petScale(data) / adultScale(data.breed)) ** 3 * POUNDS_PER_KILO;

const pounds = (value) => `${value < 10 ? value.toFixed(1) : Math.round(value)} lb`;

function* checkIn(pet) {
  const { x, z } = VET.desk;
  frameActivity(pet, () => [x, 0.85, z + 0.4, 3.4, 4.4, 0.2, 0]);
  setStatus(pet, 'checking in');
  yield* walkAllTheWay(pet, x + 1.55, z + 1);
  holdPose(pet, 'sit', Math.PI * 1.25, careRooms.doctor.headPos());
  yield seconds(0.8);
  sound.voice(careRooms.doctor);
  cheer(careRooms.doctor);
  say(pick(DOCTOR_CHAT).replaceAll('{pet}', pet.data.name));
  emitParticles('star', pet.headPos(), 3);
  yield seconds(2.6);
  yield* celebrate(pet, JOY.checkIn);
}

/** Up onto a station and down again, whatever happens in between. */
const visit = (station, status, job) =>
  function* (pet) {
    let isUp = false;
    try {
      yield* hopUp(pet, station, status);
      isUp = true;
      yield* job(pet);
      cheer(careRooms.doctor);
      yield seconds(1.2);
      yield* hopDown(pet, station);
      isUp = false;
      yield* finish(pet, 'vetVisit', JOY.visit);
    } finally {
      if (isUp) pet.free = false;
    }
  };

function* weighing(pet) {
  say('Hold still on the scale…');
  yield seconds(1.5);
  const chart = chartOf(pet);
  const now = poundsOf(pet.data);
  const last = chart.weights.at(-1);
  chart.weights = [...chart.weights, [today(), +now.toFixed(1)]].slice(-WEIGHTS_KEPT);
  sound.tone(880, 1320, 0.25, 'sine', 0.12);
  const change = last ? now - last[1] : 0;
  const note =
    Math.abs(change) < SAME_WEIGHT
      ? last
        ? ' Holding steady.'
        : ''
      : change > 0
        ? ' Growing nicely!'
        : ' A little lighter.';
  say(`${pet.data.name} weighs ${pounds(now)}.${note}`);
  yield seconds(3);
}

/** What Dr. Maple noticed, worst first. */
function findings(pet) {
  const { data } = pet;
  const notes = [
    [data.food, 'could do with a good meal'],
    [data.water, 'is a bit thirsty'],
    [data.energy, 'needs a proper nap'],
    [data.clean, 'would love a trip to the salon'],
    [data.joy, 'could use some playtime with you'],
  ]
    .filter(([level]) => level < LOW_NEED)
    .sort(([a], [b]) => a - b)
    .map(([, note]) => note);
  return notes;
}

function advice(pet) {
  const need = careOf(pet.data);
  if (need.tip) return need.tip;
  if (seniorAmount(pet.data) > SENIOR)
    return 'For a senior: soft beds, short gentle walks and lots of company.';
  return pet.model.cat
    ? 'Keep up the fresh water, scratching posts and play.'
    : 'Keep up the walks, fresh water and sniffing time.';
}

function* examining(pet) {
  say('First, the heart. Listen with Dr. Maple.');
  yield seconds(1.2);
  for (let i = 0; i < HEARTBEATS; i++) {
    sound.tone(110, 70, 0.12, 'sine', 0.22);
    sound.tone(90, 60, 0.12, 'sine', 0.18, 0.18);
    emitParticles('heart', onPet(pet, 0.75, 0.9, 0.4), 1, { z: 0.05 });
    yield seconds(pet.model.cat ? 0.45 : 0.65);
  }
  say('Lub-dub, lub-dub. A very good heart.');
  yield seconds(1.6);
  yield* tapAlong('Check the ears', 1, function* () {
    holdPose(pet, 'stand', TO_THE_FRONT, null);
    emitParticles('star', pet.headPos(), 4, { z: 0.15 });
    say('Two ears. Both excellent. Both ticklish.');
    yield seconds(1.6);
  });
  yield* tapAlong('Check the teeth', 1, function* () {
    pet.open(0.8);
    say('Say “aah”… lovely teeth.');
    yield seconds(1.6);
  });
  const notes = findings(pet);
  chartOf(pet).checkup = today();
  const ailment = ailmentOf(pet);
  if (ailment) {
    say(`Dr. Maple spots something: ${pet.data.name} ${ailment.notice}. Let’s treat it.`);
    yield seconds(2.5);
    yield* treating(pet);
    return;
  }
  say(
    notes.length
      ? `Dr. Maple says ${pet.data.name} ${notes.join(', and ')}.`
      : `A clean bill of health! ${pet.data.name} is doing wonderfully.`,
  );
  yield seconds(3.5);
  say(advice(pet));
  writeDiary(`${pet.data.name} had a checkup with Dr. Maple.`);
  yield seconds(3.5);
}

function* boosting(pet) {
  say(`A quick booster to stay healthy. Comfort ${pet.data.name} while Dr. Maple counts.`);
  holdPose(pet, 'sit', TO_THE_FRONT, null);
  yield seconds(2);
  for (const count of ['One…', 'Two…']) {
    say(count);
    yield seconds(0.9);
  }
  const wasComforted = yield* tapInTime('Give a cuddle', CUDDLE_SECONDS);
  emitParticles('heart', pet.headPos(), wasComforted ? 6 : 2);
  chartOf(pet).booster = today();
  say(wasComforted ? 'Three! All done, and barely noticed.' : 'Three! All done. A treat makes it better.');
  changeNeed(pet, 'food', TREAT_FOOD);
  yield seconds(1.8);
  yield* holding(sticker(), function* (badge) {
    say(`${pet.data.name} earned a “So brave” sticker.`);
    yield* overTime(1.6, (progress) => {
      badge.position.copy(onPet(pet, 0.85, 0, 3.2 - progress * 1.6));
      badge.rotation.y = progress * Math.PI * 4;
    });
    yield seconds(1);
  });
}

function* brushingTeeth(pet) {
  yield* holding(toothbrush(), function* (tool) {
    // just under the tip of the nose, whatever the size of the head
    const mouth = () => {
      const { nose, B } = pet.model;
      const tip = vec3(nose.x, nose.y, nose.z).sub(vec3(...B.head));
      return pet.bones.head.localToWorld(tip).add(vec3(0.05, -0.05, 0.03));
    };
    tool.position.copy(mouth());
    say('Little circles. Pet toothpaste tastes like chicken.');
    yield* tapAlong('Brush', TAPS.teeth, function* () {
      pet.open(0.5);
      const from = mouth();
      yield* overTime(0.9, (progress) => {
        tool.position.copy(from);
        tool.position.x += Math.sin(progress * Math.PI * 6) * 0.08;
      });
      emitParticles('bub', tool.position, 3, { z: 0.06 });
    });
    emitParticles('star', pet.headPos(), 6, { z: 0.2 });
    say(`What a smile, ${pet.data.name}!`);
    yield seconds(1.5);
  });
}

export function* xrayPeek(pet) {
  const { x, z } = VET.xray;
  let score = 0;
  try {
    frameActivity(pet, () => [x - 0.1, 1.15, z + 0.2, 2.8, 3.7, 0.22, 0]);
    setStatus(pet, 'looking at X-rays');
    yield* walkAllTheWay(pet, x - 1.35, z + 1.1);
    holdPose(pet, 'sit', Math.PI * 0.8, vec3(x, 1.35, z));
    say('Here is a picture of the bones inside. Name the part in the ring.');
    yield seconds(2.5);
    for (const part of shuffled(XRAY_PARTS).slice(0, XRAY_QUESTIONS)) {
      lightUp(careRooms.screen, part.name);
      const names = shuffled(XRAY_PARTS.map(({ name }) => name));
      const choice = yield* pickOne('Which part is this?', names);
      const isRight = names[choice] === part.name;
      score += isRight ? 1 : 0;
      if (isRight) sound.coin();
      say(isRight ? `Yes, the ${part.name.toLowerCase()}!` : `That one is the ${part.name.toLowerCase()}.`);
      yield seconds(1.6);
    }
    cheer(careRooms.doctor);
    say(
      score === XRAY_QUESTIONS
        ? 'Three out of three. Junior vet material!'
        : `${score} out of ${XRAY_QUESTIONS}. Bones are tricky!`,
    );
    yield seconds(1.5);
    yield* finish(pet, 'vetVisit', JOY.visit + score * JOY.xrayEach);
  } finally {
    lightUp(careRooms.screen);
  }
}

export function* helpTheDoctor(pet) {
  const guest = freeGuests(pet)[0];
  const crew = guest ? [borrowGuest(guest)] : [];
  const name = guest ? guest.data.name : 'Teddy';
  const fill = (text) => text.replaceAll('{guest}', name);
  const { x, z } = VET.table;
  try {
    frameActivity(pet, () => [x, 0.6, z + 0.9, 3.4, 4.4, 0.2, 0]);
    setStatus(pet, 'helping Dr. Maple');
    yield* walkAllTheWay(pet, x - 1.4, z + 1.3);
    holdPose(pet, 'sit', Math.PI / 2, null);
    if (guest) {
      walkTo(guest, x + 0.5, z + 1.4);
      yield untilStill(guest);
      holdPose(guest, 'sit', angleTowardCamera(guest), null);
    }
    const chosen = pick(CASES);
    const options = shuffled(chosen.choices);
    const choice = yield* pickOne(`${fill(chosen.says)} What helps?`, options);
    if (options[choice] === chosen.choices[0]) {
      if (guest) {
        guest.delight = 1;
        emitParticles('heart', guest.headPos(), 5);
      }
      say(fill(chosen.thanks));
    } else {
      say(`Hmm, Dr. Maple suggests: ${chosen.choices[0].toLowerCase()}.`);
    }
    cheer(careRooms.doctor);
    yield seconds(2.5);
    yield* finish(pet, 'vetVisit', JOY.visit);
  } finally {
    releaseCrew(crew);
  }
}

/** Tools are drawn a little large, so they can be seen on a phone. */
const TOOL_SIZE = 1.5;

/** The steps for one trouble, then a question about looking after them at home. */
function* treating(pet) {
  const ailment = ailmentOf(pet);
  for (const [button, times, done, toolName] of ailment.steps) {
    const work = function* (tool) {
      tool?.scale.setScalar(TOOL_SIZE);
      yield* tapAlong(button, times, function* (i) {
        if (toolName === 'heartbeat') sound.tone(110, 70, 0.12, 'sine', 0.22);
        else sound.pop();
        if (tool) {
          yield* overTime(0.6, (progress) => {
            tool.position.copy(onPet(pet, 0.9, 0.9, 0.3));
            tool.position.x += Math.sin(progress * Math.PI * 4) * 0.08;
            tool.rotation.y = i + progress;
          });
        }
        emitParticles('star', onPet(pet, 0.85, 0.6, 0.8), 2, { z: 0.08 });
        pet.delight = 0.4;
        yield seconds(0.3);
      });
      say(done);
      yield seconds(1.8);
    };
    if (toolName) yield* holding(TOOLS[toolName](), work);
    else yield* work(null);
  }
  const [question, choices] = ailment.after;
  const options = shuffled(choices);
  const choice = yield* pickOne(question, options);
  say(
    options[choice] === choices[0]
      ? 'Exactly right.'
      : `Dr. Maple says: ${choices[0].toLowerCase()} is best.`,
  );
  yield seconds(1.8);
  writeDiary(`Dr. Maple treated ${pet.data.name}: ${ailment.name.toLowerCase()}.`);
  cure(pet);
  emitParticles('heart', pet.headPos(), 6);
  say(`All better! ${pet.data.name} earned a “So brave” sticker.`);
  yield seconds(2);
}

/** Tell the doctor what you saw. Any answer gets there, with a little help. */
function* describing(pet) {
  const ailment = ailmentOf(pet);
  const others = shuffled(Object.values(AILMENTS).filter((other) => other !== ailment)).slice(0, 2);
  const options = shuffled([ailment, ...others]);
  const choice = yield* pickOne(
    `What have you noticed about ${pet.data.name}?`,
    options.map(({ clue }) => clue),
  );
  say(
    options[choice] === ailment
      ? 'Good noticing. That helps a lot.'
      : `Dr. Maple looks closely: “I think it is more like this: ${ailment.clue.toLowerCase()}.”`,
  );
  yield seconds(2.4);
}

export function* treatTrouble(pet) {
  if (!ailmentOf(pet)) {
    holdPose(pet, 'sit', TO_THE_FRONT, null);
    say(`${pet.data.name} is feeling fine. Nothing to treat today.`);
    yield seconds(3);
    return;
  }
  yield* visit(VET.table, 'seeing Dr. Maple', function* (patient) {
    yield* describing(patient);
    yield* treating(patient);
  })(pet);
}

export function* healthQuiz(pet) {
  frameActivity(pet, () => [VET.desk.x, 0.85, VET.desk.z + 0.4, 3.4, 4.4, 0.2, 0]);
  setStatus(pet, 'learning about pet care');
  yield* walkAllTheWay(pet, VET.desk.x + 1.55, VET.desk.z + 1);
  holdPose(pet, 'sit', Math.PI * 1.25, careRooms.doctor.headPos());
  let score = 0;
  for (const [question, choices] of shuffled(HEALTH_QUIZ).slice(0, XRAY_QUESTIONS)) {
    const options = shuffled(choices);
    const choice = yield* pickOne(question, options);
    const isRight = options[choice] === choices[0];
    score += isRight ? 1 : 0;
    if (isRight) sound.coin();
    say(isRight ? 'That’s right!' : `The safe answer: ${choices[0].toLowerCase()}.`);
    yield seconds(2.2);
  }
  cheer(careRooms.doctor);
  say(`${score} out of ${XRAY_QUESTIONS}. Dr. Maple is proud of you.`);
  yield seconds(1.5);
  yield* finish(pet, 'vetVisit', JOY.visit);
}

/** Surprise troubles can be turned off, for anybody who would rather not have them. */
export function* chooseTroubles(pet) {
  holdPose(pet, 'sit', TO_THE_FRONT, null);
  const choice = yield* pickOne('Should pets sometimes feel poorly?', [
    'Yes, now and then',
    'No, keep them well',
  ]);
  setTroublesOff(choice === 1);
  if (choice === 1) cure(pet);
  say(choice === 1 ? 'No more surprise sniffles.' : 'Dr. Maple will be here if anything comes up.');
  yield seconds(2.5);
}

export function* readChart(pet) {
  const { health } = pet.data;
  holdPose(pet, 'sit', TO_THE_FRONT, null);
  if (!health?.weights?.length && !health?.checkup && !health?.history?.length) {
    say(`${pet.data.name}’s chart is empty. Try the scale or a checkup.`);
  } else {
    const weights = (health.weights ?? [])
      .slice(-CHARTED_ENTRIES)
      .map(([day, value]) => `${day}: ${pounds(value)}`);
    say(
      [
        `${pet.data.name}’s chart.`,
        weights.length ? `Weight, ${weights.join(', ')}.` : '',
        health.checkup ? `Last checkup ${health.checkup}.` : '',
        health.booster ? `Last booster ${health.booster}.` : '',
        health.history?.length
          ? `Treated for ${health.history.map(([, name]) => name.toLowerCase()).join(', ')}.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
    );
  }
  saveGame();
  yield seconds(randomBetween(5, 4.5));
}

export const weighIn = visit(VET.scale, 'on the scale', weighing);
export const checkup = visit(VET.table, 'having a checkup', examining);
export const booster = visit(VET.table, 'being very brave', boosting);
export const toothCare = visit(VET.table, 'having teeth brushed', brushingTeeth);
export { checkIn };
