/** Hurdle run: your pet runs, you say when to jump. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { loseGame, setGameBody, setGameMessage, winGame } from './arcade.js';
import { afterMoment } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { randomBetween } from '../core/helpers.js';
import { HALF_PI, chance, seconds } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { scene } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { freeCell } from '../house/pathfinding.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { props } from '../state/props.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

const KEY = 'hurdles';
const TRACK = { petX: -1.1, z: 0.9, from: 3.4, to: -3.4, stripes: 9, stripeGap: 0.75 };
const JUMP = { speed: 3.55, gravity: 8.6 };
const HURDLE = { height: 0.27, clear: 0.2, reach: 0.17, tipping: 5 };
const BUNTING = { duckUnder: 0.32, reach: 0.2 };
const TREAT = { reach: 0.42, lowest: 0.25, spin: 3 };
const GAPS = { first: 1.2, shortest: 1.05, double: 0.32 };
const ON_THE_GROUND = 0.02;
const HEARTS = 3;
const STRIPES = ['#e0564c', '#4a9fd0', '#f0b32c', '#5fae72', '#8e6fc9'];

function drawHurdle(color) {
  const model = group(roundedBox(0.05, 0.05, 0.85, 0.02, matte(color), 0, HURDLE.height, 0));
  for (const z of [-0.42, 0.42])
    model.add(
      cylinder(0.025, 0.03, HURDLE.height + 0.07, wood('#f3e3cc'), 0, (HURDLE.height + 0.07) / 2, z, 10),
      roundedBox(0.24, 0.03, 0.06, 0.01, wood('#c98d58'), 0, 0.015, z),
    );
  return model;
}

/** Flags across the track that are only a problem for somebody who jumps. */
function drawBunting(color) {
  const model = group(roundedBox(0.03, 0.03, 1, 0.01, wood('#f3e3cc'), 0, 1.5, 0));
  for (const z of [-0.5, 0.5]) model.add(cylinder(0.025, 0.03, 1.52, wood('#f3e3cc'), 0, 0.76, z, 10));
  for (let i = 0; i < 5; i++)
    model.add(
      roundedBox(0.012, 0.42, 0.16, 0.005, fabric(i % 2 ? '#fffaf0' : color), 0, 1.27, (i - 2) * 0.19),
    );
  return model;
}

const treatModel = () =>
  group(sphere(0.08, matte('#f0b32c'), 0, 0, 0), sphere(0.05, matte('#fff3c4'), 0.02, 0.03, 0.05));

const dispose = (model) => {
  scene.remove(model);
  model.traverse((part) => part.geometry?.dispose());
};

export function hurdleRun(level) {
  const pet = session.selectedPet;
  const { goal, speed, hasBunting, hasDoubles } = GAME_LEVELS.hurdles(level);
  const coming = [];
  const track = group(roundedBox(6.6, 0.014, 1.15, 0.005, fabric('#d98c6a'), 0, 0.007, TRACK.z));
  const stripes = Array.from({ length: TRACK.stripes }, (_, i) => {
    const stripe = roundedBox(0.05, 0.004, 1.1, 0.001, matte('#fff3e0'), 0, 0.016, TRACK.z);
    stripe.userData.start = i * TRACK.stripeGap;
    track.add(stripe);
    return stripe;
  });
  let cleared = 0;
  let treats = 0;
  let hearts = HEARTS;
  let nextIn = GAPS.first;
  let rise = 0;
  let isRunning = false;
  let isOver = false;
  let travelled = 0;

  for (const script of [...scripts]) if (script.key === 'gm') finishScript(script);
  props.bowls.visible = false;
  scene.add(track);

  const report = () =>
    setGameMessage(`${cleared} of ${goal} cleared · ${hearts} ${hearts === 1 ? 'heart' : 'hearts'} left`);

  const jump = () => {
    if (!isRunning || isOver || pet.pos.y > ON_THE_GROUND) return;
    rise = JUMP.speed;
    sound.tone(320, 620, 0.12, 'triangle', 0.1);
  };

  const add = (kind, model, x = TRACK.from, y = 0) => {
    model.position.set(x, y, TRACK.z);
    model.traverse((part) => (part.castShadow = true));
    scene.add(model);
    coming.push({ kind, model, isPassed: false });
  };

  const sendNext = () => {
    const color = STRIPES[(cleared + coming.length) % STRIPES.length];
    if (hasBunting && chance(0.24)) add('bunting', drawBunting(color));
    else {
      add('hurdle', drawHurdle(color));
      if (chance(0.4)) add('treat', treatModel(), TRACK.from, 0.95);
      if (hasDoubles && chance(0.3)) add('hurdle', drawHurdle(color), TRACK.from + GAPS.double);
    }
    nextIn = randomBetween(2.6, 1.9) / speed;
    nextIn = Math.max(nextIn, GAPS.shortest);
  };

  const finish = (hasWon, text) => {
    isOver = true;
    afterMoment(KEY, RESULT_AFTER.later, () => (hasWon ? winGame(KEY, text, treats) : loseGame(KEY, text)));
  };

  const stumble = (thing) => {
    hearts--;
    thing.isFalling = true;
    sound.tone(240, 120, 0.12, 'triangle', 0.12);
    pet.shake2 = 0.4;
    emitParticles('q', pet.headPos(), 1);
    if (!hearts) finish(false, `Three stumbles. ${cleared} cleared this time!`);
  };

  const meet = (thing) => {
    const gap = thing.model.position.x - TRACK.petX;
    if (thing.isPassed) return;
    if (thing.kind === 'treat') {
      if (Math.abs(gap) < TREAT.reach && pet.pos.y > TREAT.lowest) {
        thing.isPassed = true;
        thing.model.visible = false;
        treats++;
        sound.coin();
        pet.open(0.3);
        emitParticles('star', thing.model.position.clone(), 4);
      }
      return;
    }
    const isHurdle = thing.kind === 'hurdle';
    const isHit = isHurdle
      ? Math.abs(gap) < HURDLE.reach && pet.pos.y < HURDLE.clear
      : Math.abs(gap) < BUNTING.reach && pet.pos.y > BUNTING.duckUnder;
    if (isHit) {
      thing.isPassed = true;
      stumble(thing);
    } else if (gap < -HURDLE.reach) {
      thing.isPassed = true;
      cleared++;
      if (cleared >= goal) finish(true, `${goal} cleared! ${pet.data.name} is hardly out of breath.`);
    }
    report();
  };

  function* run() {
    const start = freeCell(TRACK.petX, TRACK.z);
    walkTo(pet, start[0], start[1], true);
    yield untilStill(pet);
    holdPose(pet, 'stand', HALF_PI, null);
    pet.free = true;
    pet.mill = 1;
    isRunning = true;
    while (!isOver) {
      const dt = clock.frameSeconds;
      travelled += dt * speed;
      pet.forcedSpeed = speed;
      pet.fast = true;
      rise -= JUMP.gravity * dt;
      const y = Math.max(0, pet.pos.y + rise * dt);
      if (!y) rise = Math.max(0, rise);
      pet.pos.set(TRACK.petX, y, TRACK.z);
      if ((nextIn -= dt) < 0) sendNext();
      const length = TRACK.stripes * TRACK.stripeGap;
      for (const stripe of stripes)
        stripe.position.x = ((((stripe.userData.start - travelled) % length) + length) % length) - length / 2;
      for (const thing of [...coming]) {
        thing.model.position.x -= dt * speed;
        if (thing.kind === 'treat') thing.model.rotation.y += dt * TREAT.spin;
        if (thing.isFalling && thing.kind === 'hurdle')
          thing.model.rotation.z = Math.max(-HALF_PI, thing.model.rotation.z - dt * HURDLE.tipping);
        if (!isOver) meet(thing);
        if (thing.model.position.x < TRACK.to) {
          dispose(thing.model);
          coming.splice(coming.indexOf(thing), 1);
        }
      }
      yield seconds(0);
    }
    pet.forcedSpeed = 0;
    pet.mill = 0;
    pet.pos.y = 0;
    pet.free = false;
    holdPose(pet, 'sit', 0, null);
    for (;;) yield seconds(60);
  }

  const script = playScript([pet], run(), () => {
    pet.forcedSpeed = 0;
    pet.mill = 0;
    pet.fast = false;
    pet.free = false;
    pet.pos.y = 0;
  });
  script.key = 'gm';
  script.stage = true;
  puzzle.state = {
    coming,
    jump,
    key: jump,
    end() {
      isOver = true;
      for (const { model } of coming) dispose(model);
      coming.length = 0;
      dispose(track);
      if (scripts.includes(script)) finishScript(script);
    },
  };
  const button = createElement('button', 'Jump!');
  button.className = 'wideB';
  button.onpointerdown = jump;
  button.onkeydown = (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) jump();
  };
  report();
  setGameMessage(
    hasBunting
      ? 'Jump the hurdles, but stay low under the flags.'
      : `Clear ${goal} hurdles. Jump just before each one.`,
  );
  setGameBody(button);
  button.focus();
}
