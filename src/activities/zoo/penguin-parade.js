/** The penguins follow your pet along the path in a line, and one of them always wanders off. */
import { celebrate, shuffled, walkAllTheWay } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { ZOO_X } from '../../config/zoo.js';
import { seconds } from '../../core/units.js';
import { animalSpeak, strollTo } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { PENGUIN_GATE } from '../../outings/zoo/exhibits/penguin.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { runToward } from '../../pets/social/park-regulars.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { zoo } from '../../state/zoo.js';

const ROUTE = [
  [PENGUIN_GATE.x, -1.3],
  [ZOO_X.penguin - 3.4, 0.3],
  [ZOO_X.penguin - 0.6, 1.2],
  [ZOO_X.penguin + 2.2, 0.3],
  [ZOO_X.penguin + 0.2, -1],
  [PENGUIN_GATE.x, -1.9],
];
const STRAY_AT = [1, 3];
const LEADER_SPEED = 0.62;
const FOLLOW_SPEED = 0.85;
const TRAIL_STEP = 0.1;
const SPACING = 5;
/** Where they stand once they are back behind the fence. */
const HOME_Z = -4.9;
const AT_GATE = 0.35;
const CLOSE_ENOUGH = 0.25;
const TIMING = { lineUp: 3, wanderOff: 1.8, leg: 9, goHome: 5.2, betweenPenguins: 0.4 };
const QUEUE_LENGTH = 20;

export function* penguinParade(pet) {
  const exhibit = zoo.exhibits.penguin;
  const { colony } = exhibit;
  const trail = [];
  let strayIndex = -1;
  let found = 0;
  frameActivity(pet, () => [(pet.pos.x + ZOO_X.penguin) / 2, 0.55, -0.9, 5.4, 5.4, 0.3, 0]);
  setStatus(pet, 'leading the parade');

  const follow = () => {
    const last = trail.at(-1);
    if (!last || Math.hypot(last[0] - pet.pos.x, last[1] - pet.pos.z) > TRAIL_STEP)
      trail.push([pet.pos.x, pet.pos.z]);
    colony.forEach((penguin, i) => {
      if (i === strayIndex) return;
      const [x, z] = trail[Math.max(0, (trail.length - 1 - (i + 1.6) * SPACING) | 0)];
      strollTo(penguin, clock.frameSeconds, FOLLOW_SPEED, x, z);
    });
  };
  const marchTo = function* ([x, z]) {
    for (
      let time = 0;
      time < TIMING.leg && Math.hypot(x - pet.pos.x, z - pet.pos.z) > CLOSE_ENOUGH;
      time += clock.frameSeconds
    ) {
      runToward(pet, x, z, LEADER_SPEED);
      follow();
      yield seconds(0);
    }
    pet.forcedSpeed = 0;
  };
  try {
    yield* walkAllTheWay(pet, PENGUIN_GATE.x, -2.4);
    exhibit.isParading = true;
    // everybody starts by coming out through the gate, whichever side of the fence they were on
    trail.push([PENGUIN_GATE.x, PENGUIN_GATE.z - 0.5]);
    for (let i = 0; i < QUEUE_LENGTH; i++)
      trail.push([PENGUIN_GATE.x, PENGUIN_GATE.z - 0.5 + i * TRAIL_STEP]);
    say(`Everybody line up behind ${pet.data.name}!`);
    animalSpeak('penguin', colony[0], 2);
    for (let time = 0; time < TIMING.lineUp; time += clock.frameSeconds) {
      holdPose(pet, 'stand', 0);
      follow();
      yield seconds(0);
    }
    for (const [leg, point] of ROUTE.entries()) {
      if (STRAY_AT.includes(leg)) {
        strayIndex = 1 + Math.floor(Math.random() * (colony.length - 1));
        const stray = colony[strayIndex];
        const [awayX, awayZ] = [stray.o.position.x + 0.9, 2.1];
        for (let time = 0; time < TIMING.wanderOff; time += clock.frameSeconds) {
          holdPose(pet, 'stand', pet.yaw);
          strollTo(stray, clock.frameSeconds, FOLLOW_SPEED, awayX, awayZ);
          yield seconds(0);
        }
        const names = shuffled(colony).map((penguin) => penguin.name);
        const clue = strayIndex > 2 ? 'One of the fluffy chicks' : 'One of the grown-ups';
        const guess = names[yield* pickOne(`${clue} has wandered off! Who shall we call?`, names)];
        if (guess === stray.name) {
          found++;
          sound.coin();
          say(`${stray.name} comes hurrying back.`);
        } else say(`${guess} says “I’m right here”. ${stray.name} was the one, and comes back anyway.`);
        emitParticles('note', stray.o.position.clone().setY(0.8), 2);
        strayIndex = -1;
      }
      yield* marchTo(point);
    }
    holdPose(pet, 'sit', Math.PI);
    for (const penguin of colony) {
      penguin.goal = [PENGUIN_GATE.x + (Math.random() - 0.5), HOME_Z];
    }
    for (let time = 0; time < TIMING.goHome; time += clock.frameSeconds) {
      colony.forEach((penguin, i) => {
        const isOutside = penguin.o.position.z > PENGUIN_GATE.z - 0.3;
        if (time > i * TIMING.betweenPenguins)
          strollTo(
            penguin,
            clock.frameSeconds,
            FOLLOW_SPEED,
            isOutside ? PENGUIN_GATE.x : penguin.goal[0],
            isOutside && Math.abs(penguin.o.position.x - PENGUIN_GATE.x) > AT_GATE
              ? penguin.o.position.z
              : HOME_Z,
          );
      });
      yield seconds(0);
    }
    say(`All five home safely. ${pet.data.name} gets a very formal bow.`);
    earnCoins(REWARDS.penguinParade.coins + found, 'zpenguin', REWARDS.penguinParade.cooldownSeconds);
    yield* celebrate(pet, 12);
    stampPassport('penguin');
    yield seconds(1.5);
  } finally {
    pet.forcedSpeed = 0;
    // anybody still out on the path goes back behind the fence
    for (const penguin of colony) {
      if (penguin.o.position.z > PENGUIN_GATE.z - 0.2) penguin.o.position.set(PENGUIN_GATE.x, 0, HOME_Z);
      penguin.goal = null;
    }
    exhibit.isParading = false;
  }
}
