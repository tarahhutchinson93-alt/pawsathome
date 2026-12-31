/** The stops where pets bounce, swing, fly and drive. */
import { sound } from '../../audio/sound-effects.js';
import { BOUNCE, DRIVE, FRISBEE, RALLY, SEESAW_RIDE, TIRE, ZIP_RIDE } from '../../config/outing-stops.js';
import { clamp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI, TAU, chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { NET, RINGS, SEESAW, SWING, TRACTOR, TRAMPOLINE, ZIP } from '../../outings/stops/stop-models.js';
import { STOPS } from '../../outings/stops/index.js';
import { mouthAt } from '../../pets/behavior/furniture-use.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { leapDown, leapOnto, overTime, tapInTime, walkAllTheWay } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { session } from '../../state/session.js';
import { carry, finishStop, pointAt, setDown, visitStop, whileTrue } from './stop-kit.js';

export function* bounce(pet) {
  const { mat } = yield* visitStop(pet, 'trampoline', 'bouncing', [0, 1.5], [0.85, 4.6, 5.4]);
  const middle = pointAt('trampoline', 0, TRAMPOLINE.height, 0);
  let isTapped = false;
  let top = BOUNCE.lowest;
  let best = 0;
  try {
    yield* leapOnto(pet, middle.x, middle.y, middle.z);
    carry(pet, 'stand', angleTowardCamera(pet));
    say('Tap just before the paws touch down, and up they go!');
    showGameButtons([['Bounce!', () => (isTapped = true)]]);
    for (let i = 0; i < BOUNCE.count; i++) {
      let speed = Math.sqrt(2 * BOUNCE.gravity * top);
      let height = 0;
      let isTimed = false;
      isTapped = false;
      sound.tone(170 + top * 90, 320 + top * 200, 0.16, 'triangle', 0.12);
      const spins = top > BOUNCE.spinsAbove && chance(0.6);
      const airTime = (2 * speed) / BOUNCE.gravity;
      let time = 0;
      yield* whileTrue((dt) => {
        time += dt;
        speed -= BOUNCE.gravity * dt;
        height = Math.max(0, height + speed * dt);
        if (isTapped) {
          isTimed ||= speed < 0 && height < BOUNCE.tapWithin + top * BOUNCE.tapPerHeight;
          isTapped = false;
        }
        pet.pos.set(middle.x, middle.y + height, middle.z);
        if (spins) pet.spin = clamp(time / airTime, 0, 1) * TAU;
        mat.position.y = TRAMPOLINE.height - Math.max(0, BOUNCE.matGives - height);
        return height > 0 || speed > 0;
      });
      pet.spin = 0;
      best = Math.max(best, top);
      top = clamp(top + (isTimed ? BOUNCE.better : -BOUNCE.worse), BOUNCE.lowest, BOUNCE.highest);
      if (isTimed) {
        emitParticles('star', pet.headPos(), 2);
        pet.delight = 1;
      }
    }
    mat.position.y = TRAMPOLINE.height;
    hideGameButtons();
    setDown(pet);
    const down = pointAt('trampoline', 0, 0, 1.6);
    pet.pos.y = TRAMPOLINE.height;
    yield* leapDown(pet, down.x, down.z);
    say(best > BOUNCE.impressive ? `${pet.data.name} nearly touched a cloud!` : 'Wobbly legs, happy heart.');
    yield* finishStop(pet, 'trampoline', Math.round(best * 2));
  } finally {
    mat.position.y = TRAMPOLINE.height;
    pet.spin = 0;
    setDown(pet);
    hideGameButtons();
  }
}

export function* swingOnTire(pet) {
  const parts = yield* visitStop(pet, 'tireSwing', 'swinging', [0, 1.1], [1, 4.8, 5.6]);
  const { swing } = parts;
  const seat = () => swing.localToWorld(vec3(0, -SWING.rope + 0.06, 0));
  let isPushed = false;
  let reach = TIRE.start;
  let phase = 0;
  let best = 0;
  try {
    parts.isBusy = true;
    swing.rotation.z = 0;
    const start = seat();
    yield* leapOnto(pet, start.x, start.y, start.z);
    carry(pet, 'sit', 0.25);
    say('Push when the swing comes back to the left.');
    showGameButtons([['Push!', () => (isPushed = true)]]);
    let lastSide = 1;
    let time = 0;
    yield* whileTrue((dt) => {
      time += dt;
      phase += dt * TIRE.rate;
      const side = Math.sin(phase);
      if (isPushed) {
        const isGood = side < TIRE.pushFrom;
        reach = clamp(reach + (isGood ? TIRE.push : -TIRE.badPush), TIRE.smallest, TIRE.largest);
        sound.tone(isGood ? 330 : 180, isGood ? 520 : 150, 0.12, 'triangle', 0.09);
        if (isGood) pet.delight = 1;
        isPushed = false;
      }
      if (Math.sign(side) !== Math.sign(lastSide)) sound.tone(240, 170, 0.12, 'sine', 0.03);
      lastSide = side;
      reach = Math.max(TIRE.smallest, reach - dt * TIRE.slowing);
      best = Math.max(best, reach);
      swing.rotation.z = side * reach;
      pet.pos.copy(seat());
      return time < TIRE.seconds;
    });
    hideGameButtons();
    for (; reach > TIRE.stillBelow; reach *= TIRE.calmsBy) {
      yield* whileTrue((dt) => {
        phase += dt * TIRE.rate;
        swing.rotation.z = Math.sin(phase) * reach;
        pet.pos.copy(seat());
        return Math.abs(Math.sin(phase)) > TIRE.nearMiddle;
      });
      yield seconds(0.15);
      phase += TIRE.passMiddle;
    }
    setDown(pet);
    const down = pointAt('tireSwing', 0, 0, 1.3);
    yield* leapDown(pet, down.x, down.z);
    say(
      best > TIRE.impressive
        ? 'Higher than the fence! The whole street could see.'
        : 'Back and forth, back and forth. Lovely.',
    );
    yield* finishStop(pet, 'tireSwing', Math.round(best * TIRE.coinsPerReach));
  } finally {
    parts.isBusy = false;
    setDown(pet);
    hideGameButtons();
  }
}

export function* rideZipLine(pet) {
  const parts = yield* visitStop(pet, 'zip', 'on the zip line', [-2.3, 0.1], [1.4, 5.4, 6.4]);
  const { seat } = parts;
  const start = vec3(ZIP.from[0], ZIP.from[1], 0);
  const end = vec3(ZIP.to[0] - 0.7, ZIP.to[1] + 0.55, 0);
  const seatPoint = () => seat.localToWorld(vec3(0, -ZIP.hang + 0.03, 0));
  let wish = null;
  try {
    parts.isBusy = true;
    seat.position.copy(start);
    seat.rotation.z = 0;
    for (const [x, y] of ZIP_RIDE.steps) {
      const step = pointAt('zip', x, y, 0);
      yield* leapOnto(pet, step.x, step.y, step.z);
    }
    yield seconds(0.4);
    const aboard = seatPoint();
    yield* leapOnto(pet, aboard.x, aboard.y, aboard.z);
    carry(pet, 'sit', 0.75);
    frameActivity(pet, () => [pet.pos.x + 0.5, pet.pos.y + 0.35, pet.pos.z, 5.2, 6, 0.2, 0.12]);
    say('Paws in, ears out…');
    yield* tapInTime('Let go!', 4);
    sound.tone(300, 900, 0.5, 'triangle', 0.09);
    showGameButtons([
      ['Wheee!', () => (wish = 'cheer')],
      ['Swing it', () => (wish = 'swing')],
    ]);
    let along = 0;
    let speed = ZIP_RIDE.startSpeed;
    let wobble = 0;
    let time = 0;
    yield* whileTrue((dt) => {
      time += dt;
      speed = Math.min(ZIP_RIDE.topSpeed, speed + dt * ZIP_RIDE.gain);
      if (along > ZIP_RIDE.brakeAfter) speed = Math.max(ZIP_RIDE.slowest, speed - dt * ZIP_RIDE.brake);
      along = Math.min(1, along + (dt * speed) / start.distanceTo(end));
      if (wish === 'cheer') {
        pet.open(0.3);
        sound.voice(pet);
        emitParticles('heart', pet.headPos(), 2);
      }
      if (wish === 'swing') wobble = Math.min(ZIP_RIDE.widestSwing, wobble + ZIP_RIDE.swing);
      wish = null;
      wobble *= 1 - dt * ZIP_RIDE.calming;
      seat.position.lerpVectors(start, end, along);
      seat.position.y -= Math.sin(along * Math.PI) * ZIP_RIDE.sag;
      seat.rotation.z = ZIP_RIDE.lean + Math.sin(time * ZIP_RIDE.swayRate) * (ZIP_RIDE.sway + wobble / 2);
      seat.children[0].rotation.y += dt * speed * ZIP_RIDE.wheelSpin;
      seat.updateMatrixWorld(true);
      pet.pos.copy(seatPoint());
      return along < 1;
    });
    hideGameButtons();
    setDown(pet);
    const landing = pointAt('zip', ZIP.to[0] - 0.4, 0, 1.4);
    yield* leapDown(pet, landing.x, landing.z);
    say(
      pick([
        'Again! Again!',
        'From one end of the valley to the other!',
        'That was faster than any squirrel.',
      ]),
    );
    yield* finishStop(pet, 'zip', 2);
  } finally {
    parts.isBusy = false;
    seat.position.copy(start);
    setDown(pet);
    hideGameButtons();
  }
}

export function* playVolleyball(pet) {
  const parts = yield* visitStop(pet, 'volley', 'playing volleyball', [NET.player, 0.05], [0.85, 4.6, 5.8]);
  const { ball, crab } = parts;
  const bodyHeight = pet.model.H * pet.root.scale.x;
  let isTapped = false;
  let rally = 0;
  let flight = RALLY.flight;
  let height = 0;
  const fly = function* (from, to, arc, onFrame) {
    for (let time = 0; time < flight;) {
      yield* whileTrue((dt) => {
        time += dt;
        const t = Math.min(1, time / flight);
        ball.position.lerpVectors(from, to, t);
        ball.position.y += Math.sin(t * Math.PI) * arc;
        ball.rotation.x += dt * RALLY.spin;
        onFrame?.(t);
        return time < flight;
      });
    }
  };
  try {
    parts.isBusy = true;
    frameActivity(pet, () => [STOPS.volley.at[0], 0.8, STOPS.volley.at[1], 4.8, 6, 0.3, 0.45]);
    holdPose(pet, 'stand', HALF_PI, null);
    say('The crab serves! Tap as the ball comes down.');
    showGameButtons([['Bop!', () => (isTapped = true)]]);
    yield seconds(1);
    height = Math.min(RALLY.highest, bodyHeight * RALLY.perPetHeight + RALLY.aboveNose);
    while (rally < RALLY.goal) {
      const home = vec3(NET.player + 0.25, height, pet.pos.z - STOPS.volley.at[1]);
      const claw = vec3(NET.rival - 0.2, 0.62, crab.position.z);
      sound.tone(420, 300, 0.07, 'triangle', 0.12);
      isTapped = false;
      let isGood = false;
      yield* fly(claw, home, 1, (t) => {
        pet.look = ball.getWorldPosition(vec3(0, 0, 0));
        if (isTapped && !isGood) isGood = t > 1 - RALLY.tapWindow;
        isTapped = false;
      });
      // a little late still counts
      for (let late = 0; late < RALLY.lateFrames && !isGood; late++) {
        yield seconds(0.02);
        isGood = isTapped;
      }
      if (!isGood) break;
      rally++;
      pet.hop(0.12);
      pet.delight = 0.8;
      sound.tone(520, 700, 0.07, 'triangle', 0.13);
      emitParticles('star', pet.headPos(), 1);
      const nextZ = randomBetween(RALLY.crabRoam / 2, -RALLY.crabRoam / 2);
      const fromZ = crab.position.z;
      yield* fly(home, vec3(NET.rival - 0.2, 0.62, nextZ), 1, (t) => {
        crab.position.z = fromZ + (nextZ - fromZ) * t;
      });
      crab.position.y = 0.1;
      yield seconds(0.05);
      crab.position.y = 0;
      flight = Math.max(RALLY.fastest, flight - RALLY.faster);
    }
    hideGameButtons();
    ball.position.y = 0.15;
    say(
      rally >= RALLY.goal
        ? 'Ten in a row! The crab bows, sideways.'
        : `${rally} ${rally === 1 ? 'bop' : 'bops'} over the net. The crab would like a rematch.`,
    );
    yield* finishStop(pet, 'volley', Math.floor(rally / 2));
  } finally {
    parts.isBusy = false;
    crab.position.y = 0;
    ball.position.set(NET.rival - 0.6, 0.15, 0.5);
    hideGameButtons();
  }
}

export function* playFrisbee(pet) {
  const { disc } = yield* visitStop(pet, 'frisbee', 'playing frisbee', [-0.3, 0.5], [0.8, 5.6, 6.6]);
  const { at } = STOPS.frisbee;
  const home = vec3(0.3, 0.03, -0.4);
  let caught = 0;
  try {
    frameActivity(pet, () => [at[0] - 2.2, 0.7, at[1], 6, 7.4, 0.24, 0]);
    for (let round = 0; round < FRISBEE.throws; round++) {
      holdPose(pet, 'bow', -HALF_PI, null);
      pet.wiggleTimer = 0.8;
      const ring = yield* pickOne('How far do you throw it?', ['Near', 'Middle', 'Far']);
      const goal = vec3(RINGS[ring], 0.75, 0.1);
      const from = vec3(0.3, 0.8, 0.1);
      const flight = FRISBEE.shortest + ring * FRISBEE.perRing;
      sound.tone(500, 900, 0.25, 'sine', 0.06);
      walkTo(pet, at[0] + RINGS[ring] + FRISBEE.runTo[0], at[1] + FRISBEE.runTo[1], true);
      let isTapped = false;
      let tappedAt = 0;
      showGameButtons([['Jump!', () => (isTapped = true)]]);
      let time = 0;
      yield* whileTrue((dt) => {
        time += dt;
        const t = Math.min(1, time / flight);
        disc.position.lerpVectors(from, goal, t);
        disc.position.y += Math.sin(t * Math.PI) * FRISBEE.arc;
        disc.rotation.y += dt * FRISBEE.spin;
        if (isTapped && !tappedAt) tappedAt = t;
        return t < 1;
      });
      hideGameButtons();
      yield untilStill(pet);
      const isClose = Math.abs(pet.pos.x - (at[0] + RINGS[ring])) < FRISBEE.reach;
      if (tappedAt > FRISBEE.tooEarlyUntil && isClose) {
        caught++;
        pet.hop(0.45);
        yield* overTime(0.25, (t) =>
          disc.position.lerpVectors(goal, mouthAt(pet).sub(vec3(at[0], 0, at[1])), t),
        );
        sound.coin();
        say(pick(['Snatched right out of the air!', 'What a catch!', 'Did everyone see that?']));
        const back = pointAt('frisbee', -0.3, 0, 0.5);
        walkTo(pet, back.x, back.z, true);
        const isBack = untilStill(pet);
        yield* whileTrue(() => {
          disc.position.copy(mouthAt(pet)).sub(vec3(at[0], 0, at[1]));
          return !isBack();
        });
      } else {
        say(tappedAt ? 'A bit too early! It sails on past.' : 'It flops down in the grass. Next time!');
        yield* overTime(0.3, (t) => (disc.position.y = 0.75 - t * 0.72));
        yield* walkAllTheWay(pet, at[0] - 0.3, at[1] + 0.5);
      }
      yield* overTime(0.25, () => disc.position.lerp(home, 0.3));
      disc.position.copy(home);
    }
    say(
      caught === FRISBEE.throws
        ? 'Three out of three. A champion!'
        : `${caught} of ${FRISBEE.throws} caught, and ${FRISBEE.throws} good runs.`,
    );
    yield* finishStop(pet, 'frisbee', caught * 2);
  } finally {
    disc.position.copy(home);
    hideGameButtons();
  }
}

export function* rideSeesaw(pet) {
  const parts = yield* visitStop(pet, 'seesaw', 'on the seesaw', [-SEESAW.reach, 0.95], [0.75, 4.4, 5.4]);
  const { board, teddy } = parts;
  const teddyHome = teddy.position.clone();
  const seat = (side) => board.localToWorld(vec3(side * SEESAW.reach, 0.06, 0));
  const crew = pet === session.selectedPet ? gatherFamily(pet, 1) : [];
  const friend = crew
    .map(({ q }) => q)
    .find((other) => Math.hypot(other.pos.x - pet.pos.x, other.pos.z - pet.pos.z) < SEESAW_RIDE.friendWithin);
  const riders = friend ? [pet, friend] : [pet];
  let tilt = SEESAW.tilt;
  let goal = tilt;
  let isTapped = false;
  let pushes = 0;
  const settle = () => {
    board.rotation.z = tilt;
    board.updateMatrixWorld(true);
    pet.pos.copy(seat(-1));
    if (friend) friend.pos.copy(seat(1));
    else
      teddy.position
        .copy(board.localToWorld(vec3(SEESAW.reach, 0.05, 0)))
        .sub(vec3(STOPS.seesaw.at[0], 0, STOPS.seesaw.at[1]));
  };
  try {
    if (friend) {
      const near = pointAt('seesaw', SEESAW.reach, 0, 0.95);
      yield* walkAllTheWay(friend, near.x, near.z);
    }
    const mine = seat(-1);
    yield* leapOnto(pet, mine.x, mine.y, mine.z);
    carry(pet, 'sit', 0.7);
    if (friend) {
      const theirs = seat(1);
      yield* leapOnto(friend, theirs.x, theirs.y, theirs.z);
      carry(friend, 'sit', -0.7);
    }
    settle();
    say(
      friend
        ? `${friend.data.name} hops on the other end. Push off when you touch the ground!`
        : 'Teddy will ride along. Push off when you touch the ground!',
    );
    showGameButtons([['Push off!', () => (isTapped = true)]]);
    let time = 0;
    yield* whileTrue((dt) => {
      time += dt;
      tilt += (goal - tilt) * Math.min(1, dt * SEESAW_RIDE.rate);
      if (tilt > SEESAW.tilt * SEESAW_RIDE.low && isTapped) {
        goal = -SEESAW.tilt;
        pushes++;
        for (const rider of riders) rider.delight = 1;
        sound.tone(260, 520, 0.16, 'triangle', 0.1);
      } else if (tilt < -SEESAW.tilt * SEESAW_RIDE.high) {
        goal = SEESAW.tilt;
        sound.tone(420, 240, 0.16, 'triangle', 0.06);
        if (friend) emitParticles('heart', friend.headPos(), 1);
      }
      isTapped = false;
      settle();
      return time < SEESAW_RIDE.seconds && pushes < SEESAW_RIDE.pushes;
    });
    goal = SEESAW.tilt;
    yield* whileTrue((dt) => {
      tilt += (goal - tilt) * Math.min(1, dt * SEESAW_RIDE.rate);
      settle();
      return goal - tilt > SEESAW_RIDE.settled;
    });
    hideGameButtons();
    for (const [i, rider] of riders.entries()) {
      setDown(rider);
      const down = pointAt('seesaw', i ? SEESAW.reach : -SEESAW.reach, 0, 1);
      yield* leapDown(rider, down.x, down.z);
    }
    say(`Up and down ${pushes} ${pushes === 1 ? 'time' : 'times'}. Best with two!`);
    yield* finishStop(pet, 'seesaw', Math.min(SEESAW_RIDE.mostBonus, Math.floor(pushes / 2)));
  } finally {
    board.rotation.z = SEESAW.tilt;
    teddy.position.copy(teddyHome);
    riders.forEach(setDown);
    hideGameButtons();
    releaseCrew(crew);
  }
}

export function* driveTractor(pet) {
  const { body, wheels } = yield* visitStop(pet, 'tractor', 'driving the tractor', [-0.5, 1.2], [0.9, 5, 6]);
  const seat = () => body.localToWorld(vec3(...TRACTOR.seat));
  let wish = null;
  let puff = 0;
  const roll = (distance) =>
    wheels.forEach((wheel) => (wheel.rotation.z -= distance / wheel.userData.radius));
  const ride = (dt, speed) => {
    roll(speed * dt);
    body.position.y = Math.abs(Math.sin(puff * DRIVE.shakeRate)) * DRIVE.shake;
    body.updateMatrixWorld(true);
    pet.pos.copy(seat());
    pet.yaw = pet.wantYaw = HALF_PI + body.rotation.y - DRIVE.towardYou * Math.cos(body.rotation.y);
    if ((puff -= dt) < 0) {
      puff = DRIVE.puffEvery;
      emitParticles('smoke', body.localToWorld(vec3(0.72, 1.3, 0.14)), 1, { z: 0.16, vy: 0.7 });
      sound.tone(95, 70, 0.09, 'square', 0.022);
    }
    if (wish === 'honk') {
      sound.tone(330, 330, 0.18, 'square', 0.05);
      sound.tone(330, 330, 0.22, 'square', 0.05, 0.24);
      emitParticles('note', pet.headPos(), 2);
    }
    if (wish === 'wave') {
      pet.open(0.3);
      sound.voice(pet);
      emitParticles('heart', pet.headPos(), 2);
    }
    if (wish !== 'stop') wish = null;
  };
  function* turnTo(fromZ, toZ, turn) {
    const from = body.rotation.y;
    let time = 0;
    yield* whileTrue((dt) => {
      time += dt;
      const t = Math.min(1, time / DRIVE.turnSeconds);
      body.rotation.y = from + (turn - from) * t;
      body.position.z = fromZ + (toZ - fromZ) * t;
      ride(dt, 1);
      return t < 1;
    });
  }
  function* driveTo(x) {
    const direction = Math.sign(x - body.position.x);
    yield* whileTrue((dt) => {
      body.position.x += direction * DRIVE.speed * dt;
      ride(dt, DRIVE.speed);
      return (x - body.position.x) * direction > 0 && (wish !== 'stop' || x === 0);
    });
  }
  try {
    const climb = seat();
    yield* leapOnto(pet, climb.x, climb.y, climb.z);
    carry(pet, 'sit', HALF_PI - 0.5);
    frameActivity(pet, () => [pet.pos.x, 0.85, pet.pos.z - 0.4, 5, 6, 0.24, 0]);
    say('Engine on! Chug, chug, chug.');
    yield* overTime(0.8, () => ride(0.016, 0));
    showGameButtons([
      ['Honk!', () => (wish = 'honk')],
      ['Wave to the animals', () => (wish = 'wave')],
      ['Turn back', () => (wish = 'stop')],
    ]);
    yield* turnTo(0, DRIVE.lane, -Math.PI);
    yield* driveTo(DRIVE.turnBack);
    wish = null;
    yield* turnTo(DRIVE.lane, DRIVE.lane, 0);
    yield* driveTo(0);
    yield* turnTo(DRIVE.lane, 0, 0);
    hideGameButtons();
    setDown(pet);
    const down = pointAt('tractor', -0.5, 0, 1.3);
    yield* leapDown(pet, down.x, down.z);
    say(`${pet.data.name} parked it perfectly. Mostly.`);
    yield* finishStop(pet, 'tractor', 2);
  } finally {
    body.position.set(0, 0, 0);
    body.rotation.y = 0;
    setDown(pet);
    hideGameButtons();
  }
}
